import { useState } from 'react';
import { SLOTS } from '../config/roomLayout';
import type { DayNightAtmosphere } from '../engine/dayNight';
import type {
  AppRunMode,
  AudioSettings,
  CameraZoomMode,
  PlayerState,
  TimeOverrideMode,
  TouchControlsMode,
  WeatherMode,
} from '../types';

interface TopBarProps {
  runMode: AppRunMode;
  roomId: string;
  connected: boolean;
  players: PlayerState[];
  selfId: string | null;
  selfHunger: number;
  selfHygiene: number;
  zoomMode: CameraZoomMode;
  touchMode: boolean;
  touchControlsMode: TouchControlsMode;
  showSettings: boolean;
  atmosphere: DayNightAtmosphere;
  timeOverride: TimeOverrideMode;
  weather: WeatherMode;
  audioSettings: AudioSettings;
  isMicSimulated: boolean;
  selfSpeaking: boolean;
  onChangeTimeOverride: (mode: TimeOverrideMode) => void;
  onChangeTouchControlsMode: (mode: TouchControlsMode) => void;
  onChangeAudioSettings: (patch: Partial<AudioSettings>) => void;
  onToggleWeather: () => void;
  onToggleSettings: () => void;
  onCloseSettings: () => void;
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
  cooking: 'Masak 🍳',
  fishing: 'Mancing 🎣',
  shower: 'Mandi 🚿',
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

const TOUCH_OPTIONS: { id: TouchControlsMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'on', label: 'ON' },
  { id: 'off', label: 'OFF' },
];

export function TopBar({
  runMode,
  roomId,
  connected,
  players,
  selfId,
  selfHunger,
  selfHygiene,
  zoomMode,
  touchMode,
  touchControlsMode,
  showSettings,
  atmosphere,
  timeOverride,
  weather,
  audioSettings,
  isMicSimulated,
  selfSpeaking,
  onChangeTimeOverride,
  onChangeTouchControlsMode,
  onChangeAudioSettings,
  onToggleWeather,
  onToggleSettings,
  onCloseSettings,
  onToggleZoom,
  onToggleSimMic,
  onToggleCustomizer,
  onLeaveRoom,
}: TopBarProps) {
  const [showRoster, setShowRoster] = useState(false);
  const [showTimeMenu, setShowTimeMenu] = useState(false);

  return (
    <header className={`top-bar ${touchMode ? 'mobile-compact' : ''}`}>
      <div className="top-bar-left">
        {!touchMode && (
          <div className={`mode-pill ${runMode === 'discord' ? 'discord' : 'local'}`}>
            {runMode === 'discord' ? 'DISCORD ACTIVITY' : 'LOCAL DEV'}
          </div>
        )}
        <div className="room-pill" title={`Room ID: ${roomId}`}>
          <span className={`status-dot ${connected ? 'online' : 'offline'}`} />
          {!touchMode && <span className="room-label">ROOM:</span>}
          <strong className="room-code">{roomId}</strong>
        </div>

        <div className="roster-anchor">
          <button
            type="button"
            className="pixel-btn ghost compact"
            onClick={() => {
              setShowRoster((prev) => !prev);
              setShowTimeMenu(false);
              onCloseSettings();
            }}
          >
            👥 {players.length}/8{!touchMode && ' Penghuni'}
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
              onCloseSettings();
            }}
            title="Waktu lokal & penguji siklus Siang-Malam"
          >
            <span>{weather === 'rain' ? '🌧️' : atmosphere.icon}</span>
            <strong>{atmosphere.timeText}</strong>
            {!touchMode && (
              <span className="clock-phase-tag">
                {weather === 'rain' ? `${atmosphere.label} • Hujan` : atmosphere.label}
              </span>
            )}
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

        {/* 2 Bar Status Kompak: Lapar & Bersih */}
        <div className="vital-bars-group" aria-label="Status Lapar dan Bersih">
          <div
            className={`vital-pill ${selfHunger < 25 ? 'low' : ''}`}
            title={`Lapar: ${selfHunger}% — Masak atau ambil makanan di Kulkas Dapur Bersama`}
          >
            <span className="vital-icon">🍗</span>
            <span className="vital-track">
              <span
                className="vital-fill hunger"
                style={{ width: `${Math.max(0, Math.min(100, selfHunger))}%` }}
              />
            </span>
            {!touchMode && <span className="vital-val">{selfHunger}</span>}
          </div>
          <div
            className={`vital-pill ${selfHygiene < 25 ? 'low dirty' : ''}`}
            title={`Bersih: ${selfHygiene}% — Mandi di Shower Kamar Mandi Bersama`}
          >
            <span className="vital-icon">🧼</span>
            <span className="vital-track">
              <span
                className="vital-fill hygiene"
                style={{ width: `${Math.max(0, Math.min(100, selfHygiene))}%` }}
              />
            </span>
            {!touchMode && <span className="vital-val">{selfHygiene}</span>}
          </div>
        </div>
      </div>

      <div className="top-bar-right">
        {/* Tombol Cepat Mute / Unmute Audio */}
        <button
          type="button"
          className={`pixel-btn compact ${audioSettings.muted ? 'ghost' : 'secondary'}`}
          onClick={() => onChangeAudioSettings({ muted: !audioSettings.muted })}
          title={audioSettings.muted ? 'Nyalakan Audio (Unmute)' : 'Bisukan Audio (Mute)'}
          aria-label={audioSettings.muted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {audioSettings.muted ? '🔇' : '🔊'}
        </button>

        {!touchMode && (
          <button
            type="button"
            className={`pixel-btn compact ${zoomMode === 'closeup' ? 'zoom-active' : 'secondary'}`}
            onClick={onToggleZoom}
            title="Ganti skala kamera: Normal (480x270) atau Close-Up (288x162) [Shortcut: Z]"
          >
            {zoomMode === 'closeup' ? '🔎 Close-Up' : '🔍 Normal'}
          </button>
        )}

        {runMode === 'local' ? (
          <button
            type="button"
            className={`pixel-btn compact ${isMicSimulated ? 'mic-active' : 'secondary'}`}
            onClick={onToggleSimMic}
            title="Toggle simulasi suara untuk mengetes animasi bicara secara real-time"
          >
            {touchMode
              ? isMicSimulated
                ? '🎙️ ON'
                : '🎤 Mic'
              : isMicSimulated
                ? '🎙️ Mic ON'
                : '🎤 Simulasi Mic'}
          </button>
        ) : (
          <div className={`mic-status-badge ${selfSpeaking ? 'speaking' : ''}`}>
            {touchMode
              ? selfSpeaking
                ? '🎙️'
                : '🎤'
              : selfSpeaking
                ? '🎙️ Bicara'
                : '🎤 Voice Aktif'}
          </div>
        )}

        {!touchMode && (
          <button type="button" className="pixel-btn secondary compact" onClick={onToggleCustomizer}>
            🎓 Avatar &amp; Slot
          </button>
        )}

        {/* Tombol Pengaturan (termasuk toggle manual Kontrol Sentuh ON/OFF untuk tes di PC/HP) */}
        <div className="roster-anchor">
          <button
            type="button"
            className={`pixel-btn compact ${showSettings ? 'zoom-active' : 'secondary'}`}
            onClick={() => {
              setShowRoster(false);
              setShowTimeMenu(false);
              onToggleSettings();
            }}
            title="Pengaturan (Kontrol Sentuh, Kamera, Waktu)"
            aria-label="Pengaturan"
          >
            ⚙️{!touchMode && ' Atur'}
          </button>

          {showSettings && (
            <div className="settings-popover pixel-card" onClick={(e) => e.stopPropagation()}>
              <div className="roster-header">PENGATURAN</div>

              <div className="settings-section">
                <div className="settings-label">
                  <span>🎮 Kontrol Sentuh</span>
                  <span className={`settings-status-pill ${touchMode ? 'on' : 'off'}`}>
                    {touchMode ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div className="settings-segment" role="group" aria-label="Mode Kontrol Sentuh">
                  {TOUCH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`pixel-btn compact settings-seg-btn ${touchControlsMode === opt.id ? 'active' : 'ghost'}`}
                      onClick={() => onChangeTouchControlsMode(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-label">
                  <span>🔊 Audio &amp; Musik Lo-Fi</span>
                  <button
                    type="button"
                    className={`pixel-btn compact settings-mini-toggle ${audioSettings.bgmEnabled && !audioSettings.muted ? 'active' : 'ghost'}`}
                    onClick={() =>
                      onChangeAudioSettings({
                        bgmEnabled: !audioSettings.bgmEnabled,
                        muted: false,
                      })
                    }
                  >
                    {audioSettings.bgmEnabled ? '🎵 BGM ON' : '🎵 BGM OFF'}
                  </button>
                </div>
                <label className="audio-slider-row">
                  <span>BGM &amp; Ambience</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioSettings.bgmVolume * 100)}
                    onChange={(e) =>
                      onChangeAudioSettings({
                        bgmVolume: Number(e.target.value) / 100,
                        muted: false,
                      })
                    }
                  />
                  <span className="audio-pct">{Math.round(audioSettings.bgmVolume * 100)}%</span>
                </label>
                <label className="audio-slider-row">
                  <span>SFX Efek</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioSettings.sfxVolume * 100)}
                    onChange={(e) =>
                      onChangeAudioSettings({
                        sfxVolume: Number(e.target.value) / 100,
                        muted: false,
                      })
                    }
                  />
                  <span className="audio-pct">{Math.round(audioSettings.sfxVolume * 100)}%</span>
                </label>
              </div>

              <div className="settings-section">
                <div className="settings-label">
                  <span>🌦️ Cuaca Apartemen</span>
                </div>
                <button
                  type="button"
                  className={`pixel-btn compact full-width ${weather === 'rain' ? 'zoom-active' : 'secondary'}`}
                  onClick={onToggleWeather}
                >
                  {weather === 'rain' ? '🌧️ Hujan (Klik → Cerah)' : '☀️ Cerah (Klik → Hujan)'}
                </button>
              </div>

              <div className="settings-section">
                <div className="settings-label">
                  <span>📷 Skala Kamera</span>
                </div>
                <button
                  type="button"
                  className={`pixel-btn compact full-width ${zoomMode === 'closeup' ? 'zoom-active' : 'secondary'}`}
                  onClick={onToggleZoom}
                >
                  {zoomMode === 'closeup' ? '🔎 Mode Close-Up (Aktif)' : '🔍 Mode Normal (Aktif)'}
                </button>
              </div>

              {touchMode && (
                <div className="settings-section">
                  <button
                    type="button"
                    className="pixel-btn secondary compact full-width"
                    onClick={() => {
                      onCloseSettings();
                      onToggleCustomizer();
                    }}
                  >
                    🎓 Avatar &amp; Slot Kamar
                  </button>
                </div>
              )}

              {runMode === 'local' && onLeaveRoom && (
                <div className="settings-section">
                  <button
                    type="button"
                    className="pixel-btn ghost compact full-width"
                    onClick={() => {
                      onCloseSettings();
                      onLeaveRoom();
                    }}
                  >
                    🚪 Keluar Room
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {!touchMode && runMode === 'local' && onLeaveRoom && (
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
