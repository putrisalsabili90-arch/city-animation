# 02. Cahaya, Bayangan, Global Illumination, SSS, dan Refraksi

## 1. Shadow Mapping & Soft Shadows

Bayangan yang tajam seperti pisau langsung membuat adegan tampak seperti game lama.

### Arsitektur Shadow Mapping Realistis
- **Cascaded Shadow Maps (CSM)**: Memecah *frustum* kamera menjadi 3–4 lapisan jarak (dekat `2048px` super tajam → jauh lebih lebar) agar bayangan di kaki karakter tetap halus di dunia terbuka.
- **Texel Snapping**: Mengunci pergeseran kamera bayangan ke kelipatan ukuran *texel* dunia untuk mencegah *shadow shimmering / crawling* saat kamera bergerak.
- **Shadow Bias & Normal Bias**: Setel sekecil mungkin untuk menghindari *shadow acne* (garis belang) sekaligus mencegah *peter-panning* (bayangan lepas dari telapak kaki/ban).
- **Shadow Map Cadence (Optimasi WebGL)**: Pada objek/matahari yang lambat bergerak, perbarui *shadow map* secara selektif (mis. tiap 2 frame) atau bekukan untuk area statis jauh.

### Teknik Soft Shadows
- **PCF (Percentage-Closer Filtering)**: Menghaluskan tepi bayangan dengan mengambil banyak sampel tetangga (gunakan pola *Poisson disk* + rotasi *blue-noise* untuk menghilangkan pola kotak).
- **PCSS (Percentage-Closer Soft Shadows)**: Standar emas sinematik — melakukan **Blocker Search** lalu menyesuaikan lebar **penumbra** secara dinamis: bayangan **tajam di titik kontak** (kaki menyentuh lantai) dan **semakin lembut saat semakin jauh** dari objek.
- **VSM / MSM (Variance / Moment Shadow Maps)**: Menyimpan momen kedalaman agar bayangan dapat di-blur dengan *separable Gaussian* (perlu mitigasi *light leaking*).
- **Contact Shadows (Screen-Space)**: Menangkap bayangan mikro `2–15 cm` di bawah sepatu, ban, gelas, dan sudut meja yang sering terlewat oleh *shadow map* utama.
- **Neural Shadow Mapping (Riset Modern arXiv)**: Estimasi & denoising bayangan lembut berkualitas tinggi untuk anggaran latensi rendah.

---

## 2. Global Illumination (GI) & Indirect Occlusion

Cahaya nyata memantul berkali-kali dari dinding, lantai, dan langit.

- **Image-Based Lighting (IBL / HDRI)**: Gunakan *PMREM* / *split-sum approximation* untuk pantulan lingkungan & *Spherical Harmonics (SH)* untuk *irradiance* difus yang sangat ringan.
- **SSAO (Screen-Space Ambient Occlusion)**: Menggelapkan sudut pertemuan dinding/lantai berdasarkan *depth buffer* (mis. GTAO/HBAO+ untuk akurasi horizon yang jauh lebih bersih dari SSAO klasik).
- **SSDO (Screen-Space Directional Occlusion)**: Melampaui SSAO dengan memperhitungkan arah datang cahaya & satu pantulan warna (*color bleeding*) sederhana dari permukaan sekitar.
- **SSGI (Screen-Space Global Illumination)**: Memantulkan warna objek terang (mis. dinding merah/rumput hijau) ke permukaan tetangga yang terlihat di layar.
- **Dynamic GI Skala Besar**:
  - **Voxel Cone Tracing (VCT)** untuk dunia dinamis padat.
  - **DDGI (Dynamic Diffuse Global Illumination)** berbasis *irradiance probes* & *Signed Distance Fields (SDF)* untuk pantulan warna real-time stabil tanpa *light leak*.
- **Light Culling (Optimasi Shader)**: Matikan (`visible = false`) atau gunakan *Clustered / Forward+ Light Culling* untuk lampu dengan `intensity = 0` atau di luar jangkauan agar tidak dihitung pada setiap piksel GPU.

---

## 3. Subsurface Scattering (SSS / BSSRDF)

Cahaya menembus permukaan semi-transparan, memantul di bagian dalam, lalu keluar di titik berbeda. Wajib pada: **kulit manusia (telinga/hidung/jari), dedaunan (terlihat terang dari belakang), lilin, susu, giok, marmer, dan awan**.

- **Konsep BSSRDF**: Memperluas BRDF dengan profil difusi spasial (*dipole / multipole* atau *Burley normalized diffusion profile*).
- **Real-Time Approximation**:
  - *Screen-Space Subsurface Scattering (SSSS)*: Mengkonvolusi buffer difus dengan filter Gaussian berlapis sesuai panjang gelombang (`R` merah menembus paling dalam pada kulit dibanding `G` & `B`).
  - *Thickness Map + Backlit Translucency (Foliage/Skin)*: Menambahkan suku `pow(clamp(dot(V, -L + N * distortion), 0.0, 1.0), power) * thickness` sehingga daun dan telinga berpijar hangat saat terkena *backlight*.
- **Hybrid Neural & 3DGS SSS**: Riset mutakhir memadukan representasi permukaan eksplisit (BRDF/GGX) dengan medan volumetrik implisit untuk cahaya internal (lihat referensi `arXiv:2408.12282` dan `arXiv:2304.05472`).

---

## 4. Refraction & Optical Dispersion

- **Hukum Snell (Snell's Law)**: `n₁ sin(θ₁) = n₂ sin(θ₂)` — membelokkan sinar sesuai IOR (kaca, air, kristal).
- **Screen-Space / Depth-Buffer Refraction**: Ambil koordinat layar yang digeser oleh `normal.xy * iorStrength * depthFactor`, lalu pastikan tidak "bocor" mengambil piksel objek yang berada di *depan* permukaan kaca/air.
- **Beer–Lambert Absorption**: Cahaya melemah secara eksponensial terhadap jarak tempuh di dalam media (`T = exp(-σ · d)`). Contoh: air kolam/danau dangkal tetap bening kekuningan-toska, sementara air dalam menyerap cahaya merah terlebih dahulu sehingga menjadi biru tua pekat.
- **Chromatic Dispersion**: Memisahkan sedikit sudut refraksi antara kanal `R`, `G`, dan `B` untuk kilau prisma halus pada kaca tebal, berlian, dan tepi gelombang jernih.

