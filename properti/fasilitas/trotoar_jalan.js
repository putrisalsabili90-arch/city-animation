// Properti fasilitas: Jalan khusus pejalan kaki (trotoar ubin tepi jalan + bollard pengaman)
tambahProperti('trotoarJalan', (g, opsi, { kotak, tabung, lisHS, flensaHS }) => {
  const panjang = opsi.panjang || 6.0;
  const lebar = opsi.lebar || 2.0;
  const kanstin = 0x64748b;
  const ubinUtama = 0x8d959d; // pavement kontras malam, pool amber terbaca
  const ubinGaris = 0x646d75;
  const jalurPemandu = 0xfacc15;

  // Pelat trotoar tinggi + kanstin pembatas terhadap badan jalan aspal
  kotak(g, lebar, 0.18, panjang, kanstin, 0, 0.09, 0);
  kotak(g, lebar - 0.18, 0.04, panjang - 0.06, ubinUtama, 0, 0.19, 0);
  // Jalur pemandu disabilitas kuning di sisi dalam
  kotak(g, 0.24, 0.015, panjang - 0.10, jalurPemandu, -lebar * 0.22, 0.215, 0);

  // Nat ubin berkala & bollard pembatas pelindung pejalan kaki
  const seg = Math.max(4, Math.floor(panjang / 1.0));
  for (let i = 1; i < seg; i++) {
    const pz = -panjang * 0.5 + i * (panjang / seg);
    kotak(g, lebar - 0.20, 0.012, 0.03, ubinGaris, 0, 0.212, pz);
  }
  for (const sz of [-1, 1]) {
    tabung(g, 0.055, 0.065, 0.72, 8, 0x334155, -lebar * 0.42, 0.52, sz * (panjang * 0.38));
    tabung(g, 0.060, 0.060, 0.10, 8, 0xfacc15, -lebar * 0.42, 0.78, sz * (panjang * 0.38));
    // Hard surface Tahap 5 dunia: flensa baut kaki bollard
    flensaHS(g, 0.11, 0x475569, -lebar * 0.42, 0.225, sz * (panjang * 0.38), { baut: 4 });
  }
  // Hard surface Tahap 5: lis chamfer tepi kanstin menghadap jalan
  const lisKanstin = lisHS(g, panjang - 0.08, kanstin, -lebar * 0.5 + 0.02, 0.20, 0, { tinggi: 0.05, dalam: 0.09, warnaAtas: 0x9aa7b4 });
  lisKanstin.rotation.y = Math.PI / 2;
}, { tipe: 'fasilitas' });

