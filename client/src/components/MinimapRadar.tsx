import { useState } from 'react';
import {
  FISH_POND_PROP,
  MAP_ZONE_LIST,
  POOL_WATER_BOUNDS,
  SLOTS,
  WORLD_ZONES,
} from '../config/roomLayout';
import type { MapZoneId, PlayerState, SpecialZonesState, WorldZoneId } from '../types';

interface MinimapRadarProps {
  players: PlayerState[];
  selfId: string | null;
  selfZoneId: WorldZoneId;
  currentZoneId: MapZoneId | null;
  special?: SpecialZonesState | null;
  nightMarketOpen?: boolean;
  hideOtherPlayers?: boolean;
  compact?: boolean;
  onNavigateZone: (zoneId: MapZoneId) => void;
  onNavigateRooftopSpot?: (gx: number, gy: number) => void;
  onNavigateStreetSpot?: (gx: number, gy: number) => void;
  onNavigateBeachSpot?: (gx: number, gy: number) => void;
  onNavigateForestSpot?: (gx: number, gy: number) => void;
  onNavigateNightMarketSpot?: (gx: number, gy: number) => void;
  onNavigateCaveSpot?: (gx: number, gy: number) => void;
  onTravelZone: (targetZoneId: WorldZoneId) => void;
  onSamperinPlayer: (targetPlayerId: string) => void;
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

const ROOFTOP_MINI_SPOTS: Array<{
  id: string;
  label: string;
  color: string;
  left: number;
  top: number;
  width: number;
  height: number;
  gx: number;
  gy: number;
}> = [
  { id: 'lift', label: '🛗 LIFT', color: '#38bdf8', left: 42, top: 6, width: 18, height: 14, gx: 13.0, gy: 6.4 },
  { id: 'cinema', label: '🎬 CINEMA', color: '#818cf8', left: 8, top: 24, width: 42, height: 34, gx: 7.5, gy: 10.6 },
  { id: 'bbq', label: '🔥 BBQ', color: '#fb923c', left: 64, top: 22, width: 28, height: 22, gx: 19.6, gy: 8.6 },
  { id: 'band', label: '🎸 BAND', color: '#f472b6', left: 54, top: 46, width: 22, height: 18, gx: 17.0, gy: 13.7 },
  { id: 'telescope', label: '🔭 BINTANG', color: '#facc15', left: 78, top: 52, width: 20, height: 26, gx: 20.6, gy: 15.8 },
  { id: 'photo', label: '📸 SKYLINE', color: '#4ade80', left: 10, top: 66, width: 54, height: 24, gx: 10.5, gy: 16.0 },
];

/**
 * Panel Minimap & Peta Dunia Multi-Zona (2 Tab di dalam 1 panel: 🗺️ Denah | 🌍 Peta Dunia).
 * Dirender langsung di dalam Zona 3 (Kanan Atas) pada layar besar (>= 1024x600),
 * atau di dalam ModalShell pada layar kecil / HP agar tidak pernah menutupi tombol HUD.
 */
const STREET_MINI_SPOTS: Array<{
  id: string;
  label: string;
  color: string;
  left: number;
  top: number;
  width: number;
  height: number;
  gx: number;
  gy: number;
}> = [
  { id: 'gate', label: '🚪 APARTEMEN', color: '#f59e0b', left: 38, top: 6, width: 24, height: 15, gx: 18.0, gy: 6.45 },
  { id: 'cafe', label: '☕ KAFE', color: '#fb923c', left: 6, top: 24, width: 28, height: 20, gx: 9.8, gy: 7.2 },
  { id: 'bin', label: '📦 JUAL', color: '#eab308', left: 36, top: 26, width: 16, height: 15, gx: 15.45, gy: 10.8 },
  { id: 'market', label: '🏪 24H', color: '#38bdf8', left: 56, top: 24, width: 25, height: 20, gx: 25.0, gy: 7.2 },
  { id: 'claw', label: '🕹️ CAPIT', color: '#f472b6', left: 82, top: 24, width: 15, height: 18, gx: 29.8, gy: 7.3 },
  { id: 'race', label: '🏁 BALAP', color: '#facc15', left: 36, top: 43, width: 24, height: 14, gx: 18.0, gy: 15.2 },
  { id: 'night_market', label: '🏮 PASAR', color: '#f97316', left: 76, top: 44, width: 21, height: 13, gx: 29.6, gy: 15.2 },
  { id: 'bus_forest', label: '🚌 HUTAN', color: '#22c55e', left: 3, top: 60, width: 19, height: 18, gx: 6.35, gy: 18.15 },
  { id: 'band', label: '🎸 BAND', color: '#f472b6', left: 4, top: 80, width: 26, height: 14, gx: 9.2, gy: 21.6 },
  { id: 'park', label: '⛲ TAMAN', color: '#4ade80', left: 32, top: 60, width: 42, height: 28, gx: 18.0, gy: 19.2 },
  { id: 'bus_beach', label: '🚌 PANTAI', color: '#06b6d4', left: 76, top: 60, width: 21, height: 22, gx: 29.65, gy: 18.15 },
];

const BEACH_MINI_SPOTS: Array<{
  id: string;
  label: string;
  color: string;
  left: number;
  top: number;
  width: number;
  height: number;
  gx: number;
  gy: number;
}> = [
  { id: 'bus', label: '🚌 KOTA', color: '#fb923c', left: 37, top: 5, width: 24, height: 15, gx: 17.0, gy: 6.6 },
  { id: 'race', label: '🏁 BALAP', color: '#facc15', left: 10, top: 6, width: 24, height: 14, gx: 14.4, gy: 8.6 },
  { id: 'bin', label: '📦 JUAL', color: '#eab308', left: 63, top: 7, width: 18, height: 14, gx: 20.15, gy: 7.65 },
  { id: 'fire', label: '🔥 API', color: '#f97316', left: 10, top: 24, width: 26, height: 20, gx: 10.0, gy: 12.6 },
  { id: 'swing', label: '🌴 AYUNAN', color: '#22c55e', left: 66, top: 24, width: 26, height: 20, gx: 24.75, gy: 11.4 },
  { id: 'pier', label: '🎣 DERMAGA', color: '#38bdf8', left: 38, top: 46, width: 24, height: 34, gx: 17.0, gy: 19.5 },
  { id: 'boat', label: '🛶 RAKIT', color: '#fde047', left: 65, top: 64, width: 25, height: 20, gx: 18.2, gy: 19.5 },
];

const FOREST_MINI_SPOTS: Array<{
  id: string;
  label: string;
  color: string;
  left: number;
  top: number;
  width: number;
  height: number;
  gx: number;
  gy: number;
}> = [
  { id: 'tent', label: '⛺ TENDA', color: '#fb923c', left: 12, top: 10, width: 32, height: 20, gx: 10.6, gy: 10.1 },
  { id: 'onsen', label: '♨️ ONSEN', color: '#2dd4bf', left: 60, top: 10, width: 32, height: 24, gx: 25.0, gy: 10.0 },
  { id: 'fire', label: '🔥 API', color: '#f97316', left: 14, top: 32, width: 28, height: 16, gx: 10.7, gy: 13.0 },
  { id: 'bridge', label: '🌉 JEMBATAN', color: '#a16207', left: 38, top: 50, width: 24, height: 15, gx: 17.0, gy: 15.0 },
  { id: 'forage', label: '🍄 HUTAN', color: '#4ade80', left: 10, top: 68, width: 28, height: 18, gx: 10.0, gy: 18.8 },
  { id: 'bus', label: '🚌 KOTA', color: '#fb923c', left: 40, top: 82, width: 22, height: 14, gx: 17.0, gy: 21.8 },
];

const NIGHT_MARKET_MINI_SPOTS: Array<{
  id: string;
  label: string;
  color: string;
  left: number;
  top: number;
  width: number;
  height: number;
  gx: number;
  gy: number;
}> = [
  { id: 'exit', label: '🚪 KOTA', color: '#fb923c', left: 4, top: 40, width: 18, height: 22, gx: 6.2, gy: 12.2 },
  { id: 'snacks', label: '🍢 JAJAN', color: '#f97316', left: 22, top: 10, width: 26, height: 20, gx: 10.8, gy: 8.2 },
  { id: 'ringtoss', label: '🎯 GELANG', color: '#fde047', left: 56, top: 10, width: 28, height: 20, gx: 21.1, gy: 8.2 },
  { id: 'carousel', label: '🎠 KOMIDI', color: '#f472b6', left: 36, top: 38, width: 28, height: 26, gx: 16.0, gy: 14.8 },
  { id: 'fireworks', label: '🎆 API', color: '#38bdf8', left: 60, top: 68, width: 32, height: 22, gx: 23.3, gy: 15.2 },
];

const CRYSTAL_CAVE_MINI_SPOTS: Array<{
  id: string;
  label: string;
  color: string;
  left: number;
  top: number;
  width: number;
  height: number;
  gx: number;
  gy: number;
}> = [
  { id: 'pool', label: '💎 KOLAM', color: '#38bdf8', left: 10, top: 32, width: 32, height: 34, gx: 12.1, gy: 12.8 },
  { id: 'hq', label: '🪑 MARKAS 8', color: '#c084fc', left: 52, top: 28, width: 38, height: 38, gx: 19.2, gy: 15.2 },
  { id: 'exit', label: '🚪 KELUAR', color: '#fbbf24', left: 38, top: 80, width: 24, height: 15, gx: 14.0, gy: 18.2 },
];

export function MinimapRadar({
  players,
  selfId,
  selfZoneId,
  currentZoneId,
  special,
  nightMarketOpen = false,
  hideOtherPlayers = false,
  compact = false,
  onNavigateZone,
  onNavigateRooftopSpot,
  onNavigateStreetSpot,
  onNavigateBeachSpot,
  onNavigateForestSpot,
  onNavigateNightMarketSpot,
  onNavigateCaveSpot,
  onTravelZone,
  onSamperinPlayer,
  onClose,
}: MinimapRadarProps) {
  const [tab, setTab] = useState<'floorplan' | 'world'>('floorplan');
  const allZonePlayers = players.filter((p) => (p.zoneId ?? 'apartment') === selfZoneId);
  const zonePlayers = hideOtherPlayers
    ? allZonePlayers.filter((p) => p.id === selfId)
    : allZonePlayers;

  return (
    <aside
      className={`minimap-panel ${compact ? 'inline-docked' : 'in-modal'}`}
      aria-label="Minimap Radar & Peta Dunia"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="minimap-panel-head">
        <div className="minimap-tab-strip" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'floorplan'}
            className={`minimap-tab-btn ${tab === 'floorplan' ? 'active' : ''}`}
            onClick={() => setTab('floorplan')}
          >
            🗺️ Denah
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'world'}
            className={`minimap-tab-btn ${tab === 'world' ? 'active' : ''}`}
            onClick={() => setTab('world')}
          >
            🌍 Dunia
          </button>
        </div>
        {compact && onClose && (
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

      {tab === 'floorplan' ? (
        selfZoneId === 'rooftop' ? (
          <>
            <div className="minimap-canvas-box rooftop-mini">
              {ROOFTOP_MINI_SPOTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="minimap-zone-btn outdoor"
                  style={{
                    left: `${sp.left}%`,
                    top: `${sp.top}%`,
                    width: `${sp.width}%`,
                    height: `${sp.height}%`,
                    ['--z-color' as string]: sp.color,
                  }}
                  onClick={() => onNavigateRooftopSpot?.(sp.gx, sp.gy)}
                  title={`Jalan ke ${sp.label}`}
                >
                  <span className="minimap-zone-label">{sp.label}</span>
                </button>
              ))}
              {zonePlayers.map((p) => {
                const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                const isSelf = p.id === selfId;
                const px = Math.max(4, Math.min(96, ((p.x - 1.5) / 23) * 100));
                const py = Math.max(4, Math.min(96, ((p.y - 3.0) / 17.5) * 100));
                return (
                  <div
                    key={p.id}
                    className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
                    }}
                    title={`${p.nickname} [${slotMeta.badge}]`}
                  />
                );
              })}
            </div>
            <div className="minimap-footer">🌃 Rooftop ({zonePlayers.length} di sini) • Klik spot / tab Dunia</div>
          </>
        ) : selfZoneId === 'street' ? (
          <>
            <div className="minimap-canvas-box street-mini">
              {STREET_MINI_SPOTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="minimap-zone-btn outdoor"
                  style={{
                    left: `${sp.left}%`,
                    top: `${sp.top}%`,
                    width: `${sp.width}%`,
                    height: `${sp.height}%`,
                    ['--z-color' as string]: sp.color,
                  }}
                  onClick={() => onNavigateStreetSpot?.(sp.gx, sp.gy)}
                  title={`Jalan ke ${sp.label}`}
                >
                  <span className="minimap-zone-label">{sp.label}</span>
                </button>
              ))}
              {zonePlayers.map((p) => {
                const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                const isSelf = p.id === selfId;
                const px = Math.max(4, Math.min(96, ((p.x - 4.0) / 28) * 100));
                const py = Math.max(4, Math.min(96, ((p.y - 4.0) / 21) * 100));
                return (
                  <div
                    key={p.id}
                    className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
                    }}
                    title={`${p.nickname} [${slotMeta.badge}]`}
                  />
                );
              })}
            </div>
            <div className="minimap-footer">🛣️ Distrik Kafe ({zonePlayers.length} di sini) • Klik spot</div>
          </>
        ) : selfZoneId === 'beach' ? (
          <>
            <div className="minimap-canvas-box beach-mini">
              {BEACH_MINI_SPOTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="minimap-zone-btn outdoor"
                  style={{
                    left: `${sp.left}%`,
                    top: `${sp.top}%`,
                    width: `${sp.width}%`,
                    height: `${sp.height}%`,
                    ['--z-color' as string]: sp.color,
                  }}
                  onClick={() => onNavigateBeachSpot?.(sp.gx, sp.gy)}
                  title={`Jalan ke ${sp.label}`}
                >
                  <span className="minimap-zone-label">{sp.label}</span>
                </button>
              ))}
              {zonePlayers.map((p) => {
                const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                const isSelf = p.id === selfId;
                const px = Math.max(4, Math.min(96, ((p.x - 4.0) / 26) * 100));
                const py = Math.max(4, Math.min(96, ((p.y - 4.0) / 21) * 100));
                return (
                  <div
                    key={p.id}
                    className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
                    }}
                    title={`${p.nickname} [${slotMeta.badge}]`}
                  />
                );
              })}
            </div>
            <div className="minimap-footer">🏖️ Pantai &amp; Dermaga ({zonePlayers.length} di sini)</div>
          </>
        ) : selfZoneId === 'forest' ? (
          <>
            <div className="minimap-canvas-box forest-mini">
              {FOREST_MINI_SPOTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="minimap-zone-btn outdoor"
                  style={{
                    left: `${sp.left}%`,
                    top: `${sp.top}%`,
                    width: `${sp.width}%`,
                    height: `${sp.height}%`,
                    ['--z-color' as string]: sp.color,
                  }}
                  onClick={() => onNavigateForestSpot?.(sp.gx, sp.gy)}
                  title={`Jalan ke ${sp.label}`}
                >
                  <span className="minimap-zone-label">{sp.label}</span>
                </button>
              ))}
              {zonePlayers.map((p) => {
                const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                const isSelf = p.id === selfId;
                const px = Math.max(4, Math.min(96, ((p.x - 4.0) / 26) * 100));
                const py = Math.max(4, Math.min(96, ((p.y - 4.5) / 20.5) * 100));
                return (
                  <div
                    key={p.id}
                    className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
                    }}
                    title={`${p.nickname} [${slotMeta.badge}]`}
                  />
                );
              })}
            </div>
            <div className="minimap-footer">🌲 Hutan Pinus ({zonePlayers.length} di sini)</div>
          </>
        ) : selfZoneId === 'night_market' ? (
          <>
            <div className="minimap-canvas-box nightmarket-mini">
              {NIGHT_MARKET_MINI_SPOTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="minimap-zone-btn outdoor"
                  style={{
                    left: `${sp.left}%`,
                    top: `${sp.top}%`,
                    width: `${sp.width}%`,
                    height: `${sp.height}%`,
                    ['--z-color' as string]: sp.color,
                  }}
                  onClick={() => onNavigateNightMarketSpot?.(sp.gx, sp.gy)}
                  title={`Jalan ke ${sp.label}`}
                >
                  <span className="minimap-zone-label">{sp.label}</span>
                </button>
              ))}
              {zonePlayers.map((p) => {
                const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                const isSelf = p.id === selfId;
                const px = Math.max(4, Math.min(96, ((p.x - 4.5) / 23) * 100));
                const py = Math.max(4, Math.min(96, ((p.y - 4.8) / 15) * 100));
                return (
                  <div
                    key={p.id}
                    className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
                    }}
                    title={`${p.nickname} [${slotMeta.badge}]`}
                  />
                );
              })}
            </div>
            <div className="minimap-footer">🏮 Pasar Malam ({zonePlayers.length} di sini)</div>
          </>
        ) : selfZoneId === 'crystal_cave' ? (
          <>
            <div className="minimap-canvas-box cave-mini">
              {CRYSTAL_CAVE_MINI_SPOTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  className="minimap-zone-btn outdoor"
                  style={{
                    left: `${sp.left}%`,
                    top: `${sp.top}%`,
                    width: `${sp.width}%`,
                    height: `${sp.height}%`,
                    ['--z-color' as string]: sp.color,
                  }}
                  onClick={() => onNavigateCaveSpot?.(sp.gx, sp.gy)}
                  title={`Jalan ke ${sp.label}`}
                >
                  <span className="minimap-zone-label">{sp.label}</span>
                </button>
              ))}
              {zonePlayers.map((p) => {
                const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                const isSelf = p.id === selfId;
                const px = Math.max(4, Math.min(96, ((p.x - 4.0) / 20) * 100));
                const py = Math.max(4, Math.min(96, ((p.y - 5.2) / 15) * 100));
                return (
                  <div
                    key={p.id}
                    className={`minimap-dot ${isSelf ? 'self' : ''} ${p.isSpeaking ? 'speaking' : ''}`}
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      backgroundColor: isSelf ? '#fef08a' : slotMeta.color,
                    }}
                    title={`${p.nickname} [${slotMeta.badge}]`}
                  />
                );
              })}
            </div>
            <div className="minimap-footer">💎 Gua Kristal ({zonePlayers.length} di sini)</div>
          </>
        ) : (
          <>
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

              {zonePlayers.map((p) => {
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
          </>
        )
      ) : (
        <div className="world-map-list">
          {hideOtherPlayers && (
            <div className="coliving-empty-note" style={{ marginBottom: 6 }}>
              🙈 Petak Umpet sedang berlangsung — radar posisi teman &amp; tombol Samperin disembunyikan!
            </div>
          )}
          {WORLD_ZONES.filter((wz) => !wz.secret || Boolean(special?.crystalCaveDiscovered)).map(
            (wz) => {
              const herePlayers = hideOtherPlayers
                ? players.filter((p) => p.id === selfId && (p.zoneId ?? 'apartment') === wz.id)
                : players.filter((p) => (p.zoneId ?? 'apartment') === wz.id);
              const isHere = selfZoneId === wz.id;
              const isNightClosed = Boolean(wz.nightOnly && !nightMarketOpen);
              const canEnter = wz.playable && !isNightClosed;
              return (
                <div
                  key={wz.id}
                  className={`world-zone-card ${isHere ? 'current' : ''} ${!canEnter ? 'locked' : ''}`}
                >
                  <div className="world-zone-top">
                    <div className="world-zone-title" title={wz.name}>
                      <span>{wz.icon}</span>
                      <strong>
                        {compact ? wz.name.split(' ').slice(0, 2).join(' ') : wz.name}
                      </strong>
                      <span className="world-zone-count">
                        {hideOtherPlayers ? '?' : herePlayers.length}
                      </span>
                    </div>
                    {isNightClosed ? (
                      <span className="world-zone-soon" title="Pasar Malam buka jam 19:00 – 03:00">
                        19-03
                      </span>
                    ) : wz.playable ? (
                      <button
                        type="button"
                        className={`ui-btn compact ${isHere ? 'ui-btn-ghost' : 'ui-btn-primary'}`}
                        disabled={isHere}
                        onClick={() => onTravelZone(wz.id)}
                      >
                        {isHere ? 'Di Sini' : 'Pindah'}
                      </button>
                    ) : (
                      <span className="world-zone-soon">Segera</span>
                    )}
                  </div>

                  {!hideOtherPlayers && herePlayers.length > 0 && (
                    <div className="world-zone-friends">
                      {herePlayers.map((fp) => {
                        const sm = SLOTS[fp.avatar.slot] ?? SLOTS.ilkom_1;
                        const isSelf = fp.id === selfId;
                        return (
                          <div key={fp.id} className="world-friend-row">
                            <span className="world-friend-name">
                              <span
                                className="world-friend-dot"
                                style={{ backgroundColor: sm.color }}
                              />
                              {fp.nickname}
                              {isSelf ? ' (Kamu)' : ''}
                            </span>
                            {!isSelf && canEnter && (
                              <button
                                type="button"
                                className="samperin-btn"
                                onClick={() => onSamperinPlayer(fp.id)}
                                title={`Fast travel langsung ke ${fp.nickname}`}
                              >
                                ⚡ Samperin
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      )}
    </aside>
  );
}
