---
title: Chibi Apartemen Discord
emoji: 🏠
colorFrom: indigo
colorTo: pink
sdk: docker
app_port: 7860
pinned: false
---

# Basecamp Tongkrongan — 2D Pixel Chibi Virtual Hangout (Discord Activities)

Aplikasi web multiplayer 2D bergaya pixel art chibi untuk nongkrong bareng di dalam **Discord Activities (Embedded App SDK)** sekaligus mendukung **Local Dev Mode** langsung di browser biasa.

## Fitur Utama

- **Dual-Mode (Discord Activities & Local Dev Mode)**
  - Di dalam iframe Discord: autentikasi otomatis via `@discord/embedded-app-sdk` + `POST /api/token`, Room ID otomatis memakai `discordSdk.instanceId`, dan animasi bicara real-time mengikuti event `SPEAKING_START` / `SPEAKING_STOP`.
  - Di browser biasa: otomatis masuk ke **Local Dev Mode** dengan layar login ringan (Nickname & Room ID, default `room-1`) serta tombol **"Simulasi Mic Aktif"** di HUD atas untuk mengetes multiplayer & animasi bicara lewat 2 tab browser sekaligus.
- **Kompleks Apartemen Co-Living 8 Kamar Eksklusif (`40×40` Tile Full-Bleed, 2.5D Isometrik `480×270`)**
  - **Sistem Slot Role Eksklusif (1 Pemain / Slot, Validasi Server-Side):** 8 slot unik (`ilkom_1`, `ilkom_2`, `ilkom_3`, `kedokteran`, `biologi`, `farmasi`, `geografi`, `bahasa_inggris`) dengan badge (`[ILKOM 1]`..`[ING]`). Slot yang sedang dipakai terkunci real-time di layar login & panel avatar (*Dipakai oleh Nama*) dan otomatis terbuka kembali saat penghuni keluar atau pindah slot.
  - **Indoor (8 Kamar Pribadi `5×5` + Ruang Tengah Lega 8 Orang):**
    - 3 Kamar Ilkom bertema berbeda (**Ilkom 1 Dark Tech**, **Ilkom 2 Minimalis Retro**, **Ilkom 3 Cozy Tech Lavender**), **Kedokteran** (lightbox X-ray & EKG), **Biologi** (mikroskop & terrarium), **Farmasi** (rak obat & labu bergelembung), **Geografi** (peta dunia ber-pin & globe putar), dan **Bahasa Inggris** (rak buku, kursi baca, kopi & mic podcast).
    - **Interaksi Tidur di Kasur (`[E] Tidur`, Menggantikan Mode AFK):** Seluruh 8 kasur bisa dipakai berbaring dengan animasi bernapas, lapisan selimut atas (Layer 4), partikel `Zzz`, dan bangun berdiri di samping kasur saat bergerak atau menekan `E`.
  - **Pipeline Rendering 5-Layer Anti Ketimpa:** Layer 1 (lantai/karpet), Layer 2 (dudukan sofa, kursi, beanbag, bangku, matras kasur — selalu di bawah karakter), Layer 3 (objek berdiri & karakter Y-sorted deterministik), Layer 4 (selimut tidur, riak air kolam, partikel, glow, dan siklus siang-malam), Layer 5 (HTML overlay tajam).
  - **Siklus Siang & Malam Real-Time (`Pagi`, `Siang`, `Sore`, `Malam`):** Mengikuti jam perangkat lokal secara otomatis (lengkap dengan jam di HUD + switcher preview *Auto / Pagi / Siang / Sore / Malam*), mengubah langit jendela, tint pencahayaan, kilau matahari kolam siang, lampu taman/teras sore-malam, pencahayaan kamar dinamis, dan api unggun malam.
  - **Outdoor (Teras, Kolam Renang Interaktif & Taman Api Unggun) + Navigasi A\* + Minimap 8 Kamar:** Mekanik berenang otomatis saat masuk kolam, A\* pathfinding antar-kamar/outdoor, banner nama zona 2 detik, dan minimap radar real-time 8 kamar.
- **Kustomisasi Avatar Cowok & Cewek**
  - 8 gaya rambut/kepala (**Pendek Rapi, Belah Tengah, Messy/Fluffy, Undercut, Panjang Terurai, Bob Pendek, Ponytail/Cepol, dan Hijab** dengan warna bebas), 5 pilihan outfit (**Hoodie, Kemeja Santai, Cardigan, Jas Lab Putih, Jaket**), warna kulit, dan aksesoris kepala.
- **Kustomisasi Avatar, Quick Mode, Quick Emote & Balon Chat**
  - Ubah warna rambut, warna baju, warna kulit, dan aksesoris kepala (Polos, Headphone, Topi, Kupluk, Bando Kucing), otomatis disimpan ke `localStorage` dan disinkronkan real-time ke seluruh ruangan.
  - Navigasi menggunakan **WASD**, **Arrow Keys**, **Click-to-Move**, atau tombol **Quick Mode** di HUD bawah.
  - Quick Emote (`😂`, `🔥`, `❤️`, `💀`, `💤`) dan Mini Chat yang tampil sebagai balon chat pixel di atas karakter selama **4 detik**.

---

## Struktur Proyek

```text
.
├── .env.example
├── package.json              # Root monorepo scripts (npm workspaces)
├── client/                   # Vite + React + TypeScript + HTML5 Canvas 2D
│   ├── vite.config.ts        # Proxy /api & /socket.io (ws) ke backend port 3001
│   └── src/
│       ├── config/roomLayout.ts
│       ├── engine/
│       │   ├── chibiSprite.ts   # Modul sprite 32x32 terpisah (mudah diganti PNG)
│       │   ├── particles.ts     # Partikel Zzz AFK & debu cahaya
│       │   └── roomRenderer.ts  # Renderer 2D crisp ruangan & karakter Y-sorted
│       ├── services/
│       │   ├── discord.ts       # Integrasi @discord/embedded-app-sdk
│       │   ├── socket.ts        # Klien Socket.io dual-mode
│       │   └── storage.ts       # Persistensi avatar & profil localStorage
│       └── components/          # Login lokal, TopBar, QuickModeBar, AvatarCustomizer, Canvas
└── server/                   # Node.js + Express + Socket.io
    └── src/
        ├── index.ts          # Endpoint POST /api/token + Socket.io multiplayer
        ├── rooms.ts          # Manajemen room & state player
        └── types.ts
```

---

## 1. Cara Menjalankan di Local Dev Mode (Browser Biasa)

Pastikan sudah menginstal **Node.js 20+**.

1. **Install seluruh dependensi monorepo:**
   ```bash
   npm install
   ```

2. **(Opsional untuk Local Dev)** Salin `.env.example` menjadi `.env` di root proyek:
   ```bash
   cp .env.example .env
   ```
   *(Di Local Dev Mode, kamu tetap bisa langsung main tanpa mengisi kredensial Discord.)*

3. **Jalankan Server & Client secara bersamaan:**
   ```bash
   npm run dev
   ```
   Atau jalankan terpisah di 2 terminal:
   ```bash
   # Terminal 1 (Backend Express + Socket.io di http://localhost:3001)
   npm run dev:server

   # Terminal 2 (Frontend Vite di http://localhost:5173)
   npm run dev:client
   ```

4. **Tes Multiplayer & Animasi Bicara dengan 2 Tab:**
   - Buka `http://localhost:5173` di **Tab 1** dan **Tab 2**.
   - Masukkan Nickname berbeda (mis. `Raka` dan `Dina`) dengan Room ID yang sama (`room-1`), lalu klik **Masuk Basecamp**.
   - Coba gerak dengan **WASD / Panah / Klik Lantai**, klik tombol **Quick Mode** (`Ngobrol`, `Main PC`, `Main HP`, `AFK`), kirim **Emote** & **Mini Chat**, ubah **Avatar**, dan klik **"Simulasi Mic Aktif"** di kanan atas untuk melihat efek bounce + cincin hijau + ikon mic di kedua tab secara real-time!

---

## 2. Cara Mengetes di Discord Activities

1. **Buat Aplikasi di Discord Developer Portal:**
   - Buka [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
   - Catat **Application ID** (`DISCORD_CLIENT_ID`) dari menu **General Information**.
   - Buka menu **OAuth2** → salin **Client Secret** (`DISCORD_CLIENT_SECRET`), lalu tambahkan Redirect URI (misalnya `https://127.0.0.1` atau URL tunnel Anda) bila diminta.
   - Buka menu **Activities → Settings** dan aktifkan **Enable Activities**.

2. **Isi file `.env` di root proyek:**
   ```env
   DISCORD_CLIENT_ID=123456789012345678
   DISCORD_CLIENT_SECRET=your_secret_here
   PORT=3001
   VITE_DISCORD_CLIENT_ID=123456789012345678
   ```

3. **Jalankan aplikasi secara lokal:**
   ```bash
   npm run dev
   ```
   Vite (`localhost:5173`) sudah dikonfigurasi di `client/vite.config.ts` untuk mem-proxy:
   - `/api` → `http://localhost:3001` (untuk `POST /api/token`)
   - `/socket.io` (`ws: true`) → `http://localhost:3001` (untuk WebSocket multiplayer)

4. **Ekspos port Vite (`5173`) dengan HTTPS Tunnel:**
   Contoh menggunakan Cloudflare Tunnel:
   ```bash
   cloudflared tunnel --url http://localhost:5173
   ```
   Salin domain HTTPS yang muncul (mis. `random-words.trycloudflare.com`).

5. **Konfigurasi URL Mapping di Discord Developer Portal:**
   - Masuk ke **Activities → URL Mappings**.
   - Tambahkan mapping pada prefix `/`:
     - **PREFIX:** `/`
     - **TARGET:** `random-words.trycloudflare.com` *(tanpa `https://`)*
   - Karena Vite sudah mem-proxy `/api` dan `/socket.io` ke server backend, satu URL Mapping `/` sudah cukup agar rute `/.proxy/api/token` dan `/.proxy/socket.io` dari dalam iframe Discord otomatis diteruskan ke server Express + Socket.io Anda.

6. **Jalankan di Discord:**
   - Aktifkan **Developer Mode** di Discord Desktop/Web (User Settings → Advanced).
   - Masuk ke sebuah **Voice Channel** di server uji coba Anda → klik ikon **Activities (roket)** → pilih aplikasi **Basecamp Tongkrongan** Anda!
   - Ajak teman masuk ke Voice Channel yang sama; semua anggota otomatis tergabung ke `discordSdk.instanceId` yang sama dan animasi berbicara akan aktif saat mic Discord mereka menyala.

---

## Mengganti Sprite Procedural ke Sprite Sheet PNG

Logika gambar chibi dipisahkan penuh di `client/src/engine/chibiSprite.ts`. Untuk beralih ke sprite sheet PNG 32×36 kustom di masa depan, cukup muat gambar sprite sheet lalu panggil:

```ts
import { setChibiSpriteProvider, SpriteSheetChibiProvider } from './engine/chibiSprite';

const img = new Image();
img.src = '/assets/chibi-sheet.png';
img.onload = () => {
  setChibiSpriteProvider(new SpriteSheetChibiProvider(img, 32, 36));
};
```
