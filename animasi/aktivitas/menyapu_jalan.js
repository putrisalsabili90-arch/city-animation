// Animasi Petugas Menyapu Pinggir Jalan (animasi/aktivitas/menyapu_jalan.js)
// Sapuan realistis: badan condong ke depan, sapu digosok menyilang di permukaan
// jalan dengan siklus dorong-tarik (ada jeda singkat di ujung ayunan), langkah
// kecil bergeser mengikuti arah sapuan, kepala menunduk mengawasi ujung sapu.
tambahAnimasi('menyapu_jalan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  // Siklus gosok: ayunan menyilang + dorong ke depan saat sapu menyentuh jalan
  const siklus = w * 3.1;
  const sapu = Math.sin(siklus);
  const gosok = Math.cos(siklus);              // +1 sapu terdorong jauh, -1 tertarik dekat kaki
  const jeda = Math.pow(Math.abs(sapu), 3);    // melambat di ujung ayunan
  s.pinggul.position.set(sapu * 0.05, 0.94 + Math.abs(gosok) * 0.012, gosok * 0.03);
  s.pinggul.rotation.y = sapu * 0.20;
  s.badan.rotation.set(0.34 + gosok * 0.07, sapu * 0.30, sapu * 0.05);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.34, sapu * 0.22, 0);
  // Langkah kecil bergeser: kaki melangkah pendek searah ayunan sapu
  s.kakiKiri.paha.rotation.set(-0.18 + gosok * 0.10, 0, 0.07 + sapu * 0.05);
  s.kakiKiri.lutut.rotation.set(0.30 - gosok * 0.06, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.18 - gosok * 0.10, 0, -0.07 + sapu * 0.05);
  s.kakiKanan.lutut.rotation.set(0.30 + gosok * 0.06, 0, 0);
  // Kedua tangan memegang gagang sapu yang kepalanya menyentuh jalan di depan:
  // tangan kiri di puncak gagang, tangan kanan di gagang bawahnya. Koefisien
  // hasil penyesuaian FK terhadap garis gagang (kepala di tanah depan badan,
  // puncak gagang setinggi dada) mengikuti ayunan sapuan.
  s.lenganKanan.bahu.rotation.set(-1.296 - gosok * 0.096 + sapu * 0.242, 0.378 - sapu * 0.309, 0.588 - sapu * 0.154);
  s.lenganKanan.siku.rotation.set(0.273 - jeda * 0.127, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.540 - gosok * 0.041 - sapu * 0.352, 0.086 - sapu * 0.349, -0.860 + sapu * 0.179);
  s.lenganKiri.siku.rotation.set(-0.593 + gosok * 0.024 + jeda * 0.056, 0, 0);
});

// Animasi membungkuk mengambil/menyendok sampah jalanan ke kantong sampah.
tambahAnimasi('angkat_sampah_jalan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const fase = (Math.sin(w * 2.2) + 1) * 0.5; // 0 tegak -> 1 membungkuk penuh
  s.pinggul.position.set(0, 0.96 - fase * 0.16, 0);
  s.pinggul.rotation.y = 0;
  s.badan.rotation.set(0.18 + fase * 0.62, 0, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.18 + fase * 0.30, 0, 0);
  s.kakiKiri.paha.rotation.set(-0.10 - fase * 0.35, 0, 0.05);
  s.kakiKiri.lutut.rotation.set(0.18 + fase * 0.55, 0, 0);
  s.kakiKanan.paha.rotation.set(0.08 + fase * 0.18, 0, -0.05);
  s.kakiKanan.lutut.rotation.set(0.14 + fase * 0.20, 0, 0);
  // Kedua tangan turun menyendok sampah lalu mengangkat kantong
  s.lenganKanan.bahu.rotation.set(-0.35 - fase * 0.75, 0.10, -0.14);
  s.lenganKanan.siku.rotation.set(-0.25 - fase * 0.35, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.35 - fase * 0.70, -0.10, 0.14);
  s.lenganKiri.siku.rotation.set(-0.30 - fase * 0.30, 0, 0);
});

// Animasi memasukkan sampah ke tong sampah: kantong diangkat dua tangan di atas
// lubang tong, diguncang agar isinya jatuh, lalu tangan menepuk tutup tong.
tambahAnimasi('buang_sampah_tong', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const angkat = Math.min(1, Math.max(0, Math.sin(w * 1.9) * 1.4)); // naik lalu turun
  const guncang = Math.sin(w * 14.0) * 0.06 * angkat;
  s.pinggul.position.set(0, 0.96 + angkat * 0.03, 0);
  s.pinggul.rotation.y = guncang * 0.6;
  s.badan.rotation.set(0.22 - angkat * 0.10, 0, guncang);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.30 - angkat * 0.12, 0, 0);
  s.kakiKiri.paha.rotation.set(-0.08, 0, 0.05);
  s.kakiKiri.lutut.rotation.set(0.16, 0, 0);
  s.kakiKanan.paha.rotation.set(-0.08, 0, -0.05);
  s.kakiKanan.lutut.rotation.set(0.16, 0, 0);
  // Dua tangan mengangkat kantong ke atas lubang tong dan mengguncangnya
  s.lenganKanan.bahu.rotation.set(-0.55 - angkat * 0.85 + guncang, 0.12, -0.18);
  s.lenganKanan.siku.rotation.set(-0.55 + angkat * 0.25, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.55 - angkat * 0.85 - guncang, -0.12, 0.18);
  s.lenganKiri.siku.rotation.set(-0.55 + angkat * 0.25, 0, 0);
});
