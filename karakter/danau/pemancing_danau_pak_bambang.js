// Karakter Pemancing Danau: Pak Bambang — pemancing dewasa
// berkumis spesialis baung/gabus dengan umpan udang hidup,
// duduk bersila di tikar bawah payung teal sambil memegang
// joran (spot sudut 108° di danau_pemancingan, koja tercelup
// di sisinya). Bukan Kang Ujang spesialis lure/casting, bukan
// Mas Rizky dasaran lele malam, bukan Mbak Nisa pelampung
// waggler: siluet lahir dari menjaga udang tetap hidup dan
// menahan gigitan ikan bergigi — topi ember bertali dagu,
// kemeja lapangan berlengan gulung asimetris, ember aerator
// berisi udang, leader kawat anti-gigi berkail lingkaran,
// pelindung ibu jari, dan sepatu wading bersol felt.
tambahTokoh({
  nama: 'Pak Bambang (Pemancing)',
  namaPanggilan: 'Pak Bambang',
  berkas: 'karakter/danau/pemancing_danau_pak_bambang.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  kumis: true,
  rambut: 'topi',
  ransel: false,
  lambai: false,
  tinggi: 0.98,
  warna: {
    kulit: 0xc2895e,
    jaket: 0x0f766e,   // kemeja lapangan teal, senada payung spotnya
    aksen: 0x134e4a,   // kerah, saku, dan manset teal tua
    garis: 0xf59e0b,   // lis ember, kancing, dan penanda aerator
    celana: 0x334155,  // celana lapangan slate
    topi: 0x92400e,    // topi ember cokelat
    rambut: 0x2d2018,
    udang: 0xfda4af,   // badan udang hidup merah muda pucat
    air: 0x38bdf8,     // permukaan air ember aerator
    logam: 0xcbd5e1,   // leader kawat, kail, dan gesper
    kulitSabuk: 0x78350f,
    sepatu: 0x57534e   // sepatu wading abu cokelat
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Pita topi ember + tali dagu berpengencang kayu: topi tidak
    // terbang saat angin danau menyapu spot terbuka, dan pin
    // udang kecil di sisi kiri menandai umpan hidup andalannya.
    const pitaTopiPakBambang = tabung(sendi.kepala, 0.318, 0.335, 0.075,
      mat.aksen, 0, 0.255, -0.02);
    pitaTopiPakBambang.scale.z = 0.92;
    for (const s of [-1, 1]) {
      const taliDaguPakBambang = tabung(sendi.kepala, 0.011, 0.011, 0.34,
        mat.kulitSabuk, s * 0.34, 0.02, 0.08);
      taliDaguPakBambang.rotation.z = s * 0.38;
    }
    bola(sendi.kepala, 0.035, mat.garis, 0, -0.20, 0.20).scale.set(1, 1.35, 0.8);
    const pinUdangPakBambang = buatSendi(sendi.kepala, 0.315, 0.31, 0.10);
    pinUdangPakBambang.rotation.set(0.1, 0.85, -0.45);
    bola(pinUdangPakBambang, 0.045, mat.udang, 0, 0, 0).scale.set(1.45, 0.72, 0.38);
    bola(pinUdangPakBambang, 0.018, mat.hitam, 0.055, 0.018, 0.018);
    for (const s of [-1, 1]) {
      const sungutPin = tabung(pinUdangPakBambang, 0.004, 0.007, 0.11,
        mat.udang, 0.105, s * 0.025, 0);
      sungutPin.rotation.z = -1.25 + s * 0.28;
    }

    // Kemeja lapangan kerah terbuka: segitiga kulit di leher,
    // deret kancing kayu, dan saku dada kiri berisi kikir kail
    // bergagang oranye — mata kail besar diasah sebelum umpan
    // udang dipasang. Bukan panel ikan pemancing lain.
    const kerahKemejaPakBambang = kotak(sendi.badan, 0.20, 0.24, 0.026,
      mat.kulit, 0, 0.58, 0.218);
    kerahKemejaPakBambang.rotation.z = Math.PI / 4;
    for (const s of [-1, 1]) {
      const daunKerah = kotak(sendi.badan, 0.17, 0.055, 0.030,
        mat.aksen, s * 0.13, 0.66, 0.222);
      daunKerah.rotation.z = -s * 0.48;
    }
    for (let i = 0; i < 4; i++)
      bola(sendi.badan, 0.021, mat.garis, 0, 0.42 - i * 0.13, 0.232).scale.z = 0.55;
    kotak(sendi.badan, 0.20, 0.17, 0.032, mat.aksen, 0.18, 0.43, 0.218);
    kotak(sendi.badan, 0.20, 0.045, 0.038, mat.jaket, 0.18, 0.525, 0.222);
    const kikirKailPakBambang = buatSendi(sendi.badan, 0.20, 0.58, 0.245);
    kikirKailPakBambang.rotation.z = -0.28;
    kotak(kikirKailPakBambang, 0.035, 0.16, 0.018, mat.logam, 0, 0.03, 0);
    tabung(kikirKailPakBambang, 0.026, 0.030, 0.09, mat.garis, 0, -0.085, 0);

    // Lengan digulung asimetris: lengan kanan pemegang joran
    // digulung sampai siku agar bebas memasang udang, lengan
    // kiri tetap panjang bermanset teal tua.
    const gulunganLenganPakBambang = tabung(sendi.lenganKanan.siku,
      0.098, 0.092, 0.085, mat.aksen, 0, -0.035, 0);
    gulunganLenganPakBambang.scale.z = 0.92;
    tabung(sendi.lenganKanan.siku, 0.080, 0.070, 0.22, mat.kulit, 0, -0.19, 0);
    const mansetKiriPakBambang = tabung(sendi.lenganKiri.siku,
      0.090, 0.084, 0.070, mat.aksen, 0, -0.285, 0);
    mansetKiriPakBambang.scale.z = 0.92;

    // Ember umpan hidup beraerator di pinggul kiri: air biru,
    // tiga udang melengkung bersungut, kotak aerator oranye,
    // selang udara, dan gelembung naik — udang harus tetap
    // bergerak agar baung/gabus mau menyambar.
    const emberUdangPakBambang = buatSendi(sendi.badan, 0.43, -0.10, 0.10);
    emberUdangPakBambang.rotation.set(0.04, -0.42, -0.04);
    tabung(emberUdangPakBambang, 0.17, 0.135, 0.30, mat.aksen, 0, -0.15, 0);
    tabung(emberUdangPakBambang, 0.178, 0.178, 0.045, mat.garis, 0, -0.015, 0);
    tabung(emberUdangPakBambang, 0.145, 0.145, 0.025, mat.air, 0, -0.045, 0);
    const gagangEmber = bagian(emberUdangPakBambang,
      polos(new THREE.TorusGeometry(0.155, 0.012, 8, 24, Math.PI)),
      mat.logam, 0, 0.005, -0.02);
    gagangEmber.rotation.z = 0.15;
    for (let i = 0; i < 3; i++) {
      const udangHidupPakBambang = buatSendi(emberUdangPakBambang,
        -0.07 + i * 0.07, -0.025 + (i % 2) * 0.018, 0.035 + (i % 2) * 0.045);
      udangHidupPakBambang.rotation.set(0.25, i * 0.75, -0.55 + i * 0.25);
      bola(udangHidupPakBambang, 0.040, mat.udang, 0, 0, 0).scale.set(1.55, 0.68, 0.72);
      bola(udangHidupPakBambang, 0.016, mat.hitam, 0.055, 0.018, 0.018);
      for (const s of [-1, 1]) {
        const sungutUdang = tabung(udangHidupPakBambang, 0.003, 0.006, 0.10,
          mat.udang, 0.095, s * 0.022, 0);
        sungutUdang.rotation.z = -1.2 + s * 0.30;
      }
      const ekorUdang = kotak(udangHidupPakBambang, 0.055, 0.045, 0.012,
        mat.merah, -0.075, -0.012, 0);
      ekorUdang.rotation.z = 0.55;
    }
    const aeratorPakBambang = buatSendi(emberUdangPakBambang, -0.19, -0.08, 0.03);
    aeratorPakBambang.rotation.z = 0.12;
    kotak(aeratorPakBambang, 0.11, 0.16, 0.075, mat.garis, 0, 0, 0);
    kotak(aeratorPakBambang, 0.075, 0.035, 0.018, mat.hitam, 0, 0.035, 0.045);
    bola(aeratorPakBambang, 0.016, mat.merah, 0, -0.035, 0.045).scale.z = 0.6;
    for (let i = 0; i < 4; i++) {
      const selangAerator = tabung(emberUdangPakBambang, 0.008, 0.008, 0.085,
        mat.air, -0.135 + i * 0.035, -0.035 - Math.sin(i / 3 * Math.PI) * 0.035, 0.055);
      selangAerator.rotation.z = 1.15 - i * 0.22;
      bola(emberUdangPakBambang, 0.012 + i * 0.003, mat.putih,
        -0.035 + i * 0.025, -0.10 + i * 0.025, 0.085).scale.z = 0.65;
    }
    kotak(emberUdangPakBambang, 0.04, 0.16, 0.025, mat.hitam, 0, 0.10, -0.10);

    // Kartu leader kawat anti-gigi di pinggul kanan: gulungan
    // kawat baja, kili-kili, dan kail lingkaran besar berumpan
    // udang siap pakai — senar biasa putus digigit baung.
    const leaderKawatPakBambang = buatSendi(sendi.badan, -0.41, -0.08, 0.14);
    leaderKawatPakBambang.rotation.set(0.06, 0.45, 0.06);
    kotak(leaderKawatPakBambang, 0.24, 0.34, 0.030, mat.putih, 0, -0.10, 0);
    kotak(leaderKawatPakBambang, 0.24, 0.065, 0.036, mat.merah, 0, 0.045, 0.004);
    const gulunganKawat = bagian(leaderKawatPakBambang,
      polos(new THREE.TorusGeometry(0.075, 0.010, 8, 28)), mat.logam, 0, -0.055, 0.028);
    gulunganKawat.scale.y = 1.18;
    const gulunganKawatDalam = bagian(leaderKawatPakBambang,
      polos(new THREE.TorusGeometry(0.052, 0.008, 8, 24)), mat.logam, 0, -0.055, 0.032);
    gulunganKawatDalam.scale.y = 1.18;
    tabung(leaderKawatPakBambang, 0.018, 0.018, 0.055, mat.garis, 0, -0.175, 0.035);
    const kailLingkaranPakBambang = bagian(leaderKawatPakBambang,
      polos(new THREE.TorusGeometry(0.052, 0.009, 8, 24, Math.PI * 1.45)),
      mat.logam, 0.015, -0.265, 0.040);
    kailLingkaranPakBambang.rotation.z = 2.25;
    bola(leaderKawatPakBambang, 0.034, mat.udang, -0.045, -0.245, 0.045)
      .scale.set(1.45, 0.68, 0.65);
    kotak(leaderKawatPakBambang, 0.04, 0.15, 0.025, mat.hitam, 0, 0.13, -0.025);

    // Sabuk perkakas kulit + sarung pisau umpan di depan kanan:
    // pisau kecil untuk memotong udang mati jadi umpan potong
    // saat udang hidup habis, tersarung aman saat bersila.
    const sabukPakBambang = tabung(sendi.badan, 0.315, 0.325, 0.075,
      mat.kulitSabuk, 0, -0.055, 0);
    sabukPakBambang.scale.z = 0.72;
    kotak(sendi.badan, 0.11, 0.065, 0.030, mat.logam, 0, -0.055, 0.235);
    const sarungPisauPakBambang = buatSendi(sendi.badan, -0.24, -0.16, 0.20);
    sarungPisauPakBambang.rotation.set(0.08, 0.35, 0.18);
    kotak(sarungPisauPakBambang, 0.085, 0.24, 0.045, mat.kulitSabuk, 0, -0.08, 0);
    tabung(sarungPisauPakBambang, 0.026, 0.030, 0.11, mat.hitam, 0, 0.075, 0);
    bola(sarungPisauPakBambang, 0.018, mat.garis, 0, 0.005, 0.028).scale.z = 0.6;

    // Pelindung ibu jari tangan kiri + perban jari telunjuk:
    // tangan penahan bibir baung saat kail dilepas, bukan
    // sarung tangan casting Kang Ujang.
    const pelindungIbuJariPakBambang = buatSendi(sendi.lenganKiri.siku, 0, -0.355, 0.025);
    bola(pelindungIbuJariPakBambang, 0.052, mat.kulitSabuk, -0.055, -0.015, 0.025)
      .scale.set(0.82, 1.25, 0.78);
    tabung(pelindungIbuJariPakBambang, 0.085, 0.080, 0.045, mat.garis, 0, 0.055, 0);
    const perbanJariPakBambang = tabung(pelindungIbuJariPakBambang,
      0.030, 0.030, 0.055, mat.putih, 0.035, -0.085, 0.035);
    perbanJariPakBambang.rotation.z = 0.18;

    // Celana lapangan bertambal lutut kanan + saku paha kiri
    // berisi gulungan senar cadangan, dan sepatu wading bersol
    // felt tebal agar tidak terpeleset batu berlumut tepi air.
    const tambalLututPakBambang = kotak(sendi.kakiKanan.lutut, 0.17, 0.20, 0.035,
      mat.aksen, 0, -0.02, 0.095);
    tambalLututPakBambang.rotation.x = -0.08;
    for (let i = 0; i < 4; i++)
      kotak(sendi.kakiKanan.lutut, 0.025, 0.012, 0.040, mat.garis,
        -0.06 + i * 0.04, 0.065, 0.112);
    kotak(sendi.kakiKiri.paha, 0.17, 0.19, 0.045, mat.aksen, 0.035, -0.22, 0.125);
    kotak(sendi.kakiKiri.paha, 0.17, 0.05, 0.052, mat.jaket, 0.035, -0.115, 0.128);
    const spoolCadanganPakBambang = tabung(sendi.kakiKiri.paha,
      0.055, 0.055, 0.045, mat.putih, 0.035, -0.075, 0.135);
    spoolCadanganPakBambang.rotation.x = Math.PI / 2;
    for (const kakiBambang of [sendi.kakiKiri, sendi.kakiKanan]) {
      const sepatuWadingPakBambang = buatSendi(kakiBambang.pergelanganKaki, 0, -0.01, 0.04);
      kotak(sepatuWadingPakBambang, 0.22, 0.055, 0.32, mat.putih, 0, -0.065, 0.01);
      bola(sepatuWadingPakBambang, 0.092, mat.sepatu, 0, 0.005, 0.125)
        .scale.set(1.18, 0.72, 1.08);
      kotak(sepatuWadingPakBambang, 0.20, 0.10, 0.17, mat.sepatu, 0, 0.015, -0.045);
      tabung(sepatuWadingPakBambang, 0.105, 0.112, 0.13, mat.aksen, 0, 0.105, -0.055);
      for (let i = 0; i < 3; i++) {
        const taliWading = kotak(sepatuWadingPakBambang, 0.15, 0.022, 0.030,
          mat.garis, 0, 0.045 + i * 0.035, 0.055 - i * 0.035);
        taliWading.rotation.x = -0.35;
      }
    }
  }
});
