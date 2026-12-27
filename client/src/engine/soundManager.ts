import type { AudioSettings, BandInstrumentId, CatId, SlotId, WeatherMode, WorldZoneId } from '../types';

export type FloorSurface = 'wood' | 'grass' | 'water';

export interface SpatialAudioInput {
  weather: WeatherMode;
  isIndoor: boolean;
  campfireOn: boolean;
  campfireDistance: number;
  poolDistance: number;
  inPool: boolean;
  zoneId?: WorldZoneId;
  isNight?: boolean;
  dt: number;
}

// Progresi chord Lo-Fi Cozy (Cmaj9 -> Am9 -> Fmaj9 -> G13) dalam Hz
const LOFI_CHORDS: Array<{ bass: number; notes: number[] }> = [
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88, 587.33] }, // Cmaj9
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0, 493.88] }, // Am9
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63, 392.0] }, // Fmaj9
  { bass: 98.0, notes: [196.0, 246.94, 329.63, 349.23, 440.0] }, // G13
];

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  // Ambience continuous nodes
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private fireGain: GainNode | null = null;
  private poolGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private forestWindGain: GainNode | null = null;
  private oceanWavePhase = 0;
  private crackleCooldown = 0;
  private cricketCooldown = 2.4;
  private marketNoteCooldown = 0.6;
  private marketStep = 0;
  private caveDropCooldown = 1.6;

  // Lo-Fi BGM scheduler
  private bgmTimer: number | null = null;
  private chordIdx = 0;
  private bgmStep = 0;

  private settings: AudioSettings = {
    muted: false,
    bgmVolume: 0.25,
    sfxVolume: 0.45,
    bgmEnabled: true,
  };

  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockHandler = () => this.unlock();
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });
    }
  }

  public setSettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.applyGainSettings();
    if (this.unlocked) {
      if (this.settings.bgmEnabled && !this.settings.muted) {
        this.startBgmLoop();
      } else {
        this.stopBgmLoop();
      }
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.initGraph();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked && this.ctx) {
      this.unlocked = true;
      this.applyGainSettings();
      if (this.settings.bgmEnabled && !this.settings.muted) {
        this.startBgmLoop();
      }
    }
  }

  private initGraph(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.settings.muted ? 0 : 1;
    this.masterGain.connect(ctx.destination);

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = this.settings.bgmVolume;
    this.bgmBus.connect(this.masterGain);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.settings.sfxVolume;
    this.sfxBus.connect(this.masterGain);

    this.noiseBuffer = this.createWhiteNoiseBuffer(ctx, 2.0);
    this.pinkNoiseBuffer = this.createPinkNoiseBuffer(ctx, 3.0);

    // 1. Rain continuous loop (pink noise -> dynamic lowpass indoor/outdoor)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.pinkNoiseBuffer;
    rainSrc.loop = true;
    this.rainFilter = ctx.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.value = 900;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.bgmBus);
    rainSrc.start();

    // 2. Campfire warm bed loop (deep filtered rumble)
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = this.pinkNoiseBuffer;
    fireSrc.loop = true;
    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 340;
    this.fireGain = ctx.createGain();
    this.fireGain.gain.value = 0;
    fireSrc.connect(fireFilter);
    fireFilter.connect(this.fireGain);
    this.fireGain.connect(this.bgmBus);
    fireSrc.start();

    // 3. Pool water gentle lapping loop
    const poolSrc = ctx.createBufferSource();
    poolSrc.buffer = this.pinkNoiseBuffer;
    poolSrc.loop = true;
    const poolFilter = ctx.createBiquadFilter();
    poolFilter.type = 'bandpass';
    poolFilter.frequency.value = 680;
    poolFilter.Q.value = 1.6;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.28;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(poolFilter.frequency);
    lfo.start();
    this.poolGain = ctx.createGain();
    this.poolGain.gain.value = 0;
    poolSrc.connect(poolFilter);
    poolFilter.connect(this.poolGain);
    this.poolGain.connect(this.bgmBus);
    poolSrc.start();

    // 4. Deburan Ombak Laut Pantai (Beach ambience — modulated in updateSpatialAmbience)
    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = this.pinkNoiseBuffer;
    oceanSrc.loop = true;
    this.oceanFilter = ctx.createBiquadFilter();
    this.oceanFilter.type = 'lowpass';
    this.oceanFilter.frequency.value = 460;
    this.oceanGain = ctx.createGain();
    this.oceanGain.gain.value = 0;
    oceanSrc.connect(this.oceanFilter);
    this.oceanFilter.connect(this.oceanGain);
    this.oceanGain.connect(this.bgmBus);
    oceanSrc.start();

    // 5. Angin Daun Hutan Pinus (Forest ambience)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkNoiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 520;
    windFilter.Q.value = 1.2;
    this.forestWindGain = ctx.createGain();
    this.forestWindGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(this.forestWindGain);
    this.forestWindGain.connect(this.bgmBus);
    windSrc.start();
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buf;
  }

  private applyGainSettings(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.bgmBus || !this.sfxBus) return;
    const now = ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 1, now, 0.04);
    this.bgmBus.gain.setTargetAtTime(this.settings.bgmVolume, now, 0.06);
    this.sfxBus.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
  }

  // =========================================================================
  // LO-FI COZY BGM SCHEDULER (Rhodes chord hangat + bass pelan)
  // =========================================================================
  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;
    // Tiap beat ~810ms (~74 BPM); tiap 4 beat ganti chord
    const tick = () => {
      if (!this.ctx || !this.bgmBus || this.settings.muted || !this.settings.bgmEnabled) return;
      if (this.ctx.state !== 'running') return;

      const chord = LOFI_CHORDS[this.chordIdx % LOFI_CHORDS.length];
      if (this.bgmStep % 4 === 0) {
        this.playLofiChord(chord.bass, chord.notes);
        this.chordIdx = (this.chordIdx + 1) % LOFI_CHORDS.length;
      } else if (this.bgmStep % 2 === 1) {
        // Gentle Rhodes arpeggio sparkle di beat ganjil
        const pick = chord.notes[(this.bgmStep + this.chordIdx) % chord.notes.length];
        this.playLofiNote(pick, 0.032, 0.75);
      }
      this.bgmStep++;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, 810);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playLofiChord(bassFreq: number, notes: number[]): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmBus) return;
    const now = ctx.currentTime;

    // Warm electric piano bass note
    const bOsc = ctx.createOscillator();
    const bGain = ctx.createGain();
    bOsc.type = 'sine';
    bOsc.frequency.setValueAtTime(bassFreq, now);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    bGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.0);
    bOsc.connect(bGain);
    bGain.connect(this.bgmBus);
    bOsc.start(now);
    bOsc.stop(now + 3.1);

    // Rhodes chord voicing (sedikit strummed agar organik & cozy)
    notes.forEach((freq, i) => {
      const start = now + i * 0.035;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 3.5, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1050, start);
      filter.frequency.exponentialRampToValueAtTime(520, start + 2.6);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0006, start + 2.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmBus!);
      osc.start(start);
      osc.stop(start + 2.9);
    });
  }

  private playLofiNote(freq: number, peak: number, dur: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    osc.connect(gain);
    gain.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  // =========================================================================
  // SPATIAL AMBIENCE UPDATE (Dipanggil tiap frame dari HangoutCanvas)
  // =========================================================================
  public updateSpatialAmbience(input: SpatialAudioInput): void {
    const ctx = this.ctx;
    if (!ctx || !this.unlocked || ctx.state !== 'running' || this.settings.muted) return;

    const now = ctx.currentTime;

    // 1. Hujan: teredam hangat saat indoor (650 Hz), lebih jernih saat outdoor (2500 Hz)
    if (this.rainGain && this.rainFilter) {
      const targetRainGain = input.weather === 'rain' ? (input.isIndoor ? 0.16 : 0.34) : 0;
      const targetCutoff = input.isIndoor ? 650 : 2500;
      this.rainGain.gain.setTargetAtTime(targetRainGain, now, 0.25);
      this.rainFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
    }

    // 2. Api Unggun Spatial (hanya menyala malam saat campfireOn)
    const fireProx = input.campfireOn ? Math.max(0, 1 - input.campfireDistance / 11) : 0;
    const fireLevel = fireProx * fireProx;
    if (this.fireGain) {
      this.fireGain.gain.setTargetAtTime(fireLevel * 0.38, now, 0.15);
    }
    if (fireLevel > 0.04) {
      this.crackleCooldown -= input.dt;
      if (this.crackleCooldown <= 0) {
        this.crackleCooldown = 0.09 + Math.random() * 0.28;
        this.triggerCampfireCrackle(fireLevel);
      }
    }

    // 3. Air Kolam Spatial (sangat pelan saat di dekat atau di dalam kolam)
    if (this.poolGain) {
      const poolProx = input.inPool ? 1 : Math.max(0, 1 - input.poolDistance / 6.5);
      this.poolGain.gain.setTargetAtTime(poolProx * 0.14, now, 0.18);
    }

    // 4. Deburan Ombak Laut lembut naik-turun khusus zona Pantai ('beach')
    if (this.oceanGain && this.oceanFilter) {
      if (input.zoneId === 'beach') {
        this.oceanWavePhase += input.dt * 0.85;
        const swell = (Math.sin(this.oceanWavePhase) + 1) * 0.5; // 0..1 naik-turun perlahan ~7 dtk
        this.oceanGain.gain.setTargetAtTime(0.11 + swell * 0.16, now, 0.25);
        this.oceanFilter.frequency.setTargetAtTime(340 + swell * 480, now, 0.25);
      } else {
        this.oceanGain.gain.setTargetAtTime(0, now, 0.3);
      }
    }

    // 5. Angin Daun & Jangkrik Malam halus khusus zona Hutan Pinus ('forest')
    if (this.forestWindGain) {
      if (input.zoneId === 'forest') {
        const breeze = 0.08 + (Math.sin(now * 0.45) + 1) * 0.035;
        this.forestWindGain.gain.setTargetAtTime(breeze, now, 0.3);
        if (input.isNight) {
          this.cricketCooldown -= input.dt;
          if (this.cricketCooldown <= 0) {
            this.cricketCooldown = 1.9 + Math.random() * 2.8;
            this.triggerForestCricket();
          }
        }
      } else {
        this.forestWindGain.gain.setTargetAtTime(0, now, 0.3);
      }
    }

    // 6. Pasar Malam ('night_market'): alunan marimba pentatonik ceria pelan
    if (input.zoneId === 'night_market') {
      this.marketNoteCooldown -= input.dt;
      if (this.marketNoteCooldown <= 0) {
        this.marketNoteCooldown = 0.52 + (this.marketStep % 2 === 0 ? 0.14 : 0);
        this.triggerNightMarketNote();
        this.marketStep++;
      }
    }

    // 7. Gua Kristal Rahasia ('crystal_cave'): tetesan air gua bergema lembut
    if (input.zoneId === 'crystal_cave') {
      this.caveDropCooldown -= input.dt;
      if (this.caveDropCooldown <= 0) {
        this.caveDropCooldown = 1.6 + Math.random() * 2.3;
        this.triggerCaveWaterDrop();
      }
    }
  }

  private triggerForestCricket(): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmBus) return;
    const now = ctx.currentTime;
    const pulses = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4180 + Math.random() * 140, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.018, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0002, t + 0.055);
      osc.connect(gain);
      gain.connect(this.bgmBus);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  private triggerCampfireCrackle(intensity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmBus || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600 + Math.random() * 2200;
    filter.Q.value = 3.2;
    const gain = ctx.createGain();
    const vol = (0.04 + Math.random() * 0.09) * intensity;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.025 + Math.random() * 0.025);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmBus);
    src.start(now, Math.random() * 1.5, 0.06);
  }

  // =========================================================================
  // SFX HELPER PRIMITIVES
  // =========================================================================
  private canPlaySfx(): boolean {
    return Boolean(this.ctx && this.sfxBus && !this.settings.muted && this.ctx.state === 'running');
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playNoiseBurst(
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    duration: number,
    volume: number,
    delay = 0
  ): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    src.start(start, Math.random() * 1.4, duration + 0.03);
  }

  // =========================================================================
  // SFX GERAKAN & LINGKUNGAN
  // =========================================================================
  public playFootstep(surface: FloorSurface): void {
    const jitter = 0.9 + Math.random() * 0.2;
    if (surface === 'wood') {
      this.playTone(155 * jitter, 85 * jitter, 0.055, 'triangle', 0.14);
      this.playNoiseBurst('bandpass', 650 * jitter, 420, 1.5, 0.04, 0.06);
    } else if (surface === 'grass') {
      this.playNoiseBurst('bandpass', 1100 * jitter, 750, 1.1, 0.065, 0.09);
      this.playTone(95 * jitter, 65, 0.045, 'sine', 0.06);
    } else {
      // Langkah air di kolam
      this.playNoiseBurst('bandpass', 720 * jitter, 1300 * jitter, 1.8, 0.09, 0.11);
      this.playTone(340 * jitter, 520 * jitter, 0.07, 'sine', 0.06);
    }
  }

  public playJump(): void {
    this.playTone(220, 460, 0.11, 'triangle', 0.19);
    this.playTone(330, 580, 0.08, 'sine', 0.09, 0.02);
  }

  public playLand(surface: FloorSurface): void {
    if (surface === 'water') {
      this.playWaterSplash(true);
      return;
    }
    if (surface === 'wood') {
      this.playTone(130, 62, 0.08, 'triangle', 0.2);
      this.playNoiseBurst('lowpass', 520, 220, 1, 0.06, 0.1);
    } else {
      this.playNoiseBurst('bandpass', 820, 420, 1, 0.08, 0.12);
      this.playTone(95, 52, 0.075, 'sine', 0.13);
    }
  }

  public playWaterSplash(big = false): void {
    const mul = big ? 1.35 : 0.9;
    this.playNoiseBurst('bandpass', big ? 1600 : 1200, 380, 0.85, big ? 0.34 : 0.22, 0.24 * mul);
    this.playTone(460, 180, big ? 0.22 : 0.14, 'sine', 0.14 * mul);
    // Gelembung kecil susulan
    this.playTone(540, 820, 0.06, 'sine', 0.09 * mul, 0.08);
    if (big) {
      this.playTone(620, 960, 0.07, 'sine', 0.08, 0.15);
    }
  }

  // =========================================================================
  // SFX INTERAKSI ANTAR-PEMAIN
  // =========================================================================
  public playHighFive(): void {
    // Tepukan crisp 2 lapis + chime ceria
    this.playNoiseBurst('bandpass', 1450, 950, 1.3, 0.075, 0.3);
    this.playNoiseBurst('highpass', 1900, 1200, 1.0, 0.06, 0.18, 0.015);
    this.playTone(587.33, 587.33, 0.14, 'triangle', 0.16, 0.02);
    this.playTone(880, 880, 0.2, 'triangle', 0.15, 0.08);
  }

  public playPoke(): void {
    // Boop lucu
    this.playTone(300, 620, 0.08, 'sine', 0.22);
    this.playTone(620, 420, 0.09, 'sine', 0.16, 0.06);
  }

  public playHeadpat(): void {
    // Chime hangat lembut
    this.playTone(523.25, 523.25, 0.22, 'sine', 0.15, 0);
    this.playTone(659.25, 659.25, 0.24, 'sine', 0.14, 0.07);
    this.playTone(783.99, 783.99, 0.3, 'triangle', 0.13, 0.14);
  }

  public playPillowThrow(): void {
    // Whoosh udara lembut
    this.playNoiseBurst('bandpass', 480, 1300, 1.4, 0.16, 0.16);
  }

  public playPillowHit(): void {
    // Poof empuk
    this.playTone(140, 58, 0.14, 'sine', 0.24);
    this.playNoiseBurst('lowpass', 720, 240, 0.8, 0.15, 0.18);
  }

  public playWaterSplashSmall(): void {
    this.playNoiseBurst('bandpass', 1400, 620, 1.2, 0.18, 0.2);
    this.playTone(520, 780, 0.07, 'sine', 0.1, 0.04);
  }

  public playGiftSparkle(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.22, 'triangle', 0.13, idx * 0.055);
    });
  }

  // =========================================================================
  // SFX 6 JURUSAN (8 STASIUN)
  // =========================================================================
  public playStationInteract(stationId: SlotId): void {
    if (stationId === 'biologi') {
      // Klik lensa optik + chime daun
      this.playNoiseBurst('highpass', 2400, 1800, 2, 0.03, 0.16);
      this.playTone(698.46, 698.46, 0.18, 'sine', 0.14, 0.04);
      this.playTone(880, 880, 0.24, 'triangle', 0.14, 0.11);
    } else if (stationId === 'kedokteran') {
      // Beep monitor EKG halus
      this.playTone(1046.5, 1046.5, 0.09, 'sine', 0.16, 0);
      this.playTone(1046.5, 1046.5, 0.11, 'sine', 0.16, 0.18);
    } else if (stationId === 'farmasi') {
      // Gelembung cairan blub-blub-blub
      this.playTone(260, 520, 0.08, 'sine', 0.18, 0);
      this.playTone(320, 640, 0.08, 'sine', 0.18, 0.1);
      this.playTone(410, 790, 0.09, 'sine', 0.17, 0.2);
    } else if (stationId === 'ilkom_1' || stationId === 'ilkom_2' || stationId === 'ilkom_3') {
      // Ketikan keyboard mekanik cepat (6 clack berirama)
      for (let i = 0; i < 6; i++) {
        const d = i * 0.065 + (i % 2) * 0.015;
        this.playNoiseBurst('bandpass', 2200 + (i % 3) * 350, 1400, 2.2, 0.028, 0.18, d);
        this.playTone(240 + (i % 3) * 25, 140, 0.025, 'square', 0.05, d);
      }
    } else if (stationId === 'bahasa_inggris') {
      // Balik halaman buku + seruput/chime kopi hangat
      this.playNoiseBurst('bandpass', 1700, 900, 0.9, 0.12, 0.14, 0);
      this.playTone(440, 554.37, 0.22, 'triangle', 0.13, 0.12);
      this.playTone(659.25, 659.25, 0.24, 'sine', 0.11, 0.22);
    } else if (stationId === 'geografi') {
      // Putaran globe kayu & klik kompas ringan
      for (let i = 0; i < 5; i++) {
        this.playTone(320 + i * 45, 220 + i * 30, 0.04, 'triangle', 0.11, i * 0.06);
      }
      this.playTone(784, 784, 0.18, 'sine', 0.12, 0.32);
    }
  }

  // =========================================================================
  // SFX LAINNYA (MEOW KUCING, UI POP, TIDUR, JOIN, RADIO)
  // =========================================================================
  public playMeow(catId?: CatId): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pitchMul = catId === 'oreo' ? 0.92 : 1.08;

    const osc = ctx.createOscillator();
    const formant = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(480 * pitchMul, now);
    osc.frequency.exponentialRampToValueAtTime(700 * pitchMul, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(420 * pitchMul, now + 0.34);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(750 * pitchMul, now);
    formant.frequency.exponentialRampToValueAtTime(1450 * pitchMul, now + 0.12);
    formant.frequency.exponentialRampToValueAtTime(680 * pitchMul, now + 0.34);
    formant.Q.value = 3.5;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    gain.gain.setValueAtTime(0.22, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playUiPop(): void {
    this.playTone(460, 680, 0.055, 'sine', 0.11);
  }

  public playBedSleep(): void {
    // Bunyi kasur empuk + 2 nada lullaby halus
    this.playTone(135, 65, 0.16, 'sine', 0.22);
    this.playNoiseBurst('lowpass', 480, 200, 0.9, 0.14, 0.12);
    this.playTone(392, 392, 0.28, 'sine', 0.1, 0.12);
    this.playTone(329.63, 329.63, 0.36, 'sine', 0.1, 0.26);
  }

  public playPlayerJoin(): void {
    this.playTone(523.25, 523.25, 0.16, 'triangle', 0.13, 0);
    this.playTone(783.99, 783.99, 0.24, 'triangle', 0.13, 0.1);
  }

  public playRadioClick(): void {
    this.playNoiseBurst('bandpass', 1800, 900, 2, 0.04, 0.18);
    this.playTone(480, 560, 0.07, 'square', 0.06, 0.02);
  }

  // =========================================================================
  // SFX TAHAP 2: KEBUN, MANCING, TERNAK AYAM, DAPUR & MAKAN, MANDI & LAPAR
  // =========================================================================
  public playGardenPlant(): void {
    // Suara cangkul / tanah lembut saat menanam
    this.playNoiseBurst('lowpass', 700, 240, 1.0, 0.11, 0.22);
    this.playTone(135, 82, 0.09, 'triangle', 0.16, 0.01);
    this.playNoiseBurst('bandpass', 950, 480, 1.2, 0.09, 0.14, 0.08);
  }

  public playGardenWater(): void {
    // Bunyi siraman air watering can halus
    for (let i = 0; i < 4; i++) {
      const d = i * 0.075;
      this.playNoiseBurst('bandpass', 1900 + i * 160, 1200, 1.3, 0.1, 0.14, d);
      this.playTone(540 + i * 75, 760 + i * 80, 0.055, 'sine', 0.06, d + 0.01);
    }
  }

  public playGardenHarvest(): void {
    // Pop petik + chime cerah panen
    this.playTone(340, 560, 0.06, 'sine', 0.16, 0);
    this.playTone(587.33, 587.33, 0.16, 'triangle', 0.16, 0.05);
    this.playTone(783.99, 783.99, 0.2, 'triangle', 0.15, 0.12);
    this.playTone(1046.5, 1046.5, 0.26, 'sine', 0.14, 0.19);
  }

  public playFishCast(): void {
    // Whoosh lempar joran + plop pelampung masuk air
    this.playNoiseBurst('bandpass', 620, 1750, 1.3, 0.15, 0.16, 0);
    this.playTone(420, 210, 0.08, 'sine', 0.16, 0.18);
    this.playTone(230, 560, 0.075, 'sine', 0.14, 0.24);
    this.playNoiseBurst('bandpass', 1100, 480, 1.4, 0.11, 0.14, 0.2);
  }

  public playFishBite(): void {
    // Tanda ikan menggigit kail!
    this.playTone(680, 960, 0.08, 'triangle', 0.2, 0);
    this.playTone(960, 1180, 0.11, 'triangle', 0.2, 0.09);
    this.playNoiseBurst('bandpass', 1300, 620, 1.2, 0.12, 0.15, 0.04);
  }

  public playFishReel(): void {
    // Gulungan senar klik-klik cepat + cipratan tarik
    for (let i = 0; i < 5; i++) {
      this.playNoiseBurst('highpass', 2400, 1700, 2.4, 0.025, 0.14, i * 0.048);
      this.playTone(520 + i * 55, 620 + i * 65, 0.03, 'triangle', 0.08, i * 0.048);
    }
    this.playNoiseBurst('bandpass', 1500, 520, 1.0, 0.22, 0.2, 0.16);
  }

  public playFishCatch(): void {
    // Mini fanfare ceria saat dapat ikan/udang
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.18 + (i === 3 ? 0.18 : 0), 'triangle', 0.17, i * 0.075);
    });
  }

  public playFishBoot(): void {
    // Bunyi "wah-wah" lucu saat dapat Sepatu Bot Tua
    this.playTone(392, 370, 0.22, 'sawtooth', 0.09, 0);
    this.playTone(349.23, 329.63, 0.22, 'sawtooth', 0.09, 0.22);
    this.playTone(311.13, 240, 0.42, 'sawtooth', 0.095, 0.44);
  }

  public playChickenCluck(): void {
    // Suara petok-petok ayam pixel imut
    const jitter = 0.92 + Math.random() * 0.18;
    this.playTone(620 * jitter, 980 * jitter, 0.055, 'triangle', 0.15, 0);
    this.playTone(920 * jitter, 520 * jitter, 0.07, 'triangle', 0.14, 0.055);
    this.playTone(590 * jitter, 880 * jitter, 0.05, 'triangle', 0.12, 0.15);
    this.playTone(840 * jitter, 490 * jitter, 0.065, 'triangle', 0.11, 0.2);
  }

  public playEggPop(): void {
    // Pop lucu + chime ringan ambil telur
    this.playTone(340, 740, 0.075, 'sine', 0.19, 0);
    this.playTone(784, 988, 0.12, 'triangle', 0.13, 0.065);
  }

  public playFridgeOpen(): void {
    // Klik segel pintu kulkas + dengung ringan
    this.playNoiseBurst('lowpass', 650, 260, 0.9, 0.1, 0.18, 0);
    this.playTone(190, 260, 0.09, 'sine', 0.12, 0.02);
    this.playNoiseBurst('bandpass', 1500, 900, 1.5, 0.07, 0.08, 0.06);
  }

  public playCookSizzle(): void {
    // Suara tumisan / gorengan halus selama ~2.5 detik
    for (let i = 0; i < 6; i++) {
      const d = i * 0.38;
      this.playNoiseBurst('highpass', 2600 + (i % 3) * 350, 1900, 1.0, 0.34, 0.085, d);
      if (i % 2 === 0) {
        this.playNoiseBurst('bandpass', 4200, 2800, 2.5, 0.05, 0.1, d + 0.12);
      }
    }
  }

  public playCookDing(): void {
    // Ding cerah saat masakan matang
    this.playTone(1318.5, 1318.5, 0.38, 'sine', 0.19, 0);
    this.playTone(1760, 1760, 0.42, 'triangle', 0.14, 0.05);
  }

  public playEatMunch(): void {
    // Kunyah ringan 3x + chime puas
    for (let i = 0; i < 3; i++) {
      const d = i * 0.14;
      this.playNoiseBurst('bandpass', 1100 + i * 110, 520, 1.6, 0.07, 0.17, d);
      this.playTone(230 + i * 22, 150, 0.055, 'triangle', 0.12, d);
    }
    this.playTone(659.25, 783.99, 0.18, 'sine', 0.12, 0.44);
  }

  public playStomachRumble(): void {
    // Perut keroncongan sangat pelan & lucu (dipakai dengan cooldown panjang)
    this.playTone(115, 74, 0.24, 'sine', 0.11, 0);
    this.playTone(86, 128, 0.18, 'triangle', 0.08, 0.16);
    this.playTone(110, 68, 0.22, 'sine', 0.09, 0.3);
  }

  public playShowerWater(): void {
    // Guyuran air shower + gelembung busa lembut (~2.6 detik)
    for (let i = 0; i < 5; i++) {
      const d = i * 0.46;
      this.playNoiseBurst('bandpass', 1850, 1350, 0.85, 0.48, 0.12, d);
      this.playTone(540 + (i % 3) * 120, 860 + (i % 2) * 140, 0.07, 'sine', 0.06, d + 0.15);
    }
  }

  public playCleanSparkle(): void {
    // Sparkle chime segar saat selesai mandi (Bersih 100%)
    const notes = [659.25, 783.99, 987.77, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.24, 'sine', 0.13, idx * 0.055);
    });
  }

  public playPlateClink(): void {
    // Bunyi piring keramik ditaruh halus di atas Meja Makan
    this.playTone(1580, 1420, 0.075, 'sine', 0.15, 0);
    this.playTone(2240, 2120, 0.06, 'triangle', 0.09, 0.015);
  }

  public playSinkWater(): void {
    // Kucuran air wastafel dapur saat cuci tangan / bereskan piring
    for (let i = 0; i < 3; i++) {
      const d = i * 0.18;
      this.playNoiseBurst('bandpass', 1750, 1200, 1.1, 0.22, 0.13, d);
      this.playTone(480 + i * 70, 720 + i * 60, 0.06, 'sine', 0.06, d + 0.05);
    }
  }

  public playBagOpen(): void {
    // Resleting / kain tas halus saat membuka Inventory Pribadi
    this.playNoiseBurst('bandpass', 1400, 2400, 1.8, 0.09, 0.12, 0);
    this.playTone(320, 490, 0.07, 'triangle', 0.09, 0.02);
  }

  public playTransferPop(): void {
    // Pop lembut saat memindahkan barang ke/dari Kulkas Bersama
    this.playTone(420, 660, 0.065, 'sine', 0.14, 0);
  }

  public playBagFullBloop(): void {
    // Bloop rendah lembut saat 16 slot tas penuh
    this.playTone(260, 180, 0.11, 'triangle', 0.16, 0);
    this.playTone(210, 150, 0.14, 'triangle', 0.15, 0.11);
  }

  public playLevelUp(): void {
    // Fanfare meriah naik Level!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      const dur = idx === notes.length - 1 ? 0.45 : 0.16;
      this.playTone(n, n, dur, 'triangle', 0.17, idx * 0.075);
      if (idx >= 3) {
        this.playTone(n * 0.5, n * 0.5, dur, 'sine', 0.09, idx * 0.075);
      }
    });
  }

  public playMorningRooster(): void {
    // Melodi fajar hangat + suara kokok ayam jantan ceria saat skip malam ke pagi!
    // 1. Kokok ayam procedural (ku-ku-ru-yuuuk!)
    this.playTone(580, 760, 0.09, 'sawtooth', 0.08, 0.08);
    this.playTone(620, 880, 0.1, 'sawtooth', 0.085, 0.2);
    this.playTone(720, 1060, 0.11, 'sawtooth', 0.09, 0.34);
    this.playTone(1040, 620, 0.36, 'sawtooth', 0.085, 0.47);
    // 2. Melodi fajar hangat di latar
    const dawn = [392.0, 493.88, 587.33, 783.99, 987.77];
    dawn.forEach((n, i) => {
      this.playTone(n, n, 0.48, 'sine', 0.13, 0.25 + i * 0.14);
    });
  }

  public playDoorTransition(): void {
    // Suara lift / pintu halus + langkah transisi zona
    this.playNoiseBurst('lowpass', 720, 260, 1.0, 0.14, 0.18, 0);
    this.playTone(440, 587.33, 0.12, 'triangle', 0.14, 0.08);
    this.playTone(659.25, 880, 0.16, 'sine', 0.13, 0.17);
  }

  public playWheelTick(): void {
    // Klik kayu roda putar Spin the Wheel
    this.playNoiseBurst('highpass', 2600, 1600, 2.2, 0.022, 0.16, 0);
    this.playTone(680, 420, 0.025, 'triangle', 0.11, 0);
  }

  public playWheelWin(): void {
    // Fanfare ceria pemenang Spin the Wheel
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.22 + (i === 3 ? 0.2 : 0), 'triangle', 0.17, i * 0.075);
    });
  }

  public playCameraShutter(): void {
    // Klik shutter mekanik kamera + flash pop
    this.playNoiseBurst('bandpass', 2400, 900, 1.8, 0.04, 0.26, 0);
    this.playTone(1200, 320, 0.035, 'square', 0.08, 0.01);
    this.playNoiseBurst('highpass', 3200, 1800, 1.5, 0.045, 0.22, 0.065);
  }

  public playTelescopeChime(): void {
    // Chime kosmik berkilau saat mengamati bintang di Teropong Rooftop
    const notes = [659.25, 987.77, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.34, 'sine', 0.11, i * 0.08);
    });
  }

  public playBbqGrill(): void {
    // Desis arang BBQ Rooftop
    this.playNoiseBurst('highpass', 2800, 1700, 1.1, 0.36, 0.12, 0);
    this.playNoiseBurst('bandpass', 4000, 2600, 2.2, 0.06, 0.12, 0.12);
    this.playTone(1046.5, 1318.5, 0.18, 'triangle', 0.14, 0.28);
  }

  public playRpsTick(): void {
    this.playTone(540, 620, 0.06, 'triangle', 0.14, 0);
  }

  public playRpsResult(won: boolean): void {
    if (won) {
      this.playTone(587.33, 783.99, 0.14, 'triangle', 0.16, 0);
      this.playTone(880, 1174.66, 0.24, 'triangle', 0.17, 0.1);
    } else {
      this.playTone(392, 311.13, 0.18, 'triangle', 0.14, 0);
      this.playTone(293.66, 220, 0.22, 'triangle', 0.13, 0.14);
    }
  }

  public playCoinClink(): void {
    // Gemerincing koin crisp 2-nada berkilau
    this.playTone(1318.5, 1396.9, 0.08, 'sine', 0.18, 0);
    this.playTone(1760, 1760, 0.18, 'triangle', 0.17, 0.065);
    this.playTone(2637, 2637, 0.14, 'sine', 0.09, 0.09);
  }

  public playDecorPlace(): void {
    // Pop kayu hangat saat memasang dekorasi kamar
    this.playTone(260, 420, 0.08, 'triangle', 0.16, 0);
    this.playTone(520, 660, 0.12, 'sine', 0.13, 0.06);
  }

  public playAquariumSplash(): void {
    // Plop air halus saat menaruh ikan ke Akuarium Mini
    this.playTone(380, 740, 0.09, 'sine', 0.15, 0);
    this.playNoiseBurst('bandpass', 1500, 700, 1.3, 0.14, 0.14, 0.03);
  }

  public playScooterToggle(on: boolean): void {
    if (on) {
      this.playTone(220, 440, 0.1, 'triangle', 0.15, 0);
      this.playTone(440, 660, 0.12, 'sine', 0.13, 0.07);
    } else {
      this.playTone(480, 260, 0.1, 'triangle', 0.14, 0);
    }
  }

  public playScooterRoll(): void {
    // Bunyi roda skuter halus lembut
    this.playNoiseBurst('bandpass', 720, 480, 1.4, 0.045, 0.06, 0);
    this.playTone(150, 180, 0.035, 'triangle', 0.04, 0);
  }

  public playClawDrop(): void {
    this.playTone(520, 220, 0.24, 'square', 0.06, 0);
  }

  public playClawWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this.playTone(n, n, 0.2, 'triangle', 0.16, i * 0.065));
  }

  public playClawMiss(): void {
    this.playTone(340, 240, 0.16, 'triangle', 0.14, 0);
    this.playTone(240, 170, 0.2, 'triangle', 0.13, 0.13);
  }

  public playForagePick(): void {
    // Petikan daun/buah hutan ceria
    this.playNoiseBurst('bandpass', 1900, 1100, 1.4, 0.06, 0.12, 0);
    this.playTone(540, 820, 0.09, 'sine', 0.14, 0.02);
    this.playTone(820, 1046.5, 0.11, 'triangle', 0.12, 0.08);
  }

  public playFireflyCatch(): void {
    // Kilau magis saat menangkap Kunang-Kunang ke dalam toples
    const notes = [880, 1174.66, 1396.91, 1760];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.22, 'sine', 0.12, i * 0.055);
    });
  }

  public playOnsenRelax(): void {
    // Bunyi air hangat tenang + chime rileks saat selesai berendam di Onsen
    this.playNoiseBurst('lowpass', 920, 420, 1.0, 0.32, 0.11, 0);
    this.playTone(523.25, 659.25, 0.26, 'sine', 0.14, 0.06);
    this.playTone(783.99, 1046.5, 0.34, 'sine', 0.13, 0.16);
  }

  public playBoatPaddle(): void {
    // Kayuhan rakit kayu lembut di atas air laut
    this.playNoiseBurst('bandpass', 620, 320, 1.3, 0.16, 0.11, 0);
    this.playTone(190, 140, 0.09, 'triangle', 0.08, 0.01);
  }

  private triggerNightMarketNote(): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmBus || this.settings.muted) return;
    const melody = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 1046.5];
    const freq = melody[this.marketStep % melody.length];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.36);
    osc.connect(gain);
    gain.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  private triggerCaveWaterDrop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmBus || this.settings.muted) return;
    const base = 740 + Math.random() * 520;
    [0, 0.24, 0.5].forEach((delay, idx) => {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * 0.72, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, start + 0.065);
      const peak = 0.055 * Math.pow(0.45, idx);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.16);
      osc.connect(gain);
      gain.connect(this.bgmBus!);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  public playFireworkLaunch(): void {
    this.playTone(420, 1480, 0.48, 'sine', 0.12, 0);
    this.playNoiseBurst('bandpass', 2400, 3800, 2.2, 0.42, 0.09, 0);
    this.playNoiseBurst('lowpass', 380, 90, 0.7, 0.36, 0.28, 0.56);
    this.playNoiseBurst('bandpass', 1900, 820, 0.9, 0.3, 0.22, 0.58);
    this.playTone(165, 52, 0.32, 'triangle', 0.2, 0.56);
    for (let i = 0; i < 5; i++) {
      this.playNoiseBurst('highpass', 3200 + i * 350, 2400, 1.8, 0.055, 0.11, 0.66 + i * 0.075);
      this.playTone(1200 + i * 210, 900 + i * 150, 0.06, 'sine', 0.06, 0.68 + i * 0.075);
    }
  }

  public playLanternRelease(): void {
    this.playNoiseBurst('lowpass', 720, 340, 1.0, 0.28, 0.09, 0);
    [523.25, 659.25, 987.77].forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.36, 'sine', 0.11, i * 0.09);
    });
  }

  public playRingTossThrow(): void {
    this.playNoiseBurst('bandpass', 1800, 900, 1.8, 0.12, 0.13, 0);
    this.playTone(360, 620, 0.1, 'triangle', 0.11, 0);
  }

  public playRingTossResult(tier: 'jackpot' | 'prize' | 'exp' | 'miss'): void {
    if (tier === 'jackpot') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
        this.playTone(n, n, 0.22, 'triangle', 0.17, i * 0.065)
      );
    } else if (tier === 'prize' || tier === 'exp') {
      [587.33, 783.99, 987.77].forEach((n, i) =>
        this.playTone(n, n, 0.18, 'triangle', 0.15, i * 0.07)
      );
    } else {
      this.playTone(310, 210, 0.16, 'triangle', 0.13, 0);
      this.playTone(230, 165, 0.18, 'triangle', 0.12, 0.12);
    }
  }

  public playCaveDiscover(): void {
    const notes = [523.25, 659.25, 783.99, 1174.66, 1567.98, 2093.0];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.01, 0.42, 'sine', 0.13, i * 0.075);
    });
  }

  // =========================================================================
  // SUDUT BAND / JAM SESSION (5 INSTRUMEN SYNTH PROCEDURAL) & SFX 4 MINI-GAME
  // =========================================================================
  public playBandNote(instrument: BandInstrumentId, noteIndex: number): void {
    if (this.settings.muted || this.settings.bandMuted) return;
    this.unlock();
    const ctx = this.ctx;
    const sfx = this.sfxBus;
    if (!ctx || !sfx) return;

    const idx = Math.max(0, Math.min(7, Math.floor(noteIndex)));
    // Tangga nada C Mayor hangat (C4..C5)
    const majorHz = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
    const now = ctx.currentTime;

    if (instrument === 'guitar') {
      // Petikan gitar akustik/elektrik hangat (triangle + sawtooth lowpass decay)
      const freq = majorHz[idx];
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2400, now);
      flt.frequency.exponentialRampToValueAtTime(520, now + 0.35);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.52);
      const g2 = ctx.createGain();
      g2.gain.value = 0.25;
      osc1.connect(flt);
      osc2.connect(g2);
      g2.connect(flt);
      flt.connect(g);
      g.connect(sfx);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.55);
      osc2.stop(now + 0.55);
      return;
    }

    if (instrument === 'keyboard') {
      // Electric Rhodes Piano lembut (sine fundamental + bell harmonic + vibrato)
      const freq = majorHz[idx];
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      const gBell = ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 3, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      gBell.gain.setValueAtTime(0.07, now);
      gBell.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      osc1.connect(g);
      osc2.connect(gBell);
      gBell.connect(g);
      g.connect(sfx);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.68);
      osc2.stop(now + 0.2);
      return;
    }

    if (instrument === 'bass') {
      // Bass elektrik dalam (1 oktaf di bawah gitar, lowpass punchy)
      const freq = majorHz[idx] * 0.5;
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(520, now);
      flt.frequency.exponentialRampToValueAtTime(160, now + 0.3);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(flt);
      flt.connect(g);
      g.connect(sfx);
      osc.start(now);
      osc.stop(now + 0.48);
      return;
    }

    if (instrument === 'drums') {
      // 8-Pad Drum Kit Procedural: 0 Kick, 1 Snare, 2 HiHat, 3 OpenHat, 4 LowTom, 5 HighTom, 6 Crash, 7 Clap
      if (idx === 0) {
        this.playTone(145, 42, 0.19, 'sine', 0.38, 0);
        this.playTone(90, 34, 0.14, 'triangle', 0.22, 0);
      } else if (idx === 1) {
        this.playTone(210, 110, 0.09, 'triangle', 0.24, 0);
        this.playNoiseBurst('highpass', 1600, 900, 1.0, 0.15, 0.26, 0);
      } else if (idx === 2) {
        this.playNoiseBurst('highpass', 6200, 5000, 1.8, 0.055, 0.18, 0);
      } else if (idx === 3) {
        this.playNoiseBurst('highpass', 5200, 3800, 1.4, 0.24, 0.19, 0);
      } else if (idx === 4) {
        this.playTone(135, 76, 0.2, 'sine', 0.3, 0);
      } else if (idx === 5) {
        this.playTone(225, 130, 0.17, 'sine', 0.28, 0);
      } else if (idx === 6) {
        this.playNoiseBurst('bandpass', 4200, 2600, 0.8, 0.52, 0.22, 0);
      } else {
        this.playNoiseBurst('bandpass', 1900, 1200, 1.5, 0.05, 0.22, 0);
        this.playNoiseBurst('bandpass', 1750, 1050, 1.4, 0.11, 0.2, 0.028);
      }
      return;
    }

    // Marakas (8 pola kocokan / aksen shaker bervariasi)
    const bright = 3200 + idx * 420;
    this.playNoiseBurst('bandpass', bright, bright * 0.72, 2.2, 0.075, 0.18, 0);
    if (idx % 2 === 1) {
      this.playNoiseBurst('bandpass', bright * 1.15, bright * 0.85, 2.4, 0.055, 0.13, 0.075);
    }
  }

  public playHideSeekBell(): void {
    this.playTone(880, 880, 0.28, 'sine', 0.2, 0);
    this.playTone(1318.5, 1318.5, 0.34, 'sine', 0.16, 0.08);
    this.playTone(1760, 1760, 0.42, 'sine', 0.12, 0.16);
  }

  public playHideSeekCatch(): void {
    this.playTone(523.25, 783.99, 0.12, 'triangle', 0.22, 0);
    this.playTone(783.99, 1046.5, 0.16, 'triangle', 0.22, 0.09);
  }

  public playGarticCorrect(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
      this.playTone(n, n, 0.18, 'triangle', 0.17, i * 0.06)
    );
  }

  public playRaceCountdown(isGo: boolean): void {
    if (isGo) {
      this.playTone(880, 1174.66, 0.28, 'triangle', 0.24, 0);
      this.playTone(1318.5, 1318.5, 0.32, 'sine', 0.18, 0.05);
    } else {
      this.playTone(440, 440, 0.15, 'square', 0.12, 0);
    }
  }

  public playRaceCheckpoint(): void {
    this.playTone(659.25, 880, 0.09, 'triangle', 0.18, 0);
    this.playTone(987.77, 1174.66, 0.12, 'sine', 0.14, 0.05);
  }

  public playRaceFinish(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) =>
      this.playTone(n, n, 0.24, 'triangle', 0.18, i * 0.06)
    );
  }

  public playBombTick(urgent = false): void {
    const freq = urgent ? 980 : 620;
    this.playTone(freq, freq * 0.82, 0.055, 'square', urgent ? 0.11 : 0.075, 0);
  }

  public playWordChainAccept(combo = 1): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1) % scale.length)];
    this.playTone(base, base * 1.25, 0.11, 'triangle', 0.19, 0);
    this.playTone(base * 1.5, base * 1.5, 0.14, 'sine', 0.14, 0.05);
  }

  public playWordChainReject(): void {
    this.playTone(210, 170, 0.11, 'sawtooth', 0.14, 0);
    this.playTone(170, 140, 0.12, 'sawtooth', 0.12, 0.09);
  }

  public playBombExplode(): void {
    this.playNoiseBurst('lowpass', 950, 120, 0.8, 0.55, 0.34, 0);
    this.playTone(135, 34, 0.42, 'sawtooth', 0.26, 0);
    this.playTone(95, 28, 0.48, 'sine', 0.32, 0.02);
  }

  public playWordChainWin(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
      this.playTone(n, n, 0.22, 'triangle', 0.19, i * 0.07)
    );
  }
}

export const soundManager = new SoundManager();
