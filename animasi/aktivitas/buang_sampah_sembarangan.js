// Animasi Warga Membuang Sampah Sembarangan (animasi/aktivitas/buang_sampah_sembarangan.js)
// Menoleh kiri-kanan cepat lalu melemparkan bungkusan sampah ke jalan/selokan/sungai.
tambahAnimasi('buang_sampah_sembarangan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const siklus = w % 2.4;
  const lempar = siklus > 1.0 && siklus < 1.8 ? Math.sin(((siklus - 1.0) / 0.8) * Math.PI) : 0;
  const tengok = Math.sin(w * 3.8) * (1 - lempar);
  s.pinggul.position.set(0, 0.99, 0);
  s.pinggul.rotation.y = lempar * 0.28;
  s.badan.rotation.set(0.08 + lempar * 0.20, lempar * 0.22, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.08, tengok * 0.45, 0);
  s.kakiKiri.paha.rotation.set(-0.08 * lempar, 0, 0.04);
  s.kakiKiri.lutut.rotation.set(0.10, 0, 0);
  s.kakiKanan.paha.rotation.set(0.14 * lempar, 0, -0.04);
  s.kakiKanan.lutut.rotation.set(0.12, 0, 0);
  // Lemparan cepat tangan kanan ke samping/depan bawah
  s.lenganKanan.bahu.rotation.set(-0.35 - lempar * 1.15, 0.16, -0.25 - lempar * 0.25);
  s.lenganKanan.siku.rotation.set(-0.85 + lempar * 0.55, 0, 0);
  s.lenganKiri.bahu.rotation.set(0.08, 0, 0.14);
  s.lenganKiri.siku.rotation.set(-0.22, 0, 0);
});

