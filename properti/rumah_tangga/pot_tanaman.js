// Properti pot tanaman hias: pot beton berbingkai, tanah gelap, tangkai hijau
// bercabang, daun oval berurat, dan bunga berwarna berkelopak + putik.
tambahProperti('potTanaman', (g, opsi, { kotak, tabung, bola, daun }) => {
  const potWarna = opsi.warnaPot || 0xd8d3c8;
  const paletBunga = [0xe84393, 0xf59e0b, 0xef4444, 0xa855f7, 0xfacc15, 0xffffff];

  // Pot berbingkai: alas, badan, bibir atas, lis sudut + tanah gelap di permukaan
  kotak(g, 0.90, 0.08, 0.90, 0x8f9499, 0, 0.04, 0);
  kotak(g, 0.76, 0.46, 0.76, potWarna, 0, 0.31, 0);
  kotak(g, 0.86, 0.09, 0.86, 0xbab4a8, 0, 0.565, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    kotak(g, 0.07, 0.46, 0.07, 0xa8a294, sx * 0.365, 0.31, sz * 0.365);
  kotak(g, 0.72, 0.05, 0.72, 0x3d2a18, 0, 0.60, 0);
  for (let i = 0; i < 7; i++) // gumpalan tanah
    bola(g, 0.045, 6, 5, i % 2 ? 0x4b3624 : 0x2f2013,
      Math.cos(i * 2.4) * 0.22, 0.625, Math.sin(i * 2.4) * 0.22);

  // Rumpun tanaman: tangkai bercabang, daun oval, bunga di ujung tangkai
  const rumpun = [
    [0, 0, 1.02], [-0.20, 0.14, 0.86], [0.21, -0.10, 0.90],
    [0.06, 0.22, 0.78], [-0.14, -0.20, 0.82], [0.24, 0.16, 0.74]
  ];
  rumpun.forEach(([px, pz, tinggi], i) => {
    const tangkai = tabung(g, 0.016, 0.028, tinggi, 6, 0x3e7d33, px * 0.55, 0.62 + tinggi / 2, pz * 0.55);
    tangkai.rotation.z = -px * 0.9; tangkai.rotation.x = pz * 0.9;
    const cabang = tabung(g, 0.010, 0.016, 0.34, 5, 0x4d9e3d,
      px + 0.09, 0.62 + tinggi * 0.72, pz);
    cabang.rotation.z = -0.85;
    for (let d = 0; d < 6; d++) {
      const t = 0.35 + d * 0.13, a = i * 1.7 + d * 2.4;
      daun(g, {
        panjang: 0.20, lebar: 0.09, warna: d % 2 ? 0x2f7d32 : 0x43a047,
        x: px * (0.4 + t * 0.6) + Math.cos(a) * 0.13,
        y: 0.62 + tinggi * t,
        z: pz * (0.4 + t * 0.6) + Math.sin(a) * 0.13,
        ry: -a, rx: 0.55, rz: 0.35
      });
    }
    const fx = px * 1.05, fy = 0.66 + tinggi, fz = pz * 1.05;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + i;
      const kelopak = bola(g, 0.055, 7, 5, paletBunga[i % paletBunga.length],
        fx + Math.cos(a) * 0.062, fy, fz + Math.sin(a) * 0.062);
      kelopak.scale.set(1.25, 0.38, 0.8); kelopak.rotation.y = -a;
    }
    bola(g, 0.034, 7, 5, 0xf59e0b, fx, fy + 0.018, fz);
    bola(g, 0.038, 7, 5, paletBunga[(i + 2) % paletBunga.length],
      px + 0.23, 0.62 + tinggi * 0.72 + 0.13, pz);
  });
  g.userData.dapatDigeser = true;
  g.userData.massa = 45;
});
