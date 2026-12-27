import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AvatarCustomizer } from './components/AvatarCustomizer';
import {
  AdminModal,
  CookingModal,
  FishingRecordsModal,
  FridgeModal,
  InventoryModal,
  MinimapModal,
  SeedPickerModal,
  SettingsModal,
  SocialItemPickerModal,
} from './components/CoLivingModals';
import {
  HangoutCanvas,
  type ContextActionTarget,
  type NavigateZoneCommand,
  type QuickModeCommand,
} from './components/HangoutCanvas';
import { HudOverlay, type LocalRaceHudState } from './components/HudOverlay';
import { LocalLoginScreen } from './components/LocalLoginScreen';
import { HideSeekModal, RaceModal, WordChainModal } from './components/MinigameModals';
import type { JoystickVector } from './components/MobileTouchControls';
import { ModalShell } from './components/ModalShell';
import {
  AquariumModal,
  ClawMachineModal,
  DecorShopModal,
  LevelRewardsModal,
  MinimarketModal,
  RoomDecorModal,
  ShippingBinModal,
} from './components/StreetEconomyModals';
import {
  FireworksShopModal,
  NightMarketSnacksModal,
  RingTossModal,
} from './components/SpecialZoneModals';
import {
  BbqModal,
  FramedPhotoModal,
  MadingModal,
  PhotoPreviewModal,
  PomodoroModal,
  RpsMatchModal,
  SpinWheelModal,
  TelescopeModal,
  WhiteboardModal,
} from './components/WorldSocialModals';
import { getBandInstrumentFromSeatId, RACE_TRACKS } from './config/minigameConfig';
import {
  isNearDiningTable,
  isNightMarketScheduleOpen,
  MAJOR_GIFT_ITEMS,
  MAP_ZONES,
  pickRandomStationMessage,
  ROOM_STATIONS,
  WORLD_ZONE_BY_ID,
} from './config/roomLayout';
import { getDayNightAtmosphere } from './engine/dayNight';
import { soundManager } from './engine/soundManager';
import {
  initDiscordActivity,
  isRunningInsideDiscord,
  type DiscordSession,
} from './services/discord';
import {
  createHangoutSocket,
  type AdminKickedEvent,
  type CatPettedEvent,
  type CatsUpdatedEvent,
  type ClawResultEvent,
  type ClawStartedEvent,
  type CoLivingUpdatedEvent,
  type CoopFedEvent,
  type EconomyUpdatedEvent,
  type FishCaughtEvent,
  type GarticSecretWordEvent,
  type HangoutSocket,
  type InventoryFullEvent,
  type InventoryUpdatedEvent,
  type JoinErrorEvent,
  type KitchenCookedEvent,
  type MinigamesUpdatedEvent,
  type MorningSkipEvent,
  type MusicNotePlayedEvent,
  type NatureUpdatedEvent,
  type PlayerAteEvent,
  type PlayerAvatarUpdatedEvent,
  type PlayerChatEvent,
  type PlayerEmoteEvent,
  type PlayerExpGainedEvent,
  type PlayerFedFriendEvent,
  type PlayerHeldUpdatedEvent,
  type PlayerInteractionEvent,
  type PlayerItemGiftedEvent,
  type PlayerJumpedEvent,
  type PlayerSocialEvent,
  type PlayerSpeakingUpdatedEvent,
  type PlayerStatsUpdatedEvent,
  type PlayerUpdatedEvent,
  type PlayerZoneChangedEvent,
  type RoomStateEvent,
  type RoomWeatherUpdatedEvent,
  type RingTossResultEvent,
  type RingTossStartedEvent,
  type RpsChallengedEvent,
  type RpsResultEvent,
  type RpsStartedEvent,
  type SlotRejectedEvent,
  type SlotsUpdatedEvent,
  type SocialUpdatedEvent,
  type SpecialUpdatedEvent,
  type WhiteboardUpdatedEvent,
  type WorldSkyEffectEvent,
} from './services/socket';
import {
  detectTouchEnvironment,
  loadAudioSettings,
  loadLocalProfile,
  loadSavedAvatar,
  loadSparkleTrailEnabled,
  loadTouchControlsMode,
  saveAudioSettings,
  saveAvatar,
  saveLocalProfile,
  saveSparkleTrailEnabled,
  saveTouchControlsMode,
} from './services/storage';
import type {
  ActiveInteraction,
  ActiveOverlay,
  AppRunMode,
  AquariumFishId,
  AudioSettings,
  AvatarConfig,
  BandInstrumentId,
  CameraZoomMode,
  CatId,
  CatState,
  CharacterState,
  ChatBubble,
  CoLivingState,
  CropId,
  DecorAnchorId,
  DecorItemId,
  Direction,
  EconomyWorldState,
  FloatingEmote,
  FloatingWorldText,
  GameClockState,
  GiftedStatus,
  GroceryIngredientId,
  HideSeekArea,
  HudToast,
  InventoryItem,
  ItemId,
  MadingColor,
  MapZoneId,
  MinigameWorldState,
  NatureWorldState,
  NightMarketSnackId,
  NightMarketToyId,
  OccupiedSlotsMap,
  PlayerState,
  QuickMode,
  RaceTrackId,
  RarePlushieId,
  RecipeId,
  RpsActiveMatch,
  RpsChallengeInvite,
  RpsChoice,
  ShopDecorId,
  SleepVoteState,
  SlotId,
  SocialActionKind,
  SocialWorldState,
  SpecialZonesState,
  TableDishId,
  TimeOverrideMode,
  TouchControlsMode,
  WeatherMode,
  WordChainMode,
  WorldZoneId,
} from './types';

interface ActiveSession {
  runMode: AppRunMode;
  roomId: string;
  nickname: string;
  discordUserId?: string;
}

const CHAT_BUBBLE_DURATION_MS = 4000;
const EMOTE_DURATION_MS = 2200;
const FLOAT_TEXT_DURATION_MS = 2100;
const TOAST_DURATION_MS = 3000;

export default function App() {
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadSavedAvatar());
  const [localProfile, setLocalProfile] = useState(() => loadLocalProfile());
  const [bootingDiscord, setBootingDiscord] = useState<boolean>(() => isRunningInsideDiscord());
  const [discordError, setDiscordError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [kickedMessage, setKickedMessage] = useState<string | null>(null);
  const [sessionReplacedMessage, setSessionReplacedMessage] = useState<string | null>(null);
  const [isOwnerAdmin, setIsOwnerAdmin] = useState<boolean>(false);
  const [session, setSession] = useState<ActiveSession | null>(null);

  const [connected, setConnected] = useState(false);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [occupiedSlots, setOccupiedSlots] = useState<OccupiedSlotsMap>({});
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [currentState, setCurrentState] = useState<CharacterState>('idle');
  const [zoomMode, setZoomMode] = useState<CameraZoomMode>('normal');
  const [touchControlsMode, setTouchControlsMode] = useState<TouchControlsMode>(() =>
    loadTouchControlsMode()
  );
  const [autoTouchDetected, setAutoTouchDetected] = useState<boolean>(() =>
    detectTouchEnvironment()
  );
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  // Single Active UI Manager: hanya 1 modal/popover/menu yang aktif kapan pun!
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>('none');
  const [seedPlotId, setSeedPlotId] = useState<number>(0);
  const [socialPickerTarget, setSocialPickerTarget] = useState<{
    mode: 'give' | 'feed';
    target: { id: string; nickname: string };
  } | null>(null);
  const [desktopMinimapOpen, setDesktopMinimapOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth >= 1024 && window.innerHeight >= 600
  );
  const [loginCustomizerOpen, setLoginCustomizerOpen] = useState(false);

  const [teleportNonce, setTeleportNonce] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<{
    nonce: number;
    x: number;
    y: number;
    direction?: Direction;
  } | null>(null);
  const [jumpCommandNonce, setJumpCommandNonce] = useState(0);
  const [triggerActionNonce, setTriggerActionNonce] = useState(0);
  const [cancelWalkNonce, setCancelWalkNonce] = useState(0);
  const [isMicSimulated, setIsMicSimulated] = useState(false);
  const [selfSpeaking, setSelfSpeaking] = useState(false);

  const touchMode =
    touchControlsMode === 'auto' ? autoTouchDetected : touchControlsMode === 'on';
  const isPortraitNarrow = viewportSize.w < 520;

  // Jam Dunia Game Server-Synced (1 menit dunia nyata = 1 jam game)
  const [gameClock, setGameClock] = useState<GameClockState>(() => ({
    gameDay: 1,
    gameMinutes: 480,
    syncedAt: Date.now(),
  }));
  const [clockTickNow, setClockTickNow] = useState<number>(() => Date.now());
  const [timeOverride, setTimeOverride] = useState<TimeOverrideMode>('auto');

  const computedClock = useMemo(() => {
    const elapsedSec = Math.max(0, Math.floor((clockTickNow - gameClock.syncedAt) / 1000));
    const totalMins = gameClock.gameMinutes + elapsedSec;
    const gameDay = gameClock.gameDay + Math.floor(totalMins / 1440);
    const gameMinutes = ((totalMins % 1440) + 1440) % 1440;
    return { gameDay, gameMinutes };
  }, [gameClock, clockTickNow]);

  const atmosphere = useMemo(
    () => getDayNightAtmosphere(computedClock.gameMinutes, timeOverride, computedClock.gameDay),
    [computedClock.gameMinutes, computedClock.gameDay, timeOverride]
  );

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [weather, setWeather] = useState<WeatherMode>('clear');
  const [cats, setCats] = useState<CatState[]>([]);
  const [coLiving, setCoLiving] = useState<CoLivingState | null>(null);
  const [socialWorld, setSocialWorld] = useState<SocialWorldState | null>(null);
  const [economy, setEconomy] = useState<EconomyWorldState | null>(null);
  const [nature, setNature] = useState<NatureWorldState | null>(null);
  const [special, setSpecial] = useState<SpecialZonesState>({
    crystalCaveDiscovered: false,
    adminForceNightMarketOpen: false,
  });
  const [minigames, setMinigames] = useState<MinigameWorldState>({
    hideSeek: null,
    gartic: null,
    wordChain: null,
    activeRaces: {},
    raceLeaderboards: { street: [], beach: [] },
    wordChainRecords: [],
  });
  const [garticSecretWord, setGarticSecretWord] = useState<GarticSecretWordEvent | null>(null);
  const [wordChainReject, setWordChainReject] = useState<{ reason: string; nonce: number } | null>(
    null
  );
  const lastWordChainEventTsRef = useRef<number>(0);
  const [activeRaceModalTrack, setActiveRaceModalTrack] = useState<RaceTrackId>('street');
  const [localRaceHud, setLocalRaceHud] = useState<LocalRaceHudState | null>(null);
  const [lastMusicNoteEvent, setLastMusicNoteEvent] = useState<
    (MusicNotePlayedEvent & { nonce: number }) | null
  >(null);
  const [ringTossSessionId, setRingTossSessionId] = useState<string | null>(null);
  const [ringTossResult, setRingTossResult] = useState<RingTossResultEvent | null>(null);
  const [lastSkyEffectEvent, setLastSkyEffectEvent] = useState<
    (WorldSkyEffectEvent & { nonce: number }) | null
  >(null);
  const [onScooter, setOnScooter] = useState<boolean>(false);
  const [sparkleTrailEnabled, setSparkleTrailEnabled] = useState<boolean>(() =>
    loadSparkleTrailEnabled()
  );
  const [aquariumOwnerSlot, setAquariumOwnerSlot] = useState<SlotId>('ilkom_1');
  const [clawSessionId, setClawSessionId] = useState<string | null>(null);
  const [clawResult, setClawResult] = useState<{
    success: boolean;
    prizeId?: RarePlushieId;
    prizeName?: string;
    icon?: string;
  } | null>(null);
  const [zoneTransitioning, setZoneTransitioning] = useState(false);
  const [photoTaking, setPhotoTaking] = useState(false);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<{ fullPng: string; thumbJpeg: string } | null>(
    null
  );
  const [rpsInvite, setRpsInvite] = useState<RpsChallengeInvite | null>(null);
  const [rpsMatch, setRpsMatch] = useState<RpsActiveMatch | null>(null);
  const [selfHunger, setSelfHunger] = useState<number>(85);
  const [selfHygiene, setSelfHygiene] = useState<number>(85);
  const [selfLevel, setSelfLevel] = useState<number>(1);
  const [selfExp, setSelfExp] = useState<number>(0);
  const [sleepVote, setSleepVote] = useState<SleepVoteState | null>(null);
  const [sleepCountdownSecs, setSleepCountdownSecs] = useState<number | null>(null);
  const [morningSkipBanner, setMorningSkipBanner] = useState<{
    gameDay: number;
    startedAt: number;
  } | null>(null);

  // Stack Notifikasi HUD (maks 2 toast tampil sekaligus, auto-dismiss 3 detik!)
  const [toasts, setToasts] = useState<HudToast[]>([]);
  const [activePrompt, setActivePrompt] = useState<ContextActionTarget | null>(null);
  const [currentZoneId, setCurrentZoneId] = useState<MapZoneId | null>(null);
  const [zoneBanner, setZoneBanner] = useState<{ label: string; icon: string; color: string } | null>(
    null
  );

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
  const [lastItemGiftedEvent, setLastItemGiftedEvent] = useState<
    (PlayerItemGiftedEvent & { nonce: number }) | null
  >(null);
  const [lastFedFriendEvent, setLastFedFriendEvent] = useState<
    (PlayerFedFriendEvent & { nonce: number }) | null
  >(null);
  const [lastExpEvent, setLastExpEvent] = useState<
    (PlayerExpGainedEvent & { nonce: number }) | null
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
  const [floatingTexts, setFloatingTexts] = useState<FloatingWorldText[]>([]);
  const [activeInteractions, setActiveInteractions] = useState<ActiveInteraction[]>([]);
  const [quickModeCommand, setQuickModeCommand] = useState<QuickModeCommand | null>(null);
  const [navigateZoneCommand, setNavigateZoneCommand] = useState<NavigateZoneCommand | null>(null);
  const [navigateRooftopCommand, setNavigateRooftopCommand] = useState<{
    id: number;
    gx: number;
    gy: number;
  } | null>(null);
  const [navigateStreetCommand, setNavigateStreetCommand] = useState<{
    id: number;
    gx: number;
    gy: number;
  } | null>(null);
  const [navigateBeachCommand, setNavigateBeachCommand] = useState<{
    id: number;
    gx: number;
    gy: number;
  } | null>(null);
  const [navigateForestCommand, setNavigateForestCommand] = useState<{
    id: number;
    gx: number;
    gy: number;
  } | null>(null);
  const [navigateNightMarketCommand, setNavigateNightMarketCommand] = useState<{
    id: number;
    gx: number;
    gy: number;
  } | null>(null);
  const [navigateCaveCommand, setNavigateCaveCommand] = useState<{
    id: number;
    gx: number;
    gy: number;
  } | null>(null);

  const joystickVectorRef = useRef<JoystickVector>({ sx: 0, sy: 0 });
  const capturePhotoRef = useRef<(() => { fullPng: string; thumbJpeg: string } | null) | null>(null);
  const socketRef = useRef<HangoutSocket | null>(null);
  const discordSessionRef = useRef<DiscordSession | null>(null);
  const avatarRef = useRef<AvatarConfig>(avatar);
  const selfHungerRef = useRef<number>(selfHunger);
  const selfHygieneRef = useRef<number>(selfHygiene);
  const lastRumbleAtRef = useRef<number>(0);
  const zoneBannerTimerRef = useRef<number | null>(null);
  const morningTimerRef = useRef<number | null>(null);
  avatarRef.current = avatar;
  selfHungerRef.current = selfHunger;
  selfHygieneRef.current = selfHygiene;

  const selfPlayer = useMemo(
    () => players.find((p) => p.id === selfId) ?? null,
    [players, selfId]
  );
  const selfZoneId: WorldZoneId = selfPlayer?.zoneId ?? 'apartment';
  const selfSlot: SlotId = selfPlayer?.avatar.slot ?? avatar.slot;
  const selfCoins: number = economy?.coins?.[selfSlot] ?? selfPlayer?.coins ?? 100;
  const isAdmin = selfPlayer?.avatar.slot === 'ilkom_1' || isOwnerAdmin;
  const activeBandInstrument = getBandInstrumentFromSeatId(selfPlayer?.seatId);
  const nearbyRacersCount = useMemo(() => {
    const start = RACE_TRACKS[activeRaceModalTrack].startSpot;
    return players.filter(
      (p) =>
        (p.zoneId ?? 'apartment') === activeRaceModalTrack &&
        Math.hypot(p.x - start.gx, p.y - start.gy) <= 6.5
    ).length;
  }, [players, activeRaceModalTrack]);
  const nightMarketOpen = isNightMarketScheduleOpen(
    computedClock.gameMinutes,
    Boolean(special.adminForceNightMarketOpen)
  );
  const canUseOutdoorToy =
    selfZoneId === 'night_market' ||
    selfZoneId === 'beach' ||
    selfZoneId === 'rooftop' ||
    selfZoneId === 'street' ||
    selfZoneId === 'forest' ||
    (selfZoneId === 'apartment' && (!currentZoneId || !MAP_ZONES[currentZoneId]?.isIndoor));
  const canUseScooter =
    selfLevel >= 2 &&
    currentState !== 'swim' &&
    currentState !== 'sleep' &&
    !selfPlayer?.seatId &&
    (selfZoneId === 'street' ||
      selfZoneId === 'beach' ||
      selfZoneId === 'forest' ||
      selfZoneId === 'night_market' ||
      (selfZoneId === 'apartment' && (!currentZoneId || !MAP_ZONES[currentZoneId]?.isIndoor)));
  const nearDiningTable =
    selfPlayer && selfZoneId === 'apartment'
      ? isNearDiningTable(selfPlayer.x, selfPlayer.y)
      : false;

  const openOverlay = useCallback((next: ActiveOverlay) => {
    if (next === 'inventory') soundManager.playBagOpen();
    else if (next === 'fridge') soundManager.playFridgeOpen();
    else if (next !== 'none') soundManager.playUiPop();
    if (next === 'avatar') setSlotError(null);
    setActiveOverlay(next);
  }, []);

  const toggleOverlay = useCallback((next: ActiveOverlay) => {
    setActiveOverlay((prev) => {
      if (prev === next) return 'none';
      if (next === 'inventory') soundManager.playBagOpen();
      else if (next === 'fridge') soundManager.playFridgeOpen();
      else if (next !== 'none') soundManager.playUiPop();
      if (next === 'avatar') setSlotError(null);
      return next;
    });
  }, []);

  const closeOverlay = useCallback(() => {
    setActiveOverlay('none');
  }, []);

  const pushToast = useCallback((text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = Date.now();
    setToasts((prev) => [...prev.slice(-1), { id, text, createdAt: now }]);
  }, []);

  const handleZoneChange = useCallback((zoneId: MapZoneId | null) => {
    setCurrentZoneId(zoneId);
    if (!zoneId) return;
    const z = MAP_ZONES[zoneId];
    if (!z) return;
    setZoneBanner({ label: z.label, icon: z.icon, color: z.color });
    if (zoneBannerTimerRef.current) window.clearTimeout(zoneBannerTimerRef.current);
    zoneBannerTimerRef.current = window.setTimeout(() => {
      setZoneBanner(null);
    }, 2200);
  }, []);

  const pushFloatingText = useCallback((playerId: string, text: string, color = '#86efac') => {
    const id = `ft_${playerId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setFloatingTexts((prev) => [
      ...prev,
      {
        id,
        playerId,
        text,
        color,
        createdAt: performance.now(),
        durationMs: FLOAT_TEXT_DURATION_MS,
      },
    ]);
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

  useEffect(() => {
    soundManager.setSettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  // Pantau ukuran viewport & deteksi perangkat sentuh secara responsif
  useEffect(() => {
    const syncViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewportSize({ w, h });
      setAutoTouchDetected(detectTouchEnvironment());
    };
    const mq = window.matchMedia('(pointer: coarse)');
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    mq.addEventListener?.('change', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      mq.removeEventListener?.('change', syncViewport);
    };
  }, []);

  // Hitung mundur 5..4..3..2..1 untuk Tidur Bersama
  useEffect(() => {
    if (!sleepVote?.countdownEndsAt) {
      setSleepCountdownSecs(null);
      return;
    }
    const update = () => {
      const rem = Math.max(1, Math.ceil((sleepVote.countdownEndsAt! - Date.now()) / 1000));
      setSleepCountdownSecs(rem);
    };
    update();
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [sleepVote?.countdownEndsAt]);

  // Tick jam game tiap 1 detik nyata (= 1 menit game)
  useEffect(() => {
    const id = window.setInterval(() => setClockTickNow(Date.now()), 1000);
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

  // Shortcut keyboard global: Esc (tutup overlay aktif), I/B (Tas), Z (Zoom)
  useEffect(() => {
    if (!session) return;
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        setActiveOverlay('none');
        return;
      }
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (key === 'z') {
        setZoomMode((prev) => (prev === 'normal' ? 'closeup' : 'normal'));
      } else if (key === 'i' || key === 'b') {
        e.preventDefault();
        toggleOverlay('inventory');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, toggleOverlay]);

  // Koneksi Socket.io / Cloudflare WS real-time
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

    socket.on('admin:kicked', (data: AdminKickedEvent) => {
      setKickedMessage(data.message || 'Kamu telah dikeluarkan dari apartemen oleh Admin [ILKOM 1].');
      setActiveOverlay('none');
      setSession(null);
    });

    socket.on('session:replaced', (data: { message?: string }) => {
      setSessionReplacedMessage(
        data?.message || 'Sesi lamamu digantikan karena kamu masuk dari perangkat atau tab baru.'
      );
      setActiveOverlay('none');
      setSession(null);
    });

    socket.on('admin:error', (data: { message?: string }) => {
      if (data?.message) pushToast(data.message);
    });

    socket.on('room:state', (data: RoomStateEvent) => {
      setConnected(true);
      setJoinError(null);
      setSlotError(null);
      setKickedMessage(null);
      setSessionReplacedMessage(null);
      setIsOwnerAdmin(Boolean(data.isOwnerAdmin));
      if (data.joinNotice) pushToast(data.joinNotice);
      setSelfId(data.selfId);
      setPlayers(data.players);
      setOccupiedSlots(data.occupiedSlots || {});
      if (data.weather) setWeather(data.weather);
      if (Array.isArray(data.cats)) setCats(data.cats);
      if (data.coLiving) setCoLiving(data.coLiving);
      if (data.social) setSocialWorld(data.social);
      if (data.economy) setEconomy(data.economy);
      if (data.nature) setNature(data.nature);
      if (data.special) setSpecial(data.special);
      if (data.minigames) setMinigames(data.minigames);
      if (Array.isArray(data.inventory)) setInventory(data.inventory);
      if (data.clock) setGameClock(data.clock);
      if (data.sleepVote) setSleepVote(data.sleepVote);

      const me = data.players.find((p) => p.id === data.selfId);
      if (me) {
        setAvatar(me.avatar);
        saveAvatar(me.avatar);
        setCurrentState(me.state);
        setSelfSpeaking(me.isSpeaking);
        setSelfHunger(me.hunger ?? 85);
        setSelfHygiene(me.hygiene ?? 85);
        setSelfLevel(me.level ?? 1);
        setSelfExp(me.exp ?? 0);
      }
    });

    socket.on('world:clock', (clock: GameClockState) => {
      if (clock) setGameClock(clock);
    });

    socket.on('sleep:vote_status', (sv: SleepVoteState) => {
      setSleepVote(sv);
    });

    socket.on('world:morning_skip', (data: MorningSkipEvent) => {
      if (data.clock) setGameClock(data.clock);
      if (data.weather) setWeather(data.weather);
      if (data.coLiving) setCoLiving(data.coLiving);
      if (data.nature) setNature(data.nature);

      const wokenMap = new Map(data.wokenPlayers.map((w) => [w.playerId, w]));
      setPlayers((prev) =>
        prev.map((p) => {
          const w = wokenMap.get(p.id);
          return w
            ? { ...p, x: w.x, y: w.y, state: 'idle', sleepBedId: null, seatId: null }
            : p;
        })
      );
      if (socket.id && wokenMap.has(socket.id)) {
        setTeleportNonce((n) => n + 1);
      }

      soundManager.playMorningRooster();
      setMorningSkipBanner({ gameDay: data.gameDay, startedAt: Date.now() });
      if (morningTimerRef.current) window.clearTimeout(morningTimerRef.current);
      morningTimerRef.current = window.setTimeout(() => {
        setMorningSkipBanner(null);
      }, 2600);
      pushToast(`☀️ Selamat Pagi! Hari ke-${data.gameDay} (+20 EXP)`);
    });

    socket.on('inventory:updated', (data: InventoryUpdatedEvent) => {
      if (Array.isArray(data.inventory)) setInventory(data.inventory);
      if (data.floatText && socket.id) {
        pushFloatingText(socket.id, data.floatText, '#86efac');
      }
    });

    socket.on('inventory:full', (data: InventoryFullEvent) => {
      soundManager.playBagFullBloop();
      pushToast(data.message || 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.');
    });

    socket.on('player:held_updated', (data: PlayerHeldUpdatedEvent) => {
      setPlayers((prev) =>
        prev.map((p) => (p.id === data.playerId ? { ...p, heldItem: data.heldItem } : p))
      );
    });

    socket.on('player:exp_gained', (data: PlayerExpGainedEvent) => {
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === data.playerId ? { ...p, level: data.level, exp: data.exp } : p
        )
      );
      if (data.playerId === socket.id) {
        setSelfLevel(data.level);
        setSelfExp(data.exp);
      }
      pushFloatingText(data.playerId, `+${data.amount} EXP`, '#4ade80');
      if (data.leveledUp) {
        pushFloatingText(data.playerId, `⭐ LEVEL ${data.level}!`, '#fde047');
        pushToast(`🎉 ${data.nickname} naik ke Level ${data.level}! ⭐`);
      }
      setLastExpEvent({ ...data, nonce: Date.now() + Math.random() });
    });

    socket.on('player:item_gifted', (data: PlayerItemGiftedEvent) => {
      setLastItemGiftedEvent({ ...data, nonce: Date.now() + Math.random() });
      if (data.toPlayerId === socket.id) {
        pushToast(`🎁 ${data.fromNickname} memberimu ${data.itemName}! ${data.icon}`);
      } else {
        pushToast(`🎁 ${data.fromNickname} → ${data.toNickname}: ${data.itemName}`);
      }
    });

    socket.on('player:fed_friend', (data: PlayerFedFriendEvent) => {
      setLastFedFriendEvent({ ...data, nonce: Date.now() + Math.random() });
      if (data.isRawFish) {
        pushPlayerBubble(data.toPlayerId, `🐟?! Ikan mentah?! 😂 (+10)`, 4200, '#fb923c');
        pushToast(`😂 ${data.fromNickname} menyuapi ${data.toNickname} ikan mentah!`);
      } else {
        pushPlayerBubble(
          data.toPlayerId,
          `${data.icon} Nyam! Makasih ${data.fromNickname}`,
          3800,
          '#fbbf24'
        );
        pushToast(
          data.toPlayerId === socket.id
            ? `🍽️ ${data.fromNickname} menyuapimu ${data.itemName}!`
            : `🍽️ ${data.fromNickname} menyuapi ${data.toNickname} ${data.itemName}`
        );
      }
    });

    socket.on('table:dish_placed', () => {
      soundManager.playPlateClink();
    });

    socket.on('room:slots_updated', (data: SlotsUpdatedEvent) => {
      setOccupiedSlots(data.occupiedSlots || {});
    });

    socket.on('slot:rejected', (data: SlotRejectedEvent) => {
      setOccupiedSlots(data.occupiedSlots || {});
      setSlotError(data.message);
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
                seatId: data.seatId ?? null,
                fishingBobber: data.fishingBobber ?? null,
                onScooter: Boolean(data.onScooter),
                sparkleTrail: Boolean(data.sparkleTrail),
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
        prev.map((p) =>
          p.id === data.playerId
            ? {
                ...p,
                avatar: data.avatar,
                level: data.level ?? p.level,
                exp: data.exp ?? p.exp,
                coins: data.coins ?? p.coins,
              }
            : p
        )
      );
      if (data.playerId === socket.id) {
        setSlotError(null);
        setAvatar(data.avatar);
        saveAvatar(data.avatar);
        if (typeof data.level === 'number') setSelfLevel(data.level);
        if (typeof data.exp === 'number') setSelfExp(data.exp);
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
                seatId: null,
                heldItemId: data.heldItemId ?? data.stationId,
                heldItem: data.heldItem ?? p.heldItem ?? null,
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
      if (Array.isArray(data.cats)) setCats(data.cats);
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
      if (data.notice) pushToast(data.notice);
    });

    socket.on('player:zone_changed', (data: PlayerZoneChangedEvent) => {
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === data.playerId
            ? {
                ...p,
                zoneId: data.zoneId,
                x: data.x,
                y: data.y,
                direction: data.direction,
                state: 'idle',
                sleepBedId: null,
                seatId: null,
                fishingBobber: null,
                onScooter: false,
              }
            : p
        )
      );
      if (data.playerId === socket.id) {
        setOnScooter(false);
        const nextNonce = Date.now() + Math.random();
        setTeleportTarget({ nonce: nextNonce, x: data.x, y: data.y, direction: data.direction });
        setTeleportNonce(nextNonce);
        const zInfo = WORLD_ZONE_BY_ID[data.zoneId];
        if (zInfo) {
          setZoneBanner({ label: zInfo.name, icon: zInfo.icon, color: zInfo.color });
          if (zoneBannerTimerRef.current) window.clearTimeout(zoneBannerTimerRef.current);
          zoneBannerTimerRef.current = window.setTimeout(() => setZoneBanner(null), 2400);
        }
      }
    });

    socket.on('social:updated', (data: SocialUpdatedEvent) => {
      if (data.social) setSocialWorld(data.social);
      if (data.notice) pushToast(data.notice);
    });

    socket.on('economy:updated', (data: EconomyUpdatedEvent) => {
      if (data.economy) setEconomy(data.economy);
      if (data.notice) pushToast(data.notice);
    });

    socket.on('nature:updated', (data: NatureUpdatedEvent) => {
      if (data.nature) setNature(data.nature);
      if (data.notice) pushToast(data.notice);
    });

    socket.on('special:updated', (data: SpecialUpdatedEvent) => {
      if (data.special) {
        setSpecial((prev) => {
          if (!prev.crystalCaveDiscovered && data.special.crystalCaveDiscovered) {
            soundManager.playCaveDiscover();
          }
          return data.special;
        });
      }
      if (data.notice) pushToast(data.notice);
    });

    socket.on('ringtoss:started', (data: RingTossStartedEvent) => {
      if (data?.sessionId) {
        setRingTossResult(null);
        setRingTossSessionId(data.sessionId);
      }
    });

    socket.on('ringtoss:result', (data: RingTossResultEvent) => {
      setRingTossSessionId(null);
      setRingTossResult(data);
      soundManager.playRingTossResult(data.tier);
    });

    socket.on('world:sky_effect', (data: WorldSkyEffectEvent) => {
      setLastSkyEffectEvent({ ...data, nonce: Date.now() + Math.random() });
    });

    socket.on('minigames:updated', (data: MinigamesUpdatedEvent) => {
      if (!data?.minigames) return;
      setMinigames(data.minigames);

      const wcEv = data.minigames.wordChain?.lastEvent;
      if (wcEv && wcEv.timestamp > lastWordChainEventTsRef.current) {
        lastWordChainEventTsRef.current = wcEv.timestamp;
        if (wcEv.kind === 'accept') {
          soundManager.playWordChainAccept(data.minigames.wordChain?.totalChain ?? 1);
        } else if (wcEv.kind === 'boom') {
          soundManager.playBombExplode();
        } else if (wcEv.kind === 'win') {
          soundManager.playWordChainWin();
        } else if (wcEv.kind === 'start') {
          soundManager.playHideSeekBell();
        }
      }

      const myId = socket.id;
      if (myId) {
        let myActive: { raceId: string; trackId: RaceTrackId; startedAt: number; countdownEndsAt: number } | null = null;
        for (const tk of ['street', 'beach'] as RaceTrackId[]) {
          const r = data.minigames.activeRaces?.[tk];
          if (r && r.participantIds.includes(myId) && !r.finished.some((f) => f.playerId === myId)) {
            myActive = {
              raceId: r.raceId,
              trackId: tk,
              startedAt: r.startedAt,
              countdownEndsAt: r.countdownEndsAt,
            };
            break;
          }
        }
        setLocalRaceHud((prev) => {
          if (!myActive) return null;
          if (prev && prev.raceId === myActive.raceId) return prev;
          return { ...myActive, nextCheckpointIndex: 0 };
        });
      }

      if (data.notice) {
        if (data.notice.includes('berhasil menebak')) soundManager.playGarticCorrect();
        else if (data.notice.includes('PETAK UMPET DIMULAI')) soundManager.playHideSeekBell();
        else if (data.notice.includes('tertangkap')) soundManager.playHideSeekCatch();
        pushToast(data.notice);
      }
    });

    socket.on('gartic:secret_word', (data: GarticSecretWordEvent) => {
      if (data?.word) setGarticSecretWord(data);
    });

    socket.on('wordchain:rejected', (data: { reason?: string }) => {
      if (data?.reason) {
        setWordChainReject({ reason: data.reason, nonce: Date.now() + Math.random() });
      }
    });

    socket.on('music:note_played', (data: MusicNotePlayedEvent) => {
      setLastMusicNoteEvent({ ...data, nonce: Date.now() + Math.random() });
    });

    socket.on('claw:started', (data: ClawStartedEvent) => {
      if (data?.sessionId) {
        setClawResult(null);
        setClawSessionId(data.sessionId);
      }
    });

    socket.on('claw:result', (data: ClawResultEvent) => {
      setClawSessionId(null);
      setClawResult({
        success: Boolean(data.success),
        prizeId: data.prizeId,
        prizeName: data.prizeName,
        icon: data.icon,
      });
    });

    socket.on('whiteboard:updated', (data: WhiteboardUpdatedEvent) => {
      if (!data?.whiteboardGrid) return;
      setSocialWorld((prev) =>
        prev ? { ...prev, whiteboardGrid: data.whiteboardGrid } : prev
      );
    });

    socket.on('rps:challenged', (data: RpsChallengedEvent) => {
      soundManager.playUiPop();
      setRpsInvite(data);
    });

    socket.on('rps:declined', (data: { byNickname?: string }) => {
      pushToast(`✊ ${data?.byNickname || 'Teman'} menolak ajakan Suit.`);
    });

    socket.on('rps:started', (data: RpsStartedEvent) => {
      setRpsInvite(null);
      setRpsMatch(data);
      setActiveOverlay('rps');
      soundManager.playRpsTick();
    });

    socket.on('rps:result', (data: RpsResultEvent) => {
      setRpsMatch(null);
      setActiveOverlay((prev) => (prev === 'rps' ? 'none' : prev));
      const iconOf = (c: RpsChoice) => (c === 'rock' ? '✊' : c === 'scissors' ? '✌️' : '🖐️');
      const aWin = data.winnerId === data.playerAId;
      const bWin = data.winnerId === data.playerBId;
      pushPlayerBubble(
        data.playerAId,
        `${iconOf(data.choiceA)} ${data.winnerId === null ? 'Seri!' : aWin ? 'Menang! 🎉' : 'Kalah 😅'}`,
        4200,
        aWin ? '#4ade80' : '#fbbf24'
      );
      pushPlayerBubble(
        data.playerBId,
        `${iconOf(data.choiceB)} ${data.winnerId === null ? 'Seri!' : bWin ? 'Menang! 🎉' : 'Kalah 😅'}`,
        4200,
        bWin ? '#4ade80' : '#fbbf24'
      );
      if (data.playerAId === socket.id || data.playerBId === socket.id) {
        soundManager.playRpsResult(data.winnerId === socket.id);
      }
      pushToast(
        data.winnerNickname
          ? `✊ ${data.winnerNickname} menang Suit (${iconOf(data.choiceA)} vs ${iconOf(data.choiceB)}) +10 EXP!`
          : `✊ Suit ${data.playerANickname} vs ${data.playerBNickname} berakhir SERI! (${iconOf(data.choiceA)})`
      );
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
        const wStr = data.weightKg ? ` (${data.weightKg.toFixed(2)} kg)` : '';
        pushPlayerBubble(
          data.playerId,
          `${data.icon} Dapat ${data.label}${wStr}!${data.brokeRecord ? ' 🏆' : ''}`,
          4200,
          data.brokeRecord ? '#fde047' : '#2dd4bf'
        );
      }
    });

    socket.on('kitchen:cooked', (data: KitchenCookedEvent) => {
      pushPlayerBubble(
        data.playerId,
        `${data.icon} ${data.recipeName} → Tas 🎒`,
        3600,
        '#fbbf24'
      );
    });

    socket.on('player:ate', (data: PlayerAteEvent) => {
      soundManager.playEatMunch();
      pushPlayerBubble(
        data.playerId,
        data.cookedBy === data.nickname
          ? `${data.icon} Nyam! ${data.recipeName}`
          : `${data.icon} Enak! Makasih ${data.cookedBy}`,
        3800,
        '#fbbf24'
      );
      if (data.recipeId === 'sup_jamur' || data.recipeId === 'teh_madu') {
        setGiftedStatuses((prev) => {
          const next = new Map(prev);
          next.set(data.playerId, {
            playerId: data.playerId,
            itemId: 'biologi',
            icon: '✨',
            label: 'Aura Hangat',
            statusText: '✨ Aura Hangat Hutan',
            color: '#fbbf24',
            fromNickname: data.recipeName,
            expiresAt: performance.now() + 10000,
          });
          return next;
        });
      }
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
      setIsOwnerAdmin(false);
      setActiveInteractions([]);
      setIsMicSimulated(false);
      setSelfSpeaking(false);
      setSleepVote(null);
      setActiveOverlay('none');
    };
  }, [session, adjustHygiene, pushFloatingText, pushPlayerBubble, pushToast]);

  // Penurunan halus status Lapar & Bersih
  useEffect(() => {
    if (!session || !connected) return;
    const hungerTimer = window.setInterval(() => {
      if (selfHungerRef.current > 0) {
        syncMyStats(selfHungerRef.current - 1, selfHygieneRef.current);
      }
    }, 28_000);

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

  // Pembersihan timer chat, emote, interaksi, floating text, gift status, & auto-dismiss Toast 3 dtk!
  useEffect(() => {
    const timer = window.setInterval(() => {
      const nowPerf = performance.now();
      const nowEpoch = Date.now();

      setToasts((prev) => {
        const alive = prev.filter((t) => nowEpoch - t.createdAt < TOAST_DURATION_MS);
        return alive.length === prev.length ? prev : alive;
      });
      setRpsInvite((prev) => (prev && prev.expiresAt <= nowEpoch ? null : prev));

      setChatBubbles((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const [key, bubble] of next.entries()) {
          if (bubble.expiresAt <= nowPerf) {
            next.delete(key);
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      setEmotes((prev) => {
        const alive = prev.filter((e) => nowPerf - e.createdAt < e.durationMs);
        return alive.length === prev.length ? prev : alive;
      });

      setFloatingTexts((prev) => {
        const alive = prev.filter((f) => nowPerf - f.createdAt < f.durationMs);
        return alive.length === prev.length ? prev : alive;
      });

      setActiveInteractions((prev) => {
        const alive = prev.filter((a) => a.expiresAt > nowPerf);
        return alive.length === prev.length ? prev : alive;
      });

      setGiftedStatuses((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const [key, st] of next.entries()) {
          if (st.expiresAt <= nowPerf) {
            next.delete(key);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 350);

    return () => window.clearInterval(timer);
  }, []);

  const handleLocalJoin = (nickname: string, roomId: string) => {
    setJoinError(null);
    setKickedMessage(null);
    setLoginCustomizerOpen(false);
    saveLocalProfile({ nickname, roomId });
    setLocalProfile({ nickname, roomId });
    setSession({ runMode: 'local', roomId, nickname });
  };

  const handleAvatarChange = useCallback(
    (next: AvatarConfig) => {
      setSlotError(null);
      const slotChanging = next.slot !== avatarRef.current.slot;
      if (!slotChanging || !socketRef.current?.connected) {
        setAvatar(next);
        saveAvatar(next);
      }
      if (socketRef.current?.connected) {
        socketRef.current.emit('player:avatar', { avatar: next });
      }
      if (selfId && !slotChanging) {
        setPlayers((prev) => prev.map((p) => (p.id === selfId ? { ...p, avatar: next } : p)));
      }
    },
    [selfId]
  );

  const handleReclaimIlkom1 = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('player:avatar', {
      avatar: { ...avatarRef.current, slot: 'ilkom_1' },
    });
  }, []);

  const handleLocalMove = useCallback(
    (
      gx: number,
      gy: number,
      direction: Direction,
      state: CharacterState,
      sleepBedId?: SlotId | null,
      seatId?: string | null,
      fishingBobber?: { gx: number; gy: number } | null,
      scooterFlag?: boolean,
      sparkleFlag?: boolean
    ) => {
      const myId = socketRef.current?.id;
      if (socketRef.current?.connected) {
        socketRef.current.emit('player:move', {
          x: gx,
          y: gy,
          direction,
          state,
          sleepBedId,
          seatId,
          fishingBobber,
          onScooter: scooterFlag,
          sparkleTrail: sparkleFlag,
        });
      }
      if (myId) {
        setPlayers((prev) =>
          prev.map((p) =>
            p.id === myId
              ? {
                  ...p,
                  x: gx,
                  y: gy,
                  direction,
                  state,
                  sleepBedId,
                  seatId,
                  fishingBobber,
                  onScooter: scooterFlag,
                  sparkleTrail: sparkleFlag,
                }
              : p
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

  const handleToggleZoom = useCallback(() => {
    setZoomMode((prev) => (prev === 'normal' ? 'closeup' : 'normal'));
  }, []);

  const handleChangeTouchControlsMode = useCallback((mode: TouchControlsMode) => {
    setTouchControlsMode(mode);
    saveTouchControlsMode(mode);
  }, []);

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

  const handleOpenSocialItemPicker = useCallback(
    (mode: 'give' | 'feed', target: { id: string; nickname: string }) => {
      setSocialPickerTarget({ mode, target });
      openOverlay('socialPicker');
    },
    [openOverlay]
  );

  const handleAdminKick = useCallback((targetPlayerId: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('admin:kick', { targetPlayerId });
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

  const handleToggleSimMic = useCallback(() => {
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
  }, [selfId]);

  const handleSelectQuickMode = useCallback((mode: QuickMode) => {
    setQuickModeCommand({ id: Date.now(), mode });
  }, []);

  const handleNavigateZone = useCallback((zoneId: MapZoneId) => {
    setNavigateZoneCommand({ id: Date.now(), zoneId });
  }, []);

  const handleNavigateRooftopSpot = useCallback((gx: number, gy: number) => {
    setNavigateRooftopCommand({ id: Date.now(), gx, gy });
  }, []);

  const handleNavigateStreetSpot = useCallback((gx: number, gy: number) => {
    setNavigateStreetCommand({ id: Date.now(), gx, gy });
  }, []);

  const handleNavigateBeachSpot = useCallback((gx: number, gy: number) => {
    setNavigateBeachCommand({ id: Date.now(), gx, gy });
  }, []);

  const handleNavigateForestSpot = useCallback((gx: number, gy: number) => {
    setNavigateForestCommand({ id: Date.now(), gx, gy });
  }, []);

  const handleNavigateNightMarketSpot = useCallback((gx: number, gy: number) => {
    setNavigateNightMarketCommand({ id: Date.now(), gx, gy });
  }, []);

  const handleNavigateCaveSpot = useCallback((gx: number, gy: number) => {
    setNavigateCaveCommand({ id: Date.now(), gx, gy });
  }, []);

  const handleToggleAdminNightMarket = useCallback((open: boolean) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('admin:toggle_night_market', { open });
  }, []);

  const handleDiscoverCrystalCave = useCallback((from: 'beach' | 'forest') => {
    if (!socketRef.current?.connected) return;
    soundManager.playCaveDiscover();
    setActiveOverlay('none');
    setZoneTransitioning(true);
    window.setTimeout(() => {
      socketRef.current?.emit('cave:discover', { from });
      window.setTimeout(() => setZoneTransitioning(false), 260);
    }, 180);
  }, []);

  const handleOpenNightMarketSnacks = useCallback(
    () => openOverlay('nightMarketSnacks'),
    [openOverlay]
  );
  const handleOpenRingToss = useCallback(() => {
    setRingTossResult(null);
    openOverlay('ringToss');
  }, [openOverlay]);
  const handleOpenFireworksShop = useCallback(
    () => openOverlay('fireworksShop'),
    [openOverlay]
  );

  const handleBuyNightMarketSnack = useCallback((itemId: NightMarketSnackId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('nightmarket:buy_snack', { snackId: itemId });
  }, []);

  const handleBuyNightMarketToy = useCallback((itemId: NightMarketToyId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('nightmarket:buy_toy', { toyId: itemId });
  }, []);

  const handleStartRingToss = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('ringtoss:start', {});
  }, []);

  const handleThrowRingToss = useCallback((sessionId: string, accuracy: number) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('ringtoss:throw', { sessionId, accuracy });
  }, []);

  const handleUseOutdoorToy = useCallback(
    (itemId: NightMarketToyId) => {
      if (!socketRef.current?.connected) return;
      if (!canUseOutdoorToy) {
        pushToast('🎆 Keluar ke area outdoor dulu untuk menyalakan!');
        return;
      }
      socketRef.current.emit('world:use_toy', {
        itemId,
        gx: selfPlayer?.x,
        gy: selfPlayer?.y,
      });
    },
    [canUseOutdoorToy, pushToast, selfPlayer?.x, selfPlayer?.y]
  );

  const handleForageSpot = useCallback((spotId: string) => {
    if (!socketRef.current?.connected) return;
    soundManager.playForagePick();
    socketRef.current.emit('forest:forage', { spotId });
  }, []);

  const handleCatchFirefly = useCallback(() => {
    if (!socketRef.current?.connected) return;
    soundManager.playFireflyCatch();
    socketRef.current.emit('forest:catch_firefly', {});
  }, []);

  const handleBoardBeachBoat = useCallback(() => {
    if (!socketRef.current?.connected) return;
    soundManager.playBoatPaddle();
    socketRef.current.emit('beach:boat_board', {});
  }, []);

  const handleLeaveBeachBoat = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('beach:boat_leave', {});
  }, []);

  const handleMoveBeachBoat = useCallback((gx: number, gy: number, direction: Direction) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('beach:boat_move', { gx, gy, direction });
  }, []);

  const handleOnsenComplete = useCallback(() => {
    syncMyStats(selfHungerRef.current, 100);
    soundManager.playOnsenRelax();
    const myId = socketRef.current?.id;
    if (myId) {
      pushPlayerBubble(myId, '♨️ Hangat & rileks! Bersih 100%', 3800, '#2dd4bf');
    }
  }, [syncMyStats, pushPlayerBubble]);

  const handleToggleScooter = useCallback(() => {
    if (!canUseScooter) {
      if (selfLevel < 2) {
        pushToast('🛵 Skuter Pixel terbuka otomatis di Level 2!');
      } else {
        pushToast('🛵 Skuter hanya bisa dipakai di area outdoor (Halaman / Jalan Kompleks)!');
      }
      return;
    }
    setOnScooter((prev) => {
      const next = !prev;
      soundManager.playScooterToggle(next);
      return next;
    });
  }, [canUseScooter, selfLevel, pushToast]);

  const handleAutoDismountScooter = useCallback(() => {
    setOnScooter(false);
  }, []);

  const handleToggleSparkleTrail = useCallback(() => {
    setSparkleTrailEnabled((prev) => {
      const next = !prev;
      saveSparkleTrailEnabled(next);
      return next;
    });
  }, []);

  // Handlers Ekonomi Koin, Shipping Bin, Toko Dekor, Hias Kamar, Akuarium, Minimarket, & Claw Machine
  const handleOpenShippingBin = useCallback(() => openOverlay('shippingBin'), [openOverlay]);
  const handleOpenDecorShop = useCallback(() => openOverlay('decorShop'), [openOverlay]);
  const handleOpenRoomDecor = useCallback(() => openOverlay('roomDecor'), [openOverlay]);
  const handleOpenAquarium = useCallback(
    (ownerSlot: SlotId) => {
      setAquariumOwnerSlot(ownerSlot);
      openOverlay('aquarium');
    },
    [openOverlay]
  );
  const handleOpenMinimarket = useCallback(() => openOverlay('minimarket'), [openOverlay]);
  const handleOpenClawMachine = useCallback(() => {
    setClawResult(null);
    openOverlay('clawMachine');
  }, [openOverlay]);
  const handleOpenLevelRewards = useCallback(() => openOverlay('levelRewards'), [openOverlay]);

  const handleSellItem = useCallback((itemId: ItemId, qty: number, all = false) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('shop:sell', { itemId, qty, all });
  }, []);

  const handleSellAllProduce = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('shop:sell_all_produce', {});
  }, []);

  const handleBuyDecor = useCallback((decorId: ShopDecorId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('shop:buy_decor', { decorId });
  }, []);

  const handleSetRoomDecor = useCallback((anchorId: DecorAnchorId, decorId: DecorItemId | null) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('room:set_decor', { anchorId, decorId });
  }, []);

  const handleAddAquariumFish = useCallback((fishItemId: AquariumFishId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('aquarium:add_fish', { fishItemId });
  }, []);

  const handleRemoveAquariumFish = useCallback((fishUid: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('aquarium:remove_fish', { fishUid });
  }, []);

  const handleBuyGrocery = useCallback((itemId: GroceryIngredientId, qty = 1) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('shop:buy_grocery', { itemId, qty });
  }, []);

  const handleStartClaw = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('claw:start', {});
  }, []);

  const handleGrabClaw = useCallback(
    (sessionId: string, success: boolean, prizeId?: RarePlushieId) => {
      if (!socketRef.current?.connected) return;
      socketRef.current.emit('claw:grab', { sessionId, success, prizeId });
    },
    []
  );

  // Multi-Zona Fast Travel & "⚡ Samperin" dengan transisi fade halus 250ms + SFX pintu/lift
  const runZoneFadeTravel = useCallback(
    (payload: { targetZoneId: WorldZoneId; targetPlayerId?: string }) => {
      if (!socketRef.current?.connected) return;
      if (minigames.hideSeek?.active) {
        if (minigames.hideSeek.phase === 'hiding' && minigames.hideSeek.seekerId === selfId) {
          pushToast('🙈 Tunggu 15 detik fase sembunyi selesai dulu!');
          return;
        }
        if (minigames.hideSeek.area === 'apartment' && payload.targetZoneId !== 'apartment') {
          pushToast('🙈 Petak Umpet sedang berlangsung di Apartemen Saja!');
          return;
        }
      }
      soundManager.playDoorTransition();
      setActiveOverlay('none');
      setZoneTransitioning(true);
      window.setTimeout(() => {
        socketRef.current?.emit('zone:travel', payload);
        window.setTimeout(() => {
          setZoneTransitioning(false);
        }, 250);
      }, 180);
    },
    [minigames.hideSeek, selfId, pushToast]
  );

  // Handlers 4 Mini-Game Multiplayer (Petak Umpet, Tebak Gambar, Band Jam, & Balap Skuter)
  const handleOpenHideSeek = useCallback(() => openOverlay('hideSeek'), [openOverlay]);
  const handleStartHideSeek = useCallback((area: HideSeekArea, durationSec: 120 | 180) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('hideseek:start', { area, durationSec });
  }, []);
  const handleCatchHideSeek = useCallback((targetPlayerId: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('hideseek:catch', { targetPlayerId });
  }, []);
  const handleStopHideSeek = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('hideseek:stop', {});
  }, []);

  const handleStartGartic = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('gartic:start', {});
  }, []);
  const handleGuessGartic = useCallback((guess: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('gartic:guess', { guess });
  }, []);
  const handleStopGartic = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('gartic:stop', {});
  }, []);

  const handlePlayBandNote = useCallback((instrument: BandInstrumentId, noteIndex: number) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('music:note', { instrument, noteIndex });
  }, []);

  const handleOpenRace = useCallback(
    (trackId: RaceTrackId) => {
      setActiveRaceModalTrack(trackId);
      openOverlay('race');
    },
    [openOverlay]
  );
  const handleOpenWordChain = useCallback(() => {
    setWordChainReject(null);
    openOverlay('wordChain');
  }, [openOverlay]);
  const handleStartWordChain = useCallback((mode: WordChainMode, solo: boolean) => {
    setWordChainReject(null);
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('wordchain:start', { mode, solo });
  }, []);
  const handleSubmitWordChain = useCallback((word: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('wordchain:submit', { word });
  }, []);
  const handleStopWordChain = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('wordchain:stop', {});
  }, []);
  const handleStartRace = useCallback((trackId: RaceTrackId, mode: 'solo' | 'multi') => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('race:start', { trackId, mode });
  }, []);
  const handleCancelRace = useCallback((trackId: RaceTrackId) => {
    setLocalRaceHud(null);
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('race:cancel', { trackId });
  }, []);
  const handleCheckpointReached = useCallback((nextIdx: number) => {
    setLocalRaceHud((prev) => (prev ? { ...prev, nextCheckpointIndex: nextIdx } : null));
  }, []);
  const handleRaceFinished = useCallback((trackId: RaceTrackId, raceId: string, timeMs: number) => {
    setLocalRaceHud(null);
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('race:finish', { trackId, raceId, timeMs });
  }, []);

  const handleTravelZone = useCallback(
    (targetZoneId: WorldZoneId) => {
      runZoneFadeTravel({ targetZoneId });
    },
    [runZoneFadeTravel]
  );

  const handleSamperinPlayer = useCallback(
    (targetPlayerId: string) => {
      const target = players.find((p) => p.id === targetPlayerId);
      runZoneFadeTravel({
        targetZoneId: target?.zoneId ?? 'apartment',
        targetPlayerId,
      });
    },
    [players, runZoneFadeTravel]
  );

  // Rooftop & Lounge Social Activity Handlers
  const handleOpenPomodoro = useCallback(() => openOverlay('pomodoro'), [openOverlay]);
  const handleOpenTelescope = useCallback(() => {
    soundManager.playTelescopeChime();
    if (socketRef.current?.connected) socketRef.current.emit('telescope:observe', {});
    openOverlay('telescope');
  }, [openOverlay]);
  const handleObserveTelescopeAgain = useCallback(() => {
    if (socketRef.current?.connected) socketRef.current.emit('telescope:observe', {});
  }, []);
  const handleOpenBbq = useCallback(() => openOverlay('bbq'), [openOverlay]);
  const handleOpenWhiteboard = useCallback(() => openOverlay('whiteboard'), [openOverlay]);
  const handleOpenMading = useCallback(() => openOverlay('mading'), [openOverlay]);
  const handleOpenWheel = useCallback(() => openOverlay('wheel'), [openOverlay]);
  const handleOpenPhotoFrame = useCallback(() => openOverlay('framedPhoto'), [openOverlay]);

  const handlePomodoroAction = useCallback(
    (action: 'start' | 'pause' | 'reset', minutes?: 15 | 25 | 50) => {
      if (!socketRef.current?.connected) return;
      socketRef.current.emit('pomodoro:action', { action, minutes });
    },
    []
  );

  const handleBbqGrill = useCallback((sourceItemId: 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung') => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('bbq:grill', { sourceItemId });
  }, []);

  const handleWhiteboardStroke = useCallback(
    (cells: Array<{ x: number; y: number; color: string }>) => {
      if (!socketRef.current?.connected || cells.length === 0) return;
      socketRef.current.emit('whiteboard:stroke', { cells });
    },
    []
  );

  const handleWhiteboardUndo = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('whiteboard:undo', {});
  }, []);

  const handleWhiteboardClear = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('whiteboard:clear', {});
  }, []);

  const handleMadingAdd = useCallback((text: string, color: MadingColor) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('mading:add', { text, color });
  }, []);

  const handleMadingDelete = useCallback((noteId: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('mading:delete', { noteId });
  }, []);

  const handleWheelSpin = useCallback(() => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('wheel:spin', {});
  }, []);

  const handleWheelUpdateOptions = useCallback((options: string[]) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('wheel:update_options', { options });
  }, []);

  const handleChallengeRps = useCallback(
    (targetPlayerId: string) => {
      if (!socketRef.current?.connected) return;
      soundManager.playUiPop();
      socketRef.current.emit('rps:challenge', { targetPlayerId });
      pushToast('✊ Mengirim ajakan Suit...');
    },
    [pushToast]
  );

  const handleRespondRps = useCallback((challengeId: string, accept: boolean) => {
    setRpsInvite(null);
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('rps:respond', { challengeId, accept });
  }, []);

  const handlePickRps = useCallback((matchId: string, choice: RpsChoice) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('rps:pick', { matchId, choice });
  }, []);

  const handleTimeoutRps = useCallback((matchId: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('rps:timeout', { matchId });
  }, []);

  // Mode Foto (📸): Sembunyikan HUD sesaat -> SFX shutter + flash putih -> tangkap PNG bersih!
  const handleTakePhoto = useCallback(() => {
    setActiveOverlay('none');
    setPhotoTaking(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        soundManager.playCameraShutter();
        setPhotoFlash(true);
        const snap = capturePhotoRef.current?.() ?? null;
        window.setTimeout(() => {
          setPhotoFlash(false);
          setPhotoTaking(false);
          if (snap) {
            setCapturedPhoto(snap);
            setActiveOverlay('photoPreview');
          }
        }, 180);
      });
    });
  }, []);

  const handleFramePhoto = useCallback((thumbJpeg: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('photo:frame', { dataUrl: thumbJpeg });
  }, []);

  const handleSendEmote = useCallback((emote: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('player:emote', { emote });
  }, []);

  const handleSendChat = useCallback((message: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('player:chat', { message });
  }, []);

  // --- Handlers Inventory, Kulkas 2 Arah, Kompor, Meja Makan, Wastafel, Kebun, Ayam, & Kolam Ikan ---
  const handleOpenFridge = useCallback(() => openOverlay('fridge'), [openOverlay]);
  const handleOpenStove = useCallback(() => openOverlay('cooking'), [openOverlay]);
  const handleOpenFishingBoard = useCallback(() => openOverlay('fishingRecord'), [openOverlay]);
  const handleOpenSeedPicker = useCallback(
    (plotId: number) => {
      setSeedPlotId(plotId);
      openOverlay('seed');
    },
    [openOverlay]
  );

  const handleHoldItem = useCallback((itemId: ItemId | null) => {
    if (!socketRef.current?.connected) return;
    soundManager.playTransferPop();
    socketRef.current.emit('inventory:hold', { itemId });
  }, []);

  const handleEatInventoryItem = useCallback((itemId: ItemId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('inventory:eat', { itemId });
  }, []);

  const handleDiscardInventoryItem = useCallback((itemId: ItemId, qty: number) => {
    if (!socketRef.current?.connected) return;
    soundManager.playTransferPop();
    socketRef.current.emit('inventory:discard', { itemId, qty });
  }, []);

  const handleFridgeDeposit = useCallback((itemId: ItemId, qty: number, all = false) => {
    if (!socketRef.current?.connected) return;
    soundManager.playTransferPop();
    socketRef.current.emit('fridge:deposit', { itemId, qty, all });
  }, []);

  const handleFridgeDepositAllRaw = useCallback(() => {
    if (!socketRef.current?.connected) return;
    soundManager.playTransferPop();
    socketRef.current.emit('fridge:deposit_raw', {});
  }, []);

  const handleFridgeWithdraw = useCallback((itemId: ItemId, qty: number, all = false) => {
    if (!socketRef.current?.connected) return;
    soundManager.playTransferPop();
    socketRef.current.emit('fridge:withdraw', { itemId, qty, all });
  }, []);

  const handlePlaceDishOnTableFromBag = useCallback((recipeId: TableDishId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('table:place', { recipeId, fromFridge: false });
  }, []);

  const handlePlaceDishOnTableFromFridge = useCallback((recipeId: RecipeId, dishUid: string) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('table:place', { recipeId, fromFridge: true, dishUid });
  }, []);

  const handleEatFromDiningTable = useCallback((slotIndex?: number) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('table:eat', { slotIndex });
  }, []);

  const handleWashSink = useCallback(() => {
    if (!socketRef.current?.connected) return;
    soundManager.playSinkWater();
    socketRef.current.emit('sink:wash', {});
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
    (recipeId: RecipeId) => {
      setCookingAnimTrigger({ nonce: Date.now(), active: false });
      if (!socketRef.current?.connected) return;
      socketRef.current.emit('kitchen:cook', { recipeId });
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
        <div className="modal-shell loading-modal-shell" style={{ ['--modal-max-w' as string]: '400px' }}>
          <div className="modal-shell-body loading-body">
            <div className="login-badge">DISCORD ACTIVITIES</div>
            <h1 className="pixel-title">APARTEMEN 8 PENGHUNI</h1>
            <p className="modal-shell-subtitle">Menghubungkan ke Discord Voice Channel...</p>
            <div className="loading-bar">
              <div className="loading-bar-fill" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        {kickedMessage && (
          <ModalShell
            title="👑 Dikeluarkan dari Apartemen"
            ariaLabel="Dikeluarkan oleh Admin"
            maxWidth={400}
            hideClose
            footer={
              <button
                type="button"
                className="ui-btn ui-btn-primary full-width"
                onClick={() => {
                  setKickedMessage(null);
                  if (discordSessionRef.current) {
                    const dc = discordSessionRef.current;
                    setSession({
                      runMode: 'discord',
                      roomId: dc.roomId,
                      nickname: dc.nickname,
                      discordUserId: dc.userId,
                    });
                  }
                }}
              >
                Kembali ke Pilih Slot
              </button>
            }
          >
            <p className="kicked-message-body">{kickedMessage}</p>
          </ModalShell>
        )}

        {sessionReplacedMessage && !kickedMessage && (
          <ModalShell
            title="📱 Sesi Dipindahkan ke Perangkat Lain"
            ariaLabel="Sesi Digantikan"
            maxWidth={420}
            hideClose
            footer={
              <button
                type="button"
                className="ui-btn ui-btn-primary full-width"
                onClick={() => {
                  setSessionReplacedMessage(null);
                  if (discordSessionRef.current) {
                    const dc = discordSessionRef.current;
                    setSession({
                      runMode: 'discord',
                      roomId: dc.roomId,
                      nickname: dc.nickname,
                      discordUserId: dc.userId,
                    });
                  }
                }}
              >
                🔄 Sambungkan Kembali di Sini
              </button>
            }
          >
            <p className="kicked-message-body">{sessionReplacedMessage}</p>
          </ModalShell>
        )}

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
            setLoginCustomizerOpen(true);
          }}
        />
        {loginCustomizerOpen && (
          <AvatarCustomizer
            avatar={avatar}
            occupiedSlots={occupiedSlots}
            selfId={null}
            slotError={slotError}
            onChange={handleAvatarChange}
            onClose={() => setLoginCustomizerOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className={`app-shell ${touchMode ? 'touch-mode' : ''}`}>
      {/* LAYER 1–5: Full-Viewport 2.5D Isometric Canvas + In-World Overlays */}
      <HangoutCanvas
        players={players}
        cats={cats}
        coLiving={coLiving}
        social={socialWorld}
        economy={economy}
        nature={nature}
        minigames={minigames}
        localRaceHud={localRaceHud}
        selfZoneId={selfZoneId}
        nightMarketOpen={nightMarketOpen}
        onScooter={onScooter}
        sparkleTrailEnabled={sparkleTrailEnabled}
        inventory={inventory}
        selfId={selfId}
        isAdmin={isAdmin}
        chatBubbles={chatBubbles}
        giftedStatuses={giftedStatuses}
        emotes={emotes}
        floatingTexts={floatingTexts}
        activeInteractions={activeInteractions}
        atmosphere={atmosphere}
        weather={weather}
        bgmPlaying={audioSettings.bgmEnabled && !audioSettings.muted}
        zoomMode={zoomMode}
        touchMode={touchMode}
        activeOverlay={activeOverlay}
        joystickVectorRef={joystickVectorRef}
        capturePhotoRef={capturePhotoRef}
        teleportNonce={teleportNonce}
        teleportTarget={teleportTarget}
        jumpCommandNonce={jumpCommandNonce}
        triggerActionNonce={triggerActionNonce}
        cancelWalkNonce={cancelWalkNonce}
        quickModeCommand={quickModeCommand}
        navigateZoneCommand={navigateZoneCommand}
        navigateRooftopCommand={navigateRooftopCommand}
        navigateStreetCommand={navigateStreetCommand}
        navigateBeachCommand={navigateBeachCommand}
        navigateForestCommand={navigateForestCommand}
        navigateNightMarketCommand={navigateNightMarketCommand}
        navigateCaveCommand={navigateCaveCommand}
        cookingAnimTrigger={cookingAnimTrigger}
        lastSkyEffectEvent={lastSkyEffectEvent}
        lastJumpEvent={lastJumpEvent}
        lastSocialEvent={lastSocialEvent}
        lastItemGiftedEvent={lastItemGiftedEvent}
        lastFedFriendEvent={lastFedFriendEvent}
        lastExpEvent={lastExpEvent}
        lastCatPetEvent={lastCatPetEvent}
        lastCoopFedEvent={lastCoopFedEvent}
        lastFishCaughtEvent={lastFishCaughtEvent}
        lastMusicNoteEvent={lastMusicNoteEvent}
        morningSkipBanner={morningSkipBanner}
        onActivePromptChange={setActivePrompt}
        onZoneChange={handleZoneChange}
        onOpenOverlay={openOverlay}
        onCloseOverlay={closeOverlay}
        onLocalMove={handleLocalMove}
        onAutoDismountScooter={handleAutoDismountScooter}
        onToggleScooterHotkey={handleToggleScooter}
        onLocalStateChange={handleLocalStateChange}
        onLocalJump={handleLocalJump}
        onTriggerInteract={handleTriggerInteract}
        onTriggerSocial={handleTriggerSocial}
        onChallengeRps={handleChallengeRps}
        onOpenSocialItemPicker={handleOpenSocialItemPicker}
        onAdminKick={handleAdminKick}
        onPetCat={handlePetCat}
        onOpenFridge={handleOpenFridge}
        onOpenStove={handleOpenStove}
        onWashSink={handleWashSink}
        onEatDiningTable={handleEatFromDiningTable}
        onPlaceHeldOnTable={handlePlaceDishOnTableFromBag}
        onOpenFishingBoard={handleOpenFishingBoard}
        onOpenSeedPicker={handleOpenSeedPicker}
        onWaterPlot={handleWaterPlot}
        onHarvestPlot={handleHarvestPlot}
        onFeedCoop={handleFeedCoop}
        onCollectEggs={handleCollectEggs}
        onFinishFishing={handleFinishFishing}
        onShowerComplete={handleShowerComplete}
        onTravelZone={handleTravelZone}
        onOpenPomodoro={handleOpenPomodoro}
        onOpenTelescope={handleOpenTelescope}
        onOpenBbq={handleOpenBbq}
        onOpenWhiteboard={handleOpenWhiteboard}
        onOpenMading={handleOpenMading}
        onOpenWheel={handleOpenWheel}
        onOpenPhotoFrame={handleOpenPhotoFrame}
        onOpenShippingBin={handleOpenShippingBin}
        onOpenDecorShop={handleOpenDecorShop}
        onOpenRoomDecor={handleOpenRoomDecor}
        onOpenAquarium={handleOpenAquarium}
        onOpenMinimarket={handleOpenMinimarket}
        onOpenClawMachine={handleOpenClawMachine}
        onForageSpot={handleForageSpot}
        onCatchFirefly={handleCatchFirefly}
        onBoardBeachBoat={handleBoardBeachBoat}
        onLeaveBeachBoat={handleLeaveBeachBoat}
        onMoveBeachBoat={handleMoveBeachBoat}
        onOnsenComplete={handleOnsenComplete}
        onOpenNightMarketSnacks={handleOpenNightMarketSnacks}
        onOpenRingToss={handleOpenRingToss}
        onOpenFireworksShop={handleOpenFireworksShop}
        onDiscoverCrystalCave={handleDiscoverCrystalCave}
        onOpenHideSeek={handleOpenHideSeek}
        onCatchHideSeek={handleCatchHideSeek}
        onOpenRace={handleOpenRace}
        onOpenWordChain={handleOpenWordChain}
        onPlayBandNote={handlePlayBandNote}
        onCheckpointReached={handleCheckpointReached}
        onRaceFinished={handleRaceFinished}
        onNotify={pushToast}
      />

      {/* ARSITEKTUR HUD 6 ZONA (Full-Viewport Flex/Grid, Zero Overlap!) */}
      <HudOverlay
        runMode={session.runMode}
        connected={connected}
        players={players}
        selfId={selfId}
        selfZoneId={selfZoneId}
        selfSlot={selfSlot}
        selfLevel={selfLevel}
        selfExp={selfExp}
        selfCoins={selfCoins}
        selfHunger={selfHunger}
        selfHygiene={selfHygiene}
        onScooter={onScooter}
        canUseScooter={canUseScooter}
        currentState={currentState}
        isSeated={Boolean(selfPlayer?.seatId)}
        canJump={currentState !== 'sleep'}
        isAdmin={isAdmin}
        inventoryCount={inventory.length}
        atmosphere={atmosphere}
        weather={weather}
        audioSettings={audioSettings}
        bgmPlaying={audioSettings.bgmEnabled && !audioSettings.muted}
        zoomMode={zoomMode}
        touchMode={touchMode}
        photoTaking={photoTaking}
        isMicSimulated={isMicSimulated}
        selfSpeaking={selfSpeaking}
        viewportSize={viewportSize}
        activeOverlay={activeOverlay}
        desktopMinimapOpen={desktopMinimapOpen}
        activePrompt={activePrompt}
        currentZoneId={currentZoneId}
        special={special}
        nightMarketOpen={nightMarketOpen}
        minigames={minigames}
        activeBandInstrument={activeBandInstrument}
        localRaceHud={localRaceHud}
        zoneBanner={zoneBanner}
        sleepVote={sleepVote}
        sleepCountdownSecs={sleepCountdownSecs}
        rpsInvite={rpsInvite}
        toasts={toasts}
        joystickVectorRef={joystickVectorRef}
        onJoystickStart={() => {
          setCancelWalkNonce((n) => n + 1);
          if (activeOverlay !== 'none') closeOverlay();
        }}
        onTriggerAction={() => setTriggerActionNonce((n) => n + 1)}
        onJump={() => setJumpCommandNonce((n) => n + 1)}
        onSelectMode={handleSelectQuickMode}
        onSendEmote={handleSendEmote}
        onSendChat={handleSendChat}
        onToggleOverlay={toggleOverlay}
        onCloseOverlay={closeOverlay}
        onToggleDesktopMinimap={() => setDesktopMinimapOpen((p) => !p)}
        onNavigateZone={handleNavigateZone}
        onNavigateRooftopSpot={handleNavigateRooftopSpot}
        onNavigateStreetSpot={handleNavigateStreetSpot}
        onNavigateBeachSpot={handleNavigateBeachSpot}
        onNavigateForestSpot={handleNavigateForestSpot}
        onNavigateNightMarketSpot={handleNavigateNightMarketSpot}
        onNavigateCaveSpot={handleNavigateCaveSpot}
        onTravelZone={handleTravelZone}
        onSamperinPlayer={handleSamperinPlayer}
        onRespondRps={handleRespondRps}
        onTakePhoto={handleTakePhoto}
        onToggleScooter={handleToggleScooter}
        onToggleMute={() => handleChangeAudioSettings({ muted: !audioSettings.muted })}
        onToggleZoom={handleToggleZoom}
        onToggleSimMic={handleToggleSimMic}
        onToggleWeather={handleToggleWeather}
        onToggleBgm={handleToggleBgm}
        onStopHideSeek={handleStopHideSeek}
        onCancelRace={handleCancelRace}
        onPlayBandNote={handlePlayBandNote}
      />

      {/* SINGLE ACTIVE UI MANAGER: Hanya 1 Modal Aktif Kapan Pun (Universal ModalShell!) */}
      {activeOverlay === 'inventory' && (
        <InventoryModal
          inventory={inventory}
          heldItem={selfPlayer?.heldItem ?? null}
          nearDiningTable={nearDiningTable}
          canUseOutdoorToy={canUseOutdoorToy}
          selfHunger={selfHunger}
          onHold={handleHoldItem}
          onEat={handleEatInventoryItem}
          onPlaceOnTable={handlePlaceDishOnTableFromBag}
          onUseOutdoorToy={handleUseOutdoorToy}
          onDiscard={handleDiscardInventoryItem}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'fridge' && coLiving && (
        <FridgeModal
          inventory={inventory}
          fridge={coLiving.fridge}
          selfHunger={selfHunger}
          nearDiningTable={nearDiningTable}
          isPortraitNarrow={isPortraitNarrow}
          onDeposit={handleFridgeDeposit}
          onDepositAllRaw={handleFridgeDepositAllRaw}
          onWithdraw={handleFridgeWithdraw}
          onEatDish={handleEatFridgeDish}
          onPlaceFridgeDishOnTable={handlePlaceDishOnTableFromFridge}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'cooking' && coLiving && (
        <CookingModal
          inventory={inventory}
          fridge={coLiving.fridge}
          selfLevel={selfLevel}
          onStartCookingAnim={() => setCookingAnimTrigger({ nonce: Date.now(), active: true })}
          onCancelCookingAnim={() => setCookingAnimTrigger({ nonce: Date.now(), active: false })}
          onFinishCook={handleFinishCook}
          onEatFromBag={handleEatInventoryItem}
          onPlaceOnTableFromBag={handlePlaceDishOnTableFromBag}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'fishingRecord' && coLiving && (
        <FishingRecordsModal
          records={coLiving.fishingRecords ?? []}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'seed' && (
        <SeedPickerModal
          plotId={seedPlotId}
          onPlant={handlePlantPlot}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'socialPicker' && socialPickerTarget && (
        <SocialItemPickerModal
          mode={socialPickerTarget.mode}
          targetNickname={socialPickerTarget.target.nickname}
          inventory={inventory}
          onPickItem={(itemId) => {
            if (!socketRef.current?.connected) return;
            if (socialPickerTarget.mode === 'feed') {
              socketRef.current.emit('player:feed_player', {
                targetPlayerId: socialPickerTarget.target.id,
                itemId,
              });
            } else {
              socketRef.current.emit('player:give_item', {
                targetPlayerId: socialPickerTarget.target.id,
                itemId,
              });
            }
          }}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'avatar' && (
        <AvatarCustomizer
          avatar={avatar}
          occupiedSlots={occupiedSlots}
          selfId={selfId}
          selfLevel={selfLevel}
          isOwnerAdmin={isOwnerAdmin}
          slotError={slotError}
          onChange={handleAvatarChange}
          onOpenLevelRewards={handleOpenLevelRewards}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'settings' && (
        <SettingsModal
          runMode={session.runMode}
          roomId={session.roomId}
          discordUserId={session.discordUserId}
          players={players}
          selfId={selfId}
          isAdmin={isAdmin}
          touchMode={touchMode}
          touchControlsMode={touchControlsMode}
          audioSettings={audioSettings}
          timeOverride={timeOverride}
          weather={weather}
          zoomMode={zoomMode}
          selfLevel={selfLevel}
          sparkleTrailEnabled={sparkleTrailEnabled}
          onChangeTouchControlsMode={handleChangeTouchControlsMode}
          onChangeAudioSettings={handleChangeAudioSettings}
          onChangeTimeOverride={setTimeOverride}
          onToggleWeather={handleToggleWeather}
          onToggleZoom={handleToggleZoom}
          onToggleSparkleTrail={handleToggleSparkleTrail}
          onOpenLevelRewards={handleOpenLevelRewards}
          onLeaveRoom={session.runMode === 'local' ? () => setSession(null) : undefined}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'admin' && isAdmin && (
        <AdminModal
          players={players}
          selfId={selfId}
          selfSlot={selfSlot}
          isOwnerAdmin={isOwnerAdmin}
          special={special}
          nightMarketOpen={nightMarketOpen}
          onToggleAdminNightMarket={handleToggleAdminNightMarket}
          onAdminKick={handleAdminKick}
          onReclaimIlkom1={handleReclaimIlkom1}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'minimapMobile' && (
        <MinimapModal
          players={players}
          selfId={selfId}
          selfZoneId={selfZoneId}
          currentZoneId={currentZoneId}
          special={special}
          nightMarketOpen={nightMarketOpen}
          hideOtherPlayers={Boolean(minigames.hideSeek?.active)}
          onNavigateZone={handleNavigateZone}
          onNavigateRooftopSpot={handleNavigateRooftopSpot}
          onNavigateStreetSpot={handleNavigateStreetSpot}
          onNavigateBeachSpot={handleNavigateBeachSpot}
          onNavigateForestSpot={handleNavigateForestSpot}
          onNavigateNightMarketSpot={handleNavigateNightMarketSpot}
          onNavigateCaveSpot={handleNavigateCaveSpot}
          onTravelZone={handleTravelZone}
          onSamperinPlayer={handleSamperinPlayer}
          onClose={closeOverlay}
        />
      )}

      {/* MODAL ROOFTOP & 4 AKTIVITAS SOSIAL RUANG TENGAH (Universal ModalShell!) */}
      {activeOverlay === 'pomodoro' && socialWorld && (
        <PomodoroModal
          pomodoro={socialWorld.pomodoro}
          onAction={handlePomodoroAction}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'telescope' && (
        <TelescopeModal
          onObserveAgain={handleObserveTelescopeAgain}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'bbq' && (
        <BbqModal
          inventory={inventory}
          onGrill={handleBbqGrill}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'whiteboard' && socialWorld && (
        <WhiteboardModal
          grid={socialWorld.whiteboardGrid}
          gartic={minigames.gartic}
          garticSecretWord={garticSecretWord}
          selfId={selfId}
          isAdmin={isAdmin}
          playersCount={players.length}
          onStroke={handleWhiteboardStroke}
          onUndo={handleWhiteboardUndo}
          onClear={handleWhiteboardClear}
          onStartGartic={handleStartGartic}
          onGuessGartic={handleGuessGartic}
          onStopGartic={handleStopGartic}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'hideSeek' && (
        <HideSeekModal
          hideSeek={minigames.hideSeek}
          selfId={selfId}
          isAdmin={isAdmin}
          playersCount={players.length}
          onStart={handleStartHideSeek}
          onStop={handleStopHideSeek}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'race' && (
        <RaceModal
          trackId={activeRaceModalTrack}
          leaderboard={minigames.raceLeaderboards[activeRaceModalTrack] ?? []}
          activeRace={minigames.activeRaces[activeRaceModalTrack] ?? null}
          selfId={selfId}
          selfLevel={selfLevel}
          nearbyRacersCount={nearbyRacersCount}
          onStartRace={handleStartRace}
          onCancelRace={handleCancelRace}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'wordChain' && (
        <WordChainModal
          wordChain={minigames.wordChain ?? null}
          records={minigames.wordChainRecords ?? []}
          selfId={selfId}
          isAdmin={isAdmin}
          playersCount={players.length}
          rejectNotice={wordChainReject}
          onStart={handleStartWordChain}
          onSubmitWord={handleSubmitWordChain}
          onStop={handleStopWordChain}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'mading' && socialWorld && (
        <MadingModal
          notes={socialWorld.mading}
          selfSlot={selfPlayer?.avatar.slot ?? avatar.slot}
          onAddNote={handleMadingAdd}
          onDeleteNote={handleMadingDelete}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'wheel' && socialWorld && (
        <SpinWheelModal
          wheel={socialWorld.wheel}
          onSpin={handleWheelSpin}
          onUpdateOptions={handleWheelUpdateOptions}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'photoPreview' && capturedPhoto && (
        <PhotoPreviewModal
          fullPng={capturedPhoto.fullPng}
          thumbJpeg={capturedPhoto.thumbJpeg}
          gameDay={computedClock.gameDay}
          runMode={session.runMode}
          takenBy={selfPlayer?.nickname ?? session.nickname}
          onOpenExternalLink={discordSessionRef.current?.openExternalLink}
          onNotify={pushToast}
          onFramePhoto={handleFramePhoto}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'framedPhoto' && (
        <FramedPhotoModal
          framedPhoto={socialWorld?.framedPhoto ?? null}
          runMode={session.runMode}
          onOpenExternalLink={discordSessionRef.current?.openExternalLink}
          onNotify={pushToast}
          onTakePhoto={handleTakePhoto}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'rps' && rpsMatch && (
        <RpsMatchModal
          match={rpsMatch}
          onPick={handlePickRps}
          onTimeout={handleTimeoutRps}
          onClose={() => {
            setRpsMatch(null);
            closeOverlay();
          }}
        />
      )}

      {/* MODAL EKONOMI KOIN, JALAN KOMPLEKS, HIAS KAMAR, AKUARIUM, MESIN CAPIT, & REWARD LEVEL */}
      {activeOverlay === 'shippingBin' && (
        <ShippingBinModal
          inventory={inventory}
          coins={selfCoins}
          onSellItem={handleSellItem}
          onSellAllProduce={handleSellAllProduce}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'decorShop' && (
        <DecorShopModal
          coins={selfCoins}
          ownedDecor={economy?.ownedDecor?.[selfSlot] ?? []}
          onBuyDecor={handleBuyDecor}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'roomDecor' && economy && (
        <RoomDecorModal
          slotId={selfSlot}
          economy={economy}
          inventory={inventory}
          onSetDecor={handleSetRoomDecor}
          onOpenAquarium={() => handleOpenAquarium(selfSlot)}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'aquarium' && (
        <AquariumModal
          ownerSlot={aquariumOwnerSlot}
          isOwner={aquariumOwnerSlot === selfSlot}
          fishes={economy?.aquariums?.[aquariumOwnerSlot] ?? []}
          inventory={inventory}
          onAddFish={handleAddAquariumFish}
          onRemoveFish={handleRemoveAquariumFish}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'minimarket' && (
        <MinimarketModal
          coins={selfCoins}
          inventory={inventory}
          onBuyGrocery={handleBuyGrocery}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'clawMachine' && (
        <ClawMachineModal
          coins={selfCoins}
          sessionId={clawSessionId}
          lastResult={clawResult}
          onStartClaw={handleStartClaw}
          onGrabClaw={handleGrabClaw}
          onClose={() => {
            setClawSessionId(null);
            closeOverlay();
          }}
        />
      )}

      {activeOverlay === 'levelRewards' && (
        <LevelRewardsModal
          level={selfLevel}
          exp={selfExp}
          coins={selfCoins}
          sparkleTrailEnabled={sparkleTrailEnabled}
          onToggleSparkleTrail={handleToggleSparkleTrail}
          onClose={closeOverlay}
        />
      )}

      {/* MODAL PASAR MALAM (JAJANAN, LEMPAR GELANG, KEMBANG API & LENTERA) */}
      {activeOverlay === 'nightMarketSnacks' && (
        <NightMarketSnacksModal
          coins={selfCoins}
          inventory={inventory}
          onBuySnack={handleBuyNightMarketSnack}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'fireworksShop' && (
        <FireworksShopModal
          coins={selfCoins}
          inventory={inventory}
          onBuyToy={handleBuyNightMarketToy}
          onClose={closeOverlay}
        />
      )}

      {activeOverlay === 'ringToss' && (
        <RingTossModal
          coins={selfCoins}
          sessionId={ringTossSessionId}
          lastResult={ringTossResult}
          onStartRingToss={handleStartRingToss}
          onThrowRingToss={handleThrowRingToss}
          onClose={() => {
            setRingTossSessionId(null);
            closeOverlay();
          }}
        />
      )}

      {/* Transisi Fade Halus 250ms Pindah Zona & Flash Kamera Mode Foto */}
      <div
        className={`zone-fade-overlay ${zoneTransitioning ? 'active' : ''}`}
        aria-hidden="true"
      />
      <div
        className={`camera-flash-overlay ${photoFlash ? 'active' : ''}`}
        aria-hidden="true"
      />
    </div>
  );
}
