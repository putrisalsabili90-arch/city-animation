// Properti fasilitas: Trotoar pejalan kaki tepi jalan.
// Identifikasi queue: ruang aman orang berjalan di samping kendaraan —
// zona bebas tidak boleh terhalang perabot, tunanetra mengikuti jalur
// pemandu dan berhenti di blok peringatan, kursi roda turun lewat ramp
// landai, air hujan mengalir ke talang/inlet bukan menggenang di ramp,
// bollard menahan kendaraan naik trotoar tetapi bisa dilepas petugas,
// dan utilitas bawah tanah diakses dari zona perabot tanpa membongkar
// jalur jalan. Sisi -X adalah badan jalan, sisi +X bangunan/taman.
tambahProperti('trotoarJalan', (g, opsi, { kotak, tabung, bola }) => {
  const panjang = Math.max(3.2, opsi.panjang || 6.0);
  const lebar = Math.max(1.5, opsi.lebar || 2.0);
  const setengahP = panjang / 2;
  const setengahL = lebar / 2;
  const beton = 0xd6d3cd;
  const betonGelap = 0xb9b3a8;
  const kanstin = 0x64748b;
  const kanstinAtas = 0x94a3b8;
  const aspalTalang = 0x334155;
  const kuningPemandu = 0xfacc15;
  const baja = 0x334155;
  const bajaTerang = 0x9fb0bf;

  const detail = (o, jarak = 150) => {
    if (o) { o.userData.jarakLOD = jarak; o.castShadow = false; }
    return o;
  };

  // Badan trotoar terangkat dari jalan; permukaan jalan kaki rata di
  // y=0,215 agar ramp, ubin pemandu, dan tutup utilitas satu bidang.
  kotak(g, lebar, 0.19, panjang, betonGelap, 0, 0.095, 0);
  kotak(g, lebar - 0.16, 0.035, panjang - 0.04, beton, 0.04, 0.198, 0);

  // Zona perabot/utilitas di tepi jalan: paving berpori lebih gelap,
  // terpisah tegas dari zona bebas pejalan kaki di sisi bangunan.
  const zonaPerabotTrotoar = kotak(g, 0.48, 0.018, panjang - 0.18, 0xa8a29a,
    -setengahL + 0.40, 0.218, 0);
  detail(zonaPerabotTrotoar, 180);
  const segmen = Math.max(4, Math.round(panjang));
  const panjangSegmen = panjang / segmen;
  for (let i = 0; i < segmen; i++) {
    const pz = -setengahP + panjangSegmen * (i + 0.5);
    // Celah resapan antar-paving zona perabot.
    detail(kotak(g, 0.42, 0.008, 0.035, 0x78716c,
      -setengahL + 0.40, 0.23, pz - panjangSegmen / 2), 130);
  }

  // Sambungan muai melintang + nat memanjang bidang jalan kaki, supaya
  // retak panas mengikuti garis yang direncanakan, bukan acak.
  for (let i = 1; i < segmen; i++) {
    const pz = -setengahP + i * panjangSegmen;
    detail(kotak(g, lebar - 0.72, 0.009, 0.028, 0x8f8a80,
      0.30, 0.219, pz), 150);
  }
  for (const px of [-0.08, 0.62]) {
    detail(kotak(g, 0.024, 0.008, panjang - 0.24, 0xa39d92,
      px, 0.219, 0), 150);
  }

  // Kanstin pracetak bersegmen di muka jalan: tiap potong terpisah celah
  // gelap, bibir atas miring menahan ban tanpa sudut tajam, dan reflektor
  // amber menghadap pengemudi.
  for (let i = 0; i < segmen; i++) {
    const pz = -setengahP + panjangSegmen * (i + 0.5);
    const potongKanstinTrotoar = kotak(g, 0.18, 0.25, panjangSegmen - 0.035,
      kanstin, -setengahL + 0.09, 0.125, pz);
    potongKanstinTrotoar.castShadow = false;
    const bibirKanstinTrotoar = kotak(g, 0.10, 0.035, panjangSegmen - 0.05,
      kanstinAtas, -setengahL + 0.035, 0.255, pz);
    bibirKanstinTrotoar.rotation.z = 0.42;
    detail(bibirKanstinTrotoar, 160);
    detail(kotak(g, 0.018, 0.055, 0.16, 0xf59e0b,
      -setengahL - 0.006, 0.16, pz), 170);
  }

  // Talang aspal di kaki kanstin + garis larangan parkir kuning putus.
  const talangJalanTrotoar = kotak(g, 0.30, 0.035, panjang, aspalTalang,
    -setengahL - 0.15, 0.018, 0);
  talangJalanTrotoar.castShadow = false;
  for (let i = 0; i < segmen; i++) {
    const pz = -setengahP + panjangSegmen * (i + 0.5);
    detail(kotak(g, 0.07, 0.012, panjangSegmen * 0.52, kuningPemandu,
      -setengahL - 0.24, 0.042, pz), 160);
  }

  // Inlet drainase menembus kanstin: mulut gelap berambang baja di muka
  // jalan dan jeruji talang di depannya, air masuk sebelum genangan
  // mencapai ramp penyeberangan.
  const zInlet = Math.min(1.05, setengahP - 1.25);
  detail(kotak(g, 0.025, 0.13, 0.62, 0x111827,
    -setengahL - 0.012, 0.085, zInlet), 170);
  detail(kotak(g, 0.05, 0.045, 0.72, bajaTerang,
    -setengahL - 0.01, 0.17, zInlet), 170);
  for (let i = 0; i < 5; i++) {
    detail(kotak(g, 0.24, 0.018, 0.045, baja,
      -setengahL - 0.15, 0.045, zInlet - 0.24 + i * 0.12), 150);
  }

  // Jalur pemandu tunanetra: alur memanjang asli yang terasa di tongkat
  // dan telapak kaki, bukan sekadar strip kuning rata.
  const xPemandu = 0.28;
  const panjangPemandu = panjang - 1.55;
  detail(kotak(g, 0.32, 0.014, panjangPemandu, kuningPemandu,
    xPemandu, 0.222, -0.38), 190);
  for (const dx of [-0.105, -0.035, 0.035, 0.105]) {
    const alurPemanduTrotoar = kotak(g, 0.035, 0.022, panjangPemandu - 0.06,
      0xeab308, xPemandu + dx, 0.235, -0.38);
    detail(alurPemanduTrotoar, 170);
  }

  // Blok peringatan berkubah di ujung utara dan di kepala ramp selatan:
  // pola kubah terpotong memberi sinyal berhenti/berbelok.
  const blokPeringatanTrotoar = (pz) => {
    detail(kotak(g, 0.44, 0.016, 0.46, kuningPemandu, xPemandu, 0.224, pz), 180);
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 4; iz++) {
        const kubah = tabung(g, 0.020, 0.030, 0.024, 10, 0xeab308,
          xPemandu - 0.135 + ix * 0.09, 0.242, pz - 0.135 + iz * 0.09);
        detail(kubah, 140);
      }
    }
  };
  blokPeringatanTrotoar(-setengahP + 0.34);
  blokPeringatanTrotoar(setengahP - 1.12);

  // Ramp kursi roda/kereta bayi di ujung selatan: bidang miring landai,
  // sayap flare di kedua sisi, alur anti-slip melintang, dan saluran
  // drainase berjeruji di kaki ramp agar air tidak menggenang di sana.
  const lebarRamp = Math.min(1.08, lebar - 0.55);
  const rampKursiRodaTrotoar = kotak(g, lebarRamp, 0.055, 0.98, beton,
    0.28, 0.095, setengahP - 0.42);
  rampKursiRodaTrotoar.rotation.x = 0.215;
  rampKursiRodaTrotoar.castShadow = false;
  for (const sx of [-1, 1]) {
    const sayapRampTrotoar = kotak(g, 0.20, 0.045, 0.92, betonGelap,
      0.28 + sx * (lebarRamp / 2 + 0.07), 0.075, setengahP - 0.42);
    sayapRampTrotoar.rotation.x = 0.215;
    sayapRampTrotoar.rotation.z = sx * 0.18;
    detail(sayapRampTrotoar, 170);
  }
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const alur = kotak(g, 0.94, 0.014, 0.035, 0x8f8a80,
      0.28, 0.195 - t * 0.17, setengahP - 0.78 + t * 0.68);
    alur.rotation.x = 0.215;
    detail(alur, 150);
  }
  detail(kotak(g, lebarRamp + 0.08, 0.025, 0.16, aspalTalang,
    0.28, 0.025, setengahP + 0.08), 170);
  for (let i = 0; i < 7; i++) {
    detail(kotak(g, 0.055, 0.018, 0.13, baja,
      -0.18 + i * 0.155, 0.045, setengahP + 0.08), 150);
  }

  // Bollard pelindung lepas-pasang di zona perabot: soket tanam berpenutup,
  // badan berkubah, pita reflektif setinggi lampu kendaraan, dan mata
  // angkat + gembok agar petugas bisa melepasnya untuk akses darurat.
  for (const pz of [-setengahP + 0.72, setengahP - 1.55]) {
    const xBollard = -setengahL + 0.40;
    const soketBollardTrotoar = tabung(g, 0.115, 0.13, 0.055, 18, baja,
      xBollard, 0.245, pz);
    detail(soketBollardTrotoar, 170);
    tabung(g, 0.062, 0.072, 0.72, 16, baja, xBollard, 0.62, pz);
    const kubahBollardTrotoar = bola(g, 0.064, 16, 10, baja,
      xBollard, 0.985, pz);
    kubahBollardTrotoar.scale.y = 0.58;
    detail(kubahBollardTrotoar, 170);
    detail(tabung(g, 0.068, 0.068, 0.11, 16, 0xf8fafc,
      xBollard, 0.82, pz), 180);
    detail(tabung(g, 0.070, 0.070, 0.045, 16, 0xdc2626,
      xBollard, 0.735, pz), 180);
    const mataAngkatBollard = kotak(g, 0.025, 0.09, 0.055, bajaTerang,
      xBollard + 0.075, 0.48, pz);
    detail(mataAngkatBollard, 130);
    detail(kotak(g, 0.055, 0.07, 0.025, 0xf59e0b,
      xBollard + 0.085, 0.39, pz), 130);
  }

  // Tutup utilitas dua daun di zona perabot: bingkai baja, engsel silinder,
  // lubang angkat, dan pola anti-slip; rata dengan paving agar roda
  // kursi dan tongkat tidak tersangkut.
  const xUtilitas = -setengahL + 0.40;
  const tutupUtilitasTrotoar = kotak(g, 0.46, 0.025, 0.72, baja,
    xUtilitas, 0.228, 0);
  detail(tutupUtilitasTrotoar, 180);
  for (const sz of [-1, 1]) {
    detail(kotak(g, 0.38, 0.018, 0.30, 0x475569,
      xUtilitas, 0.246, sz * 0.175), 170);
    detail(tabung(g, 0.035, 0.035, 0.018, 12, 0x111827,
      xUtilitas, 0.258, sz * 0.175), 140);
    for (let i = 0; i < 3; i++) {
      detail(kotak(g, 0.30, 0.008, 0.025, bajaTerang,
        xUtilitas, 0.258, sz * 0.175 - 0.09 + i * 0.09), 140);
    }
  }
  for (const pz of [-0.28, 0, 0.28]) {
    const engsel = tabung(g, 0.028, 0.028, 0.13, 10, bajaTerang,
      xUtilitas - 0.235, 0.245, pz);
    engsel.rotation.x = Math.PI / 2;
    detail(engsel, 140);
  }
}, { tipe: 'fasilitas' });
