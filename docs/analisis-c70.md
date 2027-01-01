# Analisis Model 3D Honda C70 (dari Drive user)

Sumber: file glTF hasil unduhan Drive user (`a118416920f24627a3af95964e56c093_Textured.gltf`,
4,47 MB), dianalisis dengan parser Python di sandbox (`run-sandboxed`), tanpa menjalankan
kode dari file. Angka di bawah adalah hasil pengukuran geometri, dipakai sebagai acuan
proporsi pembangunan procedural Motor Cub — vertex/mesh model tidak disalin.

## Struktur glTF

- glTF 2.0, 1 scene ("GLTF Converted Scene", rotasi -90° X), 4 node, **3 mesh tergabung**
  (bukan per-part): 61.078 vertex, 34.724 segitiga.
- 3 material (`hondaC70_01/02/03`), semua `doubleSided`, baseColorFactor putih —
  warna sebenarnya ada di tekstur.
- 15 tekstur / 15 image, tetapi image hanya berupa **nama file eksternal**
  (Base_color, Normal, Roughness, Metallic, AO untuk 3 set material) — data tekstur
  tidak embedded di file, jadi warna dominan tidak bisa disampel dari file ini.
  Warna mengikuti referensi foto user: bodi merah, leg shield/panel krem, jok hitam,
  chrome pada knalpot/pelek/spion, mesin silver.
- 15 buffer data-URI embedded (posisi/normal/UV/indeks), tanpa animasi, skin, kamera.
- Satuan model: sentimeter. Sumbu setelah transform scene: X lebar, Y atas, Z panjang,
  depan motor di +Z (stang/spion di z +16..+38, roda depan z +40..+97).

## Bounding box keseluruhan

| Dimensi | Model (cm) | Skala game ×0,971 (m) |
|---|---|---|
| Panjang (z -96,6 .. +97,0) | 193,6 | 1,88 |
| Lebar maks (ujung spion, x ±36,7) | 73,3 | 0,71 |
| Tinggi maks (puncak spion) | 122,6 | 1,19 |

## Pengukuran per bagian (dari irisan geometri)

| Bagian | Posisi/ukuran model | Skala game |
|---|---|---|
| Roda depan | kontak tanah z +45..+85, as z ≈ +65, Ø ≈ 62 | as z +0,64, Ø 0,60 |
| Roda belakang | kontak tanah z -86..-40, as z ≈ -63, Ø ≈ 62 | as z -0,61, Ø 0,60 |
| **Wheelbase** | ≈ 128 | **1,25** |
| Jok | permukaan atas y 83,6, z -75..-5 (jok panjang) | y 0,81 |
| Leg shield | puncak y ≈ 60-66 di z +5..+20, lebar ±18 | y 0,63, lebar 0,35 |
| Kepala/headlamp | y 104-106, z +20..+38 | y 1,02, z +0,30 |
| Stang/grip | y ≈ 106-111, grip x ±31 | y 1,03, x ±0,30 |
| Spion | puncak y 122,6, x ±36,7, z +16..+25 | y 1,19, x ±0,35 |
| Spakbor depan | puncak y 75,2 di atas roda depan | y 0,73 |
| Bodi belakang | puncak di bawah jok y ≈ 74-83, buritan z -96,6, y 42-69 | buritan z -0,94 |
| Mesin/footpeg | lebar maks x ±29,8 di z -20..-10, y 15-45 | x ±0,29, y 0,28 |
| Dek kaki | y ≈ 19-24 di z -10..+20 | y 0,21 |
| Knalpot | rendah sisi kanan, y ≈ 20-30 memanjang ke buritan | y 0,24 |
| Ban | lebar tapak x ±4,1 di kontak tanah | lebar ±0,08-0,10 |

Profil atas tengah (|x|<14 cm) per z: buritan 42-69 → jok 83,6 (z -75..-5) →
turun ke dek/leg shield 54-66 (z 0..+20) → kepala kemudi 104-106 (z +20..+38) →
spakbor depan 71-75 (z +50..+75) → ujung roda depan 40 (z +95).

## Kesimpulan untuk procedural

Proporsi khas C70 dari model: wheelbase panjang (1,25 m) dengan roda besar Ø0,60,
jok panjang datar tinggi 0,81, leg shield krem tinggi hanya 0,63 (jauh di bawah
kepala kemudi 1,02), stang lebar 0,60 dengan spion tinggi 1,19, mesin rendah
melebar sampai footpeg ±0,29, dek step-through sangat rendah 0,21.
Motor Cub procedural dibangun ulang mengikuti angka skala game di atas.
