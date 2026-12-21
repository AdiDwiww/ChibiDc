import { DurableObject } from 'cloudflare:workers';

type Direction = 'down_left' | 'down_right' | 'up_left' | 'up_right';
type SlotId =
  | 'ilkom_1'
  | 'ilkom_2'
  | 'ilkom_3'
  | 'kedokteran'
  | 'biologi'
  | 'farmasi'
  | 'geografi'
  | 'bahasa_inggris';
type HairStyle =
  | 'short_neat'
  | 'middle_part'
  | 'messy'
  | 'undercut'
  | 'long_straight'
  | 'bob'
  | 'ponytail'
  | 'hijab';
type OutfitStyle = 'hoodie' | 'shirt' | 'cardigan' | 'lab_coat' | 'jacket';
type HeadAccessory = 'none' | 'headphones' | 'cap' | 'beanie' | 'cat_ears';
type WeatherMode = 'clear' | 'rain';
type SocialActionKind = 'highfive' | 'poke' | 'headpat' | 'pillow' | 'splash' | 'gift';
type CatId = 'mochi' | 'oreo';
type CatBehavior = 'walk' | 'sit' | 'sleep';

interface CatState {
  id: CatId;
  name: string;
  colorTheme: 'orange_white' | 'black_white';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  direction: Direction;
  state: CatBehavior;
  sleepBedId?: SlotId | null;
  lastPetAt?: number;
}

interface CatRuntime extends CatState {
  holdTicks: number;
}

type CropId = 'tomat' | 'bayam' | 'jagung' | 'stroberi' | 'cabai';
type IngredientId =
  | 'mie'
  | 'beras'
  | 'susu'
  | 'telur'
  | CropId
  | 'ikan_nila'
  | 'ikan_mas'
  | 'udang';
type FishCatchId = 'ikan_nila' | 'ikan_mas' | 'udang' | 'sepatu_bot';
type RecipeId =
  | 'mie_telur'
  | 'nasi_goreng'
  | 'ikan_bakar'
  | 'sup_ikan'
  | 'udang_mentega'
  | 'smoothie_stroberi';

interface GardenPlotState {
  id: number;
  crop: CropId | null;
  plantedAt: number;
  growDurationMs: number;
  watered: boolean;
  plantedBy?: string;
}

interface ChickenState {
  id: 'putih' | 'coklat' | 'krem';
  colorTheme: 'white' | 'brown' | 'cream';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  direction: Direction;
  state: 'walk' | 'peck' | 'idle';
}

interface CoopState {
  eggsInNest: number;
  nextEggAt: number;
  fedBoostUntil: number;
  chickens: ChickenState[];
}

interface CookedDishEntry {
  uid: string;
  recipeId: RecipeId;
  cookedBy: string;
  cookedAt: number;
}

interface FridgeState {
  ingredients: Record<IngredientId, number>;
  cookedDishes: CookedDishEntry[];
}

interface CoLivingState {
  garden: GardenPlotState[];
  coop: CoopState;
  fridge: FridgeState;
}

interface CoLivingRuntime extends CoLivingState {
  lastStapleRestockAt: number;
}

type CharacterState =
  | 'idle'
  | 'walk'
  | 'swim'
  | 'sleep'
  | 'mode_chat'
  | 'mode_phone'
  | 'mode_relax'
  | 'cooking'
  | 'fishing'
  | 'shower'
  | 'interact_ilkom_1'
  | 'interact_ilkom_2'
  | 'interact_ilkom_3'
  | 'interact_kedokteran'
  | 'interact_biologi'
  | 'interact_farmasi'
  | 'interact_geografi'
  | 'interact_bahasa_inggris';

interface AvatarConfig {
  slot: SlotId;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  hairColor: string;
  shirtColor: string;
  skinColor: string;
  accessory: HeadAccessory;
}

interface PlayerState {
  id: string;
  roomId: string;
  nickname: string;
  discordUserId?: string;
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  sleepBedId?: SlotId | null;
  heldItemId?: SlotId | null;
  hunger: number;
  hygiene: number;
  isSpeaking: boolean;
  avatar: AvatarConfig;
}

interface SlotOwnerInfo {
  playerId: string;
  nickname: string;
}

type OccupiedSlotsMap = Partial<Record<SlotId, SlotOwnerInfo>>;

interface SocketAttachment {
  playerId: string;
  player: PlayerState | null;
}

interface Env {
  HANGOUT_ROOM: DurableObjectNamespace;
  ASSETS: Fetcher;
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
}

const ALL_SLOTS: SlotId[] = [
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

interface WorkerRecipeRule {
  id: RecipeId;
  name: string;
  icon: string;
  hungerRestore: number;
  requiresAnyFish?: boolean;
  ingredients: Partial<Record<IngredientId, number>>;
}

const WORKER_RECIPES: Record<RecipeId, WorkerRecipeRule> = {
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
const ALLOWED_EMOTES = new Set(['😂', '🔥', '❤️', '💀', '💤']);
const VALID_SOCIAL_KINDS = new Set<SocialActionKind>([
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
  { x: 11.0, y: 26.2 },
  { x: 14.3, y: 26.6 },
  { x: 18.0, y: 16.9 },
  { x: 20.2, y: 22.3 },
  { x: 12.5, y: 14.9 },
];

const CAT_SLEEP_SPOTS: Array<{ x: number; y: number; bedId: SlotId | null }> = [
  { x: 15.8, y: 14.1, bedId: null },
  { x: 20.5, y: 14.1, bedId: null },
  { x: 14.0, y: 6.75, bedId: 'ilkom_1' },
  { x: 19.0, y: 6.75, bedId: 'ilkom_2' },
  { x: 24.0, y: 6.75, bedId: 'ilkom_3' },
  { x: 29.0, y: 6.75, bedId: 'kedokteran' },
  { x: 6.35, y: 13.9, bedId: 'biologi' },
  { x: 6.35, y: 19.0, bedId: 'farmasi' },
  { x: 33.45, y: 13.9, bedId: 'geografi' },
  { x: 33.45, y: 19.0, bedId: 'bahasa_inggris' },
];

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

const SLOT_DISPLAY_NAMES: Record<SlotId, string> = {
  ilkom_1: 'Ilkom 1',
  ilkom_2: 'Ilkom 2',
  ilkom_3: 'Ilkom 3',
  kedokteran: 'Kedokteran',
  biologi: 'Biologi',
  farmasi: 'Farmasi',
  geografi: 'Geografi',
  bahasa_inggris: 'Bahasa Inggris',
};

const SLOT_SPAWN_SPOTS: Record<SlotId, { x: number; y: number; dir: Direction }> = {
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

function isValidSlot(val: unknown): val is SlotId {
  return typeof val === 'string' && VALID_SLOTS.has(val as SlotId);
}

function sanitizeRoomId(raw: unknown): string {
  if (typeof raw !== 'string') return 'room-1';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || 'room-1';
}

function sanitizeNickname(raw: unknown): string {
  if (typeof raw !== 'string') return 'Tamu';
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned || 'Tamu';
}

function sanitizeAvatar(input?: Partial<AvatarConfig>): AvatarConfig {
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
      typeof input?.hairColor === 'string' && HEX_COLOR_RE.test(input.hairColor)
        ? input.hairColor
        : DEFAULT_AVATAR.hairColor,
    shirtColor:
      typeof input?.shirtColor === 'string' && HEX_COLOR_RE.test(input.shirtColor)
        ? input.shirtColor
        : DEFAULT_AVATAR.shirtColor,
    skinColor:
      typeof input?.skinColor === 'string' && HEX_COLOR_RE.test(input.skinColor)
        ? input.skinColor
        : DEFAULT_AVATAR.skinColor,
    accessory:
      input?.accessory && VALID_ACCESSORIES.has(input.accessory)
        ? input.accessory
        : DEFAULT_AVATAR.accessory,
  };
}

function clampGridX(x: number): number {
  if (!Number.isFinite(x)) return 20;
  return roundCoord(Math.max(4.2, Math.min(42.6, x)));
}

function clampGridY(y: number): number {
  if (!Number.isFinite(y)) return 16;
  return roundCoord(Math.max(4.2, Math.min(41.0, y)));
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

// =========================================================================
// DURABLE OBJECT: 1 Instance per Room ID (WebSocket Hibernation + 8 Slot Lock)
// =========================================================================
export class HangoutRoom extends DurableObject<Env> {
  private weatherCache: WeatherMode | null = null;
  private catsCache: CatRuntime[] | null = null;
  private coLivingCache: CoLivingRuntime | null = null;

  private async ensureRoomMeta(): Promise<{
    weather: WeatherMode;
    cats: CatRuntime[];
    coLiving: CoLivingRuntime;
  }> {
    if (this.weatherCache === null) {
      const savedW = await this.ctx.storage.get<WeatherMode>('weather');
      this.weatherCache = savedW === 'rain' ? 'rain' : 'clear';
    }
    if (this.catsCache === null) {
      const savedC = await this.ctx.storage.get<CatRuntime[]>('cats');
      this.catsCache = Array.isArray(savedC) && savedC.length === 2 ? savedC : createInitialCats();
    }
    if (this.coLivingCache === null) {
      const savedCo = await this.ctx.storage.get<CoLivingRuntime>('coliving');
      this.coLivingCache =
        savedCo && Array.isArray(savedCo.garden) && savedCo.garden.length === 8 && savedCo.coop && savedCo.fridge
          ? savedCo
          : createInitialCoLiving();
    }
    return { weather: this.weatherCache, cats: this.catsCache, coLiving: this.coLivingCache };
  }

  private toPublicCats(cats: CatRuntime[]): CatState[] {
    return cats.map(({ holdTicks: _h, ...pub }) => ({ ...pub }));
  }

  private async scheduleCatAlarmIfActive(): Promise<void> {
    if (this.getActivePlayers().length === 0) return;
    const current = await this.ctx.storage.getAlarm();
    if (!current || current < Date.now()) {
      await this.ctx.storage.setAlarm(Date.now() + 4500);
    }
  }

  async alarm(): Promise<void> {
    const players = this.getActivePlayers();
    if (players.length === 0) return;

    const { cats, coLiving } = await this.ensureRoomMeta();
    const occupiedBeds = new Set<SlotId>();
    for (const p of players) {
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

    // Tick Co-Living: produksi telur, gerak 3 ayam, & restock bahan pokok kulkas
    const now = Date.now();
    if (coLiving.coop.eggsInNest < 6 && now >= coLiving.coop.nextEggAt) {
      coLiving.coop.eggsInNest = Math.min(6, coLiving.coop.eggsInNest + 1);
      coLiving.coop.nextEggAt = now + (now < coLiving.coop.fedBoostUntil ? 36_000 : 68_000);
    }
    const isFed = now < coLiving.coop.fedBoostUntil;
    coLiving.coop.chickens.forEach((ch, idx) => {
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
    if (now - coLiving.lastStapleRestockAt >= 45_000) {
      coLiving.lastStapleRestockAt = now;
      const inv = coLiving.fridge.ingredients;
      if ((inv.mie ?? 0) < 3) inv.mie = (inv.mie ?? 0) + 1;
      if ((inv.beras ?? 0) < 3) inv.beras = (inv.beras ?? 0) + 1;
      if ((inv.susu ?? 0) < 3) inv.susu = (inv.susu ?? 0) + 1;
      if ((inv.telur ?? 0) < 2) inv.telur = (inv.telur ?? 0) + 1;
    }

    await Promise.all([
      this.ctx.storage.put('cats', cats),
      this.ctx.storage.put('coliving', coLiving),
    ]);
    this.broadcast('cats:updated', { cats: this.toPublicCats(cats) });
    this.broadcast('coliving:updated', { coLiving: toPublicCoLiving(coLiving) });
    await this.ctx.storage.setAlarm(Date.now() + 4500);
  }

  private getAttachment(ws: WebSocket): SocketAttachment | null {
    try {
      const att = ws.deserializeAttachment() as SocketAttachment | null;
      return att && typeof att.playerId === 'string' ? att : null;
    } catch {
      return null;
    }
  }

  private setAttachment(ws: WebSocket, att: SocketAttachment): void {
    ws.serializeAttachment(att);
  }

  private getActivePlayers(): PlayerState[] {
    const list: PlayerState[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      const att = this.getAttachment(ws);
      if (att?.player) list.push(att.player);
    }
    return list;
  }

  private getOccupiedSlots(excludePlayerId?: string): OccupiedSlotsMap {
    const map: OccupiedSlotsMap = {};
    for (const p of this.getActivePlayers()) {
      if (excludePlayerId && p.id === excludePlayerId) continue;
      map[p.avatar.slot] = { playerId: p.id, nickname: p.nickname };
    }
    return map;
  }

  private sendTo(ws: WebSocket, type: string, data: unknown): void {
    try {
      ws.send(JSON.stringify({ type, data }));
    } catch {
      // Koneksi sudah tertutup
    }
  }

  private broadcast(type: string, data: unknown, excludeWs?: WebSocket): void {
    const raw = JSON.stringify({ type, data });
    for (const client of this.ctx.getWebSockets()) {
      if (excludeWs && client === excludeWs) continue;
      const att = this.getAttachment(client);
      if (!att?.player) continue;
      try {
        client.send(raw);
      } catch {
        // Abaikan socket yang sudah putus
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/slots') {
      return jsonResponse({ occupiedSlots: this.getOccupiedSlots() });
    }

    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      this.setAttachment(server, {
        playerId: crypto.randomUUID().slice(0, 12),
        player: null,
      });
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Expected WebSocket upgrade', { status: 426 });
  }

  async webSocketMessage(ws: WebSocket, rawMsg: string | ArrayBuffer): Promise<void> {
    if (typeof rawMsg !== 'string') return;
    let parsed: { type?: string; payload?: Record<string, unknown> };
    try {
      parsed = JSON.parse(rawMsg) as { type?: string; payload?: Record<string, unknown> };
    } catch {
      return;
    }

    const type = parsed.type;
    const payload = (parsed.payload ?? {}) as Record<string, unknown>;
    if (!type) return;

    if (type === 'ping') {
      this.sendTo(ws, 'pong', { t: Date.now() });
      return;
    }

    const att = this.getAttachment(ws);
    if (!att) return;

    if (type === 'room:join') {
      const roomId = sanitizeRoomId(payload.roomId);
      const nickname = sanitizeNickname(payload.nickname);
      const avatar = sanitizeAvatar(payload.avatar as Partial<AvatarConfig> | undefined);
      const autoPickIfTaken = Boolean(payload.autoPickIfTaken);
      const occupied = this.getOccupiedSlots(att.playerId);

      let chosenSlot: SlotId = avatar.slot;
      const owner = occupied[chosenSlot];
      if (owner) {
        if (!autoPickIfTaken) {
          this.sendTo(ws, 'room:join_error', {
            code: 'SLOT_TAKEN',
            message: `Slot ${SLOT_DISPLAY_NAMES[chosenSlot]} sudah dipakai oleh ${owner.nickname}.`,
            occupiedSlots: occupied,
          });
          return;
        }
        const freeSlot = ALL_SLOTS.find((s) => !occupied[s]);
        if (!freeSlot) {
          this.sendTo(ws, 'room:join_error', {
            code: 'ROOM_FULL',
            message: 'Apartemen sudah penuh (8/8 kamar terisi).',
            occupiedSlots: occupied,
          });
          return;
        }
        chosenSlot = freeSlot;
      }

      const finalAvatar: AvatarConfig = { ...avatar, slot: chosenSlot };
      const spawn = SLOT_SPAWN_SPOTS[chosenSlot];
      const player: PlayerState = {
        id: att.playerId,
        roomId,
        nickname,
        discordUserId:
          typeof payload.discordUserId === 'string' && payload.discordUserId
            ? payload.discordUserId
            : undefined,
        x: spawn.x,
        y: spawn.y,
        direction: spawn.dir,
        state: 'idle',
        sleepBedId: null,
        heldItemId: null,
        hunger: 85,
        hygiene: 85,
        isSpeaking: false,
        avatar: finalAvatar,
      };

      att.player = player;
      this.setAttachment(ws, att);

      const { weather, cats, coLiving } = await this.ensureRoomMeta();
      const players = this.getActivePlayers();
      const occupiedSlots = this.getOccupiedSlots();

      this.sendTo(ws, 'room:state', {
        selfId: player.id,
        roomId,
        players,
        occupiedSlots,
        weather,
        cats: this.toPublicCats(cats),
        coLiving: toPublicCoLiving(coLiving),
      });
      this.broadcast('player:joined', { player }, ws);
      this.broadcast('room:slots_updated', { occupiedSlots });
      await this.scheduleCatAlarmIfActive();
      return;
    }

    const player = att.player;
    if (!player) return;

    if (type === 'player:move') {
      player.x = clampGridX(Number(payload.x));
      player.y = clampGridY(Number(payload.y));
      if (VALID_DIRECTIONS.has(payload.direction as Direction)) {
        player.direction = payload.direction as Direction;
      }
      if (VALID_STATES.has(payload.state as CharacterState)) {
        player.state = payload.state as CharacterState;
      }
      if (player.state === 'sleep') {
        player.sleepBedId = isValidSlot(payload.sleepBedId) ? payload.sleepBedId : player.avatar.slot;
      } else {
        player.sleepBedId = null;
      }

      this.setAttachment(ws, att);
      this.broadcast(
        'player:updated',
        {
          playerId: player.id,
          x: player.x,
          y: player.y,
          direction: player.direction,
          state: player.state,
          sleepBedId: player.sleepBedId ?? null,
        },
        ws
      );
      return;
    }

    if (type === 'player:avatar') {
      const next = sanitizeAvatar(payload.avatar as Partial<AvatarConfig> | undefined);
      const slotChanged = next.slot !== player.avatar.slot;
      if (slotChanged) {
        const occupied = this.getOccupiedSlots(player.id);
        const owner = occupied[next.slot];
        if (owner) {
          this.sendTo(ws, 'slot:rejected', {
            slot: next.slot,
            ownerNickname: owner.nickname,
            message: `Slot ${SLOT_DISPLAY_NAMES[next.slot]} sedang dipakai oleh ${owner.nickname}.`,
            occupiedSlots: this.getOccupiedSlots(),
          });
          return;
        }
        const spawn = SLOT_SPAWN_SPOTS[next.slot];
        player.x = spawn.x;
        player.y = spawn.y;
        player.direction = spawn.dir;
        player.state = 'idle';
        player.sleepBedId = null;
      }

      player.avatar = next;
      this.setAttachment(ws, att);

      const occupiedSlots = this.getOccupiedSlots();
      this.broadcast('player:avatar_updated', {
        playerId: player.id,
        avatar: player.avatar,
      });

      if (slotChanged) {
        this.broadcast('room:slots_updated', { occupiedSlots });
        this.broadcast('player:updated', {
          playerId: player.id,
          x: player.x,
          y: player.y,
          direction: player.direction,
          state: player.state,
          sleepBedId: null,
          teleported: true,
        });
      }
      return;
    }

    if (type === 'player:speaking') {
      player.isSpeaking = Boolean(payload.isSpeaking);
      this.setAttachment(ws, att);
      this.broadcast(
        'player:speaking_updated',
        { playerId: player.id, isSpeaking: player.isSpeaking },
        ws
      );
      return;
    }

    if (type === 'player:chat') {
      const message =
        typeof payload.message === 'string'
          ? payload.message.trim().replace(/\s+/g, ' ').slice(0, 90)
          : '';
      if (!message) return;
      this.broadcast('player:chat_message', {
        playerId: player.id,
        nickname: player.nickname,
        message,
        timestamp: Date.now(),
      });
      return;
    }

    if (type === 'player:emote') {
      const emote = typeof payload.emote === 'string' ? payload.emote.trim() : '';
      if (!ALLOWED_EMOTES.has(emote)) return;
      this.broadcast('player:emote_triggered', {
        playerId: player.id,
        emote,
        timestamp: Date.now(),
      });
      return;
    }

    if (type === 'player:interact') {
      if (!isValidSlot(payload.stationId)) return;
      const message =
        typeof payload.message === 'string'
          ? payload.message.trim().replace(/\s+/g, ' ').slice(0, 90)
          : '';
      if (!message) return;

      const stationId = payload.stationId;
      player.x = clampGridX(typeof payload.x === 'number' ? payload.x : player.x);
      player.y = clampGridY(typeof payload.y === 'number' ? payload.y : player.y);
      if (VALID_DIRECTIONS.has(payload.direction as Direction)) {
        player.direction = payload.direction as Direction;
      }
      player.state = `interact_${stationId}` as CharacterState;
      player.sleepBedId = null;
      player.heldItemId = stationId;
      this.setAttachment(ws, att);

      this.broadcast('player:interaction_triggered', {
        playerId: player.id,
        stationId,
        heldItemId: stationId,
        message,
        x: player.x,
        y: player.y,
        direction: player.direction,
        state: player.state,
        durationMs: 4600,
        timestamp: Date.now(),
      });
      return;
    }

    if (type === 'player:jump') {
      if (player.state === 'sleep') return;
      this.broadcast('player:jumped', { playerId: player.id, timestamp: Date.now() }, ws);
      return;
    }

    if (type === 'player:social') {
      const kind = payload.kind as SocialActionKind;
      const targetPlayerId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      if (!VALID_SOCIAL_KINDS.has(kind) || !targetPlayerId || targetPlayerId === player.id) return;

      const target = this.getActivePlayers().find((p) => p.id === targetPlayerId);
      if (!target) return;

      let itemId: SlotId | undefined = undefined;
      if (kind === 'gift') {
        if (!player.heldItemId) return;
        itemId = player.heldItemId;
        player.heldItemId = null;
        this.setAttachment(ws, att);
      }

      this.broadcast('player:social_triggered', {
        kind,
        fromPlayerId: player.id,
        toPlayerId: target.id,
        fromNickname: player.nickname,
        toNickname: target.nickname,
        itemId,
        timestamp: Date.now(),
      });
      return;
    }

    if (type === 'cat:pet') {
      const catId = payload.catId;
      if (catId !== 'mochi' && catId !== 'oreo') return;
      const { cats } = await this.ensureRoomMeta();
      const cat = cats.find((c) => c.id === catId);
      if (!cat) return;
      cat.x = cat.targetX;
      cat.y = cat.targetY;
      cat.state = 'sit';
      cat.sleepBedId = null;
      cat.lastPetAt = Date.now();
      cat.holdTicks = 2;
      await this.ctx.storage.put('cats', cats);

      this.broadcast('cat:petted', {
        catId: cat.id,
        playerId: player.id,
        nickname: player.nickname,
        x: cat.x,
        y: cat.y,
        timestamp: Date.now(),
      });
      this.broadcast('cats:updated', { cats: this.toPublicCats(cats) });
      return;
    }

    if (type === 'room:weather') {
      const nextWeather: WeatherMode = payload.weather === 'rain' ? 'rain' : 'clear';
      this.weatherCache = nextWeather;
      await this.ctx.storage.put('weather', nextWeather);
      this.broadcast('room:weather_updated', {
        weather: nextWeather,
        byNickname: player.nickname,
      });
      return;
    }

    if (type === 'player:stats') {
      const h = Number(payload.hunger);
      const hy = Number(payload.hygiene);
      if (Number.isFinite(h)) player.hunger = Math.max(0, Math.min(100, Math.round(h)));
      if (Number.isFinite(hy)) player.hygiene = Math.max(0, Math.min(100, Math.round(hy)));
      this.setAttachment(ws, att);
      this.broadcast(
        'player:stats_updated',
        { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene },
        ws
      );
      return;
    }

    if (type === 'garden:plant') {
      const plotId = Number(payload.plotId);
      const crop = payload.crop as CropId;
      if (!Number.isInteger(plotId) || !VALID_CROPS.has(crop)) return;
      const { coLiving } = await this.ensureRoomMeta();
      const plot = coLiving.garden.find((p) => p.id === plotId);
      if (!plot || plot.crop !== null) return;

      plot.crop = crop;
      plot.plantedAt = Date.now();
      plot.growDurationMs = CROP_GROW_MS[crop];
      plot.watered = false;
      plot.plantedBy = player.nickname;
      await this.ctx.storage.put('coliving', coLiving);
      const meta = CROP_LABELS[crop];
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice: `${meta.icon} ${player.nickname} menanam ${meta.name} di Kebun Bersama!`,
      });
      return;
    }

    if (type === 'garden:water') {
      const plotId = Number(payload.plotId);
      if (!Number.isInteger(plotId)) return;
      const { coLiving } = await this.ensureRoomMeta();
      const plot = coLiving.garden.find((p) => p.id === plotId);
      if (!plot || !plot.crop || plot.watered) return;
      const now = Date.now();
      const elapsed = Math.max(0, now - plot.plantedAt);
      const remaining = plot.growDurationMs - elapsed;
      if (remaining <= 1000) return;

      plot.growDurationMs = elapsed + Math.max(2000, Math.round(remaining * 0.6));
      plot.watered = true;
      await this.ctx.storage.put('coliving', coLiving);
      const meta = CROP_LABELS[plot.crop];
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice: `💧 ${player.nickname} menyiram ${meta.name} (tumbuh 40% lebih cepat!)`,
      });
      return;
    }

    if (type === 'garden:harvest') {
      const plotId = Number(payload.plotId);
      if (!Number.isInteger(plotId)) return;
      const { coLiving } = await this.ensureRoomMeta();
      const plot = coLiving.garden.find((p) => p.id === plotId);
      if (!plot || !plot.crop) return;
      const now = Date.now();
      if (now - plot.plantedAt < plot.growDurationMs - 800) return;

      const harvestedCrop = plot.crop;
      coLiving.fridge.ingredients[harvestedCrop] =
        (coLiving.fridge.ingredients[harvestedCrop] ?? 0) + 2;
      plot.crop = null;
      plot.plantedAt = 0;
      plot.growDurationMs = 0;
      plot.watered = false;
      plot.plantedBy = undefined;
      await this.ctx.storage.put('coliving', coLiving);
      const meta = CROP_LABELS[harvestedCrop];
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice: `${meta.icon} ${player.nickname} panen 2 ${meta.name} → masuk Kulkas Bersama!`,
      });
      return;
    }

    if (type === 'coop:feed') {
      const { coLiving } = await this.ensureRoomMeta();
      const now = Date.now();
      coLiving.coop.fedBoostUntil = now + 90_000;
      const rem = coLiving.coop.nextEggAt - now;
      if (rem > 10_000) {
        coLiving.coop.nextEggAt = now + Math.max(8_000, Math.round(rem * 0.5));
      }
      coLiving.coop.chickens.forEach((ch, idx) => {
        const spot = CHICKEN_FEED_SPOTS[idx % CHICKEN_FEED_SPOTS.length];
        ch.direction = directionFromDelta(spot.x - ch.x, spot.y - ch.y, ch.direction);
        ch.targetX = spot.x;
        ch.targetY = spot.y;
        ch.state = 'peck';
      });
      await this.ctx.storage.put('coliving', coLiving);
      this.broadcast('coop:fed', {
        playerId: player.id,
        nickname: player.nickname,
        timestamp: now,
      });
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice: `🌽 ${player.nickname} memberi pakan ayam! Produksi telur makin cepat!`,
      });
      return;
    }

    if (type === 'coop:collect') {
      const { coLiving } = await this.ensureRoomMeta();
      if (coLiving.coop.eggsInNest <= 0) return;
      const count = coLiving.coop.eggsInNest;
      coLiving.coop.eggsInNest = 0;
      const now = Date.now();
      coLiving.coop.nextEggAt = now + (now < coLiving.coop.fedBoostUntil ? 36_000 : 68_000);
      coLiving.fridge.ingredients.telur = (coLiving.fridge.ingredients.telur ?? 0) + count;
      await this.ctx.storage.put('coliving', coLiving);
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice: `🥚 ${player.nickname} mengambil ${count} Telur Segar → masuk Kulkas Bersama!`,
      });
      return;
    }

    if (type === 'fish:reel') {
      const { coLiving } = await this.ensureRoomMeta();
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
        coLiving.fridge.ingredients[catchId as IngredientId] =
          (coLiving.fridge.ingredients[catchId as IngredientId] ?? 0) + 1;
        await this.ctx.storage.put('coliving', coLiving);
      }

      const notice = isBoot
        ? `👢 ${player.nickname} mancing malah dapat Sepatu Bot Tua 😂`
        : `${icon} ${player.nickname} menangkap ${label} → masuk Kulkas Bersama!`;

      this.broadcast('fish:caught', {
        playerId: player.id,
        nickname: player.nickname,
        catchId,
        label,
        icon,
        isBoot,
        timestamp: Date.now(),
      });
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice,
      });
      return;
    }

    if (type === 'kitchen:cook') {
      const recipeId = payload.recipeId as RecipeId;
      const eatImmediately = Boolean(payload.eatImmediately);
      const recipe = WORKER_RECIPES[recipeId];
      if (!recipe) return;

      const { coLiving } = await this.ensureRoomMeta();
      const inv = coLiving.fridge.ingredients;
      let fishToUse: 'ikan_nila' | 'ikan_mas' | null = null;
      if (recipe.requiresAnyFish) {
        if ((inv.ikan_nila ?? 0) >= 1) fishToUse = 'ikan_nila';
        else if ((inv.ikan_mas ?? 0) >= 1) fishToUse = 'ikan_mas';
        else return;
      }
      for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
        if ((inv[ing] ?? 0) < qty) return;
      }

      if (fishToUse) inv[fishToUse] = Math.max(0, (inv[fishToUse] ?? 0) - 1);
      for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
        inv[ing] = Math.max(0, (inv[ing] ?? 0) - qty);
      }

      let notice: string;
      if (eatImmediately) {
        player.hunger = Math.min(100, (player.hunger ?? 85) + recipe.hungerRestore);
        this.setAttachment(ws, att);
        notice = `${recipe.icon} ${player.nickname} memasak & menyantap ${recipe.name}!`;
        this.broadcast('player:stats_updated', {
          playerId: player.id,
          hunger: player.hunger,
          hygiene: player.hygiene,
        });
      } else {
        const entry: CookedDishEntry = {
          uid: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          recipeId,
          cookedBy: player.nickname,
          cookedAt: Date.now(),
        };
        coLiving.fridge.cookedDishes.unshift(entry);
        if (coLiving.fridge.cookedDishes.length > 18) coLiving.fridge.cookedDishes.length = 18;
        notice = `${recipe.icon} ${player.nickname} memasak ${recipe.name} → disimpan di Kulkas Bersama!`;
      }

      await this.ctx.storage.put('coliving', coLiving);
      this.broadcast('kitchen:cooked', {
        playerId: player.id,
        nickname: player.nickname,
        recipeId: recipe.id,
        recipeName: recipe.name,
        icon: recipe.icon,
        eatImmediately,
        hungerRestore: recipe.hungerRestore,
        timestamp: Date.now(),
      });
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice,
      });
      return;
    }

    if (type === 'fridge:eat') {
      const dishUid = typeof payload.dishUid === 'string' ? payload.dishUid : '';
      if (!dishUid) return;
      const { coLiving } = await this.ensureRoomMeta();
      const idx = coLiving.fridge.cookedDishes.findIndex((d) => d.uid === dishUid);
      if (idx === -1) return;
      const [dish] = coLiving.fridge.cookedDishes.splice(idx, 1);
      const recipe = WORKER_RECIPES[dish.recipeId];
      if (!recipe) return;

      player.hunger = Math.min(100, (player.hunger ?? 85) + recipe.hungerRestore);
      this.setAttachment(ws, att);
      await this.ctx.storage.put('coliving', coLiving);

      this.broadcast('player:stats_updated', {
        playerId: player.id,
        hunger: player.hunger,
        hygiene: player.hygiene,
      });
      this.broadcast('player:ate', {
        playerId: player.id,
        nickname: player.nickname,
        recipeId: recipe.id,
        recipeName: recipe.name,
        icon: recipe.icon,
        cookedBy: dish.cookedBy,
        hungerRestore: recipe.hungerRestore,
        timestamp: Date.now(),
      });
      this.broadcast('coliving:updated', {
        coLiving: toPublicCoLiving(coLiving),
        notice: `${recipe.icon} ${player.nickname} menyantap ${recipe.name} buatan ${dish.cookedBy}!`,
      });
      return;
    }
  }

  private handleDisconnect(ws: WebSocket): void {
    const att = this.getAttachment(ws);
    if (!att?.player) return;
    const leftId = att.player.id;
    att.player = null;
    this.setAttachment(ws, att);

    const occupiedSlots = this.getOccupiedSlots(leftId);
    this.broadcast('player:left', { playerId: leftId }, ws);
    this.broadcast('room:slots_updated', { occupiedSlots }, ws);
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.handleDisconnect(ws);
  }
}

// =========================================================================
// WORKER HTTP & WEBSOCKET ROUTER + STATIC ASSETS
// =========================================================================
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/health') {
      return jsonResponse({ status: 'ok', runtime: 'cloudflare-workers' });
    }

    if (pathname === '/api/config') {
      return jsonResponse({
        discordClientId: env.DISCORD_CLIENT_ID || '',
        realtime: 'cf_ws',
      });
    }

    const slotsMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/slots$/);
    if (slotsMatch && request.method === 'GET') {
      const roomId = sanitizeRoomId(decodeURIComponent(slotsMatch[1]));
      const stub = env.HANGOUT_ROOM.get(env.HANGOUT_ROOM.idFromName(roomId));
      const doRes = await stub.fetch('https://do/slots');
      const data = (await doRes.json()) as { occupiedSlots?: OccupiedSlotsMap };
      return jsonResponse({ roomId, occupiedSlots: data.occupiedSlots ?? {} });
    }

    if (pathname === '/api/token' && request.method === 'POST') {
      let body: { code?: unknown } = {};
      try {
        body = (await request.json()) as { code?: unknown };
      } catch {
        return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
      }

      const code = typeof body.code === 'string' ? body.code.trim() : '';
      if (!code) {
        return jsonResponse({ error: 'Parameter "code" wajib diisi.' }, 400);
      }

      if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
        return jsonResponse(
          { error: 'DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET belum diset di Cloudflare Secrets.' },
          500
        );
      }

      try {
        const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: env.DISCORD_CLIENT_ID,
            client_secret: env.DISCORD_CLIENT_SECRET,
            grant_type: 'authorization_code',
            code,
          }),
        });

        const data = (await tokenRes.json()) as {
          access_token?: string;
          error?: string;
          error_description?: string;
        };

        if (!tokenRes.ok || !data.access_token) {
          return jsonResponse(
            {
              error: data.error_description || data.error || 'Gagal menukar OAuth2 code ke Discord.',
            },
            tokenRes.status || 502
          );
        }

        return jsonResponse({ access_token: data.access_token });
      } catch {
        return jsonResponse({ error: 'Terjadi kesalahan saat menghubungi Discord OAuth2 API.' }, 500);
      }
    }

    if (pathname === '/ws') {
      const roomId = sanitizeRoomId(url.searchParams.get('roomId') || 'room-1');
      const stub = env.HANGOUT_ROOM.get(env.HANGOUT_ROOM.idFromName(roomId));
      return stub.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
