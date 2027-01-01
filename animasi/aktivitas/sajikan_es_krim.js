// Animasi Tukang Es Krim Menyajikan Cone Es Krim (animasi/aktivitas/sajikan_es_krim.js)
// Mengambil scoop es krim dari box pendingin lalu mengulurkannya dengan riang sambil melambai.
tambahAnimasi('sajikan_es_krim', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const siklus = w % 4.0;
  const ulur = siklus > 1.8 && siklus < 3.4 ? Math.sin(((siklus - 1.8) / 1.6) * Math.PI) : 0;
  const scoop = Math.sin(w * 4.2);

  s.pinggul.position.set(0, 0.96 + Math.sin(w * 2.0) * 0.016, 0);
  s.pinggul.rotation.y = Math.sin(w * 0.9) * 0.09;
  s.badan.rotation.set(0.12 - ulur * 0.05, Math.sin(w * 1.1) * 0.10, 0);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.10 - ulur * 0.12, Math.sin(w * 0.9) * 0.24, Math.sin(w * 1.5) * 0.04);
  }
  s.kakiKiri.paha.rotation.set(-0.04, 0, 0.04);
  s.kakiKiri.lutut.rotation.set(0.08, 0, 0);
  s.kakiKanan.paha.rotation.set(0.04, 0, -0.04);
  s.kakiKanan.lutut.rotation.set(0.06, 0, 0);

  if (ulur > 0.05) {
    // Mengulurkan cone es krim kepada pembeli dengan senyum ceria
    s.lenganKanan.bahu.rotation.set(-1.35 * ulur - 0.35 * (1 - ulur), 0.16, -0.18);
    s.lenganKanan.siku.rotation.set(-0.52, 0, 0);
    s.lenganKiri.bahu.rotation.set(-0.45 + Math.sin(w * 6.0) * 0.18 * ulur, -0.14, 0.35 * ulur + 0.12);
    s.lenganKiri.siku.rotation.set(-0.75, 0, 0);
  } else {
    // Mengambil scoop es krim dari freezer box
    s.lenganKanan.bahu.rotation.set(-1.05 + scoop * 0.14, 0.15, -0.15);
    s.lenganKanan.siku.rotation.set(-0.88 - scoop * 0.24, 0, 0);
    s.lenganKiri.bahu.rotation.set(-0.86, -0.16, 0.14);
    s.lenganKiri.siku.rotation.set(-0.96, 0, 0);
  }
});

