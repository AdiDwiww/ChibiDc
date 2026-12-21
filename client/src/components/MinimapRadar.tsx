import { useEffect, useState } from 'react';
import { FISH_POND_PROP, MAP_ZONE_LIST, POOL_WATER_BOUNDS, SLOTS } from '../config/roomLayout';
import type { MapZoneId, PlayerState } from '../types';

interface MinimapRadarProps {
  players: PlayerState[];
  selfId: string | null;
  currentZoneId: MapZoneId | null;
  touchMode?: boolean;
  onNavigateZone: (zoneId: MapZoneId) => void;
}

const MAP_MIN_X = 4;
const MAP_MAX_X = 43;
const MAP_MIN_Y = 4;
const MAP_MAX_Y = 41;
const SPAN_X = MAP_MAX_X - MAP_MIN_X;
const SPAN_Y = MAP_MAX_Y - MAP_MIN_Y;

function toPctX(gx: number): number {
  return Math.max(0, Math.min(100, ((gx - MAP_MIN_X) / SPAN_X) * 100));
}

function toPctY(gy: number): number {
  return Math.max(0, Math.min(100, ((gy - MAP_MIN_Y) / SPAN_Y) * 100));
}

export function MinimapRadar({
  players,
  selfId,
  currentZoneId,
  touchMode = false,
  onNavigateZone,
}: MinimapRadarProps) {
  const [collapsed, setCollapsed] = useState<boolean>(touchMode);

  useEffect(() => {
    setCollapsed(touchMode);
  }, [touchMode]);

  const anySpeaking = players.some((p) => p.isSpeaking);

  if (collapsed) {
    return (
      <div
        className={`minimap-shell collapsed ${touchMode ? 'mobile-pill' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={`pixel-btn compact minimap-toggle-btn ${touchMode ? 'mobile-map-btn' : ''}`}
          onClick={() => setCollapsed(false)}
          title="Buka Minimap 8 Kamar"
          aria-label={`Buka Minimap (${players.length} penghuni online)`}
        >
          <span>🗺️</span>
          {!touchMode && <span>Peta</span>}
          <span className={`minimap-online-badge ${anySpeaking ? 'speaking' : ''}`}>
            {players.length}/8
          </span>
        </button>
      </div>
    );
  }

  return (
    <>
      {touchMode && (
        <div
          className="minimap-mobile-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setCollapsed(true);
          }}
          onPointerDown={(e) => e.stopPropagation()}
        />
      )}
      <aside
        className={`minimap-shell pixel-card ${touchMode ? 'mobile-expanded' : ''}`}
        aria-label="Minimap Radar Apartemen 8 Kamar"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="minimap-header">
          <span className="minimap-title">🗺️ DENAH ({players.length}/8)</span>
          <button
            type="button"
            className="minimap-close-btn"
            onClick={() => setCollapsed(true)}
            title="Sembunyikan minimap"
          >
            {touchMode ? '✕' : '—'}
          </button>
        </div>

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
                onClick={() => {
                  onNavigateZone(zone.id);
                  if (touchMode) setCollapsed(true);
                }}
                title={`Klik untuk jalan otomatis ke ${zone.label}`}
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

        <div className="minimap-footer">
          {touchMode ? 'Tap kamar / kolam untuk jalan (A*)' : 'Klik kamar / kolam untuk jalan (A*)'}
        </div>
      </aside>
    </>
  );
}
