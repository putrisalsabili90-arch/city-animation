// Animasi Tukang Bakso Meracik & Menyendok Kuah (animasi/aktivitas/racik_bakso.js)
// Berdiri di belakang gerobak: tangan kiri memegang mangkok, tangan kanan
// menyendok kuah bakso hangat dari dandang ke dalam mangkok secara ritmis.
tambahAnimasi('racik_bakso', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const ayun = Math.sin(w * 2.8);
  const tuang = Math.max(0, Math.sin(w * 1.4));

  s.pinggul.position.set(0, 0.96 + Math.sin(w * 1.6) * 0.012, 0);
  s.pinggul.rotation.y = Math.sin(w * 0.8) * 0.08;
  s.badan.rotation.set(0.14 + tuang * 0.05, Math.sin(w * 1.1) * 0.12, 0);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.18 - tuang * 0.06, Math.sin(w * 0.7) * 0.18, 0);
  }
  s.kakiKiri.paha.rotation.set(-0.04, 0, 0.04);
  s.kakiKiri.lutut.rotation.set(0.08, 0, 0);
  s.kakiKanan.paha.rotation.set(0.04, 0, -0.04);
  s.kakiKanan.lutut.rotation.set(0.06, 0, 0);

  // Tangan kiri menopang mangkok bakso
  s.lenganKiri.bahu.rotation.set(-0.92, -0.22, 0.14);
  s.lenganKiri.siku.rotation.set(-1.05, 0, 0);
  // Tangan kanan menyendok & menuangkan kuah panas
  s.lenganKanan.bahu.rotation.set(-1.12 - tuang * 0.25 + ayun * 0.08, 0.18 - tuang * 0.24, -0.18);
  s.lenganKanan.siku.rotation.set(-0.85 + ayun * 0.35, 0, 0);
});

