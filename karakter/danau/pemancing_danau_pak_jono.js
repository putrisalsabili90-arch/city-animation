// Karakter Pemancing Danau: Pak Jono — pemancing dewasa
// berkumis bercaping spesialis microfishing ikan betok/sepat
// umpan kroto, duduk bersila di tikar bawah payung amber
// sambil memegang joran (spot sudut 18° di danau_pemancingan,
// koja tercelup di sisinya). Bukan Kakek Maman yang juga
// bercaping (lansia bersarung dan tongkat), bukan Mas Bagas
// tegeg lumut nila, bukan Mbak Nisa pelampung waggler:
// siluet lahir dari berburu ikan kecil berkail mikro —
// anyaman caping berikat, panel betok, loupe pembesar,
// wadah kroto berpinset, kartu kail mikro, tank observasi
// berpenanda ukur, dan tabung joran tanago pendek.
tambahTokoh({
  nama: 'Pak Jono (Pemancing)',
  namaPanggilan: 'Pak Jono',
  berkas: 'karakter/danau/pemancing_danau_pak_jono.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  kumis: true,
  mulut: 'senyum',
  rambut: 'pendek',
  ransel: false,
  lambai: false,
  tinggi: 0.99,
  aksesori: ['caping'],
  warna: {
    kulit: 0xb9825a,
    jaket: 0xb45309,   // kemeja cokelat amber, senada payung spotnya
    aksen: 0x78350f,   // panel dada dan ikat anyaman cokelat tua
    garis: 0xfde68a,   // lis krem dan penanda ukur
    celana: 0x292524,  // celana lapangan arang
    topi: 0xc9a252,    // caping bambu
    rambut: 0x2b1e17,
    kroto: 0xfef3c7,   // telur semut rangrang pucat
    daun: 0x4d7c0f,    // daun pembungkus kroto dan tanaman tank
    betok: 0x365314,   // badan betok hijau zaitun gelap
    sirip: 0xa16207,   // sirip betok kekuningan
    kaca: 0xbae6fd,    // dinding tank observasi dan lensa loupe
    air: 0x38bdf8,     // air tank observasi
    logam: 0xcbd5e1,   // pinset, kail mikro, dan cincin loupe
    sepatu: 0x57534e   // sepatu karet kebun abu cokelat
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Anyaman caping dipertegas bilah radial mengikuti lereng
    // kerucut dan ikat keliling cokelat tua — caping kerja
    // yang dianyam rapat untuk teduh lama di tepi danau,
    // bukan tambalan + tali dagu Kakek Maman. Klip kecil di
    // tepi depan menahan pelampung mikro cadangan agar tidak
    // hilang tertiup angin saat tangan memasang kroto.
    const anyamanCapingPakJono = buatSendi(sendi.kepala, 0, 0.42, -0.03);
    for (let i = 0; i < 12; i++) {
      const sudutAnyaman = i / 12 * Math.PI * 2;
      const bilahAnyamanPakJono = kotak(anyamanCapingPakJono,
        0.018, 0.012, 0.47, i % 2 ? mat.aksen : mat.garis,
        Math.sin(sudutAnyaman) * 0.255, -0.055,
        Math.cos(sudutAnyaman) * 0.255);
      bilahAnyamanPakJono.rotation.y = sudutAnyaman;
      bilahAnyamanPakJono.rotation.x = Math.cos(sudutAnyaman) * 0.43;
      bilahAnyamanPakJono.rotation.z = -Math.sin(sudutAnyaman) * 0.43;
    }
    const ikatAnyamanPakJono = bagian(anyamanCapingPakJono,
      polos(new THREE.TorusGeometry(0.365, 0.018, 8, 40)),
      mat.aksen, 0, -0.035, 0);
    ikatAnyamanPakJono.rotation.x = Math.PI / 2;
    ikatAnyamanPakJono.scale.z = 0.42;
    const klipPelampungPakJono = buatSendi(sendi.kepala, 0.30, 0.335, 0.34);
    klipPelampungPakJono.rotation.set(0.35, 0.55, -0.25);
    kotak(klipPelampungPakJono, 0.055, 0.025, 0.035, mat.logam, 0, 0.025, 0);
    bola(klipPelampungPakJono, 0.030, mat.merah, 0, -0.025, 0.012)
      .scale.set(0.75, 1.25, 0.75);
    tabung(klipPelampungPakJono, 0.006, 0.006, 0.085, mat.putih, 0, 0.045, 0.012);

    // Panel dada cokelat tua bergambar betok pipih bersirip
    // punggung berduri dan garis gelap melintang: targetnya
    // ikan kecil rawa, bukan panel nila Mas Bagas atau lele
    // Mas Rizky. Gelembung kecil menandai ikan permukaan.
    kotak(sendi.badan, 0.44, 0.52, 0.026, mat.aksen, 0, 0.36, 0.212);
    kotak(sendi.badan, 0.44, 0.045, 0.032, mat.garis, 0, 0.605, 0.216);
    const panelBetokPakJono = buatSendi(sendi.badan, -0.03, 0.39, 0.238);
    bola(panelBetokPakJono, 0.105, mat.betok, 0, 0, 0)
      .scale.set(1.45, 1.02, 0.28);
    for (let i = 0; i < 4; i++) {
      const garisBetok = kotak(panelBetokPakJono, 0.026, 0.16, 0.012,
        mat.hitam, -0.075 + i * 0.055, 0.005, 0.028);
      garisBetok.rotation.z = -0.16 + i * 0.05;
    }
    for (let i = 0; i < 5; i++) {
      const duriSiripPakJono = kotak(panelBetokPakJono, 0.018, 0.075, 0.010,
        mat.sirip, -0.085 + i * 0.045, 0.125 - Math.abs(i - 2) * 0.012, 0.010);
      duriSiripPakJono.rotation.z = -0.28 + i * 0.10;
    }
    const ekorBetok = kotak(panelBetokPakJono, 0.11, 0.13, 0.012,
      mat.sirip, 0.185, 0, 0.008);
    ekorBetok.rotation.z = 0.18;
    bola(panelBetokPakJono, 0.018, mat.putih, -0.105, 0.035, 0.034)
      .scale.z = 0.55;
    bola(panelBetokPakJono, 0.009, mat.hitam, -0.105, 0.035, 0.044)
      .scale.z = 0.55;
    for (let i = 0; i < 3; i++)
      bola(panelBetokPakJono, 0.016 + i * 0.005, mat.kaca,
        -0.16 + i * 0.035, 0.105 + i * 0.045, 0.026).scale.z = 0.45;

    // Loupe pembesar tergantung tali di dada kanan: kail
    // mikro dan kroto sebesar butir nasi hanya bisa dipasang
    // bila mata dibantu lensa, bukan kacamata polarisasi
    // pemancing lure. Cincin logam dan gagang pendeknya
    // terjangkau tangan tanpa melepas joran lama-lama.
    for (const s of [-1, 1]) {
      const taliLoupePakJono = tabung(sendi.badan, 0.008, 0.008, 0.42,
        mat.hitam, 0.19 + s * 0.07, 0.52, 0.242);
      taliLoupePakJono.rotation.z = s * 0.32;
    }
    const loupePakJono = buatSendi(sendi.badan, 0.19, 0.24, 0.255);
    loupePakJono.rotation.z = -0.16;
    bagian(loupePakJono, polos(new THREE.TorusGeometry(0.072, 0.013, 10, 32)),
      mat.logam, 0, 0, 0);
    const lensaLoupePakJono = tabung(loupePakJono, 0.064, 0.064, 0.008,
      mat.kaca, 0, 0, 0);
    lensaLoupePakJono.rotation.x = Math.PI / 2;
    const gagangLoupe = tabung(loupePakJono, 0.016, 0.019, 0.13,
      mat.aksen, 0.035, -0.125, 0);
    gagangLoupe.rotation.z = 0.28;
    bola(loupePakJono, 0.020, mat.merah, -0.045, 0.075, 0.012).scale.z = 0.65;

    // Wadah kroto di pinggang kanan: tabung bambu bertutup
    // anyaman miring terbuka, daun pisang dan gumpalan kroto
    // pucat menyembul. Pinset terjepit di sisinya untuk
    // mengambil satu butir kroto tanpa menghancurkannya.
    const wadahKrotoPakJono = buatSendi(sendi.badan, -0.40, -0.03, 0.13);
    wadahKrotoPakJono.rotation.set(0.06, 0.42, 0.04);
    tabung(wadahKrotoPakJono, 0.105, 0.092, 0.24, mat.topi, 0, -0.10, 0);
    tabung(wadahKrotoPakJono, 0.112, 0.112, 0.035, mat.aksen, 0, 0.025, 0);
    const tutupKrotoPakJono = tabung(wadahKrotoPakJono, 0.105, 0.105, 0.030,
      mat.daun, 0.075, 0.085, -0.045);
    tutupKrotoPakJono.rotation.z = -0.55;
    bola(wadahKrotoPakJono, 0.085, mat.daun, 0, 0.045, 0)
      .scale.set(1.05, 0.38, 1.05);
    for (let i = 0; i < 9; i++) {
      const butirKrotoPakJono = bola(wadahKrotoPakJono, 0.020, mat.kroto,
        -0.055 + (i % 3) * 0.055, 0.075 + Math.floor(i / 3) * 0.018,
        -0.045 + Math.floor(i / 3) * 0.045);
      butirKrotoPakJono.scale.set(1.35, 0.72, 0.82);
      butirKrotoPakJono.rotation.y = i * 0.7;
    }
    const pinsetKrotoPakJono = buatSendi(wadahKrotoPakJono, 0.125, -0.02, 0.055);
    pinsetKrotoPakJono.rotation.z = 0.18;
    for (const s of [-1, 1]) {
      const lenganPinset = kotak(pinsetKrotoPakJono, 0.014, 0.24, 0.010,
        mat.logam, s * 0.016, -0.08, 0);
      lenganPinset.rotation.z = s * 0.055;
    }
    kotak(pinsetKrotoPakJono, 0.045, 0.035, 0.018, mat.merah, 0, 0.045, 0);
    kotak(wadahKrotoPakJono, 0.035, 0.16, 0.025, mat.hitam, 0, 0.10, -0.09);

    // Tank observasi bening di pinggul kiri: betok tangkapan
    // difoto dan diukur di air sebelum dilepas, lengkap
    // tanaman air, garis ukur sentimeter, tutup berlubang,
    // dan pegangan. Ini penanda microfishing-nya, bukan
    // ember aerator udang Pak Bambang.
    const tankObservasiPakJono = buatSendi(sendi.badan, 0.42, -0.08, 0.13);
    tankObservasiPakJono.rotation.set(0.04, -0.45, -0.04);
    kotak(tankObservasiPakJono, 0.32, 0.24, 0.20, mat.kaca, 0, -0.10, 0);
    kotak(tankObservasiPakJono, 0.29, 0.17, 0.17, mat.air, 0, -0.125, 0);
    kotak(tankObservasiPakJono, 0.34, 0.035, 0.22, mat.aksen, 0, 0.035, 0);
    for (let i = 0; i < 5; i++)
      bola(tankObservasiPakJono, 0.013, mat.hitam,
        -0.11 + i * 0.055, 0.058, 0.055).scale.y = 0.45;
    const peganganTank = bagian(tankObservasiPakJono,
      polos(new THREE.TorusGeometry(0.085, 0.013, 8, 24, Math.PI)),
      mat.hitam, 0, 0.055, 0);
    peganganTank.rotation.z = 0;
    const betokTankPakJono = buatSendi(tankObservasiPakJono, -0.02, -0.12, 0.105);
    bola(betokTankPakJono, 0.055, mat.betok, 0, 0, 0)
      .scale.set(1.45, 1.0, 0.35);
    kotak(betokTankPakJono, 0.055, 0.07, 0.010, mat.sirip, 0.095, 0, 0)
      .rotation.z = 0.15;
    bola(betokTankPakJono, 0.010, mat.putih, -0.055, 0.018, 0.020)
      .scale.z = 0.55;
    for (let i = 0; i < 3; i++) {
      const tanamanTankPakJono = kotak(tankObservasiPakJono, 0.018, 0.16, 0.008,
        mat.daun, 0.105 + i * 0.025, -0.13, 0.105);
      tanamanTankPakJono.rotation.z = -0.18 + i * 0.16;
    }
    for (let i = 0; i < 6; i++)
      kotak(tankObservasiPakJono, 0.010, i % 5 === 0 ? 0.055 : 0.032, 0.008,
        mat.putih, -0.125 + i * 0.05, -0.205, 0.105);
    kotak(tankObservasiPakJono, 0.04, 0.15, 0.025, mat.hitam, 0, 0.12, -0.08);

    // Kartu kail mikro di depan pinggang kiri: tiga baris
    // rangkaian senar tipis berkail kecil dan pemberat butir,
    // siap diganti bila kail tersangkut eceng gondok. Meteran
    // mini tergantung di sampingnya untuk mencatat panjang
    // betok sebelum dilepas.
    const kartuKailMikroPakJono = buatSendi(sendi.badan, 0.25, -0.02, 0.24);
    kartuKailMikroPakJono.rotation.set(0.08, -0.22, 0.06);
    kotak(kartuKailMikroPakJono, 0.20, 0.26, 0.025, mat.garis, 0, -0.10, 0);
    kotak(kartuKailMikroPakJono, 0.20, 0.045, 0.032, mat.merah, 0, 0.012, 0.002);
    for (let baris = 0; baris < 3; baris++) {
      const yKail = -0.055 - baris * 0.07;
      kotak(kartuKailMikroPakJono, 0.16, 0.008, 0.008, mat.kaca, 0, yKail, 0.020);
      const kailMikroPakJono = bagian(kartuKailMikroPakJono,
        polos(new THREE.TorusGeometry(0.020, 0.005, 6, 16, Math.PI * 1.35)),
        mat.logam, 0.065, yKail - 0.018, 0.024);
      kailMikroPakJono.rotation.z = -0.7;
      bola(kartuKailMikroPakJono, 0.014, mat.hitam, -0.045, yKail - 0.012, 0.024)
        .scale.y = 0.8;
      bola(kartuKailMikroPakJono, 0.016, mat.merah, -0.075, yKail + 0.012, 0.024)
        .scale.set(0.75, 1.2, 0.75);
    }
    const meteranMiniPakJono = buatSendi(sendi.badan, -0.24, -0.04, 0.24);
    meteranMiniPakJono.rotation.z = 0.12;
    tabung(meteranMiniPakJono, 0.052, 0.052, 0.045, mat.merah, 0, -0.05, 0)
      .rotation.x = Math.PI / 2;
    bola(meteranMiniPakJono, 0.020, mat.putih, 0, -0.05, 0.026).scale.z = 0.55;
    kotak(meteranMiniPakJono, 0.035, 0.11, 0.010, mat.garis, 0.045, -0.13, 0.018)
      .rotation.z = -0.18;

    // Tabung bambu joran tanago pendek diagonal di punggung:
    // joran microfishing hanya sekitar semeter dan rapuh,
    // jadi dibawa dalam tabung berpenutup kain + tali selempang,
    // bukan tongkat jalan Kakek Maman atau serok Pak Herman.
    const tabungJoranPakJono = buatSendi(sendi.badan, -0.08, 0.36, -0.27);
    tabungJoranPakJono.rotation.set(-0.08, -0.12, -0.58);
    tabung(tabungJoranPakJono, 0.055, 0.060, 0.86, mat.topi, 0, 0, 0);
    for (let i = 0; i < 4; i++)
      tabung(tabungJoranPakJono, 0.064, 0.064, 0.028, mat.aksen,
        0, -0.30 + i * 0.20, 0);
    tabung(tabungJoranPakJono, 0.062, 0.050, 0.11, mat.merah, 0, 0.47, 0);
    bola(tabungJoranPakJono, 0.035, mat.garis, 0, 0.545, 0)
      .scale.set(1, 0.65, 1);
    const taliTabungJoran = kotak(sendi.badan, 0.045, 0.82, 0.022,
      mat.aksen, -0.08, 0.34, 0.238);
    taliTabungJoran.rotation.z = 0.62;
    kotak(sendi.badan, 0.09, 0.065, 0.035, mat.logam, 0.08, 0.50, 0.252);

    // Gelang karet senar di pergelangan kiri berisi pelampung
    // mikro dan pemberat cadangan; sepatu karet kebun berstrap
    // pergelangan dan sol beralur untuk lumpur tepi danau.
    const gelangSenarPakJono = bagian(sendi.lenganKiri.siku,
      polos(new THREE.TorusGeometry(0.082, 0.016, 8, 24)),
      mat.merah, 0, -0.285, 0);
    gelangSenarPakJono.rotation.x = Math.PI / 2;
    bola(sendi.lenganKiri.siku, 0.024, mat.putih, 0.075, -0.30, 0.035)
      .scale.set(0.75, 1.2, 0.75);
    bola(sendi.lenganKiri.siku, 0.018, mat.hitam, -0.07, -0.315, 0.03);
    for (const kakiJono of [sendi.kakiKiri, sendi.kakiKanan]) {
      tabung(kakiJono.pergelanganKaki, 0.090, 0.096, 0.10, mat.sepatu,
        0, 0.085, -0.01);
      tabung(kakiJono.pergelanganKaki, 0.098, 0.098, 0.030, mat.merah,
        0, 0.135, -0.01);
      const sepatuKaretPakJono = buatSendi(kakiJono.pergelanganKaki, 0, -0.01, 0.04);
      kotak(sepatuKaretPakJono, 0.22, 0.055, 0.34, mat.hitam, 0, -0.070, 0.01);
      for (let i = 0; i < 4; i++)
        kotak(sepatuKaretPakJono, 0.20, 0.026, 0.040, mat.hitam,
          0, -0.095, -0.11 + i * 0.075);
      bola(sepatuKaretPakJono, 0.094, mat.sepatu, 0, 0.0, 0.12)
        .scale.set(1.16, 0.72, 1.12);
      bola(sepatuKaretPakJono, 0.080, mat.aksen, 0, -0.014, 0.178)
        .scale.set(1.20, 0.60, 0.70);
      kotak(sepatuKaretPakJono, 0.20, 0.12, 0.19, mat.sepatu, 0, 0.025, -0.05);
      kotak(sepatuKaretPakJono, 0.21, 0.035, 0.055, mat.garis, 0, 0.075, 0.035);
    }
  }
});
