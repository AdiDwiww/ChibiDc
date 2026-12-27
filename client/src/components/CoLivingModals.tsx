import { useEffect, useMemo, useState } from 'react';
import {
  COOKING_RECIPES,
  CROP_LIST,
  INGREDIENT_LIST,
  ITEM_CATALOG,
  MAX_INVENTORY_SLOTS,
  RECIPE_BY_ID,
  SLOTS,
  type RecipeDef,
} from '../config/roomLayout';
import { getItemSpriteDataUrl } from '../engine/itemSprite';
import { soundManager } from '../engine/soundManager';
import type {
  AppRunMode,
  AudioSettings,
  CameraZoomMode,
  CropId,
  FishingRecordEntry,
  FridgeState,
  IngredientId,
  InventoryItem,
  ItemId,
  MapZoneId,
  NightMarketToyId,
  PlayerState,
  RecipeId,
  SlotId,
  SpecialZonesState,
  TableDishId,
  TimeOverrideMode,
  TouchControlsMode,
  WeatherMode,
  WorldZoneId,
} from '../types';
import { MinimapRadar } from './MinimapRadar';
import { ModalShell } from './ModalShell';

export function PixelItemIcon({
  itemId,
  size = 24,
  alt,
}: {
  itemId: ItemId;
  size?: number;
  alt?: string;
}) {
  const src = useMemo(() => getItemSpriteDataUrl(itemId), [itemId]);
  const label = alt ?? ITEM_CATALOG[itemId]?.name ?? itemId;
  return (
    <img
      src={src}
      alt={label}
      width={size}
      height={size}
      className="pixel-item-img"
      draggable={false}
    />
  );
}

function getInventoryQtyMap(inventory: InventoryItem[]): Partial<Record<ItemId, number>> {
  const map: Partial<Record<ItemId, number>> = {};
  for (const it of inventory) {
    map[it.itemId] = (map[it.itemId] ?? 0) + it.qty;
  }
  return map;
}

function canCookCombined(
  recipe: RecipeDef,
  bagMap: Partial<Record<ItemId, number>>,
  fridgeInv: Record<IngredientId, number>
): boolean {
  const getTotal = (ing: IngredientId) => (bagMap[ing] ?? 0) + (fridgeInv[ing] ?? 0);
  if (recipe.requiresAnyFish) {
    if (getTotal('ikan_nila') < 1 && getTotal('ikan_mas') < 1) return false;
  }
  for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
    if (getTotal(ing) < qty) return false;
  }
  return true;
}

// =========================================================================
// 1. MODAL TAS PRIBADI (16 SLOT + SPRITE PIXEL + PEGANG/MAKAN/MEJA/BUANG)
// =========================================================================
interface InventoryModalProps {
  inventory: InventoryItem[];
  heldItem: ItemId | null;
  nearDiningTable: boolean;
  canUseOutdoorToy: boolean;
  selfHunger: number;
  onHold: (itemId: ItemId | null) => void;
  onEat: (itemId: ItemId) => void;
  onPlaceOnTable: (recipeId: TableDishId) => void;
  onUseOutdoorToy: (itemId: NightMarketToyId) => void;
  onDiscard: (itemId: ItemId, qty: number) => void;
  onClose: () => void;
}

export function InventoryModal({
  inventory,
  heldItem,
  nearDiningTable,
  canUseOutdoorToy,
  selfHunger,
  onHold,
  onEat,
  onPlaceOnTable,
  onUseOutdoorToy,
  onDiscard,
  onClose,
}: InventoryModalProps) {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(
    inventory[0]?.itemId ?? null
  );

  const selectedEntry =
    inventory.find((i) => i.itemId === selectedItemId) ?? inventory[0] ?? null;
  const selectedMeta = selectedEntry ? ITEM_CATALOG[selectedEntry.itemId] : null;
  const isHeldSelected = Boolean(selectedEntry && heldItem === selectedEntry.itemId);

  return (
    <ModalShell
      title={`🎒 Tas Pribadi (${inventory.length}/${MAX_INVENTORY_SLOTS})`}
      subtitle={
        <>
          Tersimpan otomatis di kamar/slotmu • Lapar: <strong>{selfHunger}%</strong>
        </>
      }
      ariaLabel="Tas Pribadi"
      maxWidth={560}
      onClose={onClose}
      footer={
        <>
          <span className="modal-footer-hint">Shortcut PC: tekan I atau B</span>
          <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
            Tutup Tas
          </button>
        </>
      }
    >
      <div className="inv-grid-16">
        {Array.from({ length: MAX_INVENTORY_SLOTS }).map((_, idx) => {
          const entry = inventory[idx];
          if (!entry) {
            return <div key={`empty-${idx}`} className="inv-slot-cell empty" />;
          }
          const meta = ITEM_CATALOG[entry.itemId];
          const isSelected = selectedEntry?.itemId === entry.itemId;
          const isHeld = heldItem === entry.itemId;
          return (
            <button
              key={entry.itemId}
              type="button"
              className={`inv-slot-cell filled ${isSelected ? 'selected' : ''} ${isHeld ? 'held' : ''}`}
              onClick={() => {
                soundManager.playUiPop();
                setSelectedItemId(entry.itemId);
              }}
              title={`${meta?.name ?? entry.itemId} (x${entry.qty})`}
            >
              <PixelItemIcon itemId={entry.itemId} size={32} />
              <span className="inv-qty-badge">x{entry.qty}</span>
              {isHeld && (
                <span className="inv-held-badge" title="Sedang dipegang">
                  ✋
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedEntry && selectedMeta ? (
        <div className="inv-inspector-card">
          <div className="inv-inspector-head">
            <div className="inv-inspector-icon-wrap">
              <PixelItemIcon itemId={selectedEntry.itemId} size={36} />
            </div>
            <div className="inv-inspector-meta">
              <strong>
                {selectedMeta.name} <span className="inv-meta-qty">x{selectedEntry.qty}</span>
              </strong>
              <small>
                {selectedMeta.isOutdoorToy
                  ? 'Mainan Langit Outdoor • Nyalakan di area outdoor (sinkron ke semua teman!)'
                  : selectedMeta.isCookedDish
                    ? `Hidangan Siap Santap • 🍗 +${selectedMeta.hungerRestore ?? 40} Lapar`
                    : selectedMeta.edible
                      ? `Bisa Dimakan Segar • 🍗 +${selectedMeta.hungerRestore ?? 16} Lapar`
                      : selectedMeta.isRawFish
                        ? 'Hasil Mancing (Kolam/Laut/Gua) • Bisa dijual, dimasak, atau dipajang di Akuarium!'
                        : selectedMeta.category === 'sampah'
                          ? 'Item Iseng Kolam • Bisa dijual 1 🪙 di Kotak Jual atau dibuang'
                          : selectedMeta.category === 'boneka'
                            ? 'Boneka Pajangan Langka • Pasang di Hias Kamar atau berikan ke teman!'
                            : selectedMeta.category === 'jurusan'
                              ? 'Item Khas Jurusan • Bisa dipegang atau diberikan ke teman!'
                              : 'Bahan Dapur • Simpan di Kulkas atau olah di Kompor'}
              </small>
            </div>
          </div>

          <div className="inv-inspector-actions">
            {selectedMeta.isOutdoorToy && (
              <button
                type="button"
                disabled={!canUseOutdoorToy}
                className={`ui-btn compact ${canUseOutdoorToy ? 'ui-btn-accent' : 'ui-btn-ghost'}`}
                title={
                  canUseOutdoorToy
                    ? 'Nyalakan sekarang di area outdoor!'
                    : 'Keluar ke area outdoor (Halaman / Rooftop / Jalan / Pantai / Hutan / Pasar Malam) dulu'
                }
                onClick={() => {
                  onUseOutdoorToy(selectedEntry.itemId as NightMarketToyId);
                  onClose();
                }}
              >
                {selectedEntry.itemId === 'kembang_api' ? '🎆 Nyalakan!' : '🏮 Lepaskan!'}
              </button>
            )}

            <button
              type="button"
              className={`ui-btn compact ${isHeldSelected ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
              onClick={() => onHold(isHeldSelected ? null : selectedEntry.itemId)}
            >
              {isHeldSelected ? '✋ Lepas' : '✋ Pegang'}
            </button>

            {selectedMeta.edible && (
              <button
                type="button"
                className="ui-btn compact ui-btn-primary"
                onClick={() => onEat(selectedEntry.itemId)}
              >
                🍽️ Makan (+{selectedMeta.hungerRestore ?? 16})
              </button>
            )}

            {selectedMeta.isCookedDish && (
              <button
                type="button"
                disabled={!nearDiningTable}
                className={`ui-btn compact ${nearDiningTable ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                title={
                  nearDiningTable
                    ? 'Taruh di Meja Makan 8 Kursi (3 porsi)'
                    : 'Dekati Meja Makan 8 Kursi untuk menaruh hidangan'
                }
                onClick={() => {
                  onPlaceOnTable(selectedEntry.itemId as TableDishId);
                  onClose();
                }}
              >
                🍲 Taruh di Meja
              </button>
            )}

            <button
              type="button"
              className="ui-btn compact ui-btn-danger"
              onClick={() => onDiscard(selectedEntry.itemId, 1)}
            >
              🗑️ Buang 1
            </button>
            {selectedEntry.qty > 1 && (
              <button
                type="button"
                className="ui-btn compact ui-btn-ghost"
                onClick={() => onDiscard(selectedEntry.itemId, selectedEntry.qty)}
              >
                Buang Semua
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="coliving-empty-note">
          Tasmu masih kosong. Yuk panen di Kebun Bersama, mancing di Kolam Ikan, ambil telur Ayam,
          atau masak di Kompor! 🌱🎣🍳
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 2. MODAL KULKAS BERSAMA (2 Kolom Landscape / Tab Switch Otomatis Portrait < 520px!)
// =========================================================================
interface FridgeModalProps {
  inventory: InventoryItem[];
  fridge: FridgeState;
  selfHunger: number;
  nearDiningTable: boolean;
  isPortraitNarrow: boolean;
  onDeposit: (itemId: ItemId, qty: number, all?: boolean) => void;
  onDepositAllRaw: () => void;
  onWithdraw: (itemId: ItemId, qty: number, all?: boolean) => void;
  onEatDish: (dishUid: string) => void;
  onPlaceFridgeDishOnTable: (recipeId: RecipeId, dishUid: string) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Array<{ id: 'pokok' | 'kebun' | 'kolam' | 'ternak'; label: string }> = [
  { id: 'pokok', label: '🍚 Pokok (Auto-Restock)' },
  { id: 'kebun', label: '🌱 Hasil Kebun' },
  { id: 'kolam', label: '🎣 Hasil Kolam' },
  { id: 'ternak', label: '🐔 Hasil Ternak' },
];

export function FridgeModal({
  inventory,
  fridge,
  selfHunger,
  nearDiningTable,
  isPortraitNarrow,
  onDeposit,
  onDepositAllRaw,
  onWithdraw,
  onEatDish,
  onPlaceFridgeDishOnTable,
  onClose,
}: FridgeModalProps) {
  const [activeTab, setActiveTab] = useState<'bag' | 'fridge'>('fridge');

  const depositableBagItems = inventory.filter((entry) => {
    const meta = ITEM_CATALOG[entry.itemId];
    return meta && (meta.isRawMaterial || meta.isCookedDish);
  });
  const hasRawMaterials = inventory.some((entry) => ITEM_CATALOG[entry.itemId]?.isRawMaterial);

  const showBagCol = !isPortraitNarrow || activeTab === 'bag';
  const showFridgeCol = !isPortraitNarrow || activeTab === 'fridge';

  return (
    <ModalShell
      title="🧊 Kulkas Bersama ↔ 🎒 Tas"
      subtitle={
        <>
          Transfer 2 arah bahan &amp; masakan • Lapar: <strong>{selfHunger}%</strong>
        </>
      }
      ariaLabel="Kulkas Bersama — Transfer 2 Arah"
      maxWidth={680}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup Kulkas
        </button>
      }
    >
      {isPortraitNarrow && (
        <div className="modal-tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bag'}
            className={`ui-btn compact tab-btn ${activeTab === 'bag' ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
            onClick={() => setActiveTab('bag')}
          >
            🎒 Tas ({inventory.length}/{MAX_INVENTORY_SLOTS})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fridge'}
            className={`ui-btn compact tab-btn ${activeTab === 'fridge' ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
            onClick={() => setActiveTab('fridge')}
          >
            🧊 Kulkas ({fridge.cookedDishes.length})
          </button>
        </div>
      )}

      <div className={`fridge-two-col-grid ${isPortraitNarrow ? 'single-tab' : ''}`}>
        {showBagCol && (
          <section className="fridge-col-pane">
            <div className="fridge-pane-head">
              <h3 className="coliving-section-title">
                🎒 Tas Pribadi ({inventory.length}/{MAX_INVENTORY_SLOTS})
              </h3>
              <button
                type="button"
                disabled={!hasRawMaterials}
                className={`ui-btn compact full-width ${hasRawMaterials ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                onClick={onDepositAllRaw}
              >
                📦 Simpan Semua Bahan Mentah →
              </button>
            </div>

            {depositableBagItems.length === 0 ? (
              <div className="coliving-empty-note">
                Belum ada bahan mentah atau masakan di tasmu untuk disimpan ke Kulkas.
              </div>
            ) : (
              <div className="transfer-item-list">
                {depositableBagItems.map((entry) => {
                  const meta = ITEM_CATALOG[entry.itemId];
                  if (!meta) return null;
                  return (
                    <div key={entry.itemId} className="transfer-row">
                      <PixelItemIcon itemId={entry.itemId} size={24} />
                      <div className="transfer-row-meta">
                        <strong>{meta.name}</strong>
                        <small>x{entry.qty}</small>
                      </div>
                      <div className="transfer-row-btns">
                        <button
                          type="button"
                          className="ui-btn ui-btn-secondary compact tiny-btn"
                          onClick={() => onDeposit(entry.itemId, 1, false)}
                        >
                          Simpan 1
                        </button>
                        {entry.qty > 1 && (
                          <button
                            type="button"
                            className="ui-btn ui-btn-ghost compact tiny-btn"
                            onClick={() => onDeposit(entry.itemId, entry.qty, true)}
                          >
                            Semua
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {showFridgeCol && (
          <section className="fridge-col-pane">
            <h3 className="coliving-section-title">
              🍽️ Masakan Matang ({fridge.cookedDishes.length})
            </h3>

            {fridge.cookedDishes.length === 0 ? (
              <div className="coliving-empty-note">Belum ada masakan matang di Kulkas.</div>
            ) : (
              <div className="transfer-item-list">
                {fridge.cookedDishes.map((dish) => {
                  const rec = RECIPE_BY_ID[dish.recipeId];
                  if (!rec) return null;
                  return (
                    <div key={dish.uid} className="transfer-row dish">
                      <PixelItemIcon itemId={dish.recipeId} size={24} />
                      <div className="transfer-row-meta">
                        <strong>{rec.name}</strong>
                        <small>
                          {dish.cookedBy} • +{rec.hungerRestore}
                        </small>
                      </div>
                      <div className="transfer-row-btns">
                        <button
                          type="button"
                          className="ui-btn ui-btn-primary compact tiny-btn"
                          onClick={() => {
                            onEatDish(dish.uid);
                            onClose();
                          }}
                        >
                          🍽️
                        </button>
                        <button
                          type="button"
                          className="ui-btn ui-btn-secondary compact tiny-btn"
                          onClick={() => {
                            onPlaceFridgeDishOnTable(dish.recipeId, dish.uid);
                            onClose();
                          }}
                          title={nearDiningTable ? 'Taruh di Meja Makan' : 'Taruh di Meja Makan'}
                        >
                          🍲
                        </button>
                        <button
                          type="button"
                          className="ui-btn ui-btn-ghost compact tiny-btn"
                          onClick={() => onWithdraw(dish.recipeId, 1, false)}
                          title="Ambil 1 ke Tas"
                        >
                          ← Tas
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <h3 className="coliving-section-title" style={{ marginTop: 8 }}>
              📦 Stok Bahan Mentah
            </h3>
            <div className="fridge-cat-stack">
              {CATEGORY_LABELS.map((cat) => {
                const items = INGREDIENT_LIST.filter((i) => i.category === cat.id);
                return (
                  <div key={cat.id} className="fridge-cat-card">
                    <div className="fridge-cat-label">{cat.label}</div>
                    <div className="transfer-item-list compact">
                      {items.map((item) => {
                        const qty = fridge.ingredients[item.id] ?? 0;
                        return (
                          <div
                            key={item.id}
                            className={`transfer-row mini ${qty === 0 ? 'empty' : ''}`}
                          >
                            <PixelItemIcon itemId={item.id} size={20} />
                            <span className="mini-name">{item.name}</span>
                            <strong className="ing-qty">x{qty}</strong>
                            <button
                              type="button"
                              disabled={qty <= 0}
                              className="ui-btn ui-btn-secondary compact tiny-btn"
                              onClick={() => onWithdraw(item.id, 1, false)}
                            >
                              ← 1
                            </button>
                            {qty > 1 && (
                              <button
                                type="button"
                                className="ui-btn ui-btn-ghost compact tiny-btn"
                                onClick={() => onWithdraw(item.id, qty, true)}
                              >
                                Semua
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 3. MODAL KOMPOR MASAK
// =========================================================================
interface CookingModalProps {
  inventory: InventoryItem[];
  fridge: FridgeState;
  selfLevel: number;
  onStartCookingAnim: () => void;
  onCancelCookingAnim: () => void;
  onFinishCook: (recipeId: RecipeId) => void;
  onEatFromBag: (recipeId: RecipeId) => void;
  onPlaceOnTableFromBag: (recipeId: RecipeId) => void;
  onClose: () => void;
}

export function CookingModal({
  inventory,
  fridge,
  selfLevel,
  onStartCookingAnim,
  onCancelCookingAnim,
  onFinishCook,
  onEatFromBag,
  onPlaceOnTableFromBag,
  onClose,
}: CookingModalProps) {
  const [cookingRecipeId, setCookingRecipeId] = useState<RecipeId | null>(null);
  const [cookProgress, setCookProgress] = useState(0);
  const [readyRecipeId, setReadyRecipeId] = useState<RecipeId | null>(null);

  const bagMap = useMemo(() => getInventoryQtyMap(inventory), [inventory]);

  useEffect(() => {
    if (!cookingRecipeId) return;
    const start = performance.now();
    const duration = 3000;
    const id = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - start) / duration) * 100));
      setCookProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        soundManager.playCookDing();
        onFinishCook(cookingRecipeId);
        setReadyRecipeId(cookingRecipeId);
        setCookingRecipeId(null);
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [cookingRecipeId, onFinishCook]);

  const handleBeginCook = (recipeId: RecipeId) => {
    setCookProgress(0);
    setReadyRecipeId(null);
    setCookingRecipeId(recipeId);
    soundManager.playCookSizzle();
    onStartCookingAnim();
  };

  const handleClose = () => {
    if (cookingRecipeId) onCancelCookingAnim();
    onClose();
  };

  const activeRecipe = cookingRecipeId
    ? RECIPE_BY_ID[cookingRecipeId]
    : readyRecipeId
      ? RECIPE_BY_ID[readyRecipeId]
      : null;

  return (
    <ModalShell
      title="🍳 Kompor Dapur Bersama"
      subtitle="Memakai bahan dari Tas dulu lalu Kulkas Bersama • Hasil masuk Tas (+25 EXP)"
      ariaLabel="Kompor Masak Bersama"
      maxWidth={620}
      hideClose={Boolean(cookingRecipeId)}
      onClose={handleClose}
      footer={
        !cookingRecipeId && !readyRecipeId ? (
          <button type="button" className="ui-btn ui-btn-secondary" onClick={handleClose}>
            Tutup
          </button>
        ) : undefined
      }
    >
      {cookingRecipeId && activeRecipe ? (
        <div className="cooking-progress-box">
          <div className="cooking-big-sprite">
            <PixelItemIcon itemId={activeRecipe.id} size={48} />
          </div>
          <h3>🔥 Sedang Memasak {activeRecipe.name}...</h3>
          <p>Aroma harum mulai menyebar ke seluruh ruang makan!</p>
          <div className="cook-bar-track">
            <div className="cook-bar-fill" style={{ width: `${cookProgress}%` }} />
          </div>
          <small>{cookProgress}%</small>
        </div>
      ) : readyRecipeId && activeRecipe ? (
        <div className="cooking-progress-box ready">
          <div className="cooking-big-sprite">
            <PixelItemIcon itemId={activeRecipe.id} size={48} />
          </div>
          <h3>✨ {activeRecipe.name} Masuk Tas Pribadi!</h3>
          <p>
            Memulihkan <strong>+{activeRecipe.hungerRestore} Lapar</strong>. Pilih aksi berikutnya:
          </p>
          <div className="cook-ready-actions">
            <button
              type="button"
              className="ui-btn ui-btn-primary"
              onClick={() => {
                onEatFromBag(readyRecipeId);
                onClose();
              }}
            >
              🍽️ Langsung Makan
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-secondary"
              onClick={() => {
                onPlaceOnTableFromBag(readyRecipeId);
                onClose();
              }}
            >
              🍲 Taruh di Meja Makan
            </button>
            <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
              🎒 Simpan di Tas
            </button>
          </div>
        </div>
      ) : (
        <div className="recipe-grid">
          {COOKING_RECIPES.map((rec) => {
            const lockedByLevel = Boolean(rec.minLevel && selfLevel < rec.minLevel);
            const hasIng = canCookCombined(rec, bagMap, fridge.ingredients);
            const ok = !lockedByLevel && hasIng;
            const fishTotal =
              (bagMap.ikan_nila ?? 0) +
              (bagMap.ikan_mas ?? 0) +
              (fridge.ingredients.ikan_nila ?? 0) +
              (fridge.ingredients.ikan_mas ?? 0);
            return (
              <div key={rec.id} className={`recipe-card ${ok ? '' : 'missing'}`}>
                <div className="recipe-top">
                  <PixelItemIcon itemId={rec.id} size={32} />
                  <div className="recipe-info">
                    <strong>
                      {rec.name}
                      {rec.minLevel && (
                        <span className={`recipe-lv-tag ${lockedByLevel ? 'locked' : 'open'}`}>
                          Lv.{rec.minLevel}
                        </span>
                      )}
                    </strong>
                    <span className="recipe-restore">🍗 +{rec.hungerRestore} Lapar</span>
                  </div>
                </div>
                <div className="recipe-req-row">
                  {rec.requiresAnyFish && (
                    <span className={`req-badge ${fishTotal >= 1 ? 'ok' : 'short'}`}>
                      🐟 Ikan ({fishTotal}/1)
                    </span>
                  )}
                  {(Object.entries(rec.ingredients) as Array<[IngredientId, number]>).map(
                    ([ing, qty]) => {
                      const totalHave = (bagMap[ing] ?? 0) + (fridge.ingredients[ing] ?? 0);
                      const meta = INGREDIENT_LIST.find((i) => i.id === ing);
                      return (
                        <span
                          key={ing}
                          className={`req-badge ${totalHave >= qty ? 'ok' : 'short'}`}
                        >
                          {meta?.icon} {meta?.name} ({totalHave}/{qty})
                        </span>
                      );
                    }
                  )}
                </div>
                <button
                  type="button"
                  disabled={!ok}
                  className={`ui-btn compact full-width ${ok ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                  onClick={() => handleBeginCook(rec.id)}
                >
                  {lockedByLevel
                    ? `🔒 Buka di Lv. ${rec.minLevel}`
                    : hasIng
                      ? '🔥 Masak (3 dtk)'
                      : 'Bahan Kurang'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 4. MODAL PILIH BIBIT KEBUN
// =========================================================================
interface SeedPickerModalProps {
  plotId: number;
  onPlant: (plotId: number, crop: CropId) => void;
  onClose: () => void;
}

export function SeedPickerModal({ plotId, onPlant, onClose }: SeedPickerModalProps) {
  return (
    <ModalShell
      title={`🌱 Tanam di Petak #${plotId + 1}`}
      subtitle="Semua bibit gratis! Hasil panen masuk ke Tas Pribadi (+15 EXP)."
      ariaLabel="Pilih Bibit Kebun Bersama"
      maxWidth={460}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
          Batal
        </button>
      }
    >
      <div className="seed-grid">
        {CROP_LIST.map((crop) => (
          <button
            key={crop.id}
            type="button"
            className="seed-choice-btn ui-btn ui-btn-secondary"
            onClick={() => {
              onPlant(plotId, crop.id);
              onClose();
            }}
          >
            <PixelItemIcon itemId={crop.id} size={32} />
            <strong>{crop.name}</strong>
            <small>⏱️ {crop.growSec} detik</small>
          </button>
        ))}
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 5. MODAL PAPAN REKOR MANCING
// =========================================================================
interface FishingRecordsModalProps {
  records: FishingRecordEntry[];
  onClose: () => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function FishingRecordsModal({ records, onClose }: FishingRecordsModalProps) {
  return (
    <ModalShell
      title="🏆 Papan Rekor Mancing"
      subtitle="3 tangkapan terberat di Kolam Ikan • Rekor baru = bonus +30 EXP!"
      ariaLabel="Papan Rekor Mancing"
      maxWidth={460}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      {records.length === 0 ? (
        <div className="coliving-empty-note">
          Belum ada rekor tangkapan. Mancing dari sisi mana pun di Kolam Ikan untuk mencetak rekor
          pertama! 🎣
        </div>
      ) : (
        <div className="record-list">
          {records.map((rec, idx) => (
            <div key={`${rec.caughtBy}-${rec.caughtAt}-${idx}`} className="record-row">
              <span className="record-medal">{MEDALS[idx] ?? `#${idx + 1}`}</span>
              <PixelItemIcon itemId={rec.catchId} size={32} />
              <div className="record-meta">
                <strong>{rec.label}</strong>
                <small>Oleh {rec.caughtBy}</small>
              </div>
              <span className="record-weight">{rec.weightKg.toFixed(2)} kg</span>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 6. MODAL PILIH ITEM (BERI ITEM KE TAS TEMAN / SUAPI MAKANAN)
// =========================================================================
interface SocialItemPickerModalProps {
  mode: 'give' | 'feed';
  targetNickname: string;
  inventory: InventoryItem[];
  onPickItem: (itemId: ItemId) => void;
  onClose: () => void;
}

export function SocialItemPickerModal({
  mode,
  targetNickname,
  inventory,
  onPickItem,
  onClose,
}: SocialItemPickerModalProps) {
  const candidates = inventory.filter((entry) => {
    const meta = ITEM_CATALOG[entry.itemId];
    if (!meta) return false;
    if (mode === 'give') return true;
    return Boolean(meta.edible || meta.isRawFish);
  });

  return (
    <ModalShell
      title={
        mode === 'feed'
          ? `🍽️ Beri Makan ${targetNickname}`
          : `🎁 Beri Item ke ${targetNickname}`
      }
      subtitle={
        mode === 'feed'
          ? 'Pilih masakan, sayur/buah segar, atau ikan mentah (iseng! 😂) dari Tasmu.'
          : 'Item langsung berpindah ke Tas Pribadi teman (+10 EXP).'
      }
      ariaLabel={mode === 'feed' ? `Beri makan ${targetNickname}` : `Beri item ke ${targetNickname}`}
      maxWidth={480}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
          Batal
        </button>
      }
    >
      {candidates.length === 0 ? (
        <div className="coliving-empty-note">
          {mode === 'feed'
            ? 'Tasmu belum memiliki makanan, sayur/buah, atau ikan.'
            : 'Tas pribadimu masih kosong.'}
        </div>
      ) : (
        <div className="social-item-grid">
          {candidates.map((entry) => {
            const meta = ITEM_CATALOG[entry.itemId];
            if (!meta) return null;
            return (
              <button
                key={entry.itemId}
                type="button"
                className="ui-btn ui-btn-secondary social-item-btn"
                onClick={() => {
                  onPickItem(entry.itemId);
                  onClose();
                }}
              >
                <PixelItemIcon itemId={entry.itemId} size={30} />
                <div className="social-item-meta">
                  <strong>{meta.name}</strong>
                  <small>
                    x{entry.qty}
                    {mode === 'feed' &&
                      (meta.isRawFish
                        ? ' • 🐟 Mentah (+10)'
                        : ` • 🍗 +${meta.hungerRestore ?? 16}`)}
                  </small>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 7. MODAL PENGATURAN (Audio, Kontrol Sentuh, Waktu, Cuaca, Kamera, Room)
// =========================================================================
interface SettingsModalProps {
  runMode: AppRunMode;
  roomId: string;
  discordUserId?: string;
  players: PlayerState[];
  selfId: string | null;
  isAdmin: boolean;
  touchMode: boolean;
  touchControlsMode: TouchControlsMode;
  audioSettings: AudioSettings;
  timeOverride: TimeOverrideMode;
  weather: WeatherMode;
  zoomMode: CameraZoomMode;
  selfLevel: number;
  sparkleTrailEnabled: boolean;
  onChangeTouchControlsMode: (mode: TouchControlsMode) => void;
  onChangeAudioSettings: (patch: Partial<AudioSettings>) => void;
  onChangeTimeOverride: (mode: TimeOverrideMode) => void;
  onToggleWeather: () => void;
  onToggleZoom: () => void;
  onToggleSparkleTrail: () => void;
  onOpenLevelRewards: () => void;
  onLeaveRoom?: () => void;
  onClose: () => void;
}

const TOUCH_OPTIONS: { id: TouchControlsMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'on', label: 'ON' },
  { id: 'off', label: 'OFF' },
];

export function SettingsModal({
  runMode,
  roomId,
  discordUserId,
  players,
  selfId,
  isAdmin,
  touchMode,
  touchControlsMode,
  audioSettings,
  timeOverride,
  weather,
  zoomMode,
  selfLevel,
  sparkleTrailEnabled,
  onChangeTouchControlsMode,
  onChangeAudioSettings,
  onChangeTimeOverride,
  onToggleWeather,
  onToggleZoom,
  onToggleSparkleTrail,
  onOpenLevelRewards,
  onLeaveRoom,
  onClose,
}: SettingsModalProps) {
  const canOverrideTime = isAdmin || runMode === 'local';
  const [copiedDcId, setCopiedDcId] = useState(false);

  return (
    <ModalShell
      title="⚙️ Pengaturan"
      subtitle={`Room: ${roomId} • ${players.length}/8 Penghuni • ${runMode === 'discord' ? 'Discord Activity' : 'Local Dev Mode'}`}
      ariaLabel="Pengaturan Aplikasi"
      maxWidth={480}
      onClose={onClose}
      footer={
        <>
          {runMode === 'local' && onLeaveRoom && (
            <button
              type="button"
              className="ui-btn ui-btn-danger compact"
              onClick={() => {
                onClose();
                onLeaveRoom();
              }}
            >
              🚪 Keluar Room
            </button>
          )}
          <button type="button" className="ui-btn ui-btn-primary" onClick={onClose}>
            ✓ Selesai
          </button>
        </>
      }
    >
      <div className="settings-modal-stack">
        {/* Kontrol Sentuh */}
        <div className="settings-block">
          <div className="settings-block-head">
            <span>🎮 Kontrol Sentuh (Analog + Aksi Mobile)</span>
            <span className={`settings-pill ${touchMode ? 'on' : 'off'}`}>
              {touchMode ? 'Aktif' : 'Nonaktif'}
            </span>
          </div>
          <div className="settings-seg-3" role="group" aria-label="Mode Kontrol Sentuh">
            {TOUCH_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`ui-btn compact ${touchControlsMode === opt.id ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                onClick={() => onChangeTouchControlsMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio & Musik Lo-Fi */}
        <div className="settings-block">
          <div className="settings-block-head">
            <span>🔊 Audio &amp; Musik Lo-Fi</span>
            <div className="settings-inline-btns">
              <button
                type="button"
                className={`ui-btn compact tiny-btn ${!audioSettings.muted ? 'ui-btn-secondary' : 'ui-btn-ghost'}`}
                onClick={() => onChangeAudioSettings({ muted: !audioSettings.muted })}
              >
                {audioSettings.muted ? '🔇 Muted' : '🔊 Aktif'}
              </button>
              <button
                type="button"
                className={`ui-btn compact tiny-btn ${audioSettings.bgmEnabled && !audioSettings.muted ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                onClick={() =>
                  onChangeAudioSettings({
                    bgmEnabled: !audioSettings.bgmEnabled,
                    muted: false,
                  })
                }
              >
                {audioSettings.bgmEnabled ? '🎵 BGM ON' : '🎵 BGM OFF'}
              </button>
              <button
                type="button"
                className={`ui-btn compact tiny-btn ${!audioSettings.bandMuted ? 'ui-btn-secondary' : 'ui-btn-ghost'}`}
                onClick={() => onChangeAudioSettings({ bandMuted: !audioSettings.bandMuted })}
                title="Mute atau nyalakan suara alat musik Band Jam Session"
              >
                {audioSettings.bandMuted ? '🔇 Band Muted' : '🎸 Band ON'}
              </button>
            </div>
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

        {/* Preview Siklus Waktu (Admin / Local Dev) */}
        {canOverrideTime && (
          <div className="settings-block">
            <div className="settings-block-head">
              <span>🕒 Preview Siklus Waktu ({isAdmin ? '👑 Admin' : 'Local Dev'})</span>
            </div>
            <div className="settings-seg-5">
              {(['auto', 'pagi', 'siang', 'sore', 'malam'] as TimeOverrideMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`ui-btn compact tiny-btn ${timeOverride === m ? 'ui-btn-primary' : 'ui-btn-ghost'}`}
                  onClick={() => onChangeTimeOverride(m)}
                >
                  {m === 'auto' ? 'Auto' : m[0].toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Cuaca & Skala Kamera */}
        <div className="settings-two-btn-row">
          <button
            type="button"
            className={`ui-btn compact ${weather === 'rain' ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
            onClick={onToggleWeather}
          >
            {weather === 'rain' ? '🌧️ Hujan → Cerah' : '☀️ Cerah → Hujan'}
          </button>
          <button
            type="button"
            className={`ui-btn compact ${zoomMode === 'closeup' ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
            onClick={onToggleZoom}
          >
            {zoomMode === 'closeup' ? '🔎 Kamera: Close-Up' : '🔍 Kamera: Normal'}
          </button>
        </div>

        {/* Reward Level & Jejak Bintang Lv. 8 */}
        <div className="settings-two-btn-row">
          <button
            type="button"
            className="ui-btn compact ui-btn-secondary"
            onClick={onOpenLevelRewards}
          >
            🏆 Reward Level (Lv.{selfLevel})
          </button>
          <button
            type="button"
            disabled={selfLevel < 8}
            className={`ui-btn compact ${
              selfLevel < 8 ? 'ui-btn-ghost' : sparkleTrailEnabled ? 'ui-btn-accent' : 'ui-btn-secondary'
            }`}
            onClick={onToggleSparkleTrail}
            title={selfLevel < 8 ? 'Terbuka otomatis di Level 8' : 'Toggle jejak kilau bintang saat jalan'}
          >
            {selfLevel < 8
              ? '🔒 Jejak Bintang (Lv.8)'
              : sparkleTrailEnabled
                ? '✨ Jejak Bintang: ON'
                : '✨ Jejak Bintang: OFF'}
          </button>
        </div>

        {/* Status Auto-Save Permanen */}
        <div className="settings-block">
          <div className="settings-block-head">
            <span>💾 Auto-Save Progres Permanen</span>
            <span className="settings-pill on">AKTIF</span>
          </div>
          <small style={{ color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.4, display: 'block' }}>
            ID Simpanan: <strong>{roomId}</strong> • EXP, Level, Koin, Tas, Avatar, Dekorasi Kamar,
            Akuarium, Kebun, Kulkas, Mading &amp; Rekor otomatis tersimpan di server dan tidak akan
            ter-reset saat keluar/masuk lagi.
          </small>
          {discordUserId && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
              <small style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Discord ID: <strong>{discordUserId}</strong>
              </small>
              <button
                type="button"
                className="ui-btn ui-btn-ghost compact tiny-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(discordUserId).catch(() => {});
                  setCopiedDcId(true);
                  window.setTimeout(() => setCopiedDcId(false), 1800);
                }}
              >
                {copiedDcId ? '✓ Tersalin' : '📋 Salin ID'}
              </button>
            </div>
          )}
        </div>

        {/* Ringkasan Penghuni Online */}
        <div className="settings-block">
          <div className="settings-block-head">
            <span>👥 Penghuni Online ({players.length}/8)</span>
          </div>
          <div className="compact-roster-chips">
            {players.map((p) => {
              const sm = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_1;
              return (
                <span key={p.id} className="compact-roster-chip">
                  <span style={{ color: sm.color }}>
                    {p.avatar.slot === 'ilkom_1' ? '👑' : ''}
                    [{sm.badge}]
                  </span>{' '}
                  {p.nickname}
                  {p.id === selfId ? ' (Kamu)' : ''} • Lv.{p.level ?? 1}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// =========================================================================
// 8. MODAL PANEL ADMIN EKSKLUSIF [ILKOM 1]
// =========================================================================
interface AdminModalProps {
  players: PlayerState[];
  selfId: string | null;
  selfSlot?: SlotId;
  isOwnerAdmin?: boolean;
  special: SpecialZonesState | null;
  nightMarketOpen: boolean;
  onToggleAdminNightMarket: (open: boolean) => void;
  onAdminKick: (targetPlayerId: string) => void;
  onReclaimIlkom1?: () => void;
  onClose: () => void;
}

export function AdminModal({
  players,
  selfId,
  selfSlot,
  isOwnerAdmin = false,
  special,
  nightMarketOpen,
  onToggleAdminNightMarket,
  onAdminKick,
  onReclaimIlkom1,
  onClose,
}: AdminModalProps) {
  const kickable = players.filter((p) => p.id !== selfId);
  const forceOpen = Boolean(special?.adminForceNightMarketOpen);

  return (
    <ModalShell
      title="👑 Panel Admin [ILKOM 1]"
      subtitle={`Kelola penghuni & event dunia (${players.length}/8 online)`}
      ariaLabel="Panel Admin Ruangan"
      maxWidth={460}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      {isOwnerAdmin && selfSlot !== 'ilkom_1' && onReclaimIlkom1 && (
        <div className="settings-block" style={{ marginBottom: 10 }}>
          <div className="settings-block-head">
            <span>👑 Kepemilikan Kamar [ILKOM 1]</span>
          </div>
          <button
            type="button"
            className="ui-btn ui-btn-primary compact full-width"
            onClick={() => {
              onReclaimIlkom1();
              onClose();
            }}
          >
            👑 Ambil Alih &amp; Masuk ke Kamar [ILKOM 1]
          </button>
        </div>
      )}

      <div className="settings-block" style={{ marginBottom: 10 }}>
        <div className="settings-block-head">
          <span>🏮 Pasar Malam (Jadwal 19:00 – 03:00)</span>
          <span className={`settings-pill ${nightMarketOpen ? 'on' : 'off'}`}>
            {nightMarketOpen ? 'BUKA' : 'TUTUP'}
          </span>
        </div>
        <button
          type="button"
          className={`ui-btn compact full-width ${forceOpen ? 'ui-btn-accent' : 'ui-btn-secondary'}`}
          onClick={() => onToggleAdminNightMarket(!forceOpen)}
        >
          {forceOpen
            ? '🏮 Buka Paksa Pasar Malam: ON (Klik untuk Kembali Normal)'
            : '🏮 Paksa Buka Pasar Malam Sekarang (Mode Tes)'}
        </button>
      </div>

      {kickable.length === 0 ? (
        <div className="coliving-empty-note">
          Belum ada penghuni lain di ruangan ini. Kamu dapat mengeluarkan penghuni lain dari sini
          atau langsung klik karakter mereka di peta.
        </div>
      ) : (
        <div className="admin-player-list">
          {kickable.map((p) => {
            const sm = SLOTS[p.avatar.slot] ?? SLOTS.ilkom_2;
            return (
              <div key={p.id} className="admin-player-row">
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
                <div className="admin-player-meta">
                  <strong>{p.nickname}</strong>
                  <small>
                    {sm.roomName} • Lv.{p.level ?? 1}
                  </small>
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn-danger compact"
                  onClick={() => onAdminKick(p.id)}
                >
                  🚪 Kick
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// =========================================================================
// 9. MODAL MINIMAP & PETA DUNIA (Dipakai di layar kecil / HP agar tidak menimpa HUD)
// =========================================================================
interface MinimapModalProps {
  players: PlayerState[];
  selfId: string | null;
  selfZoneId: WorldZoneId;
  currentZoneId: MapZoneId | null;
  special?: SpecialZonesState | null;
  nightMarketOpen?: boolean;
  hideOtherPlayers?: boolean;
  onNavigateZone: (zoneId: MapZoneId) => void;
  onNavigateRooftopSpot?: (gx: number, gy: number) => void;
  onNavigateStreetSpot?: (gx: number, gy: number) => void;
  onNavigateBeachSpot?: (gx: number, gy: number) => void;
  onNavigateForestSpot?: (gx: number, gy: number) => void;
  onNavigateNightMarketSpot?: (gx: number, gy: number) => void;
  onNavigateCaveSpot?: (gx: number, gy: number) => void;
  onTravelZone: (targetZoneId: WorldZoneId) => void;
  onSamperinPlayer: (targetPlayerId: string) => void;
  onClose: () => void;
}

export function MinimapModal({
  players,
  selfId,
  selfZoneId,
  currentZoneId,
  special,
  nightMarketOpen,
  hideOtherPlayers = false,
  onNavigateZone,
  onNavigateRooftopSpot,
  onNavigateStreetSpot,
  onNavigateBeachSpot,
  onNavigateForestSpot,
  onNavigateNightMarketSpot,
  onNavigateCaveSpot,
  onTravelZone,
  onSamperinPlayer,
  onClose,
}: MinimapModalProps) {
  return (
    <ModalShell
      title={`🗺️ Denah & Peta Dunia (${players.length}/8)`}
      subtitle="Ketuk area untuk jalan otomatis (A*) atau pindah zona di tab 🌍 Dunia"
      ariaLabel="Minimap & Peta Dunia"
      maxWidth={440}
      onClose={onClose}
      footer={
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onClose}>
          Tutup Peta
        </button>
      }
    >
      <MinimapRadar
        players={players}
        selfId={selfId}
        selfZoneId={selfZoneId}
        currentZoneId={currentZoneId}
        special={special}
        nightMarketOpen={nightMarketOpen}
        hideOtherPlayers={hideOtherPlayers}
        onNavigateZone={(z) => {
          onNavigateZone(z);
          onClose();
        }}
        onNavigateRooftopSpot={(gx, gy) => {
          onNavigateRooftopSpot?.(gx, gy);
          onClose();
        }}
        onNavigateStreetSpot={(gx, gy) => {
          onNavigateStreetSpot?.(gx, gy);
          onClose();
        }}
        onNavigateBeachSpot={(gx, gy) => {
          onNavigateBeachSpot?.(gx, gy);
          onClose();
        }}
        onNavigateForestSpot={(gx, gy) => {
          onNavigateForestSpot?.(gx, gy);
          onClose();
        }}
        onNavigateNightMarketSpot={(gx, gy) => {
          onNavigateNightMarketSpot?.(gx, gy);
          onClose();
        }}
        onNavigateCaveSpot={(gx, gy) => {
          onNavigateCaveSpot?.(gx, gy);
          onClose();
        }}
        onTravelZone={(z) => {
          onTravelZone(z);
          onClose();
        }}
        onSamperinPlayer={(pid) => {
          onSamperinPlayer(pid);
          onClose();
        }}
      />
    </ModalShell>
  );
}
