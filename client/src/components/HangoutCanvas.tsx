import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import {
  BED_LIST,
  BED_SPOTS,
  CAMERA_VIEW_CLOSEUP,
  CAMERA_VIEW_NORMAL,
  CAMPFIRE_POS,
  COOP_PROPS,
  CROP_DEFS,
  findBedAtGrid,
  findClickableSpotAtGrid,
  findNearestInteractable,
  findStationAtGrid,
  FISH_POND_PROP,
  GARDEN_PLOTS,
  getDistanceToPool,
  getFloorSurfaceAtGrid,
  getZoneAtGrid,
  INDOOR_ROOM_IDS,
  isBlockedGrid,
  isInPoolWater,
  isPointNearRadio,
  isRadioAtGrid,
  KITCHEN_PROPS,
  MAJOR_GIFT_ITEMS,
  MAP_ZONES,
  pickBestSeat,
  RADIO_PROP,
  ROOM_HEIGHT,
  ROOM_STATIONS,
  ROOM_WIDTH,
  SCREEN_MOVE_SPEED,
  SHOWER_BOOTHS,
  SLOTS,
  SPRITE_HEIGHT,
  STATION_LIST,
  SWIM_SPEED_MULTIPLIER,
  TILE_H,
  TILE_W,
} from '../config/roomLayout';
import type { DayNightAtmosphere } from '../engine/dayNight';
import { gridToIso, isoToGrid } from '../engine/isoPrimitives';
import {
  resolveOverlayCollisions,
  type OverlayLayoutItem,
  type OverlaySubBox,
} from '../engine/overlayLayout';
import { ParticleSystem } from '../engine/particles';
import { findAStarPath } from '../engine/pathfinding';
import {
  renderApartmentWorldFrame,
  type ClickMarker,
  type RenderableCat,
  type RenderableChicken,
  type RenderablePlayer,
} from '../engine/roomRenderer';
import { soundManager } from '../engine/soundManager';
import type {
  CatPettedEvent,
  CoopFedEvent,
  FishCaughtEvent,
  PlayerSocialEvent,
} from '../services/socket';
import type {
  ActiveInteraction,
  CameraZoomMode,
  CatId,
  CatState,
  CharacterState,
  ChatBubble,
  CoLivingState,
  Direction,
  FloatingEmote,
  GiftedStatus,
  GridBox,
  MapZoneId,
  PlayerState,
  QuickMode,
  SlotId,
  SocialActionKind,
  WeatherMode,
} from '../types';
import { MinimapRadar } from './MinimapRadar';
import { MobileTouchControls, type JoystickVector } from './MobileTouchControls';

export interface QuickModeCommand {
  id: number;
  mode: QuickMode;
}

export type ContextActionTarget =
  | { kind: 'station'; id: SlotId; label: string; icon: string; color: string }
  | { kind: 'bed'; id: SlotId; label: string; icon: string; color: string; isWake: boolean }
  | { kind: 'cat'; id: CatId; name: string; label: string; icon: string; color: string }
  | { kind: 'radio'; id: 'radio'; label: string; icon: string; color: string }
  | { kind: 'fridge'; id: 'fridge'; label: string; icon: string; color: string }
  | { kind: 'stove'; id: 'stove'; label: string; icon: string; color: string }
  | { kind: 'shower'; id: 'shower_1' | 'shower_2'; label: string; icon: string; color: string }
  | {
      kind: 'garden';
      id: number;
      action: 'plant' | 'water' | 'harvest' | 'growing';
      label: string;
      icon: string;
      color: string;
    }
  | { kind: 'coop_feed'; id: 'coop_feed'; label: string; icon: string; color: string }
  | { kind: 'coop_nest'; id: 'coop_nest'; eggs: number; label: string; icon: string; color: string }
  | {
      kind: 'fish_pond';
      id: 'fish_pond';
      phase: 'idle' | 'casting' | 'bite';
      label: string;
      icon: string;
      color: string;
    }
  | { kind: 'player'; id: string; nickname: string; label: string; icon: string; color: string };

interface HangoutCanvasProps {
  players: PlayerState[];
  cats: CatState[];
  coLiving: CoLivingState | null;
  selfId: string | null;
  chatBubbles: Map<string, ChatBubble>;
  giftedStatuses: Map<string, GiftedStatus>;
  emotes: FloatingEmote[];
  activeInteractions: ActiveInteraction[];
  atmosphere: DayNightAtmosphere;
  weather: WeatherMode;
  bgmPlaying: boolean;
  zoomMode: CameraZoomMode;
  touchMode: boolean;
  teleportNonce: number;
  quickModeCommand: QuickModeCommand | null;
  cookingAnimTrigger: { nonce: number; active: boolean } | null;
  lastJumpEvent: { nonce: number; playerId: string } | null;
  lastSocialEvent: (PlayerSocialEvent & { nonce: number }) | null;
  lastCatPetEvent: (CatPettedEvent & { nonce: number }) | null;
  lastCoopFedEvent: (CoopFedEvent & { nonce: number }) | null;
  lastFishCaughtEvent: (FishCaughtEvent & { nonce: number }) | null;
  roomNotice: string | null;
  onLocalMove: (
    gx: number,
    gy: number,
    direction: Direction,
    state: CharacterState,
    sleepBedId?: SlotId | null
  ) => void;
  onLocalStateChange: (state: CharacterState) => void;
  onLocalJump: () => void;
  onTriggerInteract: (stationId: SlotId, gx: number, gy: number, direction: Direction) => void;
  onTriggerSocial: (kind: SocialActionKind, targetPlayerId: string) => void;
  onPetCat: (catId: CatId) => void;
  onToggleWeather: () => void;
  onToggleBgm: () => void;
  onSendEmote: (emote: string) => void;
  onOpenFridge: () => void;
  onOpenStove: () => void;
  onOpenSeedPicker: (plotId: number) => void;
  onWaterPlot: (plotId: number) => void;
  onHarvestPlot: (plotId: number) => void;
  onFeedCoop: () => void;
  onCollectEggs: () => void;
  onFinishFishing: () => void;
  onShowerComplete: () => void;
}

interface WalkPlan {
  waypoints: Array<{ gx: number; gy: number }>;
  arrivalMode?: 'mode_chat' | 'mode_phone' | 'mode_relax';
  arrivalDirection?: Direction;
  arrivalInteractStation?: SlotId;
  arrivalSleepBed?: SlotId;
  arrivalOpenRadio?: boolean;
  arrivalPetCat?: CatId;
  arrivalOpenFridge?: boolean;
  arrivalOpenStove?: boolean;
  arrivalShowerId?: 'shower_1' | 'shower_2';
  arrivalGardenPlotId?: number;
  arrivalCoopAction?: 'feed' | 'collect';
  arrivalFishPond?: boolean;
}

interface CameraState {
  x: number;
  y: number;
  w: number;
  h: number;
  initialized: boolean;
}

const NETWORK_SYNC_INTERVAL_MS = 55;
const JUMP_VELOCITY = 114;
const JUMP_GRAVITY = 385;
const CAT_MOVE_SPEED = 44;
const CAM_CENTER_BOUNDS = {
  minX: -480,
  maxX: 480,
  minY: 115,
  maxY: 575,
};

function screenDeltaToIsoDir(sx: number, sy: number, prev: Direction): Direction {
  if (Math.abs(sx) < 0.001 && Math.abs(sy) < 0.001) return prev;
  if (sy >= -0.05) {
    return sx >= 0 ? 'down_right' : 'down_left';
  }
  return sx >= 0 ? 'up_right' : 'up_left';
}

export function HangoutCanvas({
  players,
  cats,
  coLiving,
  selfId,
  chatBubbles,
  giftedStatuses,
  emotes,
  activeInteractions,
  atmosphere,
  weather,
  bgmPlaying,
  zoomMode,
  touchMode,
  teleportNonce,
  quickModeCommand,
  cookingAnimTrigger,
  lastJumpEvent,
  lastSocialEvent,
  lastCatPetEvent,
  lastCoopFedEvent,
  lastFishCaughtEvent,
  roomNotice,
  onLocalMove,
  onLocalStateChange,
  onLocalJump,
  onTriggerInteract,
  onTriggerSocial,
  onPetCat,
  onToggleWeather,
  onToggleBgm,
  onSendEmote,
  onOpenFridge,
  onOpenStove,
  onOpenSeedPicker,
  onWaterPlot,
  onHarvestPlot,
  onFeedCoop,
  onCollectEggs,
  onFinishFishing,
  onShowerComplete,
}: HangoutCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ParticleSystem | null>(null);

  const playerOverlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const smoothOverlayOffsetYRef = useRef<Map<string, number>>(new Map());
  const emoteOverlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const promptOverlayRef = useRef<HTMLDivElement | null>(null);

  const joystickVectorRef = useRef<JoystickVector>({ sx: 0, sy: 0 });
  const canvasPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const suppressNextCanvasClickRef = useRef<boolean>(false);
  const lastStageWidthRef = useRef<number>(0);
  const footstepTimerRef = useRef<number>(0);
  const viewDimsRef = useRef<{ w: number; h: number }>({
    w: CAMERA_VIEW_NORMAL.w,
    h: CAMERA_VIEW_NORMAL.h,
  });

  const renderPlayersRef = useRef<Map<string, RenderablePlayer>>(new Map());
  const renderCatsRef = useRef<Map<CatId, RenderableCat>>(new Map());
  const renderChickensRef = useRef<Map<string, RenderableChicken>>(new Map());
  const catPathsRef = useRef<Map<CatId, Array<{ gx: number; gy: number }>>>(new Map());
  const coLivingRef = useRef<CoLivingState | null>(coLiving);
  const selfIdRef = useRef<string | null>(selfId);
  const emotesRef = useRef<FloatingEmote[]>(emotes);
  const activeInteractionsRef = useRef<ActiveInteraction[]>(activeInteractions);
  const atmosphereRef = useRef<DayNightAtmosphere>(atmosphere);
  const weatherRef = useRef<WeatherMode>(weather);
  const bgmPlayingRef = useRef<boolean>(bgmPlaying);
  const zoomModeRef = useRef<CameraZoomMode>(zoomMode);

  // State internal untuk animasi Mandi (3 dtk) & Mancing (cast -> bite -> reel)
  const showerEndTimeRef = useRef<number>(0);
  const fishingPhaseRef = useRef<'idle' | 'casting' | 'bite'>('idle');
  const fishingBiteAtRef = useRef<number>(0);
  const fishingAutoReelAtRef = useRef<number>(0);
  const chickenCluckTimerRef = useRef<number>(6);

  const cameraRef = useRef<CameraState>({
    x: -240,
    y: 120,
    w: CAMERA_VIEW_NORMAL.w,
    h: CAMERA_VIEW_NORMAL.h,
    initialized: false,
  });

  const roomDimRef = useRef<Record<MapZoneId, number>>({
    ilkom_1: 0.3,
    ilkom_2: 0.3,
    ilkom_3: 0.3,
    kedokteran: 0.3,
    biologi: 0.3,
    farmasi: 0.3,
    geografi: 0.3,
    bahasa_inggris: 0.3,
    lounge: 0.12,
    kitchen: 0.16,
    bathroom: 0.16,
    terrace: 0,
    pool: 0,
    garden: 0,
    farm: 0,
    coop: 0,
    fish_pond: 0,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const walkPlanRef = useRef<WalkPlan | null>(null);
  const clickMarkerRef = useRef<ClickMarker | null>(null);
  const hoveredTargetRef = useRef<ContextActionTarget | null>(null);
  const nearbyTargetRef = useRef<ContextActionTarget | null>(null);
  const currentZoneRef = useRef<MapZoneId | null>(null);
  const lastNetSyncRef = useRef<number>(0);
  const lastReportedStateRef = useRef<CharacterState>('idle');

  const onLocalMoveRef = useRef(onLocalMove);
  const onLocalStateChangeRef = useRef(onLocalStateChange);
  const onLocalJumpRef = useRef(onLocalJump);
  const onTriggerInteractRef = useRef(onTriggerInteract);
  const onPetCatRef = useRef(onPetCat);
  const onOpenFridgeRef = useRef(onOpenFridge);
  const onOpenStoveRef = useRef(onOpenStove);
  const onOpenSeedPickerRef = useRef(onOpenSeedPicker);
  const onWaterPlotRef = useRef(onWaterPlot);
  const onHarvestPlotRef = useRef(onHarvestPlot);
  const onFeedCoopRef = useRef(onFeedCoop);
  const onCollectEggsRef = useRef(onCollectEggs);
  const onFinishFishingRef = useRef(onFinishFishing);
  const onShowerCompleteRef = useRef(onShowerComplete);
  onLocalMoveRef.current = onLocalMove;
  onLocalStateChangeRef.current = onLocalStateChange;
  onLocalJumpRef.current = onLocalJump;
  onTriggerInteractRef.current = onTriggerInteract;
  onPetCatRef.current = onPetCat;
  onOpenFridgeRef.current = onOpenFridge;
  onOpenStoveRef.current = onOpenStove;
  onOpenSeedPickerRef.current = onOpenSeedPicker;
  onWaterPlotRef.current = onWaterPlot;
  onHarvestPlotRef.current = onHarvestPlot;
  onFeedCoopRef.current = onFeedCoop;
  onCollectEggsRef.current = onCollectEggs;
  onFinishFishingRef.current = onFinishFishing;
  onShowerCompleteRef.current = onShowerComplete;
  coLivingRef.current = coLiving;

  const [stageLayout, setStageLayout] = useState<{
    width: number;
    height: number;
    isPortrait: boolean;
    camW: number;
    camH: number;
  } | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<ContextActionTarget | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<ContextActionTarget | null>(null);
  const [selectedSocialPlayerId, setSelectedSocialPlayerId] = useState<string | null>(null);
  const [showRadioPanel, setShowRadioPanel] = useState(false);
  const [currentZoneId, setCurrentZoneId] = useState<MapZoneId | null>(null);
  const [zoneBanner, setZoneBanner] = useState<{ label: string; icon: string; color: string } | null>(
    null
  );
  const bannerTimerRef = useRef<number | null>(null);

  selfIdRef.current = selfId;
  emotesRef.current = emotes;
  activeInteractionsRef.current = activeInteractions;
  atmosphereRef.current = atmosphere;
  weatherRef.current = weather;
  bgmPlayingRef.current = bgmPlaying;
  zoomModeRef.current = zoomMode;

  const baseLandscapeDims = zoomMode === 'closeup' ? CAMERA_VIEW_CLOSEUP : CAMERA_VIEW_NORMAL;
  const viewDims = stageLayout
    ? { w: stageLayout.camW, h: stageLayout.camH }
    : baseLandscapeDims;
  viewDimsRef.current = viewDims;
  const activePrompt = hoveredTarget ?? nearbyTarget;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = (allowDuringInput = false) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Kunci rasio/skala canvas saat keyboard virtual HP terbuka (tinggi menyusut tapi lebar sama)
      const activeEl = document.activeElement;
      const isTextInputFocused =
        activeEl instanceof HTMLElement &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
      if (
        !allowDuringInput &&
        isTextInputFocused &&
        lastStageWidthRef.current > 0 &&
        Math.abs(rect.width - lastStageWidthRef.current) < 4
      ) {
        return;
      }

      lastStageWidthRef.current = rect.width;
      const isPortrait = rect.height > rect.width * 1.04;

      if (isPortrait) {
        // Mode Portrait: isi penuh viewport dan perbesar sedikit skala kamera agar karakter tetap besar & jelas
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        const camH = zoomModeRef.current === 'closeup' ? 228 : 312;
        const camW = Math.max(148, Math.min(340, Math.round(camH * (w / h))));
        setStageLayout({ width: w, height: h, isPortrait: true, camW, camH });
      } else {
        // Mode Landscape (PC & HP Landscape): rasio 16:9 tajam 480x270 (atau 288x162 Close-Up)
        const ratio = ROOM_WIDTH / ROOM_HEIGHT;
        let w = rect.width;
        let h = w / ratio;
        if (h > rect.height) {
          h = rect.height;
          w = h * ratio;
        }
        const dims = zoomModeRef.current === 'closeup' ? CAMERA_VIEW_CLOSEUP : CAMERA_VIEW_NORMAL;
        setStageLayout({
          width: Math.floor(w),
          height: Math.floor(h),
          isPortrait: false,
          camW: dims.w,
          camH: dims.h,
        });
      }
    };

    updateSize(true);
    const ro = new ResizeObserver(() => updateSize(false));
    ro.observe(el);

    const handleFocusOut = () => {
      window.setTimeout(() => updateSize(true), 120);
    };
    window.addEventListener('focusout', handleFocusOut);
    return () => {
      ro.disconnect();
      window.removeEventListener('focusout', handleFocusOut);
    };
  }, [zoomMode]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  // Sinkronkan daftar pemain & posisi teleport saat ganti slot kamar
  useEffect(() => {
    const map = renderPlayersRef.current;
    const incomingIds = new Set<string>();

    for (const p of players) {
      incomingIds.add(p.id);
      const existing = map.get(p.id);
      if (!existing) {
        map.set(p.id, {
          ...p,
          renderGx: p.x,
          renderGy: p.y,
          z: 0,
          vz: 0,
          wasInPool: isInPoolWater(p.x, p.y),
          pokeShakeUntil: 0,
          animTime: Math.random() * 5,
          speakBouncePx: 0,
        });
      } else {
        const isSelf = p.id === selfId;
        existing.nickname = p.nickname;
        existing.avatar = p.avatar;
        existing.isSpeaking = p.isSpeaking;
        existing.discordUserId = p.discordUserId;
        existing.heldItemId = p.heldItemId ?? null;
        existing.hunger = p.hunger ?? existing.hunger ?? 85;
        existing.hygiene = p.hygiene ?? existing.hygiene ?? 85;

        if (!isSelf) {
          existing.x = p.x;
          existing.y = p.y;
          existing.direction = p.direction;
          existing.state = p.state;
          existing.sleepBedId = p.sleepBedId ?? null;
        } else if (p.state.startsWith('interact_')) {
          existing.state = p.state;
          existing.direction = p.direction;
        }
      }
    }

    for (const id of map.keys()) {
      if (!incomingIds.has(id)) map.delete(id);
    }
  }, [players, selfId]);

  // Sinkronkan 2 Kucing AI Apartemen (Mochi & Oreo) dari server & rencanakan jalur A* halus
  useEffect(() => {
    const cMap = renderCatsRef.current;
    for (const c of cats) {
      const existing = cMap.get(c.id);
      if (!existing) {
        cMap.set(c.id, {
          ...c,
          renderGx: c.x,
          renderGy: c.y,
          animTime: Math.random() * 4,
          petHopZ: 0,
          petHopVz: 0,
        });
        catPathsRef.current.set(c.id, []);
      } else {
        const targetMoved =
          Math.hypot(existing.targetX - c.targetX, existing.targetY - c.targetY) > 0.2;
        existing.x = c.x;
        existing.y = c.y;
        existing.targetX = c.targetX;
        existing.targetY = c.targetY;
        existing.state = c.state;
        existing.sleepBedId = c.sleepBedId ?? null;
        existing.direction = c.direction;
        existing.lastPetAt = c.lastPetAt;

        if (targetMoved) {
          const path = findAStarPath(existing.renderGx, existing.renderGy, c.targetX, c.targetY);
          catPathsRef.current.set(c.id, path);
        }
      }
    }
  }, [cats]);

  // Event lompatan teman lain dari server
  useEffect(() => {
    if (!lastJumpEvent) return;
    const p = renderPlayersRef.current.get(lastJumpEvent.playerId);
    if (!p || p.state === 'sleep') return;
    p.vz = JUMP_VELOCITY;
    if (p.z <= 0) p.z = 0.5;
  }, [lastJumpEvent]);

  // Event interaksi antar-pemain tersinkronisasi (Tos, Colek, Headpat, Lempar Bantal, Ciprat Air, Beri Item)
  useEffect(() => {
    if (!lastSocialEvent) return;
    const particles = particlesRef.current;
    const fromP = renderPlayersRef.current.get(lastSocialEvent.fromPlayerId);
    const toP = renderPlayersRef.current.get(lastSocialEvent.toPlayerId);
    if (!particles || !fromP || !toP) return;

    const fromIso = gridToIso(fromP.renderGx, fromP.renderGy, fromP.z);
    const toIso = gridToIso(toP.renderGx, toP.renderGy, toP.z);
    const now = performance.now();

    if (lastSocialEvent.kind === 'highfive') {
      if (fromP.state !== 'sleep' && fromP.z <= 1) fromP.vz = 86;
      if (toP.state !== 'sleep' && toP.z <= 1) toP.vz = 86;
      particles.emitHighFiveStars((fromIso.x + toIso.x) / 2, (fromIso.y + toIso.y) / 2);
      soundManager.playHighFive();
    } else if (lastSocialEvent.kind === 'poke') {
      toP.pokeShakeUntil = now + 520;
      particles.emitPokeBang(toIso.x, toIso.y);
      soundManager.playPoke();
    } else if (lastSocialEvent.kind === 'headpat') {
      particles.emitHeartBurst(toIso.x, toIso.y, 6);
      soundManager.playHeadpat();
    } else if (lastSocialEvent.kind === 'pillow') {
      soundManager.playPillowThrow();
      particles.launchProjectile('pillow', fromIso.x, fromIso.y, toIso.x, toIso.y, () => {
        const curTarget = renderPlayersRef.current.get(lastSocialEvent.toPlayerId);
        const curIso = curTarget ? gridToIso(curTarget.renderGx, curTarget.renderGy, 0) : toIso;
        particles.emitPillowFeathers(curIso.x, curIso.y);
        if (curTarget) curTarget.pokeShakeUntil = performance.now() + 380;
        soundManager.playPillowHit();
      });
    } else if (lastSocialEvent.kind === 'splash') {
      soundManager.playWaterSplashSmall();
      particles.launchProjectile('splash', fromIso.x, fromIso.y, toIso.x, toIso.y, () => {
        const curTarget = renderPlayersRef.current.get(lastSocialEvent.toPlayerId);
        const curIso = curTarget ? gridToIso(curTarget.renderGx, curTarget.renderGy, 0) : toIso;
        particles.emitBigPoolSplash(curIso.x, curIso.y);
        if (curTarget) curTarget.pokeShakeUntil = performance.now() + 320;
        soundManager.playWaterSplash(false);
      });
    } else if (lastSocialEvent.kind === 'gift') {
      const item = lastSocialEvent.itemId ? MAJOR_GIFT_ITEMS[lastSocialEvent.itemId] : null;
      particles.emitGiftSparkles(toIso.x, toIso.y, item?.color ?? '#fde047');
      soundManager.playGiftSparkle();
    }
  }, [lastSocialEvent]);

  // Sinkronkan 3 Ekor Ayam Kandang dari server CoLivingState
  useEffect(() => {
    if (!coLiving) return;
    const chMap = renderChickensRef.current;
    for (const ch of coLiving.coop.chickens) {
      const existing = chMap.get(ch.id);
      if (!existing) {
        chMap.set(ch.id, {
          ...ch,
          renderGx: ch.x,
          renderGy: ch.y,
          animTime: Math.random() * 4,
        });
      } else {
        existing.x = ch.x;
        existing.y = ch.y;
        existing.targetX = ch.targetX;
        existing.targetY = ch.targetY;
        existing.direction = ch.direction;
        existing.state = ch.state;
      }
    }
  }, [coLiving]);

  // Sinkronkan animasi memasak di kompor dari CookingModal
  useEffect(() => {
    if (!cookingAnimTrigger || !selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    if (cookingAnimTrigger.active) {
      self.state = 'cooking';
      self.direction = KITCHEN_PROPS.stove.interactSpot.direction;
      onLocalMoveRef.current(
        Math.round(self.renderGx * 100) / 100,
        Math.round(self.renderGy * 100) / 100,
        self.direction,
        'cooking',
        null
      );
    } else if (self.state === 'cooking') {
      self.state = 'idle';
      onLocalMoveRef.current(
        Math.round(self.renderGx * 100) / 100,
        Math.round(self.renderGy * 100) / 100,
        self.direction,
        'idle',
        null
      );
    }
  }, [cookingAnimTrigger]);

  // Partikel taburan jagung & hati saat siapa pun memberi pakan ayam
  useEffect(() => {
    if (!lastCoopFedEvent || !particlesRef.current) return;
    const pt = gridToIso(
      COOP_PROPS.trough.promptAnchor.gx,
      COOP_PROPS.trough.promptAnchor.gy,
      8
    );
    particlesRef.current.emitCornScatter(pt.x, pt.y);
  }, [lastCoopFedEvent]);

  // Partikel cipratan saat ikan berhasil ditarik dari kolam ikan
  useEffect(() => {
    if (!lastFishCaughtEvent || !particlesRef.current) return;
    const bp = gridToIso(FISH_POND_PROP.bobberSpot.gx, FISH_POND_PROP.bobberSpot.gy, -3);
    particlesRef.current.emitBigPoolSplash(bp.x, bp.y);
  }, [lastFishCaughtEvent]);

  // Event mengelus kucing (hati ❤️ + hop senang + meow!)
  useEffect(() => {
    if (!lastCatPetEvent) return;
    const cat = renderCatsRef.current.get(lastCatPetEvent.catId);
    const particles = particlesRef.current;
    if (cat && particles) {
      cat.petHopVz = 68;
      cat.petHopZ = Math.max(cat.petHopZ, 0.5);
      const iso = gridToIso(cat.renderGx, cat.renderGy, 0);
      particles.emitHeartBurst(iso.x, iso.y + 8, 5);
    }
    soundManager.playMeow(lastCatPetEvent.catId);
  }, [lastCatPetEvent]);

  // Snap kamera & posisi karakter lokal ke kamar baru saat ganti slot eksklusif
  useEffect(() => {
    if (teleportNonce === 0 || !selfId) return;
    const targetPlayer = players.find((p) => p.id === selfId);
    const localRender = renderPlayersRef.current.get(selfId);
    if (targetPlayer && localRender) {
      localRender.renderGx = targetPlayer.x;
      localRender.renderGy = targetPlayer.y;
      localRender.x = targetPlayer.x;
      localRender.y = targetPlayer.y;
      localRender.direction = targetPlayer.direction;
      localRender.state = 'idle';
      localRender.sleepBedId = null;
      walkPlanRef.current = null;
      cameraRef.current.initialized = false;
    }
  }, [teleportNonce, selfId, players]);

  // Helper bangun dari kasur (berdiri rapi di samping kasur)
  const wakeFromBed = (self: RenderablePlayer) => {
    const bed = self.sleepBedId ? BED_SPOTS[self.sleepBedId] : null;
    if (bed) {
      self.renderGx = bed.wakeSpot.gx;
      self.renderGy = bed.wakeSpot.gy;
      self.x = bed.wakeSpot.gx;
      self.y = bed.wakeSpot.gy;
    }
    self.state = 'idle';
    self.sleepBedId = null;
    onLocalMoveRef.current(
      Math.round(self.renderGx * 100) / 100,
      Math.round(self.renderGy * 100) / 100,
      self.direction,
      'idle',
      null
    );
  };

  const navigateAndInteract = (stationId: SlotId) => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    if (self.state === 'sleep') wakeFromBed(self);

    const st = ROOM_STATIONS[stationId];
    const dist = Math.hypot(self.renderGx - st.interactSpot.gx, self.renderGy - st.interactSpot.gy);
    if (dist <= 0.65) {
      self.renderGx = st.interactSpot.gx;
      self.renderGy = st.interactSpot.gy;
      self.x = st.interactSpot.gx;
      self.y = st.interactSpot.gy;
      self.direction = st.interactSpot.direction;
      self.state = `interact_${stationId}`;
      self.sleepBedId = null;
      walkPlanRef.current = null;
      onTriggerInteractRef.current(
        stationId,
        st.interactSpot.gx,
        st.interactSpot.gy,
        st.interactSpot.direction
      );
      return;
    }

    const path = findAStarPath(self.renderGx, self.renderGy, st.interactSpot.gx, st.interactSpot.gy);
    if (path.length === 0) return;
    walkPlanRef.current = {
      waypoints: path,
      arrivalDirection: st.interactSpot.direction,
      arrivalInteractStation: stationId,
    };
    clickMarkerRef.current = {
      gx: st.interactSpot.gx,
      gy: st.interactSpot.gy,
      createdAt: performance.now(),
    };
  };

  const navigateAndSleep = (bedId: SlotId) => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;

    // Jika sudah tidur di kasur ini -> bangun berdiri di samping kasur!
    if (self.state === 'sleep' && self.sleepBedId === bedId) {
      wakeFromBed(self);
      return;
    }
    if (self.state === 'sleep') wakeFromBed(self);

    const bed = BED_SPOTS[bedId];
    const dist = Math.hypot(self.renderGx - bed.sleepSpot.gx, self.renderGy - bed.sleepSpot.gy);
    if (dist <= 1.45) {
      self.renderGx = bed.sleepSpot.gx;
      self.renderGy = bed.sleepSpot.gy;
      self.x = bed.sleepSpot.gx;
      self.y = bed.sleepSpot.gy;
      self.direction = bed.sleepSpot.direction;
      self.state = 'sleep';
      self.sleepBedId = bedId;
      self.z = 0;
      self.vz = 0;
      walkPlanRef.current = null;
      soundManager.playBedSleep();
      onLocalMoveRef.current(
        bed.sleepSpot.gx,
        bed.sleepSpot.gy,
        bed.sleepSpot.direction,
        'sleep',
        bedId
      );
      return;
    }

    const path = findAStarPath(self.renderGx, self.renderGy, bed.wakeSpot.gx, bed.wakeSpot.gy);
    if (path.length === 0) return;
    walkPlanRef.current = {
      waypoints: path,
      arrivalDirection: bed.sleepSpot.direction,
      arrivalSleepBed: bedId,
    };
    clickMarkerRef.current = {
      gx: bed.sleepSpot.gx,
      gy: bed.sleepSpot.gy,
      createdAt: performance.now(),
    };
  };

  const triggerLocalJump = () => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self || self.state === 'sleep' || self.z > 0.25) return;
    self.vz = JUMP_VELOCITY;
    self.z = 0.5;
    soundManager.playJump();
    onLocalJumpRef.current();
  };

  const navigateAndOpenRadio = () => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    if (self.state === 'sleep') wakeFromBed(self);

    if (isPointNearRadio(self.renderGx, self.renderGy)) {
      soundManager.playUiPop();
      setSelectedSocialPlayerId(null);
      setShowRadioPanel(true);
      return;
    }

    const path = findAStarPath(
      self.renderGx,
      self.renderGy,
      RADIO_PROP.interactSpot.gx,
      RADIO_PROP.interactSpot.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = {
      waypoints: path,
      arrivalDirection: RADIO_PROP.interactSpot.direction,
      arrivalOpenRadio: true,
    };
    clickMarkerRef.current = {
      gx: RADIO_PROP.interactSpot.gx,
      gy: RADIO_PROP.interactSpot.gy,
      createdAt: performance.now(),
    };
  };

  const navigateAndPetCat = (catId: CatId) => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    const cat = renderCatsRef.current.get(catId);
    if (!self || !cat) return;
    if (self.state === 'sleep') wakeFromBed(self);

    const dist = Math.hypot(self.renderGx - cat.renderGx, self.renderGy - cat.renderGy);
    if (dist <= 1.95) {
      onPetCatRef.current(catId);
      return;
    }

    const path = findAStarPath(self.renderGx, self.renderGy, cat.renderGx, cat.renderGy);
    if (path.length === 0) return;
    walkPlanRef.current = {
      waypoints: path,
      arrivalPetCat: catId,
    };
    clickMarkerRef.current = {
      gx: cat.renderGx,
      gy: cat.renderGy,
      createdAt: performance.now(),
    };
  };

  const startShowerNow = (self: RenderablePlayer, showerId: 'shower_1' | 'shower_2') => {
    const sh = SHOWER_BOOTHS.find((s) => s.id === showerId) ?? SHOWER_BOOTHS[0];
    self.renderGx = sh.standSpot.gx;
    self.renderGy = sh.standSpot.gy;
    self.x = sh.standSpot.gx;
    self.y = sh.standSpot.gy;
    self.direction = sh.standSpot.direction;
    self.state = 'shower';
    self.sleepBedId = null;
    walkPlanRef.current = null;
    showerEndTimeRef.current = performance.now() + 3000;
    soundManager.playShowerWater();
    onLocalMoveRef.current(sh.standSpot.gx, sh.standSpot.gy, sh.standSpot.direction, 'shower', null);
  };

  const handleGardenPlotNow = (plotId: number) => {
    const co = coLivingRef.current;
    const plot = co?.garden.find((p) => p.id === plotId);
    const meta = GARDEN_PLOTS.find((p) => p.id === plotId);
    if (!meta) return;
    const iso = gridToIso(meta.cx, meta.cy, 4);

    if (!plot || !plot.crop) {
      onOpenSeedPickerRef.current(plotId);
      return;
    }
    const ready = Date.now() - plot.plantedAt >= plot.growDurationMs - 800;
    if (ready) {
      const cmeta = CROP_DEFS[plot.crop];
      particlesRef.current?.emitHarvestBurst(iso.x, iso.y, cmeta.fruitColor);
      onHarvestPlotRef.current(plotId);
    } else if (!plot.watered) {
      particlesRef.current?.emitWateringDrops(iso.x, iso.y);
      onWaterPlotRef.current(plotId);
    }
  };

  const startOrReelFishingNow = (self: RenderablePlayer) => {
    if (fishingPhaseRef.current === 'bite') {
      fishingPhaseRef.current = 'idle';
      fishingBiteAtRef.current = 0;
      fishingAutoReelAtRef.current = 0;
      self.state = 'idle';
      onLocalMoveRef.current(
        Math.round(self.renderGx * 100) / 100,
        Math.round(self.renderGy * 100) / 100,
        self.direction,
        'idle',
        null
      );
      onFinishFishingRef.current();
      return;
    }
    if (fishingPhaseRef.current === 'casting') return;

    self.renderGx = FISH_POND_PROP.interactSpot.gx;
    self.renderGy = FISH_POND_PROP.interactSpot.gy;
    self.x = self.renderGx;
    self.y = self.renderGy;
    self.direction = FISH_POND_PROP.interactSpot.direction;
    self.state = 'fishing';
    self.sleepBedId = null;
    walkPlanRef.current = null;

    const now = performance.now();
    fishingPhaseRef.current = 'casting';
    fishingBiteAtRef.current = now + 3000 + Math.random() * 2000;
    fishingAutoReelAtRef.current = 0;
    soundManager.playFishCast();
    onLocalMoveRef.current(self.x, self.y, self.direction, 'fishing', null);
  };

  const executeContextTarget = (target: ContextActionTarget) => {
    const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
    if (target.kind === 'station') {
      setShowRadioPanel(false);
      setSelectedSocialPlayerId(null);
      navigateAndInteract(target.id);
    } else if (target.kind === 'bed') {
      setShowRadioPanel(false);
      setSelectedSocialPlayerId(null);
      navigateAndSleep(target.id);
    } else if (target.kind === 'cat') {
      setShowRadioPanel(false);
      setSelectedSocialPlayerId(null);
      navigateAndPetCat(target.id);
    } else if (target.kind === 'radio') {
      setSelectedSocialPlayerId(null);
      navigateAndOpenRadio();
    } else if (target.kind === 'fridge' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      const sp = KITCHEN_PROPS.fridge.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.75) {
        onOpenFridgeRef.current();
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalOpenFridge: true };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'stove' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      const sp = KITCHEN_PROPS.stove.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.8) {
        onOpenStoveRef.current();
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalOpenStove: true };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'shower' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      const sh = SHOWER_BOOTHS.find((s) => s.id === target.id) ?? SHOWER_BOOTHS[0];
      if (Math.hypot(self.renderGx - sh.standSpot.gx, self.renderGy - sh.standSpot.gy) <= 1.55) {
        startShowerNow(self, sh.id);
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, sh.standSpot.gx, sh.standSpot.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sh.standSpot.direction, arrivalShowerId: sh.id };
          clickMarkerRef.current = { gx: sh.standSpot.gx, gy: sh.standSpot.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'garden' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      const plotMeta = GARDEN_PLOTS.find((p) => p.id === target.id);
      if (!plotMeta) return;
      if (Math.hypot(self.renderGx - plotMeta.cx, self.renderGy - plotMeta.cy) <= 1.8) {
        handleGardenPlotNow(plotMeta.id);
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, plotMeta.cx, plotMeta.cy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalGardenPlotId: plotMeta.id };
          clickMarkerRef.current = { gx: plotMeta.cx, gy: plotMeta.cy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'coop_feed' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      const sp = COOP_PROPS.trough.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.85) {
        onFeedCoopRef.current();
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalCoopAction: 'feed' };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'coop_nest' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      const sp = COOP_PROPS.nest.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.95) {
        onCollectEggsRef.current();
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalCoopAction: 'collect' };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'fish_pond' && self) {
      if (self.state === 'sleep') wakeFromBed(self);
      if (fishingPhaseRef.current === 'bite') {
        startOrReelFishingNow(self);
        return;
      }
      const sp = FISH_POND_PROP.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.65) {
        startOrReelFishingNow(self);
      } else {
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalFishPond: true };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'player') {
      soundManager.playUiPop();
      setShowRadioPanel(false);
      setSelectedSocialPlayerId((prev) => (prev === target.id ? null : target.id));
    }
  };

  const handleNavigateZoneFromMinimap = (zoneId: MapZoneId) => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    if (self.state === 'sleep') wakeFromBed(self);

    const target = MAP_ZONES[zoneId].teleportTarget;
    const path = findAStarPath(self.renderGx, self.renderGy, target.gx, target.gy);
    if (path.length === 0) return;

    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: target.gx,
      gy: target.gy,
      createdAt: performance.now(),
    };
  };

  useEffect(() => {
    if (!quickModeCommand || !selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    if (self.state === 'sleep') wakeFromBed(self);

    const others: Array<{ gx: number; gy: number }> = [];
    for (const p of renderPlayersRef.current.values()) {
      if (p.id !== selfIdRef.current) {
        others.push({ gx: p.renderGx, gy: p.renderGy });
      }
    }

    const seat = pickBestSeat(quickModeCommand.mode, others, {
      gx: self.renderGx,
      gy: self.renderGy,
    });
    const path = findAStarPath(self.renderGx, self.renderGy, seat.gx, seat.gy);
    if (path.length === 0) return;

    walkPlanRef.current = {
      waypoints: path,
      arrivalMode: quickModeCommand.mode,
      arrivalDirection: seat.direction,
    };
    clickMarkerRef.current = {
      gx: seat.gx,
      gy: seat.gy,
      createdAt: performance.now(),
    };
  }, [quickModeCommand]);

  // Keyboard WASD / Arrow + [E] interaksi / tidur / bangun
  useEffect(() => {
    const isTypingInInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingInInput(e.target)) return;
      const key = e.key.toLowerCase();

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerLocalJump();
        return;
      }

      if (key === 'escape') {
        setShowRadioPanel(false);
        setSelectedSocialPlayerId(null);
        return;
      }

      if (key === 'e' && !e.repeat) {
        const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
        if (self?.state === 'sleep') {
          e.preventDefault();
          wakeFromBed(self);
          return;
        }
        const target = hoveredTargetRef.current ?? nearbyTargetRef.current;
        if (target) {
          e.preventDefault();
          executeContextTarget(target);
        }
        return;
      }

      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
        setShowRadioPanel(false);
        setSelectedSocialPlayerId(null);
        const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
        if (self?.state === 'sleep') {
          wakeFromBed(self);
        }
        keysRef.current.add(key);
        walkPlanRef.current = null;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Main 60 FPS Loop
  useEffect(() => {
    if (!offscreenCanvasRef.current) {
      const off = document.createElement('canvas');
      off.width = ROOM_WIDTH;
      off.height = ROOM_HEIGHT;
      offscreenCanvasRef.current = off;
    }
    if (!particlesRef.current) {
      particlesRef.current = new ParticleSystem();
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const map = renderPlayersRef.current;
      const particles = particlesRef.current!;
      const currentSelfId = selfIdRef.current;
      const atm = atmosphereRef.current;

      // 1. Update karakter lokal
      let selfPlayer: RenderablePlayer | undefined;
      if (currentSelfId) {
        selfPlayer = map.get(currentSelfId);
        if (selfPlayer) {
          let sxInput = 0;
          let syInput = 0;
          const keys = keysRef.current;

          if (keys.has('w') || keys.has('arrowup')) syInput -= 1;
          if (keys.has('s') || keys.has('arrowdown')) syInput += 1;
          if (keys.has('a') || keys.has('arrowleft')) sxInput -= 1;
          if (keys.has('d') || keys.has('arrowright')) sxInput += 1;

          // Gabungkan input analog sentuh 360° (bila keyboard tidak sedang ditekan)
          let analogScale = 1;
          if (sxInput === 0 && syInput === 0) {
            const joy = joystickVectorRef.current;
            const joyMag = Math.hypot(joy.sx, joy.sy);
            if (joyMag > 0.01) {
              sxInput = joy.sx;
              syInput = joy.sy;
              analogScale = Math.min(1, joyMag);
              walkPlanRef.current = null;
              if (selfPlayer.state === 'sleep') {
                wakeFromBed(selfPlayer);
              }
            }
          }

          const prevGx = selfPlayer.renderGx;
          const prevGy = selfPlayer.renderGy;
          const prevState = selfPlayer.state;
          const prevDir = selfPlayer.direction;

          const currentlySwimming =
            selfPlayer.state !== 'sleep' && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy);
          const effectiveSpeed = currentlySwimming
            ? SCREEN_MOVE_SPEED * SWIM_SPEED_MULTIPLIER
            : SCREEN_MOVE_SPEED;

          if (sxInput !== 0 || syInput !== 0) {
            const len = Math.hypot(sxInput, syInput);
            const vx = (sxInput / len) * effectiveSpeed * analogScale * dt;
            const vy = (syInput / len) * effectiveSpeed * analogScale * dt;

            const halfW = TILE_W / 2;
            const halfH = TILE_H / 2;
            const dgx = (vx / halfW + vy / halfH) / 2;
            const dgy = (vy / halfH - vx / halfW) / 2;

            if (!isBlockedGrid(selfPlayer.renderGx + dgx, selfPlayer.renderGy)) {
              selfPlayer.renderGx += dgx;
            }
            if (!isBlockedGrid(selfPlayer.renderGx, selfPlayer.renderGy + dgy)) {
              selfPlayer.renderGy += dgy;
            }

            selfPlayer.direction = screenDeltaToIsoDir(sxInput, syInput, selfPlayer.direction);
            selfPlayer.state = isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)
              ? 'swim'
              : 'walk';
            selfPlayer.sleepBedId = null;
            showerEndTimeRef.current = 0;
            fishingPhaseRef.current = 'idle';
            selfPlayer.x = selfPlayer.renderGx;
            selfPlayer.y = selfPlayer.renderGy;
          } else if (walkPlanRef.current && walkPlanRef.current.waypoints.length > 0) {
            const plan = walkPlanRef.current;
            const wp = plan.waypoints[0];
            const toGx = wp.gx - selfPlayer.renderGx;
            const toGy = wp.gy - selfPlayer.renderGy;

            const fromIso = gridToIso(selfPlayer.renderGx, selfPlayer.renderGy);
            const toIso = gridToIso(wp.gx, wp.gy);
            const screenDist = Math.hypot(toIso.x - fromIso.x, toIso.y - fromIso.y);

            if (screenDist <= 2.6) {
              selfPlayer.renderGx = wp.gx;
              selfPlayer.renderGy = wp.gy;
              plan.waypoints.shift();

              if (plan.waypoints.length === 0) {
                if (plan.arrivalDirection) selfPlayer.direction = plan.arrivalDirection;

                if (plan.arrivalSleepBed) {
                  const bed = BED_SPOTS[plan.arrivalSleepBed];
                  selfPlayer.renderGx = bed.sleepSpot.gx;
                  selfPlayer.renderGy = bed.sleepSpot.gy;
                  selfPlayer.direction = bed.sleepSpot.direction;
                  selfPlayer.state = 'sleep';
                  selfPlayer.sleepBedId = bed.id;
                  selfPlayer.z = 0;
                  selfPlayer.vz = 0;
                  soundManager.playBedSleep();
                } else if (plan.arrivalOpenRadio) {
                  selfPlayer.state = 'idle';
                  soundManager.playUiPop();
                  setShowRadioPanel(true);
                } else if (plan.arrivalOpenFridge) {
                  selfPlayer.state = 'idle';
                  onOpenFridgeRef.current();
                } else if (plan.arrivalOpenStove) {
                  selfPlayer.state = 'idle';
                  onOpenStoveRef.current();
                } else if (plan.arrivalShowerId) {
                  startShowerNow(selfPlayer, plan.arrivalShowerId);
                } else if (typeof plan.arrivalGardenPlotId === 'number') {
                  selfPlayer.state = 'idle';
                  handleGardenPlotNow(plan.arrivalGardenPlotId);
                } else if (plan.arrivalCoopAction) {
                  selfPlayer.state = 'idle';
                  if (plan.arrivalCoopAction === 'feed') onFeedCoopRef.current();
                  else onCollectEggsRef.current();
                } else if (plan.arrivalFishPond) {
                  startOrReelFishingNow(selfPlayer);
                } else if (plan.arrivalPetCat) {
                  selfPlayer.state = 'idle';
                  onPetCatRef.current(plan.arrivalPetCat);
                } else if (plan.arrivalInteractStation) {
                  const sid = plan.arrivalInteractStation;
                  selfPlayer.state = `interact_${sid}`;
                  selfPlayer.sleepBedId = null;
                  onTriggerInteractRef.current(
                    sid,
                    selfPlayer.renderGx,
                    selfPlayer.renderGy,
                    selfPlayer.direction
                  );
                } else if (isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) {
                  selfPlayer.state = 'swim';
                } else {
                  selfPlayer.state = plan.arrivalMode ?? 'idle';
                }
                walkPlanRef.current = null;
              }
            } else {
              const frac = Math.min(1, (effectiveSpeed * dt) / screenDist);
              const stepGx = toGx * frac;
              const stepGy = toGy * frac;

              let moved = false;
              if (!isBlockedGrid(selfPlayer.renderGx + stepGx, selfPlayer.renderGy)) {
                selfPlayer.renderGx += stepGx;
                moved = true;
              }
              if (!isBlockedGrid(selfPlayer.renderGx, selfPlayer.renderGy + stepGy)) {
                selfPlayer.renderGy += stepGy;
                moved = true;
              }

              if (!moved) {
                selfPlayer.state = isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)
                  ? 'swim'
                  : 'idle';
                walkPlanRef.current = null;
              } else {
                selfPlayer.direction = screenDeltaToIsoDir(
                  toIso.x - fromIso.x,
                  toIso.y - fromIso.y,
                  selfPlayer.direction
                );
                selfPlayer.state = isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)
                  ? 'swim'
                  : 'walk';
              }
            }
            selfPlayer.x = selfPlayer.renderGx;
            selfPlayer.y = selfPlayer.renderGy;
          } else if (selfPlayer.state !== 'sleep') {
            if (isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) {
              selfPlayer.state = 'swim';
            } else if (selfPlayer.state === 'walk' || selfPlayer.state === 'swim') {
              selfPlayer.state = 'idle';
            }
          }

          // SFX langkah kaki bervariasi sesuai permukaan (kayu / rumput / air kolam)
          if (
            (selfPlayer.state === 'walk' || selfPlayer.state === 'swim') &&
            selfPlayer.z <= 0.3
          ) {
            footstepTimerRef.current -= dt;
            if (footstepTimerRef.current <= 0) {
              const surf = getFloorSurfaceAtGrid(selfPlayer.renderGx, selfPlayer.renderGy);
              soundManager.playFootstep(surf);
              footstepTimerRef.current = surf === 'water' ? 0.36 : 0.28;
            }
          } else {
            footstepTimerRef.current = 0.08;
          }

          // Timer selesai Mandi (3 detik -> Bersih 100% + Sparkle!)
          if (
            selfPlayer.state === 'shower' &&
            showerEndTimeRef.current > 0 &&
            now >= showerEndTimeRef.current
          ) {
            showerEndTimeRef.current = 0;
            selfPlayer.state = 'idle';
            const cleanIso = gridToIso(selfPlayer.renderGx, selfPlayer.renderGy, 0);
            particles.emitCleanSparkles(cleanIso.x, cleanIso.y);
            onShowerCompleteRef.current();
          }

          // Timer siklus Mancing (3–5 dtk menunggu -> Bite '!' -> 2 dtk tarik otomatis jika santai!)
          if (selfPlayer.state === 'fishing') {
            if (
              fishingPhaseRef.current === 'casting' &&
              fishingBiteAtRef.current > 0 &&
              now >= fishingBiteAtRef.current
            ) {
              fishingPhaseRef.current = 'bite';
              fishingAutoReelAtRef.current = now + 2200;
              soundManager.playFishBite();
              const bp = gridToIso(FISH_POND_PROP.bobberSpot.gx, FISH_POND_PROP.bobberSpot.gy, -3);
              particles.emitSwimSplash('fish_bite', bp.x, bp.y, 1);
            } else if (
              fishingPhaseRef.current === 'bite' &&
              fishingAutoReelAtRef.current > 0 &&
              now >= fishingAutoReelAtRef.current
            ) {
              startOrReelFishingNow(selfPlayer);
            }
          } else if (fishingPhaseRef.current !== 'idle') {
            fishingPhaseRef.current = 'idle';
          }

          // Cek objek interaktif terdekat: bangun -> tarik pancing -> stasiun/kasur -> dapur/mandi/kebun/ayam/kolam -> radio/kucing/teman!
          let nextContext: ContextActionTarget | null = null;
          if (selfPlayer.state === 'sleep' && selfPlayer.sleepBedId) {
            const b = BED_SPOTS[selfPlayer.sleepBedId];
            nextContext = {
              kind: 'bed',
              id: b.id,
              label: 'Bangun',
              icon: '☀️',
              color: '#bae6fd',
              isWake: true,
            };
          } else if (selfPlayer.state === 'fishing') {
            nextContext = {
              kind: 'fish_pond',
              id: 'fish_pond',
              phase: fishingPhaseRef.current,
              label: fishingPhaseRef.current === 'bite' ? 'Tarik Kail! 🐟' : 'Menunggu Ikan...',
              icon: fishingPhaseRef.current === 'bite' ? '🐟' : '🎣',
              color: fishingPhaseRef.current === 'bite' ? '#facc15' : '#2dd4bf',
            };
          } else {
            const near = findNearestInteractable(selfPlayer.renderGx, selfPlayer.renderGy);
            if (near?.kind === 'station') {
              nextContext = {
                kind: 'station',
                id: near.station.id,
                label: near.station.actionLabel,
                icon: SLOTS[near.station.id].icon,
                color: near.station.accentColor,
              };
            } else if (near?.kind === 'bed') {
              nextContext = {
                kind: 'bed',
                id: near.bed.id,
                label: 'Tidur',
                icon: '🛏️',
                color: '#bae6fd',
                isWake: false,
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - KITCHEN_PROPS.fridge.interactSpot.gx,
                selfPlayer.renderGy - KITCHEN_PROPS.fridge.interactSpot.gy
              ) <= KITCHEN_PROPS.fridge.interactRadius
            ) {
              nextContext = {
                kind: 'fridge',
                id: 'fridge',
                label: 'Buka Kulkas',
                icon: '🧊',
                color: '#86efac',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - KITCHEN_PROPS.stove.interactSpot.gx,
                selfPlayer.renderGy - KITCHEN_PROPS.stove.interactSpot.gy
              ) <= KITCHEN_PROPS.stove.interactRadius
            ) {
              nextContext = {
                kind: 'stove',
                id: 'stove',
                label: 'Masak',
                icon: '🍳',
                color: '#fbbf24',
              };
            } else if (
              SHOWER_BOOTHS.some(
                (sh) =>
                  Math.hypot(
                    selfPlayer!.renderGx - sh.standSpot.gx,
                    selfPlayer!.renderGy - sh.standSpot.gy
                  ) <= 1.55
              )
            ) {
              const nearestSh = SHOWER_BOOTHS.reduce((best, sh) =>
                Math.hypot(
                  selfPlayer!.renderGx - sh.standSpot.gx,
                  selfPlayer!.renderGy - sh.standSpot.gy
                ) <
                Math.hypot(
                  selfPlayer!.renderGx - best.standSpot.gx,
                  selfPlayer!.renderGy - best.standSpot.gy
                )
                  ? sh
                  : best
              );
              nextContext = {
                kind: 'shower',
                id: nearestSh.id,
                label: 'Mandi (3 dtk)',
                icon: '🚿',
                color: '#7dd3fc',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - FISH_POND_PROP.interactSpot.gx,
                selfPlayer.renderGy - FISH_POND_PROP.interactSpot.gy
              ) <= FISH_POND_PROP.interactRadius
            ) {
              nextContext = {
                kind: 'fish_pond',
                id: 'fish_pond',
                phase: 'idle',
                label: 'Mancing',
                icon: '🎣',
                color: '#2dd4bf',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - COOP_PROPS.trough.interactSpot.gx,
                selfPlayer.renderGy - COOP_PROPS.trough.interactSpot.gy
              ) <= COOP_PROPS.trough.interactRadius
            ) {
              nextContext = {
                kind: 'coop_feed',
                id: 'coop_feed',
                label: 'Beri Pakan Ayam',
                icon: '🌽',
                color: '#facc15',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - COOP_PROPS.nest.interactSpot.gx,
                selfPlayer.renderGy - COOP_PROPS.nest.interactSpot.gy
              ) <= COOP_PROPS.nest.interactRadius
            ) {
              const eggs = coLivingRef.current?.coop.eggsInNest ?? 0;
              nextContext = {
                kind: 'coop_nest',
                id: 'coop_nest',
                eggs,
                label: eggs > 0 ? `Ambil Telur (${eggs})` : 'Sarang Telur (Kosong)',
                icon: '🥚',
                color: '#fde68a',
              };
            } else {
              // Cek petak tanah Kebun Bersama terdekat (<= 1.45 tile)
              let nearPlot: (typeof GARDEN_PLOTS)[number] | null = null;
              let nearPlotD = 1.45;
              for (const gp of GARDEN_PLOTS) {
                const d = Math.hypot(selfPlayer.renderGx - gp.cx, selfPlayer.renderGy - gp.cy);
                if (d < nearPlotD) {
                  nearPlotD = d;
                  nearPlot = gp;
                }
              }
              if (nearPlot) {
                const st = coLivingRef.current?.garden.find((p) => p.id === nearPlot!.id);
                if (!st || !st.crop) {
                  nextContext = {
                    kind: 'garden',
                    id: nearPlot.id,
                    action: 'plant',
                    label: `Tanam Bibit (#${nearPlot.id + 1})`,
                    icon: '🌱',
                    color: '#4ade80',
                  };
                } else {
                  const remMs = st.growDurationMs - (Date.now() - st.plantedAt);
                  const cmeta = CROP_DEFS[st.crop];
                  if (remMs <= 800) {
                    nextContext = {
                      kind: 'garden',
                      id: nearPlot.id,
                      action: 'harvest',
                      label: `Panen ${cmeta.name}`,
                      icon: cmeta.icon,
                      color: '#fde047',
                    };
                  } else if (!st.watered) {
                    nextContext = {
                      kind: 'garden',
                      id: nearPlot.id,
                      action: 'water',
                      label: `Siram ${cmeta.name}`,
                      icon: '💧',
                      color: '#38bdf8',
                    };
                  } else {
                    nextContext = {
                      kind: 'garden',
                      id: nearPlot.id,
                      action: 'growing',
                      label: `${cmeta.name} (${Math.max(1, Math.ceil(remMs / 1000))}d)`,
                      icon: cmeta.icon,
                      color: '#86efac',
                    };
                  }
                }
              } else if (isPointNearRadio(selfPlayer.renderGx, selfPlayer.renderGy)) {
                nextContext = {
                  kind: 'radio',
                  id: 'radio',
                  label: 'Radio & Cuaca',
                  icon: '📻',
                  color: '#fde047',
                };
              } else {
                // Cek 2 kucing apartemen terdekat (Mochi / Oreo)
                let nearCat: RenderableCat | null = null;
                let nearCatDist = 1.85;
                for (const cat of renderCatsRef.current.values()) {
                  const d = Math.hypot(
                    selfPlayer.renderGx - cat.renderGx,
                    selfPlayer.renderGy - cat.renderGy
                  );
                  if (d < nearCatDist) {
                    nearCatDist = d;
                    nearCat = cat;
                  }
                }
                if (nearCat) {
                  nextContext = {
                    kind: 'cat',
                    id: nearCat.id,
                    name: nearCat.name,
                    label: `Elus ${nearCat.name}`,
                    icon: '🐱',
                    color: '#fda4af',
                  };
                } else {
                  let nearFriend: RenderablePlayer | null = null;
                  let nearFriendDist = 2.4;
                  for (const other of map.values()) {
                    if (other.id === currentSelfId) continue;
                    const d = Math.hypot(
                      selfPlayer.renderGx - other.renderGx,
                      selfPlayer.renderGy - other.renderGy
                    );
                    if (d < nearFriendDist) {
                      nearFriendDist = d;
                      nearFriend = other;
                    }
                  }
                  if (nearFriend) {
                    nextContext = {
                      kind: 'player',
                      id: nearFriend.id,
                      nickname: nearFriend.nickname,
                      label: `Interaksi ${nearFriend.nickname}`,
                      icon: '🤝',
                      color: '#67e8f9',
                    };
                  }
                }
              }
            }
          }

          const prevCtx = nearbyTargetRef.current;
          const ctxChanged =
            prevCtx?.kind !== nextContext?.kind ||
            prevCtx?.id !== nextContext?.id ||
            prevCtx?.label !== nextContext?.label;
          if (ctxChanged) {
            nearbyTargetRef.current = nextContext;
            setNearbyTarget(nextContext);
          }

          // Deteksi perpindahan zona untuk Banner 2 detik
          const zoneNow = getZoneAtGrid(selfPlayer.renderGx, selfPlayer.renderGy);
          const nextZoneId = zoneNow?.id ?? null;
          if (nextZoneId !== currentZoneRef.current) {
            currentZoneRef.current = nextZoneId;
            setCurrentZoneId(nextZoneId);
            if (zoneNow) {
              setZoneBanner({ label: zoneNow.label, icon: zoneNow.icon, color: zoneNow.color });
              if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
              bannerTimerRef.current = window.setTimeout(() => {
                setZoneBanner(null);
              }, 2100);
            }
          }

          // Sinkronisasi jaringan
          const movedEnough =
            Math.abs(selfPlayer.renderGx - prevGx) > 0.01 ||
            Math.abs(selfPlayer.renderGy - prevGy) > 0.01;
          const stateOrDirChanged =
            selfPlayer.state !== prevState || selfPlayer.direction !== prevDir;

          if (
            stateOrDirChanged ||
            (movedEnough && now - lastNetSyncRef.current >= NETWORK_SYNC_INTERVAL_MS)
          ) {
            lastNetSyncRef.current = now;
            onLocalMoveRef.current(
              Math.round(selfPlayer.renderGx * 100) / 100,
              Math.round(selfPlayer.renderGy * 100) / 100,
              selfPlayer.direction,
              selfPlayer.state,
              selfPlayer.sleepBedId ?? null
            );
          }

          if (selfPlayer.state !== lastReportedStateRef.current) {
            lastReportedStateRef.current = selfPlayer.state;
            onLocalStateChangeRef.current(selfPlayer.state);
          }
        }
      }

      // 2. Interpolasi pemain lain, fisika lompat, cipratan masuk kolam, kucing AI & audio spasial
      particles.emitAmbientPharmacyBubble(dt);
      if (atm.campfireOn) {
        particles.emitAmbientCampfireEmber(dt);
      }
      if (bgmPlayingRef.current) {
        particles.emitRadioNote(dt);
      }

      const occupiedRooms = new Set<MapZoneId>();
      const lerpAlpha = 1 - Math.exp(-14 * dt);

      for (const p of map.values()) {
        p.animTime += dt;
        if (p.id !== currentSelfId) {
          const dgx = p.x - p.renderGx;
          const dgy = p.y - p.renderGy;
          if (Math.hypot(dgx, dgy) > 4.5) {
            p.renderGx = p.x;
            p.renderGy = p.y;
          } else {
            p.renderGx += dgx * lerpAlpha;
            p.renderGy += dgy * lerpAlpha;
          }
        }

        // Fisika Lompat (z, vz) untuk semua karakter (termasuk teman yang melompat!)
        const nowInPool = p.state !== 'sleep' && isInPoolWater(p.renderGx, p.renderGy);
        let justLanded = false;
        if (p.z > 0 || p.vz > 0) {
          p.z += p.vz * dt;
          p.vz -= JUMP_GRAVITY * dt;
          if (p.z <= 0) {
            p.z = 0;
            p.vz = 0;
            justLanded = true;
            const landIso = gridToIso(p.renderGx, p.renderGy, nowInPool ? -4 : 0);
            if (nowInPool) {
              particles.emitBigPoolSplash(landIso.x, landIso.y);
              if (p.id === currentSelfId) soundManager.playWaterSplash(true);
            } else {
              particles.emitLandingDust(landIso.x, landIso.y);
              if (p.id === currentSelfId) {
                soundManager.playLand(getFloorSurfaceAtGrid(p.renderGx, p.renderGy));
              }
            }
          }
        }

        // Deteksi pertama kali melangkah masuk ke kolam renang (efek byur + cipratan!)
        if (!p.wasInPool && nowInPool && !justLanded) {
          const splashIso = gridToIso(p.renderGx, p.renderGy, -4);
          particles.emitBigPoolSplash(splashIso.x, splashIso.y);
          if (p.id === currentSelfId) {
            soundManager.playWaterSplash(p.z > 2);
          }
        }
        p.wasInPool = nowInPool;

        const pz = getZoneAtGrid(p.renderGx, p.renderGy);
        if (pz && pz.isIndoor) occupiedRooms.add(pz.id);

        if (p.state === 'sleep') {
          const isoPt = gridToIso(p.renderGx, p.renderGy, 8);
          particles.emitSleepZzz(p.id, isoPt.x, isoPt.y, dt);
        } else if (p.state === 'swim' || nowInPool) {
          const isoPt = gridToIso(p.renderGx, p.renderGy, -4);
          particles.emitSwimSplash(p.id, isoPt.x, isoPt.y, dt);
        } else if (p.state === 'shower') {
          const isoPt = gridToIso(p.renderGx, p.renderGy, 4);
          particles.emitShowerFoam(p.id, isoPt.x, isoPt.y, dt);
        } else if (p.state === 'cooking') {
          const stovePt = gridToIso(8.4, 20.6, 16);
          particles.emitCookingSteam(stovePt.x, stovePt.y, dt);
        }

        // Efek awan hijau tipis jika karakter sedang kotor (Bersih < 25%, terlihat semua pemain)
        if ((p.hygiene ?? 85) < 25) {
          const isoPt = gridToIso(p.renderGx, p.renderGy, p.state === 'sleep' ? 6 : 0);
          particles.emitStinkCloud(p.id, isoPt.x, isoPt.y, dt);
        }
      }

      // Update gerak halus 3 Ekor Ayam di Kandang Ayam + cluck lembut saat dekat kandang
      const chLerp = 1 - Math.exp(-3.8 * dt);
      for (const ch of renderChickensRef.current.values()) {
        ch.animTime += dt;
        const dx = ch.targetX - ch.renderGx;
        const dy = ch.targetY - ch.renderGy;
        if (Math.hypot(dx, dy) > 0.04) {
          ch.renderGx += dx * chLerp;
          ch.renderGy += dy * chLerp;
        }
      }
      if (selfPlayer) {
        const dCoop = Math.hypot(selfPlayer.renderGx - 20.5, selfPlayer.renderGy - 36.8);
        if (dCoop < 5.2) {
          chickenCluckTimerRef.current -= dt;
          if (chickenCluckTimerRef.current <= 0) {
            chickenCluckTimerRef.current = 11 + Math.random() * 8;
            soundManager.playChickenCluck();
          }
        }
      }

      // Update gerak halus 2 Kucing Apartemen (Mochi & Oreo) mengikuti jalur A* dari target server
      for (const cat of renderCatsRef.current.values()) {
        cat.animTime += dt;
        if (cat.petHopZ > 0 || cat.petHopVz > 0) {
          cat.petHopZ += cat.petHopVz * dt;
          cat.petHopVz -= JUMP_GRAVITY * dt;
          if (cat.petHopZ <= 0) {
            cat.petHopZ = 0;
            cat.petHopVz = 0;
          }
        }

        const cPath = catPathsRef.current.get(cat.id);
        if (cPath && cPath.length > 0) {
          const wp = cPath[0];
          const fromIso = gridToIso(cat.renderGx, cat.renderGy);
          const toIso = gridToIso(wp.gx, wp.gy);
          const distIso = Math.hypot(toIso.x - fromIso.x, toIso.y - fromIso.y);
          if (distIso <= 2.2) {
            cat.renderGx = wp.gx;
            cat.renderGy = wp.gy;
            cPath.shift();
          } else {
            const frac = Math.min(1, (CAT_MOVE_SPEED * dt) / distIso);
            cat.renderGx += (wp.gx - cat.renderGx) * frac;
            cat.renderGy += (wp.gy - cat.renderGy) * frac;
            cat.direction = screenDeltaToIsoDir(
              toIso.x - fromIso.x,
              toIso.y - fromIso.y,
              cat.direction
            );
          }
          // Selama masih berjalan menuju tujuan, pastikan animasi jalan
          if (cPath.length > 0) {
            cat.state = 'walk';
          }
        } else if (cat.state === 'sleep') {
          const catIso = gridToIso(cat.renderGx, cat.renderGy, 6);
          particles.emitSleepZzz(`cat_${cat.id}`, catIso.x, catIso.y + 8, dt);
        }
      }

      // Perbarui Ambience Spasial (Api unggun, Hujan indoor/outdoor, Air kolam)
      if (selfPlayer) {
        const selfZone = getZoneAtGrid(selfPlayer.renderGx, selfPlayer.renderGy);
        soundManager.updateSpatialAmbience({
          weather: weatherRef.current,
          isIndoor: Boolean(selfZone?.isIndoor),
          campfireOn: atm.campfireOn,
          campfireDistance: Math.hypot(
            selfPlayer.renderGx - CAMPFIRE_POS.gx,
            selfPlayer.renderGy - CAMPFIRE_POS.gy
          ),
          poolDistance: getDistanceToPool(selfPlayer.renderGx, selfPlayer.renderGy),
          inPool: isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy),
          dt,
        });
      }

      const dims = roomDimRef.current;
      const dimLerp = Math.min(1, dt * 5.5);
      for (const rid of INDOOR_ROOM_IDS) {
        const targetDim = occupiedRooms.has(rid) ? 0 : rid === 'lounge' ? 0.14 : 0.34;
        dims[rid] += (targetDim - dims[rid]) * dimLerp;
      }

      for (const act of activeInteractionsRef.current) {
        if (act.expiresAt <= now) continue;
        const st = ROOM_STATIONS[act.stationId];
        const effPt = gridToIso(st.effectOrigin.gx, st.effectOrigin.gy, st.effectOrigin.gz);
        particles.emitStationInteraction(
          `${act.playerId}_${act.stationId}`,
          st.particleKind,
          effPt.x,
          effPt.y,
          dt
        );
      }

      particles.update(dt);

      // 3. Smooth Follow Camera + Clamp Dinamis (aman untuk Landscape 16:9 & Portrait)
      const cam = cameraRef.current;
      const targetDims = viewDimsRef.current;
      cam.w = targetDims.w;
      cam.h = targetDims.h;

      const focusPos = selfPlayer
        ? gridToIso(selfPlayer.renderGx, selfPlayer.renderGy, 12)
        : gridToIso(20, 15, 12);

      const minCamY = Math.max(CAM_CENTER_BOUNDS.minY, cam.h / 2 + 14);
      const maxCamY = Math.min(CAM_CENTER_BOUNDS.maxY, 712 - cam.h / 2);
      const clampedX = Math.max(CAM_CENTER_BOUNDS.minX, Math.min(CAM_CENTER_BOUNDS.maxX, focusPos.x));
      const clampedY = Math.max(minCamY, Math.min(maxCamY, focusPos.y));
      const desiredX = clampedX - cam.w / 2;
      const desiredY = clampedY - cam.h / 2;

      if (!cam.initialized) {
        cam.x = desiredX;
        cam.y = desiredY;
        cam.initialized = true;
      } else {
        // Exponential damping frame-rate independent (halus di 60Hz, 90Hz, maupun 120Hz HP!)
        const camLerp = 1 - Math.exp(-9.0 * dt);
        cam.x += (desiredX - cam.x) * camLerp;
        cam.y += (desiredY - cam.y) * camLerp;
        if (Math.abs(desiredX - cam.x) < 0.02) cam.x = desiredX;
        if (Math.abs(desiredY - cam.y) < 0.02) cam.y = desiredY;
      }

      // Sub-pixel Smooth Camera:
      // 1) Render dunia pixel art ke offscreen canvas ber-overscan +2px pada integer (floorCamX, floorCamY)
      //    dengan skala integer subScale agar karakter bergerak halus tanpa getar & tile tetap tajam tanpa celah.
      // 2) Blit ke displayCanvas resolusi fisik layar digeser (-fracCamX * scaleX, -fracCamY * scaleY)
      //    dengan imageSmoothingEnabled = false -> 100% tajam pixelated & 0% getar di Close-Up maupun HP!
      const floorCamX = Math.floor(cam.x);
      const floorCamY = Math.floor(cam.y);
      const fracCamX = cam.x - floorCamX;
      const fracCamY = cam.y - floorCamY;

      // Highlight box objek aktif
      const promptTarget = hoveredTargetRef.current ?? nearbyTargetRef.current;
      let highlightBox: { box: GridBox; color: string } | null = null;
      if (promptTarget?.kind === 'station') {
        const st = ROOM_STATIONS[promptTarget.id];
        highlightBox = { box: st.footprint, color: st.accentColor };
      } else if (promptTarget?.kind === 'bed') {
        const bd = BED_SPOTS[promptTarget.id];
        highlightBox = { box: bd.footprint, color: '#bae6fd' };
      } else if (promptTarget?.kind === 'radio') {
        highlightBox = { box: RADIO_PROP.footprint, color: '#fde047' };
      } else if (promptTarget?.kind === 'fridge') {
        highlightBox = { box: KITCHEN_PROPS.fridge.footprint, color: '#86efac' };
      } else if (promptTarget?.kind === 'stove') {
        highlightBox = { box: KITCHEN_PROPS.stove.footprint, color: '#fbbf24' };
      } else if (promptTarget?.kind === 'shower') {
        const sh = SHOWER_BOOTHS.find((s) => s.id === promptTarget.id);
        if (sh) highlightBox = { box: sh.footprint, color: '#7dd3fc' };
      } else if (promptTarget?.kind === 'garden') {
        const gp = GARDEN_PLOTS.find((g) => g.id === promptTarget.id);
        if (gp) highlightBox = { box: gp.footprint, color: promptTarget.color };
      } else if (promptTarget?.kind === 'coop_feed') {
        highlightBox = { box: COOP_PROPS.trough.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'coop_nest') {
        highlightBox = { box: COOP_PROPS.nest.footprint, color: '#fde68a' };
      } else if (promptTarget?.kind === 'fish_pond') {
        highlightBox = { box: FISH_POND_PROP.pierFootprint, color: '#2dd4bf' };
      }

      // 4. Render 5-Layer World ke offscreen canvas -> display canvas resolusi layar (smooth sub-pixel)
      const dCanvas = displayCanvasRef.current;
      const stageW = dCanvas?.clientWidth ?? 0;
      const stageH = dCanvas?.clientHeight ?? 0;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const displayW = stageW > 0 ? Math.round(stageW * dpr) : cam.w;
      const displayH = stageH > 0 ? Math.round(stageH * dpr) : cam.h;

      const offW = cam.w + 2;
      const offH = cam.h + 2;
      const rawScale = displayW / cam.w;
      // Integer subScale (2..4 sesuai budget piksel) agar tile tetap bebas celah & gerak karakter halus 60fps!
      const maxSubScale = offW * offH * 16 <= 1100000 ? 4 : offW * offH * 9 <= 1250000 ? 3 : 2;
      const subScale = Math.max(2, Math.min(maxSubScale, Math.ceil(rawScale)));
      const offPxW = offW * subScale;
      const offPxH = offH * subScale;

      const offCanvas = offscreenCanvasRef.current!;
      if (offCanvas.width !== offPxW || offCanvas.height !== offPxH) {
        offCanvas.width = offPxW;
        offCanvas.height = offPxH;
      }
      const biteSet = new Set<string>();
      if (currentSelfId && fishingPhaseRef.current === 'bite') {
        biteSet.add(currentSelfId);
      }

      const offCtx = offCanvas.getContext('2d')!;
      offCtx.setTransform(subScale, 0, 0, subScale, 0, 0);
      renderApartmentWorldFrame(
        offCtx,
        floorCamX,
        floorCamY,
        offW,
        offH,
        Array.from(map.values()),
        Array.from(renderCatsRef.current.values()),
        Array.from(renderChickensRef.current.values()),
        coLivingRef.current,
        biteSet,
        currentSelfId,
        activeInteractionsRef.current,
        dims,
        atm,
        weatherRef.current,
        bgmPlayingRef.current,
        particles,
        highlightBox,
        clickMarkerRef.current,
        now
      );
      offCtx.setTransform(1, 0, 0, 1, 0, 0);

      if (dCanvas && stageW > 0 && stageH > 0) {
        if (dCanvas.width !== displayW || dCanvas.height !== displayH) {
          dCanvas.width = displayW;
          dCanvas.height = displayH;
        }
        const dCtx = dCanvas.getContext('2d');
        if (dCtx) {
          const scaleX = displayW / cam.w;
          const scaleY = displayH / cam.h;
          dCtx.imageSmoothingEnabled = false;
          dCtx.drawImage(
            offCanvas,
            -fracCamX * scaleX,
            -fracCamY * scaleY,
            offW * scaleX,
            offH * scaleY
          );
        }
      }

      // 5. Sinkronkan Layer 5 HTML Overlay dengan Anti-Collision Bounding-Box (Nametag & Balon Chat)
      const smoothOffsets = smoothOverlayOffsetYRef.current;

      if (stageW > 0 && stageH > 0) {
        const visibleLayoutItems: OverlayLayoutItem[] = [];
        const visibleElById = new Map<string, HTMLDivElement>();
        const hiddenEls: HTMLDivElement[] = [];
        const seenIds = new Set<string>();

        // Phase A: Batch DOM reads + proyeksi koordinat layar float (sinkron 100% dengan sub-pixel camera!)
        for (const p of map.values()) {
          seenIds.add(p.id);
          const el = playerOverlayRefs.current.get(p.id);
          if (!el) continue;

          const sleeping = p.state === 'sleep';
          const swimming = !sleeping && (p.state === 'swim' || isInPoolWater(p.renderGx, p.renderGy));
          const isoPt = gridToIso(p.renderGx, p.renderGy, sleeping ? 6 : swimming ? -4 : 0);
          const headY =
            isoPt.y - SPRITE_HEIGHT + (sleeping ? 12 : swimming ? 7 : 4) + p.speakBouncePx;
          const cxRaw = ((isoPt.x - cam.x) / cam.w) * stageW;
          const baseBottomY = ((headY - cam.y) / cam.h) * stageH;
          const inView =
            cxRaw >= -stageW * 0.15 &&
            cxRaw <= stageW * 1.15 &&
            baseBottomY >= -stageH * 0.2 &&
            baseBottomY <= stageH * 1.2;

          if (!inView) {
            hiddenEls.push(el);
            smoothOffsets.delete(p.id);
            continue;
          }

          const tagEl = el.querySelector<HTMLElement>('.player-nametag');
          const bubbleEl = el.querySelector<HTMLElement>('.pixel-chat-bubble');
          const tagW = tagEl?.offsetWidth || el.offsetWidth || 96;
          const tagH = tagEl?.offsetHeight || 22;
          const totalH = el.offsetHeight || tagH;
          const subBoxes: OverlaySubBox[] = [{ halfW: tagW / 2, relTop: -tagH, relBottom: 0 }];
          let maxHalfW = tagW / 2;

          if (bubbleEl) {
            const bubW = bubbleEl.offsetWidth || 120;
            const bubH = bubbleEl.offsetHeight || 28;
            const gap = Math.max(4, totalH - tagH - bubH);
            subBoxes.push({
              halfW: bubW / 2,
              relTop: -(tagH + gap + bubH),
              relBottom: -(tagH + gap),
            });
            if (bubW / 2 > maxHalfW) maxHalfW = bubW / 2;
          }

          const edgePad = Math.min(maxHalfW + 6, stageW * 0.45);
          const cx = Math.max(edgePad, Math.min(stageW - edgePad, cxRaw));

          visibleElById.set(p.id, el);
          visibleLayoutItems.push({
            id: p.id,
            cx,
            baseBottomY,
            isSelf: p.id === currentSelfId,
            isSpeaking: p.isSpeaking,
            subBoxes,
          });
        }

        // Bersihkan cache offset pemain yang sudah keluar
        for (const id of smoothOffsets.keys()) {
          if (!seenIds.has(id)) smoothOffsets.delete(id);
        }

        // Phase B: Selesaikan tabrakan bounding-box (padding 5px vertikal, 4px horizontal)
        const resolvedMap = resolveOverlayCollisions(visibleLayoutItems, 4, 5);
        const offsetLerp = Math.min(1, dt * 16);

        // Phase C: Batch DOM writes dengan interpolasi halus
        for (const el of hiddenEls) {
          el.style.opacity = '0';
        }
        for (const [id, res] of resolvedMap.entries()) {
          const el = visibleElById.get(id);
          if (!el) continue;
          const prevOff = smoothOffsets.get(id) ?? res.offsetY;
          let smoothOff = prevOff + (res.offsetY - prevOff) * offsetLerp;
          if (Math.abs(res.offsetY - smoothOff) < 0.3) smoothOff = res.offsetY;
          smoothOffsets.set(id, smoothOff);

          el.style.left = `${res.cx.toFixed(1)}px`;
          el.style.top = `${(res.baseBottomY + smoothOff).toFixed(1)}px`;
          el.style.zIndex = String(res.zIndex);
          el.style.opacity = '1';
        }
      }

      for (const e of emotesRef.current) {
        const el = emoteOverlayRefs.current.get(e.id);
        if (!el) continue;
        const owner = map.get(e.playerId);
        if (!owner) {
          el.style.opacity = '0';
          continue;
        }
        const progress = (now - e.createdAt) / e.durationMs;
        if (progress < 0 || progress > 1) {
          el.style.opacity = '0';
          continue;
        }
        const ownerIso = gridToIso(owner.renderGx, owner.renderGy, 0);
        const worldX = ownerIso.x + e.offsetX + Math.sin(progress * Math.PI * 2) * 3;
        const worldY = ownerIso.y - SPRITE_HEIGHT - 6 - progress * 22;
        const leftPct = ((worldX - cam.x) / cam.w) * 100;
        const topPct = ((worldY - cam.y) / cam.h) * 100;
        const fade = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;

        el.style.left = `${leftPct.toFixed(3)}%`;
        el.style.top = `${topPct.toFixed(3)}%`;
        el.style.opacity = fade.toFixed(2);
      }

      const promptEl = promptOverlayRef.current;
      if (promptEl && promptTarget) {
        let anchor: { x: number; y: number } | null = null;
        if (promptTarget.kind === 'station') {
          const ap = ROOM_STATIONS[promptTarget.id].promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'bed') {
          const ap = BED_SPOTS[promptTarget.id].promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'radio') {
          const ap = RADIO_PROP.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'fridge') {
          const ap = KITCHEN_PROPS.fridge.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'stove') {
          const ap = KITCHEN_PROPS.stove.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'shower') {
          const sh = SHOWER_BOOTHS.find((s) => s.id === promptTarget.id);
          if (sh) anchor = gridToIso(sh.promptAnchor.gx, sh.promptAnchor.gy, sh.promptAnchor.gz);
        } else if (promptTarget.kind === 'garden') {
          const gp = GARDEN_PLOTS.find((g) => g.id === promptTarget.id);
          if (gp) anchor = gridToIso(gp.promptAnchor.gx, gp.promptAnchor.gy, gp.promptAnchor.gz);
        } else if (promptTarget.kind === 'coop_feed') {
          const ap = COOP_PROPS.trough.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'coop_nest') {
          const ap = COOP_PROPS.nest.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'fish_pond') {
          const ap = FISH_POND_PROP.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'cat') {
          const c = renderCatsRef.current.get(promptTarget.id);
          if (c) anchor = gridToIso(c.renderGx, c.renderGy, 20);
        } else if (promptTarget.kind === 'player') {
          const other = map.get(promptTarget.id);
          if (other) anchor = gridToIso(other.renderGx, other.renderGy, 40);
        }

        if (anchor) {
          const bob = Math.sin(now / 260) * 2;
          const leftPct = ((anchor.x - cam.x) / cam.w) * 100;
          const topPct = ((anchor.y + bob - cam.y) / cam.h) * 100;
          const inView = leftPct >= 0 && leftPct <= 100 && topPct >= 0 && topPct <= 100;
          promptEl.style.left = `${leftPct.toFixed(3)}%`;
          promptEl.style.top = `${topPct.toFixed(3)}%`;
          promptEl.style.opacity = inView ? '1' : '0';
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const clientToWorldIso = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cam = cameraRef.current;
    const wx = cam.x + ((e.clientX - rect.left) / rect.width) * cam.w;
    const wy = cam.y + ((e.clientY - rect.top) / rect.height) * cam.h;
    return { wx, wy };
  };

  const pickHoverTargetAtWorld = (wx: number, wy: number): ContextActionTarget | null => {
    // 0. Cek klik/hover pada teman di jarak dekat (<= 3.2 tile) untuk interaksi sosial!
    const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
    if (self) {
      let bestFriend: RenderablePlayer | null = null;
      let bestFriendPx = 22;
      for (const other of renderPlayersRef.current.values()) {
        if (other.id === self.id) continue;
        const gridDist = Math.hypot(self.renderGx - other.renderGx, self.renderGy - other.renderGy);
        if (gridDist > 3.25) continue;
        const mid = gridToIso(other.renderGx, other.renderGy, 14);
        const d = Math.hypot(wx - mid.x, wy - mid.y);
        if (d < bestFriendPx) {
          bestFriendPx = d;
          bestFriend = other;
        }
      }
      if (bestFriend) {
        return {
          kind: 'player',
          id: bestFriend.id,
          nickname: bestFriend.nickname,
          label: `Interaksi ${bestFriend.nickname}`,
          icon: '🤝',
          color: '#67e8f9',
        };
      }
    }

    // 0b. Cek klik/hover pada 2 Kucing Apartemen (Mochi / Oreo)
    for (const cat of renderCatsRef.current.values()) {
      const mid = gridToIso(cat.renderGx, cat.renderGy, 8);
      if (Math.hypot(wx - mid.x, wy - mid.y) <= 16) {
        return {
          kind: 'cat',
          id: cat.id,
          name: cat.name,
          label: `Elus ${cat.name}`,
          icon: '🐱',
          color: '#fda4af',
        };
      }
    }

    // 0c. Cek klik/hover pada Radio / Speaker Retro Ruang Tengah
    const radioMid = gridToIso(
      RADIO_PROP.promptAnchor.gx,
      RADIO_PROP.promptAnchor.gy,
      RADIO_PROP.promptAnchor.gz * 0.55
    );
    if (Math.hypot(wx - radioMid.x, wy - radioMid.y) <= 18) {
      return {
        kind: 'radio',
        id: 'radio',
        label: 'Radio & Cuaca',
        icon: '📻',
        color: '#fde047',
      };
    }

    // 1. Cek objek 3D stasiun 8 kamar
    let bestStation: SlotId | null = null;
    let bestDist = Infinity;
    for (const st of STATION_LIST) {
      const mid = gridToIso(st.effectOrigin.gx, st.effectOrigin.gy, st.effectOrigin.gz * 0.7);
      const d = Math.hypot(wx - mid.x, wy - mid.y);
      if (d <= 22 && d < bestDist) {
        bestDist = d;
        bestStation = st.id;
      }
    }
    if (bestStation) {
      const st = ROOM_STATIONS[bestStation];
      return {
        kind: 'station',
        id: st.id,
        label: st.actionLabel,
        icon: SLOTS[st.id].icon,
        color: st.accentColor,
      };
    }

    const { gx, gy } = isoToGrid(wx, wy);
    // 2. Cek klik/hover pada Radio, Kulkas, Kompor, Shower, Kebun, Ayam, & Kolam Ikan!
    if (isRadioAtGrid(gx, gy)) {
      return {
        kind: 'radio',
        id: 'radio',
        label: 'Radio & Cuaca',
        icon: '📻',
        color: '#fde047',
      };
    }

    const inBox = (b: GridBox, pad = 0.16) =>
      gx >= b.minX - pad && gx <= b.maxX + pad && gy >= b.minY - pad && gy <= b.maxY + pad;

    if (inBox(KITCHEN_PROPS.fridge.footprint, 0.25)) {
      return { kind: 'fridge', id: 'fridge', label: 'Buka Kulkas', icon: '🧊', color: '#86efac' };
    }
    if (inBox(KITCHEN_PROPS.stove.footprint, 0.22)) {
      return { kind: 'stove', id: 'stove', label: 'Masak', icon: '🍳', color: '#fbbf24' };
    }
    for (const sh of SHOWER_BOOTHS) {
      if (inBox(sh.footprint, 0.12)) {
        return { kind: 'shower', id: sh.id, label: 'Mandi (3 dtk)', icon: '🚿', color: '#7dd3fc' };
      }
    }
    if (inBox(COOP_PROPS.trough.footprint, 0.22)) {
      return { kind: 'coop_feed', id: 'coop_feed', label: 'Beri Pakan Ayam', icon: '🌽', color: '#facc15' };
    }
    if (inBox(COOP_PROPS.nest.footprint, 0.22)) {
      const eggs = coLivingRef.current?.coop.eggsInNest ?? 0;
      return {
        kind: 'coop_nest',
        id: 'coop_nest',
        eggs,
        label: eggs > 0 ? `Ambil Telur (${eggs})` : 'Sarang Telur (Kosong)',
        icon: '🥚',
        color: '#fde68a',
      };
    }
    if (inBox(FISH_POND_PROP.pierFootprint, 0.22) || inBox(FISH_POND_PROP.waterBounds, 0.1)) {
      return {
        kind: 'fish_pond',
        id: 'fish_pond',
        phase: fishingPhaseRef.current,
        label: fishingPhaseRef.current === 'bite' ? 'Tarik Kail! 🐟' : 'Mancing',
        icon: fishingPhaseRef.current === 'bite' ? '🐟' : '🎣',
        color: fishingPhaseRef.current === 'bite' ? '#facc15' : '#2dd4bf',
      };
    }
    for (const gp of GARDEN_PLOTS) {
      if (inBox(gp.footprint, 0.08)) {
        const st = coLivingRef.current?.garden.find((p) => p.id === gp.id);
        if (!st || !st.crop) {
          return {
            kind: 'garden',
            id: gp.id,
            action: 'plant',
            label: `Tanam Bibit (#${gp.id + 1})`,
            icon: '🌱',
            color: '#4ade80',
          };
        }
        const remMs = st.growDurationMs - (Date.now() - st.plantedAt);
        const cmeta = CROP_DEFS[st.crop];
        if (remMs <= 800) {
          return {
            kind: 'garden',
            id: gp.id,
            action: 'harvest',
            label: `Panen ${cmeta.name}`,
            icon: cmeta.icon,
            color: '#fde047',
          };
        }
        if (!st.watered) {
          return {
            kind: 'garden',
            id: gp.id,
            action: 'water',
            label: `Siram ${cmeta.name}`,
            icon: '💧',
            color: '#38bdf8',
          };
        }
        return {
          kind: 'garden',
          id: gp.id,
          action: 'growing',
          label: `${cmeta.name} (${Math.max(1, Math.ceil(remMs / 1000))}d)`,
          icon: cmeta.icon,
          color: '#86efac',
        };
      }
    }

    // 3. Cek klik/hover pada salah satu 8 kasur tidur
    const bed = findBedAtGrid(gx, gy);
    if (bed) {
      const isMyBedSleep = self?.state === 'sleep' && self.sleepBedId === bed.id;
      return {
        kind: 'bed',
        id: bed.id,
        label: isMyBedSleep ? 'Bangun' : 'Tidur',
        icon: isMyBedSleep ? '☀️' : '🛏️',
        color: '#bae6fd',
        isWake: isMyBedSleep,
      };
    }

    // 4. Cek footprint lantai stasiun
    const st = findStationAtGrid(gx, gy);
    if (st) {
      return {
        kind: 'station',
        id: st.id,
        label: st.actionLabel,
        icon: SLOTS[st.id].icon,
        color: st.accentColor,
      };
    }
    return null;
  };

  const handleCanvasPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    canvasPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (canvasPointersRef.current.size > 1) {
      suppressNextCanvasClickRef.current = true;
    }
  };

  const handleCanvasPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const start = canvasPointersRef.current.get(e.pointerId);
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14) {
      suppressNextCanvasClickRef.current = true;
    }
  };

  const handleCanvasPointerUpOrCancel = (e: PointerEvent<HTMLCanvasElement>) => {
    canvasPointersRef.current.delete(e.pointerId);
    if (canvasPointersRef.current.size === 0 && suppressNextCanvasClickRef.current) {
      window.setTimeout(() => {
        suppressNextCanvasClickRef.current = false;
      }, 60);
    }
  };

  const handleCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    if (suppressNextCanvasClickRef.current) {
      suppressNextCanvasClickRef.current = false;
      return;
    }
    const pt = clientToWorldIso(e);
    if (!pt || !selfIdRef.current) return;

    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;

    // 1. Klik teman dekat / kucing / radio / stasiun / kasur -> jalankan interaksi!
    const picked = pickHoverTargetAtWorld(pt.wx, pt.wy);
    if (picked) {
      executeContextTarget(picked);
      return;
    }

    setShowRadioPanel(false);
    setSelectedSocialPlayerId(null);

    // Klik lantai lain saat sedang tidur -> otomatis bangun lalu jalan ke tujuan!
    if (self.state === 'sleep') {
      wakeFromBed(self);
    }

    const { gx, gy } = isoToGrid(pt.wx, pt.wy);

    // 2. Klik kursi / beanbag / lounger / bangku taman
    const spot = findClickableSpotAtGrid(gx, gy);
    if (spot) {
      const path = findAStarPath(self.renderGx, self.renderGy, spot.seat.gx, spot.seat.gy);
      if (path.length > 0) {
        walkPlanRef.current = {
          waypoints: path,
          arrivalMode: spot.mode,
          arrivalDirection: spot.seat.direction,
        };
        clickMarkerRef.current = {
          gx: spot.seat.gx,
          gy: spot.seat.gy,
          createdAt: performance.now(),
        };
        return;
      }
    }

    // 3. Click-to-Move A* melewati pintu kamar & pintu kaca teras
    const tx = Math.round(gx * 100) / 100;
    const ty = Math.round(gy * 100) / 100;
    const path = findAStarPath(self.renderGx, self.renderGy, tx, ty);
    if (path.length > 0) {
      const end = path[path.length - 1];
      walkPlanRef.current = { waypoints: path };
      clickMarkerRef.current = {
        gx: end.gx,
        gy: end.gy,
        createdAt: performance.now(),
      };
    }
  };

  const handleCanvasMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const pt = clientToWorldIso(e);
    if (!pt) return;
    const next = pickHoverTargetAtWorld(pt.wx, pt.wy);
    const prev = hoveredTargetRef.current;
    if (prev?.kind !== next?.kind || prev?.id !== next?.id || prev?.label !== next?.label) {
      hoveredTargetRef.current = next;
      setHoveredTarget(next);
    }
  };

  const handleCanvasMouseLeave = () => {
    hoveredTargetRef.current = null;
    setHoveredTarget(null);
  };

  // Pastikan BED_LIST terpakai untuk referensi hover jika dibutuhkan
  void BED_LIST;

  const selfPlayerState = players.find((p) => p.id === selfId) ?? null;
  const socialTargetPlayer = selectedSocialPlayerId
    ? players.find((p) => p.id === selectedSocialPlayerId) ?? null
    : null;
  const selfHeldItem = selfPlayerState?.heldItemId
    ? MAJOR_GIFT_ITEMS[selfPlayerState.heldItemId]
    : null;
  const socialInPool = Boolean(
    (selfPlayerState && isInPoolWater(selfPlayerState.x, selfPlayerState.y)) ||
      (socialTargetPlayer && isInPoolWater(socialTargetPlayer.x, socialTargetPlayer.y))
  );
  const canJumpNow = selfPlayerState?.state !== 'sleep';

  return (
    <main className={`stage-wrapper ${touchMode ? 'touch-stage' : ''} ${stageLayout?.isPortrait ? 'portrait' : ''}`}>
      <div ref={viewportRef} className="letterbox-viewport">
        <div
          className={`canvas-stage-16x9 ${stageLayout?.isPortrait ? 'portrait-stage' : ''}`}
          style={
            stageLayout
              ? { width: `${stageLayout.width}px`, height: `${stageLayout.height}px` }
              : undefined
          }
        >
          <canvas
            ref={displayCanvasRef}
            className="hangout-canvas pixel-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUpOrCancel}
            onPointerCancel={handleCanvasPointerUpOrCancel}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={handleCanvasMouseLeave}
            aria-label="Kompleks Apartemen 8 Kamar Co-Living & Outdoor 2.5D"
          />

          {/* Banner Transisi Nama Zona (2 detik) */}
          {zoneBanner && (
            <div
              className="zone-transition-banner"
              style={{ borderColor: zoneBanner.color }}
              role="status"
            >
              <span>📍</span>
              <span>{zoneBanner.icon}</span>
              <strong>{zoneBanner.label}</strong>
            </div>
          )}

          {/* Notifikasi Ringan Co-Living (Panen, Mancing, Telur, Masak) */}
          {roomNotice && (
            <div className="coliving-notice-toast" role="status">
              {roomNotice}
            </div>
          )}

          {/* Minimap 8 Kamar + Lounge + Taman + Kolam Renang (default collapse di mobile) */}
          <MinimapRadar
            players={players}
            selfId={selfId}
            currentZoneId={currentZoneId}
            touchMode={touchMode}
            onNavigateZone={handleNavigateZoneFromMinimap}
          />

          {/* LAYER 5: HTML OVERLAY TAJAM */}
          <div className="world-html-overlay" aria-hidden="true">
            {/* Penanda visual mungil di atas objek interaktif (tanpa teks panjang agar tidak menutupi kepala) */}
            {activePrompt && (
              <div
                ref={promptOverlayRef}
                className="world-interact-marker"
                style={{ ['--station-accent' as string]: activePrompt.color }}
              >
                <span className="world-marker-key">E</span>
                <span className="world-marker-arrow" />
              </div>
            )}

            {players.map((p) => {
              const bubble = chatBubbles.get(p.id);
              const giftStatus = giftedStatuses.get(p.id);
              const heldItem = p.heldItemId ? MAJOR_GIFT_ITEMS[p.heldItemId] : null;
              const isSelf = p.id === selfId;
              const isSleeping = p.state === 'sleep';
              const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;

              return (
                <div
                  key={p.id}
                  ref={(el) => {
                    if (el) playerOverlayRefs.current.set(p.id, el);
                    else playerOverlayRefs.current.delete(p.id);
                  }}
                  className="player-overlay-anchor"
                >
                  {bubble && (
                    <div
                      className={`pixel-chat-bubble ${bubble.variant === 'interaction' ? 'interaction' : ''}`}
                      style={
                        bubble.accentColor ? { borderColor: bubble.accentColor } : undefined
                      }
                    >
                      {bubble.message}
                    </div>
                  )}

                  {giftStatus && !bubble && (
                    <div
                      className="pixel-chat-bubble interaction gift-status-pill"
                      style={{ borderColor: giftStatus.color }}
                    >
                      {giftStatus.statusText} <small className="gift-from">({giftStatus.fromNickname})</small>
                    </div>
                  )}

                  <div
                    className={`player-nametag ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                  >
                    {p.isSpeaking && (
                      <span className="nametag-mic-dot" title="Sedang berbicara">
                        🎙️
                      </span>
                    )}
                    <span
                      className="major-badge"
                      style={{
                        color: slotMeta.color,
                        backgroundColor: slotMeta.bg,
                        borderColor: slotMeta.color,
                      }}
                    >
                      [{slotMeta.badge}]
                    </span>
                    <span className="nametag-text">{p.nickname}</span>
                    {heldItem && !isSleeping && (
                      <span className="nametag-held-item" title={`Memegang ${heldItem.label}`}>
                        {heldItem.icon}
                      </span>
                    )}
                    {isSleeping && <span className="nametag-sleep">💤</span>}
                  </div>
                </div>
              );
            })}

            {emotes.map((e) => (
              <div
                key={e.id}
                ref={(el) => {
                  if (el) emoteOverlayRefs.current.set(e.id, el);
                  else emoteOverlayRefs.current.delete(e.id);
                }}
                className="floating-emote-overlay"
              >
                {e.emote}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Aksi Cepat Antar-Pemain (muncul saat klik/ketuk teman di jarak <= 3 tile) */}
      {socialTargetPlayer && (
        <div
          className={`context-action-card pixel-card ${touchMode ? 'mobile-raised' : ''}`}
          role="dialog"
          aria-label={`Interaksi dengan ${socialTargetPlayer.nickname}`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="context-card-head">
            <span>🤝 {socialTargetPlayer.nickname}</span>
            <button
              type="button"
              className="minimap-close-btn"
              onClick={() => setSelectedSocialPlayerId(null)}
              aria-label="Tutup menu interaksi"
            >
              ✕
            </button>
          </div>
          <div className="context-card-actions">
            <button
              type="button"
              className="pixel-btn compact secondary"
              onClick={() => {
                onTriggerSocial('highfive', socialTargetPlayer.id);
                setSelectedSocialPlayerId(null);
              }}
            >
              👋 Tos
            </button>
            <button
              type="button"
              className="pixel-btn compact secondary"
              onClick={() => {
                onTriggerSocial('poke', socialTargetPlayer.id);
                setSelectedSocialPlayerId(null);
              }}
            >
              👉 Colek
            </button>
            <button
              type="button"
              className="pixel-btn compact secondary"
              onClick={() => {
                onTriggerSocial('headpat', socialTargetPlayer.id);
                setSelectedSocialPlayerId(null);
              }}
            >
              💆 Headpat
            </button>
            <button
              type="button"
              className="pixel-btn compact secondary"
              onClick={() => {
                onTriggerSocial(socialInPool ? 'splash' : 'pillow', socialTargetPlayer.id);
                setSelectedSocialPlayerId(null);
              }}
            >
              {socialInPool ? '💦 Ciprat Air' : '🛏️ Lempar Bantal'}
            </button>
            {selfHeldItem && (
              <button
                type="button"
                className="pixel-btn compact primary"
                onClick={() => {
                  onTriggerSocial('gift', socialTargetPlayer.id);
                  setSelectedSocialPlayerId(null);
                }}
              >
                🎁 Beri {selfHeldItem.icon} {selfHeldItem.label}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Panel Radio Retro & Cuaca Bersama */}
      {showRadioPanel && (
        <div
          className={`context-action-card pixel-card ${touchMode ? 'mobile-raised' : ''}`}
          role="dialog"
          aria-label="Radio Retro & Cuaca Apartemen"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="context-card-head">
            <span>📻 Radio Retro Ruang Tengah</span>
            <button
              type="button"
              className="minimap-close-btn"
              onClick={() => setShowRadioPanel(false)}
              aria-label="Tutup panel radio"
            >
              ✕
            </button>
          </div>
          <div className="context-card-actions">
            <button
              type="button"
              className={`pixel-btn compact ${weather === 'rain' ? 'zoom-active' : 'secondary'}`}
              onClick={onToggleWeather}
            >
              {weather === 'rain' ? '☀️ Ubah ke Cerah' : '🌧️ Ubah ke Hujan'}
            </button>
            <button
              type="button"
              className={`pixel-btn compact ${bgmPlaying ? 'primary' : 'secondary'}`}
              onClick={onToggleBgm}
            >
              {bgmPlaying ? '🎵 Lo-Fi BGM: ON' : '🔇 Lo-Fi BGM: OFF'}
            </button>
          </div>
        </div>
      )}

      {/* Mode Mobile / Touch: Virtual Analog Joystick + Tombol Lompat + Tombol Aksi Dinamis Multi-Touch */}
      {touchMode && (
        <MobileTouchControls
          joystickVectorRef={joystickVectorRef}
          activePrompt={activePrompt}
          canJump={canJumpNow}
          onJoystickStart={() => {
            walkPlanRef.current = null;
            setShowRadioPanel(false);
            setSelectedSocialPlayerId(null);
          }}
          onJump={triggerLocalJump}
          onTriggerAction={() => {
            if (activePrompt) executeContextTarget(activePrompt);
          }}
          onSendEmote={onSendEmote}
        />
      )}

      {/* Mode PC: Kotak aksi fixed rapi di tengah-bawah layar (tepat di atas bar HUD bawah) */}
      {!touchMode && activePrompt && !socialTargetPlayer && !showRadioPanel && (
        <button
          type="button"
          className="fixed-action-prompt"
          style={{ ['--station-accent' as string]: activePrompt.color }}
          onClick={() => executeContextTarget(activePrompt)}
          title={`Tekan E atau klik untuk ${activePrompt.label}`}
        >
          <span className="prompt-key">E</span>
          <span className="fixed-action-icon">{activePrompt.icon}</span>
          <span className="fixed-action-label">{activePrompt.label}</span>
        </button>
      )}

      {!touchMode && (
        <div className="canvas-hint-bar">
          <span>
            WASD / Panah / Klik • <kbd>Space</kbd> Lompat • <kbd>E</kbd> Interaksi / Tidur / Elus Kucing •{' '}
            <kbd>Z</kbd> Zoom
          </span>
          {currentZoneId ? (
            <span className="zone-hover-pill" style={{ color: MAP_ZONES[currentZoneId].color }}>
              📍 {MAP_ZONES[currentZoneId].label}
            </span>
          ) : null}
        </div>
      )}
    </main>
  );
}
