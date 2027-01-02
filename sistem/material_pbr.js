// ============================================================================
// SISTEM PBR MATERIALS & TEKSTUR PROSEDURAL (sistem/material_pbr.js)
// Mengimplementasikan aturan folder "3D-artist-animator":
// - Procedural Noise deterministik (Hash, Perlin/Value Gradient, Worley/Voronoi,
//   fBm multi-oktaf, & Domain Warping) tanpa gambar eksternal!
// - Normal Mapping (turunan Sobel dari heightmap prosedural), Roughness Map,
//   Bump/Height Map, & variasi warna mikro agar tidak ada permukaan polos 1 warna.
// - Caching WeakMap per instance THREE (hemat RAM & zero alokasi berulang).
// - Tier-aware: otomatis ringan pada preset Performa (Smartphone WebGL).
// ============================================================================

const ATURAN_MATERIAL_PBR = {
  ukuranTekstur: 256,
  aktifPadaTier: { ultra: true, tinggi: true, seimbang: true, performa: false }, // performa: tanpa peta, roughness/metalness/env tetap
  preset: {
    // envIntensity & variasiRough dinaikkan (audit v136: PBR belum terbaca):
    // env lama 0,2-0,4 membuat refleksi IBL tak terlihat; roughnessMap lama
    // bernilai ~roughness sehingga efektif roughness^2 dan variasinya
    // terkompresi. Kini peta = pengali di sekitar 1 (lihat buatTeksturPBR).
    rumput: { roughness: 0.82, tileDunia: 24, metalness: 0.0, normalScale: 0.85, repeat: 28, bumpScale: 0.09, kontrasWarna: 0.30, envIntensity: 0.28, variasiRough: 0.35 },
    aspal:  { roughness: 0.58, tileDunia: 10, metalness: 0.04, normalScale: 1.05, repeat: 12, bumpScale: 0.08, kontrasWarna: 0.34, envIntensity: 0.42, variasiRough: 0.55 },
    beton:  { roughness: 0.62, tileDunia: 6, metalness: 0.04, normalScale: 0.65, repeat: 3,  bumpScale: 0.06, kontrasWarna: 0.26, envIntensity: 0.38, variasiRough: 0.50 },
    bata:   { roughness: 0.72, tileDunia: 3, metalness: 0.0, normalScale: 0.90, repeat: 4,  bumpScale: 0.08, kontrasWarna: 0.30, envIntensity: 0.35, variasiRough: 0.40 },
    genteng:{ roughness: 0.45, tileDunia: 4, metalness: 0.05, normalScale: 0.95, repeat: 5,  bumpScale: 0.08, kontrasWarna: 0.28, envIntensity: 0.50, variasiRough: 0.42 },
    tanah:  { roughness: 0.90, tileDunia: 14, metalness: 0.0, normalScale: 0.95, repeat: 10, bumpScale: 0.10, kontrasWarna: 0.34, envIntensity: 0.22, variasiRough: 0.30 },
    kayu:   { roughness: 0.55, tileDunia: 3, metalness: 0.0, normalScale: 0.58, repeat: 2,  bumpScale: 0.05, kontrasWarna: 0.24, envIntensity: 0.40, variasiRough: 0.45 },
    logam:  { roughness: 0.30, tileDunia: 3, metalness: 0.90, normalScale: 0.38, repeat: 2,  bumpScale: 0.02, kontrasWarna: 0.16, envIntensity: 1.60, variasiRough: 0.32 },
    kulit:  { roughness: 0.85, tileDunia: 2, metalness: 0.0, normalScale: 0.85, repeat: 3,  bumpScale: 0.09, kontrasWarna: 0.28, envIntensity: 0.40, variasiRough: 0.30 },
    // Kaca dielektrik: metalness 0 + Physical clearcoat/reflectivity/ior
    // -> fresnel env reflection terbaca di sudut miring (bukan logam biru).
    kaca:   { roughness: 0.05, metalness: 0.0, normalScale: 0.08, repeat: 2,  bumpScale: 0.01, kontrasWarna: 0.06, envIntensity: 2.40, variasiRough: 0.08, fisik: true, clearcoat: 1.0, clearcoatRoughness: 0.03, reflectivity: 1.0, ior: 1.50, specularIntensity: 1.0 },
    // Cat mobil: base metalik flake + clearcoat bening mengkilap di atasnya.
    cat_mobil: { roughness: 0.34, metalness: 0.35, normalScale: 0.03, repeat: 1, bumpScale: 0.005, kontrasWarna: 0.01, envIntensity: 1.50, variasiRough: 0.20, fisik: true, clearcoat: 1.0, clearcoatRoughness: 0.06, reflectivity: 0.9, ior: 1.46, specularIntensity: 1.0 },
    plastik:{ roughness: 0.40, tileDunia: 2, metalness: 0.0, normalScale: 0.18, repeat: 2,  bumpScale: 0.02, kontrasWarna: 0.14, envIntensity: 0.50, variasiRough: 0.30 },
    kain:   { roughness: 0.88, tileDunia: 2, metalness: 0.0, normalScale: 0.55, repeat: 6,  bumpScale: 0.05, kontrasWarna: 0.22, envIntensity: 0.35, variasiRough: 0.25 },
    keramik:{ roughness: 0.20, tileDunia: 3, metalness: 0.05, normalScale: 0.35, repeat: 4,  bumpScale: 0.03, kontrasWarna: 0.14, envIntensity: 1.10, variasiRough: 0.30, fisik: true, clearcoat: 0.65, clearcoatRoughness: 0.10, reflectivity: 0.8, ior: 1.46, specularIntensity: 0.9 },
    karet:  { roughness: 0.85, tileDunia: 2, metalness: 0.0, normalScale: 0.45, repeat: 3, bumpScale: 0.04, kontrasWarna: 0.20, envIntensity: 0.40, variasiRough: 0.28 },
    daun:   { roughness: 0.55, tileDunia: 3, metalness: 0.0, normalScale: 0.48, repeat: 2,  bumpScale: 0.04, kontrasWarna: 0.24, envIntensity: 0.50, variasiRough: 0.35 }
  }
};

// ============================================================================
// TOON SHADER DUNIA (hewan & bangunan)
// Jack: shader karakter & hewan toon seperti tukang cuanki. Bangunan/objek/
// kendaraan/dunia kini PBR menyeluruh (2027-01-02). Tangga gradien yang sama
// persis dengan karakter: 3 tingkat terang [150,215,255], warna dasar apa
// adanya (tidak digeser), bentuk tidak diubah. Material toon tidak disentuh
// tingkatkanMaterialPBRDunia (hanya mengonversi MeshLambertMaterial), jadi
// hewan yang dibuat lewat helper ini tetap toon; bangunan toonDunia
// dikonversi PBR oleh tingkatkanMaterialPBRDunia di peta besar.
// Outline BackSide per-mesh seperti karakter TIDAK ditambahkan ke bangunan:
// ribuan mesh bangunan akan menggandakan draw call dan menjatuhkan FPS.
// ============================================================================
const _cacheTanggaToonDunia = new WeakMap();
function _tanggaToonDunia(THREE) {
  if (!THREE || typeof THREE.DataTexture !== 'function') return null;
  let t = _cacheTanggaToonDunia.get(THREE);
  if (t) return t;
  t = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.LuminanceFormat);
  if (THREE.NearestFilter !== undefined) t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  _cacheTanggaToonDunia.set(THREE, t);
  return t;
}

function buatMaterialToon(THREE, opsi = {}) {
  const opt = {};
  for (const k of ['color', 'map', 'vertexColors', 'emissive', 'emissiveIntensity',
    'transparent', 'opacity', 'side', 'alphaTest', 'depthWrite', 'depthTest',
    'emissiveMap', 'alphaMap', 'blending', 'visible',
    'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits']) {
    if (opsi[k] !== undefined) opt[k] = opsi[k];
  }
  let mat;
  if (THREE && typeof THREE.MeshToonMaterial === 'function') {
    const tangga = _tanggaToonDunia(THREE);
    if (tangga) opt.gradientMap = tangga;
    mat = new THREE.MeshToonMaterial(opt);
  } else if (THREE && typeof THREE.MeshLambertMaterial === 'function') {
    mat = new THREE.MeshLambertMaterial(opt);
  } else {
    return null;
  }
  mat.userData = Object.assign({}, opsi.userData, { toonDunia: true });
  return mat;
}

function _hash2DNoise(ix, iy, seed = 1337) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  n = (n ^ (n >> 16)) >>> 0;
  return n / 4294967295;
}

function _fadeNoise(t) {
  return t * t * (3 - 2 * t);
}

// Tileable Value Noise agar tekstur repeat mulus tanpa seam!
function valueNoiseTile2D(x, y, periode = 8, seed = 1337) {
  const ix0 = Math.floor(x);
  const iy0 = Math.floor(y);
  const fx = _fadeNoise(x - ix0);
  const fy = _fadeNoise(y - iy0);
  const px0 = ((ix0 % periode) + periode) % periode;
  const py0 = ((iy0 % periode) + periode) % periode;
  const px1 = (px0 + 1) % periode;
  const py1 = (py0 + 1) % periode;
  const a = _hash2DNoise(px0, py0, seed);
  const b = _hash2DNoise(px1, py0, seed);
  const c = _hash2DNoise(px0, py1, seed);
  const d = _hash2DNoise(px1, py1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function fBmTile2D(u, v, frekuensiDasar = 6, oktaf = 4, seed = 1337) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = frekuensiDasar;
  for (let i = 0; i < oktaf; i++) {
    sum += valueNoiseTile2D(u * freq, v * freq, freq, seed + i * 97) * amp;
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0.5;
}

// Tileable Worley / Cellular noise untuk retakan, pori batu, & sel organik
function worleyTile2D(u, v, sel = 6, seed = 4099) {
  const gx = u * sel;
  const gy = v * sel;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let minD = 9.0;
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      const cx = ix + ox;
      const cy = iy + oy;
      const px = ((cx % sel) + sel) % sel;
      const py = ((cy % sel) + sel) % sel;
      const fx = cx + _hash2DNoise(px, py, seed);
      const fy = cy + _hash2DNoise(px, py, seed + 53);
      const d = Math.hypot(gx - fx, gy - fy);
      if (d < minD) minD = d;
    }
  }
  return Math.min(1, minD);
}

function domainWarpFbm2D(u, v, frekuensi = 4, seed = 701) {
  const wx = fBmTile2D(u, v, frekuensi, 3, seed) - 0.5;
  const wy = fBmTile2D(u, v, frekuensi, 3, seed + 211) - 0.5;
  return fBmTile2D(u + wx * 0.18, v + wy * 0.18, frekuensi, 4, seed + 419);
}

function hitungHeightProsedural(jenis, u, v) {
  switch (jenis) {
    case 'rumput': {
      const makro = fBmTile2D(u, v, 5, 4, 11);
      const helai = fBmTile2D(u, v, 18, 2, 37);
      const sel = 1.0 - worleyTile2D(u, v, 10, 73);
      return Math.max(0, Math.min(1, makro * 0.52 + helai * 0.30 + sel * 0.18));
    }
    case 'aspal': {
      const batu = fBmTile2D(u, v, 32, 3, 101);
      const agregat = valueNoiseTile2D(u * 48, v * 48, 48, 131);
      const retak = worleyTile2D(u, v, 4, 193);
      const garisRetak = retak < 0.055 ? 0.22 : 1.0;
      const noda = fBmTile2D(u, v, 4, 3, 211);
      return Math.max(0, Math.min(1, (batu * 0.48 + agregat * 0.24 + noda * 0.28) * garisRetak));
    }
    case 'kayu': {
      const warp = domainWarpFbm2D(u, v, 2, 313);
      const serat = 0.5 + 0.5 * Math.sin((v * 14 + warp * 1.4) * Math.PI * 2);
      const celahPapan = Math.abs((v * 4) % 1 - 0.5) > 0.47 ? 0.35 : 1.0;
      const mikro = fBmTile2D(u, v, 14, 2, 389);
      return Math.max(0, Math.min(1, (serat * 0.38 + mikro * 0.62) * celahPapan));
    }
    case 'logam': {
      const gores = valueNoiseTile2D(u * 4, v * 48, 48, 503);
      const makro = fBmTile2D(u, v, 6, 2, 541);
      return Math.max(0, Math.min(1, gores * 0.78 + makro * 0.22));
    }
    case 'kulit': {
      const alur = 0.5 + 0.5 * Math.sin((u * 14 + fBmTile2D(u, v, 4, 3, 607) * 2.2) * Math.PI * 2);
      const retak = worleyTile2D(u, v, 8, 659);
      return Math.max(0, Math.min(1, alur * 0.6 + retak * 0.4));
    }
    case 'daun': {
      const sel = 1.0 - worleyTile2D(u, v, 12, 719);
      const vena = fBmTile2D(u, v, 8, 3, 761);
      return Math.max(0, Math.min(1, sel * 0.55 + vena * 0.45));
    }
    case 'bata': {
      const baris = Math.floor(v * 6);
      const geser = (baris % 2) * 0.5;
      const fx = Math.abs(((u * 3 + geser) % 1) - 0.5), fy = Math.abs((v * 6 % 1) - 0.5);
      const nat = (fx > 0.46 || fy > 0.42) ? 0.30 : 1.0;
      return Math.max(0, Math.min(1, (0.72 + fBmTile2D(u, v, 16, 2, 863) * 0.28) * nat));
    }
    case 'genteng': {
      const baris = Math.floor(v * 6);
      const geser = (baris % 2) * 0.5;
      const lengkung = 0.5 + 0.5 * Math.sin(((u * 6 + geser) % 1) * Math.PI);
      const tumpang = Math.abs((v * 6 % 1) - 0.5) > 0.44 ? 0.45 : 1.0;
      return Math.max(0, Math.min(1, (0.45 + lengkung * 0.45 + fBmTile2D(u, v, 12, 2, 877) * 0.10) * tumpang));
    }
    case 'keramik': {
      const fx = Math.abs((u * 4 % 1) - 0.5), fy = Math.abs((v * 4 % 1) - 0.5);
      const nat = (fx > 0.47 || fy > 0.47) ? 0.35 : 1.0;
      return Math.max(0, Math.min(1, (0.88 + fBmTile2D(u, v, 10, 2, 887) * 0.12) * nat));
    }
    case 'kain': {
      const anyam = 0.5 + 0.25 * Math.sin(u * Math.PI * 2 * 24) + 0.25 * Math.sin(v * Math.PI * 2 * 24);
      return Math.max(0, Math.min(1, anyam * 0.7 + fBmTile2D(u, v, 8, 2, 897) * 0.3));
    }
    case 'tanah': {
      const gumpal = 1.0 - worleyTile2D(u, v, 9, 907);
      return Math.max(0, Math.min(1, fBmTile2D(u, v, 7, 4, 911) * 0.55 + gumpal * 0.45));
    }
    case 'plastik':
    case 'karet': {
      return Math.max(0, Math.min(1, 0.55 + fBmTile2D(u, v, 24, 2, 929) * 0.45));
    }
    case 'beton':
    default: {
      const plester = fBmTile2D(u, v, 8, 4, 809);
      const pori = worleyTile2D(u, v, 16, 853);
      const panelH = Math.abs((v * 2) % 1 - 0.5) > 0.485 ? 0.62 : 1.0;
      const panelV = Math.abs((u * 2) % 1 - 0.5) > 0.488 ? 0.72 : 1.0;
      return Math.max(0, Math.min(1, (plester * 0.70 + (1 - pori) * 0.30) * Math.min(panelH, panelV)));
    }
  }
}

const _cacheTeksturPBR = new WeakMap();
const _cacheMaterialPBR = new WeakMap();

function _ambilPetaCache(wm, kunciObj) {
  let m = wm.get(kunciObj);
  if (!m) {
    m = new Map();
    wm.set(kunciObj, m);
  }
  return m;
}

// Bangun pasangan tekstur PBR prosedural: height (bump), normal (Sobel), roughness, & detail AO
function buatTeksturPBRProsedural(THREE, jenis = 'beton', opsi = {}) {
  const cfg = ATURAN_MATERIAL_PBR.preset[jenis] || ATURAN_MATERIAL_PBR.preset.beton;
  const uk = opsi.ukuran || ATURAN_MATERIAL_PBR.ukuranTekstur;
  const repeat = opsi.repeat || cfg.repeat;
  const kunci = `${jenis}_${uk}_${repeat}`;
  const cache = _ambilPetaCache(_cacheTeksturPBR, THREE);
  if (cache.has(kunci)) return cache.get(kunci);

  const height = new Float32Array(uk * uk);
  for (let y = 0; y < uk; y++) {
    const v = y / uk;
    for (let x = 0; x < uk; x++) {
      height[y * uk + x] = hitungHeightProsedural(jenis, x / uk, v);
    }
  }

  // Konversi heightmap -> Normal Map tangent-space + Roughness Map + Bump Map
  const buatTexData = (dataRGBA, apakahSrgb = false) => {
    if (typeof THREE.DataTexture !== 'function') return null;
    try {
      const fmt = THREE.RGBAFormat !== undefined ? THREE.RGBAFormat : 1023;
      const typ = THREE.UnsignedByteType !== undefined ? THREE.UnsignedByteType : 1009;
      const tex = new THREE.DataTexture(dataRGBA, uk, uk, fmt, typ);
      if (!tex) return null;
      if (THREE.RepeatWrapping !== undefined) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
      }
      if (tex.repeat && typeof tex.repeat.set === 'function') tex.repeat.set(repeat, repeat);
      if (THREE.LinearFilter !== undefined) {
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter !== undefined ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      }
      if (apakahSrgb && THREE.sRGBEncoding !== undefined && 'encoding' in tex) tex.encoding = THREE.sRGBEncoding;
      if (typeof tex.generateMipmaps === 'boolean') tex.generateMipmaps = true;
      tex.needsUpdate = true;
      return tex;
    } catch (_) {
      return null;
    }
  };

  const dataNormal = new Uint8Array(uk * uk * 4);
  const dataRough = new Uint8Array(uk * uk * 4);
  const dataBump = new Uint8Array(uk * uk * 4);
  const dataAlbedoDetail = new Uint8Array(uk * uk * 4);
  // Audit v137: slope lama 4,2 menghasilkan normal nyaris datar
  // (deviasi rata-rata beton 8,3/255 -> slope efektif 0,04 setelah
  // normalScale shader) sehingga normal map tak terbaca di render.
  const kekuatanSlope = (cfg.normalScale || 0.55) * 15.0;

  for (let y = 0; y < uk; y++) {
    const ym = (y - 1 + uk) % uk;
    const yp = (y + 1) % uk;
    for (let x = 0; x < uk; x++) {
      const xm = (x - 1 + uk) % uk;
      const xp = (x + 1) % uk;
      const h = height[y * uk + x];
      // Gradient Sobel melingkar (seamless tiling!)
      const gx = (height[y * uk + xp] - height[y * uk + xm]) * kekuatanSlope;
      const gy = (height[yp * uk + x] - height[ym * uk + x]) * kekuatanSlope;
      let nx = -gx, ny = -gy, nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1.0;
      nx /= len; ny /= len; nz /= len;

      const idx = (y * uk + x) * 4;
      dataNormal[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dataNormal[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dataNormal[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dataNormal[idx + 3] = 255;

      // Roughness map = PENGALI scalar roughness (Three: roughness *
      // roughnessMap.g). Nilai absolut efektif dipusatkan di cfg.roughness
      // dengan ayunan +-variasiRough/2 yang terbaca (aspal/beton/kayu
      // belang kasar-licin), bukan roughness^2 terkompresi seperti dulu.
      let rEfektif = cfg.roughness + ((jenis === 'genteng' ? 0.80 : 0.35) - h) * (cfg.variasiRough || 0.35) * 1.6; // pusat height per jenis, ayunan diperkuat agar terbaca
      if (jenis === 'aspal') {
        const genangan = fBmTile2D(x / uk, y / uk, 3, 2, 919);
        if (genangan > 0.60) rEfektif = Math.max(0.16, rEfektif - (genangan - 0.60) * 1.60); // genangan licin memantulkan env
      }
      rEfektif = Math.max(0.04, Math.min(1.0, rEfektif));
      // Scalar material = puncak (cfg+variasi/2) karena pengali peta
      // tidak bisa >1 (byte); peta membawa nilai di bawah puncak.
      const rPuncak = Math.min(1, cfg.roughness + (cfg.variasiRough || 0.35) / 2);
      const rByte = Math.max(10, Math.min(255, Math.round((rEfektif / rPuncak) * 255)));
      dataRough[idx] = rByte;
      dataRough[idx + 1] = rByte;
      dataRough[idx + 2] = rByte;
      dataRough[idx + 3] = 255;

      const bByte = Math.round(h * 255);
      dataBump[idx] = bByte;
      dataBump[idx + 1] = bByte;
      dataBump[idx + 2] = bByte;
      dataBump[idx + 3] = 255;

      // Detail modulasi albedo (AO celah, panel beton & butiran aspal terasa nyata tanpa mematikan warna dasar!)
      const kw = cfg.kontrasWarna || 0.16;
      const mod = 1.0 + (h - 0.35) * kw * 4.0; // AO celah lebih dalam (v143 washout)
      const aByte = Math.max(64, Math.min(255, Math.round(mod * 224))); // basis tidak putih polos
      dataAlbedoDetail[idx] = aByte;
      dataAlbedoDetail[idx + 1] = aByte;
      dataAlbedoDetail[idx + 2] = aByte;
      dataAlbedoDetail[idx + 3] = 255;
    }
  }

  const paket = {
    jenis,
    ukuran: uk,
    repeat,
    normalMap: buatTexData(dataNormal, false),
    roughnessMap: buatTexData(dataRough, false),
    bumpMap: buatTexData(dataBump, false),
    detailMap: buatTexData(dataAlbedoDetail, true)
  };
  cache.set(kunci, paket);
  return paket;
}

function buatMaterialPBRProsedural(THREE, jenis = 'beton', opsi = {}) {
  // PBR MENYELURUH (Jack 2027-01-02: "PBR material nya belum menyeluruh"):
  // permukaan dunia/bangunan/objek/kendaraan = MeshStandardMaterial nyata
  // (roughness/metalness + normal/roughness/bump prosedural + envMap IBL).
  // Toon yang diminta Jack dipertahankan untuk karakter & hewan: pemanggil
  // karakter memakai buatMaterialToon / opsi.toon, dan traversal dunia
  // tidak menyentuh subtree karakter/hewan.
  const cfg = ATURAN_MATERIAL_PBR.preset[jenis] || ATURAN_MATERIAL_PBR.preset.beton;
  if (opsi.toon || !THREE || typeof THREE.MeshStandardMaterial !== 'function') {
    const matT = buatMaterialToon(THREE, {
      color: opsi.color !== undefined ? opsi.color : 0xffffff,
      vertexColors: Boolean(opsi.vertexColors), side: opsi.side,
      transparent: opsi.transparent, opacity: opsi.opacity, map: opsi.map
    });
    if (matT) matT.userData = Object.assign({}, matT.userData, { jenisPBR: jenis, modePBR: 'toon_karakter' });
    return matT;
  }
  const pakaiPeta = opsi.pakaiPeta !== false && opsi.preset !== 'performa' &&
    ATURAN_MATERIAL_PBR.aktifPadaTier[opsi.preset || 'seimbang'] !== false;
  const paket = pakaiPeta ? buatTeksturPBRProsedural(THREE, jenis, { repeat: opsi.repeat }) : null;
  const opt = {
    color: opsi.color !== undefined ? opsi.color : 0xffffff,
    roughness: opsi.roughness !== undefined ? opsi.roughness : cfg.roughness,
    metalness: opsi.metalness !== undefined ? opsi.metalness : cfg.metalness,
    envMapIntensity: opsi.envMapIntensity !== undefined ? opsi.envMapIntensity : cfg.envIntensity,
    vertexColors: Boolean(opsi.vertexColors),
    flatShading: Boolean(opsi.flatShading)
  };
  for (const k of ['map', 'emissive', 'emissiveIntensity', 'emissiveMap', 'alphaMap',
    'transparent', 'opacity', 'side', 'alphaTest', 'depthWrite', 'depthTest',
    'blending', 'visible', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits']) {
    if (opsi[k] !== undefined) opt[k] = opsi[k];
  }
  if (paket) {
    if (paket.normalMap) { opt.normalMap = paket.normalMap; opt.normalScale = _skalaNormal(THREE, cfg.normalScale); }
    if (paket.roughnessMap) {
      opt.roughnessMap = paket.roughnessMap;
      if (opsi.roughness === undefined) opt.roughness = Math.min(1, cfg.roughness + (cfg.variasiRough || 0.35) / 2);
    }
    if (paket.bumpMap) { opt.bumpMap = paket.bumpMap; opt.bumpScale = cfg.bumpScale * 3; } // bumpScale r128 turunan layar: nilai lama tak terasa
    // detailMap hanya bila tidak ada map asli (signage/tekstur penulis utuh)
    if (!opt.map && opsi.pakaiDetailMap !== false && paket.detailMap) opt.map = paket.detailMap;
  }
  // Kaca/cat/keramik = MeshPhysicalMaterial: clearcoat + reflectivity +
  // ior memberi fresnel env reflection & lapisan bening yang terbaca;
  // bahan lain Standard (lebih murah di HP).
  let mat;
  if (cfg.fisik && typeof THREE.MeshPhysicalMaterial === 'function') {
    opt.clearcoat = opsi.clearcoat !== undefined ? opsi.clearcoat : cfg.clearcoat;
    opt.clearcoatRoughness = opsi.clearcoatRoughness !== undefined ? opsi.clearcoatRoughness : cfg.clearcoatRoughness;
    opt.reflectivity = cfg.reflectivity;
    opt.ior = cfg.ior;
    mat = new THREE.MeshPhysicalMaterial(opt);
  } else {
    mat = new THREE.MeshStandardMaterial(opt);
  }
  // Audit v137: warna hex penulis adalah sRGB, tetapi pipeline render
  // linear (RT linear + ACES di post). Tanpa konversi albedo terlalu
  // terang/desaturasi dan kontras antar bahan hilang. Konversi sekali.
  if (mat.color && typeof mat.color.convertSRGBToLinear === 'function') mat.color.convertSRGBToLinear();
  if (mat.emissive && typeof mat.emissive.convertSRGBToLinear === 'function') mat.emissive.convertSRGBToLinear();
  mat.userData = Object.assign({}, opsi.userData, {
    jenisPBR: jenis, modePBR: 'pbr_menyeluruh', envPBR: opt.envMapIntensity, pbrDitingkatkan: true,
    clearcoatPBR: cfg.fisik ? cfg.clearcoat : 0, warnaLinear: true,
    // UV dunia hanya bila tidak ada map asli penulis (signage utuh);
    // merge statis menghitung uv dari posisi dunia per meter.
    uvDuniaPerMeter: (!opsi.map && cfg.tileDunia) ? 1 / (cfg.tileDunia * (cfg.repeat || 1)) : 0
  });
  return mat;
}

function _skalaNormal(THREE, nilai) {
  if (THREE && typeof THREE.Vector2 === 'function') return new THREE.Vector2(nilai, nilai);
  return { x: nilai, y: nilai, set(x, y) { this.x = x; this.y = y; } };
}

// Helper penandaan eksplisit jenis material PBR pada aset/bangunan/properti
function tandaiMaterialPBR(mat, jenis) {
  if (!mat || !jenis) return mat;
  mat.userData = mat.userData || {};
  mat.userData.jenisPBR = jenis;
  return mat;
}

// Deteksi aman apakah node merupakan bagian karakter/NPC/hantu/hewan/outline agar
// karakter stylized tetap bersih (bebas tekstur serat kayu/beton pada wajah & kulit!).
function _adalahSubtreeKarakter(node) {
  if (!node) return false;
  const ud = node.userData;
  if (!ud) return false;
  if (ud.sendi || ud.wajah || ud.daftarOutline || ud.adalahKarakter || ud.infoKarakter || ud.roleId || ud.tipe === 'karakter' || ud.tipe === 'hewan' || ud.adalahHewan) {
    return true;
  }
  const nama = String(node.name || '') + ' ' + String(ud.tipe || '') + ' ' + String(ud.role || '');
  if (/karakter|hewan|anjing|kucing|capung|burung|ikan|kuda|sapi|kambing|ayam|bebek|npc/i.test(nama)) return true;
  return false;
}

// Deteksi konservatif jenis material PBR dari tag eksplisit / warna lingkungan saja.
// Dilarang menebak kulit/cokelat hangat menjadi 'kayu' secara buta, dan kendaraan tidak boleh jadi beton!
function _tebakJenisMaterialPBR(mesh, mat, dalamKendaraan = false) {
  if (!mat || mat.normalMap || mat.isShaderMaterial || mat.isMeshBasicMaterial) return null;
  if (mat.isMeshToonMaterial && !(mat.userData && mat.userData.toonDunia)) return null; // toon karakter/hewan utuh
  if (mat.transparent && (mat.opacity ?? 1) < 0.85) return null;
  if (mat.userData && mat.userData.jenisPBR) return mat.userData.jenisPBR;
  // Warna asli vertexColors ada di vertex, color putih hanya pengali:
  // hutan cemara/kamboja/kebun teh/terrain dulu ditebak 'beton' dari
  // putihnya dan berubah shader. Biarkan apa adanya (Lambert penulis).
  if (mat.vertexColors) return null;
  // LED/lampu/layar beremissive kuat bukan permukaan PBR: tekstur
  // beton/aspal pada LED kecil merusak pijarnya. Biarkan Lambert.
  const emHex = mat.emissive && typeof mat.emissive.getHex === 'function' ? mat.emissive.getHex() : 0;
  if (emHex && Math.max((emHex >> 16) & 255, (emHex >> 8) & 255, emHex & 255) >= 0x30 &&
      (mat.emissiveIntensity === undefined || mat.emissiveIntensity >= 0.5)) return null;
  const ud = mesh && mesh.userData;
  if (ud && (ud.adalahLangit || ud.tipeVfx || ud.adalahGeometriPohonRealistis || ud.adalahPermukaanAir)) return null;
  const hex = mat.color && typeof mat.color.getHex === 'function' ? mat.color.getHex() : null;
  if (hex === null) return null;
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const lum = (r * 0.299 + g * 0.587 + b * 0.114);
  if (dalamKendaraan) {
    // Cat bodi kendaraan: bersih mengkilap (BUKAN beton berpori!)
    if (lum < 60 && Math.abs(r - g) < 12 && Math.abs(g - b) < 12) return 'karet'; // ban/trim karet
    if (((mat.transparent && (mat.opacity ?? 1) < 0.9) || /kaca|jendela|windshield/i.test(String(mesh && mesh.name || ''))) && b > r + 18 && g > r + 8) return 'kaca';
    return 'cat_mobil';
  }
  if (r > 120 && r > g + 45 && g > b + 10 && lum < 165) return 'genteng'; // atap merah/oranye
  if (r > g + 35 && g > b + 18 && lum >= 70 && lum < 130) return 'bata';
  if (g > r + 20 && g > b + 14) return 'rumput';
  if (lum < 84 && Math.abs(r - g) < 14 && Math.abs(g - b) < 14) return 'aspal';
  // Kaca arsitektural teal/biru nyata (kecualikan beton abu-slate seperti #475569 / #64748b / #94a3b8!)
  if (b > r + 42 && g > r + 20 && lum > 55 && lum < 195) return 'kaca';
  if (lum > 188 && Math.abs(r - b) < 16) return 'beton';
  // Hanya kayu bangunan gelap/sedang jika bukan di dalam karakter (sudah dihentikan di rekursi)
  if (r > g + 22 && g > b + 14 && lum > 48 && lum < 130) return 'kayu';
  return 'beton';
}

function tingkatkanMaterialPBRDunia(THREE, root, opsi = {}) {
  // PBR MENYELURUH: permukaan dunia (bangunan, objek/properti, jalan,
  // terrain, vegetasi) menjadi MeshStandardMaterial. KENDARAAN BUKAN PBR:
  // Jack (screenshot v145) mobil putih bertekstur bata/beton dan motor
  // Cub merah/hijau/biru/kuning tercuci jadi pink karena grup kendaraan
  // tak bernama (deteksi lama hanya regex nama node) sehingga cat toon
  // kendaraan dikonversi detailMap beton/bata + env PBR. Kini subtree
  // kendaraan dideteksi dari userData.kendaraan/tipe dan catnya
  // dikembalikan polos toon (warna asli, tanpa peta prosedural/env).
  // dengan roughness/metalness per jenis bahan, normal/roughness/bump
  // prosedural, dan envMapIntensity untuk IBL scene.environment (PMREM
  // di lighting.js). Yang TIDAK disentuh (toon yang diminta Jack):
  // subtree karakter/NPC/hewan, langit, VFX, air, outline, penanda
  // abaikanPBR/abaikanToon, dan MeshBasicMaterial (sign/emissive/VFX).
  // Material identik berbagi instance (cache). Preset performa: tanpa
  // peta prosedural, roughness/metalness/env tetap (HP aman).
  if (!THREE || !root || typeof THREE.MeshStandardMaterial !== 'function') return { ditingkatkan: 0, unik: 0, perJenis: {} };
  const preset = opsi.preset || 'seimbang';
  const cacheMat = _ambilPetaCache(_cacheMaterialPBR, THREE);
  let ditingkatkan = 0, unik = 0;
  const perJenis = {};
  const catat = (jenis) => { perJenis[jenis] = (perJenis[jenis] || 0) + 1; };

  const kunciMaterial = (m, jenis) => {
    const hex = m.color && typeof m.color.getHex === 'function' ? m.color.getHex() : 0xffffff;
    const em = m.emissive && typeof m.emissive.getHex === 'function' ? m.emissive.getHex() : 0;
    return ['pbr', jenis, preset, hex, em, m.emissiveIntensity ?? 1, m.vertexColors ? 1 : 0,
      m.map ? (m.map.uuid || 'map') : '-', m.emissiveMap ? (m.emissiveMap.uuid || 'emap') : '-',
      m.alphaMap ? (m.alphaMap.uuid || 'amap') : '-', m.side || 0,
      m.transparent ? 1 : 0, m.opacity ?? 1, m.alphaTest || 0,
      m.depthWrite === false ? 0 : 1, m.depthTest === false ? 0 : 1,
      m.polygonOffset ? (m.polygonOffsetFactor || 0) + '/' + (m.polygonOffsetUnits || 0) : 'x',
      m.flatShading ? 1 : 0, m.blending ?? '-', m.visible === false ? 0 : 1,
      m.roughness ?? '-', m.metalness ?? '-'].join('_');
  };

  const telusur = (node, dalamKendaraan) => {
    if (!node) return;
    if (_adalahSubtreeKarakter(node)) return;
    const ud = node.userData;
    if (ud && (ud.adalahLangit || ud.tipeVfx || ud.adalahPermukaanAir || ud.abaikanPBR || ud.abaikanToon)) return;
    const namaNode = String(node.name || '') + ' ' + String((ud && (ud.tipe || ud.role)) || '');
    const kendaraan = dalamKendaraan ||
      !!(ud && (ud.kendaraan || ud.tipe === 'kendaraan' || ud.motorCub)) ||
      /kendaraan|mobil|truk|motor|bus|helikopter|pesawat|roket|perahu|kapal|ambulan|pemadam/i.test(namaNode);
    if (node.isMesh && !node.isSprite && node.material && !Array.isArray(node.material)) {
      const m = node.material;
      // Papan tanda canvas (Basic+map) digambar sRGB; tanpa encoding ia
      // terbaca linear lalu terangkat gamma -> latar pucat, teks washout.
      if (m.type === 'MeshBasicMaterial' && m.map && THREE.sRGBEncoding !== undefined &&
          m.map.encoding !== THREE.sRGBEncoding && !(m.userData && m.userData.abaikanSRGB)) {
        m.map.encoding = THREE.sRGBEncoding;
        m.map.needsUpdate = true;
        m.needsUpdate = true;
      }
      const sudahPBR = m.userData && m.userData.pbrDitingkatkan;
      if (kendaraan && m.type !== 'MeshBasicMaterial' && !m.isShaderMaterial) {
        // Cat kendaraan polos toon: pertahankan warna/map asli penulis
        // (atlas GLB Cub, plat, kaca), buang normal/roughness/bump/
        // detailMap prosedural dan env PBR yang membuat mobil bertekstur
        // bata dan motor tercuci pink. Basic (sign/berkas/VFX) utuh.
        if (m.type === 'MeshToonMaterial' && !sudahPBR) {
          m.userData = Object.assign({}, m.userData, { modePBR: 'toon_kendaraan', toonKendaraan: true });
        } else {
          const kunciToon = 'toon_kendaraan_' + kunciMaterial(m, 'kendaraan');
          let toonK = cacheMat.get(kunciToon);
          if (!toonK) {
            const warnaAsli = m.color && typeof m.color.clone === 'function' ? m.color.clone() : null;
            if (warnaAsli && m.userData && m.userData.warnaLinear &&
                typeof warnaAsli.convertLinearToSRGB === 'function') warnaAsli.convertLinearToSRGB();
            toonK = buatMaterialToon(THREE, {
              color: warnaAsli || (m.color && typeof m.color.getHex === 'function' ? m.color.getHex() : 0xffffff),
              map: sudahPBR ? undefined : (m.map || undefined),
              emissiveMap: m.emissiveMap || undefined, alphaMap: m.alphaMap || undefined,
              vertexColors: Boolean(m.vertexColors),
              emissive: m.emissive && typeof m.emissive.getHex === 'function' ? m.emissive.getHex() : 0,
              emissiveIntensity: m.emissiveIntensity,
              transparent: Boolean(m.transparent), opacity: m.opacity, side: m.side,
              alphaTest: m.alphaTest, depthWrite: m.depthWrite, depthTest: m.depthTest,
              blending: m.blending, visible: m.visible,
              polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor,
              polygonOffsetUnits: m.polygonOffsetUnits
            });
            if (toonK) {
              toonK.name = m.name || '';
              toonK.userData = Object.assign({}, toonK.userData,
                { modePBR: 'toon_kendaraan', toonKendaraan: true });
              cacheMat.set(kunciToon, toonK);
              unik++;
            }
          }
          if (toonK) { node.material = toonK; ditingkatkan++; catat('toon_kendaraan'); }
        }
      } else if (!sudahPBR && (m.type === 'MeshLambertMaterial' || m.type === 'MeshPhongMaterial' ||
          (m.type === 'MeshToonMaterial' && m.userData && m.userData.toonDunia) ||
          m.type === 'MeshStandardMaterial' || m.type === 'MeshPhysicalMaterial')) {
        const jenis = _tebakJenisMaterialPBR(node, m, kendaraan) ||
          (m.userData && m.userData.jenisPBR) ||
          (m.transparent && (m.opacity ?? 1) < 0.85 ? 'kaca' :
           m.vertexColors ? 'rumput' : kendaraan ? 'cat_mobil' : 'beton');
        const cfgJenis = ATURAN_MATERIAL_PBR.preset[jenis] || ATURAN_MATERIAL_PBR.preset.beton;
        if (m.type === 'MeshPhysicalMaterial' ||
            (m.type === 'MeshStandardMaterial' && !cfgJenis.fisik)) {
          // Sudah PBR penulis (kendaraan/roket/jetpack dll): lengkapi peta
          // prosedural + env bila belum ada, nilai penulis dipertahankan.
          const cfg = ATURAN_MATERIAL_PBR.preset[jenis] || ATURAN_MATERIAL_PBR.preset.beton;
          if (preset !== 'performa' && !m.normalMap && !m.map) {
            const paket = buatTeksturPBRProsedural(THREE, jenis, {});
            if (paket.normalMap) { m.normalMap = paket.normalMap; m.normalScale = _skalaNormal(THREE, cfg.normalScale); }
            if (paket.roughnessMap && !m.roughnessMap) { m.roughnessMap = paket.roughnessMap; m.roughness = Math.min(1, cfg.roughness + (cfg.variasiRough || 0.35) / 2); }
            if (paket.bumpMap && !m.bumpMap) { m.bumpMap = paket.bumpMap; m.bumpScale = cfg.bumpScale * 3; }
          }
          if (m.envMapIntensity === undefined || m.envMapIntensity === 1) m.envMapIntensity = cfg.envIntensity;
          if (cfg.fisik && 'clearcoat' in m && !m.clearcoat) { m.clearcoat = cfg.clearcoat; m.clearcoatRoughness = cfg.clearcoatRoughness; }
          if (!(m.userData && m.userData.warnaLinear)) {
            if (m.color && typeof m.color.convertSRGBToLinear === 'function') m.color.convertSRGBToLinear();
            if (m.emissive && typeof m.emissive.convertSRGBToLinear === 'function') m.emissive.convertSRGBToLinear();
          }
          m.userData = Object.assign({}, m.userData, { jenisPBR: jenis, modePBR: 'pbr_menyeluruh', envPBR: m.envMapIntensity, pbrDitingkatkan: true, warnaLinear: true,
            uvDuniaPerMeter: (!m.map && cfg.tileDunia) ? 1 / (cfg.tileDunia * (cfg.repeat || 1)) : 0 });
          m.needsUpdate = true;
          ditingkatkan++; catat(jenis);
        }
        // Lambert/Phong/toonDunia + Standard kaca/cat/keramik -> konversi
        // cache (Physical clearcoat/fresnel untuk jenis fisik).
        if (m.type !== 'MeshPhysicalMaterial' &&
            !(m.type === 'MeshStandardMaterial' && !cfgJenis.fisik)) {
          const kunci = kunciMaterial(m, jenis);
          let baru = cacheMat.get(kunci);
          if (!baru) {
            baru = buatMaterialPBRProsedural(THREE, jenis, {
              preset,
              color: m.color && typeof m.color.getHex === 'function' ? m.color.getHex() : 0xffffff,
              map: m.map || undefined, emissiveMap: m.emissiveMap || undefined,
              alphaMap: m.alphaMap || undefined, vertexColors: Boolean(m.vertexColors),
              emissive: m.emissive && typeof m.emissive.getHex === 'function' ? m.emissive.getHex() : 0,
              emissiveIntensity: m.emissiveIntensity,
              transparent: Boolean(m.transparent), opacity: m.opacity, side: m.side,
              alphaTest: m.alphaTest, depthWrite: m.depthWrite, depthTest: m.depthTest,
              blending: m.blending, visible: m.visible, flatShading: Boolean(m.flatShading),
              polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor,
              polygonOffsetUnits: m.polygonOffsetUnits,
              pakaiDetailMap: !m.vertexColors
            });
            cacheMat.set(kunci, baru);
            unik++;
          }
          if (baru) { node.material = baru; ditingkatkan++; catat(jenis); }
        }
      }
    }
    if (Array.isArray(node.children)) for (const c of node.children) telusur(c, kendaraan);
  };
  telusur(root, false);
  return { ditingkatkan, unik, perJenis };
}
