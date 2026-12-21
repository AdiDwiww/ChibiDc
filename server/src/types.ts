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
  | 'interact_ilkom_1'
  | 'interact_ilkom_2'
  | 'interact_ilkom_3'
  | 'interact_kedokteran'
  | 'interact_biologi'
  | 'interact_farmasi'
  | 'interact_geografi'
  | 'interact_bahasa_inggris';

export type HeadAccessory = 'none' | 'headphones' | 'cap' | 'beanie' | 'cat_ears';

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
