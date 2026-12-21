import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AvatarCustomizer } from './components/AvatarCustomizer';
import { CookingModal, FridgeModal, SeedPickerModal } from './components/CoLivingModals';
import { HangoutCanvas, type QuickModeCommand } from './components/HangoutCanvas';
import { LocalLoginScreen } from './components/LocalLoginScreen';
import { QuickModeBar } from './components/QuickModeBar';
import { TopBar } from './components/TopBar';
import { MAJOR_GIFT_ITEMS, pickRandomStationMessage, ROOM_STATIONS } from './config/roomLayout';
import { getDayNightAtmosphere } from './engine/dayNight';
import { soundManager } from './engine/soundManager';
import {
  initDiscordActivity,
  isRunningInsideDiscord,
  type DiscordSession,
} from './services/discord';
import {
  createHangoutSocket,
  type CatPettedEvent,
  type CatsUpdatedEvent,
  type CoLivingUpdatedEvent,
  type CoopFedEvent,
  type FishCaughtEvent,
  type HangoutSocket,
  type JoinErrorEvent,
  type KitchenCookedEvent,
  type PlayerAteEvent,
  type PlayerAvatarUpdatedEvent,
  type PlayerChatEvent,
  type PlayerEmoteEvent,
  type PlayerInteractionEvent,
  type PlayerJumpedEvent,
  type PlayerSocialEvent,
  type PlayerSpeakingUpdatedEvent,
  type PlayerStatsUpdatedEvent,
  type PlayerUpdatedEvent,
  type RoomStateEvent,
  type RoomWeatherUpdatedEvent,
  type SlotRejectedEvent,
  type SlotsUpdatedEvent,
} from './services/socket';
import {
  detectTouchEnvironment,
  loadAudioSettings,
  loadLocalProfile,
  loadSavedAvatar,
  loadTouchControlsMode,
  saveAudioSettings,
  saveAvatar,
  saveLocalProfile,
  saveTouchControlsMode,
} from './services/storage';
import type {
  ActiveInteraction,
  AppRunMode,
  AudioSettings,
  AvatarConfig,
  CameraZoomMode,
  CatId,
  CatState,
  CharacterState,
  ChatBubble,
  CoLivingState,
  CropId,
  Direction,
  FloatingEmote,
  GiftedStatus,
  OccupiedSlotsMap,
  PlayerState,
  QuickMode,
  RecipeId,
  SlotId,
  SocialActionKind,
  TimeOverrideMode,
  TouchControlsMode,
  WeatherMode,
} from './types';

interface ActiveSession {
  runMode: AppRunMode;
  roomId: string;
  nickname: string;
  discordUserId?: string;
}

const CHAT_BUBBLE_DURATION_MS = 4000;
const EMOTE_DURATION_MS = 2200;

export default function App() {
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadSavedAvatar());
  const [localProfile, setLocalProfile] = useState(() => loadLocalProfile());
  const [bootingDiscord, setBootingDiscord] = useState<boolean>(() => isRunningInsideDiscord());
  const [discordError, setDiscordError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [session, setSession] = useState<ActiveSession | null>(null);

  const [connected, setConnected] = useState(false);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [occupiedSlots, setOccupiedSlots] = useState<OccupiedSlotsMap>({});
  const [currentState, setCurrentState] = useState<CharacterState>('idle');
  const [zoomMode, setZoomMode] = useState<CameraZoomMode>('normal');
  const [touchControlsMode, setTouchControlsMode] = useState<TouchControlsMode>(() =>
    loadTouchControlsMode()
  );
  const [autoTouchDetected, setAutoTouchDetected] = useState<boolean>(() =>
    detectTouchEnvironment()
  );
  const [showSettings, setShowSettings] = useState(false);
  const [teleportNonce, setTeleportNonce] = useState(0);
  const [isMicSimulated, setIsMicSimulated] = useState(false);
  const [selfSpeaking, setSelfSpeaking] = useState(false);

  const touchMode =
    touchControlsMode === 'auto' ? autoTouchDetected : touchControlsMode === 'on';

  // Siklus Siang & Malam Real-Time (diperbarui berkala mengikuti jam perangkat lokal)
  const [clockNow, setClockNow] = useState<Date>(() => new Date());
  const [timeOverride, setTimeOverride] = useState<TimeOverrideMode>('auto');
  const atmosphere = useMemo(
    () => getDayNightAtmosphere(clockNow, timeOverride),
    [clockNow, timeOverride]
  );

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [weather, setWeather] = useState<WeatherMode>('clear');
  const [cats, setCats] = useState<CatState[]>([]);
  const [coLiving, setCoLiving] = useState<CoLivingState | null>(null);
  const [selfHunger, setSelfHunger] = useState<number>(85);
  const [selfHygiene, setSelfHygiene] = useState<number>(85);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const [activeCoLivingModal, setActiveCoLivingModal] = useState<
    { kind: 'fridge' } | { kind: 'stove' } | { kind: 'seed'; plotId: number } | null
  >(null);
  const [cookingAnimTrigger, setCookingAnimTrigger] = useState<{
    nonce: number;
    active: boolean;
  } | null>(null);
  const [giftedStatuses, setGiftedStatuses] = useState<Map<string, GiftedStatus>>(() => new Map());
  const [lastJumpEvent, setLastJumpEvent] = useState<{ nonce: number; playerId: string } | null>(
    null
  );
  const [lastSocialEvent, setLastSocialEvent] = useState<
    (PlayerSocialEvent & { nonce: number }) | null
  >(null);
  const [lastCatPetEvent, setLastCatPetEvent] = useState<
    (CatPettedEvent & { nonce: number }) | null
  >(null);
  const [lastCoopFedEvent, setLastCoopFedEvent] = useState<
    (CoopFedEvent & { nonce: number }) | null
  >(null);
  const [lastFishCaughtEvent, setLastFishCaughtEvent] = useState<
    (FishCaughtEvent & { nonce: number }) | null
  >(null);

  const [chatBubbles, setChatBubbles] = useState<Map<string, ChatBubble>>(() => new Map());
  const [emotes, setEmotes] = useState<FloatingEmote[]>([]);
  const [activeInteractions, setActiveInteractions] = useState<ActiveInteraction[]>([]);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [quickModeCommand, setQuickModeCommand] = useState<QuickModeCommand | null>(null);

  const socketRef = useRef<HangoutSocket | null>(null);
  const discordSessionRef = useRef<DiscordSession | null>(null);
  const avatarRef = useRef<AvatarConfig>(avatar);
  const selfHungerRef = useRef<number>(selfHunger);
  const selfHygieneRef = useRef<number>(selfHygiene);
  const lastRumbleAtRef = useRef<number>(0);
  const noticeTimerRef = useRef<number | null>(null);
  avatarRef.current = avatar;
  selfHungerRef.current = selfHunger;
  selfHygieneRef.current = selfHygiene;

  const showRoomNotice = useCallback((text: string) => {
    setRoomNotice(text);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setRoomNotice(null);
    }, 3600);
  }, []);

  const syncMyStats = useCallback((nextHunger: number, nextHygiene: number) => {
    const h = Math.max(0, Math.min(100, Math.round(nextHunger)));
    const hy = Math.max(0, Math.min(100, Math.round(nextHygiene)));
    selfHungerRef.current = h;
    selfHygieneRef.current = hy;
    setSelfHunger(h);
    setSelfHygiene(hy);
    const myId = socketRef.current?.id;
    if (myId) {
      setPlayers((prev) =>
        prev.map((p) => (p.id === myId ? { ...p, hunger: h, hygiene: hy } : p))
      );
    }
    if (socketRef.current?.connected) {
      socketRef.current.emit('player:stats', { hunger: h, hygiene: hy });
    }
  }, []);

  const adjustHygiene = useCallback(
    (delta: number) => {
      syncMyStats(selfHungerRef.current, selfHygieneRef.current + delta);
    },
    [syncMyStats]
  );

  const pushPlayerBubble = useCallback(
    (playerId: string, message: string, durationMs = 3600, accentColor?: string) => {
      setChatBubbles((prev) => {
        const next = new Map(prev);
        next.set(playerId, {
          playerId,
          message,
          expiresAt: performance.now() + durationMs,
          variant: accentColor ? 'interaction' : 'chat',
          accentColor,
        });
        return next;
      });
    },
    []
  );

  // Sinkronkan pengaturan audio (Mute, volume BGM & SFX, BGM ON/OFF) ke Web Audio SoundManager
  useEffect(() => {
    soundManager.setSettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  // Deteksi dinamis perangkat sentuh / ukuran layar mobile (termasuk rotasi)
  useEffect(() => {
    const syncTouch = () => setAutoTouchDetected(detectTouchEnvironment());
    const mq = window.matchMedia('(pointer: coarse)');
    window.addEventListener('resize', syncTouch);
    window.addEventListener('orientationchange', syncTouch);
    mq.addEventListener?.('change', syncTouch);
    return () => {
      window.removeEventListener('resize', syncTouch);
      window.removeEventListener('orientationchange', syncTouch);
      mq.removeEventListener?.('change', syncTouch);
    };
  }, []);

  // Perbarui jam lokal real-time setiap 15 detik agar perpindahan menit/fase tepat waktu
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockNow(new Date());
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Boot otomatis untuk Discord Activities
  useEffect(() => {
    if (!isRunningInsideDiscord()) return;

    let cancelled = false;
    setBootingDiscord(true);

    initDiscordActivity()
      .then((dc) => {
        if (cancelled) return;
        discordSessionRef.current = dc;
        setSession({
          runMode: 'discord',
          roomId: dc.roomId,
          nickname: dc.nickname,
          discordUserId: dc.userId,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Gagal menghubungkan Discord SDK.';
        setDiscordError(msg);
      })
      .finally(() => {
        if (!cancelled) setBootingDiscord(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Shortcut keyboard "Z" untuk toggle kamera Normal / Close-Up
  useEffect(() => {
    if (!session) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
      }
      if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setZoomMode((prev) => (prev === 'normal' ? 'closeup' : 'normal'));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session]);

  // Koneksi Socket.io real-time + sinkronisasi slot eksklusif & tidur
  useEffect(() => {
    if (!session) return;

    const socket = createHangoutSocket(session.runMode);
    socketRef.current = socket;

    const joinRoom = () => {
      socket.emit('room:join', {
        roomId: session.roomId,
        nickname: session.nickname,
        discordUserId: session.discordUserId,
        avatar: avatarRef.current,
        // Di Discord Activities, auto-pilih slot kosong jika slot tersimpan kebetulan terpakai
        autoPickIfTaken: session.runMode === 'discord',
      });
    };

    socket.on('connect', () => {
      setConnected(true);
      joinRoom();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('room:join_error', (err: JoinErrorEvent) => {
      setOccupiedSlots(err.occupiedSlots || {});
      setJoinError(err.message);
      setSession(null);
    });

    socket.on('room:state', (data: RoomStateEvent) => {
      setConnected(true);
      setJoinError(null);
      setSlotError(null);
      setSelfId(data.selfId);
      setPlayers(data.players);
      setOccupiedSlots(data.occupiedSlots || {});
      if (data.weather) setWeather(data.weather);
      if (Array.isArray(data.cats)) setCats(data.cats);
      if (data.coLiving) setCoLiving(data.coLiving);
      const me = data.players.find((p) => p.id === data.selfId);
      if (me) {
        setAvatar(me.avatar);
        saveAvatar(me.avatar);
        setCurrentState(me.state);
        setSelfSpeaking(me.isSpeaking);
        setSelfHunger(me.hunger ?? 85);
        setSelfHygiene(me.hygiene ?? 85);
      }
    });

    socket.on('room:slots_updated', (data: SlotsUpdatedEvent) => {
      setOccupiedSlots(data.occupiedSlots || {});
    });

    socket.on('slot:rejected', (data: SlotRejectedEvent) => {
      setOccupiedSlots(data.occupiedSlots || {});
      setSlotError(data.message);
      // Kembalikan avatar lokal sesuai data server
      setPlayers((prev) => {
        const me = prev.find((p) => p.id === socket.id);
        if (me) setAvatar(me.avatar);
        return prev;
      });
    });

    socket.on('player:joined', ({ player }: { player: PlayerState }) => {
      soundManager.playPlayerJoin();
      setPlayers((prev) => {
        if (prev.some((p) => p.id === player.id)) {
          return prev.map((p) => (p.id === player.id ? player : p));
        }
        return [...prev, player];
      });
    });

    socket.on('player:updated', (data: PlayerUpdatedEvent) => {
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === data.playerId
            ? {
                ...p,
                x: data.x,
                y: data.y,
                direction: data.direction,
                state: data.state,
                sleepBedId: data.sleepBedId ?? null,
              }
            : p
        )
      );
      if (data.teleported && data.playerId === socket.id) {
        setTeleportNonce((n) => n + 1);
      }
      if (!data.state.startsWith('interact_')) {
        setActiveInteractions((prev) => prev.filter((a) => a.playerId !== data.playerId));
      }
    });

    socket.on('player:avatar_updated', (data: PlayerAvatarUpdatedEvent) => {
      setPlayers((prev) =>
        prev.map((p) => (p.id === data.playerId ? { ...p, avatar: data.avatar } : p))
      );
      if (data.playerId === socket.id) {
        setSlotError(null);
        setAvatar(data.avatar);
        saveAvatar(data.avatar);
      }
    });

    socket.on('player:speaking_updated', (data: PlayerSpeakingUpdatedEvent) => {
      setPlayers((prev) =>
        prev.map((p) => (p.id === data.playerId ? { ...p, isSpeaking: data.isSpeaking } : p))
      );
    });

    socket.on('player:chat_message', (data: PlayerChatEvent) => {
      soundManager.playUiPop();
      const expiresAt = performance.now() + CHAT_BUBBLE_DURATION_MS;
      setChatBubbles((prev) => {
        const next = new Map(prev);
        next.set(data.playerId, {
          playerId: data.playerId,
          message: data.message,
          expiresAt,
          variant: 'chat',
        });
        return next;
      });
    });

    socket.on('player:emote_triggered', (data: PlayerEmoteEvent) => {
      const id = `${data.playerId}-${data.timestamp}-${Math.random().toString(36).slice(2, 6)}`;
      const entry: FloatingEmote = {
        id,
        playerId: data.playerId,
        emote: data.emote,
        createdAt: performance.now(),
        durationMs: EMOTE_DURATION_MS,
        offsetX: Math.round((Math.random() - 0.5) * 10),
      };
      setEmotes((prev) => [...prev, entry]);
    });

    socket.on('player:interaction_triggered', (data: PlayerInteractionEvent) => {
      const now = performance.now();
      const duration = data.durationMs || 4600;
      const station = ROOM_STATIONS[data.stationId];
      soundManager.playStationInteract(data.stationId);

      setPlayers((prev) =>
        prev.map((p) =>
          p.id === data.playerId
            ? {
                ...p,
                x: data.x,
                y: data.y,
                direction: data.direction,
                state: data.state,
                sleepBedId: null,
                heldItemId: data.heldItemId ?? data.stationId,
              }
            : p
        )
      );

      setChatBubbles((prev) => {
        const next = new Map(prev);
        next.set(data.playerId, {
          playerId: data.playerId,
          message: data.message,
          expiresAt: now + duration,
          variant: 'interaction',
          accentColor: station?.accentColor,
        });
        return next;
      });

      setActiveInteractions((prev) => {
        const withoutOld = prev.filter((a) => a.playerId !== data.playerId);
        return [
          ...withoutOld,
          {
            playerId: data.playerId,
            stationId: data.stationId,
            startedAt: now,
            expiresAt: now + duration,
          },
        ];
      });
    });

    socket.on('player:jumped', (data: PlayerJumpedEvent) => {
      setLastJumpEvent({ nonce: Date.now() + Math.random(), playerId: data.playerId });
    });

    socket.on('player:social_triggered', (data: PlayerSocialEvent) => {
      setLastSocialEvent({ ...data, nonce: Date.now() + Math.random() });

      // Terkena lempar bantal sedikit mengurangi kebersihan (-5)
      if (data.kind === 'pillow' && data.toPlayerId === socket.id) {
        adjustHygiene(-5);
      }

      if (data.kind === 'gift' && data.itemId) {
        const item = MAJOR_GIFT_ITEMS[data.itemId];
        setPlayers((prev) =>
          prev.map((p) => (p.id === data.fromPlayerId ? { ...p, heldItemId: null } : p))
        );
        if (item) {
          setGiftedStatuses((prev) => {
            const next = new Map(prev);
            next.set(data.toPlayerId, {
              playerId: data.toPlayerId,
              itemId: item.id,
              icon: item.icon,
              label: item.label,
              statusText: item.statusText,
              color: item.color,
              fromNickname: data.fromNickname,
              expiresAt: performance.now() + 10000,
            });
            return next;
          });
        }
      }
    });

    socket.on('cats:updated', (data: CatsUpdatedEvent) => {
      if (Array.isArray(data.cats)) {
        setCats(data.cats);
      }
    });

    socket.on('cat:petted', (data: CatPettedEvent) => {
      setLastCatPetEvent({ ...data, nonce: Date.now() + Math.random() });
    });

    socket.on('room:weather_updated', (data: RoomWeatherUpdatedEvent) => {
      setWeather(data.weather);
      soundManager.playRadioClick();
    });

    socket.on('player:stats_updated', (data: PlayerStatsUpdatedEvent) => {
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === data.playerId ? { ...p, hunger: data.hunger, hygiene: data.hygiene } : p
        )
      );
      if (data.playerId === socket.id) {
        selfHungerRef.current = data.hunger;
        selfHygieneRef.current = data.hygiene;
        setSelfHunger(data.hunger);
        setSelfHygiene(data.hygiene);
      }
    });

    socket.on('coliving:updated', (data: CoLivingUpdatedEvent) => {
      if (data.coLiving) setCoLiving(data.coLiving);
      if (data.notice) showRoomNotice(data.notice);
    });

    socket.on('coop:fed', (data: CoopFedEvent) => {
      setLastCoopFedEvent({ ...data, nonce: Date.now() + Math.random() });
      soundManager.playChickenCluck();
    });

    socket.on('fish:caught', (data: FishCaughtEvent) => {
      setLastFishCaughtEvent({ ...data, nonce: Date.now() + Math.random() });
      if (data.isBoot) {
        soundManager.playFishBoot();
        pushPlayerBubble(data.playerId, '👢 Dapat Sepatu Bot Tua 😂', 4200, '#fb923c');
      } else {
        soundManager.playFishCatch();
        pushPlayerBubble(data.playerId, `${data.icon} Dapat ${data.label}!`, 4000, '#2dd4bf');
      }
    });

    socket.on('kitchen:cooked', (data: KitchenCookedEvent) => {
      if (data.eatImmediately) {
        soundManager.playEatMunch();
        pushPlayerBubble(data.playerId, `${data.icon} Nyam! ${data.recipeName}`, 3800, '#fbbf24');
      } else {
        pushPlayerBubble(
          data.playerId,
          `${data.icon} ${data.recipeName} → Kulkas!`,
          3800,
          '#86efac'
        );
      }
    });

    socket.on('player:ate', (data: PlayerAteEvent) => {
      soundManager.playEatMunch();
      pushPlayerBubble(
        data.playerId,
        `${data.icon} Enak! Makasih ${data.cookedBy}`,
        3800,
        '#fbbf24'
      );
    });

    socket.on('player:left', ({ playerId }: { playerId: string }) => {
      setPlayers((prev) => prev.filter((p) => p.id !== playerId));
      setActiveInteractions((prev) => prev.filter((a) => a.playerId !== playerId));
      setChatBubbles((prev) => {
        if (!prev.has(playerId)) return prev;
        const next = new Map(prev);
        next.delete(playerId);
        return next;
      });
    });

    // Subscribe SPEAKING_START & SPEAKING_STOP saat berada di Discord Activities
    let unsubSpeaking: (() => void) | null = null;
    if (session.runMode === 'discord' && discordSessionRef.current) {
      const dc = discordSessionRef.current;
      void dc
        .subscribeSpeaking((discordUserId, isSpeaking) => {
          if (discordUserId === dc.userId) {
            setSelfSpeaking(isSpeaking);
            socket.emit('player:speaking', { isSpeaking });
          }
          setPlayers((prev) =>
            prev.map((p) => (p.discordUserId === discordUserId ? { ...p, isSpeaking } : p))
          );
        })
        .then((unsub) => {
          unsubSpeaking = unsub;
        });
    }

    return () => {
      if (unsubSpeaking) unsubSpeaking();
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
      setPlayers([]);
      setSelfId(null);
      setActiveInteractions([]);
      setIsMicSimulated(false);
      setSelfSpeaking(false);
    };
  }, [session]);

  // Penurunan halus status Lapar (~1 pt / 26 dtk) & Bersih (~1 pt / 55 dtk) + tanda lapar lucu (<25%)
  useEffect(() => {
    if (!session || !connected) return;
    const hungerTimer = window.setInterval(() => {
      if (selfHungerRef.current > 0) {
        syncMyStats(selfHungerRef.current - 1, selfHygieneRef.current);
      }
    }, 26_000);

    const hygieneTimer = window.setInterval(() => {
      if (selfHygieneRef.current > 0) {
        syncMyStats(selfHungerRef.current, selfHygieneRef.current - 1);
      }
    }, 55_000);

    const lowHungerCue = window.setInterval(() => {
      const myId = socketRef.current?.id;
      if (!myId || selfHungerRef.current >= 25) return;
      pushPlayerBubble(myId, '🍜? Lapar nih...', 3000, '#fbbf24');
      const now = Date.now();
      if (now - lastRumbleAtRef.current >= 45_000) {
        lastRumbleAtRef.current = now;
        soundManager.playStomachRumble();
      }
    }, 18_000);

    return () => {
      window.clearInterval(hungerTimer);
      window.clearInterval(hygieneTimer);
      window.clearInterval(lowHungerCue);
    };
  }, [session, connected, syncMyStats, pushPlayerBubble]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = performance.now();
      setChatBubbles((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const [key, bubble] of next.entries()) {
          if (bubble.expiresAt <= now) {
            next.delete(key);
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      setEmotes((prev) => {
        const alive = prev.filter((e) => now - e.createdAt < e.durationMs);
        return alive.length === prev.length ? prev : alive;
      });

      setActiveInteractions((prev) => {
        const alive = prev.filter((a) => a.expiresAt > now);
        return alive.length === prev.length ? prev : alive;
      });

      setGiftedStatuses((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const [key, st] of next.entries()) {
          if (st.expiresAt <= now) {
            next.delete(key);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 400);

    return () => window.clearInterval(timer);
  }, []);

  const handleLocalJoin = (nickname: string, roomId: string) => {
    setJoinError(null);
    saveLocalProfile({ nickname, roomId });
    setLocalProfile({ nickname, roomId });
    setSession({
      runMode: 'local',
      roomId,
      nickname,
    });
  };

  const handleAvatarChange = useCallback(
    (next: AvatarConfig) => {
      setSlotError(null);
      setAvatar(next);
      saveAvatar(next);
      if (socketRef.current?.connected) {
        socketRef.current.emit('player:avatar', { avatar: next });
      }
      if (selfId) {
        setPlayers((prev) => prev.map((p) => (p.id === selfId ? { ...p, avatar: next } : p)));
      }
    },
    [selfId]
  );

  const handleLocalMove = useCallback(
    (
      gx: number,
      gy: number,
      direction: Direction,
      state: CharacterState,
      sleepBedId?: SlotId | null
    ) => {
      const myId = socketRef.current?.id;
      if (socketRef.current?.connected) {
        socketRef.current.emit('player:move', { x: gx, y: gy, direction, state, sleepBedId });
      }
      if (myId) {
        setPlayers((prev) =>
          prev.map((p) =>
            p.id === myId ? { ...p, x: gx, y: gy, direction, state, sleepBedId } : p
          )
        );
        if (!state.startsWith('interact_')) {
          setActiveInteractions((prev) => prev.filter((a) => a.playerId !== myId));
        }
      }
    },
    []
  );

  const handleLocalStateChange = useCallback((state: CharacterState) => {
    setCurrentState(state);
    setPlayers((prev) =>
      prev.map((p) => (p.id === socketRef.current?.id ? { ...p, state } : p))
    );
  }, []);

  const handleTriggerInteract = useCallback(
    (stationId: SlotId, gx: number, gy: number, direction: Direction) => {
      if (!socketRef.current?.connected) return;
      const message = pickRandomStationMessage(stationId);
      socketRef.current.emit('player:interact', {
        stationId,
        message,
        x: gx,
        y: gy,
        direction,
      });
    },
    []
  );

  const handleToggleZoom = () => {
    setZoomMode((prev) => (prev === 'normal' ? 'closeup' : 'normal'));
  };

  const handleChangeTouchControlsMode = (mode: TouchControlsMode) => {
    setTouchControlsMode(mode);
    saveTouchControlsMode(mode);
  };

  const handleChangeAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setAudioSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleLocalJump = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('player:jump', {});
    }
  }, []);

  const handleTriggerSocial = useCallback((kind: SocialActionKind, targetPlayerId: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('player:social', { kind, targetPlayerId });
  }, []);

  const handlePetCat = useCallback((catId: CatId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('cat:pet', { catId });
  }, []);

  const handleToggleWeather = useCallback(() => {
    const next: WeatherMode = weather === 'rain' ? 'clear' : 'rain';
    setWeather(next);
    soundManager.playRadioClick();
    if (socketRef.current?.connected) {
      socketRef.current.emit('room:weather', { weather: next });
    }
  }, [weather]);

  const handleToggleBgm = useCallback(() => {
    soundManager.playRadioClick();
    setAudioSettings((prev) => ({
      ...prev,
      bgmEnabled: !prev.bgmEnabled,
      muted: false,
    }));
  }, []);

  const handleToggleSimMic = () => {
    setIsMicSimulated((prev) => {
      const next = !prev;
      setSelfSpeaking(next);
      if (socketRef.current?.connected) {
        socketRef.current.emit('player:speaking', { isSpeaking: next });
      }
      if (selfId) {
        setPlayers((list) =>
          list.map((p) => (p.id === selfId ? { ...p, isSpeaking: next } : p))
        );
      }
      return next;
    });
  };

  const handleSelectQuickMode = (mode: QuickMode) => {
    setQuickModeCommand({ id: Date.now(), mode });
  };

  const handleSendEmote = (emote: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('player:emote', { emote });
  };

  const handleSendChat = (message: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('player:chat', { message });
  };

  // --- Handlers Co-Living & Mini-Farming ---
  const handleOpenFridge = useCallback(() => {
    soundManager.playFridgeOpen();
    setActiveCoLivingModal({ kind: 'fridge' });
  }, []);

  const handleOpenStove = useCallback(() => {
    soundManager.playUiPop();
    setActiveCoLivingModal({ kind: 'stove' });
  }, []);

  const handleOpenSeedPicker = useCallback((plotId: number) => {
    soundManager.playUiPop();
    setActiveCoLivingModal({ kind: 'seed', plotId });
  }, []);

  const handlePlantPlot = useCallback(
    (plotId: number, crop: CropId) => {
      if (!socketRef.current?.connected) return;
      soundManager.playGardenPlant();
      socketRef.current.emit('garden:plant', { plotId, crop });
      adjustHygiene(-8);
    },
    [adjustHygiene]
  );

  const handleWaterPlot = useCallback(
    (plotId: number) => {
      if (!socketRef.current?.connected) return;
      soundManager.playGardenWater();
      socketRef.current.emit('garden:water', { plotId });
      adjustHygiene(-4);
    },
    [adjustHygiene]
  );

  const handleHarvestPlot = useCallback(
    (plotId: number) => {
      if (!socketRef.current?.connected) return;
      soundManager.playGardenHarvest();
      socketRef.current.emit('garden:harvest', { plotId });
      adjustHygiene(-8);
    },
    [adjustHygiene]
  );

  const handleFeedCoop = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('coop:feed', {});
    adjustHygiene(-6);
  }, [adjustHygiene]);

  const handleCollectEggs = useCallback(() => {
    if (!socketRef.current?.connected) return;
    soundManager.playEggPop();
    socketRef.current.emit('coop:collect', {});
    adjustHygiene(-3);
  }, [adjustHygiene]);

  const handleFinishFishing = useCallback(() => {
    if (!socketRef.current?.connected) return;
    soundManager.playFishReel();
    socketRef.current.emit('fish:reel', {});
    adjustHygiene(-4);
  }, [adjustHygiene]);

  const handleFinishCook = useCallback(
    (recipeId: RecipeId, eatImmediately: boolean) => {
      setCookingAnimTrigger({ nonce: Date.now(), active: false });
      if (!socketRef.current?.connected) return;
      socketRef.current.emit('kitchen:cook', { recipeId, eatImmediately });
      adjustHygiene(-3);
    },
    [adjustHygiene]
  );

  const handleEatFridgeDish = useCallback((dishUid: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('fridge:eat', { dishUid });
  }, []);

  const handleShowerComplete = useCallback(() => {
    syncMyStats(selfHungerRef.current, 100);
    soundManager.playCleanSparkle();
    const myId = socketRef.current?.id;
    if (myId) {
      pushPlayerBubble(myId, '✨ Segar banget! Bersih 100%', 3500, '#7dd3fc');
    }
  }, [syncMyStats, pushPlayerBubble]);

  if (bootingDiscord) {
    return (
      <div className="login-backdrop">
        <div className="pixel-card login-card loading-card">
          <div className="login-badge">DISCORD ACTIVITIES</div>
          <h1 className="pixel-title">APARTEMEN 8 PENGHUNI</h1>
          <p className="login-subtitle">Menghubungkan ke Discord Voice Channel...</p>
          <div className="loading-bar">
            <div className="loading-bar-fill" />
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <LocalLoginScreen
          initialNickname={localProfile.nickname}
          initialRoomId={localProfile.roomId}
          avatar={avatar}
          discordError={discordError}
          joinError={joinError}
          onChangeAvatar={handleAvatarChange}
          onJoin={handleLocalJoin}
          onOpenCustomizer={(slots) => {
            setOccupiedSlots(slots);
            setShowCustomizer(true);
          }}
        />
        {showCustomizer && (
          <AvatarCustomizer
            avatar={avatar}
            occupiedSlots={occupiedSlots}
            selfId={null}
            slotError={slotError}
            onChange={handleAvatarChange}
            onClose={() => setShowCustomizer(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className={`app-shell ${touchMode ? 'touch-mode' : ''}`}>
      <TopBar
        runMode={session.runMode}
        roomId={session.roomId}
        connected={connected}
        players={players}
        selfId={selfId}
        selfHunger={selfHunger}
        selfHygiene={selfHygiene}
        zoomMode={zoomMode}
        touchMode={touchMode}
        touchControlsMode={touchControlsMode}
        showSettings={showSettings}
        atmosphere={atmosphere}
        timeOverride={timeOverride}
        weather={weather}
        audioSettings={audioSettings}
        isMicSimulated={isMicSimulated}
        selfSpeaking={selfSpeaking}
        onChangeTimeOverride={setTimeOverride}
        onChangeTouchControlsMode={handleChangeTouchControlsMode}
        onChangeAudioSettings={handleChangeAudioSettings}
        onToggleWeather={handleToggleWeather}
        onToggleSettings={() => setShowSettings((prev) => !prev)}
        onCloseSettings={() => setShowSettings(false)}
        onToggleZoom={handleToggleZoom}
        onToggleSimMic={handleToggleSimMic}
        onToggleCustomizer={() => {
          setShowSettings(false);
          setSlotError(null);
          setShowCustomizer(true);
        }}
        onLeaveRoom={session.runMode === 'local' ? () => setSession(null) : undefined}
      />

      <HangoutCanvas
        players={players}
        cats={cats}
        coLiving={coLiving}
        selfId={selfId}
        chatBubbles={chatBubbles}
        giftedStatuses={giftedStatuses}
        emotes={emotes}
        activeInteractions={activeInteractions}
        atmosphere={atmosphere}
        weather={weather}
        bgmPlaying={audioSettings.bgmEnabled && !audioSettings.muted}
        zoomMode={zoomMode}
        touchMode={touchMode}
        teleportNonce={teleportNonce}
        quickModeCommand={quickModeCommand}
        cookingAnimTrigger={cookingAnimTrigger}
        lastJumpEvent={lastJumpEvent}
        lastSocialEvent={lastSocialEvent}
        lastCatPetEvent={lastCatPetEvent}
        lastCoopFedEvent={lastCoopFedEvent}
        lastFishCaughtEvent={lastFishCaughtEvent}
        roomNotice={roomNotice}
        onLocalMove={handleLocalMove}
        onLocalStateChange={handleLocalStateChange}
        onLocalJump={handleLocalJump}
        onTriggerInteract={handleTriggerInteract}
        onTriggerSocial={handleTriggerSocial}
        onPetCat={handlePetCat}
        onToggleWeather={handleToggleWeather}
        onToggleBgm={handleToggleBgm}
        onSendEmote={handleSendEmote}
        onOpenFridge={handleOpenFridge}
        onOpenStove={handleOpenStove}
        onOpenSeedPicker={handleOpenSeedPicker}
        onWaterPlot={handleWaterPlot}
        onHarvestPlot={handleHarvestPlot}
        onFeedCoop={handleFeedCoop}
        onCollectEggs={handleCollectEggs}
        onFinishFishing={handleFinishFishing}
        onShowerComplete={handleShowerComplete}
      />

      {activeCoLivingModal?.kind === 'fridge' && coLiving && (
        <FridgeModal
          fridge={coLiving.fridge}
          selfHunger={selfHunger}
          onEatDish={handleEatFridgeDish}
          onClose={() => setActiveCoLivingModal(null)}
        />
      )}

      {activeCoLivingModal?.kind === 'stove' && coLiving && (
        <CookingModal
          fridge={coLiving.fridge}
          onStartCookingAnim={() => setCookingAnimTrigger({ nonce: Date.now(), active: true })}
          onCancelCookingAnim={() => setCookingAnimTrigger({ nonce: Date.now(), active: false })}
          onFinishCook={handleFinishCook}
          onClose={() => setActiveCoLivingModal(null)}
        />
      )}

      {activeCoLivingModal?.kind === 'seed' && (
        <SeedPickerModal
          plotId={activeCoLivingModal.plotId}
          onPlant={handlePlantPlot}
          onClose={() => setActiveCoLivingModal(null)}
        />
      )}

      <QuickModeBar
        currentState={currentState}
        touchMode={touchMode}
        onSelectMode={handleSelectQuickMode}
        onSendEmote={handleSendEmote}
        onSendChat={handleSendChat}
        onOpenCustomizer={() => {
          setShowSettings(false);
          setSlotError(null);
          setShowCustomizer(true);
        }}
        onOpenSettings={() => setShowSettings((prev) => !prev)}
      />

      {showCustomizer && (
        <AvatarCustomizer
          avatar={avatar}
          occupiedSlots={occupiedSlots}
          selfId={selfId}
          slotError={slotError}
          onChange={handleAvatarChange}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
}
