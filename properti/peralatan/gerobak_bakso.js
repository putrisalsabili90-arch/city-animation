// Properti Gerobak Bakso ('gerobakBakso', untuk Tukang Bakso keliling)
// Gerobak kayu biru-krem khas Bakso Solo lengkap dengan etalase kaca,
// dandang kuah stainless steel, tumpukan mangkok, botol kecap/sambal,
// papan nama "BAKSO SOLO", stang dorong, serta 2 roda berjari yang dapat berputar.
tambahProperti('gerobakBakso', (g, opsi, { THREE, kotak, tabung, bola, cincin, kanvas }) => {
  const biruUtama = opsi.warna || 0x0284c7;
  const biruTua = 0x0369a1;
  const krem = 0xfef3c7;
  const kayu = 0x7c4a21;
  const rangka = 0x334155;
  const stainless = 0xdbe4ee;
  const kacaOpt = { opacity: 0.34, depthWrite: false, side: THREE.DoubleSide };

  // Helper roda berjari dalam pivot Group agar bisa berputar halus saat didorong
  const buatRoda = (rx, ry, rz, rBan, tebal, jumlahJari = 6) => {
    const p = new THREE.Group();
    p.position.set(rx, ry, rz);
    const ban = cincin(p, rBan, tebal, 7, 16, 0x1e293b, 0, 0, 0);
    if (ban && ban.rotation) ban.rotation.y = Math.PI / 2;
    const pelek = cincin(p, rBan - 0.04, 0.018, 6, 14, 0x94a3b8, 0, 0, 0);
    if (pelek && pelek.rotation) pelek.rotation.y = Math.PI / 2;
    const hub = tabung(p, 0.055, 0.055, 0.09, 8, stainless, 0, 0, 0);
    if (hub && hub.rotation) hub.rotation.z = Math.PI / 2;
    for (let i = 0; i < jumlahJari; i++) {
      const jari = tabung(p, 0.012, 0.012, rBan * 1.88, 6, 0x64748b, 0, 0, 0);
      if (jari && jari.rotation) jari.rotation.x = (i * Math.PI) / jumlahJari;
    }
    g.add(p);
    return p;
  };

  // Sasis bawah & kabinet kayu utama biru-krem
  kotak(g, 1.04, 0.08, 1.56, rangka, 0, 0.38, 0);
  kotak(g, 0.96, 0.56, 1.44, biruUtama, 0, 0.70, 0);
  // Lis panel bawah & sabuk krem
  kotak(g, 1.00, 0.12, 1.48, krem, 0, 0.52, 0);
  kotak(g, 1.00, 0.06, 1.48, biruTua, 0, 0.98, 0);
  // Papan meja saji atas
  kotak(g, 1.06, 0.05, 1.56, kayu, 0, 1.01, 0);
  // Laci uang kecil sisi penjual (-Z)
  kotak(g, 0.36, 0.12, 0.06, kayu, 0.20, 0.80, -0.73);
  kotak(g, 0.08, 0.025, 0.03, 0xfacc15, 0.20, 0.80, -0.76);

  // Rangka etalase kaca bagian depan-tengah (+Z)
  const yE = 1.03, tE = 0.74;
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.14, 0.66]) {
      kotak(g, 0.045, tE, 0.045, biruTua, sx, yE + tE * 0.5, sz);
    }
  }
  kotak(g, 0.96, 0.045, 0.85, biruTua, 0, yE + tE, 0.26);
  // Kaca etalase transparan (depan, kiri, kanan)
  kotak(g, 0.86, tE - 0.08, 0.02, 0xe0f2fe, 0, yE + tE * 0.5, 0.65, kacaOpt);
  kotak(g, 0.02, tE - 0.08, 0.74, 0xe0f2fe, -0.45, yE + tE * 0.5, 0.26, kacaOpt);
  kotak(g, 0.02, tE - 0.08, 0.74, 0xe0f2fe, 0.45, yE + tE * 0.5, 0.26, kacaOpt);
  // Rak tengah etalase
  kotak(g, 0.84, 0.025, 0.70, stainless, 0, yE + 0.34, 0.26);

  // Isi etalase bakso: tumpukan bakso, bihun/mie putih, tahu & pangsit goreng
  for (let i = 0; i < 4; i++) {
    bola(g, 0.055, 8, 6, 0x9c8266, -0.22 + i * 0.14, yE + 0.08, 0.42);
    bola(g, 0.048, 8, 6, 0x8d7258, -0.18 + i * 0.13, yE + 0.16, 0.36);
  }
  // Mie kuning & bihun putih di atas rak
  kotak(g, 0.24, 0.10, 0.22, 0xfde047, -0.20, yE + 0.41, 0.30);
  kotak(g, 0.24, 0.09, 0.22, 0xfefce8, 0.12, yE + 0.40, 0.30);
  // Tahu putih & pangsit segitiga coklat keemasan
  kotak(g, 0.14, 0.12, 0.14, 0xfef9c3, 0.30, yE + 0.10, 0.14);
  kotak(g, 0.16, 0.08, 0.18, 0xd97706, -0.26, yE + 0.10, 0.14);

  // Dandang kuah bakso stainless steel di sisi penjual (-Z)
  tabung(g, 0.25, 0.24, 0.40, 14, stainless, -0.18, yE + 0.20, -0.44);
  const rimDandang = cincin(g, 0.255, 0.018, 6, 16, 0x94a3b8, -0.18, yE + 0.39, -0.44);
  if (rimDandang && rimDandang.rotation) rimDandang.rotation.x = Math.PI / 2;
  // Tutup dandang & pegangan kayu
  tabung(g, 0.24, 0.25, 0.03, 14, 0xe2e8f0, -0.18, yE + 0.415, -0.44);
  kotak(g, 0.08, 0.04, 0.04, kayu, -0.18, yE + 0.45, -0.44);
  // Gagang centong kuah mencuat
  const centong = tabung(g, 0.012, 0.012, 0.32, 6, 0x94a3b8, -0.02, yE + 0.46, -0.46);
  if (centong && centong.rotation) centong.rotation.z = -0.35;

  // Tumpukan mangkok ayam jago & botol saus/kecap/cuka
  for (let m = 0; m < 4; m++) {
    tabung(g, 0.095, 0.065, 0.05, 10, 0xf8fafc, 0.26, yE + 0.04 + m * 0.036, -0.42);
  }
  tabung(g, 0.028, 0.032, 0.18, 8, 0x451a03, 0.12, yE + 0.09, -0.56); // botol kecap
  tabung(g, 0.028, 0.032, 0.18, 8, 0xdc2626, 0.22, yE + 0.09, -0.56); // botol saus sambal
  tabung(g, 0.024, 0.028, 0.15, 8, 0xe0f2fe, 0.32, yE + 0.075, -0.56, kacaOpt); // botol cuka

  // Atap kanopi miring ringan & papan nama "BAKSO SOLO" depan/samping
  kotak(g, 1.14, 0.06, 1.66, biruTua, 0, yE + tE + 0.05, -0.02);
  kotak(g, 1.16, 0.03, 1.68, 0xfacc15, 0, yE + tE + 0.09, -0.02);
  // 2 tiang belakang penopang atap
  for (const sx of [-0.46, 0.46]) {
    kotak(g, 0.045, tE, 0.045, biruTua, sx, yE + tE * 0.5, -0.72);
  }
  const gambarPapan = (ctx, w, h) => {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BAKSO SOLO', w / 2, h / 2 - 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('URAT • TELUR • MIE', w / 2, h / 2 + 28);
  };
  const papanDepan = kanvas(g, 0.98, 0.26, '#0369a1', gambarPapan, 0, yE + tE + 0.22, 0.724, [384, 108]);
  if (papanDepan && papanDepan.rotation) papanDepan.rotation.y = 0;
  const papanBelakang = kanvas(g, 0.98, 0.26, '#0369a1', gambarPapan, 0, yE + tE + 0.22, 0.686, [384, 108]);
  if (papanBelakang && papanBelakang.rotation) papanBelakang.rotation.y = Math.PI;
  kotak(g, 1.02, 0.30, 0.032, biruTua, 0, yE + tE + 0.22, 0.705);

  // Stang pegangan dorong belakang (-Z)
  for (const sx of [-0.42, 0.42]) {
    const gag = tabung(g, 0.022, 0.022, 0.52, 6, rangka, sx, 0.92, -0.98);
    if (gag && gag.rotation) gag.rotation.x = Math.PI / 2 - 0.14;
    // Kaki penyangga depan
    tabung(g, 0.022, 0.022, 0.36, 6, rangka, sx, 0.18, 0.56);
  }
  const peg = tabung(g, 0.024, 0.024, 0.90, 8, kayu, 0, 0.96, -1.22);
  if (peg && peg.rotation) peg.rotation.z = Math.PI / 2;

  // Roda besar kiri/kanan + roda kecil caster depan
  const rodaKiri = buatRoda(-0.56, 0.34, -0.02, 0.30, 0.042, 6);
  const rodaKanan = buatRoda(0.56, 0.34, -0.02, 0.30, 0.042, 6);
  const rodaDepan = buatRoda(0, 0.17, 0.60, 0.13, 0.028, 4);

  g.userData.rodaKiri = rodaKiri;
  g.userData.rodaKanan = rodaKanan;
  g.userData.rodaDepan = rodaDepan;
  g.userData.radiusRoda = 0.30;
  g.userData.adalahGerobakPedagang = true;
  g.userData.jenisGerobak = 'bakso';
}, { tipe: 'peralatan' });

