// Properti Gerobak Mie Ayam ('gerobakMieAyam', untuk Tukang Mie Ayam keliling)
// Gerobak kayu biru tua & kuning cerah khas Mie Ayam gerobak dorong Indonesia,
// dengan etalase mie keriting kuning, sawi hijau, ayam kecap, toples kerupuk pangsit,
// dandang rebus mie stainless ganda, papan nama "MIE AYAM", serta roda berputar.
tambahProperti('gerobakMieAyam', (g, opsi, { THREE, kotak, tabung, bola, cincin, kanvas }) => {
  const biru = opsi.warna || 0x1d4ed8;
  const kuning = 0xfacc15;
  const kuningTua = 0xeab308;
  const kayu = 0x92400e;
  const rangka = 0x1e293b;
  const stainless = 0xdbe4ee;
  const kacaOpt = { opacity: 0.34, depthWrite: false, side: THREE.DoubleSide };

  const buatRoda = (rx, ry, rz, rBan, tebal, jumlahJari = 6) => {
    const p = new THREE.Group();
    p.position.set(rx, ry, rz);
    const ban = cincin(p, rBan, tebal, 7, 16, 0x1e293b, 0, 0, 0);
    if (ban && ban.rotation) ban.rotation.y = Math.PI / 2;
    const pelek = cincin(p, rBan - 0.04, 0.018, 6, 14, kuningTua, 0, 0, 0);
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

  // Bodi bawah gerobak biru & panel aksen kuning khas Mie Ayam
  kotak(g, 1.04, 0.08, 1.56, rangka, 0, 0.38, 0);
  kotak(g, 0.96, 0.56, 1.44, biru, 0, 0.70, 0);
  kotak(g, 1.00, 0.16, 1.48, kuning, 0, 0.62, 0);
  kotak(g, 1.00, 0.05, 1.48, kayu, 0, 0.98, 0);
  // Meja atas kayu hangat
  kotak(g, 1.06, 0.05, 1.58, kayu, 0, 1.01, 0);

  // Rangka etalase kaca
  const yE = 1.03, tE = 0.76;
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.12, 0.66]) {
      kotak(g, 0.045, tE, 0.045, biru, sx, yE + tE * 0.5, sz);
    }
    kotak(g, 0.045, tE, 0.045, biru, sx, yE + tE * 0.5, -0.72);
  }
  kotak(g, 0.96, 0.05, 0.84, biru, 0, yE + tE, 0.27);
  // Kaca etalase transparan
  kotak(g, 0.86, tE - 0.08, 0.02, 0xe0f2fe, 0, yE + tE * 0.5, 0.65, kacaOpt);
  kotak(g, 0.02, tE - 0.08, 0.74, 0xe0f2fe, -0.45, yE + tE * 0.5, 0.27, kacaOpt);
  kotak(g, 0.02, tE - 0.08, 0.74, 0xe0f2fe, 0.45, yE + tE * 0.5, 0.27, kacaOpt);
  kotak(g, 0.84, 0.025, 0.70, stainless, 0, yE + 0.36, 0.27);

  // Isi etalase Mie Ayam: gulungan mie kuning keriting, sawi hijau, panci ayam kecap & bakso pendamping
  for (let i = 0; i < 3; i++) {
    bola(g, 0.075, 8, 6, 0xfde047, -0.24 + i * 0.22, yE + 0.44, 0.34);
    bola(g, 0.068, 8, 6, 0xfacc15, -0.22 + i * 0.21, yE + 0.45, 0.16);
  }
  // Sayur sawi hijau segar
  kotak(g, 0.26, 0.09, 0.22, 0x16a34a, -0.22, yE + 0.09, 0.36);
  kotak(g, 0.20, 0.07, 0.16, 0x22c55e, -0.20, yE + 0.15, 0.36);
  // Baskom ayam kecap gurih coklat keemasan
  tabung(g, 0.14, 0.11, 0.10, 10, stainless, 0.18, yE + 0.07, 0.36);
  tabung(g, 0.125, 0.125, 0.04, 10, 0x78350f, 0.18, yE + 0.11, 0.36);
  // Toples kerupuk pangsit bening
  tabung(g, 0.11, 0.11, 0.24, 10, 0xfef3c7, 0.26, yE + 0.14, 0.08, { opacity: 0.78, depthWrite: false });
  tabung(g, 0.115, 0.115, 0.03, 10, 0xdc2626, 0.26, yE + 0.27, 0.08);

  // Dandang mie ganda (air rebus & kuah kaldu) + gagang saringan mie panjang
  tabung(g, 0.22, 0.22, 0.36, 12, stainless, -0.20, yE + 0.18, -0.44);
  tabung(g, 0.15, 0.15, 0.30, 12, 0xcbd5e1, 0.14, yE + 0.15, -0.46);
  // Gagang saringan mie bambu/besi mencuat dari dandang
  const saringan = tabung(g, 0.014, 0.014, 0.38, 6, kayu, -0.08, yE + 0.42, -0.40);
  if (saringan && saringan.rotation) saringan.rotation.z = -0.28;
  // Tumpukan mangkok & botol kecap/sambal
  for (let m = 0; m < 4; m++) {
    tabung(g, 0.09, 0.06, 0.045, 10, 0xfefce8, 0.34, yE + 0.04 + m * 0.035, -0.34);
  }
  tabung(g, 0.025, 0.030, 0.17, 8, 0x451a03, 0.32, yE + 0.085, -0.58);
  tabung(g, 0.025, 0.030, 0.17, 8, 0xef4444, 0.41, yE + 0.085, -0.58);

  // Atap kanopi kuning bergaris biru + papan nama "MIE AYAM"
  kotak(g, 1.18, 0.06, 1.72, biru, 0, yE + tE + 0.05, -0.02);
  kotak(g, 1.20, 0.04, 1.74, kuning, 0, yE + tE + 0.10, -0.02);
  const gambarPapan = (ctx, w, h) => {
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MIE AYAM', w / 2, h / 2 - 10);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PANGSIT • BAKSO • CEKER', w / 2, h / 2 + 28);
  };
  kanvas(g, 1.00, 0.26, '#facc15', gambarPapan, 0, yE + tE + 0.25, 0.724, [384, 108]);
  const papanBlk = kanvas(g, 1.00, 0.26, '#facc15', gambarPapan, 0, yE + tE + 0.25, 0.686, [384, 108]);
  if (papanBlk && papanBlk.rotation) papanBlk.rotation.y = Math.PI;
  kotak(g, 1.04, 0.30, 0.032, biru, 0, yE + tE + 0.25, 0.705);

  // Stang dorong & kaki depan
  for (const sx of [-0.42, 0.42]) {
    const gag = tabung(g, 0.022, 0.022, 0.52, 6, rangka, sx, 0.92, -0.98);
    if (gag && gag.rotation) gag.rotation.x = Math.PI / 2 - 0.14;
    tabung(g, 0.022, 0.022, 0.36, 6, rangka, sx, 0.18, 0.56);
  }
  const peg = tabung(g, 0.024, 0.024, 0.90, 8, kuning, 0, 0.96, -1.22);
  if (peg && peg.rotation) peg.rotation.z = Math.PI / 2;

  const rodaKiri = buatRoda(-0.56, 0.34, -0.02, 0.30, 0.042, 6);
  const rodaKanan = buatRoda(0.56, 0.34, -0.02, 0.30, 0.042, 6);
  const rodaDepan = buatRoda(0, 0.17, 0.60, 0.13, 0.028, 4);

  g.userData.rodaKiri = rodaKiri;
  g.userData.rodaKanan = rodaKanan;
  g.userData.rodaDepan = rodaDepan;
  g.userData.radiusRoda = 0.30;
  g.userData.adalahGerobakPedagang = true;
  g.userData.jenisGerobak = 'mie_ayam';
}, { tipe: 'peralatan' });

