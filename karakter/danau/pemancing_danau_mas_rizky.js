// Karakter Pemancing Danau: Mas Rizky — pemancing dewasa
// spesialis dasaran lele/patin malam hari, duduk bersila di
// tikar bawah payung oranye sambil memegang joran (spot sudut
// 168° di danau_pemancingan, koja tercelup di sisinya). Bukan
// Kang Ujang spesialis lure/casting, bukan Mas Arif feeder/
// racikan, bukan Mas Bagas tegeg lumut: siluet lahir dari
// menunggu umpan tenggelam di dasar — headlamp di dahi, panel
// kaos siluet lele berkumis, bite alarm elektronik, lonceng
// joran + glow stick, rangkaian dasaran berpemberat timah,
// serok lipat di punggung, lis reflektif celana.
tambahTokoh({
  nama: 'Mas Rizky (Pemancing)',
  namaPanggilan: 'Mas Rizky',
  berkas: 'karakter/danau/pemancing_danau_mas_rizky.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  mulut: 'senyum',
  rambut: 'pendek',
  ransel: false,
  lambai: false,
  tinggi: 1.01,
  warna: {
    kulit: 0xdca57c,
    jaket: 0xea580c,   // kaos oranye, senada payung spotnya
    aksen: 0xfff7ed,   // panel dada + lis reflektif
    garis: 0x22c55e,   // glow stick hijau
    celana: 0x1e293b,  // celana malam slate gelap
    rambut: 0x221712,
    sepatu: 0x111827,  // kets hitam lis oranye
    lele: 0x334155,    // siluet lele abu gelap
    timah: 0x64748b,   // pemberat dasaran
    logam: 0xcbd5e1    // kail + rangka serok
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Headlamp di dahi: strap hitam keliling kepala, rumah lampu
    // oranye di tengah dahi berlensa kuning dan tombol atas —
    // dasaran lele paling ramai setelah gelap, tangan harus
    // bebas memegang joran. Bukan topi pemancing lain.
    const headlampMasRizky = buatSendi(sendi.kepala, 0, 0.20, 0.02);
    const strapHeadlampMasRizky = tabung(headlampMasRizky, 0.345, 0.345, 0.075, mat.hitam, 0, 0, 0);
    strapHeadlampMasRizky.scale.z = 0.94;
    const lisStrapMasRizky = tabung(headlampMasRizky, 0.348, 0.348, 0.020, mat.jaket, 0, -0.028, 0);
    lisStrapMasRizky.scale.z = 0.94;
    kotak(headlampMasRizky, 0.17, 0.13, 0.09, mat.jaket, 0, 0.01, 0.335); // rumah lampu
    const lensaHeadlampMasRizky = tabung(headlampMasRizky, 0.048, 0.055, 0.035, mat.aksen, 0, 0.01, 0.385);
    lensaHeadlampMasRizky.rotation.x = Math.PI / 2;
    bola(headlampMasRizky, 0.030, mat.garis, 0, 0.01, 0.405).scale.z = 0.55; // inti LED
    kotak(headlampMasRizky, 0.07, 0.025, 0.05, mat.hitam, 0, 0.088, 0.335); // tombol mode
    kotak(headlampMasRizky, 0.13, 0.09, 0.05, mat.hitam, 0, 0, -0.325); // kotak baterai belakang

    // Panel kaos siluet lele menutup ritsleting jaket bawaan:
    // badan lele pipih abu gelap berkumis panjang melengkung dan
    // sirip punggung rendah — ikan dasar targetnya, bukan nila
    // Mas Bagas, bukan lure Kang Ujang.
    kotak(sendi.badan, 0.44, 0.42, 0.028, mat.aksen, 0, 0.44, 0.212);
    const ikanLeleMasRizky = buatSendi(sendi.badan, 0, 0.47, 0.232);
    bola(ikanLeleMasRizky, 0.085, mat.lele, -0.02, 0, 0).scale.set(1.85, 0.72, 0.28);
    bola(ikanLeleMasRizky, 0.062, mat.lele, 0.115, 0.005, 0).scale.set(1.05, 0.85, 0.30); // kepala lebar
    const ekorLeleMasRizky = kotak(ikanLeleMasRizky, 0.07, 0.11, 0.018, mat.lele, -0.185, 0, 0);
    ekorLeleMasRizky.rotation.z = -0.45;
    const siripLeleMasRizky = kotak(ikanLeleMasRizky, 0.16, 0.030, 0.016, mat.lele, -0.03, 0.062, 0);
    siripLeleMasRizky.rotation.z = 0.10;
    for (const s of [-1, 1]) {
      const kumisLeleMasRizky = kotak(ikanLeleMasRizky, 0.13, 0.012, 0.010, mat.lele,
        0.20, s * 0.035, 0.012);
      kumisLeleMasRizky.rotation.z = s * 0.38; // kumis panjang lele
      const kumisPendekMasRizky = kotak(ikanLeleMasRizky, 0.08, 0.010, 0.010, mat.lele,
        0.185, s * 0.012, 0.012);
      kumisPendekMasRizky.rotation.z = s * 0.12;
    }
    bola(ikanLeleMasRizky, 0.014, mat.putih, 0.135, 0.028, 0.022).scale.z = 0.6;
    for (let i = 0; i < 3; i++)
      kotak(sendi.badan, 0.30 - i * 0.05, 0.020, 0.014, mat.jaket, 0, 0.315 - i * 0.045, 0.230);

    // Bite alarm elektronik di pinggang kanan: kotak hitam
    // ber-LED merah dan lubang speaker, senar dasaran melewati
    // roller-nya — lele menyentak umpan dasar, alarm berbunyi
    // walau mata mengantuk. Bukan stopwatch Mas Arif.
    const biteAlarmMasRizky = buatSendi(sendi.badan, -0.40, 0.02, 0.16);
    biteAlarmMasRizky.rotation.set(0.08, 0.45, 0.06);
    kotak(biteAlarmMasRizky, 0.15, 0.20, 0.07, mat.hitam, 0, -0.06, 0);
    kotak(biteAlarmMasRizky, 0.15, 0.035, 0.075, mat.jaket, 0, 0.055, 0); // tutup oranye
    bola(biteAlarmMasRizky, 0.022, mat.merah, -0.04, 0.005, 0.042).scale.z = 0.6; // LED gigitan
    bola(biteAlarmMasRizky, 0.016, mat.garis, 0.035, 0.005, 0.042).scale.z = 0.6; // LED siaga
    for (let i = 0; i < 3; i++)
      kotak(biteAlarmMasRizky, 0.09, 0.012, 0.010, mat.timah, 0, -0.055 - i * 0.032, 0.038);
    const rollerAlarmMasRizky = tabung(biteAlarmMasRizky, 0.028, 0.028, 0.10, mat.timah, 0, -0.185, 0.01);
    rollerAlarmMasRizky.rotation.z = Math.PI / 2;
    kotak(biteAlarmMasRizky, 0.030, 0.16, 0.020, mat.hitam, 0, 0.13, -0.01); // tali gantung ikat pinggang

    // Lonceng joran + glow stick cadangan tergantung di bawah
    // bite alarm: lonceng kuningan berpenjepit untuk ujung joran
    // dan tabung glow hijau menyala untuk penanda gigitan malam.
    const loncengGlowMasRizky = buatSendi(sendi.badan, -0.42, -0.30, 0.20);
    loncengGlowMasRizky.rotation.set(0.10, 0.45, -0.08);
    bagian(loncengGlowMasRizky, polos(new THREE.TorusGeometry(0.028, 0.008, 8, 18)),
      mat.logam, 0, 0.07, 0); // karabiner lonceng
    for (const s of [-1, 1]) {
      const loncengMasRizky = bola(loncengGlowMasRizky, 0.034, mat.jaket, s * 0.042, -0.01, 0);
      loncengMasRizky.scale.set(1, 1.15, 1);
      kotak(loncengGlowMasRizky, 0.045, 0.010, 0.012, mat.hitam, s * 0.042, -0.045, 0.018);
    }
    kotak(loncengGlowMasRizky, 0.05, 0.035, 0.03, mat.hitam, 0, 0.035, 0); // penjepit ujung joran
    const glowStickMasRizky = tabung(loncengGlowMasRizky, 0.016, 0.016, 0.17, mat.garis, 0.085, -0.06, 0.01);
    glowStickMasRizky.rotation.z = 0.18;
    tabung(loncengGlowMasRizky, 0.020, 0.020, 0.035, mat.putih, 0.070, 0.035, 0.01)
      .rotation.z = 0.18; // tutup glow stick

    // Rangkaian dasaran di pinggul kiri: senar utama berpemberat
    // timah segitiga besar yang menahan umpan di dasar, cabang
    // dua mata kail besar berumpan pelet tenggelam cokelat —
    // bukan kail cabang lumut Mas Bagas, bukan feeder Mas Arif.
    const rangkaianDasaranMasRizky = buatSendi(sendi.badan, 0.40, -0.02, 0.15);
    rangkaianDasaranMasRizky.rotation.set(0.06, -0.45, 0.05);
    kotak(rangkaianDasaranMasRizky, 0.13, 0.17, 0.035, mat.hitam, 0, 0.02, -0.01); // kartu rangkaian
    kotak(rangkaianDasaranMasRizky, 0.014, 0.30, 0.010, mat.aksen, 0, -0.08, 0.02); // senar utama
    const pemberatDasaranMasRizky = bagian(rangkaianDasaranMasRizky,
      polos(new THREE.ConeGeometry(0.045, 0.11, 4)), mat.timah, 0, -0.28, 0.02);
    pemberatDasaranMasRizky.rotation.set(Math.PI, Math.PI / 4, 0); // timah segitiga penahan dasar
    bola(rangkaianDasaranMasRizky, 0.016, mat.logam, 0, -0.215, 0.02); // kili-kili
    for (const s of [-1, 1]) {
      const cabangDasaran = buatSendi(rangkaianDasaranMasRizky, 0, -0.10 - (s > 0 ? 0.07 : 0), 0.025);
      const senarCabangDasaran = kotak(cabangDasaran, 0.11, 0.010, 0.008, mat.aksen, s * 0.05, -0.025, 0);
      senarCabangDasaran.rotation.z = s * 0.45;
      const mataKailDasaran = bagian(cabangDasaran,
        polos(new THREE.TorusGeometry(0.026, 0.007, 8, 16, Math.PI * 1.35)),
        mat.logam, s * 0.095, -0.065, 0.01);
      mataKailDasaran.rotation.z = -0.7;
      bola(cabangDasaran, 0.030, mat.lele, s * 0.095, -0.052, 0.02)
        .scale.set(1.1, 0.85, 0.8); // pelet tenggelam di kail
    }

    // Serok lipat di punggung: rangka segitiga logam berjala
    // hijau dan gagang teleskopik diagonal — lele besar tidak
    // diangkat dengan senar, diserok dari tepi tikar.
    const serokLipatMasRizky = buatSendi(sendi.badan, -0.16, 0.38, -0.25);
    serokLipatMasRizky.rotation.set(-0.08, 0.25, 0.55);
    const gagangSerokMasRizky = tabung(serokLipatMasRizky, 0.020, 0.024, 0.62, mat.hitam, 0, -0.18, 0);
    tabung(serokLipatMasRizky, 0.026, 0.026, 0.09, mat.jaket, 0, -0.46, 0); // grip gagang
    for (const s of [-1, 1]) {
      const rangkaSerokMasRizky = kotak(serokLipatMasRizky, 0.018, 0.34, 0.014, mat.logam,
        s * 0.085, 0.28, 0);
      rangkaSerokMasRizky.rotation.z = -s * 0.48;
    }
    kotak(serokLipatMasRizky, 0.30, 0.018, 0.014, mat.logam, 0, 0.435, 0); // bibir serok
    for (let i = 0; i < 3; i++)
      kotak(serokLipatMasRizky, 0.24 - i * 0.07, 0.010, 0.008, mat.garis, 0, 0.20 + i * 0.085, -0.012);
    for (let i = -1; i <= 1; i++) {
      const jalaSerokMasRizky = kotak(serokLipatMasRizky, 0.010, 0.28, 0.008, mat.garis, i * 0.075, 0.30, -0.012);
      jalaSerokMasRizky.rotation.z = -i * 0.22;
    }

    // Tas pinggang depan berisi kail cadangan + mug enamel
    // tergantung di sisi kiri: kopi menemani menunggu gigitan
    // dasar yang lama, tanpa bangun dari tikar.
    const tasPinggangMasRizky = buatSendi(sendi.badan, 0, -0.06, 0.24);
    kotak(tasPinggangMasRizky, 0.30, 0.15, 0.09, mat.hitam, 0, 0, 0);
    kotak(tasPinggangMasRizky, 0.30, 0.035, 0.095, mat.jaket, 0, 0.045, 0); // flap oranye
    kotak(tasPinggangMasRizky, 0.20, 0.018, 0.012, mat.timah, 0, -0.01, 0.052); // ritsleting
    for (const s of [-1, 1]) {
      const taliTasPinggang = kotak(sendi.badan, 0.16, 0.035, 0.018, mat.hitam, s * 0.24, -0.06, 0.20);
      taliTasPinggang.rotation.y = -s * 0.5;
    }
    const mugEnamelMasRizky = buatSendi(sendi.badan, 0.34, -0.34, 0.18);
    mugEnamelMasRizky.rotation.set(0.08, -0.4, 0.10);
    tabung(mugEnamelMasRizky, 0.055, 0.048, 0.11, mat.aksen, 0, -0.05, 0);
    tabung(mugEnamelMasRizky, 0.056, 0.056, 0.018, mat.jaket, 0, 0.005, 0); // bibir mug
    const gagangMugMasRizky = bagian(mugEnamelMasRizky,
      polos(new THREE.TorusGeometry(0.035, 0.009, 8, 18, Math.PI)), mat.aksen, 0.062, -0.05, 0);
    gagangMugMasRizky.rotation.z = -Math.PI / 2;

    // Lis reflektif oranye-putih di betis celana malam: terbaca
    // senter pemancing lain saat berjalan di tepi danau gelap.
    for (const kakiRizky of [sendi.kakiKiri, sendi.kakiKanan]) {
      const lisReflektifMasRizky = tabung(kakiRizky.lutut, 0.108, 0.104, 0.045, mat.jaket, 0, -0.34, 0);
      lisReflektifMasRizky.scale.z = 0.92;
      const lisPutihMasRizky = tabung(kakiRizky.lutut, 0.109, 0.105, 0.018, mat.aksen, 0, -0.375, 0);
      lisPutihMasRizky.scale.z = 0.92;
    }

    // Kets hitam lis oranye bertali silang: pijakan mantap di
    // tanah tepi danau yang licin, bukan slip-on Mas Bagas,
    // bukan boots Mas Arif, bukan sandal gunung Kang Ujang.
    for (const kakiRizky of [sendi.kakiKiri, sendi.kakiKanan]) {
      const ketsMasRizky = buatSendi(kakiRizky.pergelanganKaki, 0, -0.045, 0.045);
      kotak(ketsMasRizky, 0.22, 0.05, 0.33, mat.aksen, 0, -0.045, 0.01); // sol kets
      bola(ketsMasRizky, 0.090, mat.sepatu, 0, 0.008, 0.125).scale.set(1.22, 0.70, 1.05);
      kotak(ketsMasRizky, 0.20, 0.085, 0.17, mat.sepatu, 0, 0.010, -0.045);
      kotak(ketsMasRizky, 0.205, 0.030, 0.05, mat.jaket, 0, -0.005, 0.085); // lis oranye sepatu
      for (let i = 0; i < 3; i++) {
        const taliKetsMasRizky = kotak(ketsMasRizky, 0.13, 0.016, 0.022, mat.aksen,
          0, 0.052, 0.015 + i * 0.045);
        taliKetsMasRizky.rotation.x = -0.25;
      }
    }
  }
});
