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
    transparent: true, opacity: 0.90, side: THREE.DoubleSide, depthWrite: false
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

  // ---- Fuselage panjang-ramping proporsi AW139 ----
  // Hidung menyempit DAN merendah ke depan: dek hidung di bawah tepi bawah
  // windshield, sehingga kaca depan besar terbaca dari depan (bukan celah
  // di atas bola hidung). Penampang depan ramping, bukan lingkaran penuh.
  const STASIUN_BADAN = [
    { z: 3.02, rx: 0.03, ryT: 0.05, ryB: 0.07, cy: 1.22 },
    { z: 2.88, rx: 0.20, ryT: 0.12, ryB: 0.24, cy: 1.23 },
    { z: 2.60, rx: 0.38, ryT: 0.18, ryB: 0.40, cy: 1.26 },
    { z: 2.22, rx: 0.58, ryT: 0.30, ryB: 0.50, cy: 1.32 },
    { z: 1.95, rx: 0.68, ryT: 0.38, ryB: 0.55, cy: 1.37 },
    { z: 1.62, rx: 0.77, ryT: 0.52, ryB: 0.59, cy: 1.42 },
    { z: 1.20, rx: 0.84, ryT: 0.65, ryB: 0.62, cy: 1.45 },
    { z: 0.55, rx: 0.87, ryT: 0.68, ryB: 0.63, cy: 1.46 },
    { z: -0.25, rx: 0.87, ryT: 0.68, ryB: 0.63, cy: 1.46 },
    { z: -1.05, rx: 0.84, ryT: 0.65, ryB: 0.60, cy: 1.47 },
    { z: -1.72, rx: 0.78, ryT: 0.60, ryB: 0.55, cy: 1.49 },
    { z: -2.32, rx: 0.68, ryT: 0.53, ryB: 0.48, cy: 1.52 },
    { z: -2.82, rx: 0.55, ryT: 0.44, ryB: 0.40, cy: 1.55 }
  ];
  loft(STASIUN_BADAN, bahanBadan, 32, 0.74);
  // Profil penampang badan di z mana pun (interpolasi linear yang sama
  // dengan loft badan) + titik permukaan superellipse pada sudut a (derajat,
  // 0=+X samping, 90=atap, 180=-X). Semua kaca/jendela/garis dibangun dari
  // titikPermukaan dengan offset kecil konsisten keluar permukaan, sehingga
  // mengikuti kelengkungan badan persis dan tidak tembus/melayang.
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
  // Patch permukaan badan: fn(u,v) -> [z, aDerajat]; sudut dibulatkan halus.
  const patchPermukaan = (fn, nu, nv, mat, offset, bulat = 0.16) =>
    bidangLengkung((u, v) => {
      const du = 2 * u - 1, dv = 2 * v - 1;
      const k = 1 - bulat * Math.pow(Math.abs(du * dv), 3);
      const [z, a] = fn(0.5 + du * k / 2, 0.5 + dv * k / 2);
      return titikPermukaan(z, a, offset);
    }, nu, nv, mat, g, 0, 1);
  // Garis/tube mengikuti permukaan badan dari daftar titik [z, aDerajat].
  const garisPermukaan = (titikZA, offset, r, mat) => {
    const titik = titikZA.map(([z, a]) => titikPermukaan(z, a, offset));
    const kurva = new THREE.CatmullRomCurve3(titik, false, 'catmullrom', 0.05);
    return pasangMesh(new THREE.TubeGeometry(kurva, Math.max(16, titik.length * 4), r, 7), mat);
  };
  const tepiPatch = (fn, offset, r, mat) => {
    const titik = [];
    for (let i = 0; i <= 10; i++) titik.push(fn(i / 10, 0));
    for (let i = 1; i <= 8; i++) titik.push(fn(1, i / 8));
    for (let i = 1; i <= 10; i++) titik.push(fn(1 - i / 10, 1));
    for (let i = 1; i < 8; i++) titik.push(fn(0, 1 - i / 8));
    titik.push(fn(0, 0));
    garisPermukaan(titik, offset, r, mat);
  };

  // Panel bawah gelap kecil rata permukaan di bawah hidung seperti referensi
  // (area hitam ramping di bawah windshield, bukan dagu/jenggot terpisah):
  // lebih sempit dari badan dan dasarnya sejajar perut fuselage.
  loft([
    { z: 2.78, rx: 0.15, ryT: 0.03, ryB: 0.13, cy: 1.12 },
    { z: 2.45, rx: 0.30, ryT: 0.03, ryB: 0.23, cy: 1.08 },
    { z: 2.10, rx: 0.42, ryT: 0.03, ryB: 0.27, cy: 1.07 },
    { z: 1.82, rx: 0.50, ryT: 0.03, ryB: 0.27, cy: 1.09 }
  ], bahanGelap, 24, 0.78);

  // ---- Interior samar di balik kaca: dasbor, jok pilot, konsol, jok kabin ----
  balok(g, 1.15, 0.36, 0.40, bahanInterior, 0, 1.30, 1.72, { x: -0.28 });
  balok(g, 0.36, 0.55, 0.16, bahanJok, -0.42, 1.05, 0.18, { x: 0.12 });
  balok(g, 0.36, 0.55, 0.16, bahanJok, 0.42, 1.05, 0.18, { x: 0.12 });
  balok(g, 1.05, 0.50, 0.16, bahanJok, 0, 1.06, -1.05, { x: 0.10 });
  balok(g, 0.30, 0.40, 1.30, bahanInterior, 0, 0.92, 0.85);

  // ---- Windshield: patch melengkung mengikuti permukaan fuselage ----
  // fn(u,v): u 0=pilar A samping, 1=pilar tengah; v 0=tepi bawah, 1=atas.
  // Sudut a menyempit ke atap di bagian atas; z mengikuti kemiringan kaca.
  // Semua titik dari titikPermukaan(offset 0,02): menempel rata, tidak tembus.
  const fnWindshield = s => (u, v) => {
    const aSamping = 20 + v * 18; // 20° bawah -> 38° atas (pilar A melengkung)
    const a = aSamping + (87 - aSamping) * Math.pow(u, 0.92);
    const zBawah = 1.98 + Math.pow(u, 0.85) * 0.50;
    const zAtas = 1.30 - u * 0.14;
    const z = zBawah + (zAtas - zBawah) * v;
    return [z, s > 0 ? a : 180 - a];
  };
  for (const s of [-1, 1]) {
    const fn = fnWindshield(s);
    patchPermukaan(fn, 14, 10, bahanKaca, 0.020, 0.10);
    tepiPatch(fn, 0.024, 0.013, bahanGelap);
    // Pilar A warna badan mengikuti tepi samping patch.
    garisPermukaan([0, 0.25, 0.5, 0.75, 1].map(v => fn(0, v)), 0.020, 0.040, bahanBadan);
    // Wiper menempel di permukaan kaca.
    garisPermukaan([[2.28, s > 0 ? 58 : 122], [2.02, s > 0 ? 64 : 116], [1.78, s > 0 ? 70 : 110]], 0.032, 0.010, bahanHitam);
  }
  // Pilar tengah ramping mengikuti permukaan di a=90°.
  garisPermukaan([[2.48, 90], [2.05, 90], [1.62, 90], [1.16, 90]], 0.020, 0.034, bahanBadan);

  // ---- Jendela samping: patch permukaan badan, pilar badan di antaranya ----
  // Rentang sudut a 9°..41° mengikuti lengkung sisi-ke-atap; bentuk persegi
  // membulat terbaca, tepi menempel rata di semua sisi (offset 0,02).
  const jendelaPatch = (s, zBelakang, zDepanBawah, zDepanAtas) => {
    const fn = (u, v) => {
      const a = 9 + v * 32;
      const zDepan = zDepanBawah + (zDepanAtas - zDepanBawah) * v;
      const z = zBelakang + (zDepan - zBelakang) * u;
      return [z, s > 0 ? a : 180 - a];
    };
    patchPermukaan(fn, 10, 8, bahanKaca, 0.020, 0.20);
    tepiPatch(fn, 0.024, 0.012, bahanGelap);
  };
  for (const s of [-1, 1]) {
    const cermin = a => (s > 0 ? a : 180 - a);
    jendelaPatch(s, 0.72, 1.30, 1.44);   // pilot, tepi depan condong
    jendelaPatch(s, 0.02, 0.54, 0.54);   // kabin 1
    jendelaPatch(s, -0.76, -0.24, -0.24); // kabin 2
    jendelaPatch(s, -1.52, -1.02, -1.02); // kabin 3
    // Garis pintu mengikuti permukaan badan persis (offset 0,012).
    const garisPintu = (z0, z1) => {
      const titik = [];
      for (let i = 0; i <= 6; i++) titik.push([z0 + (z1 - z0) * i / 6, cermin(-34)]);
      for (let i = 1; i <= 8; i++) titik.push([z1, cermin(-34 + 81 * i / 8)]);
      for (let i = 1; i <= 6; i++) titik.push([z1 - (z1 - z0) * i / 6, cermin(47)]);
      for (let i = 1; i < 8; i++) titik.push([z0, cermin(47 - 81 * i / 8)]);
      titik.push([z0, cermin(-34)]);
      garisPermukaan(titik, 0.012, 0.0105, bahanGelap);
    };
    garisPintu(0.66, 1.54);
    garisPintu(-1.64, 0.60);
    // Rel pintu geser + pegangan menempel permukaan.
    garisPermukaan([[-1.62, cermin(-6)], [-1.98, cermin(-6)], [-2.34, cermin(-6)]], 0.016, 0.013, bahanLogam);
    garisPermukaan([[1.32, cermin(-16)], [1.52, cermin(-16)]], 0.020, 0.016, bahanLogam);
    garisPermukaan([[0.32, cermin(-16)], [0.52, cermin(-16)]], 0.020, 0.016, bahanLogam);
    // Step kabin rapat dengan penyangga dari permukaan badan ke plat.
    balok(g, 0.24, 0.04, 0.44, bahanGelap, s * 0.90, 0.76, 0.55);
    for (const zStep of [0.40, 0.70]) {
      silinderAntar(g, titikPermukaan(zStep, cermin(-46), 0.005), V3(s * 0.86, 0.77, zStep), 0.022, 0.022, bahanGelap, 8);
    }
  }

  // ---- Stripe putih diagonal: pita permukaan badan, menyatu kontur ----
  // Band mengikuti titikPermukaan keliling badan (offset 0,014), miring:
  // bagian atas lebih ke ekor, bawah lebih ke depan. Sempit, tidak menutupi
  // atap, tepinya menempel rata (bukan loft terpisah yang bisa melayang).
  const pitaPermukaan = (zMulai, lebar, offset, mat) => {
    bidangLengkung((u, v) => {
      const a = u * 360;
      const zA = zMulai - 0.34 * Math.sin(a * Math.PI / 180);
      return titikPermukaan(zA - lebar * v, a, offset);
    }, 64, 3, mat, g, 0, 1);
  };
  pitaPermukaan(-1.96, 0.40, 0.014, bahanPutih);
  pitaPermukaan(-2.42, 0.08, 0.013, bahanGelap);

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
    // Exhaust rapat menyatu dek mesin: fairing badan membungkus pangkalnya,
    // mulut gelap menghadap belakang-samping, bukan pod lepas menyamping.
    bola(g, 0.24, bahanBadan, s * 0.40, 2.24, -1.32, V3(0.78, 0.82, 1.65));
    silinderAntar(g, V3(s * 0.30, 2.22, -1.02), V3(s * 0.46, 2.26, -1.70), 0.125, 0.155, bahanLogam, 14);
    const mulut = pasangMesh(new THREE.CircleGeometry(0.135, 14), bahanHitam);
    mulut.position.set(s * 0.465, 2.262, -1.71);
    mulut.rotation.set(0.06, Math.PI + s * 0.24, 0);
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

  // Fin vertikal ramping menyapu: leading edge miring, ujung membulat,
  // ketebalan wajar (bukan slab tinggi dari belakang) + sirip bawah + stinger.
  siripVertikal([
    [5.02, 1.72], [5.52, 2.96], [5.70, 3.09], [5.94, 3.05], [6.09, 2.82],
    [6.15, 2.32], [6.13, 1.68], [5.66, 1.52]
  ], 0.13, bahanBadan);
  // Stripe putih kecil di fin menyambung wajar di atas fenestron.
  siripVertikal([
    [5.56, 2.80], [6.06, 2.88], [6.08, 2.74], [5.60, 2.66]
  ], 0.145, bahanPutih);
  siripVertikal([[5.30, 1.64], [6.10, 1.64], [6.14, 1.20], [5.72, 1.26]], 0.09, bahanBadan);
  silinderAntar(g, V3(0, 1.30, -6.05), V3(0, 1.02, -6.16), 0.030, 0.016, bahanGelap, 8);

  // Fenestron: duct gelap TERBUKA terbaca dari samping. Cakram hitam besar
  // lebih tebal dari fin sehingga wajahnya menonjol di kedua sisi fin
  // (fin solid tidak lagi menyumbat pusat), ring merah + trim putih tipis,
  // bilah gelap di kedua wajah cakram.
  const pusatFenestron = { y: 2.16, z: -5.66 };
  const cakramFenestron = pasangMesh(new THREE.CylinderGeometry(0.435, 0.435, 0.17, 28), bahanHitam);
  cakramFenestron.position.set(0, pusatFenestron.y, pusatFenestron.z);
  cakramFenestron.rotation.z = Math.PI / 2;
  const ringFenestron = pasangMesh(new THREE.TorusGeometry(0.45, 0.072, 12, 32), bahanBadan);
  ringFenestron.position.set(0, pusatFenestron.y, pusatFenestron.z);
  ringFenestron.rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    const ringPutih = pasangMesh(new THREE.TorusGeometry(0.452, 0.024, 10, 32), bahanPutih);
    ringPutih.position.set(s * 0.078, pusatFenestron.y, pusatFenestron.z);
    ringPutih.rotation.y = Math.PI / 2;
  }
  // rotorTail berputar rotation.z oleh kontrol; group dimiringkan 90° di Y agar
  // bidang bilah lokal XY menjadi bidang YZ dunia (sumbu fenestron = X).
  const rotorTail = new THREE.Group();
  rotorTail.position.set(0, pusatFenestron.y, pusatFenestron.z);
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
  for (let i = 0; i < 8; i++) {
    const lenganEkor = new THREE.Group();
    lenganEkor.rotation.z = (i * Math.PI * 2) / 8 + 0.2;
    rotorTail.add(lenganEkor);
    // Bilah di kedua wajah duct (lokal z = sumbu X dunia) agar terbaca
    // sebagai bilah gelap di dalam lubang dari sisi mana pun.
    for (const zo of [-0.098, 0.098]) {
      const bilahEkor = pasangMesh(geoEkor, bahanRotor, lenganEkor);
      bilahEkor.position.z = zo;
      bilahEkor.rotation.y = 0.42; // pitch bilah fenestron
    }
  }
  bola(rotorTail, 0.095, bahanGelap, 0, 0, 0.10, V3(1, 1, 0.8));
  bola(rotorTail, 0.095, bahanGelap, 0, 0, -0.10, V3(1, 1, 0.8));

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
    // Stub wing memanjang aerodinamis: pangkal lebar menyatu sisi bawah
    // kabin, ujung meruncing menyapu ke belakang (bukan slab persegi).
    const shape = new THREE.Shape();
    shape.moveTo(s * 0.30, -0.52);
    shape.lineTo(s * 1.34, -0.34);
    shape.quadraticCurveTo(s * 1.52, -0.26, s * 1.50, -0.06);
    shape.lineTo(s * 1.40, 0.30);
    shape.quadraticCurveTo(s * 1.34, 0.44, s * 1.16, 0.48);
    shape.lineTo(s * 0.34, 0.62);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.022, bevelSegments: 1 });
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
    sponson.position.set(0, 0.96, -0.68);
    // Fairing gear memanjang aerodinamis menyatu sisi bawah kabin dan
    // membungkus bagian atas roda utama; roda terbaca jelas di bawahnya.
    const fairing = bola(g, 0.30, bahanBadan, s * 1.26, 0.70, -0.80, V3(0.58, 0.78, 2.10));
    fairing.rotation.x = 0.04;
    silinderAntar(g, V3(s * 0.62, 0.84, -0.42), V3(s * 1.18, 0.78, -0.62), 0.11, 0.13, bahanBadan, 10);
    roda(s * 1.30, 0.41, -0.85, 0.28, 0.18);
    silinderAntar(g, V3(s * 1.30, 0.94, -0.85), V3(s * 1.30, 0.44, -0.85), 0.045, 0.04, bahanLogam, 10);
    silinderAntar(g, V3(s * 0.60, 0.82, -0.55), V3(s * 1.28, 0.50, -0.85), 0.032, 0.032, bahanGelap, 8);
  }
  // Roda hidung + strut garpu.
  roda(0, 0.34, 2.12, 0.21, 0.13);
  silinderAntar(g, V3(0, 0.88, 2.04), V3(0, 0.38, 2.12), 0.042, 0.038, bahanLogam, 10);
  silinderAntar(g, V3(-0.09, 0.54, 2.10), V3(-0.09, 0.34, 2.12), 0.024, 0.024, bahanGelap, 8);
  silinderAntar(g, V3(0.09, 0.54, 2.10), V3(0.09, 0.34, 2.12), 0.024, 0.024, bahanGelap, 8);
  bola(g, 0.24, bahanBadan, 0, 0.78, 2.06, V3(0.42, 0.75, 1.05)); // fairing roda hidung

  // ---- Detail kecil: lampu, pitot pendek, antena wajar (tanpa spike hidung) ----
  // Hidung +Z: sisi kiri (port) = +X merah, kanan (starboard) = -X hijau.
  bola(g, 0.052, bahanMerah, 1.52, 0.99, -0.68);
  bola(g, 0.052, bahanHijau, -1.52, 0.99, -0.68);
  bola(g, 0.048, bahanMerah, 0, 3.12, -5.82); // beacon fin
  bola(g, 0.044, bahanMerah, 0, 0.78, -0.35); // beacon perut
  const lampuSorot = bola(g, 0.105, bahanLampu, 0, 1.04, 2.72, V3(1, 0.85, 0.55));
  lampuSorot.castShadow = false;
  silinderAntar(g, V3(0.50, 1.22, 2.30), V3(0.62, 1.19, 2.66), 0.014, 0.008, bahanLogam, 6); // pitot pendek
  siripVertikal([[3.45, 1.40], [3.68, 1.40], [3.60, 1.16]], 0.032, bahanGelap); // antena blade bawah boom
  siripVertikal([[0.78, 2.40], [0.96, 2.40], [0.88, 2.54]], 0.03, bahanGelap); // antena blade di dek mesin
  balok(g, 0.20, 0.06, 0.34, bahanGelap, 0, 0.80, 1.45); // sensor/radome perut depan

  g.userData.kendaraan = {
    jenis: 'helikopter',
    panjang: 9.2, lebar: 6.6, tinggi: 3.2,
    massa: 1700,
    kursiSupir: { x: 0, y: 0.72, z: 0.34 },
    skalaSupir: 0.60,
    offsetAmbang: 1.65,
    // Kolisi PER BAGIAN mengikuti bentuk (bukan satu kotak selebar rotor):
    // hidung/kokpit/kabin/boom/fin/fenestron/stabilizer/sponson/roda.
    // Sisi kabin hanya selebar fuselage (x ±0,87) dan sponson berada di
    // belakang garis pintu (z < -0,16), jadi celah pintu di z=0 bebas:
    // karakter bisa rapat ke pintu (ambang x ±1,65) untuk naik [E].
    kotakKolisiBagian: [
      { nama: 'hidung', x: 0, z: 2.45, w: 0.95, d: 1.15, yMin: 0.82, yMax: 1.62 },
      { nama: 'kokpit', x: 0, z: 1.45, w: 1.62, d: 1.10, yMin: 0.80, yMax: 2.05 },
      { nama: 'kabin', utama: true, x: 0, z: -0.35, w: 1.74, d: 2.60, yMin: 0.78, yMax: 2.14 },
      { nama: 'kabin-belakang-dek-mesin', x: 0, z: -2.15, w: 1.45, d: 1.40, yMin: 0.95, yMax: 2.35 },
      { nama: 'boom-ekor', x: 0, z: -3.60, w: 0.72, d: 1.90, yMin: 1.25, yMax: 2.00 },
      { nama: 'boom-ekor-ujung', x: 0, z: -5.15, w: 0.42, d: 1.50, yMin: 1.45, yMax: 2.05 },
      { nama: 'fin-ekor', x: 0, z: -5.78, w: 0.30, d: 1.10, yMin: 1.15, yMax: 3.12 },
      { nama: 'baling-baling-ekor-fenestron', x: 0, z: -5.66, w: 0.34, d: 1.05, yMin: 1.62, yMax: 2.70 },
      { nama: 'stabilizer', x: 0, z: -4.95, w: 1.75, d: 0.42, yMin: 1.82, yMax: 2.02 },
      { nama: 'sponson-kiri', x: 1.05, z: -0.72, w: 1.00, d: 1.05, yMin: 0.82, yMax: 1.08 },
      { nama: 'sponson-kanan', x: -1.05, z: -0.72, w: 1.00, d: 1.05, yMin: 0.82, yMax: 1.08 },
      { nama: 'roda-utama-kiri', x: 1.30, z: -0.85, w: 0.42, d: 1.15, yMin: 0.10, yMax: 0.95 },
      { nama: 'roda-utama-kanan', x: -1.30, z: -0.85, w: 0.42, d: 1.15, yMin: 0.10, yMax: 0.95 },
      { nama: 'roda-hidung', x: 0, z: 2.12, w: 0.30, d: 0.48, yMin: 0.10, yMax: 0.60 },
      { nama: 'step-kabin-kiri', x: 0.90, z: 0.55, w: 0.26, d: 0.46, yMin: 0.70, yMax: 0.80 },
      { nama: 'step-kabin-kanan', x: -0.90, z: 0.55, w: 0.26, d: 0.46, yMin: 0.70, yMax: 0.80 }
    ],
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
