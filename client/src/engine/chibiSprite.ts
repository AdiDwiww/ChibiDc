import { SLOTS, SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import type { AvatarConfig, CharacterState, Direction, HairStyle, OutfitStyle } from '../types';

/**
 * Modul Sprite Karakter Pixel Chibi 2.5D Isometrik (32x36)
 * --------------------------------------------------------
 * - 8 gaya rambut/kepala cowok & cewek (termasuk Hijab dengan warna kustom)
 * - 5 gaya outfit (Hoodie, Kemeja Santai, Cardigan, Jas Lab Putih, Jaket) + aksen jurusan
 * - Pose lengkap: idle, walk (4 diagonal), swim (pelampung), sleep (rebah di kasur),
 *   mode_chat, mode_phone, mode_relax, dan interaksi 8 kamar jurusan
 * - Outline gelap 1px (#1b1624) otomatis mengelilingi seluruh siluet
 */
export interface ChibiSpriteProvider {
  getFrame(
    avatar: AvatarConfig,
    state: CharacterState,
    direction: Direction,
    animFrame: number
  ): HTMLCanvasElement;
  clearCache?(): void;
}

const OUTLINE_HEX = '#1b1624';
const OUTLINE_RGB: [number, number, number] = [0x1b, 0x16, 0x24];
const EYE_DARK = '#1b1624';
const EYE_TINT = '#3b2e52';
const BLUSH_COLOR = '#f28b9c';
const SHOE_COLOR = '#322638';
const SHOE_LIGHT = '#52405e';
const PANTS_COLOR = '#3a344c';

function clampChannel(val: number): number {
  return Math.max(0, Math.min(255, Math.round(val)));
}

function adjustHexColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = clampChannel(parseInt(clean.slice(0, 2), 16) + amount);
  const g = clampChannel(parseInt(clean.slice(2, 4), 16) + amount);
  const b = clampChannel(parseInt(clean.slice(4, 6), 16) + amount);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function applyPixelOutline(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  const src = img.data;
  const out = new Uint8ClampedArray(src);

  const isSolid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return src[(y * w + x) * 4 + 3] > 200;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (src[idx + 3] > 200) continue;

      if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
        out[idx] = OUTLINE_RGB[0];
        out[idx + 1] = OUTLINE_RGB[1];
        out[idx + 2] = OUTLINE_RGB[2];
        out[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}

/** Layer rambut belakang untuk gaya rambut panjang / ponytail (digambar di belakang badan) */
function drawHairBackLayer(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  style: HairStyle,
  hair: string,
  hairDark: string
) {
  if (style === 'long_straight') {
    px(ctx, hx - 1, hy + 6, 20, 18, hairDark);
    px(ctx, hx, hy + 6, 18, 16, hair);
    px(ctx, hx + 1, hy + 20, 16, 4, hairDark);
  } else if (style === 'ponytail') {
    // Cepol / kuncir tinggi di sisi kiri-belakang kepala
    px(ctx, hx - 4, hy + 1, 6, 6, hair);
    px(ctx, hx - 5, hy + 5, 5, 7, hairDark);
    px(ctx, hx - 2, hy + 2, 2, 2, '#f472b6'); // ikat rambut mungil
  } else if (style === 'bob') {
    px(ctx, hx - 1, hy + 6, 20, 11, hairDark);
    px(ctx, hx, hy + 6, 18, 10, hair);
  }
}

function drawHeadBase(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facingBack: boolean,
  isHijab: boolean,
  skin: string,
  skinShadow: string
) {
  px(ctx, hx + 2, hy, 14, 15, skin);
  px(ctx, hx + 1, hy + 2, 16, 12, skin);
  px(ctx, hx, hy + 4, 18, 9, skin);

  if (!isHijab) {
    px(ctx, hx - 1, hy + 8, 1, 3, skinShadow);
    if (facingBack) {
      px(ctx, hx + 18, hy + 8, 1, 3, skinShadow);
    }
  }

  px(ctx, hx + 2, hy + 13, 14, 2, skinShadow);
  px(ctx, hx + 3, hy + 15, 12, 1, OUTLINE_HEX);
}

function drawHairOrHijab(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facingBack: boolean,
  style: HairStyle,
  hair: string,
  hairDark: string,
  hairLight: string
) {
  // 1. HIJAB — membungkus kepala dengan rapi & jatuh lembut menutupi bahu/dada
  if (style === 'hijab') {
    px(ctx, hx + 2, hy - 2, 14, 3, hair);
    px(ctx, hx, hy, 18, 5, hair);
    px(ctx, hx + 4, hy - 1, 8, 2, hairLight);
    if (facingBack) {
      px(ctx, hx - 1, hy + 2, 20, 15, hair);
      px(ctx, hx, hy + 14, 18, 7, hairDark);
      px(ctx, hx + 2, hy + 4, 10, 2, hairLight);
    } else {
      // Bingkai kerudung lembut di kiri-kanan wajah + lipatan dagu & dada
      px(ctx, hx - 1, hy + 2, 5, 13, hair);
      px(ctx, hx + 15, hy + 2, 4, 12, hair);
      px(ctx, hx, hy + 13, 18, 4, hair);
      px(ctx, hx + 2, hy + 16, 14, 5, hair);
      px(ctx, hx + 3, hy + 19, 12, 2, hairDark);
      // Garis lipatan dalam hijab
      px(ctx, hx + 3, hy + 4, 1, 9, hairDark);
      px(ctx, hx + 15, hy + 4, 1, 9, hairDark);
      px(ctx, hx + 4, hy + 15, 10, 1, hairDark);
    }
    return;
  }

  // Mahkota rambut dasar
  px(ctx, hx + 3, hy - 2, 12, 2, hair);
  px(ctx, hx + 1, hy - 1, 16, 4, hair);
  px(ctx, hx, hy + 1, 18, 4, hair);
  px(ctx, hx + 4, hy, 4, 1, hairLight);
  px(ctx, hx + 10, hy, 3, 1, hairLight);

  if (facingBack) {
    px(ctx, hx, hy + 2, 17, 12, hair);
    px(ctx, hx + 1, hy + 12, 15, 3, hairDark);
    if (style === 'undercut') {
      // Bagian bawah belakang tercukur rapi lebih gelap/tipis
      px(ctx, hx + 1, hy + 10, 15, 4, hairDark);
    } else if (style === 'messy') {
      px(ctx, hx + 2, hy - 3, 3, 2, hair);
      px(ctx, hx + 11, hy - 3, 3, 2, hair);
    }
    return;
  }

  // Gaya rambut depan 3/4 diagonal (down_right)
  if (style === 'short_neat') {
    px(ctx, hx - 1, hy + 3, 4, 7, hair);
    px(ctx, hx + 3, hy + 4, 5, 2, hair);
    px(ctx, hx + 9, hy + 4, 7, 2, hair);
    px(ctx, hx + 15, hy + 4, 3, 4, hair);
  } else if (style === 'middle_part') {
    // Belah tengah (curtain bangs terbuka di tengah dahi)
    px(ctx, hx - 1, hy + 3, 5, 9, hair);
    px(ctx, hx + 4, hy + 4, 4, 4, hair);
    px(ctx, hx + 11, hy + 4, 5, 4, hair);
    px(ctx, hx + 15, hy + 4, 3, 6, hair);
    px(ctx, hx + 4, hy + 7, 2, 1, hairDark);
    px(ctx, hx + 13, hy + 7, 2, 1, hairDark);
  } else if (style === 'messy') {
    // Messy / fluffy dengan jambul & helai acak lucu
    px(ctx, hx + 2, hy - 3, 4, 2, hair);
    px(ctx, hx + 8, hy - 4, 4, 3, hair);
    px(ctx, hx + 13, hy - 3, 3, 2, hair);
    px(ctx, hx - 2, hy + 4, 5, 7, hair);
    px(ctx, hx + 3, hy + 4, 4, 4, hair);
    px(ctx, hx + 8, hy + 4, 4, 3, hair);
    px(ctx, hx + 13, hy + 4, 5, 4, hair);
    px(ctx, hx + 4, hy + 7, 2, 1, hairDark);
  } else if (style === 'undercut') {
    // Undercut: mahkota tebal miring ke kanan, samping kiri tercukur pendek
    px(ctx, hx + 3, hy - 3, 13, 4, hair);
    px(ctx, hx + 6, hy - 2, 6, 1, hairLight);
    px(ctx, hx, hy + 5, 3, 5, hairDark); // sisi fade
    px(ctx, hx + 4, hy + 4, 12, 2, hair);
    px(ctx, hx + 14, hy + 4, 4, 3, hair);
  } else if (style === 'long_straight') {
    px(ctx, hx - 1, hy + 3, 5, 13, hair);
    px(ctx, hx + 15, hy + 3, 4, 12, hair);
    px(ctx, hx + 4, hy + 4, 5, 3, hair);
    px(ctx, hx + 10, hy + 4, 5, 3, hair);
  } else if (style === 'bob') {
    // Bob bulat manis membingkai pipi
    px(ctx, hx - 2, hy + 3, 5, 11, hair);
    px(ctx, hx - 1, hy + 12, 4, 2, hairDark);
    px(ctx, hx + 15, hy + 3, 4, 10, hair);
    px(ctx, hx + 4, hy + 4, 11, 3, hair);
  } else if (style === 'ponytail') {
    px(ctx, hx - 1, hy + 3, 4, 8, hair);
    px(ctx, hx + 3, hy + 4, 5, 3, hair);
    px(ctx, hx + 9, hy + 4, 6, 3, hair);
    px(ctx, hx + 15, hy + 4, 3, 6, hair);
  }
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facingBack: boolean,
  state: CharacterState,
  majorAccent: string,
  blink: boolean
) {
  if (facingBack) return;

  const isSleeping = state === 'sleep';
  const eyesClosed = isSleeping || state === 'shower' || blink;

  if (eyesClosed) {
    px(ctx, hx + 5, hy + 9, 3, 1, EYE_DARK);
    px(ctx, hx + 13, hy + 9, 3, 1, EYE_DARK);
    if (isSleeping) {
      px(ctx, hx + 6, hy + 10, 1, 1, EYE_DARK);
      px(ctx, hx + 14, hy + 10, 1, 1, EYE_DARK);
    }
  } else {
    px(ctx, hx + 5, hy + 7, 3, 4, EYE_DARK);
    px(ctx, hx + 13, hy + 7, 3, 4, EYE_DARK);
    px(ctx, hx + 6, hy + 9, 2, 2, EYE_TINT);
    px(ctx, hx + 14, hy + 9, 2, 2, EYE_TINT);
    px(ctx, hx + 5, hy + 7, 1, 2, '#ffffff');
    px(ctx, hx + 13, hy + 7, 1, 2, '#ffffff');
  }

  px(ctx, hx + 3, hy + 11, 3, 1, BLUSH_COLOR);
  px(ctx, hx + 14, hy + 11, 3, 1, BLUSH_COLOR);

  // Kacamata bulat khas Bahasa Inggris (dilepas saat tidur)
  if (majorAccent === 'ing' && !isSleeping) {
    px(ctx, hx + 4, hy + 7, 5, 1, '#92400e');
    px(ctx, hx + 4, hy + 11, 5, 1, '#92400e');
    px(ctx, hx + 4, hy + 8, 1, 3, '#92400e');
    px(ctx, hx + 8, hy + 8, 1, 3, '#92400e');
    px(ctx, hx + 9, hy + 8, 3, 1, '#92400e');
    px(ctx, hx + 12, hy + 7, 5, 1, '#92400e');
    px(ctx, hx + 12, hy + 11, 5, 1, '#92400e');
    px(ctx, hx + 12, hy + 8, 1, 3, '#92400e');
    px(ctx, hx + 16, hy + 8, 1, 3, '#92400e');
  }

  if (state === 'mode_chat' || state === 'interact_bahasa_inggris') {
    px(ctx, hx + 10, hy + 12, 2, 2, '#a84a5a');
    px(ctx, hx + 10, hy + 12, 2, 1, '#f4a2a8');
  } else if (!isSleeping) {
    px(ctx, hx + 10, hy + 12, 2, 1, '#8c4b55');
  }
}

function drawAccessory(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  facingBack: boolean,
  hair: string,
  hairStyle: HairStyle,
  accessory: AvatarConfig['accessory']
) {
  if (accessory === 'none') {
    if (hairStyle !== 'hijab') {
      px(ctx, hx + 8, hy - 3, 2, 1, hair);
      px(ctx, hx + 9, hy - 4, 2, 1, hair);
    }
    return;
  }

  if (accessory === 'headphones') {
    px(ctx, hx + 3, hy - 3, 12, 2, '#3b4252');
    px(ctx, hx + 5, hy - 3, 8, 1, '#38bdf8');
    px(ctx, hx - 2, hy + 5, 4, 7, '#272c3a');
    px(ctx, hx - 1, hy + 6, 2, 5, '#475569');
    px(ctx, hx - 1, hy + 7, 2, 2, '#67e8f9');
    if (facingBack) {
      px(ctx, hx + 16, hy + 5, 3, 7, '#272c3a');
      px(ctx, hx + 17, hy + 7, 1, 2, '#67e8f9');
    }
    return;
  }

  if (accessory === 'cap') {
    px(ctx, hx + 2, hy - 3, 14, 5, '#d94848');
    px(ctx, hx + 4, hy - 3, 6, 2, '#f07167');
    px(ctx, hx + 1, hy + 1, 16, 2, '#b83232');
    if (facingBack) {
      px(ctx, hx + 5, hy + 1, 6, 2, '#f1f5f9');
    } else {
      px(ctx, hx + 6, hy + 2, 14, 2, '#a32929');
      px(ctx, hx + 11, hy - 1, 3, 2, '#fef08a');
    }
    return;
  }

  if (accessory === 'beanie') {
    px(ctx, hx + 7, hy - 5, 4, 2, '#fde68a');
    px(ctx, hx + 2, hy - 3, 14, 5, '#e76f51');
    px(ctx, hx + 1, hy + 1, 16, 3, '#c8553d');
    px(ctx, hx + 4, hy - 1, 1, 4, '#f4a261');
    px(ctx, hx + 9, hy - 1, 1, 4, '#f4a261');
    px(ctx, hx + 14, hy - 1, 1, 4, '#f4a261');
    return;
  }

  if (accessory === 'cat_ears') {
    px(ctx, hx + 2, hy - 4, 5, 4, '#2d2438');
    px(ctx, hx + 3, hy - 5, 3, 2, '#2d2438');
    px(ctx, hx + 3, hy - 3, 3, 2, '#f9a8d4');

    px(ctx, hx + 11, hy - 4, 5, 4, '#2d2438');
    px(ctx, hx + 12, hy - 5, 3, 2, '#2d2438');
    px(ctx, hx + 12, hy - 3, 3, 2, '#f9a8d4');
  }
}

function drawOutfitDetails(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  facingBack: boolean,
  outfitStyle: OutfitStyle,
  majorAccent: string,
  shirt: string,
  shirtDark: string,
  shirtLight: string
) {
  // 1. Dasar baju sesuai 5 pilihan Outfit
  if (outfitStyle === 'lab_coat') {
    // Jas Lab Putih terbuka di atas kemeja/kaos warna pilihan
    px(ctx, bx + 1, by, 12, 9, shirt);
    if (facingBack) {
      px(ctx, bx + 1, by + 1, 12, 8, '#f1f5f9');
      px(ctx, bx + 1, by + 7, 12, 2, '#cbd5e1');
    } else {
      px(ctx, bx, by + 1, 5, 8, '#f1f5f9');
      px(ctx, bx + 9, by + 1, 5, 8, '#f1f5f9');
      px(ctx, bx, by + 7, 5, 2, '#cbd5e1');
      px(ctx, bx + 9, by + 7, 5, 2, '#cbd5e1');
    }
  } else if (outfitStyle === 'cardigan') {
    // Cardigan rajut hangat terbuka dengan dalaman krem
    px(ctx, bx + 1, by, 12, 9, '#fef3c7');
    if (facingBack) {
      px(ctx, bx + 1, by, 12, 9, shirt);
      px(ctx, bx + 1, by + 7, 12, 2, shirtDark);
    } else {
      px(ctx, bx, by + 1, 5, 8, shirt);
      px(ctx, bx + 9, by + 1, 5, 8, shirt);
      px(ctx, bx + 4, by + 2, 1, 6, shirtDark);
      px(ctx, bx + 9, by + 2, 1, 6, shirtDark);
      px(ctx, bx, by + 7, 5, 2, shirtDark);
      px(ctx, bx + 9, by + 7, 5, 2, shirtDark);
    }
  } else if (outfitStyle === 'shirt') {
    // Kemeja santai berkerah + baris kancing
    px(ctx, bx + 1, by, 12, 9, shirt);
    px(ctx, bx, by + 2, 14, 6, shirt);
    px(ctx, bx + 1, by + 7, 12, 2, shirtDark);
    if (!facingBack) {
      px(ctx, bx + 4, by, 6, 2, '#f8fafc');
      px(ctx, bx + 6, by + 2, 2, 6, shirtLight);
      px(ctx, bx + 7, by + 3, 1, 1, '#f8fafc');
      px(ctx, bx + 7, by + 5, 1, 1, '#f8fafc');
    }
  } else if (outfitStyle === 'jacket') {
    // Jaket resleting kontras
    px(ctx, bx + 1, by, 12, 9, '#1e293b');
    if (facingBack) {
      px(ctx, bx + 1, by, 12, 9, shirt);
      px(ctx, bx + 2, by + 1, 10, 1, shirtLight);
      px(ctx, bx + 1, by + 7, 12, 2, '#1e293b');
    } else {
      px(ctx, bx, by + 1, 5, 8, shirt);
      px(ctx, bx + 9, by + 1, 5, 8, shirt);
      px(ctx, bx + 5, by + 1, 1, 7, '#cbd5e1');
      px(ctx, bx + 8, by + 1, 1, 7, '#cbd5e1');
      px(ctx, bx, by + 7, 14, 2, '#1e293b');
    }
  } else {
    // Hoodie standar
    px(ctx, bx + 1, by, 12, 9, shirt);
    px(ctx, bx, by + 2, 14, 6, shirt);
    px(ctx, bx + 2, by + 1, 10, 1, shirtLight);
    px(ctx, bx + 1, by + 7, 12, 2, shirtDark);
    if (!facingBack) {
      px(ctx, bx + 5, by + 1, 1, 3, '#f8fafc');
      px(ctx, bx + 8, by + 1, 1, 3, '#f8fafc');
      px(ctx, bx + 4, by + 5, 6, 2, shirtDark);
    }
  }

  // 2. Aksen identitas jurusan halus di dada (tidak merusak pilihan outfit)
  if (!facingBack) {
    if (majorAccent === 'ked') {
      px(ctx, bx + 3, by, 2, 4, '#1e293b');
      px(ctx, bx + 9, by, 2, 4, '#1e293b');
      px(ctx, bx + 4, by + 4, 6, 1, '#334155');
      px(ctx, bx + 6, by + 5, 2, 2, '#cbd5e1');
    } else if (majorAccent === 'bio') {
      px(ctx, bx + 10, by + 3, 2, 2, '#22c55e');
      px(ctx, bx + 11, by + 2, 2, 1, '#86efac');
    } else if (majorAccent === 'far') {
      px(ctx, bx + 10, by + 4, 3, 3, '#0f766e');
      px(ctx, bx + 11, by + 4, 1, 2, '#5eead4');
    } else if (majorAccent === 'geo') {
      px(ctx, bx + 10, by + 4, 2, 2, '#facc15');
    }
  }
}

function drawBodyAndLimbs(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  facingBack: boolean,
  state: CharacterState,
  outfitStyle: OutfitStyle,
  majorAccent: string,
  frame: number,
  shirt: string,
  shirtDark: string,
  shirtLight: string,
  skin: string
) {
  // Pose BERENANG di Kolam Renang
  if (state === 'swim') {
    px(ctx, bx + 2, by + 1, 10, 5, shirt);
    px(ctx, bx + 3, by + 1, 8, 1, shirtLight);
    const paddle = frame % 2 === 0 ? 0 : 1;
    px(ctx, bx - 2, by + 3 + paddle, 4, 2, skin);
    px(ctx, bx + 12, by + 3 - paddle, 4, 2, skin);
    px(ctx, bx - 1, by + 5, 16, 4, '#f472b6');
    px(ctx, bx + 1, by + 5, 12, 2, '#fbcfe8');
    px(ctx, bx + 3, by + 5, 3, 4, '#fde047');
    px(ctx, bx + 10, by + 5, 3, 4, '#38bdf8');
    px(ctx, bx - 2, by + 9, 18, 2, '#bae6fd');
    return;
  }

  // Pose TIDUR REBAH di atas kasur (tubuh bagian bawah akan ditutup selimut Layer 4!)
  if (state === 'sleep') {
    const breath = frame % 2;
    drawOutfitDetails(
      ctx,
      bx,
      by + breath,
      false,
      outfitStyle,
      majorAccent,
      shirt,
      shirtDark,
      shirtLight
    );
    // Tangan mungil terlipat dekat pipi/dada saat tidur pulas
    px(ctx, bx + 1, by + 2 + breath, 3, 3, skin);
    px(ctx, bx + 10, by + 2 + breath, 3, 3, skin);
    return;
  }

  const isSeated =
    state === 'mode_chat' ||
    state === 'mode_phone' ||
    state === 'mode_relax' ||
    state === 'interact_ilkom_1' ||
    state === 'interact_ilkom_2' ||
    state === 'interact_ilkom_3' ||
    state === 'interact_bahasa_inggris';

  // 1. Kaki & sepatu
  if (state === 'scooter') {
    // Pose kaki naik skuter: kaki depan menapak kuat di dek footboard, kaki belakang sedikit menekuk/dorong
    const kick = frame % 2 === 1 ? 1 : 0;
    px(ctx, bx + 2, by + 7, 4, 3, PANTS_COLOR);
    px(ctx, bx + 2, by + 9, 4, 2, SHOE_COLOR);
    px(ctx, bx + 3, by + 9, 2, 1, SHOE_LIGHT);

    px(ctx, bx + 8 + kick, by + 7, 4, 3, PANTS_COLOR);
    px(ctx, bx + 8 + kick, by + 9, 4, 2, SHOE_COLOR);
    px(ctx, bx + 9 + kick, by + 9, 2, 1, SHOE_LIGHT);
  } else if (isSeated) {
    const legOut = state === 'mode_relax' ? 2 : 0;
    px(ctx, bx + 2 + legOut, by + 8, 4, 3, PANTS_COLOR);
    px(ctx, bx + 2 + legOut, by + 10, 4, 2, SHOE_COLOR);
    px(ctx, bx + 3 + legOut, by + 10, 2, 1, SHOE_LIGHT);

    px(ctx, bx + 9 + legOut, by + 8, 4, 3, PANTS_COLOR);
    px(ctx, bx + 9 + legOut, by + 10, 4, 2, SHOE_COLOR);
    px(ctx, bx + 10 + legOut, by + 10, 2, 1, SHOE_LIGHT);
  } else {
    const step = state === 'walk' ? frame % 4 : 0;
    const leftY = step === 1 ? -2 : 0;
    const rightY = step === 3 ? -2 : 0;
    const leftX = step === 1 ? 1 : step === 3 ? -1 : 0;
    const rightX = step === 3 ? 1 : step === 1 ? -1 : 0;

    px(ctx, bx + 2 + leftX, by + 8 + leftY, 4, 3, PANTS_COLOR);
    px(ctx, bx + 2 + leftX, by + 10 + leftY, 4, 2, SHOE_COLOR);
    px(ctx, bx + 3 + leftX, by + 10 + leftY, 2, 1, SHOE_LIGHT);

    px(ctx, bx + 8 + rightX, by + 8 + rightY, 4, 3, PANTS_COLOR);
    px(ctx, bx + 8 + rightX, by + 10 + rightY, 4, 2, SHOE_COLOR);
    px(ctx, bx + 9 + rightX, by + 10 + rightY, 2, 1, SHOE_LIGHT);
  }

  // 2. Badan outfit
  drawOutfitDetails(ctx, bx, by, facingBack, outfitStyle, majorAccent, shirt, shirtDark, shirtLight);

  // 3. Lengan & prop pose
  const sleeveColor = outfitStyle === 'lab_coat' ? '#f1f5f9' : shirt;
  const sleeveDark = outfitStyle === 'lab_coat' ? '#cbd5e1' : shirtDark;

  if (state === 'mode_phone') {
    const thumb = frame % 2;
    px(ctx, bx + 1, by + 3, 3, 4, sleeveDark);
    px(ctx, bx + 10, by + 3, 3, 4, sleeveDark);
    px(ctx, bx + 4, by + 4, 2, 2, skin);
    px(ctx, bx + 9, by + 4, 2, 2, skin);
    px(ctx, bx + 5, by + 1, 5, 7, '#1e293b');
    px(ctx, bx + 6, by + 2, 3, 5, thumb === 0 ? '#93c5fd' : '#c4b5fd');
    px(ctx, bx + 6, by + 2, 2, 2, '#ffffff');
  } else if (
    state === 'interact_ilkom_1' ||
    state === 'interact_ilkom_2' ||
    state === 'interact_ilkom_3'
  ) {
    const tap = frame % 2;
    px(ctx, bx + 11, by + 3 + tap, 5, 3, sleeveDark);
    px(ctx, bx + 15, by + 4 + tap, 2, 2, skin);
    px(ctx, bx + 10, by + 5 - tap, 4, 2, sleeveColor);
  } else if (state === 'interact_bahasa_inggris') {
    px(ctx, bx + 1, by + 3, 3, 4, sleeveColor);
    px(ctx, bx + 10, by + 3, 3, 4, sleeveColor);
    px(ctx, bx + 4, by + 3, 7, 5, '#991b1b');
    px(ctx, bx + 5, by + 3, 2, 4, '#fef3c7');
    px(ctx, bx + 8, by + 3, 2, 4, '#fef3c7');
  } else if (
    state === 'interact_biologi' ||
    state === 'interact_farmasi' ||
    state === 'interact_kedokteran' ||
    state === 'interact_geografi'
  ) {
    const wave = frame % 2 === 0 ? -1 : 1;
    px(ctx, bx - 2, by + 2, 3, 4, sleeveColor);
    px(ctx, bx - 2, by + 5, 2, 2, skin);
    px(ctx, bx + 12, by + 1 + wave, 4, 3, sleeveColor);
    px(ctx, bx + 15, by + 1 + wave, 2, 2, skin);
    if (state === 'interact_farmasi') {
      px(ctx, bx + 15, by - 1 + wave, 3, 3, '#2dd4bf');
    } else if (state === 'interact_kedokteran') {
      px(ctx, bx + 15, by + wave, 3, 4, '#f8fafc');
    }
  } else if (state === 'cooking') {
    const stir = frame % 2 === 0 ? -1 : 1;
    px(ctx, bx - 2, by + 2, 3, 4, sleeveColor);
    px(ctx, bx - 2, by + 5, 2, 2, skin);
    px(ctx, bx + 12, by + 1 + stir, 4, 3, sleeveColor);
    px(ctx, bx + 15, by + 1 + stir, 2, 2, skin);
    // Spatula kayu kecil
    px(ctx, bx + 16, by - 2 + stir, 1, 5, '#d97706');
    px(ctx, bx + 15, by - 3 + stir, 3, 2, '#fde68a');
  } else if (state === 'fishing') {
    // Kedua tangan menjulur memegang gagang pancing
    px(ctx, bx + 10, by + 2, 5, 3, sleeveColor);
    px(ctx, bx + 14, by + 2, 2, 2, skin);
    px(ctx, bx + 11, by + 4, 4, 2, sleeveDark);
    px(ctx, bx + 15, by + 1, 2, 4, '#7c4d32');
  } else if (state === 'scooter') {
    // Kedua lengan & tangan chibi jelas menjulur ke depan memegang setang skuter!
    const steerBob = frame % 2 === 1 ? -1 : 0;
    if (facingBack) {
      px(ctx, bx - 1, by + 2 + steerBob, 3, 4, sleeveDark);
      px(ctx, bx + 11, by + 2 + steerBob, 4, 3, sleeveColor);
      px(ctx, bx + 14, by + 3 + steerBob, 2, 2, skin);
    } else {
      // Lengan belakang & lengan depan sama-sama meraih setang
      px(ctx, bx + 8, by + 2 + steerBob, 6, 3, sleeveDark);
      px(ctx, bx + 14, by + 2 + steerBob, 2, 2, skin);
      px(ctx, bx + 10, by + 4 + steerBob, 5, 3, sleeveColor);
      px(ctx, bx + 15, by + 4 + steerBob, 2, 2, skin);
    }
  } else if (state === 'shower') {
    const scrub = frame % 2 === 0 ? 0 : 1;
    px(ctx, bx - 1, by + 1 + scrub, 3, 4, sleeveColor);
    px(ctx, bx + 12, by + 1 - scrub, 3, 4, sleeveColor);
  } else {
    const swing = state === 'walk' ? (frame % 4 === 1 ? -1 : frame % 4 === 3 ? 1 : 0) : 0;
    px(ctx, bx - 2, by + 2 + swing, 3, 4, sleeveColor);
    px(ctx, bx - 2, by + 5 + swing, 2, 2, skin);

    px(ctx, bx + 13, by + 2 - swing, 3, 4, sleeveColor);
    px(ctx, bx + 14, by + 5 - swing, 2, 2, skin);
  }
}

export class ProceduralChibiSpriteProvider implements ChibiSpriteProvider {
  private cache = new Map<string, HTMLCanvasElement>();
  private maxCacheSize = 900;

  getFrame(
    avatar: AvatarConfig,
    state: CharacterState,
    direction: Direction,
    animFrame: number
  ): HTMLCanvasElement {
    const normalizedFrame =
      state === 'walk' || state === 'scooter'
        ? animFrame % 4
        : state === 'idle'
          ? animFrame % 8
          : animFrame % 2;

    const key = `${avatar.slot}|${avatar.hairStyle}|${avatar.outfitStyle}|${avatar.hairColor}|${avatar.shirtColor}|${avatar.skinColor}|${avatar.accessory}|${state}|${direction}|${normalizedFrame}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    if (this.cache.size >= this.maxCacheSize) {
      const keys = Array.from(this.cache.keys()).slice(0, 220);
      for (const k of keys) this.cache.delete(k);
    }

    const canvas = this.renderFrame(avatar, state, direction, normalizedFrame);
    this.cache.set(key, canvas);
    return canvas;
  }

  clearCache(): void {
    this.cache.clear();
  }

  private renderFrame(
    avatar: AvatarConfig,
    state: CharacterState,
    direction: Direction,
    frame: number
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_WIDTH;
    canvas.height = SPRITE_HEIGHT;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const shouldFlip = direction === 'down_left' || direction === 'up_left';
    const facingBack =
      state !== 'sleep' && (direction === 'up_left' || direction === 'up_right');

    const slotMeta = SLOTS[avatar.slot] ?? SLOTS.ilkom_1;
    const hairDark = adjustHexColor(avatar.hairColor, -36);
    const hairLight = adjustHexColor(avatar.hairColor, 34);
    const shirtDark = adjustHexColor(avatar.shirtColor, -34);
    const shirtLight = adjustHexColor(avatar.shirtColor, 28);
    const skinShadow = adjustHexColor(avatar.skinColor, -24);

    let headBobY = 0;
    let bodyBobY = 0;
    let blink = false;

    if (state === 'idle') {
      headBobY = frame % 4 >= 2 ? 1 : 0;
      blink = frame === 7;
    } else if (state === 'walk') {
      headBobY = frame % 2 === 1 ? -1 : 0;
      bodyBobY = frame % 2 === 1 ? -1 : 0;
    } else if (state === 'scooter') {
      // Efek getar mesin/jalan ringan + posisi sedikit condong maju saat melaju dengan skuter!
      headBobY = frame % 2 === 1 ? -1 : 0;
      bodyBobY = frame % 2 === 1 ? -1 : 0;
    } else if (state === 'swim') {
      headBobY = frame % 2 === 1 ? 3 : 2;
      bodyBobY = frame % 2 === 1 ? 3 : 2;
    } else if (state === 'sleep') {
      // Berbaring tenang dengan napas naik-turun 1px
      headBobY = frame === 1 ? 5 : 4;
      bodyBobY = frame === 1 ? 5 : 4;
    } else if (state === 'interact_biologi') {
      headBobY = frame === 1 ? 2 : 1;
      bodyBobY = 1;
    } else if (
      state === 'mode_chat' ||
      state === 'mode_phone' ||
      state === 'mode_relax' ||
      state === 'interact_ilkom_1' ||
      state === 'interact_ilkom_2' ||
      state === 'interact_ilkom_3' ||
      state === 'interact_bahasa_inggris'
    ) {
      headBobY = frame === 1 ? 2 : 1;
      bodyBobY = 2;
    } else {
      headBobY = frame === 1 ? 1 : 0;
    }

    ctx.save();
    if (shouldFlip) {
      ctx.translate(SPRITE_WIDTH, 0);
      ctx.scale(-1, 1);
    }

    const hx = 7;
    const hy = 7 + headBobY;
    const bx = 9;
    const by = 22 + bodyBobY;

    // Layer rambut panjang / cepol di belakang tubuh
    if (state !== 'swim') {
      drawHairBackLayer(ctx, hx, hy, avatar.hairStyle, avatar.hairColor, hairDark);
    }

    drawBodyAndLimbs(
      ctx,
      bx,
      by,
      facingBack,
      state,
      avatar.outfitStyle,
      slotMeta.majorAccent,
      frame,
      avatar.shirtColor,
      shirtDark,
      shirtLight,
      avatar.skinColor
    );

    drawHeadBase(ctx, hx, hy, facingBack, avatar.hairStyle === 'hijab', avatar.skinColor, skinShadow);
    drawHairOrHijab(
      ctx,
      hx,
      hy,
      facingBack,
      avatar.hairStyle,
      avatar.hairColor,
      hairDark,
      hairLight
    );
    drawFace(ctx, hx, hy, facingBack, state, slotMeta.majorAccent, blink);

    // Aksesoris kepala (dilepas saat tidur di kasur atau mandi di shower agar nyaman!)
    if (state !== 'sleep' && state !== 'shower') {
      drawAccessory(
        ctx,
        hx,
        hy,
        facingBack,
        avatar.hairColor,
        avatar.hairStyle,
        avatar.accessory
      );
    } else if (state === 'shower') {
      // Busa sabun putih lucu di atas kepala saat mandi!
      const bob = frame % 2;
      px(ctx, hx + 3, hy - 3 + bob, 4, 3, '#ffffff');
      px(ctx, hx + 8, hy - 4 - bob, 5, 3, '#e0f2fe');
      px(ctx, hx + 12, hy - 2 + bob, 3, 3, '#ffffff');
    }

    ctx.restore();

    applyPixelOutline(canvas);

    // Pendaran layar halus saat coding / main HP / meracik
    if (
      state === 'interact_ilkom_1' ||
      state === 'interact_ilkom_2' ||
      state === 'interact_ilkom_3' ||
      state === 'mode_phone' ||
      state === 'interact_farmasi'
    ) {
      ctx.save();
      if (shouldFlip) {
        ctx.translate(SPRITE_WIDTH, 0);
        ctx.scale(-1, 1);
      }
      if (state === 'interact_ilkom_1') {
        px(ctx, hx + 12, hy + 5, 5, 8, 'rgba(56, 189, 248, 0.3)');
      } else if (state === 'interact_ilkom_2') {
        px(ctx, hx + 12, hy + 5, 5, 8, 'rgba(251, 146, 60, 0.28)');
      } else if (state === 'interact_ilkom_3') {
        px(ctx, hx + 12, hy + 5, 5, 8, 'rgba(192, 132, 252, 0.3)');
      } else if (state === 'mode_phone') {
        px(ctx, hx + 5, hy + 9, 10, 5, 'rgba(165, 200, 255, 0.26)');
      } else if (state === 'interact_farmasi') {
        px(ctx, hx + 10, hy + 8, 7, 6, 'rgba(45, 212, 191, 0.28)');
      }
      ctx.restore();
    }

    return canvas;
  }
}

export class SpriteSheetChibiProvider implements ChibiSpriteProvider {
  private sheet: HTMLImageElement;
  private frameW: number;
  private frameH: number;

  constructor(sheet: HTMLImageElement, frameW = SPRITE_WIDTH, frameH = SPRITE_HEIGHT) {
    this.sheet = sheet;
    this.frameW = frameW;
    this.frameH = frameH;
  }

  getFrame(
    _avatar: AvatarConfig,
    state: CharacterState,
    direction: Direction,
    animFrame: number
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.frameW;
    canvas.height = this.frameH;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const dirRow: Record<Direction, number> = {
      down_right: 0,
      down_left: 1,
      up_right: 2,
      up_left: 3,
    };
    const row = (state === 'walk' ? 4 : 0) + dirRow[direction];
    const col = animFrame % 4;
    ctx.drawImage(
      this.sheet,
      col * this.frameW,
      row * this.frameH,
      this.frameW,
      this.frameH,
      0,
      0,
      this.frameW,
      this.frameH
    );
    return canvas;
  }
}

let activeProvider: ChibiSpriteProvider = new ProceduralChibiSpriteProvider();

export function getChibiSpriteProvider(): ChibiSpriteProvider {
  return activeProvider;
}

export function setChibiSpriteProvider(provider: ChibiSpriteProvider): void {
  activeProvider = provider;
}
