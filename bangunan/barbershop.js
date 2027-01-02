// Barbershop realistis berukuran luas (18m x 12m, tinggi 6.8m) dengan ruangan interior lengkap:
// pintu geser kaca otomatis, 2 tiang Barber Pole berputar, 2 stasiun cermin + kursi cukur hidrolik,
// meja rias + alat cukur listrik, tumpukan rambut di lantai, area tunggu + majalah + terminal colokan 4 lubang berkabel,
// lampu gantung ruangan otonom, poster model rambut (Botak), hiasan dinding, NPC Tukang Cukur, serta area parkir mobil & motor.
// Queue anti-templating #4 (2027-01-02): identifikasi = tempat pangkas rambut pria;
// blok helper seragam (panel/plinth/bracket/ventilasi/lis + bevel/cornice/atap
// bertingkat/kolom/sirip/bukaan inset) dan atap dobel dihapus. Siluet lahir dari
// fungsi cukur itu sendiri — mahkota atap sisir raksasa (gigiSisirAtap) +
// gunting silang (guntingRaksasaFasad) di atas papan nama, awning bergaris
// merah-krem khas barber pole ber-valance scallop di atas pintu, tiang sudut
// fasad bergaris diagonal merah-putih-biru, jendela lengkung samping sejajar
// stasiun cermin, skylight miring di atas stasiun cukur, dan pintu servis
// belakang ber-awning garis kecil. Satu dak parapet asli, tanpa atap tumpuk.

tambahBangunan({
  nama: 'Barbershop',
  tinggiPapan: 15,
  jenis: 'barbershop',
  rencana({ tambahRuangan, rintangan, tambahKolisi3D }) {
    const x = 84, z = -35;
    const w = 18, d = 12, tinggi = 6.8, lp = 4.2, tp = 4.6;
    const meta = { punya3D: true };

    tambahRuangan('barbershop', x, z, w, d, {
      namaRuangan: 'Barbershop',
      tebalDinding: 0.4,
      lebarPintu: lp,
      tinggiDinding: tinggi,
      tinggiPintu: tp
    });

    // Kanopi kaca & papan nama di atas pintu masuk
    tambahKolisi3D(x, 4.95, z + d / 2 + 0.9, 6.2, 0.35, 1.8, { kategori: 'bangunan' });

    // Objek interior ruangan: meja rias kiri, kolisi bertingkat 2 kursi cukur (dudukan & sandaran belakang terpisah),
    // meja pajangan belakang, wadah bank rambut, sapu & pengki, kursi tunggu 3 dudukan (dudukan, sandaran, & ujung lengan terpisah), meja majalah
    const objekInterior = [
      [x - 8.05, z - 0.5, 0.82, 6.4, 1.05],   // meja rias & cermin sisi kiri
      [x - 6.24, z - 2.4, 0.54, 0.54, 0.58, 0.10],  // dasar & jok kursi cukur utama di lantai terlihat y=0,10
      [x - 5.88, z - 2.4, 0.14, 0.54, 1.24, 0.10],  // sandaran belakang kursi cukur utama
      [x - 6.24, z + 1.4, 0.54, 0.54, 0.58, 0.10],  // dasar & jok kursi cukur 2
      [x - 5.88, z + 1.4, 0.14, 0.54, 1.24, 0.10],  // sandaran belakang kursi cukur 2
      [x + 0.0, z - 5.05, 4.6, 0.80, 1.05],   // meja pajangan handuk & perlengkapan belakang
      [x - 3.4, z - 4.95, 0.58, 0.58, 1.22],  // wadah Bank Rambut sisi kiri belakang
      [x + 7.34, z - 0.8, 0.52, 2.20, 0.47],  // jok bantalan kursi tunggu (karakter duduk di atas y=0.58)
      [x + 7.69, z - 0.8, 0.14, 2.20, 1.05],  // sandaran belakang kursi tunggu
      [x + 7.34, z - 1.98, 0.52, 0.14, 0.66], // sandaran tangan ujung utara kursi tunggu
      [x + 7.34, z + 0.38, 0.52, 0.14, 0.66], // sandaran tangan ujung selatan kursi tunggu
      [x + 7.4, z + 1.6, 0.85, 0.85, 0.72]    // meja tunggu & majalah
    ];
    for (const [ox, oz, ow, od, oh, oy = 0.1] of objekInterior) {
      rintangan.push([ox, oz, ow, od, meta]);
      tambahKolisi3D(ox, oy, oz, ow, oh, od);
    }

    // 2 Barber Pole klasik berputar kiri & kanan pintu
    for (const sx of [-3.6, 3.6]) {
      rintangan.push([x + sx, z + d / 2 + 0.35, 0.48, 0.48, meta]);
      tambahKolisi3D(x + sx, 0.1, z + d / 2 + 0.35, 0.48, 2.75, 0.48);
    }

    // Pendaftaran tempat duduk interaktif: Kursi Cukur (untuk proses cukur rambut) & Kursi Tunggu
    if (typeof tambahTempatDuduk === 'function') {
      tambahTempatDuduk({
        id: 'barbershop_kursi_cukur',
        nama: 'Kursi Cukur Barbershop',
        pose: 'duduk_cukur',
        x: x - 6.26,
        y: 0.70,
        yDasar: 0.10,
        z: z - 2.4,
        rotY: -Math.PI / 2,
        radius: 2.8,
        kursi: [
          {
            x: x - 6.26, y: 0.70, z: z - 2.4, rotY: -Math.PI / 2,
            asal: { x: x - 5.15, y: 0.12, z: z - 2.4, rotY: -Math.PI / 2 }
          },
          {
            x: x - 6.26, y: 0.70, z: z + 1.4, rotY: -Math.PI / 2,
            asal: { x: x - 5.15, y: 0.12, z: z + 1.4, rotY: -Math.PI / 2 }
          }
        ]
      });
      tambahTempatDuduk({
        id: 'barbershop_kursi_tunggu',
        nama: 'Kursi Tunggu Barbershop',
        pose: 'duduk_tunggu',
        x: x + 7.28,
        y: 0.34,
        yDasar: 0.1,
        z: z - 0.8,
        rotY: -Math.PI / 2,
        radius: 2.9,
        kursi: [-1.50, -0.8, -0.10].map(kz => ({
          x: x + 7.28, y: 0.34, z: z + kz, rotY: -Math.PI / 2,
          asal: { x: x + 6.1, y: 0.1, z: z + kz, rotY: -Math.PI / 2 }
        }))
      });
    }

    // Kolisi 3D area parkir Barbershop di depan bangunan (zp = z + 12.8 = -22.2)
    const zp = z + 12.8;
    const objekParkir = [
      [x + 9.0, zp + 2.1, 1.98, 4.3, 1.58],  // mobil terparkir sisi kanan
      [x - 6.0, zp + 5.5, 0.55, 0.55, 2.75], // rambu parkir motor
      [x + 6.9, zp + 5.5, 0.55, 0.55, 2.75], // rambu parkir mobil
      [x - 3.2, zp - 5.2, 0.9, 0.9, 1.7],    // pot tanaman kiri pintu
      [x + 3.2, zp - 5.2, 0.9, 0.9, 1.7],    // pot tanaman kanan pintu
      [x - 10.8, zp - 5.0, 0.65, 0.65, 5.2], // tiang lampu parkir kiri
      [x + 10.8, zp - 5.0, 0.65, 0.65, 5.2]  // tiang lampu parkir kanan
    ];
    for (const [px, pz, pw, pd, ph] of objekParkir) {
      rintangan.push([px, pz, pw, pd, meta]);
      tambahKolisi3D(px, 0.05, pz, pw, ph, pd);
    }
    // Atap & 4 tiang kanopi parkir motor barbershop
    tambahKolisi3D(x - 6.0, 2.66, zp + 1.6, 4.7, 0.22, 4.3, { kategori: 'bangunan' });
    for (const tx of [x - 8.0, x - 4.0]) {
      for (const tz of [zp - 0.2, zp + 3.4]) {
        tambahKolisi3D(tx, 0.05, tz, 0.24, 2.7, 0.24, { kategori: 'objek' });
      }
    }
    // Lantai aspal (0.18m = 0.11 + 0.07) & trotoar parkir barbershop (0.23m = 0.11 + 0.12) agar kaki & tubuh tidak tembus aspal
    tambahKolisi3D(x, 0.02, zp, 24.0, 0.16, 12.6, { kategori: 'lantai' });
    tambahKolisi3D(x, 0.03, zp - 5.2, 24.0, 0.20, 2.2, { kategori: 'lantai' });
  },
  buat(g, b, { THREE, modeEtalase, kotak, kotakKaca, tabung, benda, tulisan, warna, daftarPintu, daftarAktor }) {
    const t = b.tebalDinding || 0.4;
    const lp = b.lebarPintu || 4.2;
    const tp = b.tinggiPintu || 4.6;
    const tinggi = b.tinggiDinding || 6.8;
    const segDepan = (b.w - lp) / 2;
    const dindingGelap = 0x263445;
    const dindingDalam = 0xf1ede4;
    const kayuHangat = 0x6b442a;
    const marmer = 0xf4f4f6;
    // Detail kecil khas barbershop ber-LOD agar tidak menambah draw call jauh;
    // siluet utama (sisir/gunting/awning) tetap terbaca dari kejauhan.
    const lodBarber = (o, jarak = 215) => {
      if (o && !modeEtalase) { o.userData.jarakLOD = jarak; o.castShadow = false; }
      return o;
    };

    // 1. Lantai papan kayu hangat bersih beralur + karpet tengah merah klasik
    kotak(g, b.w - 0.2, 0.08, b.d - 0.2, 0x7c5a3c, 0, 0.04, 0); // permukaan lantai tepat y=0,10 sama dengan kaki kursi & tukang cukur
    for (let ix = -8.25; ix <= 8.25; ix += 1.1) {
      const terang = Math.round((ix + 8.25) / 1.1) % 2 === 0;
      kotak(g, 1.04, 0.016, b.d - 0.5, terang ? 0xa67c52 : 0x8f6844, ix, 0.092, 0);
    }
    for (let iz = -4.4; iz <= 4.4; iz += 2.2) {
      kotak(g, b.w - 0.6, 0.018, 0.05, 0x6e4f33, 0, 0.094, iz); // sambungan papan
    }
    kotak(g, 7.6, 0.022, 5.6, 0x8c2f2f, 0.4, 0.098, -0.3); // karpet tengah
    kotak(g, 7.0, 0.024, 5.0, 0xa83a34, 0.4, 0.099, -0.3);
    kotak(g, 6.2, 0.026, 4.2, 0x8c2f2f, 0.4, 0.100, -0.3);
    kotak(g, lp - 0.4, 0.025, 1.2, 0x1e293b, 0, 0.098, b.d / 2 - 1.0); // keset pintu masuk

    // 2. Dinding bersih krem, panel bawah hijau tua klasik, lis kuningan & garis aksen merah
    const panelBawah = 0x1f4d3f;
    const kuningan = 0xc9a24b;
    kotak(g, b.w, tinggi, t, dindingGelap, 0, tinggi / 2, -b.d / 2 + t / 2);
    kotak(g, b.w - 0.6, tinggi - 0.5, 0.05, dindingDalam, 0, tinggi / 2, -b.d / 2 + t + 0.02);
    kotak(g, b.w - 0.6, 1.15, 0.07, panelBawah, 0, 0.62, -b.d / 2 + t + 0.04);
    kotak(g, b.w - 0.6, 0.07, 0.09, kuningan, 0, 1.23, -b.d / 2 + t + 0.04);
    kotak(g, b.w - 0.6, 0.16, 0.06, 0xa83a34, 0, 4.35, -b.d / 2 + t + 0.03);
    for (let px = -6; px <= 6; px += 3) {
      kotak(g, 0.07, 1.0, 0.09, 0x2a6350, px, 0.62, -b.d / 2 + t + 0.05); // tiang panel
    }

    for (const s of [-1, 1]) {
      const xd = s * (b.w / 2 - t / 2);
      kotak(g, t, tinggi, b.d, dindingGelap, xd, tinggi / 2, 0);
      kotak(g, 0.05, tinggi - 0.5, b.d - 0.6, dindingDalam, xd - s * (t * 0.5 + 0.02), tinggi / 2, 0);
      kotak(g, 0.07, 1.15, b.d - 0.6, panelBawah, xd - s * (t * 0.5 + 0.04), 0.62, 0);
      kotak(g, 0.09, 0.07, b.d - 0.6, kuningan, xd - s * (t * 0.5 + 0.04), 1.23, 0);
      kotak(g, 0.06, 0.16, b.d - 0.6, 0xa83a34, xd - s * (t * 0.5 + 0.03), 4.35, 0);
    }

    // 3. Fasad depan kaca etalase lebar + kusen pintu kaca tengah + papan nama BARBERSHOP
    for (const s of [-1, 1]) {
      const xc = s * (lp / 2 + segDepan / 2);
      const zd = b.d / 2 - t / 2;
      kotak(g, segDepan, 1.15, t, dindingGelap, xc, 0.58, zd);
      kotak(g, segDepan, tinggi - tp, t, dindingGelap, xc, (tinggi + tp) / 2, zd);
      kotak(g, 0.9, tinggi, t, dindingGelap, s * (b.w / 2 - 0.45), tinggi / 2, zd);
      kotak(g, 0.45, tinggi, t, dindingGelap, s * (lp / 2 + 0.22), tinggi / 2, zd);
      const lebarJen = segDepan - 1.35;
      const xJen = s * (lp / 2 + 0.45 + lebarJen / 2);
      kotakKaca(g, lebarJen, tp - 1.15, 0.12, warna.kaca, 0.34, xJen, (tp + 1.15) / 2, zd);
      kotak(g, lebarJen + 0.08, 0.12, t + 0.05, warna.gelap, xJen, 1.15, zd);
      kotak(g, lebarJen + 0.08, 0.12, t + 0.05, warna.gelap, xJen, tp, zd);
    }

    // Fasad khas barbershop (queue #4, bukan panel tempel seragam):
    // dado hijau klasik bawah etalase bertrim kuningan + garis merah,
    // plinth batu gelap, poster harga/jam buka di kaca etalase, dan
    // tiang sudut bergaris diagonal merah-putih-biru seperti barber pole
    // yang diratakan ke fasad. Celah pintu geser tetap bebas.
    for (const s of [-1, 1]) {
      const xcDado = s * (lp / 2 + segDepan / 2);
      lodBarber(kotak(g, segDepan - 0.9, 0.92, 0.07, panelBawah, xcDado, 0.58, b.d / 2 + 0.03));
      lodBarber(kotak(g, segDepan - 0.9, 0.07, 0.10, kuningan, xcDado, 1.07, b.d / 2 + 0.04));
      lodBarber(kotak(g, segDepan - 0.9, 0.09, 0.09, 0xa83a34, xcDado, 0.20, b.d / 2 + 0.04));
      for (let px = -2; px <= 2; px++) {
        lodBarber(kotak(g, 0.07, 0.80, 0.10, 0x2a6350, xcDado + px * 1.18, 0.58, b.d / 2 + 0.05));
      }
      lodBarber(kotak(g, segDepan - 0.4, 0.30, 0.22, 0x2f3e52, xcDado, 0.15, b.d / 2 + 0.06));
      lodBarber(kotak(g, segDepan - 0.4, 0.06, 0.26, kuningan, xcDado, 0.33, b.d / 2 + 0.06));
      // Lubang angin bulat berbingkai kuningan di band atas etalase
      for (let vx = -1; vx <= 1; vx++) {
        const ringAngin = benda(g, new THREE.TorusGeometry(0.17, 0.045, 8, 18), kuningan,
          xcDado + vx * 1.7, 5.85, b.d / 2 + 0.05);
        lodBarber(ringAngin);
        const lubangAngin = tabung(g, 0.15, 0.15, 0.06, 14, 0x131d29, xcDado + vx * 1.7, 5.85, b.d / 2 + 0.03);
        lubangAngin.rotation.x = Math.PI / 2;
        lodBarber(lubangAngin);
      }
      // Tiang sudut fasad bergaris diagonal barber pole
      const xSudut = s * (b.w / 2 - 0.45);
      kotak(g, 0.92, tinggi, 0.16, panelBawah, xSudut, tinggi / 2, b.d / 2 + 0.05);
      const warnaGarisSudut = [0xa83a34, 0xf1ede4, 0x2f6fb3, 0xf1ede4];
      for (let gi = 0; gi < 11; gi++) {
        const garis = kotak(g, 0.98, 0.24, 0.07, warnaGarisSudut[gi % 4],
          xSudut, 0.55 + gi * 0.56, b.d / 2 + 0.15);
        garis.rotation.z = s * 0.55;
        lodBarber(garis, 240);
      }
      lodBarber(kotak(g, 1.02, 0.16, 0.24, kuningan, xSudut, tinggi - 0.08, b.d / 2 + 0.07));
      lodBarber(kotak(g, 1.02, 0.22, 0.24, 0x2f3e52, xSudut, 0.11, b.d / 2 + 0.07));
    }
    // Poster etalase: harga pangkas (kiri) & jam buka (kanan) di kaca
    tulisan(g, 'PANGKAS 25RB', 2.5, '#1f4d3f', -5.3, 2.05, b.d / 2 - 0.08);
    tulisan(g, 'BUKA 09-21', 2.5, '#8c2f2f', 5.3, 2.05, b.d / 2 - 0.08);
    // Anak tangga marmer di depan pintu geser, rata lantai interior
    kotak(g, lp + 0.7, 0.10, 0.95, marmer, 0, 0.05, b.d / 2 + 0.45);
    lodBarber(kotak(g, lp + 0.7, 0.05, 0.10, kuningan, 0, 0.10, b.d / 2 + 0.90));

    const zPintu = b.d / 2 - t / 2;
    const tinggiAmbang = tinggi - tp;
    kotak(g, lp + 0.2, tinggiAmbang, t, dindingGelap, 0, tp + tinggiAmbang / 2, zPintu);
    kotak(g, lp + 0.3, 0.18, t + 0.10, warna.gelap, 0, tp, zPintu);
    const lampuSensor = kotak(g, 0.42, 0.12, 0.20, 0xe0483e, 0, tp + 0.20, zPintu + 0.14);

    // Pintu geser kaca fungsional kiri & kanan
    const buatDaun = () => {
      const daun = new THREE.Group();
      const ld = lp / 2;
      const td = tp - 0.1;
      kotakKaca(daun, ld - 0.20, td - 0.2, 0.08, warna.kaca, 0.44, 0, td / 2 + 0.08, 0);
      kotak(daun, ld, 0.14, 0.13, warna.gelap, 0, 0.12, 0);
      kotak(daun, ld, 0.14, 0.13, warna.gelap, 0, td, 0);
      for (const s of [-1, 1]) kotak(daun, 0.11, td, 0.13, warna.gelap, s * (ld / 2 - 0.06), td / 2 + 0.05, 0);
      kotak(daun, 0.07, 0.72, 0.16, 0xd8dee4, 0, 1.62, 0.07);
      g.add(daun);
      return daun;
    };
    const daunKiri = buatDaun();
    const daunKanan = buatDaun();
    daunKiri.position.set(-lp / 4, 0, zPintu);
    daunKanan.position.set(lp / 4, 0, zPintu);
    daftarPintu({
      nama: 'Pintu Barbershop',
      jenisGerak: 'geser',
      xDunia: b.x,
      zDunia: b.z + zPintu,
      lebar: lp,
      tinggi: tp,
      tebal: 0.6,
      daunKiri,
      daunKanan,
      geserMax: 1.95,
      lampu: lampuSensor
    });

    // Satu dak parapet asli (queue #4): slab dak tipis + parapet rendah
    // keliling hijau tua, papan nama depan, lalu mahkota sisir + gunting.
    // Tidak ada atap bertingkat tumpuk di atasnya lagi.
    kotak(g, b.w + 0.34, 0.20, b.d + 0.34, kayuHangat, 0, tinggi - 0.10, 0); // fascia kayu keliling
    kotak(g, b.w + 0.22, 0.42, b.d + 0.22, 0x4b5563, 0, -0.12, 0); // plint pondasi diturunkan: permukaan atas y=0,09 di bawah lantai kayu y=0,10, tidak menembus interior
    const dakBarber = kotak(g, b.w + 0.40, 0.28, b.d + 0.40, 0x2f3e52, 0, tinggi + 0.14, 0);
    if (!modeEtalase && typeof daftarkanAtapTopdown === 'function') daftarkanAtapTopdown(dakBarber);
    for (const sx of [-1, 1]) {
      kotak(g, 0.34, 0.62, b.d + 0.40, panelBawah, sx * (b.w / 2 + 0.03), tinggi + 0.59, 0);
      lodBarber(kotak(g, 0.44, 0.09, b.d + 0.50, kuningan, sx * (b.w / 2 + 0.03), tinggi + 0.94, 0), 240);
    }
    kotak(g, b.w + 0.40, 0.62, 0.34, panelBawah, 0, tinggi + 0.59, -b.d / 2 - 0.03);
    lodBarber(kotak(g, b.w + 0.50, 0.09, 0.44, kuningan, 0, tinggi + 0.94, -b.d / 2 - 0.03), 240);
    // Papan nama depan: band gelap setinggi huruf, trim kuningan atas-bawah,
    // teks BARBERSHOP utuh tidak tertutup sisir/gunting di atasnya.
    kotak(g, b.w + 0.40, 1.70, 0.45, dindingGelap, 0, tinggi + 0.35, b.d / 2 - 0.05);
    lodBarber(kotak(g, b.w + 0.52, 0.10, 0.54, kuningan, 0, tinggi + 1.24, b.d / 2 - 0.05), 240);
    lodBarber(kotak(g, b.w + 0.52, 0.10, 0.54, kuningan, 0, tinggi - 0.54, b.d / 2 - 0.05), 240);
    tulisan(g, 'BARBERSHOP', 8.6, '#131d29', 0, tinggi + 0.35, b.d / 2 + 0.20);

    // gigiSisirAtap: sisir cukur raksasa sebagai mahkota atap — punggung
    // sisir memanjang di atas papan nama, gigi-gigi hijau tua berujung
    // kuningan menjulang; terbaca sebagai penanda barbershop dari jauh.
    const zSisir = b.d / 2 - 0.05;
    for (const pxSisir of [-6.8, -0.9, 5.0]) {
      lodBarber(kotak(g, 0.18, 0.42, 0.24, 0x2f3e52, pxSisir, tinggi + 1.42, zSisir), 240);
    }
    kotak(g, 13.6, 0.36, 0.30, panelBawah, -0.9, tinggi + 1.80, zSisir); // punggung sisir
    lodBarber(kotak(g, 13.6, 0.09, 0.36, kuningan, -0.9, tinggi + 2.02, zSisir), 260);
    for (let gx = -7.35; gx <= 5.60; gx += 0.62) {
      lodBarber(kotak(g, 0.20, 0.98, 0.22, panelBawah, gx, tinggi + 2.52, zSisir), 260);
      lodBarber(kotak(g, 0.24, 0.15, 0.26, kuningan, gx, tinggi + 3.06, zSisir), 260);
    }
    // guntingRaksasaFasad: gunting silang di ujung kanan papan nama —
    // dua bilah baja menyilang, poros kuningan, cincin pegangan di bawah.
    const xGunting = 7.35, yPoros = tinggi + 2.05;
    lodBarber(kotak(g, 0.18, 0.85, 0.24, 0x2f3e52, xGunting, tinggi + 1.55, zSisir), 240);
    for (const sBilah of [-1, 1]) {
      const bilah = kotak(g, 0.17, 2.45, 0.09, 0xd8dee4, xGunting, yPoros + 0.42, zSisir);
      bilah.rotation.z = sBilah * 0.40;
      const gagang = kotak(g, 0.14, 1.05, 0.09, 0x9aa7b4, xGunting + sBilah * 0.34, yPoros - 0.52, zSisir);
      gagang.rotation.z = -sBilah * 0.40;
      const cincin = benda(g, new THREE.TorusGeometry(0.34, 0.075, 8, 20), kuningan,
        xGunting + sBilah * 0.66, yPoros - 1.12, zSisir);
      lodBarber(cincin, 260);
    }
    const porosGunting = tabung(g, 0.13, 0.13, 0.20, 14, kuningan, xGunting, yPoros, zSisir);
    porosGunting.rotation.x = Math.PI / 2;
    lodBarber(porosGunting, 260);

    // Skylight miring di atas stasiun cukur kiri (cahaya alami ke cermin)
    // + turbin ventilasi dak belakang kanan — fungsi ruang cukur, bukan
    // massa atap generik.
    kotak(g, 3.4, 0.42, 4.9, panelBawah, -5.4, tinggi + 0.49, -0.5); // curb skylight
    const rangkaSkylight = kotak(g, 3.3, 0.14, 4.8, kayuHangat, -5.4, tinggi + 0.82, -0.5);
    rangkaSkylight.rotation.z = 0.16;
    const kacaSkylight = kotakKaca(g, 3.0, 0.08, 4.5, warna.kaca, 0.42, -5.4, tinggi + 0.92, -0.5);
    kacaSkylight.rotation.z = 0.16;
    for (const mz of [-2.0, -0.5, 1.0]) {
      const mullionSky = kotak(g, 3.1, 0.07, 0.09, kayuHangat, -5.4, tinggi + 0.97, mz);
      mullionSky.rotation.z = 0.16;
      lodBarber(mullionSky, 230);
    }
    tabung(g, 0.40, 0.46, 0.75, 14, 0x64748b, 5.9, tinggi + 0.65, -3.9);
    const turbinVent = benda(g, new THREE.SphereGeometry(0.56, 14, 10), 0x94a3b8, 5.9, tinggi + 1.22, -3.9);
    turbinVent.scale.set(1, 0.78, 1);
    lodBarber(benda(g, new THREE.ConeGeometry(0.34, 0.42, 14), kuningan, 5.9, tinggi + 1.78, -3.9), 230);

    // Jendela lengkung dinding samping sejajar stasiun cermin (kiri) &
    // area tunggu (kanan): bingkai hijau tua, kaca, mullion kuningan,
    // ambang marmer. Bukan sirip/bukaan inset seragam.
    for (const sx of [-1, 1]) {
      for (const zJendela of [-2.4, 1.4]) {
        const xJendela = sx * (b.w / 2 + 0.04);
        kotak(g, 0.14, 2.55, 1.72, panelBawah, xJendela, 3.35, zJendela);
        const lengkungBingkai = tabung(g, 0.86, 0.86, 0.14, 18, panelBawah, xJendela, 4.62, zJendela);
        lengkungBingkai.rotation.z = Math.PI / 2;
        kotakKaca(g, 0.10, 2.35, 1.48, warna.kaca, 0.40, sx * (b.w / 2 + 0.09), 3.35, zJendela);
        const lengkungKaca = tabung(g, 0.74, 0.74, 0.10, 18, warna.kaca, sx * (b.w / 2 + 0.09), 4.62, zJendela);
        lengkungKaca.rotation.z = Math.PI / 2;
        lodBarber(kotak(g, 0.08, 2.9, 0.08, kuningan, sx * (b.w / 2 + 0.13), 3.65, zJendela));
        lodBarber(kotak(g, 0.08, 0.08, 1.48, kuningan, sx * (b.w / 2 + 0.13), 3.35, zJendela));
        lodBarber(kotak(g, 0.30, 0.12, 1.95, marmer, sx * (b.w / 2 + 0.10), 2.02, zJendela));
      }
      // Garis aksen merah + trim kuningan memanjang dinding samping
      lodBarber(kotak(g, 0.07, 0.16, b.d - 0.6, 0xa83a34, sx * (b.w / 2 + 0.04), 5.85, 0), 230);
      lodBarber(kotak(g, 0.07, 0.07, b.d - 0.6, kuningan, sx * (b.w / 2 + 0.04), 1.55, 0), 230);
    }
    // Dinding belakang: jendela lengkung kecil + pintu servis ber-awning
    // garis kecil (motif awning depan diperkecil, khas bangunan ini saja).
    kotak(g, 1.72, 2.55, 0.14, panelBawah, -4.6, 3.35, -b.d / 2 - 0.04);
    const lengkungBelakang = tabung(g, 0.86, 0.86, 0.14, 18, panelBawah, -4.6, 4.62, -b.d / 2 - 0.04);
    lengkungBelakang.rotation.x = Math.PI / 2;
    kotakKaca(g, 1.48, 2.35, 0.10, warna.kaca, 0.40, -4.6, 3.35, -b.d / 2 - 0.09);
    const lengkungKacaBelakang = tabung(g, 0.74, 0.74, 0.10, 18, warna.kaca, -4.6, 4.62, -b.d / 2 - 0.09);
    lengkungKacaBelakang.rotation.x = Math.PI / 2;
    lodBarber(kotak(g, 1.95, 0.12, 0.30, marmer, -4.6, 2.02, -b.d / 2 - 0.10));
    kotak(g, 1.34, 2.62, 0.16, kuningan, 5.5, 1.31, -b.d / 2 - 0.05);
    kotak(g, 1.14, 2.44, 0.14, panelBawah, 5.5, 1.22, -b.d / 2 - 0.09);
    kotakKaca(g, 0.62, 0.85, 0.08, warna.kaca, 0.42, 5.5, 1.85, -b.d / 2 - 0.15);
    lodBarber(tabung(g, 0.035, 0.035, 0.42, 8, kuningan, 5.02, 1.15, -b.d / 2 - 0.20));
    for (let ai = 0; ai < 3; ai++) {
      const awningServis = kotak(g, 0.62, 0.07, 1.05, ai % 2 ? 0xf1ede4 : 0xa83a34,
        4.88 + ai * 0.62, 2.86, -b.d / 2 - 0.52);
      awningServis.rotation.x = -0.30;
      lodBarber(awningServis, 230);
    }

    // Awning bergaris merah-krem khas barber di atas pintu geser:
    // bidang miring berstrip, valance scallop di tepi depan, strut baja
    // diagonal ke fasad. Envelope sama dengan kolisi kanopi lama.
    for (let ai = 0; ai < 8; ai++) {
      const warnaStrip = ai % 2 ? 0xf1ede4 : 0xa83a34;
      const stripAwning = kotak(g, 0.80, 0.08, 2.05, warnaStrip,
        -2.8 + ai * 0.80, 5.16, b.d / 2 + 0.86);
      stripAwning.rotation.x = 0.30;
      lodBarber(stripAwning, 260);
      lodBarber(kotak(g, 0.80, 0.34, 0.06, warnaStrip, -2.8 + ai * 0.80, 4.70, b.d / 2 + 1.80), 260);
      const scallop = tabung(g, 0.40, 0.40, 0.06, 16, warnaStrip, -2.8 + ai * 0.80, 4.53, b.d / 2 + 1.80);
      scallop.rotation.x = Math.PI / 2;
      lodBarber(scallop, 260);
    }
    for (const sx of [-1, 1]) {
      const strutAwning = tabung(g, 0.035, 0.035, 1.65, 8, 0x2f3e52, sx * 2.95, 4.58, b.d / 2 + 0.82);
      strutAwning.rotation.x = 1.29;
      lodBarber(strutAwning, 230);
      // Lampu dinding kuningan mengapit pintu, kap kerucut + bohlam hangat
      lodBarber(kotak(g, 0.10, 0.42, 0.10, kuningan, sx * 2.72, 3.72, b.d / 2 + 0.10));
      lodBarber(benda(g, new THREE.ConeGeometry(0.24, 0.26, 14), panelBawah, sx * 2.72, 3.98, b.d / 2 + 0.24));
      lodBarber(tabung(g, 0.075, 0.075, 0.14, 10, 0xffe3a3, sx * 2.72, 3.82, b.d / 2 + 0.24));
    }

    // 4. Dua Barber Pole klasik silinder kaca spiral merah-putih-biru dari file properti barber_pole.js
    const tiangBarberList = [];
    if (typeof buatProperti === 'function') {
      for (const sx of [-3.6, 3.6]) {
        const pole = buatProperti('barberPole', THREE, g, { x: sx, y: 0.1, z: b.d / 2 + 0.35 });
        if (pole && pole.userData && pole.userData.barberPole && pole.userData.barberPole.putar) {
          tiangBarberList.push(pole.userData.barberPole.putar);
        }
      }
    }

    // 5. Stasiun Cermin Cukur (sisi kiri), Meja Pajangan Belakang, & Meja Majalah Tunggu (sisi kanan)
    kotak(g, 0.80, 0.92, 6.4, kayuHangat, -8.05, 0.56, -0.5);
    kotak(g, 0.86, 0.08, 6.5, marmer, -8.05, 1.04, -0.5);
    // Laci & pintu kabinet meja stasiun berpegangan kuningan, rapi sejajar
    for (const lz of [-3.1, -1.7, 0.7, 2.1]) {
      kotak(g, 0.04, 0.34, 1.15, 0x7d5133, -7.63, 0.78, lz);
      kotak(g, 0.04, 0.42, 1.15, 0x7d5133, -7.63, 0.34, lz);
      tabung(g, 0.018, 0.018, 0.34, 8, 0xc9a24b, -7.59, 0.78, lz).rotation.x = Math.PI / 2;
      tabung(g, 0.018, 0.018, 0.34, 8, 0xc9a24b, -7.59, 0.34, lz).rotation.x = Math.PI / 2;
    }
    for (const cz of [-2.4, 1.4]) {
      // Cermin besar terang berbingkai kayu gelap, kilau diagonal, deret lampu bohlam hangat
      kotak(g, 0.10, 2.45, 2.45, 0x3f2718, -8.52, 2.42, cz);
      kotak(g, 0.05, 2.25, 2.25, 0xeaf6fb, -8.46, 2.42, cz);
      kotak(g, 0.03, 2.05, 2.05, 0xcfe9f4, -8.43, 2.42, cz);
      for (const [sy, sz, sl] of [[2.85, cz - 0.45, 1.5], [2.05, cz + 0.55, 1.1]]) {
        const kilau = kotak(g, 0.02, 0.16, sl, 0xffffff, -8.40, sy, sz);
        kilau.rotation.x = 0.7;
      }
      for (let bIdx = -2; bIdx <= 2; bIdx++) {
        tabung(g, 0.055, 0.055, 0.07, 10, 0xffe3a3, -8.38, 3.78, cz + bIdx * 0.48).rotation.z = Math.PI / 2;
        tabung(g, 0.055, 0.055, 0.07, 10, 0xffe3a3, -8.38, 1.16, cz + bIdx * 0.48).rotation.z = Math.PI / 2;
      }
      // Peralatan rapi di meja tiap stasiun: botol semprot, jar pomade, tumpukan handuk, wadah sisir
      tabung(g, 0.055, 0.065, 0.24, 12, 0x0ea5e9, -8.25, 1.20, cz - 0.72);
      kotak(g, 0.05, 0.05, 0.16, 0x1f242c, -8.25, 1.35, cz - 0.66);
      tabung(g, 0.075, 0.075, 0.09, 12, 0x111827, -8.28, 1.125, cz + 0.62);
      tabung(g, 0.078, 0.078, 0.025, 12, 0xc9a24b, -8.28, 1.18, cz + 0.62);
      kotak(g, 0.34, 0.07, 0.26, 0xf8fafc, -8.05, 1.115, cz + 0.85);
      kotak(g, 0.32, 0.07, 0.24, 0xbfd9e8, -8.05, 1.185, cz + 0.85);
      tabung(g, 0.06, 0.05, 0.16, 12, 0x374151, -7.82, 1.16, cz - 0.85);
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        kotak(g, 0.015, 0.22, 0.05, 0x11151b, -7.82, 1.32, cz - 0.89 + sIdx * 0.045).rotation.z = -0.12 + sIdx * 0.12;
      }
    }
    kotak(g, 4.4, 0.92, 0.76, kayuHangat, 0.0, 0.56, -5.12);
    kotak(g, 4.5, 0.08, 0.82, marmer, 0.0, 1.04, -5.12);
    for (const lz of [-1.5, 0, 1.5]) {
      kotak(g, 1.2, 0.62, 0.04, 0x7d5133, lz, 0.52, -4.72);
      tabung(g, 0.018, 0.018, 0.4, 8, 0xc9a24b, lz, 0.52, -4.68).rotation.z = Math.PI / 2;
    }
    const warnaHanduk = [0xf8fafc, 0xbfd9e8, 0xf3d9c8, 0xd8ecd8];
    for (let h = 0; h < 4; h++) kotak(g, 0.42, 0.14, 0.34, warnaHanduk[h], -1.65 + h * 0.52, 1.15, -5.10); // lipatan handuk bersih
    // Rak produk dua tingkat di dinding belakang: botol tonik & jar pomade berderet rapi
    const warnaProduk = [0x0ea5e9, 0xd97706, 0x16a34a, 0xb91c1c, 0x6d28d9, 0x0f766e];
    for (const ry of [1.85, 2.55]) {
      kotak(g, 4.2, 0.06, 0.34, kayuHangat, 0.6, ry, -5.38);
      for (const bx of [-1.2, 2.4]) kotak(g, 0.06, 0.22, 0.28, 0x1f242c, bx, ry - 0.14, -5.40);
      for (let pIdx = 0; pIdx < 9; pIdx++) {
        const px = -1.15 + pIdx * 0.44;
        if (pIdx % 2 === 0) {
          tabung(g, 0.07, 0.08, 0.30, 12, warnaProduk[pIdx % warnaProduk.length], px, ry + 0.18, -5.38);
          tabung(g, 0.035, 0.035, 0.07, 10, 0x1f242c, px, ry + 0.365, -5.38);
        } else {
          tabung(g, 0.085, 0.085, 0.13, 12, 0x1f2937, px, ry + 0.095, -5.38);
          tabung(g, 0.088, 0.088, 0.03, 12, warnaProduk[pIdx % warnaProduk.length], px, ry + 0.175, -5.38);
        }
      }
    }
    // Tanaman pot sudut depan kanan & tempat sampah tertutup rapi
    tabung(g, 0.30, 0.24, 0.55, 14, 0x9a4a2f, 8.05, 0.38, 4.9);
    tabung(g, 0.05, 0.07, 0.7, 8, 0x5c3a21, 8.05, 0.95, 4.9);
    for (let dIdx = 0; dIdx < 6; dIdx++) {
      const daun = kotak(g, 0.16, 0.62, 0.05, dIdx % 2 ? 0x2e7d46 : 0x3d9957, 8.05 + Math.sin(dIdx * 1.05) * 0.24, 1.45, 4.9 + Math.cos(dIdx * 1.05) * 0.24);
      daun.rotation.set(Math.cos(dIdx * 1.05) * 0.55, dIdx * 1.05, Math.sin(dIdx * 1.05) * 0.55);
    }
    // Papan daftar harga di dinding kanan area tunggu
    kotak(g, 0.08, 1.5, 2.6, 0x3f2718, 8.52, 3.1, -0.8);
    const papanHarga = tulisan(g, 'DAFTAR HARGA', 2.3, '#1f4d3f', 8.46, 3.55, -0.8);
    papanHarga.rotation.y = -Math.PI / 2;
    for (let hIdx = 0; hIdx < 4; hIdx++) {
      kotak(g, 0.04, 0.07, 1.7 - hIdx * 0.18, 0xf1ede4, 8.46, 3.05 - hIdx * 0.26, -0.95);
      kotak(g, 0.04, 0.07, 0.42, 0xc9a24b, 8.46, 3.05 - hIdx * 0.26, 0.18);
    }
    tabung(g, 0.24, 0.20, 0.62, 14, 0x4b5563, -7.9, 0.41, 4.9);
    tabung(g, 0.26, 0.26, 0.06, 14, 0x374151, -7.9, 0.75, 4.9);

    kotak(g, 0.82, 0.48, 0.82, kayuHangat, 7.4, 0.34, 1.6); // meja sudut area tunggu
    kotak(g, 0.88, 0.06, 0.88, marmer, 7.4, 0.59, 1.6);

    // 6. Penempatan semua properti Barbershop dari file masing-masing
    let alatMejaUtama = null;
    let tumpukanRambutUtama = null;
    let bankRambutUtama = null;
    let sapuStand = null;
    const panelLampuRuangan = [];

    if (typeof buatProperti === 'function') {
      // 2 Kursi Cukur menghadap ke cermin sisi kiri (-X => rotY = -Math.PI/2)
      buatProperti('kursiCukur', THREE, g, { x: -6.2, y: 0.10, z: -2.4, putarY: -Math.PI / 2, warna: 0x7a2e22 });
      buatProperti('kursiCukur', THREE, g, { x: -6.2, y: 0.10, z: 1.4, putarY: -Math.PI / 2, warna: 0x7a2e22 });

      // Alat cukur listrik di meja cermin utama & stasiun kedua
      alatMejaUtama = buatProperti('alatCukur', THREE, g, { x: -7.9, y: 1.08, z: -2.15, putarY: Math.PI / 2 });
      buatProperti('alatCukur', THREE, g, { x: -7.9, y: 1.08, z: 1.65, putarY: Math.PI / 2 });

      // Tumpukan rambut hasil cukuran di lantai, Wadah Bank Rambut, & Sapu Pengki Barbershop
      tumpukanRambutUtama = buatProperti('tumpukanRambut', THREE, g, { x: -6.2, y: 0.11, z: -2.4 });
      bankRambutUtama = buatProperti('bankRambut', THREE, g, { x: -3.4, y: 0.1, z: -4.95, levelAwal: 0.12 });
      sapuStand = buatProperti('sapuBarbershop', THREE, g, { x: -2.75, y: 0.1, z: -5.10, putarY: 0.15 });

      // Kursi tunggu 3 dudukan, majalah di atas meja tunggu, & terminal 4 colokan listrik dengan kabel
      buatProperti('kursiTunggu', THREE, g, { x: 7.4, y: 0.1, z: -0.8, putarY: -Math.PI / 2 });
      buatProperti('majalah', THREE, g, { x: 7.4, y: 0.62, z: 1.6, putarY: -Math.PI / 2 });
      buatProperti('colokanListrik', THREE, g, { x: 7.85, y: 0.10, z: -2.6, putarY: -Math.PI / 2 });

      // Poster Model Rambut (Botak) & Hiasan Dinding Barbershop
      buatProperti('posterRambut', THREE, g, { x: -3.2, y: 2.55, z: -5.54, model: '1. BOTAK KLASIK' });
      buatProperti('posterRambut', THREE, g, { x: 8.54, y: 2.55, z: -0.8, putarY: -Math.PI / 2, model: 'MODEL: BOTAK' });
      buatProperti('hiasanDinding', THREE, g, { x: -6.6, y: 2.7, z: -5.54 });
      buatProperti('posterRambut', THREE, g, { x: 5.6, y: 2.7, z: -5.54, model: '2. CEPAK RAPI' });
      buatProperti('posterRambut', THREE, g, { x: 8.54, y: 2.7, z: 2.6, putarY: -Math.PI / 2, model: '3. FADE MODERN' });

      // 4 Lampu gantung ruangan Barbershop
      for (const lx of [-4.2, 4.2]) {
        for (const lz of [-2.2, 2.0]) {
          const lm = buatProperti('lampuRuangan', THREE, g, { x: lx, y: 5.55, z: lz, tinggiTangkai: 1.05 });
          if (lm && lm.userData && lm.userData.lampuMaterial) panelLampuRuangan.push(lm.userData.lampuMaterial);
        }
      }

      // Area Parkir Mobil & Motor Barbershop di halaman depan
      buatProperti('parkiranBarbershop', THREE, g, { x: 0, y: 0.11, z: 12.8 });
    }

    // Daftarkan penerangan ruangan otonom ke sistem lighting (hanya di Peta besar, bukan thumbnail etalase)
    if (!modeEtalase && typeof daftarkanLampuOtonom === 'function') {
      daftarkanLampuOtonom({
        tipe: 'interior',
        grup: g,
        posisiLokal: [{ x: -4.2, y: 5.4, z: 0 }, { x: 4.2, y: 5.4, z: 0 }],
        panelMaterial: panelLampuRuangan,
        berkas: [],
        pendar: [],
        warnaNyala: 0xfff1c9,
        warnaSore: 0xffdfb0,
        warnaMati: 0x6b6149,
        warnaCahaya: 0xfff4dc,
        jarak: 20,
        intensitasMalam: 0.95,
        intensitasSore: 0.48
      });
    }

    // 7. Karakter NPC Tukang Cukur berdiri siap melayani di dekat kursi cukur utama + clipper & sapu di tangan
    let tukangCukur = null;
    let alatTangan = null;
    let sapuTangan = null;
    if (typeof buatKarakter === 'function') {
      const dataBarber = (typeof DAFTAR_TOKOH !== 'undefined' && DAFTAR_TOKOH.find(tk => tk.nama === 'Tukang Cukur')) || {
        nama: 'Tukang Cukur', rambut: 'pendek', mulut: 'senyum', kumis: true, ransel: false, tinggi: 0.98, lambai: false,
        aksesori: ['celemek', 'lencana'], warna: { jaket: 0x1e293b, celana: 0x1f2937, aksen: 0x2a1e17 }
      };
      tukangCukur = buatKarakter(THREE, { ...dataBarber, lambai: false });
      const skBarber = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dataBarber.tinggi || 0.98) : 0.72;
      tukangCukur.scale.setScalar(skBarber);
      tukangCukur.position.set(-4.9, 0.12, -3.5); // telapak tepat di permukaan lantai terlihat
      tukangCukur.rotation.y = Math.PI * 0.25;
      tukangCukur.userData.nama = 'Tukang Cukur';
      tukangCukur.userData.peranTukangCukur = true;
      g.add(tukangCukur);
      daftarAktor(tukangCukur);

      // Pasang alat cukur listrik & sapu pembersih di tangan kanan Tukang Cukur (tersembunyi hingga fase masing-masing)
      const sikuKanan = tukangCukur.userData && tukangCukur.userData.sendi && tukangCukur.userData.sendi.lenganKanan && tukangCukur.userData.sendi.lenganKanan.siku;
      if (sikuKanan && typeof buatProperti === 'function') {
        alatTangan = buatProperti('alatCukur', THREE, sikuKanan, {
          x: 0.02, y: -0.36, z: 0.08, tanpaTatakan: true, tanpaLOD: true
        });
        if (alatTangan && alatTangan.rotation) alatTangan.rotation.x = Math.PI * 0.5;
        alatTangan.visible = false;

        sapuTangan = buatProperti('sapuBarbershop', THREE, sikuKanan, {
          x: 0.02, y: -0.34, z: 0.12, tanpaPengki: true, tanpaLOD: true
        });
        if (sapuTangan && sapuTangan.rotation) sapuTangan.rotation.x = Math.PI * 0.42;
        sapuTangan.visible = false;
      }

      // Warga pengunjung awal di jalur masuk depan Barbershop lalu beraktifitas dinamis ke Supermarket, Perumahan, Pasar, & Warung lewat AI
      if (!modeEtalase && typeof DAFTAR_TOKOH !== 'undefined') {
        const dtWarga = DAFTAR_TOKOH.find(tk => tk.nama === 'Pemudi') || DAFTAR_TOKOH[0];
        if (dtWarga) {
          const warga = buatKarakter(THREE, { ...dtWarga, lambai: false });
          const skWarga = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtWarga.tinggi || 0.96) : 0.72;
          warga.scale.setScalar(skWarga);
          warga.position.set(0.0, 0.1, 8.6);
          warga.rotation.y = Math.PI;
          g.add(warga);
          daftarAktor(warga);
          g.userData.entitasDunia = g.userData.entitasDunia || [];
          g.userData.entitasDunia.push(warga);
          if (typeof daftarkanNPCAI === 'function') {
            daftarkanNPCAI(warga, {
              id: 'warga_barbershop',
              nama: dtWarga.nama || 'Pemudi',
              jadwal: ['barbershop', 'supermarket', 'perumahan', 'pasar', 'warung'],
              indeksAwal: 0,
              timerAwal: 0.4
            });
          }
        }
      }
    }

    // Daftarkan stasiun ke sistem Barbershop untuk mekanisme duduk, cukur, pembersihan, & setoran Bank Rambut
    if (!modeEtalase && typeof daftarkanStasiunBarbershop === 'function') {
      const bx = b.x || 0, bz = b.z || 0;
      daftarkanStasiunBarbershop({
        id: 'barbershop_utama',
        nama: 'Barbershop',
        tukangCukur,
        posisiAsalTukang: { x: -4.9, y: 0.12, z: -3.5, rotY: Math.PI * 0.25 },
        posisiMencukur: { x: -5.25, y: 0.12, z: -2.4, rotY: -Math.PI / 2 },
        posisiSapu: { x: -5.55, y: 0.12, z: -2.4, rotY: -Math.PI / 2 },
        posisiBankRambut: { x: -3.4, y: 0.12, z: -4.20, rotY: Math.PI },
        kursiPos: { x: bx - 6.26, y: 0.70, z: bz - 2.4, rotY: -Math.PI / 2 },
        tinggiLantai: 0.10,
        alatMeja: alatMejaUtama,
        alatTangan,
        sapuStand,
        sapuTangan,
        tumpukanRambut: tumpukanRambutUtama,
        bankRambut: bankRambutUtama,
        tiangBarber: tiangBarberList
      });
    }
  }
});
