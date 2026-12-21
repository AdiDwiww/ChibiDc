import { useEffect, useRef, useState } from 'react';
import {
  ACCESSORY_OPTIONS,
  HAIR_PRESETS,
  HAIR_STYLE_OPTIONS,
  OUTFIT_STYLE_OPTIONS,
  SHIRT_PRESETS,
  SKIN_PRESETS,
  SLOT_LIST,
  SLOTS,
  SPRITE_HEIGHT,
  SPRITE_WIDTH,
} from '../config/roomLayout';
import { getChibiSpriteProvider } from '../engine/chibiSprite';
import type { AvatarConfig, Direction, OccupiedSlotsMap, SlotId } from '../types';

interface AvatarCustomizerProps {
  avatar: AvatarConfig;
  occupiedSlots: OccupiedSlotsMap;
  selfId: string | null;
  slotError?: string | null;
  onChange: (next: AvatarConfig) => void;
  onClose: () => void;
}

const DIR_LABELS: Record<Direction, string> = {
  down_right: 'Depan-Kanan',
  down_left: 'Depan-Kiri',
  up_left: 'Belakang-Kiri',
  up_right: 'Belakang-Kanan',
};

export function AvatarCustomizer({
  avatar,
  occupiedSlots,
  selfId,
  slotError,
  onChange,
  onClose,
}: AvatarCustomizerProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewDir, setPreviewDir] = useState<Direction>('down_right');
  const currentSlot = SLOTS[avatar.slot] ?? SLOTS.ilkom_1;

  useEffect(() => {
    let rafId = 0;
    const provider = getChibiSpriteProvider();

    const draw = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const frame = Math.floor((now / 1000) * 2.5);
          const sprite = provider.getFrame(avatar, 'idle', previewDir, frame);
          ctx.drawImage(sprite, 0, 0, SPRITE_WIDTH, SPRITE_HEIGHT, 0, 0, canvas.width, canvas.height);
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [avatar, previewDir]);

  const update = (patch: Partial<AvatarConfig>) => {
    onChange({ ...avatar, ...patch });
  };

  const handleSelectSlot = (slotId: SlotId) => {
    const owner = occupiedSlots[slotId];
    if (owner && owner.playerId !== selfId) return;
    const meta = SLOTS[slotId];
    onChange({
      ...avatar,
      slot: slotId,
      hairStyle: meta.defaultHairStyle,
      outfitStyle: meta.defaultOutfitStyle,
      accessory: meta.defaultAccessory,
      shirtColor: meta.defaultShirtColor,
    });
  };

  const cycleDir = () => {
    const order: Direction[] = ['down_right', 'down_left', 'up_left', 'up_right'];
    setPreviewDir((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="pixel-card customizer-panel wide modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Kustomisasi Avatar & Slot Kamar"
      >
        <div className="customizer-header modal-header-sticky">
          <h2 className="pixel-subtitle">AVATAR &amp; SLOT KAMAR EKSKLUSIF</h2>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll modal-landscape-split">
          <div className="modal-col-left">
            {slotError && <div className="login-warning">{slotError}</div>}

            <div className="customizer-preview-bar">
              <div className="chibi-preview-box large">
                <canvas
                  ref={previewCanvasRef}
                  width={128}
                  height={144}
                  className="pixel-canvas"
                  aria-label="Preview karakter chibi"
                />
              </div>
              <div className="customizer-preview-actions">
                <div className="preview-major-line">
                  <span
                    className="major-badge"
                    style={{
                      color: currentSlot.color,
                      backgroundColor: currentSlot.bg,
                      borderColor: currentSlot.color,
                    }}
                  >
                    [{currentSlot.badge}]
                  </span>
                  <strong>{currentSlot.roomName}</strong>
                </div>
                <p className="meta-hint">
                  {currentSlot.themeDesc}. Ganti slot kamar langsung memindahkan kamu ke kamar baru!
                </p>
                <button type="button" className="pixel-btn secondary compact" onClick={cycleDir}>
                  ↻ Putar ({DIR_LABELS[previewDir]})
                </button>
              </div>
            </div>
          </div>

          <div className="modal-col-right">
            {/* Pilihan 8 Slot Eksklusif */}
        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>Pilih Role &amp; Kamar Pribadi (Eksklusif 1 Pemain / Slot)</span>
          </div>
          <div className="major-grid">
            {SLOT_LIST.map((s) => {
              const owner = occupiedSlots[s.id];
              const isTakenByOther = Boolean(owner && owner.playerId !== selfId);
              const isSelected = avatar.slot === s.id;

              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={isTakenByOther}
                  className={`pixel-btn major-option-btn ${isSelected ? 'active' : ''} ${isTakenByOther ? 'locked-slot' : ''}`}
                  style={
                    isSelected
                      ? { borderColor: s.color, boxShadow: `0 3px 0 #120d18, 0 0 10px ${s.color}40` }
                      : undefined
                  }
                  onClick={() => handleSelectSlot(s.id)}
                >
                  <span className="major-opt-icon">{isTakenByOther ? '🔒' : s.icon}</span>
                  <span className="major-opt-text">
                    <span className="major-opt-name">
                      {s.name} <small className="gender-pill">{s.genderHint}</small>
                    </span>
                    {isTakenByOther ? (
                      <span className="slot-taken-tag">Dipakai oleh {owner?.nickname}</span>
                    ) : (
                      <span className="major-opt-tag" style={{ color: s.color }}>
                        [{s.badge}] • {s.themeDesc}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 8 Gaya Rambut / Hijab (Cowok & Cewek) */}
        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>Gaya Rambut / Hijab (Cowok &amp; Cewek)</span>
          </div>
          <div className="style-chip-grid">
            {HAIR_STYLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pixel-btn style-chip-btn ${avatar.hairStyle === opt.id ? 'active' : ''}`}
                onClick={() => update({ hairStyle: opt.id })}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Warna Rambut / Hijab */}
        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>{avatar.hairStyle === 'hijab' ? 'Warna Hijab' : 'Warna Rambut'}</span>
            <input
              type="color"
              className="color-picker-mini"
              value={avatar.hairColor}
              onChange={(e) => update({ hairColor: e.target.value })}
              aria-label="Pilih warna rambut atau hijab kustom"
            />
          </div>
          <div className="swatch-row">
            {HAIR_PRESETS.map((item) => (
              <button
                key={item.color}
                type="button"
                className={`color-swatch ${avatar.hairColor.toLowerCase() === item.color.toLowerCase() ? 'selected' : ''}`}
                style={{ backgroundColor: item.color }}
                title={item.label}
                onClick={() => update({ hairColor: item.color })}
              />
            ))}
          </div>
        </div>

        {/* 5 Pilihan Outfit */}
        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>Gaya Outfit</span>
          </div>
          <div className="accessory-grid">
            {OUTFIT_STYLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pixel-btn accessory-btn ${avatar.outfitStyle === opt.id ? 'active' : ''}`}
                onClick={() => update({ outfitStyle: opt.id })}
              >
                <span>{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Warna Baju */}
        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>Warna Outfit / Baju</span>
            <input
              type="color"
              className="color-picker-mini"
              value={avatar.shirtColor}
              onChange={(e) => update({ shirtColor: e.target.value })}
              aria-label="Pilih warna outfit kustom"
            />
          </div>
          <div className="swatch-row">
            {SHIRT_PRESETS.map((item) => (
              <button
                key={item.color}
                type="button"
                className={`color-swatch ${avatar.shirtColor.toLowerCase() === item.color.toLowerCase() ? 'selected' : ''}`}
                style={{ backgroundColor: item.color }}
                title={item.label}
                onClick={() => update({ shirtColor: item.color })}
              />
            ))}
          </div>
        </div>

        {/* Warna Kulit & Aksesoris Kepala */}
        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>Warna Kulit</span>
          </div>
          <div className="swatch-row">
            {SKIN_PRESETS.map((item) => (
              <button
                key={item.color}
                type="button"
                className={`color-swatch ${avatar.skinColor.toLowerCase() === item.color.toLowerCase() ? 'selected' : ''}`}
                style={{ backgroundColor: item.color }}
                title={item.label}
                onClick={() => update({ skinColor: item.color })}
              />
            ))}
          </div>
        </div>

        <div className="customizer-group">
          <div className="customizer-label-row">
            <span>Aksesoris Kepala</span>
          </div>
          <div className="accessory-grid">
            {ACCESSORY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pixel-btn accessory-btn ${avatar.accessory === opt.id ? 'active' : ''}`}
                onClick={() => update({ accessory: opt.id })}
              >
                <span>{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
          </div>
        </div>

        <div className="modal-footer-sticky">
          <button type="button" className="pixel-btn primary full-width" onClick={onClose}>
            ✓ Selesai &amp; Simpan
          </button>
        </div>
      </div>
    </div>
  );
}
