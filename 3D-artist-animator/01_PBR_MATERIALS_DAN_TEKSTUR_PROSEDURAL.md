# 01. PBR Materials, Micro-Surface, dan Tekstur Prosedural

## 1. PBR Materials (Physically Based Rendering)

Gunakan model **Metallic–Roughness PBR** sebagai standar utama (sejalan dengan *Disney Principled BSDF* oleh Brent Burley dan `glTF 2.0`).

### Model Specular Microfacet Cook–Torrance
Setiap permukaan memantulkan cahaya sebagai kumpulan cermin mikro (*microfacets*):

$$f_r(\mathbf{l}, \mathbf{v}) = \frac{D(\mathbf{h})\, G(\mathbf{v}, \mathbf{l})\, F(\mathbf{v}, \mathbf{h})}{4 (\mathbf{n} \cdot \mathbf{v})(\mathbf{n} \cdot \mathbf{l})}$$

- **`D(h)` — Normal Distribution Function (GGX / Trowbridge–Reitz)**: Mengatur bentuk ekor sorotan spekular yang lebih realistis dan panjang dibanding Blinn–Phong.
- **`G(v, l)` — Geometry / Smith Masking–Shadowing Term**: Menangani microfacet yang saling menutupi pada sudut pandang miring (*grazing angle*).
- **`F(v, h)` — Fresnel Term (Schlick Approximation)**: Pantulan meningkat kuat saat sudut pandang semakin mendatar menuju `1.0` pada `90°`.

### Aturan Nilai Fisik PBR
- **Albedo / Base Color**: Tidak boleh mengandung bayangan ter-bake (*no baked lighting*).
  - Non-logam (*dielectric*): `F0 ≈ 0.04` (linear `0.02–0.85`).
  - Logam murni (*conductor*): `metallic = 1.0`, warna *albedo* menjadi warna pantulan spekular (`F0`). Hindari nilai abu-abu tengah (`0.2–0.8`) pada `metallic` kecuali zona karat/debu transisi.
- **Multiple-Scattering GGX (Turquin / Heitz)**: Pada permukaan sangat kasar (*roughness* `0.7–1.0`), *single-scattering* GGX kehilangan energi sehingga tampak terlalu gelap. Wajib pakai kompensasi *multi-scattering energy conservation* pada renderer/shader kustom.
- **Lapisan Tambahan Penting**:
  - **Clearcoat**: Cat mobil, pernis kayu, lantai epoksi, aspal basah (lapisan dielektrik tipis kedua di atas *base layer*).
  - **Anisotropy**: Logam sikat (*brushed metal*), rambut, piringan cakram, serat kain satin.
  - **Sheen**: Beludru, kain katun, wol, debu halus di permukaan kain (*grazing-angle backscattering*).
  - **IOR (Index of Refraction)**: Udara `1.00`, air `1.333`, es `1.31`, kaca jendela `1.50–1.52`, berlian `2.418`.

---

## 2. Normal Mapping, Roughness Map, & Displacement

| Peta (*Map*) | Fungsi Utama | Aturan Kualitas |
| :--- | :--- | :--- |
| **Normal Mapping** | Memanipulasi arah normal piksel untuk detail mikro tanpa menambah poligon. | Wajib *tangent-space* konsisten (**MikkTSpace**), format *non-color/linear*, kekuatan wajar (`0.4–1.2`), bebas *seam* UV. Padukan *macro normal* + *detail micro normal*. |
| **Roughness Map** | Mengontrol sebaran pantulan tajam vs buram (`0.0` cermin → `1.0` kapur). | **Paling menentukan realisme.** Jangan pernah pakai 1 angka konstan: tambahkan goresan halus, noda minyak, jejak kaki, area basah lebih mengkilap (`0.05–0.2`), dan tepi berdebu lebih kasar (`0.65–0.92`). |
| **Displacement Mapping** | Menggeser posisi geometri vertex sejati sehingga siluet tepi objek ikut berubah. | Gunakan pada batu tebing, bata menonjol, tanah berlumpur, atau ombak. Pada real-time tanpa tessellation berat, gunakan **Parallax Occlusion Mapping (POM)** atau **Projective Displacement Mapping** untuk ray tracing interaktif. |
| **Height / Bump Map** | Versi *grayscale* dari elevasi mikro; sumber *blending* kotoran & genangan air. | Sangat ampuh untuk *height-blended transitions* (lumut/pasir mengisi sela batu, bukan memudar transparan biasa). |
| **Ambient Occlusion (AO)** | Menandai celah/sudut yang sulit dicapai cahaya sekitar. | Diperhitungkan hanya pada komponen cahaya *diffuse/indirect*, bukan mematikan sorotan spekular langsung. |

---

## 3. Procedural Noise (Fondasi Detail Tanpa Repetisi)

Gunakan fungsi noise deterministik berbasis *seed* agar permukaan tidak pernah terlihat berulang (*tiled*):

- **Perlin / Gradient Noise**: Dasar kontur lembut (awan, perbukitan, variasi warna kulit/kayu).
- **Simplex / OpenSimplex Noise**: Lebih isotropik (minim artefak sumbu grid) dan lebih cepat pada dimensi 3D/4D (animasi asap, ombak, angin).
- **Worley / Voronoi / Cellular Noise**: Pola sel organik — retakan tanah, sisik, batu kerikil, pola **water caustics**, dan busa.
- **fBm (Fractional Brownian Motion)**: Menumpuk 3–6 oktaf noise (frekuensi naik ×`lacunarity` ≈ `2.0`, amplitudo turun ×`gain/persistence` ≈ `0.5`).
  - *Ridged Multifractal*: Membalik `1 - |noise|` untuk punggungan gunung tajam & retakan tebing.
- **Domain Warping**: Memasukkan keluaran `fBm` ke koordinat input `fBm` berikutnya (`f(p + f(p))`) untuk bentuk organik super-alami seperti marmer, asap bergulung, dan pola kayu.
- **Curl Noise**: Noise turunan bebas divergensi (*divergence-free*) sehingga partikel/asap mengalir berputar realistis tanpa berkumpul di satu titik.
- **Blue Noise / Dithering**: Untuk *jitter* raymarching volumetrik, *soft shadow sampling*, dan menghilangkan *color banding* pada langit gradien.
- **Triplanar Projection**: Memetakan noise/tekstur berdasarkan sumbu dunia `X/Y/Z` pada tebing vertikal & *procedural terrain* untuk menghilangkan *UV stretching*.

