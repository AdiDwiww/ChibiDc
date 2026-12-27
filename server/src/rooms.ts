import {
  flushWorldStateNow,
  loadPersistedWorldState,
  scheduleWorldStateSave,
  type WorldStateSnapshot,
} from './persistence.js';
import {
  createInitialRaceLeaderboards,
  formatRaceTimeServer,
  GARTIC_WORD_BANK,
  maskSecretWord,
  normalizeGuessText,
  RACE_START_SPOTS,
  VALID_BAND_INSTRUMENTS,
} from './minigameData.js';
import {
  pickStarterForMode,
  validateWordChainSubmission,
  WORD_CHAIN_STARTERS,
} from './wordChainDict.js';
export { VALID_BAND_INSTRUMENTS };
import type {
  ActiveRaceState,
  AquariumFishEntry,
  AquariumFishId,
  AvatarConfig,
  BeachBoatState,
  CatBehavior,
  CatId,
  CatState,
  CharacterState,
  ChickenState,
  CoLivingState,
  CookedDishEntry,
  CropId,
  DecorAnchorId,
  DecorItemId,
  DiningTableSlot,
  Direction,
  EconomyWorldState,
  FishCatchId,
  FishingRecordEntry,
  ForageItemId,
  ForageSpotState,
  GameClockState,
  GarticState,
  GroceryIngredientId,
  HairStyle,
  HeadAccessory,
  HideSeekArea,
  HideSeekState,
  IngredientId,
  InventoryItem,
  ItemId,
  MadingColor,
  MinigameWorldState,
  NatureWorldState,
  NightMarketPlushieId,
  NightMarketSnackId,
  NightMarketToyId,
  OccupiedSlotsMap,
  OutfitStyle,
  PersistedRoomData,
  PersistedUserProfile,
  PlayerState,
  RaceLeaderboardEntry,
  RaceTrackId,
  RarePlushieId,
  RecipeId,
  RoomDecorSlots,
  RpsChoice,
  ShopDecorId,
  SleepVoteState,
  SlotId,
  SlotProgressState,
  SlotVitalsState,
  SocialActionKind,
  SocialWorldState,
  SpecialZonesState,
  TableDishId,
  WeatherMode,
  WordChainMode,
  WordChainPlayerState,
  WordChainRecordEntry,
  WordChainState,
  WorldZoneId,
} from './types.js';

export const ALL_SLOTS: SlotId[] = [
  'ilkom_1',
  'ilkom_2',
  'ilkom_3',
  'kedokteran',
  'biologi',
  'farmasi',
  'geografi',
  'bahasa_inggris',
];

export const MAX_INVENTORY_SLOTS = 16;

const VALID_SLOTS = new Set<SlotId>(ALL_SLOTS);
const VALID_HAIR_STYLES = new Set<HairStyle>([
  'short_neat',
  'middle_part',
  'messy',
  'undercut',
  'long_straight',
  'bob',
  'ponytail',
  'hijab',
]);
const VALID_OUTFIT_STYLES = new Set<OutfitStyle>([
  'hoodie',
  'shirt',
  'cardigan',
  'lab_coat',
  'jacket',
]);
const VALID_ACCESSORIES = new Set<HeadAccessory>([
  'none',
  'headphones',
  'cap',
  'beanie',
  'cat_ears',
]);
const VALID_DIRECTIONS = new Set<Direction>(['down_left', 'down_right', 'up_left', 'up_right']);
const VALID_STATES = new Set<CharacterState>([
  'idle',
  'walk',
  'scooter',
  'swim',
  'sleep',
  'mode_chat',
  'mode_phone',
  'mode_relax',
  'cooking',
  'fishing',
  'shower',
  'interact_ilkom_1',
  'interact_ilkom_2',
  'interact_ilkom_3',
  'interact_kedokteran',
  'interact_biologi',
  'interact_farmasi',
  'interact_geografi',
  'interact_bahasa_inggris',
]);

const CROP_GROW_MS: Record<CropId, number> = {
  tomat: 75_000,
  bayam: 60_000,
  jagung: 85_000,
  stroberi: 90_000,
  cabai: 70_000,
};

const CROP_LABELS: Record<CropId, { name: string; icon: string }> = {
  tomat: { name: 'Tomat', icon: '🍅' },
  bayam: { name: 'Bayam', icon: '🥬' },
  jagung: { name: 'Jagung', icon: '🌽' },
  stroberi: { name: 'Stroberi', icon: '🍓' },
  cabai: { name: 'Cabai', icon: '🌶️' },
};

const VALID_CROPS = new Set<CropId>(['tomat', 'bayam', 'jagung', 'stroberi', 'cabai']);

export const RAW_INGREDIENT_SET = new Set<IngredientId>([
  'mie',
  'beras',
  'susu',
  'telur',
  'tomat',
  'bayam',
  'jagung',
  'stroberi',
  'cabai',
  'ikan_nila',
  'ikan_mas',
  'udang',
  'ikan_tuna',
  'cumi_cumi',
  'kepiting_merah',
  'kerang_mutiara',
  'jamur_hutan',
  'madu_liar',
  'daun_herbal',
  'buah_beri',
  'bumbu_ramen',
  'daging_sapi',
  'tepung_kue',
  'es_krim',
]);

export const RAW_FISH_SET = new Set<ItemId>([
  'ikan_nila',
  'ikan_mas',
  'udang',
  'ikan_tuna',
  'cumi_cumi',
  'kepiting_merah',
]);
const AQUARIUM_FISH_SET = new Set<AquariumFishId>([
  'ikan_nila',
  'ikan_mas',
  'udang',
  'ikan_tuna',
  'cumi_cumi',
  'kepiting_merah',
  'kerang_mutiara',
  'ikan_kristal',
  'axolotl_cahaya',
  'mutiara_gua',
]);
const FORAGE_ITEMS: ForageItemId[] = ['jamur_hutan', 'madu_liar', 'daun_herbal', 'buah_beri'];
const FOREST_FORAGE_ANCHORS: Array<{ id: string; gx: number; gy: number }> = [
  { id: 'fg_0', gx: 6.4, gy: 12.2 },
  { id: 'fg_1', gx: 14.5, gy: 9.2 },
  { id: 'fg_2', gx: 19.6, gy: 9.4 },
  { id: 'fg_3', gx: 7.8, gy: 17.2 },
  { id: 'fg_4', gx: 13.4, gy: 17.6 },
  { id: 'fg_5', gx: 21.4, gy: 17.2 },
  { id: 'fg_6', gx: 26.2, gy: 17.4 },
  { id: 'fg_7', gx: 10.6, gy: 21.6 },
];
const BOAT_SEAT_OFFSETS: Array<{ dx: number; dy: number }> = [
  { dx: -0.58, dy: -0.35 },
  { dx: 0.58, dy: -0.35 },
  { dx: -0.58, dy: 0.42 },
  { dx: 0.58, dy: 0.42 },
];
const RARE_PLUSHIE_LIST: RarePlushieId[] = ['plush_bebek', 'plush_dino', 'plush_panda', 'plush_alien'];
const NIGHT_MARKET_PLUSHIES: NightMarketPlushieId[] = ['plush_lampion', 'plush_kucing_emas'];
const RARE_PLUSHIE_SET = new Set<ItemId>([...RARE_PLUSHIE_LIST, ...NIGHT_MARKET_PLUSHIES, 'toples_kunang']);
const PRODUCE_SELL_ALL_SET = new Set<ItemId>([
  'tomat',
  'bayam',
  'jagung',
  'stroberi',
  'cabai',
  'telur',
  'ikan_nila',
  'ikan_mas',
  'udang',
  'ikan_tuna',
  'cumi_cumi',
  'kepiting_merah',
  'kerang_mutiara',
  'ikan_kristal',
  'axolotl_cahaya',
  'mutiara_gua',
  'jamur_hutan',
  'madu_liar',
  'daun_herbal',
  'buah_beri',
  'sepatu_bot',
]);
const CLAW_COST = 25;
const RING_TOSS_COST = 15;
const STARTING_COINS = 100;

export const SERVER_NIGHT_MARKET_SNACKS: Record<
  NightMarketSnackId,
  { id: NightMarketSnackId; name: string; icon: string; price: number; hungerRestore: number }
> = {
  sate_ayam: { id: 'sate_ayam', name: 'Sate Ayam', icon: '🍢', price: 25, hungerRestore: 54 },
  martabak_manis: { id: 'martabak_manis', name: 'Martabak Manis', icon: '🥞', price: 32, hungerRestore: 64 },
  jagung_keju: { id: 'jagung_keju', name: 'Jagung Bakar Keju', icon: '🌽', price: 20, hungerRestore: 42 },
};

export const SERVER_NIGHT_MARKET_TOYS: Record<
  NightMarketToyId,
  { id: NightMarketToyId; name: string; icon: string; price: number }
> = {
  kembang_api: { id: 'kembang_api', name: 'Kembang Api', icon: '🎆', price: 20 },
  lentera_terbang: { id: 'lentera_terbang', name: 'Lentera Terbang', icon: '🏮', price: 15 },
};

export const SERVER_SELL_PRICES: Partial<Record<ItemId, number>> = {
  tomat: 10,
  bayam: 9,
  jagung: 12,
  stroberi: 15,
  cabai: 11,
  telur: 12,
  ikan_nila: 24,
  ikan_mas: 28,
  udang: 30,
  sepatu_bot: 1,
  ikan_tuna: 38,
  cumi_cumi: 34,
  kepiting_merah: 42,
  kerang_mutiara: 65,
  jamur_hutan: 16,
  madu_liar: 22,
  daun_herbal: 14,
  buah_beri: 18,
  toples_kunang: 40,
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
  plush_bebek: 35,
  plush_dino: 35,
  plush_panda: 35,
  plush_alien: 45,
  plush_lampion: 50,
  plush_kucing_emas: 60,
  sate_ayam: 16,
  martabak_manis: 20,
  jagung_keju: 13,
  ikan_kristal: 75,
  axolotl_cahaya: 95,
  mutiara_gua: 110,
};

export const SERVER_GROCERY_PRICES: Record<GroceryIngredientId, number> = {
  bumbu_ramen: 20,
  daging_sapi: 30,
  tepung_kue: 22,
  es_krim: 18,
};

export const SERVER_DECOR_RULES: Record<
  DecorItemId,
  { name: string; icon: string; price: number; anchors: DecorAnchorId[]; shoppable?: boolean }
> = {
  plush_kucing: { name: 'Plushie Kucing', icon: '🐱', price: 45, anchors: ['corner_a', 'corner_b'], shoppable: true },
  lampu_neon: { name: 'Lampu Neon Estetik', icon: '💡', price: 70, anchors: ['wall'], shoppable: true },
  monstera: { name: 'Tanaman Monstera', icon: '🪴', price: 55, anchors: ['corner_a', 'corner_b'], shoppable: true },
  karpet_bintang: { name: 'Karpet Bintang', icon: '🌟', price: 65, anchors: ['rug'], shoppable: true },
  poster_retro: { name: 'Poster Retro', icon: '🖼️', price: 40, anchors: ['wall'], shoppable: true },
  gramofon: { name: 'Gramofon Mini', icon: '📻', price: 85, anchors: ['corner_a', 'corner_b'], shoppable: true },
  akuarium: { name: 'Akuarium Mini', icon: '🐠', price: 120, anchors: ['aquarium'], shoppable: true },
  plush_bebek: { name: 'Boneka Bebek Langka', icon: '🦆', price: 0, anchors: ['corner_a', 'corner_b'] },
  plush_dino: { name: 'Boneka Dino Langka', icon: '🦖', price: 0, anchors: ['corner_a', 'corner_b'] },
  plush_panda: { name: 'Boneka Panda Langka', icon: '🐼', price: 0, anchors: ['corner_a', 'corner_b'] },
  plush_alien: { name: 'Boneka Alien Langka', icon: '👽', price: 0, anchors: ['corner_a', 'corner_b'] },
  toples_kunang: { name: 'Toples Kunang-Kunang', icon: '✨', price: 0, anchors: ['corner_a', 'corner_b'] },
  plush_lampion: { name: 'Boneka Lampion Pasar', icon: '🏮', price: 0, anchors: ['corner_a', 'corner_b'] },
  plush_kucing_emas: { name: 'Kucing Hoki Emas', icon: '🐱', price: 0, anchors: ['corner_a', 'corner_b'] },
};

const VALID_DECOR_ANCHORS = new Set<DecorAnchorId>(['wall', 'corner_a', 'corner_b', 'rug', 'aquarium']);

export interface ServerItemInfo {
  id: ItemId;
  name: string;
  icon: string;
  edible?: boolean;
  hungerRestore?: number;
  isRawFish?: boolean;
  isCookedDish?: boolean;
  isRawMaterial?: boolean;
}

export const SERVER_ITEMS: Record<ItemId, ServerItemInfo> = {
  mie: { id: 'mie', name: 'Mie', icon: '🍜', isRawMaterial: true },
  beras: { id: 'beras', name: 'Beras', icon: '🍚', isRawMaterial: true },
  susu: { id: 'susu', name: 'Susu', icon: '🥛', isRawMaterial: true },
  telur: { id: 'telur', name: 'Telur Segar', icon: '🥚', isRawMaterial: true },
  tomat: { id: 'tomat', name: 'Tomat', icon: '🍅', edible: true, hungerRestore: 16, isRawMaterial: true },
  bayam: { id: 'bayam', name: 'Bayam', icon: '🥬', edible: true, hungerRestore: 15, isRawMaterial: true },
  jagung: { id: 'jagung', name: 'Jagung', icon: '🌽', edible: true, hungerRestore: 18, isRawMaterial: true },
  stroberi: { id: 'stroberi', name: 'Stroberi', icon: '🍓', edible: true, hungerRestore: 20, isRawMaterial: true },
  cabai: { id: 'cabai', name: 'Cabai', icon: '🌶️', edible: true, hungerRestore: 15, isRawMaterial: true },
  ikan_nila: { id: 'ikan_nila', name: 'Ikan Nila', icon: '🐟', isRawFish: true, hungerRestore: 10, isRawMaterial: true },
  ikan_mas: { id: 'ikan_mas', name: 'Ikan Mas', icon: '🐠', isRawFish: true, hungerRestore: 10, isRawMaterial: true },
  udang: { id: 'udang', name: 'Udang Segar', icon: '🦐', isRawFish: true, hungerRestore: 10, isRawMaterial: true },
  ikan_tuna: { id: 'ikan_tuna', name: 'Ikan Tuna', icon: '🐟', isRawFish: true, hungerRestore: 14, isRawMaterial: true },
  cumi_cumi: { id: 'cumi_cumi', name: 'Cumi-Cumi', icon: '🦑', isRawFish: true, hungerRestore: 12, isRawMaterial: true },
  kepiting_merah: { id: 'kepiting_merah', name: 'Kepiting Merah', icon: '🦀', isRawFish: true, hungerRestore: 12, isRawMaterial: true },
  kerang_mutiara: { id: 'kerang_mutiara', name: 'Kerang Mutiara', icon: '🐚', isRawMaterial: true },
  jamur_hutan: { id: 'jamur_hutan', name: 'Jamur Hutan', icon: '🍄', edible: true, hungerRestore: 18, isRawMaterial: true },
  madu_liar: { id: 'madu_liar', name: 'Madu Liar', icon: '🍯', edible: true, hungerRestore: 22, isRawMaterial: true },
  daun_herbal: { id: 'daun_herbal', name: 'Daun Herbal', icon: '🌿', isRawMaterial: true },
  buah_beri: { id: 'buah_beri', name: 'Buah Beri', icon: '🫐', edible: true, hungerRestore: 20, isRawMaterial: true },
  toples_kunang: { id: 'toples_kunang', name: 'Toples Kunang-Kunang', icon: '✨' },
  bumbu_ramen: { id: 'bumbu_ramen', name: 'Bumbu Ramen', icon: '🍜', isRawMaterial: true },
  daging_sapi: { id: 'daging_sapi', name: 'Daging Sapi', icon: '🥩', isRawMaterial: true },
  tepung_kue: { id: 'tepung_kue', name: 'Tepung Kue', icon: '🌾', isRawMaterial: true },
  es_krim: { id: 'es_krim', name: 'Es Krim', icon: '🍦', edible: true, hungerRestore: 28, isRawMaterial: true },
  sepatu_bot: { id: 'sepatu_bot', name: 'Sepatu Bot Tua', icon: '👢' },
  mie_telur: { id: 'mie_telur', name: 'Mie Telur Hangat', icon: '🍜', edible: true, hungerRestore: 42, isCookedDish: true },
  nasi_goreng: { id: 'nasi_goreng', name: 'Nasi Goreng Pedas', icon: '🍛', edible: true, hungerRestore: 58, isCookedDish: true },
  ikan_bakar: { id: 'ikan_bakar', name: 'Ikan Bakar Kecap', icon: '🐟', edible: true, hungerRestore: 56, isCookedDish: true },
  sup_ikan: { id: 'sup_ikan', name: 'Sup Ikan Tomat', icon: '🍲', edible: true, hungerRestore: 65, isCookedDish: true },
  udang_mentega: { id: 'udang_mentega', name: 'Udang Goreng Mentega', icon: '🍤', edible: true, hungerRestore: 52, isCookedDish: true },
  smoothie_stroberi: { id: 'smoothie_stroberi', name: 'Smoothie Stroberi', icon: '🍓', edible: true, hungerRestore: 38, isCookedDish: true },
  jagung_bakar: { id: 'jagung_bakar', name: 'Jagung Bakar Mentega', icon: '🌽', edible: true, hungerRestore: 36, isCookedDish: true },
  ramen_spesial: { id: 'ramen_spesial', name: 'Ramen Spesial', icon: '🍜', edible: true, hungerRestore: 72, isCookedDish: true },
  steak_panggang: { id: 'steak_panggang', name: 'Steak Panggang', icon: '🥩', edible: true, hungerRestore: 76, isCookedDish: true },
  kue_ulang_tahun: { id: 'kue_ulang_tahun', name: 'Kue Ulang Tahun', icon: '🎂', edible: true, hungerRestore: 68, isCookedDish: true },
  cumi_bakar: { id: 'cumi_bakar', name: 'Cumi Bakar', icon: '🦑', edible: true, hungerRestore: 62, isCookedDish: true },
  kepiting_padang: { id: 'kepiting_padang', name: 'Kepiting Saus Padang', icon: '🦀', edible: true, hungerRestore: 74, isCookedDish: true },
  sup_jamur: { id: 'sup_jamur', name: 'Sup Jamur Hangat', icon: '🍲', edible: true, hungerRestore: 56, isCookedDish: true },
  teh_madu: { id: 'teh_madu', name: 'Teh Madu Herbal', icon: '🍵', edible: true, hungerRestore: 44, isCookedDish: true },
  plush_bebek: { id: 'plush_bebek', name: 'Boneka Bebek Langka', icon: '🦆' },
  plush_dino: { id: 'plush_dino', name: 'Boneka Dino Langka', icon: '🦖' },
  plush_panda: { id: 'plush_panda', name: 'Boneka Panda Langka', icon: '🐼' },
  plush_alien: { id: 'plush_alien', name: 'Boneka Alien Langka', icon: '👽' },
  plush_lampion: { id: 'plush_lampion', name: 'Boneka Lampion Pasar', icon: '🏮' },
  plush_kucing_emas: { id: 'plush_kucing_emas', name: 'Kucing Hoki Emas', icon: '🐱' },
  sate_ayam: { id: 'sate_ayam', name: 'Sate Ayam', icon: '🍢', edible: true, hungerRestore: 54, isCookedDish: true },
  martabak_manis: { id: 'martabak_manis', name: 'Martabak Manis', icon: '🥞', edible: true, hungerRestore: 64, isCookedDish: true },
  jagung_keju: { id: 'jagung_keju', name: 'Jagung Bakar Keju', icon: '🌽', edible: true, hungerRestore: 42, isCookedDish: true },
  kembang_api: { id: 'kembang_api', name: 'Kembang Api', icon: '🎆' },
  lentera_terbang: { id: 'lentera_terbang', name: 'Lentera Terbang', icon: '🏮' },
  ikan_kristal: { id: 'ikan_kristal', name: 'Ikan Kristal', icon: '💎', isRawFish: true, hungerRestore: 14 },
  axolotl_cahaya: { id: 'axolotl_cahaya', name: 'Axolotl Bercahaya', icon: '🦎', isRawFish: true, hungerRestore: 14 },
  mutiara_gua: { id: 'mutiara_gua', name: 'Mutiara Gua', icon: '🐚' },
  major_ilkom_1: { id: 'major_ilkom_1', name: 'Flashdisk Debug', icon: '💾' },
  major_ilkom_2: { id: 'major_ilkom_2', name: 'Cartridge Retro', icon: '🕹️' },
  major_ilkom_3: { id: 'major_ilkom_3', name: 'Boba Lavender', icon: '🧋', edible: true, hungerRestore: 22 },
  major_kedokteran: { id: 'major_kedokteran', name: 'Vitamin Imun', icon: '💊' },
  major_biologi: { id: 'major_biologi', name: 'Bibit Klorofil', icon: '🌿' },
  major_farmasi: { id: 'major_farmasi', name: 'Ramuan Fokus', icon: '🧪' },
  major_geografi: { id: 'major_geografi', name: 'Kompas Dunia', icon: '🧭' },
  major_bahasa_inggris: { id: 'major_bahasa_inggris', name: 'Kopi Podcast', icon: '☕', edible: true, hungerRestore: 20 },
};

export interface ServerRecipeRule {
  id: RecipeId;
  name: string;
  icon: string;
  hungerRestore: number;
  minLevel?: number;
  requiresAnyFish?: boolean;
  ingredients: Partial<Record<IngredientId, number>>;
}

export const SERVER_RECIPES: Record<RecipeId, ServerRecipeRule> = {
  mie_telur: {
    id: 'mie_telur',
    name: 'Mie Telur Hangat',
    icon: '🍜',
    hungerRestore: 42,
    ingredients: { mie: 1, telur: 1 },
  },
  nasi_goreng: {
    id: 'nasi_goreng',
    name: 'Nasi Goreng Pedas',
    icon: '🍛',
    hungerRestore: 58,
    ingredients: { beras: 1, telur: 1, cabai: 1 },
  },
  ikan_bakar: {
    id: 'ikan_bakar',
    name: 'Ikan Bakar Kecap',
    icon: '🐟',
    hungerRestore: 56,
    requiresAnyFish: true,
    ingredients: { cabai: 1 },
  },
  sup_ikan: {
    id: 'sup_ikan',
    name: 'Sup Ikan Tomat',
    icon: '🍲',
    hungerRestore: 65,
    requiresAnyFish: true,
    ingredients: { tomat: 1, bayam: 1 },
  },
  udang_mentega: {
    id: 'udang_mentega',
    name: 'Udang Goreng Mentega',
    icon: '🍤',
    hungerRestore: 52,
    ingredients: { udang: 1, jagung: 1 },
  },
  smoothie_stroberi: {
    id: 'smoothie_stroberi',
    name: 'Smoothie Stroberi',
    icon: '🍓',
    hungerRestore: 38,
    ingredients: { stroberi: 1, susu: 1 },
  },
  jagung_bakar: {
    id: 'jagung_bakar',
    name: 'Jagung Bakar Mentega',
    icon: '🌽',
    hungerRestore: 36,
    ingredients: { jagung: 1 },
  },
  steak_panggang: {
    id: 'steak_panggang',
    name: 'Steak Panggang',
    icon: '🥩',
    hungerRestore: 76,
    ingredients: { daging_sapi: 1, cabai: 1 },
  },
  ramen_spesial: {
    id: 'ramen_spesial',
    name: 'Ramen Spesial',
    icon: '🍜',
    hungerRestore: 72,
    minLevel: 5,
    ingredients: { mie: 1, bumbu_ramen: 1, telur: 1 },
  },
  kue_ulang_tahun: {
    id: 'kue_ulang_tahun',
    name: 'Kue Ulang Tahun',
    icon: '🎂',
    hungerRestore: 68,
    minLevel: 5,
    ingredients: { tepung_kue: 1, susu: 1, stroberi: 1 },
  },
  cumi_bakar: {
    id: 'cumi_bakar',
    name: 'Cumi Bakar',
    icon: '🦑',
    hungerRestore: 62,
    ingredients: { cumi_cumi: 1, cabai: 1 },
  },
  kepiting_padang: {
    id: 'kepiting_padang',
    name: 'Kepiting Saus Padang',
    icon: '🦀',
    hungerRestore: 74,
    ingredients: { kepiting_merah: 1, tomat: 1, cabai: 1 },
  },
  sup_jamur: {
    id: 'sup_jamur',
    name: 'Sup Jamur Hangat',
    icon: '🍲',
    hungerRestore: 56,
    ingredients: { jamur_hutan: 1, susu: 1 },
  },
  teh_madu: {
    id: 'teh_madu',
    name: 'Teh Madu Herbal',
    icon: '🍵',
    hungerRestore: 44,
    ingredients: { madu_liar: 1, daun_herbal: 1 },
  },
};

const PLAYABLE_ZONES = new Set<WorldZoneId>([
  'apartment',
  'rooftop',
  'street',
  'beach',
  'forest',
  'night_market',
  'crystal_cave',
]);
const WHITEBOARD_W = 64;
const WHITEBOARD_H = 40;
const WHITEBOARD_LEN = WHITEBOARD_W * WHITEBOARD_H;
const VALID_WB_CODES = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'a']);
const VALID_MADING_COLORS = new Set<MadingColor>(['yellow', 'pink', 'blue', 'green', 'lavender']);
const DEFAULT_WHEEL_OPTIONS = [
  'Valorant',
  'Mobile Legends',
  'Minecraft',
  'Among Us',
  'Truth or Dare',
  'Nonton Film',
];
const BBQ_SOURCE_TO_RECIPE: Record<'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung', RecipeId> = {
  ikan_nila: 'ikan_bakar',
  ikan_mas: 'ikan_bakar',
  udang: 'udang_mentega',
  jagung: 'jagung_bakar',
};

function createEmptyWhiteboard(): string {
  return '0'.repeat(WHITEBOARD_LEN);
}

function createInitialSocialState(): SocialWorldState {
  return {
    pomodoro: {
      running: false,
      durationSec: 25 * 60,
      remainingSec: 25 * 60,
      startedAt: null,
    },
    whiteboardGrid: createEmptyWhiteboard(),
    mading: [],
    wheel: {
      options: [...DEFAULT_WHEEL_OPTIONS],
      spinning: false,
      spinStartedAt: 0,
      targetAngleDeg: 0,
      lastWinner: null,
    },
    framedPhoto: null,
  };
}

function cloneSocialState(s: SocialWorldState): SocialWorldState {
  return {
    pomodoro: { ...s.pomodoro },
    whiteboardGrid: s.whiteboardGrid,
    mading: s.mading.map((n) => ({ ...n })),
    wheel: {
      ...s.wheel,
      options: [...s.wheel.options],
    },
    framedPhoto: s.framedPhoto ? { ...s.framedPhoto } : null,
  };
}

interface PendingRpsChallenge {
  challengeId: string;
  roomId: string;
  fromPlayerId: string;
  fromNickname: string;
  toPlayerId: string;
  toNickname: string;
  expiresAt: number;
}

interface ActiveRpsMatch {
  matchId: string;
  roomId: string;
  playerAId: string;
  playerANickname: string;
  playerBId: string;
  playerBNickname: string;
  picks: Partial<Record<string, RpsChoice>>;
  endsAt: number;
  resolved: boolean;
}

export const SLOT_DISPLAY_NAMES: Record<SlotId, string> = {
  ilkom_1: 'Ilkom 1',
  ilkom_2: 'Ilkom 2',
  ilkom_3: 'Ilkom 3',
  kedokteran: 'Kedokteran',
  biologi: 'Biologi',
  farmasi: 'Farmasi',
  geografi: 'Geografi',
  bahasa_inggris: 'Bahasa Inggris',
};

// Titik spawn & bangun kasur pada denah simetris 48x48
export const SLOT_SPAWN_SPOTS: Record<SlotId, { x: number; y: number; dir: Direction }> = {
  ilkom_1: { x: 14.0, y: 8.4, dir: 'down_right' },
  ilkom_2: { x: 20.0, y: 8.4, dir: 'down_right' },
  ilkom_3: { x: 26.0, y: 8.4, dir: 'down_left' },
  kedokteran: { x: 32.0, y: 8.4, dir: 'down_left' },
  biologi: { x: 8.8, y: 12.5, dir: 'down_right' },
  farmasi: { x: 8.8, y: 17.5, dir: 'down_right' },
  geografi: { x: 37.2, y: 12.5, dir: 'down_left' },
  bahasa_inggris: { x: 36.9, y: 18.2, dir: 'down_left' },
};

const BED_WAKE_SPOTS: Record<SlotId, { x: number; y: number }> = {
  ilkom_1: { x: 14.3, y: 7.5 },
  ilkom_2: { x: 20.3, y: 7.5 },
  ilkom_3: { x: 26.3, y: 7.5 },
  kedokteran: { x: 32.3, y: 7.5 },
  biologi: { x: 8.6, y: 13.5 },
  farmasi: { x: 8.6, y: 18.5 },
  geografi: { x: 37.3, y: 13.5 },
  bahasa_inggris: { x: 37.1, y: 18.5 },
};

const DEFAULT_AVATAR: AvatarConfig = {
  slot: 'ilkom_1',
  hairStyle: 'short_neat',
  outfitStyle: 'hoodie',
  hairColor: '#242029',
  shirtColor: '#3b82f6',
  skinColor: '#f5cfa0',
  accessory: 'headphones',
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function roundCoord(v: number): number {
  return Math.round(v * 100) / 100;
}

export function isValidSlot(val: unknown): val is SlotId {
  return typeof val === 'string' && VALID_SLOTS.has(val as SlotId);
}

export function isValidItemId(val: unknown): val is ItemId {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(SERVER_ITEMS, val);
}

export function sanitizeAvatar(input?: Partial<AvatarConfig>): AvatarConfig {
  return {
    slot: input?.slot && VALID_SLOTS.has(input.slot) ? input.slot : DEFAULT_AVATAR.slot,
    hairStyle:
      input?.hairStyle && VALID_HAIR_STYLES.has(input.hairStyle)
        ? input.hairStyle
        : DEFAULT_AVATAR.hairStyle,
    outfitStyle:
      input?.outfitStyle && VALID_OUTFIT_STYLES.has(input.outfitStyle)
        ? input.outfitStyle
        : DEFAULT_AVATAR.outfitStyle,
    hairColor:
      input?.hairColor && HEX_COLOR_RE.test(input.hairColor)
        ? input.hairColor
        : DEFAULT_AVATAR.hairColor,
    shirtColor:
      input?.shirtColor && HEX_COLOR_RE.test(input.shirtColor)
        ? input.shirtColor
        : DEFAULT_AVATAR.shirtColor,
    skinColor:
      input?.skinColor && HEX_COLOR_RE.test(input.skinColor)
        ? input.skinColor
        : DEFAULT_AVATAR.skinColor,
    accessory:
      input?.accessory && VALID_ACCESSORIES.has(input.accessory)
        ? input.accessory
        : DEFAULT_AVATAR.accessory,
  };
}

export function sanitizeRoomId(raw: string): string {
  const cleaned = (raw || 'room-1').trim().slice(0, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'room-1';
}

export function sanitizeNickname(raw: string): string {
  const cleaned = (raw || 'Penghuni').trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned || 'Penghuni';
}

export const VALID_SOCIAL_KINDS = new Set<SocialActionKind>([
  'highfive',
  'poke',
  'headpat',
  'pillow',
  'splash',
  'gift',
]);

// Titik jalan kucing & ayam pada denah simetris 48x48
const CAT_WANDER_SPOTS: Array<{ x: number; y: number }> = [
  { x: 19.5, y: 17.6 },
  { x: 23.0, y: 17.8 },
  { x: 26.5, y: 18.0 },
  { x: 15.2, y: 15.2 },
  { x: 30.8, y: 16.5 },
  { x: 21.5, y: 11.8 },
  { x: 28.5, y: 11.8 },
  { x: 23.4, y: 23.0 }, // Dapur & Ruang Makan
  { x: 29.0, y: 27.4 }, // Teras
  { x: 33.5, y: 27.4 }, // Teras kanan
  { x: 38.2, y: 32.8 }, // Taman Api Unggun
  { x: 14.0, y: 8.4 },
  { x: 20.0, y: 8.4 },
  { x: 26.0, y: 8.4 },
  { x: 32.0, y: 8.4 },
  { x: 8.8, y: 12.5 },
  { x: 8.8, y: 17.5 },
  { x: 37.2, y: 12.5 },
  { x: 36.9, y: 18.2 },
];

const CAT_SIT_SPOTS: Array<{ x: number; y: number }> = [
  { x: 38.5, y: 34.4 }, // Dekat api unggun taman kanan
  { x: 41.4, y: 36.6 }, // Dekat api unggun taman kanan
  { x: 22.0, y: 17.2 }, // Karpet ruang tengah
  { x: 31.2, y: 27.2 }, // Teras dek kayu
  { x: 14.5, y: 14.9 }, // Dekat radio ruang tengah
];

const CAT_SLEEP_SPOTS: Array<{ x: number; y: number; bedId: SlotId | null }> = [
  { x: 19.4, y: 14.1, bedId: null },
  { x: 23.2, y: 14.1, bedId: null },
  { x: 15.9, y: 6.8, bedId: 'ilkom_1' },
  { x: 21.9, y: 6.8, bedId: 'ilkom_2' },
  { x: 27.9, y: 6.8, bedId: 'ilkom_3' },
  { x: 33.9, y: 6.8, bedId: 'kedokteran' },
  { x: 6.6, y: 13.95, bedId: 'biologi' },
  { x: 6.6, y: 18.95, bedId: 'farmasi' },
  { x: 39.45, y: 13.95, bedId: 'geografi' },
  { x: 39.45, y: 18.95, bedId: 'bahasa_inggris' },
];

const CHICKEN_ROAM_SPOTS: Array<{ x: number; y: number }> = [
  { x: 17.4, y: 30.2 },
  { x: 18.0, y: 31.4 },
  { x: 18.8, y: 29.4 },
  { x: 20.0, y: 28.8 },
  { x: 21.2, y: 29.8 },
  { x: 22.2, y: 30.6 },
  { x: 22.9, y: 31.5 },
  { x: 18.6, y: 29.9 },
];

const CHICKEN_FEED_SPOTS: Array<{ x: number; y: number }> = [
  { x: 19.3, y: 30.2 },
  { x: 20.2, y: 30.2 },
  { x: 21.1, y: 31.1 },
];

interface CatRuntime extends CatState {
  holdTicks: number;
}

function createInitialEconomyState(): EconomyWorldState {
  return {
    coins: {},
    ownedDecor: {},
    roomDecor: {},
    aquariums: {},
  };
}

function cloneEconomyState(e: EconomyWorldState): EconomyWorldState {
  const ownedDecor: Partial<Record<SlotId, DecorItemId[]>> = {};
  for (const [k, v] of Object.entries(e.ownedDecor) as Array<[SlotId, DecorItemId[] | undefined]>) {
    if (Array.isArray(v)) ownedDecor[k] = [...v];
  }
  const roomDecor: Partial<Record<SlotId, RoomDecorSlots>> = {};
  for (const [k, v] of Object.entries(e.roomDecor) as Array<[SlotId, RoomDecorSlots | undefined]>) {
    if (v && typeof v === 'object') roomDecor[k] = { ...v };
  }
  const aquariums: Partial<Record<SlotId, AquariumFishEntry[]>> = {};
  for (const [k, v] of Object.entries(e.aquariums) as Array<[SlotId, AquariumFishEntry[] | undefined]>) {
    if (Array.isArray(v)) aquariums[k] = v.map((f) => ({ ...f }));
  }
  return {
    coins: { ...e.coins },
    ownedDecor,
    roomDecor,
    aquariums,
  };
}

function createInitialForageSpots(): ForageSpotState[] {
  return FOREST_FORAGE_ANCHORS.map((a, idx) => ({
    id: a.id,
    itemId: FORAGE_ITEMS[(idx + Math.floor(Math.random() * FORAGE_ITEMS.length)) % FORAGE_ITEMS.length],
    gx: a.gx,
    gy: a.gy,
    picked: false,
    respawnAt: 0,
  }));
}

function createInitialNatureState(): NatureWorldState {
  return {
    forageSpots: createInitialForageSpots(),
    boat: {
      gx: 20.6,
      gy: 20.6,
      direction: 'down_left',
      seats: [null, null, null, null],
    },
  };
}

function cloneNatureState(n: NatureWorldState): NatureWorldState {
  return {
    forageSpots: n.forageSpots.map((f) => ({ ...f })),
    boat: {
      gx: n.boat.gx,
      gy: n.boat.gy,
      direction: n.boat.direction,
      seats: [...n.boat.seats],
    },
  };
}

function createInitialSpecialState(): SpecialZonesState {
  return {
    crystalCaveDiscovered: false,
    adminForceNightMarketOpen: false,
  };
}

function cloneSpecialState(s: SpecialZonesState): SpecialZonesState {
  return { ...s };
}

function isNightMarketScheduleOpen(gameMinutes: number, adminForceOpen: boolean): boolean {
  if (adminForceOpen) return true;
  const m = ((Math.floor(gameMinutes) % 1440) + 1440) % 1440;
  return m >= 19 * 60 || m < 3 * 60;
}

interface GarticRuntime extends GarticState {
  secretWord: string;
  drawerCursor: number;
}

interface WordChainRuntime extends WordChainState {
  usedWords: Set<string>;
}

interface RoomWorldRuntime {
  coLiving: CoLivingState;
  social: SocialWorldState;
  economy: EconomyWorldState;
  nature: NatureWorldState;
  special: SpecialZonesState;
  hideSeek: HideSeekState | null;
  gartic: GarticRuntime | null;
  wordChain: WordChainRuntime | null;
  activeRaces: Partial<Record<RaceTrackId, ActiveRaceState>>;
  raceLeaderboards: Record<RaceTrackId, RaceLeaderboardEntry[]>;
  wordChainRecords: WordChainRecordEntry[];
  whiteboardHistory: string[];
  lastStapleRestockAt: number;
  gameDay: number;
  gameMinutes: number; // 0..1439
  weather: WeatherMode;
  cats: CatRuntime[];
  inventories: Partial<Record<SlotId, InventoryItem[]>>;
  progress: Partial<Record<SlotId, SlotProgressState>>;
  userProfiles: Record<string, PersistedUserProfile>;
  slotVitals: Partial<Record<SlotId, SlotVitalsState>>;
  sleepCountdownEndsAt: number | null;
}

function cloneMinigames(w: RoomWorldRuntime): MinigameWorldState {
  const garticPub: GarticState | null = w.gartic
    ? {
        active: w.gartic.active,
        roundId: w.gartic.roundId,
        drawerId: w.gartic.drawerId,
        drawerNickname: w.gartic.drawerNickname,
        maskedWord: w.gartic.maskedWord,
        wordLength: w.gartic.wordLength,
        category: w.gartic.category,
        endsAt: w.gartic.endsAt,
        guessedPlayerIds: [...w.gartic.guessedPlayerIds],
        lastRevealedWord: w.gartic.lastRevealedWord,
        feed: w.gartic.feed.map((f) => ({ ...f })),
      }
    : null;
  const wordChainPub: WordChainState | null = w.wordChain
    ? {
        active: w.wordChain.active,
        roundId: w.wordChain.roundId,
        mode: w.wordChain.mode,
        isSolo: w.wordChain.isSolo,
        startedByPlayerId: w.wordChain.startedByPlayerId,
        startedByNickname: w.wordChain.startedByNickname,
        players: w.wordChain.players.map((p) => ({ ...p })),
        currentTurnIndex: w.wordChain.currentTurnIndex,
        currentWord: w.wordChain.currentWord,
        currentPrompt: w.wordChain.currentPrompt,
        turnDurationMs: w.wordChain.turnDurationMs,
        turnEndsAt: w.wordChain.turnEndsAt,
        totalChain: w.wordChain.totalChain,
        history: w.wordChain.history.map((h) => ({ ...h })),
        lastEvent: w.wordChain.lastEvent ? { ...w.wordChain.lastEvent } : undefined,
        winnerNickname: w.wordChain.winnerNickname ?? null,
      }
    : null;
  const activeRaces: Partial<Record<RaceTrackId, ActiveRaceState>> = {};
  for (const tk of ['street', 'beach'] as RaceTrackId[]) {
    const r = w.activeRaces[tk];
    if (r) {
      activeRaces[tk] = {
        ...r,
        participantIds: [...r.participantIds],
        finished: r.finished.map((f) => ({ ...f })),
      };
    }
  }
  return {
    hideSeek: w.hideSeek
      ? {
          ...w.hideSeek,
          hiderIds: [...w.hideSeek.hiderIds],
          foundIds: [...w.hideSeek.foundIds],
        }
      : null,
    gartic: garticPub,
    wordChain: wordChainPub,
    activeRaces,
    raceLeaderboards: {
      street: w.raceLeaderboards.street.map((e) => ({ ...e })),
      beach: w.raceLeaderboards.beach.map((e) => ({ ...e })),
    },
    wordChainRecords: w.wordChainRecords.map((e) => ({ ...e })),
  };
}

function createInitialCats(): CatRuntime[] {
  return [
    {
      id: 'mochi',
      name: 'Mochi',
      colorTheme: 'orange_white',
      x: 22.0,
      y: 17.2,
      targetX: 22.0,
      targetY: 17.2,
      direction: 'down_right',
      state: 'sit',
      sleepBedId: null,
      holdTicks: 1,
    },
    {
      id: 'oreo',
      name: 'Oreo',
      colorTheme: 'black_white',
      x: 38.5,
      y: 34.4,
      targetX: 38.5,
      targetY: 34.4,
      direction: 'down_left',
      state: 'sit',
      sleepBedId: null,
      holdTicks: 1,
    },
  ];
}

function createEmptyDiningTable(): DiningTableSlot[] {
  return Array.from({ length: 8 }, (_, slotIndex) => ({
    slotIndex,
    dishId: null,
    cookedBy: '',
    portionsLeft: 0,
    placedAt: 0,
  }));
}

function createInitialCoLiving(): CoLivingState {
  const now = Date.now();
  return {
    garden: Array.from({ length: 8 }, (_, id) => ({
      id,
      crop: null,
      plantedAt: 0,
      growDurationMs: 0,
      watered: false,
    })),
    coop: {
      eggsInNest: 2,
      nextEggAt: now + 68_000,
      fedBoostUntil: 0,
      chickens: [
        {
          id: 'putih',
          colorTheme: 'white',
          x: 18.2,
          y: 30.0,
          targetX: 18.2,
          targetY: 30.0,
          direction: 'down_right',
          state: 'idle',
        },
        {
          id: 'coklat',
          colorTheme: 'brown',
          x: 20.8,
          y: 29.6,
          targetX: 20.8,
          targetY: 29.6,
          direction: 'down_left',
          state: 'peck',
        },
        {
          id: 'krem',
          colorTheme: 'cream',
          x: 22.3,
          y: 31.0,
          targetX: 22.3,
          targetY: 31.0,
          direction: 'up_left',
          state: 'idle',
        },
      ],
    },
    fridge: {
      ingredients: {
        mie: 4,
        beras: 4,
        susu: 4,
        telur: 4,
        tomat: 2,
        bayam: 2,
        jagung: 2,
        stroberi: 2,
        cabai: 2,
        ikan_nila: 1,
        ikan_mas: 1,
        udang: 1,
        ikan_tuna: 0,
        cumi_cumi: 0,
        kepiting_merah: 0,
        kerang_mutiara: 0,
        jamur_hutan: 0,
        madu_liar: 0,
        daun_herbal: 0,
        buah_beri: 0,
        bumbu_ramen: 0,
        daging_sapi: 0,
        tepung_kue: 0,
        es_krim: 0,
      },
      cookedDishes: [],
    },
    diningTable: createEmptyDiningTable(),
    fishingRecords: [],
  };
}

function cloneCoLiving(co: CoLivingState): CoLivingState {
  return {
    garden: co.garden.map((p) => ({ ...p })),
    coop: {
      eggsInNest: co.coop.eggsInNest,
      nextEggAt: co.coop.nextEggAt,
      fedBoostUntil: co.coop.fedBoostUntil,
      chickens: co.coop.chickens.map((c) => ({ ...c })),
    },
    fridge: {
      ingredients: { ...co.fridge.ingredients },
      cookedDishes: co.fridge.cookedDishes.map((d) => ({ ...d })),
    },
    diningTable: co.diningTable.map((s) => ({ ...s })),
    fishingRecords: co.fishingRecords.map((r) => ({ ...r })),
  };
}

function directionFromDelta(dx: number, dy: number, prev: Direction): Direction {
  if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return prev;
  const isoDx = dx - dy;
  const isoDy = dx + dy;
  if (isoDy >= 0) return isoDx >= 0 ? 'down_right' : 'down_left';
  return isoDx >= 0 ? 'up_right' : 'up_left';
}

export interface ExpAwardResult {
  playerId: string;
  nickname: string;
  amount: number;
  level: number;
  exp: number;
  expNeeded: number;
  leveledUp: boolean;
}

export type ReclaimedSlotEvent =
  | {
      kind: 'moved';
      player: PlayerState;
      inventory: InventoryItem[];
      notice: string;
    }
  | {
      kind: 'kicked';
      playerId: string;
      nickname: string;
      notice: string;
    };

export type JoinRoomResult =
  | {
      ok: true;
      player: PlayerState;
      players: PlayerState[];
      occupiedSlots: OccupiedSlotsMap;
      inventory: InventoryItem[];
      clock: GameClockState;
      sleepVote: SleepVoteState;
      isOwnerAdmin: boolean;
      joinNotice?: string;
      replacedSocketIds: string[];
      reclaimed?: ReclaimedSlotEvent;
    }
  | {
      ok: false;
      code: 'SLOT_TAKEN' | 'ROOM_FULL';
      message: string;
      occupiedSlots: OccupiedSlotsMap;
    };

export type AvatarUpdateResult =
  | {
      ok: true;
      player: PlayerState;
      slotChanged: boolean;
      occupiedSlots: OccupiedSlotsMap;
      inventory: InventoryItem[];
      reclaimed?: ReclaimedSlotEvent;
    }
  | {
      ok: false;
      slot: SlotId;
      ownerNickname: string;
      message: string;
      occupiedSlots: OccupiedSlotsMap;
    };

export class RoomManager {
  private rooms = new Map<string, Map<string, PlayerState>>();
  private roomSlots = new Map<string, Map<SlotId, string>>();
  private worlds = new Map<string, RoomWorldRuntime>();
  private socketToRoom = new Map<string, string>();
  private giveExpCooldown = new Map<string, number>();
  private interactExpCooldown = new Map<string, number>();
  private telescopeExpCooldown = new Map<string, number>();
  private rpsChallenges = new Map<string, PendingRpsChallenge>();
  private rpsMatches = new Map<string, ActiveRpsMatch>();
  private clawSessions = new Map<string, { playerId: string; roomId: string; expiresAt: number }>();
  private ringTossSessions = new Map<string, { playerId: string; roomId: string; expiresAt: number }>();
  private fireflyCooldown = new Map<string, number>();

  constructor() {
    const loaded = loadPersistedWorldState();
    for (const [roomId, saved] of Object.entries(loaded)) {
      const base = createInitialCoLiving();
      const baseSocial = createInitialSocialState();
      const savedSocial = saved.social;
      const mergedSocial: SocialWorldState = {
        pomodoro: savedSocial?.pomodoro
          ? {
              running: false,
              durationSec: savedSocial.pomodoro.durationSec || 1500,
              remainingSec: savedSocial.pomodoro.remainingSec ?? savedSocial.pomodoro.durationSec ?? 1500,
              startedAt: null,
              startedBy: savedSocial.pomodoro.startedBy,
            }
          : baseSocial.pomodoro,
        whiteboardGrid:
          typeof savedSocial?.whiteboardGrid === 'string' &&
          savedSocial.whiteboardGrid.length === WHITEBOARD_LEN
            ? savedSocial.whiteboardGrid
            : baseSocial.whiteboardGrid,
        mading: Array.isArray(savedSocial?.mading) ? savedSocial.mading.slice(0, 16) : [],
        wheel:
          savedSocial?.wheel && Array.isArray(savedSocial.wheel.options) && savedSocial.wheel.options.length >= 2
            ? {
                options: savedSocial.wheel.options.slice(0, 12),
                spinning: false,
                spinStartedAt: 0,
                targetAngleDeg: savedSocial.wheel.targetAngleDeg ?? 0,
                lastWinner: savedSocial.wheel.lastWinner ?? null,
                spunBy: savedSocial.wheel.spunBy,
              }
            : baseSocial.wheel,
        framedPhoto: savedSocial?.framedPhoto?.dataUrl ? savedSocial.framedPhoto : null,
      };
      const mergedCo: CoLivingState = {
        garden:
          Array.isArray(saved.coLiving?.garden) && saved.coLiving.garden.length === 8
            ? saved.coLiving.garden
            : base.garden,
        coop:
          saved.coLiving?.coop && Array.isArray(saved.coLiving.coop.chickens)
            ? {
                ...base.coop,
                ...saved.coLiving.coop,
                chickens:
                  saved.coLiving.coop.chickens.length === 3
                    ? saved.coLiving.coop.chickens
                    : base.coop.chickens,
              }
            : base.coop,
        fridge: saved.coLiving?.fridge
          ? {
              ingredients: { ...base.fridge.ingredients, ...saved.coLiving.fridge.ingredients },
              cookedDishes: Array.isArray(saved.coLiving.fridge.cookedDishes)
                ? saved.coLiving.fridge.cookedDishes
                : [],
            }
          : base.fridge,
        diningTable:
          Array.isArray(saved.coLiving?.diningTable) && saved.coLiving.diningTable.length === 8
            ? saved.coLiving.diningTable
            : base.diningTable,
        fishingRecords: Array.isArray(saved.coLiving?.fishingRecords)
          ? saved.coLiving.fishingRecords.slice(0, 3)
          : [],
      };
      const savedEcon = saved.economy;
      const mergedEcon: EconomyWorldState = savedEcon
        ? {
            coins: savedEcon.coins && typeof savedEcon.coins === 'object' ? { ...savedEcon.coins } : {},
            ownedDecor: savedEcon.ownedDecor && typeof savedEcon.ownedDecor === 'object' ? { ...savedEcon.ownedDecor } : {},
            roomDecor: savedEcon.roomDecor && typeof savedEcon.roomDecor === 'object' ? { ...savedEcon.roomDecor } : {},
            aquariums: savedEcon.aquariums && typeof savedEcon.aquariums === 'object' ? { ...savedEcon.aquariums } : {},
          }
        : createInitialEconomyState();
      const savedNature = saved.nature;
      const mergedNature: NatureWorldState = savedNature
        ? {
            forageSpots:
              Array.isArray(savedNature.forageSpots) && savedNature.forageSpots.length === 8
                ? savedNature.forageSpots
                : createInitialForageSpots(),
            boat: {
              gx: typeof savedNature.boat?.gx === 'number' ? savedNature.boat.gx : 22.0,
              gy: typeof savedNature.boat?.gy === 'number' ? savedNature.boat.gy : 20.6,
              direction: savedNature.boat?.direction ?? 'down_left',
              seats: [null, null, null, null],
            },
          }
        : createInitialNatureState();
      const savedSpecial = saved.special;
      const mergedSpecial: SpecialZonesState = {
        crystalCaveDiscovered: Boolean(savedSpecial?.crystalCaveDiscovered),
        discoveredBy: typeof savedSpecial?.discoveredBy === 'string' ? savedSpecial.discoveredBy : undefined,
        adminForceNightMarketOpen: Boolean(savedSpecial?.adminForceNightMarketOpen),
      };
      const mergedRaceLb: Record<RaceTrackId, RaceLeaderboardEntry[]> = {
        street: Array.isArray(saved.raceLeaderboards?.street)
          ? saved.raceLeaderboards.street.slice(0, 5)
          : [],
        beach: Array.isArray(saved.raceLeaderboards?.beach)
          ? saved.raceLeaderboards.beach.slice(0, 5)
          : [],
      };
      const mergedWcRecords: WordChainRecordEntry[] = Array.isArray(saved.wordChainRecords)
        ? saved.wordChainRecords.slice(0, 5)
        : [];
      this.worlds.set(roomId, {
        coLiving: mergedCo,
        social: mergedSocial,
        economy: mergedEcon,
        nature: mergedNature,
        special: mergedSpecial,
        hideSeek: null,
        gartic: null,
        wordChain: null,
        activeRaces: {},
        raceLeaderboards: mergedRaceLb,
        wordChainRecords: mergedWcRecords,
        whiteboardHistory: [],
        lastStapleRestockAt: Date.now(),
        gameDay: typeof saved.gameDay === 'number' && saved.gameDay >= 1 ? saved.gameDay : 1,
        gameMinutes:
          typeof saved.gameMinutes === 'number'
            ? ((Math.floor(saved.gameMinutes) % 1440) + 1440) % 1440
            : 540,
        weather: saved.weather === 'rain' ? 'rain' : 'clear',
        cats: createInitialCats(),
        inventories: saved.inventories && typeof saved.inventories === 'object' ? saved.inventories : {},
        progress: saved.progress && typeof saved.progress === 'object' ? saved.progress : {},
        userProfiles:
          saved.userProfiles && typeof saved.userProfiles === 'object' ? saved.userProfiles : {},
        slotVitals:
          saved.slotVitals && typeof saved.slotVitals === 'object' ? saved.slotVitals : {},
        sleepCountdownEndsAt: null,
      });
    }
  }

  private exportSnapshot = (): WorldStateSnapshot => {
    const out: WorldStateSnapshot = {};
    for (const [roomId, w] of this.worlds.entries()) {
      out[roomId] = {
        coLiving: cloneCoLiving(w.coLiving),
        social: cloneSocialState(w.social),
        economy: cloneEconomyState(w.economy),
        nature: cloneNatureState(w.nature),
        special: cloneSpecialState(w.special),
        raceLeaderboards: {
          street: w.raceLeaderboards.street.map((e) => ({ ...e })),
          beach: w.raceLeaderboards.beach.map((e) => ({ ...e })),
        },
        wordChainRecords: w.wordChainRecords.map((e) => ({ ...e })),
        userProfiles: { ...w.userProfiles },
        slotVitals: { ...w.slotVitals },
        gameDay: w.gameDay,
        gameMinutes: w.gameMinutes,
        weather: w.weather,
        inventories: w.inventories,
        progress: w.progress,
      };
    }
    return out;
  };

  private markDirty(): void {
    scheduleWorldStateSave(this.exportSnapshot);
  }

  public flushPersistence(): void {
    flushWorldStateNow(this.exportSnapshot);
  }

  private ensureWorld(roomId: string): RoomWorldRuntime {
    let w = this.worlds.get(roomId);
    if (!w) {
      w = {
        coLiving: createInitialCoLiving(),
        social: createInitialSocialState(),
        economy: createInitialEconomyState(),
        nature: createInitialNatureState(),
        special: createInitialSpecialState(),
        hideSeek: null,
        gartic: null,
        wordChain: null,
        activeRaces: {},
        raceLeaderboards: createInitialRaceLeaderboards(),
        wordChainRecords: [],
        whiteboardHistory: [],
        lastStapleRestockAt: Date.now(),
        gameDay: 1,
        gameMinutes: 540, // 09:00 Pagi
        weather: 'clear',
        cats: createInitialCats(),
        inventories: {},
        progress: {},
        userProfiles: {},
        slotVitals: {},
        sleepCountdownEndsAt: null,
      };
      this.worlds.set(roomId, w);
    }
    return w;
  }

  private ensureSlotVitals(world: RoomWorldRuntime, slotId: SlotId): SlotVitalsState {
    let v = world.slotVitals[slotId];
    if (!v || typeof v.hunger !== 'number' || typeof v.hygiene !== 'number') {
      v = { hunger: 85, hygiene: 85, sparkleTrail: true };
      world.slotVitals[slotId] = v;
    }
    return v;
  }

  private ensureSlotInventory(world: RoomWorldRuntime, slotId: SlotId): InventoryItem[] {
    let inv = world.inventories[slotId];
    if (!Array.isArray(inv)) {
      inv = [];
      world.inventories[slotId] = inv;
    }
    return inv;
  }

  private ensureSlotProgress(world: RoomWorldRuntime, slotId: SlotId): SlotProgressState {
    let pr = world.progress[slotId];
    if (!pr || typeof pr.level !== 'number' || pr.level < 1) {
      pr = { level: 1, exp: 0 };
      world.progress[slotId] = pr;
    }
    return pr;
  }

  private ensureSlotCoins(world: RoomWorldRuntime, slotId: SlotId): number {
    const val = world.economy.coins[slotId];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
      world.economy.coins[slotId] = STARTING_COINS;
      return STARTING_COINS;
    }
    return Math.floor(val);
  }

  private ensureSlotOwnedDecor(world: RoomWorldRuntime, slotId: SlotId): DecorItemId[] {
    let arr = world.economy.ownedDecor[slotId];
    if (!Array.isArray(arr)) {
      arr = [];
      world.economy.ownedDecor[slotId] = arr;
    }
    return arr;
  }

  private ensureSlotRoomDecor(world: RoomWorldRuntime, slotId: SlotId): RoomDecorSlots {
    let map = world.economy.roomDecor[slotId];
    if (!map || typeof map !== 'object') {
      map = {};
      world.economy.roomDecor[slotId] = map;
    }
    return map;
  }

  private ensureSlotAquarium(world: RoomWorldRuntime, slotId: SlotId): AquariumFishEntry[] {
    let arr = world.economy.aquariums[slotId];
    if (!Array.isArray(arr)) {
      arr = [];
      world.economy.aquariums[slotId] = arr;
    }
    return arr;
  }

  getRoomEconomy(roomId: string): EconomyWorldState {
    return cloneEconomyState(this.ensureWorld(roomId).economy);
  }

  getRoomNature(roomId: string): NatureWorldState {
    return cloneNatureState(this.ensureWorld(roomId).nature);
  }

  getRoomSpecial(roomId: string): SpecialZonesState {
    return cloneSpecialState(this.ensureWorld(roomId).special);
  }

  getRoomMinigames(roomId: string): MinigameWorldState {
    return cloneMinigames(this.ensureWorld(roomId));
  }

  private isPlayerRacing(w: RoomWorldRuntime, playerId: string): boolean {
    for (const tk of ['street', 'beach'] as RaceTrackId[]) {
      const r = w.activeRaces[tk];
      if (!r) continue;
      if (r.participantIds.includes(playerId) && !r.finished.some((f) => f.playerId === playerId)) {
        return true;
      }
    }
    return false;
  }

  private removePlayerFromBoat(w: RoomWorldRuntime, playerId: string): boolean {
    let changed = false;
    for (let i = 0; i < w.nature.boat.seats.length; i++) {
      if (w.nature.boat.seats[i] === playerId) {
        w.nature.boat.seats[i] = null;
        changed = true;
      }
    }
    return changed;
  }

  private canAddToInventory(inv: InventoryItem[], itemId: ItemId): boolean {
    if (inv.some((it) => it.itemId === itemId)) return true;
    return inv.length < MAX_INVENTORY_SLOTS;
  }

  private addToInventory(inv: InventoryItem[], itemId: ItemId, qty: number): boolean {
    if (qty <= 0) return true;
    const existing = inv.find((it) => it.itemId === itemId);
    if (existing) {
      existing.qty += qty;
      return true;
    }
    if (inv.length >= MAX_INVENTORY_SLOTS) return false;
    inv.push({ itemId, qty });
    return true;
  }

  private removeFromInventory(inv: InventoryItem[], itemId: ItemId, qty: number): boolean {
    const idx = inv.findIndex((it) => it.itemId === itemId);
    if (idx === -1 || inv[idx].qty < qty) return false;
    inv[idx].qty -= qty;
    if (inv[idx].qty <= 0) inv.splice(idx, 1);
    return true;
  }

  public getPlayerInventory(socketId: string): InventoryItem[] {
    const player = this.getPlayer(socketId);
    if (!player) return [];
    const w = this.ensureWorld(player.roomId);
    return this.ensureSlotInventory(w, player.avatar.slot).map((it) => ({ ...it }));
  }

  private awardExp(roomId: string, player: PlayerState, amount: number): ExpAwardResult {
    const w = this.ensureWorld(roomId);
    const pr = this.ensureSlotProgress(w, player.avatar.slot);
    pr.exp += amount;
    let leveledUp = false;
    while (pr.exp >= pr.level * 100) {
      pr.exp -= pr.level * 100;
      pr.level += 1;
      leveledUp = true;
    }
    player.level = pr.level;
    player.exp = pr.exp;
    this.markDirty();
    return {
      playerId: player.id,
      nickname: player.nickname,
      amount,
      level: pr.level,
      exp: pr.exp,
      expNeeded: pr.level * 100,
      leveledUp,
    };
  }

  getRoomClock(roomId: string): GameClockState {
    const w = this.ensureWorld(roomId);
    return {
      gameDay: w.gameDay,
      gameMinutes: w.gameMinutes,
      syncedAt: Date.now(),
    };
  }

  setRoomTimeAdmin(socketId: string, gameMinutes: number): { roomId: string; clock: GameClockState } | null {
    const p = this.getPlayer(socketId);
    if (!p) return null;
    const w = this.ensureWorld(p.roomId);
    w.gameMinutes = ((Math.floor(gameMinutes) % 1440) + 1440) % 1440;
    w.sleepCountdownEndsAt = null;
    this.markDirty();
    return { roomId: p.roomId, clock: this.getRoomClock(p.roomId) };
  }

  getSleepVoteState(roomId: string): SleepVoteState {
    const room = this.rooms.get(roomId);
    const w = this.ensureWorld(roomId);
    const totalOnline = room ? room.size : 0;
    let sleepingCount = 0;
    if (room) {
      for (const p of room.values()) {
        if (p.state === 'sleep') sleepingCount++;
      }
    }
    const canSleepSkip = w.gameMinutes >= 1080 || w.gameMinutes < 360; // 18:00 – 05:59
    return {
      sleepingCount,
      totalOnline,
      countdownEndsAt: canSleepSkip ? w.sleepCountdownEndsAt : null,
      canSleepSkip,
    };
  }

  evaluateSleepCountdown(roomId: string): SleepVoteState {
    const w = this.ensureWorld(roomId);
    const vote = this.getSleepVoteState(roomId);
    if (vote.canSleepSkip && vote.totalOnline >= 1 && vote.sleepingCount === vote.totalOnline) {
      if (w.sleepCountdownEndsAt === null) {
        w.sleepCountdownEndsAt = Date.now() + 5000;
      }
    } else {
      w.sleepCountdownEndsAt = null;
    }
    return this.getSleepVoteState(roomId);
  }

  getRoomWeather(roomId: string): WeatherMode {
    return this.ensureWorld(roomId).weather;
  }

  setRoomWeather(roomId: string, weather: WeatherMode): WeatherMode {
    const w = this.ensureWorld(roomId);
    w.weather = weather === 'rain' ? 'rain' : 'clear';
    this.markDirty();
    return w.weather;
  }

  getRoomCats(roomId: string): CatState[] {
    return this.ensureWorld(roomId).cats.map(({ holdTicks: _h, ...pub }) => ({ ...pub }));
  }

  getRoomCoLiving(roomId: string): CoLivingState {
    return cloneCoLiving(this.ensureWorld(roomId).coLiving);
  }

  getRoomSocial(roomId: string): SocialWorldState {
    const w = this.ensureWorld(roomId);
    // Sinkronkan auto-stop Pomodoro / Spin Wheel jika durasi sudah selesai
    const now = Date.now();
    if (w.social.pomodoro.running && w.social.pomodoro.startedAt) {
      const rem = Math.max(
        0,
        w.social.pomodoro.remainingSec - Math.floor((now - w.social.pomodoro.startedAt) / 1000)
      );
      if (rem === 0) {
        w.social.pomodoro.running = false;
        w.social.pomodoro.remainingSec = 0;
        w.social.pomodoro.startedAt = null;
      }
    }
    if (w.social.wheel.spinning && now - w.social.wheel.spinStartedAt >= 4300) {
      w.social.wheel.spinning = false;
    }
    return cloneSocialState(w.social);
  }

  getPlayersInZone(roomId: string, zoneId: WorldZoneId): PlayerState[] {
    const room = this.rooms.get(roomId);
    if (!room) return [];
    const list: PlayerState[] = [];
    for (const p of room.values()) {
      if (p.zoneId === zoneId) list.push(p);
    }
    return list;
  }

  // =========================================================================
  // MULTI-ZONA DUNIA, ROOFTOP (POMODORO, TELESCOPE, BBQ), & SOSIAL LOUNGE
  // =========================================================================
  travelZone(
    socketId: string,
    targetZoneId: WorldZoneId,
    targetPlayerId?: string
  ): {
    roomId: string;
    player: PlayerState;
    fromZoneId: WorldZoneId;
    sleepChanged: boolean;
    sleepVote: SleepVoteState;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    let destZone: WorldZoneId = targetZoneId;
    let destX = 23.0;
    let destY = 12.15;
    let destDir: Direction = 'down_left';

    if (targetPlayerId && targetPlayerId !== player.id) {
      const friend = this.getRoomPlayer(player.roomId, targetPlayerId);
      if (!friend) return null;
      destZone = friend.zoneId;
      if (destZone === 'rooftop') {
        destX = roundCoord(Math.max(2.6, Math.min(23.4, friend.x + 0.75)));
        destY = roundCoord(Math.max(5.8, Math.min(18.8, friend.y + 0.45)));
      } else if (destZone === 'street') {
        destX = roundCoord(Math.max(4.6, Math.min(31.4, friend.x + 0.75)));
        destY = roundCoord(Math.max(5.2, Math.min(24.0, friend.y + 0.45)));
      } else if (destZone === 'beach') {
        destX = roundCoord(Math.max(5.0, Math.min(29.0, friend.x + 0.75)));
        destY = roundCoord(Math.max(5.6, Math.min(18.0, friend.y + 0.45)));
      } else if (destZone === 'forest') {
        destX = roundCoord(Math.max(5.0, Math.min(29.0, friend.x + 0.75)));
        destY = roundCoord(Math.max(5.6, Math.min(23.0, friend.y + 0.45)));
      } else if (destZone === 'night_market') {
        destX = roundCoord(Math.max(5.5, Math.min(26.5, friend.x + 0.75)));
        destY = roundCoord(Math.max(5.8, Math.min(18.6, friend.y + 0.45)));
      } else if (destZone === 'crystal_cave') {
        destX = roundCoord(Math.max(5.0, Math.min(23.2, friend.x + 0.75)));
        destY = roundCoord(Math.max(6.2, Math.min(19.0, friend.y + 0.45)));
      } else {
        destX = roundCoord(Math.max(6.2, Math.min(42.5, friend.x + 0.75)));
        destY = roundCoord(Math.max(6.2, Math.min(41.5, friend.y + 0.45)));
      }
      destDir = 'down_left';
    } else {
      if (!PLAYABLE_ZONES.has(destZone)) return null;
      const wCheck = this.ensureWorld(player.roomId);
      // Saat Petak Umpet area 'apartment' aktif, tidak boleh keluar apartemen! Dan Seeker tidak boleh pindah selama 15 detik pertama!
      if (wCheck.hideSeek?.active) {
        if (wCheck.hideSeek.phase === 'hiding' && wCheck.hideSeek.seekerId === player.id) {
          return null;
        }
        if (wCheck.hideSeek.area === 'apartment' && destZone !== 'apartment') {
          return null;
        }
      }
      if (
        destZone === 'night_market' &&
        !isNightMarketScheduleOpen(wCheck.gameMinutes, wCheck.special.adminForceNightMarketOpen)
      ) {
        return null;
      }
      if (destZone === 'crystal_cave' && !wCheck.special.crystalCaveDiscovered) {
        return null;
      }
      if (destZone === 'rooftop') {
        destX = 13.0;
        destY = 6.35;
        destDir = 'down_left';
      } else if (destZone === 'beach') {
        destX = 17.0;
        destY = 7.0;
        destDir = 'down_left';
      } else if (destZone === 'forest') {
        destX = 17.0;
        destY = 21.4;
        destDir = 'up_left';
      } else if (destZone === 'night_market') {
        destX = 6.8;
        destY = 12.2;
        destDir = 'down_right';
      } else if (destZone === 'crystal_cave') {
        destX = 14.0;
        destY = 17.8;
        destDir = 'up_right';
      } else if (destZone === 'street') {
        if (player.zoneId === 'beach') {
          destX = 28.5;
          destY = 18.15;
          destDir = 'down_left';
        } else if (player.zoneId === 'forest') {
          destX = 7.5;
          destY = 18.15;
          destDir = 'down_right';
        } else if (player.zoneId === 'night_market') {
          destX = 28.6;
          destY = 15.2;
          destDir = 'down_left';
        } else {
          destX = 18.0;
          destY = 6.45;
          destDir = 'down_left';
        }
      } else if (player.zoneId === 'street') {
        // Kembali ke Apartemen tepat di depan Gerbang Selatan
        destX = 24.3;
        destY = 40.4;
        destDir = 'up_left';
      } else {
        // Kembali ke Apartemen (depan lift Lounge jika dari Rooftop, atau Lounge tengah)
        destX = 23.0;
        destY = player.zoneId === 'rooftop' ? 12.15 : 17.8;
        destDir = 'down_left';
      }
    }

    const fromZoneId = player.zoneId;
    const wasSleeping = player.state === 'sleep';
    const w = this.ensureWorld(player.roomId);
    this.removePlayerFromBoat(w, player.id);
    player.zoneId = destZone;
    player.x = destX;
    player.y = destY;
    player.direction = destDir;
    player.state = 'idle';
    player.sleepBedId = null;
    player.seatId = null;
    player.fishingBobber = null;
    player.onScooter = false;
    player.lastUpdated = Date.now();

    const sleepVote = wasSleeping
      ? this.evaluateSleepCountdown(player.roomId)
      : this.getSleepVoteState(player.roomId);

    return {
      roomId: player.roomId,
      player,
      fromZoneId,
      sleepChanged: wasSleeping,
      sleepVote,
    };
  }

  handlePomodoro(
    socketId: string,
    action: 'start' | 'pause' | 'reset',
    minutes?: 15 | 25 | 50
  ): { roomId: string; social: SocialWorldState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const pomo = w.social.pomodoro;
    const now = Date.now();

    const computeLiveRem = () => {
      if (!pomo.running || !pomo.startedAt) return pomo.remainingSec;
      return Math.max(0, pomo.remainingSec - Math.floor((now - pomo.startedAt) / 1000));
    };

    let notice = '';
    if (action === 'start') {
      const validMin = minutes === 15 || minutes === 25 || minutes === 50 ? minutes : null;
      if (validMin) {
        pomo.durationSec = validMin * 60;
        pomo.remainingSec = validMin * 60;
      } else if (computeLiveRem() <= 0) {
        pomo.remainingSec = pomo.durationSec;
      } else {
        pomo.remainingSec = computeLiveRem();
      }
      pomo.running = true;
      pomo.startedAt = now;
      pomo.startedBy = player.nickname;
      notice = `🎬 ${player.nickname} memulai Timer Fokus Rooftop (${Math.round(pomo.durationSec / 60)} menit)!`;
    } else if (action === 'pause') {
      pomo.remainingSec = computeLiveRem();
      pomo.running = false;
      pomo.startedAt = null;
      notice = `⏸️ ${player.nickname} menjeda Timer Fokus Rooftop.`;
    } else if (action === 'reset') {
      const dur = minutes === 15 || minutes === 25 || minutes === 50 ? minutes * 60 : pomo.durationSec;
      pomo.durationSec = dur;
      pomo.remainingSec = dur;
      pomo.running = false;
      pomo.startedAt = null;
      notice = `🔄 ${player.nickname} mereset Timer Fokus ke ${Math.round(dur / 60)} menit.`;
    } else {
      return null;
    }

    this.markDirty();
    return { roomId: player.roomId, social: cloneSocialState(w.social), notice };
  }

  observeTelescope(socketId: string): { roomId: string; expAward: ExpAwardResult | null } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const now = Date.now();
    const last = this.telescopeExpCooldown.get(player.id) ?? 0;
    let expAward: ExpAwardResult | null = null;
    if (now - last >= 30_000) {
      this.telescopeExpCooldown.set(player.id, now);
      expAward = this.awardExp(player.roomId, player, 10);
    }
    return { roomId: player.roomId, expAward };
  }

  grillBbq(
    socketId: string,
    sourceItemId: 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung'
  ):
    | { ok: false; bagFull?: boolean; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        resultItem: ServerItemInfo;
        inventory: InventoryItem[];
        floatText: string;
        notice: string;
        expAward: ExpAwardResult;
      }
    | null {
    const player = this.getPlayer(socketId);
    const resultId = BBQ_SOURCE_TO_RECIPE[sourceItemId];
    if (!player || !resultId) return null;
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const srcEntry = bag.find((it) => it.itemId === sourceItemId && it.qty >= 1);
    if (!srcEntry) {
      return { ok: false, message: 'Kamu tidak punya bahan tersebut di Tas Pribadi!' };
    }

    const simBag = bag.map((it) => ({ ...it }));
    this.removeFromInventory(simBag, sourceItemId, 1);
    if (!this.canAddToInventory(simBag, resultId)) {
      return { ok: false, bagFull: true, message: 'Tas penuh! Kosongkan 1 slot dulu sebelum memanggang BBQ.' };
    }

    this.removeFromInventory(bag, sourceItemId, 1);
    this.addToInventory(bag, resultId, 1);
    if (player.heldItem === sourceItemId && !bag.some((it) => it.itemId === sourceItemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }

    const resultItem = SERVER_ITEMS[resultId];
    const expAward = this.awardExp(player.roomId, player, 20);
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      player,
      resultItem,
      inventory: bag.map((it) => ({ ...it })),
      floatText: `+1 ${resultItem.icon} ${resultItem.name}`,
      notice: `🔥 ${player.nickname} memanggang ${resultItem.icon} ${resultItem.name} di BBQ Rooftop!`,
      expAward,
    };
  }

  applyWhiteboardStroke(
    socketId: string,
    cells: Array<{ x: number; y: number; color: string }>,
    pushHistory = true
  ): { roomId: string; whiteboardGrid: string; byNickname: string } | null {
    const player = this.getPlayer(socketId);
    if (!player || !Array.isArray(cells) || cells.length === 0) return null;
    const w = this.ensureWorld(player.roomId);
    if (w.gartic?.active && w.gartic.drawerId !== player.id) return null;
    const prev =
      w.social.whiteboardGrid.length === WHITEBOARD_LEN
        ? w.social.whiteboardGrid
        : createEmptyWhiteboard();
    const chars = prev.split('');
    let changed = false;

    const maxCells = Math.min(cells.length, 400);
    for (let i = 0; i < maxCells; i++) {
      const c = cells[i];
      if (!c || typeof c.x !== 'number' || typeof c.y !== 'number') continue;
      const x = Math.floor(c.x);
      const y = Math.floor(c.y);
      if (x < 0 || x >= WHITEBOARD_W || y < 0 || y >= WHITEBOARD_H) continue;
      const code = typeof c.color === 'string' && VALID_WB_CODES.has(c.color) ? c.color : '1';
      const idx = y * WHITEBOARD_W + x;
      if (chars[idx] !== code) {
        chars[idx] = code;
        changed = true;
      }
    }
    if (!changed) return null;

    if (pushHistory) {
      w.whiteboardHistory.push(prev);
      if (w.whiteboardHistory.length > 20) w.whiteboardHistory.shift();
    }
    w.social.whiteboardGrid = chars.join('');
    this.markDirty();
    return {
      roomId: player.roomId,
      whiteboardGrid: w.social.whiteboardGrid,
      byNickname: player.nickname,
    };
  }

  undoWhiteboard(socketId: string): { roomId: string; whiteboardGrid: string; byNickname: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (w.gartic?.active && w.gartic.drawerId !== player.id) return null;
    if (w.whiteboardHistory.length === 0) return null;
    w.social.whiteboardGrid = w.whiteboardHistory.pop()!;
    this.markDirty();
    return {
      roomId: player.roomId,
      whiteboardGrid: w.social.whiteboardGrid,
      byNickname: player.nickname,
    };
  }

  clearWhiteboard(socketId: string): { roomId: string; whiteboardGrid: string; byNickname: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (w.gartic?.active && w.gartic.drawerId !== player.id) return null;
    w.whiteboardHistory.push(w.social.whiteboardGrid);
    if (w.whiteboardHistory.length > 20) w.whiteboardHistory.shift();
    w.social.whiteboardGrid = createEmptyWhiteboard();
    this.markDirty();
    return {
      roomId: player.roomId,
      whiteboardGrid: w.social.whiteboardGrid,
      byNickname: player.nickname,
    };
  }

  addMadingNote(
    socketId: string,
    rawText: string,
    color: MadingColor
  ):
    | { ok: false; message: string }
    | { ok: true; roomId: string; social: SocialWorldState; notice: string }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const text = typeof rawText === 'string' ? rawText.trim().replace(/\s+/g, ' ').slice(0, 140) : '';
    if (!text) return null;
    const w = this.ensureWorld(player.roomId);
    if (w.social.mading.length >= 16) {
      return { ok: false, message: 'Papan Mading penuh (maks 16 catatan)! Hapus catatan lama dulu.' };
    }
    const safeColor: MadingColor = VALID_MADING_COLORS.has(color) ? color : 'yellow';
    w.social.mading.unshift({
      id: `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      color: safeColor,
      authorNickname: player.nickname,
      authorSlot: player.avatar.slot,
      gameDay: w.gameDay,
      createdAt: Date.now(),
    });
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      social: cloneSocialState(w.social),
      notice: `📌 ${player.nickname} menempel catatan baru di Papan Mading!`,
    };
  }

  deleteMadingNote(
    socketId: string,
    noteId: string
  ): { ok: false; message: string } | { ok: true; roomId: string; social: SocialWorldState } | null {
    const player = this.getPlayer(socketId);
    if (!player || !noteId) return null;
    const w = this.ensureWorld(player.roomId);
    const idx = w.social.mading.findIndex((n) => n.id === noteId);
    if (idx === -1) return null;
    const note = w.social.mading[idx];
    if (note.authorSlot !== player.avatar.slot && !this.isPlayerAdmin(player)) {
      return { ok: false, message: 'Hanya penulis catatan atau Admin [ILKOM 1] yang dapat menghapus.' };
    }
    w.social.mading.splice(idx, 1);
    this.markDirty();
    return { ok: true, roomId: player.roomId, social: cloneSocialState(w.social) };
  }

  updateWheelOptions(
    socketId: string,
    rawOptions: string[]
  ): { roomId: string; social: SocialWorldState } | null {
    const player = this.getPlayer(socketId);
    if (!player || !Array.isArray(rawOptions)) return null;
    const cleaned = rawOptions
      .map((s) => (typeof s === 'string' ? s.trim().replace(/\s+/g, ' ').slice(0, 28) : ''))
      .filter((s) => s.length > 0)
      .slice(0, 12);
    if (cleaned.length < 2) return null;
    const w = this.ensureWorld(player.roomId);
    w.social.wheel.options = cleaned;
    w.social.wheel.spinning = false;
    this.markDirty();
    return { roomId: player.roomId, social: cloneSocialState(w.social) };
  }

  spinWheel(socketId: string): { roomId: string; social: SocialWorldState; winner: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const wheel = w.social.wheel;
    const now = Date.now();
    if (wheel.spinning && now - wheel.spinStartedAt < 4000) return null;
    const count = wheel.options.length;
    if (count < 2) return null;

    const winnerIdx = Math.floor(Math.random() * count);
    const segDeg = 360 / count;
    // Jarum berada di atas (270 deg). Putar 5 putaran penuh + sudut agar segmen winnerIdx berhenti tepat di bawah jarum!
    const jitter = (Math.random() - 0.5) * segDeg * 0.55;
    const centerOfWinner = winnerIdx * segDeg + segDeg / 2;
    const finalAngle = ((270 - centerOfWinner + jitter) % 360 + 360) % 360;
    const targetAngleDeg = Math.round(5 * 360 + finalAngle);

    wheel.spinning = true;
    wheel.spinStartedAt = now;
    wheel.targetAngleDeg = targetAngleDeg;
    wheel.lastWinner = wheel.options[winnerIdx];
    wheel.spunBy = player.nickname;
    this.markDirty();
    return {
      roomId: player.roomId,
      social: cloneSocialState(w.social),
      winner: wheel.lastWinner,
    };
  }

  setFramedPhoto(
    socketId: string,
    dataUrl: string
  ): { roomId: string; social: SocialWorldState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player || typeof dataUrl !== 'string') return null;
    if (!dataUrl.startsWith('data:image/') || dataUrl.length > 90_000) return null;
    const w = this.ensureWorld(player.roomId);
    w.social.framedPhoto = {
      dataUrl,
      takenBy: player.nickname,
      takenAt: Date.now(),
      gameDay: w.gameDay,
    };
    this.markDirty();
    return {
      roomId: player.roomId,
      social: cloneSocialState(w.social),
      notice: `📸 ${player.nickname} memajang foto baru di Bingkai Ruang Tengah!`,
    };
  }

  // Suit (Batu-Gunting-Kertas) Multiplayer
  createRpsChallenge(socketId: string, targetPlayerId: string): PendingRpsChallenge | null {
    const from = this.getPlayer(socketId);
    if (!from || !targetPlayerId || targetPlayerId === from.id) return null;
    const target = this.getRoomPlayer(from.roomId, targetPlayerId);
    if (!target) return null;

    const now = Date.now();
    // Bersihkan challenge kadaluarsa
    for (const [cid, c] of this.rpsChallenges.entries()) {
      if (c.expiresAt <= now) this.rpsChallenges.delete(cid);
    }

    const challenge: PendingRpsChallenge = {
      challengeId: `rps_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      roomId: from.roomId,
      fromPlayerId: from.id,
      fromNickname: from.nickname,
      toPlayerId: target.id,
      toNickname: target.nickname,
      expiresAt: now + 15_000,
    };
    this.rpsChallenges.set(challenge.challengeId, challenge);
    return challenge;
  }

  respondRpsChallenge(
    socketId: string,
    challengeId: string,
    accept: boolean
  ):
    | { accepted: false; challenge: PendingRpsChallenge }
    | { accepted: true; match: ActiveRpsMatch }
    | null {
    const ch = this.rpsChallenges.get(challengeId);
    if (!ch || ch.toPlayerId !== socketId) return null;
    this.rpsChallenges.delete(challengeId);
    if (ch.expiresAt <= Date.now()) return null;

    if (!accept) {
      return { accepted: false, challenge: ch };
    }

    const now = Date.now();
    const match: ActiveRpsMatch = {
      matchId: `m_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      roomId: ch.roomId,
      playerAId: ch.fromPlayerId,
      playerANickname: ch.fromNickname,
      playerBId: ch.toPlayerId,
      playerBNickname: ch.toNickname,
      picks: {},
      endsAt: now + 3500,
      resolved: false,
    };
    this.rpsMatches.set(match.matchId, match);
    return { accepted: true, match };
  }

  private finalizeRpsMatch(match: ActiveRpsMatch): {
    roomId: string;
    result: {
      matchId: string;
      playerAId: string;
      playerANickname: string;
      choiceA: RpsChoice;
      playerBId: string;
      playerBNickname: string;
      choiceB: RpsChoice;
      winnerId: string | null;
      winnerNickname: string | null;
      timestamp: number;
    };
    expAward: ExpAwardResult | null;
  } {
    match.resolved = true;
    this.rpsMatches.delete(match.matchId);
    const choices: RpsChoice[] = ['rock', 'scissors', 'paper'];
    const choiceA = match.picks[match.playerAId] ?? choices[Math.floor(Math.random() * 3)];
    const choiceB = match.picks[match.playerBId] ?? choices[Math.floor(Math.random() * 3)];

    let winnerId: string | null = null;
    let winnerNickname: string | null = null;
    if (choiceA !== choiceB) {
      const aWins =
        (choiceA === 'rock' && choiceB === 'scissors') ||
        (choiceA === 'scissors' && choiceB === 'paper') ||
        (choiceA === 'paper' && choiceB === 'rock');
      winnerId = aWins ? match.playerAId : match.playerBId;
      winnerNickname = aWins ? match.playerANickname : match.playerBNickname;
    }

    let expAward: ExpAwardResult | null = null;
    if (winnerId) {
      const winnerPlayer = this.getRoomPlayer(match.roomId, winnerId);
      if (winnerPlayer) {
        expAward = this.awardExp(match.roomId, winnerPlayer, 10);
      }
    }

    return {
      roomId: match.roomId,
      result: {
        matchId: match.matchId,
        playerAId: match.playerAId,
        playerANickname: match.playerANickname,
        choiceA,
        playerBId: match.playerBId,
        playerBNickname: match.playerBNickname,
        choiceB,
        winnerId,
        winnerNickname,
        timestamp: Date.now(),
      },
      expAward,
    };
  }

  pickRpsChoice(socketId: string, matchId: string, choice: RpsChoice) {
    const match = this.rpsMatches.get(matchId);
    if (!match || match.resolved) return null;
    if (socketId !== match.playerAId && socketId !== match.playerBId) return null;
    if (choice !== 'rock' && choice !== 'scissors' && choice !== 'paper') return null;

    match.picks[socketId] = choice;
    if (match.picks[match.playerAId] && match.picks[match.playerBId]) {
      return this.finalizeRpsMatch(match);
    }
    return null;
  }

  resolveRpsTimeout(matchId: string) {
    const match = this.rpsMatches.get(matchId);
    if (!match || match.resolved) return null;
    return this.finalizeRpsMatch(match);
  }

  petCat(roomId: string, catId: CatId): CatState | null {
    const w = this.ensureWorld(roomId);
    const cat = w.cats.find((c) => c.id === catId);
    if (!cat) return null;
    cat.x = cat.targetX;
    cat.y = cat.targetY;
    cat.state = 'sit';
    cat.sleepBedId = null;
    cat.lastPetAt = Date.now();
    cat.holdTicks = 2;
    const { holdTicks: _h, ...pub } = cat;
    return { ...pub };
  }

  /** Tick tiap 1 detik nyata: majukan Jam Game (+1 menit game), bersihkan piring kosong > 45 dtk, & cek Sleep Skip 5 detik + Timer Minigames! */
  tickAllRoomClocks(): Array<{
    roomId: string;
    clock: GameClockState;
    sleepVote?: SleepVoteState;
    tableCleaned?: CoLivingState;
    morningSkip?: {
      gameDay: number;
      gameMinutes: number;
      weather: WeatherMode;
      coLiving: CoLivingState;
      wokenPlayers: Array<{ playerId: string; x: number; y: number }>;
      expAwards: ExpAwardResult[];
    };
    evictedNightMarket?: PlayerState[];
    minigamesUpdate?: {
      minigames: MinigameWorldState;
      notice?: string;
      expAwards?: ExpAwardResult[];
      economy?: EconomyWorldState;
    };
  }> {
    const results: Array<{
      roomId: string;
      clock: GameClockState;
      sleepVote?: SleepVoteState;
      tableCleaned?: CoLivingState;
      morningSkip?: {
        gameDay: number;
        gameMinutes: number;
        weather: WeatherMode;
        coLiving: CoLivingState;
        wokenPlayers: Array<{ playerId: string; x: number; y: number }>;
        expAwards: ExpAwardResult[];
      };
      evictedNightMarket?: PlayerState[];
      minigamesUpdate?: {
        minigames: MinigameWorldState;
        notice?: string;
        expAwards?: ExpAwardResult[];
        economy?: EconomyWorldState;
      };
    }> = [];
    const now = Date.now();

    for (const [roomId, room] of this.rooms.entries()) {
      if (room.size === 0) continue;
      const w = this.ensureWorld(roomId);

      // 1 detik dunia nyata = 1 menit game (60 detik = 1 jam game!)
      w.gameMinutes += 1;
      if (w.gameMinutes >= 1440) {
        w.gameMinutes = 0;
        w.gameDay += 1;
        w.nature.forageSpots = createInitialForageSpots();
        this.markDirty();
      } else if (w.gameMinutes % 15 === 0) {
        this.markDirty();
      }

      // Auto-clear piring kosong di Meja Makan setelah 45 detik
      let tableDirty = false;
      for (const slot of w.coLiving.diningTable) {
        if (slot.dishId && slot.portionsLeft === 0 && slot.emptiedAt && now - slot.emptiedAt >= 45_000) {
          slot.dishId = null;
          slot.cookedBy = '';
          slot.portionsLeft = 0;
          slot.placedAt = 0;
          slot.emptiedAt = undefined;
          tableDirty = true;
        }
      }
      if (tableDirty) this.markDirty();

      // Tick Minigames (Petak Umpet, Tebak Gambar, & Balap Skuter kadaluarsa)
      let minigamesUpdate:
        | {
            minigames: MinigameWorldState;
            notice?: string;
            expAwards?: ExpAwardResult[];
            economy?: EconomyWorldState;
          }
        | undefined;

      if (w.hideSeek?.active) {
        if (w.hideSeek.phase === 'hiding' && now >= w.hideSeek.hideEndsAt) {
          w.hideSeek.phase = 'seeking';
          minigamesUpdate = {
            minigames: cloneMinigames(w),
            notice: `🔍 Waktu sembunyi habis! ${w.hideSeek.seekerNickname} mulai mencari!`,
          };
        } else if (w.hideSeek.phase === 'seeking' && now >= w.hideSeek.endsAt) {
          w.hideSeek.active = false;
          w.hideSeek.phase = 'ended';
          w.hideSeek.winner = 'hiders';
          const survivors = w.hideSeek.hiderIds.filter((id) => !w.hideSeek!.foundIds.includes(id));
          const expAwards: ExpAwardResult[] = [];
          for (const sid of survivors) {
            const sp = room.get(sid);
            if (!sp) continue;
            const nextCoins = this.ensureSlotCoins(w, sp.avatar.slot) + 40;
            w.economy.coins[sp.avatar.slot] = nextCoins;
            sp.coins = nextCoins;
            expAwards.push(this.awardExp(roomId, sp, 50));
          }
          this.markDirty();
          minigamesUpdate = {
            minigames: cloneMinigames(w),
            notice: `🎉 Petak Umpet selesai! ${survivors.length} pemain yang bersembunyi MENANG! (+50 EXP, +40 🪙)`,
            expAwards,
            economy: cloneEconomyState(w.economy),
          };
        }
      }

      if (w.gartic?.active && now >= w.gartic.endsAt) {
        const revealed = w.gartic.secretWord;
        w.gartic.active = false;
        w.gartic.lastRevealedWord = revealed;
        w.gartic.feed.push({
          id: `gf_${now}`,
          nickname: 'Sistem',
          text: `⏰ Waktu habis! Jawabannya adalah "${revealed.toUpperCase()}".`,
          correct: false,
          system: true,
          timestamp: now,
        });
        if (w.gartic.feed.length > 18) w.gartic.feed.splice(0, w.gartic.feed.length - 18);
        minigamesUpdate = {
          minigames: cloneMinigames(w),
          notice: `🎨 Waktu Tebak Gambar habis! Jawabannya: ${revealed.toUpperCase()}`,
          expAwards: minigamesUpdate?.expAwards,
          economy: minigamesUpdate?.economy,
        };
      }

      for (const tk of ['street', 'beach'] as RaceTrackId[]) {
        const r = w.activeRaces[tk];
        if (r && now - r.startedAt >= 600_000) {
          delete w.activeRaces[tk];
          if (!minigamesUpdate) {
            minigamesUpdate = { minigames: cloneMinigames(w) };
          } else {
            minigamesUpdate.minigames = cloneMinigames(w);
          }
        }
      }

      // Tick Bom Sambung Kata (cek timeout giliran -> BOOM!)
      if (w.wordChain?.active && now >= w.wordChain.turnEndsAt) {
        const wcRes = this.handleWordChainTimeout(roomId, w, room, now);
        if (wcRes) {
          minigamesUpdate = {
            minigames: cloneMinigames(w),
            notice: wcRes.notice ?? minigamesUpdate?.notice,
            expAwards: [...(minigamesUpdate?.expAwards ?? []), ...(wcRes.expAwards ?? [])],
            economy: wcRes.economy ?? minigamesUpdate?.economy,
          };
        }
      }

      const vote = this.evaluateSleepCountdown(roomId);
      let morningSkip:
        | {
            gameDay: number;
            gameMinutes: number;
            weather: WeatherMode;
            coLiving: CoLivingState;
            wokenPlayers: Array<{ playerId: string; x: number; y: number }>;
            expAwards: ExpAwardResult[];
          }
        | undefined;

      if (w.sleepCountdownEndsAt !== null && now >= w.sleepCountdownEndsAt) {
        // SKIP KE PAGI (06:00 Hari Berikutnya)!
        w.sleepCountdownEndsAt = null;
        if (w.gameMinutes >= 360) {
          w.gameDay += 1;
        }
        w.gameMinutes = 360; // 06:00 Pagi
        w.weather = 'clear';

        // Majukan pertumbuhan kebun +1 tahap (~45%) & +1 telur ayam!
        for (const plot of w.coLiving.garden) {
          if (plot.crop && plot.growDurationMs > 0) {
            plot.plantedAt -= Math.round(plot.growDurationMs * 0.45);
          }
        }
        if (w.coLiving.coop.eggsInNest < 6) {
          w.coLiving.coop.eggsInNest += 1;
        }
        // Segarkan seluruh 8 titik Foraging Hutan untuk hari baru!
        w.nature.forageSpots = createInitialForageSpots();

        // Bangunkan seluruh pemain ke samping kasurnya (atau luar tenda jika tidur di Hutan!) + beri +20 EXP!
        const wokenPlayers: Array<{ playerId: string; x: number; y: number }> = [];
        const expAwards: ExpAwardResult[] = [];
        for (const p of room.values()) {
          if (p.zoneId === 'forest') {
            p.x = p.seatId === 'forest_tent_2' ? 12.2 : 9.0;
            p.y = 10.1;
          } else {
            const bedId = p.sleepBedId ?? p.avatar.slot;
            const wake = BED_WAKE_SPOTS[bedId] ?? SLOT_SPAWN_SPOTS[p.avatar.slot];
            p.x = wake.x;
            p.y = wake.y;
          }
          p.state = 'idle';
          p.sleepBedId = null;
          p.seatId = null;
          wokenPlayers.push({ playerId: p.id, x: p.x, y: p.y });
          expAwards.push(this.awardExp(roomId, p, 20));
        }

        this.markDirty();
        morningSkip = {
          gameDay: w.gameDay,
          gameMinutes: w.gameMinutes,
          weather: w.weather,
          coLiving: cloneCoLiving(w.coLiving),
          wokenPlayers,
          expAwards,
        };
      }

      results.push({
        roomId,
        clock: this.getRoomClock(roomId),
        sleepVote: morningSkip ? this.getSleepVoteState(roomId) : vote,
        tableCleaned: tableDirty ? cloneCoLiving(w.coLiving) : undefined,
        morningSkip,
        evictedNightMarket: this.evictClosedNightMarket(roomId, w, room),
        minigamesUpdate,
      });
    }

    return results;
  }

  tickAllRoomCats(): Array<{ roomId: string; cats: CatState[] }> {
    const updates: Array<{ roomId: string; cats: CatState[] }> = [];
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.size === 0) continue;
      const w = this.ensureWorld(roomId);
      const occupiedBeds = new Set<SlotId>();
      for (const p of room.values()) {
        if (p.state === 'sleep' && p.sleepBedId) occupiedBeds.add(p.sleepBedId);
      }

      for (const cat of w.cats) {
        cat.x = cat.targetX;
        cat.y = cat.targetY;
        if (cat.holdTicks > 0) {
          cat.holdTicks--;
          continue;
        }

        const roll = Math.random();
        let nextState: CatBehavior = 'walk';
        let nextX = cat.x;
        let nextY = cat.y;
        let nextBed: SlotId | null = null;
        let hold = 1;

        if (roll < 0.55) {
          const spot = CAT_WANDER_SPOTS[Math.floor(Math.random() * CAT_WANDER_SPOTS.length)];
          nextState = 'walk';
          nextX = spot.x;
          nextY = spot.y;
          hold = 1;
        } else if (roll < 0.8) {
          const spot = CAT_SIT_SPOTS[Math.floor(Math.random() * CAT_SIT_SPOTS.length)];
          nextState = 'sit';
          nextX = spot.x;
          nextY = spot.y;
          hold = 2;
        } else {
          const freeSleep = CAT_SLEEP_SPOTS.filter((s) => !s.bedId || !occupiedBeds.has(s.bedId));
          const spot = freeSleep[Math.floor(Math.random() * freeSleep.length)] ?? CAT_SLEEP_SPOTS[0];
          nextState = 'sleep';
          nextX = spot.x;
          nextY = spot.y;
          nextBed = spot.bedId;
          hold = 3;
        }

        cat.direction = directionFromDelta(nextX - cat.x, nextY - cat.y, cat.direction);
        cat.targetX = nextX;
        cat.targetY = nextY;
        cat.state = nextState;
        cat.sleepBedId = nextBed;
        cat.holdTicks = hold;
      }

      updates.push({
        roomId,
        cats: w.cats.map(({ holdTicks: _h, ...pub }) => ({ ...pub })),
      });
    }
    return updates;
  }

  tickAllRoomCoLiving(): Array<{ roomId: string; coLiving: CoLivingState; nature?: NatureWorldState }> {
    const updates: Array<{ roomId: string; coLiving: CoLivingState; nature?: NatureWorldState }> = [];
    const now = Date.now();

    for (const [roomId, room] of this.rooms.entries()) {
      if (room.size === 0) continue;
      const w = this.ensureWorld(roomId);
      const co = w.coLiving;

      if (co.coop.eggsInNest < 6 && now >= co.coop.nextEggAt) {
        co.coop.eggsInNest = Math.min(6, co.coop.eggsInNest + 1);
        co.coop.nextEggAt = now + (now < co.coop.fedBoostUntil ? 36_000 : 68_000);
        this.markDirty();
      }

      const isFed = now < co.coop.fedBoostUntil;
      co.coop.chickens.forEach((ch: ChickenState, idx: number) => {
        ch.x = ch.targetX;
        ch.y = ch.targetY;
        const roll = Math.random();
        if (isFed && roll < 0.65) {
          const spot = CHICKEN_FEED_SPOTS[idx % CHICKEN_FEED_SPOTS.length];
          ch.direction = directionFromDelta(spot.x - ch.x, spot.y - ch.y, ch.direction);
          ch.targetX = spot.x;
          ch.targetY = spot.y;
          ch.state = 'peck';
        } else if (roll < 0.6) {
          const spot = CHICKEN_ROAM_SPOTS[Math.floor(Math.random() * CHICKEN_ROAM_SPOTS.length)];
          ch.direction = directionFromDelta(spot.x - ch.x, spot.y - ch.y, ch.direction);
          ch.targetX = spot.x;
          ch.targetY = spot.y;
          ch.state = 'walk';
        } else if (roll < 0.85) {
          ch.state = 'peck';
        } else {
          ch.state = 'idle';
        }
      });

      if (now - w.lastStapleRestockAt >= 45_000) {
        w.lastStapleRestockAt = now;
        const inv = co.fridge.ingredients;
        let restocked = false;
        if ((inv.mie ?? 0) < 3) { inv.mie = (inv.mie ?? 0) + 1; restocked = true; }
        if ((inv.beras ?? 0) < 3) { inv.beras = (inv.beras ?? 0) + 1; restocked = true; }
        if ((inv.susu ?? 0) < 3) { inv.susu = (inv.susu ?? 0) + 1; restocked = true; }
        if ((inv.telur ?? 0) < 2) { inv.telur = (inv.telur ?? 0) + 1; restocked = true; }
        if (restocked) this.markDirty();
      }

      // Respawn bertahap titik Foraging Hutan (tiap 2-3 menit)
      let natureRespawned = false;
      for (const sp of w.nature.forageSpots) {
        if (sp.picked && sp.respawnAt > 0 && now >= sp.respawnAt) {
          sp.picked = false;
          sp.respawnAt = 0;
          sp.itemId = FORAGE_ITEMS[Math.floor(Math.random() * FORAGE_ITEMS.length)];
          natureRespawned = true;
        }
      }
      if (natureRespawned) this.markDirty();

      updates.push({
        roomId,
        coLiving: cloneCoLiving(co),
        nature: natureRespawned ? cloneNatureState(w.nature) : undefined,
      });
    }
    return updates;
  }

  // =========================================================================
  // CO-LIVING, INVENTORY PRIBADI, MEJA MAKAN, EXP, & ADMIN ACTIONS
  // =========================================================================
  updateStats(socketId: string, hunger: number, hygiene: number): PlayerState | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const prevH = player.hunger;
    const prevHy = player.hygiene;
    if (Number.isFinite(hunger)) {
      player.hunger = Math.max(0, Math.min(100, Math.round(hunger)));
    }
    if (Number.isFinite(hygiene)) {
      player.hygiene = Math.max(0, Math.min(100, Math.round(hygiene)));
    }
    const w = this.ensureWorld(player.roomId);
    const vitals = this.ensureSlotVitals(w, player.avatar.slot);
    vitals.hunger = player.hunger;
    vitals.hygiene = player.hygiene;
    if (player.hunger !== prevH || player.hygiene !== prevHy) {
      this.markDirty();
    }
    player.lastUpdated = Date.now();
    return player;
  }

  awardInteractStation(
    socketId: string,
    stationId: SlotId
  ): {
    player: PlayerState;
    inventory: InventoryItem[];
    bagFull: boolean;
    expAward: ExpAwardResult | null;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const inv = this.ensureSlotInventory(w, player.avatar.slot);
    const majorItem = `major_${stationId}` as ItemId;
    const added = this.addToInventory(inv, majorItem, 1);
    if (added) {
      player.heldItem = majorItem;
      player.heldItemId = stationId;
    }

    let expAward: ExpAwardResult | null = null;
    const now = Date.now();
    const lastExp = this.interactExpCooldown.get(player.id) ?? 0;
    if (now - lastExp >= 30_000) {
      this.interactExpCooldown.set(player.id, now);
      expAward = this.awardExp(player.roomId, player, 10);
    }

    this.markDirty();
    return {
      player,
      inventory: inv.map((it) => ({ ...it })),
      bagFull: !added,
      expAward,
    };
  }

  plantPlot(
    socketId: string,
    plotId: number,
    crop: CropId
  ): { roomId: string; coLiving: CoLivingState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player || !VALID_CROPS.has(crop)) return null;
    const w = this.ensureWorld(player.roomId);
    const plot = w.coLiving.garden.find((p) => p.id === plotId);
    if (!plot || plot.crop !== null) return null;

    plot.crop = crop;
    plot.plantedAt = Date.now();
    plot.growDurationMs = CROP_GROW_MS[crop];
    plot.watered = false;
    plot.plantedBy = player.nickname;
    this.markDirty();

    const meta = CROP_LABELS[crop];
    return {
      roomId: player.roomId,
      coLiving: cloneCoLiving(w.coLiving),
      notice: `${meta.icon} ${player.nickname} menanam ${meta.name} di Kebun Bersama!`,
    };
  }

  waterPlot(
    socketId: string,
    plotId: number
  ): { roomId: string; coLiving: CoLivingState; notice: string; expAward: ExpAwardResult } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const plot = w.coLiving.garden.find((p) => p.id === plotId);
    if (!plot || !plot.crop || plot.watered) return null;

    const now = Date.now();
    const elapsed = Math.max(0, now - plot.plantedAt);
    const remaining = plot.growDurationMs - elapsed;
    if (remaining <= 1000) return null;

    plot.growDurationMs = elapsed + Math.max(2000, Math.round(remaining * 0.6));
    plot.watered = true;
    const expAward = this.awardExp(player.roomId, player, 5);
    this.markDirty();
    const meta = CROP_LABELS[plot.crop];
    return {
      roomId: player.roomId,
      coLiving: cloneCoLiving(w.coLiving),
      notice: `💧 ${player.nickname} menyiram ${meta.name} (tumbuh 40% lebih cepat!)`,
      expAward,
    };
  }

  harvestPlot(socketId: string, plotId: number):
    | { ok: false; bagFull: true; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coLiving: CoLivingState;
        inventory: InventoryItem[];
        crop: CropId;
        floatText: string;
        notice: string;
        expAward: ExpAwardResult;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const plot = w.coLiving.garden.find((p) => p.id === plotId);
    if (!plot || !plot.crop) return null;

    const now = Date.now();
    if (now - plot.plantedAt < plot.growDurationMs - 800) return null;

    const inv = this.ensureSlotInventory(w, player.avatar.slot);
    const harvestedCrop = plot.crop;
    if (!this.canAddToInventory(inv, harvestedCrop)) {
      return {
        ok: false,
        bagFull: true,
        message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.',
      };
    }

    this.addToInventory(inv, harvestedCrop, 2);
    plot.crop = null;
    plot.plantedAt = 0;
    plot.growDurationMs = 0;
    plot.watered = false;
    plot.plantedBy = undefined;

    const expAward = this.awardExp(player.roomId, player, 15);
    this.markDirty();
    const meta = CROP_LABELS[harvestedCrop];
    return {
      ok: true,
      roomId: player.roomId,
      player,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: inv.map((it) => ({ ...it })),
      crop: harvestedCrop,
      floatText: `+2 ${meta.icon} ${meta.name}`,
      notice: `${meta.icon} ${player.nickname} memanen 2 ${meta.name} ke Tas!`,
      expAward,
    };
  }

  feedCoop(socketId: string): {
    roomId: string;
    coLiving: CoLivingState;
    notice: string;
    expAward: ExpAwardResult;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const now = Date.now();
    w.coLiving.coop.fedBoostUntil = now + 90_000;
    const rem = w.coLiving.coop.nextEggAt - now;
    if (rem > 10_000) {
      w.coLiving.coop.nextEggAt = now + Math.max(8_000, Math.round(rem * 0.5));
    }
    w.coLiving.coop.chickens.forEach((ch, idx) => {
      const spot = CHICKEN_FEED_SPOTS[idx % CHICKEN_FEED_SPOTS.length];
      ch.direction = directionFromDelta(spot.x - ch.x, spot.y - ch.y, ch.direction);
      ch.targetX = spot.x;
      ch.targetY = spot.y;
      ch.state = 'peck';
    });

    const expAward = this.awardExp(player.roomId, player, 5);
    this.markDirty();
    return {
      roomId: player.roomId,
      coLiving: cloneCoLiving(w.coLiving),
      notice: `🌽 ${player.nickname} memberi pakan ayam! Produksi telur makin cepat!`,
      expAward,
    };
  }

  collectEggs(socketId: string):
    | { ok: false; bagFull: true; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coLiving: CoLivingState;
        inventory: InventoryItem[];
        count: number;
        floatText: string;
        notice: string;
        expAward: ExpAwardResult;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (w.coLiving.coop.eggsInNest <= 0) return null;

    const inv = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.canAddToInventory(inv, 'telur')) {
      return {
        ok: false,
        bagFull: true,
        message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.',
      };
    }

    const count = w.coLiving.coop.eggsInNest;
    w.coLiving.coop.eggsInNest = 0;
    const now = Date.now();
    w.coLiving.coop.nextEggAt = now + (now < w.coLiving.coop.fedBoostUntil ? 36_000 : 68_000);
    this.addToInventory(inv, 'telur', count);

    const expAward = this.awardExp(player.roomId, player, 10);
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      player,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: inv.map((it) => ({ ...it })),
      count,
      floatText: `+${count} 🥚 Telur Segar`,
      notice: `🥚 ${player.nickname} mengambil ${count} Telur Segar ke Tas!`,
      expAward,
    };
  }

  rollFishCatch(socketId: string):
    | { ok: false; bagFull: true; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        catchId: FishCatchId;
        label: string;
        icon: string;
        weightKg: number;
        isBoot: boolean;
        brokeRecord: boolean;
        coLiving: CoLivingState;
        inventory: InventoryItem[];
        floatText: string;
        notice: string;
        expAward: ExpAwardResult | null;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const inv = this.ensureSlotInventory(w, player.avatar.slot);

    const r = Math.random();
    let catchId: FishCatchId = 'ikan_nila';
    let label = 'Ikan Nila';
    let icon = '🐟';
    let isBoot = false;
    let weightKg = 1.5;

    if (player.zoneId === 'beach') {
      // Mancing Laut eksklusif dari Dermaga Pantai!
      if (r < 0.32) {
        catchId = 'ikan_tuna';
        label = 'Ikan Tuna';
        icon = '🐟';
        weightKg = Math.round((4.5 + Math.random() * 10.0) * 10) / 10;
      } else if (r < 0.62) {
        catchId = 'cumi_cumi';
        label = 'Cumi-Cumi';
        icon = '🦑';
        weightKg = Math.round((0.9 + Math.random() * 2.5) * 10) / 10;
      } else if (r < 0.86) {
        catchId = 'kepiting_merah';
        label = 'Kepiting Merah';
        icon = '🦀';
        weightKg = Math.round((0.8 + Math.random() * 1.8) * 10) / 10;
      } else {
        catchId = 'kerang_mutiara';
        label = 'Kerang Mutiara';
        icon = '🐚';
        weightKg = Math.round((0.3 + Math.random() * 0.8) * 10) / 10;
      }
    } else if (player.zoneId === 'crystal_cave') {
      if (r < 0.42) {
        catchId = 'ikan_kristal';
        label = 'Ikan Kristal';
        icon = '💎';
        weightKg = Math.round((1.2 + Math.random() * 3.0) * 10) / 10;
      } else if (r < 0.78) {
        catchId = 'axolotl_cahaya';
        label = 'Axolotl Bercahaya';
        icon = '🦎';
        weightKg = Math.round((0.5 + Math.random() * 1.4) * 10) / 10;
      } else {
        catchId = 'mutiara_gua';
        label = 'Mutiara Gua';
        icon = '🐚';
        weightKg = Math.round((0.4 + Math.random() * 0.9) * 10) / 10;
      }
    } else if (r < 0.38) {
      catchId = 'ikan_nila';
      label = 'Ikan Nila';
      icon = '🐟';
      weightKg = Math.round((1.0 + Math.random() * 3.5) * 10) / 10;
    } else if (r < 0.68) {
      catchId = 'ikan_mas';
      label = 'Ikan Mas';
      icon = '🐠';
      weightKg = Math.round((0.8 + Math.random() * 4.4) * 10) / 10;
    } else if (r < 0.9) {
      catchId = 'udang';
      label = 'Udang Segar';
      icon = '🦐';
      weightKg = Math.round((0.2 + Math.random() * 1.0) * 10) / 10;
    } else {
      catchId = 'sepatu_bot';
      label = 'Sepatu Bot Tua';
      icon = '👢';
      weightKg = 0.9;
      isBoot = true;
    }

    if (!this.canAddToInventory(inv, catchId)) {
      return {
        ok: false,
        bagFull: true,
        message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.',
      };
    }

    this.addToInventory(inv, catchId, 1);

    let brokeRecord = false;
    let expAward: ExpAwardResult | null = null;
    if (!isBoot) {
      const prevTop = w.coLiving.fishingRecords[0]?.weightKg ?? 0;
      if (weightKg > prevTop) brokeRecord = true;
      const rec: FishingRecordEntry = {
        catchId: catchId as AquariumFishId,
        label,
        weightKg,
        caughtBy: player.nickname,
        caughtAt: Date.now(),
      };
      w.coLiving.fishingRecords.push(rec);
      w.coLiving.fishingRecords.sort((a, b) => b.weightKg - a.weightKg);
      if (w.coLiving.fishingRecords.length > 3) {
        w.coLiving.fishingRecords.length = 3;
      }
      expAward = this.awardExp(player.roomId, player, brokeRecord ? 50 : 20);
    }

    this.markDirty();
    const floatText = isBoot
      ? '+1 👢 Sepatu Bot Tua'
      : `+1 ${icon} ${label} (${weightKg} kg)`;
    const notice = isBoot
      ? `👢 ${player.nickname} mancing malah dapat Sepatu Bot Tua 😂`
      : brokeRecord
        ? `🏆 REKOR BARU! ${player.nickname} menangkap ${icon} ${label} (${weightKg} kg)!`
        : `${icon} ${player.nickname} menangkap ${label} (${weightKg} kg) ke Tas!`;

    return {
      ok: true,
      roomId: player.roomId,
      player,
      catchId,
      label,
      icon,
      weightKg,
      isBoot,
      brokeRecord,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: inv.map((it) => ({ ...it })),
      floatText,
      notice,
      expAward,
    };
  }

  /** Masak memakai gabungan Tas Pribadi (diprioritaskan) + Kulkas Bersama -> hasil masuk Tas Pribadi! */
  cookRecipe(socketId: string, recipeId: RecipeId):
    | { ok: false; bagFull?: boolean; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        recipe: ServerRecipeRule;
        coLiving: CoLivingState;
        inventory: InventoryItem[];
        floatText: string;
        notice: string;
        expAward: ExpAwardResult;
      }
    | null {
    const player = this.getPlayer(socketId);
    const recipe = SERVER_RECIPES[recipeId];
    if (!player || !recipe) return null;
    if (recipe.minLevel && player.level < recipe.minLevel) {
      return {
        ok: false,
        message: `Resep ${recipe.name} terbuka di Level ${recipe.minLevel}! (Saat ini Lv. ${player.level})`,
      };
    }
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const fridgeInv = w.coLiving.fridge.ingredients;

    const bagQty = (id: ItemId) => bag.find((it) => it.itemId === id)?.qty ?? 0;
    const totalQty = (id: IngredientId) => bagQty(id) + (fridgeInv[id] ?? 0);

    // Cek ketersediaan bahan gabungan
    let fishToUse: 'ikan_nila' | 'ikan_mas' | null = null;
    if (recipe.requiresAnyFish) {
      if (bagQty('ikan_nila') >= 1) fishToUse = 'ikan_nila';
      else if (bagQty('ikan_mas') >= 1) fishToUse = 'ikan_mas';
      else if ((fridgeInv.ikan_nila ?? 0) >= 1) fishToUse = 'ikan_nila';
      else if ((fridgeInv.ikan_mas ?? 0) >= 1) fishToUse = 'ikan_mas';
      else return { ok: false, message: 'Bahan ikan tidak cukup di Tas maupun Kulkas.' };
    }
    for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
      if (totalQty(ing) < qty) {
        return { ok: false, message: 'Bahan masakan tidak cukup di Tas maupun Kulkas.' };
      }
    }

    // Simulasikan pengurangan dari tas dulu untuk cek apakah slot tas muat hasil masakan
    const bagClone = bag.map((it) => ({ ...it }));
    const consumeFromCombined = (id: IngredientId, needed: number, targetBag: InventoryItem[], mutateFridge: boolean) => {
      const inBag = targetBag.find((it) => it.itemId === id)?.qty ?? 0;
      const takeBag = Math.min(inBag, needed);
      if (takeBag > 0) this.removeFromInventory(targetBag, id, takeBag);
      const rem = needed - takeBag;
      if (rem > 0 && mutateFridge) {
        fridgeInv[id] = Math.max(0, (fridgeInv[id] ?? 0) - rem);
      }
    };

    if (fishToUse) consumeFromCombined(fishToUse, 1, bagClone, false);
    for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
      consumeFromCombined(ing, qty, bagClone, false);
    }
    if (!this.canAddToInventory(bagClone, recipeId)) {
      return {
        ok: false,
        bagFull: true,
        message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.',
      };
    }

    // Eksekusi pengurangan nyata: Tas Pribadi dulu, kekurangannya dari Kulkas
    if (fishToUse) consumeFromCombined(fishToUse, 1, bag, true);
    for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
      consumeFromCombined(ing, qty, bag, true);
    }
    this.addToInventory(bag, recipeId, 1);
    if (player.heldItem && bagQty(player.heldItem) === 0) {
      player.heldItem = null;
      player.heldItemId = null;
    }

    const expAward = this.awardExp(player.roomId, player, 25);
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      player,
      recipe,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: bag.map((it) => ({ ...it })),
      floatText: `+1 ${recipe.icon} ${recipe.name}`,
      notice: `${recipe.icon} ${player.nickname} memasak ${recipe.name} → masuk Tas!`,
      expAward,
    };
  }

  holdInventoryItem(
    socketId: string,
    itemId: ItemId | null
  ): { roomId: string; player: PlayerState } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const inv = this.ensureSlotInventory(w, player.avatar.slot);
    if (itemId === null) {
      player.heldItem = null;
      player.heldItemId = null;
      return { roomId: player.roomId, player };
    }
    if (!isValidItemId(itemId)) return null;
    const has = inv.find((it) => it.itemId === itemId && it.qty > 0);
    if (!has) return null;
    player.heldItem = itemId;
    player.heldItemId = itemId.startsWith('major_') ? (itemId.replace('major_', '') as SlotId) : null;
    return { roomId: player.roomId, player };
  }

  eatInventoryItem(
    socketId: string,
    itemId: ItemId
  ): {
    roomId: string;
    player: PlayerState;
    item: ServerItemInfo;
    inventory: InventoryItem[];
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || !isValidItemId(itemId)) return null;
    const info = SERVER_ITEMS[itemId];
    if (!info.edible || !info.hungerRestore) return null;

    const w = this.ensureWorld(player.roomId);
    const inv = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.removeFromInventory(inv, itemId, 1)) return null;
    if (player.heldItem === itemId && !inv.some((it) => it.itemId === itemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }

    player.hunger = Math.min(100, player.hunger + info.hungerRestore);
    player.lastUpdated = Date.now();
    this.markDirty();
    return {
      roomId: player.roomId,
      player,
      item: info,
      inventory: inv.map((it) => ({ ...it })),
    };
  }

  discardInventoryItem(
    socketId: string,
    itemId: ItemId,
    qty = 1
  ): { roomId: string; player: PlayerState; inventory: InventoryItem[] } | null {
    const player = this.getPlayer(socketId);
    if (!player || !isValidItemId(itemId)) return null;
    const w = this.ensureWorld(player.roomId);
    const inv = this.ensureSlotInventory(w, player.avatar.slot);
    const safeQty = Math.max(1, Math.min(999, Math.floor(qty)));
    const cur = inv.find((it) => it.itemId === itemId);
    if (!cur) return null;
    this.removeFromInventory(inv, itemId, Math.min(cur.qty, safeQty));
    if (player.heldItem === itemId && !inv.some((it) => it.itemId === itemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }
    this.markDirty();
    return {
      roomId: player.roomId,
      player,
      inventory: inv.map((it) => ({ ...it })),
    };
  }

  // Transfer 2 Arah Kulkas Bersama <-> Tas Pribadi
  fridgeDeposit(
    socketId: string,
    itemId: ItemId,
    qty = 1,
    all = false
  ): {
    roomId: string;
    player: PlayerState;
    coLiving: CoLivingState;
    inventory: InventoryItem[];
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || !isValidItemId(itemId)) return null;
    const info = SERVER_ITEMS[itemId];
    if (!RAW_INGREDIENT_SET.has(itemId as IngredientId) && !info.isCookedDish) return null;

    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const entry = bag.find((it) => it.itemId === itemId);
    if (!entry || entry.qty <= 0) return null;

    const moveQty = all ? entry.qty : Math.max(1, Math.min(entry.qty, Math.floor(qty)));
    this.removeFromInventory(bag, itemId, moveQty);

    if (RAW_INGREDIENT_SET.has(itemId as IngredientId)) {
      const ing = itemId as IngredientId;
      w.coLiving.fridge.ingredients[ing] = (w.coLiving.fridge.ingredients[ing] ?? 0) + moveQty;
    } else if (info.isCookedDish) {
      for (let i = 0; i < moveQty; i++) {
        const dish: CookedDishEntry = {
          uid: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          recipeId: itemId as RecipeId,
          cookedBy: player.nickname,
          cookedAt: Date.now(),
        };
        w.coLiving.fridge.cookedDishes.unshift(dish);
      }
      if (w.coLiving.fridge.cookedDishes.length > 24) w.coLiving.fridge.cookedDishes.length = 24;
    }

    if (player.heldItem === itemId && !bag.some((it) => it.itemId === itemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }
    this.markDirty();
    return {
      roomId: player.roomId,
      player,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: bag.map((it) => ({ ...it })),
    };
  }

  fridgeDepositAllRaw(socketId: string): {
    roomId: string;
    player: PlayerState;
    coLiving: CoLivingState;
    inventory: InventoryItem[];
    movedCount: number;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    let movedCount = 0;

    for (let i = bag.length - 1; i >= 0; i--) {
      const it = bag[i];
      if (RAW_INGREDIENT_SET.has(it.itemId as IngredientId)) {
        const ing = it.itemId as IngredientId;
        w.coLiving.fridge.ingredients[ing] = (w.coLiving.fridge.ingredients[ing] ?? 0) + it.qty;
        movedCount += it.qty;
        bag.splice(i, 1);
      }
    }
    if (movedCount === 0) return null;

    if (player.heldItem && !bag.some((it) => it.itemId === player.heldItem)) {
      player.heldItem = null;
      player.heldItemId = null;
    }
    this.markDirty();
    return {
      roomId: player.roomId,
      player,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: bag.map((it) => ({ ...it })),
      movedCount,
      notice: `🧊 ${player.nickname} menyimpan ${movedCount} bahan mentah ke Kulkas Bersama!`,
    };
  }

  fridgeWithdraw(
    socketId: string,
    itemId: ItemId,
    qty = 1,
    all = false
  ):
    | { ok: false; bagFull: true; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coLiving: CoLivingState;
        inventory: InventoryItem[];
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || !isValidItemId(itemId)) return null;
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);

    if (!this.canAddToInventory(bag, itemId)) {
      return {
        ok: false,
        bagFull: true,
        message: 'Tas penuh! Kosongkan 1 slot dulu sebelum mengambil dari Kulkas.',
      };
    }

    if (RAW_INGREDIENT_SET.has(itemId as IngredientId)) {
      const ing = itemId as IngredientId;
      const avail = w.coLiving.fridge.ingredients[ing] ?? 0;
      if (avail <= 0) return null;
      const take = all ? avail : Math.max(1, Math.min(avail, Math.floor(qty)));
      w.coLiving.fridge.ingredients[ing] = avail - take;
      this.addToInventory(bag, itemId, take);
    } else if (SERVER_ITEMS[itemId].isCookedDish) {
      const matchingIndices: number[] = [];
      w.coLiving.fridge.cookedDishes.forEach((d, idx) => {
        if (d.recipeId === itemId) matchingIndices.push(idx);
      });
      if (matchingIndices.length === 0) return null;
      const take = all ? matchingIndices.length : Math.max(1, Math.min(matchingIndices.length, Math.floor(qty)));
      for (let i = 0; i < take; i++) {
        const idx = w.coLiving.fridge.cookedDishes.findIndex((d) => d.recipeId === itemId);
        if (idx !== -1) w.coLiving.fridge.cookedDishes.splice(idx, 1);
      }
      this.addToInventory(bag, itemId, take);
    } else {
      return null;
    }

    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      player,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: bag.map((it) => ({ ...it })),
    };
  }

  eatFridgeDish(
    socketId: string,
    dishUid: string
  ): {
    roomId: string;
    player: PlayerState;
    recipe: ServerRecipeRule;
    cookedBy: string;
    coLiving: CoLivingState;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || !dishUid) return null;
    const w = this.ensureWorld(player.roomId);
    const idx = w.coLiving.fridge.cookedDishes.findIndex((d) => d.uid === dishUid);
    if (idx === -1) return null;

    const [dish] = w.coLiving.fridge.cookedDishes.splice(idx, 1);
    const recipe = SERVER_RECIPES[dish.recipeId];
    if (!recipe) return null;

    player.hunger = Math.min(100, player.hunger + recipe.hungerRestore);
    player.lastUpdated = Date.now();
    this.markDirty();

    return {
      roomId: player.roomId,
      player,
      recipe,
      cookedBy: dish.cookedBy,
      coLiving: cloneCoLiving(w.coLiving),
      notice: `${recipe.icon} ${player.nickname} menyantap ${recipe.name} buatan ${dish.cookedBy}!`,
    };
  }

  // Meja Makan 8 Slot Piring & Wastafel Dapur (mendukung Masakan Kompor + Jajanan Pasar Malam!)
  private getTableDishInfo(
    dishId: TableDishId
  ): { id: TableDishId; name: string; icon: string; hungerRestore: number; minLevel?: number } | null {
    const rec = SERVER_RECIPES[dishId as RecipeId];
    if (rec) return rec;
    const snack = SERVER_NIGHT_MARKET_SNACKS[dishId as NightMarketSnackId];
    if (snack) return snack;
    return null;
  }

  placeDishOnTable(
    socketId: string,
    recipeId: TableDishId,
    fromFridge = false,
    dishUid?: string
  ): {
    ok: true;
    roomId: string;
    player: PlayerState;
    slotIndex: number;
    recipe: { id: TableDishId; name: string; icon: string; hungerRestore: number };
    coLiving: CoLivingState;
    inventory: InventoryItem[];
    notice: string;
  } | { ok: false; message: string } | null {
    const player = this.getPlayer(socketId);
    const recipe = this.getTableDishInfo(recipeId);
    if (!player || !recipe) return null;
    if (recipe.minLevel && player.level < recipe.minLevel) {
      return {
        ok: false,
        message: `Resep ${recipe.name} terbuka di Level ${recipe.minLevel}! (Saat ini Lv. ${player.level})`,
      };
    }
    const w = this.ensureWorld(player.roomId);
    const emptySlot = w.coLiving.diningTable.find((s) => s.dishId === null);
    if (!emptySlot) {
      return { ok: false, message: 'Meja Makan penuh (8/8 piring terisi)! Bereskan piring kosong di Wastafel dulu.' };
    }

    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    let cookedBy = player.nickname;
    if (fromFridge) {
      const idx = dishUid
        ? w.coLiving.fridge.cookedDishes.findIndex((d) => d.uid === dishUid)
        : w.coLiving.fridge.cookedDishes.findIndex((d) => d.recipeId === recipeId);
      if (idx === -1) return null;
      const [dish] = w.coLiving.fridge.cookedDishes.splice(idx, 1);
      cookedBy = dish.cookedBy;
    } else {
      if (!this.removeFromInventory(bag, recipeId, 1)) return null;
      if (player.heldItem === recipeId && !bag.some((it) => it.itemId === recipeId)) {
        player.heldItem = null;
        player.heldItemId = null;
      }
    }

    emptySlot.dishId = recipeId;
    emptySlot.cookedBy = cookedBy;
    emptySlot.portionsLeft = 3; // 3 porsi bisa dimakan bareng!
    emptySlot.placedAt = Date.now();
    emptySlot.emptiedAt = undefined;
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      slotIndex: emptySlot.slotIndex,
      recipe,
      coLiving: cloneCoLiving(w.coLiving),
      inventory: bag.map((it) => ({ ...it })),
      notice: `${recipe.icon} ${player.nickname} menyajikan ${recipe.name} di Meja Makan (3 porsi)!`,
    };
  }

  eatFromTable(
    socketId: string,
    slotIndex?: number
  ): {
    roomId: string;
    player: PlayerState;
    recipe: { id: TableDishId; name: string; icon: string; hungerRestore: number };
    cookedBy: string;
    portionsLeft: number;
    coLiving: CoLivingState;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const slot =
      typeof slotIndex === 'number'
        ? w.coLiving.diningTable.find((s) => s.slotIndex === slotIndex && s.dishId && s.portionsLeft > 0)
        : w.coLiving.diningTable.find((s) => s.dishId && s.portionsLeft > 0);
    if (!slot || !slot.dishId) return null;

    const recipe = this.getTableDishInfo(slot.dishId);
    if (!recipe) return null;

    slot.portionsLeft = Math.max(0, slot.portionsLeft - 1);
    if (slot.portionsLeft === 0) {
      slot.emptiedAt = Date.now();
    }

    player.hunger = Math.min(100, player.hunger + recipe.hungerRestore);
    player.lastUpdated = Date.now();
    this.markDirty();

    return {
      roomId: player.roomId,
      player,
      recipe,
      cookedBy: slot.cookedBy,
      portionsLeft: slot.portionsLeft,
      coLiving: cloneCoLiving(w.coLiving),
      notice: `${recipe.icon} ${player.nickname} makan ${recipe.name} di Meja Makan!`,
    };
  }

  washAtSink(socketId: string): {
    roomId: string;
    player: PlayerState;
    clearedPlates: number;
    coLiving: CoLivingState;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    let clearedPlates = 0;
    for (const slot of w.coLiving.diningTable) {
      if (slot.dishId && slot.portionsLeft === 0) {
        slot.dishId = null;
        slot.cookedBy = '';
        slot.portionsLeft = 0;
        slot.placedAt = 0;
        slot.emptiedAt = undefined;
        clearedPlates++;
      }
    }
    player.hygiene = Math.min(100, player.hygiene + 25);
    player.lastUpdated = Date.now();
    if (clearedPlates > 0) this.markDirty();

    const notice =
      clearedPlates > 0
        ? `🧼 ${player.nickname} membereskan ${clearedPlates} piring kosong & cuci tangan (+25 Bersih)!`
        : `🧼 ${player.nickname} mencuci tangan di Wastafel (+25 Bersih)!`;
    return {
      roomId: player.roomId,
      player,
      clearedPlates,
      coLiving: cloneCoLiving(w.coLiving),
      notice,
    };
  }

  // Social Trade (Beri Item ke Tas Teman) & Suapi / Beri Makan Langsung ke Teman
  giveItemToPlayer(
    socketId: string,
    targetPlayerId: string,
    itemId: ItemId
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        from: PlayerState;
        target: PlayerState;
        item: ServerItemInfo;
        fromInventory: InventoryItem[];
        targetInventory: InventoryItem[];
        expAward: ExpAwardResult | null;
      }
    | null {
    const from = this.getPlayer(socketId);
    if (!from || !isValidItemId(itemId) || targetPlayerId === from.id) return null;
    const target = this.getRoomPlayer(from.roomId, targetPlayerId);
    if (!target) return null;

    const w = this.ensureWorld(from.roomId);
    const fromBag = this.ensureSlotInventory(w, from.avatar.slot);
    const targetBag = this.ensureSlotInventory(w, target.avatar.slot);

    if (!fromBag.some((it) => it.itemId === itemId && it.qty >= 1)) return null;
    if (!this.canAddToInventory(targetBag, itemId)) {
      return { ok: false, message: `Tas ${target.nickname} sedang penuh (16/16 slot)!` };
    }

    this.removeFromInventory(fromBag, itemId, 1);
    this.addToInventory(targetBag, itemId, 1);
    if (from.heldItem === itemId && !fromBag.some((it) => it.itemId === itemId)) {
      from.heldItem = null;
      from.heldItemId = null;
    }

    let expAward: ExpAwardResult | null = null;
    const now = Date.now();
    if (now - (this.giveExpCooldown.get(from.id) ?? 0) >= 15_000) {
      this.giveExpCooldown.set(from.id, now);
      expAward = this.awardExp(from.roomId, from, 10);
    }

    this.markDirty();
    return {
      ok: true,
      roomId: from.roomId,
      from,
      target,
      item: SERVER_ITEMS[itemId],
      fromInventory: fromBag.map((it) => ({ ...it })),
      targetInventory: targetBag.map((it) => ({ ...it })),
      expAward,
    };
  }

  feedPlayer(
    socketId: string,
    targetPlayerId: string,
    itemId: ItemId
  ): {
    roomId: string;
    from: PlayerState;
    target: PlayerState;
    item: ServerItemInfo;
    hungerRestore: number;
    isRawFish: boolean;
    fromInventory: InventoryItem[];
    expAward: ExpAwardResult | null;
  } | null {
    const from = this.getPlayer(socketId);
    if (!from || !isValidItemId(itemId) || targetPlayerId === from.id) return null;
    const target = this.getRoomPlayer(from.roomId, targetPlayerId);
    if (!target) return null;

    const item = SERVER_ITEMS[itemId];
    if (!item.edible && !item.isRawFish) return null;

    const w = this.ensureWorld(from.roomId);
    const fromBag = this.ensureSlotInventory(w, from.avatar.slot);
    if (!this.removeFromInventory(fromBag, itemId, 1)) return null;
    if (from.heldItem === itemId && !fromBag.some((it) => it.itemId === itemId)) {
      from.heldItem = null;
      from.heldItemId = null;
    }

    const restore = item.hungerRestore ?? 10;
    target.hunger = Math.min(100, target.hunger + restore);
    target.lastUpdated = Date.now();

    let expAward: ExpAwardResult | null = null;
    const now = Date.now();
    if (now - (this.giveExpCooldown.get(from.id) ?? 0) >= 15_000) {
      this.giveExpCooldown.set(from.id, now);
      expAward = this.awardExp(from.roomId, from, 10);
    }

    this.markDirty();
    return {
      roomId: from.roomId,
      from,
      target,
      item,
      hungerRestore: restore,
      isRawFish: Boolean(item.isRawFish),
      fromInventory: fromBag.map((it) => ({ ...it })),
      expAward,
    };
  }

  private getConfiguredAdminIds(): Set<string> {
    const raw = [process.env.ADMIN_DISCORD_IDS, process.env.ADMIN_DISCORD_ID]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(',');
    const ids = new Set<string>();
    for (const part of raw.split(/[\s,;]+/)) {
      const trimmed = part.trim();
      if (trimmed) ids.add(trimmed);
    }
    return ids;
  }

  private hasConfiguredOwnerAdmin(): boolean {
    return this.getConfiguredAdminIds().size > 0;
  }

  public isOwnerAdminDiscordId(discordUserId?: string): boolean {
    if (!discordUserId) return false;
    return this.getConfiguredAdminIds().has(discordUserId.trim());
  }

  private isPlayerAdmin(player: PlayerState): boolean {
    return player.avatar.slot === 'ilkom_1' || this.isOwnerAdminDiscordId(player.discordUserId);
  }

  private vacateSlotForOwnerAdmin(
    roomId: string,
    targetSlot: SlotId,
    requesterSocketId: string
  ): ReclaimedSlotEvent | undefined {
    const room = this.rooms.get(roomId);
    const slotMap = this.roomSlots.get(roomId);
    if (!room || !slotMap) return undefined;
    const occId = slotMap.get(targetSlot);
    if (!occId || occId === requesterSocketId) return undefined;
    const occ = room.get(occId);
    if (!occ) {
      slotMap.delete(targetSlot);
      return undefined;
    }
    if (this.isOwnerAdminDiscordId(occ.discordUserId)) return undefined;

    const freeSlot = ALL_SLOTS.find((s) => s !== targetSlot && !slotMap.has(s));
    if (!freeSlot) {
      const nick = occ.nickname;
      this.leaveRoom(occId);
      return {
        kind: 'kicked',
        playerId: occId,
        nickname: nick,
        notice: `👑 Slot [ILKOM 1] diambil alih kembali oleh Admin saat apartemen penuh (8/8).`,
      };
    }

    const world = this.ensureWorld(roomId);
    const oldVit = this.ensureSlotVitals(world, targetSlot);
    oldVit.hunger = occ.hunger;
    oldVit.hygiene = occ.hygiene;
    oldVit.sparkleTrail = occ.sparkleTrail;

    slotMap.delete(targetSlot);
    slotMap.set(freeSlot, occId);
    const spawn = SLOT_SPAWN_SPOTS[freeSlot];
    const prog = this.ensureSlotProgress(world, freeSlot);
    const vit = this.ensureSlotVitals(world, freeSlot);
    occ.avatar = { ...occ.avatar, slot: freeSlot };
    occ.zoneId = 'apartment';
    occ.x = roundCoord(spawn.x);
    occ.y = roundCoord(spawn.y);
    occ.direction = spawn.dir;
    occ.state = 'idle';
    occ.sleepBedId = null;
    occ.seatId = null;
    occ.heldItem = null;
    occ.heldItemId = null;
    occ.onScooter = false;
    occ.level = prog.level;
    occ.exp = prog.exp;
    occ.coins = this.ensureSlotCoins(world, freeSlot);
    occ.hunger = vit.hunger;
    occ.hygiene = vit.hygiene;
    occ.sparkleTrail = prog.level >= 8 && vit.sparkleTrail !== false;
    occ.lastUpdated = Date.now();

    if (occ.discordUserId) {
      const pk = `dc_${occ.discordUserId}`;
      if (!world.userProfiles[pk] || world.userProfiles[pk].slot === targetSlot) {
        world.userProfiles[pk] = {
          slot: freeSlot,
          avatar: { ...occ.avatar },
          nickname: occ.nickname,
          updatedAt: Date.now(),
        };
      }
    }
    this.markDirty();
    return {
      kind: 'moved',
      player: occ,
      inventory: this.ensureSlotInventory(world, freeSlot).map((it) => ({ ...it })),
      notice: `👑 Slot [ILKOM 1] dikembalikan ke Admin; ${occ.nickname} dipindahkan ke ${SLOT_DISPLAY_NAMES[freeSlot]}.`,
    };
  }

  // Hak Admin Eksklusif untuk slot ilkom_1 atau Owner Admin (Kick Pemain)
  adminKickPlayer(
    adminSocketId: string,
    targetPlayerId: string
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        targetId: string;
        targetNickname: string;
        occupiedSlots: OccupiedSlotsMap;
        sleepVote: SleepVoteState;
      } {
    const admin = this.getPlayer(adminSocketId);
    if (!admin || !this.isPlayerAdmin(admin)) {
      return { ok: false, message: 'Hanya Admin [ILKOM 1] yang dapat mengeluarkan pemain.' };
    }
    if (targetPlayerId === adminSocketId) {
      return { ok: false, message: 'Admin tidak bisa mengeluarkan dirinya sendiri.' };
    }
    const target = this.getRoomPlayer(admin.roomId, targetPlayerId);
    if (!target) {
      return { ok: false, message: 'Pemain target tidak ditemukan di ruangan.' };
    }

    const targetNickname = target.nickname;
    const left = this.leaveRoom(targetPlayerId);
    if (!left) {
      return { ok: false, message: 'Gagal mengeluarkan pemain.' };
    }
    return {
      ok: true,
      roomId: left.roomId,
      targetId: targetPlayerId,
      targetNickname,
      occupiedSlots: left.occupiedSlots,
      sleepVote: this.evaluateSleepCountdown(left.roomId),
    };
  }

  getRoomPlayer(roomId: string, playerId: string): PlayerState | undefined {
    return this.rooms.get(roomId)?.get(playerId);
  }

  getOccupiedSlots(rawRoomId: string): OccupiedSlotsMap {
    const roomId = sanitizeRoomId(rawRoomId);
    const room = this.rooms.get(roomId);
    const slotMap = this.roomSlots.get(roomId);
    const result: OccupiedSlotsMap = {};
    if (!room || !slotMap) return result;

    for (const [slotId, playerId] of slotMap.entries()) {
      const p = room.get(playerId);
      if (p) {
        result[slotId] = { playerId: p.id, nickname: p.nickname };
      }
    }
    return result;
  }

  joinRoom(
    socketId: string,
    rawRoomId: string,
    rawNickname: string,
    avatarInput?: Partial<AvatarConfig>,
    discordUserId?: string,
    autoPickIfTaken = false
  ): JoinRoomResult {
    this.leaveRoom(socketId);

    const roomId = sanitizeRoomId(rawRoomId);
    const nickname = sanitizeNickname(rawNickname);
    const avatar = sanitizeAvatar(avatarInput);

    let room = this.rooms.get(roomId);
    let slotMap = this.roomSlots.get(roomId);
    if (!room) {
      room = new Map<string, PlayerState>();
      this.rooms.set(roomId, room);
    }
    if (!slotMap) {
      slotMap = new Map<SlotId, string>();
      this.roomSlots.set(roomId, slotMap);
    }

    const world = this.ensureWorld(roomId);
    const cleanDiscordId = discordUserId ? String(discordUserId).trim().slice(0, 64) : undefined;
    const replacedSocketIds: string[] = [];

    // Ganti sesi lama akun Discord yang sama secara otomatis agar reconnect / pindah HP<->Laptop TIDAK PERNAH jadi ghost clone!
    if (cleanDiscordId) {
      const dupIds: string[] = [];
      for (const [sid, p] of room.entries()) {
        if (sid !== socketId && p.discordUserId === cleanDiscordId) {
          dupIds.push(sid);
        }
      }
      for (const dupId of dupIds) {
        this.leaveRoom(dupId);
        replacedSocketIds.push(dupId);
      }
      // leaveRoom menghapus map jika room menjadi kosong, pastikan map tersedia lagi
      room = this.rooms.get(roomId);
      slotMap = this.roomSlots.get(roomId);
      if (!room) {
        room = new Map<string, PlayerState>();
        this.rooms.set(roomId, room);
      }
      if (!slotMap) {
        slotMap = new Map<SlotId, string>();
        this.roomSlots.set(roomId, slotMap);
      }
    }

    const profileKey = cleanDiscordId ? `dc_${cleanDiscordId}` : null;
    const savedProfile = profileKey ? world.userProfiles[profileKey] : undefined;
    const isOwnerAdmin = this.isOwnerAdminDiscordId(cleanDiscordId);
    const hasOwnerAdmin = this.hasConfiguredOwnerAdmin();

    // Jika akun Discord ini pernah bermain di ruangan ini, pulihkan avatar & slot terakhirnya otomatis (sync HP <-> Laptop)!
    if (autoPickIfTaken && savedProfile?.avatar) {
      const restored = sanitizeAvatar(savedProfile.avatar);
      avatar.hairStyle = restored.hairStyle;
      avatar.outfitStyle = restored.outfitStyle;
      avatar.hairColor = restored.hairColor;
      avatar.shirtColor = restored.shirtColor;
      avatar.skinColor = restored.skinColor;
      avatar.accessory = restored.accessory;
      avatar.slot = restored.slot;
    }

    // Cek slot yang sudah diklaim akun Discord lain (agar pendatang baru tidak menyerobot kamar teman yang offline)
    const claimedByOtherDiscord = new Set<SlotId>();
    if (profileKey) {
      for (const [pk, prof] of Object.entries(world.userProfiles)) {
        if (pk !== profileKey && prof?.slot && VALID_SLOTS.has(prof.slot)) {
          claimedByOtherDiscord.add(prof.slot);
        }
      }
    }

    let assignedSlot: SlotId | null = avatar.slot;
    const preferredSlot: SlotId = assignedSlot;
    let wasAutoBumped = false;
    let joinNotice: string | undefined;
    let reclaimed: ReclaimedSlotEvent | undefined;

    if (isOwnerAdmin && assignedSlot === 'ilkom_1') {
      reclaimed = this.vacateSlotForOwnerAdmin(roomId, 'ilkom_1', socketId);
    }

    const isSlotAllowed = (s: SlotId) => !(hasOwnerAdmin && !isOwnerAdmin && s === 'ilkom_1');

    if (!isSlotAllowed(assignedSlot)) {
      if (!autoPickIfTaken) {
        return {
          ok: false,
          code: 'SLOT_TAKEN',
          message: 'Slot 👑 Ilkom 1 khusus untuk Admin pemilik ruangan.',
          occupiedSlots: this.getOccupiedSlots(roomId),
        };
      }
      const alt =
        ALL_SLOTS.find((s) => isSlotAllowed(s) && !slotMap!.has(s) && !claimedByOtherDiscord.has(s)) ??
        ALL_SLOTS.find((s) => isSlotAllowed(s) && !slotMap!.has(s)) ??
        null;
      if (!alt) {
        return {
          ok: false,
          code: 'ROOM_FULL',
          message: 'Ruangan sudah penuh (kamar lain sedang terisi).',
          occupiedSlots: this.getOccupiedSlots(roomId),
        };
      }
      assignedSlot = alt;
      wasAutoBumped = true;
    }

    const existingOwnerId = slotMap.get(assignedSlot);
    if (
      autoPickIfTaken &&
      !savedProfile &&
      !existingOwnerId &&
      claimedByOtherDiscord.has(assignedSlot)
    ) {
      const unclaimedFree = ALL_SLOTS.find(
        (s) => isSlotAllowed(s) && !slotMap!.has(s) && !claimedByOtherDiscord.has(s)
      );
      if (unclaimedFree) assignedSlot = unclaimedFree;
    }

    const finalOwnerId = slotMap.get(assignedSlot);
    if (finalOwnerId && finalOwnerId !== socketId) {
      const owner = room.get(finalOwnerId);
      if (autoPickIfTaken) {
        assignedSlot =
          ALL_SLOTS.find((s) => isSlotAllowed(s) && !slotMap!.has(s) && !claimedByOtherDiscord.has(s)) ??
          ALL_SLOTS.find((s) => isSlotAllowed(s) && !slotMap!.has(s)) ??
          null;
        if (!assignedSlot) {
          return {
            ok: false,
            code: 'ROOM_FULL',
            message: 'Ruangan sudah penuh (seluruh 8 kamar/slot sedang ditempati).',
            occupiedSlots: this.getOccupiedSlots(roomId),
          };
        }
        wasAutoBumped = true;
        joinNotice = `Slot ${SLOT_DISPLAY_NAMES[preferredSlot]} sedang dipakai ${owner?.nickname ?? 'pemain lain'}, kamu sementara masuk ke ${SLOT_DISPLAY_NAMES[assignedSlot]}.`;
      } else {
        return {
          ok: false,
          code: 'SLOT_TAKEN',
          message: `Slot ${SLOT_DISPLAY_NAMES[assignedSlot]} sudah dipakai oleh ${owner?.nickname ?? 'pemain lain'}.`,
          occupiedSlots: this.getOccupiedSlots(roomId),
        };
      }
    }

    avatar.slot = assignedSlot;
    slotMap.set(assignedSlot, socketId);

    if (profileKey) {
      if (!wasAutoBumped || !savedProfile) {
        world.userProfiles[profileKey] = {
          slot: assignedSlot,
          avatar: { ...avatar },
          nickname,
          updatedAt: Date.now(),
        };
      } else {
        world.userProfiles[profileKey] = {
          ...savedProfile,
          nickname,
          updatedAt: Date.now(),
        };
      }
    }

    const slotInv = this.ensureSlotInventory(world, assignedSlot);
    const slotProg = this.ensureSlotProgress(world, assignedSlot);
    const slotCoins = this.ensureSlotCoins(world, assignedSlot);
    const slotVitals = this.ensureSlotVitals(world, assignedSlot);
    this.markDirty();

    const spawn = SLOT_SPAWN_SPOTS[assignedSlot];
    const player: PlayerState = {
      id: socketId,
      discordUserId: cleanDiscordId,
      nickname,
      roomId,
      zoneId: 'apartment',
      x: roundCoord(spawn.x),
      y: roundCoord(spawn.y),
      direction: spawn.dir,
      state: 'idle',
      sleepBedId: null,
      seatId: null,
      heldItemId: null,
      heldItem: null,
      fishingBobber: null,
      hunger: slotVitals.hunger,
      hygiene: slotVitals.hygiene,
      level: slotProg.level,
      exp: slotProg.exp,
      coins: slotCoins,
      onScooter: false,
      sparkleTrail: slotProg.level >= 8 && slotVitals.sparkleTrail !== false,
      isSpeaking: false,
      avatar,
      lastUpdated: Date.now(),
    };

    room.set(socketId, player);
    this.socketToRoom.set(socketId, roomId);
    const sleepVote = this.evaluateSleepCountdown(roomId);

    return {
      ok: true,
      player,
      players: Array.from(room.values()),
      occupiedSlots: this.getOccupiedSlots(roomId),
      inventory: slotInv.map((it) => ({ ...it })),
      clock: this.getRoomClock(roomId),
      sleepVote,
      isOwnerAdmin,
      joinNotice,
      replacedSocketIds,
      reclaimed,
    };
  }

  leaveRoom(
    socketId: string
  ): {
    roomId: string;
    playerId: string;
    occupiedSlots: OccupiedSlotsMap;
    sleepVote: SleepVoteState;
    minigamesUpdated?: {
      minigames: MinigameWorldState;
      notice?: string;
      expAwards?: ExpAwardResult[];
      economy?: EconomyWorldState;
    };
  } | null {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return null;

    this.socketToRoom.delete(socketId);
    this.giveExpCooldown.delete(socketId);
    this.interactExpCooldown.delete(socketId);
    this.telescopeExpCooldown.delete(socketId);
    this.fireflyCooldown.delete(socketId);
    const wLeft = this.worlds.get(roomId);
    if (wLeft) this.removePlayerFromBoat(wLeft, socketId);

    const room = this.rooms.get(roomId);
    const slotMap = this.roomSlots.get(roomId);

    if (room) {
      const p = room.get(socketId);
      if (p && wLeft) {
        const vit = this.ensureSlotVitals(wLeft, p.avatar.slot);
        vit.hunger = p.hunger;
        vit.hygiene = p.hygiene;
        vit.sparkleTrail = p.sparkleTrail;
        this.markDirty();
      }
      if (p && slotMap && slotMap.get(p.avatar.slot) === socketId) {
        slotMap.delete(p.avatar.slot);
      }
      room.delete(socketId);
      if (room.size === 0) {
        this.rooms.delete(roomId);
        this.roomSlots.delete(roomId);
        // Pertahankan this.worlds (coLiving, inventory, level/exp, jam game, raceLeaderboards) agar persisten!
        const w = this.worlds.get(roomId);
        if (w) {
          w.sleepCountdownEndsAt = null;
          if (w.hideSeek?.active) {
            w.hideSeek.active = false;
            w.hideSeek.phase = 'ended';
          }
          if (w.gartic?.active) {
            w.gartic.active = false;
          }
          if (w.wordChain?.active) {
            w.wordChain.active = false;
          }
          w.activeRaces = {};
        }
        // Flush langsung ke disk saat pemain terakhir keluar agar progres 100% aman!
        this.flushPersistence();
      }
    }

    let minigamesUpdated:
      | {
          minigames: MinigameWorldState;
          notice?: string;
          expAwards?: ExpAwardResult[];
          economy?: EconomyWorldState;
        }
      | undefined;

    if (wLeft && room && room.size > 0) {
      let mgDirty = false;
      let notice: string | undefined;
      const expAwards: ExpAwardResult[] = [];
      let econChanged = false;

      if (wLeft.hideSeek?.active) {
        if (wLeft.hideSeek.seekerId === socketId) {
          wLeft.hideSeek.active = false;
          wLeft.hideSeek.phase = 'ended';
          wLeft.hideSeek.winner = null;
          mgDirty = true;
          notice = '🙈 Petak Umpet dibatalkan karena Pencari meninggalkan ruangan.';
        } else if (wLeft.hideSeek.hiderIds.includes(socketId)) {
          wLeft.hideSeek.hiderIds = wLeft.hideSeek.hiderIds.filter((id) => id !== socketId);
          wLeft.hideSeek.foundIds = wLeft.hideSeek.foundIds.filter((id) => id !== socketId);
          mgDirty = true;
          const remaining = wLeft.hideSeek.hiderIds.filter((id) => !wLeft.hideSeek!.foundIds.includes(id));
          if (remaining.length === 0) {
            wLeft.hideSeek.active = false;
            wLeft.hideSeek.phase = 'ended';
            wLeft.hideSeek.winner = 'seeker';
            const seeker = room.get(wLeft.hideSeek.seekerId);
            if (seeker) {
              const nextCoins = this.ensureSlotCoins(wLeft, seeker.avatar.slot) + 40;
              wLeft.economy.coins[seeker.avatar.slot] = nextCoins;
              seeker.coins = nextCoins;
              expAwards.push(this.awardExp(roomId, seeker, 50));
              econChanged = true;
            }
            notice = `🎉 Petak Umpet selesai! Pencari ${wLeft.hideSeek.seekerNickname} MENANG!`;
          }
        }
      }

      if (wLeft.gartic?.active && wLeft.gartic.drawerId === socketId) {
        const revealed = wLeft.gartic.secretWord;
        wLeft.gartic.active = false;
        wLeft.gartic.lastRevealedWord = revealed;
        mgDirty = true;
        notice = notice ?? `🎨 Penggambar keluar! Jawaban ronde tadi: ${revealed.toUpperCase()}.`;
      }

      if (wLeft.wordChain?.active) {
        const wc = wLeft.wordChain;
        const pIdx = wc.players.findIndex((p) => p.playerId === socketId);
        if (pIdx !== -1 && !wc.players[pIdx].eliminated) {
          wc.players[pIdx].eliminated = true;
          wc.players[pIdx].lives = 0;
          mgDirty = true;
          const alive = wc.players.filter((p) => !p.eliminated);
          if (wc.isSolo || alive.length <= 1) {
            const fin = this.finishWordChainRound(roomId, wLeft, room, alive[0] ?? null, Date.now());
            notice = notice ?? fin.notice;
            expAwards.push(...fin.expAwards);
            if (fin.econChanged) econChanged = true;
          } else if (wc.currentTurnIndex === pIdx) {
            wc.currentTurnIndex = this.findNextAliveWordChainIdx(wc, pIdx);
            wc.turnEndsAt = Date.now() + wc.turnDurationMs;
          }
        }
      }

      for (const tk of ['street', 'beach'] as RaceTrackId[]) {
        const r = wLeft.activeRaces[tk];
        if (!r) continue;
        if (r.participantIds.includes(socketId)) {
          r.participantIds = r.participantIds.filter((id) => id !== socketId);
          const unfinished = r.participantIds.filter((id) => !r.finished.some((f) => f.playerId === id));
          if (r.participantIds.length === 0 || unfinished.length === 0) {
            delete wLeft.activeRaces[tk];
          }
          mgDirty = true;
        }
      }

      if (mgDirty) {
        minigamesUpdated = {
          minigames: cloneMinigames(wLeft),
          notice,
          expAwards: expAwards.length > 0 ? expAwards : undefined,
          economy: econChanged ? cloneEconomyState(wLeft.economy) : undefined,
        };
      }
    }

    return {
      roomId,
      playerId: socketId,
      occupiedSlots: this.getOccupiedSlots(roomId),
      sleepVote: this.evaluateSleepCountdown(roomId),
      minigamesUpdated,
    };
  }

  getPlayer(socketId: string): PlayerState | undefined {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return undefined;
    return this.rooms.get(roomId)?.get(socketId);
  }

  updateMovement(
    socketId: string,
    x: number,
    y: number,
    direction: Direction,
    state: CharacterState,
    sleepBedId?: SlotId | null,
    seatId?: string | null,
    fishingBobber?: { gx: number; gy: number } | null,
    onScooter?: boolean,
    sparkleTrail?: boolean
  ): { player: PlayerState; sleepChanged: boolean; sleepVote: SleepVoteState } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    const wMove = this.ensureWorld(player.roomId);
    const isFrozenSeeker =
      Boolean(
        wMove.hideSeek?.active &&
          wMove.hideSeek.phase === 'hiding' &&
          wMove.hideSeek.seekerId === player.id
      );

    const wasSleeping = player.state === 'sleep';
    const isRooftop = player.zoneId === 'rooftop';
    const isStreet = player.zoneId === 'street';
    const isBeach = player.zoneId === 'beach';
    const isForest = player.zoneId === 'forest';
    const isMarket = player.zoneId === 'night_market';
    const isCave = player.zoneId === 'crystal_cave';
    if (!isFrozenSeeker && Number.isFinite(x)) {
      player.x = roundCoord(
        isRooftop
          ? Math.max(1.5, Math.min(24.5, x))
          : isStreet
            ? Math.max(4.2, Math.min(31.8, x))
            : isMarket
              ? Math.max(4.8, Math.min(27.2, x))
              : isCave
                ? Math.max(4.2, Math.min(24.0, x))
                : isBeach || isForest
                  ? Math.max(4.2, Math.min(29.8, x))
                  : Math.max(3.6, Math.min(44.8, x))
      );
    }
    if (!isFrozenSeeker && Number.isFinite(y)) {
      player.y = roundCoord(
        isRooftop
          ? Math.max(3.2, Math.min(20.5, y))
          : isStreet
            ? Math.max(4.5, Math.min(24.6, y))
            : isMarket
              ? Math.max(5.0, Math.min(19.4, y))
              : isCave
                ? Math.max(5.4, Math.min(19.8, y))
                : isBeach || isForest
                  ? Math.max(4.4, Math.min(24.6, y))
                  : Math.max(3.6, Math.min(43.8, y))
      );
    }
    if (VALID_DIRECTIONS.has(direction)) {
      player.direction = direction;
    }
    if (VALID_STATES.has(state)) {
      player.state = isFrozenSeeker ? 'idle' : state;
      if (player.state === 'sleep' && isValidSlot(sleepBedId)) {
        player.sleepBedId = sleepBedId;
      } else if (player.state !== 'sleep') {
        player.sleepBedId = null;
      }
    }
    player.seatId = typeof seatId === 'string' && seatId ? seatId.slice(0, 40) : null;
    player.fishingBobber =
      state === 'fishing' &&
      fishingBobber &&
      Number.isFinite(fishingBobber.gx) &&
      Number.isFinite(fishingBobber.gy)
        ? { gx: roundCoord(fishingBobber.gx), gy: roundCoord(fishingBobber.gy) }
        : null;
    if (typeof onScooter === 'boolean') {
      const racingNow = this.isPlayerRacing(wMove, player.id);
      player.onScooter =
        onScooter &&
        (player.level >= 2 || racingNow) &&
        player.zoneId !== 'rooftop' &&
        player.zoneId !== 'crystal_cave' &&
        player.state !== 'sleep' &&
        player.state !== 'swim';
    }
    if (typeof sparkleTrail === 'boolean') {
      player.sparkleTrail = player.level >= 8 && sparkleTrail;
    }

    player.lastUpdated = Date.now();
    const sleepChanged = wasSleeping !== (player.state === 'sleep');
    const sleepVote = sleepChanged
      ? this.evaluateSleepCountdown(player.roomId)
      : this.getSleepVoteState(player.roomId);
    return { player, sleepChanged, sleepVote };
  }

  updateAvatar(socketId: string, avatarInput: Partial<AvatarConfig>): AvatarUpdateResult | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    const room = this.rooms.get(player.roomId);
    const slotMap = this.roomSlots.get(player.roomId);
    if (!room || !slotMap) return null;

    const sanitized = sanitizeAvatar({ ...player.avatar, ...avatarInput });
    const oldSlot = player.avatar.slot;
    const newSlot = sanitized.slot;
    let slotChanged = false;
    let reclaimed: ReclaimedSlotEvent | undefined;
    const world = this.ensureWorld(player.roomId);

    if (newSlot !== oldSlot) {
      const isOwner = this.isOwnerAdminDiscordId(player.discordUserId);
      if (newSlot === 'ilkom_1' && this.hasConfiguredOwnerAdmin() && !isOwner) {
        return {
          ok: false,
          slot: newSlot,
          ownerNickname: 'Admin',
          message: 'Slot 👑 Ilkom 1 khusus untuk Admin pemilik ruangan.',
          occupiedSlots: this.getOccupiedSlots(player.roomId),
        };
      }
      if (newSlot === 'ilkom_1' && isOwner) {
        reclaimed = this.vacateSlotForOwnerAdmin(player.roomId, 'ilkom_1', socketId);
      }

      const ownerId = slotMap.get(newSlot);
      if (ownerId && ownerId !== socketId) {
        const owner = room.get(ownerId);
        const ownerNickname = owner?.nickname ?? 'pemain lain';
        return {
          ok: false,
          slot: newSlot,
          ownerNickname,
          message: `Slot ${SLOT_DISPLAY_NAMES[newSlot]} sudah dipakai oleh ${ownerNickname}.`,
          occupiedSlots: this.getOccupiedSlots(player.roomId),
        };
      }

      const oldVit = this.ensureSlotVitals(world, oldSlot);
      oldVit.hunger = player.hunger;
      oldVit.hygiene = player.hygiene;
      oldVit.sparkleTrail = player.sparkleTrail;

      if (slotMap.get(oldSlot) === socketId) {
        slotMap.delete(oldSlot);
      }
      slotMap.set(newSlot, socketId);
      const spawn = SLOT_SPAWN_SPOTS[newSlot];
      player.zoneId = 'apartment';
      player.x = roundCoord(spawn.x);
      player.y = roundCoord(spawn.y);
      player.direction = spawn.dir;
      player.state = 'idle';
      player.sleepBedId = null;
      player.seatId = null;
      player.heldItem = null;
      player.heldItemId = null;
      const newProg = this.ensureSlotProgress(world, newSlot);
      const newVitals = this.ensureSlotVitals(world, newSlot);
      player.level = newProg.level;
      player.exp = newProg.exp;
      player.coins = this.ensureSlotCoins(world, newSlot);
      player.hunger = newVitals.hunger;
      player.hygiene = newVitals.hygiene;
      player.onScooter = false;
      player.sparkleTrail = newProg.level >= 8 && newVitals.sparkleTrail !== false;
      slotChanged = true;
    }

    player.avatar = sanitized;
    player.lastUpdated = Date.now();
    if (player.discordUserId) {
      world.userProfiles[`dc_${player.discordUserId}`] = {
        slot: player.avatar.slot,
        avatar: { ...sanitized },
        nickname: player.nickname,
        updatedAt: Date.now(),
      };
    }
    this.markDirty();
    const inv = this.ensureSlotInventory(world, player.avatar.slot).map((it) => ({ ...it }));

    return {
      ok: true,
      player,
      slotChanged,
      occupiedSlots: this.getOccupiedSlots(player.roomId),
      inventory: inv,
      reclaimed,
    };
  }

  updateSpeaking(socketId: string, isSpeaking: boolean): PlayerState | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    player.isSpeaking = Boolean(isSpeaking);
    player.lastUpdated = Date.now();
    return player;
  }

  // =========================================================================
  // EKONOMI KOIN, SHIPPING BIN, TOKO DEKOR, HIAS KAMAR, AKUARIUM, MINIMARKET, & CLAW MACHINE
  // =========================================================================
  sellItem(
    socketId: string,
    itemId: ItemId,
    qty = 1,
    all = false
  ): {
    roomId: string;
    player: PlayerState;
    earned: number;
    soldQty: number;
    coins: number;
    inventory: InventoryItem[];
    economy: EconomyWorldState;
    floatText: string;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || !isValidItemId(itemId)) return null;
    const unitPrice = SERVER_SELL_PRICES[itemId];
    if (!unitPrice || unitPrice <= 0) return null;

    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const entry = bag.find((it) => it.itemId === itemId);
    if (!entry || entry.qty <= 0) return null;

    const soldQty = all ? entry.qty : Math.max(1, Math.min(entry.qty, Math.floor(qty)));
    this.removeFromInventory(bag, itemId, soldQty);
    if (player.heldItem === itemId && !bag.some((it) => it.itemId === itemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }

    const earned = unitPrice * soldQty;
    const nextCoins = this.ensureSlotCoins(w, player.avatar.slot) + earned;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    this.markDirty();

    const info = SERVER_ITEMS[itemId];
    return {
      roomId: player.roomId,
      player,
      earned,
      soldQty,
      coins: nextCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      floatText: `+${earned} 🪙`,
      notice: `🪙 ${player.nickname} menjual ${soldQty}x ${info.icon} ${info.name} (+${earned} koin)!`,
    };
  }

  sellAllProduce(socketId: string): {
    roomId: string;
    player: PlayerState;
    earned: number;
    soldCount: number;
    coins: number;
    inventory: InventoryItem[];
    economy: EconomyWorldState;
    floatText: string;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);

    let earned = 0;
    let soldCount = 0;
    for (let i = bag.length - 1; i >= 0; i--) {
      const it = bag[i];
      if (PRODUCE_SELL_ALL_SET.has(it.itemId)) {
        const unit = SERVER_SELL_PRICES[it.itemId] ?? 0;
        if (unit > 0) {
          earned += unit * it.qty;
          soldCount += it.qty;
          bag.splice(i, 1);
        }
      }
    }
    if (soldCount === 0) return null;

    if (player.heldItem && !bag.some((it) => it.itemId === player.heldItem)) {
      player.heldItem = null;
      player.heldItemId = null;
    }

    const nextCoins = this.ensureSlotCoins(w, player.avatar.slot) + earned;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    this.markDirty();

    return {
      roomId: player.roomId,
      player,
      earned,
      soldCount,
      coins: nextCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      floatText: `+${earned} 🪙`,
      notice: `🪙 ${player.nickname} menjual ${soldCount} hasil panen & ikan (+${earned} koin)!`,
    };
  }

  buyDecor(
    socketId: string,
    decorId: ShopDecorId
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coins: number;
        economy: EconomyWorldState;
        notice: string;
      }
    | null {
    const player = this.getPlayer(socketId);
    const rule = SERVER_DECOR_RULES[decorId];
    if (!player || !rule || !rule.shoppable) return null;

    const w = this.ensureWorld(player.roomId);
    const owned = this.ensureSlotOwnedDecor(w, player.avatar.slot);
    if (owned.includes(decorId)) {
      return { ok: false, message: `Kamu sudah memiliki ${rule.icon} ${rule.name}!` };
    }

    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (curCoins < rule.price) {
      return { ok: false, message: `Koin kurang! Butuh ${rule.price} 🪙 (koinmu ${curCoins} 🪙).` };
    }

    const nextCoins = curCoins - rule.price;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    owned.push(decorId);
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      coins: nextCoins,
      economy: cloneEconomyState(w.economy),
      notice: `🛋️ ${player.nickname} membeli ${rule.icon} ${rule.name} untuk kamarnya!`,
    };
  }

  setRoomDecor(
    socketId: string,
    anchorId: DecorAnchorId,
    decorId: DecorItemId | null
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        economy: EconomyWorldState;
        notice: string;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || !VALID_DECOR_ANCHORS.has(anchorId)) return null;

    const w = this.ensureWorld(player.roomId);
    const roomSlots = this.ensureSlotRoomDecor(w, player.avatar.slot);

    if (decorId === null) {
      delete roomSlots[anchorId];
      this.markDirty();
      return {
        ok: true,
        roomId: player.roomId,
        player,
        economy: cloneEconomyState(w.economy),
        notice: `🛋️ ${player.nickname} melepas dekorasi kamarnya.`,
      };
    }

    const rule = SERVER_DECOR_RULES[decorId];
    if (!rule) return null;
    if (!rule.anchors.includes(anchorId)) {
      return { ok: false, message: `${rule.name} tidak cocok dipasang di slot ini.` };
    }

    const owned = this.ensureSlotOwnedDecor(w, player.avatar.slot);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const ownsDecor =
      owned.includes(decorId) ||
      (RARE_PLUSHIE_SET.has(decorId as ItemId) && bag.some((it) => it.itemId === decorId && it.qty > 0));
    if (!ownsDecor) {
      return { ok: false, message: `Kamu belum memiliki ${rule.name}! Beli di Kafe atau menangkan dari Mesin Capit.` };
    }

    // Jika dekorasi ini sudah dipasang di anchor lain kamar yang sama, pindahkan saja (tidak dobel)
    for (const [k, v] of Object.entries(roomSlots) as Array<[DecorAnchorId, DecorItemId | undefined]>) {
      if (v === decorId && k !== anchorId) delete roomSlots[k];
    }
    roomSlots[anchorId] = decorId;
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      economy: cloneEconomyState(w.economy),
      notice: `✨ ${player.nickname} memasang ${rule.icon} ${rule.name} di kamarnya!`,
    };
  }

  addAquariumFish(
    socketId: string,
    fishItemId: AquariumFishId
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        fish: AquariumFishEntry;
        inventory: InventoryItem[];
        economy: EconomyWorldState;
        notice: string;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || !AQUARIUM_FISH_SET.has(fishItemId)) {
      return null;
    }
    const w = this.ensureWorld(player.roomId);
    const roomSlots = this.ensureSlotRoomDecor(w, player.avatar.slot);
    if (roomSlots.aquarium !== 'akuarium') {
      return { ok: false, message: 'Pasang Akuarium Mini di kamarmu dulu lewat Hias Kamar!' };
    }

    const tank = this.ensureSlotAquarium(w, player.avatar.slot);
    if (tank.length >= 3) {
      return { ok: false, message: 'Akuarium sudah penuh (maks 3 ikan)! Keluarkan 1 ikan dulu.' };
    }

    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.removeFromInventory(bag, fishItemId, 1)) {
      return { ok: false, message: 'Kamu tidak punya ikan tersebut di Tas Pribadi!' };
    }
    if (player.heldItem === fishItemId && !bag.some((it) => it.itemId === fishItemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }

    const info = SERVER_ITEMS[fishItemId];
    const rec = w.coLiving.fishingRecords.find((r) => r.catchId === fishItemId);
    const baseWeight =
      fishItemId === 'ikan_tuna'
        ? Math.round((5.0 + Math.random() * 8.5) * 10) / 10
        : fishItemId === 'cumi_cumi'
          ? Math.round((1.0 + Math.random() * 2.2) * 10) / 10
          : fishItemId === 'kepiting_merah'
            ? Math.round((0.9 + Math.random() * 1.6) * 10) / 10
            : fishItemId === 'kerang_mutiara'
              ? Math.round((0.4 + Math.random() * 0.6) * 10) / 10
              : fishItemId === 'ikan_nila'
                ? Math.round((1.3 + Math.random() * 2.8) * 10) / 10
                : fishItemId === 'ikan_mas'
                  ? Math.round((1.1 + Math.random() * 3.4) * 10) / 10
                  : Math.round((0.3 + Math.random() * 0.8) * 10) / 10;
    const fish: AquariumFishEntry = {
      id: `fish_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      catchId: fishItemId,
      label: info.name,
      weightKg: rec ? Math.max(baseWeight, rec.weightKg) : baseWeight,
      addedAt: Date.now(),
    };
    tank.push(fish);
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      fish,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      notice: `🐠 ${player.nickname} memasukkan ${info.icon} ${info.name} (${fish.weightKg} kg) ke Akuarium Mini!`,
    };
  }

  removeAquariumFish(
    socketId: string,
    fishUid: string
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        inventory: InventoryItem[];
        economy: EconomyWorldState;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || !fishUid) return null;
    const w = this.ensureWorld(player.roomId);
    const tank = this.ensureSlotAquarium(w, player.avatar.slot);
    const idx = tank.findIndex((f) => f.id === fishUid);
    if (idx === -1) return null;

    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const fish = tank[idx];
    if (!this.canAddToInventory(bag, fish.catchId)) {
      return { ok: false, message: 'Tas penuh! Kosongkan 1 slot dulu sebelum mengambil ikan dari Akuarium.' };
    }

    tank.splice(idx, 1);
    this.addToInventory(bag, fish.catchId, 1);
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
    };
  }

  buyGrocery(
    socketId: string,
    itemId: GroceryIngredientId,
    qty = 1
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coins: number;
        inventory: InventoryItem[];
        economy: EconomyWorldState;
        floatText: string;
        notice: string;
      }
    | null {
    const player = this.getPlayer(socketId);
    const unitPrice = SERVER_GROCERY_PRICES[itemId];
    if (!player || !unitPrice) return null;

    const safeQty = Math.max(1, Math.min(20, Math.floor(qty)));
    const totalCost = unitPrice * safeQty;
    const w = this.ensureWorld(player.roomId);
    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (curCoins < totalCost) {
      return { ok: false, message: `Koin kurang! Butuh ${totalCost} 🪙 (koinmu ${curCoins} 🪙).` };
    }

    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.canAddToInventory(bag, itemId)) {
      return { ok: false, message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' };
    }

    const nextCoins = curCoins - totalCost;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    this.addToInventory(bag, itemId, safeQty);
    this.markDirty();

    const info = SERVER_ITEMS[itemId];
    return {
      ok: true,
      roomId: player.roomId,
      player,
      coins: nextCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      floatText: `+${safeQty} ${info.icon} ${info.name}`,
      notice: `🏪 ${player.nickname} membeli ${safeQty}x ${info.icon} ${info.name} di Minimarket 24 Jam!`,
    };
  }

  startClawMachine(socketId: string):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        sessionId: string;
        coins: number;
        economy: EconomyWorldState;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (curCoins < CLAW_COST) {
      return { ok: false, message: `Koin kurang! Butuh ${CLAW_COST} 🪙 untuk main Mesin Capit (koinmu ${curCoins} 🪙).` };
    }

    const nextCoins = curCoins - CLAW_COST;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    this.markDirty();

    const now = Date.now();
    for (const [sid, s] of this.clawSessions.entries()) {
      if (s.expiresAt <= now) this.clawSessions.delete(sid);
    }
    const sessionId = `claw_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    this.clawSessions.set(sessionId, {
      playerId: player.id,
      roomId: player.roomId,
      expiresAt: now + 90_000,
    });

    return {
      ok: true,
      roomId: player.roomId,
      sessionId,
      coins: nextCoins,
      economy: cloneEconomyState(w.economy),
    };
  }

  resolveClawGrab(
    socketId: string,
    sessionId: string,
    success: boolean,
    prizeId?: RarePlushieId
  ): {
    roomId: string;
    player: PlayerState;
    success: boolean;
    prizeId?: RarePlushieId;
    prizeName?: string;
    icon?: string;
    coins: number;
    inventory?: InventoryItem[];
    economy: EconomyWorldState;
    expAward?: ExpAwardResult;
    notice?: string;
  } | null {
    const player = this.getPlayer(socketId);
    const sess = this.clawSessions.get(sessionId);
    if (!player || !sess || sess.playerId !== player.id) return null;
    this.clawSessions.delete(sessionId);
    if (sess.expiresAt <= Date.now()) return null;

    const w = this.ensureWorld(player.roomId);
    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (!success) {
      return {
        roomId: player.roomId,
        player,
        success: false,
        coins: curCoins,
        economy: cloneEconomyState(w.economy),
      };
    }

    const chosen: RarePlushieId =
      prizeId && RARE_PLUSHIE_LIST.includes(prizeId)
        ? prizeId
        : RARE_PLUSHIE_LIST[Math.floor(Math.random() * RARE_PLUSHIE_LIST.length)];
    const info = SERVER_ITEMS[chosen];
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    this.addToInventory(bag, chosen, 1);

    const owned = this.ensureSlotOwnedDecor(w, player.avatar.slot);
    if (!owned.includes(chosen)) owned.push(chosen);

    const expAward = this.awardExp(player.roomId, player, 15);
    this.markDirty();

    return {
      roomId: player.roomId,
      player,
      success: true,
      prizeId: chosen,
      prizeName: info.name,
      icon: info.icon,
      coins: curCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      expAward,
      notice: `🧸 JACKPOT! ${player.nickname} dapat ${info.icon} ${info.name} dari Mesin Capit!`,
    };
  }

  // =========================================================================
  // PANTAI (RAKIT 4 PENUMPANG) & HUTAN PINUS (FORAGING + KUNANG-KUNANG)
  // =========================================================================
  forageForestSpot(
    socketId: string,
    spotId: string
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        item: ServerItemInfo;
        inventory: InventoryItem[];
        nature: NatureWorldState;
        floatText: string;
        notice: string;
        expAward: ExpAwardResult;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || player.zoneId !== 'forest') return null;
    const w = this.ensureWorld(player.roomId);
    const spot = w.nature.forageSpots.find((s) => s.id === spotId && !s.picked);
    if (!spot) return null;

    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.canAddToInventory(bag, spot.itemId)) {
      return { ok: false, message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' };
    }

    spot.picked = true;
    spot.respawnAt = Date.now() + 120_000 + Math.floor(Math.random() * 60_000);
    this.addToInventory(bag, spot.itemId, 1);
    const item = SERVER_ITEMS[spot.itemId];
    const expAward = this.awardExp(player.roomId, player, 10);
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      item,
      inventory: bag.map((i) => ({ ...i })),
      nature: cloneNatureState(w.nature),
      floatText: `+1 ${item.icon} ${item.name}`,
      notice: `${item.icon} ${player.nickname} memetik ${item.name} di Hutan Pinus!`,
      expAward,
    };
  }

  catchForestFirefly(socketId: string):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        inventory: InventoryItem[];
        economy: EconomyWorldState;
        floatText: string;
        notice: string;
        expAward: ExpAwardResult;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || player.zoneId !== 'forest') return null;
    const now = Date.now();
    const last = this.fireflyCooldown.get(player.id) ?? 0;
    if (now - last < 8_000) {
      return { ok: false, message: 'Tunggu sebentar sebelum menangkap kunang-kunang lagi ✨' };
    }
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.canAddToInventory(bag, 'toples_kunang')) {
      return { ok: false, message: 'Tas penuh! Kosongkan 1 slot dulu.' };
    }

    this.fireflyCooldown.set(player.id, now);
    this.addToInventory(bag, 'toples_kunang', 1);
    const owned = this.ensureSlotOwnedDecor(w, player.avatar.slot);
    if (!owned.includes('toples_kunang')) owned.push('toples_kunang');
    const expAward = this.awardExp(player.roomId, player, 10);
    this.markDirty();

    return {
      ok: true,
      roomId: player.roomId,
      player,
      inventory: bag.map((i) => ({ ...i })),
      economy: cloneEconomyState(w.economy),
      floatText: '+1 ✨ Toples Kunang-Kunang',
      notice: `✨ ${player.nickname} menangkap Toples Kunang-Kunang Bercahaya! (Bisa dipasang di kamar!)`,
      expAward,
    };
  }

  boardBeachBoat(socketId: string): {
    roomId: string;
    player: PlayerState;
    seatIdx: number;
    nature: NatureWorldState;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || player.zoneId !== 'beach') return null;
    const w = this.ensureWorld(player.roomId);
    const seats = w.nature.boat.seats;

    let seatIdx = seats.indexOf(player.id);
    if (seatIdx === -1) {
      seatIdx = seats.findIndex((s) => s === null);
      if (seatIdx === -1) return null; // 4 kursi penuh
      seats[seatIdx] = player.id;
    }

    const off = BOAT_SEAT_OFFSETS[seatIdx];
    player.x = roundCoord(w.nature.boat.gx + off.dx);
    player.y = roundCoord(w.nature.boat.gy + off.dy);
    player.seatId = `beach_boat_${seatIdx}`;
    player.state = 'mode_relax';
    player.onScooter = false;
    player.lastUpdated = Date.now();

    return {
      roomId: player.roomId,
      player,
      seatIdx,
      nature: cloneNatureState(w.nature),
    };
  }

  leaveBeachBoat(socketId: string): {
    roomId: string;
    player: PlayerState;
    nature: NatureWorldState;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (!this.removePlayerFromBoat(w, player.id)) return null;

    const bx = w.nature.boat.gx;
    // Jika dekat dermaga, mendarat di dermaga; jika tidak, ke air laut dangkal terdekat!
    if (bx >= 13.5 && bx <= 20.5) {
      player.x = bx >= 17 ? 17.8 : 16.2;
      player.y = 20.4;
    } else {
      player.x = roundCoord(Math.max(5.5, Math.min(28.5, bx)));
      player.y = 17.8;
    }
    player.seatId = null;
    player.state = 'idle';
    player.lastUpdated = Date.now();

    return {
      roomId: player.roomId,
      player,
      nature: cloneNatureState(w.nature),
    };
  }

  moveBeachBoat(
    socketId: string,
    gx: number,
    gy: number,
    direction: Direction
  ): {
    roomId: string;
    nature: NatureWorldState;
    passengers: PlayerState[];
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || player.zoneId !== 'beach') return null;
    const w = this.ensureWorld(player.roomId);
    if (w.nature.boat.seats[0] !== player.id) return null;
    if (!Number.isFinite(gx) || !Number.isFinite(gy)) return null;

    const clampedX = roundCoord(Math.max(6.6, Math.min(27.4, gx)));
    const clampedY = roundCoord(Math.max(19.1, Math.min(23.9, gy)));
    // Jangan menabrak badan dermaga kayu
    if (clampedX >= 14.2 && clampedX <= 19.8 && clampedY <= 22.75) return null;

    w.nature.boat.gx = clampedX;
    w.nature.boat.gy = clampedY;
    if (VALID_DIRECTIONS.has(direction)) w.nature.boat.direction = direction;

    const passengers: PlayerState[] = [];
    const room = this.rooms.get(player.roomId);
    if (room) {
      w.nature.boat.seats.forEach((pid, idx) => {
        if (!pid) return;
        const pp = room.get(pid);
        if (!pp) {
          w.nature.boat.seats[idx] = null;
          return;
        }
        const off = BOAT_SEAT_OFFSETS[idx];
        pp.x = roundCoord(clampedX + off.dx);
        pp.y = roundCoord(clampedY + off.dy);
        pp.direction = w.nature.boat.direction;
        pp.lastUpdated = Date.now();
        passengers.push(pp);
      });
    }

    return {
      roomId: player.roomId,
      nature: cloneNatureState(w.nature),
      passengers,
    };
  }

  // =========================================================================
  // PASAR MALAM (19:00–03:00, JAJANAN, RING TOSS, KEMBANG API) & GUA KRISTAL RAHASIA
  // =========================================================================
  private evictClosedNightMarket(
    _roomId: string,
    w: RoomWorldRuntime,
    room: Map<string, PlayerState>
  ): PlayerState[] {
    if (isNightMarketScheduleOpen(w.gameMinutes, w.special.adminForceNightMarketOpen)) {
      return [];
    }
    const evicted: PlayerState[] = [];
    for (const p of room.values()) {
      if (p.zoneId === 'night_market') {
        p.zoneId = 'street';
        p.x = 28.6;
        p.y = 15.2;
        p.direction = 'down_left';
        p.state = 'idle';
        p.seatId = null;
        p.lastUpdated = Date.now();
        evicted.push(p);
      }
    }
    return evicted;
  }

  toggleAdminNightMarket(
    socketId: string,
    open: boolean
  ): {
    roomId: string;
    special: SpecialZonesState;
    evicted: PlayerState[];
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || !this.isPlayerAdmin(player)) return null;
    const w = this.ensureWorld(player.roomId);
    w.special.adminForceNightMarketOpen = Boolean(open);
    const room = this.rooms.get(player.roomId);
    const evicted = room ? this.evictClosedNightMarket(player.roomId, w, room) : [];
    this.markDirty();
    return {
      roomId: player.roomId,
      special: cloneSpecialState(w.special),
      evicted,
      notice: open
        ? `👑 Admin ${player.nickname} membuka Gerbang Pasar Malam (Mode Tes)! 🏮`
        : `👑 Admin ${player.nickname} mengembalikan jadwal normal Pasar Malam (19:00–03:00).`,
    };
  }

  discoverAndEnterCrystalCave(
    socketId: string,
    from: 'beach' | 'forest'
  ): {
    roomId: string;
    player: PlayerState;
    fromZoneId: WorldZoneId;
    firstTime: boolean;
    special: SpecialZonesState;
    nature: NatureWorldState;
    expAward: ExpAwardResult | null;
    notice?: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    if (from === 'beach' && player.zoneId !== 'beach') return null;
    if (from === 'forest' && player.zoneId !== 'forest') return null;
    const w = this.ensureWorld(player.roomId);
    this.removePlayerFromBoat(w, player.id);

    const firstTime = !w.special.crystalCaveDiscovered;
    let expAward: ExpAwardResult | null = null;
    if (firstTime) {
      w.special.crystalCaveDiscovered = true;
      w.special.discoveredBy = player.nickname;
      expAward = this.awardExp(player.roomId, player, 35);
    }

    const fromZoneId = player.zoneId;
    player.zoneId = 'crystal_cave';
    player.x = 14.0;
    player.y = 17.8;
    player.direction = 'up_right';
    player.state = 'idle';
    player.seatId = null;
    player.sleepBedId = null;
    player.fishingBobber = null;
    player.onScooter = false;
    player.lastUpdated = Date.now();
    this.markDirty();

    return {
      roomId: player.roomId,
      player,
      fromZoneId,
      firstTime,
      special: cloneSpecialState(w.special),
      nature: cloneNatureState(w.nature),
      expAward,
      notice: firstTime
        ? `💎 RAHASIA TERUNGKAP! ${player.nickname} menemukan Gua Kristal Rahasia! Kini terbuka di Peta Dunia!`
        : undefined,
    };
  }

  buyNightMarketSnack(
    socketId: string,
    snackId: NightMarketSnackId
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coins: number;
        inventory: InventoryItem[];
        economy: EconomyWorldState;
        floatText: string;
        notice: string;
      }
    | null {
    const player = this.getPlayer(socketId);
    const snack = SERVER_NIGHT_MARKET_SNACKS[snackId];
    if (!player || !snack) return null;
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.canAddToInventory(bag, snackId)) {
      return { ok: false, message: 'Tas penuh! Kosongkan 1 slot dulu.' };
    }
    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (curCoins < snack.price) {
      return { ok: false, message: `Koin tidak cukup! Butuh ${snack.price} 🪙 (Saldo: ${curCoins} 🪙).` };
    }
    const nextCoins = curCoins - snack.price;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    this.addToInventory(bag, snackId, 1);
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      player,
      coins: nextCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      floatText: `+1 ${snack.icon} ${snack.name}`,
      notice: `${snack.icon} ${player.nickname} jajan ${snack.name} di Pasar Malam!`,
    };
  }

  buyNightMarketToy(
    socketId: string,
    toyId: NightMarketToyId
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        player: PlayerState;
        coins: number;
        inventory: InventoryItem[];
        economy: EconomyWorldState;
        floatText: string;
        notice: string;
      }
    | null {
    const player = this.getPlayer(socketId);
    const toy = SERVER_NIGHT_MARKET_TOYS[toyId];
    if (!player || !toy) return null;
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.canAddToInventory(bag, toyId)) {
      return { ok: false, message: 'Tas penuh! Kosongkan 1 slot dulu.' };
    }
    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (curCoins < toy.price) {
      return { ok: false, message: `Koin tidak cukup! Butuh ${toy.price} 🪙 (Saldo: ${curCoins} 🪙).` };
    }
    const nextCoins = curCoins - toy.price;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    this.addToInventory(bag, toyId, 1);
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      player,
      coins: nextCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      floatText: `+1 ${toy.icon} ${toy.name}`,
      notice: `${toy.icon} ${player.nickname} membeli ${toy.name} di Pasar Malam!`,
    };
  }

  startRingToss(socketId: string):
    | { ok: false; message: string }
    | { ok: true; roomId: string; sessionId: string; coins: number; economy: EconomyWorldState }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    if (curCoins < RING_TOSS_COST) {
      return { ok: false, message: `Butuh ${RING_TOSS_COST} 🪙 untuk main Lempar Gelang!` };
    }
    const nextCoins = curCoins - RING_TOSS_COST;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    const sessionId = `rt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.ringTossSessions.set(sessionId, {
      playerId: player.id,
      roomId: player.roomId,
      expiresAt: Date.now() + 30_000,
    });
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      sessionId,
      coins: nextCoins,
      economy: cloneEconomyState(w.economy),
    };
  }

  resolveRingToss(
    socketId: string,
    sessionId: string,
    accuracy: number
  ): {
    roomId: string;
    player: PlayerState;
    tier: 'jackpot' | 'prize' | 'exp' | 'miss';
    coinsWon: number;
    prizeId?: NightMarketPlushieId;
    prizeName?: string;
    icon?: string;
    coins: number;
    inventory: InventoryItem[];
    economy: EconomyWorldState;
    expAward: ExpAwardResult | null;
    notice?: string;
  } | null {
    const player = this.getPlayer(socketId);
    const sess = this.ringTossSessions.get(sessionId);
    if (!player || !sess || sess.playerId !== player.id) return null;
    this.ringTossSessions.delete(sessionId);
    if (Date.now() > sess.expiresAt) return null;

    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    const acc = Math.max(0, Math.min(1, Number.isFinite(accuracy) ? accuracy : 0));

    if (acc >= 0.84) {
      const chosen = NIGHT_MARKET_PLUSHIES[Math.floor(Math.random() * NIGHT_MARKET_PLUSHIES.length)];
      const info = SERVER_ITEMS[chosen];
      if (this.canAddToInventory(bag, chosen)) this.addToInventory(bag, chosen, 1);
      const owned = this.ensureSlotOwnedDecor(w, player.avatar.slot);
      if (!owned.includes(chosen)) owned.push(chosen);
      const expAward = this.awardExp(player.roomId, player, 25);
      const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
      this.markDirty();
      return {
        roomId: player.roomId,
        player,
        tier: 'jackpot',
        coinsWon: 0,
        prizeId: chosen,
        prizeName: info.name,
        icon: info.icon,
        coins: curCoins,
        inventory: bag.map((it) => ({ ...it })),
        economy: cloneEconomyState(w.economy),
        expAward,
        notice: `🎯 JACKPOT Lempar Gelang! ${player.nickname} dapat ${info.icon} ${info.name} +25 EXP!`,
      };
    }

    if (acc >= 0.56) {
      const bonus = 30;
      const nextCoins = this.ensureSlotCoins(w, player.avatar.slot) + bonus;
      w.economy.coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      const expAward = this.awardExp(player.roomId, player, 25);
      this.markDirty();
      return {
        roomId: player.roomId,
        player,
        tier: 'prize',
        coinsWon: bonus,
        coins: nextCoins,
        inventory: bag.map((it) => ({ ...it })),
        economy: cloneEconomyState(w.economy),
        expAward,
        notice: `🎯 ${player.nickname} tepat sasaran Lempar Gelang! +${bonus} 🪙 & +25 EXP!`,
      };
    }

    if (acc >= 0.34) {
      const expAward = this.awardExp(player.roomId, player, 25);
      const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
      this.markDirty();
      return {
        roomId: player.roomId,
        player,
        tier: 'exp',
        coinsWon: 0,
        coins: curCoins,
        inventory: bag.map((it) => ({ ...it })),
        economy: cloneEconomyState(w.economy),
        expAward,
      };
    }

    const curCoins = this.ensureSlotCoins(w, player.avatar.slot);
    return {
      roomId: player.roomId,
      player,
      tier: 'miss',
      coinsWon: 0,
      coins: curCoins,
      inventory: bag.map((it) => ({ ...it })),
      economy: cloneEconomyState(w.economy),
      expAward: null,
    };
  }

  useOutdoorToy(
    socketId: string,
    itemId: NightMarketToyId,
    gx: number,
    gy: number
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        zoneId: WorldZoneId;
        player: PlayerState;
        itemId: NightMarketToyId;
        gx: number;
        gy: number;
        inventory: InventoryItem[];
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player || (itemId !== 'kembang_api' && itemId !== 'lentera_terbang')) return null;
    if (player.zoneId === 'crystal_cave') {
      return { ok: false, message: 'Tidak bisa menyalakan Kembang Api / Lentera di dalam gua tertutup!' };
    }
    const w = this.ensureWorld(player.roomId);
    const bag = this.ensureSlotInventory(w, player.avatar.slot);
    if (!this.removeFromInventory(bag, itemId, 1)) {
      return { ok: false, message: 'Stok habis! Beli lagi di Penjual Kembang Api Pasar Malam.' };
    }
    if (player.heldItem === itemId && !bag.some((it) => it.itemId === itemId)) {
      player.heldItem = null;
      player.heldItemId = null;
    }
    this.markDirty();
    return {
      ok: true,
      roomId: player.roomId,
      zoneId: player.zoneId,
      player,
      itemId,
      gx: Number.isFinite(gx) ? roundCoord(gx) : player.x,
      gy: Number.isFinite(gy) ? roundCoord(gy) : player.y,
      inventory: bag.map((it) => ({ ...it })),
    };
  }

  // =========================================================================
  // 4 MINI-GAME MULTIPLAYER: PETAK UMPET, TEBAK GAMBAR, BAND JAM, & BALAP SKUTER
  // =========================================================================
  startHideSeek(
    socketId: string,
    area: HideSeekArea,
    durationSec: 120 | 180
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        minigames: MinigameWorldState;
        relocated: Array<{ player: PlayerState; fromZoneId: WorldZoneId }>;
        notice: string;
      }
    | null {
    const starter = this.getPlayer(socketId);
    if (!starter) return null;
    const room = this.rooms.get(starter.roomId);
    if (!room || room.size < 2) {
      return { ok: false, message: 'Butuh minimal 2 pemain online untuk memulai Petak Umpet!' };
    }
    const w = this.ensureWorld(starter.roomId);
    if (w.hideSeek?.active) {
      return { ok: false, message: 'Petak Umpet sedang berlangsung! Tunggu selesai atau hentikan dulu.' };
    }

    const safeArea: HideSeekArea = area === 'all' ? 'all' : 'apartment';
    const safeDur: 120 | 180 = durationSec === 180 ? 180 : 120;
    const allPlayers = Array.from(room.values());
    const seeker = allPlayers[Math.floor(Math.random() * allPlayers.length)];
    const hiders = allPlayers.filter((p) => p.id !== seeker.id);

    const relocated: Array<{ player: PlayerState; fromZoneId: WorldZoneId }> = [];
    // Pindahkan Seeker ke tengah Lounge agar adil saat blindfold 15 detik, dan jika area 'apartment', tarik semua pemain ke apartemen!
    const seekerFrom = seeker.zoneId;
    seeker.zoneId = 'apartment';
    seeker.x = 23.0;
    seeker.y = 14.8;
    seeker.direction = 'down_right';
    seeker.state = 'idle';
    seeker.seatId = null;
    seeker.sleepBedId = null;
    seeker.onScooter = false;
    relocated.push({ player: seeker, fromZoneId: seekerFrom });

    if (safeArea === 'apartment') {
      hiders.forEach((h, idx) => {
        if (h.zoneId !== 'apartment') {
          const from = h.zoneId;
          h.zoneId = 'apartment';
          h.x = roundCoord(21.4 + (idx % 4) * 1.1);
          h.y = roundCoord(17.4 + Math.floor(idx / 4) * 0.9);
          h.direction = 'down_left';
          h.state = 'idle';
          h.seatId = null;
          h.sleepBedId = null;
          h.onScooter = false;
          relocated.push({ player: h, fromZoneId: from });
        }
      });
    }

    const now = Date.now();
    const hideEndsAt = now + 15_000;
    w.hideSeek = {
      active: true,
      phase: 'hiding',
      area: safeArea,
      durationSec: safeDur,
      startedByPlayerId: starter.id,
      startedByNickname: starter.nickname,
      seekerId: seeker.id,
      seekerNickname: seeker.nickname,
      hiderIds: hiders.map((h) => h.id),
      foundIds: [],
      startedAt: now,
      hideEndsAt,
      endsAt: hideEndsAt + safeDur * 1000,
      winner: null,
    };

    const areaLabel = safeArea === 'all' ? 'Seluruh Zona' : 'Apartemen Saja';
    return {
      ok: true,
      roomId: starter.roomId,
      minigames: cloneMinigames(w),
      relocated,
      notice: `🙈 PETAK UMPET DIMULAI (${areaLabel})! Pencari: ${seeker.nickname} — Cepat sembunyi (15 detik)!`,
    };
  }

  catchHideSeekPlayer(
    socketId: string,
    targetPlayerId: string
  ): {
    roomId: string;
    seeker: PlayerState;
    target: PlayerState;
    gameEnded: boolean;
    minigames: MinigameWorldState;
    notice: string;
    expAward?: ExpAwardResult;
    economy?: EconomyWorldState;
  } | null {
    const seeker = this.getPlayer(socketId);
    if (!seeker) return null;
    const w = this.ensureWorld(seeker.roomId);
    const hs = w.hideSeek;
    if (!hs || !hs.active || hs.phase !== 'seeking' || hs.seekerId !== seeker.id) return null;
    if (!hs.hiderIds.includes(targetPlayerId) || hs.foundIds.includes(targetPlayerId)) return null;

    const target = this.getRoomPlayer(seeker.roomId, targetPlayerId);
    if (!target || target.zoneId !== seeker.zoneId) return null;
    if (Math.hypot(target.x - seeker.x, target.y - seeker.y) > 3.2) return null;

    hs.foundIds.push(target.id);
    const remaining = hs.hiderIds.filter((id) => !hs.foundIds.includes(id));

    if (remaining.length === 0) {
      hs.active = false;
      hs.phase = 'ended';
      hs.winner = 'seeker';
      const nextCoins = this.ensureSlotCoins(w, seeker.avatar.slot) + 40;
      w.economy.coins[seeker.avatar.slot] = nextCoins;
      seeker.coins = nextCoins;
      const expAward = this.awardExp(seeker.roomId, seeker, 50);
      this.markDirty();
      return {
        roomId: seeker.roomId,
        seeker,
        target,
        gameEnded: true,
        minigames: cloneMinigames(w),
        notice: `🎉 ${seeker.nickname} menangkap ${target.nickname}! SEMUA TERTANGKAP — Pencari MENANG (+50 EXP, +40 🪙)!`,
        expAward,
        economy: cloneEconomyState(w.economy),
      };
    }

    return {
      roomId: seeker.roomId,
      seeker,
      target,
      gameEnded: false,
      minigames: cloneMinigames(w),
      notice: `👀 ${target.nickname} tertangkap oleh ${seeker.nickname}! Tersisa ${remaining.length} bersembunyi.`,
    };
  }

  stopHideSeek(
    socketId: string
  ): { ok: false; message: string } | { ok: true; roomId: string; minigames: MinigameWorldState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (!w.hideSeek?.active) return null;
    if (w.hideSeek.startedByPlayerId !== player.id && !this.isPlayerAdmin(player)) {
      return { ok: false, message: 'Hanya pemulai game atau Admin [ILKOM 1] yang dapat menghentikan Petak Umpet.' };
    }
    w.hideSeek.active = false;
    w.hideSeek.phase = 'ended';
    w.hideSeek.winner = null;
    return {
      ok: true,
      roomId: player.roomId,
      minigames: cloneMinigames(w),
      notice: `⏹️ Petak Umpet dihentikan oleh ${player.nickname}.`,
    };
  }

  startGarticRound(
    socketId: string
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        drawerId: string;
        secretWord: string;
        category: string;
        roundId: string;
        whiteboardGrid: string;
        minigames: MinigameWorldState;
        notice: string;
      }
    | null {
    const caller = this.getPlayer(socketId);
    if (!caller) return null;
    const room = this.rooms.get(caller.roomId);
    if (!room || room.size < 2) {
      return { ok: false, message: 'Butuh minimal 2 pemain online untuk main Tebak Gambar!' };
    }
    const w = this.ensureWorld(caller.roomId);
    const players = Array.from(room.values());
    const nextCursor = w.gartic ? (w.gartic.drawerCursor + 1) % players.length : 0;
    const drawer = players[nextCursor] ?? caller;

    const entry = GARTIC_WORD_BANK[Math.floor(Math.random() * GARTIC_WORD_BANK.length)];
    const now = Date.now();
    const roundId = `gr_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

    // Bersihkan papan tulis untuk ronde baru
    w.whiteboardHistory = [];
    w.social.whiteboardGrid = createEmptyWhiteboard();

    w.gartic = {
      active: true,
      roundId,
      drawerId: drawer.id,
      drawerNickname: drawer.nickname,
      maskedWord: maskSecretWord(entry.word),
      wordLength: entry.word.replace(/\s/g, '').length,
      category: entry.category,
      endsAt: now + 60_000,
      guessedPlayerIds: [],
      lastRevealedWord: null,
      feed: [
        {
          id: `gf_start_${now}`,
          nickname: 'Sistem',
          text: `🎨 Ronde baru! ${drawer.nickname} menggambar (${entry.category}, ${entry.word.replace(/\s/g, '').length} huruf).`,
          correct: false,
          system: true,
          timestamp: now,
        },
      ],
      secretWord: entry.word,
      drawerCursor: nextCursor,
    };
    this.markDirty();

    return {
      ok: true,
      roomId: caller.roomId,
      drawerId: drawer.id,
      secretWord: entry.word,
      category: entry.category,
      roundId,
      whiteboardGrid: w.social.whiteboardGrid,
      minigames: cloneMinigames(w),
      notice: `🎨 Tebak Gambar dimulai! ${drawer.nickname} sedang menggambar (60 detik)!`,
    };
  }

  submitGarticGuess(
    socketId: string,
    rawText: string,
    fromChat = false
  ):
    | {
        matched: true;
        roomId: string;
        guesser: PlayerState;
        roundEnded: boolean;
        minigames: MinigameWorldState;
        notice: string;
        expAwards: ExpAwardResult[];
        economy: EconomyWorldState;
      }
    | {
        matched: false;
        roomId: string;
        minigames: MinigameWorldState;
      }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const g = w.gartic;
    if (!g || !g.active) return null;

    const clean = typeof rawText === 'string' ? rawText.trim().replace(/\s+/g, ' ').slice(0, 64) : '';
    if (!clean) return null;

    const normGuess = normalizeGuessText(clean);
    const normSecret = normalizeGuessText(g.secretWord);

    // Jangan biarkan penggambar membocorkan kata rahasia lewat chat
    if (player.id === g.drawerId) {
      if (fromChat && normGuess.includes(normSecret) && normSecret.length >= 2) {
        return { matched: false, roomId: player.roomId, minigames: cloneMinigames(w) };
      }
      return null;
    }

    // Jika pemain sudah menebak benar sebelumnya & mengirim jawaban lagi di chat, tahan agar tidak bocor
    if (g.guessedPlayerIds.includes(player.id)) {
      if (normGuess === normSecret) {
        return { matched: false, roomId: player.roomId, minigames: cloneMinigames(w) };
      }
      return null;
    }

    const now = Date.now();
    if (normGuess === normSecret) {
      const isFirstCorrect = g.guessedPlayerIds.length === 0;
      g.guessedPlayerIds.push(player.id);

      const nextCoins = this.ensureSlotCoins(w, player.avatar.slot) + 20;
      w.economy.coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      const expAwards: ExpAwardResult[] = [this.awardExp(player.roomId, player, 25)];

      if (isFirstCorrect) {
        const drawer = this.getRoomPlayer(player.roomId, g.drawerId);
        if (drawer) {
          expAwards.push(this.awardExp(player.roomId, drawer, 10));
        }
      }

      g.feed.push({
        id: `gf_${now}_${Math.random().toString(36).slice(2, 5)}`,
        nickname: player.nickname,
        text: `🎉 ${player.nickname} berhasil menebak dengan benar! (+25 EXP, +20 🪙)`,
        correct: true,
        timestamp: now,
      });
      if (g.feed.length > 18) g.feed.splice(0, g.feed.length - 18);

      const room = this.rooms.get(player.roomId);
      const nonDrawers = room ? Array.from(room.values()).filter((p) => p.id !== g.drawerId) : [];
      const roundEnded = nonDrawers.length > 0 && nonDrawers.every((p) => g.guessedPlayerIds.includes(p.id));
      if (roundEnded) {
        g.active = false;
        g.lastRevealedWord = g.secretWord;
        g.feed.push({
          id: `gf_end_${now}`,
          nickname: 'Sistem',
          text: `🏆 Semua menebak benar! Kata rahasia: "${g.secretWord.toUpperCase()}".`,
          correct: true,
          system: true,
          timestamp: now,
        });
      }

      this.markDirty();
      return {
        matched: true,
        roomId: player.roomId,
        guesser: player,
        roundEnded,
        minigames: cloneMinigames(w),
        notice: `🎉 ${player.nickname} berhasil menebak dengan benar! (+25 EXP, +20 🪙)`,
        expAwards,
        economy: cloneEconomyState(w.economy),
      };
    }

    // Jika dari Mini Chat dan salah -> kembalikan null agar tetap tampil sebagai balon chat normal!
    if (fromChat) return null;

    g.feed.push({
      id: `gf_${now}_${Math.random().toString(36).slice(2, 5)}`,
      nickname: player.nickname,
      text: clean,
      correct: false,
      timestamp: now,
    });
    if (g.feed.length > 18) g.feed.splice(0, g.feed.length - 18);
    return {
      matched: false,
      roomId: player.roomId,
      minigames: cloneMinigames(w),
    };
  }

  stopGartic(
    socketId: string
  ): { roomId: string; minigames: MinigameWorldState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (!w.gartic?.active) return null;
    if (w.gartic.drawerId !== player.id && !this.isPlayerAdmin(player)) return null;
    const revealed = w.gartic.secretWord;
    w.gartic.active = false;
    w.gartic.lastRevealedWord = revealed;
    return {
      roomId: player.roomId,
      minigames: cloneMinigames(w),
      notice: `⏹️ Tebak Gambar dihentikan oleh ${player.nickname} (Kata: ${revealed.toUpperCase()}).`,
    };
  }

  startRace(
    socketId: string,
    trackId: RaceTrackId,
    mode: 'solo' | 'multi'
  ):
    | { ok: false; message: string }
    | {
        ok: true;
        roomId: string;
        trackId: RaceTrackId;
        race: ActiveRaceState;
        participants: PlayerState[];
        minigames: MinigameWorldState;
        notice: string;
      }
    | null {
    const starter = this.getPlayer(socketId);
    if (!starter || (trackId !== 'street' && trackId !== 'beach')) return null;
    if (starter.zoneId !== trackId) {
      return { ok: false, message: 'Kamu harus berada di zona sirkuit untuk memulai balap!' };
    }
    const w = this.ensureWorld(starter.roomId);
    const spot = RACE_START_SPOTS[trackId];
    const room = this.rooms.get(starter.roomId);
    if (!room) return null;

    const racers: PlayerState[] = [starter];
    if (mode === 'multi') {
      for (const p of room.values()) {
        if (p.id === starter.id || p.zoneId !== trackId) continue;
        if (Math.hypot(p.x - spot.gx, p.y - spot.gy) <= 6.5) {
          racers.push(p);
        }
      }
    }

    const now = Date.now();
    const countdownEndsAt = now + 3200;
    const raceId = `rc_${trackId}_${now.toString(36)}`;

    racers.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      p.x = roundCoord(spot.gx - row * 0.9);
      p.y = roundCoord(spot.gy + (col === 0 ? -0.45 : 0.45));
      p.direction = spot.direction;
      p.state = 'scooter';
      p.seatId = null;
      p.sleepBedId = null;
      p.fishingBobber = null;
      p.onScooter = true; // Auto-pinjam skuter balap walau Lv. 1!
      p.lastUpdated = now;
    });

    const race: ActiveRaceState = {
      raceId,
      trackId,
      mode,
      startedByNickname: starter.nickname,
      participantIds: racers.map((r) => r.id),
      countdownEndsAt,
      startedAt: countdownEndsAt,
      finished: [],
    };
    w.activeRaces[trackId] = race;

    const trackName = trackId === 'street' ? 'Sirkuit Jalan Kompleks' : 'Sirkuit Pesisir Pantai';
    const modeLabel = mode === 'multi' && racers.length > 1 ? `Balap Bareng (${racers.length} pembalap)` : 'Solo Time-Trial';
    return {
      ok: true,
      roomId: starter.roomId,
      trackId,
      race,
      participants: racers,
      minigames: cloneMinigames(w),
      notice: `🏁 ${modeLabel} dimulai di ${trackName}! Siap-siap 3-2-1-GO!`,
    };
  }

  finishRace(
    socketId: string,
    trackId: RaceTrackId,
    raceId: string,
    rawTimeMs: number
  ): {
    roomId: string;
    player: PlayerState;
    trackId: RaceTrackId;
    timeMs: number;
    madeTop5: boolean;
    minigames: MinigameWorldState;
    expAward: ExpAwardResult;
    economy: EconomyWorldState;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player || (trackId !== 'street' && trackId !== 'beach')) return null;
    const w = this.ensureWorld(player.roomId);
    const race = w.activeRaces[trackId];
    if (!race || race.raceId !== raceId || !race.participantIds.includes(player.id)) return null;
    if (race.finished.some((f) => f.playerId === player.id)) return null;

    const now = Date.now();
    const serverElapsed = Math.max(4000, now - race.startedAt);
    const timeMs =
      Number.isFinite(rawTimeMs) && rawTimeMs >= 4000 && rawTimeMs <= 600_000
        ? Math.max(Math.round(rawTimeMs), Math.round(serverElapsed * 0.7))
        : serverElapsed;

    race.finished.push({
      playerId: player.id,
      nickname: player.nickname,
      timeMs,
    });

    const lb = w.raceLeaderboards[trackId];
    const newEntry: RaceLeaderboardEntry = {
      nickname: player.nickname,
      slot: player.avatar.slot,
      timeMs,
      recordedAt: now,
    };
    const merged = [...lb, newEntry].sort((a, b) => a.timeMs - b.timeMs).slice(0, 5);
    const madeTop5 = merged.includes(newEntry);
    w.raceLeaderboards[trackId] = merged;

    // Jika seluruh pembalap selesai, bersihkan activeRace
    if (race.participantIds.every((id) => race.finished.some((f) => f.playerId === id))) {
      delete w.activeRaces[trackId];
    }

    // Jika pemain belum Lv. 2, kembalikan skuter pinjaman saat finish
    if (player.level < 2) {
      player.onScooter = false;
      player.state = 'idle';
    }

    const coinReward = madeTop5 ? 50 : 30;
    const nextCoins = this.ensureSlotCoins(w, player.avatar.slot) + coinReward;
    w.economy.coins[player.avatar.slot] = nextCoins;
    player.coins = nextCoins;
    const expAward = this.awardExp(player.roomId, player, 35);
    this.markDirty();

    const formatted = formatRaceTimeServer(timeMs);
    const trackLabel = trackId === 'street' ? 'Jalan Kompleks' : 'Pantai';
    return {
      roomId: player.roomId,
      player,
      trackId,
      timeMs,
      madeTop5,
      minigames: cloneMinigames(w),
      expAward,
      economy: cloneEconomyState(w.economy),
      notice: madeTop5
        ? `🏆 REKOR TOP 5! ${player.nickname} finish Sirkuit ${trackLabel} dalam ${formatted}! (+35 EXP, +${coinReward} 🪙)`
        : `🏁 ${player.nickname} finish Sirkuit ${trackLabel} dalam ${formatted}! (+35 EXP, +${coinReward} 🪙)`,
    };
  }

  cancelRace(
    socketId: string,
    trackId: RaceTrackId
  ): { roomId: string; player: PlayerState; minigames: MinigameWorldState } | null {
    const player = this.getPlayer(socketId);
    if (!player || (trackId !== 'street' && trackId !== 'beach')) return null;
    const w = this.ensureWorld(player.roomId);
    const race = w.activeRaces[trackId];
    if (!race || !race.participantIds.includes(player.id)) return null;

    race.participantIds = race.participantIds.filter((id) => id !== player.id);
    if (
      race.participantIds.length === 0 ||
      race.participantIds.every((id) => race.finished.some((f) => f.playerId === id))
    ) {
      delete w.activeRaces[trackId];
    }
    if (player.level < 2) {
      player.onScooter = false;
      player.state = 'idle';
    }
    return {
      roomId: player.roomId,
      player,
      minigames: cloneMinigames(w),
    };
  }

  // =========================================================================
  // MINI-GAME BARU: 💣 SAMBUNG KATA BOM (WORD CHAIN BOMB)
  // =========================================================================
  private findNextAliveWordChainIdx(wc: WordChainRuntime, fromIdx: number): number {
    const n = wc.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (fromIdx + step) % n;
      if (!wc.players[idx].eliminated) return idx;
    }
    return fromIdx;
  }

  private recordWordChainStreak(
    w: RoomWorldRuntime,
    entry: WordChainRecordEntry
  ): boolean {
    if (entry.streak < 3) return false;
    const merged = [...w.wordChainRecords, entry]
      .sort((a, b) => b.streak - a.streak || a.recordedAt - b.recordedAt)
      .slice(0, 5);
    const madeTop = merged.includes(entry);
    w.wordChainRecords = merged;
    return madeTop;
  }

  private finishWordChainRound(
    roomId: string,
    w: RoomWorldRuntime,
    room: Map<string, PlayerState>,
    winner: WordChainPlayerState | null,
    now: number
  ): { notice: string; expAwards: ExpAwardResult[]; econChanged: boolean } {
    const wc = w.wordChain!;
    wc.active = false;
    const expAwards: ExpAwardResult[] = [];
    let econChanged = false;

    if (wc.isSolo) {
      const soloP = wc.players[0];
      const streak = wc.totalChain;
      wc.winnerNickname = streak >= 5 ? soloP.nickname : null;
      const liveP = room.get(soloP.playerId);
      if (liveP) {
        const expAmt = streak >= 15 ? 40 : streak >= 5 ? 20 : 5;
        const coinAmt = streak >= 15 ? 35 : streak >= 5 ? 15 : 0;
        if (coinAmt > 0) {
          const nextCoins = this.ensureSlotCoins(w, liveP.avatar.slot) + coinAmt;
          w.economy.coins[liveP.avatar.slot] = nextCoins;
          liveP.coins = nextCoins;
          econChanged = true;
        }
        expAwards.push(this.awardExp(roomId, liveP, expAmt));
      }
      const madeTop = this.recordWordChainStreak(w, {
        nickname: soloP.nickname,
        slot: soloP.slot,
        streak,
        mode: wc.mode,
        recordedAt: now,
      });
      const summary = madeTop
        ? `🏆 REKOR BARU! ${soloP.nickname} bertahan ${streak} kata di Sambung Kata Bom!`
        : `💥 Latihan Sambung Kata ${soloP.nickname} selesai (${streak} kata)!`;
      wc.lastEvent = { kind: 'win', text: summary, playerId: soloP.playerId, timestamp: now };
      this.markDirty();
      return { notice: summary, expAwards, econChanged };
    }

    wc.winnerNickname = winner?.nickname ?? null;
    if (winner) {
      const winPlayer = room.get(winner.playerId);
      if (winPlayer) {
        const nextCoins = this.ensureSlotCoins(w, winPlayer.avatar.slot) + 45;
        w.economy.coins[winPlayer.avatar.slot] = nextCoins;
        winPlayer.coins = nextCoins;
        econChanged = true;
        expAwards.push(this.awardExp(roomId, winPlayer, 50));
      }
    }
    for (const wp of wc.players) {
      if (winner && wp.playerId === winner.playerId) continue;
      if (wp.wordsCount < 2) continue;
      const liveP = room.get(wp.playerId);
      if (!liveP) continue;
      const nextCoins = this.ensureSlotCoins(w, liveP.avatar.slot) + 15;
      w.economy.coins[liveP.avatar.slot] = nextCoins;
      liveP.coins = nextCoins;
      econChanged = true;
      expAwards.push(this.awardExp(roomId, liveP, 15));
    }

    // Catat pencetak kata terbanyak (atau pemenang) ke Top 5 Rekor
    const best = [...wc.players].sort((a, b) => b.wordsCount - a.wordsCount)[0];
    if (best && best.wordsCount >= 3) {
      this.recordWordChainStreak(w, {
        nickname: best.nickname,
        slot: best.slot,
        streak: best.wordsCount,
        mode: wc.mode,
        recordedAt: now,
      });
    }

    const summary = winner
      ? `🏆 ${winner.nickname} MENANG Sambung Kata Bom (${wc.totalChain} rantai kata)! (+50 EXP, +45 🪙)`
      : `💥 Ronde Sambung Kata Bom berakhir (${wc.totalChain} kata)!`;
    wc.lastEvent = { kind: 'win', text: summary, playerId: winner?.playerId, timestamp: now };
    this.markDirty();
    return { notice: summary, expAwards, econChanged };
  }

  private handleWordChainTimeout(
    roomId: string,
    w: RoomWorldRuntime,
    room: Map<string, PlayerState>,
    now: number
  ): { notice: string; expAwards: ExpAwardResult[]; economy?: EconomyWorldState } | null {
    const wc = w.wordChain;
    if (!wc || !wc.active) return null;
    const victim = wc.players[wc.currentTurnIndex];
    if (!victim) {
      wc.active = false;
      return null;
    }

    victim.lives = Math.max(0, victim.lives - 1);
    if (victim.lives === 0) victim.eliminated = true;

    const alive = wc.players.filter((p) => !p.eliminated);
    if ((wc.isSolo && victim.eliminated) || (!wc.isSolo && alive.length <= 1)) {
      const fin = this.finishWordChainRound(roomId, w, room, alive[0] ?? null, now);
      return {
        notice: fin.notice,
        expAwards: fin.expAwards,
        economy: fin.econChanged ? cloneEconomyState(w.economy) : undefined,
      };
    }

    // Lanjut ronde: reset huruf/suku kata segar agar tidak macet
    const fresh = pickStarterForMode(wc.mode);
    if (wc.mode === 'last_letter') {
      const unusedStarter = WORD_CHAIN_STARTERS.find((sw) => !wc.usedWords.has(sw)) ?? fresh.word;
      wc.currentWord = unusedStarter;
      wc.usedWords.add(unusedStarter);
      wc.currentPrompt = unusedStarter.slice(-1);
    } else {
      wc.currentWord = '';
      wc.currentPrompt = fresh.prompt;
    }

    if (!wc.isSolo) {
      wc.currentTurnIndex = this.findNextAliveWordChainIdx(wc, wc.currentTurnIndex);
    }
    wc.turnEndsAt = now + wc.turnDurationMs;
    const boomMsg = victim.eliminated
      ? `💥 BOOM! ${victim.nickname} GUGUR! Giliran ${wc.players[wc.currentTurnIndex].nickname}!`
      : `💥 BOOM! ${victim.nickname} kehilangan 1 nyawa (sisa ${victim.lives} ❤️)!`;
    wc.lastEvent = { kind: 'boom', text: boomMsg, playerId: victim.playerId, timestamp: now };
    return { notice: boomMsg, expAwards: [] };
  }

  startWordChain(
    socketId: string,
    mode: WordChainMode,
    solo = false
  ):
    | { ok: false; message: string }
    | { ok: true; roomId: string; minigames: MinigameWorldState; notice: string }
    | null {
    const starter = this.getPlayer(socketId);
    if (!starter) return null;
    const room = this.rooms.get(starter.roomId);
    if (!room) return null;
    const w = this.ensureWorld(starter.roomId);
    if (w.wordChain?.active) {
      return { ok: false, message: 'Ronde Sambung Kata Bom sedang berlangsung!' };
    }

    const safeMode: WordChainMode = mode === 'syllable' ? 'syllable' : 'last_letter';
    const isSolo = Boolean(solo);
    const allOnline = Array.from(room.values());
    if (!isSolo && allOnline.length < 2) {
      return {
        ok: false,
        message: 'Butuh minimal 2 pemain online untuk Multiplayer! Coba mode Latihan Solo.',
      };
    }

    const participants = isSolo ? [starter] : [...allOnline].sort(() => Math.random() - 0.5);
    const wcPlayers: WordChainPlayerState[] = participants.map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      slot: p.avatar.slot,
      lives: 3,
      wordsCount: 0,
      eliminated: false,
    }));

    const init = pickStarterForMode(safeMode);
    const usedWords = new Set<string>();
    if (init.word) usedWords.add(init.word);
    const now = Date.now();
    const turnDurationMs = 12_000;

    w.wordChain = {
      active: true,
      roundId: `wc_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      mode: safeMode,
      isSolo,
      startedByPlayerId: starter.id,
      startedByNickname: starter.nickname,
      players: wcPlayers,
      currentTurnIndex: 0,
      currentWord: init.word,
      currentPrompt: init.prompt,
      turnDurationMs,
      turnEndsAt: now + turnDurationMs,
      totalChain: 0,
      history: init.word
        ? [{ word: init.word, nickname: 'Mulai', prompt: init.prompt, timestamp: now, isDict: true }]
        : [],
      lastEvent: {
        kind: 'start',
        text: isSolo
          ? `💣 Latihan Sambung Kata Bom dimulai oleh ${starter.nickname}!`
          : `💣 SAMBUNG KATA BOM dimulai (${wcPlayers.length} pemain)! Giliran ${wcPlayers[0].nickname}!`,
        playerId: wcPlayers[0].playerId,
        timestamp: now,
      },
      winnerNickname: null,
      usedWords,
    };

    return {
      ok: true,
      roomId: starter.roomId,
      minigames: cloneMinigames(w),
      notice: w.wordChain.lastEvent!.text,
    };
  }

  submitWordChain(
    socketId: string,
    rawWord: string
  ):
    | { ok: false; reason: string }
    | { ok: true; roomId: string; minigames: MinigameWorldState }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    const wc = w.wordChain;
    if (!wc || !wc.active) return null;
    const activeP = wc.players[wc.currentTurnIndex];
    if (!activeP || activeP.playerId !== player.id || activeP.eliminated) {
      return { ok: false, reason: 'Belum giliranmu!' };
    }

    const val = validateWordChainSubmission(rawWord, wc.mode, wc.currentPrompt, wc.usedWords);
    if (!val.ok) {
      return { ok: false, reason: val.reason };
    }

    const now = Date.now();
    wc.usedWords.add(val.word);
    activeP.wordsCount += 1;
    wc.totalChain += 1;
    wc.currentWord = val.word;
    wc.currentPrompt = val.nextPrompt;
    wc.turnDurationMs = Math.max(5000, 12_000 - Math.floor(wc.totalChain / 3) * 1000);
    wc.history.push({
      word: val.word,
      nickname: player.nickname,
      prompt: val.nextPrompt,
      timestamp: now,
      isDict: val.isDict,
    });
    if (wc.history.length > 14) wc.history.splice(0, wc.history.length - 14);

    if (!wc.isSolo) {
      wc.currentTurnIndex = this.findNextAliveWordChainIdx(wc, wc.currentTurnIndex);
    }
    wc.turnEndsAt = now + wc.turnDurationMs;
    wc.lastEvent = {
      kind: 'accept',
      text: `✅ ${player.nickname}: ${val.word.toUpperCase()}!`,
      playerId: player.id,
      timestamp: now,
    };

    return {
      ok: true,
      roomId: player.roomId,
      minigames: cloneMinigames(w),
    };
  }

  stopWordChain(
    socketId: string
  ):
    | { ok: false; message: string }
    | { ok: true; roomId: string; minigames: MinigameWorldState; notice: string }
    | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const w = this.ensureWorld(player.roomId);
    if (!w.wordChain?.active) return null;
    if (w.wordChain.startedByPlayerId !== player.id && !this.isPlayerAdmin(player)) {
      return {
        ok: false,
        message: 'Hanya pemulai game atau Admin [ILKOM 1] yang dapat menghentikan Sambung Kata Bom.',
      };
    }
    w.wordChain.active = false;
    w.wordChain.lastEvent = {
      kind: 'boom',
      text: `⏹️ Sambung Kata Bom dihentikan oleh ${player.nickname}.`,
      timestamp: Date.now(),
    };
    return {
      ok: true,
      roomId: player.roomId,
      minigames: cloneMinigames(w),
      notice: w.wordChain.lastEvent.text,
    };
  }

  getStats(): { roomCount: number; playerCount: number } {
    let playerCount = 0;
    for (const room of this.rooms.values()) {
      playerCount += room.size;
    }
    return {
      roomCount: this.rooms.size,
      playerCount,
    };
  }
}
