import { useEffect, useState } from 'react';
import { BAND_INSTRUMENTS, formatRaceTime, RACE_TRACKS } from '../config/minigameConfig';
import { SLOTS } from '../config/roomLayout';
import { soundManager } from '../engine/soundManager';
import type {
  ActiveRaceState,
  BandInstrumentId,
  HideSeekArea,
  HideSeekState,
  RaceLeaderboardEntry,
  RaceTrackId,
} from '../types';
import { ModalShell } from './ModalShell';

// =========================================================================
// 1. MODAL PETAK UMPET (HIDE & SEEK — SERVER-SYNCED)
// =========================================================================
interface HideSeekModalProps {
  hideSeek: HideSeekState | null;
  selfId: string | null;
  isAdmin: boolean;
  playersCount: number;
  onStart: (area: HideSeekArea, durationSec: 120 | 180) => void;
  onStop: () => void;
  onClose: () => void;
}

export function HideSeekModal({
  hideSeek,
  selfId,
  isAdmin,
  playersCount,
  onStart,
  onStop,
  onClose,
}: HideSeekModalProps) {
  const [area, setArea] = useState<HideSeekArea>('apartment');
  const [durationSec, setDurationSec] = useState<120 | 180>(120);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!hideSeek?.active) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [hideSeek?.active]);

  const canStop =
    Boolean(hideSeek?.active) &&
    (hideSeek?.startedByPlayerId === selfId || isAdmin);
  const remainingHiders = hideSeek
    ? hideSeek.hiderIds.filter((id) => !hideSeek.foundIds.includes(id)).length
    : 0;
  const hideSecsLeft = hideSeek?.active
    ? Math.max(0, Math.ceil((hideSeek.hideEndsAt - now) / 1000))
    : 0;
  const seekSecsLeft = hideSeek?.active
    ? Math.max(0, Math.ceil((hideSeek.endsAt - now) / 1000))
    : 0;

  const fmtMMSS = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <ModalShell
      title="🙈 Lonceng Petak Umpet (Hide & Seek)"
      subtitle="Nametag & radar teman disembunyikan otomatis selama permainan!"
      ariaLabel="Panel Petak Umpet"
      maxWidth={480}
      onClose={onClose}
      footer={
        <>
          {hideSeek?.active ? (
            canStop && (
              <button
                type="button"
                className="ui-btn ui-btn-danger"
                onClick={() => {
                  soundManager.playUiPop();
                  onStop();
                  onClose();
                }}
              >
                ⏹️ Hentikan Game
              </button>
            )
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn-primary"
              disabled={playersCount < 2}
              onClick={() => {
                soundManager.playHideSeekBell();
                onStart(area, durationSec);
                onClose();
              }}
            >
              🔔 Mulai Petak Umpet!
            </button>
          )}
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      {hideSeek?.active ? (
        <div className="minigame-status-box">
          <div className="minigame-badge-row">
            <span className="mg-pill accent">
              {hideSeek.phase === 'hiding'
                ? `⏳ Fase Sembunyi (${hideSecsLeft} dtk)`
                : `🔍 Pencarian (${fmtMMSS(seekSecsLeft)})`}
            </span>
            <span className="mg-pill">
              {hideSeek.area === 'all' ? '🌍 Seluruh Zona' : '🏠 Apartemen Saja'}
            </span>
          </div>
          <p className="mg-info-line">
            Pencari (Seeker): <strong>{hideSeek.seekerNickname}</strong>{' '}
            {hideSeek.seekerId === selfId ? '(Kamu!)' : ''}
          </p>
          <p className="mg-info-line">
            Tersisa bersembunyi: <strong>{remainingHiders}</strong> / {hideSeek.hiderIds.length} pemain
          </p>
          <div className="mg-hint-card">
            {hideSeek.seekerId === selfId
              ? 'Dekati pemain yang bersembunyi (≤ 2.5 tile) lalu tekan [E] Tangkap (atau tombol Aksi HP)!'
              : 'Sembunyi di balik pohon, kamar, tenda, atau kafe! Bertahan sampai waktu habis untuk menang (+50 EXP & +40 🪙)!'}
          </div>
        </div>
      ) : (
        <div className="minigame-setup-stack">
          {hideSeek?.phase === 'ended' && hideSeek.winner && (
            <div className="mg-winner-banner">
              🏆 Ronde terakhir dimenangkan oleh{' '}
              <strong>
                {hideSeek.winner === 'seeker'
                  ? `Pencari (${hideSeek.seekerNickname})`
                  : 'Tim Bersembunyi'}
              </strong>
              !
            </div>
          )}

          <div className="settings-block">
            <div className="settings-block-head">
              <span>📍 Area Bermain</span>
            </div>
            <div className="settings-two-btn-row">
              <button
                type="button"
                className={`ui-btn compact ${area === 'apartment' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setArea('apartment')}
              >
                🏠 Apartemen Saja
              </button>
              <button
                type="button"
                className={`ui-btn compact ${area === 'all' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setArea('all')}
              >
                🌍 Seluruh Zona
              </button>
            </div>
          </div>

          <div className="settings-block">
            <div className="settings-block-head">
              <span>⏱️ Durasi Pencarian (setelah 15 dtk sembunyi)</span>
            </div>
            <div className="settings-two-btn-row">
              <button
                type="button"
                className={`ui-btn compact ${durationSec === 120 ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setDurationSec(120)}
              >
                ⏱️ 2 Menit
              </button>
              <button
                type="button"
                className={`ui-btn compact ${durationSec === 180 ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setDurationSec(180)}
              >
                ⏱️ 3 Menit
              </button>
            </div>
          </div>

          <div className="mg-hint-card">
            • Server memilih <strong>1 Pencari</strong> acak (layar Pencari gelap &amp; terkunci 15 detik pertama).
            <br />
            • Semua Nametag &amp; titik radar teman disembunyikan sampai tertangkap.
            <br />
            • Hadiah pemenang: <strong>+50 EXP &amp; +40 🪙</strong>!
          </div>

          {playersCount < 2 && (
            <div className="mg-warn-note">
              ⚠️ Butuh minimal <strong>2 pemain online</strong> di ruangan (saat ini: {playersCount}).
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 2. MODAL BALAP SKUTER & LEADERBOARD TOP 5 (STREET & BEACH)
// =========================================================================
interface RaceModalProps {
  trackId: RaceTrackId;
  leaderboard: RaceLeaderboardEntry[];
  activeRace: ActiveRaceState | null;
  selfId: string | null;
  selfLevel: number;
  nearbyRacersCount: number;
  onStartRace: (trackId: RaceTrackId, mode: 'solo' | 'multi') => void;
  onCancelRace: (trackId: RaceTrackId) => void;
  onClose: () => void;
}

export function RaceModal({
  trackId,
  leaderboard,
  activeRace,
  selfId,
  selfLevel,
  nearbyRacersCount,
  onStartRace,
  onCancelRace,
  onClose,
}: RaceModalProps) {
  const track = RACE_TRACKS[trackId];
  const isSelfInRace = Boolean(
    activeRace &&
      selfId &&
      activeRace.participantIds.includes(selfId) &&
      !activeRace.finished.some((f) => f.playerId === selfId)
  );
  const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

  return (
    <ModalShell
      title={`🏁 ${track.name}`}
      subtitle="Lewati 8 Checkpoint Lingkaran Cahaya berurutan lalu lintasi Garis Finish!"
      ariaLabel="Panel Balap Skuter & Leaderboard"
      maxWidth={500}
      onClose={onClose}
      footer={
        <>
          {isSelfInRace ? (
            <button
              type="button"
              className="ui-btn ui-btn-danger"
              onClick={() => {
                onCancelRace(trackId);
                onClose();
              }}
            >
              ✕ Batalkan Balap
            </button>
          ) : (
            <>
              <button
                type="button"
                className="ui-btn ui-btn-primary"
                onClick={() => {
                  soundManager.playUiPop();
                  onStartRace(trackId, 'solo');
                  onClose();
                }}
              >
                🛵 Solo Time-Trial
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-accent"
                onClick={() => {
                  soundManager.playUiPop();
                  onStartRace(trackId, 'multi');
                  onClose();
                }}
              >
                🏁 Balap Bareng ({Math.max(1, nearbyRacersCount)})
              </button>
            </>
          )}
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      <div className="race-modal-stack">
        <div className="mg-hint-card">
          🛵 <strong>{selfLevel >= 2 ? 'Skuter Pixel Siap!' : 'Auto-Pinjam Skuter Balap:'}</strong>{' '}
          {selfLevel >= 2
            ? 'Kecepatan skuter aktif +45% dengan panah penunjuk arah checkpoint otomatis.'
            : 'Meski belum Lv. 2, kamu otomatis dipinjamkan Skuter Balap selama lomba berlangsung!'}
          <br />
          🎁 Hadiah finish: <strong>+35 EXP &amp; +30 🪙</strong> (+20 🪙 bonus masuk Top 5!).
        </div>

        <div className="settings-block">
          <div className="settings-block-head">
            <span>🏆 Top 5 Waktu Tercepat ({track.name})</span>
          </div>
          {leaderboard.length === 0 ? (
            <div className="coliving-empty-note">
              Belum ada catatan rekor di sirkuit ini. Jadilah pembalap tercepat pertama!
            </div>
          ) : (
            <div className="race-lb-list">
              {leaderboard.map((entry, idx) => {
                const sm = SLOTS[entry.slot] ?? SLOTS.ilkom_1;
                return (
                  <div key={`${entry.nickname}_${entry.recordedAt}_${idx}`} className="race-lb-row">
                    <span className="race-lb-rank">{medals[idx] ?? `#${idx + 1}`}</span>
                    <span
                      className="hud-major-badge"
                      style={{
                        color: sm.color,
                        backgroundColor: sm.bg,
                        borderColor: sm.color,
                      }}
                    >
                      {sm.badge}
                    </span>
                    <strong className="race-lb-name">{entry.nickname}</strong>
                    <span className="race-lb-time">{formatRaceTime(entry.timeMs)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 3. BAR TUTS MUSIK KOMPAK (SUDUT BAND / JAM SESSION — MULTI-TOUCH + PC 1-8)
// =========================================================================
interface BandKeyBarProps {
  instrument: BandInstrumentId;
  touchMode: boolean;
  onPlayNote: (instrument: BandInstrumentId, noteIndex: number) => void;
  onStandUp: () => void;
}

export function BandKeyBar({
  instrument,
  touchMode,
  onPlayNote,
  onStandUp,
}: BandKeyBarProps) {
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);
  const meta = BAND_INSTRUMENTS[instrument];

  const triggerPad = (idx: number) => {
    setPressedIdx(idx);
    onPlayNote(instrument, idx);
    window.setTimeout(() => {
      setPressedIdx((cur) => (cur === idx ? null : cur));
    }, 150);
  };

  return (
    <div
      className={`band-key-bar ${touchMode ? 'mobile' : 'desktop'}`}
      data-hud-zone="band-key-bar"
      role="group"
      aria-label={`Tuts ${meta.name}`}
      style={{ ['--band-accent' as string]: meta.color }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="band-key-head">
        <span className="band-inst-label">
          <span>{meta.icon}</span>
          <strong>{meta.name}</strong>
          {!touchMode && <small>(Tekan 1–8)</small>}
        </span>
        <button
          type="button"
          className="band-stand-btn"
          onClick={onStandUp}
          title="Turun dari alat musik [SPACE]"
        >
          ⬆️ Turun
        </button>
      </div>
      <div className="band-pad-grid">
        {meta.keyLabels.map((label, idx) => (
          <button
            key={idx}
            type="button"
            className={`band-pad-btn ${pressedIdx === idx ? 'pressed' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              triggerPad(idx);
            }}
          >
            {!touchMode && <span className="band-pad-kbd">{idx + 1}</span>}
            <span className="band-pad-note">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
