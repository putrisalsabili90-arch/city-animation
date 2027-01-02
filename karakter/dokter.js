// Karakter Dokter: dokter IGD Rumah Sakit. Versi bersih toon:
// hanya penanda yang dibutuhkan — jas putih terbuka di atas
// scrub teal, palang merah kecil, dan stetoskop melingkar
// leher. Isi saku, kartu ID, sanitizer, folder, jam, masker
// gantung, dan detail kecil lain dihapus agar tidak rame.
tambahTokoh({
  nama: 'Dokter',
  berkas: 'karakter/dokter.js',
  kategori: 'layanan',
  lokasi: 'Rumah Sakit',
  mulut: 'senyum',
  alis: 0.01,
  rambut: 'bob',
  ransel: false,
  tinggi: 0.98,
  aksesori: ['jasPanjang', 'kacamata'],
  warna: {
    kulit: 0xe0a97c,
    rambut: 0x2b1d16,
    jaket: 0xf4f6f7,
    celana: 0x2f4a63,
    garis: 0x7fb3c8,
    scrub: 0x1f7a8c,
    sepatu: 0x146b73,
    perak: 0xcbd5e1,
    merah: 0xc62f2f,
    hitam: 0x1c1c22
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Scrub teal terlihat di celah jas putih, leher V di atasnya.
    const panelScrubDokter = kotak(sendi.badan, 0.25, 0.44, 0.03, mat.scrub, 0, 0.40, 0.216);
    panelScrubDokter.rotation.x = -0.05;
    const leherVDokter = kotak(sendi.badan, 0.11, 0.11, 0.02, mat.kulit, 0, 0.635, 0.224);
    leherVDokter.rotation.z = Math.PI / 4;
    for (const s of [-1, 1]) {
      const lapelJasDokter = kotak(sendi.badan, 0.085, 0.42, 0.035, mat.jaket, s * 0.155, 0.46, 0.226);
      lapelJasDokter.rotation.z = s * 0.26;
    }
    // Palang merah kecil di dada kiri jas.
    const bordirNamaDokter = buatSendi(sendi.badan, 0.19, 0.56, 0.235);
    bordirNamaDokter.rotation.y = 0.42;
    kotak(bordirNamaDokter, 0.07, 0.02, 0.012, mat.merah, 0, 0, 0);
    kotak(bordirNamaDokter, 0.02, 0.07, 0.012, mat.merah, 0, 0, 0);
    // Satu saku jas kosong di bawah kanan.
    const sakuJasDokter = kotak(sendi.badan, 0.16, 0.18, 0.03, mat.jaket, -0.20, -0.14, 0.205);
    sakuJasDokter.rotation.y = -0.52;
    // Stetoskop sederhana: pipa U di dada + diafragma bulat.
    const stetoskopDokter = buatSendi(sendi.badan, 0, 0, 0);
    bagian(stetoskopDokter, polos(new THREE.TorusGeometry(0.155, 0.021, 10, 28, Math.PI)),
      mat.scrub, 0, 0.665, 0.205).rotation.z = Math.PI;
    for (const s of [-1, 1]) {
      const pipaLogamStetoskop = tabung(stetoskopDokter, 0.011, 0.011, 0.18, mat.perak, s * 0.17, 0.73, 0.17);
      pipaLogamStetoskop.rotation.z = -s * 0.28;
      bola(stetoskopDokter, 0.02, mat.hitam, s * 0.20, 0.81, 0.15);
    }
    const pipaDiafragmaDokter = tabung(stetoskopDokter, 0.018, 0.018, 0.22, mat.scrub, 0.06, 0.42, 0.248);
    pipaDiafragmaDokter.rotation.z = 0.52;
    const diafragmaStetoskopDokter = tabung(stetoskopDokter, 0.066, 0.066, 0.032, mat.perak, 0.14, 0.33, 0.252);
    diafragmaStetoskopDokter.rotation.x = Math.PI / 2;
    const membranDiafragmaDokter = tabung(stetoskopDokter, 0.047, 0.047, 0.012, mat.garis, 0.14, 0.33, 0.272);
    membranDiafragmaDokter.rotation.x = Math.PI / 2;
    // Clog medis: satu strap melintang tiap kaki.
    for (const kakiDokter of [sendi.kakiKiri, sendi.kakiKanan]) {
      const clogDokter = kotak(kakiDokter.pergelanganKaki, 0.205, 0.038, 0.075, mat.sepatu, 0, 0.038, -0.015);
      clogDokter.rotation.x = 0.05;
    }
  }
});
