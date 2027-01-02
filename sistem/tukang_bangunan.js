// ============================================================================
// SISTEM KANTOR TUKANG BANGUNAN, MOBIL MOLEN, & RENOVASI (sistem/tukang_bangunan.js)
// - Armada permanen standby di `Kantor tukang bangunan` (148, 110):
//   * 1 unit `mobilMolen` (Truk Ready-Mix pengecoran, bisa dikendarai pemain
//     maupun kru Tukang Bangunan dengan animasi buka/tutup pintu kabin realistis!)
//   * 3 kru Tukang Bangunan lapangan + 1 Mandor Kantor.
// - Siklus lengkap saat bangunan hangus selesai dipadamkan:
//   1. `naik_molen`     : kru jalan ke pintu kabin -> buka pintu -> `masuk_mobil` -> duduk di kabin
//   2. `menuju_lokasi`  : mengemudi `mobilMolen` lewat jalan raya (`cariRuteJalan`, drum berputar!)
//   3. `turun_molen`    : buka pintu kabin -> `keluar_mobil` -> turun ke lokasi & pasang perancah
//   4. `renovasi` (24d) : bersihkan_puing (7d) -> perbaiki_struktur + pengecoran molen (10d) -> cat_ulang (7d)
//   5. `pulang_kantor`  : bongkar perancah -> naik `mobilMolen` -> mengemudi pulang ke kantor -> turun standby!
// ============================================================================

const ATURAN_RENOVASI = {
  durasiTotal: 24.0,
  tahap: {
    bersihkan_puing: 7.0,
    perbaiki_struktur: 10.0,
    cat_ulang: 7.0
  },
  jumlahTukang: 3,
  kecepatanJalan: 3.8,
  kecepatanMolen: 23.0,
  kecepatanMolenPulang: 19.5
};

const DAFTAR_RENOVASI_AKTIF = [];
const _setAktorTukangBangunan = new Set();
let _totalRenovasiSelesai = 0;

const _markasKonst = {
  terdaftar: false,
  THREE: null,
  grupDunia: null,
  trukMolen: null,
  kru: [],
  posParkir: { x: 144.2, y: 0.14, z: 116.2, rot: 0 },
  posStandby: [
    { x: 141.8, z: 117.4, rot: 0.25 },
    { x: 146.8, z: 117.0, rot: -0.20 },
    { x: 148.8, z: 116.8, rot: -0.25 }
  ],
  statusPulang: 'siaga', // 'siaga' | 'naik_molen' | 'mengemudi_pulang' | 'turun_molen'
  transisiPulang: null,
  jalurPulang: [],
  stateJalurPulang: { idx: 0 }
};

function _sudutRenov(dari, ke) {
  let d = ke - dari;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function _pasangAlatTukang(aktor, THREE, jenisProp) {
  if (!aktor || !aktor.userData || !THREE || typeof buatProperti !== 'function') return;
  if (aktor.userData._alatRenovNama === jenisProp) return;
  const s = aktor.userData.sendi;
  const sikuKanan = s && s.lenganKanan && s.lenganKanan.siku;
  if (!sikuKanan) return;

  if (aktor.userData._alatRenovObj && aktor.userData._alatRenovObj.parent && typeof aktor.userData._alatRenovObj.parent.remove === 'function') {
    aktor.userData._alatRenovObj.parent.remove(aktor.userData._alatRenovObj);
  }
  aktor.userData._alatRenovObj = null;
  aktor.userData._alatRenovNama = jenisProp;

  if (!jenisProp || typeof DAFTAR_PROPERTI === 'undefined' || !DAFTAR_PROPERTI[jenisProp]) return;
  const obj = buatProperti(jenisProp, THREE, sikuKanan, {
    x: 0,
    y: -0.34,
    z: 0.08,
    skala: jenisProp === 'kuasCatRoll' ? 1.05 : 1.0,
    tanpaLOD: true
  });
  if (obj && obj.rotation) {
    obj.rotation.set(jenisProp === 'kuasCatRoll' ? 0.25 : Math.PI * 0.45, 0, 0);
  }
  aktor.userData._alatRenovObj = obj;
  aktor.userData.alatTangan = obj;
}

function _pasangPerancahProyek(proyek) {
  if (!proyek || proyek.perancahTerpasang || !proyek.THREE || !proyek.grup) return;
  proyek.perancahTerpasang = true;
  if (typeof buatProperti !== 'function' || typeof DAFTAR_PROPERTI === 'undefined') return;
  const { THREE: T, grup, cx, cy, cz, radius } = proyek;
  if (DAFTAR_PROPERTI.perancahBangunan) {
    const p1 = buatProperti('perancahBangunan', T, grup, {
      x: cx - radius * 0.55, y: cy, z: cz + radius * 0.62, putarY: 0, tanpaLOD: true
    });
    const p2 = buatProperti('perancahBangunan', T, grup, {
      x: cx + radius * 0.55, y: cy, z: cz + radius * 0.62, putarY: 0, tanpaLOD: true
    });
    if (p1) p1.userData.abaikanHangus = true;
    if (p2) p2.userData.abaikanHangus = true;
  }
  if (DAFTAR_PROPERTI.kerucutParkir) {
    for (const ox of [-radius * 0.72, 0, radius * 0.72]) {
      const kr = buatProperti('kerucutParkir', T, grup, {
        x: cx + ox, y: cy, z: cz + radius * 0.92, tanpaLOD: true
      });
      if (kr) kr.userData.abaikanHangus = true;
    }
  }
}

function _hapusProyekRenovasi(proyek) {
  if (!proyek) return;
  if (proyek.vfx && typeof proyek.vfx.hapus === 'function') proyek.vfx.hapus();
  for (const t of proyek.tukang) {
    if (t.aktor) _pasangAlatTukang(t.aktor, proyek.THREE, null);
    if (!proyek.pakaiKruMarkas && t.aktor) {
      _setAktorTukangBangunan.delete(t.aktor);
    }
  }
  if (proyek.grup && proyek.grup.parent && typeof proyek.grup.parent.remove === 'function') {
    proyek.grup.parent.remove(proyek.grup);
  }
}

function bersihkanTukangBangunan() {
  for (const p of DAFTAR_RENOVASI_AKTIF) {
    if (p.grupBangunan && typeof pulihkanMaterialBangunan === 'function') {
      pulihkanMaterialBangunan(p.grupBangunan);
    }
    if (p.puing && typeof hapusPuingKebakaran === 'function') {
      hapusPuingKebakaran(p.puing);
    }
    _hapusProyekRenovasi(p);
  }
  DAFTAR_RENOVASI_AKTIF.length = 0;
  _batalkanProyekRutin();
  _setAktorTukangBangunan.clear();
  _markasKonst.terdaftar = false;
  _markasKonst.THREE = null;
  _markasKonst.grupDunia = null;
  _markasKonst.trukMolen = null;
  _markasKonst.kru = [];
  _markasKonst.statusPulang = 'siaga';
  _markasKonst.transisiPulang = null;
  _markasKonst.jalurPulang = [];
  _markasKonst.stateJalurPulang = { idx: 0 };
}

function daftarkanMarkasKonstruksi(konfig = {}) {
  _markasKonst.THREE = konfig.THREE || null;
  _markasKonst.grupDunia = konfig.grupDunia || null;
  _markasKonst.trukMolen = konfig.trukMolen || null;
  _markasKonst.kru = Array.isArray(konfig.kru) ? konfig.kru.filter(Boolean) : [];
  if (konfig.posParkir) _markasKonst.posParkir = { ..._markasKonst.posParkir, ...konfig.posParkir };
  if (Array.isArray(konfig.posStandby) && konfig.posStandby.length) {
    _markasKonst.posStandby = konfig.posStandby.map(p => ({ ...p }));
  }
  _markasKonst.statusPulang = 'siaga';
  _markasKonst.transisiPulang = null;
  _markasKonst.jalurPulang = [];
  _markasKonst.stateJalurPulang = { idx: 0 };
  _rutinKonst.fase = 'siaga';
  _rutinKonst.timer = 0;
  _rutinKonst.lokasi = null;
  for (const ak of _markasKonst.kru) _setAktorTukangBangunan.add(ak);
  _markasKonst.terdaftar = Boolean(_markasKonst.trukMolen || _markasKonst.kru.length);
}

function apakahAktorTukangBangunan(aktor) {
  return Boolean(aktor && _setAktorTukangBangunan.has(aktor));
}

function _gerakStandbyKonstruksi(aktor, tx, tz, rotAkhir, step, waktu) {
  if (!aktor || !aktor.position) return true;
  if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(aktor)) return false;
  aktor.visible = true;
  if (aktor.userData && typeof aktor.userData._skalaAsliKru === 'number' && aktor.scale && typeof aktor.scale.setScalar === 'function') {
    aktor.scale.setScalar(aktor.userData._skalaAsliKru);
  }
  const yFn = typeof tinggiPermukaanPeta === 'function' ? tinggiPermukaanPeta : (() => 0.14);
  const dx = tx - aktor.position.x;
  const dz = tz - aktor.position.z;
  const dist = Math.hypot(dx, dz);
  aktor.position.y = Math.max(0.14, yFn(aktor.position.x, aktor.position.z) ?? 0.14);
  if (dist > 0.30) {
    const s = Math.min(dist, ATURAN_RENOVASI.kecepatanJalan * step);
    aktor.position.x += (dx / dist) * s;
    aktor.position.z += (dz / dist) * s;
    if (aktor.rotation) aktor.rotation.y += _sudutRenov(aktor.rotation.y, Math.atan2(dx, dz)) * Math.min(1, step * 10);
    if (typeof animasikan === 'function') animasikan(aktor, 'jalan', waktu * 1.1, step);
    return false;
  }
  aktor.position.x = tx;
  aktor.position.z = tz;
  if (aktor.rotation && typeof rotAkhir === 'number') {
    aktor.rotation.y += _sudutRenov(aktor.rotation.y, rotAkhir) * Math.min(1, step * 8);
  }
  if (typeof animasikan === 'function') animasikan(aktor, 'diam', waktu, step);
  return true;
}

function panggilRenovasiBangunan(kasus, opsi = {}) {
  if (!kasus) return null;
  const sudah = DAFTAR_RENOVASI_AKTIF.find(p => p.nama === kasus.nama);
  if (sudah) return sudah;
  _batalkanProyekRutin(); // renovasi kebakaran menyela proyek rutin

  const THREEref = opsi.THREE || kasus.THREE || _markasKonst.THREE || (typeof THREE !== 'undefined' ? THREE : null);
  const induk = opsi.induk || kasus.grupDunia || _markasKonst.grupDunia || null;
  const cx = Number(kasus.x) || 0;
  const cz = Number(kasus.z) || 0;
  const yFn = typeof tinggiPermukaanPeta === 'function' ? tinggiPermukaanPeta : (() => 0.14);
  const cy = typeof kasus.y === 'number' ? kasus.y : Math.max(0.08, yFn(cx, cz) ?? 0.14);
  const radius = Math.max(4.5, Math.min(14, Number(kasus.radius) || 6.5));

  const grup = THREEref ? new THREEref.Group() : null;
  if (grup) {
    grup.userData = { adalahPerancah: true, abaikanHangus: true };
    if (induk && typeof induk.add === 'function') induk.add(grup);
  }

  const titikKerja = [
    { x: cx - radius * 0.48, z: cz + radius * 0.72 },
    { x: cx, z: cz + radius * 0.76 },
    { x: cx + radius * 0.48, z: cz + radius * 0.72 }
  ];

  // Pakai kru permanen + Mobil Molen dari Kantor Tukang Bangunan bila tersedia & tidak sedang dipakai proyek lain
  const pakaiKruMarkas = Boolean(
    _markasKonst.terdaftar &&
    _markasKonst.trukMolen &&
    _markasKonst.kru.length > 0 &&
    !DAFTAR_RENOVASI_AKTIF.some(p => p.pakaiKruMarkas)
  );

  const daftarTukang = [];
  if (pakaiKruMarkas) {
    for (let i = 0; i < _markasKonst.kru.length; i++) {
      const ak = _markasKonst.kru[i];
      const tkPos = titikKerja[i % titikKerja.length];
      ak.userData = ak.userData || {};
      ak.userData._tahapRenovasi = 'bersihkan_puing';
      daftarTukang.push({
        idx: i,
        aktor: ak,
        targetX: tkPos.x,
        targetZ: tkPos.z
      });
    }
  } else {
    // Fallback aman bila dipanggil tanpa inisialisasi peta/markas
    const dt = (typeof DAFTAR_TOKOH !== 'undefined') ? DAFTAR_TOKOH.find(tk => tk.nama === 'Tukang Bangunan') : null;
    const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta((dt && dt.tinggi) || 1.02) : 0.73;
    if (THREEref && grup && dt && typeof buatKarakter === 'function') {
      for (let i = 0; i < ATURAN_RENOVASI.jumlahTukang; i++) {
        const res = buatKarakter(THREEref, { ...dt, lambai: false });
        const aktor = res.grup || res;
        aktor.scale.setScalar(sk);
        aktor.position.set(cx + (i - 1) * 2.2, cy, cz + radius + 3.8 + i * 0.6);
        aktor.userData = aktor.userData || {};
        aktor.userData.nama = `Tukang Bangunan ${i + 1} (${kasus.nama})`;
        aktor.userData.namaTokoh = dt.nama;
        aktor.userData.abaikanHangus = true;
        aktor.userData._tahapRenovasi = 'bersihkan_puing';
        grup.add(aktor);
        _setAktorTukangBangunan.add(aktor);
        daftarTukang.push({ idx: i, aktor, targetX: titikKerja[i].x, targetZ: titikKerja[i].z });
      }
    }
  }

  const vfx = (THREEref && grup && typeof buatVfxRenovasi === 'function')
    ? buatVfxRenovasi(THREEref, grup, { jumlah: 18 })
    : null;

  const posParkirTkp = { x: cx + Math.min(5.2, radius * 0.45), z: cz + radius + 6.4 };
  const trukMolen = pakaiKruMarkas ? _markasKonst.trukMolen : null;
  const sudahDiKabin = pakaiKruMarkas && _markasKonst.statusPulang === 'mengemudi_pulang';
  const kruAktor = daftarTukang.map(t => t.aktor);
  const jalurKeTkp = (trukMolen && typeof buatJalurJalanTruk === 'function')
    ? buatJalurJalanTruk(trukMolen.position, posParkirTkp)
    : [posParkirTkp];

  const proyek = {
    nama: kasus.nama,
    THREE: THREEref,
    grup,
    cx, cy, cz, radius,
    grupBangunan: kasus.grupBangunan || [],
    puing: kasus.puing || [],
    tukang: daftarTukang,
    pakaiKruMarkas,
    trukMolen,
    posParkirTkp,
    jalurTruk: jalurKeTkp,
    stateJalur: { idx: 0 },
    // Fase armada proyek: 'naik_molen' -> 'menuju_lokasi' -> 'turun_molen' -> 'kerja_renovasi'
    faseArmada: pakaiKruMarkas ? (sudahDiKabin ? 'menuju_lokasi' : 'naik_molen') : 'kerja_renovasi',
    transisiKru: (pakaiKruMarkas && !sudahDiKabin && trukMolen && typeof mulaiTransisiNaikTruk === 'function')
      ? mulaiTransisiNaikTruk(trukMolen, kruAktor)
      : null,
    perancahTerpasang: false,
    vfx,
    tahap: 'bersihkan_puing',
    timer: 0,
    durasiTotal: opsi.durasiTotal || ATURAN_RENOVASI.durasiTotal,
    hangusAwal: typeof kasus.hangusAwal === 'number' ? kasus.hangusAwal : 0.85,
    progres: 0,
    onSelesai: typeof kasus.onSelesai === 'function' ? kasus.onSelesai : null
  };

  if (pakaiKruMarkas) {
    _markasKonst.statusPulang = 'siaga';
    _markasKonst.transisiPulang = null;
  } else {
    _pasangPerancahProyek(proyek);
  }

  DAFTAR_RENOVASI_AKTIF.push(proyek);
  return proyek;
}

function _mulaiKepulanganMolen() {
  if (!_markasKonst.terdaftar || !_markasKonst.trukMolen) return;
  _markasKonst.statusPulang = 'naik_molen';
  _markasKonst.transisiPulang = typeof mulaiTransisiNaikTruk === 'function'
    ? mulaiTransisiNaikTruk(_markasKonst.trukMolen, _markasKonst.kru)
    : null;
  _markasKonst.jalurPulang = typeof buatJalurJalanTruk === 'function'
    ? buatJalurJalanTruk(_markasKonst.trukMolen.position, _markasKonst.posParkir)
    : [{ x: _markasKonst.posParkir.x, z: _markasKonst.posParkir.z }];
  _markasKonst.stateJalurPulang = { idx: 0 };
}

function _perbaruiKepulanganMolen(step, waktu, opsi = {}) {
  if (!_markasKonst.terdaftar || !_markasKonst.trukMolen) return false;
  if (_markasKonst.statusPulang === 'siaga') return false;
  // Jangan bajak Mobil Molen jika pemain sedang mengendarainya!
  if (opsi.kendaraanPemain && opsi.kendaraanPemain === _markasKonst.trukMolen) return true;

  const truk = _markasKonst.trukMolen;
  const kru = _markasKonst.kru;

  if (_markasKonst.statusPulang === 'naik_molen') {
    const selesaiNaik = typeof perbaruiTransisiNaikTruk === 'function' && _markasKonst.transisiPulang
      ? perbaruiTransisiNaikTruk(truk, kru, _markasKonst.transisiPulang, step, waktu)
      : true;
    if (selesaiNaik) {
      _markasKonst.statusPulang = 'mengemudi_pulang';
      _markasKonst.transisiPulang = null;
      _markasKonst.jalurPulang = typeof buatJalurJalanTruk === 'function'
        ? buatJalurJalanTruk(truk.position, _markasKonst.posParkir)
        : [{ x: _markasKonst.posParkir.x, z: _markasKonst.posParkir.z }];
      _markasKonst.stateJalurPulang = { idx: 0 };
      if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(truk, kru, waktu, step);
    }
    return true;
  }

  if (_markasKonst.statusPulang === 'mengemudi_pulang') {
    const tiba = typeof gerakTrukIkutiJalur === 'function'
      ? gerakTrukIkutiJalur(truk, _markasKonst.jalurPulang, _markasKonst.stateJalurPulang, ATURAN_RENOVASI.kecepatanMolenPulang, step, _markasKonst.posParkir.rot, { lampuAktif: false, sedangCor: false })
      : true;
    if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(truk, kru, waktu, step);
    if (tiba) {
      _markasKonst.statusPulang = 'turun_molen';
      _markasKonst.transisiPulang = typeof mulaiTransisiTurunTruk === 'function'
        ? mulaiTransisiTurunTruk(truk, kru)
        : null;
    }
    return true;
  }

  if (_markasKonst.statusPulang === 'turun_molen') {
    const selesaiTurun = typeof perbaruiTransisiTurunTruk === 'function' && _markasKonst.transisiPulang
      ? perbaruiTransisiTurunTruk(truk, kru, _markasKonst.transisiPulang, step, waktu)
      : true;
    if (selesaiTurun) {
      _markasKonst.statusPulang = 'siaga';
      _markasKonst.transisiPulang = null;
      return false;
    }
    return true;
  }

  return false;
}

function perbaruiTukangBangunan(dt, waktu = 0, opsi = {}) {
  const step = Math.min(Math.max(dt || 0, 0), 0.12);
  const sedangAdaProyekMarkas = DAFTAR_RENOVASI_AKTIF.some(p => p.pakaiKruMarkas);

  // Jika markas konstruksi tidak sedang menjalankan proyek: selesaikan kepulangan Mobil Molen atau standby di kantor!
  if (_markasKonst.terdaftar && !sedangAdaProyekMarkas) {
    const masihPulang = _perbaruiKepulanganMolen(step, waktu, opsi);
    if (!masihPulang && !_perbaruiProyekRutin(step, waktu, opsi)) {
      for (let i = 0; i < _markasKonst.kru.length; i++) {
        const ak = _markasKonst.kru[i];
        const stP = _markasKonst.posStandby[i] || _markasKonst.posStandby[0];
        _pasangAlatTukang(ak, _markasKonst.THREE, null);
        _gerakStandbyKonstruksi(ak, stP.x, stP.z, stP.rot, step, waktu + i * 0.5);
      }
    }
  }

  if (!DAFTAR_RENOVASI_AKTIF.length) return;

  for (let i = DAFTAR_RENOVASI_AKTIF.length - 1; i >= 0; i--) {
    const p = DAFTAR_RENOVASI_AKTIF[i];
    const kruAktor = p.tukang.map(t => t.aktor);
    const pemainMengemudiMolen = Boolean(p.trukMolen && opsi.kendaraanPemain && opsi.kendaraanPemain === p.trukMolen);

    // 1. Fase berangkat naik Mobil Molen -> mengemudi lewat jalan -> turun di lokasi bangunan hangus!
    if (p.pakaiKruMarkas && p.trukMolen && p.faseArmada !== 'kerja_renovasi') {
      if (pemainMengemudiMolen) {
        // Jika pemain sedang mengendarai Mobil Molen, langsung lanjutkan renovasi dengan kru tanpa membajak kendaraan
        p.faseArmada = 'kerja_renovasi';
        _pasangPerancahProyek(p);
      } else if (p.faseArmada === 'naik_molen') {
        const selesai = typeof perbaruiTransisiNaikTruk === 'function' && p.transisiKru
          ? perbaruiTransisiNaikTruk(p.trukMolen, kruAktor, p.transisiKru, step, waktu)
          : true;
        if (selesai) {
          p.faseArmada = 'menuju_lokasi';
          p.transisiKru = null;
          if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(p.trukMolen, kruAktor, waktu, step);
        }
        continue;
      } else if (p.faseArmada === 'menuju_lokasi') {
        const rotTkp = Math.atan2(p.cx - p.posParkirTkp.x, p.cz - p.posParkirTkp.z) + Math.PI; // buritan talang cor menghadap bangunan!
        const tiba = typeof gerakTrukIkutiJalur === 'function'
          ? gerakTrukIkutiJalur(p.trukMolen, p.jalurTruk, p.stateJalur, ATURAN_RENOVASI.kecepatanMolen, step, rotTkp, { lampuAktif: true, sedangCor: false })
          : true;
        if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(p.trukMolen, kruAktor, waktu, step);
        if (tiba) {
          p.faseArmada = 'turun_molen';
          p.transisiKru = typeof mulaiTransisiTurunTruk === 'function'
            ? mulaiTransisiTurunTruk(p.trukMolen, kruAktor)
            : null;
          _pasangPerancahProyek(p);
        }
        continue;
      } else if (p.faseArmada === 'turun_molen') {
        const selesai = typeof perbaruiTransisiTurunTruk === 'function' && p.transisiKru
          ? perbaruiTransisiTurunTruk(p.trukMolen, kruAktor, p.transisiKru, step, waktu)
          : true;
        if (selesai) {
          p.faseArmada = 'kerja_renovasi';
          p.transisiKru = null;
          _pasangPerancahProyek(p);
        }
        continue;
      }
    }

    _pasangPerancahProyek(p);

    // Putar drum molen lebih cepat saat tahap perbaikan struktur & pengecoran!
    if (p.trukMolen && !pemainMengemudiMolen && typeof putarRodaMobil === 'function') {
      const sedangCor = p.tahap === 'perbaiki_struktur';
      if (p.trukMolen.userData && p.trukMolen.userData.molen) {
        p.trukMolen.userData.molen.sedangCor = sedangCor;
      }
      putarRodaMobil(p.trukMolen, 0, 0, { kecepatan: 0, aktif: true, lampuAktif: false, sedangCor });
    }

    const t1 = ATURAN_RENOVASI.tahap.bersihkan_puing;
    const t2 = t1 + ATURAN_RENOVASI.tahap.perbaiki_struktur;
    const skalaWaktu = p.durasiTotal / ATURAN_RENOVASI.durasiTotal;
    const batas1 = t1 * skalaWaktu;
    const batas2 = t2 * skalaWaktu;

    let adaSampai = p.tukang.length === 0;
    for (let k = 0; k < p.tukang.length; k++) {
      const tk = p.tukang[k];
      const a = tk.aktor;
      if (!a || !a.position) continue;
      if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(a)) continue;
      a.visible = true;
      const goyangX = Math.sin(waktu * 0.45 + k * 2.1) * 0.9;
      const tx = tk.targetX + (p.progres > 0.05 ? goyangX : 0);
      const tz = tk.targetZ;
      const dx = tx - a.position.x;
      const dz = tz - a.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.45 && p.timer <= 0.01) {
        const s = Math.min(dist, ATURAN_RENOVASI.kecepatanJalan * step);
        a.position.x += (dx / dist) * s;
        a.position.z += (dz / dist) * s;
        if (a.rotation) a.rotation.y += _sudutRenov(a.rotation.y, Math.atan2(dx, dz)) * Math.min(1, step * 10);
        if (typeof animasikan === 'function') animasikan(a, 'jalan', waktu * 1.15 + k, step);
      } else {
        adaSampai = true;
        if (dist > 0.08) {
          const s = Math.min(dist, 0.9 * step);
          a.position.x += (dx / dist) * s;
          a.position.z += (dz / dist) * s;
        }
        const rotKeGedung = Math.atan2(p.cx - a.position.x, p.cz - a.position.z);
        if (a.rotation) a.rotation.y += _sudutRenov(a.rotation.y, rotKeGedung) * Math.min(1, step * 8);
        a.userData._tahapRenovasi = p.tahap;
        const prop = p.tahap === 'bersihkan_puing'
          ? null
          : (p.tahap === 'perbaiki_struktur' ? 'paluTukang' : 'kuasCatRoll');
        _pasangAlatTukang(a, p.THREE, prop);
        if (typeof animasikan === 'function') animasikan(a, 'renovasi_bangunan', waktu + k * 1.3, step);
      }
    }

    if (!adaSampai) continue;

    p.timer += step;
    p.progres = Math.min(1, p.timer / Math.max(1, p.durasiTotal));

    if (p.timer < batas1) {
      p.tahap = 'bersihkan_puing';
      const u = p.timer / Math.max(0.1, batas1);
      if (typeof aturSkalaPuing === 'function') aturSkalaPuing(p.puing, 1 - u);
      if (typeof terapkanHangusBangunan === 'function') {
        terapkanHangusBangunan(p.grupBangunan, p.hangusAwal * (1 - u * 0.12), false, 0, waktu);
      }
    } else if (p.timer < batas2) {
      p.tahap = 'perbaiki_struktur';
      const u = (p.timer - batas1) / Math.max(0.1, batas2 - batas1);
      if (typeof aturSkalaPuing === 'function') aturSkalaPuing(p.puing, 0);
      if (typeof terapkanHangusBangunan === 'function') {
        terapkanHangusBangunan(p.grupBangunan, p.hangusAwal * (0.88 - u * 0.35), false, u, waktu);
      }
    } else {
      p.tahap = 'cat_ulang';
      const u = Math.min(1, (p.timer - batas2) / Math.max(0.1, p.durasiTotal - batas2));
      if (typeof terapkanHangusBangunan === 'function') {
        terapkanHangusBangunan(p.grupBangunan, p.hangusAwal * 0.53 * (1 - u), false, 1 - u, waktu);
      }
    }

    if (p.vfx) {
      p.vfx.perbarui(step, p.cx, p.cy, p.cz + p.radius * 0.55, p.radius * 0.75, p.tahap, true);
    }

    if (p.timer >= p.durasiTotal) {
      if (typeof hapusPuingKebakaran === 'function') hapusPuingKebakaran(p.puing);
      if (typeof pulihkanMaterialBangunan === 'function') pulihkanMaterialBangunan(p.grupBangunan);
      if (p.trukMolen && p.trukMolen.userData && p.trukMolen.userData.molen) {
        p.trukMolen.userData.molen.sedangCor = false;
      }
      const pakaiMolen = p.pakaiKruMarkas;
      _hapusProyekRenovasi(p);
      DAFTAR_RENOVASI_AKTIF.splice(i, 1);
      _totalRenovasiSelesai += 1;
      if (pakaiMolen) _mulaiKepulanganMolen();
      if (p.onSelesai) p.onSelesai(p.nama);
    }
  }
}

function ambilTargetKameraKonstruksi() {
  if (DAFTAR_RENOVASI_AKTIF.length > 0) {
    const p = DAFTAR_RENOVASI_AKTIF[0];
    if (p.trukMolen && p.trukMolen.position && p.faseArmada !== 'kerja_renovasi') {
      return {
        x: p.trukMolen.position.x,
        y: (p.trukMolen.position.y || 0) + 2.4,
        z: p.trukMolen.position.z,
        label: `Mobil Molen (${p.faseArmada})`
      };
    }
    return { x: p.cx, y: p.cy + 3.0, z: p.cz, label: `Renovasi ${p.nama}` };
  }
  if (_markasKonst.statusPulang !== 'siaga' && _markasKonst.trukMolen && _markasKonst.trukMolen.position) {
    return {
      x: _markasKonst.trukMolen.position.x,
      y: (_markasKonst.trukMolen.position.y || 0) + 2.4,
      z: _markasKonst.trukMolen.position.z,
      label: `Mobil Molen (${_markasKonst.statusPulang})`
    };
  }
  return { x: _markasKonst.posParkir.x, y: 2.5, z: _markasKonst.posParkir.z, label: 'Kantor Tukang Bangunan' };
}

function ambilRingkasanRenovasi() {
  const proyek = DAFTAR_RENOVASI_AKTIF.map(p => ({
    nama: p.nama,
    faseArmada: p.faseArmada,
    tahap: p.tahap,
    persen: Math.round(p.progres * 100),
    progres: Math.round(p.progres * 100),
    sisaDetik: Math.max(0, Math.ceil(p.durasiTotal - p.timer))
  }));
  return {
    aktif: DAFTAR_RENOVASI_AKTIF.length,
    totalSelesai: _totalRenovasiSelesai,
    markasTerdaftar: _markasKonst.terdaftar,
    statusPulangMolen: _markasKonst.statusPulang,
    proyekRutin: {
      fase: _rutinKonst.fase,
      lokasi: _rutinKonst.lokasi ? _rutinKonst.lokasi.nama : null,
      progresDinding: Math.round(_rutinKonst.progresDinding * 100),
      totalSelesai: _rutinKonst.totalProyekSelesai
    },
    punyaMobilMolen: Boolean(_markasKonst.trukMolen),
    proyek,
    daftar: proyek
  };
}

// ============================================================================
// PROYEK RUTIN CV KARYA KONSTRUKSI (saat tidak ada renovasi kebakaran)
// Siklus sebab-akibat lengkap, kru tidak lagi diam di kantor:
//   siaga/briefing -> muat material dari gudang ke truk molen (angkut)
//   -> naik molen -> berangkat lewat path jalan khusus ke lokasi proyek
//   -> turun, pasang perancah & pagar proyek
//   -> kerja: 1 aduk semen, 1 angkut material truk<->dinding, 1 pasang bata
//      (dinding bata benar-benar tumbuh baris demi baris)
//   -> mengecat dinding (warna bata berubah jadi cat) -> istirahat di tenda
//   -> bongkar peralatan ke truk -> naik -> pulang -> turun standby
//   -> proyek berikutnya di lokasi lain. Renovasi kebakaran menyela kapan pun.
// ============================================================================

const LOKASI_PROYEK_RUTIN = [
  { nama: 'Dinding Pagar Jl. Raya Selatan', x: 90, z: 117.5, parkir: { x: 90, z: 128.6, rot: Math.PI } },
  { nama: 'Pos Jaga Dekat Pos Ronda', x: 18, z: 117.5, parkir: { x: 18, z: 128.6, rot: Math.PI } },
  { nama: 'Gerbang Lahan Jl. Raya Timur', x: 184, z: 60, parkir: { x: 193.5, z: 60, rot: Math.PI / 2 } }
];

const _rutinKonst = {
  fase: 'siaga', // siaga|muat|naik|berangkat|turun|kerja|cat|istirahat|bongkar|naik_pulang|pulang|turun_pulang
  timer: 0,
  indeksLokasi: 0,
  lokasi: null,
  jalur: [],
  stateJalur: { idx: 0 },
  transisi: null,
  grupSitus: null,
  bata: [],
  bahanDinding: null,
  progresDinding: 0,
  tugasKru: [], // per kru: {mode:'ke'|'kerja', tx,tz, bolak:bool}
  totalProyekSelesai: 0
};

function _notifKonstruksi(teks) {
  if (typeof kirimNotifikasi === 'function') {
    kirimNotifikasi('tukang_bangunan', teks, { warna: '#f59e0b' });
  }
}

function _lantaiKonst(x, z) {
  const yFn = typeof tinggiPermukaanPeta === 'function' ? tinggiPermukaanPeta : null;
  const y = yFn ? yFn(x, z) : 0.14;
  return Math.max(0.12, (typeof y === 'number' && Number.isFinite(y)) ? y : 0.14);
}

// Jalan menuju titik dengan kolisi 3D; kembalikan jarak tersisa.
function _jalanKruKonst(aktor, tx, tz, step, waktu, animJalan = 'jalan', kecepatan = 2.6) {
  if (!aktor || !aktor.position) return 0;
  const pos = aktor.position;
  const dx = tx - pos.x, dz = tz - pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.28) {
    const maju = Math.min(dist, kecepatan * step);
    let nx = pos.x + (dx / dist) * maju;
    let nz = pos.z + (dz / dist) * maju;
    let ny = _lantaiKonst(nx, nz);
    if (typeof gerakDenganKolisi3D === 'function') {
      const sk = (aktor.scale && aktor.scale.y) || 0.73;
      const r3 = gerakDenganKolisi3D({
        x: pos.x, y: pos.y, z: pos.z, nx, nz, skala: sk,
        pijakanDasar: _lantaiKonst,
        konteks: { abaikanAktor: aktor, rotY: Math.atan2(dx, dz) }
      });
      nx = r3.x; nz = r3.z; ny = Math.max(ny, r3.lantaiY || 0);
    }
    pos.set(nx, ny, nz);
    if (aktor.rotation) {
      aktor.rotation.y += _sudutRenov(aktor.rotation.y, Math.atan2(dx, dz)) * Math.min(1, step * 9);
    }
    if (typeof animasikan === 'function') animasikan(aktor, animJalan, waktu, step);
  }
  return Math.hypot(tx - pos.x, tz - pos.z);
}

function _hadapKruKonst(aktor, tx, tz, step) {
  if (aktor && aktor.rotation && aktor.position) {
    const target = Math.atan2(tx - aktor.position.x, tz - aktor.position.z);
    aktor.rotation.y += _sudutRenov(aktor.rotation.y, target) * Math.min(1, step * 8);
  }
}

// Tumpukan bata/ember yang dipeluk saat mengangkut material.
function _aturBebanKru(aktor, tampil) {
  if (!aktor) return;
  if (tampil && !aktor.userData._bebanKonst && _markasKonst.THREE) {
    const T = _markasKonst.THREE;
    const grup = new T.Group();
    const bahanBata = new T.MeshLambertMaterial({ color: 0xb45309 });
    const bahanAbu = new T.MeshLambertMaterial({ color: 0x78716c });
    for (let baris = 0; baris < 3; baris++) {
      for (let kolom = 0; kolom < 2; kolom++) {
        const bata = new T.Mesh(new T.BoxGeometry(0.30, 0.11, 0.16), baris === 1 ? bahanAbu : bahanBata);
        bata.position.set((kolom - 0.5) * 0.32 + (baris % 2) * 0.05, baris * 0.12, 0);
        grup.add(bata);
      }
    }
    grup.position.set(0, 0.82, 0.40);
    grup.rotation.x = -0.12;
    aktor.add(grup);
    aktor.userData._bebanKonst = grup;
  }
  if (aktor.userData._bebanKonst) aktor.userData._bebanKonst.visible = !!tampil;
}

// Bangun situs proyek: fondasi, dinding bata yang tumbuh, perancah, tenda
// istirahat, tumpukan pasir/semen/bata, kerucut, dan papan proyek.
function _bangunSitusProyek(lokasi) {
  const T = _markasKonst.THREE;
  const induk = _markasKonst.grupDunia;
  if (!T || !induk) return;
  _hapusSitusProyek();
  const grup = new T.Group();
  const y0 = _lantaiKonst(lokasi.x, lokasi.z);
  grup.position.set(lokasi.x, y0, lokasi.z);
  grup.userData = { abaikanHangus: true, dinamis: true };
  const kotak = (w, h, d, warna, x, y, z, bahan) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), bahan || new T.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, z);
    grup.add(m);
    return m;
  };
  const tabung = (rA, rB, t, warna, x, y, z, seg = 10) => {
    const m = new T.Mesh(new T.CylinderGeometry(rA, rB, t, seg), new T.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, z);
    grup.add(m);
    return m;
  };
  // Pelat fondasi + galian tanah
  kotak(11, 0.16, 7.5, 0xa8a29e, 0, 0.08, 0);
  kotak(11.6, 0.06, 8.1, 0x8a6d4b, 0, 0.03, 0);
  // Dinding bata: 8 baris x 10 bata, muncul mengikuti progres
  _rutinKonst.bahanDinding = new T.MeshLambertMaterial({ color: 0xb45309 });
  _rutinKonst.bata = [];
  for (let baris = 0; baris < 8; baris++) {
    for (let kolom = 0; kolom < 10; kolom++) {
      const geser = (baris % 2) * 0.31;
      const bata = kotak(0.58, 0.24, 0.30, 0, -2.79 + kolom * 0.62 + geser, 0.30 + baris * 0.27, -1.6, _rutinKonst.bahanDinding);
      bata.visible = false;
      _rutinKonst.bata.push(bata);
    }
    // Kolom beton di kedua ujung ikut tumbuh per baris
    for (const sx of [-3.35, 3.35]) {
      const kolomBeton = kotak(0.42, 0.27, 0.42, 0xd6d3d1, sx, 0.30 + baris * 0.27, -1.6);
      kolomBeton.visible = false;
      _rutinKonst.bata.push(kolomBeton);
    }
  }
  // Tumpukan pasir, adukan semen basah, karung semen, palet bata
  const pasir = new T.Mesh(new T.ConeGeometry(1.15, 0.85, 12), new T.MeshLambertMaterial({ color: 0xd9b878 }));
  pasir.position.set(-4.2, 0.42, 1.4);
  grup.add(pasir);
  tabung(0.85, 0.95, 0.22, 0x57534e, -2.2, 0.20, 1.6, 14); // bak adukan
  tabung(0.78, 0.78, 0.08, 0x8d8577, -2.2, 0.33, 1.6, 14); // permukaan adukan basah
  for (let i = 0; i < 4; i++) kotak(0.72, 0.22, 0.46, 0xe7e5e4, 4.3, 0.27 + Math.floor(i / 2) * 0.24, 1.2 + (i % 2) * 0.55);
  kotak(1.5, 0.12, 1.1, 0xa16207, 2.6, 0.22, 1.7);
  for (let baris = 0; baris < 3; baris++) {
    for (let kolom = 0; kolom < 4; kolom++) {
      kotak(0.34, 0.15, 0.20, 0x9a3412, 2.05 + kolom * 0.37, 0.36 + baris * 0.17, 1.7 + (baris % 2) * 0.08);
    }
  }
  // Tenda istirahat: terpal biru di 4 tiang + tikar + galon minum
  for (const sx of [-1.3, 1.3]) for (const sz of [-0.9, 0.9]) {
    tabung(0.035, 0.035, 2.0, 0x44403c, -4.0 + sx, 1.0, -2.2 + sz, 6);
  }
  const terpal = kotak(3.1, 0.06, 2.3, 0x2563eb, -4.0, 2.05, -2.2);
  terpal.rotation.z = 0.06;
  kotak(2.6, 0.05, 1.7, 0x65a30d, -4.0, 0.19, -2.2);
  tabung(0.19, 0.19, 0.55, 0x38bdf8, -2.9, 0.44, -2.9, 10);
  // Papan proyek
  tabung(0.05, 0.05, 1.7, 0x44403c, 4.9, 0.85, 3.1, 6);
  kotak(1.9, 1.05, 0.08, 0xf59e0b, 4.9, 1.75, 3.1);
  kotak(1.7, 0.85, 0.09, 0x1e3a5f, 4.9, 1.75, 3.12);
  induk.add(grup);
  _rutinKonst.grupSitus = grup;
  _rutinKonst.progresDinding = 0;
  // Perancah + kerucut keselamatan dari properti yang sudah ada
  if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined') {
    if (DAFTAR_PROPERTI.perancahBangunan) {
      const p = buatProperti('perancahBangunan', T, grup, { x: 0, y: 0.16, z: -2.75, tanpaLOD: true });
      if (p) p.userData.abaikanHangus = true;
    }
    if (DAFTAR_PROPERTI.kerucutParkir) {
      for (const ox of [-5.2, 0, 5.2]) {
        const kr = buatProperti('kerucutParkir', T, grup, { x: ox, y: 0.16, z: 3.9, tanpaLOD: true });
        if (kr) kr.userData.abaikanHangus = true;
      }
    }
  }
}

function _hapusSitusProyek() {
  if (_rutinKonst.grupSitus && _rutinKonst.grupSitus.parent) {
    _rutinKonst.grupSitus.parent.remove(_rutinKonst.grupSitus);
  }
  _rutinKonst.grupSitus = null;
  _rutinKonst.bata = [];
  _rutinKonst.bahanDinding = null;
}

function _batalkanProyekRutin() {
  _hapusSitusProyek();
  for (const ak of _markasKonst.kru) {
    _aturBebanKru(ak, false);
    _pasangAlatTukang(ak, _markasKonst.THREE, null);
  }
  _rutinKonst.fase = 'siaga';
  _rutinKonst.timer = 0;
  _rutinKonst.transisi = null;
  _rutinKonst.tugasKru = [];
}

// Bolak-balik angkut material antara titik A dan B untuk satu kru.
function _angkutBolakBalik(aktor, a, b, tugas, step, waktu) {
  const tujuan = tugas.bolak ? a : b;
  const sisa = _jalanKruKonst(aktor, tujuan.x, tujuan.z, step, waktu, 'angkut_material', 2.1);
  _aturBebanKru(aktor, !tugas.bolak);
  if (sisa < 0.35) tugas.bolak = !tugas.bolak;
}

function _perbaruiProyekRutin(step, waktu, opsi = {}) {
  const kru = _markasKonst.kru;
  const truk = _markasKonst.trukMolen;
  if (!kru.length || !truk) return false;
  if (opsi.kendaraanPemain && opsi.kendaraanPemain === truk) {
    // Pemain memakai molen: kru siaga di kantor, proyek ditunda
    for (let i = 0; i < kru.length; i++) {
      const stP = _markasKonst.posStandby[i] || _markasKonst.posStandby[0];
      _aturBebanKru(kru[i], false);
      if (_jalanKruKonst(kru[i], stP.x, stP.z, step, waktu + i, 'jalan') < 0.35 && typeof animasikan === 'function') {
        animasikan(kru[i], 'siaga_tukang', waktu + i * 1.7, step);
      }
    }
    return true;
  }
  const R = _rutinKonst;
  R.timer += step;
  const lokasi = R.lokasi || LOKASI_PROYEK_RUTIN[R.indeksLokasi % LOKASI_PROYEK_RUTIN.length];
  const gudang = { x: 151.7, z: 113.5 };           // depan gerbang gudang kantor
  const bakTrukKantor = { x: 144.2, z: 121.5 };    // belakang molen di pelataran

  if (R.fase === 'siaga') {
    for (let i = 0; i < kru.length; i++) {
      const stP = _markasKonst.posStandby[i] || _markasKonst.posStandby[0];
      _pasangAlatTukang(kru[i], _markasKonst.THREE, null);
      _aturBebanKru(kru[i], false);
      if (_jalanKruKonst(kru[i], stP.x, stP.z, step, waktu + i, 'jalan') < 0.35) {
        _hadapKruKonst(kru[i], 148, 135, step);
        if (typeof animasikan === 'function') animasikan(kru[i], 'siaga_tukang', waktu + i * 1.7, step);
      }
    }
    if (R.timer > 7) {
      R.lokasi = LOKASI_PROYEK_RUTIN[R.indeksLokasi % LOKASI_PROYEK_RUTIN.length];
      R.fase = 'muat';
      R.timer = 0;
      R.tugasKru = kru.map((_, i) => ({ bolak: i % 2 === 1 }));
      _notifKonstruksi(`🏗️ Tukang bangunan memuat material untuk proyek ${R.lokasi.nama}`);
    }
    return true;
  }

  if (R.fase === 'muat' || R.fase === 'bongkar') {
    const diKantor = R.fase === 'muat';
    const a = diKantor ? gudang : { x: lokasi.x + 2.6, z: lokasi.z + 1.7 };
    const b = diKantor ? bakTrukKantor : { x: lokasi.parkir.x, z: lokasi.parkir.z - 3.4 };
    for (let i = 0; i < kru.length; i++) {
      if (!R.tugasKru[i]) R.tugasKru[i] = { bolak: false };
      _angkutBolakBalik(kru[i], a, b, R.tugasKru[i], step, waktu + i * 0.8);
    }
    if (R.timer > 14) {
      for (const ak of kru) _aturBebanKru(ak, false);
      R.fase = diKantor ? 'naik' : 'naik_pulang';
      R.timer = 0;
      R.transisi = typeof mulaiTransisiNaikTruk === 'function' ? mulaiTransisiNaikTruk(truk, kru) : null;
    }
    return true;
  }

  if (R.fase === 'naik' || R.fase === 'naik_pulang') {
    const selesai = typeof perbaruiTransisiNaikTruk === 'function' && R.transisi
      ? perbaruiTransisiNaikTruk(truk, kru, R.transisi, step, waktu)
      : true;
    if (selesai) {
      const tujuan = R.fase === 'naik' ? lokasi.parkir : _markasKonst.posParkir;
      R.jalur = typeof buatJalurJalanTruk === 'function'
        ? buatJalurJalanTruk(truk.position, tujuan)
        : [{ x: tujuan.x, z: tujuan.z }];
      R.stateJalur = { idx: 0 };
      R.fase = R.fase === 'naik' ? 'berangkat' : 'pulang';
      R.timer = 0;
      R.transisi = null;
      if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(truk, kru, waktu, step);
      _notifKonstruksi(R.fase === 'berangkat'
        ? `🚛 Mobil molen berangkat ke proyek ${lokasi.nama}`
        : '🚛 Proyek selesai, mobil molen pulang ke kantor');
    }
    return true;
  }

  if (R.fase === 'berangkat' || R.fase === 'pulang') {
    const tujuan = R.fase === 'berangkat' ? lokasi.parkir : _markasKonst.posParkir;
    const tiba = typeof gerakTrukIkutiJalur === 'function'
      ? gerakTrukIkutiJalur(truk, R.jalur, R.stateJalur, ATURAN_RENOVASI.kecepatanMolen, step, tujuan.rot, { lampuAktif: true, sedangCor: true })
      : true;
    if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(truk, kru, waktu, step);
    if (tiba) {
      R.fase = R.fase === 'berangkat' ? 'turun' : 'turun_pulang';
      R.timer = 0;
      R.transisi = typeof mulaiTransisiTurunTruk === 'function' ? mulaiTransisiTurunTruk(truk, kru) : null;
      if (R.fase === 'turun') _bangunSitusProyek(lokasi);
    }
    return true;
  }

  if (R.fase === 'turun' || R.fase === 'turun_pulang') {
    const selesai = typeof perbaruiTransisiTurunTruk === 'function' && R.transisi
      ? perbaruiTransisiTurunTruk(truk, kru, R.transisi, step, waktu)
      : true;
    if (selesai) {
      R.transisi = null;
      R.timer = 0;
      if (R.fase === 'turun') {
        R.fase = 'kerja';
        R.tugasKru = kru.map(() => ({ bolak: false }));
        _notifKonstruksi(`🧱 Tukang bangunan mulai memasang bata di ${lokasi.nama}`);
      } else {
        R.fase = 'siaga';
        R.indeksLokasi += 1;
        R.lokasi = null;
        _hapusSitusProyek();
      }
    }
    return true;
  }

  if (R.fase === 'kerja' || R.fase === 'cat') {
    const durasi = R.fase === 'kerja' ? 42 : 24;
    const u = Math.min(1, R.timer / durasi);
    if (R.fase === 'kerja') {
      R.progresDinding = u;
      const tampil = Math.floor(u * R.bata.length);
      for (let i = 0; i < R.bata.length; i++) R.bata[i].visible = i < tampil;
    } else if (R.bahanDinding && R.bahanDinding.color && typeof R.bahanDinding.color.lerpColors === 'function' && _markasKonst.THREE) {
      const T = _markasKonst.THREE;
      R.bahanDinding.color.lerpColors(new T.Color(0xb45309), new T.Color(0xf8fafc), u);
    }
    // Drum molen berputar selama pengecoran/pengadukan
    if (typeof putarRodaMobil === 'function') {
      if (truk.userData && truk.userData.molen) truk.userData.molen.sedangCor = R.fase === 'kerja';
      putarRodaMobil(truk, 0, 0, { kecepatan: 0, aktif: true, lampuAktif: false, sedangCor: R.fase === 'kerja' });
    }
    const titikAduk = { x: lokasi.x - 2.2, z: lokasi.z + 2.9 };
    const titikDinding = { x: lokasi.x + 0.6, z: lokasi.z - 0.4 };
    const titikPalet = { x: lokasi.x + 2.6, z: lokasi.z + 1.7 };
    for (let i = 0; i < kru.length; i++) {
      const ak = kru[i];
      if (i === 0) {
        // Pengaduk semen di bak adukan
        _pasangAlatTukang(ak, _markasKonst.THREE, 'sekopKubur');
        if (_jalanKruKonst(ak, titikAduk.x, titikAduk.z, step, waktu, 'jalan') < 0.4) {
          _hadapKruKonst(ak, lokasi.x - 2.2, lokasi.z + 1.6, step);
          if (typeof animasikan === 'function') animasikan(ak, 'aduk_semen', waktu, step);
        }
      } else if (i === 1) {
        // Pengangkut material palet <-> dinding
        _pasangAlatTukang(ak, _markasKonst.THREE, null);
        if (!R.tugasKru[i]) R.tugasKru[i] = { bolak: false };
        _angkutBolakBalik(ak, titikPalet, titikDinding, R.tugasKru[i], step, waktu + 0.6);
      } else {
        // Pemasang bata, lalu pengecat
        if (R.fase === 'kerja') {
          _pasangAlatTukang(ak, _markasKonst.THREE, 'paluTukang');
          const geserX = -2.4 + u * 4.8;
          if (_jalanKruKonst(ak, lokasi.x + geserX, lokasi.z - 0.35, step, waktu, 'jalan', 2.2) < 0.65) {
            _hadapKruKonst(ak, lokasi.x + geserX, lokasi.z - 1.6, step);
            if (typeof animasikan === 'function') animasikan(ak, 'pasang_bata', waktu, step);
          }
        } else {
          _pasangAlatTukang(ak, _markasKonst.THREE, 'kuasCatRoll');
          const geserX = -2.4 + u * 4.8;
          if (_jalanKruKonst(ak, lokasi.x + geserX, lokasi.z - 0.35, step, waktu, 'jalan', 2.2) < 0.65) {
            _hadapKruKonst(ak, lokasi.x + geserX, lokasi.z - 1.6, step);
            if (typeof animasikan === 'function') animasikan(ak, 'mengecat_dinding', waktu, step);
          }
        }
      }
    }
    if (R.timer > durasi) {
      for (const ak of kru) { _aturBebanKru(ak, false); _pasangAlatTukang(ak, _markasKonst.THREE, null); }
      if (truk.userData && truk.userData.molen) truk.userData.molen.sedangCor = false;
      R.fase = R.fase === 'kerja' ? 'cat' : 'istirahat';
      R.timer = 0;
      _notifKonstruksi(R.fase === 'cat'
        ? `🎨 Dinding selesai, tukang mengecat di ${lokasi.nama}`
        : `☕ Tukang bangunan istirahat di tenda proyek ${lokasi.nama}`);
    }
    return true;
  }

  if (R.fase === 'istirahat') {
    for (let i = 0; i < kru.length; i++) {
      const tx = lokasi.x - 4.9 + i * 0.95;
      const tz = lokasi.z - 2.2;
      if (_jalanKruKonst(kru[i], tx, tz, step, waktu + i, 'jalan') < 0.4) {
        _hadapKruKonst(kru[i], tx, tz + 4, step);
        if (typeof animasikan === 'function') animasikan(kru[i], 'istirahat_tukang', waktu + i * 2.3, step);
      }
    }
    if (R.timer > 16) {
      R.fase = 'bongkar';
      R.timer = 0;
      R.tugasKru = kru.map((_, i) => ({ bolak: i % 2 === 1 }));
      R.totalProyekSelesai += 1;
      _notifKonstruksi(`✅ Proyek ${lokasi.nama} selesai, peralatan dibongkar ke truk`);
    }
    return true;
  }

  return false;
}
