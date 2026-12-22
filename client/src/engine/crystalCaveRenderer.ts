import {
  CAVE_CRYSTALS,
  CAVE_GRID_H,
  CAVE_GRID_W,
  CAVE_PROPS,
  CAVE_SEATS,
  CAVE_TORCHES,
  type CaveCrystalPillar,
} from '../config/crystalCaveLayout';
import { SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import type { GridBox } from '../types';
import { getChibiSpriteProvider } from './chibiSprite';
import { drawIsoBox, gridToIso, ISO_OUTLINE, isoToGrid } from './isoPrimitives';
import { getItemSpriteCanvas } from './itemSprite';
import { renderTwoPassLightmap, type LightSource } from './lightmap';
import type { ParticleSystem } from './particles';
import type { ClickMarker, RenderablePlayer } from './roomRenderer';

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
  shadowAlpha = 0.22
): void {
  drawIsoBox(ctx, { gx, gy, gz, dw, dd, dh, topColor, leftColor, rightColor, shadowAlpha });
}

const CRYSTAL_PALETTES: Record<
  CaveCrystalPillar['color'],
  { top: string; left: string; right: string; spark: string; rgb: [number, number, number] }
> = {
  cyan: { top: '#a5f3fc', left: '#22d3ee', right: '#0891b2', spark: '#ecfeff', rgb: [34, 211, 238] },
  purple: { top: '#f5d0fe', left: '#c084fc', right: '#7e22ce', spark: '#fae8ff', rgb: [192, 132, 252] },
  gold: { top: '#fef08a', left: '#facc15', right: '#ca8a04', spark: '#fefce8', rgb: [250, 204, 21] },
};

function drawGiantCrystal(
  ctx: CanvasRenderingContext2D,
  c: CaveCrystalPillar,
  timeSec: number
): void {
  const pal = CRYSTAL_PALETTES[c.color];
  const hMain = Math.round(24 * c.scale);
  const hSide = Math.round(14 * c.scale);
  // Batu alas gua gelap
  drawBox(ctx, c.gx - 0.55, c.gy - 0.55, 1.1, 1.1, 0, 4, '#475569', '#334155', '#1e293b', 0.28);
  // Pilar kristal utama (prisma berundak tinggi)
  drawBox(ctx, c.gx - 0.34, c.gy - 0.34, 0.68, 0.68, 3, hMain * 0.72, pal.top, pal.left, pal.right, 0);
  drawBox(ctx, c.gx - 0.2, c.gy - 0.2, 0.4, 0.4, 3 + hMain * 0.72, hMain * 0.28, pal.spark, pal.top, pal.left, 0);
  // 2 Kristal satelit kecil di sisi kanan & kiri
  drawBox(ctx, c.gx + 0.16, c.gy - 0.1, 0.36, 0.36, 3, hSide, pal.top, pal.left, pal.right, 0);
  drawBox(ctx, c.gx - 0.48, c.gy + 0.12, 0.32, 0.32, 3, hSide * 0.85, pal.top, pal.left, pal.right, 0);
  // Efek kilau bintang halus berkedip di puncak kristal
  const twinkle = Math.sin(timeSec * 3.4 + c.gx * 1.7);
  if (twinkle > 0.2) {
    const sp = gridToIso(c.gx, c.gy, 5 + hMain);
    ctx.fillStyle = pal.spark;
    ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 3, 2, 6);
    ctx.fillRect(Math.round(sp.x) - 3, Math.round(sp.y) - 1, 6, 2);
  }
}

/**
 * Render zona Gua Kristal Rahasia (`crystal_cave`, 28×24 full-bleed gua batu estetik):
 * Kristal raksasa cyan, ungu, & emas bercahaya warna-warni (2-Pass Lightmap),
 * Kolam Bawah Tanah spesies bercahaya, & Markas Rahasia Geng Ber-8 (Meja Bundar + 8 Kursi Kristal + Obor)!
 */
export function renderCrystalCaveWorldFrame(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  players: RenderablePlayer[],
  selfId: string | null,
  fishingBiteIds: Set<string>,
  particles: ParticleSystem,
  highlightBox: { box: GridBox; color: string } | null,
  clickMarker: ClickMarker | null,
  nowMs: number
): void {
  const timeSec = nowMs / 1000;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d1020';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // =========================================================================
  // LAYER 1: LANTAI BATU GUA, KOLAM BAWAH TANAH, & KARPET MARKAS RAHASIA BER-8
  // =========================================================================
  const c0 = isoToGrid(camX - 48, camY - 48);
  const c1 = isoToGrid(camX + viewW + 48, camY - 48);
  const c2 = isoToGrid(camX + viewW + 48, camY + viewH + 48);
  const c3 = isoToGrid(camX - 48, camY + viewH + 48);
  const minGx = Math.max(-2, Math.floor(Math.min(c0.gx, c1.gx, c2.gx, c3.gx)) - 1);
  const maxGx = Math.min(CAVE_GRID_W + 2, Math.ceil(Math.max(c0.gx, c1.gx, c2.gx, c3.gx)) + 1);
  const minGy = Math.max(-2, Math.floor(Math.min(c0.gy, c1.gy, c2.gy, c3.gy)) - 1);
  const maxGy = Math.min(CAVE_GRID_H + 2, Math.ceil(Math.max(c0.gy, c1.gy, c2.gy, c3.gy)) + 1);

  const pool = CAVE_PROPS.undergroundPool.waterBounds;

  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gy = minGy; gy <= maxGy; gy++) {
      const checker = (gx + gy) & 1;
      const inCavern = gx >= 4 && gx <= 24 && gy >= 5 && gy <= 20;
      if (!inCavern) {
        // Dinding tebing batu gua penuh di luar batas agar 0% void hitam!
        drawDiamond(ctx, gx, gy, 1, 1, 0, checker ? '#191d32' : '#14182a', null);
      } else if (gx >= pool.minX && gx < pool.maxX && gy >= pool.minY && gy < pool.maxY) {
        // Air Kolam Bawah Tanah bercahaya cyan-nila mistis!
        const shimmer = Math.sin(timeSec * 2.6 + gx * 0.7 + gy * 0.9) > 0.3;
        const wCol = shimmer ? '#0891b2' : checker ? '#0e7490' : '#155e75';
        drawDiamond(ctx, gx, gy, 1, 1, -2.8, wCol, 'rgba(103, 232, 249, 0.25)');
      } else {
        const inHQ = gx >= 16 && gx <= 22 && gy >= 9 && gy <= 15;
        const fill = inHQ
          ? checker
            ? '#47364e'
            : '#3d2d45'
          : checker
            ? '#2b314a'
            : '#252a40';
        drawDiamond(ctx, gx, gy, 1, 1, 0, fill, 'rgba(12, 14, 28, 0.28)');
      }
    }
  }

  // Spesies bercahaya berenang pelan di dalam Kolam Bawah Tanah (Ikan Kristal & Axolotl!)
  for (let i = 0; i < 4; i++) {
    const ang = timeSec * (0.65 + i * 0.14) + i * 1.65;
    const fx = 8.8 + Math.cos(ang) * 1.45;
    const fy = 12.8 + Math.sin(ang) * 1.2;
    const fp = gridToIso(fx, fy, -2.4);
    ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#f9a8d4';
    ctx.fillRect(Math.round(fp.x) - 2, Math.round(fp.y) - 1, 5, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(fp.x), Math.round(fp.y) - 1, 1, 1);
  }

  // Karpet bundar hangat di lantai Markas Rahasia Geng Ber-8!
  const hqCenter = gridToIso(CAVE_PROPS.roundTable.cx, CAVE_PROPS.roundTable.cy, 0.35);
  ctx.save();
  ctx.fillStyle = 'rgba(124, 58, 237, 0.38)';
  ctx.beginPath();
  ctx.ellipse(hqCenter.x, hqCenter.y, 46, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Portal Pad Terowongan Keluar Selatan
  const ePad = CAVE_PROPS.exitPortal.portalPad;
  const pulse = 0.24 + (Math.sin(timeSec * 3.2) + 1) * 0.1;
  drawDiamond(
    ctx,
    ePad.minX,
    ePad.minY,
    ePad.maxX - ePad.minX,
    ePad.maxY - ePad.minY,
    0.35,
    `rgba(34, 211, 238, ${pulse.toFixed(2)})`,
    '#67e8f9'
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
      'rgba(103, 232, 249, 0.24)',
      highlightBox.color
    );
  }

  if (clickMarker) {
    const age = (nowMs - clickMarker.createdAt) / 550;
    if (age < 1) {
      const mPt = gridToIso(clickMarker.gx, clickMarker.gy, 0.8);
      ctx.strokeStyle = `rgba(103, 232, 249, ${(1 - age).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(mPt.x, mPt.y, 4 + age * 8, 2 + age * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // =========================================================================
  // LAYER 2: 8 KURSI KRISTAL AUTO-SIT (SELALU DI BAWAH KARAKTER YANG DUDUK!)
  // =========================================================================
  const seatPal = ['#38bdf8', '#c084fc', '#facc15', '#2dd4bf'];
  CAVE_SEATS.forEach((s, idx) => {
    const col = seatPal[idx % seatPal.length];
    drawBox(ctx, s.seat.gx - 0.34, s.seat.gy - 0.34, 0.68, 0.68, 0, 4.5, col, '#475569', '#1e293b', 0.18);
  });

  // =========================================================================
  // LAYER 3: Y-SORTED STANDING OBJECTS (Meja Bundar, Kristal Raksasa, Obor, Terowongan, Pemain)
  // =========================================================================
  interface DrawItem {
    depthKey: number;
    tieBreak: number;
    draw: () => void;
  }
  const drawList: DrawItem[] = [];

  // Dinding batu belakang gua (perimeter atas agar suasana gua dalam terasa nyata!)
  for (let wx = 4; wx <= 23; wx += 2) {
    const depth = wx + 5.2;
    drawList.push({
      depthKey: depth,
      tieBreak: 1,
      draw: () => {
        drawBox(ctx, wx, 4.2, 2.0, 1.1, 0, 26 + ((wx * 7) % 8), '#334155', '#1e293b', '#0f172a', 0.2);
      },
    });
  }

  // Terowongan Keluar Gua Selatan
  drawList.push({
    depthKey: 14.0 + 20.6,
    tieBreak: 3,
    draw: () => {
      const f = CAVE_PROPS.exitPortal.footprint;
      drawBox(ctx, f.minX, f.minY, 0.65, 0.9, 0, 22, '#475569', '#334155', '#1e293b', 0.2);
      drawBox(ctx, f.maxX - 0.65, f.minY, 0.65, 0.9, 0, 22, '#475569', '#334155', '#1e293b', 0.2);
      drawBox(ctx, f.minX - 0.1, f.minY, f.maxX - f.minX + 0.2, 0.95, 21, 5, '#64748b', '#475569', '#334155', 0.1);
      const sp = gridToIso(14.0, f.minY + 0.4, 29);
      ctx.fillStyle = '#083344';
      ctx.fillRect(Math.round(sp.x) - 24, Math.round(sp.y) - 6, 48, 10);
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('KELUAR GUA', Math.round(sp.x), Math.round(sp.y) + 1);
    },
  });

  // Meja Bundar Rahasia Markas Geng Ber-8 + Kristal Holo-Peta di tengah meja!
  const rt = CAVE_PROPS.roundTable;
  drawList.push({
    depthKey: rt.cx + rt.cy + 0.2,
    tieBreak: 3,
    draw: () => {
      drawBox(ctx, rt.cx - 0.55, rt.cy - 0.55, 1.1, 1.1, 0, 8, '#6b4226', '#52301a', '#3d2211', 0.24);
      drawBox(ctx, rt.cx - 0.92, rt.cy - 0.92, 1.84, 1.84, 8, 3, '#a16207', '#854d0e', '#713f12', 0.1);
      // Kristal hias bercahaya melayang pelan di tengah Meja Bundar Rahasia!
      const levZ = 14 + Math.sin(timeSec * 2.8) * 2.0;
      const cp = gridToIso(rt.cx, rt.cy, levZ);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(Math.round(cp.x), Math.round(cp.y) - 6);
      ctx.lineTo(Math.round(cp.x) + 4, Math.round(cp.y));
      ctx.lineTo(Math.round(cp.x), Math.round(cp.y) + 5);
      ctx.lineTo(Math.round(cp.x) - 4, Math.round(cp.y));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ISO_OUTLINE;
      ctx.lineWidth = 1;
      ctx.stroke();
    },
  });

  // 4 Obor Hangat Markas Rahasia Geng Ber-8
  for (const [tx, ty] of CAVE_TORCHES) {
    drawList.push({
      depthKey: tx + ty,
      tieBreak: 2,
      draw: () => {
        drawBox(ctx, tx - 0.14, ty - 0.14, 0.28, 0.28, 0, 17, '#78350f', '#5c280a', '#451a03', 0.18);
        const fp = gridToIso(tx, ty, 19);
        const flick = Math.sin(timeSec * 13 + tx) * 1.3;
        ctx.fillStyle = '#f97316';
        ctx.fillRect(Math.round(fp.x) - 3, Math.round(fp.y) - 5 - flick, 6, 6 + flick);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(fp.x) - 1, Math.round(fp.y) - 3 - flick * 0.5, 3, 4);
      },
    });
  }

  // 7 Pilar Kristal Raksasa Cyan, Ungu, & Emas!
  for (const crys of CAVE_CRYSTALS) {
    drawList.push({
      depthKey: crys.gx + crys.gy + 0.3,
      tieBreak: 3,
      draw: () => drawGiantCrystal(ctx, crys, timeSec),
    });
  }

  // Karakter Pemain di dalam Gua Kristal Rahasia (termasuk duduk di 8 Kursi Kristal & Mancing!)
  const provider = getChibiSpriteProvider();
  for (const p of players) {
    const seated = Boolean(p.seatId);
    // Depth sorting presisi di sekitar Meja Bundar Rahasia (kursi belakang di belakang meja, depan di depan!)
    const seatDepthOffset = seated ? 0.18 : 0.08;
    drawList.push({
      depthKey: p.renderGx + p.renderGy + seatDepthOffset,
      tieBreak: 4,
      draw: () => {
        const foot = gridToIso(p.renderGx, p.renderGy, 0);
        const spritePos = gridToIso(p.renderGx, p.renderGy, p.z);
        const bounce = p.isSpeaking ? Math.round(Math.sin(timeSec * 14) * 1.6) : 0;
        p.speakBouncePx = bounce - p.z;
        const shakeX = p.pokeShakeUntil > nowMs ? Math.round(Math.sin(timeSec * 55) * 2) : 0;

        const sh = Math.max(0.55, 1 - p.z / 30);
        ctx.fillStyle = `rgba(5, 6, 18, ${(0.45 * sh).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y + 1, 7.5 * sh, 3.8 * sh, 0, 0, Math.PI * 2);
        ctx.fill();

        if (p.id === selfId) {
          ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y, 8, 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        const frame = Math.floor(p.animTime * (p.state === 'walk' ? 7 : 2.5));
        const sprite = provider.getFrame(p.avatar, p.state, p.direction, frame);
        ctx.drawImage(
          sprite,
          Math.round(spritePos.x - SPRITE_WIDTH / 2 + shakeX),
          Math.round(spritePos.y - SPRITE_HEIGHT + 3 + bounce)
        );

        // Joran & pelampung pancing bercahaya di Kolam Bawah Tanah!
        if (p.state === 'fishing' && p.fishingBobber) {
          const handX = Math.round(spritePos.x + (p.direction === 'down_right' ? 6 : -6));
          const handY = Math.round(spritePos.y - 12);
          const tipX = handX + (p.direction === 'down_right' ? 12 : -12);
          const tipY = handY - 12;
          const bobPt = gridToIso(p.fishingBobber.gx, p.fishingBobber.gy, -2.5);
          const biting = fishingBiteIds.has(p.id);
          const bobY = Math.round(bobPt.y + (biting ? 3 : Math.sin(timeSec * 4.5) * 1.2));

          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(165, 243, 252, 0.8)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(Math.round(bobPt.x), bobY);
          ctx.stroke();

          ctx.fillStyle = biting ? '#facc15' : '#22d3ee';
          ctx.fillRect(Math.round(bobPt.x) - 2, bobY - 2, 4, 4);
          if (biting) {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('!', Math.round(spritePos.x), Math.round(spritePos.y - 34));
          }
        }

        if (p.heldItem && p.state !== 'fishing') {
          const ic = getItemSpriteCanvas(p.heldItem);
          const ox = p.direction === 'down_left' || p.direction === 'up_left' ? -12 : 4;
          ctx.drawImage(ic, Math.round(spritePos.x + ox), Math.round(spritePos.y - 17 + bounce), 11, 11);
        }
      },
    });
  }

  drawList.sort((a, b) => a.depthKey - b.depthKey || a.tieBreak - b.tieBreak);
  for (const item of drawList) item.draw();

  // Partikel serbuk kristal melayang pelan di udara gua!
  for (let i = 0; i < 14; i++) {
    const mx = 5.5 + ((i * 4.3 + Math.sin(timeSec * 0.4 + i) * 1.2) % 18);
    const my = 6.5 + ((i * 3.1 + Math.cos(timeSec * 0.35 + i) * 1.0) % 12);
    const mz = 8 + ((timeSec * 4 + i * 5) % 24);
    const pt = gridToIso(mx, my, mz);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(103,232,249,0.75)' : i % 3 === 1 ? 'rgba(216,180,254,0.75)' : 'rgba(254,240,138,0.75)';
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
  }

  particles.renderParticles(ctx);
  ctx.restore();

  // =========================================================================
  // LAYER 4: 2-PASS CAVERN LIGHTMAP (Kristal Cyan/Ungu/Emas + Obor Hangat Markas!)
  // =========================================================================
  const lights: LightSource[] = [
    // 7 Kristal Raksasa (warna cyan, ungu, & emas berdenyut pelan!)
    ...CAVE_CRYSTALS.map((c, idx) => {
      const pulseR = 1 + Math.sin(timeSec * 2.2 + idx * 1.1) * 0.08;
      return {
        gx: c.gx,
        gy: c.gy,
        gz: 14,
        cutR: 110 * c.scale * pulseR,
        cutAlpha: 0.92,
        glowR: 98 * c.scale * pulseR,
        glowRgb: CRYSTAL_PALETTES[c.color].rgb,
        glowAlpha: 0.26,
      };
    }),
    // Pendaran Kolam Bawah Tanah cyan-biru
    { gx: 8.8, gy: 12.8, gz: 2, cutR: 124, cutAlpha: 0.9, glowR: 112, glowRgb: [34, 211, 238], glowAlpha: 0.24 },
    // Kristal tengah Meja Bundar Rahasia
    { gx: rt.cx, gy: rt.cy, gz: 14, cutR: 105, cutAlpha: 0.92, glowR: 92, glowRgb: [103, 232, 249], glowAlpha: 0.22 },
    // 4 Obor Hangat Markas Geng Ber-8
    ...CAVE_TORCHES.map(([tx, ty], idx) => {
      const flick = Math.sin(timeSec * 10 + idx * 1.7) * 5;
      return {
        gx: tx,
        gy: ty,
        gz: 18,
        cutR: 96 + flick,
        cutAlpha: 0.94,
        glowR: 84 + flick,
        glowRgb: [255, 162, 74] as [number, number, number],
        glowAlpha: 0.24,
      };
    }),
    // Terowongan Keluar Selatan
    { gx: 14.0, gy: 19.2, gz: 16, cutR: 86, cutAlpha: 0.85, glowR: 74, glowRgb: [56, 189, 248], glowAlpha: 0.16 },
  ];

  renderTwoPassLightmap(ctx, camX, camY, viewW, viewH, 'rgba(7, 8, 22, 0.72)', lights);
}
