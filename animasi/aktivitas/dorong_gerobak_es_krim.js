// Animasi Tukang Es Krim Mendorong Gerobak (animasi/aktivitas/dorong_gerobak_es_krim.js)
// Langkah riang mendorong gerobak es krim berpayung sambil sesekali
// menggoyangkan lonceng kuningan di stang kanan ("teng! teng!").
tambahAnimasi('dorong_gerobak_es_krim', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 4.6);
  const belFase = w % 3.2;
  const goyangBel = belFase > 1.8 && belFase < 2.8 ? Math.sin(w * 18.0) * 0.20 : 0;

  s.pinggul.position.set(0, 0.96 + Math.abs(langkah) * 0.032, 0);
  s.pinggul.rotation.y = langkah * 0.07;
  s.badan.rotation.set(0.16, -langkah * 0.05, Math.sin(w * 2.3) * 0.02);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.02, Math.sin(w * 1.0) * 0.30, Math.sin(w * 1.8) * 0.05);
  }
  s.kakiKiri.paha.rotation.set(langkah * 0.44 - 0.05, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(Math.max(0.08, -langkah * 0.36 + 0.14), 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.44 - 0.05, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(Math.max(0.08, langkah * 0.36 + 0.14), 0, 0);

  s.lenganKiri.bahu.rotation.set(-1.08 + Math.abs(langkah) * 0.03, -0.06, 0.10);
  s.lenganKiri.siku.rotation.set(-0.42, 0, 0);
  if (goyangBel !== 0) {
    s.lenganKanan.bahu.rotation.set(-1.24 + goyangBel * 0.35, 0.16, -0.18);
    s.lenganKanan.siku.rotation.set(-0.78 - goyangBel * 0.45, 0, 0);
  } else {
    s.lenganKanan.bahu.rotation.set(-1.08 + Math.abs(langkah) * 0.03, 0.06, -0.10);
    s.lenganKanan.siku.rotation.set(-0.42, 0, 0);
  }
});

