// ============================================================================
// JETPACK ATC (sistem/jetpack.js)
// Model ransel jetpack terparkir di depan Menara ATC + VFX lengkap:
// api berlapis, cahaya mesin, partikel api/bara, asap, gelombang debu tanah,
// beacon, dan jarum bahan bakar. Fisika & kontrol pemain ada di controller.js;
// file ini hanya memiliki model dan efek visualnya.
// ============================================================================

const POSISI_JETPACK_ATC = { x: 259.2, y: 0.14, z: -213.6, yaw: 0.42 };

function _teksturLabelJetpack(THREE, teks, latar = '#12324a', warna = '#ffffff') {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = latar; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#facc15'; c.lineWidth = 10; c.strokeRect(8, 8, 496, 112);
    c.fillStyle = warna;
    c.font = '900 54px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(teks, 256, 68);
    const tex = new THREE.CanvasTexture(cv);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  } catch (e) { return null; }
}

function buatModelJetpack(THREE) {
  const grup = new THREE.Group();
  grup.name = 'jetpackAtc';
  const bodi = new THREE.Group();
  bodi.name = 'bodiJetpack';
  bodi.rotation.order = 'YXZ';
  grup.add(bodi);

  const bahan = (warna, opsi = {}) => {
    const Mat = THREE.MeshStandardMaterial || THREE.MeshLambertMaterial;
    const m = new Mat({ color: warna, roughness: 0.42, metalness: 0.35, ...opsi });
    m.userData = { ...(m.userData || {}), abaikanPBR: true };
    return m;
  };
  const matMerah = bahan(0xc81e1e, { roughness: 0.34, metalness: 0.28 });
  const matNavy = bahan(0x16324f, { roughness: 0.46, metalness: 0.42 });
  const matBaja = bahan(0xb8c4cf, { roughness: 0.30, metalness: 0.72 });
  const matGelap = bahan(0x22262c, { roughness: 0.58, metalness: 0.45 });
  const matKuning = bahan(0xfacc15, { roughness: 0.42, metalness: 0.20 });
  const matOranye = bahan(0xf97316, { roughness: 0.40, metalness: 0.25 });

  function tambah(geo, mat, x, y, z, induk = bodi) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.abaikanPBR = true;
    induk.add(m);
    return m;
  }
  const kotak = (w, h, d, mat, x, y, z, induk) =>
    tambah(new THREE.BoxGeometry(w, h, d), mat, x, y, z, induk);
  const silinder = (rAtas, rBawah, h, mat, x, y, z, seg = 18, induk) =>
    tambah(new THREE.CylinderGeometry(rAtas, rBawah, h, seg), mat, x, y, z, induk);
  const bola = (r, mat, x, y, z, induk) =>
    tambah(new THREE.SphereGeometry(r, 18, 12), mat, x, y, z, induk);

  // Pelat punggung + rangka tengah + label yang terbaca dari belakang.
  kotak(0.62, 0.92, 0.16, matNavy, 0, 0, 0.10);
  kotak(0.52, 0.78, 0.08, matMerah, 0, 0.02, -0.015);
  kotak(0.66, 0.10, 0.20, matKuning, 0, 0.48, 0.02);
  kotak(0.66, 0.09, 0.20, matGelap, 0, -0.48, 0.02);
  const texLabel = _teksturLabelJetpack(THREE, 'JETPACK ATC');
  if (texLabel) {
    const label = tambah(new THREE.PlaneGeometry(0.50, 0.125),
      new THREE.MeshBasicMaterial({ map: texLabel }), 0, 0.31, -0.062);
    label.rotation.y = Math.PI;
    label.castShadow = false;
  }

  // Dua tangki bahan bakar vertikal dengan tutup, cincin, katup, dan pipa.
  const nozel = [];
  const apiLapisan = [];
  for (const sisi of [-1, 1]) {
    const tx = sisi * 0.27;
    silinder(0.155, 0.165, 0.82, matBaja, tx, 0.02, -0.10, 22);
    const tutupAtas = bola(0.155, matMerah, tx, 0.43, -0.10);
    tutupAtas.scale.y = 0.62;
    const tutupBawah = bola(0.165, matNavy, tx, -0.39, -0.10);
    tutupBawah.scale.y = 0.58;
    for (const yy of [-0.24, 0.08, 0.34]) {
      const cincin = tambah(new THREE.TorusGeometry(0.168, 0.022, 8, 24), matKuning, tx, yy, -0.10);
      cincin.rotation.x = Math.PI / 2;
    }
    silinder(0.045, 0.045, 0.16, matGelap, tx, 0.56, -0.10, 12);
    const katup = tambah(new THREE.TorusGeometry(0.085, 0.018, 8, 18), matOranye, tx, 0.66, -0.10);
    katup.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const jari = kotak(0.15, 0.018, 0.018, matOranye, tx, 0.66, -0.10);
      jari.rotation.y = i * Math.PI / 3;
    }
    // Pipa dari tangki ke turbin tengah.
    const pipa = silinder(0.035, 0.035, 0.30, matBaja, sisi * 0.135, -0.28, -0.10, 10);
    pipa.rotation.z = Math.PI / 2;
    const siku = tambah(new THREE.TorusGeometry(0.11, 0.032, 8, 14, Math.PI / 2), matBaja, tx, -0.39, -0.10);
    siku.rotation.z = sisi > 0 ? Math.PI : Math.PI / 2;

    // Nozel kerucut berlapis + cincin pijar.
    const nz = new THREE.Group();
    nz.position.set(tx, -0.52, -0.10);
    bodi.add(nz);
    silinder(0.075, 0.13, 0.24, matGelap, 0, 0, 0, 20, nz);
    silinder(0.13, 0.165, 0.13, matBaja, 0, -0.16, 0, 20, nz);
    const cincinPijar = tambah(new THREE.TorusGeometry(0.145, 0.018, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x3a1608 }), 0, -0.225, 0, nz);
    cincinPijar.rotation.x = Math.PI / 2;
    cincinPijar.castShadow = false;

    // Api tiga lapis: luar oranye, tengah kuning, inti putih-biru.
    const lapisan = [];
    const defApi = [
      { r: 0.150, h: 1.05, warna: 0xff6a00, opasitas: 0.52 },
      { r: 0.105, h: 0.82, warna: 0xffc21c, opasitas: 0.72 },
      { r: 0.058, h: 0.58, warna: 0xe8fbff, opasitas: 0.92 }
    ];
    for (const d of defApi) {
      const api = tambah(new THREE.ConeGeometry(d.r, d.h, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: d.warna, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
        }), 0, -0.23 - d.h / 2, 0, nz);
      api.rotation.x = Math.PI; // ujung kerucut mengarah ke bawah
      api.castShadow = false;
      api.receiveShadow = false;
      api.visible = false;
      api.userData.tinggiDasar = d.h;
      api.userData.opasitasDasar = d.opasitas;
      lapisan.push(api);
    }
    nozel.push({ grup: nz, cincinPijar, sisi });
    apiLapisan.push(lapisan);
  }

  // Turbin tengah, kipas intake, sirip, dan panel indikator.
  silinder(0.17, 0.20, 0.58, matNavy, 0, -0.10, -0.13, 22);
  const intake = tambah(new THREE.TorusGeometry(0.145, 0.035, 10, 24), matKuning, 0, 0.22, -0.13);
  intake.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const bilah = kotak(0.24, 0.018, 0.055, matBaja, 0, 0.22, -0.13);
    bilah.rotation.y = i * Math.PI / 3;
    bilah.rotation.z = 0.35;
  }
  for (const sisi of [-1, 1]) {
    const sirip = kotak(0.035, 0.42, 0.30, matMerah, sisi * 0.43, -0.28, -0.10);
    sirip.rotation.z = sisi * -0.16;
    kotak(0.04, 0.10, 0.32, matKuning, sisi * 0.465, -0.46, -0.10);
  }
  kotak(0.30, 0.20, 0.045, matGelap, 0, 0.08, -0.255);
  const lampuPanel = [];
  for (let i = 0; i < 4; i++) {
    const lampu = bola(0.026, new THREE.MeshBasicMaterial({ color: 0x164e2e }),
      -0.09 + i * 0.06, 0.13, -0.285);
    lampu.castShadow = false;
    lampuPanel.push(lampu);
  }
  // Jarum pengukur bahan bakar di panel belakang.
  const mukaGauge = tambah(new THREE.CircleGeometry(0.075, 24),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc }), 0, -0.015, -0.282);
  mukaGauge.rotation.y = Math.PI;
  mukaGauge.castShadow = false;
  const jarumGauge = kotak(0.012, 0.065, 0.008, matMerah, 0, -0.015, -0.29);
  jarumGauge.geometry.translate(0, 0.026, 0);
  jarumGauge.castShadow = false;

  // Beacon atas berkedip.
  const beacon = bola(0.055, new THREE.MeshBasicMaterial({ color: 0x7f1d1d }), 0, 0.62, -0.10);
  beacon.castShadow = false;
  silinder(0.035, 0.05, 0.10, matGelap, 0, 0.545, -0.10, 10);

  // Tali bahu/pinggang dan lengan grip kendali menuju tangan pemain.
  for (const sisi of [-1, 1]) {
    const taliBahu = tambah(new THREE.TorusGeometry(0.24, 0.035, 8, 20, Math.PI * 1.15), matGelap, sisi * 0.20, 0.22, 0.24);
    taliBahu.rotation.set(0.25, sisi * 0.25, sisi * 1.25);
    const taliPinggang = kotak(0.30, 0.07, 0.035, matGelap, sisi * 0.22, -0.30, 0.25);
    taliPinggang.rotation.y = sisi * -0.35;
    kotak(0.09, 0.09, 0.045, matKuning, sisi * 0.34, -0.30, 0.31);
    const lengan = silinder(0.028, 0.028, 0.52, matBaja, sisi * 0.43, -0.24, 0.12, 10);
    lengan.rotation.set(0.85, 0, sisi * 0.38);
    const grip = silinder(0.038, 0.038, 0.22, matGelap, sisi * 0.52, -0.42, 0.30, 12);
    grip.rotation.x = Math.PI / 2.25;
    bola(0.045, matOranye, sisi * 0.52, -0.36, 0.40);
  }

  // Cahaya mesin selalu ada di scene (intensitas 0 saat mati) agar tidak
  // memicu kompilasi ulang shader saat jetpack dinyalakan.
  const cahayaMesin = new THREE.PointLight(0xff8a2a, 0, 13, 1.6);
  cahayaMesin.position.set(0, -0.85, -0.10);
  cahayaMesin.castShadow = false;
  bodi.add(cahayaMesin);

  // ---- Dudukan parkir tetap di depan Menara ATC ----
  const dudukan = new THREE.Group();
  dudukan.name = 'dudukanJetpackAtc';
  dudukan.position.set(POSISI_JETPACK_ATC.x, POSISI_JETPACK_ATC.y, POSISI_JETPACK_ATC.z);
  dudukan.rotation.y = POSISI_JETPACK_ATC.yaw;
  grup.add(dudukan);
  const pad = silinder(1.05, 1.12, 0.10, matNavy, 0, 0.05, 0, 32, dudukan);
  pad.receiveShadow = true;
  const cincinPad = tambah(new THREE.TorusGeometry(0.88, 0.045, 8, 40), matKuning, 0, 0.11, 0, dudukan);
  cincinPad.rotation.x = Math.PI / 2;
  const cincinPad2 = tambah(new THREE.TorusGeometry(0.58, 0.025, 8, 36), matMerah, 0, 0.115, 0, dudukan);
  cincinPad2.rotation.x = Math.PI / 2;
  for (const sisi of [-1, 1]) {
    const kaki = kotak(0.09, 0.86, 0.09, matBaja, sisi * 0.34, 0.48, -0.10, dudukan);
    kaki.rotation.z = sisi * 0.18;
    kotak(0.42, 0.07, 0.30, matGelap, sisi * 0.42, 0.13, -0.10, dudukan);
    const sandaran = kotak(0.09, 0.55, 0.09, matBaja, sisi * 0.30, 0.62, 0.22, dudukan);
    sandaran.rotation.x = -0.28;
  }
  kotak(0.78, 0.08, 0.10, matBaja, 0, 0.88, -0.10, dudukan);
  kotak(0.72, 0.07, 0.09, matKuning, 0, 0.38, 0.20, dudukan);
  // Papan petunjuk di samping dudukan.
  silinder(0.035, 0.045, 1.25, matBaja, 1.18, 0.62, 0.18, 10, dudukan);
  kotak(1.05, 0.42, 0.06, matNavy, 1.18, 1.38, 0.18, dudukan);
  const texPapan = _teksturLabelJetpack(THREE, 'JETPACK [E]', '#c81e1e');
  if (texPapan) {
    const papan = tambah(new THREE.PlaneGeometry(0.98, 0.34),
      new THREE.MeshBasicMaterial({ map: texPapan }), 1.18, 1.38, 0.215, dudukan);
    papan.castShadow = false;
  }
  // Lampu pad berkedip bergantian.
  const lampuPad = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lampu = bola(0.045, new THREE.MeshBasicMaterial({ color: 0x713f12 }),
      Math.cos(a) * 0.88, 0.16, Math.sin(a) * 0.88, dudukan);
    lampu.castShadow = false;
    lampuPad.push(lampu);
  }

  // Gelombang debu/udara di tanah saat lepas landas & mendarat.
  const gelombang = tambah(new THREE.RingGeometry(0.72, 1.0, 40),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    }), POSISI_JETPACK_ATC.x, POSISI_JETPACK_ATC.y + 0.05, POSISI_JETPACK_ATC.z, grup);
  gelombang.rotation.x = -Math.PI / 2;
  gelombang.castShadow = false;
  gelombang.receiveShadow = false;
  gelombang.visible = false;

  // ---- Partikel dunia: api/bara (aditif) + asap (normal) ----
  function buatSistemPartikel(jumlah, ukuran, opasitas, aditif) {
    const posisi = new Float32Array(jumlah * 3);
    const warna = new Float32Array(jumlah * 3);
    for (let i = 0; i < jumlah; i++) posisi[i * 3 + 1] = -9999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posisi, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(warna, 3));
    const mat = new THREE.PointsMaterial({
      size: ukuran, sizeAttenuation: true, vertexColors: true,
      transparent: true, opacity: opasitas, depthWrite: false,
      blending: aditif ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false
    });
    const titik = new THREE.Points(geo, mat);
    titik.frustumCulled = false;
    titik.renderOrder = aditif ? 24 : 23;
    grup.add(titik);
    return {
      titik, posisi, warna, jumlah, berikut: 0,
      data: Array.from({ length: jumlah }, () => ({ hidup: 0, umur: 1, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1 }))
    };
  }
  const partikelApi = buatSistemPartikel(300, 0.13, 0.95, true);
  const partikelAsap = buatSistemPartikel(220, 0.34, 0.30, false);
  let benih = 987654321;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  let sisaEmisiApi = 0;
  let sisaEmisiAsap = 0;
  let waktuEfek = 0;
  let throttleVisual = 0;

  function lahirkan(sistem, x, y, z, vx, vy, vz, umur, r, g, b) {
    const i = sistem.berikut;
    sistem.berikut = (sistem.berikut + 1) % sistem.jumlah;
    const d = sistem.data[i];
    d.hidup = umur; d.umur = umur; d.vx = vx; d.vy = vy; d.vz = vz; d.r = r; d.g = g; d.b = b;
    sistem.posisi[i * 3] = x; sistem.posisi[i * 3 + 1] = y; sistem.posisi[i * 3 + 2] = z;
    sistem.warna[i * 3] = r; sistem.warna[i * 3 + 1] = g; sistem.warna[i * 3 + 2] = b;
  }
  function perbaruiPartikel(sistem, dt, gravitasi, redam) {
    let aktif = 0;
    for (let i = 0; i < sistem.jumlah; i++) {
      const d = sistem.data[i];
      if (d.hidup <= 0) continue;
      d.hidup -= dt;
      if (d.hidup <= 0) { sistem.posisi[i * 3 + 1] = -9999; continue; }
      aktif++;
      const f = d.hidup / d.umur;
      d.vy += gravitasi * dt;
      const rd = Math.max(0, 1 - redam * dt);
      d.vx *= rd; d.vz *= rd;
      sistem.posisi[i * 3] += d.vx * dt;
      sistem.posisi[i * 3 + 1] += d.vy * dt;
      sistem.posisi[i * 3 + 2] += d.vz * dt;
      sistem.warna[i * 3] = d.r * f;
      sistem.warna[i * 3 + 1] = d.g * f;
      sistem.warna[i * 3 + 2] = d.b * f;
    }
    sistem.titik.geometry.attributes.position.needsUpdate = true;
    sistem.titik.geometry.attributes.color.needsUpdate = true;
    return aktif;
  }

  // Posisi dunia ujung nozel dari transform bodi (root grup di origin dunia).
  function titikNozelDunia(sisi) {
    const lx = sisi * 0.27, ly = -0.76, lz = -0.10;
    const cx = Math.cos(bodi.rotation.x), sx = Math.sin(bodi.rotation.x);
    const cy = Math.cos(bodi.rotation.y), sy = Math.sin(bodi.rotation.y);
    const cz = Math.cos(bodi.rotation.z), sz = Math.sin(bodi.rotation.z);
    // Urutan YXZ: roll Z, lalu pitch X, lalu yaw Y.
    let x = lx * cz - ly * sz;
    let y = lx * sz + ly * cz;
    let z = lz;
    const y2 = y * cx - z * sx;
    const z2 = y * sx + z * cx;
    y = y2; z = z2;
    const x3 = x * cy + z * sy;
    const z3 = -x * sy + z * cy;
    return {
      x: bodi.position.x + x3,
      y: bodi.position.y + y,
      z: bodi.position.z + z3,
      // Arah semburan lokal -Y setelah rotasi yang sama (Z -> X -> Y).
      dx: sz * cy - cz * sx * sy,
      dy: -cz * cx,
      dz: -sz * sy - cz * sx * cy
    };
  }

  const api = {
    grup,
    bodi,
    dudukan,
    posisi: bodi.position,
    mode: 'parkir',
    bahanBakar: 100,
    throttleVisual: 0,
    partikelAktif: 0,
    aturTransform(x, y, z, yaw = 0, pitch = 0, roll = 0) {
      bodi.position.set(x, y, z);
      bodi.rotation.set(pitch, yaw, roll);
    },
    aturMode(mode) {
      api.mode = mode;
      dudukan.visible = true; // dudukan kosong tetap terlihat di ATC
      if (mode === 'parkir') {
        api.aturTransform(POSISI_JETPACK_ATC.x, POSISI_JETPACK_ATC.y + 0.78,
          POSISI_JETPACK_ATC.z, POSISI_JETPACK_ATC.yaw, 0, 0);
      }
    },
    perbarui(dt, opsi = {}) {
      const langkah = Math.max(0, Math.min(0.05, dt || 0));
      waktuEfek += langkah;
      const targetThrottle = Math.max(0, Math.min(1.3, opsi.throttle || 0));
      throttleVisual += (targetThrottle - throttleVisual) * Math.min(1, langkah * 9);
      if (Math.abs(targetThrottle - throttleVisual) < 0.004) throttleVisual = targetThrottle;
      api.throttleVisual = throttleVisual;
      api.bahanBakar = Number.isFinite(opsi.bahanBakar) ? opsi.bahanBakar : api.bahanBakar;
      const boost = !!opsi.boost;
      const diAngkasa = !!opsi.diLuarAngkasa;
      const kedip = (Math.sin(waktuEfek * 6.2) > 0.25) ? 1 : 0.12;
      if (beacon.material.color) beacon.material.color.setHex(kedip > 0.5 ? 0xff2222 : 0x7f1d1d);
      lampuPad.forEach((lampu, i) => {
        const nyala = Math.sin(waktuEfek * 4.4 + i * 0.9) > 0;
        if (lampu.material.color) lampu.material.color.setHex(nyala ? 0xfacc15 : 0x713f12);
      });
      lampuPanel.forEach((lampu, i) => {
        const ambang = (i + 1) * 25;
        const warna = api.bahanBakar >= ambang ? 0x22ff88
          : (api.bahanBakar >= ambang - 18 ? 0xffaa00 : 0x164e2e);
        if (lampu.material.color) lampu.material.color.setHex(warna);
      });
      jarumGauge.rotation.z = 2.25 - Math.max(0, Math.min(100, api.bahanBakar)) / 100 * 4.5;

      const flicker = 0.88 + Math.sin(waktuEfek * 47) * 0.07 + Math.sin(waktuEfek * 71 + 1.7) * 0.05;
      for (let n = 0; n < nozel.length; n++) {
        const nz = nozel[n];
        if (nz.cincinPijar.material.color) {
          nz.cincinPijar.material.color.setHex(throttleVisual > 0.04 ? 0xff7a18 : 0x3a1608);
        }
        apiLapisan[n].forEach((apiMesh, lapis) => {
          const aktif = throttleVisual > 0.025;
          apiMesh.visible = aktif;
          if (!aktif) return;
          const panjang = (0.35 + throttleVisual * (boost ? 1.35 : 1.0)) * flicker
            * (diAngkasa ? 1.22 : 1);
          apiMesh.scale.set(0.75 + throttleVisual * 0.45, panjang, 0.75 + throttleVisual * 0.45);
          apiMesh.position.y = -0.23 - (apiMesh.userData.tinggiDasar * panjang) / 2;
          apiMesh.material.opacity = apiMesh.userData.opasitasDasar
            * Math.min(1, throttleVisual * 1.6) * (lapis === 2 && diAngkasa ? 1.15 : 1);
          if (lapis === 0 && apiMesh.material.color) {
            apiMesh.material.color.setHex(diAngkasa ? 0x2a7fff : 0xff6a00);
          }
        });
      }
      cahayaMesin.intensity = throttleVisual * (boost ? 11 : 7.5) * flicker;

      // Emisi partikel dari kedua nozel mengikuti arah semburan sebenarnya.
      if (throttleVisual > 0.03 && langkah > 0) {
        sisaEmisiApi += langkah * (150 + throttleVisual * 260) * (boost ? 1.35 : 1);
        sisaEmisiAsap += langkah * (diAngkasa ? 14 : 52) * throttleVisual;
        const vxBodi = opsi.vx || 0, vyBodi = opsi.vy || 0, vzBodi = opsi.vz || 0;
        while (sisaEmisiApi >= 1) {
          sisaEmisiApi -= 1;
          const sisi = acak() < 0.5 ? -1 : 1;
          const p = titikNozelDunia(sisi);
          const laju = (7 + throttleVisual * 13 + acak() * 5) * (boost ? 1.3 : 1);
          const sebar = 0.55 + throttleVisual * 0.5;
          const bara = acak() < 0.22;
          lahirkan(partikelApi,
            p.x + (acak() - 0.5) * 0.10, p.y, p.z + (acak() - 0.5) * 0.10,
            vxBodi * 0.35 + p.dx * laju + (acak() - 0.5) * sebar,
            vyBodi * 0.30 + p.dy * laju + (acak() - 0.5) * sebar * 0.5,
            vzBodi * 0.35 + p.dz * laju + (acak() - 0.5) * sebar,
            bara ? 0.65 + acak() * 0.7 : 0.28 + acak() * 0.38,
            diAngkasa ? 0.35 : 1.0,
            diAngkasa ? 0.65 : (bara ? 0.42 : 0.72),
            diAngkasa ? 1.0 : (bara ? 0.05 : 0.18));
        }
        while (sisaEmisiAsap >= 1) {
          sisaEmisiAsap -= 1;
          const sisi = acak() < 0.5 ? -1 : 1;
          const p = titikNozelDunia(sisi);
          const laju = 3.2 + throttleVisual * 5.5 + acak() * 2;
          const abu = 0.55 + acak() * 0.30;
          lahirkan(partikelAsap,
            p.x + (acak() - 0.5) * 0.16, p.y - 0.15, p.z + (acak() - 0.5) * 0.16,
            vxBodi * 0.45 + p.dx * laju + (acak() - 0.5) * 1.1,
            vyBodi * 0.35 + p.dy * laju + 0.35 + acak() * 0.5,
            vzBodi * 0.45 + p.dz * laju + (acak() - 0.5) * 1.1,
            0.9 + acak() * 1.5, abu, abu, abu * 1.04);
        }
      }
      const aktifApi = perbaruiPartikel(partikelApi, langkah, diAngkasa ? 0 : -2.5, 0.7);
      const aktifAsap = perbaruiPartikel(partikelAsap, langkah, diAngkasa ? 0 : 1.15, 0.85);
      api.partikelAktif = aktifApi + aktifAsap;

      // Gelombang debu menyebar di tanah saat semburan mengenai permukaan.
      const dekatTanah = Number.isFinite(opsi.jarakTanah) && opsi.jarakTanah < 3.2
        && throttleVisual > 0.18 && Number.isFinite(opsi.tanahY);
      gelombang.visible = !!dekatTanah;
      if (dekatTanah) {
        const fase = (waktuEfek * 1.7) % 1;
        const skala = 0.8 + fase * (2.6 + throttleVisual * 2.4);
        gelombang.position.set(bodi.position.x, opsi.tanahY + 0.06, bodi.position.z);
        gelombang.scale.set(skala, skala, 1);
        gelombang.material.opacity = (1 - fase) * 0.42 * Math.min(1, throttleVisual);
      }
      return { throttleVisual, partikelAktif: api.partikelAktif };
    }
  };
  grup.userData.jetpack = api;
  api.aturMode('parkir');
  api.perbarui(0, { throttle: 0, bahanBakar: 100 });
  return grup;
}
