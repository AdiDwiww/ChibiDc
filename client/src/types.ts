export type Direction = 'down_left' | 'down_right' | 'up_left' | 'up_right';

export type SlotId =
  | 'ilkom_1'
  | 'ilkom_2'
  | 'ilkom_3'
  | 'kedokteran'
  | 'biologi'
  | 'farmasi'
  | 'geografi'
  | 'bahasa_inggris';

export type HairStyle =
  | 'short_neat'
  | 'middle_part'
  | 'messy'
  | 'undercut'
  | 'long_straight'
  | 'bob'
  | 'ponytail'
  | 'hijab';

export type OutfitStyle = 'hoodie' | 'shirt' | 'cardigan' | 'lab_coat' | 'jacket';

export type WorldZoneId =
  | 'apartment'
  | 'rooftop'
  | 'street'
  | 'beach'
  | 'forest'
  | 'night_market'
  | 'crystal_cave';

export type MapZoneId =
  | SlotId
  | 'lounge'
  | 'kitchen'
  | 'bathroom'
  | 'terrace'
  | 'pool'
  | 'garden'
  | 'farm'
  | 'coop'
  | 'fish_pond';

export type CharacterState =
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

export type QuickMode = 'mode_chat' | 'mode_phone';

export type HeadAccessory = 'none' | 'headphones' | 'cap' | 'beanie' | 'cat_ears';

export type CameraZoomMode = 'normal' | 'closeup';

export type TouchControlsMode = 'auto' | 'on' | 'off';

export type TimePhase = 'pagi' | 'siang' | 'sore' | 'malam';
export type TimeOverrideMode = 'auto' | TimePhase;

export type WeatherMode = 'clear' | 'rain';

export type SocialActionKind = 'highfive' | 'poke' | 'headpat' | 'pillow' | 'splash' | 'gift';

export type CatId = 'mochi' | 'oreo';
export type CatBehavior = 'walk' | 'sit' | 'sleep';

export interface CatState {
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

export interface MajorGiftItem {
  id: SlotId;
  icon: string;
  label: string;
  color: string;
  statusText: string;
}

export interface GiftedStatus {
  playerId: string;
  itemId: SlotId;
  icon: string;
  label: string;
  statusText: string;
  color: string;
  fromNickname: string;
  expiresAt: number;
}

export interface AudioSettings {
  muted: boolean;
  bgmVolume: number; // 0..1 (default 0.25)
  sfxVolume: number; // 0..1 (default 0.45)
  bgmEnabled: boolean;
  bandMuted?: boolean;
}

export type CropId = 'tomat' | 'bayam' | 'jagung' | 'stroberi' | 'cabai';

export type GroceryIngredientId = 'bumbu_ramen' | 'daging_sapi' | 'tepung_kue' | 'es_krim';

export type OceanCatchId = 'ikan_tuna' | 'cumi_cumi' | 'kepiting_merah' | 'kerang_mutiara';

export type CaveCatchId = 'ikan_kristal' | 'axolotl_cahaya' | 'mutiara_gua';

export type NightMarketSnackId = 'sate_ayam' | 'martabak_manis' | 'jagung_keju';

export type NightMarketToyId = 'kembang_api' | 'lentera_terbang';

export type NightMarketPlushieId = 'plush_lampion' | 'plush_kucing_emas';

export type ForageItemId = 'jamur_hutan' | 'madu_liar' | 'daun_herbal' | 'buah_beri';

export type IngredientId =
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

export type FishCatchId =
  | 'ikan_nila'
  | 'ikan_mas'
  | 'udang'
  | 'sepatu_bot'
  | OceanCatchId
  | CaveCatchId;

export type AquariumFishId =
  | 'ikan_nila'
  | 'ikan_mas'
  | 'udang'
  | OceanCatchId
  | CaveCatchId;

export type RecipeId =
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

export type TableDishId = RecipeId | NightMarketSnackId;

export type RarePlushieId = 'plush_bebek' | 'plush_dino' | 'plush_panda' | 'plush_alien';

export type ShopDecorId =
  | 'plush_kucing'
  | 'lampu_neon'
  | 'monstera'
  | 'karpet_bintang'
  | 'poster_retro'
  | 'gramofon'
  | 'akuarium';

export type DecorItemId = ShopDecorId | RarePlushieId | NightMarketPlushieId | 'toples_kunang';

export type DecorAnchorId = 'wall' | 'corner_a' | 'corner_b' | 'rug' | 'aquarium';

export type MajorItemId =
  | 'major_ilkom_1'
  | 'major_ilkom_2'
  | 'major_ilkom_3'
  | 'major_kedokteran'
  | 'major_biologi'
  | 'major_farmasi'
  | 'major_geografi'
  | 'major_bahasa_inggris';

export type ItemId =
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

export type ItemCategory =
  | 'pokok'
  | 'kebun'
  | 'kolam'
  | 'laut'
  | 'hutan'
  | 'gua'
  | 'pasar'
  | 'ternak'
  | 'masakan'
  | 'jurusan'
  | 'sampah'
  | 'boneka';

export interface InventoryItem {
  itemId: ItemId;
  qty: number;
}

export interface DiningTableSlot {
  slotIndex: number; // 0..7
  dishId: TableDishId | null;
  cookedBy: string;
  portionsLeft: number; // 3..0 (0 = piring kosong!)
  placedAt: number;
  emptiedAt?: number;
}

export interface FishingRecordEntry {
  catchId: AquariumFishId;
  label: string;
  weightKg: number;
  caughtBy: string;
  caughtAt: number;
}

export interface GameClockState {
  gameDay: number;
  gameMinutes: number; // 0..1439 (1 real sec = 1 game min)
  syncedAt: number;
}

export interface SleepVoteState {
  sleepingCount: number;
  totalOnline: number;
  countdownEndsAt: number | null;
  canSleepSkip: boolean;
}

export interface GardenPlotState {
  id: number;
  crop: CropId | null;
  plantedAt: number;
  growDurationMs: number;
  watered: boolean;
  plantedBy?: string;
}

export interface ChickenState {
  id: 'putih' | 'coklat' | 'krem';
  colorTheme: 'white' | 'brown' | 'cream';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  direction: Direction;
  state: 'walk' | 'peck' | 'idle';
}

export interface CoopState {
  eggsInNest: number;
  nextEggAt: number;
  fedBoostUntil: number;
  chickens: ChickenState[];
}

export interface CookedDishEntry {
  uid: string;
  recipeId: RecipeId;
  cookedBy: string;
  cookedAt: number;
}

export interface FridgeState {
  ingredients: Record<IngredientId, number>;
  cookedDishes: CookedDishEntry[];
}

export interface CoLivingState {
  garden: GardenPlotState[];
  coop: CoopState;
  fridge: FridgeState;
  diningTable: DiningTableSlot[];
  fishingRecords: FishingRecordEntry[];
}

export interface AvatarConfig {
  slot: SlotId;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  hairColor: string;
  shirtColor: string;
  skinColor: string;
  accessory: HeadAccessory;
}

export interface SlotOccupancy {
  playerId: string;
  nickname: string;
}

export type OccupiedSlotsMap = Partial<Record<SlotId, SlotOccupancy>>;

export interface PlayerState {
  id: string;
  discordUserId?: string;
  nickname: string;
  roomId: string;
  zoneId?: WorldZoneId;
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  sleepBedId?: SlotId | null;
  seatId?: string | null;
  heldItemId?: SlotId | null;
  heldItem?: ItemId | null;
  fishingBobber?: { gx: number; gy: number } | null;
  hunger?: number; // 0..100
  hygiene?: number; // 0..100
  level?: number; // >= 1
  exp?: number; // 0 .. level*100 - 1
  coins?: number;
  onScooter?: boolean;
  sparkleTrail?: boolean;
  isSpeaking: boolean;
  avatar: AvatarConfig;
  lastUpdated?: number;
}

export interface FloatingWorldText {
  id: string;
  playerId: string;
  text: string;
  color: string;
  createdAt: number;
  durationMs: number;
}

export interface ChatBubble {
  playerId: string;
  message: string;
  expiresAt: number;
  variant?: 'chat' | 'interaction';
  accentColor?: string;
}

export interface FloatingEmote {
  id: string;
  playerId: string;
  emote: string;
  createdAt: number;
  durationMs: number;
  offsetX: number;
}

export interface ActiveInteraction {
  playerId: string;
  stationId: SlotId;
  startedAt: number;
  expiresAt: number;
}

export interface GridBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface IsoSeat {
  gx: number;
  gy: number;
  direction: Direction;
}

export interface SlotMeta {
  id: SlotId;
  name: string;
  roomName: string;
  badge: string;
  genderHint: 'Cowok' | 'Cewek';
  themeDesc: string;
  color: string;
  bg: string;
  icon: string;
  defaultHairStyle: HairStyle;
  defaultOutfitStyle: OutfitStyle;
  defaultAccessory: HeadAccessory;
  defaultShirtColor: string;
  majorAccent: 'ilkom' | 'ked' | 'bio' | 'far' | 'geo' | 'ing';
}

export interface RoomStation {
  id: SlotId;
  name: string;
  actionLabel: string;
  accentColor: string;
  particleKind: 'ilkom' | 'ked' | 'bio' | 'far' | 'geo' | 'ing';
  footprint: GridBox;
  interactSpot: IsoSeat;
  promptAnchor: { gx: number; gy: number; gz: number };
  effectOrigin: { gx: number; gy: number; gz: number };
  interactRadius: number;
  messages: string[];
}

export interface BedSpot {
  id: SlotId;
  label: string;
  footprint: GridBox;
  sleepSpot: IsoSeat;
  wakeSpot: { gx: number; gy: number };
  promptAnchor: { gx: number; gy: number; gz: number };
  orientation: 'along_y' | 'along_x';
  quiltTop: string;
  quiltLeft: string;
  quiltRight: string;
}

export interface MapZoneDef {
  id: MapZoneId;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  isIndoor: boolean;
  bounds: GridBox;
  teleportTarget: { gx: number; gy: number };
}

export interface ClickableSpot {
  id: string;
  label: string;
  footprint: GridBox;
  seat: IsoSeat;
  exitSpot?: { gx: number; gy: number };
  mode: 'mode_chat' | 'mode_phone' | 'mode_relax';
  isDiningChair?: boolean;
}

export interface WallSegment {
  box: GridBox;
  height: number;
  kind: 'outer_full' | 'cutaway' | 'glass_wall';
}

export type AppRunMode = 'discord' | 'local';

export type ActiveOverlay =
  | 'none'
  | 'inventory'
  | 'fridge'
  | 'cooking'
  | 'avatar'
  | 'settings'
  | 'admin'
  | 'emotes'
  | 'chat'
  | 'playerMenu'
  | 'fishingRecord'
  | 'minimapMobile'
  | 'seed'
  | 'socialPicker'
  | 'radio'
  | 'pomodoro'
  | 'telescope'
  | 'bbq'
  | 'whiteboard'
  | 'mading'
  | 'wheel'
  | 'photoPreview'
  | 'framedPhoto'
  | 'rps'
  | 'shippingBin'
  | 'decorShop'
  | 'roomDecor'
  | 'aquarium'
  | 'minimarket'
  | 'clawMachine'
  | 'levelRewards'
  | 'nightMarketSnacks'
  | 'ringToss'
  | 'fireworksShop'
  | 'hideSeek'
  | 'race'
  | 'wordChain';

export interface HudToast {
  id: string;
  text: string;
  createdAt: number;
}

export interface PomodoroState {
  running: boolean;
  durationSec: number; // 900 | 1500 | 3000 (15 / 25 / 50 menit)
  remainingSec: number;
  startedAt: number | null;
  startedBy?: string;
}

export type MadingColor = 'yellow' | 'pink' | 'blue' | 'green' | 'lavender';

export interface MadingNote {
  id: string;
  text: string;
  color: MadingColor;
  authorNickname: string;
  authorSlot: SlotId;
  gameDay: number;
  createdAt: number;
}

export interface SpinWheelState {
  options: string[];
  spinning: boolean;
  spinStartedAt: number;
  targetAngleDeg: number;
  lastWinner: string | null;
  spunBy?: string;
}

export interface FramedPhotoState {
  dataUrl: string;
  takenBy: string;
  gameDay: number;
  takenAt: number;
}

export interface SocialWorldState {
  pomodoro: PomodoroState;
  whiteboardGrid: string; // 64*40 = 2560 char palette indices ('0'..'a')
  mading: MadingNote[];
  wheel: SpinWheelState;
  framedPhoto: FramedPhotoState | null;
}

export type RpsChoice = 'rock' | 'scissors' | 'paper';

export interface RpsChallengeInvite {
  challengeId: string;
  fromPlayerId: string;
  fromNickname: string;
  expiresAt: number;
}

export interface RpsActiveMatch {
  matchId: string;
  opponentId: string;
  opponentNickname: string;
  endsAt: number;
}

export interface RpsResultData {
  matchId: string;
  playerAId: string;
  playerANickname: string;
  choiceA: RpsChoice;
  playerBId: string;
  playerBNickname: string;
  choiceB: RpsChoice;
  winnerId: string | null; // null = seri
  winnerNickname: string | null;
  timestamp: number;
}

export interface AquariumFishEntry {
  id: string;
  catchId: AquariumFishId;
  label: string;
  weightKg: number;
  addedAt: number;
}

export type RoomDecorSlots = Partial<Record<DecorAnchorId, DecorItemId>>;

export interface EconomyWorldState {
  coins: Partial<Record<SlotId, number>>;
  ownedDecor: Partial<Record<SlotId, DecorItemId[]>>;
  roomDecor: Partial<Record<SlotId, RoomDecorSlots>>;
  aquariums: Partial<Record<SlotId, AquariumFishEntry[]>>;
}

export interface ForageSpotState {
  id: string;
  itemId: ForageItemId;
  gx: number;
  gy: number;
  picked: boolean;
  respawnAt: number;
}

export interface BeachBoatState {
  gx: number;
  gy: number;
  direction: Direction;
  seats: Array<string | null>; // 4 kursi penumpang (slot 0 = pengemudi)
}

export interface NatureWorldState {
  forageSpots: ForageSpotState[];
  boat: BeachBoatState;
}

export interface SpecialZonesState {
  crystalCaveDiscovered: boolean;
  discoveredBy?: string;
  adminForceNightMarketOpen: boolean;
}

export type BandInstrumentId = 'guitar' | 'keyboard' | 'drums' | 'bass' | 'maracas';

export type HideSeekArea = 'apartment' | 'all';
export type HideSeekPhase = 'idle' | 'hiding' | 'seeking' | 'ended';

export interface HideSeekState {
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
  startedAt?: number;
  hideEndsAt: number;
  endsAt: number;
  winner?: 'seeker' | 'hiders' | 'cancelled' | null;
  winnerSummary?: string;
}

export interface GarticFeedEntry {
  id: string;
  playerId?: string;
  nickname: string;
  text: string;
  correct: boolean;
  system?: boolean;
  timestamp: number;
}

export interface GarticState {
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

export type RaceTrackId = 'street' | 'beach';

export interface RaceLeaderboardEntry {
  nickname: string;
  slot: SlotId;
  timeMs: number;
  recordedAt: number;
}

export interface ActiveRaceState {
  raceId: string;
  trackId: RaceTrackId;
  mode: 'solo' | 'multi';
  startedByPlayerId?: string;
  startedByNickname: string;
  participantIds: string[];
  finished: Array<{ playerId: string; nickname: string; timeMs: number }>;
  countdownEndsAt: number;
  startedAt: number;
}

export type WordChainMode = 'last_letter' | 'syllable';

export interface WordChainPlayerState {
  playerId: string;
  nickname: string;
  slot: SlotId;
  lives: number;
  wordsCount: number;
  eliminated: boolean;
}

export interface WordChainHistoryEntry {
  word: string;
  nickname: string;
  prompt: string;
  timestamp: number;
  isDict?: boolean;
}

export interface WordChainRecordEntry {
  nickname: string;
  slot: SlotId;
  streak: number;
  mode: WordChainMode;
  recordedAt: number;
}

export interface WordChainState {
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

export interface MinigameWorldState {
  hideSeek: HideSeekState | null;
  gartic: GarticState | null;
  wordChain?: WordChainState | null;
  activeRaces: Partial<Record<RaceTrackId, ActiveRaceState>>;
  raceLeaderboards: Record<RaceTrackId, RaceLeaderboardEntry[]>;
  wordChainRecords?: WordChainRecordEntry[];
}
