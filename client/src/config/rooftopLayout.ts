import type { ClickableSpot, Direction, GridBox } from '../types';

export const ROOFTOP_WALKABLE = {
  minX: 4.55,
  maxX: 21.45,
  minY: 4.55,
  maxY: 17.45,
};

export const ROOFTOP_SPAWN = { gx: 13.0, gy: 6.5, direction: 'down_left' as Direction };

export const ROOFTOP_PROPS = {
  elevator: {
    footprint: { minX: 11.75, maxX: 14.25, minY: 3.9, maxY: 4.95 } as GridBox,
    portalPad: { minX: 12.15, maxX: 13.85, minY: 5.05, maxY: 5.85 } as GridBox,
    interactSpot: { gx: 13.0, gy: 5.95, direction: 'up_right' as Direction },
    promptAnchor: { gx: 13.0, gy: 4.45, gz: 36 },
    interactRadius: 1.75,
  },
  cinema: {
    footprint: { minX: 4.8, maxX: 10.2, minY: 4.15, maxY: 5.15 } as GridBox,
    interactSpot: { gx: 7.5, gy: 6.15, direction: 'up_right' as Direction },
    promptAnchor: { gx: 7.5, gy: 4.65, gz: 40 },
    interactRadius: 2.35,
  },
  bbq: {
    footprint: { minX: 16.5, maxX: 20.6, minY: 4.5, maxY: 5.95 } as GridBox,
    interactSpot: { gx: 18.55, gy: 6.85, direction: 'up_right' as Direction },
    promptAnchor: { gx: 18.55, gy: 5.2, gz: 30 },
    interactRadius: 2.05,
  },
  telescope: {
    footprint: { minX: 19.35, maxX: 20.65, minY: 14.95, maxY: 16.25 } as GridBox,
    interactSpot: { gx: 18.5, gy: 15.6, direction: 'down_right' as Direction },
    promptAnchor: { gx: 20.0, gy: 15.6, gz: 30 },
    interactRadius: 2.05,
  },
  photoDeckBounds: { minX: 5.2, maxX: 13.0, minY: 12.6, maxY: 17.1 } as GridBox,
  bandStageBounds: { minX: 14.4, maxX: 19.6, minY: 11.1, maxY: 13.2 } as GridBox,
};

export const ROOFTOP_OBSTACLES: GridBox[] = [
  ROOFTOP_PROPS.elevator.footprint,
  ROOFTOP_PROPS.cinema.footprint,
  ROOFTOP_PROPS.bbq.footprint,
  ROOFTOP_PROPS.telescope.footprint,
  // Pot tanaman sudut atap
  { minX: 4.6, maxX: 5.3, minY: 12.6, maxY: 13.3 },
  { minX: 12.3, maxX: 13.0, minY: 12.6, maxY: 13.3 },
  { minX: 20.4, maxX: 21.2, minY: 10.2, maxY: 11.0 },
];

export const ROOFTOP_SEATS: ClickableSpot[] = [
  // 5 Beanbag Outdoor Cinema menghadap layar proyektor Pomodoro
  ...[
    { id: 'roof_bean_0', gx: 5.7, gy: 8.2 },
    { id: 'roof_bean_1', gx: 7.5, gy: 8.2 },
    { id: 'roof_bean_2', gx: 9.3, gy: 8.2 },
    { id: 'roof_bean_3', gx: 6.6, gy: 9.8 },
    { id: 'roof_bean_4', gx: 8.4, gy: 9.8 },
  ].map((b, idx) => ({
    id: b.id,
    label: `Beanbag Cinema ${idx + 1}`,
    footprint: { minX: b.gx - 0.5, maxX: b.gx + 0.5, minY: b.gy - 0.5, maxY: b.gy + 0.5 },
    seat: { gx: b.gx, gy: b.gy, direction: 'up_right' as Direction },
    exitSpot: { gx: b.gx, gy: b.gy + 1.1 },
    mode: 'mode_chat' as const,
  })),

  // 2 Kursi Bar Pojok BBQ
  {
    id: 'roof_bbq_stool_1',
    label: 'Kursi BBQ 1',
    footprint: { minX: 16.9, maxX: 17.7, minY: 7.7, maxY: 8.5 },
    seat: { gx: 17.3, gy: 8.1, direction: 'up_right' },
    exitSpot: { gx: 17.3, gy: 9.2 },
    mode: 'mode_chat',
  },
  {
    id: 'roof_bbq_stool_2',
    label: 'Kursi BBQ 2',
    footprint: { minX: 19.3, maxX: 20.1, minY: 7.7, maxY: 8.5 },
    seat: { gx: 19.7, gy: 8.1, direction: 'up_right' },
    exitSpot: { gx: 19.7, gy: 9.2 },
    mode: 'mode_chat',
  },

  // 2 Bangku Spot Foto Pemandangan Kota
  {
    id: 'roof_photo_bench_1',
    label: 'Bangku Skyline Kiri',
    footprint: { minX: 6.4, maxX: 8.4, minY: 15.1, maxY: 16.0 },
    seat: { gx: 7.4, gy: 15.55, direction: 'down_left' },
    exitSpot: { gx: 7.4, gy: 14.4 },
    mode: 'mode_relax',
  },
  {
    id: 'roof_photo_bench_2',
    label: 'Bangku Skyline Kanan',
    footprint: { minX: 9.8, maxX: 11.8, minY: 15.1, maxY: 16.0 },
    seat: { gx: 10.8, gy: 15.55, direction: 'down_left' },
    exitSpot: { gx: 10.8, gy: 14.4 },
    mode: 'mode_relax',
  },

  // 5 Alat Musik Auto-Sit di Panggung Jam Session Rooftop!
  {
    id: 'band_roof_guitar',
    label: '🎸 Gitar Rooftop',
    footprint: { minX: 14.55, maxX: 15.45, minY: 12.15, maxY: 13.05 },
    seat: { gx: 15.0, gy: 12.6, direction: 'down_right' },
    exitSpot: { gx: 15.0, gy: 13.8 },
    mode: 'mode_chat',
  },
  {
    id: 'band_roof_keyboard',
    label: '🎹 Keyboard Rooftop',
    footprint: { minX: 15.55, maxX: 16.45, minY: 11.25, maxY: 12.15 },
    seat: { gx: 16.0, gy: 11.7, direction: 'down_right' },
    exitSpot: { gx: 16.0, gy: 13.7 },
    mode: 'mode_chat',
  },
  {
    id: 'band_roof_drums',
    label: '🥁 Drum Rooftop',
    footprint: { minX: 16.65, maxX: 17.55, minY: 11.15, maxY: 12.05 },
    seat: { gx: 17.1, gy: 11.6, direction: 'down_left' },
    exitSpot: { gx: 17.1, gy: 13.7 },
    mode: 'mode_chat',
  },
  {
    id: 'band_roof_bass',
    label: '🎸 Bass Rooftop',
    footprint: { minX: 17.75, maxX: 18.65, minY: 11.25, maxY: 12.15 },
    seat: { gx: 18.2, gy: 11.7, direction: 'down_left' },
    exitSpot: { gx: 18.2, gy: 13.7 },
    mode: 'mode_chat',
  },
  {
    id: 'band_roof_maracas',
    label: '🪇 Marakas Rooftop',
    footprint: { minX: 18.6, maxX: 19.5, minY: 12.15, maxY: 13.05 },
    seat: { gx: 19.05, gy: 12.6, direction: 'down_left' },
    exitSpot: { gx: 19.05, gy: 13.8 },
    mode: 'mode_chat',
  },
];

export const ROOFTOP_SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  ROOFTOP_SEATS.map((s) => [s.id, s])
);

export function isRooftopBlockedGrid(gx: number, gy: number): boolean {
  if (
    gx < ROOFTOP_WALKABLE.minX ||
    gx > ROOFTOP_WALKABLE.maxX ||
    gy < ROOFTOP_WALKABLE.minY ||
    gy > ROOFTOP_WALKABLE.maxY
  ) {
    return true;
  }
  const pad = 0.22;
  for (const b of ROOFTOP_OBSTACLES) {
    if (gx + pad > b.minX && gx - pad < b.maxX && gy + pad > b.minY && gy - pad < b.maxY) {
      return true;
    }
  }
  return false;
}

export function isInRooftopPortalPad(gx: number, gy: number): boolean {
  const p = ROOFTOP_PROPS.elevator.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function findRooftopClickableSpotAtGrid(gx: number, gy: number): ClickableSpot | null {
  for (const s of ROOFTOP_SEATS) {
    const b = s.footprint;
    if (gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY) return s;
  }
  return null;
}

export function findRooftopAutoSitSpot(
  gx: number,
  gy: number,
  others: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  for (const spot of ROOFTOP_SEATS) {
    if (Math.hypot(gx - spot.seat.gx, gy - spot.seat.gy) <= 0.42) {
      const taken = others.some(
        (o) => o.seatId === spot.id || Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.52
      );
      if (!taken) return spot;
    }
  }
  return null;
}

export function findRooftopSeatExitTile(
  spot: ClickableSpot | null,
  curGx: number,
  curGy: number
): { gx: number; gy: number } {
  if (spot?.exitSpot && !isRooftopBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return spot.exitSpot;
  }
  for (const [dx, dy] of [
    [0, 1.0],
    [0, -1.0],
    [1.0, 0],
    [-1.0, 0],
  ]) {
    const tx = curGx + dx;
    const ty = curGy + dy;
    if (!isRooftopBlockedGrid(tx, ty)) return { gx: tx, gy: ty };
  }
  return { gx: curGx, gy: curGy };
}

// A* Pathfinding 0.5-tile khusus Rooftop Apartemen
const CELL = 0.5;
const COLS = 52;
const ROWS = 44;

function toCell(v: number): number {
  return Math.max(0, Math.min(COLS - 1, Math.round(v / CELL)));
}
function toGrid(c: number): number {
  return c * CELL;
}
function isCellWalkable(cx: number, cy: number): boolean {
  if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) return false;
  return !isRooftopBlockedGrid(toGrid(cx), toGrid(cy));
}

export function findRooftopAStarPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number
): Array<{ gx: number; gy: number }> {
  const scx = toCell(startGx);
  const scy = toCell(startGy);
  let gcx = toCell(goalGx);
  let gcy = toCell(goalGy);

  if (!isCellWalkable(gcx, gcy)) {
    let found = false;
    for (let r = 1; r <= 6 && !found; r++) {
      for (let dx = -r; dx <= r && !found; dx++) {
        for (let dy = -r; dy <= r && !found; dy++) {
          if (isCellWalkable(gcx + dx, gcy + dy)) {
            gcx += dx;
            gcy += dy;
            found = true;
          }
        }
      }
    }
    if (!found) return [];
  }

  if (scx === gcx && scy === gcy) return [{ gx: goalGx, gy: goalGy }];

  const total = COLS * ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const startIdx = scy * COLS + scx;
  const goalIdx = gcy * COLS + gcx;
  gScore[startIdx] = 0;

  const open: Array<{ idx: number; f: number }> = [
    { idx: startIdx, f: Math.hypot(gcx - scx, gcy - scy) },
  ];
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

  let iter = 0;
  while (open.length > 0 && iter++ < 2500) {
    let bestI = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestI].f) bestI = i;
    }
    const cur = open.splice(bestI, 1)[0];
    if (cur.idx === goalIdx) break;
    if (closed[cur.idx]) continue;
    closed[cur.idx] = 1;

    const cx = cur.idx % COLS;
    const cy = Math.floor(cur.idx / COLS);
    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isCellWalkable(nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (!isCellWalkable(cx + dx, cy) || !isCellWalkable(cx, cy + dy))) {
        continue;
      }
      const nIdx = ny * COLS + nx;
      if (closed[nIdx]) continue;
      const tg = gScore[cur.idx] + cost;
      if (tg < gScore[nIdx]) {
        gScore[nIdx] = tg;
        cameFrom[nIdx] = cur.idx;
        open.push({ idx: nIdx, f: tg + Math.hypot(gcx - nx, gcy - ny) });
      }
    }
  }

  if (cameFrom[goalIdx] === -1) return [];
  const raw: Array<{ gx: number; gy: number }> = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== startIdx) {
    raw.push({ gx: toGrid(cur % COLS), gy: toGrid(Math.floor(cur / COLS)) });
    cur = cameFrom[cur];
  }
  raw.reverse();
  if (raw.length > 0 && !isRooftopBlockedGrid(goalGx, goalGy)) {
    raw[raw.length - 1] = { gx: goalGx, gy: goalGy };
  }
  return raw;
}
