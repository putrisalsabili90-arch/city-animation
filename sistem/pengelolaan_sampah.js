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
  { id: 'penyapu_pasar', lokasi: 'Pasar', x1: 28, z1: -19.5, x2: 52, z2: -19.5, rot: 0 },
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

function bersihkanSistemPengelolaanSampah() {
  for (const p of DAFTAR_PETUGAS_SAMPAH) {
    if (p.aktor && p.aktor.parent && typeof p.aktor.parent.remove === 'function') p.aktor.parent.remove(p.aktor);
    if (p.gerobak && p.gerobak.parent && typeof p.gerobak.parent.remove === 'function') p.gerobak.parent.remove(p.gerobak);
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
      jenis: 'penyapu', x1: cfg.x1, z1: cfg.z1, x2: cfg.x2, z2: cfg.z2, fase: 0, arah: 1, timerFase: 0
    });
    if (ent) DAFTAR_PETUGAS_SAMPAH.push(ent);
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
      continue;
    }

    if (p.jenis === 'penyapu') {
      p.timerFase += step;
      const sedangJalan = (p.timerFase % 10.0) < 3.6;
      if (sedangJalan) {
        p.fase += p.arah * step * 0.14;
        if (p.fase >= 1) { p.fase = 1; p.arah = -1; }
        if (p.fase <= 0) { p.fase = 0; p.arah = 1; }
        const nx = p.x1 + (p.x2 - p.x1) * p.fase;
        const nz = p.z1 + (p.z2 - p.z1) * p.fase;
        p.aktor.position.set(nx, _tinggiSampahLantai(nx, nz), nz);
        if (p.aktor.rotation) p.aktor.rotation.y = Math.atan2((p.x2 - p.x1) * p.arah, (p.z2 - p.z1) * p.arah);
        if (fAnim) fAnim(p.aktor, 'jalan', waktu * 1.1 + i, step);
      } else {
        if (fAnim) fAnim(p.aktor, 'menyapu_jalan', waktu + i * 0.7, step);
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

