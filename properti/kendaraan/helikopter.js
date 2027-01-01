// Helikopter utilitas RYULAB dengan fuselage, kokpit, ekor, skid dan rotor parametrik.
// Sumbu hidung +Z; kontrol dan animasi rotor ditangani controller.js.
tambahProperti('helikopter', (g, opsi, { THREE }) => {
  const warnaBadan = opsi.warna || 0x159b80;
  const bahanBadan = new THREE.MeshStandardMaterial({ color: warnaBadan, roughness: 0.68, metalness: 0.04, flatShading: true });
  const bahanPutih = new THREE.MeshStandardMaterial({ color: 0xeaf3ed, roughness: 0.72, flatShading: true });
  const bahanLime = new THREE.MeshStandardMaterial({ color: 0x9bea23, roughness: 0.65, flatShading: true });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x203447, roughness: 0.58, metalness: 0.08 });
  const bahanKaca = new THREE.MeshStandardMaterial({ color: 0x176b91, roughness: 0.24, metalness: 0.12, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  // Rotor must stay visible from both sides while the player camera is below it.
  const bahanRotor = new THREE.MeshStandardMaterial({ color: 0x263746, roughness: 0.56, flatShading: true, side: THREE.DoubleSide });
  const bahanLampu = new THREE.MeshBasicMaterial({ color: 0xfff0a0 });

  const pasangMesh = (geo, mat, parent = g) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const balok = (parent, w, h, d, mat, x, y, z, rot = null) => {
    const mesh = pasangMesh(new THREE.BoxGeometry(w, h, d), mat, parent);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);
    return mesh;
  };
  const silinderAntar = (parent, a, b, rA, rB, mat, seg = 10) => {
    const arah = new THREE.Vector3().subVectors(b, a);
    const mesh = pasangMesh(new THREE.CylinderGeometry(rA, rB, arah.length(), seg), mat, parent);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize());
    return mesh;
  };
  const loft = (stations, mat, radial = 24) => {
    const vertices = [], indices = [];
    for (const ring of stations) {
      for (let i = 0; i < radial; i++) {
        const angle = (i / radial) * Math.PI * 2;
        const cx = Number.isFinite(ring.cx) ? ring.cx : 0;
        vertices.push(cx + Math.cos(angle) * ring.rx, ring.cy + Math.sin(angle) * ring.ry, ring.z);
      }
    }
    for (let r = 0; r < stations.length - 1; r++) {
      for (let i = 0; i < radial; i++) {
        const a = r * radial + i;
        const b = r * radial + (i + 1) % radial;
        const c = (r + 1) * radial + (i + 1) % radial;
        const d = (r + 1) * radial + i;
        // Urutan winding menghadap keluar agar pencahayaan tidak terbalik.
        indices.push(a, d, b, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return pasangMesh(geo, mat);
  };
  const panel = (parent, points, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => [p.x, p.y, p.z]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    return pasangMesh(geo, mat, parent);
  };

  // Kabin membulat yang meruncing ke hidung dan menyambung ke boom ekor.
  loft([
    { z: 2.38, rx: 0.12, ry: 0.15, cy: 1.52 },
    { z: 2.12, rx: 0.46, ry: 0.39, cy: 1.51 },
    { z: 1.58, rx: 0.80, ry: 0.60, cy: 1.46 },
    { z: 0.74, rx: 0.98, ry: 0.73, cy: 1.43 },
    { z: -0.36, rx: 0.98, ry: 0.72, cy: 1.42 },
    { z: -1.28, rx: 0.78, ry: 0.57, cy: 1.40 },
    { z: -1.98, rx: 0.48, ry: 0.40, cy: 1.39 },
    { z: -2.30, rx: 0.23, ry: 0.22, cy: 1.39 }
  ], bahanBadan, 28);

  // Jalur livery samping dan panel bawah menegaskan volume kabin.
  for (const side of [-1, 1]) {
    const stripe = balok(g, 0.10, 0.18, 2.65, bahanLime, side * 0.91, 1.02, -0.05);
    stripe.rotation.y = side * 0.10;
    balok(g, 0.08, 0.07, 1.72, bahanPutih, side * 0.90, 1.23, -0.10);
  }
  balok(g, 0.82, 0.12, 1.18, bahanPutih, 0, 0.91, 0.25);

  // Kokpit depan berpanel dua, pilar tengah, dan jendela samping trapezoid.
  panel(g, [
    new THREE.Vector3(-0.57, 1.62, 1.91), new THREE.Vector3(-0.43, 1.98, 1.80),
    new THREE.Vector3(-0.055, 1.98, 1.80), new THREE.Vector3(-0.055, 1.56, 1.91)
  ], bahanKaca);
  panel(g, [
    new THREE.Vector3(0.055, 1.56, 1.91), new THREE.Vector3(0.055, 1.98, 1.80),
    new THREE.Vector3(0.43, 1.98, 1.80), new THREE.Vector3(0.57, 1.62, 1.91)
  ], bahanKaca);
  balok(g, 0.075, 0.46, 0.08, bahanGelap, 0, 1.77, 1.88);
  balok(g, 1.08, 0.055, 0.10, bahanGelap, 0, 1.55, 1.91);
  // Bingkai kaca depan mengikuti bidang miring kokpit.
  silinderAntar(g, new THREE.Vector3(-0.56, 1.63, 1.93), new THREE.Vector3(-0.42, 1.98, 1.81), 0.035, 0.035, bahanGelap, 8);
  silinderAntar(g, new THREE.Vector3(0.56, 1.63, 1.93), new THREE.Vector3(0.42, 1.98, 1.81), 0.035, 0.035, bahanGelap, 8);
  silinderAntar(g, new THREE.Vector3(-0.42, 1.99, 1.81), new THREE.Vector3(0.42, 1.99, 1.81), 0.035, 0.035, bahanGelap, 8);
  for (const side of [-1, 1]) {
    panel(g, [
      new THREE.Vector3(side * 0.88, 1.56, 1.00), new THREE.Vector3(side * 0.76, 1.93, 0.74),
      new THREE.Vector3(side * 0.76, 1.93, -0.02), new THREE.Vector3(side * 0.94, 1.53, -0.02)
    ], bahanKaca);
    balok(g, 0.045, 0.045, 0.86, bahanGelap, side * 0.91, 1.96, 0.38);
    balok(g, 0.045, 0.045, 0.88, bahanGelap, side * 0.95, 1.53, 0.48);
    // Bingkai pintu geser, pegangan, engsel dan pijakan kabin.
    const doorEdge = balok(g, 0.055, 0.92, 0.055, bahanGelap, side * 0.99, 1.40, -0.48);
    doorEdge.rotation.z = side * -0.04;
    balok(g, 0.06, 0.055, 0.20, bahanPutih, side * 1.00, 1.28, -0.70);
    for (const z of [-0.72, 0.35]) balok(g, 0.12, 0.11, 0.11, bahanGelap, side * 0.98, 1.78, z);
  }
  balok(g, 0.22, 0.07, 0.30, bahanGelap, 0, 1.02, 2.02); // bumper hidung
  const lampuHidung = pasangMesh(new THREE.SphereGeometry(0.10, 12, 8), bahanLampu);
  lampuHidung.position.set(0, 1.28, 2.24);

  // Boom ekor tirus, stabilizer horizontal, fin vertikal dan rotor anti-torsi.
  loft([
    { z: -1.75, rx: 0.32, ry: 0.30, cy: 1.47 },
    { z: -2.55, rx: 0.23, ry: 0.23, cy: 1.48 },
    { z: -3.70, rx: 0.15, ry: 0.16, cy: 1.51 },
    { z: -4.65, rx: 0.105, ry: 0.12, cy: 1.54 },
    { z: -4.88, rx: 0.10, ry: 0.11, cy: 1.54 }
  ], bahanBadan, 16);
  const fin = balok(g, 0.15, 1.25, 0.88, bahanLime, 0, 2.10, -4.42);
  fin.rotation.x = -0.10;
  balok(g, 2.20, 0.13, 0.52, bahanPutih, 0, 1.55, -3.85);
  balok(g, 1.90, 0.12, 0.38, bahanGelap, 0, 1.55, -3.85);
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0.18, 1.95, -4.80);
  g.add(rotorTail);
  for (let i = 0; i < 3; i++) {
    const blade = balok(rotorTail, 0.12, 0.78, 0.10, bahanRotor, 0, 0.40, 0);
    blade.rotation.z = (i * Math.PI * 2) / 3;
  }
  pasangMesh(new THREE.SphereGeometry(0.14, 12, 8), bahanPutih, rotorTail);

  // Tiang rotor utama, kepala rotor, dan empat bilah aerodinamis dengan ujung lime.
  silinderAntar(g, new THREE.Vector3(0, 2.12, -0.05), new THREE.Vector3(0, 2.82, -0.05), 0.14, 0.10, bahanGelap, 12);
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 2.82, -0.05);
  g.add(rotorMain);
  const shapeBilah = new THREE.Shape();
  shapeBilah.moveTo(0.12, -0.10);
  shapeBilah.lineTo(2.32, -0.12);
  shapeBilah.lineTo(2.65, -0.045);
  shapeBilah.lineTo(2.72, 0.03);
  shapeBilah.lineTo(0.18, 0.13);
  shapeBilah.closePath();
  // Give the blades a little thickness so they read as rotor blades at every camera angle.
  const geoBilah = new THREE.ExtrudeGeometry(shapeBilah, {
    depth: 0.075,
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelThickness: 0.025,
    bevelSize: 0.035
  });
  geoBilah.translate(0, 0, -0.0375);
  for (const yaw of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
    const blade = pasangMesh(geoBilah, bahanRotor, rotorMain);
    blade.rotation.set(-Math.PI / 2, yaw, 0);
    const tip = balok(rotorMain, 0.22, 0.09, 0.27, bahanLime, Math.cos(yaw) * 2.57, 0.015, -Math.sin(yaw) * 2.57);
    tip.rotation.y = yaw;
  }
  const hubRotor = pasangMesh(new THREE.SphereGeometry(0.18, 14, 10), bahanPutih, rotorMain);
  hubRotor.position.set(0, 0.02, 0);

  // Landing gear: dua skid melengkung dan empat strut yang menahan badan.
  for (const side of [-1, 1]) {
    const x = side * 0.72;
    silinderAntar(g, new THREE.Vector3(x, 0.22, 1.62), new THREE.Vector3(x, 0.22, -1.70), 0.085, 0.085, bahanGelap, 12);
    for (const z of [-1.42, 1.30]) {
      const padSkid = pasangMesh(new THREE.SphereGeometry(0.105, 10, 8), bahanPutih);
      padSkid.position.set(x, 0.22, z);
    }
    for (const z of [-1.05, 0.95]) {
      silinderAntar(g, new THREE.Vector3(side * 0.53, 0.78, z), new THREE.Vector3(x, 0.25, z - 0.10), 0.065, 0.065, bahanGelap, 8);
    }
  }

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
