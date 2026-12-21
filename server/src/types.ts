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

export type CharacterState =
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
export type IngredientId =
  | 'mie'
  | 'beras'
  | 'susu'
  | 'telur'
  | CropId
  | 'ikan_nila'
  | 'ikan_mas'
  | 'udang';
export type FishCatchId = 'ikan_nila' | 'ikan_mas' | 'udang' | 'sepatu_bot';
export type RecipeId =
  | 'mie_telur'
  | 'nasi_goreng'
  | 'ikan_bakar'
  | 'sup_ikan'
  | 'udang_mentega'
  | 'smoothie_stroberi';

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
  eatImmediately: boolean;
}

export interface FridgeEatPayload {
  dishUid: string;
}
