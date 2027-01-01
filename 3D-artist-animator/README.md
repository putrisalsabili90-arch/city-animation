# 3D-Artist-Animator — Standar Kualitas 3D Realistis & Sinematik

Dokumen dalam folder ini adalah **aturan baku** untuk merancang, membuat shader, memodelkan aset, menata pencahayaan, menggerakkan animasi, serta melakukan *post-processing* agar setiap karya 3D selalu terlihat **detail, realistis secara fisik (*physically plausible*), sinematik, dan tetap berjalan mulus** (baik di desktop maupun WebGL mobile).

## Struktur Panduan

| File | Cakupan Utama |
| :--- | :--- |
| [01_PBR_MATERIALS_DAN_TEKSTUR_PROSEDURAL.md](./01_PBR_MATERIALS_DAN_TEKSTUR_PROSEDURAL.md) | PBR Materials, Cook-Torrance/GGX, Multiple-Scattering, Procedural Noise (`fBm`, Perlin, Simplex, Worley, Curl), Normal Mapping, Roughness Map, Displacement Mapping, Clearcoat, Anisotropy. |
| [02_CAHAYA_BAYANGAN_DAN_GLOBAL_ILLUMINATION.md](./02_CAHAYA_BAYANGAN_DAN_GLOBAL_ILLUMINATION.md) | Shadow Mapping (CSM, texel snapping, bias), Soft Shadows (PCF/PCSS/VSM/MSM), Global Illumination (IBL, SSAO/SSDO/SSGI, DDGI), Subsurface Scattering (SSS/BSSRDF), Refraction & Dispersion. |
| [03_AIR_REFLEKSI_DAN_ATMOSFER_VOLUMETRIK.md](./03_AIR_REFLEKSI_DAN_ATMOSFER_VOLUMETRIK.md) | Water Shader (Gerstner, FFT spectral, Beer-Lambert, foam), Water Caustics, Planar Reflection, SSR, Volumetric Fog & Participating Media (raymarching, Henyey-Greenstein), Volumetric Light, Atmospheric Scattering (Rayleigh/Mie/Nishita). |
| [04_PEMODELAN_PROSEDURAL_FOLIAGE_DAN_PARTIKEL.md](./04_PEMODELAN_PROSEDURAL_FOLIAGE_DAN_PARTIKEL.md) | Procedural Modeling (SDF, spline, L-System, chamfer/bevel), Instanced Foliage (`InstancedMesh`, Poisson-disk, wind shader, vertex AO, LOD), Particle System (soft particles, curl turbulence, pooling, flipbook). |
| [05_POST_PROCESSING_COLOR_GRADING_DAN_ACES.md](./05_POST_PROCESSING_COLOR_GRADING_DAN_ACES.md) | Linear HDR pipeline, Emissive Bloom (threshold & Kawase pyramid), ACES Tone Mapping vs AgX, Color Grading (3D-LUT, CDL, Lift-Gamma-Gain), DoF, Motion Blur, Halation, Film Grain, AA. |
| [06_ANIMASI_FISIKA_DAN_KAMUS_ISTILAH_ARXIV.md](./06_ANIMASI_FISIKA_DAN_KAMUS_ISTILAH_ARXIV.md) | Standar animasi karakter & fisika sekunder (IK/FK, spring-damper, foot-locking, FACS), serta Glosarium Istilah Robust `cs.GR` / arXiv + daftar referensi terverifikasi. |

## 10 Aturan Wajib 3D Artist & Animator

1. **Tidak ada permukaan polos 1 warna**: setiap material wajib memiliki variasi *albedo*, *roughness*, dan *micro-normal* (prosedural maupun tekstur).
2. **Tidak ada sudut tajam 90° sempurna**: setiap objek keras (bangunan, furnitur, kendaraan, trotoar) harus memiliki *bevel/chamfer* atau *edge highlight* agar menangkap cahaya seperti dunia nyata.
3. **Konservasi energi PBR mutlak**: *albedo* dielektrik tidak boleh hitam murni (`#000000`) atau putih terbakar (`#ffffff`); jaga rentang fisik linear `0.02–0.85` (sRGB `±50–243`).
4. **Satu *pipeline* warna Linear HDR**: seluruh pencahayaan & shader dihitung di ruang **linear**, lalu diakhiri dengan **ACES** atau **AgX Tone Mapping** sebelum dikonversi ke `sRGB`.
5. **Bayangan harus punya kontak & kelembutan fisik**: gabungkan *Shadow Mapping* bebas *acne/peter-panning* dengan *soft penumbra* (`PCF/PCSS`) dan *Ambient Occlusion* pada celah kontak.
6. **Cahaya berinteraksi dengan udara & media**: gunakan *Volumetric Fog*, *aerial perspective* (Rayleigh/Mie), *Volumetric Light*, dan *Subsurface Scattering* untuk objek tipis/organik.
7. **Air tidak pernah berupa bidang biru datar**: wajib memiliki *wave normal*, *Fresnel*, *Refraction*, *Beer-Lambert absorption*, *Planar Reflection / cubemap*, *shoreline foam*, dan *Water Caustics*.
8. **Skala besar wajib di-batch & di-LOD**: gunakan *GPU Instancing* (`InstancedMesh`) untuk *Instanced Foliage*, batu, rumput, awan, partikel, dan properti berulang agar FPS tetap tinggi.
9. **Gerakan harus punya bobot, inersia, dan *secondary motion***: tidak ada translasi linear kaku; pakai kurva *easing*, *overlap/follow-through*, *foot-locking*, dan fisika *spring-damper*.
10. **Skalabilitas Tier Kualitas**: setiap efek mahal wajib punya sakelar *tier* (**Ultra/Cinematic Desktop** vs **Seimbang** vs **Performa/Mobile WebGL**) agar tidak mengorbankan FPS pengguna.

## Tabel Tier Kualitas (Acuan Praktis Real-Time WebGL)

| Fitur | Cinematic / Ultra (Desktop) | Seimbang (Laptop) | Performa (Smartphone WebGL) |
| :--- | :--- | :--- | :--- |
| PBR + Procedural Noise | Full Map + Anisotropy + Clearcoat | Standard PBR + Baked/Vertex AO | Lambert/Standard ringan + Vertex Color |
| Shadow Mapping | 2048–4096px CSM + PCF/PCSS | 1024px (cadence 2f) | Off atau baked blob/contact shadow |
| Reflection & Water | Planar Reflection + Caustics + Refraction | Cube/EnvMap + Scrolling Normal + Caustics | Simple Fresnel + Scrolling Normal |
| Volumetrics | Raymarched Fog + God Rays | Exponential Height Fog + Fake Light Shafts | Linear/Exp2 Fog |
| Post-Processing | HDR + ACES/AgX + Bloom + 3D-LUT + DoF | ACES + Subtle Bloom | ACES/NoToneMap cepat, 0 blur berat |
| Foliage & Particles | Full Instanced + Wind Shader + Soft Particles | Instanced + Vertex Tint + Pooled Billboards | Instanced Low-Poly + Throttled Pool |

