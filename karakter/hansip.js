// Karakter Hansip: petugas Linmas Pos Ronda. Versi bersih toon:
// hanya penanda yang dibutuhkan — seragam hijau, topi dinas,
// satu pita pantul, peluit, dan kentongan bambu di pinggul.
// Detail kecil yang tidak terbaca (buku, kartu, HT, borgol,
// kunci, sarung bahu, patch, jam, saku kargo) dihapus agar
// karakter tidak rame.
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
    jaket: 0x5f7f45,
    celana: 0x3f552f,
    topi: 0x4c6636,
    garis: 0xfacc15,
    aksen: 0xfacc15,
    sepatu: 0x20241f,
    emas: 0xd9a441,
    hitam: 0x1c1c22,
    putih: 0xffffff,
    perak: 0xd7dde6,
    bambu: 0xc9a86a,
    hijauTua: 0x2f4a24
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Panel seragam rata menutup ritsleting jaket bawaan.
    const panelSeragamHansip = kotak(sendi.badan, 0.44, 0.66, 0.03, mat.jaket, 0, 0.33, 0.212);
    panelSeragamHansip.rotation.x = -0.04;
    kotak(sendi.badan, 0.05, 0.58, 0.018, mat.hijauTua, 0, 0.34, 0.232);
    for (const ky of [0.52, 0.38, 0.24])
      bola(sendi.badan, 0.017, mat.emas, 0, ky, 0.242).scale.z = 0.55;
    // Satu lencana kecil di dada kiri.
    const lencanaLinmasHansip = kotak(sendi.badan, 0.09, 0.11, 0.02, mat.emas, 0.15, 0.55, 0.235);
    lencanaLinmasHansip.rotation.y = 0.35;
    // Satu pita pantul di pinggang untuk patroli malam.
    const pitaPantulRondaHansip = bagian(sendi.badan,
      polos(new THREE.TorusGeometry(0.325, 0.022, 10, 36)), mat.perak, 0, 0.13, 0);
    pitaPantulRondaHansip.rotation.x = Math.PI / 2;
    pitaPantulRondaHansip.scale.set(1, 0.70, 1);
    // Peluit sederhana tergantung di dada.
    const peluitRondaHansip = buatSendi(sendi.badan, 0, 0.42, 0.255);
    const badanPeluitHansip = tabung(peluitRondaHansip, 0.028, 0.032, 0.09, mat.perak, 0, 0, 0);
    badanPeluitHansip.rotation.z = Math.PI / 2;
    kotak(peluitRondaHansip, 0.05, 0.02, 0.034, mat.perak, 0.065, 0.012, 0);
    // Kentongan bambu di pinggul kiri: penanda ronda kampung.
    const kentonganHansip = buatSendi(sendi.pinggul, 0.34, -0.16, 0.02);
    kentonganHansip.rotation.z = 0.12;
    tabung(kentonganHansip, 0.045, 0.05, 0.46, mat.bambu, 0, 0, 0);
    kotak(kentonganHansip, 0.024, 0.28, 0.02, mat.hitam, 0, -0.02, 0.045);
    // Batang bot sederhana.
    for (const kakiHansip of [sendi.kakiKiri, sendi.kakiKanan]) {
      const batangBotHansip = tabung(kakiHansip.lutut, 0.11, 0.10, 0.34, mat.sepatu, 0, -0.20, 0);
      batangBotHansip.scale.z = 0.92;
    }
  }
});
