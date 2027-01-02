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
// ============================================================================

const DAFTAR_PEDAGANG_KELILING = [];
let _GRAF_PEDAGANG_CACHE = null;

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

function _sudutTerpendek(dari, ke) {
  let d = (ke - dari) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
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

  _GRAF_PEDAGANG_CACHE = { simpul, tetangga, komponen: kompTerbaik };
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

// Pastikan pedagang berada di pinggir luar jalan (bebas badan aspal ±5.2m, selokan biru ±5.79..6.71m, & tiang lampu sudut ±7.4m!)
// Khusus di atas jembatan (tanpa selokan), berjalan di trotoar jembatan (±4.55m).
function _geserAmanPinggirJalan(cx, cz, nx, nz, jenis) {
  if (jenis !== 'raya') return { x: cx, z: cz, geser: 0 };
  const diJemb = typeof diJembatan === 'function' && diJembatan(cx, cz);
  const besaran = diJemb ? 4.55 : 8.55;
  const xKanan = cx + nx * besaran;
  const zKanan = cz + nz * besaran;
  const yKanan = _tinggiLantaiPedagang(xKanan, zKanan);
  const mukaAir = typeof MUKA_AIR === 'number' ? MUKA_AIR : -1.2;
  if (diJemb || yKanan >= mukaAir + 0.35) {
    return { x: xKanan, z: zKanan, geser: besaran };
  }
  // Bila sisi kanan dekat air/jurang, pindah otomatis ke sisi kiri yang kering
  const xKiri = cx - nx * besaran;
  const zKiri = cz - nz * besaran;
  const yKiri = _tinggiLantaiPedagang(xKiri, zKiri);
  if (yKiri >= mukaAir + 0.35) {
    return { x: xKiri, z: zKiri, geser: -besaran };
  }
  // Fallback tepi dalam aman (4.55m)
  return { x: cx + nx * 4.55, z: cz + nz * 4.55, geser: 4.55 };
}

// Offset aman ke pinggir luar jalan raya (luar aspal & luar selokan biru) atau tengah setapak
function _titikBahuJalan(graf, idxDari, idxKe) {
  const a = graf.simpul[idxDari];
  const b = graf.simpul[idxKe];
  if (!a || !b) return { ax: 0, az: 0, bx: 0, bz: 0, jenis: 'setapak', nama: '' };
  const sisi = (graf.tetangga[idxDari] || []).find(e => e.ke === idxKe);
  const jenis = sisi ? sisi.jenis : 'setapak';
  const dx = b.x - a.x, dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len, nz = dx / len;
  // Pilih satu sisi konsisten berdasarkan titik tengah segmen agar tidak menyeberang diagonal!
  const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
  const pMid = _geserAmanPinggirJalan(mx, mz, nx, nz, jenis);
  const geser = pMid.geser;
  return {
    ax: a.x + nx * geser, az: a.z + nz * geser,
    bx: b.x + nx * geser, bz: b.z + nz * geser,
    nx, nz,
    geser,
    jenis,
    nama: (sisi && sisi.nama) || b.nama || ''
  };
}

// Apakah posisi (x, z) aman untuk berhenti berjualan (tidak di badan aspal jalan raya / persimpangan!)
function _amanBerjualanDiPinggir(x, z) {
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
    let sx = cfg.startX, sz = cfg.startZ, rotY = 0;
    if (adaGraf && rute.length >= 2) {
      const seg = _titikBahuJalan(graf, rute[0], rute[1]);
      // Mulai sedikit masuk dari persimpangan agar tidak pernah berdiri di tengah perempatan
      const segLen = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az) || 1;
      const tInit = Math.min(0.42, Math.max(0.12, 12.0 / segLen));
      sx = seg.ax + (seg.bx - seg.ax) * tInit;
      sz = seg.az + (seg.bz - seg.az) * tInit;
      rotY = Math.atan2(seg.bx - seg.ax, seg.bz - seg.az);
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

function perbaruiPedagangKeliling(dt = 0.016, waktu = 0) {
  if (!DAFTAR_PEDAGANG_KELILING.length) return;
  const step = Math.min(0.1, Math.max(0.001, Number.isFinite(dt) ? dt : 0.016));
  const pemakamanAktif = typeof SISTEM_PEMAKAMAN !== 'undefined' && SISTEM_PEMAKAMAN.aktif;
  const graf = _GRAF_PEDAGANG_CACHE || _bangunGrafPedagang();
  const fAnim = typeof animasikan === 'function' ? animasikan : null;

  for (let i = 0; i < DAFTAR_PEDAGANG_KELILING.length; i++) {
    const p = DAFTAR_PEDAGANG_KELILING[i];
    if (!p || !p.aktor || !p.aktor.position) continue;

    if (pemakamanAktif) {
      if (fAnim) fAnim(p.aktor, 'diam', waktu + p.fase, step);
      continue;
    }

    // 1. CEK STATUS TERTABRAK / TERJATUH / PINGSAN / TEWAS / DIEVAKUASI MEDIS / BERTARUNG:
    // Jangan pernah menimpa posisi/rotasi/animasi aktor saat sistem pertarungan/medis memegangnya!
    const infoKondisi = _pedagangSedangTerkendala(p.aktor);
    if (infoKondisi.terkendala) {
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
      if (Math.hypot(ax - gx, az - gz) > 14.0 || !_amanBerjualanDiPinggir(ax, az)) {
        const segPulih = p.rute.length >= 2 ? _titikBahuJalan(graf, p.rute[0], p.rute[1]) : null;
        if (segPulih) {
          p.x = segPulih.ax + (segPulih.bx - segPulih.ax) * 0.12;
          p.z = segPulih.az + (segPulih.bz - segPulih.az) * 0.12;
          p.rotY = Math.atan2(segPulih.bx - segPulih.ax, segPulih.bz - segPulih.az);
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

    // Fase transisi pikulan: penjual berhenti penuh, tidak melangkah dan
    // tidak jongkok melayani sebelum pikulan selesai diturunkan/dinaikkan.
    if (p.status === 'menurunkan' || p.status === 'menaikkan') {
      const menurunkan = p.status === 'menurunkan';
      // Bila titik berhenti ternyata tidak aman, batalkan layanan: naikkan
      // kembali pikulan sampai ke bahu baru berjalan.
      if (menurunkan && !_amanBerjualanDiPinggir(p.x, p.z)) {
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
      if (!_amanBerjualanDiPinggir(p.x, p.z)) {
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
    // Saat berpindah ruas jalan di persimpangan, rapatkan posisi ke pinggir luar segmen baru (cegah potong diagonal tengah jalan!)
    const lenSeg = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az) || 1;
    let tx = seg.bx, tz = seg.bz;
    if (p._kunciSegmen !== `${idxA}:${idxB}`) {
      p._kunciSegmen = `${idxA}:${idxB}`;
      if (Math.hypot(p.x - seg.ax, p.z - seg.az) > 1.8 && Math.hypot(p.x - seg.bx, p.z - seg.bz) > 2.2) {
        p._menujuAwalSegmen = true;
      } else {
        p._menujuAwalSegmen = false;
      }
    }
    if (p._menujuAwalSegmen) {
      tx = seg.ax; tz = seg.az;
      if (Math.hypot(tx - p.x, tz - p.z) <= 1.2) {
        p._menujuAwalSegmen = false;
        tx = seg.bx; tz = seg.bz;
      }
    }
    const dx = tx - p.x;
    const dz = tz - p.z;
    const jarak = Math.hypot(dx, dz);
    const langkah = p.kecepatan * step;

    if (!p._menujuAwalSegmen && jarak <= Math.max(0.55, langkah)) {
      p.x = seg.bx;
      p.z = seg.bz;
      p.jarakTempuh += jarak;
      p.simpulSaatIni = idxB;
      p.idxRute++;
      p._kunciSegmen = '';
      if (p.idxRute >= p.rute.length - 1) {
        // Hanya berhenti melayani bila posisi benar-benar aman di pinggir jalan (bukan di tengah aspal!)
        if (_amanBerjualanDiPinggir(p.x, p.z)) {
          _mulaiMelayaniPedagang(p, 4.2 + Math.random() * 3.8);
        } else {
          p.rute = _pilihRuteAcak(graf, p.simpulSaatIni);
          p.idxRute = 0;
        }
      } else if (Math.random() < 0.22 && lenSeg > 14 && _amanBerjualanDiPinggir(p.x, p.z)) {
        // Sesekali berhenti di pinggir jalan aman untuk menawarkan dagangan
        _mulaiMelayaniPedagang(p, 2.8 + Math.random() * 2.4);
      }
    } else if (p._menujuAwalSegmen && jarak <= Math.max(0.6, langkah)) {
      p.x = tx;
      p.z = tz;
      p._menujuAwalSegmen = false;
    } else {
      const inv = 1 / jarak;
      p.x += dx * inv * langkah;
      p.z += dz * inv * langkah;
      p.jarakTempuh += langkah;
      const targetRot = Math.atan2(dx, dz);
      p.rotY += _sudutTerpendek(p.rotY, targetRot) * Math.min(1, step * 5.2);
      if (p.gerobak) _putarRodaGerobak(p.gerobak, langkah);
    }

    p.y = _tinggiLantaiPedagang(p.x, p.z);
    p.aktor.position.set(p.x, p.y, p.z);
    if (p.aktor.rotation) p.aktor.rotation.y = p.rotY;

    // Posisi gerobak tepat di depan kedua tangan pedagang & menempel kontur jalan
    if (p.gerobak && p.gerobak.position) {
      const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
      const gx = p.x + fx * p.jarakGerobak;
      const gz = p.z + fz * p.jarakGerobak;
      const gy = _tinggiLantaiPedagang(gx, gz);
      p.gerobak.position.set(gx, gy, gz);
      if (p.gerobak.rotation) {
        p.gerobak.rotation.y = p.rotY;
        // Kemiringan gerobak mengikuti tanjakan/turunan jalan/jembatan!
        p.gerobak.rotation.x = Math.max(-0.22, Math.min(0.22, Math.atan2(p.y - gy, p.jarakGerobak)));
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
