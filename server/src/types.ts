export type Direction = 'down_left' | 'down_right' | 'up_left' | 'up_right';
export type WorldZoneId =
  | 'apartment'
  | 'rooftop'
  | 'street'
  | 'beach'
  | 'forest'
  | 'night_market'
  | 'crystal_cave';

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

export type HeadAccessory = 'none' | 'headphones' | 'cap' | 'beanie' | 'cat_ears';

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
export type AquariumFishId = 'ikan_nila' | 'ikan_mas' | 'udang' | OceanCatchId | CaveCatchId;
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

export interface InventoryItem {
  itemId: ItemId;
  qty: number;
}

export interface DiningTableSlot {
  slotIndex: number;
  dishId: TableDishId | null;
  cookedBy: string;
  portionsLeft: number;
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
  gameMinutes: number;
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

export interface SlotProgressState {
  level: number;
  exp: number;
}

export interface PomodoroState {
  running: boolean;
  durationSec: number;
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
  whiteboardGrid: string;
  mading: MadingNote[];
  wheel: SpinWheelState;
  framedPhoto: FramedPhotoState | null;
}

export type RpsChoice = 'rock' | 'scissors' | 'paper';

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
  seats: Array<string | null>;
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

export interface PersistedUserProfile {
  slot: SlotId;
  avatar: AvatarConfig;
  nickname: string;
  updatedAt: number;
}

export interface SlotVitalsState {
  hunger: number;
  hygiene: number;
  sparkleTrail?: boolean;
}

export interface PersistedRoomData {
  coLiving: CoLivingState;
  social?: SocialWorldState;
  economy?: EconomyWorldState;
  nature?: NatureWorldState;
  special?: SpecialZonesState;
  raceLeaderboards?: Record<RaceTrackId, RaceLeaderboardEntry[]>;
  wordChainRecords?: WordChainRecordEntry[];
  userProfiles?: Record<string, PersistedUserProfile>;
  slotVitals?: Partial<Record<SlotId, SlotVitalsState>>;
  gameDay: number;
  gameMinutes: number;
  weather: WeatherMode;
  inventories: Partial<Record<SlotId, InventoryItem[]>>;
  progress: Partial<Record<SlotId, SlotProgressState>>;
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
  zoneId: WorldZoneId;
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
  lastUpdated: number;
}

export interface JoinRoomPayload {
  roomId: string;
  nickname: string;
  discordUserId?: string;
  avatar: AvatarConfig;
  autoPickIfTaken?: boolean;
}

export interface MovePayload {
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  sleepBedId?: SlotId | null;
  seatId?: string | null;
  fishingBobber?: { gx: number; gy: number } | null;
  onScooter?: boolean;
  sparkleTrail?: boolean;
}

export interface ChatPayload {
  message: string;
}

export interface EmotePayload {
  emote: string;
}

export interface SpeakingPayload {
  isSpeaking: boolean;
}

export interface AvatarUpdatePayload {
  avatar: AvatarConfig;
}

export interface InteractPayload {
  stationId: SlotId;
  message: string;
  x?: number;
  y?: number;
  direction?: Direction;
}

export interface SocialPayload {
  kind: SocialActionKind;
  targetPlayerId: string;
}

export interface CatPetPayload {
  catId: CatId;
}

export interface WeatherPayload {
  weather: WeatherMode;
}

export interface PlayerStatsPayload {
  hunger: number;
  hygiene: number;
}

export interface GardenPlantPayload {
  plotId: number;
  crop: CropId;
}

export interface GardenPlotPayload {
  plotId: number;
}

export interface KitchenCookPayload {
  recipeId: RecipeId;
}

export interface FridgeEatPayload {
  dishUid: string;
}

export interface InventoryHoldPayload {
  itemId: ItemId | null;
}

export interface InventoryItemQtyPayload {
  itemId: ItemId;
  qty?: number;
}

export interface FridgeTransferPayload {
  itemId: ItemId;
  qty?: number;
  all?: boolean;
}

export interface TablePlacePayload {
  recipeId: TableDishId;
  fromFridge?: boolean;
  dishUid?: string;
}

export interface TableEatPayload {
  slotIndex?: number;
}

export interface PlayerGiftItemPayload {
  targetPlayerId: string;
  itemId: ItemId;
}

export interface PlayerFeedPayload {
  targetPlayerId: string;
  itemId: ItemId;
}

export interface AdminKickPayload {
  targetPlayerId: string;
}

export interface ZoneTravelPayload {
  targetZoneId: WorldZoneId;
  targetPlayerId?: string;
}

export interface PomodoroActionPayload {
  action: 'start' | 'pause' | 'reset';
  minutes?: 15 | 25 | 50;
}

export interface BbqGrillPayload {
  sourceItemId: 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung';
}

export interface WhiteboardStrokePayload {
  cells: Array<{ x: number; y: number; color: string }>;
}

export interface MadingAddPayload {
  text: string;
  color: MadingColor;
}

export interface MadingDeletePayload {
  noteId: string;
}

export interface WheelUpdatePayload {
  options: string[];
}

export interface PhotoFramePayload {
  dataUrl: string;
}

export interface RpsChallengePayload {
  targetPlayerId: string;
}

export interface RpsRespondPayload {
  challengeId: string;
  accept: boolean;
}

export interface RpsPickPayload {
  matchId: string;
  choice: RpsChoice;
}

export interface ShopSellPayload {
  itemId: ItemId;
  qty?: number;
  all?: boolean;
}

export interface ShopBuyDecorPayload {
  decorId: ShopDecorId;
}

export interface RoomSetDecorPayload {
  anchorId: DecorAnchorId;
  decorId: DecorItemId | null;
}

export interface AquariumAddFishPayload {
  fishItemId: AquariumFishId;
}

export interface AquariumRemoveFishPayload {
  fishUid: string;
}

export interface ShopBuyGroceryPayload {
  itemId: GroceryIngredientId;
  qty?: number;
}

export interface ClawGrabPayload {
  sessionId: string;
  success: boolean;
  prizeId?: RarePlushieId;
}

export interface ForestForagePayload {
  spotId: string;
}

export interface BeachBoatMovePayload {
  gx: number;
  gy: number;
  direction: Direction;
}

export interface NightMarketBuySnackPayload {
  snackId: NightMarketSnackId;
}

export interface NightMarketBuyToyPayload {
  toyId: NightMarketToyId;
}

export interface RingTossThrowPayload {
  sessionId: string;
  accuracy: number;
}

export interface OutdoorEffectUsePayload {
  itemId: NightMarketToyId;
  gx: number;
  gy: number;
}

export interface CaveDiscoverPayload {
  from: 'beach' | 'forest';
}

export interface AdminToggleNightMarketPayload {
  open: boolean;
}

export interface HideSeekStartPayload {
  area: HideSeekArea;
  durationSec: 120 | 180;
}

export interface HideSeekCatchPayload {
  targetPlayerId: string;
}

export interface GarticGuessPayload {
  guess?: string;
  text?: string;
}

export interface MusicNotePayload {
  instrument: BandInstrumentId;
  noteIndex: number;
}

export interface RaceStartPayload {
  trackId: RaceTrackId;
  mode: 'solo' | 'multi';
}

export interface RaceFinishPayload {
  trackId: RaceTrackId;
  raceId: string;
  timeMs: number;
}

export interface RaceCancelPayload {
  trackId: RaceTrackId;
}

export interface WordChainStartPayload {
  mode: WordChainMode;
  solo?: boolean;
}

export interface WordChainSubmitPayload {
  word: string;
}
