// Properti Gerobak Es Krim ('gerobakEsKrim', untuk Tukang Es Krim keliling)
// Gerobak pendingin pastel pink, putih & biru langit dengan payung garis-garis
// ceria, box freezer stainless, dispenser cone warna-warni, lonceng es krim,
// papan nama "ES KRIM", serta 2 roda vintage berputar + 1 roda caster depan.
tambahProperti('gerobakEsKrim', (g, opsi, { THREE, kotak, tabung, bola, kerucut, cincin, kanvas }) => {
  const pink = opsi.warna || 0xf472b6;
  const pinkTua = 0xdb2777;
  const putih = 0xfefefe;
  const biruLangit = 0x38bdf8;
  const rangka = 0x475569;
  const stainless = 0xe2e8f0;

  const buatRoda = (rx, ry, rz, rBan, tebal, jumlahJari = 8) => {
    const p = new THREE.Group();
    p.position.set(rx, ry, rz);
    const ban = cincin(p, rBan, tebal, 7, 16, 0x334155, 0, 0, 0);
    if (ban && ban.rotation) ban.rotation.y = Math.PI / 2;
    const pelek = cincin(p, rBan - 0.036, 0.018, 6, 14, putih, 0, 0, 0);
    if (pelek && pelek.rotation) pelek.rotation.y = Math.PI / 2;
    const hub = tabung(p, 0.052, 0.052, 0.09, 8, pinkTua, 0, 0, 0);
    if (hub && hub.rotation) hub.rotation.z = Math.PI / 2;
    for (let i = 0; i < jumlahJari; i++) {
      const jari = tabung(p, 0.010, 0.010, rBan * 1.88, 6, 0xcbd5e1, 0, 0, 0);
      if (jari && jari.rotation) jari.rotation.x = (i * Math.PI) / jumlahJari;
    }
    g.add(p);
    return p;
  };

  // Bodi freezer box berinsulasi warna putih-pink-biru pastel
  kotak(g, 0.96, 0.07, 1.38, rangka, 0, 0.36, 0);
  kotak(g, 0.92, 0.56, 1.30, putih, 0, 0.67, 0);
  kotak(g, 0.96, 0.20, 1.34, pink, 0, 0.58, 0);
  kotak(g, 0.96, 0.07, 1.34, biruLangit, 0, 0.92, 0);
  // Tutup sliding stainless steel atas freezer
  kotak(g, 0.86, 0.05, 1.22, stainless, 0, 0.97, 0);
  kotak(g, 0.30, 0.03, 0.05, pinkTua, 0, 1.00, -0.30);

  // Rak cone & 3 es krim contoh dekoratif di sisi depan (+Z)
  kotak(g, 0.72, 0.06, 0.22, biruLangit, 0, 1.01, 0.42);
  const warnaScoop = [0xf472b6, 0xfef3c7, 0x78350f, 0x6ee7b7];
  for (let i = 0; i < 4; i++) {
    const cx = -0.24 + i * 0.16;
    const cone = kerucut(g, 0.045, 0.14, 8, 0xd9a05b, cx, 1.11, 0.42);
    if (cone && cone.rotation) cone.rotation.x = Math.PI;
    bola(g, 0.052, 8, 6, warnaScoop[i], cx, 1.19, 0.42);
  }

  // Dekorasi cone es krim raksasa ikonik di sudut depan kanan (dengan tiang penyangga kokoh ke meja!)
  tabung(g, 0.024, 0.032, 0.34, 8, stainless, 0.36, 1.09, 0.54);
  tabung(g, 0.075, 0.085, 0.035, 10, pinkTua, 0.36, 0.99, 0.54);
  const coneBesar = kerucut(g, 0.11, 0.28, 10, 0xd9a05b, 0.36, 1.32, 0.54);
  if (coneBesar && coneBesar.rotation) coneBesar.rotation.x = Math.PI;
  bola(g, 0.115, 10, 8, 0xf472b6, 0.36, 1.49, 0.54);
  bola(g, 0.095, 10, 8, 0xfefce8, 0.36, 1.62, 0.54);
  bola(g, 0.032, 6, 6, 0xdc2626, 0.36, 1.71, 0.54); // buah ceri merah

  // Papan nama "ES KRIM" depan & samping
  const gambarPapan = (ctx, w, h) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ES KRIM', w / 2, h / 2 - 8);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('COKELAT • STROBERI • VANILA', w / 2, h / 2 + 28);
  };
  const pKiri = kanvas(g, 1.04, 0.34, '#db2777', gambarPapan, -0.49, 0.72, 0, [384, 128]);
  if (pKiri && pKiri.rotation) pKiri.rotation.y = -Math.PI / 2;
  const pKanan = kanvas(g, 1.04, 0.34, '#db2777', gambarPapan, 0.49, 0.72, 0, [384, 128]);
  if (pKanan && pKanan.rotation) pKanan.rotation.y = Math.PI / 2;

  // Tiang payung & payung garis-garis ceria pink-putih bertekstur halus di tengah
  tabung(g, 0.028, 0.032, 1.38, 8, stainless, -0.18, 1.66, -0.10);
  if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function' && typeof THREE.ConeGeometry === 'function') {
    const cvP = document.createElement('canvas');
    cvP.width = 256;
    cvP.height = 64;
    const ctxP = cvP.getContext('2d');
    if (ctxP) {
      for (let i = 0; i < 8; i++) {
        ctxP.fillStyle = i % 2 === 0 ? '#f472b6' : '#ffffff';
        ctxP.fillRect(i * 32, 0, 32, 64);
      }
      ctxP.fillStyle = '#38bdf8';
      ctxP.fillRect(0, 56, 256, 8);
    }
    const texP = new THREE.CanvasTexture(cvP);
    const matP = new THREE.MeshLambertMaterial({ map: texP, side: THREE.DoubleSide });
    const payung = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.36, 16, 1, true), matP);
    payung.position.set(-0.18, 2.28, -0.10);
    g.add(payung);
  } else {
    kerucut(g, 0.95, 0.36, 14, pink, -0.18, 2.28, -0.10);
  }
  bola(g, 0.055, 8, 6, 0xfacc15, -0.18, 2.47, -0.10);

  // Stang dorong, lonceng kuningan, & kaki penyangga depan
  for (const sx of [-0.38, 0.38]) {
    const gag = tabung(g, 0.020, 0.020, 0.50, 6, rangka, sx, 0.90, -0.90);
    if (gag && gag.rotation) gag.rotation.x = Math.PI / 2 - 0.16;
    tabung(g, 0.020, 0.020, 0.34, 6, rangka, sx, 0.17, 0.52);
  }
  const peg = tabung(g, 0.022, 0.022, 0.84, 8, pinkTua, 0, 0.94, -1.14);
  if (peg && peg.rotation) peg.rotation.z = Math.PI / 2;
  // Lonceng es krim kuningan di stang kanan
  bola(g, 0.048, 8, 6, 0xfacc15, 0.32, 0.99, -1.10);

  const rodaKiri = buatRoda(-0.54, 0.33, -0.02, 0.29, 0.040, 8);
  const rodaKanan = buatRoda(0.54, 0.33, -0.02, 0.29, 0.040, 8);
  const rodaDepan = buatRoda(0, 0.16, 0.56, 0.12, 0.026, 4);

  g.userData.rodaKiri = rodaKiri;
  g.userData.rodaKanan = rodaKanan;
  g.userData.rodaDepan = rodaDepan;
  g.userData.radiusRoda = 0.29;
  g.userData.adalahGerobakPedagang = true;
  g.userData.jenisGerobak = 'es_krim';
}, { tipe: 'peralatan' });
