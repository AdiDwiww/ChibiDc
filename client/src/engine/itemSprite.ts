import type { ItemId } from '../types';

export type SpriteItemKey = ItemId | 'empty_plate';
export const ITEM_SPRITE_SIZE = 16;

const canvasCache = new Map<SpriteItemKey, HTMLCanvasElement>();
const urlCache = new Map<SpriteItemKey, string>();

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function applyPixelOutline(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const src = ctx.getImageData(0, 0, w, h);
  const dst = ctx.createImageData(w, h);
  const s = src.data;
  const d = dst.data;

  // Outline gelap 1px #1b1624 -> (27, 22, 36)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (s[idx + 3] > 0) {
        d[idx] = s[idx];
        d[idx + 1] = s[idx + 1];
        d[idx + 2] = s[idx + 2];
        d[idx + 3] = s[idx + 3];
        continue;
      }
      let hasNeighbor = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && s[(ny * w + nx) * 4 + 3] > 0) {
          hasNeighbor = true;
          break;
        }
      }
      if (hasNeighbor) {
        d[idx] = 27;
        d[idx + 1] = 22;
        d[idx + 2] = 36;
        d[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(dst, 0, 0);
}

function drawItemPixels(ctx: CanvasRenderingContext2D, id: SpriteItemKey): void {
  switch (id) {
    // ================= HASIL KOLAM IKAN =================
    case 'ikan_nila': {
      // Badan ikan oval biru-perak/abu, sirip punggung, ekor bercabang, garis insang & mata
      px(ctx, 5, 4, 5, 1, '#64748b'); // sirip punggung
      px(ctx, 4, 5, 8, 6, '#94a3b8'); // badan utama
      px(ctx, 3, 6, 10, 4, '#cbd5e1'); // sisi perak
      px(ctx, 5, 6, 6, 2, '#60a5fa'); // aksen biru atas
      px(ctx, 5, 9, 5, 2, '#e2e8f0'); // perut terang
      px(ctx, 7, 11, 2, 1, '#64748b'); // sirip bawah
      // Ekor bercabang di kiri
      px(ctx, 1, 5, 2, 2, '#64748b');
      px(ctx, 2, 7, 1, 2, '#94a3b8');
      px(ctx, 1, 9, 2, 2, '#64748b');
      // Garis insang & mata hitam
      px(ctx, 9, 6, 1, 4, '#475569');
      px(ctx, 11, 7, 1, 1, '#1b1624');
      px(ctx, 11, 6, 1, 1, '#ffffff');
      break;
    }

    case 'ikan_mas': {
      // Badan gemuk oranye-emas cerah + sirip ekor lebar berkilau
      px(ctx, 6, 3, 4, 2, '#f59e0b'); // sirip punggung
      px(ctx, 5, 5, 8, 7, '#fb923c'); // badan gemuk
      px(ctx, 6, 5, 6, 5, '#facc15'); // kilau emas
      px(ctx, 7, 6, 3, 2, '#fef08a'); // highlight sisik
      px(ctx, 7, 11, 3, 2, '#ea580c'); // sirip bawah
      // Ekor lebar berkibar di kiri
      px(ctx, 1, 4, 3, 3, '#fde047');
      px(ctx, 2, 7, 3, 2, '#f97316');
      px(ctx, 1, 9, 3, 3, '#fde047');
      // Mata & mulut mungil
      px(ctx, 11, 7, 1, 2, '#1b1624');
      px(ctx, 11, 7, 1, 1, '#ffffff');
      px(ctx, 13, 8, 1, 2, '#ea580c');
      break;
    }

    case 'udang': {
      // Wujud melengkung bentuk C warna merah-oranye bergaris segmen putih + ekor kipas + antena
      px(ctx, 6, 3, 5, 3, '#fb7185'); // kepala melengkung atas
      px(ctx, 9, 4, 3, 3, '#f97316');
      px(ctx, 10, 6, 3, 4, '#ea580c'); // punggung C
      px(ctx, 8, 9, 4, 3, '#f97316'); // badan bawah
      px(ctx, 5, 10, 4, 3, '#fb923c'); // lekuk bawah
      // Garis segmen putih khas udang
      px(ctx, 10, 6, 2, 1, '#fff7ed');
      px(ctx, 10, 9, 2, 1, '#fff7ed');
      px(ctx, 7, 10, 1, 2, '#fff7ed');
      // Ekor kipas di kiri bawah
      px(ctx, 2, 10, 3, 2, '#ef4444');
      px(ctx, 3, 12, 2, 2, '#fca5a5');
      // Antena tipis & mata
      px(ctx, 3, 3, 3, 1, '#fca5a5');
      px(ctx, 4, 5, 2, 1, '#fca5a5');
      px(ctx, 7, 4, 1, 1, '#1b1624');
      break;
    }

    case 'sepatu_bot': {
      // Boot karet coklat tua lusuh dengan sol gelap
      px(ctx, 5, 2, 5, 2, '#92400e'); // kerah atas
      px(ctx, 5, 4, 5, 6, '#78350f'); // betis boot
      px(ctx, 6, 5, 2, 4, '#a16207'); // highlight lusuh
      px(ctx, 5, 9, 8, 3, '#78350f'); // ujung kaki
      px(ctx, 10, 10, 3, 2, '#92400e');
      px(ctx, 4, 12, 10, 2, '#292524'); // sol gelap tebal
      break;
    }

    // ================= SAYURAN, BUAH, & BAHAN MENTAH =================
    case 'tomat': {
      // Bulat merah terang + kelopak daun hijau + highlight putih 1px
      px(ctx, 7, 2, 2, 2, '#15803d'); // tangkai
      px(ctx, 5, 4, 6, 2, '#22c55e'); // kelopak hijau
      px(ctx, 4, 5, 8, 8, '#ef4444'); // badan bulat merah
      px(ctx, 3, 6, 10, 6, '#ef4444');
      px(ctx, 5, 11, 6, 2, '#dc2626'); // shading bawah
      px(ctx, 5, 6, 2, 2, '#fca5a5');
      px(ctx, 5, 6, 1, 1, '#ffffff'); // kilau 1px
      break;
    }

    case 'bayam': {
      // Ikatan daun hijau tua & muda bertumpuk + batang rapi
      px(ctx, 5, 2, 6, 4, '#22c55e');
      px(ctx, 3, 4, 5, 5, '#16a34a');
      px(ctx, 8, 4, 5, 5, '#4ade80');
      px(ctx, 5, 6, 6, 4, '#15803d');
      px(ctx, 6, 3, 2, 2, '#86efac');
      px(ctx, 9, 5, 2, 2, '#bbf7d0');
      // Batang diikat rapi
      px(ctx, 6, 10, 4, 4, '#86efac');
      px(ctx, 6, 11, 4, 1, '#d97706'); // tali ikat
      break;
    }

    case 'jagung': {
      // Tongkol kuning berbintik biji rapi dipeluk kelobot daun hijau
      px(ctx, 6, 2, 4, 9, '#facc15');
      px(ctx, 5, 4, 6, 7, '#eab308');
      // Bintik biji jagung
      px(ctx, 6, 3, 1, 1, '#fef08a');
      px(ctx, 8, 4, 1, 1, '#fef08a');
      px(ctx, 6, 6, 1, 1, '#fef08a');
      px(ctx, 9, 7, 1, 1, '#fef08a');
      px(ctx, 7, 8, 1, 1, '#ca8a04');
      // Kelobot daun hijau memeluk bawah
      px(ctx, 3, 7, 3, 5, '#22c55e');
      px(ctx, 10, 7, 3, 5, '#16a34a');
      px(ctx, 5, 10, 6, 4, '#15803d');
      px(ctx, 6, 11, 4, 2, '#4ade80');
      break;
    }

    case 'stroberi': {
      // Meruncing merah + bintik biji kuning halus + mahkota daun hijau
      px(ctx, 5, 3, 6, 2, '#22c55e');
      px(ctx, 7, 2, 2, 2, '#16a34a');
      px(ctx, 4, 5, 8, 4, '#f43f5e');
      px(ctx, 5, 9, 6, 3, '#e11d48');
      px(ctx, 6, 12, 4, 2, '#be123c');
      // Biji kuning halus
      px(ctx, 5, 6, 1, 1, '#fef08a');
      px(ctx, 8, 6, 1, 1, '#fef08a');
      px(ctx, 10, 7, 1, 1, '#fef08a');
      px(ctx, 7, 9, 1, 1, '#fef08a');
      px(ctx, 9, 10, 1, 1, '#fef08a');
      px(ctx, 6, 5, 1, 1, '#ffffff');
      break;
    }

    case 'cabai': {
      // Ramping melengkung merah menyala + tangkai hijau melengkung
      px(ctx, 10, 2, 3, 2, '#22c55e');
      px(ctx, 9, 3, 2, 2, '#16a34a');
      px(ctx, 8, 5, 4, 3, '#ef4444');
      px(ctx, 7, 7, 4, 3, '#dc2626');
      px(ctx, 5, 9, 4, 3, '#ef4444');
      px(ctx, 3, 11, 4, 2, '#b91c1c');
      px(ctx, 9, 6, 1, 2, '#fca5a5'); // kilau
      break;
    }

    case 'telur': {
      // Oval krem-putih dengan shading lembut & kilau putih
      px(ctx, 6, 3, 4, 2, '#fffbeb');
      px(ctx, 5, 5, 6, 6, '#fef3c7');
      px(ctx, 4, 7, 8, 4, '#fde68a');
      px(ctx, 5, 11, 6, 2, '#e2c99b');
      px(ctx, 6, 5, 2, 3, '#ffffff');
      break;
    }

    case 'mie': {
      // Bungkus mie kuning keriting + label merah
      px(ctx, 3, 4, 10, 9, '#facc15');
      px(ctx, 4, 5, 8, 7, '#fde047');
      // Garis keriting mie
      px(ctx, 4, 6, 8, 1, '#eab308');
      px(ctx, 4, 9, 8, 1, '#eab308');
      px(ctx, 4, 11, 8, 1, '#ca8a04');
      // Band label merah
      px(ctx, 5, 7, 6, 3, '#ef4444');
      px(ctx, 6, 8, 4, 1, '#ffffff');
      break;
    }

    case 'beras': {
      // Karung / mangkuk beras putih penuh butiran
      px(ctx, 4, 7, 8, 6, '#d6b28c');
      px(ctx, 3, 8, 10, 4, '#b88f65');
      px(ctx, 5, 4, 6, 4, '#ffffff');
      px(ctx, 4, 6, 8, 3, '#f1f5f9');
      px(ctx, 6, 5, 1, 1, '#cbd5e1');
      px(ctx, 9, 6, 1, 1, '#cbd5e1');
      px(ctx, 5, 9, 6, 1, '#92400e');
      break;
    }

    case 'susu': {
      // Kotak susu biru-putih dengan puncak lipat
      px(ctx, 6, 2, 4, 2, '#38bdf8');
      px(ctx, 5, 4, 6, 2, '#bae6fd');
      px(ctx, 4, 6, 8, 8, '#ffffff');
      px(ctx, 4, 7, 8, 3, '#3b82f6');
      px(ctx, 9, 6, 3, 8, '#e2e8f0');
      px(ctx, 9, 7, 3, 3, '#2563eb');
      px(ctx, 6, 8, 2, 1, '#ffffff');
      break;
    }

    // ================= 6 MAKANAN MATANG (PIRING/MANGKUK + UAP) =================
    case 'mie_telur': {
      // Mangkuk keramik + mie kuning bergelombang + telur mata sapi + daun bawang
      px(ctx, 2, 8, 12, 4, '#dc2626'); // mangkuk merah-keramik
      px(ctx, 4, 12, 8, 2, '#991b1b'); // alas mangkuk
      px(ctx, 3, 6, 10, 3, '#facc15'); // mie kuning
      px(ctx, 4, 7, 8, 1, '#eab308'); // gelombang mie
      px(ctx, 6, 5, 4, 3, '#ffffff'); // putih telur mata sapi
      px(ctx, 7, 6, 2, 2, '#f97316'); // kuning telur
      px(ctx, 4, 6, 1, 1, '#22c55e'); // daun bawang
      px(ctx, 11, 7, 1, 1, '#22c55e');
      // Uap tipis
      px(ctx, 5, 3, 1, 2, 'rgba(255,255,255,0.8)');
      px(ctx, 10, 2, 1, 2, 'rgba(255,255,255,0.8)');
      break;
    }

    case 'nasi_goreng': {
      // Piring putih + gundukan nasi coklat kemerahan + telur ceplok + tomat + kerupuk kuning
      px(ctx, 2, 9, 12, 4, '#f8fafc'); // piring putih
      px(ctx, 4, 12, 8, 2, '#cbd5e1');
      px(ctx, 4, 6, 8, 5, '#b45309'); // nasi goreng coklat kemerahan
      px(ctx, 5, 5, 6, 4, '#d97706');
      px(ctx, 6, 6, 4, 2, '#ffffff'); // telur ceplok
      px(ctx, 7, 6, 2, 2, '#facc15');
      px(ctx, 3, 8, 2, 2, '#ef4444'); // irisan tomat
      px(ctx, 11, 7, 2, 3, '#fde047'); // kerupuk kuning
      px(ctx, 8, 3, 1, 2, 'rgba(255,255,255,0.75)');
      break;
    }

    case 'ikan_bakar': {
      // Piring lonjong + ikan utuh coklat karamel bergaris panggangan hitam + tomat & daun
      px(ctx, 1, 8, 14, 5, '#f8fafc');
      px(ctx, 3, 12, 10, 2, '#cbd5e1');
      px(ctx, 3, 6, 9, 4, '#92400e'); // badan ikan bakar karamel
      px(ctx, 4, 7, 7, 2, '#b45309');
      px(ctx, 2, 6, 1, 4, '#78350f'); // ekor
      // Garis panggangan hitam
      px(ctx, 5, 6, 1, 4, '#292524');
      px(ctx, 8, 6, 1, 4, '#292524');
      // Hiasan tomat merah & daun hijau
      px(ctx, 11, 9, 2, 2, '#ef4444');
      px(ctx, 3, 9, 2, 2, '#22c55e');
      px(ctx, 7, 3, 1, 2, 'rgba(255,255,255,0.75)');
      break;
    }

    case 'sup_ikan': {
      // Mangkuk kuah merah-oranye + daging ikan putih + potongan tomat & bayam
      px(ctx, 2, 8, 12, 4, '#e2e8f0');
      px(ctx, 4, 12, 8, 2, '#94a3b8');
      px(ctx, 3, 6, 10, 3, '#f97316'); // kuah hangat
      px(ctx, 4, 7, 8, 2, '#ef4444');
      px(ctx, 5, 6, 3, 2, '#f8fafc'); // potongan ikan putih
      px(ctx, 9, 7, 2, 1, '#22c55e'); // bayam
      px(ctx, 4, 7, 1, 1, '#dc2626'); // tomat
      px(ctx, 6, 3, 1, 2, 'rgba(255,255,255,0.8)');
      px(ctx, 10, 3, 1, 2, 'rgba(255,255,255,0.8)');
      break;
    }

    case 'udang_mentega': {
      // Piring putih + udang kuning keemasan melengkung + biji jagung kuning
      px(ctx, 2, 9, 12, 4, '#f8fafc');
      px(ctx, 4, 12, 8, 2, '#cbd5e1');
      // 2 udang melengkung keemasan
      px(ctx, 4, 6, 4, 3, '#f59e0b');
      px(ctx, 5, 7, 2, 1, '#fef08a');
      px(ctx, 8, 6, 4, 3, '#ea580c');
      px(ctx, 9, 7, 2, 1, '#fde047');
      // Taburan jagung kuning & peterseli
      px(ctx, 4, 9, 2, 1, '#facc15');
      px(ctx, 10, 9, 2, 1, '#facc15');
      px(ctx, 7, 8, 2, 2, '#22c55e');
      break;
    }

    case 'smoothie_stroberi': {
      // Gelas tinggi pink-stroberi + sedotan miring + stroberi di pinggir gelas
      px(ctx, 9, 1, 2, 4, '#f8fafc'); // sedotan miring
      px(ctx, 8, 3, 2, 2, '#ef4444');
      px(ctx, 5, 5, 6, 9, '#f472b6'); // gelas pink stroberi
      px(ctx, 6, 5, 4, 2, '#fbcfe8'); // busa krim atas
      px(ctx, 5, 12, 6, 2, '#ec4899');
      px(ctx, 6, 7, 1, 5, '#fda4af'); // kilau gelas
      // Potongan stroberi di bibir gelas kiri
      px(ctx, 3, 4, 3, 3, '#e11d48');
      px(ctx, 3, 4, 2, 1, '#22c55e');
      break;
    }

    case 'jagung_bakar': {
      // Jagung bakar mentega keemasan tusuk kayu + garis panggangan + uap tipis
      px(ctx, 3, 12, 3, 2, '#b45309'); // gagang tusuk kayu kiri bawah
      px(ctx, 5, 6, 7, 6, '#facc15'); // tongkol jagung panggang
      px(ctx, 6, 5, 6, 5, '#fbbf24');
      px(ctx, 8, 4, 4, 4, '#f59e0b');
      // Garis panggangan karamel & kilau mentega
      px(ctx, 6, 7, 2, 1, '#92400e');
      px(ctx, 9, 6, 2, 1, '#92400e');
      px(ctx, 8, 9, 2, 1, '#92400e');
      px(ctx, 7, 6, 1, 1, '#fef9c3');
      px(ctx, 10, 8, 1, 1, '#fef9c3');
      // Uap tipis hangat
      px(ctx, 6, 2, 1, 2, 'rgba(255,255,255,0.85)');
      px(ctx, 10, 1, 1, 2, 'rgba(255,255,255,0.85)');
      break;
    }

    // ================= BAHAN MINIMARKET 24 JAM =================
    case 'bumbu_ramen': {
      // Sachet bumbu ramen merah-emas + ikon mie
      px(ctx, 4, 3, 8, 10, '#dc2626');
      px(ctx, 4, 3, 8, 2, '#facc15');
      px(ctx, 5, 6, 6, 5, '#fef3c7');
      px(ctx, 6, 7, 4, 1, '#b45309');
      px(ctx, 6, 9, 4, 1, '#b45309');
      break;
    }
    case 'daging_sapi': {
      // Potongan steak daging merah marbling putih + tulang kecil
      px(ctx, 3, 5, 10, 7, '#b91c1c');
      px(ctx, 4, 6, 8, 5, '#ef4444');
      px(ctx, 5, 7, 2, 2, '#fecaca'); // marbling
      px(ctx, 9, 8, 2, 1, '#fecaca');
      px(ctx, 9, 6, 2, 2, '#f8fafc'); // tulang
      break;
    }
    case 'tepung_kue': {
      // Kantong kertas tepung krem + pita biru + ikon gandum
      px(ctx, 4, 4, 8, 9, '#fef3c7');
      px(ctx, 5, 3, 6, 2, '#fde68a');
      px(ctx, 4, 5, 8, 2, '#38bdf8');
      px(ctx, 7, 8, 2, 4, '#d97706');
      px(ctx, 6, 9, 4, 1, '#f59e0b');
      break;
    }
    case 'es_krim': {
      // Cone wafel + 2 scoop es krim stroberi-vanila + ceri merah
      px(ctx, 6, 9, 4, 5, '#d97706');
      px(ctx, 7, 12, 2, 2, '#b45309');
      px(ctx, 5, 6, 6, 4, '#fbcfe8');
      px(ctx, 6, 4, 4, 3, '#fffbeb');
      px(ctx, 7, 2, 2, 2, '#ef4444');
      break;
    }

    // ================= 3 RESEP BARU (RAMEN, STEAK, KUE ULTAH) =================
    case 'ramen_spesial': {
      // Mangkuk hitam-merah + kuah kaldu emas + telur rebus + narutomaki + nori
      px(ctx, 2, 8, 12, 5, '#1e293b');
      px(ctx, 4, 12, 8, 2, '#dc2626');
      px(ctx, 3, 6, 10, 3, '#f59e0b');
      px(ctx, 4, 6, 3, 2, '#fef08a'); // mie
      px(ctx, 8, 5, 3, 3, '#ffffff'); // telur setengah matang
      px(ctx, 9, 6, 1, 1, '#ea580c');
      px(ctx, 3, 4, 2, 3, '#0f172a'); // rumput laut nori
      px(ctx, 11, 5, 2, 2, '#fbcfe8'); // narutomaki
      px(ctx, 7, 2, 1, 2, 'rgba(255,255,255,0.8)');
      break;
    }
    case 'steak_panggang': {
      // Piring putih + steak coklat panggang berjejak grill + mentega & brokoli
      px(ctx, 2, 9, 12, 4, '#f8fafc');
      px(ctx, 4, 12, 8, 2, '#cbd5e1');
      px(ctx, 4, 6, 8, 5, '#7c2d12');
      px(ctx, 5, 7, 6, 3, '#9a3412');
      px(ctx, 6, 7, 1, 3, '#431407');
      px(ctx, 9, 7, 1, 3, '#431407');
      px(ctx, 7, 7, 2, 2, '#fef08a'); // mentega leleh
      px(ctx, 3, 9, 2, 2, '#22c55e'); // brokoli
      break;
    }
    case 'kue_ulang_tahun': {
      // Kue tart stroberi 2 tingkat + krim putih + 3 lilin warna menyala!
      px(ctx, 3, 9, 10, 4, '#fda4af');
      px(ctx, 3, 8, 10, 2, '#ffffff');
      px(ctx, 4, 6, 8, 3, '#fbcfe8');
      px(ctx, 4, 5, 8, 2, '#fffbeb');
      // 3 lilin & api emas
      px(ctx, 5, 3, 1, 3, '#38bdf8');
      px(ctx, 8, 3, 1, 3, '#f472b6');
      px(ctx, 10, 3, 1, 3, '#4ade80');
      px(ctx, 5, 1, 1, 2, '#fde047');
      px(ctx, 8, 1, 1, 2, '#f97316');
      px(ctx, 10, 1, 1, 2, '#fde047');
      break;
    }

    // ================= 4 BONEKA LANGKA MESIN CAPIT =================
    case 'plush_bebek': {
      px(ctx, 4, 7, 8, 6, '#facc15');
      px(ctx, 5, 3, 6, 5, '#fde047');
      px(ctx, 10, 5, 3, 2, '#f97316'); // paruh
      px(ctx, 9, 4, 1, 1, '#1e1b2e'); // mata
      px(ctx, 5, 9, 4, 2, '#eab308'); // sayap
      break;
    }
    case 'plush_dino': {
      px(ctx, 5, 3, 6, 5, '#22c55e');
      px(ctx, 4, 7, 7, 6, '#16a34a');
      px(ctx, 6, 8, 4, 4, '#bbf7d0'); // perut
      px(ctx, 4, 4, 1, 2, '#fde047'); // duri punggung
      px(ctx, 3, 7, 1, 2, '#fde047');
      px(ctx, 9, 4, 1, 1, '#1e1b2e');
      break;
    }
    case 'plush_panda': {
      px(ctx, 4, 3, 2, 2, '#1e1b2e'); // telinga kiri
      px(ctx, 10, 3, 2, 2, '#1e1b2e'); // telinga kanan
      px(ctx, 4, 4, 8, 5, '#ffffff');
      px(ctx, 4, 9, 8, 4, '#1e1b2e');
      px(ctx, 6, 9, 4, 3, '#ffffff');
      px(ctx, 5, 5, 2, 2, '#1e1b2e'); // mata panda
      px(ctx, 9, 5, 2, 2, '#1e1b2e');
      break;
    }
    case 'plush_alien': {
      px(ctx, 7, 1, 2, 2, '#fde047'); // antena
      px(ctx, 7, 3, 2, 1, '#4ade80');
      px(ctx, 4, 4, 8, 5, '#4ade80');
      px(ctx, 5, 9, 6, 4, '#3b82f6'); // baju astronot
      px(ctx, 5, 5, 2, 2, '#1e1b2e');
      px(ctx, 9, 5, 2, 2, '#1e1b2e');
      px(ctx, 7, 6, 2, 1, '#1e1b2e'); // mata ketiga lucu!
      break;
    }

    // ================= 4 TANGKAPAN LAUT EKSKLUSIF (PANTAI) =================
    case 'ikan_tuna': {
      // Ikan Tuna biru-silver ramping dengan sirip ekor bulan sabit
      px(ctx, 2, 5, 2, 2, '#1d4ed8'); // ekor atas
      px(ctx, 2, 9, 2, 2, '#1d4ed8'); // ekor bawah
      px(ctx, 3, 7, 2, 2, '#2563eb'); // pangkal ekor
      px(ctx, 5, 5, 7, 3, '#1e40af'); // punggung biru gelap
      px(ctx, 5, 8, 7, 3, '#cbd5e1'); // perut perak terang
      px(ctx, 6, 7, 5, 1, '#60a5fa'); // garis biru metalik
      px(ctx, 12, 6, 2, 4, '#3b82f6'); // moncong lancip
      px(ctx, 7, 4, 3, 1, '#fde047'); // sirip punggung kuning tuna
      px(ctx, 11, 7, 1, 1, '#0f172a'); // mata
      px(ctx, 11, 6, 1, 1, '#ffffff');
      break;
    }
    case 'cumi_cumi': {
      // Cumi-Cumi putih-pink dengan sirip kepala & tentakel lentik
      px(ctx, 6, 2, 4, 2, '#f9a8d4'); // sirip ujung
      px(ctx, 5, 3, 6, 6, '#fce7f3'); // mantel putih-pink
      px(ctx, 6, 4, 2, 4, '#ffffff'); // kilau
      px(ctx, 6, 8, 1, 1, '#1e1b2e'); // mata kiri
      px(ctx, 9, 8, 1, 1, '#1e1b2e'); // mata kanan
      px(ctx, 4, 10, 2, 4, '#f472b6'); // tentakel 1
      px(ctx, 7, 10, 2, 4, '#fbcfe8'); // tentakel tengah
      px(ctx, 10, 10, 2, 4, '#f472b6'); // tentakel kanan
      break;
    }
    case 'kepiting_merah': {
      // Kepiting Merah bulat dengan 2 capit besar terangkat
      px(ctx, 2, 3, 3, 3, '#dc2626'); // capit kiri
      px(ctx, 3, 3, 1, 2, '#fca5a5');
      px(ctx, 11, 3, 3, 3, '#dc2626'); // capit kanan
      px(ctx, 12, 3, 1, 2, '#fca5a5');
      px(ctx, 4, 6, 8, 5, '#ef4444'); // cangkang utama
      px(ctx, 5, 7, 6, 2, '#f87171'); // highlight
      px(ctx, 6, 5, 1, 1, '#1e1b2e'); // mata tangkai kiri
      px(ctx, 9, 5, 1, 1, '#1e1b2e'); // mata tangkai kanan
      px(ctx, 3, 10, 2, 3, '#b91c1c'); // kaki kiri
      px(ctx, 11, 10, 2, 3, '#b91c1c'); // kaki kanan
      px(ctx, 5, 11, 2, 2, '#991b1b');
      px(ctx, 9, 11, 2, 2, '#991b1b');
      break;
    }
    case 'kerang_mutiara': {
      // Kerang ungu-pink terbuka memamerkan mutiara berkilau
      px(ctx, 3, 4, 10, 4, '#c084fc'); // cangkang atas
      px(ctx, 5, 3, 6, 2, '#e9d5ff');
      px(ctx, 3, 9, 10, 4, '#9333ea'); // cangkang bawah
      px(ctx, 4, 8, 8, 2, '#4c1d95'); // rongga
      px(ctx, 6, 6, 4, 4, '#fef9c3'); // mutiara besar
      px(ctx, 7, 7, 2, 1, '#ffffff'); // kilau mutiara
      break;
    }

    // ================= 4 BAHAN FORAGING HUTAN + TOPLES KUNANG-KUNANG =================
    case 'jamur_hutan': {
      px(ctx, 4, 4, 8, 5, '#dc2626'); // tudung jamur merah
      px(ctx, 5, 3, 6, 2, '#ef4444');
      px(ctx, 5, 5, 2, 2, '#fef9c3'); // bintik putih
      px(ctx, 9, 4, 2, 2, '#fef9c3');
      px(ctx, 6, 9, 4, 4, '#f5deb3'); // batang
      px(ctx, 7, 9, 2, 3, '#fef3c7');
      break;
    }
    case 'madu_liar': {
      px(ctx, 5, 2, 6, 2, '#b45309'); // tutup kayu toples
      px(ctx, 4, 4, 8, 9, '#f59e0b'); // madu keemasan
      px(ctx, 5, 5, 6, 7, '#fbbf24');
      px(ctx, 5, 5, 2, 4, '#fef08a'); // kilau kaca
      px(ctx, 5, 4, 6, 1, '#fde68a'); // tetes atas
      break;
    }
    case 'daun_herbal': {
      px(ctx, 4, 4, 5, 5, '#16a34a'); // daun kiri
      px(ctx, 5, 5, 2, 2, '#4ade80');
      px(ctx, 8, 3, 5, 5, '#15803d'); // daun kanan
      px(ctx, 9, 4, 2, 2, '#86efac');
      px(ctx, 7, 8, 2, 5, '#166534'); // batang herbal
      px(ctx, 6, 10, 4, 1, '#22c55e');
      break;
    }
    case 'buah_beri': {
      px(ctx, 6, 3, 4, 2, '#22c55e'); // daun atas
      px(ctx, 4, 6, 4, 4, '#3b82f6'); // beri 1
      px(ctx, 8, 6, 4, 4, '#2563eb'); // beri 2
      px(ctx, 6, 9, 4, 4, '#1d4ed8'); // beri 3
      px(ctx, 5, 7, 1, 1, '#bfdbfe'); // kilau
      px(ctx, 9, 7, 1, 1, '#bfdbfe');
      px(ctx, 7, 10, 1, 1, '#bfdbfe');
      break;
    }
    case 'toples_kunang': {
      // Toples kaca berisi kunang-kunang kuning-hijau bercahaya
      px(ctx, 5, 2, 6, 2, '#92400e'); // tutup gabus
      px(ctx, 4, 4, 8, 9, '#0f2933'); // kaca gelap bercahaya
      px(ctx, 5, 5, 6, 7, '#164e63');
      px(ctx, 6, 6, 2, 2, '#d9f99d'); // kunang-kunang 1
      px(ctx, 9, 8, 2, 2, '#bef264'); // kunang-kunang 2
      px(ctx, 6, 10, 1, 1, '#fef08a'); // kunang-kunang 3
      px(ctx, 5, 5, 1, 6, 'rgba(224,242,254,0.65)'); // refleksi kaca
      break;
    }

    // ================= 4 MASAKAN BARU PANTAI & HUTAN =================
    case 'cumi_bakar': {
      px(ctx, 2, 9, 12, 4, '#f8fafc'); // piring
      px(ctx, 3, 7, 9, 4, '#b45309'); // cumi bakar kecap
      px(ctx, 5, 7, 1, 4, '#78350f'); // garis panggang
      px(ctx, 8, 7, 1, 4, '#78350f');
      px(ctx, 11, 8, 2, 2, '#fb923c'); // tentakel
      px(ctx, 4, 5, 2, 1, '#22c55e'); // garnis
      break;
    }
    case 'kepiting_padang': {
      px(ctx, 2, 9, 12, 4, '#f8fafc'); // piring
      px(ctx, 3, 8, 10, 3, '#ea580c'); // saus padang pedas
      px(ctx, 4, 5, 8, 4, '#dc2626'); // kepiting merah
      px(ctx, 3, 4, 2, 2, '#ef4444'); // capit
      px(ctx, 11, 4, 2, 2, '#ef4444');
      px(ctx, 6, 6, 4, 1, '#fde047'); // taburan daun/jagung
      break;
    }
    case 'sup_jamur': {
      px(ctx, 3, 8, 10, 5, '#78350f'); // mangkuk kayu hangat
      px(ctx, 4, 7, 8, 3, '#fef3c7'); // kuah krim jamur
      px(ctx, 5, 7, 2, 2, '#b45309'); // potongan jamur
      px(ctx, 9, 7, 2, 2, '#dc2626');
      px(ctx, 6, 4, 1, 2, 'rgba(255,255,255,0.85)'); // uap
      px(ctx, 9, 3, 1, 2, 'rgba(255,255,255,0.85)');
      break;
    }
    case 'teh_madu': {
      px(ctx, 4, 6, 7, 7, '#f59e0b'); // cangkir hangat
      px(ctx, 11, 7, 2, 4, '#d97706'); // pegangan
      px(ctx, 5, 7, 5, 2, '#fbbf24'); // teh madu keemasan
      px(ctx, 8, 6, 2, 2, '#22c55e'); // daun herbal di tepi
      px(ctx, 6, 3, 1, 2, 'rgba(255,255,255,0.85)'); // uap
      px(ctx, 9, 2, 1, 2, 'rgba(255,255,255,0.85)');
      break;
    }

    // ================= PASAR MALAM: JAJANAN, KEMBANG API, LENTERA, & BONEKA =================
    case 'sate_ayam': {
      // Piring putih + 3 tusuk sate ayam bumbu kacang & lontong
      px(ctx, 2, 10, 12, 4, '#f8fafc');
      px(ctx, 3, 9, 10, 3, '#92400e'); // saus kacang
      px(ctx, 3, 4, 2, 8, '#d97706'); // tusuk 1
      px(ctx, 7, 3, 2, 9, '#d97706'); // tusuk 2
      px(ctx, 11, 4, 2, 8, '#d97706'); // tusuk 3
      px(ctx, 3, 5, 2, 2, '#78350f');
      px(ctx, 7, 4, 2, 2, '#78350f');
      px(ctx, 11, 5, 2, 2, '#78350f');
      px(ctx, 4, 11, 3, 2, '#fef9c3'); // lontong
      px(ctx, 10, 11, 2, 1, '#ef4444'); // sambal
      break;
    }
    case 'martabak_manis': {
      // Lipatan martabak manis tebal keemasan + cokelat, meses & keju
      px(ctx, 2, 6, 12, 7, '#f59e0b');
      px(ctx, 3, 5, 10, 2, '#fde047'); // kulit hangat atas
      px(ctx, 3, 8, 10, 3, '#5c2d16'); // isian cokelat lumer
      px(ctx, 4, 9, 2, 1, '#f472b6'); // meses pink
      px(ctx, 7, 8, 2, 1, '#fef08a'); // keju parut
      px(ctx, 10, 9, 2, 1, '#38bdf8'); // meses biru
      px(ctx, 5, 10, 3, 1, '#fde047'); // parutan keju
      break;
    }
    case 'jagung_keju': {
      // Jagung bakar keemasan bertusuk kayu + lelehan keju kuning + parsley
      px(ctx, 7, 11, 2, 4, '#b45309'); // tusuk pegangan
      px(ctx, 5, 3, 6, 8, '#facc15'); // tongkol jagung
      px(ctx, 6, 4, 4, 6, '#fbbf24');
      px(ctx, 5, 5, 6, 2, '#fef08a'); // lelehan keju lumer
      px(ctx, 6, 7, 2, 2, '#fef08a');
      px(ctx, 9, 7, 2, 1, '#b45309'); // bekas bakar
      px(ctx, 7, 5, 1, 1, '#22c55e'); // taburan parsley
      px(ctx, 9, 6, 1, 1, '#22c55e');
      break;
    }
    case 'kembang_api': {
      // Roket kembang api merah-emas dengan sumbu percikan
      px(ctx, 6, 2, 4, 3, '#ef4444'); // ujung kerucut merah
      px(ctx, 7, 1, 2, 2, '#f87171');
      px(ctx, 5, 5, 6, 7, '#dc2626'); // badan tabung
      px(ctx, 5, 7, 6, 2, '#fde047'); // garis emas
      px(ctx, 5, 10, 6, 1, '#f8fafc'); // garis putih
      px(ctx, 7, 12, 2, 2, '#92400e'); // stik bawah
      px(ctx, 9, 13, 2, 2, '#fef08a'); // percikan sumbu
      px(ctx, 11, 12, 1, 1, '#fb923c');
      break;
    }
    case 'lentera_terbang': {
      // Lentera kertas oranye-merah bercahaya kuning terang di bagian tengah
      px(ctx, 5, 2, 6, 2, '#dc2626'); // atas lentera
      px(ctx, 4, 4, 8, 7, '#f97316'); // badan oranye hangat
      px(ctx, 5, 5, 6, 5, '#fbbf24'); // sinar dalam
      px(ctx, 6, 7, 4, 3, '#fef9c3'); // inti api terang
      px(ctx, 5, 11, 6, 2, '#92400e'); // rangka bawah
      px(ctx, 7, 11, 2, 2, '#fde047'); // nyala bawah
      break;
    }
    case 'plush_lampion': {
      // Boneka maskot Lampion Merah-Emas lucu
      px(ctx, 6, 2, 4, 2, '#facc15'); // mahkota atas
      px(ctx, 4, 4, 8, 8, '#ef4444'); // tubuh lampion bulat
      px(ctx, 5, 5, 6, 6, '#f87171');
      px(ctx, 5, 7, 2, 2, '#1e1b2e'); // mata kiri
      px(ctx, 9, 7, 2, 2, '#1e1b2e'); // mata kanan
      px(ctx, 7, 9, 2, 1, '#fef08a'); // senyum
      px(ctx, 6, 12, 4, 2, '#facc15'); // rumbai emas
      break;
    }
    case 'plush_kucing_emas': {
      // Boneka Maneki-Neko (Kucing Hoki Emas Pasar Malam)
      px(ctx, 4, 3, 2, 2, '#f59e0b'); // telinga kiri
      px(ctx, 10, 3, 2, 2, '#f59e0b'); // telinga kanan
      px(ctx, 4, 5, 8, 8, '#facc15'); // badan emas
      px(ctx, 5, 6, 6, 5, '#fef08a'); // wajah terang
      px(ctx, 5, 7, 1, 2, '#1e1b2e'); // mata
      px(ctx, 10, 7, 1, 2, '#1e1b2e');
      px(ctx, 5, 10, 6, 2, '#ef4444'); // kalung merah
      px(ctx, 7, 10, 2, 2, '#f59e0b'); // lonceng emas
      px(ctx, 11, 5, 2, 3, '#fde047'); // tangan melambai
      break;
    }

    // ================= GUA KRISTAL RAHASIA: 3 SPESIES BERCAHAYA =================
    case 'ikan_kristal': {
      // Ikan prismatik cyan bening berkilau seperti berlian
      px(ctx, 2, 6, 3, 4, '#38bdf8'); // ekor kristal
      px(ctx, 5, 4, 7, 7, '#06b6d4'); // badan prisma
      px(ctx, 6, 5, 5, 4, '#67e8f9'); // sisi terang
      px(ctx, 7, 5, 2, 2, '#ecfeff'); // kilau berlian
      px(ctx, 12, 6, 2, 3, '#22d3ee'); // moncong
      px(ctx, 10, 6, 1, 1, '#0f172a'); // mata
      px(ctx, 7, 2, 2, 2, '#a5f3fc'); // sirip atas kristal
      break;
    }
    case 'axolotl_cahaya': {
      // Axolotl chibi pink-magenta bercahaya + 6 insang bulu neon
      px(ctx, 2, 4, 2, 2, '#f43f5e'); // insang kiri atas
      px(ctx, 2, 7, 2, 2, '#ec4899'); // insang kiri bawah
      px(ctx, 12, 4, 2, 2, '#f43f5e'); // insang kanan atas
      px(ctx, 12, 7, 2, 2, '#ec4899'); // insang kanan bawah
      px(ctx, 4, 4, 8, 7, '#f9a8d4'); // kepala/tubuh pink bercahaya
      px(ctx, 5, 5, 6, 5, '#fbcfe8');
      px(ctx, 5, 6, 2, 2, '#1e1b2e'); // mata kiri besar
      px(ctx, 9, 6, 2, 2, '#1e1b2e'); // mata kanan besar
      px(ctx, 7, 8, 2, 1, '#be185d'); // senyum imut
      px(ctx, 5, 11, 6, 2, '#f472b6'); // kaki/ekor mungil
      break;
    }
    case 'mutiara_gua': {
      // Kerang batu gua gelap terbuka memancarkan mutiara ungu-emas bercahaya
      px(ctx, 3, 4, 10, 4, '#4c1d95'); // cangkang atas ungu gelap
      px(ctx, 2, 8, 12, 5, '#3b0764'); // cangkang bawah
      px(ctx, 4, 9, 8, 3, '#6d28d9');
      px(ctx, 6, 6, 4, 4, '#f5d0fe'); // mutiara mistis bercahaya
      px(ctx, 7, 6, 2, 2, '#fef08a'); // kilau emas
      px(ctx, 5, 5, 1, 1, '#38bdf8'); // percikan kristal
      px(ctx, 10, 5, 1, 1, '#fde047');
      break;
    }

    case 'empty_plate': {
      // Piring kosong menunggu dibersihkan di Wastafel
      px(ctx, 2, 8, 12, 5, '#e2e8f0');
      px(ctx, 4, 9, 8, 3, '#f8fafc');
      px(ctx, 5, 10, 6, 1, '#cbd5e1');
      break;
    }

    // ================= 8 ITEM JURUSAN =================
    case 'major_ilkom_1': {
      px(ctx, 5, 3, 6, 3, '#cbd5e1'); // konektor USB
      px(ctx, 4, 6, 8, 7, '#0284c7');
      px(ctx, 5, 7, 6, 5, '#38bdf8');
      px(ctx, 7, 9, 2, 2, '#fef08a');
      break;
    }
    case 'major_ilkom_2': {
      px(ctx, 3, 3, 10, 10, '#ea580c');
      px(ctx, 5, 5, 6, 5, '#fde047');
      px(ctx, 5, 11, 6, 2, '#475569');
      break;
    }
    case 'major_ilkom_3': {
      px(ctx, 7, 2, 2, 4, '#475569'); // sedotan boba
      px(ctx, 5, 5, 6, 8, '#c084fc');
      px(ctx, 4, 5, 8, 2, '#f8fafc');
      px(ctx, 6, 11, 1, 1, '#1e1b4b'); // boba pearls
      px(ctx, 8, 11, 1, 1, '#1e1b4b');
      px(ctx, 9, 10, 1, 1, '#1e1b4b');
      break;
    }
    case 'major_kedokteran': {
      px(ctx, 4, 5, 4, 6, '#ef4444');
      px(ctx, 8, 5, 4, 6, '#f8fafc');
      px(ctx, 5, 6, 2, 1, '#fca5a5');
      break;
    }
    case 'major_biologi': {
      px(ctx, 5, 4, 6, 5, '#22c55e');
      px(ctx, 6, 3, 4, 3, '#4ade80');
      px(ctx, 7, 9, 2, 4, '#15803d');
      break;
    }
    case 'major_farmasi': {
      px(ctx, 6, 2, 4, 3, '#cbd5e1');
      px(ctx, 5, 5, 6, 3, '#e0f2fe');
      px(ctx, 3, 8, 10, 5, '#14b8a6');
      px(ctx, 5, 9, 6, 3, '#5eead4');
      px(ctx, 6, 9, 2, 1, '#ffffff');
      break;
    }
    case 'major_geografi': {
      px(ctx, 4, 4, 8, 8, '#f59e0b');
      px(ctx, 5, 5, 6, 6, '#fef3c7');
      px(ctx, 7, 5, 2, 3, '#ef4444'); // jarum utara
      px(ctx, 7, 8, 2, 3, '#3b82f6');
      break;
    }
    case 'major_bahasa_inggris': {
      px(ctx, 4, 6, 7, 7, '#f8fafc');
      px(ctx, 11, 7, 2, 4, '#cbd5e1'); // pegangan cangkir
      px(ctx, 5, 7, 5, 2, '#78350f'); // kopi hangat
      px(ctx, 6, 3, 1, 2, 'rgba(255,255,255,0.8)');
      px(ctx, 9, 2, 1, 2, 'rgba(255,255,255,0.8)');
      break;
    }
  }
}

export function getItemSpriteCanvas(id: SpriteItemKey): HTMLCanvasElement {
  const cached = canvasCache.get(id);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = ITEM_SPRITE_SIZE;
  c.height = ITEM_SPRITE_SIZE;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawItemPixels(ctx, id);
  applyPixelOutline(c);
  canvasCache.set(id, c);
  return c;
}

export function getItemSpriteDataUrl(id: SpriteItemKey): string {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const url = getItemSpriteCanvas(id).toDataURL();
  urlCache.set(id, url);
  return url;
}
