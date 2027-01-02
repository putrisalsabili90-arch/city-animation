// Karakter Haji: tokoh masyarakat sepulang menunaikan haji yang
// menghadiri shalat berjamaah di shaf depan Masjid sebagai makmum
// (di samping Jamaah, di belakang Imam Ustadz) dan membina warga
// sekitar, termasuk hadir pada pemakaman warga. Bukan Ustadz imam
// (peci hitam + sorban hijau, memimpin shalat/khutbah) dan bukan
// Jamaah generik (peci hitam + jaket hijau): siluet lahir dari
// penanda sepulang haji dan kebiasaan ibadahnya — peci rajut putih
// berlis bordir emas, jenggot putih, gamis krem berbordir Ka'bah
// dan geometris, sorban putih berlis emas tersampir di bahu kiri
// berumbai, buku doa di saku dada, tasbih melingkar di pergelangan
// kanan untuk dzikir seusai shalat, saku bawah berisi botol air
// zamzam dan kantong kurma untuk dibagikan ke warga serta amplop
// infak, cincin akik, dan sarung tenun kotak-kotak berlipatan
// depan berikat pinggang gulung.
tambahTokoh({
  nama: 'Haji',
  berkas: 'karakter/haji.js',
  kategori: 'masjid',
  lokasi: 'Masjid',
  kumis: true,
  jenggot: true,
  mulut: 'senyum',
  alis: 0.014,
  rambut: 'pendek',
  ransel: false,
  tinggi: 1.01,
  aksesori: ['peciPutih', 'kacamata', 'sarung'],
  warna: {
    kulit: 0xd19c72,
    rambut: 0x9ca3af,  // uban kumis/jenggot
    jaket: 0xfefce8,   // gamis krem
    celana: 0x1e3a5f,  // sarung biru tua
    topi: 0xf8fafc,    // peci rajut putih
    aksen: 0xf8fafc,
    garis: 0xd97706,
    krem: 0xf6ead2,
    emas: 0xd9a441,
    hijau: 0x166534,
    hitam: 0x1c1c22,
    putih: 0xffffff,
    cokelat: 0x7c4d2b
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // --- Gamis krem berbordir ------------------------------------
    // Panel gamis menutup ritsleting jaket bawaan: plaket tengah
    // berkancing batok diapit bordir geometris belah ketupat
    // hijau-emas, kerah tegak khas gamis, bukan jaket polos.
    const panelGamisHaji = kotak(sendi.badan, 0.44, 0.66, 0.03, mat.jaket, 0, 0.33, 0.212);
    panelGamisHaji.rotation.x = -0.04;
    const kerahTegakHaji = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.105, 0.026, 10, 24)), mat.krem, 0, 0.685, 0.10);
    kerahTegakHaji.rotation.x = Math.PI / 2 - 0.35;
    kerahTegakHaji.scale.set(1, 1.25, 1);
    for (const ky of [0.60, 0.48, 0.36, 0.24])
      bola(sendi.badan, 0.015, mat.cokelat, 0, ky, 0.235).scale.z = 0.55;
    const kancingBatokHaji = bola(sendi.badan, 0.017, mat.cokelat, 0, 0.12, 0.232);
    kancingBatokHaji.scale.z = 0.55;
    for (let baris = 0; baris < 5; baris++) {
      for (const s of [-1, 1]) {
        const bordirGeometrisHaji = kotak(sendi.badan, 0.034, 0.034, 0.012,
          baris % 2 ? mat.hijau : mat.emas, s * 0.062, 0.16 + baris * 0.11, 0.232);
        bordirGeometrisHaji.rotation.z = Math.PI / 4;
      }
    }
    // Bordir Ka'bah di dada kanan: kubus hitam berpita emas dan
    // pintu emas — penanda sepulang haji terbaca dari shaf belakang.
    const bordirKabahHaji = buatSendi(sendi.badan, -0.165, 0.565, 0.228);
    bordirKabahHaji.rotation.y = -0.40;
    kotak(bordirKabahHaji, 0.105, 0.105, 0.016, mat.hitam, 0, 0, 0);
    const pitaEmasKabahHaji = kotak(bordirKabahHaji, 0.105, 0.022, 0.018, mat.emas, 0, 0.030, 0.002);
    pitaEmasKabahHaji.rotation.z = 0.06;
    kotak(bordirKabahHaji, 0.026, 0.052, 0.018, mat.emas, 0.026, -0.020, 0.002); // pintu Ka'bah
    kotak(bordirKabahHaji, 0.12, 0.014, 0.014, mat.hijau, 0, -0.068, 0.001);     // alas bordir

    // Saku dada kanan berisi buku doa kecil bersampul hijau berlis
    // emas menyembul: dibaca seusai shalat dan saat tahlilan warga.
    const sakuDadaHaji = buatSendi(sendi.badan, -0.165, 0.365, 0.228);
    sakuDadaHaji.rotation.y = -0.40;
    kotak(sakuDadaHaji, 0.13, 0.14, 0.028, mat.krem, 0, 0, 0);
    kotak(sakuDadaHaji, 0.13, 0.024, 0.032, mat.emas, 0, 0.07, 0.002);
    const bukuDoaHaji = kotak(sakuDadaHaji, 0.095, 0.15, 0.034, mat.hijau, 0.008, 0.10, -0.004);
    bukuDoaHaji.rotation.z = 0.06;
    kotak(sakuDadaHaji, 0.07, 0.018, 0.036, mat.emas, 0.008, 0.145, -0.004).rotation.z = 0.06;
    kotak(sakuDadaHaji, 0.055, 0.04, 0.036, mat.putih, 0.008, 0.10, -0.004).rotation.z = 0.06;

    // --- Sorban bahu berumbai -------------------------------------
    // Sorban putih tersampir di bahu kiri buatan sendiri (bukan
    // aksesori sorban generik): panel depan-belakang berlipatan
    // diagonal, lis emas di ujung, rumbai benang menjuntai di dada.
    const sorbanBahuHaji = buatSendi(sendi.badan, 0.19, 0, 0);
    kotak(sorbanBahuHaji, 0.16, 0.06, 0.50, mat.putih, 0, 0.685, 0);       // jembatan bahu
    const panelSorbanDepanHaji = kotak(sorbanBahuHaji, 0.15, 0.56, 0.045, mat.putih, 0, 0.40, 0.222);
    panelSorbanDepanHaji.rotation.z = 0.03;
    kotak(sorbanBahuHaji, 0.15, 0.56, 0.045, mat.putih, 0, 0.40, -0.222);
    for (let i = 0; i < 3; i++) {
      const lipatanSorbanHaji = kotak(sorbanBahuHaji, 0.15, 0.028, 0.05, mat.krem,
        0, 0.24 + i * 0.16, 0.224);
      lipatanSorbanHaji.rotation.z = 0.28;
      const lipatanBelakangHaji = kotak(sorbanBahuHaji, 0.15, 0.028, 0.05, mat.krem,
        0, 0.24 + i * 0.16, -0.224);
      lipatanBelakangHaji.rotation.z = -0.28;
    }
    kotak(sorbanBahuHaji, 0.15, 0.045, 0.05, mat.emas, 0, 0.145, 0.224);   // lis emas depan
    kotak(sorbanBahuHaji, 0.15, 0.045, 0.05, mat.emas, 0, 0.145, -0.224);  // lis emas belakang
    for (let i = 0; i < 5; i++) {
      const rumbaiSorbanHaji = tabung(sorbanBahuHaji, 0.007, 0.005, 0.075, mat.emas,
        -0.056 + i * 0.028, 0.085, 0.228);
      rumbaiSorbanHaji.rotation.z = (i - 2) * 0.06;
    }

    // --- Peci rajut + kacamata baca -------------------------------
    // Lis bordir emas melingkari peci rajut putih berbintik bordir
    // di muka depan; tangkai kacamata baca sampai telinga untuk
    // membaca mushaf dan buku doa.
    const peciRajutHaji = bagian(sendi.kepala,
      polos(new THREE.TorusGeometry(0.318, 0.017, 10, 32)), mat.emas, 0, 0.235, -0.045);
    peciRajutHaji.rotation.x = Math.PI / 2 - 0.2;
    for (let i = 0; i < 5; i++) {
      const sudut = (i - 2) * 0.34;
      bola(sendi.kepala, 0.013, mat.hijau,
        Math.sin(sudut) * 0.325, 0.285 - Math.abs(i - 2) * 0.012,
        -0.045 + Math.cos(sudut) * 0.325).scale.z = 0.6;
    }
    for (const s of [-1, 1])
      kotak(sendi.kepala, 0.018, 0.018, 0.34, mat.hitam, s * 0.305, 0.035, 0.17);
    const tangkaiKacamataHaji = kotak(sendi.kepala, 0.02, 0.05, 0.03, mat.hitam, -0.31, -0.01, 0.0);
    tangkaiKacamataHaji.rotation.x = 0.3;

    // --- Tasbih + cincin akik -------------------------------------
    // Tasbih kayu melingkar di pergelangan kanan: biji-biji kecil
    // berimam dan rumbai pendek, diputar saat dzikir seusai shalat
    // tanpa menghalangi gerakan tangan shalat.
    const tasbihPergelanganHaji = buatSendi(sendi.lenganKanan.siku, 0, -0.30, 0);
    for (let i = 0; i < 14; i++) {
      const sudut = (i / 14) * Math.PI * 2;
      bola(tasbihPergelanganHaji, 0.017, i % 2 ? mat.cokelat : mat.hijau,
        Math.cos(sudut) * 0.085, 0, Math.sin(sudut) * 0.085);
    }
    const bijiTasbihHaji = bola(tasbihPergelanganHaji, 0.022, mat.emas, 0, -0.01, 0.095);
    bijiTasbihHaji.scale.y = 1.5;
    for (let i = 0; i < 3; i++)
      tabung(tasbihPergelanganHaji, 0.005, 0.004, 0.055, mat.emas,
        (i - 1) * 0.016, -0.065, 0.098).rotation.z = (i - 1) * 0.12;
    // Cincin akik hijau di jari manis kanan.
    const cincinAkikHaji = bagian(sendi.lenganKanan.telapak,
      polos(new THREE.TorusGeometry(0.030, 0.009, 8, 18)), mat.emas, 0.018, -0.105, 0.012);
    cincinAkikHaji.rotation.x = Math.PI / 2;
    bola(sendi.lenganKanan.telapak, 0.020, mat.hijau, 0.018, -0.088, 0.038).scale.set(1, 0.8, 0.6);
    // Manset gamis berlis emas di kedua pergelangan.
    for (const lenganHaji of [sendi.lenganKiri, sendi.lenganKanan]) {
      const mansetGamisHaji = bagian(lenganHaji.siku,
        polos(new THREE.TorusGeometry(0.082, 0.013, 8, 24)), mat.emas, 0, -0.242, 0);
      mansetGamisHaji.rotation.x = Math.PI / 2;
    }

    // --- Saku bawah: zamzam, kurma, infak -------------------------
    // Saku tempel bawah gamis kanan berisi botol air zamzam kecil
    // bertutup emas untuk dibagikan sepulang dari masjid; saku kiri
    // berisi kantong kurma dan amplop infak yang menyembul.
    const sakuZamzamHaji = buatSendi(sendi.badan, -0.175, 0.045, 0.215);
    sakuZamzamHaji.rotation.y = -0.42;
    kotak(sakuZamzamHaji, 0.15, 0.17, 0.035, mat.krem, 0, 0, 0);
    kotak(sakuZamzamHaji, 0.15, 0.026, 0.04, mat.hijau, 0, 0.085, 0.002);
    const botolZamzamHaji = tabung(sakuZamzamHaji, 0.034, 0.038, 0.15, mat.putih, -0.028, 0.135, -0.006);
    botolZamzamHaji.rotation.z = 0.05;
    tabung(sakuZamzamHaji, 0.016, 0.026, 0.045, mat.putih, -0.032, 0.225, -0.006).rotation.z = 0.05;
    tabung(sakuZamzamHaji, 0.019, 0.019, 0.032, mat.emas, -0.034, 0.258, -0.006).rotation.z = 0.05;
    kotak(sakuZamzamHaji, 0.055, 0.045, 0.078, mat.hijau, -0.028, 0.13, -0.006).rotation.z = 0.05;
    const sakuKurmaHaji = buatSendi(sendi.badan, 0.175, 0.045, 0.215);
    sakuKurmaHaji.rotation.y = 0.42;
    kotak(sakuKurmaHaji, 0.15, 0.17, 0.035, mat.krem, 0, 0, 0);
    kotak(sakuKurmaHaji, 0.15, 0.026, 0.04, mat.hijau, 0, 0.085, 0.002);
    const kantongKurmaHaji = bola(sakuKurmaHaji, 0.052, mat.cokelat, -0.03, 0.125, -0.004);
    kantongKurmaHaji.scale.set(1, 1.15, 0.75);
    tabung(sakuKurmaHaji, 0.018, 0.026, 0.04, mat.emas, -0.03, 0.195, -0.004);
    for (const [kx, ky] of [[-0.055, 0.15], [-0.02, 0.165], [-0.045, 0.115]])
      bola(sakuKurmaHaji, 0.016, mat.hitam, kx, ky, 0.032).scale.set(0.8, 1.35, 0.6); // kurma menyembul
    const amplopInfakHaji = kotak(sakuKurmaHaji, 0.085, 0.13, 0.012, mat.putih, 0.038, 0.135, -0.002);
    amplopInfakHaji.rotation.z = -0.09;
    kotak(sakuKurmaHaji, 0.06, 0.016, 0.014, mat.hijau, 0.038, 0.165, 0.0).rotation.z = -0.09;

    // --- Sarung tenun kotak-kotak ---------------------------------
    // Motif kotak tenun (garis tegak mengikuti lengkung sarung +
    // garis melintang), lipatan depan sarung, dan ikat pinggang
    // gulung bersimpul — bukan tabung sarung polos generik.
    for (let i = 0; i < 7; i++) {
      const gx = -0.27 + i * 0.09;
      const gz = 0.30 * Math.sqrt(Math.max(0, 1 - (gx / 0.345) ** 2)) + 0.004;
      const motifKotakSarungHaji = kotak(sendi.pinggul, 0.016, 0.52, 0.012, mat.garis, gx, -0.25, gz);
      motifKotakSarungHaji.rotation.set(-0.13, Math.asin(gx / 0.345), 0);
    }
    for (const [my, mr] of [[-0.12, 0.322], [-0.30, 0.345], [-0.46, 0.366]]) {
      const garisMelintangSarungHaji = bagian(sendi.pinggul,
        polos(new THREE.TorusGeometry(mr, 0.008, 8, 36)), mat.garis, 0, my, 0);
      garisMelintangSarungHaji.rotation.x = Math.PI / 2;
      garisMelintangSarungHaji.scale.set(1, 0.88, 1);
    }
    const lipatanSarungHaji = kotak(sendi.pinggul, 0.17, 0.54, 0.028, mat.celana, 0.085, -0.25, 0.282);
    lipatanSarungHaji.rotation.set(-0.13, 0.24, 0.02);
    kotak(sendi.pinggul, 0.02, 0.54, 0.032, mat.emas, 0.163, -0.25, 0.262).rotation.set(-0.13, 0.42, 0.02);
    const ikatPinggangSarungHaji = bagian(sendi.pinggul,
      polos(new THREE.TorusGeometry(0.30, 0.034, 10, 32)), mat.hijau, 0, 0.045, 0);
    ikatPinggangSarungHaji.rotation.x = Math.PI / 2;
    ikatPinggangSarungHaji.scale.set(1, 0.88, 1);
    const simpulSarungHaji = kotak(sendi.pinggul, 0.09, 0.07, 0.05, mat.hijau, 0.10, 0.03, 0.255);
    simpulSarungHaji.rotation.set(0.15, 0.35, 0.2);
  }
});
