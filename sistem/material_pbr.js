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
  aktifPadaTier: { ultra: true, tinggi: true, seimbang: true, performa: false },
  preset: {
    rumput: { roughness: 0.90, metalness: 0.0, normalScale: 0.85, repeat: 28, bumpScale: 0.09, kontrasWarna: 0.22 },
    aspal:  { roughness: 0.72, metalness: 0.04, normalScale: 1.05, repeat: 12, bumpScale: 0.08, kontrasWarna: 0.24 },
    beton:  { roughness: 0.80, metalness: 0.04, normalScale: 0.65, repeat: 3,  bumpScale: 0.06, kontrasWarna: 0.16 },
    kayu:   { roughness: 0.74, metalness: 0.0, normalScale: 0.58, repeat: 2,  bumpScale: 0.05, kontrasWarna: 0.14 },
    logam:  { roughness: 0.26, metalness: 0.88, normalScale: 0.38, repeat: 2,  bumpScale: 0.02, kontrasWarna: 0.10 },
    kulit:  { roughness: 0.92, metalness: 0.0, normalScale: 0.85, repeat: 3,  bumpScale: 0.09, kontrasWarna: 0.20 },
    kaca:   { roughness: 0.07, metalness: 0.86, normalScale: 0.08, repeat: 2,  bumpScale: 0.01, kontrasWarna: 0.06 },
    cat_mobil: { roughness: 0.22, metalness: 0.24, normalScale: 0.03, repeat: 1, bumpScale: 0.005, kontrasWarna: 0.01 },
    daun:   { roughness: 0.68, metalness: 0.0, normalScale: 0.48, repeat: 2,  bumpScale: 0.04, kontrasWarna: 0.16 }
  }
};

// ============================================================================
// TOON SHADER DUNIA (hewan & bangunan)
// Jack: shader hewan dan bangunan harus toon seperti karakter/tukang cuanki,
// bukan PBR Standard yang mengubah tampilannya. Tangga gradien yang sama
// persis dengan karakter: 3 tingkat terang [150,215,255], warna dasar apa
// adanya (tidak digeser), bentuk tidak diubah. Material toon tidak disentuh
// tingkatkanMaterialPBRDunia (hanya mengonversi MeshLambertMaterial), jadi
// hewan/bangunan yang dibuat lewat helper ini tetap toon di peta besar.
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
    'transparent', 'opacity', 'side', 'alphaTest', 'depthWrite', 'depthTest', 'flatShading',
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
  const kekuatanSlope = (cfg.normalScale || 0.55) * 4.2;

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

      // Roughness map: lembah lebih kasar/kotor, area basah aspal lebih licin!
      let rVal = cfg.roughness + (0.5 - h) * 0.32;
      if (jenis === 'aspal') {
        const genangan = fBmTile2D(x / uk, y / uk, 3, 2, 919);
        if (genangan > 0.62) rVal = Math.max(0.22, rVal - (genangan - 0.62) * 1.45);
      }
      const rByte = Math.max(12, Math.min(250, Math.round(rVal * 255)));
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
      const mod = 1.0 + (h - 0.5) * kw * 2.0;
      const aByte = Math.max(150, Math.min(255, Math.round(mod * 236)));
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
  const cfg = ATURAN_MATERIAL_PBR.preset[jenis] || ATURAN_MATERIAL_PBR.preset.beton;
  const warna = opsi.color !== undefined ? opsi.color : 0xffffff;
  const pakaiVertex = Boolean(opsi.vertexColors);
  const presetLod = typeof ATURAN_LOD !== 'undefined' ? ATURAN_LOD.presetAktif : 'seimbang';
  const aktifPbr = opsi.paksaPBR || Boolean(ATURAN_MATERIAL_PBR.aktifPadaTier[presetLod]);

  if (!aktifPbr || typeof THREE.MeshStandardMaterial !== 'function') {
    const matRingan = new THREE.MeshLambertMaterial({ color: warna, vertexColors: pakaiVertex });
    matRingan.userData = { jenisPBR: jenis, modePBR: 'ringan_lambert' };
    return matRingan;
  }

  const tex = buatTeksturPBRProsedural(THREE, jenis, { repeat: opsi.repeat || cfg.repeat });
  const optMat = {
    color: warna,
    vertexColors: pakaiVertex,
    roughness: opsi.roughness !== undefined ? opsi.roughness : cfg.roughness,
    metalness: opsi.metalness !== undefined ? opsi.metalness : cfg.metalness
  };
  if (tex.normalMap) {
    optMat.normalMap = tex.normalMap;
    if (typeof THREE.Vector2 === 'function') {
      optMat.normalScale = new THREE.Vector2(cfg.normalScale, cfg.normalScale);
    }
  }
  if (tex.roughnessMap) optMat.roughnessMap = tex.roughnessMap;
  if (tex.detailMap && opsi.pakaiDetailMap !== false) optMat.map = tex.detailMap;
  if (opsi.side !== undefined) optMat.side = opsi.side;
  if (opsi.transparent) { optMat.transparent = true; optMat.opacity = opsi.opacity ?? 1; }

  const mat = new THREE.MeshStandardMaterial(optMat);
  if ('envMapIntensity' in mat) {
    mat.envMapIntensity = jenis === 'kaca' ? 1.25 : (jenis === 'cat_mobil' ? 0.90 : (jenis === 'logam' ? 0.95 : (jenis === 'aspal' ? 0.35 : 0.25)));
  }
  mat.userData = { jenisPBR: jenis, modePBR: 'standard_prosedural', punyaNormal: !!tex.normalMap, punyaRoughness: !!tex.roughnessMap };
  return mat;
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
  if (ud.sendi || ud.wajah || ud.daftarOutline || ud.adalahKarakter || ud.infoKarakter || ud.roleId || ud.tipe === 'karakter') {
    return true;
  }
  return false;
}

// Deteksi konservatif jenis material PBR dari tag eksplisit / warna lingkungan saja.
// Dilarang menebak kulit/cokelat hangat menjadi 'kayu' secara buta, dan kendaraan tidak boleh jadi beton!
function _tebakJenisMaterialPBR(mesh, mat, dalamKendaraan = false) {
  if (!mat || mat.map || mat.normalMap || mat.isShaderMaterial || mat.isMeshToonMaterial || mat.isMeshBasicMaterial) return null;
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
    if (lum < 60 && Math.abs(r - g) < 12 && Math.abs(g - b) < 12) return 'aspal'; // ban/trim karet
    if (b > r + 18 && g > r + 8 && lum > 55 && lum < 195) return 'kaca';
    return 'cat_mobil';
  }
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
  if (!THREE || !root || typeof THREE.MeshStandardMaterial !== 'function') return { ditingkatkan: 0, unik: 0 };
  const presetLod = opsi.preset || (typeof ATURAN_LOD !== 'undefined' ? ATURAN_LOD.presetAktif : 'seimbang');
  if (!opsi.paksa && !ATURAN_MATERIAL_PBR.aktifPadaTier[presetLod]) return { ditingkatkan: 0, unik: 0 };

  const cacheMat = _ambilPetaCache(_cacheMaterialPBR, THREE);
  let ditingkatkan = 0;
  let unik = 0;

  const telusur = (node, dalamKendaraan = false) => {
    if (!node) return;
    // Hentikan rekursi segera pada seluruh subtree karakter/NPC/hantu agar wajah, rambut & baju bebas motif PBR!
    if (_adalahSubtreeKarakter(node)) return;
    const ud = node.userData;
    if (ud && (ud.adalahLangit || ud.tipeVfx || ud.adalahPermukaanAir || ud.abaikanPBR)) return;
    const isKend = dalamKendaraan || Boolean(ud && (ud.kendaraan || ud.jenazah || ud.tipe === 'kendaraan'));
    if (node.isMesh && !node.isSprite && node.material && !Array.isArray(node.material)) {
      const m = node.material;
      if (m.type === 'MeshLambertMaterial') {
        const jenis = _tebakJenisMaterialPBR(node, m, isKend);
        if (jenis) {
          let hex = m.color && typeof m.color.getHex === 'function' ? m.color.getHex() : 0xcccccc;
          // Aturan konservasi energi PBR (3DA-03): dielektrik tidak boleh hitam mati #000000!
          const rr = (hex >> 16) & 255, gg = (hex >> 8) & 255, bb = hex & 255;
          if (rr < 56 && gg < 58 && bb < 66) {
            hex = (Math.max(56, rr) << 16) | (Math.max(60, gg) << 8) | Math.max(68, bb);
          }
          const em = m.emissive && typeof m.emissive.getHex === 'function' ? m.emissive.getHex() : 0;
          const vc = Boolean(m.vertexColors);
          const kunci = `${jenis}_${hex}_${em}_${vc ? 1 : 0}_${m.side || 0}_${m.polygonOffset ? (m.polygonOffsetFactor || 0) : 'x'}_${m.alphaTest || 0}_${m.depthWrite === false ? 0 : 1}`;
          let baru = cacheMat.get(kunci);
          if (!baru) {
            const pakaiMap = !vc && jenis !== 'kaca' && jenis !== 'kayu' && jenis !== 'cat_mobil';
            baru = buatMaterialPBRProsedural(THREE, jenis, {
              color: hex,
              vertexColors: vc,
              paksaPBR: true,
              pakaiDetailMap: pakaiMap // albedo detail terlihat jelas pada beton/aspal/logam/rumput, kayu & cat mobil tetap bersih!
            });
            if (em && baru.emissive && typeof baru.emissive.setHex === 'function') {
              baru.emissive.setHex(em);
            }
            if (m.side !== undefined) baru.side = m.side;
            // Properti permukaan tidak boleh hilang saat konversi (audit
            // ekosistem): polygonOffset marka jalan, alphaTest, depthWrite.
            if (m.polygonOffset) { baru.polygonOffset = true; baru.polygonOffsetFactor = m.polygonOffsetFactor || 0; baru.polygonOffsetUnits = m.polygonOffsetUnits || 0; }
            if (m.alphaTest) baru.alphaTest = m.alphaTest;
            if (m.depthWrite === false) baru.depthWrite = false;
            if (m.emissiveIntensity !== undefined && m.emissiveIntensity !== 1) baru.emissiveIntensity = m.emissiveIntensity;
            cacheMat.set(kunci, baru);
            unik++;
          }
          node.material = baru;
          ditingkatkan++;
        }
      }
    }
    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) telusur(node.children[i], isKend);
    }
  };
  telusur(root, false);
  return { ditingkatkan, unik };
}

