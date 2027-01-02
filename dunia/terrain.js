// ============================================================================
// PENGATUR TERRAIN & TANAH PIJAKAN DASAR (dunia/terrain.js)
// Mengatur kontur tanah dasar, perbukitan bergelombang, pegunungan utama
// (Gunung Barat & jajaran Pegunungan Selatan di belakang Kebun Teh dan Hutan
// Pinus), perataan lahan/koridor jalan, alur sungai/danau, serta pewarnaan
// ketinggian lereng & jaring 3D tanah peta besar.
// ============================================================================

const ATURAN_TERRAIN = {
  lebarPeta: 800,
  lebarSamudra: 3400,
  segmenPeta: 200,
  tinggiDasar: 3.0,
  mukaAir: -1.2,
  batasKakiBatu: 26,
  batasSaljuPuncak: 68,
  pulauTpa: {
    pusatX: 536,
    pusatZ: 108,
    rx: 88,
    rz: 56,
    lebarMesh: 280,
    panjangMesh: 210
  }
};

// Bentuk garis pantai organik Pulau Utama (0 = laut dalam, 1 = daratan pulau penuh)
// Menjaga seluruh 5 gunung, kota, tol, pantai, bandara, & pemakaman di atas daratan sambil memotong 4 sudut kotak jadi teluk/tanjung alami!
function hitungMaskPulauUtama(x, z) {
  const ang = Math.atan2(z, x);
  const w1 = 0.050 * Math.sin(ang * 3.0 + 0.5);
  const w2 = 0.032 * Math.cos(ang * 5.0 - 1.1);
  const w3 = 0.020 * Math.sin(ang * 7.0 + 2.3);
  const w4 = 0.014 * Math.cos(ang * 11.0 + 0.2);
  // Bentuk elips/super-elips organik agar keempat sudut kotak peta hilang total menjadi teluk & tanjung
  const nx = Math.abs(x) / 386;
  const nz = Math.abs(z) / 390;
  const dSuper = Math.pow(Math.pow(nx, 2.7) + Math.pow(nz, 2.7), 1 / 2.7);
  const dEff = dSuper - (w1 + w2 + w3 + w4);
  let m = 1 - halusTerrain((dEff - 0.89) / 0.16);
  // Pertahankan tanjung pegunungan alami untuk seluruh puncak di DAFTAR_GUNUNG agar tidak tenggelam
  for (let i = 0; i < DAFTAR_GUNUNG.length; i++) {
    const gm = DAFTAR_GUNUNG[i];
    const distG = Math.hypot(x - gm.x, z - gm.z);
    const mG = 1 - halusTerrain((distG - 74) / 48);
    if (mG > m) m = mG;
  }
  // Pastikan seluruh lahan bangunan (termasuk Bandara besar r=80) berada aman di atas garis pantai
  if (typeof LOKASI_PETA !== 'undefined') {
    for (let i = 0; i < LOKASI_PETA.length; i++) {
      const L = LOKASI_PETA[i];
      if (!L.r || L.x >= 420) continue;
      const dKotak = Math.max(Math.abs(x - L.x), Math.abs(z - L.z)) - (L.r + 14);
      const mL = 1 - halusTerrain(dKotak / 22);
      if (mL > m) m = mL;
    }
  }
  // Pastikan koridor Tol Utara & jalan raya utama tidak pernah terendam pantai
  if (typeof JALAN !== 'undefined' && typeof jarakRuas === 'function') {
    for (let j = 0; j < JALAN.length; j++) {
      const jenis = JALAN[j][0], titik = JALAN[j][1];
      if (jenis === 'setapak') continue;
      const lebarAman = jenis === 'tol' ? 18 : 11;
      for (let i = 1; i < titik.length; i++) {
        const ax = titik[i - 1][0], bx = titik[i][0];
        if (ax >= 420 && bx >= 420) continue;
        const az = titik[i - 1][1], bz = titik[i][1];
        if (x < Math.min(ax, bx) - 36 || x > Math.max(ax, bx) + 36 || z < Math.min(az, bz) - 36 || z > Math.max(az, bz) + 36) continue;
        const dj = jarakRuas(x, z, titik[i - 1], titik[i]);
        // Jangan merusak koridor Jembatan Laut TPA yang sengaja melintasi laut (x > 346)
        if (x > 346 && Math.abs(z - 135) < 28) continue;
        const mJ = 1 - halusTerrain((dj - lebarAman) / 18);
        if (mJ > m) m = mJ;
      }
    }
  }
  return Math.min(1, Math.max(0, m));
}

// Bentuk garis pantai organik Pulau TPA Sampah khusus di timur (terpisah selat laut dari Pulau Utama!)
function hitungMaskPulauTpa(x, z) {
  const pt = ATURAN_TERRAIN.pulauTpa;
  const dx = (x - pt.pusatX) / pt.rx;
  const dz = (z - pt.pusatZ) / pt.rz;
  const ang = Math.atan2(dz, dx);
  const riak = 0.065 * Math.sin(ang * 3.0 - 0.6) + 0.04 * Math.cos(ang * 5.0 + 1.2) + 0.02 * Math.sin(ang * 9.0);
  const d = Math.hypot(dx, dz) - riak;
  return 1 - halusTerrain((d - 0.78) / 0.26);
}

// Apakah koordinat (x, z) berada di dalam area Pulau TPA Sampah yang dapat dilalui
function diAreaPulauTpa(x, z) {
  return x >= 440 && x <= 638 && z >= 46 && z <= 172;
}

// Hitung elevasi Pulau TPA Sampah (datar 0.0 di zona fasilitas, melandai pasir ke dasar laut di tepi pulau)
function hitungTinggiPulauTpa(x, z) {
  const mask = hitungMaskPulauTpa(x, z);
  const hAlami = 1.65 + 0.75 * Math.sin(x * 0.055) * Math.cos(z * 0.062);
  let h = hAlami * mask + (-5.6) * (1 - mask);
  // Ratakan zona bangunan (Insinerator 486, TPA 536, Pabrik Daur Ulang 588, jalan z=135)
  const daftarLokasi = (typeof LOKASI_PETA !== 'undefined') ? LOKASI_PETA : [];
  for (let i = 0; i < daftarLokasi.length; i++) {
    const L = daftarLokasi[i];
    if (!L.r || L.x < 420) continue;
    const jarakKotak = Math.max(Math.abs(x - L.x), Math.abs(z - L.z)) - (L.r + 3.5);
    h *= halusTerrain(jarakKotak / 12);
  }
  // Ratakan koridor jalan pulau z = 135 (x: 454..596)
  if (x >= 446 && x <= 604) {
    const jJln = Math.abs(z - 135) - 7.5;
    h *= halusTerrain(jJln / 9);
  }
  return h;
}

// Daftar puncak gunung [nama, x, z, radius kaki, tinggi puncak, eksponen lereng]
const DAFTAR_GUNUNG = [
  { nama: 'Gunung Barat', x: -265, z: -265, radius: 160, tinggi: 95, pangkat: 1.6 },
  { nama: 'Gunung Teh', x: -55, z: 340, radius: 145, tinggi: 82, pangkat: 1.55 },
  { nama: 'Puncak Selatan', x: 42, z: 360, radius: 140, tinggi: 92, pangkat: 1.5 },
  { nama: 'Gunung Pinus', x: 148, z: 350, radius: 135, tinggi: 78, pangkat: 1.55 },
  { nama: 'Bukit Tenggara', x: 255, z: 335, radius: 110, tinggi: 46, pangkat: 1.6 }
];

function halusTerrain(k) {
  k = Math.min(1, Math.max(0, k));
  return k * k * (3 - 2 * k);
}

// Cache tinggi simpul jaring terrain 201x201 (langkah 4m, -400..400) agar tinggiJaringTanah O(1) dan bit-identik!
let _cacheGridTerrain = null;
let _cacheGridRefLokasi = null;
let _cacheGridRefJalan = 0;

function _cekSimpulGridTerrain(x, z, daftarLokasi, daftarAliran, posKolam) {
  if (x < -400 || x > 400 || z < -400 || z > 400) return -1;
  const rx = (x + 400) * 0.25;
  const rz = (z + 400) * 0.25;
  const ix = rx | 0;
  const iz = rz | 0;
  if (ix !== rx || iz !== rz) return -1;
  if (typeof LOKASI_PETA !== 'undefined' && daftarLokasi !== LOKASI_PETA) return -1;
  if (typeof ALIRAN !== 'undefined' && daftarAliran !== ALIRAN) return -1;
  if (typeof KOLAM !== 'undefined' && posKolam !== KOLAM) return -1;
  const jmlJalan = typeof JALAN !== 'undefined' ? JALAN.length : 0;
  if (!_cacheGridTerrain || _cacheGridRefLokasi !== daftarLokasi || _cacheGridRefJalan !== jmlJalan) {
    _cacheGridTerrain = new Float64Array(201 * 201);
    _cacheGridTerrain.fill(NaN);
    _cacheGridRefLokasi = daftarLokasi;
    _cacheGridRefJalan = jmlJalan;
  }
  return iz * 201 + ix;
}

// Hitung elevasi dasar tanah di koordinat (x, z) termasuk kontur gunung, sungai, danau, dan perataan lahan/jalan
function hitungTinggiTerrainDasar(x, z, konteks = {}) {
  // Pulau TPA Sampah khusus di seberang selat laut timur
  if (x >= 425) return hitungTinggiPulauTpa(x, z);

  const daftarLokasi = konteks.lokasiPeta || (typeof LOKASI_PETA !== 'undefined' ? LOKASI_PETA : []);
  const fSungaiZ = konteks.sungaiZ || (typeof sungaiZ === 'function' ? sungaiZ : (() => 40));
  const daftarAliran = konteks.aliran || (typeof ALIRAN !== 'undefined' ? ALIRAN : []);
  const posKolam = konteks.kolam || (typeof KOLAM !== 'undefined' ? KOLAM : [-197, -197]);

  const idxGrid = _cekSimpulGridTerrain(x, z, daftarLokasi, daftarAliran, posKolam);
  if (idxGrid >= 0) {
    const tersimpan = _cacheGridTerrain[idxGrid];
    if (tersimpan === tersimpan) return tersimpan; // bukan NaN -> O(1) hit!
  }

  let h = ATURAN_TERRAIN.tinggiDasar
    + 2.4 * Math.sin(x * 0.025) * Math.cos(z * 0.021)
    + 1.2 * Math.sin(x * 0.047 + z * 0.039);

  // Bentuk gunung utama & rangkaian gunung di belakang Kebun Teh dan Hutan Pinus
  for (let i = 0; i < DAFTAR_GUNUNG.length; i++) {
    const gm = DAFTAR_GUNUNG[i];
    const g = Math.max(0, 1 - Math.hypot(x - gm.x, z - gm.z) / gm.radius);
    if (g > 0) {
      const punggungan = 1 + 0.09 * Math.sin(x * 0.048 + z * 0.034 + i * 1.3);
      h += gm.tinggi * Math.pow(g, gm.pangkat) * punggungan;
    }
  }

  for (let i = 0; i < daftarLokasi.length; i++) {
    const L = daftarLokasi[i];
    if (!L.r) continue;
    const jarakKotak = Math.max(Math.abs(x - L.x), Math.abs(z - L.z)) - (L.r + 3);
    h *= halusTerrain(jarakKotak / 14);
  }

  if (typeof ratakanMedanJalan === 'function') {
    h = ratakanMedanJalan(x, z, h, halusTerrain);
  }

  const s = 1 - halusTerrain((Math.abs(z - fSungaiZ(x)) - 6) / 9);
  const d = 1 - halusTerrain((Math.hypot(x + 240, z - 190) - 42) / 14);
  let air = Math.max(s, d);

  if (typeof jarakRuas === 'function') {
    for (let tIdx = 0; tIdx < daftarAliran.length; tIdx++) {
      const t = daftarAliran[tIdx];
      for (let i = 1; i < t.length; i++) {
        air = Math.max(air, 1 - halusTerrain((jarakRuas(x, z, t[i - 1], t[i]) - 4) / 9));
      }
    }
  }

  const kx = x - posKolam[0], kz = z - posKolam[1], jk = Math.hypot(kx, kz);
  const keGunung = jk ? Math.max(0, -(kx + kz) / (jk * Math.SQRT2)) : 0;
  air = Math.max(air, 1 - halusTerrain((jk - 11) / (13 - 10 * halusTerrain(keGunung * 1.6))));

  // Pantai Pasir Putih & teluk laut melengkung organik di belakang Danau dekat kaki Gunung Teh
  // (tanpa batas kotak lurus x/z, & cegah punuk bukit menonjol di sisi timur bibir pantai!)
  const dxP = (x - (-255)) / 92;
  const dzP = (z - 280) / 48;
  const riakP = 0.08 * Math.sin(x * 0.048) + 0.05 * Math.cos(z * 0.065 + 0.4);
  const dElipsP = Math.hypot(dxP, dzP) - riakP;
  const mPasir = 1 - halusTerrain((dElipsP - 0.68) / 0.36);
  if (mPasir > 0) {
    // Tinggi pasir putih rata 0.38 di area pantai kering, lalu melandai halus ke laut di z > 300
    const zBibir = 301.5 + Math.sin((x + 255) * 0.048) * 3.4 + Math.cos((x + 255) * 0.115 + 0.4) * 1.45;
    const fLandai = halusTerrain((z - (zBibir - 3.0)) / 10.0);
    const targetPasir = 0.38 * (1 - fLandai) + (-1.45) * fLandai;
    h = h * (1 - mPasir) + targetPasir * mPasir;
  }
  const zBibirLaut = 301.5 + Math.sin((x + 255) * 0.048) * 3.4 + Math.cos((x + 255) * 0.115 + 0.4) * 1.45;
  const mLebarLautX = 1 - halusTerrain((Math.abs(x + 255) - 66) / 28);
  const mLautZ = halusTerrain((z - (zBibirLaut + 1.5)) / 9.5) * halusTerrain((396 - z) / 14);
  air = Math.max(air, mLebarLautX * mLautZ);

  let hasilTinggi = h * (1 - air) - 4 * air;
  // Bentuk tepian peta utama menjadi pulau organik (4 sudut & tepi lurus tenggelam jadi samudra!)
  const maskPulau = hitungMaskPulauUtama(x, z);
  if (maskPulau < 1) {
    // Pertahankan sedikit elevasi di ujung jembatan timur (x: 340..400, z: 122..148) sebagai tanjung pangkalan jembatan!
    const tanjungJemb = (x >= 315 && Math.abs(z - 135) <= 26)
      ? halusTerrain((26 - Math.abs(z - 135)) / 12) * (1 - halusTerrain((x - 368) / 22))
      : 0;
    const mEff = Math.max(maskPulau, tanjungJemb * 0.92);
    if (mEff < 1) {
      hasilTinggi = hasilTinggi * mEff + (-5.6) * (1 - mEff);
    }
  }
  if (idxGrid >= 0) _cacheGridTerrain[idxGrid] = hasilTinggi;
  return hasilTinggi;
}

// Tentukan warna vertex permukaan terrain berdasarkan ketinggian, pantai pasir, tebing air terjun, & puncak gunung
function ambilWarnaTerrain(x, z, h, opsi = {}) {
  const mukaAir = opsi.mukaAir !== undefined ? opsi.mukaAir : ATURAN_TERRAIN.mukaAir;
  const posKolam = opsi.kolam || (typeof KOLAM !== 'undefined' ? KOLAM : [-197, -197]);
  const tebing = h > 1 && Math.hypot(x - posKolam[0], z - posKolam[1]) < 25;
  const dPantaiElips = Math.hypot((x - (-255)) / 86, (z - 274) / 38);
  if (dPantaiElips < 1.0 && h < 3.2) return 0xf5edd9;
  if (h < mukaAir + 0.8) return 0xb9a574;
  if (tebing) return 0x6f6a60;
  if (h > ATURAN_TERRAIN.batasSaljuPuncak) return 0xf1f4f4;
  if (h > ATURAN_TERRAIN.batasKakiBatu) return 0x7d7a6f;
  return 0x4a7a34;
}

// Bangun jaring 3D permukaan terrain & lapisan air sungai/danau untuk Peta besar
function buatJaringTerrainPeta(THREE, grup, opsi = {}) {
  const fungsiTinggi = opsi.fungsiTinggi || hitungTinggiTerrainDasar;
  const mukaAir = opsi.mukaAir !== undefined ? opsi.mukaAir : ATURAN_TERRAIN.mukaAir;
  const ukuran = ATURAN_TERRAIN.lebarPeta;
  const seg = ATURAN_TERRAIN.segmenPeta;

  const tanah = new THREE.PlaneGeometry(ukuran, ukuran, seg, seg);
  tanah.rotateX(-Math.PI / 2);
  const p = tanah.attributes.position;
  const warna = [];
  const c = new THREE.Color();
  const cols = seg + 1;
  const stepGrid = ukuran / seg;
  const halfUkuran = ukuran * 0.5;
  const gridY = new Float64Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), pz = p.getZ(i);
    const h = fungsiTinggi(px, pz);
    p.setY(i, h);
    gridY[i] = h;
    c.setHex(ambilWarnaTerrain(px, pz, h, { mukaAir, kolam: opsi.kolam }));
    warna.push(c.r, c.g, c.b);
  }
  // Tinggi tepat pada segitiga jaring PlaneGeometry yang ter-render (mencegah rumput/objek melayang di lereng & tepi air)
  const ambilTinggiMesh = (x, z) => {
    const cx = Math.min(halfUkuran - 0.001, Math.max(-halfUkuran, x));
    const cz = Math.min(halfUkuran - 0.001, Math.max(-halfUkuran, z));
    const ix = Math.min(seg - 1, Math.max(0, Math.floor((cx + halfUkuran) / stepGrid)));
    const iz = Math.min(seg - 1, Math.max(0, Math.floor((cz + halfUkuran) / stepGrid)));
    const fx = (cx - (ix * stepGrid - halfUkuran)) / stepGrid;
    const fz = (cz - (iz * stepGrid - halfUkuran)) / stepGrid;
    const a = gridY[iz * cols + ix];
    const b = gridY[(iz + 1) * cols + ix];
    const d = gridY[iz * cols + (ix + 1)];
    if (fx + fz <= 1) return a + (d - a) * fx + (b - a) * fz;
    const c2 = gridY[(iz + 1) * cols + (ix + 1)];
    return c2 + (b - c2) * (1 - fx) + (d - c2) * (1 - fz);
  };
  tanah.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  tanah.computeVertexNormals();
  const pakaiPbrTerrain = typeof buatMaterialPBRProsedural === 'function' && typeof THREE.MeshStandardMaterial === 'function';
  const matTanah = pakaiPbrTerrain
    ? new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.12 })
    : new THREE.MeshLambertMaterial({ vertexColors: true });

  // World-Space Multi-Biome Procedural GLSL Shader:
  // - Rumput kaya variasi fBm (zamrud, zaitun, tanah hangat — hapus efek plastik hijau neon datar!)
  // - Tebing & gunung berstrata granit/basalt tajam (berbasis slope/ketinggian, triplanar!)
  // - Puncak salju organik pecah-pecah (bukan segitiga putih rata!)
  // - Pasir & bebatuan tepi sungai/danau lembab
  if (pakaiPbrTerrain && typeof matTanah.onBeforeCompile === 'function') {
    matTanah.userData = { jenisPBR: 'rumput', adalahTerrainShader: true };
    matTanah.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNormal;\n' + shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );
      shader.fragmentShader = `
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNormal;
        float tHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float tNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
                     mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float tFbm(vec2 p) {
          float s = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { s += tNoise(p) * a; p *= 2.04; a *= 0.5; }
          return s;
        }
      ` + shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wpT = vTerrainWorldPos;
        vec3 wnT = normalize(vTerrainWorldNormal);
        float slope = 1.0 - clamp(wnT.y, 0.0, 1.0);
        float macro = tFbm(wpT.xz * 0.035);
        float mid   = tFbm(wpT.xz * 0.19);
        float micro = tNoise(wpT.xz * 1.45);
        float grain = tNoise(wpT.xz * 4.2);

        // 1. Variasi rumput tropis alami (tanpa hijau neon datar!)
        vec3 grassDeep = vec3(0.07, 0.16, 0.045);
        vec3 grassMid  = vec3(0.13, 0.26, 0.07);
        vec3 grassDry  = vec3(0.22, 0.29, 0.09);
        vec3 grassCol = mix(grassDeep, grassMid, smoothstep(0.22, 0.72, macro));
        grassCol = mix(grassCol, grassDry, smoothstep(0.56, 0.88, mid) * 0.48);
        grassCol *= (0.78 + micro * 0.28 + (grain - 0.5) * 0.18);

        // 2. Batu tebing & strata gunung (triplanar berbasis elevasi y + kemiringan slope!)
        float strata = 0.5 + 0.5 * sin(wpT.y * 0.92 + tFbm(wpT.xz * 0.06) * 5.2);
        float ridge = 1.0 - abs(tFbm(vec2(wpT.x * 0.07 + wpT.z * 0.04, wpT.y * 0.12)) * 2.0 - 1.0);
        vec3 rockDark  = vec3(0.14, 0.13, 0.12);
        vec3 rockLight = vec3(0.34, 0.31, 0.27);
        vec3 rockCol = mix(rockDark, rockLight, clamp(strata * 0.48 + ridge * 0.52, 0.0, 1.0));
        rockCol *= (0.72 + micro * 0.36);

        // 3. Salju puncak gunung organik (tepi pecah dengan noise!)
        float snowEdge = 0.0;
        float hSnow = wpT.y + (macro - 0.5) * 14.0 + (mid - 0.5) * 7.0;
        snowEdge = smoothstep(42.0, 52.0, hSnow) * smoothstep(0.68, 0.28, slope);
        vec3 snowCol = mix(vec3(0.76, 0.82, 0.88), vec3(0.95, 0.97, 1.0), micro);

        // 4. Tanah / pasir pantai & tepian air lembab
        float wetShore = 1.0 - smoothstep(-1.4, 1.35, wpT.y);
        vec3 sandCol = mix(vec3(0.42, 0.35, 0.23), vec3(0.68, 0.60, 0.44), micro);
        sandCol *= mix(1.0, 0.58, wetShore);

        // Gabungkan bioma secara halus di atas warna dasar terrain
        float maskRock = clamp(smoothstep(0.16, 0.42, slope) + smoothstep(14.0, 26.0, wpT.y + (macro - 0.5) * 8.0), 0.0, 1.0);
        float maskSand = clamp(1.0 - smoothstep(-0.3, 1.2, wpT.y - (mid - 0.5) * 0.9), 0.0, 1.0);
        // Elips organik pantai pasir putih (0% sudut kotak lurus!) memudar lembut bersama noise fBm!
        vec2 dpBeach = vec2((wpT.x - (-255.0)) / 92.0, (wpT.z - 274.0) / 42.0);
        float dBeach = length(dpBeach) + (macro - 0.5) * 0.24 + (mid - 0.5) * 0.14;
        float isBeach = 1.0 - smoothstep(0.66, 1.06, dBeach);
        maskSand = max(maskSand, isBeach * (1.0 - smoothstep(1.2, 3.6, wpT.y)));
        vec3 whiteBeachCol = mix(vec3(0.55, 0.48, 0.36), vec3(0.72, 0.66, 0.52), micro) * mix(1.0, 0.72, wetShore);
        sandCol = mix(sandCol, whiteBeachCol, isBeach * 0.90);

        vec3 finalBiome = mix(grassCol, rockCol, maskRock);
        finalBiome = mix(finalBiome, sandCol, maskSand * 0.88);
        finalBiome = mix(finalBiome, snowCol, snowEdge);
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.72, finalBiome, 0.88);
        `
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float wetR = 1.0 - smoothstep(-1.3, 0.8, vTerrainWorldPos.y);
        roughnessFactor = mix(0.92, 0.26, wetR * 0.85);
        `
      );
    };
  }

  const meshTanah = new THREE.Mesh(tanah, matTanah);
  meshTanah.position.set(0, 0, 0);
  meshTanah.receiveShadow = true;
  grup.add(meshTanah);

  // Pulau TPA Sampah khusus di seberang selat laut timur (organik, memakai shader bioma yang sama!)
  const ptCfg = ATURAN_TERRAIN.pulauTpa;
  const geoTpa = new THREE.PlaneGeometry(ptCfg.lebarMesh, ptCfg.panjangMesh, 72, 52);
  geoTpa.rotateX(-Math.PI / 2);
  const pTpa = geoTpa.attributes.position;
  const wTpa = [];
  for (let i = 0; i < pTpa.count; i++) {
    const wx = pTpa.getX(i) + ptCfg.pusatX;
    const wz = pTpa.getZ(i) + ptCfg.pusatZ;
    const h = hitungTinggiPulauTpa(wx, wz);
    pTpa.setY(i, h);
    c.setHex(ambilWarnaTerrain(wx, wz, h, { mukaAir, kolam: opsi.kolam }));
    wTpa.push(c.r, c.g, c.b);
  }
  geoTpa.setAttribute('color', new THREE.Float32BufferAttribute(wTpa, 3));
  geoTpa.computeVertexNormals();
  const meshPulauTpa = new THREE.Mesh(geoTpa, matTanah);
  meshPulauTpa.position.set(ptCfg.pusatX, 0, ptCfg.pusatZ);
  meshPulauTpa.receiveShadow = true;
  meshPulauTpa.userData = { adalahPulauTpa: true };
  grup.add(meshPulauTpa);

  // Rumpun rumput 3D Instanced (3.800 rumpun alpha-cutout melengkung + animasi angin GLSL, 1 Draw Call!)
  let instRumput3D = null;
  let uniformRumput = null;
  if (typeof THREE.InstancedMesh === 'function' && typeof THREE.PlaneGeometry === 'function' && typeof THREE.Object3D === 'function') {
    try {
      // 1. Tekstur kanvas 128x128: 13 helai rumput melengkung alami (alpha cutout, pangkal hijau tua -> pucuk hijau emas)
      let texRumput = null;
      if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function') {
        const cv = document.createElement('canvas');
        cv.width = 128; cv.height = 128;
        const ctx = cv.getContext('2d');
        if (ctx && typeof ctx.clearRect === 'function' && typeof ctx.createLinearGradient === 'function') {
          ctx.clearRect(0, 0, 128, 128);
          const helai = [
            { x: 14, h: 66, lean: -22, w: 9,  col: ['#2e5f1a', '#53962c', '#98d14a'] },
            { x: 26, h: 88, lean: -18, w: 10, col: ['#33681d', '#5ba232', '#a6dc52'] },
            { x: 38, h: 102, lean: -12, w: 11, col: ['#2b5a18', '#4f8f29', '#92cb44'] },
            { x: 48, h: 78, lean: -26, w: 9,  col: ['#366e20', '#63ac37', '#b2e35b'] },
            { x: 56, h: 112, lean: -6,  w: 11, col: ['#2a5817', '#53982d', '#9ed54c'] },
            { x: 64, h: 118, lean: 4,   w: 12, col: ['#2f621b', '#5a9f31', '#ade057'] },
            { x: 74, h: 106, lean: 14,  w: 11, col: ['#2d5e19', '#51922b', '#97d047'] },
            { x: 84, h: 90, lean: 24,  w: 10, col: ['#387021', '#64ae38', '#b5e55d'] },
            { x: 96, h: 98, lean: 18,  w: 10, col: ['#2b5a18', '#52952b', '#96ce46'] },
            { x: 108, h: 74, lean: 26, w: 9,  col: ['#31651c', '#599d30', '#a2d94f'] },
            { x: 114, h: 58, lean: 20, w: 8,  col: ['#2e5f1a', '#53962c', '#98d14a'] },
            { x: 42, h: 64, lean: 10,  w: 8,  col: ['#3c7624', '#6cb63d', '#bde862'] },
            { x: 78, h: 62, lean: -14, w: 8,  col: ['#3a7222', '#66b039', '#b4e35c'] }
          ];
          for (const hl of helai) {
            const gr = ctx.createLinearGradient(hl.x, 128, hl.x + hl.lean, 128 - hl.h);
            gr.addColorStop(0.0, hl.col[0]);
            gr.addColorStop(0.55, hl.col[1]);
            gr.addColorStop(1.0, hl.col[2]);
            ctx.fillStyle = gr;
            ctx.beginPath();
            ctx.moveTo(hl.x - hl.w * 0.5, 128);
            ctx.quadraticCurveTo(hl.x - hl.w * 0.15 + hl.lean * 0.35, 128 - hl.h * 0.58, hl.x + hl.lean, 128 - hl.h);
            ctx.quadraticCurveTo(hl.x + hl.w * 0.25 + hl.lean * 0.38, 128 - hl.h * 0.55, hl.x + hl.w * 0.5, 128);
            ctx.closePath();
            ctx.fill();
          }
          texRumput = new THREE.CanvasTexture(cv);
          // Biarkan LinearEncoding default r128 agar tidak double-gamma menjadi hitam pekat!
          texRumput.needsUpdate = true;
        }
      }

      // 2. Geometri 3 bidang silang 60° (bertekstur melengkung, tinggi 0.62m lebar 0.78m -> lembut dari segala arah!)
      const pArr = [], uArr = [];
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3;
        const c = Math.cos(ang), s = Math.sin(ang);
        const hw = 0.42, h = 0.62;
        // 2 segmen vertikal agar ujung atas melengkung saat tertiup angin!
        const y0 = 0, y1 = h * 0.52, y2 = h;
        const b = [
          [-hw * c, y0, -hw * s, 0, 0], [hw * c, y0, hw * s, 1, 0],
          [-hw * c, y1, -hw * s, 0, 0.52], [hw * c, y1, hw * s, 1, 0.52],
          [-hw * c, y2, -hw * s, 0, 1], [hw * c, y2, hw * s, 1, 1]
        ];
        // segmen bawah
        pArr.push(b[0][0], b[0][1], b[0][2], b[1][0], b[1][1], b[1][2], b[2][0], b[2][1], b[2][2]);
        uArr.push(b[0][3], b[0][4], b[1][3], b[1][4], b[2][3], b[2][4]);
        pArr.push(b[2][0], b[2][1], b[2][2], b[1][0], b[1][1], b[1][2], b[3][0], b[3][1], b[3][2]);
        uArr.push(b[2][3], b[2][4], b[1][3], b[1][4], b[3][3], b[3][4]);
        // segmen atas
        pArr.push(b[2][0], b[2][1], b[2][2], b[3][0], b[3][1], b[3][2], b[4][0], b[4][1], b[4][2]);
        uArr.push(b[2][3], b[2][4], b[3][3], b[3][4], b[4][3], b[4][4]);
        pArr.push(b[4][0], b[4][1], b[4][2], b[3][0], b[3][1], b[3][2], b[5][0], b[5][1], b[5][2]);
        uArr.push(b[4][3], b[4][4], b[3][3], b[3][4], b[5][3], b[5][4]);
      }
      const geoRumput = new THREE.BufferGeometry();
      geoRumput.setAttribute('position', new THREE.Float32BufferAttribute(pArr, 3));
      geoRumput.setAttribute('uv', new THREE.Float32BufferAttribute(uArr, 2));

      // Gunakan MeshBasicMaterial + color tint fase waktu native (NO flipped backface black normals!) + shader angin GLSL
      uniformRumput = {
        uTime: { value: 0 },
        uWindAmp: { value: 0.16 }
      };
      const matRumput3D = new THREE.MeshBasicMaterial({
        map: texRumput || null,
        color: 0xffffff,
        alphaTest: texRumput ? 0.36 : 0,
        side: THREE.DoubleSide
      });
      if (typeof matRumput3D.onBeforeCompile === 'function') {
        matRumput3D.userData = { uniformRumput };
        matRumput3D.onBeforeCompile = (shader) => {
          shader.uniforms.uTime = uniformRumput.uTime;
          shader.uniforms.uWindAmp = uniformRumput.uWindAmp;
          shader.vertexShader = 'uniform float uTime;\nuniform float uWindAmp;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float bend = clamp(position.y / 0.62, 0.0, 1.0);
            bend = bend * bend;
            float wFase = uTime * 2.1;
            #ifdef USE_INSTANCING
              wFase += instanceMatrix[3][0] * 0.21 + instanceMatrix[3][2] * 0.17;
            #endif
            float gust = sin(wFase) * 0.68 + sin(wFase * 1.9 + 1.4) * 0.32;
            transformed.x += gust * uWindAmp * bend;
            transformed.z += cos(wFase * 0.85) * uWindAmp * 0.55 * bend;`
          );
        };
      }

      const jmlR = 3800;
      instRumput3D = new THREE.InstancedMesh(geoRumput, matRumput3D, jmlR);
      const dummyR = new THREE.Object3D();
      const cVar = new THREE.Color();
      let seedR = 918273;
      const rndR = () => (seedR = (seedR * 16807) % 2147483647) / 2147483647;
      const arah8 = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]
      ];
      let terpasang = 0;
      for (let i = 0; i < 26000 && terpasang < jmlR; i++) {
        const angR = rndR() * Math.PI * 2;
        const radR = 10 + Math.pow(rndR(), 0.78) * 265;
        const gx = Math.cos(angR) * radR;
        const gz = Math.sin(angR) * radR;
        if (Math.abs(gx) > 365 || Math.abs(gz) > 365) continue;
        const skR = 0.72 + rndR() * 0.90;
        const skY = skR * (0.72 + rndR() * 0.58);
        const rFoot = 0.42 * skR * 1.12;
        const diLahanBgn = (typeof LOKASI_PETA !== 'undefined') && LOKASI_PETA.some(L => L.r > 0 && Math.abs(gx - L.x) < L.r + rFoot + 1.5 && Math.abs(gz - L.z) < L.r + rFoot + 1.5);
        if (diLahanBgn) continue;
        // Ambil tinggi tepat pada segitiga jaring terrain ter-render (bukan fungsi analitik di luar simpul!)
        const gh = ambilTinggiMesh(gx, gz);
        if (gh < mukaAir + 1.15 || gh > 16.5) continue;
        // Pastikan radius tepi rumpun aman jauh dari bibir air sungai/danau/pantai (anti-menggantung di atas air!)
        const rAir = Math.max(1.85, rFoot + 1.25);
        let dekatAir = false;
        for (let k = 0; k < 8; k++) {
          const ax = gx + arah8[k][0] * rAir;
          const az = gz + arah8[k][1] * rAir;
          if (ambilTinggiMesh(ax, az) < mukaAir + 0.55) { dekatAir = true; break; }
        }
        if (dekatAir) continue;
        // Cek jalan di tengah + 4 sisi agar rumput tidak menembus tepi aspal/selokan
        if (typeof tinggiDiJalan === 'function') {
          let diJalan = tinggiDiJalan(gx, gz, fungsiTinggi) !== null;
          if (!diJalan) {
            const rJln = rFoot + 0.5;
            for (let k = 0; k < 4; k++) {
              if (tinggiDiJalan(gx + arah8[k][0] * rJln, gz + arah8[k][1] * rJln, fungsiTinggi) !== null) {
                diJalan = true; break;
              }
            }
          }
          if (diJalan) continue;
        }
        // Cek tinggi terendah & tertinggi di 8 titik tapak kaki rumpun -> anti-melayang di lereng & punggung bukit!
        let hMin = gh, hMax = gh;
        for (let k = 0; k < 8; k++) {
          const hk = ambilTinggiMesh(gx + arah8[k][0] * rFoot, gz + arah8[k][1] * rFoot);
          if (hk < hMin) hMin = hk;
          if (hk > hMax) hMax = hk;
        }
        const selisih = hMax - hMin;
        const tinggiTuft = 0.62 * skY;
        const batasSelisih = Math.min(0.46, tinggiTuft * 0.58);
        if (selisih > batasSelisih) continue;
        // Hindari puncak punggungan tajam tempat tepi segitiga turun di kedua sisi
        if (gh - (hMin + hMax) * 0.5 > 0.14) continue;
        // Tanam alas rumpun 7cm di bawah titik TERENDAH tapak agar tidak pernah ada celah udara di sisi mana pun
        dummyR.position.set(gx, hMin - 0.07, gz);
        dummyR.rotation.set(0, rndR() * Math.PI * 2, (rndR() - 0.5) * 0.08);
        dummyR.scale.set(skR, skY, skR);
        dummyR.updateMatrix();
        instRumput3D.setMatrixAt(terpasang, dummyR.matrix);
        const varTone = 0.80 + rndR() * 0.36;
        cVar.setRGB(0.88 * varTone, 0.98 * varTone, 0.76 * varTone);
        instRumput3D.setColorAt(terpasang, cVar);
        terpasang++;
      }
      instRumput3D.count = terpasang;
      if (instRumput3D.instanceMatrix) instRumput3D.instanceMatrix.needsUpdate = true;
      if (instRumput3D.instanceColor) instRumput3D.instanceColor.needsUpdate = true;
      instRumput3D.frustumCulled = false;
      instRumput3D.userData = { adalahFoliageRumput: true, abaikanPBR: true, uniformRumput };
      grup.add(instRumput3D);
    } catch (_) {
      instRumput3D = null;
    }
  }

  const lebarLaut = ATURAN_TERRAIN.lebarSamudra || 3400;
  // Dasar samudra luas seragam di -5.6m agar tidak muncul bayangan tepi kotak meshTanah/meshPulauTpa di bawah air!
  const geoDasarLaut = new THREE.PlaneGeometry(lebarLaut, lebarLaut);
  geoDasarLaut.rotateX(-Math.PI / 2);
  const matDasarLaut = new THREE.MeshBasicMaterial({ color: 0x164e63 });
  const meshDasarLaut = new THREE.Mesh(geoDasarLaut, matDasarLaut);
  meshDasarLaut.position.set(140, -5.62, 0);
  meshDasarLaut.userData = { adalahDasarLaut: true, abaikanPBR: true };
  grup.add(meshDasarLaut);

  // 2 pulau karang organik kecil di lepas pantai barat & selatan agar peta terlihat seperti kepulauan alami
  const pulauKecil = [
    { x: -495, z: -135, rx: 46, rz: 34, h: 14 },
    { x: -460, z: 215, rx: 38, rz: 28, h: 10 },
    { x: 465, z: -225, rx: 42, rz: 30, h: 12 }
  ];
  for (let ip = 0; ip < pulauKecil.length; ip++) {
    const pk = pulauKecil[ip];
    const gk = new THREE.PlaneGeometry(pk.rx * 2.8, pk.rz * 2.8, 22, 22);
    gk.rotateX(-Math.PI / 2);
    const pkp = gk.attributes.position;
    const wk = [];
    for (let i = 0; i < pkp.count; i++) {
      const lx = pkp.getX(i), lz = pkp.getZ(i);
      const angK = Math.atan2(lz, lx);
      const riakK = 0.1 * Math.sin(angK * 3 + ip * 1.9) + 0.06 * Math.cos(angK * 5 - ip);
      const dk = Math.hypot(lx / pk.rx, lz / pk.rz) - riakK;
      const mk = 1 - halusTerrain((dk - 0.15) / 0.95);
      const hk = -5.6 + (pk.h + 5.6) * Math.pow(mk, 1.35);
      pkp.setY(i, hk);
      c.setHex(ambilWarnaTerrain(pk.x + lx, pk.z + lz, hk, { mukaAir, kolam: opsi.kolam }));
      wk.push(c.r, c.g, c.b);
    }
    gk.setAttribute('color', new THREE.Float32BufferAttribute(wk, 3));
    gk.computeVertexNormals();
    const mp = new THREE.Mesh(gk, matTanah);
    mp.position.set(pk.x, 0, pk.z);
    mp.userData = { adalahPulauHias: true };
    grup.add(mp);
  }

  const airSeg = (typeof buatMaterialWaterShader === 'function' && typeof THREE.ShaderMaterial === 'function') ? 80 : 1;
  const air = new THREE.PlaneGeometry(lebarLaut, lebarLaut, airSeg, airSeg);
  air.rotateX(-Math.PI / 2);
  const matAir = (typeof buatMaterialWaterShader === 'function')
    ? buatMaterialWaterShader(THREE, { waveAmp: 0.78 })
    : new THREE.MeshLambertMaterial({ color: 0x3f8fc4, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const meshAir = new THREE.Mesh(air, matAir);
  meshAir.position.set(140, mukaAir, 0);
  meshAir.userData = { adalahPermukaanAir: true, punyaWaterShader: Boolean(matAir && matAir.userData && matAir.userData.adalahWaterShader) };
  grup.add(meshAir);

  return { meshTanah, meshPulauTpa, meshAir, instRumput3D, uniformRumput };
}

