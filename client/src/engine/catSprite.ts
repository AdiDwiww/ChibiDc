import type { CatBehavior, Direction } from '../types';

export const CAT_SPRITE_SIZE = 24;

const OUTLINE = '#1b1624';

interface CatPalette {
  body: string;
  bodyShade: string;
  belly: string;
  stripe: string;
  earInner: string;
  eye: string;
}

const CAT_PALETTES: Record<'orange_white' | 'black_white', CatPalette> = {
  orange_white: {
    body: '#f59e42',
    bodyShade: '#d97724',
    belly: '#fff7ed',
    stripe: '#b45309',
    earInner: '#fda4af',
    eye: '#1b1624',
  },
  black_white: {
    body: '#2a2a38',
    bodyShade: '#181822',
    belly: '#f8fafc',
    stripe: '#475569',
    earInner: '#f472b6',
    eye: '#4ade80',
  },
};

const catCache = new Map<string, HTMLCanvasElement>();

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

function renderCatSprite(
  theme: 'orange_white' | 'black_white',
  state: CatBehavior,
  dir: Direction,
  frame: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CAT_SPRITE_SIZE;
  c.height = CAT_SPRITE_SIZE;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const p = CAT_PALETTES[theme];
  const facingRight = dir === 'down_right' || dir === 'up_right';
  const facingBack = dir === 'up_left' || dir === 'up_right';
  const f = frame % 2;

  ctx.save();
  if (!facingRight) {
    ctx.translate(CAT_SPRITE_SIZE, 0);
    ctx.scale(-1, 1);
  }

  if (state === 'sleep') {
    // Kucing tidur melingkar seperti bola roti cozy
    const breath = f === 1 ? -1 : 0;
    ctx.fillStyle = p.bodyShade;
    ctx.fillRect(6, 15 + breath, 12, 6);
    ctx.fillStyle = p.body;
    ctx.fillRect(5, 13 + breath, 13, 6);
    ctx.fillRect(7, 12 + breath, 9, 2);
    // Garis punggung
    ctx.fillStyle = p.stripe;
    ctx.fillRect(9, 13 + breath, 2, 2);
    ctx.fillRect(13, 13 + breath, 2, 2);
    // Kepala mungil melingkar di kanan + telinga
    ctx.fillStyle = p.body;
    ctx.fillRect(14, 14 + breath, 5, 5);
    ctx.fillRect(15, 12 + breath, 2, 2);
    ctx.fillRect(18, 12 + breath, 1, 2);
    ctx.fillStyle = p.belly;
    ctx.fillRect(15, 17 + breath, 4, 2);
    // Mata terpejam
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(16, 16 + breath, 2, 1);
    // Ekor melingkar depan
    ctx.fillStyle = p.belly;
    ctx.fillRect(6, 19, 6, 2);
  } else if (state === 'sit') {
    const tailShift = f === 1 ? 1 : 0;
    // Ekor di kiri bergoyang lembut
    ctx.fillStyle = p.bodyShade;
    ctx.fillRect(4, 15 - tailShift, 2, 5);
    ctx.fillRect(5, 19, 3, 2);
    ctx.fillStyle = p.belly;
    ctx.fillRect(4, 14 - tailShift, 2, 2);

    // Badan duduk tegak gemoy
    ctx.fillStyle = p.body;
    ctx.fillRect(7, 13, 9, 7);
    ctx.fillStyle = p.belly;
    ctx.fillRect(11, 15, 5, 5);
    // Kaki depan putih mungil
    ctx.fillStyle = p.belly;
    ctx.fillRect(10, 19, 2, 2);
    ctx.fillRect(14, 19, 2, 2);

    // Kepala chibi besar
    ctx.fillStyle = p.body;
    ctx.fillRect(8, 6, 10, 8);
    // Telinga segitiga
    ctx.fillRect(8, 4, 3, 2);
    ctx.fillRect(15, 4, 3, 2);
    ctx.fillStyle = p.earInner;
    ctx.fillRect(9, 5, 1, 1);
    ctx.fillRect(16, 5, 1, 1);
    // Garis dahi
    ctx.fillStyle = p.stripe;
    ctx.fillRect(12, 6, 2, 2);

    if (!facingBack) {
      // Pipi/moncong putih
      ctx.fillStyle = p.belly;
      ctx.fillRect(10, 11, 7, 3);
      // Mata ekspresif
      ctx.fillStyle = p.eye;
      ctx.fillRect(10, 9, 2, 2);
      ctx.fillRect(15, 9, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, 9, 1, 1);
      ctx.fillRect(15, 9, 1, 1);
      // Hidung pink
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(13, 11, 1, 1);
    }
  } else {
    // Walk 2-frame
    const step = f === 0 ? 0 : 1;
    // Ekor terangkat ceria
    ctx.fillStyle = p.bodyShade;
    ctx.fillRect(3, 10 + step, 2, 5);
    ctx.fillRect(5, 14, 2, 2);
    ctx.fillStyle = p.belly;
    ctx.fillRect(3, 9 + step, 2, 2);

    // Badan jalan horizontal mungil
    ctx.fillStyle = p.body;
    ctx.fillRect(6, 13, 10, 6);
    ctx.fillStyle = p.stripe;
    ctx.fillRect(8, 13, 2, 2);
    ctx.fillRect(12, 13, 2, 2);
    ctx.fillStyle = p.belly;
    ctx.fillRect(8, 17, 7, 2);

    // Kaki melangkah bergantian
    ctx.fillStyle = p.belly;
    ctx.fillRect(7 + step, 19, 2, 2);
    ctx.fillRect(13 - step, 19, 2, 2);

    // Kepala chibi menghadap arah jalan
    ctx.fillStyle = p.body;
    ctx.fillRect(10, 6 + step, 9, 8);
    ctx.fillRect(10, 4 + step, 3, 2);
    ctx.fillRect(16, 4 + step, 3, 2);
    ctx.fillStyle = p.earInner;
    ctx.fillRect(11, 5 + step, 1, 1);
    ctx.fillRect(17, 5 + step, 1, 1);

    if (!facingBack) {
      ctx.fillStyle = p.belly;
      ctx.fillRect(12, 11 + step, 6, 3);
      ctx.fillStyle = p.eye;
      ctx.fillRect(12, 9 + step, 2, 2);
      ctx.fillRect(16, 9 + step, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12, 9 + step, 1, 1);
      ctx.fillRect(16, 9 + step, 1, 1);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(15, 11 + step, 1, 1);
    }
  }

  ctx.restore();
  applyPixelOutline(c);
  return c;
}

export function getCatSpriteFrame(
  theme: 'orange_white' | 'black_white',
  state: CatBehavior,
  dir: Direction,
  frame: number
): HTMLCanvasElement {
  const f = frame % 2;
  const key = `${theme}:${state}:${dir}:${f}`;
  let cached = catCache.get(key);
  if (!cached) {
    cached = renderCatSprite(theme, state, dir, f);
    catCache.set(key, cached);
  }
  return cached;
}
