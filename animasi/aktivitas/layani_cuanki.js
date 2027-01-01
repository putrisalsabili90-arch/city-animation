// Animasi Tukang Cuanki Melayani & Menyendok (animasi/aktivitas/layani_cuanki.js)
// Berhenti menawarkan & menyendok cuanki/tahu/siomay hangat ke mangkok pembeli.
tambahAnimasi('layani_cuanki', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const sendok = Math.sin(w * 3.1);
  const tawar = Math.sin(w * 1.4);

  s.pinggul.position.set(0, 0.94 + Math.sin(w * 1.8) * 0.015, 0);
  s.pinggul.rotation.y = Math.sin(w * 0.9) * 0.10;
  s.badan.rotation.set(0.18, Math.sin(w * 1.2) * 0.10, -0.04);
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, 0.16, Math.sin(w * 0.8) * 0.22, 0);
  }
  s.kakiKiri.paha.rotation.set(-0.08, 0, 0.05);
  s.kakiKiri.lutut.rotation.set(0.14, 0, 0);
  s.kakiKanan.paha.rotation.set(0.06, 0, -0.05);
  s.kakiKanan.lutut.rotation.set(0.10, 0, 0);

  // Tangan kanan tetap menyangga pikulan & menyendok pelan
  s.lenganKanan.bahu.rotation.set(-0.96 + sendok * 0.10, 0.16, -0.20);
  s.lenganKanan.siku.rotation.set(-1.10 + sendok * 0.22, 0, 0);
  // Tangan kiri memegang mangkok / mengulurkan cuanki ke pembeli
  s.lenganKiri.bahu.rotation.set(-0.88 - Math.max(0, tawar) * 0.28, -0.18, 0.14);
  s.lenganKiri.siku.rotation.set(-0.96 + Math.max(0, tawar) * 0.35, 0, 0);
});

