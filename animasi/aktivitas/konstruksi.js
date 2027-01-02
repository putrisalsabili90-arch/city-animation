// Animasi kerja tukang bangunan (animasi/aktivitas/konstruksi.js)
// Mengaduk semen, mengangkut material, memasang bata, mengecat dinding,
// istirahat, dan siaga briefing — dipakai loop proyek rutin CV Karya Konstruksi.

// Mengaduk adukan semen dengan sekop: badan condong, ayunan melingkar
// menyeret adukan, sesekali mengangkat dan membalik sekop.
tambahAnimasi('aduk_semen', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const putar = w * 2.6;
  const seret = Math.sin(putar);
  const angkat = Math.max(0, Math.sin(putar * 0.5)) ** 2;
  s.pinggul.position.set(seret * 0.05, 0.92 + angkat * 0.03, Math.cos(putar) * 0.03);
  s.pinggul.rotation.y = seret * 0.16;
  s.badan.rotation.set(0.42 - angkat * 0.16, seret * 0.34, seret * 0.06);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.38, seret * 0.30, 0);
  s.kakiKiri.paha.rotation.set(-0.30, 0, 0.10);
  s.kakiKiri.lutut.rotation.set(0.42, 0, 0);
  s.kakiKanan.paha.rotation.set(0.14, 0, -0.10);
  s.kakiKanan.lutut.rotation.set(0.20, 0, 0);
  // Tangan kanan di ujung gagang sekop, kiri di tengah gagang, bergerak melingkar
  s.lenganKanan.bahu.rotation.set(-0.72 + seret * 0.30 - angkat * 0.25, 0.22 - seret * 0.18, -0.30);
  s.lenganKanan.siku.rotation.set(-0.38 - angkat * 0.30, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.95 + seret * 0.34 - angkat * 0.20, -0.18 - seret * 0.15, 0.34);
  s.lenganKiri.siku.rotation.set(-0.52 - angkat * 0.22, 0, 0);
});

// Mengangkut material (tumpukan bata/ember di depan dada) sambil berjalan:
// kedua lengan menekuk memeluk beban, badan sedikit condong ke belakang,
// langkah berat dan kepala mengawasi jalan.
tambahAnimasi('angkut_material', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const langkah = Math.sin(w * 5.2);
  const hentak = Math.abs(Math.cos(w * 5.2));
  s.pinggul.position.set(0, 0.93 + hentak * 0.035, 0);
  s.pinggul.rotation.y = langkah * 0.08;
  s.badan.rotation.set(-0.10 + hentak * 0.03, langkah * 0.07, langkah * 0.04);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.16, langkah * 0.06, 0);
  s.kakiKiri.paha.rotation.set(langkah * 0.55, 0, 0.05);
  s.kakiKiri.lutut.rotation.set(Math.max(0, -langkah) * 0.75 + 0.08, 0, 0);
  s.kakiKanan.paha.rotation.set(-langkah * 0.55, 0, -0.05);
  s.kakiKanan.lutut.rotation.set(Math.max(0, langkah) * 0.75 + 0.08, 0, 0);
  // Kedua lengan memeluk beban di depan dada, tidak berayun
  s.lenganKanan.bahu.rotation.set(-0.78, 0.30, -0.42);
  s.lenganKanan.siku.rotation.set(-1.28, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.78, -0.30, 0.42);
  s.lenganKiri.siku.rotation.set(-1.28, 0, 0);
});

// Memasang bata: tangan kiri memegang bata, kanan menyendok mortar dengan
// sendok semen, mengoles, meletakkan bata, lalu mengetuknya rata.
tambahAnimasi('pasang_bata', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const siklus = (w % 3.2) / 3.2; // 0..1 satu bata
  const oles = Math.sin(Math.min(1, siklus / 0.38) * Math.PI);
  const letak = siklus > 0.38 && siklus < 0.72 ? Math.sin((siklus - 0.38) / 0.34 * Math.PI) : 0;
  const ketuk = siklus >= 0.72 ? Math.abs(Math.sin((siklus - 0.72) / 0.28 * Math.PI * 3)) : 0;
  s.pinggul.position.set(0, 0.95 - letak * 0.05, 0);
  s.pinggul.rotation.y = oles * 0.10 - letak * 0.06;
  s.badan.rotation.set(0.16 + letak * 0.18, oles * 0.22 - letak * 0.12, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.28 + letak * 0.12, oles * 0.18, 0);
  s.kakiKiri.paha.rotation.set(-0.16, 0, 0.08);
  s.kakiKiri.lutut.rotation.set(0.24, 0, 0);
  s.kakiKanan.paha.rotation.set(0.10, 0, -0.08);
  s.kakiKanan.lutut.rotation.set(0.16, 0, 0);
  // Kanan: sendok semen mengoles lalu mengetuk
  s.lenganKanan.bahu.rotation.set(-0.85 - oles * 0.35 - ketuk * 0.22, 0.16 - oles * 0.30, -0.24);
  s.lenganKanan.siku.rotation.set(-0.55 - oles * 0.25 - ketuk * 0.30, 0, 0);
  // Kiri: memegang bata, maju saat meletakkan
  s.lenganKiri.bahu.rotation.set(-0.55 - letak * 0.55, -0.20, 0.30);
  s.lenganKiri.siku.rotation.set(-0.95 + letak * 0.45, 0, 0);
});

// Mengecat dinding dengan roller: sapuan naik-turun panjang, badan mengikuti,
// tangan kiri memegang ember cat di samping.
tambahAnimasi('mengecat_dinding', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const sapu = Math.sin(w * 2.4);
  const geser = Math.sin(w * 0.55);
  s.pinggul.position.set(geser * 0.06, 0.96 + sapu * 0.045, 0);
  s.pinggul.rotation.y = geser * 0.14;
  s.badan.rotation.set(-0.06 - sapu * 0.10, geser * 0.18, sapu * 0.03);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, -0.20 - sapu * 0.22, geser * 0.14, 0);
  s.kakiKiri.paha.rotation.set(-0.20 + sapu * 0.08, 0, 0.09);
  s.kakiKiri.lutut.rotation.set(0.28 - sapu * 0.08, 0, 0);
  s.kakiKanan.paha.rotation.set(0.16 - sapu * 0.08, 0, -0.09);
  s.kakiKanan.lutut.rotation.set(0.18 + sapu * 0.08, 0, 0);
  s.lenganKanan.bahu.rotation.set(-1.45 - sapu * 0.62, 0.10 + geser * 0.16, -0.20);
  s.lenganKanan.siku.rotation.set(-0.35 + sapu * 0.30, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.30, -0.08, 0.34);
  s.lenganKiri.siku.rotation.set(-0.42, 0, 0);
});

// Istirahat tukang: duduk, minum dari botol, menyeka keringat, kaki selonjor.
tambahAnimasi('istirahat_tukang', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const minum = Math.max(0, Math.sin(w * 0.9)) ** 3;
  const napas = Math.sin(w * 1.7) * 0.02;
  s.pinggul.position.set(0, 0.52, 0);
  s.pinggul.rotation.y = Math.sin(w * 0.4) * 0.08;
  s.badan.rotation.set(0.14 - minum * 0.16 + napas, Math.sin(w * 0.4) * 0.10, 0);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.10 - minum * 0.34, Math.sin(w * 0.4) * 0.12, 0);
  // Duduk selonjor: paha ke depan, lutut hampir lurus
  s.kakiKiri.paha.rotation.set(-1.35, 0, 0.14);
  s.kakiKiri.lutut.rotation.set(0.18 + Math.sin(w * 1.3) * 0.05, 0, 0);
  s.kakiKanan.paha.rotation.set(-1.30, 0, -0.18);
  s.kakiKanan.lutut.rotation.set(0.34, 0, 0);
  // Kanan mengangkat botol minum ke mulut berkala
  s.lenganKanan.bahu.rotation.set(-0.25 - minum * 0.85, 0.10, -0.28 - minum * 0.25);
  s.lenganKanan.siku.rotation.set(-0.35 - minum * 1.15, 0, 0);
  // Kiri bertumpu di lutut
  s.lenganKiri.bahu.rotation.set(-0.62, -0.12, 0.30);
  s.lenganKiri.siku.rotation.set(-0.30, 0, 0);
});

// Siaga/briefing tukang: berdiri tegak, sesekali menunjuk papan proyek,
// meregangkan bahu, dan mengecek helm.
tambahAnimasi('siaga_tukang', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const tunjuk = Math.max(0, Math.sin(w * 0.7)) ** 2;
  const goyang = Math.sin(w * 1.6) * 0.02;
  s.pinggul.position.set(0, 0.97 + goyang, 0);
  s.pinggul.rotation.y = Math.sin(w * 0.5) * 0.12;
  s.badan.rotation.set(0.03, Math.sin(w * 0.5) * 0.14, goyang);
  if (typeof aturTolehLeherKepala === 'function') aturTolehLeherKepala(s, 0.02, Math.sin(w * 0.5) * 0.22, 0);
  s.kakiKiri.paha.rotation.set(-0.04, 0, 0.07);
  s.kakiKiri.lutut.rotation.set(0.08, 0, 0);
  s.kakiKanan.paha.rotation.set(0.05, 0, -0.07);
  s.kakiKanan.lutut.rotation.set(0.09, 0, 0);
  s.lenganKanan.bahu.rotation.set(-0.12 - tunjuk * 1.05, 0.08, -0.16);
  s.lenganKanan.siku.rotation.set(-0.18 + tunjuk * 0.10, 0, 0);
  s.lenganKiri.bahu.rotation.set(-0.10, -0.06, 0.20);
  s.lenganKiri.siku.rotation.set(-0.55 - tunjuk * 0.35, 0, 0);
});
