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

const POS_PENARIK_SAMPAH = [
  { id: 'penarik_kota_tpa', lokasi: 'Jalur Pasar - Jembatan TPA', x1: 112, z1: -19.5, x2: 148, z2: -19.5 },
  { id: 'penarik_tpa', lokasi: 'Pulau TPA Sampah', x1: 526, z1: 123.5, x2: 548, z2: 123.5 }
];

const POS_PENGELOLA_SAMPAH = [
  { id: 'pengelola_tpa', lokasi: 'TPA Sampah', tujuan: 'tpa', x: 540.0, z: 115.2, rot: Math.PI },
  { id: 'pengelola_daur_ulang', lokasi: 'Pabrik Daur Ulang', tujuan: 'daur_ulang', x: 591.2, z: 116.5, rot: Math.PI },
  { id: 'pengelola_insinerator', lokasi: 'Insinerator Sampah', tujuan: 'bakar', x: 489.0, z: 116.0, rot: Math.PI }
];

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

  // 2. Spawn 2 Penarik Sampah + gerobakSampah di depannya
  for (const cfg of POS_PENARIK_SAMPAH) {
    const ent = spawnPekerja('Penarik Sampah', cfg.id, cfg.lokasi, cfg.x1, cfg.z1, Math.PI * 0.5, {
      jenis: 'penarik', x1: cfg.x1, z1: cfg.z1, x2: cfg.x2, z2: cfg.z2, fase: 0.25, arah: 1, gerobak: null
    });
    if (ent) {
      if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.gerobakSampah) {
        const gr = buatProperti('gerobakSampah', THREE, induk, { x: cfg.x1 + 1.45, y: ent.y, z: cfg.z1, putarY: Math.PI * 0.5, tanpaLOD: true });
        if (gr) {
          gr.userData = gr.userData || {};
          gr.userData.dinamis = true;
          ent.gerobak = gr;
        }
      }
      DAFTAR_PETUGAS_SAMPAH.push(ent);
    }
  }

  // 3. Spawn 3 Pengelola Sampah di TPA, Pabrik Daur Ulang & Insinerator
  for (const cfg of POS_PENGELOLA_SAMPAH) {
    const ent = spawnPekerja('Pengelola Sampah', cfg.id, cfg.lokasi, cfg.x, cfg.z, cfg.rot, {
      jenis: 'pengelola', tujuan: cfg.tujuan, rotDasar: cfg.rot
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

  _STATE_SIKLUS_SAMPAH.terpasang = true;
  return DAFTAR_PETUGAS_SAMPAH;
}

function perbaruiPengelolaanSampah(dt = 0.016, waktu = 0) {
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
      p.fase += p.arah * step * 0.085;
      if (p.fase >= 1) { p.fase = 1; p.arah = -1; }
      if (p.fase <= 0) { p.fase = 0; p.arah = 1; }
      const dx = p.x2 - p.x1, dz = p.z2 - p.z1;
      const nx = p.x1 + dx * p.fase;
      const nz = p.z1 + dz * p.fase;
      const ny = _tinggiSampahLantai(nx, nz);
      const rot = Math.atan2(dx * p.arah, dz * p.arah);
      p.aktor.position.set(nx, ny, nz);
      if (p.aktor.rotation) p.aktor.rotation.y = rot;
      if (p.gerobak && p.gerobak.position) {
        const fx = Math.sin(rot), fz = Math.cos(rot);
        p.gerobak.position.set(nx + fx * 1.38, ny, nz + fz * 1.38);
        if (p.gerobak.rotation) p.gerobak.rotation.y = rot;
      }
      if (fAnim) fAnim(p.aktor, 'dorong_gerobak_sampah', waktu + i * 0.9, step);
    } else if (p.jenis === 'pengelola') {
      if (p.aktor.rotation) p.aktor.rotation.y = p.rotDasar;
      if (fAnim) fAnim(p.aktor, 'kelola_sampah_tpst', waktu + i * 1.1, step);
    }
  }
}

function ambilRingkasanPetugasSampah() {
  return {
    petugas: DAFTAR_PETUGAS_SAMPAH.length,
    tumpukanAktif: DAFTAR_TUMPUKAN_SAMPAH_PETA.filter(t => t.mesh && t.mesh.visible).length,
    buangBenar: _STATE_SIKLUS_SAMPAH.jumlahBuangBenar,
    buangSembarangan: _STATE_SIKLUS_SAMPAH.jumlahBuangSembarangan
  };
}

