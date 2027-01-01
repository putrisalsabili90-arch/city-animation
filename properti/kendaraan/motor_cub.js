// Properti Motor Cub klasik gaya Honda C70, proporsi hasil analisis model 3D user
// (docs/analisis-c70.md): panjang 1,88m, wheelbase 1,25m, roda Ø0,60m, jok 0,81m,
// leg shield 0,63m, stang 1,03m, puncak spion 1,19m. Dibangun procedural mengikuti
// angka pengukuran model, bukan menyalin vertex/mesh-nya.
// rangka step-through dengan leg shield besar krem melengkung, dek tengah rendah, bodi belakang
// membulat berwarna, headlamp bulat chrome, spion bulat bertangkai, roda jari-jari rem tromol,
// mesin horizontal silver bersirip, knalpot chrome rendah, cover rantai tertutup, rak belakang chrome.
// Dibangun procedural terinspirasi referensi user, bukan salinan model/aset Sketchfab.
// Pilihan warna bodi (opsi.warna): merah, hijau, biru, kuning — leg shield tetap krem.
const WARNA_MOTOR_CUB = [
  { nama: 'merah', hex: 0xc1272d },
  { nama: 'hijau', hex: 0x1e7a46 },
  { nama: 'biru', hex: 0x1d5fa8 },
  { nama: 'kuning', hex: 0xe8a91f }
];


// --- Integrasi GLB procedural (assets/motor_cub.glb, tools/buat_cub_glb.py) ---
// Model hasil edit file C70 unggahan user (tools/edit_cub_glb.py):
// GLB dengan node bernama (RodaDepan,
// RodaBelakang, Kemudi, Bodi, Jok, Mesin, Knalpot, ...). Instans dibangun
// procedural dulu sebagai fallback; begitu GLB termuat, visual procedural
// disembunyikan dan node GLB dipasang ke kerangka kontrak kendaraan yang
// sama (porosWheelie/bodi/porosKemudi/roda spin/standar), jadi NPC parkir
// dan traffic tetap bekerja. Warna bodi = tekstur base color asli C70
// (merah persis referensi; hijau/biru/kuning hue-shift piksel merah).
const _instansCubGLB = [];
let _modelCubGLB = null;
let _janjiCubGLB = null;

function _meshPertamaGLB(node) {
  let hasil = null;
  if (node && typeof node.traverse === 'function') {
    node.traverse((o) => { if (!hasil && o.isMesh) hasil = o; });
  }
  return hasil;
}

function _terapkanCubGLB(inst) {
  if (inst.terpasang || !_modelCubGLB) return;
  const salinan = _modelCubGLB.buatSalinan(inst.cat);
  const N = salinan.node;
  if (!N.Bodi || !N.Kemudi || !N.RodaDepan || !N.RodaBelakang) return;
  const kd = inst.g.userData.kendaraan;
  // Sembunyikan visual procedural, pertahankan efek (api, halo, sorot, plat).
  // Plat procedural tidak dipertahankan: model GLB sudah berplat
  // "D 7474 NG", plat kedua membuat plat ganda di belakang.
  const pertahankan = new Set([inst.apiTurbo, inst.pendarRem,
    inst.sorotDepan, inst.ringLampu, inst.lampuDepanMesh,
    ...(inst.stepMotor || [])]);
  [inst.bodi, inst.forkAtasGrup, inst.wadahDepan, inst.lenganAyun,
   inst.standar].forEach((grup) => {
    if (grup && typeof grup.traverse === 'function') {
      grup.traverse((o) => {
        if (o.isMesh && !pertahankan.has(o)) o.visible = false;
      });
    }
  });
  // Node bodi: geometri GLB sudah dalam koordinat kendaraan (tanah y=0).
  ['Bodi', 'LegShield', 'Jok', 'Mesin', 'Knalpot', 'RakBelakang',
   'DetailBuritan', 'StandarTengah'].forEach((nama) => {
    if (N[nama]) inst.bodi.add(N[nama]);
  });
  if (N.LampuRem) {
    inst.bodi.add(N.LampuRem);
    const meshRem = _meshPertamaGLB(N.LampuRem);
    // Material kini tekstur asli C70; mesh pertama node LampuRem dipakai.
    let meshMerah = null;
    N.LampuRem.traverse((o) => {
      if (o.isMesh && o.material && o.material.name === 'MerahLampuBelakang') {
        meshMerah = o;
      }
    });
    const meshLampuRem = meshMerah || meshRem;
    if (meshLampuRem) {
      // Material tekstur atlas dibagi jok/bodi/leg shield; klon khusus
      // lampu rem agar emissive merah saat menyala tidak mewarnai jok
      // dan sayap krem jadi pink.
      if (meshLampuRem.material &&
          typeof meshLampuRem.material.clone === 'function') {
        meshLampuRem.material = meshLampuRem.material.clone();
        meshLampuRem.material.name = 'LampuRemCubKhusus';
      }
      kd.lampuRem = [meshLampuRem];
    }
  }
  if (N.PegasBelakang) {
    inst.bodi.add(N.PegasBelakang);
    kd.suspensi.pegasBelakang = N.PegasBelakang;
  }
  if (N.Standar) {
    N.Standar.position.set(0, 0, 0);
    inst.standar.add(N.Standar);
  }
  if (N.LenganAyun) {
    N.LenganAyun.position.set(0, 0, 0);
    inst.lenganAyun.add(N.LenganAyun);
  }
  // Roda: node GLB jadi grup spin kontrak (putaran sumbu X).
  const pasangRoda = (nodeGLB, induk, indeks) => {
    if (!nodeGLB) return;
    const lama = kd.rodaSemua[indeks] && kd.rodaSemua[indeks].spin;
    nodeGLB.position.set(0, 0, 0);
    if (lama && lama.rotation) nodeGLB.rotation.x = lama.rotation.x;
    induk.add(nodeGLB);
    if (kd.rodaSemua[indeks]) kd.rodaSemua[indeks].spin = nodeGLB;
  };
  pasangRoda(N.RodaBelakang, inst.lenganAyun, 1);
  // Kemudi: ForkBawah ikut wadah roda, KepalaKemudi ikut fork atas suspensi.
  if (N.ForkBawah) {
    N.ForkBawah.position.set(0, -inst.radiusRoda, 0);
    inst.wadahDepan.add(N.ForkBawah);
  }
  pasangRoda(N.RodaDepan, inst.wadahDepan, 0);
  if (N.KepalaKemudi) inst.forkAtasGrup.add(N.KepalaKemudi);
  if (N.LampuDepan) {
    // Node lampu GLB wajib dipasang ke kemudi; sebelumnya hanya dirujuk
    // kd.lampuDepan tanpa ditambahkan ke scene sehingga lampu tak tampil.
    inst.forkAtasGrup.add(N.LampuDepan);
    let meshLampu = null;
    N.LampuDepan.traverse((o) => {
      if (o.isMesh && o.material && o.material.name === 'KacaLampu') {
        meshLampu = o;
      }
    });
    if (!meshLampu) meshLampu = _meshPertamaGLB(N.LampuDepan);
    // Kaca procedural dipertahankan untuk emissive tombol L agar tekstur
    // GLB tidak tercuci; mesh GLB tetap tampil di belakang ring chrome.
    if (meshLampu && !inst.lampuDepanMesh) kd.lampuDepan = [meshLampu];
  }
  inst.terpasang = true;
  inst.g.userData.motorCub.glb = true;
  inst.g.userData.motorCub.nodeGLB = N;
}

function _daftarCubGLB(inst) {
  _instansCubGLB.push(inst);
  if (_modelCubGLB) {
    _terapkanCubGLB(inst);
    return;
  }
  if (_janjiCubGLB) return;
  if (typeof muatModelGLB !== 'function' || typeof fetch !== 'function') return;
  _janjiCubGLB = muatModelGLB(inst.THREE,
    'assets/motor_cub.glb?v=20270101k')
    .then((model) => {
      _modelCubGLB = model;
      _instansCubGLB.forEach(_terapkanCubGLB);
    })
    .catch((err) => {
      // Fallback procedural tetap tampil.
      if (typeof console !== 'undefined') {
        console.warn('Motor Cub GLB gagal dimuat, pakai procedural:', err);
      }
    });
}

const _geoMotorCubCache = new WeakMap();

function _ambilGeometriMotorCub(THREE) {
  if (_geoMotorCubCache.has(THREE)) return _geoMotorCubCache.get(THREE);
  const res = { legShield: null, bodiBelakang: null, jok: null, coverRantai: null, batok: null };
  if (typeof THREE.Shape !== 'function' || typeof THREE.ExtrudeGeometry !== 'function') {
    _geoMotorCubCache.set(THREE, res);
    return res;
  }

  // Profil samping (x bentuk = z kendaraan, y = tinggi), diekstrusi selebar bodi lalu diputar.
  const buatEkstrusi = (gambar, kedalaman, tebalBevel, ukuranBevel) => {
    const s = new THREE.Shape();
    gambar(s);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: kedalaman,
      bevelEnabled: tebalBevel > 0,
      bevelThickness: tebalBevel,
      bevelSize: ukuranBevel,
      bevelSegments: 4,
      curveSegments: 14
    });
    if (typeof g.translate === 'function') g.translate(0, 0, -kedalaman * 0.5);
    if (typeof g.computeVertexNormals === 'function') g.computeVertexNormals();
    if (typeof g.rotateY === 'function') g.rotateY(-Math.PI / 2);
    return g;
  };

  // Leg shield krem besar melengkung khas Cub: dari dek rendah naik melengkung ke leher kemudi.
  // Leg shield model: puncak hanya 0,63 di z~0,15, muka melengkung ke dek 0,21.
  res.legShield = buatEkstrusi((s) => {
    s.moveTo(-0.02, 0.18);
    s.quadraticCurveTo(0.30, 0.16, 0.44, 0.28);
    s.quadraticCurveTo(0.52, 0.42, 0.46, 0.56);
    s.quadraticCurveTo(0.40, 0.66, 0.26, 0.65);
    s.quadraticCurveTo(0.16, 0.60, 0.14, 0.42);
    s.quadraticCurveTo(0.12, 0.28, 0.05, 0.22);
    s.quadraticCurveTo(0.0, 0.19, -0.02, 0.18);
  }, 0.24, 0.055, 0.045);

  // Bodi belakang membulat berwarna: tangki di bawah jok menyatu ke buritan dan spakbor belakang.
  res.bodiBelakang = buatEkstrusi((s) => {
    s.moveTo(0.14, 0.32);
    s.quadraticCurveTo(0.08, 0.56, 0.0, 0.72);
    s.lineTo(-0.58, 0.76);
    s.quadraticCurveTo(-0.84, 0.76, -0.92, 0.62);
    s.quadraticCurveTo(-0.96, 0.48, -0.88, 0.40);
    s.quadraticCurveTo(-0.62, 0.30, -0.30, 0.30);
    s.quadraticCurveTo(0.0, 0.30, 0.14, 0.32);
  }, 0.23, 0.045, 0.038);

  // Jok panjang hitam membulat, permukaan pengendara y ~0,78.
  // Jok model: permukaan 0,81, panjang z -0,73..-0,02.
  res.jok = buatEkstrusi((s) => {
    s.moveTo(0.04, 0.72);
    s.quadraticCurveTo(0.05, 0.80, -0.04, 0.81);
    s.lineTo(-0.62, 0.81);
    s.quadraticCurveTo(-0.74, 0.81, -0.74, 0.75);
    s.quadraticCurveTo(-0.74, 0.70, -0.62, 0.70);
    s.lineTo(-0.04, 0.69);
    s.quadraticCurveTo(0.03, 0.69, 0.04, 0.72);
  }, 0.21, 0.035, 0.030);

  // Cover rantai tertutup berwarna di sisi kiri, dari gir depan ke poros roda belakang.
  res.coverRantai = buatEkstrusi((s) => {
    s.moveTo(0.02, 0.24);
    s.quadraticCurveTo(0.06, 0.34, -0.04, 0.38);
    s.lineTo(-0.54, 0.40);
    s.quadraticCurveTo(-0.68, 0.40, -0.68, 0.31);
    s.quadraticCurveTo(-0.68, 0.22, -0.54, 0.22);
    s.lineTo(-0.06, 0.20);
    s.quadraticCurveTo(0.0, 0.20, 0.02, 0.24);
  }, 0.035, 0.012, 0.010);

  // Batok kepala kemudi berwarna tempat headlamp bulat menempel.
  res.batok = buatEkstrusi((s) => {
    s.moveTo(-0.10, 0.88);
    s.quadraticCurveTo(0.08, 0.86, 0.13, 0.96);
    s.quadraticCurveTo(0.12, 1.06, 0.0, 1.08);
    s.quadraticCurveTo(-0.12, 1.06, -0.13, 0.97);
    s.quadraticCurveTo(-0.13, 0.90, -0.10, 0.88);
  }, 0.17, 0.030, 0.024);

  _geoMotorCubCache.set(THREE, res);
  return res;
}

tambahProperti('motorCub', (g, opsi, { THREE, benda, bahan, kotak, tabung, kerucut, cincin, kanvas }) => {
  const cat = opsi.warna || WARNA_MOTOR_CUB[0].hex;
  const krem = 0xf2ead6;
  const chrome = 0xd8dee6;
  const silverMesin = 0xb9c0c8;
  const gelap = 0x1a1e24;
  const trimAbu = 0x39414c;
  const jokWarna = 0x23262b;
  const geo = _ambilGeometriMotorCub(THREE);
  g.userData.tipe = 'kendaraan';

  // Skala visual Cub diperbesar relatif pengendara chibi (tinggi 1,90 m)
  // agar proporsi seperti orang naik motor bebek; dimensi kontrak,
  // kursi, grip, dan titik masuk diskala konsisten di bawah.
  const SKALA_CUB = 1.22;
  const radiusRoda = 0.30;
  const zDepan = 0.612; // as depan model C70 hasil edit (origin tengah wheelbase)
  const zBelakang = -0.612;
  const porosWheelie = new THREE.Group();
  porosWheelie.position.set(0, radiusRoda, zBelakang);
  const skalaGrup = new THREE.Group();
  skalaGrup.scale.setScalar(SKALA_CUB);
  skalaGrup.add(porosWheelie);
  g.add(skalaGrup);

  const bodi = new THREE.Group();
  bodi.position.set(0, -radiusRoda, -zBelakang);
  porosWheelie.add(bodi);
  if (g.rotation) g.rotation.order = 'YXZ';

  // Roda jari-jari klasik: ban beralur, pelek chrome, 16 jari-jari, hub rem tromol besar.
  const buatRodaCub = (induk, lebarBan) => {
    const spin = new THREE.Group();
    induk.add(spin);
    const ban = cincin(spin, 0.238, 0.062, 12, 32, 0x171a1f, 0, 0, 0);
    ban.rotation.y = Math.PI / 2;
    ban.scale.set(1, 1, lebarBan / 0.13);
    // Alur ban: dua garis melingkar tipis di permukaan tapak.
    for (const dx of [-0.028, 0.028]) {
      const alur = cincin(spin, 0.297, 0.006, 6, 32, 0x2b3038, dx, 0, 0);
      alur.rotation.y = Math.PI / 2;
    }
    const pelek = cincin(spin, 0.208, 0.016, 8, 32, chrome, 0, 0, 0);
    pelek.rotation.y = Math.PI / 2;
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI * 2) / 24;
      const miring = (j % 2 === 0 ? 1 : -1) * 0.018;
      const jari = tabung(spin, 0.0028, 0.0028, 0.19, 5, chrome, miring, Math.cos(a) * 0.12, Math.sin(a) * 0.12);
      jari.rotation.x = a;
      jari.rotation.z = miring * 2.2;
    }
    const tromol = tabung(spin, 0.075, 0.075, lebarBan * 0.72, 18, silverMesin, 0, 0, 0);
    tromol.rotation.z = Math.PI / 2;
    const tutupTromol = tabung(spin, 0.058, 0.058, 0.016, 18, trimAbu, lebarBan * 0.40, 0, 0);
    tutupTromol.rotation.z = Math.PI / 2;
    const asRoda = tabung(spin, 0.014, 0.014, lebarBan * 1.5, 8, trimAbu, 0, 0, 0);
    asRoda.rotation.z = Math.PI / 2;
    return spin;
  };

  // 1. Leg shield krem, dek tengah rendah step-through, bodi belakang, jok.
  if (geo.legShield) {
    benda(bodi, geo.legShield, bahan(krem), 0, 0, 0);
    benda(bodi, geo.bodiBelakang, bahan(cat), 0, 0, 0);
    benda(bodi, geo.jok, bahan(jokWarna), 0, 0, 0);
  } else {
    kotak(bodi, 0.36, 0.72, 0.30, krem, 0, 0.58, 0.42).rotation.x = -0.22;
    kotak(bodi, 0.32, 0.42, 0.95, cat, 0, 0.52, -0.38);
    kotak(bodi, 0.27, 0.11, 0.78, jokWarna, 0, 0.75, -0.30);
  }
  // Strip chrome tengah leg shield + emblem kecil + karet dek kaki kiri-kanan.
  kotak(bodi, 0.035, 0.40, 0.02, chrome, 0, 0.45, 0.50).rotation.x = -0.22;
  kotak(bodi, 0.09, 0.07, 0.02, cat, 0, 0.60, 0.44).rotation.x = -0.35;
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.13, 0.025, 0.34, gelap, sx * 0.20, 0.215, 0.10);
    for (let k = 0; k < 4; k++) {
      kotak(bodi, 0.11, 0.012, 0.022, trimAbu, sx * 0.20, 0.232, -0.01 + k * 0.075);
    }
    // Strip samping bodi belakang + panel samping krem kecil khas Cub.
    kotak(bodi, 0.015, 0.045, 0.52, chrome, sx * 0.165, 0.60, -0.42);
    kotak(bodi, 0.015, 0.13, 0.30, krem, sx * 0.160, 0.48, -0.30);
  }
  // Tonjolan lutut leg shield kiri-kanan + list jok + tutup tangki di bawah jok depan.
  for (const sx of [-1, 1]) {
    const lutut = benda(bodi, new THREE.SphereGeometry(0.13, 18, 14), bahan(krem), sx * 0.15, 0.42, 0.34);
    if (lutut.scale) lutut.scale.set(0.55, 1.25, 1.05);
    kotak(bodi, 0.012, 0.02, 0.62, chrome, sx * 0.125, 0.725, -0.38);
  }
  const tutupTangki = tabung(bodi, 0.035, 0.035, 0.02, 14, chrome, 0, 0.735, -0.02);
  // Kepala silinder mesin menghadap depan bawah leg shield (khas Cub horizontal).
  const kepalaSilinder = tabung(bodi, 0.065, 0.075, 0.16, 12, silverMesin, 0, 0.32, 0.24);
  kepalaSilinder.rotation.x = Math.PI / 2 - 0.35;
  for (let f = 0; f < 4; f++) {
    kotak(bodi, 0.17, 0.014, 0.10, trimAbu, 0, 0.27 + f * 0.032, 0.27 - f * 0.012);
  }
  // Spakbor belakang menyatu buritan + mudflap kecil.
  const spakborBelakang = cincin(bodi, 0.335, 0.028, 8, 20, cat, 0, radiusRoda, zBelakang, Math.PI * 0.62);
  spakborBelakang.rotation.y = Math.PI / 2;
  spakborBelakang.rotation.x = 0.85;
  spakborBelakang.scale.set(1, 1, 2.0);
  kotak(bodi, 0.13, 0.14, 0.015, gelap, 0, 0.30, -0.945).rotation.x = 0.25;
  // Rangka tengah rendah penghubung leg shield ke bodi belakang (di bawah dek).
  kotak(bodi, 0.16, 0.14, 0.55, cat, 0, 0.30, 0.02);

  // 2. Mesin horizontal silver bersirip di tengah bawah + tutup bak mesin bulat.
  const blokMesin = tabung(bodi, 0.105, 0.105, 0.34, 14, silverMesin, 0, 0.30, 0.10);
  blokMesin.rotation.x = Math.PI / 2;
  for (let f = 0; f < 5; f++) {
    kotak(bodi, 0.24, 0.018, 0.20, trimAbu, 0, 0.24 + f * 0.035, 0.20);
  }
  for (const sx of [-1, 1]) {
    const bak = tabung(bodi, 0.095, 0.095, 0.035, 18, silverMesin, sx * 0.135, 0.28, -0.02);
    bak.rotation.z = Math.PI / 2;
    const baut = tabung(bodi, 0.022, 0.022, 0.02, 8, trimAbu, sx * 0.155, 0.28, -0.02);
    baut.rotation.z = Math.PI / 2;
  }
  // Kick starter kanan + pedal persneling kiri + pedal rem belakang kanan.
  const kick = tabung(bodi, 0.011, 0.011, 0.24, 6, chrome, 0.19, 0.30, -0.10);
  kick.rotation.x = 0.9;
  kotak(bodi, 0.035, 0.03, 0.11, gelap, 0.19, 0.22, -0.20);
  const persneling = tabung(bodi, 0.010, 0.010, 0.20, 6, chrome, -0.19, 0.26, 0.02);
  persneling.rotation.x = Math.PI / 2 - 0.25;
  kotak(bodi, 0.035, 0.028, 0.10, gelap, -0.19, 0.24, 0.12);
  const pedalRem = tabung(bodi, 0.010, 0.010, 0.18, 6, chrome, 0.19, 0.26, 0.04);
  pedalRem.rotation.x = Math.PI / 2 - 0.2;
  kotak(bodi, 0.04, 0.028, 0.09, gelap, 0.19, 0.25, 0.13);
  // Step/footpeg motor terlihat jelas di bawah sepatu pengendara:
  // permukaan atas y 0,282 (0,344 sesudah skala) di z -0,197 (-0,24
  // sesudah skala), sol sepatu pose duduk_cub tepat di atasnya.
  // Dipertahankan saat GLB terpasang agar tidak ikut disembunyikan.
  const stepMotor = [];
  for (const sx of [-1, 1]) {
    const pad = kotak(bodi, 0.15, 0.03, 0.30, gelap, sx * 0.221, 0.267, -0.197);
    stepMotor.push(pad);
    for (let k = 0; k < 5; k++) {
      stepMotor.push(kotak(bodi, 0.13, 0.012, 0.024, trimAbu,
        sx * 0.221, 0.285, -0.31 + k * 0.056));
    }
    const braket = tabung(bodi, 0.012, 0.012, 0.20, 6, chrome, sx * 0.16, 0.25, -0.197);
    braket.rotation.z = Math.PI / 2;
    stepMotor.push(braket);
  }

  // 3. Knalpot chrome rendah memanjang: leher dari mesin, muffler meruncing ke belakang kanan.
  const leherKnalpot = tabung(bodi, 0.026, 0.028, 0.42, 10, chrome, 0.14, 0.20, 0.02);
  leherKnalpot.rotation.x = Math.PI / 2 - 0.10;
  const muffler = tabung(bodi, 0.038, 0.058, 0.58, 14, chrome, 0.17, 0.24, -0.48);
  muffler.rotation.x = Math.PI / 2;
  const ujungMuffler = tabung(bodi, 0.040, 0.040, 0.05, 12, gelap, 0.17, 0.24, -0.79);
  ujungMuffler.rotation.x = Math.PI / 2;
  const apiTurbo = kerucut(bodi, 0.040, 0.24, 8, 0x38bdf8, 0.17, 0.24, -0.93, {
    emissive: 0x0ea5e9, opacity: 0.88, depthWrite: false
  });
  apiTurbo.rotation.x = -Math.PI / 2;
  apiTurbo.visible = false;

  // 4. Swingarm, shock belakang ganda berpegas, cover rantai kiri, spakbor belakang.
  const lenganAyun = new THREE.Group();
  lenganAyun.position.set(0, radiusRoda, zBelakang);
  // Wajib di dalam skalaGrup seperti bodi/roda depan: di luar grup,
  // ban belakang tak berskala dan tidak duduk pas di velg/spakbor
  // yang berskala x1,22.
  skalaGrup.add(lenganAyun);
  const rodaBelakang = buatRodaCub(lenganAyun, 0.11);
  for (const sx of [-1, 1]) {
    kotak(lenganAyun, 0.035, 0.05, 0.58, trimAbu, sx * 0.095, 0.02, 0.27).rotation.x = -0.04;
  }
  if (geo.coverRantai) {
    benda(bodi, geo.coverRantai, bahan(cat), -0.125, 0, 0);
  } else {
    kotak(bodi, 0.05, 0.17, 0.68, cat, -0.125, 0.30, -0.32);
  }
  const pegasBelakang = new THREE.Group();
  pegasBelakang.position.set(0, 0.68, -0.52);
  for (const sx of [-1, 1]) {
    const shock = tabung(pegasBelakang, 0.016, 0.016, 0.34, 8, chrome, sx * 0.145, -0.16, -0.03);
    shock.rotation.x = 0.18;
    for (let r = 0; r < 5; r++) {
      const lilitan = cincin(pegasBelakang, 0.030, 0.008, 6, 12, cat, sx * 0.145, -0.05 - r * 0.052, -0.012 - r * 0.010);
      lilitan.rotation.x = Math.PI / 2 - 0.18;
    }
    kotak(pegasBelakang, 0.045, 0.07, 0.045, gelap, sx * 0.145, 0.01, 0.0);
  }
  bodi.add(pegasBelakang);

  // 5. Rak belakang chrome, lampu belakang merah, sein belakang oranye, plat nomor.
  for (const dx of [-0.11, -0.055, 0, 0.055, 0.11]) {
    const jeruji = tabung(bodi, 0.008, 0.008, 0.30, 6, chrome, dx, 0.835, -0.80);
    jeruji.rotation.x = Math.PI / 2;
  }
  for (const dz of [-0.94, -0.80, -0.66]) {
    const palangRak = tabung(bodi, 0.008, 0.008, 0.27, 6, chrome, 0, 0.835, dz);
    palangRak.rotation.z = Math.PI / 2;
  }
  for (const sx of [-1, 1]) {
    tabung(bodi, 0.009, 0.009, 0.14, 6, chrome, sx * 0.11, 0.74, -0.90).rotation.x = 0.35;
  }
  const matLampuRem = new THREE.MeshLambertMaterial({ color: 0xdc2626, emissive: 0x3b080d });
  kotak(bodi, 0.13, 0.10, 0.035, chrome, 0, 0.66, -0.915);
  const lampuRem = benda(bodi, new THREE.BoxGeometry(0.105, 0.075, 0.035), matLampuRem, 0, 0.66, -0.935);
  const pendarRem = typeof buatHaloRem === 'function'
    ? buatHaloRem(THREE, bodi, { x: 0, y: 0.66, z: -0.97, ukuran: 0.52, warna: 0xff223d, opacity: 0.78 })
    : (() => {
        const p = kerucut(bodi, 0.30, 1.05, 12, 0xff2b43, 0, 0.66, -1.48, { emissive: 0xff1e38, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
        p.rotation.x = Math.PI / 2;
        p.visible = false;
        return p;
      })();
  for (const sx of [-1, 1]) {
    tabung(bodi, 0.009, 0.009, 0.09, 6, chrome, sx * 0.14, 0.64, -0.88).rotation.z = Math.PI / 2;
    const seinB = tabung(bodi, 0.030, 0.030, 0.045, 10, 0xf59e0b, sx * 0.20, 0.64, -0.88, { emissive: 0xb45309 });
    seinB.rotation.z = Math.PI / 2;
  }
  const platCub = kanvas(bodi, 0.17, 0.10, '#111418', (ctx, cw, ch) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    if (typeof ctx.strokeRect === 'function') ctx.strokeRect(4, 4, cw - 8, ch - 8);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('B 1970 CUB', cw / 2, ch / 2);
  }, 0, 0.47, -0.93, [170, 100]);
  platCub.rotation.y = Math.PI;
  platCub.rotation.x = 0.22;
  kotak(bodi, 0.04, 0.16, 0.035, gelap, 0, 0.55, -0.90).rotation.x = 0.4;

  // 6. Standar samping lipat: turun saat parkir, terlipat ke belakang saat dinaiki.
  const standar = new THREE.Group();
  standar.position.set(-0.15, 0.26, -0.08);
  tabung(standar, 0.011, 0.009, 0.25, 6, chrome, 0, -0.125, 0);
  kotak(standar, 0.045, 0.015, 0.055, gelap, 0, -0.245, 0);
  standar.rotation.set(0.10, 0, -0.28);
  bodi.add(standar);
  // Standar tengah di bawah mesin.
  for (const sx of [-1, 1]) {
    tabung(bodi, 0.010, 0.010, 0.20, 6, trimAbu, sx * 0.09, 0.13, -0.18).rotation.x = 0.5;
  }

  // 7. Rakitan kemudi satu kesatuan pada sumbu rake fork yang benar:
  // sumbu miring 0,508 rad dari vertikal melewati leher frame
  // (0, 0,86, 0,30) dan as roda depan (0, 0,30, 0,612). Hierarki:
  // bodi -> miringKemudi (tilt rake) -> porosKemudi (putar Y = sudutStir)
  // -> lurusKemudi (counter-tilt) -> wadahDepan + kepala kemudi.
  // Stang, batok, lampu, fork, spakbor, dan roda depan berputar bersama
  // mengelilingi sumbu itu dan tetap menyatu dengan frame saat belok
  // penuh; sebelumnya poros vertikal di as roda membuat stang+lampu
  // terlepas dari frame. Di bawah bodi agar ikut roll/pitch frame.
  const RAKE_KEMUDI = 0.508;
  const miringKemudi = new THREE.Group();
  miringKemudi.position.set(0, 0.86, 0.30);
  miringKemudi.rotation.x = -RAKE_KEMUDI;
  bodi.add(miringKemudi);
  const porosKemudi = new THREE.Group();
  miringKemudi.add(porosKemudi);
  const lurusKemudi = new THREE.Group();
  lurusKemudi.rotation.x = RAKE_KEMUDI;
  porosKemudi.add(lurusKemudi);
  // Tabung leher frame (bagian frame, tidak ikut berputar) segaris sumbu
  // kemudi: poros kemudi berputar di dalamnya tanpa celah.
  const tabungLeher = tabung(bodi, 0.048, 0.048, 0.36, 12, cat, 0, 0.86, 0.30);
  tabungLeher.rotation.x = -RAKE_KEMUDI;

  const wadahDepan = new THREE.Group();
  wadahDepan.position.set(0, radiusRoda - 0.86, zDepan - 0.30);
  lurusKemudi.add(wadahDepan);
  const rodaDepan = buatRodaCub(wadahDepan, 0.10);
  for (const sx of [-1, 1]) {
    // Cover fork atas berwarna bodi + tabung fork bawah chrome menuju as roda.
    const coverFork = tabung(wadahDepan, 0.034, 0.040, 0.34, 10, cat, sx * 0.085, 0.42, -0.13);
    coverFork.rotation.x = -0.36;
    const forkBawah = tabung(wadahDepan, 0.016, 0.016, 0.30, 8, chrome, sx * 0.085, 0.16, -0.045);
    forkBawah.rotation.x = -0.36;
  }
  // Spakbor depan melengkung mengikuti roda, berwarna bodi, ujung depan turun.
  const spakborDepan = cincin(wadahDepan, 0.345, 0.030, 8, 22, cat, 0, 0.01, 0, Math.PI * 0.78);
  spakborDepan.rotation.y = Math.PI / 2;
  spakborDepan.rotation.x = -0.55;
  spakborDepan.scale.set(1, 1, 2.1);

  // 8. Kepala kemudi: batok berwarna, headlamp bulat chrome, speedometer, stang, spion bulat.
  // Kepala kemudi: grup offset ke titik leher, forkAtasGrup di dalamnya
  // tetap berposisi nol agar gerakan suspensi fork tidak menghapus offset.
  const kepalaKemudiGrup = new THREE.Group();
  kepalaKemudiGrup.position.set(0, -0.86, zDepan - 0.30);
  lurusKemudi.add(kepalaKemudiGrup);
  const forkAtasGrup = new THREE.Group();
  kepalaKemudiGrup.add(forkAtasGrup);
  // Batok kepala kemudi benar-benar membulat (bola lonjong), bukan panel
  // ekstrusi persegi: siluet bulat dari depan, samping, dan atas.
  const batokBulat = benda(forkAtasGrup, new THREE.SphereGeometry(0.125, 24, 18), bahan(cat), 0, 0.97, -0.205);
  if (batokBulat.scale) batokBulat.scale.set(0.92, 0.96, 1.30);
  // Leher kemudi penghubung batok ke leg shield.
  const leher = tabung(forkAtasGrup, 0.045, 0.055, 0.30, 10, cat, 0, 0.80, -0.24);
  leher.rotation.x = -0.36;
  // Headlamp bulat proporsi C70 asli: ring luar Ø~0,15 (sebelum skala
  // grup), rapat di batok pada pusat lampu GLB (y 0,97), tidak kegedean.
  const mangkukLampu = benda(forkAtasGrup, new THREE.SphereGeometry(0.078, 24, 18), bahan(chrome), 0, 0.97, -0.305);
  if (mangkukLampu.scale) mangkukLampu.scale.set(1, 1, 0.78);
  const ringLampu = cincin(forkAtasGrup, 0.064, 0.012, 12, 32, chrome, 0, 0.97, -0.262);
  const matLampuDepan = new THREE.MeshLambertMaterial({ color: 0xfff6d8, emissive: 0x8a7134 });
  const lampuDepan = benda(forkAtasGrup, new THREE.SphereGeometry(0.062, 28, 20), matLampuDepan, 0, 0.97, -0.268);
  if (lampuDepan.scale) lampuDepan.scale.set(1, 1, 0.58);
  const sorotDepan = typeof buatBerkasVolumetrik === 'function'
    ? buatBerkasVolumetrik(THREE, forkAtasGrup, { x: 0, y: 0.97, z: -0.23, radiusDekat: 0.07, radiusJauh: 0.85, panjang: 4.6, warna: 0xfff6d2, opacity: 0.24, kemiringan: 0.11 })
    : (() => {
        const k = kerucut(forkAtasGrup, 0.72, 4.2, 14, 0xfff8cf, 0, 0.84, 2.0, { emissive: 0xfef3c7, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
        k.rotation.x = -Math.PI / 2 - 0.06;
        k.visible = false;
        return k;
      })();
  // Sein depan oranye bertangkai chrome di sisi batok.
  for (const sx of [-1, 1]) {
    tabung(forkAtasGrup, 0.009, 0.009, 0.10, 6, chrome, sx * 0.15, 0.93, -0.20).rotation.z = Math.PI / 2;
    const seinD = tabung(forkAtasGrup, 0.032, 0.032, 0.05, 10, 0xf59e0b, sx * 0.215, 0.93, -0.20, { emissive: 0xb45309 });
    seinD.rotation.z = Math.PI / 2;
  }
  // Speedometer bulat chrome di atas batok menghadap pengendara.
  const speedo = tabung(forkAtasGrup, 0.045, 0.045, 0.035, 16, chrome, 0, 1.075, -0.33);
  speedo.rotation.x = Math.PI / 2 - 0.55;
  const mukaSpeedo = tabung(forkAtasGrup, 0.038, 0.038, 0.008, 16, 0xf8fafc, 0, 1.085, -0.345);
  mukaSpeedo.rotation.x = Math.PI / 2 - 0.55;
  // Stang chrome melengkung: palang tengah + grip di jangkauan tangan pose duduk_skuter.
  const stang = tabung(forkAtasGrup, 0.013, 0.013, 0.52, 8, chrome, 0, 1.02, -0.36);
  stang.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) {
    const riser = tabung(forkAtasGrup, 0.012, 0.012, 0.12, 6, chrome, sx * 0.07, 0.98, -0.295);
    riser.rotation.x = -0.3;
    const grip = tabung(forkAtasGrup, 0.021, 0.021, 0.125, 10, gelap, sx * 0.29, 1.02, -0.36);
    grip.rotation.z = Math.PI / 2;
    // Tuas rem/kopling chrome di depan grip + rumah saklar.
    kotak(forkAtasGrup, 0.11, 0.012, 0.018, chrome, sx * 0.27, 1.005, -0.315).rotation.y = sx * 0.15;
    kotak(forkAtasGrup, 0.045, 0.04, 0.045, gelap, sx * 0.215, 1.02, -0.36);
    // Spion bulat chrome bertangkai panjang khas Cub.
    const tangkai = tabung(forkAtasGrup, 0.006, 0.006, 0.20, 6, chrome, sx * 0.27, 1.08, -0.32);
    tangkai.rotation.z = -sx * 0.22;
    const rumahSpion = tabung(forkAtasGrup, 0.055, 0.055, 0.018, 20, chrome, sx * 0.30, 1.135, -0.32);
    rumahSpion.rotation.x = Math.PI / 2;
    const kacaSpion = tabung(forkAtasGrup, 0.047, 0.047, 0.006, 20, 0xdbeafe, sx * 0.30, 1.135, -0.332);
    kacaSpion.rotation.x = Math.PI / 2;
  }

  g.userData.motorCub = { bodi, standar, warnaBodi: cat };

  g.userData.kendaraan = {
    jenis: 'skuter',
    subJenis: 'cub',
    nama: 'Motor Cub',
    warnaBodi: cat,
    bodi,
    porosWheelie,
    titikPorosWheelie: { y: radiusRoda * SKALA_CUB, z: zBelakang * SKALA_CUB },
    // Posisi dasar bodi dalam koordinat lokal grup skala (belum diskala);
    // putarRodaMobil memakainya agar bodi tidak turun 0,08 m dari roda.
    yDasarBodiLokal: -radiusRoda,
    porosKemudi,
    standar,
    suspensi: {
      forkAtas: forkAtasGrup,
      lenganAyun,
      pegasBelakang,
      rake: RAKE_KEMUDI
    },
    rodaSemua: [
      { belok: null, spin: rodaDepan, depan: true },
      { belok: null, spin: rodaBelakang, depan: false }
    ],
    rodaDepan: [],
    stir: null,
    lampuRem: [lampuRem],
    pendarRem: [pendarRem],
    lampuDepan: [lampuDepan],
    sorotDepan: [sorotDepan],
    knalpotApi: [apiTurbo],
    ujungKnalpot: { x: 0.17 * SKALA_CUB, y: 0.24 * SKALA_CUB, z: -0.82 * SKALA_CUB },
    titikRodaJejak: [
      { x: 0, z: zBelakang * SKALA_CUB, lebar: 0.11 * SKALA_CUB },
      { x: 0, z: zDepan * SKALA_CUB, lebar: 0.10 * SKALA_CUB }
    ],
    // Pose khusus 'duduk_cub': akar pengendara mundur ke z=-0,49
    // (pinggul di tengah jok GLB z -0,90..-0,05 sesudah skala, bokong
    // menempel permukaan jok y 0,99), telapak tepat di grip
    // (±0,329, 1,232, 0,289), sol sepatu rata di step terlihat
    // (±0,27, 0,344, -0,24). Pembonceng di jok belakang.
    posePengemudi: 'duduk_cub',
    poseMasuk: 'masuk_cub',
    poseKeluar: 'keluar_cub',
    kursiSupir: { x: 0, y: 0.664, z: -0.49 },
    kursiPenumpang: { x: 0, y: 0.58 * SKALA_CUB, z: -0.58 * SKALA_CUB },
    titikMasuk: { x: 0.85 * SKALA_CUB, y: 0, z: -0.25 * SKALA_CUB },
    skalaSupir: 0.75, // skala yang dipakai perhitungan FK pose Cub
    panjang: 1.88 * SKALA_CUB,
    lebar: 0.71 * SKALA_CUB,
    tinggi: 1.19 * SKALA_CUB,
    lebarSumbu: 0.42 * SKALA_CUB,
    panjangSumbu: (zDepan - zBelakang) * SKALA_CUB,
    radiusRoda: radiusRoda * SKALA_CUB,
    massa: 82,
    kecepatan: 0,
    sudutStir: 0,
    putaranRoda: 0,
    putaranRodaDepan: 0,
    sudutWheelie: 0,
    rollJatuh: 0,
    turbo: false
  };
  _daftarCubGLB({
    THREE, g, cat, bodi, forkAtasGrup, wadahDepan, lenganAyun, standar,
    radiusRoda, apiTurbo, pendarRem, sorotDepan, platCub, ringLampu, lampuDepanMesh: lampuDepan, stepMotor, terpasang: false
  });
}, { tipe: 'kendaraan' });
