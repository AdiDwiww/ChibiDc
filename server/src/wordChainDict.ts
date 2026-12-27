import type { WordChainMode } from './types.js';

export const WORD_CHAIN_STARTERS: string[] = [
  'kopi', 'kucing', 'bakso', 'nasi', 'hujan', 'lampu', 'sepatu', 'bantal',
  'gitar', 'kamera', 'buku', 'ayam', 'ikan', 'pantai', 'hutan', 'bintang',
  'langit', 'bulan', 'rumah', 'meja', 'kursi', 'pintu', 'jendela', 'taman',
  'kolam', 'bunga', 'pohon', 'daun', 'apel', 'mangga', 'pisang', 'jeruk',
  'stroberi', 'coklat', 'skuter', 'laptop', 'musik', 'kompas', 'kapal', 'awan',
];

export const WORD_CHAIN_SYLLABLES: string[] = [
  'ma', 'ka', 'ba', 'sa', 'pa', 'ta', 'la', 'ra', 'na', 'da',
  'ga', 'ha', 'ja', 'wa', 'se', 'me', 'te', 'pe', 'ke', 'le',
  're', 'be', 'ko', 'bo', 'po', 'to', 'lo', 'ro', 'bi', 'si',
  'di', 'ti', 'li', 'ri', 'mi', 'ni', 'bu', 'ku', 'su', 'tu',
  'lu', 'ru', 'an', 'ar', 'in', 'en', 'er', 'al', 'ng', 'nd',
];

// Bank kata dasar Bahasa Indonesia populer (kata benda, hewan, makanan, alam, kampus/IT, aktivitas)
const RAW_WORDS = `
aku kamu kita kami mereka dia saya anda bapak ibu ayah mama papa kakak adik nenek kakek paman bibi teman kawan sahabat pacar guru dosen dokter siswa mahasiswa anak bayi orang warga
rumah kamar pintu jendela atap lantai dinding tangga dapur teras kebun taman kolam halaman garasi balkon gudang pagar atap genteng
meja kursi sofa kasur bantal guling selimut lemari rak cermin lampu kipas jam tv radio kulkas kompor wajan panci piring gelas sendok garpu pisau mangkuk botol teko sapu pel ember handuk sabun sikat pasta
baju kaos kemeja celana rok jaket hoodie topi sepatu sandal kaus tas ransel dompet kunci kacamata cincin kalung gelang payung jas rompi
buku pena pensil pulpen penghapus penggaris kertas catatan papan spidol kapur kamus novel komik koran majalah peta globe kompas mikroskop stetoskop termos
laptop komputer layar monitor keyboard mouse kabel server wifi router sinyal kode program aplikasi gim game konsol baterai casan ponsel telepon kamera foto video musik lagu suara nada gitar piano drum bass biola seruling
mobil motor sepeda skuter bus kereta pesawat kapal perahu rakit truk becak delman taksi ojek helikopter roket jembatan jalan trotoar halte stasiun bandara pelabuhan pasar toko warung kafe restoran hotel kantor sekolah kampus kelas kantin klinik apotek masjid gereja pura
air api tanah angin awan hujan petir kilat pelangi embun kabut salju es matahari bulan bintang langit bumi gunung bukit lembah sungai danau laut samudra pantai pulau gua batu pasir lumpur rumput lumut
pohon daun akar batang ranting dahan bunga mawar melati anggrek teratai kaktus bambu pinus kelapa palem pisang mangga apel jeruk anggur semangka melon pepaya nanas durian rambutan salak jambu stroberi beri alpukat kelapa kurma tomat cabai bayam kangkung wortel kentang bawang jagung kacang kedelai padi beras gandum
kucing anjing ayam bebek angsa burung elang gagak merpati hantu pipit kenari kelinci tikus tupai monyet kera gajah jerapah singa harimau macan beruang serigala rubah rusa kuda sapi kerbau kambing domba babi kuda unta panda koala kanguru
ikan nila mas lele tuna salmon hiu paus lumba gurita cumi udang kepiting kerang penyu kura katak kodok ular buaya kadal komodo cicak tokek bunglon semut lebah tawon lalat nyamuk kupu capung belalang jangkrik kecoa laba kalajengking cacing siput
nasi mie bakso soto sate rendang gulai rawon pempek siomay batagor martabak terang bulan bubur lontong ketupat opor sayur asem lodeh pecel gado tempe tahu kerupuk sambal kecap saus sup kaldu steak ramen sushi pizza burger roti kue donat bolu klepon onde pisang goreng tahu isi risoles pastel lumpia bakwan cilok cireng seblak
kopi teh susu jus sirup madu gula garam lada merica cuka minyak mentega keju telur daging udang es krim cendol dawet boba matcha coklat vanila
makan minum tidur bangun mandi cuci masak goreng bakar rebus kukus potong aduk tuang beli jual bayar kasih beri ambil simpan taruh buka tutup kunci ketuk dorong tarik angkat lempar tangkap tendang pukul pegang elus peluk cium
jalan lari lompat duduk berdiri jongkok rebah baring berenang selam dayung terbang panjat turun naik belok berhenti tunggu datang pergi pulang masuk keluar pindah cari sembunyi kejar tangkap
baca tulis gambar lukis hitung belajar kerja rapat ngobrol bicara tanya jawab bisik teriak nyanyi main tonton dengar lihat intip pandang senyum tawa ketawa nangis sedih marah kaget takut berani malu bangga senang bahagia cinta sayang rindu suka benci
besar kecil tinggi rendah panjang pendek lebar sempit tebal tipis berat ringan cepat lambat kuat lemah keras lembut kasar halus panas dingin hangat sejuk basah kering bersih kotor rapi berantakan terang gelap cerah mendung
baru lama tua muda indah cantik ganteng tampan lucu imut keren mantap hebat pintar cerdas rajin malas sabar ramah baik jahat nakal jujur bohong benar salah mudah sulit gampang susah murah mahal kaya miskin penuh kosong ramai sepi
merah kuning hijau biru ungu jingga oranye coklat hitam putih abu emas perak pink merah muda nila toska cyan krem
pagi siang sore senja malam subuh fajar hari minggu bulan tahun detik menit jam waktu jadwal libur kerja kuliah tugas ujian skripsi nilai lulus wisuda
satu dua tiga empat lima enam tujuh delapan sembilan sepuluh seratus seribu juta nol
ngopi mabar gabut santai nongkrong healing begadang lembur kumpul mainkan yuk gas mantul receh gokil asik seru pecah
biologi kedokteran farmasi geografi inggris komputer fisika kimia matematika sejarah ekonomi hukum seni sastra olahraga
vitamin obat dosis resep ramuan kapsul tablet infus perban plester jarum suntik masker klinik sehat sakit demam batuk pilek pusing lelah lapar haus kenyang segar
lampion kembang api lentera gelang boneka hadiah koin piala rekor juara menang kalah seri nyawa bom kata huruf kalimat suara
`;

export const INDONESIAN_DICT_SET: Set<string> = new Set(
  RAW_WORDS.trim()
    .split(/\s+/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length >= 3)
);

const KEYBOARD_MASH_RE =
  /(qwe|wer|ert|rty|tyu|yui|uio|iop|asd|sdf|dfg|fgh|ghj|hjk|jkl|zxc|xcv|cvb|vbn|bnm|qaz|wsx|edc|rfv|tgb|yhn|ujm)/;

const BAD_END_DOUBLE_RE = /(bb|cc|dd|ff|gg|hh|jj|kk|mm|pp|qq|tt|vv|ww|xx|zz)$/;

export function pickStarterForMode(mode: WordChainMode): { word: string; prompt: string } {
  if (mode === 'syllable') {
    const syl = WORD_CHAIN_SYLLABLES[Math.floor(Math.random() * WORD_CHAIN_SYLLABLES.length)];
    return { word: '', prompt: syl };
  }
  const word = WORD_CHAIN_STARTERS[Math.floor(Math.random() * WORD_CHAIN_STARTERS.length)];
  return { word, prompt: deriveNextPromptFromWord(word) };
}

export function deriveNextPromptFromWord(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 'a';
  // Hindari huruf akhir super langka (q, x) agar ronde tidak macet
  for (let i = clean.length - 1; i >= 0; i--) {
    const ch = clean[i];
    if (ch !== 'q' && ch !== 'x') return ch;
  }
  return 'a';
}

export function isPlausibleIndonesianWord(word: string): boolean {
  if (INDONESIAN_DICT_SET.has(word)) return true;
  if (word.length < 3 || word.length > 24) return false;
  if (!/^[a-z]+$/.test(word)) return false;
  if (!/[aiueo]/.test(word)) return false;
  if (new Set(word).size < 2) return false;
  if (/(.)\1\1/.test(word)) return false;
  if (KEYBOARD_MASH_RE.test(word)) return false;
  if (BAD_END_DOUBLE_RE.test(word)) return false;
  if (/[qx]/.test(word)) return false;

  // Hitung rasio vokal & kluster konsonan setelah meleburkan digraf Bahasa Indonesia (ng, ny, kh, sy)
  const vowels = (word.match(/[aiueo]/g) || []).length;
  if (word.length >= 5 && vowels / word.length < 0.22) return false;

  const pattern = word
    .replace(/(ng|ny|kh|sy)/g, 'C')
    .replace(/[aiueo]/g, 'V')
    .replace(/[a-z]/g, 'C');

  if (pattern.includes('CCCC') || pattern.includes('VVVV')) return false;
  if (pattern.startsWith('CCC') && !/^(str|skr|spr|spl)/.test(word)) return false;
  if (pattern.endsWith('CCC')) return false;
  return true;
}

export function validateWordChainSubmission(
  rawWord: string,
  mode: WordChainMode,
  prompt: string,
  usedWords: Set<string>
):
  | { ok: true; word: string; isDict: boolean; nextPrompt: string }
  | { ok: false; reason: string } {
  const cleaned = rawWord.trim().toLowerCase();
  if (!cleaned) {
    return { ok: false, reason: 'Ketik kata dulu!' };
  }
  if (/\s/.test(cleaned)) {
    return { ok: false, reason: 'Cukup 1 kata saja (tanpa spasi)!' };
  }
  if (!/^[a-z]+$/.test(cleaned)) {
    return { ok: false, reason: 'Hanya gunakan huruf A–Z!' };
  }
  if (cleaned.length < 3) {
    return { ok: false, reason: 'Minimal 3 huruf!' };
  }
  if (cleaned.length > 24) {
    return { ok: false, reason: 'Kata terlalu panjang (maks 24 huruf)!' };
  }
  if (usedWords.has(cleaned)) {
    return { ok: false, reason: `"${cleaned.toUpperCase()}" sudah pernah dipakai!` };
  }

  const p = prompt.toLowerCase();
  if (mode === 'last_letter') {
    if (!cleaned.startsWith(p)) {
      return { ok: false, reason: `Harus diawali huruf "${p.toUpperCase()}"!` };
    }
  } else {
    if (!cleaned.includes(p)) {
      return { ok: false, reason: `Harus mengandung "${p.toUpperCase()}"!` };
    }
  }

  const isDict = INDONESIAN_DICT_SET.has(cleaned);
  if (!isDict && !isPlausibleIndonesianWord(cleaned)) {
    return { ok: false, reason: `"${cleaned.toUpperCase()}" bukan kata yang valid! Coba lagi!` };
  }

  const nextPrompt =
    mode === 'last_letter'
      ? deriveNextPromptFromWord(cleaned)
      : WORD_CHAIN_SYLLABLES[Math.floor(Math.random() * WORD_CHAIN_SYLLABLES.length)];

  return { ok: true, word: cleaned, isDict, nextPrompt };
}
