// Karakter Pemancing Danau: Kakek Maman — kakek lansia botak
// berkumis-jenggot putih, duduk bersila di tikar bawah payung slate
// sambil memegang joran (spot sudut -160° di danau_pemancingan,
// koja tercelup di sisinya). Bukan Pak Jono yang juga bercaping
// (dewasa, jaket cokelat, rambut pendek hitam) dan bukan pemancing
// muda bertopi pet: siluet lahir dari kebiasaan pemancing tua —
// caping anyaman bertambal kain bertali dagu agar tidak terbang
// ditiup angin danau, rompi pancing bersaku banyak berisi pelampung
// cadangan, sarung kotak-kotak menutup kaki bersila, tongkat jalan
// bambu tersampir diagonal di punggung, kotak kayu umpan pelet di
// pinggang, jam saku berantai, dan sandal kulit.
tambahTokoh({
  nama: 'Kakek Maman (Pemancing)',
  namaPanggilan: 'Kakek Maman',
  berkas: 'karakter/danau/pemancing_danau_kakek_maman.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Lansia',
  kumis: true,
  jenggot: true,
  mulut: 'senyum',
  alis: 0.02,
  rambut: 'botak',
  ransel: false,
  lambai: false,
  tinggi: 0.90,
  aksesori: ['caping'],
  warna: {
    kulit: 0xb98460,
    jaket: 0x64748b,   // kemeja slate, senada payung spotnya
    aksen: 0x475569,   // rompi pancing slate tua
    garis: 0xd4a84f,   // anyaman caping + tali dagu
    celana: 0x3f3f46,
    topi: 0xd4a84f,
    rambut: 0xd8d5cf,  // kumis-jenggot putih lansia
    sarung: 0x7c2d12,  // sarung kotak-kotak cokelat bata
    sarungGaris: 0xf5d0a9,
    kayu: 0x8a5a2b,    // kotak umpan + tongkat bambu tua
    bambu: 0xc9a86a,
    merah: 0xdc2626,   // pelampung cadangan + tambalan caping
    putih: 0xf8fafc,
    kulitSandal: 0x6b4423,
    emas: 0xc9a227     // jam saku + rantainya
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Tambalan kain merah terjahit di lereng caping anyaman yang
    // sudah sobek dimakan usia, plus tali dagu anyaman dari kedua
    // sisi caping turun ke bawah jenggot: caping tidak terbang
    // ditiup angin danau dan tidak perlu dipegangi tangan yang
    // sedang memegang joran.
    const tambalanCapingKakekMaman = kotak(sendi.kepala, 0.17, 0.13, 0.018, mat.merah, -0.27, 0.385, 0.27);
    tambalanCapingKakekMaman.rotation.set(-0.62, 0.55, 0.18);
    for (let i = 0; i < 3; i++) {
      const jahitanTambalan = kotak(sendi.kepala, 0.15, 0.014, 0.020, mat.putih,
        -0.27, 0.355 + i * 0.032, 0.282 - i * 0.014);
      jahitanTambalan.rotation.set(-0.62, 0.55, 0.18);
    }
    const taliDaguCapingKakekMaman = buatSendi(sendi.kepala, 0, 0, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        bola(taliDaguCapingKakekMaman, 0.015, mat.garis,
          s * (0.44 - t * 0.30), 0.30 - t * 0.46, 0.06 + t * 0.14);
      }
    }
    bola(taliDaguCapingKakekMaman, 0.030, mat.kayu, 0, -0.18, 0.21).scale.set(1, 1.3, 0.8); // pengencang kayu di bawah jenggot

    // Rompi pancing slate tua di atas kemeja: dua panel depan
    // bersaku tempel bertutup flap, saku dada kiri berisi dua
    // pelampung cadangan merah-putih menyembul, saku dada kanan
    // berisi gulungan senar cadangan — semua perlengkapan kecil
    // terjangkau tanpa berdiri dari tikar.
    const rompiPancingKakekMaman = buatSendi(sendi.badan, 0, 0, 0);
    for (const s of [-1, 1]) {
      kotak(rompiPancingKakekMaman, 0.21, 0.56, 0.028, mat.aksen, s * 0.145, 0.32, 0.215);
      kotak(rompiPancingKakekMaman, 0.17, 0.15, 0.035, mat.aksen, s * 0.145, 0.16, 0.235); // saku bawah
      kotak(rompiPancingKakekMaman, 0.17, 0.045, 0.038, mat.jaket, s * 0.145, 0.245, 0.237); // flap saku bawah
      kotak(rompiPancingKakekMaman, 0.15, 0.12, 0.035, mat.aksen, s * 0.145, 0.47, 0.235); // saku dada
      kotak(rompiPancingKakekMaman, 0.15, 0.04, 0.038, mat.jaket, s * 0.145, 0.535, 0.237); // flap saku dada
    }
    const pelampungCadanganKakekMaman = buatSendi(rompiPancingKakekMaman, 0.145, 0.53, 0.25);
    for (const dx of [-0.04, 0.04]) {
      bola(pelampungCadanganKakekMaman, 0.034, mat.merah, dx, 0.035, 0).scale.set(0.85, 1.15, 0.85);
      bola(pelampungCadanganKakekMaman, 0.028, mat.putih, dx, -0.005, 0).scale.set(0.85, 0.9, 0.85);
      tabung(pelampungCadanganKakekMaman, 0.007, 0.007, 0.07, mat.hitam, dx, 0.10, 0); // antena pelampung
    }
    const gulunganSenarKakekMaman = tabung(rompiPancingKakekMaman, 0.052, 0.052, 0.035, mat.putih, -0.145, 0.55, 0.25);
    gulunganSenarKakekMaman.rotation.x = Math.PI / 2;
    const intiSenarKakekMaman = tabung(rompiPancingKakekMaman, 0.020, 0.020, 0.042, mat.kayu, -0.145, 0.55, 0.25);
    intiSenarKakekMaman.rotation.x = Math.PI / 2;

    // Jam saku emas tergantung rantai manik dari saku dada kiri
    // rompi melengkung ke pinggang: kakek tahu kapan pulang sebelum
    // magrib tanpa mengeluarkan ponsel.
    const jamSakuRantaiKakekMaman = buatSendi(sendi.badan, 0, 0, 0);
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      bola(jamSakuRantaiKakekMaman, 0.013, mat.emas,
        0.20 - t * 0.10, 0.44 - t * 0.30 - Math.sin(t * Math.PI) * 0.045, 0.26);
    }
    const badanJamSaku = tabung(jamSakuRantaiKakekMaman, 0.055, 0.055, 0.024, mat.emas, 0.10, 0.10, 0.265);
    badanJamSaku.rotation.x = Math.PI / 2;
    const mukaJamSaku = tabung(jamSakuRantaiKakekMaman, 0.045, 0.045, 0.026, mat.putih, 0.10, 0.10, 0.267);
    mukaJamSaku.rotation.x = Math.PI / 2;
    kotak(jamSakuRantaiKakekMaman, 0.008, 0.034, 0.006, mat.hitam, 0.10, 0.112, 0.283); // jarum jam

    // Sarung kotak-kotak cokelat bata melilit pinggang dan menutup
    // kedua paha saat duduk bersila: garis tenun vertikal-horizontal
    // krem bersilangan di atas panel sarung, gulungan ikat pinggang
    // di depan — bukan jarik parang Bu Wati, bukan celana polos.
    const gulunganSarungKakekMaman = tabung(sendi.badan, 0.31, 0.32, 0.09, mat.sarung, 0, 0.03, 0);
    gulunganSarungKakekMaman.scale.z = 0.72;
    bola(sendi.badan, 0.045, mat.sarung, 0, 0.03, 0.235).scale.set(1.3, 0.8, 0.7); // simpul gulungan depan
    for (const kakiKakek of [sendi.kakiKiri, sendi.kakiKanan]) {
      const sarungKotakKakekMaman = kotak(kakiKakek.paha, 0.26, 0.40, 0.028, mat.sarung, 0, -0.21, 0.128);
      sarungKotakKakekMaman.rotation.x = 0.06;
      for (let i = 0; i < 3; i++) {
        kotak(kakiKakek.paha, 0.022, 0.40, 0.032, mat.sarungGaris, -0.085 + i * 0.085, -0.21, 0.132);
        kotak(kakiKakek.paha, 0.26, 0.022, 0.032, mat.sarungGaris, 0, -0.09 - i * 0.12, 0.132);
      }
      kotak(kakiKakek.paha, 0.26, 0.04, 0.034, mat.sarungGaris, 0, -0.40, 0.130); // tepi bawah sarung
    }

    // Tongkat jalan bambu tersampir diagonal di punggung: ruas-ruas
    // bambu beruas cincin, gagang lengkung di atas bahu kanan,
    // ujung bawah bersepatu karet — kakek berjalan ke spot danau
    // bertongkat, lalu menyampirkannya agar tangan bebas memegang
    // joran.
    const tongkatBambuKakekMaman = buatSendi(sendi.badan, 0, 0.34, -0.27);
    tongkatBambuKakekMaman.rotation.z = 0.62;
    tabung(tongkatBambuKakekMaman, 0.026, 0.030, 1.25, mat.bambu, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      tabung(tongkatBambuKakekMaman, 0.033, 0.033, 0.025, mat.kayu, 0, -0.48 + i * 0.24, 0);
    }
    const gagangTongkatKakekMaman = bagian(tongkatBambuKakekMaman,
      polos(new THREE.TorusGeometry(0.085, 0.024, 10, 20, Math.PI)), mat.kayu, 0.085, 0.625, 0);
    gagangTongkatKakekMaman.rotation.z = -0.2;
    tabung(tongkatBambuKakekMaman, 0.034, 0.038, 0.07, mat.hitam, 0, -0.65, 0); // sepatu karet ujung tongkat

    // Kotak kayu umpan pelet tergantung di pinggang kanan: tutup
    // berengsel berkait kuningan, lubang udara, dan sendok pelet
    // kecil terselip di sisi — umpan racikan sendiri tidak tumpah
    // di tikar.
    const kotakPeletKakekMaman = buatSendi(sendi.badan, -0.36, -0.02, 0.08);
    kotakPeletKakekMaman.rotation.y = -0.38;
    kotak(kotakPeletKakekMaman, 0.20, 0.15, 0.11, mat.kayu, 0, -0.10, 0);
    kotak(kotakPeletKakekMaman, 0.21, 0.035, 0.12, mat.bambu, 0, -0.015, 0); // tutup kotak
    kotak(kotakPeletKakekMaman, 0.045, 0.06, 0.018, mat.emas, 0, -0.05, 0.062); // kait kuningan
    for (let i = 0; i < 3; i++) {
      bola(kotakPeletKakekMaman, 0.010, mat.hitam, -0.05 + i * 0.05, -0.10, 0.057).scale.z = 0.5;
    }
    const taliKotakPelet = tabung(kotakPeletKakekMaman, 0.010, 0.010, 0.12, mat.sarung, 0, 0.05, 0);
    taliKotakPelet.rotation.z = 0.12;
    const sendokPeletKakekMaman = buatSendi(kotakPeletKakekMaman, 0.12, -0.06, 0.02);
    sendokPeletKakekMaman.rotation.z = -0.5;
    tabung(sendokPeletKakekMaman, 0.009, 0.009, 0.13, mat.bambu, 0, 0, 0);
    bola(sendokPeletKakekMaman, 0.030, mat.bambu, 0, -0.085, 0).scale.set(1, 0.55, 1);

    // Sandal kulit cokelat bertali silang di punggung kaki —
    // alas kaki kakek di tikar, bukan sandal jepit Bu Wati dan
    // bukan sepatu tertutup pemancing muda.
    for (const kakiKakek of [sendi.kakiKiri, sendi.kakiKanan]) {
      const sandalKulitKakekMaman = buatSendi(kakiKakek.pergelanganKaki, 0, 0.045, 0.05);
      for (const s of [-1, 1]) {
        const taliSandalKakek = kotak(sandalKulitKakekMaman, 0.040, 0.020, 0.17, mat.kulitSandal, s * 0.02, 0, 0);
        taliSandalKakek.rotation.y = s * 0.55;
      }
      kotak(sandalKulitKakekMaman, 0.13, 0.022, 0.045, mat.kulitSandal, 0, 0.004, -0.055); // tali tumit
    }
  }
});
