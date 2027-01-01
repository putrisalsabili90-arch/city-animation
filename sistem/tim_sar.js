// ============================================================================
// SISTEM MISI TIM SAR (sistem/tim_sar.js)
// Tim SAR punya tugas jelas bergilir, bukan idle di posko:
//   siaga+briefing -> patroli -> TENGELAM (perahu karet ke danau, penyelamat
//   berenang + pelampung cincin/tali, korban diangkat, pertolongan pertama)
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
const SAR_DANAU_TEPI = { x: -218, z: 148 };
const SAR_DANAU_KORBAN = { x: -238, z: 176 };
const SAR_GUNUNG_DASAR = { x: -208, z: -208 };
const SAR_GUNUNG_KORBAN = { x: -248, z: -246 };
const SAR_TITIK_KECELAKAAN = { x: 206, z: -64 };
const SAR_SERAH_AMBULANS = { x: 232, z: -70 };
const SAR_MUKA_AIR = -1.2;

let _sar = null;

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
    heliSar = buatProperti('helikopterSar', THREE, grupDunia, { x: SAR_POSKO.x - 16, y: 0.14, z: SAR_POSKO.z + 12, tanpaLOD: true });
  }
  if (!mobilSar) { mobilSar = new THREE.Group(); grupDunia.add(mobilSar); }
  if (!heliSar) { heliSar = new THREE.Group(); grupDunia.add(heliSar); }
  const posMobilAwal = { x: mobilSar.position.x, y: mobilSar.position.y, z: mobilSar.position.z, ry: mobilSar.rotation.y };
  const posHeliAwal = { x: heliSar.position.x, y: heliSar.position.y, z: heliSar.position.z, ry: heliSar.rotation.y };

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

  _sar = {
    THREE, grupDunia, personel, korban, anjing, kakiAnjing, perahu, posPerahuAwal,
    tandu, posTanduAwal, mobilSar, heliSar, posMobilAwal, posHeliAwal, pelampung, tali, kerucutSenter, lampuSenter, taliLatihan, hud, ekorAnjing: ekor, kepalaAnjing, telingaAnjing, lututAnjing,
    posSiaga, misi: null, jeda: 18, indeksJadwal: 0, totalMisi: 0, waktu: 0
  };
  return _sar;
}

const SAR_JADWAL = ['patroli', 'tenggelam', 'latihan_tali', 'orang_hilang', 'evakuasi_udara', 'evakuasi_kecelakaan'];
const SAR_JUDUL = {
  siaga: '🛟 Tim SAR siaga — briefing & cek peralatan di posko',
  patroli: '🛟 Tim SAR patroli keliling posko & helipad',
  tenggelam: '🆘 LAPORAN: orang tenggelam di Danau — Tim SAR berangkat!',
  latihan_tali: '🧗 Tim SAR latihan tali & rappelling di menara pantau',
  orang_hilang: '🆘 LAPORAN: pendaki hilang di Gunung — tim pencari berangkat!',
  evakuasi_kecelakaan: '🆘 LAPORAN: korban kecelakaan — Tim SAR evakuasi dengan tandu!',
  evakuasi_udara: '🚁 LAPORAN: korban di gunung — Helikopter SAR evakuasi hoist!'
};

function _sarHud(teks) { if (_sar && _sar.hud) _sar.hud.textContent = teks; }
function _sarFase(misi, fase, teksHud) {
  misi.fase = fase; misi.timer = 0;
  if (teksHud) _sarHud(teksHud);
}
function _sarSembunyiPeralatan() {
  _sar.pelampung.visible = false;
  _sar.tali.visible = false;
  _sar.taliLatihan.visible = false;
  for (const k of _sar.kerucutSenter) k.visible = false;
  _sar.lampuSenter.intensity = 0;
}
function _sarMulaiMisi(jenis) {
  const misi = { jenis, fase: 'berangkat', timer: 0, langkah: 0 };
  _sar.misi = misi;
  _sarHud(SAR_JUDUL[jenis] || SAR_JUDUL.siaga);
  if (jenis === 'tenggelam') {
    _sar.korban.visible = true;
    _sar.korban.position.set(SAR_DANAU_KORBAN.x, SAR_MUKA_AIR + 0.35, SAR_DANAU_KORBAN.z);
  } else if (jenis === 'orang_hilang') {
    _sar.korban.visible = true;
    _sar.korban.position.set(SAR_GUNUNG_KORBAN.x, _sarTanah(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z), SAR_GUNUNG_KORBAN.z);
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
  _sar.jeda = 26;
  _sar.korban.visible = false;
  _sarSembunyiPeralatan();
  _sar.perahu.position.set(_sar.posPerahuAwal.x, _sar.posPerahuAwal.y, _sar.posPerahuAwal.z);
  _sar.perahu.rotation.set(0, _sar.posPerahuAwal.ry, 0);
  _sar.mobilSar.position.set(_sar.posMobilAwal.x, _sar.posMobilAwal.y, _sar.posMobilAwal.z);
  _sar.mobilSar.rotation.set(0, _sar.posMobilAwal.ry, 0);
  _sar.heliSar.position.set(_sar.posHeliAwal.x, _sar.posHeliAwal.y, _sar.posHeliAwal.z);
  _sar.heliSar.rotation.set(0, _sar.posHeliAwal.ry, 0);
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
  const diPerahu = misi && misi.jenis === 'tenggelam' &&
    ['meluncur', 'ke_korban', 'berenang', 'angkat', 'ke_tepi', 'kembali'].includes(misi.fase);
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
    const kec = Math.abs(kdP.kecepatan || 0) || (_sar.misi && _sar.misi.jenis === 'tenggelam' ? 8 : 0);
    if (kdP.aturWake) kdP.aturWake(kec);
    if (kdP.perbaruiWake) kdP.perbaruiWake(dt, kec);
  }
  const kdH = _sar.heliSar && _sar.heliSar.userData.kendaraan;
  if (kdH && (_sar.misi && _sar.misi.jenis === 'evakuasi_udara')) {
    kdH.kecepatanRotor = Math.min(30, (kdH.kecepatanRotor || 0) + dt * 14);
    if (kdH.rotorMain) kdH.rotorMain.rotation.y += dt * kdH.kecepatanRotor;
    if (kdH.rotorTail) kdH.rotorTail.rotation.z += dt * kdH.kecepatanRotor * 1.3;
    const kedip = Math.sin(waktu * 9) > 0.55;
    for (const st of [...(kdH.strobo || []), ...(kdH.beacon || [])]) {
      if (st.bahan && st.bahan.emissive) st.bahan.emissive.setHex(kedip ? (st.warna || 0xffffff) : 0x111111);
    }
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
  const sampai = _sarGerak(_sar.mobilSar, tx, tz, kecepatan, dt, 'tanah');
  const ry = _sar.mobilSar.rotation.y;
  const duduk = [[0.52, 0.72], [-0.52, 0.72], [0.52, -0.55], [-0.52, -0.55]];
  _sar.personel.forEach((ak, i) => {
    const [ox, oz] = duduk[i];
    ak.position.set(
      _sar.mobilSar.position.x + ox * Math.cos(ry) + oz * Math.sin(ry),
      _sar.mobilSar.position.y + 0.55,
      _sar.mobilSar.position.z - ox * Math.sin(ry) + oz * Math.cos(ry));
    ak.rotation.y = ry;
    _sarAnim(ak, i === 0 ? 'kemudi_perahu' : 'diam', waktu + i * 0.3);
  });
  _sar.anjing.position.set(_sar.mobilSar.position.x, _sar.mobilSar.position.y + 0.75, _sar.mobilSar.position.z - 1.9 * Math.cos(ry));
  if (sampai) { misi.naikMobil = false; }
  return sampai;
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
      let jenis = SAR_JADWAL[_sar.indeksJadwal % SAR_JADWAL.length];
      // Evakuasi kecelakaan tidak menabrak misi medis yang sedang berjalan
      if (jenis === 'evakuasi_kecelakaan' && typeof apakahMedisAktif === 'function' && apakahMedisAktif()) {
        jenis = 'patroli';
      } else {
        _sar.indeksJadwal++;
      }
      _sarMulaiMisi(jenis);
    }
    return { status: 'siaga', totalMisi: _sar.totalMisi };
  }

  const misi = _sar.misi;
  misi.timer += dt;
  const t = misi.timer;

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

  else if (misi.jenis === 'tenggelam') {
    _sarAnim(_sar.korban, misi.fase === 'pertolongan' || misi.fase === 'kembali' ? 'terkapar_tandu' : 'korban_tenggelam', waktu);
    if (misi.fase === 'berangkat') {
      // Lari ke perahu, naik, lalu perahu meluncur ke danau (kecepatan misi)
      const naik = _sarFormasi(_sar.perahu.position.x, _sar.perahu.position.z + 3.2, 6.5, dt, 'lari', waktu);
      if (naik) _sarFase(misi, 'meluncur', '🚤 Perahu karet SAR meluncur ke Danau');
    } else if (misi.fase === 'meluncur') {
      const sampai = _sarGerak(_sar.perahu, SAR_DANAU_TEPI.x, SAR_DANAU_TEPI.z, 30, dt,
        Math.max(_sarTanah(_sar.perahu.position.x, _sar.perahu.position.z, -0.4), SAR_MUKA_AIR + 0.35));
      P.forEach((ak, i) => {
        ak.position.set(_sar.perahu.position.x + (i % 2 ? 0.45 : -0.45),
          _sar.perahu.position.y + 0.55, _sar.perahu.position.z + (i < 2 ? 0.7 : -0.7));
        ak.rotation.y = _sar.perahu.rotation.y;
        _sarAnim(ak, i === 0 ? 'kemudi_perahu' : 'dayung_perahu', waktu + i * 0.3);
      });
      if (sampai) _sarFase(misi, 'ke_korban', '🚤 Perahu mendekati korban tenggelam');
    } else if (misi.fase === 'ke_korban') {
      const sampai = _sarGerak(_sar.perahu, SAR_DANAU_KORBAN.x + 3.2, SAR_DANAU_KORBAN.z, 5.5, dt, SAR_MUKA_AIR + 0.35);
      P.forEach((ak, i) => {
        ak.position.set(_sar.perahu.position.x + (i % 2 ? 0.45 : -0.45),
          _sar.perahu.position.y + 0.55, _sar.perahu.position.z + (i < 2 ? 0.7 : -0.7));
        ak.rotation.y = _sar.perahu.rotation.y;
        _sarAnim(ak, i === 0 ? 'kemudi_perahu' : 'dayung_perahu', waktu + i * 0.3);
      });
      if (sampai) {
        _sar.pelampung.visible = true;
        _sar.tali.visible = true;
        _sarFase(misi, 'berenang', '🏊 Penyelamat berenang membawa pelampung cincin & tali');
      }
    } else if (misi.fase === 'berenang') {
      // Personel 2 berenang ke korban, pelampung meluncur di air, tali terhubung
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
      if (sampai && t > 3.5) _sarFase(misi, 'angkat', '🛟 Korban diangkat ke perahu karet');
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
        _sarFase(misi, 'ke_tepi', '🚤 Korban dibawa ke tepi danau');
      }
    } else if (misi.fase === 'ke_tepi') {
      const sampai = _sarGerak(_sar.perahu, SAR_DANAU_TEPI.x, SAR_DANAU_TEPI.z, 6.5, dt, SAR_MUKA_AIR + 0.35);
      _sar.korban.position.set(_sar.perahu.position.x, _sar.perahu.position.y + 0.85, _sar.perahu.position.z);
      P.forEach((ak, i) => {
        ak.position.set(_sar.perahu.position.x + (i % 2 ? 0.5 : -0.5),
          _sar.perahu.position.y + 0.55, _sar.perahu.position.z + (i < 2 ? 0.9 : -0.9));
        ak.rotation.y = _sar.perahu.rotation.y;
        _sarAnim(ak, i === 0 ? 'kemudi_perahu' : (i === 3 ? 'pertolongan_pertama' : 'dayung_perahu'), waktu + i * 0.3);
      });
      if (sampai) _sarFase(misi, 'pertolongan', '⛑️ Pertolongan pertama di tepi danau');
    } else if (misi.fase === 'pertolongan') {
      _sar.korban.position.set(SAR_DANAU_TEPI.x + 2.2, _sarTanah(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z), SAR_DANAU_TEPI.z);
      _sarFormasi(SAR_DANAU_TEPI.x + 2.2, SAR_DANAU_TEPI.z + 1.6, 3.4, dt, 'jalan', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sarAnim(P[0], 'lapor_radio_ht', waktu);
      if (t > 7) _sarFase(misi, 'kembali', '✅ Korban tenggelam selamat — Tim SAR kembali ke posko');
    } else if (misi.fase === 'kembali') {
      _sar.korban.visible = false;
      const sampai = _sarGerak(_sar.perahu, _sar.posPerahuAwal.x, _sar.posPerahuAwal.z, 30, dt,
        Math.max(_sarTanah(_sar.perahu.position.x, _sar.perahu.position.z, -0.4), SAR_MUKA_AIR + 0.35));
      P.forEach((ak, i) => {
        ak.position.set(_sar.perahu.position.x + (i % 2 ? 0.45 : -0.45),
          _sar.perahu.position.y + 0.55, _sar.perahu.position.z + (i < 2 ? 0.7 : -0.7));
        ak.rotation.y = _sar.perahu.rotation.y;
        _sarAnim(ak, i === 0 ? 'kemudi_perahu' : 'dayung_perahu', waktu + i * 0.3);
      });
      if (sampai) _sarSelesaiMisi('✅ Misi penyelamatan danau selesai — siaga kembali');
    }
  }

  else if (misi.jenis === 'orang_hilang') {
    _sarAnim(_sar.korban, misi.fase === 'evakuasi' || misi.fase === 'kembali' ? 'terkapar_tandu' : 'lambai', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarNaikMobil(misi, SAR_GUNUNG_DASAR.x, SAR_GUNUNG_DASAR.z, 26, dt, waktu)) {
        _sarAturStrobo(false);
        _sarFase(misi, 'menyisir', '🔦 Tim pencari menyisir lereng gunung dengan senter & anjing pelacak');
      }
    } else if (misi.fase === 'menyisir') {
      // Sapuan zigzag naik lereng menuju titik korban
      const titikSisir = [
        [-222, -222], [-236, -218], [-230, -234], [-244, -230], [SAR_GUNUNG_KORBAN.x + 3, SAR_GUNUNG_KORBAN.z + 2]
      ];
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
      _sarFormasi(SAR_GUNUNG_KORBAN.x + 1.6, SAR_GUNUNG_KORBAN.z + 1.6, 3.2, dt, 'jalan', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sarAnim(P[0], 'lapor_radio_ht', waktu);
      _sar.tandu.position.set(SAR_GUNUNG_KORBAN.x, _sarTanah(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z), SAR_GUNUNG_KORBAN.z);
      if (t > 6) _sarFase(misi, 'evakuasi', '🛏️ Evakuasi tandu menuruni gunung');
    } else if (misi.fase === 'evakuasi') {
      // Dua personel menggotong tandu, dua mengawal, anjing di depan
      const sampaiA = _sarGerak(P[0], SAR_GUNUNG_DASAR.x - 0.9, SAR_GUNUNG_DASAR.z, 4.2, dt);
      const sampaiB = _sarGerak(P[1], SAR_GUNUNG_DASAR.x + 0.9, SAR_GUNUNG_DASAR.z - 1.8, 4.2, dt);
      _sarGerak(P[2], SAR_GUNUNG_DASAR.x + 2.4, SAR_GUNUNG_DASAR.z + 1.2, 4.6, dt);
      _sarGerak(P[3], SAR_GUNUNG_DASAR.x - 2.4, SAR_GUNUNG_DASAR.z + 1.2, 4.6, dt);
      _sarAnim(P[0], 'gotong_tandu', waktu);
      _sarAnim(P[1], 'gotong_tandu', waktu + 0.4);
      _sarAnim(P[2], 'menyisir_senter', waktu);
      _sarAnim(P[3], 'jalan', waktu);
      _sarTanduIkutPemimpin();
      _sarKorbanDiTandu();
      if (sampaiA && sampaiB) _sarFase(misi, 'kembali', '✅ Pendaki terevakuasi — Tim SAR kembali ke posko');
    } else if (misi.fase === 'kembali') {
      _sar.korban.visible = false;
      if (_sarNaikMobil(misi, _sar.posMobilAwal.x, _sar.posMobilAwal.z, 26, dt, waktu)) {
        _sarSelesaiMisi('✅ Misi pencarian gunung selesai — siaga kembali');
      }
    }
  }

  else if (misi.jenis === 'evakuasi_udara') {
    const heli = _sar.heliSar, kdH = heli.userData.kendaraan || {};
    const hoverY = _sarTanah(SAR_GUNUNG_KORBAN.x, SAR_GUNUNG_KORBAN.z) + 16;
    _sarAnim(_sar.korban, misi.fase === 'hoist_naik' || misi.fase === 'pulang' ? 'terkapar_tandu' : 'lambai', waktu);
    if (misi.fase === 'berangkat') {
      if (_sarFormasi(heli.position.x + 3, heli.position.z, 6.5, dt, 'lari', waktu)) {
        if (kdH.aturSearchlight) kdH.aturSearchlight(true);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(1);
        _sarFase(misi, 'terbang', '🚁 Helikopter SAR lepas landas menuju gunung');
      }
    } else if (misi.fase === 'terbang') {
      heli.position.y += (hoverY - heli.position.y) * Math.min(1, dt * 0.5);
      const sampai = _sarGerak(heli, SAR_GUNUNG_KORBAN.x + 2, SAR_GUNUNG_KORBAN.z, 30, dt, heli.position.y);
      P.forEach((ak, i) => {
        ak.position.set(heli.position.x + (i % 2 ? 0.5 : -0.5), heli.position.y + 0.7, heli.position.z + (i < 2 ? 0.5 : -0.8));
        ak.rotation.y = heli.rotation.y;
        _sarAnim(ak, i === 0 ? 'kemudi_perahu' : 'lapor_radio_ht', waktu + i * 0.3);
      });
      if (sampai && Math.abs(heli.position.y - hoverY) < 1.5) _sarFase(misi, 'hoist_turun', '🪢 Tandu hoist diturunkan ke korban');
    } else if (misi.fase === 'hoist_turun') {
      const p = Math.min(1, t / 7);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      if (p >= 1) _sarFase(misi, 'hoist_naik', '🪢 Korban diangkat dengan hoist ke helikopter');
    } else if (misi.fase === 'hoist_naik') {
      const p = Math.max(0, 1 - t / 7);
      if (kdH.aturHoist) kdH.aturHoist(p);
      _sar.korban.position.set(heli.position.x + 1.6, heli.position.y + 1.7 - p * 7.5, heli.position.z);
      _sarAnim(P[1], 'angkat_korban_air', waktu);
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      if (p <= 0) _sarFase(misi, 'pulang', '🚁 Korban di kabin — helikopter kembali ke posko');
    } else if (misi.fase === 'pulang') {
      const sampai = _sarGerak(heli, _sar.posHeliAwal.x, _sar.posHeliAwal.z, 30, dt, Math.max(heli.position.y, 14));
      _sar.korban.position.set(heli.position.x, heli.position.y + 0.9, heli.position.z - 0.6);
      P.forEach((ak, i) => {
        ak.position.set(heli.position.x + (i % 2 ? 0.5 : -0.5), heli.position.y + 0.7, heli.position.z + (i < 2 ? 0.5 : -0.8));
        ak.rotation.y = heli.rotation.y;
        _sarAnim(ak, i === 0 ? 'kemudi_perahu' : 'pertolongan_pertama', waktu + i * 0.3);
      });
      if (sampai) _sarFase(misi, 'mendarat', '🚁 Helikopter SAR mendarat di helipad posko');
    } else if (misi.fase === 'mendarat') {
      heli.position.y += (_sar.posHeliAwal.y - heli.position.y) * Math.min(1, dt * 0.8);
      if (Math.abs(heli.position.y - _sar.posHeliAwal.y) < 0.15) {
        if (kdH.aturSearchlight) kdH.aturSearchlight(false);
        if (kdH.aturPintuGeser) kdH.aturPintuGeser(0);
        kdH.kecepatanRotor = 0;
        _sarSelesaiMisi('✅ Evakuasi udara selesai — siaga kembali');
      }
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
      if (t > 4.5) _sarFase(misi, 'gotong', '🛏️ Tandu digotong ke titik serah ambulans');
    } else if (misi.fase === 'gotong') {
      const sampaiA = _sarGerak(P[0], SAR_SERAH_AMBULANS.x - 0.9, SAR_SERAH_AMBULANS.z, 4.4, dt);
      const sampaiB = _sarGerak(P[1], SAR_SERAH_AMBULANS.x + 0.9, SAR_SERAH_AMBULANS.z - 1.8, 4.4, dt);
      _sarGerak(P[2], SAR_SERAH_AMBULANS.x + 2.6, SAR_SERAH_AMBULANS.z + 1.2, 4.8, dt);
      _sarGerak(P[3], SAR_SERAH_AMBULANS.x - 2.6, SAR_SERAH_AMBULANS.z + 1.2, 4.8, dt);
      _sarAnim(P[0], 'gotong_tandu', waktu);
      _sarAnim(P[1], 'gotong_tandu', waktu + 0.4);
      _sarAnim(P[2], 'jalan', waktu);
      _sarAnim(P[3], 'jalan', waktu + 0.5);
      _sarTanduIkutPemimpin();
      _sarKorbanDiTandu();
      if (sampaiA && sampaiB) _sarFase(misi, 'serah', '🚑 Serah terima korban ke ambulans');
    } else if (misi.fase === 'serah') {
      _sarAnim(P[3], 'pertolongan_pertama', waktu);
      _sarAnim(P[0], 'lapor_radio_ht', waktu);
      _sarAnim(P[1], 'briefing_sar', waktu);
      if (t > 5) _sarFase(misi, 'kembali', '✅ Korban terserah ke ambulans — kembali siaga');
    } else if (misi.fase === 'kembali') {
      _sar.korban.visible = false;
      if (_sarNaikMobil(misi, _sar.posMobilAwal.x, _sar.posMobilAwal.z, 24, dt, waktu)) {
        _sarSelesaiMisi('✅ Evakuasi kecelakaan selesai — siaga kembali');
      }
    }
  }

  _sarAnjingIkutTim(dt, waktu);
  _sarEfekKendaraan(dt, waktu);
  return { status: misi.jenis, fase: misi.fase, totalMisi: _sar.totalMisi };
}
