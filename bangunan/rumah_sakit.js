// Bangunan Rumah Sakit realistis berukuran luas (30m x 16m, tinggi 7.6m) dengan 3 ruangan interior lengkap:
// 1. Lobi Utama & Meja Resepsionis (dengan Resepsionis & kursi tunggu),
// 2. Kamar Pemeriksaan & Perawatan Pasien (Ranjang Pasien, Monitor EKG & Tiang Infus, Lemari Medis, Dokter, & Perawat),
// 3. Ruangan Khusus Tim Medis bekerja & menunggu (Meja Kerja + Komputer, Lemari Medis, Kursi Tunggu, 3 Tim Medis, Tandu Medis),
// 4. Halaman Depan dengan Mobil Ambulan besar & Kursi Standby luar tempat Supir Ambulan berjaga.

tambahBangunan({
  nama: 'Rumah sakit',
  tinggiPapan: 19,
  jenis: 'rumahSakit',
  rencana({ tambahRuangan, rintangan, tambahKolisi3D }) {
    const x = 150, z = -102;
    const w = 30, d = 16, tinggi = 7.6, lp = 4.8, tp = 4.8;
    const meta = { punya3D: true };

    tambahRuangan('rumahSakit', x, z, w, d, {
      namaRuangan: 'Rumah sakit',
      tebalDinding: 0.4,
      lebarPintu: lp,
      tinggiDinding: tinggi,
      tinggiPintu: tp
    });

    // Sekat pemisah Kamar Periksa (x = 144.6) & Ruang Tim Medis (x = 155.4) dengan pintu akses lebar 4.8m
    for (const sx of [-5.4, 5.4]) {
      rintangan.push([x + sx, z - 4.18, 0.35, 6.72, meta]);
      tambahKolisi3D(x + sx, 0.1, z - 4.18, 0.35, tinggi - 0.1, 6.72, { kategori: 'bangunan' });
      rintangan.push([x + sx, z + 5.78, 0.35, 3.52, meta]);
      tambahKolisi3D(x + sx, 0.1, z + 5.78, 0.35, tinggi - 0.1, 3.52, { kategori: 'bangunan' });
      tambahKolisi3D(x + sx, tp, z + 1.6, 0.35, tinggi - tp, 4.8, { kategori: 'bangunan' });
    }

    // Kanopi pintu masuk depan & kolom kanopi
    tambahKolisi3D(x, 4.85, z + d / 2 + 2.8, 13.9, 0.55, 5.9, { kategori: 'bangunan' });

    // Objek interior ruangan & halaman luar (bebas tumpang-tindih 2D maupun 3D)
    const objekRS = [
      // Lobi & Resepsionis
      [x + 0.0, z - 3.6, 3.50, 0.90, 1.45],   // meja resepsionis
      [x - 3.2, z - 3.2, 0.84, 2.04, 1.05],   // blankar standby lobi
      [x + 3.6, z + 5.4, 2.30, 0.60, 0.95],   // kursi tunggu lobi (jauh dari pintu)
      // Kamar Pemeriksaan & Perawatan Pasien (kiri, sisi kanan ranjang lega untuk blankar)
      [x - 11.0, z - 2.8, 1.04, 2.10, 0.72],  // ranjang pasien (kasur y = 0.68)
      [x - 11.0, z + 3.4, 1.04, 2.10, 0.72],  // ranjang Ruang Pasien (rawat inap)
      [x - 12.6, z + 5.6, 1.38, 0.56, 2.05],  // lemari Ruang Pasien
      [x - 11.0, z - 4.6, 0.65, 0.65, 1.95],  // monitor EKG & tiang infus
      [x - 12.6, z - 6.8, 1.38, 0.56, 2.05],  // lemari medis kamar periksa
      // Ruang Khusus Tim Medis (kanan)
      [x + 11.2, z - 6.4, 1.65, 0.85, 1.25],  // meja kerja & komputer tim medis
      [x + 7.8, z - 6.8, 1.38, 0.56, 2.05],   // lemari medis ruang tim medis
      [x + 13.14, z + 1.0, 0.52, 2.20, 0.47], // jok kursi tunggu ruang tim medis
      [x + 13.49, z + 1.0, 0.14, 2.20, 1.05], // sandaran kursi tunggu ruang tim medis
      // Halaman luar: kursi standby supir ambulan & mobil ambulan besar
      [x - 5.8, z + 12.0, 0.68, 0.56, 0.50],  // jok kursi standby supir ambulan
      [x - 5.8, z + 11.66, 0.64, 0.12, 0.96], // sandaran kursi standby supir
      [139, -82, 5.95, 2.46, 2.86],           // Mobil Ambulan (diputar 90 deg)
      // Sayap Ruang Jenazah / Kamar Mayat (timur RS: x=165.30..173.70, z=-108.0..-96.0, bebas overlap RINTANGAN!)
      [169.5, -107.86, 8.40, 0.28, 4.6],      // dinding belakang Ruang Jenazah
      [165.44, -102.0, 0.28, 11.40, 4.6],     // dinding barat Ruang Jenazah
      [173.56, -102.0, 0.28, 11.40, 4.6],     // dinding timur Ruang Jenazah
      [166.80, -96.14, 3.00, 0.28, 4.6],      // dinding depan kiri (celah pintu 168.3..170.7)
      [172.20, -96.14, 3.00, 0.28, 4.6],      // dinding depan kanan
      [169.5, -106.20, 3.10, 2.10, 2.25],     // lemariPendinginJenazah 6 pintu
      [169.5, -102.0, 1.04, 2.24, 1.00]       // mejaJenazah stainless steel
    ];
    for (const [ox, oz, ow, od, oh] of objekRS) {
      rintangan.push([ox, oz, ow, od, meta]);
      tambahKolisi3D(ox, 0.1, oz, ow, oh, od);
    }
    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Ruang Jenazah RS', x: 169.5, z: -102.0, w: 8.4, d: 12.0, tinggiPlafon: 4.5, tebalDinding: 0.28 });
    }
    tambahKolisi3D(169.5, 0.0, -102.0, 8.6, 0.12, 12.2, { kategori: 'lantai' });
    tambahKolisi3D(169.5, 4.55, -102.0, 8.8, 0.35, 12.4, { kategori: 'bangunan' });
    tambahKolisi3D(169.5, 2.75, -96.14, 2.40, 1.85, 0.28, { kategori: 'bangunan' });

    // Daftarkan kursi standby luar RS agar juga interaktif
    if (typeof tambahTempatDuduk === 'function') {
      tambahTempatDuduk({
        id: 'rs_kursi_standby',
        nama: 'Kursi Standby Supir Ambulan',
        pose: 'duduk_tunggu',
        khususSupir: true,
        x: x - 5.8,
        y: 0.34,
        yDasar: 0.1,
        z: z + 12.05,
        rotY: 0,
        radius: 2.6,
        kursi: [{
          x: x - 5.8, y: 0.34, z: z + 12.05, rotY: 0,
          asal: { x: x - 5.8, y: 0.1, z: z + 13.2, rotY: 0 }
        }]
      });
    }
  },
  buat(g, b, { THREE, modeEtalase, kotak, kotakKaca, tabung, silinder, jendela, tulisan, warna, daftarPintu, daftarAktor, grupDunia,  }) {
    const t = b.tebalDinding || 0.4;
    const lp = b.lebarPintu || 4.8;
    const tp = b.tinggiPintu || 4.8;
    const tinggi = b.tinggiDinding || 7.6;
    const segDepan = (b.w - lp) / 2;
    const toskaRS = 0x0f766e;
    const toskaMuda = 0x3aa39a;
    const dindingLuar = 0xf1f5f9;
    const dindingDalam = 0xf8fafc;
    const trimLis = 0x0d9488;

    // 1. Lantai keramik medis bersih (ubin porselen putih & garis zona toska lembut)
    kotak(g, b.w - 0.2, 0.1, b.d - 0.2, 0xdbe7e5, 0, 0.05, 0);
    kotak(g, b.w - 0.4, 0.015, b.d - 0.4, 0xf1f5f9, 0, 0.105, 0);
    kotak(g, 9.4, 0.018, 14.8, 0xe0f2fe, -10.0, 0.11, 0);   // zona Kamar Periksa
    kotak(g, 9.4, 0.018, 14.8, 0xecfdf5, 10.0, 0.11, 0);    // zona Ruang Tim Medis
    kotak(g, lp - 0.4, 0.024, 1.4, toskaRS, 0, 0.115, b.d / 2 - 1.1); // keset IGD pintu masuk

    // 2. Dinding luar belakang, kiri, & kanan + panel lis medis toska bagian bawah
    kotak(g, b.w, tinggi, t, dindingLuar, 0, tinggi / 2, -b.d / 2 + t / 2);
    kotak(g, b.w - 0.6, tinggi - 0.5, 0.05, dindingDalam, 0, tinggi / 2, -b.d / 2 + t + 0.02);
    kotak(g, b.w - 0.6, 1.1, 0.07, trimLis, 0, 0.62, -b.d / 2 + t + 0.04);

    for (const s of [-1, 1]) {
      const xd = s * (b.w / 2 - t / 2);
      kotak(g, t, tinggi, b.d, dindingLuar, xd, tinggi / 2, 0);
      kotak(g, 0.05, tinggi - 0.5, b.d - 0.6, dindingDalam, xd - s * (t * 0.5 + 0.02), tinggi / 2, 0);
      kotak(g, 0.07, 1.1, b.d - 0.6, trimLis, xd - s * (t * 0.5 + 0.04), 0.62, 0);
    }

    // 3. Fasad depan berkaca lebar lantai dasar, lantai 2 berjendela, papan RUMAH SAKIT & palang merah
    for (const s of [-1, 1]) {
      const xc = s * (lp / 2 + segDepan / 2);
      const zd = b.d / 2 - t / 2;
      kotak(g, segDepan, 1.15, t, dindingLuar, xc, 0.58, zd);
      kotak(g, segDepan, tinggi - tp, t, dindingLuar, xc, (tinggi + tp) / 2, zd);
      kotak(g, 1.2, tinggi, t, dindingLuar, s * (b.w / 2 - 0.6), tinggi / 2, zd);
      kotak(g, 0.6, tinggi, t, dindingLuar, s * (lp / 2 + 0.3), tinggi / 2, zd);
      const lebarJen = segDepan - 1.9;
      const xJen = s * (lp / 2 + 0.6 + lebarJen / 2);
      kotakKaca(g, lebarJen, tp - 1.2, 0.12, warna.kaca, 0.34, xJen, (tp + 1.2) / 2, zd);
      kotak(g, lebarJen + 0.1, 0.12, t + 0.05, toskaRS, xJen, 1.15, zd);
      kotak(g, lebarJen + 0.1, 0.12, t + 0.05, toskaRS, xJen, tp, zd);
      // Kisi mullion kaca fasad: tiang vertikal + rel tengah, interior tetap terlihat
      for (let mi = 1; mi < 7; mi++) {
        kotak(g, 0.09, tp - 1.2, 0.16, toskaRS, xJen - lebarJen / 2 + (lebarJen / 7) * mi, (tp + 1.2) / 2, zd + 0.02);
      }
      kotak(g, lebarJen, 0.09, 0.16, toskaRS, xJen, 3.0, zd + 0.02);
      // Band spandrel toska lantai 2 di belakang deret jendela atas
      kotak(g, segDepan - 0.4, 1.95, 0.10, 0xd7ece9, xc, 6.2, zd + 0.16);
      kotak(g, segDepan - 0.4, 0.16, 0.14, toskaRS, xc, 5.18, zd + 0.18);

      // Tanda Palang Merah besar pada dinding fasad kiri & kanan
      kotak(g, 1.8, 0.56, 0.14, warna.merah, s * 11.4, 3.0, b.d / 2 + 0.08);
      kotak(g, 0.56, 1.8, 0.14, warna.merah, s * 11.4, 3.0, b.d / 2 + 0.08);
      // Jendela lantai atas berbingkai 3D, ambang sill bawah, & mullion silang
      for (const jx of [s * 5.2, s * 9.8, s * 13.0]) {
        kotak(g, 1.82, 1.32, 0.10, warna.kaca, jx, 6.2, b.d / 2 + 0.24);
        kotak(g, 2.02, 0.12, 0.24, toskaRS, jx, 5.52, b.d / 2 + 0.28);
        kotak(g, 2.00, 0.11, 0.20, toskaRS, jx, 6.88, b.d / 2 + 0.27);
        kotak(g, 0.08, 1.32, 0.16, toskaRS, jx, 6.2, b.d / 2 + 0.27);
        kotak(g, 1.82, 0.08, 0.16, toskaRS, jx, 6.2, b.d / 2 + 0.27);
        const sirip = kotak(g, 2.1, 0.07, 0.62, toskaMuda, jx, 7.02, b.d / 2 + 0.42);
        sirip.rotation.x = 0.38; // sirip peneduh matahari lantai 2
      }
    }

    const zPintu = b.d / 2 - t / 2;
    const tinggiAmbang = tinggi - tp;
    kotak(g, lp + 0.2, tinggiAmbang, t, dindingLuar, 0, tp + tinggiAmbang / 2, zPintu);
    kotak(g, lp + 0.3, 0.18, t + 0.10, toskaRS, 0, tp, zPintu);
    const lampuSensor = kotak(g, 0.42, 0.12, 0.20, 0x38c96b, 0, tp + 0.20, zPintu + 0.14);

    // Pintu geser kaca otomatis Rumah Sakit
    const buatDaun = () => {
      const daun = new THREE.Group();
      const ld = lp / 2;
      const td = tp - 0.1;
      kotakKaca(daun, ld - 0.20, td - 0.2, 0.08, warna.kaca, 0.42, 0, td / 2 + 0.08, 0);
      kotak(daun, ld, 0.14, 0.13, toskaRS, 0, 0.12, 0);
      kotak(daun, ld, 0.14, 0.13, toskaRS, 0, td, 0);
      for (const s of [-1, 1]) kotak(daun, 0.11, td, 0.13, toskaRS, s * (ld / 2 - 0.06), td / 2 + 0.05, 0);
      kotak(daun, 0.07, 0.72, 0.16, 0xd8dee4, 0, 1.62, 0.07);
      g.add(daun);
      return daun;
    };
    const daunKiri = buatDaun();
    const daunKanan = buatDaun();
    daunKiri.position.set(-lp / 4, 0, zPintu);
    daunKanan.position.set(lp / 4, 0, zPintu);
    daftarPintu({
      nama: 'Pintu Rumah Sakit',
      jenisGerak: 'geser',
      xDunia: b.x,
      zDunia: b.z + zPintu,
      lebar: lp,
      tinggi: tp,
      tebal: 0.6,
      daunKiri,
      daunKanan,
      geserMax: 2.15,
      lampu: lampuSensor
    });

    // 4. Atap bertingkat berparapet, kanopi drop-off ambulan, & signage besar
    kotak(g, b.w + 0.4, 0.95, b.d + 0.4, toskaMuda, 0, tinggi + 0.40, 0);
    kotak(g, b.w + 0.9, 0.22, b.d + 0.9, toskaRS, 0, tinggi + 0.95, 0); // lis parapet atap
    kotak(g, b.w - 3.0, 0.18, b.d - 3.0, 0xcbd5e1, 0, tinggi + 1.02, 0); // dak atap
    // Rumah mesin atap + unit AC + ventilasi
    kotak(g, 7.0, 1.7, 4.6, 0xe2e8f0, -8.5, tinggi + 1.9, -2.5);
    kotak(g, 7.3, 0.22, 4.9, toskaRS, -8.5, tinggi + 2.85, -2.5);
    for (const [ax, az] of [[3.5, -3.5], [7.5, -3.5], [11.0, 1.5], [5.5, 3.0]]) {
      kotak(g, 1.9, 1.05, 1.4, 0x94a3b8, ax, tinggi + 1.62, az);
      silinder(g, 0.42, 0.16, 0x475569, ax, tinggi + 2.22, az, 14); // kipas AC atap
    }
    for (const [vx, vz] of [[-1.5, -4.5], [12.5, -4.5]]) {
      silinder(g, 0.30, 1.15, 0xcbd5e1, vx, tinggi + 1.65, vz, 12);
      silinder(g, 0.46, 0.22, toskaRS, vx, tinggi + 2.32, vz, 12); // tudung ventilasi
    }
    // Menara palang merah di atap tengah (penanda RS dari jauh)
    kotak(g, 0.55, 2.6, 0.55, warna.putih, 0, tinggi + 2.3, 4.6);
    kotak(g, 2.5, 0.78, 0.34, warna.merah, 0, tinggi + 3.85, 4.6);
    kotak(g, 0.78, 2.5, 0.34, warna.merah, 0, tinggi + 3.85, 4.6);

    // Kanopi drop-off ambulan: atap lebar berlis merah IGD menaungi jalur tandu
    // (jalur tengah x -4..4, z pintu..titik IGD z=17 tetap bebas kolom)
    kotak(g, 13.6, 0.28, 5.6, 0xf1f5f9, 0, 5.18, b.d / 2 + 2.8);
    kotak(g, 13.9, 0.42, 5.9, toskaRS, 0, 4.98, b.d / 2 + 2.8);
    kotak(g, 13.9, 0.30, 0.22, warna.merah, 0, 4.72, b.d / 2 + 5.62); // lis merah tepi kanopi
    for (const px of [-6.6, 6.6]) {
      silinder(g, 0.20, 4.9, warna.putih, px, 2.45, b.d / 2 + 5.2);
      silinder(g, 0.34, 0.5, toskaRS, px, 0.25, b.d / 2 + 5.2, 12); // kaki kolom kanopi
    }
    for (const lx of [-4.2, 0, 4.2]) {
      kotak(g, 1.5, 0.08, 0.5, 0xfff7cc, lx, 4.80, b.d / 2 + 2.8); // lampu plafon kanopi
    }
    for (const px of [-2.6, 2.6]) silinder(g, 0.07, 0.85, 0x475569, px, 5.55, b.d / 2 + 5.55, 8);
    tulisan(g, 'IGD 24 JAM', 6.4, '#c0392b', 0, 5.95, b.d / 2 + 5.72);
    // Papan nama utama berpanel di fasad atap + palang merah pendamping
    kotak(g, 14.6, 2.15, 0.30, toskaRS, 0, tinggi + 0.44, b.d / 2 + 0.10);
    // Queue anti-templating #1 Rumah Sakit: siluet dari fungsi medis,
    // bukan blok helper seragam. Satu dak parapet asli di atas; penanda
    // vertikal hanya menara palang merah. Identitas khas RS:
    // (a) jembatanPenghubungRS kaca lantai 2 ke sayap Ruang Jenazah timur
    //     (lokal x 15..19,5), jalur tandu tertutup di atas halaman;
    kotak(g, 5.2, 0.28, 2.6, toskaRS, 17.2, 4.55, 0);
    kotak(g, 5.2, 0.24, 2.9, 0xe2e8f0, 17.2, 7.05, 0);
    kotakKaca(g, 5.0, 2.1, 0.10, warna.kaca, 0.38, 17.2, 5.85, 1.22);
    kotakKaca(g, 5.0, 2.1, 0.10, warna.kaca, 0.38, 17.2, 5.85, -1.22);
    for (const jx of [15.2, 16.7, 18.2, 19.4]) {
      kotak(g, 0.16, 2.5, 0.16, toskaRS, jx, 5.8, 1.28);
      kotak(g, 0.16, 2.5, 0.16, toskaRS, jx, 5.8, -1.28);
    }
    kotak(g, 5.0, 0.34, 0.12, warna.merah, 17.2, 6.72, 1.30);
    // (b) menara lift kaca silinder di sudut timur laut untuk blankar;
    silinder(g, 1.55, tinggi + 1.4, 0xbfe3ea, b.w / 2 + 0.4, (tinggi + 1.4) / 2, -b.d / 2 + 1.2, 18);
    silinder(g, 1.72, 0.35, toskaRS, b.w / 2 + 0.4, tinggi + 1.55, -b.d / 2 + 1.2, 18);
    kotak(g, 0.18, tinggi, 0.18, toskaRS, b.w / 2 + 1.85, tinggi / 2, -b.d / 2 + 1.2);
    // (c) portal lengkung IGD: busur segmen di atas kanopi drop-off,
    //     jalur tengah tetap bebas kolom dan tandu.
    for (let ai = 0; ai <= 8; ai++) {
      const aa = (ai / 8) * Math.PI;
      const seg = kotak(g, 1.55, 0.34, 0.34, warna.merah,
        Math.cos(aa) * 6.4, 5.35 + Math.sin(aa) * 2.15, b.d / 2 + 5.62);
      seg.rotation.z = aa + Math.PI / 2;
    }
    // (d) sirip peneduh hanya di sayap kamar rawat barat, miring mengikuti
    //     matahari sore, bukan keliling fasad.
    for (let fi = 0; fi < 5; fi++) {
      const fin = kotak(g, 0.10, 5.6, 0.85, toskaMuda, -b.w / 2 - 0.35, 3.9, -5.6 + fi * 2.8);
      fin.rotation.y = 0.5;
    }
    tulisan(g, 'RUMAH SAKIT', 13.6, '#0f766e', 0, tinggi + 0.44, b.d / 2 + 0.28);
    // Papan tegak (blade) di sudut barat fasad agar terbaca dari jalan samping
    const blade = tulisan(g, 'IGD 24 JAM', 4.6, '#c0392b', -b.w / 2 - 0.35, 4.6, b.d / 2 - 1.2);
    if (blade) blade.rotation.y = -Math.PI / 2;
    kotak(g, 0.18, 1.15, 4.9, 0x7f1d1d, -b.w / 2 - 0.28, 4.6, b.d / 2 - 1.2);

    // Detail fungsi RS: kisi ventilasi rumah mesin + tutup servis AC
    // digambar langsung mengikuti ukuran unitnya, bukan panel tempel.
    for (let vi = 0; vi < 5; vi++)
      kotak(g, 2.0, 0.09, 0.08, 0x475569, -8.5, tinggi + 1.55 + vi * 0.18, -0.16);
    for (const [ax, az] of [[3.5, -3.5], [7.5, -3.5], [11.0, 1.5], [5.5, 3.0]])
      kotak(g, 1.55, 0.10, 0.06, 0x475569, ax, tinggi + 1.95, az + 0.72);

    // Plint pondasi & lis medis keliling fasad depan + jendela dinding barat
    kotak(g, b.w + 0.3, 0.55, 0.30, 0x64748b, 0, 0.28, b.d / 2 + 0.05);
    kotak(g, b.w + 0.3, 0.20, 0.34, toskaRS, 0, 1.28, b.d / 2 + 0.05);
    for (const wz of [-5.2, -1.8, 1.8, 5.2]) {
      kotak(g, 0.12, 1.5, 1.9, warna.kaca, -b.w / 2 - 0.04, 6.1, wz);
      kotak(g, 0.16, 0.12, 2.1, toskaRS, -b.w / 2 - 0.06, 5.28, wz);
      kotak(g, 0.12, 1.9, 1.9, warna.kaca, -b.w / 2 - 0.04, 3.1, wz);
      kotak(g, 0.16, 0.12, 2.1, toskaRS, -b.w / 2 - 0.06, 2.08, wz);
    }

    // 5. Sekat partisi interior pemisah Lobi Resepsionis, Kamar Periksa, & Ruang Tim Medis
    for (const [sx, labelRuang] of [[-5.4, 'KAMAR PERIKSA'], [5.4, 'RUANG TIM MEDIS']]) {
      kotak(g, 0.32, tinggi - 0.2, 6.8, dindingDalam, sx, tinggi / 2, -4.2);
      kotak(g, 0.34, 1.05, 6.82, trimLis, sx, 0.60, -4.2);
      kotak(g, 0.32, tinggi - 0.2, 3.6, dindingDalam, sx, tinggi / 2, 5.8);
      kotak(g, 0.34, 1.05, 3.62, trimLis, sx, 0.60, 5.8);
      kotak(g, 0.32, tinggi - tp, 4.8, dindingDalam, sx, (tinggi + tp) / 2, 1.6);
      kotak(g, 0.36, 0.18, 4.84, toskaRS, sx, tp, 1.6);
      const pn = tulisan(g, labelRuang, 3.2, '#0f766e', sx + (sx < 0 ? 0.22 : -0.22), tp + 0.45, 1.6);
      if (pn && pn.rotation) pn.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    }

    // Helipad Rumah Sakit di halaman depan timur (dunia 160, -82 => lokal +10, +20):
    // titik mendarat Helikopter SAR mengantar korban langsung ke IGD.
    kotak(g, 14.6, 0.14, 14.6, 0x334155, 10, 0.07, 20); // muat heli SAR 13,7 m
    kotak(g, 13.8, 0.05, 13.8, 0x475569, 10, 0.16, 20);
    for (const [hx, hz, hw, hd] of [[-1.1, 0, 0.55, 4.6], [1.1, 0, 0.55, 4.6], [0, 0, 2.2, 0.55]]) {
      kotak(g, hw, 0.04, hd, 0xf8fafc, 10 + hx, 0.20, 20 + hz); // marka H helipad
    }
    for (const [lx, lz] of [[3.4, 13.4], [16.6, 13.4], [3.4, 26.6], [16.6, 26.6]]) {
      silinder(g, 0.14, 0.30, 0xfacc15, lx, 0.28, lz); // lampu sudut helipad RS
    }
    tulisan(g, 'HELIPAD IGD', 4.6, '#facc15', 10, 0.24, 26.6);
    // Lingkaran touchdown helipad + garis tepi pengaman kuning
    for (let ci = 0; ci < 20; ci++) {
      const ca = (ci / 20) * Math.PI * 2;
      const seg = kotak(g, 1.55, 0.045, 0.34, 0xfacc15, 10 + Math.cos(ca) * 4.9, 0.20, 20 + Math.sin(ca) * 4.9);
      seg.rotation.y = -ca;
    }
    for (const [ex, ez, ew, ed] of [[10, 13.05, 13.8, 0.3], [10, 26.95, 13.8, 0.3],
        [3.05, 20, 0.3, 13.8], [16.95, 20, 0.3, 13.8]]) {
      kotak(g, ew, 0.045, ed, 0xf8fafc, ex, 0.20, ez);
    }
    // Tiang lampu sorot helipad di sudut luar pad (barat dibiarkan terbuka untuk tandu)
    for (const [fx, fz] of [[17.6, 12.4], [17.6, 27.6]]) {
      silinder(g, 0.09, 3.4, 0x475569, fx, 1.7, fz, 8);
      kotak(g, 0.55, 0.32, 0.30, 0xfff7cc, fx - 0.25, 3.45, fz);
    }
    // Pagar pengaman rendah sisi timur & selatan helipad
    for (let pi = 0; pi <= 6; pi++) {
      silinder(g, 0.05, 0.85, 0x94a3b8, 17.55, 0.43, 13.6 + pi * 2.15, 6);
      silinder(g, 0.05, 0.85, 0x94a3b8, 4.2 + pi * 2.2, 0.43, 27.55, 6);
    }
    kotak(g, 0.07, 0.07, 13.2, 0xfacc15, 17.55, 0.86, 20);
    kotak(g, 13.4, 0.07, 0.07, 0xfacc15, 10.8, 0.86, 27.55);

    // Halaman parkir khusus Mobil Ambulan Rumah Sakit (posisi dunia 139, -82 => lokal -11, +20)
    kotak(g, 7.6, 0.06, 4.4, 0x334155, -11, 0.03, 20);
    kotak(g, 7.2, 0.07, 0.14, 0xfacc15, -11, 0.04, 17.9);
    kotak(g, 7.2, 0.07, 0.14, 0xfacc15, -11, 0.04, 22.1);

    // 5b. Ruangan khusus pasien & pemeriksaan IGD berlabel jelas + pos satpam
    kotak(g, 9.2, 0.02, 0.5, toskaRS, -10.0, 0.13, 0.6); // garis zona pemisah ruang
    for (const [label, lx, lz] of [['RUANG PEMERIKSAAN IGD', -10.0, -6.2],
        ['RUANG PASIEN', -10.0, 6.9], ['LOBI & RESEPSIONIS', 0.0, -6.9],
        ['RUANG TIM MEDIS', 10.0, -6.9]]) {
      const papan = tulisan(g, label, 4.4, '#0f766e', lx, 3.35, lz);
      if (papan) kotak(g, 4.6, 0.62, 0.08, 0xecfdf5, lx, 3.35, lz - 0.06);
    }
    // Tirai privasi Ruang Pasien mengelilingi ranjang rawat inap
    for (const [tx, tz, tw, td] of [[-12.9, 3.4, 0.08, 4.6], [-9.1, 3.4, 0.08, 4.6], [-11.0, 5.65, 3.9, 0.08]]) {
      kotak(g, tw, 2.15, td, 0xa7d8d2, tx, 1.18, tz);
      kotak(g, tw === 0.08 ? 0.12 : tw, 0.08, td === 0.08 ? 0.12 : td, 0x94a3b8, tx, 2.30, tz);
    }
    // Pos satpam di halaman depan dekat pintu IGD & parkir
    kotak(g, 2.3, 0.14, 2.3, 0x334155, 5.4, 0.07, 12.4);
    kotak(g, 2.0, 2.45, 0.16, 0xe2e8f0, 5.4, 1.32, 11.45);
    kotak(g, 0.16, 2.45, 2.0, 0xe2e8f0, 4.48, 1.32, 12.4);
    kotak(g, 0.16, 2.45, 2.0, 0xe2e8f0, 6.32, 1.32, 12.4);
    kotakKaca(g, 1.7, 1.05, 0.08, warna.kaca, 0.45, 5.4, 1.62, 13.36);
    kotak(g, 1.85, 0.75, 0.14, 0xe2e8f0, 5.4, 0.48, 13.36);
    kotak(g, 2.55, 0.20, 2.55, toskaRS, 5.4, 2.66, 12.4);
    tulisan(g, 'POS SATPAM', 2.5, '#ffffff', 5.4, 2.66, 13.72);
    kotak(g, 0.16, 1.05, 0.16, 0xfacc15, 3.6, 0.53, 14.6); // palang parkir satpam
    const palangParkir = kotak(g, 3.4, 0.14, 0.14, 0xdc2626, 5.25, 1.02, 14.6);
    if (palangParkir) palangParkir.rotation.z = 0.32;

    // 5c. Jalur drop-off ambulan beraspal dari pintu IGD ke titik berhenti (z=17)
    kotak(g, 8.6, 0.07, 9.6, 0x3f4a5a, -0.4, 0.035, 12.6);
    kotak(g, 0.22, 0.09, 9.6, warna.merah, -4.55, 0.045, 12.6);
    kotak(g, 0.22, 0.09, 9.6, warna.merah, 3.75, 0.045, 12.6);
    for (let zi = 0; zi < 5; zi++) { // zebra penyeberangan depan pintu
      kotak(g, 0.85, 0.09, 2.4, 0xf8fafc, -3.4 + zi * 1.7, 0.045, 10.6);
    }
    const markaIgd = tulisan(g, 'IGD', 3.4, '#c0392b', -0.4, 0.10, 15.6);
    if (markaIgd) { markaIgd.rotation.x = -Math.PI / 2; markaIgd.rotation.z = Math.PI; }

    // Taman depan: bedeng bunga + semak bulat + pohon kecil mengapit fasad
    for (const s of [-1, 1]) {
      kotak(g, 7.6, 0.34, 1.5, 0x8a6a4a, s * 10.6, 0.17, 9.35);      // bedeng taman
      kotak(g, 7.6, 0.16, 1.5, 0x3f7d3a, s * 10.6, 0.40, 9.35);      // rumput bedeng
      for (let bi = 0; bi < 6; bi++) {
        const bx = s * 10.6 - 3.1 + bi * 1.25;
        silinder(g, 0.34, 0.42, 0x2f6b35, bx, 0.66, 9.35, 10);       // semak
        silinder(g, 0.13, 0.20, [0xe75480, 0xf2c94c, 0xffffff][bi % 3], bx, 0.94, 9.35, 8); // bunga
      }
      // Pohon peneduh halaman (batang + tajuk berlapis) di luar jalur kendaraan
      silinder(g, 0.16, 2.3, 0x6b4a2f, s * 14.2, 1.15, 11.6, 8);
      silinder(g, 1.25, 1.15, 0x2f7d3a, s * 14.2, 2.85, 11.6, 12);
      silinder(g, 0.85, 0.95, 0x3f9d4a, s * 14.2, 3.75, 11.6, 12);
    }

    // Parkir pengunjung sisi barat: petak bermarka + papan PARKIR
    kotak(g, 6.4, 0.06, 11.0, 0x46536a, -18.6, 0.03, 14.5);
    for (let pk = 0; pk <= 4; pk++) {
      kotak(g, 5.6, 0.08, 0.16, 0xf8fafc, -18.6, 0.04, 9.8 + pk * 2.45);
    }
    kotak(g, 0.16, 0.08, 10.2, 0xfacc15, -15.75, 0.04, 14.7);
    silinder(g, 0.07, 2.5, 0x475569, -15.9, 1.25, 8.9, 8);
    tulisan(g, 'PARKIR', 3.0, '#0f766e', -15.9, 2.75, 8.9);

    // Selasar beratap penghubung fasad utama -> Ruang Jenazah (terintegrasi)
    kotak(g, 12.4, 0.16, 2.0, toskaMuda, 12.6, 3.35, 9.55);
    kotak(g, 12.4, 0.20, 0.18, toskaRS, 12.6, 3.18, 10.5);
    for (const cx of [7.2, 11.2, 15.2, 18.4]) {
      silinder(g, 0.11, 3.2, warna.putih, cx, 1.6, 10.35, 8);
    }
    tulisan(g, 'RUANG JENAZAH ->', 4.2, '#14532d', 12.6, 2.78, 10.62);

    // 6. Penempatan seluruh properti interior & halaman luar Rumah Sakit
    const panelLampuRS = [];
    const entitasDunia = [];
    let ambulan = null;
    let tandu = null;
    let blankar = null;
    let supir = null;
    let perawat = null;
    let dokter = null;
    let resepsionis = null;
    let ranjang = null;
    const timMedis = [];

    if (typeof buatProperti === 'function') {
      // Lobi & Resepsionis (termasuk blankar roda untuk menjemput pasien dari tandu)
      buatProperti('mejaResepsionis', THREE, g, { x: 0.0, y: 0.1, z: -3.6 });
      blankar = buatProperti('blankar', THREE, g, { x: -3.2, y: 0.1, z: -3.2, tanpaLOD: true });
      entitasDunia.push(blankar);
      buatProperti('kursiTunggu', THREE, g, { x: 3.6, y: 0.1, z: 5.4, putarY: Math.PI });
      buatProperti('potTanaman', THREE, g, { x: -4.1, y: 0.1, z: 6.4 });
      buatProperti('potTanaman', THREE, g, { x: 4.1, y: 0.1, z: 6.4 });
      // Backdrop resepsionis berpalang merah + papan informasi + jam dinding lobi
      kotak(g, 5.6, 3.1, 0.14, 0xd7ece9, 0, 1.95, -5.55);
      kotak(g, 1.35, 0.42, 0.10, warna.merah, 0, 2.95, -5.44);
      kotak(g, 0.42, 1.35, 0.10, warna.merah, 0, 2.95, -5.44);
      tulisan(g, 'PENDAFTARAN', 3.6, '#0f766e', 0, 1.85, -5.44);
      kotak(g, 2.3, 1.5, 0.10, 0x0f766e, 4.55, 2.15, -5.6);
      tulisan(g, 'INFO LAYANAN', 2.15, '#0f766e', 4.55, 2.55, -5.52);
      silinder(g, 0.42, 0.09, 0xf8fafc, -4.55, 3.15, -5.62, 18).rotation.x = Math.PI / 2;
      kotak(g, 0.05, 0.34, 0.05, 0x1f2937, -4.55, 3.28, -5.54);
      kotak(g, 0.26, 0.05, 0.05, 0x1f2937, -4.44, 3.15, -5.54);
      // Garis pemandu lantai berwarna: merah ke IGD/periksa, hijau ke ruang pasien
      kotak(g, 0.34, 0.02, 9.6, warna.merah, -1.15, 0.125, 1.2);
      kotak(g, 4.6, 0.02, 0.34, warna.merah, -3.3, 0.125, -3.4);
      kotak(g, 0.34, 0.02, 9.6, 0x2f9e44, 1.15, 0.125, 1.2);
      kotak(g, 4.6, 0.02, 0.34, 0x2f9e44, 3.3, 0.125, 5.6);

      // Kamar Pemeriksaan & Perawatan Pasien (sayap kiri, sisi kanan ranjang terbuka untuk blankar)
      ranjang = buatProperti('ranjangPasien', THREE, g, { x: -11.0, y: 0.1, z: -2.8 });
      buatProperti('ranjangPasien', THREE, g, { x: -11.0, y: 0.1, z: 3.4 }); // Ruang Pasien
      buatProperti('monitorMedis', THREE, g, { x: -11.0, y: 0.1, z: 1.7, putarY: 0.2 });
      buatProperti('lemariMedis', THREE, g, { x: -12.6, y: 0.1, z: 5.6 });
      buatProperti('monitorMedis', THREE, g, { x: -11.0, y: 0.1, z: -4.6, putarY: -0.20 });
      buatProperti('lemariMedis', THREE, g, { x: -12.6, y: 0.1, z: -6.8 });

      // Ruang Khusus Tim Medis (sayap kanan: meja kerja komputer, lemari, kursi tunggu/istirahat)
      buatProperti('mejaKasir', THREE, g, { x: 11.2, y: 0.1, z: -6.4 });
      buatProperti('komputer', THREE, g, { x: 11.2, y: 0.85, z: -6.4, putarY: Math.PI });
      buatProperti('lemariMedis', THREE, g, { x: 7.8, y: 0.1, z: -6.8 });
      buatProperti('kursiTunggu', THREE, g, { x: 13.2, y: 0.1, z: 1.0, putarY: -Math.PI / 2 });

      // Lampu ruangan gantung untuk ketiga ruangan interior
      for (const lx of [-10.0, 0.0, 10.0]) {
        for (const lz of [-2.8, 3.2]) {
          const lm = buatProperti('lampuRuangan', THREE, g, { x: lx, y: 6.2, z: lz, tinggiTangkai: 1.2 });
          if (lm && lm.userData && lm.userData.lampuMaterial) panelLampuRS.push(lm.userData.lampuMaterial);
        }
      }

      // Halaman Luar & Peralatan Gawat Darurat
      buatProperti('kursiStandby', THREE, g, { x: -5.8, y: 0.1, z: 12.0 });
      ambulan = buatProperti('mobilAmbulan', THREE, g, { x: -11, y: 0.1, z: 20, putarY: Math.PI / 2, tanpaLOD: true });
      tandu = buatProperti('tanduMedis', THREE, g, { x: 4.2, y: 0.1, z: -1.6, putarY: 0, tanpaLOD: true });
      entitasDunia.push(tandu);
    }

    if (!modeEtalase && typeof daftarkanLampuOtonom === 'function') {
      daftarkanLampuOtonom({
        tipe: 'interior',
        grup: g,
        posisiLokal: [{ x: -10, y: 5.8, z: 0 }, { x: 0, y: 5.8, z: 0 }, { x: 10, y: 5.8, z: 0 }],
        panelMaterial: panelLampuRS,
        berkas: [],
        pendar: [],
        warnaNyala: 0xf8fafc,
        warnaSore: 0xe2e8f0,
        warnaMati: 0x64748b,
        warnaCahaya: 0xf8fafc,
        jarak: 24,
        intensitasMalam: 0.95,
        intensitasSore: 0.50
      });
    }

    // 7. Aktor Rumah Sakit: Resepsionis, Dokter (+ stetoskop), Perawat/Suster (+ infus), 3 Tim Medis, & Supir Ambulan
    if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
      const skDef = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(0.98) : 0.72;
      const buatPeran = (namaTokoh, lx, ly, lz, rotY = 0, entitasGlobal = false) => {
        const dt = DAFTAR_TOKOH.find(tk => tk.nama === namaTokoh) || { nama: namaTokoh, rambut: 'pendek', ransel: false };
        const kar = buatKarakter(THREE, { ...dt, lambai: false });
        const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 0.98) : skDef;
        kar.scale.setScalar(sk);
        kar.position.set(lx, ly, lz);
        kar.rotation.y = rotY;
        kar.userData.peranMedis = true;
        g.add(kar);
        daftarAktor(kar);
        if (entitasGlobal) entitasDunia.push(kar);
        return kar;
      };

      resepsionis = buatPeran('Resepsionis', 0.0, 0.1, -4.6, 0, true);
      resepsionis.userData.nama = 'Resepsionis RS';
      resepsionis.userData.roleRS = 'Resepsionis: pendaftaran & informasi pasien di lobi';
      dokter = buatPeran('Dokter', -12.2, 0.1, -2.8, Math.PI / 2, true);
      dokter.userData.nama = 'Dokter IGD';
      dokter.userData.roleRS = 'Dokter IGD: memeriksa & menangani pasien di Ruang Pemeriksaan';
      perawat = buatPeran('Perawat', -9.8, 0.1, -3.9, -0.45, true);
      perawat.userData.nama = 'Perawat IGD';
      perawat.userData.roleRS = 'Perawat IGD: infus, monitor EKG & perawatan pasien';
      // Dokter & perawat kedua berjaga di Ruang Pasien (rawat inap)
      const dokterPasien = buatPeran('Dokter', -12.35, 0.1, 3.4, Math.PI / 2, true);
      dokterPasien.userData.nama = 'Dokter Ruang Pasien';
      dokterPasien.userData.roleRS = 'Dokter: visite & pemeriksaan pasien rawat inap';
      const perawatPasien = buatPeran('Perawat', -9.65, 0.1, 2.5, -0.6, true);
      perawatPasien.userData.nama = 'Perawat Ruang Pasien';
      perawatPasien.userData.roleRS = 'Perawat: merawat & memantau pasien rawat inap';
      // Satpam rumah sakit: jaga pintu IGD dan jaga parkir/pos satpam
      const satpamPintu = buatPeran('Security', 3.55, 0.1, 9.7, 0, true);
      satpamPintu.userData.nama = 'Satpam RS (Pintu IGD)';
      satpamPintu.userData.roleRS = 'Satpam: menjaga pintu IGD & mengarahkan pengunjung';
      const satpamParkir = buatPeran('Security', 4.1, 0.1, 13.9, Math.PI, true);
      satpamParkir.userData.nama = 'Satpam RS (Parkir)';
      satpamParkir.userData.roleRS = 'Satpam: menjaga pos satpam, palang & area parkir RS';
      supir = buatPeran('Supir Ambulan', -5.8, 0.34, 12.05, 0, true);
      if (typeof aturPenghuniTempatDuduk === 'function') aturPenghuniTempatDuduk('rs_kursi_standby', supir, 0);
      timMedis.push(buatPeran('Tim Medis', 13.06, 0.34, 0.3, -Math.PI / 2, true));
      timMedis.push(buatPeran('Tim Medis', 13.06, 0.34, 1.0, -Math.PI / 2, true));
      timMedis.push(buatPeran('Tim Medis', 11.2, 0.1, -5.2, Math.PI, true));

      // Pasang alat periksa di tangan Dokter (stetoskop) & Suster/Perawat (set infus)
      if (typeof buatProperti === 'function') {
        const sikuDokter = dokter.userData && dokter.userData.sendi && dokter.userData.sendi.lenganKanan && dokter.userData.sendi.lenganKanan.siku;
        if (sikuDokter) {
          const stetoTangan = buatProperti('alatPeriksa', THREE, sikuDokter, { x: 0.02, y: -0.35, z: 0.06, mode: 'stetoskop', tanpaLOD: true });
          stetoTangan.visible = false;
          dokter.userData.alatStetoskop = stetoTangan;
        }
        const sikuSuster = perawat.userData && perawat.userData.sendi && perawat.userData.sendi.lenganKanan && perawat.userData.sendi.lenganKanan.siku;
        if (sikuSuster) {
          const infusTangan = buatProperti('alatPeriksa', THREE, sikuSuster, { x: 0.02, y: -0.35, z: 0.06, mode: 'infus', tanpaLOD: true });
          infusTangan.visible = false;
          perawat.userData.alatInfus = infusTangan;
        }
      }
    }

    // 8. Sayap Ruang Jenazah / Kamar Mayat (lokal dx = +19.5, dz = 0 -> dunia 169.5, -102.0) + Mobil Jenazah khusus
    const jx = 19.5, jh = 4.6;
    kotak(g, 8.6, 0.12, 12.2, 0xcbd5e1, jx, 0.06, 0);
    kotak(g, 8.2, 0.02, 11.6, 0xe2e8f0, jx, 0.125, 0);
    kotak(g, 8.4, jh, 0.28, 0xe2e8f0, jx, jh / 2, -5.86);
    kotak(g, 0.28, jh, 11.4, 0xe2e8f0, jx - 4.06, jh / 2, 0);
    kotak(g, 0.28, jh, 11.4, 0xe2e8f0, jx + 4.06, jh / 2, 0);
    kotak(g, 3.00, jh, 0.28, 0xe2e8f0, jx - 2.70, jh / 2, 5.86);
    kotak(g, 3.00, jh, 0.28, 0xe2e8f0, jx + 2.70, jh / 2, 5.86);
    kotak(g, 2.40, jh - 2.75, 0.28, 0xe2e8f0, jx, 2.75 + (jh - 2.75) / 2, 5.86);
    kotak(g, 8.95, 0.36, 12.55, 0x334155, jx, jh + 0.16, 0);
    kotak(g, 9.15, 0.16, 12.75, 0xe2e8f0, jx, jh + 0.40, 0); // coping cornice terang atas
    kotak(g, 8.90, 0.18, 12.50, 0x15803d, jx, jh - 0.02, 0);
    // Pilaster sudut, plint pondasi, & kanopi pintu Ruang Jenazah
    kotak(g, 8.56, 0.42, 12.16, 0x64748b, jx, 0.21, 0);
    for (const sx of [-4.12, 4.12]) {
      for (const sz of [-5.88, 0, 5.88]) {
        kotak(g, 0.32, jh + 0.1, 0.32, 0x94a3b8, jx + sx, jh / 2, sz);
      }
    }
    kotak(g, 3.8, 0.18, 1.65, 0x14532d, jx, 3.05, 6.68);
    for (const cx of [-1.65, 1.65]) silinder(g, 0.10, 2.95, 0xcbd5e1, jx + cx, 1.52, 7.36, 10);
    kotakKaca(g, 2.6, 0.08, 0.28, 0xe0f2fe, 0.92, jx, jh - 0.16, 0);
    tulisan(g, 'RUANG JENAZAH', 5.6, '#14532d', jx, jh + 0.88, 6.28);

    const wrapPintuJen = new THREE.Group();
    wrapPintuJen.position.set(jx, 0, 5.86);
    g.add(wrapPintuJen);
    const buatDaunJen = (px) => {
      const dj = new THREE.Group();
      kotakKaca(dj, 1.12, 2.62, 0.07, 0x94a3b8, 0.50, 0, 1.34, 0);
      kotak(dj, 1.18, 0.12, 0.10, 0x14532d, 0, 0.08, 0);
      kotak(dj, 1.18, 0.12, 0.10, 0x14532d, 0, 2.66, 0);
      dj.position.set(px, 0, 0);
      wrapPintuJen.add(dj);
      return dj;
    };
    daftarPintu({
      nama: 'Pintu Ruang Jenazah RS',
      jenisGerak: 'geser',
      xDunia: (b ? b.x : 150) + jx,
      zDunia: (b ? b.z : -102) + 5.86,
      lebar: 2.40,
      tinggi: 2.75,
      tebal: 0.45,
      daunKiri: buatDaunJen(-0.60),
      daunKanan: buatDaunJen(0.60),
      geserMax: 1.05
    });

    let mobilJenazahRef = null;
    let supirJenazahRef = null;
    if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined') {
      if (DAFTAR_PROPERTI.lemariPendinginJenazah) {
        buatProperti('lemariPendinginJenazah', THREE, g, { x: jx, y: 0.12, z: -4.20, tanpaLOD: modeEtalase });
      }
      if (DAFTAR_PROPERTI.mejaJenazah) {
        buatProperti('mejaJenazah', THREE, g, { x: jx, y: 0.12, z: 0, denganPenutup: false, tanpaLOD: modeEtalase });
      }
      if (DAFTAR_PROPERTI.mobilJenazah) {
        mobilJenazahRef = buatProperti('mobilJenazah', THREE, g, { x: jx, y: 0.12, z: 16.5, putarY: 0, tanpaLOD: true });
        if (mobilJenazahRef && mobilJenazahRef.userData) {
          delete mobilJenazahRef.userData.jarakLOD;
          mobilJenazahRef.userData.nama = 'Mobil Jenazah RS';
        }
        if (!modeEtalase && mobilJenazahRef) entitasDunia.push(mobilJenazahRef);
      }
    }
    if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
      const dtSj = DAFTAR_TOKOH.find(tk => tk.nama === 'Supir Mobil Jenazah');
      if (dtSj) {
        supirJenazahRef = buatKarakter(THREE, { ...dtSj, lambai: false });
        const skSj = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtSj.tinggi || 1.01) : 0.72;
        supirJenazahRef.scale.setScalar(skSj);
        supirJenazahRef.position.set(jx - 2.1, 0.14, 17.0);
        supirJenazahRef.userData.nama = 'Supir Mobil Jenazah';
        supirJenazahRef.userData.namaTokoh = 'Supir Mobil Jenazah';
        g.add(supirJenazahRef);
        daftarAktor(supirJenazahRef);
        entitasDunia.push(supirJenazahRef);
      }
      if (typeof daftarkanFasilitasPemakamanRS === 'function') {
        const wx0 = b ? b.x : 150, wz0 = b ? b.z : -102;
        daftarkanFasilitasPemakamanRS({
          THREE,
          grupDunia: grupDunia || g,
          mobilJenazah: mobilJenazahRef,
          supirJenazah: supirJenazahRef,
          posParkir: { x: wx0 + jx, y: 0.12, z: wz0 + 16.5, rot: 0 }
        });
      }
    }

    g.userData.entitasDunia = entitasDunia;
    if (!modeEtalase && typeof daftarkanUnitMedis === 'function') {
      const wx = b ? b.x : 150, wz = b ? b.z : -102;
      daftarkanUnitMedis({
        id: 'unit_medis_rs',
        ambulan,
        supir,
        dokter,
        perawat,
        resepsionis,
        timMedis,
        tandu,
        blankar,
        ranjang,
        posRumahSakit: { x: 139, y: 0.1, z: -82, rotY: Math.PI / 2 },
        posKursiStandbySupir: { x: wx - 5.8, y: 0.34, z: wz + 12.05, rotY: 0 },
        posResepsionis: { x: wx, y: 0.1, z: wz - 4.6, rotY: 0 },
        posDokterAwal: { x: wx - 12.2, y: 0.1, z: wz - 2.8, rotY: Math.PI / 2 },
        posPerawatAwal: { x: wx - 9.8, y: 0.1, z: wz - 3.9, rotY: -0.45 },
        posTanduAwal: { x: wx + 4.2, y: 0.1, z: wz - 1.6, rotY: 0 },
        posBlankarAwal: { x: wx - 3.2, y: 0.1, z: wz - 3.2, rotY: 0 },
        posRanjangRS: { x: wx - 11.0, y: 0.1, z: wz - 2.8, rotY: 0 },
        posRuangTimMedis: [
          { x: wx + 13.06, y: 0.34, z: wz + 0.3, rotY: -Math.PI / 2, duduk: true },
          { x: wx + 13.06, y: 0.34, z: wz + 1.0, rotY: -Math.PI / 2, duduk: true },
          { x: wx + 11.2, y: 0.1, z: wz - 5.2, rotY: Math.PI, duduk: false }
        ]
      });
    }
  }
});
