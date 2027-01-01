# 04. Procedural Modeling, Instanced Foliage, dan Particle System

## 1. Procedural Modeling (Geometri Detail & Skala Besar)

Bangun geometri dari kode/node yang **parametrik, rapi, dan organik** — jangan menumpuk kotak primitif mentah.

### Teknik Inti
- **Signed Distance Fields (SDF) & Smooth Union**: Menggabungkan bentuk organik (batu, batang akar, karakter stylized, awan) tanpa *seam* kaku menggunakan operasi *smooth min* (`smin`).
- **Spline / Curve Sweeping & Lofting**: Untuk jalan melengkung, jembatan, sungai, pipa, pagar, rel, dan dahan pohon yang meruncing alami.
- **L-Systems & Space Colonization**: Untuk pertumbuhan cabang pohon, ranting kering, akar banir, dan tanaman merambat yang realistis.
- **Shape Grammars (Split Grammars)**: Untuk variasi fasad bangunan, jendela, balkon, atap bertingkat, dan tata kota prosedural tanpa repetisi.
- **Wajib Bevel / Chamfer & Trim Details**: Setiap tepi keras bangunan/furnitur/kendaraan diberi *bevel*, lis dinding (*molding*), kusen jendela menjorok ke dalam (*recessed*), dan detail kaki/pondasi.
- **Baking Vertex Colors**: Simpan *Ambient Occlusion* dasar (pangkal batang, bagian bawah tajuk, sudut bawah dinding) langsung di *vertex color* agar tidak butuh lampu/pass tambahan.

---

## 2. Instanced Foliage (Hutan & Vegetasi Lebat Tanpa Lag)

Ratusan pohon, ribuan semak, dan puluhan ribu helai rumput **dilarang** dibuat sebagai `Mesh` terpisah satu per satu.

### Aturan Wajib Instanced Foliage
1. **GPU Instancing (`THREE.InstancedMesh` / Draw Instanced)**: Gabungkan batang & tajuk ke `BufferGeometry` terpadu (mis. 2 draw call untuk 400+ pohon).
2. **Distribusi Organik (Poisson-Disk / Blue-Noise Scattering)**: Hindari susunan grid lurus buatan komputer; sesuaikan kepadatan berdasarkan kemiringan lereng (*slope*), ketinggian (*elevation*), jarak ke jalan/sungai, dan *noise mask*.
3. **Variasi Per-Instance**: Berikan rotasi `Y` acak, sedikit kemiringan alami (`±3°`), skala non-seragam tipis, serta *color tint* per-instance (`setColorAt`) supaya satu spesies tidak tampak identik.
4. **Siluet Organik Berlapis (Bukan Kerucut/Bola Tunggal)**:
   - Pohon cemara/pinus: akar banir + batang berlapis + dahan penopang + **5+ tingkat tajuk ranting berlekuk**.
   - Pohon rindang: akar banir + cabang Y + **7–12 rumpun daun asimetris** dengan celah udara alami.
   - Rumput/daun dekat: gunakan *alpha-tested / alpha-to-coverage card clusters* atau *curved blade geometry* dengan normal diarahkan ke atas (*bent/sphericalized normals*) agar pencahayaan tajuk terlihat empuk dan alami.
5. **Wind Animation Shader (Vertex Displacement)**: Goyangkan ujung tajuk/rumput memakai gelombang sinus + *Simplex noise* berbasis posisi dunia `wx, wz` dengan pengali tinggi `y` (pangkal batang diam, pucuk bergoyang).
6. **Subsurface Leaf Translucency**: Nyalakan efek tembus cahaya daun saat menghadap matahari (`backlight`).
7. **Multi-Tier LOD & Frustum Culling**: Detail penuh dekat kamera → geometri disederhanakan / *impostor billboard* di kejauhan.

---

## 3. Particle System (Api, Asap, Percikan, Air, & Debu)

Hindari bentuk solid kaku (seperti kerucut merah untuk api atau bola abu polos untuk asap).

### Arsitektur Particle System Modern
- **Object Pooling / GPU Instanced Particles**: Pra-alokasi seluruh pool partikel di awal (nol alokasi *garbage collector* di loop frame).
- **Soft Particles (Depth-Fade)**: Kurangi opasitas secara halus saat partikel mendekati permukaan padat (*scene depth - particle depth*) agar tidak muncul garis potong keras di lantai atau dinding.
- **Texture Flipbook / Procedural Sprite**: Gunakan tekstur *radial soft noise* atau *flipbook* (`4×4` / `8×8`) dengan rotasi dan *scale curve* sepanjang umur hidup (`life: 0 → 1`).
- **Hukum Fisika Partikel**:
  - **Curl Noise Turbulence**: Membuat asap & lidah api meliuk alami ke atas.
  - **Buoyancy, Drag, & Gravity**: Lidah api cepat + mengembang + memudar putih→kuning→oranye→merah gelap (`AdditiveBlending`); asap pekat lebih lambat + mengembang besar + tergulung angin (`NormalBlending` dengan gradasi warna gelap).
  - **Bara / Percikan (*Embers/Sparks*)**: Ukuran kecil, umur panjang, terpengaruh angin & turbulensi, intensitas HDR > `1.0` agar memicu **Emissive Bloom**.
- **Color-Over-Life & Alpha Curve**: Selalu *fade-in* cepat (`0 → 0.1`) dan *fade-out* lembut (`0.6 → 1.0`), tidak pernah menghilang mendadak (*popping*).
- **Shadow & Occlusion Partikel**: Untuk adegan sinematik, gunakan *voxelized density* atau *approximate self-shadowing* agar sisi bawah kepulan asap tebal terlihat jauh lebih gelap daripada puncak yang terkena sinar matahari.
- **Throttling Jarak & Tier**: Kurangi laju emisi partikel di kejauhan dan hentikan update untuk efek di luar radius kamera.

