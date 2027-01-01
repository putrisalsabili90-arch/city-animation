// Properti Alam Sapi Ternak ('sapiTernak', panjang ~1.88m, tinggi ~1.36m)
// Bentuk organik halus (ellipsoid torso, punuk bahu, moncong membulat, telinga lentik, tanduk melengkung,
// kaki bersendi meruncing dengan kuku terbelah, & ekor berjumbai — bebas bentuk kotak kaku!).
tambahProperti('sapiTernak', (g, opsi, { kotak, tabung, bola, kerucut }) => {
  const varian = opsi.varian || 'perah';
  const badan = varian === 'limousin' ? 0x934c1c : 0xf4f0e8;
  const bercak = varian === 'limousin' ? 0x6b320d : 0x262d36;
  const perut = varian === 'limousin' ? 0xb8703b : 0xe9e2d5;
  const moncong = 0xeaa298;
  const tanduk = 0xd8c8aa;
  const kuku = 0x26282e;
  const mata = 0x111827;

  const elips = (r, sx, sy, sz, warna, x, y, z, rx = 0, ry = 0, rz = 0, segW = 12, segH = 10) => {
    const m = bola(g, r, segW, segH, warna, x, y, z);
    if (m.scale && typeof m.scale.set === 'function') m.scale.set(sx, sy, sz);
    if (m.rotation) { m.rotation.x = rx; m.rotation.y = ry; m.rotation.z = rz; }
    return m;
  };

  // 4 kaki kokoh meruncing + lutut membulat + kuku
  const posisiKaki = [[-0.25, 0.46], [0.25, 0.46], [-0.26, -0.48], [0.26, -0.48]];
  for (const [kx, kz] of posisiKaki) {
    const paha = elips(0.11, 0.95, 1.85, 1.12, badan, kx, 0.62, kz, 0, 0, 0, 9, 8);
    if (kz < 0) paha.rotation.x = 0.08;
    tabung(g, 0.082, 0.062, 0.34, 9, badan, kx, 0.42, kz);
    bola(g, 0.068, 8, 7, badan, kx, 0.36, kz + (kz > 0 ? 0.02 : -0.02));
    tabung(g, 0.062, 0.056, 0.24, 9, perut, kx, 0.21, kz);
    tabung(g, 0.062, 0.072, 0.10, 9, kuku, kx, 0.05, kz + 0.01);
  }

  // Torso organik: dada lebar, perut melengkung, pinggul membulat, & punuk bahu halus
  elips(0.38, 0.98, 0.92, 1.72, badan, 0, 0.92, -0.02, 0, 0, 0, 14, 11);
  elips(0.35, 0.98, 0.94, 0.95, badan, 0, 0.96, 0.40, 0, 0, 0, 12, 10);
  elips(0.35, 0.98, 0.92, 0.95, badan, 0, 0.94, -0.42, 0, 0, 0, 12, 10);
  elips(0.24, 0.85, 0.72, 1.15, badan, 0, 1.18, 0.36, 0.12, 0, 0, 10, 8); // punuk bahu
  elips(0.30, 0.94, 0.55, 1.25, perut, 0, 0.68, -0.02, 0, 0, 0, 10, 8); // bawah perut lembut

  // Bercak organik membulat khas sapi perah / corak punggung sapi limousin
  elips(0.385, 0.98, 0.58, 0.68, bercak, -0.01, 1.06, 0.16, 0.05, 0.1, 0, 10, 8);
  elips(0.382, 0.97, 0.52, 0.58, bercak, 0.02, 0.96, -0.34, -0.06, -0.1, 0, 10, 8);
  elips(0.21, 0.85, 0.52, 0.78, bercak, -0.22, 0.92, -0.06, 0, 0, 0.25, 8, 7);

  // Ambing susu lembut (sapi perah)
  if (varian === 'perah') {
    elips(0.16, 1.15, 0.82, 1.05, 0xf2b5b5, 0, 0.56, -0.32, 0, 0, 0, 10, 8);
    for (const px of [-0.06, 0.06]) {
      tabung(g, 0.022, 0.016, 0.08, 6, 0xe89c9c, px, 0.44, -0.30);
    }
  }

  // Leher silinder halus miring + gelambir leher + kepala terpahat (dalam pivot animasi kepala!)
  const kepalaGrup = (typeof THREE !== 'undefined' && typeof THREE.Group === 'function')
    ? (() => { const kg = new THREE.Group(); kg.position.set(0, 1.02, 0.56); g.add(kg); return kg; })()
    : g;
  const oy = kepalaGrup === g ? 0 : -1.02;
  const oz = kepalaGrup === g ? 0 : -0.56;
  const elipsK = (r, sx, sy, sz, warna, x, y, z, rx = 0, ry = 0, rz = 0, sw = 12, sh = 10) => {
    const m = bola(kepalaGrup, r, sw, sh, warna, x, y + oy, z + oz);
    if (m.scale && typeof m.scale.set === 'function') m.scale.set(sx, sy, sz);
    if (m.rotation) { m.rotation.x = rx; m.rotation.y = ry; m.rotation.z = rz; }
    return m;
  };
  const leher = tabung(kepalaGrup, 0.17, 0.24, 0.44, 12, badan, 0, 1.08 + oy, 0.70 + oz);
  leher.rotation.x = 0.88;
  elipsK(0.12, 0.55, 1.35, 1.05, perut, 0, 0.92, 0.70, 0.35, 0, 0, 8, 7); // gelambir bawah leher

  elipsK(0.22, 0.96, 0.90, 1.24, badan, 0, 1.17, 0.96, 0.16, 0, 0, 12, 10); // tengkorak kepala
  elipsK(0.19, 0.92, 0.46, 0.65, bercak, 0, 1.28, 0.94, 0.12, 0, 0, 9, 7); // corak dahi
  // Moncong lebar membulat merah muda + lubang hidung
  elipsK(0.16, 1.18, 0.72, 0.86, moncong, 0, 1.07, 1.19, 0.12, 0, 0, 10, 8);
  elipsK(0.14, 0.88, 0.45, 0.68, badan, 0, 1.12, 1.10, 0.14, 0, 0, 8, 6);

  for (const sx of [-1, 1]) {
    elipsK(0.026, 1.0, 0.85, 0.75, 0x5c3636, sx * 0.068, 1.09, 1.31, 0, 0, sx * -0.25, 6, 5); // lubang hidung
    // Mata bulat berkilau
    bola(kepalaGrup, 0.036, 8, 7, mata, sx * 0.175, 1.22 + oy, 1.08 + oz);
    bola(kepalaGrup, 0.012, 5, 5, 0xffffff, sx * 0.195, 1.235 + oy, 1.105 + oz);
    // Telinga melengkung lentik menyamping
    elipsK(0.095, 1.35, 0.42, 0.68, bercak, sx * 0.27, 1.25, 0.86, -0.15, sx * 0.22, sx * -0.28, 8, 7);
    // Tanduk melengkung 2 segmen organik
    const t1 = tabung(kepalaGrup, 0.032, 0.044, 0.14, 8, tanduk, sx * 0.15, 1.38 + oy, 0.88 + oz);
    t1.rotation.z = sx * -0.52;
    t1.rotation.x = -0.15;
    const t2 = kerucut(kepalaGrup, 0.030, 0.14, 8, tanduk, sx * 0.22, 1.48 + oy, 0.86 + oz);
    t2.rotation.z = sx * -0.16;
    t2.rotation.x = 0.20;
  }

  // Kalung kulit tipis di PANGKAL leher (di belakang rahang — tidak tampak seperti bibir merah!)
  const kalung = tabung(kepalaGrup, 0.205, 0.215, 0.055, 12, 0x8b4513, 0, 1.03 + oy, 0.65 + oz);
  kalung.rotation.x = 0.88;
  tabung(kepalaGrup, 0.034, 0.050, 0.095, 9, 0xe8b525, 0, 0.82 + oy, 0.72 + oz);
  bola(kepalaGrup, 0.020, 6, 5, 0x7c5a08, 0, 0.77 + oy, 0.72 + oz);

  // Ekor menjuntai lentur dengan jumbai bulu (dalam pivot kibas ekor!)
  const ekorGrup = (typeof THREE !== 'undefined' && typeof THREE.Group === 'function')
    ? (() => { const eg = new THREE.Group(); eg.position.set(0, 0.98, -0.72); g.add(eg); return eg; })()
    : g;
  const eoy = ekorGrup === g ? 0 : -0.98;
  const eoz = ekorGrup === g ? 0 : 0.72;
  const ek1 = tabung(ekorGrup, 0.028, 0.022, 0.36, 7, badan, 0, 0.86 + eoy, -0.78 + eoz);
  ek1.rotation.x = 0.36;
  const ek2 = tabung(ekorGrup, 0.022, 0.016, 0.28, 7, badan, 0, 0.58 + eoy, -0.88 + eoz);
  ek2.rotation.x = 0.10;
  const jumbai = bola(ekorGrup, 0.052, 8, 7, bercak, 0, 0.44 + eoy, -0.90 + eoz);
  if (jumbai.scale) jumbai.scale.set(0.85, 1.55, 0.85);

  g.userData.animTernak = {
    jenis: 'sapi',
    kepalaGrup,
    ekorGrup,
    fase: ((opsi.x || 0) * 1.37 + (opsi.z || 0) * 1.91) % 6.28
  };
}, { tipe: 'alam' });

