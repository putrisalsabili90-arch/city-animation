// Animasi Petugas Menyapu Pinggir Jalan (animasi/aktivitas/menyapu_jalan.js)
// Ayunan sapuJalan lebar menyilang di depan badan dengan langkah kecil bergeser.
tambahAnimasi('menyapu_jalan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const sapu = Math.sin(w * 3.4);
  const ayun = Math.cos(w * 3.4);
  s.pinggul.position.set(sapu * 0.04, 0.96 + Math.abs(ayun) * 0.015, 0);
  s.pinggul.rotation.y = sapu * 0.16;
  s.badan.rotation.set(0.24, sapu * 0.24, sapu * 0.04);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.26, sapu * 0.18, 0);
  s.kakiKiri.paha.rotation.set(-0.14 + ayun * 0.08, 0, 0.05);
  s.kakiKiri.lutut.rotation.set(0.26, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.14 - ayun * 0.08, 0, -0.05);
  s.kakiKanan.lutut.rotation.set(0.26, 0, 0);
  // Tangan kanan memegang gagang bawah, tangan kiri di puncak gagang sapuJalan
  s.lenganKanan.bahu.rotation.set(-0.68 + sapu * 0.28, 0.14, -0.22 + sapu * 0.26);
  s.lenganKanan.siku.rotation.set(-0.78 - ayun * 0.10, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.56 - sapu * 0.22, -0.14, 0.18 + sapu * 0.20);
  s.lenganKiri.siku.rotation.set(-0.92 + ayun * 0.08, 0, 0);
});

