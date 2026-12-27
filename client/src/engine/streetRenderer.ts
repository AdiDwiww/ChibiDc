import { SLOTS, SPRITE_HEIGHT, SPRITE_WIDTH, TILE_H, TILE_W } from '../config/roomLayout';
import { STREET_PROPS, STREET_SEATS } from '../config/streetLayout';
import type { Direction, GridBox, WeatherMode } from '../types';
import { getChibiSpriteProvider } from './chibiSprite';
import type { DayNightAtmosphere } from './dayNight';
import {
  drawIsoBox as drawIsoBoxPrimitive,
  drawIsoPrism,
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
import type { ClickMarker, RenderablePlayer } from './roomRenderer';
import type { SkyEffectSystem } from './skyEffects';
import {
  drawActiveRaceCheckpointsAndArrow,
  drawBandInstrumentSpot,
  drawBandStageFloor,
  drawRaceLeaderboardProp,
  drawRaceStartLineFloor,
  type ActiveRaceOverlay,
} from './minigameRenderer';

interface LightSource {
  gx: number;
  gy: number;
  gz: number;
  cutR: number;
  cutAlpha: number;
  glowR: number;
  glowRgb: [number, number, number];
  glowAlpha: number;
}

interface DrawItem {
  depthKey: number;
  tieBreak: number;
  draw: () => void;
}

let streetLightCanvas: HTMLCanvasElement | null = null;
function ensureStreetLightCanvas(w: number, h: number): HTMLCanvasElement {
  if (!streetLightCanvas) streetLightCanvas = document.createElement('canvas');
  if (streetLightCanvas.width !== w || streetLightCanvas.height !== h) {
    streetLightCanvas.width = w;
    streetLightCanvas.height = h;
  }
  return streetLightCanvas;
}

function drawBox(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  dw: number,
  dd: number,
  gz: number,
  dh: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  shadowAlpha = 0.2
): void {
  drawIsoBoxPrimitive(ctx, {
    gx,
    gy,
    gz,
    dw,
    dd,
    dh,
    topColor,
    leftColor,
    rightColor,
    shadowAlpha,
  });
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  dw: number,
  dd: number,
  gz: number,
  fill: string,
  stroke?: string
): void {
  const poly = [
    gridToIso(gx, gy, gz),
    gridToIso(gx + dw, gy, gz),
    gridToIso(gx + dw, gy + dd, gz),
    gridToIso(gx, gy + dd, gz),
  ];
  fillCrispPolygon(ctx, poly, fill);
  if (stroke) strokeCrispPolygon(ctx, poly, stroke);
}

/**
 * Helper bersama menggambar Skuter Pixel 2-Pass (Back + Front) warna jurusan!
 * - Pass 1 (`drawPixelScooter`): Roda berputar + bodi jok/dek + puff kecepatan + (saat hadap belakang: setang depan)
 * - Karakter digambar di tengah dengan pose `'scooter'` (tangan pegang setang, kaki di dek!)
 * - Pass 2 (`drawPixelScooterFront`): Tameng depan/setang/lampu sorot (hadap depan) atau spakbor belakang/lampu rem (hadap belakang)!
 */
export function drawPixelScooter(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  dir: Direction,
  accentColor: string,
  moving: boolean,
  timeSec: number
): void {
  const x = Math.round(sx);
  const y = Math.round(sy);
  const rightFacing = dir === 'down_right' || dir === 'up_right';
  const facingBack = dir === 'up_left' || dir === 'up_right';
  const sign = rightFacing ? 1 : -1;
  const bob = moving ? Math.round(Math.sin(timeSec * 22) * 0.9) : Math.round(Math.sin(timeSec * 4) * 0.35);
  const wheelPhase = moving ? Math.floor(timeSec * 18) % 4 : 0;

  // 1. Efek asap/angin kecepatan di belakang roda belakang saat melaju!
  if (moving) {
    const puffPhase = (timeSec * 6) % 1;
    const p1x = Math.round(x - sign * (13 + puffPhase * 9));
    const p1y = Math.round(y - 3 - puffPhase * 4);
    ctx.fillStyle = `rgba(226, 232, 240, ${(0.72 * (1 - puffPhase)).toFixed(2)})`;
    ctx.fillRect(p1x - 2, p1y - 1, 4, 3);
    const p2Phase = (timeSec * 6 + 0.5) % 1;
    const p2x = Math.round(x - sign * (13 + p2Phase * 10));
    const p2y = Math.round(y - 4 - p2Phase * 4);
    ctx.fillStyle = `rgba(186, 230, 253, ${(0.55 * (1 - p2Phase)).toFixed(2)})`;
    ctx.fillRect(p2x - 1, p2y - 1, 3, 2);
  }

  // Helper roda chunky berputar (outline 1px + ban gelap + pelek perak berputar)
  const drawWheel = (wx: number, wy: number) => {
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(wx - 3, wy - 5, 7, 6);
    ctx.fillRect(wx - 2, wy - 6, 5, 8);
    ctx.fillStyle = '#334155';
    ctx.fillRect(wx - 2, wy - 4, 5, 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(wx - 1, wy - 3, 3, 2);
    // Spoke kilau berputar sesuai wheelPhase
    const spX = wheelPhase === 0 ? -1 : wheelPhase === 1 ? 0 : wheelPhase === 2 ? 1 : 0;
    const spY = wheelPhase === 1 ? -1 : wheelPhase === 3 ? 0 : -1;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(wx + spX, wy - 2 + spY, 1, 1);
  };

  const rearWx = x - sign * 9;
  const frontWx = x + sign * 9;
  drawWheel(rearWx, y + 1);
  drawWheel(frontWx, y + 1);

  // 2. Dek footboard (pijakan kaki lebar + aksen warna jurusan + jok belakang)
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(x - 12, y - 8 + bob, 24, 6);
  ctx.fillStyle = accentColor;
  ctx.fillRect(x - 11, y - 7 + bob, 22, 4);
  // Trim garis putih retro di sisi bodi skuter
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x - 10, y - 5 + bob, 20, 1);
  // Karpet pijakan gelap di atas dek
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 5, y - 8 + bob, 10, 2);

  // Bodi belakang melengkung + jok kecil empuk
  const rearBodyX = rightFacing ? x - 13 : x + 4;
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(rearBodyX, y - 12 + bob, 9, 6);
  ctx.fillStyle = accentColor;
  ctx.fillRect(rearBodyX + 1, y - 11 + bob, 7, 4);
  ctx.fillStyle = '#334155';
  ctx.fillRect(rearBodyX + 1, y - 12 + bob, 6, 2);
  // Lampu rem merah menyala di ujung belakang
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(rightFacing ? x - 13 : x + 12, y - 10 + bob, 2, 2);

  // Jika menghadap belakang (up_left/up_right), gambar tameng depan & setang di BELAKANG chibi!
  if (facingBack) {
    const stemX = x + sign * 9;
    // Sorot lampu depan di lantai depan skuter
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
    ctx.beginPath();
    ctx.moveTo(stemX + sign * 3, y - 14 + bob);
    ctx.lineTo(stemX + sign * 18, y - 19 + bob);
    ctx.lineTo(stemX + sign * 18, y - 8 + bob);
    ctx.closePath();
    ctx.fill();

    // Tameng & tiang setang depan
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(stemX - 3, y - 19 + bob, 6, 13);
    ctx.fillStyle = accentColor;
    ctx.fillRect(stemX - 2, y - 18 + bob, 4, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(stemX - 1, y - 17 + bob, 1, 9);
    // Setang T-bar + spion
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(stemX - 5, y - 21 + bob, 11, 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(stemX - 4, y - 20 + bob, 9, 1);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(stemX - 5, y - 20 + bob, 2, 1);
    ctx.fillRect(stemX + 4, y - 20 + bob, 2, 1);
    // Lampu depan kuning terang
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(stemX + sign * 2, y - 18 + bob, 2, 3);
  }
}

/**
 * Pass 2 Skuter Pixel — digambar DI DEPAN kaki/tangan chibi agar benar-benar terlihat
 * sedang duduk/berdiri DI DALAM skuter sambil memegang setang!
 */
export function drawPixelScooterFront(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  dir: Direction,
  accentColor: string,
  moving: boolean,
  timeSec: number
): void {
  const x = Math.round(sx);
  const y = Math.round(sy);
  const rightFacing = dir === 'down_right' || dir === 'up_right';
  const facingBack = dir === 'up_left' || dir === 'up_right';
  const sign = rightFacing ? 1 : -1;
  const bob = moving ? Math.round(Math.sin(timeSec * 22) * 0.9) : Math.round(Math.sin(timeSec * 4) * 0.35);

  if (facingBack) {
    // Saat hadap belakang: spakbor belakang + lampu rem menyala di depan tumit chibi
    const rearX = rightFacing ? x - 12 : x + 5;
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(rearX, y - 10 + bob, 8, 5);
    ctx.fillStyle = accentColor;
    ctx.fillRect(rearX + 1, y - 9 + bob, 6, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(rightFacing ? rearX + 1 : rearX + 5, y - 9 + bob, 2, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(rightFacing ? rearX + 1 : rearX + 6, y - 9 + bob, 1, 1);
    return;
  }

  // Hadap depan (down_left / down_right): Tameng depan elegan + setang + spion + sorot lampu!
  const stemX = x + sign * 8;

  // Sorot cahaya lampu depan lembut
  ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
  ctx.beginPath();
  ctx.moveTo(stemX + sign * 3, y - 15 + bob);
  ctx.lineTo(stemX + sign * 19, y - 19 + bob);
  ctx.lineTo(stemX + sign * 19, y - 6 + bob);
  ctx.closePath();
  ctx.fill();

  // Spakbor roda depan + tameng kaki (front shield)
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(stemX - 2, y - 16 + bob, 6, 12);
  ctx.fillStyle = accentColor;
  ctx.fillRect(stemX - 1, y - 15 + bob, 4, 10);
  // Garis balap putih di tengah tameng
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(stemX + (rightFacing ? 1 : 0), y - 14 + bob, 1, 8);

  // Tiang kemudi chrome & stang lebar tepat di genggaman tangan chibi
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(stemX - 1, y - 20 + bob, 3, 5);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(stemX, y - 19 + bob, 1, 4);

  // Setang T-bar + grip karet hitam di ujung kiri/kanan
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(stemX - 5, y - 21 + bob, 11, 3);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(stemX - 3, y - 20 + bob, 7, 1);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(stemX - 4, y - 20 + bob, 2, 1);
  ctx.fillRect(stemX + 3, y - 20 + bob, 2, 1);

  // Spion mungil chrome di atas stang
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(stemX - sign * 2, y - 24 + bob, 3, 3);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(stemX - sign * 2 + 1, y - 23 + bob, 1, 1);

  // Lampu depan retro bundar menyala kuning hangat + inti putih
  ctx.fillStyle = ISO_OUTLINE;
  ctx.fillRect(stemX + sign * 2, y - 18 + bob, 4, 4);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(stemX + sign * 2 + (rightFacing ? 0 : 1), y - 17 + bob, 3, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(stemX + sign * 3, y - 17 + bob, 1, 1);
}

/**
 * Helper menggambar Pelampung Bebek / Donat (Reward Lv. 3+ saat berenang di kolam!)
 */
export function drawSwimFloatie(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  variant: 'duck' | 'donut'
): void {
  const x = Math.round(sx);
  const y = Math.round(sy);
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ISO_OUTLINE;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 10, 4.8, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.strokeStyle = variant === 'duck' ? '#facc15' : '#f472b6';
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 10, 4.8, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (variant === 'duck') {
    // Kepala bebek mini kuning di depan pelampung
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(x + 7, y - 6, 6, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 8, y - 5, 4, 4);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x + 11, y - 3, 3, 2);
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(x + 10, y - 4, 1, 1);
  } else {
    // Taburan meses warna-warni pelampung donat
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x - 6, y + 2, 2, 1);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 2, y + 3, 2, 1);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(x + 6, y + 1, 2, 1);
  }
  ctx.restore();
}

export function renderStreetWorldFrame(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  players: RenderablePlayer[],
  selfId: string | null,
  atmosphere: DayNightAtmosphere,
  weather: WeatherMode,
  particles: ParticleSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  nowMs: number,
  nightMarketOpen = false,
  skyEffects?: SkyEffectSystem,
  raceOverlay?: ActiveRaceOverlay | null
): void {
  const timeSec = nowMs / 1000;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#386646';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // =========================================================================
  // LAYER 1: FULL-BLEED NEIGHBORHOOD TILES (Margin luas -6..42 x -6..34 -> 0% void!)
  // =========================================================================
  const c0 = isoToGrid(camX, camY);
  const c1 = isoToGrid(camX + viewW, camY);
  const c2 = isoToGrid(camX, camY + viewH);
  const c3 = isoToGrid(camX + viewW, camY + viewH);

  const minGx = Math.floor(Math.min(c0.gx, c1.gx, c2.gx, c3.gx)) - 2;
  const maxGx = Math.ceil(Math.max(c0.gx, c1.gx, c2.gx, c3.gx)) + 3;
  const minGy = Math.floor(Math.min(c0.gy, c1.gy, c2.gy, c3.gy)) - 2;
  const maxGy = Math.ceil(Math.max(c0.gy, c1.gy, c2.gy, c3.gy)) + 3;

  const cb = STREET_PROPS.cafeBounds;
  const mb = STREET_PROPS.martBounds;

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

      const checker = (gx + gy) % 2 === 0;
      let fill = checker ? '#447a52' : '#3d704a';
      let edge = '#335e3e';

      if (gy >= 13 && gy < 17) {
        // Aspal Jalan Kompleks
        fill = checker ? '#363b4d' : '#313647';
        edge = '#282c3b';
      } else if (gx >= cb.minX && gx < cb.maxX && gy >= cb.minY && gy < cb.maxY) {
        // Lantai Kayu Hangat Kafe & Toko Dekorasi Cozy Corner
        fill = checker ? '#b88354' : '#ab7648';
        edge = '#825530';
      } else if (gx >= mb.minX && gx < mb.maxX && gy >= mb.minY && gy < mb.maxY) {
        // Lantai Keramik Bersih Minimarket 24 Jam
        fill = checker ? '#e2e8f0' : '#cbd5e1';
        edge = '#94a3b8';
      } else if (gy >= 11 && gy < 13 || gy >= 17 && gy < 19 || (gx >= 15 && gx < 21 && gy >= 4 && gy < 24)) {
        // Trotoar Paving Kota & Jalur Utama ke Gerbang Apartemen
        fill = checker ? '#9ca3af' : '#9098a6';
        edge = '#6b7280';
      } else if (gx >= 12 && gx < 24 && gy >= 19 && gy < 24) {
        // Plaza Batu Sudut Taman Kota
        fill = checker ? '#c8b89d' : '#bca98d';
        edge = '#96846a';
      }

      drawDiamond(ctx, gx, gy, 1, 1, 0, fill, edge);

      // Zebra Crossings & Garis Marka Jalan Aspal
      if (gy >= 13 && gy < 17) {
        const isZebra = (gx >= 16 && gx < 20) || (gx >= 8 && gx < 10) || (gx >= 26 && gx < 28);
        if (isZebra) {
          drawDiamond(ctx, gx + 0.12, gy + 0.25, 0.76, 0.45, 0.2, '#f8fafc');
        } else if (gy === 15 && gx % 2 === 0) {
          drawDiamond(ctx, gx + 0.1, gy - 0.08, 0.8, 0.16, 0.2, '#fde047');
        }
      }
    }
  }

  // Portal Pad Gerbang Depan Apartemen (bercahaya biru-emas)
  const gPad = STREET_PROPS.apartmentGate.portalPad;
  const pulse = 0.24 + (Math.sin(timeSec * 3.5) + 1) * 0.1;
  drawDiamond(
    ctx,
    gPad.minX,
    gPad.minY,
    gPad.maxX - gPad.minX,
    gPad.maxY - gPad.minY,
    0.3,
    `rgba(56, 189, 248, ${pulse.toFixed(2)})`,
    '#7dd3fc'
  );
  // Portal Pad Halte Bus Hutan (Kiri - hijau pinus) & Pantai (Kanan - biru laut)
  const fPad = STREET_PROPS.forestBusStop.portalPad;
  drawDiamond(
    ctx,
    fPad.minX,
    fPad.minY,
    fPad.maxX - fPad.minX,
    fPad.maxY - fPad.minY,
    0.3,
    `rgba(74, 222, 128, ${pulse.toFixed(2)})`,
    '#86efac'
  );
  const bPad = STREET_PROPS.beachBusStop.portalPad;
  drawDiamond(
    ctx,
    bPad.minX,
    bPad.minY,
    bPad.maxX - bPad.minX,
    bPad.maxY - bPad.minY,
    0.3,
    `rgba(56, 189, 248, ${pulse.toFixed(2)})`,
    '#38bdf8'
  );

  // Petak bunga warna-warni di Sudut Taman Kota
  for (const [fx, fy, col] of [
    [6.5, 20.5, '#f472b6'],
    [7.4, 21.3, '#fde047'],
    [8.2, 20.8, '#fb7185'],
    [27.8, 20.6, '#c084fc'],
    [28.6, 21.4, '#fde047'],
    [29.2, 20.4, '#38bdf8'],
  ] as const) {
    const fp = gridToIso(fx, fy, 1);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(Math.round(fp.x) - 3, Math.round(fp.y) - 1, 6, 3);
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(fp.x) - 2, Math.round(fp.y) - 2, 2, 2);
    ctx.fillRect(Math.round(fp.x) + 1, Math.round(fp.y) - 1, 2, 2);
  }

  // Highlight objek interaktif aktif
  if (highlightBox) {
    const b = highlightBox.box;
    drawDiamond(
      ctx,
      b.minX - 0.1,
      b.minY - 0.1,
      b.maxX - b.minX + 0.2,
      b.maxY - b.minY + 0.2,
      0.5,
      `${highlightBox.color}30`,
      highlightBox.color
    );
  }

  // Click marker
  if (clickMarker && nowMs - clickMarker.createdAt < 720) {
    const prog = (nowMs - clickMarker.createdAt) / 720;
    const pt = gridToIso(clickMarker.gx, clickMarker.gy, 0.5);
    ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - prog).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, 4 + prog * 8, 2 + prog * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // =========================================================================
  // LAYER 2: PANGGUNG BAND, GARIS START BALAP, & TEMPAT DUDUK (WAJIB DI BAWAH KARAKTER!)
  // =========================================================================
  drawRaceStartLineFloor(ctx, 'street');
  drawBandStageFloor(ctx, STREET_PROPS.bandStageBounds, timeSec, 'BAND STAGE');

  for (const s of STREET_SEATS) {
    const b = s.footprint;
    if (s.id.startsWith('band_')) {
      drawBandInstrumentSpot(ctx, s, timeSec);
    } else if (s.id.startsWith('street_cafe_')) {
      drawBox(ctx, b.minX + 0.08, b.minY + 0.08, 0.64, 0.64, 0, 5.5, '#f59e0b', '#d97706', '#92400e', 0.16);
    } else {
      drawBox(ctx, b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY, 0, 5.5, '#a66e46', '#7a4d2f', '#593620', 0.18);
    }
  }

  // =========================================================================
  // LAYER 3: Y-SORTED BANGUNAN CUTAWAY, KAFE, MINIMARKET, MESIN CAPIT, & PEMAIN
  // =========================================================================
  const drawList: DrawItem[] = [];
  const provider = getChibiSpriteProvider();

  // 3A. GERBANG DEPAN APARTEMEN (North Center 16.4..19.6, y: 3.9..4.85)
  drawList.push({
    depthKey: 18.0 + 4.85,
    tieBreak: 1,
    draw: () => {
      // 2 Pilar gerbang batu-bata + lengkungan atas + papan APARTEMEN
      drawBox(ctx, 16.4, 3.95, 0.72, 0.85, 0, 32, '#cbd5e1', '#94a3b8', '#64748b');
      drawBox(ctx, 18.88, 3.95, 0.72, 0.85, 0, 32, '#cbd5e1', '#94a3b8', '#64748b');
      drawBox(ctx, 16.3, 3.95, 3.4, 0.85, 26, 8, '#334155', '#1e293b', '#0f172a');
      const sp = gridToIso(18.0, 4.8, 30);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('APARTEMEN ▲', Math.round(sp.x), Math.round(sp.y + 2));
    },
  });

  // 3A-2. PAPAN LEADERBOARD & START SIRKUIT BALAP SKUTER
  drawList.push({
    depthKey: 18.0 + 12.6,
    tieBreak: 3,
    draw: () => {
      drawRaceLeaderboardProp(ctx, STREET_PROPS.raceStartBoard.footprint, timeSec, 'BALAP SKUTER');
    },
  });

  // 3B. KAFE & TOKO DEKORASI "COZY CORNER" (4.4..14.8, y: 4.4..11.5)
  drawList.push({
    depthKey: 9.5 + 4.85,
    tieBreak: 1,
    draw: () => {
      // Dinding belakang & kiri cutaway hangat
      drawBox(ctx, 4.4, 4.4, 10.4, 0.42, 0, 34, '#d4a373', '#b07b4c', '#825530');
      drawBox(ctx, 4.4, 4.82, 0.4, 6.7, 0, 20, '#d4a373', '#b07b4c', '#825530');
      // Kanopi belang merah-krem di atas kafe!
      for (let i = 0; i < 8; i++) {
        const col = i % 2 === 0 ? '#dc2626' : '#fef3c7';
        const colD = i % 2 === 0 ? '#991b1b' : '#fde68a';
        drawBox(ctx, 4.8 + i * 1.25, 4.8, 1.25, 0.7, 29, 5, col, colD, colD, 0);
      }
      const sign = gridToIso(9.5, 4.85, 36);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(Math.round(sign.x - 28), Math.round(sign.y - 5), 56, 9);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('COZY CAFE & DECOR', Math.round(sign.x), Math.round(sign.y + 2));
    },
  });

  // Meja Kasir Kafe + NPC Kucing Barista + Rak Pajangan Dekorasi!
  drawList.push({
    depthKey: 9.8 + 6.4,
    tieBreak: 3,
    draw: () => {
      // Meja kasir espresso
      drawBox(ctx, 6.2, 5.1, 4.2, 1.2, 0, 12, '#a66e46', '#7a4d2f', '#593620');
      // Mesin kopi espresso silver
      drawBox(ctx, 6.5, 5.3, 0.85, 0.7, 12, 8, '#cbd5e1', '#94a3b8', '#475569', 0);
      // NPC Kucing Barista Pixel (bernapas & mengangguk ramah di balik kasir!)
      const catBob = Math.floor(timeSec * 2) % 2;
      const cp = gridToIso(8.4, 5.3, 18 + catBob);
      const cx = Math.round(cp.x);
      const cy = Math.round(cp.y);
      ctx.fillStyle = ISO_OUTLINE;
      ctx.fillRect(cx - 5, cy - 10, 10, 10);
      ctx.fillStyle = '#f59e0b'; // kucing oranye barista
      ctx.fillRect(cx - 4, cy - 9, 8, 8);
      ctx.fillRect(cx - 4, cy - 11, 2, 2); // telinga kiri
      ctx.fillRect(cx + 2, cy - 11, 2, 2); // telinga kanan
      ctx.fillStyle = '#ffffff'; // moncong & celemek barista hijau
      ctx.fillRect(cx - 2, cy - 4, 4, 2);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(cx - 4, cy - 1, 8, 4);
      ctx.fillStyle = '#1e1b2e'; // mata
      ctx.fillRect(cx - 3, cy - 7, 1, 2);
      ctx.fillRect(cx + 2, cy - 7, 1, 2);

      // Rak Pajangan Dekorasi Kamar (Plushie, Monstera, Lampu Neon, Akuarium mini!)
      drawBox(ctx, 11.0, 5.1, 2.7, 1.0, 0, 13, '#8d5b3c', '#6b432b', '#4f301e');
      // Mini Akuarium display biru
      drawBox(ctx, 11.2, 5.3, 0.8, 0.65, 13, 7, '#bae6fd', '#38bdf8', '#0284c7', 0);
      // Mini Monstera hijau
      drawBox(ctx, 12.25, 5.35, 0.45, 0.45, 13, 6, '#4ade80', '#22c55e', '#15803d', 0);
      // Mini Gramofon emas
      drawBox(ctx, 12.95, 5.35, 0.5, 0.5, 13, 6, '#fde047', '#f59e0b', '#b45309', 0);
    },
  });

  // 2 Meja Nongkrong Kafe (Meja 2 di kanan punya Permainan 💣 Sambung Kata Bom!)
  for (const [mx, my] of [
    [7.2, 9.2],
    [10.8, 9.2],
  ] as const) {
    drawList.push({
      depthKey: mx + 0.7 + my + 0.5,
      tieBreak: 3,
      draw: () => {
        drawBox(ctx, mx, my, 1.35, 0.95, 0, 10, '#f8fafc', '#cbd5e1', '#94a3b8');
        if (mx > 10) {
          // Kartu huruf + Bom Kata pixel di atas Meja Kafe 2
          drawBox(ctx, mx + 0.82, my + 0.34, 0.36, 0.32, 10, 2.5, '#fef08a', '#f8fafc', '#cbd5e1', 0);
          const bp = gridToIso(mx + 0.54, my + 0.5, 14);
          const bx = Math.round(bp.x);
          const by = Math.round(bp.y);
          ctx.fillStyle = ISO_OUTLINE;
          ctx.beginPath();
          ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#27273a';
          ctx.beginPath();
          ctx.arc(bx, by, 3.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#64748b';
          ctx.fillRect(bx - 2, by - 2, 2, 1);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(bx + 1, by - 7, 2, 2);
          ctx.fillStyle = Math.floor(nowMs / 180) % 2 === 0 ? '#fde047' : '#ef4444';
          ctx.fillRect(bx + 2, by - 9, 3, 3);
        } else {
          drawIsoPrism(ctx, {
            baseGrid: makeGridOctagon(mx + 0.65, my + 0.45, 0.16),
            gz: 10,
            dh: 3,
            topColor: '#5c3520',
            leftColor: '#fef3c7',
            rightColor: '#fde68a',
          });
        }
      },
    });
  }

  // Kotak Jual Kayu (Shipping Bin) di samping Kafe
  drawList.push({
    depthKey: 14.35 + 11.2,
    tieBreak: 3,
    draw: () => {
      const f = STREET_PROPS.shippingBin.footprint;
      drawBox(ctx, f.minX, f.minY, f.maxX - f.minX, f.maxY - f.minY, 0, 11, '#b45309', '#92400e', '#78350f');
      drawBox(ctx, f.minX - 0.04, f.minY - 0.04, f.maxX - f.minX + 0.08, f.maxY - f.minY + 0.08, 10, 2.5, '#d97706', '#b45309', '#78350f', 0);
      const coinPt = gridToIso((f.minX + f.maxX) / 2, f.maxY + 0.02, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(coinPt.x) - 2, Math.round(coinPt.y) - 2, 4, 4);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(Math.round(coinPt.x) - 1, Math.round(coinPt.y) - 1, 2, 2);
    },
  });

  // 3C. MINIMARKET 24 JAM + RAK BELANJA + MESIN CAPIT (CLAW MACHINE)
  drawList.push({
    depthKey: 26.5 + 4.85,
    tieBreak: 1,
    draw: () => {
      // Dinding belakang & kanan Minimarket 24H
      drawBox(ctx, 21.2, 4.4, 10.4, 0.42, 0, 34, '#f8fafc', '#cbd5e1', '#94a3b8');
      drawBox(ctx, 31.2, 4.82, 0.4, 6.7, 0, 20, '#f8fafc', '#cbd5e1', '#94a3b8');
      // Strip Neon 3 warna khas Minimarket 24 Jam (hijau, putih, oranye-merah)
      drawBox(ctx, 21.2, 4.78, 10.4, 0.25, 31, 4, '#22c55e', '#16a34a', '#15803d', 0);
      drawBox(ctx, 21.2, 4.78, 10.4, 0.25, 28, 3, '#f97316', '#ea580c', '#c2410c', 0);
      const sign = gridToIso(26.2, 4.9, 36);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(Math.round(sign.x - 24), Math.round(sign.y - 5), 48, 9);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('24H MINIMART', Math.round(sign.x), Math.round(sign.y + 2));
    },
  });

  // Kasir Minimarket & Rak Bahan Spesial
  drawList.push({
    depthKey: 25.0 + 6.4,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 22.4, 5.1, 5.1, 1.2, 0, 12, '#38bdf8', '#0284c7', '#0369a1');
      // Layar kasir + rak kulkas minuman
      drawBox(ctx, 23.0, 5.3, 0.9, 0.5, 12, 6, '#1e293b', '#0f172a', '#0f172a', 0);
      drawBox(ctx, 25.2, 5.2, 2.0, 0.8, 12, 11, '#fef3c7', '#fde68a', '#f59e0b', 0);
    },
  });

  // Rak Snack Tengah Minimarket
  drawList.push({
    depthKey: 25.1 + 10.0,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 23.4, 9.15, 3.35, 0.82, 0, 13, '#f8fafc', '#cbd5e1', '#94a3b8');
      for (let i = 0; i < 5; i++) {
        const cols = ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#f472b6'];
        drawBox(ctx, 23.55 + i * 0.62, 9.28, 0.45, 0.5, 13, 4, cols[i], cols[i], cols[i], 0);
      }
    },
  });

  // Mesin Capit (Claw Machine) bercahaya pink-cyan di pojok kanan Minimarket!
  drawList.push({
    depthKey: 29.8 + 6.5,
    tieBreak: 3,
    draw: () => {
      const f = STREET_PROPS.clawMachine.footprint;
      // Bodi bawah merah-pink arcade
      drawBox(ctx, f.minX, f.minY, 1.5, 1.35, 0, 11, '#ec4899', '#db2777', '#9d174d');
      // Kabinet kaca bening + boneka warna-warni di dalamnya!
      drawBox(ctx, f.minX + 0.05, f.minY + 0.05, 1.4, 1.25, 11, 15, 'rgba(186,230,253,0.4)', 'rgba(125,211,252,0.28)', 'rgba(56,189,248,0.24)', 0);
      // Boneka mini di dalam kaca (bebek kuning, dino hijau, panda putih)
      const p1 = gridToIso(f.minX + 0.45, f.minY + 0.8, 13);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(p1.x) - 2, Math.round(p1.y) - 2, 4, 4);
      const p2 = gridToIso(f.minX + 0.95, f.minY + 0.85, 13);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(Math.round(p2.x) - 2, Math.round(p2.y) - 2, 4, 4);
      const p3 = gridToIso(f.minX + 0.72, f.minY + 0.55, 13);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(p3.x) - 2, Math.round(p3.y) - 2, 4, 4);
      // Capit besi bergerak pelan kiri-kanan di dalam mesin!
      const clawX = f.minX + 0.75 + Math.sin(timeSec * 2.2) * 0.35;
      const cl = gridToIso(clawX, f.minY + 0.7, 23);
      drawPixelLine(ctx, cl.x, cl.y - 3, cl.x, cl.y + 3, '#e2e8f0');
      // Atap neon atas Mesin Capit
      drawBox(ctx, f.minX, f.minY, 1.5, 1.35, 26, 4, '#f472b6', '#ec4899', '#be185d', 0);
    },
  });

  // 3D. AIR MANCUR TAMAN KOTA (16.9..19.1, y: 20.2..22.0)
  drawList.push({
    depthKey: 18.0 + 22.0,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 16.95, 20.25, 2.1, 1.7, 0, 5, '#e2e8f0', '#cbd5e1', '#94a3b8');
      drawDiamond(ctx, 17.15, 20.45, 1.7, 1.3, 5.2, '#38bdf8', '#0284c7');
      drawBox(ctx, 17.7, 20.85, 0.6, 0.5, 5, 11, '#cbd5e1', '#94a3b8', '#64748b', 0);
      // Animasi semburan air mancur berkilau
      const jet = gridToIso(18.0, 21.1, 17 + (Math.floor(timeSec * 8) % 3));
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(Math.round(jet.x) - 1, Math.round(jet.y) - 2, 3, 4);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(Math.round(jet.x) - 4, Math.round(jet.y) + 2, 2, 2);
      ctx.fillRect(Math.round(jet.x) + 3, Math.round(jet.y) + 2, 2, 2);
    },
  });

  // 3D2. HALTE BUS & PAPAN ARAH HUTAN (Kiri) & PANTAI (Kanan)
  drawList.push({
    depthKey: 5.1 + 18.6,
    tieBreak: 3,
    draw: () => {
      const f = STREET_PROPS.forestBusStop.footprint;
      // Tiang & atap halte hijau pinus
      drawBox(ctx, f.minX + 0.08, f.minY + 0.08, 0.2, 0.2, 0, 22, '#64748b', '#475569', '#334155', 0.15);
      drawBox(ctx, f.minX + 0.08, f.maxY - 0.28, 0.2, 0.2, 0, 22, '#64748b', '#475569', '#334155', 0.15);
      drawBox(ctx, f.minX, f.minY, 1.15, 1.1, 22, 4, '#22c55e', '#16a34a', '#15803d', 0.1);
      // Bangku mini halte + papan petunjuk "HUTAN"
      drawBox(ctx, f.minX + 0.28, f.minY + 0.15, 0.45, 0.8, 0, 5, '#b45309', '#92400e', '#78350f', 0);
      const signPt = gridToIso(f.minX + 0.6, f.minY + 0.55, 29);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(Math.round(signPt.x) - 18, Math.round(signPt.y) - 6, 36, 9);
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BUS HUTAN', Math.round(signPt.x), Math.round(signPt.y) + 1);
    },
  });

  drawList.push({
    depthKey: 30.9 + 18.6,
    tieBreak: 3,
    draw: () => {
      const f = STREET_PROPS.beachBusStop.footprint;
      // Tiang & atap halte biru pantai
      drawBox(ctx, f.maxX - 0.28, f.minY + 0.08, 0.2, 0.2, 0, 22, '#64748b', '#475569', '#334155', 0.15);
      drawBox(ctx, f.maxX - 0.28, f.maxY - 0.28, 0.2, 0.2, 0, 22, '#64748b', '#475569', '#334155', 0.15);
      drawBox(ctx, f.minX, f.minY, 1.15, 1.1, 22, 4, '#38bdf8', '#0284c7', '#0369a1', 0.1);
      drawBox(ctx, f.minX + 0.35, f.minY + 0.15, 0.45, 0.8, 0, 5, '#b45309', '#92400e', '#78350f', 0);
      const signPt = gridToIso(f.minX + 0.6, f.minY + 0.55, 29);
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(Math.round(signPt.x) - 19, Math.round(signPt.y) - 6, 38, 9);
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BUS PANTAI', Math.round(signPt.x), Math.round(signPt.y) + 1);
    },
  });

  // 3D3. GERBANG LAMPION PASAR MALAM (Ujung Kanan Boulevard: Buka 19:00–03:00!)
  drawList.push({
    depthKey: 31.2 + 16.6,
    tieBreak: 3,
    draw: () => {
      const f = STREET_PROPS.nightMarketGate.footprint;
      // 2 Pilar gapura merah-emas tradisional
      drawBox(ctx, f.minX + 0.12, f.minY + 0.08, 0.45, 0.45, 0, 29, '#dc2626', '#b91c1c', '#7f1d1d', 0.2);
      drawBox(ctx, f.minX + 0.12, f.maxY - 0.55, 0.45, 0.45, 0, 29, '#dc2626', '#b91c1c', '#7f1d1d', 0.2);
      // Atap gapura bertingkat
      drawBox(ctx, f.minX - 0.08, f.minY - 0.05, 0.9, f.maxY - f.minY + 0.1, 28, 4.5, '#f59e0b', '#d97706', '#b45309', 0.1);
      drawBox(ctx, f.minX + 0.04, f.minY + 0.15, 0.65, f.maxY - f.minY - 0.3, 32, 3, '#ef4444', '#dc2626', '#991b1b', 0);

      // Deretan lampion merah-kuning bergoyang di bawah palang gerbang
      for (let i = 0; i < 4; i++) {
        const ly = f.minY + 0.65 + i * 0.62;
        const sway = Math.sin(timeSec * 3.2 + i) * 1.2;
        const lp = gridToIso(f.minX + 0.35, ly, 25);
        ctx.fillStyle = nightMarketOpen ? (i % 2 === 0 ? '#ef4444' : '#facc15') : '#64748b';
        ctx.fillRect(Math.round(lp.x + sway) - 2, Math.round(lp.y) - 2, 5, 6);
        if (nightMarketOpen) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(Math.round(lp.x + sway) - 1, Math.round(lp.y), 3, 2);
        }
      }

      // Jika TUTUP (di luar 19:00–03:00), pasang palang kayu & papan jadwal!
      if (!nightMarketOpen) {
        drawBox(ctx, f.minX + 0.15, f.minY + 0.5, 0.35, f.maxY - f.minY - 1.0, 5, 5, '#92400e', '#78350f', '#451a03', 0.12);
      } else {
        // Portal pad merah-emas berkilau saat BUKA!
        const pad = STREET_PROPS.nightMarketGate.portalPad;
        const glowA = 0.24 + (Math.sin(timeSec * 3.8) + 1) * 0.1;
        drawDiamond(
          ctx,
          pad.minX,
          pad.minY,
          pad.maxX - pad.minX,
          pad.maxY - pad.minY,
          0.35,
          `rgba(244, 63, 94, ${glowA.toFixed(2)})`,
          '#fde047'
        );
      }

      const signPt = gridToIso(f.minX + 0.35, (f.minY + f.maxY) / 2, 38);
      ctx.fillStyle = nightMarketOpen ? '#7f1d1d' : '#1e293b';
      ctx.fillRect(Math.round(signPt.x) - 28, Math.round(signPt.y) - 6, 56, 10);
      ctx.fillStyle = nightMarketOpen ? '#fef08a' : '#cbd5e1';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(nightMarketOpen ? 'PASAR MALAM' : 'BUKA 19-03', Math.round(signPt.x), Math.round(signPt.y) + 1);
    },
  });

  // 3E. LAMPU JALAN HANGAT & POHON KOTA
  const lamps: Array<[number, number]> = [
    [6.0, 12.2],
    [15.4, 12.2],
    [20.6, 12.2],
    [30.0, 12.2],
    [8.0, 18.2],
    [15.4, 18.2],
    [20.6, 18.2],
    [28.0, 18.2],
  ];
  for (const [lx, ly] of lamps) {
    drawList.push({
      depthKey: lx + ly,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, lx - 0.1, ly - 0.1, 0.2, 0.2, 0, 26, '#475569', '#334155', '#1e293b', 0.16);
        const lit = atmosphere.outdoorLampsOn;
        drawBox(ctx, lx - 0.24, ly - 0.24, 0.48, 0.48, 25, 5, lit ? '#fef08a' : '#e2e8f0', lit ? '#fde047' : '#cbd5e1', lit ? '#f59e0b' : '#94a3b8', 0);
      },
    });
  }

  const trees: Array<[number, number]> = [
    [5.6, 23.0],
    [30.2, 23.0],
    [2.2, 8.0],
    [2.2, 20.0],
    [33.8, 8.0],
    [33.8, 20.0],
    [11.0, 26.2],
    [25.0, 26.2],
  ];
  for (const [tx, ty] of trees) {
    drawList.push({
      depthKey: tx + ty,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, tx - 0.2, ty - 0.2, 0.4, 0.4, 0, 11, '#78350f', '#5c280a', '#451a03', 0.2);
        drawBox(ctx, tx - 0.72, ty - 0.72, 1.44, 1.44, 10, 11, '#4ade80', '#22c55e', '#15803d', 0);
        drawBox(ctx, tx - 0.48, ty - 0.48, 0.96, 0.96, 20, 7, '#86efac', '#4ade80', '#16a34a', 0);
      },
    });
  }

  // 3F. PEMAIN DI JALAN KOMPLEKS (DENGAN SKUTER PIXEL LV. 2+!)
  for (const p of players) {
    const seated = Boolean(p.seatId);
    const scoot = Boolean(p.onScooter && !seated);
    drawList.push({
      depthKey: p.renderGx + p.renderGy + (seated ? 0.3 : 0.1),
      tieBreak: 5,
      draw: () => {
        const foot = gridToIso(p.renderGx, p.renderGy, 0);
        const jumpScale = Math.max(0.55, 1 - p.z * 0.015);
        ctx.fillStyle = 'rgba(15, 12, 24, 0.36)';
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y + 1, (scoot ? 13.5 : 7.5) * jumpScale, (scoot ? 5.0 : 3.8) * jumpScale, 0, 0, Math.PI * 2);
        ctx.fill();

        const isSelf = p.id === selfId;
        if (p.isSpeaking) {
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y, 10, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isSelf) {
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y, 8, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        const bounce = p.isSpeaking ? Math.sin(nowMs * 0.018) * 1.6 : 0;
        p.speakBouncePx = bounce - p.z;
        const shakeX = p.pokeShakeUntil > nowMs ? Math.sin(nowMs * 0.08) * 2.5 : 0;
        const spritePos = gridToIso(p.renderGx, p.renderGy, p.z + (scoot ? 5 : 0));
        const frame = Math.floor(p.animTime * (p.state === 'walk' ? (scoot ? 10 : 7) : 2.5));
        const sprite = provider.getFrame(p.avatar, scoot ? 'scooter' : p.state, p.direction, frame);
        const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;

        if (scoot) {
          drawPixelScooter(
            ctx,
            foot.x + shakeX,
            foot.y - p.z,
            p.direction,
            slotMeta.color,
            p.state === 'walk',
            timeSec
          );
        }

        const drawX = Math.round(spritePos.x - SPRITE_WIDTH / 2 + shakeX);
        const drawY = Math.round(spritePos.y - SPRITE_HEIGHT + 4 + bounce);
        ctx.drawImage(sprite, drawX, drawY);

        if (scoot) {
          drawPixelScooterFront(
            ctx,
            foot.x + shakeX,
            foot.y - p.z,
            p.direction,
            slotMeta.color,
            p.state === 'walk',
            timeSec
          );
        }

        if (p.heldItem) {
          const itemCanvas = getItemSpriteCanvas(p.heldItem);
          const handOffX = p.direction === 'down_left' || p.direction === 'up_left' ? -12 : 4;
          ctx.drawImage(itemCanvas, Math.round(spritePos.x + handOffX), Math.round(spritePos.y - 17 + bounce), 11, 11);
        }
      },
    });
  }

  drawList.sort((a, b) => a.depthKey - b.depthKey || a.tieBreak - b.tieBreak);
  for (const item of drawList) item.draw();

  // Partikel dunia (Sparkle Trail Lv.8+, proyektil, bintang level up) + Kembang Api / Lentera
  if (raceOverlay) {
    drawActiveRaceCheckpointsAndArrow(ctx, 'street', raceOverlay, timeSec);
  }
  particles.renderParticles(ctx);
  if (skyEffects) skyEffects.renderInWorld(ctx, 'street', nowMs);

  // Efek Hujan
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 66; i++) {
      const rx = camX + ((i * 59 + nowMs * 0.14) % (viewW + 40)) - 20;
      const ry = camY + ((i * 41 + nowMs * 0.36) % (viewH + 30)) - 15;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
      ctx.stroke();
    }
  }

  ctx.restore();

  // =========================================================================
  // LAYER 4: 2-PASS NIGHT / DUSK LIGHTMAP (Lampu Jalan + Kafe + Neon 24H Mart + Claw!)
  // =========================================================================
  if (atmosphere.darknessColor) {
    const lights: LightSource[] = [
      // Terang hangat Kafe Cozy Corner + Panggung Band + Papan Balap
      { gx: 9.5, gy: 7.5, gz: 16, cutR: 112, cutAlpha: 0.9, glowR: 96, glowRgb: [255, 206, 128], glowAlpha: 0.17 },
      { gx: 9.2, gy: 21.4, gz: 12, cutR: 88, cutAlpha: 0.84, glowR: 78, glowRgb: [244, 114, 182], glowAlpha: 0.16 },
      { gx: 18.0, gy: 12.6, gz: 18, cutR: 72, cutAlpha: 0.8, glowR: 64, glowRgb: [250, 204, 21], glowAlpha: 0.14 },
      // Cahaya neon terang Minimarket 24 Jam
      { gx: 25.4, gy: 7.4, gz: 16, cutR: 124, cutAlpha: 0.95, glowR: 108, glowRgb: [224, 247, 250], glowAlpha: 0.18 },
      // Cahaya neon pink-cyan Mesin Capit
      { gx: 29.8, gy: 6.0, gz: 18, cutR: 72, cutAlpha: 0.85, glowR: 62, glowRgb: [244, 114, 182], glowAlpha: 0.2 },
      // Portal Gerbang Apartemen
      { gx: 18.0, gy: 5.0, gz: 18, cutR: 84, cutAlpha: 0.84, glowR: 72, glowRgb: [56, 189, 248], glowAlpha: 0.15 },
      // Air Mancur Taman Kota
      { gx: 18.0, gy: 21.1, gz: 10, cutR: 78, cutAlpha: 0.72, glowR: 68, glowRgb: [125, 211, 252], glowAlpha: 0.14 },
      // Cahaya merah-emas meriah Gerbang Pasar Malam saat buka
      ...(nightMarketOpen
        ? [{ gx: 30.8, gy: 15.2, gz: 24, cutR: 105, cutAlpha: 0.92, glowR: 92, glowRgb: [251, 113, 133] as [number, number, number], glowAlpha: 0.22 }]
        : []),
      ...(skyEffects ? skyEffects.getLightSources('street') : []),
    ];
    for (const [lx, ly] of lamps) {
      lights.push({
        gx: lx,
        gy: ly,
        gz: 26,
        cutR: 86,
        cutAlpha: 0.88,
        glowR: 76,
        glowRgb: [255, 204, 112],
        glowAlpha: 0.16,
      });
    }

    const lm = ensureStreetLightCanvas(viewW, viewH);
    const lctx = lm.getContext('2d')!;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, viewW, viewH);
    lctx.fillStyle = atmosphere.darknessColor;
    lctx.fillRect(0, 0, viewW, viewH);

    lctx.globalCompositeOperation = 'destination-out';
    for (const ls of lights) {
      const pt = gridToIso(ls.gx, ls.gy, ls.gz);
      const sx = pt.x - camX;
      const sy = pt.y - camY;
      if (sx < -ls.cutR || sx > viewW + ls.cutR || sy < -ls.cutR || sy > viewH + ls.cutR) continue;
      const g = lctx.createRadialGradient(sx, sy, 4, sx, sy, ls.cutR);
      g.addColorStop(0, `rgba(0,0,0,${ls.cutAlpha})`);
      g.addColorStop(0.55, `rgba(0,0,0,${(ls.cutAlpha * 0.48).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, ls.cutR, 0, Math.PI * 2);
      lctx.fill();
    }
    ctx.drawImage(lm, 0, 0);

    // Pass 2: Warm Additive Glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const ls of lights) {
      const pt = gridToIso(ls.gx, ls.gy, ls.gz);
      const sx = pt.x - camX;
      const sy = pt.y - camY;
      if (sx < -ls.glowR || sx > viewW + ls.glowR || sy < -ls.glowR || sy > viewH + ls.glowR) continue;
      const [cr, cg, cb] = ls.glowRgb;
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, ls.glowR);
      g.addColorStop(0, `rgba(${cr},${cg},${cb},${(ls.glowAlpha * atmosphere.additiveBoost).toFixed(3)})`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, ls.glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (atmosphere.morningTint) {
    ctx.fillStyle = atmosphere.morningTint;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
