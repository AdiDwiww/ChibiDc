import type {
  AvatarConfig,
  BedSpot,
  ClickableSpot,
  CropId,
  Direction,
  GridBox,
  HairStyle,
  HeadAccessory,
  IngredientId,
  IsoSeat,
  MajorGiftItem,
  MapZoneDef,
  MapZoneId,
  OutfitStyle,
  QuickMode,
  RecipeId,
  RoomStation,
  SlotId,
  SlotMeta,
  WallSegment,
} from '../types';

export { GRID_SIZE, ROOM_HEIGHT, ROOM_WIDTH, TILE_H, TILE_W } from '../engine/isoPrimitives';

export const CAMERA_VIEW_NORMAL = { w: 480, h: 270 };
export const CAMERA_VIEW_CLOSEUP = { w: 288, h: 162 };

export const SPRITE_WIDTH = 32;
export const SPRITE_HEIGHT = 36;

export const SCREEN_MOVE_SPEED = 88;
export const SWIM_SPEED_MULTIPLIER = 0.62;

// Batas jalan kompleks 46x46 (di dalam pagar tanaman hijau x: 4..43, y: 4..41)
export const WALKABLE_GRID = {
  minX: 4.4,
  maxX: 42.2,
  minY: 4.4,
  maxY: 40.4,
};

// Kolam renang air besar untuk 8 orang (10x7 tile)
export const POOL_WATER_BOUNDS: GridBox = {
  minX: 21.1,
  maxX: 30.9,
  minY: 25.1,
  maxY: 31.9,
};

export const CAMPFIRE_POS = { gx: 12.5, gy: 28.0 };

// Properti Radio / Speaker Retro di Ruang Tengah (ganti cuaca Cerah <-> Hujan + toggle Lo-Fi BGM)
export const RADIO_PROP = {
  footprint: { minX: 11.45, maxX: 12.35, minY: 13.25, maxY: 14.05 } as GridBox,
  interactSpot: { gx: 12.15, gy: 14.65, direction: 'up_right' as Direction },
  promptAnchor: { gx: 11.9, gy: 13.65, gz: 26 },
  interactRadius: 1.75,
};

// =========================================================================
// PROPERTI CO-LIVING & MINI-FARMING (Dapur, Kamar Mandi, Kebun, Ayam, Kolam Ikan)
// =========================================================================
export const KITCHEN_PROPS = {
  fridge: {
    footprint: { minX: 6.2, maxX: 7.35, minY: 20.15, maxY: 21.1 } as GridBox,
    interactSpot: { gx: 6.8, gy: 21.65, direction: 'up_right' as Direction },
    promptAnchor: { gx: 6.75, gy: 20.6, gz: 34 },
    interactRadius: 1.8,
  },
  stove: {
    footprint: { minX: 7.6, maxX: 9.45, minY: 20.15, maxY: 21.1 } as GridBox,
    interactSpot: { gx: 8.5, gy: 21.65, direction: 'up_right' as Direction },
    promptAnchor: { gx: 8.5, gy: 20.6, gz: 28 },
    interactRadius: 1.85,
  },
  diningTable: { minX: 7.45, maxX: 10.35, minY: 22.35, maxY: 23.15 } as GridBox,
};

export const SHOWER_BOOTHS: Array<{
  id: 'shower_1' | 'shower_2';
  label: string;
  footprint: GridBox;
  standSpot: IsoSeat;
  promptAnchor: { gx: number; gy: number; gz: number };
}> = [
  {
    id: 'shower_1',
    label: 'Shower 1',
    footprint: { minX: 28.65, maxX: 30.45, minY: 20.18, maxY: 21.85 },
    standSpot: { gx: 29.55, gy: 21.1, direction: 'down_left' },
    promptAnchor: { gx: 29.55, gy: 20.9, gz: 30 },
  },
  {
    id: 'shower_2',
    label: 'Shower 2',
    footprint: { minX: 30.85, maxX: 32.65, minY: 20.18, maxY: 21.85 },
    standSpot: { gx: 31.75, gy: 21.1, direction: 'down_left' },
    promptAnchor: { gx: 31.75, gy: 20.9, gz: 30 },
  },
];

export const GARDEN_PLOTS: Array<{
  id: number;
  cx: number;
  cy: number;
  footprint: GridBox;
  promptAnchor: { gx: number; gy: number; gz: number };
}> = [
  { id: 0, cx: 7.4, cy: 35.5, footprint: { minX: 6.7, maxX: 8.1, minY: 34.9, maxY: 36.1 }, promptAnchor: { gx: 7.4, gy: 35.5, gz: 16 } },
  { id: 1, cx: 9.6, cy: 35.5, footprint: { minX: 8.9, maxX: 10.3, minY: 34.9, maxY: 36.1 }, promptAnchor: { gx: 9.6, gy: 35.5, gz: 16 } },
  { id: 2, cx: 11.8, cy: 35.5, footprint: { minX: 11.1, maxX: 12.5, minY: 34.9, maxY: 36.1 }, promptAnchor: { gx: 11.8, gy: 35.5, gz: 16 } },
  { id: 3, cx: 14.0, cy: 35.5, footprint: { minX: 13.3, maxX: 14.7, minY: 34.9, maxY: 36.1 }, promptAnchor: { gx: 14.0, gy: 35.5, gz: 16 } },
  { id: 4, cx: 7.4, cy: 37.7, footprint: { minX: 6.7, maxX: 8.1, minY: 37.1, maxY: 38.3 }, promptAnchor: { gx: 7.4, gy: 37.7, gz: 16 } },
  { id: 5, cx: 9.6, cy: 37.7, footprint: { minX: 8.9, maxX: 10.3, minY: 37.1, maxY: 38.3 }, promptAnchor: { gx: 9.6, gy: 37.7, gz: 16 } },
  { id: 6, cx: 11.8, cy: 37.7, footprint: { minX: 11.1, maxX: 12.5, minY: 37.1, maxY: 38.3 }, promptAnchor: { gx: 11.8, gy: 37.7, gz: 16 } },
  { id: 7, cx: 14.0, cy: 37.7, footprint: { minX: 13.3, maxX: 14.7, minY: 37.1, maxY: 38.3 }, promptAnchor: { gx: 14.0, gy: 37.7, gz: 16 } },
];

export const COOP_PROPS = {
  house: { minX: 17.0, maxX: 18.7, minY: 34.85, maxY: 36.35 } as GridBox,
  trough: {
    footprint: { minX: 19.6, maxX: 21.3, minY: 37.5, maxY: 38.25 } as GridBox,
    interactSpot: { gx: 20.45, gy: 36.9, direction: 'down_right' as Direction },
    promptAnchor: { gx: 20.45, gy: 37.85, gz: 18 },
    interactRadius: 1.85,
  },
  nest: {
    footprint: { minX: 22.3, maxX: 23.8, minY: 35.0, maxY: 36.2 } as GridBox,
    interactSpot: { gx: 21.6, gy: 35.7, direction: 'down_right' as Direction },
    promptAnchor: { gx: 23.05, gy: 35.6, gz: 20 },
    interactRadius: 1.95,
  },
};

export const FISH_POND_PROP = {
  waterBounds: { minX: 35.7, maxX: 40.3, minY: 26.2, maxY: 32.8 } as GridBox,
  pierFootprint: { minX: 34.4, maxX: 35.65, minY: 28.4, maxY: 30.2 } as GridBox,
  interactSpot: { gx: 35.15, gy: 29.3, direction: 'down_right' as Direction },
  bobberSpot: { gx: 37.5, gy: 29.3 },
  promptAnchor: { gx: 35.5, gy: 29.3, gz: 22 },
  interactRadius: 1.95,
};

export interface CropMeta {
  id: CropId;
  name: string;
  icon: string;
  growSec: number;
  color: string;
  fruitColor: string;
}

export const CROP_DEFS: Record<CropId, CropMeta> = {
  tomat: { id: 'tomat', name: 'Tomat', icon: '🍅', growSec: 75, color: '#22c55e', fruitColor: '#ef4444' },
  bayam: { id: 'bayam', name: 'Bayam', icon: '🥬', growSec: 60, color: '#16a34a', fruitColor: '#86efac' },
  jagung: { id: 'jagung', name: 'Jagung', icon: '🌽', growSec: 85, color: '#65a30d', fruitColor: '#facc15' },
  stroberi: { id: 'stroberi', name: 'Stroberi', icon: '🍓', growSec: 90, color: '#22c55e', fruitColor: '#fb7185' },
  cabai: { id: 'cabai', name: 'Cabai', icon: '🌶️', growSec: 70, color: '#15803d', fruitColor: '#dc2626' },
};
export const CROP_LIST: CropMeta[] = Object.values(CROP_DEFS);

export interface IngredientMeta {
  id: IngredientId;
  name: string;
  icon: string;
  category: 'pokok' | 'kebun' | 'kolam' | 'ternak';
}

export const INGREDIENT_DEFS: Record<IngredientId, IngredientMeta> = {
  mie: { id: 'mie', name: 'Mie', icon: '🍜', category: 'pokok' },
  beras: { id: 'beras', name: 'Beras', icon: '🍚', category: 'pokok' },
  susu: { id: 'susu', name: 'Susu', icon: '🥛', category: 'pokok' },
  telur: { id: 'telur', name: 'Telur Segar', icon: '🥚', category: 'ternak' },
  tomat: { id: 'tomat', name: 'Tomat', icon: '🍅', category: 'kebun' },
  bayam: { id: 'bayam', name: 'Bayam', icon: '🥬', category: 'kebun' },
  jagung: { id: 'jagung', name: 'Jagung', icon: '🌽', category: 'kebun' },
  stroberi: { id: 'stroberi', name: 'Stroberi', icon: '🍓', category: 'kebun' },
  cabai: { id: 'cabai', name: 'Cabai', icon: '🌶️', category: 'kebun' },
  ikan_nila: { id: 'ikan_nila', name: 'Ikan Nila', icon: '🐟', category: 'kolam' },
  ikan_mas: { id: 'ikan_mas', name: 'Ikan Mas', icon: '🐠', category: 'kolam' },
  udang: { id: 'udang', name: 'Udang Segar', icon: '🦐', category: 'kolam' },
};
export const INGREDIENT_LIST: IngredientMeta[] = Object.values(INGREDIENT_DEFS);

export interface RecipeDef {
  id: RecipeId;
  name: string;
  icon: string;
  hungerRestore: number;
  desc: string;
  requiresAnyFish?: boolean;
  ingredients: Partial<Record<IngredientId, number>>;
}

export const COOKING_RECIPES: RecipeDef[] = [
  {
    id: 'mie_telur',
    name: 'Mie Telur Hangat',
    icon: '🍜',
    hungerRestore: 42,
    desc: 'Mie + Telur',
    ingredients: { mie: 1, telur: 1 },
  },
  {
    id: 'nasi_goreng',
    name: 'Nasi Goreng Pedas',
    icon: '🍛',
    hungerRestore: 58,
    desc: 'Beras + Telur + Cabai',
    ingredients: { beras: 1, telur: 1, cabai: 1 },
  },
  {
    id: 'ikan_bakar',
    name: 'Ikan Bakar Kecap',
    icon: '🐟',
    hungerRestore: 56,
    desc: 'Ikan Nila/Mas + Cabai',
    requiresAnyFish: true,
    ingredients: { cabai: 1 },
  },
  {
    id: 'sup_ikan',
    name: 'Sup Ikan Tomat',
    icon: '🍲',
    hungerRestore: 65,
    desc: 'Ikan Nila/Mas + Tomat + Bayam',
    requiresAnyFish: true,
    ingredients: { tomat: 1, bayam: 1 },
  },
  {
    id: 'udang_mentega',
    name: 'Udang Goreng Mentega',
    icon: '🍤',
    hungerRestore: 52,
    desc: 'Udang + Jagung',
    ingredients: { udang: 1, jagung: 1 },
  },
  {
    id: 'smoothie_stroberi',
    name: 'Smoothie Stroberi',
    icon: '🍓',
    hungerRestore: 38,
    desc: 'Stroberi + Susu',
    ingredients: { stroberi: 1, susu: 1 },
  },
];

export const RECIPE_BY_ID: Record<RecipeId, RecipeDef> = Object.fromEntries(
  COOKING_RECIPES.map((r) => [r.id, r])
) as Record<RecipeId, RecipeDef>;

// Item khas jurusan yang bisa dipegang setelah berinteraksi & diberikan ke teman (status unik 10 detik)
export const MAJOR_GIFT_ITEMS: Record<SlotId, MajorGiftItem> = {
  ilkom_1: {
    id: 'ilkom_1',
    icon: '💾',
    label: 'Flashdisk Debug',
    color: '#38bdf8',
    statusText: 'Buff Coding +100% 💾',
  },
  ilkom_2: {
    id: 'ilkom_2',
    icon: '🕹️',
    label: 'Cartridge Retro',
    color: '#fb923c',
    statusText: 'Mode Retro Aktif 🕹️',
  },
  ilkom_3: {
    id: 'ilkom_3',
    icon: '🧋',
    label: 'Boba Lavender',
    color: '#c084fc',
    statusText: 'Mood Estetik ✨🧋',
  },
  kedokteran: {
    id: 'kedokteran',
    icon: '💊',
    label: 'Vitamin Imun',
    color: '#f87171',
    statusText: 'HP Penuh 100% ❤️💊',
  },
  biologi: {
    id: 'biologi',
    icon: '🌿',
    label: 'Bibit Klorofil',
    color: '#4ade80',
    statusText: 'Aura Segar Alam 🌿',
  },
  farmasi: {
    id: 'farmasi',
    icon: '🧪',
    label: 'Ramuan Fokus',
    color: '#2dd4bf',
    statusText: 'Anti-Ngantuk Aktif ✨🧪',
  },
  geografi: {
    id: 'geografi',
    icon: '🧭',
    label: 'Kompas Dunia',
    color: '#f59e0b',
    statusText: 'Siap Eksplorasi 🧭',
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    icon: '☕',
    label: 'Kopi Podcast',
    color: '#fda4af',
    statusText: 'Vibe Cozy +100% ☕',
  },
};

// =========================================================================
// 8 ROLE SLOT EKSKLUSIF (3 Cowok + 5 Cewek)
// =========================================================================
export const SLOTS: Record<SlotId, SlotMeta> = {
  ilkom_1: {
    id: 'ilkom_1',
    name: 'Ilkom 1',
    roomName: 'Kamar Ilkom 1',
    badge: 'ILKOM 1',
    genderHint: 'Cowok',
    themeDesc: 'Dark Tech • Dual RGB Biru',
    color: '#38bdf8',
    bg: '#0c4a6e',
    icon: '💻',
    defaultHairStyle: 'short_neat',
    defaultOutfitStyle: 'hoodie',
    defaultAccessory: 'headphones',
    defaultShirtColor: '#3b82f6',
    majorAccent: 'ilkom',
  },
  ilkom_2: {
    id: 'ilkom_2',
    name: 'Ilkom 2',
    roomName: 'Kamar Ilkom 2',
    badge: 'ILKOM 2',
    genderHint: 'Cowok',
    themeDesc: 'Minimalis Retro • PC Amber',
    color: '#fb923c',
    bg: '#7c2d12',
    icon: '🖥️',
    defaultHairStyle: 'middle_part',
    defaultOutfitStyle: 'jacket',
    defaultAccessory: 'none',
    defaultShirtColor: '#ea580c',
    majorAccent: 'ilkom',
  },
  ilkom_3: {
    id: 'ilkom_3',
    name: 'Ilkom 3',
    roomName: 'Kamar Ilkom 3',
    badge: 'ILKOM 3',
    genderHint: 'Cewek',
    themeDesc: 'Cozy Tech • LED Lavender',
    color: '#c084fc',
    bg: '#4c1d95',
    icon: '✨',
    defaultHairStyle: 'long_straight',
    defaultOutfitStyle: 'cardigan',
    defaultAccessory: 'cat_ears',
    defaultShirtColor: '#a855f7',
    majorAccent: 'ilkom',
  },
  kedokteran: {
    id: 'kedokteran',
    name: 'Kedokteran',
    roomName: 'Kamar Kedokteran',
    badge: 'KED',
    genderHint: 'Cowok',
    themeDesc: 'Klinis • Lightbox X-Ray',
    color: '#f87171',
    bg: '#7f1d1d',
    icon: '🩺',
    defaultHairStyle: 'undercut',
    defaultOutfitStyle: 'lab_coat',
    defaultAccessory: 'none',
    defaultShirtColor: '#60a5fa',
    majorAccent: 'ked',
  },
  biologi: {
    id: 'biologi',
    name: 'Biologi',
    roomName: 'Kamar Biologi',
    badge: 'BIO',
    genderHint: 'Cewek',
    themeDesc: 'Botani • Mikroskop & Terrarium',
    color: '#4ade80',
    bg: '#14532d',
    icon: '🔬',
    defaultHairStyle: 'ponytail',
    defaultOutfitStyle: 'lab_coat',
    defaultAccessory: 'none',
    defaultShirtColor: '#22c55e',
    majorAccent: 'bio',
  },
  farmasi: {
    id: 'farmasi',
    name: 'Farmasi',
    roomName: 'Kamar Farmasi',
    badge: 'FAR',
    genderHint: 'Cewek',
    themeDesc: 'Apoteker • Rak Obat & Labu',
    color: '#2dd4bf',
    bg: '#134e4a',
    icon: '🧪',
    defaultHairStyle: 'hijab',
    defaultOutfitStyle: 'lab_coat',
    defaultAccessory: 'none',
    defaultShirtColor: '#14b8a6',
    majorAccent: 'far',
  },
  geografi: {
    id: 'geografi',
    name: 'Geografi',
    roomName: 'Kamar Geografi',
    badge: 'GEO',
    genderHint: 'Cewek',
    themeDesc: 'Kartografi • Peta & Globe',
    color: '#f59e0b',
    bg: '#78350f',
    icon: '🌍',
    defaultHairStyle: 'bob',
    defaultOutfitStyle: 'shirt',
    defaultAccessory: 'cap',
    defaultShirtColor: '#d97706',
    majorAccent: 'geo',
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    name: 'Bahasa Inggris',
    roomName: 'Kamar Bahasa Inggris',
    badge: 'ING',
    genderHint: 'Cewek',
    themeDesc: 'Pustaka • Buku & Podcast',
    color: '#fda4af',
    bg: '#881337',
    icon: '📖',
    defaultHairStyle: 'long_straight',
    defaultOutfitStyle: 'cardigan',
    defaultAccessory: 'none',
    defaultShirtColor: '#e11d48',
    majorAccent: 'ing',
  },
};

export const SLOT_LIST: SlotMeta[] = [
  SLOTS.ilkom_1,
  SLOTS.ilkom_2,
  SLOTS.ilkom_3,
  SLOTS.kedokteran,
  SLOTS.biologi,
  SLOTS.farmasi,
  SLOTS.geografi,
  SLOTS.bahasa_inggris,
];

// =========================================================================
// DENAH 12 ZONA (8 Kamar Pribadi 5x5 + Ruang Tengah 20x10 + Outdoor)
// =========================================================================
export const MAP_ZONES: Record<MapZoneId, MapZoneDef> = {
  ilkom_1: {
    id: 'ilkom_1',
    label: 'Kamar Ilkom 1',
    shortLabel: 'ILK 1',
    icon: '💻',
    color: '#38bdf8',
    isIndoor: true,
    bounds: { minX: 10, maxX: 15, minY: 5, maxY: 10 },
    teleportTarget: { gx: 12.4, gy: 8.3 },
  },
  ilkom_2: {
    id: 'ilkom_2',
    label: 'Kamar Ilkom 2',
    shortLabel: 'ILK 2',
    icon: '🖥️',
    color: '#fb923c',
    isIndoor: true,
    bounds: { minX: 15, maxX: 20, minY: 5, maxY: 10 },
    teleportTarget: { gx: 17.4, gy: 8.3 },
  },
  ilkom_3: {
    id: 'ilkom_3',
    label: 'Kamar Ilkom 3',
    shortLabel: 'ILK 3',
    icon: '✨',
    color: '#c084fc',
    isIndoor: true,
    bounds: { minX: 20, maxX: 25, minY: 5, maxY: 10 },
    teleportTarget: { gx: 22.4, gy: 8.3 },
  },
  kedokteran: {
    id: 'kedokteran',
    label: 'Kamar Kedokteran',
    shortLabel: 'KED',
    icon: '🩺',
    color: '#f87171',
    isIndoor: true,
    bounds: { minX: 25, maxX: 30, minY: 5, maxY: 10 },
    teleportTarget: { gx: 27.4, gy: 8.3 },
  },
  biologi: {
    id: 'biologi',
    label: 'Kamar Biologi',
    shortLabel: 'BIO',
    icon: '🔬',
    color: '#4ade80',
    isIndoor: true,
    bounds: { minX: 5, maxX: 10, minY: 10, maxY: 15 },
    teleportTarget: { gx: 8.2, gy: 12.6 },
  },
  farmasi: {
    id: 'farmasi',
    label: 'Kamar Farmasi',
    shortLabel: 'FAR',
    icon: '🧪',
    color: '#2dd4bf',
    isIndoor: true,
    bounds: { minX: 5, maxX: 10, minY: 15, maxY: 20 },
    teleportTarget: { gx: 8.2, gy: 17.6 },
  },
  geografi: {
    id: 'geografi',
    label: 'Kamar Geografi',
    shortLabel: 'GEO',
    icon: '🌍',
    color: '#f59e0b',
    isIndoor: true,
    bounds: { minX: 30, maxX: 35, minY: 10, maxY: 15 },
    teleportTarget: { gx: 31.8, gy: 12.6 },
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    label: 'Kamar B. Inggris',
    shortLabel: 'ING',
    icon: '📖',
    color: '#fda4af',
    isIndoor: true,
    bounds: { minX: 30, maxX: 35, minY: 15, maxY: 20 },
    teleportTarget: { gx: 31.3, gy: 18.2 },
  },
  lounge: {
    id: 'lounge',
    label: 'Ruang Tengah',
    shortLabel: 'LOUNGE',
    icon: '🛋️',
    color: '#f5b971',
    isIndoor: true,
    bounds: { minX: 10, maxX: 30, minY: 10, maxY: 20 },
    teleportTarget: { gx: 20.0, gy: 17.8 },
  },
  kitchen: {
    id: 'kitchen',
    label: 'Dapur Bersama',
    shortLabel: 'DAPUR',
    icon: '🍳',
    color: '#fbbf24',
    isIndoor: true,
    bounds: { minX: 6, maxX: 15, minY: 20, maxY: 24 },
    teleportTarget: { gx: 12.5, gy: 22.0 },
  },
  bathroom: {
    id: 'bathroom',
    label: 'Kamar Mandi',
    shortLabel: 'MANDI',
    icon: '🚿',
    color: '#7dd3fc',
    isIndoor: true,
    bounds: { minX: 25, maxX: 33, minY: 20, maxY: 23.8 },
    teleportTarget: { gx: 27.1, gy: 22.2 },
  },
  terrace: {
    id: 'terrace',
    label: 'Teras & Dek Kayu',
    shortLabel: 'TERAS',
    icon: '✨',
    color: '#fde68a',
    isIndoor: false,
    bounds: { minX: 15, maxX: 25, minY: 20, maxY: 24 },
    teleportTarget: { gx: 20.0, gy: 22.4 },
  },
  pool: {
    id: 'pool',
    label: 'Kolam Renang',
    shortLabel: 'KOLAM',
    icon: '🏊',
    color: '#38bdf8',
    isIndoor: false,
    bounds: { minX: 20, maxX: 34, minY: 24, maxY: 34 },
    teleportTarget: { gx: 25.5, gy: 28.5 },
  },
  garden: {
    id: 'garden',
    label: 'Taman Api Unggun',
    shortLabel: 'TAMAN',
    icon: '🔥',
    color: '#86efac',
    isIndoor: false,
    bounds: { minX: 5, maxX: 20, minY: 24, maxY: 34 },
    teleportTarget: { gx: 12.5, gy: 25.4 },
  },
  farm: {
    id: 'farm',
    label: 'Kebun Bersama',
    shortLabel: 'KEBUN',
    icon: '🌱',
    color: '#4ade80',
    isIndoor: false,
    bounds: { minX: 6, maxX: 16, minY: 34.2, maxY: 39.2 },
    teleportTarget: { gx: 10.8, gy: 36.6 },
  },
  coop: {
    id: 'coop',
    label: 'Kandang Ayam',
    shortLabel: 'AYAM',
    icon: '🐔',
    color: '#fdba74',
    isIndoor: false,
    bounds: { minX: 16.6, maxX: 24.6, minY: 34.4, maxY: 39.2 },
    teleportTarget: { gx: 20.5, gy: 36.6 },
  },
  fish_pond: {
    id: 'fish_pond',
    label: 'Kolam Ikan',
    shortLabel: 'MANCING',
    icon: '🎣',
    color: '#2dd4bf',
    isIndoor: false,
    bounds: { minX: 34.2, maxX: 41.4, minY: 25, maxY: 34 },
    teleportTarget: { gx: 35.15, gy: 29.3 },
  },
};

export const MAP_ZONE_LIST: MapZoneDef[] = Object.values(MAP_ZONES);
export const INDOOR_ROOM_IDS: MapZoneId[] = [
  'ilkom_1',
  'ilkom_2',
  'ilkom_3',
  'kedokteran',
  'biologi',
  'farmasi',
  'geografi',
  'bahasa_inggris',
  'lounge',
  'kitchen',
  'bathroom',
];

// =========================================================================
// SEGMEN DINDING 2.5D (Outer Full 44px + Half-Height Cutaway 15px + Kaca Geser)
// =========================================================================
export const WALL_SEGMENTS: WallSegment[] = [
  // Dinding Luar Belakang Penuh (tinggi 44px)
  { box: { minX: 4.75, maxX: 5.08, minY: 9.75, maxY: 20.05 }, height: 44, kind: 'outer_full' },
  { box: { minX: 5.0, maxX: 10.05, minY: 9.75, maxY: 10.08 }, height: 44, kind: 'outer_full' },
  { box: { minX: 9.75, maxX: 10.08, minY: 4.75, maxY: 10.05 }, height: 44, kind: 'outer_full' },
  { box: { minX: 10.0, maxX: 30.08, minY: 4.75, maxY: 5.08 }, height: 44, kind: 'outer_full' },
  { box: { minX: 30.0, maxX: 35.08, minY: 9.75, maxY: 10.08 }, height: 44, kind: 'outer_full' },

  // Dinding Luar Kanan (cutaway setengah tinggi agar kamar kanan tetap jelas)
  { box: { minX: 29.88, maxX: 30.14, minY: 5.05, maxY: 10.05 }, height: 15, kind: 'cutaway' },
  { box: { minX: 34.88, maxX: 35.14, minY: 10.05, maxY: 20.08 }, height: 15, kind: 'cutaway' },

  // Penyekat antar-kamar belakang (gy: 5..10)
  { box: { minX: 14.88, maxX: 15.12, minY: 5.08, maxY: 9.95 }, height: 15, kind: 'cutaway' },
  { box: { minX: 19.88, maxX: 20.12, minY: 5.08, maxY: 9.95 }, height: 15, kind: 'cutaway' },
  { box: { minX: 24.88, maxX: 25.12, minY: 5.08, maxY: 9.95 }, height: 15, kind: 'cutaway' },

  // Penyekat antar-kamar sayap kiri & kanan (gy = 15)
  { box: { minX: 5.08, maxX: 9.95, minY: 14.88, maxY: 15.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 30.08, maxX: 34.92, minY: 14.88, maxY: 15.12 }, height: 15, kind: 'cutaway' },

  // Dinding 4 kamar belakang <-> Ruang Tengah (pintu terbuka 2 tile tiap kamar!)
  // ilkom_1 pintu gx: 11.5..13.5
  { box: { minX: 10.08, maxX: 11.5, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 13.5, maxX: 15.0, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  // ilkom_2 pintu gx: 16.5..18.5
  { box: { minX: 15.0, maxX: 16.5, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 18.5, maxX: 20.0, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  // ilkom_3 pintu gx: 21.5..23.5
  { box: { minX: 20.0, maxX: 21.5, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 23.5, maxX: 25.0, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  // kedokteran pintu gx: 26.5..28.5
  { box: { minX: 25.0, maxX: 26.5, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 28.5, maxX: 30.0, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },

  // Dinding sayap kiri <-> Ruang Tengah (pintu 2 tile di gy: 11.5..13.5 & 16.5..18.5)
  { box: { minX: 9.88, maxX: 10.12, minY: 10.08, maxY: 11.5 }, height: 15, kind: 'cutaway' },
  { box: { minX: 9.88, maxX: 10.12, minY: 13.5, maxY: 16.5 }, height: 15, kind: 'cutaway' },
  { box: { minX: 9.88, maxX: 10.12, minY: 18.5, maxY: 20.05 }, height: 15, kind: 'cutaway' },

  // Dinding sayap kanan <-> Ruang Tengah (pintu 2 tile di gy: 11.5..13.5 & 16.5..18.5)
  { box: { minX: 29.88, maxX: 30.12, minY: 10.08, maxY: 11.5 }, height: 15, kind: 'cutaway' },
  { box: { minX: 29.88, maxX: 30.12, minY: 13.5, maxY: 16.5 }, height: 15, kind: 'cutaway' },
  { box: { minX: 29.88, maxX: 30.12, minY: 18.5, maxY: 20.05 }, height: 15, kind: 'cutaway' },

  // Dinding Depan Apartemen (gy = 20):
  // - Pintu ke Dapur Bersama (gx: 11.5..13.5)
  // - Pintu Kaca Geser Teras (gx: 17..23)
  // - Pintu ke Kamar Mandi Bersama (gx: 26..28)
  { box: { minX: 5.0, maxX: 11.5, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },
  { box: { minX: 13.5, maxX: 15.0, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },
  { box: { minX: 15.0, maxX: 17.0, minY: 19.88, maxY: 20.14 }, height: 18, kind: 'glass_wall' },
  // gx: 17..23 TERBUKA LEBAR (Pintu Kaca Geser menuju Teras & Kolam Renang!)
  { box: { minX: 23.0, maxX: 25.0, minY: 19.88, maxY: 20.14 }, height: 18, kind: 'glass_wall' },
  { box: { minX: 25.0, maxX: 26.0, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },
  { box: { minX: 28.0, maxX: 35.08, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },

  // Dinding Dapur Bersama (gx: 6..15, gy: 20..24) + Pintu Belakang ke Taman/Kebun (gx: 12..14, gy=24)
  { box: { minX: 5.86, maxX: 6.12, minY: 20.0, maxY: 24.08 }, height: 34, kind: 'outer_full' },
  { box: { minX: 14.88, maxX: 15.12, minY: 20.05, maxY: 24.08 }, height: 15, kind: 'cutaway' },
  { box: { minX: 6.0, maxX: 12.0, minY: 23.88, maxY: 24.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 14.0, maxX: 15.12, minY: 23.88, maxY: 24.12 }, height: 15, kind: 'cutaway' },

  // Dinding Kamar Mandi Bersama (gx: 25..33, gy: 20..23.8) + Pintu ke Kolam (gx: 26..28, gy=23.8) + Sekat 2 Bilik Shower
  { box: { minX: 24.88, maxX: 25.12, minY: 20.05, maxY: 23.85 }, height: 15, kind: 'cutaway' },
  { box: { minX: 32.88, maxX: 33.12, minY: 20.05, maxY: 23.85 }, height: 15, kind: 'cutaway' },
  { box: { minX: 25.0, maxX: 26.0, minY: 23.68, maxY: 23.92 }, height: 15, kind: 'cutaway' },
  { box: { minX: 28.0, maxX: 33.12, minY: 23.68, maxY: 23.92 }, height: 15, kind: 'cutaway' },
  // Sekat cutaway antar bilik shower (kiri & tengah)
  { box: { minX: 28.45, maxX: 28.65, minY: 20.12, maxY: 21.85 }, height: 18, kind: 'cutaway' },
  { box: { minX: 30.55, maxX: 30.78, minY: 20.12, maxY: 21.85 }, height: 18, kind: 'cutaway' },
];

// =========================================================================
// COLLIDER FURNITUR PADAT (TIDAK mencakup kasur & kursi duduk Layer 2!)
// =========================================================================
export const FURNITURE_OBSTACLES: GridBox[] = [
  // Meja / furnitur berdiri di 8 kamar (semua furnitur tinggi rapat dinding belakang minX/minY!)
  { minX: 10.2, maxX: 13.0, minY: 5.18, maxY: 6.32 }, // ilkom_1 server (kiri-belakang) + desk
  { minX: 15.25, maxX: 17.9, minY: 5.18, maxY: 6.32 }, // ilkom_2 desk
  { minX: 20.25, maxX: 22.9, minY: 5.18, maxY: 6.32 }, // ilkom_3 desk
  { minX: 25.25, maxX: 27.9, minY: 5.18, maxY: 6.32 }, // kedokteran meja anatomi/EKG
  { minX: 5.18, maxX: 6.38, minY: 10.2, maxY: 12.65 }, // biologi terrarium + meja mikroskop
  { minX: 5.18, maxX: 6.38, minY: 15.2, maxY: 17.65 }, // farmasi meja racik
  { minX: 31.8, maxX: 34.55, minY: 10.18, maxY: 11.35 }, // geografi meja globe
  { minX: 30.8, maxX: 33.7, minY: 15.15, maxY: 16.05 }, // b. inggris rak buku tinggi (rapat dinding belakang!)
  { minX: 31.35, maxX: 32.75, minY: 16.55, maxY: 17.45 }, // b. inggris meja podcast, buku & kopi terbuka
  { minX: 33.95, maxX: 34.55, minY: 15.25, maxY: 15.85 }, // b. inggris lampu berdiri hangat

  // Ruang Tengah (hanya sandaran belakang L-sofa + 2 meja kopi + meja TV + meja Radio Retro!)
  { minX: 11.45, maxX: 12.35, minY: 13.25, maxY: 14.05 }, // Meja Radio / Speaker Retro
  { minX: 14.3, maxX: 14.78, minY: 13.1, maxY: 17.4 },
  { minX: 14.6, maxX: 21.5, minY: 13.1, maxY: 13.58 },
  { minX: 16.5, maxX: 18.4, minY: 15.2, maxY: 16.3 },
  { minX: 19.2, maxX: 21.0, minY: 15.2, maxY: 16.3 },
  { minX: 23.2, maxX: 25.6, minY: 13.1, maxY: 14.2 },

  // Dapur Bersama: Kulkas, Kompor, Wastafel, & Meja Makan Bersama
  { minX: 6.2, maxX: 7.35, minY: 20.15, maxY: 21.1 }, // Kulkas Bersama
  { minX: 7.6, maxX: 10.95, minY: 20.15, maxY: 21.1 }, // Kompor + Wastafel Dapur
  { minX: 7.45, maxX: 10.35, minY: 22.35, maxY: 23.15 }, // Meja Makan Bersama

  // Kamar Mandi Bersama: Wastafel Cermin di sisi kiri
  { minX: 25.18, maxX: 25.95, minY: 21.45, maxY: 23.05 },

  // Outdoor: Api unggun, meja minum teras, pohon rindang taman, Kolam Ikan, Pagar Kebun & Kandang Ayam
  { minX: 11.95, maxX: 13.05, minY: 27.45, maxY: 28.55 }, // Api unggun
  { minX: 15.5, maxX: 16.3, minY: 22.9, maxY: 23.6 }, // Meja teras kiri
  { minX: 23.7, maxX: 24.5, minY: 22.9, maxY: 23.6 }, // Meja teras kanan
  { minX: 4.5, maxX: 5.5, minY: 25.0, maxY: 26.0 }, // Pohon taman kiri atas
  { minX: 6.2, maxX: 7.3, minY: 31.5, maxY: 32.6 }, // Pohon taman kiri bawah
  { minX: 17.5, maxX: 18.6, minY: 31.8, maxY: 32.9 }, // Pohon taman tengah bawah
  // Air Kolam Ikan Alami (tidak untuk berenang, dipancing dari dermaga gx: 34.4..35.6!)
  { minX: 35.75, maxX: 40.35, minY: 26.2, maxY: 32.8 },
  // Pagar Kebun Bersama (pintu terbuka gx: 9.5..12.5, gy = 34.2)
  { minX: 5.9, maxX: 9.5, minY: 34.15, maxY: 34.38 },
  { minX: 12.5, maxX: 16.1, minY: 34.15, maxY: 34.38 },
  { minX: 5.9, maxX: 6.15, minY: 34.2, maxY: 39.25 },
  { minX: 15.88, maxX: 16.12, minY: 34.2, maxY: 39.25 },
  { minX: 5.9, maxX: 16.12, minY: 39.05, maxY: 39.28 },
  // Pagar Kandang Ayam (pintu terbuka gx: 19.6..21.6, gy = 34.4) + Rumah Ayam + Sarang + Tempat Pakan
  { minX: 16.6, maxX: 19.6, minY: 34.35, maxY: 34.58 },
  { minX: 21.6, maxX: 24.65, minY: 34.35, maxY: 34.58 },
  { minX: 16.58, maxX: 16.82, minY: 34.4, maxY: 39.25 },
  { minX: 24.45, maxX: 24.68, minY: 34.4, maxY: 39.25 },
  { minX: 16.6, maxX: 24.68, minY: 39.05, maxY: 39.28 },
  { minX: 17.0, maxX: 18.7, minY: 34.85, maxY: 36.35 }, // Rumah kandang ayam
  { minX: 22.3, maxX: 23.8, minY: 35.0, maxY: 36.2 }, // Kotak sarang jerami
  { minX: 19.6, maxX: 21.3, minY: 37.5, maxY: 38.25 }, // Tempat pakan ayam
];

export const ALL_OBSTACLES: GridBox[] = [
  ...WALL_SEGMENTS.map((w) => w.box),
  ...FURNITURE_OBSTACLES,
];

// =========================================================================
// 8 STASIUN INTERAKTIF KAMAR ([E] Interaksi / Klik Furnitur)
// =========================================================================
export const ROOM_STATIONS: Record<SlotId, RoomStation> = {
  ilkom_1: {
    id: 'ilkom_1',
    name: 'Kamar Ilkom 1',
    actionLabel: 'Ngoding Dark Tech',
    accentColor: '#38bdf8',
    particleKind: 'ilkom',
    footprint: { minX: 10.2, maxX: 13.1, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 12.0, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 12.0, gy: 5.7, gz: 32 },
    effectOrigin: { gx: 12.0, gy: 5.7, gz: 22 },
    interactRadius: 1.65,
    messages: [
      'Fixing bug 02:00 AM 💻',
      'Compile sukses tanpa error! ✅',
      'Aduh kena Blue Screen 💀',
      'Docker container up & running 🐳',
    ],
  },
  ilkom_2: {
    id: 'ilkom_2',
    name: 'Kamar Ilkom 2',
    actionLabel: 'Ngoding Retro PC',
    accentColor: '#fb923c',
    particleKind: 'ilkom',
    footprint: { minX: 15.2, maxX: 18.0, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 16.6, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 16.6, gy: 5.7, gz: 32 },
    effectOrigin: { gx: 16.6, gy: 5.7, gz: 22 },
    interactRadius: 1.65,
    messages: [
      'Vim exit berhasil! 🎉',
      'Refactor kelar, 0 warnings ⚡',
      'Push ke repo sebelum deadline 🚀',
      'Build game retro 60 FPS 🕹️',
    ],
  },
  ilkom_3: {
    id: 'ilkom_3',
    name: 'Kamar Ilkom 3',
    actionLabel: 'Desain & Ngoding',
    accentColor: '#c084fc',
    particleKind: 'ilkom',
    footprint: { minX: 20.2, maxX: 23.0, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 21.6, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 21.6, gy: 5.7, gz: 32 },
    effectOrigin: { gx: 21.6, gy: 5.7, gz: 22 },
    interactRadius: 1.65,
    messages: [
      'UI pixel art super estetik! ✨',
      'Deploy lancar jaya 💜',
      'Debugging ditemani plushie 🧸',
      'CSS grid akhirnya rapi! 🎨',
    ],
  },
  kedokteran: {
    id: 'kedokteran',
    name: 'Kamar Kedokteran',
    actionLabel: 'Cek X-Ray & EKG',
    accentColor: '#f87171',
    particleKind: 'ked',
    footprint: { minX: 25.2, maxX: 28.0, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 26.6, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 26.6, gy: 5.5, gz: 36 },
    effectOrigin: { gx: 26.6, gy: 5.6, gz: 24 },
    interactRadius: 1.65,
    messages: [
      'Detak normal 72 bpm 🩺',
      'Jangan lupa minum air! 💧',
      'Hasil X-ray aman sentosa ❤️',
      'Tensi 120/80 mmHg stabil 📋',
    ],
  },
  biologi: {
    id: 'biologi',
    name: 'Kamar Biologi',
    actionLabel: 'Amati Mikroskop',
    accentColor: '#4ade80',
    particleKind: 'bio',
    footprint: { minX: 5.15, maxX: 6.45, minY: 10.15, maxY: 12.7 },
    interactSpot: { gx: 7.1, gy: 11.55, direction: 'up_left' },
    promptAnchor: { gx: 5.8, gy: 11.4, gz: 32 },
    effectOrigin: { gx: 5.8, gy: 11.4, gz: 22 },
    interactRadius: 1.65,
    messages: [
      'Mengamati mitosis 🔬',
      'Tanaman terrarium sehat 🌿',
      'Menemukan kloroplas aktif! 🍃',
      'Kultur sel tumbuh subur 🧫',
    ],
  },
  farmasi: {
    id: 'farmasi',
    name: 'Kamar Farmasi',
    actionLabel: 'Racik Ramuan',
    accentColor: '#2dd4bf',
    particleKind: 'far',
    footprint: { minX: 5.15, maxX: 6.45, minY: 15.15, maxY: 17.7 },
    interactSpot: { gx: 7.1, gy: 16.55, direction: 'up_left' },
    promptAnchor: { gx: 5.8, gy: 16.4, gz: 32 },
    effectOrigin: { gx: 5.8, gy: 16.4, gz: 22 },
    interactRadius: 1.65,
    messages: [
      'Meracik Vitamin Fokus ✨',
      'Dosis Anti-Ngantuk Siap 💊',
      'Reaksi labu stabil & jernih 🧪',
      'Ekstrak matcha murni 99% 🍵',
    ],
  },
  geografi: {
    id: 'geografi',
    name: 'Kamar Geografi',
    actionLabel: 'Putar Globe',
    accentColor: '#f59e0b',
    particleKind: 'geo',
    footprint: { minX: 31.7, maxX: 34.6, minY: 10.15, maxY: 11.45 },
    interactSpot: { gx: 33.0, gy: 12.1, direction: 'up_right' },
    promptAnchor: { gx: 33.1, gy: 10.8, gz: 34 },
    effectOrigin: { gx: 33.1, gy: 10.8, gz: 22 },
    interactRadius: 1.65,
    messages: [
      '📍 Reykjavik 64.1°N ❄️',
      '📍 Kyoto 35.0°N 🌸',
      '📍 Machu Picchu 13.1°S ⛰️',
      '📍 Raja Ampat 0.2°S 🏝️',
      '📍 Tromsø 69.6°N 🌌',
    ],
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    name: 'Kamar B. Inggris',
    actionLabel: 'Baca & Podcast',
    accentColor: '#fda4af',
    particleKind: 'ing',
    footprint: { minX: 31.3, maxX: 33.9, minY: 16.45, maxY: 17.55 },
    interactSpot: { gx: 33.35, gy: 17.0, direction: 'up_left' },
    promptAnchor: { gx: 32.05, gy: 17.0, gz: 30 },
    effectOrigin: { gx: 32.05, gy: 17.0, gz: 22 },
    interactRadius: 1.75,
    messages: [
      'Word: Serendipity 📖',
      'Speak up! Podcast on air 🎙️',
      'Idiom: Break a leg! ✨',
      'Word: Ephemeral — fana 🪶',
      'Word: Petrichor — bau hujan 🌧️',
    ],
  },
};

export const STATION_LIST: RoomStation[] = Object.values(ROOM_STATIONS);

// =========================================================================
// 8 KASUR PRIBADI INTERAKTIF ([E] Tidur — Menggantikan Mode AFK!)
// =========================================================================
export const BED_SPOTS: Record<SlotId, BedSpot> = {
  ilkom_1: {
    id: 'ilkom_1',
    label: 'Kasur Ilkom 1',
    footprint: { minX: 13.3, maxX: 14.7, minY: 5.8, maxY: 7.9 },
    sleepSpot: { gx: 14.0, gy: 6.75, direction: 'down_left' },
    wakeSpot: { gx: 12.6, gy: 7.7 },
    promptAnchor: { gx: 14.0, gy: 6.8, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#1e3a8a',
    quiltLeft: '#172554',
    quiltRight: '#0f172a',
  },
  ilkom_2: {
    id: 'ilkom_2',
    label: 'Kasur Ilkom 2',
    footprint: { minX: 18.3, maxX: 19.7, minY: 5.8, maxY: 7.9 },
    sleepSpot: { gx: 19.0, gy: 6.75, direction: 'down_left' },
    wakeSpot: { gx: 17.6, gy: 7.7 },
    promptAnchor: { gx: 19.0, gy: 6.8, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#166534',
    quiltLeft: '#14532d',
    quiltRight: '#052e16',
  },
  ilkom_3: {
    id: 'ilkom_3',
    label: 'Kasur Ilkom 3',
    footprint: { minX: 23.3, maxX: 24.7, minY: 5.8, maxY: 7.9 },
    sleepSpot: { gx: 24.0, gy: 6.75, direction: 'down_left' },
    wakeSpot: { gx: 22.6, gy: 7.7 },
    promptAnchor: { gx: 24.0, gy: 6.8, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#d8b4fe',
    quiltLeft: '#c084fc',
    quiltRight: '#9333ea',
  },
  kedokteran: {
    id: 'kedokteran',
    label: 'Kasur Kedokteran',
    footprint: { minX: 28.3, maxX: 29.7, minY: 5.8, maxY: 7.9 },
    sleepSpot: { gx: 29.0, gy: 6.75, direction: 'down_left' },
    wakeSpot: { gx: 27.6, gy: 7.7 },
    promptAnchor: { gx: 29.0, gy: 6.8, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#60a5fa',
    quiltLeft: '#3b82f6',
    quiltRight: '#1d4ed8',
  },
  biologi: {
    id: 'biologi',
    label: 'Kasur Biologi',
    footprint: { minX: 5.35, maxX: 7.45, minY: 13.3, maxY: 14.7 },
    sleepSpot: { gx: 6.35, gy: 14.0, direction: 'down_right' },
    wakeSpot: { gx: 8.0, gy: 13.4 },
    promptAnchor: { gx: 6.4, gy: 14.0, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#86efac',
    quiltLeft: '#4ade80',
    quiltRight: '#16a34a',
  },
  farmasi: {
    id: 'farmasi',
    label: 'Kasur Farmasi',
    footprint: { minX: 5.35, maxX: 7.45, minY: 18.3, maxY: 19.7 },
    sleepSpot: { gx: 6.35, gy: 19.0, direction: 'down_right' },
    wakeSpot: { gx: 8.0, gy: 18.4 },
    promptAnchor: { gx: 6.4, gy: 19.0, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#5eead4',
    quiltLeft: '#14b8a6',
    quiltRight: '#0f766e',
  },
  geografi: {
    id: 'geografi',
    label: 'Kasur Geografi',
    footprint: { minX: 32.45, maxX: 34.55, minY: 13.2, maxY: 14.6 },
    sleepSpot: { gx: 33.45, gy: 13.9, direction: 'down_left' },
    wakeSpot: { gx: 31.8, gy: 13.4 },
    promptAnchor: { gx: 33.5, gy: 13.9, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#fdba74',
    quiltLeft: '#ea580c',
    quiltRight: '#9a3412',
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    label: 'Kasur B. Inggris',
    footprint: { minX: 32.45, maxX: 34.55, minY: 18.3, maxY: 19.7 },
    sleepSpot: { gx: 33.45, gy: 19.0, direction: 'down_left' },
    wakeSpot: { gx: 31.8, gy: 18.4 },
    promptAnchor: { gx: 33.5, gy: 19.0, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#fecdd3',
    quiltLeft: '#fb7185',
    quiltRight: '#be123c',
  },
};

export const BED_LIST: BedSpot[] = Object.values(BED_SPOTS);

// =========================================================================
// TEMPAT DUDUK KLIK-LANGSUNG (Ruang Tengah + Teras + Kolam + Taman — Cukup 8+ Orang!)
// =========================================================================
export const CLICKABLE_SPOTS: ClickableSpot[] = [
  // 3 Beanbag Ruang Tengah
  {
    id: 'beanbag_1',
    label: 'Beanbag Ungu',
    footprint: { minX: 21.7, maxX: 22.8, minY: 15.7, maxY: 16.8 },
    seat: { gx: 22.25, gy: 16.25, direction: 'down_left' },
    mode: 'mode_phone',
  },
  {
    id: 'beanbag_2',
    label: 'Beanbag Kuning',
    footprint: { minX: 23.7, maxX: 24.8, minY: 16.3, maxY: 17.4 },
    seat: { gx: 24.25, gy: 16.85, direction: 'down_left' },
    mode: 'mode_phone',
  },
  {
    id: 'beanbag_3',
    label: 'Beanbag Coral',
    footprint: { minX: 12.6, maxX: 13.7, minY: 16.2, maxY: 17.3 },
    seat: { gx: 13.15, gy: 16.75, direction: 'down_right' },
    mode: 'mode_phone',
  },
  // 4 Kursi Meja Makan Dapur Bersama (Layer 2 di bawah karakter!)
  {
    id: 'dining_1',
    label: 'Kursi Makan 1',
    footprint: { minX: 7.6, maxX: 8.5, minY: 21.45, maxY: 22.15 },
    seat: { gx: 8.05, gy: 21.8, direction: 'down_right' },
    mode: 'mode_chat',
  },
  {
    id: 'dining_2',
    label: 'Kursi Makan 2',
    footprint: { minX: 9.3, maxX: 10.2, minY: 21.45, maxY: 22.15 },
    seat: { gx: 9.75, gy: 21.8, direction: 'down_left' },
    mode: 'mode_chat',
  },
  {
    id: 'dining_3',
    label: 'Kursi Makan 3',
    footprint: { minX: 7.6, maxX: 8.5, minY: 23.25, maxY: 23.75 },
    seat: { gx: 8.05, gy: 23.5, direction: 'up_right' },
    mode: 'mode_chat',
  },
  {
    id: 'dining_4',
    label: 'Kursi Makan 4',
    footprint: { minX: 9.3, maxX: 10.2, minY: 23.25, maxY: 23.75 },
    seat: { gx: 9.75, gy: 23.5, direction: 'up_left' },
    mode: 'mode_chat',
  },
  // 2 Kursi Santai Teras Tengah
  {
    id: 'terrace_1',
    label: 'Kursi Teras Kiri',
    footprint: { minX: 15.65, maxX: 16.9, minY: 21.5, maxY: 22.7 },
    seat: { gx: 16.25, gy: 22.1, direction: 'down_right' },
    mode: 'mode_relax',
  },
  {
    id: 'terrace_2',
    label: 'Kursi Teras Kanan',
    footprint: { minX: 23.1, maxX: 24.35, minY: 21.5, maxY: 22.7 },
    seat: { gx: 23.75, gy: 22.1, direction: 'down_left' },
    mode: 'mode_relax',
  },
  // 4 Kursi Berjemur Tepi Kolam
  {
    id: 'pool_lounger_1',
    label: 'Kursi Kolam 1',
    footprint: { minX: 21.2, maxX: 23.0, minY: 32.3, maxY: 33.4 },
    seat: { gx: 22.1, gy: 32.85, direction: 'up_right' },
    mode: 'mode_relax',
  },
  {
    id: 'pool_lounger_2',
    label: 'Kursi Kolam 2',
    footprint: { minX: 24.4, maxX: 26.2, minY: 32.3, maxY: 33.4 },
    seat: { gx: 25.3, gy: 32.85, direction: 'up_right' },
    mode: 'mode_relax',
  },
  {
    id: 'pool_lounger_3',
    label: 'Kursi Kolam 3',
    footprint: { minX: 27.6, maxX: 29.4, minY: 32.3, maxY: 33.4 },
    seat: { gx: 28.5, gy: 32.85, direction: 'up_right' },
    mode: 'mode_relax',
  },
  {
    id: 'pool_lounger_4',
    label: 'Kursi Kolam 4',
    footprint: { minX: 31.5, maxX: 32.7, minY: 27.0, maxY: 29.0 },
    seat: { gx: 32.1, gy: 28.0, direction: 'down_left' },
    mode: 'mode_relax',
  },
  // 2 Bangku Taman + 4 Bangku Kayu Api Unggun (muat 8 orang bareng!)
  {
    id: 'garden_bench_1',
    label: 'Bangku Taman Kiri',
    footprint: { minX: 7.2, maxX: 9.0, minY: 25.4, maxY: 26.5 },
    seat: { gx: 8.1, gy: 26.0, direction: 'down_right' },
    mode: 'mode_chat',
  },
  {
    id: 'garden_bench_2',
    label: 'Bangku Taman Depan',
    footprint: { minX: 14.5, maxX: 16.5, minY: 31.8, maxY: 32.9 },
    seat: { gx: 15.5, gy: 32.35, direction: 'up_left' },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_n',
    label: 'Bangku Api Unggun',
    footprint: { minX: 11.4, maxX: 13.6, minY: 25.9, maxY: 26.8 },
    seat: { gx: 12.5, gy: 26.35, direction: 'down_right' },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_s',
    label: 'Bangku Api Unggun',
    footprint: { minX: 11.4, maxX: 13.6, minY: 29.2, maxY: 30.1 },
    seat: { gx: 12.5, gy: 29.65, direction: 'up_right' },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_w',
    label: 'Bangku Api Unggun',
    footprint: { minX: 10.2, maxX: 11.1, minY: 27.0, maxY: 29.0 },
    seat: { gx: 10.65, gy: 28.0, direction: 'down_right' },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_e',
    label: 'Bangku Api Unggun',
    footprint: { minX: 13.9, maxX: 14.8, minY: 27.0, maxY: 29.0 },
    seat: { gx: 14.35, gy: 28.0, direction: 'down_left' },
    mode: 'mode_chat',
  },
];

// Quick Mode Seats (hanya Ngobrol & Main HP; mode AFK dihapus & diganti Tidur di Kasur!)
export const QUICK_MODE_SEATS: Record<QuickMode, IsoSeat[]> = {
  mode_chat: [
    // 6 tempat duduk di L-Sofa Ruang Tengah + 4 bangku api unggun
    { gx: 15.25, gy: 14.7, direction: 'down_right' },
    { gx: 15.25, gy: 15.9, direction: 'down_right' },
    { gx: 15.25, gy: 17.0, direction: 'down_right' },
    { gx: 16.5, gy: 14.1, direction: 'down_left' },
    { gx: 18.2, gy: 14.1, direction: 'down_left' },
    { gx: 20.0, gy: 14.1, direction: 'down_left' },
    { gx: 12.5, gy: 26.35, direction: 'down_right' },
    { gx: 12.5, gy: 29.65, direction: 'up_right' },
  ],
  mode_phone: [
    { gx: 22.25, gy: 16.25, direction: 'down_left' },
    { gx: 24.25, gy: 16.85, direction: 'down_left' },
    { gx: 13.15, gy: 16.75, direction: 'down_right' },
    { gx: 17.5, gy: 17.4, direction: 'down_right' },
    { gx: 19.6, gy: 17.4, direction: 'down_left' },
    { gx: 22.1, gy: 32.85, direction: 'up_right' },
    { gx: 25.3, gy: 32.85, direction: 'up_right' },
    { gx: 16.25, gy: 22.1, direction: 'down_right' },
  ],
};

export const QUICK_EMOTES = ['😂', '🔥', '❤️', '💀', '💤'] as const;

export const DEFAULT_AVATAR: AvatarConfig = {
  slot: 'ilkom_1',
  hairStyle: 'short_neat',
  outfitStyle: 'hoodie',
  hairColor: '#242029',
  shirtColor: '#3b82f6',
  skinColor: '#f5cfa0',
  accessory: 'headphones',
};

export const HAIR_STYLE_OPTIONS: { id: HairStyle; label: string; group: 'Cowok' | 'Cewek' }[] = [
  { id: 'short_neat', label: 'Pendek Rapi', group: 'Cowok' },
  { id: 'middle_part', label: 'Belah Tengah', group: 'Cowok' },
  { id: 'messy', label: 'Messy / Fluffy', group: 'Cowok' },
  { id: 'undercut', label: 'Undercut', group: 'Cowok' },
  { id: 'long_straight', label: 'Panjang Terurai', group: 'Cewek' },
  { id: 'bob', label: 'Bob Pendek', group: 'Cewek' },
  { id: 'ponytail', label: 'Ponytail / Cepol', group: 'Cewek' },
  { id: 'hijab', label: 'Hijab', group: 'Cewek' },
];

export const OUTFIT_STYLE_OPTIONS: { id: OutfitStyle; label: string; icon: string }[] = [
  { id: 'hoodie', label: 'Hoodie', icon: '🧥' },
  { id: 'shirt', label: 'Kemeja Santai', icon: '👔' },
  { id: 'cardigan', label: 'Cardigan', icon: '🧶' },
  { id: 'lab_coat', label: 'Jas Lab Putih', icon: '🥼' },
  { id: 'jacket', label: 'Jaket', icon: '🧥' },
];

export const HAIR_PRESETS = [
  { label: 'Hitam Malam', color: '#242029' },
  { label: 'Espresso', color: '#4a2e22' },
  { label: 'Karamel', color: '#9c5a2d' },
  { label: 'Pirang Madu', color: '#e6b85c' },
  { label: 'Sakura / Dusty', color: '#e88aa8' },
  { label: 'Sage Hijab', color: '#5b8c73' },
  { label: 'Navy Hijab', color: '#334e7d' },
  { label: 'Milo / Krem', color: '#c4a484' },
];

export const SHIRT_PRESETS = [
  { label: 'Biru Tech', color: '#3b82f6' },
  { label: 'Koral', color: '#e06c75' },
  { label: 'Sage', color: '#52a366' },
  { label: 'Amber', color: '#ea7c2c' },
  { label: 'Lavender', color: '#a855f7' },
  { label: 'Teal', color: '#14b8a6' },
  { label: 'Krem', color: '#e6d8c3' },
  { label: 'Charcoal', color: '#334155' },
];

export const SKIN_PRESETS = [
  { label: 'Porcelain', color: '#fde2c4' },
  { label: 'Warm Peach', color: '#f5cfa0' },
  { label: 'Honey Tan', color: '#d9a066' },
  { label: 'Sawo Matang', color: '#b57b4a' },
  { label: 'Deep Cocoa', color: '#7c4d2e' },
];

export const ACCESSORY_OPTIONS: { id: HeadAccessory; label: string; icon: string }[] = [
  { id: 'none', label: 'Polos', icon: '✨' },
  { id: 'headphones', label: 'Headphone', icon: '🎧' },
  { id: 'cap', label: 'Topi', icon: '🧢' },
  { id: 'beanie', label: 'Kupluk', icon: '🧶' },
  { id: 'cat_ears', label: 'Bando Kucing', icon: '🐱' },
];

export function pickRandomStationMessage(stationId: SlotId): string {
  const list = ROOM_STATIONS[stationId].messages;
  return list[Math.floor(Math.random() * list.length)];
}

export function isInPoolWater(gx: number, gy: number): boolean {
  return (
    gx >= POOL_WATER_BOUNDS.minX &&
    gx <= POOL_WATER_BOUNDS.maxX &&
    gy >= POOL_WATER_BOUNDS.minY &&
    gy <= POOL_WATER_BOUNDS.maxY
  );
}

export function getFloorSurfaceAtGrid(gx: number, gy: number): 'wood' | 'grass' | 'water' {
  if (isInPoolWater(gx, gy)) return 'water';
  const zone = getZoneAtGrid(gx, gy);
  if (zone && (zone.isIndoor || zone.id === 'terrace')) return 'wood';
  return 'grass';
}

export function getDistanceToPool(gx: number, gy: number): number {
  const dx = Math.max(POOL_WATER_BOUNDS.minX - gx, 0, gx - POOL_WATER_BOUNDS.maxX);
  const dy = Math.max(POOL_WATER_BOUNDS.minY - gy, 0, gy - POOL_WATER_BOUNDS.maxY);
  return Math.hypot(dx, dy);
}

export function isPointNearRadio(gx: number, gy: number): boolean {
  const cx = (RADIO_PROP.footprint.minX + RADIO_PROP.footprint.maxX) / 2;
  const cy = (RADIO_PROP.footprint.minY + RADIO_PROP.footprint.maxY) / 2;
  return Math.hypot(gx - cx, gy - cy) <= RADIO_PROP.interactRadius;
}

export function isRadioAtGrid(gx: number, gy: number): boolean {
  const f = RADIO_PROP.footprint;
  return gx >= f.minX - 0.25 && gx <= f.maxX + 0.25 && gy >= f.minY - 0.25 && gy <= f.maxY + 0.25;
}

export function getZoneAtGrid(gx: number, gy: number): MapZoneDef | null {
  const order: MapZoneId[] = [
    'ilkom_1',
    'ilkom_2',
    'ilkom_3',
    'kedokteran',
    'biologi',
    'farmasi',
    'geografi',
    'bahasa_inggris',
    'kitchen',
    'bathroom',
    'lounge',
    'fish_pond',
    'pool',
    'terrace',
    'farm',
    'coop',
    'garden',
  ];
  for (const id of order) {
    const z = MAP_ZONES[id];
    const b = z.bounds;
    if (gx >= b.minX && gx < b.maxX && gy >= b.minY && gy < b.maxY) {
      return z;
    }
  }
  return null;
}

export function isBlockedGrid(gx: number, gy: number): boolean {
  if (
    gx < WALKABLE_GRID.minX ||
    gx > WALKABLE_GRID.maxX ||
    gy < WALKABLE_GRID.minY ||
    gy > WALKABLE_GRID.maxY
  ) {
    return true;
  }
  const pad = 0.22;
  for (const box of ALL_OBSTACLES) {
    if (
      gx + pad > box.minX &&
      gx - pad < box.maxX &&
      gy + pad > box.minY &&
      gy - pad < box.maxY
    ) {
      return true;
    }
  }
  return false;
}

export function findStationAtGrid(gx: number, gy: number): RoomStation | null {
  for (const st of STATION_LIST) {
    const b = st.footprint;
    if (gx >= b.minX - 0.18 && gx <= b.maxX + 0.18 && gy >= b.minY - 0.18 && gy <= b.maxY + 0.18) {
      return st;
    }
  }
  return null;
}

export function findBedAtGrid(gx: number, gy: number): BedSpot | null {
  for (const bed of BED_LIST) {
    const b = bed.footprint;
    if (gx >= b.minX - 0.15 && gx <= b.maxX + 0.15 && gy >= b.minY - 0.15 && gy <= b.maxY + 0.15) {
      return bed;
    }
  }
  return null;
}

export function findNearestInteractable(
  gx: number,
  gy: number
): { kind: 'station'; station: RoomStation } | { kind: 'bed'; bed: BedSpot } | null {
  let bestDist = Infinity;
  let result: { kind: 'station'; station: RoomStation } | { kind: 'bed'; bed: BedSpot } | null =
    null;

  for (const st of STATION_LIST) {
    const dist = Math.hypot(gx - st.interactSpot.gx, gy - st.interactSpot.gy);
    if (dist <= st.interactRadius && dist < bestDist) {
      bestDist = dist;
      result = { kind: 'station', station: st };
    }
  }

  for (const bed of BED_LIST) {
    const dSleep = Math.hypot(gx - bed.sleepSpot.gx, gy - bed.sleepSpot.gy);
    const dWake = Math.hypot(gx - bed.wakeSpot.gx, gy - bed.wakeSpot.gy);
    const dist = Math.min(dSleep, dWake);
    if (dist <= 1.55 && dist < bestDist) {
      bestDist = dist;
      result = { kind: 'bed', bed };
    }
  }

  return result;
}

export function findClickableSpotAtGrid(gx: number, gy: number): ClickableSpot | null {
  for (const spot of CLICKABLE_SPOTS) {
    const b = spot.footprint;
    if (gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY) {
      return spot;
    }
  }
  return null;
}

export function pickBestSeat(
  mode: QuickMode,
  otherPositions: Array<{ gx: number; gy: number }>,
  selfPos: { gx: number; gy: number }
): IsoSeat {
  const seats = QUICK_MODE_SEATS[mode];
  let bestSeat = seats[0];
  let bestScore = Infinity;

  for (const seat of seats) {
    let crowdPenalty = 0;
    for (const p of otherPositions) {
      const dist = Math.hypot(p.gx - seat.gx, p.gy - seat.gy);
      if (dist < 0.75) {
        crowdPenalty += 45 - dist * 20;
      }
    }
    const travel = Math.hypot(selfPos.gx - seat.gx, selfPos.gy - seat.gy);
    const score = crowdPenalty + travel;
    if (score < bestScore) {
      bestScore = score;
      bestSeat = seat;
    }
  }
  return bestSeat;
}
