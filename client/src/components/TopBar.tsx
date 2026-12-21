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
  selfLevel: number;
  selfExp: number;
  isAdmin: boolean;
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
  onAdminKick: (targetPlayerId: string) => void;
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
  mode_chat: 'Duduk',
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
  { id: 'auto', label: 'Auto (Jam Server)', icon: '🕒' },
  { id: 'pagi', label: 'Preview Pagi (08:00)', icon: '🌤️' },
  { id: 'siang', label: 'Preview Siang (13:00)', icon: '☀️' },
  { id: 'sore', label: 'Preview Sore (17:15)', icon: '🌅' },
  { id: 'malam', label: 'Preview Malam (21:00)', icon: '🌙' },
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
  selfLevel,
  selfExp,
  isAdmin,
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
  onAdminKick,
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
  const [showAdminMenu, setShowAdminMenu] = useState(false);

  const expNeeded = Math.max(100, selfLevel * 100);
  const expPct = Math.max(0, Math.min(100, Math.round((selfExp / expNeeded) * 100)));
  const canOverrideTime = isAdmin || runMode === 'local';
  const kickablePlayers = players.filter((p) => p.id !== selfId);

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
              setShowAdminMenu(false);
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
                  const pIsAdmin = p.avatar.slot === 'ilkom_1';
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
                        {pIsAdmin ? '👑 ' : ''}
                        {slotMeta.badge}
                      </span>
                      <span className="roster-name">
                        {p.nickname}
                        {p.id === selfId ? ' (Kamu)' : ''}
                      </span>
                      <span className="roster-lv">Lv.{p.level ?? 1}</span>
                      {p.isSpeaking && <span className="roster-mic">🎙️</span>}
                      <span className="roster-state">{STATE_LABEL[p.state]}</span>
                      {isAdmin && p.id !== selfId && (
                        <button
                          type="button"
                          className="pixel-btn danger compact tiny-btn"
                          onClick={() => onAdminKick(p.id)}
                          title={`Keluarkan ${p.nickname} dari ruangan`}
                        >
                          🚪
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Jam Dunia Game Server (1 Menit Nyata = 1 Jam Game) */}
        <div className="roster-anchor">
          <button
            type="button"
            className={`pixel-btn compact clock-pill ${timeOverride !== 'auto' ? 'override-active' : 'ghost'}`}
            onClick={() => {
              if (!canOverrideTime) return;
              setShowTimeMenu((prev) => !prev);
              setShowRoster(false);
              setShowAdminMenu(false);
              onCloseSettings();
            }}
            title={
              canOverrideTime
                ? 'Jam Dunia Game (1 mnt nyata = 1 jam game) • Klik untuk preview fase'
                : 'Jam Dunia Game tersinkronisasi server (1 mnt nyata = 1 jam game)'
            }
          >
            <span className="clock-day-tag">Hari {atmosphere.gameDay}</span>
            <span>•</span>
            <span>{weather === 'rain' ? '🌧️' : atmosphere.icon}</span>
            <strong>{atmosphere.timeText}</strong>
            {!touchMode && (
              <span className="clock-phase-tag">
                {weather === 'rain' ? `${atmosphere.label} • Hujan` : atmosphere.label}
              </span>
            )}
          </button>

          {showTimeMenu && canOverrideTime && (
            <div className="time-popover pixel-card">
              <div className="roster-header">PREVIEW WAKTU ({isAdmin ? '👑 ADMIN' : 'LOCAL DEV'})</div>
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

        {/* Bar Status Kompak: Level/EXP + Lapar + Bersih */}
        <div className="vital-bars-group" aria-label="Level, EXP, Lapar, dan Bersih">
          <div
            className="vital-pill level-pill"
            title={`Level ${selfLevel} • EXP ${selfExp}/${expNeeded} (Naik level dengan berkebun, mancing, masak, & aktivitas bareng!)`}
          >
            <span className="level-badge-text">Lv.{selfLevel}</span>
            <span className="vital-track exp-track">
              <span className="vital-fill exp" style={{ width: `${expPct}%` }} />
            </span>
          </div>

          <div
            className={`vital-pill ${selfHunger < 25 ? 'low' : ''}`}
            title={`Lapar: ${selfHunger}% — Masak di Kompor, makan dari Meja Makan, atau ambil di Kulkas`}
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
            title={`Bersih: ${selfHygiene}% — Mandi di Shower Kamar Mandi atau cuci tangan di Wastafel Dapur`}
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
        {/* Panel Admin Eksklusif [ILKOM 1] */}
        {isAdmin && (
          <div className="roster-anchor">
            <button
              type="button"
              className={`pixel-btn compact admin-crown-btn ${showAdminMenu ? 'zoom-active' : 'secondary'}`}
              onClick={() => {
                setShowAdminMenu((prev) => !prev);
                setShowRoster(false);
                setShowTimeMenu(false);
                onCloseSettings();
              }}
              title="Panel Admin [ILKOM 1] — Kelola Penghuni Ruangan"
            >
              👑{!touchMode && ' Admin'}
            </button>

            {showAdminMenu && (
              <div className="roster-popover admin-popover pixel-card">
                <div className="roster-header">👑 ADMIN RUANGAN [ILKOM 1]</div>
                {kickablePlayers.length === 0 ? (
                  <div className="admin-empty-note">Belum ada penghuni lain di ruangan ini.</div>
                ) : (
                  <ul className="roster-list">
                    {kickablePlayers.map((p) => {
                      const slotMeta = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_2;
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
                          <span className="roster-name">{p.nickname}</span>
                          <button
                            type="button"
                            className="pixel-btn danger compact tiny-btn"
                            onClick={() => onAdminKick(p.id)}
                          >
                            🚪 Kick
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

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

        {/* Tombol Pengaturan */}
        <div className="roster-anchor">
          <button
            type="button"
            className={`pixel-btn compact ${showSettings ? 'zoom-active' : 'secondary'}`}
            onClick={() => {
              setShowRoster(false);
              setShowTimeMenu(false);
              setShowAdminMenu(false);
              onToggleSettings();
            }}
            title="Pengaturan (Kontrol Sentuh, Audio, Kamera, Waktu)"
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

              {canOverrideTime && (
                <div className="settings-section">
                  <div className="settings-label">
                    <span>🕒 Preview Waktu ({isAdmin ? 'Admin' : 'Dev'})</span>
                  </div>
                  <div className="settings-segment">
                    {(['auto', 'pagi', 'siang', 'sore', 'malam'] as TimeOverrideMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`pixel-btn compact settings-seg-btn ${timeOverride === m ? 'active' : 'ghost'}`}
                        onClick={() => onChangeTimeOverride(m)}
                      >
                        {m === 'auto' ? 'Auto' : m[0].toUpperCase() + m.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
