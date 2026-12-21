import { useState, type FormEvent } from 'react';
import { QUICK_EMOTES } from '../config/roomLayout';
import type { CharacterState, QuickMode } from '../types';

interface QuickModeBarProps {
  currentState: CharacterState;
  onSelectMode: (mode: QuickMode) => void;
  onSendEmote: (emote: string) => void;
  onSendChat: (message: string) => void;
}

// Mode AFK dihapus -> diganti interaksi Tidur di Kasur ([E] Tidur) pada 8 kamar
const MODE_BUTTONS: { mode: QuickMode; label: string; icon: string; zoneHint: string }[] = [
  { mode: 'mode_chat', label: 'Ngobrol', icon: '🛋️', zoneHint: 'Sofa L Ruang Tengah / Api Unggun' },
  { mode: 'mode_phone', label: 'Main HP', icon: '📱', zoneHint: 'Beanbag / Kursi Santai' },
];

export function QuickModeBar({
  currentState,
  onSelectMode,
  onSendEmote,
  onSendChat,
}: QuickModeBarProps) {
  const [chatText, setChatText] = useState('');

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatText('');
  };

  return (
    <footer className="bottom-hud">
      <div className="hud-section mode-buttons" role="group" aria-label="Quick Mode">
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
