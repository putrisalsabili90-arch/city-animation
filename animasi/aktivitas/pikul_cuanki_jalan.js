// Animasi Tukang Cuanki Berjalan Memikul Tanggungan (animasi/aktivitas/pikul_cuanki_jalan.js)
// Langkah lincah memikul bambu tanggungan Cuanki di bahu kanan,
// tangan kanan menahan batang depan pikulan, tangan kiri mengayun seimbang.
tambahAnimasi('pikul_cuanki_jalan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 4.9);

  // Pantulan ritmis kaki & pikulan bambu
  s.pinggul.position.set(0, 0.94 + Math.abs(langkah) * 0.042, 0);
  s.pinggul.rotation.y = langkah * 0.08;
  s.badan.rotation.set(0.08, -langkah * 0.06, -0.06 + Math.sin(w * 2.45) * 0.025);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.04, Math.sin(w * 0.8) * 0.26, 0.03);
  }
  s.kakiKiri.paha.rotation.set(langkah * 0.50, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(Math.max(0.08, -langkah * 0.42 + 0.16), 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.50, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(Math.max(0.08, langkah * 0.42 + 0.16), 0, 0);

  // Tangan kanan diangkat menggenggam bambu tanggungan di depan bahu kanan
  s.lenganKanan.bahu.rotation.set(-0.95 + Math.abs(langkah) * 0.05, 0.18, -0.26);
  s.lenganKanan.siku.rotation.set(-1.18, 0, 0);
  // Tangan kiri mengayun menjaga keseimbangan (kadang memukul sendok/mangkok)
  s.lenganKiri.bahu.rotation.set(-langkah * 0.46 - 0.10, -0.06, 0.18);
  s.lenganKiri.siku.rotation.set(-0.42 - Math.max(0, langkah) * 0.25, 0, 0);
});

