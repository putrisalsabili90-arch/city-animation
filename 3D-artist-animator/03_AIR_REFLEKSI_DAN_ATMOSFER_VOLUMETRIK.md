# 03. Water Shader, Caustics, Planar Reflection, dan Atmosfer Volumetrik

## 1. Water Shader (Realistis & Hidup)

Air realistis dibangun dari **minimal 6 lapis** yang bekerja bersama:

1. **Geometri & Pergerakan Gelombang**:
   - **Sungai/Danau/Pantai ringan (WebGL)**: Tumpukan **Gerstner Waves** (gerak trokoid horizontal + vertikal sehingga puncak gelombang lebih lancip dan lembah lebih landai).
   - **Lautan Skala Besar**: **Spectral FFT Ocean Simulation** menggunakan spektrum *Pierson–Moskowitz* atau *JONSWAP* untuk mengubah gelombang domain frekuensi menjadi bidang tinggi & vektor geser (*displacement*) real-time.
   - **Riak Mikro**: Dua lapisan *scrolling normal map* (`fBm`/Simplex) bergerak pada arah & kecepatan sedikit berbeda agar tidak terlihat seperti tekstur bergeser lurus.
2. **Fresnel Reflectance (`Schlick`)**: Sudut pandang tegak lurus melihat dasar air (transparan + refraksi); sudut pandang mendatar berubah menjadi cermin langit & sekitar.
3. **Depth-Based Refraction & Beer–Lambert Absorption**: Hitung beda kedalaman (`sceneDepth - waterDepth`) untuk menentukan seberapa jernih air dangkal vs seberapa pekat warna biru-hijau air dalam.
4. **Planar Reflection / SSR / Cubemap**: Lihat bagian 3 di bawah.
5. **Shoreline & Crest Foam**: Munculkan buih halus berbasis *depth intersection* di tepi batu/pantai serta *Jacobian crest folding* + *Worley/fBm noise mask* di puncak ombak.
6. **Specular Sun Glint**: Gunakan GGX *roughness* rendah (`0.04–0.12`) agar kilau matahari/lampu malam membentuk jalur pantulan berkilau memanjang di permukaan air.

---

## 2. Water Caustics

Pola jaring cahaya terang yang menari di dasar sungai, kolam, pasir dangkal, dan badan kapal/ikan di bawah permukaan air:

- **Metode Fisik / Riset Modern**: Memproyeksikan refraksi sinar dari normal gelombang ke permukaan bawah air (*ray-traced / DXR caustics* atau *screen-space photon caustics*).
- **Metode Real-Time Cepat (WebGL / Mobile)**:
  - **Dual-Layer Voronoi/Cellular Caustics**: Tumpuk dua tekstur/fungsi Voronoi yang bergerak berlawanan arah, ambil nilai minimum/perkaliannya untuk membentuk garis terang tajam.
  - **Chromatic Caustics Offset**: Geser sedikit kanal `R`, `G`, dan `B` pada tepian pola caustics agar muncul bias warna pelangi sangat halus.
  - **Masking Wajib**: Redam intensitas caustics pada kedalaman tinggi (`exp(-depth * k)`), di bawah bayangan solid, dan di atas permukaan air (`y > waterLevel`).

---

## 3. Planar Reflection & Sistem Pantulan Hibrida

- **Planar Reflection** *(standar terbaik untuk permukaan datar seperti air tenang, lantai marmer mengkilap, dan cermin)*:
  - Render ulang scene dengan kamera cermin yang dipantulkan terhadap bidang `y = planeY` ke *off-screen render target* (resolusi `50%` sudah sangat tajam bila dipadu distorsi gelombang).
  - Wajib gunakan **Oblique Near-Plane Clipping** agar geometri di bawah bidang air tidak ikut tergambar ke dalam pantulan.
  - Distorsi UV pantulan dengan `normal.xz * distortionStrength` (batasi agar tepi objek tidak robek).
- **Screen-Space Reflections (SSR)**: Menembakkan sinar di *depth buffer* layar — bagus untuk aspal basah, lantai licin, dan kaca mobil; wajib punya *fallback* ke **Cubemap / Reflection Probe** untuk area di luar layar.
- **Reflection Probe Mixing**: Tempatkan *probe* lokal di dalam ruangan vs luar ruangan agar kaca toko tidak memantulkan langit terik saat di dalam gedung.

---

## 4. Volumetric Fog, Participating Media, & Volumetric Light

Udara tidak pernah 100% hampa. Partikel air, debu, dan asap menciptakan kedalaman dramatis.

### Fisika Participating Media
Di setiap langkah *raymarching*, evaluasi tiga proses:
- **Absorption**: Cahaya diserap oleh kabut/asap gelap.
- **Out-Scattering**: Cahaya dibelokkan keluar dari garis pandang kamera.
- **In-Scattering**: Cahaya matahari/lampu jalan dibelokkan masuk ke kamera.
- **Henyey–Greenstein Phase Function**: Mengatur *forward scattering* sehingga kabut/debu tampak bersinar terang (*silver lining*) saat menghadap matahari atau sorot lampu.

### Implementasi Real-Time
- **Exponential Height Fog**: Lapisan dasar cepat yang memekat di lembah/sungai/pagi hari (`density · exp(-heightFalloff · y)`).
- **Froxel / Raymarched Volumetric Fog**: Grid 3D selaras kamera + *jitter* **Blue Noise** + **Spatiotemporal Reprojection** (menggabungkan sampel lintas frame sehingga cukup 8–16 langkah tanpa *banding*!).
- **Volumetric Light / God Rays**: Sinar lampu mobil, lampu jalan, jendela, atau cahaya matahari menembus hutan dihitung via *raymarch* berbayang (*shadow map sampling* tiap langkah) atau *additive fresnel-faded light cone* ringan untuk WebGL mobile.

---

## 5. Atmospheric Scattering & Volumetric Clouds

- **Rayleigh Scattering**: Hamburan molekul gas halus (`∝ λ⁻⁴`) — menghasilkan langit biru di siang hari dan rona oranye-merah saat *sunrise/sunset*.
- **Lorenz–Mie Scattering**: Hamburan partikel aerosol/debu/uap air — menghasilkan halo putih hangat di sekitar matahari & kabut horizon (*aerial perspective*).
- **Nishita Physical Sky Model**: Standar langit fisik berbasis sudut elevasi matahari, ozon, dan ketebalan atmosfer.
- **Volumetric Clouds**: Gunakan kombinasi *Perlin-Worley 3D noise* + *Beer–Powder approximation* (`1 - exp(-2·d)`) + *multi-scattering octave approximation* untuk tepi awan terang (*silver lining*) dan dasar gelap lembut. (Di WebGL/mobile, boleh gunakan *billboard/instanced puff clusters* dengan gradasi warna atas-bawah dinamis mengikuti 7 fase waktu).

