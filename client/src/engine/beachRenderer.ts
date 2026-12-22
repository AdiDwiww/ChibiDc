import {
  BEACH_PROPS,
  BEACH_SEATS,
  isInBeachShallowWater,
  isOnBeachPier,
} from '../config/beachLayout';
import { SLOTS, SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import type { BeachBoatState, GridBox, WeatherMode } from '../types';
import { getChibiSpriteProvider } from './chibiSprite';
import type { DayNightAtmosphere } from './dayNight';
import { drawIsoBox, gridToIso, ISO_OUTLINE, isoToGrid } from './isoPrimitives';
import { getItemSpriteCanvas } from './itemSprite';
import { renderTwoPassLightmap, type LightSource } from './lightmap';
import type { ParticleSystem } from './particles';
import type { ClickMarker, RenderablePlayer } from './roomRenderer';
import type { SkyEffectSystem } from './skyEffects';
import {
  drawActiveRaceCheckpointsAndArrow,
  drawRaceLeaderboardProp,
  drawRaceStartLineFloor,
  type ActiveRaceOverlay,
} from './minigameRenderer';
import { drawPixelScooter, drawPixelScooterFront, drawSwimFloatie } from './streetRenderer';

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  dw: number,
  dd: number,
  gz: number,
  fill: string,
  stroke: string | null = null
): void {
  const p0 = gridToIso(gx, gy, gz);
  const p1 = gridToIso(gx + dw, gy, gz);
  const p2 = gridToIso(gx + dw, gy + dd, gz);
  const p3 = gridToIso(gx, gy + dd, gz);
  ctx.beginPath();
  ctx.moveTo(Math.round(p0.x), Math.round(p0.y));
  ctx.lineTo(Math.round(p1.x), Math.round(p1.y));
  ctx.lineTo(Math.round(p2.x), Math.round(p2.y));
  ctx.lineTo(Math.round(p3.x), Math.round(p3.y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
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
  drawIsoBox(ctx, { gx, gy, gz, dw, dd, dh, topColor, leftColor, rightColor, shadowAlpha });
}

function drawPalmTree(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  timeSec: number,
  seed: number
): void {
  // Batang pohon kelapa melengkung halus 3 segmen
  const sway = Math.sin(timeSec * 1.4 + seed) * 0.1;
  drawBox(ctx, gx - 0.22, gy - 0.22, 0.44, 0.44, 0, 9, '#92400e', '#78350f', '#5c280a', 0.22);
  drawBox(ctx, gx - 0.16 + sway * 0.4, gy - 0.18, 0.36, 0.36, 9, 10, '#a16207', '#854d0e', '#713f12', 0);
  drawBox(ctx, gx - 0.1 + sway, gy - 0.14, 0.32, 0.32, 19, 10, '#a16207', '#854d0e', '#713f12', 0);

  // Pelepah kelapa hijau tropis menjuntai 4 arah
  const top = gridToIso(gx + sway, gy, 29);
  const tx = Math.round(top.x);
  const ty = Math.round(top.y);
  const fronds: Array<[number, number, number, number]> = [
    [-16, -2, 16, 4],
    [1, -3, 16, 4],
    [-12, -8, 12, 4],
    [1, -8, 12, 4],
    [-7, 2, 14, 4],
  ];
  for (const [ox, oy, w, h] of fronds) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(tx + ox, ty + oy, w, h);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(tx + ox + 1, ty + oy, Math.max(2, w - 3), Math.max(2, h - 2));
    ctx.strokeStyle = ISO_OUTLINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(tx + ox - 0.5, ty + oy - 0.5, w + 1, h + 1);
  }
  // 2 Buah kelapa coklat
  ctx.fillStyle = '#78350f';
  ctx.fillRect(tx - 3, ty + 1, 3, 3);
  ctx.fillRect(tx + 1, ty + 2, 3, 3);
}

/**
 * Render zona Pantai & Dermaga Malam (`beach`, 34×28 full-bleed tanpa void hitam):
 * Pasir hangat, pohon kelapa, ombak putih animasi, dermaga mancing laut, rakit kayu 4 penumpang,
 * ayunan pantai, api unggun pasir, & 2-Pass Night Lightmap.
 */
export function renderBeachWorldFrame(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  players: RenderablePlayer[],
  selfId: string | null,
  boat: BeachBoatState,
  fishingBiteIds: Set<string>,
  atmosphere: DayNightAtmosphere,
  weather: WeatherMode,
  particles: ParticleSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  nowMs: number,
  skyEffects?: SkyEffectSystem,
  raceOverlay?: ActiveRaceOverlay | null
): void {
  const timeSec = nowMs / 1000;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // =========================================================================
  // LAYER 1: FULL-BLEED TROPICAL BEACH & OCEAN TILES
  // =========================================================================
  const c0 = isoToGrid(camX, camY);
  const c1 = isoToGrid(camX + viewW, camY);
  const c2 = isoToGrid(camX, camY + viewH);
  const c3 = isoToGrid(camX + viewW, camY + viewH);

  const minGx = Math.floor(Math.min(c0.gx, c1.gx, c2.gx, c3.gx)) - 2;
  const maxGx = Math.ceil(Math.max(c0.gx, c1.gx, c2.gx, c3.gx)) + 3;
  const minGy = Math.floor(Math.min(c0.gy, c1.gy, c2.gy, c3.gy)) - 2;
  const maxGy = Math.ceil(Math.max(c0.gy, c1.gy, c2.gy, c3.gy)) + 3;

  const isDay = !atmosphere.outdoorLampsOn;

  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gy = minGy; gy <= maxGy; gy++) {
      const pt = gridToIso(gx, gy, 0);
      if (pt.x < camX - 50 || pt.x > camX + viewW + 50 || pt.y < camY - 35 || pt.y > camY + viewH + 45) {
        continue;
      }

      const checker = (gx + gy) % 2 === 0;
      let fill = '#f2d399'; // Pasir hangat
      let edge: string | null = '#d9b677';
      let gz = 0;

      if (gy < 5) {
        // Hutan kelapa & rumput pesisir utara
        fill = checker ? '#3c7a49' : '#356d40';
        edge = '#285732';
      } else if (gy >= 5 && gy < 7 && gx >= 15 && gx < 21) {
        // Dek papan masuk dari Halte Bus Pantai
        fill = checker ? '#a47148' : '#96653e';
        edge = '#6f482a';
      } else if (gy >= 15 && gy < 18) {
        // Laut dangkal biru-toska (bisa dimasuki untuk berenang!)
        const waveShift = Math.sin(timeSec * 2.4 + gx * 0.5 + gy) > 0.2;
        fill = isDay
          ? waveShift
            ? '#38bdf8'
            : '#22d3ee'
          : waveShift
            ? '#0284c7'
            : '#0891b2';
        edge = 'rgba(186, 230, 253, 0.28)';
        gz = -3;
      } else if (gy >= 18) {
        // Laut dalam biru safir berkilau
        const ripple = Math.sin(timeSec * 1.9 + gx * 0.65 - gy * 0.45) > 0.35;
        fill = isDay
          ? ripple
            ? '#0284c7'
            : '#0369a1'
          : ripple
            ? '#0c4a6e'
            : '#082f49';
        edge = 'rgba(56, 189, 248, 0.16)';
        gz = -4;
      } else {
        // Pasir pantai hangat dengan variasi tekstur halus
        fill = checker ? '#f3d49b' : '#ecc989';
        edge = '#d9b574';
      }

      drawDiamond(ctx, gx, gy, 1, 1, gz, fill, edge);

      // Ombak busa putih animasi menyapu bibir pantai (gy === 15)
      if (gy === 15 && !(gx >= 15 && gx < 19)) {
        const foamOffset = (Math.sin(timeSec * 2.2 + gx * 0.6) + 1) * 0.18;
        drawDiamond(
          ctx,
          gx + 0.05,
          15.02 + foamOffset,
          0.9,
          0.22,
          -2.4,
          'rgba(240, 249, 255, 0.78)'
        );
      }
      // Kilau bulan / matahari halus di laut dalam
      if (gy >= 19 && ((gx * 7 + gy * 13) % 11 === 0)) {
        const shimmer = (Math.sin(timeSec * 2.6 + gx + gy) + 1) * 0.5;
        if (shimmer > 0.55) {
          const sp = gridToIso(gx + 0.5, gy + 0.5, -3.5);
          ctx.fillStyle = isDay ? 'rgba(254, 249, 195, 0.55)' : 'rgba(186, 230, 253, 0.42)';
          ctx.fillRect(Math.round(sp.x) - 2, Math.round(sp.y), 4, 1);
        }
      }
    }
  }

  // Kerang hias & rumput pantai di atas pasir
  for (const [sx, sy, col] of [
    [7.4, 9.2, '#fda4af'],
    [13.6, 12.8, '#fef3c7'],
    [21.4, 12.2, '#e9d5ff'],
    [27.2, 14.0, '#fda4af'],
    [8.2, 13.8, '#4ade80'],
    [22.5, 8.2, '#4ade80'],
  ] as const) {
    const sp = gridToIso(sx, sy, 0.5);
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 1, 3, 2);
  }

  // Portal Pad Halte Bus Pantai -> Jalan Kompleks
  const bPad = BEACH_PROPS.streetBusStop.portalPad;
  const pulse = 0.24 + (Math.sin(timeSec * 3.4) + 1) * 0.1;
  drawDiamond(
    ctx,
    bPad.minX,
    bPad.minY,
    bPad.maxX - bPad.minX,
    bPad.maxY - bPad.minY,
    0.3,
    `rgba(251, 146, 60, ${pulse.toFixed(2)})`,
    '#fb923c'
  );

  // =========================================================================
  // DERMAGA KAYU MANCING LAUT (x: 15.5..18.5, y: 14.0..21.8)
  // =========================================================================
  const pier = BEACH_PROPS.pier.bounds;
  // Tiang pancang dermaga di dalam laut
  for (const px of [15.65, 18.25]) {
    for (const py of [15.5, 17.5, 19.5, 21.4]) {
      drawBox(ctx, px, py, 0.22, 0.22, -5, 7, '#78350f', '#5c280a', '#451a03', 0);
    }
  }
  // Papan dek kayu dermaga
  drawBox(
    ctx,
    pier.minX,
    pier.minY,
    pier.maxX - pier.minX,
    pier.maxY - pier.minY,
    -1,
    3,
    '#b88252',
    '#8f5e36',
    '#6e4425',
    0.22
  );
  // Garis papan kayu melintang
  for (let py = 14.5; py <= 21.5; py += 0.65) {
    const a = gridToIso(pier.minX + 0.08, py, 2.1);
    const b = gridToIso(pier.maxX - 0.08, py, 2.1);
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(a.x), Math.round(a.y));
    ctx.lineTo(Math.round(b.x), Math.round(b.y));
    ctx.stroke();
  }

  // Pelampung batas jalur laut Rakit 4 Penumpang (merah-putih mengapung)
  const buoys: Array<[number, number]> = [
    [6.4, 19.0],
    [6.4, 24.1],
    [14.2, 24.1],
    [20.2, 24.1],
    [27.7, 19.0],
    [27.7, 24.1],
  ];
  for (const [bx, by] of buoys) {
    const bob = Math.sin(timeSec * 2.5 + bx) * 0.9;
    drawBox(ctx, bx - 0.22, by - 0.22, 0.44, 0.44, -3.5 + bob, 4, '#f8fafc', '#ef4444', '#b91c1c', 0);
  }

  // Highlight objek interaktif
  if (highlightBox) {
    const b = highlightBox.box;
    drawDiamond(
      ctx,
      b.minX,
      b.minY,
      b.maxX - b.minX,
      b.maxY - b.minY,
      0.6,
      'rgba(254, 240, 138, 0.2)',
      highlightBox.color
    );
  }

  // Click marker
  if (clickMarker) {
    const age = (nowMs - clickMarker.createdAt) / 550;
    if (age < 1) {
      const mPt = gridToIso(clickMarker.gx, clickMarker.gy, 0.8);
      ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - age).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(mPt.x, mPt.y, 4 + age * 8, 2 + age * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // =========================================================================
  // LAYER 2: GARIS BALAP PANTAI, KURSI LOG API UNGGUN & DUDUKAN AYUNAN + RAKIT KAYU
  // =========================================================================
  drawRaceStartLineFloor(ctx, 'beach');
  for (const s of BEACH_SEATS) {
    const f = s.footprint;
    if (s.id.startsWith('beach_fire')) {
      if (s.id.endsWith('_n') || s.id.endsWith('_s')) {
        drawBox(ctx, f.minX + 0.1, f.minY + 0.12, f.maxX - f.minX - 0.2, 0.56, 0, 4, '#9a6539', '#7c4c26', '#5c361a', 0.18);
      } else {
        drawDiamond(ctx, f.minX, f.minY, f.maxX - f.minX, f.maxY - f.minY, 0.35, '#fb7185', '#e11d48');
      }
    } else if (s.id.startsWith('beach_swing')) {
      const swingOff = Math.sin(timeSec * 2.0 + (s.id.endsWith('1') ? 0 : 1.1)) * 0.12;
      drawBox(ctx, f.minX + 0.2, f.minY + 0.2 + swingOff, 0.85, 0.5, 4, 2, '#d99b66', '#b07542', '#7c4f2b', 0.14);
    }
  }

  // Rakit Kayu 4 Penumpang (mengapung & bergoyang lembut di laut!)
  const boatBobZ = Math.sin(timeSec * 2.3) * 1.1 - 3.2;
  const boatGx = boat.gx;
  const boatGy = boat.gy;
  // Riak air putih di sekeliling rakit
  const boatCenter = gridToIso(boatGx, boatGy, -3.5);
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(
    boatCenter.x,
    boatCenter.y + 2,
    24 + Math.sin(timeSec * 3) * 2,
    12 + Math.sin(timeSec * 3) * 1,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  ctx.restore();
  // Geladak balok rakit kayu + 4 bantalan duduk + tiang lentera mini di depan rakit
  drawBox(ctx, boatGx - 1.35, boatGy - 0.95, 2.7, 1.9, boatBobZ, 3, '#c08452', '#966037', '#704425', 0);
  for (const off of BEACH_PROPS.boatSeatOffsets) {
    drawDiamond(ctx, boatGx + off.dx - 0.32, boatGy + off.dy - 0.28, 0.64, 0.56, boatBobZ + 3.2, '#fde68a', '#b45309');
  }

  // =========================================================================
  // LAYER 3: Y-SORTED STANDING OBJECTS & PLAYERS
  // =========================================================================
  interface DrawItem {
    depthKey: number;
    tieBreak: number;
    draw: () => void;
  }
  const drawList: DrawItem[] = [];

  // Halte Bus Pantai -> Jalan Kompleks
  drawList.push({
    depthKey: 17.0 + 5.4,
    tieBreak: 2,
    draw: () => {
      const f = BEACH_PROPS.streetBusStop.footprint;
      drawBox(ctx, f.minX + 0.12, f.minY + 0.12, 0.22, 0.22, 0, 22, '#64748b', '#475569', '#334155', 0.16);
      drawBox(ctx, f.maxX - 0.34, f.minY + 0.12, 0.22, 0.22, 0, 22, '#64748b', '#475569', '#334155', 0.16);
      drawBox(ctx, f.minX, f.minY, 2.4, 0.95, 22, 4, '#fb923c', '#ea580c', '#c2410c', 0.12);
      const signPt = gridToIso(17.0, f.minY + 0.45, 29);
      ctx.fillStyle = '#431407';
      ctx.fillRect(Math.round(signPt.x) - 24, Math.round(signPt.y) - 6, 48, 9);
      ctx.fillStyle = '#fed7aa';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BUS KOTA / KAFE', Math.round(signPt.x), Math.round(signPt.y) + 1);
    },
  });

  // Kotak Jual Pantai
  drawList.push({
    depthKey: 20.15 + 7.0,
    tieBreak: 3,
    draw: () => {
      const f = BEACH_PROPS.shippingBin.footprint;
      drawBox(ctx, f.minX, f.minY, 1.05, 0.85, 0, 10, '#c08452', '#9a6035', '#744422');
      drawBox(ctx, f.minX - 0.04, f.minY - 0.04, 1.13, 0.93, 10, 2.5, '#d9a06c', '#b47846', '#8a552d', 0);
      const cp = gridToIso(f.minX + 0.52, f.minY + 0.45, 13);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(cp.x) - 2, Math.round(cp.y) - 2, 4, 4);
    },
  });

  // Papan Leaderboard & Garis Start Balap Skuter Pesisir Pantai
  drawList.push({
    depthKey: 14.4 + 7.2,
    tieBreak: 3,
    draw: () => {
      drawRaceLeaderboardProp(ctx, BEACH_PROPS.raceStartBoard.footprint, timeSec, 'BALAP PANTAI');
    },
  });

  // Gerbang Batu Gua Kristal Rahasia di ujung timur-laut laut (dekati pakai Rakit!)
  drawList.push({
    depthKey: 28.2 + 19.8,
    tieBreak: 3,
    draw: () => {
      // Pilar batu karang gelap & lengkungan gua laut dengan kilau kristal cyan!
      drawBox(ctx, 27.5, 18.8, 1.3, 0.9, -4, 21, '#475569', '#334155', '#1e293b', 0.16);
      drawBox(ctx, 27.5, 20.5, 1.3, 0.9, -4, 21, '#475569', '#334155', '#1e293b', 0.16);
      drawBox(ctx, 27.3, 18.7, 1.7, 2.8, 16, 6, '#64748b', '#475569', '#334155', 0.1);
      // Celah gua gelap + kristal cyan berkilau misterius
      const cavePt = gridToIso(27.7, 19.85, 6);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(Math.round(cavePt.x) - 6, Math.round(cavePt.y) - 9, 12, 13);
      const shimmer = 0.55 + (Math.sin(timeSec * 3.8) + 1) * 0.22;
      ctx.fillStyle = `rgba(34, 211, 238, ${shimmer.toFixed(2)})`;
      ctx.fillRect(Math.round(cavePt.x) - 4, Math.round(cavePt.y) - 5, 3, 6);
      ctx.fillRect(Math.round(cavePt.x) + 2, Math.round(cavePt.y) - 3, 2, 5);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(Math.round(cavePt.x) - 3, Math.round(cavePt.y) - 4, 1, 2);
    },
  });

  // Api Unggun Pasir
  drawList.push({
    depthKey: 10.0 + 11.4,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 9.45, 10.5, 1.1, 0.85, 0, 3, '#78716c', '#57534e', '#44403c', 0.2);
      drawBox(ctx, 9.65, 10.7, 0.7, 0.45, 2, 2, '#92400e', '#78350f', '#451a03', 0);
      if (atmosphere.campfireOn || true) {
        // Api unggun pantai menyala hangat sore-malam (bara redup siang)
        const fPt = gridToIso(10.0, 10.9, 5);
        const flick = Math.sin(timeSec * 12) * 1.5;
        if (atmosphere.campfireOn) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(Math.round(fPt.x) - 4, Math.round(fPt.y) - 7 - flick, 8, 8 + flick);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(Math.round(fPt.x) - 2, Math.round(fPt.y) - 5 - flick * 0.6, 4, 5);
        } else {
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(Math.round(fPt.x) - 2, Math.round(fPt.y) - 2, 4, 2);
        }
      }
    },
  });

  // Rangka Ayunan Pantai (tiang kiri & kanan + palang atas)
  drawList.push({
    depthKey: 24.8 + 10.1,
    tieBreak: 2,
    draw: () => {
      drawBox(ctx, 22.85, 9.95, 0.3, 0.3, 0, 24, '#a47148', '#835432', '#5e391f', 0.18);
      drawBox(ctx, 26.3, 9.95, 0.3, 0.3, 0, 24, '#a47148', '#835432', '#5e391f', 0.18);
      drawBox(ctx, 22.8, 9.95, 3.85, 0.3, 23, 3, '#c48f5a', '#9c6a3c', '#734b28', 0);
    },
  });

  // 2 Lentera Dermaga Kayu di ujung dermaga
  for (const [lx, ly] of [
    [15.65, 21.45],
    [18.2, 21.45],
  ] as const) {
    drawList.push({
      depthKey: lx + ly,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, lx - 0.1, ly - 0.1, 0.22, 0.22, 2, 16, '#78350f', '#5c280a', '#451a03', 0);
        const lit = atmosphere.outdoorLampsOn;
        drawBox(ctx, lx - 0.2, ly - 0.2, 0.4, 0.4, 18, 5, lit ? '#fef08a' : '#e2e8f0', lit ? '#facc15' : '#cbd5e1', lit ? '#d97706' : '#94a3b8', 0);
      },
    });
  }

  // Pohon Kelapa Tropis di sekeliling pantai
  const palms: Array<[number, number, number]> = [
    [6.5, 7.5, 0.4],
    [12.9, 6.9, 1.3],
    [24.7, 6.8, 2.2],
    [27.9, 12.1, 3.1],
    [6.1, 12.9, 4.0],
    [3.5, 5.5, 0.9],
    [30.5, 6.2, 1.8],
    [9.0, 3.6, 2.6],
    [22.0, 3.6, 3.5],
  ];
  for (const [px, py, seed] of palms) {
    drawList.push({
      depthKey: px + py,
      tieBreak: 3,
      draw: () => drawPalmTree(ctx, px, py, timeSec, seed),
    });
  }

  // Karakter Pemain di Pantai (termasuk Berenang + Pelampung Lv.3+, Rakit 4 Penumpang, Skuter, & Mancing Laut!)
  const provider = getChibiSpriteProvider();
  for (const p of players) {
    const onBoat = Boolean(p.seatId && p.seatId.startsWith('beach_boat_'));
    const seated = Boolean(p.seatId);
    const swimming = !seated && (p.state === 'swim' || isInBeachShallowWater(p.renderGx, p.renderGy));
    const onPier = !seated && isOnBeachPier(p.renderGx, p.renderGy);
    const scoot = Boolean(p.onScooter && !seated && !swimming && !onPier);

    drawList.push({
      depthKey: p.renderGx + p.renderGy + (seated ? 0.16 : 0),
      tieBreak: 4,
      draw: () => {
        const baseZ = onBoat ? boatBobZ + 3.2 : onPier ? 2.2 : swimming ? -4 : 0;
        const foot = gridToIso(p.renderGx, p.renderGy, baseZ);
        const spritePos = gridToIso(p.renderGx, p.renderGy, baseZ + p.z);
        const bounce = p.isSpeaking ? Math.round(Math.sin(timeSec * 14) * 1.6) : 0;
        p.speakBouncePx = bounce;
        const shakeX = p.pokeShakeUntil > nowMs ? Math.round(Math.sin(timeSec * 55) * 2) : 0;

        if (!swimming) {
          const sh = Math.max(0.55, 1 - p.z / 30);
          ctx.fillStyle = `rgba(18, 10, 24, ${(0.36 * sh).toFixed(2)})`;
          ctx.fillRect(Math.round(foot.x - 6 * sh), Math.round(foot.y - 2 * sh), Math.round(12 * sh), Math.round(4 * sh));
        }

        if (p.id === selfId && !swimming) {
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y, 8, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const frame = Math.floor(p.animTime * (p.state === 'walk' ? (scoot ? 10 : 7) : 2.5));
        const renderState = swimming ? 'swim' : scoot ? 'scooter' : p.state;
        const sprite = provider.getFrame(p.avatar, renderState, p.direction, frame);
        const sm = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;

        if (scoot) {
          drawPixelScooter(ctx, foot.x + shakeX, foot.y - p.z, p.direction, sm.color, p.state === 'walk', timeSec);
        }

        const drawX = Math.round(spritePos.x - SPRITE_WIDTH / 2 + shakeX);
        const drawY = Math.round(spritePos.y - SPRITE_HEIGHT + (swimming ? 6 : scoot ? 2 : 3) + bounce);
        ctx.drawImage(sprite, drawX, drawY);

        if (scoot) {
          drawPixelScooterFront(ctx, foot.x + shakeX, foot.y - p.z, p.direction, sm.color, p.state === 'walk', timeSec);
        }

        // Pelampung Bebek / Donat otomatis saat Lv. 3+ berenang di laut dangkal!
        if (swimming) {
          if ((p.level ?? 1) >= 3) {
            const isDuck =
              p.avatar.slot === 'ilkom_1' ||
              p.avatar.slot === 'ilkom_2' ||
              p.avatar.slot === 'kedokteran' ||
              p.avatar.slot === 'geografi';
            drawSwimFloatie(ctx, spritePos.x, spritePos.y + 1, isDuck ? 'duck' : 'donut');
          }
          ctx.save();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(spritePos.x, spritePos.y + 2, 10 + Math.sin(timeSec * 4) * 1.5, 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Joran & pelampung pancing laut saat memancing di Dermaga!
        if (p.state === 'fishing' && p.fishingBobber) {
          const handX = Math.round(spritePos.x + (p.direction === 'down_right' ? 6 : -6));
          const handY = Math.round(spritePos.y - 12);
          const tipX = handX + (p.direction === 'down_right' ? 12 : -12);
          const tipY = handY - 12;
          const bobPt = gridToIso(p.fishingBobber.gx, p.fishingBobber.gy, -3.5);
          const biting = fishingBiteIds.has(p.id);
          const bobY = Math.round(bobPt.y + (biting ? 3 : Math.sin(timeSec * 4.5) * 1.2));

          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(Math.round(bobPt.x), bobY);
          ctx.stroke();

          ctx.fillStyle = biting ? '#facc15' : '#ef4444';
          ctx.fillRect(Math.round(bobPt.x) - 2, bobY - 2, 4, 4);
          if (biting) {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('!', Math.round(spritePos.x), Math.round(spritePos.y - 34));
          }
        }

        if (p.heldItem && !swimming && p.state !== 'fishing') {
          const itemCanvas = getItemSpriteCanvas(p.heldItem);
          const handOffX = p.direction === 'down_left' || p.direction === 'up_left' ? -12 : 4;
          ctx.drawImage(itemCanvas, Math.round(spritePos.x + handOffX), Math.round(spritePos.y - 17 + bounce), 11, 11);
        }
      },
    });
  }

  drawList.sort((a, b) => a.depthKey - b.depthKey || a.tieBreak - b.tieBreak);
  for (const item of drawList) item.draw();

  if (raceOverlay) {
    drawActiveRaceCheckpointsAndArrow(ctx, 'beach', raceOverlay, timeSec);
  }
  particles.renderParticles(ctx);
  if (skyEffects) skyEffects.renderInWorld(ctx, 'beach', nowMs);

  // Hujan tropis jika cuaca hujan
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
  // LAYER 4: 2-PASS NIGHT LIGHTMAP (Api Unggun Pasir, Lentera Dermaga, Halte & Lentera Rakit)
  // =========================================================================
  if (atmosphere.darknessColor) {
    const flick = Math.sin(timeSec * 9.5) * 5;
    const lights: LightSource[] = [
      // Api unggun pasir hangat berkedip
      {
        gx: 10.0,
        gy: 10.9,
        gz: 8,
        cutR: 118 + flick,
        cutAlpha: 0.94,
        glowR: 106 + flick,
        glowRgb: [255, 152, 66],
        glowAlpha: 0.24,
      },
      // 2 Lentera Ujung Dermaga Malam
      { gx: 15.65, gy: 21.45, gz: 20, cutR: 92, cutAlpha: 0.88, glowR: 80, glowRgb: [254, 224, 128], glowAlpha: 0.2 },
      { gx: 18.2, gy: 21.45, gz: 20, cutR: 92, cutAlpha: 0.88, glowR: 80, glowRgb: [254, 224, 128], glowAlpha: 0.2 },
      // Halte Bus Pantai
      { gx: 17.0, gy: 5.3, gz: 20, cutR: 88, cutAlpha: 0.85, glowR: 74, glowRgb: [253, 186, 116], glowAlpha: 0.16 },
      // Cahaya lentera lembut di Rakit 4 Penumpang
      { gx: boatGx, gy: boatGy, gz: 6, cutR: 72, cutAlpha: 0.78, glowR: 62, glowRgb: [254, 240, 138], glowAlpha: 0.16 },
      // Cahaya halus area Ayunan Pantai
      { gx: 24.8, gy: 10.3, gz: 16, cutR: 74, cutAlpha: 0.7, glowR: 60, glowRgb: [255, 214, 150], glowAlpha: 0.12 },
      // Pendaran kristal cyan misterius dari Gerbang Batu Gua Rahasia di ujung timur laut!
      { gx: 27.7, gy: 19.8, gz: 8, cutR: 68, cutAlpha: 0.78, glowR: 58, glowRgb: [34, 211, 238], glowAlpha: 0.22 },
      ...(skyEffects ? skyEffects.getLightSources('beach') : []),
    ];
    renderTwoPassLightmap(ctx, camX, camY, viewW, viewH, atmosphere.darknessColor, lights);
  }
}
