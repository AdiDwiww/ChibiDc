import { useEffect, useRef, useState } from 'react';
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
  WordChainMode,
  WordChainRecordEntry,
  WordChainState,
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

// =========================================================================
// 4. MODAL SAMBUNG KATA BOM (WORD CHAIN BOMB — MULTIPLAYER & LATIHAN SOLO)
// =========================================================================
interface WordChainModalProps {
  wordChain: WordChainState | null;
  records: WordChainRecordEntry[];
  selfId: string | null;
  isAdmin: boolean;
  playersCount: number;
  rejectNotice: { reason: string; nonce: number } | null;
  onStart: (mode: WordChainMode, solo: boolean) => void;
  onSubmitWord: (word: string) => void;
  onStop: () => void;
  onClose: () => void;
}

export function WordChainModal({
  wordChain,
  records,
  selfId,
  isAdmin,
  playersCount,
  rejectNotice,
  onStart,
  onSubmitWord,
  onStop,
  onClose,
}: WordChainModalProps) {
  const [selectedMode, setSelectedMode] = useState<WordChainMode>('last_letter');
  const [draft, setDraft] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [localError, setLocalError] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [boomFlash, setBoomFlash] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastTickSecRef = useRef<number>(-1);
  const lastEventTsRef = useRef<number>(0);

  const isActive = Boolean(wordChain?.active);
  const activePlayer =
    isActive && wordChain ? wordChain.players[wordChain.currentTurnIndex] ?? null : null;
  const selfEntry = wordChain?.players.find((p) => p.playerId === selfId) ?? null;
  const isMyTurn = Boolean(isActive && activePlayer && activePlayer.playerId === selfId && !activePlayer.eliminated);
  const canStop = Boolean(isActive && wordChain && (wordChain.startedByPlayerId === selfId || isAdmin));

  // Timer halus 100ms + SFX detak bom saat countdown berlangsung!
  useEffect(() => {
    if (!isActive || !wordChain) {
      lastTickSecRef.current = -1;
      return;
    }
    const id = window.setInterval(() => {
      const curNow = Date.now();
      setNow(curNow);
      const remSec = Math.ceil(Math.max(0, wordChain.turnEndsAt - curNow) / 1000);
      if (remSec > 0 && remSec <= 5 && remSec !== lastTickSecRef.current) {
        lastTickSecRef.current = remSec;
        soundManager.playBombTick(remSec <= 3);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [isActive, wordChain?.turnEndsAt, wordChain?.roundId]);

  // Auto-fokus input saat giliranmu tiba
  useEffect(() => {
    if (isMyTurn) {
      setLocalError(null);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isMyTurn, wordChain?.totalChain, wordChain?.currentPrompt]);

  // Feedback penolakan kata (shake + pesan singkat)
  useEffect(() => {
    if (!rejectNotice) return;
    setLocalError(rejectNotice.reason);
    setShakeTick((t) => t + 1);
    soundManager.playWordChainReject();
  }, [rejectNotice]);

  // Efek flash boom saat terjadi ledakan baru
  useEffect(() => {
    const ev = wordChain?.lastEvent;
    if (!ev || ev.timestamp === lastEventTsRef.current) return;
    lastEventTsRef.current = ev.timestamp;
    if (ev.kind === 'boom') {
      setBoomFlash(true);
      const t = window.setTimeout(() => setBoomFlash(false), 520);
      return () => window.clearTimeout(t);
    }
    if (ev.kind === 'accept') {
      setLocalError(null);
    }
  }, [wordChain?.lastEvent]);

  const remMs = isActive && wordChain ? Math.max(0, wordChain.turnEndsAt - now) : 0;
  const durMs = Math.max(1000, wordChain?.turnDurationMs ?? 12000);
  const pct = Math.max(0, Math.min(100, (remMs / durMs) * 100));
  const isUrgent = isActive && remMs <= 4000;
  const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn) return;
    const clean = draft.trim();
    if (!clean) return;
    onSubmitWord(clean);
    setDraft('');
  };

  const renderHighlightedWord = (word: string, prompt: string, mode: WordChainMode) => {
    const up = word.toUpperCase();
    if (!up) return null;
    if (mode === 'last_letter') {
      return (
        <span className="wc-prev-word">
          {up.slice(0, -1)}
          <span className="wc-prev-highlight">{up.slice(-1)}</span>
        </span>
      );
    }
    const idx = up.indexOf(prompt.toUpperCase());
    if (idx === -1) return <span className="wc-prev-word">{up}</span>;
    return (
      <span className="wc-prev-word">
        {up.slice(0, idx)}
        <span className="wc-prev-highlight">{up.slice(idx, idx + prompt.length)}</span>
        {up.slice(idx + prompt.length)}
      </span>
    );
  };

  return (
    <ModalShell
      title="💣 Sambung Kata Bom (Word Chain)"
      subtitle={
        isActive && wordChain
          ? `Rantai: ${wordChain.totalChain} kata • Timer: ${(wordChain.turnDurationMs / 1000).toFixed(0)}d • ${
              wordChain.mode === 'syllable' ? 'Mode Suku Kata' : 'Mode Huruf Terakhir'
            }`
          : 'Bergiliran ketik kata Bahasa Indonesia sebelum bom meledak — 3 nyawa, makin lama makin cepat!'
      }
      ariaLabel="Mini-Game Sambung Kata Bom"
      maxWidth={560}
      onClose={onClose}
      footer={
        isActive ? (
          <>
            {canStop && (
              <button
                type="button"
                className="ui-btn ui-btn-danger compact"
                onClick={() => {
                  soundManager.playUiPop();
                  onStop();
                }}
              >
                ⏹️ Stop Game
              </button>
            )}
            <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
              Tutup (Tetap Jalan)
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="ui-btn ui-btn-primary"
              disabled={playersCount < 2}
              onClick={() => {
                soundManager.playHideSeekBell();
                onStart(selectedMode, false);
              }}
            >
              💣 Mulai Bareng ({playersCount})
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-accent"
              onClick={() => {
                soundManager.playHideSeekBell();
                onStart(selectedMode, true);
              }}
            >
              🎯 Latihan Solo
            </button>
            <button type="button" className="ui-btn ui-btn-secondary compact" onClick={onClose}>
              Tutup
            </button>
          </>
        )
      }
    >
      {isActive && wordChain ? (
        <div className="wc-active-stack">
          {/* KARTU BOM AKTIF */}
          <div className={`wc-bomb-stage ${isUrgent ? 'urgent' : ''} ${boomFlash ? 'boom-flash' : ''}`}>
            <div className="wc-bomb-top">
              <div className={`wc-bomb-icon ${isUrgent ? 'shake' : ''}`}>
                {boomFlash ? '💥' : '💣'}
              </div>
              <div className="wc-prompt-col">
                <span className="wc-prompt-label">
                  {wordChain.mode === 'syllable'
                    ? 'Ketik kata yang MENGANDUNG:'
                    : 'Ketik kata DIAWALI huruf:'}
                </span>
                <div className="wc-prompt-big">{wordChain.currentPrompt.toUpperCase()}</div>
                {wordChain.currentWord && (
                  <div className="wc-prev-line">
                    Kata sebelumnya:{' '}
                    {renderHighlightedWord(
                      wordChain.currentWord,
                      wordChain.currentPrompt,
                      wordChain.mode
                    )}
                  </div>
                )}
              </div>
              <div className={`wc-timer-badge ${isUrgent ? 'urgent' : ''}`}>
                {(remMs / 1000).toFixed(1)}d
              </div>
            </div>

            <div className="wc-timer-track">
              <div
                className={`wc-timer-fill ${isUrgent ? 'urgent' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            {wordChain.lastEvent?.text && (
              <div className={`wc-event-line kind-${wordChain.lastEvent.kind}`}>
                {wordChain.lastEvent.text}
              </div>
            )}
          </div>

          {/* INPUT KATA (POSISI ATAS AGAR AMAN DARI KEYBOARD VIRTUAL HP!) */}
          {isMyTurn ? (
            <form
              key={shakeTick}
              className={`wc-input-form ${localError ? 'has-error' : ''}`}
              onSubmit={handleSubmit}
            >
              <input
                ref={inputRef}
                type="text"
                className="ui-input wc-word-input"
                value={draft}
                maxLength={24}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
                placeholder={
                  wordChain.mode === 'syllable'
                    ? `Giliranmu! Kata mengandung "${wordChain.currentPrompt.toUpperCase()}"...`
                    : `Giliranmu! Kata berawalan "${wordChain.currentPrompt.toUpperCase()}"...`
                }
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (localError) setLocalError(null);
                }}
              />
              <button type="submit" className="ui-btn ui-btn-primary">
                Kirim ⏎
              </button>
            </form>
          ) : (
            <div className="wc-wait-bar">
              {selfEntry?.eliminated
                ? '💀 Nyawamu habis! Kamu sedang menonton ronde.'
                : activePlayer
                  ? `⏳ Giliran ${activePlayer.nickname} mengetik... (Siap-siap!)`
                  : '⏳ Memuat giliran...'}
            </div>
          )}

          {localError && <div className="wc-error-banner">❌ {localError}</div>}

          {/* DAFTAR PEMAIN & NYAWA */}
          <div className="wc-players-grid">
            {wordChain.players.map((p, idx) => {
              const isTurn = idx === wordChain.currentTurnIndex && !p.eliminated;
              const sm = SLOTS[p.slot] ?? SLOTS.ilkom_1;
              return (
                <div
                  key={p.playerId}
                  className={`wc-player-card ${isTurn ? 'active-turn' : ''} ${p.eliminated ? 'eliminated' : ''}`}
                >
                  <div className="wc-player-head">
                    <span className="wc-player-name">
                      {isTurn ? '💣 ' : p.eliminated ? '💀 ' : ''}
                      {p.nickname}
                      {p.playerId === selfId ? ' (Kamu)' : ''}
                    </span>
                    <span className="wc-player-words" style={{ color: sm.color }}>
                      {p.wordsCount} kata
                    </span>
                  </div>
                  <div className="wc-hearts">
                    {Array.from({ length: 3 }, (_, hi) => (
                      <span key={hi} className={hi < p.lives ? 'heart-on' : 'heart-off'}>
                        {hi < p.lives ? '❤️' : '🖤'}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIWAYAT KATA TERAKHIR */}
          {wordChain.history.length > 0 && (
            <div className="wc-history-strip">
              <span className="wc-history-label">Riwayat:</span>
              <div className="wc-history-chips">
                {[...wordChain.history].reverse().map((h, i) => (
                  <span key={`${h.word}_${h.timestamp}_${i}`} className="wc-history-chip">
                    <strong>{h.word.toUpperCase()}</strong>
                    <small>{h.nickname}</small>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="minigame-setup-stack">
          {wordChain && !wordChain.active && wordChain.lastEvent?.text && (
            <div className="mg-winner-banner">{wordChain.lastEvent.text}</div>
          )}

          <div className="settings-block">
            <div className="settings-block-head">
              <span>🎮 Pilih Mode Sambung Kata</span>
            </div>
            <div className="settings-two-btn-row">
              <button
                type="button"
                className={`ui-btn compact ${selectedMode === 'last_letter' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setSelectedMode('last_letter')}
              >
                🔤 Huruf Terakhir
              </button>
              <button
                type="button"
                className={`ui-btn compact ${selectedMode === 'syllable' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setSelectedMode('syllable')}
              >
                🔥 Suku Kata (BombParty)
              </button>
            </div>
          </div>

          <div className="mg-hint-card">
            {selectedMode === 'last_letter' ? (
              <>
                • Ketik 1 kata Bahasa Indonesia yang <strong>diawali huruf terakhir</strong> kata
                sebelumnya (contoh: <code>KUCIN<strong>G</strong></code> → <code><strong>G</strong>AJAH</code> → <code><strong>H</strong>UJAN</code>).
              </>
            ) : (
              <>
                • Ketik 1 kata Bahasa Indonesia yang <strong>mengandung potongan 2 huruf</strong> di layar
                (contoh: <code>MA</code> → <code><strong>MA</strong>KAN</code> / <code>RU<strong>MA</strong>H</code>).
              </>
            )}
            <br />• Setiap pemain punya <strong>3 nyawa ❤️❤️❤️</strong>; timer dimulai <strong>12 detik</strong> dan makin cepat sampai <strong>5 detik</strong>!
            <br />• Tidak boleh mengulang kata yang sudah dipakai. Juara Multiplayer dapat <strong>+50 EXP &amp; +45 🪙</strong>!
          </div>

          {playersCount < 2 && (
            <div className="mg-warn-note">
              💡 Saat ini baru <strong>1 pemain online</strong> — kamu bisa langsung tes lewat tombol{' '}
              <strong>🎯 Latihan Solo</strong>!
            </div>
          )}

          {/* TOP 5 REKOR SAMBUNG KATA */}
          <div className="settings-block">
            <div className="settings-block-head">
              <span>🏆 Top 5 Rekor Kata Terbanyak</span>
            </div>
            {records.length === 0 ? (
              <div className="coliving-empty-note">
                Belum ada rekor! Rangkai minimal 3 kata untuk masuk papan rekor permanen.
              </div>
            ) : (
              <div className="race-lb-list">
                {records.map((entry, idx) => {
                  const sm = SLOTS[entry.slot] ?? SLOTS.ilkom_1;
                  return (
                    <div key={`${entry.nickname}_${entry.recordedAt}_${idx}`} className="race-lb-row">
                      <span className="race-lb-rank">{medals[idx] ?? `#${idx + 1}`}</span>
                      <span
                        className="hud-major-badge"
                        style={{ color: sm.color, backgroundColor: sm.bg, borderColor: sm.color }}
                      >
                        {sm.badge}
                      </span>
                      <strong className="race-lb-name">{entry.nickname}</strong>
                      <span className="race-lb-time">
                        {entry.streak} kata {entry.mode === 'syllable' ? '🔥' : '🔤'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
}
