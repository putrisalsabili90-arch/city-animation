// Animasi Tukang Cuanki Melayani Pembeli (animasi/aktivitas/layani_cuanki.js)
// Berhenti melayani: tangan kiri memegang mangkok, tangan kanan menyendok
// cuanki dari panci kukusan, menggunting siomay, menuang kuah, lalu
// mengulurkan mangkok ke pembeli sambil mengangguk ramah. Siklus ±6 detik.
tambahAnimasi('layani_cuanki', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const fase = (w % 6.0) / 6.0;                       // 0..1 satu siklus layanan
  const halus = (a, b) => {
    const u = Math.max(0, Math.min(1, (fase - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const sendok = halus(0.05, 0.30) - halus(0.38, 0.55);   // menyendok dari panci
  const gunting = Math.sin(w * 9.0) * (halus(0.55, 0.62) - halus(0.72, 0.80));
  const ulur = halus(0.80, 0.90) - halus(0.96, 1.0);      // mengulurkan mangkok

  // Jongkok di samping pikulan yang sudah diturunkan ke tanah
  s.pinggul.position.set(0, 0.80 + Math.sin(w * 1.8) * 0.010, 0);
  s.pinggul.rotation.y = Math.sin(w * 0.6) * 0.06;
  s.badan.rotation.set(0.16 + sendok * 0.10 - ulur * 0.06, Math.sin(w * 0.8) * 0.08, 0.03);
  if (typeof aturTolehLeherKepala === 'function') {
    // Menunduk ke panci saat menyendok, menoleh ke pembeli saat mengulurkan
    aturTolehLeherKepala(s, 0.22 * sendok + 0.05, -0.25 * sendok + 0.30 * ulur + Math.sin(w * 0.7) * 0.08, 0);
  }
  s.kakiKiri.paha.rotation.set(-0.62, 0, 0.14);
  s.kakiKiri.lutut.rotation.set(0.85, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.38, 0, -0.12);
  s.kakiKanan.lutut.rotation.set(0.62, 0, 0);

  // Tangan kanan: menyendok melingkar di panci, lalu menggunting, lalu menuang
  const putarSendok = Math.sin(w * 3.4) * sendok;
  s.lenganKanan.bahu.rotation.set(
    -0.72 - sendok * 0.42 + ulur * 0.18 + putarSendok * 0.10,
    0.28 - sendok * 0.20,
    -0.24 + gunting * 0.05
  );
  s.lenganKanan.siku.rotation.set(
    -0.85 - sendok * 0.45 + Math.cos(w * 3.4) * sendok * 0.16 + gunting * 0.14,
    0, 0
  );
  // Tangan kiri memegang mangkok di depan dada, mengulurkannya ke pembeli
  s.lenganKiri.bahu.rotation.set(-0.78 - ulur * 0.38, -0.16, 0.16);
  s.lenganKiri.siku.rotation.set(-1.05 + ulur * 0.55, 0, 0);
});
