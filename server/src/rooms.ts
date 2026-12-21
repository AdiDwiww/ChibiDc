import type {
  AvatarConfig,
  CatBehavior,
  CatId,
  CatState,
  CharacterState,
  Direction,
  HairStyle,
  HeadAccessory,
  OccupiedSlotsMap,
  OutfitStyle,
  PlayerState,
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
  { x: 28.0, y: 22.0 },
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
  private socketToRoom = new Map<string, string>();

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
