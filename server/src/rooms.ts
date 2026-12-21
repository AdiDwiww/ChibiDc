import {
  flushWorldStateNow,
  loadPersistedWorldState,
  scheduleWorldStateSave,
  type WorldStateSnapshot,
} from './persistence.js';
import type {
  AvatarConfig,
  CatBehavior,
  CatId,
  CatState,
  CharacterState,
  ChickenState,
  CoLivingState,
  CookedDishEntry,
  CropId,
  DiningTableSlot,
  Direction,
  FishCatchId,
  FishingRecordEntry,
  GameClockState,
  HairStyle,
  HeadAccessory,
  IngredientId,
  InventoryItem,
  ItemId,
  OccupiedSlotsMap,
  OutfitStyle,
  PersistedRoomData,
  PlayerState,
  RecipeId,
  SleepVoteState,
  SlotId,
  SlotProgressState,
  SocialActionKind,
  WeatherMode,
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
]);

export const RAW_FISH_SET = new Set<ItemId>(['ikan_nila', 'ikan_mas', 'udang']);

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
  sepatu_bot: { id: 'sepatu_bot', name: 'Sepatu Bot Tua', icon: '👢' },
  mie_telur: { id: 'mie_telur', name: 'Mie Telur Hangat', icon: '🍜', edible: true, hungerRestore: 42, isCookedDish: true },
  nasi_goreng: { id: 'nasi_goreng', name: 'Nasi Goreng Pedas', icon: '🍛', edible: true, hungerRestore: 58, isCookedDish: true },
  ikan_bakar: { id: 'ikan_bakar', name: 'Ikan Bakar Kecap', icon: '🐟', edible: true, hungerRestore: 56, isCookedDish: true },
  sup_ikan: { id: 'sup_ikan', name: 'Sup Ikan Tomat', icon: '🍲', edible: true, hungerRestore: 65, isCookedDish: true },
  udang_mentega: { id: 'udang_mentega', name: 'Udang Goreng Mentega', icon: '🍤', edible: true, hungerRestore: 52, isCookedDish: true },
  smoothie_stroberi: { id: 'smoothie_stroberi', name: 'Smoothie Stroberi', icon: '🍓', edible: true, hungerRestore: 38, isCookedDish: true },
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
};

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

interface RoomWorldRuntime {
  coLiving: CoLivingState;
  lastStapleRestockAt: number;
  gameDay: number;
  gameMinutes: number; // 0..1439
  weather: WeatherMode;
  cats: CatRuntime[];
  inventories: Partial<Record<SlotId, InventoryItem[]>>;
  progress: Partial<Record<SlotId, SlotProgressState>>;
  sleepCountdownEndsAt: number | null;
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

export type JoinRoomResult =
  | {
      ok: true;
      player: PlayerState;
      players: PlayerState[];
      occupiedSlots: OccupiedSlotsMap;
      inventory: InventoryItem[];
      clock: GameClockState;
      sleepVote: SleepVoteState;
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

  constructor() {
    const loaded = loadPersistedWorldState();
    for (const [roomId, saved] of Object.entries(loaded)) {
      const base = createInitialCoLiving();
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
      this.worlds.set(roomId, {
        coLiving: mergedCo,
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
        sleepCountdownEndsAt: null,
      });
    }
  }

  private exportSnapshot = (): WorldStateSnapshot => {
    const out: WorldStateSnapshot = {};
    for (const [roomId, w] of this.worlds.entries()) {
      out[roomId] = {
        coLiving: cloneCoLiving(w.coLiving),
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
        lastStapleRestockAt: Date.now(),
        gameDay: 1,
        gameMinutes: 540, // 09:00 Pagi
        weather: 'clear',
        cats: createInitialCats(),
        inventories: {},
        progress: {},
        sleepCountdownEndsAt: null,
      };
      this.worlds.set(roomId, w);
    }
    return w;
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

  /** Tick tiap 1 detik nyata: majukan Jam Game (+1 menit game), bersihkan piring kosong > 45 dtk, & cek Sleep Skip 5 detik! */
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

        // Bangunkan seluruh pemain ke samping kasurnya + beri +20 EXP!
        const wokenPlayers: Array<{ playerId: string; x: number; y: number }> = [];
        const expAwards: ExpAwardResult[] = [];
        for (const p of room.values()) {
          const bedId = p.sleepBedId ?? p.avatar.slot;
          const wake = BED_WAKE_SPOTS[bedId] ?? SLOT_SPAWN_SPOTS[p.avatar.slot];
          p.x = wake.x;
          p.y = wake.y;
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

  tickAllRoomCoLiving(): Array<{ roomId: string; coLiving: CoLivingState }> {
    const updates: Array<{ roomId: string; coLiving: CoLivingState }> = [];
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

      updates.push({ roomId, coLiving: cloneCoLiving(co) });
    }
    return updates;
  }

  // =========================================================================
  // CO-LIVING, INVENTORY PRIBADI, MEJA MAKAN, EXP, & ADMIN ACTIONS
  // =========================================================================
  updateStats(socketId: string, hunger: number, hygiene: number): PlayerState | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    if (Number.isFinite(hunger)) {
      player.hunger = Math.max(0, Math.min(100, Math.round(hunger)));
    }
    if (Number.isFinite(hygiene)) {
      player.hygiene = Math.max(0, Math.min(100, Math.round(hygiene)));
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

    if (r < 0.38) {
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
        catchId: catchId as 'ikan_nila' | 'ikan_mas' | 'udang',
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

  // Meja Makan 8 Slot Piring & Wastafel Dapur
  placeDishOnTable(
    socketId: string,
    recipeId: RecipeId,
    fromFridge = false,
    dishUid?: string
  ): {
    ok: true;
    roomId: string;
    player: PlayerState;
    slotIndex: number;
    recipe: ServerRecipeRule;
    coLiving: CoLivingState;
    inventory: InventoryItem[];
    notice: string;
  } | { ok: false; message: string } | null {
    const player = this.getPlayer(socketId);
    const recipe = SERVER_RECIPES[recipeId];
    if (!player || !recipe) return null;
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
    recipe: ServerRecipeRule;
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

    const recipe = SERVER_RECIPES[slot.dishId];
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

  // Hak Admin Eksklusif untuk slot ilkom_1 (Kick Pemain)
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
    if (!admin || admin.avatar.slot !== 'ilkom_1') {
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

    let assignedSlot: SlotId | null = avatar.slot;
    const existingOwnerId = slotMap.get(assignedSlot);
    if (existingOwnerId && existingOwnerId !== socketId) {
      if (autoPickIfTaken) {
        assignedSlot = ALL_SLOTS.find((s) => !slotMap!.has(s)) ?? null;
        if (!assignedSlot) {
          return {
            ok: false,
            code: 'ROOM_FULL',
            message: 'Ruangan sudah penuh (seluruh 8 kamar/slot sedang ditempati).',
            occupiedSlots: this.getOccupiedSlots(roomId),
          };
        }
      } else {
        const owner = room.get(existingOwnerId);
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

    const world = this.ensureWorld(roomId);
    const slotInv = this.ensureSlotInventory(world, assignedSlot);
    const slotProg = this.ensureSlotProgress(world, assignedSlot);

    const spawn = SLOT_SPAWN_SPOTS[assignedSlot];
    const player: PlayerState = {
      id: socketId,
      discordUserId: discordUserId ? String(discordUserId).slice(0, 64) : undefined,
      nickname,
      roomId,
      x: roundCoord(spawn.x),
      y: roundCoord(spawn.y),
      direction: spawn.dir,
      state: 'idle',
      sleepBedId: null,
      seatId: null,
      heldItemId: null,
      heldItem: null,
      fishingBobber: null,
      hunger: 85,
      hygiene: 85,
      level: slotProg.level,
      exp: slotProg.exp,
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
    };
  }

  leaveRoom(
    socketId: string
  ): { roomId: string; playerId: string; occupiedSlots: OccupiedSlotsMap; sleepVote: SleepVoteState } | null {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return null;

    this.socketToRoom.delete(socketId);
    this.giveExpCooldown.delete(socketId);
    this.interactExpCooldown.delete(socketId);

    const room = this.rooms.get(roomId);
    const slotMap = this.roomSlots.get(roomId);

    if (room) {
      const p = room.get(socketId);
      if (p && slotMap && slotMap.get(p.avatar.slot) === socketId) {
        slotMap.delete(p.avatar.slot);
      }
      room.delete(socketId);
      if (room.size === 0) {
        this.rooms.delete(roomId);
        this.roomSlots.delete(roomId);
        // Pertahankan this.worlds (coLiving, inventory, level/exp, jam game) agar persisten!
        const w = this.worlds.get(roomId);
        if (w) w.sleepCountdownEndsAt = null;
      }
    }

    return {
      roomId,
      playerId: socketId,
      occupiedSlots: this.getOccupiedSlots(roomId),
      sleepVote: this.evaluateSleepCountdown(roomId),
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
    fishingBobber?: { gx: number; gy: number } | null
  ): { player: PlayerState; sleepChanged: boolean; sleepVote: SleepVoteState } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    const wasSleeping = player.state === 'sleep';
    if (Number.isFinite(x)) {
      player.x = roundCoord(Math.max(3.6, Math.min(44.8, x)));
    }
    if (Number.isFinite(y)) {
      player.y = roundCoord(Math.max(3.6, Math.min(43.8, y)));
    }
    if (VALID_DIRECTIONS.has(direction)) {
      player.direction = direction;
    }
    if (VALID_STATES.has(state)) {
      player.state = state;
      if (state === 'sleep' && isValidSlot(sleepBedId)) {
        player.sleepBedId = sleepBedId;
      } else if (state !== 'sleep') {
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
    const world = this.ensureWorld(player.roomId);

    if (newSlot !== oldSlot) {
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

      if (slotMap.get(oldSlot) === socketId) {
        slotMap.delete(oldSlot);
      }
      slotMap.set(newSlot, socketId);
      const spawn = SLOT_SPAWN_SPOTS[newSlot];
      player.x = roundCoord(spawn.x);
      player.y = roundCoord(spawn.y);
      player.direction = spawn.dir;
      player.state = 'idle';
      player.sleepBedId = null;
      player.seatId = null;
      player.heldItem = null;
      player.heldItemId = null;
      const newProg = this.ensureSlotProgress(world, newSlot);
      player.level = newProg.level;
      player.exp = newProg.exp;
      slotChanged = true;
    }

    player.avatar = sanitized;
    player.lastUpdated = Date.now();
    const inv = this.ensureSlotInventory(world, player.avatar.slot).map((it) => ({ ...it }));

    return {
      ok: true,
      player,
      slotChanged,
      occupiedSlots: this.getOccupiedSlots(player.roomId),
      inventory: inv,
    };
  }

  updateSpeaking(socketId: string, isSpeaking: boolean): PlayerState | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    player.isSpeaking = Boolean(isSpeaking);
    player.lastUpdated = Date.now();
    return player;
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
