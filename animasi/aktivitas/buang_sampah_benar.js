// Animasi Warga Membuang Sampah dengan Benar ke Tempat Sampah (animasi/aktivitas/buang_sampah_benar.js)
// Mengangkat tutup tempatSampah dengan tangan kiri lalu menjatuhkan sampah dengan tangan kanan.
tambahAnimasi('buang_sampah_benar', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const fase = (Math.sin(w * 2.6) + 1) * 0.5;
  s.pinggul.position.set(0, 0.98 - fase * 0.03, 0);
  s.pinggul.rotation.y = 0;
  s.badan.rotation.set(0.14 + fase * 0.10, -0.06, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.24, 0, 0);
  s.kakiKiri.paha.rotation.set(-0.06, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(0.12, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.06, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(0.12, 0, 0);
  // Tangan kanan mengayun menjatuhkan sampah masuk ke tong
  s.lenganKanan.bahu.rotation.set(-0.95 - fase * 0.45, 0.10, -0.08);
  s.lenganKanan.siku.rotation.set(-0.62 + fase * 0.35, 0, 0);
  // Tangan kiri menahan/membuka tutup tong
  s.lenganKiri.bahu.rotation.set(-0.78 - fase * 0.25, -0.08, 0.12);
  s.lenganKiri.siku.rotation.set(-0.48, 0, 0);
});

