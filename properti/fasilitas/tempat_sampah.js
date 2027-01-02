// Properti fasilitas: Tempat Sampah Pilah — tong ganda organik/anorganik.
// Identifikasi (queue anti-templating #27): warga harus memilah SEBELUM
// membuang, jadi nama, warna, piktogram, dan bentuk lubang tiap tong harus
// menunjuk jenis sampah yang sama (tidak bertolak belakang); hujan tidak
// boleh masuk dan menggenang jadi air lindi; hewan tidak boleh mengacak
// isi; petugas kebersihan harus bisa mengosongkan tong tanpa mengangkat
// beban penuh setinggi dada. Blok helper seragam lama (panel depan
// ber-baut + rusuk samping + lis rim) dihapus; siluet lahir dari kerja
// memilah dan mengosongkan itu sendiri.
tambahProperti('tempatSampah', (g, opsi, { kotak, tabung, bola, cincin, kanvas }) => {
  const rangka = 0x334155;
  const baja = 0x94a3b8;
  const gelap = 0x14181d;
  const lod = (o, j = 110) => { if (o) { o.userData.jarakLOD = j; o.castShadow = false; } return o; };

  // 1. rangkaGantungTong: dua tiang baja + palang atas; tong digantung
  //    pada poros di sisi badannya sehingga petugas memiringkan tong ke
  //    depan untuk menuang isi ke gerobak, bukan mengangkatnya. Kaki
  //    tiang berpelat angkur dibaut ke paving agar tong tidak digeser
  //    atau roboh tersenggol.
  for (const sx of [-0.54, 0.54]) {
    tabung(g, 0.030, 0.034, 1.02, 12, rangka, sx, 0.51, -0.05);
    kotak(g, 0.16, 0.035, 0.30, rangka, sx, 0.018, -0.02);
    for (const az of [-0.12, 0.08]) {
      const angkur = tabung(g, 0.016, 0.016, 0.025, 6, baja, sx, 0.045, az);
      lod(angkur, 90);
    }
    lod(bola(g, 0.036, 10, 6, rangka, sx, 1.03, -0.05), 100);
  }
  const palang = tabung(g, 0.026, 0.026, 1.14, 12, rangka, 0, 0.98, -0.05);
  palang.rotation.z = Math.PI / 2;
  // Palang bawah belakang menahan tong tidak berayun bebas tertiup angin.
  const palangBawah = tabung(g, 0.020, 0.020, 1.08, 10, rangka, 0, 0.30, -0.21);
  palangBawah.rotation.z = Math.PI / 2;

  // Papan petunjuk pilah di palang atas: warga membaca aturan main
  // sebelum sampai di depan tong.
  const gambarPetunjuk = (ctx, cw, ch) => {
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, cw / 2, ch);
    ctx.fillStyle = '#a16207'; ctx.fillRect(cw / 2, 0, cw / 2, ch);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('ORGANIK', cw / 4, ch / 2);
    ctx.fillText('ANORGANIK', cw * 3 / 4, ch / 2);
  };
  kotak(g, 0.78, 0.15, 0.025, rangka, 0, 1.10, -0.05);
  kanvas(g, 0.74, 0.12, '#14532d', gambarPetunjuk, 0, 1.10, -0.035, [512, 80]);

  // Dua tong: kiri ORGANIK hijau (sisa makanan/daun), kanan ANORGANIK
  // kuning (botol/kaleng/plastik). Warna, label, piktogram, dan bentuk
  // lubang semuanya menunjuk jenis yang sama.
  const daftarTong = [
    { tx: -0.27, warna: 0x16a34a, warnaTua: 0x14532d, nama: 'ORGANIK', organik: true },
    { tx: 0.27, warna: 0xeab308, warnaTua: 0xa16207, nama: 'ANORGANIK', organik: false },
  ];
  for (const tong of daftarTong) {
    const { tx, warna, warnaTua, nama, organik } = tong;

    // Badan tong tirus ke bawah: isi turun sendiri saat dimiringkan,
    // tidak menyangkut di dinding tegak.
    const badan = tabung(g, 0.228, 0.190, 0.62, 4, warna, tx, 0.52, 0);
    badan.rotation.y = Math.PI / 4;
    badan.scale.set(1.18, 1, 1.05);
    // kantongLinerTong: kantong plastik hitam melipat keluar melewati
    // bibir tong — petugas tinggal mengikat dan mengangkat kantongnya.
    const liner = tabung(g, 0.240, 0.222, 0.09, 4, gelap, tx, 0.845, 0);
    liner.rotation.y = Math.PI / 4;
    liner.scale.set(1.18, 1, 1.05);
    // Bibir penguat keliling mulut tong menahan liner tidak robek.
    const bibir = tabung(g, 0.248, 0.248, 0.035, 4, warnaTua, tx, 0.895, 0);
    bibir.rotation.y = Math.PI / 4;
    bibir.scale.set(1.18, 1, 1.05);

    // porosMiringTong: pin poros di kedua sisi badan setinggi palang
    // rangka + tuasPengunciTong di sisi luar — petugas menarik tuas,
    // tong miring menuang, lalu terkunci tegak lagi.
    for (const sx of [-1, 1]) {
      const pin = tabung(g, 0.022, 0.022, 0.12, 10, baja, tx + sx * 0.23, 0.80, -0.05);
      pin.rotation.z = Math.PI / 2;
      lod(pin, 100);
    }
    const tuas = tabung(g, 0.014, 0.014, 0.20, 8, baja, tx + (organik ? -0.27 : 0.27), 0.72, -0.05);
    tuas.rotation.z = organik ? 0.5 : -0.5;
    lod(tuas, 100);
    lod(bola(g, 0.028, 10, 6, 0xdc2626, tx + (organik ? -0.318 : 0.318), 0.632, -0.05), 100);

    // tudungHujanTong: tudung miring di atas mulut tong menahan hujan
    // masuk (air hujan + sampah organik = lindi berbau) sambil tetap
    // membuka celah buang di depan setinggi tangan warga.
    const tudung = kotak(g, 0.50, 0.030, 0.42, warnaTua, tx, 1.015, -0.02);
    tudung.rotation.x = 0.22;
    for (const sx of [-1, 1]) {
      const penyangga = kotak(g, 0.025, 0.13, 0.025, rangka, tx + sx * 0.22, 0.95, -0.17);
      lod(penyangga, 100);
    }
    // flapAntiHewanTong: flap ayun di celah buang menutup sendiri oleh
    // beratnya — sampah didorong masuk, kucing/anjing tidak bisa
    // mengais keluar.
    const flap = kotak(g, 0.34, 0.20, 0.018, warna, tx, 0.905, 0.170);
    flap.rotation.x = -0.15;
    const engselFlap = tabung(g, 0.012, 0.012, 0.36, 8, baja, tx, 0.995, 0.125);
    engselFlap.rotation.z = Math.PI / 2;
    lod(engselFlap, 90);

    // lubangBentukPilah: bentuk lubang ikut memilah — organik lubang
    // lebar untuk sisa makanan berwadah, anorganik lubang bulat seukuran
    // botol/kaleng agar sampah basah besar tidak ikut masuk.
    if (organik) {
      const lubangLebar = kotak(g, 0.26, 0.10, 0.02, gelap, tx, 0.905, 0.185);
      lubangLebar.rotation.x = -0.15;
      lod(lubangLebar, 110);
    } else {
      const lubangBotol = tabung(g, 0.062, 0.062, 0.02, 20, gelap, tx, 0.905, 0.185);
      lubangBotol.rotation.x = Math.PI / 2 - 0.15;
      lod(lubangBotol, 110);
      const cincinBotol = cincin(g, 0.066, 0.010, 8, 24, warnaTua, tx, 0.905, 0.192);
      cincinBotol.rotation.x = -0.15;
      lod(cincinBotol, 110);
    }

    // labelPilahTong: nama + piktogram isi yang benar di muka tong —
    // daun/sisa makanan untuk organik, botol/kaleng untuk anorganik.
    const gambarLabel = (ctx, cw, ch) => {
      ctx.fillStyle = organik ? '#14532d' : '#a16207';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, cw - 16, ch - 16);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText(nama, cw / 2, 52);
      ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (organik) {
        // Daun + tulang daun.
        ctx.beginPath();
        ctx.moveTo(cw / 2 - 42, 158);
        ctx.quadraticCurveTo(cw / 2 - 44, 96, cw / 2 + 44, 92);
        ctx.quadraticCurveTo(cw / 2 + 42, 154, cw / 2 - 42, 158);
        ctx.fill();
        ctx.strokeStyle = '#14532d'; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(cw / 2 - 36, 152); ctx.lineTo(cw / 2 + 38, 98);
        ctx.stroke();
      } else {
        // Botol + kaleng.
        ctx.beginPath();
        ctx.moveTo(cw / 2 - 52, 162); ctx.lineTo(cw / 2 - 52, 118);
        ctx.lineTo(cw / 2 - 40, 104); ctx.lineTo(cw / 2 - 40, 92);
        ctx.lineTo(cw / 2 - 24, 92); ctx.lineTo(cw / 2 - 24, 104);
        ctx.lineTo(cw / 2 - 12, 118); ctx.lineTo(cw / 2 - 12, 162);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(cw / 2 + 8, 104, 38, 58);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(cw / 2 + 8, 122, 38, 8);
        ctx.fillRect(cw / 2 + 8, 142, 38, 8);
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 25px sans-serif';
      ctx.fillText(organik ? 'SISA MAKANAN • DAUN' : 'BOTOL • KALENG • PLASTIK', cw / 2, 190);
    };
    kanvas(g, 0.34, 0.28, organik ? '#14532d' : '#a16207', gambarLabel, tx, 0.55, 0.160, [256, 212]);

    // ventilasiAntiBauTong: celah udara kecil di sisi tong agar gas
    // sampah organik tidak terperangkap dan meledakkan bau saat dibuka.
    for (let k = 0; k < 3; k++) {
      lod(kotak(g, 0.015, 0.018, 0.16, gelap, tx + (organik ? -0.188 : 0.188), 0.72 - k * 0.05, 0), 90);
    }
    // lubangDrainaseTong + tatakanTetesTong: cairan yang lolos menetes
    // ke tatakan di bawah tong, bukan menggenang di paving pejalan kaki.
    lod(tabung(g, 0.030, 0.030, 0.03, 12, gelap, tx, 0.205, 0), 90);
    kotak(g, 0.40, 0.025, 0.32, rangka, tx, 0.085, 0);
    kotak(g, 0.40, 0.045, 0.02, rangka, tx, 0.105, 0.155);
    // Strip reflektif muka tatakan: tong terbaca malam dari lampu jalan.
    lod(kotak(g, 0.34, 0.025, 0.012, 0xfacc15, tx, 0.105, 0.168), 110);
  }

  // rantaiPengamanTong: rantai dari palang rangka ke badan tong agar
  // tong tidak diangkat pergi, tapi tetap bisa dimiringkan petugas.
  for (const tx of [-0.27, 0.27]) {
    for (let k = 0; k < 5; k++) {
      const mata = cincin(g, 0.020, 0.006, 6, 12, baja,
        tx + (tx < 0 ? -0.16 : 0.16), 0.94 - k * 0.045, -0.19);
      mata.rotation.y = (k % 2) * Math.PI / 2;
      lod(mata, 80);
    }
  }
  // asbakPuntungTiang: cawan puntung rokok di tiang tengah rangka agar
  // puntung menyala tidak dibuang ke tong organik.
  tabung(g, 0.055, 0.040, 0.07, 14, baja, 0, 0.78, 0.10);
  lod(tabung(g, 0.048, 0.048, 0.015, 14, gelap, 0, 0.818, 0.10), 90);
  const lenganAsbak = tabung(g, 0.012, 0.012, 0.16, 8, rangka, 0, 0.74, 0.02);
  lenganAsbak.rotation.x = Math.PI / 2;
  lod(lenganAsbak, 90);
}, { tipe: 'fasilitas' });
