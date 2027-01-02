// Kompleks Gedung Pusat Kota realistis:
// 1. Menara Utama pencakar langit 'RYULAB CITY TOWER' (tinggi 38m):
//    - Pintu Kaca Geser Otomatis dijaga karakter Security di depan pintu masuk.
//    - Lobi Korporat berkaca dengan karakter Receptionist standby di meja resepsionis,
//      karpet merah menuju Lift interaktif, sofa tamu, & tanaman hias.
//    - Lift interaktif (Lantai 1 Lobi <-> Lantai Penthouse y=31.0m) dengan pintu geser & kabin bergerak.
//    - Ruangan Boss RYULAB di Lantai Penthouse berpemandangan kaca panorama 270 derajat,
//      meja eksekutif CEO, karakter Boss Raden (karakter_boss_raden.js) yang dikawal 2 Bodyguard kekar.
//    - Plang Merah Tulisan Putih 'RYULAB CITY TOWER' di mahkota & kanopi lobi, helipad + menara antena.
// 2. 4 Gedung Perkantoran Modern bertingkat dengan podium kaca, kanopi, grid curtain wall, & rooftop chiller.
// 3. Plaza Pusat Kota berpaving granit dengan air mancur bundar & pohon peneduh.

tambahBangunan({
  nama: 'Pusat kota',
  tinggiPapan: 46,
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const meta = { punya3D: true };

    // 1. Menara Utama RYULAB CITY TOWER di (60, -112), tapak 14m x 12m, tinggi 38m
    const ux = 60, uz = -112, uw = 14, ud = 12, ut = 38;
    const hLobi = 5.2;
    const yBoss = 31.0;
    const hBoss = 5.2;
    tambahUnit('menaraUtama', ux, uz, uw, ud, { tembus: true, t: ut, c: 0x334155 });
    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Lobi RYULAB CITY TOWER', x: ux, z: uz, w: uw, d: ud, yDasar: 0, tinggiPlafon: hLobi - 0.1, tebalDinding: 0.36 });
      tambahAreaRuangan({ nama: 'Ruangan Boss RYULAB', x: ux, z: uz, w: uw, d: ud, yDasar: yBoss, tinggiPlafon: hBoss - 0.1, tebalDinding: 0.36 });
    }
    // Lantai 1 Lobi & Badan Menara Tengah (di antara plafon Lobi dan lantai Penthouse)
    tambahKolisi3D(ux, -0.02, uz, 15.0, 0.16, 13.0, { kategori: 'lantai' });
    tambahKolisi3D(ux, hLobi, uz, uw + 0.4, (yBoss - 0.20) - hLobi, ud + 0.4, { kategori: 'bangunan' });

    // Dinding & Perabot Lantai 1 Lobi (tengah x=-2..+2 terbuka lebar menuju Lift!)
    const dindingLobi = [
      [ux, uz - ud / 2 + 0.18, uw, 0.36, hLobi],            // belakang utara
      [ux - uw / 2 + 0.18, uz, 0.36, ud - 0.80, hLobi],     // kiri barat
      [ux + uw / 2 - 0.18, uz, 0.36, ud - 0.80, hLobi],     // kanan timur
      // Dinding depan selatan dengan celah pintu kaca geser lebar 4.0m (x: 58..62)
      [ux - 4.50, uz + ud / 2 - 0.18, 4.96, 0.36, hLobi],
      [ux + 4.50, uz + ud / 2 - 0.18, 4.96, 0.36, hLobi],
      // Dinding samping ruang Lift Lobi (dinding utara menjadi belakang poros; kabin tengah terbuka untuk naik lift)
      [ux - 1.56, uz - 4.72, 0.44, 1.72, hLobi],
      [ux + 1.56, uz - 4.72, 0.44, 1.72, hLobi],
      // Meja Resepsionis di sayap kiri lobi & Area Sofa Tunggu di sayap kanan lobi
      [ux - 3.85, uz - 0.30, 3.20, 0.88, 1.12],             // meja resepsionis
      [ux + 4.85, uz + 1.50, 1.10, 2.30, 0.90],             // sofa tunggu kanan depan
      [ux + 4.85, uz - 1.40, 1.10, 2.30, 0.90],             // sofa tunggu kanan belakang
      [ux + 3.55, uz + 0.05, 0.78, 1.40, 0.52]              // meja tamu lobi
    ];
    for (const [cx, cz, cw, cd, ch] of dindingLobi) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0.08, cz, cw, ch, cd);
    }
    tambahKolisi3D(ux, 3.45, uz + ud / 2 - 0.18, 4.0, hLobi - 3.45, 0.36, { kategori: 'bangunan' });

    // Lantai Penthouse Ruangan Boss (yBoss = 31.0 .. 36.2) — hanya di RINTANGAN_3D agar tidak menghalangi Lobi!
    tambahKolisi3D(ux, yBoss - 0.16, uz, uw + 0.2, 0.16, ud + 0.2, { kategori: 'lantai' });
    tambahKolisi3D(ux, yBoss + hBoss, uz, uw + 0.4, ut - (yBoss + hBoss), ud + 0.4, { kategori: 'bangunan' });
    const kolisiPenthouse = [
      // 4 Dinding kaca panorama pengaman keliling Ruangan Boss
      [ux, uz - ud / 2 + 0.18, uw, 0.36, hBoss],
      [ux, uz + ud / 2 - 0.18, uw, 0.36, hBoss],
      [ux - uw / 2 + 0.18, uz, 0.36, ud - 0.60, hBoss],
      [ux + uw / 2 - 0.18, uz, 0.36, ud - 0.60, hBoss],
      // Dinding samping & belakang ruang Lift Penthouse
      [ux, uz - 5.56, 3.40, 0.36, hBoss],
      [ux - 1.56, uz - 4.72, 0.44, 1.72, hBoss],
      [ux + 1.56, uz - 4.72, 0.44, 1.72, hBoss],
      // Perabot Ruangan Boss (meja eksekutif CEO, kursi pimpinan, sofa VIP barat, lemari trofi timur)
      [ux, uz + 2.35, 3.40, 1.15, 0.98],
      [ux, uz + 4.25, 1.40, 1.20, 1.95],
      [ux - 5.15, uz - 0.35, 1.15, 3.10, 0.92],
      [ux - 3.75, uz - 0.35, 0.85, 1.70, 0.52],
      [ux + 6.05, uz - 0.20, 0.85, 3.80, 2.80]
    ];
    for (const [cx, cz, cw, cd, ch] of kolisiPenthouse) {
      tambahKolisi3D(cx, yBoss, cz, cw, ch, cd, { kategori: ch > 3.5 ? 'bangunan' : 'objek' });
    }

    // Atap + helipad Ryulab City Tower PADAT untuk helikopter: permukaan atas
    // pelat atap y=39,625 dan pad lingkaran y=39,64 (lihat pembuat menaraUtama).
    // Badan menara & mahkota solid dari samping agar helikopter tidak tembus,
    // dan permukaan pendaratan terdaftar agar pemain/NPC bisa mendarat &
    // lepas landas dari helipad tower.
    const yAtapTower = ut + 1.625;
    const yHelipadTower = ut + 1.64;
    tambahKolisi3D(ux, yHelipadTower - 0.36, uz, uw + 0.8, 0.36, ud + 0.8,
      { kategori: 'lantai', nama: 'Atap Ryulab City Tower' });
    if (typeof tambahKolisiHelikopter === 'function') {
      tambahKolisiHelikopter(ux, 0, uz, uw + 0.4, ut, ud + 0.4,
        { nama: 'Badan Ryulab City Tower' });
      tambahKolisiHelikopter(ux, ut, uz, uw + 0.8, yHelipadTower - ut, ud + 0.8,
        { nama: 'Mahkota & atap Ryulab City Tower' });
      // Plang nama di band mahkota (di bawah atap) + antena di sudut atap.
      tambahKolisiHelikopter(ux, ut - 1.75, uz + ud / 2 + 0.15, uw + 0.4, 1.7, 0.45,
        { nama: 'Plang Ryulab City Tower selatan' });
      tambahKolisiHelikopter(ux, ut - 1.75, uz - ud / 2 - 0.15, uw + 0.4, 1.7, 0.45,
        { nama: 'Plang Ryulab City Tower utara' });
      tambahKolisiHelikopter(ux + 6.4, yHelipadTower, uz - 5.2, 0.55, 7.5, 0.55,
        { nama: 'Antena Ryulab City Tower' });
    }
    if (typeof tambahPermukaanPendaratanHelikopter === 'function') {
      tambahPermukaanPendaratanHelikopter({
        id: 'ryulab-tower-atap', nama: 'Atap Ryulab City Tower',
        x: ux, z: uz, yPermukaan: yAtapTower, w: uw + 0.8, d: ud + 0.8
      });
      tambahPermukaanPendaratanHelikopter({
        id: 'ryulab-tower-helipad', nama: 'Helipad Ryulab City Tower',
        x: ux, z: uz, yPermukaan: yHelipadTower, radius: 4.2
      });
    }

    // 2. Empat Gedung Perkantoran Modern Pendukung — masing-masing memiliki Lobi Kaca Lantai 1 berruangan & pintu fungsional!
    [
      [-16, -12, 24, 0x476582, 'GRAHA RYULAB'],
      [16, -12, 22, 0x8f6b4e, 'WISMA NUSANTARA'],
      [-18, 4, 19, 0x4e7562, 'MENARA BARAT'],
      [18, 4, 28, 0x64748b, 'MENARA TIMUR']
    ].forEach(([dx, dz, t, c, namaGedung]) => {
      const mx = 60 + dx, mz = -95 + dz, mw = 10, md = 10, hl = 3.8;
      tambahUnit('menara', mx, mz, mw, md, { tembus: true, t, c, namaGedung });
      if (typeof tambahAreaRuangan === 'function') {
        tambahAreaRuangan({ nama: `Lobi ${namaGedung}`, x: mx, z: mz, w: mw, d: md, tinggiPlafon: hl - 0.1, tebalDinding: 0.28 });
      }
      tambahKolisi3D(mx, hl, mz, mw + 0.3, t - hl, md + 0.3, { kategori: 'bangunan' });
      const dM = [
        [mx, mz - 4.86, 10.0, 0.28, hl],
        [mx - 4.86, mz, 0.28, 9.36, hl],
        [mx + 4.86, mz, 0.28, 9.36, hl],
        [mx - 3.20, mz + 4.86, 3.56, 0.28, hl],
        [mx + 3.20, mz + 4.86, 3.56, 0.28, hl],
        [mx, mz - 2.60, 3.20, 0.85, 1.05]
      ];
      for (const [cx, cz, cw, cd, ch] of dM) {
        rintangan.push([cx, cz, cw, cd, meta]);
        tambahKolisi3D(cx, 0.08, cz, cw, ch, cd, { kategori: ch > 2 ? 'bangunan' : 'objek' });
      }
      tambahKolisi3D(mx, 2.75, mz + 4.86, 2.80, hl - 2.75, 0.28, { kategori: 'bangunan' });
    });

    // 3. Plaza Pusat Kota & Air Mancur Bundar di tengah (60, -92)
    tambahUnit('plazaKota', 60, -92, 24, 16, { tembus: true });
    tambahKolisi3D(60, -0.02, -94, 46, 0.10, 34, { kategori: 'lantai' });
    rintangan.push([60, -92, 4.6, 4.6, meta]);
    tambahKolisi3D(60, 0.08, -92, 4.6, 1.6, 4.6);
  },
  pembuat: {
    menaraUtama(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, kerucut, tulisan, daftarPintu, daftarAktor }) {
      const w = b.w, d = b.d, t = b.t || 38;
      const hLobi = 5.2;
      const yBoss = 31.0;
      const hBoss = 5.2;
      const bajaGelap = 0x1e293b;
      const bajaTerang = 0x475569;
      const kacaBiru = 0x38bdf8;
      const kacaLobi = 0x9bd3e6;
      const marmer = 0xe2e8f0;
      const merahPlang = '#dc2626';
      const merahHex = 0xdc2626;
      const emasHex = 0xd9a62e;
      const kayuMewah = 0x3f2314;
      const kulitGelap = 0x18181b;
      const krom = 0xd4d8de;

      // =====================================================================
      // 1. LANTAI 1: LOBI UTAMA RYULAB CITY TOWER (y = 0 .. 5.2m)
      // =====================================================================
      kotak(g, w + 1.2, 0.14, d + 1.2, marmer, 0, 0.07, 0);
      // Karpet merah VIP dari pintu kaca geser langsung menuju Lift RYULAB
      kotak(g, 2.50, 0.02, 9.20, 0x991b1b, 0, 0.15, 0.90);
      kotak(g, 2.66, 0.015, 9.24, emasHex, 0, 0.145, 0.90);
      // Plafon lobi & strip lampu LED modern
      kotak(g, w - 0.2, 0.22, d - 0.2, 0xf1f5f9, 0, hLobi - 0.11, 0);
      for (const lx of [-3.6, 0, 3.6]) kotak(g, 0.24, 0.05, 8.8, 0xfef9c3, lx, hLobi - 0.24, 0.4);

      kotak(g, w, hLobi, 0.36, bajaGelap, 0, hLobi / 2, -d / 2 + 0.18);
      for (const s of [-1, 1]) {
        const xd = s * (w / 2 - 0.18);
        kotak(g, 0.36, 0.90, d - 0.80, bajaGelap, xd, 0.45, 0);
        kotak(g, 0.36, 0.95, d - 0.80, bajaGelap, xd, hLobi - 0.475, 0);
        kotakKaca(g, 0.10, hLobi - 1.85, d - 1.40, kacaLobi, 0.32, xd, hLobi / 2, 0);
        // Segmen kaca depan kiri & kanan pintu lobi
        const xc = s * 4.50;
        const zd = d / 2 - 0.18;
        kotak(g, 4.96, 0.80, 0.36, bajaGelap, xc, 0.40, zd);
        kotak(g, 4.96, 1.00, 0.36, bajaGelap, xc, hLobi - 0.50, zd);
        kotakKaca(g, 4.40, hLobi - 1.80, 0.10, kacaLobi, 0.30, xc, hLobi / 2, zd);
      }
      // dadoGranitLobiRyulab: kaki fasad lobi granit hitam berlis emas di
      // bawah kaca (celah pintu geser tengah bebas), pita merah transisi
      // lobi ke badan menara di tepi atasnya.
      for (const s of [-1, 1]) {
        kotak(g, 4.70, 0.72, 0.10, 0x111827, s * 4.50, 0.50, d / 2 + 0.02);
        kotak(g, 4.70, 0.07, 0.12, emasHex, s * 4.50, 0.90, d / 2 + 0.02);
        kotak(g, 4.70, 0.10, 0.14, 0x111827, s * 4.50, 0.19, d / 2 + 0.03);
      }
      kotak(g, w + 0.30, 0.34, d + 0.30, merahHex, 0, hLobi + 0.17, 0);
      kotak(g, w + 0.36, 0.08, d + 0.36, emasHex, 0, hLobi + 0.38, 0);

      // Ambang atas pintu lobi + Kanopi kaca depan bertiang marmer
      kotak(g, 4.0, hLobi - 3.45, 0.36, bajaGelap, 0, 3.45 + (hLobi - 3.45) / 2, d / 2 - 0.18);
      kotak(g, 8.8, 0.24, 3.2, bajaGelap, 0, 4.65, d / 2 + 1.55);
      kotakKaca(g, 8.2, 0.08, 2.6, kacaLobi, 0.44, 0, 4.78, d / 2 + 1.55);
      for (const tx of [-4.0, 4.0]) silinder(g, 0.22, 4.55, marmer, tx, 2.30, d / 2 + 2.95, 10);
      // kabelKanopiRyulab: batang tarik baja dari fasad menahan tepi
      // depan kanopi kaca lobi (struktur kanopi terbaca, bukan pelat melayang)
      for (const tx of [-3.6, 3.6]) {
        const kabel = kotak(g, 0.05, 0.05, 3.30, krom, tx, 5.05, d / 2 + 1.45);
        kabel.rotation.x = 0.24;
        kotak(g, 0.16, 0.30, 0.10, bajaGelap, tx, 5.42, d / 2 + 0.02);
      }

      // Pos Podium Security ramping di sisi kiri luar pintu utama (tidak menghalangi pintu!)
      kotak(g, 0.62, 1.06, 0.52, bajaGelap, -3.72, 0.67, d / 2 + 0.95);
      kotak(g, 0.66, 0.06, 0.56, merahHex, -3.72, 1.22, d / 2 + 0.95);
      tulisan(g, 'SECURITY', 0.95, '#1e293b', -3.72, 0.85, d / 2 + 1.23);

      // Pintu Kaca Geser Otomatis Lobi RYULAB CITY TOWER
      const wrapPintu = new THREE.Group();
      wrapPintu.position.set(0, 0, d / 2 - 0.18);
      g.add(wrapPintu);
      const buatDaunLobi = (px) => {
        const daun = new THREE.Group();
        kotakKaca(daun, 1.88, 3.24, 0.08, kacaLobi, 0.42, 0, 1.72, 0);
        kotak(daun, 1.98, 0.14, 0.12, merahHex, 0, 0.12, 0);
        kotak(daun, 1.98, 0.14, 0.12, merahHex, 0, 3.36, 0);
        kotak(daun, 0.08, 0.85, 0.16, krom, 0, 1.55, 0.06);
        daun.position.set(px, 0, 0);
        wrapPintu.add(daun);
        return daun;
      };
      const lampuSensor = kotak(g, 0.46, 0.12, 0.18, 0x38c96b, 0, 3.65, d / 2 + 0.05);
      daftarPintu({
        nama: 'Pintu Lobi Ryulab City Tower',
        jenisGerak: 'geser',
        xDunia: b.x,
        zDunia: b.z + d / 2 - 0.18,
        lebar: 4.0,
        tinggi: 3.45,
        tebal: 0.5,
        daunKiri: buatDaunLobi(-1.0),
        daunKanan: buatDaunLobi(1.0),
        geserMax: 1.78,
        lampu: lampuSensor
      });

      // Meja Resepsionis Korporat di sayap kiri lobi (-3.85, -0.30) + komputer & papan RECEPTIONIST
      kotak(g, 3.16, 1.02, 0.84, marmer, -3.85, 0.65, -0.30);
      kotak(g, 3.22, 0.08, 0.90, merahHex, -3.85, 1.18, -0.30);
      kotak(g, 0.62, 0.38, 0.05, 0x0f172a, -3.85, 1.48, -0.22); // monitor resepsionis
      kotak(g, 0.56, 0.32, 0.06, 0x38bdf8, -3.85, 1.48, -0.24); // layar monitor ke arah resepsionis
      kotak(g, 0.12, 0.14, 0.12, krom, -3.85, 1.28, -0.22);
      kotak(g, 0.42, 0.04, 0.24, 0xf8fafc, -2.90, 1.24, -0.28); // buku tamu
      tulisan(g, 'RECEPTIONIST', 2.2, '#1e293b', -3.85, 0.72, 0.14);

      // Area Sofa Tunggu VIP di sayap kanan lobi + Meja Tamu & Tanaman Hias Sudut
      for (const sz of [1.50, -1.40]) {
        kotak(g, 1.02, 0.40, 2.20, 0x334155, 4.85, 0.34, sz);
        kotak(g, 0.22, 0.50, 2.20, bajaGelap, 5.26, 0.74, sz);
      }
      kotak(g, 0.74, 0.44, 1.36, marmer, 3.55, 0.36, 0.05);
      kotakKaca(g, 0.78, 0.05, 1.40, kacaLobi, 0.55, 3.55, 0.60, 0.05);
      for (const [px, pz] of [[-5.8, 4.4], [5.8, 4.4], [-5.8, -4.4], [5.8, -4.4]]) {
        if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.potTanaman) {
          buatProperti('potTanaman', THREE, g, { x: px, y: 0.14, z: pz, skala: 1.25, tanpaLOD: modeEtalase });
        } else {
          silinder(g, 0.32, 0.54, 0x334155, px, 0.41, pz, 10);
          silinder(g, 0.08, 0.90, 0x5c4033, px, 1.05, pz, 8);
          kerucut(g, 0.58, 1.25, 0x15803d, px, 1.80, pz, 10);
        }
      }

      // =====================================================================
      // 2. POROS & PINTU LIFT INTERAKTIF (LANTAI 1 LOBI & LANTAI PENTHOUSE)
      // =====================================================================
      const buatBingkaiDanPintuLift = (yLantai, teksAtas) => {
        // Dinding samping & belakang poros lift (tengah hollow untuk kabin lift)
        kotak(g, 3.40, hLobi - 0.2, 0.34, bajaTerang, 0, yLantai + (hLobi - 0.2) / 2, -5.56);
        kotak(g, 0.42, hLobi - 0.2, 1.72, bajaTerang, -1.56, yLantai + (hLobi - 0.2) / 2, -4.72);
        kotak(g, 0.42, hLobi - 0.2, 1.72, bajaTerang, 1.56, yLantai + (hLobi - 0.2) / 2, -4.72);
        kotak(g, 3.40, hLobi - 2.95, 0.24, bajaGelap, 0, yLantai + 2.82 + (hLobi - 2.95) / 2, -3.90);
        // Lis bingkai pintu lift stainless + panel tombol panggil
        kotak(g, 2.74, 0.14, 0.26, krom, 0, yLantai + 2.78, -3.86);
        for (const sx of [-1.34, 1.34]) kotak(g, 0.14, 2.78, 0.26, krom, sx, yLantai + 1.39, -3.86);
        kotak(g, 0.24, 0.46, 0.08, bajaGelap, 1.58, yLantai + 1.48, -3.80);
        const lampu = kotak(g, 0.12, 0.14, 0.09, 0xf59e0b, 1.58, yLantai + 1.56, -3.77);
        tulisan(g, teksAtas, 3.1, merahPlang, 0, yLantai + 3.42, -3.76);

        // 2 Daun pintu geser lift stainless steel
        const daunKiri = new THREE.Group();
        kotak(daunKiri, 1.24, 2.70, 0.08, krom, 0, 1.35, 0);
        kotak(daunKiri, 0.04, 2.50, 0.10, bajaGelap, 0.60, 1.35, 0);
        daunKiri.position.set(-0.63, yLantai, -3.86);
        g.add(daunKiri);

        const daunKanan = new THREE.Group();
        kotak(daunKanan, 1.24, 2.70, 0.08, krom, 0, 1.35, 0);
        kotak(daunKanan, 0.04, 2.50, 0.10, bajaGelap, -0.60, 1.35, 0);
        daunKanan.position.set(0.63, yLantai, -3.86);
        g.add(daunKanan);

        return { daunKiri, daunKanan, lampu };
      };

      const liftLobi = buatBingkaiDanPintuLift(0.14, 'LIFT -> RUANGAN BOSS');
      const liftBoss = buatBingkaiDanPintuLift(yBoss, 'LIFT -> LOBI LANTAI 1');

      // Kabin Lift 3D Bergerak Vertikal (Lantai 1 <-> Penthouse Ruangan Boss)
      const kabinLift = new THREE.Group();
      kabinLift.position.set(0, 0.14, -4.65);
      kotak(kabinLift, 2.48, 0.10, 1.48, marmer, 0, 0.05, 0);             // lantai kabin marmer
      kotak(kabinLift, 2.48, 0.12, 1.48, 0x0f172a, 0, 2.66, 0);           // atap kabin
      kotak(kabinLift, 1.80, 0.05, 0.90, 0xfef9c3, 0, 2.58, 0);           // lampu plafon kabin
      kotak(kabinLift, 2.46, 2.62, 0.10, bajaGelap, 0, 1.35, -0.70);      // dinding belakang kabin
      kotakKaca(kabinLift, 1.85, 1.40, 0.04, 0xcbd5e1, 0.65, 0, 1.55, -0.63); // cermin interior lift
      kotak(kabinLift, 2.10, 0.06, 0.08, emasHex, 0, 1.02, -0.58);        // pegangan handrail emas
      for (const sx of [-1.20, 1.20]) {
        kotak(kabinLift, 0.08, 2.62, 1.44, bajaTerang, sx, 1.35, 0);
      }
      g.add(kabinLift);

      if (!modeEtalase && typeof daftarkanLift === 'function') {
        daftarkanLift({
          id: 'lift_ryulab_tower',
          nama: 'Lift RYULAB CITY TOWER',
          xDunia: b.x,
          zPintuDunia: b.z - 3.86,
          zKabinDunia: b.z - 4.65,
          zKeluarDunia: b.z - 2.60,
          geserMax: 0.92,
          jarakInteraksi: 3.1,
          kabin: kabinLift,
          lantai: [
            { nama: 'Lobi RYULAB (Lantai 1)', nomor: 1, y: 0.14, ...liftLobi },
            { nama: 'Ruangan Boss RYULAB (Penthouse)', nomor: 10, y: yBoss, ...liftBoss }
          ]
        });
      }

      // =====================================================================
      // 3. BADAN MENARA TENGAH (y = 5.2 .. 30.8m)
      // =====================================================================
      const tinggiTengah = (yBoss - 0.16) - hLobi;
      kotak(g, w, tinggiTengah, d, bajaGelap, 0, hLobi + tinggiTengah / 2, 0);
      // tulangMerahRyulab: dua sirip sudut merah setinggi badan menara di
      // sudut depan (identitas korporat RYULAB terbaca dari plaza), beralas
      // dan berkapital emas; sudut belakang baja gelap polos.
      for (const sx of [-1, 1]) {
        kotak(g, 0.55, t - hLobi, 0.55, merahHex, sx * (w / 2 - 0.10), hLobi + (t - hLobi) / 2, d / 2 - 0.10);
        kotak(g, 0.72, 0.30, 0.72, emasHex, sx * (w / 2 - 0.10), hLobi + 0.55, d / 2 - 0.10);
        kotak(g, 0.72, 0.30, 0.72, emasHex, sx * (w / 2 - 0.10), t - 1.95, d / 2 - 0.10);
        kotak(g, 0.50, t - hLobi, 0.50, bajaGelap, sx * (w / 2 - 0.10), hLobi + (t - hLobi) / 2, -d / 2 + 0.10);
      }
      // lantaiMekanikalRyulab: sabuk louver gelap di bawah penthouse
      // (ruang mesin lift/AC menara), bilah horizontal keliling.
      kotak(g, w + 0.24, 1.10, d + 0.24, 0x0f172a, 0, yBoss - 0.75, 0);
      for (let i = 0; i < 4; i++) {
        const ly = yBoss - 1.14 + i * 0.27;
        kotak(g, w + 0.34, 0.09, 0.10, bajaTerang, 0, ly, d / 2 + 0.14);
        kotak(g, w + 0.34, 0.09, 0.10, bajaTerang, 0, ly, -d / 2 - 0.14);
        kotak(g, 0.10, 0.09, d + 0.34, bajaTerang, w / 2 + 0.14, ly, 0);
        kotak(g, 0.10, 0.09, d + 0.34, bajaTerang, -w / 2 - 0.14, ly, 0);
      }
      kotak(g, w + 0.30, 0.16, d + 0.30, emasHex, 0, yBoss + hBoss + 0.02, 0);
      for (let y = hLobi + 1.8; y < yBoss - 1.0; y += 3.2) {
        kotakKaca(g, w + 0.14, 2.10, d - 1.2, kacaBiru, 0.56, 0, y, 0);
        kotakKaca(g, w - 1.2, 2.10, d + 0.14, kacaBiru, 0.56, 0, y, 0);
        kotak(g, w + 0.26, 0.28, d + 0.26, bajaTerang, 0, y - 1.22, 0);
      }

      // =====================================================================
      // 4. LANTAI PENTHOUSE: RUANGAN BOSS RYULAB (y = 31.0 .. 36.2m)
      // =====================================================================
      // Lantai parket kayu walnut mewah berbingkai marmer + karpet eksekutif berlapis
      kotak(g, w, 0.20, d, kayuMewah, 0, yBoss - 0.10, 0);
      for (let px = -6.3; px <= 6.3; px += 1.4) kotak(g, 0.05, 0.012, d - 0.7, 0x2a170b, px, yBoss + 0.006, 0); // alur papan parket
      kotak(g, w - 0.7, 0.014, 0.30, marmer, 0, yBoss + 0.008, d / 2 - 0.55);
      kotak(g, w - 0.7, 0.014, 0.30, marmer, 0, yBoss + 0.008, -d / 2 + 0.55);
      // Karpet merah eksekutif besar berbingkai emas dari lift sampai meja CEO
      kotak(g, 4.30, 0.018, 8.60, 0x450a0a, 0, yBoss + 0.012, 0.35);
      kotak(g, 4.02, 0.020, 8.32, emasHex, 0, yBoss + 0.014, 0.35);
      kotak(g, 3.72, 0.022, 8.02, 0x7f1d1d, 0, yBoss + 0.016, 0.35);
      kotak(g, 3.30, 0.024, 7.60, 0x991b1b, 0, yBoss + 0.018, 0.35);
      // Plafon Penthouse, lampu bar emas & chandelier cincin di atas meja CEO
      kotak(g, w + 0.2, 0.24, d + 0.2, 0xf8fafc, 0, yBoss + hBoss - 0.12, 0);
      for (const lx of [-3.6, 0, 3.6]) kotak(g, 0.24, 0.05, 8.8, 0xfef9c3, lx, yBoss + hBoss - 0.26, 0.2);
      silinder(g, 0.05, 0.85, emasHex, 0, yBoss + hBoss - 0.65, 2.35, 8);
      silinder(g, 1.05, 0.07, emasHex, 0, yBoss + hBoss - 1.08, 2.35, 24);
      silinder(g, 0.68, 0.06, emasHex, 0, yBoss + hBoss - 0.92, 2.35, 20);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        kotak(g, 0.13, 0.13, 0.13, 0xfef08a, Math.cos(a) * 1.05, yBoss + hBoss - 1.18, 2.35 + Math.sin(a) * 1.05);
      }

      // Dinding Utara panel kayu vertikal + emblem emas + signage RYULAB EXECUTIVE
      kotak(g, w, hBoss, 0.36, bajaGelap, 0, yBoss + hBoss / 2, -d / 2 + 0.18);
      for (let px = -6.5; px <= 6.5; px += 0.65) {
        if (Math.abs(px) < 1.9) continue; // celah poros lift tengah
        kotak(g, 0.34, hBoss - 0.7, 0.08, kayuMewah, px, yBoss + hBoss / 2, -d / 2 + 0.40);
      }
      kotak(g, w - 0.6, 0.10, 0.08, emasHex, 0, yBoss + 3.62, -d / 2 + 0.42);
      kotak(g, w - 0.6, 0.10, 0.08, emasHex, 0, yBoss + 2.48, -d / 2 + 0.42);
      silinder(g, 0.52, 0.10, emasHex, 0, yBoss + 4.35, -d / 2 + 0.44, 24).rotation.x = Math.PI / 2; // emblem bundar emas
      tulisan(g, 'RYULAB EXECUTIVE', 3.4, merahPlang, -4.3, yBoss + 3.05, -d / 2 + 0.50);
      tulisan(g, 'BOSS RADEN SUITE', 3.4, '#0f172a', 4.3, yBoss + 3.05, -d / 2 + 0.50);
      // Sertifikat/piagam berbingkai emas di dinding utara
      for (const cx of [-5.6, -3.4, 3.4, 5.6]) {
        kotak(g, 1.15, 0.85, 0.07, emasHex, cx, yBoss + 1.55, -d / 2 + 0.42);
        kotak(g, 1.00, 0.70, 0.08, 0xf8fafc, cx, yBoss + 1.55, -d / 2 + 0.43);
        kotak(g, 0.62, 0.07, 0.09, merahHex, cx, yBoss + 1.72, -d / 2 + 0.44);
        kotak(g, 0.78, 0.05, 0.09, 0x94a3b8, cx, yBoss + 1.48, -d / 2 + 0.44);
      }

      // Dinding kaca panorama Selatan (+Z, belakang CEO) bermullion krom
      kotak(g, w, 0.56, 0.36, bajaGelap, 0, yBoss + 0.28, d / 2 - 0.18);
      kotak(g, w, 0.56, 0.36, bajaGelap, 0, yBoss + hBoss - 0.28, d / 2 - 0.18);
      kotakKaca(g, w - 0.8, hBoss - 1.12, 0.10, kacaLobi, 0.26, 0, yBoss + hBoss / 2, d / 2 - 0.18);
      for (let mx = -6.0; mx <= 6.0; mx += 2.0) kotak(g, 0.14, hBoss - 1.0, 0.20, krom, mx, yBoss + hBoss / 2, d / 2 - 0.18);
      // Dinding kaca panorama Barat & Timur bermullion krom
      for (const s of [-1, 1]) {
        const xd = s * (w / 2 - 0.18);
        kotak(g, 0.36, 0.56, d - 0.60, bajaGelap, xd, yBoss + 0.28, 0);
        kotak(g, 0.36, 0.56, d - 0.60, bajaGelap, xd, yBoss + hBoss - 0.28, 0);
        kotakKaca(g, 0.10, hBoss - 1.12, d - 1.0, kacaLobi, 0.26, xd, yBoss + hBoss / 2, 0);
        for (let mz = -4.5; mz <= 4.5; mz += 2.25) kotak(g, 0.20, hBoss - 1.0, 0.14, krom, xd, yBoss + hBoss / 2, mz);
      }

      // ===== Meja Eksekutif CEO besar (x=0, z=+2.35) =====
      kotak(g, 3.80, 0.10, 1.30, kayuMewah, 0, yBoss + 0.90, 2.35);          // daun meja kayu
      kotak(g, 3.55, 0.05, 1.05, kulitGelap, 0, yBoss + 0.97, 2.35);         // alas kulit meja
      kotak(g, 3.86, 0.06, 1.36, emasHex, 0, yBoss + 0.84, 2.35);            // lis emas tepi meja
      for (const sx of [-1, 1]) { // pedestal laci kiri-kanan berpegangan emas
        kotak(g, 0.95, 0.82, 1.12, kayuMewah, sx * 1.32, yBoss + 0.43, 2.35);
        for (let ly = 0; ly < 3; ly++) {
          kotak(g, 0.78, 0.20, 0.05, 0x2a170b, sx * 1.32, yBoss + 0.22 + ly * 0.26, 1.77);
          kotak(g, 0.34, 0.045, 0.06, emasHex, sx * 1.32, yBoss + 0.22 + ly * 0.26, 1.74);
        }
      }
      kotak(g, 1.72, 0.62, 0.08, 0x2a170b, 0, yBoss + 0.50, 2.86);           // panel belakang ruang kaki
      // Dual monitor CEO, laptop, telepon, berkas, kopi & papan nama
      for (const mx of [-0.58, 0.58]) {
        kotak(g, 0.72, 0.44, 0.05, 0x0f172a, mx, yBoss + 1.30, 2.24);
        kotak(g, 0.66, 0.38, 0.06, 0x38bdf8, mx, yBoss + 1.30, 2.26);
        kotak(g, 0.10, 0.20, 0.10, krom, mx, yBoss + 1.06, 2.24);
        kotak(g, 0.34, 0.04, 0.22, krom, mx, yBoss + 0.99, 2.24);
      }
      kotak(g, 0.52, 0.04, 0.36, 0x1e293b, 0, yBoss + 1.01, 2.62);           // laptop terbuka
      kotak(g, 0.52, 0.36, 0.04, 0x0f172a, 0, yBoss + 1.19, 2.78);
      kotak(g, 0.34, 0.10, 0.26, 0x111318, -1.45, yBoss + 1.04, 2.55);       // telepon meja
      kotak(g, 0.42, 0.03, 0.30, 0xf8fafc, 1.38, yBoss + 1.01, 2.55);        // berkas kontrak
      kotak(g, 0.36, 0.03, 0.26, 0xe2e8f0, 1.40, yBoss + 1.04, 2.53);
      silinder(g, 0.07, 0.12, 0xf8fafc, 1.05, yBoss + 1.05, 2.75, 10);       // cangkir kopi
      // Lampu meja eksekutif emas
      silinder(g, 0.16, 0.05, emasHex, -1.62, yBoss + 1.01, 2.15, 12);
      silinder(g, 0.035, 0.52, emasHex, -1.62, yBoss + 1.28, 2.15, 8);
      kerucut(g, 0.24, 0.26, 0x7f1d1d, -1.62, yBoss + 1.62, 2.15, 14);
      const plangBoss = tulisan(g, 'BOSS RADEN - CEO', 2.4, merahPlang, 0, yBoss + 0.54, 1.72);
      if (plangBoss && plangBoss.rotation) plangBoss.rotation.y = Math.PI;

      // ===== Kursi Kulit Mewah Besar CEO (x=0, z=+4.15), CEO duduk santai di sini =====
      const kulitMewah = 0x3b2314; // kulit cokelat tua premium
      const kulitAksen = 0x5a3418;
      // Kaki bintang lima krom beroda caster + gas lift
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const spoke = kotak(g, 0.62, 0.07, 0.13, krom, Math.cos(a) * 0.34, yBoss + 0.10, 4.15 + Math.sin(a) * 0.34);
        spoke.rotation.y = -a;
        silinder(g, 0.075, 0.07, kulitGelap, Math.cos(a) * 0.62, yBoss + 0.05, 4.15 + Math.sin(a) * 0.62, 10).rotation.z = Math.PI / 2;
      }
      silinder(g, 0.09, 0.38, krom, 0, yBoss + 0.28, 4.15, 12);
      kotak(g, 0.70, 0.09, 0.70, kulitGelap, 0, yBoss + 0.28, 4.15);         // mekanisme bawah dudukan
      // Dudukan kulit tebal empuk (permukaan atas yBoss+0.45, sejajar pantat CEO)
      kotak(g, 1.18, 0.20, 1.02, kulitMewah, 0, yBoss + 0.32, 4.15);
      kotak(g, 1.04, 0.10, 0.88, kulitAksen, 0, yBoss + 0.40, 4.12);
      for (const sx of [-1, 1]) kotak(g, 0.20, 0.24, 0.92, kulitMewah, sx * 0.56, yBoss + 0.38, 4.15); // bolster samping dudukan
      // Sandaran punggung tinggi membungkus, sedikit rebah santai
      const sandaran = kotak(g, 1.16, 1.55, 0.22, kulitMewah, 0, yBoss + 1.34, 4.74);
      sandaran.rotation.x = 0.13;
      const sandaranDalam = kotak(g, 0.96, 1.34, 0.14, kulitAksen, 0, yBoss + 1.32, 4.63);
      sandaranDalam.rotation.x = 0.13;
      for (let ry = 0; ry < 4; ry++) { // jahitan horizontal bantalan punggung
        const jahit = kotak(g, 0.92, 0.045, 0.05, emasHex, 0, yBoss + 0.92 + ry * 0.30, 4.56 + ry * 0.04);
        jahit.rotation.x = 0.13;
      }
      const headrest = kotak(g, 0.72, 0.34, 0.20, kulitMewah, 0, yBoss + 2.18, 4.86);
      headrest.rotation.x = 0.13;
      kotak(g, 0.56, 0.10, 0.06, merahHex, 0, yBoss + 2.18, 4.74).rotation.x = 0.13; // aksen merah headrest
      for (const sx of [-1, 1]) { // sayap samping sandaran (bucket mewah)
        const sayap = kotak(g, 0.20, 1.15, 0.55, kulitMewah, sx * 0.60, yBoss + 1.22, 4.58);
        sayap.rotation.x = 0.10;
      }
      // Sandaran tangan kulit lebar bertiang krom (lengan CEO bertumpu di sini)
      for (const sx of [-1, 1]) {
        kotak(g, 0.10, 0.34, 0.12, krom, sx * 0.68, yBoss + 0.68, 4.42);
        kotak(g, 0.10, 0.34, 0.12, krom, sx * 0.68, yBoss + 0.68, 3.88);
        kotak(g, 0.24, 0.13, 1.02, kulitMewah, sx * 0.68, yBoss + 0.90, 4.15);
        kotak(g, 0.20, 0.06, 0.94, kulitAksen, sx * 0.68, yBoss + 0.98, 4.15);
      }

      // Dua kursi tamu kulit menghadap meja CEO
      for (const gx of [-1.15, 1.15]) {
        kotak(g, 0.78, 0.16, 0.72, kulitMewah, gx, yBoss + 0.46, 0.55);
        kotak(g, 0.78, 0.85, 0.16, kulitMewah, gx, yBoss + 0.92, 0.16);
        kotak(g, 0.64, 0.62, 0.10, kulitAksen, gx, yBoss + 0.90, 0.26);
        for (const sx of [-1, 1]) {
          kotak(g, 0.14, 0.10, 0.66, kulitMewah, gx + sx * 0.44, yBoss + 0.72, 0.55);
          kotak(g, 0.08, 0.34, 0.08, krom, gx + sx * 0.44, yBoss + 0.52, 0.80);
          silinder(g, 0.045, 0.40, krom, gx + sx * 0.30, yBoss + 0.20, 0.82, 8);
          silinder(g, 0.045, 0.40, krom, gx + sx * 0.30, yBoss + 0.20, 0.28, 8);
        }
      }

      // ===== Sofa Tamu VIP sayap barat: sofa kulit 3 dudukan + bantal + meja kopi =====
      kotak(g, 2.30, 0.02, 3.90, 0x450a0a, -4.55, yBoss + 0.012, -0.35);     // karpet area sofa
      kotak(g, 2.02, 0.022, 3.62, 0x7f1d1d, -4.55, yBoss + 0.014, -0.35);
      kotak(g, 1.08, 0.42, 3.05, kulitMewah, -5.18, yBoss + 0.30, -0.35);    // badan sofa
      kotak(g, 0.26, 0.78, 3.05, kulitMewah, -5.62, yBoss + 0.72, -0.35);    // sandaran sofa
      for (let i = 0; i < 3; i++) { // bantalan dudukan & punggung sofa
        const cz = -1.32 + i * 0.97;
        kotak(g, 0.88, 0.16, 0.88, kulitAksen, -5.10, yBoss + 0.56, cz);
        kotak(g, 0.16, 0.62, 0.88, kulitAksen, -5.44, yBoss + 0.88, cz);
      }
      for (const az of [-1.98, 1.28]) kotak(g, 1.08, 0.62, 0.26, kulitMewah, -5.18, yBoss + 0.62, az); // lengan sofa
      kotak(g, 0.34, 0.34, 0.14, merahHex, -5.28, yBoss + 0.82, -1.55).rotation.z = 0.2;  // bantal aksen
      kotak(g, 0.34, 0.34, 0.14, emasHex, -5.28, yBoss + 0.82, 0.85).rotation.z = -0.2;
      // Meja kopi marmer-kaca + majalah & vas bunga
      kotak(g, 0.86, 0.40, 1.70, marmer, -3.78, yBoss + 0.22, -0.35);
      kotakKaca(g, 0.94, 0.05, 1.78, kacaLobi, 0.55, -3.78, yBoss + 0.45, -0.35);
      kotak(g, 0.34, 0.03, 0.46, merahHex, -3.78, yBoss + 0.49, -0.75);
      silinder(g, 0.09, 0.26, emasHex, -3.78, yBoss + 0.60, 0.05, 10);
      kerucut(g, 0.20, 0.34, 0xdb2777, -3.78, yBoss + 0.88, 0.05, 10);
      // Lampu lantai sudut sofa
      silinder(g, 0.20, 0.06, emasHex, -5.85, yBoss + 0.05, 1.85, 12);
      silinder(g, 0.035, 1.55, emasHex, -5.85, yBoss + 0.82, 1.85, 8);
      kerucut(g, 0.34, 0.42, 0xfef3c7, -5.85, yBoss + 1.78, 1.85, 14);

      // ===== Rak Penghargaan sayap timur: trofi, plakat, buku & globe =====
      kotak(g, 0.80, 2.85, 3.85, kayuMewah, 6.08, yBoss + 1.43, -0.20);      // badan lemari rak
      kotak(g, 0.86, 0.12, 3.95, emasHex, 6.08, yBoss + 2.92, -0.20);        // mahkota rak emas
      kotak(g, 0.86, 0.30, 3.95, 0x2a170b, 6.08, yBoss + 0.15, -0.20);       // plint rak
      tulisan(g, 'PENGHARGAAN', 2.2, '#d9a62e', 5.62, yBoss + 2.62, -0.20).rotation.y = -Math.PI / 2;
      for (const ry of [0.72, 1.38, 2.04]) {
        kotak(g, 0.64, 0.06, 3.55, emasHex, 5.98, yBoss + ry, -0.20);        // papan rak
        kotak(g, 0.05, 0.05, 3.55, 0xfef08a, 5.70, yBoss + ry + 0.42, -0.20); // lampu strip rak
      }
      // Trofi piala emas berderet di rak atas & tengah
      for (const [tz, ry] of [[-1.55, 2.07], [-0.85, 2.07], [-0.15, 2.07], [0.55, 2.07], [1.25, 2.07], [-1.25, 1.41], [0.95, 1.41]]) {
        silinder(g, 0.13, 0.06, 0x2a170b, 5.92, yBoss + ry + 0.03, tz, 10);
        silinder(g, 0.045, 0.20, emasHex, 5.92, yBoss + ry + 0.16, tz, 8);
        kerucut(g, 0.17, 0.30, emasHex, 5.92, yBoss + ry + 0.40, tz, 12).rotation.x = Math.PI;
        silinder(g, 0.15, 0.05, emasHex, 5.92, yBoss + ry + 0.56, tz, 12);
      }
      // Plakat penghargaan berdiri
      for (const [tz, ry] of [[-0.45, 1.41], [0.25, 1.41], [-1.55, 0.75], [1.35, 0.75]]) {
        kotak(g, 0.06, 0.44, 0.34, emasHex, 5.90, yBoss + ry + 0.24, tz);
        kotak(g, 0.07, 0.34, 0.26, 0x1e3a5f, 5.89, yBoss + ry + 0.24, tz);
      }
      // Deret buku bisnis warna-warni di rak bawah
      const warnaBuku = [0x7f1d1d, 0x1e3a5f, 0x14532d, 0x713f12, 0x3b0764, 0x7c2d12];
      for (let i = 0; i < 9; i++) {
        kotak(g, 0.34, 0.52 + (i % 3) * 0.06, 0.11, warnaBuku[i % warnaBuku.length], 5.95, yBoss + 1.02, -0.85 + i * 0.15);
      }
      // Globe dunia di meja samping rak
      kotak(g, 0.62, 0.72, 0.62, kayuMewah, 5.55, yBoss + 0.36, 2.35);
      silinder(g, 0.26, 0.08, emasHex, 5.55, yBoss + 0.76, 2.35, 14);
      silinder(g, 0.34, 0.62, 0x2563eb, 5.55, yBoss + 1.12, 2.35, 16);
      kotak(g, 0.40, 0.20, 0.40, 0x16a34a, 5.55, yBoss + 1.20, 2.35);

      // Tanaman hias sudut ruangan CEO
      for (const [px, pz] of [[-5.9, 4.7], [5.9, 4.7], [-5.9, -3.1]]) {
        if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.potTanaman) {
          buatProperti('potTanaman', THREE, g, { x: px, y: yBoss, z: pz, skala: 1.35, tanpaLOD: modeEtalase });
        } else {
          silinder(g, 0.34, 0.56, 0x1e293b, px, yBoss + 0.28, pz, 10);
          silinder(g, 0.08, 0.95, 0x5c4033, px, yBoss + 0.98, pz, 8);
          kerucut(g, 0.60, 1.35, 0x15803d, px, yBoss + 1.80, pz, 10);
        }
      }

      // Mahkota atas di atas plafon Penthouse (y = 36.2 .. 38.0) & Sirip vertikal arsitektur 4 sisi menara
      kotak(g, w, t - (yBoss + hBoss), d, bajaGelap, 0, (yBoss + hBoss) + (t - (yBoss + hBoss)) / 2, 0);
      for (let fx = -w / 2 + 0.6; fx <= w / 2 - 0.5; fx += 2.6) {
        kotak(g, 0.22, t - hLobi, 0.34, krom, fx, hLobi + (t - hLobi) / 2, d / 2 + 0.12);
        kotak(g, 0.22, t - hLobi, 0.34, krom, fx, hLobi + (t - hLobi) / 2, -d / 2 - 0.12);
      }
      for (let fz = -d / 2 + 1.0; fz <= d / 2 - 0.9; fz += 2.5) {
        kotak(g, 0.34, t - hLobi, 0.22, krom, w / 2 + 0.12, hLobi + (t - hLobi) / 2, fz);
        kotak(g, 0.34, t - hLobi, 0.22, krom, -w / 2 - 0.12, hLobi + (t - hLobi) / 2, fz);
      }

      // =====================================================================
      // 5. MAHKOTA PUNCAK, HELIPAD 'H', ANTENA, & PLANG MERAH 'RYULAB CITY TOWER'
      // =====================================================================
      kotak(g, w + 0.6, 1.4, d + 0.6, bajaGelap, 0, t + 0.7, 0);
      kotak(g, w + 0.8, 0.35, d + 0.8, merahHex, 0, t + 1.45, 0);

      // Plang nama di band mahkota DI BAWAH permukaan atap (y 36,25..37,95)
      // agar helipad di atasnya bebas hambatan untuk mendarat/lepas landas.
      kotak(g, 14.4, 1.7, 0.45, merahHex, 0, t - 0.9, d / 2 + 0.15);
      kotak(g, 14.4, 1.7, 0.45, merahHex, 0, t - 0.9, -d / 2 - 0.15);
      tulisan(g, 'RYULAB CITY TOWER', 14.0, merahPlang, 0, t - 0.9, d / 2 + 0.42);
      const plangBel = tulisan(g, 'RYULAB CITY TOWER', 14.0, merahPlang, 0, t - 0.9, -d / 2 - 0.42);
      if (plangBel && plangBel.rotation) plangBel.rotation.y = Math.PI;
      kotak(g, 8.8, 1.85, 0.28, merahHex, 0, 5.65, d / 2 + 3.05);
      tulisan(g, 'RYULAB CITY TOWER', 8.5, merahPlang, 0, 5.65, d / 2 + 3.22);

      // Dek helipad padat: permukaan atas pad y=t+1,64, marka H rata di atasnya,
      // lampu sudut rendah, antena di sudut atap jauh dari lingkaran pad.
      silinder(g, 4.2, 0.18, 0x334155, 0, t + 1.55, 0, 20);
      kotak(g, 0.45, 0.05, 3.0, 0xfacc15, -1.1, t + 1.66, 0);
      kotak(g, 0.45, 0.05, 3.0, 0xfacc15, 1.1, t + 1.66, 0);
      kotak(g, 2.2, 0.05, 0.45, 0xfacc15, 0, t + 1.66, 0);
      for (const [lx, lz] of [[-5.9, -4.9], [5.9, -4.9], [-5.9, 4.9], [5.9, 4.9]]) {
        silinder(g, 0.13, 0.16, 0xfacc15, lx, t + 1.70, lz, 8);
      }
      silinder(g, 0.16, 7.5, krom, 6.4, t + 5.2, -5.2, 8);
      kotak(g, 0.45, 0.45, 0.45, 0xef4444, 6.4, t + 9.0, -5.2);

      // =====================================================================
      // 6. KARAKTER RYULAB CITY TOWER:
      //    - Security berjaga di depan pintu utama
      //    - Receptionist standby menerima tamu di meja resepsionis lobi
      //    - Boss Raden (karakter_boss_raden.js) di Ruangan Boss Penthouse
      //    - 2 Bodyguard tinggi kekar jas hitam & kacamata hitam mengawal Boss Raden
      // =====================================================================
      if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
        const pasangAktorTower = (namaTokoh, labelNama, lx, ly, lz, rotY, gerakTugas) => {
          const dt = DAFTAR_TOKOH.find(tk => tk.nama === namaTokoh);
          if (!dt) return null;
          const aktor = buatKarakter(THREE, { ...dt, lambai: false });
          const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 1.0) : (0.72 * (dt.tinggi || 1.0));
          aktor.scale.setScalar(sk);
          aktor.position.set(lx, ly, lz);
          aktor.rotation.y = rotY;
          aktor.userData.nama = labelNama || namaTokoh;
          aktor.userData.namaTokoh = namaTokoh;
          if (gerakTugas) aktor.userData.gerakTugas = gerakTugas;
          g.add(aktor);
          daftarAktor(aktor);
          return aktor;
        };

        // Security menjaga di depan pintu kaca geser utama (sisi kiri luar pintu, menghadap +Z)
        pasangAktorTower('Security', 'Security RYULAB', -2.75, 0.14, d / 2 + 0.95, 0.08, 'jaga_security');
        // Receptionist standby di belakang meja resepsionis lobi menghadap tamu masuk
        pasangAktorTower('Receptionist', 'Receptionist RYULAB', -3.85, 0.14, -1.25, 0.22, 'terima_tamu');
        // Boss Raden duduk santai bersandar di kursi kulit mewah belakang meja CEO menghadap arah Lift (-Z)
        pasangAktorTower('Boss Raden', 'Boss Raden (CEO RYULAB)', 0.0, yBoss, 4.32, Math.PI, 'ceo_duduk_santai'); // punggung menempel sandaran, pantat di tengah dudukan
        // Dua Bodyguard tinggi kekar bersetelan jas hitam & kacamata hitam mengawal di kiri & kanan Boss Raden
        pasangAktorTower('Bodyguard', 'Bodyguard 1', -2.55, yBoss, 2.55, Math.PI - 0.18, 'kawal_bodyguard');
        pasangAktorTower('Bodyguard', 'Bodyguard 2', 2.55, yBoss, 2.55, Math.PI + 0.18, 'kawal_bodyguard');
      }
    },

    menara(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, kerucut, tulisan, daftarPintu, grupInterior }) {
      const w = b.w, d = b.d, t = b.t || 22, hl = 3.8;
      const baja = 0x1e293b;
      const kaca = 0x7dd3fc;
      const marmer = 0xe2e8f0;
      const label = b.namaGedung || 'GEDUNG KANTOR';
      // Lantai 1 Lobi Kaca yang dapat dimasuki
      kotak(g, w + 0.6, 0.14, d + 0.6, marmer, 0, 0.07, 0);
      kotak(g, w, hl, 0.28, baja, 0, hl / 2, -4.86);
      kotak(g, 0.28, hl, 9.36, baja, -4.86, hl / 2, 0);
      kotak(g, 0.28, hl, 9.36, baja, 4.86, hl / 2, 0);
      kotakKaca(g, 0.10, 2.5, 6.2, kaca, 0.36, -4.86, 1.9, 0);
      kotakKaca(g, 0.10, 2.5, 6.2, kaca, 0.36, 4.86, 1.9, 0);
      for (const s of [-1, 1]) {
        kotak(g, 3.56, 0.9, 0.28, baja, s * 3.20, 0.45, 4.86);
        kotak(g, 3.56, 0.9, 0.28, baja, s * 3.20, hl - 0.45, 4.86);
        kotakKaca(g, 3.1, 2.0, 0.10, kaca, 0.38, s * 3.20, 1.9, 4.86);
      }
      kotak(g, 2.86, hl - 2.75, 0.28, baja, 0, 2.75 + (hl - 2.75) / 2, 4.86);
      // Dado granit kaki lobi + batang tarik kanopi merah (celah pintu bebas)
      for (const s of [-1, 1]) {
        kotak(g, 3.30, 0.66, 0.10, 0x1f2937, s * 3.20, 0.47, 5.02);
        kotak(g, 3.30, 0.06, 0.12, 0x94a3b8, s * 3.20, 0.83, 5.02);
        const batang = kotak(g, 0.05, 0.05, 1.90, 0xd4d8de, s * 1.9, 3.72, d / 2 + 0.85);
        batang.rotation.x = 0.30;
      }
      kotak(g, 4.8, 0.22, 1.8, 0xdc2626, 0, 3.45, d / 2 + 0.9);
      tulisan(g, label, 5.4, '#1e293b', 0, 3.92, d / 2 + 1.15);
      // Pintu kaca geser otomatis
      if (typeof daftarPintu === 'function') {
        const wp = new THREE.Group();
        wp.position.set(0, 0, 4.86);
        g.add(wp);
        const buatD = (px) => {
          const dk = new THREE.Group();
          kotakKaca(dk, 1.32, 2.62, 0.06, kaca, 0.44, 0, 1.35, 0);
          kotak(dk, 1.38, 0.09, 0.09, 0xdc2626, 0, 0.08, 0);
          kotak(dk, 1.38, 0.09, 0.09, 0xdc2626, 0, 2.66, 0);
          dk.position.set(px, 0, 0);
          wp.add(dk);
          return dk;
        };
        daftarPintu({
          nama: `Pintu ${label}`,
          jenisGerak: 'geser',
          xDunia: b.x,
          zDunia: b.z + 4.86,
          lebar: 2.80,
          tinggi: 2.75,
          tebal: 0.45,
          daunKiri: buatD(-0.70),
          daunKanan: buatD(0.70),
          geserMax: 1.25
        });
      }
      // Interior lobi sederhana dengan LOD
      const ig = grupInterior ? grupInterior(g, 82) : g;
      kotak(ig, 3.1, 0.98, 0.80, 0xf8fafc, 0, 0.62, -2.6);
      kotak(ig, 3.18, 0.08, 0.86, baja, 0, 1.12, -2.6);
      kotakKaca(ig, 2.6, 0.06, 0.4, 0xfef9c3, 0.9, 0, hl - 0.16, 0);
      if (typeof buatProperti === 'function') {
        buatProperti('tabungApar', THREE, ig, { x: 4.1, y: 0.14, z: -3.9, tanpaLOD: modeEtalase });
      }
      // Badan menara bertingkat curtain-wall ber-mullion vertikal, sabuk spandrel, cornice atap, & penthouse
      kotak(g, w + 0.42, 0.30, d + 0.42, baja, 0, hl, 0);
      kotak(g, w, t - hl, d, b.c || 0x526278, 0, hl + (t - hl) / 2, 0);
      for (let y = 5.4; y < t - 1.0; y += 3.0) {
        kotakKaca(g, w + 0.10, 1.72, d - 1.3, kaca, 0.54, 0, y, 0);
        kotakKaca(g, w - 1.3, 1.72, d + 0.10, kaca, 0.54, 0, y, 0);
        kotak(g, w + 0.24, 0.22, d + 0.24, 0x334155, 0, y - 0.96, 0); // sabuk spandrel antar lantai
      }
      // Mullion vertikal aluminium tipis memotong bidang kaca (bebas dinding polos!)
      for (let mx = -w / 2 + 1.8; mx <= w / 2 - 1.7; mx += 2.2) {
        kotak(g, 0.14, t - hl, 0.20, 0x94a3b8, mx, hl + (t - hl) / 2, d / 2 + 0.08);
        kotak(g, 0.14, t - hl, 0.20, 0x94a3b8, mx, hl + (t - hl) / 2, -d / 2 - 0.08);
      }
      for (let mz = -d / 2 + 1.8; mz <= d / 2 - 1.7; mz += 2.2) {
        kotak(g, 0.20, t - hl, 0.14, 0x94a3b8, w / 2 + 0.08, hl + (t - hl) / 2, mz);
        kotak(g, 0.20, t - hl, 0.14, 0x94a3b8, -w / 2 - 0.08, hl + (t - hl) / 2, mz);
      }
      for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) {
        kotak(g, 0.62, t + 0.2, 0.62, baja, sx, t / 2, sz);
      }
      // Dak parapet asli + rumah mesin lift ber-louver servis
      kotak(g, w + 0.68, 0.72, d + 0.68, baja, 0, t + 0.36, 0);
      kotak(g, w + 0.90, 0.18, d + 0.90, 0xd4dbe4, 0, t + 0.78, 0);
      kotak(g, 3.2, 1.4, 2.6, 0x64748b, -1.6, t + 1.4, -1.2);
      kotak(g, 3.4, 0.16, 2.8, 0xd4dbe4, -1.6, t + 2.15, -1.2);
      for (let i = 0; i < 3; i++) kotak(g, 2.2, 0.12, 0.08, baja, -1.6, t + 1.05 + i * 0.34, 0.14);
      // Identitas tiap menara dari namanya (anti-klon: bukan 4 kotak sama)
      if (label === 'GRAHA RYULAB') {
        // mahkotaPiramidaGraha + jamGrahaRyulab: atap piramida kaca dan jam
        // bundar di fasad atas menghadap plaza (graha = rumah besar berjam)
        const piramida = kerucut(g, 4.6, 3.4, 0x2563eb, 1.4, t + 2.5, 0.6, 4);
        piramida.rotation.y = Math.PI / 4;
        silinder(g, 0.16, 1.6, 0xd9a62e, 1.4, t + 4.9, 0.6, 8);
        const jam = silinder(g, 1.15, 0.22, 0xf8fafc, 0, t - 2.2, d / 2 + 0.16, 20);
        jam.rotation.x = Math.PI / 2;
        kotak(g, 0.12, 0.85, 0.08, 0x111827, 0, t - 1.95, d / 2 + 0.30);
        const jarum = kotak(g, 0.10, 0.70, 0.08, 0xdc2626, 0.24, t - 2.35, d / 2 + 0.30);
        jarum.rotation.z = -0.9;
      } else if (label === 'WISMA NUSANTARA') {
        // atapJogloWisma + pitaBatikWisma: atap joglo bertingkat dan pita
        // belah ketupat batik di bawah mahkota (identitas Nusantara)
        kotak(g, 7.6, 0.5, 7.6, 0x7c4a2d, 1.2, t + 1.05, 0.4);
        kotak(g, 5.4, 0.9, 5.4, 0x8f5a36, 1.2, t + 1.75, 0.4);
        kotak(g, 3.2, 0.9, 3.2, 0x7c4a2d, 1.2, t + 2.60, 0.4);
        const mustaka = kerucut(g, 0.55, 1.3, 0xd9a62e, 1.2, t + 3.65, 0.4, 8);
        kotak(g, w + 0.20, 0.85, 0.12, 0x5b3a1e, 0, t - 1.55, d / 2 + 0.10);
        for (let i = 0; i < 7; i++) {
          const ketupat = kotak(g, 0.55, 0.55, 0.08, i % 2 ? 0xd9a62e : 0xf3e5c3, -3.6 + i * 1.2, t - 1.55, d / 2 + 0.18);
          ketupat.rotation.z = Math.PI / 4;
        }
      } else if (label === 'MENARA BARAT') {
        // siripBaratMenara + tamanAtapBarat: louver peneduh horizontal hanya
        // di muka barat (matahari sore) dan taman atap hijau
        for (let y = hl + 1.6; y < t - 1.2; y += 1.5)
          kotak(g, 0.34, 0.14, d - 1.6, 0x2f5d46, -w / 2 - 0.22, y, 0);
        kotak(g, 6.4, 0.35, 6.4, 0x2e7d46, 1.2, t + 1.0, 0.4);
        for (const [px, pz] of [[-0.8, -1.4], [3.2, -1.2], [0.4, 2.2], [3.0, 2.4]]) {
          silinder(g, 0.13, 1.5, 0x5c4033, px, t + 1.9, pz, 8);
          kerucut(g, 0.95, 2.0, 0x15803d, px, t + 3.4, pz, 10);
        }
      } else {
        // puncakUndakTimur + matahariTimur: mahkota berundak menyempit ke
        // timur dan cakram matahari emas di muka timur (fajar)
        kotak(g, 7.8, 1.1, 8.6, baja, -0.6, t + 1.35, 0);
        kotak(g, 5.6, 1.1, 7.0, 0x475569, -1.4, t + 2.45, 0);
        kotak(g, 3.4, 1.1, 5.2, baja, -2.2, t + 3.55, 0);
        const surya = silinder(g, 1.35, 0.20, 0xd9a62e, w / 2 + 0.16, t - 2.4, 0, 20);
        surya.rotation.z = Math.PI / 2;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          kotak(g, 0.10, 0.55, 0.16, 0xd9a62e, w / 2 + 0.16, t - 2.4 + Math.sin(a) * 1.75, Math.cos(a) * 1.75)
            .rotation.x = -a;
        }
      }
      silinder(g, 0.10, 4.4, 0xd4d8de, 2.4, t + 2.8, 1.8, 8);
      kotak(g, 0.32, 0.32, 0.32, 0xef4444, 2.4, t + 5.1, 1.8);
    },

    plazaKota(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, kerucut }) {
      kotak(g, 46, 0.10, 34, 0xcbd5e1, 0, 0.05, -2.0); // granit lebih gelap: plaza tak menyala malam
      kotak(g, 18, 0.02, 16, 0x94a3b8, 0, 0.11, 0);
      // polaRadialPlaza: garis paving memancar dari air mancur ke empat
      // menara + cincin granit gelap mengelilingi kolam
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const garis = kotak(g, 0.32, 0.025, 6.4, 0x64748b, Math.sin(a) * 6.0, 0.115, Math.cos(a) * 6.0);
        garis.rotation.y = a;
      }
      silinder(g, 3.35, 0.04, 0x64748b, 0, 0.115, 0, 24);
      silinder(g, 2.95, 0.05, 0x94a3b8, 0, 0.12, 0, 24);
      // Air Mancur Plaza Bertingkat Marmer & Pancaran Air Beranimasi Real-Time (gantikan silinder + 4 kotak cyan!)
      if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.airMancurPlaza) {
        buatProperti('airMancurPlaza', THREE, g, { x: 0, y: 0.11, z: 0, skala: 1.0, tanpaLOD: true });
      } else {
        silinder(g, 2.30, 0.55, 0xe2e8f0, 0, 0.32, 0, 16);
        silinder(g, 0.45, 1.25, 0xcbd5e1, 0, 0.75, 0, 12);
        silinder(g, 1.15, 0.18, 0xe2e8f0, 0, 1.38, 0, 14);
      }
      // 4 Pohon Bercabang Realistis Berdaun Alpha-Cutout di planter batu plaza (gantikan bola bulat hijau!)
      for (const [px, pz] of [[-8.5, -5.5], [8.5, -5.5], [-8.5, 5.5], [8.5, 5.5]]) {
        kotak(g, 1.88, 0.34, 1.88, 0x64748b, px, 0.28, pz);
        kotak(g, 2.04, 0.10, 2.04, 0xdbe2e8, px, 0.48, pz); // coping granit redup malam
        kotak(g, 1.62, 0.06, 1.62, 0x4b3621, px, 0.47, pz); // tanah gembur
        if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.pohonJalan) {
          buatProperti('pohonJalan', THREE, g, { x: px, y: 0.36, z: pz, skalaTinggi: 1.05, putarY: px * 0.4 + pz * 0.3, tanpaLOD: modeEtalase });
        } else {
          silinder(g, 0.14, 1.85, 0x5c4033, px, 1.32, pz, 9);
        }
        // Rumpun bunga aksen di sudut planter
        if (typeof buatProperti === 'function' && typeof DAFTAR_PROPERTI !== 'undefined' && DAFTAR_PROPERTI.bungaLiar) {
          buatProperti('bungaLiar', THREE, g, { x: px + 0.56, y: 0.50, z: pz + 0.52, tanpaLOD: modeEtalase });
        }
      }
      if (typeof buatProperti === 'function') {
        buatProperti('bangkuTaman', THREE, g, { x: -5.2, y: 0.11, z: 0, putarY: Math.PI / 2, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, g, { x: 5.2, y: 0.11, z: 0, putarY: -Math.PI / 2, tanpaLOD: modeEtalase });
        buatProperti('tempatSampah', THREE, g, { x: -6.8, y: 0.11, z: 6.2, tanpaLOD: modeEtalase });
        buatProperti('tempatSampah', THREE, g, { x: 6.8, y: 0.11, z: 6.2, tanpaLOD: modeEtalase });
      }
    }
  }
});
