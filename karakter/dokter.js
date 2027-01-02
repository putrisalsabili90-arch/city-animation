// Karakter Dokter: dokter IGD Rumah Sakit yang memeriksa pasien
// di ranjang kamar periksa (animasi dokter_stetoskop, tangan kanan
// menempelkan chestpiece, tangan kiri memeriksa nadi) dan menerima
// serah terima korban dari Tim SAR/ambulan. Bukan Perawat
// (kerudung + seragam teal palang merah, memasang infus) dan bukan
// Tim Medis (helm + garis pantul, menggotong tandu): siluet lahir
// dari perlengkapan pemeriksaan dokter sendiri — jas putih terbuka
// di atas scrub V-neck, stetoskop lengkap melingkar leher ber-
// diafragma, masker bedah diturunkan ke bawah dagu antar-pasien,
// saku dada berisi penlight + pulpen, kartu identitas ber-reel,
// saku jas berisi palu refleks/spatel lidah dan pulse oximeter,
// botol sanitizer terjepit pinggang, jam detik untuk menghitung
// nadi, folder rekam medis terselip di punggung jas, dan clog
// medis berlubang ventilasi.
tambahTokoh({
  nama: 'Dokter',
  berkas: 'karakter/dokter.js',
  kategori: 'layanan',
  lokasi: 'Rumah Sakit',
  mulut: 'senyum',
  alis: 0.01,
  rambut: 'bob',
  ransel: false,
  tinggi: 0.98,
  // Stetoskop generik aksesori bersama tidak dipakai lagi: versi
  // lengkapnya dibangun di tambahan() agar punya earpiece, pipa Y,
  // diafragma, dan bel kecil khas milik dokter ini.
  aksesori: ['jasPanjang', 'kacamata'],
  warna: {
    kulit: 0xe0a97c,
    rambut: 0x2b1d16,
    jaket: 0xf4f6f7,   // jas dokter putih
    celana: 0x2f4a63,  // celana scrub navy
    garis: 0x7fb3c8,   // lis scrub biru langit
    scrub: 0x1f7a8c,   // atasan scrub teal di balik jas
    sepatu: 0x146b73,  // clog medis teal
    masker: 0x9fd8e8,  // masker bedah biru muda
    perak: 0xcbd5e1,   // logam stetoskop/penlight
    merah: 0xc62f2f,
    hitam: 0x1c1c22,
    emas: 0xe8b923
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // --- Jas terbuka di atas scrub V-neck -------------------------
    // Panel scrub teal terlihat di celah jas putih, leher V kulit
    // di atasnya, lapel jas miring mengapit — bukan jaket putih
    // tertutup beritsleting generik.
    const panelScrubDokter = kotak(sendi.badan, 0.25, 0.44, 0.03, mat.scrub, 0, 0.40, 0.216);
    panelScrubDokter.rotation.x = -0.05;
    const leherVDokter = kotak(sendi.badan, 0.115, 0.115, 0.02, mat.kulit, 0, 0.635, 0.224);
    leherVDokter.rotation.z = Math.PI / 4;
    for (const s of [-1, 1]) {
      const lapelJasDokter = kotak(sendi.badan, 0.085, 0.42, 0.035, mat.jaket, s * 0.155, 0.46, 0.226);
      lapelJasDokter.rotation.z = s * 0.26;
    }
    // Kancing jas hanya di sisi kanan celah (jas tidak dikancingkan
    // saat memeriksa agar tidak menarik bahu).
    for (const ky of [0.30, 0.16]) bola(sendi.badan, 0.018, mat.hitam, -0.145, ky, 0.238).scale.z = 0.55;

    // Bordir nama + palang merah kecil di dada kiri jas dan garis
    // nama di bawahnya: identitas dokter terbaca pasien dari depan.
    const bordirNamaDokter = buatSendi(sendi.badan, 0.185, 0.575, 0.238);
    bordirNamaDokter.rotation.y = 0.42;
    kotak(bordirNamaDokter, 0.062, 0.017, 0.012, mat.merah, -0.035, 0.028, 0);
    kotak(bordirNamaDokter, 0.017, 0.062, 0.012, mat.merah, -0.035, 0.028, 0);
    kotak(bordirNamaDokter, 0.075, 0.013, 0.012, mat.hitam, 0.032, 0.038, 0);
    kotak(bordirNamaDokter, 0.075, 0.013, 0.012, mat.scrub, 0.032, 0.016, 0);

    // Saku dada kanan berisi penlight perak (untuk refleks pupil)
    // dan dua pulpen terjepit — alat periksa yang selalu dibawa,
    // bukan saku kosong.
    const sakuDadaDokter = buatSendi(sendi.badan, -0.185, 0.50, 0.232);
    sakuDadaDokter.rotation.y = -0.42;
    kotak(sakuDadaDokter, 0.13, 0.12, 0.025, mat.jaket, 0, -0.02, 0);
    kotak(sakuDadaDokter, 0.13, 0.022, 0.028, mat.garis, 0, 0.045, 0.002);
    const penlightDokter = tabung(sakuDadaDokter, 0.016, 0.016, 0.15, mat.perak, -0.035, 0.075, 0.012);
    penlightDokter.rotation.z = 0.10;
    bola(sakuDadaDokter, 0.019, mat.emas, -0.043, 0.152, 0.012);
    const pulpenDokter = tabung(sakuDadaDokter, 0.011, 0.011, 0.13, mat.hitam, 0.012, 0.065, 0.012);
    pulpenDokter.rotation.z = -0.06;
    const pulpenMerahDokter = tabung(sakuDadaDokter, 0.011, 0.011, 0.12, mat.merah, 0.042, 0.06, 0.012);
    pulpenMerahDokter.rotation.z = -0.14;

    // --- Stetoskop lengkap melingkar leher ------------------------
    // Pipa teal membentuk U di dada, dua pipa logam naik ke
    // earpiece di dekat rahang, sambungan Y turun ke diafragma
    // besar + bel kecil: alat dengar jantung/paru miliknya.
    const stetoskopDokter = buatSendi(sendi.badan, 0, 0, 0);
    bagian(stetoskopDokter, polos(new THREE.TorusGeometry(0.155, 0.021, 10, 28, Math.PI)),
      mat.scrub, 0, 0.665, 0.205).rotation.z = Math.PI;
    for (const s of [-1, 1]) {
      const pipaLogamStetoskop = tabung(stetoskopDokter, 0.011, 0.011, 0.20, mat.perak, s * 0.175, 0.735, 0.165);
      pipaLogamStetoskop.rotation.z = -s * 0.28;
      bola(stetoskopDokter, 0.021, mat.hitam, s * 0.205, 0.825, 0.145); // earpiece
    }
    bola(stetoskopDokter, 0.030, mat.hitam, 0, 0.505, 0.238); // sambungan Y
    const pipaDiafragmaDokter = tabung(stetoskopDokter, 0.018, 0.018, 0.24, mat.scrub, 0.065, 0.415, 0.248);
    pipaDiafragmaDokter.rotation.z = 0.52;
    const diafragmaStetoskopDokter = tabung(stetoskopDokter, 0.066, 0.066, 0.032, mat.perak, 0.145, 0.325, 0.252);
    diafragmaStetoskopDokter.rotation.x = Math.PI / 2;
    const membranDiafragmaDokter = tabung(stetoskopDokter, 0.047, 0.047, 0.012, mat.garis, 0.145, 0.325, 0.272);
    membranDiafragmaDokter.rotation.x = Math.PI / 2;
    const belStetoskopDokter = tabung(stetoskopDokter, 0.034, 0.040, 0.035, mat.perak, 0.205, 0.375, 0.238);
    belStetoskopDokter.rotation.set(Math.PI / 2, 0, -0.5);
    // Label nama pemilik terjepit di pipa kiri agar tidak tertukar
    // dengan stetoskop dokter lain di IGD.
    const labelStetoskopDokter = kotak(stetoskopDokter, 0.075, 0.032, 0.014, mat.emas, -0.105, 0.545, 0.252);
    labelStetoskopDokter.rotation.z = 0.62;

    // --- Masker bedah diturunkan ke bawah dagu --------------------
    // Antar-pasien masker digantung di dagu: bidang berlipit tiga
    // + tali telinga melengkung ke kedua telinga, siap ditarik naik
    // sebelum memeriksa pasien berikutnya.
    const maskerDokter = buatSendi(sendi.kepala, 0, -0.315, 0.235);
    maskerDokter.rotation.x = 0.38;
    kotak(maskerDokter, 0.30, 0.13, 0.028, mat.masker, 0, 0, 0);
    for (const ly of [-0.038, 0, 0.038])
      kotak(maskerDokter, 0.29, 0.014, 0.012, mat.garis, 0, ly, 0.018);
    for (const s of [-1, 1]) {
      const taliMaskerDokter = bagian(sendi.kepala,
        polos(new THREE.TorusGeometry(0.085, 0.008, 8, 20)), mat.putih, s * 0.295, -0.17, 0.14);
      taliMaskerDokter.rotation.y = Math.PI / 2 - s * 0.35;
    }
    // Tangkai kacamata sampai telinga (aksesori bersama hanya
    // bingkai depan) + jepit rambut merah sisi kiri agar bob tidak
    // jatuh ke wajah saat menunduk memeriksa.
    for (const s of [-1, 1])
      kotak(sendi.kepala, 0.02, 0.02, 0.34, mat.hitam, s * 0.305, 0.035, 0.17);
    const jepitRambutDokter = kotak(sendi.kepala, 0.10, 0.032, 0.03, mat.merah, 0.235, 0.225, 0.20);
    jepitRambutDokter.rotation.set(0.2, 0.55, -0.35);
    bola(sendi.kepala, 0.026, mat.emas, 0.265, 0.245, 0.225);

    // --- Kartu identitas ber-reel di pinggang kiri ----------------
    const kartuIdDokter = buatSendi(sendi.badan, 0.235, 0.14, 0.225);
    kartuIdDokter.rotation.set(0.05, 0.48, 0.04);
    bola(kartuIdDokter, 0.032, mat.hitam, 0, 0.075, 0).scale.z = 0.6; // reel
    tabung(kartuIdDokter, 0.006, 0.006, 0.07, mat.hitam, 0, 0.025, 0.004);
    kotak(kartuIdDokter, 0.115, 0.16, 0.012, mat.putih, 0, -0.085, 0.006);
    kotak(kartuIdDokter, 0.115, 0.034, 0.014, mat.scrub, 0, -0.022, 0.007);
    kotak(kartuIdDokter, 0.05, 0.06, 0.014, mat.kulit, -0.024, -0.095, 0.007); // foto
    kotak(kartuIdDokter, 0.042, 0.012, 0.014, mat.hitam, 0.028, -0.08, 0.007);
    kotak(kartuIdDokter, 0.042, 0.012, 0.014, mat.merah, 0.028, -0.105, 0.007);
    kotak(kartuIdDokter, 0.09, 0.012, 0.014, mat.garis, 0, -0.145, 0.007);

    // --- Saku jas bawah + isinya ----------------------------------
    // Kiri: palu refleks berkepala segitiga merah + dua spatel
    // lidah menyembul. Kanan: pulse oximeter berlayar + kabel
    // melingkar. Isi saku lahir dari pemeriksaan fisik.
    for (const s of [-1, 1]) {
      const sakuJasDokter = buatSendi(sendi.badan, s * 0.20, -0.14, 0.205);
      sakuJasDokter.rotation.y = s * 0.52;
      kotak(sakuJasDokter, 0.17, 0.19, 0.03, mat.jaket, 0, 0, 0);
      kotak(sakuJasDokter, 0.17, 0.028, 0.034, mat.garis, 0, 0.095, 0.002);
      if (s > 0) {
        const gagangPaluRefleksDokter = tabung(sakuJasDokter, 0.013, 0.013, 0.20, mat.perak, -0.035, 0.14, 0.01);
        gagangPaluRefleksDokter.rotation.z = 0.18;
        const kepalaPaluRefleksDokter = bagian(sakuJasDokter,
          polos(new THREE.ConeGeometry(0.045, 0.085, 4)), mat.merah, -0.055, 0.265, 0.01);
        kepalaPaluRefleksDokter.rotation.set(0, Math.PI / 4, 0.35);
        for (const dx of [0.025, 0.055]) {
          const spatelLidahDokter = kotak(sakuJasDokter, 0.026, 0.16, 0.01, mat.emas, dx, 0.13, 0.008);
          spatelLidahDokter.rotation.z = -dx * 1.6;
        }
      } else {
        const oximeterDokter = kotak(sakuJasDokter, 0.075, 0.115, 0.04, mat.hitam, -0.02, 0.10, 0.012);
        oximeterDokter.rotation.z = -0.12;
        kotak(sakuJasDokter, 0.05, 0.045, 0.012, mat.garis, -0.028, 0.125, 0.036);
        const kabelOximeterDokter = bagian(sakuJasDokter,
          polos(new THREE.TorusGeometry(0.045, 0.008, 8, 20)), mat.hitam, 0.045, 0.10, 0.015);
        kabelOximeterDokter.rotation.z = 0.4;
      }
    }

    // Botol sanitizer terjepit di pinggang kanan berklip: cuci
    // tangan antar-pasien tanpa berjalan ke wastafel.
    const sanitizerDokter = buatSendi(sendi.badan, -0.315, -0.02, 0.10);
    sanitizerDokter.rotation.y = -0.55;
    kotak(sanitizerDokter, 0.035, 0.09, 0.025, mat.hitam, 0, 0.06, -0.035); // klip sabuk
    tabung(sanitizerDokter, 0.047, 0.047, 0.15, mat.putih, 0, -0.03, 0);
    kotak(sanitizerDokter, 0.07, 0.07, 0.012, mat.scrub, 0, -0.03, 0.046);
    tabung(sanitizerDokter, 0.016, 0.016, 0.045, mat.hitam, 0, 0.065, 0);
    kotak(sanitizerDokter, 0.075, 0.018, 0.02, mat.hitam, 0.022, 0.092, 0); // pompa

    // Folder rekam medis terselip di punggung jas + sabuk setengah
    // belakang dan belahan vent: berkas pasien yang baru diperiksa
    // dibawa sambil berjalan ke ranjang berikutnya.
    const rekamMedisDokter = buatSendi(sendi.badan, 0.13, -0.02, -0.235);
    rekamMedisDokter.rotation.set(0.04, -0.22, 0.06);
    kotak(rekamMedisDokter, 0.23, 0.31, 0.028, mat.merah, 0, 0, 0);
    kotak(rekamMedisDokter, 0.20, 0.27, 0.012, mat.putih, 0, 0.01, -0.016);
    kotak(rekamMedisDokter, 0.09, 0.035, 0.02, mat.perak, 0, 0.165, -0.01); // klip folder
    kotak(rekamMedisDokter, 0.15, 0.016, 0.012, mat.hitam, 0, 0.07, -0.026);
    kotak(rekamMedisDokter, 0.15, 0.016, 0.012, mat.garis, 0, 0.025, -0.026);
    kotak(sendi.badan, 0.36, 0.055, 0.03, mat.jaket, 0, 0.16, -0.228);
    for (const s of [-1, 1]) bola(sendi.badan, 0.02, mat.hitam, s * 0.13, 0.16, -0.248).scale.z = 0.55;
    kotak(sendi.badan, 0.022, 0.26, 0.018, mat.garis, -0.10, -0.20, -0.225);

    // Jam analog berjarum detik merah di pergelangan kiri: menghitung
    // frekuensi nadi/napas pasien selama 15 detik.
    const jamNadiDokter = buatSendi(sendi.lenganKiri.siku, 0, -0.27, 0);
    tabung(jamNadiDokter, 0.087, 0.087, 0.045, mat.scrub, 0, 0, 0);
    const mukaJamNadiDokter = bola(jamNadiDokter, 0.044, mat.putih, 0.082, 0, 0);
    mukaJamNadiDokter.scale.set(0.4, 1, 1);
    const jarumDetikDokter = kotak(jamNadiDokter, 0.012, 0.062, 0.012, mat.merah, 0.102, 0.008, 0);
    jarumDetikDokter.rotation.x = 0.7;
    bola(jamNadiDokter, 0.011, mat.hitam, 0.104, 0, 0).scale.set(0.45, 1, 1);

    // Tali serut celana scrub menyembul di bawah hem jas + aglet,
    // dan saku kargo betis kiri berisi gulungan plester.
    for (const s of [-1, 1]) {
      const taliSerutScrubDokter = tabung(sendi.pinggul, 0.009, 0.009, 0.13, mat.garis, s * 0.035, -0.36, 0.175);
      taliSerutScrubDokter.rotation.z = s * 0.16;
      bola(sendi.pinggul, 0.014, mat.perak, s * 0.046, -0.43, 0.178);
    }
    const sakuKargoScrubDokter = buatSendi(sendi.kakiKiri.lutut, 0.105, -0.16, 0.02);
    sakuKargoScrubDokter.rotation.y = Math.PI / 2;
    kotak(sakuKargoScrubDokter, 0.13, 0.15, 0.03, mat.celana, 0, 0, 0);
    kotak(sakuKargoScrubDokter, 0.13, 0.035, 0.034, mat.garis, 0, 0.075, 0.002);
    const gulunganPlesterDokter = tabung(sakuKargoScrubDokter, 0.038, 0.038, 0.035, mat.putih, 0.02, 0.10, 0.01);
    gulunganPlesterDokter.rotation.x = Math.PI / 2;

    // Clog medis: strap melintang punggung kaki, lubang ventilasi
    // di ujung, dan tali tumit — alas kaki jaga IGD yang bisa
    // dibersihkan, bukan sepatu jalan generik.
    for (const kakiDokter of [sendi.kakiKiri, sendi.kakiKanan]) {
      const clogDokter = buatSendi(kakiDokter.pergelanganKaki, 0, 0, 0);
      kotak(clogDokter, 0.205, 0.038, 0.075, mat.sepatu, 0, 0.038, -0.015);
      for (const dx of [-0.055, 0, 0.055]) {
        const lubangClogDokter = bola(clogDokter, 0.015, mat.hitam, dx, 0.034, 0.085);
        lubangClogDokter.scale.y = 0.45;
      }
      const taliTumitClogDokter = bagian(clogDokter,
        polos(new THREE.TorusGeometry(0.075, 0.014, 8, 20, Math.PI)), mat.sepatu, 0, 0.01, -0.115);
      taliTumitClogDokter.rotation.set(0, Math.PI / 2, 0);
    }
  }
});
