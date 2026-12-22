import { useEffect, useRef, useState } from 'react';
import {
  NIGHT_MARKET_SNACKS,
  NIGHT_MARKET_TOYS,
} from '../config/roomLayout';
import { soundManager } from '../engine/soundManager';
import type { RingTossResultEvent } from '../services/socket';
import type {
  InventoryItem,
  NightMarketSnackId,
  NightMarketToyId,
} from '../types';
import { PixelItemIcon } from './CoLivingModals';
import { ModalShell } from './ModalShell';

// =========================================================================
// 1. GEROBAK JAJANAN PASAR MALAM (SATE AYAM, MARTABAK MANIS, JAGUNG KEJU)
// =========================================================================
interface NightMarketSnacksModalProps {
  coins: number;
  inventory: InventoryItem[];
  onBuySnack: (itemId: NightMarketSnackId) => void;
  onClose: () => void;
}

export function NightMarketSnacksModal({
  coins,
  inventory,
  onBuySnack,
  onClose,
}: NightMarketSnacksModalProps) {
  return (
    <ModalShell
      title="🍢 Gerobak Jajanan Pasar Malam"
      subtitle={
        <>
          Masuk Tas Pribadi • Bisa dimakan, disuapkan ke teman, atau ditaruh di Meja Makan! Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Gerobak Jajanan Pasar Malam"
      maxWidth={560}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <div className="shop-card-grid">
        {NIGHT_MARKET_SNACKS.map((item) => {
          const inBag = inventory.find((it) => it.itemId === item.id)?.qty ?? 0;
          const canAfford = coins >= item.price;
          return (
            <div key={item.id} className="shop-item-card">
              <div className="shop-item-head">
                <PixelItemIcon itemId={item.id} size={34} />
                <div className="shop-item-meta">
                  <strong>{item.name}</strong>
                  <small>
                    🍗 +{item.hungerRestore} Lapar • Tas: x{inBag}
                  </small>
                </div>
              </div>
              <p className="shop-item-desc">{item.desc}</p>
              <button
                type="button"
                disabled={!canAfford}
                className={`ui-btn compact full-width ${canAfford ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                onClick={() => {
                  soundManager.playCoinClink();
                  onBuySnack(item.id);
                }}
              >
                {canAfford ? `🛒 Beli (${item.price} 🪙)` : `🔒 Kurang Koin (${item.price} 🪙)`}
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 2. PENJUAL KEMBANG API & LENTERA TERBANG
// =========================================================================
interface FireworksShopModalProps {
  coins: number;
  inventory: InventoryItem[];
  onBuyToy: (itemId: NightMarketToyId) => void;
  onClose: () => void;
}

export function FireworksShopModal({
  coins,
  inventory,
  onBuyToy,
  onClose,
}: FireworksShopModalProps) {
  return (
    <ModalShell
      title="🎆 Penjual Kembang Api & Lentera"
      subtitle={
        <>
          Pakai dari 🎒 Tas di area outdoor mana pun (sinkron ke semua teman)! Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Penjual Kembang Api dan Lentera Terbang"
      maxWidth={540}
      onClose={onClose}
      footer={
        <>
          <span className="modal-footer-hint">Buka 🎒 Tas lalu klik Nyalakan / Lepaskan di luar ruangan</span>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      <div className="shop-card-grid">
        {NIGHT_MARKET_TOYS.map((item) => {
          const inBag = inventory.find((it) => it.itemId === item.id)?.qty ?? 0;
          const canAfford = coins >= item.price;
          return (
            <div key={item.id} className="shop-item-card">
              <div className="shop-item-head">
                <PixelItemIcon itemId={item.id} size={34} />
                <div className="shop-item-meta">
                  <strong>{item.name}</strong>
                  <small>Di tasmu: x{inBag}</small>
                </div>
              </div>
              <p className="shop-item-desc">{item.desc}</p>
              <button
                type="button"
                disabled={!canAfford}
                className={`ui-btn compact full-width ${canAfford ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                onClick={() => {
                  soundManager.playCoinClink();
                  onBuyToy(item.id);
                }}
              >
                {canAfford ? `🛒 Beli (${item.price} 🪙)` : `🔒 Kurang Koin (${item.price} 🪙)`}
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 3. STAND LEMPAR GELANG (RING TOSS MINI-GAME — 15 🪙)
// =========================================================================
interface RingTossModalProps {
  coins: number;
  sessionId: string | null;
  lastResult: RingTossResultEvent | null;
  onStartRingToss: () => void;
  onThrowRingToss: (sessionId: string, accuracy: number) => void;
  onClose: () => void;
}

export function RingTossModal({
  coins,
  sessionId,
  lastResult,
  onStartRingToss,
  onThrowRingToss,
  onClose,
}: RingTossModalProps) {
  const [phase, setPhase] = useState<'idle' | 'aiming' | 'throwing'>('idle');
  const [needlePos, setNeedlePos] = useState(50);
  const needlePosRef = useRef(50);
  const needleDirRef = useRef(1);

  useEffect(() => {
    if (sessionId) {
      setPhase('aiming');
      needlePosRef.current = 12;
      needleDirRef.current = 1;
      setNeedlePos(12);
    }
  }, [sessionId]);

  useEffect(() => {
    if (phase !== 'aiming') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = needlePosRef.current + needleDirRef.current * 108 * dt;
      if (next >= 96) {
        next = 96;
        needleDirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        needleDirRef.current = 1;
      }
      needlePosRef.current = next;
      setNeedlePos(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const handleThrow = () => {
    if (phase !== 'aiming' || !sessionId) return;
    setPhase('throwing');
    soundManager.playRingTossThrow();
    const acc = Math.max(0, Math.min(1, 1 - Math.abs(needlePosRef.current - 50) / 50));
    window.setTimeout(() => {
      onThrowRingToss(sessionId, Math.round(acc * 1000) / 1000);
      setPhase('idle');
    }, 440);
  };

  useEffect(() => {
    if (phase !== 'aiming') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleThrow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const canPlay = coins >= 15 && phase === 'idle';

  return (
    <ModalShell
      title="🎯 Stand Lempar Gelang (Ring Toss)"
      subtitle={
        <>
          Biaya <strong>15 🪙</strong> per lempar • Hentikan gelang tepat di tengah botol! Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Mini-Game Lempar Gelang Pasar Malam"
      maxWidth={500}
      hideClose={phase === 'throwing'}
      onClose={onClose}
      footer={
        <button
          type="button"
          className="ui-btn ui-btn-secondary"
          disabled={phase === 'throwing'}
          onClick={onClose}
        >
          Tutup
        </button>
      }
    >
      <div className="ringtoss-stage">
        <div className="ringtoss-bottles">
          <div className="ringtoss-bottle side">🍾</div>
          <div className={`ringtoss-bottle center ${phase === 'throwing' ? 'pulse' : ''}`}>🏆</div>
          <div className="ringtoss-bottle side">🍾</div>
        </div>

        {/* Bar Target Akurasi (Emas Jackpot = 42..58%, Hijau Koin = 28..72%) */}
        <div className="ringtoss-gauge-wrap">
          <div className="ringtoss-gauge-track">
            <div className="ringtoss-zone near" />
            <div className="ringtoss-zone hit" />
            <div className="ringtoss-zone jackpot" />
            <div
              className={`ringtoss-needle ${phase === 'throwing' ? 'thrown' : ''}`}
              style={{ left: `${needlePos}%` }}
            >
              ⭕
            </div>
          </div>
          <div className="ringtoss-legend">
            <span className="lg-jackpot">⭐ Tengah: Boneka Eksklusif + 25 EXP</span>
            <span className="lg-hit">🪙 Hijau: +30 🪙 + 25 EXP</span>
            <span className="lg-near">✨ Dekat: +25 EXP</span>
          </div>
        </div>
      </div>

      {lastResult && phase === 'idle' && (
        <div
          className={`claw-result-banner ${
            lastResult.tier === 'miss' ? 'miss' : 'win'
          }`}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {lastResult.prizeId && <PixelItemIcon itemId={lastResult.prizeId} size={26} />}
          <span>
            {lastResult.tier === 'jackpot'
              ? `🎯 JACKPOT! Dapat ${lastResult.prizeName ?? 'Boneka Eksklusif'} + 25 EXP!`
              : lastResult.tier === 'prize'
                ? `🎯 Kena! Dapat +${lastResult.coinsWon} 🪙 + 25 EXP!`
                : lastResult.tier === 'exp'
                  ? '✨ Hampir tepat! Dapat bonus +25 EXP!'
                  : '😅 Gelangnya meleset tipis, coba lempar lagi!'}
          </span>
        </div>
      )}

      <div className="claw-controls-bar">
        {phase === 'idle' ? (
          <button
            type="button"
            disabled={!canPlay}
            className={`ui-btn full-width ${canPlay ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
            onClick={() => {
              soundManager.playCoinClink();
              onStartRingToss();
            }}
          >
            {canPlay ? '🎯 Main Lempar Gelang (15 🪙)' : '🔒 Koin Kurang (butuh 15 🪙)'}
          </button>
        ) : (
          <button
            type="button"
            disabled={phase === 'throwing'}
            className="ui-btn ui-btn-accent full-width"
            onClick={handleThrow}
          >
            {phase === 'throwing' ? '⭕ Melayang...' : '🎯 LEMPAR GELANG! (Space)'}
          </button>
        )}
      </div>
    </ModalShell>
  );
}
