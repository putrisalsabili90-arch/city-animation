// Properti Mobil Ambulan Khusus Jenazah (properti/kendaraan/mobil_jenazah.js)
// Bodi van/MPV elegan melengkung (ExtrudeGeometry profil aerodinamis dengan kap mesin landai,
// kaca depan miring, lengkung atap halus, spatbor roda, lis krom samping, gril modern, spion,
// gagang pintu, tirai dalam), lis hijau tua islami & tulisan "MOBIL JENAZAH",
// lampu rotator kuning/hijau berkedip, pintu belakang ganda berengsel + rel keranda dalam,
// serta 4 roda berputar (userData.jenazah).

tambahProperti('mobilJenazah', (g, opsi, { THREE, benda, bahan, kotak, tabung, cincin, kanvas }) => {
  const hitam = opsi.warna || 0x1e242e;
  const abuTua = 0x2d3542;
  const perak = 0xdbe4ee;
  const hijau = 0x15803d;
  const emas = 0xeab308;
  const kacaOpt = { opacity: 0.42, depthWrite: false, side: THREE.DoubleSide };

  g.userData.tipe = 'kendaraan';
  const bodi = new THREE.Group();
  g.add(bodi);

  // Helper profil bodi melengkung halus via ExtrudeGeometry (berbasis koordinat samping Z->X, Y->Y)
  const buatProfil = (titik, lebar, hex, bevel = 0.08) => {
    if (typeof THREE.Shape !== 'function' || typeof THREE.ExtrudeGeometry !== 'function') {
      return null;
    }
    const sh = new THREE.Shape();
    sh.moveTo(titik[0][0], titik[0][1]);
    for (let i = 1; i < titik.length; i++) sh.lineTo(titik[i][0], titik[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: lebar,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3
    });
    geo.translate(0, 0, -lebar * 0.5);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    const m = typeof THREE.MeshStandardMaterial === 'function'
      ? new THREE.MeshStandardMaterial({ color: hex, roughness: 0.24, metalness: 0.30, envMapIntensity: 0.95 })
      : bahan(hex);
    m.userData = { jenisPBR: 'cat_mobil' };
    return benda(bodi, geo, m, 0, 0, 0);
  };

  // 1. Sasis, bumper depan-belakang membulat krom, skirt samping, & gril horizontal modern
  kotak(bodi, 2.08, 0.16, 5.66, 0x1e2530, 0, 0.36, 0);
  for (const bz of [2.88, -2.86]) {
    kotak(bodi, 2.18, 0.24, 0.24, perak, 0, 0.44, bz);
    for (const sx of [-1.06, 1.06]) {
      const ujung = tabung(bodi, 0.12, 0.12, 0.24, 10, perak, sx, 0.44, bz + (bz > 0 ? -0.06 : 0.06));
      if (ujung) ujung.userData = { jenisPBR: 'logam' };
    }
  }
  // Gril depan krom berlapis
  kotak(bodi, 1.32, 0.34, 0.08, 0x151921, 0, 0.72, 2.95);
  for (const gy of [0.62, 0.72, 0.82]) {
    kotak(bodi, 1.24, 0.028, 0.10, perak, 0, gy, 2.96);
  }
  // Ornamen lengkung duka di gril: busur hijau-emas khas mobil jenazah masjid,
  // bukan slat ventilasi generik — penanda khidmat dari depan.
  const lengkungGrilDuka = cincin(bodi, 0.30, 0.035, 8, 20, hijau, 0, 0.72, 2.99, Math.PI);
  lengkungGrilDuka.name = 'lengkungGrilDuka';
  kotak(bodi, 0.05, 0.20, 0.04, emas, 0, 0.82, 3.00);

  // 2. Bodi bawah van aerodinamis & kap mesin miring (ExtrudeGeometry melengkung halus!)
  const bodiBawah = buatProfil([
    [-2.78, 0.44], [2.78, 0.44], [2.90, 0.58], [2.88, 0.96],
    [2.64, 1.14], [1.62, 1.28], [1.46, 1.28], [-2.76, 1.28], [-2.82, 1.10]
  ], 2.08, hitam, 0.08);
  if (!bodiBawah) {
    kotak(bodi, 2.22, 0.78, 5.66, hitam, 0, 0.86, 0);
  }

  // Mahkota atap melengkung aerodinamis + railing krom atap
  const atapVan = buatProfil([
    [-2.74, 2.18], [1.14, 2.18], [1.26, 2.28], [0.96, 2.38],
    [-2.54, 2.38], [-2.78, 2.28]
  ], 2.06, hitam, 0.08);
  if (!atapVan) {
    kotak(bodi, 2.20, 0.22, 4.02, hitam, 0, 2.28, -0.78);
  }
  for (const sx of [-0.90, 0.90]) {
    const rel = tabung(bodi, 0.026, 0.026, 3.30, 8, perak, sx, 2.48, -0.92);
    if (rel.rotation) rel.rotation.x = Math.PI / 2;
    for (const rz of [0.55, -0.92, -2.40]) {
      kotak(bodi, 0.04, 0.10, 0.08, abuTua, sx, 2.42, rz);
    }
  }

  // Plakat MOBIL JENAZAH rapi di atas gril depan + lampu utama LED membulat + foglamp & hazard
  kanvas(bodi, 1.46, 0.30, '#14532d', (ctx, cw, ch) => {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, cw, 7);
    ctx.fillRect(0, ch - 7, cw, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MOBIL JENAZAH', cw / 2, ch * 0.52);
  }, 0, 1.00, 2.98, [280, 60]);

  const lampuHazard = [];
  for (const sx of [-0.82, 0.82]) {
    // Lampu utama berbingkai krom
    kotak(bodi, 0.38, 0.20, 0.09, perak, sx, 0.84, 2.92);
    kotak(bodi, 0.32, 0.14, 0.10, 0xfef9c3, sx, 0.84, 2.93, { emissive: 0x5c5326 });
    lampuHazard.push(kotak(bodi, 0.28, 0.06, 0.10, 0xf59e0b, sx, 0.69, 2.93));
    lampuHazard.push(kotak(bodi, 0.14, 0.44, 0.08, 0xdc2626, sx * 1.18, 0.96, -2.86, { emissive: 0x450a0a }));
    lampuHazard.push(kotak(bodi, 0.14, 0.14, 0.09, 0xf59e0b, sx * 1.18, 1.12, -2.86));
    // Spion samping + tangkai
    kotak(bodi, 0.14, 0.05, 0.06, abuTua, sx * 1.38, 1.38, 1.24);
    kotak(bodi, 0.18, 0.14, 0.10, hitam, sx * 1.48, 1.42, 1.20);
    // Gagang pintu depan & samping krom
    kotak(bodi, 0.06, 0.05, 0.18, perak, sx * 1.37, 1.12, 0.56);
    kotak(bodi, 0.06, 0.05, 0.18, perak, sx * 1.37, 1.12, -0.34);
  }

  // 3. Pilar kabin miring, kaca depan landai, dasbor, & lengkung spatbor roda
  const kacaDepan = kotak(bodi, 1.98, 1.04, 0.04, 0x334155, 0, 1.76, 1.42, kacaOpt);
  if (kacaDepan.rotation) kacaDepan.rotation.x = -0.34;
  kotak(bodi, 2.02, 0.30, 0.44, abuTua, 0, 1.22, 1.34); // dasbor
  for (const sx of [-1.04, 1.04]) {
    const pilarA = kotak(bodi, 0.11, 1.12, 0.12, hitam, sx, 1.74, 1.38);
    if (pilarA.rotation) pilarA.rotation.x = -0.34;
    kotak(bodi, 0.11, 0.96, 0.14, hitam, sx, 1.74, 0.34);  // pilar B
    kotak(bodi, 0.11, 0.96, 0.14, hitam, sx, 1.74, -1.24); // pilar C
    kotak(bodi, 0.12, 0.96, 0.16, hitam, sx, 1.74, -2.74); // pilar D
    // Jendela kabin depan & jendela belakang berbingkai krom + tirai krem-hijau tipis di dalam
    kotak(bodi, 0.04, 0.78, 0.92, 0x475569, sx, 1.72, 0.84, kacaOpt);
    kotak(bodi, 0.04, 0.82, 2.94, 0x334155, sx, 1.72, -1.20, kacaOpt);
    kotak(bodi, 0.06, 0.04, 3.96, perak, sx * 1.06, 1.28, -0.70); // lis krom bawah kaca
    kotak(bodi, 0.06, 0.04, 3.90, perak, sx * 1.06, 2.16, -0.74); // lis krom atas kaca
    // Tirai lipit kabin jenazah: lipatan vertikal rapat krem-hijau untuk
    // privasi jenazah, diikat tali rumbai emas di pilar C — bukan panel polos.
    const tiraiLipitJenazah = new THREE.Group();
    tiraiLipitJenazah.name = 'tiraiLipitJenazah';
    bodi.add(tiraiLipitJenazah);
    for (let i = 0; i < 18; i++) {
      const tz = -2.58 + i * 0.155;
      kotak(tiraiLipitJenazah, 0.025, 0.76, 0.085, i % 2 ? 0xd6d3c4 : 0xb7c9b2, sx * 0.95, 1.70, tz);
    }
    const ikatTirai = cincin(tiraiLipitJenazah, 0.09, 0.018, 6, 12, emas, sx * 0.96, 1.58, -1.24);
    if (ikatTirai.rotation) ikatTirai.rotation.y = Math.PI / 2;
    // Lis hijau tua islami + strip emas sepanjang bodi samping
    kotak(bodi, 0.04, 0.16, 5.44, hijau, sx * 1.12, 0.86, 0.02);
    kotak(bodi, 0.05, 0.035, 5.46, emas, sx * 1.125, 0.95, 0.02);
    // Lengkungan fender/spatbor roda membulat
    for (const fz of [1.78, -1.72]) {
      const arch = cincin(bodi, 0.46, 0.055, 8, 16, abuTua, sx * 1.04, 0.44, fz, Math.PI);
      if (arch.rotation) arch.rotation.y = Math.PI / 2;
    }
    // Papan samping elegan
    const pl = kanvas(bodi, 2.24, 0.30, '#14532d', (ctx, cw, ch) => {
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, cw, 5);
      ctx.fillRect(0, ch - 5, cw, 5);
      ctx.fillStyle = '#fef9c3';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AMBULANS JENAZAH', cw / 2, ch * 0.52);
    }, sx * 1.14, 1.09, -1.16, [320, 56]);
    if (pl.rotation) pl.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  // Asimetri fungsi duka: sisi +X kompartemen perlengkapan (kain kafan,
  // payung duka, bunga tabur) berlabel; sisi -X papan pengumuman duka
  // keluarga yang bisa diganti tiap layanan. Bukan panel inset seragam.
  const kompartemenDuka = new THREE.Group();
  kompartemenDuka.name = 'kompartemenPerlengkapanDuka';
  bodi.add(kompartemenDuka);
  kotak(kompartemenDuka, 0.05, 0.34, 1.70, 0x14532d, 1.13, 0.62, -0.55);
  kotak(kompartemenDuka, 0.06, 0.05, 0.30, perak, 1.15, 0.62, -0.55);
  const labelDuka = kanvas(kompartemenDuka, 1.50, 0.20, '#14532d', (ctx, cw, ch) => {
    ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PERLENGKAPAN DUKA', cw / 2, ch / 2);
  }, 1.17, 0.62, -0.55, [300, 44]);
  if (labelDuka.rotation) labelDuka.rotation.y = Math.PI / 2;
  const papanPengumumanDuka = new THREE.Group();
  papanPengumumanDuka.name = 'papanPengumumanDuka';
  bodi.add(papanPengumumanDuka);
  kotak(papanPengumumanDuka, 0.05, 0.42, 1.30, 0xf8fafc, -1.13, 0.66, -0.55);
  kotak(papanPengumumanDuka, 0.06, 0.05, 1.34, hijau, -1.14, 0.89, -0.55);
  const teksDuka = kanvas(papanPengumumanDuka, 1.16, 0.32, '#f8fafc', (ctx, cw, ch) => {
    ctx.fillStyle = '#14532d'; ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LAYANAN DUKA 24 JAM', cw / 2, ch / 2);
  }, -1.17, 0.66, -0.55, [300, 64]);
  if (teksDuka.rotation) teksDuka.rotation.y = -Math.PI / 2;

  // 4. Interior kabin belakang (lantai perak + rel luncur keranda + sekat supir)
  kotak(bodi, 2.04, 0.10, 3.06, perak, 0, 0.50, -1.24);
  for (const rx of [-0.42, 0.42]) {
    kotak(bodi, 0.08, 0.06, 2.82, 0x94a3b8, rx, 0.57, -1.22);
  }
  // Roller luncur keranda + penahan ujung + tali pengikat: keranda
  // digeser masuk dari pintu belakang tanpa diangkat penuh.
  const relKerandaJenazah = new THREE.Group();
  relKerandaJenazah.name = 'relKerandaJenazah';
  bodi.add(relKerandaJenazah);
  for (let i = 0; i < 7; i++) {
    const rol = tabung(relKerandaJenazah, 0.045, 0.045, 0.92, 10, perak, 0, 0.60, -2.45 + i * 0.40);
    if (rol.rotation) rol.rotation.z = Math.PI / 2;
  }
  kotak(relKerandaJenazah, 0.96, 0.16, 0.06, hijau, 0, 0.68, 0.08);
  for (const tz of [-2.10, -0.70]) kotak(relKerandaJenazah, 1.00, 0.03, 0.09, 0x7c2d12, 0, 0.66, tz);
  // Kursi lipat pengurus jenazah di samping keranda + sekat supir berjendela geser
  const kursiPengurusJenazah = new THREE.Group();
  kursiPengurusJenazah.name = 'kursiPengurusJenazah';
  bodi.add(kursiPengurusJenazah);
  kotak(kursiPengurusJenazah, 0.42, 0.07, 0.40, hijau, 0.78, 0.82, -0.20);
  kotak(kursiPengurusJenazah, 0.42, 0.48, 0.07, hijau, 0.78, 1.10, -0.40);
  kotak(bodi, 2.06, 1.66, 0.10, abuTua, 0, 1.38, 0.34);
  kotak(bodi, 0.80, 0.46, 0.04, 0x475569, 0, 1.72, 0.40, kacaOpt);

  // Slot keranda di dalam kabin (tampil saat membawa jenazah!)
  const slotKeranda = new THREE.Group();
  slotKeranda.position.set(0, 0.62, -1.18);
  bodi.add(slotKeranda);

  // 5. Pintu belakang ganda berengsel buka-tutup
  const pintuKiri = new THREE.Group();
  pintuKiri.position.set(-1.02, 0.52, -2.84);
  kotak(pintuKiri, 0.99, 1.66, 0.08, hitam, 0.50, 0.83, 0);
  kotak(pintuKiri, 0.97, 0.14, 0.09, hijau, 0.50, 0.34, 0);
  kotak(pintuKiri, 0.76, 0.60, 0.05, 0x475569, 0.50, 1.22, 0, kacaOpt);
  kotak(pintuKiri, 0.06, 0.18, 0.08, perak, 0.88, 0.80, -0.04);
  // Karangan bunga duka di pintu kiri (ikut engsel) + pegangan pengusung
  const karanganBungaDuka = cincin(pintuKiri, 0.24, 0.055, 8, 18, 0x166534, 0.50, 0.58, -0.08);
  karanganBungaDuka.name = 'karanganBungaDuka';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    kotak(pintuKiri, 0.07, 0.07, 0.05, i % 2 ? 0xf8fafc : 0xfacc15,
      0.50 + Math.cos(a) * 0.24, 0.58 + Math.sin(a) * 0.24, -0.10);
  }
  bodi.add(pintuKiri);

  const pintuKanan = new THREE.Group();
  pintuKanan.position.set(1.02, 0.52, -2.84);
  kotak(pintuKanan, 0.99, 1.66, 0.08, hitam, -0.50, 0.83, 0);
  kotak(pintuKanan, 0.97, 0.14, 0.09, hijau, -0.50, 0.34, 0);
  kotak(pintuKanan, 0.76, 0.60, 0.05, 0x475569, -0.50, 1.22, 0, kacaOpt);
  kotak(pintuKanan, 0.06, 0.18, 0.08, perak, -0.88, 0.80, -0.04);
  // Papan nama layanan di pintu kanan (ikut engsel), bukan panel seragam
  const papanLayananDuka = kanvas(pintuKanan, 0.78, 0.30, '#14532d', (ctx, cw, ch) => {
    ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LAYANAN DUKA', cw / 2, ch / 2);
  }, -0.50, 0.58, -0.08, [240, 72]);
  papanLayananDuka.name = 'papanLayananDuka';
  if (papanLayananDuka.rotation) papanLayananDuka.rotation.y = Math.PI;
  bodi.add(pintuKanan);

  // Kubah kecil hijau + bulan sabit di atap kabin jenazah dan kipas
  // exhaust belakang: siluet masjid + sirkulasi kabin, khas layanan duka.
  const kubahJenazah = new THREE.Group();
  kubahJenazah.name = 'kubahMobilJenazah';
  bodi.add(kubahJenazah);
  tabung(kubahJenazah, 0.34, 0.40, 0.16, 14, hijau, 0, 2.50, -1.55);
  const kubahAtas = tabung(kubahJenazah, 0.05, 0.34, 0.34, 14, hijau, 0, 2.74, -1.55);
  kotak(kubahJenazah, 0.04, 0.22, 0.04, emas, 0, 2.98, -1.55);
  const sabit = cincin(kubahJenazah, 0.11, 0.028, 6, 16, emas, 0, 3.14, -1.55, Math.PI * 1.45);
  if (sabit.rotation) sabit.rotation.z = Math.PI * 0.78;
  const exhaustKabinJenazah = tabung(bodi, 0.16, 0.20, 0.14, 12, abuTua, 0.62, 2.46, -2.45);
  exhaustKabinJenazah.name = 'exhaustKabinJenazah';
  // Pijakan belakang lebar anti-slip untuk pengusung + pegangan vertikal
  const pijakanPengusung = kotak(bodi, 1.90, 0.07, 0.34, abuTua, 0, 0.34, -3.02);
  pijakanPengusung.name = 'pijakanPengusungJenazah';
  for (let i = 0; i < 9; i++) kotak(bodi, 0.10, 0.025, 0.30, perak, -0.80 + i * 0.20, 0.39, -3.02);
  for (const sx of [-1.02, 1.02]) kotak(bodi, 0.05, 0.62, 0.05, perak, sx, 0.86, -2.94);

  // 6. Lightbar rotator duka aerodinamis (kuning - putih - hijau) di atap depan
  kotak(bodi, 1.38, 0.07, 0.26, abuTua, 0, 2.48, 0.82);
  const rotKiri = kotak(bodi, 0.42, 0.15, 0.22, 0xfacc15, -0.44, 2.57, 0.82, { emissive: 0x5c4706 });
  const rotTengah = kotak(bodi, 0.40, 0.14, 0.22, 0xf8fafc, 0, 2.56, 0.82, { emissive: 0x4a5058 });
  const rotKanan = kotak(bodi, 0.42, 0.15, 0.22, 0x22c55e, 0.44, 2.57, 0.82, { emissive: 0x0b4a23 });

  // 7. 4 Roda hitam + velg palang perak
  const roda = [];
  for (const sx of [-1.06, 1.06]) {
    for (const sz of [1.78, -1.72]) {
      const rw = new THREE.Group();
      rw.position.set(sx, 0.42, sz);
      const ban = tabung(rw, 0.42, 0.42, 0.26, 16, 0x1a1e24, 0, 0, 0);
      if (ban.rotation) ban.rotation.z = Math.PI / 2;
      const velg = tabung(rw, 0.24, 0.24, 0.28, 12, perak, 0, 0, 0);
      if (velg.rotation) velg.rotation.z = Math.PI / 2;
      cincin(rw, 0.22, 0.025, 6, 12, abuTua, sx > 0 ? 0.13 : -0.13, 0, 0).rotation.y = Math.PI / 2;
      bodi.add(rw);
      roda.push(rw);
    }
  }

  g.userData.jenazah = {
    bodi,
    pintuKiri,
    pintuKanan,
    slotKeranda,
    rotator: [rotKiri, rotTengah, rotKanan],
    lampuHazard,
    roda,
    sirineAktif: false,
    pintuTerbuka: 0
  };
}, { tipe: 'kendaraan' });

