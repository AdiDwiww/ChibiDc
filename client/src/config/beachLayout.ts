import type { ClickableSpot, Direction, GridBox } from '../types';

export const BEACH_GRID_W = 34;
export const BEACH_GRID_H = 28;

export const BEACH_SPAWN = { gx: 17.0, gy: 7.0, direction: 'down_left' as Direction };

export const BEACH_PROPS = {
  streetBusStop: {
    // Halte Bus Pantai -> kembali ke Jalan Kompleks & Kafe
    footprint: { minX: 15.8, maxX: 18.2, minY: 4.5, maxY: 5.4 } as GridBox,
    portalPad: { minX: 16.0, maxX: 18.0, minY: 5.5, maxY: 6.35 } as GridBox,
    interactSpot: { gx: 17.0, gy: 6.6, direction: 'up_right' as Direction },
    promptAnchor: { gx: 17.0, gy: 4.9, gz: 34 },
    interactRadius: 1.95,
  },
  shippingBin: {
    // Kotak Jual Kayu di samping papan pantai
    footprint: { minX: 19.6, maxX: 20.7, minY: 6.1, maxY: 7.0 } as GridBox,
    interactSpot: { gx: 20.15, gy: 7.65, direction: 'up_right' as Direction },
    promptAnchor: { gx: 20.15, gy: 6.55, gz: 22 },
    interactRadius: 1.9,
  },
  raceStartBoard: {
    // Garis Start/Finish & Papan Leaderboard Balap Skuter Pesisir Pantai
    footprint: { minX: 13.7, maxX: 15.1, minY: 6.5, maxY: 7.2 } as GridBox,
    interactSpot: { gx: 14.4, gy: 8.1, direction: 'up_right' as Direction },
    promptAnchor: { gx: 14.4, gy: 6.85, gz: 32 },
    interactRadius: 2.35,
  },
  campfire: {
    footprint: { minX: 9.3, maxX: 10.7, minY: 10.3, maxY: 11.5 } as GridBox,
    pos: { gx: 10.0, gy: 10.9 },
  },
  pier: {
    // Dermaga kayu menjorok ke laut dalam
    bounds: { minX: 15.5, maxX: 18.5, minY: 14.0, maxY: 21.8 } as GridBox,
  },
  shallowWaterY: { min: 15.25, max: 18.55 },
  boatBounds: { minX: 6.6, maxX: 27.4, minY: 19.1, maxY: 23.9 },
  secretCaveArch: {
    // Gerbang Batu Gua Rahasia di ujung timur-laut laut Pantai (sentuh dengan Rakit!)
    gx: 28.2,
    gy: 19.7,
    triggerBox: { minX: 26.1, maxX: 27.6, minY: 19.0, maxY: 21.1 } as GridBox,
  },
  boatSeatOffsets: [
    { dx: -0.58, dy: -0.35 },
    { dx: 0.58, dy: -0.35 },
    { dx: -0.58, dy: 0.42 },
    { dx: 0.58, dy: 0.42 },
  ] as Array<{ dx: number; dy: number }>,
};

export const BEACH_OBSTACLES: GridBox[] = [
  BEACH_PROPS.streetBusStop.footprint,
  BEACH_PROPS.shippingBin.footprint,
  BEACH_PROPS.raceStartBoard.footprint,
  BEACH_PROPS.campfire.footprint,
  // Tiang ayunan pantai (kiri & kanan rangka, kursi tengah tetap walkable/auto-sit!)
  { minX: 22.8, maxX: 23.3, minY: 9.8, maxY: 10.6 },
  { minX: 26.2, maxX: 26.7, minY: 9.8, maxY: 10.6 },
  // Batang pohon kelapa pantai
  { minX: 6.2, maxX: 6.9, minY: 7.2, maxY: 7.9 },
  { minX: 12.6, maxX: 13.3, minY: 6.6, maxY: 7.3 },
  { minX: 24.4, maxX: 25.1, minY: 6.5, maxY: 7.2 },
  { minX: 27.6, maxX: 28.3, minY: 11.8, maxY: 12.5 },
  { minX: 5.8, maxX: 6.5, minY: 12.6, maxY: 13.3 },
];

export const BEACH_SEATS: ClickableSpot[] = [
  // 4 Spot Duduk Api Unggun Pasir
  {
    id: 'beach_fire_n',
    label: 'Log Pantai Utara',
    footprint: { minX: 9.1, maxX: 10.9, minY: 9.2, maxY: 10.0 },
    seat: { gx: 10.0, gy: 9.6, direction: 'down_right' },
    exitSpot: { gx: 10.0, gy: 8.6 },
    mode: 'mode_chat',
  },
  {
    id: 'beach_fire_s',
    label: 'Log Pantai Selatan',
    footprint: { minX: 9.1, maxX: 10.9, minY: 11.8, maxY: 12.6 },
    seat: { gx: 10.0, gy: 12.2, direction: 'up_right' },
    exitSpot: { gx: 10.0, gy: 13.2 },
    mode: 'mode_chat',
  },
  {
    id: 'beach_fire_w',
    label: 'Tikar Pasir Barat',
    footprint: { minX: 7.9, maxX: 8.9, minY: 10.2, maxY: 11.5 },
    seat: { gx: 8.4, gy: 10.85, direction: 'down_right' },
    exitSpot: { gx: 7.3, gy: 10.85 },
    mode: 'mode_relax',
  },
  {
    id: 'beach_fire_e',
    label: 'Tikar Pasir Timur',
    footprint: { minX: 11.1, maxX: 12.1, minY: 10.2, maxY: 11.5 },
    seat: { gx: 11.6, gy: 10.85, direction: 'down_left' },
    exitSpot: { gx: 12.7, gy: 10.85 },
    mode: 'mode_phone',
  },
  // 2 Ayunan Pantai (menghadap laut!)
  {
    id: 'beach_swing_1',
    label: 'Ayunan Pantai 1',
    footprint: { minX: 23.4, maxX: 24.7, minY: 9.8, maxY: 10.8 },
    seat: { gx: 24.05, gy: 10.3, direction: 'down_left' },
    exitSpot: { gx: 24.05, gy: 11.45 },
    mode: 'mode_relax',
  },
  {
    id: 'beach_swing_2',
    label: 'Ayunan Pantai 2',
    footprint: { minX: 24.8, maxX: 26.1, minY: 9.8, maxY: 10.8 },
    seat: { gx: 25.45, gy: 10.3, direction: 'down_left' },
    exitSpot: { gx: 25.45, gy: 11.45 },
    mode: 'mode_relax',
  },
];

export const BEACH_SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  BEACH_SEATS.map((s) => [s.id, s])
);

export function isOnBeachPier(gx: number, gy: number): boolean {
  const p = BEACH_PROPS.pier.bounds;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isInBeachShallowWater(gx: number, gy: number): boolean {
  if (isOnBeachPier(gx, gy)) return false;
  return (
    gx >= 4.4 &&
    gx <= 29.6 &&
    gy >= BEACH_PROPS.shallowWaterY.min &&
    gy <= BEACH_PROPS.shallowWaterY.max
  );
}

export function isInBeachBusPortalPad(gx: number, gy: number): boolean {
  const p = BEACH_PROPS.streetBusStop.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isBeachBlockedGrid(gx: number, gy: number): boolean {
  // Di atas Dermaga Kayu selalu walkable (kecuali ujung lentera paling ujung)
  if (gx >= 15.75 && gx <= 18.25 && gy >= 14.0 && gy <= 21.45) {
    return false;
  }
  // Daratan pantai + laut dangkal
  if (gx < 4.5 || gx > 29.5 || gy < 5.1 || gy > 18.45) return true;
  const pad = 0.22;
  for (const b of BEACH_OBSTACLES) {
    if (gx >= b.minX - pad && gx <= b.maxX + pad && gy >= b.minY - pad && gy <= b.maxY + pad) {
      return true;
    }
  }
  return false;
}

/** Cek apakah karakter berdiri di tepi Dermaga Kayu untuk mancing laut (dari sisi kiri, kanan, atau ujung!) */
export function getAdjacentBeachPierCast(
  gx: number,
  gy: number
): { direction: Direction; bobber: { gx: number; gy: number } } | null {
  if (!isOnBeachPier(gx, gy) || gy < 15.8) return null;
  if (gy >= 20.4) {
    return { direction: 'down_left', bobber: { gx: Math.round(gx * 10) / 10, gy: 23.0 } };
  }
  if (gx <= 16.55) {
    return { direction: 'down_left', bobber: { gx: 14.1, gy: Math.round((gy + 0.4) * 10) / 10 } };
  }
  if (gx >= 17.45) {
    return { direction: 'down_right', bobber: { gx: 19.9, gy: Math.round((gy + 0.4) * 10) / 10 } };
  }
  return null;
}

/** Cek apakah posisi rakit laut menyentuh gerbang batu Gua Kristal Rahasia di ujung timur laut! */
export function isBoatAtSecretCave(gx: number, gy: number): boolean {
  const b = BEACH_PROPS.secretCaveArch.triggerBox;
  return gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY;
}

/** Cek apakah posisi rakit laut valid di dalam batas pelampung & tidak menabrak dermaga */
export function isBoatPositionValid(gx: number, gy: number): boolean {
  const b = BEACH_PROPS.boatBounds;
  if (gx < b.minX || gx > b.maxX || gy < b.minY || gy > b.maxY) return false;
  // Jangan menabrak badan dermaga kayu (15.5..18.5, y <= 21.8)
  if (gx >= 14.2 && gx <= 19.8 && gy <= 22.75) return false;
  return true;
}

export function findBeachClickableSpotAtGrid(gx: number, gy: number): ClickableSpot | null {
  for (const s of BEACH_SEATS) {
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

export function findBeachAutoSitSpot(
  gx: number,
  gy: number,
  otherPlayers: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  for (const spot of BEACH_SEATS) {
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

export function findBeachSeatExitTile(
  spot: ClickableSpot | null | undefined,
  curGx: number,
  curGy: number
): { gx: number; gy: number } {
  if (spot?.exitSpot && !isBeachBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return { ...spot.exitSpot };
  }
  const cands = [
    { gx: curGx, gy: curGy + 1.0 },
    { gx: curGx, gy: curGy - 1.0 },
    { gx: curGx + 1.0, gy: curGy },
    { gx: curGx - 1.0, gy: curGy },
  ];
  for (const c of cands) {
    if (!isBeachBlockedGrid(c.gx, c.gy)) return c;
  }
  return { gx: BEACH_SPAWN.gx, gy: BEACH_SPAWN.gy };
}

export function findBeachAStarPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number
): Array<{ gx: number; gy: number }> {
  const step = 0.5;
  const cols = Math.ceil(BEACH_GRID_W / step);
  const rows = Math.ceil(BEACH_GRID_H / step);
  const toNode = (g: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(g / step)));
  const sX = toNode(startGx, cols);
  const sY = toNode(startGy, rows);
  let gX = toNode(goalGx, cols);
  let gY = toNode(goalGy, rows);

  const blocked = (nx: number, ny: number) => isBeachBlockedGrid(nx * step, ny * step);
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
