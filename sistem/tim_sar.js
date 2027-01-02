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
// Ruang pemeriksaan IGD di sayap kiri RS: ranjang pasien & monitor EKG/infus
// (bangunan/rumah_sakit.js lokal -11,-2.8 / -11,-4.6 dari pusat 150,-102).
const SAR_RS_RANJANG = { x: 139, z: -104.8 };
const SAR_RS_MONITOR = { x: 139, z: -106.6 };
const SAR_RS_JALUR_IGD = [[150, -94.5], [147, -98.5], [142.5, -101.5], [139.8, -103.6]];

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
function bersihkanTimSar() { _sar = null; if (typeof hapusNotifikasi === 'function') hapusNotifikasi('tim_sar'); }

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
// Kotak kolisi kendaraan SAR mengikuti posisi/yaw-nya (mobil & perahu satu
// kotak, heli per-bagian). Dipanggil dari _sarEfekKendaraan (semua jalur
// perbaruiTimSar) dan setelah reset posisi di _sarSelesaiMisi.
function _sarSinkronKolisiKendaraan() {
  if (!_sar || typeof sinkronKotakKendaraan !== 'function') return;
  for (const k of [_sar.mobilSar, _sar.heliSar, _sar.perahu]) {
    if (k && k.userData && k.userData.kolisi) sinkronKotakKendaraan(k);
  }
}
function _sarAnim(aktor, gerak, waktu) {
  if (!aktor) return;
  // Hand IK pegangan tugas SAR: rel tandu saat menggotong, tali hoist saat
  // rappelling/operator hoist, kemudi perahu; dilepas di gerakan lain.
  if (typeof aturTargetTangan === 'function') {
    if (gerak === 'gotong_tandu' || gerak === 'angkat_tandu' || gerak === 'angkat_pasien') {
      aturTargetTangan(aktor,
        { x: 0.34, y: 0.80, z: 0.16, bobot: 1 },
        { x: -0.34, y: 0.80, z: 0.16, bobot: 1 }, 'sar');
    } else if (gerak === 'rappelling') {
      aturTargetTangan(aktor,
        { x: 0.13, y: 1.86, z: 0.20, bobot: 1 },
        { x: -0.15, y: 1.62, z: 0.24, bobot: 1 }, 'sar');
    } else if (gerak === 'angkat_korban_air') {
      aturTargetTangan(aktor,
        { x: 0.16, y: 1.52, z: 0.36, bobot: 0.9 },
        { x: -0.16, y: 1.38, z: 0.36, bobot: 0.9 }, 'sar');
    } else if (gerak === 'kemudi_perahu' && typeof aturPeganganKemudi === 'function') {
      aturPeganganKemudi(aktor, 0, 'mobil');
    } else if (typeof lepasTargetTangan === 'function') {
      lepasTargetTangan(aktor, 'sar');
      if (gerak !== 'kemudi_perahu') lepasTargetTangan(aktor, 'kemudi');
    }
  }
  if (typeof animasikan === 'function') {
    aktor.userData._gerakAktif = gerak;
    animasikan(aktor, gerak, waktu);
  }
}

function inisialisasiTimSar(THREE, grupDunia, daftarAktor) {
  if (_sar || !THREE || !grupDunia || typeof buatKarakter !== 'function' || typeof DAFTAR_TOKOH === 'undefined') return null;
  const dtSar = DAFTAR_TOKOH.find(t => t.nama === 'Tim SAR');
  if (!dtSar) return null;
  const skala = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtSar.tinggi || 1.03) : 0.72;
  const bahan = w => buatMaterialToon(THREE, { color: w }); // anjing SAR toon seperti karakter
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
  // Registrasi kotak kolisi kendaraan SAR (sebelumnya tembus pemain/mobil):
  // mobil & perahu satu kotak, heli per-bagian. tidakKendarai = kendaraan
  // NPC misi, tidak bisa dinaiki/didorong pemain, tidak masuk daftar
  // kendaraan pemain. Sinkron posisi di _sarSinkronKolisiKendaraan.
  if (typeof daftarkanKolisiKendaraan === 'function') {
    daftarkanKolisiKendaraan(mobilSar, { tidakKendarai: true });
    daftarkanKolisiKendaraan(heliSar, { tidakKendarai: true });
    daftarkanKolisiKendaraan(perahu, { tidakKendarai: true });
  }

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

  // Selimut penghangat korban (dibungkuskan sesudah diangkat dari air) +
  // tabung oksigen & masker untuk pertolongan pertama di tepi danau/dek.
  const selimutKorban = new THREE.Group();
  kotakKe(selimutKorban, 0.92, 0.13, 1.30, 0xf97316, 0, 0, 0);       // selimut oranye
  kotakKe(selimutKorban, 0.94, 0.05, 0.22, 0xfacc15, 0, 0.05, 0.42); // strip pantul
  kotakKe(selimutKorban, 0.94, 0.05, 0.22, 0xffffff, 0, 0.05, -0.42);
  selimutKorban.visible = false;
  grupDunia.add(selimutKorban);
  const oksigenKorban = new THREE.Group();
  const tabungO2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 12), bahan(0x16a34a));
  tabungO2.position.set(0, 0.36, 0); oksigenKorban.add(tabungO2);
  kotakKe(oksigenKorban, 0.16, 0.12, 0.16, 0xd8dee4, 0, 0.78, 0);    // regulator
  kotakKe(oksigenKorban, 0.30, 0.10, 0.24, 0xbae6fd, 0.42, 0.62, 0); // masker oksigen
  oksigenKorban.visible = false;
  grupDunia.add(oksigenKorban);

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

  // Dokter (petugas 0, stetoskop di dada) & perawat (petugas 1, kantong infus)
  // untuk pemeriksaan nyata di ruang IGD, plus monitor EKG + tiang infus.
  if (petugasMedisRS[0]) {
    petugasMedisRS[0].userData.nama = 'Dokter IGD';
    const sd = petugasMedisRS[0].userData.sendi;
    if (sd && sd.badan) {
      const selang = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.028, 8, 20), bahan(0x181c22));
      selang.position.set(0, 0.34, 0.40); sd.badan.add(selang); // selang stetoskop
      const diafragma = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 14), bahan(0xd8dee4));
      diafragma.rotation.x = Math.PI / 2; diafragma.position.set(0.16, 0.10, 0.44); sd.badan.add(diafragma);
    }
  }
  if (petugasMedisRS[1]) {
    petugasMedisRS[1].userData.nama = 'Perawat IGD';
    const sp = petugasMedisRS[1].userData.sendi;
    if (sp && sp.badan) kotakKe(sp.badan, 0.16, 0.26, 0.05, 0xbae6fd, 0.34, 0.30, 0.36); // kantong infus di tangan
  }
  const grupPemeriksaanRS = new THREE.Group();
  grupPemeriksaanRS.visible = false;
  { // monitor EKG: tiang, layar gelap, garis denyut hijau menyala
    kotakKe(grupPemeriksaanRS, 0.10, 1.55, 0.10, 0x94a3b8, SAR_RS_MONITOR.x - 1.15, 0.85, SAR_RS_MONITOR.z + 0.7);
    kotakKe(grupPemeriksaanRS, 0.85, 0.62, 0.12, 0x111827, SAR_RS_MONITOR.x - 1.15, 1.78, SAR_RS_MONITOR.z + 0.7);
    kotakKe(grupPemeriksaanRS, 0.72, 0.48, 0.03, 0x052e16, SAR_RS_MONITOR.x - 1.15, 1.78, SAR_RS_MONITOR.z + 0.78);
    for (let i = 0; i < 7; i++) {
      const seg = kotakKe(grupPemeriksaanRS, 0.10, 0.035, 0.02, 0x4ade80,
        SAR_RS_MONITOR.x - 1.42 + i * 0.10, 1.78 + (i % 3 === 1 ? 0.13 : 0), SAR_RS_MONITOR.z + 0.81);
      seg.rotation.z = i % 3 === 1 ? 0.9 : (i % 3 === 2 ? -0.9 : 0);
    }
    // tiang infus + kantong + selang turun ke ranjang
    kotakKe(grupPemeriksaanRS, 0.07, 2.05, 0.07, 0xcbd5e1, SAR_RS_RANJANG.x + 1.05, 1.05, SAR_RS_RANJANG.z - 0.9);
    kotakKe(grupPemeriksaanRS, 0.34, 0.48, 0.08, 0xbae6fd, SAR_RS_RANJANG.x + 1.05, 1.86, SAR_RS_RANJANG.z - 0.9);
    kotakKe(grupPemeriksaanRS, 0.025, 1.05, 0.025, 0xe0f2fe, SAR_RS_RANJANG.x + 0.78, 1.25, SAR_RS_RANJANG.z - 0.55);
  }
  grupDunia.add(grupPemeriksaanRS);

  // Status misi SAR masuk panel notifikasi terpusat (sistem/notifikasi.js)
  const hud = null;
  if (typeof kirimNotifikasi === 'function') {
    kirimNotifikasi('tim_sar', '🛟 Tim SAR siaga di posko', { warna: '#fb923c' });
  }

  const visualJalur = (typeof buatVisualJalurSar === 'function')
    ? buatVisualJalurSar(THREE, grupDunia) : null;

  _sar = {
    THREE, grupDunia, personel, korban, anjing, kakiAnjing, perahu, posPerahuAwal, visualJalur,
    tandu, posTanduAwal, mobilSar, heliSar, posMobilAwal, posHeliAwal, trailerSar, posTrailerAwal, rodaTrailerSar, cincinRiak,
    pelampung, tali, selimutKorban, oksigenKorban, kerucutSenter, lampuSenter, taliLatihan, hud, ekorAnjing: ekor, kepalaAnjing, telingaAnjing, lututAnjing,
    posSiaga, petugasMedisRS, grupPemeriksaanRS, misi: null, terakhirJenis: null, jeda: 6, indeksJadwal: 0, totalMisi: 0, waktu: 0, varianTenggelamBerikut: 'trailer'
  };
  return _sar;
}

// Helikopter tidak menganggur: tugas udara rutin disisipkan di antara misi besar.
// Jadwal SEIMBANG: penyelamatan tenggelam di danau rutin 4x per siklus
// (varian trailer/helikopter bergantian), pencarian orang hilang 1x, sisanya
// tugas udara rutin, latihan, patroli, dan evakuasi lain bergilir.
const SAR_JADWAL = ['tenggelam', 'patroli_udara', 'orang_hilang', 'latihan_hoist',
  'tenggelam', 'patroli', 'evakuasi_udara', 'pantau_lalu_lintas',
  'tenggelam', 'latihan_tali', 'evakuasi_kecelakaan', 'pencarian_udara',
  'tenggelam', 'antar_peralatan', 'evakuasi_medis_udara', 'angkut_logistik_gunung'];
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
  orang_hilang: '🆘 LAPORAN: pendaki hilang di dataran tinggi — tim darat ke titik setapak, Helikopter SAR menyisir & hoist!',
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

function _sarHud(teks) {
  if (typeof kirimNotifikasi === 'function') {
    kirimNotifikasi('tim_sar', teks, { warna: '#fb923c' });
  }
}
// Faktor kerucut searchlight menurut terang langit: siang terang hampir
// mati (kerucut aditif terbaca oval putih besar di jalan), malam penuh.
function _sarFaktorSearchlight() {
  const fase = (_sar && _sar.waktuHari) || 'siang';
  const hujan = Boolean(_sar && _sar.cuacaHujan);
  if (hujan) return 0.65;
  if (fase === 'malam' || fase === 'dini_hari') return 1.0;
  if (fase === 'sunset' || fase === 'sunrise') return 0.75;
  if (fase === 'sore') return 0.30;
  return 0.06; // pagi/siang terang
}
function _sarAturSearchlight(nyala) {
  const kd = _sar && _sar.heliSar && _sar.heliSar.userData && _sar.heliSar.userData.kendaraan;
  if (kd && kd.aturSearchlight) kd.aturSearchlight(nyala, _sarFaktorSearchlight());
}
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
  if (_sar.selimutKorban) _sar.selimutKorban.visible = false;
  if (_sar.oksigenKorban) _sar.oksigenKorban.visible = false;
  _sar.taliLatihan.visible = false;
  for (const k of _sar.kerucutSenter) k.visible = false;
  for (const c of (_sar.cincinRiak || [])) { c.visible = false; if (c.material) c.material.opacity = 0; }
  _sar.lampuSenter.intensity = 0;
}
function _sarMulaiMisi(jenis) {
  const misi = { jenis, fase: 'berangkat', timer: 0, langkah: 0 };
  _sar.misi = misi;
  _sar.terakhirJenis = jenis;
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
      _sarHud(`🆘 LAPORAN: ${_sarLaporanPendaki.nama} tersesat karena ${_sarLaporanPendaki.sebab} — tim darat ke titik setapak, helikopter menyisir dataran tinggi!`);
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
  // Setelah tugas selesai tim BERJALAN KAKI kembali ke apron dengan animasi
  // wajar (tidak mematung/teleport), baru misi ditutup.
  if (_sar.misi && _sar.misi.fase !== 'kembali_posko') {
    _sar.misi.teksSelesaiAkhir = teks;
    _sarFase(_sar.misi, 'kembali_posko', '🚶 Tugas selesai — Tim SAR berjalan kaki kembali ke apron, cek peralatan & anjing pelacak');
    return;
  }
  _sar.totalMisi++;
  _sar.misi = null;
  _sar.jeda = 8; // jeda singkat: isi bahan bakar/perawatan, lalu tugas berikutnya
  _sar.korban.visible = false;
  for (const ak of (_sar.petugasMedisRS || [])) ak.visible = false;
  if (_sar.grupPemeriksaanRS) _sar.grupPemeriksaanRS.visible = false;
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
  _sarSinkronKolisiKendaraan();
  const kdHeliReset = _sar.heliSar.userData.kendaraan;
  if (kdHeliReset) {
    if (kdHeliReset.aturHoist) kdHeliReset.aturHoist(0);
    _sarAturSearchlight(false);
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
function _sarAnjingDiKendaraan(obj, ox, oy, oz, waktu) {
  const t = _sarLokal(obj, ox, oy, oz);
  _sar.anjing.position.set(t.x, t.y, t.z);
  _sar.anjing.rotation.y = obj.rotation.y;
  _sar.anjing.rotation.x = 0; _sar.anjing.rotation.z = 0;
  _sarAnjingAnimasiBergerak(0, waktu); // duduk tenang, ekor & kepala tetap hidup
}
function _sarAnjingIkutTim(dt, waktu) {
  const misi = _sar.misi;
  const fase = misi ? misi.fase : '';
  // 1) Naik HELIKOPTER: duduk di kabin belakang, tidak ditinggal/berlari di tanah
  const naikHeli = misi && ((misi.antarRS === 'heli' && misi.jenis !== 'orang_hilang') ||
    misi.jenis === 'evakuasi_udara' || SAR_TUGAS_UDARA_RUTIN.includes(misi.jenis) ||
    (misi.jenis === 'tenggelam' && misi.varian === 'helikopter') ||
    (misi.jenis === 'orang_hilang' && ['pencarian_udara_gunung', 'hoist_penyelamat', 'kait_hoist', 'hoist_naik'].includes(fase) && misi.anjingDiHeli));
  if (naikHeli && fase !== 'berangkat') {
    _sarAnjingDiKendaraan(_sar.heliSar, 0, 1.02, -2.05, waktu);
    return;
  }
  // 2) Naik PERAHU selama operasi air danau
  const diPerahu = misi && misi.jenis === 'tenggelam' && misi.varian === 'trailer' &&
    ['luncur_perahu', 'ke_korban', 'berenang', 'angkat', 'ke_tepi'].includes(fase);
  if (diPerahu) {
    _sarAnjingDiKendaraan(_sar.perahu, 0.78, 0.52, 0.25, waktu);
    return;
  }
  // 3) Naik BAK MOBIL SAR setiap mobil bergerak (semua misi darat, antar RS,
  //    pulang, menarik trailer): anjing TIDAK berlari mengikuti kendaraan.
  const naikMobil = misi && (misi.naikMobil ||
    ['tarik_ke_danau', 'tarik_pulang', 'mundur_ramp'].includes(fase) ||
    (['rs_berangkat', 'rs_pulang', 'rs_kembali_kendaraan', 'rs_turun_tandu', 'rs_serah', 'rs_masuk_igd', 'rs_pindah_ranjang', 'rs_periksa_dokter', 'rs_pasang_infus', 'rs_observasi'].includes(fase) && (misi.antarRS === 'mobil' || misi.jenis === 'orang_hilang')) ||
    (misi.jenis === 'orang_hilang' && ['darat_ke_setapak', 'rs_pulang'].includes(fase)) ||
    (misi.jenis === 'tenggelam' && fase === 'lepas_trailer'));
  if (naikMobil) {
    // di bak samping tandu (tandu di tengah bak), harness terpasang
    _sarAnjingDiKendaraan(_sar.mobilSar, 0.72, 0.80, -1.55, waktu);
    return;
  }
  // 4) Di darat: jalan di samping/memimpin pawang dengan gait wajar
  const pawang = (misi && misi.jenis === 'latihan_tali' && fase === 'rappelling')
    ? _sar.personel[1] : _sar.personel[0];
  const ry = pawang.rotation.y;
  const majuX = Math.sin(ry), majuZ = Math.cos(ry);
  const kananX = Math.cos(ry), kananZ = -Math.sin(ry);
  const memimpin = misi && ((misi.jenis === 'orang_hilang' && fase === 'pencarian_udara_gunung') ||
    (misi.jenis === 'evakuasi_kecelakaan' && fase === 'gotong'));
  const depan = memimpin ? 2.7 : 0.45;
  const samping = memimpin ? 0.7 : 1.15;
  const tx = pawang.position.x + majuX * depan + kananX * samping;
  const tz = pawang.position.z + majuZ * depan + kananZ * samping;
  const jarak = Math.hypot(tx - _sar.anjing.position.x, tz - _sar.anjing.position.z);
  if (jarak > 30) {
    _sar.anjing.position.set(tx, _sarTanah(tx, tz), tz);
    _sar.anjing.rotation.y = ry;
    _sarAnjingAnimasiBergerak(0, waktu);
    return;
  }
  const kecepatan = Math.min(9, Math.max(4.2, jarak * 1.6));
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
// Selimut mengikuti badan korban yang berbaring lemas; tabung oksigen
// diletakkan di samping kepala korban selama pertolongan pertama.
function _sarSelimutOksigenKorban(tampilSelimut, tampilOksigen) {
  const k = _sar.korban;
  if (_sar.selimutKorban) {
    _sar.selimutKorban.visible = !!tampilSelimut && k.visible;
    if (_sar.selimutKorban.visible) {
      const ry = k.rotation.y;
      _sar.selimutKorban.position.set(
        k.position.x - Math.sin(ry) * 0.12, k.position.y + 0.34,
        k.position.z - Math.cos(ry) * 0.12);
      _sar.selimutKorban.rotation.set(0, ry, 0);
    }
  }
  if (_sar.oksigenKorban) {
    _sar.oksigenKorban.visible = !!tampilOksigen && k.visible;
    if (_sar.oksigenKorban.visible) {
      const ry = k.rotation.y;
      // di sisi kepala korban (ujung tandu), masker menghadap wajah korban
      _sar.oksigenKorban.position.set(
        k.position.x + Math.cos(ry) * 0.85 + Math.sin(ry) * 0.55,
        Math.max(0.12, k.position.y - 0.45),
        k.position.z - Math.sin(ry) * 0.85 + Math.cos(ry) * 0.55);
      _sar.oksigenKorban.rotation.set(0, ry + Math.PI, 0);
    }
  }
}
// Petugas pertolongan pertama BERLUTUT DI SAMPING korban dan arah hadapnya
// DIKUNCI menghadap korban (tidak membelakangi): posisi di sisi tandu,
// rotation.y selalu ke titik korban setiap frame.
function _sarPetugasPertolongan(ak, waktu) {
  const k = _sar.korban;
  const ry = k.rotation.y;
  const sx = k.position.x + Math.cos(ry) * 0.95;
  const sz = k.position.z - Math.sin(ry) * 0.95;
  ak.position.set(sx, _sarTanah(sx, sz), sz);
  _sarHadap(ak, k.position.x, k.position.z);
  _sarAnim(ak, 'pertolongan_pertama', waktu);
}

// Posisi dunia tandu basket hoist helikopter SAR (ujung lengan lokal
// -2,37/-0,15 sesudah skala 1,5; asal grup basket = heli.y+3,27-tali,
// matras ±0,98 di bawah asal). Korban & penyelamat DIKUNCI ke posisi ini
// agar sejajar & terikat di basket, tidak melayang terpisah.
function _sarBasketHoist() {
  const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
  const p = Math.max(0, Math.min(1, kdH.progresHoist || 0));
  const ry = heli.rotation.y, lx = -2.37, lz = -0.15;
  const x = heli.position.x + lx * Math.cos(ry) + lz * Math.sin(ry);
  const z = heli.position.z - lx * Math.sin(ry) + lz * Math.cos(ry);
  const asalY = heli.position.y + 3.27 - (0.55 + p * 6.95);
  return { x, z, ry, asalY, matrasY: asalY - 0.98, dasarY: asalY - 1.23 };
}
function _sarKorbanDiBasket() {
  const b = _sarBasketHoist();
  _sar.korban.visible = true;
  _sar.korban.position.set(b.x, b.matrasY + 0.18, b.z); // berbaring di matras basket
  _sar.korban.rotation.y = b.ry;
  return b;
}
function _sarPenyelamatDiBasket(ak) {
  const b = _sarBasketHoist();
  // Duduk harness di sisi basket (+0,62 tegak lurus sumbu basket), menghadap korban
  const ox = 0.62 * Math.cos(b.ry), oz = -0.62 * Math.sin(b.ry);
  ak.position.set(b.x + ox, b.matrasY - 0.42, b.z + oz);
  _sarHadap(ak, b.x, b.z);
  return b;
}
// Titik hover agar basket tepat di atas target (x,z) pada heading ry
function _sarHoverDiAtas(tx, tz, ry) {
  const lx = -2.37, lz = -0.15;
  return { x: tx - (lx * Math.cos(ry) + lz * Math.sin(ry)),
           z: tz - (-lx * Math.sin(ry) + lz * Math.cos(ry)) };
}

function _sarAturStrobo(aktif) {
  const m = _sar.mobilSar && _sar.mobilSar.userData.mobilSar;
  if (m && m.aturStrobo) m.aturStrobo(aktif);
  const p = _sar.perahu && _sar.perahu.userData.kendaraan;
  if (p && p.aturStrobo) p.aturStrobo(aktif);
}
function _sarEfekKendaraan(dt, waktu) {
  _sarSinkronKolisiKendaraan();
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
  // Rotor berputar di SEMUA misi yang memakai helikopter (termasuk
  // orang_hilang) dan kapan pun heli sedang di udara.
  const heliDiUdara = _sar.heliSar && _sar.heliSar.position.y > _sar.posHeliAwal.y + 0.6;
  const heliAktif = heliDiUdara || (_sar.misi && (_sar.misi.jenis === 'evakuasi_udara' || _sar.misi.jenis === 'orang_hilang' || _sar.misi.antarRS === 'heli' || SAR_TUGAS_UDARA_RUTIN.includes(_sar.misi.jenis) ||
    (_sar.misi.jenis === 'tenggelam' && _sar.misi.varian === 'helikopter')));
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
  if (kdH && kdH.searchlightAktif) {
    // Faktor terang langit bisa berubah di tengah misi (siang -> sore).
    const fKini = _sarFaktorSearchlight();
    if (Math.abs((kdH.searchlightFaktor ?? -1) - fKini) > 0.01) _sarAturSearchlight(true);
  }
  if (kdH) { // cakram blur tampil selama rotor berputar cepat
    const blur = (kdH.kecepatanRotor || 0) > 7;
    if (kdH.cakramRotor) kdH.cakramRotor.visible = blur;
    if (kdH.cakramRotorEkor) kdH.cakramRotorEkor.visible = blur;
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
function _sarPersonelDiMobil(waktu, indeks) {
  const duduk = [[0.52, 0.72], [-0.52, 0.72], [0.52, -0.55], [-0.52, -0.55]];
  _sar.personel.forEach((ak, i) => {
    if (indeks && !indeks.includes(i)) return;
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
function _sarPersonelDiHeli(waktu, animMedis, indeks) {
  _sar.personel.forEach((ak, i) => {
    if (indeks && !indeks.includes(i)) return;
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
function _sarKendaraiRute(misi, rute, kecepatan, dt, waktu, tarikTrailer, indeksPersonel) {
  if (!Number.isFinite(misi.indeksRute)) misi.indeksRute = 0;
  _sarTampilkanJalur(misi, rute);
  _sarAturStrobo(true);
  const titik = rute[Math.min(misi.indeksRute, rute.length - 1)];
  const x0 = _sar.mobilSar.position.x, z0 = _sar.mobilSar.position.z;
  const sampai = _sarGerak(_sar.mobilSar, titik.x, titik.z, kecepatan, dt, 'tanah');
  const kecNyata = dt > 0 ? Math.hypot(_sar.mobilSar.position.x - x0, _sar.mobilSar.position.z - z0) / dt : 0;
  _sarPutarRodaMobilTrailer(kecNyata, dt);
  if (tarikTrailer) _sarTrailerIkutMobil(misi, dt);
  _sarPersonelDiMobil(waktu, indeksPersonel);
  if (sampai) {
    misi.indeksRute++;
    if (misi.indeksRute >= rute.length) { misi.indeksRute = 0; return true; }
  }
  return false;
}



// Helikopter mengikuti koridor udara titik aman jaringan jalur SAR.
function _sarTerbangRute(misi, asalId, tujuanId, kecepatan, dt, waktu, indeksPersonel) {
  const kunci = asalId + '>' + tujuanId;
  if (misi.ruteSelesai && misi.ruteSelesai['udara:' + kunci]) return true;
  if (misi.ruteUdaraKunci !== kunci) {
    misi.ruteUdaraKunci = kunci;
    misi.indeksUdara = 0;
    misi.ruteUdara = _sarRuteGraf(asalId, tujuanId, 'udara');
  }
  _sarTampilkanJalur(misi, misi.ruteUdara);
  const titik = misi.ruteUdara[Math.min(misi.indeksUdara, misi.ruteUdara.length - 1)];
  // Ketinggian aman: selalu di atas tanah setempat +13 m (kecuali titik
  // helipad) agar jalur tidak menembus gunung/bangunan; naik lebih cepat
  // daripada turun, dan melambat mendatar selagi masih di bawah clearance.
  const diHelipad = titik.id && titik.id.startsWith('helipad');
  let lantaiAman = diHelipad ? 0 : Math.max(
    _sarTanah(_sar.heliSar.position.x, _sar.heliSar.position.z),
    _sarTanah(titik.x, titik.z)) + 13;
  // Permukaan pendaratan terdaftar (helipad/atap Ryulab City Tower) solid:
  // rute yang melintas di atasnya harus clear di atas permukaan, kecuali
  // memang sedang menuju touchdown di helipad tower itu sendiri.
  if (titik.id !== 'helipad_tower'
      && typeof ambilPermukaanPendaratanHelikopter === 'function') {
    const permukaanDiBawah = ambilPermukaanPendaratanHelikopter(
      _sar.heliSar.position.x, _sar.heliSar.position.z);
    if (permukaanDiBawah) {
      lantaiAman = Math.max(lantaiAman, permukaanDiBawah.yPermukaan + 3);
    }
  }
  const yTujuan = Math.max(Number.isFinite(titik.y) ? titik.y : 22, lantaiAman);
  const lajuY = yTujuan > _sar.heliSar.position.y ? 1.25 : 0.55;
  _sar.heliSar.position.y += (yTujuan - _sar.heliSar.position.y) * Math.min(1, dt * lajuY);
  const kecEfektif = _sar.heliSar.position.y < lantaiAman - 2 ? kecepatan * 0.35 : kecepatan;
  const sampai = _sarGerak(_sar.heliSar, titik.x, titik.z, kecEfektif, dt, _sar.heliSar.position.y);
  _sarPersonelDiHeli(waktu, true, indeksPersonel);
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

// Mobil SAR berkendara rute graf dengan indeks sendiri (paralel helikopter),
// hanya personel indeks tertentu di kabin. True bila sampai.
function _sarMobilParalel(misi, kunci, asalId, tujuanId, kecepatan, dt, waktu, indeksPersonel) {
  if (!misi[kunci + 'Rute']) {
    misi[kunci + 'Rute'] = _sarRuteGraf(asalId, tujuanId, 'darat');
    misi[kunci + 'Idx'] = 0;
  }
  const rute = misi[kunci + 'Rute'];
  const titik = rute[Math.min(misi[kunci + 'Idx'], rute.length - 1)];
  const sampai = _sarGerak(_sar.mobilSar, titik.x, titik.z, kecepatan, dt, 'tanah');
  _sar.mobilSar.rotation.x = 0; _sar.mobilSar.rotation.z = 0;
  _sarPutarRodaMobilTrailer(kecepatan, dt);
  _sarPersonelDiMobil(waktu, indeksPersonel);
  if (sampai) {
    misi[kunci + 'Idx']++;
    if (misi[kunci + 'Idx'] >= rute.length) return true;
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
      _sarAturSearchlight(true);
      const asalUdara = misi.jenis === 'tenggelam' ? 'hover_danau' : 'hover_gunung';
      const kruHeli = misi.jenis === 'orang_hilang' ? [2, 3] : null;
      const sampai = _sarTerbangRute(misi, asalUdara, 'helipad_rs', 34, dt, waktu, kruHeli);
      if (misi.jenis === 'orang_hilang') {
        // Tim darat + anjing pelacak menyusul dengan Mobil SAR dari titik setapak ke RS
        _sarMobilParalel(misi, 'mobilRS', 'kaki_gunung', 'rs_igd', 30, dt, waktu, [0, 1]);
      }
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
    _sarPersonelDiHeli(waktu, true, misi.jenis === 'orang_hilang' ? [2, 3] : null);
    if (misi.jenis === 'orang_hilang') _sarMobilParalel(misi, 'mobilRS', 'kaki_gunung', 'rs_igd', 30, dt, waktu, [0, 1]);
    _sarKorbanDiHeli();
    if (Math.abs(_sar.heliSar.position.y - 0.02) < 0.18) {
      const kdH = _sar.heliSar.userData.kendaraan || {};
      if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
      _sarAturSearchlight(false);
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
      misi.rsDari = null; misi.langkahIgd = 0;
      _sarFase(misi, 'rs_masuk_igd', '🏥 Korban dibawa masuk ruang IGD menuju ranjang pemeriksaan');
    }
    return true;
  }
  if (misi.fase === 'rs_masuk_igd') {
    // Tandu digotong masuk IGD menyusuri jalur ke ruang pemeriksaan
    if (!Number.isFinite(misi.langkahIgd)) misi.langkahIgd = 0;
    const [txI, tzI] = SAR_RS_JALUR_IGD[Math.min(misi.langkahIgd, SAR_RS_JALUR_IGD.length - 1)];
    const sampaiI = _sarGerak(_sar.tandu, txI, tzI, 2.6, dt, _sarTanah(txI, tzI) + 0.55);
    _sar.korban.visible = true;
    _sar.korban.position.set(_sar.tandu.position.x, _sar.tandu.position.y + 0.60, _sar.tandu.position.z);
    _sar.korban.rotation.y = _sar.tandu.rotation.y;
    const ryI = _sar.tandu.rotation.y;
    [[0, 1.55], [0, -1.55], [1.7, 0.4], [-1.7, 0.4]].forEach(([ox, oz], i) => {
      P[i].position.set(_sar.tandu.position.x + ox * Math.cos(ryI) + oz * Math.sin(ryI),
        _sarTanah(_sar.tandu.position.x, _sar.tandu.position.z),
        _sar.tandu.position.z - ox * Math.sin(ryI) + oz * Math.cos(ryI));
      P[i].rotation.y = ryI;
      _sarAnim(P[i], i < 2 ? 'gotong_tandu' : (i === 3 ? 'pertolongan_pertama' : 'jalan'), waktu + i * 0.35);
    });
    _sarPetugasMedisTampil(waktu, _sar.tandu.position.x, _sar.tandu.position.z - 2.6, dt);
    if (sampaiI) {
      misi.langkahIgd++;
      if (misi.langkahIgd >= SAR_RS_JALUR_IGD.length) {
        misi.rsDari = null;
        _sarFase(misi, 'rs_pindah_ranjang', '🛏️ Korban dipindahkan ke ranjang pemeriksaan IGD');
      }
    }
    return true;
  }
  if (misi.fase === 'rs_pindah_ranjang') {
    if (_sar.grupPemeriksaanRS) _sar.grupPemeriksaanRS.visible = true;
    if (!misi.rsDari) misi.rsDari = { x: _sar.tandu.position.x, y: _sar.tandu.position.y, z: _sar.tandu.position.z };
    const p = Math.min(1, t / 5);
    const yRanjang = _sarTanah(SAR_RS_RANJANG.x, SAR_RS_RANJANG.z) + 0.78;
    _sar.tandu.position.set(
      misi.rsDari.x + (SAR_RS_RANJANG.x - misi.rsDari.x) * p,
      misi.rsDari.y + (yRanjang - 0.42 - misi.rsDari.y) * p + Math.sin(p * Math.PI) * 0.18,
      misi.rsDari.z + (SAR_RS_RANJANG.z - misi.rsDari.z) * p);
    _sar.tandu.rotation.y = 0;
    _sar.korban.visible = true;
    _sar.korban.position.set(_sar.tandu.position.x, _sar.tandu.position.y + 0.60, _sar.tandu.position.z);
    _sar.korban.rotation.y = 0;
    _sarFormasi(SAR_RS_RANJANG.x + 2.6, SAR_RS_RANJANG.z + 1.6, 3.2, dt, 'jalan', waktu);
    _sarAnim(P[0], 'angkat_pasien', Math.min(1, p));
    _sarAnim(P[1], 'angkat_pasien', Math.min(1, p));
    _sarAnim(P[3], 'pertolongan_pertama', waktu);
    const medis = _sar.petugasMedisRS || [];
    if (medis[0]) { medis[0].visible = true; _sarGerak(medis[0], SAR_RS_RANJANG.x - 1.35, SAR_RS_RANJANG.z, 3.2, dt); medis[0].rotation.y = Math.PI / 2; _sarAnim(medis[0], 'jalan', waktu); }
    if (medis[1]) { medis[1].visible = true; _sarGerak(medis[1], SAR_RS_RANJANG.x + 1.35, SAR_RS_RANJANG.z - 0.6, 3.2, dt); medis[1].rotation.y = -Math.PI / 2; _sarAnim(medis[1], 'jalan', waktu + 0.4); }
    if (p >= 1) { misi.rsDari = null; _sarFase(misi, 'rs_periksa_dokter', '🩺 Dokter IGD memeriksa korban dengan stetoskop — napas & denyut jantung'); }
    return true;
  }
  if (['rs_periksa_dokter', 'rs_pasang_infus', 'rs_observasi'].includes(misi.fase)) {
    // Pemeriksaan nyata: korban tetap di ranjang, dokter stetoskop, perawat
    // infus & monitor EKG, paramedis SAR melaporkan kondisi. HUD per fase.
    if (_sar.grupPemeriksaanRS) _sar.grupPemeriksaanRS.visible = true;
    const yRanjang = _sarTanah(SAR_RS_RANJANG.x, SAR_RS_RANJANG.z) + 0.78;
    _sar.tandu.position.set(SAR_RS_RANJANG.x, yRanjang - 0.42, SAR_RS_RANJANG.z);
    _sar.korban.visible = true;
    _sar.korban.position.set(SAR_RS_RANJANG.x, yRanjang + 0.18 + Math.sin(waktu * 2.2) * 0.015, SAR_RS_RANJANG.z);
    _sar.korban.rotation.y = 0;
    _sarAnim(_sar.korban, 'terkapar_tandu', waktu);
    const medis = _sar.petugasMedisRS || [];
    const dokter = medis[0], perawat = medis[1];
    if (dokter) {
      dokter.visible = true;
      dokter.position.set(SAR_RS_RANJANG.x - 1.35, _sarTanah(SAR_RS_RANJANG.x - 1.35, SAR_RS_RANJANG.z), SAR_RS_RANJANG.z);
      dokter.rotation.y = Math.PI / 2;
      _sarAnim(dokter, misi.fase === 'rs_periksa_dokter' ? 'periksa_stetoskop' : 'briefing_sar', waktu);
    }
    if (perawat) {
      perawat.visible = true;
      perawat.position.set(SAR_RS_RANJANG.x + 1.35, _sarTanah(SAR_RS_RANJANG.x + 1.35, SAR_RS_RANJANG.z - 0.6), SAR_RS_RANJANG.z - 0.6);
      perawat.rotation.y = -Math.PI / 2;
      _sarAnim(perawat, misi.fase === 'rs_pasang_infus' ? 'pasang_infus'
        : (misi.fase === 'rs_observasi' ? 'pantau_monitor' : 'pantau_monitor'), waktu + 0.4);
    }
    // Tim SAR: paramedis melapor di sisi ranjang, lainnya menunggu tertib
    _sarFormasi(SAR_RS_RANJANG.x + 3.1, SAR_RS_RANJANG.z + 2.0, 3.0, dt, 'jalan', waktu);
    _sarAnim(P[3], 'lapor_radio_ht', waktu);
    _sarAnim(P[0], 'pantau_sar', waktu + 1);
    _sarAnim(P[1], 'briefing_sar', waktu + 2);
    _sarAnim(P[2], 'pantau_sar', waktu + 3);
    if (misi.fase === 'rs_periksa_dokter' && t > 10) {
      _sarFase(misi, 'rs_pasang_infus', '💉 Perawat IGD memasang infus & kabel monitor EKG ke korban');
    } else if (misi.fase === 'rs_pasang_infus' && t > 8) {
      _sarFase(misi, 'rs_observasi', '📟 Observasi IGD: monitor EKG stabil, dokter & perawat memantau korban');
    } else if (misi.fase === 'rs_observasi' && t > 7) {
      _sarFase(misi, 'rs_kembali_kendaraan', '✅ Pemeriksaan IGD selesai, korban stabil di ranjang — Tim SAR berjalan kembali ke kendaraan');
    }
    return true;
  }
  if (misi.fase === 'rs_kembali_kendaraan') {
    // Dokter & perawat tetap merawat korban di ranjang IGD; tim SAR berjalan
    // kaki keluar membawa tandu kosong kembali ke kendaraan.
    const medisK = _sar.petugasMedisRS || [];
    if (medisK[0]) { medisK[0].visible = true; _sarAnim(medisK[0], 'periksa_stetoskop', waktu); }
    if (medisK[1]) { medisK[1].visible = true; _sarAnim(medisK[1], 'pantau_monitor', waktu + 0.4); }
    _sar.korban.visible = true;
    const tujuan = _sarLokal(kendaraan, modeHeli ? -3.2 : 2.4, 0, 0);
    const sampai = _sarFormasi(tujuan.x, tujuan.z, 3.8, dt, 'jalan', waktu);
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
    // Korban tetap dirawat di ranjang IGD (tidak ikut pulang)
    if (modeHeli) {
      const kdH = _sar.heliSar.userData.kendaraan || {};
      if (kdH.aturPintuGeser) kdH.aturPintuGeser(0);
      const sampai = _sarTerbangRute(misi, 'helipad_rs', 'helipad_posko', 34, dt, waktu,
        misi.jenis === 'orang_hilang' ? [2, 3] : null);
      if (misi.jenis === 'orang_hilang') {
        _sarMobilParalel(misi, 'mobilPulang', 'rs_igd', 'bay_mobil', 30, dt, waktu, [0, 1]);
      }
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
    _sarPersonelDiHeli(waktu, false, misi.jenis === 'orang_hilang' ? [2, 3] : null);
    if (misi.jenis === 'orang_hilang') _sarMobilParalel(misi, 'mobilPulang', 'rs_igd', 'bay_mobil', 30, dt, waktu, [0, 1]);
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
  if (opsi.waktuHari) _sar.waktuHari = opsi.waktuHari;
  _sar.cuacaHujan = opsi.cuaca === 'hujan';
  const P = _sar.personel;

  if (!_sar.misi) {
    // Siaga realistis bergilir: briefing, cek peralatan, pantau helipad,
    // lapor radio, jalan inspeksi apron — tidak mematung tanpa animasi.
    const giliran = Math.floor(waktu / 11) % 4;
    const animSiaga = ['briefing_sar', 'cek_peralatan_sar', 'pantau_sar', 'lapor_radio_ht'];
    P.forEach((ak, i) => {
      const geser = giliran === 2 ? Math.sin(waktu * 0.35 + i * 1.7) * 2.2 : 0;
      const sampaiS = _sarGerak(ak, _sar.posSiaga[i].x + geser, _sar.posSiaga[i].z + (giliran === 2 ? Math.cos(waktu * 0.3 + i) * 1.4 : 0), 2.6, dt);
      _sarAnim(ak, sampaiS ? animSiaga[(i + giliran) % 4] : 'jalan', waktu + i * 0.43);
    });
    _sarAnjingIkutTim(dt, waktu);
    _sarEfekKendaraan(dt, waktu);
    _sar.jeda -= dt;
    if (_sar.jeda <= 0) {
      // Laporan pendaki didahulukan, tetapi tidak berturut-turut: bila misi
      // terakhir orang_hilang, sisipkan jadwal berikutnya (mis. tenggelam
      // di danau) dulu agar tugas seimbang.
      const laporanSiap = _sarLaporanPendaki && _sar.terakhirJenis !== 'orang_hilang';
      let jenis = laporanSiap ? 'orang_hilang' : SAR_JADWAL[_sar.indeksJadwal % SAR_JADWAL.length];
      // Evakuasi kecelakaan tidak menabrak misi medis yang sedang berjalan
      if (jenis === 'evakuasi_kecelakaan' && typeof apakahMedisAktif === 'function' && apakahMedisAktif()) {
        jenis = 'patroli';
      } else if (!laporanSiap) {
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

  if (misi.fase === 'kembali_posko') {
    // Berjalan kaki kembali ke apron, tandu kosong dibawa, anjing mengikuti
    const sampaiK = _sarFormasi(SAR_APRON.x, SAR_APRON.z, 3.8, dt, 'jalan', waktu);
    _sarTanduIkutPemimpin();
    if (sampaiK) {
      _sarAnim(P[0], 'briefing_sar', waktu);
      _sarAnim(P[1], 'cek_peralatan_sar', waktu + 1);
      _sarAnim(P[2], 'pantau_sar', waktu + 2);
      _sarAnim(P[3], 'lapor_radio_ht', waktu + 3);
    }
    _sarAnjingIkutTim(dt, waktu);
    _sarEfekKendaraan(dt, waktu);
    if (sampaiK && t > 3) _sarSelesaiMisi(misi.teksSelesaiAkhir);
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
    _sarAnim(_sar.korban, ['kait_korban', 'hoist_naik'].includes(misi.fase) ? 'korban_lemas' : 'korban_tenggelam', waktu);
    _sarSelimutOksigenKorban(misi.fase === 'hoist_naik', false);
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(heli.position.x + 3, heli.position.z, 6.5, dt, 'lari', waktu)) {
        _sarAturSearchlight(true);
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
      // Penyelamat (P1) turun terikat harness di sisi tandu basket
      const tanduY = _sarBasketHoist().asalY;
      _sarPenyelamatDiBasket(P[1]);
      _sarAnim(P[1], 'rappelling', waktu);
      _sarAnim(P[0], 'kemudi_perahu', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu); // operator hoist di pintu
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sar.pelampung.position.set(SAR_DANAU_KORBAN.x + 0.45, Math.max(SAR_MUKA_AIR + 0.28, tanduY - 0.7), SAR_DANAU_KORBAN.z);
      _sar.pelampung.rotation.x = Math.PI / 2;
      if (p >= 1) _sarFase(misi, 'kait_korban', '🛟 Penyelamat mengait korban ke tandu basket hoist');
    } else if (misi.fase === 'kait_korban') {
      _sarRiakAir(SAR_DANAU_KORBAN.x, SAR_DANAU_KORBAN.z, 1.1, waktu);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[2], 'angkat_korban_air', waktu + 0.4);
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      const p = Math.min(1, t / 4);
      _sarPenyelamatDiBasket(P[1]);
      const bk = _sarBasketHoist();
      _sar.korban.position.set(SAR_DANAU_KORBAN.x + (bk.x - SAR_DANAU_KORBAN.x) * p,
        SAR_MUKA_AIR + 0.35 + (bk.matrasY + 0.18 - SAR_MUKA_AIR - 0.35) * p,
        SAR_DANAU_KORBAN.z + (bk.z - SAR_DANAU_KORBAN.z) * p);
      _sar.korban.rotation.y = bk.ry;
      if (p >= 1) {
        _sar.pelampung.visible = false;
        _sarFase(misi, 'hoist_naik', '🪢 Korban & penyelamat diangkat hoist ke kabin helikopter');
      }
    } else if (misi.fase === 'hoist_naik') {
      const p = Math.max(0, 1 - t / 8);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarRiakAir(SAR_DANAU_KORBAN.x, SAR_DANAU_KORBAN.z, 0.7 + p * 0.5, waktu);
      _sarKorbanDiBasket();          // korban terikat strap di matras basket
      _sarPenyelamatDiBasket(P[1]);  // penyelamat harness di sisi basket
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
    // Korban melambai LEMAH hanya saat masih di air; begitu diangkat ia
    // LEMAS berbaring berselimut di dek/tandu — tidak berdiri melambai sehat.
    _sarAnim(_sar.korban, ['angkat', 'ke_tepi', 'pertolongan', 'naik_trailer', 'muat_korban_mobil', 'tarik_pulang'].includes(misi.fase) ? 'korban_lemas' : 'korban_tenggelam', waktu);
    _sarSelimutOksigenKorban(
      ['ke_tepi', 'pertolongan', 'naik_trailer', 'muat_korban_mobil'].includes(misi.fase) || misi.fase.startsWith('rs_'),
      ['pertolongan', 'naik_trailer'].includes(misi.fase));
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
      _sar.korban.rotation.y = _sar.perahu.rotation.y; // lemas sejajar dek perahu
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
      // Korban LEMAS berbaring berselimut di dek tengah perahu, sejajar lambung
      const dek = _sarLokal(_sar.perahu, -0.28, 0.58, -0.45);
      _sar.korban.position.set(dek.x, dek.y, dek.z);
      _sar.korban.rotation.y = _sar.perahu.rotation.y;
      _sarPersonelDiPerahu(waktu, true);
      _sarHadap(P[3], _sar.korban.position.x, _sar.korban.position.z); // paramedis menghadap korban
      if (sampai) _sarFase(misi, 'pertolongan', '⛑️ Pertolongan pertama: CPR, periksa napas & oksigen di tepi danau');
    } else if (misi.fase === 'pertolongan') {
      _sar.tandu.position.set(SAR_DANAU_TEPI.x + 2.2, _sarTanah(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z), SAR_DANAU_TEPI.z);
      _sar.tandu.rotation.y = Math.PI / 2;
      _sar.korban.position.set(SAR_DANAU_TEPI.x + 2.2, _sarTanah(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z) + 0.55, SAR_DANAU_TEPI.z);
      _sar.korban.rotation.y = _sar.tandu.rotation.y;
      _sarFormasi(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z + 1.6, 3.4, dt, 'jalan', waktu);
      // Paramedis berlutut di samping tandu MENGHADAP korban (CPR/oksigen);
      // personel lain pun menghadap korban, tidak ada yang membelakangi.
      _sarPetugasPertolongan(P[3], waktu);
      for (const i of [0, 1, 2]) _sarHadap(P[i], _sar.korban.position.x, _sar.korban.position.z);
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
      _sarPetugasPertolongan(P[3], waktu);        // tetap merawat korban, menghadap korban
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
      _sarHadap(P[3], _sar.korban.position.x, _sar.korban.position.z);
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
    // Dataran tinggi dicapai HELIKOPTER, bukan jalan kaki jauh: tim darat
    // (P0,P1 + anjing) hanya sampai titik jalan setapak kaki gunung sebagai
    // posko lapangan; kru udara (P2 penyelamat, P3 operator hoist/paramedis)
    // menyisir & mengevakuasi korban di dataran tinggi dengan hoist.
    const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
    const tk = _sarTitikKorbanGunung(misi);
    const tanahKorban = _sarTanah(tk.x, tk.z);
    _sarAnim(_sar.korban, ['kait_hoist', 'hoist_naik'].includes(misi.fase) ? 'terkapar_tandu' : 'lambai', waktu);
    const timDaratSiaga = () => {
      // Patroli jalan kaki terbatas di sekitar titik setapak + radio/senter
      const titikPatroli = [[0, 3], [4, 0], [0, -3], [-4, 0]];
      const idx = Math.floor(waktu / 6) % 4;
      const [ox, oz] = titikPatroli[idx];
      const s0 = _sarGerak(P[0], SAR_GUNUNG_DASAR.x + ox, SAR_GUNUNG_DASAR.z + oz, 3.4, dt);
      const s1 = _sarGerak(P[1], SAR_GUNUNG_DASAR.x - ox, SAR_GUNUNG_DASAR.z - oz + 1.5, 3.4, dt);
      _sarAnim(P[0], s0 ? 'lapor_radio_ht' : 'menyisir_senter', waktu);
      _sarAnim(P[1], s1 ? 'pantau_sar' : 'jalan', waktu + 0.5);
      _sar.mobilSar.rotation.x = 0; _sar.mobilSar.rotation.z = 0; // parkir datar di setapak
    };
    if (misi.fase === 'berangkat') {
      // Berbagi tugas: tim darat ke Mobil SAR, kru udara ke helikopter
      _sarGerak(P[0], _sar.mobilSar.position.x + 2.4, _sar.mobilSar.position.z, 6.5, dt);
      _sarGerak(P[1], _sar.mobilSar.position.x + 2.4, _sar.mobilSar.position.z + 1.6, 6.5, dt);
      _sarGerak(P[2], heli.position.x + 3.2, heli.position.z, 6.5, dt);
      _sarGerak(P[3], heli.position.x + 3.2, heli.position.z + 1.6, 6.5, dt);
      P.forEach((ak, i) => _sarAnim(ak, 'lari', waktu + i * 0.35));
      if (t > 4.5) {
        misi.anjingDiHeli = false; // anjing bersama tim darat di bak mobil
        _sarAturStrobo(true);
        _sarAturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        _sarFase(misi, 'darat_ke_setapak', '🛻 Tim darat + anjing ke titik setapak kaki gunung — 🚁 helikopter menuju dataran tinggi');
      }
    } else if (misi.fase === 'darat_ke_setapak') {
      const mobilSampai = _sarMobilParalel(misi, 'mobilGunung', 'bay_mobil', 'kaki_gunung', 27, dt, waktu, [0, 1]);
      const heliSampai = _sarTerbangRute(misi, 'helipad_posko', 'hover_gunung', 36, dt, waktu, [2, 3]);
      if (mobilSampai) {
        _sar.mobilSar.position.set(SAR_GUNUNG_DASAR.x, _sarTanah(SAR_GUNUNG_DASAR.x, SAR_GUNUNG_DASAR.z), SAR_GUNUNG_DASAR.z);
        _sar.mobilSar.rotation.x = 0; _sar.mobilSar.rotation.z = 0;
        _sarAturStrobo(false);
      }
      if (mobilSampai && heliSampai) {
        _sarFase(misi, 'pencarian_udara_gunung', '🔦 Helikopter menyisir dataran tinggi dengan searchlight — tim darat siaga di titik setapak');
      }
    } else if (misi.fase === 'pencarian_udara_gunung') {
      timDaratSiaga();
      // Hover menyapu melingkar di sekitar area korban
      const sudut = waktu * 0.45;
      const hx = tk.x + Math.cos(sudut) * 13, hz = tk.z + Math.sin(sudut) * 13;
      heli.position.y += ((tanahKorban + 16) - heli.position.y) * Math.min(1, dt * 0.6);
      _sarGerak(heli, hx, hz, 11, dt, heli.position.y);
      _sarPersonelDiHeli(waktu, true, [2, 3]);
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      if (t > 12) _sarFase(misi, 'hoist_penyelamat', '🎉 Pendaki terlihat dari udara! Helikopter hover di atas korban dataran tinggi');
    } else if (misi.fase === 'hoist_penyelamat') {
      timDaratSiaga();
      // Hover pas: basket tepat di atas korban & dasar basket menyentuh
      // tanah saat hoist turun penuh (heli.y = tanah + 5,51).
      const hoverY = tanahKorban + 5.51;
      const ryHover = Math.PI / 2;
      heli.rotation.y += (ryHover - heli.rotation.y) * Math.min(1, dt * 1.6);
      heli.position.y += (hoverY - heli.position.y) * Math.min(1, dt * 0.65);
      const titikHover = _sarHoverDiAtas(tk.x, tk.z, ryHover);
      const sampaiH = _sarGerak(heli, titikHover.x, titikHover.z, 10, dt, heli.position.y);
      heli.rotation.y = ryHover;
      _sarPersonelDiHeli(waktu, true, [2, 3]);
      if (sampaiH && Math.abs(heli.position.y - hoverY) < 1.2 && t > 3) {
        _sarFase(misi, 'hoist_turun', '🪢 Penyelamat Udara turun hoist ke korban di dataran tinggi');
      }
    } else if (misi.fase === 'hoist_turun') {
      timDaratSiaga();
      const p = Math.min(1, t / 7);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sar.tandu.visible = false; // tandu basket heli yang dipakai, bukan tandu darat
      _sarPenyelamatDiBasket(P[2]); // penyelamat harness di sisi basket
      _sarAnim(P[2], 'rappelling', waktu);
      _sarPersonelDiHeli(waktu, true, [3]);
      _sarAnim(P[3], 'angkat_korban_air', waktu); // operator hoist
      if (p >= 1) _sarFase(misi, 'kait_hoist', '🛟 Penyelamat mengait korban ke tandu basket hoist, pertolongan pertama');
    } else if (misi.fase === 'kait_hoist') {
      timDaratSiaga();
      _sar.tandu.visible = false;
      _sarPenyelamatDiBasket(P[2]);
      _sarAnim(P[2], 'pertolongan_pertama', waktu);
      _sarPersonelDiHeli(waktu, true, [3]);
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      _sarKorbanDiBasket(); // korban dibaringkan & diikat strap di matras basket
      if (t > 6) _sarFase(misi, 'hoist_naik', '🪢 Korban & Penyelamat Udara diangkat hoist ke kabin helikopter');
    } else if (misi.fase === 'hoist_naik') {
      timDaratSiaga();
      const p = Math.max(0, 1 - t / 7);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sar.tandu.visible = false;
      _sarKorbanDiBasket();
      _sarPenyelamatDiBasket(P[2]);
      _sarAnim(P[2], 'rappelling', waktu);
      _sarPersonelDiHeli(waktu, true, [3]);
      _sarAnim(P[3], 'angkat_korban_air', waktu);
      if (p <= 0) {
        _sar.tandu.visible = true;
        _sarAturSearchlight(false);
        _sarMulaiAntarRS(misi, 'heli', '✅ Evakuasi helikopter dataran tinggi & antar RS selesai — siaga kembali');
      }
    }
  }

  else if (misi.jenis === 'evakuasi_udara') {
    const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
    const hoverY = _sarTanah(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z) + 5.51; // dasar basket menyentuh tanah
    _sarAnim(_sar.korban, misi.fase === 'hoist_naik' ? 'terkapar_tandu' : 'lambai', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(heli.position.x + 3, heli.position.z, 6.5, dt, 'lari', waktu)) {
        _sarAturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        _sarFase(misi, 'terbang', '🚁 Helikopter SAR lepas landas menuju gunung');
      }
    } else if (misi.fase === 'terbang') {
      const sampaiKoridor = _sarTerbangRute(misi, 'helipad_posko', 'hover_gunung', 36, dt, waktu);
      if (sampaiKoridor) {
        heli.position.y += (hoverY - heli.position.y) * Math.min(1, dt * 0.6);
        const titikHover = _sarHoverDiAtas(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z, Math.PI / 2);
        const sampai = _sarGerak(heli, titikHover.x, titikHover.z, 12, dt, heli.position.y);
        heli.rotation.y = Math.PI / 2;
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
      _sarKorbanDiBasket(); // korban terikat di matras basket hoist
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p <= 0) {
        _sarAturSearchlight(false);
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
        ['koridor_kota', 'koridor_tower', '🔦 Patroli udara: pendekatan helipad Ryulab City Tower'],
        ['koridor_tower', 'helipad_tower', '🚁 Mendarat di helipad Ryulab City Tower'],
        ['helipad_tower', 'koridor_tower', '🚁 Lepas landas dari helipad Ryulab City Tower'],
        ['koridor_tower', 'helipad_posko', '🚁 Patroli udara selesai — kembali ke helipad posko']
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
        _sarAturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        misi.langkah = 0;
        _sarFase(misi, 'terbang', LEG[0][2] + ' • Kru: ' + SAR_ROLE_HELI.join(', ') + '; ' + SAR_ROLE_MEKANIK + ' siaga di helipad');
      }
    } else if (misi.fase === 'terbang') {
      const leg = LEG[Math.min(misi.langkah, LEG.length - 1)];
      if (_sarTerbangRute(misi, leg[0], leg[1], 34, dt, waktu)) {
        misi.langkah++;
        misi.ruteSelesai = {};
        if (leg[1] === 'helipad_tower') {
          misi.towerSentuhPada = null;
          _sarFase(misi, 'mendarat_tower', '🚁 Helikopter SAR touchdown di helipad Ryulab City Tower');
        } else if (leg[0] === 'helipad_tower') {
          _sarFase(misi, 'lepas_landas_tower', '🚁 Helikopter SAR lepas landas vertikal dari helipad Ryulab City Tower');
        } else if ((misi.jenis === 'latihan_hoist' && misi.langkah === 1) ||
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
      const yHoist = misi.jenis === 'siram_api' ? (misi.langkah === 1 ? 10 : _sarTanah(-246, -244) + 18) : 16; // di atas lereng gunung
      heli.position.y += (yHoist - heli.position.y) * Math.min(1, dt * 0.6);
      _sarPersonelDiHeli(waktu, false);
      const p = t < 6 ? Math.min(1, t / 6) : Math.max(0, 1 - (t - 6) / 6);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      if (t >= 12) { if (kdH.aturHoist) kdH.aturHoist(0); _sarFase(misi, 'terbang', LEG[1][2]); }
    } else if (misi.fase === 'bongkar') {
      const yBongkar = misi.jenis === 'angkut_logistik_gunung' ? _sarTanah(-246, -244) + 10 : (misi.langkah === 1 ? 3.2 : 4.2);
      heli.position.y += (yBongkar - heli.position.y) * Math.min(1, dt * 0.7);
      _sarPersonelDiHeli(waktu, false);
      _sarAnim(P[2], 'angkat_pasien', Math.min(1, t / 4));
      _sarAnim(P[3], 'lapor_radio_ht', waktu);
      if (t > 6) _sarFase(misi, 'terbang', LEG[Math.min(misi.langkah, LEG.length - 1)][2]);
    } else if (misi.fase === 'mendarat_tower' || misi.fase === 'lepas_landas_tower') {
      // Touchdown / lepas landas vertikal tepat di tengah helipad tower:
      // XZ dikunci di pad, hidung timur-barat agar ekor/rotor bebas plang.
      const permukaanTower = typeof ambilPermukaanPendaratanHelikopter === 'function'
        ? ambilPermukaanPendaratanHelikopter(60, -112) : null;
      const yDudukTower = permukaanTower ? permukaanTower.yDuduk : 39.51;
      heli.position.x += (60 - heli.position.x) * Math.min(1, dt * 1.6);
      heli.position.z += (-112 - heli.position.z) * Math.min(1, dt * 1.6);
      let selisihYaw = (Math.PI / 2 - heli.rotation.y) % (Math.PI * 2);
      if (selisihYaw > Math.PI) selisihYaw -= Math.PI * 2;
      if (selisihYaw < -Math.PI) selisihYaw += Math.PI * 2;
      heli.rotation.y += selisihYaw * Math.min(1, dt * 1.2);
      _sarPersonelDiHeli(waktu, false);
      if (misi.fase === 'mendarat_tower') {
        heli.position.y = Math.max(yDudukTower,
          heli.position.y + (yDudukTower - heli.position.y) * Math.min(1, dt * 0.55));
        if (Math.abs(heli.position.y - yDudukTower) < 0.05) {
          heli.position.y = yDudukTower;
          if (misi.towerSentuhPada === null || misi.towerSentuhPada === undefined) {
            misi.towerSentuhPada = t;
            _sarHud('🚁 Helikopter SAR mendarat di helipad Ryulab City Tower — cek pad & siaga');
          } else if (t - misi.towerSentuhPada > 4) {
            _sarFase(misi, 'terbang', LEG[Math.min(misi.langkah, LEG.length - 1)][2]);
          }
        }
      } else {
        const yClearTower = yDudukTower + 12.5;
        heli.position.y += (yClearTower - heli.position.y) * Math.min(1, dt * 0.8);
        if (heli.position.y > yClearTower - 0.6) {
          _sarFase(misi, 'terbang', LEG[Math.min(misi.langkah, LEG.length - 1)][2]);
        }
      }
    } else if (misi.fase === 'mendarat') {
      heli.position.y += (_sar.posHeliAwal.y - heli.position.y) * Math.min(1, dt * 0.8);
      heli.position.x += (_sar.posHeliAwal.x - heli.position.x) * Math.min(1, dt * 0.8);
      heli.position.z += (_sar.posHeliAwal.z - heli.position.z) * Math.min(1, dt * 0.8);
      _sarPersonelDiHeli(waktu, false);
      if (Math.abs(heli.position.y - _sar.posHeliAwal.y) < 0.18) {
        heli.rotation.y = _sar.posHeliAwal.ry;
        _sarAturSearchlight(false);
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
