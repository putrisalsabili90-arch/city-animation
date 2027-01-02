// Bangunan Markas Pemadam Kebakaran 113 realistis (22m x 14m, tinggi 6.4m):
// - Garasi 2 Bay Truk Damkar dapat dimasuki (2 pintu rolling geser fungsional),
// - Ruang Komando Dispatch 113 (mejaKomando, peta operasi) & Ruang Loker/Istirahat (lokerPetugas, rakSelangDamkar, tiang luncur),
// - Menara pantau & pengering selang merah-putih, mobilPemadam, hidranAir, tabungApar,
// - 2 personel Pemadam siaga (1 pelataran armada, 1 ruang komando 113).
// Queue anti-templating #9 (2027-01-02): identifikasi markas damkar =
// armada harus keluar secepatnya (2 bay sectional merah bernomor +
// chevron apron + sirine ambang), komando dispatch 113 siaga 24 jam,
// dan selang basah harus dikeringkan tergantung (menara selang terbuka
// berbraces). Blok helper seragam + atap tumpuk dihapus; siluet lahir
// dari tiga fungsi itu, bukan komposisi bangunan lain.

tambahBangunan({
  nama: 'Pemadam kebakaran',
  tinggiPapan: 17,
  jenis: 'pemadam',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const x = -80, z = 94, w = 22, d = 14, h = 6.4;
    const meta = { punya3D: true };
    tambahUnit('pemadam', x, z, w, d, { tembus: true, tinggiDinding: h });

    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Markas Pemadam Kebakaran 113', x, z, w, d, tinggiPlafon: h - 0.15, tebalDinding: 0.32 });
    }
    tambahKolisi3D(x, -0.02, z + 4.0, 28, 0.14, 24, { kategori: 'lantai' });
    tambahKolisi3D(x, h - 0.1, z, w + 0.6, 0.55, d + 0.6, { kategori: 'bangunan' });

    const struktur = [
      [x, z - 6.84, 22.0, 0.32, h],           // dinding belakang
      [x - 10.84, z, 0.32, 13.26, h],         // dinding kiri
      [x + 10.84, z, 0.32, 13.26, h],         // dinding kanan
      // Dinding depan (+Z): Bay1 (-8.3..-3.7), Bay2 (-1.8..+2.8), Pintu Komando (+5.6..+8.0)
      [x - 9.65, z + 6.84, 2.66, 0.32, h],
      [x - 2.75, z + 6.84, 1.86, 0.32, h],
      [x + 4.20, z + 6.84, 2.76, 0.32, h],
      [x + 9.50, z + 6.84, 2.96, 0.32, h],
      // Sekat dalam: Garasi | Ruang Komando 113 (celah pintu dz -0.9..+0.9)
      [x + 4.00, z - 3.70, 0.28, 5.40, h],
      [x + 4.00, z + 3.70, 0.28, 5.40, h],
      // Interior tidak bertumpuk
      [x - 6.00, z - 5.60, 2.50, 0.90, 2.15], // rak selang bay 1
      [x + 0.40, z - 5.60, 2.50, 0.90, 2.15], // rak selang bay 2
      [x + 7.40, z - 3.90, 2.95, 1.50, 1.45], // meja komando 113
      [x + 9.70, z + 2.60, 0.70, 2.10, 2.00]  // loker petugas
    ];
    for (const [cx, cz, cw, cd, ch] of struktur) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0.08, cz, cw, ch, cd, { kategori: ch > 4 ? 'bangunan' : 'objek' });
    }
    tambahKolisi3D(x - 6.00, 4.45, z + 6.84, 4.60, h - 4.45, 0.32, { kategori: 'bangunan' });
    tambahKolisi3D(x + 0.50, 4.45, z + 6.84, 4.60, h - 4.45, 0.32, { kategori: 'bangunan' });
    tambahKolisi3D(x + 6.80, 2.85, z + 6.84, 2.40, h - 2.85, 0.32, { kategori: 'bangunan' });
    tambahKolisi3D(x + 4.00, 2.70, z, 0.28, h - 2.70, 1.80, { kategori: 'bangunan' });

    // Menara pantau & pengering selang di belakang kanan (clear dari dinding belakang z=87.0)
    rintangan.push([x + 9.0, z - 9.4, 4.0, 4.0, meta]);
    tambahKolisi3D(x + 9.0, 0, z - 9.4, 4.0, 13.5, 4.0, { kategori: 'bangunan' });
  },
  buat(g, b, { THREE, modeEtalase, kotak, kotakKaca, tabung, kerucut, benda, tulisan, warna, daftarPintu, daftarAktor, grupInterior, grupDunia }) {
    const h = 6.4;
    const merah = 0xdc2626;
    const merahTua = 0x991b1b;
    const putih = 0xf8fafc;
    const abu = 0x334155;
    const kuning = 0xfacc15;
    const kaca = warna.kaca || 0x9bd3e6;
    const oranyeApi = 0xf97316;
    const kremSelang = 0xfde68a;
    // Detail mungil markas hanya perlu terbaca dari apron/jalan depan.
    const lodDamkar = (o) => { if (!modeEtalase && o) o.userData.jarakLOD = 210; return o; };

    // 1. Apron beton & lantai garasi epoksi + keramik ruang komando
    kotak(g, 28, 0.12, 24, 0xcbd5e1, 0, 0.06, 4.0);
    kotak(g, 21.6, 0.04, 13.6, 0x64748b, 0, 0.13, 0);
    kotak(g, 6.7, 0.05, 13.3, 0xf1f5f9, 7.35, 0.135, 0);
    for (const gx of [-6.0, 0.5]) {
      kotak(g, 4.4, 0.02, 0.18, kuning, gx, 0.155, 6.1);
      kotak(g, 0.16, 0.02, 9.6, kuning, gx - 2.1, 0.155, 1.2);
      kotak(g, 0.16, 0.02, 9.6, kuning, gx + 2.1, 0.155, 1.2);
    }

    // 2. Dinding luar & jendela atas
    kotak(g, 22.0, h, 0.32, putih, 0, h / 2, -6.84);
    kotak(g, 22.1, 1.25, 0.36, merah, 0, 0.65, -6.84);
    kotak(g, 0.32, h, 13.26, putih, -10.84, h / 2, 0);
    kotak(g, 0.36, 1.25, 13.3, merah, -10.84, 0.65, 0);
    kotak(g, 0.32, h, 13.26, putih, 10.84, h / 2, 0);
    kotak(g, 0.36, 1.25, 13.3, merah, 10.84, 0.65, 0);
    kotakKaca(g, 0.10, 1.8, 3.6, kaca, 0.42, 10.84, 3.4, -1.5);
    kotakKaca(g, 0.10, 1.8, 3.6, kaca, 0.42, -10.84, 3.4, 0);

    // Dinding depan selatan (+Z) dengan 2 pintu garasi truk + pintu kaca Ruang Komando
    kotak(g, 2.66, h, 0.32, putih, -9.65, h / 2, 6.84);
    kotak(g, 1.86, h, 0.32, putih, -2.75, h / 2, 6.84);
    kotak(g, 2.76, h, 0.32, putih, 4.20, h / 2, 6.84);
    kotak(g, 2.96, h, 0.32, putih, 9.50, h / 2, 6.84);
    for (const [sx, sw] of [[-9.65, 2.68], [-2.75, 1.88], [4.20, 2.78], [9.50, 2.98]]) {
      kotak(g, sw, 1.25, 0.36, merah, sx, 0.65, 6.84);
      kotak(g, sw, 0.18, 0.38, kuning, sx, 1.36, 6.84);
    }
    // Ambang atas & sirine merah di atas setiap bay garasi
    for (const gx of [-6.0, 0.5]) {
      kotak(g, 4.64, h - 4.45, 0.32, putih, gx, 4.45 + (h - 4.45) / 2, 6.84);
      kotak(g, 4.95, 0.32, 0.48, merah, gx, 4.55, 6.94);
      // Kubah sirine di ambang bay: menyala saat armada berangkat
      lodDamkar(benda(g, new THREE.SphereGeometry(0.21, 12, 8), 0xef4444, gx, 4.86, 7.05));
      kotak(g, 0.30, 0.10, 0.30, abu, gx, 4.68, 7.05);
      // Nomor bay di ambang agar kru tidak salah masuk garasi
      kotak(g, 1.70, 0.52, 0.10, merahTua, gx, 5.22, 7.02);
      tulisan(g, gx < 0 ? 'BAY 1' : 'BAY 2', 1.55, '#991b1b', gx, 5.22, 7.09);
      // Louver buang asap knalpot truk di ambang atas bay
      kotak(g, 2.60, 0.62, 0.10, abu, gx, 5.95, 7.02);
      for (let s = 0; s < 4; s++) {
        const slat = kotak(g, 2.44, 0.07, 0.16, 0x94a3b8, gx, 5.76 + s * 0.14, 7.06);
        slat.rotation.x = 0.6;
        lodDamkar(slat);
      }
      // Chevron hazard apron: jalur keluar truk tidak boleh terhalang
      for (let c = 0; c < 5; c++) {
        const strip = kotak(g, 0.85, 0.025, 0.24, c % 2 ? abu : kuning, gx - 1.8 + c * 0.9, 0.16, 7.85);
        strip.rotation.y = 0.7;
        lodDamkar(strip);
      }
      // Pintu garasi geser fungsional otomatis: daun sectional merah
      // berderet jendela atas khas pintu apparatus bay damkar
      const wg = new THREE.Group();
      wg.position.set(gx, 0, 6.84);
      g.add(wg);
      const buatD = (px) => {
        const d = new THREE.Group();
        kotak(d, 2.25, 4.30, 0.14, merah, 0, 2.20, 0);
        for (let ly = 0.7; ly <= 3.1; ly += 0.68) kotak(d, 2.12, 0.07, 0.18, putih, 0, ly, 0);
        for (const wx of [-0.72, 0, 0.72]) kotakKaca(d, 0.56, 0.62, 0.18, kaca, 0.55, wx, 3.78, 0);
        kotak(d, 2.25, 0.34, 0.18, kuning, 0, 0.32, 0);
        d.position.set(px, 0, 0);
        wg.add(d);
        return d;
      };
      daftarPintu({
        nama: gx < 0 ? 'Garasi Damkar 1' : 'Garasi Damkar 2',
        jenisGerak: 'geser',
        xDunia: b.x + gx,
        zDunia: b.z + 6.84,
        lebar: 4.60,
        tinggi: 4.45,
        tebal: 0.48,
        daunKiri: buatD(-1.14),
        daunKanan: buatD(1.14),
        geserMax: 1.95
      });
    }

    // Pintu kaca geser Ruang Komando 113
    kotak(g, 2.44, h - 2.85, 0.32, putih, 6.80, 2.85 + (h - 2.85) / 2, 6.84);
    kotak(g, 3.20, 0.22, 1.40, merah, 6.80, 3.00, 7.50);
    kotakKaca(g, 2.80, 1.65, 0.12, kaca, 0.45, 6.80, 4.95, 6.84);
    const wrapKom = new THREE.Group();
    wrapKom.position.set(6.80, 0, 6.84);
    g.add(wrapKom);
    const buatKaca = (px) => {
      const dk = new THREE.Group();
      kotakKaca(dk, 1.12, 2.70, 0.07, kaca, 0.42, 0, 1.38, 0);
      kotak(dk, 1.18, 0.10, 0.10, merah, 0, 0.08, 0);
      kotak(dk, 1.18, 0.10, 0.10, merah, 0, 2.74, 0);
      dk.position.set(px, 0, 0);
      wrapKom.add(dk);
      return dk;
    };
    daftarPintu({
      nama: 'Pintu Komando Damkar 113',
      jenisGerak: 'geser',
      xDunia: b.x + 6.80,
      zDunia: b.z + 6.84,
      lebar: 2.40,
      tinggi: 2.85,
      tebal: 0.45,
      daunKiri: buatKaca(-0.60),
      daunKanan: buatKaca(0.60),
      geserMax: 1.05
    });

    // Sekat berkaca Garasi | Ruang Komando
    kotak(g, 0.28, h, 5.40, putih, 4.00, h / 2, -3.70);
    kotak(g, 0.28, 1.25, 5.40, putih, 4.00, 0.625, 3.70);
    kotak(g, 0.28, 2.55, 5.40, putih, 4.00, h - 1.275, 3.70);
    kotakKaca(g, 0.10, 2.60, 4.90, kaca, 0.30, 4.00, 2.55, 3.70);
    kotak(g, 0.28, h - 2.70, 1.80, putih, 4.00, 2.70 + (h - 2.70) / 2, 0);

    // Fasad digambar dari fungsi markas, bukan panel tempel seragam:
    // pilar merah antar-bay dan sudut fasad, papan siaga komando, dan
    // strut diagonal kanopi pintu komando. Celah bay/pintu tetap bebas.
    for (const px of [-11.02, -2.75, 4.20, 11.02]) {
      kotak(g, 0.34, h, 0.44, merah, px, h / 2, 6.90);
      lodDamkar(kotak(g, 0.44, 0.22, 0.52, kuning, px, h - 0.35, 6.90));
    }
    kotak(g, 2.30, 0.72, 0.10, merahTua, 9.50, 3.55, 7.04);
    tulisan(g, 'SIAGA 24 JAM', 2.15, '#991b1b', 9.50, 3.55, 7.11);
    for (const bx of [5.55, 8.05]) {
      const strut = kotak(g, 0.12, 1.55, 0.12, merahTua, bx, 2.42, 7.55);
      strut.rotation.x = -0.72;
      lodDamkar(strut);
    }
    // Mullion jendela samping ruang loker/komando
    for (const sx of [-1, 1]) {
      for (const mz of [-1.2, 0, 1.2]) lodDamkar(kotak(g, 0.14, 1.84, 0.10, merahTua, sx * 10.92, 3.4, sx < 0 ? mz : -1.5 + mz));
      lodDamkar(kotak(g, 0.14, 0.12, 3.7, merahTua, sx * 10.92, 4.34, sx < 0 ? 0 : -1.5));
    }

    // 3. Satu dak parapet asli (atap tumpuk template dihapus): slab dak
    // + parapet keliling, papan nama berlencana api di fascia depan,
    // skylight di atas kedua bay, tangki air cadangan, antena komando.
    kotak(g, 22.8, 0.50, 14.8, merahTua, 0, h + 0.25, 0);
    kotak(g, 22.8, 0.62, 0.34, merah, 0, h + 0.72, 7.23);
    kotak(g, 22.8, 0.62, 0.34, merah, 0, h + 0.72, -7.23);
    kotak(g, 0.34, 0.62, 14.8, merah, -11.23, h + 0.72, 0);
    kotak(g, 0.34, 0.62, 14.8, merah, 11.23, h + 0.72, 0);
    kotak(g, 22.9, 0.14, 0.46, kuning, 0, h + 1.08, 7.23);
    // Papan nama ditopang dua tiang dari dak, teks bebas dari parapet
    for (const px of [-4.2, 5.8]) kotak(g, 0.20, 1.35, 0.20, abu, px, h + 1.15, 7.10);
    tulisan(g, 'PEMADAM KEBAKARAN 113', 12.6, '#b91c1c', 0.8, h + 1.85, 7.28);
    // Lencana api tegak di kiri papan: lidah api oranye berinti kuning
    const lencanaApiDamkar = new THREE.Group();
    const badanApi = benda(lencanaApiDamkar, new THREE.SphereGeometry(0.78, 14, 10), oranyeApi, 0, 0, 0);
    badanApi.scale.set(1, 1.28, 0.34);
    const ujungApi = kerucut(lencanaApiDamkar, 0.52, 1.35, oranyeApi, 0.30, 1.18, 0, 12);
    ujungApi.scale.z = 0.34;
    ujungApi.rotation.z = -0.42;
    const intiApi = benda(lencanaApiDamkar, new THREE.SphereGeometry(0.42, 12, 8), kuning, 0, -0.22, 0.20);
    intiApi.scale.set(1, 1.35, 0.30);
    lencanaApiDamkar.position.set(-7.55, h + 1.72, 7.28);
    g.add(lencanaApiDamkar);
    tulisan(g, 'KOMANDO 113', 2.8, '#991b1b', 6.80, 3.35, 7.05);
    // Skylight miring di atas tiap bay: garasi terang tanpa lampu siang
    for (const gx of [-6.0, 0.5]) {
      const sky = kotakKaca(g, 3.6, 0.10, 5.2, kaca, 0.50, gx, h + 0.78, -0.6);
      sky.rotation.x = 0.16;
      for (const fx of [-1.78, 1.78]) {
        const rangka = kotak(g, 0.16, 0.30, 5.3, merahTua, gx + fx, h + 0.72, -0.6);
        rangka.rotation.x = 0.16;
        lodDamkar(rangka);
      }
    }
    // Tangki air cadangan horizontal di dak belakang kiri + pipa turun
    const tangkiAir = tabung(g, 1.02, 1.02, 4.4, 0x2563eb, -8.3, h + 1.62, -4.6, 14);
    tangkiAir.rotation.z = Math.PI / 2;
    for (const tx of [-9.9, -6.7]) kotak(g, 0.28, 1.15, 1.5, abu, tx, h + 0.85, -4.6);
    tabung(g, 0.11, 0.11, 2.6, 0x94a3b8, -10.35, h + 0.4, -4.6, 8);
    tulisan(g, 'AIR', 1.15, '#1d4ed8', -8.3, h + 1.62, -3.52);
    // Antena radio ruang komando + beacon merah di dak kanan
    tabung(g, 0.05, 0.07, 3.4, abu, 9.9, h + 2.15, -5.6, 6);
    lodDamkar(kotak(g, 1.15, 0.07, 0.07, abu, 9.9, h + 3.45, -5.6));
    lodDamkar(kotak(g, 0.80, 0.07, 0.07, abu, 9.9, h + 3.05, -5.6));
    lodDamkar(benda(g, new THREE.SphereGeometry(0.17, 10, 8), 0xef4444, 9.9, h + 3.98, -5.6));

    // 4. Menara selang terbuka di belakang kanan (dz = -9.4): selang
    // basah digantung mengering di rangka berbraces, kabin pantau kaca
    // di puncak. Kolisi menara 4x4 lama tidak berubah.
    const menaraSelangDamkar = new THREE.Group();
    menaraSelangDamkar.position.set(9.0, 0, -9.4);
    g.add(menaraSelangDamkar);
    kotak(menaraSelangDamkar, 4.15, 0.50, 4.15, abu, 0, 0.25, 0);
    // Dinding belakang tipis agar selang terbaca dari apron depan
    kotak(menaraSelangDamkar, 3.85, 10.6, 0.22, putih, 0, 5.55, -1.82);
    kotak(menaraSelangDamkar, 3.85, 1.25, 0.26, merah, 0, 0.95, -1.82);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      kotak(menaraSelangDamkar, 0.36, 11.0, 0.36, merah, sx * 1.78, 5.75, sz * 1.78);
    for (const by of [2.35, 4.65, 6.95, 9.25]) {
      kotak(menaraSelangDamkar, 3.92, 0.34, 0.20, putih, 0, by, 1.82);
      kotak(menaraSelangDamkar, 0.20, 0.34, 3.92, putih, -1.82, by, 0);
      kotak(menaraSelangDamkar, 0.20, 0.34, 3.92, putih, 1.82, by, 0);
    }
    // Braces diagonal muka depan bergantian arah tiap tingkat
    for (let t = 0; t < 4; t++) {
      const brace = kotak(menaraSelangDamkar, 4.55, 0.16, 0.14, abu, 0, 1.45 + t * 2.3, 1.86);
      brace.rotation.z = (t % 2 ? -1 : 1) * 0.55;
      lodDamkar(brace);
    }
    // Tiga selang tergantung mengering: dua kaki + lengkung U di bawah
    for (const [hx, warnaSelang] of [[-1.15, kremSelang], [0, merah], [1.15, kremSelang]]) {
      for (const dx of [-0.24, 0.24]) {
        const kaki = tabung(menaraSelangDamkar, 0.10, 0.10, 5.6, warnaSelang, hx + dx, 7.15, 1.55, 8);
        kaki.castShadow = false;
        lodDamkar(kaki);
      }
      const lengkung = benda(menaraSelangDamkar, new THREE.TorusGeometry(0.24, 0.10, 8, 14, Math.PI), warnaSelang, hx, 4.35, 1.55);
      lengkung.rotation.z = Math.PI;
      lengkung.castShadow = false;
      lodDamkar(lengkung);
      lodDamkar(kotak(menaraSelangDamkar, 0.62, 0.22, 0.24, 0xd9a62e, hx, 10.02, 1.55));
    }
    tulisan(menaraSelangDamkar, 'SELANG', 1.9, '#991b1b', 0, 3.22, 1.98);
    // Kabin pantau kaca + atap limas + beacon
    kotak(menaraSelangDamkar, 4.25, 0.34, 4.25, merahTua, 0, 11.05, 0);
    kotakKaca(menaraSelangDamkar, 3.55, 1.65, 3.55, kaca, 0.46, 0, 12.05, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      kotak(menaraSelangDamkar, 0.20, 1.75, 0.20, merah, sx * 1.78, 12.05, sz * 1.78);
    const atapKabin = kerucut(menaraSelangDamkar, 3.15, 1.35, merahTua, 0, 13.55, 0, 4);
    atapKabin.rotation.y = Math.PI / 4;
    tabung(menaraSelangDamkar, 0.05, 0.05, 0.85, abu, 0, 14.55, 0, 6);
    lodDamkar(benda(menaraSelangDamkar, new THREE.SphereGeometry(0.19, 10, 8), 0xef4444, 0, 15.05, 0));

    // 5. Interior LOD & properti eksterior (tanpaLOD hanya di modeEtalase!)
    if (typeof buatProperti === 'function') {
      const ig = grupInterior ? grupInterior(g, 100) : g;
      for (const lx of [-6.0, 0.5, 7.4]) {
        kotakKaca(ig, 2.2, 0.08, 0.35, 0xfef9c3, 0.9, lx, h - 0.18, 0);
      }
      // Tiang luncur kuningan ikonik pemadam
      tabung(ig, 0.08, 0.08, h - 0.3, 0xd9a62e, 5.2, h / 2, 2.8, 10);
      buatProperti('rakSelangDamkar', THREE, ig, { x: -6.0, y: 0.14, z: -5.6, tanpaLOD: modeEtalase });
      buatProperti('rakSelangDamkar', THREE, ig, { x: 0.4, y: 0.14, z: -5.6, tanpaLOD: modeEtalase });
      buatProperti('mejaKomando', THREE, ig, { x: 7.4, y: 0.14, z: -3.9, warna: 0x991b1b, judul: 'DISPATCH 113', tanpaLOD: modeEtalase });
      buatProperti('lokerPetugas', THREE, ig, { x: 9.7, y: 0.14, z: 2.6, putarY: -Math.PI / 2, warna: 0x991b1b, warnaPintu: 0xdc2626, jumlah: 4, tanpaLOD: modeEtalase });
      buatProperti('tabungApar', THREE, ig, { x: 3.4, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
      buatProperti('tabungApar', THREE, ig, { x: -10.1, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
      // Eksterior armada & hidran (truk Damkar dilepas ke entitasDunia agar bisa melaju isi air sungai & padamkan api!)
      const trukDamkar = buatProperti('mobilPemadam', THREE, g, { x: -5.8, y: 0.14, z: 12.2, putarY: 0, tanpaLOD: true });
      if (trukDamkar && trukDamkar.userData) {
        delete trukDamkar.userData.jarakLOD;
        trukDamkar.userData.nama = 'Mobil Pemadam 113';
      }
      g.userData._trukDamkarRef = trukDamkar;
      buatProperti('hidranAir', THREE, g, { x: 9.8, y: 0.14, z: 11.0, tanpaLOD: modeEtalase });
      buatProperti('hidranAir', THREE, g, { x: -10.5, y: 0.14, z: 11.0, tanpaLOD: modeEtalase });
    }

    // 6. Awak Armada Damkar 113 (1 Supir Damkar + 2 Pemadam lapangan dapat berangkat bersama truk) + 1 petugas Komando 113
    if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
      const dtSupir = DAFTAR_TOKOH.find(tk => tk.nama === 'Supir Damkar');
      const dtDamkar = DAFTAR_TOKOH.find(tk => tk.nama === 'Pemadam');
      const trukRef = g.userData._trukDamkarRef || null;
      const entitas = [];
      if (trukRef) entitas.push(trukRef);

      let akSupir = null;
      if (dtSupir) {
        const skS = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtSupir.tinggi || 1.02) : 0.72;
        akSupir = buatKarakter(THREE, { ...dtSupir, lambai: false });
        akSupir.scale.setScalar(skS);
        akSupir.position.set(-8.2, 0.15, 13.4);
        akSupir.rotation.y = 0.2;
        akSupir.userData.nama = 'Supir Damkar 113';
        akSupir.userData.namaTokoh = 'Supir Damkar';
        g.add(akSupir);
        daftarAktor(akSupir);
        entitas.push(akSupir);
      }

      const awakPemadam = [];
      if (dtDamkar) {
        const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtDamkar.tinggi || 1.02) : 0.72;
        const daftarLapangan = [
          { label: 'Pemadam 1 (Armada)', lx: -3.2, lz: 12.8, ry: -0.15 },
          { label: 'Pemadam 2 (Armada)', lx: -1.3, lz: 12.8, ry: -0.15 }
        ];
        for (const p of daftarLapangan) {
          const ak = buatKarakter(THREE, { ...dtDamkar, lambai: false });
          ak.scale.setScalar(sk);
          ak.position.set(p.lx, 0.15, p.lz);
          ak.rotation.y = p.ry;
          ak.userData.nama = p.label;
          ak.userData.namaTokoh = 'Pemadam';
          ak.userData.gerakTugas = 'siaga_damkar';
          g.add(ak);
          daftarAktor(ak);
          entitas.push(ak);
          awakPemadam.push(ak);
        }

        // Petugas standby tetap di Ruang Komando Dispatch 113
        const akKom = buatKarakter(THREE, { ...dtDamkar, lambai: false });
        akKom.scale.setScalar(sk);
        akKom.position.set(7.4, 0.15, -2.2);
        akKom.rotation.y = Math.PI;
        akKom.userData.nama = 'Pemadam 3 (Komando 113)';
        akKom.userData.namaTokoh = 'Pemadam';
        akKom.userData.gerakTugas = 'lapor_radio_ht';
        g.add(akKom);
        daftarAktor(akKom);
      }

      if (entitas.length > 0) g.userData.entitasDunia = entitas;
      if (typeof daftarkanMarkasDamkar === 'function') {
        daftarkanMarkasDamkar({
          THREE,
          grupDunia: grupDunia || g,
          truk: trukRef,
          supir: akSupir,
          pemadam: awakPemadam,
          posParkir: { x: b.x - 5.8, y: 0.14, z: b.z + 12.2, rot: 0 }
        });
      }
    }
  }
});
