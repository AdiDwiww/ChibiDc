import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MAX_INVENTORY_SLOTS, QUICK_EMOTES } from '../config/roomLayout';
import type { CharacterState, QuickMode } from '../types';

interface QuickModeBarProps {
  currentState: CharacterState;
  touchMode: boolean;
  inventoryCount: number;
  onOpenBag: () => void;
  onSelectMode: (mode: QuickMode) => void;
  onSendEmote: (emote: string) => void;
  onSendChat: (message: string) => void;
  onOpenCustomizer: () => void;
  onOpenSettings: () => void;
}

// Mode AFK dihapus -> diganti interaksi Tidur di Kasur ([E] Tidur) pada 8 kamar
const MODE_BUTTONS: { mode: QuickMode; label: string; icon: string; zoneHint: string }[] = [
  { mode: 'mode_chat', label: 'Ngobrol', icon: '🛋️', zoneHint: 'Sofa L Ruang Tengah / Api Unggun' },
  { mode: 'mode_phone', label: 'Main HP', icon: '📱', zoneHint: 'Beanbag / Kursi Santai' },
];

export function QuickModeBar({
  currentState,
  touchMode,
  inventoryCount,
  onOpenBag,
  onSelectMode,
  onSendEmote,
  onSendChat,
  onOpenCustomizer,
  onOpenSettings,
}: QuickModeBarProps) {
  const [chatText, setChatText] = useState('');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobileEmotesOpen, setMobileEmotesOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!touchMode) {
      setMobileChatOpen(false);
      setMobileEmotesOpen(false);
    }
  }, [touchMode]);

  useEffect(() => {
    if (mobileChatOpen) {
      window.setTimeout(() => mobileInputRef.current?.focus(), 40);
    }
  }, [mobileChatOpen]);

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatText('');
    if (touchMode) {
      mobileInputRef.current?.blur();
      setMobileChatOpen(false);
    }
  };

  if (touchMode) {
    return (
      <>
        {/* Input Mini Chat Mobile muncul di ATAS layar agar tidak tertutup keyboard virtual HP */}
        {mobileChatOpen && (
          <div
            className="mobile-top-chat-backdrop"
            onClick={() => {
              mobileInputRef.current?.blur();
              setMobileChatOpen(false);
            }}
          >
            <form
              className="mobile-top-chat-bar pixel-card"
              onSubmit={handleChatSubmit}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                ref={mobileInputRef}
                type="text"
                className="pixel-input mobile-chat-input"
                value={chatText}
                maxLength={90}
                enterKeyHint="send"
                autoComplete="off"
                onChange={(e) => setChatText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    mobileInputRef.current?.blur();
                    setMobileChatOpen(false);
                  }
                }}
                placeholder="Ketik pesan singkat..."
                aria-label="Kirim pesan balon chat"
              />
              <button type="submit" className="pixel-btn primary compact">
                Kirim
              </button>
              <button
                type="button"
                className="pixel-btn ghost compact"
                onClick={() => {
                  mobileInputRef.current?.blur();
                  setMobileChatOpen(false);
                }}
                aria-label="Tutup chat"
              >
                ✕
              </button>
            </form>
          </div>
        )}

        {/* Dock Bawah Tengah Ringkas — Aman di antara Analog Kiri & Tombol Aksi Kanan */}
        <footer
          className="bottom-hud mobile-dock"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {mobileEmotesOpen && (
            <div className="mobile-dock-emote-popup pixel-card" role="group" aria-label="Quick Emote">
              {QUICK_EMOTES.map((emote) => (
                <button
                  key={emote}
                  type="button"
                  className="pixel-btn emote-btn"
                  onClick={() => {
                    onSendEmote(emote);
                    setMobileEmotesOpen(false);
                  }}
                >
                  {emote}
                </button>
              ))}
            </div>
          )}

          <div className="mobile-dock-bar">
            <button
              type="button"
              className="pixel-btn mobile-dock-btn bag-dock-btn"
              onClick={() => {
                setMobileEmotesOpen(false);
                onOpenBag();
              }}
              title={`Tas Pribadi (${inventoryCount}/${MAX_INVENTORY_SLOTS})`}
              aria-label="Tas Pribadi"
            >
              <span className="dock-icon">🎒</span>
              <span className="dock-label">Tas</span>
              {inventoryCount > 0 && <span className="bag-count-pill">{inventoryCount}</span>}
            </button>

            {MODE_BUTTONS.map((btn) => {
              const active = currentState === btn.mode;
              return (
                <button
                  key={btn.mode}
                  type="button"
                  className={`pixel-btn mobile-dock-btn ${active ? 'active' : ''}`}
                  onClick={() => {
                    setMobileEmotesOpen(false);
                    onSelectMode(btn.mode);
                  }}
                  title={btn.label}
                  aria-label={btn.label}
                >
                  <span className="dock-icon">{btn.icon}</span>
                  <span className="dock-label">{btn.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              className={`pixel-btn mobile-dock-btn ${mobileEmotesOpen ? 'active' : ''}`}
              onClick={() => setMobileEmotesOpen((prev) => !prev)}
              title="Quick Emote"
              aria-label="Quick Emote"
            >
              <span className="dock-icon">😊</span>
              <span className="dock-label">Emote</span>
            </button>

            <button
              type="button"
              className={`pixel-btn mobile-dock-btn ${mobileChatOpen ? 'active' : ''}`}
              onClick={() => {
                setMobileEmotesOpen(false);
                setMobileChatOpen(true);
              }}
              title="Chat Singkat"
              aria-label="Chat Singkat"
            >
              <span className="dock-icon">💬</span>
              <span className="dock-label">Chat</span>
            </button>

            <button
              type="button"
              className="pixel-btn mobile-dock-btn"
              onClick={() => {
                setMobileEmotesOpen(false);
                onOpenCustomizer();
              }}
              title="Avatar & Slot"
              aria-label="Avatar & Slot"
            >
              <span className="dock-icon">🎓</span>
              <span className="dock-label">Avatar</span>
            </button>

            <button
              type="button"
              className="pixel-btn mobile-dock-btn"
              onClick={() => {
                setMobileEmotesOpen(false);
                onOpenSettings();
              }}
              title="Pengaturan"
              aria-label="Pengaturan"
            >
              <span className="dock-icon">⚙️</span>
              <span className="dock-label">Atur</span>
            </button>
          </div>
        </footer>
      </>
    );
  }

  return (
    <footer className="bottom-hud">
      <div className="hud-section mode-buttons" role="group" aria-label="Tas & Quick Mode">
        <button
          type="button"
          className="pixel-btn mode-btn bag-hud-btn"
          onClick={onOpenBag}
          title={`Buka Tas Pribadi (${inventoryCount}/${MAX_INVENTORY_SLOTS}) [Shortcut: I atau B]`}
        >
          <span className="mode-icon">🎒</span>
          <span>Tas</span>
          <span className="bag-slot-badge">
            {inventoryCount}/{MAX_INVENTORY_SLOTS}
          </span>
        </button>

        {MODE_BUTTONS.map((btn) => {
          const active = currentState === btn.mode;
          return (
            <button
              key={btn.mode}
              type="button"
              className={`pixel-btn mode-btn ${active ? 'active' : ''}`}
              onClick={() => onSelectMode(btn.mode)}
              title={`Pindah ke ${btn.zoneHint}`}
            >
              <span className="mode-icon">{btn.icon}</span>
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      <div className="hud-section emote-buttons" role="group" aria-label="Quick Emote">
        {QUICK_EMOTES.map((emote) => (
          <button
            key={emote}
            type="button"
            className="pixel-btn emote-btn"
            onClick={() => onSendEmote(emote)}
            title={`Kirim emote ${emote}`}
          >
            {emote}
          </button>
        ))}
      </div>

      <form className="hud-section mini-chat-form" onSubmit={handleChatSubmit}>
        <input
          type="text"
          className="pixel-input mini-chat-input"
          value={chatText}
          maxLength={90}
          enterKeyHint="send"
          onChange={(e) => setChatText(e.target.value)}
          placeholder="Ketik chat singkat... (Enter)"
          aria-label="Kirim pesan balon chat"
        />
        <button type="submit" className="pixel-btn primary compact">
          Kirim
        </button>
      </form>
    </footer>
  );
}
