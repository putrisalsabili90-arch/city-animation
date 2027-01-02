// Karakter Guru: guru pengajar Sekolah yang berdiri di depan
// Kelas A (animasi mengajar multi-fase: menjelaskan, menulis
// papan, mengecek buku) sambil memegang buku pelajaran + spidol
// di tangan kiri (prop bukuSpidol), dan menyiapkan materi di
// Ruang Guru. Bukan Kepala Sekolah (jas gelap + clipboard,
// kerja kantor) dan bukan murid berseragam beransel: siluet
// lahir dari perlengkapan mengajarnya sendiri — blus batik mega
// mendung berkerah Shanghai, pin Tut Wuri Handayani + papan nama,
// kartu identitas guru ber-lanyard dan peluit piket, saku spidol
// cadangan + penghapus papan di pinggang, tas selempang berisi
// buku absensi dan lembar tugas siswa, tongkat penunjuk
// terselip diagonal di punggung, jam bel pelajaran, rok span,
// dan pantofel berhak rendah untuk berdiri lama di depan kelas.
tambahTokoh({
  nama: 'Guru',
  berkas: 'karakter/guru.js',
  kategori: 'sekolah',
  lokasi: 'Sekolah',
  mulut: 'senyum',
  rambut: 'panjang',
  ransel: false,
  tinggi: 0.99,
  aksesori: ['kacamata'],
  warna: {
    kulit: 0xd9a276,
    rambut: 0x241812,
    jaket: 0x3f6f9f,   // blus batik biru
    garis: 0xf1f5f9,
    celana: 0x2b2b33,  // rok span gelap
    sepatu: 0x1c1917,  // pantofel hitam
    batikMuda: 0x9fc7e8,
    batikTua: 0x274b73,
    krem: 0xf6ead2,
    cokelat: 0x7c4d2b, // tas kulit cokelat
    merah: 0xc62f2f,
    emas: 0xe8b923,
    hitam: 0x1c1c22,
    putih: 0xffffff
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // --- Blus batik mega mendung ---------------------------------
    // Panel batik menutup ritsleting jaket bawaan: motif awan
    // berlapis mega mendung (busur-busur berselang biru muda dan
    // krem) khas batik guru, bukan jaket polos generik.
    const panelBatikMegaMendungGuru = kotak(sendi.badan, 0.42, 0.58, 0.03, mat.jaket, 0, 0.36, 0.216);
    panelBatikMegaMendungGuru.rotation.x = -0.04;
    for (let baris = 0; baris < 4; baris++) {
      for (let kolom = 0; kolom < 3; kolom++) {
        const motifAwanGuru = bagian(sendi.badan,
          polos(new THREE.TorusGeometry(0.052, 0.013, 8, 18, Math.PI)),
          (baris + kolom) % 2 ? mat.batikMuda : mat.krem,
          -0.13 + kolom * 0.13 + (baris % 2) * 0.045, 0.16 + baris * 0.135, 0.238);
        motifAwanGuru.rotation.z = 0;
      }
    }
    // Kerah Shanghai tegak + deret kancing batok di tengah dada.
    const kerahShanghaiGuru = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.105, 0.028, 10, 24)), mat.batikTua, 0, 0.685, 0.10);
    kerahShanghaiGuru.rotation.x = Math.PI / 2 - 0.35;
    kerahShanghaiGuru.scale.set(1, 1.25, 1);
    for (const ky of [0.58, 0.46, 0.34])
      bola(sendi.badan, 0.016, mat.cokelat, 0, ky, 0.242).scale.z = 0.55;

    // Pin Tut Wuri Handayani emas (nyala api di atas buku terbuka)
    // dan papan nama di dada kiri: penanda profesi guru terbaca
    // siswa dari bangku depan.
    const pinTutWuriGuru = buatSendi(sendi.badan, 0.175, 0.60, 0.238);
    pinTutWuriGuru.rotation.y = 0.42;
    const nyalaPinGuru = bagian(pinTutWuriGuru,
      polos(new THREE.ConeGeometry(0.026, 0.07, 10)), mat.emas, 0, 0.035, 0.006);
    nyalaPinGuru.rotation.z = 0.12;
    for (const s of [-1, 1]) {
      const halamanPinGuru = kotak(pinTutWuriGuru, 0.045, 0.012, 0.014, mat.emas, s * 0.024, -0.012, 0.006);
      halamanPinGuru.rotation.z = s * 0.35;
    }
    const papanNamaGuru = buatSendi(sendi.badan, 0.175, 0.505, 0.242);
    papanNamaGuru.rotation.y = 0.42;
    kotak(papanNamaGuru, 0.14, 0.045, 0.014, mat.hitam, 0, 0, 0);
    kotak(papanNamaGuru, 0.11, 0.014, 0.016, mat.putih, 0, 0.006, 0.002);
    kotak(papanNamaGuru, 0.08, 0.010, 0.016, mat.emas, 0, -0.013, 0.002);

    // --- Lanyard kartu identitas + peluit piket -------------------
    // Tali lanyard biru dari leher turun ke kartu identitas guru
    // berfoto di perut; peluit merah guru piket tergantung di sisi
    // kanan tali untuk mengatur barisan upacara/istirahat.
    for (const s of [-1, 1]) {
      const lanyardIdGuru = tabung(sendi.badan, 0.011, 0.011, 0.34, mat.batikTua, s * 0.055, 0.50, 0.245);
      lanyardIdGuru.rotation.z = s * 0.30;
    }
    const kartuIdGuru = buatSendi(sendi.badan, 0, 0.27, 0.252);
    kotak(kartuIdGuru, 0.12, 0.17, 0.014, mat.putih, 0, -0.06, 0);
    kotak(kartuIdGuru, 0.12, 0.04, 0.016, mat.jaket, 0, 0.005, 0.002);
    kotak(kartuIdGuru, 0.05, 0.065, 0.016, mat.kulit, -0.026, -0.075, 0.002); // foto
    kotak(kartuIdGuru, 0.045, 0.013, 0.016, mat.hitam, 0.028, -0.06, 0.002);
    kotak(kartuIdGuru, 0.045, 0.013, 0.016, mat.merah, 0.028, -0.088, 0.002);
    kotak(kartuIdGuru, 0.095, 0.013, 0.016, mat.batikMuda, 0, -0.128, 0.002);
    bola(kartuIdGuru, 0.018, mat.emas, 0, 0.035, 0.004).scale.z = 0.6; // klip
    const peluitPiketGuru = buatSendi(sendi.badan, -0.115, 0.38, 0.248);
    peluitPiketGuru.rotation.z = 0.25;
    kotak(peluitPiketGuru, 0.035, 0.075, 0.03, mat.merah, 0, 0, 0);
    kotak(peluitPiketGuru, 0.02, 0.045, 0.024, mat.merah, 0.026, 0.032, 0);
    bola(peluitPiketGuru, 0.014, mat.hitam, 0, -0.012, 0.017).scale.z = 0.5;

    // --- Saku spidol cadangan + penghapus papan -------------------
    // Pinggang kanan (tangan menulis papan): dua spidol cadangan
    // merah/biru dan penghapus papan terjepit, agar tidak bolak-
    // balik ke meja guru di tengah penjelasan.
    const sakuSpidolGuru = buatSendi(sendi.badan, -0.235, 0.02, 0.20);
    sakuSpidolGuru.rotation.y = -0.52;
    kotak(sakuSpidolGuru, 0.15, 0.16, 0.03, mat.batikTua, 0, 0, 0);
    kotak(sakuSpidolGuru, 0.15, 0.026, 0.034, mat.krem, 0, 0.08, 0.002);
    const spidolCadanganGuru = tabung(sakuSpidolGuru, 0.018, 0.018, 0.15, mat.putih, -0.035, 0.13, 0.012);
    spidolCadanganGuru.rotation.z = 0.08;
    tabung(sakuSpidolGuru, 0.019, 0.019, 0.045, mat.merah, -0.041, 0.195, 0.012).rotation.z = 0.08;
    const spidolBiruGuru = tabung(sakuSpidolGuru, 0.018, 0.018, 0.15, mat.putih, 0.012, 0.13, 0.012);
    spidolBiruGuru.rotation.z = -0.05;
    tabung(sakuSpidolGuru, 0.019, 0.019, 0.045, mat.jaket, 0.016, 0.195, 0.012).rotation.z = -0.05;
    const penghapusPapanGuru = kotak(sakuSpidolGuru, 0.075, 0.035, 0.045, mat.cokelat, 0.055, 0.115, 0.02);
    penghapusPapanGuru.rotation.z = -0.18;
    kotak(sakuSpidolGuru, 0.075, 0.016, 0.047, mat.hitam, 0.058, 0.093, 0.02).rotation.z = -0.18;

    // --- Tas selempang buku absensi -------------------------------
    // Tas kulit cokelat di pinggul kanan belakang bertali selempang
    // menyilang dada: buku absensi bersampul hijau dan lembar tugas
    // siswa menyembul dari mulut tas, dibawa dari Ruang Guru ke
    // kelas tanpa menghalangi tangan kiri pemegang buku pelajaran.
    const taliSelempangGuru = kotak(sendi.badan, 0.045, 0.78, 0.018, mat.cokelat, -0.02, 0.34, 0.245);
    taliSelempangGuru.rotation.z = -0.62;
    const tasAbsensiGuru = buatSendi(sendi.badan, -0.36, -0.10, -0.04);
    tasAbsensiGuru.rotation.y = -0.35;
    kotak(tasAbsensiGuru, 0.30, 0.34, 0.13, mat.cokelat, 0, 0, 0);
    kotak(tasAbsensiGuru, 0.30, 0.16, 0.02, mat.batikTua, 0, 0.10, 0.072); // flap
    kotak(tasAbsensiGuru, 0.07, 0.05, 0.025, mat.emas, 0, 0.015, 0.078);  // gesper
    const bukuAbsensiGuru = kotak(tasAbsensiGuru, 0.20, 0.26, 0.035, mat.batikTua, -0.035, 0.24, -0.01);
    bukuAbsensiGuru.rotation.z = 0.07;
    kotak(tasAbsensiGuru, 0.15, 0.05, 0.04, mat.putih, -0.035, 0.30, -0.01).rotation.z = 0.07;
    const lembarTugasGuru = kotak(tasAbsensiGuru, 0.17, 0.22, 0.012, mat.putih, 0.075, 0.22, 0.025);
    lembarTugasGuru.rotation.z = -0.10;
    for (const ly of [0.27, 0.225, 0.18])
      kotak(tasAbsensiGuru, 0.12, 0.012, 0.014, mat.batikMuda, 0.072, ly, 0.033).rotation.z = -0.10;

    // Tongkat penunjuk terselip diagonal di punggung: diambil
    // tangan kanan untuk menunjuk tulisan/gambar di papan tulis
    // tanpa menutupi pandangan siswa dengan badan.
    const tongkatPenunjukGuru = buatSendi(sendi.badan, 0.05, 0.30, -0.26);
    tongkatPenunjukGuru.rotation.z = 0.55;
    tabung(tongkatPenunjukGuru, 0.013, 0.009, 0.85, mat.cokelat, 0, 0, 0);
    bola(tongkatPenunjukGuru, 0.026, mat.merah, 0, 0.45, 0);
    tabung(tongkatPenunjukGuru, 0.02, 0.02, 0.09, mat.hitam, 0, -0.40, 0);

    // --- Rambut, kacamata, jam bel --------------------------------
    // Jepit rambut perak sisi kanan agar rambut panjang tidak jatuh
    // ke wajah saat menunduk mengecek buku siswa; tangkai kacamata
    // sampai telinga (aksesori bersama hanya bingkai depan).
    const jepitRambutGuru = kotak(sendi.kepala, 0.11, 0.03, 0.03, mat.garis, -0.24, 0.23, 0.19);
    jepitRambutGuru.rotation.set(0.2, -0.55, 0.35);
    bola(sendi.kepala, 0.027, mat.batikMuda, -0.27, 0.25, 0.21);
    for (const s of [-1, 1])
      kotak(sendi.kepala, 0.02, 0.02, 0.34, mat.hitam, s * 0.305, 0.035, 0.17);
    // Jam tangan di pergelangan kanan untuk menepati bel masuk,
    // pergantian jam pelajaran, dan istirahat.
    const jamBelGuru = buatSendi(sendi.lenganKanan.siku, 0, -0.27, 0);
    tabung(jamBelGuru, 0.085, 0.085, 0.042, mat.cokelat, 0, 0, 0);
    const mukaJamBelGuru = bola(jamBelGuru, 0.043, mat.putih, -0.08, 0, 0);
    mukaJamBelGuru.scale.set(0.4, 1, 1);
    const jarumJamBelGuru = kotak(jamBelGuru, 0.012, 0.058, 0.012, mat.hitam, -0.10, 0.006, 0);
    jarumJamBelGuru.rotation.x = -0.9;
    bola(jamBelGuru, 0.011, mat.merah, -0.102, 0, 0).scale.set(0.45, 1, 1);
    // Gelang tipis emas di pergelangan kiri pemegang buku.
    const gelangGuru = bagian(sendi.lenganKiri.siku,
      polos(new THREE.TorusGeometry(0.082, 0.011, 8, 24)), mat.emas, 0, -0.25, 0);
    gelangGuru.rotation.x = Math.PI / 2;

    // --- Rok span + pantofel --------------------------------------
    // Rok span gelap menutup pinggul sampai di atas lutut berhem
    // krem, belahan belakang kecil agar tetap leluasa berjalan
    // menyusuri lorong bangku saat mengecek pekerjaan siswa.
    const rokSpanGuru = bagian(sendi.pinggul,
      polos(new THREE.CylinderGeometry(0.295, 0.355, 0.44, 20, 1, true)),
      mat.celana, 0, -0.20, 0);
    rokSpanGuru.scale.z = 0.74;
    const hemRokGuru = bagian(sendi.pinggul,
      polos(new THREE.TorusGeometry(0.355, 0.016, 8, 28)), mat.krem, 0, -0.42, 0);
    hemRokGuru.rotation.x = Math.PI / 2;
    hemRokGuru.scale.set(1, 0.74, 1);
    kotak(sendi.pinggul, 0.025, 0.16, 0.02, mat.hitam, 0.06, -0.36, -0.255);
    // Pantofel hitam berhak rendah + strap punggung kaki: alas
    // kaki berdiri lama mengajar, bukan sepatu jalan generik.
    for (const kakiGuru of [sendi.kakiKiri, sendi.kakiKanan]) {
      const pantofelGuru = buatSendi(kakiGuru.pergelanganKaki, 0, 0, 0);
      kotak(pantofelGuru, 0.20, 0.034, 0.07, mat.sepatu, 0, 0.036, -0.02);
      kotak(pantofelGuru, 0.16, 0.055, 0.05, mat.sepatu, 0, -0.028, -0.105); // hak
      bola(pantofelGuru, 0.02, mat.emas, 0.105, 0.04, -0.02).scale.x = 0.5;  // gesper strap
    }
  }
});
