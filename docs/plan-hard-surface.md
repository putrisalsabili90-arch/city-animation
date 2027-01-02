# Plan Konversi Low Poly → Hard Surface Modeling

Tujuan: seluruh ekosistem city-animation naik dari kotak low-poly polos menjadi
hard-surface modeling prosedural: tepi chamfer/bevel yang menangkap cahaya,
panel inset dengan seam, lis/trim berlapis, baut/rivet, ventilasi berslat,
bracket penyangga, plinth berprofil, dan detail mekanis (engsel, rel, pipa,
flensa) — tanpa mengubah gameplay, kolisi, rig, atau siluet yang sudah
disetujui Jack. Gaya tetap toon shader [150,215,255] + outline karakter;
hard surface adalah soal bentuk, bukan mengganti shader jadi PBR.

## Prinsip aman (berlaku semua tahap)

1. **Siluet & kolisi tidak berubah.** Detail hard-surface menempel di dalam
   atau tepat di permukaan volume lama; tidak ada kotak kolisi baru kecuali
   detail memang solid dan besar.
2. **Helper bersama dulu, baru per objek.** Primitif hard-surface dibuat sekali
   di alat bersama (`buatAlatBangunan`, nanti `buatAlatProperti` dan alat
   karakter/kendaraan), lalu dipakai ulang — bukan copy-paste per file.
3. **Draw call dijaga.** Detail kecil diberi `jarakLOD` (150–220 m) dan tidak
   castShadow; panel memakai strip kotak bersama geometri `geoKotak`.
   FPS peta besar saat ini ~20–24, jadi tiap tahap wajib ukur DC/FPS.
4. **Satu kelompok per tahap, verifikasi browser tiap tahap.** Urutan:
   bangunan → objek/properti → kendaraan → karakter → dunia/lingkungan.
   Karakter terakhir karena paling sensitif (weight paint, rig, clipping).
5. **Cache-bust** setiap file yang berubah; `node uji.js` bug detection
   harus 0 galat; catat progres di dokumen ini.

## Inventaris ekosistem (2027-01-02)

| Kelompok | Skala | Kondisi awal |
|---|---|---|
| Bangunan `bangunan/` | 34 file, ±10.769 baris | Kotak `kotak()` bersama; sebagian sudah ada fascia, mullion, sill, parapet |
| Karakter `karakter/` | 143 file | Toon + outline + weight paint; aksesori masih primitif |
| Properti/objek `properti/` | 216 file | Campuran; sebagian detail (cuanki, mixer), sebagian kotak |
| Kendaraan `properti/kendaraan/` + sistem | heli, pesawat, roket, mobil, motor Cub GLB, truk, perahu | Cub sudah GLB; lain prosedural primitif |
| Dunia `dunia/` | 41 file | Terrain, jalan, air, langit; foliage alpha-cut menunggu Mogenox |
| Sistem/animasi/kamera | 96 + 107 + 3 file | Bukan target modeling; hanya disentuh bila helper perlu |

## Tahap 1 — Bangunan (prioritas, DIKERJAKAN 2027-01-02)

Helper baru di `buatAlatBangunan` (`bangunan/bangunan.js`):
- `panelHS` — panel dinding inset: bingkai 4 strip + pelat cekung + 4 baut.
- `lisHS` — lis/trim horizontal dengan tutup ujung (end cap) miring.
- `ventilasiHS` — ventilasi dinding: bingkai + slat miring berlapis.
- `bracketHS` — bracket L penyangga kanopi/papan dengan diagonal.
- `plinthHS` — plinth dasar berprofil chamfer dua tingkat.

Penerapan pertama (aman, fasad menghadap jalan):
- Pasar: panel + ventilasi di pilar gerbang, panel depan meja lapak,
  bracket kanopi lapak.
- Supermarket: panel fasad kiri/kanan pintu, ventilasi dinding depan,
  plinth dasar fasad.
- Warung: panel dado depan, bracket kanopi jendela atas.

Berikutnya di tahap ini (satu per satu): masjid, rumah sakit, sekolah,
bandara, pos SAR, pemadam, kantor polisi, perumahan, pusat kota, barbershop,
pom bensin, bengkel, TPA, pabrik, pos ronda, tambal ban, kantor tukang
bangunan, peternakan, taman bermain, pemakaman, hutan keramat, pantai,
danau pemancingan, sawah/kebun, kebun jagung, insinerator, daur ulang.

## Tahap 2 — Objek/properti

Helper yang sama dipindah/diduplikasi ke `buatAlatProperti`: peti/krat
berusuk, tong berflensa, tiang lampu berbase plate + baut, pagar berpanel,
bangku berprofil, gerobak berpanel, etalase berbingkai, peralatan dapur/
bengkel/pasar satu per satu per folder `properti/*`.

## Tahap 3 — Kendaraan

Per kendaraan satu per satu: mobil (panel pintu seam, handle, grille slat,
velg berpalang, spion berbatang), truk sampah (rusuk bak, engsel, hidrolik),
ambulan/polisi/SAR/jenazah, motor NPC, perahu (lambung berprofil, rel),
helikopter (panel fuselage seam, rivet, intake), pesawat (panel, flap track),
roket (ring flensa, pipa eksternal). Motor Cub GLB tidak diubah.

## Tahap 4 — Karakter

Hanya aksesori & perlengkapan hard-surface: helm (visor, vent), ransel
(gesper, strap), sepatu (sol berprofil, eyelet), alat tangan (senter,
sapu, selang), seragam (kantong, kancing, epaulet). Badan/wajah tetap
toon chibi; wajib cek weight paint + clipping jalan/lari/duduk tiap ubahan.

## Tahap 5 — Dunia/lingkungan

Jembatan (girder, railing berpanel), jalan (kanstin berprofil, marka timbul),
trotoar, dermaga, menara ATC, tiang listrik (crossarm, insulator), rambu
berbingkai, pagar pembatas. Foliage alpha-cut Mogenox tetap jalur terpisah.

## Verifikasi tiap tahap

1. `node --check` file berubah; `node uji.js` 0 galat.
2. Simulasi helper: jumlah mesh, LOD terpasang, tidak ada NaN.
3. Browser: siang + malam, dekat + jauh, DC/FPS sebelum-sesudah.
4. Screenshot pembanding untuk Jack; verdict Jack sebelum lanjut kelompok
   berikutnya bila bentuk berubah besar.

## Progres Tahap 2 — Objek/properti (batch 1, 2027-01-02)

Helper di `buatAlatProperti` (`properti/properti.js`): `panelHS` (panel inset
ber-baut + seam), `rusukHS` (rusuk vertikal peti/tong/bak), `flensaHS`
(cakram + baut keliling), `lisHS` (lis chamfer + end cap), `ventilasiHS`
(slat miring), `bracketHS` (pelat + lengan + diagonal), `bautHS`. Semua
detail ber-`jarakLOD` 110–160 dan tidak castShadow.

Penerapan batch 1: tiang lampu (flensa base, collar ring, panel akses kabel,
gusset lengan), bangku taman (baut bilah, lis tepi dudukan), tempat sampah
(panel depan, rusuk belakang, lis rim), pembatas jalan (lis chamfer dua
sisi, baut seam segmen), kardus logistik/peti (rusuk sisi, pelindung sudut,
panel seam), hidran air (flensa baut keliling, rusuk badan), showcase
pendingin (ventilasi kompresor berslat, panel servis, lis kick plate).

Berikutnya satu per satu per folder: `properti/peralatan` (gerobak bakso/
mie/es krim, pikulan cuanki, kompresor, dongkrak), `properti/rumah_tangga`
(rak gondola, troli, meja kasir, ranjang pasien), `properti/fasilitas`
(gazebo, ayunan, loker, rak palet, tabung APAR, kerucut), `properti/pasar`
(timbangan, keranjang), `properti/elektronik` (palang parkir, lampu lalu
lintas, komputer, barber pole). Kendaraan tetap Tahap 3, karakter Tahap 4.

### Perbaikan pool amber v126 (bersamaan batch ini)

Pool tanah v126 cakram keras additive opacity 0,58, HDR ×1,9,
`depthTest:false`, melayang y=0,27 (19 cm di atas pondasi pasar y=0,08).
Diperbaiki: soft radial falloff tekstur halo Gaussian yang sama dengan
`buatPendarTanahOtonom` (alpha → 0 di tepi), opacity dibatasi ≤0,26
(pasar 0,24), tanpa HDR multiply, `depthTest:true` + polygonOffset,
pool pasar y=0,10 (pondasi 0,08 + 0,02) radius 2,60. Halo bloom tetap
terbaca dari lensa lentera HDR ×3,2 + strip/papan amber HDR, bukan pool.
Hoodie kena amber: lapak mendaftarkan cahaya amber nyata
`daftarkanLampuOtonom` interior (0xffa64d, jarak 9, intensitas malam
1,55) sehingga pool PointLight terdekat menerangi karakter/dagangan.

## Progres Tahap 3 — Kendaraan (batch prioritas, 2027-01-02)

Helper Tahap 2 (`panelHS`/`ventilasiHS`/`lisHS`/`bautHS` di
`buatAlatProperti`) dipakai ulang; semua detail ber-`jarakLOD` 110–160,
tidak castShadow, siluet/kolisi/rig pintu tidak berubah, panel pintu
menempel di engsel pintu masing-masing (ikut membuka), teks kendaraan
(POLISI/BASARNAS/TIM SAR/signage truk) tidak tertutup. Baut panel kecil
dimatikan (`baut: false`) demi draw call; seam + bingkai tetap.

- Mobil sedan (`mobil_parkir`): panel inset pintu ber-seam tengah,
  ventilasi fender depan, panel quarter belakang.
- Truk sampah: panel inset pintu kabin, panel bawah bak kompaktor
  ber-seam (di bawah signage, di atas rel), panel hopper belakang.
- Ambulan: gril depan berslat, panel bawah kabin medis terbelah roda
  belakang, panel bawah pintu belakang ganda.
- Polisi: lis chamfer pintu di bawah teks POLISI, ventilasi fender
  depan, panel quarter belakang biru.
- SAR: lis chamfer pintu di bawah teks, panel inset tailgate,
  ventilasi fender depan, rivet lis atas bak.
- Jenazah: gril depan berslat berbingkai krom, panel bawah bodi
  samping di antara roda, panel pintu belakang ganda.

Cache-bust `?v=20270102az` untuk 6 file kendaraan; `uji.js` mengunci
kehadiran hard surface Tahap 3 di keenamnya. Berikutnya satu per satu:
pemadam, molen, polisi lalu lintas, motor NPC/hansip/skuter, perahu
SAR, helikopter + SAR, pesawat, roket. Motor Cub GLB tidak diubah.

## Progres Tahap 4 — Karakter, aksesori saja (batch 1, 2027-01-02)

Badan/wajah/rig tidak disentuh. Helper `detailHS`/`cincinHS` di
`buatKarakter`: kotak/silinder polos tanpa outline, `castShadow` mati,
geometri cache bersama — hemat draw call per NPC.

- Ransel: panel belakang inset + seam, gesper + pin emas tali depan.
- Helm (`helm` + wardrobe helm 7/8): visor depan, crest tengah, vent
  samping, strap dagu.
- Sepatu dasar (neon + non-neon) dan wardrobe: midsole strip flush
  dasar (tidak menambah tinggi/sink), heel counter, seam toe cap;
  sandal wardrobe hanya midsole.
- Seragam (`sabuk`): epaulet + kancing emas di dada (kaku torso),
  kantong dada berflap + kancing di bawah garis pantul.
- Tabung udara: dua band pengikat + valve emas.
- Senter tangan: bezel berulir, tombol switch, tutup ekor.

### Cek weight paint

- Detail rigid mat.hitam/emas sengaja di luar `meshPakaian` sehingga
  tidak dideformasi LBS; view Weight Paint menampilkannya kaku
  mengikuti sendi induk lewat daftar tampil objek lain.
- Detail mat.garis/jaket masuk `meshPakaian`: panel ransel/kantong
  berbaur badan seperti ransel/jaket aslinya; heel/toe sepatu anak
  mesh sepatu sehingga ditandai `_wpSepatuKaku` (100% pergelangan/
  jari kaki) dan ikut disembunyikan wardrobe + barefoot masjid;
  crest helm induk kepala dilewati deformasi (kaku kepala).
- Senter grup `ItemSenter` memang `abaikanWeightPaint` (efek cahaya),
  detail barunya kaku di tangan.
- Simulasi fake-THREE: karakter biasa 14 detail HS (5 di meshPakaian,
  9 rigid), pemadam 24 (7/17), 0 castShadow, 0 outline anak, 8 detail
  sepatu anak `daftarSepatu`.

Cache-bust `?v=20270102ba` untuk `karakter/karakter.js`,
`karakter/wardrobe.js`, `sistem/senter.js`; `uji.js` mengunci Tahap 4.
Berikutnya: alat tangan lain (sapu, selang, pentungan), topi dinas/
kasual, tas pinggang, stetoskop, celemek — tetap aksesori saja, cek
weight paint + clipping jalan/lari/duduk di browser tiap batch.

## Progres Tahap 5 — Dunia/lingkungan (batch prioritas, 2027-01-02)

Siluet/kolisi/rute tidak berubah; detail jembatan ber-`jarakLOD` 190,
tidak castShadow; chamfer/nat jalan memakai `segiEmpat` tergabung
(tanpa draw call baru).

- Jembatan sungai vertikal + horizontal (Pemakaman/TPA): girder I-beam
  longitudinal (web + flensa bawah terang), cross beam, rel atas terang
  + strip tengah + tiang railing inset di parapet, sambungan dilatasi
  ujung dek, plinth abutment dua tingkat.
- Jalan raya: chamfer terang tepi kanstin + nat ubin trotoar berkala
  (marka timbul sudah ada).
- JPO: flensa baut kaki + collar kolom, flensa girder bawah dek,
  strip panel railing, lis chamfer tepi dek, stringer baja tangga.
- Trotoar prop: lis chamfer kanstin + flensa baut bollard.
- Rambu parkir: flensa baut tiang, clamp bracket, bingkai tepi papan
  (teks bebas), panel servis belakang umpak.
- Menara ATC: plinth podium, ventilasi samping berslat, panel akses
  batang ber-seam, lis balkon (teks MENARA ATC/ATC TOWER bebas).

Cache-bust `?v=20270102bb` untuk `dunia/jalan_raya.js`,
`properti/fasilitas/jembatan_penyeberangan.js`,
`properti/fasilitas/trotoar_jalan.js`,
`properti/fasilitas/rambu_parkir.js`, `bangunan/bandara.js`;
`uji.js` mengunci Tahap 5 di kelimanya. Berikutnya: dermaga/perahu
tambat, tiang listrik (belum ada objeknya — perlu inventaris kabel),
pagar pembatas kawasan, rambu lalu lintas lain, selokan bergrating.
Foliage alpha-cut Mogenox tetap jalur terpisah.

## Progres Tahap 1 batch 2 + JPO/ATC/jembatan (2027-01-02)

- Masjid: panel dado fasad berbingkai emas, plinth segmen fasad, bracket
  kanopi serambi, lis tepi serambi, panel + ventilasi menara adzan.
- Rumah sakit: panel dado bawah kaca fasad, bracket kanopi IGD, lis merah
  tepi kanopi, ventilasi rumah mesin atap, panel servis unit AC atap.
- Sekolah: panel dado bawah jendela 5 segmen, ventilasi band atas,
  plinth fasad bercelah ambang pintu, bracket kanopi selasar, lis atap.
- Jembatan sungai vertikal/horizontal/TPA: marka dek lengkap (kuning
  ganda tengah, marka tepi, putus lajur; segiEmpat tergabung) + lampu
  jembatan otonom di parapet (panel LED emissive, berkas, pendar dek,
  PointLight pool malam; 4 per jembatan vertikal, 2 Pemakaman,
  berselang 24 m di Jembatan Laut TPA).
- Discoverable: menu lokasi + `?spawn=jpo` (trotoar selatan JPO 64,-8
  menghadap bentang) dan `?spawn=atc` (Menara ATC 264,-220, kamera
  jarak 34 tinggi 0 — elevasi puncak 23,6° di dalam FOV, jetpack di
  sisi bingkai); framing spawn jetpack dimundurkan (15 m) agar menara
  ikut terbaca.

Cache-bust `?v=20270102bc` untuk masjid/rumah_sakit/sekolah/jalan_raya/
jalan; `uji.js` mengunci batch ini. Berikutnya Tahap 1: bandara terminal,
pos SAR, pemadam, kantor polisi, perumahan, pusat kota, barbershop,
pom bensin, bengkel, TPA, pabrik, pos ronda, tambal ban, kantor tukang
bangunan, peternakan, taman bermain, pemakaman, hutan keramat, pantai,
danau pemancingan, sawah/kebun, kebun jagung, insinerator, daur ulang.

## Perbaikan spawn/lampu + Tahap 1 batch 3 (2027-01-02)

- Spawn JPO dipindah ke sisi utara rata (68,5/-18,6, tinggiPeta 0,00;
  kamera timur laut 82,7/-33,8 jarak 21). Sisi selatan lama di bukit
  y~4,9 menelan kaki tangga selatan dan menghalangi kamera; segmen
  kamera→JPO kini maks h=0,03.
- Spawn ATC jarak 34→60, tinggi -0,02: elevasi puncak beacon relatif
  15,85° di dalam setengah-FOV vertikal 17,5° (margin 1,65°), jendela
  kabin/radar/beacon tidak terpotong. Beacon antena kini emissive
  merah HDR otonom malam/sore (bloom).
- Lampu JPO (sebelumnya tidak ada): 6 panel LED emissive HDR di bawah
  atap (4 dek + 2 bordes), berkas volumetrik, pendar lantai dek,
  PointLight pool otonom.
- Dek jembatan gelap malam: pool glow opacity 0,10→0,26 (soft
  falloff), lebar 4,6→6,4, berkas 0,10→0,17, intensitas PointLight
  1,35→2,3 jarak 24, lampu tengah ditambah (vertikal dz -12/0/12,
  horizontal 3 titik, TPA tiap 18 m). Akar tambahan: `lighting.js`
  menilai jarak grup dari lampu pertama sehingga glow jembatan
  panjang mati total; kini dari lampu terdekat.
- Hard surface Tahap 1 batch 3: pos SAR, pemadam kebakaran, kantor
  polisi — panel dado/pilar fasad, ventilasi band atas/ambang bay,
  plinth segmen bercelah pintu/bay, bracket kanopi, lis tepi
  atap/kanopi; teks signage bebas, kolisi/siluet tetap.

Cache-bust `?v=20270102bd` untuk jalan_raya, lighting,
jembatan_penyeberangan, bandara, pos_sar, pemadam_kebakaran,
kantor_polisi; `uji.js` mengunci batch ini. Berikutnya Tahap 1:
bandara terminal, perumahan, pusat kota, barbershop, pom bensin,
bengkel, TPA, pabrik, pos ronda, tambal ban, kantor tukang bangunan,
peternakan, taman bermain, pemakaman, hutan keramat, pantai, danau
pemancingan, sawah/kebun, kebun jagung, insinerator, daur ulang.

## Spawn jembatan + dek redup + Tahap 1 batch 4 (2027-01-02)

- Discoverable: menu lokasi + `?spawn=jembatan` — trotoar dek selatan
  jembatan sungai (4,55/25, dek y=0,60) menghadap bentang ke utara,
  kamera tenggara jarak 26 tinggi 0,30; bebas lajur kendaraan/parapet.
- Dek sungai malam diredupkan dari batch sebelumnya yang terlalu
  menyala: pool glow opacity 0,26→0,15 lebar 6,4→5,6, berkas
  0,17→0,11, PointLight malam 2,3→1,65 jarak 24→20, sore 1,0→0,8.
  Panel LED emissive tetap (bloom terbaca, dek tidak menyala).
  Lampu JPO tidak diubah.
- Hard surface Tahap 1 batch 4: perumahan (panel dado bawah jendela,
  plinth segmen bercelah pintu/garasi, bracket kanopi teras,
  ventilasi ambang garasi, lis atas fasad; baut panel mati karena
  6 rumah), pusat kota (menara utama + 4 gedung kantor: panel dado
  bawah kaca lobi, plinth segmen bercelah pintu, bracket kanopi,
  lis merah lobi, panel servis penthouse), barbershop (panel dado
  hijau bawah etalase, plinth segmen, bracket kanopi, ventilasi band
  atas, lis kuningan; papan BARBERSHOP bebas).

Cache-bust `?v=20270102be` untuk jalan_raya/perumahan/pusat_kota/
barbershop; `uji.js` mengunci spawn jembatan, dek redup, batch 4.
Berikutnya Tahap 1: bandara terminal, pom bensin, bengkel, TPA,
pabrik, pos ronda, tambal ban, kantor tukang bangunan, peternakan,
taman bermain, pemakaman, hutan keramat, pantai, danau pemancingan,
sawah/kebun, kebun jagung, insinerator, daur ulang.

## Audit mendalam screenshot Jack + hard surface STRUKTURAL (2027-01-02, belum commit)

Jack: bangunan masih kotak-kotak low poly, belum hard surface. Benar:
batch 1-4 hanya panel/lis/plinth tempel di permukaan kotak lama —
siluet, atap, dan bukaan tidak berubah sama sekali, jadi dari jauh
tetap terbaca kotak. Perbaikan struktural, bukan panel tempel:

Helper baru di `buatAlatBangunan` (`bangunan/bangunan.js`), semua
ber-LOD 260 (siluet terbaca jauh), tanpa castShadow:
- `sudutBevelHS` — prisma chamfer 45° di 4 sudut volume + kapital/
  basis bertingkat: sudut kotak jadi oktagonal menangkap cahaya.
- `corniceHS` — cornice 3 tingkat menjorok keliling 4 sisi + sudut
  chamfer tingkat atas.
- `atapBertingkatHS` — massa atap mundur 3 tingkat + puncak berlian
  chamfer, mengganti lempeng datar/parapet kotak.
- `kolomHS` — kolom batang oktagonal + basis/kapital bertingkat.
- `bukaanInsetHS` — bukaan dalam: rongga gelap + kaca mundur 0,22,
  jamb/header menonjol 0,62, ambang miring, mullion.
- `siripFasadHS` — sirip vertikal menonjol 0,42 + ujung chamfer:
  ritme bayangan memecah bidang kaca/dinding polos.
- `massaChamferHS` — ekstrusi tapak oktagonal ber-bevel.
- `atap()` pelana lama kini ber-gevel segitiga ujung (siluet tertutup).

### Daftar audit per bangunan (kekurangan -> perbaikan batch ini)

| Bangunan | Kekurangan siluet/atap/fasad/bukaan | Perbaikan |
|---|---|---|
| Pasar lapak | lempeng atap datar, 4 tiang polos, meja kotak | atap pelana tingkat-2 + nok, kolom berkapital, cornice, bevel meja |
| Gerbang pasar | balok datar bertumpuk | kolom portal, cornice 3 tingkat, puncak massa chamfer |
| Supermarket | kotak putih, atap balok biru datar, fasad kaca rata | bevel sudut, cornice, atap bertingkat, kolom portal, sirip, bukaan inset samping |
| Barbershop | kotak gelap datar (screenshot), parapet lempeng | bevel + kapital kuningan, cornice, atap bertingkat, kolom portal, sirip+bukaan samping |
| Warung | badan kotak, bukaan bar rata | bevel badan, kolom bukaan/teras, cornice keliling badan |
| Menara utama + 4 menara pusat kota | kotak kaca bersabuk tipis, sudut tajam | bevel penuh, sirip 4 sisi, cornice sabuk lobi/penthouse, atap bertingkat, kolom kanopi |
| Rumah sakit | balok panjang, parapet datar, fasad rata | bevel, cornice, atap bertingkat, kolom drop-off, sirip, bukaan inset |
| Sekolah | balok 41 m, atap lempeng | bevel, cornice, atap bertingkat, kolom selasar, sirip fasad |
| Masjid | kotak krem + kubah (kubah sudah baik), menara kotak | bevel badan+menara, cornice, kolom serambi, bukaan inset samping |
| Kantor polisi / pemadam / pos SAR | balok + parapet datar, bay rata | bevel, cornice, atap bertingkat, kolom pilar bay/portal, sirip/bukaan inset |
| Terminal bandara | kotak kaca rata, atap lempeng | bevel, cornice, atap bertingkat, kolom drop-off, sirip depan-belakang |
| Pom bensin (kanopi) | lempeng kanopi kotak | bevel, cornice, atap bertingkat, kolom, sirip |
| Bengkel mobil/motor, pabrik, kantor tukang, insinerator, daur ulang | gudang kotak + parapet | bevel, cornice, atap bertingkat, kolom fasad, sirip, bukaan inset samping |
| Pos ronda, tambal ban | kotak kecil atap datar | bevel, cornice, atap bertingkat, kolom |
| Perumahan (6 rumah) | massa 2 lantai kotak, balkon rata | bevel 2 lantai, cornice sabuk lantai+atap, kolom teras/balkon, sirip lantai 2 |
| Peternakan, TPA | area terbuka/kandang, bukan massa bangunan | belum: kandang beratap pelana perlu batch sendiri |
| Taman, lapangan, pemakaman, sawah, kebun, pantai, danau, hutan | area alam/terbuka | bukan target massa; foliage alpha-cut Mogenox terpisah |

Cache-bust `?v=20270102bf` untuk 23 file bangunan berubah + index;
`uji.js` mengunci helper struktural + bevel/cornice di 22 bangunan.
Verifikasi: node --check semua file berubah lolos; simulasi THREE
asli (vendor r128) set helper lengkap 85 mesh, 0 NaN; `node uji.js`
deteksi bug 682 file 0 galat 1 peringatan lama, lalu berhenti di
stub fake-THREE lama `sendi.quaternion` (pre-existing).
Visual browser belum dicek — induk wajib tes pasar/barbershop/
supermarket/pusat kota dekat+jauh siang/malam dan DC/FPS (detail
struktural LOD 260 menambah draw call; ukur sebelum lanjut batch).

## Audit PBR material menyeluruh (2027-01-02, belum commit)

Jack: "PBR material nya belum menyeluruh". Audit sumber (di luar vendor):
MeshBasic 149, Lambert 127, Standard 72, Toon 21, Phong 12, Physical 6.
Per folder — bangunan: Basic 6/Lambert 1 (sisanya toon via helper);
karakter: Basic 26/Lambert 3/Toon 5; properti: Basic 41/Lambert 54/
Standard 47/Phong 2; dunia: Basic 17/Lambert 26/Standard 3; sistem:
Basic 50/Lambert 30/Standard 8/Toon 5.

Akar belum menyeluruh: (1) `buatMaterialPBRProsedural` sengaja
mengembalikan toon (`toon_menyeluruh`) — tekstur normal/roughness/bump
prosedural yang sudah ada tidak pernah dipakai; (2) traversal dunia
hanya Lambert→Toon, Standard penulis tidak dilengkapi peta/env;
(3) `lighting.js` memaksa envMapIntensity 0,12 rata sehingga IBL
PMREM `scene.environment` nyaris mati untuk logam/kaca/cat.

Perbaikan (`sistem/material_pbr.js`, cache-bust `?v=20270102bg` +
`lighting.js`): PBR hibrida — dunia/bangunan/objek/kendaraan
MeshStandardMaterial nyata, karakter & hewan tetap toon yang diminta
(subtree karakter/NPC/hewan, langit, VFX, air, outline, Basic
sign/emissive tidak disentuh).
- 16 preset bahan: rumput, aspal, beton, bata, genteng, tanah, kayu,
  logam, kulit, kaca, cat_mobil, plastik, kain, keramik, karet, daun —
  masing-masing roughness/metalness/normalScale/bump/envIntensity;
  pola height prosedural baru bata/genteng/keramik/kain/tanah/plastik/
  karet (nat, lengkung genteng, anyaman) -> normal Sobel + roughness +
  bump + detail albedo, cache per jenis.
- Traversal mengonversi Lambert/Phong/toonDunia -> PBR terklasifikasi
  (tag jenisPBR > heuristik warna/nama/kendaraan; kaca transparan,
  genteng merah, ban karet, bodi cat_mobil), melengkapi Standard/
  Physical penulis dengan peta+env tanpa mengubah nilai penulis,
  cache instance identik, idempoten. Map signage asli dipertahankan
  (detailMap hanya bila tanpa map). Preset performa: tanpa peta,
  roughness/metalness/env tetap.
- `lighting.js` menghormati `userData.envPBR` per bahan (kaca 1,20,
  logam 1,00, cat 0,95, beton 0,30, kain 0,20); 0,12 hanya non-PBR.
- `uji.js` mengunci pbr_menyeluruh/envPBR/toon_karakter + lighting.

Verifikasi: simulasi THREE asli vendor — dinding beton, atap genteng,
kaca, jalan aspal, bodi cat_mobil, ban karet, heli Standard dilengkapi,
sign Basic utuh, kulit karakter & bulu hewan tetap MeshToonMaterial,
traversal kedua 0 (idempoten). `node uji.js` deteksi bug 682 file
0 galat 1 peringatan, lalu stub lama `sendi.quaternion` (pre-existing).
Visual browser belum dicek — induk wajib tes siang/malam: fasad tidak
washout, kaca/logam/cat memantulkan env, karakter/hewan tetap toon,
FPS preset Seimbang vs Performa (peta PBR menambah beban fragment).

## Audit duplikasi siluet + redesign unik anti-templating (2027-01-02, belum commit)

Jack (screenshot tambal ban/bengkel motor/bengkel mobil berderet):
"kenapa doble begini? apa yang kamu kerjakan? kenapa templating dan
hanya copy paste?" — Benar. Batch struktural sebelumnya menempel blok
helper yang SAMA PERSIS (sudutBevelHS + corniceHS + atapBertingkatHS +
4 kolomHS + siripFasadHS 9 + 2 bukaanInsetHS, hanya beda angka/warna)
ke bangunan yang sebenarnya sudah punya atap sendiri. Hasilnya atap
DOBEL (kanopi seng tambal ban + atap bertingkat di atasnya, dst) dan
siluet kembar antar-fungsi.

Audit duplikasi (grep blok template-6 identik): bengkel_mobil,
bengkel_motor, pabrik, kantor_tukang_bangunan, insinerator_sampah,
pabrik_daur_ulang = template-6 persis; tambal_ban & pos_ronda =
template-4 (bevel+cornice+atapBertingkat+kolom). Bangunan lain memakai
helper yang sama tetapi dengan komposisi/posisi berbeda mengikuti
massa aslinya (pasar, masjid, RS, sekolah, pemadam, pos SAR, polisi,
supermarket, barbershop, warung, pusat kota, bandara, pom bensin,
perumahan) — belum di-redesign batch ini, wajib diaudit visual satu
per satu berikutnya agar helper tidak terbaca seragam.

Redesign unik per fungsi (blok template dihapus total dari 8 file,
siluet dibangun dari fungsi, kolisi/interior/akses tidak berubah):
- Tambal ban: kios terbuka, SATU kanopi seng miring ber-truss diagonal,
  gelombang seng, ban raksasa penanda di sudut atap, gulungan selang,
  strip hazard apron. Tidak ada atap kedua.
- Bengkel motor: atap mono-pitch, 3 bay sempit roller-door tergulung
  separuh sesuai 3 bike lift, anjungan kaca tunggu + sunshade merah,
  cerobong uji emisi.
- Bengkel mobil: hanggar atap pelana tinggi + clerestory kaca di nok,
  2 portal bay lebar berbingkai baja + roller door terangkat, annex
  kantor rendah, duct exhaust. Beda total dari bengkel motor.
- Pabrik teh: sawtooth + cerobong + silo dipertahankan, + jembatan
  konveyor miring ke silo + tangki daun teh.
- Pabrik daur ulang: atap kupu-kupu miring ke tengah + 3 corong
  pemilah warna organik/plastik/kertas di atas gerbang.
- Insinerator: kanopi terbuka bertiang dipertahankan, + cerobong
  utama tinggi berstrip peringatan + duct filter miring.
- Kantor tukang bangunan: perancah baja di fasad, crane mini + beban
  bata tergantung di atap.
- Pos ronda: satu atap genteng pelana, kentongan bambu, papan jadwal.

`uji.js` kini MENGUNCI anti-templating: 8 file itu gagal uji bila blok
helper seragam kembali, dan penanda unik masing-masing wajib ada;
kewajiban bevel+cornice dicabut untuk kedelapannya. Cache-bust
`?v=20270102bj` untuk 8 file. Visual browser belum dicek — induk tes
deretan tambal ban → bengkel motor → bengkel mobil (screenshot Jack)
siang/malam: tidak ada atap dobel, tiga siluet beda fungsi terbaca.
