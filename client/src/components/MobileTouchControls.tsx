import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent } from 'react';
import { QUICK_EMOTES } from '../config/roomLayout';
import type { SlotId } from '../types';
import type { ContextActionTarget } from './HangoutCanvas';

export interface JoystickVector {
  sx: number;
  sy: number;
}

interface MobileTouchControlsProps {
  joystickVectorRef: MutableRefObject<JoystickVector>;
  activePrompt: ContextActionTarget | null;
  canJump: boolean;
  isSeated: boolean;
  onJoystickStart?: () => void;
  onJump: () => void;
  onTriggerAction: () => void;
  onSendEmote: (emote: string) => void;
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

function getActionMeta(prompt: ContextActionTarget): { icon: string; label: string; color: string } {
  if (prompt.kind === 'bed') {
    return prompt.isWake
      ? { icon: '🚶', label: 'Bangun', color: '#fde68a' }
      : { icon: '🛏️', label: 'Tidur', color: '#bae6fd' };
  }
  if (prompt.kind === 'cat') {
    return { icon: '🐱', label: `Elus ${prompt.name}`, color: '#fda4af' };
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
      label: prompt.eggs > 0 ? `Telur (${prompt.eggs})` : 'Sarang',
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
    return { icon: '🤝', label: prompt.nickname.slice(0, 9), color: '#a5f3fc' };
  }
  const short = SHORT_STATION_LABELS[prompt.id];
  return {
    icon: short?.icon ?? prompt.icon,
    label: short?.label ?? prompt.label,
    color: prompt.color,
  };
}

export function MobileTouchControls({
  joystickVectorRef,
  activePrompt,
  canJump,
  isSeated,
  onJoystickStart,
  onJump,
  onTriggerAction,
  onSendEmote,
}: MobileTouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number; maxRadius: number }>({
    x: 0,
    y: 0,
    maxRadius: 34,
  });

  const [joystickEngaged, setJoystickEngaged] = useState(false);
  const [emoteTrayOpen, setEmoteTrayOpen] = useState(false);

  useEffect(() => {
    if (activePrompt) setEmoteTrayOpen(false);
  }, [activePrompt]);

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
    setJoystickEngaged(false);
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

  const handleJoyPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerIdRef.current !== null) return;
    const base = baseRef.current;
    if (!base) return;

    const rect = base.getBoundingClientRect();
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      maxRadius: Math.max(24, rect.width * 0.34),
    };

    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan
    }

    setJoystickEngaged(true);
    onJoystickStart?.();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    e.stopPropagation();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handleJoyPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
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

  const handleActionPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (activePrompt) {
      onTriggerAction();
    } else {
      setEmoteTrayOpen((prev) => !prev);
    }
  };

  const handleEmotePick = (e: PointerEvent<HTMLButtonElement>, emote: string) => {
    e.stopPropagation();
    onSendEmote(emote);
    setEmoteTrayOpen(false);
  };

  const actionMeta = activePrompt ? getActionMeta(activePrompt) : null;

  return (
    <div
      className="touch-controls-layer"
      aria-label="Kontrol Sentuh Mobile"
      onClick={(e) => e.stopPropagation()}
    >
      {/* POJOK KIRI BAWAH: Virtual Analog Joystick 360° */}
      <div
        ref={baseRef}
        className={`touch-joystick-base ${joystickEngaged ? 'engaged' : ''}`}
        role="application"
        aria-label="Joystick Gerak 360 Derajat"
        onPointerDown={handleJoyPointerDown}
        onPointerMove={handleJoyPointerMove}
        onPointerUp={handleJoyPointerEnd}
        onPointerCancel={handleJoyPointerEnd}
        onLostPointerCapture={handleJoyPointerEnd}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="joy-tick joy-n" aria-hidden="true" />
        <span className="joy-tick joy-s" aria-hidden="true" />
        <span className="joy-tick joy-w" aria-hidden="true" />
        <span className="joy-tick joy-e" aria-hidden="true" />
        <div ref={knobRef} className="touch-joystick-knob" />
      </div>

      {/* POJOK KANAN BAWAH: Tombol Lompat (juga Cancel Duduk!) + Tombol Aksi Dinamis */}
      <div className="touch-action-cluster">
        {!activePrompt && emoteTrayOpen && (
          <div
            className="touch-emote-tray pixel-card"
            role="group"
            aria-label="Pilih Emote Cepat"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {QUICK_EMOTES.map((emote) => (
              <button
                key={emote}
                type="button"
                className="pixel-btn touch-emote-pill"
                onPointerDown={(e) => handleEmotePick(e, emote)}
              >
                {emote}
              </button>
            ))}
          </div>
        )}

        <div className="touch-right-btn-row">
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
            title={isSeated ? 'Ketuk untuk lompat bangun dari kursi' : 'Lompat'}
          >
            <span className="touch-jump-icon">⬆️</span>
            <span className="touch-jump-label">{isSeated ? 'Bangun' : 'Lompat'}</span>
          </button>

          <button
            type="button"
            className={`touch-action-btn ${actionMeta ? 'active-context' : 'idle-emote'}`}
            style={
              actionMeta
                ? { ['--action-accent' as string]: actionMeta.color }
                : undefined
            }
            onPointerDown={handleActionPointerDown}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={actionMeta ? actionMeta.label : 'Kirim Emote Cepat'}
          >
            <span className="touch-action-icon">{actionMeta ? actionMeta.icon : '😊'}</span>
            <span className="touch-action-label">{actionMeta ? actionMeta.label : 'Emote'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
