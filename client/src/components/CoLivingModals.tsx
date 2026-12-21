import { useEffect, useState } from 'react';
import {
  COOKING_RECIPES,
  CROP_LIST,
  INGREDIENT_LIST,
  RECIPE_BY_ID,
  type RecipeDef,
} from '../config/roomLayout';
import { soundManager } from '../engine/soundManager';
import type { CropId, FridgeState, IngredientId, RecipeId } from '../types';

function canCookRecipe(recipe: RecipeDef, inv: Record<IngredientId, number>): boolean {
  if (recipe.requiresAnyFish) {
    if ((inv.ikan_nila ?? 0) < 1 && (inv.ikan_mas ?? 0) < 1) return false;
  }
  for (const [ing, qty] of Object.entries(recipe.ingredients) as Array<[IngredientId, number]>) {
    if ((inv[ing] ?? 0) < qty) return false;
  }
  return true;
}

// =========================================================================
// 1. MODAL KULKAS BERSAMA (Lihat Stok Bahan + Ambil & Makan Masakan Teman)
// =========================================================================
interface FridgeModalProps {
  fridge: FridgeState;
  selfHunger: number;
  onEatDish: (dishUid: string) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Array<{ id: 'pokok' | 'kebun' | 'kolam' | 'ternak'; label: string }> = [
  { id: 'pokok', label: '🍚 Bahan Pokok (Auto-Restock)' },
  { id: 'kebun', label: '🌱 Hasil Kebun Bersama' },
  { id: 'kolam', label: '🎣 Hasil Kolam Ikan' },
  { id: 'ternak', label: '🐔 Hasil Ternak Ayam' },
];

export function FridgeModal({ fridge, selfHunger, onEatDish, onClose }: FridgeModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-card modal-sheet coliving-modal"
        role="dialog"
        aria-label="Kulkas Bersama"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>🧊 Kulkas Bersama</h2>
            <p className="modal-subtitle">
              Stok patungan satu apartemen • Laparmu saat ini: <strong>{selfHunger}%</strong>
            </p>
          </div>
          <button type="button" className="pixel-btn ghost compact" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body-scroll coliving-modal-body">
          {/* Rak Makanan Matang */}
          <section className="coliving-section">
            <h3 className="coliving-section-title">
              🍽️ Rak Makanan Matang ({fridge.cookedDishes.length})
            </h3>
            {fridge.cookedDishes.length === 0 ? (
              <div className="coliving-empty-note">
                Belum ada masakan matang. Yuk masak di Kompor sebelah! 🍳
              </div>
            ) : (
              <div className="cooked-dish-list">
                {fridge.cookedDishes.map((dish) => {
                  const rec = RECIPE_BY_ID[dish.recipeId];
                  if (!rec) return null;
                  return (
                    <div key={dish.uid} className="cooked-dish-row">
                      <span className="dish-icon">{rec.icon}</span>
                      <div className="dish-meta">
                        <strong>{rec.name}</strong>
                        <small>
                          Buatan {dish.cookedBy} • +{rec.hungerRestore} Lapar
                        </small>
                      </div>
                      <button
                        type="button"
                        className="pixel-btn primary compact"
                        onClick={() => {
                          onEatDish(dish.uid);
                          onClose();
                        }}
                      >
                        🍽️ Makan
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Stok Bahan Mentah */}
          <section className="coliving-section">
            <h3 className="coliving-section-title">📦 Stok Bahan Mentah</h3>
            <div className="fridge-category-grid">
              {CATEGORY_LABELS.map((cat) => {
                const items = INGREDIENT_LIST.filter((i) => i.category === cat.id);
                return (
                  <div key={cat.id} className="fridge-cat-card">
                    <div className="fridge-cat-label">{cat.label}</div>
                    <div className="fridge-ing-chips">
                      {items.map((item) => {
                        const qty = fridge.ingredients[item.id] ?? 0;
                        return (
                          <div
                            key={item.id}
                            className={`fridge-ing-chip ${qty === 0 ? 'empty' : ''}`}
                          >
                            <span>{item.icon}</span>
                            <span className="ing-name">{item.name}</span>
                            <strong className="ing-qty">x{qty}</strong>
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
// 2. MODAL KOMPOR MASAK (6 Resep + Animasi 3 Detik + Makan / Simpan Kulkas)
// =========================================================================
interface CookingModalProps {
  fridge: FridgeState;
  onStartCookingAnim: () => void;
  onCancelCookingAnim: () => void;
  onFinishCook: (recipeId: RecipeId, eatImmediately: boolean) => void;
  onClose: () => void;
}

export function CookingModal({
  fridge,
  onStartCookingAnim,
  onCancelCookingAnim,
  onFinishCook,
  onClose,
}: CookingModalProps) {
  const [cookingRecipeId, setCookingRecipeId] = useState<RecipeId | null>(null);
  const [cookProgress, setCookProgress] = useState(0);
  const [readyRecipeId, setReadyRecipeId] = useState<RecipeId | null>(null);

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
        setReadyRecipeId(cookingRecipeId);
        setCookingRecipeId(null);
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [cookingRecipeId]);

  const handleBeginCook = (recipeId: RecipeId) => {
    setCookProgress(0);
    setReadyRecipeId(null);
    setCookingRecipeId(recipeId);
    soundManager.playCookSizzle();
    onStartCookingAnim();
  };

  const handleClose = () => {
    if (cookingRecipeId || readyRecipeId) {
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
              Gunakan bahan dari Kulkas Bersama untuk memasak hidangan hangat!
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
              <div className="cooking-big-icon">{activeRecipe.icon}</div>
              <h3>🔥 Sedang Memasak {activeRecipe.name}...</h3>
              <p>Aroma harum mulai menyebar ke seluruh ruang tengah!</p>
              <div className="cook-bar-track">
                <div className="cook-bar-fill" style={{ width: `${cookProgress}%` }} />
              </div>
              <small>{cookProgress}%</small>
            </div>
          ) : readyRecipeId && activeRecipe ? (
            <div className="cooking-progress-box ready">
              <div className="cooking-big-icon">{activeRecipe.icon}</div>
              <h3>✨ {activeRecipe.name} Matang!</h3>
              <p>
                Memulihkan <strong>+{activeRecipe.hungerRestore} Lapar</strong>. Mau langsung
                disantap atau disimpan ke Kulkas untuk teman?
              </p>
              <div className="cook-ready-actions">
                <button
                  type="button"
                  className="pixel-btn primary"
                  onClick={() => {
                    onFinishCook(readyRecipeId, true);
                    onClose();
                  }}
                >
                  🍽️ Langsung Makan
                </button>
                <button
                  type="button"
                  className="pixel-btn secondary"
                  onClick={() => {
                    onFinishCook(readyRecipeId, false);
                    onClose();
                  }}
                >
                  🧊 Simpan ke Kulkas
                </button>
              </div>
            </div>
          ) : (
            <div className="recipe-grid">
              {COOKING_RECIPES.map((rec) => {
                const ok = canCookRecipe(rec, fridge.ingredients);
                const fishCount =
                  (fridge.ingredients.ikan_nila ?? 0) + (fridge.ingredients.ikan_mas ?? 0);
                return (
                  <div key={rec.id} className={`recipe-card ${ok ? '' : 'missing'}`}>
                    <div className="recipe-top">
                      <span className="recipe-icon">{rec.icon}</span>
                      <div className="recipe-info">
                        <strong>{rec.name}</strong>
                        <span className="recipe-restore">🍗 +{rec.hungerRestore} Lapar</span>
                      </div>
                    </div>
                    <div className="recipe-req-row">
                      {rec.requiresAnyFish && (
                        <span className={`req-badge ${fishCount >= 1 ? 'ok' : 'short'}`}>
                          🐟 Ikan ({fishCount}/1)
                        </span>
                      )}
                      {(Object.entries(rec.ingredients) as Array<[IngredientId, number]>).map(
                        ([ing, qty]) => {
                          const have = fridge.ingredients[ing] ?? 0;
                          const meta = INGREDIENT_LIST.find((i) => i.id === ing);
                          return (
                            <span
                              key={ing}
                              className={`req-badge ${have >= qty ? 'ok' : 'short'}`}
                            >
                              {meta?.icon} {meta?.name} ({have}/{qty})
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
// 3. MODAL PILIH BIBIT KEBUN (5 Bibit Gratis untuk Petak Tanah Kosong)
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
            <p className="modal-subtitle">Semua bibit gratis! Siram agar tumbuh 40% lebih cepat.</p>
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
                <span className="seed-icon">{crop.icon}</span>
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
