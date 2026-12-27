import {
  APARTMENT_PORTALS,
  BED_LIST,
  BED_SPOTS,
  CAMPFIRE_POS,
  COOP_PROPS,
  CROP_DEFS,
  DINING_PLATE_SLOTS,
  FISH_POND_PROP,
  FISHING_BOARD_PROP,
  GARDEN_PLOTS,
  INDOOR_ROOM_IDS,
  isInPoolWater,
  KITCHEN_PROPS,
  LOUNGE_SOCIAL_PROPS,
  MAP_ZONES,
  POOL_WATER_BOUNDS,
  RADIO_PROP,
  ROOM_DECOR_ANCHORS,
  SHIPPING_BIN_PROP,
  SHOWER_BOOTHS,
  SLOT_LIST,
  SLOTS,
  SPRITE_HEIGHT,
  SPRITE_WIDTH,
  TILE_H,
  TILE_W,
  WALL_SEGMENTS,
  WHITEBOARD_H,
  WHITEBOARD_HEX_BY_CODE,
  WHITEBOARD_W,
} from '../config/roomLayout';
import type {
  ActiveInteraction,
  BedSpot,
  CatState,
  ChickenState,
  CoLivingState,
  DecorAnchorId,
  DecorItemId,
  EconomyWorldState,
  GardenPlotState,
  GridBox,
  MapZoneId,
  PlayerState,
  SlotId,
  SocialWorldState,
  WeatherMode,
} from '../types';
import { CAT_SPRITE_SIZE, getCatSpriteFrame } from './catSprite';
import { CHICKEN_SPRITE_SIZE, getChickenSpriteFrame } from './chickenSprite';
import { getChibiSpriteProvider } from './chibiSprite';
import type { DayNightAtmosphere } from './dayNight';
import {
  drawIsoBox,
  drawIsoPrism,
  drawIsoWallPanel,
  drawPixelLine,
  fillCrispPolygon,
  gridToIso,
  ISO_OUTLINE,
  isoToGrid,
  makeGridOctagon,
  strokeCrispPolygon,
} from './isoPrimitives';
import { getItemSpriteCanvas } from './itemSprite';
import type { ParticleSystem } from './particles';
import type { SkyEffectSystem } from './skyEffects';
import { drawPixelScooter, drawPixelScooterFront, drawSwimFloatie } from './streetRenderer';

export interface RenderablePlayer extends PlayerState {
  renderGx: number;
  renderGy: number;
  z: number;
  vz: number;
  wasInPool: boolean;
  pokeShakeUntil: number;
  animTime: number;
  speakBouncePx: number;
}

export interface RenderableCat extends CatState {
  renderGx: number;
  renderGy: number;
  animTime: number;
  petHopZ: number;
  petHopVz: number;
}

export interface RenderableChicken extends ChickenState {
  renderGx: number;
  renderGy: number;
  animTime: number;
}

export interface ClickMarker {
  gx: number;
  gy: number;
  createdAt: number;
}

interface IsoSortableItem {
  id: string;
  box: GridBox;
  depthKey: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

type TileKind =
  | 'grass_a'
  | 'grass_b'
  | 'grass_flower'
  | 'sidewalk'
  | 'stone_path'
  | 'deck_wood'
  | 'pool_apron'
  | 'pool_water_0'
  | 'pool_water_1'
  | 'pool_water_2'
  | 'lounge_wood'
  | 'ilkom_1_tile'
  | 'ilkom_2_tile'
  | 'ilkom_3_tile'
  | 'ked_tile'
  | 'bio_tile'
  | 'far_tile'
  | 'geo_tile'
  | 'ing_tile'
  | 'kitchen_a'
  | 'kitchen_b'
  | 'bath_a'
  | 'bath_b'
  | 'farm_dirt'
  | 'coop_ground'
  | 'pond_bank';

let tileAtlas: Record<TileKind, HTMLCanvasElement> | null = null;
let lightmapCanvas: HTMLCanvasElement | null = null;

// Cache ringan thumbnail Whiteboard 64x40 & Foto Bingkai Ruang Tengah (O(1) per frame!)
let cachedWbGrid = '';
let cachedWbCanvas: HTMLCanvasElement | null = null;
let cachedPhotoUrl = '';
let cachedPhotoImg: HTMLImageElement | null = null;
let cachedPhotoReady = false;

function getWhiteboardThumbnailCanvas(grid: string): HTMLCanvasElement {
  if (!cachedWbCanvas) {
    cachedWbCanvas = document.createElement('canvas');
    cachedWbCanvas.width = WHITEBOARD_W;
    cachedWbCanvas.height = WHITEBOARD_H;
  }
  if (cachedWbGrid === grid) return cachedWbCanvas;
  cachedWbGrid = grid;
  const cctx = cachedWbCanvas.getContext('2d')!;
  cctx.fillStyle = '#f8fafc';
  cctx.fillRect(0, 0, WHITEBOARD_W, WHITEBOARD_H);
  const len = Math.min(grid.length, WHITEBOARD_W * WHITEBOARD_H);
  for (let i = 0; i < len; i++) {
    const ch = grid[i];
    if (ch === '0') continue;
    const hex = WHITEBOARD_HEX_BY_CODE[ch];
    if (!hex) continue;
    cctx.fillStyle = hex;
    cctx.fillRect(i % WHITEBOARD_W, Math.floor(i / WHITEBOARD_W), 1, 1);
  }
  return cachedWbCanvas;
}

function getFramedPhotoImage(dataUrl: string | null | undefined): HTMLImageElement | null {
  if (!dataUrl) {
    cachedPhotoUrl = '';
    cachedPhotoImg = null;
    cachedPhotoReady = false;
    return null;
  }
  if (cachedPhotoUrl !== dataUrl) {
    cachedPhotoUrl = dataUrl;
    cachedPhotoReady = false;
    const img = new Image();
    img.onload = () => {
      if (cachedPhotoUrl === dataUrl) {
        cachedPhotoReady = true;
      }
    };
    img.src = dataUrl;
    cachedPhotoImg = img;
  }
  return cachedPhotoReady && cachedPhotoImg ? cachedPhotoImg : null;
}

/** Gambar canvas/image dengan proyeksi miring isometrik agar rata mengikuti dinding 2.5D */
function drawIsoProjectedImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | HTMLImageElement,
  topLeft: { x: number; y: number },
  topRight: { x: number; y: number },
  bottomLeft: { x: number; y: number }
): void {
  const srcW = source instanceof HTMLCanvasElement ? source.width : source.naturalWidth || source.width;
  const srcH = source instanceof HTMLCanvasElement ? source.height : source.naturalHeight || source.height;
  if (srcW <= 0 || srcH <= 0) return;

  const a = (topRight.x - topLeft.x) / srcW;
  const b = (topRight.y - topLeft.y) / srcW;
  const c = (bottomLeft.x - topLeft.x) / srcH;
  const d = (bottomLeft.y - topLeft.y) / srcH;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.transform(a, b, c, d, topLeft.x, topLeft.y);
  ctx.drawImage(source, 0, 0, srcW, srcH);
  ctx.restore();
}

interface LightSource {
  gx: number;
  gy: number;
  gz: number;
  cutoutRadius: number;
  cutoutStrength: number;
  glowRadius: number;
  glowRgb: [number, number, number];
  glowAlpha: number;
}

function getLightmapCanvas(w: number, h: number): HTMLCanvasElement {
  if (!lightmapCanvas) {
    lightmapCanvas = document.createElement('canvas');
  }
  if (lightmapCanvas.width !== w || lightmapCanvas.height !== h) {
    lightmapCanvas.width = w;
    lightmapCanvas.height = h;
  }
  return lightmapCanvas;
}

function createDiamondTile(
  base: string,
  edge: string,
  accent?: string,
  pattern: 'wood' | 'ceramic' | 'grass' | 'flower' | 'stone' | 'water' = 'ceramic',
  waterPhase = 0
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TILE_W;
  c.height = TILE_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const diamond = [
    { x: 16, y: 0 },
    { x: 31, y: 8 },
    { x: 16, y: 15 },
    { x: 0, y: 8 },
  ];
  fillCrispPolygon(ctx, diamond, base);
  drawPixelLine(ctx, 16, 0, 31, 8, edge);
  drawPixelLine(ctx, 16, 0, 0, 8, edge);

  if (pattern === 'wood' && accent) {
    drawPixelLine(ctx, 8, 4, 23, 11, accent);
    drawPixelLine(ctx, 12, 2, 27, 9, accent);
  } else if (pattern === 'ceramic' && accent) {
    ctx.fillStyle = accent;
    ctx.fillRect(15, 7, 2, 2);
  } else if (pattern === 'grass' && accent) {
    ctx.fillStyle = accent;
    ctx.fillRect(11, 7, 1, 2);
    ctx.fillRect(12, 8, 1, 1);
    ctx.fillRect(20, 6, 1, 2);
    ctx.fillRect(16, 11, 2, 1);
  } else if (pattern === 'flower') {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(11, 7, 2, 2);
    ctx.fillRect(19, 8, 2, 2);
    ctx.fillStyle = accent ?? '#f472b6';
    ctx.fillRect(11, 6, 2, 1);
    ctx.fillRect(19, 7, 2, 1);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(15, 9, 2, 1);
  } else if (pattern === 'stone' && accent) {
    ctx.fillStyle = accent;
    ctx.fillRect(9, 6, 6, 3);
    ctx.fillRect(17, 7, 6, 3);
    ctx.fillRect(13, 10, 5, 2);
  } else if (pattern === 'water') {
    const ox = waterPhase * 3;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(8 + (ox % 8), 6, 6, 1);
    ctx.fillRect(14 + ((ox + 4) % 7), 10, 5, 1);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(10 + (ox % 7), 6, 2, 1);
    ctx.fillRect(16 + ((ox + 3) % 6), 10, 2, 1);
  }

  return c;
}

function getTileAtlas(): Record<TileKind, HTMLCanvasElement> {
  if (tileAtlas) return tileAtlas;
  tileAtlas = {
    grass_a: createDiamondTile('#3f7a4e', 'rgba(20,46,28,0.28)', '#529462', 'grass'),
    grass_b: createDiamondTile('#478556', 'rgba(20,46,28,0.28)', '#336640', 'grass'),
    grass_flower: createDiamondTile('#448253', 'rgba(20,46,28,0.28)', '#f472b6', 'flower'),
    sidewalk: createDiamondTile('#73778c', 'rgba(32,28,44,0.34)', '#8c90a6', 'stone'),
    stone_path: createDiamondTile('#9a95a8', 'rgba(38,32,50,0.32)', '#b4afc2', 'stone'),
    deck_wood: createDiamondTile('#b57c4e', 'rgba(62,36,18,0.34)', 'rgba(78,45,22,0.26)', 'wood'),
    pool_apron: createDiamondTile('#d8e2ec', 'rgba(100,116,139,0.36)', '#f1f5f9', 'ceramic'),
    pool_water_0: createDiamondTile('#0ea5e9', 'rgba(14,116,144,0.26)', undefined, 'water', 0),
    pool_water_1: createDiamondTile('#0ea5e9', 'rgba(14,116,144,0.26)', undefined, 'water', 1),
    pool_water_2: createDiamondTile('#0ea5e9', 'rgba(14,116,144,0.26)', undefined, 'water', 2),
    lounge_wood: createDiamondTile('#c7915c', 'rgba(72,41,20,0.26)', 'rgba(84,48,24,0.2)', 'wood'),
    ilkom_1_tile: createDiamondTile('#3b4057', 'rgba(20,23,36,0.42)', '#4e5573', 'wood'),
    ilkom_2_tile: createDiamondTile('#757178', 'rgba(38,34,42,0.34)', '#8c8790', 'ceramic'),
    ilkom_3_tile: createDiamondTile('#dfc3a3', 'rgba(110,82,58,0.26)', 'rgba(168,128,176,0.16)', 'wood'),
    ked_tile: createDiamondTile('#dce7f2', 'rgba(120,145,172,0.3)', '#eff6ff', 'ceramic'),
    bio_tile: createDiamondTile('#ccb086', 'rgba(72,56,32,0.24)', 'rgba(92,138,86,0.18)', 'wood'),
    far_tile: createDiamondTile('#c7e3d8', 'rgba(65,112,98,0.28)', '#dcfce7', 'ceramic'),
    geo_tile: createDiamondTile('#bd8858', 'rgba(68,42,20,0.28)', 'rgba(84,50,24,0.2)', 'wood'),
    ing_tile: createDiamondTile('#b87c54', 'rgba(60,34,20,0.3)', 'rgba(80,45,26,0.22)', 'wood'),
    kitchen_a: createDiamondTile('#f4e6d2', 'rgba(120,86,52,0.26)', '#fff7ed', 'ceramic'),
    kitchen_b: createDiamondTile('#dec6a6', 'rgba(120,86,52,0.26)', '#edd9be', 'ceramic'),
    bath_a: createDiamondTile('#e0f2fe', 'rgba(56,130,178,0.28)', '#f0f9ff', 'ceramic'),
    bath_b: createDiamondTile('#bae6fd', 'rgba(56,130,178,0.28)', '#e0f2fe', 'ceramic'),
    farm_dirt: createDiamondTile('#735339', 'rgba(42,26,14,0.34)', '#5c402a', 'grass'),
    coop_ground: createDiamondTile('#9c8154', 'rgba(58,44,24,0.3)', '#b59867', 'grass'),
    pond_bank: createDiamondTile('#58875b', 'rgba(26,54,32,0.28)', '#7c8f78', 'stone'),
  };
  return tileAtlas;
}

function classifyTile(gx: number, gy: number, waterFrame: number): TileKind {
  // 1. 8 Kamar Pribadi Simetris (6x5 tile masing-masing) + Ruang Tengah (24x10)
  if (gx >= 11 && gx < 17 && gy >= 5 && gy < 10) return 'ilkom_1_tile';
  if (gx >= 17 && gx < 23 && gy >= 5 && gy < 10) return 'ilkom_2_tile';
  if (gx >= 23 && gx < 29 && gy >= 5 && gy < 10) return 'ilkom_3_tile';
  if (gx >= 29 && gx < 35 && gy >= 5 && gy < 10) return 'ked_tile';
  if (gx >= 5 && gx < 11 && gy >= 10 && gy < 15) return 'bio_tile';
  if (gx >= 5 && gx < 11 && gy >= 15 && gy < 20) return 'far_tile';
  if (gx >= 35 && gx < 41 && gy >= 10 && gy < 15) return 'geo_tile';
  if (gx >= 35 && gx < 41 && gy >= 15 && gy < 20) return 'ing_tile';
  if (gx >= 11 && gx < 35 && gy >= 10 && gy < 20) return 'lounge_wood';

  // 2. Kamar Mandi Bersama (kiri-bawah indoor: x 6..15, y 20..25)
  if (gx >= 6 && gx < 15 && gy >= 20 && gy < 25) {
    return (gx + gy) % 2 === 0 ? 'bath_a' : 'bath_b';
  }
  // 3. Dapur & Ruang Makan Bersama (tengah-kanan bawah indoor: x 15..39, y 20..25)
  if (gx >= 15 && gx < 39 && gy >= 20 && gy < 25) {
    return (gx + gy) % 2 === 0 ? 'kitchen_a' : 'kitchen_b';
  }
  if (gx >= 15 && gx < 24 && gy === 25) {
    return (gx + gy) % 2 === 0 ? 'kitchen_a' : 'kitchen_b';
  }

  // 4. Outdoor Kanan — Teras & Dek Kayu (x 24..39, y 25..29)
  if (gx >= 24 && gx < 39 && gy >= 25 && gy < 29) return 'deck_wood';

  // 5. Outdoor Kanan — Kolam Renang (air 26..34, 31..36 + apron 25..36, 29..39)
  if (gx >= 26 && gx < 34 && gy >= 31 && gy < 36) {
    const f = (waterFrame + ((gx + gy) % 3)) % 3;
    return f === 0 ? 'pool_water_0' : f === 1 ? 'pool_water_1' : 'pool_water_2';
  }
  if (gx >= 25 && gx < 36 && gy >= 29 && gy < 39) return 'pool_apron';

  // 6. Outdoor Kanan — Taman Duduk & Api Unggun (jalan batu melingkar di sekitar 40.0, 35.5)
  if (gx >= 36 && gx < 44 && gy >= 29 && gy < 43) {
    const dFire = Math.hypot(gx + 0.5 - CAMPFIRE_POS.gx, gy + 0.5 - CAMPFIRE_POS.gy);
    const isRing = dFire >= 1.6 && dFire <= 3.1;
    const isSpurTerrace = (gx === 39 || gx === 40) && gy >= 29 && gy <= 33;
    const isSpurPool = (gy === 35 || gy === 36) && gx >= 36 && gx <= 38;
    if (isRing || isSpurTerrace || isSpurPool) return 'stone_path';
    if ((gx * 7 + gy * 13) % 11 === 0) return 'grass_flower';
    return (gx + gy) % 2 === 0 ? 'grass_a' : 'grass_b';
  }

  // 7. Outdoor Kiri — Kebun Bersama (x 6..15, y 27..33) & Kandang Ayam (x 16..24, y 27..33)
  if (gx >= 6 && gx < 15 && gy >= 27 && gy < 33) return 'farm_dirt';
  if (gx >= 16 && gx < 24 && gy >= 27 && gy < 33) return 'coop_ground';

  // Jalan setapak penghubung antar Mini-Farm & Kolam Ikan
  if ((gy === 26 && gx >= 10 && gx <= 23) || (gy === 33 && gx >= 10 && gx <= 23)) {
    return 'stone_path';
  }

  // 8. Outdoor Kiri — Area Sekitar Kolam Ikan Alami (x 7..22, y 34..42)
  if (gx >= 7 && gx < 22 && gy >= 34 && gy < 42) return 'pond_bank';

  // 9. Trotoar keliling kompleks 48x48 di luar pagar tanaman hijau
  const inSidewalk =
    (gx >= 1 && gx <= 46 && (gy === 1 || gy === 2 || gy === 45 || gy === 46)) ||
    (gy >= 1 && gy <= 46 && (gx === 1 || gx === 2 || gx === 46 || gx === 47));
  if (inSidewalk) return 'sidewalk';

  return Math.abs(gx * 3 + gy * 5) % 2 === 0 ? 'grass_a' : 'grass_b';
}

// =========================================================================
// HELPER GAMBAR KASUR (LAYER 2 BASE + LAYER 4 SELIMUT ATAS SAAT TIDUR!)
// =========================================================================
function drawBedLayer2Base(ctx: CanvasRenderingContext2D, bed: BedSpot, isOccupied: boolean) {
  const { minX: gx, minY: gy, maxX, maxY } = bed.footprint;
  const dw = maxX - gx;
  const dd = maxY - gy;

  drawIsoBox(ctx, {
    gx,
    gy,
    gz: 0,
    dw,
    dd,
    dh: 4,
    topColor: '#7c4d32',
    leftColor: '#5c3723',
    rightColor: '#422618',
    shadowAlpha: 0.2,
  });
  drawIsoBox(ctx, {
    gx: gx + 0.05,
    gy: gy + 0.05,
    gz: 4,
    dw: dw - 0.1,
    dd: dd - 0.1,
    dh: 3,
    topColor: '#f8fafc',
    leftColor: '#e2e8f0',
    rightColor: '#cbd5e1',
  });

  if (bed.orientation === 'along_y') {
    drawIsoBox(ctx, {
      gx: gx + 0.14,
      gy: gy + 0.12,
      gz: 7,
      dw: dw - 0.28,
      dd: 0.44,
      dh: 2.5,
      topColor: '#ffffff',
      leftColor: '#e2e8f0',
      rightColor: '#cbd5e1',
    });
    if (!isOccupied) {
      drawIsoBox(ctx, {
        gx: gx + 0.04,
        gy: gy + 0.68,
        gz: 5,
        dw: dw - 0.08,
        dd: dd - 0.74,
        dh: 3,
        topColor: bed.quiltTop,
        leftColor: bed.quiltLeft,
        rightColor: bed.quiltRight,
      });
    }
  } else {
    const pillowAtRight = gx > 20;
    const px0 = pillowAtRight ? maxX - 0.56 : gx + 0.12;
    drawIsoBox(ctx, {
      gx: px0,
      gy: gy + 0.14,
      gz: 7,
      dw: 0.44,
      dd: dd - 0.28,
      dh: 2.5,
      topColor: '#ffffff',
      leftColor: '#e2e8f0',
      rightColor: '#cbd5e1',
    });
    if (!isOccupied) {
      const qx0 = pillowAtRight ? gx + 0.06 : gx + 0.68;
      drawIsoBox(ctx, {
        gx: qx0,
        gy: gy + 0.04,
        gz: 5,
        dw: dw - 0.74,
        dd: dd - 0.08,
        dh: 3,
        topColor: bed.quiltTop,
        leftColor: bed.quiltLeft,
        rightColor: bed.quiltRight,
      });
    }
  }
}

function drawSleepingBlanketLayer4(ctx: CanvasRenderingContext2D, bed: BedSpot, breathPx: number) {
  const { minX: gx, minY: gy, maxX, maxY } = bed.footprint;
  const dw = maxX - gx;
  const dd = maxY - gy;

  if (bed.orientation === 'along_y') {
    drawIsoBox(ctx, {
      gx: gx + 0.03,
      gy: gy + 0.85,
      gz: 7 + breathPx * 0.5,
      dw: dw - 0.06,
      dd: dd - 0.9,
      dh: 5,
      topColor: bed.quiltTop,
      leftColor: bed.quiltLeft,
      rightColor: bed.quiltRight,
      highlightColor: '#ffffff',
    });
  } else {
    const pillowAtRight = gx > 20;
    const qx0 = pillowAtRight ? gx + 0.05 : gx + 0.85;
    drawIsoBox(ctx, {
      gx: qx0,
      gy: gy + 0.03,
      gz: 7 + breathPx * 0.5,
      dw: dw - 0.9,
      dd: dd - 0.06,
      dh: 5,
      topColor: bed.quiltTop,
      leftColor: bed.quiltLeft,
      rightColor: bed.quiltRight,
      highlightColor: '#ffffff',
    });
  }
}

function drawLoungerBase(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  dw: number,
  dd: number,
  cushionColor: string
) {
  drawIsoBox(ctx, {
    gx,
    gy,
    gz: 0,
    dw,
    dd,
    dh: 3.5,
    topColor: '#f1f5f9',
    leftColor: '#cbd5e1',
    rightColor: '#94a3b8',
    shadowAlpha: 0.18,
  });
  drawIsoBox(ctx, {
    gx: gx + 0.06,
    gy: gy + 0.06,
    gz: 3.5,
    dw: dw - 0.12,
    dd: dd - 0.12,
    dh: 1.5,
    topColor: cushionColor,
    leftColor: cushionColor,
    rightColor: '#475569',
  });
}

function drawPixelTree(ctx: CanvasRenderingContext2D, gx: number, gy: number, tall = false) {
  const trunkH = tall ? 18 : 14;
  drawIsoBox(ctx, {
    gx: gx - 0.18,
    gy: gy - 0.18,
    gz: 0,
    dw: 0.36,
    dd: 0.36,
    dh: trunkH,
    topColor: '#7c4d32',
    leftColor: '#5c3822',
    rightColor: '#3f2416',
    shadowAlpha: 0.25,
  });
  drawIsoPrism(ctx, {
    baseGrid: makeGridOctagon(gx, gy, 0.92),
    topGrid: makeGridOctagon(gx, gy, 0.54),
    gz: trunkH - 2,
    dh: 14,
    topColor: '#4ade80',
    leftColor: '#22c55e',
    rightColor: '#15803d',
  });
  drawIsoPrism(ctx, {
    baseGrid: makeGridOctagon(gx, gy, 0.6),
    topGrid: makeGridOctagon(gx, gy, 0.22),
    gz: trunkH + 10,
    dh: 10,
    topColor: '#86efac',
    leftColor: '#4ade80',
    rightColor: '#16a34a',
  });
}

function drawStreetLamp(ctx: CanvasRenderingContext2D, gx: number, gy: number, lit: boolean) {
  drawIsoBox(ctx, {
    gx: gx - 0.12,
    gy: gy - 0.12,
    gz: 0,
    dw: 0.24,
    dd: 0.24,
    dh: 3,
    topColor: '#475569',
    leftColor: '#334155',
    rightColor: '#1e293b',
  });
  drawIsoBox(ctx, {
    gx: gx - 0.06,
    gy: gy - 0.06,
    gz: 3,
    dw: 0.12,
    dd: 0.12,
    dh: 28,
    topColor: '#64748b',
    leftColor: '#334155',
    rightColor: '#1e293b',
  });
  drawIsoPrism(ctx, {
    baseGrid: makeGridOctagon(gx, gy, 0.24),
    topGrid: makeGridOctagon(gx, gy, 0.16),
    gz: 30,
    dh: 7,
    topColor: lit ? '#fef9c3' : '#e2e8f0',
    leftColor: lit ? '#fde047' : '#cbd5e1',
    rightColor: lit ? '#f59e0b' : '#94a3b8',
  });
}

function drawSkyWindow(
  ctx: CanvasRenderingContext2D,
  wall: 'left' | 'right',
  c0: number,
  c1: number,
  offset: number,
  atm: DayNightAtmosphere
) {
  drawIsoWallPanel(ctx, wall, c0, c1, 20, 39, offset, '#6e4734', ISO_OUTLINE);
  drawIsoWallPanel(ctx, wall, c0 + 0.14, c1 - 0.14, 22, 37, offset + 0.02, atm.windowSkyTop, ISO_OUTLINE);
  drawIsoWallPanel(ctx, wall, c0 + 0.14, c1 - 0.14, 22, 29, offset + 0.02, atm.windowSkyBottom, null);
  const mid = (c0 + c1) / 2;
  const pt =
    wall === 'right'
      ? gridToIso(mid + 0.2, offset + 0.03, 33)
      : gridToIso(offset + 0.03, mid + 0.2, 33);
  if (atm.showWindowMoon) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 3, 3);
  } else if (atm.showWindowSun) {
    ctx.fillStyle = atm.phase === 'sore' ? '#fb923c' : '#fde047';
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 3, 3);
  }
  if (atm.showWindowStars) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(pt.x) - 5, Math.round(pt.y) + 1, 1, 1);
    ctx.fillRect(Math.round(pt.x) - 2, Math.round(pt.y) - 2, 1, 1);
  }
}

// =========================================================================
// LAYER 2: SELURUH TEMPAT DUDUK (TERMASUK 8 KURSI MAKAN) & KASUR DASAR
// =========================================================================
function renderLayer2SeatsAndBeds(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  occupiedBeds: Set<SlotId>,
  gardenPlots: GardenPlotState[],
  nowMs: number
) {
  const inView = (gx: number, gy: number, pad = 95) => {
    const p = gridToIso(gx, gy, 4);
    return p.x >= camX - pad && p.x <= camX + viewW + pad && p.y >= camY - pad && p.y <= camY + viewH + pad;
  };

  // 1. Semua 8 Kasur Pribadi
  for (const bed of BED_LIST) {
    const cx = (bed.footprint.minX + bed.footprint.maxX) / 2;
    const cy = (bed.footprint.minY + bed.footprint.maxY) / 2;
    if (!inView(cx, cy)) continue;
    drawBedLayer2Base(ctx, bed, occupiedBeds.has(bed.id));
  }

  // 2. Dudukan Sofa L Ruang Tengah + 3 Beanbag
  if (inView(22, 15.5, 200)) {
    drawIsoBox(ctx, {
      gx: 16.82,
      gy: 13.15,
      gz: 0,
      dw: 1.45,
      dd: 4.3,
      dh: 6,
      topColor: '#488d9c',
      leftColor: '#346975',
      rightColor: '#254e57',
      shadowAlpha: 0.2,
    });
    drawIsoBox(ctx, {
      gx: 18.1,
      gy: 13.15,
      gz: 0,
      dw: 6.4,
      dd: 1.38,
      dh: 6,
      topColor: '#488d9c',
      leftColor: '#346975',
      rightColor: '#254e57',
      shadowAlpha: 0.18,
    });
    for (const [bx, by, top, left, right] of [
      [25.8, 16.3, '#c084fc', '#9333ea', '#6b21a8'],
      [28.0, 16.8, '#fde047', '#eab308', '#a16207'],
      [15.5, 16.8, '#fda4af', '#e11d48', '#9f1239'],
    ] as const) {
      drawIsoPrism(ctx, {
        baseGrid: makeGridOctagon(bx, by, 0.48),
        topGrid: makeGridOctagon(bx, by, 0.34),
        gz: 0,
        dh: 5,
        topColor: top,
        leftColor: left,
        rightColor: right,
      });
    }
  }

  // 3. Kursi Baca Bahasa Inggris & 3 Kursi Gaming Ilkom
  if (inView(38.55, 17.05)) {
    drawIsoBox(ctx, {
      gx: 38.1,
      gy: 16.6,
      gz: 0,
      dw: 0.92,
      dd: 0.92,
      dh: 5,
      topColor: '#d66d65',
      leftColor: '#a8453e',
      rightColor: '#7d2f2a',
      shadowAlpha: 0.18,
    });
  }
  for (const [cx, cy, accent] of [
    [13.0, 7.05, '#38bdf8'],
    [18.6, 7.05, '#fb923c'],
    [24.6, 7.05, '#c084fc'],
  ] as const) {
    if (!inView(cx, cy)) continue;
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(cx, cy, 0.36),
      gz: 0,
      dh: 5,
      topColor: accent,
      leftColor: '#334155',
      rightColor: '#1e293b',
    });
  }

  // 4. 8 KURSI MEJA MAKAN PANJANG (4 Belakang + 4 Depan — WAJIB LAYER 2 DI BAWAH KARAKTER!)
  for (const x of [27.3, 29.4, 31.5, 33.6]) {
    // Kursi sisi belakang/atas meja (sandaran tipis di belakang kursi)
    if (inView(x, 21.65)) {
      drawIsoBox(ctx, {
        gx: x - 0.34,
        gy: 21.38,
        gz: 0,
        dw: 0.68,
        dd: 0.52,
        dh: 4.5,
        topColor: '#d97706',
        leftColor: '#b45309',
        rightColor: '#78350f',
        shadowAlpha: 0.16,
      });
      drawIsoBox(ctx, {
        gx: x - 0.34,
        gy: 21.36,
        gz: 4.5,
        dw: 0.68,
        dd: 0.12,
        dh: 4,
        topColor: '#b45309',
        leftColor: '#92400e',
        rightColor: '#78350f',
      });
    }
    // Kursi sisi depan/bawah meja
    if (inView(x, 23.95)) {
      drawIsoBox(ctx, {
        gx: x - 0.34,
        gy: 23.68,
        gz: 0,
        dw: 0.68,
        dd: 0.52,
        dh: 4.5,
        topColor: '#d97706',
        leftColor: '#b45309',
        rightColor: '#78350f',
        shadowAlpha: 0.16,
      });
    }
  }

  // 5. Alas Shower / Bathtub Kamar Mandi (Layer 2)
  for (const sh of SHOWER_BOOTHS) {
    const f = sh.footprint;
    if (!inView((f.minX + f.maxX) / 2, (f.minY + f.maxY) / 2)) continue;
    drawIsoBox(ctx, {
      gx: f.minX + 0.06,
      gy: f.minY + 0.06,
      gz: 0,
      dw: f.maxX - f.minX - 0.12,
      dd: f.maxY - f.minY - 0.12,
      dh: 2.5,
      topColor: '#f8fafc',
      leftColor: '#cbd5e1',
      rightColor: '#94a3b8',
    });
    const drain = gridToIso((f.minX + f.maxX) / 2, (f.minY + f.maxY) / 2, 2.5);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(Math.round(drain.x) - 1, Math.round(drain.y) - 1, 2, 2);
  }

  // 6. 2 Kursi Santai Teras + 4 Kursi Berjemur Tepi Kolam Renang
  for (const [tx, ty, col] of [
    [25.6, 26.6, '#38bdf8'],
    [35.8, 26.6, '#4ade80'],
  ] as const) {
    if (!inView(tx + 0.6, ty + 0.5)) continue;
    drawLoungerBase(ctx, tx, ty, 1.2, 1.0, col);
  }
  for (const [lx, ly, dw, dd, col] of [
    [25.65, 36.92, 1.55, 0.88, '#38bdf8'],
    [28.45, 36.92, 1.55, 0.88, '#f472b6'],
    [31.25, 36.92, 1.55, 0.88, '#4ade80'],
    [34.65, 31.95, 0.9, 1.75, '#fde047'],
  ] as const) {
    if (!inView(lx + dw / 2, ly + dd / 2)) continue;
    drawLoungerBase(ctx, lx, ly, dw, dd, col);
  }

  // 7. 2 Bangku Taman + 4 Bangku Kayu Api Unggun (sisi kanan outdoor)
  const benches: Array<[number, number, number, number]> = [
    [37.35, 30.85, 1.7, 0.78],
    [39.15, 39.75, 1.7, 0.78],
    [38.95, 33.55, 2.1, 0.65],
    [38.95, 36.7, 2.1, 0.65],
    [37.85, 34.55, 0.68, 1.9],
    [41.4, 34.55, 0.68, 1.9],
  ];
  for (const [bx, by, dw, dd] of benches) {
    if (!inView(bx + dw / 2, by + dd / 2)) continue;
    drawIsoBox(ctx, {
      gx: bx,
      gy: by,
      gz: 0,
      dw,
      dd,
      dh: 4.5,
      topColor: '#a66e46',
      leftColor: '#7a4d2f',
      rightColor: '#593620',
      shadowAlpha: 0.18,
    });
  }

  // 8. 8 Petak Tanah Gembur Kebun Bersama + 3 Tahap Pertumbuhan Tanaman
  for (const plotMeta of GARDEN_PLOTS) {
    if (!inView(plotMeta.cx, plotMeta.cy, 85)) continue;
    const st = gardenPlots.find((p) => p.id === plotMeta.id);
    const wet = Boolean(st?.watered);
    const f = plotMeta.footprint;
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: f.minY,
      gz: 0,
      dw: f.maxX - f.minX,
      dd: f.maxY - f.minY,
      dh: 2.5,
      topColor: wet ? '#4a2b18' : '#6e4527',
      leftColor: wet ? '#381f10' : '#52321b',
      rightColor: wet ? '#29150a' : '#3d2413',
      shadowAlpha: 0.15,
    });
    for (let r = 0; r < 2; r++) {
      const a = gridToIso(f.minX + 0.2, f.minY + 0.35 + r * 0.45, 2.6);
      const b = gridToIso(f.maxX - 0.2, f.minY + 0.35 + r * 0.45, 2.6);
      drawPixelLine(ctx, a.x, a.y, b.x, b.y, wet ? '#361d0f' : '#57341c');
    }

    if (st?.crop) {
      const cmeta = CROP_DEFS[st.crop];
      const pct =
        st.growDurationMs > 0
          ? Math.max(0, Math.min(1, (nowMs - st.plantedAt) / st.growDurationMs))
          : 1;
      const pt = gridToIso(plotMeta.cx, plotMeta.cy, 3);
      const px = Math.round(pt.x);
      const py = Math.round(pt.y);

      if (pct < 0.4) {
        ctx.fillStyle = ISO_OUTLINE;
        ctx.fillRect(px - 3, py - 5, 6, 5);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px - 2, py - 4, 2, 2);
        ctx.fillRect(px + 1, py - 4, 2, 2);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(px, py - 2, 1, 2);
      } else if (pct < 1) {
        ctx.fillStyle = ISO_OUTLINE;
        ctx.fillRect(px - 5, py - 8, 10, 8);
        ctx.fillStyle = cmeta.color;
        ctx.fillRect(px - 4, py - 7, 8, 6);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(px - 3, py - 7, 3, 2);
        ctx.fillRect(px + 1, py - 6, 2, 2);
        if (wet) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px + 3, py - 8, 1, 2);
        }
      } else {
        ctx.fillStyle = ISO_OUTLINE;
        ctx.fillRect(px - 6, py - 11, 12, 11);
        ctx.fillStyle = cmeta.color;
        ctx.fillRect(px - 5, py - 10, 10, 9);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(px - 4, py - 10, 4, 2);
        ctx.fillStyle = cmeta.fruitColor;
        ctx.fillRect(px - 4, py - 7, 3, 3);
        ctx.fillRect(px + 1, py - 8, 3, 3);
        ctx.fillRect(px - 1, py - 4, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 3, py - 7, 1, 1);
        ctx.fillRect(px + 2, py - 8, 1, 1);
        if (Math.floor(nowMs / 360) % 2 === 0) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(px + 5, py - 12, 2, 2);
        }
      }
    }
  }
}

// =========================================================================
// LAYER 3: OBJEK BERDIRI, MEJA MAKAN 4-SEGMEN + 8 PIRING PIXEL, & KARAKTER
// =========================================================================
function buildLayer3StandingObjects(
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  timeSec: number,
  activeStationIds: Set<SlotId>,
  atm: DayNightAtmosphere,
  weather: WeatherMode,
  bgmPlaying: boolean,
  coLiving: CoLivingState | null,
  social: SocialWorldState | null,
  economy: EconomyWorldState | null,
  stoveActive: boolean,
  activeShowerIds: Set<'shower_1' | 'shower_2'>,
  nowMs: number
): IsoSortableItem[] {
  const items: IsoSortableItem[] = [];
  const marginX = 95;
  const marginY = 115;

  const isInView = (b: GridBox) => {
    const p = gridToIso((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, 12);
    return (
      p.x >= camX - marginX &&
      p.x <= camX + viewW + marginX &&
      p.y >= camY - marginY &&
      p.y <= camY + viewH + marginY
    );
  };

  let seq = 0;
  const push = (id: string, box: GridBox, draw: (ctx: CanvasRenderingContext2D) => void) => {
    if (!isInView(box)) return;
    items.push({
      id: `${id}_${seq++}`,
      box,
      depthKey: (box.minX + box.maxX) / 2 + (box.minY + box.maxY) / 2,
      draw,
    });
  };

  // --- 1. DINDING APARTEMEN ---
  for (let wi = 0; wi < WALL_SEGMENTS.length; wi++) {
    const seg = WALL_SEGMENTS[wi];
    const lenX = seg.box.maxX - seg.box.minX;
    const lenY = seg.box.maxY - seg.box.minY;
    const stepsX = Math.max(1, Math.ceil(lenX / 3));
    const stepsY = Math.max(1, Math.ceil(lenY / 3));

    for (let ix = 0; ix < stepsX; ix++) {
      for (let iy = 0; iy < stepsY; iy++) {
        const subBox: GridBox = {
          minX: seg.box.minX + (lenX * ix) / stepsX,
          maxX: seg.box.minX + (lenX * (ix + 1)) / stepsX,
          minY: seg.box.minY + (lenY * iy) / stepsY,
          maxY: seg.box.minY + (lenY * (iy + 1)) / stepsY,
        };
        push(`w${wi}`, subBox, (ctx) => {
          if (seg.kind === 'glass_wall') {
            drawIsoBox(ctx, {
              gx: subBox.minX,
              gy: subBox.minY,
              gz: 0,
              dw: subBox.maxX - subBox.minX,
              dd: subBox.maxY - subBox.minY,
              dh: 4,
              topColor: '#64748b',
              leftColor: '#475569',
              rightColor: '#334155',
            });
            drawIsoBox(ctx, {
              gx: subBox.minX,
              gy: subBox.minY,
              gz: 4,
              dw: subBox.maxX - subBox.minX,
              dd: subBox.maxY - subBox.minY,
              dh: seg.height - 4,
              topColor: '#94a3b8',
              leftColor: 'rgba(125, 211, 252, 0.32)',
              rightColor: 'rgba(56, 189, 248, 0.24)',
              outlineColor: '#38bdf8',
            });
            return;
          }
          const isFull = seg.kind === 'outer_full';
          drawIsoBox(ctx, {
            gx: subBox.minX,
            gy: subBox.minY,
            gz: 0,
            dw: subBox.maxX - subBox.minX,
            dd: subBox.maxY - subBox.minY,
            dh: seg.height,
            topColor: isFull ? '#523f59' : '#6c5673',
            leftColor: isFull ? '#6b5568' : '#78627a',
            rightColor: isFull ? '#554154' : '#58465c',
          });
          if (isFull) {
            drawIsoBox(ctx, {
              gx: subBox.minX,
              gy: subBox.minY,
              gz: 0,
              dw: subBox.maxX - subBox.minX,
              dd: subBox.maxY - subBox.minY,
              dh: 10,
              topColor: '#8d5e41',
              leftColor: '#7c5036',
              rightColor: '#613d28',
            });
          }
        });
      }
    }
  }

  // --- 2. DEKORASI DINDING PENUH + LAMPU DINDING HANGAT ---
  const drawWallSconce = (
    ctx: CanvasRenderingContext2D,
    wall: 'left' | 'right',
    coord: number,
    offset: number
  ) => {
    const lit = atm.indoorLampsActive;
    drawIsoWallPanel(ctx, wall, coord - 0.14, coord + 0.14, 29, 34, offset, '#475569', ISO_OUTLINE);
    drawIsoWallPanel(
      ctx,
      wall,
      coord - 0.2,
      coord + 0.2,
      33,
      38,
      offset + 0.02,
      lit ? '#ffd28a' : '#e2e8f0',
      ISO_OUTLINE
    );
  };

  // 4 Kamar Belakang (x: 11..35, gy=5.1)
  push('dec_ilk1', { minX: 11.4, maxX: 16.5, minY: 5.08, maxY: 5.2 }, (ctx) => {
    drawIsoWallPanel(ctx, 'right', 12.1, 13.8, 24, 37, 5.1, '#0f172a', '#38bdf8');
    drawIsoWallPanel(ctx, 'right', 12.3, 13.2, 32, 33.5, 5.12, '#38bdf8', null);
    drawIsoWallPanel(ctx, 'right', 12.3, 13.6, 28, 29.5, 5.12, '#4ade80', null);
    drawSkyWindow(ctx, 'right', 14.8, 16.3, 5.1, atm);
    drawWallSconce(ctx, 'right', 14.3, 5.1);
  });
  push('dec_ilk2', { minX: 17.4, maxX: 22.5, minY: 5.08, maxY: 5.2 }, (ctx) => {
    drawIsoWallPanel(ctx, 'right', 17.6, 19.4, 24, 37, 5.1, '#292524', '#fb923c');
    drawIsoWallPanel(ctx, 'right', 17.8, 19.1, 28, 33, 5.12, '#f59e0b', null);
    drawSkyWindow(ctx, 'right', 20.8, 22.3, 5.1, atm);
    drawWallSconce(ctx, 'right', 20.2, 5.1);
  });
  push('dec_ilk3', { minX: 23.4, maxX: 28.5, minY: 5.08, maxY: 5.2 }, (ctx) => {
    drawIsoWallPanel(ctx, 'right', 23.6, 25.8, 30, 32, 5.1, '#d8b4fe', '#a855f7');
    drawIsoWallPanel(ctx, 'right', 23.8, 25.4, 22, 28, 5.1, '#fce7f3', '#c084fc');
    drawSkyWindow(ctx, 'right', 26.8, 28.3, 5.1, atm);
    drawWallSconce(ctx, 'right', 26.2, 5.1);
  });
  push('dec_ked', { minX: 29.4, maxX: 34.5, minY: 5.08, maxY: 5.2 }, (ctx) => {
    drawIsoWallPanel(ctx, 'right', 29.6, 31.3, 20, 40, 5.1, '#cbd5e1', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'right', 29.75, 31.15, 22, 38, 5.12, '#e0f2fe', '#60a5fa');
    drawIsoWallPanel(ctx, 'right', 30.35, 30.55, 25, 36, 5.14, '#38bdf8', null);
    for (const rz of [26, 29, 32, 35]) {
      drawIsoWallPanel(ctx, 'right', 30.0, 30.9, rz, rz + 1.4, 5.14, '#7dd3fc', null);
    }
    drawIsoWallPanel(ctx, 'right', 31.5, 32.3, 23, 35, 5.1, '#f8fafc', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'right', 31.8, 32.0, 26, 32, 5.12, '#ef4444', null);
    drawIsoWallPanel(ctx, 'right', 31.65, 32.15, 28, 30, 5.12, '#ef4444', null);
    drawSkyWindow(ctx, 'right', 33.0, 34.4, 5.1, atm);
    drawWallSconce(ctx, 'right', 32.6, 5.1);
  });

  // Dinding Kiri: Biologi & Farmasi
  push('dec_bio', { minX: 5.08, maxX: 5.2, minY: 10.5, maxY: 14.5 }, (ctx) => {
    drawIsoWallPanel(ctx, 'left', 10.6, 12.6, 22, 25, 5.1, '#8d5b3c', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'left', 10.8, 11.2, 25, 34, 5.12, '#4ade80', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'left', 11.4, 11.8, 25, 36, 5.12, '#fbbf24', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'left', 12.0, 12.4, 25, 33, 5.12, '#38bdf8', ISO_OUTLINE);
    drawSkyWindow(ctx, 'left', 13.0, 14.4, 5.1, atm);
    drawWallSconce(ctx, 'left', 12.78, 5.1);
  });
  push('dec_bio_vine', { minX: 6.5, maxX: 10.2, minY: 10.08, maxY: 10.2 }, (ctx) => {
    for (const vx of [7.1, 8.4, 9.6]) {
      drawIsoWallPanel(ctx, 'right', vx - 0.2, vx + 0.2, 34, 40, 10.12, '#22c55e', ISO_OUTLINE);
      drawIsoWallPanel(ctx, 'right', vx - 0.12, vx + 0.12, 27, 34, 10.13, '#4ade80', null);
    }
  });
  push('dec_far', { minX: 5.08, maxX: 5.2, minY: 15.3, maxY: 19.5 }, (ctx) => {
    drawIsoWallPanel(ctx, 'left', 15.4, 17.8, 21, 24, 5.1, '#7c4d34', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'left', 15.4, 17.8, 33, 36, 5.1, '#7c4d34', ISO_OUTLINE);
    const cols = ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6'];
    cols.forEach((col, i) => {
      const y0 = 15.55 + i * 0.44;
      drawIsoWallPanel(ctx, 'left', y0, y0 + 0.3, 24, 31, 5.12, col, ISO_OUTLINE);
      drawIsoWallPanel(ctx, 'left', y0, y0 + 0.3, 36, 42, 5.12, cols[(i + 2) % 5], ISO_OUTLINE);
    });
    drawSkyWindow(ctx, 'left', 18.2, 19.5, 5.1, atm);
    drawWallSconce(ctx, 'left', 18.0, 5.1);
  });

  // Dinding Geografi (x 35..41, gy=10.1)
  push('dec_geo', { minX: 35.8, maxX: 40.4, minY: 10.08, maxY: 10.2 }, (ctx) => {
    drawIsoWallPanel(ctx, 'right', 37.0, 40.1, 21, 39, 10.1, '#8d5b3c', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'right', 37.15, 39.95, 22.5, 37.5, 10.12, '#38bdf8', ISO_OUTLINE);
    drawIsoWallPanel(ctx, 'right', 37.3, 38.3, 26, 35, 10.14, '#4ade80', null);
    drawIsoWallPanel(ctx, 'right', 38.6, 39.7, 25, 34, 10.14, '#a3e635', null);
    for (const [px, pz] of [
      [37.8, 32],
      [39.0, 30],
      [38.2, 27],
    ]) {
      const pt = gridToIso(px, 10.16, pz);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
    }
    drawWallSconce(ctx, 'right', 36.4, 10.1);
  });

  // --- 3. MEJA & FURNITUR BERDIRI DI 8 KAMAR PRIBADI ---
  const addPcDesk = (
    id: string,
    gx: number,
    gy: number,
    deskTop: string,
    deskSide: string,
    deskDark: string,
    rgbColor: string,
    screenCols: [string, string, string],
    extra: 'server' | 'retro' | 'cozy'
  ) => {
    push(id, { minX: gx, maxX: gx + 2.75, minY: gy, maxY: gy + 1.15 }, (ctx) => {
      const active = activeStationIds.has(id as SlotId);
      if (extra === 'server') {
        drawIsoBox(ctx, {
          gx,
          gy,
          gz: 0,
          dw: 0.72,
          dd: 0.96,
          dh: 27,
          topColor: '#334155',
          leftColor: '#1e293b',
          rightColor: '#0f172a',
          shadowAlpha: 0.22,
        });
        for (let r = 0; r < 3; r++) {
          if (Math.floor(timeSec * 4 + r * 1.4) % 2 === 0) {
            const pt = gridToIso(gx + 0.25, gy + 0.98, 6 + r * 6);
            ctx.fillStyle = r === 0 ? '#38bdf8' : '#4ade80';
            ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
          }
        }
        const dx = gx + 0.78;
        drawIsoBox(ctx, {
          gx: dx,
          gy,
          gz: 0,
          dw: 2.02,
          dd: 1.08,
          dh: 12,
          topColor: deskTop,
          leftColor: deskSide,
          rightColor: deskDark,
          shadowAlpha: 0.22,
        });
        const sr0 = gridToIso(dx + 0.05, gy + 1.08, 11);
        const sr1 = gridToIso(dx + 1.98, gy + 1.08, 11);
        drawPixelLine(ctx, sr0.x, sr0.y, sr1.x, sr1.y, rgbColor);
        for (const mx of [dx + 0.16, dx + 1.08]) {
          drawIsoBox(ctx, {
            gx: mx,
            gy: gy + 0.18,
            gz: 14,
            dw: 0.78,
            dd: 0.16,
            dh: 11,
            topColor: '#334155',
            leftColor: '#0f172a',
            rightColor: '#1e293b',
          });
          const sc = Math.floor(timeSec * (active ? 10 : 4)) % 3;
          for (let li = 0; li < 3; li++) {
            const lz = 16 + li * 3;
            const a = gridToIso(mx + 0.08, gy + 0.36, lz);
            const b = gridToIso(mx + 0.38 + ((li + sc) % 3) * 0.12, gy + 0.36, lz);
            drawPixelLine(ctx, a.x, a.y, b.x, b.y, screenCols[(li + sc) % 3]);
          }
        }
        return;
      }

      drawIsoBox(ctx, {
        gx,
        gy,
        gz: 0,
        dw: 2.68,
        dd: 1.08,
        dh: 12,
        topColor: deskTop,
        leftColor: deskSide,
        rightColor: deskDark,
        shadowAlpha: 0.22,
      });
      const r0 = gridToIso(gx + 0.05, gy + 1.08, 11);
      const r1 = gridToIso(gx + 2.62, gy + 1.08, 11);
      drawPixelLine(ctx, r0.x, r0.y, r1.x, r1.y, rgbColor);
      for (const mx of [gx + 0.2, gx + 1.1]) {
        drawIsoBox(ctx, {
          gx: mx,
          gy: gy + 0.18,
          gz: 14,
          dw: 0.8,
          dd: 0.16,
          dh: 11,
          topColor: '#334155',
          leftColor: '#0f172a',
          rightColor: '#1e293b',
        });
        const sc = Math.floor(timeSec * (active ? 10 : 4)) % 3;
        for (let li = 0; li < 3; li++) {
          const lz = 16 + li * 3;
          const a = gridToIso(mx + 0.08, gy + 0.36, lz);
          const b = gridToIso(mx + 0.4 + ((li + sc) % 3) * 0.12, gy + 0.36, lz);
          drawPixelLine(ctx, a.x, a.y, b.x, b.y, screenCols[(li + sc) % 3]);
        }
      }
      if (extra === 'cozy') {
        drawIsoBox(ctx, {
          gx: gx + 2.1,
          gy: gy + 0.22,
          gz: 12,
          dw: 0.34,
          dd: 0.34,
          dh: 4,
          topColor: '#f9a8d4',
          leftColor: '#f472b6',
          rightColor: '#db2777',
        });
        drawIsoPrism(ctx, {
          baseGrid: makeGridOctagon(gx + 2.3, gy + 0.76, 0.16),
          gz: 12,
          dh: 5,
          topColor: '#86efac',
          leftColor: '#22c55e',
          rightColor: '#15803d',
        });
      }
    });
  };

  addPcDesk('ilkom_1', 11.25, 5.2, '#3b374d', '#282436', '#1b1826', '#38bdf8', ['#38bdf8', '#4ade80', '#818cf8'], 'server');
  addPcDesk('ilkom_2', 17.28, 5.2, '#57534e', '#44403c', '#292524', '#fb923c', ['#fb923c', '#fde047', '#f97316'], 'retro');
  addPcDesk('ilkom_3', 23.28, 5.2, '#f5e6d3', '#e2ccb4', '#c7ad91', '#c084fc', ['#c084fc', '#f472b6', '#93c5fd'], 'cozy');

  // Kedokteran
  push('kedokteran', { minX: 29.25, maxX: 32.0, minY: 5.2, maxY: 6.32 }, (ctx) => {
    const active = activeStationIds.has('kedokteran');
    drawIsoBox(ctx, {
      gx: 29.28,
      gy: 5.22,
      gz: 0,
      dw: 2.65,
      dd: 1.08,
      dh: 12,
      topColor: '#f1f5f9',
      leftColor: '#cbd5e1',
      rightColor: '#94a3b8',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: 29.5,
      gy: 5.42,
      gz: 12,
      dw: 0.52,
      dd: 0.45,
      dh: 5,
      topColor: '#ffffff',
      leftColor: '#e2e8f0',
      rightColor: '#ef4444',
    });
    drawIsoBox(ctx, {
      gx: 30.65,
      gy: 5.36,
      gz: 12,
      dw: 0.65,
      dd: 0.35,
      dh: 8,
      topColor: '#334155',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
    });
    const ekg = gridToIso(30.95, 5.72, 16);
    ctx.fillStyle = active || Math.sin(timeSec * 6) > 0 ? '#4ade80' : '#166534';
    ctx.fillRect(Math.round(ekg.x) - 3, Math.round(ekg.y), 6, 1);
  });

  // Biologi
  push('biologi_ter', { minX: 5.2, maxX: 6.38, minY: 10.22, maxY: 11.05 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 5.22,
      gy: 10.25,
      gz: 0,
      dw: 1.08,
      dd: 0.78,
      dh: 10,
      topColor: '#8d5b3c',
      leftColor: '#6b432b',
      rightColor: '#4f301e',
      shadowAlpha: 0.2,
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(5.76, 10.64, 0.32),
      topGrid: makeGridOctagon(5.76, 10.64, 0.14),
      gz: 10,
      dh: 9,
      topColor: '#86efac',
      leftColor: '#22c55e',
      rightColor: '#15803d',
    });
    drawIsoBox(ctx, {
      gx: 5.24,
      gy: 10.27,
      gz: 10,
      dw: 1.04,
      dd: 0.74,
      dh: 13,
      topColor: 'rgba(186,230,253,0.24)',
      leftColor: 'rgba(147,197,253,0.14)',
      rightColor: 'rgba(125,211,252,0.12)',
      outlineColor: '#86efac',
    });
  });
  push('biologi_mic', { minX: 5.2, maxX: 6.38, minY: 11.1, maxY: 12.65 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 5.22,
      gy: 11.12,
      gz: 0,
      dw: 1.12,
      dd: 1.48,
      dh: 12,
      topColor: '#b5835a',
      leftColor: '#855a3b',
      rightColor: '#634129',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: 5.56,
      gy: 11.62,
      gz: 12,
      dw: 0.42,
      dd: 0.42,
      dh: 3,
      topColor: '#eab308',
      leftColor: '#ca8a04',
      rightColor: '#a16207',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(5.8, 11.82, 0.14),
      topGrid: makeGridOctagon(5.86, 11.82, 0.1),
      gz: 15,
      dh: 9,
      topColor: '#fef08a',
      leftColor: '#eab308',
      rightColor: '#a16207',
    });
  });

  // Farmasi
  push('farmasi_desk', { minX: 5.2, maxX: 6.38, minY: 15.2, maxY: 17.65 }, (ctx) => {
    const active = activeStationIds.has('farmasi');
    drawIsoBox(ctx, {
      gx: 5.22,
      gy: 15.22,
      gz: 0,
      dw: 1.12,
      dd: 2.38,
      dh: 12,
      topColor: '#a67b5b',
      leftColor: '#7a553c',
      rightColor: '#5c3e2b',
      shadowAlpha: 0.22,
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(5.78, 15.72, 0.22),
      topGrid: makeGridOctagon(5.78, 15.72, 0.28),
      gz: 12,
      dh: 5,
      topColor: '#e2e8f0',
      leftColor: '#cbd5e1',
      rightColor: '#94a3b8',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(5.8, 16.45, 0.26),
      topGrid: makeGridOctagon(5.8, 16.45, 0.09),
      gz: 12,
      dh: 9,
      topColor: active ? '#5eead4' : '#2dd4bf',
      leftColor: '#14b8a6',
      rightColor: '#0f766e',
    });
    drawIsoBox(ctx, {
      gx: 5.5,
      gy: 17.05,
      gz: 12,
      dw: 0.28,
      dd: 0.28,
      dh: 6,
      topColor: '#fde68a',
      leftColor: '#f59e0b',
      rightColor: '#b45309',
    });
  });

  // Geografi (x 35..41)
  push('geografi_desk', { minX: 37.1, maxX: 40.3, minY: 10.2, maxY: 11.35 }, (ctx) => {
    const active = activeStationIds.has('geografi');
    drawIsoBox(ctx, {
      gx: 37.15,
      gy: 10.22,
      gz: 0,
      dw: 3.1,
      dd: 1.08,
      dh: 12,
      topColor: '#b07b4c',
      leftColor: '#825634',
      rightColor: '#5e3c23',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: 37.4,
      gy: 10.55,
      gz: 12,
      dw: 0.72,
      dd: 0.24,
      dh: 3,
      topColor: '#fef3c7',
      leftColor: '#fde68a',
      rightColor: '#d97706',
    });
    const gc = gridToIso(38.75, 10.75, 22);
    const gx0 = Math.round(gc.x);
    const gy0 = Math.round(gc.y);
    const r = 7;
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(gx0 - r, gy0 - r + 2, r * 2, r * 2 - 4);
    ctx.fillRect(gx0 - r + 2, gy0 - r, r * 2 - 4, r * 2);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(gx0 - r + 1, gy0 - r + 2, r * 2 - 2, r * 2 - 4);
    ctx.fillRect(gx0 - r + 2, gy0 - r + 1, r * 2 - 4, r * 2 - 2);
    const phase = (timeSec * (active ? 8.5 : 1.7)) % 10;
    const o1 = Math.round(((phase % 10) / 10) * 10 - 5);
    const o2 = Math.round((((phase + 5) % 10) / 10) * 10 - 5);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(gx0 + o1 - 2, gy0 - 3, 4, 3);
    ctx.fillRect(gx0 + o2 - 1, gy0 + 1, 3, 3);
  });

  // Bahasa Inggris (Rak buku rapat dinding belakang y=15.15, meja podcast terbuka penuh!)
  push('ing_shelf', { minX: 36.1, maxX: 39.3, minY: 15.15, maxY: 16.02 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 36.15,
      gy: 15.18,
      gz: 0,
      dw: 3.1,
      dd: 0.82,
      dh: 32,
      topColor: '#8d5b3c',
      leftColor: '#694128',
      rightColor: '#4c2e1c',
      shadowAlpha: 0.24,
    });
    const spines = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#a855f7', '#ec4899', '#eab308'];
    for (let s = 0; s < 3; s++) {
      const sz = 5 + s * 8;
      for (let b = 0; b < 9; b++) {
        const bx = 36.28 + b * 0.32;
        fillCrispPolygon(
          ctx,
          [
            gridToIso(bx, 16.01, sz + 5),
            gridToIso(bx + 0.25, 16.01, sz + 5),
            gridToIso(bx + 0.25, 16.01, sz),
            gridToIso(bx, 16.01, sz),
          ],
          spines[(b + s * 2) % spines.length]
        );
      }
    }
  });
  push('ing_floor_lamp', { minX: 39.8, maxX: 40.45, minY: 15.25, maxY: 15.85 }, (ctx) => {
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(40.12, 15.55, 0.22),
      gz: 0,
      dh: 3,
      topColor: '#78350f',
      leftColor: '#5c280a',
      rightColor: '#451a03',
    });
    drawIsoBox(ctx, {
      gx: 40.06,
      gy: 15.49,
      gz: 3,
      dw: 0.12,
      dd: 0.12,
      dh: 23,
      topColor: '#b45309',
      leftColor: '#78350f',
      rightColor: '#451a03',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(40.12, 15.55, 0.34),
      topGrid: makeGridOctagon(40.12, 15.55, 0.18),
      gz: 24,
      dh: 9,
      topColor: atm.indoorLampsActive ? '#fef08a' : '#f1f5f9',
      leftColor: atm.indoorLampsActive ? '#ffd28a' : '#e2e8f0',
      rightColor: atm.indoorLampsActive ? '#f59e0b' : '#cbd5e1',
    });
  });
  push('ing_podcast_desk', { minX: 36.5, maxX: 37.9, minY: 16.6, maxY: 17.5 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 36.54,
      gy: 16.62,
      gz: 0,
      dw: 1.32,
      dd: 0.84,
      dh: 10,
      topColor: '#b07a4f',
      leftColor: '#825534',
      rightColor: '#5e3c23',
      highlightColor: '#d9a679',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: 37.1,
      gy: 16.76,
      gz: 10,
      dw: 0.58,
      dd: 0.44,
      dh: 1.8,
      topColor: '#fffbeb',
      leftColor: '#991b1b',
      rightColor: '#7f1d1d',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(37.55, 17.28, 0.14),
      gz: 10,
      dh: 4,
      topColor: '#5c3520',
      leftColor: '#f8fafc',
      rightColor: '#cbd5e1',
    });
    const steam = gridToIso(37.55, 17.28, 15 + (Math.floor(timeSec * 3) % 4));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(Math.round(steam.x), Math.round(steam.y), 1, 2);
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(36.82, 17.0, 0.18),
      gz: 10,
      dh: 1.5,
      topColor: '#334155',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
    });
    drawIsoBox(ctx, {
      gx: 36.76,
      gy: 16.94,
      gz: 11.5,
      dw: 0.12,
      dd: 0.12,
      dh: 8,
      topColor: '#64748b',
      leftColor: '#334155',
      rightColor: '#1e293b',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(36.84, 17.0, 0.17),
      gz: 19,
      dh: 6,
      topColor: '#e2e8f0',
      leftColor: '#94a3b8',
      rightColor: '#64748b',
    });
    const micLed = gridToIso(36.98, 17.1, 20);
    ctx.fillStyle = activeStationIds.has('bahasa_inggris') ? '#ef4444' : '#38bdf8';
    ctx.fillRect(Math.round(micLed.x), Math.round(micLed.y), 2, 1);
  });

  // --- 4. RUANG TENGAH / LOUNGE ---
  for (const [lx, ly, id] of [
    [15.8, 13.3, 'lounge_lamp_1'],
    [30.5, 13.3, 'lounge_lamp_2'],
  ] as const) {
    push(id, { minX: lx - 0.25, maxX: lx + 0.25, minY: ly - 0.25, maxY: ly + 0.25 }, (ctx) => {
      drawIsoBox(ctx, {
        gx: lx - 0.08,
        gy: ly - 0.08,
        gz: 0,
        dw: 0.16,
        dd: 0.16,
        dh: 23,
        topColor: '#8d5b3c',
        leftColor: '#6b432b',
        rightColor: '#4f301e',
      });
      drawIsoPrism(ctx, {
        baseGrid: makeGridOctagon(lx, ly, 0.34),
        topGrid: makeGridOctagon(lx, ly, 0.18),
        gz: 22,
        dh: 9,
        topColor: atm.indoorLampsActive ? '#fef08a' : '#f1f5f9',
        leftColor: atm.indoorLampsActive ? '#ffd28a' : '#e2e8f0',
        rightColor: atm.indoorLampsActive ? '#f59e0b' : '#cbd5e1',
      });
    });
  }

  push('sofa_back_l', { minX: 16.8, maxX: 17.28, minY: 13.1, maxY: 17.45 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 16.82,
      gy: 13.15,
      gz: 6,
      dw: 0.44,
      dd: 4.3,
      dh: 9,
      topColor: '#5da6b5',
      leftColor: '#3d7987',
      rightColor: '#2c5a66',
    });
  });
  push('sofa_back_r', { minX: 17.28, maxX: 24.52, minY: 13.1, maxY: 13.58 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 17.25,
      gy: 13.15,
      gz: 6,
      dw: 7.25,
      dd: 0.42,
      dh: 9,
      topColor: '#5da6b5',
      leftColor: '#3d7987',
      rightColor: '#2c5a66',
    });
  });
  for (const [cx, id] of [
    [19.25, 'coffee_1'],
    [22.05, 'coffee_2'],
  ] as const) {
    push(id, { minX: cx, maxX: cx + 1.75, minY: 15.2, maxY: 16.3 }, (ctx) => {
      drawIsoBox(ctx, {
        gx: cx,
        gy: 15.25,
        gz: 0,
        dw: 1.75,
        dd: 1.0,
        dh: 8,
        topColor: '#a66e46',
        leftColor: '#7a4d2f',
        rightColor: '#593620',
        shadowAlpha: 0.24,
      });
      if (id === 'coffee_1') {
        // Cangkir kopi + Permainan Bom Sambung Kata (💣🔤) di atas Meja Kopi 1!
        drawIsoPrism(ctx, {
          baseGrid: makeGridOctagon(cx + 0.42, 15.72, 0.15),
          gz: 8,
          dh: 3,
          topColor: '#5c3520',
          leftColor: '#f8fafc',
          rightColor: '#cbd5e1',
        });
        // Tumpukan kartu huruf kuning-putih
        drawIsoBox(ctx, {
          gx: cx + 1.18,
          gy: 15.58,
          gz: 8,
          dw: 0.38,
          dd: 0.34,
          dh: 2.5,
          topColor: '#fef08a',
          leftColor: '#f8fafc',
          rightColor: '#cbd5e1',
          shadowAlpha: 0,
        });
        // Bom pixel hitam + kilau + sumbu api berkedip!
        const bp = gridToIso(cx + 0.92, 15.78, 12);
        const bx = Math.round(bp.x);
        const by = Math.round(bp.y);
        ctx.fillStyle = ISO_OUTLINE;
        ctx.beginPath();
        ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#27273a';
        ctx.beginPath();
        ctx.arc(bx, by, 4.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.fillRect(bx - 2, by - 2, 2, 2); // kilau bom
        // Leher sumbu & percikan api
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(bx - 1, by - 6, 3, 2);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(bx + 1, by - 8, 2, 2);
        const sparkOn = Math.floor(nowMs / 180) % 2 === 0;
        ctx.fillStyle = sparkOn ? '#fde047' : '#ef4444';
        ctx.fillRect(bx + 2, by - 10, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + 3, by - 9, 1, 1);
      } else {
        // Spin the Wheel di atas Meja Kopi 2!
        const wheelState = social?.wheel;
        const wc = gridToIso(cx + 0.9, 15.75, 16);
        const wBase = gridToIso(cx + 0.9, 15.75, 8);
        // Tiang penyangga kayu
        drawPixelLine(ctx, wBase.x - 4, wBase.y, wc.x, wc.y, '#593620');
        drawPixelLine(ctx, wBase.x + 4, wBase.y, wc.x, wc.y, '#7a4d2f');
        ctx.fillStyle = '#593620';
        ctx.fillRect(Math.round(wBase.x) - 5, Math.round(wBase.y) - 1, 10, 3);

        // Hitung rotasi roda real-time (sinkron spinStartedAt)
        let angleRad = 0;
        if (wheelState) {
          if (wheelState.spinning && wheelState.spinStartedAt > 0) {
            const t = Math.max(0, Math.min(1, (nowMs - wheelState.spinStartedAt) / 4000));
            const easeOut = 1 - Math.pow(1 - t, 3);
            angleRad = ((wheelState.targetAngleDeg * easeOut) * Math.PI) / 180;
          } else {
            angleRad = ((wheelState.targetAngleDeg % 360) * Math.PI) / 180;
          }
        }
        const segColors = ['#f87171', '#fbbf24', '#4ade80', '#38bdf8', '#c084fc', '#fb923c'];
        const segCount = Math.max(4, Math.min(8, wheelState?.options.length ?? 6));
        const r = 8;
        ctx.save();
        ctx.translate(Math.round(wc.x), Math.round(wc.y));
        ctx.fillStyle = ISO_OUTLINE;
        ctx.beginPath();
        ctx.arc(0, 0, r + 1.4, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < segCount; i++) {
          const a0 = angleRad + (i * Math.PI * 2) / segCount;
          const a1 = angleRad + ((i + 1) * Math.PI * 2) / segCount;
          ctx.fillStyle = segColors[i % segColors.length];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, r, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        // Pusat hub & jarum penunjuk atas
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-1.5, -1.5, 3, 3);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-2, -r - 3, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -r - 2, 2, 1);
        ctx.restore();
      }
    });
  }

  // --- 4B. LIFT ACCESS ROOFTOP + 3 PAPAN SOSIAL RUANG TENGAH ---
  // 1) Lift / Tangga Akses Rooftop (tengah dinding belakang Lounge: 21.8..24.2, y=10.12..10.65)
  push('rooftop_lift', APARTMENT_PORTALS.rooftopLift.footprint, (ctx) => {
    const f = APARTMENT_PORTALS.rooftopLift.footprint;
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: f.minY,
      gz: 0,
      dw: f.maxX - f.minX,
      dd: f.maxY - f.minY,
      dh: 30,
      topColor: '#475569',
      leftColor: '#334155',
      rightColor: '#1e293b',
      highlightColor: '#94a3b8',
      shadowAlpha: 0.22,
    });
    // Pintu ganda lift metalik
    drawIsoWallPanel(ctx, 'right', f.minX + 0.28, f.maxX - 0.28, 1, 22, f.maxY + 0.01, '#cbd5e1', ISO_OUTLINE);
    const midTop = gridToIso((f.minX + f.maxX) / 2, f.maxY + 0.02, 22);
    const midBot = gridToIso((f.minX + f.maxX) / 2, f.maxY + 0.02, 1);
    drawPixelLine(ctx, midTop.x, midTop.y, midBot.x, midBot.y, '#334155');
    // Indikator panah cyan menyala di atas pintu lift
    drawIsoWallPanel(ctx, 'right', f.minX + 0.72, f.maxX - 0.72, 24, 28, f.maxY + 0.02, '#0f172a', '#38bdf8');
    const arrowPt = gridToIso((f.minX + f.maxX) / 2, f.maxY + 0.04, 26);
    const blink = Math.floor(timeSec * 2.5) % 2 === 0;
    ctx.fillStyle = blink ? '#38bdf8' : '#7dd3fc';
    ctx.fillRect(Math.round(arrowPt.x) - 1, Math.round(arrowPt.y) - 1, 3, 2);
    ctx.fillRect(Math.round(arrowPt.x), Math.round(arrowPt.y) - 2, 1, 1);
    // Tombol panggil lift di sisi kanan
    const btnPt = gridToIso(f.maxX - 0.14, f.maxY + 0.03, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(Math.round(btnPt.x), Math.round(btnPt.y), 2, 2);
  });

  // 1B) Lonceng & Panel Mode Petak Umpet (Ruang Tengah: 31.8..32.8, y=11.7..12.7)
  push('hide_seek_bell', LOUNGE_SOCIAL_PROPS.hideSeekBell.footprint, (ctx) => {
    const f = LOUNGE_SOCIAL_PROPS.hideSeekBell.footprint;
    const cx = (f.minX + f.maxX) / 2;
    const cy = (f.minY + f.maxY) / 2;
    // Pedestal kayu + taplak merah + lonceng emas berkilau!
    drawIsoBox(ctx, {
      gx: f.minX + 0.1,
      gy: f.minY + 0.1,
      gz: 0,
      dw: 0.8,
      dd: 0.8,
      dh: 11,
      topColor: '#ef4444',
      leftColor: '#9a5b32',
      rightColor: '#734020',
      shadowAlpha: 0.22,
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(cx, cy, 0.28),
      topGrid: makeGridOctagon(cx, cy, 0.1),
      gz: 11,
      dh: 7,
      topColor: '#fef08a',
      leftColor: '#facc15',
      rightColor: '#ca8a04',
    });
    const bellTop = gridToIso(cx, cy, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(Math.round(bellTop.x) - 1, Math.round(bellTop.y) - 1, 2, 2);
    const sign = gridToIso(cx, cy, 26);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(Math.round(sign.x) - 21, Math.round(sign.y) - 5, 42, 8);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 5.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PETAK UMPET', Math.round(sign.x), Math.round(sign.y) + 1);
  });

  // 2) Whiteboard Coret-Coret Real-Time (dinding Lounge kiri-tengah: 15.65..18.25)
  push('lounge_whiteboard', LOUNGE_SOCIAL_PROPS.whiteboard.footprint, (ctx) => {
    const f = LOUNGE_SOCIAL_PROPS.whiteboard.footprint;
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: f.minY,
      gz: 7,
      dw: f.maxX - f.minX,
      dd: 0.24,
      dh: 18,
      topColor: '#94a3b8',
      leftColor: '#64748b',
      rightColor: '#475569',
      shadowAlpha: 0.12,
    });
    // Permukaan papan putih + thumbnail hasil gambar real-time 64x40!
    const fy = f.minY + 0.25;
    drawIsoWallPanel(ctx, 'right', f.minX + 0.1, f.maxX - 0.1, 8.5, 23.5, fy, '#f8fafc', ISO_OUTLINE);
    const wbCanvas = getWhiteboardThumbnailCanvas(social?.whiteboardGrid ?? '');
    drawIsoProjectedImage(
      ctx,
      wbCanvas,
      gridToIso(f.minX + 0.14, fy + 0.01, 23.1),
      gridToIso(f.maxX - 0.14, fy + 0.01, 23.1),
      gridToIso(f.minX + 0.14, fy + 0.01, 8.9)
    );
    // Rak spidol warna-warni di bawah papan
    drawIsoBox(ctx, {
      gx: f.minX + 0.35,
      gy: f.minY + 0.18,
      gz: 6.5,
      dw: 1.8,
      dd: 0.22,
      dh: 1.5,
      topColor: '#cbd5e1',
      leftColor: '#94a3b8',
      rightColor: '#64748b',
    });
    for (const [mx, mc] of [
      [f.minX + 0.55, '#ef4444'],
      [f.minX + 0.95, '#3b82f6'],
      [f.minX + 1.35, '#22c55e'],
    ] as const) {
      const mp = gridToIso(mx, fy + 0.08, 8);
      ctx.fillStyle = mc;
      ctx.fillRect(Math.round(mp.x), Math.round(mp.y), 3, 1);
    }
  });

  // 3) Papan Mading / Sticky Notes Permanen (dinding Lounge kanan-tengah: 27.65..30.25)
  push('lounge_mading', LOUNGE_SOCIAL_PROPS.mading.footprint, (ctx) => {
    const f = LOUNGE_SOCIAL_PROPS.mading.footprint;
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: f.minY,
      gz: 7,
      dw: f.maxX - f.minX,
      dd: 0.24,
      dh: 18,
      topColor: '#9c6644',
      leftColor: '#7f4f24',
      rightColor: '#582f0e',
      shadowAlpha: 0.12,
    });
    const fy = f.minY + 0.25;
    drawIsoWallPanel(ctx, 'right', f.minX + 0.12, f.maxX - 0.12, 8.5, 23.5, fy, '#c68b59', ISO_OUTLINE);
    // Tampilkan sticky notes mini sesuai catatan yang tertempel!
    const noteColorHex: Record<string, string> = {
      yellow: '#fef08a',
      pink: '#fbcfe8',
      blue: '#bae6fd',
      green: '#bbf7d0',
      lavender: '#e9d5ff',
    };
    const notes = social?.mading ?? [];
    const displayCount = notes.length > 0 ? Math.min(12, notes.length) : 3;
    const defaultCols = ['#fef08a', '#fbcfe8', '#bae6fd'];
    for (let i = 0; i < displayCount; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const nx = f.minX + 0.26 + col * 0.56;
      const nz = 19.6 - row * 4.4;
      const fill = notes.length > 0 ? (noteColorHex[notes[i].color] ?? '#fef08a') : defaultCols[i % 3];
      drawIsoWallPanel(ctx, 'right', nx, nx + 0.44, nz, nz + 3.4, fy + 0.02, fill, '#5c3a21');
      // Pin merah kecil di atas note
      const pinPt = gridToIso(nx + 0.22, fy + 0.03, nz + 3.1);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(Math.round(pinPt.x), Math.round(pinPt.y), 1, 1);
    }
  });

  // 4) Bingkai Foto Ruang Tengah (dinding kanan Lounge: 34.45..34.88, y: 14.1..15.9)
  push('lounge_photo_frame', LOUNGE_SOCIAL_PROPS.photoFrame.footprint, (ctx) => {
    const f = LOUNGE_SOCIAL_PROPS.photoFrame.footprint;
    drawIsoBox(ctx, {
      gx: f.minX + 0.18,
      gy: f.minY,
      gz: 9,
      dw: 0.22,
      dd: f.maxY - f.minY,
      dh: 16,
      topColor: '#b07b4c',
      leftColor: '#8d5b3c',
      rightColor: '#5c3a21',
      shadowAlpha: 0.12,
    });
    const fx = f.minX + 0.17;
    drawIsoWallPanel(ctx, 'left', f.minY + 0.12, f.maxY - 0.12, 10.5, 23.5, fx, '#1e293b', ISO_OUTLINE);
    const img = getFramedPhotoImage(social?.framedPhoto?.dataUrl);
    if (img) {
      drawIsoProjectedImage(
        ctx,
        img,
        gridToIso(fx - 0.01, f.minY + 0.16, 23.1),
        gridToIso(fx - 0.01, f.maxY - 0.16, 23.1),
        gridToIso(fx - 0.01, f.minY + 0.16, 10.9)
      );
    } else {
      // Ilustrasi default pemandangan senja hangat sebelum ada foto dipajang
      drawIsoWallPanel(ctx, 'left', f.minY + 0.16, f.maxY - 0.16, 17, 23.1, fx - 0.01, '#f97316', null);
      drawIsoWallPanel(ctx, 'left', f.minY + 0.16, f.maxY - 0.16, 10.9, 17, fx - 0.01, '#3b82f6', null);
      const sunPt = gridToIso(fx - 0.02, (f.minY + f.maxY) / 2, 19);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(sunPt.x) - 2, Math.round(sunPt.y) - 2, 4, 4);
    }
  });
  push('tv_console', { minX: 27.2, maxX: 29.6, minY: 13.1, maxY: 14.2 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 27.25,
      gy: 13.15,
      gz: 0,
      dw: 2.3,
      dd: 1.0,
      dh: 9,
      topColor: '#52445c',
      leftColor: '#3b3042',
      rightColor: '#292130',
      shadowAlpha: 0.24,
    });
    drawIsoBox(ctx, {
      gx: 27.5,
      gy: 13.38,
      gz: 9,
      dw: 1.8,
      dd: 0.18,
      dh: 14,
      topColor: '#1e293b',
      leftColor: '#38bdf8',
      rightColor: '#0f172a',
    });
  });

  // Radio Retro Ruang Tengah
  push('lounge_radio', RADIO_PROP.footprint, (ctx) => {
    const f = RADIO_PROP.footprint;
    drawIsoBox(ctx, {
      gx: f.minX + 0.04,
      gy: f.minY + 0.04,
      gz: 0,
      dw: 0.82,
      dd: 0.72,
      dh: 9,
      topColor: '#9c6644',
      leftColor: '#75492e',
      rightColor: '#54321e',
      shadowAlpha: 0.24,
    });
    drawIsoBox(ctx, {
      gx: f.minX + 0.12,
      gy: f.minY + 0.14,
      gz: 9,
      dw: 0.66,
      dd: 0.48,
      dh: 7,
      topColor: '#b45309',
      leftColor: '#78350f',
      rightColor: '#451a03',
      highlightColor: '#f59e0b',
    });
    const dialPt = gridToIso(f.minX + 0.46, f.minY + 0.62, 13);
    ctx.fillStyle = bgmPlaying ? '#fde047' : '#64748b';
    ctx.fillRect(Math.round(dialPt.x) - 3, Math.round(dialPt.y) - 1, 5, 2);
    const ledPt = gridToIso(f.minX + 0.24, f.minY + 0.62, 14);
    ctx.fillStyle = weather === 'rain' ? '#38bdf8' : '#4ade80';
    ctx.fillRect(Math.round(ledPt.x), Math.round(ledPt.y), 2, 2);
    const ant0 = gridToIso(f.minX + 0.68, f.minY + 0.22, 16);
    const ant1 = gridToIso(f.minX + 0.85, f.minY + 0.05, 25);
    drawPixelLine(ctx, ant0.x, ant0.y, ant1.x, ant1.y, '#cbd5e1');
  });

  // --- 5. KAMAR MANDI BERSAMA (Kiri-Bawah Indoor) ---
  push('bath_sink', { minX: 6.2, maxX: 7.0, minY: 22.8, maxY: 24.4 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 6.22,
      gy: 22.85,
      gz: 0,
      dw: 0.72,
      dd: 1.5,
      dh: 11,
      topColor: '#f8fafc',
      leftColor: '#cbd5e1',
      rightColor: '#94a3b8',
      shadowAlpha: 0.18,
    });
    drawIsoBox(ctx, {
      gx: 6.32,
      gy: 23.1,
      gz: 11,
      dw: 0.45,
      dd: 0.95,
      dh: 1.5,
      topColor: '#bae6fd',
      leftColor: '#e2e8f0',
      rightColor: '#cbd5e1',
    });
    drawIsoBox(ctx, {
      gx: 6.16,
      gy: 23.1,
      gz: 14,
      dw: 0.1,
      dd: 1.0,
      dh: 12,
      topColor: '#e0f2fe',
      leftColor: '#bae6fd',
      rightColor: '#7dd3fc',
      outlineColor: '#475569',
    });
  });

  for (const sh of SHOWER_BOOTHS) {
    const f = sh.footprint;
    const running = activeShowerIds.has(sh.id);
    push(`head_${sh.id}`, { minX: f.minX + 0.5, maxX: f.maxX - 0.5, minY: f.minY, maxY: f.minY + 0.25 }, (ctx) => {
      const cx = (f.minX + f.maxX) / 2;
      drawIsoBox(ctx, {
        gx: cx - 0.08,
        gy: f.minY + 0.05,
        gz: 8,
        dw: 0.16,
        dd: 0.16,
        dh: 19,
        topColor: '#e2e8f0',
        leftColor: '#cbd5e1',
        rightColor: '#94a3b8',
      });
      drawIsoPrism(ctx, {
        baseGrid: makeGridOctagon(cx, f.minY + 0.35, 0.2),
        gz: 26,
        dh: 2,
        topColor: '#f8fafc',
        leftColor: '#94a3b8',
        rightColor: '#64748b',
      });
      if (running) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.lineWidth = 1;
        for (let k = -1; k <= 1; k++) {
          const top = gridToIso(cx + k * 0.16, f.minY + 0.45, 25);
          const bot = gridToIso(cx + k * 0.2, f.minY + 0.55, 6 + ((Math.floor(timeSec * 14) + k) % 4));
          ctx.beginPath();
          ctx.moveTo(top.x, top.y);
          ctx.lineTo(bot.x, bot.y);
          ctx.stroke();
        }
      }
    });
    push(`curtain_${sh.id}`, { minX: f.minX + 0.05, maxX: f.minX + 0.72, minY: f.maxY - 0.14, maxY: f.maxY }, (ctx) => {
      drawIsoBox(ctx, {
        gx: f.minX + 0.06,
        gy: f.maxY - 0.12,
        gz: 3,
        dw: running ? 1.55 : 0.62,
        dd: 0.1,
        dh: 19,
        topColor: '#e0f2fe',
        leftColor: 'rgba(186, 230, 253, 0.78)',
        rightColor: 'rgba(125, 211, 252, 0.7)',
        outlineColor: '#38bdf8',
      });
    });
  }

  // --- 6. DAPUR & RUANG MAKAN BERSAMA (Kulkas, Kompor, Wastafel, & Meja Makan 4-Segmen + 8 Piring!) ---
  push('kitchen_fridge', KITCHEN_PROPS.fridge.footprint, (ctx) => {
    const f = KITCHEN_PROPS.fridge.footprint;
    drawIsoBox(ctx, {
      gx: f.minX + 0.04,
      gy: f.minY + 0.04,
      gz: 0,
      dw: 1.15,
      dd: 0.88,
      dh: 29,
      topColor: '#e2f7f0',
      leftColor: '#b9e8dc',
      rightColor: '#86cbb9',
      highlightColor: '#ffffff',
      shadowAlpha: 0.24,
    });
    const split0 = gridToIso(f.minX + 0.06, f.maxY - 0.05, 19);
    const split1 = gridToIso(f.maxX - 0.08, f.maxY - 0.05, 19);
    drawPixelLine(ctx, split0.x, split0.y, split1.x, split1.y, '#475569');
    const hTop = gridToIso(f.maxX - 0.25, f.maxY - 0.03, 24);
    const hBot = gridToIso(f.maxX - 0.25, f.maxY - 0.03, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(Math.round(hTop.x), Math.round(hTop.y), 2, 4);
    ctx.fillRect(Math.round(hBot.x), Math.round(hBot.y), 2, 5);
    const mag = gridToIso(f.minX + 0.35, f.maxY - 0.03, 23);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(Math.round(mag.x), Math.round(mag.y), 2, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(Math.round(mag.x) + 3, Math.round(mag.y) + 1, 2, 2);
    if ((coLiving?.fridge.cookedDishes.length ?? 0) > 0) {
      ctx.fillStyle = Math.floor(timeSec * 3) % 2 === 0 ? '#4ade80' : '#bbf7d0';
      ctx.fillRect(Math.round(mag.x) + 1, Math.round(mag.y) - 3, 3, 2);
    }
  });

  push('kitchen_stove_sink', { minX: 17.0, maxX: 21.2, minY: 20.18, maxY: 21.15 }, (ctx) => {
    drawIsoBox(ctx, {
      gx: 17.02,
      gy: 20.2,
      gz: 0,
      dw: 4.15,
      dd: 0.9,
      dh: 12,
      topColor: '#e2e8f0',
      leftColor: '#b07a4f',
      rightColor: '#825534',
      shadowAlpha: 0.22,
    });
    // Kompor (kiri: 17.2..19.0)
    drawIsoBox(ctx, {
      gx: 17.2,
      gy: 20.3,
      gz: 12,
      dw: 1.75,
      dd: 0.68,
      dh: 1.5,
      topColor: '#334155',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(17.7, 20.64, 0.28),
      gz: 13.5,
      dh: 2.5,
      topColor: stoveActive ? '#f59e0b' : '#475569',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(18.5, 20.64, 0.24),
      gz: 13.5,
      dh: 4,
      topColor: '#e2e8f0',
      leftColor: '#94a3b8',
      rightColor: '#64748b',
    });
    if (stoveActive) {
      const fl = gridToIso(17.7, 20.64, 13.5 + (Math.floor(timeSec * 12) % 2));
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(Math.round(fl.x) - 3, Math.round(fl.y) + 1, 6, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(fl.x) - 2, Math.round(fl.y), 4, 2);
    }
    // Wastafel Dapur (kanan: 19.4..21.0)
    drawIsoBox(ctx, {
      gx: 19.42,
      gy: 20.32,
      gz: 11.5,
      dw: 1.45,
      dd: 0.62,
      dh: 1.2,
      topColor: '#7dd3fc',
      leftColor: '#94a3b8',
      rightColor: '#64748b',
    });
    drawIsoBox(ctx, {
      gx: 20.1,
      gy: 20.22,
      gz: 12.5,
      dw: 0.14,
      dd: 0.14,
      dh: 5,
      topColor: '#f8fafc',
      leftColor: '#cbd5e1',
      rightColor: '#94a3b8',
    });
  });

  // MEJA MAKAN PANJANG 8 KURSI: dipecah 4 segmen kolom X agar depth sorting kursi belakang vs meja vs kursi depan 100% PRESISI!
  const dtBox = KITCHEN_PROPS.diningTable;
  const colW = (dtBox.maxX - dtBox.minX) / 4;
  for (let col = 0; col < 4; col++) {
    const x0 = dtBox.minX + col * colW;
    const x1 = x0 + colW;
    push(`dining_tbl_c${col}`, { minX: x0, maxX: x1, minY: dtBox.minY, maxY: dtBox.maxY }, (ctx) => {
      // Kaki meja hanya di ujung kiri & kanan agar bawah meja terasa lega
      if (col === 0 || col === 3) {
        const legX = col === 0 ? x0 + 0.12 : x1 - 0.34;
        drawIsoBox(ctx, {
          gx: legX,
          gy: dtBox.minY + 0.1,
          gz: 0,
          dw: 0.22,
          dd: 0.22,
          dh: 8,
          topColor: '#6b432b',
          leftColor: '#5c3723',
          rightColor: '#3f2416',
        });
        drawIsoBox(ctx, {
          gx: legX,
          gy: dtBox.maxY - 0.32,
          gz: 0,
          dw: 0.22,
          dd: 0.22,
          dh: 8,
          topColor: '#6b432b',
          leftColor: '#5c3723',
          rightColor: '#3f2416',
        });
      }
      // Papan permukaan meja hangat (gz=7..10 -> kaki pemain belakang tertutup rapi, badan & kepala atas muncul jelas!)
      drawIsoBox(ctx, {
        gx: x0,
        gy: dtBox.minY,
        gz: 7,
        dw: colW,
        dd: dtBox.maxY - dtBox.minY,
        dh: 3,
        topColor: '#c9935e',
        leftColor: '#9c663b',
        rightColor: '#754929',
        highlightColor: '#e8ba8b',
        shadowAlpha: 0.14,
      });

      // Runner kain tengah meja
      drawIsoBox(ctx, {
        gx: x0 + 0.04,
        gy: dtBox.minY + 0.42,
        gz: 10,
        dw: colW - 0.08,
        dd: 0.3,
        dh: 0.4,
        topColor: '#f5e1c8',
        leftColor: '#e2c5a6',
        rightColor: '#d1b08e',
        outlineColor: null,
      });

      // Render 2 Slot Piring untuk kolom ini (slot `col` baris atas & slot `col + 4` baris bawah!)
      for (const slotIdx of [col, col + 4]) {
        const pSlotMeta = DINING_PLATE_SLOTS[slotIdx];
        const slotData = coLiving?.diningTable.find((s) => s.slotIndex === slotIdx);
        if (!pSlotMeta || !slotData || !slotData.dishId) continue;

        const platePos = gridToIso(pSlotMeta.gx, pSlotMeta.gy, 11);
        const spriteKey = slotData.portionsLeft > 0 ? slotData.dishId : 'empty_plate';
        const sprite = getItemSpriteCanvas(spriteKey);
        ctx.drawImage(sprite, Math.round(platePos.x - 8), Math.round(platePos.y - 11));

        // Animasi lilin menyala berkedip di atas Kue Ulang Tahun pada Meja Makan 8 Kursi!
        if (slotData.dishId === 'kue_ulang_tahun' && slotData.portionsLeft > 0) {
          const flick = Math.floor(timeSec * 12) % 2;
          const fx = Math.round(platePos.x);
          const fy = Math.round(platePos.y - 12);
          ctx.fillStyle = flick ? '#fef08a' : '#f97316';
          ctx.fillRect(fx - 3, fy - flick, 2, 2);
          ctx.fillRect(fx, fy - 1 - (1 - flick), 2, 2);
          ctx.fillRect(fx + 2, fy - flick, 2, 2);
        }

        // Titik indikator porsi tersisa (1..3 titik emas mungil di tepi piring)
        if (slotData.portionsLeft > 0) {
          for (let p = 0; p < slotData.portionsLeft; p++) {
            ctx.fillStyle = ISO_OUTLINE;
            ctx.fillRect(Math.round(platePos.x) - 4 + p * 3, Math.round(platePos.y) + 2, 3, 3);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(Math.round(platePos.x) - 3 + p * 3, Math.round(platePos.y) + 3, 1, 1);
          }
        }
      }
    });
  }

  // --- 7B. KOTAK JUAL KAYU (SHIPPING BIN), GERBANG DEPAN KE JALAN KOMPLEKS, & DEKORASI 8 KAMAR ---
  push('apt_shipping_bin', SHIPPING_BIN_PROP.footprint, (ctx) => {
    const f = SHIPPING_BIN_PROP.footprint;
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: f.minY,
      gz: 0,
      dw: f.maxX - f.minX,
      dd: f.maxY - f.minY,
      dh: 11,
      topColor: '#b45309',
      leftColor: '#92400e',
      rightColor: '#78350f',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: f.minX - 0.04,
      gy: f.minY - 0.04,
      gz: 10,
      dw: f.maxX - f.minX + 0.08,
      dd: f.maxY - f.minY + 0.08,
      dh: 2.5,
      topColor: '#d97706',
      leftColor: '#b45309',
      rightColor: '#78350f',
    });
    const coinPt = gridToIso((f.minX + f.maxX) / 2, f.maxY + 0.02, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.round(coinPt.x) - 2, Math.round(coinPt.y) - 2, 4, 4);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(Math.round(coinPt.x) - 1, Math.round(coinPt.y) - 1, 2, 2);
  });

  // Gerbang Depan Apartemen di tepi selatan halaman (menghubungkan ke Jalan Kompleks & Kafe!)
  push('apt_street_gate', APARTMENT_PORTALS.streetGate.footprint, (ctx) => {
    const f = APARTMENT_PORTALS.streetGate.footprint;
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: f.minY,
      gz: 0,
      dw: 0.62,
      dd: 0.8,
      dh: 30,
      topColor: '#cbd5e1',
      leftColor: '#94a3b8',
      rightColor: '#64748b',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: f.maxX - 0.62,
      gy: f.minY,
      gz: 0,
      dw: 0.62,
      dd: 0.8,
      dh: 30,
      topColor: '#cbd5e1',
      leftColor: '#94a3b8',
      rightColor: '#64748b',
      shadowAlpha: 0.22,
    });
    drawIsoBox(ctx, {
      gx: f.minX - 0.1,
      gy: f.minY,
      gz: 25,
      dw: f.maxX - f.minX + 0.2,
      dd: 0.82,
      dh: 7,
      topColor: '#334155',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
    });
    const sp = gridToIso((f.minX + f.maxX) / 2, f.maxY, 29);
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('JALAN KAFE ▼', Math.round(sp.x), Math.round(sp.y + 1));
  });

  // Dekorasi Custom & Akuarium Mini (live swimming pixel fish!) di ke-8 Kamar Pribadi!
  if (economy?.roomDecor) {
    for (const slotMeta of SLOT_LIST) {
      const sid = slotMeta.id;
      const placed = economy.roomDecor[sid];
      if (!placed) continue;
      const anchors = ROOM_DECOR_ANCHORS[sid];

      for (const anchorKey of ['wall', 'corner_a', 'corner_b', 'aquarium'] as DecorAnchorId[]) {
        const decorId = placed[anchorKey] as DecorItemId | undefined;
        if (!decorId) continue;
        const pos = anchors[anchorKey];

        if (anchorKey === 'wall') {
          push(`dec_${sid}_${anchorKey}`, { minX: pos.gx - 0.6, maxX: pos.gx + 0.6, minY: pos.gy, maxY: pos.gy + 0.14 }, (ctx) => {
            if (decorId === 'lampu_neon') {
              drawIsoWallPanel(ctx, 'right', pos.gx - 0.55, pos.gx + 0.55, 25, 31, pos.gy, '#0f172a', '#38bdf8');
              const pA = gridToIso(pos.gx - 0.42, pos.gy + 0.02, 28);
              const pB = gridToIso(pos.gx + 0.42, pos.gy + 0.02, 28);
              drawPixelLine(ctx, pA.x, pA.y, pB.x, pB.y, '#f472b6');
              drawPixelLine(ctx, pA.x, pA.y + 2, pB.x, pB.y + 2, '#38bdf8');
            } else {
              // Poster Retro Synthwave
              drawIsoWallPanel(ctx, 'right', pos.gx - 0.48, pos.gx + 0.48, 22, 34, pos.gy, '#1e1b4b', '#f472b6');
              drawIsoWallPanel(ctx, 'right', pos.gx - 0.36, pos.gx + 0.36, 27, 32, pos.gy + 0.02, '#fb923c', null);
              drawIsoWallPanel(ctx, 'right', pos.gx - 0.36, pos.gx + 0.36, 23, 27, pos.gy + 0.02, '#6366f1', null);
            }
          });
          continue;
        }

        if (anchorKey === 'aquarium' && decorId === 'akuarium') {
          const fishList = economy.aquariums?.[sid] ?? [];
          push(`aq_${sid}`, { minX: pos.gx - 0.48, maxX: pos.gx + 0.48, minY: pos.gy - 0.38, maxY: pos.gy + 0.38 }, (ctx) => {
            // Meja kayu pendek + tangki kaca biru bercahaya + ikan hidup berenang!
            drawIsoBox(ctx, {
              gx: pos.gx - 0.46,
              gy: pos.gy - 0.35,
              gz: 0,
              dw: 0.92,
              dd: 0.7,
              dh: 9,
              topColor: '#8d5b3c',
              leftColor: '#6b432b',
              rightColor: '#4f301e',
              shadowAlpha: 0.2,
            });
            drawIsoBox(ctx, {
              gx: pos.gx - 0.42,
              gy: pos.gy - 0.32,
              gz: 9,
              dw: 0.84,
              dd: 0.64,
              dh: 11,
              topColor: 'rgba(186, 230, 253, 0.55)',
              leftColor: 'rgba(56, 189, 248, 0.45)',
              rightColor: 'rgba(14, 165, 233, 0.4)',
              outlineColor: '#7dd3fc',
            });
            // Ikan pixel berenang pelan di dalam kaca akuarium (maks 3 ikan!)
            fishList.slice(0, 3).forEach((f, idx) => {
              const phase = timeSec * (1.2 + idx * 0.35) + idx * 2.1;
              const fx = pos.gx + Math.sin(phase) * 0.24;
              const fy = pos.gy + Math.cos(phase * 0.7) * 0.14;
              const fz = 12.5 + idx * 2.3 + Math.sin(phase * 2) * 0.8;
              const pt = gridToIso(fx, fy, fz);
              const isGlowingCave =
                f.catchId === 'ikan_kristal' ||
                f.catchId === 'axolotl_cahaya' ||
                f.catchId === 'mutiara_gua';
              if (isGlowingCave) {
                ctx.fillStyle =
                  f.catchId === 'ikan_kristal'
                    ? 'rgba(34, 211, 238, 0.35)'
                    : f.catchId === 'axolotl_cahaya'
                      ? 'rgba(244, 114, 182, 0.35)'
                      : 'rgba(250, 204, 21, 0.35)';
                ctx.fillRect(Math.round(pt.x) - 4, Math.round(pt.y) - 3, 8, 6);
              }
              ctx.fillStyle =
                f.catchId === 'ikan_mas'
                  ? '#facc15'
                  : f.catchId === 'udang'
                    ? '#fb7185'
                    : f.catchId === 'ikan_tuna'
                      ? '#60a5fa'
                      : f.catchId === 'cumi_cumi'
                        ? '#f9a8d4'
                        : f.catchId === 'kepiting_merah'
                          ? '#ef4444'
                          : f.catchId === 'kerang_mutiara'
                            ? '#e9d5ff'
                            : f.catchId === 'ikan_kristal'
                              ? '#67e8f9'
                              : f.catchId === 'axolotl_cahaya'
                                ? '#f472b6'
                                : f.catchId === 'mutiara_gua'
                                  ? '#fde047'
                                  : '#e2e8f0';
              ctx.fillRect(Math.round(pt.x) - 2, Math.round(pt.y) - 1, 4, 2);
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(Math.round(pt.x) + (Math.cos(phase) >= 0 ? 1 : -2), Math.round(pt.y) - 1, 1, 1);
            });
            // Gelembung udara tipis naik di sudut akuarium
            const bubZ = 10 + ((timeSec * 6) % 9);
            const bp = gridToIso(pos.gx - 0.22, pos.gy - 0.15, bubZ);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillRect(Math.round(bp.x), Math.round(bp.y), 1, 1);
          });
          continue;
        }

        // Dekorasi Sudut (monstera, gramofon, plush_kucing, & 4 boneka langka Mesin Capit!)
        push(`dec_${sid}_${anchorKey}`, { minX: pos.gx - 0.34, maxX: pos.gx + 0.34, minY: pos.gy - 0.34, maxY: pos.gy + 0.34 }, (ctx) => {
          if (decorId === 'monstera') {
            drawIsoBox(ctx, { gx: pos.gx - 0.24, gy: pos.gy - 0.24, gz: 0, dw: 0.48, dd: 0.48, dh: 6, topColor: '#d97706', leftColor: '#b45309', rightColor: '#78350f', shadowAlpha: 0.18 });
            drawIsoPrism(ctx, { baseGrid: makeGridOctagon(pos.gx, pos.gy, 0.34), topGrid: makeGridOctagon(pos.gx, pos.gy, 0.18), gz: 6, dh: 10, topColor: '#4ade80', leftColor: '#22c55e', rightColor: '#15803d' });
          } else if (decorId === 'gramofon') {
            drawIsoBox(ctx, { gx: pos.gx - 0.28, gy: pos.gy - 0.28, gz: 0, dw: 0.56, dd: 0.56, dh: 9, topColor: '#92400e', leftColor: '#78350f', rightColor: '#451a03', shadowAlpha: 0.18 });
            drawIsoPrism(ctx, { baseGrid: makeGridOctagon(pos.gx, pos.gy, 0.22), topGrid: makeGridOctagon(pos.gx + 0.08, pos.gy - 0.08, 0.3), gz: 9, dh: 7, topColor: '#fef08a', leftColor: '#f59e0b', rightColor: '#b45309' });
          } else if (decorId === 'plush_kucing') {
            const pt = gridToIso(pos.gx, pos.gy, 0);
            const x = Math.round(pt.x);
            const y = Math.round(pt.y);
            ctx.fillStyle = ISO_OUTLINE;
            ctx.fillRect(x - 6, y - 11, 12, 11);
            ctx.fillStyle = '#fb923c';
            ctx.fillRect(x - 5, y - 10, 10, 9);
            ctx.fillRect(x - 5, y - 12, 3, 2);
            ctx.fillRect(x + 2, y - 12, 3, 2);
            ctx.fillStyle = '#fffbeb';
            ctx.fillRect(x - 3, y - 5, 6, 4);
            ctx.fillStyle = '#1e1b2e';
            ctx.fillRect(x - 3, y - 8, 1, 2);
            ctx.fillRect(x + 2, y - 8, 1, 2);
          } else if (decorId === 'toples_kunang') {
            // Toples Kunang-Kunang Bercahaya alami di atas alas kayu + 2 titik cahaya berdenyut
            drawIsoBox(ctx, { gx: pos.gx - 0.24, gy: pos.gy - 0.24, gz: 0, dw: 0.48, dd: 0.48, dh: 4, topColor: '#b45309', leftColor: '#92400e', rightColor: '#78350f', shadowAlpha: 0.18 });
            const pt = gridToIso(pos.gx, pos.gy, 4);
            const jx = Math.round(pt.x);
            const jy = Math.round(pt.y);
            ctx.fillStyle = 'rgba(190, 242, 100, 0.26)';
            ctx.beginPath();
            ctx.arc(jx, jy - 6, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = ISO_OUTLINE;
            ctx.fillRect(jx - 5, jy - 12, 10, 11);
            ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
            ctx.fillRect(jx - 4, jy - 10, 8, 8);
            ctx.fillStyle = '#92400e';
            ctx.fillRect(jx - 4, jy - 12, 8, 2);
            const p1 = Math.sin(timeSec * 3.8) * 1.5;
            const p2 = Math.cos(timeSec * 4.4) * 1.5;
            ctx.fillStyle = '#d9f99d';
            ctx.fillRect(Math.round(jx - 2 + p1), Math.round(jy - 8 + p2 * 0.5), 2, 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(Math.round(jx + 1 - p1 * 0.6), Math.round(jy - 5 - p2 * 0.5), 2, 2);
          } else {
            // Boneka langka Mesin Capit (plush_bebek / plush_dino / plush_panda / plush_alien) di atas alas kayu!
            drawIsoBox(ctx, { gx: pos.gx - 0.26, gy: pos.gy - 0.26, gz: 0, dw: 0.52, dd: 0.52, dh: 4, topColor: '#d4a373', leftColor: '#a66e46', rightColor: '#7a4d2f', shadowAlpha: 0.16 });
            const pt = gridToIso(pos.gx, pos.gy, 5);
            const sprite = getItemSpriteCanvas(decorId as 'plush_bebek' | 'plush_dino' | 'plush_panda' | 'plush_alien');
            ctx.drawImage(sprite, Math.round(pt.x - 7), Math.round(pt.y - 13), 14, 14);
          }
        });
      }
    }
  }

  // --- 7. OUTDOOR KIRI: KEBUN BERSAMA, KANDANG AYAM, & PAPAN REKOR MANCING ---
  const addWoodenFence = (id: string, x0: number, y0: number, x1: number, y1: number) => {
    const isHoriz = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    const steps = Math.max(1, Math.ceil((isHoriz ? x1 - x0 : y1 - y0) / 2.5));
    for (let i = 0; i < steps; i++) {
      const bx0 = isHoriz ? x0 + ((x1 - x0) * i) / steps : x0;
      const bx1 = isHoriz ? x0 + ((x1 - x0) * (i + 1)) / steps : x1;
      const by0 = isHoriz ? y0 : y0 + ((y1 - y0) * i) / steps;
      const by1 = isHoriz ? y1 : y0 + ((y1 - y0) * (i + 1)) / steps;
      push(id, { minX: bx0, maxX: bx1, minY: by0, maxY: by1 }, (ctx) => {
        drawIsoBox(ctx, {
          gx: bx0,
          gy: by0,
          gz: 0,
          dw: bx1 - bx0,
          dd: by1 - by0,
          dh: 8,
          topColor: '#c48f5a',
          leftColor: '#9c6b3d',
          rightColor: '#754e2b',
          shadowAlpha: 0.16,
        });
      });
    }
  };
  // Pagar Kebun Bersama (x 5.75..15.25, y 27.2..32.65)
  addWoodenFence('farm_f_n1', 5.75, 27.15, 9.2, 27.38);
  addWoodenFence('farm_f_n2', 12.2, 27.15, 15.25, 27.38);
  addWoodenFence('farm_f_w', 5.75, 27.38, 5.98, 32.65);
  addWoodenFence('farm_f_e', 15.02, 27.38, 15.25, 32.65);
  addWoodenFence('farm_f_s', 5.98, 32.45, 15.02, 32.68);

  push('watering_can', { minX: 12.4, maxX: 13.1, minY: 27.45, maxY: 28.0 }, (ctx) => {
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(12.7, 27.7, 0.24),
      gz: 0,
      dh: 6,
      topColor: '#38bdf8',
      leftColor: '#0284c7',
      rightColor: '#0369a1',
    });
    const sp0 = gridToIso(12.85, 27.7, 4);
    const sp1 = gridToIso(13.15, 27.6, 7);
    drawPixelLine(ctx, sp0.x, sp0.y, sp1.x, sp1.y, '#7dd3fc');
  });

  // Pagar Kandang Ayam (x 15.95..24.05, y 27.2..32.65)
  addWoodenFence('coop_f_n1', 15.95, 27.15, 18.8, 27.38);
  addWoodenFence('coop_f_n2', 21.0, 27.15, 24.05, 27.38);
  addWoodenFence('coop_f_w', 15.95, 27.38, 16.18, 32.65);
  addWoodenFence('coop_f_e', 23.82, 27.38, 24.05, 32.65);
  addWoodenFence('coop_f_s', 16.18, 32.45, 23.82, 32.68);

  push('coop_house', COOP_PROPS.house, (ctx) => {
    const h = COOP_PROPS.house;
    drawIsoBox(ctx, {
      gx: h.minX,
      gy: h.minY,
      gz: 0,
      dw: h.maxX - h.minX,
      dd: h.maxY - h.minY,
      dh: 16,
      topColor: '#d99b66',
      leftColor: '#b57745',
      rightColor: '#8c5830',
      shadowAlpha: 0.24,
    });
    drawIsoBox(ctx, {
      gx: h.minX - 0.12,
      gy: h.minY - 0.12,
      gz: 16,
      dw: h.maxX - h.minX + 0.24,
      dd: h.maxY - h.minY + 0.24,
      dh: 5,
      topColor: '#ef4444',
      leftColor: '#dc2626',
      rightColor: '#991b1b',
    });
    drawIsoBox(ctx, {
      gx: h.minX + 0.22,
      gy: h.minY + 0.15,
      gz: 21,
      dw: h.maxX - h.minX - 0.44,
      dd: h.maxY - h.minY - 0.3,
      dh: 4,
      topColor: '#f87171',
      leftColor: '#dc2626',
      rightColor: '#991b1b',
    });
    const door = gridToIso(h.minX + 0.85, h.maxY + 0.02, 4);
    ctx.fillStyle = '#1b1624';
    ctx.fillRect(Math.round(door.x) - 4, Math.round(door.y) - 5, 8, 7);
  });

  push('coop_trough', COOP_PROPS.trough.footprint, (ctx) => {
    const t = COOP_PROPS.trough.footprint;
    const boosted = (coLiving?.coop.fedBoostUntil ?? 0) > timeSec * 1000;
    drawIsoBox(ctx, {
      gx: t.minX,
      gy: t.minY,
      gz: 0,
      dw: t.maxX - t.minX,
      dd: t.maxY - t.minY,
      dh: 4.5,
      topColor: boosted ? '#fde047' : '#d4a359',
      leftColor: '#8c5830',
      rightColor: '#6b4020',
      shadowAlpha: 0.18,
    });
    if (boosted) {
      for (let k = 0; k < 4; k++) {
        const kp = gridToIso(t.minX + 0.3 + k * 0.35, t.minY + 0.35, 5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(Math.round(kp.x), Math.round(kp.y), 2, 2);
      }
    }
  });

  push('coop_nest', COOP_PROPS.nest.footprint, (ctx) => {
    const n = COOP_PROPS.nest.footprint;
    const eggs = coLiving?.coop.eggsInNest ?? 0;
    drawIsoBox(ctx, {
      gx: n.minX,
      gy: n.minY,
      gz: 0,
      dw: n.maxX - n.minX,
      dd: n.maxY - n.minY,
      dh: 5,
      topColor: '#eab308',
      leftColor: '#92400e',
      rightColor: '#78350f',
      shadowAlpha: 0.2,
    });
    drawIsoBox(ctx, {
      gx: n.minX + 0.14,
      gy: n.minY + 0.14,
      gz: 5,
      dw: n.maxX - n.minX - 0.28,
      dd: n.maxY - n.minY - 0.28,
      dh: 2,
      topColor: '#fde047',
      leftColor: '#ca8a04',
      rightColor: '#a16207',
    });
    const eggOffsets: Array<[number, number]> = [
      [0.35, 0.38],
      [0.75, 0.36],
      [1.12, 0.42],
      [0.45, 0.78],
      [0.85, 0.76],
      [1.15, 0.82],
    ];
    for (let i = 0; i < Math.min(6, eggs); i++) {
      const [ox, oy] = eggOffsets[i];
      const ep = gridToIso(n.minX + ox, n.minY + oy, 8);
      const ex = Math.round(ep.x);
      const ey = Math.round(ep.y);
      ctx.fillStyle = ISO_OUTLINE;
      ctx.fillRect(ex - 2, ey - 3, 5, 5);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(ex - 1, ey - 2, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 1, ey - 2, 1, 1);
    }
    if (eggs > 0 && Math.floor(timeSec * 3) % 2 === 0) {
      const sp = gridToIso(n.minX + 0.75, n.minY + 0.55, 13);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
    }
  });

  // Papan Kayu Rekor Mancing (dekat Kolam Ikan, bebas hambatan jalan!)
  push('fishing_board', FISHING_BOARD_PROP.footprint, (ctx) => {
    const f = FISHING_BOARD_PROP.footprint;
    const cx = (f.minX + f.maxX) / 2;
    const cy = (f.minY + f.maxY) / 2;
    drawIsoBox(ctx, {
      gx: cx - 0.08,
      gy: cy - 0.08,
      gz: 0,
      dw: 0.16,
      dd: 0.16,
      dh: 14,
      topColor: '#7c4d32',
      leftColor: '#5c3822',
      rightColor: '#3f2416',
      shadowAlpha: 0.2,
    });
    drawIsoBox(ctx, {
      gx: f.minX,
      gy: cy - 0.14,
      gz: 12,
      dw: f.maxX - f.minX,
      dd: 0.28,
      dh: 11,
      topColor: '#c48f5a',
      leftColor: '#9c6b3d',
      rightColor: '#754e2b',
      highlightColor: '#fde68a',
    });
    // Plakat trofi emas + ikan mungil di depan papan
    const p = gridToIso(cx, cy + 0.16, 17);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 2, 6, 4);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 1, 4, 2);
  });

  // --- 8. OUTDOOR KANAN: TERAS, KOLAM RENANG, API UNGGUN, POHON, PAGAR HIJAU, LAMPU ---
  for (const [mx, my, id] of [
    [25.4, 28.1, 't_tbl_1'],
    [37.6, 28.1, 't_tbl_2'],
  ] as const) {
    push(id, { minX: mx - 0.4, maxX: mx + 0.4, minY: my - 0.4, maxY: my + 0.4 }, (ctx) => {
      drawIsoPrism(ctx, {
        baseGrid: makeGridOctagon(mx, my, 0.36),
        gz: 0,
        dh: 8,
        topColor: '#c28b57',
        leftColor: '#8d5b3c',
        rightColor: '#6b432b',
      });
    });
  }
  for (const [px, py] of [
    [24.8, 25.8],
    [24.8, 28.9],
    [38.7, 25.8],
    [38.7, 28.9],
  ]) {
    push('pole', { minX: px - 0.14, maxX: px + 0.14, minY: py - 0.14, maxY: py + 0.14 }, (ctx) => {
      drawIsoBox(ctx, {
        gx: px - 0.08,
        gy: py - 0.08,
        gz: 0,
        dw: 0.16,
        dd: 0.16,
        dh: 30,
        topColor: '#7c4d32',
        leftColor: '#5c3822',
        rightColor: '#3f2416',
      });
    });
  }

  // Pelampung Donat & Bebek di Kolam Renang (26.2..34.2, 30.6..36.4)
  push('float_donut', { minX: 27.6, maxX: 28.5, minY: 33.4, maxY: 34.3 }, (ctx) => {
    const bob = Math.sin(timeSec * 2.4) * 1.4;
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(28.05, 33.85, 0.44),
      gz: -4 + bob,
      dh: 3,
      topColor: '#f472b6',
      leftColor: '#ec4899',
      rightColor: '#be185d',
    });
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(28.05, 33.85, 0.18),
      gz: -3 + bob,
      dh: 2,
      topColor: '#0ea5e9',
      leftColor: '#0284c7',
      rightColor: '#0369a1',
      outlineColor: null,
    });
  });
  push('float_duck', { minX: 31.8, maxX: 32.6, minY: 32.0, maxY: 32.8 }, (ctx) => {
    const bob = Math.sin(timeSec * 2.7 + 1.4) * 1.4;
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(32.2, 32.4, 0.36),
      gz: -4 + bob,
      dh: 4,
      topColor: '#fde047',
      leftColor: '#facc15',
      rightColor: '#ca8a04',
    });
    drawIsoBox(ctx, {
      gx: 32.05,
      gy: 32.12,
      gz: bob,
      dw: 0.24,
      dd: 0.24,
      dh: 5,
      topColor: '#fef08a',
      leftColor: '#facc15',
      rightColor: '#ea580c',
    });
  });

  // Api Unggun Taman Kanan (40.0, 35.5)
  push('campfire', { minX: 39.45, maxX: 40.55, minY: 34.95, maxY: 36.05 }, (ctx) => {
    drawIsoPrism(ctx, {
      baseGrid: makeGridOctagon(CAMPFIRE_POS.gx, CAMPFIRE_POS.gy, 0.52),
      gz: 0,
      dh: 4,
      topColor: '#94a3b8',
      leftColor: '#64748b',
      rightColor: '#475569',
    });
    drawIsoBox(ctx, {
      gx: CAMPFIRE_POS.gx - 0.26,
      gy: CAMPFIRE_POS.gy - 0.26,
      gz: 3,
      dw: 0.52,
      dd: 0.52,
      dh: 3,
      topColor: '#7c4d32',
      leftColor: '#5c3822',
      rightColor: '#3f2416',
    });
    if (atm.campfireOn) {
      const flameH = 9 + Math.round(Math.sin(timeSec * 11) * 2.5);
      drawIsoPrism(ctx, {
        baseGrid: makeGridOctagon(CAMPFIRE_POS.gx, CAMPFIRE_POS.gy, 0.26),
        topGrid: makeGridOctagon(CAMPFIRE_POS.gx, CAMPFIRE_POS.gy, 0.05),
        gz: 5,
        dh: flameH,
        topColor: '#fef08a',
        leftColor: '#fb923c',
        rightColor: '#ef4444',
        outlineColor: '#9a3412',
      });
    }
  });

  // Pepohonan Taman & Sekeliling Kompleks 48x48
  const trees: Array<[number, number, boolean]> = [
    [42.8, 31.0, true],
    [42.8, 41.3, true],
    [37.3, 41.3, false],
    [7.2, 7.2, true],
    [38.5, 7.2, true],
    [42.5, 22.5, true],
    [2.0, 9.0, true],
    [2.0, 21.0, false],
    [2.0, 33.0, true],
    [46.2, 10.0, true],
    [46.2, 23.0, false],
    [46.2, 36.0, true],
    [11.0, 46.0, true],
    [24.0, 46.0, false],
    [37.0, 46.0, true],
    [13.0, 1.5, true],
    [26.0, 1.5, true],
    [38.0, 1.5, true],
  ];
  for (const [tx, ty, tall] of trees) {
    push('tree', { minX: tx - 0.45, maxX: tx + 0.45, minY: ty - 0.45, maxY: ty + 0.45 }, (ctx) => {
      drawPixelTree(ctx, tx, ty, tall);
    });
  }

  // Pagar Tanaman Hijau Tebal Keliling 48x48 (x: 3.4..45.2, y: 3.4..44.2)
  const addHedgeRun = (x0: number, y0: number, x1: number, y1: number) => {
    const isHoriz = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    const steps = Math.max(1, Math.ceil((isHoriz ? x1 - x0 : y1 - y0) / 3));
    for (let i = 0; i < steps; i++) {
      const bx0 = isHoriz ? x0 + ((x1 - x0) * i) / steps : x0;
      const bx1 = isHoriz ? x0 + ((x1 - x0) * (i + 1)) / steps : x1;
      const by0 = isHoriz ? y0 : y0 + ((y1 - y0) * i) / steps;
      const by1 = isHoriz ? y1 : y0 + ((y1 - y0) * (i + 1)) / steps;
      push('hedge', { minX: bx0, maxX: bx1, minY: by0, maxY: by1 }, (ctx) => {
        drawIsoBox(ctx, {
          gx: bx0,
          gy: by0,
          gz: 0,
          dw: bx1 - bx0,
          dd: by1 - by0,
          dh: 13,
          topColor: '#348c54',
          leftColor: '#256e40',
          rightColor: '#194d2c',
          shadowAlpha: 0.22,
        });
      });
    }
  };
  addHedgeRun(3.4, 3.4, 45.2, 4.1);
  addHedgeRun(3.4, 43.5, 45.2, 44.2);
  addHedgeRun(3.4, 4.1, 4.1, 43.5);
  addHedgeRun(44.5, 4.1, 45.2, 43.5);

  // Lampu Taman, Mini-Farm, Kolam Ikan, & Lampu Jalan
  const lamps: Array<[number, number]> = [
    [15.6, 26.4],
    [6.2, 34.0],
    [22.4, 34.4],
    [14.2, 42.0],
    [25.2, 39.2],
    [36.8, 30.2],
    [43.0, 35.5],
    [36.8, 38.6],
    [2.5, 14.0],
    [2.5, 27.0],
    [45.8, 16.0],
    [45.8, 30.0],
    [16.0, 44.8],
    [32.0, 44.8],
  ];
  for (const [lx, ly] of lamps) {
    push('lamp', { minX: lx - 0.18, maxX: lx + 0.18, minY: ly - 0.18, maxY: ly + 0.18 }, (ctx) => {
      drawStreetLamp(ctx, lx, ly, atm.outdoorLampsOn);
    });
  }

  return items;
}

/** Deterministic Topological Painter's Sort (zero z-fighting flicker!) */
function sortIsometricItems(items: IsoSortableItem[]): IsoSortableItem[] {
  const n = items.length;
  const inDegree = new Int32Array(n);
  const adj: number[][] = Array.from({ length: n }, () => []);
  const eps = 0.04;

  const cmpIdx = (a: number, b: number) => {
    const diff = items[a].depthKey - items[b].depthKey;
    if (Math.abs(diff) > 0.001) return diff;
    return items[a].id < items[b].id ? -1 : items[a].id > items[b].id ? 1 : 0;
  };

  for (let i = 0; i < n; i++) {
    const a = items[i].box;
    for (let j = i + 1; j < n; j++) {
      const b = items[j].box;
      const aBehindB = a.maxX <= b.minX + eps || a.maxY <= b.minY + eps;
      const bBehindA = b.maxX <= a.minX + eps || b.maxY <= a.minY + eps;

      if (aBehindB && !bBehindA) {
        adj[i].push(j);
        inDegree[j]++;
      } else if (bBehindA && !aBehindB) {
        adj[j].push(i);
        inDegree[i]++;
      }
    }
  }

  const ready: number[] = [];
  for (let i = 0; i < n; i++) {
    if (inDegree[i] === 0) ready.push(i);
  }
  ready.sort(cmpIdx);

  const result: IsoSortableItem[] = [];
  const visited = new Uint8Array(n);

  while (ready.length > 0) {
    const u = ready.shift()!;
    visited[u] = 1;
    result.push(items[u]);
    for (const v of adj[u]) {
      inDegree[v]--;
      if (inDegree[v] === 0) {
        ready.push(v);
        ready.sort(cmpIdx);
      }
    }
  }

  if (result.length < n) {
    const rem: number[] = [];
    for (let i = 0; i < n; i++) {
      if (!visited[i]) rem.push(i);
    }
    rem.sort(cmpIdx);
    for (const idx of rem) result.push(items[idx]);
  }

  return result;
}

// =========================================================================
// MAIN 5-LAYER RENDER PIPELINE (48x48 SIMETRIS + 8-SEAT TABLE + DAY/NIGHT)
// =========================================================================
export function renderApartmentWorldFrame(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  players: RenderablePlayer[],
  cats: RenderableCat[],
  chickens: RenderableChicken[],
  coLiving: CoLivingState | null,
  fishingBitePlayerIds: Set<string>,
  selfId: string | null,
  activeInteractions: ActiveInteraction[],
  roomDimLevels: Record<MapZoneId, number>,
  atmosphere: DayNightAtmosphere,
  weather: WeatherMode,
  bgmPlaying: boolean,
  particles: ParticleSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  nowMs: number,
  social: SocialWorldState | null = null,
  economy: EconomyWorldState | null = null,
  skyEffects?: SkyEffectSystem
): void {
  const atlas = getTileAtlas();
  const timeSec = nowMs / 1000;
  const waterFrame = Math.floor(timeSec * 3.2) % 3;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#3f7a4e';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // =====================================================================
  // LAYER 1: LANTAI, KOLAM RENANG, KOLAM IKAN 4-SISI TERBUKA, KARPET & KESET
  // =====================================================================
  const c0 = isoToGrid(camX, camY);
  const c1 = isoToGrid(camX + viewW, camY);
  const c2 = isoToGrid(camX, camY + viewH);
  const c3 = isoToGrid(camX + viewW, camY + viewH);

  const minGx = Math.floor(Math.min(c0.gx, c1.gx, c2.gx, c3.gx)) - 2;
  const maxGx = Math.ceil(Math.max(c0.gx, c1.gx, c2.gx, c3.gx)) + 3;
  const minGy = Math.floor(Math.min(c0.gy, c1.gy, c2.gy, c3.gy)) - 2;
  const maxGy = Math.ceil(Math.max(c0.gy, c1.gy, c2.gy, c3.gy)) + 3;

  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gy = minGy; gy <= maxGy; gy++) {
      const pt = gridToIso(gx, gy, 0);
      if (
        pt.x < camX - TILE_W ||
        pt.x > camX + viewW + TILE_W ||
        pt.y < camY - TILE_H * 2 ||
        pt.y > camY + viewH + TILE_H * 2
      ) {
        continue;
      }
      const kind = classifyTile(gx, gy, waterFrame);
      const isWater =
        kind === 'pool_water_0' || kind === 'pool_water_1' || kind === 'pool_water_2';
      ctx.drawImage(atlas[kind], Math.round(pt.x - TILE_W / 2), Math.round(pt.y + (isWater ? 5 : 0)));
    }
  }

  // Sunken Kolam Renang (sisi kanan outdoor: 26.2..34.2, 30.6..36.4)
  const pb = POOL_WATER_BOUNDS;
  const poolMid = gridToIso((pb.minX + pb.maxX) / 2, (pb.minY + pb.maxY) / 2, 0);
  if (
    poolMid.x >= camX - 240 &&
    poolMid.x <= camX + viewW + 240 &&
    poolMid.y >= camY - 140 &&
    poolMid.y <= camY + viewH + 140
  ) {
    fillCrispPolygon(
      ctx,
      [gridToIso(pb.minX, pb.minY, -5), gridToIso(pb.maxX, pb.minY, -5), gridToIso(pb.maxX, pb.maxY, -5), gridToIso(pb.minX, pb.maxY, -5)],
      '#0ea5e9'
    );
    fillCrispPolygon(
      ctx,
      [gridToIso(pb.minX, pb.minY, 0), gridToIso(pb.minX, pb.maxY, 0), gridToIso(pb.minX, pb.maxY, -5), gridToIso(pb.minX, pb.minY, -5)],
      '#38bdf8'
    );
    fillCrispPolygon(
      ctx,
      [gridToIso(pb.minX, pb.minY, 0), gridToIso(pb.maxX, pb.minY, 0), gridToIso(pb.maxX, pb.minY, -5), gridToIso(pb.minX, pb.minY, -5)],
      '#0284c7'
    );
    strokeCrispPolygon(
      ctx,
      [gridToIso(pb.minX, pb.minY, 0), gridToIso(pb.maxX, pb.minY, 0), gridToIso(pb.maxX, pb.maxY, 0), gridToIso(pb.minX, pb.maxY, 0)],
      '#f8fafc'
    );
    // Riak halus air kolam renang
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    for (let i = 0; i < 9; i++) {
      const rx = pb.minX + 0.6 + ((i * 1.9 + waterFrame * 0.4) % (pb.maxX - pb.minX - 1.2));
      const ry = pb.minY + 0.6 + ((i * 1.3) % (pb.maxY - pb.minY - 1.2));
      const rp = gridToIso(rx, ry, -4.5);
      ctx.fillRect(Math.round(rp.x), Math.round(rp.y), 5, 1);
    }
    // Tangga kolam stainless
    for (const lx of [28.2, 28.9]) {
      const top = gridToIso(lx, pb.minY + 0.05, 5);
      const bot = gridToIso(lx, pb.minY + 0.05, -5);
      drawPixelLine(ctx, top.x, top.y, bot.x, bot.y, '#e2e8f0');
    }
    for (const lz of [2, -1, -4]) {
      const a = gridToIso(28.2, pb.minY + 0.05, lz);
      const b = gridToIso(28.9, pb.minY + 0.05, lz);
      drawPixelLine(ctx, a.x, a.y, b.x, b.y, '#ffffff');
    }
    if (atmosphere.poolSunSparkle) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 8; i++) {
        const sgx = pb.minX + 0.8 + ((i * 2.1 + Math.floor(timeSec * 2)) % 6.5);
        const sgy = pb.minY + 0.8 + ((i * 1.4) % 4.5);
        const sp = gridToIso(sgx, sgy, -4);
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 1);
      }
    }
  }

  // Kolam Ikan Alami (sisi kiri outdoor: 10.2..18.2, 36.2..40.0 — 4 SISI JALAN TERBUKA!)
  const wb = FISH_POND_PROP.waterBounds;
  const pondMid = gridToIso((wb.minX + wb.maxX) / 2, (wb.minY + wb.maxY) / 2, 0);
  if (
    pondMid.x >= camX - 220 &&
    pondMid.x <= camX + viewW + 220 &&
    pondMid.y >= camY - 140 &&
    pondMid.y <= camY + viewH + 140
  ) {
    const rimPoly = [
      gridToIso(wb.minX - 0.25, wb.minY - 0.25, 0.5),
      gridToIso(wb.maxX + 0.25, wb.minY - 0.25, 0.5),
      gridToIso(wb.maxX + 0.25, wb.maxY + 0.25, 0.5),
      gridToIso(wb.minX - 0.25, wb.maxY + 0.25, 0.5),
    ];
    fillCrispPolygon(ctx, rimPoly, '#78716c');
    strokeCrispPolygon(ctx, rimPoly, ISO_OUTLINE);

    const waterPoly = [
      gridToIso(wb.minX, wb.minY, -3),
      gridToIso(wb.maxX, wb.minY, -3),
      gridToIso(wb.maxX, wb.maxY, -3),
      gridToIso(wb.minX, wb.maxY, -3),
    ];
    fillCrispPolygon(ctx, waterPoly, '#0f766e');
    fillCrispPolygon(
      ctx,
      [gridToIso(wb.minX, wb.minY, 0.5), gridToIso(wb.maxX, wb.minY, 0.5), gridToIso(wb.maxX, wb.minY, -3), gridToIso(wb.minX, wb.minY, -3)],
      '#57534e'
    );
    fillCrispPolygon(
      ctx,
      [gridToIso(wb.minX, wb.minY, 0.5), gridToIso(wb.minX, wb.maxY, 0.5), gridToIso(wb.minX, wb.maxY, -3), gridToIso(wb.minX, wb.minY, -3)],
      '#44403c'
    );

    // 4 Ikan pixel berenang memutar di dalam air jernih!
    const fishSpecs = [
      { cx: 12.6, cy: 37.8, rx: 1.5, ry: 0.9, spd: 0.72, ph: 0, col: '#fb923c' },
      { cx: 15.6, cy: 38.4, rx: 1.4, ry: 0.8, spd: -0.62, ph: 1.8, col: '#facc15' },
      { cx: 13.8, cy: 38.6, rx: 1.6, ry: 0.75, spd: 0.55, ph: 3.1, col: '#94a3b8' },
      { cx: 16.0, cy: 37.5, rx: 1.1, ry: 0.7, spd: -0.82, ph: 4.5, col: '#f87171' },
    ];
    for (const fs of fishSpecs) {
      const ang = timeSec * fs.spd + fs.ph;
      const fx = fs.cx + Math.cos(ang) * fs.rx;
      const fy = fs.cy + Math.sin(ang) * fs.ry;
      const fp = gridToIso(fx, fy, -3);
      const px = Math.round(fp.x);
      const py = Math.round(fp.y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(px - 2, py + 1, 5, 2);
      ctx.fillStyle = fs.col;
      ctx.fillRect(px - 2, py - 1, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + (Math.cos(ang) >= 0 ? -3 : 2), py - 1, 1, 2);
    }

    ctx.fillStyle = 'rgba(153, 246, 228, 0.45)';
    for (let r = 0; r < 6; r++) {
      const rx = wb.minX + 0.7 + ((r * 1.35 + waterFrame * 0.35) % 6.4);
      const ry = wb.minY + 0.6 + ((r * 0.9) % 2.6);
      const rp = gridToIso(rx, ry, -3);
      ctx.fillRect(Math.round(rp.x), Math.round(rp.y), 4, 1);
    }

    // 4 Daun Teratai & Bunga Lotus
    for (const [lx, ly, hasFlower] of [
      [11.4, 37.0, true],
      [17.0, 39.1, true],
      [16.8, 37.1, false],
      [12.0, 39.2, false],
    ] as const) {
      const lp = gridToIso(lx, ly, -2.6);
      const x = Math.round(lp.x);
      const y = Math.round(lp.y);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(x - 4, y - 2, 8, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x - 3, y - 2, 6, 3);
      if (hasFlower) {
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(x - 1, y - 3, 3, 2);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x, y - 3, 1, 1);
      }
    }
  }

  // Karpet Ruang Tengah & Keset Pintu
  const loungeMid = gridToIso(23, 16, 0);
  if (
    loungeMid.x >= camX - 420 &&
    loungeMid.x <= camX + viewW + 420 &&
    loungeMid.y >= camY - 260 &&
    loungeMid.y <= camY + viewH + 260
  ) {
    const rOut = [
      gridToIso(16.5, 12.8),
      gridToIso(28.5, 12.8),
      gridToIso(28.5, 18.0),
      gridToIso(16.5, 18.0),
    ];
    fillCrispPolygon(ctx, rOut, '#873d45');
    strokeCrispPolygon(ctx, rOut, ISO_OUTLINE);
    const rIn = [
      gridToIso(16.9, 13.2),
      gridToIso(28.1, 13.2),
      gridToIso(28.1, 17.6),
      gridToIso(16.9, 17.6),
    ];
    fillCrispPolygon(ctx, rIn, '#d68d65');
    strokeCrispPolygon(ctx, rIn, '#f7dbb2');

    const mats: Array<[SlotId, number, number, number, number]> = [
      ['ilkom_1', 13.1, 9.68, 14.9, 10.32],
      ['ilkom_2', 19.1, 9.68, 20.9, 10.32],
      ['ilkom_3', 25.1, 9.68, 26.9, 10.32],
      ['kedokteran', 31.1, 9.68, 32.9, 10.32],
      ['biologi', 10.68, 11.6, 11.32, 13.4],
      ['farmasi', 10.68, 16.6, 11.32, 18.4],
      ['geografi', 34.68, 11.6, 35.32, 13.4],
      ['bahasa_inggris', 34.68, 16.6, 35.32, 18.4],
    ];
    for (const [sid, x0, y0, x1, y1] of mats) {
      const mPoly = [gridToIso(x0, y0), gridToIso(x1, y0), gridToIso(x1, y1), gridToIso(x0, y1)];
      fillCrispPolygon(ctx, mPoly, SLOTS[sid].color);
      strokeCrispPolygon(ctx, mPoly, ISO_OUTLINE);
    }
    for (const [col, x0, y0, x1, y1] of [
      ['#7dd3fc', 12.1, 19.72, 13.9, 20.28], // Pintu Kamar Mandi
      ['#38bdf8', 11.2, 22.0, 13.2, 23.4], // Keset dalam Kamar Mandi
      ['#fbbf24', 24.0, 19.72, 27.0, 20.28], // Keset Archway Dapur & Ruang Makan
    ] as const) {
      const mPoly = [gridToIso(x0, y0), gridToIso(x1, y0), gridToIso(x1, y1), gridToIso(x0, y1)];
      fillCrispPolygon(ctx, mPoly, col);
      strokeCrispPolygon(ctx, mPoly, ISO_OUTLINE);
    }

    // Glowing Portal Pad depan Lift Rooftop
    const pad = APARTMENT_PORTALS.rooftopLift.portalPad;
    const padPulse = 0.22 + (Math.sin(timeSec * 3.4) + 1) * 0.1;
    const padPoly = [
      gridToIso(pad.minX, pad.minY, 0.2),
      gridToIso(pad.maxX, pad.minY, 0.2),
      gridToIso(pad.maxX, pad.maxY, 0.2),
      gridToIso(pad.minX, pad.maxY, 0.2),
    ];
    fillCrispPolygon(ctx, padPoly, `rgba(56, 189, 248, ${padPulse.toFixed(2)})`);
    strokeCrispPolygon(ctx, padPoly, '#38bdf8');
  }

  // Karpet Bintang Custom (Layer 1) di 8 Kamar Pribadi!
  if (economy?.roomDecor) {
    for (const slotMeta of SLOT_LIST) {
      if (economy.roomDecor[slotMeta.id]?.rug !== 'karpet_bintang') continue;
      const rPos = ROOM_DECOR_ANCHORS[slotMeta.id].rug;
      const rPoly = [
        gridToIso(rPos.gx - 0.95, rPos.gy - 0.7),
        gridToIso(rPos.gx + 0.95, rPos.gy - 0.7),
        gridToIso(rPos.gx + 0.95, rPos.gy + 0.7),
        gridToIso(rPos.gx - 0.95, rPos.gy + 0.7),
      ];
      fillCrispPolygon(ctx, rPoly, '#312e81');
      strokeCrispPolygon(ctx, rPoly, '#fde047');
      const sp = gridToIso(rPos.gx, rPos.gy, 0.3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 3, 3, 7);
      ctx.fillRect(Math.round(sp.x) - 3, Math.round(sp.y) - 1, 7, 3);
    }
  }

  // Glowing Portal Pad Gerbang Depan Selatan -> Jalan Kompleks & Kafe
  const sPad = APARTMENT_PORTALS.streetGate.portalPad;
  const sPulse = 0.22 + (Math.sin(timeSec * 3.2) + 1) * 0.1;
  const sPadPoly = [
    gridToIso(sPad.minX, sPad.minY, 0.2),
    gridToIso(sPad.maxX, sPad.minY, 0.2),
    gridToIso(sPad.maxX, sPad.maxY, 0.2),
    gridToIso(sPad.minX, sPad.maxY, 0.2),
  ];
  fillCrispPolygon(ctx, sPadPoly, `rgba(251, 146, 60, ${sPulse.toFixed(2)})`);
  strokeCrispPolygon(ctx, sPadPoly, '#fb923c');

  if (highlightBox) {
    const b = highlightBox.box;
    const poly = [
      gridToIso(b.minX, b.minY, 0.5),
      gridToIso(b.maxX, b.minY, 0.5),
      gridToIso(b.maxX, b.maxY, 0.5),
      gridToIso(b.minX, b.maxY, 0.5),
    ];
    fillCrispPolygon(ctx, poly, 'rgba(254, 240, 138, 0.14)');
    strokeCrispPolygon(ctx, poly, highlightBox.color);
  }

  if (clickMarker) {
    const elapsed = (nowMs - clickMarker.createdAt) / 1000;
    if (elapsed < 0.72) {
      const alpha = Math.max(0, 1 - elapsed / 0.72);
      const inWater = isInPoolWater(clickMarker.gx, clickMarker.gy);
      const pt = gridToIso(clickMarker.gx, clickMarker.gy, inWater ? -4 : 0);
      const r = Math.round(3 + elapsed * 10);
      ctx.save();
      ctx.strokeStyle = inWater
        ? `rgba(186, 230, 253, ${alpha.toFixed(2)})`
        : `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(Math.round(pt.x), Math.round(pt.y), r, Math.max(2, Math.round(r * 0.5)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // =====================================================================
  // LAYER 2: FURNITUR DUDUK (TERMASUK 8 KURSI MAKAN) & RANJANG DASAR
  // =====================================================================
  const occupiedBeds = new Set<SlotId>();
  const sleepingPlayers: Array<{ player: RenderablePlayer; bed: BedSpot }> = [];
  const swimmingPlayers: RenderablePlayer[] = [];
  const fishingPlayers: RenderablePlayer[] = [];
  const dirtyPlayers: RenderablePlayer[] = [];
  const activeShowerIds = new Set<'shower_1' | 'shower_2'>();
  let stoveActive = false;

  for (const p of players) {
    if (p.state === 'sleep' && p.sleepBedId && BED_SPOTS[p.sleepBedId]) {
      occupiedBeds.add(p.sleepBedId);
      sleepingPlayers.push({ player: p, bed: BED_SPOTS[p.sleepBedId] });
    } else if (p.state === 'swim' || isInPoolWater(p.renderGx, p.renderGy)) {
      swimmingPlayers.push(p);
    }
    if (p.state === 'cooking') stoveActive = true;
    if (p.state === 'fishing') fishingPlayers.push(p);
    if (p.state === 'shower') {
      const d1 = Math.hypot(p.renderGx - SHOWER_BOOTHS[0].standSpot.gx, p.renderGy - SHOWER_BOOTHS[0].standSpot.gy);
      const d2 = Math.hypot(p.renderGx - SHOWER_BOOTHS[1].standSpot.gx, p.renderGy - SHOWER_BOOTHS[1].standSpot.gy);
      activeShowerIds.add(d1 <= d2 ? 'shower_1' : 'shower_2');
    }
    if ((p.hygiene ?? 85) < 25) dirtyPlayers.push(p);
  }

  renderLayer2SeatsAndBeds(
    ctx,
    camX,
    camY,
    viewW,
    viewH,
    occupiedBeds,
    coLiving?.garden ?? [],
    nowMs
  );

  // =====================================================================
  // LAYER 3: Y-SORTED STANDING OBJECTS, MEJA MAKAN 8 PIRING, & KARAKTER
  // =====================================================================
  const activeStationIds = new Set<SlotId>();
  for (const act of activeInteractions) {
    if (act.expiresAt > nowMs) activeStationIds.add(act.stationId);
  }

  const drawables = buildLayer3StandingObjects(
    camX,
    camY,
    viewW,
    viewH,
    timeSec,
    activeStationIds,
    atmosphere,
    weather,
    bgmPlaying,
    coLiving,
    social,
    economy,
    stoveActive,
    activeShowerIds,
    nowMs
  );
  const spriteProvider = getChibiSpriteProvider();

  // 3 Ekor Ayam Pixel Chibi (Kandang Ayam)
  for (const ch of chickens) {
    const chIso = gridToIso(ch.renderGx, ch.renderGy, 0);
    if (
      chIso.x < camX - 32 ||
      chIso.x > camX + viewW + 32 ||
      chIso.y < camY - 32 ||
      chIso.y > camY + viewH + 32
    ) {
      continue;
    }
    const cx = chIso.x;
    const cy = chIso.y;
    const halfCh = 0.16;
    drawables.push({
      id: `chicken_${ch.id}`,
      box: { minX: ch.renderGx - halfCh, maxX: ch.renderGx + halfCh, minY: ch.renderGy - halfCh, maxY: ch.renderGy + halfCh },
      depthKey: ch.renderGx + ch.renderGy + 0.03,
      draw: (c) => {
        c.fillStyle = 'rgba(18, 10, 24, 0.34)';
        c.fillRect(cx - 4, cy - 1, 8, 2.5);
        const rate = ch.state === 'walk' ? 6.5 : ch.state === 'peck' ? 3.8 : 1.5;
        const sprite = getChickenSpriteFrame(ch.colorTheme, ch.state, ch.direction, Math.floor(ch.animTime * rate));
        c.drawImage(sprite, cx - CHICKEN_SPRITE_SIZE / 2, cy - CHICKEN_SPRITE_SIZE + 3);
      },
    });
  }

  // 2 Kucing AI Apartemen (Mochi & Oreo)
  for (const cat of cats) {
    const onSeatOrBed = cat.state === 'sleep';
    const elevation = onSeatOrBed ? 7 : 0;
    const catIso = gridToIso(cat.renderGx, cat.renderGy, elevation);
    if (
      catIso.x < camX - 36 ||
      catIso.x > camX + viewW + 36 ||
      catIso.y < camY - 36 ||
      catIso.y > camY + viewH + 36
    ) {
      continue;
    }
    const cx = catIso.x;
    const cy = catIso.y;
    const hopZ = cat.petHopZ || 0;
    const halfCat = 0.18;
    drawables.push({
      id: `cat_${cat.id}`,
      box: { minX: cat.renderGx - halfCat, maxX: cat.renderGx + halfCat, minY: cat.renderGy - halfCat, maxY: cat.renderGy + halfCat },
      depthKey: cat.renderGx + cat.renderGy + (onSeatOrBed ? 0.2 : 0.04),
      draw: (c) => {
        if (!onSeatOrBed) {
          const shScale = Math.max(0.6, 1 - hopZ / 26);
          c.fillStyle = 'rgba(18, 10, 24, 0.36)';
          c.fillRect(cx - 5 * shScale, cy - 1.5 * shScale, 10 * shScale, 3 * shScale);
        }
        const frameRate = cat.state === 'walk' ? 6 : cat.state === 'sleep' ? 1.4 : 2.2;
        const sprite = getCatSpriteFrame(cat.colorTheme, cat.state, cat.direction, Math.floor(cat.animTime * frameRate));
        c.drawImage(sprite, cx - CAT_SPRITE_SIZE / 2, cy - CAT_SPRITE_SIZE + 4 - hopZ);
      },
    });
  }

  // Karakter Pemain (dengan sprite 16x16 pixel item asli saat memegang barang!)
  for (const p of players) {
    const sleeping = p.state === 'sleep';
    const swimming = !sleeping && (p.state === 'swim' || isInPoolWater(p.renderGx, p.renderGy));
    const elevation = sleeping ? 6 : swimming ? -4 : 0;
    const isoPos = gridToIso(p.renderGx, p.renderGy, elevation);

    if (
      isoPos.x < camX - 48 ||
      isoPos.x > camX + viewW + 48 ||
      isoPos.y < camY - 60 ||
      isoPos.y > camY + viewH + 60
    ) {
      continue;
    }

    const sx = isoPos.x;
    const sy = isoPos.y;
    const jumpZ = sleeping ? 0 : Math.max(0, p.z || 0);
    const pokeShakeX = p.pokeShakeUntil > nowMs ? Math.sin(nowMs * 0.06) * 2.2 : 0;
    const isSelf = p.id === selfId;
    const isSeated = p.state === 'mode_chat' || p.state === 'mode_phone' || p.state === 'mode_relax';
    // Kursi makan belakang (gy < 22.2) JANGAN diberi depth boost melebihi meja agar kaki tetap di bawah meja & piring di depan!
    const isBackDiningSeat = isSeated && p.renderGy < 22.15 && p.renderGx >= 26.0 && p.renderGx <= 35.0;

    const speakBounce = p.isSpeaking ? -Math.abs(Math.sin(timeSec * 15) * 2.4) : 0;
    p.speakBouncePx = speakBounce - jumpZ;

    const halfFoot = 0.2;
    drawables.push({
      id: `p_${p.id}`,
      box: {
        minX: p.renderGx - halfFoot,
        maxX: p.renderGx + halfFoot,
        minY: p.renderGy - halfFoot,
        maxY: p.renderGy + halfFoot,
      },
      depthKey: p.renderGx + p.renderGy + (isBackDiningSeat ? 0 : isSeated || sleeping ? 0.16 : 0),
      draw: (c) => {
        if (!swimming && !sleeping) {
          const sh = Math.max(0.55, 1 - jumpZ / 30);
          c.fillStyle = `rgba(18, 10, 24, ${(0.42 * sh).toFixed(2)})`;
          c.fillRect(sx - 7 * sh, sy - 2 * sh, 14 * sh, 4 * sh);
          c.fillRect(sx - 5 * sh, sy - 3 * sh, 10 * sh, 6 * sh);
          c.fillRect(sx - 8 * sh, sy - 1 * sh, 16 * sh, 2 * sh);
        }

        if (p.isSpeaking) {
          const ringR = 10 + Math.sin(timeSec * 10) * 1.4;
          c.save();
          c.strokeStyle = '#4ade80';
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(sx, sy, ringR, ringR * 0.5, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        } else if (isSelf && !swimming && !sleeping) {
          c.save();
          c.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(sx, sy, 8, 4, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }

        const onScoot = Boolean(p.onScooter && !sleeping && !swimming && !isSeated);
        const renderState = sleeping ? 'sleep' : swimming ? 'swim' : onScoot ? 'scooter' : p.state;
        const frameSpeed =
          renderState === 'scooter'
            ? p.state === 'walk'
              ? 10
              : 2.5
            : renderState === 'walk'
              ? 8
              : renderState === 'sleep'
                ? 1.5
                : renderState === 'idle'
                  ? 2.5
                  : 3.2;
        const animFrame = Math.floor(p.animTime * frameSpeed);
        const sprite = spriteProvider.getFrame(p.avatar, renderState, p.direction, animFrame);
        const sMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;

        if (onScoot) {
          drawPixelScooter(
            c,
            sx + pokeShakeX,
            sy - jumpZ,
            p.direction,
            sMeta.color,
            p.state === 'walk',
            timeSec
          );
        }

        const drawX = sx - SPRITE_WIDTH / 2 + pokeShakeX;
        const drawY =
          sy - SPRITE_HEIGHT + (swimming ? 6 : sleeping ? 9 : onScoot ? -2 : 3) + speakBounce - jumpZ;
        c.drawImage(sprite, drawX, drawY);

        if (onScoot) {
          drawPixelScooterFront(
            c,
            sx + pokeShakeX,
            sy - jumpZ,
            p.direction,
            sMeta.color,
            p.state === 'walk',
            timeSec
          );
        }

        // Gambar wujud sprite pixel 16x16 asli item yang dipegang di tangan karakter!
        const heldKey = p.heldItem ?? (p.heldItemId ? (`major_${p.heldItemId}` as const) : null);
        if (heldKey && !sleeping && p.state !== 'fishing' && p.state !== 'shower') {
          const itemCanvas = getItemSpriteCanvas(heldKey);
          const handSide = p.direction === 'down_left' || p.direction === 'up_left' ? -13 : 5;
          const itemBob = Math.sin(timeSec * 5) * 1.2;
          c.drawImage(
            itemCanvas,
            Math.round(sx + handSide + pokeShakeX),
            Math.round(sy - 18 - jumpZ + itemBob),
            12,
            12
          );
        }
      },
    });
  }

  const ordered = sortIsometricItems(drawables);
  for (const item of ordered) {
    item.draw(ctx);
  }

  // =====================================================================
  // LAYER 4: SELIMUT TIDUR, RIAK AIR, PANCING 4-SISI, LALAT, LAMPU & LIGHTMAP
  // =====================================================================
  for (const { player, bed } of sleepingPlayers) {
    const breath = Math.floor(player.animTime * 1.5) % 2;
    drawSleepingBlanketLayer4(ctx, bed, breath);
  }

  for (const p of swimmingPlayers) {
    const isoPos = gridToIso(p.renderGx, p.renderGy, -4);
    const sx = isoPos.x;
    const sy = isoPos.y;
    const r1 = 10 + Math.sin(timeSec * 5) * 2;
    const r2 = 6 + Math.cos(timeSec * 5) * 1.5;
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, r1, r1 * 0.48, 0, 0, Math.PI);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, r2, r2 * 0.45, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // Reward Lv. 3+: Pelampung Bebek / Donat otomatis muncul saat berenang!
    if ((p.level ?? 1) >= 3) {
      const isDonut = p.avatar.slot === 'ilkom_3' || p.avatar.slot === 'farmasi' || p.avatar.slot === 'bahasa_inggris';
      drawSwimFloatie(ctx, sx, sy, isDonut ? 'donut' : 'duck');
    }
  }

  // Joran Pancing 4-Sisi Dinamis -> Pelampung selalu mendarat tepat di air kolam ikan di depan pemain!
  for (const p of fishingPlayers) {
    const bobGrid = p.fishingBobber ?? FISH_POND_PROP.bobberSpot;
    const hand = gridToIso(p.renderGx, p.renderGy, 13);
    const bobber = gridToIso(bobGrid.gx, bobGrid.gy, -3);
    const dx = bobber.x - hand.x;
    const dy = bobber.y - hand.y;
    const len = Math.hypot(dx, dy) || 1;
    const tip = {
      x: hand.x + (dx / len) * 20,
      y: hand.y + (dy / len) * 12 - 12,
    };

    const isBite = fishingBitePlayerIds.has(p.id);
    const bobOffset = isBite ? Math.sin(timeSec * 24) * 3 + 3 : Math.sin(timeSec * 3.2) * 1.4;
    const bx = bobber.x;
    const by = bobber.y + bobOffset;

    ctx.save();
    drawPixelLine(ctx, hand.x, hand.y, tip.x, tip.y, '#a16207');
    drawPixelLine(ctx, hand.x, hand.y - 1, tip.x, tip.y - 1, '#fde047');
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.78)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) + 10, bx, by);
    ctx.stroke();

    const ringR = isBite ? 5 + (Math.sin(timeSec * 16) + 1) * 3 : 3.5 + Math.sin(timeSec * 3) * 1;
    ctx.strokeStyle = isBite ? 'rgba(255, 255, 255, 0.95)' : 'rgba(204, 251, 241, 0.65)';
    ctx.beginPath();
    ctx.ellipse(bx, bobber.y + 1, ringR, ringR * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(Math.round(bx) - 2, Math.round(by) - 3, 5, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(Math.round(bx) - 1, Math.round(by) - 2, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(bx) - 1, Math.round(by), 3, 1);

    if (isBite) {
      const px = Math.round(bx);
      const py = Math.round(bobber.y) - 18 + Math.round(Math.sin(timeSec * 14) * 2);
      ctx.fillStyle = ISO_OUTLINE;
      ctx.fillRect(px - 2, py - 1, 5, 11);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px - 1, py, 3, 6);
      ctx.fillRect(px - 1, py + 7, 3, 2);
    }
    ctx.restore();
  }

  // Lalat Pixel 🪰 berputar di sekitar karakter kotor (Bersih < 25%)
  for (const p of dirtyPlayers) {
    const pos = gridToIso(p.renderGx, p.renderGy, p.state === 'sleep' ? 6 : 0);
    for (let f = 0; f < 2; f++) {
      const ang = timeSec * (3.2 + f * 1.1) + f * Math.PI;
      const fx = Math.round(pos.x + Math.cos(ang) * (9 + f * 3));
      const fy = Math.round(pos.y - 18 - f * 5 + Math.sin(ang * 1.8) * 3.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillRect(fx - 1, fy - 1, 3, 1);
      ctx.fillStyle = '#1b1624';
      ctx.fillRect(fx, fy, 2, 2);
    }
  }

  // Lampu Gantung Hangat di atas Meja Makan Panjang (2 pendant hangat!)
  for (const lx of [28.3, 32.6]) {
    const lp = gridToIso(lx, 22.8, 34);
    if (lp.x >= camX - 30 && lp.x <= camX + viewW + 30 && lp.y >= camY - 30 && lp.y <= camY + viewH + 30) {
      drawPixelLine(ctx, lp.x, lp.y - 12, lp.x, lp.y, '#334155');
      ctx.fillStyle = ISO_OUTLINE;
      ctx.fillRect(Math.round(lp.x) - 4, Math.round(lp.y) - 1, 8, 5);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(Math.round(lp.x) - 3, Math.round(lp.y), 6, 2);
      ctx.fillStyle = atmosphere.indoorLampsActive ? '#fef08a' : '#e2e8f0';
      ctx.fillRect(Math.round(lp.x) - 2, Math.round(lp.y) + 2, 4, 2);
    }
  }

  // String Lights Teras Sisi Kanan (24.8..38.7, 25.8..28.9)
  const drawStringLights = (x0: number, y0: number, x1: number, y1: number) => {
    const pA = gridToIso(x0, y0, 29);
    const pB = gridToIso(x1, y1, 29);
    if (
      Math.max(pA.x, pB.x) < camX - 40 ||
      Math.min(pA.x, pB.x) > camX + viewW + 40 ||
      Math.max(pA.y, pB.y) < camY - 40 ||
      Math.min(pA.y, pB.y) > camY + viewH + 40
    ) {
      return;
    }
    const segs = 9;
    let prev = pA;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const sag = Math.sin(t * Math.PI) * 5;
      const cur = { x: pA.x + (pB.x - pA.x) * t, y: pA.y + (pB.y - pA.y) * t + sag };
      drawPixelLine(ctx, prev.x, prev.y, cur.x, cur.y, '#2d2336');
      if (i < segs) {
        ctx.fillStyle =
          atmosphere.stringLightsIntensity > 0 ? (i % 2 === 0 ? '#fef08a' : '#fbbf24') : '#cbd5e1';
        ctx.fillRect(Math.round(cur.x) - 1, Math.round(cur.y) + 1, 2, 2);
      }
      prev = cur;
    }
  };
  drawStringLights(24.8, 25.8, 38.7, 25.8);
  drawStringLights(24.8, 28.9, 38.7, 28.9);
  drawStringLights(24.8, 25.8, 24.8, 28.9);
  drawStringLights(38.7, 25.8, 38.7, 28.9);

  // =====================================================================
  // 4D. PENCAHAYAAN MALAM & SORE NATURAL: OFFSCREEN LIGHTMAP 2-PASS
  // =====================================================================
  const lights: LightSource[] = [];
  const boost = atmosphere.additiveBoost;

  if (atmosphere.indoorLampsActive) {
    for (const rid of INDOOR_ROOM_IDS) {
      const dim = roomDimLevels[rid] ?? 0;
      const occupancy = Math.max(0, Math.min(1, 1 - dim / 0.34));
      const b = MAP_ZONES[rid].bounds;

      if (rid === 'lounge') {
        for (const [lx, ly] of [
          [16.5, 14.5],
          [23.0, 15.5],
          [29.5, 14.8],
        ]) {
          lights.push({
            gx: lx,
            gy: ly,
            gz: 16,
            cutoutRadius: 92 + occupancy * 26,
            cutoutStrength: 0.58 + occupancy * 0.38,
            glowRadius: 74 + occupancy * 20,
            glowRgb: [255, 210, 138],
            glowAlpha: (0.09 + occupancy * 0.08) * boost,
          });
        }
      } else if (rid === 'kitchen') {
        // Lampu dapur + 2 lampu gantung hangat di atas Meja Makan 8 Kursi!
        for (const [lx, ly] of [
          [18.5, 22.5],
          [28.3, 22.8],
          [32.6, 22.8],
        ]) {
          lights.push({
            gx: lx,
            gy: ly,
            gz: 22,
            cutoutRadius: 84 + occupancy * 26,
            cutoutStrength: 0.62 + occupancy * 0.36,
            glowRadius: 72 + occupancy * 22,
            glowRgb: [255, 212, 136],
            glowAlpha: (0.1 + occupancy * 0.09) * boost,
          });
        }
      } else {
        const cx = (b.minX + b.maxX) / 2;
        const cy = (b.minY + b.maxY) / 2;
        lights.push({
          gx: cx,
          gy: cy,
          gz: 16,
          cutoutRadius: 68 + occupancy * 28,
          cutoutStrength: 0.48 + occupancy * 0.48,
          glowRadius: 56 + occupancy * 22,
          glowRgb: [255, 210, 138],
          glowAlpha: (0.07 + occupancy * 0.11) * boost,
        });
      }
    }
  }

  // Cahaya Properti Khas 8 Jurusan
  lights.push(
    { gx: 12.9, gy: 5.7, gz: 18, cutoutRadius: 42, cutoutStrength: 0.72, glowRadius: 40, glowRgb: [56, 189, 248], glowAlpha: 0.18 * boost },
    { gx: 18.4, gy: 5.7, gz: 18, cutoutRadius: 42, cutoutStrength: 0.7, glowRadius: 40, glowRgb: [251, 146, 60], glowAlpha: 0.17 * boost },
    { gx: 24.4, gy: 5.7, gz: 18, cutoutRadius: 44, cutoutStrength: 0.72, glowRadius: 42, glowRgb: [192, 132, 252], glowAlpha: 0.18 * boost },
    { gx: 30.5, gy: 5.4, gz: 28, cutoutRadius: 48, cutoutStrength: 0.8, glowRadius: 44, glowRgb: [186, 230, 253], glowAlpha: 0.2 * boost },
    { gx: 5.8, gy: 16.4, gz: 18, cutoutRadius: 40, cutoutStrength: 0.72, glowRadius: 36, glowRgb: [45, 212, 191], glowAlpha: 0.19 * boost },
    { gx: 5.76, gy: 10.64, gz: 16, cutoutRadius: 34, cutoutStrength: 0.62, glowRadius: 32, glowRgb: [134, 239, 172], glowAlpha: 0.14 * boost },
    { gx: 40.12, gy: 15.55, gz: 26, cutoutRadius: 56, cutoutStrength: 0.85, glowRadius: 50, glowRgb: [255, 210, 138], glowAlpha: 0.18 * boost },
    // Cahaya lembut Lift Rooftop, Bingkai Foto Ruang Tengah, & Gerbang Depan Jalan Kafe
    { gx: 23.0, gy: 10.6, gz: 22, cutoutRadius: 52, cutoutStrength: 0.72, glowRadius: 46, glowRgb: [56, 189, 248], glowAlpha: 0.16 * boost },
    { gx: 34.4, gy: 15.0, gz: 18, cutoutRadius: 44, cutoutStrength: 0.65, glowRadius: 38, glowRgb: [255, 224, 168], glowAlpha: 0.14 * boost },
    { gx: 24.3, gy: 42.2, gz: 22, cutoutRadius: 72, cutoutStrength: 0.78, glowRadius: 62, glowRgb: [251, 146, 60], glowAlpha: 0.16 * boost }
  );

  // Cahaya Akuarium Mini (biru) & Lampu Neon Estetik (pink-cyan) yang dipasang di 8 kamar
  if (economy?.roomDecor) {
    for (const sm of SLOT_LIST) {
      const dec = economy.roomDecor[sm.id];
      if (!dec) continue;
      if (dec.aquarium === 'akuarium') {
        const ap = ROOM_DECOR_ANCHORS[sm.id].aquarium;
        const aqFish = economy.aquariums?.[sm.id] ?? [];
        const hasCaveGlow = aqFish.some(
          (f) => f.catchId === 'ikan_kristal' || f.catchId === 'axolotl_cahaya' || f.catchId === 'mutiara_gua'
        );
        const hasAxo = aqFish.some((f) => f.catchId === 'axolotl_cahaya');
        lights.push({
          gx: ap.gx,
          gy: ap.gy,
          gz: 14,
          cutoutRadius: hasCaveGlow ? 72 : 46,
          cutoutStrength: hasCaveGlow ? 0.88 : 0.72,
          glowRadius: hasCaveGlow ? 64 : 40,
          glowRgb: hasAxo ? [244, 114, 182] : hasCaveGlow ? [34, 211, 238] : [56, 189, 248],
          glowAlpha: (hasCaveGlow ? 0.26 : 0.18) * boost,
        });
      }
      if (dec.corner_a === 'plush_lampion') {
        const ca = ROOM_DECOR_ANCHORS[sm.id].corner_a;
        lights.push({ gx: ca.gx, gy: ca.gy, gz: 12, cutoutRadius: 58, cutoutStrength: 0.76, glowRadius: 50, glowRgb: [251, 113, 133], glowAlpha: 0.19 * boost });
      }
      if (dec.corner_b === 'plush_lampion') {
        const cb = ROOM_DECOR_ANCHORS[sm.id].corner_b;
        lights.push({ gx: cb.gx, gy: cb.gy, gz: 12, cutoutRadius: 58, cutoutStrength: 0.76, glowRadius: 50, glowRgb: [251, 113, 133], glowAlpha: 0.19 * boost });
      }
      if (dec.wall === 'lampu_neon') {
        const wp = ROOM_DECOR_ANCHORS[sm.id].wall;
        lights.push({ gx: wp.gx, gy: wp.gy, gz: 26, cutoutRadius: 50, cutoutStrength: 0.74, glowRadius: 44, glowRgb: [244, 114, 182], glowAlpha: 0.18 * boost });
      }
      if (dec.corner_a === 'toples_kunang') {
        const ca = ROOM_DECOR_ANCHORS[sm.id].corner_a;
        const pulse = 0.92 + Math.sin(timeSec * 3.6) * 0.08;
        lights.push({ gx: ca.gx, gy: ca.gy, gz: 12, cutoutRadius: 68 * pulse, cutoutStrength: 0.78, glowRadius: 56 * pulse, glowRgb: [190, 242, 100], glowAlpha: 0.2 * boost });
      }
      if (dec.corner_b === 'toples_kunang') {
        const cb = ROOM_DECOR_ANCHORS[sm.id].corner_b;
        const pulse = 0.92 + Math.cos(timeSec * 3.6) * 0.08;
        lights.push({ gx: cb.gx, gy: cb.gy, gz: 12, cutoutRadius: 68 * pulse, cutoutStrength: 0.78, glowRadius: 56 * pulse, glowRgb: [190, 242, 100], glowAlpha: 0.2 * boost });
      }
    }
  }

  if (stoveActive) {
    lights.push({ gx: 18.0, gy: 20.6, gz: 14, cutoutRadius: 56, cutoutStrength: 0.85, glowRadius: 50, glowRgb: [255, 160, 68], glowAlpha: 0.2 });
  }

  if (atmosphere.stringLightsIntensity > 0) {
    const si = atmosphere.stringLightsIntensity;
    for (const [sx, sy] of [
      [27.5, 27.3],
      [31.8, 27.3],
      [36.0, 27.3],
    ]) {
      lights.push({ gx: sx, gy: sy, gz: 24, cutoutRadius: 90, cutoutStrength: 0.85 * si, glowRadius: 82, glowRgb: [255, 204, 118], glowAlpha: 0.15 * si });
    }
  }

  if (atmosphere.outdoorLampsOn) {
    const lampStrength = atmosphere.phase === 'sore' ? 0.62 : 0.92;
    const lampAlpha = atmosphere.phase === 'sore' ? 0.12 : 0.17;
    for (const [lx, ly] of [
      [15.6, 26.4],
      [6.2, 34.0],
      [22.4, 34.4],
      [14.2, 42.0],
      [25.2, 39.2],
      [36.8, 30.2],
      [43.0, 35.5],
      [36.8, 38.6],
      [2.5, 14.0],
      [2.5, 27.0],
      [45.8, 16.0],
      [45.8, 30.0],
      [16.0, 44.8],
      [32.0, 44.8],
    ]) {
      lights.push({ gx: lx, gy: ly, gz: 28, cutoutRadius: 74, cutoutStrength: lampStrength, glowRadius: 64, glowRgb: [255, 198, 108], glowAlpha: lampAlpha });
    }
  }

  if (atmosphere.campfireOn) {
    const flickerWave = Math.sin(timeSec * 9.5) * 0.55 + Math.sin(timeSec * 15.3 + 1.1) * 0.45;
    lights.push({
      gx: CAMPFIRE_POS.gx,
      gy: CAMPFIRE_POS.gy,
      gz: 10,
      cutoutRadius: 94 + flickerWave * 7,
      cutoutStrength: 0.96,
      glowRadius: 86 + flickerWave * 6,
      glowRgb: [255, 134, 58],
      glowAlpha: 0.2 + flickerWave * 0.025,
    });
  }

  if (atmosphere.poolNightGlow) {
    for (const [px, py] of [
      [28.5, 33.5],
      [32.2, 33.5],
    ]) {
      lights.push({ gx: px, gy: py, gz: -2, cutoutRadius: 90, cutoutStrength: 0.82, glowRadius: 82, glowRgb: [45, 212, 238], glowAlpha: 0.16 });
    }
    lights.push({ gx: 14.2, gy: 38.1, gz: -2, cutoutRadius: 84, cutoutStrength: 0.65, glowRadius: 74, glowRgb: [45, 212, 191], glowAlpha: 0.13 });
  }

  if (skyEffects) {
    skyEffects.renderInWorld(ctx, 'apartment', nowMs);
    for (const sl of skyEffects.getLightSources('apartment')) {
      lights.push({
        gx: sl.gx,
        gy: sl.gy,
        gz: sl.gz,
        cutoutRadius: sl.cutR,
        cutoutStrength: sl.cutAlpha,
        glowRadius: sl.glowR,
        glowRgb: sl.glowRgb,
        glowAlpha: sl.glowAlpha,
      });
    }
  }

  // Pass 1: Cutout Darkness
  if (atmosphere.darknessColor) {
    const lmCanvas = getLightmapCanvas(viewW, viewH);
    const lmCtx = lmCanvas.getContext('2d')!;
    lmCtx.globalCompositeOperation = 'source-over';
    lmCtx.clearRect(0, 0, viewW, viewH);
    lmCtx.fillStyle = atmosphere.darknessColor;
    lmCtx.fillRect(0, 0, viewW, viewH);

    lmCtx.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const pt = gridToIso(l.gx, l.gy, l.gz);
      const sx = pt.x - camX;
      const sy = pt.y - camY;
      const r = l.cutoutRadius;
      if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) continue;

      const grad = lmCtx.createRadialGradient(sx, sy, r * 0.12, sx, sy, r);
      grad.addColorStop(0, `rgba(0, 0, 0, ${l.cutoutStrength.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(0, 0, 0, ${(l.cutoutStrength * 0.52).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lmCtx.fillStyle = grad;
      lmCtx.fillRect(Math.round(sx - r), Math.round(sy - r), Math.ceil(r * 2), Math.ceil(r * 2));
    }

    lmCtx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lmCanvas, camX, camY);
    ctx.restore();
  }

  if (atmosphere.morningTint) {
    ctx.fillStyle = atmosphere.morningTint;
    ctx.fillRect(camX, camY, viewW, viewH);
  }

  // Pass 2: Warm Additive Glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    if (l.glowAlpha <= 0.01) continue;
    const pt = gridToIso(l.gx, l.gy, l.gz);
    const r = l.glowRadius;
    if (pt.x < camX - r || pt.x > camX + viewW + r || pt.y < camY - r || pt.y > camY + viewH + r) continue;
    const [cr, cg, cb] = l.glowRgb;
    const g = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, r);
    g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${l.glowAlpha.toFixed(3)})`);
    g.addColorStop(0.6, `rgba(${cr}, ${cg}, ${cb}, ${(l.glowAlpha * 0.38).toFixed(3)})`);
    g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(Math.round(pt.x - r), Math.round(pt.y - r), Math.ceil(r * 2), Math.ceil(r * 2));
  }
  ctx.restore();

  // 4E. Efek Cuaca Hujan
  if (weather === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
    ctx.lineWidth = 1;
    for (const wx of [14.8, 20.8, 26.8, 33.0]) {
      for (let d = 0; d < 4; d++) {
        const phase = (timeSec * 1.8 + d * 0.37 + wx * 0.13) % 1;
        const wp = gridToIso(wx + d * 0.35, 5.08, 30 - phase * 11);
        if (wp.x < camX - 20 || wp.x > camX + viewW + 20) continue;
        ctx.beginPath();
        ctx.moveTo(wp.x, wp.y);
        ctx.lineTo(wp.x - 1.5, wp.y + 3);
        ctx.stroke();
      }
    }
    // Riak rintik hujan di Kolam Renang & Kolam Ikan
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    for (let i = 0; i < 10; i++) {
      const cycle = (timeSec * 1.9 + i * 0.29) % 1;
      const rx = pb.minX + 0.5 + ((i * 2.13) % (pb.maxX - pb.minX - 1));
      const ry = pb.minY + 0.5 + ((i * 1.71) % (pb.maxY - pb.minY - 1));
      const rp = gridToIso(rx, ry, -4);
      if (rp.x >= camX - 16 && rp.x <= camX + viewW + 16 && rp.y >= camY - 16 && rp.y <= camY + viewH + 16) {
        const rad = 1 + cycle * 4.5;
        ctx.globalAlpha = Math.max(0, 1 - cycle);
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rad, rad * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 8; i++) {
      const cycle = (timeSec * 1.8 + i * 0.31) % 1;
      const rx = wb.minX + 0.5 + ((i * 1.9) % (wb.maxX - wb.minX - 1));
      const ry = wb.minY + 0.5 + ((i * 1.1) % (wb.maxY - wb.minY - 1));
      const rp = gridToIso(rx, ry, -3);
      if (rp.x >= camX - 16 && rp.x <= camX + viewW + 16 && rp.y >= camY - 16 && rp.y <= camY + viewH + 16) {
        const rad = 1 + cycle * 4;
        ctx.globalAlpha = Math.max(0, 1 - cycle);
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rad, rad * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.62;
    ctx.strokeStyle = '#bae6fd';
    for (let i = 0; i < 74; i++) {
      const seed = i * 97.31;
      const sx = camX + (((seed * 13.7 - timeSec * 72) % (viewW + 40)) + (viewW + 40)) % (viewW + 40) - 20;
      const sy = camY + (((seed * 7.3 + timeSec * 195) % (viewH + 40)) + (viewH + 40)) % (viewH + 40) - 20;
      const g = isoToGrid(sx, sy);
      const inMainApt = g.gx >= 5.1 && g.gx <= 40.9 && g.gy >= 5.1 && g.gy <= 19.9;
      const inBath = g.gx >= 6.1 && g.gx <= 14.9 && g.gy >= 20.0 && g.gy <= 24.9;
      const inKitchen = g.gx >= 15.1 && g.gx <= 38.9 && g.gy >= 20.0 && g.gy <= 25.4;
      if (inMainApt || inBath || inKitchen) continue;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 3, sy + 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4F. Partikel & Proyektil (termasuk Sprite Item 16x16 Melayang saat Suapi / Beri Item!)
  particles.renderParticles(ctx);

  ctx.restore();
}
