// Properti Tanggungan / Pikulan Cuanki ('pikulanCuanki', untuk Tukang Cuanki jalan kaki)
// Bambu pikulan melengkung di atas bahu (titik asal 0,0,0 = tumpuan pundak)
// dengan 2 wadah tergantung depan-belakang (sumbu Z) agar ramah melewati gang/setapak:
// - Depan (+Z): kotak kompor kayu & dandang kuah kaldu stainless steel + centong
// - Belakang (-Z): kotak etalase kaca isi tahu, siomay, batagor & pangsit cuanki + papan "CUANKI"
tambahProperti('pikulanCuanki', (g, opsi, { THREE, kotak, tabung, bola, cincin, kanvas }) => {
  const bambu = opsi.warnaBambu || 0xb5894b;
  const kayu = 0x78350f;
  const hijau = 0x15803d;
  const stainless = 0xdbe4ee;
  const tali = 0x92400e;
  const kacaOpt = { opacity: 0.36, depthWrite: false, side: THREE.DoubleSide };

  // Batang pikulan bambu melengkung halus (memanjang depan-belakang sumbu Z: -0.92..+0.92)
  const segBambu = 12;
  for (let i = 0; i < segBambu; i++) {
    const u0 = -1 + (2 * i) / segBambu;
    const u1 = -1 + (2 * (i + 1)) / segBambu;
    const um = (u0 + u1) * 0.5;
    const zMid = um * 0.90;
    const yMid = 0.04 - um * um * 0.085;
    const dy = (-2 * um * 0.085) / 0.90;
    const seg = tabung(g, 0.032, 0.032, 0.175, 8, i % 3 === 0 ? 0x9b7038 : bambu, 0, yMid, zMid);
    if (seg && seg.rotation) seg.rotation.x = Math.PI / 2 - Math.atan(dy);
  }
  // Bantalan kain merah di titik tumpuan pundak (0,0,0)
  kotak(g, 0.11, 0.035, 0.24, 0xdc2626, 0, 0.02, 0);

  // 4 Tali penggantung depan (+Z = +0.76) dan belakang (-Z = -0.76)
  // Ujung atas tiap tali bertemu rapat di simpul ikatan batang bambu (x=0, y=-0.02)!
  for (const sz of [-0.76, 0.76]) {
    const yAtas = -0.02;
    const yPalang = -0.545;
    const simpul = cincin(g, 0.038, 0.012, 6, 12, tali, 0, yAtas, sz);
    if (simpul && simpul.rotation) simpul.rotation.y = Math.PI / 2;
    const dY = yAtas - yPalang;
    const dX = 0.20;
    const lenTali = Math.hypot(dX, dY);
    const sudTali = Math.atan2(dX, dY);
    for (const sx of [-1, 1]) {
      const taliM = tabung(g, 0.011, 0.011, lenTali, 6, tali, sx * (dX * 0.5), (yAtas + yPalang) * 0.5, sz);
      if (taliM && taliM.rotation) taliM.rotation.z = sx * sudTali;
    }
    // Palang kayu gantungan atas kotak
    kotak(g, 0.44, 0.03, 0.05, kayu, 0, yPalang, sz);
    // Tali vertikal kecil menghubungkan palang ke dinding kotak
    for (const sx of [-0.20, 0.20]) {
      tabung(g, 0.010, 0.010, 0.14, 6, tali, sx, yPalang - 0.07, sz);
    }
  }

  // WADAH DEPAN (+Z): Kotak kompor kayu hijau & dandang kuah Cuanki stainless
  const yBox = -0.76;
  kotak(g, 0.46, 0.40, 0.46, hijau, 0, yBox, 0.76);
  kotak(g, 0.50, 0.04, 0.50, kayu, 0, yBox + 0.21, 0.76);
  // Dandang kuah stainless steel + tutup & pegangan
  tabung(g, 0.17, 0.16, 0.26, 12, stainless, 0, yBox + 0.34, 0.76);
  tabung(g, 0.175, 0.175, 0.025, 12, 0xe2e8f0, 0, yBox + 0.48, 0.76);
  kotak(g, 0.06, 0.03, 0.03, kayu, 0, yBox + 0.51, 0.76);
  // Botol kecap & sambal kecil di sudut kotak depan
  tabung(g, 0.024, 0.026, 0.13, 8, 0x451a03, -0.17, yBox + 0.29, 0.60);
  tabung(g, 0.024, 0.026, 0.13, 8, 0xdc2626, 0.17, yBox + 0.29, 0.60);

  // WADAH BELAKANG (-Z): Kotak etalase kaca Cuanki (tahu, siomay, batagor, mangkok)
  kotak(g, 0.46, 0.32, 0.46, kayu, 0, yBox - 0.04, -0.76);
  kotak(g, 0.48, 0.04, 0.48, hijau, 0, yBox + 0.13, -0.76);
  // Dinding kaca etalase atas
  kotak(g, 0.42, 0.28, 0.42, 0xe0f2fe, 0, yBox + 0.29, -0.76, kacaOpt);
  kotak(g, 0.46, 0.03, 0.46, hijau, 0, yBox + 0.44, -0.76);
  // Isi Cuanki warna-warni di dalam etalase
  for (let i = 0; i < 3; i++) {
    bola(g, 0.055, 8, 6, 0xfef3c7, -0.11 + i * 0.11, yBox + 0.22, -0.68); // siomay/pangsit
    kotak(g, 0.08, 0.08, 0.08, 0xd97706, -0.10 + i * 0.10, yBox + 0.21, -0.84); // batagor/tahu goreng
  }
  // Tumpukan mangkok di atas kotak belakang
  for (let m = 0; m < 3; m++) {
    tabung(g, 0.08, 0.055, 0.04, 10, 0xf8fafc, 0, yBox + 0.48 + m * 0.032, -0.76);
  }
  // Papan kecil "CUANKI" pada kedua sisi kotak belakang
  const gambarPapan = (ctx, w, h) => {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CUANKI', w / 2, h / 2);
  };
  const pKiri = kanvas(g, 0.44, 0.16, '#15803d', gambarPapan, -0.24, yBox - 0.02, -0.76, [256, 96]);
  if (pKiri && pKiri.rotation) pKiri.rotation.y = -Math.PI / 2;
  const pKanan = kanvas(g, 0.44, 0.16, '#15803d', gambarPapan, 0.24, yBox - 0.02, -0.76, [256, 96]);
  if (pKanan && pKanan.rotation) pKanan.rotation.y = Math.PI / 2;

  g.userData.adalahPikulanPedagang = true;
  g.userData.jenisPikulan = 'cuanki';
}, { tipe: 'peralatan' });

