import type { TimeOverrideMode, TimePhase } from '../types';

export interface DayNightAtmosphere {
  phase: TimePhase;
  label: string;
  icon: string;
  timeText: string;
  // Pass 1 Lightmap darkness overlay (dilubangi destination-out oleh sumber cahaya!)
  darknessColor: string | null;
  // Morning subtle warm wash (tanpa cutout)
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
  stringLightsIntensity: number; // 0 = mati, 0.7 = sore lembut, 1 = malam penuh
  campfireOn: boolean;
  poolSunSparkle: boolean;
  poolNightGlow: boolean;
  additiveBoost: number;
}

/**
 * Menentukan fase waktu lokal secara akurat:
 * - Pagi  : 06:00 – 10:59
 * - Siang : 11:00 – 15:59
 * - Sore  : 16:00 – 18:29
 * - Malam : 18:30 – 05:59
 */
export function resolveTimePhase(date: Date, override: TimeOverrideMode): TimePhase {
  if (override !== 'auto') return override;
  const mins = date.getHours() * 60 + date.getMinutes();
  if (mins >= 6 * 60 && mins < 11 * 60) return 'pagi';
  if (mins >= 11 * 60 && mins < 16 * 60) return 'siang';
  if (mins >= 16 * 60 && mins < 18 * 60 + 30) return 'sore';
  return 'malam';
}

export function formatClockHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getDayNightAtmosphere(
  date: Date,
  override: TimeOverrideMode
): DayNightAtmosphere {
  const phase = resolveTimePhase(date, override);
  const timeText =
    override === 'auto'
      ? formatClockHHMM(date)
      : phase === 'pagi'
        ? '08:00'
        : phase === 'siang'
          ? '13:00'
          : phase === 'sore'
            ? '17:15'
            : '21:00';

  if (phase === 'pagi') {
    return {
      phase,
      label: 'Pagi',
      icon: '🌤️',
      timeText,
      darknessColor: null,
      morningTint: 'rgba(255, 244, 210, 0.07)',
      windowSkyTop: '#7dd3fc',
      windowSkyBottom: '#e0f2fe',
      showWindowStars: false,
      showWindowMoon: false,
      showWindowSun: true,
      indoorLampsActive: false,
      outdoorLampsOn: false,
      stringLightsIntensity: 0,
      campfireOn: false,
      poolSunSparkle: true,
      poolNightGlow: false,
      additiveBoost: 0.25,
    };
  }

  if (phase === 'siang') {
    return {
      phase,
      label: 'Siang',
      icon: '☀️',
      timeText,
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
    return {
      phase,
      label: 'Sore',
      icon: '🌅',
      timeText,
      darknessColor: 'rgba(45, 22, 18, 0.22)',
      morningTint: 'rgba(248, 148, 82, 0.08)',
      windowSkyTop: '#c2410c',
      windowSkyBottom: '#fdba74',
      showWindowStars: false,
      showWindowMoon: false,
      showWindowSun: true,
      indoorLampsActive: true,
      outdoorLampsOn: true,
      stringLightsIntensity: 0.72,
      campfireOn: false,
      poolSunSparkle: false,
      poolNightGlow: false,
      additiveBoost: 0.72,
    };
  }

  return {
    phase: 'malam',
    label: 'Malam',
    icon: '🌙',
    timeText,
    darknessColor: 'rgba(12, 16, 36, 0.58)',
    morningTint: null,
    windowSkyTop: '#172042',
    windowSkyBottom: '#27386b',
    showWindowStars: true,
    showWindowMoon: true,
    showWindowSun: false,
    indoorLampsActive: true,
    outdoorLampsOn: true,
    stringLightsIntensity: 1,
    campfireOn: true,
    poolSunSparkle: false,
    poolNightGlow: true,
    additiveBoost: 1,
  };
}
