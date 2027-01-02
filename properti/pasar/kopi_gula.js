// Properti pasar: drum biji kopi, karung gula aren & balok gula merah
tambahProperti('kopiGula', (g, opsi, { kotak, tabung, bola }) => {
  // drum biji kopi terbuka
  tabung(g, 0.26, 0.28, 0.52, 16, 0x78350f, -0.38, 0.26, 0);
  tabung(g, 0.27, 0.27, 0.05, 16, 0x451a03, -0.38, 0.52, 0);
  const biji = bola(g, 0.22, 12, 8, 0x3b2314, -0.38, 0.55, 0);
  biji.scale.set(1, 0.4, 1);
  for (let i = 0; i < 8; i++) {
    const b = bola(g, 0.035, 8, 6, 0x5c3a21, -0.50 + (i % 4) * 0.09, 0.62, -0.08 + Math.floor(i / 4) * 0.14);
    b.scale.set(1.3, 0.6, 0.9);
  }
  kotak(g, 0.30, 0.16, 0.03, 0xf5efe6, -0.38, 0.30, 0.285);
  // karung gula pasir terbuka
  tabung(g, 0.22, 0.26, 0.42, 12, 0xd6c7a8, 0.18, 0.21, -0.12);
  const gula = bola(g, 0.18, 12, 8, 0xffffff, 0.18, 0.44, -0.12);
  gula.scale.set(1, 0.45, 1);
  // balok gula aren bertumpuk
  for (let i = 0; i < 6; i++) {
    const balok = tabung(g, 0.085, 0.085, 0.09, 12, i % 2 ? 0x92400e : 0xb45309,
      0.42 + (i % 2) * 0.05, 0.05 + Math.floor(i / 2) * 0.095, 0.18 - (i % 2) * 0.16);
    balok.rotation.y = i * 0.4;
  }
}, { tipe: 'pasar' });
