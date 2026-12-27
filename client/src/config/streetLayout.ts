import type { ClickableSpot, Direction, GridBox } from '../types';

export const STREET_GRID_W = 36;
export const STREET_GRID_H = 28;

export const STREET_WALKABLE = {
  minX: 4.4,
  maxX: 31.6,
  minY: 4.8,
  maxY: 24.4,
};

export const STREET_SPAWN = { gx: 18.0, gy: 6.45, direction: 'down_left' as Direction };

export const STREET_PROPS = {
  apartmentGate: {
    footprint: { minX: 16.4, maxX: 19.6, minY: 3.9, maxY: 4.85 } as GridBox,
    portalPad: { minX: 16.75, maxX: 19.25, minY: 4.95, maxY: 5.8 } as GridBox,
    interactSpot: { gx: 18.0, gy: 6.1, direction: 'up_right' as Direction },
    promptAnchor: { gx: 18.0, gy: 4.4, gz: 36 },
    interactRadius: 1.9,
  },
  cafeShop: {
    // Kasir NPC Kucing Barista + Rak Pajangan Dekorasi di Kafe Cozy Corner
    footprint: { minX: 6.2, maxX: 13.6, minY: 5.0, maxY: 6.4 } as GridBox,
    interactSpot: { gx: 9.8, gy: 7.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 9.8, gy: 5.6, gz: 32 },
    interactRadius: 2.35,
  },
  shippingBin: {
    // Kotak Jual Kayu di samping teras Kafe
    footprint: { minX: 13.8, maxX: 14.9, minY: 10.2, maxY: 11.2 } as GridBox,
    interactSpot: { gx: 15.45, gy: 10.8, direction: 'up_left' as Direction },
    promptAnchor: { gx: 14.35, gy: 10.7, gz: 22 },
    interactRadius: 1.85,
  },
  minimarket: {
    // Kasir & Rak Belanja Bahan Spesial Minimarket 24 Jam
    footprint: { minX: 22.4, maxX: 27.6, minY: 5.0, maxY: 6.4 } as GridBox,
    interactSpot: { gx: 25.0, gy: 7.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 25.0, gy: 5.6, gz: 32 },
    interactRadius: 2.35,
  },
  clawMachine: {
    // Mesin Capit (Claw Machine) di pojok kanan Minimarket 24 Jam
    footprint: { minX: 29.0, maxX: 30.6, minY: 5.0, maxY: 6.5 } as GridBox,
    interactSpot: { gx: 29.8, gy: 7.3, direction: 'up_right' as Direction },
    promptAnchor: { gx: 29.8, gy: 5.7, gz: 34 },
    interactRadius: 1.95,
  },
  forestBusStop: {
    // Halte Bus & Papan Arah Hutan Pinus di tepi kiri Jalan Kompleks
    footprint: { minX: 4.5, maxX: 5.7, minY: 17.45, maxY: 18.6 } as GridBox,
    portalPad: { minX: 5.8, maxX: 6.9, minY: 17.6, maxY: 18.7 } as GridBox,
    interactSpot: { gx: 6.35, gy: 18.15, direction: 'up_left' as Direction },
    promptAnchor: { gx: 5.1, gy: 18.0, gz: 34 },
    interactRadius: 2.0,
  },
  beachBusStop: {
    // Halte Bus & Papan Arah Pantai & Dermaga di tepi kanan Jalan Kompleks
    footprint: { minX: 30.3, maxX: 31.5, minY: 17.45, maxY: 18.6 } as GridBox,
    portalPad: { minX: 29.1, maxX: 30.2, minY: 17.6, maxY: 18.7 } as GridBox,
    interactSpot: { gx: 29.65, gy: 18.15, direction: 'down_right' as Direction },
    promptAnchor: { gx: 30.9, gy: 18.0, gz: 34 },
    interactRadius: 2.0,
  },
  nightMarketGate: {
    // Gerbang Lampion Pasar Malam di ujung kanan jalan (buka 19:00 – 03:00!)
    footprint: { minX: 30.75, maxX: 31.8, minY: 13.6, maxY: 16.8 } as GridBox,
    portalPad: { minX: 29.55, maxX: 30.7, minY: 14.0, maxY: 16.4 } as GridBox,
    interactSpot: { gx: 29.6, gy: 15.2, direction: 'down_right' as Direction },
    promptAnchor: { gx: 31.2, gy: 15.2, gz: 38 },
    interactRadius: 2.25,
  },
  raceStartBoard: {
    // Garis Start/Finish & Papan Leaderboard Sirkuit Balap Skuter Jalan Kompleks
    footprint: { minX: 17.3, maxX: 18.7, minY: 11.9, maxY: 12.6 } as GridBox,
    interactSpot: { gx: 18.0, gy: 13.4, direction: 'up_right' as Direction },
    promptAnchor: { gx: 18.0, gy: 12.25, gz: 34 },
    interactRadius: 2.55,
  },
  wordChainTable: {
    // Meja Sambung Kata Bom di atas Meja Kafe 2 (10.8..12.2, 9.2..10.2) Cozy Corner!
    footprint: { minX: 10.8, maxX: 12.2, minY: 9.2, maxY: 10.2 } as GridBox,
    interactSpot: { gx: 11.5, gy: 10.8, direction: 'up_right' as Direction },
    promptAnchor: { gx: 11.5, gy: 9.7, gz: 22 },
    interactRadius: 2.05,
  },
  bandStageBounds: { minX: 6.4, maxX: 12.1, minY: 20.5, maxY: 22.3 } as GridBox,
  cafeBounds: { minX: 4.5, maxX: 14.8, minY: 4.5, maxY: 11.8 } as GridBox,
  martBounds: { minX: 21.2, maxX: 31.5, minY: 4.5, maxY: 11.8 } as GridBox,
  roadBounds: { minX: 0, maxX: 36, minY: 13.0, maxY: 17.4 } as GridBox,
  fountainBounds: { minX: 16.9, maxX: 19.1, minY: 20.2, maxY: 22.0 } as GridBox,
};

export const STREET_OBSTACLES: GridBox[] = [
  STREET_PROPS.apartmentGate.footprint,
  // Kafe Cozy Corner dinding belakang & samping + meja kasir + 2 meja nongkrong + kotak jual
  { minX: 4.4, maxX: 14.8, minY: 4.4, maxY: 4.85 },
  { minX: 4.4, maxX: 4.8, minY: 4.8, maxY: 11.5 },
  STREET_PROPS.cafeShop.footprint,
  { minX: 7.2, maxX: 8.6, minY: 9.2, maxY: 10.2 }, // Meja kafe 1
  { minX: 10.8, maxX: 12.2, minY: 9.2, maxY: 10.2 }, // Meja kafe 2
  STREET_PROPS.shippingBin.footprint,

  // Minimarket 24 Jam dinding belakang & samping + kasir + rak tengah + Mesin Capit
  { minX: 21.2, maxX: 31.6, minY: 4.4, maxY: 4.85 },
  { minX: 31.2, maxX: 31.6, minY: 4.8, maxY: 11.5 },
  STREET_PROPS.minimarket.footprint,
  STREET_PROPS.clawMachine.footprint,
  { minX: 23.4, maxX: 26.8, minY: 9.1, maxY: 10.0 }, // Rak snack tengah Minimarket

  // Air Mancur Taman Kota + Halte Bus Kiri/Kanan + Pohon Dekorasi Pojok
  STREET_PROPS.fountainBounds,
  STREET_PROPS.forestBusStop.footprint,
  STREET_PROPS.beachBusStop.footprint,
  STREET_PROPS.nightMarketGate.footprint,
  STREET_PROPS.raceStartBoard.footprint,
  { minX: 5.2, maxX: 6.1, minY: 22.6, maxY: 23.5 },
  { minX: 29.8, maxX: 30.7, minY: 22.6, maxY: 23.5 },
];

export const STREET_SEATS: ClickableSpot[] = [
  // 4 Kursi Teras Kafe Cozy Corner
  {
    id: 'street_cafe_1',
    label: 'Kursi Kafe 1',
    footprint: { minX: 6.4, maxX: 7.2, minY: 9.3, maxY: 10.1 },
    seat: { gx: 6.8, gy: 9.7, direction: 'down_right' },
    exitSpot: { gx: 6.8, gy: 10.8 },
    mode: 'mode_chat',
  },
  {
    id: 'street_cafe_2',
    label: 'Kursi Kafe 2',
    footprint: { minX: 8.6, maxX: 9.4, minY: 9.3, maxY: 10.1 },
    seat: { gx: 9.0, gy: 9.7, direction: 'down_left' },
    exitSpot: { gx: 9.0, gy: 10.8 },
    mode: 'mode_chat',
  },
  {
    id: 'street_cafe_3',
    label: 'Kursi Kafe 3',
    footprint: { minX: 10.0, maxX: 10.8, minY: 9.3, maxY: 10.1 },
    seat: { gx: 10.4, gy: 9.7, direction: 'down_right' },
    exitSpot: { gx: 10.4, gy: 10.8 },
    mode: 'mode_phone',
  },
  {
    id: 'street_cafe_4',
    label: 'Kursi Kafe 4',
    footprint: { minX: 12.2, maxX: 13.0, minY: 9.3, maxY: 10.1 },
    seat: { gx: 12.6, gy: 9.7, direction: 'down_left' },
    exitSpot: { gx: 12.6, gy: 10.8 },
    mode: 'mode_chat',
  },

  // 4 Bangku Taman Kota (menghadap Air Mancur / Boulevard)
  {
    id: 'street_bench_1',
    label: 'Bangku Taman Barat',
    footprint: { minX: 9.2, maxX: 11.4, minY: 19.2, maxY: 20.1 },
    seat: { gx: 10.3, gy: 19.65, direction: 'down_right' },
    exitSpot: { gx: 10.3, gy: 18.6 },
    mode: 'mode_relax',
  },
  {
    id: 'street_bench_2',
    label: 'Bangku Taman Timur',
    footprint: { minX: 24.6, maxX: 26.8, minY: 19.2, maxY: 20.1 },
    seat: { gx: 25.7, gy: 19.65, direction: 'down_left' },
    exitSpot: { gx: 25.7, gy: 18.6 },
    mode: 'mode_relax',
  },
  {
    id: 'street_bench_3',
    label: 'Bangku Plaza Kiri',
    footprint: { minX: 13.0, maxX: 15.2, minY: 22.8, maxY: 23.7 },
    seat: { gx: 14.1, gy: 23.25, direction: 'up_right' },
    exitSpot: { gx: 14.1, gy: 22.1 },
    mode: 'mode_chat',
  },
  {
    id: 'street_bench_4',
    label: 'Bangku Plaza Kanan',
    footprint: { minX: 20.8, maxX: 23.0, minY: 22.8, maxY: 23.7 },
    seat: { gx: 21.9, gy: 23.25, direction: 'up_left' },
    exitSpot: { gx: 21.9, gy: 22.1 },
    mode: 'mode_chat',
  },

  // 5 Alat Musik Auto-Sit di Panggung Musik Mini Teras Kafe (Gitar, Keyboard, Drum, Bass, Marakas)
  {
    id: 'band_street_guitar',
    label: '🎸 Gitar Panggung',
    footprint: { minX: 6.75, maxX: 7.65, minY: 21.35, maxY: 22.25 },
    seat: { gx: 7.2, gy: 21.8, direction: 'down_right' },
    exitSpot: { gx: 7.2, gy: 22.9 },
    mode: 'mode_chat',
  },
  {
    id: 'band_street_keyboard',
    label: '🎹 Keyboard Panggung',
    footprint: { minX: 7.85, maxX: 8.75, minY: 20.65, maxY: 21.55 },
    seat: { gx: 8.3, gy: 21.1, direction: 'down_right' },
    exitSpot: { gx: 8.3, gy: 22.7 },
    mode: 'mode_chat',
  },
  {
    id: 'band_street_drums',
    label: '🥁 Drum Panggung',
    footprint: { minX: 8.95, maxX: 9.85, minY: 20.55, maxY: 21.45 },
    seat: { gx: 9.4, gy: 21.0, direction: 'down_left' },
    exitSpot: { gx: 9.4, gy: 22.7 },
    mode: 'mode_chat',
  },
  {
    id: 'band_street_bass',
    label: '🎸 Bass Panggung',
    footprint: { minX: 10.05, maxX: 10.95, minY: 20.65, maxY: 21.55 },
    seat: { gx: 10.5, gy: 21.1, direction: 'down_left' },
    exitSpot: { gx: 10.5, gy: 22.7 },
    mode: 'mode_chat',
  },
  {
    id: 'band_street_maracas',
    label: '🪇 Marakas Panggung',
    footprint: { minX: 11.0, maxX: 11.9, minY: 21.35, maxY: 22.25 },
    seat: { gx: 11.45, gy: 21.8, direction: 'down_left' },
    exitSpot: { gx: 11.45, gy: 22.9 },
    mode: 'mode_chat',
  },
];

export const STREET_SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  STREET_SEATS.map((s) => [s.id, s])
);

export function isStreetBlockedGrid(gx: number, gy: number): boolean {
  if (
    gx < STREET_WALKABLE.minX ||
    gx > STREET_WALKABLE.maxX ||
    gy < STREET_WALKABLE.minY ||
    gy > STREET_WALKABLE.maxY
  ) {
    return true;
  }
  const pad = 0.22;
  for (const b of STREET_OBSTACLES) {
    if (gx + pad > b.minX && gx - pad < b.maxX && gy + pad > b.minY && gy - pad < b.maxY) {
      return true;
    }
  }
  return false;
}

export function isInStreetGatePortalPad(gx: number, gy: number): boolean {
  const p = STREET_PROPS.apartmentGate.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isInStreetForestBusPad(gx: number, gy: number): boolean {
  const p = STREET_PROPS.forestBusStop.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isInStreetBeachBusPad(gx: number, gy: number): boolean {
  const p = STREET_PROPS.beachBusStop.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isInStreetNightMarketPad(gx: number, gy: number): boolean {
  const p = STREET_PROPS.nightMarketGate.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function findStreetClickableSpotAtGrid(gx: number, gy: number): ClickableSpot | null {
  for (const s of STREET_SEATS) {
    const b = s.footprint;
    if (gx >= b.minX && gx <= b.maxX && gy >= b.minY && gy <= b.maxY) return s;
  }
  return null;
}

export function findStreetAutoSitSpot(
  gx: number,
  gy: number,
  others: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  for (const spot of STREET_SEATS) {
    if (Math.hypot(gx - spot.seat.gx, gy - spot.seat.gy) <= 0.42) {
      const taken = others.some(
        (o) => o.seatId === spot.id || Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.52
      );
      if (!taken) return spot;
    }
  }
  return null;
}

export function findStreetSeatExitTile(
  spot: ClickableSpot | null,
  curGx: number,
  curGy: number
): { gx: number; gy: number } {
  if (spot?.exitSpot && !isStreetBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return spot.exitSpot;
  }
  for (const [dx, dy] of [
    [0, 1.0],
    [0, -1.0],
    [1.0, 0],
    [-1.0, 0],
  ]) {
    if (!isStreetBlockedGrid(curGx + dx, curGy + dy)) {
      return {
        gx: Math.round((curGx + dx) * 100) / 100,
        gy: Math.round((curGy + dy) * 100) / 100,
      };
    }
  }
  return { gx: curGx, gy: curGy };
}

/** A* Pathfinding resolusi 0.5 tile pada grid Jalan Kompleks 36x28 */
export function findStreetAStarPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number
): Array<{ gx: number; gy: number }> {
  const step = 0.5;
  const cols = Math.ceil(STREET_GRID_W / step);
  const rows = Math.ceil(STREET_GRID_H / step);
  const toCell = (gx: number, gy: number) => ({
    cx: Math.max(0, Math.min(cols - 1, Math.round(gx / step))),
    cy: Math.max(0, Math.min(rows - 1, Math.round(gy / step))),
  });
  const key = (cx: number, cy: number) => cy * cols + cx;

  const s = toCell(startGx, startGy);
  let g = toCell(goalGx, goalGy);

  if (isStreetBlockedGrid(g.cx * step, g.cy * step)) {
    let found = false;
    for (let rad = 1; rad <= 5 && !found; rad++) {
      for (let dy = -rad; dy <= rad && !found; dy++) {
        for (let dx = -rad; dx <= rad && !found; dx++) {
          const nx = g.cx + dx;
          const ny = g.cy + dy;
          if (!isStreetBlockedGrid(nx * step, ny * step)) {
            g = { cx: nx, cy: ny };
            found = true;
          }
        }
      }
    }
    if (!found) return [];
  }

  const startK = key(s.cx, s.cy);
  const goalK = key(g.cx, g.cy);
  if (startK === goalK) return [{ gx: g.cx * step, gy: g.cy * step }];

  const open: number[] = [startK];
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startK, 0]]);
  const fScore = new Map<number, number>([[startK, Math.hypot(g.cx - s.cx, g.cy - s.cy)]]);
  const closed = new Set<number>();

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let iter = 0;
  while (open.length > 0 && iter < 1600) {
    iter++;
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
      const rev: Array<{ gx: number; gy: number }> = [];
      let p: number | undefined = cur;
      while (p !== undefined && p !== startK) {
        rev.push({ gx: (p % cols) * step, gy: Math.floor(p / cols) * step });
        p = cameFrom.get(p);
      }
      rev.reverse();
      return rev;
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
      if (closed.has(nk)) continue;
      if (isStreetBlockedGrid(nx * step, ny * step)) continue;
      if (dx !== 0 && dy !== 0) {
        if (isStreetBlockedGrid((cx + dx) * step, cy * step) || isStreetBlockedGrid(cx * step, (cy + dy) * step)) {
          continue;
        }
      }
      const tentG = curG + cost;
      if (tentG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, cur);
        gScore.set(nk, tentG);
        fScore.set(nk, tentG + Math.hypot(g.cx - nx, g.cy - ny));
        if (!open.includes(nk)) open.push(nk);
      }
    }
  }
  return [];
}
