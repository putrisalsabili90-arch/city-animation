// ============================================================================
// SISTEM PROPERTI 3D TERPISAH (folder properti/)
// Tiap objek properti (meja, komputer, botol, snack, dll.) didaftarkan dari
// file masing-masing di properti/ agar mudah dicari, dipakai ulang, dan dirawat.
// ============================================================================

const DAFTAR_PROPERTI = {};

const DAFTAR_TIPE_PROPERTI = [
  { id: 'buah', label: 'Buah-buahan' },
  { id: 'pasar', label: 'Barang Pasar' },
  { id: 'snack', label: 'Snack & Minuman' },
  { id: 'elektronik', label: 'Alat Elektronik' },
  { id: 'rumah_tangga', label: 'Alat Rumah Tangga' },
  { id: 'kendaraan', label: 'Kendaraan' },
  { id: 'fasilitas', label: 'Fasilitas & Parkir' },
  { id: 'peralatan', label: 'Peralatan Profesi' },
  { id: 'alam', label: 'Tanaman & Alam Jalan' },
  { id: 'ikan', label: 'Ikan Air Tawar Danau' },
  { id: 'perkemahan', label: 'Perkemahan' }
];

const TIPE_PROPERTI = {
  apel: 'buah',
  jeruk: 'buah',
  pisang: 'buah',
  melon: 'buah',
  semangka: 'buah',
  anggur: 'buah',
  buah: 'buah',

  ikanSegar: 'pasar',
  ayamPotong: 'pasar',
  sayuranSegar: 'pasar',
  tahuTempe: 'pasar',
  kelapaSegar: 'pasar',
  berasKarung: 'pasar',
  telurTray: 'pasar',
  timbanganPasar: 'pasar',

  snack: 'snack',
  wafer: 'snack',
  snackTabung: 'snack',
  cokelat: 'snack',
  roti: 'snack',
  botol: 'snack',
  kotakSusu: 'snack',
  kaleng: 'snack',

  komputer: 'elektronik',
  smartphone: 'elektronik',
  showcasePendingin: 'elektronik',
  tiangLampu: 'elektronik',
  palangParkir: 'elektronik',
  colokanListrik: 'elektronik',
  lampuRuangan: 'elektronik',
  lampuLaluLintas: 'elektronik',
  alatCukur: 'elektronik',
  barberPole: 'elektronik',
  monitorMedis: 'elektronik',
  lampuStadion: 'elektronik',
  xrayBagasi: 'elektronik',

  keranjang: 'rumah_tangga',
  troli: 'rumah_tangga',
  mejaKasir: 'rumah_tangga',
  mejaPolisi: 'rumah_tangga',
  rakGondola: 'rumah_tangga',
  showcaseBuah: 'rumah_tangga',
  potTanaman: 'rumah_tangga',
  penandaHarga: 'rumah_tangga',
  kursiCukur: 'rumah_tangga',
  kursiTunggu: 'rumah_tangga',
  majalah: 'rumah_tangga',
  sapuBarbershop: 'rumah_tangga',
  ranjangPasien: 'rumah_tangga',
  mejaResepsionis: 'rumah_tangga',
  kursiStandby: 'rumah_tangga',
  cangkirKopi: 'rumah_tangga',
  kemoceng: 'rumah_tangga',
  rakSepatuMasjid: 'rumah_tangga',

  mobilParkir: 'kendaraan',
  mobilAmbulan: 'kendaraan',
  mobilPolisi: 'kendaraan',
  mobilPolisiLaluLintas: 'kendaraan',
  mobilPemadam: 'kendaraan',
  mobilSar: 'kendaraan',
  helikopterSar: 'kendaraan',
  perahuSar: 'kendaraan',
  motorParkir: 'kendaraan',
  motorHansip: 'kendaraan',
  skuterMatic: 'kendaraan',
  motorCub: 'kendaraan',
  pesawatTerbang: 'kendaraan',

  rambuParkir: 'fasilitas',
  halamanParkir: 'fasilitas',
  parkiranBarbershop: 'fasilitas',
  plangJalan: 'fasilitas',
  posterRambut: 'fasilitas',
  hiasanDinding: 'fasilitas',
  tumpukanRambut: 'fasilitas',
  bankRambut: 'fasilitas',
  tanduMedis: 'fasilitas',
  blankar: 'fasilitas',
  borgol: 'fasilitas',
  selPenjara: 'fasilitas',
  lemariMedis: 'fasilitas',
  alatPeriksa: 'fasilitas',
  zebraCross: 'fasilitas',
  pembatasJalan: 'fasilitas',
  trotoarJalan: 'fasilitas',
  jembatanPenyeberangan: 'fasilitas',
  hidranAir: 'fasilitas',
  batuNisan: 'fasilitas',
  menaraPantauSar: 'fasilitas',
  saungSawah: 'fasilitas',
  gubukPanen: 'fasilitas',
  bedugMasjid: 'fasilitas',
  mimbarMasjid: 'fasilitas',
  tempatWudhu: 'fasilitas',
  sajadah: 'fasilitas',
  kandangTernak: 'fasilitas',
  menaraPenjagaPantai: 'fasilitas',
  payungPantai: 'fasilitas',
  papanSelancar: 'fasilitas',
  joranPancing: 'fasilitas',
  tikarPayungMancing: 'fasilitas',
  koja: 'fasilitas',
  mesinKonveyor: 'fasilitas',
  rakPalet: 'fasilitas',
  siloIndustri: 'fasilitas',
  rakSelangDamkar: 'fasilitas',
  tabungApar: 'fasilitas',
  lokerPetugas: 'fasilitas',
  mejaKomando: 'fasilitas',
  rakPeralatanSar: 'fasilitas',
  kompresorAngin: 'fasilitas',
  tribunPenonton: 'fasilitas',
  papanSkor: 'fasilitas',
  gawangBola: 'fasilitas',
  gazeboTaman: 'fasilitas',
  bangkuTaman: 'fasilitas',
  tempatSampah: 'fasilitas',
  airMancurPlaza: 'fasilitas',
  ayunanTaman: 'fasilitas',
  perosotanTaman: 'fasilitas',
  jungkatJungkit: 'fasilitas',
  komidiPutar: 'fasilitas',
  mejaCheckin: 'fasilitas',
  papanAntrianServis: 'fasilitas',
  kerucutParkir: 'fasilitas',
  puingKebakaran: 'fasilitas',
  perancahBangunan: 'fasilitas',
  rambuPakuBahaya: 'fasilitas',

  kunciPas: 'peralatan',
  paluTambal: 'peralatan',
  nozzleBbm: 'peralatan',
  teropong: 'peralatan',
  radioHt: 'peralatan',
  clipboardMedis: 'peralatan',
  bukuSpidol: 'peralatan',
  scannerKasir: 'peralatan',
  keranjangTeh: 'peralatan',
  tongkatPendaki: 'peralatan',
  cangkul: 'peralatan',
  kardusLogistik: 'peralatan',
  nampanKopi: 'peralatan',
  tasBelanja: 'peralatan',
  sapuLidi: 'peralatan',
  gerobakBakso: 'peralatan',
  gerobakMieAyam: 'peralatan',
  pikulanCuanki: 'peralatan',
  gerobakEsKrim: 'peralatan',
  stikParkir: 'peralatan',
  ranjauPaku: 'peralatan',
  banDalamBocor: 'peralatan',
  alatPressTambal: 'peralatan',
  selangDamkar: 'peralatan',
  selangHisapAir: 'peralatan',
  paluTukang: 'peralatan',
  kuasCatRoll: 'peralatan',
  dongkrakMobil: 'peralatan',
  corongOli: 'peralatan',
  benderaKuningTangan: 'peralatan',
  payungHitam: 'peralatan',
  emberGayungJenazah: 'peralatan',
  sekopKubur: 'peralatan',
  pahatNisan: 'peralatan',
  keranjangBungaTabur: 'peralatan',
  kacamataHitamDuka: 'peralatan',
  mobilJenazah: 'kendaraan',
  mejaJenazah: 'fasilitas',
  lemariPendinginJenazah: 'fasilitas',
  benderaKuning: 'fasilitas',
  tendaDuka: 'fasilitas',
  kursiPelayat: 'fasilitas',
  karanganBungaDuka: 'fasilitas',
  mejaMandikanJenazah: 'fasilitas',
  jenazahKafan: 'fasilitas',
  kerandaJenazah: 'fasilitas',
  kainKerandaHijau: 'fasilitas',
  rangkaianBungaKeranda: 'fasilitas',
  lubangKuburan: 'fasilitas',
  papanLiangLahat: 'fasilitas',
  nisanUkiran: 'fasilitas',
  taburanBungaMakam: 'fasilitas',

  tanamanJalan: 'alam',
  pohonJalan: 'alam',
  bungaLiar: 'alam',
  pohonKamboja: 'alam',
  padiSawah: 'alam',
  bedenganSayur: 'alam',
  tanamanJagung: 'alam',
  sapiTernak: 'alam',
  kambingTernak: 'alam',
  pohonKelapa: 'alam',
  gelembungAir: 'alam',
  daunEcengGondok: 'alam',
  daunTeratai: 'alam',
  rumputPinggirDanau: 'alam',

  api: 'perkemahan',
  apiUnggun: 'perkemahan',
  batuUnggun: 'perkemahan',
  batangDuduk: 'perkemahan',
  tenda: 'perkemahan'
};

function ambilTipeProperti(nama) {
  return TIPE_PROPERTI[nama] || 'fasilitas';
}

function kelompokkanProperti(daftarNama) {
  const sumber = Array.isArray(daftarNama) ? daftarNama : Object.keys(DAFTAR_PROPERTI);
  const hasil = [];
  for (let i = 0; i < DAFTAR_TIPE_PROPERTI.length; i++) {
    const t = DAFTAR_TIPE_PROPERTI[i];
    const item = sumber.filter(n => ambilTipeProperti(n) === t.id);
    if (item.length) hasil.push({ id: t.id, label: t.label, item });
  }
  return hasil;
}

function tambahProperti(nama, pembuat, opsi) {
  DAFTAR_PROPERTI[nama] = pembuat;
  if (opsi && opsi.tipe) TIPE_PROPERTI[nama] = opsi.tipe;
}

function buatAlatProperti(THREE) {
  const bahanMap = new Map();
  const geoMap = new Map();

  const bahan = (warna, opsi = {}) => {
    const trans = opsi.opacity !== undefined && opsi.opacity < 1;
    const dw = opsi.depthWrite !== undefined ? opsi.depthWrite : !trans;
    const k = `${warna}:${opsi.opacity ?? 1}:${opsi.emissive ?? 0}:${opsi.side ?? 0}:${dw ? 1 : 0}`;
    if (!bahanMap.has(k)) {
      // Toon shader seperti karakter/cuanki (tangga [150,215,255]) agar
      // hewan (kambing/sapi/ikan) dan properti konsisten kartun, bukan
      // Lambert yang diubah PBR jadi Standard di peta besar.
      bahanMap.set(k, buatMaterialToon(THREE, {
        color: warna,
        transparent: trans,
        opacity: opsi.opacity ?? 1,
        depthWrite: dw,
        emissive: opsi.emissive ?? 0,
        side: opsi.side ?? THREE.FrontSide
      }));
    }
    return bahanMap.get(k);
  };

  const geo = (kunci, buat) => {
    if (!geoMap.has(kunci)) geoMap.set(kunci, buat());
    return geoMap.get(kunci);
  };

  const geoKotak = geo('kotak', () => new THREE.BoxGeometry(1, 1, 1));

  function benda(induk, geometri, warna, x = 0, y = 0, z = 0, opsiMat) {
    const m = typeof warna === 'object' ? warna : bahan(warna, opsiMat);
    const o = new THREE.Mesh(geometri, m);
    o.position.set(x, y, z);
    // Bayangan normal kendaraan/properti: material buram menerima dan
    // (bila cukup besar) menjatuhkan bayangan; kaca/berkas/papan basic
    // transparan tidak, agar tidak ada bayangan hitam palsu.
    const buram = m && !m.transparent && !m.isMeshBasicMaterial;
    o.receiveShadow = !!buram;
    if (geometri && typeof geometri.computeBoundingSphere === 'function' && !geometri.boundingSphere) {
      geometri.computeBoundingSphere();
    }
    const rGeo = geometri && geometri.boundingSphere ? geometri.boundingSphere.radius : 0;
    o.castShadow = !!buram && rGeo >= 0.28; // audit performa
    induk.add(o);
    return o;
  }

  function kotak(induk, w, h, d, warna, x = 0, y = 0, z = 0, opsiMat) {
    const o = benda(induk, geoKotak, warna, x, y, z, opsiMat);
    o.scale.set(w, h, d);
    if (o.castShadow) o.castShadow = h >= 0.30 && Math.max(w, d) >= 0.40;
    return o;
  }

  // Segmen pecahan/<3 membuat geometri degenerat NaN (banjir error
  // computeBoundingSphere): paksa bilangan bulat >= 3 di semua helper.
  const _segAman = (s, bawaan) => {
    const n = Math.floor(Number(s));
    return Number.isFinite(n) && n >= 3 ? n : bawaan;
  };
  function tabung(induk, rAtas, rBawah, tinggi, segmen, warna, x = 0, y = 0, z = 0, opsiMat) {
    segmen = _segAman(segmen, 8);
    const g = geo(`tab:${rAtas}:${rBawah}:${tinggi}:${segmen}`,
      () => new THREE.CylinderGeometry(rAtas, rBawah, tinggi, segmen));
    return benda(induk, g, warna, x, y, z, opsiMat);
  }

  function bola(induk, r, segW, segH, warna, x = 0, y = 0, z = 0, opsiMat) {
    segW = _segAman(segW, 12); segH = _segAman(segH, 8);
    const g = geo(`bola:${r}:${segW}:${segH}`, () => new THREE.SphereGeometry(r, segW, segH));
    return benda(induk, g, warna, x, y, z, opsiMat);
  }

  function kerucut(induk, r, tinggi, segmen, warna, x = 0, y = 0, z = 0, opsiMat) {
    segmen = _segAman(segmen, 8);
    const g = geo(`ker:${r}:${tinggi}:${segmen}`, () => new THREE.ConeGeometry(r, tinggi, segmen));
    return benda(induk, g, warna, x, y, z, opsiMat);
  }

  function cincin(induk, r, pipa, segR, segT, warna, x = 0, y = 0, z = 0, arc = Math.PI * 2) {
    segR = _segAman(segR, 8); segT = _segAman(segT, 12);
    const g = geo(`tor:${r}:${pipa}:${segR}:${segT}:${arc}`,
      () => new THREE.TorusGeometry(r, pipa, segR, segT, arc));
    return benda(induk, g, warna, x, y, z);
  }

  // Daun organik: dikelola oleh file khusus daun.js (buatDaun / ATURAN_DAUN)
  function daun(induk, opsi = {}) {
    if (typeof buatDaun === 'function') {
      return buatDaun(THREE, induk, opsi, { geo, bahanMap, bahan });
    }
    const panjang = opsi.panjang || 0.065;
    const lebar = opsi.lebar || 0.036;
    const helaian = kotak(induk, panjang, 0.005, lebar, opsi.warna || 0x3b8f42, opsi.x || 0, opsi.y || 0, opsi.z || 0);
    helaian.rotation.set(opsi.rx || 0, opsi.ry || 0, opsi.rz || 0);
    return helaian;
  }

  function kanvas(induk, w, h, warnaLatar, gambarFn, x = 0, y = 0, z = 0, ukuranKanvas = [256, 192]) {
    if (typeof document === 'undefined') return kotak(induk, w, h, 0.01, 0x223344, x, y, z);
    const c = document.createElement('canvas');
    c.width = ukuranKanvas[0];
    c.height = ukuranKanvas[1];
    const g = c.getContext('2d');
    g.fillStyle = warnaLatar;
    g.fillRect(0, 0, c.width, c.height);
    if (typeof gambarFn === 'function') gambarFn(g, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    return benda(induk, geo(`plane:${w}:${h}`, () => new THREE.PlaneGeometry(w, h)), mat, x, y, z);
  }

  // --- Hard surface modeling Tahap 2 objek/properti (docs/plan-hard-surface.md) ---
  // Detail menempel di permukaan volume lama: siluet & kolisi tidak berubah,
  // detail kecil ber-LOD (jarakLOD) dan tidak castShadow demi draw call.
  const _hsLOD = (o, jarak = 130) => { if (o) { o.userData.jarakLOD = jarak; o.castShadow = false; } return o; };
  function bautHS(i, x, y, z, warnaBaut = 0x475569, r = 0.022) {
    const b = benda(i, geo(`bautHS:${r}`, () => new THREE.CylinderGeometry(r, r, 0.02, 6)), warnaBaut, x, y, z);
    b.rotation.x = Math.PI / 2;
    return _hsLOD(b, 110);
  }
  // Panel inset fasad +Z: pelat cekung + bingkai strip + baut sudut (+seam opsional)
  function panelHS(i, w, h, warnaPanel, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const wB = opsi.warnaBingkai ?? 0x334155, t = opsi.tebalBingkai || Math.min(0.05, w * 0.12);
    _hsLOD(kotak(g, w, h, 0.025, warnaPanel, 0, 0, 0));
    for (const s of [-1, 1]) {
      _hsLOD(kotak(g, w + t, t, 0.05, wB, 0, s * (h / 2 + t / 2 - 0.006), 0.012));
      _hsLOD(kotak(g, t, h, 0.05, wB, s * (w / 2 + t / 2 - 0.006), 0, 0.012));
    }
    if (opsi.baut !== false) for (const sx of [-1, 1]) for (const sy of [-1, 1])
      bautHS(g, sx * (w / 2 - 0.045), sy * (h / 2 - 0.045), 0.03, opsi.warnaBaut);
    if (opsi.seam) _hsLOD(kotak(g, 0.02, h - 0.06, 0.035, wB, 0, 0, 0.015));
    return g;
  }
  // Rusuk vertikal berulang di fasad +Z (peti, tong, bak, pintu panel)
  function rusukHS(i, w, h, warnaRusuk, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const n = opsi.jumlah || Math.max(3, Math.round(w / 0.14));
    for (let k = 0; k < n; k++) {
      const rx = n === 1 ? 0 : -w / 2 + (k / (n - 1)) * w;
      _hsLOD(kotak(g, opsi.tebal || 0.035, h, opsi.dalam || 0.04, warnaRusuk, rx, 0, 0));
    }
    return g;
  }
  // Flensa horizontal: cakram + cincin baut keliling (base tiang, tong, hidran)
  function flensaHS(i, r, warnaFlensa, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    _hsLOD(tabung(g, r, r * 1.04, opsi.tebal || 0.045, 18, warnaFlensa, 0, 0, 0), 150);
    const n = opsi.baut || 6;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const b = tabung(g, 0.018, 0.018, 0.035, 6, opsi.warnaBaut ?? 0xcfd6dc, Math.cos(a) * r * 0.82, 0.03, Math.sin(a) * r * 0.82);
      _hsLOD(b, 110);
    }
    return g;
  }
  // Lis/trim horizontal dengan chamfer atas + tutup ujung miring
  function lisHS(i, w, warnaLis, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const h = opsi.tinggi || 0.07, d = opsi.dalam || 0.09;
    _hsLOD(kotak(g, w, h, d, warnaLis, 0, 0, 0), 160);
    const chamfer = kotak(g, w, h * 0.5, d * 0.6, opsi.warnaAtas ?? 0xe2e8f0, 0, h * 0.7, 0);
    chamfer.rotation.x = 0.6; _hsLOD(chamfer, 160);
    for (const s of [-1, 1]) {
      const cap = kotak(g, 0.09, h, d, warnaLis, s * (w / 2 + 0.03), 0, 0);
      cap.rotation.z = s * 0.6; _hsLOD(cap, 160);
    }
    return g;
  }
  // Ventilasi: rongga gelap + bingkai + slat miring berlapis (fasad +Z)
  function ventilasiHS(i, w, h, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const wB = opsi.warnaBingkai ?? 0x334155;
    _hsLOD(kotak(g, w, h, 0.03, 0x1f2937, 0, 0, -0.008));
    for (const s of [-1, 1]) {
      _hsLOD(kotak(g, w + 0.07, 0.05, 0.06, wB, 0, s * (h / 2 + 0.018), 0.012));
      _hsLOD(kotak(g, 0.05, h, 0.06, wB, s * (w / 2 + 0.018), 0, 0.012));
    }
    const n = Math.max(3, Math.round(h / 0.09));
    for (let k = 0; k < n; k++) {
      const slat = kotak(g, w - 0.04, 0.028, 0.08, opsi.warnaSlat ?? 0x64748b, 0, -h / 2 + (k + 0.5) * (h / n), 0.018);
      slat.rotation.x = -0.65; _hsLOD(slat, 120);
    }
    return g;
  }
  // Bracket L: pelat + lengan + diagonal gusset + baut (fasad +Z, lengan ke +Z)
  function bracketHS(i, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const wB = opsi.warna || 0x334155, jangkau = opsi.jangkau || 0.45, turun = opsi.turun || 0.38;
    _hsLOD(kotak(g, 0.07, turun + 0.1, 0.05, wB, 0, -turun / 2, 0.02), 140);
    _hsLOD(kotak(g, 0.06, 0.06, jangkau, wB, 0, 0, jangkau / 2), 140);
    const diag = kotak(g, 0.05, Math.hypot(jangkau, turun), 0.05, wB, 0, -turun / 2, jangkau / 2);
    diag.rotation.x = Math.atan2(jangkau, turun); _hsLOD(diag, 140);
    bautHS(g, 0, -0.05, 0.055); bautHS(g, 0, -turun + 0.04, 0.055);
    return g;
  }

  return { THREE, bahan, benda, kotak, tabung, bola, kerucut, cincin, daun, kanvas, panelHS, rusukHS, flensaHS, lisHS, ventilasiHS, bracketHS, bautHS };
}

const _alatCache = new WeakMap();
function ambilAlatProperti(THREE) {
  if (!_alatCache.has(THREE)) _alatCache.set(THREE, buatAlatProperti(THREE));
  return _alatCache.get(THREE);
}

function buatProperti(nama, THREE, induk, opsi = {}) {
  const fn = DAFTAR_PROPERTI[nama];
  if (!fn) throw new Error('Properti tidak ditemukan: ' + nama);
  const g = new THREE.Group();
  const alat = ambilAlatProperti(THREE);
  fn(g, opsi, alat);
  if (!opsi.tanpaLOD && typeof jarakLODUntukProperti === 'function') {
    const jLod = jarakLODUntukProperti(nama);
    if (jLod) g.userData.jarakLOD = jLod;
  }
  if (opsi.x !== undefined || opsi.y !== undefined || opsi.z !== undefined) {
    g.position.set(opsi.x || 0, opsi.y || 0, opsi.z || 0);
  }
  if (opsi.putarY !== undefined) g.rotation.y = opsi.putarY;
  if (opsi.skala !== undefined) g.scale.setScalar(opsi.skala);
  if (induk) induk.add(g);
  return g;
}

