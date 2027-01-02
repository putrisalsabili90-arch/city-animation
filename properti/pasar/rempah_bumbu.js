// Properti pasar: karung terbuka berisi gundukan rempah berwarna + untaian cabai kering
tambahProperti('rempahBumbu', (g, opsi, { kotak, tabung, bola }) => {
  const karung = 0xb08954;
  const rempah = [
    [-0.42, 0xb91c1c], [0, 0xd97706], [0.42, 0x65a30d]
  ];
  for (const [x, warna] of rempah) {
    tabung(g, 0.20, 0.24, 0.34, 12, karung, x, 0.17, 0);
    tabung(g, 0.215, 0.215, 0.05, 12, 0x8a6a3b, x, 0.34, 0);
    const gundukan = bola(g, 0.17, 12, 8, warna, x, 0.38, 0);
    gundukan.scale.set(1, 0.55, 1);
    kotak(g, 0.16, 0.03, 0.05, 0xf5efe6, x, 0.20, 0.235);
  }
  // sendok takar kayu di gundukan tengah
  const sendok = kotak(g, 0.05, 0.03, 0.30, 0x8f5d38, 0.05, 0.47, 0.05);
  sendok.rotation.set(-0.5, 0.4, 0);
}, { tipe: 'pasar' });
