import type { ClickableSpot, Direction, GridBox } from '../types';

export const NIGHT_MARKET_GRID_W = 32;
export const NIGHT_MARKET_GRID_H = 24;

export const NIGHT_MARKET_SPAWN = { gx: 6.8, gy: 12.2, direction: 'down_right' as Direction };

export const NIGHT_MARKET_PROPS = {
  exitGate: {
    // Gerbang Lampion Barat -> kembali ke Jalan Kompleks & Kafe
    footprint: { minX: 4.1, maxX: 5.1, minY: 10.6, maxY: 13.8 } as GridBox,
    portalPad: { minX: 5.15, maxX: 6.0, minY: 10.9, maxY: 13.5 } as GridBox,
    interactSpot: { gx: 6.2, gy: 12.2, direction: 'up_left' as Direction },
    promptAnchor: { gx: 4.6, gy: 12.2, gz: 38 },
    interactRadius: 2.1,
  },
  snackStall: {
    // Gerobak Jajanan (Sate Ayam, Martabak Manis, Jagung Bakar Keju)
    footprint: { minX: 8.6, maxX: 13.0, minY: 5.4, maxY: 7.4 } as GridBox,
    interactSpot: { gx: 10.8, gy: 8.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 10.8, gy: 6.2, gz: 34 },
    interactRadius: 2.35,
  },
  ringTossStall: {
    // Stand Lempar Gelang (Ring Toss 15 koin!)
    footprint: { minX: 18.8, maxX: 23.4, minY: 5.4, maxY: 7.4 } as GridBox,
    interactSpot: { gx: 21.1, gy: 8.2, direction: 'up_right' as Direction },
    promptAnchor: { gx: 21.1, gy: 6.2, gz: 34 },
    interactRadius: 2.35,
  },
  fireworksStall: {
    // Penjual Kembang Api (20 koin) & Lentera Terbang (15 koin)
    footprint: { minX: 21.2, maxX: 25.4, minY: 16.0, maxY: 17.9 } as GridBox,
    interactSpot: { gx: 23.3, gy: 15.2, direction: 'down_right' as Direction },
    promptAnchor: { gx: 23.3, gy: 16.9, gz: 34 },
    interactRadius: 2.35,
  },
  carousel: {
    // Komidi Putar Mini di tengah alun-alun Pasar Malam (6 kursi melingkar berputar!)
    cx: 16.0,
    cy: 12.2,
    coreBox: { minX: 15.2, maxX: 16.8, minY: 11.4, maxY: 13.0 } as GridBox,
    orbitRadius: 1.65,
    seatCount: 6,
    interactRadius: 2.85,
  },
};

export const NIGHT_MARKET_OBSTACLES: GridBox[] = [
  NIGHT_MARKET_PROPS.exitGate.footprint,
  NIGHT_MARKET_PROPS.snackStall.footprint,
  NIGHT_MARKET_PROPS.ringTossStall.footprint,
  NIGHT_MARKET_PROPS.fireworksStall.footprint,
  NIGHT_MARKET_PROPS.carousel.coreBox, // Tiang tengah Komidi Putar (ring kursi tetap bisa dimasuki/auto-sit!)
  // Dekorasi tenda pojok / tiang lampion tepi
  { minX: 8.8, maxX: 11.6, minY: 16.8, maxY: 17.8 }, // Meja piknik jajanan selatan
];

/** Hitung koordinat dunia tiap 6 kursi Komidi Putar Mini yang berputar melingkar pelan! */
export function getCarouselSeatWorldPos(
  slotIdx: number,
  timeSec: number
): { gx: number; gy: number; direction: Direction } {
  const c = NIGHT_MARKET_PROPS.carousel;
  const angle = timeSec * 0.55 + (slotIdx * Math.PI * 2) / c.seatCount;
  const gx = c.cx + Math.cos(angle) * c.orbitRadius;
  const gy = c.cy + Math.sin(angle) * c.orbitRadius;
  // Arah hadap tangensial mengikuti arah putaran komidi putar
  const tx = -Math.sin(angle);
  const ty = Math.cos(angle);
  const direction: Direction =
    ty >= 0 ? (tx >= 0 ? 'down_right' : 'down_left') : tx >= 0 ? 'up_right' : 'up_left';
  return { gx, gy, direction };
}

export const NIGHT_MARKET_SEATS: ClickableSpot[] = [
  // 2 Bangku kayu dekat Gerobak Jajanan & Meja Piknik Selatan
  {
    id: 'nm_bench_1',
    label: 'Bangku Sate Kiri',
    footprint: { minX: 8.8, maxX: 11.5, minY: 15.8, maxY: 16.6 },
    seat: { gx: 10.15, gy: 16.2, direction: 'down_right' },
    exitSpot: { gx: 10.15, gy: 15.1 },
    mode: 'mode_chat',
  },
  {
    id: 'nm_bench_2',
    label: 'Bangku Sate Kanan',
    footprint: { minX: 12.2, maxX: 14.0, minY: 16.4, maxY: 17.4 },
    seat: { gx: 13.1, gy: 16.9, direction: 'down_left' },
    exitSpot: { gx: 13.1, gy: 15.6 },
    mode: 'mode_phone',
  },
  // 6 Kursi Komidi Putar Mini (posisi dinamis mengikuti rotasi di HangoutCanvas!)
  ...Array.from({ length: 6 }, (_, i) => {
    const base = getCarouselSeatWorldPos(i, 0);
    return {
      id: `carousel_${i}`,
      label: `Komidi Putar #${i + 1}`,
      footprint: {
        minX: base.gx - 0.45,
        maxX: base.gx + 0.45,
        minY: base.gy - 0.45,
        maxY: base.gy + 0.45,
      },
      seat: base,
      exitSpot: {
        gx: NIGHT_MARKET_PROPS.carousel.cx + Math.cos((i * Math.PI * 2) / 6) * 2.75,
        gy: NIGHT_MARKET_PROPS.carousel.cy + Math.sin((i * Math.PI * 2) / 6) * 2.75,
      },
      mode: 'mode_relax' as const,
    };
  }),
];

export const NIGHT_MARKET_SEAT_BY_ID: Record<string, ClickableSpot> = Object.fromEntries(
  NIGHT_MARKET_SEATS.map((s) => [s.id, s])
);

export function isInNightMarketExitPad(gx: number, gy: number): boolean {
  const p = NIGHT_MARKET_PROPS.exitGate.portalPad;
  return gx >= p.minX && gx <= p.maxX && gy >= p.minY && gy <= p.maxY;
}

export function isNightMarketBlockedGrid(gx: number, gy: number): boolean {
  if (gx < 5.0 || gx > 27.0 || gy < 5.2 || gy > 19.2) return true;
  const pad = 0.22;
  for (const b of NIGHT_MARKET_OBSTACLES) {
    if (gx >= b.minX - pad && gx <= b.maxX + pad && gy >= b.minY - pad && gy <= b.maxY + pad) {
      return true;
    }
  }
  return false;
}

/** Cari slot kursi Komidi Putar kosong terdekat saat berjalan ke tepi platform atau klik Komidi Putar! */
export function findFreeCarouselSeat(
  gx: number,
  gy: number,
  timeSec: number,
  others: Array<{ gx: number; gy: number; seatId?: string | null }>
): ClickableSpot | null {
  const c = NIGHT_MARKET_PROPS.carousel;
  const distCenter = Math.hypot(gx - c.cx, gy - c.cy);
  if (distCenter > c.interactRadius) return null;

  const takenIds = new Set(others.map((o) => o.seatId).filter(Boolean));
  let bestSpot: ClickableSpot | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < c.seatCount; i++) {
    const sid = `carousel_${i}`;
    if (takenIds.has(sid)) continue;
    const pos = getCarouselSeatWorldPos(i, timeSec);
    const d = Math.hypot(gx - pos.gx, gy - pos.gy);
    if (d < bestDist) {
      bestDist = d;
      bestSpot = NIGHT_MARKET_SEAT_BY_ID[sid];
    }
  }
  return bestSpot;
}

export function findNightMarketClickableSpotAtGrid(
  gx: number,
  gy: number,
  timeSec = 0,
  others: Array<{ gx: number; gy: number; seatId?: string | null }> = []
): ClickableSpot | null {
  // Klik area Komidi Putar -> pilih kursi kosong terdekat!
  const c = NIGHT_MARKET_PROPS.carousel;
  if (Math.hypot(gx - c.cx, gy - c.cy) <= 2.35) {
    return findFreeCarouselSeat(gx, gy, timeSec, others);
  }
  for (const s of NIGHT_MARKET_SEATS) {
    if (s.id.startsWith('carousel_')) continue;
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

export function findNightMarketAutoSitSpot(
  gx: number,
  gy: number,
  others: Array<{ gx: number; gy: number; seatId?: string | null }>,
  timeSec = 0
): ClickableSpot | null {
  // Auto-sit pada piringan Komidi Putar saat karakter melangkah ke tepi wahana!
  const c = NIGHT_MARKET_PROPS.carousel;
  const distC = Math.hypot(gx - c.cx, gy - c.cy);
  if (distC >= 1.15 && distC <= 2.05) {
    const free = findFreeCarouselSeat(gx, gy, timeSec, others);
    if (free) return free;
  }
  for (const spot of NIGHT_MARKET_SEATS) {
    if (spot.id.startsWith('carousel_')) continue;
    const inside =
      gx >= spot.footprint.minX - 0.1 &&
      gx <= spot.footprint.maxX + 0.1 &&
      gy >= spot.footprint.minY - 0.1 &&
      gy <= spot.footprint.maxY + 0.1;
    if (!inside) continue;
    const occupied = others.some(
      (o) => o.seatId === spot.id || Math.hypot(o.gx - spot.seat.gx, o.gy - spot.seat.gy) < 0.52
    );
    if (!occupied) return spot;
  }
  return null;
}

export function findNightMarketSeatExitTile(
  spot: ClickableSpot | null | undefined,
  curGx: number,
  curGy: number
): { gx: number; gy: number } {
  if (spot?.id.startsWith('carousel_')) {
    const c = NIGHT_MARKET_PROPS.carousel;
    const ang = Math.atan2(curGy - c.cy, curGx - c.cx);
    const ex = Math.round((c.cx + Math.cos(ang) * 2.85) * 100) / 100;
    const ey = Math.round((c.cy + Math.sin(ang) * 2.85) * 100) / 100;
    if (!isNightMarketBlockedGrid(ex, ey)) return { gx: ex, gy: ey };
    return { gx: 16.0, gy: 15.2 };
  }
  if (spot?.exitSpot && !isNightMarketBlockedGrid(spot.exitSpot.gx, spot.exitSpot.gy)) {
    return { ...spot.exitSpot };
  }
  return { gx: NIGHT_MARKET_SPAWN.gx, gy: NIGHT_MARKET_SPAWN.gy };
}

export function findNightMarketAStarPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number
): Array<{ gx: number; gy: number }> {
  const step = 0.5;
  const cols = Math.ceil(NIGHT_MARKET_GRID_W / step);
  const rows = Math.ceil(NIGHT_MARKET_GRID_H / step);
  const toNode = (g: number, max: number) => Math.max(0, Math.min(max - 1, Math.round(g / step)));
  const sX = toNode(startGx, cols);
  const sY = toNode(startGy, rows);
  let gX = toNode(goalGx, cols);
  let gY = toNode(goalGy, rows);

  const blocked = (nx: number, ny: number) => isNightMarketBlockedGrid(nx * step, ny * step);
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
