// ============================================================================
// SISTEM PENGELOLAAN SAMPAH, PETUGAS KEBERSIHAN & SIKLUS BANJIR
// (sistem/pengelolaan_sampah.js)
// Tahap 4:
// - Men-spawn 3 Penyapu Jalan (memegang sapuJalan), 2 Penarik Sampah (mendorong
//   gerobakSampah ke TPA Sampah), & 3 Pengelola Sampah (di TPA Sampah, Pabrik
//   Daur Ulang, dan Insinerator Sampah).
// - Memunculkan visual tumpukanSampah di pinggir jalan & bantaran sungai saat
//   warga membuang sampah sembarangan (atau mode Sampah aktif), lalu hilang
//   kembali saat dibersihkan petugas.
// - Terhubung langsung dengan STATE_SAMPAH -> sumbatanPersen -> tinggi banjir
//   saat cuaca Hujan/Badai/Banjir.
// ============================================================================

const DAFTAR_PETUGAS_SAMPAH = [];
const DAFTAR_TUMPUKAN_SAMPAH_PETA = [];

const _STATE_SIKLUS_SAMPAH = {
  timerBuang: 0,
  timerBersih: 0,
  timerOlah: 0,
  jumlahBuangBenar: 0,
  jumlahBuangSembarangan: 0,
  terpasang: false
};

// Titik spawn petugas (di tepi jalan/fasilitas bersih, bebas tabrakan badan jalan)
const POS_PENYAPU_JALAN = [
  { id: 'penyapu_warung', lokasi: 'Warung', x1: -58, z1: -19.5, x2: -42, z2: -19.5, rot: 0 },
  { id: 'penyapu_pasar', lokasi: 'Pasar', x1: 31.5, z1: -26, x2: 48.5, z2: -26, rot: 0 },
  { id: 'penyapu_pusat_kota', lokasi: 'Pusat kota', x1: 48, z1: -73.5, x2: 72, z2: -73.5, rot: 0 }
];

// Penarik gerobak: path khusus titik kumpul/TPS -> jalan raya (lajur kiri) ->
// Jembatan Laut TPA -> gerbang TPA -> area bongkar, bongkar muat, kembali kosong.
const POS_PENARIK_SAMPAH = [
  { id: 'penarik_kota_tpa', lokasi: 'TPS Timur - TPA', namaKumpul: 'TPS Timur',
    kumpul: { x: 148, z: -19.5 }, jalanMasuk: { x: 148, z: -13.5 }, bongkar: { x: 528.5, z: 114.5 } },
  { id: 'penarik_tpa', lokasi: 'Pulau TPA Sampah', namaKumpul: 'Titik Kumpul Pulau TPA',
    kumpul: { x: 548, z: 123.5 }, jalanMasuk: { x: 548, z: 130.5 }, bongkar: { x: 530.5, z: 114.5 } }
];

const POS_PENGELOLA_SAMPAH = [
  { id: 'pengelola_tpa', lokasi: 'TPA Sampah', tujuan: 'tpa', x: 540.0, z: 115.2, rot: Math.PI },
  { id: 'pengelola_daur_ulang', lokasi: 'Pabrik Daur Ulang', tujuan: 'daur_ulang', x: 591.2, z: 116.5, rot: Math.PI },
  { id: 'pengelola_insinerator', lokasi: 'Insinerator Sampah', tujuan: 'bakar', x: 489.0, z: 116.0, rot: Math.PI }
];

// Titik pengumpulan (TPS) tujuan mobil sampah: tong penyapu di bahu jalan
// jalanX/jalanZ = titik rute di sumbu jalan; parkirX/parkirZ = bahu selatan
// (tepi aspal z=-13,2) tempat truk benar-benar berhenti memuat, sejajar jalan
// dan tidak menutup lajur/persimpangan. Tong berada di sisi selatan.
const TPS_MOBIL_SAMPAH = [
  { nama: 'TPS Pasar', tongX: 40, tongZ: -24.1, jalanX: 40, jalanZ: -8, parkirX: 40, parkirZ: -11.7 },
  { nama: 'TPS Warung', tongX: -50, tongZ: -17.6, jalanX: -50, jalanZ: -8, parkirX: -50, parkirZ: -11.7 },
  { nama: 'TPS Timur', tongX: 176, tongZ: -19.2, jalanX: 176, jalanZ: -8, parkirX: 176, parkirZ: -11.7 }
];
// Path khusus internal TPA (lajur gerbang -> bongkar -> putar barat -> keluar)
const JALUR_TPA = {
  parkir: { x: 534, z: 118.6 }, bongkar: { x: 534, z: 113 },
  putar: [{ x: 530, z: 110.8 }, { x: 526.5, z: 113 }, { x: 526.5, z: 118 }, { x: 530, z: 121.5 }, { x: 530, z: 132.3 }],
  masuk: [{ x: 534, z: 128 }, { x: 534, z: 121.5 }, { x: 534, z: 118.6 }],
  parkirUlang: [{ x: 530, z: 110.8 }, { x: 526.5, z: 113 }, { x: 526.5, z: 118 }, { x: 530, z: 121.5 },
    { x: 530, z: 124.5 }, { x: 534, z: 124.5 }, { x: 534, z: 121.5 }, { x: 534, z: 118.6 }]
};
// Rute tugas patroli pengelola per fasilitas (jalan kaki antar titik + kerja)
const TUGAS_PENGELOLA = {
  tpa: [
    { x: 540, z: 115.2, anim: 'kelola_sampah_tpst', durasi: 7 },
    { x: 546.5, z: 117.5, anim: 'kelola_sampah_tpst', durasi: 7 },
    { x: 526.5, z: 116, anim: 'lapor_radio_ht', durasi: 4 },
    { x: 526.5, z: 107, anim: 'jalan', durasi: 0 },
    { x: 522.8, z: 105.6, anim: 'kelola_sampah_tpst', durasi: 7 },
    { x: 526.5, z: 116, anim: 'jalan', durasi: 0 },
    { x: 524.5, z: 120, anim: 'diam', durasi: 4 }
  ],
  daur_ulang: [
    { x: 591, z: 110, anim: 'kelola_sampah_tpst', durasi: 8 },
    { x: 584, z: 114, anim: 'kelola_sampah_tpst', durasi: 6 },
    { x: 596, z: 114, anim: 'lapor_radio_ht', durasi: 4 },
    { x: 588, z: 119.8, anim: 'kelola_sampah_tpst', durasi: 6 }
  ],
  bakar: [
    { x: 489, z: 116, anim: 'kelola_sampah_tpst', durasi: 7 },
    { x: 491.2, z: 110.5, anim: 'kelola_sampah_tpst', durasi: 7 },
    { x: 484.2, z: 113, anim: 'kelola_sampah_tpst', durasi: 6 },
    { x: 489, z: 118.5, anim: 'lapor_radio_ht', durasi: 4 }
  ]
};
const _TRUK_SAMPAH = {
  truk: null, supir: null, kernet: null, fase: 'siaga', timer: 10, rute: [], indeks: 0,
  kecepatan: 0, tpsIdx: 0, subMuat: '', kantong: null, hud: null, muatanKg: 0,
  asap: null, burung: [], tumpukBongkar: null, pintuBuka: 0, perjalanan: 0
};

const TITIK_TUMPUKAN_JALAN = [
  [-54, -19.2], [-44, -19.2], [32, -19.2], [48, -19.2], [116, -19.2], [142, -19.2],
  [54, -73.2], [68, -73.2], [176, -19.2], [214, -19.2]
];

function _tinggiSampahLantai(x, z) {
  if (typeof tinggiPermukaanPeta === 'function') {
    const h = tinggiPermukaanPeta(x, z);
    if (Number.isFinite(h)) return Math.max(0.08, h);
  }
  return 0.14;
}


let _THREE_SAMPAH = null;
let _INDUK_SAMPAH = null;

// Gerak petugas dengan kolisi 3D agar tidak tembus lapak/pedagang/bangunan.
// Mengembalikan jarak tersisa ke target.
function _gerakPetugasSampah(p, tx, tz, kecepatan, step) {
  const pos = p.aktor.position;
  const dx = tx - pos.x, dz = tz - pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.05) return 0;
  const maju = Math.min(dist, kecepatan * step);
  let nx = pos.x + (dx / dist) * maju;
  let nz = pos.z + (dz / dist) * maju;
  let ny = _tinggiSampahLantai(nx, nz);
  if (typeof gerakDenganKolisi3D === 'function') {
    const sk = (p.aktor.scale && p.aktor.scale.y) || 0.72;
    const r3 = gerakDenganKolisi3D({
      x: pos.x, y: pos.y, z: pos.z, nx, nz, skala: sk,
      pijakanDasar: _tinggiSampahLantai,
      konteks: { abaikanAktor: p.aktor, rotY: Math.atan2(dx, dz) }
    });
    nx = r3.x; nz = r3.z; ny = Math.max(ny, r3.lantaiY || 0);
  }
  const bergerak = Math.hypot(nx - pos.x, nz - pos.z);
  pos.set(nx, ny, nz);
  if (p.aktor.rotation) {
    let beda = Math.atan2(dx, dz) - p.aktor.rotation.y;
    while (beda > Math.PI) beda -= Math.PI * 2;
    while (beda < -Math.PI) beda += Math.PI * 2;
    p.aktor.rotation.y += beda * Math.min(1, step * 8);
  }
  // Terhalang total (mis. lapak): geser menyamping agar tidak memaksa tembus
  if (bergerak < maju * 0.25 && dist > 0.6) {
    const sx = pos.x + (-dz / dist) * kecepatan * step * (p.arahGeser || 1);
    const sz = pos.z + (dx / dist) * kecepatan * step * (p.arahGeser || 1);
    if (typeof gerakDenganKolisi3D === 'function') {
      const sk = (p.aktor.scale && p.aktor.scale.y) || 0.72;
      const r3 = gerakDenganKolisi3D({ x: pos.x, y: pos.y, z: pos.z, nx: sx, nz: sz, skala: sk,
        pijakanDasar: _tinggiSampahLantai, konteks: { abaikanAktor: p.aktor, rotY: p.aktor.rotation.y } });
      if (Math.hypot(r3.x - pos.x, r3.z - pos.z) < kecepatan * step * 0.25) p.arahGeser = -(p.arahGeser || 1);
      pos.set(r3.x, Math.max(_tinggiSampahLantai(r3.x, r3.z), r3.lantaiY || 0), r3.z);
    }
  }
  return Math.hypot(tx - pos.x, tz - pos.z);
}

// Efek debu sapuan: partikel kecil beterbangan dari ujung sapu yang digosok.
function _buatDebuSapu() {
  if (!_THREE_SAMPAH || !_INDUK_SAMPAH) return null;
  const N = 48;
  const geo = new _THREE_SAMPAH.BufferGeometry();
  const arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) arr[i * 3 + 1] = -50;
  geo.setAttribute('position', new _THREE_SAMPAH.BufferAttribute(arr, 3));
  const mat = new _THREE_SAMPAH.PointsMaterial({ color: 0xd8c9a3, size: 0.10, transparent: true, opacity: 0.55, depthWrite: false });
  const titik = new _THREE_SAMPAH.Points(geo, mat);
  titik.frustumCulled = false;
  titik.userData.dinamis = true;
  _INDUK_SAMPAH.add(titik);
  return { titik, arr, vel: new Float32Array(N * 3), umur: new Float32Array(N), indeks: 0, N };
}

function _semburDebuSapu(debu, x, y, z, arahX, arahZ, kuat) {
  if (!debu) return;
  for (let k = 0; k < 3; k++) {
    const i = debu.indeks; debu.indeks = (debu.indeks + 1) % debu.N;
    debu.arr[i * 3] = x + (Math.random() - 0.5) * 0.35;
    debu.arr[i * 3 + 1] = y + Math.random() * 0.06;
    debu.arr[i * 3 + 2] = z + (Math.random() - 0.5) * 0.35;
    debu.vel[i * 3] = arahX * kuat * (0.4 + Math.random() * 0.7);
    debu.vel[i * 3 + 1] = 0.25 + Math.random() * 0.45;
    debu.vel[i * 3 + 2] = arahZ * kuat * (0.4 + Math.random() * 0.7);
    debu.umur[i] = 0.55 + Math.random() * 0.4;
  }
}

function _perbaruiDebuSapu(debu, step) {
  if (!debu) return;
  for (let i = 0; i < debu.N; i++) {
    if (debu.umur[i] <= 0) continue;
    debu.umur[i] -= step;
    if (debu.umur[i] <= 0) { debu.arr[i * 3 + 1] = -50; continue; }
    debu.arr[i * 3] += debu.vel[i * 3] * step;
    debu.arr[i * 3 + 1] += debu.vel[i * 3 + 1] * step;
    debu.arr[i * 3 + 2] += debu.vel[i * 3 + 2] * step;
    debu.vel[i * 3 + 1] -= 0.55 * step;
    debu.vel[i * 3] *= (1 - step * 1.6);
    debu.vel[i * 3 + 2] *= (1 - step * 1.6);
  }
  debu.titik.geometry.attributes.position.needsUpdate = true;
}

// Pegangan sapu saat menyapu: kepala sapu (origin model) digerakkan di ruang
// dunia menyentuh jalan di depan badan dan menyapu menyilang, gagang naik ke
// kedua tangan (puncak gagang setinggi dada). Tanpa ini sapu kaku di siku dan
// terbalik: kepala di tangan, gagang menjulur ke tanah. Geometri ini sama
// dengan target FK pose lengan animasi 'menyapu_jalan'.
function _aturSapuPenyapu(p, waktuAnim) {
  const alat = p.aktor.userData && p.aktor.userData.alatTangan;
  if (!alat || !alat.parent || !_THREE_SAMPAH) return null;
  const T = _THREE_SAMPAH;
  const pos = p.aktor.position;
  const rotY = p.aktor.rotation ? p.aktor.rotation.y : 0;
  const fx = Math.sin(rotY), fz = Math.cos(rotY);
  const lx = fz, lz = -fx; // arah menyamping (kanan badan)
  const ayun = Math.sin(waktuAnim * 3.1);
  const gosok = Math.cos(waktuAnim * 3.1);
  const kepalaX = pos.x + fx * (0.78 + 0.10 * gosok) + lx * 0.45 * ayun;
  const kepalaZ = pos.z + fz * (0.78 + 0.10 * gosok) + lz * 0.45 * ayun;
  // Bulu sapu terbawah y model -0,11: origin di lantai+0,08 membuat bulu menyentuh jalan
  const kepalaY = _tinggiSampahLantai(kepalaX, kepalaZ) + 0.08;
  const kepala = new T.Vector3(kepalaX, kepalaY, kepalaZ);
  const puncak = new T.Vector3(
    pos.x + fx * (0.30 + 0.04 * gosok) + lx * 0.10 * ayun,
    pos.y + 1.04,
    pos.z + fz * (0.30 + 0.04 * gosok) + lz * 0.10 * ayun);
  const dirY = puncak.sub(kepala).normalize(); // sumbu gagang kepala -> puncak
  const dirX = new T.Vector3().crossVectors(dirY, new T.Vector3(fx, 0, fz)).normalize(); // lebar kepala sapu
  const dirZ = new T.Vector3().crossVectors(dirX, dirY).normalize();
  const sk = (p.aktor.scale && p.aktor.scale.y) || 0.72;
  const dunia = new T.Matrix4().makeBasis(
    dirX.multiplyScalar(sk), dirY.multiplyScalar(sk), dirZ.multiplyScalar(sk));
  dunia.setPosition(kepala);
  alat.parent.updateWorldMatrix(true, false);
  const lokal = new T.Matrix4().copy(alat.parent.matrixWorld).invert().multiply(dunia);
  lokal.decompose(alat.position, alat.quaternion, alat.scale);
  p._sapuDunia = true;
  return { x: kepalaX, y: kepalaY, z: kepalaZ };
}

// Kembalikan sapu ke pegangan bawa biasa (sama dengan PETA_ALAT_TANGAN_TOKOH
// 'Penyapu Jalan' di sistem/aktivitas_npc.js): kepala di bawah-depan.
function _pulihkanSapuPenyapu(p) {
  if (!p || !p._sapuDunia) return;
  const alat = p.aktor.userData && p.aktor.userData.alatTangan;
  if (alat) {
    alat.position.set(0, -1.03, 0.49);
    alat.rotation.set(-0.54, 0, 0);
    if (alat.scale) alat.scale.setScalar(1);
  }
  p._sapuDunia = false;
}

// Kantong sampah yang dibawa penyapu dari titik sapuan ke tong sampah.
function _buatKantongSampah() {
  if (!_THREE_SAMPAH || !_INDUK_SAMPAH) return null;
  const g = new _THREE_SAMPAH.Group();
  const bahan = new _THREE_SAMPAH.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
  const badan = new _THREE_SAMPAH.Mesh(new _THREE_SAMPAH.SphereGeometry(0.21, 10, 8), bahan);
  badan.scale.set(1, 1.18, 1);
  const ikat = new _THREE_SAMPAH.Mesh(new _THREE_SAMPAH.ConeGeometry(0.09, 0.16, 8), bahan);
  ikat.position.y = 0.30;
  g.add(badan); g.add(ikat);
  g.visible = false;
  g.userData.dinamis = true;
  _INDUK_SAMPAH.add(g);
  return g;
}

// Rute khusus gerobak: titik kumpul -> bahu jalan -> jaringan jalan lajur kiri
// (mengikuti jalan/setapak, melintasi Jembatan Laut TPA) -> gerbang -> area bongkar.
function _ruteGerobakKeTpa(cfg) {
  const titik = [{ x: cfg.kumpul.x, z: cfg.kumpul.z }, { x: cfg.jalanMasuk.x, z: cfg.jalanMasuk.z }];
  let jalan = null;
  if (typeof cariRuteJalan === 'function') {
    const r = cariRuteJalan(cfg.jalanMasuk, { x: 534, z: 132 }, { lajur: 'kiri' });
    if (r && Array.isArray(r.titik) && r.titik.length) jalan = r.titik;
  }
  if (!jalan) jalan = [{ x: cfg.jalanMasuk.x, z: cfg.jalanMasuk.z }, { x: 200, z: 135 }, { x: 534, z: 132 }];
  for (let i = 0; i < jalan.length; i++) {
    if (i > 0) { // rapatkan maks 9 m agar gerobak mengikuti tikungan jalan
      const a = jalan[i - 1], b = jalan[i];
      const n = Math.floor(Math.hypot(b.x - a.x, b.z - a.z) / 9);
      for (let k = 1; k <= n; k++) titik.push({ x: a.x + (b.x - a.x) * k / (n + 1), z: a.z + (b.z - a.z) * k / (n + 1) });
    }
    titik.push({ x: jalan[i].x, z: jalan[i].z });
  }
  // Lajur pejalan internal TPA: gerbang -> sisi barat -> area bongkar
  titik.push({ x: 530, z: 128 }, { x: 528.5, z: 121 }, { x: cfg.bongkar.x, z: cfg.bongkar.z });
  return titik;
}

let _hudGerobakSampah = null;
function _hudGerobak(teks) {
  // Masuk panel notifikasi terpusat (sistem/notifikasi.js)
  if (typeof kirimNotifikasi === 'function') {
    kirimNotifikasi('gerobak_sampah', teks, { warna: '#a3e635' });
  }
}

function bersihkanSistemPengelolaanSampah() {
  for (const p of DAFTAR_PETUGAS_SAMPAH) {
    if (p.aktor && p.aktor.parent && typeof p.aktor.parent.remove === 'function') p.aktor.parent.remove(p.aktor);
    if (p.gerobak && p.gerobak.parent && typeof p.gerobak.parent.remove === 'function') p.gerobak.parent.remove(p.gerobak);
    if (p.debu && p.debu.titik.parent) p.debu.titik.parent.remove(p.debu.titik);
    if (p.kantong && p.kantong.parent) p.kantong.parent.remove(p.kantong);
    if (p.tong && p.tong.parent) p.tong.parent.remove(p.tong);
  }
  DAFTAR_PETUGAS_SAMPAH.length = 0;
  for (const tp of DAFTAR_TUMPUKAN_SAMPAH_PETA) {
    if (tp.mesh && tp.mesh.parent && typeof tp.mesh.parent.remove === 'function') tp.mesh.parent.remove(tp.mesh);
  }
  DAFTAR_TUMPUKAN_SAMPAH_PETA.length = 0;
  for (const kru of [_TRUK_SAMPAH.supir, _TRUK_SAMPAH.kernet]) {
    if (kru && kru.aktor && kru.aktor.parent) kru.aktor.parent.remove(kru.aktor);
  }
  for (const obj of [_TRUK_SAMPAH.kantong, _TRUK_SAMPAH.tumpukBongkar,
    _TRUK_SAMPAH.asap && _TRUK_SAMPAH.asap.titik]) {
    if (obj && obj.parent) obj.parent.remove(obj);
  }
  for (const brg of _TRUK_SAMPAH.burung) if (brg.grup.parent) brg.grup.parent.remove(brg.grup);
  if (typeof hapusNotifikasi === 'function') {
    hapusNotifikasi('mobil_sampah');
    hapusNotifikasi('gerobak_sampah');
  }
  _hudGerobakSampah = null;
  Object.assign(_TRUK_SAMPAH, { truk: null, supir: null, kernet: null, fase: 'siaga', timer: 10,
    rute: [], indeks: 0, kecepatan: 0, kantong: null, hud: null, asap: null, burung: [], tumpukBongkar: null });
  _STATE_SIKLUS_SAMPAH.terpasang = false;
}

function inisialisasiPengelolaanSampah(THREE, induk, daftarAktorFn) {
  bersihkanSistemPengelolaanSampah();
  _THREE_SAMPAH = THREE; _INDUK_SAMPAH = induk;
  if (!THREE || !induk || typeof buatKarakter !== 'function' || typeof DAFTAR_TOKOH === 'undefined') {
    return DAFTAR_PETUGAS_SAMPAH;
  }

  const spawnPekerja = (namaTokoh, id, lokasi, x, z, rotY, opsiEkstra = {}) => {
    const dt = DAFTAR_TOKOH.find(tk => tk.nama === namaTokoh);
    if (!dt) return null;
    const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 1.0) : 0.72;
    const y = _tinggiSampahLantai(x, z);
    const kRes = buatKarakter(THREE, { ...dt, lambai: false });
    const aktor = kRes.grup || kRes;
    aktor.scale.setScalar(sk);
    if (aktor.position && typeof aktor.position.set === 'function') aktor.position.set(x, y, z);
    if (aktor.rotation) {
      if (typeof aktor.rotation.set === 'function') aktor.rotation.set(0, rotY, 0);
      aktor.rotation.y = rotY;
    }
    aktor.userData = aktor.userData || {};
    aktor.userData.nama = `${dt.nama} (${lokasi})`;
    aktor.userData.namaTokoh = dt.nama;
    aktor.userData.dinamis = true;
    aktor.userData.peranKebersihan = true;
    induk.add(aktor);
    if (typeof pasangAlatTanganAktor === 'function') pasangAlatTanganAktor(aktor, THREE);
    if (typeof daftarAktorFn === 'function') daftarAktorFn(aktor);
    return { aktor, x, y, z, id, lokasi, dt, ...opsiEkstra };
  };

  // 1. Spawn 3 Penyapu Jalan (bolak-balik menyapu bahu jalan dengan sapuJalan)
  for (const cfg of POS_PENYAPU_JALAN) {
    const ent = spawnPekerja('Penyapu Jalan', cfg.id, cfg.lokasi, cfg.x1, cfg.z1, cfg.rot, {
      jenis: 'penyapu', x1: cfg.x1, z1: cfg.z1, x2: cfg.x2, z2: cfg.z2, fase: 0, arah: 1,
      mode: 'sapu', timerMode: 0, timerSapu: Math.random() * 6, arahGeser: 1,
      tongX: (cfg.x1 + cfg.x2) / 2, tongZ: cfg.z1 + 1.9, debu: null, kantong: null, tong: null
    });
    if (ent) {
      ent.debu = _buatDebuSapu();
      ent.kantong = _buatKantongSampah();
      if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.tempatSampah) {
        ent.tong = buatProperti('tempatSampah', THREE, induk, {
          x: ent.tongX, y: _tinggiSampahLantai(ent.tongX, ent.tongZ), z: ent.tongZ, tanpaLOD: true
        });
        if (ent.tong) { ent.tong.userData = ent.tong.userData || {}; ent.tong.userData.dinamis = true; }
      }
      DAFTAR_PETUGAS_SAMPAH.push(ent);
    }
  }

  // 2. Spawn 2 Penarik Sampah + gerobakSampah: siklus muat di titik kumpul ->
  //    dorong gerobak path khusus ke TPA -> bongkar -> kembali kosong -> muat lagi
  for (let pi = 0; pi < POS_PENARIK_SAMPAH.length; pi++) {
    const cfg = POS_PENARIK_SAMPAH[pi];
    const ent = spawnPekerja('Penarik Sampah', cfg.id, cfg.lokasi, cfg.kumpul.x, cfg.kumpul.z, Math.PI * 0.5, {
      jenis: 'penarik', cfg, rute: _ruteGerobakKeTpa(cfg), indeksRute: 0,
      modeGerobak: 'muat', timerGerobak: -pi * 6, gerobak: null, arahGeser: 1, perjalananGerobak: 0
    });
    if (ent) {
      if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.gerobakSampah) {
        const gr = buatProperti('gerobakSampah', THREE, induk, { x: cfg.kumpul.x + 1.45, y: ent.y, z: cfg.kumpul.z, putarY: Math.PI * 0.5, tanpaLOD: true });
        if (gr) {
          gr.userData = gr.userData || {};
          gr.userData.dinamis = true;
          ent.gerobak = gr;
        }
      }
      DAFTAR_PETUGAS_SAMPAH.push(ent);
    }
  }

  _hudGerobak('🛒 Penarik gerobak memuat sampah di TPS Timur');

  // 3. Spawn 3 Pengelola Sampah di TPA, Pabrik Daur Ulang & Insinerator
  for (const cfg of POS_PENGELOLA_SAMPAH) {
    const ent = spawnPekerja('Pengelola Sampah', cfg.id, cfg.lokasi, cfg.x, cfg.z, cfg.rot, {
      jenis: 'pengelola', tujuan: cfg.tujuan, rotDasar: cfg.rot, idxTugas: 0, modeTugas: 'kerja', timerTugas: 2 + Math.random() * 3
    });
    if (ent) DAFTAR_PETUGAS_SAMPAH.push(ent);
  }

  // 4. Siapkan 10 titik visual tumpukanSampah di bahu jalan (muncul saat sampah jalanan > 0)
  if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.tumpukanSampah) {
    for (let i = 0; i < TITIK_TUMPUKAN_JALAN.length; i++) {
      const [tx, tz] = TITIK_TUMPUKAN_JALAN[i];
      const ty = _tinggiSampahLantai(tx, tz);
      const mesh = buatProperti('tumpukanSampah', THREE, induk, { x: tx, y: ty, z: tz, putarY: i * 1.1 });
      if (mesh) {
        mesh.visible = false;
        mesh.userData = mesh.userData || {};
        mesh.userData.dinamis = true;
        DAFTAR_TUMPUKAN_SAMPAH_PETA.push({ mesh, x: tx, z: tz });
      }
    }
  }


  // 5. Armada mobil sampah: pakai trukSampah bangunan TPA (sudah terdaftar
  // kendaraan peta), spawn supir + kernet, HUD, asap insinerator, burung.
  _TRUK_SAMPAH.truk = (typeof DAFTAR_KENDARAAN !== 'undefined' && Array.isArray(DAFTAR_KENDARAAN))
    ? DAFTAR_KENDARAAN.find(k => k && k.userData && k.userData.kendaraan && k.userData.kendaraan.jenis === 'truk_sampah') || null
    : null;
  if (!_TRUK_SAMPAH.truk && typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.trukSampah) {
    _TRUK_SAMPAH.truk = buatProperti('trukSampah', THREE, induk,
      { x: JALUR_TPA.parkir.x, y: 0.14, z: JALUR_TPA.parkir.z, putarY: Math.PI, tanpaLOD: true });
  }
  if (_TRUK_SAMPAH.truk) {
    _TRUK_SAMPAH.truk.position.set(JALUR_TPA.parkir.x, _tinggiSampahLantai(JALUR_TPA.parkir.x, JALUR_TPA.parkir.z), JALUR_TPA.parkir.z);
    _TRUK_SAMPAH.truk.rotation.set(0, Math.PI, 0);
    _TRUK_SAMPAH.truk.userData.dinamis = true;
    _TRUK_SAMPAH.supir = spawnPekerja('Pengelola Sampah', 'supir_mobil_sampah', 'Mobil Sampah',
      JALUR_TPA.parkir.x, JALUR_TPA.parkir.z, Math.PI, { jenis: 'kru_truk' });
    _TRUK_SAMPAH.kernet = spawnPekerja('Penarik Sampah', 'kernet_mobil_sampah', 'Mobil Sampah',
      JALUR_TPA.parkir.x, JALUR_TPA.parkir.z, Math.PI, { jenis: 'kru_truk' });
    _TRUK_SAMPAH.kantong = _buatKantongSampah();
    // Tumpukan hasil bongkar di belakang truk (tumbuh saat bongkar, dibersihkan loader)
    const geoTumpuk = new THREE.IcosahedronGeometry(1, 1);
    const matTumpuk = new THREE.MeshStandardMaterial({ color: 0x57534e, flatShading: true, roughness: 1 });
    matTumpuk.userData = { abaikanPBR: true };
    _TRUK_SAMPAH.tumpukBongkar = new THREE.Mesh(geoTumpuk, matTumpuk);
    _TRUK_SAMPAH.tumpukBongkar.position.set(JALUR_TPA.bongkar.x, 0.2, JALUR_TPA.bongkar.z + 4.2);
    _TRUK_SAMPAH.tumpukBongkar.scale.set(0.01, 0.01, 0.01);
    _TRUK_SAMPAH.tumpukBongkar.userData.dinamis = true;
    induk.add(_TRUK_SAMPAH.tumpukBongkar);
    _hudMobilSampah('🚛 Mobil sampah siaga di TPA Sampah Terpadu');
  }
  // Asap cerobong insinerator (2 cerobong di 484/488, 105.8)
  {
    const N = 70, arr = new Float32Array(N * 3), umur = new Float32Array(N);
    for (let i = 0; i < N; i++) { arr[i * 3 + 1] = -50; umur[i] = Math.random() * 4; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const titik = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xcbd5e1, size: 1.5, transparent: true, opacity: 0.34, depthWrite: false }));
    titik.frustumCulled = false; titik.userData.dinamis = true;
    induk.add(titik);
    _TRUK_SAMPAH.asap = { titik, arr, umur, N };
  }
  // Burung camar/gagak berputar di atas gunungan sampah
  for (let i = 0; i < 6; i++) {
    const grup = new THREE.Group();
    const bahanB = new THREE.MeshLambertMaterial({ color: i % 2 ? 0x334155 : 0xe2e8f0 });
    const badanB = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 7), bahanB);
    badanB.rotation.x = Math.PI / 2; grup.add(badanB);
    const sayap = [];
    for (const sx of [-1, 1]) {
      const syp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.34), bahanB);
      syp.position.x = sx * 0.5; grup.add(syp); sayap.push(syp);
    }
    grup.userData.dinamis = true;
    induk.add(grup);
    _TRUK_SAMPAH.burung.push({ grup, sayap, sudut: i * 1.05, radius: 13 + i * 1.6, tinggi: 12.5 + (i % 3) * 1.8, laju: 0.16 + (i % 3) * 0.03 });
  }

  _STATE_SIKLUS_SAMPAH.terpasang = true;
  return DAFTAR_PETUGAS_SAMPAH;
}

// Lampu dada tukang sapu: stabil di dada menyorot area sapu di depan kaki,
// kedua tangan tetap memegang gagang sapu (tidak diganggu pose senter
// tangan). Menyala otomatis saat gelap + partikel debu dalam berkas.
function _perbaruiLampuDadaPenyapu(p, step) {
  if (!_THREE_SAMPAH || typeof buatLampuPeran !== 'function' || !p || !p.aktor) return;
  if (!p.lampuDada) {
    const dada = p.aktor.userData && p.aktor.userData.sendi && p.aktor.userData.sendi.dada;
    if (!dada) return;
    p.lampuDada = buatLampuPeran(_THREE_SAMPAH, {
      jenis: 'dada', induk: dada,
      posisi: { x: 0, y: 0.20, z: 0.30 },
      panjangBerkas: 3.4, radiusJauh: 1.15, kemiringan: 0.58,
      jumlahPartikel: 40,
      indukPool: p.aktor,
      pool: { x: 0, y: 0.04, z: 1.25, radius: 0.85, skalaZ: 1.35, opacity: 0.20 }
    });
  }
  if (p.aktor.visible === false) p.lampuDada.aturNyala(false);
  else p.lampuDada.perbarui(step, 0.45);
}

function perbaruiPengelolaanSampah(dt = 0.016, waktu = 0, opsi = {}) {
  if (!_STATE_SIKLUS_SAMPAH.terpasang && !DAFTAR_PETUGAS_SAMPAH.length) return;
  const step = Math.min(0.1, Math.max(0.001, Number.isFinite(dt) ? dt : 0.016));
  const pemakamanAktif = typeof SISTEM_PEMAKAMAN !== 'undefined' && SISTEM_PEMAKAMAN.aktif;

  // 1. Update visual tumpukanSampah sesuai jumlah sampahJalanan
  const jmlJln = (typeof STATE_SAMPAH !== 'undefined') ? STATE_SAMPAH.sampahJalanan : 0;
  const jmlTampil = Math.min(DAFTAR_TUMPUKAN_SAMPAH_PETA.length, Math.ceil(jmlJln / 2));
  for (let i = 0; i < DAFTAR_TUMPUKAN_SAMPAH_PETA.length; i++) {
    const tp = DAFTAR_TUMPUKAN_SAMPAH_PETA[i];
    if (tp && tp.mesh) tp.mesh.visible = i < jmlTampil;
  }

  // 2. Siklus otonom: warga membuang sampah benar vs sembarangan, petugas membersihkan & mengolah
  if (!pemakamanAktif && typeof STATE_SAMPAH !== 'undefined') {
    _STATE_SIKLUS_SAMPAH.timerBuang += step;
    if (_STATE_SIKLUS_SAMPAH.timerBuang >= 18.0) {
      _STATE_SIKLUS_SAMPAH.timerBuang = 0;
      // 60% warga membuang benar di tempatSampah, 40% sembarangan jika mode sampah aktif
      if (STATE_SAMPAH.aktifVisual) {
        _STATE_SIKLUS_SAMPAH.jumlahBuangSembarangan++;
        if (typeof tambahSampah === 'function') tambahSampah('jalan', 1);
      } else {
        _STATE_SIKLUS_SAMPAH.jumlahBuangBenar++;
      }
    }

    _STATE_SIKLUS_SAMPAH.timerBersih += step;
    if (_STATE_SIKLUS_SAMPAH.timerBersih >= 6.5 && (STATE_SAMPAH.sampahJalanan > 0 || STATE_SAMPAH.sampahSungai > 0)) {
      _STATE_SIKLUS_SAMPAH.timerBersih = 0;
      if (typeof bersihkanSampah === 'function') {
        bersihkanSampah('jalan', 1, 'tpa');
        if (STATE_SAMPAH.sampahSungai > 0) bersihkanSampah('sungai', 1, 'daur_ulang');
      }
    }

    _STATE_SIKLUS_SAMPAH.timerOlah += step;
    if (_STATE_SIKLUS_SAMPAH.timerOlah >= 10.0) {
      _STATE_SIKLUS_SAMPAH.timerOlah = 0;
      if (STATE_SAMPAH.aktifVisual) {
        STATE_SAMPAH.daurUlangKg += 6;
        STATE_SAMPAH.dibakarKg += 4;
        STATE_SAMPAH.diTpaKg += 5;
      }
    }
  }

  _perbaruiMobilSampah(step, waktu, opsi, pemakamanAktif);
  _perbaruiEfekTpa(step, waktu);

  // 3. Animasi seluruh petugas kebersihan (oper `p.aktor`, BUKAN `sendi`! Pakai dtHalus agar gerak luwes!)
  const fAnim = typeof animasikan === 'function' ? animasikan : null;
  for (let i = 0; i < DAFTAR_PETUGAS_SAMPAH.length; i++) {
    const p = DAFTAR_PETUGAS_SAMPAH[i];
    if (!p || !p.aktor || !p.aktor.position) continue;

    if (pemakamanAktif) {
      _pulihkanSapuPenyapu(p);
      if (fAnim) fAnim(p.aktor, 'diam', waktu + i, step);
      continue;
    }

    // Jangan menimpa posisi/rotasi/animasi petugas bila sedang tertabrak, terjatuh, pingsan, tewas, atau dievakuasi!
    let sedangTerkendala = false;
    if (typeof DAFTAR_TARGET_PERTARUNGAN !== 'undefined' && Array.isArray(DAFTAR_TARGET_PERTARUNGAN)) {
      const t = DAFTAR_TARGET_PERTARUNGAN.find(x => x && x.karakter === p.aktor);
      if (t && (t._sedangDievakuasiMedis || t.status === 'terjatuh' || t.status === 'bangkit_berdiri' || t.status === 'pingsan' || t.status === 'tewas' || t.status === 'ditangani_medis')) {
        sedangTerkendala = true;
      }
    }
    if (sedangTerkendala || (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(p.aktor))) {
      _pulihkanSapuPenyapu(p);
      continue;
    }

    if (p.jenis === 'penyapu') {
      _perbaruiLampuDadaPenyapu(p, step);
      _perbaruiDebuSapu(p.debu, step);
      p.timerMode += step;
      const pos = p.aktor.position;
      const rotY = p.aktor.rotation ? p.aktor.rotation.y : 0;
      const fx = Math.sin(rotY), fz = Math.cos(rotY);
      // Kantong sampah mengikuti tangan di depan badan saat dibawa
      if (p.kantong) {
        p.kantong.position.set(pos.x + fx * 0.48, pos.y + 0.52, pos.z + fz * 0.48);
        p.kantong.rotation.y = rotY;
      }
      if (p.mode !== 'sapu') _pulihkanSapuPenyapu(p);
      if (p.mode === 'sapu') {
        // Menyapu sambil maju perlahan menyusuri rute (kolisi: tidak tembus lapak)
        p.fase += p.arah * step * (0.42 / Math.max(1, Math.hypot(p.x2 - p.x1, p.z2 - p.z1)));
        if (p.fase >= 1) { p.fase = 1; p.arah = -1; }
        if (p.fase <= 0) { p.fase = 0; p.arah = 1; }
        const tx = p.x1 + (p.x2 - p.x1) * p.fase;
        const tz = p.z1 + (p.z2 - p.z1) * p.fase;
        _gerakPetugasSampah(p, tx, tz, 0.55, step);
        if (fAnim) fAnim(p.aktor, 'menyapu_jalan', waktu + i * 0.7, step);
        // Kepala sapu menyentuh jalan di depan, gagang di kedua tangan
        const kepalaSapu = _aturSapuPenyapu(p, waktu + i * 0.7);
        // Debu beterbangan dari kepala sapu yang digosok ke jalan
        const ayun = Math.sin((waktu + i * 0.7) * 3.1);
        const ujungX = kepalaSapu ? kepalaSapu.x : pos.x + fx * 0.78 + fz * ayun * 0.45;
        const ujungZ = kepalaSapu ? kepalaSapu.z : pos.z + fz * 0.78 - fx * ayun * 0.45;
        _semburDebuSapu(p.debu, ujungX, _tinggiSampahLantai(ujungX, ujungZ) + 0.05, ujungZ,
          fz * Math.sign(Math.cos((waktu + i * 0.7) * 3.1) || 1), -fx * Math.sign(Math.cos((waktu + i * 0.7) * 3.1) || 1), 0.8);
        p.timerSapu += step;
        if (p.timerSapu >= 16) { p.timerSapu = 0; p.mode = 'angkat'; p.timerMode = 0; }
      } else if (p.mode === 'angkat') {
        if (fAnim) fAnim(p.aktor, 'angkat_sampah_jalan', waktu + i * 0.7, step);
        if (p.timerMode >= 1.7) {
          if (p.kantong) p.kantong.visible = true;
          p.mode = 'ke_tong'; p.timerMode = 0;
        }
      } else if (p.mode === 'ke_tong') {
        const sisa = _gerakPetugasSampah(p, p.tongX, p.tongZ - 0.95, 1.55, step);
        if (fAnim) fAnim(p.aktor, 'jalan', waktu * 1.15 + i, step);
        if (sisa < 0.45 || p.timerMode > 14) { p.mode = 'buang'; p.timerMode = 0; }
      } else if (p.mode === 'buang') {
        if (p.aktor.rotation) p.aktor.rotation.y = Math.atan2(p.tongX - pos.x, p.tongZ - pos.z);
        if (fAnim) fAnim(p.aktor, 'buang_sampah_tong', p.timerMode + i * 0.3, step);
        if (p.timerMode >= 1.8 && p.kantong) p.kantong.visible = false; // isi kantong jatuh ke tong
        if (p.timerMode >= 3.4) { p.mode = 'kembali'; p.timerMode = 0; }
      } else { // kembali ke titik rute
        const tx = p.x1 + (p.x2 - p.x1) * p.fase;
        const tz = p.z1 + (p.z2 - p.z1) * p.fase;
        const sisa = _gerakPetugasSampah(p, tx, tz, 1.55, step);
        if (fAnim) fAnim(p.aktor, 'jalan', waktu * 1.15 + i, step);
        if (sisa < 0.5 || p.timerMode > 14) { p.mode = 'sapu'; p.timerMode = 0; }
      }
    } else if (p.jenis === 'penarik') {
      // Siklus gerobak: muat di titik kumpul/TPS -> dorong path khusus ke TPA ->
      // bongkar di area bongkar -> kembali kosong -> muat lagi (berulang).
      const pos = p.aktor.position;
      const rotY = p.aktor.rotation ? p.aktor.rotation.y : 0;
      if (p.gerobak && p.gerobak.position) { // gerobak selalu di depan penarik
        const gx = pos.x + Math.sin(rotY) * 1.38, gz = pos.z + Math.cos(rotY) * 1.38;
        p.gerobak.position.set(gx, _tinggiSampahLantai(gx, gz), gz);
        if (p.gerobak.rotation) p.gerobak.rotation.y = rotY;
      }
      p.timerGerobak += step;
      const utama = p.id === 'penarik_kota_tpa';
      if (p.modeGerobak === 'muat') {
        if (p.aktor.rotation) p.aktor.rotation.y = Math.atan2(p.cfg.jalanMasuk.x - pos.x, p.cfg.jalanMasuk.z - pos.z);
        if (fAnim) fAnim(p.aktor, 'angkat_sampah_jalan', waktu + i * 0.9, step);
        if (utama) _hudGerobak(`🛒 Penarik gerobak memuat sampah di ${p.cfg.namaKumpul}`);
        if (p.timerGerobak >= 4.5) {
          p.modeGerobak = 'ke_tpa'; p.timerGerobak = 0; p.indeksRute = 1;
          if (utama) _hudGerobak('🛒 Gerobak penuh didorong ke TPA Sampah Terpadu');
        }
      } else if (p.modeGerobak === 'ke_tpa' || p.modeGerobak === 'kembali') {
        const rute = p.modeGerobak === 'ke_tpa' ? p.rute : p.ruteBalik;
        const titik = rute[Math.min(p.indeksRute, rute.length - 1)];
        const sisa = _gerakPetugasSampah(p, titik.x, titik.z, p.modeGerobak === 'ke_tpa' ? 2.45 : 2.85, step);
        if (fAnim) fAnim(p.aktor, 'dorong_gerobak_sampah', waktu + i * 0.9, step);
        if (sisa < 1.1) p.indeksRute++;
        if (p.indeksRute >= rute.length) {
          p.timerGerobak = 0; p.indeksRute = 1;
          if (p.modeGerobak === 'ke_tpa') {
            p.modeGerobak = 'bongkar'; p.perjalananGerobak++;
            if (utama) _hudGerobak('🛒 Gerobak tiba di TPA — bongkar muatan di area bongkar');
          } else {
            p.modeGerobak = 'muat';
            if (utama) _hudGerobak(`🛒 Gerobak kosong kembali ke ${p.cfg.namaKumpul}`);
          }
        }
      } else { // bongkar di area bongkar TPA
        if (p.aktor.rotation) p.aktor.rotation.y = Math.atan2(534 - pos.x, 110 - pos.z);
        if (fAnim) fAnim(p.aktor, p.timerGerobak < 2.6 ? 'angkat_sampah_jalan' : 'buang_sampah_tong', waktu + i * 0.9, step);
        if (p.timerGerobak >= 5.2) {
          if (typeof STATE_SAMPAH !== 'undefined') {
            STATE_SAMPAH.diTpaKg += 18;
            STATE_SAMPAH.sampahJalanan = Math.max(0, STATE_SAMPAH.sampahJalanan - 2);
          }
          if (!p.ruteBalik) p.ruteBalik = p.rute.slice().reverse();
          p.modeGerobak = 'kembali'; p.timerGerobak = 0; p.indeksRute = 1;
          if (utama) _hudGerobak('🛒 Muatan dibongkar di TPA — gerobak kembali kosong');
        }
      }
    } else if (p.jenis === 'pengelola') {
      const daftar = TUGAS_PENGELOLA[p.tujuan] || [];
      if (!daftar.length) {
        if (fAnim) fAnim(p.aktor, 'kelola_sampah_tpst', waktu + i * 1.1, step);
        continue;
      }
      const tugas = daftar[p.idxTugas % daftar.length];
      if (p.modeTugas === 'jalan') {
        const sisa = _gerakPetugasSampah(p, tugas.x, tugas.z, 1.55, step);
        if (fAnim) fAnim(p.aktor, 'jalan', waktu * 1.15 + i, step);
        p.timerTugas += step;
        if (sisa < 0.5 || p.timerTugas > 40) {
          p.modeTugas = 'kerja'; p.timerTugas = 0;
          if (tugas.durasi <= 0) { p.idxTugas++; p.modeTugas = 'jalan'; }
        }
      } else {
        if (p.aktor.rotation) p.aktor.rotation.y = p.rotDasar;
        if (fAnim) fAnim(p.aktor, tugas.anim, waktu + i * 1.1, step);
        p.timerTugas += step;
        if (p.timerTugas >= Math.max(1, tugas.durasi)) {
          p.idxTugas++; p.modeTugas = 'jalan'; p.timerTugas = 0;
        }
      }
    }
  }
}


// ============================================================================
// MOBIL SAMPAH: path khusus sendiri TPS -> TPA (rute jalan raya + lajur
// internal TPA), muat kantong oleh kernet, timbang, bongkar di area bongkar.
// Rute jalan memakai cariRuteJalan (jaringan jalan) lajur kanan sehingga tidak
// menembus bangunan; lajur internal TPA bebas struktur (lihat tpa_sampah.js).
// ============================================================================
function _hudMobilSampah(teks) {
  // Masuk panel notifikasi terpusat (sistem/notifikasi.js)
  if (typeof kirimNotifikasi === 'function') {
    kirimNotifikasi('mobil_sampah', teks, { warna: '#22c55e' });
  }
}

function _ruteJalanMobilSampah(asal, tujuan) {
  if (typeof cariRuteJalan === 'function') {
    const r = cariRuteJalan(asal, tujuan, { lajur: 'kanan' });
    if (r && Array.isArray(r.titik) && r.titik.length) {
      // Rapatkan titik rute (maks 7 m) agar truk tidak memotong sudut persimpangan
      const rapat = [];
      for (let i = 0; i < r.titik.length; i++) {
        if (i > 0) {
          const a = r.titik[i - 1], b = r.titik[i];
          const n = Math.floor(Math.hypot(b.x - a.x, b.z - a.z) / 7);
          for (let k = 1; k <= n; k++) rapat.push({ x: a.x + (b.x - a.x) * k / (n + 1), z: a.z + (b.z - a.z) * k / (n + 1) });
        }
        rapat.push({ x: r.titik[i].x, z: r.titik[i].z });
      }
      return rapat;
    }
  }
  return [{ x: asal.x, z: asal.z }, { x: tujuan.x, z: tujuan.z }];
}

function _lokalTrukSampah(ox, oy, oz) {
  const truk = _TRUK_SAMPAH.truk, ry = truk.rotation.y;
  return {
    x: truk.position.x + ox * Math.cos(ry) + oz * Math.sin(ry),
    y: truk.position.y + oy,
    z: truk.position.z - ox * Math.sin(ry) + oz * Math.cos(ry)
  };
}

// Supir & kernet duduk di kabin (supir kanan, kernet kiri)
function _kruDiKabinTruk(waktu, fAnim) {
  const truk = _TRUK_SAMPAH.truk;
  const duduk = [[_TRUK_SAMPAH.supir, 0.52, 'kemudi_perahu'], [_TRUK_SAMPAH.kernet, -0.52, 'lapor_radio_ht']];
  for (const [kru, ox, anim] of duduk) {
    if (!kru || !kru.aktor) continue;
    const t = _lokalTrukSampah(ox, 0.52, 2.02);
    kru.aktor.position.set(t.x, t.y, t.z);
    kru.aktor.rotation.y = truk.rotation.y;
    if (fAnim) fAnim(kru.aktor, anim, waktu);
  }
}

// Kemudikan truk mengikuti rute titik; true bila rute selesai.
function _kemudikanTrukSampah(step, kecepatanMaks) {
  const T = _TRUK_SAMPAH, truk = T.truk;
  if (!T.rute.length || T.indeks >= T.rute.length) return true;
  const titik = T.rute[T.indeks];
  const dx = titik.x - truk.position.x, dz = titik.z - truk.position.z;
  const dist = Math.hypot(dx, dz);
  const akhir = T.indeks >= T.rute.length - 1;
  if (dist < (akhir ? 0.55 : 1.9)) { T.indeks++; return T.indeks >= T.rute.length; }
  // Kecepatan target: pelan di lajur internal & menjelang berhenti/belok tajam
  const diTpa = truk.position.x > 500;
  let target = diTpa ? Math.min(kecepatanMaks, 4.6) : kecepatanMaks;
  if (akhir) target = Math.min(target, Math.max(1.1, dist * 0.55));
  if (!akhir && dist < 13) {
    const berikut = T.rute[T.indeks + 1];
    const sudutBerikut = Math.atan2(berikut.x - titik.x, berikut.z - titik.z);
    let bedaBerikut = sudutBerikut - Math.atan2(dx, dz);
    while (bedaBerikut > Math.PI) bedaBerikut -= Math.PI * 2;
    while (bedaBerikut < -Math.PI) bedaBerikut += Math.PI * 2;
    if (Math.abs(bedaBerikut) > 0.45) target = Math.min(target, 4.2);
  }
  const headingTarget = Math.atan2(dx, dz);
  let beda = headingTarget - truk.rotation.y;
  while (beda > Math.PI) beda -= Math.PI * 2;
  while (beda < -Math.PI) beda += Math.PI * 2;
  if (Math.abs(beda) > 0.85) target = Math.min(target, 1.3);
  else if (Math.abs(beda) > 0.4) target = Math.min(target, 2.4);
  else if (Math.abs(beda) > 0.18) target = Math.min(target, 5.5);
  T.kecepatan += Math.max(-6 * step, Math.min(3.2 * step, target - T.kecepatan));
  const putarMaks = (diTpa ? 1.35 : 0.8) * step * Math.min(1, 2.6 / Math.max(1.2, T.kecepatan));
  truk.rotation.y += Math.max(-putarMaks, Math.min(putarMaks, beda));
  const maju = T.kecepatan * step;
  truk.position.x += Math.sin(truk.rotation.y) * maju;
  truk.position.z += Math.cos(truk.rotation.y) * maju;
  truk.position.y = _tinggiSampahLantai(truk.position.x, truk.position.z);
  const kd = truk.userData.kendaraan;
  if (kd) {
    kd.kecepatan = T.kecepatan;
    if (Array.isArray(kd.rodaSemua)) for (const r of kd.rodaSemua) {
      if (r.spin) r.spin.rotation.x += maju / (kd.radiusRoda || 0.48);
      if (r.belok) r.belok.rotation.y = Math.max(-0.5, Math.min(0.5, beda * 0.8));
    }
    if (Array.isArray(kd.rotator)) kd.rotator.forEach((rot, i) => {
      if (rot) rot.visible = Math.floor(performance.now() / 280 + i) % 2 === 0;
    });
  }
  if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(truk);
  return false;
}

function _aturPintuTrukSampah(target, step) {
  const T = _TRUK_SAMPAH;
  T.pintuBuka += Math.max(-step * 0.9, Math.min(step * 0.9, target - T.pintuBuka));
  const kd = T.truk && T.truk.userData.kendaraan;
  if (kd && kd.pintuBelakang) kd.pintuBelakang.rotation.x = T.pintuBuka * 0.95;
}

function _perbaruiMobilSampah(step, waktu, opsi, pemakamanAktif) {
  const T = _TRUK_SAMPAH;
  if (!T.truk || pemakamanAktif) return;
  const fAnim = typeof animasikan === 'function' ? animasikan : null;
  // Pemain sedang mengendarai truk: misi jeda, lanjut saat truk bebas
  if (opsi && (opsi.kendaraanPemain === T.truk || opsi.kendaraanAktif === T.truk)) {
    _hudMobilSampah('🚛 Mobil sampah dikendarai pemain — tugas armada jeda');
    return;
  }
  const tps = TPS_MOBIL_SAMPAH[T.tpsIdx % TPS_MOBIL_SAMPAH.length];
  T.timer += step;

  if (T.fase === 'siaga') {
    _kruDiKabinTruk(waktu, fAnim);
    _aturPintuTrukSampah(0, step);
    if (T.tumpukBongkar && T.tumpukBongkar.scale.x > 0.02) {
      const k = Math.max(0.01, T.tumpukBongkar.scale.x - step * 0.05); // loader membersihkan
      T.tumpukBongkar.scale.set(k, k * 0.55, k);
    }
    if (T.timer >= 14) {
      T.fase = 'berangkat'; T.timer = 0; T.indeks = 0; T.kecepatan = 0;
      T.rute = [{ ...JALUR_TPA.bongkar }, ...JALUR_TPA.putar.map(t => ({ ...t })),
        ..._ruteJalanMobilSampah({ x: 530, z: 135 }, { x: tps.jalanX, z: tps.jalanZ }),
        { x: tps.parkirX, z: tps.parkirZ }];
      _hudMobilSampah(`🚛 Mobil sampah berangkat mengambil sampah di ${tps.nama}`);
    }
  } else if (T.fase === 'berangkat') {
    _kruDiKabinTruk(waktu, fAnim);
    if (_kemudikanTrukSampah(step, 11.5)) {
      T.fase = 'muat'; T.timer = 0; T.subMuat = 'turun'; T.kecepatan = 0; T.muatanKg = 0;
      _hudMobilSampah(`🧹 Kernet memuat kantong sampah di ${tps.nama} ke hopper kompaktor`);
    }
  } else if (T.fase === 'muat') {
    // Luruskan truk sejajar bahu jalan (hadap timur/barat terdekat)
    const sejajar = Math.round(T.truk.rotation.y / Math.PI) * Math.PI + Math.PI / 2;
    let bedaSejajar = sejajar - T.truk.rotation.y;
    while (bedaSejajar > Math.PI) bedaSejajar -= Math.PI * 2;
    while (bedaSejajar < -Math.PI) bedaSejajar += Math.PI * 2;
    T.truk.rotation.y += bedaSejajar * Math.min(1, step * 2.5);
    T.truk.position.x += (tps.parkirX - T.truk.position.x) * Math.min(1, step * 2.5);
    T.truk.position.z += (tps.parkirZ - T.truk.position.z) * Math.min(1, step * 2.5);
    T.truk.position.y = _tinggiSampahLantai(T.truk.position.x, T.truk.position.z);
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(T.truk);
    // Supir tetap di kabin; kernet turun, ambil kantong di tong, buang ke hopper
    const supirT = _lokalTrukSampah(0.52, 0.52, 2.02);
    if (T.supir) {
      T.supir.aktor.position.set(supirT.x, supirT.y, supirT.z);
      T.supir.aktor.rotation.y = T.truk.rotation.y;
      if (fAnim) fAnim(T.supir.aktor, 'lapor_radio_ht', waktu);
    }
    _aturPintuTrukSampah(0.55, step);
    const kernet = T.kernet;
    const belakang = _lokalTrukSampah(0, 0, -4.1);
    if (kernet) {
      if (T.kantong && T.kantong.visible) {
        const kp = kernet.aktor.position, kry = kernet.aktor.rotation.y;
        T.kantong.position.set(kp.x + Math.sin(kry) * 0.48, kp.y + 0.52, kp.z + Math.cos(kry) * 0.48);
      }
      if (T.subMuat === 'turun' || T.subMuat === 'ambil_jalan') {
        const sisa = _gerakPetugasSampah(kernet, tps.tongX, tps.tongZ + 0.9, 2.1, step);
        if (fAnim) fAnim(kernet.aktor, 'lari', waktu * 1.25, step);
        if (sisa < 0.55 || T.timer > 26) { T.subMuat = 'ambil'; T.timer = 0; }
      } else if (T.subMuat === 'ambil') {
        kernet.aktor.rotation.y = Math.atan2(tps.tongX - kernet.aktor.position.x, tps.tongZ - kernet.aktor.position.z);
        if (fAnim) fAnim(kernet.aktor, 'angkat_sampah_jalan', waktu, step);
        if (T.timer >= 1.7) {
          if (T.kantong) T.kantong.visible = true;
          T.subMuat = 'bawa'; T.timer = 0;
        }
      } else if (T.subMuat === 'bawa') {
        const sisa = _gerakPetugasSampah(kernet, belakang.x, belakang.z, 2.0, step);
        if (fAnim) fAnim(kernet.aktor, 'jalan', waktu * 1.2, step);
        if (sisa < 0.6 || T.timer > 26) { T.subMuat = 'buang'; T.timer = 0; }
      } else if (T.subMuat === 'buang') {
        kernet.aktor.rotation.y = Math.atan2(T.truk.position.x - kernet.aktor.position.x, T.truk.position.z - kernet.aktor.position.z);
        if (fAnim) fAnim(kernet.aktor, 'buang_sampah_tong', T.timer, step);
        if (T.timer >= 1.8 && T.kantong) T.kantong.visible = false;
        if (T.timer >= 3.2) {
          T.muatanKg += 38;
          if (typeof STATE_SAMPAH !== 'undefined') {
            STATE_SAMPAH.sampahJalanan = Math.max(0, STATE_SAMPAH.sampahJalanan - 2);
            if (typeof hitungSumbatanSampah === 'function') hitungSumbatanSampah();
          }
          T.timer = 0;
          T.subMuat = T.muatanKg >= 114 ? 'naik' : 'ambil_jalan';
        }
      } else { // naik kembali ke kabin
        const pintuKabin = _lokalTrukSampah(-1.7, 0, 2.02);
        const sisa = _gerakPetugasSampah(kernet, pintuKabin.x, pintuKabin.z, 2.1, step);
        if (fAnim) fAnim(kernet.aktor, 'lari', waktu * 1.25, step);
        if (sisa < 0.7 || T.timer > 26) {
          T.fase = 'kembali'; T.timer = 0; T.indeks = 0; T.kecepatan = 0;
          T.rute = [{ x: tps.jalanX, z: tps.jalanZ }, ..._ruteJalanMobilSampah({ x: tps.jalanX, z: tps.jalanZ }, { x: 534, z: 135 }),
            ...JALUR_TPA.masuk.map(t => ({ ...t }))];
          _hudMobilSampah(`🚛 Mobil sampah bermuatan ${T.muatanKg} kg kembali ke TPA Sampah Terpadu`);
        }
      }
    }
  } else if (T.fase === 'kembali') {
    _kruDiKabinTruk(waktu, fAnim);
    _aturPintuTrukSampah(0, step);
    if (_kemudikanTrukSampah(step, 11.5)) {
      T.fase = 'timbang'; T.timer = 0; T.kecepatan = 0;
      _hudMobilSampah('⚖️ Mobil sampah ditimbang di Pos Timbang TPA');
    }
  } else if (T.fase === 'timbang') {
    _kruDiKabinTruk(waktu, fAnim);
    if (T.timer >= 4) {
      T.fase = 'ke_bongkar'; T.timer = 0; T.indeks = 0;
      T.rute = [{ ...JALUR_TPA.bongkar }];
      _hudMobilSampah('🚛 Mobil sampah menuju Area Bongkar TPA');
    }
  } else if (T.fase === 'ke_bongkar') {
    _kruDiKabinTruk(waktu, fAnim);
    if (_kemudikanTrukSampah(step, 4.6)) {
      T.fase = 'bongkar'; T.timer = 0; T.kecepatan = 0;
      _hudMobilSampah('♻️ Membongkar muatan sampah ke Zona Landfill TPA');
    }
  } else if (T.fase === 'bongkar') {
    _kruDiKabinTruk(waktu, fAnim);
    _aturPintuTrukSampah(1, step);
    if (T.tumpukBongkar && T.timer > 1.2) {
      const k = Math.min(2.6, T.tumpukBongkar.scale.x + step * 0.85);
      T.tumpukBongkar.scale.set(k, k * 0.55, k);
    }
    if (T.timer >= 7) {
      if (typeof STATE_SAMPAH !== 'undefined') STATE_SAMPAH.diTpaKg += T.muatanKg;
      T.muatanKg = 0; T.perjalanan++;
      T.fase = 'parkir_ulang'; T.timer = 0; T.indeks = 0;
      T.rute = JALUR_TPA.parkirUlang.map(t => ({ ...t }));
      _hudMobilSampah('🚛 Bongkar selesai — mobil sampah kembali siaga di jembatan timbang');
    }
  } else if (T.fase === 'parkir_ulang') {
    _kruDiKabinTruk(waktu, fAnim);
    _aturPintuTrukSampah(0, step);
    if (_kemudikanTrukSampah(step, 4.6)) {
      T.fase = 'siaga'; T.timer = 0; T.kecepatan = 0; T.tpsIdx++;
      _hudMobilSampah('🚛 Mobil sampah siaga di TPA Sampah Terpadu');
    }
  }
}

// Efek lingkungan TPA: asap cerobong insinerator + burung di atas gunungan
function _perbaruiEfekTpa(step, waktu) {
  const T = _TRUK_SAMPAH;
  if (T.asap) {
    const { arr, umur, N } = T.asap;
    for (let i = 0; i < N; i++) {
      umur[i] += step;
      if (umur[i] >= 4.5) {
        umur[i] = 0;
        arr[i * 3] = (i % 2 ? 488 : 484) + (Math.random() - 0.5) * 0.5;
        arr[i * 3 + 1] = 11.5;
        arr[i * 3 + 2] = 105.8 + (Math.random() - 0.5) * 0.5;
      } else {
        arr[i * 3 + 1] += step * 1.7;
        arr[i * 3] += step * (0.55 + Math.sin(waktu + i) * 0.2);
        arr[i * 3 + 2] += step * 0.22;
      }
    }
    T.asap.titik.geometry.attributes.position.needsUpdate = true;
  }
  for (const brg of T.burung) {
    brg.sudut += step * brg.laju;
    const cx = 539 + Math.cos(brg.sudut) * brg.radius;
    const cz = 103.5 + Math.sin(brg.sudut) * brg.radius * 0.72;
    brg.grup.position.set(cx, brg.tinggi + Math.sin(waktu * 0.9 + brg.radius) * 0.8, cz);
    brg.grup.rotation.y = Math.atan2(-Math.sin(brg.sudut), Math.cos(brg.sudut) * 0.72) + Math.PI / 2;
    const kepak = Math.sin(waktu * 7 + brg.radius * 2) * 0.55;
    if (brg.sayap[0]) brg.sayap[0].rotation.z = kepak;
    if (brg.sayap[1]) brg.sayap[1].rotation.z = -kepak;
  }
}

function ambilRingkasanPetugasSampah() {
  return {
    petugas: DAFTAR_PETUGAS_SAMPAH.length,
    tumpukanAktif: DAFTAR_TUMPUKAN_SAMPAH_PETA.filter(t => t.mesh && t.mesh.visible).length,
    buangBenar: _STATE_SIKLUS_SAMPAH.jumlahBuangBenar,
    buangSembarangan: _STATE_SIKLUS_SAMPAH.jumlahBuangSembarangan,
    faseMobilSampah: _TRUK_SAMPAH.fase, perjalananMobilSampah: _TRUK_SAMPAH.perjalanan
  };
}

