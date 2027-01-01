// ============================================================================
// SISTEM MISI TIM SAR (sistem/tim_sar.js)
// Tim SAR punya tugas jelas bergilir, bukan idle di posko:
//   siaga+briefing -> patroli -> TENGELAM bergantian dua mekanisme realistis:
//   A) Mobil SAR menarik trailer perahu ke tepi danau, perahu diluncurkan
//      (launching) ke air, penyelamat berenang + pelampung/tali, korban
//      diangkat, perahu dinaikkan lagi ke trailer dan ditarik pulang;
//   B) Helikopter SAR terbang langsung ke danau, hover, penyelamat turun
//      hoist, mengait korban, diangkat bersama ke kabin, pulang ke helipad
//   -> latihan tali/rappelling -> ORANG HILANG DI GUNUNG (menyisir senter +
//   anjing pelacak, tandu evakuasi turun) -> EVAKUASI KECELAKAAN (tandu ke
//   titik serah ambulans) -> kembali siaga. Status misi tampil di HUD.
// Tidak menabrak misi medis: evakuasi kecelakaan menunggu medis tidak aktif,
// korban SAR adalah aktor khusus sistem ini. Performa ringan: 4 personel,
// 1 korban, 1 anjing, prop sederhana, 1 PointLight senter.
// ============================================================================

const SAR_POSKO = { x: 263, z: -108 };
const SAR_APRON = { x: 258, z: -84 };
const SAR_GERBANG = { x: 233, z: -102 };
const SAR_DANAU_TEPI = { x: -183, z: 181 }; // tepi kering pantai timur danau
const SAR_DANAU_KORBAN = { x: -238, z: 176 };
// Ramp launching di pantai timur danau yang landai & kering (tanah ±-0,2,
// muka air -1,2): Mobil SAR berhenti di ramp kering menghadap timur,
// hanya buritan trailer/perahu yang masuk air dangkal di barat.
// Pose akhir rig: pusat trailer, pusat mobil, heading, tinggi & pitch trailer.
const SAR_DANAU_RAMP = { x: -188, z: 177 };       // pusat trailer saat launching
const SAR_RAMP_MOBIL = { x: -180.35, z: 177 };    // pusat mobil: tetap kering
const SAR_RAMP_RY = Math.PI / 2;                  // haluan mobil/perahu ke timur
const SAR_RAMP_TRAILER_Y = -0.30;
const SAR_RAMP_PITCH = -0.05;
// Rute darat/udara/air dicari di jaringan jalur khusus SAR (sistem/jalur_sar.js).
const SAR_GUNUNG_DASAR = { x: -132, z: -176 }; // titik jalan setapak kaki gunung: Mobil SAR berhenti datar di sini, tim jalan kaki
const SAR_SETAPAK_KE_GERBANG = [[-152, -181], [-167, -185]]; // lanjutan setapak khusus pejalan kaki menuju gerbang pendakian
const SAR_GERBANG_PENDAKIAN = { x: -202.8, z: -202.8 };
// Titik switchback jalur pendakian FISIK (gerbang -> Pos 1 -> Pos 2 -> Pos 3):
// pencarian & evakuasi menyusuri titik-titik ini, bukan memotong lurus
// antar-pos dan bukan menyusuri aliran air terjun (garis diagonal x=z).
function _sarTitikJalurPendakian() {
  if (typeof JALUR_PENDAKIAN !== 'undefined' && Array.isArray(JALUR_PENDAKIAN) && JALUR_PENDAKIAN.length >= 10) {
    return JALUR_PENDAKIAN.slice(0, 10).map(t => [t.x, t.z]); // gerbang..Pos 3
  }
  return [[-202.8,-202.8],[-195.7,-225.0],[-225.8,-202.2],[-208.0,-228.0],[-231.2,-213.0],
          [-218.6,-233.7],[-237.0,-223.5],[-229.0,-239.8],[-243.2,-233.9],[-239.1,-246.2]];
}
const SAR_GUNUNG_KORBAN = { x: -248, z: -246 };
const SAR_TITIK_KECELAKAAN = { x: 206, z: -64 };
const SAR_SERAH_AMBULANS = { x: 232, z: -70 };
const SAR_MUKA_AIR = -1.2;
// Rumah Sakit (bangunan/rumah_sakit.js): pusat 150,-102, pintu IGD di fasad
// depan z=-94, titik turun tandu di kanopi IGD, helipad RS di halaman timur.
const SAR_RS_IGD = { x: 150, z: -85 };
const SAR_RS_PINTU = { x: 150, z: -92.5 };
const SAR_RS_HELIPAD = { x: 160, z: -82 };

let _sar = null;
let _sarLaporanPendaki = null;
// Dipanggil sistem pendakian saat pendaki tersesat/cedera (sebab-akibat:
// menyimpang dari jalur / kelelahan / cuaca buruk). Laporan mengantre dan
// menjadi misi orang_hilang berikutnya dengan titik korban sebenarnya.
function picuMisiSarPendaki(info) {
  if (!info || !Number.isFinite(info.x) || !Number.isFinite(info.z)) return false;
  _sarLaporanPendaki = { x: info.x, z: info.z, sebab: info.sebab || 'tersesat di gunung', nama: info.nama || 'Pendaki' };
  if (_sar && !_sar.misi) _sar.jeda = Math.min(_sar.jeda, 0.5);
  return true;
}
function _sarTitikKorbanGunung(misi) {
  return (misi && misi.titikKorban) ? misi.titikKorban : SAR_GUNUNG_KORBAN;
}

function apakahAktorTimSar(aktor) {
  return !!(_sar && aktor && (_sar.personel.includes(aktor) || _sar.korban === aktor));
}
function apakahMisiSarAktif() { return !!(_sar && _sar.misi); }
function bersihkanTimSar() { _sar = null; }

function _sarTanah(x, z, cadangan = 0.12) {
  if (typeof tinggiTanahNyataPeta === 'function') {
    const h = tinggiTanahNyataPeta(x, z);
    if (Number.isFinite(h)) return Math.max(h, cadangan);
  }
  return cadangan;
}
function _sarHadap(obj, tx, tz) {
  obj.rotation.y = Math.atan2(tx - obj.position.x, tz - obj.position.z);
}
// Gerak lurus ke target; kembalikan true bila sampai. yMengikuti: 'tanah'|'air'|angka
function _sarGerak(obj, tx, tz, kecepatan, dt, yMengikuti = 'tanah') {
  const dx = tx - obj.position.x, dz = tz - obj.position.z;
  const jarak = Math.hypot(dx, dz);
  if (jarak < 0.35) return true;
  const langkah = Math.min(jarak, kecepatan * dt);
  obj.position.x += (dx / jarak) * langkah;
  obj.position.z += (dz / jarak) * langkah;
  _sarHadap(obj, tx, tz);
  if (yMengikuti === 'tanah') obj.position.y = _sarTanah(obj.position.x, obj.position.z);
  else if (yMengikuti === 'air') obj.position.y = SAR_MUKA_AIR + 0.55;
  else if (Number.isFinite(yMengikuti)) obj.position.y = yMengikuti;
  return jarak - langkah < 0.35;
}
function _sarAnim(aktor, gerak, waktu) {
  if (aktor && typeof animasikan === 'function') {
    aktor.userData._gerakAktif = gerak;
    animasikan(aktor, gerak, waktu);
  }
}

function inisialisasiTimSar(THREE, grupDunia, daftarAktor) {
  if (_sar || !THREE || !grupDunia || typeof buatKarakter !== 'function' || typeof DAFTAR_TOKOH === 'undefined') return null;
  const dtSar = DAFTAR_TOKOH.find(t => t.nama === 'Tim SAR');
  if (!dtSar) return null;
  const skala = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtSar.tinggi || 1.03) : 0.72;
  const bahan = w => new THREE.MeshLambertMaterial({ color: w });
  const kotakKe = (induk, w, h, d, warna, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bahan(warna));
    m.position.set(x, y, z); induk.add(m); return m;
  };

  // Peralatan personel: rompi oranye, helm, ransel medis, radio di bahu
  const lengkapiPersonel = (ak, medis) => {
    const s = ak.userData.sendi;
    if (!s || !s.badan) return;
    kotakKe(s.badan, 0.62, 0.72, 0.14, 0xf97316, 0, 0.18, 0.30);        // rompi depan
    kotakKe(s.badan, 0.62, 0.10, 0.15, 0xfacc15, 0, 0.02, 0.30);        // garis pantul
    kotakKe(s.badan, 0.55, 0.68, 0.26, medis ? 0xdc2626 : 0x1e3a5f, 0, 0.22, -0.36); // ransel
    if (medis) kotakKe(s.badan, 0.30, 0.10, 0.05, 0xffffff, 0, 0.30, -0.51);         // palang medis
    kotakKe(s.badan, 0.16, 0.24, 0.10, 0x181c22, 0.38, 0.62, 0.18);     // radio HT
    if (s.kepala) {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), bahan(0xf8fafc));
      helm.position.set(0, 0.30, 0); s.kepala.add(helm);
    }
  };

  const personel = [];
  const posSiaga = [
    { x: SAR_APRON.x - 3, z: SAR_APRON.z, ry: 0 },
    { x: SAR_APRON.x - 1, z: SAR_APRON.z + 1.2, ry: 0.4 },
    { x: SAR_APRON.x + 1.4, z: SAR_APRON.z, ry: -0.4 },
    { x: SAR_APRON.x + 3.4, z: SAR_APRON.z + 1.2, ry: 0 }
  ];
  for (let i = 0; i < 4; i++) {
    const ak = buatKarakter(THREE, { ...dtSar, lambai: false });
    ak.scale.setScalar(skala);
    ak.position.set(posSiaga[i].x, _sarTanah(posSiaga[i].x, posSiaga[i].z), posSiaga[i].z);
    ak.rotation.y = posSiaga[i].ry;
    ak.userData.nama = `Tim SAR ${i + 1}`;
    ak.userData.namaTokoh = 'Tim SAR';
    ak.userData.gerakTugas = 'briefing_sar';
    ak.userData.roleSar = ['Pilot', 'Operator Hoist', 'Penyelamat Udara', 'Paramedis Udara'][i];
    lengkapiPersonel(ak, i === 3);
    grupDunia.add(ak);
    if (typeof daftarAktor === 'function') daftarAktor(ak);
    personel.push(ak);
  }

  // Korban khusus misi (tokoh berganti per misi), awalnya tersembunyi
  const dtKorban = DAFTAR_TOKOH.find(t => t.nama === 'Pemuda') || dtSar;
  const korban = buatKarakter(THREE, { ...dtKorban, lambai: false });
  korban.scale.setScalar(skala);
  korban.visible = false;
  korban.userData.nama = 'Korban SAR';
  korban.userData.namaTokoh = dtKorban.nama;
  grupDunia.add(korban);
  if (typeof daftarAktor === 'function') daftarAktor(korban);

  // Anjing pelacak realistis prosedural: badan membulat, kepala bermoncong,
  // telinga terkulai, kaki beruas bertelapak, ekor melengkung, rompi+harness SAR.
  const anjing = new THREE.Group();
  anjing.userData.dinamis = true; // jangan dibekukan optimasi render: anjing bergerak mengikuti tim
  const bulu = 0x9a6535, buluGelap = 0x65401f, buluTerang = 0xd9b380, krem = 0xf0dcba;
  const bolaKe = (induk, rx, ry, rz, warna, x, y, z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 13), bahan(warna));
    m.scale.set(rx, ry, rz); m.position.set(x, y, z); induk.add(m); return m;
  };
  const tabungAntara = (induk, a, b, r1, r2, warna) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const arah = vb.clone().sub(va), panjang = arah.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, panjang, 12), bahan(warna));
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize());
    induk.add(m); return m;
  };
  const cincinKe = (induk, radius, tabung, warna, x, y, z, sx = 1, sy = 1) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tabung, 10, 28), bahan(warna));
    m.position.set(x, y, z); m.scale.set(sx, sy, 1); induk.add(m); return m;
  };

  // Badan membulat berlapis: dada, perut, pinggul, punggung gelap, perut krem
  bolaKe(anjing, 0.235, 0.270, 0.340, bulu, 0, 0.60, 0.22);          // dada
  bolaKe(anjing, 0.220, 0.245, 0.360, bulu, 0, 0.58, -0.14);         // perut
  bolaKe(anjing, 0.225, 0.255, 0.270, bulu, 0, 0.60, -0.40);         // pinggul
  bolaKe(anjing, 0.205, 0.180, 0.520, buluGelap, 0, 0.74, -0.10);    // pelana punggung gelap
  bolaKe(anjing, 0.180, 0.170, 0.430, krem, 0, 0.43, -0.02);         // perut bawah krem
  bolaKe(anjing, 0.190, 0.220, 0.200, buluTerang, 0, 0.55, 0.42);    // dada depan terang
  tabungAntara(anjing, [0, 0.62, 0.38], [0, 0.86, 0.58], 0.185, 0.150, bulu); // leher miring
  bolaKe(anjing, 0.170, 0.190, 0.180, buluTerang, 0, 0.72, 0.50);    // surai leher

  // Kepala dalam grup sendiri agar bisa menoleh/mengendus
  const kepalaAnjing = new THREE.Group();
  kepalaAnjing.position.set(0, 0.90, 0.62);
  kepalaAnjing.userData.dinamis = true;
  anjing.add(kepalaAnjing);
  bolaKe(kepalaAnjing, 0.185, 0.175, 0.200, bulu, 0, 0.02, 0);       // tengkorak
  bolaKe(kepalaAnjing, 0.160, 0.130, 0.150, buluTerang, 0, -0.05, 0.08); // pipi
  bolaKe(kepalaAnjing, 0.105, 0.085, 0.190, buluTerang, 0, -0.045, 0.24); // moncong
  bolaKe(kepalaAnjing, 0.085, 0.060, 0.140, krem, 0, -0.115, 0.22);  // rahang bawah
  bolaKe(kepalaAnjing, 0.055, 0.045, 0.055, 0x1c1410, 0, -0.015, 0.42); // hidung
  bolaKe(kepalaAnjing, 0.035, 0.018, 0.070, 0xd96a7a, 0, -0.135, 0.34); // lidah
  for (const sx of [-1, 1]) {
    bolaKe(kepalaAnjing, 0.032, 0.038, 0.025, 0x20140c, sx * 0.105, 0.075, 0.155); // mata
    bolaKe(kepalaAnjing, 0.010, 0.012, 0.008, 0xffffff, sx * 0.115, 0.092, 0.176); // kilau mata
    const alis = bolaKe(kepalaAnjing, 0.045, 0.016, 0.025, buluTerang, sx * 0.105, 0.135, 0.150);
    alis.rotation.z = -sx * 0.25;
    bolaKe(kepalaAnjing, 0.012, 0.012, 0.012, 0x3a2415, sx * 0.045, -0.055, 0.38); // lubang hidung
  }
  // Telinga terkulai berporos di pangkal agar berayun saat berlari
  const telingaAnjing = [];
  for (const sx of [-1, 1]) {
    const porosTelinga = new THREE.Group();
    porosTelinga.position.set(sx * 0.145, 0.16, -0.02);
    porosTelinga.userData.dinamis = true;
    const daunTelinga = bolaKe(porosTelinga, 0.075, 0.190, 0.115, buluGelap, sx * 0.045, -0.16, 0);
    daunTelinga.rotation.z = sx * 0.18;
    bolaKe(porosTelinga, 0.050, 0.140, 0.080, 0x8a5a3a, sx * 0.055, -0.15, 0.035); // telinga dalam
    kepalaAnjing.add(porosTelinga);
    telingaAnjing.push(porosTelinga);
  }
  // Kalung harness leher + lonceng kecil
  const kalung = cincinKe(anjing, 0.175, 0.028, 0x1e3a5f, 0, 0.80, 0.52, 1, 1.08);
  kalung.rotation.x = 0.55;
  bolaKe(anjing, 0.035, 0.035, 0.035, 0xfacc15, 0, 0.63, 0.62);

  // Rompi SAR oranye mengikuti lengkung badan + strip pantul + harness
  bolaKe(anjing, 0.252, 0.275, 0.330, 0xf97316, 0, 0.63, 0.02);      // panel rompi utama
  bolaKe(anjing, 0.235, 0.240, 0.300, bulu, 0, 0.50, 0.02);          // perut tetap terlihat di bawah rompi
  for (const sz of [0.20, -0.16]) {
    const strip = cincinKe(anjing, 0.255, 0.022, 0xfacc15, 0, 0.62, sz, 1, 1.08);
    strip.material = new THREE.MeshBasicMaterial({ color: 0xfde047 }); // strip pantul menyala
  }
  for (const sx of [-1, 1]) {
    const panelSamping = bolaKe(anjing, 0.035, 0.150, 0.240, 0xea580c, sx * 0.245, 0.64, 0.02);
    panelSamping.rotation.x = 0.05;
    kotakKe(anjing, 0.02, 0.10, 0.20, 0xffffff, sx * 0.272, 0.68, 0.02); // label SAR samping
  }
  tabungAntara(anjing, [-0.10, 0.90, 0.10], [0.10, 0.90, 0.10], 0.025, 0.025, 0x181c22); // gagang harness
  tabungAntara(anjing, [-0.10, 0.90, 0.10], [-0.13, 0.82, 0.10], 0.022, 0.022, 0x181c22);
  tabungAntara(anjing, [0.10, 0.90, 0.10], [0.13, 0.82, 0.10], 0.022, 0.022, 0x181c22);
  const taliDada = cincinKe(anjing, 0.240, 0.020, 0x181c22, 0, 0.60, 0.30, 1, 1.10);
  taliDada.rotation.x = 0.12;

  // Ekor melengkung beruas dalam grup poros agar bergoyang
  const ekor = new THREE.Group();
  ekor.position.set(0, 0.72, -0.62);
  ekor.userData.dinamis = true;
  anjing.add(ekor);
  tabungAntara(ekor, [0, 0, 0], [0, 0.14, -0.20], 0.055, 0.045, bulu);
  tabungAntara(ekor, [0, 0.14, -0.20], [0, 0.30, -0.30], 0.045, 0.032, buluGelap);
  bolaKe(ekor, 0.045, 0.060, 0.045, krem, 0, 0.34, -0.32);           // ujung ekor krem

  // Empat kaki beruas: paha/betis berporos lutut + telapak berjari
  const kakiAnjing = [], lututAnjing = [];
  for (const [kx, kz, belakang] of [[-0.16, 0.34, 0], [0.16, 0.34, 0], [-0.17, -0.40, 1], [0.17, -0.40, 1]]) {
    const porosKaki = new THREE.Group();
    porosKaki.position.set(kx, 0.525, kz);
    porosKaki.userData.dinamis = true;
    bolaKe(porosKaki, belakang ? 0.105 : 0.085, belakang ? 0.170 : 0.140, belakang ? 0.150 : 0.115,
      bulu, 0, -0.10, belakang ? -0.03 : 0);                          // paha/bahu berotot
    tabungAntara(porosKaki, [0, -0.08, 0], [0, -0.27, belakang ? 0.03 : 0], 0.062, 0.045, bulu);
    const lutut = new THREE.Group();
    lutut.position.set(0, -0.27, belakang ? 0.03 : 0);
    lutut.userData.dinamis = true;
    tabungAntara(lutut, [0, 0, 0], [0, -0.19, -0.01], 0.042, 0.034, buluTerang); // betis
    bolaKe(lutut, 0.055, 0.040, 0.095, krem, 0, -0.215, 0.035);       // telapak
    for (const jx of [-0.035, 0, 0.035]) {
      bolaKe(lutut, 0.018, 0.016, 0.035, krem, jx, -0.225, 0.115);    // jari
      bolaKe(lutut, 0.008, 0.008, 0.018, 0x2a1c12, jx, -0.228, 0.150); // cakar
    }
    porosKaki.add(lutut);
    anjing.add(porosKaki);
    kakiAnjing.push(porosKaki);
    lututAnjing.push(lutut);
  }
  anjing.position.set(SAR_APRON.x + 5.2, _sarTanah(SAR_APRON.x + 5.2, SAR_APRON.z), SAR_APRON.z);
  grupDunia.add(anjing);

  // Perahu karet misi (prop perahuSar yang bisa bergerak)
  let perahu = null;
  if (typeof buatProperti === 'function') {
    perahu = buatProperti('perahuSar', THREE, grupDunia, {
      x: SAR_POSKO.x + 4.4, y: 0.52, z: SAR_POSKO.z + 12.6, tanpaLOD: true // di atas trailer posko
    });
  }
  if (!perahu) { perahu = new THREE.Group(); grupDunia.add(perahu); }
  const posPerahuAwal = { x: perahu.position.x, y: perahu.position.y, z: perahu.position.z, ry: perahu.rotation.y };
  // Kendaraan SAR baru: mobil double cabin di apron + helikopter di helipad posko
  let mobilSar = null, heliSar = null;
  if (typeof buatProperti === 'function') {
    mobilSar = buatProperti('mobilSar', THREE, grupDunia, { x: SAR_POSKO.x + 10.5, y: 0.14, z: SAR_POSKO.z + 17, tanpaLOD: true }); // tengah bay AREA SIAGA SAR
    heliSar = buatProperti('helikopterSar', THREE, grupDunia, { x: SAR_POSKO.x - 16, y: 0.29, z: SAR_POSKO.z + 12, tanpaLOD: true }); // skid di atas helipad posko
  }
  if (!mobilSar) { mobilSar = new THREE.Group(); grupDunia.add(mobilSar); }
  if (!heliSar) { heliSar = new THREE.Group(); grupDunia.add(heliSar); }
  const posMobilAwal = { x: mobilSar.position.x, y: mobilSar.position.y, z: mobilSar.position.z, ry: mobilSar.rotation.y };
  const posHeliAwal = { x: heliSar.position.x, y: heliSar.position.y, z: heliSar.position.z, ry: heliSar.rotation.y };

  // Trailer perahu: ambil mesh trailer statis di Posko Tim SAR (bangunan/
  // pos_sar.js) dan jadikan trailer bergerak yang ditarik Mobil SAR, agar
  // tidak ada trailer ganda tertinggal di posko saat berangkat.
  let trailerSar = null;
  if (typeof grupDunia.traverse === 'function') {
    grupDunia.traverse(o => { if (!trailerSar && o.userData && o.userData.trailerPerahuSar) trailerSar = o; });
  }
  if (trailerSar) {
    if (typeof grupDunia.attach === 'function') grupDunia.attach(trailerSar);
    else { grupDunia.add(trailerSar); trailerSar.position.set(posPerahuAwal.x, 0, posPerahuAwal.z); }
    trailerSar.userData.dinamis = true;
  } else {
    trailerSar = new THREE.Group();
    trailerSar.position.set(posPerahuAwal.x, 0, posPerahuAwal.z);
    grupDunia.add(trailerSar);
  }
  const rodaTrailerSar = [];
  if (typeof trailerSar.traverse === 'function') {
    trailerSar.traverse(o => { if (o.userData && o.userData.rodaTrailer) rodaTrailerSar.push(o); });
  }
  const posTrailerAwal = { x: trailerSar.position.x, y: trailerSar.position.y, z: trailerSar.position.z, ry: trailerSar.rotation.y };

  // Cincin riak air: cipratan launching perahu + downwash rotor di atas danau
  const cincinRiak = [];
  for (let i = 0; i < 3; i++) {
    const cincin = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.045, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, depthWrite: false }));
    cincin.rotation.x = Math.PI / 2;
    cincin.visible = false;
    grupDunia.add(cincin);
    cincinRiak.push(cincin);
  }

  // Tandu evakuasi: rangka + kain oranye + tali pengikat
  const tandu = new THREE.Group();
  kotakKe(tandu, 0.72, 0.08, 2.15, 0xf97316, 0, 0.42, 0);
  for (const sx of [-0.40, 0.40]) {
    const rel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8), bahan(0xd8dee4));
    rel.rotation.x = Math.PI / 2; rel.position.set(sx, 0.46, 0); tandu.add(rel);
  }
  for (const sz of [-0.7, 0, 0.7]) kotakKe(tandu, 0.78, 0.05, 0.14, 0x181c22, 0, 0.48, sz);
  for (const [kx, kz] of [[-0.32, 0.85], [0.32, 0.85], [-0.32, -0.85], [0.32, -0.85]]) {
    kotakKe(tandu, 0.06, 0.42, 0.06, 0x475569, kx, 0.21, kz);
  }
  tandu.position.set(SAR_APRON.x + 8, _sarTanah(SAR_APRON.x + 8, SAR_APRON.z), SAR_APRON.z);
  grupDunia.add(tandu);
  const posTanduAwal = { x: tandu.position.x, y: tandu.position.y, z: tandu.position.z };

  // Pelampung cincin + tali penyelamat
  const pelampung = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 18), bahan(0xef4444));
  pelampung.visible = false;
  grupDunia.add(pelampung);
  const taliGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const tali = new THREE.Line(taliGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 }));
  tali.visible = false;
  grupDunia.add(tali);

  // Kerucut cahaya senter menyisir (1 PointLight saja, ringan)
  const kerucutSenter = [];
  for (let i = 0; i < 3; i++) {
    const k = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 7, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })
    );
    k.visible = false;
    grupDunia.add(k);
    kerucutSenter.push(k);
  }
  const lampuSenter = new THREE.PointLight(0xffe9a8, 0, 18);
  grupDunia.add(lampuSenter);

  // Tali rappelling latihan di menara pantau
  const taliLatihan = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(SAR_POSKO.x + 12, 9.6, SAR_POSKO.z + 20.2),
      new THREE.Vector3(SAR_POSKO.x + 12, 0.2, SAR_POSKO.z + 20.2)
    ]),
    new THREE.LineBasicMaterial({ color: 0xfacc15 })
  );
  taliLatihan.visible = false;
  grupDunia.add(taliLatihan);

  // Dua petugas medis penyambut di pintu IGD RS (tampil saat serah terima korban)
  const petugasMedisRS = [];
  const dtMedis = DAFTAR_TOKOH.find(t => t.nama === 'Tim Medis') || dtSar;
  for (let i = 0; i < 2; i++) {
    const ak = buatKarakter(THREE, { ...dtMedis, lambai: false });
    ak.scale.setScalar(skala);
    ak.position.set(SAR_RS_PINTU.x + (i ? 1.6 : -1.6), _sarTanah(SAR_RS_PINTU.x, SAR_RS_PINTU.z), SAR_RS_PINTU.z);
    ak.rotation.y = 0;
    ak.visible = false;
    ak.userData.nama = `Petugas Medis IGD ${i + 1}`;
    ak.userData.namaTokoh = dtMedis.nama;
    const sendiMedis = ak.userData.sendi;
    if (sendiMedis && sendiMedis.badan) {
      kotakKe(sendiMedis.badan, 0.58, 0.70, 0.13, 0xf8fafc, 0, 0.16, 0.30); // jas putih
      kotakKe(sendiMedis.badan, 0.30, 0.09, 0.05, 0xdc2626, 0, 0.28, 0.38); // palang merah
      kotakKe(sendiMedis.badan, 0.09, 0.30, 0.05, 0xdc2626, 0, 0.28, 0.38);
    }
    grupDunia.add(ak);
    if (typeof daftarAktor === 'function') daftarAktor(ak);
    petugasMedisRS.push(ak);
  }

  // HUD status misi SAR
  let hud = null;
  if (typeof document !== 'undefined' && document.body) {
    hud = document.createElement('div');
    hud.id = 'hudTimSar';
    hud.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:40;' +
      'background:rgba(154,52,18,.92);color:#fff;padding:7px 16px;border-radius:999px;' +
      'font:600 13px system-ui,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    hud.textContent = '🛟 Tim SAR siaga di posko';
    document.body.appendChild(hud);
  }

  const visualJalur = (typeof buatVisualJalurSar === 'function')
    ? buatVisualJalurSar(THREE, grupDunia) : null;

  _sar = {
    THREE, grupDunia, personel, korban, anjing, kakiAnjing, perahu, posPerahuAwal, visualJalur,
    tandu, posTanduAwal, mobilSar, heliSar, posMobilAwal, posHeliAwal, trailerSar, posTrailerAwal, rodaTrailerSar, cincinRiak,
    pelampung, tali, kerucutSenter, lampuSenter, taliLatihan, hud, ekorAnjing: ekor, kepalaAnjing, telingaAnjing, lututAnjing,
    posSiaga, petugasMedisRS, misi: null, jeda: 6, indeksJadwal: 0, totalMisi: 0, waktu: 0, varianTenggelamBerikut: 'trailer'
  };
  return _sar;
}

// Helikopter tidak menganggur: tugas udara rutin disisipkan di antara misi besar.
const SAR_JADWAL = ['patroli_udara', 'patroli', 'latihan_hoist', 'tenggelam', 'pantau_lalu_lintas',
  'latihan_tali', 'antar_peralatan', 'orang_hilang', 'patroli_udara', 'evakuasi_udara',
  'latihan_hoist', 'evakuasi_kecelakaan', 'pencarian_udara', 'evakuasi_medis_udara', 'siram_api', 'angkut_logistik_gunung'];
const SAR_TUGAS_UDARA_RUTIN = ['patroli_udara', 'latihan_hoist', 'pantau_lalu_lintas', 'antar_peralatan',
  'evakuasi_medis_udara', 'pencarian_udara', 'siram_api', 'angkut_logistik_gunung'];
// Role khusus kru helikopter SAR (personel 0..3 + mekanik darat di posko)
const SAR_ROLE_HELI = ['Pilot', 'Operator Hoist', 'Penyelamat Udara (Rescue Swimmer)', 'Paramedis Udara'];
const SAR_ROLE_MEKANIK = 'Mekanik Darat';
const SAR_JUDUL = {
  siaga: '🛟 Tim SAR siaga — briefing & cek peralatan di posko',
  patroli: '🛟 Tim SAR patroli keliling posko & helipad',
  tenggelam: '🆘 LAPORAN: orang tenggelam di Danau — Tim SAR berangkat!',
  latihan_tali: '🧗 Tim SAR latihan tali & rappelling di menara pantau',
  orang_hilang: '🆘 LAPORAN: pendaki hilang di Gunung — tim pencari berangkat!',
  evakuasi_kecelakaan: '🆘 LAPORAN: korban kecelakaan — Tim SAR evakuasi dengan tandu!',
  evakuasi_udara: '🚁 LAPORAN: korban di gunung — Helikopter SAR evakuasi hoist!',
  patroli_udara: '🚁 Helikopter SAR patroli udara danau–gunung–kota (searchlight)',
  latihan_hoist: '🚁 Helikopter SAR latihan hoist di atas helipad posko',
  pantau_lalu_lintas: '🚁 Helikopter SAR pemantauan lalu lintas kota & pasar',
  antar_peralatan: '🚁 Helikopter SAR antar peralatan ke Rumah Sakit & bandara',
  evakuasi_medis_udara: '🚑 Evakuasi medis udara antar-RS — Paramedis Udara mendampingi pasien',
  pencarian_udara: '🔦 Pencarian udara orang hilang — searchlight menyisir danau & gunung',
  siram_api: '🔥 Helikopter SAR siram titik api lereng gunung dengan bucket',
  angkut_logistik_gunung: '📦 Angkut logistik SAR ke pos gunung — Operator Hoist menurunkan muatan'
};

function _sarHud(teks) { if (_sar && _sar.hud) _sar.hud.textContent = teks; }
function _sarFase(misi, fase, teksHud) {
  misi.fase = fase; misi.timer = 0;
  misi.ruteSelesai = {};
  misi.ruteUdaraKunci = null;
  misi.ruteAirKunci = null;
  if (teksHud) _sarHud(teksHud);
}
function _sarSembunyiPeralatan() {
  _sar.pelampung.visible = false;
  _sar.tali.visible = false;
  _sar.taliLatihan.visible = false;
  for (const k of _sar.kerucutSenter) k.visible = false;
  for (const c of (_sar.cincinRiak || [])) { c.visible = false; if (c.material) c.material.opacity = 0; }
  _sar.lampuSenter.intensity = 0;
}
function _sarMulaiMisi(jenis) {
  const misi = { jenis, fase: 'berangkat', timer: 0, langkah: 0 };
  _sar.misi = misi;
  if (jenis === 'tenggelam') {
    // Bergantian antar kejadian: trailer perahu <-> helikopter langsung,
    // agar kedua mekanisme penyelamatan terlihat bergilir.
    misi.varian = _sar.varianTenggelamBerikut === 'helikopter' ? 'helikopter' : 'trailer';
    _sar.varianTenggelamBerikut = misi.varian === 'trailer' ? 'helikopter' : 'trailer';
    _sarHud(misi.varian === 'helikopter'
      ? '🆘 LAPORAN: orang tenggelam di Danau — Helikopter SAR berangkat hoist!'
      : '🆘 LAPORAN: orang tenggelam di Danau — Mobil SAR menarik trailer perahu!');
  } else {
    _sarHud(SAR_JUDUL[jenis] || SAR_JUDUL.siaga);
  }
  if (jenis === 'tenggelam') {
    _sar.korban.visible = true;
    _sar.korban.position.set(SAR_DANAU_KORBAN.x, SAR_MUKA_AIR + 0.35, SAR_DANAU_KORBAN.z);
  } else if (jenis === 'orang_hilang') {
    if (_sarLaporanPendaki) {
      misi.titikKorban = { x: _sarLaporanPendaki.x, z: _sarLaporanPendaki.z };
      misi.sebabKorban = _sarLaporanPendaki.sebab;
      _sarHud(`🆘 LAPORAN: ${_sarLaporanPendaki.nama} tersesat karena ${_sarLaporanPendaki.sebab} — tim pencari berangkat!`);
      _sarLaporanPendaki = null;
    }
    const tk = _sarTitikKorbanGunung(misi);
    _sar.korban.visible = true;
    _sar.korban.position.set(tk.x, _sarTanah(tk.x, tk.z), tk.z);
    _sar.korban.rotation.y = 2.4;
  } else if (jenis === 'evakuasi_udara') {
    _sar.korban.visible = true;
    _sar.korban.position.set(SAR_GUNUNG_KORBAN.x, _sarTanah(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z), SAR_GUNUNG_KORBAN.z);
  } else if (jenis === 'evakuasi_kecelakaan') {
    _sar.korban.visible = true;
    _sar.korban.position.set(SAR_TITIK_KECELAKAAN.x, _sarTanah(SAR_TITIK_KECELAKAAN.x, SAR_TITIK_KECELAKAAN.z), SAR_TITIK_KECELAKAAN.z);
    _sar.korban.rotation.y = 0.8;
  }
  return misi;
}
function _sarSelesaiMisi(teks) {
  _sar.totalMisi++;
  _sar.misi = null;
  _sar.jeda = 8; // jeda singkat: isi bahan bakar/perawatan, lalu tugas berikutnya
  _sar.korban.visible = false;
  for (const ak of (_sar.petugasMedisRS || [])) ak.visible = false;
  if (_sar.visualJalur) _sar.visualJalur.grup.visible = false;
  _sarSembunyiPeralatan();
  _sar.perahu.position.set(_sar.posPerahuAwal.x, _sar.posPerahuAwal.y, _sar.posPerahuAwal.z);
  _sar.perahu.rotation.set(0, _sar.posPerahuAwal.ry, 0);
  _sar.mobilSar.position.set(_sar.posMobilAwal.x, _sar.posMobilAwal.y, _sar.posMobilAwal.z);
  _sar.mobilSar.rotation.set(0, _sar.posMobilAwal.ry, 0);
  _sar.heliSar.position.set(_sar.posHeliAwal.x, _sar.posHeliAwal.y, _sar.posHeliAwal.z);
  _sar.heliSar.rotation.set(0, _sar.posHeliAwal.ry, 0);
  if (_sar.trailerSar) {
    _sar.trailerSar.position.set(_sar.posTrailerAwal.x, _sar.posTrailerAwal.y, _sar.posTrailerAwal.z);
    _sar.trailerSar.rotation.set(0, _sar.posTrailerAwal.ry, 0);
  }
  const kdHeliReset = _sar.heliSar.userData.kendaraan;
  if (kdHeliReset) {
    if (kdHeliReset.aturHoist) kdHeliReset.aturHoist(0);
    if (kdHeliReset.aturSearchlight) kdHeliReset.aturSearchlight(false);
    if (kdHeliReset.aturPintuGeser) kdHeliReset.aturPintuGeser(0);
  }
  _sarAturStrobo(false);
  _sar.tandu.position.set(_sar.posTanduAwal.x, _sar.posTanduAwal.y, _sar.posTanduAwal.z);
  _sar.tandu.rotation.set(0, 0, 0);
  _sarHud(teks || SAR_JUDUL.siaga);
}
// Semua personel bergerak ke titik formasi di sekitar (cx,cz); true bila semua sampai
function _sarFormasi(cx, cz, kecepatan, dt, anim, waktu, yMengikuti = 'tanah') {
  const offset = [[-1.6, 0], [-0.55, 1.1], [0.55, 1.1], [1.6, 0]];
  let semua = true;
  _sar.personel.forEach((ak, i) => {
    const sampai = _sarGerak(ak, cx + offset[i][0], cz + offset[i][1], kecepatan, dt, yMengikuti);
    _sarAnim(ak, sampai ? (anim === 'lari' || anim === 'jalan' ? 'diam' : anim) : anim, waktu + i * 0.37);
    if (!sampai) semua = false;
  });
  return semua;
}
function _sarAnjingAnimasiBergerak(kecepatanNyata, waktu) {
  const bergerak = kecepatanNyata > 0.25;
  const f = waktu * (7 + Math.min(8, kecepatanNyata * 1.15));
  // Gait diagonal: kaki depan-kiri + belakang-kanan sefase, pasangan lain berlawanan
  const faseKaki = [0, Math.PI, Math.PI, 0];
  _sar.kakiAnjing.forEach((k, i) => {
    k.rotation.x = bergerak ? Math.sin(f + faseKaki[i]) * Math.min(0.72, 0.34 + kecepatanNyata * 0.055) : 0;
  });
  // Lutut menekuk mengikuti ayunan, telapak tidak kaku seperti balok
  if (_sar.lututAnjing) _sar.lututAnjing.forEach((l, i) => {
    l.rotation.x = bergerak ? Math.max(0, Math.sin(f + faseKaki[i] - 0.7)) * 0.85 : 0.04;
  });
  // Kepala menoleh-mengendus, telinga terkulai berayun, ekor melengkung bergoyang
  if (_sar.kepalaAnjing) {
    _sar.kepalaAnjing.rotation.y = Math.sin(waktu * (bergerak ? 1.7 : 0.8)) * (bergerak ? 0.16 : 0.38);
    _sar.kepalaAnjing.rotation.x = bergerak ? Math.sin(f * 0.5) * 0.07
      : 0.16 + Math.sin(waktu * 1.3) * 0.10; // mengendus tanah saat siaga
  }
  if (_sar.telingaAnjing) _sar.telingaAnjing.forEach((t, i) => {
    t.rotation.x = bergerak ? Math.sin(f + i * 0.6) * 0.38 - 0.15 : Math.sin(waktu * 2 + i) * 0.06;
    t.rotation.z = (i ? 1 : -1) * (bergerak ? 0.12 + Math.abs(Math.sin(f)) * 0.10 : 0.05);
  });
  if (_sar.ekorAnjing) {
    _sar.ekorAnjing.rotation.y = Math.sin(waktu * (bergerak ? 9 : 5)) * 0.45;
    _sar.ekorAnjing.rotation.x = Math.sin(waktu * (bergerak ? 7 : 3.5)) * 0.10;
  }
  return bergerak ? Math.abs(Math.sin(f)) * 0.035 : 0;
}
function _sarAnjingIkut(tx, tz, kecepatan, dt, waktu) {
  const x0 = _sar.anjing.position.x, z0 = _sar.anjing.position.z;
  const sampai = _sarGerak(_sar.anjing, tx, tz, kecepatan, dt, 'tanah');
  const kecepatanNyata = dt > 0 ? Math.hypot(_sar.anjing.position.x - x0, _sar.anjing.position.z - z0) / dt : 0;
  _sar.anjing.position.y += _sarAnjingAnimasiBergerak(kecepatanNyata, waktu);
  return sampai;
}
// Anjing SELALU mengikuti tim di semua fase (patroli, danau/perahu, gunung,
// evakuasi, kembali ke posko) di samping pawangnya (personel 1), bukan
// tertinggal di pagar posko. Dipanggil sekali per frame dari perbaruiTimSar.
function _sarAnjingIkutTim(dt, waktu) {
  const misi = _sar.misi;
  if (misi && (misi.antarRS === 'heli' || misi.jenis === 'evakuasi_udara' || SAR_TUGAS_UDARA_RUTIN.includes(misi.jenis) ||
      (misi.jenis === 'tenggelam' && misi.varian === 'helikopter'))) {
    // Penyelamatan langsung helikopter: anjing siaga di apron posko
    _sarAnjingIkut(SAR_APRON.x + 5.2, SAR_APRON.z, 4.6, dt, waktu);
    return;
  }
  if (misi && misi.jenis === 'tenggelam' && misi.varian === 'trailer' &&
      ['tarik_ke_danau', 'tarik_pulang', 'rs_berangkat', 'rs_pulang'].includes(misi.fase) &&
      misi.antarRS !== 'heli') {
    // Ikut di bak Mobil SAR selama menarik trailer
    const ryM = _sar.mobilSar.rotation.y;
    _sar.anjing.position.set(
      _sar.mobilSar.position.x - Math.sin(ryM) * 1.9,
      _sar.mobilSar.position.y + 0.78,
      _sar.mobilSar.position.z - Math.cos(ryM) * 1.9);
    _sar.anjing.rotation.y = ryM;
    _sarAnjingAnimasiBergerak(0, waktu);
    return;
  }
  const diPerahu = misi && misi.jenis === 'tenggelam' &&
    ['luncur_perahu', 'ke_korban', 'berenang', 'angkat', 'ke_tepi'].includes(misi.fase);
  if (diPerahu) {
    // Ikut naik perahu karet, duduk di samping pawang di dek
    const ry = _sar.perahu.rotation.y;
    const ox = 0.78, oz = 0.25;
    _sar.anjing.position.set(
      _sar.perahu.position.x + ox * Math.cos(ry) + oz * Math.sin(ry),
      _sar.perahu.position.y + 0.52,
      _sar.perahu.position.z - ox * Math.sin(ry) + oz * Math.cos(ry));
    _sar.anjing.rotation.y = ry;
    _sarAnjingAnimasiBergerak(0, waktu);
    return;
  }
  const pawang = (misi && misi.jenis === 'latihan_tali' && misi.fase === 'rappelling')
    ? _sar.personel[1] : _sar.personel[0];
  const ry = pawang.rotation.y;
  const majuX = Math.sin(ry), majuZ = Math.cos(ry);
  const kananX = Math.cos(ry), kananZ = -Math.sin(ry);
  // Saat menyisir/evakuasi anjing memimpin di depan; selain itu di samping pawang
  const memimpin = misi && ((misi.jenis === 'orang_hilang' && (misi.fase === 'menyisir' || misi.fase === 'evakuasi')) ||
    (misi.jenis === 'evakuasi_kecelakaan' && misi.fase === 'gotong'));
  const depan = memimpin ? 2.7 : 0.45;
  const samping = memimpin ? 0.7 : 1.15;
  const tx = pawang.position.x + majuX * depan + kananX * samping;
  const tz = pawang.position.z + majuZ * depan + kananZ * samping;
  const jarak = Math.hypot(tx - _sar.anjing.position.x, tz - _sar.anjing.position.z);
  if (jarak > 30) {
    // Transisi jauh (mis. selesai misi di lokasi lain): anjing menyusul tim,
    // tidak ditinggal di posko/lokasi lama
    _sar.anjing.position.set(tx, _sarTanah(tx, tz), tz);
    _sar.anjing.rotation.y = ry;
    _sarAnjingAnimasiBergerak(0, waktu);
    return;
  }
  // Kecepatan adaptif: cukup cepat mengejar tim yang berlari/berangkat jauh
  const kecepatan = Math.min(16, Math.max(4.6, jarak * 1.9));
  _sarAnjingIkut(tx, tz, kecepatan, dt, waktu);
}
function _sarTanduIkutPemimpin(yAngkat = 0.55) {
  const [a, b] = [_sar.personel[0], _sar.personel[1]];
  _sar.tandu.position.set((a.position.x + b.position.x) / 2, Math.max(a.position.y, b.position.y) + yAngkat, (a.position.z + b.position.z) / 2);
  _sar.tandu.rotation.y = Math.atan2(a.position.x - b.position.x, a.position.z - b.position.z) + Math.PI / 2;
}
function _sarKorbanDiTandu() {
  _sar.korban.position.set(_sar.tandu.position.x, _sar.tandu.position.y + 0.18, _sar.tandu.position.z);
  _sar.korban.rotation.y = _sar.tandu.rotation.y;
}

function _sarAturStrobo(aktif) {
  const m = _sar.mobilSar && _sar.mobilSar.userData.mobilSar;
  if (m && m.aturStrobo) m.aturStrobo(aktif);
  const p = _sar.perahu && _sar.perahu.userData.kendaraan;
  if (p && p.aturStrobo) p.aturStrobo(aktif);
}
function _sarEfekKendaraan(dt, waktu) {
  const m = _sar.mobilSar && _sar.mobilSar.userData.mobilSar;
  if (m && m.perbaruiStrobo) m.perbaruiStrobo(waktu);
  const kdP = _sar.perahu && _sar.perahu.userData.kendaraan;
  if (kdP) {
    if (kdP.perbaruiStrobo) kdP.perbaruiStrobo(waktu);
    const faseAir = _sar.misi && _sar.misi.jenis === 'tenggelam' && _sar.misi.varian === 'trailer' &&
      ['luncur_perahu', 'ke_korban', 'ke_tepi', 'naik_trailer'].includes(_sar.misi.fase);
    const kec = Math.abs(kdP.kecepatan || 0) || (faseAir ? 8 : 0);
    if (kdP.aturWake) kdP.aturWake(kec);
    if (kdP.perbaruiWake) kdP.perbaruiWake(dt, kec);
  }
  const kdH = _sar.heliSar && _sar.heliSar.userData.kendaraan;
  const heliAktif = _sar.misi && (_sar.misi.jenis === 'evakuasi_udara' || _sar.misi.antarRS === 'heli' || SAR_TUGAS_UDARA_RUTIN.includes(_sar.misi.jenis) ||
    (_sar.misi.jenis === 'tenggelam' && _sar.misi.varian === 'helikopter'));
  if (kdH && heliAktif) {
    kdH.kecepatanRotor = Math.min(30, (kdH.kecepatanRotor || 0) + dt * 14);
    if (kdH.rotorMain) kdH.rotorMain.rotation.y += dt * kdH.kecepatanRotor;
    if (kdH.rotorTail) kdH.rotorTail.rotation.z += dt * kdH.kecepatanRotor * 1.3;
    const kedip = Math.sin(waktu * 9) > 0.55;
    for (const st of [...(kdH.strobo || []), ...(kdH.beacon || [])]) {
      if (st.bahan && st.bahan.emissive) st.bahan.emissive.setHex(kedip ? (st.warna || 0xffffff) : 0x111111);
    }
  } else if (kdH && kdH.kecepatanRotor > 0) {
    // Spool-down rotor setelah mendarat/selesai misi
    kdH.kecepatanRotor = Math.max(0, kdH.kecepatanRotor - dt * 10);
    if (kdH.rotorMain) kdH.rotorMain.rotation.y += dt * kdH.kecepatanRotor;
    if (kdH.rotorTail) kdH.rotorTail.rotation.z += dt * kdH.kecepatanRotor * 1.3;
  }
}
// Tim naik Mobil SAR berangkat/kembali misi darat; true bila sampai tujuan
function _sarNaikMobil(misi, tx, tz, kecepatan, dt, waktu) {
  if (!misi.naikMobil) {
    const naik = _sarFormasi(_sar.mobilSar.position.x + 2.2, _sar.mobilSar.position.z, 6.5, dt, 'lari', waktu);
    if (!naik) return false;
    misi.naikMobil = true;
    _sarAturStrobo(true);
  }
  // Pathfinding jaringan jalur SAR: mobil mengikuti jalan ke tujuan
  const kunciTujuan = `${Math.round(tx)},${Math.round(tz)}`;
  if (misi.ruteMobilKunci !== kunciTujuan) {
    misi.ruteMobilKunci = kunciTujuan;
    misi.indeksRute = 0;
    misi.ruteMobil = _sarRuteGraf(
      { x: _sar.mobilSar.position.x, z: _sar.mobilSar.position.z }, { x: tx, z: tz }, 'darat');
    misi.ruteMobil.push({ x: tx, z: tz, nama: 'Tujuan' });
  }
  const sampai = _sarKendaraiRute(misi, misi.ruteMobil, kecepatan, dt, waktu, false);
  if (sampai) { misi.naikMobil = false; misi.ruteMobilKunci = null; _sarSembunyiJalur(misi); }
  return sampai;
}


// Tampilkan visualisasi jalur aktif (garis oranye putus-putus + penanda simpul)
// selama misi berjalan; hanya dibangun ulang bila rutenya berubah.
function _sarTampilkanJalur(misi, titik, yTetap) {
  // Jalur TIDAK visible ke pemain, cukup internal sistem (pathfinding tetap
  // jalan): tidak ada pita/penanda/panah yang digambar di fase mana pun.
  if (_sar.visualJalur && _sar.visualJalur.grup) _sar.visualJalur.grup.visible = false;
  return;
  if (!_sar.visualJalur || typeof perbaruiVisualJalurSar !== 'function') return;
  const kunci = titik.map(t => t.id || `${Math.round(t.x)},${Math.round(t.z)}`).join('>') + '|' + (yTetap || '');
  if (misi.jalurKunci === kunci && _sar.visualJalur.grup.visible) return;
  misi.jalurKunci = kunci;
  perbaruiVisualJalurSar(_sar.visualJalur, titik, (x, z) => _sarTanah(x, z, 0), yTetap);
}
function _sarSembunyiJalur(misi) {
  if (_sar.visualJalur) _sar.visualJalur.grup.visible = false;
  if (misi) misi.jalurKunci = null;
}
// Rute dari jaringan jalur SAR; cadangan garis lurus bila graf tidak tersedia.
function _sarRuteGraf(asal, tujuan, mode) {
  if (typeof cariJalurSar === 'function') {
    const rute = cariJalurSar(asal, tujuan, mode);
    if (rute && rute.length) return rute;
  }
  const keTitik = t => (typeof t === 'string' ? { x: 0, z: 0 } : t);
  return [keTitik(asal), keTitik(tujuan)];
}

// Titik lokal kendaraan -> dunia (mengikuti heading kendaraan)
function _sarLokal(obj, ox, oy, oz) {
  const ry = obj.rotation.y;
  return {
    x: obj.position.x + ox * Math.cos(ry) + oz * Math.sin(ry),
    y: obj.position.y + oy,
    z: obj.position.z - ox * Math.sin(ry) + oz * Math.cos(ry)
  };
}
function _sarPersonelDiMobil(waktu) {
  const duduk = [[0.52, 0.72], [-0.52, 0.72], [0.52, -0.55], [-0.52, -0.55]];
  _sar.personel.forEach((ak, i) => {
    const t = _sarLokal(_sar.mobilSar, duduk[i][0], 0.55, duduk[i][1]);
    ak.position.set(t.x, t.y, t.z);
    ak.rotation.y = _sar.mobilSar.rotation.y;
    _sarAnim(ak, i === 0 ? 'kemudi_perahu' : (i === 1 ? 'lapor_radio_ht' : 'diam'), waktu + i * 0.3);
  });
}
function _sarPersonelDiPerahu(waktu, animMedis) {
  _sar.personel.forEach((ak, i) => {
    const t = _sarLokal(_sar.perahu, i % 2 ? 0.45 : -0.45, 0.55, i < 2 ? 0.7 : -0.7);
    ak.position.set(t.x, t.y, t.z);
    ak.rotation.y = _sar.perahu.rotation.y;
    _sarAnim(ak, i === 0 ? 'kemudi_perahu' : (animMedis && i === 3 ? 'pertolongan_pertama' : 'dayung_perahu'), waktu + i * 0.3);
  });
}
function _sarPersonelDiHeli(waktu, animMedis) {
  _sar.personel.forEach((ak, i) => {
    const t = _sarLokal(_sar.heliSar, i % 2 ? 0.75 : -0.75, 1.05, i < 2 ? 0.75 : -1.2);
    ak.position.set(t.x, t.y, t.z);
    ak.rotation.y = _sar.heliSar.rotation.y;
    _sarAnim(ak, i === 0 ? 'kemudi_perahu' : (animMedis && i === 3 ? 'pertolongan_pertama' : 'lapor_radio_ht'), waktu + i * 0.3);
  });
}
// Riak cincin meluas di permukaan air (launching perahu / downwash rotor)
function _sarRiakAir(cx, cz, kekuatan, waktu) {
  (_sar.cincinRiak || []).forEach((c, i) => {
    const p = ((waktu * 0.55 + i / 3) % 1 + 1) % 1;
    c.visible = kekuatan > 0.02;
    c.position.set(cx, SAR_MUKA_AIR + 0.10, cz);
    const r = (0.8 + p * 5.2) * Math.max(0.25, kekuatan);
    c.scale.set(r, r, 1);
    if (c.material) c.material.opacity = (1 - p) * 0.55 * Math.min(1, kekuatan);
  });
}
// Roda mobil + trailer berputar sesuai kecepatan nyata
function _sarPutarRodaMobilTrailer(kecepatan, dt) {
  const kdM = _sar.mobilSar.userData.kendaraan;
  if (kdM && Array.isArray(kdM.rodaSemua)) {
    for (const r of kdM.rodaSemua) if (r.spin) r.spin.rotation.x += (kecepatan * dt) / 0.42;
  }
  for (const roda of (_sar.rodaTrailerSar || [])) roda.rotation.x += (kecepatan * dt) / 0.34;
}
// Trailer mengikuti di belakang Mobil SAR (coupler di hitch belakang mobil),
// perahu tetap di atas bunk trailer selama ditarik.
function _sarTrailerIkutMobil(misi, dt) {
  const mobil = _sar.mobilSar, trailer = _sar.trailerSar;
  if (!trailer) return;
  const ry = mobil.rotation.y;
  const jarak = 7.65; // pusat mobil -> hitch belakang -> coupler -> pusat trailer
  const tx = mobil.position.x - Math.sin(ry) * jarak;
  const tz = mobil.position.z - Math.cos(ry) * jarak;
  const k = Math.min(1, dt * 5.0);
  trailer.position.x += (tx - trailer.position.x) * k;
  trailer.position.z += (tz - trailer.position.z) * k;
  trailer.position.y = _sarTanah(trailer.position.x, trailer.position.z, 0);
  let beda = ry - trailer.rotation.y;
  while (beda > Math.PI) beda -= Math.PI * 2;
  while (beda < -Math.PI) beda += Math.PI * 2;
  trailer.rotation.y += beda * Math.min(1, dt * 3.5);
  trailer.rotation.x = 0;
  if (misi.perahuDiTrailer) {
    _sar.perahu.position.set(trailer.position.x, trailer.position.y + 0.52, trailer.position.z);
    _sar.perahu.rotation.set(0, trailer.rotation.y, 0);
  }
}
// Mobil SAR berkendara mengikuti rute titik; opsional menarik trailer+perahu.
// Personel duduk di kabin, strobo menyala. True bila rute selesai.
function _sarKendaraiRute(misi, rute, kecepatan, dt, waktu, tarikTrailer) {
  if (!Number.isFinite(misi.indeksRute)) misi.indeksRute = 0;
  _sarTampilkanJalur(misi, rute);
  _sarAturStrobo(true);
  const titik = rute[Math.min(misi.indeksRute, rute.length - 1)];
  const x0 = _sar.mobilSar.position.x, z0 = _sar.mobilSar.position.z;
  const sampai = _sarGerak(_sar.mobilSar, titik.x, titik.z, kecepatan, dt, 'tanah');
  const kecNyata = dt > 0 ? Math.hypot(_sar.mobilSar.position.x - x0, _sar.mobilSar.position.z - z0) / dt : 0;
  _sarPutarRodaMobilTrailer(kecNyata, dt);
  if (tarikTrailer) _sarTrailerIkutMobil(misi, dt);
  _sarPersonelDiMobil(waktu);
  if (sampai) {
    misi.indeksRute++;
    if (misi.indeksRute >= rute.length) { misi.indeksRute = 0; return true; }
  }
  return false;
}



// Helikopter mengikuti koridor udara titik aman jaringan jalur SAR.
function _sarTerbangRute(misi, asalId, tujuanId, kecepatan, dt, waktu) {
  const kunci = asalId + '>' + tujuanId;
  if (misi.ruteSelesai && misi.ruteSelesai['udara:' + kunci]) return true;
  if (misi.ruteUdaraKunci !== kunci) {
    misi.ruteUdaraKunci = kunci;
    misi.indeksUdara = 0;
    misi.ruteUdara = _sarRuteGraf(asalId, tujuanId, 'udara');
  }
  _sarTampilkanJalur(misi, misi.ruteUdara);
  const titik = misi.ruteUdara[Math.min(misi.indeksUdara, misi.ruteUdara.length - 1)];
  const yTujuan = Number.isFinite(titik.y) ? titik.y : 22;
  _sar.heliSar.position.y += (yTujuan - _sar.heliSar.position.y) * Math.min(1, dt * 0.55);
  const sampai = _sarGerak(_sar.heliSar, titik.x, titik.z, kecepatan, dt, _sar.heliSar.position.y);
  _sarPersonelDiHeli(waktu, true);
  if (sampai) {
    misi.indeksUdara++;
    if (misi.indeksUdara >= misi.ruteUdara.length) {
      misi.ruteUdaraKunci = null;
      misi.ruteSelesai = misi.ruteSelesai || {};
      misi.ruteSelesai['udara:' + kunci] = true;
      return true;
    }
  }
  return false;
}
// Perahu mengikuti jalur air danau jaringan jalur SAR.
function _sarPerahuRute(misi, asalId, tujuanId, kecepatan, dt, waktu) {
  const kunci = asalId + '>' + tujuanId;
  if (misi.ruteSelesai && misi.ruteSelesai['air:' + kunci]) return true;
  if (misi.ruteAirKunci !== kunci) {
    misi.ruteAirKunci = kunci;
    misi.indeksAir = 0;
    misi.ruteAir = _sarRuteGraf(asalId, tujuanId, 'air');
  }
  _sarTampilkanJalur(misi, misi.ruteAir, SAR_MUKA_AIR + 0.35);
  const titik = misi.ruteAir[Math.min(misi.indeksAir, misi.ruteAir.length - 1)];
  const sampai = _sarGerak(_sar.perahu, titik.x, titik.z, kecepatan, dt, SAR_MUKA_AIR + 0.35);
  _sar.perahu.rotation.z = Math.sin(waktu * 1.8) * 0.03;
  if (sampai) {
    misi.indeksAir++;
    if (misi.indeksAir >= misi.ruteAir.length) {
      misi.ruteAirKunci = null;
      misi.ruteSelesai = misi.ruteSelesai || {};
      misi.ruteSelesai['air:' + kunci] = true;
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// ANTAR KORBAN KE RUMAH SAKIT (semua misi berkorban): korban dinaikkan
// Mobil SAR (varian perahu/darat) atau diterbangkan Helikopter SAR ke
// helipad RS, tandu diturunkan, serah terima ke petugas medis di pintu IGD,
// baru tim kembali ke posko. Fase berawalan 'rs_' ditangani generik di sini.
// ---------------------------------------------------------------------------
function _sarMulaiAntarRS(misi, mode, teksSelesai, muatDulu) {
  misi.antarRS = mode;
  misi.indeksRute = 0;
  misi.rsDari = null;
  misi.teksSelesaiRS = teksSelesai || '✅ Korban ditangani medis RS — Tim SAR siaga kembali';
  if (muatDulu) {
    _sarFase(misi, 'muat_korban_mobil', '🛏️ Korban dinaikkan tandu ke Mobil SAR untuk diantar ke RS');
    return;
  }
  _sarFase(misi, 'rs_berangkat', mode === 'heli'
    ? '🚁 Korban diterbangkan Helikopter SAR ke helipad Rumah Sakit'
    : '🚑 Korban diantar Mobil SAR ke Rumah Sakit (IGD)');
}
function _sarRuteKeRS(misi) {
  const asal = misi.jenis === 'tenggelam' ? 'launching'
    : misi.jenis === 'orang_hilang' ? 'kaki_gunung' : 'kecelakaan';
  return _sarRuteGraf(asal, 'rs_igd', 'darat');
}
function _sarRutePulangPosko(misi) {
  const tujuan = (misi.jenis === 'tenggelam' && misi.varian === 'trailer') ? 'titik_trailer' : 'bay_mobil';
  return _sarRuteGraf('rs_igd', tujuan, 'darat');
}
function _sarKorbanDiMobil() {
  const t = _sarLokal(_sar.mobilSar, 0, 0.92, -1.55);
  _sar.tandu.position.set(t.x, t.y - 0.42, t.z);
  _sar.tandu.rotation.y = _sar.mobilSar.rotation.y;
  _sar.korban.position.set(t.x, t.y, t.z);
  _sar.korban.rotation.y = _sar.mobilSar.rotation.y;
}
function _sarKorbanDiHeli() {
  const t = _sarLokal(_sar.heliSar, 0, 1.35, -0.85);
  _sar.tandu.position.set(t.x, t.y - 0.42, t.z);
  _sar.tandu.rotation.y = _sar.heliSar.rotation.y;
  _sar.korban.position.set(t.x, t.y, t.z);
  _sar.korban.rotation.y = _sar.heliSar.rotation.y;
}
function _sarPetugasMedisTampil(waktu, tx, tz, dt) {
  (_sar.petugasMedisRS || []).forEach((ak, i) => {
    ak.visible = true;
    _sarGerak(ak, tx + (i ? 1.5 : -1.5), tz, 3.4, dt);
    _sarAnim(ak, i ? 'pertolongan_pertama' : 'briefing_sar', waktu + i * 0.5);
  });
}
// Tangani fase rs_*; kembalikan true bila fase antar-RS yang berjalan.
function _sarAntarKeRS(misi, dt, waktu) {
  if (misi.fase === 'muat_korban_mobil' && misi.antarRS) {
    // Tandu korban digotong naik ke bak Mobil SAR sebelum berangkat ke RS
    const P = _sar.personel, t = misi.timer;
    _sarAnim(_sar.korban, 'terkapar_tandu', waktu);
    if (!misi.rsDari) misi.rsDari = { x: _sar.tandu.position.x, y: _sar.tandu.position.y, z: _sar.tandu.position.z };
    const tujuan = _sarLokal(_sar.mobilSar, 0, 0.50, -1.55);
    const p = Math.min(1, t / 5);
    _sar.tandu.position.set(
      misi.rsDari.x + (tujuan.x - misi.rsDari.x) * p,
      misi.rsDari.y + (tujuan.y - misi.rsDari.y) * p + Math.sin(p * Math.PI) * 0.25,
      misi.rsDari.z + (tujuan.z - misi.rsDari.z) * p);
    _sar.tandu.rotation.y = _sar.mobilSar.rotation.y;
    _sar.korban.position.set(_sar.tandu.position.x, _sar.tandu.position.y + 0.60, _sar.tandu.position.z);
    _sarFormasi(_sar.tandu.position.x, _sar.tandu.position.z + 1.4, 4.6, dt, 'lari', waktu);
    _sarAnim(P[0], 'gotong_tandu', waktu);
    _sarAnim(P[1], 'gotong_tandu', waktu + 0.4);
    _sarAnim(P[3], 'pertolongan_pertama', waktu);
    if (p >= 1) {
      misi.rsDari = null;
      _sarFase(misi, 'rs_berangkat', '🚑 Korban diantar Mobil SAR ke Rumah Sakit (IGD)');
    }
    return true;
  }
  if (!misi.fase || !misi.fase.startsWith('rs_')) return false;
  const P = _sar.personel, t = misi.timer;
  const modeHeli = misi.antarRS === 'heli';
  const kendaraan = modeHeli ? _sar.heliSar : _sar.mobilSar;
  _sarAnim(_sar.korban, 'terkapar_tandu', waktu);

  if (misi.fase === 'rs_berangkat') {
    if (modeHeli) {
      const kdH = _sar.heliSar.userData.kendaraan || {};
      if (kdH.aturSearchlight) kdH.aturSearchlight(true);
      const asalUdara = misi.jenis === 'tenggelam' ? 'hover_danau' : 'hover_gunung';
      const sampai = _sarTerbangRute(misi, asalUdara, 'helipad_rs', 34, dt, waktu);
      _sarKorbanDiHeli();
      if (sampai) { misi.rsDari = null; _sarFase(misi, 'rs_mendarat', '🚁 Helikopter SAR mendarat di helipad Rumah Sakit'); }
    } else {
      const tarik = misi.jenis === 'tenggelam' && misi.varian === 'trailer';
      const sampai = _sarKendaraiRute(misi, _sarRuteKeRS(misi), 27, dt, waktu, tarik);
      _sarKorbanDiMobil();
      if (sampai) { misi.rsDari = null; _sarFase(misi, 'rs_turun_tandu', '🛏️ Tandu korban diturunkan di pintu IGD Rumah Sakit'); }
    }
    return true;
  }
  if (misi.fase === 'rs_mendarat') {
    _sar.heliSar.position.y += (0.02 - _sar.heliSar.position.y) * Math.min(1, dt * 0.75);
    _sarPersonelDiHeli(waktu, true);
    _sarKorbanDiHeli();
    if (Math.abs(_sar.heliSar.position.y - 0.02) < 0.18) {
      const kdH = _sar.heliSar.userData.kendaraan || {};
      if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
      if (kdH.aturSearchlight) kdH.aturSearchlight(false);
      misi.rsDari = null;
      _sarFase(misi, 'rs_turun_tandu', '🛏️ Tandu korban diturunkan dari helikopter di helipad RS');
    }
    return true;
  }
  if (misi.fase === 'rs_turun_tandu') {
    if (!misi.rsDari) misi.rsDari = { x: _sar.tandu.position.x, y: _sar.tandu.position.y, z: _sar.tandu.position.z };
    const samping = _sarLokal(kendaraan, modeHeli ? -3.4 : 2.6, 0, modeHeli ? 0 : -1.2);
    const tanahY = _sarTanah(samping.x, samping.z);
    const p = Math.min(1, t / 4.5);
    _sar.tandu.position.set(
      misi.rsDari.x + (samping.x - misi.rsDari.x) * p,
      misi.rsDari.y + (tanahY + 0.12 - misi.rsDari.y) * p,
      misi.rsDari.z + (samping.z - misi.rsDari.z) * p);
    _sar.korban.position.set(_sar.tandu.position.x, _sar.tandu.position.y + 0.60, _sar.tandu.position.z);
    _sarFormasi(samping.x, samping.z + 1.8, 4.2, dt, 'lari', waktu);
    _sarAnim(P[0], 'angkat_korban_air', waktu);
    _sarAnim(P[1], 'angkat_korban_air', waktu + 0.4);
    _sarAnim(P[3], 'pertolongan_pertama', waktu);
    _sarPetugasMedisTampil(waktu, SAR_RS_PINTU.x, SAR_RS_PINTU.z + 1.2, dt);
    if (p >= 1) { misi.rsDari = null; _sarFase(misi, 'rs_serah', '🏥 Serah terima korban ke tim medis di pintu IGD'); }
    return true;
  }
  if (misi.fase === 'rs_serah') {
    if (!misi.rsDari) misi.rsDari = { x: _sar.tandu.position.x, z: _sar.tandu.position.z };
    const p = Math.min(1, t / 7);
    const tx = misi.rsDari.x + (SAR_RS_PINTU.x - misi.rsDari.x) * p;
    const tz = misi.rsDari.z + (SAR_RS_PINTU.z + 0.8 - misi.rsDari.z) * p;
    _sar.tandu.position.set(tx, _sarTanah(tx, tz) + 0.55, tz);
    _sar.tandu.rotation.y = Math.atan2(SAR_RS_PINTU.x - misi.rsDari.x, SAR_RS_PINTU.z - misi.rsDari.z);
    _sar.korban.position.set(tx, _sar.tandu.position.y + 0.60, tz);
    _sar.korban.rotation.y = _sar.tandu.rotation.y;
    const ry = _sar.tandu.rotation.y;
    [[0, 1.55], [0, -1.55], [1.7, 0.4], [-1.7, 0.4]].forEach(([ox, oz], i) => {
      P[i].position.set(tx + ox * Math.cos(ry) + oz * Math.sin(ry), _sarTanah(tx, tz), tz - ox * Math.sin(ry) + oz * Math.cos(ry));
      P[i].rotation.y = ry;
      _sarAnim(P[i], i < 2 ? 'gotong_tandu' : (i === 3 ? 'pertolongan_pertama' : 'jalan'), waktu + i * 0.35);
    });
    _sarPetugasMedisTampil(waktu, tx, tz - 2.4, dt);
    if (p >= 1) {
      _sar.korban.visible = false; // korban masuk IGD ditangani medis
      misi.rsDari = null;
      _sarFase(misi, 'rs_kembali_kendaraan', '✅ Korban ditangani tim medis IGD — Tim SAR kembali ke kendaraan');
    }
    return true;
  }
  if (misi.fase === 'rs_kembali_kendaraan') {
    // Petugas medis masuk kembali ke IGD; tim membawa tandu kosong ke kendaraan
    (_sar.petugasMedisRS || []).forEach((ak, i) => {
      _sarGerak(ak, SAR_RS_PINTU.x + (i ? 1.2 : -1.2), SAR_RS_PINTU.z - 3.2, 3.2, dt);
      _sarAnim(ak, 'jalan', waktu + i * 0.4);
      if (t > 3.2) ak.visible = false;
    });
    const tujuan = _sarLokal(kendaraan, modeHeli ? -3.2 : 2.4, 0, 0);
    const sampai = _sarFormasi(tujuan.x, tujuan.z, 4.4, dt, 'lari', waktu);
    _sarTanduIkutPemimpin();
    if (sampai && t > 3.4) {
      misi.indeksRute = 0;
      _sarFase(misi, 'rs_pulang', modeHeli
        ? '🚁 Helikopter SAR kembali ke helipad posko'
        : '🚑 Mobil SAR kembali ke posko Tim SAR');
    }
    return true;
  }
  if (misi.fase === 'rs_pulang') {
    _sar.korban.visible = false;
    if (modeHeli) {
      const kdH = _sar.heliSar.userData.kendaraan || {};
      if (kdH.aturPintuGeser) kdH.aturPintuGeser(0);
      const sampai = _sarTerbangRute(misi, 'helipad_rs', 'helipad_posko', 34, dt, waktu);
      if (sampai) _sarFase(misi, 'rs_mendarat_posko', '🚁 Helikopter SAR mendarat kembali di posko');
    } else {
      const tarik = misi.jenis === 'tenggelam' && misi.varian === 'trailer';
      const sampai = _sarKendaraiRute(misi, _sarRutePulangPosko(misi), 27, dt, waktu, tarik);
      // Tandu kosong di bak mobil
      const tt = _sarLokal(_sar.mobilSar, 0, 0.55, -1.55);
      _sar.tandu.position.set(tt.x, tt.y, tt.z);
      _sar.tandu.rotation.y = _sar.mobilSar.rotation.y;
      if (sampai) {
        if (tarik) _sarFase(misi, 'lepas_trailer', '🛻 Trailer perahu dilepas di posko, Mobil SAR parkir di bay siaga');
        else _sarSelesaiMisi(misi.teksSelesaiRS);
      }
    }
    return true;
  }
  if (misi.fase === 'rs_mendarat_posko') {
    _sar.heliSar.position.y += (_sar.posHeliAwal.y - _sar.heliSar.position.y) * Math.min(1, dt * 0.75);
    _sarPersonelDiHeli(waktu, false);
    if (Math.abs(_sar.heliSar.position.y - _sar.posHeliAwal.y) < 0.18) {
      _sar.heliSar.rotation.y = _sar.posHeliAwal.ry;
      _sarSelesaiMisi(misi.teksSelesaiRS);
    }
    return true;
  }
  return true;
}

function perbaruiTimSar(dt = 0.016, opsi = {}) {
  if (!_sar) return null;
  const waktu = Number.isFinite(opsi.waktu) ? opsi.waktu : (_sar.waktu += dt);
  _sar.waktu = waktu;
  const P = _sar.personel;

  if (!_sar.misi) {
    // Siaga: briefing di apron, anjing duduk di samping
    P.forEach((ak, i) => {
      _sarGerak(ak, _sar.posSiaga[i].x, _sar.posSiaga[i].z, 3.2, dt);
      _sarAnim(ak, i === 0 ? 'briefing_sar' : (i === 1 ? 'lapor_radio_ht' : 'pantau_sar'), waktu + i * 0.43);
    });
    _sarAnjingIkutTim(dt, waktu);
    _sarEfekKendaraan(dt, waktu);
    _sar.jeda -= dt;
    if (_sar.jeda <= 0) {
      let jenis = _sarLaporanPendaki ? 'orang_hilang' : SAR_JADWAL[_sar.indeksJadwal % SAR_JADWAL.length];
      // Evakuasi kecelakaan tidak menabrak misi medis yang sedang berjalan
      if (jenis === 'evakuasi_kecelakaan' && typeof apakahMedisAktif === 'function' && apakahMedisAktif()) {
        jenis = 'patroli';
      } else if (!_sarLaporanPendaki) {
        _sar.indeksJadwal++;
      }
      _sarMulaiMisi(jenis);
    }
    return { status: 'siaga', totalMisi: _sar.totalMisi };
  }

  const misi = _sar.misi;
  misi.timer += dt;
  const t = misi.timer;

  if (_sarAntarKeRS(misi, dt, waktu)) {
    _sarAnjingIkutTim(dt, waktu);
    _sarEfekKendaraan(dt, waktu);
    return { status: misi.jenis, fase: misi.fase, varian: misi.varian || null, totalMisi: _sar.totalMisi };
  }

  if (misi.jenis === 'patroli') {
    const titik = [
      [SAR_POSKO.x - 16, SAR_POSKO.z + 12], [SAR_GERBANG.x + 4, SAR_GERBANG.z],
      [SAR_APRON.x + 10, SAR_APRON.z + 8], [SAR_APRON.x, SAR_APRON.z]
    ];
    const [tx, tz] = titik[misi.langkah % titik.length];
    if (_sarFormasi(tx, tz, 3.6, dt, 'jalan', waktu)) {
      misi.langkah++;
      if (misi.langkah >= titik.length) _sarSelesaiMisi('✅ Patroli selesai — Tim SAR kembali siaga');
    }
  }

  else if (misi.jenis === 'latihan_tali') {
    const menara = { x: SAR_POSKO.x + 12, z: SAR_POSKO.z + 20.2 };
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(menara.x - 3, menara.z + 2, 4.4, dt, 'lari', waktu)) {
        _sar.taliLatihan.visible = true;
        _sarFase(misi, 'rappelling', '🧗 Latihan rappelling dari menara pantau SAR');
      }
    } else if (misi.fase === 'rappelling') {
      // Personel 1 turun rappelling, yang lain menahan tali & mengawasi
      const p = Math.min(1, t / 9);
      P[0].position.set(menara.x, 8.6 - p * 8.2, menara.z);
      P[0].rotation.y = 0;
      _sarAnim(P[0], 'rappelling', waktu);
      _sarAnim(P[1], 'briefing_sar', waktu);
      _sarAnim(P[2], 'pantau_sar', waktu + 1);
      _sarAnim(P[3], 'lapor_radio_ht', waktu + 2);
      if (p >= 1) _sarFase(misi, 'kembali', '✅ Latihan tali selesai — kembali ke apron');
    } else if (_sarFormasi(SAR_APRON.x, SAR_APRON.z, 4.4, dt, 'lari', waktu)) {
      _sarSelesaiMisi();
    }
  }

  else if (misi.jenis === 'tenggelam' && misi.varian === 'helikopter') {
    // ---- Varian B: penyelamatan langsung Helikopter SAR (hoist di danau) ----
    const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
    const hoverY = SAR_MUKA_AIR + 5.5; // tandu hoist turun penuh mencapai air (heli skala 1,5)
    // Titik hover: lengan hoist dunia (-2,37,-0,15) tepat di atas korban
    const ryHover = Math.PI / 2;
    const hoverX = SAR_DANAU_KORBAN.x - (-2.37 * Math.cos(ryHover) + -0.15 * Math.sin(ryHover));
    const hoverZ = SAR_DANAU_KORBAN.z - (2.37 * Math.sin(ryHover) + -0.15 * Math.cos(ryHover));
    _sarAnim(_sar.korban, ['kait_korban', 'hoist_naik'].includes(misi.fase) ? 'terkapar_tandu' : 'korban_tenggelam', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(heli.position.x + 3, heli.position.z, 6.5, dt, 'lari', waktu)) {
        if (kdH.aturSearchlight) kdH.aturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        if (kdH.aturHoist) kdH.aturHoist(0);
        _sarFase(misi, 'terbang_danau', '🚁 Helikopter SAR terbang ke Danau, rotor & searchlight menyala');
      }
    } else if (misi.fase === 'terbang_danau') {
      const sampaiKoridor = _sarTerbangRute(misi, 'helipad_posko', 'hover_danau', 36, dt, waktu);
      if (sampaiKoridor) {
        heli.position.y += (hoverY - heli.position.y) * Math.min(1, dt * 0.6);
        const sampai = _sarGerak(heli, hoverX, hoverZ, 12, dt, heli.position.y);
        _sarPersonelDiHeli(waktu, true);
        if (sampai) { _sarSembunyiJalur(misi); _sarFase(misi, 'hover', '🚁 Hover di atas korban — downwash mengaduk permukaan danau'); }
      }
    } else if (misi.fase === 'hover') {
      heli.rotation.y += (ryHover - heli.rotation.y) * Math.min(1, dt * 1.6);
      heli.position.y += (hoverY - heli.position.y) * Math.min(1, dt * 0.7);
      heli.position.x += Math.sin(waktu * 0.9) * dt * 0.12; // goyangan hover halus
      heli.position.z += Math.cos(waktu * 0.7) * dt * 0.12;
      _sarPersonelDiHeli(waktu, true);
      _sarRiakAir(SAR_DANAU_KORBAN.x, SAR_DANAU_KORBAN.z, 1.25, waktu);
      if (t > 3.5 && Math.abs(heli.position.y - hoverY) < 0.6) {
        _sar.pelampung.visible = true;
        _sarFase(misi, 'hoist_turun', '🪢 Penyelamat turun hoist dengan tali & pelampung ke korban');
      }
    } else if (misi.fase === 'hoist_turun') {
      const p = Math.min(1, t / 8);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarRiakAir(SAR_DANAU_KORBAN.x, SAR_DANAU_KORBAN.z, 1.25, waktu);
      // Penyelamat (P1) meluncur turun di samping tandu basket
      const tanduY = heli.position.y + 3.36 - (0.55 + p * 6.95);
      P[1].position.set(SAR_DANAU_KORBAN.x + 0.85, Math.max(SAR_MUKA_AIR + 0.30, tanduY - 0.4), SAR_DANAU_KORBAN.z);
      P[1].rotation.y = -Math.PI / 2;
      _sarAnim(P[1], 'rappelling', waktu);
      _sarAnim(P[0], 'kemudi_perahu', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu); // operator hoist di pintu
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sar.pelampung.position.set(SAR_DANAU_KORBAN.x + 0.45, Math.max(SAR_MUKA_AIR + 0.28, tanduY - 0.7), SAR_DANAU_KORBAN.z);
      _sar.pelampung.rotation.x = Math.PI / 2;
      if (p >= 1) _sarFase(misi, 'kait_korban', '🛟 Penyelamat mengait korban ke tandu basket hoist');
    } else if (misi.fase === 'kait_korban') {
      _sarRiakAir(SAR_DANAU_KORBAN.x, SAR_DANAU_KORBAN.z, 1.1, waktu);
      P[1].position.set(SAR_DANAU_KORBAN.x + 0.85, SAR_MUKA_AIR + 0.30, SAR_DANAU_KORBAN.z);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu + 0.4);
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      const p = Math.min(1, t / 4);
      _sar.korban.position.set(SAR_DANAU_KORBAN.x, SAR_MUKA_AIR + 0.35 + p * 0.55, SAR_DANAU_KORBAN.z);
      if (p >= 1) {
        _sar.pelampung.visible = false;
        _sarFase(misi, 'hoist_naik', '🪢 Korban & penyelamat diangkat hoist ke kabin helikopter');
      }
    } else if (misi.fase === 'hoist_naik') {
      const p = Math.max(0, 1 - t / 8);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarRiakAir(SAR_DANAU_KORBAN.x, SAR_DANAU_KORBAN.z, 0.7 + p * 0.5, waktu);
      const tanduY = heli.position.y + 3.36 - (0.55 + p * 6.95);
      _sar.korban.position.set(SAR_DANAU_KORBAN.x, tanduY - 0.15, SAR_DANAU_KORBAN.z);
      _sar.korban.rotation.y = heli.rotation.y;
      P[1].position.set(SAR_DANAU_KORBAN.x + 0.85, tanduY - 0.35, SAR_DANAU_KORBAN.z);
      P[1].rotation.y = -Math.PI / 2;
      _sarAnim(P[1], 'rappelling', waktu);
      _sarAnim(P[0], 'kemudi_perahu', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p <= 0) {
        _sarSembunyiPeralatan();
        _sarMulaiAntarRS(misi, 'heli', '✅ Penyelamatan helikopter & antar RS selesai — siaga kembali');
      }
    }
  }

  else if (misi.jenis === 'tenggelam') {
    // ---- Varian A: Mobil SAR menarik trailer perahu, launching di danau ----
    _sarAnim(_sar.korban, ['pertolongan', 'naik_trailer', 'tarik_pulang'].includes(misi.fase) ? 'terkapar_tandu' : 'korban_tenggelam', waktu);
    if (misi.fase === 'berangkat') {
      // Tim lari ke Mobil SAR; mobil mundur sejajar di depan trailer untuk mengait
      const naik = _sarFormasi(_sar.mobilSar.position.x + 2.4, _sar.mobilSar.position.z, 6.5, dt, 'lari', waktu);
      if (naik) {
        misi.perahuDiTrailer = true;
        _sarAturStrobo(true);
        _sarFase(misi, 'kait_trailer', '🛻 Mobil SAR mengait trailer perahu, strobo menyala');
      }
    } else if (misi.fase === 'kait_trailer') {
      // Mobil bergerak ke titik hitch di depan coupler trailer, tim memandu
      const hitchX = _sar.trailerSar.position.x;
      const hitchZ = _sar.trailerSar.position.z + 7.65;
      const sampai = _sarGerak(_sar.mobilSar, hitchX, hitchZ, 5.5, dt, 'tanah');
      _sar.mobilSar.rotation.y += (0 - _sar.mobilSar.rotation.y) * Math.min(1, dt * 2);
      _sarPutarRodaMobilTrailer(3, dt);
      _sarFormasi(_sar.trailerSar.position.x + 2.6, _sar.trailerSar.position.z + 3.4, 4.2, dt, 'lari', waktu);
      _sarAnim(P[1], 'briefing_sar', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu);
      if (sampai && t > 4) {
        misi.indeksRute = 0;
        _sarFase(misi, 'tarik_ke_danau', '🛻 Mobil SAR menarik trailer perahu menuju tepi Danau');
      }
    } else if (misi.fase === 'tarik_ke_danau') {
      if (_sarKendaraiRute(misi, _sarRuteGraf('titik_trailer', 'launching', 'darat'), 27, dt, waktu, true)) {
        _sarFase(misi, 'mundur_ramp', '🛻 Trailer dimundurkan ke ramp, buritan perahu masuk air');
      }
    } else if (misi.fase === 'mundur_ramp') {
      // Rig mundur perlahan ke pose ramp akhir: Mobil SAR BERHENTI DI RAMP
      // KERING (pusat -180,35/177, tanah ±-0,2, muka air -1,2), hanya
      // buritan trailer/perahu yang masuk air dangkal. Mobil tidak pernah
      // melewati titik kering itu; trailer/perahu sejajar satu sumbu.
      if (!misi.rsDari) misi.rsDari = {
        tx: _sar.trailerSar.position.x, ty: _sar.trailerSar.position.y, tz: _sar.trailerSar.position.z,
        mx: _sar.mobilSar.position.x, mz: _sar.mobilSar.position.z,
        ry: _sar.trailerSar.rotation.y
      };
      const pMentah = Math.min(1, t / 8);
      const p = pMentah * pMentah * (3 - 2 * pMentah); // halus di awal/akhir
      let bedaRy = SAR_RAMP_RY - misi.rsDari.ry;
      while (bedaRy > Math.PI) bedaRy -= Math.PI * 2;
      while (bedaRy < -Math.PI) bedaRy += Math.PI * 2;
      const ry = misi.rsDari.ry + bedaRy * p;
      const tx = misi.rsDari.tx + (SAR_DANAU_RAMP.x - misi.rsDari.tx) * p;
      const tz = misi.rsDari.tz + (SAR_DANAU_RAMP.z - misi.rsDari.tz) * p;
      const ty = misi.rsDari.ty + (SAR_RAMP_TRAILER_Y - misi.rsDari.ty) * p;
      _sar.trailerSar.position.set(tx, ty, tz);
      _sar.trailerSar.rotation.set(SAR_RAMP_PITCH * p, ry, 0);
      const mx = misi.rsDari.mx + (SAR_RAMP_MOBIL.x - misi.rsDari.mx) * p;
      const mz = misi.rsDari.mz + (SAR_RAMP_MOBIL.z - misi.rsDari.mz) * p;
      _sar.mobilSar.position.set(mx, _sarTanah(mx, mz), mz);
      _sar.mobilSar.rotation.set(0, ry, 0);
      _sarPutarRodaMobilTrailer(-2.2, dt);
      // Perahu tepat di tengah bunk trailer, sejajar sumbu trailer
      _sar.perahu.position.set(tx, ty + 0.52, tz);
      _sar.perahu.rotation.set(SAR_RAMP_PITCH * p, ry, 0);
      // Dua personel memandu di tepi kering, dua di mobil
      _sarGerak(P[1], SAR_DANAU_TEPI.x + 1.5, SAR_DANAU_TEPI.z + 1.5, 4.4, dt);
      _sarGerak(P[2], SAR_DANAU_TEPI.x - 1.5, SAR_DANAU_TEPI.z + 2.5, 4.4, dt);
      _sarAnim(P[1], 'briefing_sar', waktu);
      _sarAnim(P[2], 'lambai', waktu);
      const dudukM = _sarLokal(_sar.mobilSar, 0.52, 0.55, 0.72);
      P[0].position.set(dudukM.x, dudukM.y, dudukM.z); P[0].rotation.y = _sar.mobilSar.rotation.y;
      _sarAnim(P[0], 'kemudi_perahu', waktu);
      const dudukM3 = _sarLokal(_sar.mobilSar, -0.52, 0.55, 0.72);
      P[3].position.set(dudukM3.x, dudukM3.y, dudukM3.z); P[3].rotation.y = _sar.mobilSar.rotation.y;
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      if (pMentah >= 1) {
        // Kunci pose akhir persis agar tidak ada sisa geser/melanyang
        _sar.trailerSar.position.set(SAR_DANAU_RAMP.x, SAR_RAMP_TRAILER_Y, SAR_DANAU_RAMP.z);
        _sar.trailerSar.rotation.set(SAR_RAMP_PITCH, SAR_RAMP_RY, 0);
        _sar.mobilSar.position.set(SAR_RAMP_MOBIL.x, _sarTanah(SAR_RAMP_MOBIL.x, SAR_RAMP_MOBIL.z), SAR_RAMP_MOBIL.z);
        _sar.mobilSar.rotation.set(0, SAR_RAMP_RY, 0);
        _sar.perahu.position.set(SAR_DANAU_RAMP.x, SAR_RAMP_TRAILER_Y + 0.52, SAR_DANAU_RAMP.z);
        _sar.perahu.rotation.set(SAR_RAMP_PITCH, SAR_RAMP_RY, 0);
        misi.rsDari = null;
        misi.perahuDiTrailer = false;
        _sarFase(misi, 'luncur_perahu', '🚤 Perahu diluncurkan (launching) dari trailer ke air');
      }
    } else if (misi.fase === 'luncur_perahu') {
      // Perahu meluncur mundur lepas dari bunk trailer, mengapung, tim naik
      if (!misi.rsDari) misi.rsDari = { x: _sar.perahu.position.x, y: _sar.perahu.position.y, z: _sar.perahu.position.z, ry: _sar.perahu.rotation.y };
      const p = Math.min(1, t / 6);
      const mundur = p * 8.5;
      _sar.perahu.position.set(
        misi.rsDari.x - Math.sin(misi.rsDari.ry) * mundur,
        misi.rsDari.y + (SAR_MUKA_AIR + 0.35 - misi.rsDari.y) * p + Math.sin(p * Math.PI) * 0.12,
        misi.rsDari.z - Math.cos(misi.rsDari.ry) * mundur);
      _sar.perahu.rotation.set(-0.10 * (1 - p) + Math.sin(waktu * 2.2) * 0.02 * p, misi.rsDari.ry, Math.sin(waktu * 1.8) * 0.025 * p);
      _sarRiakAir(_sar.perahu.position.x, _sar.perahu.position.z, 0.45 + p * 0.6, waktu);
      _sarFormasi(SAR_DANAU_TEPI.x, SAR_DANAU_TEPI.z + 2.2, 4.4, dt, 'lari', waktu);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[2], 'briefing_sar', waktu);
      if (p >= 1) {
        misi.rsDari = null;
        _sarAturStrobo(true); // strobo perahu menyala di air
        _sarFase(misi, 'ke_korban', '🚤 Perahu SAR meluncur mendekati korban tenggelam');
      }
    } else if (misi.fase === 'ke_korban') {
      const sampai = _sarPerahuRute(misi, 'ramp_air', 'dekat_korban', 7.5, dt, waktu);
      _sarPersonelDiPerahu(waktu, false);
      if (sampai) {
        _sar.pelampung.visible = true;
        _sar.tali.visible = true;
        _sarFase(misi, 'berenang', '🏊 Penyelamat berenang membawa pelampung cincin & tali');
      }
    } else if (misi.fase === 'berenang') {
      const sampai = _sarGerak(P[1], SAR_DANAU_KORBAN.x + 0.9, SAR_DANAU_KORBAN.z, 2.6, dt, SAR_MUKA_AIR + 0.30);
      _sarAnim(P[1], 'berenang', waktu);
      _sarAnim(P[0], 'kemudi_perahu', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu);
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      _sar.pelampung.position.set(
        (P[1].position.x + _sar.korban.position.x) / 2, SAR_MUKA_AIR + 0.28,
        (P[1].position.z + _sar.korban.position.z) / 2);
      _sar.pelampung.rotation.x = Math.PI / 2;
      const pos = _sar.tali.geometry.attributes.position;
      pos.setXYZ(0, _sar.perahu.position.x, _sar.perahu.position.y + 0.9, _sar.perahu.position.z);
      pos.setXYZ(1, _sar.korban.position.x, SAR_MUKA_AIR + 0.55, _sar.korban.position.z);
      pos.needsUpdate = true;
      if (sampai && t > 3.5) _sarFase(misi, 'angkat', '🛟 Korban diangkat ke perahu SAR');
    } else if (misi.fase === 'angkat') {
      const p = Math.min(1, t / 4);
      _sar.korban.position.set(
        SAR_DANAU_KORBAN.x + (_sar.perahu.position.x - SAR_DANAU_KORBAN.x) * p,
        SAR_MUKA_AIR + 0.35 + p * 0.85,
        SAR_DANAU_KORBAN.z + (_sar.perahu.position.z - SAR_DANAU_KORBAN.z) * p);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu + 0.5);
      _sarAnim(P[0], 'kemudi_perahu', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p >= 1) {
        _sar.pelampung.visible = false; _sar.tali.visible = false;
        _sarFase(misi, 'ke_tepi', '🚤 Korban dibawa perahu kembali ke ramp tepi danau');
      }
    } else if (misi.fase === 'ke_tepi') {
      const sampai = _sarPerahuRute(misi, 'dekat_korban', 'ramp_air', 7.5, dt, waktu);
      _sar.korban.position.set(_sar.perahu.position.x, _sar.perahu.position.y + 0.85, _sar.perahu.position.z);
      _sarPersonelDiPerahu(waktu, true);
      if (sampai) _sarFase(misi, 'pertolongan', '⛑️ Pertolongan pertama korban di tepi danau');
    } else if (misi.fase === 'pertolongan') {
      _sar.korban.position.set(SAR_DANAU_TEPI.x + 2.2, _sarTanah(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z) + 0.55, SAR_DANAU_TEPI.z);
      _sar.tandu.position.set(SAR_DANAU_TEPI.x + 2.2, _sarTanah(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z), SAR_DANAU_TEPI.z);
      _sarFormasi(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z + 1.6, 3.4, dt, 'jalan', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sarAnim(P[0], 'lapor_radio_ht', waktu);
      if (t > 7) {
        misi.rsDari = null;
        _sarFase(misi, 'naik_trailer', '🛻 Perahu dinaikkan kembali ke trailer dengan winch');
      }
    } else if (misi.fase === 'naik_trailer') {
      // Winch menarik perahu naik ke bunk trailer SEJAJAR sumbu trailer:
      // tahap 1 perahu disejajarkan di belakang buritan trailer (haluan
      // menyentuh bunk), tahap 2 ditarik lurus ke tengah trailer sampai
      // tepat di atas bunk, tidak melayang/terpisah. Korban di tandu tepi.
      if (!misi.rsDari) misi.rsDari = { x: _sar.perahu.position.x, y: _sar.perahu.position.y, z: _sar.perahu.position.z, ry: _sar.perahu.rotation.y };
      const p = Math.min(1, t / 8);
      // Titik sejajar di belakang buritan: pusat trailer - 5,5 m ke barat
      const sejajar = { x: SAR_DANAU_RAMP.x - 5.5, y: SAR_MUKA_AIR + 0.35, z: SAR_DANAU_RAMP.z };
      const akhir = { x: SAR_DANAU_RAMP.x, y: SAR_RAMP_TRAILER_Y + 0.52, z: SAR_DANAU_RAMP.z };
      let bedaRy = SAR_RAMP_RY - misi.rsDari.ry;
      while (bedaRy > Math.PI) bedaRy -= Math.PI * 2;
      while (bedaRy < -Math.PI) bedaRy += Math.PI * 2;
      if (p < 0.35) {
        const q = p / 0.35, qs = q * q * (3 - 2 * q);
        _sar.perahu.position.set(
          misi.rsDari.x + (sejajar.x - misi.rsDari.x) * qs,
          misi.rsDari.y + (sejajar.y - misi.rsDari.y) * qs,
          misi.rsDari.z + (sejajar.z - misi.rsDari.z) * qs);
        _sar.perahu.rotation.set(Math.sin(waktu * 2.0) * 0.015, misi.rsDari.ry + bedaRy * qs, Math.sin(waktu * 1.8) * 0.02);
      } else {
        const q = (p - 0.35) / 0.65, qs = q * q * (3 - 2 * q);
        _sar.perahu.position.set(
          sejajar.x + (akhir.x - sejajar.x) * qs,
          sejajar.y + (akhir.y - sejajar.y) * qs,
          sejajar.z);
        _sar.perahu.rotation.set(SAR_RAMP_PITCH * qs, SAR_RAMP_RY, 0);
      }
      _sarRiakAir(_sar.perahu.position.x, _sar.perahu.position.z, (1 - p) * 0.8, waktu);
      _sarFormasi(SAR_DANAU_TEPI.x + 1, SAR_DANAU_TEPI.z + 2.4, 4.2, dt, 'lari', waktu);
      _sarAnim(P[1], 'angkat_korban_air', waktu); // mengoperasikan winch
      _sarAnim(P[2], 'briefing_sar', waktu);      // memandu haluan
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p >= 1) {
        // Kunci tepat di tengah bunk trailer, sejajar, menempel
        _sar.perahu.position.set(akhir.x, akhir.y, akhir.z);
        _sar.perahu.rotation.set(SAR_RAMP_PITCH, SAR_RAMP_RY, 0);
        _sar.trailerSar.position.set(SAR_DANAU_RAMP.x, SAR_RAMP_TRAILER_Y, SAR_DANAU_RAMP.z);
        _sar.trailerSar.rotation.set(SAR_RAMP_PITCH, SAR_RAMP_RY, 0);
        misi.rsDari = null;
        misi.perahuDiTrailer = true;
        _sarFase(misi, 'muat_korban_mobil', '🛏️ Korban dinaikkan tandu ke Mobil SAR untuk diantar ke RS');
      }
    } else if (misi.fase === 'muat_korban_mobil') {
      // Tandu korban digotong dari tepi danau ke bak Mobil SAR
      if (!misi.rsDari) misi.rsDari = { x: _sar.tandu.position.x, y: _sar.tandu.position.y, z: _sar.tandu.position.z };
      const tujuan = _sarLokal(_sar.mobilSar, 0, 0.50, -1.55);
      const p = Math.min(1, t / 6);
      _sar.tandu.position.set(
        misi.rsDari.x + (tujuan.x - misi.rsDari.x) * p,
        misi.rsDari.y + (tujuan.y - misi.rsDari.y) * p + Math.sin(p * Math.PI) * 0.25,
        misi.rsDari.z + (tujuan.z - misi.rsDari.z) * p);
      _sar.korban.position.set(_sar.tandu.position.x, _sar.tandu.position.y + 0.60, _sar.tandu.position.z);
      _sarFormasi(_sar.tandu.position.x, _sar.tandu.position.z + 1.4, 4.6, dt, 'lari', waktu);
      _sarAnim(P[0], 'gotong_tandu', waktu);
      _sarAnim(P[1], 'gotong_tandu', waktu + 0.4);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p >= 1) {
        misi.rsDari = null;
        _sarMulaiAntarRS(misi, 'mobil', '✅ Penyelamatan trailer perahu & antar RS selesai — siaga kembali');
      }
    } else if (misi.fase === 'lepas_trailer') {
      // Trailer sudah kembali di titik posko; lepas coupler, mobil ke bay siaga
      _sarFormasi(_sar.trailerSar.position.x + 2.6, _sar.trailerSar.position.z + 3.4, 4.2, dt, 'lari', waktu);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[2], 'briefing_sar', waktu);
      if (t > 3.5) {
        const sampai = _sarGerak(_sar.mobilSar, _sar.posMobilAwal.x, _sar.posMobilAwal.z, 6, dt, 'tanah');
        _sarPutarRodaMobilTrailer(4, dt);
        if (sampai) _sarSelesaiMisi(misi.teksSelesaiRS);
      }
    }
  }

  else if (misi.jenis === 'orang_hilang') {
    _sarAnim(_sar.korban, misi.fase === 'evakuasi' || misi.fase === 'kembali' ? 'terkapar_tandu' : 'lambai', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarNaikMobil(misi, SAR_GUNUNG_DASAR.x, SAR_GUNUNG_DASAR.z, 26, dt, waktu)) {
        _sarAturStrobo(false);
        // Parkir DATAR di area parkir gerbang pendakian: bodi level, tidak miring di lereng
        _sar.mobilSar.position.set(SAR_GUNUNG_DASAR.x, _sarTanah(SAR_GUNUNG_DASAR.x, SAR_GUNUNG_DASAR.z), SAR_GUNUNG_DASAR.z);
        _sar.mobilSar.rotation.x = 0; _sar.mobilSar.rotation.z = 0;
        misi.langkah = 0;
        _sarFase(misi, 'menyisir', '🔦 Tim pencari menyusuri jalur pendakian gerbang → Pos 1 → Pos 2 → Pos 3 dengan senter & anjing pelacak');
      }
    } else if (misi.fase === 'menyisir') {
      // Menyisir mengikuti jalur pendakian berpenanda (gerbang -> Pos 1-3)
      // lalu menyimpang ke titik korban sebenarnya
      const tkSisir = _sarTitikKorbanGunung(misi);
      // Semua titik switchback jalur fisik gerbang..Pos 3, baru ke korban;
      // garis lurus antar-pos memotong aliran air terjun yang curam.
      const titikSisir = [...SAR_SETAPAK_KE_GERBANG, ..._sarTitikJalurPendakian(), [tkSisir.x + 3, tkSisir.z + 2]]; // dari parkir mobil menyusuri setapak lalu jalur pendakian
      const [tx, tz] = titikSisir[Math.min(misi.langkah, titikSisir.length - 1)];
      const sampai = _sarFormasi(tx, tz, 4.6, dt, 'menyisir_senter', waktu);
      // Kerucut senter mengikuti arah hadap tiga penyisir
      for (let i = 0; i < 3; i++) {
        const ak = P[i], k = _sar.kerucutSenter[i];
        k.visible = true;
        const ry = ak.rotation.y + Math.sin(waktu * 1.15 + i) * 0.35;
        k.position.set(ak.position.x + Math.sin(ry) * 3.6, ak.position.y + 1.15, ak.position.z + Math.cos(ry) * 3.6);
        k.rotation.set(Math.PI / 2 + 0.18, 0, 0);
        k.rotation.y = ry;
        k.rotateX(Math.PI / 2);
      }
      _sar.lampuSenter.intensity = 2.4;
      _sar.lampuSenter.position.set(P[0].position.x, P[0].position.y + 1.6, P[0].position.z);
      if (sampai) {
        misi.langkah++;
        if (misi.langkah >= titikSisir.length) {
          _sarSembunyiPeralatan();
          _sarFase(misi, 'ditemukan', '🎉 Pendaki ditemukan! Pertolongan pertama & tandu disiapkan');
        }
      }
    } else if (misi.fase === 'ditemukan') {
      const tkDitemukan = _sarTitikKorbanGunung(misi);
      _sarFormasi(tkDitemukan.x + 1.6, tkDitemukan.z + 1.6, 3.2, dt, 'jalan', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sarAnim(P[0], 'lapor_radio_ht', waktu);
      _sar.tandu.position.set(tkDitemukan.x, _sarTanah(tkDitemukan.x, tkDitemukan.z), tkDitemukan.z);
      if (t > 6) _sarFase(misi, 'evakuasi', '🛏️ Evakuasi tandu menuruni gunung');
    } else if (misi.fase === 'evakuasi') {
      // Evakuasi tandu TURUN membalik jalur pendakian fisik Pos 3 -> Pos 2 ->
      // Pos 1 -> gerbang -> area parkir datar tempat Mobil SAR menunggu.
      // Garis lurus ke kaki gunung menyusuri aliran air terjun yang curam.
      if (!misi.ruteEvakuasi) {
        misi.ruteEvakuasi = [..._sarTitikJalurPendakian()].reverse();
        misi.ruteEvakuasi.push(...[...SAR_SETAPAK_KE_GERBANG].reverse());
        misi.ruteEvakuasi.push([SAR_GUNUNG_DASAR.x, SAR_GUNUNG_DASAR.z]); // tandu turun ke mobil di titik setapak
        misi.langkahEvakuasi = 0;
      }
      const [txE, tzE] = misi.ruteEvakuasi[Math.min(misi.langkahEvakuasi, misi.ruteEvakuasi.length - 1)];
      const sampaiA = _sarGerak(P[0], txE - 0.9, tzE, 4.2, dt);
      const sampaiB = _sarGerak(P[1], txE + 0.9, tzE - 1.8, 4.2, dt);
      _sarGerak(P[2], txE + 2.4, tzE + 1.2, 4.6, dt);
      _sarGerak(P[3], txE - 2.4, tzE + 1.2, 4.6, dt);
      _sarAnim(P[0], 'gotong_tandu', waktu);
      _sarAnim(P[1], 'gotong_tandu', waktu + 0.4);
      _sarAnim(P[2], 'menyisir_senter', waktu);
      _sarAnim(P[3], 'jalan', waktu);
      _sarTanduIkutPemimpin();
      _sarKorbanDiTandu();
      // Mobil tetap parkir datar & level selama evakuasi
      _sar.mobilSar.rotation.x = 0; _sar.mobilSar.rotation.z = 0;
      if (sampaiA && sampaiB) {
        misi.langkahEvakuasi++;
        if (misi.langkahEvakuasi >= misi.ruteEvakuasi.length) {
          misi.ruteEvakuasi = null;
          _sarMulaiAntarRS(misi, 'mobil', '✅ Pencarian gunung & antar RS selesai — siaga kembali', true);
        }
      }
    }
  }

  else if (misi.jenis === 'evakuasi_udara') {
    const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
    const hoverY = _sarTanah(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z) + 6.5; // tandu hoist mencapai korban
    _sarAnim(_sar.korban, misi.fase === 'hoist_naik' ? 'terkapar_tandu' : 'lambai', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(heli.position.x + 3, heli.position.z, 6.5, dt, 'lari', waktu)) {
        if (kdH.aturSearchlight) kdH.aturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        _sarFase(misi, 'terbang', '🚁 Helikopter SAR lepas landas menuju gunung');
      }
    } else if (misi.fase === 'terbang') {
      const sampaiKoridor = _sarTerbangRute(misi, 'helipad_posko', 'hover_gunung', 36, dt, waktu);
      if (sampaiKoridor) {
        heli.position.y += (hoverY - heli.position.y) * Math.min(1, dt * 0.6);
        const sampai = _sarGerak(heli, SAR_GUNUNG_KORBAN.x + 2, SAR_GUNUNG_KORBAN.z, 12, dt, heli.position.y);
        _sarPersonelDiHeli(waktu, true);
        if (sampai && Math.abs(heli.position.y - hoverY) < 1.5) {
          _sarSembunyiJalur(misi);
          _sarFase(misi, 'hoist_turun', '🪢 Tandu hoist diturunkan ke korban');
        }
      }
    } else if (misi.fase === 'hoist_turun') {
      const p = Math.min(1, t / 7);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      if (p >= 1) _sarFase(misi, 'hoist_naik', '🪢 Korban diangkat dengan hoist ke helikopter');
    } else if (misi.fase === 'hoist_naik') {
      const p = Math.max(0, 1 - t / 7);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sar.korban.position.set(heli.position.x + 2.4, heli.position.y + 3.2 - p * 7.5, heli.position.z);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p <= 0) {
        if (kdH.aturSearchlight) kdH.aturSearchlight(false);
        _sarMulaiAntarRS(misi, 'heli', '✅ Evakuasi udara & antar RS selesai — siaga kembali');
      }
    }
  }


  else if (SAR_TUGAS_UDARA_RUTIN.includes(misi.jenis)) {
    // ---- Tugas udara rutin: helikopter tidak menganggur di antara misi besar ----
    const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
    const LEG = {
      patroli_udara: [
        ['helipad_posko', 'hover_danau', '🔦 Patroli udara: menyisir permukaan Danau dengan searchlight'],
        ['hover_danau', 'hover_gunung', '🔦 Patroli udara: memeriksa lereng Gunung'],
        ['hover_gunung', 'koridor_kota', '🔦 Patroli udara: melintas di atas Kota'],
        ['koridor_kota', 'helipad_posko', '🚁 Patroli udara selesai — kembali ke helipad posko']
      ],
      pantau_lalu_lintas: [
        ['helipad_posko', 'hover_pasar', '🚦 Pemantauan lalu lintas: hover di atas Pasar'],
        ['hover_pasar', 'koridor_kota', '🚦 Pemantauan lalu lintas: Jl. Raya Utama & tengah kota'],
        ['koridor_kota', 'helipad_posko', '🚁 Pemantauan lalu lintas selesai — kembali ke posko']
      ],
      antar_peralatan: [
        ['helipad_posko', 'helipad_rs', '📦 Antar peralatan medis ke helipad Rumah Sakit'],
        ['helipad_rs', 'koridor_bandara', '📦 Antar peralatan SAR ke Bandara'],
        ['koridor_bandara', 'helipad_posko', '🚁 Antar peralatan selesai — kembali ke posko']
      ],
      latihan_hoist: [
        ['helipad_posko', 'koridor_rs', '🪢 Operator Hoist: latihan hoist di atas apron, Pilot hover stabil'],
        ['koridor_rs', 'helipad_posko', '🚁 Latihan hoist selesai — kembali ke helipad']
      ],
      evakuasi_medis_udara: [
        ['helipad_posko', 'helipad_rs', '🚑 Pilot & Paramedis Udara menjemput pasien di helipad RS'],
        ['helipad_rs', 'koridor_bandara', '🚑 Pasien diterbangkan, Paramedis Udara memantau kondisi'],
        ['koridor_bandara', 'helipad_posko', '🚁 Evakuasi medis udara selesai — kembali ke posko']
      ],
      pencarian_udara: [
        ['helipad_posko', 'hover_danau', '🔦 Pencarian udara: Penyelamat Udara menyisir Danau dengan searchlight'],
        ['hover_danau', 'hover_gunung', '🔦 Pencarian udara: menyisir lereng Gunung, Operator Hoist siaga'],
        ['hover_gunung', 'helipad_posko', '🚁 Pencarian udara selesai, area dinyatakan bersih — kembali']
      ],
      siram_api: [
        ['helipad_posko', 'hover_danau', '🪣 Pilot mengambil air bucket di Danau'],
        ['hover_danau', 'hover_gunung', '🔥 Bucket penuh — menuju titik api lereng Gunung'],
        ['hover_gunung', 'helipad_posko', '🚁 Titik api padam — kembali ke posko']
      ],
      angkut_logistik_gunung: [
        ['helipad_posko', 'hover_gunung', '📦 Angkut logistik ke pos Gunung, Operator Hoist siaga'],
        ['hover_gunung', 'helipad_posko', '🚁 Logistik terkirim — kembali ke posko']
      ]
    }[misi.jenis];
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(heli.position.x + 3, heli.position.z, 6.5, dt, 'lari', waktu)) {
        if (kdH.aturSearchlight) kdH.aturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        misi.langkah = 0;
        _sarFase(misi, 'terbang', LEG[0][2] + ' • Kru: ' + SAR_ROLE_HELI.join(', ') + '; ' + SAR_ROLE_MEKANIK + ' siaga di helipad');
      }
    } else if (misi.fase === 'terbang') {
      const leg = LEG[Math.min(misi.langkah, LEG.length - 1)];
      if (_sarTerbangRute(misi, leg[0], leg[1], 34, dt, waktu)) {
        misi.langkah++;
        misi.ruteSelesai = {};
        if ((misi.jenis === 'latihan_hoist' && misi.langkah === 1) ||
            (misi.jenis === 'siram_api' && misi.langkah <= 2)) {
          _sarFase(misi, 'hoist_latihan', misi.jenis === 'siram_api'
            ? (misi.langkah === 1 ? '🪣 Bucket diturunkan mengambil air Danau' : '💧 Operator Hoist melepas air bucket ke titik api')
            : '🪢 Latihan hoist: tandu basket diturunkan & diangkat');
        } else if ((misi.jenis === 'antar_peralatan' && misi.langkah <= 2) ||
            (misi.jenis === 'evakuasi_medis_udara' && misi.langkah <= 2) ||
            (misi.jenis === 'angkut_logistik_gunung' && misi.langkah === 1)) {
          _sarFase(misi, 'bongkar', misi.jenis === 'angkut_logistik_gunung'
            ? '📦 Operator Hoist menurunkan logistik di pos Gunung'
            : misi.jenis === 'evakuasi_medis_udara'
              ? (misi.langkah === 1 ? '🚑 Pasien dinaikkan, Paramedis Udara mendampingi' : '🚑 Pasien diserahterimakan untuk rujukan')
              : (misi.langkah === 1 ? '📦 Menurunkan peralatan medis di helipad RS' : '📦 Menurunkan peralatan SAR di Bandara'));
        } else if (misi.langkah >= LEG.length) {
          _sarFase(misi, 'mendarat', '🚁 Helikopter SAR mendarat di helipad posko');
        } else {
          _sarHud(LEG[misi.langkah][2]);
        }
      }
    } else if (misi.fase === 'hoist_latihan') {
      // Hover: tandu basket hoist turun lalu naik lagi, penyelamat mengawasi
      const yHoist = misi.jenis === 'siram_api' ? (misi.langkah === 1 ? 10 : 32) : 16;
      heli.position.y += (yHoist - heli.position.y) * Math.min(1, dt * 0.6);
      _sarPersonelDiHeli(waktu, false);
      const p = t < 6 ? Math.min(1, t / 6) : Math.max(0, 1 - (t - 6) / 6);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      if (t >= 12) { if (kdH.aturHoist) kdH.aturHoist(0); _sarFase(misi, 'terbang', LEG[1][2]); }
    } else if (misi.fase === 'bongkar') {
      const yBongkar = misi.jenis === 'angkut_logistik_gunung' ? 28 : (misi.langkah === 1 ? 3.2 : 4.2);
      heli.position.y += (yBongkar - heli.position.y) * Math.min(1, dt * 0.7);
      _sarPersonelDiHeli(waktu, false);
      _sarAnim(P[2], 'angkat_pasien', Math.min(1, t / 4));
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      if (t > 6) _sarFase(misi, 'terbang', LEG[Math.min(misi.langkah, LEG.length - 1)][2]);
    } else if (misi.fase === 'mendarat') {
      heli.position.y += (_sar.posHeliAwal.y - heli.position.y) * Math.min(1, dt * 0.8);
      heli.position.x += (_sar.posHeliAwal.x - heli.position.x) * Math.min(1, dt * 0.8);
      heli.position.z += (_sar.posHeliAwal.z - heli.position.z) * Math.min(1, dt * 0.8);
      _sarPersonelDiHeli(waktu, false);
      if (Math.abs(heli.position.y - _sar.posHeliAwal.y) < 0.18) {
        heli.rotation.y = _sar.posHeliAwal.ry;
        if (kdH.aturSearchlight) kdH.aturSearchlight(false);
        _sarFase(misi, 'isi_bahan_bakar', '⛽ Isi bahan bakar & perawatan singkat helikopter SAR');
      }
    } else if (misi.fase === 'isi_bahan_bakar') {
      // Parkir hanya sebentar: kru cek rotor/mesin, lalu siap tugas berikutnya
      _sarFormasi(heli.position.x + 3.4, heli.position.z + 1, 4.4, dt, 'jalan', waktu);
      _sarAnim(P[1], 'briefing_sar', waktu);
      _sarAnim(P[2], 'pantau_sar', waktu + 1);
      if (t > 7) _sarSelesaiMisi('✅ Tugas udara rutin selesai — helikopter siap tugas berikutnya');
    }
  }

  else if (misi.jenis === 'evakuasi_kecelakaan') {
    _sarAnim(_sar.korban, misi.fase === 'berangkat' ? 'terkapar_pingsan' : 'terkapar_tandu', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarNaikMobil(misi, SAR_TITIK_KECELAKAAN.x + 4, SAR_TITIK_KECELAKAAN.z + 2, 24, dt, waktu)) { _sarAturStrobo(false);
        _sar.tandu.position.set(SAR_TITIK_KECELAKAAN.x, _sarTanah(SAR_TITIK_KECELAKAAN.x, SAR_TITIK_KECELAKAAN.z), SAR_TITIK_KECELAKAAN.z);
        _sarFase(misi, 'angkat', '⛑️ Korban kecelakaan diangkat ke tandu');
      }
    } else if (misi.fase === 'angkat') {
      _sarAnim(P[0], 'angkat_pasien', Math.min(1, t / 4));
      _sarAnim(P[1], 'angkat_pasien', Math.min(1, t / 4));
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sarAnim(P[2], 'lapor_radio_ht', waktu);
      if (t > 4.5) _sarFase(misi, 'gotong', '🛏️ Tandu digotong ke Mobil SAR untuk diantar ke RS');
    } else if (misi.fase === 'gotong') {
      const sisiMobil = _sarLokal(_sar.mobilSar, 2.6, 0, -1.2);
      const sampaiA = _sarGerak(P[0], sisiMobil.x - 0.9, sisiMobil.z, 4.4, dt);
      const sampaiB = _sarGerak(P[1], sisiMobil.x + 0.9, sisiMobil.z - 1.8, 4.4, dt);
      _sarGerak(P[2], sisiMobil.x + 2.6, sisiMobil.z + 1.2, 4.8, dt);
      _sarGerak(P[3], sisiMobil.x - 2.6, sisiMobil.z + 1.2, 4.8, dt);
      _sarAnim(P[0], 'gotong_tandu', waktu);
      _sarAnim(P[1], 'gotong_tandu', waktu + 0.4);
      _sarAnim(P[2], 'jalan', waktu);
      _sarAnim(P[3], 'jalan', waktu + 0.5);
      _sarTanduIkutPemimpin();
      _sarKorbanDiTandu();
      if (sampaiA && sampaiB) {
        _sarMulaiAntarRS(misi, 'mobil', '✅ Evakuasi kecelakaan & antar RS selesai — siaga kembali', true);
      }
    }
  }

  _sarAnjingIkutTim(dt, waktu);
  _sarEfekKendaraan(dt, waktu);
  return { status: misi.jenis, fase: misi.fase, varian: misi.varian || null, totalMisi: _sar.totalMisi };
}
