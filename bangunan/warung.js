// Bangunan Warung Kopi realistis: dapur & etalase sajian berkaca, jendela jungkit kayu terbuka,
// rentengan kopi sachet warna-warni, toples kaca kerupuk, kompor 2 tungku + ceret air panas,
// kulkas showcase minuman dingin, papan menu, meja & bangku nongkrong teras, lampu teras hangat,
// pintu dapur fungsional, serta Ibu Warung penjaga kedai.

tambahBangunan({
  nama: 'Warung',
  tinggiPapan: 10,
  jenis: 'warung',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const x = -50, z = -35;
    const h = 3.40;
    const meta = { punya3D: true };
    tambahUnit('warung', x, z, 10.6, 8.2, { tembus: true, tinggiDinding: h });

    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Warung', x, z: z - 1.5, w: 9.6, d: 4.6, tinggiPlafon: h - 0.1, tebalDinding: 0.28 });
    }
    tambahKolisi3D(x, -0.02, z + 0.3, 11.2, 0.12, 8.8, { kategori: 'lantai' });
    tambahKolisi3D(x, h - 0.05, z - 0.5, 11.2, 0.45, 7.6, { kategori: 'bangunan' });

    const struktur = [
      [x, z - 3.76, 9.60, 0.28, h],          // dinding belakang
      [x - 4.66, z - 1.50, 0.28, 4.20, h],   // dinding kiri
      // Dinding kanan dengan celah pintu samping dapur warung (z = -36.5, lebar 1.4m)
      [x + 4.66, z - 2.90, 0.28, 1.38, h],
      [x + 4.66, z - 0.10, 0.28, 1.38, h],
      // Meja counter bar saji depan warung
      [x, z + 0.75, 8.80, 0.72, 1.05],
      // Dapur saji & showcase minuman di dalam warung
      [x - 1.80, z - 2.80, 3.60, 0.85, 1.05],
      [x + 3.00, z - 2.80, 1.40, 0.85, 1.95],
      // 2 Meja kayu teras nongkrong (kolisi HANYA pada meja agar NPC bisa duduk pas di bangku tanpa terdorong keluar!)
      [x - 2.60, z + 3.20, 1.98, 0.78, 0.80],
      [x + 2.60, z + 3.20, 1.98, 0.78, 0.80]
    ];
    for (const [cx, cz, cw, cd, ch] of struktur) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0.08, cz, cw, ch, cd);
    }
    tambahKolisi3D(x + 4.66, 2.40, z - 1.50, 0.28, h - 2.40, 1.40, { kategori: 'bangunan' });
  },
  buat(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, tulisan, warna, daftarPintu, daftarAktor }) {
    const h = 3.40;
    const toska = 0x4f9d87;
    const krem = 0xfef3c7;
    const kayu = warna.kayu || 0x8a5a37;
    const atapMerah = 0xa6452f;
    const kaca = 0x9bd3e6;
    const besi = 0x1e293b;
    const krom = 0xd4d8de;

    // 1. Lantai keramik terakota warung, pelataran paving teras depan, & kanstin bingkai tepi
    kotak(g, 11.2, 0.10, 8.8, 0x9ca3af, 0, 0.05, 0.3);
    kotak(g, 11.4, 0.14, 0.22, 0x64748b, 0, 0.07, 4.74);
    for (const sx of [-5.66, 5.66]) kotak(g, 0.22, 0.14, 8.92, 0x64748b, sx, 0.07, 0.3);
    kotak(g, 9.6, 0.02, 4.5, 0xf1f5f9, 0, 0.105, -1.5);

    // 2. Dinding kedai belakang, kiri, kanan (plester krem + dado kayu bawah + jendela krepyak samping & prop nyata!)
    const dindingAtas = 0xefe6d5; // plester hangat agar tidak kotak hijau polos
    kotak(g, 9.60, h, 0.28, dindingAtas, 0, h / 2, -3.76);
    kotak(g, 0.28, h, 4.20, dindingAtas, -4.66, h / 2, -1.50);
    // Dado hijau toska & lis kayu hangat mengelilingi dinding luar
    kotak(g, 9.68, 1.12, 0.32, toska, 0, 0.62, -3.76);
    kotak(g, 0.32, 1.12, 4.28, toska, -4.66, 0.62, -1.50);
    kotak(g, 9.76, 0.12, 0.38, 0x5c341d, 0, 1.18, -3.76);
    kotak(g, 0.38, 0.12, 4.34, 0x5c341d, -4.66, 1.18, -1.50);
    // Sabuk atas dinding & ventilasi jalusi kayu
    kotak(g, 9.72, 0.18, 0.34, 0x5c341d, 0, h - 0.12, -3.76);
    kotak(g, 0.34, 0.18, 4.30, 0x5c341d, -4.66, h - 0.12, -1.50);
    // Dinding kiri (-X): Jendela krepyak kayu berbingkai, daun jendela terbuka, kanopi mini genteng, & papan menu hitam
    kotak(g, 0.34, 1.32, 1.84, 0x5c341d, -4.68, 2.04, -1.50);
    kotakKaca(g, 0.08, 1.08, 1.56, kaca, 0.45, -4.68, 2.04, -1.50);
    for (const ky of [1.72, 1.94, 2.16, 2.38]) kotak(g, 0.14, 0.05, 1.56, 0x6b3f22, -4.74, ky, -1.50); // kisi jalusi
    const tutupSamping = kotak(g, 0.72, 0.06, 1.96, atapMerah, -5.06, 2.86, -1.50); // kanopi mini samping
    if (tutupSamping && tutupSamping.rotation) tutupSamping.rotation.z = 0.28;
    for (const sz of [-2.36, -0.64]) kotak(g, 0.08, 0.42, 0.08, 0x5c341d, -4.92, 2.66, sz);
    // Rak kayu mini bawah jendela samping + 2 tabung gas LPG 3kg hijau & krat botol minuman
    kotak(g, 0.42, 0.07, 1.86, kayu, -4.94, 1.36, -1.50);
    for (const gz of [-3.05, -2.55]) {
      silinder(g, 0.17, 0.42, 0x22c55e, -5.06, 0.32, gz, 12);
      silinder(g, 0.10, 0.08, 0x15803d, -5.06, 0.56, gz, 10);
    }
    kotak(g, 0.48, 0.36, 0.62, 0xb91c1c, -5.08, 0.28, -0.35); // krat botol merah
    kotak(g, 0.48, 0.36, 0.62, 0x1d4ed8, -5.08, 0.64, -0.35); // krat botol biru

    // Dinding kanan (+X) + Pintu dapur + kanopi mini pintu
    kotak(g, 0.28, h, 1.38, dindingAtas, 4.66, h / 2, -2.90);
    kotak(g, 0.28, h, 1.38, dindingAtas, 4.66, h / 2, -0.10);
    kotak(g, 0.32, 1.12, 1.42, toska, 4.66, 0.62, -2.90);
    kotak(g, 0.32, 1.12, 1.42, toska, 4.66, 0.62, -0.10);
    kotak(g, 0.28, h - 2.40, 1.40, dindingAtas, 4.66, 2.40 + (h - 2.40) / 2, -1.50);
    const topiPintu = kotak(g, 0.85, 0.08, 1.92, atapMerah, 5.10, 2.66, -1.50);
    if (topiPintu && topiPintu.rotation) topiPintu.rotation.z = -0.25;

    const engPintu = new THREE.Group();
    engPintu.position.set(4.66, 0, -2.20);
    kotak(engPintu, 0.08, 2.34, 1.34, kayu, 0, 1.17, 0.67);
    kotak(engPintu, 0.14, 0.20, 0.06, 0xe8b923, 0, 1.05, 1.18);
    g.add(engPintu);
    daftarPintu({
      nama: 'Pintu Dapur Warung Kopi',
      jenisGerak: 'putar',
      xDunia: b.x + 4.66,
      zDunia: b.z - 1.50,
      lebar: 1.40,
      tinggi: 2.40,
      tebal: 0.45,
      daunKiri: engPintu,
      daunKanan: null
    });

    // 3. Fasad Terbuka Depan: Meja Bar Kayu, Jendela Jungkit Terbuka, Etalase Gorengan, Toples, & Sachet Kopi
    kotak(g, 8.80, 0.96, 0.72, kayu, 0, 0.56, 0.75);
    kotak(g, 8.86, 0.06, 0.80, 0xd99b52, 0, 1.06, 0.75); // top papan kayu bar halus
    // anyamanGedekBarWarung: muka bar anyaman bambu gedek berselang arah
    // (bilah horizontal/vertikal bergantian) khas warung, bukan panel tempel
    for (let ax=-4.25; ax<=4.25; ax+=0.42) kotak(g,0.34,0.62,0.04, ((ax*10)|0)%2?0xc9a15c:0xa87c3f, ax,0.56,1.12);
    for (const ay of [0.34,0.56,0.78]) kotak(g,8.70,0.07,0.05,0x8a5a37,0,ay,1.14);
    // penahanDaunJendelaWarung: rantai/kawat penahan daun jungkit ke pilar
    for (const sx of [-3.6,3.6]) { const rantai=kotak(g,0.035,0.95,0.035,0x334155,sx,2.28,1.18); if(rantai.rotation) rantai.rotation.x=0.62; kotak(g,0.12,0.12,0.06,0x5c341d,sx,2.62,0.92); }
    // jalusiDapurWarung: jalusi kayu miring di fascia kiri buang asap dapur
    kotak(g,1.16,0.62,0.06,0x5c341d,-3.4,2.98,0.92);
    for (let jy=0;jy<4;jy++){ const bilah=kotak(g,1.02,0.07,0.04,0xd99b52,-3.4,2.80+jy*0.13,0.96); if(bilah.rotation) bilah.rotation.x=0.5; }
    // Pilar kiri & kanan jendela depan + jendela kayu jungkit miring terbuka di atas bar
    for (const sx of [-4.52, 4.52]) kotak(g, 0.48, h, 0.30, toska, sx, h / 2, 0.75);
    kotak(g, 8.60, 0.82, 0.30, toska, 0, h - 0.41, 0.75);
    const daunJendelaAtas = kotak(g, 7.60, 0.08, 1.15, kayu, 0, 2.52, 1.25);
    if (daunJendelaAtas && daunJendelaAtas.rotation) daunJendelaAtas.rotation.x = -0.35;

    // Etalase kaca makanan/gorengan berbingkai krom + sajian gorengan membulat rapi
    kotakKaca(g, 1.92, 0.70, 0.60, kaca, 0.34, -2.80, 1.43, 0.75);
    kotak(g, 1.98, 0.05, 0.66, krom, -2.80, 1.78, 0.75);
    kotak(g, 1.98, 0.04, 0.64, krom, -2.80, 1.09, 0.75);
    for (const fx of [-3.74, -1.86]) kotak(g, 0.05, 0.70, 0.60, krom, fx, 1.43, 0.75);
    for (let gIdx = 0; gIdx < 4; gIdx++) {
      const gx = -3.38 + gIdx * 0.38;
      silinder(g, 0.16, 0.03, 0xf8fafc, gx, 1.13, 0.75, 10); // piring keramik bundar
      const gg = silinder(g, 0.12, 0.10, gIdx % 2 === 0 ? 0xf59e0b : 0xb45309, gx, 1.19, 0.75, 10);
      if (gg.scale) gg.scale.set(1.0, 0.85, 0.9);
      const gg2 = silinder(g, 0.08, 0.08, 0xfbbf24, gx + 0.03, 1.26, 0.74, 8);
      if (gg2.scale) gg2.scale.set(1.1, 0.7, 0.9);
    }

    // 4 Toples Kaca Silinder Bulat Kerupuk & Cemilan bertutup kubah warna-warni
    [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15].forEach((wt, n) => {
      const tx = -1.10 + n * 0.72;
      const toples = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.44, 14), buatMaterialToon(THREE, { color: 0xe0f2fe, transparent: true, opacity: 0.44 }));
      toples.position.set(tx, 1.31, 0.75);
      g.add(toples);
      silinder(g, 0.16, 0.28, 0xfde68a, tx, 1.24, 0.75, 12); // isi kerupuk bundar
      silinder(g, 0.20, 0.06, wt, tx, 1.54, 0.75, 14);       // tutup bundar
      silinder(g, 0.06, 0.05, wt, tx, 1.59, 0.75, 10);       // pegangan tutup atas
    });

    // Rentengan Sachet Kopi & Teh Instan Gantung tipis di rel kawat
    kotak(g, 5.1, 0.03, 0.03, krom, 0.18, 2.38, 1.05);
    const paletSachet = [0x991b1b, 0xeab308, 0x15803d, 0x1d4ed8, 0x7c2d12, 0xea580c];
    for (let s = 0; s < 10; s++) {
      const sx = -2.0 + s * 0.48;
      for (let baris = 0; baris < 3; baris++) {
        const sc = kotak(g, 0.17, 0.20, 0.018, paletSachet[(s + baris) % paletSachet.length], sx, 2.26 - baris * 0.22, 1.05);
        if (sc && sc.rotation) sc.rotation.y = ((s % 3) - 1) * 0.12;
        kotak(g, 0.17, 0.035, 0.022, 0xf8fafc, sx, 2.33 - baris * 0.22, 1.05); // segel atas putih
      }
    }

    // 4. Dapur Saji Dalam: Kompor 2 Tungku + Ceret Air Panas, Rak Gelas, Showcase Minuman, & Papan Menu
    kotak(g, 3.50, 0.90, 0.80, krem, -1.80, 0.54, -2.80);
    kotak(g, 0.95, 0.08, 0.52, krom, -2.40, 1.02, -2.80); // kompor gas 2 tungku
    silinder(g, 0.16, 0.26, krom, -2.62, 1.20, -2.80, 10);  // ceret/teko air panas kopi
    silinder(g, 0.18, 0.18, besi, -2.18, 1.16, -2.80, 10);  // panci mie rebus
    kotak(g, 0.36, 0.44, 0.36, 0x38bdf8, -0.70, 1.20, -2.80); // galon air bersih
    // Showcase minuman dingin warna biru
    kotak(g, 1.32, 1.85, 0.78, 0x1d4ed8, 3.00, 1.04, -2.80);
    kotakKaca(g, 1.10, 1.32, 0.06, kaca, 0.46, 3.00, 1.15, -2.40);
    tulisan(g, 'KOPI • TEH • MIE • GORENGAN', 4.6, '#1e293b', -1.2, 2.40, -3.56);

    // 5. Atap Pelana GENTENG SUSUN TERRACOTTA realistis + Nok Bubungan + Usuk Kayu + Kanopi Berjenjang!
    const paletGenteng = [0xb44c2e, 0xa34025, 0xc15838, 0x9b3a20];
    const buatBidangGenteng = (induk, lebar, tinggiMiring, kemiringanX, zOffset, yOffset, jmlBaris, jmlKolom) => {
      const bidang = new THREE.Group();
      bidang.position.set(0, yOffset, zOffset);
      if (bidang.rotation) bidang.rotation.x = kemiringanX;
      // Reng/papan alas atap kayu gelap
      kotak(bidang, lebar + 0.1, 0.09, tinggiMiring + 0.1, 0x4b2a16, 0, -0.05, 0);
      // Ujung usuk kayu menonjol di bawah cucuran
      for (let ux = -lebar * 0.48; ux <= lebar * 0.48; ux += 1.05) {
        kotak(bidang, 0.08, 0.11, tinggiMiring + 0.34, 0x6b3f22, ux, -0.09, 0);
      }
      // Susunan baris genteng tanah liat tumpang-tindih (stepped overlapping rows!)
      const dBaris = tinggiMiring / jmlBaris;
      const wKol = lebar / jmlKolom;
      for (let r = 0; r < jmlBaris; r++) {
        const zr = -tinggiMiring * 0.5 + (r + 0.5) * dBaris;
        const wrnB = paletGenteng[r % paletGenteng.length];
        // Pita dasar baris genteng bertumpuk
        const baris = kotak(bidang, lebar + 0.06, 0.065, dBaris + 0.12, wrnB, 0, 0.03 + (jmlBaris - r) * 0.008, zr);
        if (baris && baris.rotation) baris.rotation.x = -0.09; // efek tumpang-tindih genteng!
        // Gelombang alur genteng vertikal tiap kolom (silinder setengah bulat memanjang!)
        for (let c = 0; c <= jmlKolom; c++) {
          if (c % 2 === 1 && jmlKolom > 12) continue; // hemat draw call namun alur genteng tetap sangat jelas!
          const xc = -lebar * 0.5 + c * wKol;
          const alur = silinder(bidang, 0.068, dBaris + 0.10, paletGenteng[(r + c) % paletGenteng.length], xc, 0.068 + (jmlBaris - r) * 0.008, zr, 6);
          if (alur && alur.rotation) alur.rotation.x = Math.PI / 2 - 0.09;
        }
      }
      induk.add(bidang);
    };

    // Atap pelana utama (puncak y = h + 1.95 di z = -1.50, lereng depan & belakang!)
    const puncakY = h + 1.72;
    const puncakZ = -1.50;
    const sudutPelana = 0.42;
    buatBidangGenteng(g, 11.2, 3.65, sudutPelana, puncakZ + 1.62, puncakY - 0.72, 6, 16);
    buatBidangGenteng(g, 11.2, 3.65, -sudutPelana, puncakZ - 1.62, puncakY - 0.72, 6, 16);
    // Bubungan / Nok genteng setengah lingkaran sepanjang puncak atap + 2 topi ujung nok
    const nok = silinder(g, 0.19, 11.35, 0x7c2d12, 0, puncakY + 0.08, puncakZ, 8);
    if (nok && nok.rotation) nok.rotation.z = Math.PI / 2;
    for (const nx of [-5.66, 5.66]) kotak(g, 0.22, 0.34, 0.34, 0xf5e6d3, nx, puncakY + 0.10, puncakZ);
    // Segitiga gevel papan kayu kiri & kanan menutup rongga pelana
    if (typeof THREE.Shape === 'function' && typeof THREE.ExtrudeGeometry === 'function') {
      const shG = new THREE.Shape();
      shG.moveTo(-3.25, 0); shG.lineTo(3.25, 0); shG.lineTo(0, 1.72); shG.closePath();
      const geoG = new THREE.ExtrudeGeometry(shG, { depth: 0.24, bevelEnabled: false });
      geoG.translate(0, 0, -0.12);
      geoG.rotateY(Math.PI / 2);
      const matGevel = buatMaterialToon(THREE, { color: 0x6b3f22 });
      for (const gx of [-4.68, 4.68]) {
        const mg = new THREE.Mesh(geoG, matGevel);
        mg.position.set(gx, h - 0.05, puncakZ);
        g.add(mg);
      }
    }

    // Kanopi teras depan ber-genteng susun 4 baris + tiang kayu ber-umpak batu & siku penyangga (skor)
    buatBidangGenteng(g, 11.2, 3.85, 0.22, 2.86, 3.02, 5, 16);
    for (const px of [-4.6, 0, 4.6]) {
      if (px === 0) continue; // koridor tengah terbuka
      kotak(g, 0.38, 0.28, 0.38, 0x64748b, px, 0.19, 4.30); // umpak batu kali/beton
      silinder(g, 0.12, 2.52, kayu, px, 1.52, 4.30, 10);
      // Braket siku penyangga kayu miring (skor) ke balok kanopi
      const skor = kotak(g, 0.09, 0.72, 0.09, 0x5c341d, px, 2.46, 3.98);
      if (skor && skor.rotation) skor.rotation.x = 0.78;
    }
    kotak(g, 11.30, 0.16, 0.14, 0x4b2a16, 0, 2.66, 4.72); // lis fascia depan kanopi
    for (const lx of [-2.6, 2.6]) {
      silinder(g, 0.03, 0.42, besi, lx, 2.68, 2.50, 6);
      silinder(g, 0.18, 0.16, 0xfef08a, lx, 2.44, 2.50, 10);
    }
    // Lis pilaster sudut kayu kokoh
    for (const sx of [-4.68, 4.68]) {
      kotak(g, 0.34, h + 0.1, 0.36, kayu, sx, h / 2, -3.76);
      kotak(g, 0.34, h + 0.1, 0.36, kayu, sx, h / 2, 0.75);
    }
    kotak(g, 7.56, 1.48, 0.14, 0x5c341d, 0, 4.10, 1.32);  // bingkai kayu papan nama
    // cerobongSengDapurWarung: cerobong seng dapur menembus lereng belakang
    // di atas kompor + tudung kerucut, asap masakan keluar dari sini
    const cerobong=silinder(g,0.16,1.55,krom,-2.45,4.55,-2.95,10); if(cerobong.rotation) cerobong.rotation.x=0.18;
    const tudung=silinder(g,0.34,0.30,0x64748b,-2.45,5.42,-3.09,10); if(tudung.scale) tudung.scale.set(1,1,1);
    // papanMenuGantungWarung: papan menu kapur tergantung rantai di pilar kanan
    for (const rx of [4.18,4.86]) kotak(g,0.03,0.34,0.03,0x334155,rx,2.52,1.02);
    kotak(g,0.92,1.05,0.05,0x5c341d,4.52,1.85,1.02);
    kotak(g,0.80,0.93,0.03,0x1f2937,4.52,1.85,1.06);
    tulisan(g,'MENU',0.62,'#fef08a',4.52,2.18,1.09);
    tulisan(g,'KOPI 5K',0.58,'#f8fafc',4.52,1.90,1.09);
    tulisan(g,'MIE 10K',0.58,'#f8fafc',4.52,1.64,1.09);
    // kendiAirTerasWarung: kendi tanah liat + gayung di sudut teras kiri
    const kendi=silinder(g,0.24,0.52,0xb45309,-4.15,0.36,3.95,12); if(kendi.scale) kendi.scale.set(1,1,1);
    silinder(g,0.13,0.14,0x92400e,-4.15,0.68,3.95,10);
    kotak(g,0.30,0.05,0.16,0x0ea5e9,-3.82,0.72,3.95);
    tulisan(g, 'WARUNG KOPI', 7.2, '#8a2f24', 0, 4.10, 1.42);

    // 6. 2 Set Meja & Bangku Kayu Nongkrong di Teras Depan + Cangkir Kopi di Atas Meja
    for (const mx of [-2.60, 2.60]) {
      kotak(g, 1.95, 0.07, 0.76, kayu, mx, 0.76, 3.20);
      for (const kx of [-0.78, 0.78]) kotak(g, 0.10, 0.72, 0.64, besi, mx + kx, 0.38, 3.20);
      for (const bz of [2.62, 3.78]) {
        kotak(g, 1.80, 0.08, 0.34, 0xd99b52, mx, 0.44, bz);
        for (const kx of [-0.72, 0.72]) kotak(g, 0.10, 0.42, 0.28, besi, mx + kx, 0.22, bz);
      }
      if (typeof buatProperti === 'function') {
        buatProperti('cangkirKopi', THREE, g, { x: mx - 0.35, y: 0.80, z: 3.15 });
        buatProperti('cangkirKopi', THREE, g, { x: mx + 0.35, y: 0.80, z: 3.25 });
      }
    }

    // 7. Spawn Karakter Ibu Warung Penjaga Kedai di balik meja bar sajian
    if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
      const dt = DAFTAR_TOKOH.find(tk => tk.nama === 'Ibu Warung');
      if (dt) {
        const aktor = buatKarakter(THREE, { ...dt, lambai: false });
        const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 1.0) : 0.72;
        aktor.scale.setScalar(sk);
        aktor.position.set(0.0, 0.12, -0.60);
        aktor.rotation.y = 0;
        aktor.userData.nama = dt.nama;
        aktor.userData.namaTokoh = dt.nama;
        g.add(aktor);
        daftarAktor(aktor);
      }
    }
  }
});
