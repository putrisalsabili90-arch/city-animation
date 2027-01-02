// Properti Kendaraan Truk Sampah Kompaktor ('trukSampah', panjang ~6.4m, tinggi ~2.95m)
// Kabin hijau-kuning detail: pintu berlis + gagang, anak tangga, spion berlengan, wiper,
// gril berjeruji, lampu utama/sein/plat nomor, visor matahari, lampu penanda atap,
// rotator kuning, knalpot tegak, tangki bahan bakar, pelindung samping.
// Bak kompaktor hijau berusuk vertikal + rel horizontal, signage "TRUK SAMPAH" dan
// "DINAS KEBERSIHAN", hopper belakang berengsel dengan silinder hidrolik, pelat pemadat
// di dalam bukaan, chevron peringatan, tangga + pegangan kernet, klaster lampu belakang.
// Queue anti-templating: siluet lahir dari tugas rear-loader kompaktor —
// pengangkat tong bersisir di ambang hopper, panel tuas kontrol hanya sisi
// kernet (+X), rak sapu lidi + sekop tumpahan hanya sisi -X, tangki lindi
// berkeran di bawah hopper, selang hidrolik memanjang sisi bak, papan rute
// TPS-TPA vs peringatan mundur asimetris, lampu kerja + kamera mundur di
// pintu belakang, nomor unit atap untuk identifikasi di TPA.
// 6 roda: ban beralur, velg berlubang, hub + mur roda (`userData.kendaraan`).
tambahProperti('trukSampah', (g, opsi, { THREE, benda, bahan, kotak, tabung, bola, cincin, kanvas }) => {
  const hijau = opsi.warna || 0x15803d;
  const hijauTua = 0x14532d;
  const hijauMuda = 0x16a34a;
  const kuning = 0xeab308;
  const gelap = 0x1e242c;
  const hitam = 0x11151b;
  const perak = 0xdbe4ee;
  const baja = 0x94a3b8;
  const kacaOpt = { opacity: 0.46, depthWrite: false, side: THREE.DoubleSide };
  g.userData.tipe = 'kendaraan';

  const bodi = new THREE.Group();
  g.add(bodi);

  // 1. Sasis, bumper, gril berjeruji, lampu, plat nomor
  kotak(bodi, 2.22, 0.22, 6.20, gelap, 0, 0.56, 0);
  kotak(bodi, 2.10, 0.14, 5.90, hitam, 0, 0.42, 0); // rel sasis bawah
  kotak(bodi, 2.34, 0.30, 0.32, perak, 0, 0.58, 3.06);
  kotak(bodi, 2.34, 0.10, 0.34, gelap, 0, 0.76, 3.06); // pijakan bumper
  kotak(bodi, 2.34, 0.26, 0.26, kuning, 0, 0.58, -3.08);
  kotak(bodi, 1.52, 0.52, 0.08, 0x0f172a, 0, 1.00, 3.10); // rumah gril
  for (let i = 0; i < 4; i++) kotak(bodi, 1.42, 0.045, 0.10, perak, 0, 0.82 + i * 0.12, 3.13);
  for (let i = 0; i < 7; i++) kotak(bodi, 0.045, 0.44, 0.10, baja, -0.60 + i * 0.20, 1.00, 3.13);
  bola(bodi, 0.09, 10, 8, kuning, 0, 1.02, 3.16); // emblem gril
  for (const sx of [-0.90, 0.90]) {
    kotak(bodi, 0.40, 0.30, 0.10, hitam, sx, 1.02, 3.11); // rumah lampu
    kotak(bodi, 0.30, 0.20, 0.06, 0xfef9c3, sx, 1.05, 3.16, { emissive: 0x8a7d33 });
    kotak(bodi, 0.30, 0.07, 0.06, 0xf59e0b, sx, 0.88, 3.16, { emissive: 0x7c4a03 }); // sein
    tabung(bodi, 0.055, 0.055, 0.06, 10, 0xfff7cc, sx * 0.62, 0.60, 3.23, { emissive: 0x6b5d1e }).rotation.x = Math.PI / 2; // fog lamp
  }
  const plat = kanvas(bodi, 0.62, 0.20, '#f8fafc', (ctx, cw, ch) => {
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, cw - 6, ch - 6);
    ctx.fillStyle = '#111827'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('D 9021 SAM', cw / 2, ch * 0.54);
  }, 0, 0.58, 3.23, [256, 84]);

  // 2. Kabin hijau-kuning melengkung (ExtrudeGeometry) + detail pintu/kaca
  if (typeof THREE.Shape === 'function' && typeof THREE.ExtrudeGeometry === 'function') {
    const sh = new THREE.Shape();
    sh.moveTo(1.22, 0.66); sh.lineTo(3.04, 0.66); sh.lineTo(3.08, 1.42);
    sh.lineTo(2.74, 2.38); sh.lineTo(2.42, 2.52); sh.lineTo(1.28, 2.52); sh.closePath();
    const gKab = new THREE.ExtrudeGeometry(sh, { depth: 2.08, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3 });
    gKab.translate(0, 0, -1.04); gKab.rotateY(-Math.PI / 2); gKab.computeVertexNormals();
    benda(bodi, gKab, bahan(hijau), 0, 0, 0);
  } else {
    kotak(bodi, 2.18, 1.82, 1.86, hijau, 0, 1.56, 2.14);
  }
  kotak(bodi, 2.24, 0.10, 1.30, hijauTua, 0, 2.55, 1.92); // atap kabin
  const visor = kotak(bodi, 2.06, 0.06, 0.42, hijauTua, 0, 2.42, 2.86); // visor matahari
  visor.rotation.x = 0.18;
  for (let i = 0; i < 5; i++) kotak(bodi, 0.12, 0.06, 0.05, 0xf59e0b, -0.72 + i * 0.36, 2.50, 2.78, { emissive: 0x7c4a03 }); // lampu penanda
  const kacaDepan = kotak(bodi, 1.94, 0.92, 0.05, 0x2b3f55, 0, 1.92, 2.94, kacaOpt);
  kacaDepan.rotation.x = -0.26;
  kotak(bodi, 0.06, 0.92, 0.06, gelap, 0, 1.92, 2.96).rotation.x = -0.26; // pilar tengah kaca
  for (const sx of [-0.48, 0.48]) { // wiper
    const wip = kotak(bodi, 0.035, 0.62, 0.03, hitam, sx, 1.72, 3.02);
    wip.rotation.x = -0.26; wip.rotation.z = sx > 0 ? 0.5 : -0.5;
  }
  for (const sx of [-1, 1]) {
    const x = sx * 1.14;
    kotak(bodi, 0.06, 0.78, 1.02, 0x3d5875, x, 1.90, 2.10, kacaOpt); // kaca pintu
    kotak(bodi, 0.05, 0.05, 1.10, gelap, x, 2.31, 2.10); // lis atas pintu
    kotak(bodi, 0.05, 1.55, 0.05, hijauTua, x, 1.52, 2.66); // garis pintu depan
    kotak(bodi, 0.05, 1.55, 0.05, hijauTua, x, 1.52, 1.54); // garis pintu belakang
    kotak(bodi, 0.05, 0.05, 1.12, hijauTua, x, 0.78, 2.10); // garis bawah pintu
    kotak(bodi, 0.07, 0.05, 0.30, hitam, sx * 1.17, 1.42, 1.72); // gagang pintu
    // Strip reflektif diagonal pintu kabin: terlihat kendaraan lain saat
    // truk berhenti memuat tong di tepi jalan (bukan panel inset seragam).
    const stripReflektifKabinSampah = kotak(bodi, 0.04, 0.20, 0.94, kuning, sx * 1.15, 1.30, 2.10);
    for (let i = 0; i < 4; i++) {
      const garis = kotak(bodi, 0.045, 0.24, 0.09, gelap, sx * 1.15, 1.30, 1.76 + i * 0.23);
      garis.rotation.x = 0.6;
    }
    kotak(bodi, 0.05, 0.16, 1.82, kuning, sx * 1.13, 1.12, 2.12); // strip kuning kabin
    const logo = kanvas(bodi, 0.86, 0.30, '#14532d', (ctx, cw, ch) => {
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('KEBERSIHAN', cw / 2, ch * 0.52);
    }, sx * 1.16, 0.98, 2.12, [256, 90]);
    logo.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    // Spion berlengan ganda
    const lengan = tabung(bodi, 0.022, 0.022, 0.42, 6, gelap, sx * 1.30, 2.22, 2.62);
    lengan.rotation.z = Math.PI / 2;
    const lengan2 = tabung(bodi, 0.022, 0.022, 0.42, 6, gelap, sx * 1.30, 1.78, 2.62);
    lengan2.rotation.z = Math.PI / 2;
    kotak(bodi, 0.07, 0.52, 0.26, hitam, sx * 1.50, 2.00, 2.62); // rumah spion
    kotak(bodi, 0.03, 0.44, 0.20, 0xb9d2e8, sx * 1.47, 2.00, 2.62);
    // Anak tangga kabin dua tingkat
    kotak(bodi, 0.34, 0.06, 0.62, baja, sx * 1.18, 0.62, 2.12);
    kotak(bodi, 0.26, 0.06, 0.54, baja, sx * 1.12, 0.34, 2.12);
    // Asimetri sasis: tangki BBM hanya sisi supir (-X) bertutup pengisi;
    // sisi kernet (+X) kotak alat berisi kunci roda + dongkrak.
    if (sx < 0) {
      const tangki = tabung(bodi, 0.27, 0.27, 0.95, 14, perak, sx * 0.92, 0.52, 0.95);
      tangki.rotation.x = Math.PI / 2;
      const tutupTangkiSampah = tabung(bodi, 0.07, 0.07, 0.06, 10, gelap, sx * 1.16, 0.66, 1.18);
      tutupTangkiSampah.rotation.z = Math.PI / 2;
    } else {
      const kotakAlatSampah = kotak(bodi, 0.42, 0.52, 0.95, hijauTua, sx * 0.96, 0.52, 0.95);
      kotak(bodi, 0.04, 0.08, 0.30, baja, sx * 1.18, 0.62, 0.95); // kait tutup
      const labelAlat = kanvas(bodi, 0.56, 0.20, '#14532d', (ctx, cw, ch) => {
        ctx.fillStyle = '#fde68a'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ALAT', cw / 2, ch * 0.54);
      }, sx * 1.18, 0.42, 0.95, [180, 64]);
      labelAlat.rotation.y = Math.PI / 2;
    }
    kotak(bodi, 0.06, 0.34, 1.70, baja, sx * 1.16, 0.62, -0.55);
    kotak(bodi, 0.07, 0.08, 1.70, kuning, sx * 1.16, 0.82, -0.55);
  }
  // Knalpot tegak di belakang kabin + pelindung panas berlubang
  tabung(bodi, 0.075, 0.075, 1.95, 10, baja, -1.02, 1.85, 1.18);
  tabung(bodi, 0.105, 0.105, 1.15, 10, gelap, -1.02, 1.95, 1.18);
  const ujungKnalpot = tabung(bodi, 0.08, 0.08, 0.30, 10, hitam, -1.02, 2.92, 1.10);
  ujungKnalpot.rotation.x = 0.5;
  // Rotator kuning atap kabin
  kotak(bodi, 0.96, 0.09, 0.24, gelap, 0, 2.63, 2.18);
  const rotKiri = kotak(bodi, 0.34, 0.16, 0.20, 0xfacc15, -0.26, 2.74, 2.18, { emissive: 0x713f12 });
  const rotKanan = kotak(bodi, 0.34, 0.16, 0.20, 0xf59e0b, 0.26, 2.74, 2.18, { emissive: 0x7c2d12 });

  // 3. Bak kompaktor berusuk + rel + signage
  kotak(bodi, 2.28, 2.08, 3.68, hijauTua, 0, 1.72, -0.78);
  kotak(bodi, 2.36, 0.18, 3.76, kuning, 0, 2.78, -0.78); // bibir atas
  kotak(bodi, 2.20, 0.08, 3.60, hijauMuda, 0, 2.90, -0.78); // atap bak
  kotak(bodi, 2.34, 0.20, 3.72, gelap, 0, 0.72, -0.78); // skirt bawah bak
  for (let rz = -2.38; rz <= 0.92; rz += 0.55) {
    kotak(bodi, 2.36, 1.92, 0.13, hijau, 0, 1.74, rz); // rusuk vertikal
  }
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.06, 0.14, 3.66, hijauMuda, sx * 1.18, 2.42, -0.78); // rel atas
    kotak(bodi, 0.06, 0.14, 3.66, hijauMuda, sx * 1.18, 1.06, -0.78); // rel bawah
    kotak(bodi, 0.05, 0.10, 3.66, kuning, sx * 1.19, 0.86, -0.78); // strip reflektor
    const pl = kanvas(bodi, 2.55, 0.52, '#14532d', (ctx, cw, ch) => {
      ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, cw, 12); ctx.fillRect(0, ch - 12, cw, 12);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TRUK SAMPAH', cw / 2, ch * 0.42);
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 24px sans-serif';
      ctx.fillText('DINAS KEBERSIHAN KOTA', cw / 2, ch * 0.76);
    }, sx * 1.22, 1.82, -0.72, [512, 104]);
    pl.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    // Silinder hidrolik pengangkat pintu belakang
    const hid = tabung(bodi, 0.07, 0.07, 1.35, 10, gelap, sx * 1.22, 2.05, -2.30);
    hid.rotation.x = 0.62;
    const batang = tabung(bodi, 0.04, 0.04, 0.85, 8, perak, sx * 1.22, 2.42, -2.62);
    batang.rotation.x = 0.62;
    bola(bodi, 0.09, 8, 6, baja, sx * 1.22, 2.66, -2.80); // engsel pintu
  }
  // Papan asimetris bawah signage: sisi kernet (+X) rute pengangkutan,
  // sisi jalan (-X) peringatan bagi pengendara yang menyusul saat memuat.
  const papanRuteSampah = kanvas(bodi, 2.30, 0.36, '#fef9c3', (ctx, cw, ch) => {
    ctx.fillStyle = '#14532d'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('RUTE 07 \u2022 TPS \u2192 TPA', cw / 2, ch * 0.54);
  }, 1.22, 1.28, -0.78, [512, 80]);
  papanRuteSampah.rotation.y = Math.PI / 2;
  const peringatanMundurSampah = kanvas(bodi, 2.30, 0.36, '#dc2626', (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('AWAS MUNDUR \u2022 JAGA JARAK', cw / 2, ch * 0.54);
  }, -1.22, 1.28, -0.78, [512, 80]);
  peringatanMundurSampah.rotation.y = -Math.PI / 2;
  // Bundel selang hidrolik dari pompa di belakang kabin menuju silinder
  // pintu belakang, memanjang di sisi kernet di bawah rel atas bak.
  for (const dy of [0, 0.11]) {
    const selangHidrolikSampah = tabung(bodi, 0.035, 0.035, 3.30, 8, hitam, 1.22, 2.24 + dy, -0.72);
    selangHidrolikSampah.rotation.x = Math.PI / 2;
  }
  for (const kz of [0.72, -0.72, -2.16]) kotak(bodi, 0.07, 0.30, 0.09, baja, 1.22, 2.29, kz); // klem selang
  // Rak sapu lidi + sekop hanya sisi -X: alat kernet membersihkan tumpahan
  // sampah di titik muat sebelum truk berangkat.
  const gagangSapu = tabung(bodi, 0.025, 0.025, 1.30, 6, 0x92400e, -1.26, 1.72, 0.74);
  const rakSapuSekopSampah = kotak(bodi, 0.06, 0.34, 0.20, 0xd6a94f, -1.26, 0.98, 0.74);
  for (let i = 0; i < 5; i++) kotak(bodi, 0.03, 0.30, 0.025, 0xb45309, -1.26, 0.82, 0.67 + i * 0.035);
  const gagangSekop = tabung(bodi, 0.022, 0.022, 1.05, 6, 0x92400e, -1.26, 1.82, 0.96);
  kotak(bodi, 0.05, 0.36, 0.26, baja, -1.26, 1.12, 0.96); // daun sekop
  kotak(bodi, 0.08, 0.07, 0.52, gelap, -1.24, 2.18, 0.85); // palang rak
  // Nomor unit besar di atap bak: dibaca petugas timbangan TPA dari atas.
  const nomorUnitSampah = kanvas(bodi, 1.50, 1.50, '#16a34a', (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 150px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('07', cw / 2, ch * 0.54);
  }, 0, 2.95, -0.78, [256, 256]);
  nomorUnitSampah.rotation.x = -Math.PI / 2;
  // Panel depan bak (di belakang kabin) + jendela inspeksi
  kotak(bodi, 2.30, 2.02, 0.12, hijau, 0, 1.74, 1.08);
  kotak(bodi, 0.70, 0.50, 0.06, 0x2b3f55, 0, 2.15, 1.15, kacaOpt);

  // 4. Pintu/hopper belakang berengsel: bukaan, pelat pemadat, chevron, tangga kernet
  const pintuBelakang = new THREE.Group();
  pintuBelakang.position.set(0, 2.66, -2.62);
  kotak(pintuBelakang, 2.22, 1.62, 0.68, hijau, 0, -0.82, -0.34);
  for (let rz = -0.78; rz <= 0.78; rz += 0.39) kotak(pintuBelakang, 0.12, 1.50, 0.72, hijauTua, rz, -0.82, -0.34);
  kotak(pintuBelakang, 2.24, 0.22, 0.72, kuning, 0, -1.52, -0.34);
  kotak(pintuBelakang, 1.86, 0.82, 0.40, hitam, 0, -1.14, -0.56); // bukaan hopper
  const pelatPadat = kotak(pintuBelakang, 1.70, 0.66, 0.08, baja, 0, -1.10, -0.42); // pelat pemadat
  pelatPadat.rotation.x = 0.35;
  for (let i = 0; i < 5; i++) kotak(pintuBelakang, 1.66, 0.05, 0.05, gelap, 0, -1.34 + i * 0.13, -0.50 - i * 0.045);
  const chev = kanvas(pintuBelakang, 2.05, 0.42, '#eab308', (ctx, cw, ch) => {
    ctx.fillStyle = '#dc2626';
    for (let i = -2; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 64, ch); ctx.lineTo(i * 64 + 32, 0); ctx.lineTo(i * 64 + 64, 0); ctx.lineTo(i * 64 + 32, ch);
      ctx.closePath(); ctx.fill();
    }
  }, 0, -0.42, -0.70, [512, 104]);
  chev.rotation.y = Math.PI;
  for (const sx of [-1, 1]) {
    kotak(pintuBelakang, 0.20, 0.42, 0.08, hitam, sx * 0.96, -1.28, -0.70); // rumah lampu belakang
    kotak(pintuBelakang, 0.14, 0.16, 0.05, 0xdc2626, sx * 0.96, -1.18, -0.75, { emissive: 0x7f1d1d });
    kotak(pintuBelakang, 0.14, 0.10, 0.05, 0xf59e0b, sx * 0.96, -1.36, -0.75, { emissive: 0x7c4a03 });
    kotak(pintuBelakang, 0.14, 0.08, 0.05, 0xf8fafc, sx * 0.96, -1.48, -0.75);
    // Pegangan + pijakan kernet di sisi hopper
    const pegangan = tabung(pintuBelakang, 0.025, 0.025, 0.85, 6, kuning, sx * 1.16, -0.95, -0.55);
    kotak(pintuBelakang, 0.30, 0.05, 0.42, baja, sx * 1.05, -1.78, -0.45);
  }
  // Pengangkat tong bersisir di ambang hopper: gigi sisir mengait bibir
  // tong 120L lalu lengan hidrolik mengangkatnya ke bukaan pemadat.
  const palangSisir = tabung(pintuBelakang, 0.045, 0.045, 1.78, 8, baja, 0, -1.62, -0.78);
  palangSisir.rotation.z = Math.PI / 2;
  const pengangkatTongSampah = new THREE.Group();
  pintuBelakang.add(pengangkatTongSampah);
  for (let i = 0; i < 9; i++) {
    const gigi = kotak(pengangkatTongSampah, 0.07, 0.05, 0.30, gelap, -0.80 + i * 0.20, -1.66, -0.92);
    gigi.rotation.x = 0.35;
  }
  for (const sx of [-1, 1]) {
    const lenganAngkat = kotak(pengangkatTongSampah, 0.09, 0.62, 0.09, kuning, sx * 0.96, -1.34, -0.74);
    lenganAngkat.rotation.x = 0.30;
  }
  // Rel pemandu pelat pemadat di dinding dalam hopper.
  for (const sx of [-1, 1]) kotak(pintuBelakang, 0.07, 0.80, 0.07, baja, sx * 0.82, -1.12, -0.64);
  const relPelatPemadat = kotak(pintuBelakang, 1.70, 0.07, 0.07, gelap, 0, -0.74, -0.64);
  // Panel tuas kontrol kompaktor hanya sisi kernet (+X): tuas pemadat,
  // pengangkat tong, dan stop darurat merah besar.
  const panelKontrolKompaktor = kotak(pintuBelakang, 0.10, 0.62, 0.34, gelap, 1.20, -1.02, -0.42);
  const warnaTuas = [0x16a34a, 0xeab308, 0x2563eb];
  for (let i = 0; i < 3; i++) {
    const tuas = tabung(pintuBelakang, 0.018, 0.018, 0.26, 6, baja, 1.28, -0.86 - i * 0.16, -0.42);
    tuas.rotation.z = -0.7;
    bola(pintuBelakang, 0.04, 8, 6, warnaTuas[i], 1.36, -0.78 - i * 0.16, -0.42);
  }
  const stopDarurat = tabung(pintuBelakang, 0.055, 0.055, 0.05, 12, 0xdc2626, 1.26, -1.38, -0.42);
  stopDarurat.rotation.z = Math.PI / 2;
  // Lampu kerja menghadap area muat + kamera mundur di atas chevron:
  // kernet memuat tong subuh/malam, supir memantau belakang dari kabin.
  for (const sx of [-1, 1]) {
    kotak(pintuBelakang, 0.26, 0.16, 0.10, hitam, sx * 0.82, -0.10, -0.70);
    kotak(pintuBelakang, 0.20, 0.11, 0.05, 0xfff7cc, sx * 0.82, -0.10, -0.76, { emissive: 0x8a7d33 });
  }
  const lampuKerjaHopper = kotak(pintuBelakang, 0.30, 0.07, 0.07, kuning, 0, -0.10, -0.72);
  const kameraMundurSampah = kotak(pintuBelakang, 0.12, 0.10, 0.12, hitam, 0, -0.22, -0.74);
  const lensaKamera = tabung(pintuBelakang, 0.035, 0.035, 0.05, 10, 0x2b3f55, 0, -0.22, -0.81);
  lensaKamera.rotation.x = Math.PI / 2;
  // Rantai pengaman diagonal pegangan kernet ke dinding hopper.
  for (const sx of [-1, 1]) {
    const rantaiPengamanKernet = tabung(pintuBelakang, 0.016, 0.016, 0.78, 6, baja, sx * 1.13, -1.28, -0.62);
    rantaiPengamanKernet.rotation.x = 0.85;
    for (let i = 0; i < 4; i++) kotak(pintuBelakang, 0.30, 0.025, 0.05, gelap, sx * 1.05, -1.74, -0.58 + i * 0.09);
  }
  bodi.add(pintuBelakang);

  // Tangki lindi di bawah hopper menampung air sampah agar tidak menetes
  // di jalan; keran pembuangan dibuka hanya di TPA.
  const tangkiLindiSampah = tabung(bodi, 0.19, 0.19, 1.55, 14, hijauTua, 0, 0.40, -2.78);
  tangkiLindiSampah.rotation.z = Math.PI / 2;
  const keranLindi = tabung(bodi, 0.035, 0.035, 0.22, 8, baja, 0.62, 0.26, -2.78);
  kotak(bodi, 0.16, 0.05, 0.05, 0xdc2626, 0.62, 0.17, -2.78); // gagang keran

  // 5. Spakbor roda belakang + mudflap
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.16, 0.10, 2.05, gelap, sx * 1.14, 1.02, -1.68);
    kotak(bodi, 0.05, 0.52, 0.62, hitam, sx * 1.06, 0.42, -2.78);
  }

  // 6. 6 roda: ban beralur, velg berlubang, hub + mur
  const rodaSemua = [];
  for (const sz of [2.12, -1.18, -2.18]) {
    for (const sx of [-1.06, 1.06]) {
      const belok = sz > 0 ? new THREE.Group() : null;
      const host = belok || bodi;
      if (belok) { belok.position.set(sx, 0.48, sz); bodi.add(belok); }
      const spin = new THREE.Group();
      spin.position.set(belok ? 0 : sx, belok ? 0 : 0.48, belok ? 0 : sz);
      const ban = tabung(spin, 0.48, 0.48, 0.32, 20, 0x1a1e24, 0, 0, 0);
      ban.rotation.z = Math.PI / 2;
      for (const sisi of [-1, 1]) { // dinding ban membulat
        const dinding = cincin(spin, 0.40, 0.085, 8, 20, 0x22272f, sisi * 0.13, 0, 0);
        dinding.rotation.y = Math.PI / 2;
      }
      for (let i = 0; i < 14; i++) { // blok alur tapak
        const a = (i / 14) * Math.PI * 2;
        const blok = kotak(spin, 0.34, 0.07, 0.16, 0x14181e, 0, Math.sin(a) * 0.445, Math.cos(a) * 0.445);
        blok.rotation.x = -a;
      }
      const velg = tabung(spin, 0.27, 0.27, 0.34, 16, perak, 0, 0, 0);
      velg.rotation.z = Math.PI / 2;
      const muka = sx > 0 ? 0.18 : -0.18;
      for (let i = 0; i < 6; i++) { // lubang velg
        const a = (i / 6) * Math.PI * 2;
        const lubang = tabung(spin, 0.05, 0.05, 0.04, 8, gelap, muka, Math.sin(a) * 0.16, Math.cos(a) * 0.16);
        lubang.rotation.z = Math.PI / 2;
      }
      const hub = tabung(spin, 0.10, 0.10, 0.40, 10, baja, 0, 0, 0);
      hub.rotation.z = Math.PI / 2;
      for (let i = 0; i < 6; i++) { // mur roda
        const a = (i / 6) * Math.PI * 2 + 0.26;
        const mur = tabung(spin, 0.028, 0.028, 0.05, 6, gelap, muka * 1.08, Math.sin(a) * 0.085, Math.cos(a) * 0.085);
        mur.rotation.z = Math.PI / 2;
      }
      host.add(spin);
      rodaSemua.push({ spin, belok, depan: sz > 0 });
    }
  }

  g.userData.kendaraan = {
    jenis: 'truk_sampah',
    bodi,
    pintuBelakang,
    rotator: [rotKiri, rotKanan],
    rodaSemua,
    radiusRoda: 0.48,
    lebar: 2.34,
    panjang: 6.40,
    tinggi: 2.95,
    putaranRoda: 0,
    putaranRodaDepan: 0,
    sudutStir: 0,
    kecepatan: 0
  };
}, { tipe: 'kendaraan' });
