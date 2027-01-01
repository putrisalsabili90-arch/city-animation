// Properti Tumpukan Sampah Jalanan / Selokan ('tumpukanSampah')
// Kantong kresek hitam/biru terikat, kardus penyok, & botol plastik berserakan.
tambahProperti('tumpukanSampah', (g, opsi, { kotak, tabung, bola }) => {
  const b1 = bola(g, 0.24, 9, 7, 0x1f2937, -0.18, 0.20, 0.05);
  if (b1 && b1.scale) b1.scale.set(1.05, 0.92, 0.95);
  const b2 = bola(g, 0.20, 9, 7, 0x1d4ed8, 0.18, 0.17, -0.08);
  if (b2 && b2.scale) b2.scale.set(0.98, 0.86, 1.02);
  // Ikat atas kresek
  tabung(g, 0.04, 0.07, 0.10, 6, 0x111827, -0.18, 0.42, 0.05);
  tabung(g, 0.035, 0.06, 0.09, 6, 0x1e40af, 0.18, 0.34, -0.08);
  // Kardus bekas & botol plastik
  const kd = kotak(g, 0.38, 0.22, 0.30, 0xb08968, 0.04, 0.11, 0.24);
  if (kd && kd.rotation) kd.rotation.y = 0.42;
  const btl = tabung(g, 0.045, 0.045, 0.19, 7, 0xbae6fd, -0.32, 0.045, 0.28);
  if (btl && btl.rotation) btl.rotation.z = Math.PI / 2;
}, { tipe: 'alam' });

