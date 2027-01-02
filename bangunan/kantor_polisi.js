// Bangunan Kantor Polisi realistis beruangan interior (Lobi Jaga, Meja Kerja Polisi, & Sel Penjara berjeruji)
// lengkap dengan pintu geser kaca otomatis, Mobil Patroli Polisi di halaman depan, Polisi, & Penjahat gendut.
//
// Identifikasi queue #5 anti-templating: kantor polisi adalah gabungan dua
// fungsi yang berlawanan — pelayanan publik terbuka (SPKT/piket/Satlantas,
// warga datang melapor) dan penahanan tertutup (sel tahanan). Siluetnya
// lahir dari kontras itu, bukan blok helper seragam: sayap kiri kaca
// terbuka bertanda SPKT 110, sayap kanan dinding masif berjendela celah
// berjeruji untuk tahanan, kanopi pintu berupa lightbar patroli
// merah-putih-biru, mahkota lencana perisai berbintang di atas papan
// nama, antena radio komunikasi di sudut atap, tiang bendera halaman,
// dan pagar jeruji halaman hanya di depan sayap sel (celah gerbang di
// jalur mobil patroli). Satu dak parapet asimetris, tanpa atap tumpuk.

tambahBangunan({
  nama: 'Kantor polisi',
  tinggiPapan: 16,
  jenis: 'polisi',
  rencana({ tambahRuangan, rintangan, tambahKolisi3D }) {
    const x = 145, z = -183;
    const w = 22, d = 14, tinggi = 7.2, lp = 4.6, tp = 4.6;
    const meta = { punya3D: true };

    tambahRuangan('polisi', x, z, w, d, {
      namaRuangan: 'Kantor polisi',
      tebalDinding: 0.4,
      lebarPintu: lp,
      tinggiDinding: tinggi,
      tinggiPintu: tp
    });

    // Kanopi pintu depan
    tambahKolisi3D(x, 4.90, z + d / 2 + 1.2, 7.6, 0.35, 2.4, { kategori: 'bangunan' });

    // Tiang bendera halaman + pagar jeruji depan sayap sel saja (sisi
    // pelayanan publik tetap terbuka); celah gerbang x+5,2..x+7,8 adalah
    // jalur pejalan menuju mobil patroli, tidak ditutup pagar.
    rintangan.push([x - 9.8, z + 10.8, 0.5, 0.5, meta]);
    tambahKolisi3D(x - 9.8, 0.1, z + 10.8, 0.5, 6.4, 0.5);
    for (const [fx, fw] of [[x + 4.2, 2.0], [x + 9.2, 2.8]]) {
      rintangan.push([fx, z + 10.8, fw, 0.3, meta]);
      tambahKolisi3D(fx, 0.1, z + 10.8, fw, 1.5, 0.3);
    }

    // Papan parkir motor di kepala timur area impound; gang keluar
    // selatan (z lokal >14,625) dan sisi barat tetap bebas.
    rintangan.push([x + 19.7, z + 5.2, 2.7, 0.35, meta]);
    tambahKolisi3D(x + 19.7, 0.1, z + 5.2, 2.7, 2.5, 0.35);

    // Objek interior ruangan bebas tumpang-tindih (meja kerja polisi masing-masing & dinding/terali sel tahanan kanan)
    const objekPolisi = [
      [x - 6.2, z - 2.0, 2.2, 1.15, 1.1], // meja kerja Polisi Patroli
      [x - 2.2, z - 2.0, 2.2, 1.15, 1.1], // meja kerja Polisi Lalu Lintas
      [x + 6.9, z - 4.0, 3.9, 0.24, 2.9], // dinding belakang sel
      [x + 4.8, z - 2.1, 0.24, 3.4, 2.9], // dinding samping kiri sel
      [x + 6.05, z - 0.2, 2.1, 0.24, 2.9] // barisan terali depan sel (menyisakan pintu sel sebelah kanan)
    ];
    for (const [ox, oz, ow, od, oh] of objekPolisi) {
      rintangan.push([ox, oz, ow, od, meta]);
      tambahKolisi3D(ox, 0.1, oz, ow, oh, od);
    }
  },
  buat(g, b, { THREE, modeEtalase, kotak, kotakKaca, benda, tabung, silinder, kerucut, tulisan, warna, daftarPintu, daftarAktor }) {
    const t = b.tebalDinding || 0.4;
    const lp = b.lebarPintu || 4.6;
    const tp = b.tinggiPintu || 4.6;
    const tinggi = b.tinggiDinding || 7.2;
    const segDepan = (b.w - lp) / 2;
    const krem = 0x8fb0cf; // biru baja kepolisian: kontras dari pondasi krem 0xd5cfc1, tidak blend saat cahaya siang terang
    const biruPol = 0x1e3a8a;
    const lisPol = 0x2563eb;
    const emasPol = 0xd9a441;
    const lodPolisi = (o, jarak = 230) => {
      if (o && !modeEtalase) { o.userData.jarakLOD = jarak; o.castShadow = false; }
      return o;
    };

    // 1. Lantai keramik lobi & zona sel penjara
    kotak(g, b.w - 0.2, 0.1, b.d - 0.2, 0xcbd5e1, 0, 0.05, 0);
    kotak(g, 5.2, 0.02, 4.8, 0x94a3b8, 6.8, 0.11, -2.0); // lantai sel tahanan

    // 2. Dinding belakang, kiri, & kanan + panel lis biru kepolisian
    kotak(g, b.w, tinggi, t, krem, 0, tinggi / 2, -b.d / 2 + t / 2);
    kotak(g, b.w - 0.6, 1.0, 0.06, biruPol, 0, 0.56, -b.d / 2 + t + 0.03);
    for (const s of [-1, 1]) {
      const xd = s * (b.w / 2 - t / 2);
      kotak(g, t, tinggi, b.d, krem, xd, tinggi / 2, 0);
      kotak(g, 0.06, 1.0, b.d - 0.6, biruPol, xd - s * (t * 0.5 + 0.03), 0.56, 0);
    }

    // 3. Fasad depan berkaca, palang biru-merah atap, kanopi, papan KANTOR POLISI, & pintu otomatis
    for (const s of [-1, 1]) {
      const xc = s * (lp / 2 + segDepan / 2);
      const zd = b.d / 2 - t / 2;
      kotak(g, segDepan, 1.15, t, krem, xc, 0.58, zd);
      kotak(g, segDepan, tinggi - tp, t, krem, xc, (tinggi + tp) / 2, zd);
      kotak(g, 1.0, tinggi, t, krem, s * (b.w / 2 - 0.5), tinggi / 2, zd);
      kotak(g, 0.5, tinggi, t, krem, s * (lp / 2 + 0.25), tinggi / 2, zd);
      const lebarJen = segDepan - 1.6;
      const xJen = s * (lp / 2 + 0.5 + lebarJen / 2);
      if (s < 0) {
        // Sayap pelayanan publik: kaca lebar terbuka, warga melihat meja piket
        kotakKaca(g, lebarJen, tp - 1.2, 0.12, warna.kaca, 0.34, xJen, (tp + 1.2) / 2, zd);
      } else {
        // Sayap tahanan: dinding masif, hanya jendela celah sempit berjeruji
        // tinggi di atas kepala — tahanan tidak terlihat dari halaman.
        kotak(g, lebarJen, tp - 1.2, t, krem, xJen, (tp + 1.2) / 2, zd);
        for (let celah = -1; celah <= 1; celah++) {
          const xCelah = xJen + celah * 2.1;
          kotak(g, 0.95, 1.7, 0.10, 0x16233c, xCelah, 3.55, zd + t / 2 + 0.02);
          for (let jeruji = -1; jeruji <= 1; jeruji++)
            lodPolisi(kotak(g, 0.07, 1.7, 0.07, 0x8b98a8, xCelah + jeruji * 0.30, 3.55, zd + t / 2 + 0.09));
          lodPolisi(kotak(g, 1.05, 0.09, 0.12, biruPol, xCelah, 4.44, zd + t / 2 + 0.05));
          lodPolisi(kotak(g, 1.05, 0.09, 0.12, biruPol, xCelah, 2.66, zd + t / 2 + 0.05));
        }
        // Dado biru tua khas blok sel + garis kuning batas zona tahanan
        lodPolisi(kotak(g, segDepan - 0.8, 1.02, 0.07, biruPol, xJen, 0.58, b.d / 2 + 0.03));
        lodPolisi(kotak(g, segDepan - 0.8, 0.10, 0.09, 0xf2c230, xJen, 1.14, b.d / 2 + 0.04));
      }
      kotak(g, lebarJen + 0.1, 0.12, t + 0.05, biruPol, xJen, 1.15, zd);
      kotak(g, lebarJen + 0.1, 0.12, t + 0.05, biruPol, xJen, tp, zd);
    }

    // Skirting navy + pilaster biru khas kantor polisi: garis gelap tegas
    // di kaki dinding memisahkan bangunan dari pondasi krem terang.
    for (const s of [-1, 1]) {
      const xcSkirt = s * (lp / 2 + segDepan / 2);
      lodPolisi(kotak(g, segDepan, 0.62, 0.10, 0x16294d, xcSkirt, 0.31, b.d / 2 + 0.03));
      lodPolisi(kotak(g, 0.34, tinggi, 0.12, biruPol, s * (b.w / 2 - 0.52), tinggi / 2, b.d / 2 + 0.03));
      lodPolisi(kotak(g, 0.30, tinggi, 0.12, biruPol, s * (lp / 2 + 0.28), tinggi / 2, b.d / 2 + 0.03));
      lodPolisi(kotak(g, 0.10, 0.62, b.d - 0.2, 0x16294d, s * (b.w / 2 + 0.03), 0.31, 0));
    }
    lodPolisi(kotak(g, b.w - 0.2, 0.62, 0.10, 0x16294d, 0, 0.31, -b.d / 2 - 0.03));

    const zPintu = b.d / 2 - t / 2;
    const tinggiAmbang = tinggi - tp;
    kotak(g, lp + 0.2, tinggiAmbang, t, krem, 0, tp + tinggiAmbang / 2, zPintu);
    kotak(g, lp + 0.3, 0.18, t + 0.10, biruPol, 0, tp, zPintu);
    const lampuSensor = kotak(g, 0.42, 0.12, 0.20, 0x38c96b, 0, tp + 0.20, zPintu + 0.14);

    const buatDaun = () => {
      const daun = new THREE.Group();
      const ld = lp / 2, td = tp - 0.1;
      kotakKaca(daun, ld - 0.20, td - 0.2, 0.08, warna.kaca, 0.42, 0, td / 2 + 0.08, 0);
      kotak(daun, ld, 0.14, 0.13, biruPol, 0, 0.12, 0);
      kotak(daun, ld, 0.14, 0.13, biruPol, 0, td, 0);
      for (const s of [-1, 1]) kotak(daun, 0.11, td, 0.13, biruPol, s * (ld / 2 - 0.06), td / 2 + 0.05, 0);
      kotak(daun, 0.07, 0.72, 0.16, 0xd8dee4, 0, 1.62, 0.07);
      g.add(daun);
      return daun;
    };
    const daunKiri = buatDaun();
    const daunKanan = buatDaun();
    daunKiri.position.set(-lp / 4, 0, zPintu);
    daunKanan.position.set(lp / 4, 0, zPintu);
    daftarPintu({
      nama: 'Pintu Kantor Polisi',
      jenisGerak: 'geser',
      xDunia: b.x,
      zDunia: b.z + zPintu,
      lebar: lp,
      tinggi: tp,
      tebal: 0.6,
      daunKiri,
      daunKanan,
      geserMax: 2.05,
      lampu: lampuSensor
    });

    // Penanda fungsi di fasad: SPKT di kaca sayap pelayanan, papan piket
    // di samping pintu, tangga masuk bergaris hazard kuning-hitam.
    tulisan(g, 'SPKT • LAPOR 110', 4.6, '#1e3a8a', -6.7, 3.95, b.d / 2 + 0.06);
    kotak(g, 1.7, 2.2, 0.10, 0xf4f1e6, -3.35, 2.35, b.d / 2 + 0.06);
    kotak(g, 1.7, 0.42, 0.12, biruPol, -3.35, 3.28, b.d / 2 + 0.07);
    tulisan(g, 'PIKET 24 JAM', 1.5, '#ffffff', -3.35, 3.28, b.d / 2 + 0.15);
    for (let baris = 0; baris < 4; baris++)
      lodPolisi(kotak(g, 1.35, 0.09, 0.04, 0x9aa7b4, -3.35, 2.78 - baris * 0.34, b.d / 2 + 0.12));
    kotak(g, lp + 0.9, 0.10, 1.05, 0x8d959d, 0, 0.05, b.d / 2 + 0.52);
    for (let hz = -4; hz <= 4; hz++) {
      const strip = kotak(g, 0.42, 0.04, 0.16, hz % 2 ? 0x1c2430 : 0xf2c230,
        hz * 0.58, 0.11, b.d / 2 + 0.98);
      strip.rotation.y = 0.6;
      lodPolisi(strip);
    }

    // Kanopi pintu = lightbar patroli raksasa: rumah gelap, sel lampu
    // merah kiri, speaker putih tengah, sel lampu biru kanan, di atas dua
    // tiang putih — terbaca sebagai kendaraan patroli, bukan kanopi generik.
    kotak(g, 7.6, 0.30, 2.4, 0x1c2430, 0, 4.90, b.d / 2 + 1.2);
    for (let sel = 0; sel < 3; sel++) {
      kotakKaca(g, 1.02, 0.34, 0.30, 0xe0483e, 0.62, -3.05 + sel * 1.12, 5.22, b.d / 2 + 2.28);
      kotakKaca(g, 1.02, 0.34, 0.30, 0x2563eb, 0.62, 0.85 + sel * 1.12, 5.22, b.d / 2 + 2.28);
    }
    kotak(g, 0.95, 0.38, 0.34, warna.putih, -0.28, 5.22, b.d / 2 + 2.28);
    lodPolisi(kotak(g, 7.7, 0.10, 0.42, 0x39434f, 0, 5.46, b.d / 2 + 2.28));
    for (const px of [-3.4, 3.4]) {
      silinder(g, 0.16, 4.80, warna.putih, px, 2.40, b.d / 2 + 2.2);
      lodPolisi(silinder(g, 0.30, 0.34, biruPol, px, 0.17, b.d / 2 + 2.2));
      lodPolisi(silinder(g, 0.22, 0.20, emasPol, px, 4.62, b.d / 2 + 2.2));
    }

    // Satu dak parapet asimetris: slab dak tipis, parapet rendah biru di
    // sayap pelayanan (kiri), blok sel kanan parapet lebih tinggi abu tua
    // dengan ventilasi jeruji atap sel. Tanpa atap bertingkat tumpuk.
    const dakPolisi = kotak(g, b.w + 0.4, 0.28, b.d + 0.4, 0x475569, 0, tinggi + 0.14, 0);
    if (!modeEtalase && typeof daftarkanAtapTopdown === 'function') daftarkanAtapTopdown(dakPolisi);
    kotak(g, b.w / 2 + 0.2, 0.55, 0.34, biruPol, -b.w / 4, tinggi + 0.55, -b.d / 2 - 0.03);
    kotak(g, 0.34, 0.55, b.d + 0.4, biruPol, -b.w / 2 - 0.03, tinggi + 0.55, 0);
    kotak(g, b.w / 2 + 0.2, 1.15, 0.38, 0x334155, b.w / 4, tinggi + 0.85, -b.d / 2 - 0.03);
    kotak(g, 0.38, 1.15, b.d + 0.4, 0x334155, b.w / 2 + 0.03, tinggi + 0.85, 0);
    lodPolisi(kotak(g, b.w / 2 + 0.3, 0.10, 0.48, emasPol, b.w / 4, tinggi + 1.47, -b.d / 2 - 0.03), 250);
    for (let vent = 0; vent < 5; vent++)
      lodPolisi(kotak(g, 0.12, 0.85, 0.10, 0x8b98a8, 4.6 + vent * 0.55, tinggi + 0.85, -b.d / 2 + 0.20));
    // Papan nama band depan, teks utuh di bawah lencana
    kotak(g, b.w + 0.4, 1.15, 0.45, biruPol, 0, tinggi + 0.42, b.d / 2 - 0.02);
    lodPolisi(kotak(g, b.w + 0.52, 0.10, 0.54, biruPol, 0, tinggi + 1.04, b.d / 2 - 0.02), 250);
    tulisan(g, 'KANTOR POLISI', 12, '#ffffff', 0, tinggi + 0.42, b.d / 2 + 0.24);

    // lencanaPerisaiPolisi: mahkota atap berupa lencana perisai tegak —
    // perisai emas, bidang dalam biru kepolisian, bintang emas di tengah,
    // ditopang dua kaki di atas papan nama. Penanda kantor polisi dari jauh.
    const bentukPerisai = (lebar, tinggiP) => {
      const sh = new THREE.Shape();
      sh.moveTo(-lebar / 2, tinggiP / 2);
      sh.lineTo(lebar / 2, tinggiP / 2);
      sh.lineTo(lebar / 2, tinggiP * 0.08);
      sh.quadraticCurveTo(lebar / 2, -tinggiP * 0.28, 0, -tinggiP / 2);
      sh.quadraticCurveTo(-lebar / 2, -tinggiP * 0.28, -lebar / 2, tinggiP * 0.08);
      sh.closePath();
      return sh;
    };
    const zLencana = b.d / 2 - 0.02;
    for (const px of [-0.85, 0.85])
      lodPolisi(kotak(g, 0.18, 0.85, 0.24, 0x39434f, px, tinggi + 1.45, zLencana), 250);
    const perisai = benda(g, new THREE.ExtrudeGeometry(bentukPerisai(2.9, 3.3),
      { depth: 0.30, bevelEnabled: false }), emasPol, 0, tinggi + 3.35, zLencana - 0.15);
    lodPolisi(perisai, 270);
    const perisaiDalam = benda(g, new THREE.ExtrudeGeometry(bentukPerisai(2.35, 2.75),
      { depth: 0.12, bevelEnabled: false }), biruPol, 0, tinggi + 3.35, zLencana + 0.16);
    lodPolisi(perisaiDalam, 270);
    const bentukBintang = new THREE.Shape();
    for (let pt = 0; pt < 10; pt++) {
      const sudut = Math.PI / 2 + pt * Math.PI / 5;
      const rB = pt % 2 ? 0.34 : 0.82;
      const bx = Math.cos(sudut) * rB, by = Math.sin(sudut) * rB;
      if (pt === 0) bentukBintang.moveTo(bx, by); else bentukBintang.lineTo(bx, by);
    }
    bentukBintang.closePath();
    const bintang = benda(g, new THREE.ExtrudeGeometry(bentukBintang,
      { depth: 0.14, bevelEnabled: false }), emasPol, 0, tinggi + 3.45, zLencana + 0.30);
    lodPolisi(bintang, 270);
    tulisan(g, '110', 1.15, '#ffffff', 0, tinggi + 2.35, zLencana + 0.34);

    // antenaRadioPolisi: menara lattice radio komunikasi di sudut kiri
    // atap — empat kaki miring bertemu, palang silang, dish parabola
    // menghadap halaman, lampu beacon merah di puncak.
    const xAnt = -8.6, zAnt = -4.6, yDasarAnt = tinggi + 0.28;
    for (const [ax, az] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
      const kaki = kotak(g, 0.11, 5.4, 0.11, 0x5b6b7d, xAnt + ax * 0.55, yDasarAnt + 2.65, zAnt + az * 0.55);
      kaki.rotation.z = ax * 0.16;
      kaki.rotation.x = -az * 0.16;
      lodPolisi(kaki, 250);
    }
    for (let tingkat = 0; tingkat < 4; tingkat++) {
      const yT = yDasarAnt + 0.9 + tingkat * 1.25;
      const lebarT = 1.55 - tingkat * 0.30;
      lodPolisi(kotak(g, lebarT, 0.09, 0.09, 0x5b6b7d, xAnt, yT, zAnt - lebarT / 2), 250);
      lodPolisi(kotak(g, lebarT, 0.09, 0.09, 0x5b6b7d, xAnt, yT, zAnt + lebarT / 2), 250);
      lodPolisi(kotak(g, 0.09, 0.09, lebarT, 0x5b6b7d, xAnt - lebarT / 2, yT, zAnt), 250);
      lodPolisi(kotak(g, 0.09, 0.09, lebarT, 0x5b6b7d, xAnt + lebarT / 2, yT, zAnt), 250);
    }
    silinder(g, 0.07, 1.7, 0x39434f, xAnt, yDasarAnt + 6.05, zAnt);
    const dish = kerucut(g, 0.95, 0.55, 0xd8dee4, xAnt + 0.55, yDasarAnt + 4.55, zAnt + 0.75);
    dish.rotation.x = Math.PI * 0.72;
    lodPolisi(dish, 250);
    lodPolisi(silinder(g, 0.16, 0.30, warna.merah, xAnt, yDasarAnt + 7.0, zAnt), 250);

    // Tiang bendera halaman depan sayap pelayanan + pagar jeruji halaman
    // hanya di depan sayap sel, gerbang terbuka di jalur mobil patroli.
    silinder(g, 0.09, 6.4, 0xd8dee4, -9.8, 3.2, 10.8);
    lodPolisi(silinder(g, 0.42, 0.35, biruPol, -9.8, 0.18, 10.8));
    const bendera = kotak(g, 1.9, 0.62, 0.05, 0xe0483e, -8.82, 5.95, 10.8);
    lodPolisi(bendera, 250);
    lodPolisi(kotak(g, 1.9, 0.62, 0.05, warna.putih, -8.82, 5.33, 10.8), 250);
    for (const [fx, fw] of [[4.2, 2.0], [9.2, 2.8]]) {
      lodPolisi(kotak(g, fw, 0.10, 0.10, biruPol, fx, 1.48, 10.8));
      lodPolisi(kotak(g, fw, 0.10, 0.10, biruPol, fx, 0.35, 10.8));
      for (let bx = -fw / 2 + 0.18; bx <= fw / 2 - 0.1; bx += 0.36)
        lodPolisi(kotak(g, 0.07, 1.45, 0.07, 0x39434f, fx + bx, 0.78, 10.8));
      for (const ujung of [-1, 1])
        lodPolisi(kotak(g, 0.20, 1.62, 0.20, biruPol, fx + ujung * fw / 2, 0.81, 10.8));
    }
    // Daun gerbang jeruji terbuka miring di tepi celah jalur patroli
    const gerbang = new THREE.Group();
    gerbang.position.set(5.2, 0, 10.8);
    gerbang.rotation.y = -0.85;
    kotak(gerbang, 2.3, 0.09, 0.09, biruPol, 1.15, 1.42, 0);
    kotak(gerbang, 2.3, 0.09, 0.09, biruPol, 1.15, 0.35, 0);
    for (let bx = 0.2; bx <= 2.2; bx += 0.36)
      kotak(gerbang, 0.07, 1.4, 0.07, 0x39434f, bx, 0.75, 0);
    g.add(gerbang);

    // parkirMotorPolisiRapi: petak impound/parkir motor di halaman timur.
    // Koordinatnya sengaja persis slot AI barang bukti: dunia
    // x=158,5 + kolom*1,65 dan z=-169,5 - baris*2,25, rotY=0.
    // Lokal terhadap kantor (145,-183): pusat kolom 13,5..18,45 dan
    // pusat baris 13,5..6,75. Hidung motor menghadap +Z (keluar),
    // sehingga akses selatan dan gang barat tidak tertutup marka/papan.
    const pusatKolomMotorPolisi = [13.5, 15.15, 16.8, 18.45];
    const pusatBarisMotorPolisi = [13.5, 11.25, 9.0, 6.75];
    lodPolisi(kotak(g, 7.2, 0.035, 9.4, 0x39434f, 15.975, 0.115, 10.125), 260);
    for (const gx of [12.675, 14.325, 15.975, 17.625, 19.275]) {
      lodPolisi(kotak(g, 0.09, 0.025, 9.0, warna.putih, gx, 0.14, 10.125), 260);
    }
    for (const gz of [14.625, 12.375, 10.125, 7.875, 5.625]) {
      lodPolisi(kotak(g, 6.6, 0.025, 0.09, gz === 14.625 ? 0xf2c230 : warna.putih,
        15.975, 0.14, gz), 260);
    }
    for (const sx of pusatKolomMotorPolisi) {
      for (const sz of pusatBarisMotorPolisi) {
        // Wheel stop di buritan (-Z); ujung depan tetap bebas keluar +Z.
        lodPolisi(kotak(g, 0.72, 0.10, 0.14, 0x1c2430, sx, 0.17, sz - 0.98), 260);
      }
    }
    // Panah keluar di gang selatan, sejajar arah hidung motor.
    lodPolisi(kotak(g, 0.20, 0.025, 1.15, 0xf2c230, 15.975, 0.14, 15.55), 260);
    const mataPanahMotorPolisi = kotak(g, 0.55, 0.025, 0.55, 0xf2c230, 15.975, 0.14, 16.28);
    mataPanahMotorPolisi.rotation.y = Math.PI / 4;
    lodPolisi(mataPanahMotorPolisi, 260);
    // Papan di kepala timur laut, di luar petak dan gang keluar.
    for (const px of [18.65, 20.75]) {
      lodPolisi(silinder(g, 0.07, 2.35, 0x39434f, px, 1.18, 5.2), 260);
    }
    lodPolisi(kotak(g, 2.7, 0.78, 0.14, biruPol, 19.7, 2.15, 5.2), 260);
    tulisan(g, 'PARKIR MOTOR', 2.45, '#1e3a8a', 19.7, 2.15, 5.29);

    tulisan(g, 'SEL TAHANAN', 3.4, '#1e293b', 6.8, 3.35, -0.1);

    // 4. Penempatan properti meja kerja, komputer, Sel Penjara, Mobil Polisi, & karakter Polisi / Penjahat
    const entitasDunia = [];
    let mobilPolisi = null;
    let mobilPolisiLaluLintas = null;
    let selPenjara = null;
    let polisi = null;
    let polisiLaluLintas = null;
    let penjahat = null;

    if (typeof buatProperti === 'function') {
      // Masing-masing Polisi memiliki meja kerja kepolisian tersendiri (bukan meja kasir supermarket)
      buatProperti('mejaPolisi', THREE, g, { x: -6.2, y: 0.1, z: -2.0, judulMeja: 'MEJA PIKET POLISI', subJudul: 'PATROLI & TAHANAN' });
      buatProperti('mejaPolisi', THREE, g, { x: -2.2, y: 0.1, z: -2.0, judulMeja: 'POLISI LALU LINTAS', subJudul: 'SATLANTAS & LAKA 110', warnaAksen: '#1d4ed8' });
      buatProperti('kursiTunggu', THREE, g, { x: -7.5, y: 0.1, z: 4.2, putarY: Math.PI });
      buatProperti('lampuRuangan', THREE, g, { x: -4.5, y: 6.0, z: 0.5, tinggiTangkai: 1.0 });
      buatProperti('lampuRuangan', THREE, g, { x: 4.5, y: 6.0, z: 0.5, tinggiTangkai: 1.0 });

      selPenjara = buatProperti('selPenjara', THREE, g, { x: 6.8, y: 0.1, z: -2.0, tanpaLOD: true });
      entitasDunia.push(selPenjara);
      mobilPolisi = buatProperti('mobilPolisi', THREE, g, { x: 6.5, y: 0.1, z: 16.5, putarY: 0, tanpaLOD: true });
      mobilPolisiLaluLintas = buatProperti('mobilPolisiLaluLintas', THREE, g, { x: -5.5, y: 0.1, z: 16.5, putarY: 0, tanpaLOD: true });
    }

    if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
      const dtPol = DAFTAR_TOKOH.find(tk => tk.nama === 'Polisi');
      if (dtPol) {
        polisi = buatKarakter(THREE, { ...dtPol, lambai: false });
        const skP = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtPol.tinggi || 1.02) : 0.72;
        polisi.scale.setScalar(skP);
        polisi.position.set(-6.2, 0.1, -2.92);
        polisi.rotation.y = 0;
        polisi.userData.nama = 'Polisi';
        polisi.userData.peranPolisi = true;
        g.add(polisi);
        daftarAktor(polisi);
        entitasDunia.push(polisi);
      }

      const dtPolantas = DAFTAR_TOKOH.find(tk => tk.nama === 'Polisi Lalu Lintas');
      if (dtPolantas) {
        polisiLaluLintas = buatKarakter(THREE, { ...dtPolantas, lambai: false });
        const skPL = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtPolantas.tinggi || 1.02) : 0.72;
        polisiLaluLintas.scale.setScalar(skPL);
        polisiLaluLintas.position.set(-2.2, 0.1, -2.92);
        polisiLaluLintas.rotation.y = 0;
        polisiLaluLintas.userData.nama = 'Polisi Lalu Lintas';
        polisiLaluLintas.userData.peranPolisiLaluLintas = true;
        g.add(polisiLaluLintas);
        daftarAktor(polisiLaluLintas);
        entitasDunia.push(polisiLaluLintas);
      }

      const dtJah = DAFTAR_TOKOH.find(tk => tk.nama === 'Penjahat');
      if (dtJah) {
        penjahat = buatKarakter(THREE, { ...dtJah, lambai: false });
        const skJ = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtJah.tinggi || 1.02) : 0.72;
        penjahat.scale.setScalar(skJ);
        penjahat.position.set(6.6, 0.18, -2.0); // world ~ (151.6, 0.18, -185.0) spawn awal di dalam Sel Penjara seakan baru bebas
        penjahat.rotation.y = 0;
        penjahat.userData.peranPenjahat = true;
        g.add(penjahat);
        daftarAktor(penjahat);
        entitasDunia.push(penjahat);

        // Pasang properti borgol pada pergelangan penjahat (tersembunyi sampai tertangkap polisi)
        const sArm = penjahat.userData && penjahat.userData.sendi && penjahat.userData.sendi.lenganKanan && penjahat.userData.sendi.lenganKanan.siku;
        if (sArm && typeof buatProperti === 'function') {
          const borgolProp = buatProperti('borgol', THREE, sArm, { x: 0.14, y: -0.34, z: 0.05, skala: 1.05, tanpaLOD: true });
          borgolProp.visible = false;
          penjahat.userData.alatBorgol = borgolProp;
        }
      }
    }

    g.userData.entitasDunia = entitasDunia;
    if (!modeEtalase && typeof daftarkanUnitPolisiAI === 'function') {
      const wx = b ? b.x : 145, wz = b ? b.z : -183;
      daftarkanUnitPolisiAI({
        id: 'unit_polisi_utama',
        polisi,
        penjahat,
        mobilPolisi,
        selPenjara,
        posKantorStandby: { x: wx - 6.2, y: 0.1, z: wz - 2.92, rotY: 0 },
        posPintuPolisi: { x: wx, z: wz + 6.8 },
        posMobilAwal: { x: wx + 6.5, y: 0.1, z: wz + 16.5, rotY: 0 },
        posDepanSel: { x: wx + 7.9, y: 0.1, z: wz + 0.6, rotY: Math.PI },
        posSelTahanan: { x: wx + 6.6, y: 0.18, z: wz - 2.0, rotY: 0 },
        posPatroliPenjahatAwal: { x: 64.0, y: 0.1, z: -48.0 }
      });
    }
    if (!modeEtalase && polisiLaluLintas && mobilPolisiLaluLintas && typeof daftarkanPolisiLaluLintas === 'function') {
      const wx = b ? b.x : 145, wz = b ? b.z : -183;
      daftarkanPolisiLaluLintas({
        id: 'polantas_utama',
        polisi: polisiLaluLintas,
        mobilCarrier: mobilPolisiLaluLintas,
        posKantorStandby: { x: wx - 2.2, y: 0.1, z: wz - 2.92, rotY: 0 },
        posPintuPolisi: { x: wx, z: wz + 6.8 },
        posMobilAwal: { x: wx - 5.5, y: 0.1, z: wz + 16.5, rotY: 0 }
      });
    }
  }
});
