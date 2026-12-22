import {
  BAND_INSTRUMENTS,
  getBandInstrumentFromSeatId,
  RACE_TRACKS,
} from '../config/minigameConfig';
import type { ClickableSpot, GridBox, RaceTrackId } from '../types';
import {
  drawIsoBox,
  fillCrispPolygon,
  gridToIso,
  ISO_OUTLINE,
  strokeCrispPolygon,
} from './isoPrimitives';

export interface ActiveRaceOverlay {
  nextCheckpointIndex: number; // 0..7
  selfGx: number;
  selfGy: number;
}

function drawFloorPoly(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  dw: number,
  dd: number,
  gz: number,
  fill: string,
  stroke?: string
) {
  const poly = [
    gridToIso(gx, gy, gz),
    gridToIso(gx + dw, gy, gz),
    gridToIso(gx + dw, gy + dd, gz),
    gridToIso(gx, gy + dd, gz),
  ];
  fillCrispPolygon(ctx, poly, fill);
  if (stroke) strokeCrispPolygon(ctx, poly, stroke);
}

/** Gambar lantai panggung musik kayu hangat + strip lampu neon tepi */
export function drawBandStageFloor(
  ctx: CanvasRenderingContext2D,
  bounds: GridBox,
  timeSec: number,
  label = 'JAM STAGE'
): void {
  const dw = bounds.maxX - bounds.minX;
  const dd = bounds.maxY - bounds.minY;
  // Panggung kayu terangkat 2.5px
  drawIsoBox(ctx, {
    gx: bounds.minX,
    gy: bounds.minY,
    gz: 0,
    dw,
    dd,
    dh: 2.8,
    topColor: '#6d3f28',
    leftColor: '#4c2919',
    rightColor: '#361c10',
    shadowAlpha: 0.24,
  });
  // Karpet panggung ungu-merah cozy di atas panggung
  drawFloorPoly(
    ctx,
    bounds.minX + 0.22,
    bounds.minY + 0.18,
    dw - 0.44,
    dd - 0.36,
    3.0,
    '#3b234a',
    '#f472b6'
  );
  // Lampu LED tepi panggung berkedip warna-warni
  const cols = ['#f472b6', '#38bdf8', '#fde047', '#4ade80', '#fb923c'];
  for (let i = 0; i < 6; i++) {
    const lx = bounds.minX + 0.4 + (dw - 0.8) * (i / 5);
    const pt = gridToIso(lx, bounds.maxY + 0.02, 2.2);
    const col = cols[(i + Math.floor(timeSec * 3)) % cols.length];
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(pt.x) - 1, Math.round(pt.y) - 1, 2, 2);
  }
  const lbl = gridToIso((bounds.minX + bounds.maxX) / 2, bounds.minY - 0.08, 4);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(Math.round(lbl.x) - 20, Math.round(lbl.y) - 6, 40, 8);
  ctx.fillStyle = '#f9a8d4';
  ctx.font = 'bold 5.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, Math.round(lbl.x), Math.round(lbl.y));
}

/**
 * Gambar 5 Alat Musik Auto-Sit di Layer 2 (tepat di bawah karakter yang duduk,
 * sehingga pemain selalu tampil jelas bermain di alat musiknya!).
 */
export function drawBandInstrumentSpot(
  ctx: CanvasRenderingContext2D,
  spot: ClickableSpot,
  timeSec: number
): void {
  const inst = getBandInstrumentFromSeatId(spot.id);
  if (!inst) return;
  const meta = BAND_INSTRUMENTS[inst];
  const gx = spot.seat.gx;
  const gy = spot.seat.gy;
  const pulse = Math.sin(timeSec * 4 + gx) * 0.4;

  // Dudukan stool/mat panggung + warna instrumen
  drawIsoBox(ctx, {
    gx: gx - 0.3,
    gy: gy - 0.3,
    gz: 2.8,
    dw: 0.6,
    dd: 0.6,
    dh: 3.2,
    topColor: '#334155',
    leftColor: '#1e293b',
    rightColor: '#0f172a',
    shadowAlpha: 0.14,
  });

  const pt = gridToIso(gx, gy, 7 + pulse);
  const px = Math.round(pt.x);
  const py = Math.round(pt.y);

  if (inst === 'guitar') {
    // Gitar elektrik oranye-kuning di stand kecil
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(px - 6, py - 2, 7, 5);
    ctx.fillRect(px, py - 7, 3, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(px - 5, py - 1, 5, 3);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(px + 1, py - 6, 1, 5);
  } else if (inst === 'keyboard') {
    // Keyboard synthesizer hitam-putih di depan kursi!
    drawIsoBox(ctx, {
      gx: gx - 0.38,
      gy: gy + 0.12,
      gz: 3,
      dw: 0.76,
      dd: 0.28,
      dh: 6.5,
      topColor: '#f8fafc',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
      shadowAlpha: 0.12,
    });
    const kp = gridToIso(gx, gy + 0.26, 9.8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(Math.round(kp.x) - 4, Math.round(kp.y) - 1, 2, 1);
    ctx.fillRect(Math.round(kp.x) - 1, Math.round(kp.y) - 1, 2, 1);
    ctx.fillRect(Math.round(kp.x) + 2, Math.round(kp.y) - 1, 2, 1);
  } else if (inst === 'drums') {
    // Drum Kit 3-piece merah + simbal emas berkilau!
    drawIsoBox(ctx, {
      gx: gx - 0.28,
      gy: gy + 0.12,
      gz: 2.8,
      dw: 0.56,
      dd: 0.4,
      dh: 5.5,
      topColor: '#f8fafc',
      leftColor: '#ef4444',
      rightColor: '#b91c1c',
      shadowAlpha: 0.15,
    });
    const cymL = gridToIso(gx - 0.36, gy + 0.1, 12);
    const cymR = gridToIso(gx + 0.36, gy + 0.1, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(Math.round(cymL.x) - 3, Math.round(cymL.y) - 1, 6, 2);
    ctx.fillRect(Math.round(cymR.x) - 3, Math.round(cymR.y) - 1, 6, 2);
  } else if (inst === 'bass') {
    // Bass elektrik ungu + mini amplifier hitam
    drawIsoBox(ctx, {
      gx: gx - 0.42,
      gy: gy - 0.34,
      gz: 2.8,
      dw: 0.38,
      dd: 0.34,
      dh: 7,
      topColor: '#334155',
      leftColor: '#1e293b',
      rightColor: '#0f172a',
      shadowAlpha: 0.12,
    });
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(px + 1, py - 2, 6, 4);
    ctx.fillRect(px + 2, py - 8, 2, 7);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(px + 2, py - 1, 4, 2);
  } else {
    // Sepasang Marakas kuning-merah ceria!
    ctx.fillStyle = ISO_OUTLINE;
    ctx.fillRect(px - 5, py - 4, 4, 4);
    ctx.fillRect(px + 1, py - 4, 4, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(px - 4, py - 3, 2, 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(px + 2, py - 3, 2, 2);
  }

  // Titik indikator warna instrumen
  ctx.fillStyle = meta.color;
  ctx.fillRect(px - 1, py + 3, 2, 1);
}

/** Gambar Garis Start/Finish catur hitam-putih + Papan Leaderboard Sirkuit Balap Skuter */
export function drawRaceStartLineFloor(ctx: CanvasRenderingContext2D, trackId: RaceTrackId): void {
  if (trackId === 'street') {
    // Garis Start/Finish catur hitam-putih melintang di Boulevard (gx: 17.5..18.5, gy: 13.1..17.3)
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 2; col++) {
        const isWhite = (row + col) % 2 === 0;
        drawFloorPoly(
          ctx,
          17.55 + col * 0.45,
          13.15 + row * 0.51,
          0.45,
          0.51,
          0.3,
          isWhite ? '#f8fafc' : '#18181b'
        );
      }
    }
  } else {
    // Garis Start/Finish catur di Pantai (gx: 13.9..14.9, gy: 7.4..9.9)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 2; col++) {
        const isWhite = (row + col) % 2 === 0;
        drawFloorPoly(
          ctx,
          13.95 + col * 0.45,
          7.4 + row * 0.48,
          0.45,
          0.48,
          0.35,
          isWhite ? '#f8fafc' : '#18181b'
        );
      }
    }
  }
}

export function drawRaceLeaderboardProp(
  ctx: CanvasRenderingContext2D,
  boardFootprint: GridBox,
  timeSec: number,
  title = 'BALAP SKUTER 🏁'
): void {
  const cx = (boardFootprint.minX + boardFootprint.maxX) / 2;
  const cy = (boardFootprint.minY + boardFootprint.maxY) / 2;
  // 2 Tiang papan + papan leaderboard biru gelap dengan bingkai kuning
  drawIsoBox(ctx, {
    gx: boardFootprint.minX + 0.12,
    gy: cy - 0.1,
    gz: 0,
    dw: 0.18,
    dd: 0.18,
    dh: 22,
    topColor: '#94a3b8',
    leftColor: '#64748b',
    rightColor: '#334155',
    shadowAlpha: 0.18,
  });
  drawIsoBox(ctx, {
    gx: boardFootprint.maxX - 0.3,
    gy: cy - 0.1,
    gz: 0,
    dw: 0.18,
    dd: 0.18,
    dh: 22,
    topColor: '#94a3b8',
    leftColor: '#64748b',
    rightColor: '#334155',
    shadowAlpha: 0.18,
  });
  drawIsoBox(ctx, {
    gx: boardFootprint.minX,
    gy: boardFootprint.minY,
    gz: 12,
    dw: boardFootprint.maxX - boardFootprint.minX,
    dd: boardFootprint.maxY - boardFootprint.minY,
    dh: 13,
    topColor: '#facc15',
    leftColor: '#1e293b',
    rightColor: '#0f172a',
    shadowAlpha: 0.1,
  });
  const sp = gridToIso(cx, boardFootprint.maxY + 0.05, 27);
  const blink = Math.floor(timeSec * 3) % 2 === 0;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(Math.round(sp.x) - 27, Math.round(sp.y) - 6, 54, 9);
  ctx.fillStyle = blink ? '#fde047' : '#38bdf8';
  ctx.font = 'bold 5.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, Math.round(sp.x), Math.round(sp.y) + 1);
}

/**
 * Render 8 Checkpoint Lingkaran Cahaya + Panah Penunjuk Arah melingkari karakter pembalap!
 * Dipanggil di Layer 1 (cincin tanah) & Layer 4 (panah + beacon aktif)!
 */
export function drawActiveRaceCheckpointsAndArrow(
  ctx: CanvasRenderingContext2D,
  trackId: RaceTrackId,
  overlay: ActiveRaceOverlay,
  timeSec: number
): void {
  const track = RACE_TRACKS[trackId];
  const cps = track.checkpoints;
  const activeIdx = Math.max(0, Math.min(cps.length - 1, overlay.nextCheckpointIndex));

  // 1. Gambar preview halus semua checkpoint berikutnya + cincin bercahaya besar untuk target aktif!
  for (let i = activeIdx; i < cps.length; i++) {
    const cp = cps[i];
    const isNext = i === activeIdx;
    const isFinish = i === cps.length - 1;
    const pt = gridToIso(cp.gx, cp.gy, 1.2);
    const pulse = Math.sin(timeSec * 6.5) * 3.0;

    ctx.save();
    if (isNext) {
      // Lingkaran cahaya ganda + pilar cahaya ke atas!
      const rx = 20 + pulse;
      const ry = 10 + pulse * 0.5;
      ctx.fillStyle = isFinish ? 'rgba(250, 204, 21, 0.24)' : 'rgba(56, 189, 248, 0.24)';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isFinish ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, rx * 0.65, ry * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Label melayang CP # / FINISH di atas cincin
      const labelY = Math.round(pt.y - 26 + Math.sin(timeSec * 5) * 2.5);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(Math.round(pt.x) - 18, labelY - 7, 36, 10);
      ctx.fillStyle = isFinish ? '#fde047' : '#7dd3fc';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isFinish ? 'FINISH!' : `CP ${i + 1}/8`, Math.round(pt.x), labelY + 1);
    } else if (i === activeIdx + 1) {
      // Pratinjau redup checkpoint setelah ini agar pemain siap belok!
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Panah penunjuk arah emas di sekitar kaki karakter mengarah ke checkpoint berikutnya!
  const target = cps[activeIdx];
  const selfIso = gridToIso(overlay.selfGx, overlay.selfGy, 4);
  const tgtIso = gridToIso(target.gx, target.gy, 4);
  const ang = Math.atan2(tgtIso.y - selfIso.y, tgtIso.x - selfIso.x);
  const distIso = Math.hypot(tgtIso.x - selfIso.x, tgtIso.y - selfIso.y);
  if (distIso > 16) {
    const orbitX = selfIso.x + Math.cos(ang) * 20;
    const orbitY = selfIso.y + Math.sin(ang) * 12;
    ctx.save();
    ctx.translate(orbitX, orbitY);
    ctx.rotate(ang);
    ctx.fillStyle = ISO_OUTLINE;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = activeIdx === cps.length - 1 ? '#fde047' : '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-3, -3.5);
    ctx.lineTo(-1.2, 0);
    ctx.lineTo(-3, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
