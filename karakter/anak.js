// Karakter Anak: anak perempuan bermain di taman (Anak Bermain 1/2 di
// taman_bermain, Anak Ceria di ai.js) — bukan murid berseragam dan
// bukan pengunjung pantai. Siluet lahir dari kegiatan bermainnya:
// kaos gambar layangan, celana pendek, jepit pita kupu-kupu satu sisi,
// ransel kecil berbotol minum + gantungan kelinci, gelang manik,
// plester lutut bekas jatuh saat main, kaus kaki belang.
tambahTokoh({
  nama: 'Anak',
  berkas: 'karakter/anak.js',
  kategori: 'warga',
  lokasi: 'Taman Bermain',
  mulut: 'senyum',
  alis: 0.008,
  rambut: 'bob',
  tinggi: 0.68,
  kepalaBesar: 1.15,
  aksesori: ['celanaPendekKasual'],
  warna: {
    kulit: 0xe3ae82,
    rambut: 0x3a2418,
    jaket: 0xf08a24,   // kaos oranye
    aksen: 0xfff3d6,   // panel kaos krem
    garis: 0xffd23f,   // kuning layangan/kaus kaki
    celana: 0x2e6f8e,  // celana pendek denim
    ransel: 0x7256b3,  // ransel ungu
    topi: 0xec4899,    // pita jepit merah muda
    sepatu: 0xe11d63,
    merah: 0xdc2626
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Jepit pita kupu-kupu hanya sisi kiri kepala (asimetris, khas anak
    // yang menjepit rambutnya sendiri), menempel di atas bob.
    const jepitPitaKupuAnak = buatSendi(sendi.kepala, 0.30, 0.24, 0.10);
    jepitPitaKupuAnak.rotation.set(-0.25, 0.35, -0.30);
    for (const s of [-1, 1]) {
      const sayapPita = bola(jepitPitaKupuAnak, 0.075, mat.topi, s * 0.075, 0.01, 0);
      sayapPita.scale.set(1.25, 0.72, 0.42);
      sayapPita.rotation.z = s * 0.45;
      const ekorPita = kotak(jepitPitaKupuAnak, 0.045, 0.11, 0.018, mat.topi, s * 0.045, -0.085, -0.01);
      ekorPita.rotation.z = s * 0.28;
    }
    bola(jepitPitaKupuAnak, 0.038, mat.garis, 0, 0, 0.015).scale.set(0.8, 1.15, 0.7);

    // Panel kaos krem bergambar layangan kuning berekor pita — mainan
    // favoritnya, bukan logo generik. Menutup ritsleting jaket bawaan
    // agar terbaca kaos, bukan jaket dewasa diperkecil.
    kotak(sendi.badan, 0.38, 0.46, 0.03, mat.aksen, 0, 0.35, 0.215);
    const gambarLayanganKaosAnak = kotak(sendi.badan, 0.21, 0.21, 0.022, mat.garis, -0.03, 0.45, 0.238);
    gambarLayanganKaosAnak.rotation.z = Math.PI / 4;
    kotak(sendi.badan, 0.028, 0.26, 0.024, mat.merah, -0.03, 0.45, 0.242);
    kotak(sendi.badan, 0.26, 0.028, 0.024, mat.merah, -0.03, 0.45, 0.242);
    // Ekor layangan melengkung turun ke kanan bawah panel kaos.
    const ekorLayanganAnak = [[0.035, 0.295, -0.5], [0.095, 0.245, 0.35], [0.145, 0.195, -0.45]];
    for (const [ex, ey, rz] of ekorLayanganAnak) {
      const pitaEkor = kotak(sendi.badan, 0.075, 0.032, 0.02, mat.topi, ex, ey, 0.238);
      pitaEkor.rotation.z = rz;
    }

    // Botol minum di kantong samping kanan ransel: bekal main di taman,
    // tutup + sedotan tekuk terlihat dari samping/belakang.
    const botolMinumRanselAnak = tabung(sendi.badan, 0.055, 0.06, 0.24, mat.garis, 0.295, 0.34, -0.32);
    tabung(sendi.badan, 0.038, 0.045, 0.055, mat.merah, 0.295, 0.485, -0.32);
    const sedotanBotolAnak = tabung(sendi.badan, 0.013, 0.013, 0.11, mat.aksen, 0.315, 0.545, -0.32);
    sedotanBotolAnak.rotation.z = -0.5;
    kotak(sendi.badan, 0.05, 0.13, 0.17, mat.ransel, 0.265, 0.27, -0.32); // kantong jaring penahan botol

    // Gantungan kelinci plush di resleting kiri ransel: badan, kepala,
    // dua telinga panjang, tergantung pada ring logam.
    const gantunganKelinciAnak = buatSendi(sendi.badan, -0.275, 0.30, -0.40);
    bagian(gantunganKelinciAnak, polos(new THREE.TorusGeometry(0.032, 0.008, 8, 18)), mat.emas, 0, 0.10, 0);
    bola(gantunganKelinciAnak, 0.052, mat.aksen, 0, -0.015, 0).scale.set(0.9, 1.1, 0.75);
    bola(gantunganKelinciAnak, 0.042, mat.aksen, 0, 0.065, 0.008);
    for (const s of [-1, 1]) {
      const telingaKelinci = bola(gantunganKelinciAnak, 0.026, mat.aksen, s * 0.028, 0.145, 0);
      telingaKelinci.scale.set(0.62, 1.9, 0.45);
      telingaKelinci.rotation.z = -s * 0.22;
      bola(gantunganKelinciAnak, 0.009, mat.hitam, s * 0.016, 0.072, 0.045);
    }
    bola(gantunganKelinciAnak, 0.011, mat.topi, 0, 0.052, 0.05);

    // Gelang manik warna-warni di pergelangan tangan kiri, dirangkai
    // sendiri: manik bergantian merah/kuning/merah muda mengelilingi
    // lengan bawah dekat manset.
    const gelangManikAnak = buatSendi(sendi.lenganKiri.siku, 0, -0.295, 0);
    const warnaManik = [mat.merah, mat.garis, mat.topi, mat.aksen];
    for (let i = 0; i < 10; i++) {
      const sudut = (i / 10) * Math.PI * 2;
      bola(gelangManikAnak, 0.023, warnaManik[i % warnaManik.length],
        Math.cos(sudut) * 0.082, 0, Math.sin(sudut) * 0.082);
    }

    // Plester di lutut kanan bekas jatuh saat bermain, miring tidak
    // rapi seperti ditempel sendiri; bantalan tengah lebih terang.
    const plesterLututAnak = kotak(sendi.kakiKanan.lutut, 0.135, 0.052, 0.02, mat.aksen, 0.01, -0.03, 0.105);
    plesterLututAnak.rotation.z = 0.32;
    const bantalanPlesterAnak = kotak(sendi.kakiKanan.lutut, 0.055, 0.04, 0.024, mat.putih, 0.01, -0.03, 0.108);
    bantalanPlesterAnak.rotation.z = 0.32;

    // Saku tempel celana pendek kanan + kaus kaki belang kuning-merah
    // dan strap velcro sepatu (anak belum lancar mengikat tali sepatu).
    kotak(sendi.kakiKanan.paha, 0.105, 0.095, 0.022, mat.celana, 0.045, -0.17, 0.132);
    kotak(sendi.kakiKanan.paha, 0.105, 0.028, 0.026, mat.garis, 0.045, -0.128, 0.134);
    for (const kakiAnak of [sendi.kakiKiri, sendi.kakiKanan]) {
      const kausKakiBelangAnak = tabung(kakiAnak.lutut, 0.096, 0.092, 0.10, mat.aksen, 0, -0.345, 0);
      tabung(kakiAnak.lutut, 0.099, 0.099, 0.028, mat.garis, 0, -0.312, 0);
      tabung(kakiAnak.lutut, 0.098, 0.098, 0.024, mat.merah, 0, -0.342, 0);
      kotak(kakiAnak.pergelanganKaki, 0.215, 0.038, 0.10, mat.garis, 0, 0.038, 0.045);
    }
  }
});
