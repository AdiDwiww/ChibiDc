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
  Direction,
  FishCatchId,
  HairStyle,
  HeadAccessory,
  IngredientId,
  OccupiedSlotsMap,
  OutfitStyle,
  PlayerState,
  RecipeId,
  SlotId,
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

interface ServerRecipeRule {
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

const CHICKEN_ROAM_SPOTS: Array<{ x: number; y: number }> = [
  { x: 18.0, y: 37.2 },
  { x: 18.6, y: 38.2 },
  { x: 19.4, y: 36.2 },
  { x: 20.6, y: 35.8 },
  { x: 21.8, y: 36.8 },
  { x: 22.8, y: 37.4 },
  { x: 23.4, y: 38.2 },
  { x: 19.0, y: 36.7 },
];

const CHICKEN_FEED_SPOTS: Array<{ x: number; y: number }> = [
  { x: 19.9, y: 37.1 },
  { x: 20.8, y: 37.1 },
  { x: 21.7, y: 37.9 },
];

interface CoLivingRuntime extends CoLivingState {
  lastStapleRestockAt: number;
}

function createInitialCoLiving(): CoLivingRuntime {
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
          x: 18.8,
          y: 36.9,
          targetX: 18.8,
          targetY: 36.9,
          direction: 'down_right',
          state: 'idle',
        },
        {
          id: 'coklat',
          colorTheme: 'brown',
          x: 21.6,
          y: 36.6,
          targetX: 21.6,
          targetY: 36.6,
          direction: 'down_left',
          state: 'peck',
        },
        {
          id: 'krem',
          colorTheme: 'cream',
          x: 22.8,
          y: 37.8,
          targetX: 22.8,
          targetY: 37.8,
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
    lastStapleRestockAt: now,
  };
}

function toPublicCoLiving(rt: CoLivingRuntime): CoLivingState {
  return {
    garden: rt.garden.map((p) => ({ ...p })),
    coop: {
      eggsInNest: rt.coop.eggsInNest,
      nextEggAt: rt.coop.nextEggAt,
      fedBoostUntil: rt.coop.fedBoostUntil,
      chickens: rt.coop.chickens.map((c) => ({ ...c })),
    },
    fridge: {
      ingredients: { ...rt.fridge.ingredients },
      cookedDishes: rt.fridge.cookedDishes.map((d) => ({ ...d })),
    },
  };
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

// Titik spawn di dalam masing-masing 8 kamar pribadi (denah 40x40: 4 belakang + 2 kiri + 2 kanan)
export const SLOT_SPAWN_SPOTS: Record<SlotId, { x: number; y: number; dir: Direction }> = {
  ilkom_1: { x: 12.4, y: 8.3, dir: 'down_right' },
  ilkom_2: { x: 17.4, y: 8.3, dir: 'down_right' },
  ilkom_3: { x: 22.4, y: 8.3, dir: 'down_left' },
  kedokteran: { x: 27.4, y: 8.3, dir: 'down_left' },
  biologi: { x: 8.2, y: 12.6, dir: 'down_right' },
  farmasi: { x: 8.2, y: 17.6, dir: 'down_right' },
  geografi: { x: 31.8, y: 12.6, dir: 'down_left' },
  bahasa_inggris: { x: 31.3, y: 18.2, dir: 'down_left' },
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

export type JoinRoomResult =
  | {
      ok: true;
      player: PlayerState;
      players: PlayerState[];
      occupiedSlots: OccupiedSlotsMap;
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
    }
  | {
      ok: false;
      slot: SlotId;
      ownerNickname: string;
      message: string;
      occupiedSlots: OccupiedSlotsMap;
    };

export const VALID_SOCIAL_KINDS = new Set<SocialActionKind>([
  'highfive',
  'poke',
  'headpat',
  'pillow',
  'splash',
  'gift',
]);

const CAT_WANDER_SPOTS: Array<{ x: number; y: number }> = [
  { x: 16.5, y: 17.6 },
  { x: 20.0, y: 17.8 },
  { x: 22.8, y: 18.2 },
  { x: 13.2, y: 15.2 },
  { x: 26.2, y: 16.5 },
  { x: 18.5, y: 11.8 },
  { x: 24.5, y: 11.8 },
  { x: 18.5, y: 22.4 },
  { x: 21.5, y: 22.4 },
  { x: 12.5, y: 22.0 },
  { x: 8.6, y: 28.0 },
  { x: 16.6, y: 29.0 },
  { x: 12.4, y: 8.3 },
  { x: 17.4, y: 8.3 },
  { x: 22.4, y: 8.3 },
  { x: 27.4, y: 8.3 },
  { x: 8.2, y: 12.6 },
  { x: 8.2, y: 17.6 },
  { x: 31.8, y: 12.6 },
  { x: 31.3, y: 18.2 },
];

const CAT_SIT_SPOTS: Array<{ x: number; y: number }> = [
  { x: 11.0, y: 26.2 }, // Dekat api unggun taman
  { x: 14.3, y: 26.6 }, // Dekat api unggun taman
  { x: 18.0, y: 16.9 }, // Karpet ruang tengah
  { x: 20.2, y: 22.3 }, // Teras dek kayu
  { x: 12.5, y: 14.9 }, // Dekat radio ruang tengah
];

const CAT_SLEEP_SPOTS: Array<{ x: number; y: number; bedId: SlotId | null }> = [
  { x: 15.8, y: 14.1, bedId: null }, // Sofa ruang tengah
  { x: 20.5, y: 14.1, bedId: null }, // Sofa ruang tengah
  { x: 14.0, y: 6.75, bedId: 'ilkom_1' },
  { x: 19.0, y: 6.75, bedId: 'ilkom_2' },
  { x: 24.0, y: 6.75, bedId: 'ilkom_3' },
  { x: 29.0, y: 6.75, bedId: 'kedokteran' },
  { x: 6.35, y: 13.9, bedId: 'biologi' },
  { x: 6.35, y: 19.0, bedId: 'farmasi' },
  { x: 33.45, y: 13.9, bedId: 'geografi' },
  { x: 33.45, y: 19.0, bedId: 'bahasa_inggris' },
];

interface CatRuntime extends CatState {
  holdTicks: number;
}

function createInitialCats(): CatRuntime[] {
  return [
    {
      id: 'mochi',
      name: 'Mochi',
      colorTheme: 'orange_white',
      x: 18.2,
      y: 17.4,
      targetX: 18.2,
      targetY: 17.4,
      direction: 'down_right',
      state: 'sit',
      sleepBedId: null,
      holdTicks: 1,
    },
    {
      id: 'oreo',
      name: 'Oreo',
      colorTheme: 'black_white',
      x: 14.2,
      y: 26.4,
      targetX: 14.2,
      targetY: 26.4,
      direction: 'down_left',
      state: 'sit',
      sleepBedId: null,
      holdTicks: 1,
    },
  ];
}

function directionFromDelta(dx: number, dy: number, prev: Direction): Direction {
  if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return prev;
  const isoDx = dx - dy;
  const isoDy = dx + dy;
  if (isoDy >= 0) return isoDx >= 0 ? 'down_right' : 'down_left';
  return isoDx >= 0 ? 'up_right' : 'up_left';
}

export class RoomManager {
  private rooms = new Map<string, Map<string, PlayerState>>();
  private roomSlots = new Map<string, Map<SlotId, string>>();
  private roomWeather = new Map<string, WeatherMode>();
  private roomCats = new Map<string, CatRuntime[]>();
  private roomCoLiving = new Map<string, CoLivingRuntime>();
  private socketToRoom = new Map<string, string>();

  private ensureCoLiving(roomId: string): CoLivingRuntime {
    let co = this.roomCoLiving.get(roomId);
    if (!co) {
      co = createInitialCoLiving();
      this.roomCoLiving.set(roomId, co);
    }
    return co;
  }

  getRoomCoLiving(roomId: string): CoLivingState {
    return toPublicCoLiving(this.ensureCoLiving(roomId));
  }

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

  plantPlot(
    socketId: string,
    plotId: number,
    crop: CropId
  ): { roomId: string; coLiving: CoLivingState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player || !VALID_CROPS.has(crop)) return null;
    const co = this.ensureCoLiving(player.roomId);
    const plot = co.garden.find((p) => p.id === plotId);
    if (!plot || plot.crop !== null) return null;

    plot.crop = crop;
    plot.plantedAt = Date.now();
    plot.growDurationMs = CROP_GROW_MS[crop];
    plot.watered = false;
    plot.plantedBy = player.nickname;

    const meta = CROP_LABELS[crop];
    return {
      roomId: player.roomId,
      coLiving: toPublicCoLiving(co),
      notice: `${meta.icon} ${player.nickname} menanam ${meta.name} di Kebun Bersama!`,
    };
  }

  waterPlot(
    socketId: string,
    plotId: number
  ): { roomId: string; coLiving: CoLivingState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const co = this.ensureCoLiving(player.roomId);
    const plot = co.garden.find((p) => p.id === plotId);
    if (!plot || !plot.crop || plot.watered) return null;

    const now = Date.now();
    const elapsed = Math.max(0, now - plot.plantedAt);
    const remaining = plot.growDurationMs - elapsed;
    if (remaining <= 1000) return null;

    plot.growDurationMs = elapsed + Math.max(2000, Math.round(remaining * 0.6));
    plot.watered = true;
    const meta = CROP_LABELS[plot.crop];
    return {
      roomId: player.roomId,
      coLiving: toPublicCoLiving(co),
      notice: `💧 ${player.nickname} menyiram ${meta.name} (tumbuh 40% lebih cepat!)`,
    };
  }

  harvestPlot(
    socketId: string,
    plotId: number
  ): { roomId: string; coLiving: CoLivingState; crop: CropId; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const co = this.ensureCoLiving(player.roomId);
    const plot = co.garden.find((p) => p.id === plotId);
    if (!plot || !plot.crop) return null;

    const now = Date.now();
    if (now - plot.plantedAt < plot.growDurationMs - 800) return null;

    const harvestedCrop = plot.crop;
    co.fridge.ingredients[harvestedCrop] = (co.fridge.ingredients[harvestedCrop] ?? 0) + 2;
    plot.crop = null;
    plot.plantedAt = 0;
    plot.growDurationMs = 0;
    plot.watered = false;
    plot.plantedBy = undefined;

    const meta = CROP_LABELS[harvestedCrop];
    return {
      roomId: player.roomId,
      coLiving: toPublicCoLiving(co),
      crop: harvestedCrop,
      notice: `${meta.icon} ${player.nickname} panen 2 ${meta.name} → masuk Kulkas Bersama!`,
    };
  }

  feedCoop(socketId: string): { roomId: string; coLiving: CoLivingState; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const co = this.ensureCoLiving(player.roomId);
    const now = Date.now();
    co.coop.fedBoostUntil = now + 90_000;
    const rem = co.coop.nextEggAt - now;
    if (rem > 10_000) {
      co.coop.nextEggAt = now + Math.max(8_000, Math.round(rem * 0.5));
    }
    co.coop.chickens.forEach((ch, idx) => {
      const spot = CHICKEN_FEED_SPOTS[idx % CHICKEN_FEED_SPOTS.length];
      ch.direction = directionFromDelta(spot.x - ch.x, spot.y - ch.y, ch.direction);
      ch.targetX = spot.x;
      ch.targetY = spot.y;
      ch.state = 'peck';
    });

    return {
      roomId: player.roomId,
      coLiving: toPublicCoLiving(co),
      notice: `🌽 ${player.nickname} memberi pakan ayam! Produksi telur makin cepat!`,
    };
  }

  collectEggs(
    socketId: string
  ): { roomId: string; coLiving: CoLivingState; count: number; notice: string } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const co = this.ensureCoLiving(player.roomId);
    if (co.coop.eggsInNest <= 0) return null;

    const count = co.coop.eggsInNest;
    co.coop.eggsInNest = 0;
    const now = Date.now();
    co.coop.nextEggAt = now + (now < co.coop.fedBoostUntil ? 36_000 : 68_000);
    co.fridge.ingredients.telur = (co.fridge.ingredients.telur ?? 0) + count;

    return {
      roomId: player.roomId,
      coLiving: toPublicCoLiving(co),
      count,
      notice: `🥚 ${player.nickname} mengambil ${count} Telur Segar → masuk Kulkas Bersama!`,
    };
  }

  rollFishCatch(socketId: string): {
    roomId: string;
    player: PlayerState;
    catchId: FishCatchId;
    label: string;
    icon: string;
    isBoot: boolean;
    coLiving: CoLivingState;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    const co = this.ensureCoLiving(player.roomId);
    const r = Math.random();
    let catchId: FishCatchId = 'ikan_nila';
    let label = 'Ikan Nila';
    let icon = '🐟';
    let isBoot = false;

    if (r < 0.38) {
      catchId = 'ikan_nila';
      label = 'Ikan Nila';
      icon = '🐟';
    } else if (r < 0.68) {
      catchId = 'ikan_mas';
      label = 'Ikan Mas';
      icon = '🐠';
    } else if (r < 0.9) {
      catchId = 'udang';
      label = 'Udang Segar';
      icon = '🦐';
    } else {
      catchId = 'sepatu_bot';
      label = 'Sepatu Bot Tua';
      icon = '👢';
      isBoot = true;
    }

    if (!isBoot) {
      co.fridge.ingredients[catchId as IngredientId] =
        (co.fridge.ingredients[catchId as IngredientId] ?? 0) + 1;
    }

    const notice = isBoot
      ? `👢 ${player.nickname} mancing malah dapat Sepatu Bot Tua 😂`
      : `${icon} ${player.nickname} menangkap ${label} → masuk Kulkas Bersama!`;

    return {
      roomId: player.roomId,
      player,
      catchId,
      label,
      icon,
      isBoot,
      coLiving: toPublicCoLiving(co),
      notice,
    };
  }

  cookRecipe(
    socketId: string,
    recipeId: RecipeId,
    eatImmediately: boolean
  ): {
    roomId: string;
    player: PlayerState;
    recipe: ServerRecipeRule;
    eatImmediately: boolean;
    coLiving: CoLivingState;
    notice: string;
  } | null {
    const player = this.getPlayer(socketId);
    const recipe = SERVER_RECIPES[recipeId];
    if (!player || !recipe) return null;
    const co = this.ensureCoLiving(player.roomId);
    const inv = co.fridge.ingredients;

    // Cek ketersediaan bahan
    let fishToUse: 'ikan_nila' | 'ikan_mas' | null = null;
    if (recipe.requiresAnyFish) {
      if ((inv.ikan_nila ?? 0) >= 1) fishToUse = 'ikan_nila';
      else if ((inv.ikan_mas ?? 0) >= 1) fishToUse = 'ikan_mas';
      else return null;
    }
    for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
      if ((inv[ing] ?? 0) < qty) return null;
    }

    // Kurangi bahan dari kulkas bersama
    if (fishToUse) inv[fishToUse] = Math.max(0, (inv[fishToUse] ?? 0) - 1);
    for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
      inv[ing] = Math.max(0, (inv[ing] ?? 0) - qty);
    }

    let notice: string;
    if (eatImmediately) {
      player.hunger = Math.min(100, player.hunger + recipe.hungerRestore);
      player.lastUpdated = Date.now();
      notice = `${recipe.icon} ${player.nickname} memasak & menyantap ${recipe.name}!`;
    } else {
      const entry: CookedDishEntry = {
        uid: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        recipeId,
        cookedBy: player.nickname,
        cookedAt: Date.now(),
      };
      co.fridge.cookedDishes.unshift(entry);
      if (co.fridge.cookedDishes.length > 18) {
        co.fridge.cookedDishes.length = 18;
      }
      notice = `${recipe.icon} ${player.nickname} memasak ${recipe.name} → disimpan di Kulkas Bersama!`;
    }

    return {
      roomId: player.roomId,
      player,
      recipe,
      eatImmediately,
      coLiving: toPublicCoLiving(co),
      notice,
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
    const co = this.ensureCoLiving(player.roomId);
    const idx = co.fridge.cookedDishes.findIndex((d) => d.uid === dishUid);
    if (idx === -1) return null;

    const [dish] = co.fridge.cookedDishes.splice(idx, 1);
    const recipe = SERVER_RECIPES[dish.recipeId];
    if (!recipe) return null;

    player.hunger = Math.min(100, player.hunger + recipe.hungerRestore);
    player.lastUpdated = Date.now();

    return {
      roomId: player.roomId,
      player,
      recipe,
      cookedBy: dish.cookedBy,
      coLiving: toPublicCoLiving(co),
      notice: `${recipe.icon} ${player.nickname} menyantap ${recipe.name} buatan ${dish.cookedBy}!`,
    };
  }

  tickAllRoomCoLiving(): Array<{ roomId: string; coLiving: CoLivingState }> {
    const updates: Array<{ roomId: string; coLiving: CoLivingState }> = [];
    const now = Date.now();

    for (const [roomId, room] of this.rooms.entries()) {
      if (room.size === 0) continue;
      const co = this.ensureCoLiving(roomId);

      // 1. Produksi telur di sarang ayam (max 6)
      if (co.coop.eggsInNest < 6 && now >= co.coop.nextEggAt) {
        co.coop.eggsInNest = Math.min(6, co.coop.eggsInNest + 1);
        co.coop.nextEggAt = now + (now < co.coop.fedBoostUntil ? 36_000 : 68_000);
      }

      // 2. Gerakan 3 ekor ayam chibi di dalam kandang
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

      // 3. Restock otomatis bahan pokok kulkas bersama secara pelan bila menipis (tiap 45 detik)
      if (now - co.lastStapleRestockAt >= 45_000) {
        co.lastStapleRestockAt = now;
        const inv = co.fridge.ingredients;
        if ((inv.mie ?? 0) < 3) inv.mie = (inv.mie ?? 0) + 1;
        if ((inv.beras ?? 0) < 3) inv.beras = (inv.beras ?? 0) + 1;
        if ((inv.susu ?? 0) < 3) inv.susu = (inv.susu ?? 0) + 1;
        if ((inv.telur ?? 0) < 2) inv.telur = (inv.telur ?? 0) + 1;
      }

      updates.push({ roomId, coLiving: toPublicCoLiving(co) });
    }
    return updates;
  }

  getRoomWeather(roomId: string): WeatherMode {
    return this.roomWeather.get(roomId) ?? 'clear';
  }

  setRoomWeather(roomId: string, weather: WeatherMode): WeatherMode {
    const safe: WeatherMode = weather === 'rain' ? 'rain' : 'clear';
    this.roomWeather.set(roomId, safe);
    return safe;
  }

  getRoomCats(roomId: string): CatState[] {
    let cats = this.roomCats.get(roomId);
    if (!cats) {
      cats = createInitialCats();
      this.roomCats.set(roomId, cats);
    }
    return cats.map(({ holdTicks: _h, ...pub }) => ({ ...pub }));
  }

  petCat(roomId: string, catId: CatId): CatState | null {
    const cats = this.roomCats.get(roomId);
    if (!cats) return null;
    const cat = cats.find((c) => c.id === catId);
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

  tickAllRoomCats(): Array<{ roomId: string; cats: CatState[] }> {
    const updates: Array<{ roomId: string; cats: CatState[] }> = [];
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.size === 0) continue;
      let cats = this.roomCats.get(roomId);
      if (!cats) {
        cats = createInitialCats();
        this.roomCats.set(roomId, cats);
      }

      const occupiedBeds = new Set<SlotId>();
      for (const p of room.values()) {
        if (p.state === 'sleep' && p.sleepBedId) occupiedBeds.add(p.sleepBedId);
      }

      for (const cat of cats) {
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
        cats: cats.map(({ holdTicks: _h, ...pub }) => ({ ...pub })),
      });
    }
    return updates;
  }

  setHeldItem(socketId: string, itemId: SlotId | null): PlayerState | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;
    player.heldItemId = itemId;
    player.lastUpdated = Date.now();
    return player;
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
    // Lepaskan sesi lama terlebih dahulu jika socket ini pernah join sebelumnya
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

    // Validasi eksklusivitas 1 pemain per slot dalam 1 Room ID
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

    if (!this.roomWeather.has(roomId)) {
      this.roomWeather.set(roomId, 'clear');
    }
    if (!this.roomCats.has(roomId)) {
      this.roomCats.set(roomId, createInitialCats());
    }
    this.ensureCoLiving(roomId);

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
      heldItemId: null,
      hunger: 85,
      hygiene: 85,
      isSpeaking: false,
      avatar,
      lastUpdated: Date.now(),
    };

    room.set(socketId, player);
    this.socketToRoom.set(socketId, roomId);

    return {
      ok: true,
      player,
      players: Array.from(room.values()),
      occupiedSlots: this.getOccupiedSlots(roomId),
    };
  }

  leaveRoom(
    socketId: string
  ): { roomId: string; playerId: string; occupiedSlots: OccupiedSlotsMap } | null {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return null;

    this.socketToRoom.delete(socketId);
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
        this.roomWeather.delete(roomId);
        this.roomCats.delete(roomId);
        this.roomCoLiving.delete(roomId);
      }
    }

    return {
      roomId,
      playerId: socketId,
      occupiedSlots: this.getOccupiedSlots(roomId),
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
    sleepBedId?: SlotId | null
  ): PlayerState | null {
    const player = this.getPlayer(socketId);
    if (!player) return null;

    if (Number.isFinite(x)) {
      player.x = roundCoord(Math.max(3.6, Math.min(42.8, x)));
    }
    if (Number.isFinite(y)) {
      player.y = roundCoord(Math.max(3.6, Math.min(41.2, y)));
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
    player.lastUpdated = Date.now();
    return player;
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

      // Pindah slot: bebaskan slot lama, kunci slot baru, dan spawn di kamar baru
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
      slotChanged = true;
    }

    player.avatar = sanitized;
    player.lastUpdated = Date.now();

    return {
      ok: true,
      player,
      slotChanged,
      occupiedSlots: this.getOccupiedSlots(player.roomId),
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
