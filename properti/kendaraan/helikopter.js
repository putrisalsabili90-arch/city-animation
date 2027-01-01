// Helikopter utilitas RYULAB bergaya Bell/H125: fuselage aerodinamis, kanopi
// gelembung, dek mesin, boom ekor meruncing, skid melengkung dan rotor parametrik.
// Sumbu hidung +Z, ekor -Z; kontrol dan animasi rotor ditangani controller.js.
tambahProperti('helikopter', (g, opsi, { THREE }) => {
  const warnaBadan = opsi.warna || 0x159b80;
  const bahanBadan = new THREE.MeshStandardMaterial({ color: warnaBadan, roughness: 0.38, metalness: 0.28 });
  const bahanPutih = new THREE.MeshStandardMaterial({ color: 0xf2f5f3, roughness: 0.42, metalness: 0.18 });
  const bahanLime = new THREE.MeshStandardMaterial({ color: 0x9bea23, roughness: 0.45, metalness: 0.15 });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.55, metalness: 0.35 });
  const bahanLogam = new THREE.MeshStandardMaterial({ color: 0x8b98a5, roughness: 0.32, metalness: 0.85 });
  const bahanKaca = new THREE.MeshStandardMaterial({
    color: 0x0d2f45, roughness: 0.08, metalness: 0.35,
    transparent: true, opacity: 0.82, side: THREE.DoubleSide
  });
  // Rotor must stay visible from both sides while the player camera is below it.
  const bahanRotor = new THREE.MeshStandardMaterial({ color: 0x232e3a, roughness: 0.48, metalness: 0.3, side: THREE.DoubleSide });
  const bahanLampu = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const bahanMerah = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const bahanHijau = new THREE.MeshBasicMaterial({ color: 0x2aff66 });
  const bahanInterior = new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.85, metalness: 0.05 });
  const bahanJok = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9, metalness: 0.0 });

  let jumlahMesh = 0;
  const pasangMesh = (geo, mat, parent = g) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    jumlahMesh++;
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
    const mesh = pasangMesh(new THREE.SphereGeometry(r, 14, 10), mat, parent);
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
  // Rangkaian tabung menyambung titik-titik (skid, bingkai, rel pintu).
  const jalurTabung = (parent, titik, r, mat, seg = 8) => {
    for (let i = 0; i < titik.length - 1; i++) silinderAntar(parent, titik[i], titik[i + 1], r, r, mat, seg);
  };
  // Loft penampang superellipse: sisi kabin lebih rata, atap/perut bisa beda tinggi.
  const loft = (stations, mat, radial = 28, pangkat = 0.8) => {
    const vertices = [], indices = [];
    const tanda = v => Math.sign(v) * Math.pow(Math.abs(v), pangkat);
    for (const ring of stations) {
      for (let i = 0; i < radial; i++) {
        const a = (i / radial) * Math.PI * 2;
        const c = tanda(Math.cos(a)), s = tanda(Math.sin(a));
        const ry = s >= 0 ? (ring.ryT ?? ring.ry) : (ring.ryB ?? ring.ry);
        vertices.push((ring.cx || 0) + c * ring.rx, ring.cy + s * ry, ring.z);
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
  // Bidang melengkung parametrik fn(u,v)->Vector3, u dan v dalam -1..1 / 0..1.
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
  // Ekstrusi bentuk 2D (x=memanjang, y=tinggi) menjadi sirip vertikal di bidang ZY.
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

  // ---- Fuselage: hidung membulat meruncing, kabin ramping, menyatu ke boom ----
  loft([
    { z: 2.48, rx: 0.05, ryT: 0.09, ryB: 0.11, cy: 1.36 },
    { z: 2.34, rx: 0.32, ryT: 0.28, ryB: 0.33, cy: 1.38 },
    { z: 2.06, rx: 0.57, ryT: 0.47, ryB: 0.52, cy: 1.41 },
    { z: 1.66, rx: 0.77, ryT: 0.61, ryB: 0.63, cy: 1.44 },
    { z: 1.10, rx: 0.89, ryT: 0.71, ryB: 0.71, cy: 1.45 },
    { z: 0.40, rx: 0.93, ryT: 0.75, ryB: 0.75, cy: 1.45 },
    { z: -0.40, rx: 0.92, ryT: 0.74, ryB: 0.74, cy: 1.45 },
    { z: -1.05, rx: 0.85, ryT: 0.67, ryB: 0.65, cy: 1.46 },
    { z: -1.55, rx: 0.71, ryT: 0.55, ryB: 0.51, cy: 1.48 },
    { z: -1.95, rx: 0.51, ryT: 0.41, ryB: 0.37, cy: 1.50 },
    { z: -2.28, rx: 0.33, ryT: 0.29, ryB: 0.26, cy: 1.52 }
  ], bahanBadan, 32, 0.78);
  // Perut putih menyatu (bukan balok tempel): loft tipis mengikuti bagian bawah.
  loft([
    { z: 1.95, rx: 0.50, ryT: 0.10, ryB: 0.50, cy: 1.16 },
    { z: 1.10, rx: 0.82, ryT: 0.12, ryB: 0.68, cy: 1.14 },
    { z: 0.00, rx: 0.86, ryT: 0.12, ryB: 0.71, cy: 1.14 },
    { z: -1.05, rx: 0.78, ryT: 0.11, ryB: 0.61, cy: 1.16 },
    { z: -1.80, rx: 0.48, ryT: 0.09, ryB: 0.39, cy: 1.22 }
  ], bahanPutih, 28, 0.8);

  // ---- Interior samar di balik kaca: dasbor, jok, konsol ----
  balok(g, 1.15, 0.34, 0.42, bahanInterior, 0, 1.28, 1.28, { x: -0.25 });
  balok(g, 0.34, 0.5, 0.16, bahanJok, -0.42, 1.02, -0.18, { x: 0.12 });
  balok(g, 0.34, 0.5, 0.16, bahanJok, 0.42, 1.02, -0.18, { x: 0.12 });
  balok(g, 0.3, 0.42, 1.1, bahanInterior, 0, 0.88, 0.55);

  // ---- Kanopi gelembung: kaca depan melengkung membungkus + jendela samping ----
  const titikKacaDepan = (u, v) => {
    const a = u * 1.12;
    return V3(
      Math.sin(a) * 0.90,
      1.40 + v * 0.70 - u * u * 0.07,
      2.00 - v * 0.40 - (1 - Math.cos(a)) * 0.92
    );
  };
  bidangLengkung(titikKacaDepan, 14, 6, bahanKaca);
  // Pilar tengah, pilar A samping, bingkai atas/bawah mengikuti lengkung kaca.
  jalurTabung(g, [0, 0.35, 0.7, 1].map(v => titikKacaDepan(0, v)), 0.032, bahanGelap);
  for (const s of [-1, 1]) {
    jalurTabung(g, [0, 0.35, 0.7, 1].map(v => titikKacaDepan(s * 0.99, v)), 0.04, bahanBadan);
    jalurTabung(g, [-1, -0.5, 0, 0.5, 1].map(u => titikKacaDepan(u, s > 0 ? 1 : 0)), 0.032, bahanGelap);
    // Wiper di kaca depan.
    const pangkal = titikKacaDepan(s * 0.45, 0.04);
    silinderAntar(g, pangkal, titikKacaDepan(s * 0.30, 0.52), 0.012, 0.012, bahanGelap, 6);
  }
  // Jendela samping depan + belakang mengikuti permukaan kabin.
  for (const s of [-1, 1]) {
    const jendela = (z0, z1, y0, y1) => bidangLengkung((u, v) => {
      const z = z0 + ((u + 1) / 2) * (z1 - z0);
      const y = y0 + v * (y1 - y0);
      const lengkung = 0.945 - Math.pow(Math.abs(y - 1.45) / 0.75, 2) * 0.10 - Math.max(0, Math.abs(z - 0.1) - 0.9) * 0.12;
      return V3(s * lengkung, y, z);
    }, 8, 4, bahanKaca);
    jendela(1.02, 0.02, 1.47, 2.02);
    jendela(-0.18, -1.08, 1.50, 1.98);
    // Bingkai jendela + pilar B.
    jalurTabung(g, [V3(s * 0.90, 2.04, 1.0), V3(s * 0.945, 2.05, 0.4), V3(s * 0.92, 2.0, -1.06)], 0.03, bahanGelap);
    jalurTabung(g, [V3(s * 0.95, 1.46, 1.0), V3(s * 0.96, 1.45, 0.0), V3(s * 0.90, 1.48, -1.08)], 0.03, bahanGelap);
    silinderAntar(g, V3(s * 0.95, 1.45, -0.08), V3(s * 0.93, 2.03, -0.10), 0.035, 0.035, bahanBadan, 8);
    // Garis pintu geser, rel, dan pegangan.
    jalurTabung(g, [
      V3(s * 0.94, 0.82, 0.95), V3(s * 0.95, 1.44, 0.98),
      V3(s * 0.95, 1.44, -0.12), V3(s * 0.94, 0.82, -0.12), V3(s * 0.94, 0.82, 0.95)
    ], 0.016, bahanGelap, 6);
    silinderAntar(g, V3(s * 0.93, 1.38, -0.15), V3(s * 0.86, 1.40, -1.45), 0.02, 0.02, bahanLogam, 6);
    balok(g, 0.05, 0.045, 0.22, bahanLogam, s * 0.96, 1.24, 0.78);
  }

  // ---- Livery: cheatline lime+putih menyapu mengikuti badan sampai boom ----
  for (const s of [-1, 1]) {
    const strip = (yTengah, tebal, mat) => bidangLengkung((u, v) => {
      const z = 1.85 - ((u + 1) / 2) * 4.6; // 1.85 .. -2.75
      const naik = Math.max(0, -z - 0.6) * 0.10;
      const y = yTengah + naik + (v - 0.5) * tebal;
      const lebar = z > -1.9
        ? 0.945 - Math.pow(Math.abs(y - 1.45) / 0.8, 2) * 0.09 - Math.max(0, z - 1.1) * 0.22
        : 0.40 - (-z - 1.9) * 0.16;
      return V3(s * (lebar + 0.006), y, z);
    }, 18, 1, mat);
    strip(1.13, 0.17, bahanLime);
    strip(1.29, 0.055, bahanPutih);
  }

  // ---- Dek mesin: fairing atap, intake, exhaust, grille ----
  loft([
    { z: 0.95, rx: 0.30, ryT: 0.16, ryB: 0.20, cy: 2.10 },
    { z: 0.45, rx: 0.52, ryT: 0.26, ryB: 0.24, cy: 2.14 },
    { z: -0.35, rx: 0.56, ryT: 0.28, ryB: 0.25, cy: 2.15 },
    { z: -1.05, rx: 0.50, ryT: 0.25, ryB: 0.22, cy: 2.13 },
    { z: -1.60, rx: 0.34, ryT: 0.18, ryB: 0.17, cy: 2.08 },
    { z: -1.95, rx: 0.16, ryT: 0.10, ryB: 0.10, cy: 2.02 }
  ], bahanBadan, 24, 0.75);
  balok(g, 0.62, 0.05, 0.95, bahanGelap, 0, 2.42, -0.45); // grille atas
  for (const s of [-1, 1]) {
    // Intake scoop samping dengan mulut gelap.
    const scoop = bola(g, 0.24, bahanBadan, s * 0.48, 2.24, 0.42, V3(0.75, 0.85, 1.5));
    scoop.rotation.x = 0.15;
    bola(g, 0.15, bahanGelap, s * 0.52, 2.26, 0.66, V3(0.8, 0.9, 0.45));
    // Exhaust miring ke belakang-samping, mulut gelap berbingkai logam.
    silinderAntar(g, V3(s * 0.42, 2.20, -0.95), V3(s * 0.62, 2.26, -1.52), 0.13, 0.16, bahanLogam, 14);
    const mulut = pasangMesh(new THREE.CircleGeometry(0.135, 14), bahanGelap);
    mulut.position.set(s * 0.625, 2.262, -1.53);
    mulut.rotation.set(0.1, Math.PI + s * 0.35, 0);
  }
  bola(g, 0.13, bahanPutih, 0, 2.38, 0.72, V3(1, 0.65, 1.4)); // kubah GPS/antena

  // ---- Tiang rotor, swashplate, kepala rotor ----
  silinderAntar(g, V3(0, 2.28, -0.05), V3(0, 2.60, -0.05), 0.20, 0.13, bahanBadan, 14); // fairing tiang
  silinderAntar(g, V3(0, 2.55, -0.05), V3(0, 2.88, -0.05), 0.055, 0.055, bahanLogam, 10); // mast
  const swashBawah = pasangMesh(new THREE.CylinderGeometry(0.30, 0.30, 0.045, 20), bahanLogam);
  swashBawah.position.set(0, 2.58, -0.05);
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 2.88, -0.05);
  g.add(rotorMain);
  const swashAtas = pasangMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 20), bahanGelap, rotorMain);
  swashAtas.position.y = -0.24;
  // Bilah meruncing menyapu ke ujung, grip pangkal, pitch link, ujung kontras.
  const shapeBilah = new THREE.Shape();
  shapeBilah.moveTo(0.30, -0.105);
  shapeBilah.lineTo(2.30, -0.085);
  shapeBilah.quadraticCurveTo(2.62, -0.07, 2.72, 0.015);
  shapeBilah.lineTo(2.45, 0.075);
  shapeBilah.lineTo(0.32, 0.115);
  shapeBilah.closePath();
  const geoBilah = new THREE.ExtrudeGeometry(shapeBilah, {
    depth: 0.045, steps: 1, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.015, bevelSegments: 1
  });
  geoBilah.translate(0, 0, -0.0225);
  for (const yaw of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
    const lengan = new THREE.Group();
    lengan.rotation.y = yaw;
    rotorMain.add(lengan);
    const bilah = pasangMesh(geoBilah, bahanRotor, lengan);
    bilah.rotation.set(-Math.PI / 2 + 0.07, 0, 0); // pitch kolektif kecil
    const ujung = balok(lengan, 0.30, 0.055, 0.155, bahanLime, 2.52, 0.012, -0.005);
    ujung.rotation.x = 0.07;
    silinderAntar(lengan, V3(0.10, 0, 0), V3(0.42, 0, 0), 0.075, 0.065, bahanGelap, 10); // grip
    silinderAntar(lengan, V3(0.24, -0.22, 0.10), V3(0.36, -0.02, 0.06), 0.016, 0.016, bahanLogam, 6); // pitch link
  }
  bola(rotorMain, 0.16, bahanGelap, 0, 0.03, 0, V3(1, 0.72, 1)); // hub
  silinderAntar(rotorMain, V3(0, 0.10, 0), V3(0, 0.20, 0), 0.045, 0.03, bahanLogam, 8); // mur mast

  // ---- Boom ekor meruncing naik halus + cincin livery ----
  loft([
    { z: -1.85, rx: 0.42, ry: 0.40, cy: 1.51 },
    { z: -2.55, rx: 0.30, ry: 0.29, cy: 1.54 },
    { z: -3.30, rx: 0.22, ry: 0.22, cy: 1.58 },
    { z: -4.05, rx: 0.16, ry: 0.17, cy: 1.62 },
    { z: -4.62, rx: 0.12, ry: 0.13, cy: 1.65 },
    { z: -4.92, rx: 0.09, ry: 0.11, cy: 1.67 }
  ], bahanBadan, 20, 0.92);
  loft([
    { z: -2.92, rx: 0.265, ry: 0.265, cy: 1.56 },
    { z: -3.14, rx: 0.245, ry: 0.25, cy: 1.57 }
  ], bahanLime, 20, 0.92);
  loft([
    { z: -3.16, rx: 0.24, ry: 0.245, cy: 1.57 },
    { z: -3.28, rx: 0.23, ry: 0.235, cy: 1.58 }
  ], bahanPutih, 20, 0.92);

  // Fin vertikal menyapu dengan ujung lime dan fairing pangkal.
  siripVertikal([
    [3.95, 1.62], [4.55, 2.62], [4.78, 2.72], [4.95, 2.66], [4.98, 1.60], [4.55, 1.52]
  ], 0.09, bahanBadan);
  siripVertikal([
    [4.50, 2.48], [4.72, 2.70], [4.80, 2.72], [4.94, 2.66], [4.95, 2.46]
  ], 0.105, bahanLime);
  // Sirip bawah kecil + tail stinger pelindung rotor ekor.
  siripVertikal([[4.35, 1.58], [4.92, 1.58], [4.95, 1.18], [4.70, 1.22]], 0.07, bahanBadan);
  silinderAntar(g, V3(0, 1.30, -4.78), V3(0, 0.98, -5.02), 0.035, 0.02, bahanGelap, 8);

  // Stabilizer horizontal meruncing + endplate.
  const shapeStab = new THREE.Shape();
  shapeStab.moveTo(-1.08, 0.10);
  shapeStab.lineTo(-0.18, 0.26);
  shapeStab.lineTo(0.18, 0.26);
  shapeStab.lineTo(1.08, 0.10);
  shapeStab.lineTo(1.02, -0.16);
  shapeStab.lineTo(-1.02, -0.16);
  shapeStab.closePath();
  const geoStab = new THREE.ExtrudeGeometry(shapeStab, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.02, bevelSegments: 1 });
  const stab = pasangMesh(geoStab, bahanPutih);
  stab.rotation.x = -Math.PI / 2;
  stab.position.set(0, 1.66, -3.62);
  for (const s of [-1, 1]) {
    siripVertikal([[3.48, 1.62], [3.72, 1.92], [3.86, 1.92], [3.88, 1.60]], 0.05, bahanLime, s * 1.04);
  }

  // Rotor ekor dua bilah meruncing di sisi fin (bidang XY, diputar rotation.z).
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0.20, 2.18, -4.72);
  g.add(rotorTail);
  silinderAntar(g, V3(0.02, 2.18, -4.72), V3(0.20, 2.18, -4.72), 0.07, 0.07, bahanGelap, 10);
  const shapeEkor = new THREE.Shape();
  shapeEkor.moveTo(-0.055, 0.10);
  shapeEkor.lineTo(-0.045, 0.72);
  shapeEkor.quadraticCurveTo(-0.04, 0.82, 0.02, 0.83);
  shapeEkor.lineTo(0.06, 0.72);
  shapeEkor.lineTo(0.065, 0.10);
  shapeEkor.closePath();
  const geoEkor = new THREE.ExtrudeGeometry(shapeEkor, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 1 });
  geoEkor.translate(0, 0, -0.0175);
  for (const putar of [0.5, 0.5 + Math.PI]) {
    const lenganEkor = new THREE.Group();
    lenganEkor.rotation.z = putar;
    rotorTail.add(lenganEkor);
    const bilahEkor = pasangMesh(geoEkor, bahanRotor, lenganEkor);
    bilahEkor.rotation.y = 0.28; // pitch bilah ekor
    balok(lenganEkor, 0.10, 0.16, 0.05, bahanLime, 0.005, 0.74, 0);
    silinderAntar(lenganEkor, V3(0, 0.02, 0), V3(0, 0.20, 0), 0.05, 0.045, bahanGelap, 8);
  }
  bola(rotorTail, 0.095, bahanPutih, 0.03, 0, 0, V3(0.8, 1, 1));

  // ---- Skid melengkung naik di depan, cross tube, strut miring, step ----
  for (const s of [-1, 1]) {
    const x = s * 0.78;
    jalurTabung(g, [
      V3(x, 0.52, 2.02), V3(x, 0.30, 1.82), V3(x, 0.20, 1.45),
      V3(x, 0.19, 0.40), V3(x, 0.19, -1.20), V3(x, 0.24, -1.72), V3(x, 0.34, -1.92)
    ], 0.058, bahanGelap, 12);
    // Strut depan & belakang miring ke cross tube di perut.
    silinderAntar(g, V3(s * 0.52, 0.78, 1.02), V3(x, 0.24, 1.18), 0.045, 0.045, bahanLogam, 10);
    silinderAntar(g, V3(s * 0.52, 0.78, -0.92), V3(x, 0.24, -1.08), 0.045, 0.045, bahanLogam, 10);
    silinderAntar(g, V3(s * 0.60, 0.72, 0.95), V3(x, 0.26, 0.55), 0.032, 0.032, bahanLogam, 8);
    silinderAntar(g, V3(s * 0.60, 0.72, -0.85), V3(x, 0.26, -0.45), 0.032, 0.032, bahanLogam, 8);
    balok(g, 0.30, 0.045, 0.42, bahanGelap, s * 0.92, 0.52, 0.55); // step kabin
  }
  silinderAntar(g, V3(-0.80, 0.30, 1.10), V3(0.80, 0.30, 1.10), 0.05, 0.05, bahanLogam, 10);
  silinderAntar(g, V3(-0.80, 0.30, -1.00), V3(0.80, 0.30, -1.00), 0.05, 0.05, bahanLogam, 10);

  // ---- Detail kecil: lampu, pitot, antena ----
  // Hidung +Z: sisi kiri (port) = +X merah, kanan (starboard) = -X hijau.
  bola(g, 0.055, bahanMerah, 1.06, 1.72, -3.62);
  bola(g, 0.055, bahanHijau, -1.06, 1.72, -3.62);
  bola(g, 0.05, bahanMerah, 0, 2.78, -4.78); // beacon fin
  bola(g, 0.045, bahanMerah, 0, 0.68, -0.30); // beacon perut
  const lampuSorot = bola(g, 0.11, bahanLampu, 0, 1.08, 2.30, V3(1, 0.85, 0.55));
  lampuSorot.castShadow = false;
  silinderAntar(g, V3(0.55, 1.30, 1.95), V3(0.72, 1.26, 2.42), 0.016, 0.010, bahanLogam, 6); // pitot
  siripVertikal([[2.55, 1.30], [2.80, 1.30], [2.72, 1.02]], 0.035, bahanGelap); // antena blade bawah boom
  silinderAntar(g, V3(0, 2.30, 0.95), V3(0, 2.52, 0.82), 0.014, 0.008, bahanGelap, 6); // antena atap depan
  balok(g, 0.20, 0.06, 0.34, bahanGelap, 0, 0.72, 1.55); // sensor/radome perut depan

  g.userData.kendaraan = {
    jenis: 'helikopter',
    panjang: 8.0, lebar: 5.8, tinggi: 3.3,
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
