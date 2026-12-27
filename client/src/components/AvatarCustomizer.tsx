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
import { ModalShell } from './ModalShell';

interface AvatarCustomizerProps {
  avatar: AvatarConfig;
  occupiedSlots: OccupiedSlotsMap;
  selfId: string | null;
  selfLevel?: number;
  isOwnerAdmin?: boolean;
  slotError?: string | null;
  onChange: (next: AvatarConfig) => void;
  onOpenLevelRewards?: () => void;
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
  selfLevel,
  isOwnerAdmin = false,
  slotError,
  onChange,
  onOpenLevelRewards,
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
    const canReclaim = isOwnerAdmin && slotId === 'ilkom_1';
    if (owner && owner.playerId !== selfId && !canReclaim) return;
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
    <ModalShell
      title="👤 Avatar & Slot Kamar"
      subtitle={`${currentSlot.roomName} • ${currentSlot.themeDesc}`}
      ariaLabel="Kustomisasi Avatar & Slot Kamar"
      maxWidth={680}
      onClose={onClose}
      footer={
        <>
          {onOpenLevelRewards && (
            <button
              type="button"
              className="ui-btn ui-btn-secondary compact"
              onClick={onOpenLevelRewards}
            >
              🏆 Reward Level{typeof selfLevel === 'number' ? ` (Lv.${selfLevel})` : ''}
            </button>
          )}
          <button type="button" className="ui-btn ui-btn-primary" onClick={onClose}>
            ✓ Selesai &amp; Simpan
          </button>
        </>
      }
    >
      <div className="split-two-col">
        <div className="split-col-left">
          {slotError && <div className="login-warning">{slotError}</div>}

          <div className="customizer-preview-bar">
            <div className="chibi-preview-box">
              <canvas
                ref={previewCanvasRef}
                width={96}
                height={108}
                className="pixel-canvas"
                aria-label="Preview karakter chibi"
              />
            </div>
            <div className="customizer-preview-actions">
              <div className="preview-major-line">
                <span
                  className="hud-major-badge"
                  style={{
                    color: currentSlot.color,
                    backgroundColor: currentSlot.bg,
                    borderColor: currentSlot.color,
                  }}
                >
                  {currentSlot.id === 'ilkom_1' ? '👑 ' : ''}
                  {currentSlot.badge}
                </span>
                <strong className="ellipsis-text">{currentSlot.roomName}</strong>
              </div>
              <p className="meta-hint">
                Ganti slot kamar langsung memindahkan kamu ke kamar baru!
              </p>
              <button type="button" className="ui-btn ui-btn-secondary compact" onClick={cycleDir}>
                ↻ Putar ({DIR_LABELS[previewDir]})
              </button>
            </div>
          </div>
        </div>

        <div className="split-col-right">
          {/* Pilihan 8 Slot Eksklusif */}
          <div className="customizer-group">
            <div className="customizer-label-row">
              <span>Pilih Role &amp; Kamar Pribadi (1 Pemain / Slot)</span>
            </div>
            <div className="major-grid">
              {SLOT_LIST.map((s) => {
                const owner = occupiedSlots[s.id];
                const isTakenByOther = Boolean(owner && owner.playerId !== selfId);
                const canReclaim = Boolean(isTakenByOther && isOwnerAdmin && s.id === 'ilkom_1');
                const isLocked = isTakenByOther && !canReclaim;
                const isSelected = avatar.slot === s.id;

                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={isLocked}
                    className={`ui-btn major-option-btn ${isSelected ? 'active' : ''} ${isLocked ? 'locked-slot' : ''}`}
                    style={isSelected ? { borderColor: s.color } : undefined}
                    onClick={() => handleSelectSlot(s.id)}
                  >
                    <span className="major-opt-icon">{isLocked ? '🔒' : s.icon}</span>
                    <span className="major-opt-text">
                      <span className="major-opt-name">
                        {s.id === 'ilkom_1' ? '👑 ' : ''}
                        {s.name} <small className="gender-pill">{s.genderHint}</small>
                      </span>
                      {canReclaim ? (
                        <span className="slot-taken-tag" style={{ color: '#fde047' }}>
                          👑 Ambil Alih (Dipakai {owner?.nickname})
                        </span>
                      ) : isLocked ? (
                        <span className="slot-taken-tag">Dipakai {owner?.nickname}</span>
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

          {/* 8 Gaya Rambut / Hijab */}
          <div className="customizer-group">
            <div className="customizer-label-row">
              <span>Gaya Rambut / Hijab</span>
            </div>
            <div className="style-chip-grid">
              {HAIR_STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ui-btn compact style-chip-btn ${avatar.hairStyle === opt.id ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                  onClick={() => update({ hairStyle: opt.id })}
                >
                  {opt.label}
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
                  className={`ui-btn compact accessory-btn ${avatar.outfitStyle === opt.id ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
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

          {/* Warna Kulit */}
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

          {/* Aksesoris Kepala */}
          <div className="customizer-group">
            <div className="customizer-label-row">
              <span>Aksesoris Kepala</span>
            </div>
            <div className="accessory-grid">
              {ACCESSORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ui-btn compact accessory-btn ${avatar.accessory === opt.id ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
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
    </ModalShell>
  );
}
