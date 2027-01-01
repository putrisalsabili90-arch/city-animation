// Animasi Tukang Mie Ayam Mendorong Gerobak (animasi/aktivitas/dorong_gerobak_mie_ayam.js)
// Langkah mantap mendorong kedua stang gerobak Mie Ayam sambil menoleh ramah.
tambahAnimasi('dorong_gerobak_mie_ayam', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 4.3);

  s.pinggul.position.set(0, 0.96 + Math.abs(langkah) * 0.028, 0);
  s.pinggul.rotation.y = langkah * 0.07;
  s.badan.rotation.set(0.20, -langkah * 0.06, 0);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.05, Math.sin(w * 0.85) * 0.28, Math.sin(w * 1.4) * 0.04);
  }
  s.kakiKiri.paha.rotation.set(langkah * 0.44 - 0.07, 0, 0.03);
  s.kakiKiri.lutut.rotation.set(Math.max(0.10, -langkah * 0.36 + 0.16), 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.44 - 0.07, 0, -0.03);
  s.kakiKanan.lutut.rotation.set(Math.max(0.10, langkah * 0.36 + 0.16), 0, 0);

  s.lenganKanan.bahu.rotation.set(-1.14 + Math.abs(langkah) * 0.03, 0.05, -0.10);
  s.lenganKanan.siku.rotation.set(-0.38, 0, 0);
  s.lenganKiri.bahu.rotation.set(-1.14 + Math.abs(langkah) * 0.03, -0.05, 0.10);
  s.lenganKiri.siku.rotation.set(-0.38, 0, 0);
});

