import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DECOR_ANCHOR_LABELS,
  DECOR_CATALOG,
  ITEM_CATALOG,
  ITEM_SELL_PRICES,
  LEVEL_REWARDS_LIST,
  MINIMARKET_CATALOG,
  SHOP_DECOR_LIST,
  SLOTS,
} from '../config/roomLayout';
import { soundManager } from '../engine/soundManager';
import type {
  AquariumFishEntry,
  AquariumFishId,
  DecorAnchorId,
  DecorItemId,
  EconomyWorldState,
  GroceryIngredientId,
  InventoryItem,
  ItemId,
  RarePlushieId,
  ShopDecorId,
  SlotId,
} from '../types';
import { PixelItemIcon } from './CoLivingModals';
import { ModalShell } from './ModalShell';

const PRODUCE_SELL_ALL_SET = new Set<ItemId>([
  'tomat',
  'bayam',
  'jagung',
  'stroberi',
  'cabai',
  'telur',
  'ikan_nila',
  'ikan_mas',
  'udang',
  'ikan_tuna',
  'cumi_cumi',
  'kepiting_merah',
  'kerang_mutiara',
  'ikan_kristal',
  'axolotl_cahaya',
  'mutiara_gua',
  'jamur_hutan',
  'madu_liar',
  'daun_herbal',
  'buah_beri',
  'sepatu_bot',
]);

const RARE_PLUSHIE_IDS: RarePlushieId[] = [
  'plush_bebek',
  'plush_dino',
  'plush_panda',
  'plush_alien',
];

const ANCHOR_ORDER: DecorAnchorId[] = ['wall', 'corner_a', 'corner_b', 'rug', 'aquarium'];

// =========================================================================
// 1. KOTAK JUAL KAYU (SHIPPING BIN)
// =========================================================================
interface ShippingBinModalProps {
  inventory: InventoryItem[];
  coins: number;
  onSellItem: (itemId: ItemId, qty: number, all?: boolean) => void;
  onSellAllProduce: () => void;
  onClose: () => void;
}

export function ShippingBinModal({
  inventory,
  coins,
  onSellItem,
  onSellAllProduce,
  onClose,
}: ShippingBinModalProps) {
  const sellable = useMemo(
    () =>
      inventory.filter((it) => {
        const price = ITEM_SELL_PRICES[it.itemId];
        return typeof price === 'number' && price > 0;
      }),
    [inventory]
  );

  const produceTotalCoins = useMemo(() => {
    let sum = 0;
    for (const it of inventory) {
      if (PRODUCE_SELL_ALL_SET.has(it.itemId)) {
        sum += (ITEM_SELL_PRICES[it.itemId] ?? 0) * it.qty;
      }
    }
    return sum;
  }, [inventory]);

  return (
    <ModalShell
      title="📦 Kotak Jual (Shipping Bin)"
      subtitle={
        <>
          Jual panen, ikan, telur, atau masakan matang untuk Koin • Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Kotak Jual Barang"
      maxWidth={560}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            disabled={produceTotalCoins <= 0}
            className={`ui-btn compact ${produceTotalCoins > 0 ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
            onClick={() => {
              soundManager.playCoinClink();
              onSellAllProduce();
            }}
          >
            💰 Jual Semua Panen &amp; Ikan {produceTotalCoins > 0 ? `(+${produceTotalCoins} 🪙)` : ''}
          </button>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      {sellable.length === 0 ? (
        <div className="coliving-empty-note">
          Tasmu belum punya barang yang bisa dijual. Yuk panen di Kebun Bersama, mancing di Kolam
          Ikan, ambil telur Ayam, atau masak di Dapur dulu! 🌱🎣🍳
        </div>
      ) : (
        <div className="transfer-item-list">
          {sellable.map((entry) => {
            const meta = ITEM_CATALOG[entry.itemId];
            const unitPrice = ITEM_SELL_PRICES[entry.itemId] ?? 0;
            return (
              <div key={entry.itemId} className="transfer-row">
                <PixelItemIcon itemId={entry.itemId} size={28} />
                <div className="transfer-row-meta">
                  <strong>
                    {meta?.name ?? entry.itemId}{' '}
                    <span className="inv-meta-qty">x{entry.qty}</span>
                  </strong>
                  <small>
                    Harga satuan: <strong className="coin-accent">{unitPrice} 🪙</strong>
                    {entry.itemId === 'sepatu_bot' ? ' (lucu tapi laku! 😂)' : ''}
                  </small>
                </div>
                <div className="transfer-row-btns">
                  <button
                    type="button"
                    className="ui-btn ui-btn-primary compact tiny-btn"
                    onClick={() => {
                      soundManager.playCoinClink();
                      onSellItem(entry.itemId, 1, false);
                    }}
                  >
                    Jual 1 (+{unitPrice} 🪙)
                  </button>
                  {entry.qty > 1 && (
                    <button
                      type="button"
                      className="ui-btn ui-btn-secondary compact tiny-btn"
                      onClick={() => {
                        soundManager.playCoinClink();
                        onSellItem(entry.itemId, entry.qty, true);
                      }}
                    >
                      Semua (+{unitPrice * entry.qty} 🪙)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 2. TOKO DEKORASI KAMAR (KAFE COZY CORNER)
// =========================================================================
interface DecorShopModalProps {
  coins: number;
  ownedDecor: DecorItemId[];
  onBuyDecor: (decorId: ShopDecorId) => void;
  onClose: () => void;
}

export function DecorShopModal({
  coins,
  ownedDecor,
  onBuyDecor,
  onClose,
}: DecorShopModalProps) {
  return (
    <ModalShell
      title="☕ Kafe Cozy Corner — Toko Dekorasi"
      subtitle={
        <>
          Barista Kucing: &quot;Meow~ Hias kamarmu biar makin estetik!&quot; • Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Toko Dekorasi Kafe"
      maxWidth={620}
      onClose={onClose}
      footer={
        <>
          <span className="modal-footer-hint">Pasang lewat tombol 🛋️ Hias Kamar di kamarmu</span>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </>
      }
    >
      <div className="shop-card-grid">
        {SHOP_DECOR_LIST.map((item) => {
          const isOwned = ownedDecor.includes(item.id);
          const canAfford = coins >= item.price;
          const slotHint = item.allowedAnchors
            .map((a) => DECOR_ANCHOR_LABELS[a].label)
            .join(' / ');
          return (
            <div key={item.id} className={`shop-item-card ${isOwned ? 'owned' : ''}`}>
              <div className="shop-item-head">
                <span className="shop-emoji-badge">{item.icon}</span>
                <div className="shop-item-meta">
                  <strong>{item.name}</strong>
                  <small>{slotHint}</small>
                </div>
              </div>
              <p className="shop-item-desc">{item.desc}</p>
              <button
                type="button"
                disabled={isOwned || !canAfford}
                className={`ui-btn compact full-width ${
                  isOwned ? 'ui-btn-ghost' : canAfford ? 'ui-btn-primary' : 'ui-btn-ghost'
                }`}
                onClick={() => {
                  soundManager.playCoinClink();
                  onBuyDecor(item.id as ShopDecorId);
                }}
              >
                {isOwned
                  ? '✅ Sudah Dimiliki'
                  : canAfford
                    ? `🛒 Beli (${item.price} 🪙)`
                    : `🔒 Kurang Koin (${item.price} 🪙)`}
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 3. MODE HIAS KAMAR PRIBADI (5 ANCHOR TETAP + BONEKA MESIN CAPIT)
// =========================================================================
interface RoomDecorModalProps {
  slotId: SlotId;
  economy: EconomyWorldState;
  inventory: InventoryItem[];
  onSetDecor: (anchorId: DecorAnchorId, decorId: DecorItemId | null) => void;
  onOpenAquarium: () => void;
  onClose: () => void;
}

export function RoomDecorModal({
  slotId,
  economy,
  inventory,
  onSetDecor,
  onOpenAquarium,
  onClose,
}: RoomDecorModalProps) {
  const slotMeta = SLOTS[slotId] ?? SLOTS.ilkom_1;
  const ownedList = economy.ownedDecor[slotId] ?? [];
  const equippedMap = economy.roomDecor[slotId] ?? {};

  // Gabungkan dekorasi yang sudah dibeli + boneka langka Mesin Capit & Pasar Malam + Toples Kunang-Kunang!
  const availableDecorSet = useMemo(() => {
    const s = new Set<DecorItemId>(ownedList);
    for (const it of inventory) {
      if (
        ((RARE_PLUSHIE_IDS as ItemId[]).includes(it.itemId) ||
          it.itemId === 'toples_kunang' ||
          it.itemId === 'plush_lampion' ||
          it.itemId === 'plush_kucing_emas') &&
        it.qty > 0
      ) {
        s.add(it.itemId as DecorItemId);
      }
    }
    return s;
  }, [ownedList, inventory]);

  const hasAquariumInstalled = equippedMap.aquarium === 'akuarium';

  return (
    <ModalShell
      title={`🛋️ Hias ${slotMeta.roomName}`}
      subtitle="Terlihat oleh semua teman yang berkunjung & tersimpan permanen!"
      ariaLabel="Hias Kamar Pribadi"
      maxWidth={620}
      onClose={onClose}
      footer={
        <>
          {hasAquariumInstalled && (
            <button
              type="button"
              className="ui-btn ui-btn-accent compact"
              onClick={onOpenAquarium}
            >
              🐠 Kelola Ikan Akuarium
            </button>
          )}
          <button type="button" className="ui-btn ui-btn-primary" onClick={onClose}>
            ✓ Selesai
          </button>
        </>
      }
    >
      <div className="decor-anchor-stack">
        {ANCHOR_ORDER.map((anchorId) => {
          const anchorInfo = DECOR_ANCHOR_LABELS[anchorId];
          const currentId = equippedMap[anchorId] ?? null;
          const currentMeta = currentId ? DECOR_CATALOG[currentId] : null;
          const candidates = (Object.keys(DECOR_CATALOG) as DecorItemId[]).filter(
            (id) =>
              DECOR_CATALOG[id].allowedAnchors.includes(anchorId) && availableDecorSet.has(id)
          );

          return (
            <div key={anchorId} className="decor-anchor-row">
              <div className="decor-anchor-head">
                <div className="decor-anchor-title">
                  <span>{anchorInfo.icon}</span>
                  <strong>{anchorInfo.label}</strong>
                </div>
                <span className="decor-current-tag">
                  {currentMeta ? `${currentMeta.icon} ${currentMeta.name}` : 'Kosong'}
                </span>
              </div>

              {candidates.length === 0 ? (
                <div className="decor-empty-hint">
                  Belum punya item untuk slot ini. Beli di <strong>Kafe Cozy Corner</strong>
                  {anchorId === 'corner_a' || anchorId === 'corner_b'
                    ? ', main Mesin Capit / Lempar Gelang Pasar Malam, atau tangkap Kunang-Kunang di Hutan malam!'
                    : '!'}
                </div>
              ) : (
                <div className="decor-chip-wrap">
                  {currentId && (
                    <button
                      type="button"
                      className="ui-btn compact tiny-btn ui-btn-ghost"
                      onClick={() => {
                        soundManager.playDecorPlace();
                        onSetDecor(anchorId, null);
                      }}
                    >
                      ✕ Lepas
                    </button>
                  )}
                  {candidates.map((decId) => {
                    const meta = DECOR_CATALOG[decId];
                    const active = currentId === decId;
                    return (
                      <button
                        key={decId}
                        type="button"
                        className={`ui-btn compact tiny-btn ${active ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
                        onClick={() => {
                          soundManager.playDecorPlace();
                          onSetDecor(anchorId, decId);
                        }}
                      >
                        {meta.icon} {meta.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 4. AKUARIUM MINI KAMAR (LIVE SWIMMING PREVIEW + KELOLA IKAN)
// =========================================================================
interface AquariumModalProps {
  ownerSlot: SlotId;
  isOwner: boolean;
  fishes: AquariumFishEntry[];
  inventory: InventoryItem[];
  onAddFish: (fishItemId: AquariumFishId) => void;
  onRemoveFish: (fishUid: string) => void;
  onClose: () => void;
}

const AQUARIUM_FISH_IDS: AquariumFishId[] = [
  'ikan_nila',
  'ikan_mas',
  'udang',
  'ikan_tuna',
  'cumi_cumi',
  'kepiting_merah',
  'kerang_mutiara',
  'ikan_kristal',
  'axolotl_cahaya',
  'mutiara_gua',
];

export function AquariumModal({
  ownerSlot,
  isOwner,
  fishes,
  inventory,
  onAddFish,
  onRemoveFish,
  onClose,
}: AquariumModalProps) {
  const slotMeta = SLOTS[ownerSlot] ?? SLOTS.ilkom_1;
  const bagFish = AQUARIUM_FISH_IDS.map((id) => ({
    id,
    qty: inventory.find((it) => it.itemId === id)?.qty ?? 0,
    meta: ITEM_CATALOG[id],
  }));

  return (
    <ModalShell
      title={`🐠 Akuarium Mini — ${slotMeta.roomName}`}
      subtitle={
        isOwner
          ? `Pelihara maks 3 ikan tangkapanmu (${fishes.length}/3 terisi)`
          : `Koleksi ikan hias milik ${slotMeta.name} (${fishes.length}/3 ekor)`
      }
      ariaLabel="Akuarium Mini Kamar"
      maxWidth={540}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      {/* Visual Live Tank */}
      <div className="aquarium-stage">
        <div className="aquarium-bubble b1" />
        <div className="aquarium-bubble b2" />
        <div className="aquarium-bubble b3" />
        <div className="aquarium-sand" />
        {fishes.length === 0 ? (
          <div className="aquarium-empty-center">
            Belum ada ikan di akuarium ini 🫧
          </div>
        ) : (
          fishes.map((fish, idx) => (
            <div
              key={fish.id}
              className={`aquarium-swimmer lane-${idx}`}
              title={`${fish.label} (${fish.weightKg.toFixed(1)} kg)`}
            >
              <PixelItemIcon itemId={fish.catchId} size={32} />
            </div>
          ))
        )}
      </div>

      {/* Daftar Ikan di Akuarium */}
      <div className="aquarium-section">
        <h3 className="coliving-section-title">🐟 Penghuni Akuarium ({fishes.length}/3)</h3>
        {fishes.length === 0 ? (
          <div className="coliving-empty-note">
            {isOwner
              ? 'Masukkan ikan dari Kolam, Pantai, atau spesies bercahaya Gua Kristal di bawah!'
              : 'Akuarium masih kosong.'}
          </div>
        ) : (
          <div className="transfer-item-list">
            {fishes.map((fish) => (
              <div key={fish.id} className="transfer-row">
                <PixelItemIcon itemId={fish.catchId} size={26} />
                <div className="transfer-row-meta">
                  <strong>{fish.label}</strong>
                  <small>Rekor berat: {fish.weightKg.toFixed(1)} kg</small>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    className="ui-btn ui-btn-ghost compact tiny-btn"
                    onClick={() => {
                      soundManager.playAquariumSplash();
                      onRemoveFish(fish.id);
                    }}
                  >
                    ← Ambil ke Tas
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isOwner && (
        <div className="aquarium-section">
          <h3 className="coliving-section-title">🎒 Masukkan Ikan dari Tas</h3>
          <div className="aquarium-add-grid">
            {bagFish.map((entry) => {
              const disabled = entry.qty <= 0 || fishes.length >= 3;
              return (
                <button
                  key={entry.id}
                  type="button"
                  disabled={disabled}
                  className={`ui-btn compact ${disabled ? 'ui-btn-ghost' : 'ui-btn-primary'}`}
                  onClick={() => {
                    soundManager.playAquariumSplash();
                    onAddFish(entry.id);
                  }}
                >
                  <PixelItemIcon itemId={entry.id} size={20} />
                  <span>
                    {entry.meta.name} (x{entry.qty})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 5. MINIMARKET 24 JAM (BELANJA BAHAN SPESIAL)
// =========================================================================
interface MinimarketModalProps {
  coins: number;
  inventory: InventoryItem[];
  onBuyGrocery: (itemId: GroceryIngredientId, qty?: number) => void;
  onClose: () => void;
}

export function MinimarketModal({
  coins,
  inventory,
  onBuyGrocery,
  onClose,
}: MinimarketModalProps) {
  return (
    <ModalShell
      title="🏪 Minimarket 24 Jam"
      subtitle={
        <>
          Bahan masak spesial langsung masuk Tas Pribadi • Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Minimarket 24 Jam"
      maxWidth={560}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <div className="shop-card-grid">
        {MINIMARKET_CATALOG.map((item) => {
          const inBag = inventory.find((it) => it.itemId === item.id)?.qty ?? 0;
          const canAfford = coins >= item.price;
          return (
            <div key={item.id} className="shop-item-card">
              <div className="shop-item-head">
                <PixelItemIcon itemId={item.id} size={32} />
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
                  onBuyGrocery(item.id, 1);
                }}
              >
                {canAfford ? `🛒 Beli 1 (${item.price} 🪙)` : `🔒 Kurang Koin (${item.price} 🪙)`}
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 6. MESIN CAPIT (CLAW MACHINE MINI-GAME — 25 🪙)
// =========================================================================
interface ClawMachineModalProps {
  coins: number;
  sessionId: string | null;
  lastResult: {
    success: boolean;
    prizeId?: RarePlushieId;
    prizeName?: string;
    icon?: string;
  } | null;
  onStartClaw: () => void;
  onGrabClaw: (sessionId: string, success: boolean, prizeId?: RarePlushieId) => void;
  onClose: () => void;
}

const CLAW_TARGETS: Array<{ id: RarePlushieId; xPct: number; label: string }> = [
  { id: 'plush_bebek', xPct: 16, label: 'Bebek' },
  { id: 'plush_dino', xPct: 39, label: 'Dino' },
  { id: 'plush_panda', xPct: 62, label: 'Panda' },
  { id: 'plush_alien', xPct: 84, label: 'Alien' },
];

export function ClawMachineModal({
  coins,
  sessionId,
  lastResult,
  onStartClaw,
  onGrabClaw,
  onClose,
}: ClawMachineModalProps) {
  const [phase, setPhase] = useState<'idle' | 'aiming' | 'dropping' | 'lifting'>('idle');
  const [clawX, setClawX] = useState(50);
  const [clawY, setClawY] = useState(10);
  const [caughtId, setCaughtId] = useState<RarePlushieId | null>(null);
  const moveDirRef = useRef<-1 | 0 | 1>(0);
  const clawXRef = useRef(50);

  // Aktifkan fase aiming begitu sessionId dari server turun
  useEffect(() => {
    if (sessionId) {
      setPhase('aiming');
      setClawY(10);
      setCaughtId(null);
      clawXRef.current = 50;
      setClawX(50);
    }
  }, [sessionId]);

  // Loop gerak capit halus kiri/kanan saat aiming
  useEffect(() => {
    if (phase !== 'aiming') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (moveDirRef.current !== 0) {
        clawXRef.current = Math.max(10, Math.min(90, clawXRef.current + moveDirRef.current * 52 * dt));
        setClawX(clawXRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const handleDrop = () => {
    if (phase !== 'aiming' || !sessionId) return;
    moveDirRef.current = 0;
    setPhase('dropping');
    soundManager.playClawDrop();

    const dropX = clawXRef.current;
    // Cari boneka terdekat
    let bestTarget: (typeof CLAW_TARGETS)[number] | null = null;
    let bestDist = 999;
    for (const t of CLAW_TARGETS) {
      const d = Math.abs(t.xPct - dropX);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = t;
      }
    }
    const isHit = bestTarget !== null && bestDist <= 9.5;
    const pickedId = isHit ? bestTarget!.id : undefined;

    setClawY(74);
    window.setTimeout(() => {
      if (isHit && pickedId) setCaughtId(pickedId);
      setPhase('lifting');
      setClawY(10);
      window.setTimeout(() => {
        if (isHit) soundManager.playClawWin();
        else soundManager.playClawMiss();
        onGrabClaw(sessionId, isHit, pickedId);
        setPhase('idle');
        setCaughtId(null);
      }, 650);
    }, 620);
  };

  // Kontrol keyboard PC (A/D atau Panah + Space/Enter)
  useEffect(() => {
    if (phase !== 'aiming') return;
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveDirRef.current = -1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveDirRef.current = 1;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleDrop();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'a' ||
        e.key === 'A' ||
        e.key === 'ArrowRight' ||
        e.key === 'd' ||
        e.key === 'D'
      ) {
        moveDirRef.current = 0;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      moveDirRef.current = 0;
    };
  });

  const canPlay = coins >= 25 && phase === 'idle';

  return (
    <ModalShell
      title="🕹️ Mesin Capit Minimarket"
      subtitle={
        <>
          Biaya <strong>25 🪙</strong> per main • Menangkan 4 Boneka Langka (+15 EXP)! Saldo:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Mesin Capit Boneka Langka"
      maxWidth={500}
      hideClose={phase === 'dropping' || phase === 'lifting'}
      onClose={onClose}
      footer={
        <button
          type="button"
          className="ui-btn ui-btn-secondary"
          disabled={phase === 'dropping' || phase === 'lifting'}
          onClick={onClose}
        >
          Tutup
        </button>
      }
    >
      {/* Arcade Glass Stage */}
      <div className="claw-stage">
        <div className="claw-rail" />
        {/* Kabel + Capit */}
        <div className="claw-cable" style={{ left: `${clawX}%`, height: `${clawY}%` }} />
        <div className="claw-head" style={{ left: `${clawX}%`, top: `${clawY}%` }}>
          <div className={`claw-prong left ${phase === 'lifting' ? 'closed' : ''}`} />
          <div className="claw-hub" />
          <div className={`claw-prong right ${phase === 'lifting' ? 'closed' : ''}`} />
          {caughtId && (
            <div className="claw-caught-plush">
              <PixelItemIcon itemId={caughtId} size={32} />
            </div>
          )}
        </div>

        {/* 4 Boneka Langka di Dasar Mesin */}
        <div className="claw-floor">
          {CLAW_TARGETS.map((t) => {
            const grabbed = caughtId === t.id;
            return (
              <div
                key={t.id}
                className={`claw-plush-target ${grabbed ? 'grabbed' : ''}`}
                style={{ left: `${t.xPct}%` }}
              >
                <PixelItemIcon itemId={t.id} size={34} />
                <span>{t.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Hasil */}
      {lastResult && phase === 'idle' && (
        <div className={`claw-result-banner ${lastResult.success ? 'win' : 'miss'}`}>
          {lastResult.success ? (
            <>
              🎉 <strong>JACKPOT!</strong> Kamu dapat {lastResult.icon}{' '}
              <strong>{lastResult.prizeName}</strong> (masuk Tas + buka Hias Kamar +15 EXP)!
            </>
          ) : (
            <>😅 Capit meleset tipis! Geser pas di atas boneka lalu turunkan capitnya!</>
          )}
        </div>
      )}

      {/* Kontrol Capit */}
      {phase === 'idle' ? (
        <div className="claw-controls-bar">
          <button
            type="button"
            disabled={!canPlay}
            className={`ui-btn full-width ${canPlay ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
            onClick={() => {
              soundManager.playCoinClink();
              onStartClaw();
            }}
          >
            {canPlay ? '🪙 Masukkan 25 Koin & Main!' : '🔒 Koin Kurang (Butuh 25 🪙)'}
          </button>
        </div>
      ) : (
        <div className="claw-controls-bar playing">
          <button
            type="button"
            className="ui-btn ui-btn-secondary claw-dir-btn"
            disabled={phase !== 'aiming'}
            onPointerDown={() => {
              moveDirRef.current = -1;
            }}
            onPointerUp={() => {
              moveDirRef.current = 0;
            }}
            onPointerLeave={() => {
              moveDirRef.current = 0;
            }}
            onPointerCancel={() => {
              moveDirRef.current = 0;
            }}
          >
            ⬅️ Kiri
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-primary claw-drop-btn"
            disabled={phase !== 'aiming'}
            onClick={handleDrop}
          >
            ⬇️ Turunkan Capit!
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-secondary claw-dir-btn"
            disabled={phase !== 'aiming'}
            onPointerDown={() => {
              moveDirRef.current = 1;
            }}
            onPointerUp={() => {
              moveDirRef.current = 0;
            }}
            onPointerLeave={() => {
              moveDirRef.current = 0;
            }}
            onPointerCancel={() => {
              moveDirRef.current = 0;
            }}
          >
            Kanan ➡️
          </button>
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 7. MODAL REWARD NAIK LEVEL (Lv. 2, Lv. 3, Lv. 5, Lv. 8)
// =========================================================================
interface LevelRewardsModalProps {
  level: number;
  exp: number;
  coins: number;
  sparkleTrailEnabled: boolean;
  onToggleSparkleTrail: () => void;
  onClose: () => void;
}

export function LevelRewardsModal({
  level,
  exp,
  coins,
  sparkleTrailEnabled,
  onToggleSparkleTrail,
  onClose,
}: LevelRewardsModalProps) {
  const expNeeded = level * 100;
  const pct = Math.min(100, Math.round((exp / expNeeded) * 100));

  return (
    <ModalShell
      title={`🏆 Reward Level (Lv. ${level})`}
      subtitle={
        <>
          EXP: <strong>{exp}/{expNeeded}</strong> • Koin:{' '}
          <strong className="coin-accent">{coins} 🪙</strong>
        </>
      }
      ariaLabel="Daftar Reward Naik Level"
      maxWidth={500}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-primary" onClick={onClose}>
          ✓ Mantap!
        </button>
      }
    >
      <div className="level-progress-banner">
        <div className="level-progress-head">
          <strong>Level {level}</strong>
          <span>
            {exp} / {expNeeded} EXP ({pct}%)
          </span>
        </div>
        <div className="cook-bar-track">
          <div className="cook-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="reward-milestone-list">
        {LEVEL_REWARDS_LIST.map((r) => {
          const unlocked = level >= r.level;
          return (
            <div key={r.level} className={`reward-card ${unlocked ? 'unlocked' : 'locked'}`}>
              <span className="reward-icon">{r.icon}</span>
              <div className="reward-meta">
                <div className="reward-title-row">
                  <strong>{r.title}</strong>
                  <span className={`reward-lv-pill ${unlocked ? 'unlocked' : ''}`}>
                    {unlocked ? `✅ Lv. ${r.level}` : `🔒 Lv. ${r.level}`}
                  </span>
                </div>
                <small>{r.desc}</small>
                {r.level === 8 && unlocked && (
                  <button
                    type="button"
                    className={`ui-btn compact tiny-btn ${sparkleTrailEnabled ? 'ui-btn-accent' : 'ui-btn-ghost'}`}
                    style={{ marginTop: 6 }}
                    onClick={onToggleSparkleTrail}
                  >
                    {sparkleTrailEnabled ? '✨ Jejak Bintang: ON' : '✨ Jejak Bintang: OFF'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}
