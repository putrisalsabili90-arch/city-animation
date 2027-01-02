// Animasi Tukang Cuanki Berjalan Memikul Tanggungan (animasi/aktivitas/pikul_cuanki_jalan.js)
// Langkah pendek hati-hati menjaga keseimbangan pikulan kayu di bahu kanan:
// tangan kanan menggenggam pikulan di depan bahu, tangan kiri mengayun
// berlawanan langkah sebagai penyeimbang, badan condong ringan ke beban.
tambahAnimasi('pikul_cuanki_jalan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 4.2);
  const pantul = Math.abs(Math.cos(w * 4.2));

  // Pantulan lembut seirama langkah, pinggul berputar kecil menjaga beban
  s.pinggul.position.set(0, 0.94 + pantul * 0.030, 0);
  s.pinggul.rotation.y = langkah * 0.07;
  s.pinggul.rotation.z = Math.sin(w * 4.2) * 0.022;
  // Badan condong ke depan dan miring menjauhi beban di bahu kanan
  s.badan.rotation.set(0.10 + pantul * 0.015, -langkah * 0.05, 0.055 + Math.sin(w * 2.1) * 0.018);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.03, Math.sin(w * 0.7) * 0.30, -0.02);
  }
  // Langkah pendek, lutut menekuk menyerap goyangan pikulan
  s.kakiKiri.paha.rotation.set(langkah * 0.42, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(Math.max(0.10, -langkah * 0.38 + 0.18), 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.42, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(Math.max(0.10, langkah * 0.38 + 0.18), 0, 0);

  // Tangan kanan terangkat menggenggam pikulan kayu di depan bahu kanan,
  // ikut menekan turun-naik kecil mengikuti lenturan pikulan
  // Genggaman terkunci di pikulan: pose tetap, hanya ikut lenturan sangat kecil
  s.lenganKanan.bahu.rotation.set(-1.04 + pantul * 0.012, 0.22, -0.30);
  s.lenganKanan.siku.rotation.set(-1.30, 0, 0);
  // Tangan kiri mengayun berlawanan langkah sebagai penyeimbang
  s.lenganKiri.bahu.rotation.set(langkah * 0.44 - 0.06, -0.08, 0.20);
  s.lenganKiri.siku.rotation.set(-0.38 - Math.max(0, -langkah) * 0.30, 0, 0);
});
