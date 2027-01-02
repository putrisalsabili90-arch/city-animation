// Properti pasar: nampan kue jajanan pasar warna-warni (klepon, lapis, lemper, dadar gulung)
tambahProperti('jajananPasar', (g, opsi, { kotak, tabung, bola }) => {
  kotak(g, 1.30, 0.05, 0.80, 0x9a3412, 0, 0.03, 0);
  kotak(g, 1.20, 0.03, 0.70, 0x65a30d, 0, 0.07, 0); // alas daun pisang
  // klepon hijau berbalut kelapa
  for (let i = 0; i < 6; i++) {
    bola(g, 0.055, 10, 8, 0x22c55e, -0.48 + (i % 3) * 0.14, 0.13, -0.20 + Math.floor(i / 3) * 0.15);
    bola(g, 0.030, 8, 6, 0xffffff, -0.48 + (i % 3) * 0.14, 0.17, -0.20 + Math.floor(i / 3) * 0.15);
  }
  // kue lapis merah-putih bertumpuk
  for (let s = 0; s < 3; s++) for (let l = 0; l < 4; l++)
    kotak(g, 0.16, 0.035, 0.16, l % 2 ? 0xffffff : 0xef4444, -0.05 + s * 0.02, 0.10 + l * 0.037, -0.18 + s * 0.20);
  // lemper bungkus daun memanjang
  for (let i = 0; i < 4; i++) {
    const lemper = tabung(g, 0.045, 0.045, 0.34, 10, 0x4d7c0f, 0.38, 0.12, -0.24 + i * 0.14);
    lemper.rotation.z = Math.PI / 2;
    kotak(g, 0.03, 0.10, 0.10, 0xf5efe6, 0.38, 0.12, -0.24 + i * 0.14);
  }
  // dadar gulung hijau di baris depan
  for (let i = 0; i < 4; i++) {
    const dadar = tabung(g, 0.05, 0.05, 0.26, 10, 0x16a34a, -0.42 + i * 0.28, 0.12, 0.26);
    dadar.rotation.z = Math.PI / 2;
  }
}, { tipe: 'pasar' });
