// Queue kendaraan Mobil Polisi SELESAI-UNIK (anti-templating): kendaraan
// patroli penangkapan — mengejar/menghentikan kendaraan, mengangkut tahanan
// di kabin belakang berjeruji, berkomunikasi via radio/MDT, dan memberi
// peringatan arah ke lalu lintas di belakang. Siluet lahir dari tugas itu:
// push bumper tubular + speaker PA, spotlight pilar A sisi supir, sekat
// jeruji tahanan berjendela geser, konsol MDT, nomor unit di atap untuk
// identifikasi udara, panah arah amber di buritan, loker peralatan hanya
// quarter kiri, velg baja pursuit. Helper seragam kendaraan tidak dipakai.

tambahProperti('mobilPolisi', (g, opsi, { THREE, kotak, tabung, cincin, kanvas }) => {
  const putih = opsi.warna || 0xf8fafc;
  const biruPolisi = 0x1e3a8a;
  const hitam = 0x161b22;
  const abu = 0x2b3340;
  const perak = 0xd8dee4;
  const kacaOpt = { opacity: 0.34, depthWrite: false, side: THREE.DoubleSide };

  const bodi = new THREE.Group();
  g.add(bodi);
  if (g.rotation) g.rotation.order = 'YXZ';

  // 1. Sasis lebar & lega, bumper depan dengan bull-bar pengaman, bumper belakang, & bagasi
  kotak(bodi, 2.22, 0.16, 4.96, hitam, 0, 0.36, 0);
  kotak(bodi, 2.28, 0.28, 0.32, hitam, 0, 0.44, 2.42);
  // Push bumper tubular pendorongPatroliPolisi: rangka pipa untuk mendorong
  // kendaraan mogok/menghentikan pelarian, bukan pelat bull-bar generik.
  // Dua tiang tegak + dua palang mendatar membingkai tulisan POLISI 110,
  // ditopang lengan miring ke sasis.
  const pendorongPatroliPolisi = new THREE.Group();
  bodi.add(pendorongPatroliPolisi);
  for (const sx of [-0.52, 0.52]) {
    tabung(pendorongPatroliPolisi, 0.045, 0.045, 0.62, 10, hitam, sx, 0.72, 2.64);
    const lengan = tabung(pendorongPatroliPolisi, 0.035, 0.035, 0.34, 8, hitam, sx, 0.46, 2.52);
    if (lengan.rotation) lengan.rotation.x = 0.9;
    kotak(pendorongPatroliPolisi, 0.16, 0.10, 0.05, abu, sx, 0.72, 2.69); // bantalan karet dorong
  }
  for (const py of [0.50, 0.94]) {
    tabung(pendorongPatroliPolisi, 0.04, 0.04, 1.12, 10, hitam, 0, py, 2.64).rotation.z = Math.PI / 2;
  }
  kotak(bodi, 2.28, 0.28, 0.30, hitam, 0, 0.44, -2.42);

  // 2. Kap mesin depan & panel pintu biru-putih khas patroli POLISI 110
  kotak(bodi, 2.20, 0.62, 1.40, putih, 0, 0.78, 1.76);
  kotak(bodi, 2.20, 0.56, 1.04, biruPolisi, 0, 0.78, -1.96);
  kotak(bodi, 2.18, 0.18, 4.78, biruPolisi, 0, 0.54, 0);
  kanvas(bodi, 1.32, 0.34, '#1e3a8a', (ctx, cw, ch) => {
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLISI 110', cw / 2, ch / 2);
  }, 0, 0.88, 2.48, [240, 64]);
  // Speaker PA speakerPaPolisi di gril bawah: corong pengeras suara untuk
  // memerintahkan pengendara menepi, berpusat di antara palang push bumper.
  const speakerPaPolisi = new THREE.Group();
  speakerPaPolisi.position.set(0, 0.60, 2.50);
  bodi.add(speakerPaPolisi);
  tabung(speakerPaPolisi, 0.16, 0.09, 0.10, 14, abu, 0, 0, 0).rotation.x = Math.PI / 2;
  tabung(speakerPaPolisi, 0.10, 0.10, 0.03, 14, hitam, 0, 0, 0.05).rotation.x = Math.PI / 2;
  // Plat nomor dinas platPolisi depan & belakang
  const platPolisi = (z, putar) => {
    const p = kanvas(bodi, 0.52, 0.13, '#11161c', (ctx, cw, ch) => {
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B 110 POL', cw / 2, ch / 2);
    }, 0, 0.40, z, [160, 40]);
    if (putar && p.rotation) p.rotation.y = Math.PI;
    return p;
  };
  platPolisi(2.60, false);
  platPolisi(-2.59, true);

  const lampuDepan = [];
  for (const sx of [-0.84, 0.84]) {
    lampuDepan.push(kotak(bodi, 0.34, 0.18, 0.06, 0xfef08a, sx, 0.80, 2.47, { emissive: 0x3b4858 }));
  }
  const lampuRem = [];
  for (const sx of [-0.84, 0.84]) {
    lampuRem.push(kotak(bodi, 0.34, 0.18, 0.06, 0xef4444, sx, 0.86, -2.51, { emissive: 0xb91c1c }));
  }

  // 3. Kabin tinggi & lega (atap di y = 2.34 sehingga kepala & topi polisi/penjahat aman di dalam tanpa tembus!)
  kotak(bodi, 2.16, 0.14, 2.62, putih, 0, 2.34, -0.20); // atap kabin tinggi anti-tembus kepala
  for (const sx of [-1.02, 1.02]) {
    const pilD = kotak(bodi, 0.11, 1.32, 0.11, hitam, sx, 1.66, 0.98);
    if (pilD.rotation) pilD.rotation.x = -0.22;
    kotak(bodi, 0.11, 1.28, 0.14, hitam, sx, 1.66, -0.20);
    kotak(bodi, 0.12, 1.28, 0.14, biruPolisi, sx, 1.66, -1.44);
  }
  const kacaDepan = kotak(bodi, 1.94, 1.18, 0.04, 0xbae6fd, 0, 1.68, 1.02, kacaOpt);
  if (kacaDepan.rotation) kacaDepan.rotation.x = -0.22;
  kotak(bodi, 1.94, 1.12, 0.04, 0xbae6fd, 0, 1.68, -1.48, kacaOpt);
  kotak(bodi, 1.98, 0.32, 0.42, 0x1e293b, 0, 1.04, 0.94); // dasbor
  // Sekat jeruji tahanan sekatJerujiTahananPolisi: rangka + batang tegak
  // asli (bukan pelat solid) agar petugas tetap bisa mengawasi tahanan,
  // dengan jendela geser kecil di tengah untuk menyerahkan dokumen.
  const sekatJerujiTahananPolisi = new THREE.Group();
  sekatJerujiTahananPolisi.position.set(0, 0, -0.18);
  bodi.add(sekatJerujiTahananPolisi);
  kotak(sekatJerujiTahananPolisi, 1.96, 0.08, 0.06, abu, 0, 2.22, 0);
  kotak(sekatJerujiTahananPolisi, 1.96, 0.10, 0.06, abu, 0, 1.06, 0);
  for (const sx of [-0.96, 0.96]) kotak(sekatJerujiTahananPolisi, 0.07, 1.24, 0.06, abu, sx, 1.64, 0);
  for (let i = 0; i < 11; i++) {
    const bx = -0.80 + i * 0.16;
    if (Math.abs(bx) < 0.20) continue; // celah jendela geser tengah
    tabung(sekatJerujiTahananPolisi, 0.018, 0.018, 1.10, 6, perak, bx, 1.64, 0);
  }
  kotak(sekatJerujiTahananPolisi, 0.44, 0.34, 0.03, 0xbae6fd, 0.10, 1.78, 0.02, kacaOpt); // daun geser terbuka sebagian
  kotak(sekatJerujiTahananPolisi, 0.46, 0.05, 0.05, abu, 0, 1.58, 0);
  // Pegangan tangan tahanan di sisi belakang sekat
  for (const sx of [-0.55, 0.55]) {
    tabung(sekatJerujiTahananPolisi, 0.02, 0.02, 0.34, 6, 0xfacc15, sx, 1.30, -0.09).rotation.z = Math.PI / 2;
  }

  // Kursi supir (kanan depan), pendamping (kiri depan) & bangku tahanan
  // memanjang di belakang sekat + setir (y = 0.14 agar ruang kepala lega)
  for (const sx of [0.50, -0.50]) {
    kotak(bodi, 0.48, 0.12, 0.48, abu, sx, 0.42, 0.32);
    kotak(bodi, 0.48, 0.66, 0.10, abu, sx, 0.74, 0.10);
  }
  const bangkuTahananPolisi = new THREE.Group();
  bodi.add(bangkuTahananPolisi);
  kotak(bangkuTahananPolisi, 1.72, 0.12, 0.48, 0x334155, 0, 0.42, -0.68);
  kotak(bangkuTahananPolisi, 1.72, 0.66, 0.10, 0x334155, 0, 0.74, -0.90);
  for (const sx of [-0.50, 0.50]) {
    const sabuk = kotak(bangkuTahananPolisi, 0.07, 0.62, 0.03, 0xfacc15, sx, 0.78, -0.84);
    if (sabuk.rotation) sabuk.rotation.z = sx > 0 ? 0.35 : -0.35;
  }
  // Konsol MDT konsolMdtPolisi di antara kursi depan: layar data tilang/
  // laporan + radio komunikasi + mikrofon gantung untuk dispatch 110.
  const konsolMdtPolisi = new THREE.Group();
  konsolMdtPolisi.position.set(0, 0, 0.52);
  bodi.add(konsolMdtPolisi);
  kotak(konsolMdtPolisi, 0.34, 0.42, 0.62, hitam, 0, 0.62, 0);
  const layarMdt = kanvas(konsolMdtPolisi, 0.34, 0.24, '#0f2a4a', (ctx, cw, ch) => {
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('110', cw / 2, 34);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('PATROLI AKTIF', cw / 2, 62);
  }, 0, 1.02, -0.10, [128, 90]);
  if (layarMdt.rotation) layarMdt.rotation.x = -0.35;
  kotak(konsolMdtPolisi, 0.30, 0.05, 0.20, abu, 0, 0.86, 0.18); // unit radio
  for (let i = 0; i < 3; i++) tabung(konsolMdtPolisi, 0.022, 0.022, 0.03, 8, 0xfacc15, -0.08 + i * 0.08, 0.90, 0.18);
  kotak(konsolMdtPolisi, 0.07, 0.16, 0.05, hitam, 0.22, 0.78, 0.05); // mikrofon gantung sisi supir
  const kabelMic = tabung(konsolMdtPolisi, 0.012, 0.012, 0.30, 6, hitam, 0.16, 0.92, 0.05);
  if (kabelMic.rotation) kabelMic.rotation.z = 0.7;
  const stir = new THREE.Group();
  stir.position.set(0.50, 1.14, 0.74);
  if (stir.rotation) stir.rotation.x = 0.46;
  bodi.add(stir);
  cincin(stir, 0.18, 0.022, 8, 18, hitam, 0, 0, 0);

  // 4. Pintu depan & belakang tinggi berengsel kiri-kanan
  const buatPintuPol = (sx, zEng, panjangP, depan) => {
    const eng = new THREE.Group();
    eng.position.set(sx * 1.10, 0.84, zEng);
    bodi.add(eng);
    kotak(eng, 0.08, 0.62, panjangP, putih, 0, 0, -panjangP * 0.5);
    kotak(eng, 0.09, 0.16, panjangP, biruPolisi, 0, -0.20, -panjangP * 0.5);
    if (depan) {
      kanvas(eng, 0.78, 0.24, '#f8fafc', (ctx, cw, ch) => {
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('POLISI', cw / 2, ch / 2);
      }, sx * 0.046, 0.08, -panjangP * 0.5, [128, 48]).rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    // Strip reflektif patroli stripReflektifPatroli: pita kuning memantul
    // menyapu pintu (ikut engsel) agar unit terbaca dari samping malam hari,
    // plus gagang pintu di ujung belakang daun.
    kotak(eng, 0.03, 0.09, panjangP - 0.06, 0xfacc15, sx * 0.05, -0.16, -panjangP * 0.5, { emissive: 0x713f12 });
    kotak(eng, 0.04, 0.05, 0.20, hitam, sx * 0.06, 0.22, -panjangP + 0.16);
    if (!depan) {
      // Pintu tahanan: nomor 110 besar + jeruji jendela jerujiJendelaTahanan
      // di sisi dalam kaca agar tahanan tidak bisa keluar lewat jendela.
      kanvas(eng, 0.62, 0.26, '#f8fafc', (ctx, cw, ch) => {
        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 44px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('110', cw / 2, ch / 2);
      }, sx * 0.046, 0.10, -panjangP * 0.5, [128, 56]).rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let i = 0; i < 5; i++) {
        tabung(eng, 0.016, 0.016, 0.96, 6, perak, -sx * 0.05, 0.84, -0.16 - i * 0.18);
      }
      kotak(eng, 0.03, 0.05, panjangP - 0.18, abu, -sx * 0.05, 0.84, -panjangP * 0.5);
    }
    kotak(eng, 0.04, 1.02, panjangP - 0.14, 0xbae6fd, 0, 0.84, -panjangP * 0.5, kacaOpt);
    kotak(eng, 0.07, 0.10, panjangP, putih, 0, 1.40, -panjangP * 0.5);
    return { engsel: eng, target: 0, progres: 0, sudutMaks: 1.05, arah: sx > 0 ? 1 : -1 };
  };
  const pintuKanan = buatPintuPol(1, 0.96, 1.06, true);
  const pintuKiri = buatPintuPol(-1, 0.96, 1.06, true);
  const pintuBelakangKanan = buatPintuPol(1, -0.20, 1.04, false);
  const pintuBelakangKiri = buatPintuPol(-1, -0.20, 1.04, false);

  // Loker peralatan lokerPeralatanPolisi HANYA quarter kiri belakang:
  // kompartemen segitiga pengaman, borgol cadangan, dan kit olah TKP yang
  // diakses dari trotoar; quarter kanan polos (jalur lalu lintas).
  const lokerPeralatanPolisi = new THREE.Group();
  bodi.add(lokerPeralatanPolisi);
  kotak(lokerPeralatanPolisi, 0.04, 0.44, 0.72, biruPolisi, -1.11, 0.82, -2.02);
  kotak(lokerPeralatanPolisi, 0.03, 0.36, 0.62, 0x16294d, -1.13, 0.82, -2.02);
  kanvas(lokerPeralatanPolisi, 0.52, 0.14, '#16294d', (ctx, cw, ch) => {
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PERALATAN', cw / 2, ch / 2);
  }, -1.155, 0.92, -2.02, [160, 44]).rotation.y = -Math.PI / 2;
  kotak(lokerPeralatanPolisi, 0.04, 0.05, 0.16, perak, -1.15, 0.68, -2.02);
  // Spotlight pilar A lampuSorotPilarPolisi hanya sisi supir (kanan):
  // lampu cari yang diarahkan petugas ke alamat/kendaraan yang dihentikan.
  const lampuSorotPilarPolisi = new THREE.Group();
  lampuSorotPilarPolisi.position.set(1.14, 1.62, 1.00);
  bodi.add(lampuSorotPilarPolisi);
  const lenganSorot = tabung(lampuSorotPilarPolisi, 0.025, 0.025, 0.20, 8, hitam, -0.04, -0.06, 0);
  if (lenganSorot.rotation) lenganSorot.rotation.z = 0.8;
  tabung(lampuSorotPilarPolisi, 0.11, 0.13, 0.18, 14, hitam, 0.06, 0.04, 0.04).rotation.x = Math.PI / 2 - 0.25;
  tabung(lampuSorotPilarPolisi, 0.095, 0.095, 0.03, 14, 0xfef9c3, 0.06, 0.065, 0.13, { emissive: 0x854d0e }).rotation.x = Math.PI / 2 - 0.25;
  // Antena radio antenaRadioPolisi: cambuk VHF di atap belakang kiri +
  // sirip GPS di kanan — pasangan komunikasi dispatch, bukan hiasan simetris.
  const antenaRadioPolisi = new THREE.Group();
  bodi.add(antenaRadioPolisi);
  tabung(antenaRadioPolisi, 0.05, 0.06, 0.06, 10, hitam, -0.72, 2.44, -1.18);
  tabung(antenaRadioPolisi, 0.008, 0.014, 0.72, 6, hitam, -0.72, 2.82, -1.18);
  kotak(antenaRadioPolisi, 0.05, 0.16, 0.30, hitam, 0.72, 2.48, -1.18);
  // Nomor unit atap nomorAtapPolisi: 110 besar terbaca dari udara/helikopter
  const nomorAtapPolisi = kanvas(bodi, 1.10, 0.62, '#f8fafc', (ctx, cw, ch) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('110', cw / 2, ch / 2);
  }, 0, 2.415, 0.58, [220, 124]);
  if (nomorAtapPolisi.rotation) nomorAtapPolisi.rotation.x = -Math.PI / 2;
  // Panah arah belakang panahArahBelakangPolisi: papan amber chevron di
  // buritan untuk mengarahkan lalu lintas saat unit berhenti di TKP.
  const panahArahBelakangPolisi = kanvas(bodi, 1.30, 0.20, '#11161c', (ctx, cw, ch) => {
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('<<< >>>', cw / 2, ch / 2);
  }, 0, 1.14, -2.50, [260, 44]);
  if (panahArahBelakangPolisi.rotation) panahArahBelakangPolisi.rotation.y = Math.PI;
  kotak(bodi, 1.38, 0.26, 0.04, hitam, 0, 1.14, -2.47);
  // Chevron reflektif buritan bawah + mudflap di belakang roda belakang
  for (let i = 0; i < 6; i++) {
    const chev = kotak(bodi, 0.30, 0.07, 0.03, i % 2 ? 0xfacc15 : 0xdc2626, -0.82 + i * 0.33, 0.62, -2.58, { emissive: 0x450a0a });
    if (chev.rotation) chev.rotation.z = i % 2 ? 0.5 : -0.5;
  }
  for (const sx of [-1.06, 1.06]) kotak(bodi, 0.30, 0.34, 0.04, hitam, sx, 0.24, -2.02);

  // 5. Lightbar sirine merah-biru di atas atap tinggi mobil polisi
  kotak(bodi, 1.38, 0.06, 0.30, hitam, 0, 2.42, -0.18);
  const sirineMerah = kotak(bodi, 0.54, 0.14, 0.26, 0xef4444, -0.38, 2.51, -0.18, { emissive: 0x450a0a });
  const sirineBiru = kotak(bodi, 0.54, 0.14, 0.26, 0x3b82f6, 0.38, 2.51, -0.18, { emissive: 0x172554 });
  kotak(bodi, 0.24, 0.14, 0.26, 0xf8fafc, 0, 2.51, -0.18, { emissive: 0x334155 });
  // Alley/takedown light lampuGangLightbarPolisi: modul putih di ujung
  // lightbar menghadap samping (gang) dan modul amber menghadap belakang.
  const lampuGangLightbarPolisi = new THREE.Group();
  bodi.add(lampuGangLightbarPolisi);
  for (const sx of [-0.72, 0.72]) {
    kotak(lampuGangLightbarPolisi, 0.08, 0.12, 0.22, 0xfef9c3, sx, 2.51, -0.18, { emissive: 0x713f12 });
  }
  for (const sx of [-0.38, 0, 0.38]) {
    kotak(lampuGangLightbarPolisi, 0.30, 0.10, 0.04, 0xf59e0b, sx, 2.51, -0.33, { emissive: 0x78350f });
  }

  let sirineAktif = false;
  function aturSirine(aktif) {
    sirineAktif = !!aktif;
    if (!sirineAktif) perbaruiSirine(0);
  }
  function perbaruiSirine(waktu = 0) {
    const fase = sirineAktif ? Math.sin((waktu || 0) * 16) : 0;
    const nyalaM = sirineAktif && fase >= 0;
    const nyalaB = sirineAktif && fase < 0;
    if (sirineMerah && sirineMerah.material && sirineMerah.material.emissive && typeof sirineMerah.material.emissive.setHex === 'function') {
      sirineMerah.material.emissive.setHex(nyalaM ? 0xff1e38 : 0x450a0a);
    }
    if (sirineBiru && sirineBiru.material && sirineBiru.material.emissive && typeof sirineBiru.material.emissive.setHex === 'function') {
      sirineBiru.material.emissive.setHex(nyalaB ? 0x38bdf8 : 0x172554);
    }
  }
  function aturPintuBelakang(prog = 0) {
    const p = Math.max(0, Math.min(1, prog));
    if (pintuBelakangKiri.engsel && pintuBelakangKiri.engsel.rotation) pintuBelakangKiri.engsel.rotation.y = p * 1.05;
    if (pintuBelakangKanan.engsel && pintuBelakangKanan.engsel.rotation) pintuBelakangKanan.engsel.rotation.y = -p * 1.05;
  }
  function aturPintuTahanan(prog = 0) {
    const p = Math.max(0, Math.min(1, prog));
    if (pintuBelakangKiri.engsel && pintuBelakangKiri.engsel.rotation) pintuBelakangKiri.engsel.rotation.y = p * 1.15;
  }
  function aturPintuSupir(prog = 0) {
    const p = Math.max(0, Math.min(1, prog));
    if (pintuKanan.engsel && pintuKanan.engsel.rotation) pintuKanan.engsel.rotation.y = -p * 1.10;
  }

  // 6. 4 roda velg baja pursuit velgBajaPatroliPolisi (hitam, lubang
  // ventilasi + mur roda terlihat — bukan velg palang perak mobil pribadi),
  // kompatibel putarRodaMobil
  const rodaSemua = [];
  const rodaDepan = [];
  const rBan = 0.42;
  for (const [rz, depan] of [[1.58, true], [-1.52, false]]) {
    for (const rx of [-1.06, 1.06]) {
      const pivotBelok = new THREE.Group();
      pivotBelok.position.set(rx, rBan, rz);
      g.add(pivotBelok);
      const pivotPutar = new THREE.Group();
      pivotBelok.add(pivotPutar);

      tabung(pivotPutar, rBan, rBan, 0.25, 18, 0x171a20, 0, 0, 0).rotation.z = Math.PI / 2;
      const velgBajaPatroliPolisi = tabung(pivotPutar, rBan * 0.60, rBan * 0.60, 0.26, 18, 0x232a33, 0, 0, 0);
      velgBajaPatroliPolisi.rotation.z = Math.PI / 2;
      tabung(pivotPutar, 0.10, 0.10, 0.28, 12, perak, 0, 0, 0).rotation.z = Math.PI / 2; // tutup hub
      for (let p = 0; p < 8; p++) { // lubang ventilasi velg baja
        const sudut = (p / 8) * Math.PI * 2;
        tabung(pivotPutar, 0.035, 0.035, 0.27, 8, 0x0b0e13,
          0, Math.cos(sudut) * 0.18, Math.sin(sudut) * 0.18).rotation.z = Math.PI / 2;
      }
      for (let p = 0; p < 5; p++) { // mur roda
        const sudut = (p / 5) * Math.PI * 2 + 0.3;
        tabung(pivotPutar, 0.022, 0.022, 0.29, 6, perak,
          0, Math.cos(sudut) * 0.065, Math.sin(sudut) * 0.065).rotation.z = Math.PI / 2;
      }
      const dRoda = { belok: pivotBelok, spin: pivotPutar, depan, sisi: rx > 0 ? 1 : -1 };
      rodaSemua.push(dRoda);
      if (depan) rodaDepan.push(dRoda);
    }
  }

  g.userData.mobilPolisi = {
    bodi,
    aturSirine,
    perbaruiSirine,
    aturPintuBelakang,
    aturPintuTahanan,
    aturPintuSupir,
    pintuKanan,
    pintuBelakangKiri,
    isSirineAktif: () => sirineAktif,
    kursiTahanan: { x: -0.50, y: 0.14, z: -0.68 }
  };

  g.userData.kendaraan = {
    jenis: 'mobil',
    subJenis: 'polisi',
    nama: 'Mobil Polisi',
    lebar: 2.34,
    panjang: 5.20,
    tinggi: 2.52,
    massa: 1950,
    radiusRoda: rBan,
    panjangSumbu: 3.10,
    lebarSumbu: 2.12,
    kursiSupir: { x: 0.50, y: 0.14, z: 0.34 },
    kursiTahanan: { x: -0.50, y: 0.14, z: -0.68 },
    titikMasuk: { x: 1.60, y: 0, z: 0.34 },
    skalaSupir: typeof ATURAN_PROPORSI !== 'undefined' ? ATURAN_PROPORSI.skalaKarakterPeta : 0.72,
    rodaSemua,
    rodaDepan,
    stir,
    bodi,
    lampuDepan,
    lampuRem,
    pintu: { kiri: pintuKiri, kanan: pintuKanan },
    kecepatan: 0,
    sudutStir: 0,
    putaranRoda: 0
  };
});

