import { io, type Socket } from 'socket.io-client';
import type {
  AppRunMode,
  AvatarConfig,
  CharacterState,
  Direction,
  OccupiedSlotsMap,
  PlayerState,
  SlotId,
} from '../types';

export interface RoomStateEvent {
  selfId: string;
  roomId: string;
  players: PlayerState[];
  occupiedSlots: OccupiedSlotsMap;
}

export interface JoinErrorEvent {
  code: 'SLOT_TAKEN' | 'ROOM_FULL';
  message: string;
  occupiedSlots: OccupiedSlotsMap;
}

export interface SlotsUpdatedEvent {
  occupiedSlots: OccupiedSlotsMap;
}

export interface SlotRejectedEvent {
  slot: SlotId;
  ownerNickname: string;
  message: string;
  occupiedSlots: OccupiedSlotsMap;
}

export interface PlayerUpdatedEvent {
  playerId: string;
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  sleepBedId?: SlotId | null;
  teleported?: boolean;
}

export interface PlayerAvatarUpdatedEvent {
  playerId: string;
  avatar: AvatarConfig;
}

export interface PlayerSpeakingUpdatedEvent {
  playerId: string;
  isSpeaking: boolean;
}

export interface PlayerChatEvent {
  playerId: string;
  nickname: string;
  message: string;
  timestamp: number;
}

export interface PlayerEmoteEvent {
  playerId: string;
  emote: string;
  timestamp: number;
}

export interface PlayerInteractionEvent {
  playerId: string;
  stationId: SlotId;
  message: string;
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  durationMs: number;
  timestamp: number;
}

export async function fetchRoomSlots(
  roomId: string,
  runMode: AppRunMode = 'local'
): Promise<OccupiedSlotsMap> {
  const safeId = encodeURIComponent((roomId || 'room-1').trim() || 'room-1');
  const url = runMode === 'discord' ? `/.proxy/api/rooms/${safeId}/slots` : `/api/rooms/${safeId}/slots`;
  try {
    const res = await fetch(url);
    if (!res.ok) return {};
    const data = (await res.json()) as { occupiedSlots?: OccupiedSlotsMap };
    return data.occupiedSlots ?? {};
  } catch {
    return {};
  }
}

export function createHangoutSocket(runMode: AppRunMode): Socket {
  if (runMode === 'discord') {
    return io({
      path: '/.proxy/socket.io',
      transports: ['websocket'],
      reconnectionAttempts: 20,
      reconnectionDelay: 1500,
    });
  }

  return io({
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 15,
    reconnectionDelay: 1000,
  });
}
