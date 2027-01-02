// Karakter Pemancing Danau: Mas Arif — pemancing dewasa spesialis
// feeder dan racikan umpan presisi, duduk bersila di tikar bawah
// payung biru langit sambil memegang joran (spot sudut -24° di
// danau_pemancingan, koja tercelup di sisinya). Bukan Kang Ujang
// spesialis lure/casting, bukan Kakek Maman bercaping dan sarung,
// dan bukan Mas Bagas/Mas Rizky yang hanya beda warna jaket:
// siluet lahir dari cara Mas Arif menakar racikan — visor terbuka,
// kacamata baca ber-clip-on polarisasi terangkat, celemek umpan
// bersaku sekat berisi botol essence, stopwatch interval gigitan,
// sendok takar, kartu rangkaian kail, cetakan + keranjang feeder,
// sarung tangan lateks satu sisi untuk mengaduk umpan, handuk
// kecil di bahu, celana training bergaris, dan boots karet pendek.
tambahTokoh({
  nama: 'Mas Arif (Pemancing)',
  namaPanggilan: 'Mas Arif',
  berkas: 'karakter/danau/pemancing_danau_mas_arif.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  mulut: 'senyum',
  rambut: 'pendek',
  ransel: false,
  lambai: false,
  tinggi: 1.01,
  aksesori: ['kacamata'],
  warna: {
    kulit: 0xd49c72,
    jaket: 0x0284c7,   // kemeja lapangan biru, senada payung spotnya
    aksen: 0xe0f2fe,   // panel dada + handuk bahu biru sangat muda
    garis: 0xfacc15,   // lis visor, garis training, label essence
    celana: 0x334155,  // celana training slate
    topi: 0x0369a1,    // visor biru tua
    rambut: 0x241913,
    sepatu: 0x164e63,  // boots karet pendek biru danau
    celemek: 0x1e3a5f, // celemek umpan anti-amis
    kaca: 0x0c4a6e,    // lensa clip-on polarisasi
    lateks: 0x38bdf8,  // sarung tangan lateks pengaduk umpan
    essence: 0x65a30d, // botol essence pandan
    umpan: 0xb45309,   // racikan umpan cokelat keemasan
    logam: 0xcbd5e1    // sendok takar + keranjang feeder
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Visor terbuka: mahkota rambut pendek tetap terlihat, hanya
    // pita dahi biru tua berlis kuning dan lidah peneduh di depan
    // untuk membaca pelampung tanpa silau. Bukan topi legiun
    // Kang Ujang, bukan caping Kakek Maman/Pak Jono.
    const visorMasArif = buatSendi(sendi.kepala, 0, 0.205, 0.01);
    const pitaVisorMasArif = tabung(visorMasArif, 0.348, 0.355, 0.095, mat.topi, 0, 0, 0);
    pitaVisorMasArif.scale.z = 0.94;
    const lisVisorMasArif = tabung(visorMasArif, 0.356, 0.356, 0.026, mat.garis, 0, -0.040, 0);
    lisVisorMasArif.scale.z = 0.94;
    const lidahVisorMasArif = kotak(visorMasArif, 0.46, 0.028, 0.30, mat.topi, 0, -0.045, 0.40);
    lidahVisorMasArif.rotation.x = 0.16;
    const lisLidahVisorMasArif = kotak(visorMasArif, 0.46, 0.032, 0.035, mat.garis, 0, -0.070, 0.545);
    lisLidahVisorMasArif.rotation.x = 0.16;
    kotak(visorMasArif, 0.13, 0.055, 0.025, mat.hitam, 0, 0.005, -0.335); // gesper tali visor belakang

    // Clip-on polarisasi terangkat di atas kacamata baca bawaan:
    // dua lensa gelap miring ke atas berengsel kecil, diturunkan
    // hanya saat pantulan permukaan danau menyilaukan mata.
    const clipOnPolarisasiMasArif = buatSendi(sendi.kepala, 0, 0.145, 0.335);
    clipOnPolarisasiMasArif.rotation.x = -0.72;
    for (const s of [-1, 1]) {
      kotak(clipOnPolarisasiMasArif, 0.165, 0.115, 0.018, mat.hitam, s * 0.105, 0, 0);
      kotak(clipOnPolarisasiMasArif, 0.142, 0.092, 0.022, mat.kaca, s * 0.105, 0, 0.003);
    }
    kotak(clipOnPolarisasiMasArif, 0.060, 0.024, 0.022, mat.hitam, 0, 0.030, 0.002);
    kotak(clipOnPolarisasiMasArif, 0.035, 0.055, 0.020, mat.logam, 0, -0.055, -0.012); // engsel clip-on

    // Panel dada kemeja lapangan biru muda menutup ritsleting
    // jaket bawaan, berkerah tegak dan dua saku dada asimetris:
    // kiri berisi buku catatan resep umpan + pulpen, kanan kosong
    // berflap untuk tangan pemegang joran yang harus bebas.
    kotak(sendi.badan, 0.42, 0.34, 0.028, mat.aksen, 0, 0.50, 0.212);
    const kerahKemejaMasArif = tabung(sendi.badan, 0.165, 0.185, 0.075, mat.jaket, 0, 0.705, 0.01);
    kerahKemejaMasArif.scale.z = 0.78;
    const sakuCatatanMasArif = buatSendi(sendi.badan, 0.125, 0.52, 0.232);
    kotak(sakuCatatanMasArif, 0.145, 0.165, 0.026, mat.jaket, 0, -0.045, 0);
    kotak(sakuCatatanMasArif, 0.105, 0.135, 0.020, mat.putih, -0.012, 0.045, 0.004); // buku resep umpan
    for (let i = 0; i < 3; i++) {
      kotak(sakuCatatanMasArif, 0.075, 0.012, 0.024, mat.kaca, -0.012, 0.075 - i * 0.035, 0.006);
    }
    const pulpenMasArif = tabung(sakuCatatanMasArif, 0.013, 0.013, 0.15, mat.merah, 0.058, 0.045, 0.012);
    pulpenMasArif.rotation.z = -0.10;
    kotak(sendi.badan, 0.145, 0.045, 0.030, mat.jaket, -0.125, 0.565, 0.232); // flap saku kanan
    bola(sendi.badan, 0.016, mat.garis, -0.125, 0.565, 0.250).scale.z = 0.55;

    // Celemek umpan anti-amis menutup perut dan pangkuan: bib
    // sempit naik ke dada, tali leher + tali pinggang, saku sekat
    // tiga ruang di bawah, dan bercak racikan yang menempel.
    const celemekUmpanMasArif = buatSendi(sendi.badan, 0, 0, 0.238);
    kotak(celemekUmpanMasArif, 0.30, 0.30, 0.026, mat.celemek, 0, 0.34, 0); // bib celemek
    kotak(celemekUmpanMasArif, 0.46, 0.42, 0.028, mat.celemek, 0, -0.02, 0.004); // rok celemek
    kotak(celemekUmpanMasArif, 0.46, 0.035, 0.032, mat.garis, 0, -0.215, 0.006); // lis bawah celemek
    for (const s of [-1, 1]) {
      const taliLeherCelemek = kotak(celemekUmpanMasArif, 0.035, 0.30, 0.020,
        mat.celemek, s * 0.105, 0.58, -0.012);
      taliLeherCelemek.rotation.z = -s * 0.28;
      const taliPinggangCelemek = kotak(sendi.badan, 0.20, 0.040, 0.024,
        mat.celemek, s * 0.30, 0.16, 0.10);
      taliPinggangCelemek.rotation.y = -s * 0.85;
    }
    for (let i = 0; i < 4; i++) {
      const bercakUmpan = bola(celemekUmpanMasArif, 0.026 - (i % 2) * 0.007, mat.umpan,
        -0.15 + i * 0.10, 0.10 - (i % 3) * 0.09, 0.020);
      bercakUmpan.scale.set(1.25, 0.75, 0.28);
    }
    // Saku sekat celemek berisi tiga botol essence berlabel beda
    // warna tutup: pandan, stroberi, dan amis — ditakar tetes
    // demi tetes, bukan dituang sembarangan.
    const sakuSekatCelemekMasArif = buatSendi(celemekUmpanMasArif, 0, -0.13, 0.022);
    kotak(sakuSekatCelemekMasArif, 0.40, 0.15, 0.030, mat.jaket, 0, -0.035, 0);
    for (const x of [-0.067, 0.067]) {
      kotak(sakuSekatCelemekMasArif, 0.018, 0.15, 0.034, mat.celemek, x, -0.035, 0.002);
    }
    const setBotolEssenceMasArif = buatSendi(sakuSekatCelemekMasArif, 0, 0.045, 0.004);
    [mat.essence, mat.merah, mat.umpan].forEach((matBotol, i) => {
      const x = -0.133 + i * 0.133;
      tabung(setBotolEssenceMasArif, 0.034, 0.038, 0.115, matBotol, x, 0, 0);
      tabung(setBotolEssenceMasArif, 0.020, 0.024, 0.038, mat.putih, x, 0.075, 0); // tutup tetes
      kotak(setBotolEssenceMasArif, 0.052, 0.045, 0.012, mat.garis, x, -0.005, 0.034); // label botol
    });

    // Stopwatch interval gigitan tergantung tali di dada: Mas Arif
    // mencatat jeda antar-sentakan untuk tahu kapan racikan harus
    // diganti, bukan sekadar menunggu tanpa ukuran.
    const stopwatchMasArif = buatSendi(sendi.badan, 0, 0.30, 0.285);
    for (const s of [-1, 1]) {
      const taliStopwatch = kotak(stopwatchMasArif, 0.022, 0.34, 0.016,
        mat.hitam, s * 0.075, 0.19, -0.018);
      taliStopwatch.rotation.z = s * 0.42;
    }
    const badanStopwatch = tabung(stopwatchMasArif, 0.068, 0.068, 0.034, mat.hitam, 0, 0, 0);
    badanStopwatch.rotation.x = Math.PI / 2;
    const layarStopwatch = tabung(stopwatchMasArif, 0.052, 0.052, 0.038, mat.aksen, 0, 0, 0.002);
    layarStopwatch.rotation.x = Math.PI / 2;
    kotak(stopwatchMasArif, 0.045, 0.014, 0.012, mat.kaca, 0, 0.012, 0.023);
    kotak(stopwatchMasArif, 0.030, 0.012, 0.012, mat.merah, 0, -0.022, 0.023);
    kotak(stopwatchMasArif, 0.035, 0.030, 0.026, mat.garis, 0, 0.082, 0); // tombol mulai stopwatch

    // Handuk kecil tersampir di bahu kiri untuk mengelap tangan
    // berumpan sebelum memegang joran: lipatan depan berstrip
    // kuning dan ujung belakang lebih pendek.
    const handukBahuMasArif = buatSendi(sendi.badan, 0.285, 0.66, 0.02);
    handukBahuMasArif.rotation.z = -0.10;
    kotak(handukBahuMasArif, 0.17, 0.045, 0.34, mat.aksen, 0, 0, 0);
    kotak(handukBahuMasArif, 0.17, 0.34, 0.028, mat.aksen, 0, -0.18, 0.165);
    kotak(handukBahuMasArif, 0.17, 0.24, 0.028, mat.aksen, 0, -0.13, -0.165);
    kotak(handukBahuMasArif, 0.17, 0.035, 0.032, mat.garis, 0, -0.315, 0.165);
    kotak(handukBahuMasArif, 0.17, 0.035, 0.032, mat.jaket, 0, -0.265, 0.165);

    // Sendok takar racikan tergantung karabiner di pinggang kanan:
    // mangkuk takar logam bergagang, takaran sama setiap adukan
    // agar resep umpannya bisa diulang persis.
    const sendokTakarMasArif = buatSendi(sendi.badan, -0.375, 0.10, 0.17);
    sendokTakarMasArif.rotation.set(0.12, 0.45, 0.30);
    bagian(sendokTakarMasArif, polos(new THREE.TorusGeometry(0.034, 0.009, 8, 18)),
      mat.logam, 0, 0.085, 0); // karabiner sendok
    const gagangSendokTakar = kotak(sendokTakarMasArif, 0.035, 0.17, 0.016, mat.logam, 0, -0.02, 0);
    gagangSendokTakar.rotation.z = 0.08;
    const mangkukSendokTakar = bola(sendokTakarMasArif, 0.062, mat.logam, -0.012, -0.145, 0.012);
    mangkukSendokTakar.scale.set(1, 0.62, 0.78);
    bola(sendokTakarMasArif, 0.048, mat.umpan, -0.012, -0.128, 0.020).scale.set(1, 0.45, 0.72);

    // Kartu rangkaian kail di pinggul kiri: papan busa berisi tiga
    // rangkaian siap pakai bersenar dan mata kail kecil — putus
    // satu, langsung ganti tanpa merangkai ulang di tikar.
    const kartuRangkaianKailMasArif = buatSendi(sendi.badan, 0.385, 0.02, 0.13);
    kartuRangkaianKailMasArif.rotation.set(0.06, -0.48, -0.05);
    kotak(kartuRangkaianKailMasArif, 0.20, 0.30, 0.035, mat.celemek, 0, -0.10, 0);
    kotak(kartuRangkaianKailMasArif, 0.17, 0.24, 0.020, mat.aksen, 0, -0.10, 0.022);
    for (let i = 0; i < 3; i++) {
      const y = -0.015 - i * 0.085;
      kotak(kartuRangkaianKailMasArif, 0.14, 0.010, 0.012, mat.kaca, 0, y, 0.038); // senar rangkaian
      bola(kartuRangkaianKailMasArif, 0.014, mat.merah, -0.055, y, 0.042).scale.z = 0.6; // stopper
      const mataKailMasArif = bagian(kartuRangkaianKailMasArif,
        polos(new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI * 1.35)),
        mat.logam, 0.062, y - 0.012, 0.042);
      mataKailMasArif.rotation.z = -0.7;
    }
    kotak(kartuRangkaianKailMasArif, 0.12, 0.035, 0.040, mat.garis, 0, 0.065, 0); // klip kartu

    // Cetakan method feeder + keranjang feeder tergantung di
    // bawah kartu rangkaian: umpan racikan dipadatkan di cetakan
    // lalu dilepas sebagai gumpalan di sekitar mata kail.
    const feederMasArif = buatSendi(sendi.badan, 0.40, -0.24, 0.16);
    feederMasArif.rotation.set(0.10, -0.45, 0.18);
    const cetakanFeederMasArif = tabung(feederMasArif, 0.075, 0.062, 0.055, mat.jaket, -0.055, 0, 0);
    cetakanFeederMasArif.rotation.z = 0.25;
    bola(feederMasArif, 0.052, mat.umpan, -0.070, 0.038, 0.010).scale.set(1, 0.55, 1);
    const keranjangFeederMasArif = buatSendi(feederMasArif, 0.075, -0.015, 0.01);
    for (let i = 0; i < 4; i++) {
      const cincinFeeder = bagian(keranjangFeederMasArif,
        polos(new THREE.TorusGeometry(0.048 - i * 0.004, 0.007, 8, 20)),
        mat.logam, 0, -0.045 + i * 0.032, 0);
      cincinFeeder.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 4; i++) {
      const sudut = i * Math.PI / 2 + 0.4;
      tabung(keranjangFeederMasArif, 0.006, 0.006, 0.11, mat.logam,
        Math.cos(sudut) * 0.044, 0, Math.sin(sudut) * 0.044);
    }
    tabung(keranjangFeederMasArif, 0.012, 0.012, 0.07, mat.hitam, 0, 0.085, 0); // batang pemberat feeder

    // Sarung tangan lateks hanya tangan kiri pengaduk racikan:
    // biru muda menutup punggung tangan dan pergelangan, tangan
    // kanan pemegang joran tetap telanjang agar sentakan terasa.
    const sarungTanganLateksMasArif = buatSendi(sendi.lenganKiri.siku, 0, -0.325, 0.010);
    bola(sarungTanganLateksMasArif, 0.090, mat.lateks, 0, -0.020, 0).scale.set(0.95, 1.08, 0.74);
    tabung(sarungTanganLateksMasArif, 0.084, 0.088, 0.085, mat.lateks, 0, 0.075, 0);
    const lisLateksMasArif = tabung(sarungTanganLateksMasArif, 0.090, 0.090, 0.024, mat.aksen, 0, 0.118, 0);
    lisLateksMasArif.scale.z = 0.82;
    bola(sarungTanganLateksMasArif, 0.030, mat.umpan, 0.035, -0.075, 0.045).scale.set(1, 0.7, 0.5);

    // Celana training bergaris kuning di sisi luar paha dan manset
    // pergelangan: kaki bebas bersila lama di tikar, bukan celana
    // kargo pendek Kang Ujang dan bukan sarung Kakek Maman.
    for (const [kakiArif, s] of [[sendi.kakiKiri, 1], [sendi.kakiKanan, -1]]) {
      const garisTrainingMasArif = kotak(kakiArif.paha, 0.028, 0.38, 0.10,
        mat.garis, s * 0.128, -0.20, 0.01);
      garisTrainingMasArif.rotation.z = -s * 0.04;
      tabung(kakiArif.lutut, 0.104, 0.098, 0.075, mat.celana, 0, -0.335, 0); // manset training
      kotak(kakiArif.lutut, 0.030, 0.075, 0.10, mat.garis, s * 0.098, -0.335, 0.01);
    }

    // Boots karet pendek biru danau: tabung betis berlis atas,
    // lubang tarik di belakang, dan sol bergerigi — tepi danau
    // becek tidak membasahi kaki saat mengambil koja.
    for (const kakiArif of [sendi.kakiKiri, sendi.kakiKanan]) {
      const bootsKaretMasArif = buatSendi(kakiArif.lutut, 0, -0.30, 0);
      tabung(bootsKaretMasArif, 0.118, 0.108, 0.24, mat.sepatu, 0, 0, 0);
      const lisBootsMasArif = tabung(bootsKaretMasArif, 0.122, 0.122, 0.035, mat.garis, 0, 0.115, 0);
      lisBootsMasArif.scale.z = 0.92;
      const lubangTarikBootsMasArif = bagian(bootsKaretMasArif,
        polos(new THREE.TorusGeometry(0.035, 0.010, 8, 18, Math.PI)),
        mat.sepatu, 0, 0.145, -0.105);
      lubangTarikBootsMasArif.rotation.y = Math.PI / 2;
      const solBootsMasArif = buatSendi(kakiArif.pergelanganKaki, 0, -0.045, 0.045);
      kotak(solBootsMasArif, 0.23, 0.055, 0.33, mat.hitam, 0, -0.035, 0.01);
      for (let i = 0; i < 4; i++) {
        kotak(solBootsMasArif, 0.21, 0.026, 0.038, mat.sepatu, 0, -0.072, -0.105 + i * 0.075);
      }
      bola(solBootsMasArif, 0.085, mat.sepatu, 0, 0.015, 0.145).scale.set(1.25, 0.72, 1); // ujung boots
    }
  }
});
