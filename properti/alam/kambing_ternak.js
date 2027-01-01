// Properti Alam Kambing Ternak ('kambingTernak', panjang ~1.12m, tinggi ~0.92m)
// Anatomi khas Kambing Etawa / Jawa (BUKAN anjing!):
// - Badan barel berisi berbulu lembut (tidak pinggang ramping seperti anjing)
// - Hidung cembung tumpul (Roman nose) + moncong lebar lembut
// - Telinga panjang lebar menjuntai lurus ke bawah di sisi pipi
// - Tanduk pipih melengkung ke belakang dekat puncak kepala + jenggot lebat di dagu
// - Ekor pendek pipih tegak miring ke atas
// - Dilengkapi pivot animasi hidup (`userData.animTernak`) untuk merumput, bernapas, & kibas ekor!
tambahProperti('kambingTernak', (g, opsi, { kotak, tabung, bola, kerucut }) => {
  const varian = opsi.varian || 'putih';
  const badan = varian === 'cokelat' ? 0xb8814d : (varian === 'hitam' ? 0x3b3835 : 0xf2ede2);
  const bulu = varian === 'cokelat' ? 0xc89563 : (varian === 'hitam' ? 0x4b4642 : 0xf8f5ee);
  const aksen = varian === 'cokelat' ? 0x5f3d23 : (varian === 'hitam' ? 0xe5dfd4 : 0x7e6854);
  const tanduk = 0x5d5246;
  const kuku = 0x1f242c;
  const mata = 0x111827;

  const elips = (induk, r, sx, sy, sz, warna, x, y, z, rx = 0, ry = 0, rz = 0, segW = 11, segH = 9) => {
    const m = bola(induk, r, segW, segH, warna, x, y, z);
    if (m.scale && typeof m.scale.set === 'function') m.scale.set(sx, sy, sz);
    if (m.rotation) { m.rotation.x = rx; m.rotation.y = ry; m.rotation.z = rz; }
    return m;
  };
  const buatGrup = (x, y, z, induk = g) => {
    if (typeof THREE !== 'undefined' && typeof THREE.Group === 'function') {
      const grp = new THREE.Group(); grp.position.set(x, y, z); induk.add(grp); return grp;
    }
    return induk;
  };

  // 4 kaki ramping proporsional + kuku belah
  const kakiArr = [];
  const posisiKaki = [[-0.145, 0.25], [0.145, 0.25], [-0.15, -0.27], [0.15, -0.27]];
  for (const [kx, kz] of posisiKaki) {
    const gK = buatGrup(kx, 0.46, kz);
    elips(gK, 0.072, 0.90, 1.55, 1.05, badan, 0, -0.06, 0, kz < 0 ? 0.14 : -0.04, 0, 0, 8, 7);
    tabung(gK, 0.042, 0.034, 0.24, 8, badan, 0, -0.20, 0);
    bola(gK, 0.036, 7, 6, badan, 0, -0.26, kz > 0 ? 0.01 : -0.01);
    tabung(gK, 0.034, 0.030, 0.15, 8, aksen, 0, -0.35, 0);
    tabung(gK, 0.034, 0.044, 0.075, 8, kuku, 0, -0.425, 0.006);
    kakiArr.push(gK);
  }

  // Grup badan barel berbulu lembut (bernafas lembut!)
  const badanGrup = buatGrup(0, 0.58, -0.02);
  elips(badanGrup, 0.245, 0.98, 0.92, 1.68, badan, 0, 0, 0, 0, 0, 0, 12, 10);
  elips(badanGrup, 0.22, 1.00, 0.94, 0.95, bulu, 0, 0.02, 0.20, 0, 0, 0, 10, 8);   // dada tebal berbulu
  elips(badanGrup, 0.225, 1.00, 0.92, 0.92, badan, 0, 0.02, -0.22, 0, 0, 0, 10, 8); // pinggul penuh
  elips(badanGrup, 0.23, 0.94, 0.52, 0.85, aksen, 0, 0.10, 0.08, 0.06, 0, 0, 10, 8); // corak punggung
  // Lapisan jumbai bulu bawah dada (khas kambing jantan/Etawa)
  elips(badanGrup, 0.14, 0.88, 0.72, 1.05, bulu, 0, -0.15, 0.24, 0, 0, 0, 8, 7);

  // Grup leher & kepala (bisa menunduk merumput & menoleh!)
  const kepalaGrup = buatGrup(0, 0.68, 0.26);
  const leher = tabung(kepalaGrup, 0.105, 0.155, 0.30, 10, badan, 0, 0.10, 0.08);
  leher.rotation.x = 0.52;
  // Tengkorak & hidung cembung tumpul khas kambing (Roman nose — bukan moncong runcing anjing!)
  elips(kepalaGrup, 0.135, 0.90, 0.94, 1.15, badan, 0, 0.22, 0.20, 0.26, 0, 0, 11, 9);
  elips(kepalaGrup, 0.108, 0.88, 0.84, 0.96, badan, 0, 0.17, 0.31, 0.44, 0, 0, 10, 8);
  elips(kepalaGrup, 0.092, 0.95, 0.72, 0.65, aksen, 0, 0.12, 0.37, 0.25, 0, 0, 9, 7); // moncong tumpul lebar
  // Hidung datar & jenggot lebat menjuntai lurus di dagu
  elips(kepalaGrup, 0.044, 1.15, 0.58, 0.55, 0x3b2c2a, 0, 0.13, 0.425, 0.1, 0, 0, 7, 6);
  elips(kepalaGrup, 0.046, 0.85, 1.95, 0.78, aksen, 0, 0.00, 0.32, 0.12, 0, 0, 8, 7); // jenggot khas kambing!

  const telingaArr = [];
  for (const sx of [-1, 1]) {
    // Mata samping khas herbivora (bukan menghadap lurus depan seperti anjing!)
    bola(kepalaGrup, 0.024, 7, 6, 0xd8c996, sx * 0.112, 0.25, 0.24);
    bola(kepalaGrup, 0.015, 6, 5, mata, sx * 0.122, 0.25, 0.246);
    // Telinga panjang lebar menjuntai lurus ke bawah di pipi (child dari kepalaGrup, BUKAN root!)
    const gTel = buatGrup(sx * 0.128, 0.24, 0.14, kepalaGrup);
    elips(gTel, 0.056, 0.42, 2.35, 0.92, aksen, sx * 0.015, -0.095, 0.01, 0.08, 0, sx * 0.12, 8, 7);
    telingaArr.push(gTel);
    // Tanduk pipih melengkung rendah ke belakang menyusuri dahi
    const t1 = tabung(kepalaGrup, 0.022, 0.032, 0.12, 7, tanduk, sx * 0.048, 0.35, 0.14);
    t1.rotation.x = -0.82;
    t1.rotation.z = sx * -0.16;
    const t2 = kerucut(kepalaGrup, 0.020, 0.11, 7, tanduk, sx * 0.064, 0.40, 0.04);
    t2.rotation.x = -1.28;
    t2.rotation.z = sx * -0.18;
  }

  // Ekor pendek pipih mencuat khas kambing (mengibas lincah!)
  const ekorGrup = buatGrup(0, 0.68, -0.40);
  elips(ekorGrup, 0.048, 0.72, 1.45, 0.55, aksen, 0, 0.05, -0.04, -0.58, 0, 0, 8, 7);

  g.userData.animTernak = {
    jenis: 'kambing',
    badanGrup,
    kepalaGrup,
    ekorGrup,
    telingaArr,
    kakiArr,
    baseBadanY: 0.58,
    fase: ((opsi.x || 0) * 1.73 + (opsi.z || 0) * 2.19) % 6.28
  };
}, { tipe: 'alam' });

