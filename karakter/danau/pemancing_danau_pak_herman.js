// Karakter Pemancing Danau: Pak Herman — pemancing dewasa
// berkumis spesialis fly fishing ikan nila/gurame permukaan,
// duduk bersila di tikar bawah payung hijau sambil memegang
// joran (spot sudut -48° di danau_pemancingan, koja tercelup
// di sisinya). Bukan Kang Ujang spesialis lure/casting, bukan
// Pak Bambang umpan udang hidup, bukan Mas Bagas tegeg lumut:
// siluet lahir dari melempar umpan bulu ringan memakai berat
// fly line — patch bulu di topi, lanyard perkakas dada, kotak
// fly, keranjang line, dan serok kayu di punggung.
tambahTokoh({
  nama: 'Pak Herman (Pemancing)',
  namaPanggilan: 'Pak Herman',
  berkas: 'karakter/danau/pemancing_danau_pak_herman.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  kumis: true,
  mulut: 'senyum',
  rambut: 'topi',
  ransel: false,
  lambai: false,
  tinggi: 1.0,
  warna: {
    kulit: 0xc58c62,
    jaket: 0x4d7c0f,   // kemeja fly hijau zaitun, senada payung spotnya
    aksen: 0x365314,   // panel dada, patch topi, dan manset zaitun tua
    garis: 0xfacc15,   // fly line kuning terang agar loop lemparan terbaca
    celana: 0x3f3f46,  // celana lapangan abu gelap
    topi: 0x78716c,    // topi ember batu
    rambut: 0x261a14,
    bulu: 0xe11d48,    // bulu fly merah muda
    oranye: 0xf97316,  // fly oranye dan tutup floatant
    toska: 0x14b8a6,   // fly toska
    kayu: 0x92400e,    // rangka serok dan dompet leader kulit
    logam: 0xcbd5e1,   // forceps, nipper, dan gesper
    sepatu: 0x57534e   // sepatu trail abu cokelat
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Patch busa di sisi kiri topi berisi tiga fly cadangan
    // tertancap miring — fly kering diganti cepat saat basah
    // tenggelam, tanpa membuka kotak. Mata ayam ventilasi
    // melingkari pita topi agar kepala tidak pengap.
    const patchBuluPakHerman = buatSendi(sendi.kepala, -0.315, 0.30, 0.06);
    patchBuluPakHerman.rotation.set(0.05, -0.85, 0.08);
    kotak(patchBuluPakHerman, 0.16, 0.11, 0.030, mat.aksen, 0, 0, 0);
    kotak(patchBuluPakHerman, 0.16, 0.020, 0.036, mat.garis, 0, 0.055, 0);
    const warnaFlyTopi = [mat.bulu, mat.oranye, mat.toska];
    for (let i = 0; i < 3; i++) {
      const flyCadanganPakHerman = buatSendi(patchBuluPakHerman,
        -0.05 + i * 0.05, 0.005, 0.030);
      flyCadanganPakHerman.rotation.z = -0.55 + i * 0.28;
      const badanFly = tabung(flyCadanganPakHerman, 0.009, 0.013, 0.055,
        warnaFlyTopi[i], 0, 0, 0);
      badanFly.rotation.z = Math.PI / 2;
      const sayapFly = kotak(flyCadanganPakHerman, 0.045, 0.030, 0.006,
        mat.putih, 0.012, 0.022, 0);
      sayapFly.rotation.z = 0.65;
      bola(flyCadanganPakHerman, 0.010, mat.hitam, -0.030, 0, 0.004);
    }
    for (let i = 0; i < 6; i++) {
      const sudutMata = -0.9 + i * 0.36;
      const mataAyamTopiPakHerman = bola(sendi.kepala, 0.013, mat.logam,
        Math.sin(sudutMata) * 0.325, 0.335, Math.cos(sudutMata) * 0.30 - 0.02);
      mataAyamTopiPakHerman.scale.z = 0.55;
    }

    // Panel dada kemeja zaitun tua bergambar loop fly line
    // kuning melengkung berujung fly kecil — tanda teknik
    // lemparannya, bukan panel ikan pemancing lain. Dompet
    // leader kulit di dada kiri menyimpan leader tirus siap
    // pakai agar tidak kusut di saku.
    kotak(sendi.badan, 0.44, 0.52, 0.026, mat.aksen, 0, 0.36, 0.212);
    const panelKemejaPakHerman = kotak(sendi.badan, 0.44, 0.045, 0.032,
      mat.garis, 0, 0.605, 0.216);
    panelKemejaPakHerman.rotation.z = 0.0;
    const loopLinePakHerman = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.125, 0.011, 8, 32, Math.PI * 1.55)),
      mat.garis, -0.03, 0.40, 0.238);
    loopLinePakHerman.scale.y = 1.28;
    loopLinePakHerman.rotation.z = 0.65;
    const flyPanel = buatSendi(sendi.badan, 0.115, 0.285, 0.245);
    flyPanel.rotation.z = -0.7;
    bola(flyPanel, 0.020, mat.bulu, 0, 0, 0).scale.set(1.6, 0.7, 0.6);
    const sayapPanel = kotak(flyPanel, 0.050, 0.032, 0.006, mat.putih, 0.015, 0.024, 0);
    sayapPanel.rotation.z = 0.6;
    const dompetLeaderPakHerman = buatSendi(sendi.badan, -0.17, 0.50, 0.235);
    dompetLeaderPakHerman.rotation.z = 0.10;
    kotak(dompetLeaderPakHerman, 0.15, 0.19, 0.035, mat.kayu, 0, 0, 0);
    kotak(dompetLeaderPakHerman, 0.15, 0.055, 0.042, mat.aksen, 0, 0.065, 0.004);
    kotak(dompetLeaderPakHerman, 0.085, 0.035, 0.010, mat.putih, 0, -0.025, 0.022);
    bola(dompetLeaderPakHerman, 0.016, mat.logam, 0, 0.040, 0.028).scale.z = 0.6;

    // Lanyard perkakas di dada kanan: forceps untuk melepas
    // kail kecil tanpa merobek mulut ikan, nipper pemotong
    // tippet, dan botol floatant agar fly kering tetap
    // mengapung di permukaan. Semua tergantung tali leher
    // agar tidak jatuh ke danau saat kedua tangan sibuk.
    for (const s of [-1, 1]) {
      const lanyardPakHerman = tabung(sendi.badan, 0.009, 0.009, 0.44,
        mat.hitam, 0.17 + s * 0.075, 0.50, 0.245);
      lanyardPakHerman.rotation.z = s * 0.34;
    }
    bola(sendi.badan, 0.020, mat.logam, 0.17, 0.295, 0.252).scale.z = 0.7;
    const forcepsPakHerman = buatSendi(sendi.badan, 0.115, 0.20, 0.255);
    forcepsPakHerman.rotation.z = 0.22;
    for (const s of [-1, 1]) {
      const lenganForceps = kotak(forcepsPakHerman, 0.018, 0.17, 0.014,
        mat.logam, s * 0.016, -0.02, 0);
      lenganForceps.rotation.z = s * 0.13;
      const cincinForceps = bagian(forcepsPakHerman,
        polos(new THREE.TorusGeometry(0.026, 0.007, 8, 20)),
        mat.logam, s * 0.032, -0.125, 0);
      cincinForceps.scale.y = 1.25;
    }
    const nipperPakHerman = buatSendi(sendi.badan, 0.205, 0.225, 0.255);
    nipperPakHerman.rotation.z = -0.18;
    kotak(nipperPakHerman, 0.055, 0.11, 0.022, mat.logam, 0, -0.02, 0);
    kotak(nipperPakHerman, 0.040, 0.028, 0.028, mat.hitam, 0, 0.045, 0.002);
    bola(nipperPakHerman, 0.012, mat.merah, 0, -0.045, 0.016).scale.z = 0.6;
    const floatantPakHerman = buatSendi(sendi.badan, 0.265, 0.185, 0.245);
    floatantPakHerman.rotation.z = -0.30;
    tabung(floatantPakHerman, 0.032, 0.036, 0.10, mat.putih, 0, -0.03, 0);
    tabung(floatantPakHerman, 0.034, 0.034, 0.035, mat.oranye, 0, 0.035, 0);
    kotak(floatantPakHerman, 0.045, 0.035, 0.008, mat.toska, 0, -0.035, 0.034);

    // Kotak fly di pinggul kiri: tutup bening memperlihatkan
    // dua deret fly kering/basah warna-warni berbaris di busa
    // celah, engsel dan kait di tepi — persediaan umpan bulu
    // utamanya, bukan kotak lure Kang Ujang.
    const kotakFlyPakHerman = buatSendi(sendi.badan, 0.43, -0.08, 0.12);
    kotakFlyPakHerman.rotation.set(0.05, -0.45, -0.05);
    kotak(kotakFlyPakHerman, 0.30, 0.22, 0.055, mat.aksen, 0, -0.08, 0);
    kotak(kotakFlyPakHerman, 0.28, 0.20, 0.020, mat.putih, 0, -0.08, 0.038);
    const warnaIsiFly = [mat.bulu, mat.oranye, mat.toska, mat.garis, mat.merah];
    for (let baris = 0; baris < 2; baris++) {
      kotak(kotakFlyPakHerman, 0.26, 0.016, 0.010, mat.hitam,
        0, -0.045 - baris * 0.085, 0.052);
      for (let i = 0; i < 5; i++) {
        const isiFlyPakHerman = bola(kotakFlyPakHerman, 0.017,
          warnaIsiFly[(i + baris * 2) % warnaIsiFly.length],
          -0.10 + i * 0.05, -0.028 - baris * 0.085, 0.058);
        isiFlyPakHerman.scale.set(1.5, 0.75, 0.55);
        const sayapIsi = kotak(kotakFlyPakHerman, 0.032, 0.020, 0.005,
          mat.putih, -0.092 + i * 0.05, -0.012 - baris * 0.085, 0.060);
        sayapIsi.rotation.z = 0.6;
      }
    }
    kotak(kotakFlyPakHerman, 0.30, 0.040, 0.065, mat.garis, 0, 0.045, 0.005);
    kotak(kotakFlyPakHerman, 0.07, 0.045, 0.030, mat.logam, 0, -0.205, 0.020);
    kotak(kotakFlyPakHerman, 0.04, 0.15, 0.025, mat.hitam, 0, 0.12, -0.03);

    // Keranjang line di pinggul kanan: bak stripping basket
    // berlubang drainase dan bertiang pemisah, tempat fly
    // line hasil tarikan ditampung agar tidak kusut di tikar
    // atau tersangkut kaki saat lemparan berikutnya.
    const keranjangLinePakHerman = buatSendi(sendi.badan, -0.43, -0.10, 0.14);
    keranjangLinePakHerman.rotation.set(0.08, 0.48, 0.05);
    kotak(keranjangLinePakHerman, 0.34, 0.20, 0.26, mat.hitam, 0, -0.10, 0);
    kotak(keranjangLinePakHerman, 0.36, 0.035, 0.28, mat.garis, 0, 0.012, 0);
    kotak(keranjangLinePakHerman, 0.30, 0.025, 0.22, mat.aksen, 0, -0.005, 0);
    for (let i = 0; i < 4; i++) {
      const tiangLinePakHerman = tabung(keranjangLinePakHerman,
        0.013, 0.017, 0.13, mat.putih,
        -0.11 + (i % 2) * 0.22, 0.045, -0.06 + Math.floor(i / 2) * 0.12);
      tiangLinePakHerman.rotation.z = (i % 2 ? -1 : 1) * 0.08;
      bola(keranjangLinePakHerman, 0.014, mat.hitam,
        -0.12 + i * 0.08, -0.16, 0.135).scale.z = 0.5;
    }
    const gulunganLineKeranjang = bagian(keranjangLinePakHerman,
      polos(new THREE.TorusGeometry(0.095, 0.016, 8, 28)), mat.garis, 0, 0.035, 0);
    gulunganLineKeranjang.rotation.x = Math.PI / 2;
    gulunganLineKeranjang.scale.set(1.25, 0.85, 1);
    kotak(keranjangLinePakHerman, 0.04, 0.15, 0.025, mat.hitam, 0, 0.10, -0.10);

    // Serok kayu oval di punggung diagonal berklip magnet:
    // ikan nila/gurame ditampung di jala karet agar sisik dan
    // lendir pelindung tidak rusak sebelum dilepas lagi.
    const serokKayuPakHerman = buatSendi(sendi.badan, 0.16, 0.42, -0.27);
    serokKayuPakHerman.rotation.set(-0.10, 0.15, 0.52);
    const rangkaSerok = bagian(serokKayuPakHerman,
      polos(new THREE.TorusGeometry(0.165, 0.020, 10, 36)), mat.kayu, 0, 0.16, 0);
    rangkaSerok.scale.y = 1.32;
    for (let i = -2; i <= 2; i++) {
      const jalaSerokPakHerman = kotak(serokKayuPakHerman, 0.008, 0.40, 0.006,
        mat.aksen, i * 0.055, 0.16, -0.012 - Math.abs(i) * 0.008);
      jalaSerokPakHerman.scale.y = 1 - Math.abs(i) * 0.16;
      const jalaMelintang = kotak(serokKayuPakHerman, 0.29, 0.008, 0.006,
        mat.aksen, 0, 0.16 + i * 0.075, -0.014 - Math.abs(i) * 0.006);
      jalaMelintang.scale.x = 1 - Math.abs(i) * 0.14;
    }
    const gagangSerok = tabung(serokKayuPakHerman, 0.024, 0.028, 0.42,
      mat.kayu, 0, -0.24, 0);
    gagangSerok.rotation.z = 0.03;
    tabung(serokKayuPakHerman, 0.032, 0.032, 0.07, mat.hitam, 0, -0.46, 0);
    bola(serokKayuPakHerman, 0.030, mat.logam, 0, -0.045, 0.025).scale.z = 0.7;

    // Gulungan fly line cadangan di depan pinggang kanan dan
    // sarung jari telunjuk tangan kiri penarik line: line
    // kasar yang ditarik berulang menggesek kulit sampai lecet
    // bila tanpa pelindung stripping guard.
    const gulunganFlyLinePakHerman = buatSendi(sendi.badan, -0.27, -0.03, 0.23);
    gulunganFlyLinePakHerman.rotation.set(0.15, 0.35, 0.1);
    const spoolLine = tabung(gulunganFlyLinePakHerman, 0.065, 0.065, 0.045,
      mat.garis, 0, 0, 0);
    spoolLine.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const flangeSpool = tabung(gulunganFlyLinePakHerman, 0.078, 0.078, 0.014,
        mat.hitam, 0, 0, s * 0.030);
      flangeSpool.rotation.x = Math.PI / 2;
    }
    bola(gulunganFlyLinePakHerman, 0.018, mat.putih, 0, 0, 0.040).scale.z = 0.6;
    const sarungJariPakHerman = buatSendi(sendi.lenganKiri.siku, 0, -0.355, 0.025);
    const pelindungJari = tabung(sarungJariPakHerman, 0.034, 0.030, 0.085,
      mat.aksen, 0.045, -0.055, 0.030);
    pelindungJari.rotation.z = 0.25;
    tabung(sarungJariPakHerman, 0.082, 0.078, 0.040, mat.garis, 0, 0.045, 0);

    // Sepatu trail bersol bergerigi dan toe cap zaitun untuk
    // jalan setapak berbatu menuju spot, kaus kaki wol
    // bergaris kuning di atasnya — bukan sepatu wading felt
    // Pak Bambang dan bukan boots karet Mas Arif.
    for (const kakiHerman of [sendi.kakiKiri, sendi.kakiKanan]) {
      tabung(kakiHerman.pergelanganKaki, 0.088, 0.092, 0.09, mat.aksen, 0, 0.10, -0.01);
      tabung(kakiHerman.pergelanganKaki, 0.092, 0.092, 0.025, mat.garis, 0, 0.145, -0.01);
      const sepatuTrailPakHerman = buatSendi(kakiHerman.pergelanganKaki, 0, -0.01, 0.04);
      kotak(sepatuTrailPakHerman, 0.22, 0.050, 0.33, mat.hitam, 0, -0.070, 0.01);
      for (let i = 0; i < 4; i++)
        kotak(sepatuTrailPakHerman, 0.20, 0.028, 0.045, mat.hitam,
          0, -0.092, -0.11 + i * 0.075);
      bola(sepatuTrailPakHerman, 0.092, mat.sepatu, 0, 0.0, 0.12)
        .scale.set(1.18, 0.72, 1.10);
      bola(sepatuTrailPakHerman, 0.078, mat.aksen, 0, -0.012, 0.175)
        .scale.set(1.22, 0.62, 0.72);
      kotak(sepatuTrailPakHerman, 0.20, 0.11, 0.18, mat.sepatu, 0, 0.02, -0.05);
      for (let i = 0; i < 3; i++) {
        const taliTrail = kotak(sepatuTrailPakHerman, 0.15, 0.020, 0.028,
          mat.garis, 0, 0.045 + i * 0.034, 0.060 - i * 0.034);
        taliTrail.rotation.x = -0.35;
        taliTrail.rotation.z = (i % 2 ? -1 : 1) * 0.18;
      }
    }
  }
});
