// Animasi Pekerja Mendorong Gerobak Sampah (animasi/aktivitas/dorong_gerobak_sampah.js)
// Tubuh sedikit condong ke depan, kedua tangan menggenggam gagang gerobak, langkah mantap.
tambahAnimasi('dorong_gerobak_sampah', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 4.4);
  s.pinggul.position.set(0, 0.96 + Math.abs(langkah) * 0.025, 0);
  s.pinggul.rotation.y = langkah * 0.06;
  s.badan.rotation.set(0.22, -langkah * 0.05, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.10, 0, 0);
  s.kakiKiri.paha.rotation.set(langkah * 0.42 - 0.08, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(Math.max(0.12, -langkah * 0.36 + 0.18), 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.42 - 0.08, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(Math.max(0.12, langkah * 0.36 + 0.18), 0, 0);
  s.lenganKanan.bahu.rotation.set(-1.12 + Math.abs(langkah) * 0.03, 0.05, -0.10);
  s.lenganKanan.siku.rotation.set(-0.38, 0, 0);
  s.lenganKiri.bahu.rotation.set(-1.12 + Math.abs(langkah) * 0.03, -0.05, 0.10);
  s.lenganKiri.siku.rotation.set(-0.38, 0, 0);
});

