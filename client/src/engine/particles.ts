import { CAMPFIRE_POS, ROOM_STATIONS } from '../config/roomLayout';
import type { RoomStation } from '../types';
import { gridToIso } from './isoPrimitives';

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  kind: 'zzz' | 'bubble' | 'leaf' | 'heart' | 'smoke' | 'code' | 'letter' | 'star';
  color: string;
  glyph?: string;
  size: number;
}

const PIXEL_GLYPHS: Record<string, string[]> = {
  Z: ['1111', '0010', '0100', '1000', '1111'],
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  W: ['101', '101', '111', '111', '101'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  HEART: ['01010', '11111', '11111', '01110', '00100'],
  LEAF: ['0011', '0111', '1110', '1100'],
  STAR: ['010', '111', '010'],
};

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  pattern: string[],
  x: number,
  y: number,
  scale: number,
  fill: string,
  outline = '#1b1624'
) {
  const bx = Math.round(x);
  const by = Math.round(y);
  ctx.fillStyle = outline;
  for (let r = 0; r < pattern.length; r++) {
    for (let c = 0; c < pattern[r].length; c++) {
      if (pattern[r][c] === '1') {
        ctx.fillRect(bx + c * scale + 1, by + r * scale + 1, scale, scale);
      }
    }
  }
  ctx.fillStyle = fill;
  for (let r = 0; r < pattern.length; r++) {
    for (let c = 0; c < pattern[r].length; c++) {
      if (pattern[r][c] === '1') {
        ctx.fillRect(bx + c * scale, by + r * scale, scale, scale);
      }
    }
  }
}

export class ParticleSystem {
  private particles: PixelParticle[] = [];
  private timers = new Map<string, number>();

  private tickTimer(key: string, dt: number, interval: number): boolean {
    const next = (this.timers.get(key) ?? 0.2) - dt;
    if (next <= 0) {
      this.timers.set(key, interval);
      return true;
    }
    this.timers.set(key, next);
    return false;
  }

  emitAmbientPharmacyBubble(dt: number): void {
    if (!this.tickTimer('ambient_far_bubble', dt, 0.45 + Math.random() * 0.25)) return;
    const orig = ROOM_STATIONS.farmasi.effectOrigin;
    const pos = gridToIso(orig.gx, orig.gy, orig.gz);
    this.particles.push({
      x: pos.x + (Math.random() - 0.5) * 4,
      y: pos.y,
      vx: (Math.random() - 0.5) * 4,
      vy: -10 - Math.random() * 5,
      age: 0,
      maxAge: 1.5,
      kind: 'bubble',
      color: Math.random() > 0.5 ? '#5eead4' : '#a7f3d0',
      size: Math.random() > 0.65 ? 2 : 1,
    });
  }

  emitAmbientCampfireEmber(dt: number): void {
    if (!this.tickTimer('ambient_fire_ember', dt, 0.26 + Math.random() * 0.2)) return;
    const pos = gridToIso(CAMPFIRE_POS.gx, CAMPFIRE_POS.gy, 10);
    this.particles.push({
      x: pos.x + (Math.random() - 0.5) * 8,
      y: pos.y,
      vx: (Math.random() - 0.5) * 7,
      vy: -14 - Math.random() * 8,
      age: 0,
      maxAge: 1.4,
      kind: 'bubble',
      color: Math.random() > 0.4 ? '#fb923c' : '#fde047',
      size: 1,
    });
  }

  emitSwimSplash(playerId: string, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`swim_${playerId}`, dt, 0.42 + Math.random() * 0.25)) return;
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 14,
      y: worldY - 4,
      vx: (Math.random() - 0.5) * 10,
      vy: -7 - Math.random() * 4,
      age: 0,
      maxAge: 0.65,
      kind: 'bubble',
      color: '#e0f2fe',
      size: 1,
    });
  }

  /** Partikel Zzz melayang dari karakter yang sedang tidur di kasur */
  emitSleepZzz(playerId: string, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`sleep_zzz_${playerId}`, dt, 0.72 + Math.random() * 0.35)) return;
    this.particles.push({
      x: worldX + 6 + (Math.random() - 0.5) * 4,
      y: worldY - 24,
      vx: 4 + Math.random() * 3,
      vy: -10 - Math.random() * 4,
      age: 0,
      maxAge: 2.0,
      kind: 'zzz',
      color: '#bae6fd',
      glyph: 'Z',
      size: Math.random() > 0.5 ? 1 : 2,
    });
  }

  emitStationInteraction(
    key: string,
    particleKind: RoomStation['particleKind'],
    originX: number,
    originY: number,
    dt: number
  ): void {
    const interval = particleKind === 'far' ? 0.18 : 0.28;
    if (!this.tickTimer(`int_${key}`, dt, interval)) return;

    if (particleKind === 'bio') {
      const isLeaf = Math.random() > 0.4;
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 14,
        y: originY - 4,
        vx: (Math.random() - 0.5) * 10,
        vy: -13 - Math.random() * 6,
        age: 0,
        maxAge: 1.6,
        kind: isLeaf ? 'leaf' : 'bubble',
        color: isLeaf ? '#4ade80' : '#bef264',
        glyph: isLeaf ? 'LEAF' : undefined,
        size: isLeaf ? 1 : 2,
      });
      return;
    }

    if (particleKind === 'ked') {
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 16,
        y: originY - 6,
        vx: (Math.random() - 0.5) * 6,
        vy: -14 - Math.random() * 5,
        age: 0,
        maxAge: 1.5,
        kind: 'heart',
        color: '#f87171',
        glyph: 'HEART',
        size: 1,
      });
      return;
    }

    if (particleKind === 'far') {
      const smokePalette = ['#2dd4bf', '#a78bfa', '#f472b6', '#fde047', '#34d399'];
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 8,
        y: originY - 4,
        vx: (Math.random() - 0.5) * 14,
        vy: -16 - Math.random() * 7,
        age: 0,
        maxAge: 1.45,
        kind: 'smoke',
        color: smokePalette[Math.floor(Math.random() * smokePalette.length)],
        size: 3,
      });
      return;
    }

    if (particleKind === 'ilkom') {
      const bit = Math.random() > 0.5 ? '1' : '0';
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 18,
        y: originY - 4,
        vx: (Math.random() - 0.5) * 8,
        vy: -14 - Math.random() * 6,
        age: 0,
        maxAge: 1.35,
        kind: 'code',
        color: Math.random() > 0.4 ? '#38bdf8' : '#4ade80',
        glyph: bit,
        size: 1,
      });
      return;
    }

    if (particleKind === 'ing') {
      const letters = ['A', 'B', 'E', 'W'];
      const ch = letters[Math.floor(Math.random() * letters.length)];
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 16,
        y: originY - 6,
        vx: (Math.random() - 0.5) * 9,
        vy: -12 - Math.random() * 6,
        age: 0,
        maxAge: 1.7,
        kind: 'letter',
        color: Math.random() > 0.4 ? '#fde68a' : '#fbbf24',
        glyph: ch,
        size: 1,
      });
      return;
    }

    if (particleKind === 'geo') {
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 16,
        y: originY - 5,
        vx: (Math.random() - 0.5) * 14,
        vy: -13 - Math.random() * 6,
        age: 0,
        maxAge: 1.4,
        kind: 'star',
        color: Math.random() > 0.4 ? '#fb923c' : '#fde047',
        glyph: 'STAR',
        size: 1,
      });
    }
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      p.x += p.vx * dt + Math.sin(p.age * 4 + i) * 3 * dt;
      p.y += p.vy * dt;
      if (p.age >= p.maxAge) {
        this.particles.splice(i, 1);
      }
    }
  }

  renderParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      const progress = p.age / p.maxAge;
      const alpha = progress < 0.18 ? progress / 0.18 : Math.max(0, 1 - (progress - 0.35) / 0.65);
      ctx.globalAlpha = alpha;

      if (p.glyph && PIXEL_GLYPHS[p.glyph]) {
        drawGlyph(ctx, PIXEL_GLYPHS[p.glyph], p.x, p.y, p.size, p.color);
      } else if (p.kind === 'smoke') {
        const s = Math.max(2, Math.round(p.size + progress * 2));
        const bx = Math.round(p.x - s / 2);
        const by = Math.round(p.y - s / 2);
        ctx.fillStyle = '#1b1624';
        ctx.fillRect(bx - 1, by, s + 2, s);
        ctx.fillRect(bx, by - 1, s, s + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(bx, by, s, s);
      } else {
        const bx = Math.round(p.x);
        const by = Math.round(p.y);
        ctx.fillStyle = '#1b1624';
        ctx.fillRect(bx - 1, by - 1, p.size + 2, p.size + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(bx, by, p.size, p.size);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, 1, 1);
      }
    }
    ctx.restore();
  }
}
