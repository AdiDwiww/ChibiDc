import { io } from 'socket.io-client';
import type {
  AppRunMode,
  AvatarConfig,
  BandInstrumentId,
  CatState,
  CharacterState,
  CoLivingState,
  Direction,
  EconomyWorldState,
  FishCatchId,
  GameClockState,
  InventoryItem,
  ItemId,
  MinigameWorldState,
  NatureWorldState,
  NightMarketPlushieId,
  NightMarketToyId,
  OccupiedSlotsMap,
  PlayerState,
  RarePlushieId,
  RecipeId,
  RpsChoice,
  SleepVoteState,
  SlotId,
  SocialActionKind,
  SocialWorldState,
  SpecialZonesState,
  TableDishId,
  WeatherMode,
  WorldZoneId,
} from '../types';

export interface RoomStateEvent {
  selfId: string;
  roomId: string;
  players: PlayerState[];
  occupiedSlots: OccupiedSlotsMap;
  isOwnerAdmin?: boolean;
  joinNotice?: string;
  weather?: WeatherMode;
  cats?: CatState[];
  coLiving?: CoLivingState;
  social?: SocialWorldState;
  economy?: EconomyWorldState;
  nature?: NatureWorldState;
  special?: SpecialZonesState;
  minigames?: MinigameWorldState;
  inventory?: InventoryItem[];
  clock?: GameClockState;
  sleepVote?: SleepVoteState;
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
  seatId?: string | null;
  fishingBobber?: { gx: number; gy: number } | null;
  onScooter?: boolean;
  sparkleTrail?: boolean;
  teleported?: boolean;
}

export interface PlayerAvatarUpdatedEvent {
  playerId: string;
  avatar: AvatarConfig;
  level?: number;
  exp?: number;
  coins?: number;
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
  heldItemId?: SlotId;
  heldItem?: ItemId | null;
  message: string;
  x: number;
  y: number;
  direction: Direction;
  state: CharacterState;
  durationMs: number;
  timestamp: number;
}

export interface PlayerJumpedEvent {
  playerId: string;
  timestamp: number;
}

export interface PlayerSocialEvent {
  kind: SocialActionKind;
  fromPlayerId: string;
  toPlayerId: string;
  fromNickname: string;
  toNickname: string;
  itemId?: SlotId;
  timestamp: number;
}

export interface CatsUpdatedEvent {
  cats: CatState[];
}

export interface CatPettedEvent {
  catId: 'mochi' | 'oreo';
  playerId: string;
  nickname: string;
  x: number;
  y: number;
  timestamp: number;
}

export interface RoomWeatherUpdatedEvent {
  weather: WeatherMode;
  byNickname: string;
}

export interface PlayerStatsUpdatedEvent {
  playerId: string;
  hunger: number;
  hygiene: number;
}

export interface CoLivingUpdatedEvent {
  coLiving: CoLivingState;
  notice?: string;
}

export interface CoopFedEvent {
  playerId: string;
  nickname: string;
  timestamp: number;
}

export interface FishCaughtEvent {
  playerId: string;
  nickname: string;
  catchId: FishCatchId;
  label: string;
  icon: string;
  weightKg?: number;
  isBoot: boolean;
  brokeRecord?: boolean;
  timestamp: number;
}

export interface KitchenCookedEvent {
  playerId: string;
  nickname: string;
  recipeId: RecipeId;
  recipeName: string;
  icon: string;
  eatImmediately: boolean;
  hungerRestore: number;
  timestamp: number;
}

export interface PlayerAteEvent {
  playerId: string;
  nickname: string;
  recipeId: ItemId;
  recipeName: string;
  icon: string;
  cookedBy: string;
  hungerRestore: number;
  timestamp: number;
}

export interface InventoryUpdatedEvent {
  inventory: InventoryItem[];
  floatText?: string;
}

export interface InventoryFullEvent {
  message: string;
}

export interface PlayerHeldUpdatedEvent {
  playerId: string;
  heldItem: ItemId | null;
}

export interface PlayerExpGainedEvent {
  playerId: string;
  nickname: string;
  amount: number;
  level: number;
  exp: number;
  expNeeded: number;
  leveledUp: boolean;
}

export interface PlayerItemGiftedEvent {
  fromPlayerId: string;
  toPlayerId: string;
  fromNickname: string;
  toNickname: string;
  itemId: ItemId;
  itemName: string;
  icon: string;
  timestamp: number;
}

export interface PlayerFedFriendEvent {
  fromPlayerId: string;
  toPlayerId: string;
  fromNickname: string;
  toNickname: string;
  itemId: ItemId;
  itemName: string;
  icon: string;
  hungerRestore: number;
  isRawFish: boolean;
  timestamp: number;
}

export interface TableDishPlacedEvent {
  playerId: string;
  slotIndex: number;
  recipeId: TableDishId;
  timestamp: number;
}

export interface AdminKickedEvent {
  message: string;
}

export interface MorningSkipEvent {
  gameDay: number;
  gameMinutes: number;
  weather: WeatherMode;
  coLiving: CoLivingState;
  nature?: NatureWorldState;
  wokenPlayers: Array<{ playerId: string; x: number; y: number }>;
  clock: GameClockState;
}

export interface PlayerZoneChangedEvent {
  playerId: string;
  nickname: string;
  zoneId: WorldZoneId;
  fromZoneId?: WorldZoneId;
  x: number;
  y: number;
  direction: Direction;
}

export interface SocialUpdatedEvent {
  social: SocialWorldState;
  notice?: string;
}

export interface WhiteboardUpdatedEvent {
  whiteboardGrid: string;
  byNickname: string;
}

export interface RpsChallengedEvent {
  challengeId: string;
  fromPlayerId: string;
  fromNickname: string;
  expiresAt: number;
}

export interface RpsStartedEvent {
  matchId: string;
  opponentId: string;
  opponentNickname: string;
  endsAt: number;
}

export interface RpsResultEvent {
  matchId: string;
  playerAId: string;
  playerANickname: string;
  choiceA: RpsChoice;
  playerBId: string;
  playerBNickname: string;
  choiceB: RpsChoice;
  winnerId: string | null;
  winnerNickname: string | null;
  timestamp: number;
}

export interface EconomyUpdatedEvent {
  economy: EconomyWorldState;
  notice?: string;
}

export interface ClawStartedEvent {
  sessionId: string;
  coins: number;
}

export interface ClawResultEvent {
  success: boolean;
  prizeId?: RarePlushieId;
  prizeName?: string;
  icon?: string;
  coins: number;
}

export interface NatureUpdatedEvent {
  nature: NatureWorldState;
  notice?: string;
}

export interface SpecialUpdatedEvent {
  special: SpecialZonesState;
  notice?: string;
}

export interface RingTossStartedEvent {
  sessionId: string;
  coins: number;
}

export interface RingTossResultEvent {
  tier: 'jackpot' | 'prize' | 'exp' | 'miss';
  coinsWon: number;
  prizeId?: NightMarketPlushieId;
  prizeName?: string;
  icon?: string;
  coins: number;
}

export interface WorldSkyEffectEvent {
  zoneId: WorldZoneId;
  itemId: NightMarketToyId;
  gx: number;
  gy: number;
  playerId: string;
  nickname: string;
  timestamp: number;
}

export interface MinigamesUpdatedEvent {
  minigames: MinigameWorldState;
  notice?: string;
}

export interface GarticSecretWordEvent {
  roundId: string;
  word: string;
  category: string;
}

export interface MusicNotePlayedEvent {
  playerId: string;
  nickname: string;
  zoneId: WorldZoneId;
  instrument: BandInstrumentId;
  noteIndex: number;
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

export interface HangoutSocket {
  readonly id?: string;
  readonly connected: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on: (event: string, cb: (...args: any[]) => void) => unknown;
  emit: (event: string, payload?: unknown) => unknown;
  disconnect: () => unknown;
}

/**
 * Adapter WebSocket native ringan untuk Cloudflare Workers + Durable Objects (`/.proxy/ws` / `/ws`),
 * dengan antarmuka identik dengan Socket.io agar App.tsx dan Local Dev Mode tetap 100% kompatibel.
 */
class CloudflareWsSocket implements HangoutSocket {
  public id?: string;
  public connected = false;

  private runMode: AppRunMode;
  private ws: WebSocket | null = null;
  private closed = false;
  private lastJoinPayload: Record<string, unknown> | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private lastActivityAt = 0;
  private reconnectAttempt = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private listeners = new Map<string, Set<(...args: any[]) => void>>();

  constructor(runMode: AppRunMode) {
    this.runMode = runMode;
    // Trigger handler 'connect' segera agar App.tsx langsung mengirim payload 'room:join' (berisi roomId)
    queueMicrotask(() => {
      if (!this.closed) {
        this.connected = true;
        this.dispatch('connect');
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, cb: (...args: any[]) => void): this {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(cb);
    return this;
  }

  emit(event: string, payload?: unknown): this {
    if (this.closed) return this;

    if (event === 'room:join' && payload && typeof payload === 'object') {
      this.lastJoinPayload = { ...(payload as Record<string, unknown>) };
      const roomId =
        typeof this.lastJoinPayload.roomId === 'string' && this.lastJoinPayload.roomId.trim()
          ? this.lastJoinPayload.roomId.trim()
          : 'room-1';
      this.openSocket(roomId);
      return this;
    }

    if (event === 'player:avatar' && payload && typeof payload === 'object' && this.lastJoinPayload) {
      const av = (payload as { avatar?: unknown }).avatar;
      if (av && typeof av === 'object') {
        this.lastJoinPayload = { ...this.lastJoinPayload, avatar: av };
      }
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: event, payload }));
    }
    return this;
  }

  disconnect(): void {
    this.closed = true;
    this.connected = false;
    this.clearTimers();
    if (this.ws) {
      try {
        this.ws.close(1000, 'Client disconnect');
      } catch {
        // Abaikan
      }
      this.ws = null;
    }
    this.listeners.clear();
  }

  private clearTimers(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private openSocket(roomId: string): void {
    this.clearTimers();
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.close();
      } catch {
        // Abaikan
      }
      this.ws = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsPath = this.runMode === 'discord' ? '/.proxy/ws' : '/ws';
    const url = `${proto}//${window.location.host}${wsPath}?roomId=${encodeURIComponent(roomId)}`;

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.closed || this.ws !== ws) return;
      this.connected = true;
      this.reconnectAttempt = 0;
      this.lastActivityAt = Date.now();
      if (this.lastJoinPayload) {
        ws.send(JSON.stringify({ type: 'room:join', payload: this.lastJoinPayload }));
      }
      this.heartbeatTimer = window.setInterval(() => {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (Date.now() - this.lastActivityAt > 55_000) {
          // Koneksi half-open/macet tanpa balasan pong -> tutup bersih agar langsung reconnect
          try {
            ws.close(4000, 'Heartbeat timeout');
          } catch {
            // Abaikan
          }
          return;
        }
        ws.send(JSON.stringify({ type: 'ping' }));
      }, 20_000);
    };

    ws.onmessage = (ev) => {
      if (this.closed || typeof ev.data !== 'string') return;
      this.lastActivityAt = Date.now();
      try {
        const msg = JSON.parse(ev.data) as { type?: string; data?: unknown };
        if (!msg.type || msg.type === 'pong') return;
        if (msg.type === 'room:state' && msg.data && typeof msg.data === 'object') {
          const stateData = msg.data as { selfId?: string; players?: Array<{ id?: string; avatar?: unknown }> };
          if (stateData.selfId) {
            this.id = stateData.selfId;
            const me = stateData.players?.find((p) => p.id === stateData.selfId);
            if (me?.avatar && this.lastJoinPayload && !this.lastJoinPayload.discordUserId) {
              this.lastJoinPayload = { ...this.lastJoinPayload, avatar: me.avatar };
            }
          }
        }
        this.dispatch(msg.type, msg.data);
      } catch {
        // Abaikan payload non-JSON
      }
    };

    ws.onclose = (ev) => {
      if (this.closed || this.ws !== ws) return;
      this.connected = false;
      this.clearTimers();
      this.dispatch('disconnect');

      // Jangan auto-reconnect bila dikick Admin (4001) atau digantikan sesi perangkat/tab baru (4002)!
      if (ev.code === 4001 || ev.code === 4002) {
        this.closed = true;
        return;
      }

      if (this.lastJoinPayload && this.reconnectAttempt < 20) {
        this.reconnectAttempt++;
        const delay = Math.min(5000, 1000 * this.reconnectAttempt);
        this.reconnectTimer = window.setTimeout(() => {
          if (this.closed || !this.lastJoinPayload) return;
          const rid =
            typeof this.lastJoinPayload.roomId === 'string'
              ? this.lastJoinPayload.roomId
              : 'room-1';
          this.openSocket(rid);
        }, delay);
      }
    };

    ws.onerror = () => {
      // onclose akan otomatis menangani reconnect
    };
  }

  private dispatch(event: string, ...args: unknown[]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const cb of set) {
      cb(...args);
    }
  }
}

export function createHangoutSocket(runMode: AppRunMode): HangoutSocket {
  if (import.meta.env.VITE_REALTIME_MODE === 'cf_ws') {
    return new CloudflareWsSocket(runMode);
  }

  if (runMode === 'discord') {
    return io({
      path: '/.proxy/socket.io',
      transports: ['websocket'],
      reconnectionAttempts: 20,
      reconnectionDelay: 1500,
    }) as unknown as HangoutSocket;
  }

  return io({
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 15,
    reconnectionDelay: 1000,
  }) as unknown as HangoutSocket;
}
