import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type MutableRefObject,
  type PointerEvent,
} from 'react';
import {
  APARTMENT_PORTALS,
  BED_LIST,
  BED_SPOTS,
  CAMERA_VIEW_CLOSEUP,
  CAMERA_VIEW_NORMAL,
  CAMPFIRE_POS,
  CLICKABLE_SPOTS,
  COOP_PROPS,
  CROP_DEFS,
  DINING_PLATE_SLOTS,
  findAutoSitSpot,
  findBedAtGrid,
  findClickableSpotAtGrid,
  findNearestInteractable,
  findSeatExitTile,
  findStationAtGrid,
  FISH_POND_PROP,
  FISHING_BOARD_PROP,
  GARDEN_PLOTS,
  getAdjacentFishPondCast,
  getDistanceToPool,
  getFloorSurfaceAtGrid,
  getNearestFishPondStandSpot,
  getZoneAtGrid,
  INDOOR_ROOM_IDS,
  isBlockedGrid,
  isInApartmentRooftopPortalPad,
  isInApartmentStreetGatePad,
  isInPoolWater,
  isNearDiningTable,
  isPointNearRadio,
  isRadioAtGrid,
  ITEM_CATALOG,
  KITCHEN_PROPS,
  LOUNGE_SOCIAL_PROPS,
  MAJOR_GIFT_ITEMS,
  MAP_ZONES,
  pickBestSeat,
  RADIO_PROP,
  RECIPE_BY_ID,
  ROOM_DECOR_ANCHORS,
  ROOM_HEIGHT,
  ROOM_STATIONS,
  ROOM_WIDTH,
  SCREEN_MOVE_SPEED,
  SEAT_BY_ID,
  SHIPPING_BIN_PROP,
  SHOWER_BOOTHS,
  SLOT_LIST,
  SLOTS,
  SPRITE_HEIGHT,
  STATION_LIST,
  SWIM_SPEED_MULTIPLIER,
  TILE_H,
  TILE_W,
} from '../config/roomLayout';
import {
  findRooftopAStarPath,
  findRooftopAutoSitSpot,
  findRooftopClickableSpotAtGrid,
  findRooftopSeatExitTile,
  isInRooftopPortalPad,
  isRooftopBlockedGrid,
  ROOFTOP_PROPS,
  ROOFTOP_SEAT_BY_ID,
} from '../config/rooftopLayout';
import {
  findStreetAStarPath,
  findStreetAutoSitSpot,
  findStreetClickableSpotAtGrid,
  findStreetSeatExitTile,
  isInStreetBeachBusPad,
  isInStreetForestBusPad,
  isInStreetGatePortalPad,
  isInStreetNightMarketPad,
  isStreetBlockedGrid,
  STREET_PROPS,
  STREET_SEAT_BY_ID,
} from '../config/streetLayout';
import {
  BEACH_PROPS,
  BEACH_SEAT_BY_ID,
  findBeachAStarPath,
  findBeachAutoSitSpot,
  findBeachClickableSpotAtGrid,
  findBeachSeatExitTile,
  getAdjacentBeachPierCast,
  isBeachBlockedGrid,
  isBoatAtSecretCave,
  isBoatPositionValid,
  isInBeachBusPortalPad,
  isInBeachShallowWater,
  isOnBeachPier,
} from '../config/beachLayout';
import {
  findForestAStarPath,
  findForestAutoSitSpot,
  findForestClickableSpotAtGrid,
  findForestSeatExitTile,
  findForestTentAtGrid,
  FOREST_PROPS,
  FOREST_SEAT_BY_ID,
  FOREST_TENT_BY_ID,
  FOREST_TENTS,
  getForestCritterPositions,
  isForestBlockedGrid,
  isInForestBusPortalPad,
  isInForestCaveCrevice,
  isInForestOnsen,
} from '../config/forestLayout';
import {
  findFreeCarouselSeat,
  findNightMarketAStarPath,
  findNightMarketAutoSitSpot,
  findNightMarketClickableSpotAtGrid,
  findNightMarketSeatExitTile,
  getCarouselSeatWorldPos,
  isInNightMarketExitPad,
  isNightMarketBlockedGrid,
  NIGHT_MARKET_PROPS,
  NIGHT_MARKET_SEAT_BY_ID,
} from '../config/nightMarketLayout';
import {
  CAVE_PROPS,
  CAVE_SEAT_BY_ID,
  findCaveAStarPath,
  findCaveAutoSitSpot,
  findCaveClickableSpotAtGrid,
  findCaveSeatExitTile,
  getAdjacentCavePoolCast,
  getNearestCavePoolStandSpot,
  isCaveBlockedGrid,
  isInCaveExitPortalPad,
} from '../config/crystalCaveLayout';
import {
  BAND_INSTRUMENTS,
  getBandInstrumentFromSeatId,
  RACE_TRACKS,
} from '../config/minigameConfig';
import type { ActiveRaceOverlay } from '../engine/minigameRenderer';
import type { DayNightAtmosphere } from '../engine/dayNight';
import { gridToIso, isoToGrid } from '../engine/isoPrimitives';
import {
  resolveOverlayCollisions,
  type OverlayLayoutItem,
  type OverlaySubBox,
} from '../engine/overlayLayout';
import { ParticleSystem } from '../engine/particles';
import { SkyEffectSystem } from '../engine/skyEffects';
import { findAStarPath } from '../engine/pathfinding';
import {
  renderApartmentWorldFrame,
  type ClickMarker,
  type RenderableCat,
  type RenderableChicken,
  type RenderablePlayer,
} from '../engine/roomRenderer';
import { renderRooftopWorldFrame } from '../engine/rooftopRenderer';
import { renderStreetWorldFrame } from '../engine/streetRenderer';
import { renderBeachWorldFrame } from '../engine/beachRenderer';
import { renderForestWorldFrame } from '../engine/forestRenderer';
import { renderNightMarketWorldFrame } from '../engine/nightMarketRenderer';
import { renderCrystalCaveWorldFrame } from '../engine/crystalCaveRenderer';
import { soundManager } from '../engine/soundManager';
import type {
  CatPettedEvent,
  CoopFedEvent,
  FishCaughtEvent,
  MusicNotePlayedEvent,
  PlayerExpGainedEvent,
  PlayerFedFriendEvent,
  PlayerItemGiftedEvent,
  PlayerSocialEvent,
  WorldSkyEffectEvent,
} from '../services/socket';
import type {
  ActiveInteraction,
  ActiveOverlay,
  BandInstrumentId,
  CameraZoomMode,
  CatId,
  CatState,
  CharacterState,
  ChatBubble,
  CoLivingState,
  Direction,
  EconomyWorldState,
  FloatingEmote,
  FloatingWorldText,
  GiftedStatus,
  GridBox,
  InventoryItem,
  MapZoneId,
  MinigameWorldState,
  NatureWorldState,
  PlayerState,
  QuickMode,
  RaceTrackId,
  RecipeId,
  SlotId,
  SocialActionKind,
  SocialWorldState,
  TableDishId,
  WeatherMode,
  WorldZoneId,
} from '../types';
import { PixelItemIcon } from './CoLivingModals';
import type { LocalRaceHudState } from './HudOverlay';
import type { JoystickVector } from './MobileTouchControls';

export interface QuickModeCommand {
  id: number;
  mode: QuickMode;
}

export interface NavigateZoneCommand {
  id: number;
  zoneId: MapZoneId;
}

export type ContextActionTarget =
  | { kind: 'station'; id: SlotId; label: string; icon: string; color: string }
  | { kind: 'bed'; id: SlotId; label: string; icon: string; color: string; isWake: boolean }
  | { kind: 'cat'; id: CatId; name: string; label: string; icon: string; color: string }
  | { kind: 'radio'; id: 'radio'; label: string; icon: string; color: string }
  | { kind: 'fridge'; id: 'fridge'; label: string; icon: string; color: string }
  | { kind: 'stove'; id: 'stove'; label: string; icon: string; color: string }
  | { kind: 'sink'; id: 'sink'; label: string; icon: string; color: string }
  | {
      kind: 'dining_table';
      id: 'dining_table';
      action: 'eat' | 'place';
      slotIndex?: number;
      recipeId?: TableDishId;
      label: string;
      icon: string;
      color: string;
    }
  | { kind: 'fishing_board'; id: 'fishing_board'; label: string; icon: string; color: string }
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
  | { kind: 'rooftop_lift'; id: 'rooftop_lift'; label: string; icon: string; color: string }
  | { kind: 'apartment_lift'; id: 'apartment_lift'; label: string; icon: string; color: string }
  | { kind: 'whiteboard'; id: 'whiteboard'; label: string; icon: string; color: string }
  | { kind: 'mading'; id: 'mading'; label: string; icon: string; color: string }
  | { kind: 'wheel'; id: 'wheel'; label: string; icon: string; color: string }
  | { kind: 'photo_frame'; id: 'photo_frame'; label: string; icon: string; color: string }
  | { kind: 'cinema'; id: 'cinema'; label: string; icon: string; color: string }
  | { kind: 'telescope'; id: 'telescope'; label: string; icon: string; color: string }
  | { kind: 'bbq'; id: 'bbq'; label: string; icon: string; color: string }
  | { kind: 'street_gate'; id: 'street_gate'; label: string; icon: string; color: string }
  | { kind: 'apartment_gate'; id: 'apartment_gate'; label: string; icon: string; color: string }
  | { kind: 'shipping_bin'; id: 'shipping_bin'; label: string; icon: string; color: string }
  | { kind: 'street_shipping_bin'; id: 'street_shipping_bin'; label: string; icon: string; color: string }
  | { kind: 'cafe_shop'; id: 'cafe_shop'; label: string; icon: string; color: string }
  | { kind: 'minimarket_shop'; id: 'minimarket_shop'; label: string; icon: string; color: string }
  | { kind: 'claw_machine'; id: 'claw_machine'; label: string; icon: string; color: string }
  | { kind: 'room_decor'; id: 'room_decor'; label: string; icon: string; color: string }
  | { kind: 'room_aquarium'; id: SlotId; label: string; icon: string; color: string }
  | { kind: 'street_forest_bus'; id: 'street_forest_bus'; label: string; icon: string; color: string }
  | { kind: 'street_beach_bus'; id: 'street_beach_bus'; label: string; icon: string; color: string }
  | { kind: 'beach_street_bus'; id: 'beach_street_bus'; label: string; icon: string; color: string }
  | { kind: 'forest_street_bus'; id: 'forest_street_bus'; label: string; icon: string; color: string }
  | { kind: 'beach_shipping_bin'; id: 'beach_shipping_bin'; label: string; icon: string; color: string }
  | {
      kind: 'beach_pier_fish';
      id: 'beach_pier_fish';
      phase: 'idle' | 'casting' | 'bite';
      label: string;
      icon: string;
      color: string;
    }
  | { kind: 'beach_boat'; id: 'beach_boat'; label: string; icon: string; color: string }
  | {
      kind: 'forest_tent';
      id: 'forest_tent_1' | 'forest_tent_2';
      label: string;
      icon: string;
      color: string;
      isWake: boolean;
    }
  | { kind: 'forest_forage'; id: string; label: string; icon: string; color: string }
  | { kind: 'forest_firefly'; id: string; label: string; icon: string; color: string }
  | {
      kind: 'street_night_market';
      id: 'street_night_market';
      open: boolean;
      label: string;
      icon: string;
      color: string;
    }
  | { kind: 'night_market_exit'; id: 'night_market_exit'; label: string; icon: string; color: string }
  | { kind: 'nm_snacks'; id: 'nm_snacks'; label: string; icon: string; color: string }
  | { kind: 'nm_ringtoss'; id: 'nm_ringtoss'; label: string; icon: string; color: string }
  | { kind: 'nm_fireworks'; id: 'nm_fireworks'; label: string; icon: string; color: string }
  | { kind: 'nm_carousel'; id: 'nm_carousel'; label: string; icon: string; color: string }
  | { kind: 'forest_cave_crevice'; id: 'forest_cave_crevice'; label: string; icon: string; color: string }
  | { kind: 'cave_exit'; id: 'cave_exit'; label: string; icon: string; color: string }
  | {
      kind: 'cave_pool_fish';
      id: 'cave_pool_fish';
      phase: 'idle' | 'casting' | 'bite';
      label: string;
      icon: string;
      color: string;
    }
  | { kind: 'hide_seek_bell'; id: 'hide_seek_bell'; label: string; icon: string; color: string }
  | { kind: 'hide_seek_catch'; id: string; nickname: string; label: string; icon: string; color: string }
  | { kind: 'race_board_street'; id: 'race_board_street'; label: string; icon: string; color: string }
  | { kind: 'race_board_beach'; id: 'race_board_beach'; label: string; icon: string; color: string }
  | { kind: 'word_chain_lounge'; id: 'word_chain_lounge'; label: string; icon: string; color: string }
  | { kind: 'word_chain_cafe'; id: 'word_chain_cafe'; label: string; icon: string; color: string }
  | { kind: 'player'; id: string; nickname: string; label: string; icon: string; color: string };

interface HangoutCanvasProps {
  players: PlayerState[];
  cats: CatState[];
  coLiving: CoLivingState | null;
  social: SocialWorldState | null;
  economy: EconomyWorldState | null;
  nature: NatureWorldState | null;
  minigames: MinigameWorldState | null;
  localRaceHud: LocalRaceHudState | null;
  selfZoneId: WorldZoneId;
  nightMarketOpen: boolean;
  onScooter: boolean;
  sparkleTrailEnabled: boolean;
  inventory: InventoryItem[];
  selfId: string | null;
  isAdmin: boolean;
  chatBubbles: Map<string, ChatBubble>;
  giftedStatuses: Map<string, GiftedStatus>;
  emotes: FloatingEmote[];
  floatingTexts: FloatingWorldText[];
  activeInteractions: ActiveInteraction[];
  atmosphere: DayNightAtmosphere;
  weather: WeatherMode;
  bgmPlaying: boolean;
  zoomMode: CameraZoomMode;
  touchMode: boolean;
  activeOverlay: ActiveOverlay;
  joystickVectorRef: MutableRefObject<JoystickVector>;
  capturePhotoRef: MutableRefObject<(() => { fullPng: string; thumbJpeg: string } | null) | null>;
  teleportNonce: number;
  teleportTarget?: { nonce: number; x: number; y: number; direction?: Direction } | null;
  jumpCommandNonce: number;
  triggerActionNonce: number;
  cancelWalkNonce: number;
  quickModeCommand: QuickModeCommand | null;
  navigateZoneCommand: NavigateZoneCommand | null;
  navigateRooftopCommand: { id: number; gx: number; gy: number } | null;
  navigateStreetCommand: { id: number; gx: number; gy: number } | null;
  navigateBeachCommand: { id: number; gx: number; gy: number } | null;
  navigateForestCommand: { id: number; gx: number; gy: number } | null;
  navigateNightMarketCommand: { id: number; gx: number; gy: number } | null;
  navigateCaveCommand: { id: number; gx: number; gy: number } | null;
  cookingAnimTrigger: { nonce: number; active: boolean } | null;
  lastSkyEffectEvent: (WorldSkyEffectEvent & { nonce: number }) | null;
  lastJumpEvent: { nonce: number; playerId: string } | null;
  lastSocialEvent: (PlayerSocialEvent & { nonce: number }) | null;
  lastItemGiftedEvent: (PlayerItemGiftedEvent & { nonce: number }) | null;
  lastFedFriendEvent: (PlayerFedFriendEvent & { nonce: number }) | null;
  lastExpEvent: (PlayerExpGainedEvent & { nonce: number }) | null;
  lastCatPetEvent: (CatPettedEvent & { nonce: number }) | null;
  lastCoopFedEvent: (CoopFedEvent & { nonce: number }) | null;
  lastFishCaughtEvent: (FishCaughtEvent & { nonce: number }) | null;
  lastMusicNoteEvent: (MusicNotePlayedEvent & { nonce: number }) | null;
  morningSkipBanner: { gameDay: number; startedAt: number } | null;
  onActivePromptChange: (prompt: ContextActionTarget | null) => void;
  onZoneChange: (zoneId: MapZoneId | null) => void;
  onOpenOverlay: (overlay: ActiveOverlay) => void;
  onCloseOverlay: () => void;
  onLocalMove: (
    gx: number,
    gy: number,
    direction: Direction,
    state: CharacterState,
    sleepBedId?: SlotId | null,
    seatId?: string | null,
    fishingBobber?: { gx: number; gy: number } | null,
    onScooter?: boolean,
    sparkleTrail?: boolean
  ) => void;
  onAutoDismountScooter: () => void;
  onToggleScooterHotkey: () => void;
  onLocalStateChange: (state: CharacterState) => void;
  onLocalJump: () => void;
  onTriggerInteract: (stationId: SlotId, gx: number, gy: number, direction: Direction) => void;
  onTriggerSocial: (kind: SocialActionKind, targetPlayerId: string) => void;
  onChallengeRps: (targetPlayerId: string) => void;
  onOpenSocialItemPicker: (mode: 'give' | 'feed', target: { id: string; nickname: string }) => void;
  onAdminKick: (targetPlayerId: string) => void;
  onPetCat: (catId: CatId) => void;
  onOpenFridge: () => void;
  onOpenStove: () => void;
  onWashSink: () => void;
  onEatDiningTable: (slotIndex?: number) => void;
  onPlaceHeldOnTable: (recipeId: TableDishId) => void;
  onOpenFishingBoard: () => void;
  onOpenSeedPicker: (plotId: number) => void;
  onWaterPlot: (plotId: number) => void;
  onHarvestPlot: (plotId: number) => void;
  onFeedCoop: () => void;
  onCollectEggs: () => void;
  onFinishFishing: () => void;
  onShowerComplete: () => void;
  onTravelZone: (targetZoneId: WorldZoneId) => void;
  onOpenPomodoro: () => void;
  onOpenTelescope: () => void;
  onOpenBbq: () => void;
  onOpenWhiteboard: () => void;
  onOpenMading: () => void;
  onOpenWheel: () => void;
  onOpenPhotoFrame: () => void;
  onOpenShippingBin: () => void;
  onOpenDecorShop: () => void;
  onOpenRoomDecor: () => void;
  onOpenAquarium: (ownerSlot: SlotId) => void;
  onOpenMinimarket: () => void;
  onOpenClawMachine: () => void;
  onForageSpot: (spotId: string) => void;
  onCatchFirefly: () => void;
  onBoardBeachBoat: () => void;
  onLeaveBeachBoat: () => void;
  onMoveBeachBoat: (gx: number, gy: number, direction: Direction) => void;
  onOnsenComplete: () => void;
  onOpenNightMarketSnacks: () => void;
  onOpenRingToss: () => void;
  onOpenFireworksShop: () => void;
  onDiscoverCrystalCave: (from: 'beach' | 'forest') => void;
  onOpenHideSeek: () => void;
  onCatchHideSeek: (targetPlayerId: string) => void;
  onOpenRace: (trackId: RaceTrackId) => void;
  onOpenWordChain: () => void;
  onPlayBandNote: (instrument: BandInstrumentId, noteIndex: number) => void;
  onCheckpointReached: (nextIdx: number) => void;
  onRaceFinished: (trackId: RaceTrackId, raceId: string, timeMs: number) => void;
  onNotify: (msg: string) => void;
}

interface WalkPlan {
  waypoints: Array<{ gx: number; gy: number }>;
  arrivalMode?: 'mode_chat' | 'mode_phone' | 'mode_relax';
  arrivalDirection?: Direction;
  arrivalSeatId?: string;
  arrivalInteractStation?: SlotId;
  arrivalSleepBed?: SlotId;
  arrivalOpenRadio?: boolean;
  arrivalPetCat?: CatId;
  arrivalOpenFridge?: boolean;
  arrivalOpenStove?: boolean;
  arrivalWashSink?: boolean;
  arrivalDiningAction?: { action: 'eat' | 'place'; slotIndex?: number; recipeId?: TableDishId };
  arrivalOpenFishingBoard?: boolean;
  arrivalShowerId?: 'shower_1' | 'shower_2';
  arrivalGardenPlotId?: number;
  arrivalCoopAction?: 'feed' | 'collect';
  arrivalFishPond?: boolean;
  arrivalSocialProp?:
    | 'rooftop_lift'
    | 'apartment_lift'
    | 'whiteboard'
    | 'mading'
    | 'wheel'
    | 'photo_frame'
    | 'cinema'
    | 'telescope'
    | 'bbq'
    | 'street_gate'
    | 'apartment_gate'
    | 'shipping_bin'
    | 'street_shipping_bin'
    | 'cafe_shop'
    | 'minimarket_shop'
    | 'claw_machine'
    | 'street_forest_bus'
    | 'street_beach_bus'
    | 'beach_street_bus'
    | 'forest_street_bus'
    | 'beach_shipping_bin'
    | 'street_night_market'
    | 'night_market_exit'
    | 'nm_snacks'
    | 'nm_ringtoss'
    | 'nm_fireworks'
    | 'forest_cave_crevice'
    | 'cave_exit'
    | 'hide_seek_bell'
    | 'race_board_street'
    | 'race_board_beach'
    | 'word_chain_lounge'
    | 'word_chain_cafe';
  arrivalAquariumSlot?: SlotId;
  arrivalBeachPierFish?: boolean;
  arrivalBeachBoat?: boolean;
  arrivalForestTent?: 'forest_tent_1' | 'forest_tent_2';
  arrivalForestForageId?: string;
  arrivalForestFirefly?: boolean;
  arrivalCarousel?: boolean;
  arrivalCavePoolFish?: boolean;
}

interface CameraState {
  x: number;
  y: number;
  w: number;
  h: number;
  initialized: boolean;
}

interface SocialMenuAnchor {
  playerId: string;
  x: number;
  y: number;
}

const NETWORK_SYNC_INTERVAL_MS = 55;
const JUMP_VELOCITY = 114;
const JUMP_GRAVITY = 385;
const CAT_MOVE_SPEED = 44;
const CAM_CENTER_BOUNDS = {
  minX: -510,
  maxX: 510,
  minY: 118,
  maxY: 615,
};
const ROOFTOP_CAM_CENTER_BOUNDS = {
  minX: -145,
  maxX: 145,
  minY: 140,
  maxY: 225,
};
const STREET_CAM_CENTER_BOUNDS = {
  minX: -260,
  maxX: 260,
  minY: 120,
  maxY: 345,
};
const NATURE_CAM_CENTER_BOUNDS = {
  minX: -240,
  maxX: 240,
  minY: 115,
  maxY: 345,
};
const NIGHT_MARKET_CAM_CENTER_BOUNDS = {
  minX: -200,
  maxX: 200,
  minY: 110,
  maxY: 285,
};
const CAVE_CAM_CENTER_BOUNDS = {
  minX: -165,
  maxX: 165,
  minY: 105,
  maxY: 270,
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
  social,
  economy,
  nature,
  minigames,
  localRaceHud,
  selfZoneId,
  nightMarketOpen,
  onScooter,
  sparkleTrailEnabled,
  inventory,
  selfId,
  isAdmin,
  chatBubbles,
  giftedStatuses,
  emotes,
  floatingTexts,
  activeInteractions,
  atmosphere,
  weather,
  bgmPlaying,
  zoomMode,
  touchMode,
  activeOverlay,
  joystickVectorRef,
  capturePhotoRef,
  teleportNonce,
  teleportTarget,
  jumpCommandNonce,
  triggerActionNonce,
  cancelWalkNonce,
  quickModeCommand,
  navigateZoneCommand,
  navigateRooftopCommand,
  navigateStreetCommand,
  navigateBeachCommand,
  navigateForestCommand,
  navigateNightMarketCommand,
  navigateCaveCommand,
  cookingAnimTrigger,
  lastSkyEffectEvent,
  lastJumpEvent,
  lastSocialEvent,
  lastItemGiftedEvent,
  lastFedFriendEvent,
  lastExpEvent,
  lastCatPetEvent,
  lastCoopFedEvent,
  lastFishCaughtEvent,
  lastMusicNoteEvent,
  morningSkipBanner,
  onActivePromptChange,
  onZoneChange,
  onOpenOverlay,
  onCloseOverlay,
  onLocalMove,
  onAutoDismountScooter,
  onToggleScooterHotkey,
  onLocalStateChange,
  onLocalJump,
  onTriggerInteract,
  onTriggerSocial,
  onChallengeRps,
  onOpenSocialItemPicker,
  onAdminKick,
  onPetCat,
  onOpenFridge,
  onOpenStove,
  onWashSink,
  onEatDiningTable,
  onPlaceHeldOnTable,
  onOpenFishingBoard,
  onOpenSeedPicker,
  onWaterPlot,
  onHarvestPlot,
  onFeedCoop,
  onCollectEggs,
  onFinishFishing,
  onShowerComplete,
  onTravelZone,
  onOpenPomodoro,
  onOpenTelescope,
  onOpenBbq,
  onOpenWhiteboard,
  onOpenMading,
  onOpenWheel,
  onOpenPhotoFrame,
  onOpenShippingBin,
  onOpenDecorShop,
  onOpenRoomDecor,
  onOpenAquarium,
  onOpenMinimarket,
  onOpenClawMachine,
  onForageSpot,
  onCatchFirefly,
  onBoardBeachBoat,
  onLeaveBeachBoat,
  onMoveBeachBoat,
  onOnsenComplete,
  onOpenNightMarketSnacks,
  onOpenRingToss,
  onOpenFireworksShop,
  onDiscoverCrystalCave,
  onOpenHideSeek,
  onCatchHideSeek,
  onOpenRace,
  onOpenWordChain,
  onPlayBandNote,
  onCheckpointReached,
  onRaceFinished,
  onNotify,
}: HangoutCanvasProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ParticleSystem | null>(null);
  const skyEffectsRef = useRef<SkyEffectSystem | null>(null);
  const socialMenuRef = useRef<HTMLDivElement | null>(null);

  const playerOverlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const smoothOverlayOffsetYRef = useRef<Map<string, number>>(new Map());
  const emoteOverlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const floatTextOverlayRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const promptOverlayRef = useRef<HTMLDivElement | null>(null);

  const canvasPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const suppressNextCanvasClickRef = useRef<boolean>(false);
  const lastStageWidthRef = useRef<number>(0);
  const footstepTimerRef = useRef<number>(0);
  const sitExitCooldownUntilRef = useRef<number>(0);
  const viewDimsRef = useRef<{ w: number; h: number }>({
    w: CAMERA_VIEW_NORMAL.w,
    h: CAMERA_VIEW_NORMAL.h,
  });

  const renderPlayersRef = useRef<Map<string, RenderablePlayer>>(new Map());
  const renderCatsRef = useRef<Map<CatId, RenderableCat>>(new Map());
  const renderChickensRef = useRef<Map<string, RenderableChicken>>(new Map());
  const catPathsRef = useRef<Map<CatId, Array<{ gx: number; gy: number }>>>(new Map());
  const coLivingRef = useRef<CoLivingState | null>(coLiving);
  const socialRef = useRef<SocialWorldState | null>(social);
  const economyRef = useRef<EconomyWorldState | null>(economy);
  const natureRef = useRef<NatureWorldState | null>(nature);
  const minigamesRef = useRef<MinigameWorldState | null>(minigames);
  const localRaceHudRef = useRef<LocalRaceHudState | null>(localRaceHud);
  const finishedRaceIdRef = useRef<string | null>(null);
  const boatRenderPosRef = useRef<{ gx: number; gy: number }>({ gx: 20.6, gy: 20.6 });
  const lastBoatSyncRef = useRef<number>(0);
  const boatPaddleCooldownRef = useRef<number>(0);
  const onsenSoakSecRef = useRef<number>(0);
  const onsenDoneRef = useRef<boolean>(false);
  const selfZoneIdRef = useRef<WorldZoneId>(selfZoneId);
  const nightMarketOpenRef = useRef<boolean>(nightMarketOpen);
  const onScooterRef = useRef<boolean>(onScooter);
  const sparkleTrailRef = useRef<boolean>(sparkleTrailEnabled);
  const portalCooldownUntilRef = useRef<number>(0);
  const selfIdRef = useRef<string | null>(selfId);
  const emotesRef = useRef<FloatingEmote[]>(emotes);
  const floatingTextsRef = useRef<FloatingWorldText[]>(floatingTexts);
  const activeInteractionsRef = useRef<ActiveInteraction[]>(activeInteractions);
  const atmosphereRef = useRef<DayNightAtmosphere>(atmosphere);
  const weatherRef = useRef<WeatherMode>(weather);
  const bgmPlayingRef = useRef<boolean>(bgmPlaying);
  const zoomModeRef = useRef<CameraZoomMode>(zoomMode);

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
  const onWashSinkRef = useRef(onWashSink);
  const onEatDiningTableRef = useRef(onEatDiningTable);
  const onPlaceHeldOnTableRef = useRef(onPlaceHeldOnTable);
  const onOpenFishingBoardRef = useRef(onOpenFishingBoard);
  const onOpenSeedPickerRef = useRef(onOpenSeedPicker);
  const onWaterPlotRef = useRef(onWaterPlot);
  const onHarvestPlotRef = useRef(onHarvestPlot);
  const onFeedCoopRef = useRef(onFeedCoop);
  const onCollectEggsRef = useRef(onCollectEggs);
  const onFinishFishingRef = useRef(onFinishFishing);
  const onShowerCompleteRef = useRef(onShowerComplete);
  const onOpenOverlayRef = useRef(onOpenOverlay);
  const onCloseOverlayRef = useRef(onCloseOverlay);
  const onZoneChangeRef = useRef(onZoneChange);
  const onTravelZoneRef = useRef(onTravelZone);
  const onOpenPomodoroRef = useRef(onOpenPomodoro);
  const onOpenTelescopeRef = useRef(onOpenTelescope);
  const onOpenBbqRef = useRef(onOpenBbq);
  const onOpenWhiteboardRef = useRef(onOpenWhiteboard);
  const onOpenMadingRef = useRef(onOpenMading);
  const onOpenWheelRef = useRef(onOpenWheel);
  const onOpenPhotoFrameRef = useRef(onOpenPhotoFrame);
  const onAutoDismountScooterRef = useRef(onAutoDismountScooter);
  const onToggleScooterHotkeyRef = useRef(onToggleScooterHotkey);
  const onOpenShippingBinRef = useRef(onOpenShippingBin);
  const onOpenDecorShopRef = useRef(onOpenDecorShop);
  const onOpenRoomDecorRef = useRef(onOpenRoomDecor);
  const onOpenAquariumRef = useRef(onOpenAquarium);
  const onOpenMinimarketRef = useRef(onOpenMinimarket);
  const onOpenClawMachineRef = useRef(onOpenClawMachine);
  const onForageSpotRef = useRef(onForageSpot);
  const onCatchFireflyRef = useRef(onCatchFirefly);
  const onBoardBeachBoatRef = useRef(onBoardBeachBoat);
  const onLeaveBeachBoatRef = useRef(onLeaveBeachBoat);
  const onMoveBeachBoatRef = useRef(onMoveBeachBoat);
  const onOnsenCompleteRef = useRef(onOnsenComplete);
  const onOpenNightMarketSnacksRef = useRef(onOpenNightMarketSnacks);
  const onOpenRingTossRef = useRef(onOpenRingToss);
  const onOpenFireworksShopRef = useRef(onOpenFireworksShop);
  const onDiscoverCrystalCaveRef = useRef(onDiscoverCrystalCave);
  const onOpenHideSeekRef = useRef(onOpenHideSeek);
  const onCatchHideSeekRef = useRef(onCatchHideSeek);
  const onOpenRaceRef = useRef(onOpenRace);
  const onOpenWordChainRef = useRef(onOpenWordChain);
  const onPlayBandNoteRef = useRef(onPlayBandNote);
  const onCheckpointReachedRef = useRef(onCheckpointReached);
  const onRaceFinishedRef = useRef(onRaceFinished);
  const onNotifyRef = useRef(onNotify);

  onLocalMoveRef.current = onLocalMove;
  onLocalStateChangeRef.current = onLocalStateChange;
  onLocalJumpRef.current = onLocalJump;
  onTriggerInteractRef.current = onTriggerInteract;
  onPetCatRef.current = onPetCat;
  onOpenFridgeRef.current = onOpenFridge;
  onOpenStoveRef.current = onOpenStove;
  onWashSinkRef.current = onWashSink;
  onEatDiningTableRef.current = onEatDiningTable;
  onPlaceHeldOnTableRef.current = onPlaceHeldOnTable;
  onOpenFishingBoardRef.current = onOpenFishingBoard;
  onOpenSeedPickerRef.current = onOpenSeedPicker;
  onWaterPlotRef.current = onWaterPlot;
  onHarvestPlotRef.current = onHarvestPlot;
  onFeedCoopRef.current = onFeedCoop;
  onCollectEggsRef.current = onCollectEggs;
  onFinishFishingRef.current = onFinishFishing;
  onShowerCompleteRef.current = onShowerComplete;
  onOpenOverlayRef.current = onOpenOverlay;
  onCloseOverlayRef.current = onCloseOverlay;
  onZoneChangeRef.current = onZoneChange;
  onTravelZoneRef.current = onTravelZone;
  onOpenPomodoroRef.current = onOpenPomodoro;
  onOpenTelescopeRef.current = onOpenTelescope;
  onOpenBbqRef.current = onOpenBbq;
  onOpenWhiteboardRef.current = onOpenWhiteboard;
  onOpenMadingRef.current = onOpenMading;
  onOpenWheelRef.current = onOpenWheel;
  onOpenPhotoFrameRef.current = onOpenPhotoFrame;
  onAutoDismountScooterRef.current = onAutoDismountScooter;
  onToggleScooterHotkeyRef.current = onToggleScooterHotkey;
  onOpenShippingBinRef.current = onOpenShippingBin;
  onOpenDecorShopRef.current = onOpenDecorShop;
  onOpenRoomDecorRef.current = onOpenRoomDecor;
  onOpenAquariumRef.current = onOpenAquarium;
  onOpenMinimarketRef.current = onOpenMinimarket;
  onOpenClawMachineRef.current = onOpenClawMachine;
  onForageSpotRef.current = onForageSpot;
  onCatchFireflyRef.current = onCatchFirefly;
  onBoardBeachBoatRef.current = onBoardBeachBoat;
  onLeaveBeachBoatRef.current = onLeaveBeachBoat;
  onMoveBeachBoatRef.current = onMoveBeachBoat;
  onOnsenCompleteRef.current = onOnsenComplete;
  onOpenNightMarketSnacksRef.current = onOpenNightMarketSnacks;
  onOpenRingTossRef.current = onOpenRingToss;
  onOpenFireworksShopRef.current = onOpenFireworksShop;
  onDiscoverCrystalCaveRef.current = onDiscoverCrystalCave;
  onOpenHideSeekRef.current = onOpenHideSeek;
  onCatchHideSeekRef.current = onCatchHideSeek;
  onOpenRaceRef.current = onOpenRace;
  onOpenWordChainRef.current = onOpenWordChain;
  onPlayBandNoteRef.current = onPlayBandNote;
  onCheckpointReachedRef.current = onCheckpointReached;
  onRaceFinishedRef.current = onRaceFinished;
  onNotifyRef.current = onNotify;
  coLivingRef.current = coLiving;
  socialRef.current = social;
  economyRef.current = economy;
  natureRef.current = nature;
  minigamesRef.current = minigames;
  localRaceHudRef.current = localRaceHud;
  selfZoneIdRef.current = selfZoneId;
  nightMarketOpenRef.current = nightMarketOpen;
  onScooterRef.current = onScooter;
  sparkleTrailRef.current = sparkleTrailEnabled;

  // Ekspos fungsi tangkap PNG & thumbnail JPEG bersih untuk Mode Foto (📸)
  useEffect(() => {
    capturePhotoRef.current = () => {
      const canvas = displayCanvasRef.current;
      if (!canvas || canvas.width === 0 || canvas.height === 0) return null;

      // Ekspor PNG pixel art tajam (maks lebar 960px agar jernih sekaligus ringan untuk upload/download di Discord!)
      const maxW = 960;
      const scale = canvas.width > maxW ? maxW / canvas.width : 1;
      const expW = Math.max(320, Math.round(canvas.width * scale));
      const expH = Math.max(180, Math.round(canvas.height * scale));
      const exp = document.createElement('canvas');
      exp.width = expW;
      exp.height = expH;
      const ectx = exp.getContext('2d');
      let fullPng: string;
      if (ectx) {
        ectx.imageSmoothingEnabled = false;
        ectx.drawImage(canvas, 0, 0, expW, expH);
        fullPng = exp.toDataURL('image/png');
      } else {
        fullPng = canvas.toDataURL('image/png');
      }

      const thumb = document.createElement('canvas');
      thumb.width = 320;
      thumb.height = 180;
      const tctx = thumb.getContext('2d');
      if (!tctx) return { fullPng, thumbJpeg: fullPng };
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
      const thumbJpeg = thumb.toDataURL('image/jpeg', 0.78);
      return { fullPng, thumbJpeg };
    };
    return () => {
      capturePhotoRef.current = null;
    };
  }, [capturePhotoRef]);

  // Saat berpindah zona dunia, reset kamera, walkPlan, bersihkan partikel zona lama, & pasang cooldown portal
  useEffect(() => {
    walkPlanRef.current = null;
    cameraRef.current.initialized = false;
    portalCooldownUntilRef.current = performance.now() + 1800;
    hoveredTargetRef.current = null;
    nearbyTargetRef.current = null;
    setHoveredTarget(null);
    setNearbyTarget(null);
    particlesRef.current?.clear();
  }, [selfZoneId]);

  const [stageLayout, setStageLayout] = useState<{
    width: number;
    height: number;
    isPortrait: boolean;
    camW: number;
    camH: number;
  } | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<ContextActionTarget | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<ContextActionTarget | null>(null);
  const [socialMenuAnchor, setSocialMenuAnchor] = useState<SocialMenuAnchor | null>(null);
  const [clampedMenuPos, setClampedMenuPos] = useState<{ left: number; top: number } | null>(null);
  const [raceSplash, setRaceSplash] = useState<string | null>(null);
  const [blindfoldSecs, setBlindfoldSecs] = useState<number>(0);

  // Musik Band Real-Time: bunyikan synthesizer Web Audio & partikel not balok 🎵
  useEffect(() => {
    if (!lastMusicNoteEvent) return;
    soundManager.playBandNote(lastMusicNoteEvent.instrument, lastMusicNoteEvent.noteIndex);
    const p = renderPlayersRef.current.get(lastMusicNoteEvent.playerId);
    if (p && (p.zoneId ?? 'apartment') === selfZoneIdRef.current) {
      const iso = gridToIso(p.renderGx, p.renderGy, 28);
      const col = BAND_INSTRUMENTS[lastMusicNoteEvent.instrument]?.color ?? '#f472b6';
      particlesRef.current?.emitBandNote(iso.x, iso.y, col);
    }
  }, [lastMusicNoteEvent]);

  // Countdown 3-2-1-GO! saat Balap Skuter dimulai
  useEffect(() => {
    if (!localRaceHud) {
      setRaceSplash(null);
      return;
    }
    let lastBeep = -1;
    const tick = () => {
      const rem = localRaceHud.countdownEndsAt - Date.now();
      if (rem > 0) {
        const sec = Math.min(3, Math.max(1, Math.ceil(rem / 1000)));
        setRaceSplash(String(sec));
        if (sec !== lastBeep) {
          lastBeep = sec;
          soundManager.playRaceCountdown(false);
        }
      } else if (rem > -950) {
        setRaceSplash('GO! 🏁');
        if (lastBeep !== 0) {
          lastBeep = 0;
          soundManager.playRaceCountdown(true);
        }
      } else {
        setRaceSplash(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 120);
    return () => window.clearInterval(id);
  }, [localRaceHud?.raceId, localRaceHud?.countdownEndsAt]);

  // Countdown blindfold 15 detik khusus Pencari Petak Umpet
  const isSeekerBlindfolded = Boolean(
    minigames?.hideSeek?.active &&
      minigames.hideSeek.phase === 'hiding' &&
      minigames.hideSeek.seekerId === selfId
  );
  useEffect(() => {
    if (!isSeekerBlindfolded || !minigames?.hideSeek) {
      setBlindfoldSecs(0);
      return;
    }
    const upd = () => {
      setBlindfoldSecs(Math.max(1, Math.ceil((minigames.hideSeek!.hideEndsAt - Date.now()) / 1000)));
    };
    upd();
    const id = window.setInterval(upd, 250);
    return () => window.clearInterval(id);
  }, [isSeekerBlindfolded, minigames?.hideSeek?.hideEndsAt]);

  selfIdRef.current = selfId;
  emotesRef.current = emotes;
  floatingTextsRef.current = floatingTexts;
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

  // Laporkan activePrompt ke App -> HudOverlay (tanpa tumpang tindih!)
  useEffect(() => {
    onActivePromptChange(activePrompt);
  }, [activePrompt, onActivePromptChange]);

  // Sinkronkan tutup menu sosial saat Single Active UI Manager berpindah ke overlay lain
  useEffect(() => {
    if (activeOverlay !== 'playerMenu') {
      setSocialMenuAnchor(null);
      setClampedMenuPos(null);
    }
  }, [activeOverlay]);

  // Viewport Clamping presisi untuk Menu Interaksi Cepat Antar-Pemain (anti terpotong 4 sisi!)
  useLayoutEffect(() => {
    if (activeOverlay !== 'playerMenu' || !socialMenuAnchor) return;
    const el = socialMenuRef.current;
    if (!el) return;

    const clampNow = () => {
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const padX = 12;
      const topSafe = vh <= 480 ? 54 : 68;
      const bottomSafe = vh <= 480 ? 64 : 84;

      const rawLeft = socialMenuAnchor.x - rect.width / 2;
      const left = Math.max(padX, Math.min(vw - rect.width - padX, rawLeft));

      // Default di atas karakter; flip ke bawah jika mepet HUD atas, lalu clamp di atas HUD bawah!
      let top = socialMenuAnchor.y - rect.height - 14;
      if (top < topSafe) {
        top = socialMenuAnchor.y + 18;
      }
      top = Math.max(topSafe, Math.min(vh - rect.height - bottomSafe, top));
      setClampedMenuPos({ left: Math.round(left), top: Math.round(top) });
    };

    clampNow();
    window.addEventListener('resize', clampNow);
    return () => window.removeEventListener('resize', clampNow);
  }, [activeOverlay, socialMenuAnchor]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = (allowDuringInput = false) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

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
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        const camH = zoomModeRef.current === 'closeup' ? 228 : 312;
        const camW = Math.max(148, Math.min(340, Math.round(camH * (w / h))));
        setStageLayout({ width: w, height: h, isPortrait: true, camW, camH });
      } else {
        // Isi penuh viewport landscape agar tidak ada ruang kosong/letterbox yang boros ruang
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        const dims = zoomModeRef.current === 'closeup' ? CAMERA_VIEW_CLOSEUP : CAMERA_VIEW_NORMAL;
        const aspect = w / Math.max(1, h);
        const camH = dims.h;
        const camW = Math.max(240, Math.min(560, Math.round(camH * aspect)));
        setStageLayout({
          width: w,
          height: h,
          isPortrait: false,
          camW,
          camH,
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

  // Sinkronkan daftar pemain & atribut terbaru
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
        existing.zoneId = p.zoneId ?? 'apartment';
        existing.avatar = p.avatar;
        existing.isSpeaking = p.isSpeaking;
        existing.discordUserId = p.discordUserId;
        existing.heldItemId = p.heldItemId ?? null;
        existing.heldItem = p.heldItem ?? null;
        existing.hunger = p.hunger ?? existing.hunger ?? 85;
        existing.hygiene = p.hygiene ?? existing.hygiene ?? 85;
        existing.level = p.level ?? existing.level ?? 1;
        existing.exp = p.exp ?? existing.exp ?? 0;
        existing.coins = p.coins ?? existing.coins ?? 100;

        if (!isSelf) {
          existing.x = p.x;
          existing.y = p.y;
          existing.direction = p.direction;
          existing.state = p.state;
          existing.sleepBedId = p.sleepBedId ?? null;
          existing.seatId = p.seatId ?? null;
          existing.fishingBobber = p.fishingBobber ?? null;
          existing.onScooter = Boolean(p.onScooter);
          existing.sparkleTrail = Boolean(p.sparkleTrail);
        } else {
          existing.onScooter = onScooterRef.current;
          existing.sparkleTrail = (existing.level ?? 1) >= 8 && sparkleTrailRef.current;
          if (p.seatId?.startsWith('beach_boat_')) {
            if (existing.seatId !== p.seatId) {
              existing.seatId = p.seatId;
              existing.state = p.state;
              existing.renderGx = p.x;
              existing.renderGy = p.y;
              existing.x = p.x;
              existing.y = p.y;
              walkPlanRef.current = null;
            }
          } else if (existing.seatId?.startsWith('beach_boat_') && !p.seatId) {
            existing.seatId = null;
            existing.state = p.state;
            existing.renderGx = p.x;
            existing.renderGy = p.y;
            existing.x = p.x;
            existing.y = p.y;
          }
          if (p.state.startsWith('interact_')) {
            existing.state = p.state;
            existing.direction = p.direction;
          }
        }
      }
    }

    for (const id of map.keys()) {
      if (!incomingIds.has(id)) map.delete(id);
    }
  }, [players, selfId]);

  // Sinkronkan 2 Kucing AI Apartemen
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

  useEffect(() => {
    if (!lastJumpEvent) return;
    const p = renderPlayersRef.current.get(lastJumpEvent.playerId);
    if (!p || p.state === 'sleep') return;
    p.vz = JUMP_VELOCITY;
    if (p.z <= 0) p.z = 0.5;
  }, [lastJumpEvent]);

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

  useEffect(() => {
    if (!lastItemGiftedEvent || !particlesRef.current) return;
    const particles = particlesRef.current;
    const fromP = renderPlayersRef.current.get(lastItemGiftedEvent.fromPlayerId);
    const toP = renderPlayersRef.current.get(lastItemGiftedEvent.toPlayerId);
    if (!fromP || !toP) return;

    const fromIso = gridToIso(fromP.renderGx, fromP.renderGy, fromP.z);
    const toIso = gridToIso(toP.renderGx, toP.renderGy, toP.z);
    soundManager.playGiftSparkle();
    particles.launchItemProjectile(
      lastItemGiftedEvent.itemId,
      fromIso.x,
      fromIso.y,
      toIso.x,
      toIso.y,
      () => {
        const curTarget = renderPlayersRef.current.get(lastItemGiftedEvent.toPlayerId);
        const curIso = curTarget ? gridToIso(curTarget.renderGx, curTarget.renderGy, 0) : toIso;
        particles.emitGiftSparkles(curIso.x, curIso.y, '#fde047');
      }
    );
  }, [lastItemGiftedEvent]);

  useEffect(() => {
    if (!lastFedFriendEvent || !particlesRef.current) return;
    const particles = particlesRef.current;
    const fromP = renderPlayersRef.current.get(lastFedFriendEvent.fromPlayerId);
    const toP = renderPlayersRef.current.get(lastFedFriendEvent.toPlayerId);
    if (!fromP || !toP) return;

    const fromIso = gridToIso(fromP.renderGx, fromP.renderGy, fromP.z);
    const toIso = gridToIso(toP.renderGx, toP.renderGy, toP.z);
    particles.launchItemProjectile(
      lastFedFriendEvent.itemId,
      fromIso.x,
      fromIso.y,
      toIso.x,
      toIso.y,
      () => {
        const curTarget = renderPlayersRef.current.get(lastFedFriendEvent.toPlayerId);
        const curIso = curTarget ? gridToIso(curTarget.renderGx, curTarget.renderGy, 0) : toIso;
        soundManager.playEatMunch();
        if (lastFedFriendEvent.isRawFish) {
          if (curTarget) curTarget.pokeShakeUntil = performance.now() + 550;
          particles.emitPokeBang(curIso.x, curIso.y);
        } else {
          particles.emitHeartBurst(curIso.x, curIso.y, 4);
        }
      }
    );
  }, [lastFedFriendEvent]);

  useEffect(() => {
    if (!lastExpEvent || !lastExpEvent.leveledUp || !particlesRef.current) return;
    const p = renderPlayersRef.current.get(lastExpEvent.playerId);
    if (p) {
      const iso = gridToIso(p.renderGx, p.renderGy, p.z);
      particlesRef.current.emitLevelUpBurst(iso.x, iso.y);
    }
    soundManager.playLevelUp();
  }, [lastExpEvent]);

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

  useEffect(() => {
    if (!cookingAnimTrigger || !selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    if (cookingAnimTrigger.active) {
      self.state = 'cooking';
      self.direction = KITCHEN_PROPS.stove.interactSpot.direction;
      self.seatId = null;
      onLocalMoveRef.current(
        Math.round(self.renderGx * 100) / 100,
        Math.round(self.renderGy * 100) / 100,
        self.direction,
        'cooking',
        null,
        null,
        null
      );
    } else if (self.state === 'cooking') {
      self.state = 'idle';
      onLocalMoveRef.current(
        Math.round(self.renderGx * 100) / 100,
        Math.round(self.renderGy * 100) / 100,
        self.direction,
        'idle',
        null,
        null,
        null
      );
    }
  }, [cookingAnimTrigger]);

  useEffect(() => {
    if (!lastCoopFedEvent || !particlesRef.current) return;
    const pt = gridToIso(
      COOP_PROPS.trough.promptAnchor.gx,
      COOP_PROPS.trough.promptAnchor.gy,
      8
    );
    particlesRef.current.emitCornScatter(pt.x, pt.y);
  }, [lastCoopFedEvent]);

  useEffect(() => {
    if (!lastFishCaughtEvent || !particlesRef.current) return;
    const fisher = renderPlayersRef.current.get(lastFishCaughtEvent.playerId);
    const bob = fisher?.fishingBobber ?? FISH_POND_PROP.bobberSpot;
    const bp = gridToIso(bob.gx, bob.gy, -3);
    particlesRef.current.emitBigPoolSplash(bp.x, bp.y);
  }, [lastFishCaughtEvent]);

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

  // Efek langit outdoor tersinkronisasi (Kembang Api & Lentera Terbang)
  useEffect(() => {
    if (!lastSkyEffectEvent) return;
    if (!skyEffectsRef.current) skyEffectsRef.current = new SkyEffectSystem();
    if (lastSkyEffectEvent.itemId === 'kembang_api') {
      skyEffectsRef.current.spawnFirework(
        lastSkyEffectEvent.zoneId,
        lastSkyEffectEvent.gx,
        lastSkyEffectEvent.gy
      );
      if (lastSkyEffectEvent.zoneId === selfZoneIdRef.current) {
        soundManager.playFireworkLaunch();
      }
    } else {
      skyEffectsRef.current.spawnLantern(
        lastSkyEffectEvent.zoneId,
        lastSkyEffectEvent.gx,
        lastSkyEffectEvent.gy
      );
      if (lastSkyEffectEvent.zoneId === selfZoneIdRef.current) {
        soundManager.playLanternRelease();
      }
    }
  }, [lastSkyEffectEvent]);

  useEffect(() => {
    if (teleportNonce === 0 || !selfId) return;
    const targetPlayer = players.find((p) => p.id === selfId);
    const localRender = renderPlayersRef.current.get(selfId);
    const tx = teleportTarget?.nonce === teleportNonce ? teleportTarget.x : targetPlayer?.x;
    const ty = teleportTarget?.nonce === teleportNonce ? teleportTarget.y : targetPlayer?.y;
    const tdir =
      teleportTarget?.nonce === teleportNonce && teleportTarget.direction
        ? teleportTarget.direction
        : targetPlayer?.direction ?? 'down_left';
    if (localRender && typeof tx === 'number' && typeof ty === 'number') {
      localRender.renderGx = tx;
      localRender.renderGy = ty;
      localRender.x = tx;
      localRender.y = ty;
      localRender.direction = tdir;
      localRender.state = 'idle';
      localRender.sleepBedId = null;
      localRender.seatId = null;
      localRender.fishingBobber = null;
      walkPlanRef.current = null;
      cameraRef.current.initialized = false;
    }
  }, [teleportNonce, teleportTarget, selfId]);

  const wakeFromBed = (self: RenderablePlayer) => {
    const bed = self.sleepBedId ? BED_SPOTS[self.sleepBedId] : null;
    const tent =
      !bed && self.seatId?.startsWith('forest_tent_') ? FOREST_TENT_BY_ID[self.seatId] : null;
    if (bed) {
      self.renderGx = bed.wakeSpot.gx;
      self.renderGy = bed.wakeSpot.gy;
      self.x = bed.wakeSpot.gx;
      self.y = bed.wakeSpot.gy;
    } else if (tent) {
      self.renderGx = tent.wakeSpot.gx;
      self.renderGy = tent.wakeSpot.gy;
      self.x = tent.wakeSpot.gx;
      self.y = tent.wakeSpot.gy;
    }
    self.state = 'idle';
    self.sleepBedId = null;
    self.seatId = null;
    onLocalMoveRef.current(
      Math.round(self.renderGx * 100) / 100,
      Math.round(self.renderGy * 100) / 100,
      self.direction,
      'idle',
      null,
      null,
      null
    );
  };

  const standUpFromSeat = (self: RenderablePlayer, doHop: boolean) => {
    // Keluar dari Rakit Laut 4 Penumpang -> langsung kirim event beach:boat_leave + hop ringan
    if (self.seatId?.startsWith('beach_boat_')) {
      self.seatId = null;
      self.state = 'idle';
      walkPlanRef.current = null;
      sitExitCooldownUntilRef.current = performance.now() + 850;
      onLeaveBeachBoatRef.current();
      if (doHop) {
        self.vz = 92;
        self.z = 0.5;
        soundManager.playJump();
        onLocalJumpRef.current();
      }
      return;
    }
    const zId = selfZoneIdRef.current;
    const isRoof = zId === 'rooftop';
    const isSt = zId === 'street';
    const isBch = zId === 'beach';
    const isFor = zId === 'forest';
    const isNm = zId === 'night_market';
    const isCave = zId === 'crystal_cave';
    const spot = self.seatId
      ? isRoof
        ? ROOFTOP_SEAT_BY_ID[self.seatId]
        : isSt
          ? STREET_SEAT_BY_ID[self.seatId]
          : isBch
            ? BEACH_SEAT_BY_ID[self.seatId]
            : isFor
              ? FOREST_SEAT_BY_ID[self.seatId]
              : isNm
                ? NIGHT_MARKET_SEAT_BY_ID[self.seatId]
                : isCave
                  ? CAVE_SEAT_BY_ID[self.seatId]
                  : SEAT_BY_ID[self.seatId]
      : null;
    const exit = isRoof
      ? findRooftopSeatExitTile(spot, self.renderGx, self.renderGy)
      : isSt
        ? findStreetSeatExitTile(spot, self.renderGx, self.renderGy)
        : isBch
          ? findBeachSeatExitTile(spot, self.renderGx, self.renderGy)
          : isFor
            ? findForestSeatExitTile(spot, self.renderGx, self.renderGy)
            : isNm
              ? findNightMarketSeatExitTile(spot, self.renderGx, self.renderGy)
              : isCave
                ? findCaveSeatExitTile(spot, self.renderGx, self.renderGy)
                : findSeatExitTile(spot, self.renderGx, self.renderGy);
    self.renderGx = exit.gx;
    self.renderGy = exit.gy;
    self.x = exit.gx;
    self.y = exit.gy;
    self.seatId = null;
    self.state = 'idle';
    walkPlanRef.current = null;
    sitExitCooldownUntilRef.current = performance.now() + 850;
    if (doHop) {
      self.vz = 92;
      self.z = 0.5;
      soundManager.playJump();
      onLocalJumpRef.current();
    }
    onLocalMoveRef.current(
      Math.round(self.renderGx * 100) / 100,
      Math.round(self.renderGy * 100) / 100,
      self.direction,
      'idle',
      null,
      null,
      null
    );
  };

  const navigateAndSleepTent = (tentId: 'forest_tent_1' | 'forest_tent_2') => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    const tent = FOREST_TENT_BY_ID[tentId];
    if (!self || !tent) return;

    if (self.state === 'sleep' && self.seatId === tentId) {
      wakeFromBed(self);
      return;
    }
    ensureReadyToWalk(self);

    const dist = Math.hypot(self.renderGx - tent.wakeSpot.gx, self.renderGy - tent.wakeSpot.gy);
    if (dist <= 2.15) {
      self.renderGx = tent.sleepSpot.gx;
      self.renderGy = tent.sleepSpot.gy;
      self.x = tent.sleepSpot.gx;
      self.y = tent.sleepSpot.gy;
      self.direction = tent.sleepSpot.direction;
      self.state = 'sleep';
      self.sleepBedId = null;
      self.seatId = tentId;
      self.z = 0;
      self.vz = 0;
      walkPlanRef.current = null;
      soundManager.playBedSleep();
      onLocalMoveRef.current(
        tent.sleepSpot.gx,
        tent.sleepSpot.gy,
        tent.sleepSpot.direction,
        'sleep',
        null,
        tentId,
        null
      );
      return;
    }

    const path = findForestAStarPath(self.renderGx, self.renderGy, tent.wakeSpot.gx, tent.wakeSpot.gy);
    if (path.length === 0) return;
    walkPlanRef.current = {
      waypoints: path,
      arrivalDirection: tent.sleepSpot.direction,
      arrivalForestTent: tentId,
    };
    clickMarkerRef.current = {
      gx: tent.wakeSpot.gx,
      gy: tent.wakeSpot.gy,
      createdAt: performance.now(),
    };
  };

  const ensureReadyToWalk = (self: RenderablePlayer) => {
    if (self.state === 'sleep') wakeFromBed(self);
    if (self.seatId) standUpFromSeat(self, false);
    if (self.state === 'fishing') {
      fishingPhaseRef.current = 'idle';
      self.fishingBobber = null;
      self.state = 'idle';
    }
  };

  const getPlayerScreenAnchor = (playerId: string): { x: number; y: number } => {
    const target = renderPlayersRef.current.get(playerId);
    const canvas = displayCanvasRef.current;
    if (!target || !canvas) {
      return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    }
    const rect = canvas.getBoundingClientRect();
    const cam = cameraRef.current;
    const iso = gridToIso(target.renderGx, target.renderGy, 18);
    return {
      x: rect.left + ((iso.x - cam.x) / cam.w) * rect.width,
      y: rect.top + ((iso.y - cam.y) / cam.h) * rect.height,
    };
  };

  const navigateAndInteract = (stationId: SlotId) => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);

    const st = ROOM_STATIONS[stationId];
    const dist = Math.hypot(self.renderGx - st.interactSpot.gx, self.renderGy - st.interactSpot.gy);
    if (dist <= 0.7) {
      self.renderGx = st.interactSpot.gx;
      self.renderGy = st.interactSpot.gy;
      self.x = st.interactSpot.gx;
      self.y = st.interactSpot.gy;
      self.direction = st.interactSpot.direction;
      self.state = `interact_${stationId}`;
      self.sleepBedId = null;
      self.seatId = null;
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

    if (self.state === 'sleep' && self.sleepBedId === bedId) {
      wakeFromBed(self);
      return;
    }
    ensureReadyToWalk(self);

    const bed = BED_SPOTS[bedId];
    const dist = Math.hypot(self.renderGx - bed.sleepSpot.gx, self.renderGy - bed.sleepSpot.gy);
    if (dist <= 1.55) {
      self.renderGx = bed.sleepSpot.gx;
      self.renderGy = bed.sleepSpot.gy;
      self.x = bed.sleepSpot.gx;
      self.y = bed.sleepSpot.gy;
      self.direction = bed.sleepSpot.direction;
      self.state = 'sleep';
      self.sleepBedId = bedId;
      self.seatId = null;
      self.z = 0;
      self.vz = 0;
      walkPlanRef.current = null;
      soundManager.playBedSleep();
      onLocalMoveRef.current(
        bed.sleepSpot.gx,
        bed.sleepSpot.gy,
        bed.sleepSpot.direction,
        'sleep',
        bedId,
        null,
        null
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
    if (!self || self.state === 'sleep') return;

    if (self.seatId) {
      standUpFromSeat(self, true);
      return;
    }

    if (self.z > 0.25) return;
    self.vz = JUMP_VELOCITY;
    self.z = 0.5;
    soundManager.playJump();
    onLocalJumpRef.current();
  };

  const navigateAndOpenRadio = () => {
    if (!selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;

    if (isPointNearRadio(self.renderGx, self.renderGy)) {
      soundManager.playUiPop();
      onOpenOverlayRef.current('radio');
      return;
    }

    ensureReadyToWalk(self);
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

    const dist = Math.hypot(self.renderGx - cat.renderGx, self.renderGy - cat.renderGy);
    if (dist <= 1.95) {
      onPetCatRef.current(catId);
      return;
    }

    ensureReadyToWalk(self);
    const path = findAStarPath(self.renderGx, self.renderGy, cat.renderGx, cat.renderGy);
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path, arrivalPetCat: catId };
    clickMarkerRef.current = { gx: cat.renderGx, gy: cat.renderGy, createdAt: performance.now() };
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
    self.seatId = null;
    walkPlanRef.current = null;
    showerEndTimeRef.current = performance.now() + 3000;
    soundManager.playShowerWater();
    onLocalMoveRef.current(
      sh.standSpot.gx,
      sh.standSpot.gy,
      sh.standSpot.direction,
      'shower',
      null,
      null,
      null
    );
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
      self.fishingBobber = null;
      onLocalMoveRef.current(
        Math.round(self.renderGx * 100) / 100,
        Math.round(self.renderGy * 100) / 100,
        self.direction,
        'idle',
        null,
        null,
        null
      );
      onFinishFishingRef.current();
      return;
    }
    if (fishingPhaseRef.current === 'casting') return;

    const cast =
      selfZoneIdRef.current === 'beach'
        ? getAdjacentBeachPierCast(self.renderGx, self.renderGy)
        : selfZoneIdRef.current === 'crystal_cave'
          ? getAdjacentCavePoolCast(self.renderGx, self.renderGy)
          : getAdjacentFishPondCast(self.renderGx, self.renderGy);
    if (!cast) return;

    self.direction = cast.direction;
    self.fishingBobber = cast.bobber;
    self.state = 'fishing';
    self.sleepBedId = null;
    self.seatId = null;
    walkPlanRef.current = null;

    const now = performance.now();
    fishingPhaseRef.current = 'casting';
    fishingBiteAtRef.current = now + 3000 + Math.random() * 2000;
    fishingAutoReelAtRef.current = 0;
    soundManager.playFishCast();
    onLocalMoveRef.current(
      Math.round(self.renderGx * 100) / 100,
      Math.round(self.renderGy * 100) / 100,
      self.direction,
      'fishing',
      null,
      null,
      cast.bobber
    );
  };

  const executeContextTarget = (target: ContextActionTarget) => {
    const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
    if (target.kind === 'station') {
      onCloseOverlayRef.current();
      navigateAndInteract(target.id);
    } else if (target.kind === 'bed') {
      onCloseOverlayRef.current();
      navigateAndSleep(target.id);
    } else if (target.kind === 'cat') {
      onCloseOverlayRef.current();
      navigateAndPetCat(target.id);
    } else if (target.kind === 'radio') {
      navigateAndOpenRadio();
    } else if (target.kind === 'fridge' && self) {
      const sp = KITCHEN_PROPS.fridge.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.85) {
        onOpenFridgeRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalOpenFridge: true };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'stove' && self) {
      const sp = KITCHEN_PROPS.stove.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.85) {
        onOpenStoveRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalOpenStove: true };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'sink' && self) {
      const sp = KITCHEN_PROPS.sink.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.85) {
        onWashSinkRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalWashSink: true };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'dining_table' && self) {
      if (isNearDiningTable(self.renderGx, self.renderGy)) {
        if (target.action === 'place' && target.recipeId) {
          onPlaceHeldOnTableRef.current(target.recipeId);
        } else {
          onEatDiningTableRef.current(target.slotIndex);
        }
      } else {
        ensureReadyToWalk(self);
        const destY = self.renderGy < 22.8 ? 21.1 : 24.5;
        const destX = Math.max(26.8, Math.min(34.2, self.renderGx));
        const path = findAStarPath(self.renderGx, self.renderGy, destX, destY);
        if (path.length > 0) {
          walkPlanRef.current = {
            waypoints: path,
            arrivalDiningAction: {
              action: target.action,
              slotIndex: target.slotIndex,
              recipeId: target.recipeId,
            },
          };
          clickMarkerRef.current = { gx: destX, gy: destY, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'fishing_board' && self) {
      const sp = FISHING_BOARD_PROP.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.9) {
        onOpenFishingBoardRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = {
            waypoints: path,
            arrivalDirection: sp.direction,
            arrivalOpenFishingBoard: true,
          };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'shower' && self) {
      const sh = SHOWER_BOOTHS.find((s) => s.id === target.id) ?? SHOWER_BOOTHS[0];
      if (Math.hypot(self.renderGx - sh.standSpot.gx, self.renderGy - sh.standSpot.gy) <= 1.55) {
        startShowerNow(self, sh.id);
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sh.standSpot.gx, sh.standSpot.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sh.standSpot.direction, arrivalShowerId: sh.id };
          clickMarkerRef.current = { gx: sh.standSpot.gx, gy: sh.standSpot.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'garden' && self) {
      const plotMeta = GARDEN_PLOTS.find((p) => p.id === target.id);
      if (!plotMeta) return;
      if (Math.hypot(self.renderGx - plotMeta.cx, self.renderGy - plotMeta.cy) <= 1.8) {
        handleGardenPlotNow(plotMeta.id);
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, plotMeta.cx, plotMeta.cy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalGardenPlotId: plotMeta.id };
          clickMarkerRef.current = { gx: plotMeta.cx, gy: plotMeta.cy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'coop_feed' && self) {
      const sp = COOP_PROPS.trough.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.9) {
        onFeedCoopRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalCoopAction: 'feed' };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'coop_nest' && self) {
      const sp = COOP_PROPS.nest.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.95) {
        onCollectEggsRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalDirection: sp.direction, arrivalCoopAction: 'collect' };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'fish_pond' && self) {
      if (fishingPhaseRef.current === 'bite') {
        startOrReelFishingNow(self);
        return;
      }
      const adj = getAdjacentFishPondCast(self.renderGx, self.renderGy);
      if (adj) {
        startOrReelFishingNow(self);
      } else {
        ensureReadyToWalk(self);
        const standSpot = getNearestFishPondStandSpot(self.renderGx, self.renderGy);
        const path = findAStarPath(self.renderGx, self.renderGy, standSpot.gx, standSpot.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalFishPond: true };
          clickMarkerRef.current = { gx: standSpot.gx, gy: standSpot.gy, createdAt: performance.now() };
        }
      }
    } else if (
      (target.kind === 'rooftop_lift' ||
        target.kind === 'apartment_lift' ||
        target.kind === 'whiteboard' ||
        target.kind === 'mading' ||
        target.kind === 'wheel' ||
        target.kind === 'photo_frame' ||
        target.kind === 'cinema' ||
        target.kind === 'telescope' ||
        target.kind === 'bbq' ||
        target.kind === 'street_gate' ||
        target.kind === 'apartment_gate' ||
        target.kind === 'shipping_bin' ||
        target.kind === 'street_shipping_bin' ||
        target.kind === 'cafe_shop' ||
        target.kind === 'minimarket_shop' ||
        target.kind === 'claw_machine' ||
        target.kind === 'street_forest_bus' ||
        target.kind === 'street_beach_bus' ||
        target.kind === 'beach_street_bus' ||
        target.kind === 'forest_street_bus' ||
        target.kind === 'beach_shipping_bin' ||
        target.kind === 'street_night_market' ||
        target.kind === 'night_market_exit' ||
        target.kind === 'nm_snacks' ||
        target.kind === 'nm_ringtoss' ||
        target.kind === 'nm_fireworks' ||
        target.kind === 'forest_cave_crevice' ||
        target.kind === 'cave_exit' ||
        target.kind === 'hide_seek_bell' ||
        target.kind === 'race_board_street' ||
        target.kind === 'race_board_beach' ||
        target.kind === 'word_chain_lounge' ||
        target.kind === 'word_chain_cafe') &&
      self
    ) {
      const triggerArrival = (kind: typeof target.kind) => {
        if (kind === 'rooftop_lift') onTravelZoneRef.current('rooftop');
        else if (kind === 'apartment_lift' || kind === 'apartment_gate') onTravelZoneRef.current('apartment');
        else if (
          kind === 'street_gate' ||
          kind === 'beach_street_bus' ||
          kind === 'forest_street_bus' ||
          kind === 'night_market_exit'
        )
          onTravelZoneRef.current('street');
        else if (kind === 'street_forest_bus' || kind === 'cave_exit')
          onTravelZoneRef.current('forest');
        else if (kind === 'street_beach_bus') onTravelZoneRef.current('beach');
        else if (kind === 'street_night_market') {
          if (nightMarketOpenRef.current) onTravelZoneRef.current('night_market');
          else onNotifyRef.current('🏮 Pasar Malam buka pukul 19:00 – 03:00!');
        } else if (kind === 'forest_cave_crevice') onDiscoverCrystalCaveRef.current('forest');
        else if (kind === 'nm_snacks') onOpenNightMarketSnacksRef.current();
        else if (kind === 'nm_ringtoss') onOpenRingTossRef.current();
        else if (kind === 'nm_fireworks') onOpenFireworksShopRef.current();
        else if (kind === 'whiteboard') onOpenWhiteboardRef.current();
        else if (kind === 'mading') onOpenMadingRef.current();
        else if (kind === 'wheel') onOpenWheelRef.current();
        else if (kind === 'photo_frame') onOpenPhotoFrameRef.current();
        else if (kind === 'cinema') onOpenPomodoroRef.current();
        else if (kind === 'telescope') onOpenTelescopeRef.current();
        else if (kind === 'bbq') onOpenBbqRef.current();
        else if (
          kind === 'shipping_bin' ||
          kind === 'street_shipping_bin' ||
          kind === 'beach_shipping_bin'
        )
          onOpenShippingBinRef.current();
        else if (kind === 'cafe_shop') onOpenDecorShopRef.current();
        else if (kind === 'minimarket_shop') onOpenMinimarketRef.current();
        else if (kind === 'claw_machine') onOpenClawMachineRef.current();
        else if (kind === 'hide_seek_bell') onOpenHideSeekRef.current();
        else if (kind === 'race_board_street') onOpenRaceRef.current('street');
        else if (kind === 'race_board_beach') onOpenRaceRef.current('beach');
        else if (kind === 'word_chain_lounge' || kind === 'word_chain_cafe') onOpenWordChainRef.current();
      };
      const metaMap = {
        rooftop_lift: APARTMENT_PORTALS.rooftopLift,
        apartment_lift: ROOFTOP_PROPS.elevator,
        whiteboard: LOUNGE_SOCIAL_PROPS.whiteboard,
        mading: LOUNGE_SOCIAL_PROPS.mading,
        wheel: LOUNGE_SOCIAL_PROPS.wheel,
        photo_frame: LOUNGE_SOCIAL_PROPS.photoFrame,
        cinema: ROOFTOP_PROPS.cinema,
        telescope: ROOFTOP_PROPS.telescope,
        bbq: ROOFTOP_PROPS.bbq,
        street_gate: APARTMENT_PORTALS.streetGate,
        apartment_gate: STREET_PROPS.apartmentGate,
        shipping_bin: SHIPPING_BIN_PROP,
        street_shipping_bin: STREET_PROPS.shippingBin,
        cafe_shop: STREET_PROPS.cafeShop,
        minimarket_shop: STREET_PROPS.minimarket,
        claw_machine: STREET_PROPS.clawMachine,
        street_forest_bus: STREET_PROPS.forestBusStop,
        street_beach_bus: STREET_PROPS.beachBusStop,
        beach_street_bus: BEACH_PROPS.streetBusStop,
        forest_street_bus: FOREST_PROPS.streetBusStop,
        beach_shipping_bin: BEACH_PROPS.shippingBin,
        street_night_market: STREET_PROPS.nightMarketGate,
        night_market_exit: NIGHT_MARKET_PROPS.exitGate,
        nm_snacks: NIGHT_MARKET_PROPS.snackStall,
        nm_ringtoss: NIGHT_MARKET_PROPS.ringTossStall,
        nm_fireworks: NIGHT_MARKET_PROPS.fireworksStall,
        forest_cave_crevice: FOREST_PROPS.secretCaveCrevice,
        cave_exit: CAVE_PROPS.exitPortal,
        hide_seek_bell: LOUNGE_SOCIAL_PROPS.hideSeekBell,
        race_board_street: STREET_PROPS.raceStartBoard,
        race_board_beach: BEACH_PROPS.raceStartBoard,
        word_chain_lounge: LOUNGE_SOCIAL_PROPS.wordChainTable,
        word_chain_cafe: STREET_PROPS.wordChainTable,
      };
      const meta = metaMap[target.kind];
      const sp = meta.interactSpot;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= meta.interactRadius) {
        triggerArrival(target.kind);
      } else {
        ensureReadyToWalk(self);
        const path =
          selfZoneIdRef.current === 'rooftop'
            ? findRooftopAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy)
            : selfZoneIdRef.current === 'street'
              ? findStreetAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy)
              : selfZoneIdRef.current === 'beach'
                ? findBeachAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy)
                : selfZoneIdRef.current === 'forest'
                  ? findForestAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy)
                  : selfZoneIdRef.current === 'night_market'
                    ? findNightMarketAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy)
                    : selfZoneIdRef.current === 'crystal_cave'
                      ? findCaveAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy)
                      : findAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = {
            waypoints: path,
            arrivalDirection: sp.direction,
            arrivalSocialProp: target.kind,
          };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'nm_carousel' && self) {
      const others: Array<{ gx: number; gy: number; seatId?: string | null }> = [];
      for (const p of renderPlayersRef.current.values()) {
        if (p.id !== self.id && (p.zoneId ?? 'apartment') === 'night_market') {
          others.push({ gx: p.renderGx, gy: p.renderGy, seatId: p.seatId ?? null });
        }
      }
      const c = NIGHT_MARKET_PROPS.carousel;
      const free = findFreeCarouselSeat(self.renderGx, self.renderGy, performance.now() / 1000, others);
      if (free && Math.hypot(self.renderGx - c.cx, self.renderGy - c.cy) <= c.interactRadius) {
        const idx = Number(free.id.replace('carousel_', '')) || 0;
        const pos = getCarouselSeatWorldPos(idx, performance.now() / 1000);
        self.renderGx = pos.gx;
        self.renderGy = pos.gy;
        self.x = pos.gx;
        self.y = pos.gy;
        self.direction = pos.direction;
        self.state = 'mode_relax';
        self.seatId = free.id;
        walkPlanRef.current = null;
        soundManager.playUiPop();
        onLocalMoveRef.current(pos.gx, pos.gy, pos.direction, 'mode_relax', null, free.id, null);
      } else {
        ensureReadyToWalk(self);
        const path = findNightMarketAStarPath(self.renderGx, self.renderGy, c.cx, c.cy + 2.5);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalCarousel: true };
          clickMarkerRef.current = { gx: c.cx, gy: c.cy + 2.5, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'cave_pool_fish' && self) {
      if (fishingPhaseRef.current === 'bite') {
        startOrReelFishingNow(self);
        return;
      }
      const adj = getAdjacentCavePoolCast(self.renderGx, self.renderGy);
      if (adj) {
        startOrReelFishingNow(self);
      } else {
        ensureReadyToWalk(self);
        const standSpot = getNearestCavePoolStandSpot(self.renderGx, self.renderGy);
        const path = findCaveAStarPath(self.renderGx, self.renderGy, standSpot.gx, standSpot.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalCavePoolFish: true };
          clickMarkerRef.current = { gx: standSpot.gx, gy: standSpot.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'beach_pier_fish' && self) {
      if (fishingPhaseRef.current === 'bite') {
        startOrReelFishingNow(self);
        return;
      }
      const adj = getAdjacentBeachPierCast(self.renderGx, self.renderGy);
      if (adj) {
        startOrReelFishingNow(self);
      } else {
        ensureReadyToWalk(self);
        const standX = self.renderGx < 17 ? 16.0 : 18.0;
        const standY = Math.max(16.6, Math.min(20.9, self.renderGy));
        const path = findBeachAStarPath(self.renderGx, self.renderGy, standX, standY);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalBeachPierFish: true };
          clickMarkerRef.current = { gx: standX, gy: standY, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'beach_boat' && self) {
      const bPos = boatRenderPosRef.current;
      if (Math.hypot(self.renderGx - bPos.gx, self.renderGy - bPos.gy) <= 3.6) {
        onBoardBeachBoatRef.current();
      } else {
        ensureReadyToWalk(self);
        const destX = Math.max(16.0, Math.min(18.0, bPos.gx));
        const destY = Math.max(17.5, Math.min(20.9, bPos.gy));
        const path = findBeachAStarPath(self.renderGx, self.renderGy, destX, destY);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalBeachBoat: true };
          clickMarkerRef.current = { gx: destX, gy: destY, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'forest_tent') {
      onCloseOverlayRef.current();
      navigateAndSleepTent(target.id);
    } else if (target.kind === 'forest_forage' && self) {
      const sp = natureRef.current?.forageSpots.find((f) => f.id === target.id && !f.picked);
      if (!sp) return;
      if (Math.hypot(self.renderGx - sp.gx, self.renderGy - sp.gy) <= 1.8) {
        onForageSpotRef.current(sp.id);
      } else {
        ensureReadyToWalk(self);
        const path = findForestAStarPath(self.renderGx, self.renderGy, sp.gx, sp.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalForestForageId: sp.id };
          clickMarkerRef.current = { gx: sp.gx, gy: sp.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'forest_firefly' && self) {
      const critters = getForestCritterPositions(performance.now() / 1000);
      const hit = critters.find((c) => c.id === target.id) ?? critters[0];
      if (!hit || Math.hypot(self.renderGx - hit.gx, self.renderGy - hit.gy) <= 2.4) {
        onCatchFireflyRef.current();
      } else {
        ensureReadyToWalk(self);
        const path = findForestAStarPath(self.renderGx, self.renderGy, hit.gx, hit.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalForestFirefly: true };
          clickMarkerRef.current = { gx: hit.gx, gy: hit.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'room_decor') {
      onOpenRoomDecorRef.current();
    } else if (target.kind === 'room_aquarium' && self) {
      const aqAnchor = ROOM_DECOR_ANCHORS[target.id]?.aquarium;
      if (!aqAnchor || Math.hypot(self.renderGx - aqAnchor.gx, self.renderGy - aqAnchor.gy) <= 2.2) {
        onOpenAquariumRef.current(target.id);
      } else {
        ensureReadyToWalk(self);
        const path = findAStarPath(self.renderGx, self.renderGy, aqAnchor.gx, aqAnchor.gy);
        if (path.length > 0) {
          walkPlanRef.current = { waypoints: path, arrivalAquariumSlot: target.id };
          clickMarkerRef.current = { gx: aqAnchor.gx, gy: aqAnchor.gy, createdAt: performance.now() };
        }
      }
    } else if (target.kind === 'hide_seek_catch') {
      soundManager.playHideSeekCatch();
      onCatchHideSeekRef.current(target.id);
    } else if (target.kind === 'player') {
      soundManager.playUiPop();
      const pos = getPlayerScreenAnchor(target.id);
      setSocialMenuAnchor({ playerId: target.id, x: pos.x, y: pos.y });
      onOpenOverlayRef.current('playerMenu');
    }
  };

  // Perintah dari HudOverlay (Jump, Trigger Action, Cancel Walk, Navigate Zone, Quick Mode)
  useEffect(() => {
    if (jumpCommandNonce > 0) triggerLocalJump();
  }, [jumpCommandNonce]);

  useEffect(() => {
    if (triggerActionNonce > 0) {
      const target = hoveredTargetRef.current ?? nearbyTargetRef.current;
      if (target) executeContextTarget(target);
    }
  }, [triggerActionNonce]);

  useEffect(() => {
    if (cancelWalkNonce > 0) {
      walkPlanRef.current = null;
    }
  }, [cancelWalkNonce]);

  useEffect(() => {
    if (!navigateZoneCommand || !selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);

    const target = MAP_ZONES[navigateZoneCommand.zoneId].teleportTarget;
    const path = findAStarPath(self.renderGx, self.renderGy, target.gx, target.gy);
    if (path.length === 0) return;

    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: target.gx,
      gy: target.gy,
      createdAt: performance.now(),
    };
  }, [navigateZoneCommand]);

  useEffect(() => {
    if (!navigateRooftopCommand || !selfIdRef.current) return;
    if (selfZoneIdRef.current !== 'rooftop') return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);
    const path = findRooftopAStarPath(
      self.renderGx,
      self.renderGy,
      navigateRooftopCommand.gx,
      navigateRooftopCommand.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: navigateRooftopCommand.gx,
      gy: navigateRooftopCommand.gy,
      createdAt: performance.now(),
    };
  }, [navigateRooftopCommand]);

  useEffect(() => {
    if (!navigateStreetCommand || !selfIdRef.current) return;
    if (selfZoneIdRef.current !== 'street') return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);
    const path = findStreetAStarPath(
      self.renderGx,
      self.renderGy,
      navigateStreetCommand.gx,
      navigateStreetCommand.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: navigateStreetCommand.gx,
      gy: navigateStreetCommand.gy,
      createdAt: performance.now(),
    };
  }, [navigateStreetCommand]);

  useEffect(() => {
    if (!navigateBeachCommand || !selfIdRef.current) return;
    if (selfZoneIdRef.current !== 'beach') return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);
    const path = findBeachAStarPath(
      self.renderGx,
      self.renderGy,
      navigateBeachCommand.gx,
      navigateBeachCommand.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: navigateBeachCommand.gx,
      gy: navigateBeachCommand.gy,
      createdAt: performance.now(),
    };
  }, [navigateBeachCommand]);

  useEffect(() => {
    if (!navigateForestCommand || !selfIdRef.current) return;
    if (selfZoneIdRef.current !== 'forest') return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);
    const path = findForestAStarPath(
      self.renderGx,
      self.renderGy,
      navigateForestCommand.gx,
      navigateForestCommand.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: navigateForestCommand.gx,
      gy: navigateForestCommand.gy,
      createdAt: performance.now(),
    };
  }, [navigateForestCommand]);

  useEffect(() => {
    if (!navigateNightMarketCommand || !selfIdRef.current) return;
    if (selfZoneIdRef.current !== 'night_market') return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);
    const path = findNightMarketAStarPath(
      self.renderGx,
      self.renderGy,
      navigateNightMarketCommand.gx,
      navigateNightMarketCommand.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: navigateNightMarketCommand.gx,
      gy: navigateNightMarketCommand.gy,
      createdAt: performance.now(),
    };
  }, [navigateNightMarketCommand]);

  useEffect(() => {
    if (!navigateCaveCommand || !selfIdRef.current) return;
    if (selfZoneIdRef.current !== 'crystal_cave') return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);
    const path = findCaveAStarPath(
      self.renderGx,
      self.renderGy,
      navigateCaveCommand.gx,
      navigateCaveCommand.gy
    );
    if (path.length === 0) return;
    walkPlanRef.current = { waypoints: path };
    clickMarkerRef.current = {
      gx: navigateCaveCommand.gx,
      gy: navigateCaveCommand.gy,
      createdAt: performance.now(),
    };
  }, [navigateCaveCommand]);

  useEffect(() => {
    if (!quickModeCommand || !selfIdRef.current) return;
    const self = renderPlayersRef.current.get(selfIdRef.current);
    if (!self) return;
    ensureReadyToWalk(self);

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
    const matchedSpot = CLICKABLE_SPOTS.find(
      (s) => Math.hypot(s.seat.gx - seat.gx, s.seat.gy - seat.gy) < 0.25
    );
    const path = findAStarPath(self.renderGx, self.renderGy, seat.gx, seat.gy);
    if (path.length === 0) return;

    walkPlanRef.current = {
      waypoints: path,
      arrivalMode: quickModeCommand.mode,
      arrivalDirection: seat.direction,
      arrivalSeatId: matchedSpot?.id,
    };
    clickMarkerRef.current = {
      gx: seat.gx,
      gy: seat.gy,
      createdAt: performance.now(),
    };
  }, [quickModeCommand]);

  // Keyboard WASD / Arrow + Spacebar (Lompat / Bangun) + [E] interaksi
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

      if (key === 'v' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onToggleScooterHotkeyRef.current();
        return;
      }

      // Tombol angka 1-8 memainkan nada Band saat duduk di alat musik Panggung Band!
      if (key >= '1' && key <= '8' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
        const bandInst = getBandInstrumentFromSeatId(self?.seatId);
        if (bandInst) {
          e.preventDefault();
          onPlayBandNoteRef.current(bandInst, Number(key) - 1);
          return;
        }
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
        const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
        if (self?.state === 'sleep') {
          wakeFromBed(self);
        }
        keysRef.current.add(key);
        if (!self?.seatId) {
          walkPlanRef.current = null;
        }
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
    if (!skyEffectsRef.current) {
      skyEffectsRef.current = new SkyEffectSystem();
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const map = renderPlayersRef.current;
      const particles = particlesRef.current!;
      const skyEffects = skyEffectsRef.current!;
      const currentSelfId = selfIdRef.current;
      const atm = atmosphereRef.current;
      const isRooftop = selfZoneIdRef.current === 'rooftop';
      const isStreet = selfZoneIdRef.current === 'street';
      const isBeach = selfZoneIdRef.current === 'beach';
      const isForest = selfZoneIdRef.current === 'forest';
      const isNightMarket = selfZoneIdRef.current === 'night_market';
      const isCrystalCave = selfZoneIdRef.current === 'crystal_cave';
      const isApartment =
        !isRooftop && !isStreet && !isBeach && !isForest && !isNightMarket && !isCrystalCave;
      const activeZonePlayers: RenderablePlayer[] = [];
      for (const p of map.values()) {
        if ((p.zoneId ?? 'apartment') === selfZoneIdRef.current) {
          activeZonePlayers.push(p);
        }
      }

      // Sinkronkan posisi rakit pantai secara halus jika bukan kita yang sedang menyetirnya
      const srvBoat = natureRef.current?.boat ?? {
        gx: 20.6,
        gy: 20.6,
        direction: 'down_right' as Direction,
        seats: [null, null, null, null] as Array<string | null>,
      };
      const isDrivingBoat = Boolean(
        isBeach && currentSelfId && map.get(currentSelfId)?.seatId === 'beach_boat_0'
      );
      if (!isDrivingBoat) {
        const bAlpha = 1 - Math.exp(-10 * dt);
        boatRenderPosRef.current.gx += (srvBoat.gx - boatRenderPosRef.current.gx) * bAlpha;
        boatRenderPosRef.current.gy += (srvBoat.gy - boatRenderPosRef.current.gy) * bAlpha;
      }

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

          let analogScale = 1;
          if (sxInput === 0 && syInput === 0) {
            const joy = joystickVectorRef.current;
            const joyMag = Math.hypot(joy.sx, joy.sy);
            if (joyMag > 0.01) {
              sxInput = joy.sx;
              syInput = joy.sy;
              analogScale = Math.min(1, joyMag);
              if (!selfPlayer.seatId) walkPlanRef.current = null;
              if (selfPlayer.state === 'sleep') wakeFromBed(selfPlayer);
            }
          }

          const hsNow = minigamesRef.current?.hideSeek;
          const raceNow = localRaceHudRef.current;
          const nowEpoch = Date.now();
          const isInActiveRaceHere = Boolean(raceNow && raceNow.trackId === selfZoneIdRef.current);
          const isMovementLocked = Boolean(
            (hsNow?.active && hsNow.phase === 'hiding' && hsNow.seekerId === currentSelfId) ||
              (isInActiveRaceHere && raceNow && nowEpoch < raceNow.countdownEndsAt)
          );
          if (isMovementLocked) {
            sxInput = 0;
            syInput = 0;
            walkPlanRef.current = null;
          }

          const prevGx = selfPlayer.renderGx;
          const prevGy = selfPlayer.renderGy;
          const prevState = selfPlayer.state;
          const prevDir = selfPlayer.direction;
          const prevSeatId = selfPlayer.seatId ?? null;
          const prevScooter = Boolean(selfPlayer.onScooter);

          const currentlySwimming =
            selfPlayer.state !== 'sleep' &&
            ((isApartment && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
              (isBeach &&
                !selfPlayer.seatId?.startsWith('beach_boat_') &&
                isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy)));

          // Auto-turun skuter saat masuk indoor, berenang, dermaga, Onsen, tidur, duduk, atau Rooftop
          // (Kecuali sedang dalam Balap Skuter: auto-pinjam skuter walau masih Lv. 1!)
          const currentAptZone = isApartment
            ? getZoneAtGrid(selfPlayer.renderGx, selfPlayer.renderGy)
            : null;
          const isOutdoorForScooter =
            isStreet ||
            isNightMarket ||
            (isApartment && !currentAptZone?.isIndoor && !currentlySwimming) ||
            (isBeach &&
              !currentlySwimming &&
              !isOnBeachPier(selfPlayer.renderGx, selfPlayer.renderGy)) ||
            (isForest && !isInForestOnsen(selfPlayer.renderGx, selfPlayer.renderGy));
          if (isInActiveRaceHere) {
            selfPlayer.onScooter = true;
          } else if (
            onScooterRef.current &&
            (!isOutdoorForScooter ||
              selfPlayer.state === 'sleep' ||
              Boolean(selfPlayer.seatId) ||
              (selfPlayer.level ?? 1) < 2)
          ) {
            onScooterRef.current = false;
            selfPlayer.onScooter = false;
            onAutoDismountScooterRef.current();
          } else {
            selfPlayer.onScooter =
              onScooterRef.current && isOutdoorForScooter && (selfPlayer.level ?? 1) >= 2;
          }
          selfPlayer.sparkleTrail = (selfPlayer.level ?? 1) >= 8 && sparkleTrailRef.current;

          const effectiveSpeed = currentlySwimming
            ? SCREEN_MOVE_SPEED * SWIM_SPEED_MULTIPLIER
            : selfPlayer.onScooter
              ? SCREEN_MOVE_SPEED * 1.45
              : SCREEN_MOVE_SPEED;

          const otherSeatPositions: Array<{ gx: number; gy: number; seatId?: string | null }> = [];
          for (const p of activeZonePlayers) {
            if (p.id !== currentSelfId) {
              otherSeatPositions.push({ gx: p.renderGx, gy: p.renderGy, seatId: p.seatId ?? null });
            }
          }

          const checkBlocked = (gx: number, gy: number) =>
            isRooftop
              ? isRooftopBlockedGrid(gx, gy)
              : isStreet
                ? isStreetBlockedGrid(gx, gy)
                : isBeach
                  ? isBeachBlockedGrid(gx, gy)
                  : isForest
                    ? isForestBlockedGrid(gx, gy)
                    : isNightMarket
                      ? isNightMarketBlockedGrid(gx, gy)
                      : isCrystalCave
                        ? isCaveBlockedGrid(gx, gy)
                        : isBlockedGrid(gx, gy);

          if (selfPlayer.seatId?.startsWith('beach_boat_') && isBeach) {
            const seatIdx = Math.max(
              0,
              Math.min(3, Number(selfPlayer.seatId.replace('beach_boat_', '')) || 0)
            );
            // Penumpang Kursi 0 menyetir rakit pelan di dalam area pelampung batas laut!
            if (seatIdx === 0 && (sxInput !== 0 || syInput !== 0)) {
              const len = Math.hypot(sxInput, syInput);
              const bSpeed = SCREEN_MOVE_SPEED * 0.56 * analogScale * dt;
              const vx = (sxInput / len) * bSpeed;
              const vy = (syInput / len) * bSpeed;
              const halfW = TILE_W / 2;
              const halfH = TILE_H / 2;
              const dgx = (vx / halfW + vy / halfH) / 2;
              const dgy = (vy / halfH - vx / halfW) / 2;
              let bMoved = false;
              if (isBoatPositionValid(boatRenderPosRef.current.gx + dgx, boatRenderPosRef.current.gy)) {
                boatRenderPosRef.current.gx += dgx;
                bMoved = true;
              }
              if (isBoatPositionValid(boatRenderPosRef.current.gx, boatRenderPosRef.current.gy + dgy)) {
                boatRenderPosRef.current.gy += dgy;
                bMoved = true;
              }
              const nextDir = screenDeltaToIsoDir(sxInput, syInput, selfPlayer.direction);
              selfPlayer.direction = nextDir;
              if (bMoved && now - lastBoatSyncRef.current >= 75) {
                lastBoatSyncRef.current = now;
                onMoveBeachBoatRef.current(
                  Math.round(boatRenderPosRef.current.gx * 100) / 100,
                  Math.round(boatRenderPosRef.current.gy * 100) / 100,
                  nextDir
                );
              }
              boatPaddleCooldownRef.current -= dt;
              if (bMoved && boatPaddleCooldownRef.current <= 0) {
                boatPaddleCooldownRef.current = 0.95;
                soundManager.playBoatPaddle();
              }
            }
            const off = BEACH_PROPS.boatSeatOffsets[seatIdx] ?? BEACH_PROPS.boatSeatOffsets[0];
            selfPlayer.renderGx = boatRenderPosRef.current.gx + off.dx;
            selfPlayer.renderGy = boatRenderPosRef.current.gy + off.dy;
            selfPlayer.x = selfPlayer.renderGx;
            selfPlayer.y = selfPlayer.renderGy;
            selfPlayer.state = 'mode_relax';

            // Akses Rahasia 1 Gua Kristal: mendayung rakit ke gerbang batu timur-laut!
            if (
              now > portalCooldownUntilRef.current &&
              isBoatAtSecretCave(boatRenderPosRef.current.gx, boatRenderPosRef.current.gy)
            ) {
              portalCooldownUntilRef.current = now + 3500;
              onDiscoverCrystalCaveRef.current('beach');
            }
          } else if (selfPlayer.seatId?.startsWith('carousel_') && isNightMarket) {
            // Komidi Putar Mini: karakter ikut berputar pelan melingkar bersama wahana!
            const slotIdx = Math.max(
              0,
              Math.min(5, Number(selfPlayer.seatId.replace('carousel_', '')) || 0)
            );
            const cpos = getCarouselSeatWorldPos(slotIdx, now / 1000);
            selfPlayer.renderGx = cpos.gx;
            selfPlayer.renderGy = cpos.gy;
            selfPlayer.x = cpos.gx;
            selfPlayer.y = cpos.gy;
            selfPlayer.direction = cpos.direction;
            selfPlayer.state = 'mode_relax';
          } else if (selfPlayer.seatId?.startsWith('forest_tent_') && selfPlayer.state === 'sleep') {
            const tent = FOREST_TENT_BY_ID[selfPlayer.seatId];
            if (tent) {
              selfPlayer.renderGx = tent.sleepSpot.gx;
              selfPlayer.renderGy = tent.sleepSpot.gy;
              selfPlayer.x = tent.sleepSpot.gx;
              selfPlayer.y = tent.sleepSpot.gy;
            }
          } else if (selfPlayer.seatId) {
            const spot = isRooftop
              ? ROOFTOP_SEAT_BY_ID[selfPlayer.seatId]
              : isStreet
                ? STREET_SEAT_BY_ID[selfPlayer.seatId]
                : isBeach
                  ? BEACH_SEAT_BY_ID[selfPlayer.seatId]
                  : isForest
                    ? FOREST_SEAT_BY_ID[selfPlayer.seatId]
                    : isNightMarket
                      ? NIGHT_MARKET_SEAT_BY_ID[selfPlayer.seatId]
                      : isCrystalCave
                        ? CAVE_SEAT_BY_ID[selfPlayer.seatId]
                        : SEAT_BY_ID[selfPlayer.seatId];
            if (spot) {
              selfPlayer.renderGx = spot.seat.gx;
              selfPlayer.renderGy = spot.seat.gy;
              selfPlayer.x = spot.seat.gx;
              selfPlayer.y = spot.seat.gy;
              selfPlayer.direction = spot.seat.direction;
            }
          } else if (sxInput !== 0 || syInput !== 0) {
            const len = Math.hypot(sxInput, syInput);
            const vx = (sxInput / len) * effectiveSpeed * analogScale * dt;
            const vy = (syInput / len) * effectiveSpeed * analogScale * dt;

            const halfW = TILE_W / 2;
            const halfH = TILE_H / 2;
            const dgx = (vx / halfW + vy / halfH) / 2;
            const dgy = (vy / halfH - vx / halfW) / 2;

            if (!checkBlocked(selfPlayer.renderGx + dgx, selfPlayer.renderGy)) {
              selfPlayer.renderGx += dgx;
            }
            if (!checkBlocked(selfPlayer.renderGx, selfPlayer.renderGy + dgy)) {
              selfPlayer.renderGy += dgy;
            }

            selfPlayer.direction = screenDeltaToIsoDir(sxInput, syInput, selfPlayer.direction);
            const inWaterNow =
              (isApartment && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
              (isBeach && isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy));
            selfPlayer.state = inWaterNow ? 'swim' : 'walk';
            selfPlayer.sleepBedId = null;
            selfPlayer.fishingBobber = null;
            showerEndTimeRef.current = 0;
            fishingPhaseRef.current = 'idle';
            selfPlayer.x = selfPlayer.renderGx;
            selfPlayer.y = selfPlayer.renderGy;

            if (now > sitExitCooldownUntilRef.current && selfPlayer.z <= 0.3 && !selfPlayer.onScooter) {
              const autoSpot = isRooftop
                ? findRooftopAutoSitSpot(selfPlayer.renderGx, selfPlayer.renderGy, otherSeatPositions)
                : isStreet
                  ? findStreetAutoSitSpot(selfPlayer.renderGx, selfPlayer.renderGy, otherSeatPositions)
                  : isBeach
                    ? findBeachAutoSitSpot(selfPlayer.renderGx, selfPlayer.renderGy, otherSeatPositions)
                    : isForest
                      ? findForestAutoSitSpot(selfPlayer.renderGx, selfPlayer.renderGy, otherSeatPositions)
                      : isNightMarket
                        ? findNightMarketAutoSitSpot(
                            selfPlayer.renderGx,
                            selfPlayer.renderGy,
                            otherSeatPositions,
                            now / 1000
                          )
                        : isCrystalCave
                          ? findCaveAutoSitSpot(
                              selfPlayer.renderGx,
                              selfPlayer.renderGy,
                              otherSeatPositions
                            )
                          : findAutoSitSpot(
                              selfPlayer.renderGx,
                              selfPlayer.renderGy,
                              otherSeatPositions
                            );
              if (autoSpot) {
                selfPlayer.renderGx = autoSpot.seat.gx;
                selfPlayer.renderGy = autoSpot.seat.gy;
                selfPlayer.x = autoSpot.seat.gx;
                selfPlayer.y = autoSpot.seat.gy;
                selfPlayer.direction = autoSpot.seat.direction;
                selfPlayer.state = autoSpot.mode;
                selfPlayer.seatId = autoSpot.id;
                walkPlanRef.current = null;
                soundManager.playUiPop();
              }
            }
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

                if (plan.arrivalSocialProp) {
                  selfPlayer.state = 'idle';
                  const spKind = plan.arrivalSocialProp;
                  if (spKind === 'rooftop_lift') onTravelZoneRef.current('rooftop');
                  else if (spKind === 'apartment_lift' || spKind === 'apartment_gate')
                    onTravelZoneRef.current('apartment');
                  else if (
                    spKind === 'street_gate' ||
                    spKind === 'beach_street_bus' ||
                    spKind === 'forest_street_bus' ||
                    spKind === 'night_market_exit'
                  )
                    onTravelZoneRef.current('street');
                  else if (spKind === 'street_forest_bus' || spKind === 'cave_exit')
                    onTravelZoneRef.current('forest');
                  else if (spKind === 'street_beach_bus') onTravelZoneRef.current('beach');
                  else if (spKind === 'street_night_market') {
                    if (nightMarketOpenRef.current) onTravelZoneRef.current('night_market');
                    else onNotifyRef.current('🏮 Pasar Malam buka pukul 19:00 – 03:00!');
                  } else if (spKind === 'forest_cave_crevice')
                    onDiscoverCrystalCaveRef.current('forest');
                  else if (spKind === 'nm_snacks') onOpenNightMarketSnacksRef.current();
                  else if (spKind === 'nm_ringtoss') onOpenRingTossRef.current();
                  else if (spKind === 'nm_fireworks') onOpenFireworksShopRef.current();
                  else if (spKind === 'whiteboard') onOpenWhiteboardRef.current();
                  else if (spKind === 'mading') onOpenMadingRef.current();
                  else if (spKind === 'wheel') onOpenWheelRef.current();
                  else if (spKind === 'photo_frame') onOpenPhotoFrameRef.current();
                  else if (spKind === 'cinema') onOpenPomodoroRef.current();
                  else if (spKind === 'telescope') onOpenTelescopeRef.current();
                  else if (spKind === 'bbq') onOpenBbqRef.current();
                  else if (
                    spKind === 'shipping_bin' ||
                    spKind === 'street_shipping_bin' ||
                    spKind === 'beach_shipping_bin'
                  )
                    onOpenShippingBinRef.current();
                  else if (spKind === 'cafe_shop') onOpenDecorShopRef.current();
                  else if (spKind === 'minimarket_shop') onOpenMinimarketRef.current();
                  else if (spKind === 'claw_machine') onOpenClawMachineRef.current();
                  else if (spKind === 'hide_seek_bell') onOpenHideSeekRef.current();
                  else if (spKind === 'race_board_street') onOpenRaceRef.current('street');
                  else if (spKind === 'race_board_beach') onOpenRaceRef.current('beach');
                  else if (spKind === 'word_chain_lounge' || spKind === 'word_chain_cafe') onOpenWordChainRef.current();
                } else if (plan.arrivalBeachPierFish || plan.arrivalCavePoolFish) {
                  startOrReelFishingNow(selfPlayer);
                } else if (plan.arrivalCarousel) {
                  const free = findFreeCarouselSeat(
                    selfPlayer.renderGx,
                    selfPlayer.renderGy,
                    now / 1000,
                    otherSeatPositions
                  );
                  if (free) {
                    const idx = Number(free.id.replace('carousel_', '')) || 0;
                    const cpos = getCarouselSeatWorldPos(idx, now / 1000);
                    selfPlayer.renderGx = cpos.gx;
                    selfPlayer.renderGy = cpos.gy;
                    selfPlayer.direction = cpos.direction;
                    selfPlayer.state = 'mode_relax';
                    selfPlayer.seatId = free.id;
                    soundManager.playUiPop();
                  } else {
                    selfPlayer.state = 'idle';
                  }
                } else if (plan.arrivalBeachBoat) {
                  selfPlayer.state = 'idle';
                  onBoardBeachBoatRef.current();
                } else if (plan.arrivalForestTent) {
                  const tent = FOREST_TENT_BY_ID[plan.arrivalForestTent];
                  if (tent) {
                    selfPlayer.renderGx = tent.sleepSpot.gx;
                    selfPlayer.renderGy = tent.sleepSpot.gy;
                    selfPlayer.direction = tent.sleepSpot.direction;
                    selfPlayer.state = 'sleep';
                    selfPlayer.sleepBedId = null;
                    selfPlayer.seatId = tent.id;
                    selfPlayer.z = 0;
                    selfPlayer.vz = 0;
                    soundManager.playBedSleep();
                  }
                } else if (plan.arrivalForestForageId) {
                  selfPlayer.state = 'idle';
                  onForageSpotRef.current(plan.arrivalForestForageId);
                } else if (plan.arrivalForestFirefly) {
                  selfPlayer.state = 'idle';
                  onCatchFireflyRef.current();
                } else if (plan.arrivalAquariumSlot) {
                  selfPlayer.state = 'idle';
                  onOpenAquariumRef.current(plan.arrivalAquariumSlot);
                } else if (plan.arrivalSleepBed) {
                  const bed = BED_SPOTS[plan.arrivalSleepBed];
                  selfPlayer.renderGx = bed.sleepSpot.gx;
                  selfPlayer.renderGy = bed.sleepSpot.gy;
                  selfPlayer.direction = bed.sleepSpot.direction;
                  selfPlayer.state = 'sleep';
                  selfPlayer.sleepBedId = bed.id;
                  selfPlayer.seatId = null;
                  selfPlayer.z = 0;
                  selfPlayer.vz = 0;
                  soundManager.playBedSleep();
                } else if (plan.arrivalOpenRadio) {
                  selfPlayer.state = 'idle';
                  soundManager.playUiPop();
                  onOpenOverlayRef.current('radio');
                } else if (plan.arrivalOpenFridge) {
                  selfPlayer.state = 'idle';
                  onOpenFridgeRef.current();
                } else if (plan.arrivalOpenStove) {
                  selfPlayer.state = 'idle';
                  onOpenStoveRef.current();
                } else if (plan.arrivalWashSink) {
                  selfPlayer.state = 'idle';
                  onWashSinkRef.current();
                } else if (plan.arrivalDiningAction) {
                  selfPlayer.state = 'idle';
                  if (
                    plan.arrivalDiningAction.action === 'place' &&
                    plan.arrivalDiningAction.recipeId
                  ) {
                    onPlaceHeldOnTableRef.current(plan.arrivalDiningAction.recipeId);
                  } else {
                    onEatDiningTableRef.current(plan.arrivalDiningAction.slotIndex);
                  }
                } else if (plan.arrivalOpenFishingBoard) {
                  selfPlayer.state = 'idle';
                  onOpenFishingBoardRef.current();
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
                  selfPlayer.seatId = null;
                  onTriggerInteractRef.current(
                    sid,
                    selfPlayer.renderGx,
                    selfPlayer.renderGy,
                    selfPlayer.direction
                  );
                } else if (plan.arrivalSeatId) {
                  const spot = isRooftop
                    ? ROOFTOP_SEAT_BY_ID[plan.arrivalSeatId]
                    : isStreet
                      ? STREET_SEAT_BY_ID[plan.arrivalSeatId]
                      : isBeach
                        ? BEACH_SEAT_BY_ID[plan.arrivalSeatId]
                        : isForest
                          ? FOREST_SEAT_BY_ID[plan.arrivalSeatId]
                          : isNightMarket
                            ? NIGHT_MARKET_SEAT_BY_ID[plan.arrivalSeatId]
                            : isCrystalCave
                              ? CAVE_SEAT_BY_ID[plan.arrivalSeatId]
                              : SEAT_BY_ID[plan.arrivalSeatId];
                  const occupied =
                    spot &&
                    otherSeatPositions.some(
                      (o) =>
                        o.seatId === spot.id ||
                        Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.52
                    );
                  if (spot && !occupied) {
                    selfPlayer.renderGx = spot.seat.gx;
                    selfPlayer.renderGy = spot.seat.gy;
                    selfPlayer.direction = spot.seat.direction;
                    selfPlayer.state = spot.mode;
                    selfPlayer.seatId = spot.id;
                    soundManager.playUiPop();
                  } else {
                    selfPlayer.state = 'idle';
                  }
                } else if (
                  (isApartment && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
                  (isBeach && isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy))
                ) {
                  selfPlayer.state = 'swim';
                } else {
                  const autoEnd =
                    now > sitExitCooldownUntilRef.current && !selfPlayer.onScooter
                      ? isRooftop
                        ? findRooftopAutoSitSpot(
                            selfPlayer.renderGx,
                            selfPlayer.renderGy,
                            otherSeatPositions
                          )
                        : isStreet
                          ? findStreetAutoSitSpot(
                              selfPlayer.renderGx,
                              selfPlayer.renderGy,
                              otherSeatPositions
                            )
                          : isBeach
                            ? findBeachAutoSitSpot(
                                selfPlayer.renderGx,
                                selfPlayer.renderGy,
                                otherSeatPositions
                              )
                            : isForest
                              ? findForestAutoSitSpot(
                                  selfPlayer.renderGx,
                                  selfPlayer.renderGy,
                                  otherSeatPositions
                                )
                              : isNightMarket
                                ? findNightMarketAutoSitSpot(
                                    selfPlayer.renderGx,
                                    selfPlayer.renderGy,
                                    otherSeatPositions,
                                    now / 1000
                                  )
                                : isCrystalCave
                                  ? findCaveAutoSitSpot(
                                      selfPlayer.renderGx,
                                      selfPlayer.renderGy,
                                      otherSeatPositions
                                    )
                                  : findAutoSitSpot(
                                      selfPlayer.renderGx,
                                      selfPlayer.renderGy,
                                      otherSeatPositions
                                    )
                      : null;
                  if (autoEnd) {
                    selfPlayer.renderGx = autoEnd.seat.gx;
                    selfPlayer.renderGy = autoEnd.seat.gy;
                    selfPlayer.direction = autoEnd.seat.direction;
                    selfPlayer.state = autoEnd.mode;
                    selfPlayer.seatId = autoEnd.id;
                  } else {
                    selfPlayer.state = plan.arrivalMode ?? 'idle';
                  }
                }
                walkPlanRef.current = null;
              }
            } else {
              const frac = Math.min(1, (effectiveSpeed * dt) / screenDist);
              const stepGx = toGx * frac;
              const stepGy = toGy * frac;

              let moved = false;
              if (!checkBlocked(selfPlayer.renderGx + stepGx, selfPlayer.renderGy)) {
                selfPlayer.renderGx += stepGx;
                moved = true;
              }
              if (!checkBlocked(selfPlayer.renderGx, selfPlayer.renderGy + stepGy)) {
                selfPlayer.renderGy += stepGy;
                moved = true;
              }

              const inWaterStep =
                (isApartment && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
                (isBeach && isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy));
              if (!moved) {
                selfPlayer.state = inWaterStep ? 'swim' : 'idle';
                walkPlanRef.current = null;
              } else {
                selfPlayer.direction = screenDeltaToIsoDir(
                  toIso.x - fromIso.x,
                  toIso.y - fromIso.y,
                  selfPlayer.direction
                );
                selfPlayer.state = inWaterStep ? 'swim' : 'walk';
              }
            }
            selfPlayer.x = selfPlayer.renderGx;
            selfPlayer.y = selfPlayer.renderGy;
          } else if (selfPlayer.state !== 'sleep') {
            if (
              (isApartment && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
              (isBeach && isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy))
            ) {
              selfPlayer.state = 'swim';
            } else if (selfPlayer.state === 'walk' || selfPlayer.state === 'swim') {
              selfPlayer.state = 'idle';
            }
          }

          // Auto-portal berjalan masuk: Lift Rooftop, Gerbang Jalan, & Halte Bus Hutan/Pantai!
          if (now > portalCooldownUntilRef.current && selfPlayer.state === 'walk') {
            if (isApartment && isInApartmentRooftopPortalPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('rooftop');
            } else if (isApartment && isInApartmentStreetGatePad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('street');
            } else if (isRooftop && isInRooftopPortalPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('apartment');
            } else if (isStreet && isInStreetGatePortalPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('apartment');
            } else if (isStreet && isInStreetForestBusPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('forest');
            } else if (isStreet && isInStreetBeachBusPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('beach');
            } else if (isBeach && isInBeachBusPortalPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('street');
            } else if (isForest && isInForestBusPortalPad(selfPlayer.renderGx, selfPlayer.renderGy)) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('street');
            } else if (
              isStreet &&
              isInStreetNightMarketPad(selfPlayer.renderGx, selfPlayer.renderGy)
            ) {
              if (nightMarketOpenRef.current) {
                portalCooldownUntilRef.current = now + 2200;
                walkPlanRef.current = null;
                onTravelZoneRef.current('night_market');
              } else {
                portalCooldownUntilRef.current = now + 2600;
                onNotifyRef.current('🏮 Pasar Malam buka pukul 19:00 – 03:00!');
              }
            } else if (
              isNightMarket &&
              isInNightMarketExitPad(selfPlayer.renderGx, selfPlayer.renderGy)
            ) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('street');
            } else if (
              isForest &&
              isInForestCaveCrevice(selfPlayer.renderGx, selfPlayer.renderGy)
            ) {
              portalCooldownUntilRef.current = now + 3000;
              walkPlanRef.current = null;
              onDiscoverCrystalCaveRef.current('forest');
            } else if (
              isCrystalCave &&
              isInCaveExitPortalPad(selfPlayer.renderGx, selfPlayer.renderGy)
            ) {
              portalCooldownUntilRef.current = now + 2200;
              walkPlanRef.current = null;
              onTravelZoneRef.current('forest');
            }
          }

          // Pemandian Air Panas (Onsen Hutan): berendam 3 detik memulihkan Bersih -> 100%!
          if (isForest && isInForestOnsen(selfPlayer.renderGx, selfPlayer.renderGy)) {
            const onIso = gridToIso(selfPlayer.renderGx, selfPlayer.renderGy, 2);
            particles.emitShowerFoam(selfPlayer.id, onIso.x, onIso.y, dt);
            if (!onsenDoneRef.current) {
              onsenSoakSecRef.current += dt;
              if (onsenSoakSecRef.current >= 3.0) {
                onsenDoneRef.current = true;
                particles.emitCleanSparkles(onIso.x, onIso.y);
                onOnsenCompleteRef.current();
              }
            }
          } else {
            onsenSoakSecRef.current = 0;
            onsenDoneRef.current = false;
          }

          if (
            (selfPlayer.state === 'walk' || selfPlayer.state === 'swim') &&
            selfPlayer.z <= 0.3
          ) {
            footstepTimerRef.current -= dt;
            if (footstepTimerRef.current <= 0) {
              if (selfPlayer.onScooter) {
                soundManager.playScooterRoll();
                footstepTimerRef.current = 0.24;
              } else {
                const surf =
                  isRooftop || isStreet || isNightMarket || isCrystalCave
                    ? 'wood'
                    : isBeach
                    ? isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy)
                      ? 'water'
                      : isOnBeachPier(selfPlayer.renderGx, selfPlayer.renderGy)
                        ? 'wood'
                        : 'grass'
                    : isForest
                      ? isInForestOnsen(selfPlayer.renderGx, selfPlayer.renderGy)
                        ? 'water'
                        : selfPlayer.renderGy >= FOREST_PROPS.streamY.min - 0.3 &&
                            selfPlayer.renderGy <= FOREST_PROPS.streamY.max + 0.3
                          ? 'wood'
                          : 'grass'
                      : getFloorSurfaceAtGrid(selfPlayer.renderGx, selfPlayer.renderGy);
                soundManager.playFootstep(surf);
                footstepTimerRef.current = surf === 'water' ? 0.36 : 0.28;
              }
            }
          } else {
            footstepTimerRef.current = 0.08;
          }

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

          if (selfPlayer.state === 'fishing') {
            if (
              fishingPhaseRef.current === 'casting' &&
              fishingBiteAtRef.current > 0 &&
              now >= fishingBiteAtRef.current
            ) {
              fishingPhaseRef.current = 'bite';
              fishingAutoReelAtRef.current = now + 2200;
              soundManager.playFishBite();
              const bob = selfPlayer.fishingBobber ?? FISH_POND_PROP.bobberSpot;
              const bp = gridToIso(bob.gx, bob.gy, -3);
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
            selfPlayer.fishingBobber = null;
          }

          // Cek 8 Checkpoint Berurutan Sirkuit Balap Skuter!
          if (isInActiveRaceHere && raceNow && nowEpoch >= raceNow.countdownEndsAt) {
            const track = RACE_TRACKS[raceNow.trackId];
            const cp = track.checkpoints[raceNow.nextCheckpointIndex];
            if (cp && Math.hypot(selfPlayer.renderGx - cp.gx, selfPlayer.renderGy - cp.gy) <= cp.radius) {
              const cpIso = gridToIso(cp.gx, cp.gy, 10);
              if (raceNow.nextCheckpointIndex + 1 >= track.checkpoints.length) {
                if (finishedRaceIdRef.current !== raceNow.raceId) {
                  finishedRaceIdRef.current = raceNow.raceId;
                  soundManager.playRaceFinish();
                  particles.emitHighFiveStars(cpIso.x, cpIso.y);
                  onRaceFinishedRef.current(
                    raceNow.trackId,
                    raceNow.raceId,
                    Math.max(4000, nowEpoch - raceNow.startedAt)
                  );
                }
              } else {
                soundManager.playRaceCheckpoint();
                particles.emitHighFiveStars(cpIso.x, cpIso.y);
                onCheckpointReachedRef.current(raceNow.nextCheckpointIndex + 1);
              }
            }
          }

          // Deteksi objek interaktif terdekat (Prioritas #1: Seeker Petak Umpet [E] Tangkap!)
          let nextContext: ContextActionTarget | null = null;
          let caughtPromptFound = false;
          if (hsNow?.active && hsNow.phase === 'seeking' && hsNow.seekerId === currentSelfId) {
            let bestTarget: RenderablePlayer | null = null;
            let bestDist = 2.55;
            for (const other of activeZonePlayers) {
              if (
                other.id === currentSelfId ||
                !hsNow.hiderIds.includes(other.id) ||
                hsNow.foundIds.includes(other.id)
              ) {
                continue;
              }
              const d = Math.hypot(
                selfPlayer.renderGx - other.renderGx,
                selfPlayer.renderGy - other.renderGy
              );
              if (d <= bestDist) {
                bestDist = d;
                bestTarget = other;
              }
            }
            if (bestTarget) {
              nextContext = {
                kind: 'hide_seek_catch',
                id: bestTarget.id,
                nickname: bestTarget.nickname,
                label: `Tangkap ${bestTarget.nickname}!`,
                icon: '🖐️',
                color: '#ef4444',
              };
              caughtPromptFound = true;
            }
          }

          if (caughtPromptFound) {
            // Prioritas tertinggi: tangkap hider di depan mata
          } else if (isRooftop) {
            if (
              Math.hypot(
                selfPlayer.renderGx - ROOFTOP_PROPS.elevator.interactSpot.gx,
                selfPlayer.renderGy - ROOFTOP_PROPS.elevator.interactSpot.gy
              ) <= ROOFTOP_PROPS.elevator.interactRadius
            ) {
              nextContext = {
                kind: 'apartment_lift',
                id: 'apartment_lift',
                label: 'Turun ke Apartemen',
                icon: '🛗',
                color: '#38bdf8',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - ROOFTOP_PROPS.cinema.interactSpot.gx,
                selfPlayer.renderGy - ROOFTOP_PROPS.cinema.interactSpot.gy
              ) <= ROOFTOP_PROPS.cinema.interactRadius
            ) {
              nextContext = {
                kind: 'cinema',
                id: 'cinema',
                label: 'Timer Fokus Cinema',
                icon: '🎬',
                color: '#818cf8',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - ROOFTOP_PROPS.bbq.interactSpot.gx,
                selfPlayer.renderGy - ROOFTOP_PROPS.bbq.interactSpot.gy
              ) <= ROOFTOP_PROPS.bbq.interactRadius
            ) {
              nextContext = {
                kind: 'bbq',
                id: 'bbq',
                label: 'Panggang BBQ Rooftop',
                icon: '🔥',
                color: '#fb923c',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - ROOFTOP_PROPS.telescope.interactSpot.gx,
                selfPlayer.renderGy - ROOFTOP_PROPS.telescope.interactSpot.gy
              ) <= ROOFTOP_PROPS.telescope.interactRadius
            ) {
              nextContext = {
                kind: 'telescope',
                id: 'telescope',
                label: 'Lihat Langit & Bintang',
                icon: '🔭',
                color: '#facc15',
              };
            } else {
              let nearFriend: RenderablePlayer | null = null;
              let nearFriendDist = 2.6;
              for (const other of activeZonePlayers) {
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
          } else if (isStreet) {
            if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.apartmentGate.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.apartmentGate.interactSpot.gy
              ) <= STREET_PROPS.apartmentGate.interactRadius
            ) {
              nextContext = {
                kind: 'apartment_gate',
                id: 'apartment_gate',
                label: 'Masuk ke Apartemen 🏠',
                icon: '🏠',
                color: '#f59e0b',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.cafeShop.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.cafeShop.interactSpot.gy
              ) <= STREET_PROPS.cafeShop.interactRadius
            ) {
              nextContext = {
                kind: 'cafe_shop',
                id: 'cafe_shop',
                label: 'Kafe & Toko Dekorasi',
                icon: '☕',
                color: '#fb923c',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.shippingBin.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.shippingBin.interactSpot.gy
              ) <= STREET_PROPS.shippingBin.interactRadius
            ) {
              nextContext = {
                kind: 'street_shipping_bin',
                id: 'street_shipping_bin',
                label: 'Kotak Jual (Shipping Bin)',
                icon: '📦',
                color: '#facc15',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - BEACH_PROPS.raceStartBoard.interactSpot.gx,
                selfPlayer.renderGy - BEACH_PROPS.raceStartBoard.interactSpot.gy
              ) <= BEACH_PROPS.raceStartBoard.interactRadius
            ) {
              nextContext = {
                kind: 'race_board_beach',
                id: 'race_board_beach',
                label: 'Mulai Balap Pantai 🏁',
                icon: '🏁',
                color: '#facc15',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.minimarket.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.minimarket.interactSpot.gy
              ) <= STREET_PROPS.minimarket.interactRadius
            ) {
              nextContext = {
                kind: 'minimarket_shop',
                id: 'minimarket_shop',
                label: 'Minimarket 24 Jam',
                icon: '🏪',
                color: '#38bdf8',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.clawMachine.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.clawMachine.interactSpot.gy
              ) <= STREET_PROPS.clawMachine.interactRadius
            ) {
              nextContext = {
                kind: 'claw_machine',
                id: 'claw_machine',
                label: 'Mesin Capit (25 🪙)',
                icon: '🕹️',
                color: '#f472b6',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.forestBusStop.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.forestBusStop.interactSpot.gy
              ) <= STREET_PROPS.forestBusStop.interactRadius
            ) {
              nextContext = {
                kind: 'street_forest_bus',
                id: 'street_forest_bus',
                label: 'Ke Hutan Pinus & Onsen 🌲',
                icon: '🚌',
                color: '#22c55e',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.beachBusStop.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.beachBusStop.interactSpot.gy
              ) <= STREET_PROPS.beachBusStop.interactRadius
            ) {
              nextContext = {
                kind: 'street_beach_bus',
                id: 'street_beach_bus',
                label: 'Ke Pantai & Dermaga 🏖️',
                icon: '🚌',
                color: '#06b6d4',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.nightMarketGate.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.nightMarketGate.interactSpot.gy
              ) <= STREET_PROPS.nightMarketGate.interactRadius
            ) {
              nextContext = {
                kind: 'street_night_market',
                id: 'street_night_market',
                open: nightMarketOpenRef.current,
                label: nightMarketOpenRef.current
                  ? 'Masuk Pasar Malam 🏮'
                  : 'Pasar Malam (Buka 19:00 – 03:00)',
                icon: '🏮',
                color: nightMarketOpenRef.current ? '#f97316' : '#94a3b8',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.raceStartBoard.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.raceStartBoard.interactSpot.gy
              ) <= STREET_PROPS.raceStartBoard.interactRadius
            ) {
              nextContext = {
                kind: 'race_board_street',
                id: 'race_board_street',
                label: 'Mulai Balap Skuter 🏁',
                icon: '🏁',
                color: '#facc15',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - STREET_PROPS.wordChainTable.interactSpot.gx,
                selfPlayer.renderGy - STREET_PROPS.wordChainTable.interactSpot.gy
              ) <= STREET_PROPS.wordChainTable.interactRadius
            ) {
              nextContext = {
                kind: 'word_chain_cafe',
                id: 'word_chain_cafe',
                label: 'Sambung Kata Bom 💣',
                icon: '💣',
                color: '#f97316',
              };
            } else {
              let nearFriend: RenderablePlayer | null = null;
              let nearFriendDist = 2.6;
              for (const other of activeZonePlayers) {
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
          } else if (isBeach) {
            if (selfPlayer.state === 'fishing') {
              nextContext = {
                kind: 'beach_pier_fish',
                id: 'beach_pier_fish',
                phase: fishingPhaseRef.current,
                label: fishingPhaseRef.current === 'bite' ? 'Tarik Ikan Laut! 🐟' : 'Menunggu Ikan Laut...',
                icon: fishingPhaseRef.current === 'bite' ? '🐟' : '🎣',
                color: fishingPhaseRef.current === 'bite' ? '#facc15' : '#38bdf8',
              };
            } else if (selfPlayer.seatId?.startsWith('beach_boat_')) {
              nextContext = null;
            } else if (
              Math.hypot(
                selfPlayer.renderGx - BEACH_PROPS.streetBusStop.interactSpot.gx,
                selfPlayer.renderGy - BEACH_PROPS.streetBusStop.interactSpot.gy
              ) <= BEACH_PROPS.streetBusStop.interactRadius
            ) {
              nextContext = {
                kind: 'beach_street_bus',
                id: 'beach_street_bus',
                label: 'Kembali ke Jalan Kompleks 🚌',
                icon: '🚌',
                color: '#fb923c',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - BEACH_PROPS.shippingBin.interactSpot.gx,
                selfPlayer.renderGy - BEACH_PROPS.shippingBin.interactSpot.gy
              ) <= BEACH_PROPS.shippingBin.interactRadius
            ) {
              nextContext = {
                kind: 'beach_shipping_bin',
                id: 'beach_shipping_bin',
                label: 'Kotak Jual Pantai (Shipping Bin)',
                icon: '📦',
                color: '#facc15',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - BEACH_PROPS.raceStartBoard.interactSpot.gx,
                selfPlayer.renderGy - BEACH_PROPS.raceStartBoard.interactSpot.gy
              ) <= BEACH_PROPS.raceStartBoard.interactRadius
            ) {
              nextContext = {
                kind: 'race_board_beach',
                id: 'race_board_beach',
                label: 'Mulai Balap Pantai 🏁',
                icon: '🏁',
                color: '#facc15',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - boatRenderPosRef.current.gx,
                selfPlayer.renderGy - boatRenderPosRef.current.gy
              ) <= 3.1
            ) {
              const occCount = srvBoat.seats.filter(Boolean).length;
              nextContext = {
                kind: 'beach_boat',
                id: 'beach_boat',
                label: `Naik Rakit Kayu (${occCount}/4)`,
                icon: '🛶',
                color: '#fde047',
              };
            } else if (getAdjacentBeachPierCast(selfPlayer.renderGx, selfPlayer.renderGy)) {
              nextContext = {
                kind: 'beach_pier_fish',
                id: 'beach_pier_fish',
                phase: 'idle',
                label: 'Mancing Laut 🎣',
                icon: '🎣',
                color: '#38bdf8',
              };
            } else {
              let nearFriend: RenderablePlayer | null = null;
              let nearFriendDist = 2.6;
              for (const other of activeZonePlayers) {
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
          } else if (isForest) {
            if (selfPlayer.state === 'sleep' && selfPlayer.seatId?.startsWith('forest_tent_')) {
              const tid = selfPlayer.seatId as 'forest_tent_1' | 'forest_tent_2';
              nextContext = {
                kind: 'forest_tent',
                id: tid,
                label: 'Bangun dari Tenda',
                icon: '☀️',
                color: '#fde68a',
                isWake: true,
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - FOREST_PROPS.streetBusStop.interactSpot.gx,
                selfPlayer.renderGy - FOREST_PROPS.streetBusStop.interactSpot.gy
              ) <= FOREST_PROPS.streetBusStop.interactRadius
            ) {
              nextContext = {
                kind: 'forest_street_bus',
                id: 'forest_street_bus',
                label: 'Kembali ke Jalan Kompleks 🚌',
                icon: '🚌',
                color: '#fb923c',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - FOREST_PROPS.secretCaveCrevice.interactSpot.gx,
                selfPlayer.renderGy - FOREST_PROPS.secretCaveCrevice.interactSpot.gy
              ) <= FOREST_PROPS.secretCaveCrevice.interactRadius
            ) {
              nextContext = {
                kind: 'forest_cave_crevice',
                id: 'forest_cave_crevice',
                label: 'Masuk Celah Batu Bercahaya 💎',
                icon: '💎',
                color: '#38bdf8',
              };
            } else {
              const nearTent = FOREST_TENTS.find(
                (t) =>
                  Math.hypot(
                    selfPlayer!.renderGx - t.wakeSpot.gx,
                    selfPlayer!.renderGy - t.wakeSpot.gy
                  ) <= t.interactRadius
              );
              const nearForage = (natureRef.current?.forageSpots ?? []).find(
                (sp) =>
                  !sp.picked &&
                  Math.hypot(selfPlayer!.renderGx - sp.gx, selfPlayer!.renderGy - sp.gy) <= 1.7
              );
              const nearFirefly = atm.outdoorLampsOn
                ? getForestCritterPositions(now / 1000).find(
                    (c) =>
                      Math.hypot(selfPlayer!.renderGx - c.gx, selfPlayer!.renderGy - c.gy) <= 2.35
                  )
                : null;

              if (nearForage) {
                const im = ITEM_CATALOG[nearForage.itemId];
                nextContext = {
                  kind: 'forest_forage',
                  id: nearForage.id,
                  label: `Petik ${im?.name ?? 'Bahan Liar'}`,
                  icon: im?.icon ?? '🍄',
                  color: '#4ade80',
                };
              } else if (nearFirefly) {
                nextContext = {
                  kind: 'forest_firefly',
                  id: nearFirefly.id,
                  label: 'Tangkap Kunang-Kunang ✨',
                  icon: '✨',
                  color: '#bef264',
                };
              } else if (nearTent) {
                nextContext = {
                  kind: 'forest_tent',
                  id: nearTent.id,
                  label: `Tidur di ${nearTent.label}`,
                  icon: '⛺',
                  color: '#fb923c',
                  isWake: false,
                };
              } else {
                let nearFriend: RenderablePlayer | null = null;
                let nearFriendDist = 2.6;
                for (const other of activeZonePlayers) {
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
          } else if (isNightMarket) {
            if (selfPlayer.seatId?.startsWith('carousel_')) {
              nextContext = null;
            } else if (
              Math.hypot(
                selfPlayer.renderGx - NIGHT_MARKET_PROPS.exitGate.interactSpot.gx,
                selfPlayer.renderGy - NIGHT_MARKET_PROPS.exitGate.interactSpot.gy
              ) <= NIGHT_MARKET_PROPS.exitGate.interactRadius
            ) {
              nextContext = {
                kind: 'night_market_exit',
                id: 'night_market_exit',
                label: 'Keluar ke Jalan Kompleks 🚪',
                icon: '🚪',
                color: '#fb923c',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - NIGHT_MARKET_PROPS.snackStall.interactSpot.gx,
                selfPlayer.renderGy - NIGHT_MARKET_PROPS.snackStall.interactSpot.gy
              ) <= NIGHT_MARKET_PROPS.snackStall.interactRadius
            ) {
              nextContext = {
                kind: 'nm_snacks',
                id: 'nm_snacks',
                label: 'Gerobak Jajanan Pasar Malam',
                icon: '🍢',
                color: '#f97316',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - NIGHT_MARKET_PROPS.ringTossStall.interactSpot.gx,
                selfPlayer.renderGy - NIGHT_MARKET_PROPS.ringTossStall.interactSpot.gy
              ) <= NIGHT_MARKET_PROPS.ringTossStall.interactRadius
            ) {
              nextContext = {
                kind: 'nm_ringtoss',
                id: 'nm_ringtoss',
                label: 'Stand Lempar Gelang (15 🪙)',
                icon: '🎯',
                color: '#fde047',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - NIGHT_MARKET_PROPS.fireworksStall.interactSpot.gx,
                selfPlayer.renderGy - NIGHT_MARKET_PROPS.fireworksStall.interactSpot.gy
              ) <= NIGHT_MARKET_PROPS.fireworksStall.interactRadius
            ) {
              nextContext = {
                kind: 'nm_fireworks',
                id: 'nm_fireworks',
                label: 'Penjual Kembang Api & Lentera',
                icon: '🎆',
                color: '#38bdf8',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - NIGHT_MARKET_PROPS.carousel.cx,
                selfPlayer.renderGy - NIGHT_MARKET_PROPS.carousel.cy
              ) <= NIGHT_MARKET_PROPS.carousel.interactRadius
            ) {
              nextContext = {
                kind: 'nm_carousel',
                id: 'nm_carousel',
                label: 'Naik Komidi Putar Mini 🎠',
                icon: '🎠',
                color: '#f472b6',
              };
            } else {
              let nearFriend: RenderablePlayer | null = null;
              let nearFriendDist = 2.6;
              for (const other of activeZonePlayers) {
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
          } else if (isCrystalCave) {
            if (selfPlayer.state === 'fishing') {
              nextContext = {
                kind: 'cave_pool_fish',
                id: 'cave_pool_fish',
                phase: fishingPhaseRef.current,
                label:
                  fishingPhaseRef.current === 'bite'
                    ? 'Tarik Spesies Gua! 💎'
                    : 'Menunggu Kolam Misterius...',
                icon: fishingPhaseRef.current === 'bite' ? '💎' : '🎣',
                color: fishingPhaseRef.current === 'bite' ? '#facc15' : '#38bdf8',
              };
            } else if (
              Math.hypot(
                selfPlayer.renderGx - CAVE_PROPS.exitPortal.interactSpot.gx,
                selfPlayer.renderGy - CAVE_PROPS.exitPortal.interactSpot.gy
              ) <= CAVE_PROPS.exitPortal.interactRadius
            ) {
              nextContext = {
                kind: 'cave_exit',
                id: 'cave_exit',
                label: 'Keluar ke Hutan Pinus 🌲',
                icon: '🚪',
                color: '#fbbf24',
              };
            } else if (getAdjacentCavePoolCast(selfPlayer.renderGx, selfPlayer.renderGy)) {
              nextContext = {
                kind: 'cave_pool_fish',
                id: 'cave_pool_fish',
                phase: 'idle',
                label: 'Mancing di Kolam Bawah Tanah 💎',
                icon: '🎣',
                color: '#38bdf8',
              };
            } else {
              let nearFriend: RenderablePlayer | null = null;
              let nearFriendDist = 2.6;
              for (const other of activeZonePlayers) {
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
          } else if (selfPlayer.state === 'sleep' && selfPlayer.sleepBedId) {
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
            const nearTable = isNearDiningTable(selfPlayer.renderGx, selfPlayer.renderGy);
            const tableSlots = coLivingRef.current?.diningTable ?? [];
            const heldDishMeta = selfPlayer.heldItem ? ITEM_CATALOG[selfPlayer.heldItem] : null;
            const hasFreeTableSlot = tableSlots.some((s) => !s.dishId);
            const firstEdibleSlot = tableSlots.find((s) => s.dishId && s.portionsLeft > 0);

            if (nearTable && heldDishMeta?.isCookedDish && hasFreeTableSlot) {
              nextContext = {
                kind: 'dining_table',
                id: 'dining_table',
                action: 'place',
                recipeId: selfPlayer.heldItem as TableDishId,
                label: `Taruh ${heldDishMeta.name} di Meja`,
                icon: '🍲',
                color: '#fbbf24',
              };
            } else if (nearTable && firstEdibleSlot && firstEdibleSlot.dishId) {
              const dishName =
                ITEM_CATALOG[firstEdibleSlot.dishId]?.name ??
                RECIPE_BY_ID[firstEdibleSlot.dishId as RecipeId]?.name ??
                'dari Meja';
              nextContext = {
                kind: 'dining_table',
                id: 'dining_table',
                action: 'eat',
                slotIndex: firstEdibleSlot.slotIndex,
                label: `Makan ${dishName} (${firstEdibleSlot.portionsLeft})`,
                icon: '🍽️',
                color: '#fbbf24',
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
                Math.hypot(
                  selfPlayer.renderGx - KITCHEN_PROPS.sink.interactSpot.gx,
                  selfPlayer.renderGy - KITCHEN_PROPS.sink.interactSpot.gy
                ) <= KITCHEN_PROPS.sink.interactRadius
              ) {
                const hasEmptyPlates = tableSlots.some((s) => s.dishId && s.portionsLeft <= 0);
                nextContext = {
                  kind: 'sink',
                  id: 'sink',
                  label: hasEmptyPlates ? 'Bereskan Piring & Cuci' : 'Cuci Tangan (+25%)',
                  icon: '🧼',
                  color: '#38bdf8',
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
                  selfPlayer.renderGx - FISHING_BOARD_PROP.interactSpot.gx,
                  selfPlayer.renderGy - FISHING_BOARD_PROP.interactSpot.gy
                ) <= FISHING_BOARD_PROP.interactRadius
              ) {
                nextContext = {
                  kind: 'fishing_board',
                  id: 'fishing_board',
                  label: 'Papan Rekor Mancing',
                  icon: '🏆',
                  color: '#fde047',
                };
              } else if (getAdjacentFishPondCast(selfPlayer.renderGx, selfPlayer.renderGy)) {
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
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - APARTMENT_PORTALS.rooftopLift.interactSpot.gx,
                    selfPlayer.renderGy - APARTMENT_PORTALS.rooftopLift.interactSpot.gy
                  ) <= APARTMENT_PORTALS.rooftopLift.interactRadius
                ) {
                  nextContext = {
                    kind: 'rooftop_lift',
                    id: 'rooftop_lift',
                    label: 'Naik ke Rooftop 🌃',
                    icon: '🛗',
                    color: '#38bdf8',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - LOUNGE_SOCIAL_PROPS.whiteboard.interactSpot.gx,
                    selfPlayer.renderGy - LOUNGE_SOCIAL_PROPS.whiteboard.interactSpot.gy
                  ) <= LOUNGE_SOCIAL_PROPS.whiteboard.interactRadius
                ) {
                  nextContext = {
                    kind: 'whiteboard',
                    id: 'whiteboard',
                    label: 'Whiteboard Coret-Coret',
                    icon: '🎨',
                    color: '#f472b6',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - LOUNGE_SOCIAL_PROPS.mading.interactSpot.gx,
                    selfPlayer.renderGy - LOUNGE_SOCIAL_PROPS.mading.interactSpot.gy
                  ) <= LOUNGE_SOCIAL_PROPS.mading.interactRadius
                ) {
                  nextContext = {
                    kind: 'mading',
                    id: 'mading',
                    label: 'Papan Mading',
                    icon: '📌',
                    color: '#fde047',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - LOUNGE_SOCIAL_PROPS.wordChainTable.interactSpot.gx,
                    selfPlayer.renderGy - LOUNGE_SOCIAL_PROPS.wordChainTable.interactSpot.gy
                  ) <= LOUNGE_SOCIAL_PROPS.wordChainTable.interactRadius
                ) {
                  nextContext = {
                    kind: 'word_chain_lounge',
                    id: 'word_chain_lounge',
                    label: 'Sambung Kata Bom 💣',
                    icon: '💣',
                    color: '#f97316',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - LOUNGE_SOCIAL_PROPS.wheel.interactSpot.gx,
                    selfPlayer.renderGy - LOUNGE_SOCIAL_PROPS.wheel.interactSpot.gy
                  ) <= LOUNGE_SOCIAL_PROPS.wheel.interactRadius
                ) {
                  nextContext = {
                    kind: 'wheel',
                    id: 'wheel',
                    label: 'Spin the Wheel',
                    icon: '🎡',
                    color: '#c084fc',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - LOUNGE_SOCIAL_PROPS.photoFrame.interactSpot.gx,
                    selfPlayer.renderGy - LOUNGE_SOCIAL_PROPS.photoFrame.interactSpot.gy
                  ) <= LOUNGE_SOCIAL_PROPS.photoFrame.interactRadius
                ) {
                  nextContext = {
                    kind: 'photo_frame',
                    id: 'photo_frame',
                    label: 'Bingkai Foto Ruang Tengah',
                    icon: '🖼️',
                    color: '#fbbf24',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - LOUNGE_SOCIAL_PROPS.hideSeekBell.interactSpot.gx,
                    selfPlayer.renderGy - LOUNGE_SOCIAL_PROPS.hideSeekBell.interactSpot.gy
                  ) <= LOUNGE_SOCIAL_PROPS.hideSeekBell.interactRadius
                ) {
                  nextContext = {
                    kind: 'hide_seek_bell',
                    id: 'hide_seek_bell',
                    label: 'Lonceng Petak Umpet 🙈',
                    icon: '🔔',
                    color: '#facc15',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - APARTMENT_PORTALS.streetGate.interactSpot.gx,
                    selfPlayer.renderGy - APARTMENT_PORTALS.streetGate.interactSpot.gy
                  ) <= APARTMENT_PORTALS.streetGate.interactRadius
                ) {
                  nextContext = {
                    kind: 'street_gate',
                    id: 'street_gate',
                    label: 'Keluar ke Jalan & Kafe 🛣️',
                    icon: '🛣️',
                    color: '#fbbf24',
                  };
                } else if (
                  Math.hypot(
                    selfPlayer.renderGx - SHIPPING_BIN_PROP.interactSpot.gx,
                    selfPlayer.renderGy - SHIPPING_BIN_PROP.interactSpot.gy
                  ) <= SHIPPING_BIN_PROP.interactRadius
                ) {
                  nextContext = {
                    kind: 'shipping_bin',
                    id: 'shipping_bin',
                    label: 'Kotak Jual (Shipping Bin)',
                    icon: '📦',
                    color: '#facc15',
                  };
                } else if (isPointNearRadio(selfPlayer.renderGx, selfPlayer.renderGy)) {
                  nextContext = {
                    kind: 'radio',
                    id: 'radio',
                    label: 'Radio & Cuaca',
                    icon: '📻',
                    color: '#fde047',
                  };
                } else {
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
                    let nearFriendDist = 2.6;
                    for (const other of activeZonePlayers) {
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
                    } else {
                      // Cek apakah dekat Akuarium Mini di salah satu 8 kamar
                      let nearAqSlot: SlotId | null = null;
                      for (const sl of SLOT_LIST) {
                        if (economyRef.current?.roomDecor?.[sl.id]?.aquarium !== 'akuarium') continue;
                        const aq = ROOM_DECOR_ANCHORS[sl.id].aquarium;
                        if (Math.hypot(selfPlayer.renderGx - aq.gx, selfPlayer.renderGy - aq.gy) <= 1.75) {
                          nearAqSlot = sl.id;
                          break;
                        }
                      }
                      if (nearAqSlot) {
                        nextContext = {
                          kind: 'room_aquarium',
                          id: nearAqSlot,
                          label: `Lihat Akuarium ${SLOTS[nearAqSlot].name}`,
                          icon: '🐠',
                          color: '#38bdf8',
                        };
                      } else if (currentAptZone?.id === selfPlayer.avatar.slot) {
                        // Di dalam kamar milik sendiri -> opsi Hias Kamar Pribadi!
                        nextContext = {
                          kind: 'room_decor',
                          id: 'room_decor',
                          label: 'Hias Kamar Pribadi',
                          icon: '🛋️',
                          color: '#f5b971',
                        };
                      }
                    }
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

          const zoneNow = isApartment
            ? getZoneAtGrid(selfPlayer.renderGx, selfPlayer.renderGy)
            : null;
          const nextZoneId = zoneNow?.id ?? null;
          if (nextZoneId !== currentZoneRef.current) {
            currentZoneRef.current = nextZoneId;
            onZoneChangeRef.current(nextZoneId);
          }

          const movedEnough =
            Math.abs(selfPlayer.renderGx - prevGx) > 0.01 ||
            Math.abs(selfPlayer.renderGy - prevGy) > 0.01;
          const stateOrDirChanged =
            selfPlayer.state !== prevState ||
            selfPlayer.direction !== prevDir ||
            (selfPlayer.seatId ?? null) !== prevSeatId ||
            Boolean(selfPlayer.onScooter) !== prevScooter;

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
              selfPlayer.sleepBedId ?? null,
              selfPlayer.seatId ?? null,
              selfPlayer.fishingBobber ?? null,
              Boolean(selfPlayer.onScooter),
              Boolean(selfPlayer.sparkleTrail)
            );
          }

          if (selfPlayer.state !== lastReportedStateRef.current) {
            lastReportedStateRef.current = selfPlayer.state;
            onLocalStateChangeRef.current(selfPlayer.state);
          }
        }
      }

      // 2. Efek partikel, pemain lain, ayam, kucing AI & audio spasial
      if (isApartment) {
        particles.emitAmbientPharmacyBubble(dt);
        if (atm.campfireOn) particles.emitAmbientCampfireEmber(dt);
        if (bgmPlayingRef.current) particles.emitRadioNote(dt);

        if (coLivingRef.current?.diningTable) {
          for (const slot of coLivingRef.current.diningTable) {
            if (slot.dishId && slot.portionsLeft > 0) {
              const pPos = DINING_PLATE_SLOTS[slot.slotIndex];
              if (pPos) {
                const pIso = gridToIso(pPos.gx, pPos.gy, 13);
                particles.emitDiningPlateSteam(slot.slotIndex, pIso.x, pIso.y, dt);
              }
            }
          }
        }
      }

      const occupiedRooms = new Set<MapZoneId>();
      const lerpAlpha = 1 - Math.exp(-14 * dt);

      for (const p of map.values()) {
        p.animTime += dt;
        if (p.id !== currentSelfId) {
          if ((p.zoneId ?? 'apartment') === 'beach' && p.seatId?.startsWith('beach_boat_')) {
            const seatIdx = Math.max(0, Math.min(3, Number(p.seatId.replace('beach_boat_', '')) || 0));
            const off = BEACH_PROPS.boatSeatOffsets[seatIdx] ?? BEACH_PROPS.boatSeatOffsets[0];
            p.renderGx = boatRenderPosRef.current.gx + off.dx;
            p.renderGy = boatRenderPosRef.current.gy + off.dy;
          } else if (
            (p.zoneId ?? 'apartment') === 'night_market' &&
            p.seatId?.startsWith('carousel_')
          ) {
            const cIdx = Math.max(0, Math.min(5, Number(p.seatId.replace('carousel_', '')) || 0));
            const cpos = getCarouselSeatWorldPos(cIdx, now / 1000);
            p.renderGx = cpos.gx;
            p.renderGy = cpos.gy;
            p.direction = cpos.direction;
          } else {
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
        }

        const pZone = p.zoneId ?? 'apartment';
        const nowInPool =
          p.state !== 'sleep' &&
          ((pZone === 'apartment' && isInPoolWater(p.renderGx, p.renderGy)) ||
            (pZone === 'beach' &&
              !p.seatId?.startsWith('beach_boat_') &&
              isInBeachShallowWater(p.renderGx, p.renderGy)));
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

        if (!p.wasInPool && nowInPool && !justLanded) {
          const splashIso = gridToIso(p.renderGx, p.renderGy, -4);
          particles.emitBigPoolSplash(splashIso.x, splashIso.y);
          if (p.id === currentSelfId) soundManager.playWaterSplash(p.z > 2);
        }
        p.wasInPool = nowInPool;

        const pz = getZoneAtGrid(p.renderGx, p.renderGy);
        if (pz && pz.isIndoor) occupiedRooms.add(pz.id);

        if (pZone === selfZoneIdRef.current) {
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
            const stovePt = gridToIso(18.05, 20.65, 16);
            particles.emitCookingSteam(stovePt.x, stovePt.y, dt);
          }

          if ((p.hygiene ?? 85) < 25) {
            const isoPt = gridToIso(p.renderGx, p.renderGy, p.state === 'sleep' ? 6 : 0);
            particles.emitStinkCloud(p.id, isoPt.x, isoPt.y, dt);
          }
        }

        // Lv. 8 Jejak Kilau Bintang (Sparkle Trail) untuk pemain yang bergerak / melompat
        if (
          (p.zoneId ?? 'apartment') === selfZoneIdRef.current &&
          (p.level ?? 1) >= 8 &&
          p.sparkleTrail !== false &&
          (p.state === 'walk' || p.z > 0.5)
        ) {
          const isoPt = gridToIso(p.renderGx, p.renderGy, p.z);
          particles.emitSparkleTrail(p.id, isoPt.x, isoPt.y, dt);
        }
      }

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
      if (isApartment && selfPlayer) {
        const dCoop = Math.hypot(selfPlayer.renderGx - 20.0, selfPlayer.renderGy - 30.0);
        if (dCoop < 5.5) {
          chickenCluckTimerRef.current -= dt;
          if (chickenCluckTimerRef.current <= 0) {
            chickenCluckTimerRef.current = 11 + Math.random() * 8;
            soundManager.playChickenCluck();
          }
        }
      }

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
          if (cPath.length > 0) cat.state = 'walk';
        } else if (isApartment && cat.state === 'sleep') {
          const catIso = gridToIso(cat.renderGx, cat.renderGy, 6);
          particles.emitSleepZzz(`cat_${cat.id}`, catIso.x, catIso.y + 8, dt);
        }
      }

      if (selfPlayer) {
        const selfZone = isApartment
          ? getZoneAtGrid(selfPlayer.renderGx, selfPlayer.renderGy)
          : null;
        const campDist = isApartment
          ? Math.hypot(
              selfPlayer.renderGx - CAMPFIRE_POS.gx,
              selfPlayer.renderGy - CAMPFIRE_POS.gy
            )
          : isBeach
            ? Math.hypot(
                selfPlayer.renderGx - BEACH_PROPS.campfire.pos.gx,
                selfPlayer.renderGy - BEACH_PROPS.campfire.pos.gy
              )
            : isForest
              ? Math.hypot(
                  selfPlayer.renderGx - FOREST_PROPS.campfire.pos.gx,
                  selfPlayer.renderGy - FOREST_PROPS.campfire.pos.gy
                )
              : 99;
        const onsenDist = isForest
          ? Math.hypot(selfPlayer.renderGx - 25.0, selfPlayer.renderGy - 9.8)
          : 99;
        soundManager.updateSpatialAmbience({
          weather: weatherRef.current,
          isIndoor: Boolean(selfZone?.isIndoor),
          campfireOn: (isApartment || isBeach || isForest) && atm.campfireOn,
          campfireDistance: campDist,
          poolDistance: isApartment
            ? getDistanceToPool(selfPlayer.renderGx, selfPlayer.renderGy)
            : isForest
              ? onsenDist
              : 99,
          inPool:
            (isApartment && isInPoolWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
            (isBeach &&
              !selfPlayer.seatId?.startsWith('beach_boat_') &&
              isInBeachShallowWater(selfPlayer.renderGx, selfPlayer.renderGy)) ||
            (isForest && isInForestOnsen(selfPlayer.renderGx, selfPlayer.renderGy)),
          zoneId: selfZoneIdRef.current,
          isNight: atm.outdoorLampsOn,
          dt,
        });
      }

      const dims = roomDimRef.current;
      const dimLerp = Math.min(1, dt * 5.5);
      for (const rid of INDOOR_ROOM_IDS) {
        const targetDim = occupiedRooms.has(rid) ? 0 : rid === 'lounge' ? 0.14 : 0.34;
        dims[rid] += (targetDim - dims[rid]) * dimLerp;
      }

      if (isApartment) {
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
      }

      particles.update(dt);
      skyEffects.update(dt);

      // 3. Smooth Follow Camera + Clamp (7 Zona Full-Bleed)
      const cam = cameraRef.current;
      const targetDims = viewDimsRef.current;
      cam.w = targetDims.w;
      cam.h = targetDims.h;

      const focusPos = selfPlayer
        ? gridToIso(selfPlayer.renderGx, selfPlayer.renderGy, 12)
        : gridToIso(
            isRooftop
              ? 13
              : isStreet
                ? 18
                : isBeach || isForest
                  ? 17
                  : isNightMarket
                    ? 16
                    : isCrystalCave
                      ? 14
                      : 23,
            isRooftop
              ? 10
              : isStreet
                ? 12
                : isBeach
                  ? 11
                  : isForest
                    ? 14
                    : isNightMarket
                      ? 12
                      : isCrystalCave
                        ? 13
                        : 17,
            12
          );

      const camBounds = isRooftop
        ? ROOFTOP_CAM_CENTER_BOUNDS
        : isStreet
          ? STREET_CAM_CENTER_BOUNDS
          : isBeach || isForest
            ? NATURE_CAM_CENTER_BOUNDS
            : isNightMarket
              ? NIGHT_MARKET_CAM_CENTER_BOUNDS
              : isCrystalCave
                ? CAVE_CAM_CENTER_BOUNDS
                : CAM_CENTER_BOUNDS;
      const minCamY = isApartment ? Math.max(camBounds.minY, cam.h / 2 + 14) : camBounds.minY;
      const maxCamY = isApartment ? Math.min(camBounds.maxY, 748 - cam.h / 2) : camBounds.maxY;
      const clampedX = Math.max(camBounds.minX, Math.min(camBounds.maxX, focusPos.x));
      const clampedY = Math.max(minCamY, Math.min(maxCamY, focusPos.y));
      const desiredX = clampedX - cam.w / 2;
      const desiredY = clampedY - cam.h / 2;

      if (!cam.initialized) {
        cam.x = desiredX;
        cam.y = desiredY;
        cam.initialized = true;
      } else {
        const camLerp = 1 - Math.exp(-9.0 * dt);
        cam.x += (desiredX - cam.x) * camLerp;
        cam.y += (desiredY - cam.y) * camLerp;
        if (Math.abs(desiredX - cam.x) < 0.02) cam.x = desiredX;
        if (Math.abs(desiredY - cam.y) < 0.02) cam.y = desiredY;
      }

      const floorCamX = Math.floor(cam.x);
      const floorCamY = Math.floor(cam.y);
      const fracCamX = cam.x - floorCamX;
      const fracCamY = cam.y - floorCamY;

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
      } else if (promptTarget?.kind === 'sink') {
        highlightBox = { box: KITCHEN_PROPS.sink.footprint, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'dining_table') {
        highlightBox = { box: KITCHEN_PROPS.diningTable, color: '#fbbf24' };
      } else if (promptTarget?.kind === 'fishing_board') {
        highlightBox = { box: FISHING_BOARD_PROP.footprint, color: '#fde047' };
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
        highlightBox = { box: FISH_POND_PROP.waterBounds, color: '#2dd4bf' };
      } else if (promptTarget?.kind === 'rooftop_lift') {
        highlightBox = { box: APARTMENT_PORTALS.rooftopLift.footprint, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'apartment_lift') {
        highlightBox = { box: ROOFTOP_PROPS.elevator.footprint, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'whiteboard') {
        highlightBox = { box: LOUNGE_SOCIAL_PROPS.whiteboard.footprint, color: '#f472b6' };
      } else if (promptTarget?.kind === 'mading') {
        highlightBox = { box: LOUNGE_SOCIAL_PROPS.mading.footprint, color: '#fde047' };
      } else if (promptTarget?.kind === 'wheel') {
        highlightBox = { box: LOUNGE_SOCIAL_PROPS.wheel.footprint, color: '#c084fc' };
      } else if (promptTarget?.kind === 'photo_frame') {
        highlightBox = { box: LOUNGE_SOCIAL_PROPS.photoFrame.footprint, color: '#fbbf24' };
      } else if (promptTarget?.kind === 'cinema') {
        highlightBox = { box: ROOFTOP_PROPS.cinema.footprint, color: '#818cf8' };
      } else if (promptTarget?.kind === 'telescope') {
        highlightBox = { box: ROOFTOP_PROPS.telescope.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'bbq') {
        highlightBox = { box: ROOFTOP_PROPS.bbq.footprint, color: '#fb923c' };
      } else if (promptTarget?.kind === 'street_gate') {
        highlightBox = { box: APARTMENT_PORTALS.streetGate.portalPad, color: '#fbbf24' };
      } else if (promptTarget?.kind === 'apartment_gate') {
        highlightBox = { box: STREET_PROPS.apartmentGate.portalPad, color: '#f59e0b' };
      } else if (promptTarget?.kind === 'shipping_bin') {
        highlightBox = { box: SHIPPING_BIN_PROP.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'street_shipping_bin') {
        highlightBox = { box: STREET_PROPS.shippingBin.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'cafe_shop') {
        highlightBox = { box: STREET_PROPS.cafeShop.footprint, color: '#fb923c' };
      } else if (promptTarget?.kind === 'minimarket_shop') {
        highlightBox = { box: STREET_PROPS.minimarket.footprint, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'claw_machine') {
        highlightBox = { box: STREET_PROPS.clawMachine.footprint, color: '#f472b6' };
      } else if (promptTarget?.kind === 'room_aquarium') {
        const aq = ROOM_DECOR_ANCHORS[promptTarget.id].aquarium;
        highlightBox = {
          box: { minX: aq.gx - 0.55, maxX: aq.gx + 0.55, minY: aq.gy - 0.4, maxY: aq.gy + 0.4 },
          color: '#38bdf8',
        };
      } else if (promptTarget?.kind === 'street_forest_bus') {
        highlightBox = { box: STREET_PROPS.forestBusStop.portalPad, color: '#22c55e' };
      } else if (promptTarget?.kind === 'street_beach_bus') {
        highlightBox = { box: STREET_PROPS.beachBusStop.portalPad, color: '#06b6d4' };
      } else if (promptTarget?.kind === 'beach_street_bus') {
        highlightBox = { box: BEACH_PROPS.streetBusStop.portalPad, color: '#fb923c' };
      } else if (promptTarget?.kind === 'forest_street_bus') {
        highlightBox = { box: FOREST_PROPS.streetBusStop.portalPad, color: '#fb923c' };
      } else if (promptTarget?.kind === 'beach_shipping_bin') {
        highlightBox = { box: BEACH_PROPS.shippingBin.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'beach_pier_fish') {
        highlightBox = { box: BEACH_PROPS.pier.bounds, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'beach_boat') {
        const bp = boatRenderPosRef.current;
        highlightBox = {
          box: { minX: bp.gx - 1.25, maxX: bp.gx + 1.25, minY: bp.gy - 0.95, maxY: bp.gy + 0.95 },
          color: '#fde047',
        };
      } else if (promptTarget?.kind === 'forest_tent') {
        const t = FOREST_TENT_BY_ID[promptTarget.id];
        if (t) highlightBox = { box: t.footprint, color: '#fb923c' };
      } else if (promptTarget?.kind === 'forest_forage') {
        const sp = natureRef.current?.forageSpots.find((f) => f.id === promptTarget.id);
        if (sp) {
          highlightBox = {
            box: { minX: sp.gx - 0.5, maxX: sp.gx + 0.5, minY: sp.gy - 0.5, maxY: sp.gy + 0.5 },
            color: '#4ade80',
          };
        }
      } else if (promptTarget?.kind === 'street_night_market') {
        highlightBox = { box: STREET_PROPS.nightMarketGate.portalPad, color: promptTarget.color };
      } else if (promptTarget?.kind === 'night_market_exit') {
        highlightBox = { box: NIGHT_MARKET_PROPS.exitGate.portalPad, color: '#fb923c' };
      } else if (promptTarget?.kind === 'nm_snacks') {
        highlightBox = { box: NIGHT_MARKET_PROPS.snackStall.footprint, color: '#f97316' };
      } else if (promptTarget?.kind === 'nm_ringtoss') {
        highlightBox = { box: NIGHT_MARKET_PROPS.ringTossStall.footprint, color: '#fde047' };
      } else if (promptTarget?.kind === 'nm_fireworks') {
        highlightBox = { box: NIGHT_MARKET_PROPS.fireworksStall.footprint, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'nm_carousel') {
        const c = NIGHT_MARKET_PROPS.carousel;
        highlightBox = {
          box: { minX: c.cx - 2.0, maxX: c.cx + 2.0, minY: c.cy - 2.0, maxY: c.cy + 2.0 },
          color: '#f472b6',
        };
      } else if (promptTarget?.kind === 'forest_cave_crevice') {
        highlightBox = { box: FOREST_PROPS.secretCaveCrevice.footprint, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'cave_exit') {
        highlightBox = { box: CAVE_PROPS.exitPortal.portalPad, color: '#fbbf24' };
      } else if (promptTarget?.kind === 'cave_pool_fish') {
        highlightBox = { box: CAVE_PROPS.undergroundPool.waterBounds, color: '#38bdf8' };
      } else if (promptTarget?.kind === 'hide_seek_bell') {
        highlightBox = { box: LOUNGE_SOCIAL_PROPS.hideSeekBell.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'race_board_street') {
        highlightBox = { box: STREET_PROPS.raceStartBoard.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'race_board_beach') {
        highlightBox = { box: BEACH_PROPS.raceStartBoard.footprint, color: '#facc15' };
      } else if (promptTarget?.kind === 'word_chain_lounge') {
        highlightBox = { box: LOUNGE_SOCIAL_PROPS.wordChainTable.footprint, color: '#f97316' };
      } else if (promptTarget?.kind === 'word_chain_cafe') {
        highlightBox = { box: STREET_PROPS.wordChainTable.footprint, color: '#f97316' };
      }

      // 4. Render World
      const dCanvas = displayCanvasRef.current;
      const stageW = dCanvas?.clientWidth ?? 0;
      const stageH = dCanvas?.clientHeight ?? 0;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const displayW = stageW > 0 ? Math.round(stageW * dpr) : cam.w;
      const displayH = stageH > 0 ? Math.round(stageH * dpr) : cam.h;

      const offW = cam.w + 2;
      const offH = cam.h + 2;
      const rawScale = displayW / cam.w;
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

      const raceOverlay: ActiveRaceOverlay | null =
        localRaceHudRef.current &&
        localRaceHudRef.current.trackId === selfZoneIdRef.current &&
        selfPlayer
          ? {
              nextCheckpointIndex: localRaceHudRef.current.nextCheckpointIndex,
              selfGx: selfPlayer.renderGx,
              selfGy: selfPlayer.renderGy,
            }
          : null;

      const offCtx = offCanvas.getContext('2d')!;
      offCtx.setTransform(subScale, 0, 0, subScale, 0, 0);
      if (isRooftop) {
        renderRooftopWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
          socialRef.current?.pomodoro ?? null,
          atm,
          weatherRef.current,
          particles,
          highlightBox,
          clickMarkerRef.current,
          now,
          skyEffects
        );
      } else if (isStreet) {
        renderStreetWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
          currentSelfId,
          atm,
          weatherRef.current,
          particles,
          highlightBox,
          clickMarkerRef.current,
          now,
          nightMarketOpenRef.current,
          skyEffects,
          raceOverlay
        );
      } else if (isBeach) {
        renderBeachWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
          currentSelfId,
          {
            ...srvBoat,
            gx: boatRenderPosRef.current.gx,
            gy: boatRenderPosRef.current.gy,
          },
          biteSet,
          atm,
          weatherRef.current,
          particles,
          highlightBox,
          clickMarkerRef.current,
          now,
          skyEffects,
          raceOverlay
        );
      } else if (isForest) {
        renderForestWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
          currentSelfId,
          natureRef.current?.forageSpots ?? [],
          atm,
          weatherRef.current,
          particles,
          highlightBox,
          clickMarkerRef.current,
          now,
          skyEffects
        );
      } else if (isNightMarket) {
        renderNightMarketWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
          currentSelfId,
          atm,
          weatherRef.current,
          particles,
          skyEffects,
          highlightBox,
          clickMarkerRef.current,
          now
        );
      } else if (isCrystalCave) {
        renderCrystalCaveWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
          currentSelfId,
          biteSet,
          particles,
          highlightBox,
          clickMarkerRef.current,
          now
        );
      } else {
        renderApartmentWorldFrame(
          offCtx,
          floorCamX,
          floorCamY,
          offW,
          offH,
          activeZonePlayers,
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
          now,
          socialRef.current,
          economyRef.current,
          skyEffects
        );
      }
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

      // 5. Layer 5 In-World HTML Overlays (Anti-Collision Nametags, Bubbles, Emotes, +EXP Texts)
      const smoothOffsets = smoothOverlayOffsetYRef.current;

      if (stageW > 0 && stageH > 0) {
        const visibleLayoutItems: OverlayLayoutItem[] = [];
        const visibleElById = new Map<string, HTMLDivElement>();
        const hiddenEls: HTMLDivElement[] = [];
        const seenIds = new Set<string>();

        for (const p of map.values()) {
          const el = playerOverlayRefs.current.get(p.id);
          if (!el) continue;
          if ((p.zoneId ?? 'apartment') !== selfZoneIdRef.current) {
            hiddenEls.push(el);
            smoothOffsets.delete(p.id);
            continue;
          }
          seenIds.add(p.id);

          const sleeping = p.state === 'sleep';
          const swimming =
            !sleeping &&
            ((isApartment && (p.state === 'swim' || isInPoolWater(p.renderGx, p.renderGy))) ||
              (isBeach &&
                !p.seatId?.startsWith('beach_boat_') &&
                (p.state === 'swim' || isInBeachShallowWater(p.renderGx, p.renderGy))));
          const isoPt = gridToIso(p.renderGx, p.renderGy, sleeping ? 6 : swimming ? -4 : p.z);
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

          const edgePad = Math.min(maxHalfW + 8, stageW * 0.45);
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

        for (const id of smoothOffsets.keys()) {
          if (!seenIds.has(id)) smoothOffsets.delete(id);
        }

        const resolvedMap = resolveOverlayCollisions(visibleLayoutItems, 4, 5);
        const offsetLerp = Math.min(1, dt * 16);

        for (const el of hiddenEls) el.style.opacity = '0';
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

      for (const ft of floatingTextsRef.current) {
        const el = floatTextOverlayRefs.current.get(ft.id);
        if (!el) continue;
        const owner = map.get(ft.playerId);
        if (!owner) {
          el.style.opacity = '0';
          continue;
        }
        const progress = (now - ft.createdAt) / ft.durationMs;
        if (progress < 0 || progress > 1) {
          el.style.opacity = '0';
          continue;
        }
        const ownerIso = gridToIso(owner.renderGx, owner.renderGy, 0);
        const worldX = ownerIso.x;
        const worldY = ownerIso.y - SPRITE_HEIGHT - 10 - progress * 24;
        const leftPct = ((worldX - cam.x) / cam.w) * 100;
        const topPct = ((worldY - cam.y) / cam.h) * 100;
        const fade = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;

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
        } else if (promptTarget.kind === 'sink') {
          const ap = KITCHEN_PROPS.sink.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'dining_table') {
          const ap = KITCHEN_PROPS.diningPromptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'fishing_board') {
          const ap = FISHING_BOARD_PROP.promptAnchor;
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
        } else if (promptTarget.kind === 'rooftop_lift') {
          const ap = APARTMENT_PORTALS.rooftopLift.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'apartment_lift') {
          const ap = ROOFTOP_PROPS.elevator.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'whiteboard') {
          const ap = LOUNGE_SOCIAL_PROPS.whiteboard.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'mading') {
          const ap = LOUNGE_SOCIAL_PROPS.mading.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'wheel') {
          const ap = LOUNGE_SOCIAL_PROPS.wheel.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'photo_frame') {
          const ap = LOUNGE_SOCIAL_PROPS.photoFrame.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'cinema') {
          const ap = ROOFTOP_PROPS.cinema.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'telescope') {
          const ap = ROOFTOP_PROPS.telescope.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'bbq') {
          const ap = ROOFTOP_PROPS.bbq.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'street_gate') {
          const ap = APARTMENT_PORTALS.streetGate.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'apartment_gate') {
          const ap = STREET_PROPS.apartmentGate.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'shipping_bin') {
          const ap = SHIPPING_BIN_PROP.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'street_shipping_bin') {
          const ap = STREET_PROPS.shippingBin.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'cafe_shop') {
          const ap = STREET_PROPS.cafeShop.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'minimarket_shop') {
          const ap = STREET_PROPS.minimarket.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'claw_machine') {
          const ap = STREET_PROPS.clawMachine.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'room_aquarium') {
          const aq = ROOM_DECOR_ANCHORS[promptTarget.id].aquarium;
          anchor = gridToIso(aq.gx, aq.gy, 22);
        } else if (promptTarget.kind === 'room_decor' && selfPlayer) {
          anchor = gridToIso(selfPlayer.renderGx, selfPlayer.renderGy, 34);
        } else if (promptTarget.kind === 'street_forest_bus') {
          const ap = STREET_PROPS.forestBusStop.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'street_beach_bus') {
          const ap = STREET_PROPS.beachBusStop.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'beach_street_bus') {
          const ap = BEACH_PROPS.streetBusStop.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'forest_street_bus') {
          const ap = FOREST_PROPS.streetBusStop.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'beach_shipping_bin') {
          const ap = BEACH_PROPS.shippingBin.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'beach_pier_fish' && selfPlayer) {
          anchor = gridToIso(selfPlayer.renderGx, selfPlayer.renderGy, 36);
        } else if (promptTarget.kind === 'beach_boat') {
          anchor = gridToIso(boatRenderPosRef.current.gx, boatRenderPosRef.current.gy, 22);
        } else if (promptTarget.kind === 'forest_tent') {
          const t = FOREST_TENT_BY_ID[promptTarget.id];
          if (t) anchor = gridToIso(t.promptAnchor.gx, t.promptAnchor.gy, t.promptAnchor.gz);
        } else if (promptTarget.kind === 'forest_forage') {
          const sp = natureRef.current?.forageSpots.find((f) => f.id === promptTarget.id);
          if (sp) anchor = gridToIso(sp.gx, sp.gy, 20);
        } else if (promptTarget.kind === 'forest_firefly') {
          const c = getForestCritterPositions(now / 1000).find((x) => x.id === promptTarget.id);
          if (c) anchor = gridToIso(c.gx, c.gy, c.gz + 10);
        } else if (promptTarget.kind === 'street_night_market') {
          const ap = STREET_PROPS.nightMarketGate.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'night_market_exit') {
          const ap = NIGHT_MARKET_PROPS.exitGate.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'nm_snacks') {
          const ap = NIGHT_MARKET_PROPS.snackStall.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'nm_ringtoss') {
          const ap = NIGHT_MARKET_PROPS.ringTossStall.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'nm_fireworks') {
          const ap = NIGHT_MARKET_PROPS.fireworksStall.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'nm_carousel') {
          anchor = gridToIso(NIGHT_MARKET_PROPS.carousel.cx, NIGHT_MARKET_PROPS.carousel.cy, 44);
        } else if (promptTarget.kind === 'forest_cave_crevice') {
          const ap = FOREST_PROPS.secretCaveCrevice.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'cave_exit') {
          const ap = CAVE_PROPS.exitPortal.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'cave_pool_fish') {
          const ap = CAVE_PROPS.undergroundPool.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'hide_seek_bell') {
          const ap = LOUNGE_SOCIAL_PROPS.hideSeekBell.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'race_board_street') {
          const ap = STREET_PROPS.raceStartBoard.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'race_board_beach') {
          const ap = BEACH_PROPS.raceStartBoard.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'word_chain_lounge') {
          const ap = LOUNGE_SOCIAL_PROPS.wordChainTable.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'word_chain_cafe') {
          const ap = STREET_PROPS.wordChainTable.promptAnchor;
          anchor = gridToIso(ap.gx, ap.gy, ap.gz);
        } else if (promptTarget.kind === 'hide_seek_catch') {
          const targetP = map.get(promptTarget.id);
          if (targetP) anchor = gridToIso(targetP.renderGx, targetP.renderGy, 42);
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
    const self = selfIdRef.current ? renderPlayersRef.current.get(selfIdRef.current) : null;
    const isRoof = selfZoneIdRef.current === 'rooftop';
    const isSt = selfZoneIdRef.current === 'street';
    const isBch = selfZoneIdRef.current === 'beach';
    const isFor = selfZoneIdRef.current === 'forest';
    const isNm = selfZoneIdRef.current === 'night_market';
    const isCave = selfZoneIdRef.current === 'crystal_cave';

    if (self) {
      let bestFriend: RenderablePlayer | null = null;
      let bestFriendPx = 22;
      for (const other of renderPlayersRef.current.values()) {
        if (other.id === self.id) continue;
        if ((other.zoneId ?? 'apartment') !== selfZoneIdRef.current) continue;
        const gridDist = Math.hypot(self.renderGx - other.renderGx, self.renderGy - other.renderGy);
        if (!isAdmin && gridDist > 3.3) continue;
        const mid = gridToIso(other.renderGx, other.renderGy, 14);
        const d = Math.hypot(wx - mid.x, wy - mid.y);
        if (d < bestFriendPx) {
          bestFriendPx = d;
          bestFriend = other;
        }
      }
      if (bestFriend) {
        const hs = minigamesRef.current?.hideSeek;
        const canCatchNow = Boolean(
          hs?.active &&
            hs.phase === 'seeking' &&
            hs.seekerId === self.id &&
            hs.hiderIds.includes(bestFriend.id) &&
            !hs.foundIds.includes(bestFriend.id) &&
            Math.hypot(self.renderGx - bestFriend.renderGx, self.renderGy - bestFriend.renderGy) <= 2.6
        );
        if (canCatchNow) {
          return {
            kind: 'hide_seek_catch',
            id: bestFriend.id,
            nickname: bestFriend.nickname,
            label: `Tangkap ${bestFriend.nickname}!`,
            icon: '🖐️',
            color: '#ef4444',
          };
        }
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

    const { gx, gy } = isoToGrid(wx, wy);
    const inBox = (b: GridBox, pad = 0.16) =>
      gx >= b.minX - pad && gx <= b.maxX + pad && gy >= b.minY - pad && gy <= b.maxY + pad;

    if (isRoof) {
      if (inBox(ROOFTOP_PROPS.elevator.footprint, 0.35) || inBox(ROOFTOP_PROPS.elevator.portalPad, 0.12)) {
        return { kind: 'apartment_lift', id: 'apartment_lift', label: 'Turun ke Apartemen', icon: '🛗', color: '#38bdf8' };
      }
      if (inBox(ROOFTOP_PROPS.cinema.footprint, 0.35)) {
        return { kind: 'cinema', id: 'cinema', label: 'Timer Fokus Cinema', icon: '🎬', color: '#818cf8' };
      }
      if (inBox(ROOFTOP_PROPS.bbq.footprint, 0.28)) {
        return { kind: 'bbq', id: 'bbq', label: 'Panggang BBQ Rooftop', icon: '🔥', color: '#fb923c' };
      }
      if (inBox(ROOFTOP_PROPS.telescope.footprint, 0.3)) {
        return { kind: 'telescope', id: 'telescope', label: 'Lihat Langit & Bintang', icon: '🔭', color: '#facc15' };
      }
      return null;
    }

    if (isSt) {
      if (inBox(STREET_PROPS.apartmentGate.footprint, 0.35) || inBox(STREET_PROPS.apartmentGate.portalPad, 0.15)) {
        return { kind: 'apartment_gate', id: 'apartment_gate', label: 'Masuk ke Apartemen 🏠', icon: '🏠', color: '#f59e0b' };
      }
      if (inBox(STREET_PROPS.cafeShop.footprint, 0.35)) {
        return { kind: 'cafe_shop', id: 'cafe_shop', label: 'Kafe & Toko Dekorasi', icon: '☕', color: '#fb923c' };
      }
      if (inBox(STREET_PROPS.shippingBin.footprint, 0.3)) {
        return { kind: 'street_shipping_bin', id: 'street_shipping_bin', label: 'Kotak Jual (Shipping Bin)', icon: '📦', color: '#facc15' };
      }
      if (inBox(STREET_PROPS.minimarket.footprint, 0.35)) {
        return { kind: 'minimarket_shop', id: 'minimarket_shop', label: 'Minimarket 24 Jam', icon: '🏪', color: '#38bdf8' };
      }
      if (inBox(STREET_PROPS.clawMachine.footprint, 0.3)) {
        return { kind: 'claw_machine', id: 'claw_machine', label: 'Mesin Capit (25 🪙)', icon: '🕹️', color: '#f472b6' };
      }
      if (inBox(STREET_PROPS.forestBusStop.footprint, 0.35) || inBox(STREET_PROPS.forestBusStop.portalPad, 0.15)) {
        return { kind: 'street_forest_bus', id: 'street_forest_bus', label: 'Ke Hutan Pinus & Onsen 🌲', icon: '🚌', color: '#22c55e' };
      }
      if (inBox(STREET_PROPS.beachBusStop.footprint, 0.35) || inBox(STREET_PROPS.beachBusStop.portalPad, 0.15)) {
        return { kind: 'street_beach_bus', id: 'street_beach_bus', label: 'Ke Pantai & Dermaga 🏖️', icon: '🚌', color: '#06b6d4' };
      }
      if (
        inBox(STREET_PROPS.nightMarketGate.footprint, 0.35) ||
        inBox(STREET_PROPS.nightMarketGate.portalPad, 0.15)
      ) {
        return {
          kind: 'street_night_market',
          id: 'street_night_market',
          open: nightMarketOpenRef.current,
          label: nightMarketOpenRef.current
            ? 'Masuk Pasar Malam 🏮'
            : 'Pasar Malam (Buka 19:00 – 03:00)',
          icon: '🏮',
          color: nightMarketOpenRef.current ? '#f97316' : '#94a3b8',
        };
      }
      if (inBox(STREET_PROPS.raceStartBoard.footprint, 0.35)) {
        return {
          kind: 'race_board_street',
          id: 'race_board_street',
          label: 'Mulai Balap Skuter 🏁',
          icon: '🏁',
          color: '#facc15',
        };
      }
      if (inBox(STREET_PROPS.wordChainTable.footprint, 0.25)) {
        return {
          kind: 'word_chain_cafe',
          id: 'word_chain_cafe',
          label: 'Sambung Kata Bom 💣',
          icon: '💣',
          color: '#f97316',
        };
      }
      return null;
    }

    if (isBch) {
      if (inBox(BEACH_PROPS.streetBusStop.footprint, 0.35) || inBox(BEACH_PROPS.streetBusStop.portalPad, 0.15)) {
        return { kind: 'beach_street_bus', id: 'beach_street_bus', label: 'Kembali ke Jalan Kompleks 🚌', icon: '🚌', color: '#fb923c' };
      }
      if (inBox(BEACH_PROPS.shippingBin.footprint, 0.3)) {
        return { kind: 'beach_shipping_bin', id: 'beach_shipping_bin', label: 'Kotak Jual Pantai (Shipping Bin)', icon: '📦', color: '#facc15' };
      }
      if (inBox(BEACH_PROPS.raceStartBoard.footprint, 0.35)) {
        return {
          kind: 'race_board_beach',
          id: 'race_board_beach',
          label: 'Mulai Balap Pantai 🏁',
          icon: '🏁',
          color: '#facc15',
        };
      }
      const bPos = boatRenderPosRef.current;
      const bMid = gridToIso(bPos.gx, bPos.gy, 2);
      if (Math.hypot(wx - bMid.x, wy - bMid.y) <= 28) {
        const occ = (natureRef.current?.boat.seats ?? []).filter(Boolean).length;
        return { kind: 'beach_boat', id: 'beach_boat', label: `Naik Rakit Kayu (${occ}/4)`, icon: '🛶', color: '#fde047' };
      }
      if (inBox(BEACH_PROPS.pier.bounds, 0.12) && gy >= 16.0) {
        return {
          kind: 'beach_pier_fish',
          id: 'beach_pier_fish',
          phase: fishingPhaseRef.current,
          label: fishingPhaseRef.current === 'bite' ? 'Tarik Ikan Laut! 🐟' : 'Mancing Laut 🎣',
          icon: fishingPhaseRef.current === 'bite' ? '🐟' : '🎣',
          color: '#38bdf8',
        };
      }
      return null;
    }

    if (isFor) {
      if (inBox(FOREST_PROPS.streetBusStop.footprint, 0.35) || inBox(FOREST_PROPS.streetBusStop.portalPad, 0.15)) {
        return { kind: 'forest_street_bus', id: 'forest_street_bus', label: 'Kembali ke Jalan Kompleks 🚌', icon: '🚌', color: '#fb923c' };
      }
      if (
        inBox(FOREST_PROPS.secretCaveCrevice.footprint, 0.35) ||
        inBox(FOREST_PROPS.secretCaveCrevice.portalPad, 0.12)
      ) {
        return {
          kind: 'forest_cave_crevice',
          id: 'forest_cave_crevice',
          label: 'Masuk Celah Batu Bercahaya 💎',
          icon: '💎',
          color: '#38bdf8',
        };
      }
      if (atmosphereRef.current.outdoorLampsOn) {
        for (const c of getForestCritterPositions(performance.now() / 1000)) {
          const cp = gridToIso(c.gx, c.gy, c.gz);
          if (Math.hypot(wx - cp.x, wy - cp.y) <= 18) {
            return { kind: 'forest_firefly', id: c.id, label: 'Tangkap Kunang-Kunang ✨', icon: '✨', color: '#bef264' };
          }
        }
      }
      for (const sp of natureRef.current?.forageSpots ?? []) {
        if (sp.picked) continue;
        const fp = gridToIso(sp.gx, sp.gy, 5);
        if (Math.hypot(wx - fp.x, wy - fp.y) <= 18) {
          const im = ITEM_CATALOG[sp.itemId];
          return {
            kind: 'forest_forage',
            id: sp.id,
            label: `Petik ${im?.name ?? 'Bahan Liar'}`,
            icon: im?.icon ?? '🍄',
            color: '#4ade80',
          };
        }
      }
      const tent = findForestTentAtGrid(gx, gy);
      if (tent) {
        const isMyTent = self?.state === 'sleep' && self.seatId === tent.id;
        return {
          kind: 'forest_tent',
          id: tent.id,
          label: isMyTent ? 'Bangun dari Tenda' : `Tidur di ${tent.label}`,
          icon: isMyTent ? '☀️' : '⛺',
          color: '#fb923c',
          isWake: isMyTent,
        };
      }
      return null;
    }

    if (isNm) {
      if (
        inBox(NIGHT_MARKET_PROPS.exitGate.footprint, 0.35) ||
        inBox(NIGHT_MARKET_PROPS.exitGate.portalPad, 0.15)
      ) {
        return {
          kind: 'night_market_exit',
          id: 'night_market_exit',
          label: 'Keluar ke Jalan Kompleks 🚪',
          icon: '🚪',
          color: '#fb923c',
        };
      }
      if (inBox(NIGHT_MARKET_PROPS.snackStall.footprint, 0.35)) {
        return {
          kind: 'nm_snacks',
          id: 'nm_snacks',
          label: 'Gerobak Jajanan Pasar Malam',
          icon: '🍢',
          color: '#f97316',
        };
      }
      if (inBox(NIGHT_MARKET_PROPS.ringTossStall.footprint, 0.35)) {
        return {
          kind: 'nm_ringtoss',
          id: 'nm_ringtoss',
          label: 'Stand Lempar Gelang (15 🪙)',
          icon: '🎯',
          color: '#fde047',
        };
      }
      if (inBox(NIGHT_MARKET_PROPS.fireworksStall.footprint, 0.35)) {
        return {
          kind: 'nm_fireworks',
          id: 'nm_fireworks',
          label: 'Penjual Kembang Api & Lentera',
          icon: '🎆',
          color: '#38bdf8',
        };
      }
      const cMid = gridToIso(NIGHT_MARKET_PROPS.carousel.cx, NIGHT_MARKET_PROPS.carousel.cy, 12);
      if (
        Math.hypot(wx - cMid.x, wy - cMid.y) <= 34 ||
        Math.hypot(gx - NIGHT_MARKET_PROPS.carousel.cx, gy - NIGHT_MARKET_PROPS.carousel.cy) <= 2.2
      ) {
        return {
          kind: 'nm_carousel',
          id: 'nm_carousel',
          label: 'Naik Komidi Putar Mini 🎠',
          icon: '🎠',
          color: '#f472b6',
        };
      }
      return null;
    }

    if (isCave) {
      if (
        inBox(CAVE_PROPS.exitPortal.footprint, 0.35) ||
        inBox(CAVE_PROPS.exitPortal.portalPad, 0.15)
      ) {
        return {
          kind: 'cave_exit',
          id: 'cave_exit',
          label: 'Keluar ke Hutan Pinus 🌲',
          icon: '🚪',
          color: '#fbbf24',
        };
      }
      if (inBox(CAVE_PROPS.undergroundPool.waterBounds, 0.25)) {
        return {
          kind: 'cave_pool_fish',
          id: 'cave_pool_fish',
          phase: fishingPhaseRef.current,
          label:
            fishingPhaseRef.current === 'bite'
              ? 'Tarik Spesies Gua! 💎'
              : 'Mancing di Kolam Bawah Tanah 💎',
          icon: fishingPhaseRef.current === 'bite' ? '💎' : '🎣',
          color: '#38bdf8',
        };
      }
      return null;
    }

    // Gerbang Selatan -> Jalan Kompleks & Kotak Jual Apartemen + Akuarium Kamar
    if (inBox(APARTMENT_PORTALS.streetGate.footprint, 0.35) || inBox(APARTMENT_PORTALS.streetGate.portalPad, 0.12)) {
      return { kind: 'street_gate', id: 'street_gate', label: 'Keluar ke Jalan & Kafe 🛣️', icon: '🛣️', color: '#fbbf24' };
    }
    if (inBox(SHIPPING_BIN_PROP.footprint, 0.3)) {
      return { kind: 'shipping_bin', id: 'shipping_bin', label: 'Kotak Jual (Shipping Bin)', icon: '📦', color: '#facc15' };
    }
    for (const sl of SLOT_LIST) {
      if (economyRef.current?.roomDecor?.[sl.id]?.aquarium !== 'akuarium') continue;
      const aq = ROOM_DECOR_ANCHORS[sl.id].aquarium;
      const aqMid = gridToIso(aq.gx, aq.gy, 12);
      if (Math.hypot(wx - aqMid.x, wy - aqMid.y) <= 18) {
        return {
          kind: 'room_aquarium',
          id: sl.id,
          label: `Lihat Akuarium ${SLOTS[sl.id].name}`,
          icon: '🐠',
          color: '#38bdf8',
        };
      }
    }

    // Properti Lift Rooftop & 4 Objek Sosial Ruang Tengah (Apartemen)
    const liftMid = gridToIso(23.0, 10.4, 15);
    if (Math.hypot(wx - liftMid.x, wy - liftMid.y) <= 22 || inBox(APARTMENT_PORTALS.rooftopLift.footprint, 0.25)) {
      return { kind: 'rooftop_lift', id: 'rooftop_lift', label: 'Naik ke Rooftop 🌃', icon: '🛗', color: '#38bdf8' };
    }
    const wbMid = gridToIso(16.95, 10.3, 15);
    if (Math.hypot(wx - wbMid.x, wy - wbMid.y) <= 22 || inBox(LOUNGE_SOCIAL_PROPS.whiteboard.footprint, 0.25)) {
      return { kind: 'whiteboard', id: 'whiteboard', label: 'Whiteboard Coret-Coret', icon: '🎨', color: '#f472b6' };
    }
    const madMid = gridToIso(28.95, 10.3, 15);
    if (Math.hypot(wx - madMid.x, wy - madMid.y) <= 22 || inBox(LOUNGE_SOCIAL_PROPS.mading.footprint, 0.25)) {
      return { kind: 'mading', id: 'mading', label: 'Papan Mading', icon: '📌', color: '#fde047' };
    }
    const wcMid = gridToIso(20.1, 15.75, 14);
    if (Math.hypot(wx - wcMid.x, wy - wcMid.y) <= 18 || inBox(LOUNGE_SOCIAL_PROPS.wordChainTable.footprint, 0.16)) {
      return { kind: 'word_chain_lounge', id: 'word_chain_lounge', label: 'Sambung Kata Bom 💣', icon: '💣', color: '#f97316' };
    }
    const whMid = gridToIso(22.9, 15.75, 15);
    if (Math.hypot(wx - whMid.x, wy - whMid.y) <= 18 || inBox(LOUNGE_SOCIAL_PROPS.wheel.footprint, 0.16)) {
      return { kind: 'wheel', id: 'wheel', label: 'Spin the Wheel', icon: '🎡', color: '#c084fc' };
    }
    const pfMid = gridToIso(34.65, 15.0, 17);
    if (Math.hypot(wx - pfMid.x, wy - pfMid.y) <= 20 || inBox(LOUNGE_SOCIAL_PROPS.photoFrame.footprint, 0.25)) {
      return { kind: 'photo_frame', id: 'photo_frame', label: 'Bingkai Foto Ruang Tengah', icon: '🖼️', color: '#fbbf24' };
    }
    const hsMid = gridToIso(32.3, 12.2, 14);
    if (Math.hypot(wx - hsMid.x, wy - hsMid.y) <= 18 || inBox(LOUNGE_SOCIAL_PROPS.hideSeekBell.footprint, 0.28)) {
      return { kind: 'hide_seek_bell', id: 'hide_seek_bell', label: 'Lonceng Petak Umpet 🙈', icon: '🔔', color: '#facc15' };
    }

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

    const radioMid = gridToIso(
      RADIO_PROP.promptAnchor.gx,
      RADIO_PROP.promptAnchor.gy,
      RADIO_PROP.promptAnchor.gz * 0.55
    );
    if (Math.hypot(wx - radioMid.x, wy - radioMid.y) <= 18) {
      return { kind: 'radio', id: 'radio', label: 'Radio & Cuaca', icon: '📻', color: '#fde047' };
    }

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

    if (isRadioAtGrid(gx, gy)) {
      return { kind: 'radio', id: 'radio', label: 'Radio & Cuaca', icon: '📻', color: '#fde047' };
    }

    if (inBox(KITCHEN_PROPS.fridge.footprint, 0.25)) {
      return { kind: 'fridge', id: 'fridge', label: 'Buka Kulkas', icon: '🧊', color: '#86efac' };
    }
    if (inBox(KITCHEN_PROPS.stove.footprint, 0.22)) {
      return { kind: 'stove', id: 'stove', label: 'Masak', icon: '🍳', color: '#fbbf24' };
    }
    if (inBox(KITCHEN_PROPS.sink.footprint, 0.22)) {
      return { kind: 'sink', id: 'sink', label: 'Cuci Tangan / Bereskan Piring', icon: '🧼', color: '#38bdf8' };
    }
    if (inBox(KITCHEN_PROPS.diningTable, 0.18)) {
      const slots = coLivingRef.current?.diningTable ?? [];
      const heldMeta = self?.heldItem ? ITEM_CATALOG[self.heldItem] : null;
      const hasFree = slots.some((s) => !s.dishId);
      const edibleSlot = slots.find((s) => s.dishId && s.portionsLeft > 0);
      if (heldMeta?.isCookedDish && hasFree) {
        return {
          kind: 'dining_table',
          id: 'dining_table',
          action: 'place',
          recipeId: self!.heldItem as TableDishId,
          label: `Taruh ${heldMeta.name} di Meja`,
          icon: '🍲',
          color: '#fbbf24',
        };
      }
      if (edibleSlot && edibleSlot.dishId) {
        const dishName =
          ITEM_CATALOG[edibleSlot.dishId]?.name ??
          RECIPE_BY_ID[edibleSlot.dishId as RecipeId]?.name ??
          'dari Meja';
        return {
          kind: 'dining_table',
          id: 'dining_table',
          action: 'eat',
          slotIndex: edibleSlot.slotIndex,
          label: `Makan ${dishName}`,
          icon: '🍽️',
          color: '#fbbf24',
        };
      }
    }
    if (inBox(FISHING_BOARD_PROP.footprint, 0.35)) {
      return {
        kind: 'fishing_board',
        id: 'fishing_board',
        label: 'Papan Rekor Mancing',
        icon: '🏆',
        color: '#fde047',
      };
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
    if (inBox(FISH_POND_PROP.waterBounds, 0.15)) {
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

    const picked = pickHoverTargetAtWorld(pt.wx, pt.wy);
    if (picked) {
      executeContextTarget(picked);
      return;
    }

    // Klik lantai kosong menutup popover/menu terbuka (Single Active UI Manager)
    if (activeOverlay !== 'none') {
      onCloseOverlayRef.current();
    }

    const { gx, gy } = isoToGrid(pt.wx, pt.wy);
    const isRoof = selfZoneIdRef.current === 'rooftop';
    const isSt = selfZoneIdRef.current === 'street';
    const isBch = selfZoneIdRef.current === 'beach';
    const isFor = selfZoneIdRef.current === 'forest';
    const isNm = selfZoneIdRef.current === 'night_market';
    const isCave = selfZoneIdRef.current === 'crystal_cave';
    const pathFinder = isRoof
      ? findRooftopAStarPath
      : isSt
        ? findStreetAStarPath
        : isBch
          ? findBeachAStarPath
          : isFor
            ? findForestAStarPath
            : isNm
              ? findNightMarketAStarPath
              : isCave
                ? findCaveAStarPath
                : findAStarPath;

    const spot = isRoof
      ? findRooftopClickableSpotAtGrid(gx, gy)
      : isSt
        ? findStreetClickableSpotAtGrid(gx, gy)
        : isBch
          ? findBeachClickableSpotAtGrid(gx, gy)
          : isFor
            ? findForestClickableSpotAtGrid(gx, gy)
            : isNm
              ? findNightMarketClickableSpotAtGrid(gx, gy, performance.now() / 1000)
              : isCave
                ? findCaveClickableSpotAtGrid(gx, gy)
                : findClickableSpotAtGrid(gx, gy);
    if (spot) {
      if (self.seatId === spot.id) return;
      let occupied = false;
      for (const other of renderPlayersRef.current.values()) {
        if (other.id === self.id || (other.zoneId ?? 'apartment') !== selfZoneIdRef.current) continue;
        if (
          other.seatId === spot.id ||
          Math.hypot(other.renderGx - spot.seat.gx, other.renderGy - spot.seat.gy) < 0.52
        ) {
          occupied = true;
          break;
        }
      }
      if (occupied) return;

      ensureReadyToWalk(self);
      const path = pathFinder(self.renderGx, self.renderGy, spot.seat.gx, spot.seat.gy);
      if (path.length > 0) {
        walkPlanRef.current = {
          waypoints: path,
          arrivalMode: spot.mode,
          arrivalDirection: spot.seat.direction,
          arrivalSeatId: spot.id,
        };
        clickMarkerRef.current = {
          gx: spot.seat.gx,
          gy: spot.seat.gy,
          createdAt: performance.now(),
        };
        return;
      }
    }

    ensureReadyToWalk(self);
    const tx = Math.round(gx * 100) / 100;
    const ty = Math.round(gy * 100) / 100;
    const path = pathFinder(self.renderGx, self.renderGy, tx, ty);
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

  void BED_LIST;

  const selfPlayerState = players.find((p) => p.id === selfId) ?? null;
  const socialTargetPlayer =
    activeOverlay === 'playerMenu' && socialMenuAnchor
      ? players.find((p) => p.id === socialMenuAnchor.playerId) ?? null
      : null;
  const socialDist =
    selfPlayerState && socialTargetPlayer
      ? Math.hypot(
          selfPlayerState.x - socialTargetPlayer.x,
          selfPlayerState.y - socialTargetPlayer.y
        )
      : 99;
  const socialInRange = socialDist <= 3.4;
  const socialInPool = Boolean(
    (selfPlayerState &&
      ((selfZoneId === 'apartment' && isInPoolWater(selfPlayerState.x, selfPlayerState.y)) ||
        (selfZoneId === 'beach' && isInBeachShallowWater(selfPlayerState.x, selfPlayerState.y)))) ||
      (socialTargetPlayer &&
        ((selfZoneId === 'apartment' &&
          isInPoolWater(socialTargetPlayer.x, socialTargetPlayer.y)) ||
          (selfZoneId === 'beach' &&
            isInBeachShallowWater(socialTargetPlayer.x, socialTargetPlayer.y))))
  );
  const hasAnyItemToGive = inventory.length > 0;
  const hasAnyFoodToFeed = inventory.some((i) => {
    const m = ITEM_CATALOG[i.itemId];
    return Boolean(m && (m.edible || m.isRawFish));
  });

  return (
    <main
      ref={viewportRef}
      className={`canvas-stage-full ${touchMode ? 'touch-stage' : ''}`}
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
        aria-label="Kompleks Apartemen 8 Kamar Co-Living & Mini-Farm 2.5D"
      />

      {/* LAYER 5: IN-WORLD HTML OVERLAYS (Nametag Anti-Overlap, Chat Bubbles, Emotes, +EXP Texts) */}
      <div className="world-html-overlay" aria-hidden="true">
        {activePrompt && activeOverlay === 'none' && (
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
          const isSelf = p.id === selfId;
          const isSleeping = p.state === 'sleep';
          const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
          const pIsAdmin = p.avatar.slot === 'ilkom_1';
          const hs = minigames?.hideSeek;
          const isCaughtInHideSeek = Boolean(hs?.active && hs.foundIds.includes(p.id));
          const hideNametagNow = Boolean(hs?.active && !isCaughtInHideSeek);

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
                  style={bubble.accentColor ? { borderColor: bubble.accentColor } : undefined}
                >
                  {bubble.message}
                </div>
              )}

              {giftStatus && !bubble && !hideNametagNow && (
                <div
                  className="pixel-chat-bubble interaction gift-status-pill"
                  style={{ borderColor: giftStatus.color }}
                >
                  {giftStatus.statusText}{' '}
                  <small className="gift-from">({giftStatus.fromNickname})</small>
                </div>
              )}

              {!hideNametagNow && (
                <div
                  className={`player-nametag ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                >
                  {p.isSpeaking && (
                    <span className="nametag-mic-dot" title="Sedang berbicara">
                      🎙️
                    </span>
                  )}
                  <span
                    className="hud-major-badge tiny"
                    style={{
                      color: slotMeta.color,
                      backgroundColor: slotMeta.bg,
                      borderColor: slotMeta.color,
                    }}
                  >
                    {pIsAdmin ? '👑 ' : ''}
                    {slotMeta.badge}
                  </span>
                  <span className="nametag-text">{p.nickname}</span>
                  <span className="nametag-level">Lv.{p.level ?? 1}</span>
                  {isCaughtInHideSeek && <span className="nametag-caught-badge">👀</span>}
                  {p.heldItem && !isSleeping && (
                    <span className="nametag-held-sprite">
                      <PixelItemIcon itemId={p.heldItem} size={13} />
                    </span>
                  )}
                  {isSleeping && <span className="nametag-sleep">💤</span>}
                </div>
              )}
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

        {floatingTexts.map((ft) => (
          <div
            key={ft.id}
            ref={(el) => {
              if (el) floatTextOverlayRefs.current.set(ft.id, el);
              else floatTextOverlayRefs.current.delete(ft.id);
            }}
            className="floating-world-text-overlay"
            style={{ color: ft.color }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* MENU INTERAKSI CEPAT ANTAR-PEMAIN (Viewport-Clamped, Anti-Terpotong 4 Tepi!) */}
      {socialTargetPlayer && (
        <div
          ref={socialMenuRef}
          data-hud-zone="player-menu"
          className="inworld-player-menu"
          style={
            clampedMenuPos
              ? { left: `${clampedMenuPos.left}px`, top: `${clampedMenuPos.top}px`, opacity: 1 }
              : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)', opacity: 0 }
          }
          role="dialog"
          aria-label={`Interaksi dengan ${socialTargetPlayer.nickname}`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="inworld-menu-head">
            <span className="ellipsis-text">
              🤝 {socialTargetPlayer.nickname} (Lv.{socialTargetPlayer.level ?? 1})
            </span>
            <button
              type="button"
              className="ui-btn ui-btn-ghost modal-close-btn tiny-close"
              onClick={onCloseOverlay}
              aria-label="Tutup menu interaksi"
            >
              ✕
            </button>
          </div>
          <div className="inworld-menu-actions">
            {socialInRange && (
              <>
                <button
                  type="button"
                  className="ui-btn ui-btn-secondary compact"
                  onClick={() => {
                    onTriggerSocial('highfive', socialTargetPlayer.id);
                    onCloseOverlay();
                  }}
                >
                  👋 Tos
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-secondary compact"
                  onClick={() => {
                    onTriggerSocial('poke', socialTargetPlayer.id);
                    onCloseOverlay();
                  }}
                >
                  👉 Colek
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-secondary compact"
                  onClick={() => {
                    onTriggerSocial('headpat', socialTargetPlayer.id);
                    onCloseOverlay();
                  }}
                >
                  💆 Headpat
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-secondary compact"
                  onClick={() => {
                    onTriggerSocial(socialInPool ? 'splash' : 'pillow', socialTargetPlayer.id);
                    onCloseOverlay();
                  }}
                >
                  {socialInPool ? '💦 Ciprat Air' : '🛏️ Lempar Bantal'}
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-accent compact"
                  onClick={() => {
                    onChallengeRps(socialTargetPlayer.id);
                    onCloseOverlay();
                  }}
                >
                  ✊✌️🖐️ Ajak Suit
                </button>
                <button
                  type="button"
                  disabled={!hasAnyItemToGive}
                  className={`ui-btn compact ${hasAnyItemToGive ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                  onClick={() => {
                    onOpenSocialItemPicker('give', {
                      id: socialTargetPlayer.id,
                      nickname: socialTargetPlayer.nickname,
                    });
                  }}
                >
                  🎁 Beri Item
                </button>
                <button
                  type="button"
                  disabled={!hasAnyFoodToFeed}
                  className={`ui-btn compact ${hasAnyFoodToFeed ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                  onClick={() => {
                    onOpenSocialItemPicker('feed', {
                      id: socialTargetPlayer.id,
                      nickname: socialTargetPlayer.nickname,
                    });
                  }}
                >
                  🍽️ Beri Makan
                </button>
              </>
            )}

            {isAdmin && socialTargetPlayer.id !== selfId && (
              <button
                type="button"
                className="ui-btn ui-btn-danger compact"
                onClick={() => {
                  onAdminKick(socialTargetPlayer.id);
                  onCloseOverlay();
                }}
              >
                👑 🚪 Kick
              </button>
            )}
          </div>
        </div>
      )}

      {/* Layar Gelap 15 Detik Khusus Pencari Petak Umpet */}
      {isSeekerBlindfolded && (
        <div className="hideseek-blindfold-overlay" role="status">
          <div className="hideseek-blindfold-card">
            <div className="hideseek-blindfold-icon">🙈</div>
            <h2>Kamu adalah PENCARI!</h2>
            <p>Tutup mata dulu sementara teman-temanmu bersembunyi...</p>
            <div className="hideseek-blindfold-timer">{blindfoldSecs}</div>
          </div>
        </div>
      )}

      {/* Hitung Mundur 3-2-1-GO! Balap Skuter */}
      {raceSplash && (
        <div className="race-countdown-splash" role="status">
          <span>{raceSplash}</span>
        </div>
      )}

      {/* Animasi Transisi Fajar Skip ke Pagi (~2.5 detik) */}
      {morningSkipBanner && (
        <div className="morning-skip-overlay" role="status">
          <div className="morning-skip-card">
            <div className="morning-skip-sun">☀️</div>
            <h2>Selamat Pagi!</h2>
            <p>Hari ke-{morningSkipBanner.gameDay} • Semua penghuni mendapat +20 EXP ✨</p>
          </div>
        </div>
      )}
    </main>
  );
}
