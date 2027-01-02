// Karakter Bodyguard: pengawal dekat Boss Raden di penthouse
// RYULAB CITY TOWER (Bodyguard 1/2 mengapit Boss, animasi
// kawal_bodyguard: kuda-kuda, tangan terkatup di depan, kepala
// memindai ruangan, tangan kanan berkala menyentuh earpiece).
// Bukan Boss (jas navy + dasi merah) dan bukan Security (seragam
// dinas + topi pet + lencana): siluet lahir dari perlengkapan
// pengawalan dekat yang asimetris — kabel spiral earpiece turun ke
// kerah, tombol PTT di lapel, radio HT berantena di pinggang
// belakang, kartu akses tergantung di pinggang, pin lapel + jepit
// dasi, jam tangan, manset berkancing emas, belahan vent jas
// belakang, dan garis setrika celana.
tambahTokoh({
  nama: 'Bodyguard',
  berkas: 'karakter/bodyguard.js',
  kategori: 'layanan',
  lokasi: 'RYULAB CITY TOWER',
  mulut: 'datar',
  rambut: 'cepak',
  gayaBadan: 'kekar',
  ransel: false,
  tinggi: 1.18,
  lambai: false,
  aksesori: ['jasResmi', 'dasiHitam', 'kacamataHitam', 'earpiece'],
  warna: {
    kulit: 0xc58a5f,
    rambut: 0x181513,
    jaket: 0x14171f,   // setelan jas hitam
    aksen: 0xf8fafc,   // kemeja putih dalaman
    garis: 0xf8fafc,   // manset putih
    celana: 0x101218,  // celana hitam
    sepatu: 0x0d0f14,  // sepatu hitam mengilap
    emas: 0xd9a441,    // pin lapel + kancing manset
    merah: 0xb91c1c,   // titik tombol PTT + strip kartu akses
    hitam: 0x0f1117
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Kabel spiral earpiece: lilitan tabung akustik dari earpiece
    // telinga kanan turun di belakang rahang masuk ke kerah jas —
    // jalur komunikasi pengawal, bukan kabel lurus generik.
    const kabelSpiralEarpieceBodyguard = buatSendi(sendi.kepala, -0.335, -0.04, -0.02);
    for (let i = 0; i < 6; i++) {
      const lilitan = bagian(kabelSpiralEarpieceBodyguard,
        polos(new THREE.TorusGeometry(0.026, 0.0075, 8, 18)), mat.hitam,
        -0.012 * i, -0.055 * i, -0.014 * i);
      lilitan.rotation.x = Math.PI / 2 - 0.22;
    }
    // Ujung kabel masuk kerah di sisi leher kanan.
    const ujungKabelEarpiece = tabung(sendi.badan, 0.011, 0.011, 0.20, mat.hitam, -0.235, 0.66, -0.10);
    ujungKabelEarpiece.rotation.z = 0.35;

    // Tombol PTT (push-to-talk) terjepit di lapel kiri jas dengan
    // titik merah dan kabel pendek naik ke kerah: ditekan untuk
    // melapor tanpa mengangkat radio.
    const tombolPttLapelBodyguard = kotak(sendi.badan, 0.055, 0.085, 0.035, mat.hitam, -0.205, 0.52, 0.272);
    tombolPttLapelBodyguard.rotation.set(0, -0.55, 0.10);
    bola(sendi.badan, 0.013, mat.merah, -0.222, 0.545, 0.292);
    const kabelPttBodyguard = tabung(sendi.badan, 0.008, 0.008, 0.17, mat.hitam, -0.225, 0.625, 0.235);
    kabelPttBodyguard.rotation.z = 0.18;

    // Pin lapel emas berinti merah di dada kiri: penanda tim
    // pengawal internal, kecil dan tidak mencolok seperti lencana
    // Security.
    const pinLapelBodyguard = bola(sendi.badan, 0.030, mat.emas, 0.158, 0.60, 0.288);
    pinLapelBodyguard.scale.set(1, 1.15, 0.42);
    bola(sendi.badan, 0.012, mat.merah, 0.158, 0.60, 0.302).scale.z = 0.5;

    // Jepit dasi perak melintang batang dasi hitam agar dasi tidak
    // berkibar saat bergerak cepat mengawal.
    kotak(sendi.badan, 0.095, 0.020, 0.018, mat.aksen, 0, 0.405, 0.322);

    // Kartu akses tergantung klip di pinggang kanan: foto, strip
    // merah, dan garis nama — untuk membuka lift/pintu penthouse
    // tanpa merogoh saku.
    const kartuAksesPinggangBodyguard = buatSendi(sendi.badan, -0.285, 0.045, 0.135);
    kartuAksesPinggangBodyguard.rotation.set(0.06, -0.52, 0.05);
    kotak(kartuAksesPinggangBodyguard, 0.035, 0.045, 0.02, mat.hitam, 0, 0.01, 0); // klip sabuk
    kotak(kartuAksesPinggangBodyguard, 0.105, 0.155, 0.012, mat.aksen, 0, -0.095, 0.008);
    kotak(kartuAksesPinggangBodyguard, 0.105, 0.032, 0.014, mat.merah, 0, -0.035, 0.009);
    kotak(kartuAksesPinggangBodyguard, 0.045, 0.055, 0.014, mat.kulit, -0.022, -0.095, 0.009); // foto
    kotak(kartuAksesPinggangBodyguard, 0.038, 0.012, 0.014, mat.hitam, 0.026, -0.082, 0.009);
    kotak(kartuAksesPinggangBodyguard, 0.038, 0.012, 0.014, mat.hitam, 0.026, -0.108, 0.009);

    // Radio HT di pinggang belakang kiri dengan antena cambuk naik
    // sejajar belahan jas dan kenop volume di atas: sumber kabel
    // earpiece, tersembunyi dari depan.
    const radioHtPunggungBodyguard = buatSendi(sendi.badan, 0.215, 0.03, -0.205);
    radioHtPunggungBodyguard.rotation.y = 0.45;
    kotak(radioHtPunggungBodyguard, 0.11, 0.19, 0.055, mat.hitam, 0, -0.02, 0);
    kotak(radioHtPunggungBodyguard, 0.085, 0.07, 0.012, mat.jaket, 0, 0.01, -0.032); // kisi speaker
    tabung(radioHtPunggungBodyguard, 0.020, 0.020, 0.035, mat.hitam, -0.032, 0.095, 0); // kenop
    const antenaHtBodyguard = tabung(radioHtPunggungBodyguard, 0.007, 0.011, 0.42, mat.hitam, 0.038, 0.30, 0);
    antenaHtBodyguard.rotation.z = -0.05;
    bola(radioHtPunggungBodyguard, 0.013, mat.merah, 0.032, 0.085, -0.02); // LED TX

    // Belahan vent tengah belakang jas + tutup saku flap pinggul:
    // jas pengawal dipotong agar bisa melangkah lebar dan meraih
    // radio di belakang.
    kotak(sendi.badan, 0.022, 0.24, 0.018, mat.hitam, 0, 0.13, -0.248);
    for (const s of [-1, 1]) {
      const tutupSakuJasBodyguard = kotak(sendi.badan, 0.135, 0.038, 0.020, mat.jaket, s * 0.245, 0.165, 0.180);
      tutupSakuJasBodyguard.rotation.y = -s * 0.62;
    }

    // Jam tangan tali hitam di pergelangan kiri (sisi luar lengan)
    // dan kancing manset emas di kedua manset kemeja.
    const jamTanganBodyguard = buatSendi(sendi.lenganKiri.siku, 0, -0.315, 0);
    tabung(jamTanganBodyguard, 0.092, 0.092, 0.048, mat.hitam, 0, 0, 0);
    const mukaJamBodyguard = bola(jamTanganBodyguard, 0.042, mat.aksen, 0.088, 0, 0);
    mukaJamBodyguard.scale.set(0.38, 1, 1);
    bola(jamTanganBodyguard, 0.014, mat.hitam, 0.102, 0, 0).scale.set(0.4, 1, 1);
    for (const lenganBodyguard of [sendi.lenganKiri, sendi.lenganKanan]) {
      bola(lenganBodyguard.siku, 0.019, mat.emas, 0, -0.27, 0.086).scale.z = 0.55;
    }

    // Garis setrika tajam di depan kedua celana: setelan dirawat
    // rapi, terbaca dari depan saat berdiri mengawal.
    for (const kakiBodyguard of [sendi.kakiKiri, sendi.kakiKanan]) {
      const garisSetrikaCelanaBodyguard = kotak(kakiBodyguard.paha, 0.020, 0.42, 0.014, mat.jaket, 0, -0.22, 0.114);
      garisSetrikaCelanaBodyguard.rotation.x = 0.055;
      const garisSetrikaBetisBodyguard = kotak(kakiBodyguard.lutut, 0.018, 0.36, 0.012, mat.jaket, 0, -0.19, 0.094);
      garisSetrikaBetisBodyguard.rotation.x = 0.04;
    }
  }
});
