import { GRID_SIZE, isBlockedGrid } from '../config/roomLayout';

// Resolusi A* 0.5 tile (80x80 sel untuk peta 40x40 -> presisi menembus pintu 2-tile & celah furnitur)
const SUB = 2;
const N = GRID_SIZE * SUB; // 80
const TOTAL = N * N; // 6400

// Pre-baked navigation obstacle grid (dibangun sekali saat pertama dipakai)
let navBlocked: Uint8Array | null = null;

function ensureNavGrid(): Uint8Array {
  if (navBlocked) return navBlocked;
  const grid = new Uint8Array(TOTAL);
  for (let cy = 0; cy < N; cy++) {
    for (let cx = 0; cx < N; cx++) {
      const gx = cx / SUB;
      const gy = cy / SUB;
      grid[cy * N + cx] = isBlockedGrid(gx, gy) ? 1 : 0;
    }
  }
  navBlocked = grid;
  return grid;
}

function hasClearLineGrid(x0: number, y0: number, x1: number, y1: number): boolean {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.ceil(dist * 7));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (isBlockedGrid(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) {
      return false;
    }
  }
  return true;
}

function findNearestWalkableCell(cx: number, cy: number, blocked: Uint8Array): { x: number; y: number } {
  if (cx >= 1 && cx < N - 1 && cy >= 1 && cy < N - 1 && !blocked[cy * N + cx]) {
    return { x: cx, y: cy };
  }
  for (let r = 1; r <= 10; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 1 && nx < N - 1 && ny >= 1 && ny < N - 1 && !blocked[ny * N + nx]) {
          return { x: nx, y: ny };
        }
      }
    }
  }
  return { x: cx, y: cy };
}

class MinHeap {
  private nodes: number[] = [];
  private scores: number[] = [];

  get size(): number {
    return this.nodes.length;
  }

  push(node: number, score: number): void {
    this.nodes.push(node);
    this.scores.push(score);
    let i = this.nodes.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.scores[p] <= this.scores[i]) break;
      this.swap(i, p);
      i = p;
    }
  }

  pop(): number {
    const top = this.nodes[0];
    const lastN = this.nodes.pop()!;
    const lastS = this.scores.pop()!;
    if (this.nodes.length > 0) {
      this.nodes[0] = lastN;
      this.scores[0] = lastS;
      let i = 0;
      const len = this.nodes.length;
      while (true) {
        const l = (i << 1) + 1;
        const r = l + 1;
        let smallest = i;
        if (l < len && this.scores[l] < this.scores[smallest]) smallest = l;
        if (r < len && this.scores[r] < this.scores[smallest]) smallest = r;
        if (smallest === i) break;
        this.swap(i, smallest);
        i = smallest;
      }
    }
    return top;
  }

  private swap(a: number, b: number): void {
    const tn = this.nodes[a];
    this.nodes[a] = this.nodes[b];
    this.nodes[b] = tn;
    const ts = this.scores[a];
    this.scores[a] = this.scores[b];
    this.scores[b] = ts;
  }
}

const DIRS: ReadonlyArray<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

/**
 * A* Pathfinding lengkap pada grid 40x40 (sub-grid 80x80) dengan anti corner-cutting
 * dan line-of-sight smoothing untuk navigasi mulus antar 6 kamar, ruang tengah, teras, taman & kolam.
 */
export function findAStarPath(
  fromGx: number,
  fromGy: number,
  toGx: number,
  toGy: number
): Array<{ gx: number; gy: number }> {
  if (!isBlockedGrid(toGx, toGy) && hasClearLineGrid(fromGx, fromGy, toGx, toGy)) {
    return [{ gx: toGx, gy: toGy }];
  }

  const blocked = ensureNavGrid();
  const clampCell = (v: number) => Math.max(1, Math.min(N - 2, Math.round(v * SUB)));

  const start = findNearestWalkableCell(clampCell(fromGx), clampCell(fromGy), blocked);
  const goal = findNearestWalkableCell(clampCell(toGx), clampCell(toGy), blocked);

  const startIdx = start.y * N + start.x;
  const goalIdx = goal.y * N + goal.x;
  if (startIdx === goalIdx) {
    return [{ gx: goal.x / SUB, gy: goal.y / SUB }];
  }

  const gScore = new Float32Array(TOTAL);
  gScore.fill(1e9);
  const parent = new Int32Array(TOTAL);
  parent.fill(-1);
  const closed = new Uint8Array(TOTAL);

  const heap = new MinHeap();
  gScore[startIdx] = 0;

  const heuristic = (ax: number, ay: number) => {
    const dx = Math.abs(ax - goal.x);
    const dy = Math.abs(ay - goal.y);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };

  heap.push(startIdx, heuristic(start.x, start.y));

  let found = false;
  let expansions = 0;

  while (heap.size > 0 && expansions < 5000) {
    const curr = heap.pop();
    if (closed[curr]) continue;
    closed[curr] = 1;
    expansions++;

    if (curr === goalIdx) {
      found = true;
      break;
    }

    const cx = curr % N;
    const cy = Math.floor(curr / N);
    const currG = gScore[curr];

    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 1 || nx >= N - 1 || ny < 1 || ny >= N - 1) continue;

      const nIdx = ny * N + nx;
      if (closed[nIdx] || blocked[nIdx]) continue;

      // Cegah corner-cutting melewati ujung dinding/pintu
      if (dx !== 0 && dy !== 0) {
        if (blocked[cy * N + nx] || blocked[ny * N + cx]) continue;
      }

      const tentativeG = currG + cost;
      if (tentativeG < gScore[nIdx]) {
        gScore[nIdx] = tentativeG;
        parent[nIdx] = curr;
        heap.push(nIdx, tentativeG + heuristic(nx, ny));
      }
    }
  }

  if (!found) {
    return [];
  }

  // Rekonstruksi jalur
  const raw: Array<{ gx: number; gy: number }> = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    raw.push({ gx: (trace % N) / SUB, gy: Math.floor(trace / N) / SUB });
    trace = parent[trace];
  }
  raw.reverse();

  if (raw.length > 0 && !isBlockedGrid(toGx, toGy)) {
    raw[raw.length - 1] = { gx: toGx, gy: toGy };
  }

  // Line-of-sight smoothing agar karakter berjalan alami tanpa zig-zag
  const smooth: Array<{ gx: number; gy: number }> = [];
  let anchor = { gx: fromGx, gy: fromGy };
  let i = 0;
  while (i < raw.length) {
    let furthest = i;
    for (let j = Math.min(raw.length - 1, i + 14); j > i; j--) {
      if (hasClearLineGrid(anchor.gx, anchor.gy, raw[j].gx, raw[j].gy)) {
        furthest = j;
        break;
      }
    }
    smooth.push(raw[furthest]);
    anchor = raw[furthest];
    i = furthest + 1;
  }

  return smooth;
}
