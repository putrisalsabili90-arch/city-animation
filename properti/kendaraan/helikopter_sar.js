// Helikopter SAR oranye-putih BASARNAS: fuselage loft kotak membulat,
// kokpit kaca dua panel + jendela kabin berpilar, dek mesin twin, rotor
// utama 4 bilah, boom ekor taper + fin + rotor ekor konvensional, skid
// pendarat, pelampung darurat, pintu geser kabin, winch hoist di sisi
// KANAN (starboard = -X karena hidung +Z) dengan lengan/drum/tali/tandu
// gantung yang turun-naik via aturHoist(progres 0..1), searchlight perut
// hidung dengan kerucut cahaya transparan (aturSearchlight), strobo/beacon,
// tulisan BASARNAS + RESCUE dari tekstur kanvas mengikuti permukaan badan.
// Sumbu hidung +Z, ekor -Z, kontak skid y=0,135 lokal. Kontrol terbang dan
// putaran rotor ditangani controller (rotorMain.rotation.y, rotorTail
// .rotation.z pada sumbu lokalnya), sama seperti helikopter.js.
tambahProperti('helikopterSar', (g, opsi, { THREE }) => {
  // Skala realistis terhadap manusia (~1,7 m) & helipad posko 14,5 m:
  // model dasar 9,1 m diperbesar 1,5x menjadi ±13,7 m, tinggi ±4,8 m,
  // rotor ±10,2 m (kelas AW139/Bell 412 SAR). Semua isi model dibungkus
  // grup berskala di akhir builder; hoist dikompensasi agar panjang tali
  // dunia tetap 7,5 m.
  const SKALA_HELI_SAR = 1.5;
  const bahanPutih = new THREE.MeshStandardMaterial({ color: 0xf5f7f7, roughness: 0.34, metalness: 0.22 });
  const bahanOranye = new THREE.MeshStandardMaterial({ color: opsi.warna || 0xf06414, roughness: 0.38, metalness: 0.20 });
  const bahanOranyeTua = new THREE.MeshStandardMaterial({ color: 0xc24e0a, roughness: 0.46, metalness: 0.18 });
  const bahanNavy = new THREE.MeshStandardMaterial({ color: 0x14365c, roughness: 0.42, metalness: 0.25 });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x1c242e, roughness: 0.52, metalness: 0.35 });
  const bahanHitam = new THREE.MeshStandardMaterial({ color: 0x0c1015, roughness: 0.72, metalness: 0.12 });
  const bahanLogam = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.30, metalness: 0.85 });
  const bahanKaca = new THREE.MeshStandardMaterial({
    color: 0x0a1e2e, roughness: 0.06, metalness: 0.45,
    transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false
  });
  const bahanRotor = new THREE.MeshStandardMaterial({ color: 0x202933, roughness: 0.46, metalness: 0.32, side: THREE.DoubleSide });
  const bahanInterior = new THREE.MeshStandardMaterial({ color: 0x232c36, roughness: 0.90, metalness: 0.05 });
  const bahanJok = new THREE.MeshStandardMaterial({ color: 0x37424e, roughness: 0.92, metalness: 0.0 });
  const bahanSelimut = new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.95, metalness: 0.0 });
  const bahanLensa = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const bahanNavMerah = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const bahanNavHijau = new THREE.MeshBasicMaterial({ color: 0x2aff66 });

  const pasangMesh = (geo, mat, parent = g) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !mat.transparent;
    mesh.receiveShadow = true;
    if (mat.transparent) { mesh.renderOrder = 3; mesh.userData.kaca = true; }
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
  const tabungKurva = (parent, titik, r, mat, seg = 32) => {
    const kurva = new THREE.CatmullRomCurve3(titik, false, 'catmullrom', 0.08);
    return pasangMesh(new THREE.TubeGeometry(kurva, seg, r, 9), mat, parent);
  };
  // Loft penampang superellipse (kotak membulat): sisi kabin rata, atap dan
  // perut beda tinggi. Stasiun dari hidung (+Z) ke ekor (-Z).
  const loft = (stations, mat, radial = 28, pangkat = 0.74, parent = g) => {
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
    return pasangMesh(geo, mat, parent);
  };
  // Bidang melengkung parametrik fn(u,v)->Vector3 lengkap dengan UV (untuk
  // decal teks kanvas), u dalam u0..u1, v dalam 0..1.
  const bidangLengkung = (fn, nu, nv, mat, parent = g, u0 = -1, u1 = 1) => {
    const vertices = [], uvs = [], indices = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = u0 + ((u1 - u0) * i) / nu, v = j / nv;
        const p = fn(u, v);
        vertices.push(p.x, p.y, p.z);
        uvs.push(u0 === 0 && u1 === 1 ? u : i / nu, v);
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
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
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
  // Tekstur tulisan dari kanvas (transparan, teks tebal terpusat, muat lebar).
  const buatBahanTeks = (teks, warnaIsi, warnaGaris, lebarKanvas = 1024, tinggiKanvas = 320, ukuranFont = 200) => {
    try {
      if (typeof document === 'undefined' || !document.createElement) return null;
      const kanvas = document.createElement('canvas');
      kanvas.width = lebarKanvas; kanvas.height = tinggiKanvas;
      const ctx = kanvas.getContext('2d');
      if (!ctx) return null;
      ctx.clearRect(0, 0, lebarKanvas, tinggiKanvas);
      ctx.font = `900 ${ukuranFont}px Arial, Helvetica, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lebarTeks = ctx.measureText(teks).width || 1;
      const skalaX = Math.min(1, (lebarKanvas * 0.96) / lebarTeks);
      ctx.save();
      ctx.translate(lebarKanvas / 2, tinggiKanvas / 2);
      ctx.scale(skalaX, 1);
      if (warnaGaris) {
        ctx.lineWidth = ukuranFont * 0.07;
        ctx.strokeStyle = warnaGaris;
        ctx.strokeText(teks, 0, 0);
      }
      ctx.fillStyle = warnaIsi;
      ctx.fillText(teks, 0, 0);
      ctx.restore();
      const tekstur = new THREE.CanvasTexture(kanvas);
      tekstur.anisotropy = 4;
      return new THREE.MeshStandardMaterial({
        map: tekstur, transparent: true, roughness: 0.42, metalness: 0.05,
        depthWrite: false, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -2
      });
    } catch (e) { return null; }
  };

  // ---- Fuselage putih loft kotak membulat (hidung merendah di bawah kaca) ----
  const STASIUN_BADAN = [
    { z: 2.95, rx: 0.03, ryT: 0.06, ryB: 0.08, cy: 1.30 },
    { z: 2.80, rx: 0.22, ryT: 0.16, ryB: 0.26, cy: 1.30 },
    { z: 2.50, rx: 0.42, ryT: 0.24, ryB: 0.42, cy: 1.33 },
    { z: 2.15, rx: 0.60, ryT: 0.34, ryB: 0.52, cy: 1.38 },
    { z: 1.85, rx: 0.72, ryT: 0.46, ryB: 0.58, cy: 1.42 },
    { z: 1.45, rx: 0.82, ryT: 0.60, ryB: 0.62, cy: 1.45 },
    { z: 0.90, rx: 0.87, ryT: 0.67, ryB: 0.64, cy: 1.46 },
    { z: 0.20, rx: 0.89, ryT: 0.68, ryB: 0.64, cy: 1.46 },
    { z: -0.60, rx: 0.89, ryT: 0.68, ryB: 0.64, cy: 1.46 },
    { z: -1.30, rx: 0.86, ryT: 0.66, ryB: 0.61, cy: 1.47 },
    { z: -1.95, rx: 0.80, ryT: 0.60, ryB: 0.55, cy: 1.50 },
    { z: -2.45, rx: 0.68, ryT: 0.52, ryB: 0.46, cy: 1.54 },
    { z: -2.80, rx: 0.54, ryT: 0.43, ryB: 0.38, cy: 1.58 }
  ];
  loft(STASIUN_BADAN, bahanPutih, 32, 0.74);
  // Profil + titik permukaan badan yang sama persis dengan loft: semua kaca,
  // garis pintu, stripe, dan decal dibangun dari titikPermukaan ber-offset
  // kecil keluar permukaan sehingga menempel rata, tidak tembus/melayang.
  // Sudut a (derajat): 0=+X port/kiri, 90=atap, 180=-X starboard/kanan.
  const PANGKAT_BADAN = 0.74;
  const tandaPangkat = v => Math.sign(v) * Math.pow(Math.abs(v), PANGKAT_BADAN);
  const profilBadan = z => {
    const st = STASIUN_BADAN;
    if (z >= st[0].z) return st[0];
    if (z <= st[st.length - 1].z) return st[st.length - 1];
    for (let i = 0; i < st.length - 1; i++) {
      if (z <= st[i].z && z >= st[i + 1].z) {
        const f = (st[i].z - z) / (st[i].z - st[i + 1].z);
        const campur = k => st[i][k] + (st[i + 1][k] - st[i][k]) * f;
        return { z, rx: campur('rx'), ryT: campur('ryT'), ryB: campur('ryB'), cy: campur('cy') };
      }
    }
    return st[st.length - 1];
  };
  const titikPermukaan = (z, aDerajat, offset = 0) => {
    const pr = profilBadan(z);
    const a = aDerajat * Math.PI / 180;
    const c = tandaPangkat(Math.cos(a)), sn = tandaPangkat(Math.sin(a));
    const ry = sn >= 0 ? pr.ryT : pr.ryB;
    const x = c * pr.rx, y = pr.cy + sn * ry;
    const dx = x, dy = y - pr.cy;
    const jarak = Math.hypot(dx, dy) || 1;
    return V3(x + dx / jarak * offset, y + dy / jarak * offset, z);
  };
  const patchPermukaan = (fn, nu, nv, mat, offset, bulat = 0.16, parent = g) =>
    bidangLengkung((u, v) => {
      const du = 2 * u - 1, dv = 2 * v - 1;
      const k = 1 - bulat * Math.pow(Math.abs(du * dv), 3);
      const [z, a] = fn(0.5 + du * k / 2, 0.5 + dv * k / 2);
      return titikPermukaan(z, a, offset);
    }, nu, nv, mat, parent, 0, 1);
  const garisPermukaan = (titikZA, offset, r, mat, parent = g) => {
    const titik = titikZA.map(([z, a]) => titikPermukaan(z, a, offset));
    const kurva = new THREE.CatmullRomCurve3(titik, false, 'catmullrom', 0.05);
    return pasangMesh(new THREE.TubeGeometry(kurva, Math.max(16, titik.length * 4), r, 7), mat, parent);
  };
  const tepiPatch = (fn, offset, r, mat, parent = g) => {
    const titik = [];
    for (let i = 0; i <= 10; i++) titik.push(fn(i / 10, 0));
    for (let i = 1; i <= 8; i++) titik.push(fn(1, i / 8));
    for (let i = 1; i <= 10; i++) titik.push(fn(1 - i / 10, 1));
    for (let i = 1; i < 8; i++) titik.push(fn(0, 1 - i / 8));
    titik.push(fn(0, 0));
    garisPermukaan(titik, offset, r, mat, parent);
  };
  // Pita livery mengikuti permukaan: sudut a0..a1, zDepan..zBelakang.
  const pitaPermukaan = (a0, a1, zDepan, zBelakang, offset, mat, parent = g) =>
    bidangLengkung((u, v) => titikPermukaan(
      zDepan + (zBelakang - zDepan) * u, a0 + (a1 - a0) * v, offset
    ), 28, 4, mat, parent, 0, 1);

  // ---- Livery oranye-putih: perut oranye, cheatline oranye + pinstripe navy ----
  pitaPermukaan(-52, -128, 2.45, -2.55, 0.012, bahanOranye); // perut (lewat -90)
  for (const s of [-1, 1]) {
    const cermin = a => (s > 0 ? a : 180 - a);
    pitaPermukaan(cermin(-15), cermin(0), 2.30, -2.60, 0.014, bahanOranye);
    pitaPermukaan(cermin(1.5), cermin(5), 2.25, -2.58, 0.014, bahanNavy);
  }

  // ---- Interior samar: dasbor, jok pilot (kanan = supir), bangku kabin ----
  balok(g, 1.18, 0.38, 0.42, bahanInterior, 0, 1.32, 1.68, { x: -0.28 });
  balok(g, 0.30, 0.42, 1.15, bahanInterior, 0, 0.95, 0.80);
  for (const s of [-1, 1]) {
    balok(g, 0.40, 0.14, 0.42, bahanJok, s * 0.42, 0.98, 0.55);
    balok(g, 0.40, 0.62, 0.15, bahanJok, s * 0.42, 1.28, 0.30, { x: 0.12 });
    balok(g, 0.24, 0.20, 0.10, bahanOranye, s * 0.42, 1.66, 0.24); // sandaran kepala oranye
  }
  balok(g, 1.15, 0.52, 0.16, bahanJok, 0, 1.08, -1.15, { x: 0.10 });

  // ---- Windshield dua panel mengikuti permukaan + pilar + wiper ----
  const fnWindshield = s => (u, v) => {
    const aSamping = 18 + v * 20;
    const a = aSamping + (86 - aSamping) * Math.pow(u, 0.92);
    const zBawah = 1.92 + Math.pow(u, 0.85) * 0.55;
    const zAtas = 1.28 - u * 0.12;
    return [zBawah + (zAtas - zBawah) * v, s > 0 ? a : 180 - a];
  };
  for (const s of [-1, 1]) {
    const fn = fnWindshield(s);
    patchPermukaan(fn, 14, 10, bahanKaca, 0.020, 0.10);
    tepiPatch(fn, 0.024, 0.013, bahanGelap);
    garisPermukaan([0, 0.25, 0.5, 0.75, 1].map(v => fn(0, v)), 0.020, 0.042, bahanPutih);
    garisPermukaan([[2.30, s > 0 ? 56 : 124], [2.02, s > 0 ? 63 : 117], [1.76, s > 0 ? 70 : 110]], 0.032, 0.010, bahanHitam);
  }
  garisPermukaan([[2.47, 90], [2.05, 90], [1.62, 90], [1.16, 90]], 0.020, 0.036, bahanOranye);

  // ---- Jendela samping + garis pintu kokpit (kedua sisi) ----
  const jendelaPatch = (s, zBelakang, zDepanBawah, zDepanAtas, parent = g, offset = 0.020) => {
    const fn = (u, v) => {
      const a = 11 + v * 30;
      const zDepan = zDepanBawah + (zDepanAtas - zDepanBawah) * v;
      return [zBelakang + (zDepan - zBelakang) * u, s > 0 ? a : 180 - a];
    };
    patchPermukaan(fn, 10, 8, bahanKaca, offset, 0.20, parent);
    tepiPatch(fn, offset + 0.004, 0.012, bahanGelap, parent);
  };
  const garisPintu = (s, z0, z1, aBawah = -36, aAtas = 46) => {
    const cermin = a => (s > 0 ? a : 180 - a);
    const titik = [];
    for (let i = 0; i <= 6; i++) titik.push([z0 + (z1 - z0) * i / 6, cermin(aBawah)]);
    for (let i = 1; i <= 8; i++) titik.push([z1, cermin(aBawah + (aAtas - aBawah) * i / 8)]);
    for (let i = 1; i <= 6; i++) titik.push([z1 - (z1 - z0) * i / 6, cermin(aAtas)]);
    for (let i = 1; i < 8; i++) titik.push([z0, cermin(aAtas - (aAtas - aBawah) * i / 8)]);
    titik.push([z0, cermin(aBawah)]);
    garisPermukaan(titik, 0.012, 0.0105, bahanGelap);
  };
  for (const s of [-1, 1]) {
    const cermin = a => (s > 0 ? a : 180 - a);
    jendelaPatch(s, 0.80, 1.34, 1.48); // pilot
    garisPintu(s, 0.72, 1.56);
    garisPermukaan([[1.30, cermin(-14)], [1.50, cermin(-14)]], 0.020, 0.016, bahanLogam);
    // Step kokpit + penyangga ke badan.
    balok(g, 0.24, 0.04, 0.40, bahanGelap, s * 0.92, 0.72, 1.05);
    silinderAntar(g, titikPermukaan(1.05, cermin(-48), 0.005), V3(s * 0.88, 0.73, 1.05), 0.022, 0.022, bahanGelap, 8);
  }
  // Kabin kiri (port, +X): dua jendela + garis pintu geser tertutup.
  jendelaPatch(1, 0.02, 0.58, 0.58);
  jendelaPatch(1, -0.78, -0.22, -0.22);
  garisPintu(1, -0.88, 0.66, -38, 44);
  garisPermukaan([[-0.90, 47], [-1.35, 47], [-1.80, 47]], 0.016, 0.013, bahanLogam);

  // ---- Pintu geser kabin KANAN (-X): panel melengkung dalam grup geser ----
  // Lubang kabin gelap di bawah pintu (terbaca saat pintu digeser membuka).
  patchPermukaan((u, v) => [0.60 + (-0.86 - 0.60) * u, 180 - (-36 + 80 * v)], 12, 10, bahanInterior, 0.018, 0.06);
  balok(g, 0.05, 0.55, 1.30, bahanJok, -0.80, 1.18, -0.15); // bangku lipat di ambang
  balok(g, 0.05, 0.16, 1.25, bahanOranye, -0.81, 0.92, -0.15); // tandu cadangan di lantai kabin
  const pintuGeser = new THREE.Group();
  g.add(pintuGeser);
  const fnPintu = (u, v) => [0.64 + (-0.90 - 0.64) * u, 180 - (-38 + 82 * v)];
  patchPermukaan(fnPintu, 14, 12, bahanPutih, 0.042, 0.05, pintuGeser);
  tepiPatch(fnPintu, 0.046, 0.014, bahanGelap, pintuGeser);
  pitaPermukaan(180 - (-15), 180 - 0, 0.62, -0.88, 0.056, bahanOranye, pintuGeser); // cheatline pintu
  pitaPermukaan(180 - 1.5, 180 - 5, 0.62, -0.88, 0.056, bahanNavy, pintuGeser);
  jendelaPatch(-1, -0.02, 0.52, 0.52, pintuGeser, 0.058);
  jendelaPatch(-1, -0.80, -0.26, -0.26, pintuGeser, 0.058);
  garisPermukaan([[0.48, 180 + 16], [0.26, 180 + 16]], 0.062, 0.017, bahanLogam, pintuGeser); // pegangan
  for (const zRoda of [0.42, -0.62]) { // roda rel atas pintu
    const rodaRel = pasangMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), bahanGelap, pintuGeser);
    rodaRel.position.set(-0.80, 2.04, zRoda);
    rodaRel.rotation.z = Math.PI / 2;
    silinderAntar(pintuGeser, V3(-0.78, 1.96, zRoda), V3(-0.80, 2.04, zRoda), 0.018, 0.018, bahanLogam, 8);
  }
  // Rel geser statis memanjang ke belakang + penahan ujung.
  garisPermukaan([[0.72, 180 - 47], [-0.20, 180 - 47], [-1.10, 180 - 47], [-1.85, 180 - 47]], 0.030, 0.016, bahanLogam);
  garisPermukaan([[-0.88, 180 + 34], [-1.45, 180 + 34], [-1.95, 180 + 34]], 0.022, 0.012, bahanLogam);
  const aturPintuGeser = progres => {
    const p = Math.max(0, Math.min(1, Number(progres) || 0));
    pintuGeser.position.set(-0.035 * p, 0, -0.98 * p);
    if (g.userData.kendaraan) g.userData.kendaraan.progresPintuGeser = p;
    return p;
  };

  // ---- Tulisan BASARNAS di badan belakang (decal kanvas melengkung) ----
  const bahanTeksBasarnas = buatBahanTeks('BASARNAS', '#e85d04', '#14365c', 1024, 300, 205);
  if (bahanTeksBasarnas) {
    for (const s of [-1, 1]) {
      // u = kiri->kanan teks; port terbaca hidung->ekor, starboard ekor->hidung.
      const decal = bidangLengkung((u, v) => {
        const z = s > 0 ? -1.08 + (-2.36 + 1.08) * u : -2.36 + (-1.08 + 2.36) * u;
        const a = 7 + 23 * v; // di atas pinstripe navy, di bawah jendela kabin
        return titikPermukaan(z, s > 0 ? a : 180 - a, 0.022);
      }, 24, 6, bahanTeksBasarnas, g, 0, 1);
      decal.castShadow = false;
      decal.renderOrder = 2;
    }
  }
  // Tulisan RESCUE putih di cheatline pintu geser (ikut grup pintu).
  const bahanTeksRescue = buatBahanTeks('RESCUE', '#ffffff', null, 768, 190, 150);
  if (bahanTeksRescue) {
    // Decal melengkung menempel cheatline pintu (starboard: teks ekor->hidung).
    const rescuePintu = bidangLengkung((u, v) => {
      const z = -0.68 + (0.42 + 0.68) * u;
      const a = -13.5 + 11 * v;
      return titikPermukaan(z, 180 - a, 0.062);
    }, 20, 4, bahanTeksRescue, pintuGeser, 0, 1);
    rescuePintu.castShadow = false;
    rescuePintu.renderOrder = 2;
  }

  // ---- Dek mesin oranye twin: intake, exhaust, grille, kubah GPS ----
  loft([
    { z: 1.40, rx: 0.24, ryT: 0.15, ryB: 0.20, cy: 2.10 },
    { z: 0.75, rx: 0.52, ryT: 0.29, ryB: 0.24, cy: 2.14 },
    { z: -0.20, rx: 0.57, ryT: 0.31, ryB: 0.25, cy: 2.15 },
    { z: -1.10, rx: 0.53, ryT: 0.29, ryB: 0.23, cy: 2.13 },
    { z: -1.82, rx: 0.43, ryT: 0.23, ryB: 0.20, cy: 2.08 },
    { z: -2.35, rx: 0.28, ryT: 0.15, ryB: 0.14, cy: 2.02 }
  ], bahanOranye, 24, 0.74);
  balok(g, 0.56, 0.045, 0.80, bahanHitam, 0, 2.465, 0.32);
  for (let i = 0; i < 5; i++) balok(g, 0.50, 0.02, 0.05, bahanGelap, 0, 2.49, 0.02 + i * 0.15);
  for (const s of [-1, 1]) {
    const scoop = bola(g, 0.25, bahanOranye, s * 0.50, 2.30, 0.55, V3(0.74, 0.85, 1.55));
    scoop.rotation.x = 0.12;
    bola(g, 0.155, bahanHitam, s * 0.54, 2.32, 0.83, V3(0.78, 0.90, 0.42)); // mulut intake
    bola(g, 0.24, bahanOranye, s * 0.40, 2.26, -1.35, V3(0.78, 0.82, 1.65));
    silinderAntar(g, V3(s * 0.30, 2.24, -1.05), V3(s * 0.47, 2.28, -1.72), 0.125, 0.155, bahanLogam, 14);
    const mulut = pasangMesh(new THREE.CircleGeometry(0.135, 14), bahanHitam);
    mulut.position.set(s * 0.475, 2.282, -1.73);
    mulut.rotation.set(0.06, Math.PI + s * 0.24, 0);
    // Kipas pendingin oli di sisi dek.
    const kipas = pasangMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 18), bahanGelap);
    kipas.position.set(s * 0.56, 2.18, -0.55);
    kipas.rotation.z = Math.PI / 2;
    bola(g, 0.055, bahanLogam, s * 0.585, 2.18, -0.55);
  }
  bola(g, 0.12, bahanPutih, 0, 2.42, 1.05, V3(1, 0.62, 1.35));

  // ---- Mast, swashplate, kepala rotor, rotor utama 4 bilah ----
  silinderAntar(g, V3(0, 2.34, -0.15), V3(0, 2.80, -0.15), 0.27, 0.17, bahanOranye, 16);
  silinderAntar(g, V3(0, 2.64, -0.15), V3(0, 2.97, -0.15), 0.065, 0.065, bahanLogam, 10);
  const swashBawah = pasangMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 20), bahanLogam);
  swashBawah.position.set(0, 2.74, -0.15);
  silinderAntar(g, V3(0.20, 2.52, -0.02), V3(0.26, 2.72, -0.06), 0.016, 0.016, bahanLogam, 6); // scissor link
  const rotorMain = new THREE.Group();
  rotorMain.position.set(0, 2.90, -0.15);
  rotorMain.rotation.y = 0.42; // yaw parkir: 4 bilah menyebar terbaca
  g.add(rotorMain);
  const swashAtas = pasangMesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 20), bahanGelap, rotorMain);
  swashAtas.position.y = -0.18;
  const shapeBilah = new THREE.Shape();
  shapeBilah.moveTo(0.36, -0.115);
  shapeBilah.lineTo(3.05, -0.068);
  shapeBilah.quadraticCurveTo(3.34, -0.058, 3.40, 0.016);
  shapeBilah.lineTo(3.12, 0.064);
  shapeBilah.lineTo(0.38, 0.122);
  shapeBilah.closePath();
  const geoBilah = new THREE.ExtrudeGeometry(shapeBilah, {
    depth: 0.040, steps: 1, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.013, bevelSegments: 1
  });
  geoBilah.translate(0, 0, -0.020);
  for (let i = 0; i < 4; i++) {
    const lengan = new THREE.Group();
    lengan.rotation.y = (i * Math.PI * 2) / 4;
    rotorMain.add(lengan);
    const bilah = pasangMesh(geoBilah, bahanRotor, lengan);
    bilah.rotation.set(-Math.PI / 2 + 0.06, 0, 0);
    const ujung = balok(lengan, 0.34, 0.050, 0.125, bahanOranye, 3.20, 0.010, -0.004);
    ujung.rotation.x = 0.06;
    silinderAntar(lengan, V3(0.10, 0, 0), V3(0.52, 0, 0), 0.078, 0.064, bahanGelap, 10); // grip
    silinderAntar(lengan, V3(0.24, -0.16, 0.12), V3(0.42, -0.02, 0.07), 0.015, 0.015, bahanLogam, 6); // pitch link
    balok(lengan, 0.20, 0.035, 0.10, bahanGelap, 0.40, -0.05, 0.10, { y: 0.3 }); // pitch horn
  }
  bola(rotorMain, 0.19, bahanGelap, 0, 0.02, 0, V3(1, 0.72, 1));
  // Cakram blur rotor: tampil saat rotor berputar cepat agar putaran
  // baling-baling TERLIHAT jelas saat terbang/hover (bukan bilah diam).
  const bahanBlurRotor = new THREE.MeshBasicMaterial({ color: 0x1f2937, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const cakramRotor = pasangMesh(new THREE.CircleGeometry(3.42, 40), bahanBlurRotor, g);
  cakramRotor.rotation.x = -Math.PI / 2;
  cakramRotor.position.set(0, 2.92, -0.15);
  cakramRotor.visible = false;
  cakramRotor.castShadow = false;
  const cakramRotorEkor = pasangMesh(new THREE.CircleGeometry(0.78, 28), bahanBlurRotor, g);
  cakramRotorEkor.rotation.y = Math.PI / 2;
  cakramRotorEkor.position.set(0.24, 2.38, -5.78);
  cakramRotorEkor.visible = false;
  cakramRotorEkor.castShadow = false;
  bola(rotorMain, 0.23, bahanOranye, 0, 0.10, 0, V3(1, 0.55, 1)); // kubah kepala rotor ramping
  silinderAntar(rotorMain, V3(0, 0.16, 0), V3(0, 0.24, 0), 0.055, 0.04, bahanGelap, 10); // mur tutup mast

  // ---- Boom ekor oranye taper + pita putih + fin + stabilizer ----
  loft([
    { z: -2.55, rx: 0.50, ry: 0.45, cy: 1.59 },
    { z: -3.20, rx: 0.41, ry: 0.38, cy: 1.63 },
    { z: -3.90, rx: 0.33, ry: 0.32, cy: 1.68 },
    { z: -4.60, rx: 0.26, ry: 0.265, cy: 1.73 },
    { z: -5.25, rx: 0.20, ry: 0.215, cy: 1.79 },
    { z: -5.85, rx: 0.145, ry: 0.17, cy: 1.84 },
    { z: -6.05, rx: 0.12, ry: 0.15, cy: 1.87 }
  ], bahanOranye, 20, 0.92);
  loft([
    { z: -3.52, rx: 0.365, ry: 0.355, cy: 1.657 },
    { z: -3.86, rx: 0.338, ry: 0.328, cy: 1.678 }
  ], bahanPutih, 20, 0.92);
  siripVertikal([
    [5.05, 1.78], [5.55, 2.98], [5.72, 3.10], [5.95, 3.04], [6.08, 2.80],
    [6.14, 2.05], [6.12, 1.70], [5.60, 1.60]
  ], 0.13, bahanOranye);
  siripVertikal([[5.58, 2.86], [6.04, 2.92], [6.07, 2.78], [5.62, 2.72]], 0.145, bahanPutih);
  siripVertikal([[5.32, 1.68], [6.10, 1.68], [6.14, 1.24], [5.74, 1.30]], 0.09, bahanOranyeTua);
  silinderAntar(g, V3(0, 1.34, -6.05), V3(0, 1.04, -6.18), 0.030, 0.016, bahanGelap, 8); // tail stinger
  // Tulisan RESCUE putih di kedua sisi fin.
  if (bahanTeksRescue) {
    for (const s of [-1, 1]) {
      const rescueFin = pasangMesh(new THREE.PlaneGeometry(0.58, 0.155), bahanTeksRescue);
      rescueFin.position.set(s * 0.088, 2.46, -5.79); // muat di bidang fin, tidak terpotong tepi
      rescueFin.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      rescueFin.castShadow = false;
      rescueFin.renderOrder = 2;
    }
  }
  // Stabilizer horizontal + ujung putih + endplate kecil.
  const shapeStab = new THREE.Shape();
  shapeStab.moveTo(-1.05, 0.04);
  shapeStab.lineTo(-0.14, 0.18);
  shapeStab.lineTo(0.14, 0.18);
  shapeStab.lineTo(1.05, 0.04);
  shapeStab.lineTo(0.98, -0.14);
  shapeStab.lineTo(-0.98, -0.14);
  shapeStab.closePath();
  const geoStab = new THREE.ExtrudeGeometry(shapeStab, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.016, bevelSegments: 1 });
  const stab = pasangMesh(geoStab, bahanOranye);
  stab.rotation.x = -Math.PI / 2;
  stab.position.set(0, 1.98, -4.55);
  for (const s of [-1, 1]) {
    balok(g, 0.22, 0.055, 0.20, bahanPutih, s * 0.96, 1.99, -4.56);
    siripVertikal([[4.44, 1.96], [4.58, 2.14], [4.68, 2.14], [4.70, 1.94]], 0.04, bahanOranye, s * 1.02);
  }

  // ---- Rotor ekor konvensional 2 bilah di sisi port (+X) fin ----
  // Grup dimiringkan 90° di Y: bidang bilah lokal XY menjadi bidang YZ dunia,
  // controller memutar rotation.z (sumbu poros lokal) seperti helikopter.js.
  silinderAntar(g, V3(0.02, 2.38, -5.78), V3(0.20, 2.38, -5.78), 0.055, 0.055, bahanLogam, 10);
  bola(g, 0.11, bahanOranye, 0.10, 2.38, -5.78, V3(0.8, 1, 1)); // fairing gearbox ekor
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0.22, 2.38, -5.78);
  rotorTail.rotation.y = Math.PI / 2;
  rotorTail.rotation.z = 0.5;
  g.add(rotorTail);
  const shapeEkor = new THREE.Shape();
  shapeEkor.moveTo(-0.065, 0.10);
  shapeEkor.lineTo(-0.075, 0.66);
  shapeEkor.quadraticCurveTo(-0.070, 0.78, 0.010, 0.79);
  shapeEkor.lineTo(0.075, 0.66);
  shapeEkor.lineTo(0.065, 0.10);
  shapeEkor.closePath();
  const geoEkor = new THREE.ExtrudeGeometry(shapeEkor, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.009, bevelSegments: 1 });
  geoEkor.translate(0, 0, -0.016);
  for (let i = 0; i < 2; i++) {
    const lenganEkor = new THREE.Group();
    lenganEkor.rotation.z = i * Math.PI;
    rotorTail.add(lenganEkor);
    const bilahEkor = pasangMesh(geoEkor, bahanRotor, lenganEkor);
    bilahEkor.rotation.y = 0.38; // pitch bilah ekor
    const ujungEkor = balok(lenganEkor, 0.135, 0.16, 0.040, bahanPutih, 0, 0.71, 0);
    ujungEkor.rotation.y = 0.38;
    silinderAntar(lenganEkor, V3(0, 0.02, 0), V3(0, 0.20, 0), 0.052, 0.045, bahanGelap, 10);
  }
  bola(rotorTail, 0.095, bahanGelap, 0, 0, 0.03, V3(1, 1, 0.85));

  // ---- Skid pendarat: tabung melengkung, cross tube, strut, step ----
  for (const s of [-1, 1]) {
    tabungKurva(g, [
      V3(s * 0.95, 0.58, 2.08), V3(s * 0.95, 0.30, 1.78), V3(s * 0.95, 0.19, 1.30),
      V3(s * 0.95, 0.19, -0.60), V3(s * 0.95, 0.20, -1.25), V3(s * 0.95, 0.27, -1.58)
    ], 0.055, bahanOranyeTua, 40);
    bola(g, 0.058, bahanGelap, s * 0.95, 0.58, 2.08); // tutup ujung skid
    for (const zStrut of [0.95, -0.85]) {
      silinderAntar(g, V3(s * 0.58, 0.94, zStrut + 0.18), V3(s * 0.93, 0.34, zStrut), 0.042, 0.042, bahanLogam, 10);
      silinderAntar(g, V3(s * 0.58, 0.94, zStrut - 0.30), V3(s * 0.93, 0.34, zStrut), 0.034, 0.034, bahanGelap, 8);
      bola(g, 0.065, bahanGelap, s * 0.94, 0.33, zStrut); // saddle clamp
    }
    balok(g, 0.30, 0.035, 0.46, bahanGelap, s * 1.02, 0.55, -0.10); // step kabin di atas skid
    silinderAntar(g, V3(s * 0.95, 0.22, -0.28), V3(s * 1.00, 0.54, -0.28), 0.020, 0.020, bahanLogam, 8);
    silinderAntar(g, V3(s * 0.95, 0.22, 0.08), V3(s * 1.00, 0.54, 0.08), 0.020, 0.020, bahanLogam, 8);
  }
  for (const zCross of [0.95, -0.85]) {
    tabungKurva(g, [V3(-0.95, 0.33, zCross), V3(-0.45, 0.42, zCross), V3(0.45, 0.42, zCross), V3(0.95, 0.33, zCross)], 0.048, bahanLogam, 24);
  }
  // Pelampung darurat ramping di sisi perut (kantong flotation SAR).
  for (const s of [-1, 1]) {
    bola(g, 0.50, bahanOranye, s * 0.94, 0.88, -0.30, V3(0.34, 0.36, 2.05));
    balok(g, 0.10, 0.08, 1.55, bahanOranyeTua, s * 0.86, 1.04, -0.30);
    for (const zIkat of [0.45, -0.30, -1.05]) {
      const ikat = pasangMesh(new THREE.TorusGeometry(0.185, 0.018, 8, 18), bahanGelap);
      ikat.position.set(s * 0.94, 0.88, zIkat);
      ikat.scale.set(0.95, 1, 1);
      // Lengan dudukan pod ke permukaan badan (tidak menggantung bebas).
      silinderAntar(g, titikPermukaan(zIkat, s > 0 ? -34 : 214, 0.0), V3(s * 0.92, 1.00, zIkat), 0.030, 0.030, bahanGelap, 8);
      silinderAntar(g, titikPermukaan(zIkat, s > 0 ? -58 : 238, 0.0), V3(s * 0.92, 0.78, zIkat), 0.024, 0.024, bahanGelap, 8);
    }
  }

  // ---- Winch hoist sisi KANAN (-X) di atas pintu geser ----
  const hoist = new THREE.Group();
  g.add(hoist);
  const UJUNG_LENGAN = V3(-1.58, 2.30, -0.10);
  balok(hoist, 0.36, 0.46, 0.84, bahanOranye, -0.94, 2.04, -0.10); // rumah winch
  balok(hoist, 0.40, 0.10, 0.88, bahanGelap, -0.94, 2.30, -0.10); // tutup atas
  balok(hoist, 0.06, 0.30, 0.60, bahanGelap, -1.13, 2.02, -0.10); // panel samping + ventilasi
  for (let i = 0; i < 3; i++) balok(hoist, 0.02, 0.035, 0.50, bahanHitam, -1.17, 1.94 + i * 0.09, -0.10);
  silinderAntar(hoist, V3(-0.78, 1.86, 0.28), V3(-0.94, 2.02, 0.10), 0.035, 0.035, bahanLogam, 8);
  silinderAntar(hoist, V3(-0.78, 1.86, -0.48), V3(-0.94, 2.02, -0.30), 0.035, 0.035, bahanLogam, 8);
  // Lengan hoist horizontal keluar + brace diagonal + tiang penyangga.
  silinderAntar(hoist, V3(-0.92, 2.28, -0.10), UJUNG_LENGAN, 0.055, 0.045, bahanLogam, 12);
  silinderAntar(hoist, V3(-0.82, 1.70, -0.10), V3(-1.52, 2.26, -0.10), 0.030, 0.030, bahanLogam, 10);
  silinderAntar(hoist, V3(-1.58, 2.30, -0.10), V3(-1.58, 2.08, -0.10), 0.028, 0.028, bahanGelap, 8);
  balok(hoist, 0.16, 0.20, 0.10, bahanOranyeTua, -1.58, 2.22, -0.10); // blok puli ujung
  const puli = pasangMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 16), bahanGelap, hoist);
  puli.position.copy(UJUNG_LENGAN).y -= 0.04;
  puli.rotation.x = Math.PI / 2;
  // Drum kabel (sumbu Z) dengan flensa oranye + lilitan kabel + motor.
  const drum = new THREE.Group();
  drum.position.set(-1.06, 2.06, -0.10);
  hoist.add(drum);
  const intiDrum = pasangMesh(new THREE.CylinderGeometry(0.155, 0.155, 0.34, 18), bahanGelap, drum);
  intiDrum.rotation.x = Math.PI / 2;
  for (const zo of [-0.19, 0.19]) {
    const flensa = pasangMesh(new THREE.CylinderGeometry(0.215, 0.215, 0.035, 20), bahanOranye, drum);
    flensa.position.z = zo;
    flensa.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 7; i++) {
    const lilitan = pasangMesh(new THREE.TorusGeometry(0.162, 0.016, 7, 22), bahanLogam, drum);
    lilitan.position.z = -0.135 + i * 0.045;
  }
  const motorWinch = pasangMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 14), bahanNavy, hoist);
  motorWinch.position.set(-1.06, 2.06, 0.24);
  motorWinch.rotation.x = Math.PI / 2;
  // Kabel statis drum -> puli ujung lengan.
  silinderAntar(hoist, V3(-1.06, 2.22, -0.10), V3(-1.56, 2.30, -0.10), 0.014, 0.014, bahanHitam, 6);
  // Kabel vertikal: geometri satuan digantung dari puli, skala Y = panjang.
  const geoTali = new THREE.CylinderGeometry(0.016, 0.016, 1, 7);
  geoTali.translate(0, -0.5, 0);
  const taliHoist = pasangMesh(geoTali, bahanHitam, hoist);
  taliHoist.position.set(UJUNG_LENGAN.x, UJUNG_LENGAN.y - 0.06, UJUNG_LENGAN.z);
  taliHoist.castShadow = false;
  // Tandu gantung (basket stretcher): kait, bridle 4 tali, rangka, matras,
  // selimut pasien, strap pengikat, pelindung kepala.
  const tandu = new THREE.Group();
  hoist.add(tandu);
  balok(tandu, 0.11, 0.17, 0.07, bahanOranyeTua, 0, -0.06, 0); // blok kait
  const kait = pasangMesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16), bahanLogam, tandu);
  kait.position.y = -0.18;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    silinderAntar(tandu, V3(0, -0.20, 0), V3(sx * 0.26, -0.62, sz * 0.82), 0.013, 0.013, bahanHitam, 6);
  }
  balok(tandu, 0.56, 0.09, 1.95, bahanOranye, 0, -0.78, 0); // dasar basket
  balok(tandu, 0.48, 0.10, 1.82, bahanJok, 0, -0.70, 0); // matras
  bola(tandu, 0.50, bahanSelimut, 0, -0.66, -0.18, V3(0.44, 0.20, 1.45)); // selimut pasien
  balok(tandu, 0.34, 0.09, 0.34, bahanPutih, 0, -0.66, 0.72); // bantal
  for (const sx of [-1, 1]) {
    silinderAntar(tandu, V3(sx * 0.29, -0.60, -0.95), V3(sx * 0.29, -0.60, 0.95), 0.024, 0.024, bahanOranyeTua, 8);
    for (const zTiang of [-0.92, -0.32, 0.32, 0.92]) {
      silinderAntar(tandu, V3(sx * 0.28, -0.82, zTiang), V3(sx * 0.29, -0.60, zTiang), 0.016, 0.016, bahanOranyeTua, 7);
    }
  }
  for (const sz of [-1, 1]) {
    silinderAntar(tandu, V3(-0.29, -0.60, sz * 0.95), V3(0.29, -0.60, sz * 0.95), 0.024, 0.024, bahanOranyeTua, 8);
  }
  tabungKurva(tandu, [V3(-0.29, -0.60, 0.95), V3(-0.24, -0.36, 1.02), V3(0, -0.30, 1.05), V3(0.24, -0.36, 1.02), V3(0.29, -0.60, 0.95)], 0.022, bahanOranyeTua, 20);
  for (const zStrap of [-0.55, 0.02, 0.52]) {
    balok(tandu, 0.60, 0.035, 0.11, bahanHitam, 0, -0.58, zStrap); // strap melintang
    balok(tandu, 0.10, 0.05, 0.13, bahanLogam, 0.20, -0.56, zStrap); // gesper
  }
  // aturHoist(progres): 0 = tandu rapat di bawah lengan, 1 = turun penuh
  // 7,5 m di bawah puli (untuk hover rescue). Drum ikut berputar.
  const aturHoist = progres => {
    const p = Math.max(0, Math.min(1, Number(progres) || 0));
    const panjangTali = (0.55 + p * 6.95) / SKALA_HELI_SAR; // panjang dunia tetap 0,55..7,5 m
    taliHoist.scale.y = panjangTali;
    tandu.position.set(UJUNG_LENGAN.x, UJUNG_LENGAN.y - 0.06 - panjangTali, UJUNG_LENGAN.z);
    tandu.rotation.z = Math.sin(p * Math.PI) * 0.035;
    drum.rotation.z = -panjangTali / 0.16;
    puli.rotation.z = -panjangTali / 0.085;
    if (g.userData.kendaraan) g.userData.kendaraan.progresHoist = p;
    return p;
  };

  // ---- Searchlight perut hidung: gimbal, lensa, kerucut cahaya, SpotLight ----
  const searchlight = new THREE.Group();
  searchlight.position.set(-0.42, 0.84, 2.02);
  g.add(searchlight);
  bola(g, 0.20, bahanOranye, -0.42, 1.00, 2.02, V3(1.15, 0.55, 1.3)); // fairing dudukan di perut hidung
  silinderAntar(g, V3(-0.42, 1.04, 2.02), V3(-0.42, 0.90, 2.02), 0.055, 0.065, bahanGelap, 10); // tiang gimbal
  silinderAntar(g, V3(-0.64, 0.98, 1.94), V3(-0.60, 0.84, 2.02), 0.028, 0.028, bahanGelap, 8); // lengan yoke kiri
  silinderAntar(g, V3(-0.20, 0.98, 1.94), V3(-0.24, 0.84, 2.02), 0.028, 0.028, bahanGelap, 8); // lengan yoke kanan
  silinderAntar(g, V3(-0.62, 0.84, 2.02), V3(-0.22, 0.84, 2.02), 0.034, 0.034, bahanLogam, 10); // poros gimbal menembus bola
  bola(searchlight, 0.175, bahanGelap, 0, 0, 0, V3(1, 0.92, 1));
  const cincinLensa = pasangMesh(new THREE.TorusGeometry(0.125, 0.028, 10, 22), bahanOranye, searchlight);
  cincinLensa.position.set(0, -0.075, 0.115);
  cincinLensa.rotation.x = Math.PI / 2 - 0.72;
  const lensaSorot = pasangMesh(new THREE.CircleGeometry(0.12, 22), bahanLensa, searchlight);
  lensaSorot.position.set(0, -0.078, 0.118);
  lensaSorot.rotation.x = -Math.PI / 2 + 0.72;
  lensaSorot.castShadow = false;
  const kerucutSorot = new THREE.Group();
  kerucutSorot.position.set(0, -0.08, 0.12);
  kerucutSorot.rotation.x = -0.62; // berkas condong ke bawah-depan
  searchlight.add(kerucutSorot);
  // Tekstur gradasi: terang di lensa, pudar habis di ujung kerucut agar
  // tidak ada lingkaran/oval putih berbatas tegas melayang di jalan.
  let texKerucutSorot = null;
  if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function') {
    const cK = document.createElement('canvas');
    cK.width = 4; cK.height = 128;
    const gK = cK.getContext('2d');
    if (gK && typeof gK.createImageData === 'function') {
      const imgK = gK.createImageData(4, 128);
      for (let y = 0; y < 128; y++) {
        // flipY: y=0 -> v=1 ujung lebar kerucut (jauh dari lensa), y=127 -> v=0 puncak di lensa.
        const dariLensa = y / 127;
        const aK = Math.pow(Math.max(0, 1 - dariLensa), 2.4) * Math.min(1, dariLensa / 0.05 + 0.25);
        for (let x = 0; x < 4; x++) {
          const idxK = (y * 4 + x) * 4;
          imgK.data[idxK] = 255; imgK.data[idxK + 1] = 244; imgK.data[idxK + 2] = 200;
          imgK.data[idxK + 3] = Math.round(Math.max(0, Math.min(1, aK)) * 255);
        }
      }
      gK.putImageData(imgK, 0, 0);
      texKerucutSorot = new THREE.CanvasTexture(cK);
      texKerucutSorot.needsUpdate = true;
    }
  }
  const buatKerucutCahaya = (radius, panjang, opasitas) => {
    const bahan = new THREE.MeshBasicMaterial({
      color: 0xfff0b8, map: texKerucutSorot || null, transparent: true, opacity: opasitas,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, side: THREE.DoubleSide
    });
    bahan.userData.opasitasDasarSorot = opasitas;
    const kerucut = new THREE.Mesh(new THREE.ConeGeometry(radius, panjang, 26, 1, true), bahan);
    kerucut.position.y = -panjang / 2;
    kerucut.castShadow = false;
    kerucut.receiveShadow = false;
    kerucut.renderOrder = 6;
    kerucutSorot.add(kerucut);
    return kerucut;
  };
  const kerucutLuar = buatKerucutCahaya(1.65, 7.5, 0.10);
  const kerucutDalam = buatKerucutCahaya(0.95, 7.5, 0.13);
  let lampuSorot = null;
  if (typeof THREE.SpotLight === 'function') {
    lampuSorot = new THREE.SpotLight(0xfff2cc, 0, 42, 0.30, 0.65, 1.1);
    lampuSorot.position.set(-0.42, 0.80, 2.10);
    lampuSorot.target.position.set(-0.42, -6.5, 6.2);
    g.add(lampuSorot);
    g.add(lampuSorot.target);
  }
  const aturSearchlight = (nyala, faktor = 1) => {
    const aktif = !!nyala;
    // Di siang terang kerucut searchlight hampir tidak terlihat (faktor
    // kecil dari tim SAR); malam/senja/hujan baru menyala penuh. Tanpa ini
    // kerucut aditif terbaca oval putih besar melayang di jalan.
    const f = Math.max(0, Math.min(1, Number.isFinite(faktor) ? faktor : 1));
    kerucutSorot.visible = aktif && f > 0.02;
    // Skala ~0 saat mati agar kerucut panjang tidak menggelembungkan
    // bounding box model (thumbnail/etalase memakai Box3.setFromObject).
    kerucutSorot.scale.setScalar(aktif && f > 0.02 ? 1 : 0.001);
    for (const kSorot of [kerucutLuar, kerucutDalam]) {
      if (kSorot && kSorot.material) {
        kSorot.material.opacity = (kSorot.material.userData.opasitasDasarSorot || 0.1) * f;
      }
    }
    if (lampuSorot) lampuSorot.intensity = aktif ? 2.6 * f : 0;
    if (g.userData.kendaraan) {
      g.userData.kendaraan.searchlightAktif = aktif;
      g.userData.kendaraan.searchlightFaktor = f;
    }
    return aktif;
  };

  // ---- FLIR turret, pemotong kabel, pitot, antena, detail kecil ----
  silinderAntar(g, V3(0.34, 0.98, 2.28), V3(0.34, 0.82, 2.34), 0.055, 0.065, bahanGelap, 10);
  bola(g, 0.19, bahanPutih, 0.34, 0.70, 2.38);
  bola(g, 0.085, bahanHitam, 0.34, 0.66, 2.53, V3(1, 1, 0.55)); // jendela kamera FLIR
  bola(g, 0.045, bahanNavy, 0.44, 0.78, 2.50, V3(1, 1, 0.55));
  siripVertikal([[-1.52, 2.10], [-1.30, 2.10], [-1.44, 2.34]], 0.035, bahanGelap); // pemotong kabel atas
  siripVertikal([[-2.28, 0.98], [-2.06, 0.98], [-2.20, 0.74]], 0.035, bahanGelap); // pemotong kabel bawah
  silinderAntar(g, V3(0.52, 1.24, 2.34), V3(0.64, 1.21, 2.70), 0.014, 0.008, bahanLogam, 6); // pitot
  siripVertikal([[3.45, 1.44], [3.68, 1.44], [3.60, 1.20]], 0.032, bahanGelap); // antena blade bawah boom
  siripVertikal([[0.80, 2.44], [0.98, 2.44], [0.90, 2.58]], 0.03, bahanGelap); // antena blade dek
  silinderAntar(g, V3(0, 2.50, 0.95), V3(0, 2.96, -5.52), 0.006, 0.006, bahanHitam, 5); // antena kawat
  const tutupBbm = pasangMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), bahanGelap);
  tutupBbm.position.set(0.84, 1.62, -1.72);
  tutupBbm.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { // pegangan tangan kabin + lampu formasi
    garisPermukaan([[0.72, s > 0 ? -2 : 182], [0.72, s > 0 ? 14 : 166]], 0.035, 0.014, bahanLogam);
    balok(g, 0.03, 0.05, 0.42, bahanNavy, s * 0.90, 1.30, -1.85);
  }

  // ---- Lampu navigasi, strobo putih, beacon merah (material sendiri-sendiri
  // agar controller bisa mengedipkannya lewat daftar strobo/beacon) ----
  bola(g, 0.052, bahanNavMerah, 1.06, 1.99, -4.55); // port kiri +X merah
  bola(g, 0.052, bahanNavHijau, -1.06, 1.99, -4.55); // starboard kanan -X hijau
  const strobo = [];
  const beacon = [];
  const tambahLampuKedip = (daftar, warna, x, y, z, r) => {
    const bahan = new THREE.MeshBasicMaterial({ color: warna });
    const mesh = bola(g, r, bahan, x, y, z);
    mesh.castShadow = false;
    daftar.push({ mesh, bahan, warna });
    return mesh;
  };
  tambahLampuKedip(strobo, 0xffffff, 0, 3.14, -5.80, 0.048); // strobo puncak fin
  tambahLampuKedip(strobo, 0xffffff, 1.08, 2.02, -4.55, 0.042);
  tambahLampuKedip(strobo, 0xffffff, -1.08, 2.02, -4.55, 0.042);
  tambahLampuKedip(strobo, 0xffffff, 0, 1.90, -6.14, 0.042); // strobo ekor
  tambahLampuKedip(beacon, 0xff2a2a, 0, 2.52, -1.55, 0.05); // beacon dek mesin
  tambahLampuKedip(beacon, 0xff2a2a, 0, 0.76, -0.35, 0.046); // beacon perut

  aturHoist(0);
  aturPintuGeser(0);
  aturSearchlight(opsi.searchlight === true);

  // Bungkus seluruh isi model dalam grup berskala realistis
  const isiHeli = new THREE.Group();
  isiHeli.name = 'isiHelikopterSar';
  isiHeli.scale.setScalar(SKALA_HELI_SAR);
  [...g.children].forEach(anak => isiHeli.add(anak));
  g.add(isiHeli);

  g.userData.nama = 'Helikopter SAR';
  g.userData.kendaraan = {
    jenis: 'helikopter',
    subJenis: 'sar',
    nama: 'Helikopter SAR',
    panjang: 13.7, lebar: 10.2, tinggi: 4.8,
    massa: 2600,
    kursiSupir: { x: -0.63, y: 1.11, z: 0.63 },
    skalaSupir: 0.85,
    offsetAmbang: 2.35,
    // Kolisi PER BAGIAN mengikuti bentuk (koordinat dunia = model dasar
    // x SKALA_HELI_SAR 1,5), bukan satu kotak selebar rotor. Sisi kabin
    // selebar fuselage (x ±1,34); pelampung/skid di bawah garis pintu,
    // celah pintu bebas agar karakter rapat ke ambang x ±2,35.
    kotakKolisiBagian: [
      { nama: 'hidung', x: 0, z: 3.83, w: 1.50, d: 1.20, yMin: 1.15, yMax: 2.55 },
      { nama: 'kokpit', x: 0, z: 2.06, w: 2.45, d: 1.43, yMin: 1.20, yMax: 3.10 },
      { nama: 'kabin', utama: true, x: 0, z: -0.30, w: 2.67, d: 3.30, yMin: 1.20, yMax: 3.21 },
      { nama: 'kabin-belakang-dek-mesin', x: 0, z: -3.08, w: 2.35, d: 2.25, yMin: 1.45, yMax: 3.35 },
      { nama: 'boom-ekor', x: 0, z: -5.55, w: 1.05, d: 2.70, yMin: 2.00, yMax: 3.05 },
      { nama: 'boom-ekor-ujung', x: 0, z: -7.99, w: 0.62, d: 2.18, yMin: 2.25, yMax: 3.10 },
      { nama: 'fin-ekor', x: 0, z: -8.55, w: 0.32, d: 1.65, yMin: 1.80, yMax: 4.68 },
      { nama: 'baling-baling-ekor', x: 0.33, z: -8.67, w: 0.42, d: 2.37, yMin: 2.38, yMax: 4.76 },
      { nama: 'stabilizer', x: 0, z: -6.83, w: 3.15, d: 0.55, yMin: 2.88, yMax: 3.12 },
      { nama: 'pelampung-kiri', x: 1.41, z: -0.45, w: 0.55, d: 3.10, yMin: 1.05, yMax: 1.60 },
      { nama: 'pelampung-kanan', x: -1.41, z: -0.45, w: 0.55, d: 3.10, yMin: 1.05, yMax: 1.60 },
      { nama: 'skid-kiri', x: 1.43, z: 0.38, w: 0.24, d: 5.49, yMin: 0.18, yMax: 0.55 },
      { nama: 'skid-kanan', x: -1.43, z: 0.38, w: 0.24, d: 5.49, yMin: 0.18, yMax: 0.55 },
      { nama: 'rumah-hoist', x: -1.41, z: -0.15, w: 0.70, d: 1.35, yMin: 2.70, yMax: 3.55 },
      { nama: 'lengan-hoist', x: -1.95, z: -0.15, w: 1.10, d: 0.22, yMin: 3.32, yMax: 3.52 }
    ],
    ambangZ: -0.15,
    ketinggianMin: 0.03,
    ketinggianMaks: 55,
    kecepatanMaju: 0,
    kecepatanY: 0,
    kecepatanRotor: 0,
    rotorMain,
    rotorTail,
    cakramRotor,
    cakramRotorEkor,
    // Peralatan SAR yang bisa digerakkan controller/skenario:
    aturHoist,
    progresHoist: 0,
    hoist: { grup: hoist, drum, puli, tali: taliHoist, tandu, ujungLengan: UJUNG_LENGAN },
    aturPintuGeser,
    progresPintuGeser: 0,
    pintuGeser,
    aturSearchlight,
    searchlightAktif: opsi.searchlight === true,
    searchlight: { grup: searchlight, kerucut: kerucutSorot, kerucutLuar, kerucutDalam, lensa: lensaSorot, lampu: lampuSorot },
    strobo,
    beacon
  };
}, { tipe: 'kendaraan' });
