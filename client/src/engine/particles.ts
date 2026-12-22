import { CAMPFIRE_POS, RADIO_PROP, ROOM_STATIONS } from '../config/roomLayout';
import type { ItemId, RoomStation } from '../types';
import { gridToIso } from './isoPrimitives';
import { getItemSpriteCanvas, ITEM_SPRITE_SIZE } from './itemSprite';

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity?: number;
  age: number;
  maxAge: number;
  kind: 'zzz' | 'bubble' | 'leaf' | 'heart' | 'smoke' | 'code' | 'letter' | 'star' | 'feather';
  color: string;
  glyph?: string;
  size: number;
}

export interface FlyingProjectile {
  id: string;
  kind: 'pillow' | 'splash' | 'item';
  itemId?: ItemId;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  age: number;
  duration: number;
  arcHeight: number;
  onImpact?: () => void;
}

const PIXEL_GLYPHS: Record<string, string[]> = {
  Z: ['1111', '0010', '0100', '1000', '1111'],
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  W: ['101', '101', '111', '111', '101'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  BANG: ['010', '010', '010', '000', '010'],
  NOTE: ['0011', '0010', '0010', '1110', '1100'],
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
  private projectiles: FlyingProjectile[] = [];

  public clear(): void {
    this.particles.length = 0;
    this.projectiles.length = 0;
  }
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

  emitRadioNote(dt: number): void {
    if (!this.tickTimer('ambient_radio_note', dt, 1.35 + Math.random() * 0.6)) return;
    const pos = gridToIso(
      RADIO_PROP.promptAnchor.gx,
      RADIO_PROP.promptAnchor.gy,
      RADIO_PROP.promptAnchor.gz - 6
    );
    this.particles.push({
      x: pos.x + (Math.random() - 0.5) * 8,
      y: pos.y,
      vx: 3 + (Math.random() - 0.5) * 4,
      vy: -11 - Math.random() * 4,
      age: 0,
      maxAge: 1.7,
      kind: 'letter',
      color: Math.random() > 0.5 ? '#fde047' : '#fda4af',
      glyph: 'NOTE',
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

  /** Cipratan air besar saat melompat masuk ke kolam renang! */
  emitBigPoolSplash(worldX: number, worldY: number): void {
    for (let i = 0; i < 14; i++) {
      const ang = -Math.PI + (i / 13) * Math.PI + (Math.random() - 0.5) * 0.25;
      const spd = 24 + Math.random() * 28;
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 10,
        y: worldY - 3,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        gravity: 95,
        age: 0,
        maxAge: 0.55 + Math.random() * 0.25,
        kind: 'bubble',
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#7dd3fc' : '#38bdf8',
        size: i % 4 === 0 ? 2 : 1,
      });
    }
  }

  emitLandingDust(worldX: number, worldY: number): void {
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 10,
        y: worldY,
        vx: (Math.random() - 0.5) * 18,
        vy: -5 - Math.random() * 7,
        age: 0,
        maxAge: 0.35,
        kind: 'bubble',
        color: '#e7dfd3',
        size: 1,
      });
    }
  }

  emitHighFiveStars(worldX: number, worldY: number): void {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spd = 16 + Math.random() * 14;
      this.particles.push({
        x: worldX,
        y: worldY - 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8,
        age: 0,
        maxAge: 0.85,
        kind: 'star',
        color: i % 2 === 0 ? '#fef08a' : '#fbbf24',
        glyph: 'STAR',
        size: 1,
      });
    }
  }

  emitPokeBang(worldX: number, worldY: number): void {
    this.particles.push({
      x: worldX - 2,
      y: worldY - 36,
      vx: 0,
      vy: -12,
      age: 0,
      maxAge: 0.9,
      kind: 'letter',
      color: '#facc15',
      glyph: 'BANG',
      size: 2,
    });
  }

  emitHeartBurst(worldX: number, worldY: number, count = 5): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 16,
        y: worldY - 22 - Math.random() * 6,
        vx: (Math.random() - 0.5) * 12,
        vy: -14 - Math.random() * 10,
        age: 0,
        maxAge: 1.15 + Math.random() * 0.3,
        kind: 'heart',
        color: i % 2 === 0 ? '#fb7185' : '#f43f5e',
        glyph: 'HEART',
        size: 1,
      });
    }
  }

  emitBandNote(worldX: number, worldY: number, color = '#fde047'): void {
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 10,
      y: worldY - 28,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 8,
      age: 0,
      maxAge: 1.1,
      kind: 'letter',
      color,
      glyph: 'NOTE',
      size: 2,
    });
  }

  emitPillowFeathers(worldX: number, worldY: number): void {
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 10,
        y: worldY - 16 + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 34,
        vy: -14 - Math.random() * 16,
        gravity: 22,
        age: 0,
        maxAge: 1.1 + Math.random() * 0.45,
        kind: 'feather',
        color: i % 3 === 0 ? '#fef3c7' : '#ffffff',
        size: i % 2 === 0 ? 2 : 1,
      });
    }
  }

  emitGiftSparkles(worldX: number, worldY: number, accentColor: string): void {
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      this.particles.push({
        x: worldX + Math.cos(ang) * 4,
        y: worldY - 20 + Math.sin(ang) * 3,
        vx: Math.cos(ang) * 18,
        vy: Math.sin(ang) * 10 - 14,
        age: 0,
        maxAge: 1.1,
        kind: 'star',
        color: i % 2 === 0 ? accentColor : '#fef08a',
        glyph: 'STAR',
        size: 1,
      });
    }
  }

  launchProjectile(
    kind: 'pillow' | 'splash',
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    onImpact?: () => void
  ): void {
    this.projectiles.push({
      id: `${kind}_${Date.now()}_${Math.random()}`,
      kind,
      fromX,
      fromY: fromY - 14,
      toX,
      toY: toY - 14,
      age: 0,
      duration: kind === 'pillow' ? 0.42 : 0.3,
      arcHeight: kind === 'pillow' ? 24 : 14,
      onImpact,
    });
  }

  /** Meluncurkan sprite pixel 16x16 item asli saat memberi item atau menyuapi teman! */
  launchItemProjectile(
    itemId: ItemId,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    onImpact?: () => void
  ): void {
    this.projectiles.push({
      id: `item_${Date.now()}_${Math.random()}`,
      kind: 'item',
      itemId,
      fromX,
      fromY: fromY - 16,
      toX,
      toY: toY - 18,
      age: 0,
      duration: 0.48,
      arcHeight: 26,
      onImpact,
    });
  }

  /** Uap hangat tipis melayang dari piring masakan di atas Meja Makan */
  emitDiningPlateSteam(slotIdx: number, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`plate_steam_${slotIdx}`, dt, 0.9 + Math.random() * 0.4)) return;
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 5,
      y: worldY - 4,
      vx: (Math.random() - 0.5) * 3,
      vy: -9 - Math.random() * 4,
      age: 0,
      maxAge: 1.1,
      kind: 'smoke',
      color: '#fffbeb',
      size: 2,
    });
  }

  /** Partikel bintang meriah saat pemain naik level! */
  emitLevelUpBurst(worldX: number, worldY: number): void {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const spd = 20 + Math.random() * 24;
      this.particles.push({
        x: worldX,
        y: worldY - 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        gravity: 30,
        age: 0,
        maxAge: 1.35 + Math.random() * 0.3,
        kind: 'star',
        color: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#4ade80' : '#fbbf24',
        glyph: 'STAR',
        size: i % 4 === 0 ? 2 : 1,
      });
    }
  }

  /** Jejak Kilau Bintang lembut (Reward Lv. 8+) saat karakter berjalan/skuter/melompat */
  emitSparkleTrail(playerId: string, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`sparkle_trail_${playerId}`, dt, 0.085)) return;
    const cols = ['#fef08a', '#bae6fd', '#f9a8d4', '#fde047'];
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 9,
      y: worldY - 2 - Math.random() * 4,
      vx: (Math.random() - 0.5) * 8,
      vy: -10 - Math.random() * 8,
      age: 0,
      maxAge: 0.65 + Math.random() * 0.25,
      kind: 'star',
      color: cols[Math.floor(Math.random() * cols.length)],
      glyph: 'STAR',
      size: Math.random() > 0.55 ? 2 : 1,
    });
  }

  /** Partikel Zzz melayang dari karakter atau kucing yang sedang tidur */
  emitSleepZzz(entityId: string, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`sleep_zzz_${entityId}`, dt, 0.72 + Math.random() * 0.35)) return;
    this.particles.push({
      x: worldX + 6 + (Math.random() - 0.5) * 4,
      y: worldY - 22,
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

  /** Awan hijau tipis saat kebersihan karakter < 25% (terlihat semua pemain) */
  emitStinkCloud(playerId: string, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`stink_${playerId}`, dt, 0.52 + Math.random() * 0.28)) return;
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 14,
      y: worldY - 12 - Math.random() * 10,
      vx: (Math.random() - 0.5) * 6,
      vy: -8 - Math.random() * 4,
      age: 0,
      maxAge: 1.35,
      kind: 'smoke',
      color: Math.random() > 0.4 ? '#84cc16' : '#a3e635',
      size: 2,
    });
  }

  /** Busa sabun putih & uap hangat saat karakter sedang mandi di shower */
  emitShowerFoam(playerId: string, worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer(`shower_${playerId}`, dt, 0.14 + Math.random() * 0.08)) return;
    const isFoam = Math.random() > 0.35;
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 16,
      y: worldY - 10 - Math.random() * 14,
      vx: (Math.random() - 0.5) * 10,
      vy: -12 - Math.random() * 8,
      age: 0,
      maxAge: 1.0 + Math.random() * 0.35,
      kind: isFoam ? 'smoke' : 'bubble',
      color: isFoam ? '#ffffff' : '#bae6fd',
      size: isFoam ? 3 : 2,
    });
  }

  /** Uap masakan hangat saat kompor aktif memasak */
  emitCookingSteam(worldX: number, worldY: number, dt: number): void {
    if (!this.tickTimer('cook_steam', dt, 0.16 + Math.random() * 0.08)) return;
    this.particles.push({
      x: worldX + (Math.random() - 0.5) * 12,
      y: worldY - 10,
      vx: (Math.random() - 0.5) * 6,
      vy: -15 - Math.random() * 7,
      age: 0,
      maxAge: 1.3,
      kind: 'smoke',
      color: Math.random() > 0.35 ? '#fef3c7' : '#ffffff',
      size: 3,
    });
  }

  /** Sparkle kilau bersih setelah mandi atau dapat item */
  emitCleanSparkles(worldX: number, worldY: number): void {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      this.particles.push({
        x: worldX + Math.cos(ang) * 5,
        y: worldY - 18 + Math.sin(ang) * 4,
        vx: Math.cos(ang) * 20,
        vy: Math.sin(ang) * 12 - 14,
        age: 0,
        maxAge: 1.15,
        kind: 'star',
        color: i % 2 === 0 ? '#bae6fd' : '#fef08a',
        glyph: 'STAR',
        size: 1,
      });
    }
  }

  /** Taburan biji jagung + hati saat memberi pakan ayam */
  emitCornScatter(worldX: number, worldY: number): void {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 10,
        y: worldY - 12,
        vx: (Math.random() - 0.5) * 32,
        vy: -14 - Math.random() * 14,
        gravity: 90,
        age: 0,
        maxAge: 0.65 + Math.random() * 0.2,
        kind: 'bubble',
        color: i % 2 === 0 ? '#facc15' : '#fde047',
        size: 1,
      });
    }
    this.emitHeartBurst(worldX, worldY - 4, 4);
  }

  /** Percikan air penyiram tanaman di kebun */
  emitWateringDrops(worldX: number, worldY: number): void {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: worldX + (Math.random() - 0.5) * 14,
        y: worldY - 14 - Math.random() * 4,
        vx: (Math.random() - 0.5) * 16,
        vy: -4 + Math.random() * 6,
        gravity: 85,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.2,
        kind: 'bubble',
        color: i % 2 === 0 ? '#38bdf8' : '#bae6fd',
        size: 1,
      });
    }
  }

  /** Burst daun & kilau saat panen tanaman kebun */
  emitHarvestBurst(worldX: number, worldY: number, fruitColor: string): void {
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      this.particles.push({
        x: worldX,
        y: worldY - 8,
        vx: Math.cos(ang) * 18,
        vy: Math.sin(ang) * 10 - 16,
        gravity: 40,
        age: 0,
        maxAge: 0.9,
        kind: i % 2 === 0 ? 'star' : 'leaf',
        color: i % 2 === 0 ? fruitColor : '#4ade80',
        glyph: i % 2 === 0 ? 'STAR' : 'LEAF',
        size: 1,
      });
    }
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
      if (p.gravity) p.vy += p.gravity * dt;
      const sway = p.kind === 'feather' ? Math.sin(p.age * 7 + i) * 12 : Math.sin(p.age * 4 + i) * 3;
      p.x += (p.vx + sway) * dt;
      p.y += p.vy * dt;
      if (p.age >= p.maxAge) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      if (pr.age >= pr.duration) {
        this.projectiles.splice(i, 1);
        pr.onImpact?.();
      }
    }
  }

  renderParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // Render proyektil aktif (Bantal Pixel melayang / Semburan Air Kolam)
    for (const pr of this.projectiles) {
      const t = Math.min(1, pr.age / pr.duration);
      const x = pr.fromX + (pr.toX - pr.fromX) * t;
      const y = pr.fromY + (pr.toY - pr.fromY) * t - Math.sin(t * Math.PI) * pr.arcHeight;

      if (pr.kind === 'item' && pr.itemId) {
        const sprite = getItemSpriteCanvas(pr.itemId);
        ctx.drawImage(
          sprite,
          Math.round(x - ITEM_SPRITE_SIZE / 2),
          Math.round(y - ITEM_SPRITE_SIZE / 2)
        );
      } else if (pr.kind === 'pillow') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * Math.PI * 2.5);
        // Sprite bantal pixel putih-krem dengan outline gelap 1px
        ctx.fillStyle = '#1b1624';
        ctx.fillRect(-6, -4, 12, 8);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-5, -3, 10, 6);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-5, 1, 10, 2);
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(-2, -1, 4, 2);
        ctx.restore();
      } else {
        // Semburan tetesan air biru menuju target
        for (let k = 0; k < 4; k++) {
          const dtT = Math.max(0, t - k * 0.06);
          const dx = pr.fromX + (pr.toX - pr.fromX) * dtT + (k - 1.5) * 2;
          const dy =
            pr.fromY + (pr.toY - pr.fromY) * dtT - Math.sin(dtT * Math.PI) * pr.arcHeight + (k % 2) * 2;
          ctx.fillStyle = '#1b1624';
          ctx.fillRect(Math.round(dx) - 1, Math.round(dy) - 1, 4, 4);
          ctx.fillStyle = k % 2 === 0 ? '#7dd3fc' : '#ffffff';
          ctx.fillRect(Math.round(dx), Math.round(dy), 2, 2);
        }
      }
    }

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
      } else if (p.kind === 'feather') {
        const bx = Math.round(p.x);
        const by = Math.round(p.y);
        ctx.fillStyle = '#1b1624';
        ctx.fillRect(bx - 1, by - 1, p.size + 3, p.size + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(bx, by, p.size + 1, p.size);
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
