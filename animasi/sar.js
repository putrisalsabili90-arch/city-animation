// Animasi khusus Tim SAR (animasi/sar.js): korban tenggelam melambai, mendayung/
// mengemudi perahu, mengangkat korban dari air, pertolongan pertama, menyisir
// dengan senter, rappelling latihan tali, dan briefing siaga.
(function () {
  // Korban tenggelam LEMAH: badan tenggelam sampai dada, kepala terkulai
  // miring, satu tangan melambai pelan putus-putus minta tolong, tangan lain
  // mengayuh lemah di permukaan air, kaki menendang pelan — bukan melambai
  // sehat penuh semangat.
  tambahAnimasi('korban_tenggelam', (s, t = 0) => {
    const f = t * 2.1; // jauh lebih pelan dari lambai sehat
    const tenaga = 0.45 + 0.55 * Math.max(0, Math.sin(t * 0.55)); // tenaga timbul-tenggelam
    s.pinggul.position.y = 0.74 + Math.sin(t * 1.7) * 0.045 - (1 - tenaga) * 0.05;
    s.pinggul.rotation.set(0.16, 0, Math.sin(f * 0.5) * 0.10);
    s.badan.rotation.set(-0.10, Math.sin(f * 0.5) * 0.07, Math.sin(t * 1.1) * 0.06);
    // kepala terkulai ke samping, sesekali terangkat lemah mencari udara
    s.kepala.rotation.set(-0.12 - tenaga * 0.18, Math.sin(t * 0.9) * 0.16, 0.34 - tenaga * 0.14);
    // tangan kanan melambai LEMAH: tidak full ke atas, ayunan kecil & lambat
    s.lenganKanan.bahu.rotation.set(-2.15 - tenaga * 0.35 + Math.sin(f) * 0.16, 0, -0.42 + Math.cos(f) * 0.14 * tenaga);
    s.lenganKanan.siku.rotation.set(-0.55 + Math.sin(f) * 0.22 * tenaga, 0, 0.10);
    // tangan kiri mengayuh lemah di permukaan air menjaga badan tetap terapung
    s.lenganKiri.bahu.rotation.set(-1.05 + Math.sin(f + Math.PI) * 0.28, 0, 0.55);
    s.lenganKiri.siku.rotation.set(-0.35 + Math.cos(f) * 0.25, 0, -0.12);
    // kaki menendang pelan bergantian, lutut menekuk lemas
    s.kakiKiri.paha.rotation.x = Math.sin(t * 3.2) * 0.28;
    s.kakiKiri.lutut.rotation.x = 0.55 + Math.max(0, -Math.sin(t * 3.2)) * 0.35;
    s.kakiKanan.paha.rotation.x = -Math.sin(t * 3.2) * 0.28;
    s.kakiKanan.lutut.rotation.x = 0.55 + Math.max(0, Math.sin(t * 3.2)) * 0.35;
  });

  // Korban LEMAS sesudah diangkat: berbaring di tandu/dek, napas pelan
  // terlihat di dada, kepala miring lemas, tangan terkulai di sisi badan,
  // sesekali jari/tangan bergerak sangat lemah — tidak berdiri, tidak melambai.
  tambahAnimasi('korban_lemas', (s, t = 0) => {
    const napas = Math.sin(t * 1.35);
    s.pinggul.position.y = 0.36 + napas * 0.008;
    s.pinggul.rotation.set(-Math.PI / 2, 0, 0.03);
    s.badan.rotation.set(napas * 0.022, 0, 0);
    s.kepala.rotation.set(-0.10, 0.38 + Math.sin(t * 0.5) * 0.05, 0.16); // terkulai miring
    for (const [l, sisi] of [[s.lenganKiri, 1], [s.lenganKanan, -1]]) {
      l.bahu.rotation.set(-0.06, 0, sisi * 0.22); // terkulai di sisi badan
      l.siku.rotation.set(-0.16 + Math.max(0, Math.sin(t * 0.8 + sisi)) * 0.05, 0, -sisi * 0.05);
    }
    for (const [k, sisi] of [[s.kakiKiri, 1], [s.kakiKanan, -1]]) {
      k.paha.rotation.set(-0.05, 0, sisi * 0.05);
      k.lutut.rotation.set(0.10, 0, 0);
    }
  });

  // Mendayung perahu karet: duduk, badan condong berirama, tangan menarik dayung
  tambahAnimasi('dayung_perahu', (s, t = 0) => {
    const f = t * 3.6;
    const ayun = Math.sin(f);
    s.pinggul.position.y = 0.62;
    s.pinggul.rotation.set(0, 0, 0);
    s.badan.rotation.set(0.18 + ayun * 0.20, ayun * 0.06, 0);
    s.kepala.rotation.set(-0.10 - ayun * 0.08, 0, 0);
    for (const [l, sisi] of [[s.lenganKiri, 1], [s.lenganKanan, -1]]) {
      l.bahu.rotation.set(-0.85 + ayun * 0.45, sisi * 0.12, sisi * 0.28);
      l.siku.rotation.set(-0.55 - Math.max(0, ayun) * 0.55, 0, -sisi * 0.10);
    }
    for (const k of [s.kakiKiri, s.kakiKanan]) {
      k.paha.rotation.set(-1.35, 0, 0);
      k.lutut.rotation.set(1.45, 0, 0);
    }
  });

  // Mengemudi perahu motor: duduk tegak, satu tangan di kemudi, satu di gas
  tambahAnimasi('kemudi_perahu', (s, t = 0) => {
    s.pinggul.position.y = 0.62 + Math.sin(t * 5.2) * 0.012;
    s.pinggul.rotation.set(0, 0, Math.sin(t * 2.2) * 0.02);
    s.badan.rotation.set(0.10, Math.sin(t * 0.9) * 0.08, 0);
    s.kepala.rotation.set(-0.06, Math.sin(t * 0.7) * 0.30, 0);
    s.lenganKiri.bahu.rotation.set(-0.72, 0.10, 0.22);
    s.lenganKiri.siku.rotation.set(-0.42, 0, -0.08);
    s.lenganKanan.bahu.rotation.set(-0.30, -0.25, -0.55);
    s.lenganKanan.siku.rotation.set(-0.85, 0, 0.20);
    for (const k of [s.kakiKiri, s.kakiKanan]) {
      k.paha.rotation.set(-1.35, 0, 0);
      k.lutut.rotation.set(1.45, 0, 0);
    }
  });

  // Mengangkat korban dari air ke perahu: membungkuk meraih lalu menarik ke atas
  tambahAnimasi('angkat_korban_air', (s, t = 0) => {
    const f = Math.sin(t * 2.4);
    const tarik = 0.5 + f * 0.5;
    s.pinggul.position.y = 0.96 - tarik * 0.10;
    s.pinggul.rotation.set(0, 0, 0);
    s.badan.rotation.set(0.55 - tarik * 0.38, 0, 0);
    s.kepala.rotation.set(0.30 - tarik * 0.18, 0, 0);
    for (const [l, sisi] of [[s.lenganKiri, 1], [s.lenganKanan, -1]]) {
      l.bahu.rotation.set(-1.25 + tarik * 0.55, sisi * 0.08, sisi * 0.14);
      l.siku.rotation.set(-0.25 - tarik * 0.95, 0, -sisi * 0.06);
    }
    s.kakiKiri.paha.rotation.set(-0.35, 0, 0.10);
    s.kakiKiri.lutut.rotation.set(0.55, 0, 0);
    s.kakiKanan.paha.rotation.set(0.18, 0, -0.10);
    s.kakiKanan.lutut.rotation.set(0.30, 0, 0);
  });

  // Pertolongan pertama: BERLUTUT MENGHADAP korban (arah hadap dikunci ke
  // korban oleh pemanggil), siklus realistis bergantian: kompresi dada CPR
  // berirama -> periksa napas/denyut di leher -> pasang masker oksigen ->
  // kompresi lagi. Badan & kepala selalu condong ke korban di depannya.
  tambahAnimasi('pertolongan_pertama', (s, t = 0) => {
    const siklus = ((t % 9) + 9) % 9;
    const tekan = Math.max(0, Math.sin(t * 6.2)); // ~100 kompresi/menit
    let condong = 0.48, kepalaX = 0.42, kepalaY = 0;
    let bahuKiri = -0.92 - tekan * 0.12, bahuKanan = -0.92 - tekan * 0.12;
    let sikuKiri = -0.10, sikuKanan = -0.10, turun = tekan * 0.045;
    if (siklus >= 5 && siklus < 7) {
      // periksa napas & denyut: satu tangan di leher korban, kepala mendekat
      condong = 0.58; kepalaX = 0.52; kepalaY = 0.30; turun = 0.02;
      bahuKanan = -1.05; sikuKanan = -0.55;
      bahuKiri = -0.45; sikuKiri = -0.85;
    } else if (siklus >= 7) {
      // pasang/pegang masker oksigen di wajah korban dengan kedua tangan
      condong = 0.62; kepalaX = 0.48; kepalaY = -0.18; turun = 0.03;
      bahuKiri = -1.18 + Math.sin(t * 2.2) * 0.04; sikuKiri = -0.38;
      bahuKanan = -1.12 - Math.sin(t * 2.2) * 0.04; sikuKanan = -0.44;
    }
    s.pinggul.position.y = 0.56 - turun;
    s.pinggul.rotation.set(0, 0, 0);
    s.badan.rotation.set(condong, 0, 0);
    s.kepala.rotation.set(kepalaX, kepalaY + Math.sin(t * 1.3) * 0.05, 0);
    s.lenganKiri.bahu.rotation.set(bahuKiri, 0.05, 0.07);
    s.lenganKiri.siku.rotation.set(sikuKiri, 0, -0.04);
    s.lenganKanan.bahu.rotation.set(bahuKanan, -0.05, -0.07);
    s.lenganKanan.siku.rotation.set(sikuKanan, 0, 0.04);
    // berlutut: satu lutut menapak, satu kaki menekuk di samping korban
    s.kakiKiri.paha.rotation.set(-1.85, 0, 0.08);
    s.kakiKiri.lutut.rotation.set(2.15, 0, 0);
    s.kakiKanan.paha.rotation.set(-1.05, 0, -0.08);
    s.kakiKanan.lutut.rotation.set(1.85, 0, 0);
  });

  // Menyisir pencarian: berjalan pelan, senter di tangan kanan menyapu kiri-kanan
  tambahAnimasi('menyisir_senter', (s, t = 0) => {
    const f = t * 4.4;
    const sapu = Math.sin(t * 1.15);
    s.pinggul.position.y = 0.98 + Math.abs(Math.sin(f)) * 0.035;
    s.pinggul.rotation.set(0, sapu * 0.16, Math.sin(f) * 0.03);
    s.badan.rotation.set(0.14, sapu * 0.30, 0);
    s.kepala.rotation.set(0.16, sapu * 0.42, 0);
    s.lenganKanan.bahu.rotation.set(-0.95, -sapu * 0.35, -0.18);
    s.lenganKanan.siku.rotation.set(-0.30, 0, 0.06);
    s.lenganKiri.bahu.rotation.set(Math.sin(f) * 0.38, 0, 0.10);
    s.lenganKiri.siku.rotation.set(-0.35 - Math.max(0, -Math.sin(f)) * 0.3, 0, -0.06);
    s.kakiKiri.paha.rotation.x = Math.sin(f) * 0.52;
    s.kakiKiri.lutut.rotation.x = 0.25 + Math.max(0, -Math.sin(f)) * 0.55;
    s.kakiKanan.paha.rotation.x = -Math.sin(f) * 0.52;
    s.kakiKanan.lutut.rotation.x = 0.25 + Math.max(0, Math.sin(f)) * 0.55;
  });

  // Rappelling latihan tali: duduk di harness, kaki menapak dinding, tangan menahan tali
  tambahAnimasi('rappelling', (s, t = 0) => {
    const turun = Math.sin(t * 1.8);
    s.pinggul.position.y = 0.86 + turun * 0.03;
    s.pinggul.rotation.set(-0.35, 0, Math.sin(t * 0.9) * 0.04);
    s.badan.rotation.set(-0.22, 0, 0);
    s.kepala.rotation.set(0.38, Math.sin(t * 0.8) * 0.18, 0);
    s.lenganKanan.bahu.rotation.set(0.55, -0.15, -0.35);
    s.lenganKanan.siku.rotation.set(-0.70 + turun * 0.18, 0, 0.10);
    s.lenganKiri.bahu.rotation.set(-1.55, 0.10, 0.25);
    s.lenganKiri.siku.rotation.set(-0.45, 0, -0.08);
    for (const [k, sisi] of [[s.kakiKiri, 1], [s.kakiKanan, -1]]) {
      k.paha.rotation.set(-1.05 + turun * 0.12, 0, sisi * 0.14);
      k.lutut.rotation.set(0.85 - turun * 0.15, 0, 0);
    }
  });

  // Briefing siaga: berdiri tegak, sesekali menunjuk peta / memberi arahan
  tambahAnimasi('briefing_sar', (s, t = 0) => {
    const tunjuk = Math.max(0, Math.sin(t * 1.1));
    s.pinggul.position.y = 1.0;
    s.pinggul.rotation.set(0, Math.sin(t * 0.55) * 0.10, 0);
    s.badan.rotation.set(0.05, Math.sin(t * 0.55) * 0.14, 0);
    s.kepala.rotation.set(-0.04, Math.sin(t * 0.8) * 0.28, 0);
    s.lenganKanan.bahu.rotation.set(-0.35 - tunjuk * 0.75, -0.10, -0.16);
    s.lenganKanan.siku.rotation.set(-0.55 + tunjuk * 0.35, 0, 0.06);
    s.lenganKiri.bahu.rotation.set(-0.18, 0.08, 0.30);
    s.lenganKiri.siku.rotation.set(-1.15, 0, -0.22);
    s.kakiKiri.paha.rotation.set(0, 0, 0.05);
    s.kakiKanan.paha.rotation.set(0, 0, -0.05);
    s.kakiKiri.lutut.rotation.set(0.04, 0, 0);
    s.kakiKanan.lutut.rotation.set(0.04, 0, 0);
  });

  // Dokter IGD memeriksa dengan stetoskop: condong ke dada korban, tangan
  // kanan menempelkan diafragma, kepala miring mendengarkan denyut
  tambahAnimasi('periksa_stetoskop', (s, t = 0) => {
    const dengar = Math.sin(t * 1.6);
    s.pinggul.position.y = 0.98;
    s.pinggul.rotation.set(0, 0, 0);
    s.badan.rotation.set(0.34 + dengar * 0.04, 0.10, 0);
    s.kepala.rotation.set(0.38, 0.22 + dengar * 0.08, 0.12);
    s.lenganKanan.bahu.rotation.set(-0.95 + dengar * 0.07, -0.10, -0.12);
    s.lenganKanan.siku.rotation.set(-0.28, 0, 0.05);
    s.lenganKiri.bahu.rotation.set(-0.55, 0.15, 0.30);
    s.lenganKiri.siku.rotation.set(-1.35, 0, -0.25); // memegang selang ke telinga
    s.kakiKiri.paha.rotation.set(-0.12, 0, 0.06);
    s.kakiKanan.paha.rotation.set(0.10, 0, -0.06);
    s.kakiKiri.lutut.rotation.set(0.16, 0, 0);
    s.kakiKanan.lutut.rotation.set(0.12, 0, 0);
  });

  // Perawat memasang infus: membungkuk halus, kedua tangan bekerja di lengan
  // korban, sesekali menoleh ke kantong infus/monitor
  tambahAnimasi('pasang_infus', (s, t = 0) => {
    const kerja = Math.sin(t * 3.4);
    const lihat = Math.max(0, Math.sin(t * 0.9));
    s.pinggul.position.y = 0.97 - Math.abs(kerja) * 0.02;
    s.pinggul.rotation.set(0, 0, 0);
    s.badan.rotation.set(0.38, -0.08, 0);
    s.kepala.rotation.set(0.40 - lihat * 0.42, -lihat * 0.45, 0);
    s.lenganKanan.bahu.rotation.set(-0.88 + kerja * 0.08, -0.06, -0.10);
    s.lenganKanan.siku.rotation.set(-0.42 - Math.abs(kerja) * 0.18, 0, 0.04);
    s.lenganKiri.bahu.rotation.set(-0.82 - kerja * 0.06, 0.10, 0.14);
    s.lenganKiri.siku.rotation.set(-0.50, 0, -0.05);
    s.kakiKiri.paha.rotation.set(-0.10, 0, 0.06);
    s.kakiKanan.paha.rotation.set(0.12, 0, -0.06);
    s.kakiKiri.lutut.rotation.set(0.14, 0, 0);
    s.kakiKanan.lutut.rotation.set(0.16, 0, 0);
  });

  // Pantau monitor EKG: berdiri tegak, kepala bergantian melihat layar &
  // korban, satu tangan menunjuk/mencatat denyut
  tambahAnimasi('pantau_monitor', (s, t = 0) => {
    const lihat = Math.sin(t * 0.85);
    s.pinggul.position.y = 1.0;
    s.pinggul.rotation.set(0, lihat * 0.14, 0);
    s.badan.rotation.set(0.06, lihat * 0.20, 0);
    s.kepala.rotation.set(-0.12 + Math.max(0, lihat) * 0.28, lihat * 0.42, 0);
    s.lenganKanan.bahu.rotation.set(-0.55 - Math.max(0, lihat) * 0.35, -0.12, -0.18);
    s.lenganKanan.siku.rotation.set(-0.75, 0, 0.08);
    s.lenganKiri.bahu.rotation.set(-0.22, 0.10, 0.28);
    s.lenganKiri.siku.rotation.set(-1.20, 0, -0.20);
    s.kakiKiri.paha.rotation.set(0, 0, 0.05);
    s.kakiKanan.paha.rotation.set(0, 0, -0.05);
    s.kakiKiri.lutut.rotation.set(0.04, 0, 0);
    s.kakiKanan.lutut.rotation.set(0.04, 0, 0);
  });

  // Cek peralatan SAR: membungkuk memeriksa tas/tandu, tangan membuka &
  // merapikan peralatan, sesekali berdiri menghitung perlengkapan
  tambahAnimasi('cek_peralatan_sar', (s, t = 0) => {
    const buka = 0.5 + Math.sin(t * 1.5) * 0.5;
    s.pinggul.position.y = 0.94 - buka * 0.08;
    s.pinggul.rotation.set(0, Math.sin(t * 0.8) * 0.10, 0);
    s.badan.rotation.set(0.22 + buka * 0.34, 0, 0);
    s.kepala.rotation.set(0.30 + buka * 0.18, Math.sin(t * 1.2) * 0.16, 0);
    s.lenganKanan.bahu.rotation.set(-0.70 - buka * 0.35, -0.08, -0.14);
    s.lenganKanan.siku.rotation.set(-0.35 - Math.sin(t * 3.0) * 0.22, 0, 0.05);
    s.lenganKiri.bahu.rotation.set(-0.70 - buka * 0.30, 0.08, 0.14);
    s.lenganKiri.siku.rotation.set(-0.40 + Math.cos(t * 3.0) * 0.22, 0, -0.05);
    s.kakiKiri.paha.rotation.set(-0.42, 0, 0.10);
    s.kakiKiri.lutut.rotation.set(0.62, 0, 0);
    s.kakiKanan.paha.rotation.set(0.14, 0, -0.08);
    s.kakiKanan.lutut.rotation.set(0.28, 0, 0);
  });
})();
