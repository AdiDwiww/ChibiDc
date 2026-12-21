import { FISH_POND_PROP, MAP_ZONE_LIST, POOL_WATER_BOUNDS, SLOTS } from '../config/roomLayout';
import type { MapZoneId, PlayerState } from '../types';

interface MinimapRadarProps {
  players: PlayerState[];
  selfId: string | null;
  currentZoneId: MapZoneId | null;
  compact?: boolean;
  onNavigateZone: (zoneId: MapZoneId) => void;
  onClose?: () => void;
}

const MAP_MIN_X = 4;
const MAP_MAX_X = 45;
const MAP_MIN_Y = 4;
const MAP_MAX_Y = 44;
const SPAN_X = MAP_MAX_X - MAP_MIN_X;
const SPAN_Y = MAP_MAX_Y - MAP_MIN_Y;

function toPctX(gx: number): number {
  return Math.max(0, Math.min(100, ((gx - MAP_MIN_X) / SPAN_X) * 100));
}

function toPctY(gy: number): number {
  return Math.max(0, Math.min(100, ((gy - MAP_MIN_Y) / SPAN_Y) * 100));
}

/**
 * Panel Minimap 17 Zona murni (tanpa position: absolute/fixed liar).
 * Dirender langsung di dalam Zona 3 (Kanan Atas) pada layar besar (>= 1024x600),
 * atau di dalam ModalShell pada layar kecil / HP agar tidak pernah menutupi tombol HUD.
 */
export function MinimapRadar({
  players,
  selfId,
  currentZoneId,
  compact = false,
  onNavigateZone,
  onClose,
}: MinimapRadarProps) {
  return (
    <aside
      className={`minimap-panel ${compact ? 'inline-docked' : 'in-modal'}`}
      aria-label="Minimap Radar Apartemen 8 Kamar"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {compact && (
        <div className="minimap-panel-head">
          <span className="minimap-title">🗺️ DENAH ({players.length}/8)</span>
          {onClose && (
            <button
              type="button"
              className="minimap-hide-btn"
              onClick={onClose}
              title="Sembunyikan minimap"
              aria-label="Sembunyikan minimap"
            >
              —
            </button>
          )}
        </div>
      )}

      <div className="minimap-canvas-box">
        {MAP_ZONE_LIST.map((zone) => {
          const left = toPctX(zone.bounds.minX);
          const top = toPctY(zone.bounds.minY);
          const width = ((zone.bounds.maxX - zone.bounds.minX) / SPAN_X) * 100;
          const height = ((zone.bounds.maxY - zone.bounds.minY) / SPAN_Y) * 100;
          const isCurrent = currentZoneId === zone.id;

          return (
            <button
              key={zone.id}
              type="button"
              className={`minimap-zone-btn ${isCurrent ? 'current' : ''} ${zone.isIndoor ? 'indoor' : 'outdoor'}`}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${width}%`,
                height: `${height}%`,
                ['--z-color' as string]: zone.color,
              }}
              onClick={() => onNavigateZone(zone.id)}
              title={`Jalan otomatis ke ${zone.label}`}
            >
              <span className="minimap-zone-label">{zone.shortLabel}</span>
            </button>
          );
        })}

        <div
          className="minimap-water-rect"
          style={{
            left: `${toPctX(POOL_WATER_BOUNDS.minX)}%`,
            top: `${toPctY(POOL_WATER_BOUNDS.minY)}%`,
            width: `${((POOL_WATER_BOUNDS.maxX - POOL_WATER_BOUNDS.minX) / SPAN_X) * 100}%`,
            height: `${((POOL_WATER_BOUNDS.maxY - POOL_WATER_BOUNDS.minY) / SPAN_Y) * 100}%`,
          }}
        />

        <div
          className="minimap-water-rect fish-pond"
          style={{
            left: `${toPctX(FISH_POND_PROP.waterBounds.minX)}%`,
            top: `${toPctY(FISH_POND_PROP.waterBounds.minY)}%`,
            width: `${((FISH_POND_PROP.waterBounds.maxX - FISH_POND_PROP.waterBounds.minX) / SPAN_X) * 100}%`,
            height: `${((FISH_POND_PROP.waterBounds.maxY - FISH_POND_PROP.waterBounds.minY) / SPAN_Y) * 100}%`,
          }}
        />

        {players.map((p) => {
          const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
          const isSelf = p.id === selfId;
          return (
            <div
              key={p.id}
              className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
              style={{
                left: `${toPctX(p.x)}%`,
                top: `${toPctY(p.y)}%`,
                backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
              }}
              title={`${p.nickname} [${slotMeta.badge}]${p.isSpeaking ? ' • Bicara' : ''}${p.state === 'sleep' ? ' • Tidur' : ''}`}
            />
          );
        })}
      </div>

      <div className="minimap-footer">Klik / tap area untuk berjalan otomatis (A*)</div>
    </aside>
  );
}
