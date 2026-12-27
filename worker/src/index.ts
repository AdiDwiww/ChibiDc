import { DurableObject } from 'cloudflare:workers';
import {
  pickStarterForMode,
  validateWordChainSubmission,
  WORD_CHAIN_STARTERS,
} from '../../server/src/wordChainDict';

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
type WorldZoneId =
  | 'apartment'
  | 'rooftop'
  | 'street'
  | 'beach'
  | 'forest'
  | 'night_market'
  | 'crystal_cave';
type MadingColor = 'yellow' | 'pink' | 'blue' | 'green' | 'lavender';
type RpsChoice = 'rock' | 'paper' | 'scissors';

type CropId = 'tomat' | 'bayam' | 'jagung' | 'stroberi' | 'cabai';
type GroceryIngredientId = 'bumbu_ramen' | 'daging_sapi' | 'tepung_kue' | 'es_krim';
type OceanCatchId = 'ikan_tuna' | 'cumi_cumi' | 'kepiting_merah' | 'kerang_mutiara';
type CaveCatchId = 'ikan_kristal' | 'axolotl_cahaya' | 'mutiara_gua';
type NightMarketSnackId = 'sate_ayam' | 'martabak_manis' | 'jagung_keju';
type NightMarketToyId = 'kembang_api' | 'lentera_terbang';
type NightMarketPlushieId = 'plush_lampion' | 'plush_kucing_emas';
type ForageItemId = 'jamur_hutan' | 'madu_liar' | 'daun_herbal' | 'buah_beri';
type IngredientId =
  | 'mie'
  | 'beras'
  | 'susu'
  | 'telur'
  | CropId
  | 'ikan_nila'
  | 'ikan_mas'
  | 'udang'
  | OceanCatchId
  | ForageItemId
  | GroceryIngredientId;
type FishCatchId = 'ikan_nila' | 'ikan_mas' | 'udang' | 'sepatu_bot' | OceanCatchId | CaveCatchId;
type AquariumFishId = 'ikan_nila' | 'ikan_mas' | 'udang' | OceanCatchId | CaveCatchId;
type RecipeId =
  | 'mie_telur'
  | 'nasi_goreng'
  | 'ikan_bakar'
  | 'sup_ikan'
  | 'udang_mentega'
  | 'smoothie_stroberi'
  | 'jagung_bakar'
  | 'ramen_spesial'
  | 'steak_panggang'
  | 'kue_ulang_tahun'
  | 'cumi_bakar'
  | 'kepiting_padang'
  | 'sup_jamur'
  | 'teh_madu';
type TableDishId = RecipeId | NightMarketSnackId;
type RarePlushieId = 'plush_bebek' | 'plush_dino' | 'plush_panda' | 'plush_alien';
type ShopDecorId =
  | 'plush_kucing'
  | 'lampu_neon'
  | 'monstera'
  | 'karpet_bintang'
  | 'poster_retro'
  | 'gramofon'
  | 'akuarium';
type DecorItemId = ShopDecorId | RarePlushieId | NightMarketPlushieId | 'toples_kunang';
type DecorAnchorId = 'wall' | 'corner_a' | 'corner_b' | 'rug' | 'aquarium';
type MajorItemId =
  | 'major_ilkom_1'
  | 'major_ilkom_2'
  | 'major_ilkom_3'
  | 'major_kedokteran'
  | 'major_biologi'
  | 'major_farmasi'
  | 'major_geografi'
  | 'major_bahasa_inggris';
type ItemId =
  | IngredientId
  | CaveCatchId
  | NightMarketSnackId
  | NightMarketToyId
  | NightMarketPlushieId
  | 'sepatu_bot'
  | RecipeId
  | MajorItemId
  | RarePlushieId
  | 'toples_kunang';

interface AquariumFishEntry {
  id: string;
  catchId: AquariumFishId;
  label: string;
  weightKg: number;
  addedAt: number;
}
type RoomDecorSlots = Partial<Record<DecorAnchorId, DecorItemId>>;
interface EconomyWorldState {
  coins: Partial<Record<SlotId, number>>;
  ownedDecor: Partial<Record<SlotId, DecorItemId[]>>;
  roomDecor: Partial<Record<SlotId, RoomDecorSlots>>;
  aquariums: Partial<Record<SlotId, AquariumFishEntry[]>>;
}
interface ForageSpotState {
  id: string;
  itemId: ForageItemId;
  gx: number;
  gy: number;
  picked: boolean;
  respawnAt: number;
}
interface BeachBoatState {
  gx: number;
  gy: number;
  direction: Direction;
  seats: Array<string | null>;
}
interface NatureWorldState {
  forageSpots: ForageSpotState[];
  boat: BeachBoatState;
}
interface SpecialZonesState {
  crystalCaveDiscovered: boolean;
  discoveredBy?: string;
  adminForceNightMarketOpen: boolean;
}

type BandInstrumentId = 'guitar' | 'keyboard' | 'drums' | 'bass' | 'maracas';
type HideSeekArea = 'apartment' | 'all';
type HideSeekPhase = 'hiding' | 'seeking' | 'ended';
interface HideSeekState {
  active: boolean;
  phase: HideSeekPhase;
  area: HideSeekArea;
  durationSec: 120 | 180;
  startedByPlayerId: string;
  startedByNickname: string;
  seekerId: string;
  seekerNickname: string;
  hiderIds: string[];
  foundIds: string[];
  startedAt: number;
  hideEndsAt: number;
  endsAt: number;
  winner?: 'seeker' | 'hiders' | null;
}
interface GarticFeedEntry {
  id: string;
  nickname: string;
  text: string;
  correct: boolean;
  system?: boolean;
  timestamp: number;
}
interface GarticState {
  active: boolean;
  roundId: string;
  drawerId: string;
  drawerNickname: string;
  maskedWord: string;
  wordLength: number;
  category: string;
  endsAt: number;
  guessedPlayerIds: string[];
  lastRevealedWord?: string | null;
  feed: GarticFeedEntry[];
}
interface GarticRuntime extends GarticState {
  secretWord: string;
  drawerCursor: number;
}
type RaceTrackId = 'street' | 'beach';
interface RaceLeaderboardEntry {
  nickname: string;
  slot: SlotId;
  timeMs: number;
  recordedAt: number;
}
interface ActiveRaceState {
  raceId: string;
  trackId: RaceTrackId;
  mode: 'solo' | 'multi';
  startedByNickname: string;
  participantIds: string[];
  countdownEndsAt: number;
  startedAt: number;
  finished: Array<{ playerId: string; nickname: string; timeMs: number }>;
}
type WordChainMode = 'last_letter' | 'syllable';
interface WordChainPlayerState {
  playerId: string;
  nickname: string;
  slot: SlotId;
  lives: number;
  wordsCount: number;
  eliminated: boolean;
}
interface WordChainHistoryEntry {
  word: string;
  nickname: string;
  prompt: string;
  timestamp: number;
  isDict?: boolean;
}
interface WordChainRecordEntry {
  nickname: string;
  slot: SlotId;
  streak: number;
  mode: WordChainMode;
  recordedAt: number;
}
interface WordChainState {
  active: boolean;
  roundId: string;
  mode: WordChainMode;
  isSolo: boolean;
  startedByPlayerId: string;
  startedByNickname: string;
  players: WordChainPlayerState[];
  currentTurnIndex: number;
  currentWord: string;
  currentPrompt: string;
  turnDurationMs: number;
  turnEndsAt: number;
  totalChain: number;
  history: WordChainHistoryEntry[];
  lastEvent?: {
    kind: 'start' | 'accept' | 'boom' | 'win';
    text: string;
    playerId?: string;
    timestamp: number;
  };
  winnerNickname?: string | null;
}
interface WordChainRuntime extends WordChainState {
  usedWords: Set<string>;
}
interface MinigameWorldState {
  hideSeek: HideSeekState | null;
  gartic: GarticState | null;
  wordChain?: WordChainState | null;
  activeRaces: Partial<Record<RaceTrackId, ActiveRaceState>>;
  raceLeaderboards: Record<RaceTrackId, RaceLeaderboardEntry[]>;
  wordChainRecords?: WordChainRecordEntry[];
}

interface InventoryItem {
  itemId: ItemId;
  qty: number;
}

interface DiningTableSlot {
  slotIndex: number;
  dishId: TableDishId | null;
  cookedBy: string;
  portionsLeft: number;
  placedAt: number;
  emptiedAt?: number;
}

interface FishingRecordEntry {
  catchId: AquariumFishId;
  label: string;
  weightKg: number;
  caughtBy: string;
  caughtAt: number;
}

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
  diningTable: DiningTableSlot[];
  fishingRecords: FishingRecordEntry[];
}

interface SlotProgressState {
  level: number;
  exp: number;
}

interface PomodoroState {
  running: boolean;
  durationSec: number;
  remainingSec: number;
  startedAt: number | null;
  startedBy?: string;
}

interface MadingNote {
  id: string;
  text: string;
  color: MadingColor;
  authorNickname: string;
  authorSlot: SlotId;
  gameDay: number;
  createdAt: number;
}

interface SpinWheelState {
  options: string[];
  spinning: boolean;
  spinStartedAt: number;
  targetAngleDeg: number;
  lastWinner: string | null;
  spunBy?: string;
}

interface FramedPhotoState {
  dataUrl: string;
  takenBy: string;
  takenAt: number;
  gameDay: number;
}

interface SocialWorldState {
  pomodoro: PomodoroState;
  whiteboardGrid: string;
  mading: MadingNote[];
  wheel: SpinWheelState;
  framedPhoto: FramedPhotoState | null;
}

interface PersistedUserProfile {
  slot: SlotId;
  avatar: AvatarConfig;
  nickname: string;
  updatedAt: number;
}

interface SlotVitalsState {
  hunger: number;
  hygiene: number;
  sparkleTrail?: boolean;
}

interface WorkerWorldState {
  coLiving: CoLivingState;
  social?: SocialWorldState;
  economy?: EconomyWorldState;
  nature?: NatureWorldState;
  special?: SpecialZonesState;
  raceLeaderboards?: Record<RaceTrackId, RaceLeaderboardEntry[]>;
  wordChainRecords?: WordChainRecordEntry[];
  userProfiles?: Record<string, PersistedUserProfile>;
  slotVitals?: Partial<Record<SlotId, SlotVitalsState>>;
  lastStapleRestockAt: number;
  gameDay: number;
  gameMinutes: number;
  lastClockAt: number;
  weather: WeatherMode;
  cats: CatRuntime[];
  inventories: Partial<Record<SlotId, InventoryItem[]>>;
  progress: Partial<Record<SlotId, SlotProgressState>>;
  sleepCountdownEndsAt: number | null;
}

const STORAGE_KEY_PROGRESS = 'progress_v1';
const STORAGE_KEY_WORLD = 'world_core_v1';
const STORAGE_KEY_SOCIAL = 'social_board_v1';
const STORAGE_KEY_PHOTO = 'framed_photo_v1';

type CharacterState =
  | 'idle'
  | 'walk'
  | 'scooter'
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
  zoneId: WorldZoneId;
  nickname: string;
  discordUserId?: string;
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  sleepBedId?: SlotId | null;
  seatId?: string | null;
  heldItemId?: SlotId | null;
  heldItem?: ItemId | null;
  fishingBobber?: { gx: number; gy: number } | null;
  hunger: number;
  hygiene: number;
  level: number;
  exp: number;
  coins: number;
  onScooter?: boolean;
  sparkleTrail?: boolean;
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
  lastSeenAt?: number;
}

interface Env {
  HANGOUT_ROOM: DurableObjectNamespace;
  ASSETS: Fetcher;
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  ADMIN_DISCORD_ID?: string;
  ADMIN_DISCORD_IDS?: string;
}

const STALE_SOCKET_MS = 65_000;

const MAX_INVENTORY_SLOTS = 16;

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
const VALID_BAND_INSTRUMENTS = new Set<BandInstrumentId>(['guitar', 'keyboard', 'drums', 'bass', 'maracas']);
const RACE_START_SPOTS: Record<RaceTrackId, { gx: number; gy: number; direction: Direction }> = {
  street: { gx: 18.0, gy: 15.2, direction: 'down_right' },
  beach: { gx: 14.4, gy: 8.6, direction: 'down_right' },
};
const GARTIC_WORD_BANK: Array<{ word: string; category: string }> = [
  { word: 'payung', category: 'Benda' }, { word: 'gitar', category: 'Benda' }, { word: 'sepeda', category: 'Benda' }, { word: 'kamera', category: 'Benda' },
  { word: 'lampu', category: 'Benda' }, { word: 'kacamata', category: 'Benda' }, { word: 'jam tangan', category: 'Benda' }, { word: 'bantal', category: 'Benda' },
  { word: 'skuter', category: 'Benda' }, { word: 'kipas angin', category: 'Benda' }, { word: 'ransel', category: 'Benda' }, { word: 'headphone', category: 'Benda' },
  { word: 'lentera', category: 'Benda' }, { word: 'kompas', category: 'Benda' }, { word: 'teropong', category: 'Benda' }, { word: 'kulkas', category: 'Benda' },
  { word: 'kucing', category: 'Hewan' }, { word: 'ayam', category: 'Hewan' }, { word: 'gajah', category: 'Hewan' }, { word: 'jerapah', category: 'Hewan' },
  { word: 'penguin', category: 'Hewan' }, { word: 'kepiting', category: 'Hewan' }, { word: 'gurita', category: 'Hewan' }, { word: 'kupu kupu', category: 'Hewan' },
  { word: 'panda', category: 'Hewan' }, { word: 'bebek', category: 'Hewan' }, { word: 'lumba lumba', category: 'Hewan' }, { word: 'komodo', category: 'Hewan' },
  { word: 'kelinci', category: 'Hewan' }, { word: 'burung hantu', category: 'Hewan' }, { word: 'ikan paus', category: 'Hewan' }, { word: 'kura kura', category: 'Hewan' },
  { word: 'nasi goreng', category: 'Makanan' }, { word: 'sate ayam', category: 'Makanan' }, { word: 'bakso', category: 'Makanan' }, { word: 'rendang', category: 'Makanan' },
  { word: 'martabak', category: 'Makanan' }, { word: 'mie ayam', category: 'Makanan' }, { word: 'klepon', category: 'Makanan' }, { word: 'pisang goreng', category: 'Makanan' },
  { word: 'es cendol', category: 'Makanan' }, { word: 'pempek', category: 'Makanan' }, { word: 'soto ayam', category: 'Makanan' }, { word: 'kerupuk', category: 'Makanan' },
  { word: 'tempe', category: 'Makanan' }, { word: 'jagung bakar', category: 'Makanan' }, { word: 'es krim', category: 'Makanan' }, { word: 'ramen', category: 'Makanan' },
  { word: 'skripsi', category: 'Kampus & IT' }, { word: 'laptop', category: 'Kampus & IT' }, { word: 'mikroskop', category: 'Kampus & IT' }, { word: 'stetoskop', category: 'Kampus & IT' },
  { word: 'globe', category: 'Kampus & IT' }, { word: 'toga wisuda', category: 'Kampus & IT' }, { word: 'keyboard', category: 'Kampus & IT' }, { word: 'server', category: 'Kampus & IT' },
  { word: 'wifi', category: 'Kampus & IT' }, { word: 'robot', category: 'Kampus & IT' }, { word: 'bug kode', category: 'Kampus & IT' }, { word: 'papan tulis', category: 'Kampus & IT' },
  { word: 'tabung reaksi', category: 'Kampus & IT' }, { word: 'kopi begadang', category: 'Kampus & IT' }, { word: 'deadline', category: 'Kampus & IT' }, { word: 'presentasi', category: 'Kampus & IT' },
];
function normalizeGuessText(raw: string): string {
  return raw.toLowerCase().trim().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ');
}
function maskSecretWord(word: string): string {
  return word.split('').map((ch) => (ch === ' ' ? '  ' : '_')).join(' ');
}
function formatRaceTimeWorker(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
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
const VALID_CROPS = new Set<CropId>(['tomat', 'bayam', 'jagung', 'stroberi', 'cabai']);
const RAW_INGREDIENT_SET = new Set<IngredientId>([
  'mie', 'beras', 'susu', 'telur', 'tomat', 'bayam', 'jagung', 'stroberi', 'cabai',
  'ikan_nila', 'ikan_mas', 'udang', 'ikan_tuna', 'cumi_cumi', 'kepiting_merah', 'kerang_mutiara',
  'jamur_hutan', 'madu_liar', 'daun_herbal', 'buah_beri',
  'bumbu_ramen', 'daging_sapi', 'tepung_kue', 'es_krim',
]);

const AQUARIUM_FISH_SET = new Set<AquariumFishId>([
  'ikan_nila', 'ikan_mas', 'udang', 'ikan_tuna', 'cumi_cumi', 'kepiting_merah', 'kerang_mutiara',
  'ikan_kristal', 'axolotl_cahaya', 'mutiara_gua',
]);
const FORAGE_ITEMS: ForageItemId[] = ['jamur_hutan', 'madu_liar', 'daun_herbal', 'buah_beri'];
const FOREST_FORAGE_ANCHORS = [
  { id: 'fg_0', gx: 6.4, gy: 12.2 },
  { id: 'fg_1', gx: 14.5, gy: 9.2 },
  { id: 'fg_2', gx: 19.6, gy: 9.4 },
  { id: 'fg_3', gx: 7.8, gy: 17.2 },
  { id: 'fg_4', gx: 13.4, gy: 17.6 },
  { id: 'fg_5', gx: 21.4, gy: 17.2 },
  { id: 'fg_6', gx: 26.2, gy: 17.4 },
  { id: 'fg_7', gx: 10.6, gy: 21.6 },
];
const BOAT_SEAT_OFFSETS = [
  { dx: -0.58, dy: -0.35 },
  { dx: 0.58, dy: -0.35 },
  { dx: -0.58, dy: 0.42 },
  { dx: 0.58, dy: 0.42 },
];
const RARE_PLUSHIE_LIST: RarePlushieId[] = ['plush_bebek', 'plush_dino', 'plush_panda', 'plush_alien'];
const NIGHT_MARKET_PLUSHIES: NightMarketPlushieId[] = ['plush_lampion', 'plush_kucing_emas'];
const RARE_PLUSHIE_SET = new Set<ItemId>([...RARE_PLUSHIE_LIST, ...NIGHT_MARKET_PLUSHIES, 'toples_kunang']);
const PRODUCE_SELL_ALL_SET = new Set<ItemId>([
  'tomat', 'bayam', 'jagung', 'stroberi', 'cabai', 'telur',
  'ikan_nila', 'ikan_mas', 'udang', 'ikan_tuna', 'cumi_cumi', 'kepiting_merah', 'kerang_mutiara',
  'ikan_kristal', 'axolotl_cahaya', 'mutiara_gua',
  'jamur_hutan', 'madu_liar', 'daun_herbal', 'buah_beri', 'sepatu_bot',
]);
const VALID_DECOR_ANCHORS = new Set<DecorAnchorId>(['wall', 'corner_a', 'corner_b', 'rug', 'aquarium']);
const CLAW_COST = 25;
const RING_TOSS_COST = 15;
const STARTING_COINS = 100;

const WORKER_NIGHT_MARKET_SNACKS: Record<
  NightMarketSnackId,
  { id: NightMarketSnackId; name: string; icon: string; price: number; hungerRestore: number }
> = {
  sate_ayam: { id: 'sate_ayam', name: 'Sate Ayam', icon: '🍢', price: 25, hungerRestore: 54 },
  martabak_manis: { id: 'martabak_manis', name: 'Martabak Manis', icon: '🥞', price: 32, hungerRestore: 64 },
  jagung_keju: { id: 'jagung_keju', name: 'Jagung Bakar Keju', icon: '🌽', price: 20, hungerRestore: 42 },
};
const WORKER_NIGHT_MARKET_TOYS: Record<
  NightMarketToyId,
  { id: NightMarketToyId; name: string; icon: string; price: number }
> = {
  kembang_api: { id: 'kembang_api', name: 'Kembang Api', icon: '🎆', price: 20 },
  lentera_terbang: { id: 'lentera_terbang', name: 'Lentera Terbang', icon: '🏮', price: 15 },
};

const WORKER_SELL_PRICES: Partial<Record<ItemId, number>> = {
  tomat: 10, bayam: 9, jagung: 12, stroberi: 15, cabai: 11, telur: 12,
  ikan_nila: 24, ikan_mas: 28, udang: 30, sepatu_bot: 1,
  ikan_tuna: 38, cumi_cumi: 34, kepiting_merah: 42, kerang_mutiara: 65,
  ikan_kristal: 75, axolotl_cahaya: 95, mutiara_gua: 110,
  jamur_hutan: 16, madu_liar: 22, daun_herbal: 14, buah_beri: 18, toples_kunang: 40,
  mie_telur: 28, nasi_goreng: 42, ikan_bakar: 52, sup_ikan: 60, udang_mentega: 56,
  smoothie_stroberi: 36, jagung_bakar: 26, ramen_spesial: 78, steak_panggang: 84, kue_ulang_tahun: 92,
  cumi_bakar: 58, kepiting_padang: 76, sup_jamur: 52, teh_madu: 46,
  sate_ayam: 16, martabak_manis: 20, jagung_keju: 13,
  plush_bebek: 35, plush_dino: 35, plush_panda: 35, plush_alien: 45,
  plush_lampion: 50, plush_kucing_emas: 60,
};

const WORKER_GROCERY_PRICES: Record<GroceryIngredientId, number> = {
  bumbu_ramen: 20, daging_sapi: 30, tepung_kue: 22, es_krim: 18,
};

const WORKER_DECOR_RULES: Record<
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

interface WorkerItemInfo {
  id: ItemId;
  name: string;
  icon: string;
  edible?: boolean;
  hungerRestore?: number;
  isRawFish?: boolean;
  isCookedDish?: boolean;
}

const WORKER_ITEMS: Record<ItemId, WorkerItemInfo> = {
  mie: { id: 'mie', name: 'Mie', icon: '🍜' },
  beras: { id: 'beras', name: 'Beras', icon: '🍚' },
  susu: { id: 'susu', name: 'Susu', icon: '🥛' },
  telur: { id: 'telur', name: 'Telur Segar', icon: '🥚' },
  tomat: { id: 'tomat', name: 'Tomat', icon: '🍅', edible: true, hungerRestore: 16 },
  bayam: { id: 'bayam', name: 'Bayam', icon: '🥬', edible: true, hungerRestore: 15 },
  jagung: { id: 'jagung', name: 'Jagung', icon: '🌽', edible: true, hungerRestore: 18 },
  stroberi: { id: 'stroberi', name: 'Stroberi', icon: '🍓', edible: true, hungerRestore: 20 },
  cabai: { id: 'cabai', name: 'Cabai', icon: '🌶️', edible: true, hungerRestore: 15 },
  ikan_nila: { id: 'ikan_nila', name: 'Ikan Nila', icon: '🐟', isRawFish: true, hungerRestore: 10 },
  ikan_mas: { id: 'ikan_mas', name: 'Ikan Mas', icon: '🐠', isRawFish: true, hungerRestore: 10 },
  udang: { id: 'udang', name: 'Udang Segar', icon: '🦐', isRawFish: true, hungerRestore: 10 },
  ikan_tuna: { id: 'ikan_tuna', name: 'Ikan Tuna', icon: '🐟', isRawFish: true, hungerRestore: 14 },
  cumi_cumi: { id: 'cumi_cumi', name: 'Cumi-Cumi', icon: '🦑', isRawFish: true, hungerRestore: 12 },
  kepiting_merah: { id: 'kepiting_merah', name: 'Kepiting Merah', icon: '🦀', isRawFish: true, hungerRestore: 12 },
  kerang_mutiara: { id: 'kerang_mutiara', name: 'Kerang Mutiara', icon: '🐚' },
  jamur_hutan: { id: 'jamur_hutan', name: 'Jamur Hutan', icon: '🍄', edible: true, hungerRestore: 18 },
  madu_liar: { id: 'madu_liar', name: 'Madu Liar', icon: '🍯', edible: true, hungerRestore: 22 },
  daun_herbal: { id: 'daun_herbal', name: 'Daun Herbal', icon: '🌿' },
  buah_beri: { id: 'buah_beri', name: 'Buah Beri', icon: '🫐', edible: true, hungerRestore: 20 },
  toples_kunang: { id: 'toples_kunang', name: 'Toples Kunang-Kunang', icon: '✨' },
  bumbu_ramen: { id: 'bumbu_ramen', name: 'Bumbu Ramen', icon: '🍜' },
  daging_sapi: { id: 'daging_sapi', name: 'Daging Sapi', icon: '🥩' },
  tepung_kue: { id: 'tepung_kue', name: 'Tepung Kue', icon: '🌾' },
  es_krim: { id: 'es_krim', name: 'Es Krim', icon: '🍦', edible: true, hungerRestore: 28 },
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

interface WorkerRecipeRule {
  id: RecipeId;
  name: string;
  icon: string;
  hungerRestore: number;
  minLevel?: number;
  requiresAnyFish?: boolean;
  ingredients: Partial<Record<IngredientId, number>>;
}

const WORKER_RECIPES: Record<RecipeId, WorkerRecipeRule> = {
  mie_telur: { id: 'mie_telur', name: 'Mie Telur Hangat', icon: '🍜', hungerRestore: 42, ingredients: { mie: 1, telur: 1 } },
  nasi_goreng: { id: 'nasi_goreng', name: 'Nasi Goreng Pedas', icon: '🍛', hungerRestore: 58, ingredients: { beras: 1, telur: 1, cabai: 1 } },
  ikan_bakar: { id: 'ikan_bakar', name: 'Ikan Bakar Kecap', icon: '🐟', hungerRestore: 56, requiresAnyFish: true, ingredients: { cabai: 1 } },
  sup_ikan: { id: 'sup_ikan', name: 'Sup Ikan Tomat', icon: '🍲', hungerRestore: 65, requiresAnyFish: true, ingredients: { tomat: 1, bayam: 1 } },
  udang_mentega: { id: 'udang_mentega', name: 'Udang Goreng Mentega', icon: '🍤', hungerRestore: 52, ingredients: { udang: 1, jagung: 1 } },
  smoothie_stroberi: { id: 'smoothie_stroberi', name: 'Smoothie Stroberi', icon: '🍓', hungerRestore: 38, ingredients: { stroberi: 1, susu: 1 } },
  jagung_bakar: { id: 'jagung_bakar', name: 'Jagung Bakar Mentega', icon: '🌽', hungerRestore: 36, ingredients: { jagung: 1 } },
  steak_panggang: { id: 'steak_panggang', name: 'Steak Panggang', icon: '🥩', hungerRestore: 76, ingredients: { daging_sapi: 1, cabai: 1 } },
  ramen_spesial: { id: 'ramen_spesial', name: 'Ramen Spesial', icon: '🍜', hungerRestore: 72, minLevel: 5, ingredients: { mie: 1, bumbu_ramen: 1, telur: 1 } },
  kue_ulang_tahun: { id: 'kue_ulang_tahun', name: 'Kue Ulang Tahun', icon: '🎂', hungerRestore: 68, minLevel: 5, ingredients: { tepung_kue: 1, susu: 1, stroberi: 1 } },
  cumi_bakar: { id: 'cumi_bakar', name: 'Cumi Bakar', icon: '🦑', hungerRestore: 62, ingredients: { cumi_cumi: 1, cabai: 1 } },
  kepiting_padang: { id: 'kepiting_padang', name: 'Kepiting Saus Padang', icon: '🦀', hungerRestore: 74, ingredients: { kepiting_merah: 1, tomat: 1, cabai: 1 } },
  sup_jamur: { id: 'sup_jamur', name: 'Sup Jamur Hangat', icon: '🍲', hungerRestore: 56, ingredients: { jamur_hutan: 1, susu: 1 } },
  teh_madu: { id: 'teh_madu', name: 'Teh Madu Herbal', icon: '🍵', hungerRestore: 44, ingredients: { madu_liar: 1, daun_herbal: 1 } },
};

const PLAYABLE_ZONES = new Set<WorldZoneId>([
  'apartment', 'rooftop', 'street', 'beach', 'forest', 'night_market', 'crystal_cave',
]);
function isNightMarketOpenWorker(gameMinutes: number, adminForceOpen: boolean): boolean {
  if (adminForceOpen) return true;
  const m = ((Math.floor(gameMinutes) % 1440) + 1440) % 1440;
  return m >= 19 * 60 || m < 3 * 60;
}
function createInitialSpecial(): SpecialZonesState {
  return { crystalCaveDiscovered: false, adminForceNightMarketOpen: false };
}
const WHITEBOARD_W = 64;
const WHITEBOARD_H = 40;
const WHITEBOARD_LEN = WHITEBOARD_W * WHITEBOARD_H;
const VALID_WB_CODES = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'a']);
const VALID_MADING_COLORS = new Set<MadingColor>(['yellow', 'pink', 'blue', 'green', 'lavender']);
const DEFAULT_WHEEL_OPTIONS = ['Valorant', 'Mobile Legends', 'Minecraft', 'Among Us', 'Truth or Dare', 'Nonton Film'];
const BBQ_SOURCE_TO_RECIPE: Record<'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung', RecipeId> = {
  ikan_nila: 'ikan_bakar',
  ikan_mas: 'ikan_bakar',
  udang: 'udang_mentega',
  jagung: 'jagung_bakar',
};

function createInitialSocial(): SocialWorldState {
  return {
    pomodoro: { running: false, durationSec: 1500, remainingSec: 1500, startedAt: null },
    whiteboardGrid: '0'.repeat(WHITEBOARD_LEN),
    mading: [],
    wheel: { options: [...DEFAULT_WHEEL_OPTIONS], spinning: false, spinStartedAt: 0, targetAngleDeg: 0, lastWinner: null },
    framedPhoto: null,
  };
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

const CAT_WANDER_SPOTS = [
  { x: 19.5, y: 17.6 },
  { x: 23.0, y: 17.8 },
  { x: 26.5, y: 18.0 },
  { x: 23.4, y: 23.0 },
  { x: 29.0, y: 27.4 },
  { x: 38.2, y: 32.8 },
  { x: 14.0, y: 8.4 },
  { x: 20.0, y: 8.4 },
  { x: 26.0, y: 8.4 },
  { x: 32.0, y: 8.4 },
  { x: 8.8, y: 12.5 },
  { x: 8.8, y: 17.5 },
  { x: 37.2, y: 12.5 },
  { x: 36.9, y: 18.2 },
];
const CAT_SIT_SPOTS = [
  { x: 38.5, y: 34.4 },
  { x: 41.4, y: 36.6 },
  { x: 22.0, y: 17.2 },
  { x: 31.2, y: 27.2 },
  { x: 14.5, y: 14.9 },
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
const CHICKEN_ROAM_SPOTS = [
  { x: 17.4, y: 30.2 },
  { x: 18.0, y: 31.4 },
  { x: 18.8, y: 29.4 },
  { x: 20.0, y: 28.8 },
  { x: 21.2, y: 29.8 },
  { x: 22.2, y: 30.6 },
  { x: 22.9, y: 31.5 },
];
const CHICKEN_FEED_SPOTS = [
  { x: 19.3, y: 30.2 },
  { x: 20.2, y: 30.2 },
  { x: 21.1, y: 31.1 },
];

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
function isValidItemId(val: unknown): val is ItemId {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(WORKER_ITEMS, val);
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
    hairStyle: input?.hairStyle && VALID_HAIR_STYLES.has(input.hairStyle) ? input.hairStyle : DEFAULT_AVATAR.hairStyle,
    outfitStyle: input?.outfitStyle && VALID_OUTFIT_STYLES.has(input.outfitStyle) ? input.outfitStyle : DEFAULT_AVATAR.outfitStyle,
    hairColor: typeof input?.hairColor === 'string' && HEX_COLOR_RE.test(input.hairColor) ? input.hairColor : DEFAULT_AVATAR.hairColor,
    shirtColor: typeof input?.shirtColor === 'string' && HEX_COLOR_RE.test(input.shirtColor) ? input.shirtColor : DEFAULT_AVATAR.shirtColor,
    skinColor: typeof input?.skinColor === 'string' && HEX_COLOR_RE.test(input.skinColor) ? input.skinColor : DEFAULT_AVATAR.skinColor,
    accessory: input?.accessory && VALID_ACCESSORIES.has(input.accessory) ? input.accessory : DEFAULT_AVATAR.accessory,
  };
}
function createInitialEconomy(): EconomyWorldState {
  return { coins: {}, ownedDecor: {}, roomDecor: {}, aquariums: {} };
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

function createInitialNature(): NatureWorldState {
  return {
    forageSpots: createInitialForageSpots(),
    boat: { gx: 20.6, gy: 20.6, direction: 'down_left', seats: [null, null, null, null] },
  };
}

function clampGridX(x: number, zoneId: WorldZoneId = 'apartment'): number {
  if (zoneId === 'rooftop') return Number.isFinite(x) ? roundCoord(Math.max(1.5, Math.min(24.5, x))) : 13;
  if (zoneId === 'street') return Number.isFinite(x) ? roundCoord(Math.max(4.2, Math.min(31.8, x))) : 18;
  if (zoneId === 'night_market') return Number.isFinite(x) ? roundCoord(Math.max(4.8, Math.min(27.2, x))) : 16;
  if (zoneId === 'crystal_cave') return Number.isFinite(x) ? roundCoord(Math.max(4.2, Math.min(24.0, x))) : 14;
  if (zoneId === 'beach' || zoneId === 'forest') return Number.isFinite(x) ? roundCoord(Math.max(4.2, Math.min(29.8, x))) : 17;
  return Number.isFinite(x) ? roundCoord(Math.max(4.2, Math.min(44.5, x))) : 23;
}
function clampGridY(y: number, zoneId: WorldZoneId = 'apartment'): number {
  if (zoneId === 'rooftop') return Number.isFinite(y) ? roundCoord(Math.max(3.2, Math.min(20.5, y))) : 10;
  if (zoneId === 'street') return Number.isFinite(y) ? roundCoord(Math.max(4.5, Math.min(24.6, y))) : 8;
  if (zoneId === 'night_market') return Number.isFinite(y) ? roundCoord(Math.max(5.0, Math.min(19.4, y))) : 12;
  if (zoneId === 'crystal_cave') return Number.isFinite(y) ? roundCoord(Math.max(5.4, Math.min(19.8, y))) : 14;
  if (zoneId === 'beach' || zoneId === 'forest') return Number.isFinite(y) ? roundCoord(Math.max(4.4, Math.min(24.6, y))) : 12;
  return Number.isFinite(y) ? roundCoord(Math.max(4.2, Math.min(43.5, y))) : 16;
}
function directionFromDelta(dx: number, dy: number, prev: Direction): Direction {
  if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) return prev;
  const isoDx = dx - dy;
  const isoDy = dx + dy;
  if (isoDy >= 0) return isoDx >= 0 ? 'down_right' : 'down_left';
  return isoDx >= 0 ? 'up_right' : 'up_left';
}
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function createInitialCats(): CatRuntime[] {
  return [
    { id: 'mochi', name: 'Mochi', colorTheme: 'orange_white', x: 22.0, y: 17.2, targetX: 22.0, targetY: 17.2, direction: 'down_right', state: 'sit', sleepBedId: null, holdTicks: 1 },
    { id: 'oreo', name: 'Oreo', colorTheme: 'black_white', x: 38.5, y: 34.4, targetX: 38.5, targetY: 34.4, direction: 'down_left', state: 'sit', sleepBedId: null, holdTicks: 1 },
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
function createInitialWorld(): WorkerWorldState {
  const now = Date.now();
  return {
    coLiving: {
      garden: Array.from({ length: 8 }, (_, id) => ({ id, crop: null, plantedAt: 0, growDurationMs: 0, watered: false })),
      coop: {
        eggsInNest: 2,
        nextEggAt: now + 68_000,
        fedBoostUntil: 0,
        chickens: [
          { id: 'putih', colorTheme: 'white', x: 18.2, y: 30.0, targetX: 18.2, targetY: 30.0, direction: 'down_right', state: 'idle' },
          { id: 'coklat', colorTheme: 'brown', x: 20.8, y: 29.6, targetX: 20.8, targetY: 29.6, direction: 'down_left', state: 'peck' },
          { id: 'krem', colorTheme: 'cream', x: 22.3, y: 31.0, targetX: 22.3, targetY: 31.0, direction: 'up_left', state: 'idle' },
        ],
      },
      fridge: {
        ingredients: {
          mie: 4, beras: 4, susu: 4, telur: 4, tomat: 2, bayam: 2, jagung: 2, stroberi: 2, cabai: 2,
          ikan_nila: 1, ikan_mas: 1, udang: 1, ikan_tuna: 0, cumi_cumi: 0, kepiting_merah: 0, kerang_mutiara: 0,
          jamur_hutan: 0, madu_liar: 0, daun_herbal: 0, buah_beri: 0,
          bumbu_ramen: 0, daging_sapi: 0, tepung_kue: 0, es_krim: 0,
        },
        cookedDishes: [],
      },
      diningTable: createEmptyDiningTable(),
      fishingRecords: [],
    },
    social: createInitialSocial(),
    economy: createInitialEconomy(),
    nature: createInitialNature(),
    special: createInitialSpecial(),
    raceLeaderboards: { street: [], beach: [] },
    wordChainRecords: [],
    userProfiles: {},
    slotVitals: {},
    lastStapleRestockAt: now,
    gameDay: 1,
    gameMinutes: 540,
    lastClockAt: now,
    weather: 'clear',
    cats: createInitialCats(),
    inventories: {},
    progress: {},
    sleepCountdownEndsAt: null,
  };
}

export class HangoutRoom extends DurableObject<Env> {
  private worldCache: WorkerWorldState | null = null;
  private giveCooldown = new Map<string, number>();
  private interactCooldown = new Map<string, number>();
  private telescopeCooldown = new Map<string, number>();
  private whiteboardHistory: string[] = [];
  private rpsChallenges = new Map<string, { challengeId: string; fromId: string; fromNick: string; toId: string; toNick: string; expiresAt: number }>();
  private rpsMatches = new Map<string, { matchId: string; aId: string; aNick: string; bId: string; bNick: string; picks: Partial<Record<string, RpsChoice>>; endsAt: number; resolved: boolean }>();
  private clawSessions = new Map<string, { playerId: string; expiresAt: number }>();
  private ringTossSessions = new Map<string, { playerId: string; expiresAt: number }>();
  private fireflyCooldown = new Map<string, number>();
  private hideSeek: HideSeekState | null = null;
  private gartic: GarticRuntime | null = null;
  private wordChain: WordChainRuntime | null = null;
  private activeRaces: Partial<Record<RaceTrackId, ActiveRaceState>> = {};

  private getRaceLeaderboards(w: WorkerWorldState): Record<RaceTrackId, RaceLeaderboardEntry[]> {
    if (!w.raceLeaderboards) w.raceLeaderboards = { street: [], beach: [] };
    if (!Array.isArray(w.raceLeaderboards.street)) w.raceLeaderboards.street = [];
    if (!Array.isArray(w.raceLeaderboards.beach)) w.raceLeaderboards.beach = [];
    return w.raceLeaderboards;
  }

  private getWordChainRecords(w: WorkerWorldState): WordChainRecordEntry[] {
    if (!Array.isArray(w.wordChainRecords)) w.wordChainRecords = [];
    return w.wordChainRecords;
  }

  private recordWordChainStreak(w: WorkerWorldState, entry: WordChainRecordEntry): boolean {
    if (entry.streak < 3) return false;
    const cur = this.getWordChainRecords(w);
    const merged = [...cur, entry]
      .sort((a, b) => b.streak - a.streak || a.recordedAt - b.recordedAt)
      .slice(0, 5);
    const madeTop = merged.includes(entry);
    w.wordChainRecords = merged;
    return madeTop;
  }

  private findNextAliveWcIdx(wc: WordChainRuntime, fromIdx: number): number {
    const n = wc.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (fromIdx + step) % n;
      if (!wc.players[idx].eliminated) return idx;
    }
    return fromIdx;
  }

  private finishWordChainWorker(
    w: WorkerWorldState,
    winner: WordChainPlayerState | null,
    now: number
  ): { notice: string; econChanged: boolean } {
    const wc = this.wordChain!;
    wc.active = false;
    let econChanged = false;

    if (wc.isSolo) {
      const soloP = wc.players[0];
      const streak = wc.totalChain;
      wc.winnerNickname = streak >= 5 ? soloP.nickname : null;
      const entry = this.findSocketByPlayerId(soloP.playerId);
      if (entry?.att.player) {
        const expAmt = streak >= 15 ? 40 : streak >= 5 ? 20 : 5;
        const coinAmt = streak >= 15 ? 35 : streak >= 5 ? 15 : 0;
        if (coinAmt > 0) {
          const nextCoins = this.ensureCoins(w, entry.att.player.avatar.slot) + coinAmt;
          this.getEconomy(w).coins[entry.att.player.avatar.slot] = nextCoins;
          entry.att.player.coins = nextCoins;
          this.setAttachment(entry.ws, entry.att);
          econChanged = true;
        }
        this.awardExp(w, entry.ws, entry.att, expAmt);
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
      return { notice: summary, econChanged };
    }

    wc.winnerNickname = winner?.nickname ?? null;
    if (winner) {
      const winEntry = this.findSocketByPlayerId(winner.playerId);
      if (winEntry?.att.player) {
        const nextCoins = this.ensureCoins(w, winEntry.att.player.avatar.slot) + 45;
        this.getEconomy(w).coins[winEntry.att.player.avatar.slot] = nextCoins;
        winEntry.att.player.coins = nextCoins;
        this.setAttachment(winEntry.ws, winEntry.att);
        this.awardExp(w, winEntry.ws, winEntry.att, 50);
        econChanged = true;
      }
    }
    for (const wp of wc.players) {
      if (winner && wp.playerId === winner.playerId) continue;
      if (wp.wordsCount < 2) continue;
      const entry = this.findSocketByPlayerId(wp.playerId);
      if (!entry?.att.player) continue;
      const nextCoins = this.ensureCoins(w, entry.att.player.avatar.slot) + 15;
      this.getEconomy(w).coins[entry.att.player.avatar.slot] = nextCoins;
      entry.att.player.coins = nextCoins;
      this.setAttachment(entry.ws, entry.att);
      this.awardExp(w, entry.ws, entry.att, 15);
      econChanged = true;
    }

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
    return { notice: summary, econChanged };
  }

  private getPublicMinigames(w: WorkerWorldState): MinigameWorldState {
    const lb = this.getRaceLeaderboards(w);
    const wcRecs = this.getWordChainRecords(w);
    const garticPub: GarticState | null = this.gartic
      ? {
          active: this.gartic.active,
          roundId: this.gartic.roundId,
          drawerId: this.gartic.drawerId,
          drawerNickname: this.gartic.drawerNickname,
          maskedWord: this.gartic.maskedWord,
          wordLength: this.gartic.wordLength,
          category: this.gartic.category,
          endsAt: this.gartic.endsAt,
          guessedPlayerIds: [...this.gartic.guessedPlayerIds],
          lastRevealedWord: this.gartic.lastRevealedWord,
          feed: this.gartic.feed.map((f) => ({ ...f })),
        }
      : null;
    const wcPub: WordChainState | null = this.wordChain
      ? {
          active: this.wordChain.active,
          roundId: this.wordChain.roundId,
          mode: this.wordChain.mode,
          isSolo: this.wordChain.isSolo,
          startedByPlayerId: this.wordChain.startedByPlayerId,
          startedByNickname: this.wordChain.startedByNickname,
          players: this.wordChain.players.map((p) => ({ ...p })),
          currentTurnIndex: this.wordChain.currentTurnIndex,
          currentWord: this.wordChain.currentWord,
          currentPrompt: this.wordChain.currentPrompt,
          turnDurationMs: this.wordChain.turnDurationMs,
          turnEndsAt: this.wordChain.turnEndsAt,
          totalChain: this.wordChain.totalChain,
          history: this.wordChain.history.map((h) => ({ ...h })),
          lastEvent: this.wordChain.lastEvent ? { ...this.wordChain.lastEvent } : undefined,
          winnerNickname: this.wordChain.winnerNickname ?? null,
        }
      : null;
    const activeRaces: Partial<Record<RaceTrackId, ActiveRaceState>> = {};
    for (const tk of ['street', 'beach'] as RaceTrackId[]) {
      const r = this.activeRaces[tk];
      if (r) activeRaces[tk] = { ...r, participantIds: [...r.participantIds], finished: r.finished.map((f) => ({ ...f })) };
    }
    return {
      hideSeek: this.hideSeek ? { ...this.hideSeek, hiderIds: [...this.hideSeek.hiderIds], foundIds: [...this.hideSeek.foundIds] } : null,
      gartic: garticPub,
      wordChain: wcPub,
      activeRaces,
      raceLeaderboards: { street: lb.street.map((e) => ({ ...e })), beach: lb.beach.map((e) => ({ ...e })) },
      wordChainRecords: wcRecs.map((e) => ({ ...e })),
    };
  }

  private isPlayerRacing(playerId: string): boolean {
    for (const tk of ['street', 'beach'] as RaceTrackId[]) {
      const r = this.activeRaces[tk];
      if (r && r.participantIds.includes(playerId) && !r.finished.some((f) => f.playerId === playerId)) return true;
    }
    return false;
  }

  private async tickMinigames(w: WorkerWorldState, now: number): Promise<boolean> {
    let dirty = false;
    let notice: string | undefined;
    let econChanged = false;

    if (this.hideSeek?.active) {
      if (this.hideSeek.phase === 'hiding' && now >= this.hideSeek.hideEndsAt) {
        this.hideSeek.phase = 'seeking';
        dirty = true;
        notice = `🔍 Waktu sembunyi habis! ${this.hideSeek.seekerNickname} mulai mencari!`;
      } else if (this.hideSeek.phase === 'seeking' && now >= this.hideSeek.endsAt) {
        this.hideSeek.active = false;
        this.hideSeek.phase = 'ended';
        this.hideSeek.winner = 'hiders';
        const survivors = this.hideSeek.hiderIds.filter((id) => !this.hideSeek!.foundIds.includes(id));
        for (const sid of survivors) {
          const entry = this.findSocketByPlayerId(sid);
          if (!entry?.att.player) continue;
          const nextCoins = this.ensureCoins(w, entry.att.player.avatar.slot) + 40;
          this.getEconomy(w).coins[entry.att.player.avatar.slot] = nextCoins;
          entry.att.player.coins = nextCoins;
          this.setAttachment(entry.ws, entry.att);
          this.awardExp(w, entry.ws, entry.att, 50);
          econChanged = true;
        }
        dirty = true;
        notice = `🎉 Petak Umpet selesai! ${survivors.length} pemain yang bersembunyi MENANG! (+50 EXP, +40 🪙)`;
      }
    }

    if (this.gartic?.active && now >= this.gartic.endsAt) {
      const revealed = this.gartic.secretWord;
      this.gartic.active = false;
      this.gartic.lastRevealedWord = revealed;
      this.gartic.feed.push({
        id: `gf_${now}`,
        nickname: 'Sistem',
        text: `⏰ Waktu habis! Jawabannya adalah "${revealed.toUpperCase()}".`,
        correct: false,
        system: true,
        timestamp: now,
      });
      if (this.gartic.feed.length > 18) this.gartic.feed.splice(0, this.gartic.feed.length - 18);
      dirty = true;
      notice = notice ?? `🎨 Waktu Tebak Gambar habis! Jawabannya: ${revealed.toUpperCase()}`;
    }

    for (const tk of ['street', 'beach'] as RaceTrackId[]) {
      const r = this.activeRaces[tk];
      if (r && now - r.startedAt >= 600_000) {
        delete this.activeRaces[tk];
        dirty = true;
      }
    }

    if (this.wordChain?.active && now >= this.wordChain.turnEndsAt) {
      const wc = this.wordChain;
      const victim = wc.players[wc.currentTurnIndex];
      if (!victim) {
        wc.active = false;
        dirty = true;
      } else {
        victim.lives = Math.max(0, victim.lives - 1);
        if (victim.lives === 0) victim.eliminated = true;
        const alive = wc.players.filter((p) => !p.eliminated);
        if ((wc.isSolo && victim.eliminated) || (!wc.isSolo && alive.length <= 1)) {
          const fin = this.finishWordChainWorker(w, alive[0] ?? null, now);
          notice = notice ?? fin.notice;
          if (fin.econChanged) econChanged = true;
        } else {
          const fresh = pickStarterForMode(wc.mode);
          if (wc.mode === 'last_letter') {
            const unused = WORD_CHAIN_STARTERS.find((sw) => !wc.usedWords.has(sw)) ?? fresh.word;
            wc.currentWord = unused;
            wc.usedWords.add(unused);
            wc.currentPrompt = unused.slice(-1);
          } else {
            wc.currentWord = '';
            wc.currentPrompt = fresh.prompt;
          }
          if (!wc.isSolo) {
            wc.currentTurnIndex = this.findNextAliveWcIdx(wc, wc.currentTurnIndex);
          }
          wc.turnEndsAt = now + wc.turnDurationMs;
          const boomMsg = victim.eliminated
            ? `💥 BOOM! ${victim.nickname} GUGUR! Giliran ${wc.players[wc.currentTurnIndex].nickname}!`
            : `💥 BOOM! ${victim.nickname} kehilangan 1 nyawa (sisa ${victim.lives} ❤️)!`;
          wc.lastEvent = { kind: 'boom', text: boomMsg, playerId: victim.playerId, timestamp: now };
          notice = notice ?? boomMsg;
        }
        dirty = true;
      }
    }

    if (dirty) {
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w), notice });
      if (econChanged) this.broadcast('economy:updated', { economy: this.getEconomy(w) });
    }
    return dirty;
  }

  private async ensureWorld(): Promise<WorkerWorldState> {
    if (!this.worldCache) {
      const base = createInitialWorld();
      const map = await this.ctx.storage.get<unknown>([
        STORAGE_KEY_PROGRESS,
        STORAGE_KEY_WORLD,
        STORAGE_KEY_SOCIAL,
        STORAGE_KEY_PHOTO,
      ]);

      const progPack = map.get(STORAGE_KEY_PROGRESS) as
        | {
            progress?: Partial<Record<SlotId, SlotProgressState>>;
            inventories?: Partial<Record<SlotId, InventoryItem[]>>;
            economy?: EconomyWorldState;
            userProfiles?: Record<string, PersistedUserProfile>;
            slotVitals?: Partial<Record<SlotId, SlotVitalsState>>;
          }
        | undefined;
      const worldPack = map.get(STORAGE_KEY_WORLD) as
        | {
            coLiving?: CoLivingState;
            nature?: NatureWorldState;
            special?: SpecialZonesState;
            raceLeaderboards?: Record<RaceTrackId, RaceLeaderboardEntry[]>;
            wordChainRecords?: WordChainRecordEntry[];
            gameDay?: number;
            gameMinutes?: number;
            lastClockAt?: number;
            lastStapleRestockAt?: number;
            weather?: WeatherMode;
            cats?: CatRuntime[];
          }
        | undefined;
      const socialPack = map.get(STORAGE_KEY_SOCIAL) as
        | Omit<SocialWorldState, 'framedPhoto'>
        | undefined;
      const photoPack = map.get(STORAGE_KEY_PHOTO) as FramedPhotoState | null | undefined;

      let migratedFromLegacy = false;
      let legacy: WorkerWorldState | undefined;
      if (!progPack && !worldPack) {
        legacy = await this.ctx.storage.get<WorkerWorldState>('world_v2');
        if (legacy && typeof legacy === 'object') {
          migratedFromLegacy = true;
        }
      }

      const srcCo = worldPack?.coLiving ?? legacy?.coLiving;
      const mergedCo: CoLivingState = {
        garden:
          Array.isArray(srcCo?.garden) && srcCo.garden.length === 8
            ? srcCo.garden
            : base.coLiving.garden,
        coop:
          srcCo?.coop && Array.isArray(srcCo.coop.chickens)
            ? {
                ...base.coLiving.coop,
                ...srcCo.coop,
                chickens:
                  srcCo.coop.chickens.length === 3
                    ? srcCo.coop.chickens
                    : base.coLiving.coop.chickens,
              }
            : base.coLiving.coop,
        fridge: srcCo?.fridge
          ? {
              ingredients: { ...base.coLiving.fridge.ingredients, ...srcCo.fridge.ingredients },
              cookedDishes: Array.isArray(srcCo.fridge.cookedDishes)
                ? srcCo.fridge.cookedDishes
                : [],
            }
          : base.coLiving.fridge,
        diningTable:
          Array.isArray(srcCo?.diningTable) && srcCo.diningTable.length === 8
            ? srcCo.diningTable
            : base.coLiving.diningTable,
        fishingRecords: Array.isArray(srcCo?.fishingRecords)
          ? srcCo.fishingRecords.slice(0, 3)
          : [],
      };

      const srcSocial = socialPack ?? legacy?.social;
      const baseSocial = createInitialSocial();
      const mergedSocial: SocialWorldState = {
        pomodoro: srcSocial?.pomodoro ?? baseSocial.pomodoro,
        whiteboardGrid:
          typeof srcSocial?.whiteboardGrid === 'string' &&
          srcSocial.whiteboardGrid.length === WHITEBOARD_LEN
            ? srcSocial.whiteboardGrid
            : baseSocial.whiteboardGrid,
        mading: Array.isArray(srcSocial?.mading) ? srcSocial.mading.slice(0, 16) : [],
        wheel:
          srcSocial?.wheel && Array.isArray(srcSocial.wheel.options) && srcSocial.wheel.options.length >= 2
            ? srcSocial.wheel
            : baseSocial.wheel,
        framedPhoto:
          photoPack !== undefined
            ? photoPack
            : legacy?.social?.framedPhoto?.dataUrl
              ? legacy.social.framedPhoto
              : null,
      };

      const srcEcon = progPack?.economy ?? legacy?.economy;
      const mergedEcon: EconomyWorldState = {
        coins: srcEcon?.coins && typeof srcEcon.coins === 'object' ? { ...srcEcon.coins } : {},
        ownedDecor:
          srcEcon?.ownedDecor && typeof srcEcon.ownedDecor === 'object'
            ? { ...srcEcon.ownedDecor }
            : {},
        roomDecor:
          srcEcon?.roomDecor && typeof srcEcon.roomDecor === 'object'
            ? { ...srcEcon.roomDecor }
            : {},
        aquariums:
          srcEcon?.aquariums && typeof srcEcon.aquariums === 'object'
            ? { ...srcEcon.aquariums }
            : {},
      };

      const srcNat = worldPack?.nature ?? legacy?.nature;
      const mergedNat: NatureWorldState = {
        forageSpots:
          Array.isArray(srcNat?.forageSpots) && srcNat.forageSpots.length === 8
            ? srcNat.forageSpots
            : createInitialForageSpots(),
        boat: srcNat?.boat
          ? { ...srcNat.boat, seats: [null, null, null, null] }
          : createInitialNature().boat,
      };

      const srcSp = worldPack?.special ?? legacy?.special;
      const mergedSp: SpecialZonesState = {
        crystalCaveDiscovered: Boolean(srcSp?.crystalCaveDiscovered),
        discoveredBy: typeof srcSp?.discoveredBy === 'string' ? srcSp.discoveredBy : undefined,
        adminForceNightMarketOpen: Boolean(srcSp?.adminForceNightMarketOpen),
      };

      const srcLb = worldPack?.raceLeaderboards ?? legacy?.raceLeaderboards;
      const mergedLb: Record<RaceTrackId, RaceLeaderboardEntry[]> = {
        street: Array.isArray(srcLb?.street) ? srcLb.street.slice(0, 5) : [],
        beach: Array.isArray(srcLb?.beach) ? srcLb.beach.slice(0, 5) : [],
      };
      const srcWcRecs = worldPack?.wordChainRecords ?? legacy?.wordChainRecords;
      const mergedWcRecs: WordChainRecordEntry[] = Array.isArray(srcWcRecs) ? srcWcRecs.slice(0, 5) : [];

      const srcProg = progPack?.progress ?? legacy?.progress;
      const srcInv = progPack?.inventories ?? legacy?.inventories;
      const srcProfiles = progPack?.userProfiles ?? legacy?.userProfiles;
      const srcVitals = progPack?.slotVitals ?? legacy?.slotVitals;
      const srcDay = worldPack?.gameDay ?? legacy?.gameDay;
      const srcMins = worldPack?.gameMinutes ?? legacy?.gameMinutes;
      const srcClockAt = worldPack?.lastClockAt ?? legacy?.lastClockAt;
      const srcRestock = worldPack?.lastStapleRestockAt ?? legacy?.lastStapleRestockAt;
      const srcWeather = worldPack?.weather ?? legacy?.weather;
      const srcCats = worldPack?.cats ?? legacy?.cats;

      this.worldCache = {
        coLiving: mergedCo,
        social: mergedSocial,
        economy: mergedEcon,
        nature: mergedNat,
        special: mergedSp,
        raceLeaderboards: mergedLb,
        wordChainRecords: mergedWcRecs,
        userProfiles: srcProfiles && typeof srcProfiles === 'object' ? { ...srcProfiles } : {},
        slotVitals: srcVitals && typeof srcVitals === 'object' ? { ...srcVitals } : {},
        inventories: srcInv && typeof srcInv === 'object' ? { ...srcInv } : {},
        progress: srcProg && typeof srcProg === 'object' ? { ...srcProg } : {},
        gameDay: typeof srcDay === 'number' && srcDay >= 1 ? srcDay : 1,
        gameMinutes:
          typeof srcMins === 'number' ? ((Math.floor(srcMins) % 1440) + 1440) % 1440 : 540,
        lastClockAt: typeof srcClockAt === 'number' && srcClockAt > 0 ? srcClockAt : Date.now(),
        lastStapleRestockAt:
          typeof srcRestock === 'number' && srcRestock > 0 ? srcRestock : Date.now(),
        weather: srcWeather === 'rain' ? 'rain' : 'clear',
        cats: Array.isArray(srcCats) && srcCats.length === 2 ? srcCats : createInitialCats(),
        sleepCountdownEndsAt: null,
      };

      if (migratedFromLegacy) {
        await this.saveWorld(this.worldCache);
      }
    }
    this.advanceClock(this.worldCache);
    return this.worldCache;
  }

  private getSocial(w: WorkerWorldState): SocialWorldState {
    if (!w.social) w.social = createInitialSocial();
    const now = Date.now();
    const p = w.social.pomodoro;
    if (p.running && p.startedAt) {
      const rem = Math.max(0, p.remainingSec - Math.floor((now - p.startedAt) / 1000));
      if (rem === 0) { p.running = false; p.remainingSec = 0; p.startedAt = null; }
    }
    if (w.social.wheel.spinning && now - w.social.wheel.spinStartedAt >= 4300) {
      w.social.wheel.spinning = false;
    }
    return w.social;
  }

  private getNature(w: WorkerWorldState): NatureWorldState {
    if (!w.nature) w.nature = createInitialNature();
    return w.nature;
  }

  private getSpecial(w: WorkerWorldState): SpecialZonesState {
    if (!w.special) w.special = createInitialSpecial();
    return w.special;
  }

  private evictClosedNightMarket(w: WorkerWorldState): number {
    const sp = this.getSpecial(w);
    if (isNightMarketOpenWorker(w.gameMinutes, sp.adminForceNightMarketOpen)) return 0;
    let count = 0;
    for (const ws of this.ctx.getWebSockets()) {
      const att = this.getAttachment(ws);
      if (!att?.player || att.player.zoneId !== 'night_market') continue;
      att.player.zoneId = 'street';
      att.player.x = 28.6;
      att.player.y = 15.2;
      att.player.direction = 'down_left';
      att.player.state = 'idle';
      att.player.seatId = null;
      this.setAttachment(ws, att);
      this.broadcast('player:zone_changed', {
        playerId: att.player.id,
        nickname: att.player.nickname,
        zoneId: 'street',
        fromZoneId: 'night_market',
        x: att.player.x,
        y: att.player.y,
        direction: att.player.direction,
      });
      count++;
    }
    return count;
  }

  private removeFromBoat(w: WorkerWorldState, playerId: string): boolean {
    const seats = this.getNature(w).boat.seats;
    let changed = false;
    for (let i = 0; i < seats.length; i++) {
      if (seats[i] === playerId) { seats[i] = null; changed = true; }
    }
    return changed;
  }

  private advanceClock(w: WorkerWorldState): void {
    const now = Date.now();
    const elapsedSec = Math.floor((now - w.lastClockAt) / 1000);
    if (elapsedSec > 0) {
      w.lastClockAt += elapsedSec * 1000;
      const total = w.gameMinutes + elapsedSec;
      const dayInc = Math.floor(total / 1440);
      if (dayInc > 0) {
        w.gameDay += dayInc;
        this.getNature(w).forageSpots = createInitialForageSpots();
      }
      w.gameMinutes = total % 1440;
    }
  }

  private async saveWorld(w: WorkerWorldState): Promise<void> {
    const social = this.getSocial(w);
    const { framedPhoto, ...socialWithoutPhoto } = social;
    // Pisahkan ke 4 key mandiri agar TIDAK PERNAH melampaui limit 128 KiB per key di Cloudflare DO!
    await this.ctx.storage.put({
      [STORAGE_KEY_PROGRESS]: {
        progress: w.progress ?? {},
        inventories: w.inventories ?? {},
        economy: this.getEconomy(w),
        userProfiles: w.userProfiles ?? {},
        slotVitals: w.slotVitals ?? {},
      },
      [STORAGE_KEY_WORLD]: {
        coLiving: w.coLiving,
        nature: this.getNature(w),
        special: this.getSpecial(w),
        raceLeaderboards: this.getRaceLeaderboards(w),
        wordChainRecords: this.getWordChainRecords(w),
        gameDay: w.gameDay,
        gameMinutes: w.gameMinutes,
        lastClockAt: w.lastClockAt,
        lastStapleRestockAt: w.lastStapleRestockAt,
        weather: w.weather,
        cats: w.cats,
      },
      [STORAGE_KEY_SOCIAL]: socialWithoutPhoto,
    });
    try {
      await this.ctx.storage.put(STORAGE_KEY_PHOTO, framedPhoto ?? null);
    } catch {
      // Abaikan jika foto bingkai terlalu besar — progress/EXP/koin tetap 100% tersimpan aman!
    }
  }

  private ensureVitals(w: WorkerWorldState, slot: SlotId): SlotVitalsState {
    if (!w.slotVitals) w.slotVitals = {};
    let v = w.slotVitals[slot];
    if (!v || typeof v.hunger !== 'number' || typeof v.hygiene !== 'number') {
      v = { hunger: 85, hygiene: 85, sparkleTrail: true };
      w.slotVitals[slot] = v;
    }
    return v;
  }

  private ensureInv(w: WorkerWorldState, slot: SlotId): InventoryItem[] {
    let inv = w.inventories[slot];
    if (!Array.isArray(inv)) {
      inv = [];
      w.inventories[slot] = inv;
    }
    return inv;
  }

  private ensureProg(w: WorkerWorldState, slot: SlotId): SlotProgressState {
    let pr = w.progress[slot];
    if (!pr || pr.level < 1) {
      pr = { level: 1, exp: 0 };
      w.progress[slot] = pr;
    }
    return pr;
  }

  private getEconomy(w: WorkerWorldState): EconomyWorldState {
    if (!w.economy) w.economy = createInitialEconomy();
    return w.economy;
  }

  private ensureCoins(w: WorkerWorldState, slot: SlotId): number {
    const ec = this.getEconomy(w);
    const cur = ec.coins[slot];
    if (typeof cur !== 'number' || !Number.isFinite(cur) || cur < 0) {
      ec.coins[slot] = STARTING_COINS;
      return STARTING_COINS;
    }
    return Math.floor(cur);
  }

  private ensureOwnedDecor(w: WorkerWorldState, slot: SlotId): DecorItemId[] {
    const ec = this.getEconomy(w);
    let arr = ec.ownedDecor[slot];
    if (!Array.isArray(arr)) { arr = []; ec.ownedDecor[slot] = arr; }
    return arr;
  }

  private ensureRoomDecor(w: WorkerWorldState, slot: SlotId): RoomDecorSlots {
    const ec = this.getEconomy(w);
    let map = ec.roomDecor[slot];
    if (!map || typeof map !== 'object') { map = {}; ec.roomDecor[slot] = map; }
    return map;
  }

  private ensureAquarium(w: WorkerWorldState, slot: SlotId): AquariumFishEntry[] {
    const ec = this.getEconomy(w);
    let arr = ec.aquariums[slot];
    if (!Array.isArray(arr)) { arr = []; ec.aquariums[slot] = arr; }
    return arr;
  }

  private canAdd(inv: InventoryItem[], itemId: ItemId): boolean {
    return inv.some((i) => i.itemId === itemId) || inv.length < MAX_INVENTORY_SLOTS;
  }

  private addInv(inv: InventoryItem[], itemId: ItemId, qty: number): boolean {
    const ex = inv.find((i) => i.itemId === itemId);
    if (ex) { ex.qty += qty; return true; }
    if (inv.length >= MAX_INVENTORY_SLOTS) return false;
    inv.push({ itemId, qty });
    return true;
  }

  private removeInv(inv: InventoryItem[], itemId: ItemId, qty: number): boolean {
    const idx = inv.findIndex((i) => i.itemId === itemId);
    if (idx === -1 || inv[idx].qty < qty) return false;
    inv[idx].qty -= qty;
    if (inv[idx].qty <= 0) inv.splice(idx, 1);
    return true;
  }

  private awardExp(w: WorkerWorldState, ws: WebSocket, att: SocketAttachment, amount: number): void {
    const p = att.player;
    if (!p) return;
    const pr = this.ensureProg(w, p.avatar.slot);
    pr.exp += amount;
    let leveledUp = false;
    while (pr.exp >= pr.level * 100) {
      pr.exp -= pr.level * 100;
      pr.level += 1;
      leveledUp = true;
    }
    p.level = pr.level;
    p.exp = pr.exp;
    this.setAttachment(ws, att);
    this.broadcast('player:exp_gained', {
      playerId: p.id,
      nickname: p.nickname,
      amount,
      level: pr.level,
      exp: pr.exp,
      expNeeded: pr.level * 100,
      leveledUp,
    });
  }

  private getSleepVote(w: WorkerWorldState) {
    const players = this.getActivePlayers();
    const sleepingCount = players.filter((p) => p.state === 'sleep').length;
    const canSleepSkip = w.gameMinutes >= 1080 || w.gameMinutes < 360;
    return {
      sleepingCount,
      totalOnline: players.length,
      countdownEndsAt: canSleepSkip ? w.sleepCountdownEndsAt : null,
      canSleepSkip,
    };
  }

  private async evaluateSleepAndSchedule(w: WorkerWorldState): Promise<void> {
    const vote = this.getSleepVote(w);
    if (vote.canSleepSkip && vote.totalOnline >= 1 && vote.sleepingCount === vote.totalOnline) {
      if (w.sleepCountdownEndsAt === null) {
        w.sleepCountdownEndsAt = Date.now() + 5000;
      }
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 200, w.sleepCountdownEndsAt));
    } else {
      w.sleepCountdownEndsAt = null;
    }
    this.broadcast('sleep:vote_status', this.getSleepVote(w));
  }

  private async scheduleNextAlarm(w: WorkerWorldState): Promise<void> {
    if (this.getActivePlayers().length === 0) return;
    const now = Date.now();
    const fastTick = Boolean(this.hideSeek?.active || this.gartic?.active || this.wordChain?.active);
    let target = now + (fastTick ? 1000 : 4500);
    if (w.sleepCountdownEndsAt) target = Math.min(target, w.sleepCountdownEndsAt);
    if (this.hideSeek?.active) {
      target = Math.min(target, this.hideSeek.phase === 'hiding' ? this.hideSeek.hideEndsAt : this.hideSeek.endsAt);
    }
    if (this.gartic?.active) target = Math.min(target, this.gartic.endsAt);
    if (this.wordChain?.active) target = Math.min(target, this.wordChain.turnEndsAt);
    await this.ctx.storage.setAlarm(Math.max(now + 250, target));
  }

  async alarm(): Promise<void> {
    const w = await this.ensureWorld();
    const pruned = await this.pruneStaleSockets(w);
    const socks = this.ctx.getWebSockets();
    const activeEntries: Array<{ ws: WebSocket; att: SocketAttachment; p: PlayerState }> = [];
    for (const ws of socks) {
      const att = this.getAttachment(ws);
      if (att?.player) activeEntries.push({ ws, att, p: att.player });
    }
    if (activeEntries.length === 0) {
      if (pruned) await this.saveWorld(w);
      return;
    }

    const now = Date.now();

    // 1. Cek selesai hitung mundur tidur bersama 5 detik!
    const vote = this.getSleepVote(w);
    if (
      w.sleepCountdownEndsAt !== null &&
      now >= w.sleepCountdownEndsAt &&
      vote.canSleepSkip &&
      vote.totalOnline >= 1 &&
      vote.sleepingCount === vote.totalOnline
    ) {
      w.sleepCountdownEndsAt = null;
      if (w.gameMinutes >= 360) w.gameDay += 1;
      w.gameMinutes = 360;
      w.lastClockAt = now;
      w.weather = 'clear';
      for (const plot of w.coLiving.garden) {
        if (plot.crop && plot.growDurationMs > 0) plot.plantedAt -= Math.round(plot.growDurationMs * 0.45);
      }
      if (w.coLiving.coop.eggsInNest < 6) w.coLiving.coop.eggsInNest += 1;
      this.getNature(w).forageSpots = createInitialForageSpots();

      const wokenPlayers: Array<{ playerId: string; x: number; y: number }> = [];
      for (const entry of activeEntries) {
        if (entry.p.zoneId === 'forest') {
          entry.p.x = entry.p.seatId === 'forest_tent_2' ? 12.2 : 9.0;
          entry.p.y = 10.1;
        } else {
          const bedId = entry.p.sleepBedId ?? entry.p.avatar.slot;
          const wake = BED_WAKE_SPOTS[bedId] ?? SLOT_SPAWN_SPOTS[entry.p.avatar.slot];
          entry.p.x = wake.x;
          entry.p.y = wake.y;
        }
        entry.p.state = 'idle';
        entry.p.sleepBedId = null;
        entry.p.seatId = null;
        this.setAttachment(entry.ws, entry.att);
        wokenPlayers.push({ playerId: entry.p.id, x: entry.p.x, y: entry.p.y });
      }

      await this.saveWorld(w);
      this.broadcast('world:morning_skip', {
        gameDay: w.gameDay,
        gameMinutes: w.gameMinutes,
        weather: w.weather,
        coLiving: w.coLiving,
        wokenPlayers,
        clock: { gameDay: w.gameDay, gameMinutes: w.gameMinutes, syncedAt: now },
      });
      this.broadcast('nature:updated', { nature: this.getNature(w) });
      for (const entry of activeEntries) {
        this.awardExp(w, entry.ws, entry.att, 20);
      }
      await this.saveWorld(w);
      this.broadcast('sleep:vote_status', this.getSleepVote(w));
      await this.scheduleNextAlarm(w);
      return;
    }

    // 2. Auto-clear piring kosong > 45 detik
    for (const slot of w.coLiving.diningTable) {
      if (slot.dishId && slot.portionsLeft === 0 && slot.emptiedAt && now - slot.emptiedAt >= 45_000) {
        slot.dishId = null;
        slot.cookedBy = '';
        slot.portionsLeft = 0;
        slot.placedAt = 0;
        slot.emptiedAt = undefined;
      }
    }

    // 3. Tick Kucing AI
    const occupiedBeds = new Set<SlotId>();
    for (const e of activeEntries) {
      if (e.p.state === 'sleep' && e.p.sleepBedId) occupiedBeds.add(e.p.sleepBedId);
    }
    for (const cat of w.cats) {
      cat.x = cat.targetX;
      cat.y = cat.targetY;
      if (cat.holdTicks > 0) { cat.holdTicks--; continue; }
      const roll = Math.random();
      if (roll < 0.55) {
        const s = CAT_WANDER_SPOTS[Math.floor(Math.random() * CAT_WANDER_SPOTS.length)];
        cat.direction = directionFromDelta(s.x - cat.x, s.y - cat.y, cat.direction);
        cat.targetX = s.x; cat.targetY = s.y; cat.state = 'walk'; cat.sleepBedId = null; cat.holdTicks = 1;
      } else if (roll < 0.8) {
        const s = CAT_SIT_SPOTS[Math.floor(Math.random() * CAT_SIT_SPOTS.length)];
        cat.direction = directionFromDelta(s.x - cat.x, s.y - cat.y, cat.direction);
        cat.targetX = s.x; cat.targetY = s.y; cat.state = 'sit'; cat.sleepBedId = null; cat.holdTicks = 2;
      } else {
        const free = CAT_SLEEP_SPOTS.filter((s) => !s.bedId || !occupiedBeds.has(s.bedId));
        const s = free[Math.floor(Math.random() * free.length)] ?? CAT_SLEEP_SPOTS[0];
        cat.direction = directionFromDelta(s.x - cat.x, s.y - cat.y, cat.direction);
        cat.targetX = s.x; cat.targetY = s.y; cat.state = 'sleep'; cat.sleepBedId = s.bedId; cat.holdTicks = 3;
      }
    }

    // 4. Tick Ayam, Telur, & Restock Bahan Pokok
    if (w.coLiving.coop.eggsInNest < 6 && now >= w.coLiving.coop.nextEggAt) {
      w.coLiving.coop.eggsInNest = Math.min(6, w.coLiving.coop.eggsInNest + 1);
      w.coLiving.coop.nextEggAt = now + (now < w.coLiving.coop.fedBoostUntil ? 36_000 : 68_000);
    }
    const isFed = now < w.coLiving.coop.fedBoostUntil;
    w.coLiving.coop.chickens.forEach((ch, idx) => {
      ch.x = ch.targetX; ch.y = ch.targetY;
      const roll = Math.random();
      if (isFed && roll < 0.65) {
        const s = CHICKEN_FEED_SPOTS[idx % CHICKEN_FEED_SPOTS.length];
        ch.direction = directionFromDelta(s.x - ch.x, s.y - ch.y, ch.direction);
        ch.targetX = s.x; ch.targetY = s.y; ch.state = 'peck';
      } else if (roll < 0.6) {
        const s = CHICKEN_ROAM_SPOTS[Math.floor(Math.random() * CHICKEN_ROAM_SPOTS.length)];
        ch.direction = directionFromDelta(s.x - ch.x, s.y - ch.y, ch.direction);
        ch.targetX = s.x; ch.targetY = s.y; ch.state = 'walk';
      } else {
        ch.state = roll < 0.85 ? 'peck' : 'idle';
      }
    });
    if (now - w.lastStapleRestockAt >= 45_000) {
      w.lastStapleRestockAt = now;
      const inv = w.coLiving.fridge.ingredients;
      if ((inv.mie ?? 0) < 3) inv.mie = (inv.mie ?? 0) + 1;
      if ((inv.beras ?? 0) < 3) inv.beras = (inv.beras ?? 0) + 1;
      if ((inv.susu ?? 0) < 3) inv.susu = (inv.susu ?? 0) + 1;
      if ((inv.telur ?? 0) < 2) inv.telur = (inv.telur ?? 0) + 1;
    }

    let natureRespawned = false;
    for (const sp of this.getNature(w).forageSpots) {
      if (sp.picked && sp.respawnAt > 0 && now >= sp.respawnAt) {
        sp.picked = false;
        sp.respawnAt = 0;
        sp.itemId = FORAGE_ITEMS[Math.floor(Math.random() * FORAGE_ITEMS.length)];
        natureRespawned = true;
      }
    }

    const evictedNm = this.evictClosedNightMarket(w);
    await this.tickMinigames(w, now);
    await this.saveWorld(w);
    this.broadcast('cats:updated', { cats: w.cats.map(({ holdTicks: _h, ...pub }) => pub) });
    this.broadcast('coliving:updated', { coLiving: w.coLiving });
    if (natureRespawned) this.broadcast('nature:updated', { nature: this.getNature(w) });
    if (evictedNm > 0) {
      this.broadcast('special:updated', {
        special: this.getSpecial(w),
        notice: '🏮 Pasar Malam tutup (lewat 03:00)! Pengunjung kembali ke Jalan Kompleks.',
      });
    }
    this.broadcast('world:clock', { gameDay: w.gameDay, gameMinutes: w.gameMinutes, syncedAt: now });
    await this.scheduleNextAlarm(w);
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
    att.lastSeenAt = Date.now();
    ws.serializeAttachment(att);
  }
  private getConfiguredAdminIds(): Set<string> {
    const raw = [this.env.ADMIN_DISCORD_IDS, this.env.ADMIN_DISCORD_ID]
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
  private isOwnerAdminDiscordId(discordUserId?: string): boolean {
    if (!discordUserId) return false;
    return this.getConfiguredAdminIds().has(discordUserId.trim());
  }
  private isPlayerAdmin(player: PlayerState): boolean {
    return player.avatar.slot === 'ilkom_1' || this.isOwnerAdminDiscordId(player.discordUserId);
  }
  private async evictSocket(
    w: WorkerWorldState,
    targetWs: WebSocket,
    targetAtt: SocketAttachment,
    code: number,
    reason: string,
    clientEvent?: { type: string; data: unknown }
  ): Promise<boolean> {
    const leavingPlayer = targetAtt.player;
    if (!leavingPlayer) return false;
    const leftId = leavingPlayer.id;

    if (clientEvent) {
      this.sendTo(targetWs, clientEvent.type, clientEvent.data);
    }

    const vit = this.ensureVitals(w, leavingPlayer.avatar.slot);
    vit.hunger = leavingPlayer.hunger;
    vit.hygiene = leavingPlayer.hygiene;
    vit.sparkleTrail = leavingPlayer.sparkleTrail;

    targetAtt.player = null;
    this.setAttachment(targetWs, targetAtt);
    try {
      targetWs.close(code, reason);
    } catch {
      /* already closed */
    }

    this.broadcast('player:left', { playerId: leftId }, targetWs);
    if (this.removeFromBoat(w, leftId)) {
      this.broadcast('nature:updated', { nature: this.getNature(w) }, targetWs);
    }
    let mgDirty = false;
    let mgNotice: string | undefined;
    if (this.hideSeek?.active) {
      if (this.hideSeek.seekerId === leftId) {
        this.hideSeek.active = false;
        this.hideSeek.phase = 'ended';
        this.hideSeek.winner = null;
        mgDirty = true;
        mgNotice = '🙈 Petak Umpet dibatalkan karena Pencari meninggalkan ruangan.';
      } else if (this.hideSeek.hiderIds.includes(leftId)) {
        this.hideSeek.hiderIds = this.hideSeek.hiderIds.filter((id) => id !== leftId);
        this.hideSeek.foundIds = this.hideSeek.foundIds.filter((id) => id !== leftId);
        mgDirty = true;
        const rem = this.hideSeek.hiderIds.filter((id) => !this.hideSeek!.foundIds.includes(id));
        if (rem.length === 0) {
          this.hideSeek.active = false;
          this.hideSeek.phase = 'ended';
          this.hideSeek.winner = 'seeker';
          mgNotice = `🎉 Petak Umpet selesai! Pencari ${this.hideSeek.seekerNickname} MENANG!`;
        }
      }
    }
    if (this.gartic?.active && this.gartic.drawerId === leftId) {
      const rev = this.gartic.secretWord;
      this.gartic.active = false;
      this.gartic.lastRevealedWord = rev;
      mgDirty = true;
      mgNotice = mgNotice ?? `🎨 Penggambar keluar! Jawaban ronde tadi: ${rev.toUpperCase()}.`;
    }
    if (this.wordChain?.active) {
      const wc = this.wordChain;
      const pIdx = wc.players.findIndex((p) => p.playerId === leftId);
      if (pIdx !== -1 && !wc.players[pIdx].eliminated) {
        wc.players[pIdx].eliminated = true;
        wc.players[pIdx].lives = 0;
        mgDirty = true;
        const alive = wc.players.filter((p) => !p.eliminated);
        if (wc.isSolo || alive.length <= 1) {
          const fin = this.finishWordChainWorker(w, alive[0] ?? null, Date.now());
          mgNotice = mgNotice ?? fin.notice;
          if (fin.econChanged) this.broadcast('economy:updated', { economy: this.getEconomy(w) }, targetWs);
        } else if (wc.currentTurnIndex === pIdx) {
          wc.currentTurnIndex = this.findNextAliveWcIdx(wc, pIdx);
          wc.turnEndsAt = Date.now() + wc.turnDurationMs;
        }
      }
    }
    for (const tk of ['street', 'beach'] as RaceTrackId[]) {
      const r = this.activeRaces[tk];
      if (r && r.participantIds.includes(leftId)) {
        r.participantIds = r.participantIds.filter((id) => id !== leftId);
        if (r.participantIds.length === 0 || r.participantIds.every((id) => r.finished.some((f) => f.playerId === id))) {
          delete this.activeRaces[tk];
        }
        mgDirty = true;
      }
    }
    if (mgDirty) {
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w), notice: mgNotice }, targetWs);
    }
    return true;
  }
  private async pruneStaleSockets(w: WorkerWorldState, excludeWs?: WebSocket): Promise<boolean> {
    const now = Date.now();
    let pruned = false;
    for (const client of this.ctx.getWebSockets()) {
      if (excludeWs && client === excludeWs) continue;
      const ca = this.getAttachment(client);
      if (!ca?.player) continue;
      if (typeof ca.lastSeenAt !== 'number') {
        ca.lastSeenAt = now;
        this.setAttachment(client, ca);
        continue;
      }
      if (now - ca.lastSeenAt > STALE_SOCKET_MS) {
        const ok = await this.evictSocket(w, client, ca, 4003, 'Connection timed out');
        if (ok) pruned = true;
      }
    }
    if (pruned) {
      this.broadcast('room:slots_updated', { occupiedSlots: this.getOccupiedSlots() });
      await this.evaluateSleepAndSchedule(w);
    }
    return pruned;
  }
  private async evictDuplicateDiscordUser(
    w: WorkerWorldState,
    discordUserId: string,
    excludeWs: WebSocket
  ): Promise<boolean> {
    let evicted = false;
    for (const client of this.ctx.getWebSockets()) {
      if (client === excludeWs) continue;
      const ca = this.getAttachment(client);
      if (ca?.player?.discordUserId === discordUserId) {
        const ok = await this.evictSocket(w, client, ca, 4002, 'Replaced by newer session', {
          type: 'session:replaced',
          data: { message: 'Sesi lamamu digantikan karena kamu masuk dari perangkat atau tab baru.' },
        });
        if (ok) evicted = true;
      }
    }
    if (evicted) {
      this.broadcast('room:slots_updated', { occupiedSlots: this.getOccupiedSlots() });
    }
    return evicted;
  }
  private async vacateSlotForOwnerAdmin(
    w: WorkerWorldState,
    targetSlot: SlotId,
    requesterWs: WebSocket
  ): Promise<boolean> {
    let occWs: WebSocket | null = null;
    let occAtt: SocketAttachment | null = null;
    for (const client of this.ctx.getWebSockets()) {
      if (client === requesterWs) continue;
      const ca = this.getAttachment(client);
      if (ca?.player?.avatar.slot === targetSlot) {
        occWs = client;
        occAtt = ca;
        break;
      }
    }
    if (!occWs || !occAtt?.player) return true;
    const occ = occAtt.player;
    if (this.isOwnerAdminDiscordId(occ.discordUserId)) return false;

    const occupied = this.getOccupiedSlots(occ.id);
    const freeSlot = ALL_SLOTS.find((s) => s !== targetSlot && !occupied[s]);
    if (!freeSlot) {
      await this.evictSocket(w, occWs, occAtt, 4001, 'Reclaimed by Owner Admin', {
        type: 'admin:kicked',
        data: { message: 'Slot [ILKOM 1] diambil alih kembali oleh Admin pemilik saat apartemen penuh (8/8).' },
      });
      return true;
    }

    const oldVit = this.ensureVitals(w, targetSlot);
    oldVit.hunger = occ.hunger;
    oldVit.hygiene = occ.hygiene;
    oldVit.sparkleTrail = occ.sparkleTrail;

    const spawn = SLOT_SPAWN_SPOTS[freeSlot];
    const prog = this.ensureProg(w, freeSlot);
    const vit = this.ensureVitals(w, freeSlot);
    occ.avatar = { ...occ.avatar, slot: freeSlot };
    occ.zoneId = 'apartment';
    occ.x = spawn.x;
    occ.y = spawn.y;
    occ.direction = spawn.dir;
    occ.state = 'idle';
    occ.sleepBedId = null;
    occ.seatId = null;
    occ.heldItem = null;
    occ.heldItemId = null;
    occ.onScooter = false;
    occ.level = prog.level;
    occ.exp = prog.exp;
    occ.coins = this.ensureCoins(w, freeSlot);
    occ.hunger = vit.hunger;
    occ.hygiene = vit.hygiene;
    occ.sparkleTrail = prog.level >= 8 && vit.sparkleTrail !== false;
    this.setAttachment(occWs, occAtt);

    if (occ.discordUserId) {
      if (!w.userProfiles) w.userProfiles = {};
      const pk = `dc_${occ.discordUserId}`;
      if (!w.userProfiles[pk] || w.userProfiles[pk].slot === targetSlot) {
        w.userProfiles[pk] = {
          slot: freeSlot,
          avatar: { ...occ.avatar },
          nickname: occ.nickname,
          updatedAt: Date.now(),
        };
      }
    }

    this.broadcast('player:avatar_updated', {
      playerId: occ.id,
      avatar: occ.avatar,
      level: occ.level,
      exp: occ.exp,
      coins: occ.coins,
    });
    this.sendTo(occWs, 'inventory:updated', { inventory: this.ensureInv(w, freeSlot) });
    this.broadcast('player:stats_updated', {
      playerId: occ.id,
      hunger: occ.hunger,
      hygiene: occ.hygiene,
    });
    this.broadcast('player:held_updated', { playerId: occ.id, heldItem: null });
    this.broadcast('player:zone_changed', {
      playerId: occ.id,
      nickname: occ.nickname,
      zoneId: occ.zoneId,
      x: occ.x,
      y: occ.y,
      direction: occ.direction,
    });
    this.broadcast('player:updated', {
      playerId: occ.id,
      x: occ.x,
      y: occ.y,
      direction: occ.direction,
      state: occ.state,
      sleepBedId: null,
      seatId: null,
      teleported: true,
    });
    this.broadcast('coliving:updated', {
      coLiving: w.coLiving,
      notice: `👑 Slot [ILKOM 1] dikembalikan ke Admin; ${occ.nickname} dipindahkan ke ${SLOT_DISPLAY_NAMES[freeSlot]}.`,
    });
    return true;
  }
  private getActivePlayers(): PlayerState[] {
    const list: PlayerState[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      const att = this.getAttachment(ws);
      if (att?.player) list.push(att.player);
    }
    return list;
  }
  private findSocketByPlayerId(playerId: string): { ws: WebSocket; att: SocketAttachment } | null {
    for (const ws of this.ctx.getWebSockets()) {
      const att = this.getAttachment(ws);
      if (att?.player?.id === playerId) return { ws, att };
    }
    return null;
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
    try { ws.send(JSON.stringify({ type, data })); } catch { /* closed */ }
  }
  private broadcast(type: string, data: unknown, excludeWs?: WebSocket): void {
    const raw = JSON.stringify({ type, data });
    for (const client of this.ctx.getWebSockets()) {
      if (excludeWs && client === excludeWs) continue;
      const att = this.getAttachment(client);
      if (!att?.player) continue;
      try { client.send(raw); } catch { /* closed */ }
    }
  }
  private broadcastZone(zoneId: WorldZoneId, type: string, data: unknown, excludeWs?: WebSocket): void {
    const raw = JSON.stringify({ type, data });
    for (const client of this.ctx.getWebSockets()) {
      if (excludeWs && client === excludeWs) continue;
      const att = this.getAttachment(client);
      if (!att?.player || (att.player.zoneId ?? 'apartment') !== zoneId) continue;
      try { client.send(raw); } catch { /* closed */ }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/slots') {
      const w = await this.ensureWorld();
      await this.pruneStaleSockets(w);
      return jsonResponse({ occupiedSlots: this.getOccupiedSlots() });
    }
    if (url.pathname === '/photo' && request.method === 'POST') {
      let body: { id?: string; mime?: string; base64?: string; takenBy?: string; gameDay?: number };
      try {
        body = (await request.json()) as { id?: string; mime?: string; base64?: string; takenBy?: string; gameDay?: number };
      } catch {
        return jsonResponse({ error: 'Invalid photo JSON' }, 400);
      }
      const id = typeof body.id === 'string' && /^[a-z0-9_-]{6,32}$/i.test(body.id) ? body.id : '';
      const mime = body.mime === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const base64 = typeof body.base64 === 'string' ? body.base64 : '';
      if (!id || !base64 || base64.length > 2_000_000) {
        return jsonResponse({ error: 'Foto tidak valid atau terlalu besar.' }, 400);
      }
      const CHUNK_SIZE = 80_000;
      const chunks: string[] = [];
      for (let i = 0; i < base64.length; i += CHUNK_SIZE) {
        chunks.push(base64.slice(i, i + CHUNK_SIZE));
      }
      const putObj: Record<string, unknown> = {
        [`pm_${id}`]: {
          id,
          mime,
          chunks: chunks.length,
          takenBy: typeof body.takenBy === 'string' ? body.takenBy.slice(0, 32) : 'Penghuni',
          gameDay: typeof body.gameDay === 'number' ? Math.max(1, Math.floor(body.gameDay)) : 1,
          createdAt: Date.now(),
        },
      };
      chunks.forEach((c, idx) => {
        putObj[`pc_${id}_${idx}`] = c;
      });

      const idxList = (await this.ctx.storage.get<string[]>('photo_vault_index')) ?? [];
      const nextIdx = [id, ...idxList.filter((x) => x !== id)];
      const toDelete: string[] = [];
      while (nextIdx.length > 25) {
        const oldId = nextIdx.pop()!;
        const oldMeta = await this.ctx.storage.get<{ chunks?: number }>(`pm_${oldId}`);
        toDelete.push(`pm_${oldId}`);
        const count = oldMeta?.chunks ?? 0;
        for (let i = 0; i < count; i++) toDelete.push(`pc_${oldId}_${i}`);
      }
      putObj['photo_vault_index'] = nextIdx;
      await this.ctx.storage.put(putObj);
      if (toDelete.length > 0) await this.ctx.storage.delete(toDelete);
      return jsonResponse({ ok: true, id });
    }
    const photoGet = url.pathname.match(/^\/photo\/([a-z0-9_-]{6,32})$/i);
    if (photoGet && request.method === 'GET') {
      const id = photoGet[1];
      const meta = await this.ctx.storage.get<{
        id: string;
        mime: string;
        chunks: number;
        takenBy: string;
        gameDay: number;
        createdAt: number;
      }>(`pm_${id}`);
      if (!meta || !meta.chunks) return jsonResponse({ error: 'Foto tidak ditemukan.' }, 404);
      const keys = Array.from({ length: meta.chunks }, (_, i) => `pc_${id}_${i}`);
      const partsMap = await this.ctx.storage.get<string>(keys);
      let base64 = '';
      for (const k of keys) {
        const part = partsMap.get(k);
        if (typeof part !== 'string') return jsonResponse({ error: 'Data foto tidak lengkap.' }, 404);
        base64 += part;
      }
      return jsonResponse({ ...meta, base64 });
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      this.setAttachment(server, { playerId: crypto.randomUUID().slice(0, 12), player: null, lastSeenAt: Date.now() });
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Expected WebSocket upgrade', { status: 426 });
  }

  async webSocketMessage(ws: WebSocket, rawMsg: string | ArrayBuffer): Promise<void> {
    if (typeof rawMsg !== 'string') return;
    let parsed: { type?: string; payload?: Record<string, unknown> };
    try {
      parsed = JSON.parse(rawMsg) as { type?: string; payload?: Record<string, unknown> };
    } catch { return; }

    const type = parsed.type;
    const payload = (parsed.payload ?? {}) as Record<string, unknown>;
    if (!type) return;

    const att = this.getAttachment(ws);
    if (!att) return;
    if (type === 'ping') {
      this.setAttachment(ws, att);
      this.sendTo(ws, 'pong', { t: Date.now() });
      return;
    }

    if (type === 'room:join') {
      const roomId = sanitizeRoomId(payload.roomId);
      const nickname = sanitizeNickname(payload.nickname);
      const avatar = sanitizeAvatar(payload.avatar as Partial<AvatarConfig> | undefined);
      const autoPickIfTaken = Boolean(payload.autoPickIfTaken);
      const cleanDiscordId =
        typeof payload.discordUserId === 'string' && payload.discordUserId.trim()
          ? payload.discordUserId.trim().slice(0, 64)
          : undefined;

      const w = await this.ensureWorld();
      if (!w.userProfiles) w.userProfiles = {};

      // 1. Bersihkan koneksi zombie/mati (>65s tanpa heartbeat) & ganti sesi lama akun Discord yang sama (anti ghost clone!)
      await this.pruneStaleSockets(w, ws);
      if (cleanDiscordId) {
        await this.evictDuplicateDiscordUser(w, cleanDiscordId, ws);
      }

      const profileKey = cleanDiscordId ? `dc_${cleanDiscordId}` : null;
      const savedProfile = profileKey ? w.userProfiles[profileKey] : undefined;
      const isOwnerAdmin = this.isOwnerAdminDiscordId(cleanDiscordId);
      const hasOwnerAdmin = this.hasConfiguredOwnerAdmin();

      // Pulihkan avatar & slot terakhir akun Discord ini secara otomatis (sync HP <-> Laptop!)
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

      const claimedByOtherDiscord = new Set<SlotId>();
      if (profileKey) {
        for (const [pk, prof] of Object.entries(w.userProfiles)) {
          if (pk !== profileKey && prof?.slot && VALID_SLOTS.has(prof.slot)) {
            claimedByOtherDiscord.add(prof.slot);
          }
        }
      }

      let chosenSlot: SlotId = avatar.slot;
      const preferredSlot: SlotId = chosenSlot;
      let wasAutoBumped = false;
      let joinNotice: string | undefined;

      // Jika Owner Admin dikonfigurasi, lindungi [ILKOM 1] khusus untuknya
      if (isOwnerAdmin && chosenSlot === 'ilkom_1') {
        await this.vacateSlotForOwnerAdmin(w, 'ilkom_1', ws);
      }

      const occupied = this.getOccupiedSlots(att.playerId);
      const isSlotAllowed = (s: SlotId) => !(hasOwnerAdmin && !isOwnerAdmin && s === 'ilkom_1');

      if (!isSlotAllowed(chosenSlot)) {
        if (!autoPickIfTaken) {
          this.sendTo(ws, 'room:join_error', {
            code: 'SLOT_TAKEN',
            message: 'Slot 👑 Ilkom 1 khusus untuk Admin pemilik ruangan.',
            occupiedSlots: occupied,
          });
          return;
        }
        const alt =
          ALL_SLOTS.find((s) => isSlotAllowed(s) && !occupied[s] && !claimedByOtherDiscord.has(s)) ??
          ALL_SLOTS.find((s) => isSlotAllowed(s) && !occupied[s]);
        if (!alt) {
          this.sendTo(ws, 'room:join_error', {
            code: 'ROOM_FULL',
            message: 'Apartemen sudah penuh (kamar lain sedang terisi).',
            occupiedSlots: occupied,
          });
          return;
        }
        chosenSlot = alt;
        wasAutoBumped = true;
      }

      if (
        autoPickIfTaken &&
        !savedProfile &&
        !occupied[chosenSlot] &&
        claimedByOtherDiscord.has(chosenSlot)
      ) {
        const unclaimedFree = ALL_SLOTS.find(
          (s) => isSlotAllowed(s) && !occupied[s] && !claimedByOtherDiscord.has(s)
        );
        if (unclaimedFree) chosenSlot = unclaimedFree;
      }

      const owner = occupied[chosenSlot];
      if (owner) {
        if (!autoPickIfTaken) {
          this.sendTo(ws, 'room:join_error', { code: 'SLOT_TAKEN', message: `Slot ${SLOT_DISPLAY_NAMES[chosenSlot]} sudah dipakai oleh ${owner.nickname}.`, occupiedSlots: occupied });
          return;
        }
        const free =
          ALL_SLOTS.find((s) => isSlotAllowed(s) && !occupied[s] && !claimedByOtherDiscord.has(s)) ??
          ALL_SLOTS.find((s) => isSlotAllowed(s) && !occupied[s]);
        if (!free) {
          this.sendTo(ws, 'room:join_error', { code: 'ROOM_FULL', message: 'Apartemen sudah penuh (8/8 kamar terisi).', occupiedSlots: occupied });
          return;
        }
        chosenSlot = free;
        wasAutoBumped = true;
        joinNotice = `Slot ${SLOT_DISPLAY_NAMES[preferredSlot]} sedang dipakai ${owner.nickname}, kamu sementara masuk ke ${SLOT_DISPLAY_NAMES[chosenSlot]}.`;
      }

      const finalAvatar: AvatarConfig = { ...avatar, slot: chosenSlot };
      if (profileKey) {
        // Jangan timpa slot permanen user jika ia hanya sementara tergeser karena slotnya sedang dipakai orang lain!
        if (!wasAutoBumped || !savedProfile) {
          w.userProfiles[profileKey] = {
            slot: chosenSlot,
            avatar: finalAvatar,
            nickname,
            updatedAt: Date.now(),
          };
        } else {
          w.userProfiles[profileKey] = {
            ...savedProfile,
            nickname,
            updatedAt: Date.now(),
          };
        }
      }

      const inv = this.ensureInv(w, chosenSlot);
      const prog = this.ensureProg(w, chosenSlot);
      const coins = this.ensureCoins(w, chosenSlot);
      const vitals = this.ensureVitals(w, chosenSlot);
      await this.saveWorld(w);
      const spawn = SLOT_SPAWN_SPOTS[chosenSlot];

      const player: PlayerState = {
        id: att.playerId,
        roomId,
        zoneId: 'apartment',
        nickname,
        discordUserId: cleanDiscordId,
        x: spawn.x,
        y: spawn.y,
        direction: spawn.dir,
        state: 'idle',
        sleepBedId: null,
        seatId: null,
        heldItemId: null,
        heldItem: null,
        fishingBobber: null,
        hunger: vitals.hunger,
        hygiene: vitals.hygiene,
        level: prog.level,
        exp: prog.exp,
        coins,
        onScooter: false,
        sparkleTrail: prog.level >= 8 && vitals.sparkleTrail !== false,
        isSpeaking: false,
        avatar: finalAvatar,
      };

      att.player = player;
      this.setAttachment(ws, att);

      const players = this.getActivePlayers();
      const occupiedSlots = this.getOccupiedSlots();
      this.sendTo(ws, 'room:state', {
        selfId: player.id,
        roomId,
        players,
        occupiedSlots,
        isOwnerAdmin,
        joinNotice,
        weather: w.weather,
        cats: w.cats.map(({ holdTicks: _h, ...pub }) => pub),
        coLiving: w.coLiving,
        social: this.getSocial(w),
        economy: this.getEconomy(w),
        nature: this.getNature(w),
        special: this.getSpecial(w),
        minigames: this.getPublicMinigames(w),
        inventory: inv,
        clock: { gameDay: w.gameDay, gameMinutes: w.gameMinutes, syncedAt: Date.now() },
        sleepVote: this.getSleepVote(w),
      });
      this.broadcast('player:joined', { player }, ws);
      this.broadcast('room:slots_updated', { occupiedSlots });
      await this.evaluateSleepAndSchedule(w);
      await this.scheduleNextAlarm(w);
      return;
    }

    const player = att.player;
    if (!player) return;

    if (type === 'player:move') {
      const wasSleeping = player.state === 'sleep';
      const z = player.zoneId ?? 'apartment';
      const isFrozenSeeker = Boolean(this.hideSeek?.active && this.hideSeek.phase === 'hiding' && this.hideSeek.seekerId === player.id);
      if (!isFrozenSeeker) {
        player.x = clampGridX(Number(payload.x), z);
        player.y = clampGridY(Number(payload.y), z);
      }
      if (VALID_DIRECTIONS.has(payload.direction as Direction)) player.direction = payload.direction as Direction;
      if (VALID_STATES.has(payload.state as CharacterState)) player.state = isFrozenSeeker ? 'idle' : (payload.state as CharacterState);
      player.sleepBedId = player.state === 'sleep' ? (isValidSlot(payload.sleepBedId) ? payload.sleepBedId : player.avatar.slot) : null;
      player.seatId = typeof payload.seatId === 'string' && payload.seatId ? payload.seatId.slice(0, 40) : null;
      const fb = payload.fishingBobber as { gx?: number; gy?: number } | null | undefined;
      player.fishingBobber =
        player.state === 'fishing' && fb && Number.isFinite(fb.gx) && Number.isFinite(fb.gy)
          ? { gx: roundCoord(fb.gx!), gy: roundCoord(fb.gy!) }
          : null;
      if (typeof payload.onScooter === 'boolean') {
        const racingNow = this.isPlayerRacing(player.id);
        player.onScooter = payload.onScooter && (player.level >= 2 || racingNow) && z !== 'rooftop' && z !== 'crystal_cave' && player.state !== 'sleep' && player.state !== 'swim';
      }
      if (typeof payload.sparkleTrail === 'boolean') {
        player.sparkleTrail = player.level >= 8 && payload.sparkleTrail;
      }
      this.setAttachment(ws, att);
      this.broadcastZone(z, 'player:updated', {
        playerId: player.id,
        x: player.x,
        y: player.y,
        direction: player.direction,
        state: player.state,
        sleepBedId: player.sleepBedId,
        seatId: player.seatId,
        fishingBobber: player.fishingBobber,
        onScooter: Boolean(player.onScooter),
        sparkleTrail: Boolean(player.sparkleTrail),
      }, ws);
      if (wasSleeping !== (player.state === 'sleep')) {
        const w = await this.ensureWorld();
        await this.evaluateSleepAndSchedule(w);
        await this.saveWorld(w);
      }
      return;
    }

    if (type === 'player:avatar') {
      const next = sanitizeAvatar(payload.avatar as Partial<AvatarConfig> | undefined);
      const slotChanged = next.slot !== player.avatar.slot;
      const w = await this.ensureWorld();
      if (slotChanged) {
        await this.pruneStaleSockets(w, ws);
        const isOwner = this.isOwnerAdminDiscordId(player.discordUserId);
        if (next.slot === 'ilkom_1' && this.hasConfiguredOwnerAdmin() && !isOwner) {
          this.sendTo(ws, 'slot:rejected', {
            slot: next.slot,
            ownerNickname: 'Admin',
            message: 'Slot 👑 Ilkom 1 khusus untuk Admin pemilik ruangan.',
            occupiedSlots: this.getOccupiedSlots(),
          });
          return;
        }
        if (next.slot === 'ilkom_1' && isOwner) {
          await this.vacateSlotForOwnerAdmin(w, 'ilkom_1', ws);
        }
        const occupied = this.getOccupiedSlots(player.id);
        const owner = occupied[next.slot];
        if (owner) {
          this.sendTo(ws, 'slot:rejected', { slot: next.slot, ownerNickname: owner.nickname, message: `Slot ${SLOT_DISPLAY_NAMES[next.slot]} sedang dipakai oleh ${owner.nickname}.`, occupiedSlots: this.getOccupiedSlots() });
          return;
        }
        const oldVit = this.ensureVitals(w, player.avatar.slot);
        oldVit.hunger = player.hunger;
        oldVit.hygiene = player.hygiene;
        oldVit.sparkleTrail = player.sparkleTrail;

        const spawn = SLOT_SPAWN_SPOTS[next.slot];
        player.zoneId = 'apartment';
        player.x = spawn.x; player.y = spawn.y; player.direction = spawn.dir;
        player.state = 'idle'; player.sleepBedId = null; player.seatId = null;
        player.heldItem = null; player.heldItemId = null;
        const prog = this.ensureProg(w, next.slot);
        const vit = this.ensureVitals(w, next.slot);
        player.level = prog.level; player.exp = prog.exp;
        player.coins = this.ensureCoins(w, next.slot);
        player.hunger = vit.hunger;
        player.hygiene = vit.hygiene;
        player.onScooter = false;
        player.sparkleTrail = prog.level >= 8 && vit.sparkleTrail !== false;
      }
      player.avatar = next;
      if (player.discordUserId) {
        if (!w.userProfiles) w.userProfiles = {};
        w.userProfiles[`dc_${player.discordUserId}`] = {
          slot: next.slot,
          avatar: { ...next },
          nickname: player.nickname,
          updatedAt: Date.now(),
        };
      }
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.broadcast('player:avatar_updated', { playerId: player.id, avatar: player.avatar, level: player.level, exp: player.exp, coins: player.coins });
      if (slotChanged) {
        this.sendTo(ws, 'inventory:updated', { inventory: this.ensureInv(w, next.slot) });
        this.broadcast('player:stats_updated', { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene });
        this.broadcast('room:slots_updated', { occupiedSlots: this.getOccupiedSlots() });
        this.broadcast('player:held_updated', { playerId: player.id, heldItem: null });
        this.broadcast('player:zone_changed', { playerId: player.id, nickname: player.nickname, zoneId: player.zoneId, x: player.x, y: player.y, direction: player.direction });
        this.broadcast('player:updated', { playerId: player.id, x: player.x, y: player.y, direction: player.direction, state: player.state, sleepBedId: null, seatId: null, teleported: true });
      }
      return;
    }

    if (type === 'player:speaking') {
      player.isSpeaking = Boolean(payload.isSpeaking);
      this.setAttachment(ws, att);
      this.broadcast('player:speaking_updated', { playerId: player.id, isSpeaking: player.isSpeaking }, ws);
      return;
    }

    if (type === 'player:chat') {
      const message = typeof payload.message === 'string' ? payload.message.trim().replace(/\s+/g, ' ').slice(0, 90) : '';
      if (!message) return;
      if (this.gartic?.active) {
        const normG = normalizeGuessText(message);
        const normS = normalizeGuessText(this.gartic.secretWord);
        if (player.id === this.gartic.drawerId && normS.length >= 2 && normG.includes(normS)) {
          return;
        }
        if (player.id !== this.gartic.drawerId && normG === normS) {
          if (!this.gartic.guessedPlayerIds.includes(player.id)) {
            const w = await this.ensureWorld();
            const isFirst = this.gartic.guessedPlayerIds.length === 0;
            this.gartic.guessedPlayerIds.push(player.id);
            const nextCoins = this.ensureCoins(w, player.avatar.slot) + 20;
            this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
            player.coins = nextCoins;
            this.setAttachment(ws, att);
            this.awardExp(w, ws, att, 25);
            if (isFirst) {
              const dr = this.findSocketByPlayerId(this.gartic.drawerId);
              if (dr) this.awardExp(w, dr.ws, dr.att, 10);
            }
            const now = Date.now();
            this.gartic.feed.push({
              id: `gf_${now}_${Math.random().toString(36).slice(2, 5)}`,
              nickname: player.nickname,
              text: `🎉 ${player.nickname} berhasil menebak dengan benar! (+25 EXP, +20 🪙)`,
              correct: true,
              timestamp: now,
            });
            const nonDrawers = this.getActivePlayers().filter((p) => p.id !== this.gartic!.drawerId);
            if (nonDrawers.length > 0 && nonDrawers.every((p) => this.gartic!.guessedPlayerIds.includes(p.id))) {
              this.gartic.active = false;
              this.gartic.lastRevealedWord = this.gartic.secretWord;
              this.gartic.feed.push({
                id: `gf_end_${now}`,
                nickname: 'Sistem',
                text: `🏆 Semua menebak benar! Kata rahasia: "${this.gartic.secretWord.toUpperCase()}".`,
                correct: true,
                system: true,
                timestamp: now,
              });
            }
            if (this.gartic.feed.length > 18) this.gartic.feed.splice(0, this.gartic.feed.length - 18);
            await this.saveWorld(w);
            this.broadcast('minigames:updated', {
              minigames: this.getPublicMinigames(w),
              notice: `🎉 ${player.nickname} berhasil menebak dengan benar! (+25 EXP, +20 🪙)`,
            });
            this.broadcast('economy:updated', { economy: this.getEconomy(w) });
          }
          return;
        }
      }
      this.broadcast('player:chat_message', { playerId: player.id, nickname: player.nickname, message, timestamp: Date.now() });
      return;
    }

    if (type === 'player:emote') {
      const emote = typeof payload.emote === 'string' ? payload.emote.trim() : '';
      if (!ALLOWED_EMOTES.has(emote)) return;
      this.broadcast('player:emote_triggered', { playerId: player.id, emote, timestamp: Date.now() });
      return;
    }

    if (type === 'player:interact') {
      if (!isValidSlot(payload.stationId)) return;
      const message = typeof payload.message === 'string' ? payload.message.trim().replace(/\s+/g, ' ').slice(0, 90) : '';
      if (!message) return;
      const stationId = payload.stationId;
      const w = await this.ensureWorld();
      const inv = this.ensureInv(w, player.avatar.slot);
      const majorItem = `major_${stationId}` as ItemId;
      const added = this.addInv(inv, majorItem, 1);

      player.x = clampGridX(typeof payload.x === 'number' ? payload.x : player.x);
      player.y = clampGridY(typeof payload.y === 'number' ? payload.y : player.y);
      if (VALID_DIRECTIONS.has(payload.direction as Direction)) player.direction = payload.direction as Direction;
      player.state = `interact_${stationId}` as CharacterState;
      player.sleepBedId = null; player.seatId = null;
      if (added) { player.heldItemId = stationId; player.heldItem = majorItem; }
      this.setAttachment(ws, att);

      this.broadcastZone(player.zoneId ?? 'apartment', 'player:interaction_triggered', {
        playerId: player.id, stationId, heldItemId: player.heldItemId ?? undefined, heldItem: player.heldItem ?? null,
        message, x: player.x, y: player.y, direction: player.direction, state: player.state, durationMs: 4600, timestamp: Date.now(),
      });
      this.sendTo(ws, 'inventory:updated', { inventory: inv });
      if (!added) this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
      const now = Date.now();
      if (now - (this.interactCooldown.get(player.id) ?? 0) >= 30_000) {
        this.interactCooldown.set(player.id, now);
        this.awardExp(w, ws, att, 10);
      }
      await this.saveWorld(w);
      return;
    }

    if (type === 'player:jump') {
      if (player.state === 'sleep') return;
      this.broadcastZone(player.zoneId ?? 'apartment', 'player:jumped', { playerId: player.id, timestamp: Date.now() }, ws);
      return;
    }

    if (type === 'player:social') {
      const kind = payload.kind as SocialActionKind;
      const targetPlayerId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      if (!VALID_SOCIAL_KINDS.has(kind) || !targetPlayerId || targetPlayerId === player.id) return;
      const target = this.getActivePlayers().find((p) => p.id === targetPlayerId);
      if (!target || (target.zoneId ?? 'apartment') !== (player.zoneId ?? 'apartment')) return;
      this.broadcastZone(player.zoneId ?? 'apartment', 'player:social_triggered', { kind, fromPlayerId: player.id, toPlayerId: target.id, fromNickname: player.nickname, toNickname: target.nickname, timestamp: Date.now() });
      return;
    }

    if (type === 'player:give_item') {
      const targetId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      const itemId = payload.itemId as ItemId;
      if (!targetId || targetId === player.id || !isValidItemId(itemId)) return;
      const targetEntry = this.findSocketByPlayerId(targetId);
      if (!targetEntry?.att.player) return;

      const w = await this.ensureWorld();
      const fromBag = this.ensureInv(w, player.avatar.slot);
      const toBag = this.ensureInv(w, targetEntry.att.player.avatar.slot);
      if (!fromBag.some((i) => i.itemId === itemId && i.qty >= 1)) return;
      if (!this.canAdd(toBag, itemId)) {
        this.sendTo(ws, 'inventory:full', { message: `Tas ${targetEntry.att.player.nickname} sedang penuh (16/16 slot)!` });
        return;
      }

      this.removeInv(fromBag, itemId, 1);
      this.addInv(toBag, itemId, 1);
      if (player.heldItem === itemId && !fromBag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }

      const item = WORKER_ITEMS[itemId];
      this.sendTo(ws, 'inventory:updated', { inventory: fromBag });
      this.sendTo(targetEntry.ws, 'inventory:updated', { inventory: toBag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcastZone(player.zoneId ?? 'apartment', 'player:item_gifted', {
        fromPlayerId: player.id, toPlayerId: targetEntry.att.player.id,
        fromNickname: player.nickname, toNickname: targetEntry.att.player.nickname,
        itemId, itemName: item.name, icon: item.icon, timestamp: Date.now(),
      });
      const now = Date.now();
      if (now - (this.giveCooldown.get(player.id) ?? 0) >= 15_000) {
        this.giveCooldown.set(player.id, now);
        this.awardExp(w, ws, att, 10);
      }
      await this.saveWorld(w);
      return;
    }

    if (type === 'player:feed_player') {
      const targetId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      const itemId = payload.itemId as ItemId;
      if (!targetId || targetId === player.id || !isValidItemId(itemId)) return;
      const item = WORKER_ITEMS[itemId];
      if (!item.edible && !item.isRawFish) return;
      const targetEntry = this.findSocketByPlayerId(targetId);
      if (!targetEntry?.att.player) return;

      const w = await this.ensureWorld();
      const fromBag = this.ensureInv(w, player.avatar.slot);
      if (!this.removeInv(fromBag, itemId, 1)) return;
      if (player.heldItem === itemId && !fromBag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }

      const restore = item.hungerRestore ?? 10;
      targetEntry.att.player.hunger = Math.min(100, (targetEntry.att.player.hunger ?? 85) + restore);
      this.setAttachment(targetEntry.ws, targetEntry.att);

      this.sendTo(ws, 'inventory:updated', { inventory: fromBag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('player:stats_updated', { playerId: targetEntry.att.player.id, hunger: targetEntry.att.player.hunger, hygiene: targetEntry.att.player.hygiene });
      this.broadcastZone(player.zoneId ?? 'apartment', 'player:fed_friend', {
        fromPlayerId: player.id, toPlayerId: targetEntry.att.player.id,
        fromNickname: player.nickname, toNickname: targetEntry.att.player.nickname,
        itemId, itemName: item.name, icon: item.icon, hungerRestore: restore, isRawFish: Boolean(item.isRawFish), timestamp: Date.now(),
      });
      const now = Date.now();
      if (now - (this.giveCooldown.get(player.id) ?? 0) >= 15_000) {
        this.giveCooldown.set(player.id, now);
        this.awardExp(w, ws, att, 10);
      }
      await this.saveWorld(w);
      return;
    }

    if (type === 'admin:kick') {
      if (!this.isPlayerAdmin(player)) {
        this.sendTo(ws, 'admin:error', { message: 'Hanya Admin [ILKOM 1] yang dapat mengeluarkan pemain.' });
        return;
      }
      const targetId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      if (!targetId || targetId === player.id) return;
      const w = await this.ensureWorld();
      await this.pruneStaleSockets(w, ws);
      const targetEntry = this.findSocketByPlayerId(targetId);
      if (!targetEntry?.att.player) return;

      const targetNick = targetEntry.att.player.nickname;
      await this.evictSocket(w, targetEntry.ws, targetEntry.att, 4001, 'Kicked by Admin', {
        type: 'admin:kicked',
        data: { message: 'Kamu telah dikeluarkan dari apartemen oleh Admin [ILKOM 1].' },
      });
      await this.saveWorld(w);
      this.broadcast('room:slots_updated', { occupiedSlots: this.getOccupiedSlots() });
      await this.evaluateSleepAndSchedule(w);
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `👑 ${targetNick} dikeluarkan dari ruangan oleh Admin.` });
      return;
    }

    if (type === 'cat:pet') {
      const catId = payload.catId;
      if (catId !== 'mochi' && catId !== 'oreo') return;
      const w = await this.ensureWorld();
      const cat = w.cats.find((c) => c.id === catId);
      if (!cat) return;
      cat.x = cat.targetX; cat.y = cat.targetY; cat.state = 'sit'; cat.sleepBedId = null; cat.lastPetAt = Date.now(); cat.holdTicks = 2;
      await this.saveWorld(w);
      this.broadcast('cat:petted', { catId: cat.id, playerId: player.id, nickname: player.nickname, x: cat.x, y: cat.y, timestamp: Date.now() });
      this.broadcast('cats:updated', { cats: w.cats.map(({ holdTicks: _h, ...pub }) => pub) });
      return;
    }

    if (type === 'room:weather') {
      const w = await this.ensureWorld();
      w.weather = payload.weather === 'rain' ? 'rain' : 'clear';
      await this.saveWorld(w);
      this.broadcast('room:weather_updated', { weather: w.weather, byNickname: player.nickname });
      return;
    }

    if (type === 'player:stats') {
      const h = Number(payload.hunger);
      const hy = Number(payload.hygiene);
      const prevH = player.hunger;
      const prevHy = player.hygiene;
      if (Number.isFinite(h)) player.hunger = Math.max(0, Math.min(100, Math.round(h)));
      if (Number.isFinite(hy)) player.hygiene = Math.max(0, Math.min(100, Math.round(hy)));
      this.setAttachment(ws, att);
      const w = await this.ensureWorld();
      const vit = this.ensureVitals(w, player.avatar.slot);
      vit.hunger = player.hunger;
      vit.hygiene = player.hygiene;
      if (Math.abs(player.hunger - prevH) >= 2 || Math.abs(player.hygiene - prevHy) >= 2 || player.hygiene === 100 || player.hunger === 100) {
        await this.saveWorld(w);
      }
      this.broadcast('player:stats_updated', { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene }, ws);
      return;
    }

    if (type === 'garden:plant') {
      const plotId = Number(payload.plotId);
      const crop = payload.crop as CropId;
      if (!Number.isInteger(plotId) || !VALID_CROPS.has(crop)) return;
      const w = await this.ensureWorld();
      const plot = w.coLiving.garden.find((p) => p.id === plotId);
      if (!plot || plot.crop !== null) return;
      plot.crop = crop; plot.plantedAt = Date.now(); plot.growDurationMs = CROP_GROW_MS[crop]; plot.watered = false; plot.plantedBy = player.nickname;
      await this.saveWorld(w);
      const meta = CROP_LABELS[crop];
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `${meta.icon} ${player.nickname} menanam ${meta.name} di Kebun Bersama!` });
      return;
    }

    if (type === 'garden:water') {
      const plotId = Number(payload.plotId);
      if (!Number.isInteger(plotId)) return;
      const w = await this.ensureWorld();
      const plot = w.coLiving.garden.find((p) => p.id === plotId);
      if (!plot || !plot.crop || plot.watered) return;
      const elapsed = Math.max(0, Date.now() - plot.plantedAt);
      const rem = plot.growDurationMs - elapsed;
      if (rem <= 1000) return;
      plot.growDurationMs = elapsed + Math.max(2000, Math.round(rem * 0.6));
      plot.watered = true;
      const meta = CROP_LABELS[plot.crop];
      this.awardExp(w, ws, att, 5);
      await this.saveWorld(w);
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `💧 ${player.nickname} menyiram ${meta.name} (tumbuh 40% lebih cepat!)` });
      return;
    }

    if (type === 'garden:harvest') {
      const plotId = Number(payload.plotId);
      if (!Number.isInteger(plotId)) return;
      const w = await this.ensureWorld();
      const plot = w.coLiving.garden.find((p) => p.id === plotId);
      if (!plot || !plot.crop || Date.now() - plot.plantedAt < plot.growDurationMs - 800) return;
      const inv = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(inv, plot.crop)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
        return;
      }
      const crop = plot.crop;
      this.addInv(inv, crop, 2);
      plot.crop = null; plot.plantedAt = 0; plot.growDurationMs = 0; plot.watered = false; plot.plantedBy = undefined;
      const meta = CROP_LABELS[crop];
      this.awardExp(w, ws, att, 15);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: inv, floatText: `+2 ${meta.icon} ${meta.name}` });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `${meta.icon} ${player.nickname} memanen 2 ${meta.name} ke Tas!` });
      return;
    }

    if (type === 'coop:feed') {
      const w = await this.ensureWorld();
      const now = Date.now();
      w.coLiving.coop.fedBoostUntil = now + 90_000;
      const rem = w.coLiving.coop.nextEggAt - now;
      if (rem > 10_000) w.coLiving.coop.nextEggAt = now + Math.max(8_000, Math.round(rem * 0.5));
      w.coLiving.coop.chickens.forEach((ch, idx) => {
        const s = CHICKEN_FEED_SPOTS[idx % CHICKEN_FEED_SPOTS.length];
        ch.direction = directionFromDelta(s.x - ch.x, s.y - ch.y, ch.direction);
        ch.targetX = s.x; ch.targetY = s.y; ch.state = 'peck';
      });
      this.awardExp(w, ws, att, 5);
      await this.saveWorld(w);
      this.broadcast('coop:fed', { playerId: player.id, nickname: player.nickname, timestamp: now });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `🌽 ${player.nickname} memberi pakan ayam! Produksi telur makin cepat!` });
      return;
    }

    if (type === 'coop:collect') {
      const w = await this.ensureWorld();
      if (w.coLiving.coop.eggsInNest <= 0) return;
      const inv = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(inv, 'telur')) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
        return;
      }
      const count = w.coLiving.coop.eggsInNest;
      w.coLiving.coop.eggsInNest = 0;
      const now = Date.now();
      w.coLiving.coop.nextEggAt = now + (now < w.coLiving.coop.fedBoostUntil ? 36_000 : 68_000);
      this.addInv(inv, 'telur', count);
      this.awardExp(w, ws, att, 10);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: inv, floatText: `+${count} 🥚 Telur Segar` });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `🥚 ${player.nickname} mengambil ${count} Telur Segar ke Tas!` });
      return;
    }

    if (type === 'fish:reel') {
      const w = await this.ensureWorld();
      const inv = this.ensureInv(w, player.avatar.slot);
      const r = Math.random();
      let catchId: FishCatchId = 'ikan_nila';
      let label = 'Ikan Nila';
      let icon = '🐟';
      let isBoot = false;
      let weightKg = 1.5;
      if (player.zoneId === 'beach') {
        if (r < 0.32) { catchId = 'ikan_tuna'; label = 'Ikan Tuna'; icon = '🐟'; weightKg = Math.round((4.5 + Math.random() * 10.0) * 10) / 10; }
        else if (r < 0.62) { catchId = 'cumi_cumi'; label = 'Cumi-Cumi'; icon = '🦑'; weightKg = Math.round((0.9 + Math.random() * 2.5) * 10) / 10; }
        else if (r < 0.86) { catchId = 'kepiting_merah'; label = 'Kepiting Merah'; icon = '🦀'; weightKg = Math.round((0.8 + Math.random() * 1.8) * 10) / 10; }
        else { catchId = 'kerang_mutiara'; label = 'Kerang Mutiara'; icon = '🐚'; weightKg = Math.round((0.3 + Math.random() * 0.8) * 10) / 10; }
      } else if (player.zoneId === 'crystal_cave') {
        if (r < 0.42) { catchId = 'ikan_kristal'; label = 'Ikan Kristal'; icon = '💎'; weightKg = Math.round((1.2 + Math.random() * 3.0) * 10) / 10; }
        else if (r < 0.78) { catchId = 'axolotl_cahaya'; label = 'Axolotl Bercahaya'; icon = '🦎'; weightKg = Math.round((0.5 + Math.random() * 1.4) * 10) / 10; }
        else { catchId = 'mutiara_gua'; label = 'Mutiara Gua'; icon = '🐚'; weightKg = Math.round((0.4 + Math.random() * 0.9) * 10) / 10; }
      } else if (r < 0.38) { catchId = 'ikan_nila'; label = 'Ikan Nila'; icon = '🐟'; weightKg = Math.round((1.0 + Math.random() * 3.5) * 10) / 10; }
      else if (r < 0.68) { catchId = 'ikan_mas'; label = 'Ikan Mas'; icon = '🐠'; weightKg = Math.round((0.8 + Math.random() * 4.4) * 10) / 10; }
      else if (r < 0.9) { catchId = 'udang'; label = 'Udang Segar'; icon = '🦐'; weightKg = Math.round((0.2 + Math.random() * 1.0) * 10) / 10; }
      else { catchId = 'sepatu_bot'; label = 'Sepatu Bot Tua'; icon = '👢'; weightKg = 0.9; isBoot = true; }

      if (!this.canAdd(inv, catchId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
        return;
      }
      this.addInv(inv, catchId, 1);

      let brokeRecord = false;
      if (!isBoot) {
        const prevTop = w.coLiving.fishingRecords[0]?.weightKg ?? 0;
        if (weightKg > prevTop) brokeRecord = true;
        w.coLiving.fishingRecords.push({ catchId: catchId as AquariumFishId, label, weightKg, caughtBy: player.nickname, caughtAt: Date.now() });
        w.coLiving.fishingRecords.sort((a, b) => b.weightKg - a.weightKg);
        if (w.coLiving.fishingRecords.length > 3) w.coLiving.fishingRecords.length = 3;
        this.awardExp(w, ws, att, brokeRecord ? 50 : 20);
      }

      await this.saveWorld(w);
      const floatText = isBoot ? '+1 👢 Sepatu Bot Tua' : `+1 ${icon} ${label} (${weightKg} kg)`;
      const notice = isBoot
        ? `👢 ${player.nickname} mancing malah dapat Sepatu Bot Tua 😂`
        : brokeRecord
          ? `🏆 REKOR BARU! ${player.nickname} menangkap ${icon} ${label} (${weightKg} kg)!`
          : `${icon} ${player.nickname} menangkap ${label} (${weightKg} kg) ke Tas!`;

      this.sendTo(ws, 'inventory:updated', { inventory: inv, floatText });
      this.broadcast('fish:caught', { playerId: player.id, nickname: player.nickname, catchId, label, icon, weightKg, isBoot, brokeRecord, timestamp: Date.now() });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice });
      return;
    }

    if (type === 'kitchen:cook') {
      const recipeId = payload.recipeId as RecipeId;
      const recipe = WORKER_RECIPES[recipeId];
      if (!recipe) return;
      if (recipe.minLevel && player.level < recipe.minLevel) {
        this.sendTo(ws, 'inventory:full', { message: `Resep ${recipe.name} terbuka di Level ${recipe.minLevel}!` });
        return;
      }
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      const fridgeInv = w.coLiving.fridge.ingredients;
      const bagQty = (id: ItemId) => bag.find((i) => i.itemId === id)?.qty ?? 0;
      const totalQty = (id: IngredientId) => bagQty(id) + (fridgeInv[id] ?? 0);

      let fishToUse: 'ikan_nila' | 'ikan_mas' | null = null;
      if (recipe.requiresAnyFish) {
        if (bagQty('ikan_nila') >= 1) fishToUse = 'ikan_nila';
        else if (bagQty('ikan_mas') >= 1) fishToUse = 'ikan_mas';
        else if ((fridgeInv.ikan_nila ?? 0) >= 1) fishToUse = 'ikan_nila';
        else if ((fridgeInv.ikan_mas ?? 0) >= 1) fishToUse = 'ikan_mas';
        else return;
      }
      for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
        if (totalQty(ing) < qty) return;
      }

      const simBag = bag.map((i) => ({ ...i }));
      const consume = (id: IngredientId, needed: number, targetBag: InventoryItem[], mutateFridge: boolean) => {
        const inB = targetBag.find((i) => i.itemId === id)?.qty ?? 0;
        const takeB = Math.min(inB, needed);
        if (takeB > 0) this.removeInv(targetBag, id, takeB);
        const rem = needed - takeB;
        if (rem > 0 && mutateFridge) fridgeInv[id] = Math.max(0, (fridgeInv[id] ?? 0) - rem);
      };
      if (fishToUse) consume(fishToUse, 1, simBag, false);
      for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) consume(ing, qty, simBag, false);
      if (!this.canAdd(simBag, recipeId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
        return;
      }

      if (fishToUse) consume(fishToUse, 1, bag, true);
      for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) consume(ing, qty, bag, true);
      this.addInv(bag, recipeId, 1);
      if (player.heldItem && bagQty(player.heldItem) === 0) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      this.awardExp(w, ws, att, 25);
      await this.saveWorld(w);

      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${recipe.icon} ${recipe.name}` });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('kitchen:cooked', { playerId: player.id, nickname: player.nickname, recipeId: recipe.id, recipeName: recipe.name, icon: recipe.icon, eatImmediately: false, hungerRestore: recipe.hungerRestore, timestamp: Date.now() });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `${recipe.icon} ${player.nickname} memasak ${recipe.name} → masuk Tas!` });
      return;
    }

    if (type === 'inventory:hold') {
      const itemId = (payload.itemId as ItemId | null) ?? null;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (itemId === null) {
        player.heldItem = null; player.heldItemId = null;
      } else if (isValidItemId(itemId) && bag.some((i) => i.itemId === itemId && i.qty > 0)) {
        player.heldItem = itemId;
        player.heldItemId = itemId.startsWith('major_') ? (itemId.replace('major_', '') as SlotId) : null;
      } else { return; }
      this.setAttachment(ws, att);
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      return;
    }

    if (type === 'inventory:eat') {
      const itemId = payload.itemId as ItemId;
      if (!isValidItemId(itemId)) return;
      const info = WORKER_ITEMS[itemId];
      if (!info.edible || !info.hungerRestore) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.removeInv(bag, itemId, 1)) return;
      if (player.heldItem === itemId && !bag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null;
      }
      player.hunger = Math.min(100, (player.hunger ?? 85) + info.hungerRestore);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('player:stats_updated', { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene });
      this.broadcast('player:ate', { playerId: player.id, nickname: player.nickname, recipeId: itemId, recipeName: info.name, icon: info.icon, cookedBy: player.nickname, hungerRestore: info.hungerRestore, timestamp: Date.now() });
      return;
    }

    if (type === 'inventory:discard') {
      const itemId = payload.itemId as ItemId;
      if (!isValidItemId(itemId)) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      const cur = bag.find((i) => i.itemId === itemId);
      if (!cur) return;
      const qty = Math.max(1, Math.min(cur.qty, Math.floor(Number(payload.qty) || 1)));
      this.removeInv(bag, itemId, qty);
      if (player.heldItem === itemId && !bag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      return;
    }

    if (type === 'fridge:deposit') {
      const itemId = payload.itemId as ItemId;
      if (!isValidItemId(itemId)) return;
      const info = WORKER_ITEMS[itemId];
      if (!RAW_INGREDIENT_SET.has(itemId as IngredientId) && !info.isCookedDish) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      const entry = bag.find((i) => i.itemId === itemId);
      if (!entry || entry.qty <= 0) return;
      const moveQty = payload.all ? entry.qty : Math.max(1, Math.min(entry.qty, Math.floor(Number(payload.qty) || 1)));
      this.removeInv(bag, itemId, moveQty);
      if (RAW_INGREDIENT_SET.has(itemId as IngredientId)) {
        const ing = itemId as IngredientId;
        w.coLiving.fridge.ingredients[ing] = (w.coLiving.fridge.ingredients[ing] ?? 0) + moveQty;
      } else {
        for (let i = 0; i < moveQty; i++) {
          w.coLiving.fridge.cookedDishes.unshift({ uid: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, recipeId: itemId as RecipeId, cookedBy: player.nickname, cookedAt: Date.now() });
        }
        if (w.coLiving.fridge.cookedDishes.length > 24) w.coLiving.fridge.cookedDishes.length = 24;
      }
      if (player.heldItem === itemId && !bag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('coliving:updated', { coLiving: w.coLiving });
      return;
    }

    if (type === 'fridge:deposit_raw') {
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      let moved = 0;
      for (let i = bag.length - 1; i >= 0; i--) {
        if (RAW_INGREDIENT_SET.has(bag[i].itemId as IngredientId)) {
          const ing = bag[i].itemId as IngredientId;
          w.coLiving.fridge.ingredients[ing] = (w.coLiving.fridge.ingredients[ing] ?? 0) + bag[i].qty;
          moved += bag[i].qty;
          bag.splice(i, 1);
        }
      }
      if (moved === 0) return;
      if (player.heldItem && !bag.some((i) => i.itemId === player.heldItem)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `🧊 ${player.nickname} menyimpan ${moved} bahan mentah ke Kulkas Bersama!` });
      return;
    }

    if (type === 'fridge:withdraw') {
      const itemId = payload.itemId as ItemId;
      if (!isValidItemId(itemId)) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, itemId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Kosongkan 1 slot dulu sebelum mengambil dari Kulkas.' });
        return;
      }
      if (RAW_INGREDIENT_SET.has(itemId as IngredientId)) {
        const ing = itemId as IngredientId;
        const avail = w.coLiving.fridge.ingredients[ing] ?? 0;
        if (avail <= 0) return;
        const take = payload.all ? avail : Math.max(1, Math.min(avail, Math.floor(Number(payload.qty) || 1)));
        w.coLiving.fridge.ingredients[ing] = avail - take;
        this.addInv(bag, itemId, take);
      } else if (WORKER_ITEMS[itemId].isCookedDish) {
        const avail = w.coLiving.fridge.cookedDishes.filter((d) => d.recipeId === itemId).length;
        if (avail <= 0) return;
        const take = payload.all ? avail : Math.max(1, Math.min(avail, Math.floor(Number(payload.qty) || 1)));
        for (let i = 0; i < take; i++) {
          const idx = w.coLiving.fridge.cookedDishes.findIndex((d) => d.recipeId === itemId);
          if (idx !== -1) w.coLiving.fridge.cookedDishes.splice(idx, 1);
        }
        this.addInv(bag, itemId, take);
      } else { return; }
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('coliving:updated', { coLiving: w.coLiving });
      return;
    }

    if (type === 'fridge:eat') {
      const dishUid = typeof payload.dishUid === 'string' ? payload.dishUid : '';
      if (!dishUid) return;
      const w = await this.ensureWorld();
      const idx = w.coLiving.fridge.cookedDishes.findIndex((d) => d.uid === dishUid);
      if (idx === -1) return;
      const [dish] = w.coLiving.fridge.cookedDishes.splice(idx, 1);
      const recipe = WORKER_RECIPES[dish.recipeId];
      if (!recipe) return;
      player.hunger = Math.min(100, (player.hunger ?? 85) + recipe.hungerRestore);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.broadcast('player:stats_updated', { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene });
      this.broadcast('player:ate', { playerId: player.id, nickname: player.nickname, recipeId: recipe.id, recipeName: recipe.name, icon: recipe.icon, cookedBy: dish.cookedBy, hungerRestore: recipe.hungerRestore, timestamp: Date.now() });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `${recipe.icon} ${player.nickname} menyantap ${recipe.name} buatan ${dish.cookedBy}!` });
      return;
    }

    if (type === 'table:place') {
      const recipeId = payload.recipeId as TableDishId;
      const recipe = WORKER_RECIPES[recipeId as RecipeId] ?? WORKER_NIGHT_MARKET_SNACKS[recipeId as NightMarketSnackId];
      if (!recipe) return;
      const w = await this.ensureWorld();
      const empty = w.coLiving.diningTable.find((s) => s.dishId === null);
      if (!empty) {
        this.sendTo(ws, 'inventory:full', { message: 'Meja Makan penuh (8/8 piring terisi)! Bereskan piring kosong di Wastafel dulu.' });
        return;
      }
      const bag = this.ensureInv(w, player.avatar.slot);
      let cookedBy = player.nickname;
      if (payload.fromFridge) {
        const uid = typeof payload.dishUid === 'string' ? payload.dishUid : '';
        const idx = uid
          ? w.coLiving.fridge.cookedDishes.findIndex((d) => d.uid === uid)
          : w.coLiving.fridge.cookedDishes.findIndex((d) => d.recipeId === recipeId);
        if (idx === -1) return;
        const [d] = w.coLiving.fridge.cookedDishes.splice(idx, 1);
        cookedBy = d.cookedBy;
      } else {
        if (!this.removeInv(bag, recipeId, 1)) return;
        if (player.heldItem === recipeId && !bag.some((i) => i.itemId === recipeId)) {
          player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
        }
      }
      empty.dishId = recipeId; empty.cookedBy = cookedBy; empty.portionsLeft = 3; empty.placedAt = Date.now(); empty.emptiedAt = undefined;
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('table:dish_placed', { playerId: player.id, slotIndex: empty.slotIndex, recipeId, timestamp: Date.now() });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `${recipe.icon} ${player.nickname} menyajikan ${recipe.name} di Meja Makan (3 porsi)!` });
      return;
    }

    if (type === 'table:eat') {
      const w = await this.ensureWorld();
      const idxArg = typeof payload.slotIndex === 'number' ? payload.slotIndex : undefined;
      const slot =
        idxArg !== undefined
          ? w.coLiving.diningTable.find((s) => s.slotIndex === idxArg && s.dishId && s.portionsLeft > 0)
          : w.coLiving.diningTable.find((s) => s.dishId && s.portionsLeft > 0);
      if (!slot || !slot.dishId) return;
      const recipe = WORKER_RECIPES[slot.dishId as RecipeId] ?? WORKER_NIGHT_MARKET_SNACKS[slot.dishId as NightMarketSnackId];
      if (!recipe) return;
      slot.portionsLeft = Math.max(0, slot.portionsLeft - 1);
      if (slot.portionsLeft === 0) slot.emptiedAt = Date.now();
      player.hunger = Math.min(100, (player.hunger ?? 85) + recipe.hungerRestore);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.broadcast('player:stats_updated', { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene });
      this.broadcast('player:ate', { playerId: player.id, nickname: player.nickname, recipeId: recipe.id, recipeName: recipe.name, icon: recipe.icon, cookedBy: slot.cookedBy, hungerRestore: recipe.hungerRestore, timestamp: Date.now() });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `${recipe.icon} ${player.nickname} makan ${recipe.name} di Meja Makan!` });
      return;
    }

    if (type === 'sink:wash') {
      const w = await this.ensureWorld();
      let cleared = 0;
      for (const s of w.coLiving.diningTable) {
        if (s.dishId && s.portionsLeft === 0) {
          s.dishId = null; s.cookedBy = ''; s.portionsLeft = 0; s.placedAt = 0; s.emptiedAt = undefined;
          cleared++;
        }
      }
      player.hygiene = Math.min(100, (player.hygiene ?? 85) + 25);
      this.setAttachment(ws, att);
      if (cleared > 0) await this.saveWorld(w);
      this.broadcast('player:stats_updated', { playerId: player.id, hunger: player.hunger, hygiene: player.hygiene });
      this.broadcast('coliving:updated', {
        coLiving: w.coLiving,
        notice: cleared > 0 ? `🧼 ${player.nickname} membereskan ${cleared} piring kosong & cuci tangan (+25 Bersih)!` : `🧼 ${player.nickname} mencuci tangan di Wastafel (+25 Bersih)!`,
      });
      return;
    }

    // === MULTI-ZONA DUNIA, ROOFTOP, & 4 AKTIVITAS SOSIAL RUANG TENGAH ===
    if (type === 'zone:travel') {
      if (this.hideSeek?.active) {
        if (this.hideSeek.phase === 'hiding' && this.hideSeek.seekerId === player.id) return;
        if (this.hideSeek.area === 'apartment' && payload.targetZoneId !== 'apartment') return;
      }
      const targetPlayerId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      let destZone = payload.targetZoneId as WorldZoneId;
      let destX = 23.0;
      let destY = 12.15;
      if (targetPlayerId && targetPlayerId !== player.id) {
        const friend = this.getActivePlayers().find((p) => p.id === targetPlayerId);
        if (!friend) return;
        destZone = friend.zoneId ?? 'apartment';
        destX =
          destZone === 'rooftop'
            ? roundCoord(Math.max(2.6, Math.min(23.4, friend.x + 0.75)))
            : destZone === 'street'
              ? roundCoord(Math.max(4.6, Math.min(31.4, friend.x + 0.75)))
              : destZone === 'night_market'
                ? roundCoord(Math.max(5.5, Math.min(26.5, friend.x + 0.75)))
                : destZone === 'crystal_cave'
                  ? roundCoord(Math.max(5.0, Math.min(23.2, friend.x + 0.75)))
                  : destZone === 'beach' || destZone === 'forest'
                    ? roundCoord(Math.max(5.0, Math.min(29.0, friend.x + 0.75)))
                    : roundCoord(Math.max(6.2, Math.min(42.5, friend.x + 0.75)));
        destY =
          destZone === 'rooftop'
            ? roundCoord(Math.max(5.8, Math.min(18.8, friend.y + 0.45)))
            : destZone === 'street'
              ? roundCoord(Math.max(5.2, Math.min(24.0, friend.y + 0.45)))
              : destZone === 'night_market'
                ? roundCoord(Math.max(5.8, Math.min(18.6, friend.y + 0.45)))
                : destZone === 'crystal_cave'
                  ? roundCoord(Math.max(6.2, Math.min(19.0, friend.y + 0.45)))
                  : destZone === 'beach'
                    ? roundCoord(Math.max(5.6, Math.min(18.0, friend.y + 0.45)))
                    : destZone === 'forest'
                      ? roundCoord(Math.max(5.6, Math.min(23.0, friend.y + 0.45)))
                      : roundCoord(Math.max(6.2, Math.min(41.5, friend.y + 0.45)));
      } else {
        if (!PLAYABLE_ZONES.has(destZone)) return;
        const wGate = await this.ensureWorld();
        const spGate = this.getSpecial(wGate);
        if (destZone === 'night_market' && !isNightMarketOpenWorker(wGate.gameMinutes, spGate.adminForceNightMarketOpen)) {
          this.sendTo(ws, 'inventory:full', { message: '🏮 Pasar Malam buka pukul 19:00 – 03:00!' });
          return;
        }
        if (destZone === 'crystal_cave' && !spGate.crystalCaveDiscovered) {
          this.sendTo(ws, 'inventory:full', {
            message: '💎 Gua Kristal Rahasia belum ditemukan! Cari lewat Pantai atau Hutan!',
          });
          return;
        }
        if (destZone === 'rooftop') { destX = 13.0; destY = 6.35; }
        else if (destZone === 'beach') { destX = 17.0; destY = 7.0; }
        else if (destZone === 'forest') { destX = 17.0; destY = 21.4; }
        else if (destZone === 'night_market') { destX = 6.8; destY = 12.2; }
        else if (destZone === 'crystal_cave') { destX = 14.0; destY = 17.8; }
        else if (destZone === 'street') {
          if (player.zoneId === 'beach') { destX = 28.5; destY = 18.15; }
          else if (player.zoneId === 'forest') { destX = 7.5; destY = 18.15; }
          else if (player.zoneId === 'night_market') { destX = 28.6; destY = 15.2; }
          else { destX = 18.0; destY = 6.45; }
        }
        else if ((player.zoneId ?? 'apartment') === 'street') { destX = 24.3; destY = 40.4; }
        else { destX = 23.0; destY = (player.zoneId ?? 'apartment') === 'rooftop' ? 12.15 : 17.8; }
      }
      const fromZoneId = player.zoneId ?? 'apartment';
      const wasSleeping = player.state === 'sleep';
      const wTravel = await this.ensureWorld();
      const leftBoat = this.removeFromBoat(wTravel, player.id);
      player.zoneId = destZone;
      player.x = destX;
      player.y = destY;
      player.direction =
        destZone === 'forest' || (destZone === 'apartment' && fromZoneId === 'street')
          ? 'up_left'
          : 'down_left';
      player.state = 'idle';
      player.sleepBedId = null;
      player.seatId = null;
      player.fishingBobber = null;
      player.onScooter = false;
      this.setAttachment(ws, att);
      this.broadcast('player:zone_changed', {
        playerId: player.id, nickname: player.nickname, zoneId: destZone, fromZoneId, x: player.x, y: player.y, direction: player.direction,
      });
      if (leftBoat) this.broadcast('nature:updated', { nature: this.getNature(wTravel) });
      if (wasSleeping) {
        const w = await this.ensureWorld();
        await this.evaluateSleepAndSchedule(w);
        await this.saveWorld(w);
      }
      return;
    }

    if (type === 'pomodoro:action') {
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      const p = s.pomodoro;
      const now = Date.now();
      const liveRem = () => (p.running && p.startedAt ? Math.max(0, p.remainingSec - Math.floor((now - p.startedAt) / 1000)) : p.remainingSec);
      const act = payload.action;
      const mins = payload.minutes === 15 || payload.minutes === 25 || payload.minutes === 50 ? payload.minutes : null;
      let notice = '';
      if (act === 'start') {
        if (mins) { p.durationSec = mins * 60; p.remainingSec = mins * 60; }
        else { const r = liveRem(); p.remainingSec = r <= 0 ? p.durationSec : r; }
        p.running = true; p.startedAt = now; p.startedBy = player.nickname;
        notice = `🎬 ${player.nickname} memulai Timer Fokus Rooftop (${Math.round(p.durationSec / 60)} menit)!`;
      } else if (act === 'pause') {
        p.remainingSec = liveRem(); p.running = false; p.startedAt = null;
        notice = `⏸️ ${player.nickname} menjeda Timer Fokus Rooftop.`;
      } else if (act === 'reset') {
        const dur = mins ? mins * 60 : p.durationSec;
        p.durationSec = dur; p.remainingSec = dur; p.running = false; p.startedAt = null;
        notice = `🔄 ${player.nickname} mereset Timer Fokus ke ${Math.round(dur / 60)} menit.`;
      } else { return; }
      await this.saveWorld(w);
      this.broadcast('social:updated', { social: s, notice });
      return;
    }

    if (type === 'telescope:observe') {
      const now = Date.now();
      if (now - (this.telescopeCooldown.get(player.id) ?? 0) >= 30_000) {
        this.telescopeCooldown.set(player.id, now);
        const w = await this.ensureWorld();
        this.awardExp(w, ws, att, 10);
        await this.saveWorld(w);
      }
      return;
    }

    if (type === 'bbq:grill') {
      const src = payload.sourceItemId as 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung';
      const resultId = BBQ_SOURCE_TO_RECIPE[src];
      if (!resultId) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!bag.some((i) => i.itemId === src && i.qty >= 1)) {
        this.sendTo(ws, 'inventory:full', { message: 'Kamu tidak punya bahan tersebut di Tas Pribadi!' });
        return;
      }
      const sim = bag.map((i) => ({ ...i }));
      this.removeInv(sim, src, 1);
      if (!this.canAdd(sim, resultId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Kosongkan 1 slot dulu sebelum memanggang BBQ.' });
        return;
      }
      this.removeInv(bag, src, 1);
      this.addInv(bag, resultId, 1);
      if (player.heldItem === src && !bag.some((i) => i.itemId === src)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      const item = WORKER_ITEMS[resultId];
      this.awardExp(w, ws, att, 20);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${item.icon} ${item.name}` });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('coliving:updated', { coLiving: w.coLiving, notice: `🔥 ${player.nickname} memanggang ${item.icon} ${item.name} di BBQ Rooftop!` });
      return;
    }

    if (type === 'whiteboard:stroke') {
      if (this.gartic?.active && this.gartic.drawerId !== player.id) return;
      const cells = Array.isArray(payload.cells) ? (payload.cells as Array<{ x: number; y: number; color: string }>) : [];
      if (cells.length === 0) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      const prev = s.whiteboardGrid.length === WHITEBOARD_LEN ? s.whiteboardGrid : '0'.repeat(WHITEBOARD_LEN);
      const chars = prev.split('');
      let changed = false;
      for (let i = 0; i < Math.min(cells.length, 400); i++) {
        const c = cells[i];
        if (!c || typeof c.x !== 'number' || typeof c.y !== 'number') continue;
        const x = Math.floor(c.x); const y = Math.floor(c.y);
        if (x < 0 || x >= WHITEBOARD_W || y < 0 || y >= WHITEBOARD_H) continue;
        const code = typeof c.color === 'string' && VALID_WB_CODES.has(c.color) ? c.color : '1';
        const idx = y * WHITEBOARD_W + x;
        if (chars[idx] !== code) { chars[idx] = code; changed = true; }
      }
      if (!changed) return;
      this.whiteboardHistory.push(prev);
      if (this.whiteboardHistory.length > 20) this.whiteboardHistory.shift();
      s.whiteboardGrid = chars.join('');
      await this.saveWorld(w);
      this.broadcast('whiteboard:updated', { whiteboardGrid: s.whiteboardGrid, byNickname: player.nickname });
      return;
    }

    if (type === 'whiteboard:undo') {
      if (this.gartic?.active && this.gartic.drawerId !== player.id) return;
      if (this.whiteboardHistory.length === 0) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      s.whiteboardGrid = this.whiteboardHistory.pop()!;
      await this.saveWorld(w);
      this.broadcast('whiteboard:updated', { whiteboardGrid: s.whiteboardGrid, byNickname: player.nickname });
      return;
    }

    if (type === 'whiteboard:clear') {
      if (this.gartic?.active && this.gartic.drawerId !== player.id) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      this.whiteboardHistory.push(s.whiteboardGrid);
      if (this.whiteboardHistory.length > 20) this.whiteboardHistory.shift();
      s.whiteboardGrid = '0'.repeat(WHITEBOARD_LEN);
      await this.saveWorld(w);
      this.broadcast('whiteboard:updated', { whiteboardGrid: s.whiteboardGrid, byNickname: player.nickname });
      return;
    }

    if (type === 'mading:add') {
      const text = typeof payload.text === 'string' ? payload.text.trim().replace(/\s+/g, ' ').slice(0, 140) : '';
      if (!text) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      if (s.mading.length >= 16) {
        this.sendTo(ws, 'inventory:full', { message: 'Papan Mading penuh (maks 16 catatan)! Hapus catatan lama dulu.' });
        return;
      }
      const color: MadingColor = VALID_MADING_COLORS.has(payload.color as MadingColor) ? (payload.color as MadingColor) : 'yellow';
      s.mading.unshift({
        id: `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        text, color, authorNickname: player.nickname, authorSlot: player.avatar.slot, gameDay: w.gameDay, createdAt: Date.now(),
      });
      await this.saveWorld(w);
      this.broadcast('social:updated', { social: s, notice: `📌 ${player.nickname} menempel catatan baru di Papan Mading!` });
      return;
    }

    if (type === 'mading:delete') {
      const noteId = typeof payload.noteId === 'string' ? payload.noteId : '';
      if (!noteId) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      const idx = s.mading.findIndex((n) => n.id === noteId);
      if (idx === -1) return;
      if (s.mading[idx].authorSlot !== player.avatar.slot && !this.isPlayerAdmin(player)) {
        this.sendTo(ws, 'admin:error', { message: 'Hanya penulis catatan atau Admin [ILKOM 1] yang dapat menghapus.' });
        return;
      }
      s.mading.splice(idx, 1);
      await this.saveWorld(w);
      this.broadcast('social:updated', { social: s });
      return;
    }

    if (type === 'wheel:update_options') {
      const opts = Array.isArray(payload.options)
        ? (payload.options as unknown[]).map((o) => (typeof o === 'string' ? o.trim().replace(/\s+/g, ' ').slice(0, 28) : '')).filter(Boolean).slice(0, 12)
        : [];
      if (opts.length < 2) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      s.wheel.options = opts;
      s.wheel.spinning = false;
      await this.saveWorld(w);
      this.broadcast('social:updated', { social: s });
      return;
    }

    if (type === 'wheel:spin') {
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      const now = Date.now();
      if (s.wheel.spinning && now - s.wheel.spinStartedAt < 4000) return;
      const count = s.wheel.options.length;
      if (count < 2) return;
      const winnerIdx = Math.floor(Math.random() * count);
      const segDeg = 360 / count;
      const jitter = (Math.random() - 0.5) * segDeg * 0.55;
      const finalAngle = ((270 - (winnerIdx * segDeg + segDeg / 2) + jitter) % 360 + 360) % 360;
      s.wheel.spinning = true;
      s.wheel.spinStartedAt = now;
      s.wheel.targetAngleDeg = Math.round(5 * 360 + finalAngle);
      s.wheel.lastWinner = s.wheel.options[winnerIdx];
      s.wheel.spunBy = player.nickname;
      await this.saveWorld(w);
      this.broadcast('social:updated', { social: s });
      return;
    }

    if (type === 'photo:frame') {
      const dataUrl = typeof payload.dataUrl === 'string' ? payload.dataUrl : '';
      if (!dataUrl.startsWith('data:image/') || dataUrl.length > 90_000) return;
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      s.framedPhoto = { dataUrl, takenBy: player.nickname, takenAt: Date.now(), gameDay: w.gameDay };
      await this.saveWorld(w);
      this.broadcast('social:updated', { social: s, notice: `📸 ${player.nickname} memajang foto baru di Bingkai Ruang Tengah!` });
      return;
    }

    if (type === 'rps:challenge') {
      const targetId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      if (!targetId || targetId === player.id) return;
      const target = this.findSocketByPlayerId(targetId);
      if (!target?.att.player) return;
      const now = Date.now();
      const cid = `rps_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      this.rpsChallenges.set(cid, { challengeId: cid, fromId: player.id, fromNick: player.nickname, toId: targetId, toNick: target.att.player.nickname, expiresAt: now + 15_000 });
      this.sendTo(target.ws, 'rps:challenged', { challengeId: cid, fromPlayerId: player.id, fromNickname: player.nickname, expiresAt: now + 15_000 });
      return;
    }

    if (type === 'rps:respond') {
      const cid = typeof payload.challengeId === 'string' ? payload.challengeId : '';
      const ch = this.rpsChallenges.get(cid);
      if (!ch || ch.toId !== player.id) return;
      this.rpsChallenges.delete(cid);
      const fromEntry = this.findSocketByPlayerId(ch.fromId);
      if (!payload.accept) {
        if (fromEntry) this.sendTo(fromEntry.ws, 'rps:declined', { byNickname: ch.toNick });
        return;
      }
      const now = Date.now();
      const matchId = `m_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const endsAt = now + 3500;
      this.rpsMatches.set(matchId, { matchId, aId: ch.fromId, aNick: ch.fromNick, bId: ch.toId, bNick: ch.toNick, picks: {}, endsAt, resolved: false });
      if (fromEntry) this.sendTo(fromEntry.ws, 'rps:started', { matchId, opponentId: ch.toId, opponentNickname: ch.toNick, endsAt });
      this.sendTo(ws, 'rps:started', { matchId, opponentId: ch.fromId, opponentNickname: ch.fromNick, endsAt });
      return;
    }

    if (type === 'rps:pick' || type === 'rps:timeout') {
      const matchId = typeof payload.matchId === 'string' ? payload.matchId : '';
      const match = this.rpsMatches.get(matchId);
      if (!match || match.resolved) return;
      if (type === 'rps:pick') {
        const c = payload.choice as RpsChoice;
        if ((player.id !== match.aId && player.id !== match.bId) || (c !== 'rock' && c !== 'scissors' && c !== 'paper')) return;
        match.picks[player.id] = c;
        if (!match.picks[match.aId] || !match.picks[match.bId]) return;
      }
      match.resolved = true;
      this.rpsMatches.delete(matchId);
      const pool: RpsChoice[] = ['rock', 'scissors', 'paper'];
      const choiceA = match.picks[match.aId] ?? pool[Math.floor(Math.random() * 3)];
      const choiceB = match.picks[match.bId] ?? pool[Math.floor(Math.random() * 3)];
      let winnerId: string | null = null;
      let winnerNickname: string | null = null;
      if (choiceA !== choiceB) {
        const aWins = (choiceA === 'rock' && choiceB === 'scissors') || (choiceA === 'scissors' && choiceB === 'paper') || (choiceA === 'paper' && choiceB === 'rock');
        winnerId = aWins ? match.aId : match.bId;
        winnerNickname = aWins ? match.aNick : match.bNick;
      }
      this.broadcast('rps:result', {
        matchId, playerAId: match.aId, playerANickname: match.aNick, choiceA,
        playerBId: match.bId, playerBNickname: match.bNick, choiceB, winnerId, winnerNickname, timestamp: Date.now(),
      });
      if (winnerId) {
        const winEntry = this.findSocketByPlayerId(winnerId);
        if (winEntry) {
          const w = await this.ensureWorld();
          this.awardExp(w, winEntry.ws, winEntry.att, 10);
          await this.saveWorld(w);
        }
      }
      return;
    }

    // === EKONOMI KOIN, SHIPPING BIN, DEKORASI KAMAR, AKUARIUM, MINIMARKET, & CLAW MACHINE ===
    if (type === 'shop:sell') {
      const itemId = payload.itemId as ItemId;
      if (!isValidItemId(itemId)) return;
      const unitPrice = WORKER_SELL_PRICES[itemId];
      if (!unitPrice || unitPrice <= 0) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      const entry = bag.find((i) => i.itemId === itemId);
      if (!entry || entry.qty <= 0) return;
      const soldQty = payload.all ? entry.qty : Math.max(1, Math.min(entry.qty, Math.floor(Number(payload.qty) || 1)));
      this.removeInv(bag, itemId, soldQty);
      if (player.heldItem === itemId && !bag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null;
      }
      const earned = unitPrice * soldQty;
      const nextCoins = this.ensureCoins(w, player.avatar.slot) + earned;
      this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      const info = WORKER_ITEMS[itemId];
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+${earned} 🪙` });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🪙 ${player.nickname} menjual ${soldQty}x ${info.icon} ${info.name} (+${earned} koin)!` });
      return;
    }

    if (type === 'shop:sell_all_produce') {
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      let earned = 0; let soldCount = 0;
      for (let i = bag.length - 1; i >= 0; i--) {
        if (PRODUCE_SELL_ALL_SET.has(bag[i].itemId)) {
          const u = WORKER_SELL_PRICES[bag[i].itemId] ?? 0;
          if (u > 0) { earned += u * bag[i].qty; soldCount += bag[i].qty; bag.splice(i, 1); }
        }
      }
      if (soldCount === 0) return;
      if (player.heldItem && !bag.some((i) => i.itemId === player.heldItem)) {
        player.heldItem = null; player.heldItemId = null;
      }
      const nextCoins = this.ensureCoins(w, player.avatar.slot) + earned;
      this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+${earned} 🪙` });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🪙 ${player.nickname} menjual ${soldCount} hasil panen & ikan (+${earned} koin)!` });
      return;
    }

    if (type === 'shop:buy_decor') {
      const decorId = payload.decorId as ShopDecorId;
      const rule = WORKER_DECOR_RULES[decorId];
      if (!rule || !rule.shoppable) return;
      const w = await this.ensureWorld();
      const owned = this.ensureOwnedDecor(w, player.avatar.slot);
      if (owned.includes(decorId)) {
        this.sendTo(ws, 'inventory:full', { message: `Kamu sudah memiliki ${rule.icon} ${rule.name}!` });
        return;
      }
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (curCoins < rule.price) {
        this.sendTo(ws, 'inventory:full', { message: `Koin kurang! Butuh ${rule.price} 🪙 (koinmu ${curCoins} 🪙).` });
        return;
      }
      const nextCoins = curCoins - rule.price;
      this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      owned.push(decorId);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🛋️ ${player.nickname} membeli ${rule.icon} ${rule.name} untuk kamarnya!` });
      return;
    }

    if (type === 'room:set_decor') {
      const anchorId = payload.anchorId as DecorAnchorId;
      const decorId = (payload.decorId as DecorItemId | null) ?? null;
      if (!VALID_DECOR_ANCHORS.has(anchorId)) return;
      const w = await this.ensureWorld();
      const slots = this.ensureRoomDecor(w, player.avatar.slot);
      if (decorId === null) {
        delete slots[anchorId];
        await this.saveWorld(w);
        this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🛋️ ${player.nickname} melepas dekorasi kamarnya.` });
        return;
      }
      const rule = WORKER_DECOR_RULES[decorId];
      if (!rule || !rule.anchors.includes(anchorId)) return;
      const owned = this.ensureOwnedDecor(w, player.avatar.slot);
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!owned.includes(decorId) && !(RARE_PLUSHIE_SET.has(decorId as ItemId) && bag.some((i) => i.itemId === decorId && i.qty > 0))) {
        this.sendTo(ws, 'inventory:full', { message: `Kamu belum memiliki ${rule.name}!` });
        return;
      }
      for (const [k, v] of Object.entries(slots) as Array<[DecorAnchorId, DecorItemId | undefined]>) {
        if (v === decorId && k !== anchorId) delete slots[k];
      }
      slots[anchorId] = decorId;
      await this.saveWorld(w);
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `✨ ${player.nickname} memasang ${rule.icon} ${rule.name} di kamarnya!` });
      return;
    }

    if (type === 'aquarium:add_fish') {
      const fishItemId = payload.fishItemId as AquariumFishId;
      if (!AQUARIUM_FISH_SET.has(fishItemId)) return;
      const w = await this.ensureWorld();
      if (this.ensureRoomDecor(w, player.avatar.slot).aquarium !== 'akuarium') {
        this.sendTo(ws, 'inventory:full', { message: 'Pasang Akuarium Mini di kamarmu dulu lewat Hias Kamar!' });
        return;
      }
      const tank = this.ensureAquarium(w, player.avatar.slot);
      if (tank.length >= 3) {
        this.sendTo(ws, 'inventory:full', { message: 'Akuarium sudah penuh (maks 3 ikan)! Keluarkan 1 ikan dulu.' });
        return;
      }
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.removeInv(bag, fishItemId, 1)) {
        this.sendTo(ws, 'inventory:full', { message: 'Kamu tidak punya ikan tersebut di Tas Pribadi!' });
        return;
      }
      if (player.heldItem === fishItemId && !bag.some((i) => i.itemId === fishItemId)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      const info = WORKER_ITEMS[fishItemId];
      const rec = w.coLiving.fishingRecords.find((r) => r.catchId === fishItemId);
      const baseW =
        fishItemId === 'ikan_tuna'
          ? 5.0 + Math.random() * 8.5
          : fishItemId === 'cumi_cumi'
            ? 1.0 + Math.random() * 2.2
            : fishItemId === 'kepiting_merah'
              ? 0.9 + Math.random() * 1.6
              : fishItemId === 'kerang_mutiara'
                ? 0.4 + Math.random() * 0.6
                : fishItemId === 'ikan_nila'
                  ? 1.3 + Math.random() * 2.8
                  : fishItemId === 'ikan_mas'
                    ? 1.1 + Math.random() * 3.4
                    : 0.3 + Math.random() * 0.8;
      const fish: AquariumFishEntry = {
        id: `fish_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        catchId: fishItemId,
        label: info.name,
        weightKg: rec ? Math.max(Math.round(baseW * 10) / 10, rec.weightKg) : Math.round(baseW * 10) / 10,
        addedAt: Date.now(),
      };
      tank.push(fish);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🐠 ${player.nickname} memasukkan ${info.icon} ${info.name} (${fish.weightKg} kg) ke Akuarium Mini!` });
      return;
    }

    if (type === 'aquarium:remove_fish') {
      const fishUid = typeof payload.fishUid === 'string' ? payload.fishUid : '';
      if (!fishUid) return;
      const w = await this.ensureWorld();
      const tank = this.ensureAquarium(w, player.avatar.slot);
      const idx = tank.findIndex((f) => f.id === fishUid);
      if (idx === -1) return;
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, tank[idx].catchId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Kosongkan 1 slot dulu.' });
        return;
      }
      const [fish] = tank.splice(idx, 1);
      this.addInv(bag, fish.catchId, 1);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('economy:updated', { economy: this.getEconomy(w) });
      return;
    }

    if (type === 'shop:buy_grocery') {
      const itemId = payload.itemId as GroceryIngredientId;
      const unitPrice = WORKER_GROCERY_PRICES[itemId];
      if (!unitPrice) return;
      const safeQty = Math.max(1, Math.min(20, Math.floor(Number(payload.qty) || 1)));
      const total = unitPrice * safeQty;
      const w = await this.ensureWorld();
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (curCoins < total) {
        this.sendTo(ws, 'inventory:full', { message: `Koin kurang! Butuh ${total} 🪙 (koinmu ${curCoins} 🪙).` });
        return;
      }
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, itemId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
        return;
      }
      const nextCoins = curCoins - total;
      this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      this.addInv(bag, itemId, safeQty);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      const info = WORKER_ITEMS[itemId];
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+${safeQty} ${info.icon} ${info.name}` });
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🏪 ${player.nickname} membeli ${safeQty}x ${info.icon} ${info.name} di Minimarket 24 Jam!` });
      return;
    }

    if (type === 'claw:start') {
      const w = await this.ensureWorld();
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (curCoins < CLAW_COST) {
        this.sendTo(ws, 'inventory:full', { message: `Koin kurang! Butuh ${CLAW_COST} 🪙 untuk main Mesin Capit.` });
        return;
      }
      const nextCoins = curCoins - CLAW_COST;
      this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      const now = Date.now();
      const sessionId = `claw_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      this.clawSessions.set(sessionId, { playerId: player.id, expiresAt: now + 90_000 });
      this.sendTo(ws, 'claw:started', { sessionId, coins: nextCoins });
      this.broadcast('economy:updated', { economy: this.getEconomy(w) });
      return;
    }

    if (type === 'claw:grab') {
      const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : '';
      const sess = this.clawSessions.get(sessionId);
      if (!sess || sess.playerId !== player.id) return;
      this.clawSessions.delete(sessionId);
      if (sess.expiresAt <= Date.now()) return;
      const w = await this.ensureWorld();
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (!payload.success) {
        this.sendTo(ws, 'claw:result', { success: false, coins: curCoins });
        return;
      }
      const pId = payload.prizeId as RarePlushieId;
      const chosen: RarePlushieId = RARE_PLUSHIE_LIST.includes(pId) ? pId : RARE_PLUSHIE_LIST[Math.floor(Math.random() * RARE_PLUSHIE_LIST.length)];
      const info = WORKER_ITEMS[chosen];
      const bag = this.ensureInv(w, player.avatar.slot);
      this.addInv(bag, chosen, 1);
      const owned = this.ensureOwnedDecor(w, player.avatar.slot);
      if (!owned.includes(chosen)) owned.push(chosen);
      this.awardExp(w, ws, att, 15);
      await this.saveWorld(w);
      this.sendTo(ws, 'claw:result', { success: true, prizeId: chosen, prizeName: info.name, icon: info.icon, coins: curCoins });
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${info.icon} ${info.name}` });
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `🧸 JACKPOT! ${player.nickname} dapat ${info.icon} ${info.name} dari Mesin Capit!` });
      return;
    }

    // === PANTAI (RAKIT 4 PENUMPANG) & HUTAN PINUS (FORAGING + KUNANG-KUNANG) ===
    if (type === 'forest:forage') {
      const spotId = typeof payload.spotId === 'string' ? payload.spotId : '';
      if (!spotId || player.zoneId !== 'forest') return;
      const w = await this.ensureWorld();
      const nat = this.getNature(w);
      const spot = nat.forageSpots.find((s) => s.id === spotId && !s.picked);
      if (!spot) return;
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, spot.itemId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
        return;
      }
      spot.picked = true;
      spot.respawnAt = Date.now() + 120_000 + Math.floor(Math.random() * 60_000);
      this.addInv(bag, spot.itemId, 1);
      const item = WORKER_ITEMS[spot.itemId];
      this.awardExp(w, ws, att, 10);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${item.icon} ${item.name}` });
      this.broadcast('nature:updated', { nature: nat, notice: `${item.icon} ${player.nickname} memetik ${item.name} di Hutan Pinus!` });
      return;
    }

    if (type === 'forest:catch_firefly') {
      if (player.zoneId !== 'forest') return;
      const now = Date.now();
      if (now - (this.fireflyCooldown.get(player.id) ?? 0) < 8_000) {
        this.sendTo(ws, 'inventory:full', { message: 'Tunggu sebentar sebelum menangkap kunang-kunang lagi ✨' });
        return;
      }
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, 'toples_kunang')) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Kosongkan 1 slot dulu.' });
        return;
      }
      this.fireflyCooldown.set(player.id, now);
      this.addInv(bag, 'toples_kunang', 1);
      const owned = this.ensureOwnedDecor(w, player.avatar.slot);
      if (!owned.includes('toples_kunang')) owned.push('toples_kunang');
      this.awardExp(w, ws, att, 10);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: '+1 ✨ Toples Kunang-Kunang' });
      this.broadcast('economy:updated', { economy: this.getEconomy(w), notice: `✨ ${player.nickname} menangkap Toples Kunang-Kunang Bercahaya! (Bisa dipasang di kamar!)` });
      return;
    }

    if (type === 'beach:boat_board') {
      if (player.zoneId !== 'beach') return;
      const w = await this.ensureWorld();
      const nat = this.getNature(w);
      let seatIdx = nat.boat.seats.indexOf(player.id);
      if (seatIdx === -1) {
        seatIdx = nat.boat.seats.findIndex((s) => s === null);
        if (seatIdx === -1) return;
        nat.boat.seats[seatIdx] = player.id;
      }
      const off = BOAT_SEAT_OFFSETS[seatIdx];
      player.x = roundCoord(nat.boat.gx + off.dx);
      player.y = roundCoord(nat.boat.gy + off.dy);
      player.seatId = `beach_boat_${seatIdx}`;
      player.state = 'mode_relax';
      player.onScooter = false;
      this.setAttachment(ws, att);
      this.broadcast('nature:updated', { nature: nat });
      this.broadcastZone('beach', 'player:updated', { playerId: player.id, x: player.x, y: player.y, direction: player.direction, state: player.state, seatId: player.seatId, onScooter: false });
      return;
    }

    if (type === 'beach:boat_leave') {
      const w = await this.ensureWorld();
      if (!this.removeFromBoat(w, player.id)) return;
      const nat = this.getNature(w);
      const bx = nat.boat.gx;
      if (bx >= 13.5 && bx <= 20.5) { player.x = bx >= 17 ? 17.8 : 16.2; player.y = 20.4; }
      else { player.x = roundCoord(Math.max(5.5, Math.min(28.5, bx))); player.y = 17.8; }
      player.seatId = null; player.state = 'idle';
      this.setAttachment(ws, att);
      this.broadcast('nature:updated', { nature: nat });
      this.broadcastZone('beach', 'player:updated', { playerId: player.id, x: player.x, y: player.y, direction: player.direction, state: player.state, seatId: null, teleported: true });
      return;
    }

    if (type === 'beach:boat_move') {
      if (player.zoneId !== 'beach') return;
      const w = await this.ensureWorld();
      const nat = this.getNature(w);
      if (nat.boat.seats[0] !== player.id) return;
      const gx = Number(payload.gx); const gy = Number(payload.gy);
      if (!Number.isFinite(gx) || !Number.isFinite(gy)) return;
      const cx = roundCoord(Math.max(6.6, Math.min(27.4, gx)));
      const cy = roundCoord(Math.max(19.1, Math.min(23.9, gy)));
      if (cx >= 14.2 && cx <= 19.8 && cy <= 22.75) return;
      nat.boat.gx = cx; nat.boat.gy = cy;
      if (VALID_DIRECTIONS.has(payload.direction as Direction)) nat.boat.direction = payload.direction as Direction;
      this.broadcast('nature:updated', { nature: nat });
      nat.boat.seats.forEach((pid, idx) => {
        if (!pid) return;
        const entry = this.findSocketByPlayerId(pid);
        if (!entry?.att.player) { nat.boat.seats[idx] = null; return; }
        const off = BOAT_SEAT_OFFSETS[idx];
        entry.att.player.x = roundCoord(cx + off.dx);
        entry.att.player.y = roundCoord(cy + off.dy);
        entry.att.player.direction = nat.boat.direction;
        this.setAttachment(entry.ws, entry.att);
        this.broadcastZone('beach', 'player:updated', { playerId: pid, x: entry.att.player.x, y: entry.att.player.y, direction: entry.att.player.direction, state: entry.att.player.state, seatId: entry.att.player.seatId, onScooter: false }, ws);
      });
      return;
    }

    // === PASAR MALAM & GUA KRISTAL RAHASIA ===
    if (type === 'admin:toggle_night_market') {
      if (!this.isPlayerAdmin(player)) {
        this.sendTo(ws, 'admin:error', { message: 'Hanya Admin [ILKOM 1] yang dapat mengubah status Pasar Malam.' });
        return;
      }
      const w = await this.ensureWorld();
      const sp = this.getSpecial(w);
      sp.adminForceNightMarketOpen = Boolean(payload.open);
      this.evictClosedNightMarket(w);
      await this.saveWorld(w);
      this.broadcast('special:updated', {
        special: sp,
        notice: sp.adminForceNightMarketOpen
          ? `👑 Admin ${player.nickname} membuka Gerbang Pasar Malam (Mode Tes)! 🏮`
          : `👑 Admin ${player.nickname} mengembalikan jadwal normal Pasar Malam (19:00–03:00).`,
      });
      return;
    }

    if (type === 'cave:discover') {
      const from = payload.from;
      if (from !== 'beach' && from !== 'forest') return;
      if (from === 'beach' && player.zoneId !== 'beach') return;
      if (from === 'forest' && player.zoneId !== 'forest') return;
      const w = await this.ensureWorld();
      const sp = this.getSpecial(w);
      const leftBoat = this.removeFromBoat(w, player.id);
      const firstTime = !sp.crystalCaveDiscovered;
      if (firstTime) {
        sp.crystalCaveDiscovered = true;
        sp.discoveredBy = player.nickname;
        this.awardExp(w, ws, att, 35);
      }
      const fromZoneId = player.zoneId ?? from;
      player.zoneId = 'crystal_cave';
      player.x = 14.0; player.y = 17.8; player.direction = 'up_right';
      player.state = 'idle'; player.seatId = null; player.sleepBedId = null;
      player.fishingBobber = null; player.onScooter = false;
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.broadcast('player:zone_changed', {
        playerId: player.id, nickname: player.nickname, zoneId: 'crystal_cave', fromZoneId,
        x: player.x, y: player.y, direction: player.direction,
      });
      if (leftBoat) this.broadcast('nature:updated', { nature: this.getNature(w) });
      if (firstTime) {
        this.broadcast('special:updated', {
          special: sp,
          notice: `💎 RAHASIA TERUNGKAP! ${player.nickname} menemukan Gua Kristal Rahasia! Kini terbuka di Peta Dunia!`,
        });
      }
      return;
    }

    if (type === 'nightmarket:buy_snack') {
      const snackId = payload.snackId as NightMarketSnackId;
      const snack = WORKER_NIGHT_MARKET_SNACKS[snackId];
      if (!snack) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, snackId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Kosongkan 1 slot dulu.' });
        return;
      }
      const econ = this.getEconomy(w);
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (curCoins < snack.price) {
        this.sendTo(ws, 'inventory:full', { message: `Koin kurang! Butuh ${snack.price} 🪙.` });
        return;
      }
      econ.coins[player.avatar.slot] = curCoins - snack.price;
      player.coins = curCoins - snack.price;
      this.addInv(bag, snackId, 1);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${snack.icon} ${snack.name}` });
      this.broadcast('economy:updated', { economy: econ, notice: `${snack.icon} ${player.nickname} jajan ${snack.name} di Pasar Malam!` });
      return;
    }

    if (type === 'nightmarket:buy_toy') {
      const toyId = payload.toyId as NightMarketToyId;
      const toy = WORKER_NIGHT_MARKET_TOYS[toyId];
      if (!toy) return;
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.canAdd(bag, toyId)) {
        this.sendTo(ws, 'inventory:full', { message: 'Tas penuh! Kosongkan 1 slot dulu.' });
        return;
      }
      const econ = this.getEconomy(w);
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (curCoins < toy.price) {
        this.sendTo(ws, 'inventory:full', { message: `Koin kurang! Butuh ${toy.price} 🪙.` });
        return;
      }
      econ.coins[player.avatar.slot] = curCoins - toy.price;
      player.coins = curCoins - toy.price;
      this.addInv(bag, toyId, 1);
      this.setAttachment(ws, att);
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${toy.icon} ${toy.name}` });
      this.broadcast('economy:updated', { economy: econ, notice: `${toy.icon} ${player.nickname} membeli ${toy.name} di Pasar Malam!` });
      return;
    }

    if (type === 'ringtoss:start') {
      const w = await this.ensureWorld();
      const econ = this.getEconomy(w);
      const curCoins = this.ensureCoins(w, player.avatar.slot);
      if (curCoins < RING_TOSS_COST) {
        this.sendTo(ws, 'inventory:full', { message: `Butuh ${RING_TOSS_COST} 🪙 untuk main Lempar Gelang!` });
        return;
      }
      const nextCoins = curCoins - RING_TOSS_COST;
      econ.coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      this.setAttachment(ws, att);
      const sessionId = `rt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      this.ringTossSessions.set(sessionId, { playerId: player.id, expiresAt: Date.now() + 30_000 });
      await this.saveWorld(w);
      this.sendTo(ws, 'ringtoss:started', { sessionId, coins: nextCoins });
      this.broadcast('economy:updated', { economy: econ });
      return;
    }

    if (type === 'ringtoss:throw') {
      const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : '';
      const sess = this.ringTossSessions.get(sessionId);
      if (!sess || sess.playerId !== player.id) return;
      this.ringTossSessions.delete(sessionId);
      if (Date.now() > sess.expiresAt) return;
      const w = await this.ensureWorld();
      const econ = this.getEconomy(w);
      const bag = this.ensureInv(w, player.avatar.slot);
      const acc = Math.max(0, Math.min(1, Number.isFinite(Number(payload.accuracy)) ? Number(payload.accuracy) : 0));

      if (acc >= 0.84) {
        const chosen = NIGHT_MARKET_PLUSHIES[Math.floor(Math.random() * NIGHT_MARKET_PLUSHIES.length)];
        const info = WORKER_ITEMS[chosen];
        if (this.canAdd(bag, chosen)) this.addInv(bag, chosen, 1);
        const owned = this.ensureOwnedDecor(w, player.avatar.slot);
        if (!owned.includes(chosen)) owned.push(chosen);
        this.awardExp(w, ws, att, 25);
        await this.saveWorld(w);
        this.sendTo(ws, 'ringtoss:result', { tier: 'jackpot', coinsWon: 0, prizeId: chosen, prizeName: info.name, icon: info.icon, coins: this.ensureCoins(w, player.avatar.slot) });
        this.sendTo(ws, 'inventory:updated', { inventory: bag, floatText: `+1 ${info.icon} ${info.name}` });
        this.broadcast('economy:updated', { economy: econ, notice: `🎯 JACKPOT Lempar Gelang! ${player.nickname} dapat ${info.icon} ${info.name} +25 EXP!` });
      } else if (acc >= 0.56) {
        const nextCoins = this.ensureCoins(w, player.avatar.slot) + 30;
        econ.coins[player.avatar.slot] = nextCoins;
        player.coins = nextCoins;
        this.setAttachment(ws, att);
        this.awardExp(w, ws, att, 25);
        await this.saveWorld(w);
        this.sendTo(ws, 'ringtoss:result', { tier: 'prize', coinsWon: 30, coins: nextCoins });
        this.broadcast('economy:updated', { economy: econ, notice: `🎯 ${player.nickname} tepat sasaran Lempar Gelang! +30 🪙 & +25 EXP!` });
      } else if (acc >= 0.34) {
        this.awardExp(w, ws, att, 25);
        await this.saveWorld(w);
        this.sendTo(ws, 'ringtoss:result', { tier: 'exp', coinsWon: 0, coins: this.ensureCoins(w, player.avatar.slot) });
      } else {
        this.sendTo(ws, 'ringtoss:result', { tier: 'miss', coinsWon: 0, coins: this.ensureCoins(w, player.avatar.slot) });
      }
      return;
    }

    if (type === 'world:use_toy') {
      const itemId = payload.itemId as NightMarketToyId;
      if (itemId !== 'kembang_api' && itemId !== 'lentera_terbang') return;
      if (player.zoneId === 'crystal_cave') {
        this.sendTo(ws, 'inventory:full', { message: 'Tidak bisa menyalakan Kembang Api / Lentera di dalam gua tertutup!' });
        return;
      }
      const w = await this.ensureWorld();
      const bag = this.ensureInv(w, player.avatar.slot);
      if (!this.removeInv(bag, itemId, 1)) {
        this.sendTo(ws, 'inventory:full', { message: 'Stok habis! Beli lagi di Penjual Kembang Api Pasar Malam.' });
        return;
      }
      if (player.heldItem === itemId && !bag.some((i) => i.itemId === itemId)) {
        player.heldItem = null; player.heldItemId = null; this.setAttachment(ws, att);
      }
      await this.saveWorld(w);
      this.sendTo(ws, 'inventory:updated', { inventory: bag });
      this.broadcast('player:held_updated', { playerId: player.id, heldItem: player.heldItem ?? null });
      const z = player.zoneId ?? 'apartment';
      const gx = Number.isFinite(Number(payload.gx)) ? roundCoord(Number(payload.gx)) : player.x;
      const gy = Number.isFinite(Number(payload.gy)) ? roundCoord(Number(payload.gy)) : player.y;
      this.broadcastZone(z, 'world:sky_effect', {
        zoneId: z, itemId, gx, gy, playerId: player.id, nickname: player.nickname, timestamp: Date.now(),
      });
      return;
    }

    // === 4 MINI-GAME MULTIPLAYER: PETAK UMPET, TEBAK GAMBAR, BAND JAM, & BALAP SKUTER ===
    if (type === 'hideseek:start') {
      const allEntries: Array<{ ws: WebSocket; att: SocketAttachment; p: PlayerState }> = [];
      for (const c of this.ctx.getWebSockets()) {
        const ca = this.getAttachment(c);
        if (ca?.player) allEntries.push({ ws: c, att: ca, p: ca.player });
      }
      if (allEntries.length < 2) {
        this.sendTo(ws, 'inventory:full', { message: 'Butuh minimal 2 pemain online untuk memulai Petak Umpet!' });
        return;
      }
      if (this.hideSeek?.active) {
        this.sendTo(ws, 'inventory:full', { message: 'Petak Umpet sedang berlangsung! Tunggu selesai atau hentikan dulu.' });
        return;
      }
      const w = await this.ensureWorld();
      const area: HideSeekArea = payload.area === 'all' ? 'all' : 'apartment';
      const durationSec: 120 | 180 = payload.durationSec === 180 ? 180 : 120;
      const seekerEntry = allEntries[Math.floor(Math.random() * allEntries.length)];
      const hiders = allEntries.filter((e) => e.p.id !== seekerEntry.p.id);

      const sFrom = seekerEntry.p.zoneId ?? 'apartment';
      seekerEntry.p.zoneId = 'apartment';
      seekerEntry.p.x = 23.0; seekerEntry.p.y = 14.8; seekerEntry.p.direction = 'down_right';
      seekerEntry.p.state = 'idle'; seekerEntry.p.seatId = null; seekerEntry.p.sleepBedId = null; seekerEntry.p.onScooter = false;
      this.setAttachment(seekerEntry.ws, seekerEntry.att);
      this.broadcast('player:zone_changed', {
        playerId: seekerEntry.p.id, nickname: seekerEntry.p.nickname, zoneId: 'apartment', fromZoneId: sFrom,
        x: seekerEntry.p.x, y: seekerEntry.p.y, direction: seekerEntry.p.direction,
      });

      if (area === 'apartment') {
        hiders.forEach((h, idx) => {
          if ((h.p.zoneId ?? 'apartment') !== 'apartment') {
            const from = h.p.zoneId ?? 'apartment';
            h.p.zoneId = 'apartment';
            h.p.x = roundCoord(21.4 + (idx % 4) * 1.1);
            h.p.y = roundCoord(17.4 + Math.floor(idx / 4) * 0.9);
            h.p.direction = 'down_left'; h.p.state = 'idle'; h.p.seatId = null; h.p.sleepBedId = null; h.p.onScooter = false;
            this.setAttachment(h.ws, h.att);
            this.broadcast('player:zone_changed', {
              playerId: h.p.id, nickname: h.p.nickname, zoneId: 'apartment', fromZoneId: from,
              x: h.p.x, y: h.p.y, direction: h.p.direction,
            });
          }
        });
      }

      const now = Date.now();
      const hideEndsAt = now + 15_000;
      this.hideSeek = {
        active: true,
        phase: 'hiding',
        area,
        durationSec,
        startedByPlayerId: player.id,
        startedByNickname: player.nickname,
        seekerId: seekerEntry.p.id,
        seekerNickname: seekerEntry.p.nickname,
        hiderIds: hiders.map((h) => h.p.id),
        foundIds: [],
        startedAt: now,
        hideEndsAt,
        endsAt: hideEndsAt + durationSec * 1000,
        winner: null,
      };
      this.broadcast('minigames:updated', {
        minigames: this.getPublicMinigames(w),
        notice: `🙈 PETAK UMPET DIMULAI (${area === 'all' ? 'Seluruh Zona' : 'Apartemen Saja'})! Pencari: ${seekerEntry.p.nickname} — Cepat sembunyi (15 detik)!`,
      });
      await this.scheduleNextAlarm(w);
      return;
    }

    if (type === 'hideseek:catch') {
      const targetId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId : '';
      if (!this.hideSeek?.active || this.hideSeek.phase !== 'seeking' || this.hideSeek.seekerId !== player.id) return;
      if (!this.hideSeek.hiderIds.includes(targetId) || this.hideSeek.foundIds.includes(targetId)) return;
      const targetEntry = this.findSocketByPlayerId(targetId);
      if (!targetEntry?.att.player || (targetEntry.att.player.zoneId ?? 'apartment') !== (player.zoneId ?? 'apartment')) return;
      if (Math.hypot(targetEntry.att.player.x - player.x, targetEntry.att.player.y - player.y) > 3.2) return;

      const w = await this.ensureWorld();
      this.hideSeek.foundIds.push(targetId);
      const remaining = this.hideSeek.hiderIds.filter((id) => !this.hideSeek!.foundIds.includes(id));
      if (remaining.length === 0) {
        this.hideSeek.active = false;
        this.hideSeek.phase = 'ended';
        this.hideSeek.winner = 'seeker';
        const nextCoins = this.ensureCoins(w, player.avatar.slot) + 40;
        this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
        player.coins = nextCoins;
        this.setAttachment(ws, att);
        this.awardExp(w, ws, att, 50);
        await this.saveWorld(w);
        this.broadcast('minigames:updated', {
          minigames: this.getPublicMinigames(w),
          notice: `🎉 ${player.nickname} menangkap ${targetEntry.att.player.nickname}! SEMUA TERTANGKAP — Pencari MENANG (+50 EXP, +40 🪙)!`,
        });
        this.broadcast('economy:updated', { economy: this.getEconomy(w) });
      } else {
        this.broadcast('minigames:updated', {
          minigames: this.getPublicMinigames(w),
          notice: `👀 ${targetEntry.att.player.nickname} tertangkap oleh ${player.nickname}! Tersisa ${remaining.length} bersembunyi.`,
        });
      }
      return;
    }

    if (type === 'hideseek:stop') {
      if (!this.hideSeek?.active) return;
      if (this.hideSeek.startedByPlayerId !== player.id && !this.isPlayerAdmin(player)) {
        this.sendTo(ws, 'admin:error', { message: 'Hanya pemulai game atau Admin [ILKOM 1] yang dapat menghentikan Petak Umpet.' });
        return;
      }
      const w = await this.ensureWorld();
      this.hideSeek.active = false;
      this.hideSeek.phase = 'ended';
      this.hideSeek.winner = null;
      this.broadcast('minigames:updated', {
        minigames: this.getPublicMinigames(w),
        notice: `⏹️ Petak Umpet dihentikan oleh ${player.nickname}.`,
      });
      return;
    }

    if (type === 'gartic:start') {
      const players = this.getActivePlayers();
      if (players.length < 2) {
        this.sendTo(ws, 'inventory:full', { message: 'Butuh minimal 2 pemain online untuk main Tebak Gambar!' });
        return;
      }
      const w = await this.ensureWorld();
      const s = this.getSocial(w);
      const nextCursor = this.gartic ? (this.gartic.drawerCursor + 1) % players.length : 0;
      const drawer = players[nextCursor] ?? player;
      const entry = GARTIC_WORD_BANK[Math.floor(Math.random() * GARTIC_WORD_BANK.length)];
      const now = Date.now();
      const roundId = `gr_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

      this.whiteboardHistory = [];
      s.whiteboardGrid = '0'.repeat(WHITEBOARD_LEN);
      this.gartic = {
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
        feed: [{
          id: `gf_start_${now}`,
          nickname: 'Sistem',
          text: `🎨 Ronde baru! ${drawer.nickname} menggambar (${entry.category}, ${entry.word.replace(/\s/g, '').length} huruf).`,
          correct: false,
          system: true,
          timestamp: now,
        }],
        secretWord: entry.word,
        drawerCursor: nextCursor,
      };
      await this.saveWorld(w);
      this.broadcast('whiteboard:updated', { whiteboardGrid: s.whiteboardGrid, byNickname: 'Tebak Gambar' });
      this.broadcast('minigames:updated', {
        minigames: this.getPublicMinigames(w),
        notice: `🎨 Tebak Gambar dimulai! ${drawer.nickname} sedang menggambar (60 detik)!`,
      });
      const drawerSock = this.findSocketByPlayerId(drawer.id);
      if (drawerSock) {
        this.sendTo(drawerSock.ws, 'gartic:secret_word', { roundId, word: entry.word, category: entry.category });
      }
      await this.scheduleNextAlarm(w);
      return;
    }

    if (type === 'gartic:guess') {
      const raw = typeof payload.guess === 'string' ? payload.guess.trim().replace(/\s+/g, ' ').slice(0, 64) : '';
      if (!raw || !this.gartic?.active || player.id === this.gartic.drawerId || this.gartic.guessedPlayerIds.includes(player.id)) return;
      const w = await this.ensureWorld();
      const now = Date.now();
      if (normalizeGuessText(raw) === normalizeGuessText(this.gartic.secretWord)) {
        const isFirst = this.gartic.guessedPlayerIds.length === 0;
        this.gartic.guessedPlayerIds.push(player.id);
        const nextCoins = this.ensureCoins(w, player.avatar.slot) + 20;
        this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
        player.coins = nextCoins;
        this.setAttachment(ws, att);
        this.awardExp(w, ws, att, 25);
        if (isFirst) {
          const dr = this.findSocketByPlayerId(this.gartic.drawerId);
          if (dr) this.awardExp(w, dr.ws, dr.att, 10);
        }
        this.gartic.feed.push({
          id: `gf_${now}_${Math.random().toString(36).slice(2, 5)}`,
          nickname: player.nickname,
          text: `🎉 ${player.nickname} berhasil menebak dengan benar! (+25 EXP, +20 🪙)`,
          correct: true,
          timestamp: now,
        });
        const nonDrawers = this.getActivePlayers().filter((p) => p.id !== this.gartic!.drawerId);
        if (nonDrawers.length > 0 && nonDrawers.every((p) => this.gartic!.guessedPlayerIds.includes(p.id))) {
          this.gartic.active = false;
          this.gartic.lastRevealedWord = this.gartic.secretWord;
          this.gartic.feed.push({
            id: `gf_end_${now}`,
            nickname: 'Sistem',
            text: `🏆 Semua menebak benar! Kata rahasia: "${this.gartic.secretWord.toUpperCase()}".`,
            correct: true,
            system: true,
            timestamp: now,
          });
        }
        if (this.gartic.feed.length > 18) this.gartic.feed.splice(0, this.gartic.feed.length - 18);
        await this.saveWorld(w);
        this.broadcast('minigames:updated', {
          minigames: this.getPublicMinigames(w),
          notice: `🎉 ${player.nickname} berhasil menebak dengan benar! (+25 EXP, +20 🪙)`,
        });
        this.broadcast('economy:updated', { economy: this.getEconomy(w) });
      } else {
        this.gartic.feed.push({
          id: `gf_${now}_${Math.random().toString(36).slice(2, 5)}`,
          nickname: player.nickname,
          text: raw,
          correct: false,
          timestamp: now,
        });
        if (this.gartic.feed.length > 18) this.gartic.feed.splice(0, this.gartic.feed.length - 18);
        this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w) });
      }
      return;
    }

    if (type === 'gartic:stop') {
      if (!this.gartic?.active) return;
      if (this.gartic.drawerId !== player.id && !this.isPlayerAdmin(player)) return;
      const w = await this.ensureWorld();
      const revealed = this.gartic.secretWord;
      this.gartic.active = false;
      this.gartic.lastRevealedWord = revealed;
      this.broadcast('minigames:updated', {
        minigames: this.getPublicMinigames(w),
        notice: `⏹️ Tebak Gambar dihentikan oleh ${player.nickname} (Kata: ${revealed.toUpperCase()}).`,
      });
      return;
    }

    if (type === 'music:note') {
      const instrument = payload.instrument as BandInstrumentId;
      if (!VALID_BAND_INSTRUMENTS.has(instrument)) return;
      const noteIndex = Math.max(0, Math.min(7, Math.floor(Number(payload.noteIndex) || 0)));
      const z = player.zoneId ?? 'apartment';
      this.broadcastZone(z, 'music:note_played', {
        playerId: player.id,
        nickname: player.nickname,
        zoneId: z,
        instrument,
        noteIndex,
        timestamp: Date.now(),
      });
      return;
    }

    if (type === 'race:start') {
      const trackId = payload.trackId as RaceTrackId;
      const mode: 'solo' | 'multi' = payload.mode === 'multi' ? 'multi' : 'solo';
      if (trackId !== 'street' && trackId !== 'beach') return;
      if (player.zoneId !== trackId) {
        this.sendTo(ws, 'inventory:full', { message: 'Kamu harus berada di zona sirkuit untuk memulai balap!' });
        return;
      }
      const w = await this.ensureWorld();
      const spot = RACE_START_SPOTS[trackId];
      const racers: Array<{ ws: WebSocket; att: SocketAttachment; p: PlayerState }> = [{ ws, att, p: player }];
      if (mode === 'multi') {
        for (const c of this.ctx.getWebSockets()) {
          const ca = this.getAttachment(c);
          if (!ca?.player || ca.player.id === player.id || ca.player.zoneId !== trackId) continue;
          if (Math.hypot(ca.player.x - spot.gx, ca.player.y - spot.gy) <= 6.5) {
            racers.push({ ws: c, att: ca, p: ca.player });
          }
        }
      }
      const now = Date.now();
      const countdownEndsAt = now + 3200;
      const raceId = `rc_${trackId}_${now.toString(36)}`;
      racers.forEach((r, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        r.p.x = roundCoord(spot.gx - row * 0.9);
        r.p.y = roundCoord(spot.gy + (col === 0 ? -0.45 : 0.45));
        r.p.direction = spot.direction;
        r.p.state = 'scooter';
        r.p.seatId = null; r.p.sleepBedId = null; r.p.fishingBobber = null;
        r.p.onScooter = true;
        this.setAttachment(r.ws, r.att);
        this.broadcastZone(trackId, 'player:updated', {
          playerId: r.p.id, x: r.p.x, y: r.p.y, direction: r.p.direction, state: r.p.state,
          sleepBedId: null, seatId: null, onScooter: true, teleported: true,
        });
      });
      this.activeRaces[trackId] = {
        raceId, trackId, mode, startedByNickname: player.nickname,
        participantIds: racers.map((r) => r.p.id),
        countdownEndsAt, startedAt: countdownEndsAt, finished: [],
      };
      const trackName = trackId === 'street' ? 'Sirkuit Jalan Kompleks' : 'Sirkuit Pesisir Pantai';
      const modeLabel = mode === 'multi' && racers.length > 1 ? `Balap Bareng (${racers.length} pembalap)` : 'Solo Time-Trial';
      this.broadcast('minigames:updated', {
        minigames: this.getPublicMinigames(w),
        notice: `🏁 ${modeLabel} dimulai di ${trackName}! Siap-siap 3-2-1-GO!`,
      });
      return;
    }

    if (type === 'race:finish') {
      const trackId = payload.trackId as RaceTrackId;
      const raceId = typeof payload.raceId === 'string' ? payload.raceId : '';
      const rawTimeMs = Number(payload.timeMs);
      if (trackId !== 'street' && trackId !== 'beach') return;
      const race = this.activeRaces[trackId];
      if (!race || race.raceId !== raceId || !race.participantIds.includes(player.id)) return;
      if (race.finished.some((f) => f.playerId === player.id)) return;

      const w = await this.ensureWorld();
      const now = Date.now();
      const serverElapsed = Math.max(4000, now - race.startedAt);
      const timeMs = Number.isFinite(rawTimeMs) && rawTimeMs >= 4000 && rawTimeMs <= 600_000
        ? Math.max(Math.round(rawTimeMs), Math.round(serverElapsed * 0.7))
        : serverElapsed;

      race.finished.push({ playerId: player.id, nickname: player.nickname, timeMs });
      const lbAll = this.getRaceLeaderboards(w);
      const entry: RaceLeaderboardEntry = { nickname: player.nickname, slot: player.avatar.slot, timeMs, recordedAt: now };
      const merged = [...lbAll[trackId], entry].sort((a, b) => a.timeMs - b.timeMs).slice(0, 5);
      const madeTop5 = merged.includes(entry);
      lbAll[trackId] = merged;

      if (race.participantIds.every((id) => race.finished.some((f) => f.playerId === id))) {
        delete this.activeRaces[trackId];
      }
      if (player.level < 2) {
        player.onScooter = false;
        player.state = 'idle';
      }
      const coinReward = madeTop5 ? 50 : 30;
      const nextCoins = this.ensureCoins(w, player.avatar.slot) + coinReward;
      this.getEconomy(w).coins[player.avatar.slot] = nextCoins;
      player.coins = nextCoins;
      this.setAttachment(ws, att);
      this.awardExp(w, ws, att, 35);
      await this.saveWorld(w);

      this.broadcastZone(trackId, 'player:updated', {
        playerId: player.id, x: player.x, y: player.y, direction: player.direction, state: player.state, onScooter: Boolean(player.onScooter),
      });
      const fmt = formatRaceTimeWorker(timeMs);
      const tLabel = trackId === 'street' ? 'Jalan Kompleks' : 'Pantai';
      this.broadcast('minigames:updated', {
        minigames: this.getPublicMinigames(w),
        notice: madeTop5
          ? `🏆 REKOR TOP 5! ${player.nickname} finish Sirkuit ${tLabel} dalam ${fmt}! (+35 EXP, +${coinReward} 🪙)`
          : `🏁 ${player.nickname} finish Sirkuit ${tLabel} dalam ${fmt}! (+35 EXP, +${coinReward} 🪙)`,
      });
      this.broadcast('economy:updated', { economy: this.getEconomy(w) });
      return;
    }

    if (type === 'race:cancel') {
      const trackId = payload.trackId as RaceTrackId;
      if (trackId !== 'street' && trackId !== 'beach') return;
      const race = this.activeRaces[trackId];
      if (!race || !race.participantIds.includes(player.id)) return;
      race.participantIds = race.participantIds.filter((id) => id !== player.id);
      if (race.participantIds.length === 0 || race.participantIds.every((id) => race.finished.some((f) => f.playerId === id))) {
        delete this.activeRaces[trackId];
      }
      if (player.level < 2) {
        player.onScooter = false;
        player.state = 'idle';
        this.setAttachment(ws, att);
        this.broadcastZone(player.zoneId ?? trackId, 'player:updated', {
          playerId: player.id, x: player.x, y: player.y, direction: player.direction, state: player.state, onScooter: false,
        });
      }
      const w = await this.ensureWorld();
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w) });
      return;
    }

    // === MINI-GAME 5: 💣 SAMBUNG KATA BOM (WORD CHAIN BOMB) ===
    if (type === 'wordchain:start') {
      const mode: WordChainMode = payload.mode === 'syllable' ? 'syllable' : 'last_letter';
      const isSolo = Boolean(payload.solo);
      if (this.wordChain?.active) {
        this.sendTo(ws, 'inventory:full', { message: 'Ronde Sambung Kata Bom sedang berlangsung!' });
        return;
      }
      const allOnline = this.getActivePlayers();
      if (!isSolo && allOnline.length < 2) {
        this.sendTo(ws, 'inventory:full', { message: 'Butuh minimal 2 pemain online untuk Multiplayer! Coba mode Latihan Solo.' });
        return;
      }
      const w = await this.ensureWorld();
      const participants = isSolo ? [player] : [...allOnline].sort(() => Math.random() - 0.5);
      const wcPlayers: WordChainPlayerState[] = participants.map((p) => ({
        playerId: p.id,
        nickname: p.nickname,
        slot: p.avatar.slot,
        lives: 3,
        wordsCount: 0,
        eliminated: false,
      }));
      const init = pickStarterForMode(mode);
      const usedWords = new Set<string>();
      if (init.word) usedWords.add(init.word);
      const now = Date.now();
      const turnDurationMs = 12_000;
      const startMsg = isSolo
        ? `💣 Latihan Sambung Kata Bom dimulai oleh ${player.nickname}!`
        : `💣 SAMBUNG KATA BOM dimulai (${wcPlayers.length} pemain)! Giliran ${wcPlayers[0].nickname}!`;

      this.wordChain = {
        active: true,
        roundId: `wc_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        mode,
        isSolo,
        startedByPlayerId: player.id,
        startedByNickname: player.nickname,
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
        lastEvent: { kind: 'start', text: startMsg, playerId: wcPlayers[0].playerId, timestamp: now },
        winnerNickname: null,
        usedWords,
      };
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w), notice: startMsg });
      await this.scheduleNextAlarm(w);
      return;
    }

    if (type === 'wordchain:submit') {
      const rawWord = typeof payload.word === 'string' ? payload.word : '';
      const wc = this.wordChain;
      if (!wc?.active) return;
      const activeP = wc.players[wc.currentTurnIndex];
      if (!activeP || activeP.playerId !== player.id || activeP.eliminated) {
        this.sendTo(ws, 'wordchain:rejected', { reason: 'Belum giliranmu!' });
        return;
      }
      const val = validateWordChainSubmission(rawWord, wc.mode, wc.currentPrompt, wc.usedWords);
      if (!val.ok) {
        this.sendTo(ws, 'wordchain:rejected', { reason: val.reason });
        return;
      }
      const w = await this.ensureWorld();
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
        wc.currentTurnIndex = this.findNextAliveWcIdx(wc, wc.currentTurnIndex);
      }
      wc.turnEndsAt = now + wc.turnDurationMs;
      wc.lastEvent = {
        kind: 'accept',
        text: `✅ ${player.nickname}: ${val.word.toUpperCase()}!`,
        playerId: player.id,
        timestamp: now,
      };
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w) });
      await this.scheduleNextAlarm(w);
      return;
    }

    if (type === 'wordchain:stop') {
      const wc = this.wordChain;
      if (!wc?.active) return;
      if (wc.startedByPlayerId !== player.id && !this.isPlayerAdmin(player)) {
        this.sendTo(ws, 'admin:error', { message: 'Hanya pemulai game atau Admin [ILKOM 1] yang dapat menghentikan Sambung Kata Bom.' });
        return;
      }
      const w = await this.ensureWorld();
      wc.active = false;
      const stopMsg = `⏹️ Sambung Kata Bom dihentikan oleh ${player.nickname}.`;
      wc.lastEvent = { kind: 'boom', text: stopMsg, timestamp: Date.now() };
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w), notice: stopMsg });
      return;
    }
  }

  private async handleDisconnect(ws: WebSocket): Promise<void> {
    const att = this.getAttachment(ws);
    if (!att?.player) return;
    const leavingPlayer = att.player;
    const leftId = leavingPlayer.id;
    att.player = null;
    this.setAttachment(ws, att);

    const occupiedSlots = this.getOccupiedSlots(leftId);
    this.broadcast('player:left', { playerId: leftId }, ws);
    this.broadcast('room:slots_updated', { occupiedSlots }, ws);
    const w = await this.ensureWorld();
    const vit = this.ensureVitals(w, leavingPlayer.avatar.slot);
    vit.hunger = leavingPlayer.hunger;
    vit.hygiene = leavingPlayer.hygiene;
    vit.sparkleTrail = leavingPlayer.sparkleTrail;
    if (this.removeFromBoat(w, leftId)) {
      this.broadcast('nature:updated', { nature: this.getNature(w) }, ws);
    }
    let mgDirty = false;
    let mgNotice: string | undefined;
    if (this.hideSeek?.active) {
      if (this.hideSeek.seekerId === leftId) {
        this.hideSeek.active = false;
        this.hideSeek.phase = 'ended';
        this.hideSeek.winner = null;
        mgDirty = true;
        mgNotice = '🙈 Petak Umpet dibatalkan karena Pencari meninggalkan ruangan.';
      } else if (this.hideSeek.hiderIds.includes(leftId)) {
        this.hideSeek.hiderIds = this.hideSeek.hiderIds.filter((id) => id !== leftId);
        this.hideSeek.foundIds = this.hideSeek.foundIds.filter((id) => id !== leftId);
        mgDirty = true;
        const rem = this.hideSeek.hiderIds.filter((id) => !this.hideSeek!.foundIds.includes(id));
        if (rem.length === 0) {
          this.hideSeek.active = false;
          this.hideSeek.phase = 'ended';
          this.hideSeek.winner = 'seeker';
          mgNotice = `🎉 Petak Umpet selesai! Pencari ${this.hideSeek.seekerNickname} MENANG!`;
        }
      }
    }
    if (this.gartic?.active && this.gartic.drawerId === leftId) {
      const rev = this.gartic.secretWord;
      this.gartic.active = false;
      this.gartic.lastRevealedWord = rev;
      mgDirty = true;
      mgNotice = mgNotice ?? `🎨 Penggambar keluar! Jawaban ronde tadi: ${rev.toUpperCase()}.`;
    }
    if (this.wordChain?.active) {
      const wc = this.wordChain;
      const pIdx = wc.players.findIndex((p) => p.playerId === leftId);
      if (pIdx !== -1 && !wc.players[pIdx].eliminated) {
        wc.players[pIdx].eliminated = true;
        wc.players[pIdx].lives = 0;
        mgDirty = true;
        const alive = wc.players.filter((p) => !p.eliminated);
        if (wc.isSolo || alive.length <= 1) {
          const fin = this.finishWordChainWorker(w, alive[0] ?? null, Date.now());
          mgNotice = mgNotice ?? fin.notice;
          if (fin.econChanged) this.broadcast('economy:updated', { economy: this.getEconomy(w) }, ws);
        } else if (wc.currentTurnIndex === pIdx) {
          wc.currentTurnIndex = this.findNextAliveWcIdx(wc, pIdx);
          wc.turnEndsAt = Date.now() + wc.turnDurationMs;
        }
      }
    }
    for (const tk of ['street', 'beach'] as RaceTrackId[]) {
      const r = this.activeRaces[tk];
      if (r && r.participantIds.includes(leftId)) {
        r.participantIds = r.participantIds.filter((id) => id !== leftId);
        if (r.participantIds.length === 0 || r.participantIds.every((id) => r.finished.some((f) => f.playerId === id))) {
          delete this.activeRaces[tk];
        }
        mgDirty = true;
      }
    }
    if (mgDirty) {
      this.broadcast('minigames:updated', { minigames: this.getPublicMinigames(w), notice: mgNotice }, ws);
    }
    await this.saveWorld(w);
    await this.evaluateSleepAndSchedule(w);
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.handleDisconnect(ws);
  }
}

function escapeHtmlWorker(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function renderPhotoDownloadHtml(
  id: string,
  ext: string,
  takenBy: string,
  gameDay: number
): string {
  const safeBy = escapeHtmlWorker(takenBy || 'Penghuni');
  const imgSrc = `/api/photos/${id}.${ext}`;
  const dlHref = `/api/photos/${id}.${ext}?dl=1`;
  const fname = `apartemen-hari-${gameDay}-${id}.${ext}`;
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>📸 Foto Apartemen — Hari ${gameDay}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:18px;background:#120f1c;color:#f8fafc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
  .card{width:100%;max-width:720px;background:#1e1930;border:2px solid #3c3259;border-radius:16px;padding:18px;box-shadow:0 18px 42px rgba(0,0,0,.45)}
  h1{margin:0 0 4px;font-size:18px}
  .sub{margin:0 0 14px;color:#b8b0d0;font-size:13px}
  .frame{background:#0f0c18;border:2px solid #352b50;border-radius:12px;padding:8px;text-align:center}
  img{max-width:100%;height:auto;display:block;margin:0 auto;border-radius:8px;image-rendering:pixelated}
  .actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
  .btn{flex:1;min-width:160px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 16px;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none;border:none;cursor:pointer}
  .btn-primary{background:#22c55e;color:#052e16}
  .btn-sec{background:#31284a;color:#f8fafc;border:1px solid #4c3e73}
  .hint{margin-top:12px;font-size:12px;color:#a59cc0;line-height:1.45}
</style>
</head>
<body>
  <div class="card">
    <h1>📸 Hasil Foto Apartemen Tongkrongan</h1>
    <p class="sub">Dipotret oleh <strong>${safeBy}</strong> • Hari ke-${gameDay}</p>
    <div class="frame">
      <img id="photoImg" src="${imgSrc}" alt="Foto Apartemen" />
    </div>
    <div class="actions">
      <a class="btn btn-primary" href="${dlHref}" download="${fname}">⬇️ Download Foto (${ext.toUpperCase()})</a>
      <button id="copyBtn" type="button" class="btn btn-sec">📋 Salin Gambar</button>
    </div>
    <p class="hint">💡 <strong>Tips HP (Android / iPhone):</strong> Ketuk <em>Download PNG</em> di atas, atau <strong>tekan &amp; tahan gambarnya</strong> lalu pilih <em>Simpan ke Galeri / Foto</em>.</p>
  </div>
  <script>
    const copyBtn = document.getElementById('copyBtn');
    copyBtn.addEventListener('click', async () => {
      try {
        const res = await fetch('${imgSrc}');
        const blob = await res.blob();
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
          copyBtn.textContent = '✅ Gambar Tersalin! (Ctrl+V di Discord)';
          return;
        }
      } catch (e) {}
      copyBtn.textContent = '⚠️ Gunakan tombol Download PNG di sebelah';
    });
  </script>
</body>
</html>`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/health') {
      return jsonResponse({ status: 'ok', runtime: 'cloudflare-workers' });
    }
    if (pathname === '/api/config') {
      return jsonResponse({ discordClientId: env.DISCORD_CLIENT_ID || '', realtime: 'cf_ws' });
    }

    if (pathname === '/api/photos' && request.method === 'POST') {
      let body: { dataUrl?: unknown; takenBy?: unknown; gameDay?: unknown } = {};
      try {
        body = (await request.json()) as { dataUrl?: unknown; takenBy?: unknown; gameDay?: unknown };
      } catch {
        return jsonResponse({ error: 'Body JSON foto tidak valid.' }, 400);
      }
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const match = dataUrl.match(/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
      if (!match || match[2].length > 2_000_000) {
        return jsonResponse({ error: 'Format foto harus PNG/JPEG dan maksimal ~1.5 MB.' }, 400);
      }
      const mime = match[1];
      const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
      const id = `ph_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 6)}`;
      const vault = env.HANGOUT_ROOM.get(env.HANGOUT_ROOM.idFromName('__photo_vault__'));
      const saveRes = await vault.fetch('https://do/photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          mime,
          base64: match[2],
          takenBy: typeof body.takenBy === 'string' ? body.takenBy.slice(0, 32) : 'Penghuni',
          gameDay: typeof body.gameDay === 'number' ? body.gameDay : 1,
        }),
      });
      if (!saveRes.ok) {
        return jsonResponse({ error: 'Gagal menyimpan foto sementara.' }, 500);
      }
      return jsonResponse({
        id,
        pageUrl: `${url.origin}/api/photos/${id}`,
        imageUrl: `${url.origin}/api/photos/${id}.${ext}`,
        downloadUrl: `${url.origin}/api/photos/${id}.${ext}?dl=1`,
      });
    }

    const photoImgMatch = pathname.match(/^\/api\/photos\/([a-z0-9_-]{6,32})\.(png|jpg|jpeg)$/i);
    if (photoImgMatch && request.method === 'GET') {
      const id = photoImgMatch[1];
      const vault = env.HANGOUT_ROOM.get(env.HANGOUT_ROOM.idFromName('__photo_vault__'));
      const res = await vault.fetch(`https://do/photo/${id}`);
      if (!res.ok) return new Response('Foto tidak ditemukan atau sudah kedaluwarsa.', { status: 404 });
      const meta = (await res.json()) as { mime: string; base64: string; gameDay?: number };
      const bytes = base64ToUint8Array(meta.base64);
      const ext = meta.mime === 'image/jpeg' ? 'jpg' : 'png';
      const isDownload = url.searchParams.get('dl') === '1';
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': meta.mime || 'image/png',
          'Cache-Control': 'public, max-age=86400',
          'Content-Disposition': isDownload
            ? `attachment; filename="apartemen-hari-${meta.gameDay ?? 1}-${id}.${ext}"`
            : 'inline',
        },
      });
    }

    const photoPageMatch = pathname.match(/^\/api\/photos\/([a-z0-9_-]{6,32})$/i);
    if (photoPageMatch && request.method === 'GET') {
      const id = photoPageMatch[1];
      const vault = env.HANGOUT_ROOM.get(env.HANGOUT_ROOM.idFromName('__photo_vault__'));
      const res = await vault.fetch(`https://do/photo/${id}`);
      if (!res.ok) return new Response('Foto tidak ditemukan atau sudah kedaluwarsa.', { status: 404 });
      const meta = (await res.json()) as { mime: string; takenBy?: string; gameDay?: number };
      const ext = meta.mime === 'image/jpeg' ? 'jpg' : 'png';
      return new Response(
        renderPhotoDownloadHtml(id, ext, meta.takenBy ?? 'Penghuni', meta.gameDay ?? 1),
        {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
        }
      );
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
      try { body = (await request.json()) as { code?: unknown }; } catch { return jsonResponse({ error: 'Body JSON tidak valid.' }, 400); }
      const code = typeof body.code === 'string' ? body.code.trim() : '';
      if (!code) return jsonResponse({ error: 'Parameter "code" wajib diisi.' }, 400);
      if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
        return jsonResponse({ error: 'DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET belum diset di Cloudflare Secrets.' }, 500);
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
        const data = (await tokenRes.json()) as { access_token?: string; error?: string; error_description?: string };
        if (!tokenRes.ok || !data.access_token) {
          return jsonResponse({ error: data.error_description || data.error || 'Gagal menukar OAuth2 code ke Discord.' }, tokenRes.status || 502);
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
