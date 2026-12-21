import type { Direction } from '../types';

export const CHICKEN_SPRITE_SIZE = 20;

interface ChickenPalette {
  body: string;
  shade: string;
  wing: string;
  comb: string;
  beak: string;
  eye: string;
}

const CHICKEN_PALETTES: Record<'white' | 'brown' | 'cream', ChickenPalette> = {
  white: {
    body: '#f8fafc',
    shade: '#cbd5e1',
    wing: '#e2e8f0',
    comb: '#ef4444',
    beak: '#f59e0b',
    eye: '#1b1624',
  },
  brown: {
    body: '#b4693b',
    shade: '#854621',
    wing: '#9a542b',
    comb: '#dc2626',
    beak: '#fbbf24',
    eye: '#1b1624',
  },
  cream: {
    body: '#fde68a',
    shade: '#eab308',
    wing: '#facc15',
    comb: '#ef4444',
    beak: '#ea580c',
    eye: '#1b1624',
  },
};

const chickenCache = new Map<string, HTMLCanvasElement>();

function applyPixelOutline(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const src = ctx.getImageData(0, 0, w, h);
  const dst = ctx.createImageData(w, h);
  const s = src.data;
  const d = dst.data;

  // Outline #1b1624 -> (27, 22, 36)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (s[idx + 3] > 0) {
        d[idx] = s[idx];
        d[idx + 1] = s[idx + 1];
        d[idx + 2] = s[idx + 2];
        d[idx + 3] = s[idx + 3];
        continue;
      }
      let hasNeighbor = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && s[(ny * w + nx) * 4 + 3] > 0) {
          hasNeighbor = true;
          break;
        }
      }
      if (hasNeighbor) {
        d[idx] = 27;
        d[idx + 1] = 22;
        d[idx + 2] = 36;
        d[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(dst, 0, 0);
}

function renderChickenSprite(
  theme: 'white' | 'brown' | 'cream',
  state: 'walk' | 'peck' | 'idle',
  dir: Direction,
  frame: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CHICKEN_SPRITE_SIZE;
  c.height = CHICKEN_SPRITE_SIZE;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const p = CHICKEN_PALETTES[theme];
  const facingRight = dir === 'down_right' || dir === 'up_right';
  const f = frame % 2;

  ctx.save();
  if (!facingRight) {
    ctx.translate(CHICKEN_SPRITE_SIZE, 0);
    ctx.scale(-1, 1);
  }

  const isPeckDown = state === 'peck' && f === 1;
  const bob = state === 'walk' && f === 1 ? -1 : 0;

  // Kaki mungil oranye
  ctx.fillStyle = p.beak;
  if (state === 'walk') {
    ctx.fillRect(8 + f, 15, 1, 3);
    ctx.fillRect(11 - f, 15, 1, 3);
  } else {
    ctx.fillRect(8, 15, 1, 3);
    ctx.fillRect(11, 15, 1, 3);
  }

  // Ekor mungil mencuat di kiri
  ctx.fillStyle = p.shade;
  ctx.fillRect(4, 9 + bob, 2, 3);
  ctx.fillStyle = p.body;
  ctx.fillRect(5, 8 + bob, 2, 3);

  // Badan bulat chibi
  ctx.fillStyle = p.shade;
  ctx.fillRect(6, 12 + bob, 8, 4);
  ctx.fillStyle = p.body;
  ctx.fillRect(6, 9 + bob, 8, 5);
  // Sayap mungil
  ctx.fillStyle = p.wing;
  ctx.fillRect(7, 11 + bob, 4, 3);

  if (isPeckDown) {
    // Kepala menunduk mematuk tanah
    ctx.fillStyle = p.body;
    ctx.fillRect(12, 11, 5, 5);
    // Jengger merah
    ctx.fillStyle = p.comb;
    ctx.fillRect(13, 9, 3, 2);
    // Mata
    ctx.fillStyle = p.eye;
    ctx.fillRect(15, 13, 1, 1);
    // Paruh mematuk ke bawah
    ctx.fillStyle = p.beak;
    ctx.fillRect(16, 15, 2, 2);
  } else {
    // Kepala tegak chibi
    ctx.fillStyle = p.body;
    ctx.fillRect(10, 6 + bob, 6, 5);
    // Jengger merah imut di atas kepala
    ctx.fillStyle = p.comb;
    ctx.fillRect(11, 4 + bob, 3, 2);
    ctx.fillRect(14, 5 + bob, 1, 1);
    // Mata hitam ekspresif
    ctx.fillStyle = p.eye;
    ctx.fillRect(14, 8 + bob, 1, 1);
    // Paruh oranye + pial merah kecil
    ctx.fillStyle = p.beak;
    ctx.fillRect(16, 8 + bob, 2, 2);
    ctx.fillStyle = p.comb;
    ctx.fillRect(15, 10 + bob, 1, 1);
  }

  ctx.restore();
  applyPixelOutline(c);
  return c;
}

export function getChickenSpriteFrame(
  theme: 'white' | 'brown' | 'cream',
  state: 'walk' | 'peck' | 'idle',
  dir: Direction,
  frame: number
): HTMLCanvasElement {
  const f = frame % 2;
  const key = `${theme}:${state}:${dir}:${f}`;
  let cached = chickenCache.get(key);
  if (!cached) {
    cached = renderChickenSprite(theme, state, dir, f);
    chickenCache.set(key, cached);
  }
  return cached;
}
