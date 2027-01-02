// Karakter Hansip: petugas keamanan lingkungan/Linmas yang siaga
// di Pos Ronda (duduk santai sambil ngopi), membantu Polisi
// mengejar dan memborgol Penjahat lalu menyerahkannya ke Polisi,
// mengembalikan kendaraan curian ke parkir asalnya, dan pulang
// dijemput rekannya dengan Motor Patroli Hansip. Bukan Polisi
// (seragam cokelat + lencana, berwenang memasukkan tahanan ke sel)
// dan bukan Security gedung (seragam dongker + earpiece + lencana
// emas): siluet lahir dari ronda malam kampung — seragam hijau
// Linmas berpita pantul, sarung kotak tersampir di bahu untuk
// dingin malam, HT dan peluit untuk memanggil warga, buku mutasi
// dan kartu jadwal ronda di saku dada, tongkat kentongan bambu
// berongga di pinggul kiri, senter besar di pinggul kanan, borgol
// siap pakai dan kunci gerbang pos di sabuk, patch lengan dan ban
// lengan ronda, serta sepatu bot untuk patroli jalan kampung.
tambahTokoh({
  nama: 'Hansip',
  berkas: 'karakter/hansip.js',
  kategori: 'layanan',
  lokasi: 'Pos Ronda',
  kumis: true,
  mulut: 'senyum',
  alis: 0.022,
  rambut: 'pendek',
  ransel: false,
  aksesori: ['topiDinas'],
  warna: {
    kulit: 0x9c6844,
    rambut: 0x241a14,
    jaket: 0x5f7f45,   // seragam Linmas hijau
    celana: 0x3f552f,
    topi: 0x4c6636,
    garis: 0xfacc15,   // lis kuning seragam
    aksen: 0xfacc15,
    sepatu: 0x20241f,
    emas: 0xd9a441,
    hitam: 0x1c1c22,
    putih: 0xffffff,
    merah: 0xc62f2f,
    perak: 0xd7dde6,
    cokelat: 0x7c4d2b,
    bambu: 0xc9a86a,
    hijauTua: 0x2f4a24,
    biru: 0x2563eb
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // --- Seragam Linmas -------------------------------------------
    // Panel kemeja dinas menutup ritsleting jaket bawaan: kerah
    // tegak, plaket berkancing, saku dada asimetris berisi buku
    // mutasi (kiri) dan kartu jadwal ronda (kanan), lencana Linmas
    // dan papan nama, serta pita pantul agar terbaca senter warga
    // dan lampu kendaraan saat patroli malam.
    const panelSeragamHansip = kotak(sendi.badan, 0.44, 0.66, 0.03, mat.jaket, 0, 0.33, 0.212);
    panelSeragamHansip.rotation.x = -0.04;
    const kerahSeragamHansip = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.105, 0.026, 10, 24)), mat.hijauTua, 0, 0.685, 0.10);
    kerahSeragamHansip.rotation.x = Math.PI / 2 - 0.35;
    kerahSeragamHansip.scale.set(1, 1.25, 1);
    kotak(sendi.badan, 0.055, 0.58, 0.018, mat.hijauTua, 0, 0.34, 0.232);
    for (const ky of [0.58, 0.46, 0.34, 0.22]) {
      const kancingSeragamHansip = bola(sendi.badan, 0.016, mat.emas, 0, ky, 0.242);
      kancingSeragamHansip.scale.z = 0.55;
    }
    // Saku dada kiri: buku mutasi ronda menyembul + pulpen.
    const sakuMutasiHansip = buatSendi(sendi.badan, 0.155, 0.36, 0.228);
    sakuMutasiHansip.rotation.y = 0.38;
    kotak(sakuMutasiHansip, 0.14, 0.16, 0.03, mat.hijauTua, 0, 0, 0);
    kotak(sakuMutasiHansip, 0.14, 0.035, 0.034, mat.jaket, 0, 0.08, 0.002);
    bola(sakuMutasiHansip, 0.014, mat.emas, 0, 0.08, 0.022).scale.z = 0.55;
    const bukuMutasiHansip = kotak(sakuMutasiHansip, 0.10, 0.15, 0.032, mat.biru, -0.012, 0.115, -0.004);
    bukuMutasiHansip.rotation.z = 0.05;
    kotak(sakuMutasiHansip, 0.07, 0.02, 0.034, mat.putih, -0.012, 0.15, -0.004).rotation.z = 0.05;
    const pulpenMutasiHansip = tabung(sakuMutasiHansip, 0.009, 0.009, 0.13, mat.merah, 0.045, 0.13, 0.004);
    pulpenMutasiHansip.rotation.z = -0.08;
    // Saku dada kanan: kartu jadwal ronda berstrip giliran jaga.
    const sakuJadwalHansip = buatSendi(sendi.badan, -0.155, 0.36, 0.228);
    sakuJadwalHansip.rotation.y = -0.38;
    kotak(sakuJadwalHansip, 0.14, 0.16, 0.03, mat.hijauTua, 0, 0, 0);
    kotak(sakuJadwalHansip, 0.14, 0.035, 0.034, mat.jaket, 0, 0.08, 0.002);
    bola(sakuJadwalHansip, 0.014, mat.emas, 0, 0.08, 0.022).scale.z = 0.55;
    const kartuJadwalHansip = kotak(sakuJadwalHansip, 0.105, 0.13, 0.014, mat.putih, 0.006, 0.12, -0.002);
    kartuJadwalHansip.rotation.z = -0.05;
    for (let i = 0; i < 3; i++)
      kotak(sakuJadwalHansip, 0.075, 0.014, 0.016, i === 1 ? mat.merah : mat.hijauTua,
        0.006, 0.155 - i * 0.035, -0.002).rotation.z = -0.05;
    // Lencana Linmas perisai di dada kiri, papan nama di dada kanan.
    const lencanaLinmasHansip = buatSendi(sendi.badan, 0.155, 0.565, 0.232);
    lencanaLinmasHansip.rotation.y = 0.38;
    kotak(lencanaLinmasHansip, 0.085, 0.10, 0.018, mat.emas, 0, 0, 0);
    kotak(lencanaLinmasHansip, 0.065, 0.08, 0.02, mat.hijauTua, 0, 0, 0.002);
    bola(lencanaLinmasHansip, 0.02, mat.merah, 0, 0.018, 0.014).scale.z = 0.5;
    kotak(lencanaLinmasHansip, 0.045, 0.014, 0.02, mat.putih, 0, -0.028, 0.004);
    const papanNamaHansip = buatSendi(sendi.badan, -0.155, 0.565, 0.232);
    papanNamaHansip.rotation.y = -0.38;
    kotak(papanNamaHansip, 0.13, 0.04, 0.016, mat.hitam, 0, 0, 0);
    kotak(papanNamaHansip, 0.09, 0.014, 0.018, mat.putih, 0, 0, 0.002);
    // Pita pantul perak-kuning melingkari pinggang seragam.
    const pitaPantulRondaHansip = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.325, 0.024, 10, 36)), mat.perak, 0, 0.145, 0);
    pitaPantulRondaHansip.rotation.x = Math.PI / 2;
    pitaPantulRondaHansip.scale.set(1, 0.70, 1);
    const pitaKuningRondaHansip = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.328, 0.010, 8, 36)), mat.aksen, 0, 0.185, 0);
    pitaKuningRondaHansip.rotation.x = Math.PI / 2;
    pitaKuningRondaHansip.scale.set(1, 0.70, 1);
    // Papan bahu hijau tua berstrip kuning pangkat ronda.
    for (const s of [-1, 1]) {
      const epauletHansip = kotak(sendi.badan, 0.20, 0.028, 0.13, mat.hijauTua, s * 0.36, 0.675, 0);
      epauletHansip.rotation.z = -s * 0.10;
      for (let i = 0; i < 2; i++) {
        const stripEpauletHansip = kotak(sendi.badan, 0.022, 0.032, 0.13, mat.aksen,
          s * (0.405 + i * 0.04), 0.685 - i * 0.004, 0);
        stripEpauletHansip.rotation.z = -s * 0.10;
      }
      bola(sendi.badan, 0.018, mat.emas, s * 0.285, 0.69, 0).scale.y = 0.6;
    }

    // --- Sarung bahu ronda malam ----------------------------------
    // Sarung kotak tersampir di bahu kanan untuk menahan dingin
    // jaga malam di Pos Ronda: jembatan bahu, panel depan-belakang
    // bermotif garis kotak, lis kuning di ujung bawah.
    const sarungBahuHansip = buatSendi(sendi.badan, -0.295, 0, 0);
    kotak(sarungBahuHansip, 0.17, 0.055, 0.50, mat.biru, 0, 0.70, 0);
    kotak(sarungBahuHansip, 0.16, 0.50, 0.042, mat.biru, 0, 0.43, 0.222);
    kotak(sarungBahuHansip, 0.16, 0.50, 0.042, mat.biru, 0, 0.43, -0.222);
    for (const zz of [0.246, -0.246]) {
      for (let i = 0; i < 3; i++) {
        const garisKotakSarungHansip = kotak(sarungBahuHansip, 0.018, 0.50, 0.012, mat.putih,
          -0.052 + i * 0.052, 0.43, zz);
        garisKotakSarungHansip.rotation.y = zz > 0 ? 0 : Math.PI;
      }
      for (let i = 0; i < 4; i++)
        kotak(sarungBahuHansip, 0.16, 0.016, 0.012, mat.aksen, 0, 0.26 + i * 0.115, zz);
      kotak(sarungBahuHansip, 0.16, 0.04, 0.046, mat.aksen, 0, 0.195, zz > 0 ? 0.222 : -0.222);
    }

    // --- HT, peluit, patch dan ban lengan -------------------------
    // Radio HT terjepit di dada kiri untuk lapor ke Polisi/RT,
    // antena cambuk naik di samping bahu; peluit ronda tergantung
    // tali di dada untuk memanggil warga saat ada kejadian.
    const htRondaHansip = buatSendi(sendi.badan, 0.255, 0.47, 0.19);
    htRondaHansip.rotation.set(-0.06, 0.55, 0.05);
    kotak(htRondaHansip, 0.11, 0.20, 0.055, mat.hitam, 0, 0, 0);
    kotak(htRondaHansip, 0.085, 0.07, 0.058, mat.hijauTua, 0, 0.035, 0.002);
    for (let i = 0; i < 3; i++)
      kotak(htRondaHansip, 0.06, 0.010, 0.06, mat.hitam, 0, 0.055 - i * 0.022, 0.004);
    bola(htRondaHansip, 0.013, mat.merah, 0.032, 0.085, 0.032).scale.z = 0.6;
    tabung(htRondaHansip, 0.018, 0.018, 0.035, mat.hitam, -0.03, 0.115, 0);
    const antenaHtHansip = tabung(htRondaHansip, 0.006, 0.009, 0.30, mat.hitam, 0.035, 0.26, -0.01);
    antenaHtHansip.rotation.z = -0.06;
    bola(htRondaHansip, 0.012, mat.merah, 0.044, 0.415, -0.01);
    for (const s of [-1, 1]) {
      const taliPeluitHansip = kotak(sendi.badan, 0.016, 0.34, 0.014, mat.merah,
        s * 0.055, 0.53, 0.242);
      taliPeluitHansip.rotation.z = s * 0.30;
    }
    const peluitRondaHansip = buatSendi(sendi.badan, 0, 0.365, 0.258);
    const badanPeluitHansip = tabung(peluitRondaHansip, 0.026, 0.030, 0.085, mat.perak, 0, 0, 0);
    badanPeluitHansip.rotation.z = Math.PI / 2;
    kotak(peluitRondaHansip, 0.055, 0.018, 0.032, mat.perak, 0.062, 0.012, 0);
    bola(peluitRondaHansip, 0.014, mat.hitam, -0.01, 0.028, 0).scale.y = 0.6;
    // Patch lengan kiri merah-putih berperisai hijau; ban lengan
    // kuning ronda di lengan kanan agar terlihat dari samping jalan.
    const patchLenganHansip = buatSendi(sendi.lenganKiri.bahu, 0.098, -0.14, 0);
    kotak(patchLenganHansip, 0.024, 0.17, 0.14, mat.hijauTua, 0, 0, 0);
    kotak(patchLenganHansip, 0.026, 0.045, 0.14, mat.merah, 0, 0.052, 0);
    kotak(patchLenganHansip, 0.026, 0.045, 0.14, mat.putih, 0, 0.004, 0);
    bola(patchLenganHansip, 0.026, mat.emas, 0.014, -0.052, 0).scale.x = 0.5;
    const banLenganRondaHansip = bagian(sendi.lenganKanan.bahu,
      polos(new THREE.TorusGeometry(0.104, 0.026, 10, 28)), mat.aksen, 0, -0.17, 0);
    banLenganRondaHansip.rotation.x = Math.PI / 2;
    kotak(sendi.lenganKanan.bahu, 0.03, 0.045, 0.10, mat.merah, -0.104, -0.17, 0);
    // Jam ronda pergelangan kiri untuk mencatat jam patroli.
    const jamRondaHansip = bagian(sendi.lenganKiri.siku,
      polos(new THREE.TorusGeometry(0.082, 0.016, 8, 24)), mat.hitam, 0, -0.29, 0);
    jamRondaHansip.rotation.x = Math.PI / 2;
    const mukaJamRondaHansip = tabung(sendi.lenganKiri.siku, 0.038, 0.038, 0.022, mat.perak, 0, -0.29, 0.082);
    mukaJamRondaHansip.rotation.x = Math.PI / 2;
    kotak(sendi.lenganKiri.siku, 0.008, 0.045, 0.01, mat.hitam, 0, -0.29, 0.096).rotation.z = 0.7;

    // --- Topi dinas ronda -----------------------------------------
    // Pita pantul melingkari topi dinas dan emblem perisai Linmas
    // di muka depan menggantikan bola emas generik topi dinas.
    const pitaTopiHansip = bagian(sendi.kepala,
      polos(new THREE.TorusGeometry(0.345, 0.018, 10, 36)), mat.aksen, 0, 0.40, -0.035);
    pitaTopiHansip.rotation.x = Math.PI / 2 - 0.2;
    pitaTopiHansip.scale.set(1, 1.08, 1);
    const emblemTopiHansip = buatSendi(sendi.kepala, 0, 0.465, 0.325);
    emblemTopiHansip.rotation.x = -0.2;
    kotak(emblemTopiHansip, 0.11, 0.12, 0.024, mat.emas, 0, 0, 0);
    kotak(emblemTopiHansip, 0.085, 0.095, 0.026, mat.hijauTua, 0, 0, 0.002);
    bola(emblemTopiHansip, 0.024, mat.merah, 0, 0.02, 0.016).scale.z = 0.5;
    kotak(emblemTopiHansip, 0.055, 0.016, 0.028, mat.putih, 0, -0.03, 0.004);

    // --- Sabuk peralatan ronda ------------------------------------
    // Sabuk kulit buatan sendiri (bukan aksesori sabuk generik)
    // membawa borgol siap pakai, kunci gerbang pos, tongkat
    // kentongan bambu berongga, dan senter besar patroli malam.
    const sabukRondaHansip = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.315, 0.036, 10, 36)), mat.hitam, 0, 0.035, 0);
    sabukRondaHansip.rotation.x = Math.PI / 2;
    sabukRondaHansip.scale.set(1, 0.72, 1);
    kotak(sendi.badan, 0.11, 0.085, 0.032, mat.emas, 0, 0.035, 0.232);
    kotak(sendi.badan, 0.07, 0.045, 0.034, mat.hijauTua, 0, 0.035, 0.234);
    // Borgol di depan pinggul kiri: dua gelang baja berantai
    // tergantung di pouch, siap memborgol Penjahat untuk
    // diserahkan ke Polisi (bukan dimasukkan sel sendiri).
    const borgolHansip = buatSendi(sendi.pinggul, 0.20, -0.03, 0.24);
    borgolHansip.rotation.y = 0.35;
    kotak(borgolHansip, 0.15, 0.17, 0.045, mat.hitam, 0, -0.03, -0.01);
    kotak(borgolHansip, 0.15, 0.04, 0.048, mat.hijauTua, 0, 0.045, -0.008);
    for (const s of [-1, 1]) {
      const gelangBorgolHansip = bagian(borgolHansip,
        polos(new THREE.TorusGeometry(0.052, 0.011, 8, 24)), mat.perak, s * 0.045, -0.055, 0.028);
      gelangBorgolHansip.rotation.z = s * 0.18;
    }
    for (let i = 0; i < 3; i++) {
      const rantaiBorgolHansip = bagian(borgolHansip,
        polos(new THREE.TorusGeometry(0.016, 0.005, 6, 14)), mat.perak,
        -0.024 + i * 0.024, -0.005, 0.032);
      rantaiBorgolHansip.rotation.y = i % 2 ? Math.PI / 2 : 0;
    }
    // Kunci gerbang Pos Ronda di depan pinggul kanan.
    const kunciPosHansip = buatSendi(sendi.pinggul, -0.20, -0.02, 0.24);
    kunciPosHansip.rotation.y = -0.35;
    const ringKunciHansip = bagian(kunciPosHansip,
      polos(new THREE.TorusGeometry(0.045, 0.008, 8, 24)), mat.perak, 0, 0, 0.01);
    ringKunciHansip.rotation.x = 0.25;
    for (const [kx, putar] of [[-0.028, 0.18], [0.03, -0.14]]) {
      const anakKunciHansip = kotak(kunciPosHansip, 0.026, 0.11, 0.01, mat.emas, kx, -0.085, 0.012);
      anakKunciHansip.rotation.z = putar;
      kotak(kunciPosHansip, 0.032, 0.02, 0.012, mat.emas, kx + putar * 0.05, -0.135, 0.012)
        .rotation.z = putar;
    }
    kotak(kunciPosHansip, 0.05, 0.035, 0.014, mat.merah, 0.005, -0.055, 0.016).rotation.z = 0.1;
    // Tongkat kentongan bambu berongga di pinggul kiri: celah
    // bunyi, cincin rotan, dan tali pergelangan — dipukul untuk
    // memberi tanda ronda/kejadian, bukan pentungan Security.
    const kentonganHansip = buatSendi(sendi.pinggul, 0.345, -0.14, 0.02);
    kentonganHansip.rotation.z = 0.14;
    tabung(kentonganHansip, 0.042, 0.048, 0.48, mat.bambu, 0, 0, 0);
    tabung(kentonganHansip, 0.05, 0.05, 0.045, mat.cokelat, 0, 0.245, 0);
    bola(kentonganHansip, 0.045, mat.cokelat, 0, -0.245, 0).scale.y = 0.7;
    kotak(kentonganHansip, 0.026, 0.30, 0.02, mat.hitam, 0, -0.02, 0.043);
    for (const ry of [-0.17, 0.13]) {
      const cincinRotanHansip = bagian(kentonganHansip,
        polos(new THREE.TorusGeometry(0.05, 0.010, 8, 24)), mat.cokelat, 0, ry, 0);
      cincinRotanHansip.rotation.x = Math.PI / 2;
    }
    const taliKentonganHansip = bagian(kentonganHansip,
      polos(new THREE.TorusGeometry(0.055, 0.008, 8, 24)), mat.merah, 0.045, 0.30, 0);
    taliKentonganHansip.rotation.z = 0.5;
    kotak(sendi.pinggul, 0.05, 0.10, 0.09, mat.hitam, 0.325, 0.02, 0.02);
    // Senter besar patroli di pinggul kanan: kepala reflektor,
    // lensa kuning, saklar merah, dan holster sabuk.
    const senterRondaHansip = buatSendi(sendi.pinggul, -0.345, -0.10, 0.03);
    senterRondaHansip.rotation.z = -0.08;
    kotak(senterRondaHansip, 0.11, 0.20, 0.11, mat.hitam, 0, -0.05, -0.01);
    tabung(senterRondaHansip, 0.040, 0.045, 0.24, mat.hijauTua, 0, 0.02, 0.025);
    tabung(senterRondaHansip, 0.066, 0.052, 0.09, mat.hitam, 0, 0.175, 0.025);
    const lensaSenterHansip = tabung(senterRondaHansip, 0.056, 0.056, 0.018, mat.aksen, 0, 0.222, 0.025);
    lensaSenterHansip.scale.z = 1;
    bola(senterRondaHansip, 0.018, mat.putih, 0, 0.232, 0.025).scale.y = 0.45;
    kotak(senterRondaHansip, 0.035, 0.05, 0.02, mat.merah, 0, 0.06, 0.072);
    for (const ry of [-0.06, 0.10]) {
      const gelangSenterHansip = bagian(senterRondaHansip,
        polos(new THREE.TorusGeometry(0.048, 0.008, 8, 24)), mat.perak, 0, ry, 0.025);
      gelangSenterHansip.rotation.x = Math.PI / 2;
    }

    // --- Celana kargo dan sepatu bot ronda ------------------------
    // Saku kargo paha untuk senter cadangan/baterai, tambalan lutut
    // untuk berjongkok memeriksa kendaraan curian, dan sepatu bot
    // berbatang tinggi berpita pantul untuk patroli jalan kampung
    // dan mengejar Penjahat di tanah tidak rata.
    for (const [kakiHansip, s] of [[sendi.kakiKiri, 1], [sendi.kakiKanan, -1]]) {
      const sakuKargoHansip = kotak(kakiHansip.paha, 0.04, 0.18, 0.16, mat.hijauTua, s * 0.125, -0.22, 0.01);
      sakuKargoHansip.rotation.z = -s * 0.04;
      kotak(kakiHansip.paha, 0.045, 0.045, 0.16, mat.celana, s * 0.128, -0.125, 0.01);
      bola(kakiHansip.paha, 0.015, mat.emas, s * 0.152, -0.125, 0.01).scale.x = 0.55;
      kotak(kakiHansip.lutut, 0.15, 0.17, 0.028, mat.hijauTua, 0, -0.01, 0.098);
      const batangBotHansip = tabung(kakiHansip.lutut, 0.112, 0.102, 0.36, mat.sepatu, 0, -0.21, 0);
      batangBotHansip.scale.z = 0.92;
      const pitaBotHansip = bagian(kakiHansip.lutut,
        polos(new THREE.TorusGeometry(0.108, 0.013, 8, 28)), mat.aksen, 0, -0.33, 0);
      pitaBotHansip.rotation.x = Math.PI / 2;
      pitaBotHansip.scale.set(1, 0.92, 1);
      kotak(kakiHansip.pergelanganKaki, 0.22, 0.045, 0.31, mat.hitam, 0, -0.098, 0.035);
      kotak(kakiHansip.pergelanganKaki, 0.20, 0.035, 0.10, mat.hijauTua, 0, -0.065, 0.14);
    }
  }
});
