import type { BandInstrumentId, Direction, RaceTrackId } from '../types';

export interface BandInstrumentMeta {
  id: BandInstrumentId;
  name: string;
  icon: string;
  color: string;
  keyLabels: [string, string, string, string, string, string, string, string];
}

export const BAND_INSTRUMENTS: Record<BandInstrumentId, BandInstrumentMeta> = {
  guitar: {
    id: 'guitar',
    name: 'Gitar',
    icon: '🎸',
    color: '#f97316',
    keyLabels: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C5'],
  },
  keyboard: {
    id: 'keyboard',
    name: 'Keyboard',
    icon: '🎹',
    color: '#38bdf8',
    keyLabels: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C5'],
  },
  drums: {
    id: 'drums',
    name: 'Drum',
    icon: '🥁',
    color: '#ef4444',
    keyLabels: ['Kick', 'Snare', 'HiHat', 'Open', 'TomL', 'TomH', 'Crash', 'Clap'],
  },
  bass: {
    id: 'bass',
    name: 'Bass',
    icon: '🎸',
    color: '#a855f7',
    keyLabels: ['C2', 'D2', 'E2', 'F2', 'G2', 'A2', 'B2', 'C3'],
  },
  maracas: {
    id: 'maracas',
    name: 'Marakas',
    icon: '🪇',
    color: '#facc15',
    keyLabels: ['Chk', 'Ch-k', 'Shk', 'Sh-k', 'Tsk', 'Ts-k', 'Rll', 'Brst'],
  },
};

export const BAND_INSTRUMENT_ORDER: BandInstrumentId[] = [
  'guitar',
  'keyboard',
  'drums',
  'bass',
  'maracas',
];

/** Ekstrak BandInstrumentId dari seatId seperti 'band_street_guitar' atau 'band_roof_drums' */
export function getBandInstrumentFromSeatId(seatId?: string | null): BandInstrumentId | null {
  if (!seatId || !seatId.startsWith('band_')) return null;
  for (const inst of BAND_INSTRUMENT_ORDER) {
    if (seatId.endsWith(`_${inst}`)) return inst;
  }
  return null;
}

export interface RaceCheckpoint {
  gx: number;
  gy: number;
  radius: number;
  label: string;
}

export interface RaceTrackMeta {
  id: RaceTrackId;
  name: string;
  startSpot: { gx: number; gy: number; direction: Direction };
  checkpoints: RaceCheckpoint[];
}

export const RACE_TRACKS: Record<RaceTrackId, RaceTrackMeta> = {
  street: {
    id: 'street',
    name: 'Sirkuit Jalan Kompleks',
    startSpot: { gx: 18.0, gy: 15.2, direction: 'down_right' },
    checkpoints: [
      { gx: 23.6, gy: 15.2, radius: 1.9, label: 'Boulevard Timur' },
      { gx: 28.0, gy: 15.4, radius: 1.9, label: 'Tikungan Pasar' },
      { gx: 27.6, gy: 19.6, radius: 1.9, label: 'Taman Timur' },
      { gx: 23.5, gy: 22.8, radius: 1.9, label: 'Plaza Selatan' },
      { gx: 17.8, gy: 23.6, radius: 1.9, label: 'Air Mancur' },
      { gx: 13.0, gy: 18.8, radius: 1.9, label: 'Taman Barat' },
      { gx: 7.4, gy: 15.2, radius: 1.9, label: 'Ujung Barat' },
      { gx: 18.0, gy: 15.2, radius: 2.0, label: 'FINISH 🏁' },
    ],
  },
  beach: {
    id: 'beach',
    name: 'Sirkuit Pesisir Pantai',
    startSpot: { gx: 14.4, gy: 8.6, direction: 'down_right' },
    checkpoints: [
      { gx: 20.6, gy: 8.8, radius: 1.9, label: 'Pasir Timur' },
      { gx: 26.4, gy: 8.8, radius: 1.9, label: 'Kelapa Utara' },
      { gx: 26.8, gy: 13.6, radius: 1.9, label: 'Tepi Ombak Timur' },
      { gx: 21.2, gy: 13.8, radius: 1.9, label: 'Pesisir Tengah' },
      { gx: 14.2, gy: 13.6, radius: 1.9, label: 'Gerbang Dermaga' },
      { gx: 8.2, gy: 13.6, radius: 1.9, label: 'Tepi Ombak Barat' },
      { gx: 7.8, gy: 8.8, radius: 1.9, label: 'Kelapa Barat' },
      { gx: 14.4, gy: 8.6, radius: 2.0, label: 'FINISH 🏁' },
    ],
  },
};

export function formatRaceTime(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
