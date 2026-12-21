export const ROOM_WIDTH = 480;
export const ROOM_HEIGHT = 270;
export const GRID_SIZE = 48;
export const TILE_W = 32;
export const TILE_H = 16;

// Origin dunia isometrik di (0, 0); kamera menggeser viewport via ctx.translate(-camX, -camY)
export const ISO_ORIGIN_X = 0;
export const ISO_ORIGIN_Y = 0;

export const ISO_OUTLINE = '#1b1624';

export interface IsoPoint2D {
  x: number;
  y: number;
}

/**
 * Proyeksi Isometrik 2:1 (gx ke kanan-bawah, gy ke kiri-bawah, gz ke atas dalam piksel).
 */
export function gridToIso(gx: number, gy: number, gz = 0): IsoPoint2D {
  return {
    x: ISO_ORIGIN_X + (gx - gy) * (TILE_W / 2),
    y: ISO_ORIGIN_Y + (gx + gy) * (TILE_H / 2) - gz,
  };
}

/**
 * Invers proyeksi koordinat dunia (sx, sy) pada bidang lantai (gz=0) -> grid (gx, gy).
 */
export function isoToGrid(sx: number, sy: number): { gx: number; gy: number } {
  const dx = sx - ISO_ORIGIN_X;
  const dy = sy - ISO_ORIGIN_Y;
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  const gx = (dx / halfW + dy / halfH) / 2;
  const gy = (dy / halfH - dx / halfW) / 2;
  return { gx, gy };
}

/**
 * Garis 1px Bresenham tajam tanpa anti-aliasing.
 */
export function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0Raw: number,
  y0Raw: number,
  x1Raw: number,
  y1Raw: number,
  color: string
): void {
  let x0 = Math.round(x0Raw);
  let y0 = Math.round(y0Raw);
  const x1 = Math.round(x1Raw);
  const y1 = Math.round(y1Raw);

  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/**
 * Pengisi poligon scanline integer tajam tanpa tepi buram anti-aliasing.
 */
export function fillCrispPolygon(
  ctx: CanvasRenderingContext2D,
  points: IsoPoint2D[],
  color: string
): void {
  if (points.length < 3) return;
  let minY = Infinity;
  let maxY = -Infinity;
  const pts = points.map((p) => {
    const rx = Math.round(p.x);
    const ry = Math.round(p.y);
    if (ry < minY) minY = ry;
    if (ry > maxY) maxY = ry;
    return { x: rx, y: ry };
  });

  ctx.fillStyle = color;
  const nodes: number[] = [];

  for (let y = minY; y <= maxY; y++) {
    nodes.length = 0;
    const sampleY = y + 0.5;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const pi = pts[i];
      const pj = pts[j];
      if ((pi.y < sampleY && pj.y >= sampleY) || (pj.y < sampleY && pi.y >= sampleY)) {
        const intersectX = pi.x + ((sampleY - pi.y) / (pj.y - pi.y)) * (pj.x - pi.x);
        nodes.push(intersectX);
      }
    }
    nodes.sort((a, b) => a - b);
    for (let k = 0; k + 1 < nodes.length; k += 2) {
      const startX = Math.floor(nodes[k] + 0.5);
      const endX = Math.ceil(nodes[k + 1] - 0.5);
      if (endX >= startX) {
        ctx.fillRect(startX, y, endX - startX + 1, 1);
      }
    }
  }
}

export function strokeCrispPolygon(
  ctx: CanvasRenderingContext2D,
  points: IsoPoint2D[],
  color: string
): void {
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    drawPixelLine(ctx, a.x, a.y, b.x, b.y, color);
  }
}

export interface IsoBoxOptions {
  gx: number;
  gy: number;
  gz?: number;
  dw: number;
  dd: number;
  dh: number;
  topColor: string;
  leftColor: string;
  rightColor: string;
  outlineColor?: string | null;
  highlightColor?: string | null;
  shadowAlpha?: number;
}

/**
 * Helper primitif 2.5D utama: menggambar balok isometrik 3 sisi
 * (atas terang, kiri-depan sedang, kanan-depan gelap) + outline gelap 1px + bayangan jatuh lembut.
 */
export function drawIsoBox(ctx: CanvasRenderingContext2D, opts: IsoBoxOptions): void {
  const {
    gx,
    gy,
    gz = 0,
    dw,
    dd,
    dh,
    topColor,
    leftColor,
    rightColor,
    outlineColor = ISO_OUTLINE,
    highlightColor = null,
    shadowAlpha = 0,
  } = opts;

  const tBack = gridToIso(gx, gy, gz + dh);
  const tRight = gridToIso(gx + dw, gy, gz + dh);
  const tFront = gridToIso(gx + dw, gy + dd, gz + dh);
  const tLeft = gridToIso(gx, gy + dd, gz + dh);

  const bRight = gridToIso(gx + dw, gy, gz);
  const bFront = gridToIso(gx + dw, gy + dd, gz);
  const bLeft = gridToIso(gx, gy + dd, gz);

  if (shadowAlpha > 0 && gz <= 2) {
    const sh = 0.14;
    fillCrispPolygon(
      ctx,
      [
        gridToIso(gx + sh, gy + sh, 0),
        gridToIso(gx + dw + sh, gy + sh, 0),
        gridToIso(gx + dw + sh, gy + dd + sh, 0),
        gridToIso(gx + sh, gy + dd + sh, 0),
      ],
      `rgba(18, 11, 24, ${shadowAlpha.toFixed(2)})`
    );
  }

  if (dh > 0) {
    fillCrispPolygon(ctx, [tLeft, tFront, bFront, bLeft], leftColor);
    fillCrispPolygon(ctx, [tFront, tRight, bRight, bFront], rightColor);
  }

  fillCrispPolygon(ctx, [tBack, tRight, tFront, tLeft], topColor);

  if (highlightColor) {
    drawPixelLine(ctx, tLeft.x + 1, tLeft.y, tFront.x, tFront.y - 1, highlightColor);
    drawPixelLine(ctx, tFront.x, tFront.y - 1, tRight.x - 1, tRight.y, highlightColor);
  }

  if (outlineColor) {
    drawPixelLine(ctx, tBack.x, tBack.y, tRight.x, tRight.y, outlineColor);
    drawPixelLine(ctx, tBack.x, tBack.y, tLeft.x, tLeft.y, outlineColor);
    if (dh > 0) {
      drawPixelLine(ctx, tLeft.x, tLeft.y, bLeft.x, bLeft.y, outlineColor);
      drawPixelLine(ctx, tRight.x, tRight.y, bRight.x, bRight.y, outlineColor);
      drawPixelLine(ctx, bLeft.x, bLeft.y, bFront.x, bFront.y, outlineColor);
      drawPixelLine(ctx, bFront.x, bFront.y, bRight.x, bRight.y, outlineColor);
      drawPixelLine(ctx, tLeft.x, tLeft.y, tFront.x, tFront.y, outlineColor);
      drawPixelLine(ctx, tFront.x, tFront.y, tRight.x, tRight.y, outlineColor);
      drawPixelLine(ctx, tFront.x, tFront.y, bFront.x, bFront.y, outlineColor);
    } else {
      drawPixelLine(ctx, tLeft.x, tLeft.y, tFront.x, tFront.y, outlineColor);
      drawPixelLine(ctx, tFront.x, tFront.y, tRight.x, tRight.y, outlineColor);
    }
  }
}

export interface IsoPrismOptions {
  baseGrid: Array<{ gx: number; gy: number }>;
  topGrid?: Array<{ gx: number; gy: number }>;
  gz?: number;
  dh: number;
  topColor: string;
  leftColor: string;
  rightColor: string;
  outlineColor?: string | null;
}

export function drawIsoPrism(ctx: CanvasRenderingContext2D, opts: IsoPrismOptions): void {
  const {
    baseGrid,
    topGrid = baseGrid,
    gz = 0,
    dh,
    topColor,
    leftColor,
    rightColor,
    outlineColor = ISO_OUTLINE,
  } = opts;

  if (baseGrid.length < 3 || topGrid.length !== baseGrid.length) return;

  const basePts = baseGrid.map((p) => gridToIso(p.gx, p.gy, gz));
  const topPts = topGrid.map((p) => gridToIso(p.gx, p.gy, gz + dh));

  const n = basePts.length;
  let cx = 0;
  let cy = 0;
  for (const p of basePts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= n;
  cy /= n;

  const frontFaces: Array<{ idx: number; depthY: number; isRight: boolean }> = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const midX = (basePts[i].x + basePts[j].x) / 2;
    const midY = (basePts[i].y + basePts[j].y) / 2;
    if (midY >= cy - 0.5) {
      frontFaces.push({ idx: i, depthY: midY, isRight: midX >= cx });
    }
  }
  frontFaces.sort((a, b) => a.depthY - b.depthY);

  for (const face of frontFaces) {
    const i = face.idx;
    const j = (i + 1) % n;
    const quad = [topPts[i], topPts[j], basePts[j], basePts[i]];
    fillCrispPolygon(ctx, quad, face.isRight ? rightColor : leftColor);
    if (outlineColor) {
      strokeCrispPolygon(ctx, quad, outlineColor);
    }
  }

  fillCrispPolygon(ctx, topPts, topColor);
  if (outlineColor) {
    strokeCrispPolygon(ctx, topPts, outlineColor);
  }
}

export function makeGridOctagon(
  cx: number,
  cy: number,
  rx: number,
  ry = rx
): Array<{ gx: number; gy: number }> {
  const pts: Array<{ gx: number; gy: number }> = [];
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8 + Math.PI / 8;
    pts.push({
      gx: cx + Math.cos(angle) * rx,
      gy: cy + Math.sin(angle) * ry,
    });
  }
  return pts;
}

export function drawIsoWallPanel(
  ctx: CanvasRenderingContext2D,
  wall: 'left' | 'right',
  coordA0: number,
  coordA1: number,
  gz0: number,
  gz1: number,
  offset: number,
  fillColor: string,
  outlineColor: string | null = ISO_OUTLINE
): void {
  const pts: IsoPoint2D[] =
    wall === 'left'
      ? [
          gridToIso(offset, coordA0, gz1),
          gridToIso(offset, coordA1, gz1),
          gridToIso(offset, coordA1, gz0),
          gridToIso(offset, coordA0, gz0),
        ]
      : [
          gridToIso(coordA0, offset, gz1),
          gridToIso(coordA1, offset, gz1),
          gridToIso(coordA1, offset, gz0),
          gridToIso(coordA0, offset, gz0),
        ];

  fillCrispPolygon(ctx, pts, fillColor);
  if (outlineColor) {
    strokeCrispPolygon(ctx, pts, outlineColor);
  }
}
