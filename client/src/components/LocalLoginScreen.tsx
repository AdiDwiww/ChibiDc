import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SLOT_LIST, SLOTS, SPRITE_HEIGHT, SPRITE_WIDTH } from '../config/roomLayout';
import { getChibiSpriteProvider } from '../engine/chibiSprite';
import { fetchRoomSlots } from '../services/socket';
import type { AvatarConfig, OccupiedSlotsMap, SlotId } from '../types';

interface LocalLoginScreenProps {
  initialNickname: string;
  initialRoomId: string;
  avatar: AvatarConfig;
  discordError?: string | null;
  joinError?: string | null;
  onChangeAvatar: (next: AvatarConfig) => void;
  onJoin: (nickname: string, roomId: string) => void;
  onOpenCustomizer: (occupiedSlots: OccupiedSlotsMap) => void;
}

export function LocalLoginScreen({
  initialNickname,
  initialRoomId,
  avatar,
  discordError,
  joinError,
  onChangeAvatar,
  onJoin,
  onOpenCustomizer,
}: LocalLoginScreenProps) {
  const [nickname, setNickname] = useState(
    initialNickname || `Penghuni${Math.floor(10 + Math.random() * 89)}`
  );
  const [roomId, setRoomId] = useState(initialRoomId || 'room-1');
  const [occupiedSlots, setOccupiedSlots] = useState<OccupiedSlotsMap>({});
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const currentSlot = SLOTS[avatar.slot] ?? SLOTS.ilkom_1;

  // Cek real-time daftar slot yang sudah diambil pada Room ID yang diketik
  useEffect(() => {
    let active = true;
    const load = () => {
      void fetchRoomSlots(roomId, 'local').then((slots) => {
        if (!active) return;
        setOccupiedSlots(slots);
      });
    };
    load();
    const timer = window.setInterval(load, 2500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [roomId]);

  // Jika slot tersimpan sedang dipakai orang lain di Room ID ini, otomatis arahkan ke slot kosong pertama
  useEffect(() => {
    if (occupiedSlots[avatar.slot]) {
      const firstFree = SLOT_LIST.find((s) => !occupiedSlots[s.id]);
      if (firstFree) {
        onChangeAvatar({
          ...avatar,
          slot: firstFree.id,
          hairStyle: firstFree.defaultHairStyle,
          outfitStyle: firstFree.defaultOutfitStyle,
          accessory: firstFree.defaultAccessory,
          shirtColor: firstFree.defaultShirtColor,
        });
      }
    }
  }, [occupiedSlots, avatar, onChangeAvatar]);

  useEffect(() => {
    let rafId = 0;
    const provider = getChibiSpriteProvider();

    const draw = (now: number) => {
      const canvas = previewRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const frame = Math.floor((now / 1000) * 2.5);
          const sprite = provider.getFrame(avatar, 'idle', 'down_right', frame);
          ctx.drawImage(sprite, 0, 0, SPRITE_WIDTH, SPRITE_HEIGHT, 0, 0, canvas.width, canvas.height);
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [avatar]);

  const handlePickSlot = (slotId: SlotId) => {
    if (occupiedSlots[slotId]) return;
    const meta = SLOTS[slotId];
    onChangeAvatar({
      ...avatar,
      slot: slotId,
      hairStyle: meta.defaultHairStyle,
      outfitStyle: meta.defaultOutfitStyle,
      accessory: meta.defaultAccessory,
      shirtColor: meta.defaultShirtColor,
    });
  };

  const selectedSlotTaken = Boolean(occupiedSlots[avatar.slot]);
  const allFull = SLOT_LIST.every((s) => Boolean(occupiedSlots[s.id]));
  const availableCount = SLOT_LIST.filter((s) => !occupiedSlots[s.id]).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedSlotTaken || allFull) return;
    const cleanName = nickname.trim() || 'Penghuni';
    const cleanRoom = roomId.trim() || 'room-1';
    onJoin(cleanName, cleanRoom);
  };

  return (
    <div className="login-backdrop">
      <form
        onSubmit={handleSubmit}
        className="modal-shell login-modal-shell"
        style={{ ['--modal-max-w' as string]: '680px' }}
        aria-label="Masuk Apartemen 8 Penghuni"
      >
        <header className="modal-shell-header">
          <div className="modal-shell-heading">
            <div className="login-badge">CO-LIVING 8 KAMAR • LOCAL DEV</div>
            <h1 className="pixel-title">APARTEMEN 8 PENGHUNI</h1>
          </div>
        </header>

        <div className="modal-shell-body">
          <div className="split-two-col">
            <div className="split-col-left">
              {discordError && (
                <div className="login-warning">
                  <strong>Info Discord SDK:</strong> {discordError} — dialihkan ke Local Dev Mode.
                </div>
              )}

              {joinError && <div className="login-warning">{joinError}</div>}

              <div className="login-preview-row">
                <div className="chibi-preview-box">
                  <canvas
                    ref={previewRef}
                    width={96}
                    height={108}
                    className="pixel-canvas"
                    aria-label="Preview karakter chibi"
                  />
                </div>
                <div className="login-preview-meta">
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
                    <span className="meta-label ellipsis-text">{currentSlot.roomName}</span>
                  </div>
                  <p className="meta-hint">{currentSlot.themeDesc}</p>
                  <button
                    type="button"
                    className="ui-btn ui-btn-secondary compact"
                    onClick={() => onOpenCustomizer(occupiedSlots)}
                  >
                    🎨 Atur Avatar
                  </button>
                </div>
              </div>

              <div className="login-two-col">
                <label className="field-group">
                  <span className="field-label">Nickname</span>
                  <input
                    type="text"
                    className="ui-input"
                    value={nickname}
                    maxLength={20}
                    autoCapitalize="none"
                    autoCorrect="off"
                    enterKeyHint="done"
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Contoh: Adi"
                    required
                  />
                </label>

                <label className="field-group">
                  <span className="field-label">Room ID</span>
                  <input
                    type="text"
                    className="ui-input"
                    value={roomId}
                    maxLength={40}
                    autoCapitalize="none"
                    autoCorrect="off"
                    enterKeyHint="go"
                    onChange={(e) => setRoomId(e.target.value)}
                    placeholder="room-1"
                    required
                  />
                </label>
              </div>
            </div>

            <div className="split-col-right">
              <div className="field-group">
                <span className="field-label">
                  Pilih Slot Kamar Eksklusif ({availableCount}/8 Tersedia)
                </span>
                <div className="major-grid">
                  {SLOT_LIST.map((s) => {
                    const owner = occupiedSlots[s.id];
                    const taken = Boolean(owner);
                    const selected = avatar.slot === s.id && !taken;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={taken}
                        className={`ui-btn major-option-btn ${selected ? 'active' : ''} ${taken ? 'locked-slot' : ''}`}
                        style={selected ? { borderColor: s.color } : undefined}
                        onClick={() => handlePickSlot(s.id)}
                      >
                        <span className="major-opt-icon">{taken ? '🔒' : s.icon}</span>
                        <span className="major-opt-text">
                          <span className="major-opt-name">
                            {s.id === 'ilkom_1' ? '👑 ' : ''}
                            {s.name} <small className="gender-pill">{s.genderHint}</small>
                          </span>
                          {taken ? (
                            <span className="slot-taken-tag">Dipakai {owner?.nickname}</span>
                          ) : (
                            <span className="major-opt-tag" style={{ color: s.color }}>
                              [{s.badge}] • Kosong
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="modal-shell-footer">
          <button
            type="submit"
            disabled={selectedSlotTaken || allFull}
            className="ui-btn ui-btn-primary full-width"
          >
            {allFull ? '🔒 RUANGAN PENUH (8/8)' : `▶ MASUK ${currentSlot.roomName.toUpperCase()}`}
          </button>
        </footer>
      </form>
    </div>
  );
}
