// Helikopter utilitas RYULAB bergaya AW139 (referensi gambar user): badan
// panjang-ramping, windshield dua panel + jendela kabin terpisah berpilar
// badan, stripe putih diagonal kontinu ke boom, dek mesin bervolume, kubah
// fairing kepala rotor besar, 5 bilah, boom ramping taper halus, fin dengan
// fenestron ring besar, stabilizer kecil, sponson/stub wing dan roda pendarat.
// Sumbu hidung +Z, ekor -Z; kontrol dan animasi rotor ditangani controller.js.
tambahProperti('helikopter', (g, opsi, { THREE }) => {
  const warnaBadan = opsi.warna || 0xc81e1e;
  const bahanBadan = new THREE.MeshStandardMaterial({ color: warnaBadan, roughness: 0.32, metalness: 0.30 });
  const bahanPutih = new THREE.MeshStandardMaterial({ color: 0xf4f6f5, roughness: 0.38, metalness: 0.18 });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x1a222c, roughness: 0.52, metalness: 0.35 });
  const bahanHitam = new THREE.MeshStandardMaterial({ color: 0x0c1015, roughness: 0.72, metalness: 0.12 });
  const bahanLogam = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.30, metalness: 0.85 });
  // Kaca tinted gelap mengkilap: terbaca jelas, terpisah oleh pilar badan.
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
    const mesh = pasangMesh(new THREE.SphereGeometry(r, 18, 13), mat, parent);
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
  // Bidang melengkung parametrik fn(u,v)->Vector3, u dalam u0..u1, v dalam 0..1.
  const bidangLengkung = (fn, nu, nv, mat, parent = g, u0 = -1, u1 = 1) => {
    const vertices = [], indices = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = fn(u0 + ((u1 - u0) * i) / nu, j / nv);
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

  // ---- Fuselage panjang-ramping proporsi AW139: hidung landai meruncing ----
  loft([
    { z: 3.02, rx: 0.03, ryT: 0.06, ryB: 0.08, cy: 1.30 },
    { z: 2.88, rx: 0.24, ryT: 0.20, ryB: 0.26, cy: 1.31 },
    { z: 2.60, rx: 0.44, ryT: 0.36, ryB: 0.42, cy: 1.34 },
    { z: 2.22, rx: 0.62, ryT: 0.50, ryB: 0.52, cy: 1.38 },
    { z: 1.78, rx: 0.76, ryT: 0.60, ryB: 0.58, cy: 1.42 },
    { z: 1.25, rx: 0.84, ryT: 0.66, ryB: 0.62, cy: 1.45 },
    { z: 0.55, rx: 0.87, ryT: 0.68, ryB: 0.63, cy: 1.46 },
    { z: -0.25, rx: 0.87, ryT: 0.68, ryB: 0.63, cy: 1.46 },
    { z: -1.05, rx: 0.84, ryT: 0.65, ryB: 0.60, cy: 1.47 },
    { z: -1.72, rx: 0.78, ryT: 0.60, ryB: 0.55, cy: 1.49 },
    { z: -2.32, rx: 0.68, ryT: 0.53, ryB: 0.48, cy: 1.52 },
    { z: -2.82, rx: 0.55, ryT: 0.44, ryB: 0.40, cy: 1.55 }
  ], bahanBadan, 32, 0.74);
  // Panel dagu gelap di bawah hidung seperti referensi.
  loft([
    { z: 2.82, rx: 0.22, ryT: 0.06, ryB: 0.24, cy: 1.12 },
    { z: 2.48, rx: 0.42, ryT: 0.07, ryB: 0.40, cy: 1.11 },
    { z: 2.05, rx: 0.58, ryT: 0.07, ryB: 0.46, cy: 1.12 },
    { z: 1.68, rx: 0.66, ryT: 0.06, ryB: 0.42, cy: 1.15 }
  ], bahanGelap, 24, 0.78);

  // ---- Interior samar di balik kaca: dasbor, jok pilot, konsol, jok kabin ----
  balok(g, 1.15, 0.36, 0.40, bahanInterior, 0, 1.30, 1.72, { x: -0.28 });
  balok(g, 0.36, 0.55, 0.16, bahanJok, -0.42, 1.05, 0.18, { x: 0.12 });
  balok(g, 0.36, 0.55, 0.16, bahanJok, 0.42, 1.05, 0.18, { x: 0.12 });
  balok(g, 1.05, 0.50, 0.16, bahanJok, 0, 1.06, -1.05, { x: 0.10 });
  balok(g, 0.30, 0.40, 1.30, bahanInterior, 0, 0.92, 0.85);

  // ---- Windshield DUA panel miring terpisah: pilar tengah + pilar A badan ----
  const titikKacaDepan = (u, v) => {
    const a = u * 1.15;
    return V3(
      Math.sin(a) * 0.80,
      1.42 + v * 0.66 - u * u * 0.05,
      2.60 - v * 0.58 - (1 - Math.cos(a)) * 0.62
    );
  };
  for (const s of [-1, 1]) {
    // Panel kaca hanya u 0.08..0.78: celah pilar tengah dan pilar A badan.
    bidangLengkung(titikKacaDepan, 10, 7, bahanKaca, g, s > 0 ? 0.08 : -0.78, s > 0 ? 0.78 : -0.08);
    // Bingkai tipis tepi dalam/luar panel.
    jalurTabung(g, [0, 0.33, 0.66, 1].map(v => titikKacaDepan(s * 0.08, v)), 0.020, bahanGelap, 6);
    jalurTabung(g, [0, 0.33, 0.66, 1].map(v => titikKacaDepan(s * 0.78, v)), 0.020, bahanGelap, 6);
    // Pilar A warna badan cukup lebar di celah u 0.78..1.0.
    jalurTabung(g, [0, 0.33, 0.66, 1].map(v => titikKacaDepan(s * 0.90, v)), 0.058, bahanBadan, 8);
    // Bingkai atas/bawah tipis per panel.
    for (const v of [0, 1]) {
      jalurTabung(g, [0.08, 0.43, 0.78].map(u => titikKacaDepan(s * u, v)), 0.020, bahanGelap, 6);
    }
    // Wiper ramping di tiap panel.
    silinderAntar(g, titikKacaDepan(s * 0.42, 0.03), titikKacaDepan(s * 0.28, 0.52), 0.011, 0.011, bahanHitam, 6);
  }
  // Pilar tengah warna badan.
  jalurTabung(g, [0, 0.33, 0.66, 1].map(v => titikKacaDepan(0, v)), 0.040, bahanBadan, 8);

  // ---- Jendela samping terpisah: pilot + 3 kabin, pilar badan di antaranya ----
  // Panel persegi membulat diekstrusi tipis; bingkai gelap sedikit lebih besar.
  const bentukJendela = (w, h, r, miringDepan = 0) => {
    const shape = new THREE.Shape();
    const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
    shape.moveTo(x0 + r, y0);
    shape.lineTo(x1 - r, y0);
    shape.quadraticCurveTo(x1, y0, x1, y0 + r);
    shape.lineTo(x1 + miringDepan, y1 - r);
    shape.quadraticCurveTo(x1 + miringDepan, y1, x1 + miringDepan - r, y1);
    shape.lineTo(x0 + r, y1);
    shape.quadraticCurveTo(x0, y1, x0, y1 - r);
    shape.lineTo(x0, y0 + r);
    shape.quadraticCurveTo(x0, y0, x0 + r, y0);
    return shape;
  };
  const jendelaSisi = (s, zC, yC, w, h, x0, miringDepan = 0) => {
    for (const [dw, mat, dx] of [[0.055, bahanGelap, -0.006], [0, bahanKaca, 0.008]]) {
      const geo = new THREE.ExtrudeGeometry(
        bentukJendela(w + dw, h + dw, 0.10, miringDepan),
        { depth: 0.018, bevelEnabled: false }
      );
      const mesh = pasangMesh(geo, mat);
      // Bentuk XY -> bidang ZY: sisi +X rotasi Y +90°, sisi -X rotasi Y -90°.
      mesh.rotation.y = s * Math.PI / 2;
      mesh.position.set(s * (x0 + dx), yC, zC);
    }
  };
  for (const s of [-1, 1]) {
    jendelaSisi(s, 1.16, 1.78, 0.70, 0.58, 0.845, 0.22); // pilot, tepi atas condong
    jendelaSisi(s, 0.30, 1.77, 0.52, 0.56, 0.872);
    jendelaSisi(s, -0.50, 1.77, 0.52, 0.56, 0.862);
    jendelaSisi(s, -1.28, 1.76, 0.46, 0.54, 0.822);
    // Garis pintu tipis mengikuti kontur sisi (x berubah menurut tinggi).
    const garisPintu = (zDepan, zBelakang, xBawah, xTengah, xAtas) => {
      jalurTabung(g, [
        V3(s * xBawah, 0.88, zDepan), V3(s * xTengah, 1.50, zDepan),
        V3(s * xAtas, 2.06, zDepan - 0.08), V3(s * xAtas, 2.06, zBelakang + 0.08),
        V3(s * xBawah, 0.88, zBelakang), V3(s * xBawah, 0.88, zDepan)
      ], 0.011, bahanGelap, 6);
    };
    garisPintu(1.66, 0.70, 0.815, 0.865, 0.78);
    garisPintu(0.62, -1.62, 0.835, 0.885, 0.79);
    // Rel pintu geser halus + pegangan ramping.
    silinderAntar(g, V3(s * 0.865, 1.38, -1.60), V3(s * 0.72, 1.42, -2.35), 0.014, 0.014, bahanLogam, 6);
    balok(g, 0.04, 0.035, 0.20, bahanLogam, s * 0.885, 1.32, 1.42);
    balok(g, 0.04, 0.035, 0.20, bahanLogam, s * 0.895, 1.32, 0.42);
    // Step kabin di bawah pintu.
    balok(g, 0.26, 0.04, 0.44, bahanGelap, s * 0.96, 0.62, 0.55);
  }

  // ---- Stripe putih diagonal kontinu badan belakang -> awal boom ----
  // Stasiun mengikuti profil fuselage/boom +0,015 agar menyatu permukaan;
  // miring negatif: bagian atas stripe lebih ke ekor, bawah lebih ke depan.
  loft([
    { z: -1.92, rx: 0.755, ryT: 0.590, ryB: 0.540, cy: 1.497, miring: -0.42 },
    { z: -2.32, rx: 0.695, ryT: 0.545, ryB: 0.495, cy: 1.52, miring: -0.42 },
    { z: -2.72, rx: 0.585, ryT: 0.475, ryB: 0.430, cy: 1.545, miring: -0.42 },
    { z: -3.08, rx: 0.475, ryT: 0.415, ryB: 0.380, cy: 1.575, miring: -0.42 }
  ], bahanPutih, 28, 0.78);
  loft([
    { z: -3.14, rx: 0.460, ryT: 0.400, ryB: 0.365, cy: 1.58, miring: -0.42 },
    { z: -3.30, rx: 0.420, ryT: 0.372, ryB: 0.340, cy: 1.59, miring: -0.42 }
  ], bahanGelap, 28, 0.78);

  // ---- Dek mesin bervolume memanjang: intake, exhaust jelas ----
  loft([
    { z: 1.38, rx: 0.24, ryT: 0.16, ryB: 0.20, cy: 2.08 },
    { z: 0.72, rx: 0.52, ryT: 0.30, ryB: 0.24, cy: 2.12 },
    { z: -0.20, rx: 0.57, ryT: 0.32, ryB: 0.25, cy: 2.13 },
    { z: -1.10, rx: 0.53, ryT: 0.30, ryB: 0.23, cy: 2.11 },
    { z: -1.82, rx: 0.43, ryT: 0.24, ryB: 0.20, cy: 2.06 },
    { z: -2.38, rx: 0.28, ryT: 0.16, ryB: 0.14, cy: 2.00 }
  ], bahanBadan, 24, 0.74);
  balok(g, 0.58, 0.045, 0.85, bahanHitam, 0, 2.445, 0.30); // grille intake atas
  for (const s of [-1, 1]) {
    const scoop = bola(g, 0.25, bahanBadan, s * 0.50, 2.28, 0.52, V3(0.74, 0.85, 1.55));
    scoop.rotation.x = 0.12;
    bola(g, 0.155, bahanHitam, s * 0.54, 2.30, 0.80, V3(0.78, 0.90, 0.42)); // mulut intake
    // Exhaust besar miring ke belakang-samping, mulut gelap berbingkai logam.
    silinderAntar(g, V3(s * 0.42, 2.24, -1.15), V3(s * 0.64, 2.30, -1.78), 0.140, 0.175, bahanLogam, 14);
    const mulut = pasangMesh(new THREE.CircleGeometry(0.15, 14), bahanHitam);
    mulut.position.set(s * 0.645, 2.302, -1.79);
    mulut.rotation.set(0.1, Math.PI + s * 0.34, 0);
  }
  bola(g, 0.12, bahanPutih, 0, 2.38, 1.02, V3(1, 0.62, 1.35)); // kubah GPS

  // ---- Mast pendek kokoh, swashplate, kubah fairing besar, 5 bilah ----
  silinderAntar(g, V3(0, 2.32, -0.15), V3(0, 2.78, -0.15), 0.27, 0.17, bahanBadan, 16); // fairing tiang
  silinderAntar(g, V3(0, 2.62, -0.15), V3(0, 2.95, -0.15), 0.065, 0.065, bahanLogam, 10); // mast
  const swashBawah = pasangMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 20), bahanLogam);
  swashBawah.position.set(0, 2.72, -0.15);
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 2.95, -0.15);
  rotorMain.rotation.y = 0.50; // yaw parkir: 5 bilah menyebar terbaca
  g.add(rotorMain);
  const swashAtas = pasangMesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 20), bahanGelap, rotorMain);
  swashAtas.position.y = -0.20;
  // Bilah panjang ramping meruncing menyapu (diameter rotor ±6,6), grip, pitch link.
  const shapeBilah = new THREE.Shape();
  shapeBilah.moveTo(0.36, -0.105);
  shapeBilah.lineTo(2.95, -0.062);
  shapeBilah.quadraticCurveTo(3.24, -0.052, 3.30, 0.014);
  shapeBilah.lineTo(3.02, 0.058);
  shapeBilah.lineTo(0.38, 0.112);
  shapeBilah.closePath();
  const geoBilah = new THREE.ExtrudeGeometry(shapeBilah, {
    depth: 0.040, steps: 1, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.013, bevelSegments: 1
  });
  geoBilah.translate(0, 0, -0.020);
  for (let i = 0; i < 5; i++) {
    const lengan = new THREE.Group();
    lengan.rotation.y = (i * Math.PI * 2) / 5;
    rotorMain.add(lengan);
    const bilah = pasangMesh(geoBilah, bahanRotor, lengan);
    bilah.rotation.set(-Math.PI / 2 + 0.06, 0, 0); // pitch kolektif kecil
    const ujung = balok(lengan, 0.28, 0.048, 0.115, bahanPutih, 3.13, 0.010, -0.004);
    ujung.rotation.x = 0.06;
    silinderAntar(lengan, V3(0.10, 0, 0), V3(0.50, 0, 0), 0.075, 0.062, bahanGelap, 10); // grip
    silinderAntar(lengan, V3(0.24, -0.18, 0.11), V3(0.40, -0.02, 0.06), 0.015, 0.015, bahanLogam, 6); // pitch link
  }
  bola(rotorMain, 0.18, bahanGelap, 0, 0.02, 0, V3(1, 0.70, 1)); // hub
  // Kubah fairing kepala rotor besar membulat warna badan seperti referensi.
  bola(rotorMain, 0.46, bahanBadan, 0, 0.12, 0, V3(1, 0.48, 1));

  // ---- Boom ekor ramping taper halus bertahap ----
  loft([
    { z: -2.55, rx: 0.49, ry: 0.45, cy: 1.565 },
    { z: -3.20, rx: 0.40, ry: 0.375, cy: 1.60 },
    { z: -3.90, rx: 0.32, ry: 0.31, cy: 1.64 },
    { z: -4.60, rx: 0.25, ry: 0.255, cy: 1.69 },
    { z: -5.25, rx: 0.19, ry: 0.205, cy: 1.74 },
    { z: -5.85, rx: 0.14, ry: 0.16, cy: 1.79 },
    { z: -6.05, rx: 0.115, ry: 0.14, cy: 1.82 }
  ], bahanBadan, 20, 0.92);

  // Fin vertikal menyapu + sirip bawah + stinger.
  siripVertikal([
    [5.08, 1.74], [5.48, 2.92], [5.80, 3.06], [6.10, 2.94], [6.20, 2.40],
    [6.18, 1.66], [5.65, 1.56]
  ], 0.15, bahanBadan);
  // Stripe putih kecil di fin menyambung wajar di atas fenestron.
  siripVertikal([
    [5.52, 2.78], [6.08, 2.86], [6.10, 2.72], [5.56, 2.64]
  ], 0.165, bahanPutih);
  siripVertikal([[5.30, 1.66], [6.10, 1.66], [6.14, 1.20], [5.72, 1.26]], 0.09, bahanBadan);
  silinderAntar(g, V3(0, 1.30, -6.05), V3(0, 1.02, -6.16), 0.030, 0.016, bahanGelap, 8);

  // Fenestron BESAR: ring terbuka jelas, cakram sangat gelap, bilah terbaca.
  const pusatFenestron = { y: 2.16, z: -5.66 };
  const ringFenestron = pasangMesh(new THREE.TorusGeometry(0.45, 0.095, 12, 32), bahanBadan);
  ringFenestron.position.set(0, pusatFenestron.y, pusatFenestron.z);
  ringFenestron.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    const ringPutih = pasangMesh(new THREE.TorusGeometry(0.45, 0.032, 10, 32), bahanPutih);
    ringPutih.position.set(s * 0.085, pusatFenestron.y, pusatFenestron.z);
    ringPutih.rotation.y = Math.PI / 2;
  }
  const cakramFenestron = pasangMesh(new THREE.CylinderGeometry(0.445, 0.445, 0.05, 28), bahanHitam);
  cakramFenestron.position.set(0, pusatFenestron.y, pusatFenestron.z);
  cakramFenestron.rotation.z = Math.PI / 2;
  // rotorTail berputar rotation.z oleh kontrol; group dimiringkan 90° di Y agar
  // bidang bilah lokal XY menjadi bidang YZ dunia (sumbu fenestron = X).
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0.06, pusatFenestron.y, pusatFenestron.z);
  rotorTail.rotation.y = Math.PI / 2;
  g.add(rotorTail);
  const shapeEkor = new THREE.Shape();
  shapeEkor.moveTo(-0.050, 0.08);
  shapeEkor.lineTo(-0.062, 0.36);
  shapeEkor.quadraticCurveTo(-0.056, 0.425, 0.012, 0.43);
  shapeEkor.lineTo(0.062, 0.36);
  shapeEkor.lineTo(0.050, 0.08);
  shapeEkor.closePath();
  const geoEkor = new THREE.ExtrudeGeometry(shapeEkor, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 1 });
  geoEkor.translate(0, 0, -0.014);
  for (let i = 0; i < 10; i++) {
    const lenganEkor = new THREE.Group();
    lenganEkor.rotation.z = (i * Math.PI * 2) / 10 + 0.2;
    rotorTail.add(lenganEkor);
    const bilahEkor = pasangMesh(geoEkor, bahanRotor, lenganEkor);
    bilahEkor.rotation.y = 0.42; // pitch bilah fenestron
  }
  bola(rotorTail, 0.095, bahanGelap, 0, 0, 0.02, V3(1, 1, 0.8));

  // Stabilizer horizontal kecil di boom + endplate kecil.
  const shapeStab = new THREE.Shape();
  shapeStab.moveTo(-0.86, 0.05);
  shapeStab.lineTo(-0.14, 0.17);
  shapeStab.lineTo(0.14, 0.17);
  shapeStab.lineTo(0.86, 0.05);
  shapeStab.lineTo(0.80, -0.13);
  shapeStab.lineTo(-0.80, -0.13);
  shapeStab.closePath();
  const geoStab = new THREE.ExtrudeGeometry(shapeStab, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.016, bevelSegments: 1 });
  const stab = pasangMesh(geoStab, bahanBadan);
  stab.rotation.x = -Math.PI / 2;
  stab.position.set(0, 1.92, -4.95);
  for (const s of [-1, 1]) {
    siripVertikal([[4.82, 1.90], [4.98, 2.10], [5.08, 2.10], [5.10, 1.88]], 0.04, bahanBadan, s * 0.83);
  }

  // ---- Sponson/stub wing jelas memanjang + roda utama (kontak y=0.13) ----
  const geoSponson = s => {
    const shape = new THREE.Shape();
    shape.moveTo(s * 0.28, -0.68);
    shape.lineTo(s * 1.38, -0.42);
    shape.quadraticCurveTo(s * 1.54, -0.28, s * 1.50, -0.08);
    shape.lineTo(s * 1.42, 0.38);
    shape.quadraticCurveTo(s * 1.38, 0.55, s * 1.20, 0.60);
    shape.lineTo(s * 0.32, 0.78);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.085, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.022, bevelSegments: 1 });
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
    sponson.position.set(0, 0.94, -0.55);
    // Fairing gear memanjang di bawah sponson menampung roda utama.
    const fairing = bola(g, 0.30, bahanBadan, s * 1.28, 0.72, -0.85, V3(0.62, 0.85, 1.55));
    fairing.rotation.x = 0.05;
    roda(s * 1.30, 0.41, -0.85, 0.28, 0.18);
    silinderAntar(g, V3(s * 1.30, 0.94, -0.85), V3(s * 1.30, 0.44, -0.85), 0.045, 0.04, bahanLogam, 10);
    silinderAntar(g, V3(s * 0.60, 0.82, -0.55), V3(s * 1.28, 0.50, -0.85), 0.032, 0.032, bahanGelap, 8);
  }
  // Roda hidung + strut garpu.
  roda(0, 0.34, 2.12, 0.21, 0.13);
  silinderAntar(g, V3(0, 0.88, 2.04), V3(0, 0.38, 2.12), 0.042, 0.038, bahanLogam, 10);
  silinderAntar(g, V3(-0.09, 0.54, 2.10), V3(-0.09, 0.34, 2.12), 0.024, 0.024, bahanGelap, 8);
  silinderAntar(g, V3(0.09, 0.54, 2.10), V3(0.09, 0.34, 2.12), 0.024, 0.024, bahanGelap, 8);
  balok(g, 0.16, 0.32, 0.46, bahanBadan, 0, 0.80, 2.06); // fairing roda hidung

  // ---- Detail kecil: lampu, pitot pendek, antena wajar (tanpa spike hidung) ----
  // Hidung +Z: sisi kiri (port) = +X merah, kanan (starboard) = -X hijau.
  bola(g, 0.052, bahanMerah, 1.52, 0.98, -0.85);
  bola(g, 0.052, bahanHijau, -1.52, 0.98, -0.85);
  bola(g, 0.048, bahanMerah, 0, 3.09, -5.82); // beacon fin
  bola(g, 0.044, bahanMerah, 0, 0.78, -0.35); // beacon perut
  const lampuSorot = bola(g, 0.105, bahanLampu, 0, 1.04, 2.72, V3(1, 0.85, 0.55));
  lampuSorot.castShadow = false;
  silinderAntar(g, V3(0.50, 1.22, 2.30), V3(0.62, 1.19, 2.66), 0.014, 0.008, bahanLogam, 6); // pitot pendek
  siripVertikal([[3.45, 1.40], [3.68, 1.40], [3.60, 1.16]], 0.032, bahanGelap); // antena blade bawah boom
  siripVertikal([[-1.30, 2.42], [-1.12, 2.42], [-1.22, 2.56]], 0.03, bahanGelap); // antena blade atap kabin
  balok(g, 0.20, 0.06, 0.34, bahanGelap, 0, 0.80, 1.45); // sensor/radome perut depan

  g.userData.kendaraan = {
    jenis: 'helikopter',
    panjang: 9.2, lebar: 6.6, tinggi: 3.2,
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
