// Roket vertikal RYULAB gaya Falcon/Starship ramping: badan silinder putih
// mulus (lathe), kapsul meruncing berjendela patch melengkung rata permukaan,
// interstage hitam, raceway, grid fin, 4 kaki pendarat, cluster 9 nozzle.
// Hidung +Y, kontak kaki y=0,13 lokal (spawn y=0,03 di atas pad top 0,16).
// Struktur grup untuk fisika (controller agen lain):
//   boosterBawah (tahap 1, bisa dilepas) + kapsulAtas (tahap 2 + kapsul),
//   apiMesin/apiAtas/parasut/parasutBooster/asapDarat/ledakan skala awal ~0.
// Semua material milik roket ini sendiri (tidak berbagi properti lain).
tambahProperti('roket', (g, opsi, { THREE }) => {
  const bahanPutih = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.34, metalness: 0.22 });
  const bahanKapsul = new THREE.MeshStandardMaterial({ color: 0xe8edf1, roughness: 0.28, metalness: 0.30 });
  const bahanHitam = new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.58, metalness: 0.35 });
  const bahanGelap = new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.48, metalness: 0.55 });
  const bahanLogam = new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.30, metalness: 0.85 });
  const bahanNozzle = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.42, metalness: 0.80, side: THREE.DoubleSide });
  const bahanMerah = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.40, metalness: 0.25 });
  const bahanBiru = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.40, metalness: 0.25 });
  const bahanKaca = new THREE.MeshStandardMaterial({
    // Tint gelap pekat, emissive nyaris nol: tidak biru terang menyala.
    color: 0x071c2c, emissive: 0x02090f, roughness: 0.14, metalness: 0.25,
    transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false
  });
  const bahanOranye = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75, metalness: 0.0, side: THREE.DoubleSide });
  const bahanKanopiPutih = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, metalness: 0.0, side: THREE.DoubleSide });
  const bahanTali = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.1 });
  const bahanApiLuar = new THREE.MeshBasicMaterial({
    color: 0xff6a00, transparent: true, opacity: 0.50,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const bahanApiInti = new THREE.MeshBasicMaterial({
    color: 0xffc933, transparent: true, opacity: 0.80,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const bahanApiPusat = new THREE.MeshBasicMaterial({
    color: 0xfff6d8, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  // Tekstur asap lembut radial untuk sprite bervolume (bukan bola/cakram).
  const buatTeksturAsap = () => {
    try {
      if (typeof document === 'undefined' || !document.createElement) return null;
      const kanvas = document.createElement('canvas');
      kanvas.width = 128; kanvas.height = 128;
      const ctx = kanvas.getContext('2d');
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, 'rgba(255,255,255,0.85)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(kanvas);
    } catch (e) { return null; }
  };
  const teksturAsap = buatTeksturAsap();
  const bahanLedakan = new THREE.MeshBasicMaterial({
    color: 0xff7a1a, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const bahanLedakanInti = new THREE.MeshBasicMaterial({
    color: 0xffd23f, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false
  });

  const pasang = (geo, mat, parent, bayangan = true) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = bayangan && !mat.transparent;
    mesh.receiveShadow = bayangan;
    if (mat.transparent) mesh.renderOrder = 4;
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
  const silinderAntar = (parent, a, b, rA, rB, mat, seg = 10, bayangan = true) => {
    const arah = new THREE.Vector3().subVectors(b, a);
    const mesh = pasang(new THREE.CylinderGeometry(rA, rB, arah.length(), seg), mat, parent, bayangan);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), arah.normalize());
    return mesh;
  };
  // Badan lathe mulus dari profil [radius, y]; segmen radial cukup rapat.
  const lathe = (parent, profil, mat, seg = 40) => {
    const titik = profil.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y));
    return pasang(new THREE.LatheGeometry(titik, seg), mat, parent);
  };
  // Cincin garis panel / pita warna rata permukaan badan (radius badan 1,10).
  const cincin = (parent, y, r, tebal, mat) => {
    const mesh = pasang(new THREE.TorusGeometry(r, tebal, 8, 44), mat, parent);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  };
  const pita = (parent, y, tinggi, mat, r = 1.112) => {
    const mesh = pasang(new THREE.CylinderGeometry(r, r, tinggi, 44, 1, true), mat, parent);
    mesh.position.y = y;
    return mesh;
  };
  // Kerucut api: pangkal lebar di origin (nozzle), ujung meruncing ke -Y.
  const buatApi = (panjang, radius) => {
    const grup = new THREE.Group();
    const lapisan = [
      [radius, panjang, bahanApiLuar],
      [radius * 0.62, panjang * 0.78, bahanApiInti],
      [radius * 0.34, panjang * 0.52, bahanApiPusat]
    ];
    for (const [r, p, mat] of lapisan) {
      const geo = new THREE.ConeGeometry(r, p, 24, 1, true);
      geo.rotateX(Math.PI);          // ujung kerucut menghadap -Y
      geo.translate(0, -p / 2, 0);   // pangkal di origin grup
      pasang(geo, mat, grup, false);
    }
    const pijar = pasang(new THREE.SphereGeometry(radius * 0.55, 16, 12), bahanApiPusat, grup, false);
    pijar.scale.set(1, 0.55, 1);
    grup.scale.setScalar(0.001);
    return grup;
  };
  // Parasut: kanopi kubah segmen oranye-putih + tali ke titik tambat origin.
  const buatParasut = (radius, tinggiTali) => {
    const grup = new THREE.Group();
    const yKanopi = tinggiTali;
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.SphereGeometry(
        radius, 6, 8,
        (i * Math.PI * 2) / 8, Math.PI / 4,
        0, Math.PI * 0.52
      );
      const segmen = pasang(geo, i % 2 ? bahanKanopiPutih : bahanOranye, grup, false);
      segmen.position.y = yKanopi;
      segmen.scale.set(1, 0.55, 1);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.26;
      const rim = V3(Math.sin(a) * radius * 0.97, yKanopi - radius * 0.10, Math.cos(a) * radius * 0.97);
      silinderAntar(grup, rim, V3(0, 0.05, 0), 0.014, 0.014, bahanTali, 5, false);
    }
    grup.scale.setScalar(0.001);
    return grup;
  };

  // ================= BOOSTER BAWAH (tahap pertama, y 0,13..7,65) =================
  const boosterBawah = new THREE.Group();
  boosterBawah.name = 'boosterBawah';
  g.add(boosterBawah);

  // Badan bawah: dek mesin menyempit di dasar, silinder mulus ke interstage.
  lathe(boosterBawah, [
    [0.55, 0.78], [0.92, 0.86], [1.06, 1.05], [1.10, 1.45],
    [1.10, 6.55], [1.08, 6.90]
  ], bahanPutih);
  // Interstage hitam di puncak booster.
  lathe(boosterBawah, [
    [1.08, 6.88], [1.10, 7.05], [1.10, 7.45], [1.04, 7.65], [0.60, 7.68], [0.001, 7.68]
  ], bahanHitam);
  // Dek mesin + skirt dasar.
  const dek = pasang(new THREE.CylinderGeometry(0.94, 0.80, 0.22, 32), bahanGelap, boosterBawah);
  dek.position.y = 0.82;
  cincin(boosterBawah, 1.02, 1.075, 0.030, bahanGelap);

  // Cluster 9 nozzle: 1 tengah + 8 keliling, mulut gelap terbuka ke bawah.
  const posisiNozzle = [[0, 0]];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    posisiNozzle.push([Math.sin(a) * 0.58, Math.cos(a) * 0.58]);
  }
  for (const [nx, nz] of posisiNozzle) {
    const nozzle = pasang(
      new THREE.CylinderGeometry(0.085, 0.185, 0.52, 16, 1, true),
      bahanNozzle, boosterBawah
    );
    nozzle.position.set(nx, 0.58, nz); // mulut nozzle y=0,32 (di atas ujung kaki)
    const leher = pasang(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 12), bahanLogam, boosterBawah);
    leher.position.set(nx, 0.90, nz);
  }

  // Garis panel cincin + stripe merah/biru booster.
  for (const y of [2.30, 3.90, 5.50]) cincin(boosterBawah, y, 1.104, 0.016, bahanGelap);
  pita(boosterBawah, 6.18, 0.34, bahanMerah);
  pita(boosterBawah, 5.94, 0.12, bahanBiru);

  // Raceway memanjang sisi tenggara (arah 50° dari +Z ke +X), rata badan.
  const arahRaceway = 50 * Math.PI / 180;
  const raceway = (parent, y0, y1) => {
    const mesh = balok(parent, 0.24, y1 - y0, 0.10, bahanGelap,
      Math.sin(arahRaceway) * 1.10, (y0 + y1) / 2, Math.cos(arahRaceway) * 1.10);
    mesh.rotation.y = arahRaceway;
    return mesh;
  };
  raceway(boosterBawah, 1.30, 6.80);

  // Port umbilical sisi barat (-X) menyambut lengan gantry landasan.
  balok(boosterBawah, 0.10, 0.42, 0.34, bahanGelap, -1.11, 6.20, 0);
  balok(boosterBawah, 0.10, 0.30, 0.26, bahanLogam, -1.11, 2.10, 0);

  // Grid fin kecil di 4 sisi diagonal dekat interstage.
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Group();
    fin.rotation.y = Math.PI / 4 + (i * Math.PI) / 2;
    fin.position.y = 6.45;
    boosterBawah.add(fin);
    balok(fin, 0.88, 0.66, 0.045, bahanGelap, 0, 0, 1.24);
    for (const fx of [-0.30, 0, 0.30]) balok(fin, 0.055, 0.60, 0.075, bahanLogam, fx, 0, 1.24);
    for (const fy of [-0.18, 0.18]) balok(fin, 0.82, 0.055, 0.075, bahanLogam, 0, fy, 1.24);
    balok(fin, 0.30, 0.16, 0.22, bahanGelap, 0, 0, 1.08); // pangkal fin ke badan
  }

  // 4 kaki pendarat menyebar (mata angin), ujung tapak y=0,13 persis.
  const kakiPendarat = [];
  for (let i = 0; i < 4; i++) {
    const kaki = new THREE.Group();
    kaki.name = `kakiPendarat${i}`;
    kaki.rotation.y = (i * Math.PI) / 2; // lokal +Z = arah keluar
    boosterBawah.add(kaki);
    kakiPendarat.push(kaki);
    // Strut utama + penyangga + fairing aerodinamis di pangkal atas.
    silinderAntar(kaki, V3(0, 2.75, 0.98), V3(0, 0.34, 1.88), 0.085, 0.065, bahanGelap, 12);
    silinderAntar(kaki, V3(0, 1.05, 1.04), V3(0, 0.40, 1.80), 0.045, 0.040, bahanLogam, 10);
    const fairing = balok(kaki, 0.34, 1.55, 0.16, bahanHitam, 0, 2.05, 1.13);
    fairing.rotation.x = 0.38;
    // Tapak kaki: dasar y=0,13.
    balok(kaki, 0.58, 0.10, 0.78, bahanGelap, 0, 0.18, 1.94);
    balok(kaki, 0.46, 0.08, 0.60, bahanHitam, 0, 0.27, 1.92);
  }

  // Api mesin utama di dasar booster + parasut booster di puncaknya.
  const apiMesin = buatApi(4.6, 0.88);
  apiMesin.name = 'apiMesin';
  apiMesin.position.set(0, 0.72, 0);
  boosterBawah.add(apiMesin);
  const parasutBooster = buatParasut(1.35, 1.25);
  parasutBooster.name = 'parasutBooster';
  parasutBooster.position.set(0, 7.55, 0);
  boosterBawah.add(parasutBooster);

  // ================= KAPSUL ATAS (tahap kedua + kapsul, y 7,65..18,13) =================
  const kapsulAtas = new THREE.Group();
  kapsulAtas.name = 'kapsulAtas';
  g.add(kapsulAtas);

  // Tahap atas silinder putih + dek mesin tahap atas di dasarnya.
  lathe(kapsulAtas, [
    [0.55, 7.66], [0.98, 7.72], [1.10, 7.95], [1.10, 13.85], [1.07, 14.45], [1.00, 14.78]
  ], bahanPutih);
  const dekAtas = pasang(new THREE.CylinderGeometry(0.62, 0.78, 0.24, 28), bahanGelap, kapsulAtas);
  dekAtas.position.y = 7.72;
  const nozzleAtas = pasang(
    new THREE.CylinderGeometry(0.16, 0.42, 0.62, 20, 1, true),
    bahanNozzle, kapsulAtas
  );
  nozzleAtas.position.y = 7.42; // tersembunyi di dalam interstage saat menyatu

  // Kapsul/nose meruncing mulus sampai ujung y=18,13.
  const PROFIL_KAPSUL = [
    [1.00, 14.70], [0.99, 15.15], [0.92, 15.70], [0.80, 16.25],
    [0.64, 16.80], [0.45, 17.30], [0.26, 17.72], [0.11, 18.00], [0.001, 18.13]
  ];
  lathe(kapsulAtas, PROFIL_KAPSUL, bahanKapsul);
  const radiusKapsul = y => {
    const p = PROFIL_KAPSUL;
    if (y <= p[0][1]) return p[0][0];
    for (let i = 0; i < p.length - 1; i++) {
      if (y >= p[i][1] && y <= p[i + 1][1]) {
        const f = (y - p[i][1]) / (p[i + 1][1] - p[i][1]);
        return p[i][0] + (p[i + 1][0] - p[i][0]) * f;
      }
    }
    return 0.001;
  };
  // Patch melengkung mengikuti permukaan kapsul (offset keluar, tidak tembus).
  // Sudut a dari +Z ke +X; jendela dibulatkan halus di sudut-sudutnya.
  const patchKapsul = (aTengah, lebarA, y0, y1, offset, mat) => {
    const nu = 10, nv = 8, vertices = [], indices = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1, v = (j / nv) * 2 - 1;
        const k = 1 - 0.22 * Math.pow(Math.abs(u * v), 3);
        const a = aTengah + u * k * lebarA / 2;
        const y = (y0 + y1) / 2 + v * k * (y1 - y0) / 2;
        const r = radiusKapsul(y) + offset;
        vertices.push(Math.sin(a) * r, y, Math.cos(a) * r);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1;
        indices.push(a, b, d, b, c, d); // normal menghadap keluar permukaan
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return pasang(geo, mat, kapsulAtas, false);
  };
  // 3 jendela kapsul berbingkai ukuran wajar di kerucut, menghadap
  // selatan-tenggara (sisi spawn).
  for (const aDeg of [-42, 0, 42]) {
    const a = aDeg * Math.PI / 180;
    patchKapsul(a, 0.58, 15.45, 16.45, 0.014, bahanGelap);
    patchKapsul(a, 0.47, 15.55, 16.36, 0.028, bahanKaca);
  }

  // Garis panel + stripe tahap atas + cincin dasar kapsul.
  for (const y of [9.40, 11.10]) cincin(kapsulAtas, y, 1.104, 0.016, bahanGelap);
  pita(kapsulAtas, 13.30, 0.52, bahanMerah);
  pita(kapsulAtas, 12.92, 0.14, bahanBiru);
  cincin(kapsulAtas, 14.72, 1.005, 0.035, bahanGelap);
  raceway(kapsulAtas, 8.05, 13.70);
  balok(kapsulAtas, 0.10, 0.42, 0.34, bahanGelap, -1.11, 13.45, 0); // port umbilical atas

  // Label RYULAB vertikal: canvas texture kecil pada patch silinder rata badan
  // menghadap +Z (selatan); tanpa canvas (uji Node) label dilewati aman.
  if (typeof document !== 'undefined' && document.createElement) {
    const kanvas = document.createElement('canvas');
    kanvas.width = 256; kanvas.height = 1024;
    const ctx = kanvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 1024);
    ctx.fillStyle = '#1e3a5f';
    ctx.font = 'bold 150px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(128, 512);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('RYULAB', 0, 0);
    ctx.restore();
    const tekstur = new THREE.CanvasTexture(kanvas);
    tekstur.anisotropy = 4;
    const bahanLabel = new THREE.MeshStandardMaterial({
      map: tekstur, transparent: true, roughness: 0.4, metalness: 0.2,
      polygonOffset: true, polygonOffsetFactor: -1
    });
    // Theta silinder: 0 = +Z; patch sempit terpusat di sisi selatan.
    const label = pasang(
      new THREE.CylinderGeometry(1.118, 1.118, 3.4, 16, 1, true, -0.34, 0.68),
      bahanLabel, kapsulAtas, false
    );
    label.position.y = 10.55;
    label.renderOrder = 2;
  }

  // Pod RCS kecil di sekeliling dasar kapsul + antena ujung hidung.
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const pod = pasang(new THREE.ConeGeometry(0.13, 0.34, 12), bahanGelap, kapsulAtas);
    pod.position.set(Math.sin(a) * 1.02, 14.95, Math.cos(a) * 1.02);
    pod.rotation.set(Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15);
  }
  silinderAntar(kapsulAtas, V3(0, 18.02, 0), V3(0, 18.13, 0), 0.030, 0.012, bahanLogam, 8);

  // Api tahap atas + parasut utama kapsul (origin di dalam hidung).
  const apiAtas = buatApi(2.7, 0.55);
  apiAtas.name = 'apiAtas';
  apiAtas.position.set(0, 7.55, 0);
  kapsulAtas.add(apiAtas);
  const parasut = buatParasut(1.95, 1.70);
  parasut.name = 'parasut';
  parasut.position.set(0, 17.55, 0);
  kapsulAtas.add(parasut);

  // ================= EFEK DARAT (asap peluncuran + ledakan) =================
  const asapDarat = new THREE.Group();
  asapDarat.name = 'asapDarat';
  asapDarat.position.set(0, 0.35, 0);
  // 20 sprite bulat berlapis menyebar menyamping rendah: lapisan dalam lebih
  // pekat, lapisan luar besar dan sangat transparan. faktorOpacity dibaca
  // kontrol_roket.aturOpacityGrup; opacity puncak total hanya ~0,34.
  for (let i = 0; i < 20; i++) {
    const lapis = i % 4;
    const a = (i * Math.PI * 2) / 20 + lapis * 0.37;
    const jarak = 1.15 + lapis * 1.05 + (i % 3) * 0.28;
    const matAsap = teksturAsap
      ? new THREE.SpriteMaterial({
          map: teksturAsap, color: lapis < 2 ? 0xd8dee4 : 0xb9c2ca,
          transparent: true, opacity: 0, depthWrite: false,
          rotation: a * 1.7
        })
      : new THREE.MeshBasicMaterial({
          color: 0xc3ccd4, transparent: true, opacity: 0, depthWrite: false
        });
    matAsap.userData = { faktorOpacity: [1, 0.78, 0.52, 0.34][lapis] };
    const kepul = teksturAsap
      ? new THREE.Sprite(matAsap)
      : new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 9), matAsap);
    kepul.position.set(Math.sin(a) * jarak, 0.05 + lapis * 0.22, Math.cos(a) * jarak);
    const lebarKepul = 2.1 + lapis * 0.85 + (i % 3) * 0.35;
    kepul.scale.set(lebarKepul, lebarKepul * 0.58, 1);
    kepul.renderOrder = 6;
    asapDarat.add(kepul);
  }
  asapDarat.scale.setScalar(0.001); // opacity sprite juga 0 di awal
  g.add(asapDarat);

  const ledakan = new THREE.Group();
  ledakan.name = 'ledakan';
  ledakan.position.set(0, 1.15, 0);
  pasang(new THREE.SphereGeometry(1.65, 20, 14), bahanLedakan, ledakan, false);
  pasang(new THREE.SphereGeometry(1.05, 18, 12), bahanLedakanInti, ledakan, false);
  ledakan.scale.setScalar(0.001);
  g.add(ledakan);

  g.userData.kendaraan = {
    jenis: 'roket',
    panjang: 3.2, lebar: 3.2, tinggi: 18.0,
    massa: 42000,
    kursiSupir: { x: 0, y: 14.2, z: 0 },
    skalaSupir: 0.60,
    offsetAmbang: 2.6,
    ambangZ: 0,
    apiMesin,
    apiAtas,
    boosterBawah,
    kapsulAtas,
    parasut,
    parasutBooster,
    asapDarat,
    ledakan,
    kakiPendarat,
    bahanBakar: 100,
    throttle: 0,
    fase: 'landasan'
  };
}, { tipe: 'kendaraan' });
