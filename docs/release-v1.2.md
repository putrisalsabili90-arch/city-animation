# City Animation v1.2 — Kota Unik Satu per Satu

Rilis kedua City Animation. Sejak v1.0.0 (rilis pertama, 1 Januari 2027),
kota ini diaudit menyeluruh, sempat rusak oleh eksperimen PBR/templating,
lalu dibangun kembali dengan aturan baru yang tegas: **haram templating —
setiap item diidentifikasi dan didesain unik satu per satu sesuai fungsinya,
dan unik secukupnya, jangan rame.**

🎮 Main: https://putrisalsabili90-arch.github.io/city-animation/?v=198

---

## Sorotan

- **46 item tercatat didesain ulang unik** mengikuti antrean anti-templating
  (53 berstatus SELESAI-UNIK): 14 bangunan, 6 kendaraan, 9 objek, dan
  17 karakter — masing-masing lahir
  dari fungsi/perannya, bukan blok seragam ganti warna.
- **Visual kembali ke toon shader + outline** khas v1.0, dengan cahaya
  yang tidak lagi menyilaukan dan warna yang jenuh.
- **Pasar yang masuk akal**: nama los, barang dagangan, dan pedagangnya
  kini konsisten; setiap los dijaga pedagang yang benar-benar melayani.
- **JPO benar-benar bisa diseberangi** — naik tangga, menyeberang dek,
  turun di sisi seberang, dengan kolisi yang cocok.
- **Malam yang hidup**: lampu kendaraan NPC, senter pejalan kaki, lampu
  helm pemadam, lampu dada penyapu, dan lentera pedagang menyala otomatis
  saat gelap.

## Yang baru & berubah sejak v1.0.0

### Aturan anti-templating & antrean upgrade
- Antrean resmi di `docs/queue-anti-templating.md`: inventaris 393 item
  (Bangunan 34, Karakter 143, Kendaraan 18, Objek 198). Status saat rilis:
  **53 SELESAI-UNIK**, 330 masih antre identifikasi.
- Setiap item selesai dikunci di `uji.js`: dilarang memakai blok helper
  seragam dan wajib mempertahankan penanda uniknya.
- Koreksi penting di akhir siklus: detail berlebihan membuat karakter rame
  dan banyak yang tidak dibutuhkan. Hansip, Dokter, Tempat Sampah, dan
  Banaspati disederhanakan jadi penanda besar yang terbaca; aturan
  "unik secukupnya, verifikasi visual di browser" berlaku untuk antrean
  berikutnya. Label ANORGANIK yang meluber dari bingkainya juga diperbaiki
  dan terverifikasi di browser.

### Bangunan yang didesain ulang unik (14)
Rumah Sakit (jembatan kaca ke Ruang Jenazah, portal IGD), Pos SAR (dek
komando, dinding panjat latihan), Bandara (atap sayap airfoil), Barbershop
(mahkota sisir + gunting), Kantor Polisi (sayap SPKT terbuka vs sayap sel
tertutup, kontras biru baja agar tidak menyatu dengan fondasi), Supermarket
(kanopi keranjang troli, atap lorong belanja), Sekolah (menara jam/lonceng,
papan mading), Pom Bensin (drive-through, totem harga terbaca), Pemadam
Kebakaran (bay bernomor, menara selang terbuka), Masjid (kisi mashrabiya,
kapital muqarnas, papan jadwal shalat), Pasar (gapura joglo, pilar anyaman
bambu), Perumahan (6 rumah beridentitas A1–A6), Pusat Kota (5 menara yang
akhirnya berbeda satu sama lain), dan Warung (bar anyaman gedek, menu kapur
tergantung).

### Kendaraan yang didesain ulang unik (6)
Mobil Ambulan (pintu geser kru vs kompartemen O2, rel tandu, monitor/defib),
Mobil Jenazah (tirai lipit, roller keranda, karangan bunga), Mobil Parkir
(sensor parkir, kursi anak, dashcam), Mobil Polisi (push bumper, sekat
jeruji tahanan, nomor atap 110), Mobil SAR (rel tandu bak, area K9 terpisah,
nomor atap SAR 01), Truk Sampah (pengangkat tong sisir, tangki lindi, papan
rute TPS→TPA).

### Objek yang didesain ulang unik (9)
Showcase Pendingin (3 unit berkategori dengan isi sesuai papan nama),
Tiang Lampu PJU (fotosel, heatsink, pintu servis melengkung), Bangku Taman
(rangka besi cor scroll, bilah drainase), JPO (truss Warren, ubin pemandu
tunanetra, jalur dorong sepeda), Pembatas Jalan (profil Jersey, reflektor
cat-eye), Rambu Parkir (piktogram mengikuti zona), Tempat Sampah Pilah
(ORGANIK vs ANORGANIK yang bersih dan terbaca), Trotoar (zona furnitur vs
zona pejalan, ramp kursi roda), Kardus Logistik (flap terlipat, label QC).

### Karakter yang didesain ulang unik (17)
Anak, Bodyguard, 10 pemancing danau dengan spesialisasi masing-masing
(Bu Wati, Kakek Maman, Kang Ujang, Mas Arif, Mas Bagas, Mas Rizky,
Mbak Nisa, Pak Bambang, Pak Herman, Pak Jono), Dokter, Guru, Haji, Hansip,
dan Banaspati — semuanya kemudian disederhanakan seperlunya agar bersih
dan tidak rame.

### Pasar, interior, dan cahaya
- Empat los yang dulu menjual barang los lain tanpa penjaga (Rempah &
  Bumbu, Jajanan, Buah Musiman, Kopi & Gula) kini punya barang dan pedagang
  yang benar. Kesepuluh los punya siluet/alat khas komoditasnya dan
  pedagang dengan lingkaran tugas: berjalan di belakang meja, berhenti
  menghadap lorong untuk melayani, lalu ke ujung lain.
- Lampu interior untuk semua ruangan terdaftar (panel plafon; lentera
  gantung di masjid), menyala juga di siang hari. Interior masjid
  diterangkan: 4 titik cahaya, lentera emissive lebih besar, karpet hijau
  jenuh.
- Bayangan tegas gaya cel: PCF dengan resolusi 4096 (2048 di preset
  Performa), menggantikan bayangan lembut/pikselated sebelumnya.
- Cahaya global diturunkan agar tidak menyilaukan; saturasi, kontras, dan
  outline dipertahankan.

### Perbaikan akar masalah
- **JPO tembus pandang**: kolisi dulu hanya dua kolom; kini tangga 22 anak
  per sisi, bordes, dek, dan pagar semuanya berkolisi dan cocok dengan
  geometri. Simulasi gerak nyata: naik–menyeberang–turun tanpa tersangkut.
- **Error NaN di konsol**: urutan argumen `tabung` yang tertukar di
  barbershop, pos SAR, dan pemakaman diperbaiki; sanitasi segmen, merge
  melewati mesh NaN, dan kunci regresi di `uji.js`. Verifikasi headless:
  87.830 mesh, 0 NaN sebelum dan sesudah merge.
- **Bola hijau melayang** di tikungan jalan: pin debug yang tersembunyi
  ikut ter-merge jadi terlihat. Merge kini mewarisi status tersembunyi
  dari induknya.
- **Objek merah aneh di zebra crossing**: halo lampu rem yang muncul di
  siang hari; kini halo hanya saat mengerem **dan** gelap.
- **Dua matahari**: matahari bawaan HDRI terpisah dari matahari dinamis
  dihapus — sekarang satu matahari, bulan bertekstur.
- **Motor Cub** lebih terang dengan outline toon; **parkir motor** di
  supermarket, barbershop, dan halaman kantor polisi ditata berpetak
  dengan marka dan penahan roda.
- **Kecepatan jalan/lari** dinaikkan (peta: jalan 3,2 m/s, lari 6,4 m/s).
- **Cache**: setiap skrip yang berubah kini punya query `?v=` sendiri,
  sehingga pemain tidak lagi menerima JS lama; `uji.js` menganggap
  cache-bust yang hilang sebagai galat.

### Audit ekosistem
Audit menyeluruh (kolisi, wireframe, deteksi bug) dieksekusi bertahap
hingga emissive bloom + filmic tone mapping ACES/AgX di semua preset.
Temuan, rencana, dan sisa pekerjaan dicatat di `docs/audit-ekosistem.md`
dan `docs/plan-hard-surface.md`.

## Yang belum beres (jujur)

- Performa peta besar masih ±20–25 FPS dengan ribuan draw call.
- Bloom/halo belum selalu terasa; outline belum konsisten di semua
  bangunan/kendaraan pada malam hari.
- Kualitas jalan/lari karakter masih diperbaiki; belum disetujui final.
- Antrean anti-templating masih 330 item — upgrade berlanjut berkala,
  satu per satu, dengan verifikasi browser.
- Beberapa verifikasi visual masih terutang (mis. interior masjid yang
  diterangkan, los pasar selain dua terdepan, penyeberangan JPO langsung
  di browser).

## Tautan

- Main: https://putrisalsabili90-arch.github.io/city-animation/?v=198
- Spawn cepat: tambahkan `&spawn=helikopter` (atau `roket`, `pesawat`,
  `capung`, `jetpack`, `jpo`, `atc`, `jembatan`)
- README: lihat `README.md` di akar repo
- Rilis sebelumnya: v1.0.0 — Rilis Pertama
