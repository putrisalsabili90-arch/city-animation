// Animasi Pekerja Mengelola / Memilah Sampah di TPST, Daur Ulang & Insinerator (animasi/aktivitas/kelola_sampah_tpst.js)
// Gerakan memilah kantong sampah & mengoperasikan panel konveyor/pembakaran.
tambahAnimasi('kelola_sampah_tpst', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const pilah = Math.sin(w * 2.4);
  const angkat = Math.sin(w * 1.2);
  s.pinggul.position.set(0, 0.96 + Math.abs(angkat) * 0.02, 0);
  s.pinggul.rotation.y = pilah * 0.22;
  s.badan.rotation.set(0.18 + Math.abs(angkat) * 0.08, pilah * 0.26, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.18, pilah * 0.20, 0);
  s.kakiKiri.paha.rotation.set(-0.10, 0, 0.05);
  s.kakiKiri.lutut.rotation.set(0.20, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.10, 0, -0.05);
  s.kakiKanan.lutut.rotation.set(0.20, 0, 0);
  // Kedua tangan memindahkan material sampah ke konveyor/ruang bakar
  s.lenganKanan.bahu.rotation.set(-0.88 + angkat * 0.25, -0.10 + pilah * 0.18, -0.12);
  s.lenganKanan.siku.rotation.set(-0.68 - Math.abs(pilah) * 0.18, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.82 - angkat * 0.20, 0.10 + pilah * 0.18, 0.12);
  s.lenganKiri.siku.rotation.set(-0.72 + Math.abs(pilah) * 0.14, 0, 0);
});

