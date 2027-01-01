// Bangunan Bandara Kota RYULAB ('Bandara', P7) di (270, -240, r=80):
// - Terminal Penumpang (28m x 14m) dengan Lobi Check-In & Ruang Tunggu Gate + 2 pintu kaca geser fungsional,
//   mejaCheckin, xrayBagasi, kursiTunggu, plang merah RYULAB AIRPORT.
// - Menara ATC berkaca 360 derajat (tinggi 19.5m) dengan ruang kontrol dasar berpintu.
// - Landasan pacu (runway) aspal 112m x 16m bermarka lengkap + apron + pesawatTerbang.
// - Menjaga penuh titik tiang penanda Bandara (270, -244) & koridor Jl. Raya Bandara (x <= 189.5).
// - Aktor: Pilot (inspeksi pesawat di apron) & 2 Petugas Bandara (check-in terminal & radio apron).

tambahBangunan({
  nama: 'Bandara',
  tinggiPapan: 24,
  jenis: 'bandara',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const meta = { punya3D: true };

    // 1. Landasan pacu (runway) di sisi utara lahan (z = -278, tembus)
    tambahUnit('runwayBandara', 270, -278, 112, 16, { tembus: true });

    // 2. Gedung Terminal Penumpang (28m x 14m, tinggi 6.2m) di barat daya (236, -220)
    const tx = 236, tz = -220, tw = 28, td = 14, th = 6.2;
    tambahUnit('terminalBandara', tx, tz, tw, td, { tembus: true, tinggiDinding: th });
    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Terminal RYULAB Airport', x: tx, z: tz, w: tw, d: td, tinggiPlafon: th - 0.15, tebalDinding: 0.34 });
    }
    tambahKolisi3D(tx, -0.02, tz, tw + 6, 0.14, td + 6, { kategori: 'lantai' });
    tambahKolisi3D(tx, th - 0.1, tz, tw + 0.8, 0.60, td + 0.8, { kategori: 'bangunan' });

    const dindingTerm = [
      // Dinding samping kiri & kanan
      [tx - 13.83, tz, 0.34, 13.24, th],
      [tx + 13.83, tz, 0.34, 13.24, th],
      // Dinding depan selatan (+Z): Pintu Masuk Utama (-2.4..+2.4, lebar 4.8m)
      [tx - 8.20, tz + 6.83, 11.56, 0.34, th],
      [tx + 8.20, tz + 6.83, 11.56, 0.34, th],
      // Dinding belakang utara (-Z menuju apron): Pintu Gate 1 (-2.2..+2.2, lebar 4.4m)
      [tx - 8.10, tz - 6.83, 11.76, 0.34, th],
      [tx + 8.10, tz - 6.83, 11.76, 0.34, th],
      // Interior check-in, X-ray, & kursi tunggu
      [tx - 8.00, tz - 3.60, 4.80, 1.15, 1.35], // meja check-in
      [tx - 4.20, tz + 2.20, 3.20, 1.15, 1.75], // mesin X-ray bagasi
      [tx + 7.80, tz + 1.40, 4.20, 0.90, 0.95], // kursi tunggu 1
      [tx + 7.80, tz - 2.60, 4.20, 0.90, 0.95]  // kursi tunggu 2
    ];
    for (const [cx, cz, cw, cd, ch] of dindingTerm) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0.08, cz, cw, ch, cd, { kategori: ch > 4 ? 'bangunan' : 'objek' });
    }
    tambahKolisi3D(tx, 3.40, tz + 6.83, 4.80, th - 3.40, 0.34, { kategori: 'bangunan' });
    tambahKolisi3D(tx, 3.40, tz - 6.83, 4.40, th - 3.40, 0.34, { kategori: 'bangunan' });

    // 3. Menara ATC (Air Traffic Control) di (264, -220), tapak 7.2x7.2m (clear dari 270,-244!)
    const ax = 264, az = -220;
    tambahUnit('menaraAtc', ax, az, 7.2, 7.2, { tembus: true });
    rintangan.push([ax, az, 6.8, 6.8, meta]);
    tambahKolisi3D(ax, 0.08, az, 6.8, 19.5, 6.8, { kategori: 'bangunan' });

    // 4. Apron & Pesawat Terbang RYULAB AIR di timur laut (298, -246)
    tambahUnit('apronBandara', 298, -246, 28, 28, { tembus: true });
    // Kotak kolisi pesawat dibuat daftarkanKendaraanPeta dari dimensi kendaraan
    // (27,4 x 3,6), bukan kotak apron statis yang menghalangi boarding/taxi.

    // 4b. Helipad operasional di apron sisi barat, dekat terminal.
    tambahUnit('helipadBandara', 256, -246, 16, 16, { tembus: true });

    // 4c. Landasan luncur roket di tenggara bandara (312, -212), 26x26m.
    // Cek tabrakan: apron x284-312/z-260..-232 (pad z-225..-199, celah 7m),
    // terminal x222-250, ATC x260-268, runway z-286..-270, totem (270,-244),
    // Jl. Raya Bandara x172-186 — semua bebas, tidak perlu geser.
    tambahUnit('landasanRoket', 312, -212, 26, 26, { tembus: true });
    // Kolisi hanya gantry + tangki (pad/roket/spawn tenggara tetap bebas).
    rintangan.push([307.5, -212, 2.6, 2.6, meta]);        // menara gantry
    rintangan.push([321, -220.8, 4.4, 4.4, meta]);        // tangki bola
    rintangan.push([316.8, -221.3, 5.4, 2.4, meta]);      // tangki horizontal
    rintangan.push([312, -224.4, 24, 0.3, meta]);         // pagar utara
    rintangan.push([299.6, -212, 0.3, 24, meta]);         // pagar barat
    tambahKolisi3D(307.5, 0.08, -212, 2.6, 15.2, 2.6, { kategori: 'bangunan' });
    tambahKolisi3D(321, 0.08, -220.8, 4.4, 5.2, 4.4, { kategori: 'objek' });
    tambahKolisi3D(316.8, 0.08, -221.3, 5.4, 2.6, 2.4, { kategori: 'objek' });

    // 5. Tiang penanda arah & papan totem RYULAB AIRPORT di (270, -244) beserta kolisi 3D
    tambahUnit('totemBandara', 270, -244, 1.2, 1.2, { tembus: true });
    tambahKolisi3D(270, 0, -244, 0.56, 6.5, 0.56, { kategori: 'objek' });
  },
  pembuat: {
    runwayBandara(g, b, { kotak }) {
      kotak(g, b.w, 0.12, b.d, 0x1e293b, 0, 0.06, 0);
      // Garis tepi putih runway
      for (const sz of [-b.d / 2 + 0.6, b.d / 2 - 0.6]) {
        kotak(g, b.w - 2, 0.03, 0.35, 0xf8fafc, 0, 0.135, sz);
      }
      // Marka zebra threshold di kedua ujung
      for (const sx of [-b.w / 2 + 4.5, b.w / 2 - 4.5]) {
        for (let mz = -5.4; mz <= 5.4; mz += 1.8) {
          kotak(g, 5.2, 0.03, 0.82, 0xf8fafc, sx, 0.138, mz);
        }
      }
      // Garis tengah putus-putus
      for (let mx = -b.w / 2 + 14; mx <= b.w / 2 - 14; mx += 11) {
        kotak(g, 5.6, 0.03, 0.42, 0xfacc15, mx, 0.138, 0);
      }
      // Lampu tepi landasan (emissive halus)
      for (let lx = -b.w / 2 + 6; lx <= b.w / 2 - 6; lx += 14) {
        for (const sz of [-b.d / 2 - 0.5, b.d / 2 + 0.5]) {
          kotak(g, 0.28, 0.32, 0.28, 0xfef08a, lx, 0.22, sz);
        }
      }
    },

    terminalBandara(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, tulisan, daftarPintu, daftarAktor, grupInterior }) {
      const h = 6.2;
      const putih = 0xf8fafc;
      const navy = 0x1e3a5f;
      const baja = 0x334155;
      const merah = 0xdc2626;
      const kaca = 0x7dd3fc;

      // Pelataran granit & lantai marmer lobi terminal
      kotak(g, 34, 0.12, 20, 0xcbd5e1, 0, 0.06, 0);
      kotak(g, 27.5, 0.04, 13.5, 0xe2e8f0, 0, 0.13, 0);
      kotak(g, 3.4, 0.02, 12.6, 0x1e3a5f, 0, 0.155, 0); // karpet jalur boarding tengah

      // Dinding samping & dinding depan/belakang kaca panorama
      for (const sx of [-13.83, 13.83]) {
        kotak(g, 0.34, 1.3, 13.24, navy, sx, 0.65, 0);
        kotak(g, 0.34, 1.4, 13.24, putih, sx, h - 0.70, 0);
        kotakKaca(g, 0.10, 3.5, 11.8, kaca, 0.38, sx, 3.05, 0);
      }
      for (const [sz, sw, ox] of [[6.83, 11.56, 8.20], [-6.83, 11.76, 8.10]]) {
        for (const s of [-1, 1]) {
          kotak(g, sw, 1.15, 0.34, navy, s * ox, 0.575, sz);
          kotak(g, sw, 1.35, 0.34, putih, s * ox, h - 0.675, sz);
          kotakKaca(g, sw - 0.8, 3.70, 0.10, kaca, 0.36, s * ox, 3.00, sz);
        }
      }

      // 2 Pintu Kaca Geser Otomatis (Depan Utama + Gate Apron)
      const buatPintuGeser = (nama, dz, lebar) => {
        kotak(g, lebar + 0.4, h - 3.40, 0.34, putih, 0, 3.40 + (h - 3.40) / 2, dz);
        const wrap = new THREE.Group();
        wrap.position.set(0, 0, dz);
        g.add(wrap);
        const half = lebar / 2;
        const buatD = (px) => {
          const d = new THREE.Group();
          kotakKaca(d, half - 0.12, 3.24, 0.07, kaca, 0.44, 0, 1.66, 0);
          kotak(d, half - 0.04, 0.12, 0.10, merah, 0, 0.08, 0);
          kotak(d, half - 0.04, 0.12, 0.10, merah, 0, 3.30, 0);
          d.position.set(px, 0, 0);
          wrap.add(d);
          return d;
        };
        daftarPintu({
          nama,
          jenisGerak: 'geser',
          xDunia: b.x,
          zDunia: b.z + dz,
          lebar,
          tinggi: 3.40,
          tebal: 0.48,
          daunKiri: buatD(-half / 2),
          daunKanan: buatD(half / 2),
          geserMax: half - 0.25
        });
      };
      buatPintuGeser('Pintu Utama Bandara', 6.83, 4.80);
      buatPintuGeser('Pintu Gate 1 Bandara', -6.83, 4.40);

      // Kanopi drop-off penumpang depan & atap sayap lengkung modern
      kotak(g, 14.0, 0.30, 3.2, baja, 0, 4.15, 8.5);
      for (const px of [-6.2, 6.2]) silinder(g, 0.22, 4.0, 0xcbd5e1, px, 2.0, 9.7, 10);
      kotak(g, 30.2, 0.58, 16.4, navy, 0, h + 0.26, 0);
      kotak(g, 30.8, 0.28, 16.8, merah, 0, h + 0.65, 0);
      kotak(g, 16.5, 2.1, 0.35, merah, 0, h + 1.85, 7.2);
      tulisan(g, 'RYULAB AIRPORT', 15.8, '#dc2626', 0, h + 1.85, 7.45);
      tulisan(g, 'GATE 1 • BOARDING', 4.6, '#1e3a5f', 0, 4.05, -7.08);

      // Interior Terminal (Check-in, X-ray, kursi tunggu, APAR)
      if (typeof buatProperti === 'function') {
        const ig = grupInterior ? grupInterior(g, 110) : g;
        for (const lx of [-8.0, 0, 8.0]) {
          kotakKaca(ig, 3.4, 0.08, 0.42, 0xfef9c3, 0.9, lx, h - 0.18, 0);
        }
        buatProperti('mejaCheckin', THREE, ig, { x: -8.6, y: 0.14, z: -3.6, label: 'CHECK-IN • RYULAB AIR', tanpaLOD: modeEtalase });
        buatProperti('xrayBagasi', THREE, ig, { x: -4.2, y: 0.14, z: 2.2, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 6.6, y: 0.14, z: 1.4, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 9.0, y: 0.14, z: 1.4, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 6.6, y: 0.14, z: -2.6, putarY: Math.PI, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 9.0, y: 0.14, z: -2.6, putarY: Math.PI, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('tempatSampah', THREE, ig, { x: 3.4, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
        buatProperti('tabungApar', THREE, ig, { x: -12.8, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
      }

      // Petugas Bandara Check-In di dalam terminal
      if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
        const dtPb = DAFTAR_TOKOH.find(tk => tk.nama === 'Petugas Bandara');
        if (dtPb) {
          const ak = buatKarakter(THREE, { ...dtPb, lambai: false });
          const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtPb.tinggi || 1.01) : 0.72;
          ak.scale.setScalar(sk);
          ak.position.set(-8.6, 0.15, -4.8);
          ak.rotation.y = 0;
          ak.userData.nama = 'Petugas Check-In Bandara';
          ak.userData.namaTokoh = 'Petugas Bandara';
          ak.userData.gerakTugas = 'terima_tamu';
          g.add(ak);
          daftarAktor(ak);
        }
      }
    },

    menaraAtc(g, b, { kotak, kotakKaca, silinder, tulisan }) {
      const putih = 0xf8fafc;
      const navy = 0x1e3a5f;
      const merah = 0xdc2626;
      const kaca = 0x38bdf8;
      // Podium dasar + batang menara beton bertingkat
      kotak(g, 6.8, 3.8, 6.8, navy, 0, 1.9, 0);
      kotakKaca(g, 2.2, 2.5, 0.12, kaca, 0.45, 0, 1.35, 3.45);
      kotak(g, 4.4, 11.2, 4.4, putih, 0, 9.4, 0);
      kotak(g, 4.55, 0.45, 4.55, merah, 0, 7.2, 0);
      kotak(g, 4.55, 0.45, 4.55, merah, 0, 11.6, 0);
      // Kabin kontrol kaca 360 derajat di puncak menara
      kotak(g, 6.8, 0.65, 6.8, navy, 0, 15.2, 0);
      kotakKaca(g, 6.6, 2.8, 6.6, kaca, 0.46, 0, 16.9, 0);
      for (const sx of [-3.2, 3.2]) for (const sz of [-3.2, 3.2]) kotak(g, 0.28, 2.9, 0.28, 0x0f172a, sx, 16.9, sz);
      kotak(g, 7.4, 0.55, 7.4, merah, 0, 18.6, 0);
      // Radar & antena ATC
      silinder(g, 0.20, 3.6, 0xcbd5e1, 0, 20.6, 0, 8);
      kotak(g, 2.8, 0.45, 0.35, putih, 0, 21.8, 0);
      tulisan(g, 'ATC TOWER', 4.6, '#1e3a5f', 0, 15.2, 3.52);
    },

    apronBandara(g, b, { THREE, modeEtalase, kotak, daftarAktor }) {
      kotak(g, 28, 0.10, 28, 0x475569, 0, 0.05, 0);
      kotak(g, 0.32, 0.02, 20, 0xfacc15, 0, 0.115, 0);
      if (typeof buatProperti === 'function') {
        // Parkir SIAP TAKEOFF di threshold barat runway (228,-278), hidung
        // menghadap timur (+X) sejajar runway z=-278: throttle langsung
        // menggelinding lurus di runway tanpa taxi alignment melintasi
        // runway ke laut. Ekor x±214,4 di threshold, hidung x±241,7,
        // bentang sayap z -290,4..-265,6. Di etalase tetap di tengah unit.
        // Lokal terhadap unit apron (298,-246): (-70,-32).
        if (modeEtalase) {
          buatProperti('pesawatTerbang', THREE, g, { x: 0, y: 0.11, z: 0, putarY: Math.PI / 2, tanpaLOD: true });
        } else {
          buatProperti('pesawatTerbang', THREE, g, { x: -70, y: 0.11, z: -32, putarY: Math.PI / 2 });
        }
      }
      if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
        const spawn = (nm, label, lx, lz, ry, gerak) => {
          const dt = DAFTAR_TOKOH.find(tk => tk.nama === nm);
          if (!dt) return;
          const ak = buatKarakter(THREE, { ...dt, lambai: false });
          const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 1.02) : 0.72;
          ak.scale.setScalar(sk);
          ak.position.set(lx, 0.12, lz);
          ak.rotation.y = ry;
          ak.userData.nama = label;
          ak.userData.namaTokoh = nm;
          ak.userData.gerakTugas = gerak;
          g.add(ak);
          daftarAktor(ak);
        };
        spawn('Pilot', 'Kapten Pilot RYULAB Air', -7.2, 9.8, 0.35, 'bos_eksekutif');
        spawn('Petugas Bandara', 'Ground Staff Apron', -4.6, 11.4, -0.45, 'lapor_radio_ht');
      }
    },

    helipadBandara(g, b, { THREE, modeEtalase, silinder, kotak }) {
      silinder(g, 7.6, 0.18, 0x29445a, 0, 0.09, 0, 40);
      silinder(g, 7.15, 0.05, 0x53a9c6, 0, 0.205, 0, 40);
      for (const side of [-1, 1]) {
        kotak(g, 0.24, 0.035, 3.2, 0xf4f8fb, side * 0.62, 0.25, 0);
        kotak(g, 1.45, 0.035, 0.24, 0xf4f8fb, side * 1.22, 0.25, 0);
      }
      if (typeof buatProperti === 'function') {
        // Roda duduk tepat di atas dek helipad; rotor punya ruang bebas.
        // Merah seperti referensi AW139 user, stripe putih ada di modelnya.
        buatProperti('helikopter', THREE, g, { x: 0, y: 0.03, z: 0, warna: 0xc81e1e, tanpaLOD: modeEtalase });
      }
    },

    landasanRoket(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, tulisan, benda }) {
      const beton = 0x9aa3ab, betonGelap = 0x6b7280, baja = 0x475569;
      const merah = 0xc81e1e, putih = 0xf8fafc, kuning = 0xfacc15, gelap = 0x1e293b;
      // Balok antar dua titik (truss gantry, lengan, pipa miring).
      const balokAntar = (ax, ay, az, bx, by, bz, tebal, warna) => {
        const a = new THREE.Vector3(ax, ay, az), c = new THREE.Vector3(bx, by, bz);
        const arah = new THREE.Vector3().subVectors(c, a);
        const mesh = kotak(g, tebal, arah.length(), tebal, warna,
          (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize());
        return mesh;
      };

      // Material pad MATTE eksplisit: roughness sangat tinggi, metalness 0,
      // envMapIntensity nyaris 0, dan abaikanPBR agar peningkatan PBR dunia
      // tidak mengubahnya jadi permukaan mengkilap seperti cermin/kaca.
      const bahanPadMatte = warna => {
        const mat = new THREE.MeshStandardMaterial({
          color: warna, roughness: 0.97, metalness: 0.0, envMapIntensity: 0.03
        });
        mat.userData = { abaikanPBR: true, padRoketMatte: true };
        return mat;
      };
      const jadikanMatte = (mesh, warna) => {
        mesh.material = bahanPadMatte(warna);
        mesh.userData = Object.assign({}, mesh.userData, { abaikanPBR: true });
        mesh.receiveShadow = true;
        return mesh;
      };
      // Pelat beton pad 26x26 + sambungan dilatasi + lingkaran luncur terangkat
      // (permukaan atas y=0,16; kaki roket spawn y=0,03+0,13 duduk tepat di sini).
      jadikanMatte(kotak(g, 26, 0.12, 26, beton, 0, 0.06, 0), beton);
      for (const p of [-8.7, 0, 8.7]) {
        jadikanMatte(kotak(g, 25.6, 0.02, 0.12, betonGelap, 0, 0.125, p), betonGelap);
        jadikanMatte(kotak(g, 0.12, 0.02, 25.6, betonGelap, p, 0.125, 0), betonGelap);
      }
      jadikanMatte(silinder(g, 5.2, 0.16, 0xb6bec7, 0, 0.08, 0, 44), 0xb6bec7);
      const cincinMarka = (rDalam, rLuar, warna) => {
        const ring = benda(g, new THREE.RingGeometry(rDalam, rLuar, 48), warna, 0, 0.168, 0);
        ring.rotation.x = -Math.PI / 2;
        return jadikanMatte(ring, warna);
      };
      cincinMarka(4.82, 5.08, putih);
      cincinMarka(2.72, 2.92, merah);
      jadikanMatte(kotak(g, 9.4, 0.02, 0.30, putih, 0, 0.165, 0), putih);
      jadikanMatte(kotak(g, 0.30, 0.02, 9.4, putih, 0, 0.165, 0), putih);
      // Garis hazard kuning-hitam mengelilingi lingkaran pad.
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const strip = kotak(g, 1.05, 0.025, 0.42, i % 2 ? gelap : kuning,
          Math.sin(a) * 5.75, 0.135, Math.cos(a) * 5.75);
        strip.rotation.y = a;
        jadikanMatte(strip, i % 2 ? gelap : kuning);
      }
      // Parit/dudukan tahan api di bawah roket: cakram gelap + ring mount +
      // 4 tiang hold-down diagonal (bebas dari kaki mata angin & badan roket).
      jadikanMatte(silinder(g, 1.72, 0.03, 0x27272a, 0, 0.165, 0, 36), 0x27272a);
      const ringMount = benda(g, new THREE.TorusGeometry(1.38, 0.09, 10, 36), baja, 0, 0.24, 0);
      ringMount.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        kotak(g, 0.20, 0.42, 0.20, merah, Math.sin(a) * 1.48, 0.34, Math.cos(a) * 1.48);
      }
      // Tulisan cat di beton sisi selatan pad, terbaca dari arah spawn.
      const catPad = tulisan(g, 'LANDASAN LUNCUR', 7.2, '#1e3a5f', 0, 0.14, 8.9);
      catPad.rotation.x = -Math.PI / 2;

      // ---- Menara gantry truss di barat roket (x lokal -4,5), tinggi ±15 ----
      const gx0 = -5.6, gx1 = -3.4, gz = 1.1, gTinggi = 15;
      for (const px of [gx0, gx1]) for (const pz of [-gz, gz]) {
        kotak(g, 0.24, gTinggi, 0.24, baja, px, gTinggi / 2, pz);
        kotak(g, 0.62, 0.30, 0.62, betonGelap, px, 0.15, pz);
      }
      for (let tingkat = 0; tingkat <= 6; tingkat++) {
        const y = 0.4 + tingkat * 2.43;
        for (const px of [gx0, gx1]) kotak(g, 0.16, 0.16, gz * 2, baja, px, y, 0);
        for (const pz of [-gz, gz]) kotak(g, gx1 - gx0, 0.16, 0.16, baja, (gx0 + gx1) / 2, y, pz);
        if (tingkat < 6) {
          const yAtas = 0.4 + (tingkat + 1) * 2.43;
          const flip = tingkat % 2 ? 1 : -1;
          // Diagonal di muka selatan/utara + muka barat.
          for (const pz of [-gz, gz]) {
            balokAntar(gx0, y, pz, gx1, yAtas, pz, 0.11, flip > 0 ? baja : merah);
          }
          balokAntar(gx0, y, -gz * flip, gx0, yAtas, gz * flip, 0.11, baja);
        }
      }
      kotak(g, 2.7, 0.28, 2.7, gelap, -4.5, gTinggi + 0.14, 0); // dek puncak
      silinder(g, 0.05, 2.2, baja, -4.5, gTinggi + 1.3, 0, 6);  // tiang penangkal petir
      benda(g, new THREE.SphereGeometry(0.13, 10, 8), merah, -4.5, gTinggi + 2.45, 0);
      // Lengan crane puncak berhenti di x=-1,9 (bebas jalur naik roket).
      kotak(g, 3.4, 0.22, 0.22, merah, -3.6, gTinggi - 0.35, 0);
      balokAntar(-5.4, gTinggi + 0.1, 0, -2.0, gTinggi - 0.3, 0, 0.07, baja);
      silinder(g, 0.025, 1.6, gelap, -2.05, gTinggi - 1.25, 0, 5);
      kotak(g, 0.30, 0.34, 0.30, kuning, -2.05, gTinggi - 2.2, 0);
      // Kabin lift kecil di muka selatan gantry + rel & kabelnya.
      kotak(g, 1.5, 2.3, 0.95, putih, -4.5, 9.2, gz + 0.55);
      kotakKaca(g, 1.24, 1.15, 0.08, 0x38bdf8, 0.5, -4.5, 9.55, gz + 1.05);
      kotak(g, 1.62, 0.16, 1.07, merah, -4.5, 10.42, gz + 0.55);
      for (const px of [-5.15, -3.85]) kotak(g, 0.10, gTinggi, 0.10, gelap, px, gTinggi / 2, gz + 0.18);
      silinder(g, 0.03, gTinggi - 10.5, gelap, -4.5, (gTinggi + 10.5) / 2, gz + 0.55, 5);

      // Lengan umbilical horizontal di 2 ketinggian port roket (y 6,2 & 13,45):
      // ujung menyentuh port barat badan (x=-1,16), roket naik bebas vertikal.
      for (const y of [6.2, 13.45]) {
        for (const pz of [-0.30, 0.30]) kotak(g, 2.30, 0.14, 0.14, baja, -2.32, y, pz);
        for (const px of [-3.25, -2.55, -1.85]) kotak(g, 0.12, 0.12, 0.72, baja, px, y, 0);
        kotak(g, 0.12, 0.52, 0.78, merah, -1.22, y, 0); // pelat ujung menyentuh port
        balokAntar(-3.45, y + 2.3, 0, -1.95, y + 0.08, 0, 0.07, baja); // kabel penopang
        silinder(g, 0.09, 2.1, putih, -2.35, y - 0.34, 0, 10).rotation.z = Math.PI / 2; // pipa umbilical
      }

      // ---- Tangki bahan bakar di sudut timur laut pad ----
      // Bola putih di penyangga (9,-8,8).
      const bolaTangki = benda(g, new THREE.SphereGeometry(2.05, 26, 18), putih, 9, 3.05, -8.8);
      bolaTangki.scale.y = 0.96;
      const pitaTangki = benda(g, new THREE.TorusGeometry(2.06, 0.07, 8, 36), merah, 9, 3.05, -8.8);
      pitaTangki.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        balokAntar(9 + Math.sin(a) * 1.85, 0.1, -8.8 + Math.cos(a) * 1.85,
          9 + Math.sin(a) * 1.35, 2.05, -8.8 + Math.cos(a) * 1.35, 0.18, baja);
      }
      silinder(g, 0.16, 0.8, baja, 9, 5.25, -8.8, 10);
      // Silinder horizontal (4,8,-9,3) di atas dua dudukan beton.
      const tangkiH = silinder(g, 1.05, 4.9, putih, 4.8, 1.45, -9.3, 24);
      tangkiH.rotation.z = Math.PI / 2;
      for (const px of [3.1, 6.5]) {
        kotak(g, 0.55, 0.85, 1.7, betonGelap, px, 0.43, -9.3);
        const cincinTangki = benda(g, new THREE.TorusGeometry(1.06, 0.05, 8, 28), merah, px, 1.45, -9.3);
        cincinTangki.rotation.y = Math.PI / 2;
      }
      // Pipa darat dari tangki menuju gantry (tidak melintasi tengah pad/spawn).
      silinder(g, 0.13, 9.5, baja, -0.2, 0.30, -9.3, 10).rotation.z = Math.PI / 2;
      silinder(g, 0.13, 8.2, baja, -4.9, 0.30, -5.2, 10).rotation.x = Math.PI / 2;
      for (const px of [-4.2, -1.4, 1.4]) kotak(g, 0.34, 0.30, 0.34, betonGelap, px, 0.15, -9.3);

      // Lampu pad kecil mengelilingi lingkaran + 2 tiang floodlight sudut utara.
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
        const lx = Math.sin(a) * 6.55, lz = Math.cos(a) * 6.55;
        kotak(g, 0.14, 0.42, 0.14, gelap, lx, 0.21, lz);
        kotak(g, 0.30, 0.18, 0.30, 0xfef08a, lx, 0.50, lz);
      }
      for (const [px, pz] of [[-11, -11], [11.5, -11]]) {
        silinder(g, 0.11, 6.4, baja, px, 3.2, pz, 8);
        const kepala = kotak(g, 1.15, 0.42, 0.30, gelap, px, 6.55, pz);
        kepala.rotation.y = Math.atan2(-px, -pz);
        const muka = kotak(g, 1.0, 0.30, 0.06, 0xfef9c3,
          px - Math.sign(px) * 0.10, 6.55, pz + 0.16);
        muka.rotation.y = kepala.rotation.y;
      }

      // Pagar rendah sebagian: utara + barat + timur separuh utara saja.
      // Sisi selatan/tenggara terbuka agar pemain masuk & spawn bebas.
      const pagar = (x0, z0, x1, z1) => {
        const panjang = Math.hypot(x1 - x0, z1 - z0);
        const sudut = Math.atan2(x1 - x0, z1 - z0);
        for (const y of [0.55, 0.98]) {
          const rel = kotak(g, 0.06, 0.07, panjang, baja, (x0 + x1) / 2, y, (z0 + z1) / 2);
          rel.rotation.y = sudut;
        }
        const n = Math.max(2, Math.round(panjang / 3));
        for (let i = 0; i <= n; i++) {
          kotak(g, 0.10, 1.05, 0.10, gelap,
            x0 + ((x1 - x0) * i) / n, 0.53, z0 + ((z1 - z0) * i) / n);
        }
      };
      pagar(-12.4, -12.4, 12.4, -12.4);
      pagar(-12.4, -12.4, -12.4, 12.4);
      pagar(12.4, -12.4, 12.4, -1.5);

      // Papan nama di tepi barat daya (tidak menghalangi masuk dari tenggara).
      for (const px of [-10.2, -5.4]) kotak(g, 0.16, 1.5, 0.16, gelap, px, 0.75, 11.7);
      kotak(g, 5.9, 1.05, 0.16, 0x1e3a5f, -7.8, 1.55, 11.7);
      tulisan(g, 'LANDASAN LUNCUR', 5.6, '#1e3a5f', -7.8, 1.55, 11.82);

      if (typeof buatProperti === 'function') {
        // Roket di tengah pad; kaki duduk di permukaan lingkaran y=0,16.
        buatProperti('roket', THREE, g, { x: 0, y: 0.03, z: 0, tanpaLOD: modeEtalase });
      }
    },

    totemBandara(g, b, { silinder, kotak, tulisan }) {
      kotak(g, 0.72, 0.35, 0.72, 0x334155, 0, 0.175, 0);
      silinder(g, 0.20, 6.2, 0x475569, 0, 3.25, 0, 8);
      kotak(g, 4.4, 1.15, 0.22, 0x1e3a5f, 0, 5.4, 0);
      kotak(g, 4.5, 0.16, 0.26, 0xdc2626, 0, 6.02, 0);
      tulisan(g, 'TERMINAL  •  APRON', 4.1, '#1e3a5f', 0, 5.4, 0.14);
    }
  }
});

