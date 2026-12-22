import type { ClickableSpot, Direction, GridBox } from '../types';

export const CAVE_GRID_W = 28;
export const CAVE_GRID_H = 24;

export const CAVE_SPAWN = { gx: 14.0, gy: 17.8, direction: 'up_right' as Direction };

export const CAVE_PROPS = {
  exitPortal: {
    // Terowongan Keluar Selatan -> kembali ke Hutan / Jalan
    footprint: { minX: 12.6, maxX: 15.4, minY: 19.6, maxY: 20.6 } as GridBox,
    portalPad: { minX: 12.9, maxX: 15.1, minY: 18.6, maxY: 19.5 } as GridBox,
    interactSpot: { gx: 14.0, gy: 18.2, direction: 'down_right' as Direction },
    promptAnchor: { gx: 14.0, gy: 19.9, gz: 32 },
    interactRadius: 2.1,
  },
  undergroundPool: {
    // Kolam Bawah Tanah Misterius (bisa mancing dari SEMUA 4 sisi!)
    waterBounds: { minX: 6.4, maxX: 11.2, minY: 10.6, maxY: 15.0 } as GridBox,
    promptAnchor: { gx: 8.8, gy: 12.8, gz: 16 },
  },
  roundTable: {
    // Meja Bundar Rahasia di tengah Markas Geng Ber-8
    cx: 19.2,
    cy: 12.2,
    footprint: { minX: 18.25, maxX: 20.15, minY: 11.25, maxY: 13.15 } as GridBox,
  },
};

export interface CaveCrystalPillar {
  gx: number;
  gy: number;
  color: 'cyan' | 'purple' | 'gold';
  scale: number;
}

export const CAVE_CRYSTALS: CaveCrystalPillar[] = [
  { gx: 5.2, gy: 6.2, color: 'cyan', scale: 1.2 },
  { gx: 11.6, gy: 5.8, color: 'purple', scale: 1.15 },
  { gx: 17.5, gy: 5.8, color: 'gold', scale: 1.1 },
  { gx: 22.8, gy: 6.4, color: 'cyan', scale: 1.25 },
  { gx: 5.0, gy: 17.4, color: 'purple', scale: 1.15 },
  { gx: 23.0, gy: 17.2, color: 'gold', scale: 1.2 },
  { gx: 13.8, gy: 9.2, color: 'cyan', scale: 0.9 },
];

export const CAVE_TORCHES: Array<[number, number]> = [
  [16.0, 8.8],
  [22.4, 8.8],
  [16.0, 15.6],
  [22.4, 15.6],
];

export const CAVE_OBSTACLES: GridBox[] = [
  CAVE_PROPS.exitPortal.footprint,
  CAVE_PROPS.undergroundPool.waterBounds,
  CAVE_PROPS.roundTable.footprint,
  ...CAVE_CRYSTALS.map((c) => ({
    minX: c.gx - 0.55,
    maxX: c.gx + 0.55,
    minY: c.gy - 0.55,
    maxY: c.gy + 0.55,
  })),
];

// 8 Kursi Kristal Auto-Sit melingkari Meja Bundar Rahasia Markas Geng Ber-8!
const CHAIR_RING_RADIUS = 1.65;
export const CAVE_SEATS: ClickableSpot[] = Array.from({ length: 8 }, (_, idx) => {
  const angle = (idx * Math.PI * 2) / 8 - Math.PI / 2;
  const cx = CAVE_PROPS.roundTable.cx;
  const cy = CAVE_PROPS.roundTable.cy;
  const gx = Math.round((cx + Math.cos(angle) * CHAIR_RING_RADIUS) * 100) / 100;
  const gy = Math.round((cy + Math.sin(angle) * CHAIR_RING_RADIUS) * 100) / 100;
  const ex = Math.round((cx + Math.cos(angle) * (CHAIR_RING_RADIUS + 0.95)) * 100) / 100;
  const ey = Math.round((cy + Math.sin(angle) * (CHAIR_RING_RADIUS + 0.95)) * 100) / 100;
  // Menghadap ke tengah Meja Bundar Rahasia!
  const dx = cx - gx;
  const dy = cy - gy;
  const direction: Direction =
    dy >= 0 ? (dx >= 0 ? 'down_right' : 'down_left') : dx >= 0 ? 'up_right' : 'up_left';

  return {
    id: `cave_chair_${idx}`,
    label: `Kursi Kristal #${idx + 1}`,
    footprint: { minX: gx - 0.42, maxX: gx + 0.42, minY: gy - 0.42, maxY: gy + 0.42 },
    seat: { gx, gy, direction },
    exitSpot: { gx: ex, gy: ey },
    mode: 'mode_chat' as const,
  };
});

export const CAVE_SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  CAVE_SEATS.map((s) => [s.id, s])
);

export function isInCaveExitPortalPad(gx: number, gy: number): boolean {
  const p = CAVE_PROPS.exitPortal.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isCaveBlockedGrid(gx: number, gy: number): boolean {
  if (gx < 4.4 || gx > 23.8 || gy < 5.6 || gy > 19.6) return true;
  const pad = 0.22;
  for (const b of CAVE_OBSTACLES) {
    if (gx >= b.minX - pad && gx <= b.maxX + pad && gy >= b.minY - pad && gy <= b.maxY + pad) {
      return true;
    }
  }
  return false;
}

/** Cek apakah pemain berdiri di tepi Kolam Bawah Tanah (dari semua 4 sisi) untuk mancing spesies gua! */
export function getAdjacentCavePoolCast(
  gx: number,
  gy: number
): { direction: Direction; bobber: { gx: number; gy: number } } | null {
  const w = CAVE_PROPS.undergroundPool.waterBounds;
  const margin = 1.45;
  const nearX = gx >= w.minX - margin && gx <= w.maxX + margin;
  const nearY = gy >= w.minY - margin && gy <= w.maxY + margin;
  if (!nearX || !nearY) return null;
  // Jangan di dalam kotak air itu sendiri
  if (gx >= w.minX && gx <= w.maxX && gy >= w.minY && gy <= w.maxY) return null;

  const targetX = Math.max(w.minX + 0.8, Math.min(w.maxX - 0.8, gx));
  const targetY = Math.max(w.minY + 0.8, Math.min(w.maxY - 0.8, gy));
  const dx = targetX - gx;
  const dy = targetY - gy;
  const direction: Direction =
    dy >= 0 ? (dx >= 0 ? 'down_right' : 'down_left') : dx >= 0 ? 'up_right' : 'up_left';
  return {
    direction,
    bobber: {
      gx: Math.round(targetX * 10) / 10,
      gy: Math.round(targetY * 10) / 10,
    },
  };
}

export function getNearestCavePoolStandSpot(gx: number, gy: number): { gx: number; gy: number } {
  const w = CAVE_PROPS.undergroundPool.waterBounds;
  const cands = [
    { gx: Math.max(w.minX + 0.5, Math.min(w.maxX - 0.5, gx)), gy: w.minY - 0.8 },
    { gx: Math.max(w.minX + 0.5, Math.min(w.maxX - 0.5, gx)), gy: w.maxY + 0.8 },
    { gx: w.maxX + 0.8, gy: Math.max(w.minY + 0.5, Math.min(w.maxY - 0.5, gy)) },
    { gx: w.minX - 0.8, gy: Math.max(w.minY + 0.5, Math.min(w.maxY - 0.5, gy)) },
  ].filter((c) => !isCaveBlockedGrid(c.gx, c.gy));

  if (cands.length === 0) return { gx: 12.1, gy: 12.8 };
  cands.sort((a, b) => Math.hypot(a.gx - gx, a.gy - gy) - Math.hypot(b.gx - gx, b.gy - gy));
  return cands[0];
}

export function findCaveClickableSpotAtGrid(gx: number, gy: number): ClickableSpot | null {
  for (const s of CAVE_SEATS) {
    if (
      gx >= s.footprint.minX - 0.14 &&
      gx <= s.footprint.maxX + 0.14 &&
      gy >= s.footprint.minY - 0.14 &&
      gy <= s.footprint.maxY + 0.14
    ) {
      return s;
    }
  }
  return null;
}

export function findCaveAutoSitSpot(
  gx: number,
  gy: number,
  others: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  for (const spot of CAVE_SEATS) {
    const inside =
      gx >= spot.footprint.minX - 0.08 &&
      gx <= spot.footprint.maxX + 0.08 &&
      gy >= spot.footprint.minY - 0.08 &&
      gy <= spot.footprint.maxY + 0.08;
    if (!inside) continue;
    const occupied = others.some(
      (o) => o.seatId === spot.id || Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.5
    );
    if (!occupied) return spot;
  }
  return null;
}

export function findCaveSeatExitTile(
  spot: ClickableSpot | null | undefined,
  curGx: number,
  curGy: number
): { gx: number; gy: number } {
  if (spot?.exitSpot && !isCaveBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return { ...spot.exitSpot };
  }
  return { gx: Math.max(12.2, Math.min(22.5, curGx)), gy: Math.min(18.0, curGy + 1.1) };
}

export function findCaveAStarPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number
): Array<{ gx: number; gy: number }> {
  const step = 0.5;
  const cols = Math.ceil(CAVE_GRID_W / step);
  const rows = Math.ceil(CAVE_GRID_H / step);
  const toNode = (g: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(g / step)));
  const sX = toNode(startGx, cols);
  const sY = toNode(startGy, rows);
  let gX = toNode(goalGx, cols);
  let gY = toNode(goalGy, rows);

  const blocked = (nx: number, ny: number) => isCaveBlockedGrid(nx * step, ny * step);
  if (blocked(gX, gY)) {
    let found = false;
    for (let r = 1; r <= 6 && !found; r++) {
      for (let dx = -r; dx <= r && !found; dx++) {
        for (let dy = -r; dy <= r && !found; dy++) {
          const cx = gX + dx;
          const cy = gY + dy;
          if (cx >= 0 && cx < cols && cy >= 0 && cy < rows && !blocked(cx, cy)) {
            gX = cx;
            gY = cy;
            found = true;
          }
        }
      }
    }
    if (!found) return [];
  }

  const key = (x: number, y: number) => y * cols + x;
  const startK = key(sX, sY);
  const goalK = key(gX, gY);
  if (startK === goalK) return [{ gx: gX * step, gy: gY * step }];

  const open: number[] = [startK];
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startK, 0]]);
  const fScore = new Map<number, number>([[startK, Math.hypot(gX - sX, gY - sY)]]);
  const closed = new Set<number>();
  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ];

  let iters = 0;
  while (open.length > 0 && iters++ < 1800) {
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }
    const cur = open.splice(bestIdx, 1)[0];
    if (cur === goalK) {
      const pts: Array<{ gx: number; gy: number }> = [];
      let k: number | undefined = cur;
      while (k !== undefined && k !== startK) {
        pts.push({ gx: (k % cols) * step, gy: Math.floor(k / cols) * step });
        k = cameFrom.get(k);
      }
      pts.reverse();
      return pts;
    }
    closed.add(cur);
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    const curG = gScore.get(cur) ?? Infinity;

    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const nk = key(nx, ny);
      if (closed.has(nk) || blocked(nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (blocked(cx + dx, cy) || blocked(cx, cy + dy))) continue;
      const tent = curG + cost;
      if (tent < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, cur);
        gScore.set(nk, tent);
        fScore.set(nk, tent + Math.hypot(gX - nx, gY - ny));
        if (!open.includes(nk)) open.push(nk);
      }
    }
  }
  return [];
}
