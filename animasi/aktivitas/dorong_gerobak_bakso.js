// Animasi Tukang Bakso Mendorong Gerobak (animasi/aktivitas/dorong_gerobak_bakso.js)
// Tubuh sedikit condong ke depan, tangan kiri memegang stang gerobak,
// dan tangan kanan berkala mengetuk mangkok/sendok ("ting! ting!") memanggil pembeli.
tambahAnimasi('dorong_gerobak_bakso', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 4.2);
  const ketukFase = w % 3.6;
  const sedangKetuk = ketukFase > 2.1 && ketukFase < 3.2;
  const ketuk = sedangKetuk ? Math.sin(w * 16.0) * 0.24 : 0;

  s.pinggul.position.set(0, 0.96 + Math.abs(langkah) * 0.025, 0);
  s.pinggul.rotation.y = langkah * 0.06;
  s.badan.rotation.set(0.18, -langkah * 0.05, 0);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.06, Math.sin(w * 0.9) * 0.22, 0);
  }
  s.kakiKiri.paha.rotation.set(langkah * 0.42 - 0.06, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(Math.max(0.10, -langkah * 0.34 + 0.16), 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.42 - 0.06, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(Math.max(0.10, langkah * 0.34 + 0.16), 0, 0);

  s.lenganKiri.bahu.rotation.set(-1.12 + Math.abs(langkah) * 0.03, -0.05, 0.10);
  s.lenganKiri.siku.rotation.set(-0.40, 0, 0);
  if (sedangKetuk) {
    // Tangan kanan diangkat sedikit mengetuk mangkok/sendok ("ting! ting!")
    s.lenganKanan.bahu.rotation.set(-1.32 + ketuk * 0.4, 0.28, -0.22);
    s.lenganKanan.siku.rotation.set(-1.15 - ketuk * 0.65, 0, 0);
  } else {
    s.lenganKanan.bahu.rotation.set(-1.12 + Math.abs(langkah) * 0.03, 0.05, -0.10);
    s.lenganKanan.siku.rotation.set(-0.40, 0, 0);
  }
});

