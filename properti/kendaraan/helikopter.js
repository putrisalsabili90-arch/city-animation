// Helikopter utilitas RYULAB bergaya AW139 (referensi gambar user): fuselage
// ramping panjang, windshield tinted besar + jendela kabin gelap, dek mesin,
// kubah fairing kepala rotor, boom ekor panjang, fin menyapu dengan fenestron,
// stub wing/sponson dan roda pendarat. Sumbu hidung +Z, ekor -Z;
// kontrol dan animasi rotor ditangani controller.js.
tambahProperti('helikopter', (g, opsi, { THREE }) => {
  const warnaBadan = opsi.warna || 0xc81e1e;
  const bahanBadan = new THREE.MeshStandardMaterial({ color: warnaBadan, roughness: 0.32, metalness: 0.30 });
  const bahanPutih = new THREE.MeshStandardMaterial({ color: 0xf4f6f5, roughness: 0.38, metalness: 0.18 });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x1a222c, roughness: 0.52, metalness: 0.35 });
  const bahanHitam = new THREE.MeshStandardMaterial({ color: 0x0c1015, roughness: 0.72, metalness: 0.12 });
  const bahanLogam = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.30, metalness: 0.85 });
  // Kaca tinted gelap mengkilap: harus terbaca jelas dari samping seperti referensi.
  const bahanKaca = new THREE.MeshStandardMaterial({
    color: 0x0a1c2a, roughness: 0.06, metalness: 0.45,
    transparent: true, opacity: 0.90, side: THREE.DoubleSide
  });
  // Rotor must stay visible from both sides while the player camera is below it.
  const bahanRotor = new THREE.MeshStandardMaterial({ color: 0x202933, roughness: 0.46, metalness: 0.32, side: THREE.DoubleSide });
  const bahanLampu = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const bahanMerah = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const bahanHijau = new THREE.MeshBasicMaterial({ color: 0x2aff66 });
  const bahanInterior = new THREE.MeshStandardMaterial({ color: 0x252e3a, roughness: 0.88, metalness: 0.05 });
  const bahanJok = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.92, metalness: 0.0 });

  const pasangMesh = (geo, mat, parent = g) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const balok = (parent, w, h, d, mat, x, y, z, rot = null) => {
    const mesh = pasangMesh(new THREE.BoxGeometry(w, h, d), mat, parent);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);
    return mesh;
  };
  const bola = (parent, r, mat, x, y, z, skala = null) => {
    const mesh = pasangMesh(new THREE.SphereGeometry(r, 16, 12), mat, parent);
    mesh.position.set(x, y, z);
    if (skala) mesh.scale.set(skala.x, skala.y, skala.z);
    return mesh;
  };
  const silinderAntar = (parent, a, b, rA, rB, mat, seg = 10) => {
    const arah = new THREE.Vector3().subVectors(b, a);
    const mesh = pasangMesh(new THREE.CylinderGeometry(rA, rB, arah.length(), seg), mat, parent);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), arah.normalize());
    return mesh;
  };
  const jalurTabung = (parent, titik, r, mat, seg = 8) => {
    for (let i = 0; i < titik.length - 1; i++) silinderAntar(parent, titik[i], titik[i + 1], r, r, mat, seg);
  };
  // Loft penampang superellipse: sisi kabin rata, atap/perut beda tinggi.
  // ring.miring menggeser z mengikuti tinggi penampang (stripe diagonal).
  const loft = (stations, mat, radial = 28, pangkat = 0.78) => {
    const vertices = [], indices = [];
    const tanda = v => Math.sign(v) * Math.pow(Math.abs(v), pangkat);
    for (const ring of stations) {
      for (let i = 0; i < radial; i++) {
        const a = (i / radial) * Math.PI * 2;
        const c = tanda(Math.cos(a)), s = tanda(Math.sin(a));
        const ry = s >= 0 ? (ring.ryT ?? ring.ry) : (ring.ryB ?? ring.ry);
        vertices.push(
          (ring.cx || 0) + c * ring.rx,
          ring.cy + s * ry,
          ring.z + s * (ring.miring || 0)
        );
      }
    }
    for (let r = 0; r < stations.length - 1; r++) {
      for (let i = 0; i < radial; i++) {
        const a = r * radial + i;
        const b = r * radial + (i + 1) % radial;
        const c = (r + 1) * radial + (i + 1) % radial;
        const d = (r + 1) * radial + i;
        indices.push(a, d, b, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return pasangMesh(geo, mat);
  };
  // Bidang melengkung parametrik fn(u,v)->Vector3, u dalam -1..1, v dalam 0..1.
  const bidangLengkung = (fn, nu, nv, mat, parent = g) => {
    const vertices = [], indices = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = fn(-1 + (2 * i) / nu, j / nv);
        vertices.push(p.x, p.y, p.z);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return pasangMesh(geo, mat, parent);
  };
  // Ekstrusi bentuk 2D (x=ke ekor, y=tinggi) menjadi sirip vertikal bidang ZY.
  const siripVertikal = (titik, tebal, mat, x = 0) => {
    const shape = new THREE.Shape();
    titik.forEach(([px, py], i) => (i === 0 ? shape.moveTo(px, py) : shape.lineTo(px, py)));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: tebal, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 1 });
    geo.translate(0, 0, -tebal / 2);
    const mesh = pasangMesh(geo, mat);
    mesh.rotation.y = Math.PI / 2; // sumbu bentuk +x menjadi -z dunia (ke ekor)
    mesh.position.x = x;
    return mesh;
  };

  // ---- Fuselage ramping panjang: hidung rendah meruncing, kabin sisi rata ----
  loft([
    { z: 2.72, rx: 0.04, ryT: 0.07, ryB: 0.09, cy: 1.27 },
    { z: 2.58, rx: 0.28, ryT: 0.24, ryB: 0.29, cy: 1.29 },
    { z: 2.30, rx: 0.52, ryT: 0.42, ryB: 0.46, cy: 1.34 },
    { z: 1.92, rx: 0.72, ryT: 0.57, ryB: 0.56, cy: 1.40 },
    { z: 1.38, rx: 0.85, ryT: 0.68, ryB: 0.63, cy: 1.45 },
    { z: 0.70, rx: 0.90, ryT: 0.73, ryB: 0.66, cy: 1.47 },
    { z: -0.10, rx: 0.90, ryT: 0.73, ryB: 0.66, cy: 1.47 },
    { z: -0.85, rx: 0.86, ryT: 0.69, ryB: 0.62, cy: 1.48 },
    { z: -1.45, rx: 0.77, ryT: 0.62, ryB: 0.55, cy: 1.50 },
    { z: -1.95, rx: 0.61, ryT: 0.50, ryB: 0.45, cy: 1.53 },
    { z: -2.38, rx: 0.43, ryT: 0.39, ryB: 0.35, cy: 1.56 }
  ], bahanBadan, 32, 0.74);
  // Panel dagu gelap di bawah hidung seperti referensi.
  loft([
    { z: 2.52, rx: 0.24, ryT: 0.06, ryB: 0.26, cy: 1.13 },
    { z: 2.20, rx: 0.46, ryT: 0.07, ryB: 0.42, cy: 1.12 },
    { z: 1.80, rx: 0.62, ryT: 0.07, ryB: 0.48, cy: 1.13 },
    { z: 1.45, rx: 0.70, ryT: 0.06, ryB: 0.44, cy: 1.16 }
  ], bahanGelap, 24, 0.78);

  // ---- Interior samar di balik kaca: dasbor, jok pilot, konsol, jok kabin ----
  balok(g, 1.18, 0.36, 0.40, bahanInterior, 0, 1.30, 1.42, { x: -0.28 });
  balok(g, 0.36, 0.55, 0.16, bahanJok, -0.42, 1.05, 0.02, { x: 0.12 });
  balok(g, 0.36, 0.55, 0.16, bahanJok, 0.42, 1.05, 0.02, { x: 0.12 });
  balok(g, 1.05, 0.50, 0.16, bahanJok, 0, 1.06, -0.95, { x: 0.10 });
  balok(g, 0.30, 0.40, 1.15, bahanInterior, 0, 0.92, 0.72);

  // ---- Windshield tinted besar membungkus depan ----
  const titikKacaDepan = (u, v) => {
    const a = u * 1.24;
    return V3(
      Math.sin(a) * 0.86,
      1.40 + v * 0.74 - u * u * 0.06,
      2.34 - v * 0.54 - (1 - Math.cos(a)) * 0.74
    );
  };
  bidangLengkung(titikKacaDepan, 16, 7, bahanKaca);
  // Pilar tengah ramping, pilar A warna badan, bingkai atas/bawah, wiper.
  jalurTabung(g, [0, 0.33, 0.66, 1].map(v => titikKacaDepan(0, v)), 0.030, bahanGelap);
  for (const s of [-1, 1]) {
    jalurTabung(g, [0, 0.33, 0.66, 1].map(v => titikKacaDepan(s * 0.99, v)), 0.045, bahanBadan);
    jalurTabung(g, [-1, -0.5, 0, 0.5, 1].map(u => titikKacaDepan(u, s > 0 ? 1 : 0)), 0.034, bahanGelap);
    const pangkal = titikKacaDepan(s * 0.46, 0.03);
    silinderAntar(g, pangkal, titikKacaDepan(s * 0.30, 0.55), 0.013, 0.013, bahanHitam, 6);
    // Pemotong kabel (wire cutter) di atas/bawah windshield khas AW139.
    if (s > 0) {
      siripVertikal([[-2.02, 2.14], [-1.86, 2.14], [-1.95, 2.34]], 0.035, bahanGelap);
      siripVertikal([[-2.34, 1.02], [-2.18, 1.02], [-2.27, 0.84]], 0.035, bahanGelap);
    }
  }

  // ---- Jendela samping besar gelap: pilot + 3 kabin, bingkai tipis ----
  // x0 = jarak permukaan sisi; panel sedikit membusung mengikuti kabin.
  const jendelaSisi = (s, zDepan, zBelakang, yBawah, yAtas, x0, miringDepan = 0) => {
    const panel = (margin, xGeser, mat) => bidangLengkung((u, v) => {
      const t = (u + 1) / 2;
      const zF = zDepan + margin + miringDepan * v;
      const zB = zBelakang - margin;
      const z = zF + t * (zB - zF);
      const y = (yBawah - margin) + v * ((yAtas + margin) - (yBawah - margin));
      const x = x0 + xGeser - Math.pow(v - 0.5, 2) * 0.055 - u * u * 0.018;
      return V3(s * x, y, z);
    }, 8, 5, mat);
    panel(0.035, -0.004, bahanGelap); // bingkai
    panel(0, 0.006, bahanKaca);       // kaca
  };
  for (const s of [-1, 1]) {
    jendelaSisi(s, 1.34, 0.60, 1.50, 2.10, 0.885, -0.30); // pilot, tepi depan miring
    jendelaSisi(s, 0.38, -0.20, 1.54, 2.08, 0.905);
    jendelaSisi(s, -0.42, -0.94, 1.54, 2.06, 0.885);
    jendelaSisi(s, -1.14, -1.56, 1.56, 2.00, 0.815);
    // Garis pintu pilot & kabin, rel pintu geser, pegangan.
    jalurTabung(g, [
      V3(s * 0.90, 0.86, 1.30), V3(s * 0.915, 1.48, 1.32),
      V3(s * 0.915, 1.48, 0.52), V3(s * 0.90, 0.86, 0.52), V3(s * 0.90, 0.86, 1.30)
    ], 0.015, bahanGelap, 6);
    jalurTabung(g, [
      V3(s * 0.90, 0.86, 0.44), V3(s * 0.915, 1.48, 0.44),
      V3(s * 0.875, 1.48, -1.02), V3(s * 0.855, 0.88, -1.02), V3(s * 0.90, 0.86, 0.44)
    ], 0.015, bahanGelap, 6);
    silinderAntar(g, V3(s * 0.90, 1.40, -1.05), V3(s * 0.78, 1.44, -1.95), 0.018, 0.018, bahanLogam, 6);
    balok(g, 0.05, 0.045, 0.24, bahanLogam, s * 0.925, 1.30, 1.08);
    balok(g, 0.05, 0.045, 0.24, bahanLogam, s * 0.925, 1.30, 0.24);
    // Step kabin di bawah pintu.
    balok(g, 0.26, 0.04, 0.44, bahanGelap, s * 0.98, 0.60, 0.75);
  }

  // ---- Stripe putih diagonal menyapu badan belakang/awal boom (referensi) ----
  loft([
    { z: -1.78, rx: 0.705, ryT: 0.585, ryB: 0.52, cy: 1.515, miring: 0.20 },
    { z: -2.02, rx: 0.595, ryT: 0.495, ryB: 0.445, cy: 1.535, miring: 0.20 },
    { z: -2.30, rx: 0.465, ryT: 0.415, ryB: 0.375, cy: 1.555, miring: 0.20 }
  ], bahanPutih, 28, 0.78);
  loft([
    { z: -2.34, rx: 0.455, ryT: 0.405, ryB: 0.365, cy: 1.56, miring: 0.20 },
    { z: -2.46, rx: 0.415, ryT: 0.375, ryB: 0.34, cy: 1.565, miring: 0.20 }
  ], bahanGelap, 28, 0.78);

  // ---- Dek mesin atap: fairing memanjang, intake, exhaust ----
  loft([
    { z: 1.05, rx: 0.26, ryT: 0.13, ryB: 0.18, cy: 2.12 },
    { z: 0.55, rx: 0.50, ryT: 0.25, ryB: 0.23, cy: 2.16 },
    { z: -0.25, rx: 0.55, ryT: 0.28, ryB: 0.24, cy: 2.17 },
    { z: -1.05, rx: 0.51, ryT: 0.26, ryB: 0.22, cy: 2.15 },
    { z: -1.65, rx: 0.38, ryT: 0.20, ryB: 0.18, cy: 2.10 },
    { z: -2.10, rx: 0.20, ryT: 0.12, ryB: 0.11, cy: 2.03 }
  ], bahanBadan, 24, 0.74);
  balok(g, 0.56, 0.045, 0.80, bahanHitam, 0, 2.44, 0.28); // grille intake atas
  for (const s of [-1, 1]) {
    const scoop = bola(g, 0.23, bahanBadan, s * 0.47, 2.26, 0.48, V3(0.72, 0.82, 1.45));
    scoop.rotation.x = 0.12;
    bola(g, 0.145, bahanHitam, s * 0.51, 2.28, 0.72, V3(0.78, 0.88, 0.42)); // mulut intake
    // Exhaust miring ke belakang-samping, mulut gelap berbingkai logam.
    silinderAntar(g, V3(s * 0.40, 2.22, -1.05), V3(s * 0.60, 2.28, -1.62), 0.125, 0.155, bahanLogam, 14);
    const mulut = pasangMesh(new THREE.CircleGeometry(0.13, 14), bahanHitam);
    mulut.position.set(s * 0.605, 2.282, -1.63);
    mulut.rotation.set(0.1, Math.PI + s * 0.34, 0);
  }
  bola(g, 0.12, bahanPutih, 0, 2.36, 0.92, V3(1, 0.62, 1.35)); // kubah GPS

  // ---- Mast pendek, swashplate, kubah fairing kepala rotor, 5 bilah ----
  silinderAntar(g, V3(0, 2.30, -0.08), V3(0, 2.62, -0.08), 0.21, 0.14, bahanBadan, 14); // fairing tiang
  silinderAntar(g, V3(0, 2.52, -0.08), V3(0, 2.84, -0.08), 0.055, 0.055, bahanLogam, 10); // mast
  const swashBawah = pasangMesh(new THREE.CylinderGeometry(0.29, 0.29, 0.045, 20), bahanLogam);
  swashBawah.position.set(0, 2.60, -0.08);
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 2.84, -0.08);
  g.add(rotorMain);
  const swashAtas = pasangMesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 20), bahanGelap, rotorMain);
  swashAtas.position.y = -0.20;
  // Bilah panjang ramping meruncing menyapu, grip, pitch link, ujung putih.
  const shapeBilah = new THREE.Shape();
  shapeBilah.moveTo(0.34, -0.100);
  shapeBilah.lineTo(2.72, -0.068);
  shapeBilah.quadraticCurveTo(3.00, -0.058, 3.06, 0.012);
  shapeBilah.lineTo(2.80, 0.062);
  shapeBilah.lineTo(0.36, 0.108);
  shapeBilah.closePath();
  const geoBilah = new THREE.ExtrudeGeometry(shapeBilah, {
    depth: 0.040, steps: 1, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.013, bevelSegments: 1
  });
  geoBilah.translate(0, 0, -0.020);
  for (let i = 0; i < 5; i++) {
    const lengan = new THREE.Group();
    lengan.rotation.y = (i * Math.PI * 2) / 5 + 0.31;
    rotorMain.add(lengan);
    const bilah = pasangMesh(geoBilah, bahanRotor, lengan);
    bilah.rotation.set(-Math.PI / 2 + 0.06, 0, 0); // pitch kolektif kecil
    const ujung = balok(lengan, 0.26, 0.048, 0.125, bahanPutih, 2.90, 0.010, -0.004);
    ujung.rotation.x = 0.06;
    silinderAntar(lengan, V3(0.10, 0, 0), V3(0.46, 0, 0), 0.072, 0.060, bahanGelap, 10); // grip
    silinderAntar(lengan, V3(0.23, -0.18, 0.10), V3(0.38, -0.02, 0.06), 0.015, 0.015, bahanLogam, 6); // pitch link
  }
  bola(rotorMain, 0.17, bahanGelap, 0, 0.02, 0, V3(1, 0.70, 1)); // hub
  // Kubah fairing kepala rotor warna badan seperti referensi.
  bola(rotorMain, 0.34, bahanBadan, 0, 0.10, 0, V3(1, 0.42, 1));

  // ---- Boom ekor panjang meruncing naik halus ----
  loft([
    { z: -2.15, rx: 0.40, ry: 0.38, cy: 1.57 },
    { z: -2.95, rx: 0.29, ry: 0.28, cy: 1.60 },
    { z: -3.80, rx: 0.215, ry: 0.215, cy: 1.64 },
    { z: -4.55, rx: 0.16, ry: 0.17, cy: 1.69 },
    { z: -5.10, rx: 0.125, ry: 0.14, cy: 1.74 },
    { z: -5.48, rx: 0.10, ry: 0.12, cy: 1.78 }
  ], bahanBadan, 20, 0.92);

  // Fin vertikal menyapu tinggi berujung membulat + sirip bawah + stinger.
  siripVertikal([
    [4.62, 1.72], [5.02, 2.80], [5.30, 2.96], [5.56, 2.88], [5.66, 2.55],
    [5.68, 1.70], [5.25, 1.60]
  ], 0.15, bahanBadan);
  // Stripe putih kecil di fin seperti referensi.
  siripVertikal([
    [5.18, 2.52], [5.60, 2.62], [5.62, 2.46], [5.22, 2.36]
  ], 0.165, bahanPutih);
  siripVertikal([[4.95, 1.68], [5.62, 1.68], [5.66, 1.24], [5.30, 1.30]], 0.09, bahanBadan);
  silinderAntar(g, V3(0, 1.34, -5.55), V3(0, 1.04, -5.78), 0.032, 0.018, bahanGelap, 8);

  // Fenestron: ring di fin + cakram gelap + bilah di dalam ring.
  const ringFenestron = pasangMesh(new THREE.TorusGeometry(0.40, 0.085, 12, 28), bahanBadan);
  ringFenestron.position.set(0, 2.04, -5.34);
  ringFenestron.rotation.y = Math.PI / 2;
  const cakramFenestron = pasangMesh(new THREE.CylinderGeometry(0.395, 0.395, 0.05, 24), bahanHitam);
  cakramFenestron.position.set(0, 2.04, -5.34);
  cakramFenestron.rotation.z = Math.PI / 2;
  // rotorTail berputar rotation.z oleh kontrol; group dimiringkan 90° di Y agar
  // bidang bilah lokal XY menjadi bidang YZ dunia (sumbu fenestron = X).
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0.055, 2.04, -5.34);
  rotorTail.rotation.y = Math.PI / 2;
  g.add(rotorTail);
  const shapeEkor = new THREE.Shape();
  shapeEkor.moveTo(-0.045, 0.07);
  shapeEkor.lineTo(-0.055, 0.32);
  shapeEkor.quadraticCurveTo(-0.05, 0.375, 0.01, 0.38);
  shapeEkor.lineTo(0.055, 0.32);
  shapeEkor.lineTo(0.045, 0.07);
  shapeEkor.closePath();
  const geoEkor = new THREE.ExtrudeGeometry(shapeEkor, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 1 });
  geoEkor.translate(0, 0, -0.014);
  for (let i = 0; i < 8; i++) {
    const lenganEkor = new THREE.Group();
    lenganEkor.rotation.z = (i * Math.PI * 2) / 8 + 0.2;
    rotorTail.add(lenganEkor);
    const bilahEkor = pasangMesh(geoEkor, bahanRotor, lenganEkor);
    bilahEkor.rotation.y = 0.42; // pitch bilah fenestron
  }
  bola(rotorTail, 0.085, bahanGelap, 0, 0, 0.02, V3(1, 1, 0.8));

  // Stabilizer horizontal di boom + endplate menyapu.
  const shapeStab = new THREE.Shape();
  shapeStab.moveTo(-1.16, 0.08);
  shapeStab.lineTo(-0.16, 0.24);
  shapeStab.lineTo(0.16, 0.24);
  shapeStab.lineTo(1.16, 0.08);
  shapeStab.lineTo(1.08, -0.15);
  shapeStab.lineTo(-1.08, -0.15);
  shapeStab.closePath();
  const geoStab = new THREE.ExtrudeGeometry(shapeStab, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.018, bevelSegments: 1 });
  const stab = pasangMesh(geoStab, bahanBadan);
  stab.rotation.x = -Math.PI / 2;
  stab.position.set(0, 1.86, -4.42);
  for (const s of [-1, 1]) {
    siripVertikal([[4.30, 1.82], [4.52, 2.08], [4.64, 2.08], [4.66, 1.80]], 0.045, bahanBadan, s * 1.12);
  }

  // ---- Stub wing/sponson + roda pendarat (kontak tanah y=0.13) ----
  // Geometri sponson per sisi (hindari scale.x negatif yang membalik winding).
  const geoSponson = s => {
    const shape = new THREE.Shape();
    shape.moveTo(s * 0.30, -0.30);
    shape.lineTo(s * 1.34, -0.16);
    shape.quadraticCurveTo(s * 1.44, -0.02, s * 1.34, 0.10);
    shape.lineTo(s * 0.34, 0.30);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.02, bevelSegments: 1 });
  };
  const roda = (x, y, z, r, lebarRoda) => {
    const ban = pasangMesh(new THREE.CylinderGeometry(r, r, lebarRoda, 20), bahanHitam);
    ban.position.set(x, y, z);
    ban.rotation.z = Math.PI / 2;
    const hub = pasangMesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, lebarRoda + 0.02, 14), bahanLogam);
    hub.position.set(x, y, z);
    hub.rotation.z = Math.PI / 2;
    return ban;
  };
  for (const s of [-1, 1]) {
    const sponson = pasangMesh(geoSponson(s), bahanBadan);
    sponson.rotation.set(-Math.PI / 2, 0, 0);
    sponson.position.set(0, 0.98, -0.52);
    // Roda utama di bawah ujung sponson + strut oleo ke perut.
    roda(s * 1.20, 0.40, -0.52, 0.27, 0.17);
    silinderAntar(g, V3(s * 1.20, 0.98, -0.52), V3(s * 1.20, 0.42, -0.52), 0.045, 0.04, bahanLogam, 10);
    silinderAntar(g, V3(s * 0.62, 0.84, -0.30), V3(s * 1.18, 0.48, -0.52), 0.032, 0.032, bahanGelap, 8);
    balok(g, 0.10, 0.34, 0.30, bahanBadan, s * 1.20, 0.72, -0.52); // fairing gear
  }
  // Roda hidung + strut garpu.
  roda(0, 0.34, 1.88, 0.21, 0.13);
  silinderAntar(g, V3(0, 0.86, 1.80), V3(0, 0.38, 1.88), 0.042, 0.038, bahanLogam, 10);
  silinderAntar(g, V3(-0.09, 0.52, 1.86), V3(-0.09, 0.34, 1.88), 0.024, 0.024, bahanGelap, 8);
  silinderAntar(g, V3(0.09, 0.52, 1.86), V3(0.09, 0.34, 1.88), 0.024, 0.024, bahanGelap, 8);
  balok(g, 0.16, 0.30, 0.42, bahanBadan, 0, 0.78, 1.82); // fairing roda hidung

  // ---- Detail kecil: lampu, pitot, antena ----
  // Hidung +Z: sisi kiri (port) = +X merah, kanan (starboard) = -X hijau.
  bola(g, 0.052, bahanMerah, 1.40, 1.02, -0.52);
  bola(g, 0.052, bahanHijau, -1.40, 1.02, -0.52);
  bola(g, 0.048, bahanMerah, 0, 2.99, -5.42); // beacon fin
  bola(g, 0.044, bahanMerah, 0, 0.78, -0.35); // beacon perut
  const lampuSorot = bola(g, 0.105, bahanLampu, 0, 1.02, 2.42, V3(1, 0.85, 0.55));
  lampuSorot.castShadow = false;
  silinderAntar(g, V3(0.52, 1.24, 2.05), V3(0.68, 1.20, 2.52), 0.015, 0.009, bahanLogam, 6); // pitot
  siripVertikal([[3.10, 1.42], [3.34, 1.42], [3.26, 1.16]], 0.032, bahanGelap); // antena blade bawah boom
  silinderAntar(g, V3(0, 2.34, 1.02), V3(0, 2.54, 0.90), 0.013, 0.008, bahanGelap, 6); // antena atap depan
  balok(g, 0.20, 0.06, 0.34, bahanGelap, 0, 0.80, 1.30); // sensor/radome perut depan

  g.userData.kendaraan = {
    jenis: 'helikopter',
    panjang: 8.6, lebar: 6.2, tinggi: 3.1,
    massa: 1700,
    kursiSupir: { x: 0, y: 0.72, z: 0.34 },
    skalaSupir: 0.60,
    offsetAmbang: 2.0,
    ambangZ: 0,
    ketinggianMin: 0.03,
    ketinggianMaks: 48,
    kecepatanMaju: 0,
    kecepatanY: 0,
    kecepatanRotor: 0,
    rotorMain,
    rotorTail
  };
}, { tipe: 'kendaraan' });
