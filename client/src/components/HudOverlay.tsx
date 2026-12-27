import { useEffect, useRef, useState, type FormEvent, type MutableRefObject } from 'react';
import { formatRaceTime, RACE_TRACKS } from '../config/minigameConfig';
import { MAX_INVENTORY_SLOTS, QUICK_EMOTES, SLOTS } from '../config/roomLayout';
import type { DayNightAtmosphere } from '../engine/dayNight';
import type {
  ActiveOverlay,
  AppRunMode,
  AudioSettings,
  BandInstrumentId,
  CameraZoomMode,
  CharacterState,
  HudToast,
  MapZoneId,
  MinigameWorldState,
  PlayerState,
  QuickMode,
  RaceTrackId,
  RpsChallengeInvite,
  SleepVoteState,
  SlotId,
  SpecialZonesState,
  WeatherMode,
  WorldZoneId,
} from '../types';
import type { ContextActionTarget } from './HangoutCanvas';
import { BandKeyBar } from './MinigameModals';
import { MinimapRadar } from './MinimapRadar';
import {
  TouchActionCluster,
  TouchJoystick,
  type JoystickVector,
} from './MobileTouchControls';

export interface LocalRaceHudState {
  raceId: string;
  trackId: RaceTrackId;
  nextCheckpointIndex: number;
  startedAt: number;
  countdownEndsAt: number;
}

interface HudOverlayProps {
  runMode: AppRunMode;
  connected: boolean;
  players: PlayerState[];
  selfId: string | null;
  selfZoneId: WorldZoneId;
  selfSlot: SlotId;
  selfLevel: number;
  selfExp: number;
  selfCoins: number;
  selfHunger: number;
  selfHygiene: number;
  onScooter: boolean;
  canUseScooter: boolean;
  currentState: CharacterState;
  isSeated: boolean;
  canJump: boolean;
  isAdmin: boolean;
  inventoryCount: number;
  atmosphere: DayNightAtmosphere;
  weather: WeatherMode;
  audioSettings: AudioSettings;
  bgmPlaying: boolean;
  zoomMode: CameraZoomMode;
  touchMode: boolean;
  photoTaking?: boolean;
  isMicSimulated: boolean;
  selfSpeaking: boolean;
  viewportSize: { w: number; h: number };
  activeOverlay: ActiveOverlay;
  desktopMinimapOpen: boolean;
  activePrompt: ContextActionTarget | null;
  currentZoneId: MapZoneId | null;
  special?: SpecialZonesState | null;
  nightMarketOpen?: boolean;
  minigames?: MinigameWorldState | null;
  activeBandInstrument?: BandInstrumentId | null;
  localRaceHud?: LocalRaceHudState | null;
  zoneBanner: { label: string; icon: string; color: string } | null;
  sleepVote: SleepVoteState | null;
  sleepCountdownSecs: number | null;
  rpsInvite: RpsChallengeInvite | null;
  toasts: HudToast[];
  joystickVectorRef: MutableRefObject<JoystickVector>;
  onJoystickStart: () => void;
  onTriggerAction: () => void;
  onJump: () => void;
  onSelectMode: (mode: QuickMode) => void;
  onSendEmote: (emote: string) => void;
  onSendChat: (message: string) => void;
  onToggleOverlay: (overlay: ActiveOverlay) => void;
  onCloseOverlay: () => void;
  onToggleDesktopMinimap: () => void;
  onNavigateZone: (zoneId: MapZoneId) => void;
  onNavigateRooftopSpot: (gx: number, gy: number) => void;
  onNavigateStreetSpot: (gx: number, gy: number) => void;
  onNavigateBeachSpot: (gx: number, gy: number) => void;
  onNavigateForestSpot: (gx: number, gy: number) => void;
  onNavigateNightMarketSpot: (gx: number, gy: number) => void;
  onNavigateCaveSpot: (gx: number, gy: number) => void;
  onTravelZone: (targetZoneId: WorldZoneId) => void;
  onSamperinPlayer: (targetPlayerId: string) => void;
  onRespondRps: (challengeId: string, accept: boolean) => void;
  onTakePhoto: () => void;
  onToggleScooter: () => void;
  onToggleMute: () => void;
  onToggleZoom: () => void;
  onToggleSimMic: () => void;
  onToggleWeather: () => void;
  onToggleBgm: () => void;
  onStopHideSeek?: () => void;
  onCancelRace?: (trackId: RaceTrackId) => void;
  onPlayBandNote?: (instrument: BandInstrumentId, noteIndex: number) => void;
}

export function HudOverlay({
  runMode,
  connected,
  players,
  selfId,
  selfZoneId,
  selfSlot,
  selfLevel,
  selfExp,
  selfCoins,
  selfHunger,
  selfHygiene,
  onScooter,
  canUseScooter,
  currentState,
  isSeated,
  canJump,
  isAdmin,
  inventoryCount,
  atmosphere,
  weather,
  audioSettings,
  bgmPlaying,
  zoomMode,
  touchMode,
  photoTaking = false,
  isMicSimulated,
  selfSpeaking,
  viewportSize,
  activeOverlay,
  desktopMinimapOpen,
  activePrompt,
  currentZoneId,
  special,
  nightMarketOpen,
  minigames,
  activeBandInstrument = null,
  localRaceHud = null,
  zoneBanner,
  sleepVote,
  sleepCountdownSecs,
  rpsInvite,
  toasts,
  joystickVectorRef,
  onJoystickStart,
  onTriggerAction,
  onJump,
  onSelectMode,
  onSendEmote,
  onSendChat,
  onToggleOverlay,
  onCloseOverlay,
  onToggleDesktopMinimap,
  onNavigateZone,
  onNavigateRooftopSpot,
  onNavigateStreetSpot,
  onNavigateBeachSpot,
  onNavigateForestSpot,
  onNavigateNightMarketSpot,
  onNavigateCaveSpot,
  onTravelZone,
  onSamperinPlayer,
  onRespondRps,
  onTakePhoto,
  onToggleScooter,
  onToggleMute,
  onToggleZoom,
  onToggleSimMic,
  onToggleWeather,
  onToggleBgm,
  onStopHideSeek,
  onCancelRace,
  onPlayBandNote,
}: HudOverlayProps) {
  const [chatText, setChatText] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveNow, setLiveNow] = useState(() => Date.now());
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  const hideSeekActive = Boolean(minigames?.hideSeek?.active);
  const wordChainActive = Boolean(minigames?.wordChain?.active);
  const raceActive = Boolean(localRaceHud);

  useEffect(() => {
    if (!hideSeekActive && !raceActive && !wordChainActive) return;
    setLiveNow(Date.now());
    const ms = raceActive ? 100 : 350;
    const id = window.setInterval(() => setLiveNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [hideSeekActive, raceActive, wordChainActive]);

  const isLargeScreen = viewportSize.w >= 1024 && viewportSize.h >= 600;
  const isCompactTop = viewportSize.h <= 480 || viewportSize.w <= 820;
  const isNarrowPortrait = viewportSize.w < 600;
  const isNarrowDesktop = !touchMode && viewportSize.w < 960;

  // Tutup drawer mobile sekunder jika ada overlay lain terbuka
  useEffect(() => {
    if (activeOverlay !== 'none') {
      setMobileMenuOpen(false);
    }
  }, [activeOverlay]);

  // Auto-fokus input chat saat dibuka
  useEffect(() => {
    if (activeOverlay === 'chat') {
      window.setTimeout(() => chatInputRef.current?.focus(), 40);
    }
  }, [activeOverlay]);

  const slotMeta = SLOTS[selfSlot] ?? SLOTS.ilkom_1;
  const expNeeded = Math.max(100, selfLevel * 100);
  const expPct = Math.max(0, Math.min(100, Math.round((selfExp / expNeeded) * 100)));
  const anySpeaking = players.some((p) => p.isSpeaking);

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatText('');
    chatInputRef.current?.blur();
    onCloseOverlay();
  };

  const handleMapButtonClick = () => {
    if (isLargeScreen) {
      onToggleDesktopMinimap();
    } else {
      onToggleOverlay('minimapMobile');
    }
  };

  const minimapActive = isLargeScreen
    ? desktopMinimapOpen
    : activeOverlay === 'minimapMobile';

  const visibleToasts = toasts.slice(-2);

  return (
    <div
      className={`hud-root ${touchMode ? 'is-touch' : 'is-desktop'} ${isCompactTop ? 'is-compact' : ''} ${isNarrowPortrait ? 'is-narrow-portrait' : ''} ${photoTaking ? 'hud-hidden-for-photo' : ''}`}
      data-hud-root="true"
    >
      {/* ===================== BARIS ATAS: 3 ZONA TERSTRUKTUR ===================== */}
      <div className="hud-top-grid">
        {/* ZONA 1 (Kiri Atas): Compact Player Card (1 Kartu Padat: Badge+Lv+EXP & Lapar+Bersih) */}
        <section className="hud-zone hud-zone-tl" data-hud-zone="player-card">
          <button
            type="button"
            className="player-hud-card"
            onClick={() => onToggleOverlay('avatar')}
            onPointerDown={(e) => e.stopPropagation()}
            title={`${slotMeta.roomName} • Level ${selfLevel} (${selfExp}/${expNeeded} EXP) • Klik untuk ganti Avatar/Slot`}
            aria-label="Kartu Status Pemain — Buka Kustomisasi Avatar"
          >
            <div className="player-card-row1">
              <span
                className="status-dot-mini"
                data-online={connected ? '1' : '0'}
                aria-hidden="true"
              />
              <span
                className="hud-major-badge"
                style={{
                  color: slotMeta.color,
                  backgroundColor: slotMeta.bg,
                  borderColor: slotMeta.color,
                }}
              >
                {isAdmin ? '👑 ' : ''}
                {slotMeta.badge}
              </span>
              <span className="hud-level-tag">Lv.{selfLevel}</span>
              <span className="hud-coin-tag" title={`Saldo Koin: ${selfCoins}`}>
                🪙{selfCoins}
              </span>
            </div>

            <div className="hud-exp-track" aria-hidden="true">
              <div className="hud-exp-fill" style={{ width: `${expPct}%` }} />
            </div>

            <div className="player-card-row2">
              <div className={`hud-mini-vital ${selfHunger < 25 ? 'warn' : ''}`}>
                <span className="hud-vital-ico">🍗</span>
                <span className="hud-vital-bar">
                  <span
                    className="hud-vital-fill hunger"
                    style={{ width: `${Math.max(0, Math.min(100, selfHunger))}%` }}
                  />
                </span>
              </div>
              <div className={`hud-mini-vital ${selfHygiene < 25 ? 'warn dirty' : ''}`}>
                <span className="hud-vital-ico">🧼</span>
                <span className="hud-vital-bar">
                  <span
                    className="hud-vital-fill hygiene"
                    style={{ width: `${Math.max(0, Math.min(100, selfHygiene))}%` }}
                  />
                </span>
              </div>
            </div>
          </button>
        </section>

        {/* ZONA 2A (Tengah Atas): Pill Waktu & Cuaca */}
        <section className="hud-zone hud-zone-tc-time" data-hud-zone="time-pill">
          <button
            type="button"
            className="hud-time-pill"
            onClick={() => onToggleOverlay('settings')}
            onPointerDown={(e) => e.stopPropagation()}
            title={`Hari ${atmosphere.gameDay} • ${atmosphere.timeText} (${atmosphere.label}) • Cuaca: ${weather === 'rain' ? 'Hujan' : 'Cerah'}`}
            aria-label={`Hari ${atmosphere.gameDay}, jam ${atmosphere.timeText}`}
          >
            <span className="time-day">
              {selfZoneId === 'rooftop'
                ? '🌃 '
                : selfZoneId === 'street'
                  ? '🛣️ '
                  : selfZoneId === 'beach'
                    ? '🏖️ '
                    : selfZoneId === 'forest'
                      ? '🌲 '
                      : selfZoneId === 'night_market'
                        ? '🏮 '
                        : selfZoneId === 'crystal_cave'
                          ? '💎 '
                          : ''}
              {isNarrowPortrait ? `H${atmosphere.gameDay}` : `Hari ${atmosphere.gameDay}`}
            </span>
            <span className="time-sep">•</span>
            <span>{atmosphere.icon}</span>
            <strong>{atmosphere.timeText}</strong>
            <span className="time-sep">•</span>
            <span>{weather === 'rain' ? '🌧️' : '☀️'}</span>
          </button>
        </section>

        {/* ZONA 3 (Kanan Atas): Utility Bar Seragam + Collapsible Minimap Tepat Di Bawahnya */}
        <section className="hud-zone hud-zone-tr" data-hud-zone="utility-area">
          <div
            className="hud-utility-bar"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={`hud-icon-btn ${audioSettings.muted ? 'muted' : ''}`}
              onClick={onToggleMute}
              title={audioSettings.muted ? 'Nyalakan Audio (Unmute)' : 'Bisukan Audio (Mute)'}
              aria-label={audioSettings.muted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {audioSettings.muted ? '🔇' : '🔊'}
            </button>

            {isAdmin && (
              <button
                type="button"
                className={`hud-icon-btn admin-btn ${activeOverlay === 'admin' ? 'active' : ''}`}
                onClick={() => onToggleOverlay('admin')}
                title="Panel Admin [ILKOM 1] — Kelola Penghuni"
                aria-label="Panel Admin"
              >
                👑
              </button>
            )}

            <button
              type="button"
              className={`hud-icon-btn ${activeOverlay === 'settings' ? 'active' : ''}`}
              onClick={() => onToggleOverlay('settings')}
              title="Pengaturan (Audio, Waktu, Kamera, Kontrol Sentuh)"
              aria-label="Pengaturan"
            >
              ⚙️
            </button>

            <button
              type="button"
              className={`hud-icon-btn map-btn ${minimapActive ? 'active' : ''}`}
              onClick={handleMapButtonClick}
              title={`Toggle Minimap (${players.length}/8 penghuni online)`}
              aria-label={`Minimap (${players.length} online)`}
            >
              <span>🗺️</span>
              <span className={`hud-btn-badge ${anySpeaking ? 'speaking' : ''}`}>
                {players.length}
              </span>
            </button>
          </div>

          {/* Minimap Inline HANYA di layar besar (>= 1024x600) agar tidak menimpa ruang di layar kecil/HP */}
          {isLargeScreen && desktopMinimapOpen && (
            <div className="hud-minimap-slot" data-hud-zone="minimap-inline">
              <MinimapRadar
                players={players}
                selfId={selfId}
                selfZoneId={selfZoneId}
                currentZoneId={currentZoneId}
                special={special}
                nightMarketOpen={nightMarketOpen}
                hideOtherPlayers={hideSeekActive}
                compact
                onNavigateZone={onNavigateZone}
                onNavigateRooftopSpot={onNavigateRooftopSpot}
                onNavigateStreetSpot={onNavigateStreetSpot}
                onNavigateBeachSpot={onNavigateBeachSpot}
                onNavigateForestSpot={onNavigateForestSpot}
                onNavigateNightMarketSpot={onNavigateNightMarketSpot}
                onNavigateCaveSpot={onNavigateCaveSpot}
                onTravelZone={onTravelZone}
                onSamperinPlayer={onSamperinPlayer}
                onClose={onToggleDesktopMinimap}
              />
            </div>
          )}
        </section>

        {/* ZONA 2B (Tengah Atas — Stack Vertikal di bawah Pill Waktu, ZERO Overlap!) */}
        <section className="hud-zone hud-zone-tc-stack" data-hud-zone="notif-stack">
          {/* Input Mini Chat Mobile muncul di ATAS layar agar aman dari keyboard virtual HP */}
          {touchMode && activeOverlay === 'chat' && (
            <form
              className="hud-chat-bar mobile-top-chat"
              onSubmit={handleChatSubmit}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <input
                ref={chatInputRef}
                type="text"
                className="ui-input hud-chat-input"
                value={chatText}
                maxLength={90}
                enterKeyHint="send"
                autoComplete="off"
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Ketik pesan singkat..."
                aria-label="Kirim pesan balon chat"
              />
              <button type="submit" className="ui-btn ui-btn-primary compact">
                Kirim
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-ghost compact"
                onClick={() => {
                  chatInputRef.current?.blur();
                  onCloseOverlay();
                }}
                aria-label="Tutup chat"
              >
                ✕
              </button>
            </form>
          )}

          {/* Banner Petak Umpet (Hide & Seek) */}
          {minigames?.hideSeek?.active && (() => {
            const hs = minigames.hideSeek;
            const remHiders = hs.hiderIds.filter((id) => !hs.foundIds.includes(id)).length;
            const effNow = Math.max(liveNow, hs.startedAt ?? liveNow);
            const secs =
              hs.phase === 'hiding'
                ? Math.max(0, Math.ceil((hs.hideEndsAt - effNow) / 1000))
                : Math.max(0, Math.ceil((hs.endsAt - effNow) / 1000));
            const mmss = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
            const canStop = hs.startedByPlayerId === selfId || isAdmin;
            return (
              <div
                className="hud-banner hideseek-banner"
                role="status"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span>🙈</span>
                <strong>
                  {hs.phase === 'hiding'
                    ? `Sembunyi • ${secs} dtk`
                    : `Petak Umpet • ${mmss} • Tersisa ${remHiders}`}
                </strong>
                <span className="hs-role-chip">
                  {hs.seekerId === selfId ? 'Pencari' : 'Sembunyi'}
                </span>
                {canStop && onStopHideSeek && (
                  <button
                    type="button"
                    className="ui-btn ui-btn-danger compact"
                    onClick={onStopHideSeek}
                    title="Hentikan Petak Umpet"
                  >
                    ⏹️
                  </button>
                )}
              </div>
            );
          })()}

          {/* Banner Sambung Kata Bom Aktif (1 klik buka panel game dari mana pun!) */}
          {minigames?.wordChain?.active && (() => {
            const wc = minigames.wordChain;
            const curP = wc.players[wc.currentTurnIndex];
            const isMine = curP?.playerId === selfId;
            const secs = Math.max(0, Math.ceil((wc.turnEndsAt - liveNow) / 1000));
            return (
              <button
                type="button"
                className={`hud-banner wordchain-banner ${isMine ? 'my-turn' : ''}`}
                role="status"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleOverlay('wordChain');
                }}
                onPointerDown={(e) => e.stopPropagation()}
                title="Klik untuk membuka panel Sambung Kata Bom"
              >
                <span>💣</span>
                <strong>
                  {isMine
                    ? `GILIRANMU! "${wc.currentPrompt.toUpperCase()}" (${secs}d)`
                    : `Sambung Kata • ${curP?.nickname ?? '...'} (${secs}d)`}
                </strong>
                <span className="hs-role-chip">Buka</span>
              </button>
            );
          })()}

          {/* Banner Balap Skuter Aktif */}
          {localRaceHud && (() => {
            const totalCp = RACE_TRACKS[localRaceHud.trackId].checkpoints.length;
            const elapsed = Math.max(0, liveNow - localRaceHud.startedAt);
            const inCd = liveNow < localRaceHud.countdownEndsAt;
            return (
              <div
                className="hud-banner race-banner"
                role="status"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span>🏁</span>
                <strong>
                  {inCd
                    ? 'Siap-siap...'
                    : `CP ${Math.min(totalCp, localRaceHud.nextCheckpointIndex + 1)}/${totalCp} • ${formatRaceTime(elapsed)}`}
                </strong>
                {onCancelRace && (
                  <button
                    type="button"
                    className="ui-btn ui-btn-ghost compact"
                    onClick={() => onCancelRace(localRaceHud.trackId)}
                    title="Batalkan Balap"
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })()}

          {/* Banner Ajakan Suit (Batu-Gunting-Kertas) */}
          {rpsInvite && (
            <div
              className="hud-banner rps-invite-banner"
              role="alert"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <span>
                ✊✌️🖐️ <strong>{rpsInvite.fromNickname}</strong> mengajak Suit!
              </span>
              <div className="rps-invite-actions">
                <button
                  type="button"
                  className="ui-btn ui-btn-primary compact"
                  onClick={() => onRespondRps(rpsInvite.challengeId, true)}
                >
                  Terima
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-ghost compact"
                  onClick={() => onRespondRps(rpsInvite.challengeId, false)}
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Banner Tidur Bersama (ala Minecraft) */}
          {sleepVote && sleepVote.canSleepSkip && sleepVote.sleepingCount > 0 && (
            <div
              className={`hud-banner sleep-banner ${sleepCountdownSecs !== null ? 'countdown' : ''}`}
              role="status"
            >
              {sleepCountdownSecs !== null ? (
                <>
                  <span>🌙</span>
                  <strong>Semua tidur • Pagi dalam {sleepCountdownSecs}...</strong>
                </>
              ) : (
                <>
                  <span>🛏️</span>
                  <strong>
                    {sleepVote.sleepingCount}/{sleepVote.totalOnline} tidur — Tidur semua untuk skip
                    pagi!
                  </strong>
                </>
              )}
            </div>
          )}

          {/* Banner Transisi Nama Zona */}
          {zoneBanner && (
            <div
              className="hud-banner zone-banner"
              style={{ borderColor: zoneBanner.color }}
              role="status"
            >
              <span>📍</span>
              <span>{zoneBanner.icon}</span>
              <strong>{zoneBanner.label}</strong>
            </div>
          )}

          {/* Maksimal 2 Toast Notifikasi berurutan ke bawah (auto-dismiss 3 dtk) */}
          {visibleToasts.map((t) => (
            <div key={t.id} className="hud-banner toast-banner" role="status">
              {t.text}
            </div>
          ))}
        </section>
      </div>

      {/* ===================== BARIS BAWAH: DESKTOP DOCK vs MOBILE CONTROLS ===================== */}
      {!touchMode ? (
        <div className="hud-bottom-desktop" data-hud-zone="desktop-bottom">
          {/* Popover Emote Horizontal tepat di atas dock */}
          {activeOverlay === 'emotes' && (
            <div
              className="hud-above-dock-popover emote-strip"
              role="group"
              aria-label="Quick Emote"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {QUICK_EMOTES.map((em) => (
                <button
                  key={em}
                  type="button"
                  className="ui-btn ui-btn-ghost emote-chip"
                  onClick={() => {
                    onSendEmote(em);
                    onCloseOverlay();
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {/* Input Chat Ramping Desktop tepat di atas dock */}
          {activeOverlay === 'chat' && (
            <form
              className="hud-above-dock-popover hud-chat-bar desktop-chat"
              onSubmit={handleChatSubmit}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <input
                ref={chatInputRef}
                type="text"
                className="ui-input hud-chat-input"
                value={chatText}
                maxLength={90}
                enterKeyHint="send"
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Ketik pesan singkat lalu Enter..."
                aria-label="Kirim pesan balon chat"
              />
              <button type="submit" className="ui-btn ui-btn-primary compact">
                Kirim
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-ghost compact"
                onClick={onCloseOverlay}
                aria-label="Tutup chat"
              >
                ✕
              </button>
            </form>
          )}

          {/* Panel Radio Retro tepat di atas dock */}
          {activeOverlay === 'radio' && (
            <div
              className="hud-above-dock-popover radio-strip"
              role="dialog"
              aria-label="Radio Retro & Cuaca"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <span className="radio-strip-title">📻 Radio</span>
              <button
                type="button"
                className={`ui-btn compact ${weather === 'rain' ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
                onClick={onToggleWeather}
              >
                {weather === 'rain' ? '☀️ Ubah ke Cerah' : '🌧️ Ubah ke Hujan'}
              </button>
              <button
                type="button"
                className={`ui-btn compact ${bgmPlaying ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={onToggleBgm}
              >
                {bgmPlaying ? '🎵 Lo-Fi: ON' : '🔇 Lo-Fi: OFF'}
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-ghost compact"
                onClick={onCloseOverlay}
                aria-label="Tutup panel radio"
              >
                ✕
              </button>
            </div>
          )}

          {/* Bar Tuts Musik Band (Muncul saat duduk di alat musik Panggung Band!) */}
          {activeBandInstrument && activeOverlay === 'none' && onPlayBandNote && (
            <BandKeyBar
              instrument={activeBandInstrument}
              touchMode={false}
              onPlayNote={onPlayBandNote}
              onStandUp={onJump}
            />
          )}

          {/* Prompt Interaksi Kontekstual ([E] ... & [SPACE] Bangun) — selalu di atas dock */}
          {activeOverlay === 'none' && !activeBandInstrument && (activePrompt || isSeated) && (
            <div className="hud-prompt-row" data-hud-zone="action-prompt">
              {activePrompt && (
                <button
                  type="button"
                  className="hud-action-prompt"
                  style={{ ['--prompt-accent' as string]: activePrompt.color }}
                  onClick={onTriggerAction}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="prompt-kbd">E</span>
                  <span>{activePrompt.icon}</span>
                  <span className="prompt-text">{activePrompt.label}</span>
                </button>
              )}
              {isSeated && (
                <button
                  type="button"
                  className="hud-action-prompt stand"
                  onClick={onJump}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="prompt-kbd">SPACE</span>
                  <span>⬆️</span>
                  <span className="prompt-text">Bangun</span>
                </button>
              )}
            </div>
          )}

          {/* 1 Unified Bottom Dock Pill (Anti-wrap di 800x500 & 1280x720!) */}
          <nav
            className={`hud-desktop-dock ${isNarrowDesktop ? 'narrow' : ''}`}
            data-hud-zone="desktop-dock"
            aria-label="Menu Utama"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={`dock-pill-btn ${currentState === 'mode_chat' ? 'active' : ''}`}
              onClick={() => onSelectMode('mode_chat')}
              title="Mode Ngobrol — Jalan ke Sofa / Api Unggun"
            >
              <span className="dock-ico">🛋️</span>
              <span className="dock-txt">Ngobrol</span>
            </button>

            <button
              type="button"
              className={`dock-pill-btn ${currentState === 'mode_phone' ? 'active' : ''}`}
              onClick={() => onSelectMode('mode_phone')}
              title="Mode Main HP — Jalan ke Beanbag / Kursi Santai"
            >
              <span className="dock-ico">📱</span>
              <span className="dock-txt">Main HP</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <button
              type="button"
              className={`dock-pill-btn bag ${activeOverlay === 'inventory' ? 'active' : ''}`}
              onClick={() => onToggleOverlay('inventory')}
              title={`Tas Pribadi (${inventoryCount}/${MAX_INVENTORY_SLOTS}) [I / B]`}
            >
              <span className="dock-ico">🎒</span>
              <span className="dock-txt">Tas</span>
              <span className="dock-count-badge">{inventoryCount}</span>
            </button>

            <button
              type="button"
              className={`dock-pill-btn ${activeOverlay === 'chat' ? 'active' : ''}`}
              onClick={() => onToggleOverlay('chat')}
              title="Chat Balon Singkat"
            >
              <span className="dock-ico">💬</span>
              <span className="dock-txt">Chat</span>
            </button>

            <button
              type="button"
              className={`dock-pill-btn ${activeOverlay === 'emotes' ? 'active' : ''}`}
              onClick={() => onToggleOverlay('emotes')}
              title="Kirim Quick Emote"
            >
              <span className="dock-ico">😄</span>
              <span className="dock-txt">Emote</span>
            </button>

            <button
              type="button"
              className={`dock-pill-btn ${activeOverlay === 'avatar' ? 'active' : ''}`}
              onClick={() => onToggleOverlay('avatar')}
              title="Kustomisasi Avatar & Ganti Slot Kamar"
            >
              <span className="dock-ico">👤</span>
              <span className="dock-txt">Avatar</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <button
              type="button"
              className={`dock-pill-btn icon-priority ${zoomMode === 'closeup' ? 'active-cyan' : ''}`}
              onClick={onToggleZoom}
              title={`Skala Kamera: ${zoomMode === 'closeup' ? 'Close-Up' : 'Normal'} [Z]`}
            >
              <span className="dock-ico">{zoomMode === 'closeup' ? '🔎' : '🔍'}</span>
              {!isNarrowDesktop && (
                <span className="dock-txt">{zoomMode === 'closeup' ? 'Dekat' : 'Normal'}</span>
              )}
            </button>

            {canUseScooter && (
              <button
                type="button"
                className={`dock-pill-btn icon-priority ${onScooter ? 'active-cyan' : ''}`}
                onClick={onToggleScooter}
                title="Skuter Pixel (+45% Kecepatan Outdoor) [V]"
                aria-label="Toggle Skuter Pixel"
              >
                <span className="dock-ico">🛵</span>
                {!isNarrowDesktop && <span className="dock-txt">Skuter</span>}
              </button>
            )}

            <button
              type="button"
              className="dock-pill-btn icon-priority"
              onClick={onTakePhoto}
              title="Mode Foto (📸) — Ambil PNG bersih & pajang di Bingkai Ruang Tengah"
              aria-label="Mode Foto"
            >
              <span className="dock-ico">📸</span>
              {!isNarrowDesktop && <span className="dock-txt">Foto</span>}
            </button>

            {runMode === 'local' ? (
              <button
                type="button"
                className={`dock-pill-btn ${isMicSimulated ? 'active-green' : ''}`}
                onClick={onToggleSimMic}
                title="Simulasi Mic Aktif (Local Dev Mode)"
              >
                <span className="dock-ico">{isMicSimulated ? '🎙️' : '🎤'}</span>
                <span className="dock-txt">{isMicSimulated ? 'ON' : 'Mic'}</span>
              </button>
            ) : (
              <span
                className={`dock-voice-pill ${selfSpeaking ? 'speaking' : ''}`}
                title={selfSpeaking ? 'Suara terdeteksi di Discord Voice' : 'Discord Voice terhubung'}
              >
                {selfSpeaking ? '🎙️' : '🎤'}
              </span>
            )}
          </nav>
        </div>
      ) : (
        /* ===================== MODE MOBILE / TOUCH: 3 ZONA BAWAH STERIL ===================== */
        <div className="hud-bottom-mobile" data-hud-zone="mobile-bottom">
          {/* ZONA 4 (Kiri Bawah): Steril Khusus Virtual Analog Joystick */}
          <div className="hud-mobile-left">
            <TouchJoystick
              joystickVectorRef={joystickVectorRef}
              onJoystickStart={() => {
                setMobileMenuOpen(false);
                onJoystickStart();
              }}
            />
          </div>

          {/* ZONA 5 (Bawah Tengah): Mini Icon Bar / Quick Drawer Anti-Tabrak Analog */}
          <div className="hud-mobile-center" data-hud-zone="mobile-mid-dock">
            {/* Bar Tuts Musik Band Mobile (muncul rapi di atas mini-bar, aman dari analog & tombol aksi) */}
            {activeBandInstrument && activeOverlay === 'none' && onPlayBandNote && (
              <BandKeyBar
                instrument={activeBandInstrument}
                touchMode={true}
                onPlayNote={onPlayBandNote}
                onStandUp={onJump}
              />
            )}

            {/* Popover Emote di atas bar tengah */}
            {activeOverlay === 'emotes' && (
              <div
                className="hud-above-dock-popover emote-strip mobile"
                role="group"
                aria-label="Quick Emote"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {QUICK_EMOTES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className="ui-btn ui-btn-ghost emote-chip"
                    onClick={() => {
                      onSendEmote(em);
                      onCloseOverlay();
                    }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {/* Popover Radio di atas bar tengah */}
            {activeOverlay === 'radio' && (
              <div
                className="hud-above-dock-popover radio-strip mobile"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className={`ui-btn compact ${weather === 'rain' ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
                  onClick={onToggleWeather}
                >
                  {weather === 'rain' ? '☀️ Cerah' : '🌧️ Hujan'}
                </button>
                <button
                  type="button"
                  className={`ui-btn compact ${bgmPlaying ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                  onClick={onToggleBgm}
                >
                  {bgmPlaying ? '🎵 ON' : '🔇 OFF'}
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-ghost compact"
                  onClick={onCloseOverlay}
                >
                  ✕
                </button>
              </div>
            )}

            {/* Quick Menu Drawer khusus layar sempit (< 600px Portrait) */}
            {isNarrowPortrait && mobileMenuOpen && activeOverlay === 'none' && (
              <div
                className="hud-above-dock-popover mobile-quick-drawer"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="mobile-mini-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onToggleOverlay('emotes');
                  }}
                  aria-label="Emote"
                >
                  😄
                </button>
                <button
                  type="button"
                  className="mobile-mini-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onToggleOverlay('avatar');
                  }}
                  aria-label="Avatar"
                >
                  👤
                </button>
                <button
                  type="button"
                  className={`mobile-mini-btn ${currentState === 'mode_chat' ? 'active' : ''}`}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectMode('mode_chat');
                  }}
                  aria-label="Mode Ngobrol"
                >
                  🛋️
                </button>
                <button
                  type="button"
                  className={`mobile-mini-btn ${currentState === 'mode_phone' ? 'active' : ''}`}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectMode('mode_phone');
                  }}
                  aria-label="Mode Main HP"
                >
                  📱
                </button>
                {canUseScooter && (
                  <button
                    type="button"
                    className={`mobile-mini-btn ${onScooter ? 'active' : ''}`}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onToggleScooter();
                    }}
                    aria-label="Toggle Skuter Pixel"
                  >
                    🛵
                  </button>
                )}
                <button
                  type="button"
                  className="mobile-mini-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onTakePhoto();
                  }}
                  aria-label="Mode Foto"
                >
                  📸
                </button>
                {runMode === 'local' && (
                  <button
                    type="button"
                    className={`mobile-mini-btn ${isMicSimulated ? 'active-green' : ''}`}
                    onClick={onToggleSimMic}
                    aria-label="Simulasi Mic"
                  >
                    {isMicSimulated ? '🎙️' : '🎤'}
                  </button>
                )}
              </div>
            )}

            {/* Mini Bar Ikon Bawah Tengah */}
            <nav
              className="mobile-mini-bar"
              aria-label="Menu Cepat Mobile"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className={`mobile-mini-btn bag ${activeOverlay === 'inventory' ? 'active' : ''}`}
                onClick={() => onToggleOverlay('inventory')}
                aria-label="Tas Pribadi"
              >
                <span>🎒</span>
                {inventoryCount > 0 && <span className="hud-btn-badge">{inventoryCount}</span>}
              </button>

              <button
                type="button"
                className={`mobile-mini-btn ${activeOverlay === 'chat' ? 'active' : ''}`}
                onClick={() => onToggleOverlay('chat')}
                aria-label="Chat Singkat"
              >
                💬
              </button>

              {isNarrowPortrait ? (
                <button
                  type="button"
                  className={`mobile-mini-btn ${mobileMenuOpen ? 'active' : ''}`}
                  onClick={() => {
                    if (activeOverlay !== 'none') onCloseOverlay();
                    setMobileMenuOpen((p) => !p);
                  }}
                  aria-label="Menu Lainnya"
                >
                  ☰
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className={`mobile-mini-btn ${activeOverlay === 'emotes' ? 'active' : ''}`}
                    onClick={() => onToggleOverlay('emotes')}
                    aria-label="Emote"
                  >
                    😄
                  </button>
                  <button
                    type="button"
                    className={`mobile-mini-btn ${activeOverlay === 'avatar' ? 'active' : ''}`}
                    onClick={() => onToggleOverlay('avatar')}
                    aria-label="Avatar"
                  >
                    👤
                  </button>
                  <button
                    type="button"
                    className={`mobile-mini-btn ${currentState === 'mode_chat' || currentState === 'mode_phone' ? 'active' : ''}`}
                    onClick={() =>
                      onSelectMode(currentState === 'mode_chat' ? 'mode_phone' : 'mode_chat')
                    }
                    aria-label="Ganti Mode Ngobrol atau Main HP"
                  >
                    {currentState === 'mode_chat' ? '📱' : '🛋️'}
                  </button>
                  {canUseScooter && (
                    <button
                      type="button"
                      className={`mobile-mini-btn ${onScooter ? 'active' : ''}`}
                      onClick={onToggleScooter}
                      aria-label="Toggle Skuter Pixel"
                    >
                      🛵
                    </button>
                  )}
                  <button
                    type="button"
                    className="mobile-mini-btn"
                    onClick={onTakePhoto}
                    aria-label="Mode Foto"
                  >
                    📸
                  </button>
                  {runMode === 'local' && (
                    <button
                      type="button"
                      className={`mobile-mini-btn ${isMicSimulated ? 'active-green' : ''}`}
                      onClick={onToggleSimMic}
                      aria-label="Simulasi Mic"
                    >
                      {isMicSimulated ? '🎙️' : '🎤'}
                    </button>
                  )}
                </>
              )}
            </nav>
          </div>

          {/* ZONA 6 (Kanan Bawah): Steril Khusus Cluster Tombol Lompat + Aksi */}
          <div className="hud-mobile-right">
            <TouchActionCluster
              activePrompt={activePrompt}
              canJump={canJump}
              isSeated={isSeated}
              onJump={onJump}
              onTriggerAction={onTriggerAction}
              onToggleEmotes={() => onToggleOverlay('emotes')}
            />
          </div>
        </div>
      )}
    </div>
  );
}
