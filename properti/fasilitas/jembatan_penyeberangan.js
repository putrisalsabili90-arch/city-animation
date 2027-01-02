// Properti fasilitas: Jembatan Penyeberangan Orang (JPO) melintasi jalan raya 2 jalur
// Tinggi bebas kolong > 4.8m agar seluruh kendaraan lewat bebas & tangga L-shape sejajar trotoar.
tambahProperti('jembatanPenyeberangan', (g, opsi, { THREE, benda, kotak, tabung, flensaHS, lisHS }) => {
  const bentang = opsi.bentang || 14.8;   // bentang melintasi jalan raya 10.4m + luar kanstin trotoar
  const lebarDek = opsi.lebar || 2.3;
  const tinggiDek = opsi.tinggi || 4.95;
  const panjangTangga = 4.6;

  const baja = 0x334155;
  const aksenToska = 0x0f766e;
  const lantaiBeton = 0xd6d3d1;
  const kuningPengaman = 0xf59e0b;
  const atapJPO = 0x38bdf8;

  // 1. Delapan kolom baja penopang di sudut-sudut bordes (bebas badan
  // jalan aspal DAN mengapit mulut tangga: kolom lama di tengah bordes
  // persis menutup jalur masuk tangga dari samping).
  const setengahSpan = bentang * 0.5;
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      for (const dzK of [-0.9, 0.9]) {
        const zK = sz * setengahSpan + dzK;
        kotak(g, 0.52, 0.30, 0.52, 0x64748b, sx * (lebarDek * 0.45), 0.15, zK);
        tabung(g, 0.16, 0.18, tinggiDek, 10, baja, sx * (lebarDek * 0.45), tinggiDek * 0.5, zK);
        // Hard surface Tahap 5 dunia: flensa baut kaki kolom + collar atas
        flensaHS(g, 0.30, 0x475569, sx * (lebarDek * 0.45), 0.33, zK, { baut: 6 });
        flensaHS(g, 0.24, 0x475569, sx * (lebarDek * 0.45), tinggiDek - 0.55, zK, { baut: 4 });
      }
    }
  }

  // 2. Gelagar & dek penyeberangan atas + pagar pengaman + atap pelindung hujan
  kotak(g, lebarDek + 0.2, 0.34, bentang + 0.6, aksenToska, 0, tinggiDek - 0.17, 0);
  kotak(g, lebarDek, 0.12, bentang + 0.4, lantaiBeton, 0, tinggiDek + 0.06, 0);
  // Pagar dek hanya antar-bordes (bentang - lebar bordes): pagar lama
  // sepanjang bentang penuh menutup mulut tangga di bordes.
  const panjangPagarDek = bentang - lebarDek;
  for (const sx of [-1, 1]) {
    kotak(g, 0.10, 1.05, panjangPagarDek, baja, sx * (lebarDek * 0.48), tinggiDek + 0.62, 0);
    kotak(g, 0.12, 0.09, panjangPagarDek, kuningPengaman, sx * (lebarDek * 0.48), tinggiDek + 1.15, 0);
    // Hard surface Tahap 5: flensa girder bawah dek + strip panel railing inset
    kotak(g, 0.30, 0.09, bentang + 0.4, 0x94a3b8, sx * (lebarDek * 0.42), tinggiDek - 0.38, 0);
    kotak(g, 0.04, 0.09, bentang + 0.2, 0x94a3b8, sx * (lebarDek * 0.48 - 0.07), tinggiDek + 0.62, 0);
    const lisDek = lisHS(g, bentang + 0.3, aksenToska, sx * (lebarDek * 0.52 + 0.07), tinggiDek - 0.02, 0, { tinggi: 0.06, dalam: 0.08 });
    lisDek.rotation.y = Math.PI / 2;
  }
  for (let p = -bentang * 0.42; p <= bentang * 0.42 + 0.1; p += 2.6) {
    for (const sx of [-1, 1]) {
      tabung(g, 0.055, 0.055, 1.3, 8, baja, sx * (lebarDek * 0.46), tinggiDek + 1.75, p);
    }
  }
  kotak(g, lebarDek + 0.45, 0.10, bentang + 0.7, atapJPO, 0, tinggiDek + 2.42, 0, { opacity: 0.78 });

  // 3. Tangga L-shape turun sejajar tepi trotoar (sumbu +-X agar tidak menjulur ke bangunan / tengah jalan)
  // 22 anak tangga (kenaikan ~0.23m <= toleransiNaikLantai 0.28m) agar karakter bisa naik-turun mulus!
  // Kolisi tangga/bordes/dek didaftarkan di dunia/peta.js mengikuti geometri ini persis.
  const nAnak = 22;
  const tinggiAtasDek = tinggiDek + 0.12;
  for (const sz of [-1, 1]) {
    const zBordes = sz * setengahSpan;
    const arahX = sz > 0 ? 1 : -1;
    // Bordes atas tempat berbelok ke tangga sisi trotoar
    kotak(g, lebarDek + 0.3, 0.24, lebarDek, aksenToska, 0, tinggiDek - 0.06, zBordes);
    kotak(g, lebarDek + 0.1, 0.10, lebarDek - 0.16, lantaiBeton, 0, tinggiDek + 0.07, zBordes);
    // Pagar bordes: tepi luar (z) + tepi jauh dari tangga (x berlawanan
    // arah tangga); sisi mulut tangga dan sisi dek tetap terbuka.
    kotak(g, lebarDek + 0.3, 1.05, 0.10, baja, 0, tinggiDek + 0.62, zBordes + sz * (lebarDek * 0.5));
    kotak(g, lebarDek + 0.3, 0.09, 0.12, kuningPengaman, 0, tinggiDek + 1.15, zBordes + sz * (lebarDek * 0.5));
    kotak(g, 0.10, 1.05, lebarDek, baja, -arahX * (lebarDek * 0.55), tinggiDek + 0.62, zBordes);
    kotak(g, 0.12, 0.09, lebarDek, kuningPengaman, -arahX * (lebarDek * 0.55), tinggiDek + 1.15, zBordes);
    // Dua tiang penyangga kaki ujung tangga tepat di bawah stringer samping (tidak menembus anak tangga!)
    for (const rZ of [-lebarDek * 0.38, lebarDek * 0.38]) {
      tabung(g, 0.07, 0.08, 0.36, 8, baja, arahX * (lebarDek * 0.55 + panjangTangga - 0.12), 0.18, zBordes + rZ);
    }

    for (let k = 0; k < nAnak; k++) {
      const f = (k + 0.5) / nAnak;
      const yTop = ((nAnak - k) / nAnak) * tinggiAtasDek;
      const tx = arahX * (lebarDek * 0.55 + f * panjangTangga);
      kotak(g, panjangTangga / nAnak + 0.14, 0.20, lebarDek * 0.78, lantaiBeton, tx, yTop - 0.10, zBordes);
    }
    const kemiringan = Math.atan2(tinggiDek, panjangTangga);
    const lenRail = Math.hypot(tinggiDek, panjangTangga);
    for (const rZ of [-lebarDek * 0.38, lebarDek * 0.38]) {
      const rail = kotak(g, lenRail, 0.08, 0.08, kuningPengaman, arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 + 0.88, zBordes + rZ);
      rail.rotation.z = -arahX * kemiringan;
      // Hard surface Tahap 5: stringer baja bawah anak tangga
      const stringer = kotak(g, lenRail, 0.22, 0.07, baja, arahX * (lebarDek * 0.55 + panjangTangga * 0.5), tinggiDek * 0.5 - 0.22, zBordes + rZ);
      stringer.rotation.z = -arahX * kemiringan;
    }
  }

  // 4. Lampu JPO otonom menyala malam/sore/hujan: panel LED emissive HDR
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
