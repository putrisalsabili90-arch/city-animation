// Properti alam jalan: tanaman hias trotoar & median — bak beton berbingkai,
// tanah gelap, tangkai bercabang, daun oval berurat, bunga berkelopak + putik.
tambahProperti('tanamanJalan', (g, opsi, { kotak, tabung, bola, daun }) => {
  const panjang = opsi.panjang || 1.6;
  const paletBunga = [0xe84393, 0xfacc15, 0xef4444, 0xa855f7, 0xffffff];

  // Bak beton berbingkai + tanah gelap di permukaan
  kotak(g, panjang + 0.08, 0.07, 0.70, 0x646c74, 0, 0.035, 0);
  kotak(g, panjang, 0.34, 0.62, 0x7c838a, 0, 0.20, 0);
  kotak(g, panjang + 0.06, 0.07, 0.68, 0x9aa2a9, 0, 0.385, 0);
  kotak(g, panjang - 0.12, 0.05, 0.50, 0x3d2a18, 0, 0.415, 0);
  for (let i = 0; i < 6; i++)
    bola(g, 0.04, 6, 5, i % 2 ? 0x4b3624 : 0x2f2013,
      -panjang * 0.38 + i * panjang * 0.15, 0.44, (i % 2 ? 0.12 : -0.12));

  // Rumpun bertangkai sepanjang bak
  const jumlah = Math.max(3, Math.round(panjang / 0.45));
  for (let i = 0; i < jumlah; i++) {
    const px = -panjang * 0.36 + (jumlah > 1 ? i * ((panjang * 0.72) / (jumlah - 1)) : 0);
    const pz = (i % 2 ? 0.08 : -0.08), tinggi = 0.42 + (i % 3) * 0.09;
    const tangkai = tabung(g, 0.013, 0.022, tinggi, 6, 0x3e7d33, px, 0.44 + tinggi / 2, pz);
    tangkai.rotation.z = (i % 2 ? -0.10 : 0.10);
    const cabang = tabung(g, 0.008, 0.013, 0.26, 5, 0x4d9e3d, px + 0.07, 0.44 + tinggi * 0.7, pz);
    cabang.rotation.z = -0.85;
    for (let d = 0; d < 5; d++) {
      const a = i * 1.9 + d * 2.5;
      daun(g, {
        panjang: 0.17, lebar: 0.08, warna: d % 2 ? 0x2f7d32 : 0x43a047,
        x: px + Math.cos(a) * 0.11, y: 0.52 + tinggi * (0.3 + d * 0.16),
        z: pz + Math.sin(a) * 0.11, ry: -a, rx: 0.55, rz: 0.35
      });
    }
    const fy = 0.48 + tinggi;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + i;
      const kelopak = bola(g, 0.048, 7, 5, paletBunga[i % paletBunga.length],
        px + Math.cos(a) * 0.054, fy, pz + Math.sin(a) * 0.054);
      kelopak.scale.set(1.25, 0.38, 0.8); kelopak.rotation.y = -a;
    }
    bola(g, 0.030, 7, 5, 0xf59e0b, px, fy + 0.016, pz);
    bola(g, 0.034, 7, 5, paletBunga[(i + 2) % paletBunga.length],
      px + 0.18, 0.44 + tinggi * 0.7 + 0.11, pz);
  }
}, { tipe: 'alam' });
