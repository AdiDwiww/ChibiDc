import type {
  AvatarConfig,
  BedSpot,
  ClickableSpot,
  CropId,
  DecorAnchorId,
  DecorItemId,
  Direction,
  GridBox,
  GroceryIngredientId,
  HairStyle,
  HeadAccessory,
  IngredientId,
  IsoSeat,
  ItemCategory,
  ItemId,
  MajorGiftItem,
  MajorItemId,
  MapZoneDef,
  MapZoneId,
  NightMarketSnackId,
  NightMarketToyId,
  OutfitStyle,
  QuickMode,
  RecipeId,
  RoomStation,
  ShopDecorId,
  SlotId,
  SlotMeta,
  WallSegment,
  WorldZoneId,
} from '../types';

export { GRID_SIZE, ROOM_HEIGHT, ROOM_WIDTH, TILE_H, TILE_W } from '../engine/isoPrimitives';

export const CAMERA_VIEW_NORMAL = { w: 480, h: 270 };
export const CAMERA_VIEW_CLOSEUP = { w: 288, h: 162 };

export const SPRITE_WIDTH = 32;
export const SPRITE_HEIGHT = 36;

export const SCREEN_MOVE_SPEED = 88;
export const SWIM_SPEED_MULTIPLIER = 0.62;
export const MAX_INVENTORY_SLOTS = 16;

// Batas jalan kompleks 48x48 (di dalam pagar tanaman hijau x: 3.4..45.2, y: 3.4..44.2)
export const WALKABLE_GRID = {
  minX: 4.4,
  maxX: 44.2,
  minY: 4.4,
  maxY: 43.2,
};

// Kolam renang air besar (sisi kanan outdoor, 8x5.8 tile)
export const POOL_WATER_BOUNDS: GridBox = {
  minX: 26.2,
  maxX: 34.2,
  minY: 30.6,
  maxY: 36.4,
};

// Api unggun taman outdoor (sisi kanan-bawah outdoor)
export const CAMPFIRE_POS = { gx: 40.0, gy: 35.5 };

// Properti Radio / Speaker Retro di Ruang Tengah
export const RADIO_PROP = {
  footprint: { minX: 13.2, maxX: 14.1, minY: 13.1, maxY: 13.9 } as GridBox,
  interactSpot: { gx: 13.8, gy: 14.6, direction: 'up_right' as Direction },
  promptAnchor: { gx: 13.65, gy: 13.5, gz: 26 },
  interactRadius: 1.75,
};

// =========================================================================
// MULTI-ZONA DUNIA + PORTAL ROOFTOP & 4 AKTIVITAS SOSIAL RUANG TENGAH
// =========================================================================
export interface WorldZoneInfo {
  id: WorldZoneId;
  name: string;
  icon: string;
  desc: string;
  color: string;
  playable: boolean;
  nightOnly?: boolean;
  secret?: boolean;
}

export function isNightMarketScheduleOpen(gameMinutes: number, adminForceOpen = false): boolean {
  if (adminForceOpen) return true;
  const m = ((Math.floor(gameMinutes) % 1440) + 1440) % 1440;
  return m >= 19 * 60 || m < 3 * 60; // 19:00 – 03:00
}

export const WORLD_ZONES: WorldZoneInfo[] = [
  {
    id: 'apartment',
    name: 'Apartemen 8 Penghuni',
    icon: '🏠',
    desc: '8 kamar pribadi, Ruang Tengah, Dapur, Kebun, Ayam & Kolam',
    color: '#f5b971',
    playable: true,
  },
  {
    id: 'rooftop',
    name: 'Rooftop Apartemen',
    icon: '🌃',
    desc: 'Outdoor Cinema Pomodoro, Teropong Bintang, BBQ & Skyline Kota',
    color: '#38bdf8',
    playable: true,
  },
  {
    id: 'street',
    name: 'Jalan Kompleks & Kafe',
    icon: '🛣️',
    desc: 'Kafe Toko Dekorasi, Minimarket 24 Jam, Mesin Capit & Taman Kota',
    color: '#fb923c',
    playable: true,
  },
  {
    id: 'beach',
    name: 'Pantai & Dermaga Malam',
    icon: '🏖️',
    desc: 'Dermaga mancing laut, berenang, rakit 4 penumpang, ayunan & api unggun',
    color: '#38bdf8',
    playable: true,
  },
  {
    id: 'forest',
    name: 'Hutan Pinus & Camping',
    icon: '🌲',
    desc: 'Foraging bahan liar, kunang-kunang malam, tenda camping & Onsen hangat',
    color: '#4ade80',
    playable: true,
  },
  {
    id: 'night_market',
    name: 'Pasar Malam Lampion',
    icon: '🏮',
    desc: 'Buka 19:00–03:00 • Jajanan, Lempar Gelang, Komidi Putar & Kembang Api',
    color: '#f43f5e',
    playable: true,
    nightOnly: true,
  },
  {
    id: 'crystal_cave',
    name: 'Gua Kristal Rahasia',
    icon: '💎',
    desc: 'Kolam bawah tanah spesies bercahaya & Markas Rahasia Geng Ber-8',
    color: '#22d3ee',
    playable: true,
    secret: true,
  },
];

export const WORLD_ZONE_BY_ID: Record<WorldZoneId, WorldZoneInfo> = Object.fromEntries(
  WORLD_ZONES.map((z) => [z.id, z])
) as Record<WorldZoneId, WorldZoneInfo>;

export const APARTMENT_PORTALS = {
  rooftopLift: {
    footprint: { minX: 21.8, maxX: 24.2, minY: 10.12, maxY: 10.65 } as GridBox,
    portalPad: { minX: 22.15, maxX: 23.85, minY: 10.75, maxY: 11.45 } as GridBox,
    interactSpot: { gx: 23.0, gy: 11.75, direction: 'up_right' as Direction },
    spawnAfterReturn: { gx: 23.0, gy: 12.15, direction: 'down_left' as Direction },
    promptAnchor: { gx: 23.0, gy: 10.35, gz: 32 },
    interactRadius: 1.75,
  },
  streetGate: {
    // Gerbang Depan Apartemen di tepi selatan halaman outdoor -> Jalan Kompleks & Kafe!
    footprint: { minX: 22.8, maxX: 25.8, minY: 42.4, maxY: 43.3 } as GridBox,
    portalPad: { minX: 23.1, maxX: 25.5, minY: 41.35, maxY: 42.25 } as GridBox,
    interactSpot: { gx: 24.3, gy: 41.0, direction: 'down_right' as Direction },
    spawnAfterReturn: { gx: 24.3, gy: 40.4, direction: 'up_left' as Direction },
    promptAnchor: { gx: 24.3, gy: 42.6, gz: 34 },
    interactRadius: 2.0,
  },
};

export const SHIPPING_BIN_PROP = {
  // Kotak Jual Kayu tepat di samping pagar Kebun & Kandang Ayam
  footprint: { minX: 15.1, maxX: 16.1, minY: 32.85, maxY: 33.75 } as GridBox,
  interactSpot: { gx: 15.6, gy: 34.4, direction: 'up_right' as Direction },
  promptAnchor: { gx: 15.6, gy: 33.3, gz: 22 },
  interactRadius: 1.95,
};

export function isInApartmentStreetGatePad(gx: number, gy: number): boolean {
  const p = APARTMENT_PORTALS.streetGate.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

// =========================================================================
// EKONOMI KOIN, HARGA JUAL, MINIMARKET 24 JAM, DEKORASI KAMAR, & REWARD LEVEL
// =========================================================================
export const ITEM_SELL_PRICES: Partial<Record<ItemId, number>> = {
  // Hasil Kebun & Ternak
  tomat: 10,
  bayam: 9,
  jagung: 12,
  stroberi: 15,
  cabai: 11,
  telur: 12,
  // Hasil Kolam Ikan
  ikan_nila: 24,
  ikan_mas: 28,
  udang: 30,
  sepatu_bot: 1, // 1 koin lucu!
  // Hasil Mancing Laut (Pantai)
  ikan_tuna: 38,
  cumi_cumi: 34,
  kepiting_merah: 42,
  kerang_mutiara: 65, // Langka & mahal!
  // Hasil Foraging Hutan & Kunang-Kunang
  jamur_hutan: 16,
  madu_liar: 22,
  daun_herbal: 14,
  buah_beri: 18,
  toples_kunang: 40,
  // Masakan Matang (nilai jual lebih tinggi!)
  mie_telur: 28,
  nasi_goreng: 42,
  ikan_bakar: 52,
  sup_ikan: 60,
  udang_mentega: 56,
  smoothie_stroberi: 36,
  jagung_bakar: 26,
  ramen_spesial: 78,
  steak_panggang: 84,
  kue_ulang_tahun: 92,
  cumi_bakar: 58,
  kepiting_padang: 76,
  sup_jamur: 52,
  teh_madu: 46,
  // Boneka Mesin Capit & Pasar Malam
  plush_bebek: 35,
  plush_dino: 35,
  plush_panda: 35,
  plush_alien: 45,
  plush_lampion: 50,
  plush_kucing_emas: 60,
  // Jajanan Pasar Malam
  sate_ayam: 16,
  martabak_manis: 20,
  jagung_keju: 13,
  // Spesies Eksklusif Gua Kristal Rahasia (Nilai jual tinggi!)
  ikan_kristal: 75,
  axolotl_cahaya: 95,
  mutiara_gua: 110,
};

export const NIGHT_MARKET_SNACKS: Array<{
  id: NightMarketSnackId;
  name: string;
  icon: string;
  price: number;
  hungerRestore: number;
  desc: string;
}> = [
  {
    id: 'sate_ayam',
    name: 'Sate Ayam Madura',
    icon: '🍢',
    price: 25,
    hungerRestore: 54,
    desc: '3 tusuk sate bakar bumbu kacang gurih + lontong, bisa ditaruh di Meja Makan!',
  },
  {
    id: 'martabak_manis',
    name: 'Martabak Manis Cokelat Keju',
    icon: '🥞',
    price: 32,
    hungerRestore: 64,
    desc: 'Tebal, lembut, lumer cokelat meses & keju parut — favorit nongkrong malam!',
  },
  {
    id: 'jagung_keju',
    name: 'Jagung Bakar Keju',
    icon: '🌽',
    price: 20,
    hungerRestore: 42,
    desc: 'Jagung manis bakar mentega + lelehan keju gurih hangat.',
  },
];

export const NIGHT_MARKET_TOYS: Array<{
  id: NightMarketToyId;
  name: string;
  icon: string;
  price: number;
  desc: string;
}> = [
  {
    id: 'kembang_api',
    name: 'Kembang Api',
    icon: '🎆',
    price: 20,
    desc: 'Nyalakan dari Tas di area outdoor mana pun — meledak bintang warna-warni di langit!',
  },
  {
    id: 'lentera_terbang',
    name: 'Lentera Terbang',
    icon: '🏮',
    price: 15,
    desc: 'Lepaskan lentera oranye bercahaya hangat yang melayang pelan ke langit malam.',
  },
];

export const MINIMARKET_CATALOG: Array<{
  id: GroceryIngredientId;
  name: string;
  icon: string;
  price: number;
  desc: string;
}> = [
  { id: 'bumbu_ramen', name: 'Bumbu Ramen', icon: '🍜', price: 20, desc: 'Kaldu gurih khas untuk Ramen Spesial (Lv.5)' },
  { id: 'daging_sapi', name: 'Daging Sapi', icon: '🥩', price: 30, desc: 'Potongan sirloin segar untuk Steak Panggang' },
  { id: 'tepung_kue', name: 'Tepung Kue', icon: '🌾', price: 22, desc: 'Tepung lembut untuk Kue Ulang Tahun (Lv.5)' },
  { id: 'es_krim', name: 'Es Krim', icon: '🍦', price: 18, desc: 'Langsung dimakan (+28 Lapar) atau pelengkap kue!' },
];

export interface DecorCatalogEntry {
  id: DecorItemId;
  name: string;
  icon: string;
  price: number; // 0 = dari Mesin Capit (Claw Machine)
  allowedAnchors: DecorAnchorId[];
  desc: string;
  fromClaw?: boolean;
}

export const DECOR_CATALOG: Record<DecorItemId, DecorCatalogEntry> = {
  plush_kucing: {
    id: 'plush_kucing',
    name: 'Plushie Kucing',
    icon: '🐱',
    price: 45,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Boneka kucing oranye super empuk untuk sudut kamar',
  },
  lampu_neon: {
    id: 'lampu_neon',
    name: 'Lampu Neon Estetik',
    icon: '💡',
    price: 70,
    allowedAnchors: ['wall'],
    desc: 'Lampu neon cyan-ungu menyala terang hangat di dinding kamar',
  },
  monstera: {
    id: 'monstera',
    name: 'Tanaman Monstera',
    icon: '🪴',
    price: 55,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Pot tanaman monstera rimbun bikin kamar makin segar',
  },
  karpet_bintang: {
    id: 'karpet_bintang',
    name: 'Karpet Bintang',
    icon: '🌟',
    price: 65,
    allowedAnchors: ['rug'],
    desc: 'Karpet lembut bermotif bintang emas di tengah lantai kamar',
  },
  poster_retro: {
    id: 'poster_retro',
    name: 'Poster Retro',
    icon: '🖼️',
    price: 40,
    allowedAnchors: ['wall'],
    desc: 'Poster pixel synthwave klasik untuk dinding belakang kamar',
  },
  gramofon: {
    id: 'gramofon',
    name: 'Gramofon Mini',
    icon: '📻',
    price: 85,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Pemutar piringan hitam kuningan bernuansa klasik hangat',
  },
  akuarium: {
    id: 'akuarium',
    name: 'Akuarium Mini',
    icon: '🐠',
    price: 120,
    allowedAnchors: ['aquarium'],
    desc: 'Pelihara maks 3 ikan tangkapanmu yang berenang live + pendaran biru!',
  },
  plush_bebek: {
    id: 'plush_bebek',
    name: 'Boneka Bebek Langka',
    icon: '🦆',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Hadiah langka dari Mesin Capit Minimarket 24 Jam!',
    fromClaw: true,
  },
  plush_dino: {
    id: 'plush_dino',
    name: 'Boneka Dino Langka',
    icon: '🦖',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Hadiah langka dari Mesin Capit Minimarket 24 Jam!',
    fromClaw: true,
  },
  plush_panda: {
    id: 'plush_panda',
    name: 'Boneka Panda Langka',
    icon: '🐼',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Hadiah langka dari Mesin Capit Minimarket 24 Jam!',
    fromClaw: true,
  },
  plush_alien: {
    id: 'plush_alien',
    name: 'Boneka Alien Langka',
    icon: '👽',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Hadiah super langka dari Mesin Capit Minimarket 24 Jam!',
    fromClaw: true,
  },
  toples_kunang: {
    id: 'toples_kunang',
    name: 'Toples Kunang-Kunang',
    icon: '✨',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Lampu hias malam alami bercahaya hijau-kuning dari Hutan Pinus!',
  },
  plush_lampion: {
    id: 'plush_lampion',
    name: 'Boneka Lampion Pasar',
    icon: '🏮',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Hadiah eksklusif Lempar Gelang Pasar Malam — bercahaya merah-emas hangat!',
  },
  plush_kucing_emas: {
    id: 'plush_kucing_emas',
    name: 'Kucing Hoki Emas',
    icon: '🐱',
    price: 0,
    allowedAnchors: ['corner_a', 'corner_b'],
    desc: 'Hadiah jackpot Lempar Gelang Pasar Malam — Maneki-Neko pembawa hoki!',
  },
};

export const SHOP_DECOR_LIST: DecorCatalogEntry[] = (
  ['plush_kucing', 'poster_retro', 'monstera', 'karpet_bintang', 'lampu_neon', 'gramofon', 'akuarium'] as ShopDecorId[]
).map((id) => DECOR_CATALOG[id]);

export const DECOR_ANCHOR_LABELS: Record<DecorAnchorId, { label: string; icon: string }> = {
  wall: { label: 'Dinding Belakang', icon: '🖼️' },
  corner_a: { label: 'Sudut Kamar A', icon: '🪴' },
  corner_b: { label: 'Sudut Kamar B', icon: '🧸' },
  rug: { label: 'Karpet Tengah', icon: '🌟' },
  aquarium: { label: 'Slot Akuarium Mini', icon: '🐠' },
};

// 5 Titik Anchor Dekorasi Tetap di setiap 8 kamar (100% aman dari jalan, pintu, meja, & kasur!)
export const ROOM_DECOR_ANCHORS: Record<
  SlotId,
  Record<DecorAnchorId, { gx: number; gy: number; wallSide?: 'left' | 'right' }>
> = {
  ilkom_1: {
    wall: { gx: 14.55, gy: 5.15, wallSide: 'right' },
    corner_a: { gx: 11.75, gy: 8.95 },
    corner_b: { gx: 16.05, gy: 8.95 },
    rug: { gx: 13.85, gy: 8.15 },
    aquarium: { gx: 11.75, gy: 7.4 },
  },
  ilkom_2: {
    wall: { gx: 20.55, gy: 5.15, wallSide: 'right' },
    corner_a: { gx: 17.75, gy: 8.95 },
    corner_b: { gx: 22.05, gy: 8.95 },
    rug: { gx: 19.85, gy: 8.15 },
    aquarium: { gx: 17.75, gy: 7.4 },
  },
  ilkom_3: {
    wall: { gx: 26.55, gy: 5.15, wallSide: 'right' },
    corner_a: { gx: 23.75, gy: 8.95 },
    corner_b: { gx: 28.05, gy: 8.95 },
    rug: { gx: 25.85, gy: 8.15 },
    aquarium: { gx: 23.75, gy: 7.4 },
  },
  kedokteran: {
    wall: { gx: 32.55, gy: 5.15, wallSide: 'right' },
    corner_a: { gx: 29.75, gy: 8.95 },
    corner_b: { gx: 34.05, gy: 8.95 },
    rug: { gx: 31.85, gy: 8.15 },
    aquarium: { gx: 29.75, gy: 7.4 },
  },
  biologi: {
    wall: { gx: 8.85, gy: 10.15, wallSide: 'right' },
    corner_a: { gx: 9.85, gy: 10.8 },
    corner_b: { gx: 9.85, gy: 14.15 },
    rug: { gx: 8.65, gy: 12.25 },
    aquarium: { gx: 7.45, gy: 10.75 },
  },
  farmasi: {
    wall: { gx: 8.85, gy: 15.15, wallSide: 'right' },
    corner_a: { gx: 9.85, gy: 15.8 },
    corner_b: { gx: 9.85, gy: 19.15 },
    rug: { gx: 8.65, gy: 17.25 },
    aquarium: { gx: 7.45, gy: 15.75 },
  },
  geografi: {
    wall: { gx: 36.15, gy: 10.15, wallSide: 'right' },
    corner_a: { gx: 35.85, gy: 10.85 },
    corner_b: { gx: 35.85, gy: 14.15 },
    rug: { gx: 37.05, gy: 12.55 },
    aquarium: { gx: 39.75, gy: 12.15 },
  },
  bahasa_inggris: {
    wall: { gx: 35.65, gy: 15.15, wallSide: 'right' },
    corner_a: { gx: 35.8, gy: 15.9 },
    corner_b: { gx: 35.85, gy: 19.15 },
    rug: { gx: 36.9, gy: 18.2 },
    aquarium: { gx: 39.75, gy: 17.0 },
  },
};

export const LEVEL_REWARDS_LIST: Array<{
  level: number;
  icon: string;
  title: string;
  desc: string;
}> = [
  {
    level: 2,
    icon: '🛵',
    title: 'Skuter Pixel Jurusan',
    desc: 'Tekan [V] atau tombol Skuter di area outdoor untuk melaju +45% lebih cepat!',
  },
  {
    level: 3,
    icon: '🦆',
    title: 'Pelampung Bebek / Donat',
    desc: 'Otomatis muncul saat berenang santai di Kolam Renang Apartemen.',
  },
  {
    level: 5,
    icon: '🎂',
    title: 'Resep Ramen Spesial & Kue Ulang Tahun',
    desc: 'Terbuka di Kompor Dapur (Kue bisa ditaruh di Meja Makan dengan lilin menyala!).',
  },
  {
    level: 8,
    icon: '✨',
    title: 'Jejak Kilau Bintang (Sparkle Trail)',
    desc: 'Partikel bintang lembut mengikuti langkahmu (bisa ON/OFF di Pengaturan).',
  },
];

export const LOUNGE_SOCIAL_PROPS = {
  whiteboard: {
    footprint: { minX: 15.65, maxX: 18.25, minY: 10.12, maxY: 10.55 } as GridBox,
    interactSpot: { gx: 16.95, gy: 11.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 16.95, gy: 10.3, gz: 26 },
    interactRadius: 1.85,
  },
  mading: {
    footprint: { minX: 27.65, maxX: 30.25, minY: 10.12, maxY: 10.55 } as GridBox,
    interactSpot: { gx: 28.95, gy: 11.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 28.95, gy: 10.3, gz: 26 },
    interactRadius: 1.85,
  },
  wheel: {
    // Ditaruh tepat di atas Meja Kopi 2 (22.0..23.8, 15.2..16.3)
    footprint: { minX: 22.0, maxX: 23.8, minY: 15.2, maxY: 16.3 } as GridBox,
    interactSpot: { gx: 22.9, gy: 16.85, direction: 'up_right' as Direction },
    promptAnchor: { gx: 22.9, gy: 15.75, gz: 22 },
    interactRadius: 2.0,
  },
  wordChainTable: {
    // Ditaruh tepat di atas Meja Kopi 1 (19.2..21.0, 15.2..16.3) di Ruang Tengah!
    footprint: { minX: 19.2, maxX: 21.0, minY: 15.2, maxY: 16.3 } as GridBox,
    interactSpot: { gx: 20.1, gy: 16.85, direction: 'up_right' as Direction },
    promptAnchor: { gx: 20.1, gy: 15.75, gz: 22 },
    interactRadius: 2.0,
  },
  photoFrame: {
    // Bingkai foto Ruang Tengah di dinding kanan antara pintu Geografi & B. Inggris
    footprint: { minX: 34.45, maxX: 34.88, minY: 14.1, maxY: 15.9 } as GridBox,
    interactSpot: { gx: 33.75, gy: 15.0, direction: 'up_right' as Direction },
    promptAnchor: { gx: 34.65, gy: 15.0, gz: 28 },
    interactRadius: 1.85,
  },
  hideSeekBell: {
    // Lonceng & Panel Mode Petak Umpet di Ruang Tengah apartemen
    footprint: { minX: 31.8, maxX: 32.8, minY: 11.7, maxY: 12.7 } as GridBox,
    interactSpot: { gx: 31.4, gy: 13.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 32.3, gy: 12.2, gz: 28 },
    interactRadius: 2.05,
  },
};

export const WHITEBOARD_W = 64;
export const WHITEBOARD_H = 40;
export const WHITEBOARD_PALETTE: Array<{ code: string; hex: string; name: string }> = [
  { code: '0', hex: '#f8fafc', name: 'Hapus (Putih)' },
  { code: '1', hex: '#1e1b2e', name: 'Hitam' },
  { code: '2', hex: '#ef4444', name: 'Merah' },
  { code: '3', hex: '#f97316', name: 'Oranye' },
  { code: '4', hex: '#eab308', name: 'Kuning' },
  { code: '5', hex: '#22c55e', name: 'Hijau' },
  { code: '6', hex: '#06b6d4', name: 'Cyan' },
  { code: '7', hex: '#3b82f6', name: 'Biru' },
  { code: '8', hex: '#a855f7', name: 'Ungu' },
  { code: '9', hex: '#ec4899', name: 'Pink' },
  { code: 'a', hex: '#92400e', name: 'Coklat' },
];
export const WHITEBOARD_HEX_BY_CODE: Record<string, string> = Object.fromEntries(
  WHITEBOARD_PALETTE.map((p) => [p.code, p.hex])
);

export const BBQ_RECIPES: Array<{
  sourceItemId: 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung';
  resultItemId: RecipeId;
  label: string;
  hungerRestore: number;
}> = [
  { sourceItemId: 'ikan_nila', resultItemId: 'ikan_bakar', label: 'Ikan Nila Bakar Kecap', hungerRestore: 56 },
  { sourceItemId: 'ikan_mas', resultItemId: 'ikan_bakar', label: 'Ikan Mas Bakar Kecap', hungerRestore: 56 },
  { sourceItemId: 'udang', resultItemId: 'udang_mentega', label: 'Udang Bakar Mentega', hungerRestore: 52 },
  { sourceItemId: 'jagung', resultItemId: 'jagung_bakar', label: 'Jagung Bakar Mentega', hungerRestore: 36 },
];

export function isInApartmentRooftopPortalPad(gx: number, gy: number): boolean {
  const p = APARTMENT_PORTALS.rooftopLift.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

// =========================================================================
// PROPERTI CO-LIVING & MINI-FARMING (48x48 SIMETRIS & LEGA)
// =========================================================================
export const KITCHEN_PROPS = {
  fridge: {
    footprint: { minX: 15.4, maxX: 16.65, minY: 20.18, maxY: 21.15 } as GridBox,
    interactSpot: { gx: 16.05, gy: 21.75, direction: 'up_right' as Direction },
    promptAnchor: { gx: 16.0, gy: 20.65, gz: 34 },
    interactRadius: 1.85,
  },
  stove: {
    footprint: { minX: 17.0, maxX: 19.1, minY: 20.18, maxY: 21.15 } as GridBox,
    interactSpot: { gx: 18.05, gy: 21.75, direction: 'up_right' as Direction },
    promptAnchor: { gx: 18.05, gy: 20.65, gz: 28 },
    interactRadius: 1.85,
  },
  sink: {
    footprint: { minX: 19.3, maxX: 21.2, minY: 20.18, maxY: 21.15 } as GridBox,
    interactSpot: { gx: 20.25, gy: 21.75, direction: 'up_right' as Direction },
    promptAnchor: { gx: 20.25, gy: 20.65, gz: 26 },
    interactRadius: 1.85,
  },
  diningTable: { minX: 26.2, maxX: 34.8, minY: 22.2, maxY: 23.35 } as GridBox,
  diningPromptAnchor: { gx: 30.5, gy: 22.75, gz: 24 },
};

// 8 Slot Piring di atas Meja Makan Panjang (4 baris belakang + 4 baris depan)
export const DINING_PLATE_SLOTS: Array<{ slotIndex: number; gx: number; gy: number }> = [
  { slotIndex: 0, gx: 27.3, gy: 22.52 },
  { slotIndex: 1, gx: 29.4, gy: 22.52 },
  { slotIndex: 2, gx: 31.5, gy: 22.52 },
  { slotIndex: 3, gx: 33.6, gy: 22.52 },
  { slotIndex: 4, gx: 27.3, gy: 23.02 },
  { slotIndex: 5, gx: 29.4, gy: 23.02 },
  { slotIndex: 6, gx: 31.5, gy: 23.02 },
  { slotIndex: 7, gx: 33.6, gy: 23.02 },
];

// 2 Bilik Shower di Kamar Mandi Bersama (sisi kiri-bawah indoor: x 6..15, y 20..25)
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
    footprint: { minX: 6.25, maxX: 8.2, minY: 20.2, maxY: 22.0 },
    standSpot: { gx: 7.2, gy: 21.15, direction: 'down_right' },
    promptAnchor: { gx: 7.2, gy: 20.9, gz: 30 },
  },
  {
    id: 'shower_2',
    label: 'Shower 2',
    footprint: { minX: 8.6, maxX: 10.55, minY: 20.2, maxY: 22.0 },
    standSpot: { gx: 9.55, gy: 21.15, direction: 'down_right' },
    promptAnchor: { gx: 9.55, gy: 20.9, gz: 30 },
  },
];

// 8 Petak Kebun Bersama (sisi kiri outdoor: x 5.8..15.2, y 27.2..32.6)
export const GARDEN_PLOTS: Array<{
  id: number;
  cx: number;
  cy: number;
  footprint: GridBox;
  promptAnchor: { gx: number; gy: number; gz: number };
}> = [
  { id: 0, cx: 7.2, cy: 28.7, footprint: { minX: 6.5, maxX: 7.9, minY: 28.1, maxY: 29.3 }, promptAnchor: { gx: 7.2, gy: 28.7, gz: 16 } },
  { id: 1, cx: 9.3, cy: 28.7, footprint: { minX: 8.6, maxX: 10.0, minY: 28.1, maxY: 29.3 }, promptAnchor: { gx: 9.3, gy: 28.7, gz: 16 } },
  { id: 2, cx: 11.4, cy: 28.7, footprint: { minX: 10.7, maxX: 12.1, minY: 28.1, maxY: 29.3 }, promptAnchor: { gx: 11.4, gy: 28.7, gz: 16 } },
  { id: 3, cx: 13.5, cy: 28.7, footprint: { minX: 12.8, maxX: 14.2, minY: 28.1, maxY: 29.3 }, promptAnchor: { gx: 13.5, gy: 28.7, gz: 16 } },
  { id: 4, cx: 7.2, cy: 31.0, footprint: { minX: 6.5, maxX: 7.9, minY: 30.4, maxY: 31.6 }, promptAnchor: { gx: 7.2, gy: 31.0, gz: 16 } },
  { id: 5, cx: 9.3, cy: 31.0, footprint: { minX: 8.6, maxX: 10.0, minY: 30.4, maxY: 31.6 }, promptAnchor: { gx: 9.3, gy: 31.0, gz: 16 } },
  { id: 6, cx: 11.4, cy: 31.0, footprint: { minX: 10.7, maxX: 12.1, minY: 30.4, maxY: 31.6 }, promptAnchor: { gx: 11.4, gy: 31.0, gz: 16 } },
  { id: 7, cx: 13.5, cy: 31.0, footprint: { minX: 12.8, maxX: 14.2, minY: 30.4, maxY: 31.6 }, promptAnchor: { gx: 13.5, gy: 31.0, gz: 16 } },
];

// Kandang Ternak Ayam (sisi kiri outdoor: x 16.0..24.0, y 27.2..32.6)
export const COOP_PROPS = {
  house: { minX: 16.4, maxX: 18.1, minY: 27.6, maxY: 29.1 } as GridBox,
  trough: {
    footprint: { minX: 19.0, maxX: 20.7, minY: 30.8, maxY: 31.55 } as GridBox,
    interactSpot: { gx: 19.85, gy: 30.15, direction: 'down_right' as Direction },
    promptAnchor: { gx: 19.85, gy: 31.15, gz: 18 },
    interactRadius: 1.85,
  },
  nest: {
    footprint: { minX: 21.8, maxX: 23.3, minY: 27.8, maxY: 29.0 } as GridBox,
    interactSpot: { gx: 21.1, gy: 28.5, direction: 'down_right' as Direction },
    promptAnchor: { gx: 22.55, gy: 28.4, gz: 20 },
    interactRadius: 1.95,
  },
};

// Kolam Ikan Alami (4 sisi jalan terbuka min 2+ tile!) + Papan Rekor Mancing
export const FISH_POND_PROP = {
  waterBounds: { minX: 10.2, maxX: 18.2, minY: 36.2, maxY: 40.0 } as GridBox,
  // Titik default jika diklik dari jauh (sisi atas kolam), tapi pemain bisa mancing dari SEMUA 4 sisi!
  interactSpot: { gx: 14.2, gy: 35.4, direction: 'down_left' as Direction },
  bobberSpot: { gx: 14.2, gy: 37.8 },
  promptAnchor: { gx: 14.2, gy: 38.0, gz: 18 },
  adjacentMargin: 1.55,
};

export const FISHING_BOARD_PROP = {
  footprint: { minX: 7.4, maxX: 8.3, minY: 34.4, maxY: 35.1 } as GridBox,
  interactSpot: { gx: 7.85, gy: 35.65, direction: 'up_right' as Direction },
  promptAnchor: { gx: 7.85, gy: 34.75, gz: 26 },
  interactRadius: 1.75,
};

// =========================================================================
// KATALOG LENGKAP 27 ITEM (Bahan Pokok, Kebun, Kolam, Ternak, Masakan, Jurusan)
// =========================================================================
export interface ItemMeta {
  id: ItemId;
  name: string;
  icon: string;
  category: ItemCategory;
  edible?: boolean;
  hungerRestore?: number;
  isRawFish?: boolean;
  isCookedDish?: boolean;
  isRawMaterial?: boolean; // Masuk tombol "Simpan Semua Bahan Mentah" ke Kulkas
  isOutdoorToy?: boolean; // Bisa dipakai langsung di area outdoor (Kembang Api / Lentera Terbang)
  accentColor?: string;
}

export const ITEM_CATALOG: Record<ItemId, ItemMeta> = {
  // Bahan Pokok
  mie: { id: 'mie', name: 'Mie', icon: '🍜', category: 'pokok', isRawMaterial: true },
  beras: { id: 'beras', name: 'Beras', icon: '🍚', category: 'pokok', isRawMaterial: true },
  susu: { id: 'susu', name: 'Susu', icon: '🥛', category: 'pokok', isRawMaterial: true },
  // Ternak
  telur: { id: 'telur', name: 'Telur Segar', icon: '🥚', category: 'ternak', isRawMaterial: true },
  // Kebun (bisa dimakan segar maupun dimasak!)
  tomat: { id: 'tomat', name: 'Tomat', icon: '🍅', category: 'kebun', edible: true, hungerRestore: 16, isRawMaterial: true },
  bayam: { id: 'bayam', name: 'Bayam', icon: '🥬', category: 'kebun', edible: true, hungerRestore: 15, isRawMaterial: true },
  jagung: { id: 'jagung', name: 'Jagung', icon: '🌽', category: 'kebun', edible: true, hungerRestore: 18, isRawMaterial: true },
  stroberi: { id: 'stroberi', name: 'Stroberi', icon: '🍓', category: 'kebun', edible: true, hungerRestore: 20, isRawMaterial: true },
  cabai: { id: 'cabai', name: 'Cabai', icon: '🌶️', category: 'kebun', edible: true, hungerRestore: 15, isRawMaterial: true },
  // Kolam Ikan (ikan mentah bisa dipakai iseng menyuapi teman -> +10 + reaksi kaget lucu!)
  ikan_nila: { id: 'ikan_nila', name: 'Ikan Nila', icon: '🐟', category: 'kolam', isRawFish: true, hungerRestore: 10, isRawMaterial: true },
  ikan_mas: { id: 'ikan_mas', name: 'Ikan Mas', icon: '🐠', category: 'kolam', isRawFish: true, hungerRestore: 10, isRawMaterial: true },
  udang: { id: 'udang', name: 'Udang Segar', icon: '🦐', category: 'kolam', isRawFish: true, hungerRestore: 10, isRawMaterial: true },
  sepatu_bot: { id: 'sepatu_bot', name: 'Sepatu Bot Tua', icon: '👢', category: 'sampah' },
  // 6 Masakan Matang
  mie_telur: { id: 'mie_telur', name: 'Mie Telur Hangat', icon: '🍜', category: 'masakan', edible: true, hungerRestore: 42, isCookedDish: true },
  nasi_goreng: { id: 'nasi_goreng', name: 'Nasi Goreng Pedas', icon: '🍛', category: 'masakan', edible: true, hungerRestore: 58, isCookedDish: true },
  ikan_bakar: { id: 'ikan_bakar', name: 'Ikan Bakar Kecap', icon: '🐟', category: 'masakan', edible: true, hungerRestore: 56, isCookedDish: true },
  sup_ikan: { id: 'sup_ikan', name: 'Sup Ikan Tomat', icon: '🍲', category: 'masakan', edible: true, hungerRestore: 65, isCookedDish: true },
  udang_mentega: { id: 'udang_mentega', name: 'Udang Goreng Mentega', icon: '🍤', category: 'masakan', edible: true, hungerRestore: 52, isCookedDish: true },
  smoothie_stroberi: { id: 'smoothie_stroberi', name: 'Smoothie Stroberi', icon: '🍓', category: 'masakan', edible: true, hungerRestore: 38, isCookedDish: true },
  jagung_bakar: { id: 'jagung_bakar', name: 'Jagung Bakar Mentega', icon: '🌽', category: 'masakan', edible: true, hungerRestore: 36, isCookedDish: true },
  // 4 Bahan Spesial Minimarket 24 Jam
  bumbu_ramen: { id: 'bumbu_ramen', name: 'Bumbu Ramen', icon: '🍜', category: 'pokok', isRawMaterial: true },
  daging_sapi: { id: 'daging_sapi', name: 'Daging Sapi', icon: '🥩', category: 'pokok', isRawMaterial: true },
  tepung_kue: { id: 'tepung_kue', name: 'Tepung Kue', icon: '🌾', category: 'pokok', isRawMaterial: true },
  es_krim: { id: 'es_krim', name: 'Es Krim', icon: '🍦', category: 'pokok', edible: true, hungerRestore: 28, isRawMaterial: true },
  // 3 Masakan Baru (Ramen Spesial Lv.5, Steak Panggang, Kue Ulang Tahun Lv.5)
  ramen_spesial: { id: 'ramen_spesial', name: 'Ramen Spesial', icon: '🍜', category: 'masakan', edible: true, hungerRestore: 72, isCookedDish: true },
  steak_panggang: { id: 'steak_panggang', name: 'Steak Panggang', icon: '🥩', category: 'masakan', edible: true, hungerRestore: 76, isCookedDish: true },
  kue_ulang_tahun: { id: 'kue_ulang_tahun', name: 'Kue Ulang Tahun', icon: '🎂', category: 'masakan', edible: true, hungerRestore: 68, isCookedDish: true },
  // 4 Tangkapan Laut Eksklusif (Pantai & Dermaga Malam)
  ikan_tuna: { id: 'ikan_tuna', name: 'Ikan Tuna', icon: '🐟', category: 'laut', isRawFish: true, hungerRestore: 14, isRawMaterial: true },
  cumi_cumi: { id: 'cumi_cumi', name: 'Cumi-Cumi', icon: '🦑', category: 'laut', isRawFish: true, hungerRestore: 12, isRawMaterial: true },
  kepiting_merah: { id: 'kepiting_merah', name: 'Kepiting Merah', icon: '🦀', category: 'laut', isRawFish: true, hungerRestore: 12, isRawMaterial: true },
  kerang_mutiara: { id: 'kerang_mutiara', name: 'Kerang Mutiara', icon: '🐚', category: 'laut', isRawMaterial: true },
  // 4 Bahan Foraging Hutan + Toples Kunang-Kunang
  jamur_hutan: { id: 'jamur_hutan', name: 'Jamur Hutan', icon: '🍄', category: 'hutan', edible: true, hungerRestore: 18, isRawMaterial: true },
  madu_liar: { id: 'madu_liar', name: 'Madu Liar', icon: '🍯', category: 'hutan', edible: true, hungerRestore: 22, isRawMaterial: true },
  daun_herbal: { id: 'daun_herbal', name: 'Daun Herbal', icon: '🌿', category: 'hutan', isRawMaterial: true },
  buah_beri: { id: 'buah_beri', name: 'Buah Beri', icon: '🫐', category: 'hutan', edible: true, hungerRestore: 20, isRawMaterial: true },
  toples_kunang: { id: 'toples_kunang', name: 'Toples Kunang-Kunang', icon: '✨', category: 'boneka' },
  // 4 Masakan Baru Pantai & Hutan
  cumi_bakar: { id: 'cumi_bakar', name: 'Cumi Bakar', icon: '🦑', category: 'masakan', edible: true, hungerRestore: 62, isCookedDish: true },
  kepiting_padang: { id: 'kepiting_padang', name: 'Kepiting Saus Padang', icon: '🦀', category: 'masakan', edible: true, hungerRestore: 74, isCookedDish: true },
  sup_jamur: { id: 'sup_jamur', name: 'Sup Jamur Hangat', icon: '🍲', category: 'masakan', edible: true, hungerRestore: 56, isCookedDish: true },
  teh_madu: { id: 'teh_madu', name: 'Teh Madu Herbal', icon: '🍵', category: 'masakan', edible: true, hungerRestore: 44, isCookedDish: true },
  // 4 Boneka Langka Mesin Capit (bisa dipasang di kamar atau diberikan ke teman!)
  plush_bebek: { id: 'plush_bebek', name: 'Boneka Bebek', icon: '🦆', category: 'boneka' },
  plush_dino: { id: 'plush_dino', name: 'Boneka Dino', icon: '🦖', category: 'boneka' },
  plush_panda: { id: 'plush_panda', name: 'Boneka Panda', icon: '🐼', category: 'boneka' },
  plush_alien: { id: 'plush_alien', name: 'Boneka Alien', icon: '👽', category: 'boneka' },
  // Item Pasar Malam (Jajanan, Mainan Langit, & Boneka Eksklusif Lempar Gelang)
  sate_ayam: { id: 'sate_ayam', name: 'Sate Ayam', icon: '🍢', category: 'pasar', edible: true, hungerRestore: 54, isCookedDish: true },
  martabak_manis: { id: 'martabak_manis', name: 'Martabak Manis', icon: '🥞', category: 'pasar', edible: true, hungerRestore: 64, isCookedDish: true },
  jagung_keju: { id: 'jagung_keju', name: 'Jagung Bakar Keju', icon: '🌽', category: 'pasar', edible: true, hungerRestore: 42, isCookedDish: true },
  kembang_api: { id: 'kembang_api', name: 'Kembang Api', icon: '🎆', category: 'pasar', isOutdoorToy: true },
  lentera_terbang: { id: 'lentera_terbang', name: 'Lentera Terbang', icon: '🏮', category: 'pasar', isOutdoorToy: true },
  plush_lampion: { id: 'plush_lampion', name: 'Boneka Lampion', icon: '🏮', category: 'boneka' },
  plush_kucing_emas: { id: 'plush_kucing_emas', name: 'Kucing Hoki Emas', icon: '🐱', category: 'boneka' },
  // 3 Spesies Eksklusif Gua Kristal Rahasia (Bercahaya di Akuarium Kamar!)
  ikan_kristal: { id: 'ikan_kristal', name: 'Ikan Kristal', icon: '💎', category: 'gua', isRawFish: true, hungerRestore: 14 },
  axolotl_cahaya: { id: 'axolotl_cahaya', name: 'Axolotl Bercahaya', icon: '🦎', category: 'gua', isRawFish: true, hungerRestore: 14 },
  mutiara_gua: { id: 'mutiara_gua', name: 'Mutiara Gua', icon: '🐚', category: 'gua' },
  // 8 Item Jurusan
  major_ilkom_1: { id: 'major_ilkom_1', name: 'Flashdisk Debug', icon: '💾', category: 'jurusan', accentColor: '#38bdf8' },
  major_ilkom_2: { id: 'major_ilkom_2', name: 'Cartridge Retro', icon: '🕹️', category: 'jurusan', accentColor: '#fb923c' },
  major_ilkom_3: { id: 'major_ilkom_3', name: 'Boba Lavender', icon: '🧋', category: 'jurusan', edible: true, hungerRestore: 22, accentColor: '#c084fc' },
  major_kedokteran: { id: 'major_kedokteran', name: 'Vitamin Imun', icon: '💊', category: 'jurusan', accentColor: '#f87171' },
  major_biologi: { id: 'major_biologi', name: 'Bibit Klorofil', icon: '🌿', category: 'jurusan', accentColor: '#4ade80' },
  major_farmasi: { id: 'major_farmasi', name: 'Ramuan Fokus', icon: '🧪', category: 'jurusan', accentColor: '#2dd4bf' },
  major_geografi: { id: 'major_geografi', name: 'Kompas Dunia', icon: '🧭', category: 'jurusan', accentColor: '#f59e0b' },
  major_bahasa_inggris: { id: 'major_bahasa_inggris', name: 'Kopi Podcast', icon: '☕', category: 'jurusan', edible: true, hungerRestore: 20, accentColor: '#fda4af' },
};

export function slotToMajorItemId(slotId: SlotId): MajorItemId {
  return `major_${slotId}` as MajorItemId;
}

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
  bumbu_ramen: { id: 'bumbu_ramen', name: 'Bumbu Ramen', icon: '🍜', category: 'pokok' },
  daging_sapi: { id: 'daging_sapi', name: 'Daging Sapi', icon: '🥩', category: 'pokok' },
  tepung_kue: { id: 'tepung_kue', name: 'Tepung Kue', icon: '🌾', category: 'pokok' },
  es_krim: { id: 'es_krim', name: 'Es Krim', icon: '🍦', category: 'pokok' },
  ikan_tuna: { id: 'ikan_tuna', name: 'Ikan Tuna', icon: '🐟', category: 'kolam' },
  cumi_cumi: { id: 'cumi_cumi', name: 'Cumi-Cumi', icon: '🦑', category: 'kolam' },
  kepiting_merah: { id: 'kepiting_merah', name: 'Kepiting Merah', icon: '🦀', category: 'kolam' },
  kerang_mutiara: { id: 'kerang_mutiara', name: 'Kerang Mutiara', icon: '🐚', category: 'kolam' },
  jamur_hutan: { id: 'jamur_hutan', name: 'Jamur Hutan', icon: '🍄', category: 'kebun' },
  madu_liar: { id: 'madu_liar', name: 'Madu Liar', icon: '🍯', category: 'kebun' },
  daun_herbal: { id: 'daun_herbal', name: 'Daun Herbal', icon: '🌿', category: 'kebun' },
  buah_beri: { id: 'buah_beri', name: 'Buah Beri', icon: '🫐', category: 'kebun' },
};
export const INGREDIENT_LIST: IngredientMeta[] = Object.values(INGREDIENT_DEFS);

export interface RecipeDef {
  id: RecipeId;
  name: string;
  icon: string;
  hungerRestore: number;
  desc: string;
  minLevel?: number;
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
  {
    id: 'jagung_bakar',
    name: 'Jagung Bakar Mentega',
    icon: '🌽',
    hungerRestore: 36,
    desc: 'Jagung (Panggang di BBQ Rooftop / Kompor)',
    ingredients: { jagung: 1 },
  },
  {
    id: 'steak_panggang',
    name: 'Steak Panggang',
    icon: '🥩',
    hungerRestore: 76,
    desc: 'Daging Sapi + Cabai',
    ingredients: { daging_sapi: 1, cabai: 1 },
  },
  {
    id: 'ramen_spesial',
    name: 'Ramen Spesial',
    icon: '🍜',
    hungerRestore: 72,
    minLevel: 5,
    desc: 'Mie + Bumbu Ramen + Telur (Buka di Lv. 5)',
    ingredients: { mie: 1, bumbu_ramen: 1, telur: 1 },
  },
  {
    id: 'kue_ulang_tahun',
    name: 'Kue Ulang Tahun',
    icon: '🎂',
    hungerRestore: 68,
    minLevel: 5,
    desc: 'Tepung Kue + Susu + Stroberi (Buka di Lv. 5 • Lilin Menyala!)',
    ingredients: { tepung_kue: 1, susu: 1, stroberi: 1 },
  },
  {
    id: 'cumi_bakar',
    name: 'Cumi Bakar',
    icon: '🦑',
    hungerRestore: 62,
    desc: 'Cumi-Cumi + Cabai (Khas Pantai & Dermaga)',
    ingredients: { cumi_cumi: 1, cabai: 1 },
  },
  {
    id: 'kepiting_padang',
    name: 'Kepiting Saus Padang',
    icon: '🦀',
    hungerRestore: 74,
    desc: 'Kepiting Merah + Tomat + Cabai',
    ingredients: { kepiting_merah: 1, tomat: 1, cabai: 1 },
  },
  {
    id: 'sup_jamur',
    name: 'Sup Jamur Hangat',
    icon: '🍲',
    hungerRestore: 56,
    desc: 'Jamur Hutan + Susu (Memberi Aura Hangat ✨)',
    ingredients: { jamur_hutan: 1, susu: 1 },
  },
  {
    id: 'teh_madu',
    name: 'Teh Madu Herbal',
    icon: '🍵',
    hungerRestore: 44,
    desc: 'Madu Liar + Daun Herbal (Memberi Aura Hangat ✨)',
    ingredients: { madu_liar: 1, daun_herbal: 1 },
  },
];

export const RECIPE_BY_ID: Record<RecipeId, RecipeDef> = Object.fromEntries(
  COOKING_RECIPES.map((r) => [r.id, r])
) as Record<RecipeId, RecipeDef>;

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
// 8 ROLE SLOT EKSKLUSIF (ilkom_1 = ADMIN RUANGAN 👑)
// =========================================================================
export const SLOTS: Record<SlotId, SlotMeta> = {
  ilkom_1: {
    id: 'ilkom_1',
    name: 'Ilkom 1',
    roomName: 'Kamar Ilkom 1',
    badge: 'ILKOM 1',
    genderHint: 'Cowok',
    themeDesc: '👑 Admin • Dark Tech RGB Biru',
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
// DENAH 17 ZONA SIMETRIS 48x48
// =========================================================================
export const MAP_ZONES: Record<MapZoneId, MapZoneDef> = {
  ilkom_1: {
    id: 'ilkom_1',
    label: 'Kamar Ilkom 1',
    shortLabel: 'ILK 1',
    icon: '💻',
    color: '#38bdf8',
    isIndoor: true,
    bounds: { minX: 11, maxX: 17, minY: 5, maxY: 10 },
    teleportTarget: { gx: 14.0, gy: 8.4 },
  },
  ilkom_2: {
    id: 'ilkom_2',
    label: 'Kamar Ilkom 2',
    shortLabel: 'ILK 2',
    icon: '🖥️',
    color: '#fb923c',
    isIndoor: true,
    bounds: { minX: 17, maxX: 23, minY: 5, maxY: 10 },
    teleportTarget: { gx: 20.0, gy: 8.4 },
  },
  ilkom_3: {
    id: 'ilkom_3',
    label: 'Kamar Ilkom 3',
    shortLabel: 'ILK 3',
    icon: '✨',
    color: '#c084fc',
    isIndoor: true,
    bounds: { minX: 23, maxX: 29, minY: 5, maxY: 10 },
    teleportTarget: { gx: 26.0, gy: 8.4 },
  },
  kedokteran: {
    id: 'kedokteran',
    label: 'Kamar Kedokteran',
    shortLabel: 'KED',
    icon: '🩺',
    color: '#f87171',
    isIndoor: true,
    bounds: { minX: 29, maxX: 35, minY: 5, maxY: 10 },
    teleportTarget: { gx: 32.0, gy: 8.4 },
  },
  biologi: {
    id: 'biologi',
    label: 'Kamar Biologi',
    shortLabel: 'BIO',
    icon: '🔬',
    color: '#4ade80',
    isIndoor: true,
    bounds: { minX: 5, maxX: 11, minY: 10, maxY: 15 },
    teleportTarget: { gx: 8.8, gy: 12.5 },
  },
  farmasi: {
    id: 'farmasi',
    label: 'Kamar Farmasi',
    shortLabel: 'FAR',
    icon: '🧪',
    color: '#2dd4bf',
    isIndoor: true,
    bounds: { minX: 5, maxX: 11, minY: 15, maxY: 20 },
    teleportTarget: { gx: 8.8, gy: 17.5 },
  },
  geografi: {
    id: 'geografi',
    label: 'Kamar Geografi',
    shortLabel: 'GEO',
    icon: '🌍',
    color: '#f59e0b',
    isIndoor: true,
    bounds: { minX: 35, maxX: 41, minY: 10, maxY: 15 },
    teleportTarget: { gx: 37.2, gy: 12.5 },
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    label: 'Kamar B. Inggris',
    shortLabel: 'ING',
    icon: '📖',
    color: '#fda4af',
    isIndoor: true,
    bounds: { minX: 35, maxX: 41, minY: 15, maxY: 20 },
    teleportTarget: { gx: 36.9, gy: 18.2 },
  },
  lounge: {
    id: 'lounge',
    label: 'Ruang Tengah',
    shortLabel: 'LOUNGE',
    icon: '🛋️',
    color: '#f5b971',
    isIndoor: true,
    bounds: { minX: 11, maxX: 35, minY: 10, maxY: 20 },
    teleportTarget: { gx: 23.0, gy: 17.8 },
  },
  bathroom: {
    id: 'bathroom',
    label: 'Kamar Mandi',
    shortLabel: 'MANDI',
    icon: '🚿',
    color: '#7dd3fc',
    isIndoor: true,
    bounds: { minX: 6, maxX: 15, minY: 20, maxY: 25 },
    teleportTarget: { gx: 12.6, gy: 22.6 },
  },
  kitchen: {
    id: 'kitchen',
    label: 'Dapur & Ruang Makan',
    shortLabel: 'DAPUR',
    icon: '🍳',
    color: '#fbbf24',
    isIndoor: true,
    bounds: { minX: 15, maxX: 39, minY: 20, maxY: 25.5 },
    teleportTarget: { gx: 23.4, gy: 23.0 },
  },
  terrace: {
    id: 'terrace',
    label: 'Teras & Dek Kayu',
    shortLabel: 'TERAS',
    icon: '✨',
    color: '#fde68a',
    isIndoor: false,
    bounds: { minX: 24.5, maxX: 39.0, minY: 25.5, maxY: 29.2 },
    teleportTarget: { gx: 31.5, gy: 27.4 },
  },
  pool: {
    id: 'pool',
    label: 'Kolam Renang',
    shortLabel: 'KOLAM',
    icon: '🏊',
    color: '#38bdf8',
    isIndoor: false,
    bounds: { minX: 25.0, maxX: 36.2, minY: 29.6, maxY: 38.8 },
    teleportTarget: { gx: 30.2, gy: 33.5 },
  },
  garden: {
    id: 'garden',
    label: 'Taman Api Unggun',
    shortLabel: 'TAMAN',
    icon: '🔥',
    color: '#86efac',
    isIndoor: false,
    bounds: { minX: 36.5, maxX: 43.8, minY: 29.6, maxY: 42.4 },
    teleportTarget: { gx: 40.0, gy: 32.8 },
  },
  farm: {
    id: 'farm',
    label: 'Kebun Bersama',
    shortLabel: 'KEBUN',
    icon: '🌱',
    color: '#4ade80',
    isIndoor: false,
    bounds: { minX: 5.8, maxX: 15.2, minY: 27.2, maxY: 32.6 },
    teleportTarget: { gx: 10.5, gy: 29.8 },
  },
  coop: {
    id: 'coop',
    label: 'Kandang Ayam',
    shortLabel: 'AYAM',
    icon: '🐔',
    color: '#fdba74',
    isIndoor: false,
    bounds: { minX: 16.0, maxX: 24.0, minY: 27.2, maxY: 32.6 },
    teleportTarget: { gx: 19.9, gy: 29.6 },
  },
  fish_pond: {
    id: 'fish_pond',
    label: 'Kolam Ikan',
    shortLabel: 'MANCING',
    icon: '🎣',
    color: '#2dd4bf',
    isIndoor: false,
    bounds: { minX: 6.5, maxX: 22.5, minY: 33.8, maxY: 42.4 },
    teleportTarget: { gx: 14.2, gy: 35.4 },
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
  'bathroom',
  'kitchen',
];

// =========================================================================
// SEGMEN DINDING 2.5D (Outer Full 44px + Half-Height Cutaway 15px + Kaca Geser)
// =========================================================================
export const WALL_SEGMENTS: WallSegment[] = [
  // Dinding Luar Belakang Penuh (tinggi 44px)
  { box: { minX: 4.75, maxX: 5.08, minY: 9.75, maxY: 20.08 }, height: 44, kind: 'outer_full' },
  { box: { minX: 5.0, maxX: 11.08, minY: 9.75, maxY: 10.08 }, height: 44, kind: 'outer_full' },
  { box: { minX: 10.75, maxX: 11.08, minY: 4.75, maxY: 10.08 }, height: 44, kind: 'outer_full' },
  { box: { minX: 11.0, maxX: 35.08, minY: 4.75, maxY: 5.08 }, height: 44, kind: 'outer_full' },
  { box: { minX: 35.0, maxX: 41.08, minY: 9.75, maxY: 10.08 }, height: 44, kind: 'outer_full' },

  // Dinding Luar Kanan (cutaway)
  { box: { minX: 34.88, maxX: 35.14, minY: 5.05, maxY: 10.05 }, height: 15, kind: 'cutaway' },
  { box: { minX: 40.88, maxX: 41.14, minY: 10.05, maxY: 20.08 }, height: 15, kind: 'cutaway' },

  // Penyekat antar-kamar belakang (gy: 5..10, masing-masing 6 tile lebar!)
  { box: { minX: 16.88, maxX: 17.12, minY: 5.08, maxY: 9.95 }, height: 15, kind: 'cutaway' },
  { box: { minX: 22.88, maxX: 23.12, minY: 5.08, maxY: 9.95 }, height: 15, kind: 'cutaway' },
  { box: { minX: 28.88, maxX: 29.12, minY: 5.08, maxY: 9.95 }, height: 15, kind: 'cutaway' },

  // Penyekat antar-kamar sayap kiri & kanan (gy = 15)
  { box: { minX: 5.08, maxX: 10.95, minY: 14.88, maxY: 15.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 35.08, maxX: 40.92, minY: 14.88, maxY: 15.12 }, height: 15, kind: 'cutaway' },

  // Dinding 4 kamar belakang <-> Ruang Tengah (pintu lebar 2.4 tile tiap kamar!)
  { box: { minX: 11.08, maxX: 12.8, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 15.2, maxX: 18.8, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 21.2, maxX: 24.8, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 27.2, maxX: 30.8, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 33.2, maxX: 35.0, minY: 9.88, maxY: 10.12 }, height: 15, kind: 'cutaway' },

  // Dinding sayap kiri <-> Ruang Tengah (pintu 2.2 tile di gy: 11.4..13.6 & 16.4..18.6)
  { box: { minX: 10.88, maxX: 11.12, minY: 10.08, maxY: 11.4 }, height: 15, kind: 'cutaway' },
  { box: { minX: 10.88, maxX: 11.12, minY: 13.6, maxY: 16.4 }, height: 15, kind: 'cutaway' },
  { box: { minX: 10.88, maxX: 11.12, minY: 18.6, maxY: 20.05 }, height: 15, kind: 'cutaway' },

  // Dinding sayap kanan <-> Ruang Tengah (pintu 2.2 tile di gy: 11.4..13.6 & 16.4..18.6)
  { box: { minX: 34.88, maxX: 35.12, minY: 10.08, maxY: 11.4 }, height: 15, kind: 'cutaway' },
  { box: { minX: 34.88, maxX: 35.12, minY: 13.6, maxY: 16.4 }, height: 15, kind: 'cutaway' },
  { box: { minX: 34.88, maxX: 35.12, minY: 18.6, maxY: 20.05 }, height: 15, kind: 'cutaway' },

  // Dinding Lounge <-> Kamar Mandi & Dapur/Ruang Makan (gy = 20):
  // - Pintu ke Kamar Mandi (gx: 11.8..14.2)
  // - Archway lebar 8 tile ke Dapur & Ruang Makan (gx: 21.5..29.5)
  { box: { minX: 5.0, maxX: 11.8, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },
  { box: { minX: 14.2, maxX: 21.5, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },
  { box: { minX: 29.5, maxX: 41.08, minY: 19.88, maxY: 20.14 }, height: 15, kind: 'cutaway' },

  // Dinding Kamar Mandi Bersama (x: 6..15, y: 20..25) + Pintu Selatan ke Mini-Farm (11.8..14.2)
  { box: { minX: 5.86, maxX: 6.12, minY: 20.0, maxY: 25.08 }, height: 34, kind: 'outer_full' },
  { box: { minX: 14.88, maxX: 15.12, minY: 20.05, maxY: 25.55 }, height: 15, kind: 'cutaway' },
  { box: { minX: 6.0, maxX: 11.8, minY: 24.88, maxY: 25.12 }, height: 15, kind: 'cutaway' },
  { box: { minX: 14.2, maxX: 15.12, minY: 24.88, maxY: 25.12 }, height: 15, kind: 'cutaway' },
  // Sekat 2 bilik Shower cutaway
  { box: { minX: 8.28, maxX: 8.48, minY: 20.12, maxY: 21.95 }, height: 18, kind: 'cutaway' },
  { box: { minX: 10.65, maxX: 10.85, minY: 20.12, maxY: 21.95 }, height: 18, kind: 'cutaway' },

  // Dinding Dapur & Ruang Makan Bersama (x: 15..39, y: 20..25.5):
  // - Pintu kiri-bawah ke Mini-Farm (17.0..19.5)
  // - Pintu Kaca Geser LEBAR ke Teras & Kolam Renang (24.5..31.5)
  { box: { minX: 38.88, maxX: 39.12, minY: 20.05, maxY: 25.58 }, height: 15, kind: 'cutaway' },
  { box: { minX: 15.0, maxX: 17.0, minY: 25.38, maxY: 25.62 }, height: 15, kind: 'cutaway' },
  { box: { minX: 19.5, maxX: 22.5, minY: 25.38, maxY: 25.62 }, height: 15, kind: 'cutaway' },
  { box: { minX: 22.5, maxX: 24.5, minY: 25.38, maxY: 25.62 }, height: 18, kind: 'glass_wall' },
  // gx: 24.5..31.5 TERBUKA LEBAR (Pintu Kaca Geser ke Teras & Kolam!)
  { box: { minX: 31.5, maxX: 34.5, minY: 25.38, maxY: 25.62 }, height: 18, kind: 'glass_wall' },
  { box: { minX: 34.5, maxX: 39.12, minY: 25.38, maxY: 25.62 }, height: 15, kind: 'cutaway' },
];

// =========================================================================
// COLLIDER FURNITUR PADAT (TIDAK mencakup kasur & kursi duduk Layer 2!)
// =========================================================================
export const FURNITURE_OBSTACLES: GridBox[] = [
  // Meja / furnitur berdiri di 8 kamar (semua rapat dinding belakang)
  { minX: 11.2, maxX: 14.1, minY: 5.18, maxY: 6.32 }, // ilkom_1 server + desk
  { minX: 17.25, maxX: 20.0, minY: 5.18, maxY: 6.32 }, // ilkom_2 desk
  { minX: 23.25, maxX: 26.0, minY: 5.18, maxY: 6.32 }, // ilkom_3 desk
  { minX: 29.25, maxX: 32.0, minY: 5.18, maxY: 6.32 }, // kedokteran meja anatomi/EKG
  { minX: 5.18, maxX: 6.38, minY: 10.2, maxY: 12.65 }, // biologi terrarium + meja mikroskop
  { minX: 5.18, maxX: 6.38, minY: 15.2, maxY: 17.65 }, // farmasi meja racik
  { minX: 37.1, maxX: 40.3, minY: 10.18, maxY: 11.35 }, // geografi meja globe
  { minX: 36.1, maxX: 39.3, minY: 15.15, maxY: 16.02 }, // b. inggris rak buku tinggi rapat dinding!
  { minX: 36.5, maxX: 37.9, minY: 16.6, maxY: 17.5 }, // b. inggris meja podcast terbuka
  { minX: 39.8, maxX: 40.45, minY: 15.25, maxY: 15.85 }, // b. inggris lampu berdiri
  LOUNGE_SOCIAL_PROPS.hideSeekBell.footprint, // Lonceng Mode Petak Umpet Ruang Tengah

  // Ruang Tengah / Lounge
  { minX: 13.2, maxX: 14.1, minY: 13.1, maxY: 13.9 }, // Radio Retro
  { minX: 16.8, maxX: 17.28, minY: 13.1, maxY: 17.4 }, // Sandaran kiri L-sofa
  { minX: 17.1, maxX: 24.5, minY: 13.1, maxY: 13.58 }, // Sandaran belakang L-sofa
  { minX: 19.2, maxX: 21.0, minY: 15.2, maxY: 16.3 }, // Meja kopi 1
  { minX: 22.0, maxX: 23.8, minY: 15.2, maxY: 16.3 }, // Meja kopi 2
  { minX: 27.2, maxX: 29.6, minY: 13.1, maxY: 14.2 }, // Meja TV & konsol

  // Kamar Mandi Bersama: Wastafel Cermin
  { minX: 6.2, maxX: 7.0, minY: 22.8, maxY: 24.4 },

  // Dapur & Ruang Makan Bersama: Kulkas, Kompor, Wastafel, & Meja Makan Panjang 8 Kursi
  { minX: 15.4, maxX: 16.65, minY: 20.18, maxY: 21.15 }, // Kulkas Bersama
  { minX: 17.0, maxX: 21.2, minY: 20.18, maxY: 21.15 }, // Kompor + Wastafel Dapur
  { minX: 26.2, maxX: 34.8, minY: 22.2, maxY: 23.35 }, // Meja Makan Panjang 8 Kursi

  // Outdoor Kiri — Kebun Bersama (pintu terbuka gx: 9.2..12.2, gy=27.2)
  { minX: 5.75, maxX: 9.2, minY: 27.15, maxY: 27.38 },
  { minX: 12.2, maxX: 15.25, minY: 27.15, maxY: 27.38 },
  { minX: 5.75, maxX: 5.98, minY: 27.2, maxY: 32.65 },
  { minX: 15.02, maxX: 15.25, minY: 27.2, maxY: 32.65 },
  { minX: 5.75, maxX: 15.25, minY: 32.45, maxY: 32.68 },

  // Outdoor Kiri — Kandang Ternak Ayam (pintu terbuka gx: 18.8..21.0, gy=27.2)
  { minX: 15.95, maxX: 18.8, minY: 27.15, maxY: 27.38 },
  { minX: 21.0, maxX: 24.05, minY: 27.15, maxY: 27.38 },
  { minX: 15.95, maxX: 16.18, minY: 27.2, maxY: 32.65 },
  { minX: 23.82, maxX: 24.05, minY: 27.2, maxY: 32.65 },
  { minX: 15.95, maxX: 24.05, minY: 32.45, maxY: 32.68 },
  { minX: 16.4, maxX: 18.1, minY: 27.6, maxY: 29.1 }, // Rumah kandang ayam
  { minX: 21.8, maxX: 23.3, minY: 27.8, maxY: 29.0 }, // Kotak sarang jerami
  { minX: 19.0, maxX: 20.7, minY: 30.8, maxY: 31.55 }, // Tempat pakan ayam

  // Outdoor Kiri — Kolam Ikan Alami (4 sisi jalan terbuka min 2+ tile!) + Papan Rekor + Kotak Jual
  { minX: 10.2, maxX: 18.2, minY: 36.2, maxY: 40.0 },
  { minX: 7.4, maxX: 8.3, minY: 34.4, maxY: 35.1 }, // Papan Rekor Mancing
  { minX: 15.1, maxX: 16.1, minY: 32.85, maxY: 33.75 }, // Kotak Jual Kayu (Shipping Bin)
  { minX: 22.8, maxX: 23.4, minY: 42.4, maxY: 43.3 }, // Pilar kiri Gerbang Depan
  { minX: 25.2, maxX: 25.8, minY: 42.4, maxY: 43.3 }, // Pilar kanan Gerbang Depan

  // Outdoor Kanan — Teras, Kolam Renang, & Taman Api Unggun
  { minX: 25.0, maxX: 25.8, minY: 27.7, maxY: 28.5 }, // Meja minum teras kiri
  { minX: 37.2, maxX: 38.0, minY: 27.7, maxY: 28.5 }, // Meja minum teras kanan
  { minX: 39.45, maxX: 40.55, minY: 34.95, maxY: 36.05 }, // Api Unggun Taman
  { minX: 42.3, maxX: 43.3, minY: 30.5, maxY: 31.5 }, // Pohon taman kanan atas
  { minX: 42.3, maxX: 43.3, minY: 40.8, maxY: 41.8 }, // Pohon taman kanan bawah
  { minX: 36.8, maxX: 37.8, minY: 40.8, maxY: 41.8 }, // Pohon taman tengah bawah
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
    footprint: { minX: 11.2, maxX: 14.1, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 13.0, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 13.0, gy: 5.7, gz: 32 },
    effectOrigin: { gx: 12.8, gy: 5.75, gz: 24 },
    interactRadius: 1.95,
    messages: [
      'Fixing bug 02:00 AM 💻',
      'Compile sukses tanpa warning! ✅',
      'Push ke main langsung aman 🚀',
      'Aduh kena Blue Screen 💀',
    ],
  },
  ilkom_2: {
    id: 'ilkom_2',
    name: 'Kamar Ilkom 2',
    actionLabel: 'Ngoding Retro',
    accentColor: '#fb923c',
    particleKind: 'ilkom',
    footprint: { minX: 17.2, maxX: 20.05, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 18.6, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 18.6, gy: 5.7, gz: 32 },
    effectOrigin: { gx: 18.4, gy: 5.75, gz: 24 },
    interactRadius: 1.95,
    messages: [
      'Vim exit berhasil! 🖥️',
      'Refactor kode biar makin rapi ✨',
      'Speedrun tugas algoritma ⚡',
      'Kopi + terminal amber = fokus ☕',
    ],
  },
  ilkom_3: {
    id: 'ilkom_3',
    name: 'Kamar Ilkom 3',
    actionLabel: 'Desain & Ngoding',
    accentColor: '#c084fc',
    particleKind: 'ilkom',
    footprint: { minX: 23.2, maxX: 26.05, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 24.6, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 24.6, gy: 5.7, gz: 32 },
    effectOrigin: { gx: 24.4, gy: 5.75, gz: 24 },
    interactRadius: 1.95,
    messages: [
      'Bikin UI pastel super estetik ✨',
      'CSS Grid akhirnya center! 💜',
      'Deploy sukses dari meja cozy 💻',
      'Lagi dengerin lo-fi sambil coding 🎧',
    ],
  },
  kedokteran: {
    id: 'kedokteran',
    name: 'Kamar Kedokteran',
    actionLabel: 'Cek X-Ray & EKG',
    accentColor: '#f87171',
    particleKind: 'ked',
    footprint: { minX: 29.2, maxX: 32.05, minY: 5.15, maxY: 6.4 },
    interactSpot: { gx: 30.6, gy: 7.05, direction: 'up_right' },
    promptAnchor: { gx: 30.6, gy: 5.7, gz: 34 },
    effectOrigin: { gx: 30.6, gy: 5.65, gz: 26 },
    interactRadius: 1.95,
    messages: [
      'Detak normal 72 bpm 🩺',
      'Jangan lupa minum air putih! 💧',
      'Membaca hasil X-ray thoraks ❤️',
      'Istirahat cukup ya teman-teman! 🏥',
    ],
  },
  biologi: {
    id: 'biologi',
    name: 'Kamar Biologi',
    actionLabel: 'Intip Mikroskop',
    accentColor: '#4ade80',
    particleKind: 'bio',
    footprint: { minX: 5.15, maxX: 6.45, minY: 10.2, maxY: 12.7 },
    interactSpot: { gx: 7.15, gy: 11.6, direction: 'up_left' },
    promptAnchor: { gx: 5.8, gy: 11.5, gz: 30 },
    effectOrigin: { gx: 5.85, gy: 11.5, gz: 22 },
    interactRadius: 1.95,
    messages: [
      'Mengamati mitosis sel 🔬',
      'Tanaman terrarium sehat segar 🌿',
      'Klorofil aktif berfotosintesis 🍃',
      'Menemukan mikroba lucu! 🧫',
    ],
  },
  farmasi: {
    id: 'farmasi',
    name: 'Kamar Farmasi',
    actionLabel: 'Racik Ramuan',
    accentColor: '#2dd4bf',
    particleKind: 'far',
    footprint: { minX: 5.15, maxX: 6.45, minY: 15.2, maxY: 17.7 },
    interactSpot: { gx: 7.15, gy: 16.55, direction: 'up_left' },
    promptAnchor: { gx: 5.8, gy: 16.5, gz: 30 },
    effectOrigin: { gx: 5.85, gy: 16.45, gz: 22 },
    interactRadius: 1.95,
    messages: [
      'Meracik Vitamin Fokus ✨',
      'Dosis Anti-Ngantuk Siap 💊',
      'Ekstrak herbal bergelembung 🧪',
      'Formula Imunitas 100% Stabil ⚗️',
    ],
  },
  geografi: {
    id: 'geografi',
    name: 'Kamar Geografi',
    actionLabel: 'Putar Globe',
    accentColor: '#f59e0b',
    particleKind: 'geo',
    footprint: { minX: 37.05, maxX: 40.35, minY: 10.15, maxY: 11.4 },
    interactSpot: { gx: 38.6, gy: 12.1, direction: 'up_right' },
    promptAnchor: { gx: 38.7, gy: 10.75, gz: 32 },
    effectOrigin: { gx: 38.7, gy: 10.75, gz: 24 },
    interactRadius: 1.95,
    messages: [
      '📍 Reykjavik 64.1°N ❄️',
      '📍 Kyoto 35.0°N 🌸',
      '📍 Machu Picchu 13.1°S ⛰️',
      '📍 Raja Ampat 0.2°S 🏝️',
      '📍 Zurich 47.4°N 🏔️',
    ],
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    name: 'Kamar Bahasa Inggris',
    actionLabel: 'Baca & Podcast',
    accentColor: '#fda4af',
    particleKind: 'ing',
    footprint: { minX: 36.4, maxX: 38.9, minY: 16.5, maxY: 17.6 },
    interactSpot: { gx: 38.55, gy: 17.05, direction: 'down_left' },
    promptAnchor: { gx: 37.2, gy: 17.0, gz: 28 },
    effectOrigin: { gx: 37.2, gy: 17.0, gz: 22 },
    interactRadius: 1.95,
    messages: [
      'Word: Serendipity 📖',
      'Word: Petrichor 🌧️',
      'Speak up! On Air 🎙️',
      'Ngopi hangat sambil baca novel ☕',
    ],
  },
};

export const STATION_LIST: RoomStation[] = Object.values(ROOM_STATIONS);

// =========================================================================
// 8 KASUR TIDUR PRIBADI ([E] Tidur / Klik Kasur — Pengganti Mode AFK)
// =========================================================================
export const BED_SPOTS: Record<SlotId, BedSpot> = {
  ilkom_1: {
    id: 'ilkom_1',
    label: 'Kasur Ilkom 1',
    footprint: { minX: 15.1, maxX: 16.75, minY: 5.5, maxY: 8.1 },
    sleepSpot: { gx: 15.9, gy: 6.8, direction: 'down_left' },
    wakeSpot: { gx: 14.3, gy: 7.5 },
    promptAnchor: { gx: 15.9, gy: 6.75, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#334155',
    quiltLeft: '#1e293b',
    quiltRight: '#0f172a',
  },
  ilkom_2: {
    id: 'ilkom_2',
    label: 'Kasur Ilkom 2',
    footprint: { minX: 21.1, maxX: 22.75, minY: 5.5, maxY: 8.1 },
    sleepSpot: { gx: 21.9, gy: 6.8, direction: 'down_left' },
    wakeSpot: { gx: 20.3, gy: 7.5 },
    promptAnchor: { gx: 21.9, gy: 6.75, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#2f5d50',
    quiltLeft: '#1f4238',
    quiltRight: '#152e27',
  },
  ilkom_3: {
    id: 'ilkom_3',
    label: 'Kasur Ilkom 3',
    footprint: { minX: 27.1, maxX: 28.75, minY: 5.5, maxY: 8.1 },
    sleepSpot: { gx: 27.9, gy: 6.8, direction: 'down_left' },
    wakeSpot: { gx: 26.3, gy: 7.5 },
    promptAnchor: { gx: 27.9, gy: 6.75, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#e9d5ff',
    quiltLeft: '#c084fc',
    quiltRight: '#9333ea',
  },
  kedokteran: {
    id: 'kedokteran',
    label: 'Kasur Kedokteran',
    footprint: { minX: 33.1, maxX: 34.75, minY: 5.5, maxY: 8.1 },
    sleepSpot: { gx: 33.9, gy: 6.8, direction: 'down_left' },
    wakeSpot: { gx: 32.3, gy: 7.5 },
    promptAnchor: { gx: 33.9, gy: 6.75, gz: 24 },
    orientation: 'along_y',
    quiltTop: '#93c5fd',
    quiltLeft: '#60a5fa',
    quiltRight: '#2563eb',
  },
  biologi: {
    id: 'biologi',
    label: 'Kasur Biologi',
    footprint: { minX: 5.35, maxX: 7.85, minY: 13.15, maxY: 14.75 },
    sleepSpot: { gx: 6.6, gy: 13.95, direction: 'down_right' },
    wakeSpot: { gx: 8.6, gy: 13.5 },
    promptAnchor: { gx: 6.6, gy: 13.95, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#86efac',
    quiltLeft: '#4ade80',
    quiltRight: '#16a34a',
  },
  farmasi: {
    id: 'farmasi',
    label: 'Kasur Farmasi',
    footprint: { minX: 5.35, maxX: 7.85, minY: 18.15, maxY: 19.75 },
    sleepSpot: { gx: 6.6, gy: 18.95, direction: 'down_right' },
    wakeSpot: { gx: 8.6, gy: 18.5 },
    promptAnchor: { gx: 6.6, gy: 18.95, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#5eead4',
    quiltLeft: '#14b8a6',
    quiltRight: '#0f766e',
  },
  geografi: {
    id: 'geografi',
    label: 'Kasur Geografi',
    footprint: { minX: 38.2, maxX: 40.7, minY: 13.15, maxY: 14.75 },
    sleepSpot: { gx: 39.45, gy: 13.95, direction: 'down_left' },
    wakeSpot: { gx: 37.3, gy: 13.5 },
    promptAnchor: { gx: 39.45, gy: 13.95, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#fdba74',
    quiltLeft: '#ea580c',
    quiltRight: '#9a3412',
  },
  bahasa_inggris: {
    id: 'bahasa_inggris',
    label: 'Kasur B. Inggris',
    footprint: { minX: 38.2, maxX: 40.7, minY: 18.15, maxY: 19.75 },
    sleepSpot: { gx: 39.45, gy: 18.95, direction: 'down_left' },
    wakeSpot: { gx: 37.1, gy: 18.5 },
    promptAnchor: { gx: 39.45, gy: 18.95, gz: 24 },
    orientation: 'along_x',
    quiltTop: '#fecdd3',
    quiltLeft: '#fda4af',
    quiltRight: '#e11d48',
  },
};

export const BED_LIST: BedSpot[] = Object.values(BED_SPOTS);

// =========================================================================
// SELURUH TEMPAT DUDUK AUTO-SIT & KLIK (34 KURSI / SOFA / BEANBAG / BANGKU!)
// =========================================================================
export const CLICKABLE_SPOTS: ClickableSpot[] = [
  // 8 Kursi Meja Makan Panjang (4 belakang + 4 depan)
  ...[27.3, 29.4, 31.5, 33.6].map((x, idx) => ({
    id: `dining_back_${idx}`,
    label: `Kursi Makan Belakang ${idx + 1}`,
    footprint: { minX: x - 0.42, maxX: x + 0.42, minY: 21.35, maxY: 21.95 },
    seat: { gx: x, gy: 21.65, direction: 'down_left' as Direction },
    exitSpot: { gx: x, gy: 20.9 },
    mode: 'mode_chat' as const,
    isDiningChair: true,
  })),
  ...[27.3, 29.4, 31.5, 33.6].map((x, idx) => ({
    id: `dining_front_${idx}`,
    label: `Kursi Makan Depan ${idx + 1}`,
    footprint: { minX: x - 0.42, maxX: x + 0.42, minY: 23.65, maxY: 24.25 },
    seat: { gx: x, gy: 23.95, direction: 'up_right' as Direction },
    exitSpot: { gx: x, gy: 24.65 },
    mode: 'mode_chat' as const,
    isDiningChair: true,
  })),

  // 6 Spot Duduk L-Sofa Ruang Tengah
  {
    id: 'lounge_sofa_l1',
    label: 'Sofa Tengah',
    footprint: { minX: 17.35, maxX: 18.3, minY: 14.1, maxY: 15.1 },
    seat: { gx: 17.8, gy: 14.65, direction: 'down_right' },
    exitSpot: { gx: 18.6, gy: 14.7 },
    mode: 'mode_chat',
  },
  {
    id: 'lounge_sofa_l2',
    label: 'Sofa Tengah',
    footprint: { minX: 17.35, maxX: 18.3, minY: 15.3, maxY: 16.3 },
    seat: { gx: 17.8, gy: 15.85, direction: 'down_right' },
    exitSpot: { gx: 18.6, gy: 15.9 },
    mode: 'mode_chat',
  },
  {
    id: 'lounge_sofa_l3',
    label: 'Sofa Tengah',
    footprint: { minX: 17.35, maxX: 18.3, minY: 16.5, maxY: 17.45 },
    seat: { gx: 17.8, gy: 16.95, direction: 'down_right' },
    exitSpot: { gx: 18.6, gy: 17.0 },
    mode: 'mode_chat',
  },
  {
    id: 'lounge_sofa_t1',
    label: 'Sofa Tengah',
    footprint: { minX: 18.7, maxX: 20.1, minY: 13.62, maxY: 14.55 },
    seat: { gx: 19.4, gy: 14.1, direction: 'down_left' },
    exitSpot: { gx: 19.4, gy: 14.8 },
    mode: 'mode_chat',
  },
  {
    id: 'lounge_sofa_t2',
    label: 'Sofa Tengah',
    footprint: { minX: 20.6, maxX: 22.0, minY: 13.62, maxY: 14.55 },
    seat: { gx: 21.3, gy: 14.1, direction: 'down_left' },
    exitSpot: { gx: 21.3, gy: 14.8 },
    mode: 'mode_chat',
  },
  {
    id: 'lounge_sofa_t3',
    label: 'Sofa Tengah',
    footprint: { minX: 22.5, maxX: 23.9, minY: 13.62, maxY: 14.55 },
    seat: { gx: 23.2, gy: 14.1, direction: 'down_left' },
    exitSpot: { gx: 23.2, gy: 14.8 },
    mode: 'mode_chat',
  },

  // 3 Beanbag Ruang Tengah
  {
    id: 'beanbag_1',
    label: 'Beanbag Lavender',
    footprint: { minX: 25.3, maxX: 26.3, minY: 15.8, maxY: 16.8 },
    seat: { gx: 25.8, gy: 16.3, direction: 'down_left' },
    exitSpot: { gx: 25.8, gy: 17.4 },
    mode: 'mode_phone',
  },
  {
    id: 'beanbag_2',
    label: 'Beanbag Kuning',
    footprint: { minX: 27.5, maxX: 28.5, minY: 16.3, maxY: 17.3 },
    seat: { gx: 28.0, gy: 16.8, direction: 'down_left' },
    exitSpot: { gx: 28.0, gy: 17.9 },
    mode: 'mode_phone',
  },
  {
    id: 'beanbag_3',
    label: 'Beanbag Coral',
    footprint: { minX: 15.0, maxX: 16.0, minY: 16.3, maxY: 17.3 },
    seat: { gx: 15.5, gy: 16.8, direction: 'down_right' },
    exitSpot: { gx: 15.5, gy: 17.9 },
    mode: 'mode_phone',
  },

  // 3 Kursi Gaming Ilkom + 1 Kursi Baca Bahasa Inggris
  {
    id: 'gaming_chair_1',
    label: 'Kursi Gaming Ilkom 1',
    footprint: { minX: 12.6, maxX: 13.4, minY: 6.65, maxY: 7.45 },
    seat: { gx: 13.0, gy: 7.05, direction: 'up_right' },
    exitSpot: { gx: 13.0, gy: 8.1 },
    mode: 'mode_chat',
  },
  {
    id: 'gaming_chair_2',
    label: 'Kursi Gaming Ilkom 2',
    footprint: { minX: 18.2, maxX: 19.0, minY: 6.65, maxY: 7.45 },
    seat: { gx: 18.6, gy: 7.05, direction: 'up_right' },
    exitSpot: { gx: 18.6, gy: 8.1 },
    mode: 'mode_chat',
  },
  {
    id: 'gaming_chair_3',
    label: 'Kursi Gaming Ilkom 3',
    footprint: { minX: 24.2, maxX: 25.0, minY: 6.65, maxY: 7.45 },
    seat: { gx: 24.6, gy: 7.05, direction: 'up_right' },
    exitSpot: { gx: 24.6, gy: 8.1 },
    mode: 'mode_chat',
  },
  {
    id: 'reading_chair_ing',
    label: 'Kursi Baca & Podcast',
    footprint: { minX: 38.15, maxX: 39.0, minY: 16.65, maxY: 17.45 },
    seat: { gx: 38.55, gy: 17.05, direction: 'down_left' },
    exitSpot: { gx: 37.2, gy: 18.1 },
    mode: 'mode_chat',
  },

  // 2 Kursi Santai Teras
  {
    id: 'terrace_1',
    label: 'Kursi Teras Kiri',
    footprint: { minX: 25.6, maxX: 26.8, minY: 26.6, maxY: 27.6 },
    seat: { gx: 26.2, gy: 27.1, direction: 'down_right' },
    exitSpot: { gx: 27.3, gy: 27.1 },
    mode: 'mode_relax',
  },
  {
    id: 'terrace_2',
    label: 'Kursi Teras Kanan',
    footprint: { minX: 35.8, maxX: 37.0, minY: 26.6, maxY: 27.6 },
    seat: { gx: 36.4, gy: 27.1, direction: 'down_left' },
    exitSpot: { gx: 35.2, gy: 27.1 },
    mode: 'mode_relax',
  },

  // 4 Kursi Berjemur Tepi Kolam Renang
  {
    id: 'pool_lounger_1',
    label: 'Kursi Kolam 1',
    footprint: { minX: 25.6, maxX: 27.2, minY: 36.9, maxY: 37.8 },
    seat: { gx: 26.4, gy: 37.35, direction: 'up_right' },
    exitSpot: { gx: 26.4, gy: 38.35 },
    mode: 'mode_relax',
  },
  {
    id: 'pool_lounger_2',
    label: 'Kursi Kolam 2',
    footprint: { minX: 28.4, maxX: 30.0, minY: 36.9, maxY: 37.8 },
    seat: { gx: 29.2, gy: 37.35, direction: 'up_right' },
    exitSpot: { gx: 29.2, gy: 38.35 },
    mode: 'mode_relax',
  },
  {
    id: 'pool_lounger_3',
    label: 'Kursi Kolam 3',
    footprint: { minX: 31.2, maxX: 32.8, minY: 36.9, maxY: 37.8 },
    seat: { gx: 32.0, gy: 37.35, direction: 'up_right' },
    exitSpot: { gx: 32.0, gy: 38.35 },
    mode: 'mode_relax',
  },
  {
    id: 'pool_lounger_4',
    label: 'Kursi Kolam 4',
    footprint: { minX: 34.6, maxX: 35.6, minY: 31.9, maxY: 33.7 },
    seat: { gx: 35.1, gy: 32.8, direction: 'down_left' },
    exitSpot: { gx: 36.2, gy: 32.8 },
    mode: 'mode_relax',
  },

  // 2 Bangku Taman + 4 Bangku Kayu Api Unggun (sisi kanan outdoor)
  {
    id: 'garden_bench_1',
    label: 'Bangku Taman Atas',
    footprint: { minX: 37.3, maxX: 39.1, minY: 30.8, maxY: 31.7 },
    seat: { gx: 38.2, gy: 31.25, direction: 'down_right' },
    exitSpot: { gx: 38.2, gy: 32.3 },
    mode: 'mode_chat',
  },
  {
    id: 'garden_bench_2',
    label: 'Bangku Taman Bawah',
    footprint: { minX: 39.1, maxX: 40.9, minY: 39.7, maxY: 40.6 },
    seat: { gx: 40.0, gy: 40.15, direction: 'up_right' },
    exitSpot: { gx: 40.0, gy: 39.1 },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_n',
    label: 'Bangku Api Unggun',
    footprint: { minX: 38.9, maxX: 41.1, minY: 33.5, maxY: 34.35 },
    seat: { gx: 40.0, gy: 33.9, direction: 'down_right' },
    exitSpot: { gx: 40.0, gy: 32.9 },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_s',
    label: 'Bangku Api Unggun',
    footprint: { minX: 38.9, maxX: 41.1, minY: 36.65, maxY: 37.5 },
    seat: { gx: 40.0, gy: 37.1, direction: 'up_right' },
    exitSpot: { gx: 40.0, gy: 38.1 },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_w',
    label: 'Bangku Api Unggun',
    footprint: { minX: 37.8, maxX: 38.65, minY: 34.5, maxY: 36.5 },
    seat: { gx: 38.2, gy: 35.5, direction: 'down_right' },
    exitSpot: { gx: 37.2, gy: 35.5 },
    mode: 'mode_chat',
  },
  {
    id: 'fire_seat_e',
    label: 'Bangku Api Unggun',
    footprint: { minX: 41.35, maxX: 42.2, minY: 34.5, maxY: 36.5 },
    seat: { gx: 41.8, gy: 35.5, direction: 'down_left' },
    exitSpot: { gx: 42.8, gy: 35.5 },
    mode: 'mode_chat',
  },
];

export const SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  CLICKABLE_SPOTS.map((s) => [s.id, s])
);

export const QUICK_MODE_SEATS: Record<QuickMode, IsoSeat[]> = {
  mode_chat: [
    { gx: 17.8, gy: 14.65, direction: 'down_right' },
    { gx: 17.8, gy: 15.85, direction: 'down_right' },
    { gx: 17.8, gy: 16.95, direction: 'down_right' },
    { gx: 19.4, gy: 14.1, direction: 'down_left' },
    { gx: 21.3, gy: 14.1, direction: 'down_left' },
    { gx: 23.2, gy: 14.1, direction: 'down_left' },
    { gx: 40.0, gy: 33.9, direction: 'down_right' },
    { gx: 40.0, gy: 37.1, direction: 'up_right' },
  ],
  mode_phone: [
    { gx: 25.8, gy: 16.3, direction: 'down_left' },
    { gx: 28.0, gy: 16.8, direction: 'down_left' },
    { gx: 15.5, gy: 16.8, direction: 'down_right' },
    { gx: 26.4, gy: 37.35, direction: 'up_right' },
    { gx: 29.2, gy: 37.35, direction: 'up_right' },
    { gx: 32.0, gy: 37.35, direction: 'up_right' },
    { gx: 26.2, gy: 27.1, direction: 'down_right' },
    { gx: 36.4, gy: 27.1, direction: 'down_left' },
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

/**
 * Menghitung posisi lemparan pelampung & arah hadap otomatis saat memancing dari SISI MANA PUN
 * di tepi Kolam Ikan (kiri, kanan, atas, maupun bawah). Mengembalikan null jika belum dekat tepi air.
 */
export function getAdjacentFishPondCast(
  gx: number,
  gy: number
): { direction: Direction; bobber: { gx: number; gy: number } } | null {
  const wb = FISH_POND_PROP.waterBounds;
  const clampedX = Math.max(wb.minX, Math.min(wb.maxX, gx));
  const clampedY = Math.max(wb.minY, Math.min(wb.maxY, gy));
  const dist = Math.hypot(gx - clampedX, gy - clampedY);
  if (dist > FISH_POND_PROP.adjacentMargin) return null;

  // Vektor dari pemain menuju pusat/tepi air terdekat agar pelampung pasti jatuh ke dalam air!
  const cx = (wb.minX + wb.maxX) / 2;
  const cy = (wb.minY + wb.maxY) / 2;
  const dx = (clampedX === gx ? cx : clampedX) - gx;
  const dy = (clampedY === gy ? cy : clampedY) - gy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;

  const bobberGx = Math.max(
    wb.minX + 0.85,
    Math.min(wb.maxX - 0.85, clampedX + nx * 1.45)
  );
  const bobberGy = Math.max(
    wb.minY + 0.75,
    Math.min(wb.maxY - 0.75, clampedY + ny * 1.35)
  );

  // Petakan delta grid (bobber - player) ke arah hadap isometrik tepat menuju air
  const isoDx = bobberGx - gx - (bobberGy - gy);
  const isoDy = bobberGx - gx + (bobberGy - gy);
  const direction: Direction =
    isoDy >= 0 ? (isoDx >= 0 ? 'down_right' : 'down_left') : isoDx >= 0 ? 'up_right' : 'up_left';

  return {
    direction,
    bobber: {
      gx: Math.round(bobberGx * 100) / 100,
      gy: Math.round(bobberGy * 100) / 100,
    },
  };
}

/** Titik berdiri terdekat di tepi Kolam Ikan dari posisi pemain saat ini (untuk klik langsung kolam) */
export function getNearestFishPondStandSpot(gx: number, gy: number): { gx: number; gy: number } {
  const wb = FISH_POND_PROP.waterBounds;
  const candidates = [
    { gx: Math.max(wb.minX + 0.4, Math.min(wb.maxX - 0.4, gx)), gy: wb.minY - 0.75 }, // Atas
    { gx: Math.max(wb.minX + 0.4, Math.min(wb.maxX - 0.4, gx)), gy: wb.maxY + 0.75 }, // Bawah
    { gx: wb.minX - 0.75, gy: Math.max(wb.minY + 0.4, Math.min(wb.maxY - 0.4, gy)) }, // Kiri
    { gx: wb.maxX + 0.75, gy: Math.max(wb.minY + 0.4, Math.min(wb.maxY - 0.4, gy)) }, // Kanan
  ];
  let best = candidates[0];
  let bestD = Infinity;
  for (const c of candidates) {
    if (isBlockedGrid(c.gx, c.gy)) continue;
    const d = Math.hypot(gx - c.gx, gy - c.gy);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

export function isNearDiningTable(gx: number, gy: number): boolean {
  const t = KITCHEN_PROPS.diningTable;
  const dx = Math.max(t.minX - gx, 0, gx - t.maxX);
  const dy = Math.max(t.minY - gy, 0, gy - t.maxY);
  return Math.hypot(dx, dy) <= 1.55;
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
    'bathroom',
    'kitchen',
    'lounge',
    'terrace',
    'pool',
    'garden',
    'farm',
    'coop',
    'fish_pond',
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

/** Cari tempat duduk untuk Auto-Sit saat karakter melangkah ke atas tile kursi kosong */
export function findAutoSitSpot(
  gx: number,
  gy: number,
  otherPositions: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  for (const spot of CLICKABLE_SPOTS) {
    const d = Math.hypot(gx - spot.seat.gx, gy - spot.seat.gy);
    if (d <= 0.42) {
      const occupied = otherPositions.some(
        (o) => o.seatId === spot.id || Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.52
      );
      if (!occupied) return spot;
    }
  }
  return null;
}

/** Cari tile walkable terdekat saat karakter melompat bangun dari kursi (Cancel Sit = Lompat!) */
export function findSeatExitTile(spot: ClickableSpot | null, curGx: number, curGy: number): { gx: number; gy: number } {
  if (spot?.exitSpot && !isBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return spot.exitSpot;
  }
  const offsets: Array<[number, number]> = [
    [0, 0.95],
    [0, -0.95],
    [0.95, 0],
    [-0.95, 0],
    [0.75, 0.75],
    [-0.75, 0.75],
    [0.75, -0.75],
    [-0.75, -0.75],
  ];
  for (const [dx, dy] of offsets) {
    const tx = curGx + dx;
    const ty = curGy + dy;
    if (!isBlockedGrid(tx, ty)) {
      const stillOnSeat = CLICKABLE_SPOTS.some((s) => Math.hypot(tx - s.seat.gx, ty - s.seat.gy) < 0.45);
      if (!stillOnSeat) return { gx: Math.round(tx * 100) / 100, gy: Math.round(ty * 100) / 100 };
    }
  }
  return { gx: curGx, gy: curGy };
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
