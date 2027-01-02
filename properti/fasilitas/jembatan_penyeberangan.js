// Properti fasilitas: Jembatan Penyeberangan Orang (JPO) melintasi jalan raya 2 jalur
// Identifikasi (queue anti-templating #24): pejalan kaki naik tangga L di
// trotoar, berbelok di bordes, menyeberang dek di atas lalu lintas, turun
// di sisi seberang. Siluet lahir dari kerja menyeberang aman itu — rangka
// truss baja di luar pagar menahan bentang, pagar jeruji terbuka agar
// penyeberang melihat kendaraan (dan terlihat), ubin pemandu tunanetra +
// nosing kuning tiap anak tangga, jalur dorong sepeda di tangga, pegangan
// ganda dewasa/anak, papan tinggi bebas menghadap pengemudi, reflektor
// kolom sisi jalan, atap polikarbonat pelana ber talang + pipa air hujan.
// Tinggi bebas kolong > 4.8m agar seluruh kendaraan lewat bebas.
// Geometri tangga/bordes/dek/pagar TIDAK berubah: kolisi di dunia/peta.js
// mengikuti ukuran ini persis, JPO tetap bisa dinaiki & diseberangi.
tambahProperti('jembatanPenyeberangan', (g, opsi, { THREE, benda, kotak, tabung, kanvas }) => {
  const bentang = opsi.bentang || 14.8;   // bentang melintasi jalan raya 10.4m + luar kanstin trotoar
  const lebarDek = opsi.lebar || 2.3;
  const tinggiDek = opsi.tinggi || 4.95;
  const panjangTangga = 4.6;

  const baja = 0x334155;
  const aksenToska = 0x0f766e;
  const lantaiBeton = 0xd6d3d1;
  const kuningPengaman = 0xf59e0b;
  const atapJPO = 0x38bdf8;
  const setengahSpan = bentang * 0.5;
  const tinggiAtasDek = tinggiDek + 0.12;

  // 1. Delapan kolom baja penopang di sudut-sudut bordes (bebas badan
  // jalan aspal DAN mengapit mulut tangga: kolom lama di tengah bordes
  // persis menutup jalur masuk tangga dari samping). Kaki kolom khas JPO:
  // umpak beton, pelat dasar baja berangkur 4 baut, gusset pengaku dua
  // arah, kerah sambungan di bawah bordes, reflektor amber menghadap
  // jalan agar pengemudi membaca posisi kolom malam hari.
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      for (const dzK of [-0.9, 0.9]) {
        const zK = sz * setengahSpan + dzK;
        const xK = sx * (lebarDek * 0.45);
        kotak(g, 0.52, 0.30, 0.52, 0x64748b, xK, 0.15, zK); // umpak beton
        const sepatuKolomJpo = kotak(g, 0.44, 0.05, 0.44, 0x475569, xK, 0.325, zK);
        sepatuKolomJpo.castShadow = false;
        for (const bx of [-0.16, 0.16]) for (const bz of [-0.16, 0.16]) {
          const angkurKolomJpo = tabung(g, 0.022, 0.022, 0.07, 6, 0xcfd6dc, xK + bx, 0.38, zK + bz);
          angkurKolomJpo.castShadow = false;
        }
        for (const arahGusset of [0, Math.PI / 2]) {
          const gussetKolomJpo = kotak(g, 0.30, 0.34, 0.035, baja, xK, 0.52, zK);
          gussetKolomJpo.rotation.y = arahGusset;
          gussetKolomJpo.castShadow = false;
        }
        tabung(g, 0.16, 0.18, tinggiDek, 10, baja, xK, tinggiDek * 0.5, zK);
        const kerahKolomJpo = tabung(g, 0.20, 0.20, 0.14, 10, aksenToska, xK, tinggiDek - 0.55, zK);
        kerahKolomJpo.castShadow = false;
        // Reflektor hanya di kolom terdekat badan jalan, menghadap lalu lintas
        if (dzK * sz < 0) {
          const reflektorKolomJpo = kotak(g, 0.16, 0.22, 0.03, 0xfbbf24, xK, 1.25, zK - sz * 0.185);
          reflektorKolomJpo.castShadow = false;
        }
      }
    }
  }

  // 2. Gelagar & dek penyeberangan. Pagar dek jeruji terbuka (bukan pelat
  // solid lama): kick plate bawah menahan kaki/sepeda, jeruji vertikal,
  // rel tengah, handrail kuning atas. Pagar hanya antar-bordes agar
  // mulut tangga tetap terbuka. Di luar pagar, rangka truss Warren
  // diagonal menahan bentang dan terbaca dari jalan.
  kotak(g, lebarDek + 0.2, 0.34, bentang + 0.6, aksenToska, 0, tinggiDek - 0.17, 0);
  kotak(g, lebarDek, 0.12, bentang + 0.4, lantaiBeton, 0, tinggiDek + 0.06, 0);
  const panjangPagarDek = bentang - lebarDek;
  for (const sx of [-1, 1]) {
    const xPagar = sx * (lebarDek * 0.48);
    kotak(g, 0.06, 0.22, panjangPagarDek, baja, xPagar, tinggiAtasDek + 0.11, 0); // kick plate
    kotak(g, 0.05, 0.06, panjangPagarDek, baja, xPagar, tinggiAtasDek + 0.58, 0); // rel tengah
    kotak(g, 0.12, 0.09, panjangPagarDek, kuningPengaman, xPagar, tinggiDek + 1.15, 0); // handrail
    const nJeruji = Math.floor(panjangPagarDek / 0.55);
    for (let k = 0; k <= nJeruji; k++) {
      const jerujiPagarDekJpo = kotak(g, 0.045, 0.86, 0.045, baja,
        xPagar, tinggiAtasDek + 0.65, -panjangPagarDek / 2 + (k / nJeruji) * panjangPagarDek);
      jerujiPagarDekJpo.castShadow = false;
    }
    // Flensa bawah gelagar (sayap I-beam) sepanjang bentang
    kotak(g, 0.30, 0.09, bentang + 0.4, 0x94a3b8, sx * (lebarDek * 0.42), tinggiDek - 0.38, 0);
    // Truss Warren di luar pagar: batang atas sejajar handrail, diagonal
    // zig-zag turun ke gelagar; tidak masuk ruang jalan penyeberang.
    const xTruss = sx * (lebarDek * 0.52 + 0.10);
    kotak(g, 0.07, 0.07, panjangPagarDek, aksenToska, xTruss, tinggiDek + 1.18, 0);
    const nPanelTruss = 8;
    const lebarPanel = panjangPagarDek / nPanelTruss;
    const tinggiTruss = 1.18;
    const lenDiagonal = Math.hypot(lebarPanel, tinggiTruss);
    for (let k = 0; k < nPanelTruss; k++) {
      const rangkaTrussJpo = kotak(g, 0.055, lenDiagonal, 0.055, aksenToska,
        xTruss, tinggiDek + tinggiTruss / 2, -panjangPagarDek / 2 + (k + 0.5) * lebarPanel);
      rangkaTrussJpo.rotation.x = (k % 2 === 0 ? 1 : -1) * Math.atan2(lebarPanel, tinggiTruss);
      rangkaTrussJpo.castShadow = false;
    }
  }
  // Ubin pemandu tunanetra: strip kuning beralur memanjang dek + blok
  // peringatan di kedua bordes sebelum mulut tangga.
  const ubinPemanduJpo = kotak(g, 0.30, 0.015, bentang - 0.4, kuningPengaman, 0, tinggiAtasDek + 0.008, 0);
  ubinPemanduJpo.castShadow = false;
  for (let zA = -bentang / 2 + 0.6; zA <= bentang / 2 - 0.6; zA += 0.45) {
    const alurPemanduJpo = kotak(g, 0.30, 0.008, 0.07, 0xb45309, 0, tinggiAtasDek + 0.018, zA);
    alurPemanduJpo.castShadow = false;
  }
  // Sambungan ekspansi gelap di pertemuan dek-bordes (dek memuai di sini)
  for (const sz of [-1, 1]) {
    const sambunganEkspansiJpo = kotak(g, lebarDek, 0.02, 0.09, 0x1f2937,
      0, tinggiAtasDek + 0.006, sz * (setengahSpan - lebarDek * 0.5));
    sambunganEkspansiJpo.castShadow = false;
  }
  // Papan tinggi bebas di fascia gelagar menghadap pengemudi dua arah:
  // kendaraan tinggi membaca batas kolong sebelum masuk di bawah JPO.
  for (const sx of [-1, 1]) {
    kotak(g, 0.05, 0.62, 3.4, 0x14532d, sx * (lebarDek * 0.5 + 0.13), tinggiDek - 0.17, 0);
    const papanTinggiBebasJpo = kanvas(g, 3.3, 0.56, '#14532d', (ctx, w, h) => {
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText('JPO  •  TINGGI BEBAS 4,8 m', w / 2, h / 2 + 16);
    }, sx * (lebarDek * 0.5 + 0.16), tinggiDek - 0.17, 0, [640, 112]);
    papanTinggiBebasJpo.rotation.y = sx * Math.PI / 2;
    papanTinggiBebasJpo.castShadow = false;
  }

  // 3. Atap polikarbonat pelana landai di atas tiang pagar: air hujan
  // turun ke talang tepi, dibuang pipa air hujan menempel kolom bordes
  // (bukan menetes ke penyeberang / kendaraan di bawah).
  for (let p = -bentang * 0.42; p <= bentang * 0.42 + 0.1; p += 2.6) {
    for (const sx of [-1, 1]) {
      tabung(g, 0.055, 0.055, 1.38, 8, baja, sx * (lebarDek * 0.46), tinggiDek + 1.79, p);
    }
  }
  const setengahAtap = (lebarDek + 0.45) / 2;
  const naikAtap = 0.28;
  const lenPanelAtap = Math.hypot(setengahAtap, naikAtap);
  for (const sx of [-1, 1]) {
    const atapPelanaJpo = kotak(g, lenPanelAtap, 0.07, bentang + 0.7, atapJPO,
      sx * setengahAtap / 2, tinggiDek + 2.42 + naikAtap / 2, 0, { opacity: 0.78 });
    atapPelanaJpo.rotation.z = -sx * Math.atan2(naikAtap, setengahAtap);
    const talangAtapJpo = kotak(g, 0.12, 0.10, bentang + 0.7, aksenToska,
      sx * (setengahAtap + 0.03), tinggiDek + 2.38, 0);
    talangAtapJpo.castShadow = false;
  }
  kotak(g, 0.16, 0.09, bentang + 0.7, aksenToska, 0, tinggiDek + 2.42 + naikAtap + 0.02, 0); // bubungan
  for (const sz of [-1, 1]) {
    const pipaAirHujanJpo = tabung(g, 0.045, 0.045, tinggiDek + 2.3, 8, 0x64748b,
      (lebarDek * 0.45) + 0.24, (tinggiDek + 2.3) / 2, sz * setengahSpan + sz * 0.9);
    pipaAirHujanJpo.castShadow = false;
  }

  // 4. Tangga L-shape turun sejajar tepi trotoar (sumbu +-X agar tidak menjulur ke bangunan / tengah jalan)
  // 22 anak tangga (kenaikan ~0.23m <= toleransiNaikLantai 0.28m) agar karakter bisa naik-turun mulus!
  // Kolisi tangga/bordes/dek didaftarkan di dunia/peta.js mengikuti geometri ini persis.
  const nAnak = 22;
  for (const sz of [-1, 1]) {
    const zBordes = sz * setengahSpan;
    const arahX = sz > 0 ? 1 : -1;
    // Bordes atas tempat berbelok ke tangga sisi trotoar
    kotak(g, lebarDek + 0.3, 0.24, lebarDek, aksenToska, 0, tinggiDek - 0.06, zBordes);
    kotak(g, lebarDek + 0.1, 0.10, lebarDek - 0.16, lantaiBeton, 0, tinggiDek + 0.07, zBordes);
    const blokPeringatanJpo = kotak(g, 0.42, 0.015, 0.42, kuningPengaman, 0, tinggiAtasDek + 0.008, zBordes);
    blokPeringatanJpo.castShadow = false;
    // Pagar bordes jeruji terbuka: tepi luar (z) + tepi jauh dari tangga
    // (x berlawanan arah tangga); sisi mulut tangga dan sisi dek terbuka.
    kotak(g, lebarDek + 0.3, 0.22, 0.06, baja, 0, tinggiAtasDek + 0.11, zBordes + sz * (lebarDek * 0.5));
    kotak(g, lebarDek + 0.3, 0.09, 0.12, kuningPengaman, 0, tinggiDek + 1.15, zBordes + sz * (lebarDek * 0.5));
    kotak(g, 0.06, 0.22, lebarDek, baja, -arahX * (lebarDek * 0.55), tinggiAtasDek + 0.11, zBordes);
    kotak(g, 0.12, 0.09, lebarDek, kuningPengaman, -arahX * (lebarDek * 0.55), tinggiDek + 1.15, zBordes);
    for (let k = 0; k <= 4; k++) {
      const jerujiBordesJpo = kotak(g, 0.045, 0.86, 0.045, baja,
        -lebarDek * 0.55 + k * (lebarDek * 1.1 / 4), tinggiAtasDek + 0.65, zBordes + sz * (lebarDek * 0.5));
      jerujiBordesJpo.castShadow = false;
      const jerujiBordesSisiJpo = kotak(g, 0.045, 0.86, 0.045, baja,
        -arahX * (lebarDek * 0.55), tinggiAtasDek + 0.65, zBordes - lebarDek * 0.5 + k * (lebarDek / 4));
      jerujiBordesSisiJpo.castShadow = false;
    }
    // Dua tiang penyangga kaki ujung tangga tepat di bawah stringer samping (tidak menembus anak tangga!)
    for (const rZ of [-lebarDek * 0.38, lebarDek * 0.38]) {
      tabung(g, 0.07, 0.08, 0.36, 8, baja, arahX * (lebarDek * 0.55 + panjangTangga - 0.12), 0.18, zBordes + rZ);
    }

    for (let k = 0; k < nAnak; k++) {
      const f = (k + 0.5) / nAnak;
      const yTop = ((nAnak - k) / nAnak) * tinggiAtasDek;
      const tx = arahX * (lebarDek * 0.55 + f * panjangTangga);
      kotak(g, panjangTangga / nAnak + 0.14, 0.20, lebarDek * 0.78, lantaiBeton, tx, yTop - 0.10, zBordes);
      // Nosing kuning di bibir tiap anak tangga: tepi langkah terbaca
      // saat turun, terutama malam / untuk lansia.
      const nosingTanggaJpo = kotak(g, 0.07, 0.025, lebarDek * 0.78, kuningPengaman,
        tx + arahX * (panjangTangga / nAnak / 2 + 0.03), yTop + 0.004, zBordes);
      nosingTanggaJpo.castShadow = false;
    }
    const kemiringan = Math.atan2(tinggiDek, panjangTangga);
    const lenRail = Math.hypot(tinggiDek, panjangTangga);
    for (const rZ of [-lebarDek * 0.38, lebarDek * 0.38]) {
      const rail = kotak(g, lenRail, 0.08, 0.08, kuningPengaman, arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 + 0.88, zBordes + rZ);
      rail.rotation.z = -arahX * kemiringan;
      // Pegangan kedua setinggi anak di bawah handrail dewasa
      const peganganAnakJpo = kotak(g, lenRail, 0.055, 0.055, baja, arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 + 0.45, zBordes + rZ);
      peganganAnakJpo.rotation.z = -arahX * kemiringan;
      peganganAnakJpo.castShadow = false;
      // Stringer baja bawah anak tangga
      const stringer = kotak(g, lenRail, 0.22, 0.07, baja, arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 - 0.22, zBordes + rZ);
      stringer.rotation.z = -arahX * kemiringan;
      // Baluster vertikal dari stringer ke handrail mengikuti kemiringan
      for (let k = 0; k <= 6; k++) {
        const fB = k / 6;
        const balusterTanggaJpo = kotak(g, 0.04, 0.95, 0.04, baja,
          arahX * (lebarDek * 0.55 + fB * panjangTangga),
          (1 - fB) * tinggiAtasDek + 0.42, zBordes + rZ);
        balusterTanggaJpo.castShadow = false;
      }
    }
    // Jalur dorong sepeda: kanal U miring di sisi tangga agar sepeda
    // dituntun naik tanpa diangkat; menempel di atas anak tangga.
    const jalurSepedaTanggaJpo = kotak(g, lenRail, 0.035, 0.20, 0x94a3b8,
      arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 + 0.10, zBordes + lebarDek * 0.26);
    jalurSepedaTanggaJpo.rotation.z = -arahX * kemiringan;
    jalurSepedaTanggaJpo.castShadow = false;
    for (const sisiKanal of [-0.10, 0.10]) {
      const bibirKanalSepedaJpo = kotak(g, lenRail, 0.07, 0.03, 0x64748b,
        arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 + 0.13,
        zBordes + lebarDek * 0.26 + sisiKanal);
      bibirKanalSepedaJpo.rotation.z = -arahX * kemiringan;
      bibirKanalSepedaJpo.castShadow = false;
    }
  }

  // 5. Lampu JPO otonom menyala malam/sore/hujan: panel LED emissive HDR
  // di bawah atap sepanjang dek + di atas bordes kedua ujung, berkas
  // volumetrik ke bawah, pendar lembut di lantai dek, dan PointLight
  // pool via daftarkanLampuOtonom (panelMaterial di-HDR-kan lighting.js
  // emissiveIntensity 2,8 malam -> halo bloom terbaca dari spawn).
  const matLedJpo = new THREE.MeshLambertMaterial({ color: 0xfff5d4, emissive: 0x262d38 });
  const berkasJpo = [], pendarJpo = [], posisiLampuJpo = [];
  const titikLampuJpo = [-5.4, -1.8, 1.8, 5.4, -setengahSpan, setengahSpan];
  for (const lz of titikLampuJpo) {
    kotak(g, 0.44, 0.09, 1.24, baja, 0, tinggiDek + 2.30, lz); // rumah lampu
    const panel = benda(g, new THREE.BoxGeometry(0.30, 0.04, 1.10), matLedJpo, 0, tinggiDek + 2.24, lz);
    panel.castShadow = false;
    posisiLampuJpo.push({ x: 0, y: tinggiDek + 1.85, z: lz });
    if (typeof buatBerkasVolumetrik === 'function')
      berkasJpo.push(buatBerkasVolumetrik(THREE, g, { x: 0, y: tinggiDek + 2.20, z: lz,
        radiusDekat: 0.16, radiusJauh: 1.05, panjang: 2.05, warna: 0xffe4ad,
        opacity: 0.13, kemiringan: Math.PI / 2 }));
    if (typeof buatPendarTanahOtonom === 'function')
      pendarJpo.push(buatPendarTanahOtonom(THREE, g, { x: 0, y: tinggiDek + 0.14, z: lz,
        lebar: 2.0, panjang: 3.4, warna: 0xffd98e, opacity: 0.22 }));
  }
  if (typeof daftarkanLampuOtonom === 'function')
    daftarkanLampuOtonom({ tipe: 'jembatan', grup: g, posisiLokal: posisiLampuJpo,
      panelMaterial: [matLedJpo], berkas: berkasJpo, pendar: pendarJpo,
      warnaNyala: 0xffe4a3, warnaSore: 0xffcb74, warnaMati: 0x262d38,
      warnaCahaya: 0xffdca3, jarak: 15, intensitasMalam: 1.6, intensitasSore: 0.75 });
}, { tipe: 'fasilitas' });
