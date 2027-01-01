// Properti Kendaraan Truk Sampah Kompaktor ('trukSampah', panjang ~6.4m, tinggi ~2.95m)
// Kabin hijau-kuning aerodinamis (ExtrudeGeometry), kaca depan miring, lampu rotator kuning,
// bak kompaktor hijau berrusuk dengan lis peringatan kuning-hitam, hopper pintu belakang berengsel,
// tulisan "TRUK SAMPAH", & 6 roda berputar (`userData.kendaraan`).
tambahProperti('trukSampah', (g, opsi, { THREE, benda, bahan, kotak, tabung, cincin, kanvas }) => {
  const hijau = opsi.warna || 0x15803d;
  const hijauTua = 0x14532d;
  const kuning = 0xeab308;
  const gelap = 0x1e242c;
  const perak = 0xdbe4ee;
  const kacaOpt = { opacity: 0.44, depthWrite: false, side: THREE.DoubleSide };
  g.userData.tipe = 'kendaraan';

  const bodi = new THREE.Group();
  g.add(bodi);

  // 1. Sasis baja & bumper depan/belakang
  kotak(bodi, 2.22, 0.22, 6.20, gelap, 0, 0.56, 0);
  kotak(bodi, 2.34, 0.30, 0.32, perak, 0, 0.58, 3.06);
  kotak(bodi, 2.34, 0.26, 0.26, kuning, 0, 0.58, -3.08);
  // Gril depan + lampu utama + lampu hazard
  kotak(bodi, 1.48, 0.46, 0.08, 0x0f172a, 0, 0.94, 3.12);
  for (const gy of [0.80, 0.94, 1.08]) kotak(bodi, 1.40, 0.04, 0.10, perak, 0, gy, 3.14);
  for (const sx of [-0.88, 0.88]) {
    kotak(bodi, 0.34, 0.22, 0.08, 0xfef9c3, sx, 0.96, 3.13, { emissive: 0x5c5326 });
    kotak(bodi, 0.28, 0.08, 0.08, 0xf59e0b, sx, 0.78, 3.13);
    kotak(bodi, 0.16, 0.34, 0.08, 0xdc2626, sx * 1.12, 0.96, -3.14, { emissive: 0x450a0a });
  }

  // 2. Kabin depan hijau-kuning melengkung (ExtrudeGeometry)
  if (typeof THREE.Shape === 'function' && typeof THREE.ExtrudeGeometry === 'function') {
    const sh = new THREE.Shape();
    sh.moveTo(1.22, 0.66); sh.lineTo(3.04, 0.66); sh.lineTo(3.08, 1.42);
    sh.lineTo(2.74, 2.38); sh.lineTo(2.42, 2.52); sh.lineTo(1.28, 2.52); sh.closePath();
    const gKab = new THREE.ExtrudeGeometry(sh, { depth: 2.08, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3 });
    gKab.translate(0, 0, -1.04); gKab.rotateY(-Math.PI / 2); gKab.computeVertexNormals();
    benda(bodi, gKab, bahan(hijau), 0, 0, 0);
  } else {
    kotak(bodi, 2.18, 1.82, 1.86, hijau, 0, 1.56, 2.14);
  }
  const kacaDepan = kotak(bodi, 1.94, 0.92, 0.05, 0x334155, 0, 1.92, 2.94, kacaOpt);
  if (kacaDepan.rotation) kacaDepan.rotation.x = -0.26;
  for (const sx of [-1.14, 1.14]) {
    kotak(bodi, 0.06, 0.80, 1.05, 0x475569, sx, 1.86, 2.08, kacaOpt);
    kotak(bodi, 0.16, 0.05, 0.05, gelap, sx * 1.12, 1.86, 2.66);
    kotak(bodi, 0.14, 0.24, 0.10, gelap, sx * 1.18, 1.88, 2.64);
    kotak(bodi, 0.05, 0.16, 1.82, kuning, sx * 1.0, 1.12, 2.12);
  }
  // Rotator kuning atap kabin
  kotak(bodi, 0.96, 0.09, 0.24, gelap, 0, 2.60, 2.18);
  const rotKiri = kotak(bodi, 0.34, 0.16, 0.20, 0xfacc15, -0.26, 2.71, 2.18, { emissive: 0x713f12 });
  const rotKanan = kotak(bodi, 0.34, 0.16, 0.20, 0xf59e0b, 0.26, 2.71, 2.18, { emissive: 0x7c2d12 });

  // 3. Bak Kompaktor Sampah besar berrusuk baja + tulisan TRUK SAMPAH + hopper belakang
  kotak(bodi, 2.28, 2.08, 3.68, hijauTua, 0, 1.72, -0.78);
  kotak(bodi, 2.34, 0.16, 3.74, kuning, 0, 2.76, -0.78);
  for (let rz = -2.2; rz <= 0.8; rz += 0.72) {
    kotak(bodi, 2.34, 1.86, 0.12, hijau, 0, 1.72, rz);
  }
  for (const sx of [-1, 1]) {
    const pl = kanvas(bodi, 2.40, 0.44, '#14532d', (ctx, cw, ch) => {
      ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, cw, 10); ctx.fillRect(0, ch - 10, cw, 10);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TRUK SAMPAH', cw / 2, ch * 0.52);
    }, sx * 1.19, 1.78, -0.72, [320, 72]);
    if (pl.rotation) pl.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  // Pintu/Hopper muat sampah belakang berengsel
  const pintuBelakang = new THREE.Group();
  pintuBelakang.position.set(0, 2.66, -2.62);
  kotak(pintuBelakang, 2.22, 1.62, 0.68, hijau, 0, -0.82, -0.34);
  kotak(pintuBelakang, 2.24, 0.22, 0.72, kuning, 0, -1.52, -0.34);
  kotak(pintuBelakang, 1.82, 0.78, 0.36, gelap, 0, -1.16, -0.58); // bukaan hopper muat
  bodi.add(pintuBelakang);

  // 4. 6 Roda besar (2 depan + 4 belakang ganda)
  const rodaSemua = [];
  for (const sz of [2.12, -1.18, -2.18]) {
    for (const sx of [-1.06, 1.06]) {
      const belok = sz > 0 ? new THREE.Group() : null;
      const host = belok || bodi;
      if (belok) { belok.position.set(sx, 0.48, sz); bodi.add(belok); }
      const spin = new THREE.Group();
      spin.position.set(belok ? 0 : sx, belok ? 0 : 0.48, belok ? 0 : sz);
      const ban = tabung(spin, 0.48, 0.48, 0.30, 14, 0x1a1e24, 0, 0, 0);
      if (ban.rotation) ban.rotation.z = Math.PI / 2;
      const velg = tabung(spin, 0.26, 0.26, 0.32, 10, perak, 0, 0, 0);
      if (velg.rotation) velg.rotation.z = Math.PI / 2;
      cincin(spin, 0.24, 0.03, 6, 10, gelap, sx > 0 ? 0.15 : -0.15, 0, 0).rotation.y = Math.PI / 2;
      host.add(spin);
      rodaSemua.push({ spin, belok, depan: sz > 0 });
    }
  }

  g.userData.kendaraan = {
    jenis: 'truk_sampah',
    bodi,
    pintuBelakang,
    rotator: [rotKiri, rotKanan],
    rodaSemua,
    radiusRoda: 0.48,
    lebar: 2.34,
    panjang: 6.40,
    tinggi: 2.95,
    putaranRoda: 0,
    putaranRodaDepan: 0,
    sudutStir: 0,
    kecepatan: 0
  };
}, { tipe: 'kendaraan' });

