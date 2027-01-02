// Pasar Tradisional tertata lega dengan 2 sayap (6 los komoditas spesifik) & koridor tengah lebar bebas macet.
// Semua kebutuhan barang dagangan diambil dari file properti masing-masing (properti/pasar/*.js & properti/buah/*.js)
// dan dijaga oleh 6 role pedagang pasar spesialis (karakter/pedagang_*.js).
tambahBangunan({
  nama: 'Pasar',
  tinggiPapan: 11,
  rencana({ tambahUnit, tambahKolisi3D }) {
    // 1. Gapura & kanopi gerbang utama di koridor tengah selatan (x = 40, z = -14.8; tembus di poros jalan tengah selebar 14m)
    tambahUnit('gerbangPasar', 40, -14.8, 15.6, 2.2, { tembus: true });
    for (const sx of [-1, 1]) {
      tambahKolisi3D(40 + sx * 7.2, 0, -14.8, 0.72, 4.8, 0.72, { kategori: 'bangunan' });
    }

    // 2. 6 Kios/Los komoditas spesialis di Sayap Kiri (x = 27.5) & Sayap Kanan (x = 52.5)
    // Jarak koridor tengah X = 19.6m (x: 30.2..49.8), jarak antar baris Z = 9.6m -> bebas berputar-putar & bebas macet
    const daftarKios = [
      { x: 27.5, z: -44.0, spesialis: 'ikan', judul: 'LAPAK IKAN', sub: 'Ikan Laut & Air Tawar', c: 0x2563eb, papan: '#1e40af', pedagang: 'Pedagang Ikan' },
      { x: 52.5, z: -44.0, spesialis: 'ayam', judul: 'AYAM POTONG', sub: 'Daging Ayam Segar', c: 0xb91c1c, papan: '#991b1b', pedagang: 'Pedagang Ayam Potong' },
      { x: 27.5, z: -32.0, spesialis: 'sayur_buah', judul: 'SAYUR & BUAH', sub: 'Sayuran & Buah Segar', c: 0x2f855a, papan: '#166534', pedagang: 'Pedagang Sayur & Buah' },
      { x: 52.5, z: -32.0, spesialis: 'tahu_tempe', judul: 'TAHU & TEMPE', sub: 'Tahu Segar & Tempe Daun', c: 0xd97706, papan: '#b45309', pedagang: 'Pedagang Tahu & Tempe' },
      { x: 27.5, z: -20.0, spesialis: 'kelapa', judul: 'KELAPA SEGAR', sub: 'Kelapa Muda & Kelapa Tua', c: 0x4d7c0f, papan: '#3f6212', pedagang: 'Pedagang Kelapa' },
      { x: 52.5, z: -20.0, spesialis: 'beras_telur', judul: 'BERAS & TELUR', sub: 'Beras Karung & Telur Tray', c: 0xc26d27, papan: '#9a3412', pedagang: 'Pedagang Beras & Telur' }
    ];
    // Baris antara (audit v136: pasar terlalu lengang, jarak antar baris
    // 9,6m kosong): 4 lapak tambahan di celah z=-38/-26 kedua sayap,
    // koridor tengah tetap bebas. Tanpa pedagang duplikat.
    // Tiap kios: nama papan = dagangan properti = pedagang spesialisnya.
    // Dulu 4 kios ini meminjam spesialis kios lain (rempah menjual sayur,
    // kopi menjual beras) dan tanpa pedagang — kontradiksi temuan Jack.
    daftarKios.push(
      { x: 27.5, z: -38.0, spesialis: 'rempah', judul: 'REMPAH & BUMBU', sub: 'Cabai Kunyit & Ketumbar', c: 0x9a3412, papan: '#7c2d12', pedagang: 'Pedagang Rempah & Bumbu' },
      { x: 52.5, z: -38.0, spesialis: 'jajanan', judul: 'JAJANAN PASAR', sub: 'Klepon Lapis & Lemper', c: 0xbe185d, papan: '#9d174d', pedagang: 'Pedagang Jajanan Pasar' },
      { x: 27.5, z: -26.0, spesialis: 'buah_musiman', judul: 'BUAH MUSIMAN', sub: 'Mangga Rambutan Durian', c: 0x15803d, papan: '#14532d', pedagang: 'Pedagang Buah Musiman' },
      { x: 52.5, z: -26.0, spesialis: 'kopi_gula', judul: 'KOPI & GULA', sub: 'Biji Kopi & Gula Aren', c: 0x78350f, papan: '#451a03', pedagang: 'Pedagang Kopi & Gula' }
    );
    for (const k of daftarKios) {
      tambahUnit('lapak', k.x, k.z, 5.4, 2.4, {
        t: 3.1,
        c: k.c,
        papan: k.papan,
        spesialis: k.spesialis,
        judul: k.judul,
        sub: k.sub,
        pedagang: k.pedagang
      });
    }
  },
  pembuat: {
    gerbangPasar(g, b, { kotak, silinder, kerucut, tulisan }) {
      const batu = 0xd6d3d1;
      const toska = 0x1f6e5c;
      const atapHijau = 0x2f8f6b;
      const krem = 0xf5efe6;

      // Dua tiang pilar kiri & kanan berjarak sangat lebar (14.4m bebas dilalui di tengah)
      for (const sx of [-1, 1]) {
        const px = sx * 7.2;
        kotak(g, 0.70, 0.45, 0.70, 0x78716c, px, 0.225, 0);
        kotak(g, 0.54, 4.35, 0.54, krem, px, 2.40, 0);
        kotak(g, 0.66, 0.25, 0.66, toska, px, 4.60, 0);
        // anyamanBambuGerbangPasar: dinding gedek anyaman bambu di muka
        // pilar gapura — bilah vertikal+horizontal berselang warna bambu,
        // penanda pasar rakyat, bukan panel tempel generik.
        for (let i = 0; i < 4; i++)
          kotak(g, 0.09, 2.5, 0.05, i % 2 ? 0xc9a86a : 0xa9824f, px - 0.18 + i * 0.12, 1.95, 0.30);
        for (let i = 0; i < 6; i++)
          kotak(g, 0.50, 0.09, 0.06, i % 2 ? 0xa9824f : 0xc9a86a, px, 0.85 + i * 0.44, 0.31);
        // atapTumpengPilarPasar: tudung bertingkat menyempit + kerucut
        // di puncak tiap pilar, seperti tudung saji los pasar.
        kotak(g, 1.05, 0.16, 1.05, atapHijau, px, 5.42, 0);
        kotak(g, 0.78, 0.16, 0.78, toska, px, 5.66, 0);
        kerucut(g, 0.34, 0.62, atapHijau, px, 6.05, 0, 10);
      }

      // Balok lintang gerbang tinggi di atas kepala (y = 4.65..6.15 -> aman tanpa benturan)
      kotak(g, 15.2, 0.42, 0.68, toska, 0, 4.82, 0);
      // atapJogloGerbangPasar: satu atap joglo terangkat di tengah
      // gapura — dua bidang miring bertemu bubungan, tritisan lebar
      // menaungi papan nama; bukan slab + cornice bertingkat tumpuk.
      for (const sz of [-1, 1]) {
        const bidJoglo = kotak(g, 10.6, 0.16, 1.85, atapHijau, 0, 5.62, sz * 0.72);
        bidJoglo.rotation.x = sz * 0.38;
        const lisJoglo = kotak(g, 10.7, 0.20, 0.12, toska, 0, 5.30, sz * 1.52);
        lisJoglo.rotation.x = sz * 0.38;
      }
      kotak(g, 10.7, 0.20, 0.34, toska, 0, 5.98, 0); // bubungan joglo
      for (const sx of [-1, 1]) kerucut(g, 0.30, 0.72, atapHijau, sx * 5.35, 6.05, 0, 10); // mustaka ujung bubungan
      // papanPetunjukLosPasar: petunjuk komoditas kiri/kanan koridor
      // tergantung di bawah balok (bebas kepala, dasar y=4,1).
      for (const [sx, teks] of [[-1, 'IKAN - SAYUR - KELAPA'], [1, 'AYAM - TAHU - BERAS']]) {
        for (const dx of [-1.05, 1.05]) silinder(g, 0.025, 0.34, 0x5c3a21, sx * 4.9 + dx, 4.48, 0.42, 6);
        tulisan(g, teks, 2.7, '#14532d', sx * 4.9, 4.22, 0.44);
      }
      // untaianCabaiGerbang: untaian cabai/bawang tergantung di sisi
      // balok gapura, dagangan khas yang digantung pedagang pasar.
      for (const sx of [-1, 1]) {
        silinder(g, 0.02, 0.95, 0x5c3a21, sx * 6.45, 4.18, 0.42, 6);
        for (let i = 0; i < 5; i++) {
          const cabai = kotak(g, 0.09, 0.22, 0.09, i % 2 ? 0xdc2626 : 0x16a34a,
            sx * 6.45 + (i % 2 ? 0.09 : -0.09), 4.48 - i * 0.17, 0.42);
          cabai.rotation.z = (i % 2 ? -1 : 1) * 0.45;
        }
      }
      // papanPasarDepanBalok: papan di depan atap joglo (tritisan
      // muka z=1,52 di y=5,30 di bawah papan), ditopang 2 bracket,
      // teks tidak terpotong atap.
      for (const sx of [-1, 1]) kotak(g, 0.18, 0.18, 1.50, toska, sx * 3.2, 5.65, 0.75);
      kotak(g, 8.6, 1.05, 0.48, batu, 0, 5.65, 1.48);
      kotak(g, 8.8, 0.18, 0.60, atapHijau, 0, 6.24, 1.48);
      tulisan(g, 'PASAR TRADISIONAL', 7.9, '#14532d', 0, 5.65, 1.76);
    },

    lapak(g, b, alat) {
      const { THREE, kotak, silinder, kerucut, kotakKaca, tulisan, modeEtalase, daftarAktor } = alat;
      const kayuGelap = 0x5c3a21;
      const kayuTerang = 0x8f5d38;
      const keramik = 0xf1f5f9;
      const trimBesi = 0x334155;

      // 1. Lantai keramik los pasar + pagar rendah samping & belakang
      kotak(g, 5.36, 0.08, 2.36, 0xe2e8f0, 0, 0.04, 0); // lantai kontras, tidak pale malam
      kotak(g, 5.28, 0.72, 0.14, keramik, 0, 0.38, -1.08);
      for (const sx of [-1, 1]) {
        kotak(g, 0.14, 0.72, 2.18, keramik, sx * 2.55, 0.38, 0);
      }

      // 2. tiangBambuLapak: empat tiang bambu beruas (cincin ruas di
      // tiap sambungan) penopang terpal los, bukan kolom berkapital.
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          silinder(g, 0.075, 2.95, 0xb08d57, sx * 2.48, 1.50, sz * 1.02, 10);
          for (const ry of [0.55, 1.30, 2.05, 2.72])
            silinder(g, 0.095, 0.07, 0x8a6a3b, sx * 2.48, ry, sz * 1.02, 10);
        }
      }
      // Satu terpal miring depan-belakang berwarna komoditas, berjahitan
      // sambungan kain + gulunganTerpalLapak di tepi belakang (terpal
      // digulung saat los tutup). Tanpa atap tingkat-2 tumpuk.
      const atap = kotak(g, 5.75, 0.14, 2.85, b.c || 0x2f8f6b, 0, 3.04, 0);
      atap.rotation.x = 0.10;
      if(!modeEtalase&&typeof daftarkanAtapTopdown==='function')daftarkanAtapTopdown(atap);
      for (let i = -2; i <= 2; i++) {
        const jahit = kotak(g, 0.07, 0.05, 2.80, 0xf8fafc, i * 1.12, 3.13, 0);
        jahit.rotation.x = 0.10; jahit.castShadow = false;
      }
      const gulung = silinder(g, 0.13, 5.55, b.c || 0x2f8f6b, 0, 3.24, -1.38, 12);
      gulung.rotation.z = Math.PI / 2;
      // valanceTendaLapak: rumbai scallop bergantian warna komoditas &
      // putih di tepi depan terpal, khas tenda los pasar.
      for (let i = 0; i < 12; i++) {
        const rumbai = kotak(g, 0.44, 0.30, 0.06, i % 2 ? 0xf8fafc : (b.c || 0x2f8f6b),
          -2.64 + i * 0.48, 2.78, 1.42);
        rumbai.rotation.x = 0.10; rumbai.castShadow = false;
      }
      // Penyangga bambu diagonal dari tiang depan ke tepi terpal.
      for (const sx of [-1, 1]) {
        const sangga = silinder(g, 0.045, 1.05, 0xb08d57, sx * 2.48, 2.55, 1.22, 8);
        sangga.rotation.x = 0.65;
      }
      // Papan nama tiap los digantung 2 strut dari tepi terpal depan,
      // di depan rumbai agar teks utuh terbaca dari koridor.
      for (const sx of [-1, 1]) kotak(g, 0.06, 0.06, 0.40, trimBesi, sx * 1.4, 2.92, 1.56);
      const papanLapak = tulisan(g, b.judul || 'LAPAK PASAR', 3.4, b.papan || '#1f2937', 0, 2.66, 1.74); if (papanLapak.material.color && papanLapak.material.color.multiplyScalar) papanLapak.material.color.multiplyScalar(1.9); // sign HDR bloom

      // Lampu gantung warm di bawah atap kanopi lapak
      const matAmber = THREE.MeshBasicMaterial ? new THREE.MeshBasicMaterial({ color: 0xff9a3d }) : null; if (matAmber && matAmber.color.multiplyScalar) matAmber.color.multiplyScalar(3.0); // HDR amber -> bloom
      const stripAmber = kotak(g, 3.6, 0.07, 0.16, 0xff9a3d, 0, 2.82, 0.35);
      if (matAmber) stripAmber.material = matAmber;
      const stripDepan = kotak(g, 4.6, 0.09, 0.06, 0xff9a3d, 0, 2.60, 1.50); // garis amber di bawah rumbai terpal, terbaca dari koridor
      if (matAmber) stripDepan.material = matAmber;
      // Lentera lapak pedagang: menyala otomatis malam (auto deteksi gelap)
      // menerangi dagangan + meja, sama seperti lentera pedagang keliling.
      // Audit ?v=117: lapak pasar gelap tanpa lentera.
      if (typeof buatLampuPeran === 'function' && typeof daftarkanLampuStatis === 'function') {
        const lenteraLapak = buatLampuPeran(THREE, {
          jenis: 'lentera', induk: g, warna: 0xffa64d, // amber hangat
          posisi: { x: 2.05, y: 1.72, z: 0.95 },
          tinggiTiang: 0.72,
          panjangBerkas: 2.8, radiusJauh: 1.90, kemiringan: 0.95, opacityBerkas: 0.44,
          jumlahPartikel: 36,
          indukPool: g,
          pool: { x: 0.40, y: 0.10, z: 1.85, radius: 2.60, skalaZ: 0.78, opacity: 0.24 } // soft falloff di pondasi y=0.08 (+0.02), opacity rendah
        });
        daftarkanLampuStatis(lenteraLapak, 0.35);
        // Cahaya amber nyata (pool PointLight interior terdekat) agar
        // hoodie/karakter & dagangan benar-benar kena amber malam,
        // bukan hanya pool tanah + berkas. Halo bloom dari lensa/strip HDR.
        if (!modeEtalase && typeof daftarkanLampuOtonom === 'function') {
          daftarkanLampuOtonom({
            tipe: 'interior', grup: g,
            posisiLokal: [{ x: 1.81, y: 2.28, z: 1.01 }],
            warnaCahaya: 0xffa64d, jarak: 9,
            intensitasMalam: 1.55, intensitasSore: 0.70
          });
        }
      }

      // 3. Meja display dagangan di sisi depan (+Z) menghadap pembeli di koridor
      kotak(g, 4.55, 0.78, 1.02, kayuGelap, 0, 0.43, 0.48);
      kotak(g, 4.65, 0.08, 1.12, kayuTerang, 0, 0.85, 0.48);
      kotak(g, 4.68, 0.04, 0.06, b.c || 0x2f8f6b, 0, 0.86, 1.05);
      // anyamanMejaLapak: muka meja gedek anyaman bambu berselang,
      // alas dagangan los tradisional; gantunganKantongLapak: kantong
      // belanja tergantung di ujung meja siap untuk pembeli.
      for (let i = 0; i < 10; i++)
        kotak(g, 0.34, 0.62, 0.05, i % 2 ? 0xc9a86a : 0xa9824f, -2.02 + i * 0.45, 0.43, 1.01);
      for (const hy of [0.24, 0.43, 0.62])
        kotak(g, 4.45, 0.07, 0.06, 0x8a6a3b, 0, hy, 1.02);
      for (const sx of [-1, 1]) {
        silinder(g, 0.02, 0.30, trimBesi, sx * 2.18, 0.72, 1.08, 6);
        kotak(g, 0.30, 0.38, 0.16, sx < 0 ? 0xfacc15 : 0x38bdf8, sx * 2.18, 0.40, 1.10);
      }

      // 4. Penempatan item dagangan 3D spesifik dari masing-masing file properti/pasar/*.js & properti/buah/*.js
      if (typeof buatProperti === 'function') {
        const taruh = (namaProp, x, y, z, opsiProp = {}) => {
          return buatProperti(namaProp, THREE, g, { x, y, z, ...opsiProp });
        };
        if (b.spesialis === 'ikan') {
          taruh('ikanSegar', -1.20, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('ikanSegar', 0.35, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0x1d4ed8, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'ayam') {
          taruh('ayamPotong', -1.20, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('ayamPotong', 0.35, 0.89, 0.48, { putarY: 0.08, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0xb91c1c, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'sayur_buah') {
          taruh('sayuranSegar', -1.25, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('sayuranSegar', 0.25, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('semangka', 1.15, 0.89, 0.34, { skala: 0.85, tanpaLOD: modeEtalase });
          taruh('melon', 1.15, 0.89, 0.72, { skala: 0.9, tanpaLOD: modeEtalase });
          taruh('pisang', 1.55, 0.89, 0.32, { skala: 1.05, tanpaLOD: modeEtalase });
          taruh('jeruk', 1.55, 0.89, 0.70, { skala: 1.1, tanpaLOD: modeEtalase });
          taruh('apel', 1.85, 0.89, 0.30, { skala: 1.15, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.92, 0.89, 0.72, { warna: 0x166534, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'tahu_tempe') {
          taruh('tahuTempe', -1.20, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('tahuTempe', 0.35, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0xd97706, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'kelapa') {
          taruh('kelapaSegar', -1.18, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('kelapaSegar', 0.36, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0x4d7c0f, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'beras_telur') {
          taruh('berasKarung', -1.25, 0.08, 0.46, { tanpaLOD: modeEtalase });
          taruh('telurTray', 0.30, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0xc26d27, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'rempah') {
          taruh('rempahBumbu', -1.05, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('rempahBumbu', 0.45, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0x9a3412, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'jajanan') {
          taruh('jajananPasar', -1.05, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('jajananPasar', 0.45, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0xbe185d, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'buah_musiman') {
          taruh('buahMusiman', -1.05, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('buahMusiman', 0.45, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0x15803d, tanpaLOD: modeEtalase });
        } else if (b.spesialis === 'kopi_gula') {
          taruh('kopiGula', -1.05, 0.89, 0.48, { tanpaLOD: modeEtalase });
          taruh('kopiGula', 0.45, 0.89, 0.48, { putarY: Math.PI, tanpaLOD: modeEtalase });
          taruh('timbanganPasar', 1.72, 0.89, 0.50, { warna: 0x78350f, tanpaLOD: modeEtalase });
        }
      }

      // Depan kios BEBAS stok: ruang pembeli/NPC berjalan di depan meja
      // (dulu semua kios diberi karung beras di depan — kontradiksi nama
      // dagangan + menutup jalur jalan NPC, temuan Jack).

      // Siluet unik per komoditas (anti copy-paste): tiap kios dikenali
      // dari perlengkapan dagangnya sendiri, bukan warna terpal saja.
      const sp = b.spesialis;
      if (sp === 'ikan') { // keran air + ember es di ujung meja
        silinder(g, 0.035, 0.55, 0x94a3b8, -2.25, 1.15, 0.15, 8);
        const keran = silinder(g, 0.03, 0.34, 0x94a3b8, -2.25, 1.42, 0.32, 8); keran.rotation.x = Math.PI / 2;
        silinder(g, 0.20, 0.34, 0x2563eb, -2.25, 0.25, 0.55, 12);
        kotak(g, 0.34, 0.06, 0.34, 0xdff6ff, -2.25, 0.44, 0.55);
      } else if (sp === 'ayam') { // rel gantung ayam + talenan potong
        const rel = silinder(g, 0.03, 3.4, 0x94a3b8, -0.5, 2.35, -0.55, 8); rel.rotation.z = Math.PI / 2;
        for (let i = 0; i < 4; i++) {
          silinder(g, 0.015, 0.22, 0x64748b, -1.9 + i * 0.9, 2.24, -0.55, 6);
          const ayam = kerucut(g, 0.16, 0.42, 0xf5d0a9, -1.9 + i * 0.9, 1.92, -0.55, 10); ayam.rotation.x = Math.PI;
        }
        kotak(g, 0.55, 0.06, 0.40, 0xd6c7a8, 1.15, 0.92, 0.48);
      } else if (sp === 'sayur_buah') { // rak pajang miring bertingkat
        for (let t = 0; t < 3; t++) {
          const rak = kotak(g, 1.5, 0.05, 0.34, 0x65a30d, -1.55, 1.02 + t * 0.30, 0.18 - t * 0.22);
          rak.rotation.x = -0.28;
        }
        for (const sx of [-1, 1]) kotak(g, 0.06, 0.95, 0.06, kayuGelap, -1.55 + sx * 0.72, 1.30, -0.05);
      } else if (sp === 'tahu_tempe') { // bak rendam tahu + tampah tempe daun
        kotak(g, 0.95, 0.30, 0.62, 0x38bdf8, -1.85, 1.04, 0.48);
        kotak(g, 0.85, 0.05, 0.52, 0xbae6fd, -1.85, 1.20, 0.48);
        silinder(g, 0.34, 0.05, 0xc9a86a, 1.05, 0.94, 0.20, 16);
        for (let i = 0; i < 4; i++) kotak(g, 0.20, 0.05, 0.14, 0x4d7c0f, 0.92 + (i % 2) * 0.26, 1.00, 0.12 + Math.floor(i / 2) * 0.18);
      } else if (sp === 'kelapa') { // tumpukan kelapa + parutan kelapa duduk
        for (let i = 0; i < 6; i++) silinder(g, 0.15, 0.26, i % 2 ? 0x4d7c0f : 0x65a30d, -2.15 + (i % 3) * 0.34, 0.21 + Math.floor(i / 3) * 0.27, -0.55, 10);
        kotak(g, 0.55, 0.08, 0.30, kayuTerang, 1.55, 0.35, -0.45);
        kotak(g, 0.08, 0.38, 0.08, kayuGelap, 1.35, 0.55, -0.45);
        silinder(g, 0.09, 0.05, 0x94a3b8, 1.35, 0.76, -0.45, 12);
      } else if (sp === 'beras_telur') { // corong takar literan + tumpukan tray kosong
        kerucut(g, 0.20, 0.34, 0xc26d27, -0.55, 1.35, 0.15, 14);
        silinder(g, 0.05, 0.30, 0x94a3b8, -0.55, 1.05, 0.15, 8);
        for (let i = 0; i < 4; i++) kotak(g, 0.52, 0.045, 0.52, 0xd6c7a8, 1.95, 0.12 + i * 0.07, -0.55);
      } else if (sp === 'rempah') { // untaian cabai & bawang tergantung di balok depan
        for (let u = 0; u < 3; u++) {
          const ux = -1.7 + u * 1.1;
          silinder(g, 0.015, 0.85, 0x5c3a21, ux, 2.35, 1.28, 6);
          for (let i = 0; i < 5; i++) {
            const cabai = kotak(g, 0.08, 0.20, 0.08, u === 1 ? 0xf5efe6 : 0xdc2626, ux + (i % 2 ? 0.08 : -0.08), 2.62 - i * 0.16, 1.28);
            cabai.rotation.z = (i % 2 ? -1 : 1) * 0.45;
          }
        }
      } else if (sp === 'jajanan') { // etalase kaca bertingkat penutup kue
        kotakKaca(g, 2.6, 0.62, 0.85, 0xbae6fd, 0.28, -0.55, 1.22, 0.48);
        kotak(g, 2.7, 0.06, 0.92, 0xbe185d, -0.55, 1.56, 0.48);
        kotak(g, 2.5, 0.04, 0.75, 0xfbcfe8, -0.55, 1.22, 0.48);
      } else if (sp === 'buah_musiman') { // payung tenda miring + timbangan gantung
        const tiang = silinder(g, 0.035, 1.5, kayuGelap, 2.15, 1.55, 0.75, 8); tiang.rotation.z = 0.18;
        const payung = kerucut(g, 1.05, 0.42, 0x16a34a, 2.02, 2.38, 0.75, 12); payung.rotation.z = 0.18;
        silinder(g, 0.015, 0.40, 0x64748b, -2.2, 2.30, 0.9, 6);
        silinder(g, 0.20, 0.06, 0xd97706, -2.2, 2.08, 0.9, 14);
      } else if (sp === 'kopi_gula') { // mesin giling kopi engkol + ceret seduh
        kotak(g, 0.42, 0.55, 0.42, 0x451a03, 1.95, 1.16, 0.30);
        kerucut(g, 0.24, 0.30, 0xb45309, 1.95, 1.58, 0.30, 14);
        const engkol = silinder(g, 0.025, 0.42, 0x94a3b8, 2.28, 1.42, 0.30, 8); engkol.rotation.z = Math.PI / 2.4;
        silinder(g, 0.11, 0.20, 0x94a3b8, -1.95, 0.99, 0.55, 12);
        const ceret = silinder(g, 0.025, 0.24, 0x94a3b8, -1.80, 1.02, 0.55, 8); ceret.rotation.z = -0.9;
      }

      // 5. Bangun karakter Pedagang Pasar spesialis di balik meja dagang masing-masing
      if (!modeEtalase && b.pedagang && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
        const dt = DAFTAR_TOKOH.find(tk => tk.nama === b.pedagang);
        if (dt) {
          const kar = buatKarakter(THREE, { ...dt, lambai: false });
          const skDef = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 0.96) : 0.72;
          kar.scale.setScalar(skDef);
          kar.position.set(0, 0.08, -0.52);
          kar.rotation.y = 0; // Menghadap +Z ke arah pembeli & koridor Pasar
          kar.userData.nama = dt.nama;
          kar.userData.peranPedagangPasar = true;
          kar.userData.spesialisPasar = b.spesialis || '';
          // Loop tugas pedagang: jalan di belakang meja antar titik
          // dagangan -> berhenti melayani pembeli -> kembali (dijalankan
          // perbaruiLoopPedagangPasar di sistem/aktivitas_npc.js).
          kar.userData.rumahPasar = { x: b.x, z: b.z - 0.52, rentangX: 1.35 };
          kar.userData.tugasPasar = 'menata dagangan, melayani pembeli, menimbang, menerima pembayaran';
          g.add(kar);
          if (typeof daftarAktor === 'function') daftarAktor(kar);
          if (!g.userData.entitasDunia) g.userData.entitasDunia = [];
          g.userData.entitasDunia.push(kar);
        }
      }
    }
  }
});
