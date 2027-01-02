// Karakter Pemancing Danau: Mbak Nisa — pemancing dewasa muda
// berkuncir spesialis pelampung waggler ikan mas/tawes siang
// hari, duduk bersila di tikar bawah payung toska sambil
// memegang joran (spot sudut -132° di danau_pemancingan, koja
// tercelup di sisinya). Bukan Bu Wati bercepol batik, bukan
// Kang Ujang lure/casting, bukan Mas Bagas tegeg lumut:
// siluet lahir dari membaca ujung pelampung dan melepas ikan
// kembali — scrunchie kuncir, panel pelampung waggler, tabung
// pelampung cadangan, umpan jagung manis, timbangan digital,
// matras ikan tergulung, tripod HP dokumentasi tangkapan.
tambahTokoh({
  nama: 'Mbak Nisa (Pemancing)',
  namaPanggilan: 'Mbak Nisa',
  berkas: 'karakter/danau/pemancing_danau_mbak_nisa.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  mulut: 'senyum',
  rambut: 'kuncir',
  ransel: false,
  lambai: false,
  tinggi: 0.95,
  warna: {
    kulit: 0xe5b58d,
    jaket: 0x0891b2,   // kaos toska, senada payung spotnya
    aksen: 0xecfeff,   // panel dada + lis putih
    garis: 0xfacc15,   // ujung pelampung + scrunchie kuning
    celana: 0x1e293b,  // legging capri slate
    rambut: 0x2c1e16,
    sepatu: 0x155e75,  // sepatu air toska tua
    jagung: 0xfde047,  // umpan jagung manis
    logam: 0xcbd5e1,   // kail + timbangan
    merah: 0xef4444    // badan pelampung waggler
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Scrunchie kuning melingkari pangkal kuncir + jepit bintang
    // kecil sisi kanan: rambut tidak jatuh ke mata saat menatap
    // ujung pelampung berjam-jam. Bukan konde Bu Wati.
    const scrunchieMbakNisa = buatSendi(sendi.kepala, 0, 0.34, -0.30);
    scrunchieMbakNisa.rotation.x = 0.9;
    bagian(scrunchieMbakNisa, polos(new THREE.TorusGeometry(0.085, 0.038, 10, 20)),
      mat.garis, 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      bola(scrunchieMbakNisa, 0.040, mat.garis,
        Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0).scale.z = 0.8;
    }
    const jepitBintangMbakNisa = buatSendi(sendi.kepala, 0.30, 0.24, 0.14);
    jepitBintangMbakNisa.rotation.set(0.2, 0.7, 0.3);
    kotak(jepitBintangMbakNisa, 0.11, 0.022, 0.03, mat.logam, 0, 0, 0);
    bola(jepitBintangMbakNisa, 0.032, mat.garis, 0.045, 0.01, 0.02).scale.z = 0.6;

    // Panel kaos pelampung waggler menutup ritsleting jaket
    // bawaan: pelampung tegak berbadan merah berujung kuning
    // di atas riak air toska — yang dibaca matanya sepanjang
    // hari, bukan siluet ikan pemancing lain.
    kotak(sendi.badan, 0.44, 0.42, 0.028, mat.aksen, 0, 0.44, 0.212);
    const pelampungPanelMbakNisa = buatSendi(sendi.badan, 0, 0.48, 0.232);
    tabung(pelampungPanelMbakNisa, 0.014, 0.014, 0.13, mat.garis, 0, 0.085, 0); // antena kuning
    bola(pelampungPanelMbakNisa, 0.055, mat.merah, 0, -0.015, 0).scale.set(0.85, 1.25, 0.45);
    tabung(pelampungPanelMbakNisa, 0.010, 0.016, 0.07, mat.hitam, 0, -0.115, 0); // lunas waggler
    for (let i = 0; i < 3; i++) {
      const riakMbakNisa = bagian(pelampungPanelMbakNisa,
        polos(new THREE.TorusGeometry(0.075 + i * 0.045, 0.008, 8, 24, Math.PI)),
        mat.jaket, 0, -0.135 - i * 0.012, 0.005);
      riakMbakNisa.rotation.z = Math.PI; // riak setengah lingkaran di permukaan
      riakMbakNisa.scale.y = 0.45;
    }

    // Tabung pelampung cadangan bening di pinggang kanan: tiga
    // waggler beda warna siap ganti mengikuti angin dan arus,
    // terlihat dari luar tabung. Bukan kotak lure Kang Ujang.
    const tabungPelampungMbakNisa = buatSendi(sendi.badan, -0.40, -0.04, 0.15);
    tabungPelampungMbakNisa.rotation.set(0.06, 0.45, 0.10);
    tabung(tabungPelampungMbakNisa, 0.075, 0.075, 0.34, mat.aksen, 0, -0.10, 0);
    tabung(tabungPelampungMbakNisa, 0.082, 0.082, 0.05, mat.jaket, 0, 0.095, 0); // tutup tabung
    const warnaWaggler = [mat.merah, mat.garis, mat.jaket];
    for (let i = 0; i < 3; i++) {
      const wagglerCadangan = buatSendi(tabungPelampungMbakNisa,
        -0.035 + i * 0.035, -0.10 + (i % 2) * 0.03, 0.045);
      tabung(wagglerCadangan, 0.008, 0.008, 0.09, mat.garis, 0, 0.075, 0);
      bola(wagglerCadangan, 0.030, warnaWaggler[i], 0, 0, 0).scale.set(0.85, 1.3, 0.85);
      tabung(wagglerCadangan, 0.006, 0.010, 0.06, mat.hitam, 0, -0.07, 0);
    }
    kotak(tabungPelampungMbakNisa, 0.035, 0.14, 0.02, mat.hitam, 0, 0.17, -0.02); // gantungan ikat pinggang

    // Wadah umpan jagung manis di pinggang kiri: cup bening
    // berisi butir jagung kuning umpan ikan mas, sendok kecil
    // terselip di tutupnya. Bukan lumut Mas Bagas, bukan
    // racikan essence Mas Arif.
    const wadahJagungMbakNisa = buatSendi(sendi.badan, 0.40, -0.06, 0.15);
    wadahJagungMbakNisa.rotation.set(0.06, -0.45, -0.06);
    tabung(wadahJagungMbakNisa, 0.085, 0.070, 0.15, mat.aksen, 0, -0.08, 0);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      bola(wadahJagungMbakNisa, 0.026, mat.jagung,
        Math.cos(a) * 0.045, -0.025 + (i % 3) * 0.02, Math.sin(a) * 0.045 + 0.03)
        .scale.y = 1.25; // butir jagung menyembul
    }
    bola(wadahJagungMbakNisa, 0.028, mat.jagung, 0, 0.005, 0.045).scale.y = 1.25;
    const sendokJagungMbakNisa = kotak(wadahJagungMbakNisa, 0.025, 0.16, 0.012,
      mat.logam, 0.07, 0.02, 0.03);
    sendokJagungMbakNisa.rotation.z = -0.5;
    kotak(wadahJagungMbakNisa, 0.035, 0.13, 0.02, mat.hitam, 0, 0.08, -0.02);

    // Timbangan digital gantung di bawah tabung pelampung:
    // layar kecil + kait logam — ikan ditimbang, difoto, lalu
    // dilepas kembali ke danau.
    const timbanganMbakNisa = buatSendi(sendi.badan, -0.42, -0.38, 0.18);
    timbanganMbakNisa.rotation.set(0.08, 0.45, 0.08);
    kotak(timbanganMbakNisa, 0.11, 0.16, 0.045, mat.hitam, 0, 0, 0);
    kotak(timbanganMbakNisa, 0.075, 0.045, 0.012, mat.aksen, 0, 0.035, 0.026); // layar LCD
    bola(timbanganMbakNisa, 0.014, mat.merah, 0, -0.035, 0.026).scale.z = 0.6; // tombol daya
    const kaitTimbanganMbakNisa = bagian(timbanganMbakNisa,
      polos(new THREE.TorusGeometry(0.032, 0.008, 8, 18, Math.PI * 1.3)),
      mat.logam, 0, -0.125, 0);
    kaitTimbanganMbakNisa.rotation.z = 2.4;

    // Matras ikan (unhooking mat) tergulung diagonal di
    // punggung berikat strap kuning: ikan diletakkan di matras
    // basah saat kail dilepas agar sisiknya tidak rusak —
    // catch and release, bukan koja penuh ikan.
    const matrasIkanMbakNisa = buatSendi(sendi.badan, 0.14, 0.36, -0.26);
    matrasIkanMbakNisa.rotation.set(-0.06, -0.2, -0.5);
    tabung(matrasIkanMbakNisa, 0.085, 0.085, 0.58, mat.jaket, 0, 0, 0);
    tabung(matrasIkanMbakNisa, 0.060, 0.060, 0.585, mat.aksen, 0, 0, 0); // lapisan dalam tergulung
    for (const y of [-0.18, 0.18]) {
      const strapMatrasMbakNisa = tabung(matrasIkanMbakNisa, 0.092, 0.092, 0.045,
        mat.garis, 0, y, 0);
      strapMatrasMbakNisa.scale.z = 0.95;
    }
    bola(matrasIkanMbakNisa, 0.05, mat.jaket, 0, 0.30, 0).scale.y = 0.6; // ujung gulungan

    // Tripod mini + HP di pinggul kiri bawah: mendokumentasikan
    // tangkapan sebelum dilepas, layar menghadap keluar.
    const tripodHpMbakNisa = buatSendi(sendi.badan, 0.42, -0.36, 0.14);
    tripodHpMbakNisa.rotation.set(0.08, -0.5, -0.06);
    kotak(tripodHpMbakNisa, 0.10, 0.17, 0.025, mat.hitam, 0, 0.02, 0.02); // HP
    kotak(tripodHpMbakNisa, 0.082, 0.145, 0.010, mat.jaket, 0, 0.02, 0.036); // layar menyala
    bola(tripodHpMbakNisa, 0.013, mat.merah, 0.028, 0.075, 0.042).scale.z = 0.6; // indikator rekam
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + 0.5;
      const kakiTripodMbakNisa = tabung(tripodHpMbakNisa, 0.010, 0.013, 0.20,
        mat.hitam, Math.cos(a) * 0.045, -0.15, Math.sin(a) * 0.045);
      kakiTripodMbakNisa.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    }

    // Handuk microfiber toska tersampir di bahu kanan untuk
    // membasahi tangan sebelum memegang ikan.
    const handukMbakNisa = buatSendi(sendi.badan, -0.30, 0.62, 0.05);
    handukMbakNisa.rotation.set(0.15, 0.3, 0.18);
    kotak(handukMbakNisa, 0.13, 0.30, 0.030, mat.jaket, 0, -0.10, 0.10);
    kotak(handukMbakNisa, 0.13, 0.035, 0.034, mat.garis, 0, -0.22, 0.10); // lis handuk
    kotak(handukMbakNisa, 0.13, 0.20, 0.030, mat.jaket, 0, -0.05, -0.10);

    // Legging capri berlis toska di betis + sepatu air berlubang
    // drainase: kaki boleh basah di tepi danau tanpa sepatu
    // penuh air. Bukan boots Mas Arif, bukan kets Mas Rizky.
    for (const kakiNisa of [sendi.kakiKiri, sendi.kakiKanan]) {
      const lisCapriMbakNisa = tabung(kakiNisa.lutut, 0.108, 0.104, 0.05, mat.jaket, 0, -0.30, 0);
      lisCapriMbakNisa.scale.z = 0.92;
      const sepatuAirMbakNisa = buatSendi(kakiNisa.pergelanganKaki, 0, -0.045, 0.045);
      kotak(sepatuAirMbakNisa, 0.21, 0.04, 0.32, mat.aksen, 0, -0.05, 0.01); // sol sepatu air
      bola(sepatuAirMbakNisa, 0.088, mat.sepatu, 0, 0.005, 0.12).scale.set(1.2, 0.68, 1.05);
      kotak(sepatuAirMbakNisa, 0.19, 0.075, 0.16, mat.sepatu, 0, 0.005, -0.045);
      for (let i = 0; i < 3; i++)
        bola(sepatuAirMbakNisa, 0.016, mat.hitam, -0.05 + i * 0.05, 0.045, 0.10)
          .scale.set(1, 0.6, 1); // lubang drainase sepatu air
      kotak(sepatuAirMbakNisa, 0.195, 0.028, 0.045, mat.garis, 0, -0.01, 0.08); // strap kuning
    }
  }
});
