import {
  FOREST_PROPS,
  FOREST_SEATS,
  FOREST_TENTS,
  getForestCritterPositions,
  isInForestOnsen,
} from '../config/forestLayout';
import { SLOTS, SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import type { ForageSpotState, GridBox, WeatherMode } from '../types';
import { getChibiSpriteProvider } from './chibiSprite';
import type { DayNightAtmosphere } from './dayNight';
import { drawIsoBox, gridToIso, ISO_OUTLINE, isoToGrid } from './isoPrimitives';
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

function drawPineTree(ctx: CanvasRenderingContext2D, gx: number, gy: number): void {
  // Batang pinus + 3 tingkat tajuk kerucut berundak
  drawBox(ctx, gx - 0.22, gy - 0.22, 0.44, 0.44, 0, 8, '#6b4226', '#52301a', '#3d2211', 0.24);
  drawBox(ctx, gx - 0.9, gy - 0.9, 1.8, 1.8, 7, 8, '#2d6a4f', '#1b4332', '#133124', 0);
  drawBox(ctx, gx - 0.65, gy - 0.65, 1.3, 1.3, 15, 8, '#40916c', '#2d6a4f', '#1b4332', 0);
  drawBox(ctx, gx - 0.38, gy - 0.38, 0.76, 0.76, 23, 7, '#52b788', '#40916c', '#2d6a4f', 0);
}

function drawCampingTent(
  ctx: CanvasRenderingContext2D,
  box: GridBox,
  colorTop: string,
  colorSide: string,
  colorDark: string,
  occupied: boolean
): void {
  const w = box.maxX - box.minX;
  const d = box.maxY - box.minY;
  // Alas tenda + bodi prisma tenda berundak
  drawBox(ctx, box.minX, box.minY, w, d, 0, 7, colorTop, colorSide, colorDark, 0.24);
  drawBox(ctx, box.minX + 0.22, box.minY + 0.18, w - 0.44, d - 0.36, 7, 7, colorTop, colorSide, colorDark, 0);
  drawBox(ctx, box.minX + 0.48, box.minY + 0.35, w - 0.96, d - 0.7, 14, 5, '#fef3c7', colorTop, colorSide, 0);
  // Pintu tenda (bercahaya hangat lembut jika ada penghuni tidur di dalam!)
  const door = gridToIso((box.minX + box.maxX) / 2, box.maxY - 0.05, 5);
  ctx.fillStyle = occupied ? '#fde047' : '#1e1b2e';
  ctx.fillRect(Math.round(door.x) - 5, Math.round(door.y) - 6, 10, 8);
  ctx.strokeStyle = ISO_OUTLINE;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(door.x) - 5.5, Math.round(door.y) - 6.5, 11, 9);
}

/**
 * Render zona Hutan Pinus & Bukit Camping (`forest`, 34×28 full-bleed tanpa void hitam):
 * Jalan setapak, sungai & jembatan kayu, 2 tenda camping (Tidur Bersama!), api unggun,
 * Kolam Onsen beruap hangat, 8 titik foraging server-synced, kupu-kupu siang / kunang-kunang malam
 * yang melubangi 2-Pass Night Lightmap!
 */
export function renderForestWorldFrame(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  players: RenderablePlayer[],
  selfId: string | null,
  forageSpots: ForageSpotState[],
  atmosphere: DayNightAtmosphere,
  weather: WeatherMode,
  particles: ParticleSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  nowMs: number,
  skyEffects?: SkyEffectSystem
): void {
  const timeSec = nowMs / 1000;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // =========================================================================
  // LAYER 1: FULL-BLEED PINE FOREST FLOOR, TRAILS, STREAM, & ONSEN BASIN
  // =========================================================================
  const c0 = isoToGrid(camX, camY);
  const c1 = isoToGrid(camX + viewW, camY);
  const c2 = isoToGrid(camX, camY + viewH);
  const c3 = isoToGrid(camX + viewW, camY + viewH);

  const minGx = Math.floor(Math.min(c0.gx, c1.gx, c2.gx, c3.gx)) - 2;
  const maxGx = Math.ceil(Math.max(c0.gx, c1.gx, c2.gx, c3.gx)) + 3;
  const minGy = Math.floor(Math.min(c0.gy, c1.gy, c2.gy, c3.gy)) - 2;
  const maxGy = Math.ceil(Math.max(c0.gy, c1.gy, c2.gy, c3.gy)) + 3;

  const isNight = atmosphere.outdoorLampsOn;
  const ow = FOREST_PROPS.onsenWater;

  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gy = minGy; gy <= maxGy; gy++) {
      const pt = gridToIso(gx, gy, 0);
      if (pt.x < camX - 50 || pt.x > camX + viewW + 50 || pt.y < camY - 35 || pt.y > camY + viewH + 45) {
        continue;
      }

      const checker = (gx + gy) % 2 === 0;
      let fill = checker ? '#356a46' : '#2f5f3f'; // Rumput hutan pinus sejuk
      let edge: string | null = '#244d32';
      let gz = 0;

      // Sungai kecil jernih membelah hutan (gy === 14..15)
      if (gy >= 14 && gy < 16) {
        const flow = Math.sin(timeSec * 3.0 + gx * 0.8) > 0.2;
        fill = flow ? '#38bdf8' : '#0284c7';
        edge = 'rgba(186, 230, 253, 0.3)';
        gz = -2.5;
      } else if (gx >= ow.minX && gx < ow.maxX && gy >= ow.minY && gy < ow.maxY) {
        // Kolam Onsen Batu Alam (biru-toska hangat beruap!)
        const sh = Math.sin(timeSec * 2.2 + gx + gy) > 0.1;
        fill = sh ? '#5eead4' : '#2dd4bf';
        edge = 'rgba(204, 251, 241, 0.45)';
        gz = -2.2;
      } else if (
        (gx >= 16 && gx < 18 && gy >= 10 && gy < 24) ||
        (gy >= 10 && gy < 12 && gx >= 10 && gx < 23) ||
        (gy >= 18 && gy < 20 && gx >= 8 && gx < 26)
      ) {
        // Jalan setapak tanah camping hangat
        fill = checker ? '#a98467' : '#9c785c';
        edge = '#7f5539';
      } else if (gx < 5 || gx > 29 || gy < 5 || gy > 24) {
        // Hutan pinus lebat tepi luar (margin full-bleed)
        fill = checker ? '#234a31' : '#1e402a';
        edge = '#16301f';
      }

      drawDiamond(ctx, gx, gy, 1, 1, gz, fill, edge);
    }
  }

  // Jembatan Kayu Kecil di atas sungai (x: 15.2..18.8, y: 13.9..16.2)
  drawBox(ctx, 15.2, 13.9, 3.6, 2.3, -0.5, 2.2, '#b07b4c', '#8b5a2b', '#6b4226', 0.2);
  for (let by = 14.2; by <= 16.0; by += 0.45) {
    const a = gridToIso(15.3, by, 1.8);
    const b = gridToIso(18.7, by, 1.8);
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(a.x), Math.round(a.y));
    ctx.lineTo(Math.round(b.x), Math.round(b.y));
    ctx.stroke();
  }

  // Pinggiran Batu Alam Kolam Onsen + uap putih naik perlahan!
  const orim = FOREST_PROPS.onsenRim;
  for (let rx = orim.minX; rx <= orim.maxX - 0.6; rx += 0.95) {
    drawBox(ctx, rx, orim.minY, 0.85, 0.72, -1, 4.5, '#94a3b8', '#64748b', '#475569', 0.14);
    drawBox(ctx, rx, orim.maxY - 0.65, 0.85, 0.65, -1, 3.5, '#94a3b8', '#64748b', '#475569', 0.14);
  }
  for (let ry = orim.minY + 0.75; ry <= orim.maxY - 1.3; ry += 0.95) {
    drawBox(ctx, orim.minX, ry, 0.7, 0.85, -1, 4, '#94a3b8', '#64748b', '#475569', 0.14);
    drawBox(ctx, orim.maxX - 0.7, ry, 0.7, 0.85, -1, 4, '#94a3b8', '#64748b', '#475569', 0.14);
  }

  // Bunga liar & semak berlumut
  for (const [fx, fy, col] of [
    [7.2, 16.8, '#f472b6'],
    [9.4, 20.6, '#fde047'],
    [13.8, 17.0, '#c084fc'],
    [20.4, 17.2, '#fb7185'],
    [25.6, 17.5, '#fde047'],
    [26.8, 21.4, '#38bdf8'],
  ] as const) {
    const fp = gridToIso(fx, fy, 0.5);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(Math.round(fp.x) - 3, Math.round(fp.y) - 1, 6, 3);
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(fp.x) - 2, Math.round(fp.y) - 2, 2, 2);
    ctx.fillRect(Math.round(fp.x) + 1, Math.round(fp.y) - 1, 2, 2);
  }

  // Portal Pad Halte Hutan -> Jalan Kompleks
  const fPad = FOREST_PROPS.streetBusStop.portalPad;
  const pulse = 0.24 + (Math.sin(timeSec * 3.4) + 1) * 0.1;
  drawDiamond(
    ctx,
    fPad.minX,
    fPad.minY,
    fPad.maxX - fPad.minX,
    fPad.maxY - fPad.minY,
    0.3,
    `rgba(251, 146, 60, ${pulse.toFixed(2)})`,
    '#fb923c'
  );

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
  // LAYER 2: LOG DUDUK API UNGGUN & TITIK FORAGING LANTAI HUTAN
  // =========================================================================
  for (const s of FOREST_SEATS) {
    const f = s.footprint;
    drawBox(ctx, f.minX + 0.08, f.minY + 0.1, f.maxX - f.minX - 0.16, f.maxY - f.minY - 0.2, 0, 4.5, '#8d5b3c', '#6e4429', '#4f2f1c', 0.18);
  }

  // 8 Titik Bahan Liar Foraging Server-Synced (Jamur, Madu, Herbal, Beri!)
  for (const spot of forageSpots) {
    if (spot.picked) continue;
    const sp = gridToIso(spot.gx, spot.gy, 1);
    const bob = Math.sin(timeSec * 3.0 + spot.gx) * 1.4;
    // Lingkaran kilau lembut di bawah item liar
    ctx.save();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y + 1, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const spr = getItemSpriteCanvas(spot.itemId);
    ctx.drawImage(spr, Math.round(sp.x - 8), Math.round(sp.y - 13 + bob), 16, 16);
  }

  // =========================================================================
  // LAYER 3: Y-SORTED STANDING OBJECTS (Tenda, Api Unggun, Lentera Onsen, Pinus, Pemain)
  // =========================================================================
  interface DrawItem {
    depthKey: number;
    tieBreak: number;
    draw: () => void;
  }
  const drawList: DrawItem[] = [];

  // Cek tenda mana yang sedang ditiduri
  const occupiedTents = new Set<string>();
  for (const p of players) {
    if (p.state === 'sleep' && p.seatId && p.seatId.startsWith('forest_tent_')) {
      occupiedTents.add(p.seatId);
    }
  }

  // 2 Tenda Camping
  drawList.push({
    depthKey: 8.6 + 9.2,
    tieBreak: 3,
    draw: () => drawCampingTent(ctx, FOREST_TENTS[0].footprint, '#fb923c', '#ea580c', '#c2410c', occupiedTents.has('forest_tent_1')),
  });
  drawList.push({
    depthKey: 12.6 + 9.2,
    tieBreak: 3,
    draw: () => drawCampingTent(ctx, FOREST_TENTS[1].footprint, '#38bdf8', '#0284c7', '#0369a1', occupiedTents.has('forest_tent_2')),
  });

  // Api Unggun Hutan Camping
  drawList.push({
    depthKey: 10.7 + 12.0,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 10.15, 11.0, 1.1, 0.85, 0, 3, '#78716c', '#57534e', '#44403c', 0.2);
      drawBox(ctx, 10.35, 11.2, 0.7, 0.45, 2, 2, '#92400e', '#78350f', '#451a03', 0);
      const fPt = gridToIso(10.7, 11.4, 5);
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
    },
  });

  // 4 Lentera Bambu Hangat di sekitar Kolam Onsen + Papan "ONSEN"
  const lanterns: Array<[number, number]> = [
    [21.9, 7.6],
    [28.0, 7.6],
    [21.9, 12.1],
    [28.0, 12.1],
  ];
  for (const [lx, ly] of lanterns) {
    drawList.push({
      depthKey: lx + ly,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, lx - 0.14, ly - 0.14, 0.28, 0.28, 2, 10, '#65a30d', '#4d7c0f', '#3f6212', 0.14);
        drawBox(ctx, lx - 0.22, ly - 0.22, 0.44, 0.44, 12, 5, '#fef3c7', '#fde047', '#f59e0b', 0);
      },
    });
  }

  // Halte Bus Hutan -> Jalan Kompleks
  drawList.push({
    depthKey: 17.0 + 24.3,
    tieBreak: 3,
    draw: () => {
      const f = FOREST_PROPS.streetBusStop.footprint;
      drawBox(ctx, f.minX + 0.12, f.minY + 0.12, 0.22, 0.22, 0, 22, '#64748b', '#475569', '#334155', 0.16);
      drawBox(ctx, f.maxX - 0.34, f.minY + 0.12, 0.22, 0.22, 0, 22, '#64748b', '#475569', '#334155', 0.16);
      drawBox(ctx, f.minX, f.minY, 2.8, 0.9, 22, 4, '#22c55e', '#16a34a', '#15803d', 0.12);
      const signPt = gridToIso(17.0, f.minY + 0.45, 29);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(Math.round(signPt.x) - 24, Math.round(signPt.y) - 6, 48, 9);
      ctx.fillStyle = '#bbf7d0';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BUS KOTA / KAFE', Math.round(signPt.x), Math.round(signPt.y) + 1);
    },
  });

  // Celah Batu Kristal Bercahaya tersembunyi di pojok kiri atas Hutan (akses rahasia ke Gua Kristal!)
  drawList.push({
    depthKey: 4.8 + 5.6,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, 4.4, 4.9, 1.35, 1.15, 0, 17, '#475569', '#334155', '#1e293b', 0.22);
      const cr = gridToIso(5.1, 5.7, 7);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(Math.round(cr.x) - 5, Math.round(cr.y) - 7, 10, 10);
      const glowA = 0.55 + (Math.sin(timeSec * 4.0) + 1) * 0.22;
      ctx.fillStyle = `rgba(34, 211, 238, ${glowA.toFixed(2)})`;
      ctx.fillRect(Math.round(cr.x) - 3, Math.round(cr.y) - 5, 2, 6);
      ctx.fillStyle = `rgba(192, 132, 252, ${glowA.toFixed(2)})`;
      ctx.fillRect(Math.round(cr.x) + 1, Math.round(cr.y) - 4, 2, 5);
    },
  });

  // Pohon Pinus Rimbun (interior + border perimeter penuh!)
  const pines: Array<[number, number]> = [
    [6.25, 7.05],
    [16.6, 6.4],
    [19.6, 6.8],
    [28.8, 13.4],
    [6.4, 18.4],
    [12.2, 19.8],
    [23.4, 19.0],
    [28.2, 20.8],
    // Margin pinus luar
    [2.8, 7.0],
    [2.8, 14.0],
    [2.8, 21.0],
    [31.2, 7.0],
    [31.2, 14.0],
    [31.2, 21.0],
    [9.5, 3.5],
    [24.5, 3.5],
    [8.5, 25.8],
    [25.5, 25.8],
  ];
  for (const [px, py] of pines) {
    drawList.push({
      depthKey: px + py,
      tieBreak: 3,
      draw: () => drawPineTree(ctx, px, py),
    });
  }

  // Karakter Pemain di Hutan Pinus (termasuk Berendam Onsen, Tidur di Tenda, & Skuter!)
  const provider = getChibiSpriteProvider();
  for (const p of players) {
    const sleeping = p.state === 'sleep';
    const seated = Boolean(p.seatId) && !sleeping;
    const inOnsen = !sleeping && !seated && isInForestOnsen(p.renderGx, p.renderGy);
    const scoot = Boolean(p.onScooter && !sleeping && !seated && !inOnsen);

    drawList.push({
      depthKey: p.renderGx + p.renderGy + (seated ? 0.16 : 0),
      tieBreak: 4,
      draw: () => {
        if (sleeping) {
          // Tidur di dalam tenda — tampilkan Zzz lembut di atas tenda saja (karakter tersembunyi cozy di dalam!)
          return;
        }
        const baseZ = inOnsen ? -3 : 0;
        const foot = gridToIso(p.renderGx, p.renderGy, baseZ);
        const spritePos = gridToIso(p.renderGx, p.renderGy, baseZ + p.z);
        const bounce = p.isSpeaking ? Math.round(Math.sin(timeSec * 14) * 1.6) : 0;
        p.speakBouncePx = bounce;
        const shakeX = p.pokeShakeUntil > nowMs ? Math.round(Math.sin(timeSec * 55) * 2) : 0;

        if (!inOnsen) {
          const sh = Math.max(0.55, 1 - p.z / 30);
          ctx.fillStyle = `rgba(18, 10, 24, ${(0.36 * sh).toFixed(2)})`;
          ctx.fillRect(Math.round(foot.x - 6 * sh), Math.round(foot.y - 2 * sh), Math.round(12 * sh), Math.round(4 * sh));
        }

        if (p.id === selfId && !inOnsen) {
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y, 8, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const frame = Math.floor(p.animTime * (p.state === 'walk' ? (scoot ? 10 : 7) : 2.5));
        const renderState = inOnsen ? 'swim' : scoot ? 'scooter' : p.state;
        const sprite = provider.getFrame(p.avatar, renderState, p.direction, frame);
        const sm = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;

        if (scoot) {
          drawPixelScooter(ctx, foot.x + shakeX, foot.y - p.z, p.direction, sm.color, p.state === 'walk', timeSec);
        }

        const drawX = Math.round(spritePos.x - SPRITE_WIDTH / 2 + shakeX);
        const drawY = Math.round(spritePos.y - SPRITE_HEIGHT + (inOnsen ? 6 : scoot ? 2 : 3) + bounce);
        ctx.drawImage(sprite, drawX, drawY);

        if (scoot) {
          drawPixelScooterFront(ctx, foot.x + shakeX, foot.y - p.z, p.direction, sm.color, p.state === 'walk', timeSec);
        }

        if (inOnsen) {
          ctx.save();
          ctx.strokeStyle = 'rgba(204, 251, 241, 0.72)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(spritePos.x, spritePos.y + 2, 9 + Math.sin(timeSec * 3.5) * 1.4, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (p.heldItem && !inOnsen) {
          const itemCanvas = getItemSpriteCanvas(p.heldItem);
          const handOffX = p.direction === 'down_left' || p.direction === 'up_left' ? -12 : 4;
          ctx.drawImage(itemCanvas, Math.round(spritePos.x + handOffX), Math.round(spritePos.y - 17 + bounce), 11, 11);
        }
      },
    });
  }

  drawList.sort((a, b) => a.depthKey - b.depthKey || a.tieBreak - b.tieBreak);
  for (const item of drawList) item.draw();

  // Uap hangat putih naik perlahan dari permukaan Kolam Onsen!
  for (let i = 0; i < 6; i++) {
    const phase = (timeSec * 0.45 + i * 0.37) % 1;
    const sx = 23.2 + (i % 3) * 1.8 + Math.sin(timeSec + i) * 0.3;
    const sy = 8.8 + Math.floor(i / 3) * 1.8;
    const pt = gridToIso(sx, sy, 2 + phase * 18);
    ctx.fillStyle = `rgba(240, 253, 250, ${((1 - phase) * 0.48).toFixed(2)})`;
    ctx.fillRect(Math.round(pt.x) - 2, Math.round(pt.y) - 2, 4, 3);
  }

  // Kupu-Kupu (Siang) & Kunang-Kunang Bercahaya (Malam)!
  const critters = getForestCritterPositions(timeSec);
  for (const c of critters) {
    const pt = gridToIso(c.gx, c.gy, c.gz);
    const px = Math.round(pt.x);
    const py = Math.round(pt.y);
    if (isNight) {
      // Kunang-Kunang berkedip lembut kuning-hijau
      const pulseGlow = 0.55 + (Math.sin(timeSec * 5.2 + c.gx) + 1) * 0.22;
      ctx.fillStyle = `rgba(190, 242, 100, ${pulseGlow.toFixed(2)})`;
      ctx.fillRect(px - 2, py - 2, 4, 4);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(px - 1, py - 1, 2, 2);
    } else {
      // Kupu-Kupu siang warna-warni mengepakkan sayap
      const flap = Math.sin(timeSec * 14 + c.gx) > 0 ? 3 : 2;
      ctx.fillStyle = c.dayColor;
      ctx.fillRect(px - flap, py - 1, flap, 2);
      ctx.fillRect(px + 1, py - 1, flap, 2);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(px, py - 1, 1, 2);
    }
  }

  particles.renderParticles(ctx);
  if (skyEffects) skyEffects.renderInWorld(ctx, 'forest', nowMs);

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
  // LAYER 4: 2-PASS NIGHT LIGHTMAP (Api Unggun, Lentera Onsen, Halte, & KUNANG-KUNANG!)
  // =========================================================================
  if (atmosphere.darknessColor) {
    const flick = Math.sin(timeSec * 9.2) * 5;
    const lights: LightSource[] = [
      // Api Unggun Hutan Camping
      {
        gx: 10.7,
        gy: 11.4,
        gz: 8,
        cutR: 120 + flick,
        cutAlpha: 0.94,
        glowR: 108 + flick,
        glowRgb: [255, 148, 62],
        glowAlpha: 0.24,
      },
      // Kolam Onsen + Lentera Bambu Hangat
      { gx: 25.0, gy: 9.8, gz: 8, cutR: 128, cutAlpha: 0.92, glowR: 114, glowRgb: [94, 234, 212], glowAlpha: 0.2 },
      { gx: 21.9, gy: 7.6, gz: 15, cutR: 62, cutAlpha: 0.85, glowR: 54, glowRgb: [254, 224, 130], glowAlpha: 0.16 },
      { gx: 28.0, gy: 12.1, gz: 15, cutR: 62, cutAlpha: 0.85, glowR: 54, glowRgb: [254, 224, 130], glowAlpha: 0.16 },
      // Halte Bus Hutan
      { gx: 17.0, gy: 23.6, gz: 20, cutR: 84, cutAlpha: 0.85, glowR: 72, glowRgb: [134, 239, 172], glowAlpha: 0.15 },
      // Pendaran kristal cyan-ungu halus dari Celah Batu Gua Rahasia di pojok kiri atas!
      { gx: 5.1, gy: 5.6, gz: 9, cutR: 58, cutAlpha: 0.78, glowR: 48, glowRgb: [34, 211, 238], glowAlpha: 0.22 },
      ...(skyEffects ? skyEffects.getLightSources('forest') : []),
    ];
    // Setiap Kunang-Kunang malam ikut melubangi gelap lightmap dengan pendaran hijau-kuning lembut!
    for (const c of critters) {
      const pulseR = 26 + Math.sin(timeSec * 4.5 + c.gx) * 5;
      lights.push({
        gx: c.gx,
        gy: c.gy,
        gz: c.gz,
        cutR: pulseR,
        cutAlpha: 0.72,
        glowR: pulseR + 6,
        glowRgb: [190, 242, 100],
        glowAlpha: 0.24,
      });
    }
    renderTwoPassLightmap(ctx, camX, camY, viewW, viewH, atmosphere.darknessColor, lights);
  }
}
