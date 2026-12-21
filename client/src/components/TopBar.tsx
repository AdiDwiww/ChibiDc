import { useState } from 'react';
import { SLOTS } from '../config/roomLayout';
import type { DayNightAtmosphere } from '../engine/dayNight';
import type {
  AppRunMode,
  CameraZoomMode,
  PlayerState,
  TimeOverrideMode,
} from '../types';

interface TopBarProps {
  runMode: AppRunMode;
  roomId: string;
  connected: boolean;
  players: PlayerState[];
  selfId: string | null;
  zoomMode: CameraZoomMode;
  atmosphere: DayNightAtmosphere;
  timeOverride: TimeOverrideMode;
  isMicSimulated: boolean;
  selfSpeaking: boolean;
  onChangeTimeOverride: (mode: TimeOverrideMode) => void;
  onToggleZoom: () => void;
  onToggleSimMic: () => void;
  onToggleCustomizer: () => void;
  onLeaveRoom?: () => void;
}

const STATE_LABEL: Record<PlayerState['state'], string> = {
  idle: 'Santai',
  walk: 'Jalan',
  swim: 'Berenang 🏊',
  sleep: 'Tidur 💤',
  mode_chat: 'Ngobrol',
  mode_phone: 'Main HP',
  mode_relax: 'Santai ☀️',
  interact_ilkom_1: 'Ngoding',
  interact_ilkom_2: 'Ngoding',
  interact_ilkom_3: 'Desain/Kode',
  interact_kedokteran: 'Cek X-Ray',
  interact_biologi: 'Mikroskop',
  interact_farmasi: 'Meracik',
  interact_geografi: 'Putar Globe',
  interact_bahasa_inggris: 'Baca/Podcast',
};

const TIME_OPTIONS: { id: TimeOverrideMode; label: string; icon: string }[] = [
  { id: 'auto', label: 'Auto (Real-Time)', icon: '🕒' },
  { id: 'pagi', label: 'Pagi (06–11)', icon: '🌤️' },
  { id: 'siang', label: 'Siang (11–16)', icon: '☀️' },
  { id: 'sore', label: 'Sore (16–18:30)', icon: '🌅' },
  { id: 'malam', label: 'Malam (18:30–06)', icon: '🌙' },
];

export function TopBar({
  runMode,
  roomId,
  connected,
  players,
  selfId,
  zoomMode,
  atmosphere,
  timeOverride,
  isMicSimulated,
  selfSpeaking,
  onChangeTimeOverride,
  onToggleZoom,
  onToggleSimMic,
  onToggleCustomizer,
  onLeaveRoom,
}: TopBarProps) {
  const [showRoster, setShowRoster] = useState(false);
  const [showTimeMenu, setShowTimeMenu] = useState(false);

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <div className={`mode-pill ${runMode === 'discord' ? 'discord' : 'local'}`}>
          {runMode === 'discord' ? 'DISCORD ACTIVITY' : 'LOCAL DEV'}
        </div>
        <div className="room-pill" title={`Room ID: ${roomId}`}>
          <span className={`status-dot ${connected ? 'online' : 'offline'}`} />
          <span className="room-label">ROOM:</span>
          <strong className="room-code">{roomId}</strong>
        </div>

        <div className="roster-anchor">
          <button
            type="button"
            className="pixel-btn ghost compact"
            onClick={() => {
              setShowRoster((prev) => !prev);
              setShowTimeMenu(false);
            }}
          >
            👥 {players.length}/8 Penghuni
          </button>

          {showRoster && (
            <div className="roster-popover pixel-card">
              <div className="roster-header">Penghuni Apartemen ({players.length}/8)</div>
              <ul className="roster-list">
                {players.map((p) => {
                  const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
                  return (
                    <li key={p.id} className="roster-item">
                      <span
                        className="major-badge tiny"
                        style={{
                          color: slotMeta.color,
                          backgroundColor: slotMeta.bg,
                          borderColor: slotMeta.color,
                        }}
                      >
                        {slotMeta.badge}
                      </span>
                      <span className="roster-name">
                        {p.nickname}
                        {p.id === selfId ? ' (Kamu)' : ''}
                      </span>
                      {p.isSpeaking && <span className="roster-mic">🎙️</span>}
                      <span className="roster-state">{STATE_LABEL[p.state]}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Jam Real-Time & Switcher Preview Siang-Malam */}
        <div className="roster-anchor">
          <button
            type="button"
            className={`pixel-btn compact clock-pill ${timeOverride !== 'auto' ? 'override-active' : 'ghost'}`}
            onClick={() => {
              setShowTimeMenu((prev) => !prev);
              setShowRoster(false);
            }}
            title="Waktu lokal & penguji siklus Siang-Malam"
          >
            <span>{atmosphere.icon}</span>
            <strong>{atmosphere.timeText}</strong>
            <span className="clock-phase-tag">{atmosphere.label}</span>
          </button>

          {showTimeMenu && (
            <div className="time-popover pixel-card">
              <div className="roster-header">SIKLUS SIANG &amp; MALAM</div>
              <div className="time-option-list">
                {TIME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pixel-btn compact time-opt-btn ${timeOverride === opt.id ? 'active' : 'ghost'}`}
                    onClick={() => {
                      onChangeTimeOverride(opt.id);
                      setShowTimeMenu(false);
                    }}
                  >
                    <span>{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="top-bar-right">
        <button
          type="button"
          className={`pixel-btn compact ${zoomMode === 'closeup' ? 'zoom-active' : 'secondary'}`}
          onClick={onToggleZoom}
          title="Ganti skala kamera: Normal (480x270) atau Close-Up (288x162) [Shortcut: Z]"
        >
          {zoomMode === 'closeup' ? '🔎 Close-Up' : '🔍 Normal'}
        </button>

        {runMode === 'local' ? (
          <button
            type="button"
            className={`pixel-btn compact ${isMicSimulated ? 'mic-active' : 'secondary'}`}
            onClick={onToggleSimMic}
            title="Toggle simulasi suara untuk mengetes animasi bicara secara real-time"
          >
            {isMicSimulated ? '🎙️ Mic ON' : '🎤 Simulasi Mic'}
          </button>
        ) : (
          <div className={`mic-status-badge ${selfSpeaking ? 'speaking' : ''}`}>
            {selfSpeaking ? '🎙️ Bicara' : '🎤 Voice Aktif'}
          </div>
        )}

        <button type="button" className="pixel-btn secondary compact" onClick={onToggleCustomizer}>
          🎓 Avatar &amp; Slot
        </button>

        {runMode === 'local' && onLeaveRoom && (
          <button
            type="button"
            className="pixel-btn ghost compact"
            onClick={onLeaveRoom}
            title="Kembali ke layar ganti Nickname / Room ID"
          >
            Keluar
          </button>
        )}
      </div>
    </header>
  );
}
