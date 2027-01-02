// ============================================================================
// SISTEM LEVEL OF DETAIL (LOD) MULTI-TIER, AUTO-FPS, & PRESISI DEPTH BUFFER
// (sistem/lod.js)
// - Cakupan 100% properti terdaftar (mikro, peralatan, menengah, besar, alam)
// - Distance-squared culling + histeresis + throttling adaptif (0.12s / 1.5m)
// - 4 Preset kualitas (Ultra, Tinggi, Seimbang [default], Performa)
// - Adaptive Auto-FPS Scaler untuk menjaga kelancaran FPS tinggi
// - Animation Update-Rate LOD, Outline (BackSide) LOD, & Face-Rig Distance LOD
// ============================================================================

const PRESET_LOD = {
  ultra:    { id: 'ultra',    label: 'Ultra',    skalaJarak: 1.30, maxDpr: 2.0,  bayangan: true,  outlineMax: 85, animPenuh: 75, animSedang: 150, animJauh: 240, faceRigMax: 52 },
  tinggi:   { id: 'tinggi',   label: 'Tinggi',   skalaJarak: 1.00, maxDpr: 1.5,  bayangan: true,  outlineMax: 65, animPenuh: 62, animSedang: 132, animJauh: 210, faceRigMax: 44 },
  seimbang: { id: 'seimbang', label: 'Seimbang', skalaJarak: 0.60, maxDpr: 1.15, bayangan: true,  outlineMax: 52, animPenuh: 42, animSedang: 90, animJauh: 140, faceRigMax: 28 }, // audit ?v=120 FPS20/DC7k
  performa: { id: 'performa', label: 'Performa', skalaJarak: 0.50, maxDpr: 1.0,  bayangan: true, outlineMax: 22, animPenuh: 30, animSedang: 70,  animJauh: 115, faceRigMax: 18 }
};

const ATURAN_LOD = {
  aktif: true,
  presetAktif: 'seimbang',
  autoFps: true,
  outlineJauhAktif: true,
  bayanganAktif: true,
  skalaAdaptif: 1.0,
  fpsRata: 60,
  histeresis: 8,
  intervalUpdateDetik: 0.12,
  ambangGerakKameraSq: 2.25, // 1.5m^2
  preset: PRESET_LOD,
  jarakProperti: {
    // Snack & Minuman
    botol: 58, kaleng: 58, kotakSusu: 58, snack: 58, wafer: 58, snackTabung: 58, cokelat: 58, roti: 58,
    // Buah-buahan
    apel: 58, jeruk: 58, pisang: 58, melon: 58, semangka: 58, anggur: 58, buah: 58,
    // Barang Pasar (sebelumnya hilang dari LOD!)
    ikanSegar: 68, ayamPotong: 68, sayuranSegar: 72, tahuTempe: 68, kelapaSegar: 74, berasKarung: 88, telurTray: 68, timbanganPasar: 65,
    // Peralatan Profesi baru (properti/peralatan/*.js)
    kunciPas: 48, paluTambal: 48, nozzleBbm: 52, teropong: 48, radioHt: 48, clipboardMedis: 48,
    bukuSpidol: 48, scannerKasir: 48, keranjangTeh: 68, tongkatPendaki: 60, cangkul: 62,
    kardusLogistik: 65, nampanKopi: 50, tasBelanja: 50, sapuLidi: 58, sapuJalan: 58, gerobakSampah: 135,
    gerobakBakso: 145, gerobakMieAyam: 145, pikulanCuanki: 120, gerobakEsKrim: 145,
    stikParkir: 52, ranjauPaku: 65, banDalamBocor: 52, alatPressTambal: 60,
    selangDamkar: 68, selangHisapAir: 95, paluTukang: 48, kuasCatRoll: 48,
    dongkrakMobil: 65, corongOli: 48,
    // Elektronik
    komputer: 60, smartphone: 45, showcasePendingin: 155, tiangLampu: 320, palangParkir: 155,
    colokanListrik: 55, lampuRuangan: 145, lampuLaluLintas: 240, alatCukur: 55, barberPole: 165,
    monitorMedis: 95, lampuStadion: 260, xrayBagasi: 115,
    // Rumah tangga & Interior
    penandaHarga: 52, keranjang: 60, troli: 75, rakGondola: 155, showcaseBuah: 155, mejaKasir: 155,
    mejaPolisi: 115, potTanaman: 165, kursiCukur: 145, kursiTunggu: 145, majalah: 55,
    sapuBarbershop: 65, ranjangPasien: 145, mejaResepsionis: 155, kursiStandby: 145,
    cangkirKopi: 55, kemoceng: 52, rakSepatuMasjid: 95,
    // Kendaraan
    motorParkir: 155, skuterMatic: 155, motorCub: 155, motorHansip: 190, mobilParkir: 320, mobilAmbulan: 320,
    mobilPolisi: 320, mobilPolisiLaluLintas: 320, mobilPemadam: 320, mobilMolen: 320, trukSampah: 320, mobilSar: 320, helikopterSar: 340, perahuSar: 280, pesawatTerbang: 320,
    // Fasilitas & Parkir (eksisting + baru)
    rambuParkir: 155, halamanParkir: 300, parkiranBarbershop: 260, plangJalan: 165,
    posterRambut: 90, hiasanDinding: 90, tumpukanRambut: 65, bankRambut: 120,
    tanduMedis: 140, blankar: 145, borgol: 55, selPenjara: 155, lemariMedis: 145, alatPeriksa: 55,
    zebraCross: 240, pembatasJalan: 240, trotoarJalan: 280, jembatanPenyeberangan: 300,
    hidranAir: 130, batuNisan: 135, menaraPantauSar: 280, saungSawah: 210, gubukPanen: 210,
    bedugMasjid: 135, mimbarMasjid: 115, tempatWudhu: 165, sajadah: 105, kandangTernak: 240,
    menaraPenjagaPantai: 260, payungPantai: 185, papanSelancar: 125, joranPancing: 85,
    airMancurPlaza: 240,
    tikarPayungMancing: 175, koja: 105,
    mesinKonveyor: 120, rakPalet: 125, siloIndustri: 260, rakSelangDamkar: 110, tabungApar: 75,
    lokerPetugas: 105, mejaKomando: 110, rakPeralatanSar: 105, kompresorAngin: 95,
    tribunPenonton: 220, papanSkor: 180, gawangBola: 195, gazeboTaman: 185, bangkuTaman: 125,
    tempatSampah: 80, tumpukanSampah: 110, ayunanTaman: 155, perosotanTaman: 155, jungkatJungkit: 140, komidiPutar: 140,
    mejaCheckin: 115, papanAntrianServis: 95, kerucutParkir: 85, puingKebakaran: 175,
    perancahBangunan: 200, rambuPakuBahaya: 105, mejaGambarProyek: 95, tumpukanSemenBata: 145,
    // Pemakaman & Duka Cita (23 properti baru)
    mobilJenazah: 280,
    benderaKuningTangan: 95, payungHitam: 110, emberGayungJenazah: 80, sekopKubur: 85,
    pahatNisan: 75, keranjangBungaTabur: 80, kacamataHitamDuka: 65,
    mejaJenazah: 110, lemariPendinginJenazah: 120, benderaKuning: 185, tendaDuka: 220,
    kursiPelayat: 95, karanganBungaDuka: 150, mejaMandikanJenazah: 110, jenazahKafan: 115,
    kerandaJenazah: 165, kainKerandaHijau: 165, rangkaianBungaKeranda: 120,
    lubangKuburan: 170, papanLiangLahat: 135, nisanUkiran: 165, taburanBungaMakam: 120,
    // Tanaman, Ternak, & Alam (sebelumnya hilang dari LOD!)
    tanamanJalan: 145, pohonJalan: 245, bungaLiar: 105, pohonKamboja: 210,
    padiSawah: 195, bedenganSayur: 175, tanamanJagung: 185, sapiTernak: 170, kambingTernak: 155,
    pohonKelapa: 265, gelembungAir: 95, daunEcengGondok: 125, daunTeratai: 125, rumputPinggirDanau: 135,
    // Ikan Danau
    ikan: 95, ikanNila: 90, ikanMasBiasa: 90, ikanMasOrange: 90, ikanLele: 90, ikanBawal: 90, ikanPatin: 90, ikanNilem: 90,
    // Perkemahan
    api: 220, apiUnggun: 220, batuUnggun: 150, batangDuduk: 180, tenda: 240
  },
  tingkatKedalaman: [
    { batasJarak: 4, near: 0.08, far: 700 },
    { batasJarak: 24, near: 0.25, far: 1600 },
    { batasJarak: 95, near: 0.85, far: 2600 },
    { batasJarak: 300, near: 2.5, far: 3800 },
    { batasJarak: Infinity, near: 14, far: 5000 }
  ],
  jarakArsitekturDetail: 210,
  jarakAlamDetail: 220
};

function ambilPresetLOD(id) {
  const k = id || ATURAN_LOD.presetAktif || 'seimbang';
  return PRESET_LOD[k] || PRESET_LOD.seimbang;
}

function aturPresetLOD(id) {
  if (!PRESET_LOD[id]) return ambilPresetLOD();
  ATURAN_LOD.presetAktif = id;
  ATURAN_LOD.skalaAdaptif = 1.0;
  ATURAN_LOD.bayanganAktif = !!PRESET_LOD[id].bayangan;
  return PRESET_LOD[id];
}

function ambilSkalaJarakLODEfektif() {
  const p = ambilPresetLOD();
  const sAdapt = ATURAN_LOD.autoFps ? (ATURAN_LOD.skalaAdaptif || 1.0) : 1.0;
  return Math.max(0.45, Math.min(1.40, p.skalaJarak * sAdapt));
}

// Tracker Auto-FPS Adaptive ringan
let _durasiRendahFps = 0;
let _durasiTinggiFps = 0;
let _cooldownSkalaLod = 0;
function perbaruiAutoFPS(dt) {
  if (!Number.isFinite(dt) || dt <= 0.0005 || dt > 1.0) return ATURAN_LOD.fpsRata;
  const fpsInstan = Math.min(144, 1 / dt);
  ATURAN_LOD.fpsRata = ATURAN_LOD.fpsRata * 0.94 + fpsInstan * 0.06;
  if (!ATURAN_LOD.autoFps || !ATURAN_LOD.aktif) return ATURAN_LOD.fpsRata;
  // Histeresis + cooldown panjang: skala LOD yang naik-turun berosilasi
  // membuat ratusan objek toggle visible berulang (hang-jalan-hang malam).
  _cooldownSkalaLod = Math.max(0, _cooldownSkalaLod - dt);
  if (ATURAN_LOD.fpsRata < 38) {
    _durasiRendahFps += dt;
    _durasiTinggiFps = 0;
    if (_durasiRendahFps >= 2.5 && _cooldownSkalaLod <= 0) {
      ATURAN_LOD.skalaAdaptif = Math.max(0.50, +(ATURAN_LOD.skalaAdaptif - 0.12).toFixed(2));
      _durasiRendahFps = 0;
      _cooldownSkalaLod = 10;
    }
  } else if (ATURAN_LOD.fpsRata > 58 && ATURAN_LOD.skalaAdaptif < 1.0) {
    _durasiTinggiFps += dt;
    _durasiRendahFps = 0;
    if (_durasiTinggiFps >= 15.0 && _cooldownSkalaLod <= 0) {
      ATURAN_LOD.skalaAdaptif = Math.min(1.0, +(ATURAN_LOD.skalaAdaptif + 0.05).toFixed(2));
      _durasiTinggiFps = 0;
      _cooldownSkalaLod = 10;
    }
  } else {
    _durasiRendahFps = Math.max(0, _durasiRendahFps - dt * 0.5);
    _durasiTinggiFps = 0;
  }
  return ATURAN_LOD.fpsRata;
}

function jarakLODUntukProperti(nama) {
  return ATURAN_LOD.jarakProperti[nama] || null;
}

function hitungRentangKameraLOD(jarak, opsi = {}) {
  if (opsi.isPov1) return { near: opsi.nearPov ?? 0.18, far: 2600 };
  if (opsi.dalamRuangan) return { near: 0.08, far: 700 };
  if (!opsi.diPeta) return { near: jarak < 4 ? 0.08 : 0.25, far: 1200 };
  for (let i = 0; i < ATURAN_LOD.tingkatKedalaman.length; i++) {
    const t = ATURAN_LOD.tingkatKedalaman[i];
    if (jarak < t.batasJarak) return { near: t.near, far: t.far };
  }
  return { near: 14, far: 5000 };
}

function posisiDuniaPerkiraan(obj) {
  let wx = 0, wz = 0, cur = obj;
  let pengaman = 0;
  while (cur && pengaman < 16) {
    if (cur.position) {
      const px = Number.isFinite(cur.position.x) ? cur.position.x : 0;
      const pz = Number.isFinite(cur.position.z) ? cur.position.z : 0;
      if (pengaman > 0 && cur.rotation && Number.isFinite(cur.rotation.y) && cur.rotation.y !== 0) {
        const c = Math.cos(cur.rotation.y);
        const s = Math.sin(cur.rotation.y);
        const rx = wx * c + wz * s;
        const rz = -wx * s + wz * c;
        wx = rx;
        wz = rz;
      }
      wx += px;
      wz += pz;
    }
    cur = cur.parent;
    pengaman++;
  }
  return { wx, wz };
}

// Animation Update-Rate LOD, Outline (BackSide) LOD, & Face-Rig LOD untuk ratusan karakter
const _statAktorLOD = { penuh: 0, hemat: 0, cull: 0, outlineMati: 0, faceRigAktif: 0, frame: 0 };

function resetFrameLODAktor() {
  _statAktorLOD.penuh = 0;
  _statAktorLOD.hemat = 0;
  _statAktorLOD.cull = 0;
  _statAktorLOD.outlineMati = 0;
  _statAktorLOD.faceRigAktif = 0;
  _statAktorLOD.frame = (_statAktorLOD.frame + 1) | 0;
}

function ambilStatistikLODAktor() {
  return { ..._statAktorLOD };
}

function _setOutlineAktor(aktor, tampil) {
  const daftar = aktor && aktor.userData && aktor.userData.daftarOutline;
  if (!Array.isArray(daftar) || !daftar.length) return;
  if (aktor.userData._outlineTampil === tampil) return;
  aktor.userData._outlineTampil = tampil;
  for (let i = 0; i < daftar.length; i++) {
    if (daftar[i]) daftar[i].visible = tampil;
  }
}

// Pass visibilitas & outline LOD universal untuk SELURUH 154+ aktor (termasuk AI, Pantai, Danau, Hantu, Masjid, Bengkel, dll.)
function perbaruiVisibilitasLODAktor(aktor, posisiKamera, opsi = {}) {
  if (!aktor || !aktor.userData) return true;
  if (!ATURAN_LOD.aktif || opsi.wajibTampil || aktor.userData.pemainUtama || !posisiKamera) {
    if (aktor.userData._dikendalikanLOD) {
      aktor.visible = true;
      aktor.userData._dikendalikanLOD = false;
    }
    _setOutlineAktor(aktor, ATURAN_LOD.outlineJauhAktif);
    return true;
  }
  const pos = posisiDuniaPerkiraan(aktor);
  const dx = pos.wx - (posisiKamera.x || 0);
  const dz = pos.wz - (posisiKamera.z || 0);
  const dSq = dx * dx + dz * dz;
  const preset = ambilPresetLOD();
  const sAdapt = ATURAN_LOD.autoFps ? (ATURAN_LOD.skalaAdaptif || 1.0) : 1.0;

  const rOutline = preset.outlineMax * sAdapt;
  const showOutline = ATURAN_LOD.outlineJauhAktif && !(posisiKamera && posisiKamera.y > 80) && dSq <= rOutline * rOutline; // topdown: outline tak terbaca, hemat DC
  _setOutlineAktor(aktor, showOutline);
  if (!showOutline) _statAktorLOD.outlineMati++;

  const rJauh = preset.animJauh * sAdapt;
  // Histeresis: aktor yang sudah tampil baru disembunyikan 8m lebih jauh,
  // agar tidak berkedip/menghilang di batas jarak saat berjalan.
  const rCull = aktor.visible === false ? rJauh : rJauh + ATURAN_LOD.histeresis;
  if (dSq > rCull * rCull) {
    if (aktor.visible !== false) aktor.visible = false;
    aktor.userData._dikendalikanLOD = true;
    _statAktorLOD.cull++;
    return false;
  }
  if (aktor.userData._dikendalikanLOD) {
    aktor.visible = true;
    aktor.userData._dikendalikanLOD = false;
  }
  return true;
}

// Distance LOD culling untuk armada kendaraan peta (menghemat ~3.500-4.200 mesh & matriks gerak kendaraan jauh di HP!)
function perbaruiVisibilitasLODKendaraan(daftarKendaraan, posisiKamera, opsi = {}) {
  if (!Array.isArray(daftarKendaraan) || !daftarKendaraan.length) return { total: 0, terlihat: 0 };
  const adalahOverviewK = Boolean(opsi.overviewPeta || (posisiKamera && posisiKamera.y > 130));
  const paksaTampil = !ATURAN_LOD.aktif || !posisiKamera; // overview: kendaraan jauh dicull (topdown 23k DC)
  const preset = ambilPresetLOD();
  const sAdapt = ATURAN_LOD.autoFps ? (ATURAN_LOD.skalaAdaptif || 1.0) : 1.0;
  const rMaks = adalahOverviewK ? 260 : Math.max(90, (preset.animJauh + 20) * sAdapt);
  const rSq = rMaks * rMaks;
  const px = posisiKamera && Number.isFinite(posisiKamera.x) ? posisiKamera.x : 0;
  const pz = posisiKamera && Number.isFinite(posisiKamera.z) ? posisiKamera.z : 0;
  const wajib = opsi.kendaraanWajib || null;
  let terlihat = 0;

  for (let i = 0; i < daftarKendaraan.length; i++) {
    const k = daftarKendaraan[i];
    if (!k || !k.position) continue;
    let tampil = true;
    if (!paksaTampil && k !== wajib) {
      const pos = posisiDuniaPerkiraan(k);
      const dx = pos.wx - px;
      const dz = pos.wz - pz;
      tampil = (dx * dx + dz * dz) <= rSq;
    }
    if (k.visible !== tampil) k.visible = tampil;
    if (tampil) terlihat++;
  }
  return { total: daftarKendaraan.length, terlihat };
}

function evaluasiLODAnimasiAktor(aktor, dt, opsi = {}) {
  const h = Number.isFinite(dt) && dt > 0 ? dt : 0.016;
  if (!aktor || !aktor.userData) return { update: true, dt: h, tier: 'penuh' };
  const wajib = !!opsi.wajibTampil || !!(aktor.userData && aktor.userData.pemainUtama);
  if (!ATURAN_LOD.aktif || wajib || !opsi.posisiKamera) {
    if (aktor.userData._dikendalikanLOD) {
      aktor.visible = true;
      aktor.userData._dikendalikanLOD = false;
    }
    _setOutlineAktor(aktor, true);
    _statAktorLOD.penuh++;
    return { update: true, dt: h, tier: 'penuh' };
  }

  const posKam = opsi.posisiKamera;
  const pos = posisiDuniaPerkiraan(aktor);
  const dx = pos.wx - (posKam.x || 0);
  const dz = pos.wz - (posKam.z || 0);
  const dSq = dx * dx + dz * dz;
  const preset = ambilPresetLOD();
  const sAdapt = ATURAN_LOD.autoFps ? (ATURAN_LOD.skalaAdaptif || 1.0) : 1.0;

  const rOutline = preset.outlineMax * sAdapt;
  const showOutline = ATURAN_LOD.outlineJauhAktif && !(posKam && posKam.y > 80) && dSq <= rOutline * rOutline;
  _setOutlineAktor(aktor, showOutline);
  if (!showOutline) _statAktorLOD.outlineMati++;

  const rPenuh = preset.animPenuh * sAdapt;
  const rSedang = preset.animSedang * sAdapt;
  const rJauh = preset.animJauh * sAdapt;

  const rCull = aktor.visible === false ? rJauh : rJauh + ATURAN_LOD.histeresis;
  if (dSq > rCull * rCull) {
    aktor.visible = false;
    aktor.userData._dikendalikanLOD = true;
    _statAktorLOD.cull++;
    return { update: false, dt: 0, tier: 'cull' };
  }
  if (aktor.userData._dikendalikanLOD) {
    aktor.visible = true;
    aktor.userData._dikendalikanLOD = false;
  }
  if (dSq <= rPenuh * rPenuh) {
    const dtOut = Math.min(0.1, h + (aktor.userData._akumDtLOD || 0));
    aktor.userData._akumDtLOD = 0;
    _statAktorLOD.penuh++;
    return { update: true, dt: dtOut, tier: 'penuh' };
  }

  const langkahSkip = dSq <= rSedang * rSedang ? 3 : 6;
  const cnt = ((aktor.userData._tickLOD || 0) + 1) % langkahSkip;
  aktor.userData._tickLOD = cnt;
  aktor.userData._akumDtLOD = (aktor.userData._akumDtLOD || 0) + h;
  _statAktorLOD.hemat++;
  if (cnt !== 0) return { update: false, dt: 0, tier: 'hemat' };
  const dtGabung = Math.min(0.1, aktor.userData._akumDtLOD);
  aktor.userData._akumDtLOD = 0;
  return { update: true, dt: dtGabung, tier: 'hemat' };
}

function bolehUpdateFaceRigLOD(aktor, posisiKamera) {
  if (!aktor || !aktor.visible) return false;
  if (!ATURAN_LOD.aktif || !posisiKamera) {
    _statAktorLOD.faceRigAktif++;
    return true;
  }
  const preset = ambilPresetLOD();
  const sAdapt = ATURAN_LOD.autoFps ? (ATURAN_LOD.skalaAdaptif || 1.0) : 1.0;
  const r = preset.faceRigMax * sAdapt;
  const pos = posisiDuniaPerkiraan(aktor);
  const dx = pos.wx - (posisiKamera.x || 0);
  const dz = pos.wz - (posisiKamera.z || 0);
  if (dx * dx + dz * dz <= r * r) {
    _statAktorLOD.faceRigAktif++;
    return true;
  }
  return false;
}

const DAFTAR_ATAP_TOPDOWN=[];
function daftarkanAtapTopdown(mesh){
  if(!mesh||mesh.userData._atapTopdown)return mesh;
  if(mesh.material&&mesh.material.clone)mesh.material=mesh.material.clone();
  mesh.userData._atapTopdown=true;mesh.userData._opacityAtapAsli=mesh.material?mesh.material.opacity:1;
  DAFTAR_ATAP_TOPDOWN.push(mesh);return mesh;
}
function perbaruiAtapTopdown(posisiKamera,overview){
  const y=posisiKamera&&Number.isFinite(posisiKamera.y)?posisiKamera.y:0;
  const t=overview?1:Math.max(0,Math.min(1,(y-32)/55));
  for(const m of DAFTAR_ATAP_TOPDOWN){if(!m.material)continue;const asli=m.userData._opacityAtapAsli??1;const target=asli*(1-t)+0.16*t;m.material.opacity+=(target-m.material.opacity)*0.35;m.material.transparent=m.material.opacity<0.985;m.material.depthWrite=m.material.opacity>=0.985;m.renderOrder=t>0.02?3:0;}
}
function buatPengelolaLOD() {
  const entri = [];
  let akumDt = 99;
  let lastPx = NaN;
  let lastPz = NaN;
  let lastSkala = NaN;
  let lastStat = { total: 0, terlihat: 0, tersembunyi: 0 };

  function daftarkan(root) {
    entri.length = 0;
    akumDt = 99;
    lastPx = NaN;
    lastPz = NaN;
    if (!root) return 0;
    const telusur = (node, dinamis=false) => {
      if (!node) return;
      const ud=node.userData||{};
      dinamis=dinamis||!!(ud.sendi||ud.kendaraan||ud.dinamis||ud.adalahLangit||ud.tipeVfx||ud.efekPartikel);
      // Merge/instancing destruktif berisiko; detail arsitektur mungil statis
      // diberi LOD agar topdown/jauh tidak membayar ribuan draw call.
      if(!dinamis&&node.isMesh&&!Number.isFinite(ud.jarakLOD)&&!ud._atapTopdown&&node.geometry){
        const sc=node.scale||{};const maks=Math.max(Math.abs(sc.x||1),Math.abs(sc.y||1),Math.abs(sc.z||1));
        const geo=node.geometry;if(geo.computeBoundingSphere&&!geo.boundingSphere)geo.computeBoundingSphere();
        const radius=(geo.boundingSphere?geo.boundingSphere.radius:0.866)*maks;
        if(maks<1.25&&radius<1.1)ud.jarakLOD=150;
      }
      if (node.userData && Number.isFinite(node.userData.jarakLOD)) {
        const pos = posisiDuniaPerkiraan(node);
        entri.push({
          obj: node,
          wx: pos.wx,
          wz: pos.wz,
          jarak: node.userData.jarakLOD,
          tanpaCull: !!node.userData.tanpaCullLOD,
          adalahInterior: !!node.userData.grupInteriorLOD,
          adalahBangunan: !!node.userData.adalahBangunanPeta,
          namaBangunan: node.userData.namaBangunan || '',
          tampil: node.visible !== false
        });
      }
      if (Array.isArray(node.children)) {
        for (let i = 0; i < node.children.length; i++) telusur(node.children[i], dinamis);
      }
    };
    telusur(root);
    lastStat = { total: entri.length, terlihat: entri.length, tersembunyi: 0 };
    return entri.length;
  }

  function perbarui(posisiKamera, opsi = {}) {
    const paksaPenuh = !ATURAN_LOD.aktif || !!opsi.paksaPenuh;
    const px = posisiKamera && Number.isFinite(posisiKamera.x) ? posisiKamera.x : 0;
    const pz = posisiKamera && Number.isFinite(posisiKamera.z) ? posisiKamera.z : 0;
    const skala = ambilSkalaJarakLODEfektif();

    // Throttling hanya saat `dt` diberikan dari loop realtime & kamera bergerak pelan
    if (!paksaPenuh && !opsi.paksaHitung && typeof opsi.dt === 'number' && Number.isFinite(opsi.dt)) {
      akumDt += opsi.dt;
      const moveSq = Number.isFinite(lastPx) ? ((px - lastPx) * (px - lastPx) + (pz - lastPz) * (pz - lastPz)) : Infinity;
      if (akumDt < ATURAN_LOD.intervalUpdateDetik && moveSq <= ATURAN_LOD.ambangGerakKameraSq && lastSkala === skala) {
        return lastStat;
      }
    }
    akumDt = 0;
    lastPx = px;
    lastPz = pz;
    lastSkala = skala;

    const his = ATURAN_LOD.histeresis;
    const adalahOverview = Boolean(opsi.overviewPeta || (posisiKamera && Number.isFinite(posisiKamera.y) && posisiKamera.y > 130));
    perbaruiAtapTopdown(posisiKamera, adalahOverview);
    let terlihat = 0;

    for (let i = 0; i < entri.length; i++) {
      const item = entri[i];
      let harusTampil = true;
      if (item.tanpaCull) {
        harusTampil = true; // mesh besar sedikit draw call (mis. kebun teh): tidak pernah di-cull
      } else if (!paksaPenuh) {
        if (adalahOverview && !item.adalahBangunan && item.jarak < 300) {
          harusTampil = false; // topdown: detail kecil tak terbaca, pangkas DC drastis; siluet bangunan tetap
        } else if (item.adalahBangunan && adalahOverview) {
          harusTampil = true;
        } else {
          const dx = item.wx - px;
          const dz = item.wz - pz;
          const dSq = dx * dx + dz * dz;
          const jEf = item.jarak * skala;
          const batas = item.tampil ? (jEf + his) : Math.max(10, jEf - his);
          harusTampil = dSq <= batas * batas;
        }
      }
      if (item.tampil !== harusTampil) {
        item.tampil = harusTampil;
        item.obj.visible = harusTampil;
      }
      if (item.tampil) terlihat++;
    }
    lastStat = { total: entri.length, terlihat, tersembunyi: entri.length - terlihat };
    return lastStat;
  }

  function aturAktif(aktif) {
    ATURAN_LOD.aktif = !!aktif;
    lastSkala = NaN;
    if (!ATURAN_LOD.aktif) perbarui(null, { paksaPenuh: true });
  }

  function statistik() {
    let terlihat = 0;
    let interior = 0;
    for (let i = 0; i < entri.length; i++) {
      if (entri[i].tampil) terlihat++;
      if (entri[i].adalahInterior) interior++;
    }
    return {
      total: entri.length,
      terlihat,
      tersembunyi: entri.length - terlihat,
      interior,
      aktif: ATURAN_LOD.aktif,
      preset: ATURAN_LOD.presetAktif,
      skalaEfektif: +ambilSkalaJarakLODEfektif().toFixed(2),
      fpsRata: Math.round(ATURAN_LOD.fpsRata)
    };
  }

  return { daftarkan, perbarui, aturAktif, statistik };
}
