import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import type { SlotId } from '../types';
import type { ContextActionTarget } from './HangoutCanvas';

export interface JoystickVector {
  sx: number;
  sy: number;
}

const DEADZONE = 0.16;

const SHORT_STATION_LABELS: Record<SlotId, { icon: string; label: string }> = {
  ilkom_1: { icon: '💻', label: 'Ngoding' },
  ilkom_2: { icon: '💻', label: 'Ngoding' },
  ilkom_3: { icon: '💻', label: 'Ngoding' },
  kedokteran: { icon: '🩺', label: 'X-Ray' },
  biologi: { icon: '🔬', label: 'Mikroskop' },
  farmasi: { icon: '🧪', label: 'Racik' },
  geografi: { icon: '🌍', label: 'Globe' },
  bahasa_inggris: { icon: '🎙️', label: 'Podcast' },
};

export function getMobileActionMeta(
  prompt: ContextActionTarget
): { icon: string; label: string; color: string } {
  if (prompt.kind === 'bed') {
    return prompt.isWake
      ? { icon: '🚶', label: 'Bangun', color: '#fde68a' }
      : { icon: '🛏️', label: 'Tidur', color: '#bae6fd' };
  }
  if (prompt.kind === 'cat') {
    return { icon: '🐱', label: prompt.name, color: '#fda4af' };
  }
  if (prompt.kind === 'radio') {
    return { icon: '📻', label: 'Radio', color: '#fde047' };
  }
  if (prompt.kind === 'fridge') {
    return { icon: '🧊', label: 'Kulkas', color: '#86efac' };
  }
  if (prompt.kind === 'stove') {
    return { icon: '🍳', label: 'Masak', color: '#fbbf24' };
  }
  if (prompt.kind === 'sink') {
    return { icon: '🧼', label: 'Cuci', color: '#38bdf8' };
  }
  if (prompt.kind === 'dining_table') {
    return {
      icon: prompt.action === 'eat' ? '🍽️' : '🍲',
      label: prompt.action === 'eat' ? 'Makan' : 'Sajikan',
      color: '#fbbf24',
    };
  }
  if (prompt.kind === 'fishing_board') {
    return { icon: '🏆', label: 'Rekor', color: '#fde047' };
  }
  if (prompt.kind === 'shower') {
    return { icon: '🚿', label: 'Mandi', color: '#7dd3fc' };
  }
  if (prompt.kind === 'garden') {
    const short =
      prompt.action === 'plant'
        ? 'Tanam'
        : prompt.action === 'water'
          ? 'Siram'
          : prompt.action === 'harvest'
            ? 'Panen'
            : 'Tumbuh';
    return { icon: prompt.icon, label: short, color: prompt.color };
  }
  if (prompt.kind === 'coop_feed') {
    return { icon: '🌽', label: 'Pakan', color: '#facc15' };
  }
  if (prompt.kind === 'coop_nest') {
    return {
      icon: '🥚',
      label: prompt.eggs > 0 ? `Telur(${prompt.eggs})` : 'Sarang',
      color: '#fde68a',
    };
  }
  if (prompt.kind === 'fish_pond') {
    return {
      icon: prompt.phase === 'bite' ? '🐟' : '🎣',
      label:
        prompt.phase === 'bite'
          ? 'Tarik!'
          : prompt.phase === 'casting'
            ? 'Tunggu'
            : 'Mancing',
      color: prompt.phase === 'bite' ? '#facc15' : '#2dd4bf',
    };
  }
  if (prompt.kind === 'player') {
    return { icon: '🤝', label: prompt.nickname.slice(0, 8), color: '#a5f3fc' };
  }
  if (prompt.kind === 'rooftop_lift') {
    return { icon: '🛗', label: 'Rooftop', color: '#38bdf8' };
  }
  if (prompt.kind === 'apartment_lift') {
    return { icon: '🛗', label: 'Turun', color: '#38bdf8' };
  }
  if (prompt.kind === 'whiteboard') {
    return { icon: '🎨', label: 'Gambar', color: '#f472b6' };
  }
  if (prompt.kind === 'mading') {
    return { icon: '📌', label: 'Mading', color: '#fde047' };
  }
  if (prompt.kind === 'wheel') {
    return { icon: '🎡', label: 'Spin', color: '#c084fc' };
  }
  if (prompt.kind === 'photo_frame') {
    return { icon: '🖼️', label: 'Foto', color: '#fbbf24' };
  }
  if (prompt.kind === 'cinema') {
    return { icon: '🎬', label: 'Fokus', color: '#818cf8' };
  }
  if (prompt.kind === 'telescope') {
    return { icon: '🔭', label: 'Bintang', color: '#facc15' };
  }
  if (prompt.kind === 'bbq') {
    return { icon: '🔥', label: 'BBQ', color: '#fb923c' };
  }
  if (prompt.kind === 'street_gate') {
    return { icon: '🛣️', label: 'Jalan', color: '#fbbf24' };
  }
  if (prompt.kind === 'apartment_gate') {
    return { icon: '🏠', label: 'Pulang', color: '#f59e0b' };
  }
  if (prompt.kind === 'shipping_bin' || prompt.kind === 'street_shipping_bin') {
    return { icon: '📦', label: 'Jual', color: '#facc15' };
  }
  if (prompt.kind === 'cafe_shop') {
    return { icon: '☕', label: 'Dekor', color: '#fb923c' };
  }
  if (prompt.kind === 'minimarket_shop') {
    return { icon: '🏪', label: 'Belanja', color: '#38bdf8' };
  }
  if (prompt.kind === 'claw_machine') {
    return { icon: '🕹️', label: 'Capit', color: '#f472b6' };
  }
  if (prompt.kind === 'room_decor') {
    return { icon: '🛋️', label: 'Hias', color: '#f5b971' };
  }
  if (prompt.kind === 'room_aquarium') {
    return { icon: '🐠', label: 'Akuarium', color: '#38bdf8' };
  }
  if (prompt.kind === 'street_forest_bus') {
    return { icon: '🌲', label: 'Hutan', color: '#22c55e' };
  }
  if (prompt.kind === 'street_beach_bus') {
    return { icon: '🏖️', label: 'Pantai', color: '#06b6d4' };
  }
  if (prompt.kind === 'beach_street_bus' || prompt.kind === 'forest_street_bus') {
    return { icon: '🚌', label: 'Kota', color: '#fb923c' };
  }
  if (prompt.kind === 'beach_shipping_bin') {
    return { icon: '📦', label: 'Jual', color: '#facc15' };
  }
  if (prompt.kind === 'beach_pier_fish') {
    return {
      icon: prompt.phase === 'bite' ? '🐟' : '🎣',
      label: prompt.phase === 'bite' ? 'Tarik!' : prompt.phase === 'casting' ? 'Tunggu' : 'Mancing',
      color: prompt.phase === 'bite' ? '#facc15' : '#38bdf8',
    };
  }
  if (prompt.kind === 'beach_boat') {
    return { icon: '🛶', label: 'Rakit', color: '#fde047' };
  }
  if (prompt.kind === 'forest_tent') {
    return prompt.isWake
      ? { icon: '🚶', label: 'Bangun', color: '#fde68a' }
      : { icon: '⛺', label: 'Tidur', color: '#fb923c' };
  }
  if (prompt.kind === 'forest_forage') {
    return { icon: prompt.icon, label: 'Petik', color: '#4ade80' };
  }
  if (prompt.kind === 'forest_firefly') {
    return { icon: '✨', label: 'Tangkap', color: '#bef264' };
  }
  if (prompt.kind === 'street_night_market') {
    return { icon: '🏮', label: 'Pasar', color: '#f97316' };
  }
  if (prompt.kind === 'night_market_exit') {
    return { icon: '🚪', label: 'Kota', color: '#fb923c' };
  }
  if (prompt.kind === 'nm_snacks') {
    return { icon: '🍢', label: 'Jajan', color: '#f97316' };
  }
  if (prompt.kind === 'nm_ringtoss') {
    return { icon: '🎯', label: 'Gelang', color: '#fde047' };
  }
  if (prompt.kind === 'nm_fireworks') {
    return { icon: '🎆', label: 'Kembang', color: '#38bdf8' };
  }
  if (prompt.kind === 'nm_carousel') {
    return { icon: '🎠', label: 'Komidi', color: '#f472b6' };
  }
  if (prompt.kind === 'forest_cave_crevice') {
    return { icon: '💎', label: 'Gua', color: '#38bdf8' };
  }
  if (prompt.kind === 'cave_exit') {
    return { icon: '🚪', label: 'Keluar', color: '#fbbf24' };
  }
  if (prompt.kind === 'cave_pool_fish') {
    return {
      icon: prompt.phase === 'bite' ? '💎' : '🎣',
      label: prompt.phase === 'bite' ? 'Tarik!' : prompt.phase === 'casting' ? 'Tunggu' : 'Mancing',
      color: prompt.phase === 'bite' ? '#facc15' : '#38bdf8',
    };
  }
  if (prompt.kind === 'hide_seek_bell') {
    return { icon: '🙈', label: 'Umpet', color: '#facc15' };
  }
  if (prompt.kind === 'hide_seek_catch') {
    return { icon: '🖐️', label: 'Tangkap!', color: '#ef4444' };
  }
  if (prompt.kind === 'race_board_street' || prompt.kind === 'race_board_beach') {
    return { icon: '🏁', label: 'Balap', color: '#facc15' };
  }
  if (prompt.kind === 'word_chain_lounge' || prompt.kind === 'word_chain_cafe') {
    return { icon: '💣', label: 'Bom Kata', color: '#f97316' };
  }
  const short = SHORT_STATION_LABELS[prompt.id];
  return {
    icon: short?.icon ?? prompt.icon,
    label: short?.label ?? prompt.label,
    color: prompt.color,
  };
}

interface TouchJoystickProps {
  joystickVectorRef: MutableRefObject<JoystickVector>;
  onJoystickStart?: () => void;
}

/**
 * ZONA 4 (Kiri Bawah Mobile): Steril khusus Virtual Analog Joystick 360° (Multi-Touch pointerId).
 */
export function TouchJoystick({ joystickVectorRef, onJoystickStart }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number; maxRadius: number }>({
    x: 0,
    y: 0,
    maxRadius: 34,
  });

  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    return () => {
      joystickVectorRef.current = { sx: 0, sy: 0 };
    };
  }, [joystickVectorRef]);

  const setKnobVisual = (dx: number, dy: number) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }
  };

  const resetJoystick = () => {
    activePointerIdRef.current = null;
    joystickVectorRef.current = { sx: 0, sy: 0 };
    setKnobVisual(0, 0);
    setEngaged(false);
  };

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const { x, y, maxRadius } = centerRef.current;
    const rawDx = clientX - x;
    const rawDy = clientY - y;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, maxRadius);
    const nx = dist > 0.001 ? rawDx / dist : 0;
    const ny = dist > 0.001 ? rawDy / dist : 0;

    setKnobVisual(nx * clampedDist, ny * clampedDist);

    const normMag = maxRadius > 0 ? clampedDist / maxRadius : 0;
    if (normMag <= DEADZONE) {
      joystickVectorRef.current = { sx: 0, sy: 0 };
      return;
    }

    const scaled = (normMag - DEADZONE) / (1 - DEADZONE);
    joystickVectorRef.current = {
      sx: nx * scaled,
      sy: ny * scaled,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerIdRef.current !== null) return;
    const base = baseRef.current;
    if (!base) return;

    const rect = base.getBoundingClientRect();
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      maxRadius: Math.max(22, rect.width * 0.34),
    };

    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan
    }

    setEngaged(true);
    onJoystickStart?.();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    e.stopPropagation();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Abaikan
    }
    resetJoystick();
  };

  return (
    <div
      ref={baseRef}
      data-hud-zone="joystick"
      className={`touch-joystick-base ${engaged ? 'engaged' : ''}`}
      role="application"
      aria-label="Joystick Gerak 360 Derajat"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="joy-tick joy-n" aria-hidden="true" />
      <span className="joy-tick joy-s" aria-hidden="true" />
      <span className="joy-tick joy-w" aria-hidden="true" />
      <span className="joy-tick joy-e" aria-hidden="true" />
      <div ref={knobRef} className="touch-joystick-knob" />
    </div>
  );
}

interface TouchActionClusterProps {
  activePrompt: ContextActionTarget | null;
  canJump: boolean;
  isSeated: boolean;
  onJump: () => void;
  onTriggerAction: () => void;
  onToggleEmotes: () => void;
}

/**
 * ZONA 6 (Kanan Bawah Mobile): Cluster Tombol Lompat/Bangun (46-50px) + Aksi Kontekstual (56-62px)
 * dengan gap aman 10px sehingga jempol tidak pernah salah tekan.
 */
export function TouchActionCluster({
  activePrompt,
  canJump,
  isSeated,
  onJump,
  onTriggerAction,
  onToggleEmotes,
}: TouchActionClusterProps) {
  const actionMeta = activePrompt ? getMobileActionMeta(activePrompt) : null;

  return (
    <div
      data-hud-zone="touch-actions"
      className="touch-right-btn-row"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={!canJump}
        className={`touch-jump-btn ${!canJump ? 'disabled' : ''} ${isSeated ? 'seated-stand' : ''}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (canJump) onJump();
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={isSeated ? 'Lompat / Bangun dari Kursi' : 'Lompat'}
        title={isSeated ? 'Bangun dari kursi' : 'Lompat'}
      >
        <span className="touch-jump-icon">⬆️</span>
        <span className="touch-jump-label">{isSeated ? 'Bangun' : 'Lompat'}</span>
      </button>

      <button
        type="button"
        className={`touch-action-btn ${actionMeta ? 'active-context' : 'idle-emote'}`}
        style={
          actionMeta ? { ['--action-accent' as string]: actionMeta.color } : undefined
        }
        onPointerDown={(e) => {
          e.stopPropagation();
          if (activePrompt) onTriggerAction();
          else onToggleEmotes();
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={actionMeta ? actionMeta.label : 'Buka Emote Cepat'}
      >
        <span className="touch-action-icon">{actionMeta ? actionMeta.icon : '😄'}</span>
        <span className="touch-action-label">{actionMeta ? actionMeta.label : 'Emote'}</span>
      </button>
    </div>
  );
}
