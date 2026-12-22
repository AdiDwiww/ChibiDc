import { gridToIso } from './isoPrimitives';

export interface LightSource {
  gx: number;
  gy: number;
  gz: number;
  cutR: number;
  cutAlpha: number;
  glowR: number;
  glowRgb: [number, number, number];
  glowAlpha: number;
}

let sharedLightCanvas: HTMLCanvasElement | null = null;
function ensureLightCanvas(w: number, h: number): HTMLCanvasElement {
  if (!sharedLightCanvas) sharedLightCanvas = document.createElement('canvas');
  if (sharedLightCanvas.width !== w || sharedLightCanvas.height !== h) {
    sharedLightCanvas.width = w;
    sharedLightCanvas.height = h;
  }
  return sharedLightCanvas;
}

/**
 * Shared 2-Pass Night / Dusk Lightmap Renderer:
 * Pass 1 (destination-out): punches soft radial light cutouts out of night darkness so pixel art stays vivid.
 * Pass 2 (lighter): adds warm/colored glow halos around lamps, campfires, lanterns, and fireflies.
 */
export function renderTwoPassLightmap(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  darknessColor: string,
  lights: LightSource[]
): void {
  const lc = ensureLightCanvas(viewW, viewH);
  const lctx = lc.getContext('2d');
  if (!lctx) return;

  // Pass 1: Cutout Darkness
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, viewW, viewH);
  lctx.fillStyle = darknessColor;
  lctx.fillRect(0, 0, viewW, viewH);

  lctx.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const pt = gridToIso(l.gx, l.gy, l.gz);
    const sx = pt.x - camX;
    const sy = pt.y - camY;
    const r = l.cutR;
    if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) continue;

    const grad = lctx.createRadialGradient(sx, sy, r * 0.12, sx, sy, r);
    grad.addColorStop(0, `rgba(0, 0, 0, ${l.cutAlpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(0, 0, 0, ${(l.cutAlpha * 0.5).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = grad;
    lctx.fillRect(Math.round(sx - r), Math.round(sy - r), Math.ceil(r * 2), Math.ceil(r * 2));
  }

  lctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.drawImage(lc, 0, 0);

  // Pass 2: Warm / Colored Additive Glow
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    if (l.glowAlpha <= 0.005) continue;
    const pt = gridToIso(l.gx, l.gy, l.gz);
    const sx = pt.x - camX;
    const sy = pt.y - camY;
    const r = l.glowR;
    if (sx < -r || sx > viewW + r || sy < -r || sy > viewH + r) continue;

    const [cr, cg, cb] = l.glowRgb;
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
    grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${l.glowAlpha.toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(${cr}, ${cg}, ${cb}, ${(l.glowAlpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(Math.round(sx - r), Math.round(sy - r), Math.ceil(r * 2), Math.ceil(r * 2));
  }
  ctx.restore();
}
