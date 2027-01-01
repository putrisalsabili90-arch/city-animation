// Properti Sapu Jalan Lebar ('sapuJalan', untuk Petugas Penyapu Pinggir Jalan)
tambahProperti('sapuJalan', (g, opsi, { kotak, tabung }) => {
  // Gagang kayu panjang + kepala sapu lebar kuning-hijau + deretan bulu sapu gelap
  tabung(g, 0.022, 0.024, 1.38, 7, 0xb07d4f, 0, 0.72, 0);
  kotak(g, 0.42, 0.07, 0.09, 0x15803d, 0, 0.10, 0);
  kotak(g, 0.40, 0.16, 0.08, 0x92400e, 0, 0.02, 0);
  for (let i = -3; i <= 3; i++) {
    kotak(g, 0.042, 0.18, 0.09, i % 2 === 0 ? 0x78350f : 0x5c2b0e, i * 0.056, -0.02, 0);
  }
}, { tipe: 'peralatan' });

