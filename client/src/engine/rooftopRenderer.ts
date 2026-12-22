import { ROOFTOP_PROPS, ROOFTOP_SEATS } from '../config/rooftopLayout';
import { SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import type { PomodoroState, WeatherMode } from '../types';
import { getChibiSpriteProvider } from './chibiSprite';
import type { DayNightAtmosphere } from './dayNight';
import {
  drawIsoBox as drawIsoBoxPrimitive,
  fillCrispPolygon,
  gridToIso,
  ISO_OUTLINE,
  strokeCrispPolygon,
} from './isoPrimitives';
import { getItemSpriteCanvas } from './itemSprite';
import type { ParticleSystem } from './particles';
import type { ClickMarker, RenderablePlayer } from './roomRenderer';
import type { SkyEffectSystem } from './skyEffects';
import { drawBandInstrumentSpot, drawBandStageFloor } from './minigameRenderer';
import type { GridBox } from '../types';

const outlineColor = ISO_OUTLINE;

function drawIsoBox(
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
  dropShadow = false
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
    shadowAlpha: dropShadow ? 0.22 : 0,
  });
}

function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  dw: number,
  dd: number,
  gz: number,
  fillColor: string,
  strokeColor?: string
): void {
  const poly = [
    gridToIso(gx, gy, gz),
    gridToIso(gx + dw, gy, gz),
    gridToIso(gx + dw, gy + dd, gz),
    gridToIso(gx, gy + dd, gz),
  ];
  fillCrispPolygon(ctx, poly, fillColor);
  if (strokeColor) strokeCrispPolygon(ctx, poly, strokeColor);
}

interface LightSource {
  x: number;
  y: number;
  radius: number;
  cutAlpha: number;
  glowColor: string;
  glowAlpha: number;
}

interface DrawItem {
  depthKey: number;
  tieBreak: number;
  draw: () => void;
}

let roofLightCanvas: HTMLCanvasElement | null = null;
function ensureRoofLightCanvas(w: number, h: number): HTMLCanvasElement {
  if (!roofLightCanvas) roofLightCanvas = document.createElement('canvas');
  if (roofLightCanvas.width !== w || roofLightCanvas.height !== h) {
    roofLightCanvas.width = w;
    roofLightCanvas.height = h;
  }
  return roofLightCanvas;
}

function formatPomodoroClock(pomodoro: PomodoroState | null | undefined, nowMs: number): {
  text: string;
  sub: string;
  running: boolean;
} {
  if (!pomodoro) {
    return { text: '25:00', sub: 'FOKUS BARENG', running: false };
  }
  let rem = pomodoro.remainingSec;
  if (pomodoro.running && pomodoro.startedAt) {
    rem = Math.max(0, pomodoro.remainingSec - Math.floor((nowMs - pomodoro.startedAt) / 1000));
  }
  const mm = String(Math.floor(rem / 60)).padStart(2, '0');
  const ss = String(rem % 60).padStart(2, '0');
  const sub = pomodoro.running
    ? rem === 0
      ? 'SELESAI! 🎉'
      : 'SEDANG FOKUS'
    : rem === pomodoro.durationSec
      ? 'FOKUS BARENG'
      : rem === 0
        ? 'SELESAI! 🎉'
        : 'DIJEDA';
  return {
    text: `${mm}:${ss}`,
    sub,
    running: pomodoro.running && rem > 0,
  };
}

/**
 * Latar full-bleed langit & siluet gedung kota malam berkedip agar 0% void hitam
 * di seluruh viewport (Desktop, Discord Laptop, HP Landscape & Portrait).
 */
function drawCitySkylineBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  atmosphere: DayNightAtmosphere,
  camX: number,
  now: number
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (atmosphere.phase === 'malam') {
    skyGrad.addColorStop(0, '#0d1329');
    skyGrad.addColorStop(0.55, '#192344');
    skyGrad.addColorStop(1, '#262b4d');
  } else if (atmosphere.phase === 'sore') {
    skyGrad.addColorStop(0, '#4c2c52');
    skyGrad.addColorStop(0.5, '#c2594a');
    skyGrad.addColorStop(1, '#f59e56');
  } else if (atmosphere.phase === 'pagi') {
    skyGrad.addColorStop(0, '#5ba9e1');
    skyGrad.addColorStop(0.6, '#9fd8f8');
    skyGrad.addColorStop(1, '#fde8c8');
  } else {
    skyGrad.addColorStop(0, '#3887d1');
    skyGrad.addColorStop(0.65, '#82ccf7');
    skyGrad.addColorStop(1, '#cdeeff');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Bintang berkedip lembut saat malam
  if (atmosphere.showWindowStars) {
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 73 + 19 - camX * 0.08) % w + w) % w;
      const sy = (i * 41 + 11) % Math.max(40, Math.floor(h * 0.65));
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.0018 + i * 1.3));
      ctx.fillStyle = `rgba(254, 249, 195, ${tw.toFixed(2)})`;
      ctx.fillRect(Math.floor(sx), Math.floor(sy), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
  }

  // Layer 2 baris siluet gedung pencakar langit kota dengan jendela menyala/berkedip!
  const drawTowerBand = (
    count: number,
    seed: number,
    parallax: number,
    baseY: number,
    minH: number,
    maxH: number,
    bodyColor: string,
    edgeColor: string,
    showLights: boolean
  ) => {
    const span = w + 180;
    for (let i = 0; i < count; i++) {
      const bw = 20 + ((i * 17 + seed) % 24);
      const bh = minH + ((i * 29 + seed * 7) % (maxH - minH));
      const rawX = ((i * 34 + seed * 13 - camX * parallax) % span + span) % span - 70;
      const bx = Math.floor(rawX);
      const by = Math.floor(baseY - bh);

      ctx.fillStyle = bodyColor;
      ctx.fillRect(bx, by, bw, bh + 90);
      ctx.fillStyle = edgeColor;
      ctx.fillRect(bx, by, bw, 2);

      // Antena merah berkedip di gedung tertinggi
      if (bh > maxH - 22 && showLights) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx + Math.floor(bw / 2), by - 9, 1, 9);
        const blink = Math.sin(now * 0.004 + i) > 0.1;
        ctx.fillStyle = blink ? '#f87171' : '#7f1d1d';
        ctx.fillRect(bx + Math.floor(bw / 2), by - 10, 2, 2);
      }

      if (showLights) {
        for (let wy = by + 6; wy < baseY + 25; wy += 7) {
          for (let wx = bx + 4; wx < bx + bw - 4; wx += 5) {
            const hash = (i * 31 + wx * 7 + wy * 13) % 19;
            if (hash > 7) continue;
            const flick = hash === 0 ? Math.sin(now * 0.002 + i + wy) > -0.2 : true;
            if (!flick) continue;
            ctx.fillStyle = hash % 3 === 0 ? '#67e8f9' : hash % 2 === 0 ? '#fde68a' : '#fdba74';
            ctx.fillRect(wx, wy, 2, 3);
          }
        }
      }
    }
  };

  const lightsOn = atmosphere.phase === 'malam' || atmosphere.phase === 'sore';
  const farColor =
    atmosphere.phase === 'malam'
      ? '#151c36'
      : atmosphere.phase === 'sore'
        ? '#5b3052'
        : '#6b94bd';
  const nearColor =
    atmosphere.phase === 'malam'
      ? '#1e2646'
      : atmosphere.phase === 'sore'
        ? '#3f2242'
        : '#547da6';

  drawTowerBand(22, 3, 0.12, h * 0.86, 44, 118, farColor, '#2e3c68', lightsOn);
  drawTowerBand(18, 9, 0.2, h * 0.96, 36, 98, nearColor, '#3b4a7a', lightsOn);
}

export function renderRooftopWorldFrame(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  players: RenderablePlayer[],
  pomodoro: PomodoroState | null,
  atmosphere: DayNightAtmosphere,
  weather: WeatherMode,
  particles: ParticleSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  now: number,
  skyEffects?: SkyEffectSystem
): void {
  ctx.imageSmoothingEnabled = false;

  // 0. FULL-BLEED CITY SKYLINE BACKDROP (0% Void Hitam!)
  drawCitySkylineBackdrop(ctx, viewW, viewH, atmosphere, camX, now);

  ctx.save();
  ctx.translate(-camX, -camY);

  // 1. SLAB BETON ATAP APARTEMEN 3D (x: 4..22, y: 4..18)
  drawIsoBox(ctx, 3.8, 3.8, 18.4, 14.4, -14, 14, '#5a5f75', '#42475c', '#2e3245', true);

  // Tile lantai beton atap + lantai kayu hangat Spot Foto Pemandangan Kota
  const pd = ROOFTOP_PROPS.photoDeckBounds;
  for (let gx = 4; gx < 22; gx++) {
    for (let gy = 4; gy < 18; gy++) {
      const inPhotoDeck = gx >= pd.minX && gx < pd.maxX && gy >= pd.minY && gy < pd.maxY;
      const inCinemaRug = gx >= 5 && gx < 11 && gy >= 7 && gy < 11;
      const checker = (gx + gy) % 2 === 0;

      if (inPhotoDeck) {
        drawIsoDiamond(ctx, gx, gy, 1, 1, 0, checker ? '#b8804e' : '#a97343', '#7d522d');
      } else if (inCinemaRug) {
        drawIsoDiamond(ctx, gx, gy, 1, 1, 0, checker ? '#473a66' : '#3d3259', '#2b2242');
      } else {
        drawIsoDiamond(ctx, gx, gy, 1, 1, 0, checker ? '#676d85' : '#5e647a', '#4a4f63');
      }
    }
  }

  // Keset & Portal Pad Lift Turun ke Apartemen (bercahaya cyan lembut)
  const pad = ROOFTOP_PROPS.elevator.portalPad;
  const padPulse = 0.65 + 0.35 * Math.sin(now * 0.005);
  drawIsoDiamond(
    ctx,
    pad.minX,
    pad.minY,
    pad.maxX - pad.minX,
    pad.maxY - pad.minY,
    0.5,
    `rgba(56, 189, 248, ${(0.35 + padPulse * 0.25).toFixed(2)})`,
    '#bae6fd'
  );

  // Highlight objek aktif
  if (highlightBox) {
    const b = highlightBox.box;
    drawIsoDiamond(
      ctx,
      b.minX - 0.1,
      b.minY - 0.1,
      b.maxX - b.minX + 0.2,
      b.maxY - b.minY + 0.2,
      1,
      `${highlightBox.color}33`,
      highlightBox.color
    );
  }

  // Marker click-to-move
  if (clickMarker && now - clickMarker.createdAt < 750) {
    const prog = (now - clickMarker.createdAt) / 750;
    const pt = gridToIso(clickMarker.gx, clickMarker.gy, 1);
    ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - prog).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, 4 + prog * 7, 2 + prog * 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2. LAYER 2 — PANGGUNG BAND ROOFTOP & TEMPAT DUDUK (WAJIB DI BAWAH KARAKTER!)
  drawBandStageFloor(ctx, ROOFTOP_PROPS.bandStageBounds, now / 1000, 'ROOFTOP BAND');
  const beanColors = ['#a855f7', '#ec4899', '#38bdf8', '#f59e0b', '#4ade80'];
  ROOFTOP_SEATS.forEach((s, idx) => {
    const b = s.footprint;
    if (s.id.startsWith('band_')) {
      drawBandInstrumentSpot(ctx, s, now / 1000);
    } else if (s.id.startsWith('roof_bean_')) {
      const col = beanColors[idx % beanColors.length];
      drawIsoBox(ctx, b.minX + 0.08, b.minY + 0.08, 0.84, 0.84, 0, 5, col, '#4c1d95', '#3b1475');
    } else if (s.id.startsWith('roof_bbq_stool_')) {
      drawIsoBox(ctx, b.minX + 0.12, b.minY + 0.12, 0.56, 0.56, 0, 6, '#e2e8f0', '#94a3b8', '#64748b');
    } else {
      // Bangku kayu Spot Foto Pemandangan Kota
      drawIsoBox(
        ctx,
        b.minX,
        b.minY,
        b.maxX - b.minX,
        b.maxY - b.minY,
        0,
        6,
        '#c28550',
        '#9c6538',
        '#784b26'
      );
    }
  });

  // 3. LAYER 3 — Y-SORTED STANDING OBJECTS, RAILINGS, CINEMA, BBQ, TELESCOPE & PLAYERS
  const drawList: DrawItem[] = [];
  const provider = getChibiSpriteProvider();

  // Pagar pembatas beton belakang (sisi atas y=3.85 & kiri x=3.85) — SELALU di belakang semua objek interior!
  drawList.push({
    depthKey: 1,
    tieBreak: 0,
    draw: () => {
      // Parapet belakang y=3.85 (kecuali bukaan elevator)
      drawIsoBox(ctx, 3.85, 3.85, 7.9, 0.28, 0, 14, '#94a3b8', '#64748b', '#475569');
      drawIsoBox(ctx, 14.25, 3.85, 7.9, 0.28, 0, 14, '#94a3b8', '#64748b', '#475569');
      // Parapet kiri x=3.85
      drawIsoBox(ctx, 3.85, 4.13, 0.28, 13.9, 0, 14, '#94a3b8', '#64748b', '#475569');
    },
  });

  // Pagar kaca rendah sisi depan (x=22 & y=18) agar pemandangan kota tetap terlihat jelas!
  drawList.push({
    depthKey: 22 + 18,
    tieBreak: 10,
    draw: () => {
      // Railing kaca depan-kanan (x=21.85) & depan-bawah (y=17.85)
      drawIsoBox(
        ctx,
        21.82,
        4.1,
        0.22,
        13.85,
        0,
        9,
        'rgba(186, 230, 253, 0.55)',
        'rgba(125, 211, 252, 0.42)',
        'rgba(56, 189, 248, 0.35)'
      );
      drawIsoBox(
        ctx,
        4.1,
        17.82,
        17.85,
        0.22,
        0,
        9,
        'rgba(186, 230, 253, 0.55)',
        'rgba(125, 211, 252, 0.42)',
        'rgba(56, 189, 248, 0.35)'
      );
    },
  });

  // 3A. LIFT / TANGGA AKSES KE APARTEMEN (x: 11.75..14.25, y: 3.9..4.95)
  drawList.push({
    depthKey: 13.0 + 4.95,
    tieBreak: 3,
    draw: () => {
      drawIsoBox(ctx, 11.75, 3.9, 2.5, 1.05, 0, 32, '#cbd5e1', '#64748b', '#475569');
      // Pintu kaca lift biru + penanda lantai
      drawIsoBox(ctx, 12.2, 4.82, 1.6, 0.16, 1, 22, '#38bdf8', '#0284c7', '#0369a1');
      const sign = gridToIso(13.0, 4.98, 27);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(Math.round(sign.x - 16), Math.round(sign.y - 4), 32, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LIFT ▼', Math.round(sign.x), Math.round(sign.y + 2));
    },
  });

  // 3B. OUTDOOR CINEMA & LAYAR TIMER POMODORO (x: 4.8..10.2, y: 4.15..5.15)
  const pomoDisplay = formatPomodoroClock(pomodoro, now);
  drawList.push({
    depthKey: 7.5 + 5.15,
    tieBreak: 3,
    draw: () => {
      // Kaki tiang layar + bingkai gelap + layar proyektor menyala
      drawIsoBox(ctx, 5.1, 4.35, 0.35, 0.4, 0, 34, '#334155', '#1e293b', '#0f172a');
      drawIsoBox(ctx, 9.65, 4.35, 0.35, 0.4, 0, 34, '#334155', '#1e293b', '#0f172a');
      drawIsoBox(ctx, 4.95, 4.3, 5.15, 0.5, 9, 27, '#1e293b', '#0f172a', '#090d16');
      // Permukaan layar proyektor terang menampilkan Countdown Pomodoro!
      const pTopL = gridToIso(5.2, 4.82, 34);
      const pTopR = gridToIso(9.85, 4.82, 34);
      const pBotR = gridToIso(9.85, 4.82, 12);
      const pBotL = gridToIso(5.2, 4.82, 12);
      ctx.beginPath();
      ctx.moveTo(pTopL.x, pTopL.y);
      ctx.lineTo(pTopR.x, pTopR.y);
      ctx.lineTo(pBotR.x, pBotR.y);
      ctx.lineTo(pBotL.x, pBotL.y);
      ctx.closePath();
      ctx.fillStyle = pomoDisplay.running ? '#162544' : '#1e1b38';
      ctx.fill();
      ctx.strokeStyle = pomoDisplay.running ? '#38bdf8' : '#f5b971';
      ctx.lineWidth = 1;
      ctx.stroke();

      const midX = (pTopL.x + pBotR.x) / 2;
      const midY = (pTopL.y + pBotR.y) / 2;
      ctx.fillStyle = pomoDisplay.running ? '#7dd3fc' : '#fef08a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pomoDisplay.text, Math.round(midX), Math.round(midY + 1));
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 5px monospace';
      ctx.fillText(pomoDisplay.sub, Math.round(midX), Math.round(midY + 9));
    },
  });

  // 3C. POJOK BBQ ROOFTOP (Pemanggang Arang Menyala + Meja Persiapan)
  drawList.push({
    depthKey: 18.55 + 5.95,
    tieBreak: 3,
    draw: () => {
      // Meja persiapan kayu kiri BBQ
      drawIsoBox(ctx, 16.6, 4.65, 1.8, 1.1, 0, 12, '#d4a373', '#a97142', '#7f4f24');
      // Pemanggang arang hitam-merah di kanan
      drawIsoBox(ctx, 18.6, 4.65, 1.85, 1.15, 0, 13, '#334155', '#1e293b', '#0f172a');
      // Bara arang menyala berkedip di atas pemanggang
      const ember = 0.72 + 0.28 * Math.sin(now * 0.011);
      drawIsoDiamond(
        ctx,
        18.78,
        4.82,
        1.5,
        0.8,
        13.5,
        `rgba(249, 115, 22, ${ember.toFixed(2)})`,
        '#fde047'
      );
      // Kisi panggangan
      const gPt = gridToIso(19.5, 5.2, 14);
      ctx.fillStyle = '#1b1624';
      ctx.fillRect(Math.round(gPt.x - 10), Math.round(gPt.y - 1), 20, 1);
      ctx.fillRect(Math.round(gPt.x - 8), Math.round(gPt.y + 1), 16, 1);
    },
  });

  // 3D. TEROPONG BINTANG / TELESCOPE (Sudut Kanan Bawah x: 19.35..20.65, y: 14.95..16.25)
  drawList.push({
    depthKey: 20.0 + 16.25,
    tieBreak: 4,
    draw: () => {
      const base = gridToIso(20.0, 15.6, 0);
      // Tripod kaki 3
      ctx.strokeStyle = '#1b1624';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y - 16);
      ctx.lineTo(base.x - 7, base.y + 2);
      ctx.moveTo(base.x, base.y - 16);
      ctx.lineTo(base.x + 7, base.y + 2);
      ctx.moveTo(base.x, base.y - 16);
      ctx.lineTo(base.x, base.y + 4);
      ctx.stroke();

      // Tabung teropong kuningan mengarah ke langit malam!
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(base.x - 7, base.y - 15);
      ctx.lineTo(base.x + 10, base.y - 24);
      ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(Math.round(base.x + 9), Math.round(base.y - 26), 4, 4);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(base.x + 9), Math.round(base.y - 26), 4, 4);
    },
  });

  // 3E. POT TANAMAN HIAS & TIANG STRING LIGHTS SPOT FOTO
  const planters = [
    { gx: 4.95, gy: 12.95 },
    { gx: 12.65, gy: 12.95 },
    { gx: 20.8, gy: 10.6 },
  ];
  for (const pl of planters) {
    drawList.push({
      depthKey: pl.gx + pl.gy + 0.3,
      tieBreak: 2,
      draw: () => {
        drawIsoBox(ctx, pl.gx - 0.32, pl.gy - 0.32, 0.64, 0.64, 0, 8, '#b45309', '#92400e', '#78350f');
        drawIsoBox(ctx, pl.gx - 0.25, pl.gy - 0.25, 0.5, 0.5, 8, 9, '#4ade80', '#22c55e', '#15803d');
      },
    });
  }

  // 3F. PEMAIN DI ROOFTOP
  for (const p of players) {
    const seated = Boolean(p.seatId);
    drawList.push({
      depthKey: p.renderGx + p.renderGy + (seated ? 0.3 : 0.1),
      tieBreak: 5,
      draw: () => {
        const foot = gridToIso(p.renderGx, p.renderGy, 0);
        const jumpScale = Math.max(0.55, 1 - p.z * 0.015);
        ctx.fillStyle = 'rgba(15, 12, 24, 0.36)';
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y + 1, 7.5 * jumpScale, 3.6 * jumpScale, 0, 0, Math.PI * 2);
        ctx.fill();

        const bounce = p.isSpeaking ? Math.sin(now * 0.018) * 1.6 : 0;
        p.speakBouncePx = bounce;
        const shakeX = p.pokeShakeUntil > now ? Math.sin(now * 0.08) * 2.5 : 0;
        const spritePos = gridToIso(p.renderGx, p.renderGy, p.z);
        const frame = Math.floor(p.animTime * (p.state === 'walk' ? 7 : 2.5));
        const sprite = provider.getFrame(p.avatar, p.state, p.direction, frame);

        const drawX = Math.round(spritePos.x - SPRITE_WIDTH / 2 + shakeX);
        const drawY = Math.round(spritePos.y - SPRITE_HEIGHT + 5 + bounce);
        ctx.drawImage(sprite, drawX, drawY);

        if (p.heldItem) {
          const itemCanvas = getItemSpriteCanvas(p.heldItem);
          const handOffX =
            p.direction === 'down_left' || p.direction === 'up_left' ? -11 : 3;
          ctx.drawImage(itemCanvas, Math.round(spritePos.x + handOffX), Math.round(spritePos.y - 17 + bounce), 11, 11);
        }
      },
    });
  }

  drawList.sort((a, b) => a.depthKey - b.depthKey || a.tieBreak - b.tieBreak);
  for (const item of drawList) item.draw();

  // 4. OVERHEAD STRING LIGHTS SPOT FOTO KOTA & PARTIKEL
  const slA = gridToIso(5.0, 12.9, 26);
  const slB = gridToIso(12.7, 12.9, 26);
  const slC = gridToIso(12.7, 17.2, 24);
  const drawBulbStrand = (x1: number, y1: number, x2: number, y2: number, count: number) => {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 5, x2, y2);
    ctx.stroke();
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 5;
      ctx.fillStyle = atmosphere.stringLightsIntensity > 0.2 ? '#fef08a' : '#cbd5e1';
      ctx.fillRect(Math.round(bx - 1), Math.round(by), 3, 3);
    }
  };
  drawBulbStrand(slA.x, slA.y, slB.x, slB.y, 7);
  drawBulbStrand(slB.x, slB.y, slC.x, slC.y, 6);

  // Partikel dunia (percikan BBQ, bintang level up, proyektil item) + Kembang Api / Lentera
  particles.renderParticles(ctx);
  if (skyEffects) skyEffects.renderInWorld(ctx, 'rooftop', now);

  // Rintik hujan diagonal di seluruh Rooftop (area terbuka!)
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const rx = camX + ((i * 53 + now * 0.14) % (viewW + 40)) - 20;
      const ry = camY + ((i * 37 + now * 0.36) % (viewH + 30)) - 15;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
      ctx.stroke();
    }
  }

  ctx.restore();

  // 5. 2-PASS NIGHT / DUSK LIGHTMAP (Cinema Screen + BBQ Flicker + String Lights + Lift Glow)
  if (atmosphere.darknessColor) {
    const flick = 0.88 + 0.12 * Math.sin(now * 0.015);
    const lights: LightSource[] = [
      {
        ...gridToIso(7.5, 5.2, 18),
        radius: 105,
        cutAlpha: 0.9,
        glowColor: pomoDisplay.running ? '#38bdf8' : '#fde68a',
        glowAlpha: 0.18,
      },
      {
        ...gridToIso(19.3, 5.3, 12),
        radius: 92 * flick,
        cutAlpha: 0.92,
        glowColor: '#fb923c',
        glowAlpha: 0.22 * flick,
      },
      {
        ...gridToIso(8.8, 14.8, 12),
        radius: 112,
        cutAlpha: 0.85,
        glowColor: '#ffd28a',
        glowAlpha: 0.18,
      },
      {
        ...gridToIso(13.0, 5.2, 16),
        radius: 68,
        cutAlpha: 0.8,
        glowColor: '#38bdf8',
        glowAlpha: 0.15,
      },
      {
        ...gridToIso(20.0, 15.6, 16),
        radius: 64,
        cutAlpha: 0.72,
        glowColor: '#bae6fd',
        glowAlpha: 0.12,
      },
      {
        ...gridToIso(17.0, 12.1, 14),
        radius: 86,
        cutAlpha: 0.84,
        glowColor: '#f472b6',
        glowAlpha: 0.17,
      },
      ...(skyEffects
        ? skyEffects.getLightSources('rooftop').map((sl) => ({
            ...gridToIso(sl.gx, sl.gy, sl.gz),
            radius: sl.cutR,
            cutAlpha: sl.cutAlpha,
            glowColor: `rgb(${sl.glowRgb[0]},${sl.glowRgb[1]},${sl.glowRgb[2]})`,
            glowAlpha: sl.glowAlpha,
          }))
        : []),
    ];

    const lm = ensureRoofLightCanvas(viewW, viewH);
    const lctx = lm.getContext('2d')!;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, viewW, viewH);
    lctx.fillStyle = atmosphere.darknessColor;
    lctx.fillRect(0, 0, viewW, viewH);

    lctx.globalCompositeOperation = 'destination-out';
    for (const ls of lights) {
      const lx = ls.x - camX;
      const ly = ls.y - camY;
      const g = lctx.createRadialGradient(lx, ly, 4, lx, ly, ls.radius);
      g.addColorStop(0, `rgba(0,0,0,${ls.cutAlpha})`);
      g.addColorStop(0.55, `rgba(0,0,0,${(ls.cutAlpha * 0.45).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(lx, ly, ls.radius, 0, Math.PI * 2);
      lctx.fill();
    }
    ctx.drawImage(lm, 0, 0);

    // Pass 2: Warm Additive Glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const ls of lights) {
      const lx = ls.x - camX;
      const ly = ls.y - camY;
      const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, ls.radius * 0.85);
      g.addColorStop(0, ls.glowColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = ls.glowAlpha * atmosphere.additiveBoost;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, ls.radius * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (atmosphere.morningTint) {
    ctx.fillStyle = atmosphere.morningTint;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
