# 05. Post-Processing, Emissive Bloom, ACES/AgX Tone Mapping, dan Color Grading

Post-processing adalah langkah "cuci cetak film" digital yang mengubah render HDR linear menjadi gambar sinematik yang matang. **Prinsip utama: halus, terukur, tidak berlebihan.**

## 1. Pipeline Warna Linear HDR (Wajib)

Urutan pemrosesan yang benar:
1. **Input Decoding**: Tekstur warna (*albedo/emissive*) di-decode dari `sRGB → Linear`; peta data (*normal/roughness/metallic/AO*) tetap **Linear / Non-Color**.
2. **Lighting & Shading**: Seluruh perhitungan PBR, GI, volumetrik, dan partikel berjalan di **HDR Linear Floating-Point Buffer** (`RGBA16F`). Nilai sorotan matahari, api, dan lampu boleh melebihi `1.0` (mis. `2.0–15.0`).
3. **HDR Effects** *(sebelum tone mapping!)*: Motion Blur → Depth of Field → **Emissive Bloom** → Halation.
4. **Tone Mapping**: **ACES Filmic** atau **AgX**.
5. **Color Grading** & efek layar akhir: 3D-LUT / Lift-Gamma-Gain → Vignette → Film Grain → Dithering.
6. **Output Encoding**: Konversi akhir `Linear → sRGB` (atau `Display-P3` untuk layar modern).

---

## 2. Emissive Bloom (Berbasis Energi HDR)

- **Luminance Threshold**: Setel ambang `≥ 1.0` (bukan `0.2`) sehingga hanya sumber cahaya nyata (lampu jalan, neon, bara api, pantulan matahari kuat) yang berpendar — bukan dinding putih!
- **Anti-Firefly (Karis Average)**: Pada pass downsample pertama, beri bobot lebih rendah pada piksel ekstrem agar kilau 1 piksel tidak berkedip keras saat kamera bergerak.
- **Dual-Filtering / Kawase Blur Pyramid**: Downsample 5–7 mipmap lalu upsample bertingkat dengan radius lebar agar pendaran (*falloff*) sangat lembut seperti lensa asli (jauh lebih halus dan cepat dibanding Gaussian tunggal).
- **Intensitas Disiplin**: `strength ≈ 0.15–0.45` untuk siang/umum; sedikit lebih tinggi (`0.45–0.75`) hanya untuk malam neon/volumetrik.

---

## 3. ACES Tone Mapping vs AgX

| Operator | Kelebihan | Catatan Penggunaan |
| :--- | :--- | :--- |
| **ACES Filmic (RRT + ODT)** | Standar industri film & game; kontras kaya, roll-off highlight mulus, bayangan pekat sinematik. | Sedikit menggeser rona warna merah/biru neon super terang (*hue skew*). Ideal untuk aksi, arsitektur, malam kota. |
| **AgX (dengan Punch Look)** | Mengatasi *hue shift* pada sorotan ekstrem (api, neon, matahari terik) dengan desaturasi alami layaknya negatif film asli. | Sangat unggul untuk pemandangan siang cerah, api unggun, dan warna kulit lembut. |
| **Reinhard / Exposure Only** | Sangat ringan. | Hindari untuk hasil sinematik utama karena warna tampak kusam/pucat (*washed out*). |

- **Auto-Exposure / Histogram Adaptation**: Sesuaikan *exposure* perlahan (`1–2 detik` transisi) saat kamera berpindah dari dalam gedung gelap ke luar ruangan terik.

---

## 4. Color Grading (Tanda Tangan Visual)

Gunakan maksimal **1 gaya grading konsisten** per produksi:
- **Lift / Gamma / Gain (3-Way Color Wheels)**:
  - *Lift* (Bayangan): Dinginkan halus (mis. sedikit *teal/slate*).
  - *Gamma* (Midtones): Jaga warna kulit & dedaunan tetap natural.
  - *Gain* (Highlights): Hangatkan halus (mis. *golden cream*) atau pertahankan netral jernih.
- **3D-LUT (Look-Up Table `32³` atau `64³`)**: Format tercepat dan paling konsisten untuk mengunci *look* film (mis. Kodak 2383 / Fuji Eterna / teal-amber subtle). Riset terbaru (mis. kerangka *AceTone*) juga memungkinkan generasi 3D-LUT adaptif berbasis teks/gambar referensi.
- **Split Toning & Hue/Sat Curves**: Kendalikan saturasi berlebih khusus di warna hijau rumput/biru langit agar tidak terlihat kartunis.

---

## 5. Efek Lensa & Anti-Aliasing Akhir

- **Depth of Field (Bokeh DoF)**: Gunakan *circle-of-confusion* berbasis jarak fokus & bukaan `f/` kamera virtual (jangan mengaburkan seluruh tepi tanpa alasan fisik).
- **Motion Blur**: Berbasis *velocity buffer* (*per-object + camera motion*), intensitas mengikuti **aturan shutter 180°**.
- **Halation & Chromatic Aberration**: *Halation* kemerahan sangat tipis pada batas kontras tinggi; *chromatic aberration* hanya di tepi ekstrem layar (`< 0.002`).
- **Film Grain & Blue-Noise Dithering**: Grain organik ultra-halus mencegah tampilan *banding* gradien langit di kompresi MP4/H.264.
- **Vignette**: Sangat tipis (`10–20%`) hanya untuk menarik fokus ke tengah.
- **Anti-Aliasing**: **TAA** (Temporal AA) dengan *velocity clamping* + sedikit *CAS sharpening*, atau **SMAA / FXAA** untuk ketajaman tepi bebas *shimmering* (di WebGL HP ringan, matikan MSAA 4× berat bila GPU terbatas).

