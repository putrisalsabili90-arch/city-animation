// Properti Kendaraan Perahu SAR RIB fungsional ('perahuSar')
// RIB (rigid inflatable boat) BASARNAS siap di air TANPA trailer: lambung rigid
// V-hull + tabung pelampung oranye, konsol kemudi bersetir & kaca, bangku kru,
// mesin tempel besar berbaling-baling berputar, lampu navigasi merah (port/+X)
// & hijau (starboard/-X), strobo biru berkedip, tulisan RESCUE SAR / BASARNAS,
// pelampung cincin, tandu di dek haluan, serta efek wake busa + percikan Points.
// Sumbu: haluan +Z, buritan -Z, keel di y=0, garis air y=0.30 (controller
// menenggelamkan grup sebesar saratAir agar wake tepat di muka air; di etalase
// (y=0.14) perahu tetap tampil utuh, ujung baling-baling masih di atas lantai).
// Kontrak di g.userData.kendaraan + g.userData.perahuSar (lihat akhir file).

tambahProperti('perahuSar', (g, opsi, { THREE, kotak, tabung, bola, kerucut, cincin, kanvas }) => {
  const oranye = opsi.warna || 0xf97316;
  const oranyeTua = 0xc2410c;
  const hitam = 0x181c22;
  const abuGelap = 0x27313c;
  const abu = 0x475569;
  const abuTerang = 0xcbd5e1;
  const putih = 0xf8fafc;
  const perak = 0xd8dee4;
  const kuning = 0xfacc15;
  const merah = 0xdc2626;

  if (g.rotation) g.rotation.order = 'YXZ';
  const bodi = new THREE.Group();
  bodi.name = 'bodi';
  g.add(bodi);

  // Bahan khusus (tidak memakai cache bahan bersama agar emissive/opacity
  // strobo, kaca, dan wake tidak menular ke properti lain).
  const bahanLambung = new THREE.MeshLambertMaterial({ color: abuGelap, side: THREE.DoubleSide });
  const bahanKaca = new THREE.MeshLambertMaterial({
    color: 0xbfe6f5, emissive: 0x0e2432, transparent: true, opacity: 0.26,
    depthWrite: false, side: THREE.DoubleSide
  });
  const bahanNavMerah = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const bahanNavHijau = new THREE.MeshBasicMaterial({ color: 0x22e06c });
  const bahanNavPutih = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const bahanStrobo = new THREE.MeshLambertMaterial({ color: 0x2563eb, emissive: 0x172554 });
  const bahanHaloStrobo = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });

  // ---------------------------------------------------------------------------
  // 1. Lambung rigid V-hull (loft penampang: sheer -> chine -> keel -> chine
  //    -> sheer) meruncing & terangkat di haluan, transom rata di buritan.
  // ---------------------------------------------------------------------------
  const stasiun = [
    // z,     setengahLebar, yKeel, yChine, ySheer
    [-2.35, 0.78, 0.16, 0.34, 0.62],
    [-1.60, 0.86, 0.04, 0.26, 0.60],
    [-0.40, 0.90, 0.02, 0.24, 0.60],
    [0.80, 0.88, 0.04, 0.26, 0.62],
    [1.70, 0.74, 0.16, 0.40, 0.70],
    [2.35, 0.44, 0.38, 0.58, 0.80],
    [2.80, 0.07, 0.66, 0.74, 0.88]
  ];
  const penampang = (s) => {
    const [z, w, yK, yC, yS] = s;
    return [
      [-w, yS, z], [-w * 0.94, yC, z], [-w * 0.46, yK + 0.07, z], [0, yK, z],
      [w * 0.46, yK + 0.07, z], [w * 0.94, yC, z], [w, yS, z]
    ];
  };
  const titikLambung = [];
  const indeksLambung = [];
  stasiun.forEach((s) => penampang(s).forEach((p) => titikLambung.push(p[0], p[1], p[2])));
  const perStasiun = 7;
  for (let r = 0; r < stasiun.length - 1; r++) {
    for (let i = 0; i < perStasiun - 1; i++) {
      const a = r * perStasiun + i;
      const b = a + 1;
      const c = a + perStasiun;
      const d = c + 1;
      indeksLambung.push(a, c, b, b, c, d);
    }
  }
  // Tutup transom buritan (kipas segitiga dari titik keel stasiun pertama).
  for (let i = 0; i < perStasiun - 2; i++) indeksLambung.push(3, i + 1, i);
  const geoLambung = new THREE.BufferGeometry();
  geoLambung.setAttribute('position', new THREE.Float32BufferAttribute(titikLambung, 3));
  geoLambung.setIndex(indeksLambung);
  geoLambung.computeVertexNormals();
  const lambung = new THREE.Mesh(geoLambung, bahanLambung);
  lambung.name = 'lambungRigid';
  bodi.add(lambung);
  // Strip oranye di sisi lambung + garis air putih tipis.
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.03, 0.13, 3.55, oranye, sx * 0.885, 0.50, -0.55);
    kotak(bodi, 0.03, 0.045, 3.55, putih, sx * 0.875, 0.34, -0.55);
  }
  // Papan transom tempat mesin tempel menempel.
  kotak(bodi, 1.30, 0.62, 0.09, abuGelap, 0, 0.52, -2.38);
  kotak(bodi, 1.30, 0.10, 0.10, oranyeTua, 0, 0.80, -2.38);

  // Dek lantai anti-selip + dek haluan terangkat (foredeck) tempat tandu.
  kotak(bodi, 1.52, 0.08, 4.05, 0x334155, 0, 0.42, -0.28);
  kotak(bodi, 1.52, 0.03, 4.05, abu, 0, 0.47, -0.28);
  const dekHaluan = kotak(bodi, 1.18, 0.07, 1.45, abuTerang, 0, 0.72, 2.02);
  dekHaluan.rotation.x = -0.10;
  kotak(bodi, 0.86, 0.16, 0.70, putih, 0, 0.62, 1.62); // loker haluan
  // Cleat & mata tambat haluan.
  kotak(bodi, 0.30, 0.035, 0.14, abuGelap, 0, 0.795, 2.50); // pelat dudukan cleat
  for (const cx of [-0.09, 0.09]) tabung(bodi, 0.022, 0.026, 0.09, 8, perak, cx, 0.85, 2.50); // kaki cleat
  tabung(bodi, 0.024, 0.024, 0.34, 8, perak, 0, 0.90, 2.50).rotation.z = Math.PI / 2; // palang cleat di atas kaki
  kotak(bodi, 0.16, 0.10, 0.035, abuGelap, 0, 0.76, 2.64); // pelat mata tambat haluan
  cincin(bodi, 0.055, 0.016, 6, 12, perak, 0, 0.76, 2.68);

  // ---------------------------------------------------------------------------
  // 2. Tabung pelampung oranye kiri-kanan + haluan melengkung (torus setengah),
  //    cincin segmen, strip benturan hitam, tali pegangan, ujung kerucut buritan.
  // ---------------------------------------------------------------------------
  for (const sx of [-0.84, 0.84]) {
    const pel = tabung(bodi, 0.32, 0.32, 3.85, 16, oranye, sx, 0.66, -0.35);
    pel.rotation.x = Math.PI / 2;
    // Ujung kerucut belakang tabung.
    const ekor = tabung(bodi, 0.10, 0.30, 0.42, 12, oranyeTua, sx, 0.66, -2.48);
    ekor.rotation.x = Math.PI / 2;
    bola(bodi, 0.10, 10, 8, hitam, sx, 0.66, -2.69);
    // Cincin segmen tabung (sambungan kamar udara).
    for (const sz of [-1.95, -1.05, -0.15, 0.75]) {
      cincin(bodi, 0.325, 0.020, 8, 20, oranyeTua, sx, 0.66, sz);
    }
    // Strip pengaman benturan hitam di sisi luar + tali pegangan di atas.
    const strip = tabung(bodi, 0.05, 0.05, 3.65, 8, hitam, sx * 1.31, 0.46, -0.35);
    strip.rotation.x = Math.PI / 2;
    const tali = tabung(bodi, 0.022, 0.022, 3.30, 6, hitam, sx * 0.94, 0.99, -0.35);
    tali.rotation.x = Math.PI / 2;
    for (const sz of [-1.70, -0.85, 0, 0.85]) {
      kotak(bodi, 0.16, 0.035, 0.07, hitam, sx * 0.90, 0.96, sz); // dudukan tali
    }
    // Katup udara kecil di atas tabung.
    tabung(bodi, 0.035, 0.045, 0.06, 8, hitam, sx, 1.00, -1.55);
  }
  const haluan = cincin(bodi, 0.84, 0.32, 12, 22, oranye, 0, 0.66, 1.575, Math.PI);
  haluan.rotation.x = Math.PI / 2;
  // Segmen haluan + strip benturan mengikuti lengkung depan.
  const stripHaluan = cincin(bodi, 1.10, 0.05, 6, 22, hitam, 0, 0.46, 1.575, Math.PI);
  stripHaluan.rotation.x = Math.PI / 2;

  // Tulisan RESCUE SAR decal melengkung menempel permukaan tabung pelampung.
  const buatDecalTabung = (sx) => {
    let bahanDecal = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#c2410c'; ctx.fillRect(0, 0, 512, 96);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 58px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('RESCUE SAR', 256, 50);
        bahanDecal = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide });
      }
    }
    if (!bahanDecal) bahanDecal = new THREE.MeshBasicMaterial({ color: oranyeTua, side: THREE.DoubleSide });
    const nu = 24, nv = 6, titik = [], uv = [], indeks = [];
    for (let j = 0; j <= nv; j++) {
      const a = -0.40 + 0.80 * (j / nv); // sudut mengelilingi tabung
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const z = -0.35 + (sx > 0 ? 1 : -1) * (u - 0.5) * 1.80;
        titik.push(sx * 0.84 + sx * Math.cos(a) * 0.326, 0.66 + Math.sin(a) * 0.326, z);
        uv.push(u, j / nv);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const A = j * (nu + 1) + i, B = A + 1, C = A + nu + 1, D = C + 1;
      indeks.push(A, C, B, B, C, D);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indeks);
    geo.computeVertexNormals();
    const decal = new THREE.Mesh(geo, bahanDecal);
    decal.name = 'decalRescueTabung';
    bodi.add(decal);
  };
  buatDecalTabung(1);
  buatDecalTabung(-1);

  // ---------------------------------------------------------------------------
  // 3. Konsol kemudi tengah: bodi putih, dasbor, kaca depan miring berbingkai,
  //    setir berputar, tuas gas, layar navigasi, tulisan BASARNAS.
  // ---------------------------------------------------------------------------
  const konsol = new THREE.Group();
  konsol.name = 'konsolKemudi';
  konsol.position.set(0, 0, 0.80);
  bodi.add(konsol);
  kotak(konsol, 0.82, 0.84, 0.56, putih, 0, 0.88, 0);
  kotak(konsol, 0.86, 0.10, 0.60, oranye, 0, 0.52, 0); // alas konsol oranye
  const mukaKonsol = kotak(konsol, 0.82, 0.52, 0.08, abuTerang, 0, 1.06, 0.30);
  mukaKonsol.rotation.x = 0.22;
  kotak(konsol, 0.84, 0.09, 0.50, hitam, 0, 1.33, -0.02); // dasbor
  // Kaca depan (windshield) miring + bingkai tiang & palang atas.
  const kaca = kotak(konsol, 0.84, 0.52, 0.018, bahanKaca, 0, 1.62, 0.16);
  kaca.rotation.x = -0.30;
  kaca.userData.kaca = true;
  for (const sx of [-0.43, 0.43]) {
    const tiang = kotak(konsol, 0.045, 0.56, 0.045, hitam, sx, 1.62, 0.16);
    tiang.rotation.x = -0.30;
  }
  const palangKaca = kotak(konsol, 0.90, 0.05, 0.05, hitam, 0, 1.87, 0.08);
  palangKaca.rotation.x = -0.30;
  const palangKacaBawah = kotak(konsol, 0.90, 0.05, 0.05, hitam, 0, 1.38, 0.24); // bingkai bawah windshield
  palangKacaBawah.rotation.x = -0.30;
  // Layar plotter navigasi + radio di dasbor.
  const layar = kotak(konsol, 0.30, 0.22, 0.04, 0x0ea5e9, 0.18, 1.46, -0.10, { emissive: 0x075985 });
  layar.rotation.x = -0.35;
  kotak(konsol, 0.34, 0.26, 0.03, hitam, 0.18, 1.45, -0.065).rotation.x = -0.35;
  kotak(konsol, 0.22, 0.12, 0.16, hitam, -0.24, 1.42, -0.06);
  // Tulisan BASARNAS di muka konsol + sisi konsol.
  kanvas(konsol, 0.72, 0.20, '#f8fafc', (ctx, cw, ch) => {
    ctx.fillStyle = '#c2410c';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BASARNAS', cw / 2, ch / 2 + 2);
  }, 0, 0.96, 0.365, [320, 88]);
  for (const sx of [-1, 1]) {
    const sisi = kanvas(konsol, 0.48, 0.16, '#f97316', (ctx, cw, ch) => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SAR', cw / 2, ch / 2 + 2);
    }, sx * 0.415, 1.02, 0, [192, 64]);
    sisi.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  // Setir di sisi starboard (-X): kolom miring + roda setir berputar (grup setir).
  const kolom = tabung(konsol, 0.032, 0.032, 0.34, 8, hitam, -0.22, 1.24, -0.34);
  kolom.rotation.x = 0.85;
  const setir = new THREE.Group();
  setir.name = 'setir';
  setir.position.set(-0.22, 1.42, -0.50);
  setir.rotation.x = 0.55;
  konsol.add(setir);
  const rodaSetir = new THREE.Group();
  rodaSetir.name = 'rodaSetir';
  setir.add(rodaSetir);
  cincin(rodaSetir, 0.23, 0.028, 8, 22, hitam, 0, 0, 0);
  kotak(rodaSetir, 0.44, 0.04, 0.03, perak, 0, 0, 0);
  kotak(rodaSetir, 0.035, 0.20, 0.03, abu, 0, -0.10, 0);
  tabung(rodaSetir, 0.055, 0.055, 0.07, 10, hitam, 0, 0, 0).rotation.x = Math.PI / 2;
  bola(rodaSetir, 0.05, 10, 8, oranye, 0, 0, 0.045);
  // Tuas gas (throttle) di sisi kanan konsol dekat juru mudi.
  kotak(konsol, 0.08, 0.16, 0.24, hitam, -0.46, 1.10, -0.18);
  const tuasGas = new THREE.Group();
  tuasGas.position.set(-0.46, 1.18, -0.18);
  konsol.add(tuasGas);
  kotak(tuasGas, 0.035, 0.24, 0.045, perak, 0, 0.11, 0);
  bola(tuasGas, 0.045, 10, 8, merah, 0, 0.25, 0);

  // Lampu navigasi di sisi konsol: merah port (+X), hijau starboard (-X).
  const buatLampuNav = (sx, bahan) => {
    kotak(konsol, 0.07, 0.13, 0.16, hitam, sx * 0.44, 1.28, 0.24);
    const lampu = bola(konsol, 0.052, 10, 8, bahan, sx * 0.48, 1.28, 0.28);
    lampu.scale.set(0.8, 1, 1.15);
    return lampu;
  };
  const lampuNavMerah = buatLampuNav(1, bahanNavMerah);
  const lampuNavHijau = buatLampuNav(-1, bahanNavHijau);

  // ---------------------------------------------------------------------------
  // 4. Bangku kru: bangku juru mudi ganda di belakang konsol + bangku buritan
  //    di atas boks penyimpanan, bantalan oranye-hitam.
  // ---------------------------------------------------------------------------
  const buatBangku = (z, lebar) => {
    const bangku = new THREE.Group();
    bangku.position.set(0, 0, z);
    bodi.add(bangku);
    kotak(bangku, lebar, 0.30, 0.46, putih, 0, 0.61, 0); // boks alas bangku
    kotak(bangku, lebar + 0.04, 0.11, 0.50, hitam, 0, 0.80, 0); // bantalan duduk
    kotak(bangku, lebar + 0.04, 0.05, 0.50, oranye, 0, 0.86, 0);
    const sandaran = kotak(bangku, lebar + 0.04, 0.46, 0.10, hitam, 0, 1.08, -0.27);
    sandaran.rotation.x = 0.10;
    kotak(bangku, lebar + 0.04, 0.10, 0.11, oranye, 0, 1.28, -0.30);
    for (const sx of [-1, 1]) {
      tabung(bangku, 0.025, 0.025, 0.34, 8, perak, sx * (lebar / 2 - 0.03), 0.95, -0.24);
    }
    return bangku;
  };
  const bangkuKemudi = buatBangku(0.12, 1.24);
  const bangkuBuritan = buatBangku(-1.28, 1.30);
  // Pegangan tangan stainless di belakang bangku kemudi.
  const pegangan = tabung(bodi, 0.024, 0.024, 1.16, 8, perak, 0, 1.34, -0.24);
  pegangan.rotation.z = Math.PI / 2;

  // ---------------------------------------------------------------------------
  // 5. Tiang lengkung (A-frame/arch) di antara bangku: strobo biru di puncak,
  //    lampu putih tiang, lampu sorot, antena, kubah GPS, pelampung cincin.
  // ---------------------------------------------------------------------------
  const arch = new THREE.Group();
  arch.name = 'tiangArch';
  arch.position.set(0, 0, -0.58);
  bodi.add(arch);
  for (const sx of [-0.74, 0.74]) {
    const tiang = tabung(arch, 0.038, 0.045, 1.42, 10, abuGelap, sx, 1.20, 0);
    tiang.rotation.z = sx > 0 ? 0.10 : -0.10;
    kotak(arch, 0.16, 0.08, 0.22, hitam, sx * 1.02, 0.52, 0); // kaki tiang
  }
  const palangArch = tabung(arch, 0.038, 0.038, 1.34, 10, abuGelap, 0, 1.90, 0);
  palangArch.rotation.z = Math.PI / 2;
  // Strobo biru di puncak arch + halo cahaya berkedip.
  kotak(arch, 0.20, 0.06, 0.20, hitam, 0, 1.96, 0);
  const strobo = tabung(arch, 0.075, 0.09, 0.15, 12, bahanStrobo, 0, 2.06, 0);
  strobo.name = 'stroboBiru';
  bola(arch, 0.075, 12, 8, bahanStrobo, 0, 2.14, 0).scale.set(1, 0.55, 1);
  const haloStrobo = bola(arch, 0.30, 14, 10, bahanHaloStrobo, 0, 2.08, 0);
  haloStrobo.userData.kaca = true;
  // Lampu putih tiang (masthead) + lampu sorot depan + klakson.
  kotak(arch, 0.14, 0.05, 0.14, hitam, 0.34, 1.925, 0); // dudukan lampu tiang
  tabung(arch, 0.068, 0.078, 0.11, 12, hitam, 0.34, 1.99, 0); // rumah lampu tiang
  bola(arch, 0.052, 12, 8, bahanNavPutih, 0.34, 2.055, 0).scale.set(1, 0.8, 1); // lensa lampu
  const sangkarLampu = cincin(arch, 0.072, 0.012, 6, 14, hitam, 0.34, 2.05, 0);
  sangkarLampu.rotation.x = Math.PI / 2;
  tabung(arch, 0.012, 0.012, 0.07, 6, hitam, 0.34, 2.10, 0); // tiang tutup lampu
  const sorot = kotak(arch, 0.22, 0.16, 0.14, hitam, -0.34, 1.86, 0.05);
  sorot.rotation.x = 0.25;
  kotak(arch, 0.17, 0.11, 0.03, 0xfef08a, -0.34, 1.84, 0.13, { emissive: 0x854d0e }).rotation.x = 0.25;
  kerucut(arch, 0.055, 0.16, 10, putih, 0.55, 1.88, 0.04).rotation.x = Math.PI / 2;
  // Antena cambuk + kubah GPS.
  const antena = tabung(arch, 0.006, 0.014, 0.85, 6, hitam, -0.62, 2.28, -0.04);
  antena.rotation.z = 0.06;
  bola(arch, 0.085, 12, 8, putih, 0.60, 1.97, -0.02).scale.set(1, 0.72, 1);

  // Pelampung cincin oranye-putih tergantung di tiang arch sisi port (+X).
  const pelampungCincin = new THREE.Group();
  pelampungCincin.name = 'pelampungCincin';
  pelampungCincin.position.set(0.92, 1.44, -0.58); // di luar bangku, tergantung di tiang arch
  pelampungCincin.rotation.y = Math.PI / 2;
  bodi.add(pelampungCincin);
  cincin(pelampungCincin, 0.23, 0.068, 10, 22, putih, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const taliSeg = kotak(pelampungCincin, 0.15, 0.15, 0.145, oranye,
      Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0);
    taliSeg.rotation.z = a;
  }

  kotak(bodi, 0.34, 0.05, 0.06, hitam, 0.80, 1.70, -0.58); // strap pelampung ke tiang arch
  tabung(bodi, 0.02, 0.02, 0.16, 6, hitam, 0.92, 1.66, -0.58);

  // ---------------------------------------------------------------------------
  // 6. Tandu penyelamatan di dek haluan: papan oranye, rel stainless, tali
  //    pengikat hitam, bantal kepala, kaki lipat.
  // ---------------------------------------------------------------------------
  const tandu = new THREE.Group();
  tandu.name = 'tanduDek';
  tandu.position.set(0, 0.80, 1.85);
  tandu.rotation.x = -0.10;
  bodi.add(tandu);
  kotak(tandu, 0.56, 0.07, 1.55, oranye, 0, 0.10, 0);
  kotak(tandu, 0.48, 0.04, 1.40, oranyeTua, 0, 0.15, 0);
  kotak(tandu, 0.38, 0.09, 0.34, putih, 0, 0.19, 0.52); // bantal kepala
  for (const sx of [-0.32, 0.32]) {
    const rel = tabung(tandu, 0.028, 0.028, 1.78, 8, perak, sx, 0.10, 0);
    rel.rotation.x = Math.PI / 2;
  }
  for (const sz of [-0.52, 0, 0.52]) {
    kotak(tandu, 0.62, 0.035, 0.13, hitam, 0, 0.19, sz); // tali pengikat
  }
  for (const [kx, kz] of [[-0.24, 0.62], [0.24, 0.62], [-0.24, -0.62], [0.24, -0.62]]) {
    kotak(tandu, 0.05, 0.14, 0.05, abu, kx, 0.0, kz);
  }

  // Perlengkapan dek: tabung pemadam, tas lempar (throw bag), dayung, peti SAR.
  const apar = tabung(bodi, 0.07, 0.07, 0.34, 10, merah, 0.58, 0.66, 0.42);
  tabung(bodi, 0.02, 0.02, 0.10, 6, hitam, 0.58, 0.88, 0.42);
  bola(bodi, 0.13, 10, 8, kuning, -0.52, 0.60, 1.30).scale.set(1, 0.85, 1.25);
  const dayung = new THREE.Group();
  dayung.position.set(0.58, 0.58, -0.95);
  dayung.rotation.y = 0.04;
  bodi.add(dayung);
  tabung(dayung, 0.022, 0.022, 1.35, 8, 0x92400e, 0, 0, 0).rotation.x = Math.PI / 2;
  kotak(dayung, 0.15, 0.025, 0.42, kuning, 0, 0, 0.85);
  kotak(bodi, 0.72, 0.34, 0.46, oranyeTua, 0, 0.64, -1.95); // peti peralatan buritan
  kotak(bodi, 0.76, 0.07, 0.50, hitam, 0, 0.84, -1.95);
  kanvas(bodi, 0.60, 0.18, '#9a3412', (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BASARNAS', cw / 2, ch / 2 + 2);
  }, 0, 0.64, -2.185, [288, 80]).rotation.y = Math.PI;

  // ---------------------------------------------------------------------------
  // 7. Mesin tempel besar di transom (grup mesinTempel dapat dibelokkan untuk
  //    kemudi): cowling hitam-oranye, poros, sirip, baling-baling 3 bilah
  //    dalam grup balingBaling yang diputar controller / putarBalingBaling().
  // ---------------------------------------------------------------------------
  const mesinTempel = new THREE.Group();
  mesinTempel.name = 'mesinTempel';
  mesinTempel.position.set(0, 0.88, -2.42);
  bodi.add(mesinTempel);
  kotak(mesinTempel, 0.34, 0.34, 0.16, abuGelap, 0, -0.02, 0.05); // bracket klem menempel transom
  for (const sx of [-0.11, 0.11]) { // baut klem transom
    tabung(mesinTempel, 0.028, 0.028, 0.16, 8, perak, sx, 0.06, 0.10).rotation.x = Math.PI / 2;
    bola(mesinTempel, 0.045, 8, 6, hitam, sx, 0.06, 0.19);
  }
  tabung(mesinTempel, 0.045, 0.045, 0.44, 10, abu, 0, 0.10, 0.02).rotation.z = Math.PI / 2; // pipa tilt
  kotak(mesinTempel, 0.09, 0.07, 0.52, abuGelap, 0, 0.02, 0.28); // lengan kemudi ke depan transom
  kotak(mesinTempel, 0.54, 0.66, 0.62, hitam, 0, 0.34, -0.28); // cowling utama
  bola(mesinTempel, 0.30, 14, 10, hitam, 0, 0.67, -0.28).scale.set(0.92, 0.55, 1.05);
  kotak(mesinTempel, 0.56, 0.13, 0.64, oranye, 0, 0.40, -0.28); // strip oranye cowling
  kotak(mesinTempel, 0.40, 0.10, 0.05, abuGelap, 0, 0.58, 0.04); // ventilasi depan
  for (const sx of [-1, 1]) {
    const label = kanvas(mesinTempel, 0.44, 0.18, '#181c22', (ctx, cw, ch) => {
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SAR 150', cw / 2, ch / 2 + 2);
    }, sx * 0.275, 0.52, -0.28, [256, 96]);
    label.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  kotak(mesinTempel, 0.20, 0.22, 0.34, abuGelap, 0, -0.08, -0.24); // pan mesin
  kotak(mesinTempel, 0.15, 0.66, 0.24, abu, 0, -0.48, -0.26); // rumah poros vertikal
  bola(mesinTempel, 0.115, 12, 8, abuGelap, 0, -0.66, -0.36).scale.set(0.62, 0.62, 2.1); // gearcase torpedo ke hub baling
  const sirip = kotak(mesinTempel, 0.035, 0.30, 0.42, abuGelap, 0, -0.78, -0.30);
  sirip.rotation.x = 0.18; // skeg/sirip bawah
  kotak(mesinTempel, 0.30, 0.035, 0.40, abuGelap, 0, -0.52, -0.28); // pelat anti-kavitasi
  // Baling-baling: poros sumbu Z, hub kerucut, 3 bilah miring (pitch).
  const balingBaling = new THREE.Group();
  balingBaling.name = 'balingBaling';
  balingBaling.position.set(0, -0.66, -0.52);
  mesinTempel.add(balingBaling);
  tabung(balingBaling, 0.045, 0.045, 0.20, 10, perak, 0, 0, 0.04).rotation.x = Math.PI / 2;
  kerucut(balingBaling, 0.055, 0.16, 10, abuGelap, 0, 0, -0.10).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const bilah = new THREE.Group();
    bilah.rotation.z = (i / 3) * Math.PI * 2;
    balingBaling.add(bilah);
    const daunBilah = kotak(bilah, 0.13, 0.27, 0.025, 0x9aa6b2, 0.035, 0.175, 0);
    daunBilah.rotation.y = 0.55;
    daunBilah.rotation.z = -0.18;
  }

  // ---------------------------------------------------------------------------
  // 8. Efek wake di buritan (grup wake/efekWake, anak g agar tetap rata di air
  //    saat bodi mengangguk): bidang busa transparan bentuk V + percikan
  //    partikel Points. aturWake(kecepatan) mengatur opacity & skala.
  // ---------------------------------------------------------------------------
  const wake = new THREE.Group();
  wake.name = 'wake';
  wake.position.set(0, 0.30, 0);
  g.add(wake);
  const daftarBusa = [];
  const buatBusa = (lebar, panjang, x, z, putarY, faktor) => {
    const bahan = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide
    });
    const bidang = new THREE.Mesh(new THREE.PlaneGeometry(lebar, panjang), bahan);
    bidang.rotation.x = -Math.PI / 2;
    const wadah = new THREE.Group();
    wadah.position.set(x, 0, z);
    wadah.rotation.y = putarY;
    bidang.position.set(0, 0, -panjang / 2);
    wadah.add(bidang);
    wake.add(wadah);
    daftarBusa.push({ bahan, faktor });
    return bidang;
  };
  buatBusa(1.05, 3.60, 0, -2.55, 0, 0.55); // busa tengah di belakang buritan
  buatBusa(0.55, 3.10, 0, -2.55, 0, 0.38); // inti busa lebih pekat
  buatBusa(0.30, 4.10, -0.55, -2.45, 0.30, 0.42); // lengan V kiri
  buatBusa(0.30, 4.10, 0.55, -2.45, -0.30, 0.42); // lengan V kanan
  buatBusa(1.55, 0.85, 0, -2.35, 0, 0.65); // busa cucian prop (prop wash)

  // Percikan air: Points deterministik menyembur ke belakang dari buritan/prop.
  const JUMLAH_PERCIKAN = 150;
  const posisiPercikan = new Float32Array(JUMLAH_PERCIKAN * 3);
  for (let i = 0; i < JUMLAH_PERCIKAN; i++) {
    const a = Math.sin(i * 127.1) * 43758.5453;
    const b = Math.sin(i * 311.7) * 12543.1234;
    const c = Math.sin(i * 74.7) * 9876.5432;
    const r1 = a - Math.floor(a);
    const r2 = b - Math.floor(b);
    const r3 = c - Math.floor(c);
    const jauh = r1 * 2.9;
    posisiPercikan[i * 3] = (r2 - 0.5) * (0.35 + jauh * 0.55);
    posisiPercikan[i * 3 + 1] = 0.03 + r3 * 0.42 * (1 - jauh / 3.4);
    posisiPercikan[i * 3 + 2] = -2.70 - jauh;
  }
  const geoPercikan = new THREE.BufferGeometry();
  geoPercikan.setAttribute('position', new THREE.Float32BufferAttribute(posisiPercikan, 3));
  const bahanPercikan = (typeof THREE.PointsMaterial === 'function')
    ? new THREE.PointsMaterial({
      color: 0xffffff, size: 0.09, transparent: true, opacity: 0, depthWrite: false
    })
    : new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const percikan = (typeof THREE.Points === 'function')
    ? new THREE.Points(geoPercikan, bahanPercikan)
    : new THREE.Mesh(geoPercikan, bahanPercikan);
  percikan.name = 'percikanWake';
  wake.add(percikan);
  wake.visible = false;

  // Bayangan: bodi menerima/melempar bayangan, kaca & wake tidak.
  const aturBayangan = (obj) => {
    if (!obj) return;
    if (obj.isMesh && !obj.userData.kaca) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
    if (Array.isArray(obj.children)) obj.children.forEach(aturBayangan);
  };
  aturBayangan(bodi);
  haloStrobo.castShadow = false;
  haloStrobo.receiveShadow = false;

  // ---------------------------------------------------------------------------
  // 9. Fungsi fungsional: strobo, wake, baling-baling, kemudi.
  // ---------------------------------------------------------------------------
  let stroboAktif = false;
  function aturStrobo(aktif) {
    stroboAktif = !!aktif;
    if (!stroboAktif) perbaruiStrobo(0);
  }
  function perbaruiStrobo(waktu = 0) {
    // Pola kedip ganda biru khas strobo SAR: dua kilat pendek per detik.
    const fase = ((waktu || 0) % 1 + 1) % 1;
    const nyala = stroboAktif && (fase < 0.07 || (fase > 0.16 && fase < 0.23));
    if (bahanStrobo.emissive && typeof bahanStrobo.emissive.setHex === 'function') {
      bahanStrobo.emissive.setHex(nyala ? 0x38bdf8 : 0x172554);
    }
    bahanHaloStrobo.opacity = nyala ? 0.55 : 0;
    haloStrobo.scale.setScalar(nyala ? 1.35 : 0.7);
    return nyala;
  }

  let kecepatanWake = 0;
  function aturWake(kecepatan = 0) {
    const kec = Math.abs(Number(kecepatan) || 0);
    kecepatanWake = kec;
    const f = Math.max(0, Math.min(1, kec / 12));
    wake.visible = f > 0.015;
    wake.scale.set(0.75 + f * 0.55, 1, 0.55 + f * 1.05);
    for (const busa of daftarBusa) busa.bahan.opacity = busa.faktor * f;
    bahanPercikan.opacity = 0.80 * f;
    if ('size' in bahanPercikan) bahanPercikan.size = 0.06 + f * 0.07;
    percikan.position.y = f * 0.10;
    return f;
  }
  function putarBalingBaling(dt = 0, kecepatan = kecepatanWake) {
    const putaran = (Number(dt) || 0) * (2.5 + Math.abs(Number(kecepatan) || 0) * 2.4);
    balingBaling.rotation.z -= putaran;
    return balingBaling.rotation.z;
  }
  let waktuWake = 0;
  function perbaruiWake(dt = 0) {
    const langkah = Math.max(0, Math.min(0.1, Number(dt) || 0));
    waktuWake += langkah;
    if (kecepatanWake > 0.05) {
      putarBalingBaling(langkah, kecepatanWake);
      const denyut = 0.92 + Math.sin(waktuWake * 9) * 0.08;
      const f = Math.max(0, Math.min(1, kecepatanWake / 12));
      for (const busa of daftarBusa) busa.bahan.opacity = busa.faktor * f * denyut;
      percikan.position.y = f * 0.10 + Math.sin(waktuWake * 13) * 0.03 * f;
    }
  }
  function aturKemudi(sudut = 0) {
    const s = Math.max(-1, Math.min(1, Number(sudut) || 0));
    rodaSetir.rotation.z = -s * 2.1;
    mesinTempel.rotation.y = s * 0.42;
    tuasGas.rotation.x = -Math.min(1, kecepatanWake / 12) * 0.55;
    return s;
  }
  aturWake(0);
  perbaruiStrobo(0);

  // ---------------------------------------------------------------------------
  // 10. Kontrak kendaraan.
  // ---------------------------------------------------------------------------
  const dimensi = { lebar: 2.39, panjang: 5.86, tinggi: 2.71 }; // tinggi termasuk antena cambuk
  const kursiSupir = { x: -0.32, y: 0.50, z: 0.12 };
  const kursiKru = [
    { x: 0.34, y: 0.50, z: 0.12 },
    { x: -0.38, y: 0.50, z: -1.28 },
    { x: 0.38, y: 0.50, z: -1.28 }
  ];
  const titikMasuk = { x: 1.58, y: 0, z: 0.12 };

  const ref = {
    bodi,
    lambung,
    konsol,
    setir,
    stir: setir,
    rodaSetir,
    tuasGas,
    bangkuKemudi,
    bangkuBuritan,
    arch,
    mesinTempel,
    balingBaling,
    wake,
    efekWake: wake,
    percikan,
    tandu,
    pelampungCincin,
    lampuNavigasi: { merah: lampuNavMerah, hijau: lampuNavHijau },
    strobo,
    aturStrobo,
    perbaruiStrobo,
    isStroboAktif: () => stroboAktif,
    aturWake,
    perbaruiWake,
    putarBalingBaling,
    aturKemudi
  };
  g.userData.perahuSar = ref;
  g.userData.kendaraan = Object.assign({
    jenis: 'perahu',
    subJenis: 'sar',
    nama: 'Perahu SAR',
    lebar: dimensi.lebar,
    panjang: dimensi.panjang,
    tinggi: dimensi.tinggi,
    dimensi,
    massa: 1450,
    kursiSupir,
    kursiKru,
    titikMasuk,
    skalaSupir: typeof ATURAN_PROPORSI !== 'undefined' ? ATURAN_PROPORSI.skalaKarakterPeta : 0.72,
    kecepatan: 0,
    kecepatanMaks: 14,
    sudutStir: 0,
    garisAir: 0.30,
    saratAir: 0.30
  }, ref);
}, { tipe: 'kendaraan' });
