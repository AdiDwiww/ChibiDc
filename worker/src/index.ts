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
type CharacterState =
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
  'interact_ilkom_1',
  'interact_ilkom_2',
  'interact_ilkom_3',
  'interact_kedokteran',
  'interact_biologi',
  'interact_farmasi',
  'interact_geografi',
  'interact_bahasa_inggris',
]);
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
  return roundCoord(Math.max(4.5, Math.min(35.5, x)));
}

function clampGridY(y: number): number {
  if (!Number.isFinite(y)) return 16;
  return roundCoord(Math.max(4.5, Math.min(35.5, y)));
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

  private async ensureRoomMeta(): Promise<{ weather: WeatherMode; cats: CatRuntime[] }> {
    if (this.weatherCache === null) {
      const savedW = await this.ctx.storage.get<WeatherMode>('weather');
      this.weatherCache = savedW === 'rain' ? 'rain' : 'clear';
    }
    if (this.catsCache === null) {
      const savedC = await this.ctx.storage.get<CatRuntime[]>('cats');
      this.catsCache = Array.isArray(savedC) && savedC.length === 2 ? savedC : createInitialCats();
    }
    return { weather: this.weatherCache, cats: this.catsCache };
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

    const { cats } = await this.ensureRoomMeta();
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

    await this.ctx.storage.put('cats', cats);
    this.broadcast('cats:updated', { cats: this.toPublicCats(cats) });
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
        isSpeaking: false,
        avatar: finalAvatar,
      };

      att.player = player;
      this.setAttachment(ws, att);

      const { weather, cats } = await this.ensureRoomMeta();
      const players = this.getActivePlayers();
      const occupiedSlots = this.getOccupiedSlots();

      this.sendTo(ws, 'room:state', {
        selfId: player.id,
        roomId,
        players,
        occupiedSlots,
        weather,
        cats: this.toPublicCats(cats),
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
