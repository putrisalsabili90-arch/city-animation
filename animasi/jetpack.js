// Pose jetpack pemain: tangan memegang grip kendali, badan condong mengikuti
// arah terbang, kaki menjuntai dan berayun tertiup aliran udara.

function _paramJetpack(t) {
  if (t && typeof t === 'object') return t;
  return { waktu: Number.isFinite(t) ? t : 0 };
}

tambahAnimasi('jetpack_terbang', (s, t = 0) => {
  const p = _paramJetpack(t);
  const waktu = p.waktu || 0;
  const throttle = Math.max(0, Math.min(1.25, p.throttle || 0));
  const maju = Math.max(-1, Math.min(1, p.maju || 0));
  const samping = Math.max(-1, Math.min(1, p.samping || 0));
  const vy = Math.max(-1, Math.min(1, (p.kecepatanVertikal || 0) / 28));
  const getar = Math.sin(waktu * (13 + throttle * 9)) * (0.018 + throttle * 0.035);
  const ayun = Math.sin(waktu * 2.1);
  const ayun2 = Math.sin(waktu * 2.7 + 0.7);

  s.pinggul.position.y = 0.96 + Math.sin(waktu * 3.2) * 0.018 + throttle * 0.025;
  s.pinggul.rotation.set(0.16 + maju * 0.20 - vy * 0.10 + getar, samping * -0.08, samping * -0.16 + ayun * 0.035);
  s.badan.rotation.set(0.10 + maju * 0.16 - vy * 0.08, samping * 0.12, samping * -0.10 - ayun * 0.03);
  s.kepala.rotation.set(-0.16 - maju * 0.12 + vy * 0.10, samping * 0.28, 0);

  // Kedua tangan turun ke grip kendali di sisi pinggang jetpack.
  s.lenganKiri.bahu.rotation.set(0.42 + maju * 0.10 + getar, 0, 0.48 + samping * 0.10);
  s.lenganKiri.siku.rotation.set(-0.92 - throttle * 0.12, 0, 0);
  s.lenganKanan.bahu.rotation.set(0.42 + maju * 0.10 - getar, 0, -0.48 + samping * 0.10);
  s.lenganKanan.siku.rotation.set(-0.92 - throttle * 0.12, 0, 0);
  if (s.lenganKiri.telapak) s.lenganKiri.telapak.rotation.set(0.55, 0, 0.18);
  if (s.lenganKanan.telapak) s.lenganKanan.telapak.rotation.set(0.55, 0, -0.18);

  // Kaki menjuntai, lutut sedikit menekuk dan berayun berlawanan.
  s.kakiKiri.paha.rotation.set(0.20 - maju * 0.22 + ayun * 0.10, 0, 0.10 + samping * 0.05);
  s.kakiKiri.lutut.rotation.set(0.34 + ayun2 * 0.10 + Math.max(0, -vy) * 0.18, 0, 0);
  s.kakiKanan.paha.rotation.set(0.20 - maju * 0.22 - ayun * 0.10, 0, -0.10 + samping * 0.05);
  s.kakiKanan.lutut.rotation.set(0.34 - ayun2 * 0.10 + Math.max(0, -vy) * 0.18, 0, 0);
});

tambahAnimasi('jetpack_mendarat', (s, t = 0) => {
  const p = _paramJetpack(t);
  const progres = Math.max(0, Math.min(1, p.progres !== undefined ? p.progres : (Number.isFinite(t) ? t : 0)));
  const serap = Math.sin(Math.min(1, progres * 1.45) * Math.PI);
  const tegak = Math.max(0, (progres - 0.42) / 0.58);
  const sm = tegak * tegak * (3 - 2 * tegak);
  s.pinggul.position.y = 0.96 - serap * 0.22; // akhir progres netral, bukan melayang 1.26
  s.pinggul.rotation.set(0.16 + serap * 0.34 - sm * 0.16, 0, 0);
  s.badan.rotation.set(0.10 + serap * 0.36 - sm * 0.10, 0, 0);
  s.kepala.rotation.set(-0.16 - serap * 0.18 + sm * 0.16, 0, 0);
  s.lenganKiri.bahu.rotation.set(0.42 - serap * 0.35 - sm * 0.32, 0, 0.48 - sm * 0.20);
  s.lenganKiri.siku.rotation.set(-0.92 + serap * 0.28 + sm * 0.34, 0, 0);
  s.lenganKanan.bahu.rotation.set(0.42 - serap * 0.35 - sm * 0.32, 0, -0.48 + sm * 0.20);
  s.lenganKanan.siku.rotation.set(-0.92 + serap * 0.28 + sm * 0.34, 0, 0);
  s.kakiKiri.paha.rotation.set(0.20 - serap * 0.72 - sm * 0.20, 0, 0.10 - sm * 0.04);
  s.kakiKiri.lutut.rotation.set(0.34 + serap * 0.82 - sm * 0.29, 0, 0);
  s.kakiKanan.paha.rotation.set(0.20 - serap * 0.58 - sm * 0.20, 0, -0.10 + sm * 0.04);
  s.kakiKanan.lutut.rotation.set(0.34 + serap * 0.68 - sm * 0.29, 0, 0);
});
