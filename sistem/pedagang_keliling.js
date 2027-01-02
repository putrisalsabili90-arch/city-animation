// ============================================================================
// SISTEM PEDAGANG KELILING SELURUH PETA (sistem/pedagang_keliling.js)
// Mengelola 4 pedagang keliling Indonesia:
// 1. Tukang Bakso     + gerobakBakso    (dorong + ketuk mangkok, racik kuah)
// 2. Tukang Mie Ayam  + gerobakMieAyam  (dorong + racik/kocok saringan mie)
// 3. Tukang Cuanki    + pikulanCuanki   (jalan kaki memikul tanggungan di bahu)
// 4. Tukang Es Krim   + gerobakEsKrim   (dorong + bunyikan lonceng, sajikan cone)
//
// Membangun graf jalan otomatis dari DAFTAR_JALAN (seluruh raya_* & setapak_*
// di Pulau Utama, bebas tol & jembatan laut TPA) lengkap dengan pemotongan
// simpang-T sehingga keempat pedagang bebas berkeliling secara ACAK ke seluruh
// lokasi di peta, mengikuti kontur jalan/jembatan, roda berputar realistis,
// & berhenti berkala untuk melayani pembeli.
//
// KEAMANAN AIR: setiap ruas graf divalidasi terhadap ketinggian terrain dan
// muka air (termasuk banjir). Jalur tepi jalan dibangun sebagai poliline:
// di darat pedagang berjalan di pinggir luar jalan, tetapi menjelang sungai
// geserannya menyusut bertahap ke trotoar dek jembatan sehingga tidak pernah
// berjalan di samping jembatan menembus sungai/danau. Ruas yang tidak punya
// jalur darat kering sama sekali dibuang dari graf, titik berhenti melayani
// wajib darat kering, dan pedagang yang terlanjur berada di air dipulihkan
// ke titik jalur kering terdekat.
// ============================================================================

const DAFTAR_PEDAGANG_KELILING = [];
let _GRAF_PEDAGANG_CACHE = null;
let _THREE_PEDAGANG = null;

const KONFIG_PEDAGANG_KELILING = [
  {
    id: 'pedagang_bakso',
    namaTokoh: 'Tukang Bakso',
    label: 'Tukang Bakso',
    properti: 'gerobakBakso',
    jenisAlat: 'gerobak',
    jarakGerobak: 1.44,
    animJalan: 'dorong_gerobak_bakso',
    animLayani: 'racik_bakso',
    kecepatan: 2.35,
    startX: -36, startZ: -8, // dekat Warung & Pasar di Jl. Raya Utama
    tujuanAwal: [40, -8]
  },
  {
    id: 'pedagang_mie_ayam',
    namaTokoh: 'Tukang Mie Ayam',
    label: 'Tukang Mie Ayam',
    properti: 'gerobakMieAyam',
    jenisAlat: 'gerobak',
    jarakGerobak: 1.44,
    animJalan: 'dorong_gerobak_mie_ayam',
    animLayani: 'racik_mie_ayam',
    kecepatan: 2.45,
    startX: 105, startZ: -64, // Jl. Raya Pasar (antara Barbershop/Supermarket & Utara)
    tujuanAwal: [105, -140]
  },
  {
    id: 'pedagang_cuanki',
    namaTokoh: 'Tukang Cuanki',
    label: 'Tukang Cuanki',
    properti: 'pikulanCuanki',
    jenisAlat: 'pikulan',
    jarakGerobak: 0,
    animJalan: 'pikul_cuanki_jalan',
    animLayani: 'layani_cuanki',
    kecepatan: 2.70,
    startX: 0, startZ: 88, // Jl. Raya Tengah selatan dekat Pos Ronda & Kebun Teh
    tujuanAwal: [0, 135]
  },
  {
    id: 'pedagang_es_krim',
    namaTokoh: 'Tukang Es Krim',
    label: 'Tukang Es Krim',
    properti: 'gerobakEsKrim',
    jenisAlat: 'gerobak',
    jarakGerobak: 1.36,
    animJalan: 'dorong_gerobak_es_krim',
    animLayani: 'sajikan_es_krim',
    kecepatan: 2.55,
    startX: 56, startZ: -140, // Jl. Raya Utara dekat Sekolah & Pusat kota
    tujuanAwal: [200, -140]
  }
];

function _tinggiLantaiPedagang(x, z) {
  if (typeof tinggiTanahNyataPeta === 'function') {
    const h = tinggiTanahNyataPeta(x, z);
    if (Number.isFinite(h)) return h;
  }
  if (typeof tinggiPermukaanPeta === 'function') {
    const h = tinggiPermukaanPeta(x, z);
    if (Number.isFinite(h)) return h;
  }
  return 0.20;
}

// --- Validasi darat kering (anti sungai/danau/laut/banjir) -------------------
// Tanah harus berada cukup di atas muka air efektif agar kaki, gerobak, dan
// pikulan tidak terlihat menembus permukaan air di tepi sungai/danau.
const AMBANG_KERING_PEDAGANG = 0.45;

function _mukaAirPedagang() {
  const dasar = typeof MUKA_AIR === 'number' ? MUKA_AIR : -1.2;
  let banjir = 0;
  if (typeof STATE_SAMPAH !== 'undefined' && STATE_SAMPAH && Number.isFinite(STATE_SAMPAH.tinggiBanjirAktif)) {
    banjir = Math.max(0, Math.min(3, STATE_SAMPAH.tinggiBanjirAktif));
  }
  return dasar + banjir;
}

// Apakah titik (x, z) benar-benar darat kering yang boleh dipijak pedagang?
// Dek jembatan sah (di atas air tetapi berpijakan beton), selain itu
// permukaan jaring tanah visual harus cukup di atas muka air agar kaki,
// gerobak, dan pikulan tidak menembus permukaan air di tepi sungai/danau.
// Jaring tanah memakai cache grid terrain sehingga validasi seluruh graf
// tetap cepat.
function _titikDaratKeringPedagang(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (typeof diJembatan === 'function' && diJembatan(x, z)) return true;
  // Koridor jembatan sungai: di samping dek (di luar pagar) adalah lereng
  // sungai, bukan jalur — pedagang wajib menyusut ke dek sebelum koridor ini.
  if (typeof sungaiZ === 'function' && typeof X_JEMBATAN !== 'undefined') {
    for (const xj of X_JEMBATAN) {
      if (Math.abs(x - xj) > 5.2 && Math.abs(x - xj) < 15 && Math.abs(z - sungaiZ(xj)) < 26) return false;
    }
  }
  if (typeof tinggiPeta !== 'function') return true; // lingkungan uji tanpa terrain
  const muka = _mukaAirPedagang();
  const jaring = typeof tinggiJaringTanah === 'function'
    ? tinggiJaringTanah(x, z, tinggiPeta)
    : tinggiPeta(x, z);
  if (!Number.isFinite(jaring) || jaring < muka + AMBANG_KERING_PEDAGANG) return false;
  // Tolak lereng bibir sungai: gerobak miring/masuk air walau tanah di atas muka air
  const hTanah = (hx, hz) => typeof tinggiJaringTanah === 'function' ? tinggiJaringTanah(hx, hz, tinggiPeta) : tinggiPeta(hx, hz);
  for (const [ox, oz] of [[0.9,0],[-0.9,0],[0,0.9],[0,-0.9]]) {
    const h = hTanah(x + ox, z + oz);
    if (!Number.isFinite(h) || h < muka + 0.15 || Math.abs(h - jaring) > 0.85) return false;
  }
  return true;
}

// Jejak badan/alat selebar ±lebar dari sumbu gerak juga harus kering, agar
// gerobak/pikulan tidak menggantung menembus air di bibir sungai.
function _jejakDaratKeringPedagang(x, z, nx, nz, lebar = 0.95) {
  return _titikDaratKeringPedagang(x, z)
    && _titikDaratKeringPedagang(x + nx * lebar, z + nz * lebar)
    && _titikDaratKeringPedagang(x - nx * lebar, z - nz * lebar);
}

function _segmenDaratKeringPedagang(ax, az, bx, bz, lebar = 0.95) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const nx = len > 1e-6 ? -dz / len : 1;
  const nz = len > 1e-6 ? dx / len : 0;
  const n = Math.max(1, Math.ceil(len / 1.5));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!_jejakDaratKeringPedagang(ax + dx * t, az + dz * t, nx, nz, lebar)) return false;
  }
  return true;
}

function _sudutTerpendek(dari, ke) {
  let d = (ke - dari) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Bangun poliline jalur tepi untuk satu ruas jalan. Di darat pedagang berjalan
// di pinggir luar jalan raya (8,55 m dari sumbu: bebas aspal ±5,2 m dan selokan
// biru ±5,79..6,71 m) atau di tengah setapak. Setiap titik sampel divalidasi
// darat kering; menjelang sungai/danau geseran menyusut bertahap
// (8,55 -> 7,3 -> 3,85 trotoar dek jembatan di dalam pagar -> 3,2 -> sumbu) dan hanya boleh
// pindah sisi bila sisi lama benar-benar tidak punya pijakan kering, sehingga
// pedagang menyeberangi sungai DI ATAS jembatan, bukan di sampingnya.
// Mengembalikan null bila ruas tidak punya jalur darat kering sama sekali.
function _bangunJalurTepiPedagangDP(a, b, jenis, namaJalan) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.5) return null;
  const nx = -dz / len, nz = dx / len;
  const besaran = jenis === 'raya' ? [8.55, 7.3, 3.85, 3.2, 0] : [0, 0.9, 1.6];
  const kandidat = [];
  for (const m of besaran) {
    kandidat.push(m);
    if (m !== 0) kandidat.push(-m);
  }
  const magsMaks = Math.max(...besaran);
  const n = Math.max(1, Math.ceil(len / 3.0));

  // Program dinamis per titik sampel: keadaan = geseran kandidat. Biaya
  // mengutamakan pinggir luar jalan dan kesinambungan sisi, tetapi kelayakan
  // (titik + segmen penghubung kering) adalah syarat mutlak. DP membuat
  // geseran menyusut LEBIH AWAL menjelang sungai/jembatan bila transisi
  // diagonal dari pinggir luar langsung ke dek ternyata memotong tepi air,
  // sesuatu yang tidak bisa dilakukan pilihan serakah per titik.
  const titikSampel = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const cx = a.x + dx * t, cz = a.z + dz * t;
    titikSampel.push(kandidat.map(geser => {
      const x = cx + nx * geser, z = cz + nz * geser;
      return { x, z, geser, kering: _jejakDaratKeringPedagang(x, z, nx, nz) };
    }));
  }
  const biayaPilih = geser => (magsMaks - Math.abs(geser)) * (jenis === 'raya' ? 1.0 : 2.0);
  let biaya = titikSampel[0].map(t => (t.kering ? biayaPilih(t.geser) : Infinity));
  const induk = [];
  for (let i = 1; i <= n; i++) {
    const biayaBaru = new Array(kandidat.length).fill(Infinity);
    const indukBaru = new Array(kandidat.length).fill(-1);
    for (let c = 0; c < kandidat.length; c++) {
      const kini = titikSampel[i][c];
      if (!kini.kering) continue;
      for (let pc = 0; pc < kandidat.length; pc++) {
        if (!Number.isFinite(biaya[pc])) continue;
        const sebelum = titikSampel[i - 1][pc];
        const delta = Math.abs(kini.geser - sebelum.geser);
        if (delta > 4.6) continue; // pindah sisi hanya lewat geseran kecil/sumbu
        if (!_segmenDaratKeringPedagang(sebelum.x, sebelum.z, kini.x, kini.z)) continue;
        let total = biaya[pc] + biayaPilih(kini.geser) + delta * 0.35;
        if (sebelum.geser !== 0 && kini.geser !== 0 && Math.sign(sebelum.geser) !== Math.sign(kini.geser)) total += 6;
        if (total < biayaBaru[c]) {
          biayaBaru[c] = total;
          indukBaru[c] = pc;
        }
      }
    }
    biaya = biayaBaru;
    induk.push(indukBaru);
  }
  let terbaik = -1, biayaTerbaik = Infinity;
  for (let c = 0; c < kandidat.length; c++) {
    if (biaya[c] < biayaTerbaik) { biayaTerbaik = biaya[c]; terbaik = c; }
  }
  if (terbaik < 0 || !Number.isFinite(biayaTerbaik)) return null;
  const pilihan = [terbaik];
  for (let i = n; i >= 1; i--) {
    terbaik = induk[i - 1][terbaik];
    if (terbaik < 0) return null;
    pilihan.push(terbaik);
  }
  pilihan.reverse();
  const titik = pilihan.map((c, i) => {
    const t = titikSampel[i][c];
    return { x: t.x, z: t.z, geser: t.geser };
  });
  return { titik, jenis, nama: namaJalan || '', nx, nz };
}

// Jalur tepi utama: pilihan serakah per titik sampel (cepat). Menyusut di sisi
// yang sama menjelang air; bila terjebak (transisi diagonal ke dek memotong
// tepi aliran, mis. Jembatan Pemakaman), DP di atas mencari jalur menyusut
// lebih awal yang tetap kering.
function _bangunJalurTepiPedagang(a, b, jenis, namaJalan) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.5) return null;
  const nx = -dz / len, nz = dx / len;
  const besaran = jenis === 'raya' ? [8.55, 7.3, 3.85, 3.2, 0] : [0, 0.9, 1.6];
  const n = Math.max(1, Math.ceil(len / 3.0));
  const titik = [];
  let geserSebelum = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const cx = a.x + dx * t, cz = a.z + dz * t;
    const kandidat = [];
    if (geserSebelum === null || geserSebelum === 0) {
      for (const m of besaran) { kandidat.push(m); if (m !== 0) kandidat.push(-m); }
    } else {
      const tanda = geserSebelum > 0 ? 1 : -1;
      for (const m of besaran) kandidat.push(tanda * m);
      for (const m of besaran) if (m !== 0) kandidat.push(-tanda * m);
    }
    let terpilih = null;
    for (const geser of kandidat) {
      const px = cx + nx * geser, pz = cz + nz * geser;
      if (!_jejakDaratKeringPedagang(px, pz, nx, nz)) continue;
      const sebelum = titik[titik.length - 1];
      if (sebelum && !_segmenDaratKeringPedagang(sebelum.x, sebelum.z, px, pz)) continue;
      terpilih = { x: px, z: pz, geser };
      break;
    }
    if (!terpilih) return _bangunJalurTepiPedagangDP(a, b, jenis, namaJalan);
    titik.push(terpilih);
    geserSebelum = terpilih.geser;
  }
  return { titik, jenis, nama: namaJalan || '', nx, nz };
}

// Titik pada poliline jalur tepi sejauh `jarak` meter dari awal, beserta arah hadap.
function _titikSepanjangJalurPedagang(jalur, jarak) {
  const titik = jalur && jalur.titik;
  if (!titik || !titik.length) return null;
  let sisa = Math.max(0, jarak);
  for (let i = 1; i < titik.length; i++) {
    const a = titik[i - 1], b = titik[i];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    if (sisa <= len) {
      const t = sisa / len;
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        rotY: Math.atan2(b.x - a.x, b.z - a.z),
        idx: i
      };
    }
    sisa -= len;
  }
  const akhir = titik[titik.length - 1];
  const sebelum = titik[titik.length - 2] || akhir;
  return {
    x: akhir.x, z: akhir.z,
    rotY: Math.atan2(akhir.x - sebelum.x, akhir.z - sebelum.z),
    idx: titik.length - 1
  };
}

// Bangun graf jalan & setapak terhubung seluruh Pulau Utama (termasuk simpang-T!)
function _bangunGrafPedagang() {
  if (_GRAF_PEDAGANG_CACHE && _GRAF_PEDAGANG_CACHE.simpul.length > 0) return _GRAF_PEDAGANG_CACHE;
  const daftar = (typeof DAFTAR_JALAN !== 'undefined' && Array.isArray(DAFTAR_JALAN)) ? DAFTAR_JALAN : [];
  const ruasLayak = daftar.filter(d => d && (d.jenis === 'raya' || d.jenis === 'setapak') && d.id !== 'raya_jembatan_tpa' && Array.isArray(d.titik) && d.titik.length >= 2);
  if (!ruasLayak.length) return { simpul: [], tetangga: [] };

  const simpul = [];
  const tambahSimpul = (x, z, namaJalan = '') => {
    for (let i = 0; i < simpul.length; i++) {
      if (Math.hypot(simpul[i].x - x, simpul[i].z - z) <= 2.0) {
        if (!simpul[i].nama && namaJalan) simpul[i].nama = namaJalan;
        return i;
      }
    }
    const idx = simpul.length;
    simpul.push({ x, z, nama: namaJalan });
    return idx;
  };

  // 1. Kumpulkan seluruh titik jalan & setapak
  const semuaSegmen = [];
  for (const r of ruasLayak) {
    for (let i = 0; i < r.titik.length; i++) {
      const pt = r.titik[i];
      if (Array.isArray(pt) && pt.length >= 2 && pt[0] < 360) {
        tambahSimpul(pt[0], pt[1], r.nama || r.id || '');
      }
      if (i > 0) {
        const a = r.titik[i - 1], b = pt;
        if (a && b && a[0] < 360 && b[0] < 360) semuaSegmen.push([a, b, r.nama || r.id || '']);
      }
    }
  }
  // 1b. Deteksi perpotongan silang (+) antar ruas jalan agar simpang seperti (0,-8) & (200,-8) tersambung!
  for (let i = 0; i < semuaSegmen.length; i++) {
    const [a, b, nmA] = semuaSegmen[i];
    const d1x = b[0] - a[0], d1z = b[1] - a[1];
    for (let j = i + 1; j < semuaSegmen.length; j++) {
      const [c, d] = semuaSegmen[j];
      const d2x = d[0] - c[0], d2z = d[1] - c[1];
      const det = d1x * d2z - d1z * d2x;
      if (Math.abs(det) < 1e-4) continue;
      const t = ((c[0] - a[0]) * d2z - (c[1] - a[1]) * d2x) / det;
      const u = ((c[0] - a[0]) * d1z - (c[1] - a[1]) * d1x) / det;
      if (t >= 0.001 && t <= 0.999 && u >= 0.001 && u <= 0.999) {
        tambahSimpul(a[0] + d1x * t, a[1] + d1z * t, nmA);
      }
    }
  }

  // 2. Bagi segmen berdasarkan simpul lain yang menempel (deteksi simpang-T otomatis!)
  const tetangga = simpul.map(() => []);
  const tambahSisi = (a, b, jenis, namaJalan) => {
    if (a === b) return;
    const dist = Math.hypot(simpul[b].x - simpul[a].x, simpul[b].z - simpul[a].z);
    if (dist < 0.5) return;
    if (!tetangga[a].some(e => e.ke === b)) tetangga[a].push({ ke: b, jarak: dist, jenis, nama: namaJalan });
    if (!tetangga[b].some(e => e.ke === a)) tetangga[b].push({ ke: a, jarak: dist, jenis, nama: namaJalan });
  };

  for (const r of ruasLayak) {
    for (let i = 1; i < r.titik.length; i++) {
      const a = r.titik[i - 1], b = r.titik[i];
      if (!a || !b || a[0] >= 360 || b[0] >= 360) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len2 = dx * dx + dz * dz;
      if (len2 < 1e-4) continue;

      const titikDiSegmen = [];
      for (let sIdx = 0; sIdx < simpul.length; sIdx++) {
        const p = simpul[sIdx];
        const t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / len2;
        if (t < -0.02 || t > 1.02) continue;
        const tc = Math.max(0, Math.min(1, t));
        const px = a[0] + dx * tc, pz = a[1] + dz * tc;
        const dPerp = Math.hypot(p.x - px, p.z - pz);
        if (dPerp <= 2.4) {
          titikDiSegmen.push({ idx: sIdx, t: tc });
        }
      }
      titikDiSegmen.sort((u, v) => u.t - v.t);
      for (let k = 1; k < titikDiSegmen.length; k++) {
        tambahSisi(titikDiSegmen[k - 1].idx, titikDiSegmen[k].idx, r.jenis, r.nama || r.id || '');
      }
    }
  }

  // 2b. Validasi air: bangun poliline jalur tepi kering tiap ruas. Ruas yang
  // menyeberangi sungai/danau tanpa jembatan (tidak ada geseran kering) dibuang
  // dari graf agar pedagang tidak pernah dirutekan menembus air.
  const jalurTepi = new Map();
  const ruasBasah = new Set();
  for (let a = 0; a < simpul.length; a++) {
    for (const e of tetangga[a]) {
      if (e.ke <= a) continue;
      const jalur = _bangunJalurTepiPedagang(simpul[a], simpul[e.ke], e.jenis, e.nama);
      if (!jalur) {
        ruasBasah.add(`${a}:${e.ke}`);
        ruasBasah.add(`${e.ke}:${a}`);
        continue;
      }
      jalurTepi.set(`${a}:${e.ke}`, jalur);
      jalurTepi.set(`${e.ke}:${a}`, {
        titik: [...jalur.titik].reverse(),
        jenis: jalur.jenis,
        nama: jalur.nama,
        nx: -jalur.nx,
        nz: -jalur.nz
      });
    }
  }
  if (ruasBasah.size) {
    for (let a = 0; a < simpul.length; a++) {
      tetangga[a] = tetangga[a].filter(e => !ruasBasah.has(`${a}:${e.ke}`));
    }
  }

  // 3. Ambil komponen terhubung terbesar agar semua tujuan random pasti bisa dijangkau
  const kunjungan = new Int8Array(simpul.length);
  let kompTerbaik = [];
  for (let i = 0; i < simpul.length; i++) {
    if (kunjungan[i] || !tetangga[i].length) continue;
    const antri = [i];
    kunjungan[i] = 1;
    const komp = [];
    for (let h = 0; h < antri.length; h++) {
      const u = antri[h];
      komp.push(u);
      for (const e of tetangga[u]) {
        if (!kunjungan[e.ke]) {
          kunjungan[e.ke] = 1;
          antri.push(e.ke);
        }
      }
    }
    if (komp.length > kompTerbaik.length) kompTerbaik = komp;
  }

  _GRAF_PEDAGANG_CACHE = { simpul, tetangga, komponen: kompTerbaik, jalurTepi };
  return _GRAF_PEDAGANG_CACHE;
}

function _cariSimpulTerdekat(graf, x, z) {
  const pool = graf.komponen && graf.komponen.length ? graf.komponen : graf.simpul.map((_, i) => i);
  let terbaik = pool[0] ?? 0, minD = Infinity;
  for (const idx of pool) {
    const s = graf.simpul[idx];
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < minD) { minD = d; terbaik = idx; }
  }
  return terbaik;
}

// Dijkstra sederhana & cepat (<= 60 simpul) mencari jalur terpendek antar 2 lokasi di peta
function _cariJalurPedagang(graf, mulai, tujuan) {
  const n = graf.simpul.length;
  if (mulai === tujuan || !n) return [mulai];
  const dist = new Float64Array(n);
  dist.fill(Infinity);
  const prev = new Int32Array(n);
  prev.fill(-1);
  const sudah = new Uint8Array(n);
  dist[mulai] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1, dMin = Infinity;
    for (let i = 0; i < n; i++) {
      if (!sudah[i] && dist[i] < dMin) { dMin = dist[i]; u = i; }
    }
    if (u < 0 || u === tujuan) break;
    sudah[u] = 1;
    for (const e of graf.tetangga[u]) {
      const alt = dist[u] + e.jarak;
      if (alt < dist[e.ke]) {
        dist[e.ke] = alt;
        prev[e.ke] = u;
      }
    }
  }
  if (prev[tujuan] === -1) return [mulai];
  const rute = [];
  for (let cur = tujuan; cur !== -1; cur = prev[cur]) rute.push(cur);
  rute.reverse();
  return rute;
}

function _pilihRuteAcak(graf, simpulSaatIni) {
  const pool = (graf.komponen && graf.komponen.length) ? graf.komponen : [];
  if (pool.length <= 1) return [simpulSaatIni];
  let kandidat = pool.filter(idx => idx !== simpulSaatIni);
  if (!kandidat.length) kandidat = pool;
  const tujuan = kandidat[Math.floor(Math.random() * kandidat.length)];
  const jalur = _cariJalurPedagang(graf, simpulSaatIni, tujuan);
  return jalur.length >= 2 ? jalur : [simpulSaatIni, tujuan];
}

// Cari data status pertarungan/kecelakaan aktor di DAFTAR_TARGET_PERTARUNGAN
function _ambilTargetPertarunganPedagang(aktor) {
  if (!aktor || typeof DAFTAR_TARGET_PERTARUNGAN === 'undefined' || !Array.isArray(DAFTAR_TARGET_PERTARUNGAN)) return null;
  for (let i = 0; i < DAFTAR_TARGET_PERTARUNGAN.length; i++) {
    const t = DAFTAR_TARGET_PERTARUNGAN[i];
    if (t && t.karakter === aktor) return t;
  }
  return null;
}

// Apakah pedagang sedang tertabrak, terjatuh, pingsan, tewas, dievakuasi ambulan, atau bertarung?
function _pedagangSedangTerkendala(aktor) {
  if (!aktor) return { terkendala: false, target: null, kondisi: 'sehat' };
  const t = _ambilTargetPertarunganPedagang(aktor);
  const st = t ? t.status : 'sehat';
  const sedangLukaJatuh = Boolean(
    t && (
      t._sedangDievakuasiMedis ||
      st === 'terjatuh' ||
      st === 'bangkit_berdiri' ||
      st === 'pingsan' ||
      st === 'tewas' ||
      st === 'ditangani_medis'
    )
  );
  const sedangBertarung = typeof apakahAktorTakBerdayaPertarungan === 'function'
    ? apakahAktorTakBerdayaPertarungan(aktor)
    : false;
  const sedangMedis = typeof apakahAktorSedangBertugasMedis === 'function' && apakahAktorSedangBertugasMedis(aktor);
  return {
    terkendala: sedangLukaJatuh || sedangBertarung || sedangMedis,
    target: t,
    kondisi: st
  };
}

// Poliline jalur tepi kering untuk ruas graf (dibangun & divalidasi air saat
// graf dibuat). ax/az/bx/bz adalah ujung poliline, bukan garis lurus offset
// tunggal: di ruas yang menyeberangi sungai garis lurus 8,55 m akan memotong
// air di samping jembatan, sedangkan poliline menyusut ke dek jembatan.
function _titikBahuJalan(graf, idxDari, idxKe) {
  const a = graf.simpul[idxDari];
  const b = graf.simpul[idxKe];
  if (!a || !b) return { ax: 0, az: 0, bx: 0, bz: 0, jenis: 'setapak', nama: '', titik: [] };
  const sisi = (graf.tetangga[idxDari] || []).find(e => e.ke === idxKe);
  const jenis = sisi ? sisi.jenis : 'setapak';
  const nama = (sisi && sisi.nama) || b.nama || '';
  let jalur = graf.jalurTepi ? graf.jalurTepi.get(`${idxDari}:${idxKe}`) : null;
  if (!jalur) {
    jalur = _bangunJalurTepiPedagang(a, b, jenis, nama);
    if (jalur && graf.jalurTepi) graf.jalurTepi.set(`${idxDari}:${idxKe}`, jalur);
  }
  if (!jalur || !jalur.titik.length) {
    // Ruas tanpa jalur kering tidak boleh dilalui; kembalikan titik simpul
    // asal agar pemanggil berhenti di tempat, bukan menembus air.
    return { ax: a.x, az: a.z, bx: a.x, bz: a.z, jenis, nama, titik: [{ x: a.x, z: a.z, geser: 0 }], basah: true };
  }
  const awal = jalur.titik[0];
  const akhir = jalur.titik[jalur.titik.length - 1];
  return {
    ax: awal.x, az: awal.z,
    bx: akhir.x, bz: akhir.z,
    nx: jalur.nx, nz: jalur.nz,
    geser: awal.geser,
    jenis,
    nama,
    titik: jalur.titik
  };
}

// Apakah posisi (x, z) aman untuk berhenti berjualan: darat kering (bukan
// sungai/danau/tepi basah/dek jembatan), tidak di badan aspal jalan raya, dan
// tidak di persimpangan. Jejak alat (gerobak di depan / pikulan di samping)
// ikut diperiksa bila data pedagang diberikan.
function _amanBerjualanDiPinggir(x, z, p = null) {
  if (typeof diJembatan === 'function' && diJembatan(x, z)) return false;
  if (!_titikDaratKeringPedagang(x, z)) return false;
  const rotY = p && Number.isFinite(p.rotY) ? p.rotY : 0;
  const fx = Math.sin(rotY), fz = Math.cos(rotY);
  const nx = fz, nz = -fx;
  const jejak = [
    [x + nx * 1.0, z + nz * 1.0],
    [x - nx * 1.0, z - nz * 1.0],
    [x + fx * 1.6, z + fz * 1.6],
    [x - fx * 1.0, z - fz * 1.0]
  ];
  for (const [jx, jz] of jejak) {
    if (typeof diJembatan === 'function' && diJembatan(jx, jz)) continue;
    if (!_titikDaratKeringPedagang(jx, jz)) return false;
  }
  if (typeof diPersimpanganJalanBesar === 'function' && diPersimpanganJalanBesar(x, z)) return false;
  if (typeof DAFTAR_JALAN !== 'undefined' && Array.isArray(DAFTAR_JALAN) && typeof jarakRuas === 'function') {
    for (let j = 0; j < DAFTAR_JALAN.length; j++) {
      const def = DAFTAR_JALAN[j];
      if (!def || def.jenis !== 'raya' || !Array.isArray(def.titik)) continue;
      for (let i = 1; i < def.titik.length; i++) {
        // Badan aspal raya memiliki lebar 10.4m (±5.2m) + margin aman 0.9m -> tolak jualan bila < 6.1m!
        if (jarakRuas(x, z, def.titik[i - 1], def.titik[i]) < 6.1) return false;
      }
    }
  }
  return true;
}

// Pemulihan bila pedagang terlanjur berada di air (rute lama, terdorong,
// banjir naik, atau pulih dari perawatan di titik basah): pindahkan ke titik
// poliline jalur kering terdekat, tegakkan pikulan, padamkan api, dan mulai
// rute baru dari simpul terdekat. Mengembalikan true bila berhasil.
function _pulihkanPedagangKeDarat(p, graf) {
  let terbaik = null, jarakTerbaik = Infinity;
  if (graf && graf.jalurTepi) {
    for (const [kunci, jalur] of graf.jalurTepi) {
      const [a, b] = kunci.split(':').map(Number);
      if (!(a < b)) continue;
      for (const t of jalur.titik) {
        if (!_titikDaratKeringPedagang(t.x, t.z)) continue;
        const d = Math.hypot(t.x - p.x, t.z - p.z);
        if (d < jarakTerbaik) { jarakTerbaik = d; terbaik = t; }
      }
    }
  }
  if (!terbaik) {
    // Cadangan: cari darat kering melingkar makin jauh dari posisi basah.
    for (let r = 4; r <= 64 && !terbaik; r += 4) {
      for (let k = 0; k < 16; k++) {
        const sudut = (k / 16) * Math.PI * 2;
        const x = p.x + Math.cos(sudut) * r;
        const z = p.z + Math.sin(sudut) * r;
        if (_jejakDaratKeringPedagang(x, z, Math.cos(sudut), Math.sin(sudut), 0.8)) {
          terbaik = { x, z };
          break;
        }
      }
    }
  }
  if (!terbaik) return false;
  p.x = terbaik.x;
  p.z = terbaik.z;
  p.y = _tinggiLantaiPedagang(p.x, p.z);
  p.simpulSaatIni = _cariSimpulTerdekat(graf, p.x, p.z);
  p.rute = _pilihRuteAcak(graf, p.simpulSaatIni);
  p.idxRute = 0;
  p._kunciSegmen = '';
  p._antreTitik = [];
  p.status = 'berjalan';
  p.waktuTransisi = 0;
  p.timerLayani = 0;
  if (p.pikulan) { _terapkanTurunPikulan(p, 0); _aturApiKomporCuanki(p, false); }
  if (p.aktor && p.aktor.position) p.aktor.position.set(p.x, p.y, p.z);
  return true;
}

function _putarRodaGerobak(gerobak, jarakLangkah) {
  if (!gerobak || !gerobak.userData || !jarakLangkah) return;
  const r = gerobak.userData.radiusRoda || 0.30;
  const dSud = jarakLangkah / r;
  if (gerobak.userData.rodaKiri && gerobak.userData.rodaKiri.rotation) gerobak.userData.rodaKiri.rotation.x += dSud;
  if (gerobak.userData.rodaKanan && gerobak.userData.rodaKanan.rotation) gerobak.userData.rodaKanan.rotation.x += dSud;
  if (gerobak.userData.rodaDepan && gerobak.userData.rodaDepan.rotation) gerobak.userData.rodaDepan.rotation.x += jarakLangkah / 0.13;
}

// Durasi fase menurunkan/menaikkan pikulan cuanki (detik). Harus sama dengan
// DURASI_TRANSISI_CUANKI di animasi/aktivitas/layani_cuanki.js agar pose
// badan sinkron dengan gerak pikulan.
const DURASI_TRANSISI_PIKULAN = 1.4;

// Terapkan posisi pikulan cuanki pada progres transisi u (0 = di bahu,
// 1 = di tanah di samping penjual). Sekalian membuka tutup panci,
// membesarkan uap, dan menampilkan mangkok. Progres digerakkan fase
// 'menurunkan'/'menaikkan' supaya penjual tidak melangkah/jongkok sebelum
// pikulan selesai bergerak.
function _terapkanTurunPikulan(p, uMentah) {
  if (!p.pikulan || !p.pikulan.position) return;
  const u = Math.max(0, Math.min(1, Number.isFinite(uMentah) ? uMentah : 0));
  p.turunPikulan = u;
  const halus = u * u * (3 - 2 * u);
  // Bahu kanan (-0.40, 0.70, 0.02) -> tanah di samping kiri-depan penjual
  p.pikulan.position.set(
    -0.40 - halus * 0.62,
    0.70 - halus * 0.27,
    0.02 + halus * 0.30
  );
  const ud = p.pikulan.userData || {};
  if (ud.tutupPanci && ud.tutupPanci.rotation) {
    ud.tutupPanci.rotation.z = halus * 1.85;      // tutup terbuka bersandar
  }
  if (ud.uapPanci && ud.uapPanci.scale) {
    ud.uapPanci.scale.setScalar(0.45 + halus * 0.95);
  }
  if (ud.mangkokSaji) ud.mangkokSaji.visible = halus > 0.55;
}

// Api kompor cuanki hanya menyala saat berhenti melayani (dengan kedip api),
// padam saat berjalan memikul maupun selama transisi turun/naik.

// Hand IK pegangan pikulan cuanki: tangan kanan terkunci ke batang pikulan
// mengikuti posisi pikulan (bahu -> tanah), dilepas saat pikulan di tanah
// dan penjual melayani (tangan kiri memegang mangkok saji). Dipanggil
// sebelum animasikan(); status lain melepas pegangan.
function _aturPeganganCuanki(p) {
  if (!p || !p.aktor || typeof aturTargetTangan !== 'function') return;
  if (!p.pikulan) { if (typeof lepasTargetTangan === 'function') lepasTargetTangan(p.aktor, 'cuanki'); return; }
  const u = Math.max(0, Math.min(1, p.turunPikulan || 0));
  if (p.status === 'melayani') {
    aturTargetTangan(p.aktor, { x: 0.34, y: 1.04, z: 0.44, bobot: 0.85 }, null, 'cuanki');
    return;
  }
  if (p.status === 'berjalan' || p.status === 'menurunkan' || p.status === 'menaikkan') {
    const halus = u * u * (3 - 2 * u);
    const bobot = u < 0.82 ? 1 : Math.max(0, 1 - (u - 0.82) / 0.18);
    aturTargetTangan(p.aktor, null, {
      x: -0.42 - halus * 0.62, y: 1.72 - halus * 0.30, z: 0.20 + halus * 0.30, bobot
    }, 'cuanki');
    return;
  }
  if (typeof lepasTargetTangan === 'function') lepasTargetTangan(p.aktor, 'cuanki');
}

function _aturApiKomporCuanki(p, nyala, waktu = 0) {
  const api = p.pikulan && p.pikulan.userData ? p.pikulan.userData.apiKompor : null;
  if (!api) return;
  api.visible = Boolean(nyala);
  if (nyala && api.scale) {
    const kedip = 1 + Math.sin(waktu * 13.0 + p.fase) * 0.10 + Math.sin(waktu * 29.0) * 0.05;
    api.scale.set(1, kedip, 1);
  }
}

// Mulai berhenti melayani. Pedagang pikulan masuk fase 'menurunkan' dulu:
// pikulan diturunkan sampai ke tanah baru jongkok melayani. Pedagang
// gerobak langsung melayani seperti sebelumnya.
function _mulaiMelayaniPedagang(p, durasi) {
  p.timerLayani = durasi;
  p.jumlahSinggah++;
  p.waktuTransisi = 0;
  p.status = p.pikulan ? 'menurunkan' : 'melayani';
}

function bersihkanPedagangKeliling() {
  for (const p of DAFTAR_PEDAGANG_KELILING) {
    if (p.aktor && p.aktor.parent && typeof p.aktor.parent.remove === 'function') p.aktor.parent.remove(p.aktor);
    if (p.gerobak && p.gerobak.parent && typeof p.gerobak.parent.remove === 'function') p.gerobak.parent.remove(p.gerobak);
  }
  DAFTAR_PEDAGANG_KELILING.length = 0;
  _GRAF_PEDAGANG_CACHE = null;
}

function apakahAktorPedagangKeliling(aktor) {
  return Boolean(aktor && aktor.userData && aktor.userData.peranPedagangKeliling);
}

function inisialisasiPedagangKeliling(THREE, induk, daftarAktorFn) {
  bersihkanPedagangKeliling();
  _THREE_PEDAGANG = THREE;
  if (!THREE || !induk || typeof buatKarakter !== 'function' || typeof DAFTAR_TOKOH === 'undefined') {
    return DAFTAR_PEDAGANG_KELILING;
  }

  const graf = _bangunGrafPedagang();
  const adaGraf = graf.simpul.length >= 2;

  for (let i = 0; i < KONFIG_PEDAGANG_KELILING.length; i++) {
    const cfg = KONFIG_PEDAGANG_KELILING[i];
    const dt = DAFTAR_TOKOH.find(tk => tk && tk.nama === cfg.namaTokoh);
    if (!dt) continue;

    const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 1.0) : 0.72;
    const simpulMulai = adaGraf ? _cariSimpulTerdekat(graf, cfg.startX, cfg.startZ) : 0;
    const simpulTujuanAwal = adaGraf ? _cariSimpulTerdekat(graf, cfg.tujuanAwal[0], cfg.tujuanAwal[1]) : 0;
    let rute = adaGraf ? _cariJalurPedagang(graf, simpulMulai, simpulTujuanAwal) : [];
    if (rute.length < 2 && adaGraf) rute = _pilihRuteAcak(graf, simpulMulai);

    // Posisi awal tepat di pinggir luar jalan (bebas jalur mobil & selokan!)
    // mengikuti poliline jalur kering, bukan interpolasi garis lurus yang bisa
    // memotong sungai di samping jembatan.
    let sx = cfg.startX, sz = cfg.startZ, rotY = 0;
    if (adaGraf && rute.length >= 2) {
      const seg = _titikBahuJalan(graf, rute[0], rute[1]);
      // Mulai sedikit masuk dari persimpangan agar tidak pernah berdiri di tengah perempatan
      const segLen = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az) || 1;
      const awal = _titikSepanjangJalurPedagang(seg, Math.min(segLen * 0.42, Math.max(segLen * 0.12, 12.0)));
      if (awal && _titikDaratKeringPedagang(awal.x, awal.z)) {
        sx = awal.x;
        sz = awal.z;
        rotY = awal.rotY;
      }
    }
    const sy = _tinggiLantaiPedagang(sx, sz);

    const kRes = buatKarakter(THREE, { ...dt, lambai: false, ransel: false });
    const aktor = kRes.grup || kRes;
    aktor.scale.setScalar(sk);
    if (aktor.position && typeof aktor.position.set === 'function') aktor.position.set(sx, sy, sz);
    if (aktor.rotation) {
      if (typeof aktor.rotation.set === 'function') aktor.rotation.set(0, rotY, 0);
      aktor.rotation.y = rotY;
    }
    aktor.userData = aktor.userData || {};
    aktor.userData.nama = cfg.label;
    aktor.userData.namaTokoh = dt.nama;
    aktor.userData.dinamis = true;
    aktor.userData.peranPedagangKeliling = true;
    aktor.userData.idPedagangKeliling = cfg.id;
    aktor.userData.lokasi = 'Keliling Peta';
    induk.add(aktor);
    if (typeof daftarAktorFn === 'function') daftarAktorFn(aktor);

    let gerobak = null;
    let pikulan = null;
    if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI[cfg.properti]) {
      if (cfg.jenisAlat === 'gerobak') {
        const fx = Math.sin(rotY), fz = Math.cos(rotY);
        gerobak = buatProperti(cfg.properti, THREE, induk, {
          x: sx + fx * cfg.jarakGerobak,
          y: sy,
          z: sz + fz * cfg.jarakGerobak,
          putarY: rotY,
          tanpaLOD: true
        });
        if (gerobak) {
          gerobak.userData = gerobak.userData || {};
          gerobak.userData.dinamis = true;
          gerobak.userData.pemilikPedagang = cfg.id;
        }
      } else if (cfg.jenisAlat === 'pikulan') {
        // Pasang pikulanCuanki tepat di atas BAHU KANAN (-X pada sendi.badan) agar ikut bergoyang alami!
        const bahuInduk = (aktor.userData.sendi && aktor.userData.sendi.badan) ? aktor.userData.sendi.badan : aktor;
        pikulan = buatProperti(cfg.properti, THREE, bahuInduk, {
          x: -0.40, y: 0.70, z: 0.02,
          tanpaLOD: true
        });
        if (pikulan) {
          pikulan.userData = pikulan.userData || {};
          pikulan.userData.pemilikPedagang = cfg.id;
          // Mangkok cuanki nyata di tangan kiri, hanya tampil saat melayani
          const sikuKiri = aktor.userData.sendi && aktor.userData.sendi.lenganKiri
            ? aktor.userData.sendi.lenganKiri.siku : null;
          if (sikuKiri && DAFTAR_PROPERTI.mangkokCuanki) {
            const mangkok = buatProperti('mangkokCuanki', THREE, sikuKiri, {
              x: 0, y: -0.40, z: 0.06, tanpaLOD: true
            });
            if (mangkok) {
              mangkok.visible = false;
              pikulan.userData.mangkokSaji = mangkok;
            }
          }
        }
      }
    }

    DAFTAR_PEDAGANG_KELILING.push({
      ...cfg,
      aktor,
      gerobak,
      pikulan,
      x: sx, y: sy, z: sz,
      rotY,
      rute,
      idxRute: 0,
      simpulSaatIni: simpulMulai,
      status: 'berjalan', // 'berjalan' | 'menurunkan' | 'melayani' | 'menaikkan' (pikulan)
      timerLayani: 0,
      waktuTransisi: 0,
      turunPikulan: 0,
      jarakTempuh: 0,
      jumlahSinggah: 0,
      tujuanNama: (adaGraf && graf.simpul[rute[rute.length - 1]]) ? graf.simpul[rute[rute.length - 1]].nama : 'Peta',
      fase: i * 1.4
    });
  }

  return DAFTAR_PEDAGANG_KELILING;
}

// Lentera pedagang: gerobak punya tiang lentera di sudut depan, pikulan
// cuanki lentera tergantung di ujung depan pikulan. Cahaya hangat menyala
// otomatis saat gelap (auto deteksi) + partikel debu + kedip halus,
// menerangi dagangan dan jalan di depan saat berjalan maupun melayani.
function _perbaruiLenteraPedagang(p, step) {
  if (!_THREE_PEDAGANG || typeof buatLampuPeran !== 'function' || !p) return;
  if (!p.lenteraPedagang) {
    if (p.gerobak) {
      p.lenteraPedagang = buatLampuPeran(_THREE_PEDAGANG, {
        jenis: 'lentera', induk: p.gerobak,
        posisi: { x: 0.50, y: 0.98, z: 0.64 },
        tinggiTiang: 0.80,
        panjangBerkas: 3.6, radiusJauh: 1.55, kemiringan: 0.82,
        jumlahPartikel: 45,
        indukPool: p.gerobak,
        pool: { x: 0.26, y: 0.04, z: 1.30, radius: 1.35, skalaZ: 1.30, opacity: 0.32 }
      });
    } else if (p.pikulan) {
      p.lenteraPedagang = buatLampuPeran(_THREE_PEDAGANG, {
        jenis: 'lentera', induk: p.pikulan,
        posisi: { x: 0, y: -0.10, z: 1.04 },
        tinggiTiang: 0,
        panjangBerkas: 3.2, radiusJauh: 1.35, kemiringan: 0.72,
        jumlahPartikel: 40,
        indukPool: p.pikulan,
        pool: { x: 0, y: -1.72, z: 1.75, radius: 1.15, skalaZ: 1.30, opacity: 0.28 }
      });
    } else return;
  }
  p.lenteraPedagang.perbarui(step, 0.35);
}

function perbaruiPedagangKeliling(dt = 0.016, waktu = 0) {
  if (!DAFTAR_PEDAGANG_KELILING.length) return;
  const step = Math.min(0.1, Math.max(0.001, Number.isFinite(dt) ? dt : 0.016));
  const pemakamanAktif = typeof SISTEM_PEMAKAMAN !== 'undefined' && SISTEM_PEMAKAMAN.aktif;
  const graf = _GRAF_PEDAGANG_CACHE || _bangunGrafPedagang();
  const fAnim = typeof animasikan === 'function' ? animasikan : null;

  for (let i = 0; i < DAFTAR_PEDAGANG_KELILING.length; i++) {
    const p = DAFTAR_PEDAGANG_KELILING[i];
    if (!p || !p.aktor || !p.aktor.position) continue;

    _perbaruiLenteraPedagang(p, step);
    if (pemakamanAktif) {
      if (typeof lepasTargetTangan === 'function') lepasTargetTangan(p.aktor, 'cuanki');
      if (fAnim) fAnim(p.aktor, 'diam', waktu + p.fase, step);
      continue;
    }

    // 1. CEK STATUS TERTABRAK / TERJATUH / PINGSAN / TEWAS / DIEVAKUASI MEDIS / BERTARUNG:
    // Jangan pernah menimpa posisi/rotasi/animasi aktor saat sistem pertarungan/medis memegangnya!
    const infoKondisi = _pedagangSedangTerkendala(p.aktor);
    if (infoKondisi.terkendala) {
      if (typeof lepasTargetTangan === 'function') lepasTargetTangan(p.aktor, 'cuanki');
      p.tertabrak = true;
      p.status = 'terganggu';
      // Parkirkan gerobak diam di tempat & miringkan ringan bila pedagang terjatuh/pingsan/tewas
      if (p.gerobak && p.gerobak.rotation) {
        const miring = (infoKondisi.kondisi === 'terjatuh' || infoKondisi.kondisi === 'pingsan' || infoKondisi.kondisi === 'tewas' || infoKondisi.kondisi === 'ditangani_medis');
        p.gerobak.rotation.x = 0;
        p.gerobak.rotation.z = miring ? 0.22 : 0;
      }
      continue;
    }

    // 2. Pulih setelah tertabrak / keluar dari Rumah Sakit: tegakkan gerobak & lanjut dari pinggir jalan!
    if (p.tertabrak) {
      p.tertabrak = false;
      if (p.gerobak && p.gerobak.rotation) p.gerobak.rotation.z = 0;
      const ax = p.aktor.position.x, az = p.aktor.position.z;
      const gx = p.gerobak && p.gerobak.position ? p.gerobak.position.x : ax;
      const gz = p.gerobak && p.gerobak.position ? p.gerobak.position.z : az;
      const simpulDekat = _cariSimpulTerdekat(graf, ax, az);
      p.simpulSaatIni = simpulDekat;
      p.rute = _pilihRuteAcak(graf, simpulDekat);
      p.idxRute = 0;
      // Bila pedagang pulih jauh dari gerobak (mis. selesai dirawat di Rumah Sakit), rapatkan kembali di pinggir jalan
      if (Math.hypot(ax - gx, az - gz) > 14.0 || !_amanBerjualanDiPinggir(ax, az, p)) {
        const segPulih = p.rute.length >= 2 ? _titikBahuJalan(graf, p.rute[0], p.rute[1]) : null;
        const titikPulih = segPulih
          ? _titikSepanjangJalurPedagang(segPulih, Math.hypot(segPulih.bx - segPulih.ax, segPulih.bz - segPulih.az) * 0.12)
          : null;
        if (titikPulih && _titikDaratKeringPedagang(titikPulih.x, titikPulih.z)) {
          p.x = titikPulih.x;
          p.z = titikPulih.z;
          p.rotY = titikPulih.rotY;
        } else {
          p.x = ax; p.z = az;
        }
      } else {
        p.x = ax; p.z = az;
      }
      p.y = _tinggiLantaiPedagang(p.x, p.z);
      p.status = 'berjalan';
      p.waktuTransisi = 0;
      if (p.pikulan) { _terapkanTurunPikulan(p, 0); _aturApiKomporCuanki(p, false); }
    }

    // 3. PEMULIHAN AIR: bila posisi pedagang terlanjur basah (rute lama di
    // samping jembatan, terdorong, banjir naik, pulih perawatan di titik
    // basah), pindahkan ke titik jalur kering terdekat sebelum status apa pun
    // dilanjutkan. Aktor yang digeser sistem lain ke air ditarik kembali.
    if (!_titikDaratKeringPedagang(p.x, p.z)) {
      if (_pulihkanPedagangKeDarat(p, graf)) {
        if (fAnim) fAnim(p.aktor, p.animJalan, waktu + p.fase, step);
        continue;
      }
    } else if (p.aktor.position
      && Math.hypot(p.aktor.position.x - p.x, p.aktor.position.z - p.z) > 2.0
      && !_titikDaratKeringPedagang(p.aktor.position.x, p.aktor.position.z)) {
      p.y = _tinggiLantaiPedagang(p.x, p.z);
      p.aktor.position.set(p.x, p.y, p.z);
    }

    // Fase transisi pikulan: penjual berhenti penuh, tidak melangkah dan
    // tidak jongkok melayani sebelum pikulan selesai diturunkan/dinaikkan.
    if (p.status === 'menurunkan' || p.status === 'menaikkan') {
      const menurunkan = p.status === 'menurunkan';
      // Bila titik berhenti ternyata tidak aman, batalkan layanan: naikkan
      // kembali pikulan sampai ke bahu baru berjalan.
      if (menurunkan && !_amanBerjualanDiPinggir(p.x, p.z, p)) {
        p.status = 'menaikkan';
        p.waktuTransisi = (1 - (p.turunPikulan || 0)) * DURASI_TRANSISI_PIKULAN;
      }
      p.waktuTransisi = (p.waktuTransisi || 0) + step;
      const progres = Math.min(1, p.waktuTransisi / DURASI_TRANSISI_PIKULAN);
      _terapkanTurunPikulan(p, p.status === 'menurunkan' ? progres : 1 - progres);
      _aturApiKomporCuanki(p, false);
      if (p.pikulan && p.pikulan.rotation) {
        // Ayunan sisa mengecil seiring pikulan mendekati tanah/bahu
        const sisa = Math.sin(progres * Math.PI);
        p.pikulan.rotation.x = Math.sin(waktu * 2.2 + p.fase) * 0.02 * sisa;
        p.pikulan.rotation.z = Math.cos(waktu * 1.7 + p.fase) * 0.014 * sisa;
      }
      _aturPeganganCuanki(p);
      if (fAnim) fAnim(p.aktor, p.status === 'menurunkan' ? 'turunkan_cuanki' : 'naikkan_cuanki', p.waktuTransisi, step);
      if (progres >= 1) {
        p.waktuTransisi = 0;
        if (p.status === 'menurunkan') {
          _terapkanTurunPikulan(p, 1);
          p.status = 'melayani';
        } else {
          _terapkanTurunPikulan(p, 0);
          p.status = 'berjalan';
        }
      }
      continue;
    }

    if (p.status === 'melayani') {
      // Jangan pernah berhenti berjualan di tengah aspal / perempatan!
      if (!_amanBerjualanDiPinggir(p.x, p.z, p)) {
        if (p.pikulan) {
          // Naikkan pikulan ke bahu dulu, baru berjalan (tidak menyeret)
          p.status = 'menaikkan';
          p.waktuTransisi = 0;
          _aturApiKomporCuanki(p, false);
          continue;
        }
        p.status = 'berjalan';
      } else {
        p.timerLayani -= step;
        if (p.pikulan) {
          _terapkanTurunPikulan(p, 1);
          _aturApiKomporCuanki(p, true, waktu);
        }
        if (p.pikulan && p.pikulan.rotation) {
          p.pikulan.rotation.x = Math.sin(waktu * 2.2 + p.fase) * 0.006;
          p.pikulan.rotation.z = Math.cos(waktu * 1.7 + p.fase) * 0.005;
        }
        _aturPeganganCuanki(p);
        if (fAnim) fAnim(p.aktor, p.animLayani, waktu + p.fase, step);
        if (p.timerLayani <= 0) {
          // Pilih tujuan ACAK baru di seluruh Pulau Utama!
          p.rute = _pilihRuteAcak(graf, p.simpulSaatIni);
          p.idxRute = 0;
          const tujuanAkhir = graf.simpul[p.rute[p.rute.length - 1]];
          p.tujuanNama = (tujuanAkhir && tujuanAkhir.nama) ? tujuanAkhir.nama : 'Seluruh Peta';
          if (p.pikulan) {
            // Api padam, pikulan naik ke bahu selesai dulu baru melangkah
            _aturApiKomporCuanki(p, false);
            p.status = 'menaikkan';
            p.waktuTransisi = 0;
          } else {
            p.status = 'berjalan';
          }
        }
        continue;
      }
    }

    // Mode 'berjalan': mengikuti ruas jalan/setapak menuju simpul tujuan acak
    if (!p.rute || p.rute.length < 2 || p.idxRute >= p.rute.length - 1) {
      p.rute = _pilihRuteAcak(graf, p.simpulSaatIni);
      p.idxRute = 0;
      if (p.rute.length < 2) {
        if (fAnim) fAnim(p.aktor, p.animLayani, waktu + p.fase, step);
        continue;
      }
    }

    const idxA = p.rute[p.idxRute];
    const idxB = p.rute[p.idxRute + 1];
    const seg = _titikBahuJalan(graf, idxA, idxB);
    const lenSeg = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az) || 1;
    const langkah = p.kecepatan * step;

    if (seg.basah || !seg.titik || seg.titik.length < 2) {
      // Ruas tanpa jalur kering tidak pernah dilalui: pilih rute lain.
      p.simpulSaatIni = idxA;
      p.rute = _pilihRuteAcak(graf, idxA);
      p.idxRute = 0;
      p._kunciSegmen = '';
      if (fAnim) fAnim(p.aktor, p.animJalan, waktu + p.fase, step);
      continue;
    }

    // Masuk ruas baru: tentukan titik poliline terdekat sebagai pintu masuk.
    // Transisi diagonal dari ruas sebelumnya (persimpangan / pindah sisi)
    // wajib lolos cek air; bila diagonalnya memotong air, lewat titik simpul
    // jalan dulu, dan bila itu pun basah pedagang dirapatkan ke jalur kering.
    if (p._kunciSegmen !== `${idxA}:${idxB}`) {
      p._kunciSegmen = `${idxA}:${idxB}`;
      p._antreTitik = [];
      let idxMasuk = 0, jarakMasuk = Infinity;
      for (let k = 0; k < seg.titik.length; k++) {
        const d = Math.hypot(seg.titik[k].x - p.x, seg.titik[k].z - p.z);
        if (d < jarakMasuk) { jarakMasuk = d; idxMasuk = k; }
      }
      p._idxTitik = Math.min(idxMasuk + 1, seg.titik.length - 1);
      if (jarakMasuk > 2.5) {
        const pintu = seg.titik[idxMasuk];
        const simpulA = graf.simpul[idxA];
        if (_segmenDaratKeringPedagang(p.x, p.z, pintu.x, pintu.z)) {
          p._antreTitik.push({ x: pintu.x, z: pintu.z });
        } else if (simpulA
          && _titikDaratKeringPedagang(simpulA.x, simpulA.z)
          && _segmenDaratKeringPedagang(p.x, p.z, simpulA.x, simpulA.z)
          && _segmenDaratKeringPedagang(simpulA.x, simpulA.z, pintu.x, pintu.z)) {
          p._antreTitik.push({ x: simpulA.x, z: simpulA.z }, { x: pintu.x, z: pintu.z });
        } else {
          p.x = pintu.x;
          p.z = pintu.z;
        }
      }
    }

    const antre = Array.isArray(p._antreTitik) ? p._antreTitik : [];
    const target = antre.length ? antre[0] : seg.titik[Math.min(p._idxTitik || 1, seg.titik.length - 1)];
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const jarak = Math.hypot(dx, dz);

    if (jarak <= Math.max(0.5, langkah)) {
      p.x = target.x;
      p.z = target.z;
      p.jarakTempuh += jarak;
      if (antre.length) {
        antre.shift();
      } else if ((p._idxTitik || 1) >= seg.titik.length - 1) {
        // Ujung poliline ruas tercapai: simpul tujuan selesai dilalui.
        p.simpulSaatIni = idxB;
        p.idxRute++;
        p._kunciSegmen = '';
        if (p.idxRute >= p.rute.length - 1) {
          // Hanya berhenti melayani bila posisi benar-benar darat kering aman
          // di pinggir jalan (bukan aspal, persimpangan, dek, atau tepi air)!
          if (_amanBerjualanDiPinggir(p.x, p.z, p)) {
            _mulaiMelayaniPedagang(p, 4.2 + Math.random() * 3.8);
          } else {
            p.rute = _pilihRuteAcak(graf, p.simpulSaatIni);
            p.idxRute = 0;
          }
        } else if (Math.random() < 0.22 && lenSeg > 14 && _amanBerjualanDiPinggir(p.x, p.z, p)) {
          // Sesekali berhenti di pinggir jalan kering aman untuk menawarkan dagangan
          _mulaiMelayaniPedagang(p, 2.8 + Math.random() * 2.4);
        }
      } else {
        p._idxTitik++;
      }
    } else {
      const inv = 1 / jarak;
      const nxBaru = p.x + dx * inv * langkah;
      const nzBaru = p.z + dz * inv * langkah;
      // Penjaga terakhir per langkah: jangan pernah melangkah masuk air.
      if (!_jejakDaratKeringPedagang(nxBaru, nzBaru, -dz * inv, dx * inv)) {
        if (_pulihkanPedagangKeDarat(p, graf)) {
          if (fAnim) fAnim(p.aktor, p.animJalan, waktu + p.fase, step);
          continue;
        }
      } else {
        p.x = nxBaru;
        p.z = nzBaru;
        p.jarakTempuh += langkah;
        const targetRot = Math.atan2(dx, dz);
        p.rotY += _sudutTerpendek(p.rotY, targetRot) * Math.min(1, step * 5.2);
        if (p.gerobak) _putarRodaGerobak(p.gerobak, langkah);
      }
    }

    p.y = _tinggiLantaiPedagang(p.x, p.z);
    p.aktor.position.set(p.x, p.y, p.z);
    if (p.aktor.rotation) p.aktor.rotation.y = p.rotY;

    // Posisi gerobak tepat di depan kedua tangan pedagang & menempel kontur jalan
    if (p.gerobak && p.gerobak.position) {
      const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
      // Gerobak tidak boleh berayun keluar dek/tepi kering saat pedagang
      // berbelok menyusut ke jembatan: rapatkan jaraknya sampai kering.
      let jarakG = p.jarakGerobak;
      const gerobakKering = d => _jejakDaratKeringPedagang(p.x + fx * d, p.z + fz * d, fz, -fx, 0.8);
      while (jarakG > 0.3 && !gerobakKering(jarakG)) jarakG *= 0.7;
      if (!gerobakKering(jarakG)) jarakG = 0;
      const gx = p.x + fx * jarakG;
      const gz = p.z + fz * jarakG;
      const gy = _tinggiLantaiPedagang(gx, gz);
      p.gerobak.position.set(gx, gy, gz);
      if (p.gerobak.rotation) {
        p.gerobak.rotation.y = p.rotY;
        // Kemiringan gerobak mengikuti tanjakan/turunan jalan/jembatan!
        p.gerobak.rotation.x = Math.max(-0.12, Math.min(0.12, Math.atan2(p.y - gy, Math.max(0.3, jarakG))));
      }
    }

    // Berjalan hanya setelah pikulan selesai naik ke bahu (fase 'menaikkan');
    // di sini pikulan terkunci di bahu dan api kompor padam.
    if (p.pikulan) { _terapkanTurunPikulan(p, 0); _aturApiKomporCuanki(p, false); }
    // Ayunan halus bambu pikulan Cuanki seirama langkah
    if (p.pikulan && p.pikulan.rotation) {
      p.pikulan.rotation.x = Math.sin(waktu * 4.2 + p.fase) * 0.048;
      p.pikulan.rotation.z = Math.sin(waktu * 2.1 + p.fase) * 0.026;
    }

    _aturPeganganCuanki(p);
    if (fAnim) fAnim(p.aktor, p.animJalan, waktu + p.fase, step);
  }
}

function ambilRingkasanPedagangKeliling() {
  const graf = _GRAF_PEDAGANG_CACHE;
  return {
    jumlah: DAFTAR_PEDAGANG_KELILING.length,
    simpulGraf: graf && graf.komponen ? graf.komponen.length : 0,
    pedagang: DAFTAR_PEDAGANG_KELILING.map(p => ({
      id: p.id,
      nama: p.label,
      status: p.status,
      x: +p.x.toFixed(1),
      y: +p.y.toFixed(2),
      z: +p.z.toFixed(1),
      tujuan: p.tujuanNama,
      jarakTempuh: +p.jarakTempuh.toFixed(1),
      singgah: p.jumlahSinggah
    }))
  };
}
