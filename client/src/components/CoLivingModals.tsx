import { useEffect, useMemo, useState } from 'react';
import {
  COOKING_RECIPES,
  CROP_LIST,
  INGREDIENT_LIST,
  ITEM_CATALOG,
  MAX_INVENTORY_SLOTS,
  RECIPE_BY_ID,
  type RecipeDef,
} from '../config/roomLayout';
import { getItemSpriteDataUrl } from '../engine/itemSprite';
import { soundManager } from '../engine/soundManager';
import type {
  CropId,
  FishingRecordEntry,
  FridgeState,
  IngredientId,
  InventoryItem,
  ItemId,
  RecipeId,
} from '../types';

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
  selfHunger: number;
  onHold: (itemId: ItemId | null) => void;
  onEat: (itemId: ItemId) => void;
  onPlaceOnTable: (recipeId: RecipeId) => void;
  onDiscard: (itemId: ItemId, qty: number) => void;
  onClose: () => void;
}

export function InventoryModal({
  inventory,
  heldItem,
  nearDiningTable,
  selfHunger,
  onHold,
  onEat,
  onPlaceOnTable,
  onDiscard,
  onClose,
}: InventoryModalProps) {
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(
    inventory[0]?.itemId ?? null
  );

  // Jaga agar item terpilih tetap valid jika stack habis terpakai
  const selectedEntry =
    inventory.find((i) => i.itemId === selectedItemId) ?? inventory[0] ?? null;
  const selectedMeta = selectedEntry ? ITEM_CATALOG[selectedEntry.itemId] : null;
  const isHeldSelected = Boolean(selectedEntry && heldItem === selectedEntry.itemId);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-card modal-sheet coliving-modal inventory-modal"
        role="dialog"
        aria-label="Tas Pribadi"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>
              🎒 Tas Pribadi ({inventory.length}/{MAX_INVENTORY_SLOTS})
            </h2>
            <p className="modal-subtitle">
              Tersimpan otomatis pada kamar/slotmu • Lapar: <strong>{selfHunger}%</strong>
            </p>
          </div>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll coliving-modal-body">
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
                  {isHeld && <span className="inv-held-badge" title="Sedang dipegang">✋</span>}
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
                    {selectedMeta.isCookedDish
                      ? `Masakan Matang • 🍗 +${selectedMeta.hungerRestore ?? 40} Lapar`
                      : selectedMeta.edible
                        ? `Bisa Dimakan Segar • 🍗 +${selectedMeta.hungerRestore ?? 16} Lapar`
                        : selectedMeta.isRawFish
                          ? 'Hasil Kolam • Bisa dimasak atau iseng disuapkan ke teman!'
                          : selectedMeta.category === 'sampah'
                            ? 'Item Iseng Kolam • Bisa dibuang untuk mengosongkan slot'
                            : selectedMeta.category === 'jurusan'
                              ? 'Item Khas Jurusan • Bisa dipegang atau diberikan ke teman!'
                              : 'Bahan Dapur • Simpan di Kulkas atau olah di Kompor'}
                  </small>
                </div>
              </div>

              <div className="inv-inspector-actions">
                <button
                  type="button"
                  className={`pixel-btn compact ${isHeldSelected ? 'zoom-active' : 'secondary'}`}
                  onClick={() => onHold(isHeldSelected ? null : selectedEntry.itemId)}
                >
                  {isHeldSelected ? '✋ Lepas' : '✋ Pegang'}
                </button>

                {selectedMeta.edible && (
                  <button
                    type="button"
                    className="pixel-btn compact primary"
                    onClick={() => onEat(selectedEntry.itemId)}
                  >
                    🍽️ Makan (+{selectedMeta.hungerRestore ?? 16})
                  </button>
                )}

                {selectedMeta.isCookedDish && (
                  <button
                    type="button"
                    disabled={!nearDiningTable}
                    className={`pixel-btn compact ${nearDiningTable ? 'primary' : 'ghost'}`}
                    title={
                      nearDiningTable
                        ? 'Taruh di Meja Makan 8 Kursi agar bisa dimakan bareng teman (3 porsi)'
                        : 'Dekati Meja Makan 8 Kursi untuk menaruh hidangan'
                    }
                    onClick={() => {
                      onPlaceOnTable(selectedEntry.itemId as RecipeId);
                      onClose();
                    }}
                  >
                    🍲 Taruh di Meja
                  </button>
                )}

                <button
                  type="button"
                  className="pixel-btn compact danger"
                  onClick={() => onDiscard(selectedEntry.itemId, 1)}
                >
                  🗑️ Buang 1
                </button>
                {selectedEntry.qty > 1 && (
                  <button
                    type="button"
                    className="pixel-btn compact ghost"
                    onClick={() => onDiscard(selectedEntry.itemId, selectedEntry.qty)}
                  >
                    Buang Semua
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="coliving-empty-note">
              Tasmu masih kosong. Yuk panen di Kebun Bersama, mancing di Kolam Ikan, ambil telur
              Ayam, atau masak di Kompor! 🌱🎣🍳
            </div>
          )}
        </div>

        <div className="modal-footer-sticky">
          <span className="modal-footer-hint">Shortcut PC: tekan I atau B</span>
          <button type="button" className="pixel-btn secondary" onClick={onClose}>
            Tutup Tas
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 2. MODAL KULKAS BERSAMA 2 KOLOM (Transfer 2 Arah: Tas Pribadi <-> Kulkas)
// =========================================================================
interface FridgeModalProps {
  inventory: InventoryItem[];
  fridge: FridgeState;
  selfHunger: number;
  nearDiningTable: boolean;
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
  onDeposit,
  onDepositAllRaw,
  onWithdraw,
  onEatDish,
  onPlaceFridgeDishOnTable,
  onClose,
}: FridgeModalProps) {
  const depositableBagItems = inventory.filter((entry) => {
    const meta = ITEM_CATALOG[entry.itemId];
    return meta && (meta.isRawMaterial || meta.isCookedDish);
  });
  const hasRawMaterials = inventory.some((entry) => ITEM_CATALOG[entry.itemId]?.isRawMaterial);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-card modal-sheet coliving-modal fridge-two-col-modal"
        role="dialog"
        aria-label="Kulkas Bersama — Transfer 2 Arah"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>🧊 Kulkas Bersama ↔ 🎒 Tas Pribadi</h2>
            <p className="modal-subtitle">
              Pindahkan bahan/masakan 2 arah • Lapar: <strong>{selfHunger}%</strong>
            </p>
          </div>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll coliving-modal-body">
          <div className="fridge-two-col-grid">
            {/* KOLOM KIRI: TAS PRIBADI */}
            <section className="fridge-col-pane">
              <div className="fridge-pane-head">
                <h3 className="coliving-section-title">
                  🎒 Tas Pribadi ({inventory.length}/{MAX_INVENTORY_SLOTS})
                </h3>
                <button
                  type="button"
                  disabled={!hasRawMaterials}
                  className={`pixel-btn compact full-width ${hasRawMaterials ? 'primary' : 'ghost'}`}
                  onClick={onDepositAllRaw}
                >
                  📦 Simpan Semua Bahan Mentah →
                </button>
              </div>

              {depositableBagItems.length === 0 ? (
                <div className="coliving-empty-note">
                  Tidak ada bahan mentah atau masakan di tasmu untuk disimpan ke Kulkas.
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
                            className="pixel-btn secondary compact tiny-btn"
                            onClick={() => onDeposit(entry.itemId, 1, false)}
                            title="Simpan 1 ke Kulkas"
                          >
                            Simpan 1
                          </button>
                          {entry.qty > 1 && (
                            <button
                              type="button"
                              className="pixel-btn ghost compact tiny-btn"
                              onClick={() => onDeposit(entry.itemId, entry.qty, true)}
                              title="Simpan semua ke Kulkas"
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

            {/* KOLOM KANAN: KULKAS BERSAMA */}
            <section className="fridge-col-pane">
              <h3 className="coliving-section-title">
                🧊 Kulkas Bersama • 🍽️ Masakan ({fridge.cookedDishes.length})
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
                        <PixelItemIcon itemId={dish.recipeId} size={26} />
                        <div className="transfer-row-meta">
                          <strong>{rec.name}</strong>
                          <small>
                            {dish.cookedBy} • +{rec.hungerRestore}
                          </small>
                        </div>
                        <div className="transfer-row-btns">
                          <button
                            type="button"
                            className="pixel-btn primary compact tiny-btn"
                            onClick={() => {
                              onEatDish(dish.uid);
                              onClose();
                            }}
                          >
                            🍽️ Makan
                          </button>
                          <button
                            type="button"
                            className="pixel-btn secondary compact tiny-btn"
                            onClick={() => {
                              onPlaceFridgeDishOnTable(dish.recipeId, dish.uid);
                              onClose();
                            }}
                            title={
                              nearDiningTable
                                ? 'Taruh di Meja Makan 8 Kursi'
                                : 'Taruh di Meja Makan Dapur Bersama'
                            }
                          >
                            🍲 Meja
                          </button>
                          <button
                            type="button"
                            className="pixel-btn ghost compact tiny-btn"
                            onClick={() => onWithdraw(dish.recipeId, 1, false)}
                            title="Ambil 1 ke Tas Pribadi"
                          >
                            ← Tas
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <h3 className="coliving-section-title" style={{ marginTop: 10 }}>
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
                                className="pixel-btn secondary compact tiny-btn"
                                onClick={() => onWithdraw(item.id, 1, false)}
                              >
                                ← 1
                              </button>
                              {qty > 1 && (
                                <button
                                  type="button"
                                  className="pixel-btn ghost compact tiny-btn"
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
          </div>
        </div>

        <div className="modal-footer-sticky">
          <button type="button" className="pixel-btn secondary" onClick={onClose}>
            Tutup Kulkas
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 3. MODAL KOMPOR MASAK (Gabungan Tas + Kulkas -> Hasil Masuk Tas Pribadi!)
// =========================================================================
interface CookingModalProps {
  inventory: InventoryItem[];
  fridge: FridgeState;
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
        // Langsung kirim hasil masak ke Tas Pribadi di server (+25 EXP)!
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
    if (cookingRecipeId) {
      onCancelCookingAnim();
    }
    onClose();
  };

  const activeRecipe = cookingRecipeId
    ? RECIPE_BY_ID[cookingRecipeId]
    : readyRecipeId
      ? RECIPE_BY_ID[readyRecipeId]
      : null;

  return (
    <div className="modal-backdrop" onClick={cookingRecipeId ? undefined : handleClose}>
      <div
        className="pixel-card modal-sheet coliving-modal"
        role="dialog"
        aria-label="Kompor Masak Bersama"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>🍳 Kompor Dapur Bersama</h2>
            <p className="modal-subtitle">
              Memakai bahan dari <strong>Tas Pribadi</strong> dulu lalu <strong>Kulkas Bersama</strong> •
              Hasil masuk Tas (+25 EXP)
            </p>
          </div>
          {!cookingRecipeId && (
            <button type="button" className="pixel-btn ghost compact" onClick={handleClose}>
              ✕
            </button>
          )}
        </div>

        <div className="modal-body-scroll coliving-modal-body">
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
                Memulihkan <strong>+{activeRecipe.hungerRestore} Lapar</strong>. Mau langsung
                makan, sajikan ke Meja Makan 8 Kursi, atau simpan di Tas dulu?
              </p>
              <div className="cook-ready-actions">
                <button
                  type="button"
                  className="pixel-btn primary"
                  onClick={() => {
                    onEatFromBag(readyRecipeId);
                    onClose();
                  }}
                >
                  🍽️ Langsung Makan
                </button>
                <button
                  type="button"
                  className="pixel-btn secondary"
                  onClick={() => {
                    onPlaceOnTableFromBag(readyRecipeId);
                    onClose();
                  }}
                >
                  🍲 Taruh di Meja Makan
                </button>
                <button type="button" className="pixel-btn ghost" onClick={onClose}>
                  🎒 Simpan di Tas
                </button>
              </div>
            </div>
          ) : (
            <div className="recipe-grid">
              {COOKING_RECIPES.map((rec) => {
                const ok = canCookCombined(rec, bagMap, fridge.ingredients);
                const fishBag = (bagMap.ikan_nila ?? 0) + (bagMap.ikan_mas ?? 0);
                const fishFridge =
                  (fridge.ingredients.ikan_nila ?? 0) + (fridge.ingredients.ikan_mas ?? 0);
                const fishTotal = fishBag + fishFridge;
                return (
                  <div key={rec.id} className={`recipe-card ${ok ? '' : 'missing'}`}>
                    <div className="recipe-top">
                      <PixelItemIcon itemId={rec.id} size={32} />
                      <div className="recipe-info">
                        <strong>{rec.name}</strong>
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
                      className={`pixel-btn compact full-width ${ok ? 'primary' : 'ghost'}`}
                      onClick={() => handleBeginCook(rec.id)}
                    >
                      {ok ? '🔥 Masak (3 dtk)' : 'Bahan Kurang'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!cookingRecipeId && !readyRecipeId && (
          <div className="modal-footer-sticky">
            <button type="button" className="pixel-btn secondary" onClick={handleClose}>
              Tutup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 4. MODAL PILIH BIBIT KEBUN (5 Bibit Gratis + Sprite Pixel)
// =========================================================================
interface SeedPickerModalProps {
  plotId: number;
  onPlant: (plotId: number, crop: CropId) => void;
  onClose: () => void;
}

export function SeedPickerModal({ plotId, onPlant, onClose }: SeedPickerModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-card modal-sheet seed-modal"
        role="dialog"
        aria-label="Pilih Bibit Kebun Bersama"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>🌱 Tanam di Petak #{plotId + 1}</h2>
            <p className="modal-subtitle">
              Semua bibit gratis! Hasil panen masuk ke Tas Pribadi (+15 EXP).
            </p>
          </div>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll coliving-modal-body">
          <div className="seed-grid">
            {CROP_LIST.map((crop) => (
              <button
                key={crop.id}
                type="button"
                className="seed-choice-btn pixel-btn secondary"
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
        </div>

        <div className="modal-footer-sticky">
          <button type="button" className="pixel-btn ghost" onClick={onClose}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 5. MODAL PAPAN REKOR MANCING (Top 3 Tangkapan Terberat)
// =========================================================================
interface FishingRecordsModalProps {
  records: FishingRecordEntry[];
  onClose: () => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function FishingRecordsModal({ records, onClose }: FishingRecordsModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-card modal-sheet seed-modal"
        role="dialog"
        aria-label="Papan Rekor Mancing"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>🏆 Papan Rekor Mancing</h2>
            <p className="modal-subtitle">
              3 tangkapan ikan/udang terberat di Kolam Ikan • Rekor baru = bonus +30 EXP!
            </p>
          </div>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll coliving-modal-body">
          {records.length === 0 ? (
            <div className="coliving-empty-note">
              Belum ada rekor tangkapan. Mancing dari sisi mana pun di Kolam Ikan untuk mencetak
              rekor pertama! 🎣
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
        </div>

        <div className="modal-footer-sticky">
          <button type="button" className="pixel-btn secondary" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 6. MODAL PILIH ITEM UNTUK BERI KE TAS TEMAN ATAU SUAPI / BERI MAKAN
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
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-card modal-sheet seed-modal"
        role="dialog"
        aria-label={mode === 'feed' ? `Beri makan ${targetNickname}` : `Beri item ke ${targetNickname}`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>
              {mode === 'feed'
                ? `🍽️ Beri Makan ${targetNickname}`
                : `🎁 Beri Item ke ${targetNickname}`}
            </h2>
            <p className="modal-subtitle">
              {mode === 'feed'
                ? 'Pilih masakan, sayur/buah segar, atau ikan mentah (iseng! 😂) dari Tasmu.'
                : 'Item langsung berpindah ke Tas Pribadi teman (+10 EXP).'}
            </p>
          </div>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll coliving-modal-body">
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
                    className="pixel-btn secondary social-item-btn"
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
        </div>

        <div className="modal-footer-sticky">
          <button type="button" className="pixel-btn ghost" onClick={onClose}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
