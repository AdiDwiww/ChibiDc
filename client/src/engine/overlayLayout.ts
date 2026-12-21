export interface OverlaySubBox {
  halfW: number;
  /** Offset Y relatif terhadap anchor bottom (negatif = ke atas) */
  relTop: number;
  /** Offset Y relatif terhadap anchor bottom (0 untuk nametag, negatif untuk balon chat) */
  relBottom: number;
}

export interface OverlayLayoutItem {
  id: string;
  cx: number;
  baseBottomY: number;
  isSelf: boolean;
  isSpeaking: boolean;
  subBoxes: OverlaySubBox[];
}

export interface OverlayResolvedItem {
  id: string;
  cx: number;
  baseBottomY: number;
  resolvedBottomY: number;
  offsetY: number;
  zIndex: number;
}

interface PlacedRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const DEFAULT_PAD_X = 4;
const DEFAULT_PAD_Y = 5;
const MAX_PUSH_ITERATIONS = 24;

/**
 * Menyelesaikan potensi tabrakan bounding-box untuk seluruh nametag & balon chat pemain.
 * - Mengurutkan karakter dari paling depan (baseBottomY terbesar) ke belakang agar karakter depan
 *   tetap melekat erat di atas kepalanya, sementara teks yang bertumbukan digeser halus ke atas.
 * - Setiap sub-box (nametag & balon chat) dicek terpisah terhadap semua box yang sudah terpasang
 *   dengan padding vertikal 5px (4px–6px) dan margin horizontal 4px.
 */
export function resolveOverlayCollisions(
  items: OverlayLayoutItem[],
  padX: number = DEFAULT_PAD_X,
  padY: number = DEFAULT_PAD_Y
): Map<string, OverlayResolvedItem> {
  const sorted = [...items].sort((a, b) => {
    const dy = b.baseBottomY - a.baseBottomY;
    if (Math.abs(dy) > 1.5) return dy;
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  const placedRects: PlacedRect[] = [];
  const results = new Map<string, OverlayResolvedItem>();

  sorted.forEach((item, idx) => {
    let resolvedBottomY = item.baseBottomY;

    for (let iter = 0; iter < MAX_PUSH_ITERATIONS; iter++) {
      let pushed = false;

      for (const sb of item.subBoxes) {
        const left = item.cx - sb.halfW - padX;
        const right = item.cx + sb.halfW + padX;
        const top = resolvedBottomY + sb.relTop;
        const bottom = resolvedBottomY + sb.relBottom;

        for (const pr of placedRects) {
          if (
            left < pr.right &&
            right > pr.left &&
            top < pr.bottom + padY &&
            bottom > pr.top - padY
          ) {
            const candidateBottom = pr.top - padY - sb.relBottom;
            if (candidateBottom < resolvedBottomY - 0.05) {
              resolvedBottomY = candidateBottom;
              pushed = true;
            }
          }
        }
      }

      if (!pushed) break;
    }

    for (const sb of item.subBoxes) {
      placedRects.push({
        left: item.cx - sb.halfW,
        right: item.cx + sb.halfW,
        top: resolvedBottomY + sb.relTop,
        bottom: resolvedBottomY + sb.relBottom,
      });
    }

    const zIndex = item.isSelf ? 19 : item.isSpeaking ? 18 : 17 - Math.min(7, idx);

    results.set(item.id, {
      id: item.id,
      cx: item.cx,
      baseBottomY: item.baseBottomY,
      resolvedBottomY,
      offsetY: resolvedBottomY - item.baseBottomY,
      zIndex,
    });
  });

  return results;
}
