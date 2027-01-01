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
  // Jendela kokpit gelap melengkung mengikuti hidung: patch lebar di depan atas,
  // dipisah pilar tengah tipis warna badan.
  loftBadan(11.15, 13.05, -1.12, -0.06, bahanKaca, 0.022, 12, 10);
  loftBadan(11.15, 13.05, 0.06, 1.12, bahanKaca, 0.022, 12, 10);
  loftBadan(11.15, 13.05, -0.06, 0.06, bahanBadan, 0.024, 12, 1);

  // Jendela kabin oval berderet dua sisi, menempel permukaan.
  const geoJendela = new THREE.CircleGeometry(0.16, 14);
  for (const sisi of [-1, 1]) {
    for (let z = -8.6; z <= 9.4; z += 0.92) {
      if (z > -2.6 && z < 1.8) continue; // area sayap/pintu darurat
      const sudut = sisi * (Math.PI / 2 - 0.30);
      const p = titikBadan(z, sudut, 0.020);
      const j = pasang(geoJendela, bahanKaca);
      j.position.copy(p);
      j.scale.set(0.72, 1.18, 1);
      j.lookAt(p.x + Math.sin(sudut), p.y + Math.cos(sudut) * 0.96, p.z);
    }
    // Pintu depan & belakang: patch outline mengikuti badan.
    for (const zPintu of [10.15, -9.55]) {
      const tengah = sisi * Math.PI / 2;
      loftBadan(zPintu - 0.42, zPintu + 0.42, tengah - 0.52, tengah + 0.52,
        new THREE.MeshStandardMaterial({ color: 0xe8edf1, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }),
        0.014, 4, 10);
      const p = titikBadan(zPintu, tengah - 0.34, 0.030);
      const j = pasang(geoJendela, bahanKaca);
      j.position.copy(p);
      j.scale.set(0.62, 1.0, 1);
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
    // Sayap swept: pangkal chord 4,6 di z 2,2; ujung chord 1,5 mundur ke z -1,4.
    const seksi = [
      [sisi * 0.9, 4.6, 0.115, 2.2, 2.18],
      [sisi * 3.6, 3.9, 0.105, 1.55, 2.34],
      [sisi * 7.2, 3.0, 0.095, 0.55, 2.58],
      [sisi * 10.4, 2.1, 0.085, -0.55, 2.84],
      [sisi * 12.0, 1.5, 0.075, -1.35, 3.02]
    ];
    if (sisi < 0) seksi.reverse();
    airfoilSayap(seksi, bahanSayap);
    // Winglet naik meruncing di ujung.
    const winglet = balok(g, 0.10, 1.25, 1.05, bahanLivery, sisi * 12.02, 3.55, -1.95);
    winglet.rotation.z = sisi * -0.16;
    winglet.rotation.x = 0.30;
    // Flap (dalam) & aileron (luar) di trailing edge, grup pivot untuk animasi.
    const buatPermukaan = (grup, x0, x1, zEngsel, y) => {
      grup.position.set(0, y, zEngsel);
      const lebar = Math.abs(x1 - x0);
      const mesh = balok(grup, lebar, 0.09, 0.72, bahanSayap, (x0 + x1) / 2, -0.02, -0.38);
      mesh.rotation.y = sisi * -0.10;
      g.add(grup);
    };
    if (sisi > 0) {
      buatPermukaan(flapKiri, 1.4, 5.6, -1.55, 2.30);
      buatPermukaan(aileronKiri, 7.6, 11.4, -2.05, 2.72);
    } else {
      buatPermukaan(flapKanan, -5.6, -1.4, -1.55, 2.30);
      buatPermukaan(aileronKanan, -11.4, -7.6, -2.05, 2.72);
    }
    // Lampu navigasi ujung sayap: port (+X) merah, starboard hijau.
    bola(g, 0.09, sisi > 0 ? bahanMerah : bahanHijau, sisi * 12.05, 3.05, -1.55);
  }
  const strobeEkor = bola(g, 0.08, bahanStrobe, 0, 4.05, -13.55);

  // ---- Ekor: vertical fin swept + rudder, horizontal stabilizer swept.
  const bentukFin = new THREE.Shape();
  bentukFin.moveTo(-8.2, 4.05);
  bentukFin.quadraticCurveTo(-10.6, 6.6, -11.55, 8.15);
  bentukFin.lineTo(-12.85, 8.15);
  bentukFin.quadraticCurveTo(-13.15, 6.0, -13.35, 4.15);
  bentukFin.lineTo(-8.2, 4.05);
  const geoFin = new THREE.ExtrudeGeometry(bentukFin, { depth: 0.30, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 });
  const fin = pasang(geoFin, bahanLivery);
  fin.rotation.y = -Math.PI / 2; // sumbu bentuk X -> Z dunia (ekor -Z), tebal -> X
  fin.position.x = 0.15;
  // Aksen putih + rudder garis engsel di fin.
  const aksenFin = balok(g, 0.42, 1.15, 1.5, bahanBadan, 0, 7.15, -12.15);
  aksenFin.rotation.x = 0.10;
  const rudder = balok(g, 0.16, 3.1, 0.85, bahanLivery, 0, 5.85, -13.05);
  rudder.rotation.x = -0.06;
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
    const mx = sisi * 4.35, my = 1.42, mz = 2.05;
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
    // Exhaust cone + pylon ke sayap.
    const exhaust = pasang(new THREE.ConeGeometry(0.34, 0.95, 16), bahanGelap);
    exhaust.rotation.x = -Math.PI / 2;
    exhaust.position.set(mx, my, mz - 1.75);
    const pylon = balok(g, 0.20, 0.85, 2.3, bahanSayap, mx, my + 0.95, mz - 0.25);
    pylon.rotation.x = 0.10;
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
    throttle: 0,
    fase: 'parkir',
    kipasMesin,
    gearHidung,
    gearUtama,
    flapKiri, flapKanan, aileronKiri, aileronKanan,
    rudder,
    strobeEkor
  };
}, { tipe: 'kendaraan' });
