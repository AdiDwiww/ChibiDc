import type { WorldZoneId } from '../types';
import { gridToIso, ISO_OUTLINE } from './isoPrimitives';
import type { LightSource } from './lightmap';

export const MAX_SKY_LANTERNS = 20;

interface FireworkSpark {
  vx: number;
  vy: number;
  vz: number;
  x: number;
  y: number;
  z: number;
  color: string;
}

interface ActiveFirework {
  id: string;
  zoneId: WorldZoneId;
  gx: number;
  gy: number;
  age: number;
  burstAt: number;
  life: number;
  exploded: boolean;
  palette: [string, string, string];
  glowRgb: [number, number, number];
  sparks: FireworkSpark[];
}

interface ActiveSkyLantern {
  id: string;
  zoneId: WorldZoneId;
  gx: number;
  gy: number;
  gz: number;
  age: number;
  life: number;
  phase: number;
  driftX: number;
  driftY: number;
}

const FIREWORK_THEMES: Array<{
  palette: [string, string, string];
  rgb: [number, number, number];
}> = [
  { palette: ['#fef08a', '#f97316', '#ef4444'], rgb: [255, 190, 88] },
  { palette: ['#e0f2fe', '#38bdf8', '#818cf8'], rgb: [96, 198, 255] },
  { palette: ['#fce7f3', '#f472b6', '#c084fc'], rgb: [244, 128, 224] },
  { palette: ['#dcfce7', '#4ade80', '#2dd4bf'], rgb: [90, 238, 175] },
];

/**
 * Engine efek langit outdoor (Kembang Api warna-warni + maks 20 Lentera Terbang serentak)
 * yang dipakai di SEMUA zona outdoor & ikut melubangi 2-Pass Night Lightmap!
 */
export class SkyEffectSystem {
  private fireworks: ActiveFirework[] = [];
  private lanterns: ActiveSkyLantern[] = [];
  private seq = 1;

  public spawnFirework(zoneId: WorldZoneId, gx: number, gy: number): void {
    const theme = FIREWORK_THEMES[this.seq % FIREWORK_THEMES.length];
    this.fireworks.push({
      id: `fw_${this.seq++}`,
      zoneId,
      gx,
      gy,
      age: 0,
      burstAt: 0.56,
      life: 2.25,
      exploded: false,
      palette: theme.palette,
      glowRgb: theme.rgb,
      sparks: [],
    });
    if (this.fireworks.length > 14) {
      this.fireworks.shift();
    }
  }

  public spawnLantern(zoneId: WorldZoneId, gx: number, gy: number): void {
    // Pastikan maksimal 20 lentera terbang aktif serentak di zona agar selalu 60 FPS!
    const inZone = this.lanterns.filter((l) => l.zoneId === zoneId);
    if (inZone.length >= MAX_SKY_LANTERNS) {
      const oldest = inZone[0];
      const idx = this.lanterns.indexOf(oldest);
      if (idx >= 0) this.lanterns.splice(idx, 1);
    }
    this.lanterns.push({
      id: `lan_${this.seq++}`,
      zoneId,
      gx,
      gy,
      gz: 18,
      age: 0,
      life: 19.0,
      phase: Math.random() * Math.PI * 2,
      driftX: (Math.random() - 0.5) * 0.14,
      driftY: -0.08 - Math.random() * 0.08,
    });
  }

  public update(dt: number): void {
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.age += dt;
      if (!fw.exploded && fw.age >= fw.burstAt) {
        fw.exploded = true;
        // Buat 26 partikel bintang ledakan melingkar 3D
        const count = 26;
        for (let k = 0; k < count; k++) {
          const ang = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.18;
          const elev = (Math.random() - 0.35) * 26;
          const spd = 22 + Math.random() * 24;
          fw.sparks.push({
            x: 0,
            y: 0,
            z: 88,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd * 0.6,
            vz: elev,
            color: fw.palette[k % 3],
          });
        }
      } else if (fw.exploded) {
        for (const sp of fw.sparks) {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;
          sp.vx *= Math.pow(0.24, dt);
          sp.vy *= Math.pow(0.24, dt);
          sp.vz -= 28 * dt;
        }
      }
      if (fw.age >= fw.life) {
        this.fireworks.splice(i, 1);
      }
    }

    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const lan = this.lanterns[i];
      lan.age += dt;
      lan.gz += 8.5 * dt;
      lan.gx += (lan.driftX + Math.sin(lan.age * 1.1 + lan.phase) * 0.1) * dt;
      lan.gy += lan.driftY * dt;
      if (lan.age >= lan.life) {
        this.lanterns.splice(i, 1);
      }
    }
  }

  public getLightSources(zoneId: WorldZoneId): LightSource[] {
    const out: LightSource[] = [];
    for (const fw of this.fireworks) {
      if (fw.zoneId !== zoneId) continue;
      if (!fw.exploded) {
        const z = 14 + (fw.age / fw.burstAt) * 74;
        out.push({
          gx: fw.gx,
          gy: fw.gy,
          gz: z,
          cutR: 38,
          cutAlpha: 0.72,
          glowR: 34,
          glowRgb: [255, 224, 130],
          glowAlpha: 0.24,
        });
      } else {
        const t = Math.max(0, 1 - (fw.age - fw.burstAt) / (fw.life - fw.burstAt));
        if (t > 0.05) {
          out.push({
            gx: fw.gx,
            gy: fw.gy,
            gz: 88,
            cutR: 135 * t + 32,
            cutAlpha: Math.min(0.95, t * 1.15),
            glowR: 120 * t + 28,
            glowRgb: fw.glowRgb,
            glowAlpha: 0.34 * t,
          });
        }
      }
    }
    for (const lan of this.lanterns) {
      if (lan.zoneId !== zoneId) continue;
      const fade = lan.age > lan.life - 2.5 ? Math.max(0, (lan.life - lan.age) / 2.5) : 1;
      out.push({
        gx: lan.gx,
        gy: lan.gy,
        gz: lan.gz,
        cutR: 36 * fade + 6,
        cutAlpha: 0.62 * fade,
        glowR: 32 * fade + 6,
        glowRgb: [255, 168, 72],
        glowAlpha: 0.22 * fade,
      });
    }
    return out;
  }

  /** Render di dalam konteks dunia (sudah ditranslasikan `-camX, -camY`!) */
  public renderInWorld(ctx: CanvasRenderingContext2D, zoneId: WorldZoneId, nowMs: number): void {
    // 1. Lentera Terbang (warm floating paper lanterns)
    for (const lan of this.lanterns) {
      if (lan.zoneId !== zoneId) continue;
      const fade =
        lan.age < 0.6
          ? lan.age / 0.6
          : lan.age > lan.life - 2.5
            ? Math.max(0, (lan.life - lan.age) / 2.5)
            : 1;
      const pt = gridToIso(lan.gx, lan.gy, lan.gz);
      const lx = Math.round(pt.x);
      const ly = Math.round(pt.y);
      ctx.save();
      ctx.globalAlpha = fade;
      // Halo pendaran oranye hangat
      ctx.fillStyle = 'rgba(251, 146, 60, 0.32)';
      ctx.beginPath();
      ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
      ctx.fill();
      // Bodi lentera kertas pixel 1px outline
      ctx.fillStyle = ISO_OUTLINE;
      ctx.fillRect(lx - 4, ly - 5, 8, 9);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(lx - 3, ly - 4, 6, 7);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(lx - 2, ly - 2, 4, 4);
      const flicker = Math.sin(nowMs * 0.02 + lan.phase) > 0 ? '#fef9c3' : '#fde047';
      ctx.fillStyle = flicker;
      ctx.fillRect(lx - 1, ly, 2, 2);
      ctx.restore();
    }

    // 2. Roket & Ledakan Bintang Kembang Api
    for (const fw of this.fireworks) {
      if (fw.zoneId !== zoneId) continue;
      if (!fw.exploded) {
        const prog = fw.age / fw.burstAt;
        const z = 14 + prog * 74;
        const head = gridToIso(fw.gx, fw.gy, z);
        const tail = gridToIso(fw.gx, fw.gy, Math.max(10, z - 12));
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.round(tail.x), Math.round(tail.y));
        ctx.lineTo(Math.round(head.x), Math.round(head.y));
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(head.x) - 1, Math.round(head.y) - 1, 3, 3);
        ctx.restore();
      } else {
        const t = Math.max(0, 1 - (fw.age - fw.burstAt) / (fw.life - fw.burstAt));
        const origin = gridToIso(fw.gx, fw.gy, 0);
        ctx.save();
        // Flash cincin awal ledakan
        if (t > 0.72) {
          const ringR = (1 - t) * 58 + 6;
          ctx.strokeStyle = `rgba(255, 255, 255, ${((t - 0.72) / 0.28).toFixed(2)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(origin.x, origin.y - 88, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Partikel bintang meluncur & berkedip
        for (let idx = 0; idx < fw.sparks.length; idx++) {
          const sp = fw.sparks[idx];
          const twinkle = ((Math.floor(nowMs / 70) + idx) % 3) === 0 ? 0.65 : 1;
          ctx.globalAlpha = Math.max(0, t * twinkle);
          const sx = Math.round(origin.x + sp.x);
          const sy = Math.round(origin.y + sp.y - sp.z);
          ctx.fillStyle = sp.color;
          const sz = t > 0.45 ? 3 : 2;
          ctx.fillRect(sx - 1, sy - 1, sz, sz);
          // Ekor kilau kecil
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, sy, 1, 1);
        }
        ctx.restore();
      }
    }
  }
}
