// Karakter Pemancing Danau: Kang Ujang — pemancing dewasa spesialis
// lure/casting, duduk bersila di tikar bawah payung hijau sambil
// memegang joran (spot sudut 48° di danau_pemancingan, koja di
// sisinya). Bukan Pak Bambang/Pak Herman yang juga bertopi dan
// berkumis, bukan Kakek Maman bercaping dan sarung, dan bukan
// pemancing umpan hidup: siluet lahir dari cara Kang Ujang berburu
// ikan predator dengan umpan buatan — topi legiun berflap leher,
// kacamata polarisasi tersangkut di brim, buff leher diturunkan,
// jersey casting diagonal, tas selempang tackle berisi kotak lure,
// tang split-ring, fish grip, spool leader, sarung tangan casting
// satu sisi, celana kargo pendek, dan sandal gunung.
tambahTokoh({
  nama: 'Kang Ujang (Pemancing)',
  namaPanggilan: 'Kang Ujang',
  berkas: 'karakter/danau/pemancing_danau_kang_ujang.js',
  lokasi: 'Danau',
  aktivitasDanau: 'Memancing',
  kategoriUsia: 'Dewasa',
  mulut: 'senyum',
  rambut: 'topi',
  ransel: false,
  lambai: false,
  tinggi: 1.0,
  warna: {
    kulit: 0xc88f64,
    jaket: 0x15803d,   // jersey casting hijau, senada payung spotnya
    aksen: 0x14532d,   // panel diagonal jersey + tas tackle
    garis: 0xfacc15,   // lis jersey, lure, dan penanda tackle
    celana: 0x1e293b,  // celana kargo pendek slate
    topi: 0x166534,    // topi legiun hijau tua
    rambut: 0x251a14,
    buff: 0x0f766e,    // buff leher toska gelap
    kaca: 0x164e63,    // lensa polarisasi biru danau
    lure: 0xf97316,    // lure oranye menyala
    lurePerak: 0xcbd5e1,
    kotak: 0xe2e8f0,   // kotak lure bening keputihan
    karet: 0x27272a,   // sarung tangan + sol sandal gunung
    tali: 0x854d0e     // tali sandal + strap tackle
  },
  tambahan({ THREE, sendi, mat, bagian, kotak, bola, tabung, polos, buatSendi }) {
    // Flap leher topi legiun: kain hijau tua menjuntai di belakang
    // dan kedua sisi brim, muka tetap terbuka untuk membaca riak
    // air. Inilah pembeda dari topi ember Pak Bambang/Pak Herman.
    const flapLeherTopiKangUjang = buatSendi(sendi.kepala, 0, 0.16, -0.02);
    const flapBelakang = kotak(flapLeherTopiKangUjang, 0.58, 0.34, 0.025, mat.topi, 0, -0.12, -0.40);
    flapBelakang.rotation.x = 0.10;
    for (const s of [-1, 1]) {
      const flapSamping = kotak(flapLeherTopiKangUjang, 0.025, 0.30, 0.34, mat.topi,
        s * 0.40, -0.10, -0.16);
      flapSamping.rotation.z = -s * 0.08;
      kotak(flapLeherTopiKangUjang, 0.030, 0.035, 0.34, mat.garis,
        s * 0.405, -0.245, -0.16); // lis bawah flap
    }
    kotak(flapLeherTopiKangUjang, 0.58, 0.035, 0.030, mat.garis, 0, -0.285, -0.415);
    // Patch ikan kecil di mahkota topi depan: badan kuning, ekor
    // segitiga, mata hitam — penanda komunitas casting-nya.
    const patchIkanTopiKangUjang = buatSendi(sendi.kepala, 0, 0.34, 0.285);
    patchIkanTopiKangUjang.rotation.x = -0.18;
    bola(patchIkanTopiKangUjang, 0.055, mat.garis, 0.01, 0, 0).scale.set(1.55, 0.62, 0.28);
    const ekorPatch = kotak(patchIkanTopiKangUjang, 0.055, 0.075, 0.018, mat.lure, -0.095, 0, 0);
    ekorPatch.rotation.z = 0.65;
    bola(patchIkanTopiKangUjang, 0.010, mat.hitam, 0.055, 0.012, 0.018);

    // Kacamata polarisasi tersangkut di atas brim, bukan dipakai:
    // dua lensa biru danau berbingkai hitam + jembatan hidung,
    // siap diturunkan saat silau permukaan air mengganggu.
    const kacamataPolarisasiKangUjang = buatSendi(sendi.kepala, 0, 0.285, 0.36);
    kacamataPolarisasiKangUjang.rotation.x = -0.42;
    for (const s of [-1, 1]) {
      kotak(kacamataPolarisasiKangUjang, 0.17, 0.105, 0.022, mat.hitam, s * 0.105, 0, 0);
      kotak(kacamataPolarisasiKangUjang, 0.145, 0.082, 0.026, mat.kaca, s * 0.105, 0, 0.004);
      const tangkaiKacamata = kotak(kacamataPolarisasiKangUjang, 0.025, 0.025, 0.24,
        mat.hitam, s * 0.205, 0.035, -0.11);
      tangkaiKacamata.rotation.y = -s * 0.12;
    }
    kotak(kacamataPolarisasiKangUjang, 0.055, 0.028, 0.026, mat.hitam, 0, 0.025, 0.004);

    // Buff leher diturunkan melingkar di pangkal leher, berstrip
    // kuning: ditarik naik menutup wajah hanya saat angin danau
    // kencang atau matahari tepat di muka.
    const buffLeherKangUjang = tabung(sendi.badan, 0.205, 0.225, 0.16, mat.buff, 0, 0.68, 0.01);
    buffLeherKangUjang.scale.z = 0.78;
    const stripBuff = tabung(sendi.badan, 0.215, 0.228, 0.035, mat.garis, 0, 0.625, 0.01);
    stripBuff.scale.z = 0.78;

    // Panel diagonal jersey casting menutup ritsleting jaket
    // bawaan: bidang hijau tua menyapu dari bahu kiri ke pinggang
    // kanan berlis kuning, logo lure kecil di dada kanan.
    const panelDiagonalJerseyKangUjang = kotak(sendi.badan, 0.62, 0.20, 0.030,
      mat.aksen, 0, 0.42, 0.218);
    panelDiagonalJerseyKangUjang.rotation.z = -0.52;
    const lisDiagonalJersey = kotak(sendi.badan, 0.62, 0.035, 0.034,
      mat.garis, 0.035, 0.335, 0.222);
    lisDiagonalJersey.rotation.z = -0.52;
    const logoLureJerseyKangUjang = buatSendi(sendi.badan, -0.17, 0.58, 0.235);
    bola(logoLureJerseyKangUjang, 0.040, mat.lure, 0, 0, 0).scale.set(1.7, 0.55, 0.35);
    bola(logoLureJerseyKangUjang, 0.008, mat.putih, 0.045, 0.010, 0.016);

    // Tas selempang tackle di pinggul kiri: badan hijau tua
    // berflap, tali menyilang dada ke bahu kanan, kotak lure
    // bening menyembul dari mulut tas berisi tiga lure warna
    // berbeda — semua umpan buatan terjangkau tanpa berdiri.
    const taliSelempangTackleKangUjang = kotak(sendi.badan, 0.075, 0.78, 0.028,
      mat.tali, 0.055, 0.40, 0.245);
    taliSelempangTackleKangUjang.rotation.z = 0.62;
    kotak(sendi.badan, 0.11, 0.075, 0.040, mat.hitam, -0.10, 0.56, 0.255); // gesper penyesuai tali
    const tasTackleKangUjang = buatSendi(sendi.badan, 0.38, 0.02, 0.10);
    tasTackleKangUjang.rotation.set(0.05, -0.42, -0.06);
    kotak(tasTackleKangUjang, 0.30, 0.34, 0.17, mat.aksen, 0, -0.12, 0);
    kotak(tasTackleKangUjang, 0.32, 0.10, 0.185, mat.jaket, 0, 0.055, 0); // flap tas
    kotak(tasTackleKangUjang, 0.10, 0.055, 0.025, mat.hitam, 0, 0.005, 0.095); // kait flap
    kotak(tasTackleKangUjang, 0.30, 0.035, 0.180, mat.garis, 0, -0.275, 0); // lis bawah tas
    const kotakLureKangUjang = buatSendi(tasTackleKangUjang, 0.02, 0.16, -0.015);
    kotakLureKangUjang.rotation.z = 0.10;
    kotak(kotakLureKangUjang, 0.26, 0.16, 0.055, mat.kotak, 0, 0, 0);
    kotak(kotakLureKangUjang, 0.27, 0.030, 0.062, mat.hitam, 0, 0.085, 0); // tutup kotak lure
    for (let i = 0; i < 3; i++) {
      const lureDiKotak = bola(kotakLureKangUjang, 0.032,
        [mat.lure, mat.garis, mat.lurePerak][i], -0.075 + i * 0.075, 0.005, 0.034);
      lureDiKotak.scale.set(1.65, 0.55, 0.45);
      lureDiKotak.rotation.z = -0.35 + i * 0.30;
    }

    // Tang split-ring tergantung karabiner di sisi tas: dua rahang
    // runcing melengkung, pegas, dan gagang karet kuning — untuk
    // mengganti mata kail lure tanpa melukai jari.
    const tangSplitRingKangUjang = buatSendi(sendi.badan, 0.43, -0.02, 0.24);
    tangSplitRingKangUjang.rotation.set(0.15, -0.35, 0.35);
    bagian(tangSplitRingKangUjang, polos(new THREE.TorusGeometry(0.035, 0.009, 8, 18)),
      mat.lurePerak, 0, 0.10, 0); // karabiner
    for (const s of [-1, 1]) {
      const gagangTang = tabung(tangSplitRingKangUjang, 0.018, 0.023, 0.15,
        mat.garis, s * 0.032, -0.055, 0);
      gagangTang.rotation.z = s * 0.28;
      const rahangTang = tabung(tangSplitRingKangUjang, 0.006, 0.016, 0.11,
        mat.lurePerak, s * 0.014, 0.055, 0);
      rahangTang.rotation.z = -s * 0.16;
    }
    bola(tangSplitRingKangUjang, 0.024, mat.hitam, 0, 0.005, 0.012); // poros tang

    // Fish grip tergantung di pinggang kanan: penjepit bibir ikan
    // bergagang pistol dan tali pengaman pergelangan, agar ikan
    // predator bergigi tidak dipegang tangan kosong.
    const fishGripKangUjang = buatSendi(sendi.badan, -0.37, 0.02, 0.16);
    fishGripKangUjang.rotation.set(0.10, 0.45, -0.22);
    kotak(fishGripKangUjang, 0.055, 0.24, 0.045, mat.hitam, 0, -0.08, 0);
    kotak(fishGripKangUjang, 0.075, 0.055, 0.055, mat.lure, 0, 0.055, 0); // rahang penjepit
    kotak(fishGripKangUjang, 0.040, 0.10, 0.035, mat.hitam, 0.045, -0.13, 0); // pelatuk grip
    const taliPengamanGrip = bagian(fishGripKangUjang,
      polos(new THREE.TorusGeometry(0.055, 0.010, 8, 20)), mat.merah, 0, -0.235, 0);
    taliPengamanGrip.rotation.x = 0.35;

    // Spool leader fluorocarbon melingkar di pergelangan kiri:
    // gulungan bening keputihan berinti hitam, siap menyambung
    // leader putus di tengah sesi casting.
    const spoolLeaderKangUjang = buatSendi(sendi.lenganKiri.siku, 0, -0.285, 0);
    const gulunganLeader = tabung(spoolLeaderKangUjang, 0.105, 0.105, 0.045, mat.kotak, 0, 0, 0);
    tabung(spoolLeaderKangUjang, 0.055, 0.055, 0.055, mat.hitam, 0, 0, 0);
    kotak(spoolLeaderKangUjang, 0.035, 0.052, 0.060, mat.lure, 0.095, 0, 0); // label spool
    gulunganLeader.scale.z = 0.92;

    // Sarung tangan casting hanya tangan kanan pemegang joran:
    // punggung tangan karet hitam, jari terbuka agar tetap merasa
    // sentakan lure, strap pergelangan kuning.
    const sarungTanganCastingKangUjang = buatSendi(sendi.lenganKanan.siku, 0, -0.335, 0.012);
    bola(sarungTanganCastingKangUjang, 0.088, mat.karet, 0, -0.015, 0).scale.set(0.95, 1.05, 0.72);
    tabung(sarungTanganCastingKangUjang, 0.082, 0.082, 0.045, mat.garis, 0, 0.065, 0);
    kotak(sarungTanganCastingKangUjang, 0.11, 0.035, 0.035, mat.lure, 0, -0.055, 0.055); // bantalan telapak

    // Celana kargo pendek: manset di atas lutut dan saku kargo
    // berflap hanya paha kanan berisi cadangan snap swivel —
    // kaki bebas bersila dan tidak basah menyentuh tepi air.
    for (const kakiKang of [sendi.kakiKiri, sendi.kakiKanan]) {
      tabung(kakiKang.paha, 0.145, 0.138, 0.10, mat.celana, 0, -0.335, 0); // manset celana pendek
      tabung(kakiKang.lutut, 0.098, 0.090, 0.34, mat.kulit, 0, -0.19, 0); // betis telanjang
    }
    const sakuKargoKangUjang = kotak(sendi.kakiKanan.paha, 0.16, 0.17, 0.045,
      mat.aksen, -0.035, -0.20, 0.125);
    sakuKargoKangUjang.rotation.y = 0.18;
    kotak(sendi.kakiKanan.paha, 0.16, 0.045, 0.050, mat.jaket, -0.035, -0.105, 0.128);
    bola(sendi.kakiKanan.paha, 0.018, mat.garis, -0.035, -0.105, 0.158); // kancing saku kargo

    // Sandal gunung bertali webbing silang dan sol tebal bergerigi:
    // pijakan aman di batu tepi danau yang licin, bukan sandal
    // jepit Bu Wati dan bukan sandal kulit Kakek Maman.
    for (const kakiKang of [sendi.kakiKiri, sendi.kakiKanan]) {
      const sandalGunungKangUjang = buatSendi(kakiKang.pergelanganKaki, 0, 0, 0.035);
      kotak(sandalGunungKangUjang, 0.22, 0.055, 0.30, mat.karet, 0, -0.055, 0.01); // sol tebal
      for (let i = 0; i < 4; i++) {
        kotak(sandalGunungKangUjang, 0.20, 0.025, 0.035, mat.hitam,
          0, -0.088, -0.095 + i * 0.07); // gerigi sol
      }
      for (const s of [-1, 1]) {
        const taliSandal = kotak(sandalGunungKangUjang, 0.045, 0.025, 0.24,
          mat.tali, s * 0.025, 0.025, 0.015);
        taliSandal.rotation.y = s * 0.48;
      }
      kotak(sandalGunungKangUjang, 0.20, 0.035, 0.050, mat.tali, 0, 0.035, -0.085); // tali tumit
      kotak(sandalGunungKangUjang, 0.055, 0.040, 0.030, mat.hitam, 0.085, 0.040, 0.045); // gesper samping
    }
  }
});
