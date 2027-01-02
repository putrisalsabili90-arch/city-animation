# Audit Ekosistem City Animation

Tanggal: 2027-01-02 · Basis: commit 6274cfc (?v=117) · Metode: audit kode
seluruh domain (sistem, kamera, karakter, animasi, bangunan, dunia, properti,
kolisi, wireframe), `node --check`, simulasi Node, temuan browser ?v=117.
Visual browser akhir wajib oleh induk sebelum push.

## Peta ekosistem

| Domain | File JS | Baris |
|---|---:|---:|
| sistem | 96 | 50.436 |
| properti | 216 | 16.812 |
| bangunan | 34 | 10.731 |
| dunia | 41 | 7.384 |
| animasi | 107 | 6.901 |
| karakter | 143 | 5.840 |
| kamera | 3 | 1.814 |

685 script terdaftar, 0 hilang, 0 ganda, 0 file domain tak terdaftar.
585 script tanpa `?v=` cache-bust (risiko JS basi). Material non-toon:
111 Lambert, 61 Standard, 2 Phong — Lambert buram peta besar dikonversi
PBR Standard oleh `tingkatkanMaterialPBRDunia` (akar "shader berubah");
bangunan/hewan sudah toon dan tidak disentuh konversi.

## Temuan browser ?v=117 (malam, Weight Paint ON)

1. Sepatu satu per kaki menempel jalan/lari dekat. ✅
2. Kerucut senter helm pemadam besar hampir opak. → diperbaiki Tahap 1.
3. Pedagang lapak pasar tanpa lentera, lapak gelap. → diperbaiki Tahap 1.

## Temuan audit kode (prioritas)

### P0/P1 pasti
- **Kolisi TPA**: kendaraan tidak bisa masuk koridor TPA x>386
  (`infoHalanganStatis` tanpa pengecualian koridor); pejalan di koridor
  melangkah keluar = teleport x ke 388. → diperbaiki Tahap 1.
- **Sensor traffic mati**: `DAFTAR_KENDARAAN_PETA` tidak pernah ada
  (registry nyata `DAFTAR_KENDARAAN`). → diperbaiki Tahap 1.
- **Nama fungsi medis salah** `apakahAktorBertugasMedis` (nyata:
  `apakahAktorSedangBertugasMedis`) di ai.js/tukang_parkir.js.
  → diperbaiki Tahap 1.
- **Pose mendarat jetpack/parasut overshoot**: progres akhir pinggul
  melayang 1.26/1.28, lutut hiperekstensi negatif. → diperbaiki Tahap 1.
- **`t` NaN** ke `animasikan()` = ratusan kanal pose NaN. → sanitasi Tahap 1.
- **Kaca bangunan** `depthWrite:true` (126 pemakai `kotakKaca`) artefak
  sorting. → diperbaiki Tahap 1.
- **Konversi PBR menghilangkan** `polygonOffset` (marka jalan/zebra),
  `alphaTest`, `depthWrite`, `emissiveIntensity`; kunci cache tak memuat
  side/offset. → diperbaiki Tahap 1 (properti dipertahankan).
- **Helikopter terbang** hanya bertabrakan Ryulab Tower; gedung lain
  tembus; jejak simetris ekor tembus 2,5–3,7m. → diperbaiki Tahap 2.
- **Kendaraan SAR** (mobil/heli/perahu) tanpa kotak kolisi terdaftar.
  → diperbaiki Tahap 2.
- **Pintu dinding samping** blok kolisi terputar 90° (bengkel mobil/motor,
  toilet rumah); wireframe menggambar blok salah yang sama. → diperbaiki Tahap 2.
- **Wireframe kendaraan per-bagian** digambar N kotak ukuran penuh
  bertumpuk; kotak 2D digambar 6m vs kolisi 20m; `KOLISI_HELIKOPTER`/pad
  tidak digambar. → diperbaiki Tahap 2.
- **Opsi `perbaruiTrafficAI`** tak pernah dikirim caller (kendaraanPemain/
  aktor) → tabrakan NPC→pemain mati. → diperbaiki Tahap 2.
- **Kendaraan layanan** SPBU/bengkel/tambal lerp garis lurus tanpa rute/
  kolisi menembus bangunan/air. → diperbaiki Tahap 2.
- **Wardrobe**: bola kulit pergelangan tembus kerah sepatu bottom pendek;
  sepatu tanpa sendi jari (toe-off melayang, outline ~9× terlalu tipis);
  torso baru tidak masuk daftar pakaian + hem sempit; aksesori `topi`/
  `kumis`/`ikat`/mulut tertentu diam-diam tidak dibangun; sarung/gaun
  kaku kaki tembus kain; pose tugas pergelangan di bawah tanah.
  → diperbaiki Tahap 2.
- **Weight paint bind pose** dari pose apa pun saat pertama dekat kamera.
  → diperbaiki Tahap 2.
- **Hutan/kamboja vertexColors putih** ditebak PBR `beton`; pondasi,
  jembatan, lampu LED kecil ikut PBR. → diperbaiki Tahap 2.
- **Pelepah kelapa tint ganda** terlalu gelap + 12 material/pohon tanpa
  cache. Tajuk bola TPA & tanaman primitif layak alpha-cut (foliage
  Mogenox menunggu push). → diperbaiki Tahap 2.

### P2/P3
A* potong sudut diagonal + kotak rotasi AABB; dorong-keluar kolisi AABB
mengembang bukan OBB; tanpa swept/substep (tunneling kecepatan tinggi);
lantai/atap rapuh kecepatan jatuh; grid kolisi basi bila kotak berpindah;
castShadow helper terlalu longgar (58% kotak bangunan, 45% properti);
partikel api ~115 draw call/kebakaran; alokasi per frame jalur kolisi;
opsi lain tak terkirim (cuaca AI, skenario, dll.); referensi yatim
properti `mejaKantor`; papan tulisan satu sisi.

## Plan perbaikan bertahap

### Tahap 1 — dieksekusi audit ini (belum commit)
1. Berkas cahaya FrontSide (tidak opak) + opacity helm 0,15 + berkas
   pemadam 7m/r1,45.
2. Lentera lapak pasar (6 lapak) auto gelap + registry lampu statis
   terpusat `daftarkanLampuStatis/perbaruiLampuStatis`.
3. Kolisi koridor TPA kendaraan + anti-teleport pejalan.
4. Sensor traffic registry benar; nama fungsi medis benar.
5. Pose mendarat jetpack/parasut berakhir netral; sanitasi `t` NaN.
6. Kaca bangunan `depthWrite:false`; konversi PBR mempertahankan
   polygonOffset/alphaTest/depthWrite/emissiveIntensity + kunci cache;
   `buatMaterialToon` meneruskan polygonOffset.
7. **Deteksi bug otomatis di `uji.js`** (permintaan Jack): jalan paling
   awal, kumpulkan semua temuan — sintaks 682 file, script hilang/ganda,
   kolisi/wireframe/senter/auto-gelap hilang, berkas DoubleSide = galat;
   cache-bust hilang & material non-toon = peringatan tercetak.
8. Cache-bust `?v=20270102am`: lighting, senter, kebakaran, bangunan,
   pasar, animasi, jetpack, parasut, kolisi, material_pbr, ai, traffic.

### Tahap 2 — dieksekusi (belum commit, cache-bust an/ao/ap)
A Kolisi/wireframe: heli per-bagian vs semua gedung solid (rotor tanpa
kotak, turun atap non-pad belum ditahan); registrasi SAR mobil/heli/
perahu tidakKendarai; pintu samping rotY 90°; wireframe bagian sendiri,
2D y −2..20, KOLISI_HELIKOPTER fuchsia + pad teal.
B Traffic/layanan: opsi terkirim (akar peta membuang + kecepatanMobil
tak pernah diisi → kelajuanMobil), NPC hindari pemain jalan kaki;
layanan SPBU/bengkel/tambal rute jalan + gerbang apron + kolisi lokal
+ detour anti-macet.
C Wardrobe/weight/PBR: bola kulit sembunyi, sepatu sendi jari, outline
0,014, torso terdaftar hem lebar, aksesori topi/kumis/apron/ikat/mulut,
sarung/gaun mekar, pergelangan pose tugas ≥0,11; bind pose netral;
vertexColors/LED bebas PBR, pondasi/jembatan toon, kelapa tint tunggal.
Sisa Tahap 2: material Lambert→toon menyeluruh, alpha-cut foliage
Mogenox setelah push.

### Tahap 3 — performa & ketahanan
Cache-bust menyeluruh 585 script; ambang castShadow; pooling partikel;
substep kolisi kecepatan tinggi; swept lantai/atap; kurangi alokasi query.

## Implementation plan
1. Induk push Tahap 1+2 sebagai build berikutnya.
2. Tes browser sendiri: malam Weight Paint jalan/lari dekat; pemadam
   kerucut transparan; lapak pasar berlentera; bermobil masuk koridor
   TPA; mendarat jetpack/parasut; fase waktu pindah-pindah.
3. `node uji.js` tiap build (deteksi bug otomatis di awal; uji lama
   berhenti di stub fake-THREE lama `sendi.quaternion` — bukan regresi,
   perbaiki stub di Tahap 3).
4. Tahap 2 per kelompok dengan verdict Jack; Tahap 3 setelahnya.

## Verifikasi Tahap 1 (simulasi)
- `node --check` semua file berubah lolos; `git diff --check` bersih.
- Deteksi bug: sintaks 682 file, 0 galat, 2 peringatan (585 cache-bust,
  material non-toon).
- Jepit koridor: keluar koridor (500,39) → (500,42) bukan teleport;
  koridor (500,100) tetap.
- Mendarat akhir: jetpack & parasut pinggulY 0,96, lutut +0,05.
- Visual browser belum dicek subagent — induk wajib cek sebelum klaim.

## Verifikasi Tahap 2 (simulasi)
- Kelompok A 18/18, B 10/10, C 55 PASS; node --check semua berubah;
  git diff --check bersih; uji.js deteksi 682 file 0 galat 2 peringatan
  (cache-bust tanpa ?v= 585→573).
- Visual browser belum dicek subagent — induk wajib: heli tabrak gedung/
  ekor, wireframe, pintu samping, SAR tak tembus, layanan masuk bay,
  tabrak NPC, wardrobe sarung/gaun/aksesori, kelapa terang.
