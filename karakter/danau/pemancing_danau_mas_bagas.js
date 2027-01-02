// Karakter Pemancing Danau: Mas Bagas — pemancing dewasa
// spesialis tegeg lumut untuk ikan nila, duduk bersila di tikar
// bawah payung indigo sambil memegang joran (spot sudut 78° di
// danau_pemancingan, koja tercelup di sisinya). Bukan Kang Ujang
// spesialis lure/casting, bukan Mas Arif feeder/racikan, dan
// bukan Mas Rizky yang hanya beda warna jaket: siluet lahir dari
// mancing tanpa reel — topi bucket berpelampung bulu merak,
// panel kaos gelombang nila, wadah lumut hidup, gunting lumut,
// gulungan senar angka delapan, rangkaian kail cabang lumut,
// celana digulung asimetris, dan sepatu slip-on kanvas basah.
tambahTokoh({
  nama: 'Mas Bagas (Pemancing)',
  namaPanggilan: 'Mas Bagas',
  berkas: 'karakter/danau/pemancing_danau_mas_bagas.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  mulut: 'senyum',
  rambut: 'ikal',
  ransel: false,
  lambai: false,
  tinggi: 1.02,
  warna: {
    kulit: 0xd9a279,
    jaket: 0x4f46e5,   // kaos indigo, senada payung spotnya
    aksen: 0xe0e7ff,   // panel gelombang + lis topi bucket
    garis: 0x22c55e,   // lumut hidup + garis nila
    celana: 0x475569,  // celana slate digulung
    topi: 0x312e81,    // topi bucket indigo tua
    rambut: 0x271b14,
    sepatu: 0x0f766e,  // slip-on kanvas toska basah
    lumut: 0x16a34a,   // gumpalan lumut segar
    lumutTua: 0x166534,
    bulu: 0xf59e0b,    // pelampung bulu merak
    logam: 0xcbd5e1    // gunting + mata kail cabang
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Topi bucket indigo tua berlis aksen: mahkota rendah dan
    // brim menurun keliling meneduhi mata dari pantulan danau,
    // rambut ikal tetap menyembul di bawah brim. Bukan visor
    // Mas Arif, bukan topi legiun Kang Ujang, bukan caping.
    const topiBucketMasBagas = buatSendi(sendi.kepala, 0, 0.22, 0.01);
    const mahkotaBucketMasBagas = tabung(topiBucketMasBagas, 0.315, 0.345, 0.20, mat.topi, 0, 0.02, 0);
    mahkotaBucketMasBagas.scale.z = 0.94;
    const lisBucketMasBagas = tabung(topiBucketMasBagas, 0.350, 0.350, 0.035, mat.aksen, 0, -0.065, 0);
    lisBucketMasBagas.scale.z = 0.94;
    const brimBucketMasBagas = tabung(topiBucketMasBagas, 0.355, 0.475, 0.055, mat.topi, 0, -0.105, 0);
    brimBucketMasBagas.scale.z = 0.94;
    const lisBrimBucketMasBagas = tabung(topiBucketMasBagas, 0.478, 0.478, 0.022, mat.garis, 0, -0.128, 0);
    lisBrimBucketMasBagas.scale.z = 0.94;
    for (let i = 0; i < 4; i++) {
      const sudut = i * Math.PI / 2 + 0.5;
      bola(topiBucketMasBagas, 0.016, mat.hitam,
        Math.cos(sudut) * 0.325, 0.055, Math.sin(sudut) * 0.305).scale.z = 0.6; // lubang udara topi
    }

    // Pelampung bulu merak cadangan terselip miring di lis topi
    // sisi kanan: batang bulu kuning berujung merah-putih, siap
    // diganti bila pelampung di senar tersangkut lumut tepi.
    const pelampungBuluMerakMasBagas = buatSendi(topiBucketMasBagas, -0.33, -0.02, 0.16);
    pelampungBuluMerakMasBagas.rotation.set(0.15, 0.3, 0.55);
    tabung(pelampungBuluMerakMasBagas, 0.012, 0.016, 0.30, mat.bulu, 0, 0.10, 0);
    tabung(pelampungBuluMerakMasBagas, 0.020, 0.020, 0.055, mat.merah, 0, 0.225, 0);
    tabung(pelampungBuluMerakMasBagas, 0.020, 0.020, 0.045, mat.putih, 0, 0.175, 0);
    bola(pelampungBuluMerakMasBagas, 0.032, mat.bulu, 0, -0.065, 0).scale.set(1, 1.5, 1);

    // Panel kaos gelombang nila menutup ritsleting jaket bawaan:
    // tiga garis gelombang aksen bertumpuk dan siluet ikan nila
    // hijau melengkung di dada — target tegeg lumutnya.
    kotak(sendi.badan, 0.44, 0.42, 0.028, mat.aksen, 0, 0.44, 0.212);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) {
        const gelombang = kotak(sendi.badan, 0.095, 0.022, 0.014, mat.jaket,
          -0.155 + j * 0.103, 0.335 - i * 0.055 + (j % 2) * 0.018, 0.230);
        gelombang.rotation.z = (j % 2 ? -1 : 1) * 0.35;
      }
    }
    const ikanNilaMasBagas = buatSendi(sendi.badan, 0, 0.545, 0.232);
    bola(ikanNilaMasBagas, 0.085, mat.garis, 0, 0, 0).scale.set(1.55, 0.78, 0.28);
    const ekorNilaMasBagas = kotak(ikanNilaMasBagas, 0.075, 0.105, 0.020, mat.garis, -0.145, 0, 0);
    ekorNilaMasBagas.rotation.z = 0.5;
    bola(ikanNilaMasBagas, 0.016, mat.hitam, 0.085, 0.020, 0.020).scale.z = 0.6;
    const siripNilaMasBagas = kotak(ikanNilaMasBagas, 0.09, 0.035, 0.018, mat.lumutTua, -0.01, 0.065, 0);
    siripNilaMasBagas.rotation.z = -0.25;

    // Wadah lumut hidup di pinggang kanan: ember kecil bening
    // kehijauan berisi gumpalan lumut basah bergelembung udara,
    // bertali gantung dan tutup berlubang — umpan nila harus
    // tetap hidup dan segar, bukan racikan kering Mas Arif.
    const wadahLumutMasBagas = buatSendi(sendi.badan, -0.40, -0.02, 0.14);
    wadahLumutMasBagas.rotation.set(0.08, 0.42, 0.10);
    tabung(wadahLumutMasBagas, 0.115, 0.095, 0.20, mat.aksen, 0, -0.10, 0);
    const isiLumutMasBagas = buatSendi(wadahLumutMasBagas, 0, -0.005, 0);
    for (let i = 0; i < 5; i++) {
      const sudut = i * 1.26;
      bola(isiLumutMasBagas, 0.045 - (i % 2) * 0.010, i % 2 ? mat.lumut : mat.lumutTua,
        Math.cos(sudut) * 0.055, 0.005 + (i % 3) * 0.018, Math.sin(sudut) * 0.055)
        .scale.set(1.15, 0.72, 1.15);
    }
    bola(isiLumutMasBagas, 0.055, mat.lumut, 0, 0.035, 0).scale.set(1.2, 0.7, 1.2);
    const tutupWadahLumutMasBagas = tabung(wadahLumutMasBagas, 0.118, 0.118, 0.028, mat.garis, 0, 0.045, 0);
    tutupWadahLumutMasBagas.rotation.z = 0.35; // tutup miring, lumut tetap bernapas
    for (const s of [-1, 1]) {
      const taliWadahLumut = kotak(wadahLumutMasBagas, 0.020, 0.24, 0.014, mat.hitam, s * 0.105, 0.10, 0);
      taliWadahLumut.rotation.z = -s * 0.42;
    }

    // Gunting lumut tergantung karabiner di sisi wadah: dua bilah
    // pendek untuk memotong untaian lumut seukuran kail cabang,
    // gagang cincin oranye mudah diraba tanpa melihat.
    const guntingLumutMasBagas = buatSendi(sendi.badan, -0.42, -0.26, 0.20);
    guntingLumutMasBagas.rotation.set(0.10, 0.45, -0.25);
    bagian(guntingLumutMasBagas, polos(new THREE.TorusGeometry(0.030, 0.008, 8, 18)),
      mat.logam, 0, 0.075, 0); // karabiner gunting
    for (const s of [-1, 1]) {
      const bilahGunting = kotak(guntingLumutMasBagas, 0.022, 0.13, 0.010, mat.logam, s * 0.020, -0.055, 0);
      bilahGunting.rotation.z = s * 0.16;
      const gagangGunting = bagian(guntingLumutMasBagas,
        polos(new THREE.TorusGeometry(0.032, 0.011, 8, 18)), mat.bulu, s * 0.040, 0.035, 0);
      gagangGunting.rotation.y = 0.3;
    }
    bola(guntingLumutMasBagas, 0.014, mat.hitam, 0, -0.005, 0.010).scale.z = 0.7; // baut poros gunting

    // Gulungan senar angka delapan di pinggul kiri: papan busa
    // dua lekuk berisi senar tegeg cadangan berpelampung kecil —
    // tegeg tanpa reel, senar disimpan di gulungan ini.
    const gulunganSenarTegegMasBagas = buatSendi(sendi.badan, 0.40, -0.04, 0.13);
    gulunganSenarTegegMasBagas.rotation.set(0.06, -0.45, 0.08);
    for (const s of [-1, 1]) {
      const lekukGulungan = tabung(gulunganSenarTegegMasBagas, 0.085, 0.085, 0.045, mat.topi, 0, s * 0.085, 0);
      lekukGulungan.rotation.x = Math.PI / 2;
      const lilitanSenar = bagian(gulunganSenarTegegMasBagas,
        polos(new THREE.TorusGeometry(0.068, 0.016, 8, 22)), mat.aksen, 0, s * 0.085, 0.010);
      lilitanSenar.rotation.x = 0.2;
    }
    kotak(gulunganSenarTegegMasBagas, 0.09, 0.10, 0.05, mat.topi, 0, 0, 0); // jembatan gulungan
    tabung(gulunganSenarTegegMasBagas, 0.010, 0.014, 0.16, mat.bulu, 0.055, 0.02, 0.045)
      .rotation.z = -0.3; // pelampung cadangan di gulungan
    bola(gulunganSenarTegegMasBagas, 0.020, mat.merah, 0.080, 0.095, 0.045);

    // Rangkaian kail cabang lumut tergantung di bawah gulungan:
    // senar utama bercabang tiga mata kail kecil berumpan lumut
    // hijau — nila menyambar cabang mana pun yang bergerak.
    const kailCabangLumutMasBagas = buatSendi(sendi.badan, 0.42, -0.28, 0.17);
    kailCabangLumutMasBagas.rotation.set(0.08, -0.45, -0.06);
    kotak(kailCabangLumutMasBagas, 0.014, 0.20, 0.010, mat.aksen, 0, 0.02, 0); // senar utama
    for (let i = 0; i < 3; i++) {
      const cabang = buatSendi(kailCabangLumutMasBagas, 0, -0.02 - i * 0.055, 0.01);
      const senarCabang = kotak(cabang, 0.10, 0.010, 0.008, mat.aksen, (i - 1) * 0.045, -0.02, 0);
      senarCabang.rotation.z = (i - 1) * 0.5;
      const mataKailCabang = bagian(cabang,
        polos(new THREE.TorusGeometry(0.020, 0.006, 8, 16, Math.PI * 1.35)),
        mat.logam, (i - 1) * 0.085, -0.055, 0.01);
      mataKailCabang.rotation.z = -0.7;
      bola(cabang, 0.026, i % 2 ? mat.lumut : mat.lumutTua,
        (i - 1) * 0.085, -0.045, 0.018).scale.set(1.1, 0.8, 0.7); // umpan lumut di kail
    }
    bola(kailCabangLumutMasBagas, 0.022, mat.hitam, 0, -0.20, 0.01); // pemberat timah rangkaian

    // Botol minum selempang di punggung kiri: tegeg dipegang dua
    // tangan lama, minum tanpa meletakkan joran di tikar.
    const botolSelempangMasBagas = buatSendi(sendi.badan, 0.30, 0.18, -0.24);
    botolSelempangMasBagas.rotation.set(-0.1, -0.5, 0.15);
    tabung(botolSelempangMasBagas, 0.075, 0.082, 0.30, mat.sepatu, 0, -0.08, 0);
    tabung(botolSelempangMasBagas, 0.078, 0.078, 0.045, mat.aksen, 0, 0.02, 0);
    tabung(botolSelempangMasBagas, 0.035, 0.045, 0.07, mat.hitam, 0, 0.105, 0);
    const taliBotolMasBagas = kotak(sendi.badan, 0.035, 0.62, 0.018, mat.hitam, 0.10, 0.42, -0.235);
    taliBotolMasBagas.rotation.z = 0.55;

    // Celana digulung asimetris: kaki kanan digulung dua lipatan
    // lebih tinggi karena sering turun mengambil koja, kaki kiri
    // hanya satu lipatan — bukan training Mas Arif, bukan kargo
    // pendek Kang Ujang.
    const gulunganCelanaMasBagas = [
      [sendi.kakiKanan, 2, -0.20],
      [sendi.kakiKiri, 1, -0.30]
    ];
    for (const [kakiBagas, jumlahLipatan, yGulungan] of gulunganCelanaMasBagas) {
      for (let i = 0; i < jumlahLipatan; i++) {
        const lipatan = tabung(kakiBagas.lutut, 0.112, 0.108, 0.055, mat.celana,
          0, yGulungan - i * 0.052, 0);
        lipatan.scale.z = 0.92;
        const lisLipatan = tabung(kakiBagas.lutut, 0.114, 0.114, 0.018, mat.aksen,
          0, yGulungan - i * 0.052 - 0.030, 0);
        lisLipatan.scale.z = 0.92;
      }
    }

    // Sepatu slip-on kanvas toska basah: tanpa tali agar mudah
    // lepas-pasang di tikar, sol karet tipis beralur, bercak
    // lumut di ujung sepatu kanan yang sering kena air danau.
    for (const [kakiBagas, kanan] of [[sendi.kakiKiri, false], [sendi.kakiKanan, true]]) {
      const slipOnMasBagas = buatSendi(kakiBagas.pergelanganKaki, 0, -0.045, 0.045);
      kotak(slipOnMasBagas, 0.22, 0.045, 0.32, mat.putih, 0, -0.045, 0.01); // sol karet slip-on
      bola(slipOnMasBagas, 0.090, mat.sepatu, 0, 0.005, 0.125).scale.set(1.22, 0.68, 1.05);
      kotak(slipOnMasBagas, 0.20, 0.075, 0.16, mat.sepatu, 0, 0.005, -0.045);
      kotak(slipOnMasBagas, 0.13, 0.030, 0.05, mat.aksen, 0, 0.045, 0.045); // karet elastis punggung kaki
      if (kanan) {
        bola(slipOnMasBagas, 0.038, mat.lumut, 0.055, -0.010, 0.185).scale.set(1.1, 0.55, 0.8);
        bola(slipOnMasBagas, 0.026, mat.lumutTua, -0.045, -0.020, 0.195).scale.set(1, 0.5, 0.8);
      }
    }
  }
});
