import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BBQ_RECIPES,
  ITEM_CATALOG,
  WHITEBOARD_H,
  WHITEBOARD_HEX_BY_CODE,
  WHITEBOARD_PALETTE,
  WHITEBOARD_W,
} from '../config/roomLayout';
import { soundManager } from '../engine/soundManager';
import type {
  AppRunMode,
  FramedPhotoState,
  GarticState,
  InventoryItem,
  ItemId,
  MadingColor,
  MadingNote,
  PomodoroState,
  RpsActiveMatch,
  RpsChoice,
  SlotId,
  SpinWheelState,
} from '../types';
import { PixelItemIcon } from './CoLivingModals';
import { ModalShell } from './ModalShell';

// =========================================================================
// 1. MODAL TIMER POMODORO / FOKUS BERSAMA (ROOFTOP OUTDOOR CINEMA)
// =========================================================================
interface PomodoroModalProps {
  pomodoro: PomodoroState;
  onAction: (action: 'start' | 'pause' | 'reset', minutes?: 15 | 25 | 50) => void;
  onClose: () => void;
}

export function PomodoroModal({ pomodoro, onAction, onClose }: PomodoroModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!pomodoro.running) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 400);
    return () => window.clearInterval(t);
  }, [pomodoro.running]);

  const liveRem = useMemo(() => {
    if (!pomodoro.running || !pomodoro.startedAt) return pomodoro.remainingSec;
    return Math.max(0, pomodoro.remainingSec - Math.floor((nowMs - pomodoro.startedAt) / 1000));
  }, [pomodoro, nowMs]);

  const mm = String(Math.floor(liveRem / 60)).padStart(2, '0');
  const ss = String(liveRem % 60).padStart(2, '0');
  const pct =
    pomodoro.durationSec > 0
      ? Math.max(0, Math.min(100, ((pomodoro.durationSec - liveRem) / pomodoro.durationSec) * 100))
      : 0;

  return (
    <ModalShell
      title="🎬 Outdoor Cinema — Timer Fokus"
      subtitle="Timer Pomodoro tersinkronisasi di layar proyektor Rooftop untuk semua penghuni"
      ariaLabel="Timer Fokus Pomodoro Rooftop"
      maxWidth={460}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <div className="pomo-display-card">
        <div className={`pomo-big-clock ${pomodoro.running ? 'running' : ''}`}>
          {mm}:{ss}
        </div>
        <div className="pomo-progress-track">
          <div className="pomo-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="pomo-meta">
          {pomodoro.running
            ? `🔴 Sedang berjalan • Dimulai oleh ${pomodoro.startedBy || 'Penghuni'}`
            : liveRem === 0
              ? '✅ Sesi fokus selesai! Pilih durasi baru untuk mulai lagi.'
              : '⏸️ Dijeda / Siap dimulai'}
        </div>
      </div>

      <div className="pomo-presets">
        {([15, 25, 50] as const).map((min) => (
          <button
            key={min}
            type="button"
            className={`ui-btn ${Math.round(pomodoro.durationSec / 60) === min ? 'ui-btn-primary' : 'ui-btn-secondary'} compact`}
            onClick={() => {
              soundManager.playUiPop();
              onAction('start', min);
            }}
          >
            ⏱️ {min} Menit
          </button>
        ))}
      </div>

      <div className="pomo-controls">
        {pomodoro.running ? (
          <button
            type="button"
            className="ui-btn ui-btn-secondary"
            onClick={() => {
              soundManager.playUiPop();
              onAction('pause');
            }}
          >
            ⏸️ Jeda
          </button>
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn-primary"
            onClick={() => {
              soundManager.playUiPop();
              onAction('start');
            }}
          >
            ▶️ Mulai / Lanjut
          </button>
        )}
        <button
          type="button"
          className="ui-btn ui-btn-ghost"
          onClick={() => {
            soundManager.playUiPop();
            onAction('reset');
          }}
        >
          🔄 Reset
        </button>
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 2. MODAL TEROPONG BINTANG (CONSTELLATION CANVAS + FUN FACT +10 EXP)
// =========================================================================
interface ConstellationDef {
  name: string;
  latin: string;
  fact: string;
  stars: Array<[number, number]>;
  edges: Array<[number, number]>;
}

const CONSTELLATIONS: ConstellationDef[] = [
  {
    name: 'Rasi Orion (Pemburu)',
    latin: 'Orion',
    fact: 'Tiga bintang sejajar di tengahnya disebut Sabuk Orion (Alnitak, Alnilam, Mintaka), sering dipakai pelaut Nusantara sebagai penunjuk arah barat-timur!',
    stars: [[80, 30], [195, 36], [122, 74], [140, 72], [158, 70], [92, 122], [186, 118]],
    edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1], [5, 6]],
  },
  {
    name: 'Biduk Besar (Ursa Major)',
    latin: 'Ursa Major',
    fact: 'Tujuh bintang terangnya membentuk siluet gayung raksasa. Dua bintang di ujung mangkuknya selalu mengarah lurus ke bintang utara Polaris!',
    stars: [[44, 58], [86, 52], [124, 64], [158, 76], [166, 112], [218, 110], [226, 70]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  {
    name: 'Rasi Cassiopeia',
    latin: 'Cassiopeia',
    fact: 'Mudah dikenali dari bentuk huruf "W" atau "M" di langit utara. Bintangnya berada di jalur galaksi Bima Sakti yang padat gugus bintang!',
    stars: [[52, 62], [96, 108], [140, 74], [184, 112], [228, 56]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    name: 'Salib Selatan (Rasi Pari)',
    latin: 'Crux',
    fact: 'Rasi terkecil dari 88 rasi resmi namun paling terkenal di langit Indonesia! Garis sumbu panjangnya menjadi kompas alami menuju Kutub Selatan.',
    stars: [[140, 28], [140, 124], [94, 72], [186, 68], [158, 86]],
    edges: [[0, 1], [2, 3]],
  },
  {
    name: 'Rasi Kalajengking',
    latin: 'Scorpius',
    fact: 'Bintang merah terangnya bernama Antares — raksasa merah yang diameternya lebih dari 680 kali Matahari kita!',
    stars: [[70, 38], [86, 58], [76, 80], [116, 68], [146, 86], [174, 114], [206, 120], [222, 100], [208, 84]],
    edges: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
  },
  {
    name: 'Rasi Lyra & Bintang Vega',
    latin: 'Lyra',
    fact: 'Vega di rasi Lyra adalah bintang paling terang ke-5 di langit malam dan akan menjadi Bintang Utara Bumi sekitar 12.000 tahun lagi!',
    stars: [[110, 42], [144, 58], [134, 98], [178, 112], [188, 72]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]],
  },
  {
    name: 'Rasi Angsa (Cygnus)',
    latin: 'Cygnus',
    fact: 'Membentang tepat di atas pita Bima Sakti dengan bintang ekor Deneb — salah satu bintang super-raksasa paling terang yang bisa dilihat mata telanjang.',
    stars: [[140, 26], [140, 74], [140, 126], [76, 76], [204, 72]],
    edges: [[0, 1], [1, 2], [3, 1], [1, 4]],
  },
];

interface TelescopeModalProps {
  onObserveAgain: () => void;
  onClose: () => void;
}

export function TelescopeModal({ onObserveAgain, onClose }: TelescopeModalProps) {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * CONSTELLATIONS.length));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const con = CONSTELLATIONS[idx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    const bgStars = Array.from({ length: 58 }, (_, i) => ({
      x: (i * 47 + 19) % 280,
      y: (i * 29 + 11) % 150,
      phase: i * 0.7,
      size: i % 5 === 0 ? 2 : 1,
    }));

    const draw = (t: number) => {
      const sec = t / 1000;
      const g = ctx.createLinearGradient(0, 0, 0, 150);
      g.addColorStop(0, '#070b1a');
      g.addColorStop(1, '#172554');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 280, 150);

      // Background twinkling stars
      for (const s of bgStars) {
        const a = 0.3 + (Math.sin(sec * 2.4 + s.phase) + 1) * 0.35;
        ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }

      // Constellation lines
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.58)';
      ctx.lineWidth = 1.4;
      for (const [a, b] of con.edges) {
        const p1 = con.stars[a];
        const p2 = con.stars[b];
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }

      // Main stars
      con.stars.forEach(([sx, sy], i) => {
        const pulse = 3 + Math.sin(sec * 4 + i) * 0.9;
        ctx.fillStyle = 'rgba(186, 230, 253, 0.32)';
        ctx.beginPath();
        ctx.arc(sx, sy, pulse + 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2);
      });

      // Lensa teropong vignette melingkar
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 278, 148);

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [con]);

  return (
    <ModalShell
      title="🔭 Teropong Bintang Rooftop"
      subtitle="Mengamati rasi bintang dari langit malam (+10 EXP • cooldown 30 dtk)"
      ariaLabel="Teropong Bintang"
      maxWidth={480}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="ui-btn ui-btn-primary"
            onClick={() => {
              soundManager.playTelescopeChime();
              setIdx((prev) => (prev + 1) % CONSTELLATIONS.length);
              onObserveAgain();
            }}
          >
            ✨ Amati Rasi Lain
          </button>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      <div className="telescope-stage">
        <canvas ref={canvasRef} width={280} height={150} className="telescope-canvas" />
        <div className="telescope-info">
          <strong>
            ⭐ {con.name} <span className="telescope-latin">({con.latin})</span>
          </strong>
          <p>{con.fact}</p>
        </div>
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 3. MODAL POJOK BBQ ROOFTOP (PANGGANG IKAN / UDANG / JAGUNG DARI TAS)
// =========================================================================
interface BbqModalProps {
  inventory: InventoryItem[];
  onGrill: (sourceItemId: 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung') => void;
  onClose: () => void;
}

export function BbqModal({ inventory, onGrill, onClose }: BbqModalProps) {
  const [grillingId, setGrillingId] = useState<'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung' | null>(null);
  const [progress, setProgress] = useState(0);

  const qtyMap = useMemo(() => {
    const m: Partial<Record<ItemId, number>> = {};
    for (const it of inventory) m[it.itemId] = (m[it.itemId] ?? 0) + it.qty;
    return m;
  }, [inventory]);

  const startGrill = (sourceItemId: 'ikan_nila' | 'ikan_mas' | 'udang' | 'jagung') => {
    if (grillingId) return;
    setGrillingId(sourceItemId);
    setProgress(0);
    soundManager.playBbqGrill();

    const start = Date.now();
    const dur = 2200;
    const iv = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / dur) * 100));
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(iv);
        setGrillingId(null);
        setProgress(0);
        soundManager.playCookDing();
        onGrill(sourceItemId);
      }
    }, 80);
  };

  return (
    <ModalShell
      title="🔥 Pojok BBQ Rooftop"
      subtitle="Panggang hasil mancing & panen dari Tas Pribadi (+20 EXP, masuk ke Tas!)"
      ariaLabel="Pojok BBQ Rooftop"
      maxWidth={500}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      {grillingId && (
        <div className="cook-progress-box">
          <span>🔥 Sedang memanggang di atas arang hangat... {progress}%</span>
          <div className="cook-progress-track">
            <div className="cook-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <div className="bbq-recipe-list">
        {BBQ_RECIPES.map((r) => {
          const have = qtyMap[r.sourceItemId] ?? 0;
          const srcMeta = ITEM_CATALOG[r.sourceItemId];
          const resMeta = ITEM_CATALOG[r.resultItemId];
          const canGrill = have >= 1 && !grillingId;
          return (
            <div key={r.sourceItemId} className={`bbq-row ${have >= 1 ? 'ready' : 'missing'}`}>
              <div className="bbq-icons">
                <PixelItemIcon itemId={r.sourceItemId} size={24} />
                <span className="bbq-arrow">→</span>
                <PixelItemIcon itemId={r.resultItemId} size={26} />
              </div>
              <div className="bbq-info">
                <strong>{resMeta.name}</strong>
                <small>
                  Butuh: 1× {srcMeta.name} (Tas: {have}) • +{r.hungerRestore} Lapar
                </small>
              </div>
              <button
                type="button"
                className="ui-btn ui-btn-primary compact"
                disabled={!canGrill}
                onClick={() => startGrill(r.sourceItemId)}
              >
                🔥 Panggang
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 4. MODAL WHITEBOARD CORET-CORET REAL-TIME + MODE TEBAK GAMBAR (GARTIC MINI)
// =========================================================================
interface WhiteboardModalProps {
  grid: string;
  gartic?: GarticState | null;
  garticSecretWord?: { roundId: string; word: string; category: string } | null;
  selfId: string | null;
  isAdmin: boolean;
  playersCount: number;
  onStroke: (cells: Array<{ x: number; y: number; color: string }>) => void;
  onUndo: () => void;
  onClear: () => void;
  onStartGartic: () => void;
  onGuessGartic: (guess: string) => void;
  onStopGartic: () => void;
  onClose: () => void;
}

export function WhiteboardModal({
  grid,
  gartic,
  garticSecretWord,
  selfId,
  isAdmin,
  playersCount,
  onStroke,
  onUndo,
  onClear,
  onStartGartic,
  onGuessGartic,
  onStopGartic,
  onClose,
}: WhiteboardModalProps) {
  const [wbTab, setWbTab] = useState<'free' | 'gartic'>(() =>
    gartic?.active ? 'gartic' : 'free'
  );
  const [guessText, setGuessText] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [selectedColor, setSelectedColor] = useState('1');
  const [brushSize, setBrushSize] = useState<1 | 2>(1);
  const [localGrid, setLocalGrid] = useState<string[]>(() =>
    (grid.length === WHITEBOARD_W * WHITEBOARD_H ? grid : '0'.repeat(WHITEBOARD_W * WHITEBOARD_H)).split('')
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastCellRef = useRef<{ x: number; y: number } | null>(null);
  const pendingCellsRef = useRef<Map<number, { x: number; y: number; color: string }>>(new Map());
  const flushTimerRef = useRef<number | null>(null);

  const isGarticActive = Boolean(gartic?.active);
  const isDrawer = Boolean(isGarticActive && gartic?.drawerId === selfId);
  const alreadyGuessed = Boolean(
    isGarticActive && selfId && gartic?.guessedPlayerIds.includes(selfId)
  );
  const canDraw = !isGarticActive || isDrawer;
  const garticSecsLeft = isGarticActive && gartic
    ? Math.max(0, Math.ceil((gartic.endsAt - now) / 1000))
    : 0;
  const mySecretWord =
    isDrawer && garticSecretWord && garticSecretWord.roundId === gartic?.roundId
      ? garticSecretWord.word
      : null;

  useEffect(() => {
    if (isGarticActive) setWbTab('gartic');
  }, [isGarticActive]);

  useEffect(() => {
    if (!isGarticActive) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [isGarticActive]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [gartic?.feed.length]);

  // Sinkronkan update dari pemain lain saat tidak sedang menggores
  useEffect(() => {
    if (grid.length === WHITEBOARD_W * WHITEBOARD_H && !drawingRef.current) {
      setLocalGrid(grid.split(''));
    }
  }, [grid]);

  // Render localGrid ke canvas crisp
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, WHITEBOARD_W, WHITEBOARD_H);
    for (let i = 0; i < localGrid.length; i++) {
      const c = localGrid[i];
      if (c === '0') continue;
      const hex = WHITEBOARD_HEX_BY_CODE[c];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(i % WHITEBOARD_W, Math.floor(i / WHITEBOARD_W), 1, 1);
    }
  }, [localGrid]);

  const flushStroke = () => {
    if (flushTimerRef.current) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    if (pendingCellsRef.current.size === 0) return;
    const batch = Array.from(pendingCellsRef.current.values());
    pendingCellsRef.current.clear();
    onStroke(batch);
  };

  useEffect(() => () => flushStroke(), []);

  const paintPoint = (cx: number, cy: number) => {
    setLocalGrid((prev) => {
      const next = [...prev];
      const radius = brushSize === 2 ? 1 : 0;
      for (let dy = 0; dy <= radius; dy++) {
        for (let dx = 0; dx <= radius; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 0 || px >= WHITEBOARD_W || py < 0 || py >= WHITEBOARD_H) continue;
          const idx = py * WHITEBOARD_W + px;
          next[idx] = selectedColor;
          pendingCellsRef.current.set(idx, { x: px, y: py, color: selectedColor });
        }
      }
      return next;
    });
  };

  const paintLine = (x0: number, y0: number, x1: number, y1: number) => {
    let cx = x0;
    let cy = y0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      paintPoint(cx, cy);
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
    if (!flushTimerRef.current) {
      flushTimerRef.current = window.setTimeout(flushStroke, 140);
    }
  };

  const getCellFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(WHITEBOARD_W - 1, Math.floor(((e.clientX - rect.left) / rect.width) * WHITEBOARD_W)));
    const y = Math.max(0, Math.min(WHITEBOARD_H - 1, Math.floor(((e.clientY - rect.top) / rect.height) * WHITEBOARD_H)));
    return { x, y };
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guessText.trim();
    if (!trimmed) return;
    onGuessGartic(trimmed);
    setGuessText('');
  };

  return (
    <ModalShell
      title={wbTab === 'gartic' ? '🎨 Tebak Gambar (Gartic Mini)' : '🎨 Whiteboard Ruang Tengah'}
      subtitle={
        wbTab === 'gartic'
          ? 'Tebak kata rahasia lewat kotak tebak di bawah atau Mini Chat! (+25 EXP, +20 🪙)'
          : 'Coret-coret bareng real-time! Hasil gambarmu langsung tampil di papan dinding Ruang Tengah.'
      }
      ariaLabel="Whiteboard Ruang Tengah & Tebak Gambar"
      maxWidth={640}
      onClose={onClose}
      footer={
        <>
          <div className="wb-footer-actions">
            {canDraw && (
              <>
                <button
                  type="button"
                  className="ui-btn ui-btn-secondary compact"
                  onClick={() => {
                    soundManager.playUiPop();
                    onUndo();
                  }}
                >
                  ↩️ Undo
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-danger compact"
                  onClick={() => {
                    soundManager.playUiPop();
                    onClear();
                  }}
                >
                  🗑️ Bersihkan
                </button>
              </>
            )}
          </div>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      <div className="wb-layout">
        {/* Tab Switcher: Coret Bebas vs Main Tebak Gambar */}
        <div className="wb-mode-tabs">
          <button
            type="button"
            className={`ui-btn compact ${wbTab === 'free' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
            onClick={() => setWbTab('free')}
          >
            ✏️ Coret Bebas
          </button>
          <button
            type="button"
            className={`ui-btn compact ${wbTab === 'gartic' ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
            onClick={() => setWbTab('gartic')}
          >
            🎨 Main Tebak Gambar {isGarticActive ? `(${garticSecsLeft}d)` : ''}
          </button>
        </div>

        {/* Status Bar Tebak Gambar */}
        {wbTab === 'gartic' && (
          <div className="gartic-bar">
            {isGarticActive && gartic ? (
              <>
                <div className="gartic-bar-top">
                  <span>
                    🖌️ Penggambar: <strong>{gartic.drawerNickname}</strong>
                    {isDrawer ? ' (Kamu!)' : ''}
                  </span>
                  <span className={`gartic-timer ${garticSecsLeft <= 10 ? 'urgent' : ''}`}>
                    ⏱️ {garticSecsLeft} dtk
                  </span>
                </div>
                <div className="gartic-word-row">
                  {isDrawer ? (
                    <span className="gartic-secret-pill">
                      🤫 Kata Rahasia: <strong>{(mySecretWord ?? '...').toUpperCase()}</strong>{' '}
                      <small>({gartic.category})</small>
                    </span>
                  ) : (
                    <span className="gartic-mask-pill">
                      <code>{gartic.maskedWord}</code>
                      <small>
                        ({gartic.category} • {gartic.wordLength} huruf)
                      </small>
                    </span>
                  )}
                  {(isDrawer || isAdmin) && (
                    <button
                      type="button"
                      className="ui-btn ui-btn-danger compact"
                      onClick={onStopGartic}
                    >
                      ⏹️ Stop
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="gartic-idle-row">
                <div>
                  {gartic?.lastRevealedWord ? (
                    <span>
                      Jawaban terakhir: <strong>{gartic.lastRevealedWord.toUpperCase()}</strong>
                    </span>
                  ) : (
                    <span>64 kata seru Bahasa Indonesia! Giliran menggambar otomatis.</span>
                  )}
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn-primary compact"
                  disabled={playersCount < 2}
                  onClick={() => {
                    soundManager.playUiPop();
                    onStartGartic();
                  }}
                >
                  {playersCount < 2 ? 'Butuh ≥ 2 Pemain' : '▶️ Mulai Ronde (60 dtk)'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className={`wb-canvas-wrap ${!canDraw ? 'readonly' : ''}`}>
          <canvas
            ref={canvasRef}
            width={WHITEBOARD_W}
            height={WHITEBOARD_H}
            className="wb-canvas"
            onPointerDown={(e) => {
              if (!canDraw) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drawingRef.current = true;
              const cell = getCellFromPointer(e);
              lastCellRef.current = cell;
              paintLine(cell.x, cell.y, cell.x, cell.y);
            }}
            onPointerMove={(e) => {
              if (!canDraw || !drawingRef.current) return;
              const cell = getCellFromPointer(e);
              const prev = lastCellRef.current ?? cell;
              lastCellRef.current = cell;
              paintLine(prev.x, prev.y, cell.x, cell.y);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
              lastCellRef.current = null;
              flushStroke();
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
              lastCellRef.current = null;
              flushStroke();
            }}
          />
          {!canDraw && (
            <div className="wb-readonly-badge">
              👀 Menonton {gartic?.drawerNickname} menggambar...
            </div>
          )}
        </div>

        {canDraw && (
          <div className="wb-toolbar">
            <div className="wb-palette">
              {WHITEBOARD_PALETTE.map((sw) => (
                <button
                  key={sw.code}
                  type="button"
                  className={`wb-swatch ${selectedColor === sw.code ? 'active' : ''}`}
                  style={{ backgroundColor: sw.hex }}
                  title={sw.name}
                  aria-label={sw.name}
                  onClick={() => setSelectedColor(sw.code)}
                >
                  {sw.code === '0' ? '✕' : ''}
                </button>
              ))}
            </div>
            <div className="wb-brush-group">
              <button
                type="button"
                className={`ui-btn compact ${brushSize === 1 ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setBrushSize(1)}
              >
                1px
              </button>
              <button
                type="button"
                className={`ui-btn compact ${brushSize === 2 ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                onClick={() => setBrushSize(2)}
              >
                2px
              </button>
            </div>
          </div>
        )}

        {/* Kotak Tebak & Feed Tebakan khusus mode Tebak Gambar */}
        {wbTab === 'gartic' && (
          <div className="gartic-guess-panel">
            <div ref={feedRef} className="gartic-feed">
              {(!gartic || gartic.feed.length === 0) ? (
                <div className="gartic-feed-empty">
                  Belum ada tebakan. Tekan Mulai Ronde lalu tebak di sini atau lewat Mini Chat!
                </div>
              ) : (
                gartic.feed.map((f) => (
                  <div
                    key={f.id}
                    className={`gartic-feed-item ${f.correct ? 'correct' : ''} ${f.system ? 'system' : ''}`}
                  >
                    {f.correct || f.system ? (
                      <span>{f.text}</span>
                    ) : (
                      <>
                        <strong>{f.nickname}:</strong> <span>{f.text}</span>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>

            {isGarticActive && !isDrawer && (
              <form className="gartic-guess-form" onSubmit={handleGuessSubmit}>
                <input
                  type="text"
                  className="ui-input"
                  value={guessText}
                  disabled={alreadyGuessed}
                  maxLength={50}
                  onChange={(e) => setGuessText(e.target.value)}
                  placeholder={
                    alreadyGuessed
                      ? '✅ Kamu sudah berhasil menebak!'
                      : 'Ketik tebakan kata di sini...'
                  }
                />
                <button
                  type="submit"
                  className="ui-btn ui-btn-primary compact"
                  disabled={alreadyGuessed || !guessText.trim()}
                >
                  Tebak!
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 5. MODAL PAPAN MADING (STICKY NOTES PERMANEN MAKS 16 CATATAN)
// =========================================================================
interface MadingModalProps {
  notes: MadingNote[];
  selfSlot: SlotId;
  onAddNote: (text: string, color: MadingColor) => void;
  onDeleteNote: (noteId: string) => void;
  onClose: () => void;
}

const MADING_COLORS: Array<{ id: MadingColor; hex: string; label: string }> = [
  { id: 'yellow', hex: '#fef08a', label: 'Kuning' },
  { id: 'pink', hex: '#fbcfe8', label: 'Pink' },
  { id: 'blue', hex: '#bae6fd', label: 'Biru' },
  { id: 'green', hex: '#bbf7d0', label: 'Hijau' },
  { id: 'lavender', hex: '#e9d5ff', label: 'Ungu' },
];

export function MadingModal({
  notes,
  selfSlot,
  onAddNote,
  onDeleteNote,
  onClose,
}: MadingModalProps) {
  const [text, setText] = useState('');
  const [color, setColor] = useState<MadingColor>('yellow');
  const isAdmin = selfSlot === 'ilkom_1';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || notes.length >= 16) return;
    soundManager.playUiPop();
    onAddNote(cleaned, color);
    setText('');
  };

  return (
    <ModalShell
      title={`📌 Papan Mading (${notes.length}/16)`}
      subtitle="Tempel catatan, pengumuman mabar, atau pesan manis permanen di dinding Ruang Tengah"
      ariaLabel="Papan Mading Sticky Notes"
      maxWidth={640}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <form className="mading-form" onSubmit={submit}>
        <input
          type="text"
          className="ui-input"
          value={text}
          maxLength={140}
          placeholder={
            notes.length >= 16
              ? 'Mading penuh (16/16), hapus catatan lama dulu...'
              : 'Tulis catatan singkat untuk penghuni (maks 140 huruf)...'
          }
          disabled={notes.length >= 16}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mading-form-row">
          <div className="mading-color-picker">
            {MADING_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`mading-color-dot ${color === c.id ? 'active' : ''}`}
                style={{ backgroundColor: c.hex }}
                title={c.label}
                onClick={() => setColor(c.id)}
              />
            ))}
          </div>
          <button
            type="submit"
            className="ui-btn ui-btn-primary compact"
            disabled={!text.trim() || notes.length >= 16}
          >
            📌 Tempel Catatan
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <div className="coliving-empty-note">
          Papan Mading masih kosong. Jadilah yang pertama menempel sticky note di sini!
        </div>
      ) : (
        <div className="mading-grid">
          {notes.map((n) => {
            const canDelete = n.authorSlot === selfSlot || isAdmin;
            return (
              <article key={n.id} className={`mading-note color-${n.color}`}>
                <div className="mading-note-pin" />
                <p className="mading-note-text">{n.text}</p>
                <div className="mading-note-meta">
                  <span>
                    {n.authorNickname} • Hari {n.gameDay}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      className="mading-del-btn"
                      title="Hapus catatan"
                      onClick={() => {
                        soundManager.playUiPop();
                        onDeleteNote(n.id);
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 6. MODAL SPIN THE WHEEL (MEJA KOPI — SINKRON MULTIPLAYER + SFX)
// =========================================================================
interface SpinWheelModalProps {
  wheel: SpinWheelState;
  onSpin: () => void;
  onUpdateOptions: (options: string[]) => void;
  onClose: () => void;
}

const WHEEL_SEG_COLORS = [
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
  '#f97316',
  '#6366f1',
  '#14b8a6',
  '#e11d48',
];

export function SpinWheelModal({
  wheel,
  onSpin,
  onUpdateOptions,
  onClose,
}: SpinWheelModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [newOpt, setNewOpt] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);
  const [showWinner, setShowWinner] = useState(false);
  const lastSegIdxRef = useRef(-1);
  const winPlayedForSpinRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;

    const renderWheel = () => {
      const now = Date.now();
      const opts = wheel.options.length >= 2 ? wheel.options : ['A', 'B'];
      const count = opts.length;
      const segRad = (Math.PI * 2) / count;

      let angleDeg = wheel.targetAngleDeg % 360;
      let spinningNow = false;
      if (wheel.spinning && wheel.spinStartedAt > 0) {
        const elapsed = now - wheel.spinStartedAt;
        if (elapsed < 4000) {
          spinningNow = true;
          const t = Math.max(0, Math.min(1, elapsed / 4000));
          const easeOut = 1 - Math.pow(1 - t, 3);
          angleDeg = wheel.targetAngleDeg * easeOut;

          // Tick SFX setiap batas segmen melewati jarum atas!
          const curSeg = Math.floor((angleDeg % 360) / (360 / count));
          if (curSeg !== lastSegIdxRef.current) {
            lastSegIdxRef.current = curSeg;
            soundManager.playWheelTick();
          }
        } else {
          angleDeg = wheel.targetAngleDeg % 360;
          if (winPlayedForSpinRef.current !== wheel.spinStartedAt) {
            winPlayedForSpinRef.current = wheel.spinStartedAt;
            soundManager.playWheelWin();
          }
        }
      }
      setIsAnimating(spinningNow);
      setShowWinner(!spinningNow && Boolean(wheel.lastWinner));

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(cx, cy) - 10;

      ctx.clearRect(0, 0, w, h);

      // Roda
      const baseRad = (angleDeg * Math.PI) / 180;
      for (let i = 0; i < count; i++) {
        const a0 = baseRad + i * segRad;
        const a1 = a0 + segRad;
        ctx.fillStyle = WHEEL_SEG_COLORS[i % WHEEL_SEG_COLORS.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1b1624';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label segmen
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a0 + segRad / 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const label = opts[i].length > 13 ? `${opts[i].slice(0, 12)}…` : opts[i];
        ctx.fillText(label, r - 10, 0);
        ctx.restore();
      }

      // Ring luar & hub tengah
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#1b1624';
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      // Jarum penunjuk merah di atas (270 deg)
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r + 10);
      ctx.lineTo(cx - 8, cy - r - 6);
      ctx.lineTo(cx + 8, cy - r - 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1b1624';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (spinningNow) {
        raf = requestAnimationFrame(renderWheel);
      }
    };

    renderWheel();
    return () => cancelAnimationFrame(raf);
  }, [wheel]);

  const addOption = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newOpt.trim().slice(0, 28);
    if (!cleaned || wheel.options.length >= 12) return;
    onUpdateOptions([...wheel.options, cleaned]);
    setNewOpt('');
  };

  return (
    <ModalShell
      title="🎡 Spin the Wheel — Meja Kopi"
      subtitle="Bingung mau mabar apa atau cari dare? Putar bareng, hasilnya sinkron ke semua pemain!"
      ariaLabel="Spin the Wheel"
      maxWidth={640}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="ui-btn ui-btn-primary"
            disabled={isAnimating || wheel.options.length < 2}
            onClick={() => onSpin()}
          >
            {isAnimating ? '🎡 Berputar...' : '🎡 Putar Roda!'}
          </button>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      <div className="wheel-modal-grid">
        <div className="wheel-canvas-col">
          <canvas ref={canvasRef} width={210} height={210} className="wheel-canvas" />
          {showWinner && wheel.lastWinner && (
            <div className="wheel-winner-pill">
              🎉 <strong>{wheel.lastWinner}</strong>
              {wheel.spunBy && <small>Diputar oleh {wheel.spunBy}</small>}
            </div>
          )}
        </div>

        <div className="wheel-options-col">
          <form className="wheel-add-form" onSubmit={addOption}>
            <input
              type="text"
              className="ui-input"
              value={newOpt}
              maxLength={28}
              placeholder="Tambah pilihan (maks 12)..."
              disabled={wheel.options.length >= 12 || isAnimating}
              onChange={(e) => setNewOpt(e.target.value)}
            />
            <button
              type="submit"
              className="ui-btn ui-btn-secondary compact"
              disabled={!newOpt.trim() || wheel.options.length >= 12 || isAnimating}
            >
              + Tambah
            </button>
          </form>

          <div className="wheel-option-list">
            {wheel.options.map((opt, idx) => (
              <div key={`${opt}_${idx}`} className="wheel-option-item">
                <span
                  className="wheel-opt-dot"
                  style={{ backgroundColor: WHEEL_SEG_COLORS[idx % WHEEL_SEG_COLORS.length] }}
                />
                <span className="wheel-opt-label">{opt}</span>
                {wheel.options.length > 2 && (
                  <button
                    type="button"
                    className="mading-del-btn"
                    disabled={isAnimating}
                    title="Hapus pilihan"
                    onClick={() =>
                      onUpdateOptions(wheel.options.filter((_, i) => i !== idx))
                    }
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 7. MODAL HASIL MODE FOTO (📸 DOWNLOAD PNG + SALIN + PAJANG DI BINGKAI)
// =========================================================================
async function prepareUploadablePhotoDataUrl(dataUrl: string): Promise<string> {
  // Jika ukuran PNG sudah ringan (<= 480 KB base64), kirim PNG lossless langsung!
  if (dataUrl.length <= 480_000) return dataUrl;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = dataUrl;
    });
    const w = img.naturalWidth || 960;
    const h = img.naturalHeight || 540;

    // Coba PNG 640px tajam dulu (sering cukup ringan di siang hari)
    const c1 = document.createElement('canvas');
    const s1 = w > 640 ? 640 / w : 1;
    c1.width = Math.max(320, Math.round(w * s1));
    c1.height = Math.max(180, Math.round(h * s1));
    const ctx1 = c1.getContext('2d');
    if (ctx1) {
      ctx1.imageSmoothingEnabled = false;
      ctx1.drawImage(img, 0, 0, c1.width, c1.height);
      const smallerPng = c1.toDataURL('image/png');
      if (smallerPng.length <= 480_000) return smallerPng;
    }

    // Jika malam hari (lightmap radial gradasi halus membuat PNG besar), pakai JPEG kualitas tinggi 94% di resolusi penuh!
    const c2 = document.createElement('canvas');
    c2.width = w;
    c2.height = h;
    const ctx2 = c2.getContext('2d');
    if (ctx2) {
      ctx2.imageSmoothingEnabled = false;
      ctx2.drawImage(img, 0, 0, w, h);
      const crispJpg = c2.toDataURL('image/jpeg', 0.94);
      if (crispJpg.length <= 480_000) return crispJpg;
      return c2.toDataURL('image/jpeg', 0.85);
    }
  } catch {
    // fallback ke dataUrl asli
  }
  return dataUrl;
}

async function uploadPhotoForExternalSave(
  dataUrl: string,
  runMode: AppRunMode,
  takenBy: string,
  gameDay: number
): Promise<{ ok: true; pageUrl: string; downloadUrl: string } | { ok: false; error: string }> {
  const prepared = await prepareUploadablePhotoDataUrl(dataUrl);
  const endpoint = runMode === 'discord' ? '/.proxy/api/photos' : '/api/photos';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataUrl: prepared, takenBy, gameDay }),
  });
  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody?.error) errMsg = `${errMsg}: ${errBody.error}`;
    } catch {
      // ignore
    }
    return { ok: false, error: errMsg };
  }
  const data = (await res.json()) as { pageUrl?: string; downloadUrl?: string };
  if (!data.pageUrl || !data.downloadUrl) {
    return { ok: false, error: 'Respons server tidak berisi link foto.' };
  }
  return { ok: true, pageUrl: data.pageUrl, downloadUrl: data.downloadUrl };
}

async function copyImageDataUrlToClipboard(dataUrl: string): Promise<boolean> {
  try {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    // ClipboardItem umumnya mewajibkan image/png
    let pngBlob = blob;
    if (blob.type !== 'image/png') {
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      const ctx = c.getContext('2d');
      if (!ctx) return false;
      ctx.drawImage(bmp, 0, 0);
      const converted = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'));
      if (!converted) return false;
      pngBlob = converted;
    }
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
  }
}

interface PhotoPreviewModalProps {
  fullPng: string;
  thumbJpeg: string;
  gameDay: number;
  runMode: AppRunMode;
  takenBy: string;
  onOpenExternalLink?: (url: string) => Promise<boolean>;
  onNotify?: (text: string) => void;
  onFramePhoto: (thumbJpeg: string) => void;
  onClose: () => void;
}

export function PhotoPreviewModal({
  fullPng,
  thumbJpeg,
  gameDay,
  runMode,
  takenBy,
  onOpenExternalLink,
  onNotify,
  onFramePhoto,
  onClose,
}: PhotoPreviewModalProps) {
  const [framed, setFramed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedPageUrl, setSavedPageUrl] = useState<string | null>(null);
  const [saveHint, setSaveHint] = useState<string | null>(null);

  const handleDownload = async () => {
    soundManager.playUiPop();
    if (runMode !== 'discord') {
      const a = document.createElement('a');
      a.href = fullPng;
      a.download = `apartemen-hari-${gameDay}-${Date.now().toString(36)}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setSaveHint('✅ Foto terunduh ke folder Downloads perangkatmu!');
      onNotify?.('⬇️ Foto berhasil diunduh ke Downloads!');
      return;
    }

    // Di dalam Discord Activity (iframe sandbox memblokir <a download>), unggah sebentar lalu buka di Browser via Discord SDK!
    setSaving(true);
    setSaveHint(null);
    try {
      let pageUrl = savedPageUrl;
      if (!pageUrl) {
        const uploaded = await uploadPhotoForExternalSave(fullPng, runMode, takenBy, gameDay);
        if (!uploaded.ok) {
          setSaveHint(`⚠️ Gagal menyiapkan link foto (${uploaded.error}). Coba tombol 📋 Salin Foto atau 🖼️ Pajang di Bingkai.`);
          return;
        }
        pageUrl = uploaded.pageUrl;
        setSavedPageUrl(pageUrl);
      }

      if (onOpenExternalLink) {
        const opened = await onOpenExternalLink(pageUrl);
        if (opened) {
          setSaveHint('✅ Halaman simpan foto dibuka di browser! Klik Download PNG (atau tahan gambar di HP → Simpan ke Galeri).');
          onNotify?.('🌐 Halaman download foto dibuka di browser!');
          return;
        }
      }
      setSaveHint('🔗 Salin link di bawah lalu buka di Chrome/Safari untuk download PNG!');
    } catch {
      setSaveHint('⚠️ Gagal menyiapkan foto. Coba tombol 📋 Salin Foto atau 🖼️ Pajang di Bingkai.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyImage = async () => {
    soundManager.playUiPop();
    const ok = await copyImageDataUrlToClipboard(fullPng);
    if (ok) {
      setCopiedImg(true);
      setSaveHint('✅ Foto tersalin ke clipboard! Langsung Ctrl+V di chat Discord!');
      onNotify?.('📋 Foto tersalin! Tinggal Ctrl+V di chat Discord.');
      window.setTimeout(() => setCopiedImg(false), 2400);
    } else {
      setSaveHint('💡 Browser/Discord HP belum mendukung salin gambar langsung — klik ⬇️ Download PNG di sebelah!');
    }
  };

  return (
    <ModalShell
      title="📸 Hasil Jepretan Mode Foto"
      subtitle={
        runMode === 'discord'
          ? 'Klik Download PNG untuk membuka di browser & simpan ke Galeri/Downloads, atau pajang di Bingkai!'
          : 'Foto bersih tanpa HUD — simpan ke perangkat atau pajang di Bingkai Ruang Tengah!'
      }
      ariaLabel="Hasil Mode Foto"
      maxWidth={580}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="ui-btn ui-btn-secondary"
            disabled={saving}
            onClick={() => void handleDownload()}
          >
            {saving ? '⏳ Menyiapkan...' : '⬇️ Download PNG'}
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-ghost compact"
            onClick={() => void handleCopyImage()}
          >
            {copiedImg ? '✅ Tersalin!' : '📋 Salin Foto'}
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-primary"
            disabled={framed}
            onClick={() => {
              soundManager.playUiPop();
              onFramePhoto(thumbJpeg);
              setFramed(true);
            }}
          >
            {framed ? '✅ Dipajang!' : '🖼️ Pajang di Bingkai'}
          </button>
        </>
      }
    >
      <div className="photo-preview-frame">
        <img src={fullPng} alt="Hasil Mode Foto" className="photo-preview-img" />
      </div>
      {saveHint && (
        <p style={{ margin: '10px 0 0', fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>
          {saveHint}
        </p>
      )}
      {savedPageUrl && (
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(15, 12, 24, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            borderRadius: 8,
            padding: '6px 10px',
          }}
        >
          <small
            style={{
              flex: 1,
              fontSize: 11,
              color: '#93c5fd',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {savedPageUrl}
          </small>
          <button
            type="button"
            className="ui-btn ui-btn-ghost compact tiny-btn"
            onClick={() => {
              navigator.clipboard?.writeText(savedPageUrl).catch(() => {});
              setCopiedLink(true);
              window.setTimeout(() => setCopiedLink(false), 1800);
            }}
          >
            {copiedLink ? '✓ Tersalin' : '📋 Salin Link'}
          </button>
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 8. MODAL LIHAT BINGKAI FOTO RUANG TENGAH
// =========================================================================
interface FramedPhotoModalProps {
  framedPhoto: FramedPhotoState | null;
  runMode: AppRunMode;
  onOpenExternalLink?: (url: string) => Promise<boolean>;
  onNotify?: (text: string) => void;
  onTakePhoto: () => void;
  onClose: () => void;
}

export function FramedPhotoModal({
  framedPhoto,
  runMode,
  onOpenExternalLink,
  onNotify,
  onTakePhoto,
  onClose,
}: FramedPhotoModalProps) {
  const [saving, setSaving] = useState(false);

  const handleSaveFramed = async () => {
    if (!framedPhoto) return;
    soundManager.playUiPop();
    if (runMode !== 'discord') {
      const a = document.createElement('a');
      a.href = framedPhoto.dataUrl;
      a.download = `bingkai-apartemen-hari-${framedPhoto.gameDay}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onNotify?.('⬇️ Foto bingkai berhasil diunduh!');
      return;
    }
    setSaving(true);
    try {
      const uploaded = await uploadPhotoForExternalSave(
        framedPhoto.dataUrl,
        runMode,
        framedPhoto.takenBy,
        framedPhoto.gameDay
      );
      if (uploaded.ok && onOpenExternalLink) {
        await onOpenExternalLink(uploaded.pageUrl);
        onNotify?.('🌐 Foto bingkai dibuka di browser untuk disimpan!');
      } else {
        onNotify?.(`⚠️ Gagal membuka link unduhan foto (${uploaded.ok ? 'link diblokir' : uploaded.error}).`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="🖼️ Bingkai Foto Ruang Tengah"
      subtitle={
        framedPhoto
          ? `Dipotret oleh ${framedPhoto.takenBy} • Hari ${framedPhoto.gameDay}`
          : 'Belum ada foto dipajang — klik tombol 📸 Mode Foto untuk mengabadikan momen!'
      }
      ariaLabel="Bingkai Foto Ruang Tengah"
      maxWidth={540}
      onClose={onClose}
      footer={
        <>
          {framedPhoto && (
            <button
              type="button"
              className="ui-btn ui-btn-secondary"
              disabled={saving}
              onClick={() => void handleSaveFramed()}
            >
              {saving ? '⏳ Menyiapkan...' : '⬇️ Simpan Foto'}
            </button>
          )}
          <button
            type="button"
            className="ui-btn ui-btn-primary"
            onClick={() => {
              onClose();
              onTakePhoto();
            }}
          >
            📸 Ambil Foto Baru
          </button>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      {framedPhoto ? (
        <div className="photo-preview-frame">
          <img
            src={framedPhoto.dataUrl}
            alt={`Foto oleh ${framedPhoto.takenBy}`}
            className="photo-preview-img"
          />
        </div>
      ) : (
        <div className="coliving-empty-note">
          Bingkai ini masih menampilkan lukisan senja bawaan. Gunakan tombol <strong>📸</strong> di
          dock untuk memotret momen bersama teman lalu klik <strong>Pajang di Bingkai</strong>!
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 9. MODAL SUIT (BATU - GUNTING - KERTAS) 3 DETIK COUNTDOWN
// =========================================================================
interface RpsMatchModalProps {
  match: RpsActiveMatch;
  onPick: (matchId: string, choice: RpsChoice) => void;
  onTimeout: (matchId: string) => void;
  onClose: () => void;
}

export function RpsMatchModal({ match, onPick, onTimeout, onClose }: RpsMatchModalProps) {
  const [picked, setPicked] = useState<RpsChoice | null>(null);
  const [remMs, setRemMs] = useState(() => Math.max(0, match.endsAt - Date.now()));
  const timedOutRef = useRef(false);
  const lastSecRef = useRef(4);

  useEffect(() => {
    const iv = window.setInterval(() => {
      const rem = Math.max(0, match.endsAt - Date.now());
      setRemMs(rem);
      const sec = Math.ceil(rem / 1000);
      if (sec !== lastSecRef.current && sec > 0) {
        lastSecRef.current = sec;
        soundManager.playRpsTick();
      }
      if (rem <= 0 && !timedOutRef.current) {
        timedOutRef.current = true;
        onTimeout(match.matchId);
      }
    }, 100);
    return () => window.clearInterval(iv);
  }, [match.endsAt, match.matchId, onTimeout]);

  const secDisplay = Math.max(1, Math.ceil(remMs / 1000));

  const choose = (c: RpsChoice) => {
    if (picked) return;
    setPicked(c);
    soundManager.playUiPop();
    onPick(match.matchId, c);
  };

  return (
    <ModalShell
      title={`✊✌️🖐️ Suit vs ${match.opponentNickname}`}
      subtitle="Pilih cepat dalam 3 detik! Pemenang mendapat +10 EXP."
      ariaLabel="Duel Suit Batu Gunting Kertas"
      maxWidth={420}
      onClose={onClose}
    >
      <div className="rps-countdown-box">
        <div className="rps-timer-num">{remMs > 0 ? secDisplay : '⚡'}</div>
        <div className="rps-timer-label">
          {picked ? 'Pilihan terkunci! Menunggu lawan...' : 'Tentukan pilihanmu!'}
        </div>
      </div>

      <div className="rps-choice-grid">
        {(
          [
            { id: 'rock', icon: '✊', label: 'Batu' },
            { id: 'scissors', icon: '✌️', label: 'Gunting' },
            { id: 'paper', icon: '🖐️', label: 'Kertas' },
          ] as const
        ).map((c) => (
          <button
            key={c.id}
            type="button"
            className={`rps-choice-btn ${picked === c.id ? 'selected' : ''}`}
            disabled={Boolean(picked)}
            onClick={() => choose(c.id)}
          >
            <span className="rps-choice-icon">{c.icon}</span>
            <span>{c.label}</span>
          </button>
        ))}
      </div>
    </ModalShell>
  );
}
