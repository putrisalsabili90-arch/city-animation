# 06. Standar Animasi 3D, Fisika Sekunder, dan Kamus Istilah arXiv (`cs.GR`)

## 1. Standar Kualitas Animasi & Fisika Gerak

Visual setingkat film akan langsung runtuh jika animasinya kaku seperti robot.

### A. Prinsip Gerak Realistis
- **Anticipation & Follow-Through**: Sebelum melompat/memukul/berlari, karakter menekuk/menarik tubuh sebentar (*anticipation*); saat berhenti, lengan, bahu, tas, rambut, dan ujung kain masih sedikit terayun (*follow-through & overlapping action*).
- **Arcs (Lintasan Lengkung)**: Sendi manusia dan lengan tidak pernah bergerak lurus kaku — selalu membentuk busur halus.
- **Slow-In / Slow-Out (Easing)**: Gunakan interpolasi *cubic Bezier* / *Hermite* / *slerp quaternion* (bebas *gimbal lock*), bukan linear kaku.
- **Squash & Stretch Halus**: Untuk lompatan, benturan, ban kendaraan, atau gaya stylized (*clay/kartun*).
- **Weight & Center of Mass**: Saat berbelok/berlari, condongkan torso ke arah momentum; saat membawa benda berat, turunkan pinggul & perlambat langkah.

### B. Sistem Rigging & Animasi Prosedural
- **FK (Forward Kinematics) vs IK (Inverse Kinematics)**: Gunakan **IK 2-bone / FABRIK / CCD** untuk kaki menapak tanah tidak rata (*terrain slope adaptation*), tangan memegang stir/gagang pintu/nozzle, dan **Look-At IK** agar mata & kepala melirik target.
- **Foot Locking / Anti-Sliding**: Kecepatan gerak kaki menapak tanah harus sinkron dengan kecepatan translasi *root motion* agar karakter tidak terlihat "berseluncur".
- **Secondary Motion (Fisika Sekunder)**: Gunakan pegas teredam (*spring-damper*), **Verlet integration**, atau **PBD/XPBD (Position-Based Dynamics)** untuk rambut, tali tas, bendera berkibar, suspensi kendaraan, dan jubah.
- **State Machine & Blend Trees**: Transisi antar pose (mis. `diam → jalan → lari → duduk → masuk_mobil`) selalu di-*crossfade* (`0.15–0.35 d`) dengan *additive layer* untuk napas, kedip mata, dan ekspresi wajah (**FACS / Blendshapes**).
- **Determinisme Berbasis Waktu `t`** *(wajib untuk Motion Format / render offline)*: Hitung pose dari `t` tanpa `Math.random()` liar atau `Date.now()` agar hasil render frame-by-frame konsisten.

---

## 2. Glosarium Istilah Robust Computer Graphics (`cs.GR` / arXiv)

Kumpulan istilah teknis yang teruji di literatur riset grafika komputer (termasuk preprint arXiv & simposium grafis) untuk digunakan dalam spesifikasi teknis, shader, atau arsitektur engine 3D:

| Kategori | Istilah Akademis & Teknis | Fungsi Singkat |
| :--- | :--- | :--- |
| **Material & Shading** | `Cook-Torrance Microfacet BRDF`, `GGX / Trowbridge-Reitz NDF`, `Smith Masking-Shadowing`, `Schlick Fresnel`, `Multiple-Scattering GGX`, `Energy Conservation`, `Disney Principled BSDF`, `SVBRDF` (Spatially Varying BRDF), `Anisotropic GGX`, `Subsurface Scattering (BSSRDF)`, `Normalized Diffusion Profile` | Model interaksi cahaya di permukaan & bawah permukaan material yang akurat secara fisik. |
| **Geometri & Permukaan** | `MikkTSpace Tangent Space`, `Parallax Occlusion Mapping (POM)`, `Projective Displacement Mapping`, `Signed Distance Fields (SDF)`, `Triplanar Mapping`, `L-Systems`, `Split Shape Grammars`, `Poisson-Disk Sampling`, `GPU Instancing`, `Hierarchical LOD (HLOD)`, `Impostor Billboards` | Pemodelan prosedural detail tinggi, distribusi vegetasi alami, dan efisiensi draw call skala besar. |
| **Noise & Simulasi Air** | `Perlin/Simplex Gradient Noise`, `Worley/Voronoi Cellular Noise`, `fBm (Fractional Brownian Motion)`, `Domain Warping`, `Curl Noise`, `Blue Noise Dithering`, `Gerstner Trochoidal Waves`, `Spectral FFT Ocean` (`Pierson-Moskowitz` / `JONSWAP`), `Jacobian Foam Fold`, `Beer-Lambert Law`, `Snell Refraction`, `Refractive Water Caustics` | Detail mikro tanpa repetisi, simulasi gelombang laut/sungai, refraksi dalam air, dan caustics. |
| **Cahaya & Bayangan** | `Cascaded Shadow Maps (CSM)`, `Texel Snapping`, `PCF`, `PCSS (Blocker Search + Penumbra)`, `Variance Shadow Maps (VSM)`, `Moment Shadow Maps (MSM)`, `Neural Shadow Mapping`, `Contact Shadows`, `Split-Sum IBL`, `PMREM`, `Spherical Harmonics (SH)`, `SSAO / GTAO / HBAO+`, `SSDO`, `SSGI`, `Voxel Cone Tracing`, `DDGI` | Bayangan lembut bebas artefak & pencahayaan pantulan tidak langsung (*Global Illumination*). |
| **Atmosfer & Refleksi** | `Planar Reflection`, `Oblique Near-Plane Clipping`, `Screen-Space Reflections (SSR)`, `Participating Media`, `Raymarching`, `Henyey-Greenstein Phase Function`, `Rayleigh & Lorenz-Mie Scattering`, `Nishita Sky Model`, `Beer-Powder Cloud Term`, `Spatiotemporal Reprojection`, `Deep Scattering` | Refleksi realistis, kabut volumetrik, berkas cahaya (*god rays*), langit fisik, dan awan 3D. |
| **Post-Processing & Warna** | `Linear HDR Pipeline`, `Karis Average`, `Dual Kawase Bloom Pyramid`, `ACES Filmic (RRT+ODT)`, `AgX Tone Mapping`, `3D-LUT Color Grading`, `Lift-Gamma-Gain / ASC-CDL`, `Circle of Confusion (Bokeh DoF)`, `Per-Object Velocity Motion Blur`, `Halation`, `TAA + CAS`, `Auto-Exposure Histogram` | Konversi HDR→display akurat tanpa *clipping*/*hue skew* dan sentuhan optik film bioskop. |
| **Animasi & Simulasi** | `Quaternion SLERP`, `FABRIK / CCD Inverse Kinematics`, `Foot Locking`, `Root Motion`, `Additive Animation Layers`, `PBD / XPBD`, `Verlet Integration`, `Spring-Damper Secondary Motion`, `FACS Blendshapes`, `Soft Particles (Depth-Fade)`, `Flipbook Sprites` | Gerak tubuh alami, adaptasi medan, rambut/kain/suspensi realistis, dan partikel halus. |
| **Riset Terkini (Neural)** | `3D Gaussian Splatting (3DGS) Relighting`, `Light Sampling Fields`, `Hybrid Neural-Microfacet BRDF`, `Deep Screen-Space Shading`, `TransGI`, `AceTone (Conditional 3D-LUT)` | Pendekatan hybrid real-time modern untuk pencahayaan, SSS, dan grading otomatis. |

---

## 3. Referensi arXiv Terverifikasi

Daftar preprint arXiv nyata yang dirujuk dalam penyusunan standar ini:
- **`arXiv:2408.12282`** — Dihlmann et al., *Subsurface Scattering for 3D Gaussian Splatting* (menggabungkan permukaan eksplisit PBR/GGX dengan representasi volumetrik implisit untuk SSS real-time).
- **`arXiv:2304.05472`** — *Light Sampling Field and BRDF Representation for Physically-based Neural Rendering* (pemisahan akurat antara *surface scattering* & *subsurface scattering* untuk material seperti kulit & giok).
- **Kata kunci pencarian lanjutan di [arXiv.org (`cs.GR`)](https://arxiv.org/list/cs.GR/recent)**:
  - `cat:cs.GR "subsurface scattering" real-time`
  - `cat:cs.GR microfacet GGX "multiple scattering"`
  - `cat:cs.GR "volumetric" AND ("caustics" OR "participating media") AND "raymarching"`
  - `cat:cs.GR "projective displacement mapping"`
  - `cat:cs.GR "dynamic diffuse global illumination" OR DDGI OR TransGI`
  - `cat:cs.GR "color grading" "3D LUT" OR ACES OR AgX`

