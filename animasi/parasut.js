// Pose & animasi parasut pemain: jatuh bebas, hentakan saat kanopi membuka,
// melayang memegang tali kendali, dan mendarat dengan flare + serapan lutut.

tambahAnimasi('parasut_jatuh_bebas', (s, t = 0) => {
  // Posisi stabil perut ke bawah: punggung melengkung, lengan & kaki terbuka
  // menangkap angin, anggota badan bergetar tertiup aliran udara.
  const getar = Math.sin((t || 0) * 17);
  const getar2 = Math.sin((t || 0) * 23 + 1.3);
  s.pinggul.position.y = 0.98;
  s.pinggul.rotation.set(1.18 + getar * 0.05, getar2 * 0.06, getar * 0.07);
  s.badan.rotation.set(-0.42, getar * 0.08, -getar2 * 0.06);
  s.kepala.rotation.set(-0.85, getar2 * 0.14, 0);

  s.lenganKiri.bahu.rotation.set(-0.55 + getar * 0.22, 0, 1.18 + getar2 * 0.12);
  s.lenganKiri.siku.rotation.set(-0.85 + getar2 * 0.25, 0, 0);
  s.lenganKanan.bahu.rotation.set(-0.55 - getar * 0.22, 0, -1.18 - getar2 * 0.12);
  s.lenganKanan.siku.rotation.set(-0.85 - getar2 * 0.25, 0, 0);

  s.kakiKiri.paha.rotation.set(0.52 + getar2 * 0.16, 0, 0.34);
  s.kakiKiri.lutut.rotation.set(0.78 + getar * 0.20, 0, 0);
  s.kakiKanan.paha.rotation.set(0.52 - getar2 * 0.16, 0, -0.34);
  s.kakiKanan.lutut.rotation.set(0.78 - getar * 0.20, 0, 0);
});

tambahAnimasi('parasut_membuka', (s, t = 0) => {
  // t = progres 0..1: badan tersentak tegak dari posisi perut ke bawah,
  // kedua tangan meraih tali riser di atas bahu, kaki terayun ke depan.
  const p = Math.max(0, Math.min(1, t));
  const sm = p * p * (3 - 2 * p);
  const sentak = Math.sin(p * Math.PI);
  s.pinggul.position.y = 0.98 - sm * 0.06 + sentak * 0.05;
  s.pinggul.rotation.set(1.18 * (1 - sm) - sentak * 0.14, 0, sentak * 0.08);
  s.badan.rotation.set(-0.42 * (1 - sm) + sentak * 0.18, 0, 0);
  s.kepala.rotation.set(-0.85 * (1 - sm) - sentak * 0.30, 0, 0);

  s.lenganKiri.bahu.rotation.set(-0.55 - sm * 2.05, 0, 1.18 - sm * 0.78);
  s.lenganKiri.siku.rotation.set(-0.85 + sm * 0.45, 0, 0);
  s.lenganKanan.bahu.rotation.set(-0.55 - sm * 2.05, 0, -1.18 + sm * 0.78);
  s.lenganKanan.siku.rotation.set(-0.85 + sm * 0.45, 0, 0);

  s.kakiKiri.paha.rotation.set(0.52 - sm * 1.05 - sentak * 0.25, 0, 0.34 - sm * 0.22);
  s.kakiKiri.lutut.rotation.set(0.78 - sm * 0.30 + sentak * 0.35, 0, 0);
  s.kakiKanan.paha.rotation.set(0.52 - sm * 0.92 - sentak * 0.18, 0, -0.34 + sm * 0.22);
  s.kakiKanan.lutut.rotation.set(0.78 - sm * 0.22 + sentak * 0.28, 0, 0);
});

tambahAnimasi('parasut_melayang', (s, t = 0) => {
  // Duduk di harness: tangan ke atas memegang toggle kendali, kaki menjuntai
  // berayun mengikuti goyangan kanopi.
  const ayun = Math.sin((t || 0) * 1.7);
  const ayun2 = Math.sin((t || 0) * 2.3 + 0.8);
  s.pinggul.position.y = 0.94 + ayun2 * 0.015;
  s.pinggul.rotation.set(0.10 + ayun2 * 0.04, 0, ayun * 0.06);
  s.badan.rotation.set(-0.08, ayun * 0.05, -ayun * 0.05);
  s.kepala.rotation.set(0.06, ayun2 * 0.22, 0);

  s.lenganKiri.bahu.rotation.set(-2.62 + ayun * 0.10, 0, 0.42);
  s.lenganKiri.siku.rotation.set(-0.38 + ayun2 * 0.08, 0, 0);
  s.lenganKanan.bahu.rotation.set(-2.62 - ayun * 0.10, 0, -0.42);
  s.lenganKanan.siku.rotation.set(-0.38 - ayun2 * 0.08, 0, 0);

  s.kakiKiri.paha.rotation.set(-0.38 + ayun * 0.13, 0, 0.13);
  s.kakiKiri.lutut.rotation.set(0.42 + ayun2 * 0.12, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.38 - ayun * 0.13, 0, -0.13);
  s.kakiKanan.lutut.rotation.set(0.42 - ayun2 * 0.12, 0, 0);
});

tambahAnimasi('parasut_mendarat', (s, t = 0) => {
  // t = progres 0..1: kaki ke depan siap menyentuh tanah, lutut menyerap
  // benturan, badan condong, lalu tegak sambil melepaskan tali kendali.
  const p = Math.max(0, Math.min(1, t));
  const serap = Math.sin(Math.min(1, p * 1.6) * Math.PI);
  const tegak = Math.max(0, (p - 0.45) / 0.55);
  const sm = tegak * tegak * (3 - 2 * tegak);
  s.pinggul.position.y = 0.96 - serap * 0.24; // akhir progres netral, bukan melayang 1.28
  s.pinggul.rotation.set(0.10 + serap * 0.30 - sm * 0.10, 0, 0);
  s.badan.rotation.set(-0.08 + serap * 0.38 + sm * 0.08, 0, 0);
  s.kepala.rotation.set(0.06 - serap * 0.22 - sm * 0.06, 0, 0);

  s.lenganKiri.bahu.rotation.set(-2.62 + serap * 0.85 + sm * 2.52, 0, 0.42 - sm * 0.36);
  s.lenganKiri.siku.rotation.set(-0.38 - serap * 0.30 + sm * 0.30, 0, 0);
  s.lenganKanan.bahu.rotation.set(-2.62 + serap * 0.85 + sm * 2.52, 0, -0.42 + sm * 0.36);
  s.lenganKanan.siku.rotation.set(-0.38 - serap * 0.30 + sm * 0.30, 0, 0);

  s.kakiKiri.paha.rotation.set(-0.38 - serap * 0.72 + sm * 0.38, 0, 0.13 - sm * 0.07);
  s.kakiKiri.lutut.rotation.set(0.42 + serap * 0.95 - sm * 0.37, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.38 - serap * 0.55 + sm * 0.38, 0, -0.13 + sm * 0.07);
  s.kakiKanan.lutut.rotation.set(0.42 + serap * 0.80 - sm * 0.37, 0, 0);
});
