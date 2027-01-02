# City Animation — Kota 3D Toon yang Hidup

Game kota terbuka 3D bergaya **toon shader dengan outline**, dibangun prosedural
dengan [Three.js](https://threejs.org/) murni (tanpa build step, tanpa aset
model eksternal selain satu motor Cub). Seluruh kota — bangunan, karakter,
kendaraan, hewan, hantu, sampai properti sekecil kardus logistik — dibuat dari
kode, satu per satu, sesuai fungsi dan perannya. **Tanpa templating.**

🎮 **Main langsung:** https://putrisalsabili90-arch.github.io/city-animation/
(tambahkan `?v=<angka>` untuk menghindari cache lama, mis. `?v=198`)

> Rilis terbaru: **v1.2** — lihat [catatan rilis](docs/release-v1.2.md).
> Rilis pertama: [v1.0.0](https://github.com/putrisalsabili90-arch/city-animation/releases/tag/v1.0.0).

---

## Tentang kota ini

Sebuah kota Indonesia mini yang hidup sendiri: ada pasar tradisional dengan
10 los pedagang spesialis, masjid dengan jadwal shalat dan mode lepas alas
kaki, rumah sakit dengan IGD, pos BASARNAS, bandara dengan pesawat yang bisa
diterbangkan, kebun teh, danau pemancingan, pantai, sawah, peternakan, TPA di
pulau terpisah, sampai hutan keramat berisi hantu-hantu Nusantara.

NPC bukan pajangan. Setiap karakter punya **peran dan lingkaran tugas
sebab-akibat yang lengkap**: pedagang menjaga losnya dan melayani pembeli,
tim SAR mengevakuasi korban lalu menyerahkannya ke IGD untuk diperiksa dokter
dan perawat, penyapu jalan menyapu dan membuang sampahnya, truk sampah
berute TPS → TPA, tukang bangunan hanya memperbaiki bangunan yang terbakar,
dan seterusnya. Tidak ada NPC yang sekadar diam atau mondar-mandir tanpa tujuan.

## Fitur utama

### Dunia
- Pulau kota organik dikelilingi laut, plus pulau TPA terpisah yang
  dihubungkan jembatan laut panjang.
- Siklus siang–malam penuh: satu matahari (jauh = cahaya terang, dekat =
  bola api), bulan bertekstur, fase langit, deteksi gelap otomatis.
- Cuaca & musim: hujan global, petir, tornado, pelangi, salju, daun gugur,
  banjir dinamis akibat sampah menyumbat selokan.
- Alam prosedural: kebun teh dengan pohon asli berbatang dan berakar,
  air terjun, danau, sungai, pantai teluk bulan sabit, rumput 3D bergoyang
  angin, capung yang hinggap dan bertelur.

### Karakter & animasi
- **138 karakter & role** di menu: warga, pedagang pasar, dokter, guru,
  hansip, haji, polisi, pemadam, tim SAR, 10 pemancing danau dengan
  spesialisasi masing-masing, sampai 10 hantu (Banaspati, Kuntilanak,
  Pocong, Kuyang, Tuyul, dll).
- 15 teknik animasi diterapkan ke semua karakter: gait, foot locking,
  counter rotation, overlapping action, additive lean, stride warping,
  anticipation, hangtime, landing recovery, motion warping, surface normal,
  hand IK, inertialization, kinetic chain, dan active ragdoll.
- Menu **Rig & Bone Karakter** untuk melihat tulang/sendi secara langsung,
  plus **Weight Paint View** untuk memeriksa bobot outfit agar tidak clipping.
- Wardrobe untuk mengganti pakaian karakter utama; masuk masjid otomatis
  lepas alas kaki (barefoot mode).
- Face rig: mimik wajah, kedip, kelopak mata, mulut berbicara.

### Kendaraan (semua bisa dikendarai)
- **Helikopter** merah gaya AW139 dengan kaca melengkung rata bodi, hoist
  penyelamatan, dan helipad menara yang bisa didarati.
- **Pesawat** penumpang fungsional di bandara (throttle, roll, pitch, flaps, gear).
- **Roket** ke luar angkasa dengan kamera POV kapsul dan POV Bumi berputar.
- **Jetpack** di menara ATC dan **parasut** untuk keluar dari kendaraan udara.
- **Motor Cub** Honda C70 (4 warna: merah/hijau/biru/kuning), skuter matic,
  mobil polisi 110, ambulan, mobil jenazah, mobil SAR 115, truk sampah
  kompaktor, mobil molen, perahu SAR, dan lalu lintas NPC yang hidup.
- Malam hari lampu kendaraan NPC menyala otomatis dengan berkas sorot ke
  jalan dan partikel; pejalan kaki membawa senter stabil, pemadam punya
  lampu helm, penyapu lampu dada, pedagang lentera.

### Sistem kota
- **Tim SAR lengkap**: pos BASARNAS, mobil/helikopter/perahu, anjing
  pelacak yang naik kendaraan (bukan lari mengejar), penyelamatan danau &
  gunung, serah-terima korban ke IGD. Visualisasi rute pathfinding bersifat
  internal — tidak terlihat pemain.
- **Kebakaran & evakuasi**, tukang bangunan memperbaiki gedung terbakar.
- **Pengelolaan sampah**: penyapu, penarik gerobak, truk kompaktor,
  TPA terasering, pabrik daur ulang, insinerator.
- **Pemakaman**: mobil jenazah, pengurus jenazah, penggali kubur, tukang
  ukir nisan, penjaga makam.
- Inventaris (senter diequip dari panel, tidak selalu dipegang), panel
  notifikasi yang bisa dimatikan, UI gaya "ASTAGA".

### Etalase (showcase)
Menu etalase untuk memeriksa setiap item satu per satu dalam preview 16:9
orbit bebas:
- **Karakter & Role (138)**
- **Etalase Properti (218)**
- **Etalase Bangunan (32)**
- **Etalase Jalan (25)**
- **Wardrobe**

### Grafis
- Toon shader + outline gelap pada karakter utama, hewan, bangunan,
  kendaraan, dan properti; warna jenuh, bayangan tegas.
- Emissive bloom dan filmic tone mapping (ACES/AgX) di semua preset.
- Preset kualitas Performa / Seimbang / Tinggi / Ultra, LOD, dan
  penggabungan mesh statis (static merge) untuk performa.

## Cara main

Buka tautan di atas — game mulai dalam **Landscape 16:9**. Di HP tersedia
joystick 360°, D-Pad, dan shortcut sentuh.

| Tombol | Fungsi |
|---|---|
| `W A S D` | Bergerak / mengemudi |
| `Shift` | Lari (di udara: turun cepat / parasut) |
| `Space` | Lompat; di kendaraan udara: naik / buka parasut |
| `E` | Interaksi: naik/turun kendaraan, isi BBM, cukur, pakai jetpack, dll |
| `F` | Senter (setelah diequip dari inventaris) |
| `C` | Ganti mode kamera (kendaraan/roket) |
| `R` | Reset kendaraan / boost jetpack |
| `X` | Rem (jetpack) / pukul-tendang |
| `G` | Gear pesawat |
| `Esc` | Keluar dari etalase |

Prompt konteks di layar selalu menunjukkan tombol yang berlaku di posisi
kamu, jadi tidak perlu menghafal semuanya.

### Spawn cepat
Tambahkan `?spawn=<nama>` untuk mulai di samping subjeknya, menghadap ke sana:

`helikopter` · `roket` · `pesawat` · `capung` · `jetpack` · `jpo` · `atc` · `jembatan`

Contoh: https://putrisalsabili90-arch.github.io/city-animation/?v=198&spawn=helikopter

## Menjalankan secara lokal

Tidak ada build step. Cukup sajikan folder ini dengan server statis apa pun:

```bash
git clone https://github.com/putrisalsabili90-arch/city-animation.git
cd city-animation
python3 -m http.server 8000
# buka http://localhost:8000
```

Membuka `index.html` langsung dari file juga bisa, tetapi server lokal
disarankan agar tidak ada masalah path.

### Uji otomatis
```bash
node uji.js
```
`uji.js` adalah detektor bug + kunci anti-regresi proyek ini: memeriksa
registrasi setiap file, cache-bust setiap skrip, geometri NaN, dan kunci
anti-templating (item yang sudah unik dilarang memakai blok helper seragam
dan wajib mempertahankan penanda uniknya).

## Struktur proyek

±695 file JavaScript modular, dimuat langsung oleh `index.html`:

| Folder | Isi |
|---|---|
| `bangunan/` | 34 bangunan & kawasan (masjid, pasar, RS, bandara, sekolah, …) |
| `karakter/` | 147 file karakter, role, hewan, hantu, pemancing danau |
| `properti/` | 220 properti: kendaraan, fasilitas, peralatan, pasar, alam, … |
| `sistem/` | 96 sistem: AI NPC, lalu lintas, kolisi, cuaca, SAR, medis, … |
| `dunia/` | Terrain, jalan, langit, matahari, bulan, kebun teh, pohon |
| `animasi/` | Gerakan & aktivitas karakter |
| `face_rig/` | Mimik wajah, kedip, mulut |
| `kamera/` | Kontrol kamera |
| `vendor/` | Three.js |
| `docs/` | Audit ekosistem, rencana hard-surface, antrean anti-templating, catatan rilis |

Dokumen penting:
- [`docs/queue-anti-templating.md`](docs/queue-anti-templating.md) — antrean
  upgrade satu-per-satu dan status tiap item.
- [`docs/audit-ekosistem.md`](docs/audit-ekosistem.md) — audit menyeluruh
  (kolisi, wireframe, bug, performa) dan rencana perbaikan bertahap.
- [`docs/plan-hard-surface.md`](docs/plan-hard-surface.md) — rencana konversi
  low-poly → hard-surface.
- [`ATURAN.md`](ATURAN.md) — aturan proyek.

## Aturan emas proyek ini

1. **Haram templating.** Setiap bangunan, objek, kendaraan, dan karakter
   diidentifikasi dulu — apa namanya, apa fungsinya — lalu didesain unik
   dari fungsi itu, satu per satu mengikuti antrean. Dilarang copy-paste
   blok seragam yang hanya beda warna/angka.
2. **Unik secukupnya, jangan rame.** Penanda peran harus besar dan terbaca;
   jangan menumpuk aksesori kecil yang tidak dibutuhkan.
3. **Peran harus hidup.** Setiap fasilitas punya petugasnya, tugasnya, dan
   ruang bagi NPC untuk berjalan. Nama, isi, dan penjaga harus konsisten
   (los Rempah menjual rempah, dijaga pedagang rempah).
4. **Model prosedural sungguhan, bukan tipuan** — pohon teh berbatang dan
   berakar, tanaman berbatang-daun-bunga dengan pot dan tanah, kaca mengikuti
   bodi tanpa menembus.
5. **Verifikasi di browser** sebelum menyatakan selesai: periksa visual
   siang/malam di spawn terdekat, bukan sekadar "kode jalan".

Saat ini **53 item** sudah SELESAI-UNIK dari inventaris 393 item
(Bangunan 34, Karakter 143, Kendaraan 18, Objek 198); sisanya masih antre
untuk diupgrade berkala satu per satu.

## Status & keterbatasan yang diketahui

Jujur saja, yang belum beres:
- Performa peta besar masih lemah (±20–25 FPS, ribuan draw call) — ini
  pekerjaan teknis terbesar yang tersisa.
- Bloom/halo kadang belum terasa meyakinkan; outline belum konsisten di
  semua tempat, terutama bangunan/kendaraan pada malam hari.
- Kualitas jalan/lari karakter masih terus diperbaiki.
- Antrean upgrade anti-templating masih panjang (330 item).

## Lisensi

Belum ditentukan. Kode dan aset prosedural dibuat untuk proyek ini;
Three.js adalah milik pembuatnya masing-masing.
