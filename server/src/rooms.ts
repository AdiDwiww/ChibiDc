import type {
  AvatarConfig,
  CharacterState,
  Direction,
  HairStyle,
  HeadAccessory,
  OccupiedSlotsMap,
  OutfitStyle,
  PlayerState,
  SlotId,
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
  'interact_ilkom_1',
  'interact_ilkom_2',
  'interact_ilkom_3',
  'interact_kedokteran',
  'interact_biologi',
  'interact_farmasi',
  'interact_geografi',
  'interact_bahasa_inggris',
]);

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

export class RoomManager {
  private rooms = new Map<string, Map<string, PlayerState>>();
  private roomSlots = new Map<string, Map<SlotId, string>>();
  private socketToRoom = new Map<string, string>();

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
      player.x = roundCoord(Math.max(3.6, Math.min(36.4, x)));
    }
    if (Number.isFinite(y)) {
      player.y = roundCoord(Math.max(3.6, Math.min(35.4, y)));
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
