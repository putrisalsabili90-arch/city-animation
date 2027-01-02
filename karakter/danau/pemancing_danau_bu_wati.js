// Karakter Pemancing Danau: Bu Wati — ibu-ibu pemancing tepi danau,
// duduk bersila di tikar bawah payung magenta sambil memegang joran
// (spot sudut 138° di danau_pemancingan, koja tercelup di sisinya).
// Bukan Mbak Nisa (kuncir, toska) dan bukan pemancing pria bertopi/
// caping: siluet lahir dari kebiasaan ibu yang mancing lama — cepol
// ditusuk konde melati, kacamata bertali manik agar tidak jatuh ke
// danau, blus batik kawung berkancing kebaya, kain jarik menutup
// pangkuan saat bersila, tas anyaman pandan berisi bekal bungkus
// daun pisang + termos kecil, wadah umpan cacing di pinggang,
// gelang emas, dan sandal jepit.
tambahTokoh({
  nama: 'Bu Wati (Pemancing)',
  namaPanggilan: 'Bu Wati',
  berkas: 'karakter/danau/pemancing_danau_bu_wati.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  mulut: 'senyum',
  rambut: 'cepol',
  ransel: false,
  lambai: false,
  tinggi: 0.94,
  aksesori: ['kacamata'],
  warna: {
    kulit: 0xdfa980,
    jaket: 0xdb2777,   // blus magenta, senada payung + jorannya
    aksen: 0xfdf0dc,   // panel batik krem
    garis: 0xf59e0b,   // kunyit motif kawung + tali tas
    celana: 0x334155,
    rambut: 0x2a1d16,
    sepatu: 0x831843,  // sandal jepit magenta tua
    emas: 0xd9a441,
    cokelat: 0x7c4a21, // sogan batik + anyaman pandan gelap
    pandan: 0xd9b36c,  // anyaman pandan terang
    daun: 0x2e7d32     // bungkus daun pisang bekal
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Tusuk konde emas menembus cepol miring, kepala bunga di ujung
    // kanan dan untaian kuncup melati menjuntai di sisi cepol —
    // penanda ibu bercepol, bukan jepit anak atau kuncir Mbak Nisa.
    const tusukKondeMelatiBuWati = buatSendi(sendi.kepala, 0, 0.40, -0.10);
    const batangKondeBuWati = tabung(tusukKondeMelatiBuWati, 0.012, 0.016, 0.46, mat.emas, 0, 0, 0);
    batangKondeBuWati.rotation.z = Math.PI / 2 - 0.18;
    bola(tusukKondeMelatiBuWati, 0.038, mat.emas, 0.235, 0.042, 0);
    for (let i = 0; i < 5; i++) {
      const kelopakKonde = bola(tusukKondeMelatiBuWati, 0.026, mat.aksen,
        0.235 + Math.cos(i / 5 * Math.PI * 2) * 0.045,
        0.042 + Math.sin(i / 5 * Math.PI * 2) * 0.045, 0.012);
      kelopakKonde.scale.set(1, 1, 0.45);
    }
    for (let i = 0; i < 4; i++) {
      bola(tusukKondeMelatiBuWati, 0.020 - i * 0.002, mat.aksen,
        -0.20 - i * 0.018, -0.05 - i * 0.052, 0.01).scale.set(0.8, 1.25, 0.8);
    }

    // Tali kacamata manik-manik dari kedua tangkai turun melengkung
    // ke dada: kacamata tidak akan jatuh ke danau saat menunduk
    // memasang umpan atau melepas ikan dari kail.
    const taliKacamataManikBuWati = buatSendi(sendi.kepala, 0, 0, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        bola(taliKacamataManikBuWati, 0.016, i % 2 ? mat.garis : mat.jaket,
          s * (0.30 - t * 0.13), -0.02 - t * 0.52, 0.10 + t * 0.13);
      }
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      bola(taliKacamataManikBuWati, 0.016, i % 2 ? mat.jaket : mat.garis,
        -0.17 + t * 0.34, -0.54 - Math.sin(t * Math.PI) * 0.05, 0.235);
    }

    // Panel blus batik kawung krem menutup ritsleting jaket bawaan:
    // motif empat elips bersilangan sogan-magenta berulang, kerah
    // kebaya V berlis kunyit, dan deret kancing emas di tengah.
    kotak(sendi.badan, 0.40, 0.52, 0.03, mat.aksen, 0, 0.34, 0.212);
    const panelBatikKawungBuWati = buatSendi(sendi.badan, 0, 0, 0.232);
    for (const [kx, ky] of [[-0.115, 0.47], [0.115, 0.47], [-0.115, 0.24], [0.115, 0.24]]) {
      for (let i = 0; i < 4; i++) {
        const sudut = i * Math.PI / 2 + Math.PI / 4;
        const elipsKawung = bola(panelBatikKawungBuWati, 0.045,
          i % 2 ? mat.cokelat : mat.jaket,
          kx + Math.cos(sudut) * 0.045, ky + Math.sin(sudut) * 0.045, 0);
        elipsKawung.scale.set(1.35, 0.72, 0.30);
        elipsKawung.rotation.z = sudut;
      }
      bola(panelBatikKawungBuWati, 0.016, mat.garis, kx, ky, 0.004).scale.z = 0.4;
    }
    for (const s of [-1, 1]) {
      const kerahKebayaBuWati = kotak(sendi.badan, 0.045, 0.30, 0.026, mat.garis, s * 0.085, 0.56, 0.222);
      kerahKebayaBuWati.rotation.z = s * 0.42;
    }
    for (let i = 0; i < 4; i++) {
      bola(sendi.badan, 0.018, mat.emas, 0, 0.47 - i * 0.115, 0.238).scale.z = 0.55;
    }

    // Stagen ikat pinggang sogan + kain jarik batik menutup pangkuan
    // kedua paha saat duduk bersila di tikar: panel jarik berstrip
    // parang diagonal kunyit di atas celana, bukan rok generik.
    const stagenPinggangBuWati = tabung(sendi.badan, 0.305, 0.315, 0.10, mat.cokelat, 0, 0.045, 0);
    stagenPinggangBuWati.scale.z = 0.72;
    for (const kakiBuWati of [sendi.kakiKiri, sendi.kakiKanan]) {
      const kainJarikPangkuanBuWati = kotak(kakiBuWati.paha, 0.255, 0.38, 0.028, mat.cokelat, 0, -0.21, 0.128);
      kainJarikPangkuanBuWati.rotation.x = 0.06;
      for (let i = 0; i < 3; i++) {
        const stripParangBuWati = kotak(kakiBuWati.paha, 0.20, 0.030, 0.032, mat.garis,
          0, -0.11 - i * 0.11, 0.132);
        stripParangBuWati.rotation.z = 0.38;
      }
      kotak(kakiBuWati.paha, 0.255, 0.035, 0.032, mat.jaket, 0, -0.385, 0.130); // tepi bawah jarik
    }

    // Tas anyaman pandan di pinggul kiri berisi bekal: anyaman
    // berselang terang-gelap, tutup flap berkancing kayu, bungkus
    // daun pisang dan leher termos kecil menyembul dari mulut tas.
    const tasAnyamanBekalBuWati = buatSendi(sendi.badan, 0.365, -0.03, 0.06);
    tasAnyamanBekalBuWati.rotation.set(0.05, 0.42, -0.06);
    kotak(tasAnyamanBekalBuWati, 0.24, 0.27, 0.11, mat.pandan, 0, -0.10, 0);
    for (let i = 0; i < 4; i++) {
      kotak(tasAnyamanBekalBuWati, 0.245, 0.032, 0.115, mat.cokelat, 0, -0.20 + i * 0.068, 0);
    }
    for (let i = 0; i < 3; i++) {
      kotak(tasAnyamanBekalBuWati, 0.036, 0.27, 0.115, mat.cokelat, -0.075 + i * 0.075, -0.10, 0);
    }
    const flapTasBuWati = kotak(tasAnyamanBekalBuWati, 0.25, 0.11, 0.12, mat.pandan, 0, 0.045, 0.004);
    flapTasBuWati.rotation.x = -0.10;
    bola(tasAnyamanBekalBuWati, 0.026, mat.cokelat, 0, -0.005, 0.068).scale.z = 0.55; // kancing kayu
    const bungkusDaunBekalBuWati = bagian(tasAnyamanBekalBuWati,
      polos(new THREE.ConeGeometry(0.065, 0.14, 10)), mat.daun, -0.06, 0.13, -0.01);
    bungkusDaunBekalBuWati.rotation.z = 0.22;
    tabung(tasAnyamanBekalBuWati, 0.038, 0.042, 0.13, mat.jaket, 0.065, 0.12, -0.01); // termos kecil
    tabung(tasAnyamanBekalBuWati, 0.030, 0.034, 0.035, mat.aksen, 0.065, 0.20, -0.01); // tutup gelas termos
    // Tali selempang tas menyilang dada dari bahu kanan ke pinggul kiri.
    const taliSelempangTasBuWati = kotak(sendi.badan, 0.045, 0.78, 0.02, mat.cokelat, 0.10, 0.33, 0.235);
    taliSelempangTasBuWati.rotation.z = 0.62;

    // Wadah umpan cacing di pinggang kanan: tabung tanah liat
    // bertutup berlubang udara, tergantung tali pendek di stagen —
    // selalu terjangkau tangan yang memasang umpan ke kail.
    const wadahUmpanCacingBuWati = buatSendi(sendi.badan, -0.345, 0.02, 0.10);
    wadahUmpanCacingBuWati.rotation.y = -0.4;
    tabung(wadahUmpanCacingBuWati, 0.062, 0.052, 0.11, mat.cokelat, 0, -0.09, 0);
    tabung(wadahUmpanCacingBuWati, 0.068, 0.068, 0.028, mat.pandan, 0, -0.028, 0); // tutup anyaman
    for (let i = 0; i < 3; i++) {
      bola(wadahUmpanCacingBuWati, 0.009, mat.hitam, -0.03 + i * 0.03, -0.012, 0.012).scale.y = 0.5;
    }
    const taliWadahUmpanBuWati = tabung(wadahUmpanCacingBuWati, 0.009, 0.009, 0.10, mat.garis, 0, 0.03, 0);
    taliWadahUmpanBuWati.rotation.z = 0.15;

    // Gelang emas di pergelangan kanan (tangan pemegang joran) dan
    // cincin emas di jari manis kiri.
    const gelangEmasBuWati = bagian(sendi.lenganKanan.siku,
      polos(new THREE.TorusGeometry(0.088, 0.017, 10, 24)), mat.emas, 0, -0.30, 0);
    gelangEmasBuWati.rotation.x = Math.PI / 2;
    const cincinEmasBuWati = bagian(sendi.lenganKiri.siku,
      polos(new THREE.TorusGeometry(0.030, 0.010, 8, 18)), mat.emas, 0.035, -0.415, 0.02);
    cincinEmasBuWati.rotation.x = Math.PI / 2 - 0.3;

    // Sandal jepit magenta tua: tali Y di atas punggung kaki,
    // alas kaki ibu di tikar — bukan sepatu tertutup pemancing pria.
    for (const kakiBuWati of [sendi.kakiKiri, sendi.kakiKanan]) {
      const sandalJepitBuWati = buatSendi(kakiBuWati.pergelanganKaki, 0, 0.045, 0.05);
      for (const s of [-1, 1]) {
        const taliSandalBuWati = kotak(sandalJepitBuWati, 0.035, 0.022, 0.16, mat.sepatu, s * 0.045, 0, 0);
        taliSandalBuWati.rotation.y = -s * 0.48;
      }
      bola(sandalJepitBuWati, 0.024, mat.garis, 0, 0.008, 0.075).scale.set(1, 0.6, 1);
    }
  }
});
