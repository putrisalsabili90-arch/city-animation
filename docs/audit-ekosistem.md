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
Sisa Tahap 2: alpha-cut foliage Mogenox setelah push.

### Tahap 3 — dieksekusi (belum commit, cache-bust aq)
1. **Lambert→toon menyeluruh**: `tingkatkanMaterialPBRDunia` tidak lagi
   mengonversi ke PBR Standard; semua MeshLambertMaterial peta besar
   (buram/transparan, termasuk vertexColors/LED/kaca) menjadi
   MeshToonMaterial tangga karakter [150,215,255], warna/map/emissive/
   alpha/polygonOffset/depthWrite/side/blending dipertahankan, material
   identik berbagi cache. Subtree karakter/langit/VFX/air dikecualikan.
   `buatMaterialPBRProsedural` (pohon instanced) kini mengembalikan toon.
   Jalan di semua tier termasuk HP (gerbang `_adalahPerangkatHP` dicabut).
   Standard/Phong tersisa hanya kendaraan logam (roket/pesawat/jenazah),
   terrain shader biome, air mancur — sengaja.
2. **Cache-bust semua script**: 685/685 `?v=20270102aq` (termasuk
   vendor/assets); `uji.js` kini menggagalkan script tanpa cache-bust
   dan mengunci konversi toon (PBR Standard kembali = galat).
3. **Kerucut pemadam terbaca transparan**: opacity helm 0,15→0,10,
   lapis inti berkas 0,78→0,55, pendar lensa maks 0,65→0,42 (FrontSide
   Tahap 1 tetap).
4. **Lentera lapak hangat**: opacity berkas 0,36, genangan cahaya
   dipindah ke atas meja dagangan (y 0,92, radius 1,85, opacity 0,38)
   agar dagangan terbaca hangat malam hari.
5. **Performa**: toon+cache bersama menggantikan Standard+tekstur
   prosedural; ambang castShadow helper naik (bangunan kotak h≥0,35 &
   sisi≥0,45, bola r≥0,30; properti h≥0,30 & sisi≥0,40, bola r≥0,28).
Sisa Tahap 3: pooling partikel; substep kolisi kecepatan tinggi; swept
lantai/atap; kurangi alokasi query; stub fake-THREE uji.js.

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

## Verifikasi Tahap 3 (simulasi)
- THREE asli: 4 Lambert (termasuk transparan & polygonOffset) → 4
  MeshToonMaterial, 3 unik (merah identik berbagi), subtree karakter
  tetap Lambert, offset/transparansi utuh; `buatMaterialPBRProsedural`
  → MeshToonMaterial.
- `node uji.js`: deteksi bug sintaks 682 file, 0 galat, 1 peringatan
  (material non-toon di sumber; cache-bust kini 0 hilang), lalu berhenti
  di error stub lama `sendi.quaternion` yang sama persis di baseline
  sebelum perubahan — bukan regresi.
- `node --check` semua file berubah lolos.
- Visual browser belum dicek subagent — induk wajib: peta besar siang/
  malam toon menyeluruh tanpa shader berubah, kerucut pemadam transparan,
  lapak pasar hangat, FPS sebelum/sesudah.

## Verifikasi Tahap 2 (simulasi)
- Kelompok A 18/18, B 10/10, C 55 PASS; node --check semua berubah;
  git diff --check bersih; uji.js deteksi 682 file 0 galat 2 peringatan
  (cache-bust tanpa ?v= 585→573).
- Visual browser belum dicek subagent — induk wajib: heli tabrak gedung/
  ekor, wireframe, pintu samping, SAR tak tembus, layanan masuk bay,
  tabrak NPC, wardrobe sarung/gaun/aksesori, kelapa terang.

### Tahap 4 — dieksekusi (belum commit, cache-bust ar)
Browser ?v=120: etalase malam langit tetap siang → etalase ikut palet
fase (latar zenith, hemi/sun fase dengan lantai keterbacaan, matahari/
bulan tampil); karakter neon menyala malam → exposure malam 1,02→0,94;
lapak pasar putih dingin/pavement terang → lentera amber 0xffa64d,
berkas 0,24, pool radius 1,50 opacity 0,26, lampu gantung amber;
FPS peta 20/DC 7k → preset Seimbang skala 0,85→0,72, outline 52→38,
anim/faceRig dipangkas, auto-FPS lebih cepat (<38, 2,5 dtk, −0,12),
frustum bayangan peta 42→36. Visual/FPS browser wajib dicek induk.

### Tahap 5 — dieksekusi (belum commit, cache-bust as)
Browser ?v=121 pasar malam terang seperti siang, amber tak terlihat,
DC 8629 FPS 20. Akar: palet malam hemi 0,42 = siang + bulan 0,42 +
isi 0,14 (total 0,98 vs siang 1,59) dan exposure post sama 0,96;
amber toon teredam cahaya + berkas/pool dilemahkan tahap 4. Perbaikan:
malam total cahaya 0,98→0,44, dini hari 0,86→0,37, exposure post
malam ×0,74/senja ×0,90, lantai etalase malam diturunkan; strip amber
lapak unlit 0xff9a3d, berkas lentera 0,38, pool 0,40. DC: Seimbang
skala 0,72→0,60, DPR 1,25→1,15, outline/anim/faceRig dipangkas,
jarak LOD bangunan 285→230 (landmark 320), frustum bayangan 36→28,
castShadow hanya benda besar. Visual/FPS/DC browser wajib dicek induk.

### Tahap 6 — dieksekusi (belum commit, cache-bust at)
Browser ?v=122 pasar malam terlalu gelap, amber hanya pool, siluet
hitam, DC 6k FPS20, topdown DC 23k. Perbaikan: malam/dini total
cahaya 0,44→0,74/0,66 dengan pantulan tanah+isi amber hangat (amber
dominan, bukan biru dingin), exposure post malam 0,74→0,88; strip
amber lapak diperlebar + garis fasad unlit, berkas 0,44, pool
r2,35/0,46 menutup meja. DC: shadow pass mati malam & overview
(castShadow matahari off), overview detail/properti jarak<300
disembunyikan (siluet bangunan tetap), kendaraan overview dicull
>260m (dulu semua paksa tampil), outline aktor mati kamera >80m,
jarak bayangan aktor 42→30. Topdown malam: cahaya ×1,45.
Visual/FPS/DC browser wajib dicek induk.

### Tahap 7 — dieksekusi (belum commit, cache-bust au)
Browser ?v=123 topdown atap menutup orang/amber, plaza terang malam,
DC 6k. Atap pelana/kanopi pasar/garasi terdaftar fade topdown
(opacity 0,16 kamera tinggi/overview, material clone, depthWrite
lepas saat transparan); pool amber lapak dipindah depan lapak di
lantai agar terbaca dari atas; paving plaza granit digelapkan;
detail arsitektur statis mungil (<1,25m) otomatis LOD 150m sebagai
alternatif aman merge/instancing destruktif, memangkas DC topdown.
Visual/DC browser wajib dicek induk.

### Tahap 8 — dieksekusi (belum commit, cache-bust av)
Jack: terapkan emissive bloom + filmic tone mapping, lanjut audit.
Temuan: bloom/ACES sudah ada di Seimbang/Tinggi, tetapi preset
Performa/HP melewatkannya (uToneMode=2 tanpa ACES, bloom 0) dan render
target 8-bit memotong emissive >1 sebelum bright-pass; threshold siang
0,98 nyaris tak menangkap emissive LDR lampu/cakram matahari (<=1).
Perbaikan aman performa: Performa tetap ACES/AgX + emissive bloom
1/4 resolusi (1/16 piksel; grain/vignette/chroma mati, saturasi
performa dipertahankan), Seimbang/Tinggi bloom 1/2 resolusi; render
target HalfFloat bila WebGL2 + EXT_color_buffer_(half_)float tersedia,
fallback UnsignedByte; threshold siang/senja/malam 0,85/0,80/0,68.
`uji.js` mengunci bloom/ACES/HalfFloat dan menggagalkan uToneMode=2.
Visual/FPS browser wajib dicek induk: siang/malam bloom lampu+amber,
ACES tidak washout, FPS Performa vs Seimbang.

### Tahap 9 — dieksekusi (belum commit, cache-bust aw)
Browser ?v=125 bloom tidak terbaca, amber pool tidak ada, pavement
pale, hoodie neon malam. Akar: amber 0xff9a3d luminansi ~0,66 di
bawah threshold bloom malam 0,68 dan emissive panel LDR <=1; pool
pasar y=0,13 di bawah permukaan jalan 0,20; pavement/trotoar/plaza
terang; exposure+saturasi malam terlalu tinggi untuk toon neon.
Perbaikan: threshold malam 0,50/senja 0,72, bloom malam x2,60,
emissiveIntensity panel otonom malam 2,8/sore 1,7, lensa senter/
lentera HDR x3,2, strip amber lapak x3,0, papan lapak x1,9, pool
amber HDR x1,9 depthTest off renderOrder 4 dan pool pasar y=0,27
radius 2,35 opacity 0,58 di depan lapak; trotoar/plaza/lantai pasar
digelapkan kontras; exposure malam x0,72 dan saturasi malam x0,80
agar karakter redup sementara emissive HDR tetap bloom. uji.js
mengunci threshold/bloom/emissive HDR. Visual browser wajib induk.

### Tahap 10 — hard surface struktural bangunan (belum commit, cache-bust bf)
Screenshot Jack: bangunan masih kotak low poly. Akar: batch hard
surface sebelumnya hanya panel tempel; siluet/atap/bukaan tak berubah.
Helper struktural baru (sudutBevelHS, corniceHS, atapBertingkatHS,
kolomHS, bukaanInsetHS, siripFasadHS, massaChamferHS, gevel atap
pelana) diterapkan ke 22 bangunan prioritas terlihat; daftar audit
per bangunan di docs/plan-hard-surface.md. Sisa: peternakan/TPA
(kandang), area alam bukan massa. uji.js mengunci helper + penerapan.
Visual/DC/FPS browser wajib dicek induk sebelum klaim selesai.

## Tahap 11 — PBR material menyeluruh (2027-01-02, belum commit)

Temuan & perbaikan lengkap di plan-hard-surface.md bagian "Audit PBR
material menyeluruh": akar toon_menyeluruh mematikan PBR prosedural +
envMapIntensity rata 0,12; kini dunia/bangunan/objek/kendaraan PBR
Standard (16 preset, normal/roughness/bump prosedural, env IBL per
bahan), karakter/hewan tetap toon, performa tanpa peta. Cache-bust
`?v=20270102bg`. Sisa: verifikasi visual browser + FPS; foliage
alpha-cut Mogenox terpisah.

### Tahap 12 — PBR terbaca + merge DC (audit v136, belum commit, cache-bust bh)
Browser v136: PBR belum terbaca, FPS 20, DC tinggi, pasar lengang.
Akar terukur: (1) roughnessMap bernilai ~roughness sehingga efektif
roughness^2 dan pengali >1 ter-clamp byte -> variasi flat (aspal efektif
0,74-0,74); (2) envMapIntensity 0,2-0,4 + env prosedural gradien flat ->
fresnel/refleksi seragam tak terlihat; (3) kaca metalness 0,10 Standard
tanpa clearcoat/ior, cat tanpa clearcoat; (4) ribuan mesh statis kecil
masing-masing draw call; (5) exposure malam x0,72 menghancurkan PBR.
Perbaikan: kaca/cat/keramik MeshPhysicalMaterial (clearcoat 1/1/0,65,
reflectivity, ior 1,5/1,46; kaca metalness 0 env 2,4; cat metalik flake
0,35 env 1,5; logam env 1,6, beton/kayu/aspal 0,55-0,65); scalar
roughness = puncak dan peta pengali di bawahnya dengan pusat height per
jenis -> efektif aspal 0,67-1,00, beton 0,60-0,98, kayu 0,46-0,92
(terukur simulasi THREE r128); env-only kontras tinggi (pita horizon
terang, tanah gelap, siluet blok, malam glow amber kota + titik bulan)
untuk PMREM, latar tampak tidak berubah; gabungMeshStatis per sel 32m +
material + bucket jarakLOD + cast/receive (dinamis/karakter/kendaraan/
transparan/emissive/interior/atap-fade dikecualikan), dipanggil setelah
PBR di peta besar lalu LOD didaftarkan ulang — simulasi 430 mesh -> 138;
pasar +4 lapak baris antara (rempah/jajanan/buah/kopi) + peti/karung sisi
lapak, koridor tetap bebas; exposure malam 0,72->0,87, saturasi malam
0,80->0,88. uji.js mengunci semuanya. Visual/FPS/DC browser wajib induk:
kaca miring fresnel, cat clearcoat, belang roughness aspal/beton, DC
pasar/peta, pasar padat, malam tidak crushed.

### Tahap 13 — DC 7k + PBR tak terbaca di render nyata (audit v137, belum commit, cache-bust bi)
Pengukuran simulasi THREE r128 vendor, peta penuh dibangun nyata:
88.601 mesh, 31,6 jt vertex (SphereGeometry 19.342 mesh/20,2 jt),
5.123 material unik; toon 23.842, basic 14.835 (outline BackSide
10.985), Standard 44.588, Physical 4.302 setelah PBR.
Akar DC: merge v136 kandidat hanya 5.058 mesh karena grup bangunan
adalahBangunanPeta (45.787 mesh) + interior LOD dikecualikan total dan
kunci grup per material.uuid terfragmentasi warna; DC simulasi frustum
orbit pasar hanya turun ~3% (18.313 -> 17.802 main). Sisa DC browser
didominasi karakter toon+outline (sendi 24.259 mesh, outline cull
30m) dan kendaraan (8.960, cull 160m) yang memang dinamis.
Akar PBR tak terbaca: (1) post pow(scene,2.2) adalah gamma decode
GANDA — rtScene encoding Linear, scene sudah linear HDR; midtone
0,5->0,22, variasi specular/roughness terkuadratkan hilang, bayangan
crushed; (2) albedo hex sRGB dipakai mentah di pipeline linear
(terang/desaturasi); (3) normal map nyaris datar (deviasi rata-rata
beton 8,3/255, slope efektif 0,04); (4) UV repeat per muka kotak,
fasad 20m = baut 5cm; (5) roughness scalar puncak 1,0 untuk 40.114
mesh, env beton 0,6.
Perbaikan: merge menembus grup bangunan/interior dengan jarakLOD
efektif min(mesh, bangunan 230/320, interior 96), merged siluet
mewarisi adalahBangunanPeta+nama, interior mewarisi grupInteriorLOD;
warna dibake vertex color, kunci grup kelas material (jenis/rough/
metal/env/clearcoat/maps/side/opacity), tier jarak dikuantisasi,
kaca transparan ikut, bake cepat tanpa clone (kofaktor normal,
batch remove). Kandidat 35.854 -> 2.711 (1.660 grup), mesh total
88.601 -> 55.458, DC simulasi main pasar-orbit-dekat 18.313 ->
12.480 (-32%), orbit-jauh 28.520 -> 21.042 (-26%), pusat 15.372 ->
12.054, shadow casters pasar 1.419 -> 1.224; merge 2,8 dtk sekali
muat peta. PBR: gamma decode ganda dihapus, exposure linear 1,30
(malam x0,80), kontras natural 1,10->1,18; albedo+emissive PBR
convertSRGBToLinear sekali; slope normal 4,2->15 (deviasi beton
8,3->27,0/255, aspal 11,5->34,2); UV dunia per meter dari posisi
dunia sumbu dominan (tileDunia per jenis, signage map asli utuh);
roughness beton 0,78->0,62, aspal 0,74->0,58, kayu 0,70->0,55,
genteng 0,58->0,45; env beton 0,85, aspal 0,90, genteng 1,00;
bumpScale x3; kontras detailMap diperkuat. uji.js mengunci semuanya:
deteksi bug 682 file 0 galat 1 peringatan lama, lalu berhenti di
stub fake-THREE lama sendi.quaternion (pre-existing).
Visual/DC/FPS browser wajib induk: DC pasar/pusat/topdown, kontras
siang (tidak washout/crushed), malam bloom amber tetap terbaca,
detail normal/roughness fasad+aspal dekat, signage/warna bangunan
tidak berubah identitas, interior+bangunan jauh tetap cull benar.

## Tahap 14 — Pulihkan baseline visual rilis v1.0.0 (Jack: rilis pertama bagus, sekarang hancur)
Audit diff v1.0.0..HEAD sistem visual: yang menghancurkan bukan fitur
fungsional, melainkan pipeline v136-v145: (1) traversal PBR menyeluruh
mengonversi toon bangunan/properti/kendaraan -> Standard/Physical +
detailMap bata/beton + env tinggi; (2) albedo convertSRGBToLinear +
decode gamma post dihapus + exposure/saturasi diubah -> kota pucat
terlalu terang; (3) hemi/sun/sky fase digeser dari v1; (4) albedo
tanah/plaza/trotoar/rumput digelapkan untuk mengompensasi washout;
(5) outlineMax Seimbang 52->30.
Pemulihan tanpa menghapus fitur sesudahnya (geometri unik queue,
spawn, lampu malam, contact shadow, merge statis tetap): traversal
kembali cakupan v1 (hanya Lambert sisa; toon+outline utuh), material
eksplisit v1 (tanpa konversi sRGB, env rendah, slope/roughness/detail
v1), post v1 (decode pow2.2, exposure 0,96, bloom threshold 0,98/
malam 0,72, bloom malam x1,45, RT 8-bit), grading v1 (saturasi 1,22
kontras 1,10, performa 1,30), fase cahaya/langit v1, env rata 0,12,
albedo tanah/plaza/trotoar/rumput v1, outlineMax Seimbang 52.
Cache-bust ?v=20270102bu. Kunci uji.js dibalik ke baseline v1.
