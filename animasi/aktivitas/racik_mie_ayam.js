// Animasi Tukang Mie Ayam Meracik & Mengocok Saringan Mie (animasi/aktivitas/racik_mie_ayam.js)
// Tangan kanan mengocok saringan mie rebus naik-turun di atas dandang,
// tangan kiri menuang bumbu kecap & minyak ayam ke dalam mangkok.
tambahAnimasi('racik_mie_ayam', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const kocok = Math.sin(w * 9.5);
  const bumbu = Math.sin(w * 2.2);

  s.pinggul.position.set(0, 0.96 + Math.abs(kocok) * 0.012, 0);
  s.pinggul.rotation.y = Math.sin(w * 1.1) * 0.09;
  s.badan.rotation.set(0.16, Math.sin(w * 1.4) * 0.10, 0);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.20, Math.sin(w * 0.9) * 0.20, 0);
  }
  s.kakiKiri.paha.rotation.set(-0.05, 0, 0.04);
  s.kakiKiri.lutut.rotation.set(0.10, 0, 0);
  s.kakiKanan.paha.rotation.set(0.05, 0, -0.04);
  s.kakiKanan.lutut.rotation.set(0.08, 0, 0);

  // Tangan kanan mengocok saringan mie di atas dandang
  s.lenganKanan.bahu.rotation.set(-1.18 + kocok * 0.14, 0.14, -0.16);
  s.lenganKanan.siku.rotation.set(-0.92 - kocok * 0.28, 0, 0);
  // Tangan kiri menuang kecap/minyak ayam ke mangkok
  s.lenganKiri.bahu.rotation.set(-0.96 + bumbu * 0.10, -0.22, 0.14);
  s.lenganKiri.siku.rotation.set(-1.02 + bumbu * 0.22, 0, 0);
});

