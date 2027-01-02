// Properti fasilitas: Pembatas Jalan — median pracetak pemisah 2 jalur.
// Identifikasi (queue anti-templating #25): kendaraan dari dua arah tidak
// boleh menyeberang median, ban yang menyentuh kaki median harus diarahkan
// kembali (profil miring Jersey), pengemudi membaca median malam hari dari
// reflektor dua arah, air hujan tidak menggenang di kaki median, segmen
// pracetak diangkat/dipasang per potong, dan tanaman median disiram tanpa
// petugas menyeberang jalan. Blok helper seragam lama (lis chamfer +
// baut seam) dihapus; siluet lahir dari kerja median itu sendiri.
tambahProperti('pembatasJalan', (g, opsi, { kotak, tabung, bola, cincin, kanvas }) => {
  const panjang = opsi.panjang || 6.0;
  const beton = 0xc7ced6;
  const betonGelap = 0x8b95a1;
  const dasar = 0x5b6672;
  const kuning = 0xf2b01e;
  const merah = 0xd43a2f;
  const putih = 0xf4f1e6;
  const baja = 0x9aa5b1;
  const gelap = 0x232a31;
  const tanah = 0x4a3826;
  const lod = (o, j = 130) => { if (o) { o.userData.jarakLOD = j; o.castShadow = false; } return o; };

  // 1. Kaki median lebar + profilJerseyMedian: muka miring dua sisi yang
  //    mengangkat ban perlahan dan mengembalikannya ke lajur, batang tengah
  //    tegak di atasnya menahan kendaraan agar tidak menyeberang.
  kotak(g, 0.66, 0.10, panjang, dasar, 0, 0.05, 0);
  for (const sx of [-1, 1]) {
    const muka = kotak(g, 0.36, 0.09, panjang - 0.55, beton, sx * 0.175, 0.235, 0);
    muka.rotation.z = sx * 0.60;
    // Pita cat kuning di bahu profil: garis baca tepi median dari jauh.
    const pita = kotak(g, 0.10, 0.035, panjang - 0.6, kuning, sx * 0.128, 0.345, 0);
    pita.rotation.z = sx * 0.60;
  }
  kotak(g, 0.30, 0.36, panjang - 0.45, beton, 0, 0.30, 0);

  // 2. sambunganSegmenPracetak: median dicor per potong ~1,5 m; celah
  //    sambungan gelap di kedua muka + pinSambungMedian baja melintang di
  //    celah agar potongan tidak bergeser saat ditabrak.
  const nSeg = Math.max(2, Math.round(panjang / 1.5));
  const langkahSeg = (panjang - 0.45) / nSeg;
  for (let i = 1; i < nSeg; i++) {
    const cz = -(panjang - 0.45) / 2 + langkahSeg * i;
    for (const sx of [-1, 1]) {
      lod(kotak(g, 0.035, 0.34, 0.045, gelap, sx * 0.155, 0.30, cz));
      const pin = tabung(g, 0.026, 0.026, 0.10, 10, baja, sx * 0.17, 0.42, cz);
      pin.rotation.z = Math.PI / 2; lod(pin, 110);
    }
  }

  // 3. lubangAngkatMedian: ceruk + cincin angkat baja di batang tengah,
  //    titik kait crane saat segmen dipasang/diganti.
  for (let i = 0; i < nSeg; i++) {
    const cz = -(panjang - 0.45) / 2 + langkahSeg * (i + 0.5);
    for (const sx of [-1, 1]) {
      lod(kotak(g, 0.03, 0.16, 0.24, gelap, sx * 0.152, 0.36, cz));
      const cincinAngkat = cincin(g, 0.055, 0.014, 8, 14, baja, sx * 0.17, 0.36, cz, Math.PI);
      cincinAngkat.rotation.y = Math.PI / 2;
      cincinAngkat.rotation.x = Math.PI;
      lod(cincinAngkat, 110);
    }
  }

  // 4. mataKucingMedian: reflektor amber berumah gelap menempel di muka
  //    miring menghadap lalu lintas tiap arah, terbaca dari lampu kendaraan
  //    malam hari tanpa listrik.
  const nRef = Math.max(3, Math.round(panjang / 1.2));
  for (let i = 0; i < nRef; i++) {
    const cz = -panjang / 2 + (panjang / nRef) * (i + 0.5);
    for (const sx of [-1, 1]) {
      const rumah = kotak(g, 0.13, 0.035, 0.20, gelap, sx * 0.228, 0.205, cz);
      rumah.rotation.z = sx * 0.60; lod(rumah, 150);
      const mata = kotak(g, 0.09, 0.045, 0.15, 0xffb020, sx * 0.235, 0.212, cz,
        { emissive: 0x8a5200 });
      mata.rotation.z = sx * 0.60; lod(mata, 170);
    }
  }

  // 5. lubangDrainaseMedian: celah buang air di kaki median berjeruji,
  //    air dari badan jalan lewat ke saluran tengah, tidak menggenang
  //    menjadi aquaplaning di lajur cepat.
  for (let i = 0; i < nSeg; i++) {
    const cz = -(panjang - 0.45) / 2 + langkahSeg * (i + 0.5);
    for (const sx of [-1, 1]) {
      lod(kotak(g, 0.04, 0.11, 0.42, gelap, sx * 0.325, 0.075, cz));
      for (const dz of [-0.14, 0, 0.14])
        lod(kotak(g, 0.045, 0.11, 0.035, baja, sx * 0.33, 0.075, cz + dz), 110);
    }
  }

  // 6. hidungChevronMedian: ujung median menurun landai (bukan dinding
  //    tegak yang ditabrak) berstrip chevron merah-putih menghadap
  //    kendaraan yang datang dari tiap ujung.
  for (const sz of [-1, 1]) {
    const hidung = kotak(g, 0.52, 0.09, 0.85, betonGelap, 0, 0.25, sz * (panjang / 2 - 0.28));
    hidung.rotation.x = sz * 0.52;
    for (let k = 0; k < 3; k++) {
      for (const sx of [-1, 1]) {
        const strip = kotak(g, 0.30, 0.03, 0.11, k % 2 ? putih : merah,
          sx * 0.125, 0.335 - k * 0.055, sz * (panjang / 2 - 0.52 + k * 0.17));
        strip.rotation.x = sz * 0.52;
        strip.rotation.y = sx * sz * 0.62;
        lod(strip, 160);
      }
    }
  }

  // 7. delineatorFleksibelMedian di kedua ujung: tiang kuning lentur
  //    berengsel pegas di alas karet — tertabrak menekuk lalu tegak lagi,
  //    pita reflektif putih + tutup amber terbaca malam.
  for (const sz of [-1, 1]) {
    const pz = sz * (panjang / 2 - 0.62);
    tabung(g, 0.11, 0.13, 0.07, 12, gelap, 0, 0.585, pz);
    tabung(g, 0.045, 0.055, 0.10, 10, baja, 0, 0.65, pz);
    tabung(g, 0.038, 0.048, 0.42, 10, kuning, 0, 0.89, pz);
    lod(tabung(g, 0.046, 0.046, 0.10, 10, putih, 0, 1.00, pz,
      { emissive: 0x555044 }), 160);
    lod(bola(g, 0.05, 10, 8, 0xffb020, 0, 1.13, pz, { emissive: 0x8a5200 }), 160);
  }

  // 8. bakTanamanMedian di puncak batang: bibir bak beton, tanah, semak
  //    berlapis dua nada hijau + bunga kecil, dan selangIrigasiMedian
  //    tetes memanjang dengan emitter di tiap rumpun + kotak katup di
  //    ujung — disiram dari jaringan, petugas tidak menyeberang jalan.
  for (const sx of [-1, 1])
    kotak(g, 0.07, 0.10, panjang - 0.55, betonGelap, sx * 0.175, 0.50, 0);
  for (const sz of [-1, 1])
    kotak(g, 0.42, 0.10, 0.07, betonGelap, 0, 0.50, sz * (panjang / 2 - 0.31));
  kotak(g, 0.30, 0.05, panjang - 0.62, tanah, 0, 0.505, 0);
  const selang = tabung(g, 0.018, 0.018, panjang - 0.8, 8, gelap, 0.09, 0.545, 0);
  selang.rotation.x = Math.PI / 2; lod(selang, 110);
  lod(kotak(g, 0.16, 0.14, 0.22, 0x2e6b46, 0.09, 0.56, -(panjang / 2 - 0.55)), 120);
  const nRumpun = Math.max(3, Math.round(panjang / 1.1));
  const warnaBunga = [0xe85d75, 0xf2b01e, 0xf4f1e6, 0xb678d8];
  for (let i = 0; i < nRumpun; i++) {
    const cz = -(panjang - 1.1) / 2 + ((panjang - 1.1) / Math.max(1, nRumpun - 1)) * i;
    const semak = bola(g, 0.21, 12, 9, i % 2 ? 0x2f855a : 0x35965f, -0.02, 0.66, cz);
    semak.scale.set(1.15, 0.78, 1.3);
    const pucuk = bola(g, 0.13, 10, 8, 0x46b06e, 0.05, 0.78, cz + 0.08);
    pucuk.scale.set(1.1, 0.75, 1.2); lod(pucuk, 150);
    for (let b = 0; b < 4; b++) {
      const sudut = b * 1.7 + i;
      lod(bola(g, 0.032, 8, 6, warnaBunga[(i + b) % 4],
        -0.02 + Math.cos(sudut) * 0.17, 0.74 + (b % 2) * 0.05,
        cz + Math.sin(sudut) * 0.22), 110);
    }
    lod(tabung(g, 0.012, 0.012, 0.07, 6, gelap, 0.09, 0.52, cz), 100);
  }

  // 9. nomorSegmenMedian: pelat identitas segmen di batang tengah dua
  //    sisi agar petugas pemeliharaan melaporkan potongan yang rusak.
  for (const sx of [-1, 1]) {
    const pelat = kanvas(g, 0.34, 0.16, '#f4f1e6', (ctx, w, h) => {
      ctx.fillStyle = '#1e4d8f'; ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('MEDIAN', w / 2, 26);
      ctx.fillStyle = '#1c2733'; ctx.font = 'bold 52px sans-serif';
      ctx.fillText('07', w / 2, h - 34);
    }, sx * 0.158, 0.30, 0, [170, 80]);
    pelat.rotation.y = sx * Math.PI / 2;
    lod(pelat, 140);
  }
}, { tipe: 'fasilitas' });
