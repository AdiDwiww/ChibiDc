import type { BandInstrumentId, RaceLeaderboardEntry, RaceTrackId } from './types.js';

export interface GarticWordEntry {
  word: string;
  category: 'Benda' | 'Hewan' | 'Makanan' | 'Kampus & IT';
}

export const GARTIC_WORD_BANK: GarticWordEntry[] = [
  // Benda sehari-hari (16)
  { word: 'payung', category: 'Benda' },
  { word: 'gitar', category: 'Benda' },
  { word: 'sepeda', category: 'Benda' },
  { word: 'kamera', category: 'Benda' },
  { word: 'lampu', category: 'Benda' },
  { word: 'kacamata', category: 'Benda' },
  { word: 'jam tangan', category: 'Benda' },
  { word: 'bantal', category: 'Benda' },
  { word: 'skuter', category: 'Benda' },
  { word: 'kipas angin', category: 'Benda' },
  { word: 'ransel', category: 'Benda' },
  { word: 'headphone', category: 'Benda' },
  { word: 'lentera', category: 'Benda' },
  { word: 'kompas', category: 'Benda' },
  { word: 'teropong', category: 'Benda' },
  { word: 'kulkas', category: 'Benda' },

  // Hewan (16)
  { word: 'kucing', category: 'Hewan' },
  { word: 'ayam', category: 'Hewan' },
  { word: 'gajah', category: 'Hewan' },
  { word: 'jerapah', category: 'Hewan' },
  { word: 'penguin', category: 'Hewan' },
  { word: 'kepiting', category: 'Hewan' },
  { word: 'gurita', category: 'Hewan' },
  { word: 'kupu kupu', category: 'Hewan' },
  { word: 'panda', category: 'Hewan' },
  { word: 'bebek', category: 'Hewan' },
  { word: 'lumba lumba', category: 'Hewan' },
  { word: 'komodo', category: 'Hewan' },
  { word: 'kelinci', category: 'Hewan' },
  { word: 'burung hantu', category: 'Hewan' },
  { word: 'ikan paus', category: 'Hewan' },
  { word: 'kura kura', category: 'Hewan' },

  // Makanan Indonesia (16)
  { word: 'nasi goreng', category: 'Makanan' },
  { word: 'sate ayam', category: 'Makanan' },
  { word: 'bakso', category: 'Makanan' },
  { word: 'rendang', category: 'Makanan' },
  { word: 'martabak', category: 'Makanan' },
  { word: 'mie ayam', category: 'Makanan' },
  { word: 'klepon', category: 'Makanan' },
  { word: 'pisang goreng', category: 'Makanan' },
  { word: 'es cendol', category: 'Makanan' },
  { word: 'pempek', category: 'Makanan' },
  { word: 'soto ayam', category: 'Makanan' },
  { word: 'kerupuk', category: 'Makanan' },
  { word: 'tempe', category: 'Makanan' },
  { word: 'jagung bakar', category: 'Makanan' },
  { word: 'es krim', category: 'Makanan' },
  { word: 'ramen', category: 'Makanan' },

  // Istilah Kampus & IT (16)
  { word: 'skripsi', category: 'Kampus & IT' },
  { word: 'laptop', category: 'Kampus & IT' },
  { word: 'mikroskop', category: 'Kampus & IT' },
  { word: 'stetoskop', category: 'Kampus & IT' },
  { word: 'globe', category: 'Kampus & IT' },
  { word: 'toga wisuda', category: 'Kampus & IT' },
  { word: 'keyboard', category: 'Kampus & IT' },
  { word: 'server', category: 'Kampus & IT' },
  { word: 'wifi', category: 'Kampus & IT' },
  { word: 'robot', category: 'Kampus & IT' },
  { word: 'bug kode', category: 'Kampus & IT' },
  { word: 'papan tulis', category: 'Kampus & IT' },
  { word: 'tabung reaksi', category: 'Kampus & IT' },
  { word: 'kopi begadang', category: 'Kampus & IT' },
  { word: 'deadline', category: 'Kampus & IT' },
  { word: 'presentasi', category: 'Kampus & IT' },
];

export const VALID_BAND_INSTRUMENTS = new Set<BandInstrumentId>([
  'guitar',
  'keyboard',
  'drums',
  'bass',
  'maracas',
]);

export const RACE_START_SPOTS: Record<
  RaceTrackId,
  { gx: number; gy: number; direction: 'down_right' | 'down_left' }
> = {
  street: { gx: 18.0, gy: 15.2, direction: 'down_right' },
  beach: { gx: 14.4, gy: 8.6, direction: 'down_right' },
};

export function normalizeGuessText(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

export function maskSecretWord(word: string): string {
  return word
    .split('')
    .map((ch) => (ch === ' ' ? '  ' : '_'))
    .join(' ');
}

export function createInitialRaceLeaderboards(): Record<RaceTrackId, RaceLeaderboardEntry[]> {
  return {
    street: [],
    beach: [],
  };
}

export function formatRaceTimeServer(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
