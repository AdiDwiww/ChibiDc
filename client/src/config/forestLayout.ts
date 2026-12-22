import type { ClickableSpot, Direction, GridBox } from '../types';

export const FOREST_GRID_W = 34;
export const FOREST_GRID_H = 28;

export const FOREST_SPAWN = { gx: 17.0, gy: 21.4, direction: 'up_left' as Direction };

export interface ForestTentSpot {
  id: 'forest_tent_1' | 'forest_tent_2';
  label: string;
  footprint: GridBox;
  sleepSpot: { gx: number; gy: number; direction: Direction };
  wakeSpot: { gx: number; gy: number };
  promptAnchor: { gx: number; gy: number; gz: number };
  interactRadius: number;
}

export const FOREST_TENTS: ForestTentSpot[] = [
  {
    id: 'forest_tent_1',
    label: 'Tenda Camping 1',
    footprint: { minX: 7.4, maxX: 9.8, minY: 7.2, maxY: 9.2 },
    sleepSpot: { gx: 8.6, gy: 8.35, direction: 'down_right' },
    wakeSpot: { gx: 9.0, gy: 10.1 },
    promptAnchor: { gx: 8.6, gy: 8.1, gz: 26 },
    interactRadius: 2.0,
  },
  {
    id: 'forest_tent_2',
    label: 'Tenda Camping 2',
    footprint: { minX: 11.4, maxX: 13.8, minY: 7.2, maxY: 9.2 },
    sleepSpot: { gx: 12.6, gy: 8.35, direction: 'down_left' },
    wakeSpot: { gx: 12.2, gy: 10.1 },
    promptAnchor: { gx: 12.6, gy: 8.1, gz: 26 },
    interactRadius: 2.0,
  },
];

export const FOREST_TENT_BY_ID: Record<string, ForestTentSpot> = Object.fromEntries(
  FOREST_TENTS.map((t) => [t.id, t])
);

export const FOREST_PROPS = {
  streetBusStop: {
    // Halte & Papan Penunjuk kembali ke Jalan Kompleks
    footprint: { minX: 15.6, maxX: 18.4, minY: 23.4, maxY: 24.3 } as GridBox,
    portalPad: { minX: 16.0, maxX: 18.0, minY: 22.3, maxY: 23.2 } as GridBox,
    interactSpot: { gx: 17.0, gy: 21.9, direction: 'down_right' as Direction },
    promptAnchor: { gx: 17.0, gy: 23.8, gz: 34 },
    interactRadius: 2.0,
  },
  campfire: {
    footprint: { minX: 10.0, maxX: 11.4, minY: 10.8, maxY: 12.0 } as GridBox,
    pos: { gx: 10.7, gy: 11.4 },
  },
  streamY: { min: 14.3, max: 15.8 },
  bridgeX: { min: 15.2, max: 18.8 },
  onsenRim: { minX: 21.8, maxX: 28.2, minY: 7.4, maxY: 12.2 } as GridBox,
  onsenWater: { minX: 22.5, maxX: 27.5, minY: 8.2, maxY: 11.5 } as GridBox,
  secretCaveCrevice: {
    // Celah Batu Kristal Bercahaya tersembunyi di balik pepohonan pojok kiri-atas Hutan!
    footprint: { minX: 4.5, maxX: 5.5, minY: 5.0, maxY: 6.1 } as GridBox,
    portalPad: { minX: 4.6, maxX: 6.0, minY: 5.1, maxY: 6.5 } as GridBox,
    interactSpot: { gx: 5.5, gy: 6.1, direction: 'up_left' as Direction },
    promptAnchor: { gx: 5.0, gy: 5.4, gz: 26 },
    interactRadius: 1.9,
  },
};

export const FOREST_OBSTACLES: GridBox[] = [
  FOREST_PROPS.streetBusStop.footprint,
  FOREST_PROPS.campfire.footprint,
  FOREST_TENTS[0].footprint,
  FOREST_TENTS[1].footprint,
  // Pohon pinus besar & batu berlumut (berikan celah kecil ke pojok kiri atas menuju Gua Rahasia!)
  { minX: 5.9, maxX: 6.6, minY: 6.7, maxY: 7.4 },
  { minX: 16.2, maxX: 17.0, minY: 6.0, maxY: 6.8 },
  { minX: 19.2, maxX: 20.0, minY: 6.4, maxY: 7.2 },
  { minX: 28.4, maxX: 29.2, minY: 13.0, maxY: 13.8 },
  { minX: 6.0, maxX: 6.8, minY: 18.0, maxY: 18.8 },
  { minX: 11.8, maxX: 12.6, minY: 19.4, maxY: 20.2 },
  { minX: 23.0, maxX: 23.9, minY: 18.6, maxY: 19.4 },
  { minX: 27.8, maxX: 28.6, minY: 20.4, maxY: 21.2 },
];

export const FOREST_SEATS: ClickableSpot[] = [
  // 3 Batang kayu duduk di sekitar Api Unggun Camping
  {
    id: 'forest_log_w',
    label: 'Log Api Unggun Barat',
    footprint: { minX: 8.7, maxX: 9.7, minY: 10.8, maxY: 12.1 },
    seat: { gx: 9.2, gy: 11.45, direction: 'down_right' },
    exitSpot: { gx: 8.1, gy: 11.45 },
    mode: 'mode_chat',
  },
  {
    id: 'forest_log_e',
    label: 'Log Api Unggun Timur',
    footprint: { minX: 11.7, maxX: 12.7, minY: 10.8, maxY: 12.1 },
    seat: { gx: 12.2, gy: 11.45, direction: 'down_left' },
    exitSpot: { gx: 13.3, gy: 11.45 },
    mode: 'mode_chat',
  },
  {
    id: 'forest_log_s',
    label: 'Log Api Unggun Selatan',
    footprint: { minX: 9.9, maxX: 11.5, minY: 12.3, maxY: 13.2 },
    seat: { gx: 10.7, gy: 12.75, direction: 'up_right' },
    exitSpot: { gx: 10.7, gy: 13.65 },
    mode: 'mode_relax',
  },
];

export const FOREST_SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  FOREST_SEATS.map((s) => [s.id, s])
);

// 7 Titik Kunang-Kunang (Malam) / Kupu-Kupu (Siang) dengan lintasan lembut deterministik
const CRITTER_ANCHORS: Array<{
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  speed: number;
  phase: number;
  dayColor: string;
}> = [
  { id: 'ff_1', cx: 8.5, cy: 17.5, rx: 1.4, ry: 0.9, speed: 0.7, phase: 0.2, dayColor: '#f472b6' },
  { id: 'ff_2', cx: 13.8, cy: 17.8, rx: 1.3, ry: 1.0, speed: 0.65, phase: 1.4, dayColor: '#38bdf8' },
  { id: 'ff_3', cx: 21.5, cy: 17.5, rx: 1.5, ry: 1.0, speed: 0.72, phase: 2.3, dayColor: '#facc15' },
  { id: 'ff_4', cx: 26.2, cy: 18.2, rx: 1.3, ry: 0.9, speed: 0.68, phase: 3.1, dayColor: '#c084fc' },
  { id: 'ff_5', cx: 17.0, cy: 10.2, rx: 1.6, ry: 1.1, speed: 0.6, phase: 4.0, dayColor: '#fb923c' },
  { id: 'ff_6', cx: 20.5, cy: 21.2, rx: 1.5, ry: 0.8, speed: 0.75, phase: 5.1, dayColor: '#34d399' },
  { id: 'ff_7', cx: 8.8, cy: 21.0, rx: 1.2, ry: 0.9, speed: 0.62, phase: 0.9, dayColor: '#f87171' },
];

export function getForestCritterPositions(
  timeSec: number
): Array<{ id: string; gx: number; gy: number; gz: number; dayColor: string }> {
  return CRITTER_ANCHORS.map((c) => ({
    id: c.id,
    gx: c.cx + Math.cos(timeSec * c.speed + c.phase) * c.rx,
    gy: c.cy + Math.sin(timeSec * c.speed * 1.3 + c.phase) * c.ry,
    gz: 11 + Math.sin(timeSec * 2.4 + c.phase) * 3.5,
    dayColor: c.dayColor,
  }));
}

export function isInForestOnsen(gx: number, gy: number): boolean {
  const w = FOREST_PROPS.onsenWater;
  return gx >= w.minX && gx <= w.maxX && gy >= w.minY && gy <= w.maxY;
}

export function isInForestBusPortalPad(gx: number, gy: number): boolean {
  const p = FOREST_PROPS.streetBusStop.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isInForestCaveCrevice(gx: number, gy: number): boolean {
  const p = FOREST_PROPS.secretCaveCrevice.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isForestBlockedGrid(gx: number, gy: number): boolean {
  if (gx < 4.6 || gx > 29.4 || gy < 5.2 || gy > 23.6) return true;
  // Sungai kecil membelah hutan -> hanya bisa diseberangi lewat Jembatan Kayu (15.2..18.8)!
  if (
    gy >= FOREST_PROPS.streamY.min &&
    gy <= FOREST_PROPS.streamY.max &&
    (gx < FOREST_PROPS.bridgeX.min || gx > FOREST_PROPS.bridgeX.max)
  ) {
    return true;
  }
  const pad = 0.22;
  for (const b of FOREST_OBSTACLES) {
    if (gx >= b.minX - pad && gx <= b.maxX + pad && gy >= b.minY - pad && gy <= b.maxY + pad) {
      return true;
    }
  }
  return false;
}

export function findForestTentAtGrid(gx: number, gy: number): ForestTentSpot | null {
  for (const t of FOREST_TENTS) {
    if (
      gx >= t.footprint.minX - 0.2 &&
      gx <= t.footprint.maxX + 0.2 &&
      gy >= t.footprint.minY - 0.2 &&
      gy <= t.footprint.maxY + 0.2
    ) {
      return t;
    }
  }
  return null;
}

export function findForestClickableSpotAtGrid(gx: number, gy: number): ClickableSpot | null {
  for (const s of FOREST_SEATS) {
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

export function findForestAutoSitSpot(
  gx: number,
  gy: number,
  otherPlayers: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  for (const spot of FOREST_SEATS) {
    const inside =
      gx >= spot.footprint.minX - 0.1 &&
      gx <= spot.footprint.maxX + 0.1 &&
      gy >= spot.footprint.minY - 0.1 &&
      gy <= spot.footprint.maxY + 0.1;
    if (!inside) continue;
    const occupied = otherPlayers.some(
      (o) => o.seatId === spot.id || Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.52
    );
    if (!occupied) return spot;
  }
  return null;
}

export function findForestSeatExitTile(
  spot: ClickableSpot | null | undefined,
  curGx: number,
  curGy: number
): { gx: number; gy: number } {
  if (spot?.exitSpot && !isForestBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return { ...spot.exitSpot };
  }
  const cands = [
    { gx: curGx, gy: curGy + 1.0 },
    { gx: curGx, gy: curGy - 1.0 },
    { gx: curGx + 1.0, gy: curGy },
    { gx: curGx - 1.0, gy: curGy },
  ];
  for (const c of cands) {
    if (!isForestBlockedGrid(c.gx, c.gy)) return c;
  }
  return { gx: FOREST_SPAWN.gx, gy: FOREST_SPAWN.gy };
}

export function findForestAStarPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number
): Array<{ gx: number; gy: number }> {
  const step = 0.5;
  const cols = Math.ceil(FOREST_GRID_W / step);
  const rows = Math.ceil(FOREST_GRID_H / step);
  const toNode = (g: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(g / step)));
  const sX = toNode(startGx, cols);
  const sY = toNode(startGy, rows);
  let gX = toNode(goalGx, cols);
  let gY = toNode(goalGy, rows);

  const blocked = (nx: number, ny: number) => isForestBlockedGrid(nx * step, ny * step);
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
  while (open.length > 0 && iters++ < 2000) {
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
      const tentative = curG + cost;
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, cur);
        gScore.set(nk, tentative);
        fScore.set(nk, tentative + Math.hypot(gX - nx, gY - ny));
        if (!open.includes(nk)) open.push(nk);
      }
    }
  }
  return [];
}
