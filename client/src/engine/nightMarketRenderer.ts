import {
  getCarouselSeatWorldPos,
  NIGHT_MARKET_GRID_H,
  NIGHT_MARKET_GRID_W,
  NIGHT_MARKET_PROPS,
  NIGHT_MARKET_SEATS,
} from '../config/nightMarketLayout';
import { SLOTS, SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import type { GridBox, WeatherMode } from '../types';
import { getChibiSpriteProvider } from './chibiSprite';
import type { DayNightAtmosphere } from './dayNight';
import { drawIsoBox, drawPixelLine, gridToIso, ISO_OUTLINE, isoToGrid } from './isoPrimitives';
import { getItemSpriteCanvas } from './itemSprite';
import { renderTwoPassLightmap, type LightSource } from './lightmap';
import type { ParticleSystem } from './particles';
import type { ClickMarker, RenderablePlayer } from './roomRenderer';
import type { SkyEffectSystem } from './skyEffects';
import { drawPixelScooter, drawPixelScooterFront } from './streetRenderer';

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

function drawMarketStall(
  ctx: CanvasRenderingContext2D,
  box: GridBox,
  stripeA: string,
  stripeB: string,
  signText: string,
  signBg: string,
  signColor: string,
  drawGoods: () => void
): void {
  const w = box.maxX - box.minX;
  const d = box.maxY - box.minY;
  // Meja konter kayu hangat
  drawBox(ctx, box.minX, box.minY + 0.35, w, d - 0.35, 0, 11, '#b45309', '#92400e', '#78350f', 0.24);
  // 4 Tiang tenda
  drawBox(ctx, box.minX + 0.08, box.minY + 0.08, 0.22, 0.22, 0, 26, '#78350f', '#5c280a', '#451a03', 0);
  drawBox(ctx, box.maxX - 0.3, box.minY + 0.08, 0.22, 0.22, 0, 26, '#78350f', '#5c280a', '#451a03', 0);
  drawBox(ctx, box.minX + 0.08, box.maxY - 0.3, 0.22, 0.22, 0, 26, '#78350f', '#5c280a', '#451a03', 0);
  drawBox(ctx, box.maxX - 0.3, box.maxY - 0.3, 0.22, 0.22, 0, 26, '#78350f', '#5c280a', '#451a03', 0);
  // Barang dagangan di atas meja
  drawGoods();
  // Atap tenda belang meriah (4 segmen warna bergantian)
  const segW = w / 4;
  for (let i = 0; i < 4; i++) {
    const col = i % 2 === 0 ? stripeA : stripeB;
    drawBox(ctx, box.minX + i * segW, box.minY, segW, d, 25, 4.5, col, col, '#7f1d1d', 0.08);
  }
  // Papan nama tenda
  const sp = gridToIso((box.minX + box.maxX) / 2, box.maxY - 0.1, 33);
  const bw = Math.max(46, signText.length * 4.4 + 8);
  ctx.fillStyle = signBg;
  ctx.fillRect(Math.round(sp.x - bw / 2), Math.round(sp.y - 6), Math.round(bw), 10);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(sp.x - bw / 2) + 0.5, Math.round(sp.y - 6) + 0.5, Math.round(bw) - 1, 9);
  ctx.fillStyle = signColor;
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(signText, Math.round(sp.x), Math.round(sp.y) + 1);
}

/**
 * Render zona Pasar Malam Lampion (`night_market`, 32×24 full-bleed meriah!):
 * Jalanan batu hangat + karpet festival, deretan lampion merah-kuning, Gerobak Jajanan,
 * Stand Lempar Gelang, Penjual Kembang Api & Lentera, Komidi Putar Mini 6 kursi berputar,
 * SkyEffects (Kembang Api & Lentera Terbang), & 2-Pass Festive Night Lightmap!
 */
export function renderNightMarketWorldFrame(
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
  skyEffects: SkyEffectSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  nowMs: number
): void {
  const timeSec = nowMs / 1000;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1f1629';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // =========================================================================
  // LAYER 1: LANTAI ALUN-ALUN PASAR MALAM & KARPET MERAH-EMAS (Viewport Culled)
  // =========================================================================
  const c0 = isoToGrid(camX - 48, camY - 48);
  const c1 = isoToGrid(camX + viewW + 48, camY - 48);
  const c2 = isoToGrid(camX + viewW + 48, camY + viewH + 48);
  const c3 = isoToGrid(camX - 48, camY + viewH + 48);
  const minGx = Math.max(-2, Math.floor(Math.min(c0.gx, c1.gx, c2.gx, c3.gx)) - 1);
  const maxGx = Math.min(NIGHT_MARKET_GRID_W + 2, Math.ceil(Math.max(c0.gx, c1.gx, c2.gx, c3.gx)) + 1);
  const minGy = Math.max(-2, Math.floor(Math.min(c0.gy, c1.gy, c2.gy, c3.gy)) - 1);
  const maxGy = Math.min(NIGHT_MARKET_GRID_H + 2, Math.ceil(Math.max(c0.gy, c1.gy, c2.gy, c3.gy)) + 1);

  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gy = minGy; gy <= maxGy; gy++) {
      const checker = (gx + gy) & 1;
      const inPlaza = gx >= 5 && gx <= 27 && gy >= 5 && gy <= 19;
      if (!inPlaza) {
        // Perimeter rumput malam & pepohonan gelap anti-void hitam
        drawDiamond(ctx, gx, gy, 1, 1, 0, checker ? '#192a22' : '#14231c', null);
      } else {
        const isMainWalk = (gy >= 11 && gy <= 13) || (gx >= 15 && gx <= 17);
        const fill = isMainWalk
          ? checker
            ? '#7c2d2d'
            : '#6d2525'
          : checker
            ? '#473c56'
            : '#3f354d';
        drawDiamond(ctx, gx, gy, 1, 1, 0, fill, 'rgba(20, 14, 28, 0.2)');
      }
    }
  }

  // Dekorasi piringan lantai Komidi Putar Mini di tengah alun-alun (16.0, 12.2)
  const car = NIGHT_MARKET_PROPS.carousel;
  const carCenter = gridToIso(car.cx, car.cy, 0.5);
  ctx.save();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(carCenter.x, carCenter.y, 44, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(carCenter.x, carCenter.y, 35, 17.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Portal pad Gerbang Keluar Barat -> Jalan Kompleks
  const ePad = NIGHT_MARKET_PROPS.exitGate.portalPad;
  const pulse = 0.25 + (Math.sin(timeSec * 3.5) + 1) * 0.1;
  drawDiamond(
    ctx,
    ePad.minX,
    ePad.minY,
    ePad.maxX - ePad.minX,
    ePad.maxY - ePad.minY,
    0.35,
    `rgba(251, 146, 60, ${pulse.toFixed(2)})`,
    '#fde047'
  );

  if (highlightBox) {
    const b = highlightBox.box;
    drawDiamond(
      ctx,
      b.minX,
      b.minY,
      b.maxX - b.minX,
      b.maxY - b.minY,
      0.6,
      'rgba(254, 240, 138, 0.24)',
      highlightBox.color
    );
  }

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
  // LAYER 2: BANGKU JAJANAN & 6 KUDA-KUDAAN KOMIDI PUTAR MINI (DI BAWAH PEMAIN!)
  // =========================================================================
  for (const s of NIGHT_MARKET_SEATS) {
    if (s.id.startsWith('carousel_')) continue;
    const f = s.footprint;
    drawBox(ctx, f.minX + 0.08, f.minY + 0.12, f.maxX - f.minX - 0.16, f.maxY - f.minY - 0.2, 0, 5, '#b45309', '#92400e', '#78350f', 0.18);
  }

  // 6 Kuda/Kursi Komidi Putar berputar melingkar naik-turun!
  const horseColors = ['#f472b6', '#38bdf8', '#facc15', '#4ade80', '#c084fc', '#fb923c'];
  for (let i = 0; i < car.seatCount; i++) {
    const pos = getCarouselSeatWorldPos(i, timeSec);
    const bob = Math.sin(timeSec * 3.2 + i * 1.1) * 1.8;
    // Tiang emas kuda-kudaan
    drawBox(ctx, pos.gx - 0.07, pos.gy - 0.07, 0.14, 0.14, 1, 24, '#fde047', '#f59e0b', '#b45309', 0);
    // Dudukan kuda pastel
    drawBox(ctx, pos.gx - 0.34, pos.gy - 0.34, 0.68, 0.68, 3 + bob, 4.5, horseColors[i], horseColors[i], '#475569', 0.16);
  }

  // =========================================================================
  // LAYER 3: Y-SORTED STANDING OBJECTS (3 Stand, Komidi Putar, Meja, Gerbang, Pemain)
  // =========================================================================
  interface DrawItem {
    depthKey: number;
    tieBreak: number;
    draw: () => void;
  }
  const drawList: DrawItem[] = [];

  // Gerbang Keluar Barat -> Jalan Kompleks
  drawList.push({
    depthKey: 4.6 + 13.8,
    tieBreak: 3,
    draw: () => {
      const f = NIGHT_MARKET_PROPS.exitGate.footprint;
      drawBox(ctx, f.minX + 0.1, f.minY + 0.08, 0.45, 0.45, 0, 29, '#dc2626', '#b91c1c', '#7f1d1d', 0.22);
      drawBox(ctx, f.minX + 0.1, f.maxY - 0.55, 0.45, 0.45, 0, 29, '#dc2626', '#b91c1c', '#7f1d1d', 0.22);
      drawBox(ctx, f.minX - 0.05, f.minY, 0.85, f.maxY - f.minY, 28, 4.5, '#f59e0b', '#d97706', '#b45309', 0.1);
      const sp = gridToIso(f.minX + 0.35, 12.2, 36);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(Math.round(sp.x) - 24, Math.round(sp.y) - 6, 48, 10);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('KE JALAN KOTA', Math.round(sp.x), Math.round(sp.y) + 1);
    },
  });

  // Stand 1: Gerobak Jajanan (Sate, Martabak, Jagung Keju)
  drawList.push({
    depthKey: 10.8 + 7.4,
    tieBreak: 3,
    draw: () => {
      const f = NIGHT_MARKET_PROPS.snackStall.footprint;
      drawMarketStall(ctx, f, '#ef4444', '#fef3c7', 'GEROBAK JAJANAN', '#7f1d1d', '#fef08a', () => {
        const s1 = gridToIso(f.minX + 1.0, f.minY + 1.2, 13);
        const s2 = gridToIso(f.minX + 2.2, f.minY + 1.2, 13);
        const s3 = gridToIso(f.minX + 3.4, f.minY + 1.2, 13);
        ctx.drawImage(getItemSpriteCanvas('sate_ayam'), Math.round(s1.x - 7), Math.round(s1.y - 10), 14, 14);
        ctx.drawImage(getItemSpriteCanvas('martabak_manis'), Math.round(s2.x - 7), Math.round(s2.y - 10), 14, 14);
        ctx.drawImage(getItemSpriteCanvas('jagung_keju'), Math.round(s3.x - 7), Math.round(s3.y - 10), 14, 14);
      });
    },
  });

  // Stand 2: Lempar Gelang (Ring Toss)
  drawList.push({
    depthKey: 21.1 + 7.4,
    tieBreak: 3,
    draw: () => {
      const f = NIGHT_MARKET_PROPS.ringTossStall.footprint;
      drawMarketStall(ctx, f, '#ec4899', '#fde047', 'LEMPAR GELANG 15', '#831843', '#fef08a', () => {
        // Deretan botol target warna-warni + boneka hadiah
        for (let i = 0; i < 4; i++) {
          const bp = gridToIso(f.minX + 0.8 + i * 0.65, f.minY + 1.15, 12);
          ctx.fillStyle = ['#38bdf8', '#4ade80', '#facc15', '#f472b6'][i];
          ctx.fillRect(Math.round(bp.x) - 2, Math.round(bp.y) - 6, 4, 7);
          ctx.strokeStyle = ISO_OUTLINE;
          ctx.strokeRect(Math.round(bp.x) - 2.5, Math.round(bp.y) - 6.5, 5, 8);
        }
        const prizePt = gridToIso(f.maxX - 0.8, f.minY + 1.15, 14);
        ctx.drawImage(getItemSpriteCanvas('plush_kucing_emas'), Math.round(prizePt.x - 7), Math.round(prizePt.y - 11), 14, 14);
      });
    },
  });

  // Stand 3: Penjual Kembang Api & Lentera Terbang
  drawList.push({
    depthKey: 23.3 + 17.9,
    tieBreak: 3,
    draw: () => {
      const f = NIGHT_MARKET_PROPS.fireworksStall.footprint;
      drawMarketStall(ctx, f, '#f97316', '#facc15', 'KEMBANG API & LENTERA', '#7c2d12', '#fef9c3', () => {
        const fw1 = gridToIso(f.minX + 1.2, f.minY + 1.1, 13);
        const ln1 = gridToIso(f.minX + 2.8, f.minY + 1.1, 13);
        ctx.drawImage(getItemSpriteCanvas('kembang_api'), Math.round(fw1.x - 7), Math.round(fw1.y - 10), 14, 14);
        ctx.drawImage(getItemSpriteCanvas('lentera_terbang'), Math.round(ln1.x - 7), Math.round(ln1.y - 10), 14, 14);
      });
    },
  });

  // Meja piknik selatan dekat bangku jajanan
  drawList.push({
    depthKey: 10.2 + 17.8,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 8.85, 16.85, 2.7, 0.9, 0, 9, '#d97706', '#b45309', '#78350f', 0.2);
      const tp = gridToIso(10.2, 17.3, 11);
      ctx.drawImage(getItemSpriteCanvas('sate_ayam'), Math.round(tp.x - 7), Math.round(tp.y - 8), 13, 13);
    },
  });

  // Tiang Pusat Komidi Putar Mini (atap kerucut berputar + lampu berkedip!)
  drawList.push({
    depthKey: car.cx + car.cy,
    tieBreak: 2,
    draw: () => {
      drawBox(ctx, car.cx - 0.55, car.cy - 0.55, 1.1, 1.1, 0, 26, '#facc15', '#dc2626', '#991b1b', 0.2);
    },
  });

  // Tiang-tiang lampion tepi alun-alun (8 titik)
  const lanternPosts: Array<[number, number]> = [
    [6.5, 6.2],
    [15.6, 5.6],
    [25.6, 6.2],
    [26.2, 12.2],
    [26.2, 18.4],
    [16.0, 18.6],
    [6.5, 18.4],
    [13.8, 10.2],
  ];
  for (const [lx, ly] of lanternPosts) {
    drawList.push({
      depthKey: lx + ly,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, lx - 0.12, ly - 0.12, 0.24, 0.24, 0, 25, '#78350f', '#5c280a', '#451a03', 0.14);
        const lp = gridToIso(lx, ly, 26);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(Math.round(lp.x) - 3, Math.round(lp.y) - 4, 6, 7);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(lp.x) - 2, Math.round(lp.y) - 2, 4, 3);
      },
    });
  }

  // Pepohonan perimeter malam agar tidak ada void hitam di tepi
  const borderTrees: Array<[number, number]> = [
    [2.5, 6.0],
    [2.5, 17.5],
    [29.5, 6.0],
    [29.5, 12.0],
    [29.5, 18.5],
    [10.0, 2.5],
    [22.0, 2.5],
    [10.0, 21.5],
    [22.0, 21.5],
  ];
  for (const [tx, ty] of borderTrees) {
    drawList.push({
      depthKey: tx + ty,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, tx - 0.2, ty - 0.2, 0.4, 0.4, 0, 9, '#5c280a', '#451a03', '#2e1102', 0.2);
        drawBox(ctx, tx - 0.8, ty - 0.8, 1.6, 1.6, 8, 10, '#1e4635', '#153427', '#0f261c', 0);
      },
    });
  }

  // Karakter Pemain di Pasar Malam (termasuk yang sedang naik Komidi Putar Mini!)
  const provider = getChibiSpriteProvider();
  for (const p of players) {
    const onCarousel = Boolean(p.seatId?.startsWith('carousel_'));
    const seated = Boolean(p.seatId);
    const scoot = Boolean(p.onScooter && !seated);

    drawList.push({
      depthKey: p.renderGx + p.renderGy + (seated ? 0.28 : 0.08),
      tieBreak: 5,
      draw: () => {
        const carSlotIdx = onCarousel ? Number(p.seatId?.replace('carousel_', '')) || 0 : 0;
        const bobCar = onCarousel ? 5.5 + Math.sin(timeSec * 3.2 + carSlotIdx * 1.1) * 1.8 : 0;
        const foot = gridToIso(p.renderGx, p.renderGy, bobCar);
        const spritePos = gridToIso(p.renderGx, p.renderGy, bobCar + p.z + (scoot ? 4 : 0));
        const bounce = p.isSpeaking ? Math.round(Math.sin(timeSec * 14) * 1.6) : 0;
        p.speakBouncePx = bounce - p.z;
        const shakeX = p.pokeShakeUntil > nowMs ? Math.round(Math.sin(timeSec * 55) * 2) : 0;

        if (!onCarousel) {
          const sh = Math.max(0.55, 1 - p.z / 30);
          ctx.fillStyle = `rgba(15, 10, 24, ${(0.38 * sh).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y + 1, (scoot ? 10 : 7.5) * sh, 3.8 * sh, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p.id === selfId && !onCarousel) {
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y, 8, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        const frame = Math.floor(p.animTime * (p.state === 'walk' ? (scoot ? 10 : 7) : 2.5));
        const sprite = provider.getFrame(p.avatar, scoot ? 'scooter' : p.state, p.direction, frame);
        const sm = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
        if (scoot) {
          drawPixelScooter(ctx, foot.x + shakeX, foot.y - p.z, p.direction, sm.color, p.state === 'walk', timeSec);
        }
        ctx.drawImage(
          sprite,
          Math.round(spritePos.x - SPRITE_WIDTH / 2 + shakeX),
          Math.round(spritePos.y - SPRITE_HEIGHT + (scoot ? 2 : 4) + bounce)
        );
        if (scoot) {
          drawPixelScooterFront(ctx, foot.x + shakeX, foot.y - p.z, p.direction, sm.color, p.state === 'walk', timeSec);
        }
        if (p.heldItem) {
          const ic = getItemSpriteCanvas(p.heldItem);
          const ox = p.direction === 'down_left' || p.direction === 'up_left' ? -12 : 4;
          ctx.drawImage(ic, Math.round(spritePos.x + ox), Math.round(spritePos.y - 17 + bounce), 11, 11);
        }
      },
    });
  }

  drawList.sort((a, b) => a.depthKey - b.depthKey || a.tieBreak - b.tieBreak);
  for (const item of drawList) item.draw();

  // Atap Kerucut Komidi Putar Mini (Layer atas supaya kuda & pemain terlihat di bawah atap!)
  const topC = gridToIso(car.cx, car.cy, 29);
  const cxP = Math.round(topC.x);
  const cyP = Math.round(topC.y);
  ctx.save();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(cxP, cyP - 20);
  ctx.lineTo(cxP - 44, cyP + 2);
  ctx.lineTo(cxP, cyP + 16);
  ctx.lineTo(cxP + 44, cyP + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ISO_OUTLINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Garis kuning atap tenda & lampu kedap-kedip di tepi atap!
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cxP, cyP - 19);
  ctx.lineTo(cxP - 22, cyP + 9);
  ctx.moveTo(cxP, cyP - 19);
  ctx.lineTo(cxP + 22, cyP + 9);
  ctx.stroke();
  for (let b = 0; b < 8; b++) {
    const bx = cxP - 35 + b * 10;
    const by = cyP + 3 + (b === 3 || b === 4 ? 7 : b === 2 || b === 5 ? 5 : 2);
    const lit = (Math.floor(timeSec * 5) + b) % 2 === 0;
    ctx.fillStyle = lit ? '#fef08a' : '#f472b6';
    ctx.fillRect(bx - 1, by, 3, 3);
  }
  ctx.restore();

  // Tali untaian lampion gantung melintang di atas Pasar Malam!
  const drawLanternString = (x0: number, y0: number, x1: number, y1: number) => {
    const a = gridToIso(x0, y0, 26);
    const b = gridToIso(x1, y1, 26);
    drawPixelLine(ctx, a.x, a.y, b.x, b.y, 'rgba(30,20,38,0.65)');
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const lx = a.x + (b.x - a.x) * t;
      const ly = a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 5;
      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#facc15';
      ctx.fillRect(Math.round(lx) - 2, Math.round(ly), 5, 5);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(Math.round(lx) - 1, Math.round(ly) + 1, 3, 2);
    }
  };
  drawLanternString(6.5, 6.2, 15.6, 5.6);
  drawLanternString(15.6, 5.6, 25.6, 6.2);
  drawLanternString(6.5, 18.4, 16.0, 18.6);
  drawLanternString(16.0, 18.6, 26.2, 18.4);

  particles.renderParticles(ctx);
  skyEffects.renderInWorld(ctx, 'night_market', nowMs);

  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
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
  // LAYER 4: 2-PASS FESTIVE NIGHT LIGHTMAP (Terang Meriah Lampion Merah-Emas!)
  // =========================================================================
  const darkness = atmosphere.darknessColor || 'rgba(16, 12, 34, 0.48)';
  const lights: LightSource[] = [
    // Komidi Putar Mini (lampu karnaval terang hangat!)
    { gx: car.cx, gy: car.cy, gz: 20, cutR: 132, cutAlpha: 0.96, glowR: 118, glowRgb: [255, 200, 110], glowAlpha: 0.24 },
    // 3 Stand Pasar Malam terang hangat
    { gx: 10.8, gy: 6.8, gz: 20, cutR: 112, cutAlpha: 0.94, glowR: 98, glowRgb: [255, 180, 96], glowAlpha: 0.22 },
    { gx: 21.1, gy: 6.8, gz: 20, cutR: 112, cutAlpha: 0.94, glowR: 98, glowRgb: [251, 113, 133], glowAlpha: 0.22 },
    { gx: 23.3, gy: 16.5, gz: 20, cutR: 112, cutAlpha: 0.94, glowR: 98, glowRgb: [251, 146, 60], glowAlpha: 0.22 },
    // Gerbang Keluar Barat
    { gx: 5.2, gy: 12.2, gz: 22, cutR: 96, cutAlpha: 0.9, glowR: 84, glowRgb: [253, 186, 116], glowAlpha: 0.2 },
    // Tiang-tiang lampion tepi
    ...lanternPosts.map(([lx, ly], idx) => ({
      gx: lx,
      gy: ly,
      gz: 24,
      cutR: 82,
      cutAlpha: 0.88,
      glowR: 72,
      glowRgb: (idx % 2 === 0 ? [255, 120, 100] : [255, 214, 102]) as [number, number, number],
      glowAlpha: 0.18,
    })),
    // Cahaya Kembang Api & Lentera Terbang ikut melubangi langit malam!
    ...skyEffects.getLightSources('night_market'),
  ];

  renderTwoPassLightmap(ctx, camX, camY, viewW, viewH, darkness, lights);
}
