// Pesawat airliner RYULAB AIR (properti/kendaraan/pesawat_terbang.js)
// Procedural modeling mengikuti contoh user: fuselage loft membulat, hidung
// tumpul, jendela kokpit gelap melengkung, sayap swept meruncing + winglet,
// 2 turbofan di bawah sayap, ekor swept, jendela kabin oval, pintu, gear
// retract. Hidung +Z, ekor -Z, port/kiri +X. Panjang 27 m, bentang 24 m.
tambahProperti('pesawatTerbang', (g, opsi, { THREE }) => {
  const warnaLivery = opsi.warna ?? 0xdc2626;
  const bahanBadan = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.34, metalness: 0.22 });
  const bahanLivery = new THREE.MeshStandardMaterial({ color: warnaLivery, roughness: 0.36, metalness: 0.25 });
  const bahanNavy = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.40, metalness: 0.25 });
  const bahanSayap = new THREE.MeshStandardMaterial({ color: 0xd7dde3, roughness: 0.42, metalness: 0.35 });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x1a222c, roughness: 0.55, metalness: 0.35 });
  const bahanHitam = new THREE.MeshStandardMaterial({ color: 0x0c1015, roughness: 0.78, metalness: 0.10 });
  const bahanLogam = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.30, metalness: 0.85 });
  const bahanKaca = new THREE.MeshStandardMaterial({
    color: 0x0a1c2a, roughness: 0.06, metalness: 0.45,
    transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false
  });
  const bahanMerah = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const bahanHijau = new THREE.MeshBasicMaterial({ color: 0x2aff66 });
  const bahanStrobe = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const pasang = (geo, mat, parent = g) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !mat.transparent;
    mesh.receiveShadow = true;
    if (mat.transparent) { mesh.renderOrder = 3; mesh.userData.kaca = true; }
    parent.add(mesh);
    return mesh;
  };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const balok = (parent, w, h, d, mat, x, y, z, rot = null) => {
    const mesh = pasang(new THREE.BoxGeometry(w, h, d), mat, parent);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);
    return mesh;
  };
  const bola = (parent, r, mat, x, y, z, skala = null) => {
    const mesh = pasang(new THREE.SphereGeometry(r, 16, 12), mat, parent);
    mesh.position.set(x, y, z);
    if (skala) mesh.scale.set(skala.x, skala.y, skala.z);
    return mesh;
  };
  const silinderAntar = (parent, a, b, rA, rB, mat, seg = 10) => {
    const arah = new THREE.Vector3().subVectors(b, a);
    const mesh = pasang(new THREE.CylinderGeometry(rA, rB, arah.length(), seg), mat, parent);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), arah.normalize());
    return mesh;
  };

  // ---- Profil fuselage: stasiun [z, radius, yPusat] hidung tumpul -> ekor upswept
  const PROFIL = [
    [-13.50, 0.10, 3.95], [-13.10, 0.34, 3.90], [-12.20, 0.62, 3.78],
    [-10.80, 0.95, 3.58], [-9.20, 1.22, 3.38], [-7.40, 1.42, 3.18],
    [-5.00, 1.53, 3.04], [-2.00, 1.57, 2.98], [2.00, 1.57, 2.98],
    [6.00, 1.55, 3.00], [8.60, 1.50, 3.04], [10.40, 1.40, 3.06],
    [11.80, 1.22, 3.02], [12.80, 0.94, 2.92], [13.45, 0.58, 2.78],
    [13.80, 0.26, 2.66], [13.92, 0.05, 2.62]
  ];
  function profilDi(z) {
    if (z <= PROFIL[0][0]) return { r: PROFIL[0][1], y: PROFIL[0][2] };
    for (let i = 1; i < PROFIL.length; i++) {
      if (z <= PROFIL[i][0]) {
        const [z0, r0, y0] = PROFIL[i - 1], [z1, r1, y1] = PROFIL[i];
        const t = (z - z0) / (z1 - z0);
        const s = t * t * (3 - 2 * t);
        return { r: r0 + (r1 - r0) * s, y: y0 + (y1 - y0) * s };
      }
    }
    const p = PROFIL[PROFIL.length - 1];
    return { r: p[1], y: p[2] };
  }
  // Titik permukaan fuselage: sudut 0 = atas, + = sisi port (+X).
  function titikBadan(z, sudut, offset = 0) {
    const p = profilDi(z);
    const r = p.r + offset;
    return V3(Math.sin(sudut) * r, p.y + Math.cos(sudut) * r * 0.96, z);
  }
  // Loft permukaan dari daftar stasiun z dan rentang sudut (patch atau penuh).
  function loftBadan(zAwal, zAkhir, sudutAwal, sudutAkhir, mat, offset = 0, segZ = 24, segS = 20) {
    const verts = [], idx = [];
    for (let i = 0; i <= segZ; i++) {
      const z = zAwal + (zAkhir - zAwal) * i / segZ;
      for (let j = 0; j <= segS; j++) {
        const s = sudutAwal + (sudutAkhir - sudutAwal) * j / segS;
        const p = titikBadan(z, s, offset);
        verts.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < segZ; i++) for (let j = 0; j < segS; j++) {
      const a = i * (segS + 1) + j, b = a + segS + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return pasang(geo, mat);
  }

  // Badan utama penuh + perut fairing sayap (wing box membulat).
  loftBadan(-13.50, 13.92, -Math.PI, Math.PI, bahanBadan, 0, 56, 30);
  bola(g, 1.0, bahanBadan, 0, 2.05, -0.4, V3(1.45, 0.72, 3.6));

  // Cheatline livery dua sisi mengikuti permukaan (patch, tanpa clipping).
  for (const sisi of [-1, 1]) {
    const tengah = sisi * Math.PI / 2;
    loftBadan(-11.6, 11.4, tengah - 0.16, tengah + 0.02, bahanLivery, 0.018, 40, 3);
    loftBadan(-11.6, 11.4, tengah + 0.04, tengah + 0.13, bahanNavy, 0.018, 40, 2);
  }
  // Jendela kokpit: 6 panel gelap terpisah mengikuti lengkung hidung,
  // pilar terang warna badan di antara panel (bukan satu band helm).
  const panelKokpit = [
    [-1.10, -0.76], [-0.66, -0.36], [-0.27, -0.045],
    [0.045, 0.27], [0.36, 0.66], [0.76, 1.10]
  ];
  for (const [s0, s1] of panelKokpit) {
    // Panel samping mulai lebih ke belakang mengikuti tekukan hidung.
    const mundur = Math.abs((s0 + s1) / 2) * 0.55;
    loftBadan(11.30 - mundur, 13.02 - mundur * 0.7, s0, s1, bahanKaca, 0.022, 10, 6);
  }
  for (const sPilar of [-0.71, -0.315, 0, 0.315, 0.71]) {
    const mundur = Math.abs(sPilar) * 0.55;
    loftBadan(11.26 - mundur, 13.06 - mundur * 0.7, sPilar - 0.038, sPilar + 0.038,
      bahanBadan, 0.026, 10, 1);
  }

  // Jendela kabin oval jelas ±0,32 x 0,44 m, gelap kontras, berderet dua sisi.
  const bahanJendela = new THREE.MeshStandardMaterial({
    color: 0x06121e, roughness: 0.08, metalness: 0.4, side: THREE.DoubleSide
  });
  const geoJendela = new THREE.CircleGeometry(0.19, 16);
  for (const sisi of [-1, 1]) {
    for (let z = -8.6; z <= 9.4; z += 0.92) {
      if (z > -2.6 && z < 1.8) continue; // area sayap/pintu darurat
      const sudut = sisi * (Math.PI / 2 - 0.30);
      const p = titikBadan(z, sudut, 0.020);
      const j = pasang(geoJendela, bahanJendela);
      j.position.copy(p);
      j.scale.set(0.85, 1.16, 1);
      j.lookAt(p.x + Math.sin(sudut), p.y + Math.cos(sudut) * 0.96, p.z);
    }
    // Pintu depan & belakang: patch outline mengikuti badan.
    for (const zPintu of [10.15, -9.55]) {
      const tengah = sisi * Math.PI / 2;
      loftBadan(zPintu - 0.42, zPintu + 0.42, tengah - 0.52, tengah + 0.52,
        new THREE.MeshStandardMaterial({ color: 0xe8edf1, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }),
        0.014, 4, 10);
      const p = titikBadan(zPintu, tengah - 0.34, 0.030);
      const j = pasang(geoJendela, bahanJendela);
      j.position.copy(p);
      j.scale.set(0.80, 1.05, 1);
      j.lookAt(p.x + sisi, p.y + 0.3, p.z);
    }
  }

  // ---- Sayap airfoil loft: seksi span [x, chord, tebal, zPangkalDepan, y]
  function airfoilSayap(seksi, mat, parent = g) {
    // Profil airfoil NACA sederhana: titik keliling dari leading edge atas
    // ke trailing edge lalu kembali lewat bawah.
    const profil = [];
    const N = 9;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      profil.push([t, 5 * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1015 * t ** 4)]);
    }
    for (let i = N - 1; i >= 1; i--) {
      const t = i / N;
      profil.push([t, -5 * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1015 * t ** 4) * 0.72]);
    }
    const verts = [], idx = [];
    for (const [x, chord, tebal, zDepan, y] of seksi) {
      for (const [t, h] of profil) {
        verts.push(x, y + h * tebal * chord, zDepan - t * chord);
      }
    }
    const P = profil.length;
    for (let i = 0; i < seksi.length - 1; i++) {
      for (let j = 0; j < P; j++) {
        const a = i * P + j, b = a + P, a2 = i * P + (j + 1) % P, b2 = b + (j + 1) % P - j + ((j + 1) % P);
        idx.push(a, b, a2, b, (i + 1) * P + (j + 1) % P, a2);
      }
    }
    // Tutup ujung.
    for (const ujung of [0, seksi.length - 1]) {
      const pusat = verts.length / 3;
      const [x, chord, , zDepan, y] = seksi[ujung];
      verts.push(x, y, zDepan - chord * 0.4);
      for (let j = 0; j < P; j++) {
        const a = ujung * P + j, b = ujung * P + (j + 1) % P;
        if (ujung === 0) idx.push(pusat, b, a); else idx.push(pusat, a, b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return pasang(geo, mat, parent);
  }

  const flapKiri = new THREE.Group(), flapKanan = new THREE.Group();
  const aileronKiri = new THREE.Group(), aileronKanan = new THREE.Group();
  for (const sisi of [-1, 1]) {
    // Sayap swept tegas ±25°: leading edge pangkal z 2,6 -> ujung z -2,6
    // sepanjang bentang 11,1 m; taper kuat chord 4,8 -> 1,25; airfoil tebal
    // di pangkal (13%); seksi ujung kecil membulatkan tip.
    const seksi = [
      [sisi * 0.9, 4.8, 0.130, 2.60, 2.14],
      [sisi * 3.6, 3.9, 0.118, 1.33, 2.32],
      [sisi * 7.2, 2.85, 0.102, -0.37, 2.58],
      [sisi * 10.4, 1.85, 0.088, -1.88, 2.86],
      [sisi * 12.0, 1.25, 0.078, -2.60, 3.04],
      [sisi * 12.35, 0.72, 0.070, -2.88, 3.10]
    ];
    if (sisi < 0) seksi.reverse();
    airfoilSayap(seksi, bahanSayap);
    // Winglet blended: loft airfoil vertikal yang menyatu dari ujung sayap,
    // menyapu ke belakang, meruncing, dan miring keluar (cant) makin ke atas
    // — bukan slab persegi tegak. Seksi [y, xPusat, chord, zDepan, tebalRel].
    const seksiWinglet = [
      [2.92, sisi * 11.95, 1.30, -2.62, 0.085],
      [3.35, sisi * 12.18, 1.12, -2.86, 0.080],
      [3.85, sisi * 12.38, 0.88, -3.14, 0.075],
      [4.30, sisi * 12.55, 0.62, -3.42, 0.070],
      [4.58, sisi * 12.66, 0.38, -3.62, 0.065],
      [4.72, sisi * 12.71, 0.16, -3.74, 0.060]
    ];
    {
      const profilW = [];
      const NW = 8;
      for (let i = 0; i <= NW; i++) {
        const t = i / NW;
        profilW.push([t, 5 * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1015 * t ** 4)]);
      }
      for (let i = NW - 1; i >= 1; i--) {
        const t = i / NW;
        profilW.push([t, -5 * (0.2969 * Math.sqrt(t) - 0.1260 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1015 * t ** 4) * 0.72]);
      }
      const vertsW = [], idxW = [];
      for (const [yW, xW, chordW, zDepanW, tebalW] of seksiWinglet) {
        for (const [t, h] of profilW) {
          vertsW.push(xW + sisi * h * tebalW * chordW, yW, zDepanW - t * chordW);
        }
      }
      const PW = profilW.length;
      for (let i = 0; i < seksiWinglet.length - 1; i++) {
        for (let j = 0; j < PW; j++) {
          const a = i * PW + j, b = a + PW;
          const a2 = i * PW + (j + 1) % PW, b2 = (i + 1) * PW + (j + 1) % PW;
          if (sisi > 0) idxW.push(a, b, a2, b, b2, a2);
          else idxW.push(a, a2, b, b, a2, b2);
        }
      }
      // Tutup ujung atas winglet.
      const pusatW = vertsW.length / 3;
      const [yU, xU, chordU, zU] = seksiWinglet[seksiWinglet.length - 1];
      vertsW.push(xU, yU + 0.03, zU - chordU * 0.4);
      const awalU = (seksiWinglet.length - 1) * PW;
      for (let j = 0; j < PW; j++) {
        const a = awalU + j, b = awalU + (j + 1) % PW;
        if (sisi > 0) idxW.push(pusatW, a, b); else idxW.push(pusatW, b, a);
      }
      const geoWinglet = new THREE.BufferGeometry();
      geoWinglet.setAttribute('position', new THREE.Float32BufferAttribute(vertsW, 3));
      geoWinglet.setIndex(idxW);
      geoWinglet.computeVertexNormals();
      pasang(geoWinglet, bahanLivery);
    }
    // Flap (dalam) & aileron (luar) di trailing edge, grup pivot untuk animasi.
    const buatPermukaan = (grup, x0, x1, zEngsel, y) => {
      grup.position.set(0, y, zEngsel);
      const lebar = Math.abs(x1 - x0);
      const mesh = balok(grup, lebar, 0.09, 0.72, bahanSayap, (x0 + x1) / 2, -0.02, -0.38);
      mesh.rotation.y = sisi * -0.10;
      g.add(grup);
    };
    if (sisi > 0) {
      buatPermukaan(flapKiri, 1.4, 5.6, -2.35, 2.28);
      buatPermukaan(aileronKiri, 7.6, 11.4, -3.30, 2.78);
    } else {
      buatPermukaan(flapKanan, -5.6, -1.4, -2.35, 2.28);
      buatPermukaan(aileronKanan, -11.4, -7.6, -3.30, 2.78);
    }
    // Lampu navigasi ujung sayap: port (+X) merah, starboard hijau.
    bola(g, 0.09, sisi > 0 ? bahanMerah : bahanHijau, sisi * 12.30, 3.12, -3.05);
  }
  const strobeEkor = bola(g, 0.08, bahanStrobe, 0, 4.05, -13.55);

  // ---- Ekor: vertical fin swept + rudder, horizontal stabilizer swept.
  // Fin swept: leading edge melengkung naik, ujung atas miring membulat
  // (bukan kotak), trailing edge turun ke pangkal ekor.
  const bentukFin = new THREE.Shape();
  bentukFin.moveTo(-8.0, 4.00);
  bentukFin.quadraticCurveTo(-10.3, 6.4, -11.35, 7.95);
  bentukFin.quadraticCurveTo(-11.62, 8.38, -12.15, 8.30);
  bentukFin.quadraticCurveTo(-12.85, 8.18, -13.05, 7.55);
  bentukFin.quadraticCurveTo(-13.30, 5.9, -13.42, 4.10);
  bentukFin.lineTo(-8.0, 4.00);
  const geoFin = new THREE.ExtrudeGeometry(bentukFin, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  const fin = pasang(geoFin, bahanLivery);
  fin.rotation.y = -Math.PI / 2; // sumbu bentuk X -> Z dunia (ekor -Z), tebal -> X
  fin.position.x = 0.14;
  // Aksen putih mengikuti kemiringan ujung fin.
  const aksenFin = balok(g, 0.44, 0.95, 1.25, bahanBadan, 0, 7.35, -12.20);
  aksenFin.rotation.x = 0.16;
  // Rudder terpisah di trailing edge fin: profil extrude meruncing dengan
  // celah engsel terbaca, pivot di garis engsel untuk animasi yaw.
  const rudder = new THREE.Group();
  rudder.position.set(0, 4.35, -12.62);
  const bentukRudder = new THREE.Shape();
  bentukRudder.moveTo(0.06, 0);
  bentukRudder.lineTo(-0.78, 0.12);
  bentukRudder.quadraticCurveTo(-0.72, 1.9, -0.42, 3.15);
  bentukRudder.quadraticCurveTo(-0.30, 3.38, -0.08, 3.30);
  bentukRudder.lineTo(0.06, 0);
  const geoRudder = new THREE.ExtrudeGeometry(bentukRudder,
    { depth: 0.20, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  const rudderMesh = pasang(geoRudder, bahanLivery, rudder);
  rudderMesh.rotation.y = -Math.PI / 2;
  rudderMesh.position.x = 0.10;
  g.add(rudder);
  for (const sisi of [-1, 1]) {
    const seksi = [
      [sisi * 0.35, 2.5, 0.09, -10.35, 4.02],
      [sisi * 2.6, 1.9, 0.085, -11.05, 4.14],
      [sisi * 4.6, 1.25, 0.08, -11.85, 4.28]
    ];
    if (sisi < 0) seksi.reverse();
    airfoilSayap(seksi, bahanSayap);
  }

  // ---- Mesin turbofan x2 di bawah sayap.
  const kipasMesin = [];
  for (const sisi of [-1, 1]) {
    // Nacelle utuh di bawah sayap: diturunkan & dimajukan agar intake di
    // depan leading edge dan badan nacelle tidak terpotong sayap.
    const mx = sisi * 4.35, my = 1.12, mz = 2.65;
    // Nacelle loft membulat: profil radius sepanjang z.
    const profilMesin = [[-1.55, 0.52], [-1.25, 0.68], [-0.6, 0.78], [0.4, 0.84], [1.15, 0.86], [1.55, 0.80], [1.72, 0.66]];
    const verts = [], idx = [], SEG = 22;
    for (const [dz, r] of profilMesin) {
      for (let j = 0; j <= SEG; j++) {
        const s = j / SEG * Math.PI * 2;
        verts.push(mx + Math.sin(s) * r, my + Math.cos(s) * r, mz + dz);
      }
    }
    for (let i = 0; i < profilMesin.length - 1; i++) for (let j = 0; j < SEG; j++) {
      const a = i * (SEG + 1) + j, b = a + SEG + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geoMesin = new THREE.BufferGeometry();
    geoMesin.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geoMesin.setIndex(idx);
    geoMesin.computeVertexNormals();
    pasang(geoMesin, bahanBadan);
    // Bibir intake logam + saluran gelap + fan berputar.
    const bibir = pasang(new THREE.TorusGeometry(0.68, 0.10, 10, 24), bahanLogam);
    bibir.position.set(mx, my, mz + 1.70);
    const saluran = pasang(new THREE.CylinderGeometry(0.66, 0.60, 0.55, 22, 1, true), bahanGelap);
    saluran.rotation.x = Math.PI / 2;
    saluran.position.set(mx, my, mz + 1.42);
    const kipas = new THREE.Group();
    kipas.position.set(mx, my, mz + 1.30);
    const hub = pasang(new THREE.ConeGeometry(0.20, 0.42, 14), bahanLogam, kipas);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 14; i++) {
      const bilah = balok(kipas, 0.10, 0.52, 0.03, bahanGelap, 0, 0.36, 0);
      const poros = new THREE.Group();
      poros.rotation.z = i / 14 * Math.PI * 2;
      kipas.remove(bilah);
      poros.add(bilah);
      bilah.rotation.y = 0.55;
      kipas.add(poros);
    }
    g.add(kipas);
    kipasMesin.push(kipas);
    // Exhaust cone sejajar sumbu mesin, pangkal di dalam nacelle dan ujung
    // hanya sedikit melewati bibir belakang nacelle (tidak menonjol diagonal).
    const exhaust = pasang(new THREE.ConeGeometry(0.32, 0.80, 16), bahanGelap);
    exhaust.rotation.x = -Math.PI / 2; // ujung kerucut menghadap belakang (-Z)
    exhaust.position.set(mx, my, mz - 1.28);
    const cincinExhaust = pasang(new THREE.TorusGeometry(0.50, 0.07, 8, 22), bahanLogam);
    cincinExhaust.position.set(mx, my, mz - 1.52);
    // Pylon vertikal ramping berprofil airfoil: hanya penghubung tegak
    // dari atas nacelle ke underside sayap, tepi atas di belakang leading
    // edge sayap (z<0,97 di x=4,35) agar tidak menembus/duduk di atas
    // sayap dan tidak terbaca strut diagonal. Warna terang warna badan.
    // Sumbu bentuk X = z lokal relatif mz, Y = tinggi dari my+0,38.
    const bentukPylon = new THREE.Shape();
    bentukPylon.moveTo(-0.35, 0);            // depan bawah (z=2,30, di nacelle)
    bentukPylon.quadraticCurveTo(-1.05, 0.38, -1.72, 0.72); // depan atas z=0,93
    bentukPylon.lineTo(-2.55, 0.78);         // tepi atas masuk underside sayap
    bentukPylon.quadraticCurveTo(-2.30, 0.30, -2.05, 0);    // belakang bawah z=0,60
    bentukPylon.lineTo(-0.35, 0);
    const geoPylon = new THREE.ExtrudeGeometry(bentukPylon,
      { depth: 0.13, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
    const pylon = pasang(geoPylon, bahanBadan);
    pylon.rotation.y = -Math.PI / 2;
    pylon.position.set(mx + 0.065, my + 0.38, mz);
    // Stripe livery nacelle.
    const stripe = pasang(new THREE.TorusGeometry(0.845, 0.055, 8, 26), bahanLivery);
    stripe.position.set(mx, my, mz + 0.55);
  }

  // ---- Landing gear retract: nose 2 roda, main bogie 2x2.
  function buatRoda(parent, x, y, z, r = 0.42, lebar = 0.30) {
    const roda = new THREE.Group();
    roda.position.set(x, y, z);
    const ban = pasang(new THREE.CylinderGeometry(r, r, lebar, 18), bahanHitam, roda);
    ban.rotation.z = Math.PI / 2;
    const hub = pasang(new THREE.CylinderGeometry(r * 0.48, r * 0.48, lebar + 0.04, 14), bahanLogam, roda);
    hub.rotation.z = Math.PI / 2;
    parent.add(roda);
    return roda;
  }
  const gearHidung = new THREE.Group();
  gearHidung.position.set(0, 1.72, 10.55);
  silinderAntar(gearHidung, V3(0, 0.1, 0), V3(0, -1.02, 0.06), 0.11, 0.09, bahanLogam);
  silinderAntar(gearHidung, V3(0, -0.55, 0.03), V3(0, -1.16, 0.10), 0.075, 0.075, bahanGelap);
  buatRoda(gearHidung, -0.24, -1.30, 0.10, 0.40, 0.24);
  buatRoda(gearHidung, 0.24, -1.30, 0.10, 0.40, 0.24);
  balok(gearHidung, 0.05, 0.95, 0.55, bahanBadan, -0.30, -0.45, -0.05);
  balok(gearHidung, 0.05, 0.95, 0.55, bahanBadan, 0.30, -0.45, -0.05);
  g.add(gearHidung);

  const gearUtama = [];
  for (const sisi of [-1, 1]) {
    const gear = new THREE.Group();
    gear.position.set(sisi * 2.05, 1.95, -0.55);
    silinderAntar(gear, V3(0, 0.15, 0), V3(sisi * 0.18, -1.05, 0), 0.15, 0.12, bahanLogam);
    silinderAntar(gear, V3(sisi * 0.18, -0.62, 0), V3(sisi * 0.24, -1.28, 0), 0.10, 0.10, bahanGelap);
    // Bogie beam + 2 as roda.
    balok(gear, 0.16, 0.16, 1.55, bahanGelap, sisi * 0.26, -1.34, 0);
    buatRoda(gear, sisi * 0.26 - 0.30, -1.53, 0.58, 0.42, 0.30);
    buatRoda(gear, sisi * 0.26 + 0.30, -1.53, 0.58, 0.42, 0.30);
    buatRoda(gear, sisi * 0.26 - 0.30, -1.53, -0.58, 0.42, 0.30);
    buatRoda(gear, sisi * 0.26 + 0.30, -1.53, -0.58, 0.42, 0.30);
    g.add(gear);
    gearUtama.push({ grup: gear, sisi });
  }
  // Pintu gear perut: panel rata menutup rongga gear saat retract penuh.
  const pintuGear = [];
  const buatPintuGear = (x, y, z, w, d) => {
    for (const sisiP of [-1, 1]) {
      const engsel = new THREE.Group();
      engsel.position.set(x + sisiP * w / 2, y, z);
      const panel = balok(engsel, w / 2, 0.05, d, bahanBadan, -sisiP * w / 4, 0, 0);
      panel.castShadow = false;
      g.add(engsel);
      pintuGear.push({ grup: engsel, sisi: sisiP });
    }
  };
  buatPintuGear(0, 1.68, 10.45, 0.95, 1.7);       // rongga nose gear di perut hidung
  // Pintu main gear rata di permukaan fairing perut (bola y2,05 skala x1,45/y0,72,
  // dasar y1,33): panel di x±0,72 y1,44 menempel perut, bukan melayang di x±2,15
  // di samping fairing yang terbaca pasangan hitam menggantung saat retract.
  buatPintuGear(-0.72, 1.44, -0.55, 1.40, 2.1);   // rongga main gear perut kiri
  buatPintuGear(0.72, 1.44, -0.55, 1.40, 2.1);    // rongga main gear perut kanan

  // Antena + APU exhaust kecil.
  const antena = balok(g, 0.05, 0.42, 0.55, bahanBadan, 0, 4.72, 3.4);
  antena.rotation.x = 0.35;
  bola(g, 0.07, bahanMerah, 0, 4.62, -1.2);

  g.userData.kendaraan = {
    jenis: 'pesawat',
    panjang: 27.4, lebar: 3.6, tinggi: 8.4,
    massa: 42000,
    kursiSupir: { x: -0.45, y: 3.05, z: 11.15 },
    skalaSupir: 0.55,
    offsetAmbang: 3.4,
    ambangZ: 10.6,
    jarakNaik: 7.5, // boarding E dari titik spawn samping hidung
    // Kotak kolisi tambahan lokal [x,z,w,d,yMin,yMax]: sayap swept dua sisi
    // (3 segmen mengikuti sweep), nacelle mesin, dan tailplane, agar pemain
    // di darat tidak berjalan menembus/naik sayap. Fuselage = kotak utama.
    kotakKolisiTambahan: [
      { x: 3.0, z: -0.55, w: 3.8, d: 4.1, yMin: 1.50, yMax: 3.30 },
      { x: 6.6, z: -1.80, w: 3.8, d: 3.1, yMin: 1.75, yMax: 3.45 },
      { x: 10.1, z: -2.95, w: 3.6, d: 2.0, yMin: 1.95, yMax: 3.65 },
      { x: -3.0, z: -0.55, w: 3.8, d: 4.1, yMin: 1.50, yMax: 3.30 },
      { x: -6.6, z: -1.80, w: 3.8, d: 3.1, yMin: 1.75, yMax: 3.45 },
      { x: -10.1, z: -2.95, w: 3.6, d: 2.0, yMin: 1.95, yMax: 3.65 },
      { x: 4.35, z: 2.65, w: 1.85, d: 3.7, yMin: 0.20, yMax: 2.05 },
      { x: -4.35, z: 2.65, w: 1.85, d: 3.7, yMin: 0.20, yMax: 2.05 },
      { x: 2.6, z: -11.55, w: 4.8, d: 2.2, yMin: 3.65, yMax: 4.65 },
      { x: -2.6, z: -11.55, w: 4.8, d: 2.2, yMin: 3.65, yMax: 4.65 }
    ],
    throttle: 0,
    fase: 'parkir',
    kipasMesin,
    gearHidung,
    gearUtama,
    pintuGear,
    flapKiri, flapKanan, aileronKiri, aileronKanan,
    rudder,
    strobeEkor
  };
}, { tipe: 'kendaraan' });
