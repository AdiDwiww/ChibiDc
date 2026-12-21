import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import {
  BED_LIST,
  BED_SPOTS,
  CAMERA_VIEW_CLOSEUP,
  CAMERA_VIEW_NORMAL,
  findBedAtGrid,
  findClickableSpotAtGrid,
  findNearestInteractable,
  findStationAtGrid,
  getZoneAtGrid,
  INDOOR_ROOM_IDS,
  isBlockedGrid,
  isInPoolWater,
  MAP_ZONES,
  pickBestSeat,
  ROOM_HEIGHT,
  ROOM_STATIONS,
  ROOM_WIDTH,
  SCREEN_MOVE_SPEED,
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
  type RenderablePlayer,
} from '../engine/roomRenderer';
import type {
  ActiveInteraction,
  CameraZoomMode,
  CharacterState,
  ChatBubble,
  Direction,
  FloatingEmote,
  GridBox,
  MapZoneId,
  PlayerState,
  QuickMode,
  SlotId,
} from '../types';
import { MinimapRadar } from './MinimapRadar';
import { MobileTouchControls, type JoystickVector } from './MobileTouchControls';

export interface QuickModeCommand {
  id: number;
  mode: QuickMode;
}

export type ContextActionTarget =
  | { kind: 'station'; id: SlotId; label: string; icon: string; color: string }
  | { kind: 'bed'; id: SlotId; label: string; icon: string; color: string; isWake: boolean };

interface HangoutCanvasProps {
  players: PlayerState[];
  selfId: string | null;
  chatBubbles: Map<string, ChatBubble>;
  emotes: FloatingEmote[];
  activeInteractions: ActiveInteraction[];
  atmosphere: DayNightAtmosphere;
  zoomMode: CameraZoomMode;
  touchMode: boolean;
  teleportNonce: number;
  quickModeCommand: QuickModeCommand | null;
  onLocalMove: (
    gx: number,
    gy: number,
    direction: Direction,
    state: CharacterState,
    sleepBedId?: SlotId | null
  ) => void;
  onLocalStateChange: (state: CharacterState) => void;
  onTriggerInteract: (stationId: SlotId, gx: number, gy: number, direction: Direction) => void;
  onSendEmote: (emote: string) => void;
}

interface WalkPlan {
  waypoints: Array<{ gx: number; gy: number }>;
  arrivalMode?: 'mode_chat' | 'mode_phone' | 'mode_relax';
  arrivalDirection?: Direction;
  arrivalInteractStation?: SlotId;
  arrivalSleepBed?: SlotId;
}

interface CameraState {
  x: number;
  y: number;
  w: number;
  h: number;
  initialized: boolean;
}

const NETWORK_SYNC_INTERVAL_MS = 55;
const CAM_CENTER_BOUNDS = {
  minX: -410,
  maxX: 410,
  minY: 110,
  maxY: 485,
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
  selfId,
  chatBubbles,
  emotes,
  activeInteractions,
  atmosphere,
  zoomMode,
  touchMode,
  teleportNonce,
  quickModeCommand,
  onLocalMove,
  onLocalStateChange,
  onTriggerInteract,
  onSendEmote,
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
  const viewDimsRef = useRef<{ w: number; h: number }>({
    w: CAMERA_VIEW_NORMAL.w,
    h: CAMERA_VIEW_NORMAL.h,
  });

  const renderPlayersRef = useRef<Map<string, RenderablePlayer>>(new Map());
  const selfIdRef = useRef<string | null>(selfId);
  const emotesRef = useRef<FloatingEmote[]>(emotes);
  const activeInteractionsRef = useRef<ActiveInteraction[]>(activeInteractions);
  const atmosphereRef = useRef<DayNightAtmosphere>(atmosphere);
  const zoomModeRef = useRef<CameraZoomMode>(zoomMode);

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
    terrace: 0,
    pool: 0,
    garden: 0,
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
  const onTriggerInteractRef = useRef(onTriggerInteract);
  onLocalMoveRef.current = onLocalMove;
  onLocalStateChangeRef.current = onLocalStateChange;
  onTriggerInteractRef.current = onTriggerInteract;

  const [stageLayout, setStageLayout] = useState<{
    width: number;
    height: number;
    isPortrait: boolean;
    camW: number;
    camH: number;
  } | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<ContextActionTarget | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<ContextActionTarget | null>(null);
  const [currentZoneId, setCurrentZoneId] = useState<MapZoneId | null>(null);
  const [zoneBanner, setZoneBanner] = useState<{ label: string; icon: string; color: string } | null>(
    null
  );
  const bannerTimerRef = useRef<number | null>(null);

  selfIdRef.current = selfId;
  emotesRef.current = emotes;
  activeInteractionsRef.current = activeInteractions;
  atmosphereRef.current = atmosphere;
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
          animTime: Math.random() * 5,
          speakBouncePx: 0,
        });
      } else {
        const isSelf = p.id === selfId;
        existing.nickname = p.nickname;
        existing.avatar = p.avatar;
        existing.isSpeaking = p.isSpeaking;
        existing.discordUserId = p.discordUserId;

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
      walkPlanRef.current = null;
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

  const executeContextTarget = (target: ContextActionTarget) => {
    if (target.kind === 'station') {
      navigateAndInteract(target.id);
    } else {
      navigateAndSleep(target.id);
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

          // Cek objek interaktif terdekat (stasiun jurusan atau kasur tidur!)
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

      // 2. Interpolasi pemain lain, partikel & lampu kamar dinamis
      particles.emitAmbientPharmacyBubble(dt);
      if (atm.campfireOn) {
        particles.emitAmbientCampfireEmber(dt);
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

        const pz = getZoneAtGrid(p.renderGx, p.renderGy);
        if (pz && pz.isIndoor) occupiedRooms.add(pz.id);

        if (p.state === 'sleep') {
          const isoPt = gridToIso(p.renderGx, p.renderGy, 8);
          particles.emitSleepZzz(p.id, isoPt.x, isoPt.y, dt);
        } else if (p.state === 'swim' || isInPoolWater(p.renderGx, p.renderGy)) {
          const isoPt = gridToIso(p.renderGx, p.renderGy, -4);
          particles.emitSwimSplash(p.id, isoPt.x, isoPt.y, dt);
        }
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
      const maxCamY = Math.min(CAM_CENTER_BOUNDS.maxY, 622 - cam.h / 2);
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
      const offCtx = offCanvas.getContext('2d')!;
      offCtx.setTransform(subScale, 0, 0, subScale, 0, 0);
      renderApartmentWorldFrame(
        offCtx,
        floorCamX,
        floorCamY,
        offW,
        offH,
        Array.from(map.values()),
        currentSelfId,
        activeInteractionsRef.current,
        dims,
        atm,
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
        const anchorPt =
          promptTarget.kind === 'station'
            ? ROOM_STATIONS[promptTarget.id].promptAnchor
            : BED_SPOTS[promptTarget.id].promptAnchor;
        const anchor = gridToIso(anchorPt.gx, anchorPt.gy, anchorPt.gz);
        const bob = Math.sin(now / 260) * 2;
        const leftPct = ((anchor.x - cam.x) / cam.w) * 100;
        const topPct = ((anchor.y + bob - cam.y) / cam.h) * 100;
        const inView = leftPct >= 0 && leftPct <= 100 && topPct >= 0 && topPct <= 100;
        promptEl.style.left = `${leftPct.toFixed(3)}%`;
        promptEl.style.top = `${topPct.toFixed(3)}%`;
        promptEl.style.opacity = inView ? '1' : '0';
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
    // 2. Cek klik/hover pada salah satu 8 kasur tidur
    const bed = findBedAtGrid(gx, gy);
    if (bed) {
      const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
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

    // 3. Cek footprint lantai stasiun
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

    // 1. Klik stasiun kamar atau kasur tidur -> jalankan interaksi / tidur!
    const picked = pickHoverTargetAtWorld(pt.wx, pt.wy);
    if (picked) {
      executeContextTarget(picked);
      return;
    }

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

      {/* Mode Mobile / Touch: Virtual Analog Joystick + Tombol Aksi Dinamis Multi-Touch */}
      {touchMode && (
        <MobileTouchControls
          joystickVectorRef={joystickVectorRef}
          activePrompt={activePrompt}
          onJoystickStart={() => {
            walkPlanRef.current = null;
          }}
          onTriggerAction={() => {
            if (activePrompt) executeContextTarget(activePrompt);
          }}
          onSendEmote={onSendEmote}
        />
      )}

      {/* Mode PC: Kotak aksi fixed rapi di tengah-bawah layar (tepat di atas bar HUD bawah) */}
      {!touchMode && activePrompt && (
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
            WASD / Panah / Klik lantai, kasur, kolam, atau Minimap (A*) • <kbd>E</kbd> Interaksi / Tidur •{' '}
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
