// Properti pasar: peti kayu buah musiman (mangga, rambutan, durian mini) beda dari sayur harian
tambahProperti('buahMusiman', (g, opsi, { kotak, bola }) => {
  kotak(g, 1.30, 0.06, 0.82, 0x8f5d38, 0, 0.03, 0);
  for (const sx of [-1, 1]) kotak(g, 0.06, 0.30, 0.82, 0xa9743f, sx * 0.62, 0.18, 0);
  for (const sz of [-1, 1]) kotak(g, 1.30, 0.30, 0.06, 0xa9743f, 0, 0.18, sz * 0.38);
  kotak(g, 0.05, 0.30, 0.76, 0x8f5d38, -0.08, 0.18, 0); // sekat peti
  // mangga kuning lonjong kiri
  for (let i = 0; i < 6; i++) {
    const m = bola(g, 0.085, 10, 8, i % 2 ? 0xf59e0b : 0xfbbf24, -0.42 + (i % 3) * 0.17, 0.34, -0.16 + Math.floor(i / 3) * 0.30);
    m.scale.set(1.25, 0.85, 0.9);
  }
  // rambutan merah berambut kanan atas
  for (let i = 0; i < 6; i++) {
    const x = 0.16 + (i % 3) * 0.16, z = -0.20 + Math.floor(i / 3) * 0.16;
    bola(g, 0.065, 10, 8, 0xdc2626, x, 0.35, z);
    for (let r = 0; r < 5; r++) kotak(g, 0.015, 0.07, 0.015, 0x991b1b, x + (r - 2) * 0.03, 0.42, z + ((r % 2) - 0.5) * 0.06);
  }
  // durian berduri kanan bawah
  for (let i = 0; i < 3; i++) {
    const x = 0.14 + i * 0.20;
    const d = bola(g, 0.10, 10, 8, 0x65a30d, x, 0.34, 0.22);
    d.scale.set(1.15, 0.9, 0.95);
    for (let r = 0; r < 6; r++) kotak(g, 0.02, 0.06, 0.02, 0x3f6212, x + (r % 3 - 1) * 0.06, 0.43, 0.22 + (Math.floor(r / 3) - 0.5) * 0.08);
  }
}, { tipe: 'pasar' });
