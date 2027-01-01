// Properti Fasilitas Menara Pantau & Radio Tim SAR ('menaraPantauSar')
// Menara rangka baja kokoh oranye-putih: 4 kaki tebal berpenyangga diagonal dua tingkat,
// tangga akses, dek balkon berpagar, kabin pengawas berkaca berbingkai mullion + atap berlapis,
// antena komunikasi, piringan radar, & lampu suar merah.
tambahProperti('menaraPantauSar', (g, opsi, { THREE, kotak, tabung, kerucut }) => {
  const oranye = opsi.warna || 0xf97316;
  const oranyeTua = 0xc2410c;
  const putih = 0xf8fafc;
  const abu = 0x334155;
  const abuGelap = 0x27313d;
  const navy = 0x1e3a5f;
  const kacaOpt = { opacity: 0.42, depthWrite: false, side: THREE.DoubleSide };

  // Pondasi beton tebal berundak
  kotak(g, 4.1, 0.34, 4.1, abu, 0, 0.17, 0);
  kotak(g, 3.5, 0.30, 3.5, 0x475569, 0, 0.48, 0);

  // 4 kaki rangka baja tebal (y: 0.6 .. 7.3m) dengan sepatu pondasi
  for (const sx of [-1.28, 1.28]) {
    for (const sz of [-1.28, 1.28]) {
      tabung(g, 0.17, 0.21, 6.8, 10, oranye, sx, 3.95, sz);
      kotak(g, 0.55, 0.22, 0.55, abuGelap, sx, 0.72, sz);
    }
  }
  // Balok pengikat horizontal + penyangga diagonal silang dua tingkat, empat sisi
  const tingkat = [[1.5, 3.9], [3.9, 6.3]];
  for (const [y0, y1] of tingkat) {
    const ym = (y0 + y1) / 2;
    const diag = Math.hypot(2.56, y1 - y0);
    const sudut = Math.atan2(y1 - y0, 2.56);
    for (const s of [-1.28, 1.28]) {
      kotak(g, 2.72, 0.15, 0.15, putih, 0, y1, s);
      kotak(g, 0.15, 0.15, 2.72, putih, s, y1, 0);
      for (const arah of [-1, 1]) {
        const d1 = kotak(g, diag, 0.11, 0.11, oranyeTua, 0, ym, s);
        d1.rotation.z = arah * sudut;
        const d2 = kotak(g, 0.11, 0.11, diag, oranyeTua, s, ym, 0);
        d2.rotation.x = -arah * sudut;
      }
    }
  }
  kotak(g, 2.72, 0.16, 0.16, putih, 0, 7.28, 1.28);
  kotak(g, 2.72, 0.16, 0.16, putih, 0, 7.28, -1.28);
  kotak(g, 0.16, 0.16, 2.72, putih, 1.28, 7.28, 0);
  kotak(g, 0.16, 0.16, 2.72, putih, -1.28, 7.28, 0);

  // Tangga akses miring sisi selatan + pegangan
  const tangga = kotak(g, 0.85, 0.10, 7.6, abu, 0, 3.95, 2.55);
  tangga.rotation.x = 1.12;
  for (let i = 0; i < 9; i++) {
    kotak(g, 0.85, 0.07, 0.34, abuGelap, 0, 0.95 + i * 0.72, 4.55 - i * 0.50);
  }
  for (const sx of [-0.48, 0.48]) {
    const peg = kotak(g, 0.07, 0.07, 7.6, oranye, sx, 4.55, 2.55);
    peg.rotation.x = 1.12;
  }

  // Dek balkon + pagar keliling dua rel
  kotak(g, 3.9, 0.26, 3.9, abu, 0, 7.48, 0);
  kotak(g, 4.05, 0.12, 4.05, oranyeTua, 0, 7.34, 0);
  for (const s of [-1.86, 1.86]) {
    kotak(g, 3.8, 0.08, 0.08, oranye, 0, 8.42, s);
    kotak(g, 0.08, 0.08, 3.8, oranye, s, 8.42, 0);
    kotak(g, 3.8, 0.06, 0.06, putih, 0, 7.98, s);
    kotak(g, 0.06, 0.06, 3.8, putih, s, 7.98, 0);
    for (const p of [-1.86, -0.62, 0.62, 1.86]) {
      kotak(g, 0.09, 0.85, 0.09, navy, p, 8.02, s);
      kotak(g, 0.09, 0.85, 0.09, navy, s, 8.02, p);
    }
  }

  // Kabin pengawas: dinding bawah, kaca 360 berbingkai mullion, atap berlapis
  kotak(g, 2.55, 0.85, 2.55, putih, 0, 8.03, 0);
  kotak(g, 2.62, 0.22, 2.62, oranye, 0, 7.72, 0);
  kotak(g, 2.48, 1.25, 2.48, 0x9fd4ea, 0, 9.08, 0, kacaOpt);
  for (const s of [-1.26, 1.26]) {
    kotak(g, 2.62, 0.13, 0.13, navy, 0, 9.72, s);
    kotak(g, 0.13, 0.13, 2.62, navy, s, 9.72, 0);
    kotak(g, 2.62, 0.13, 0.13, navy, 0, 8.45, s);
    kotak(g, 0.13, 0.13, 2.62, navy, s, 8.45, 0);
    for (const p of [-1.26, -0.42, 0.42, 1.26]) {
      kotak(g, 0.10, 1.32, 0.10, navy, p, 9.08, s);
      kotak(g, 0.10, 1.32, 0.10, navy, s, 9.08, p);
    }
  }
  kotak(g, 3.25, 0.20, 3.25, navy, 0, 9.88, 0);
  kotak(g, 3.45, 0.16, 3.45, oranyeTua, 0, 10.04, 0);
  kotak(g, 2.5, 0.28, 2.5, abu, 0, 10.24, 0);

  // Antena radio, piringan radar, lampu suar merah di puncak
  tabung(g, 0.035, 0.06, 2.1, 8, putih, -0.7, 11.35, -0.7);
  tabung(g, 0.03, 0.05, 1.5, 8, putih, 0.85, 11.05, 0.6);
  const radar = kerucut(g, 0.55, 0.30, 14, putih, 0.55, 10.62, -0.55);
  radar.rotation.z = -0.85;
  tabung(g, 0.07, 0.07, 0.5, 8, abuGelap, 0.3, 10.45, -0.55);
  tabung(g, 0.12, 0.12, 0.20, 10, 0xef4444, -0.7, 12.48, -0.7, { emissive: 0xdc2626 });
  kotak(g, 0.7, 0.5, 0.35, abu, 0.9, 10.55, 0.85); // unit radio atap kabin
}, { tipe: 'fasilitas' });
