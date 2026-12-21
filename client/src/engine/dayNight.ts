import type { TimeOverrideMode, TimePhase } from '../types';

export interface DayNightAtmosphere {
  phase: TimePhase;
  label: string;
  icon: string;
  timeText: string;
  gameDay: number;
  gameMinutes: number;
  // Pass 1 Lightmap darkness overlay (dilubangi destination-out oleh sumber cahaya!)
  darknessColor: string | null;
  // Morning / golden hour subtle warm wash (tanpa cutout)
  morningTint: string | null;
  // Warna langit jendela dinding apartemen
  windowSkyTop: string;
  windowSkyBottom: string;
  showWindowStars: boolean;
  showWindowMoon: boolean;
  showWindowSun: boolean;
  // Status pencahayaan & objek musiman
  indoorLampsActive: boolean;
  outdoorLampsOn: boolean;
  stringLightsIntensity: number; // 0..1
  campfireOn: boolean;
  poolSunSparkle: boolean;
  poolNightGlow: boolean;
  additiveBoost: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/**
 * Menentukan fase waktu dari menit game (0..1439) atau Date:
 * - Pagi  : 06:00 – 10:59 (360..659)
 * - Siang : 11:00 – 15:59 (660..959)
 * - Sore  : 16:00 – 18:29 (960..1109)
 * - Malam : 18:30 – 05:59 (1110..1439, 0..359)
 */
export function resolveTimePhaseFromMinutes(
  minutes: number,
  override: TimeOverrideMode = 'auto'
): TimePhase {
  if (override !== 'auto') return override;
  const mins = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  if (mins >= 360 && mins < 660) return 'pagi';
  if (mins >= 660 && mins < 960) return 'siang';
  if (mins >= 960 && mins < 1110) return 'sore';
  return 'malam';
}

export function resolveTimePhase(dateOrMinutes: Date | number, override: TimeOverrideMode): TimePhase {
  const mins =
    typeof dateOrMinutes === 'number'
      ? dateOrMinutes
      : dateOrMinutes.getHours() * 60 + dateOrMinutes.getMinutes();
  return resolveTimePhaseFromMinutes(mins, override);
}

export function formatGameMinutesHHMM(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatClockHHMM(date: Date): string {
  return formatGameMinutesHHMM(date.getHours() * 60 + date.getMinutes());
}

/**
 * Menghitung atmosfer pencahayaan 2-pass secara kontinu mengikuti jam dunia game server
 * (1 menit nyata = 1 jam game) dengan transisi halus fajar (05:30-06:30) dan senja (16:00-19:00).
 */
export function getDayNightAtmosphere(
  dateOrMinutes: Date | number,
  override: TimeOverrideMode,
  gameDay = 1
): DayNightAtmosphere {
  const rawMins =
    typeof dateOrMinutes === 'number'
      ? ((dateOrMinutes % 1440) + 1440) % 1440
      : dateOrMinutes.getHours() * 60 + dateOrMinutes.getMinutes();

  const phase = resolveTimePhaseFromMinutes(rawMins, override);
  const effectiveMins =
    override === 'auto'
      ? rawMins
      : phase === 'pagi'
        ? 480
        : phase === 'siang'
          ? 780
          : phase === 'sore'
            ? 1035
            : 1260;

  const timeText = formatGameMinutesHHMM(effectiveMins);

  if (phase === 'pagi') {
    // Transisi lembut dari sisa fajar (06:00..06:40) ke pagi segar
    const dawnFade = effectiveMins < 400 ? clamp01(1 - (effectiveMins - 360) / 40) : 0;
    return {
      phase,
      label: 'Pagi',
      icon: '🌤️',
      timeText,
      gameDay,
      gameMinutes: effectiveMins,
      darknessColor:
        dawnFade > 0.04 ? `rgba(22, 24, 52, ${(dawnFade * 0.24).toFixed(3)})` : null,
      morningTint: `rgba(255, 240, 200, ${(0.07 + dawnFade * 0.05).toFixed(3)})`,
      windowSkyTop: '#7dd3fc',
      windowSkyBottom: '#e0f2fe',
      showWindowStars: false,
      showWindowMoon: false,
      showWindowSun: true,
      indoorLampsActive: dawnFade > 0.25,
      outdoorLampsOn: false,
      stringLightsIntensity: dawnFade * 0.35,
      campfireOn: false,
      poolSunSparkle: true,
      poolNightGlow: false,
      additiveBoost: 0.25 + dawnFade * 0.2,
    };
  }

  if (phase === 'siang') {
    return {
      phase,
      label: 'Siang',
      icon: '☀️',
      timeText,
      gameDay,
      gameMinutes: effectiveMins,
      darknessColor: null,
      morningTint: null,
      windowSkyTop: '#38bdf8',
      windowSkyBottom: '#bae6fd',
      showWindowStars: false,
      showWindowMoon: false,
      showWindowSun: true,
      indoorLampsActive: false,
      outdoorLampsOn: false,
      stringLightsIntensity: 0,
      campfireOn: false,
      poolSunSparkle: true,
      poolNightGlow: false,
      additiveBoost: 0.2,
    };
  }

  if (phase === 'sore') {
    // Transisi halus senja 16:00 (960) -> 18:30 (1110)
    const t = clamp01((effectiveMins - 960) / 150);
    const darkAlpha = lerp(0.14, 0.34, t);
    const r = Math.round(lerp(56, 26, t));
    const g = Math.round(lerp(26, 20, t));
    const b = Math.round(lerp(18, 38, t));
    return {
      phase,
      label: 'Sore',
      icon: '🌅',
      timeText,
      gameDay,
      gameMinutes: effectiveMins,
      darknessColor: `rgba(${r}, ${g}, ${b}, ${darkAlpha.toFixed(3)})`,
      morningTint: `rgba(248, 148, 82, ${lerp(0.09, 0.03, t).toFixed(3)})`,
      windowSkyTop: t > 0.7 ? '#7c2d12' : '#c2410c',
      windowSkyBottom: t > 0.7 ? '#fb923c' : '#fdba74',
      showWindowStars: t > 0.78,
      showWindowMoon: false,
      showWindowSun: t < 0.8,
      indoorLampsActive: true,
      outdoorLampsOn: true,
      stringLightsIntensity: lerp(0.55, 0.9, t),
      campfireOn: effectiveMins >= 1080, // Api unggun menyala mulai 18:00
      poolSunSparkle: false,
      poolNightGlow: t > 0.65,
      additiveBoost: lerp(0.62, 0.88, t),
    };
  }

  // Malam (18:30 – 05:59), dengan sedikit cerah menjelang subuh 05:20..05:59
  const preDawn = effectiveMins >= 320 && effectiveMins < 360 ? clamp01((effectiveMins - 320) / 40) : 0;
  const nightAlpha = lerp(0.58, 0.3, preDawn);
  return {
    phase: 'malam',
    label: 'Malam',
    icon: '🌙',
    timeText,
    gameDay,
    gameMinutes: effectiveMins,
    darknessColor: `rgba(12, 16, 36, ${nightAlpha.toFixed(3)})`,
    morningTint: preDawn > 0.2 ? `rgba(255, 196, 130, ${(preDawn * 0.06).toFixed(3)})` : null,
    windowSkyTop: preDawn > 0.4 ? '#312e81' : '#172042',
    windowSkyBottom: preDawn > 0.4 ? '#fb923c' : '#27386b',
    showWindowStars: preDawn < 0.65,
    showWindowMoon: preDawn < 0.7,
    showWindowSun: false,
    indoorLampsActive: true,
    outdoorLampsOn: true,
    stringLightsIntensity: lerp(1, 0.6, preDawn),
    campfireOn: true,
    poolSunSparkle: false,
    poolNightGlow: true,
    additiveBoost: lerp(1, 0.7, preDawn),
  };
}
