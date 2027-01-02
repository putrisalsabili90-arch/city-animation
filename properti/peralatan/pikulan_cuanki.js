// Properti Pikulan Cuanki ('pikulanCuanki', untuk Tukang Cuanki jalan kaki)
// Mengikuti foto referensi: pikulan kayu melengkung di bahu (titik asal 0,0,0 =
// tumpuan pundak) dengan dua kotak logam abu-abu tergantung depan-belakang
// (sumbu Z) agar ramah melewati gang/setapak:
// - Depan (+Z): panci kukusan/dandang bertutup di atas kotak, ember putih
//   tergantung di sisi, centong, tulisan CUANKI semprot merah-hijau.
// - Belakang (-Z): kompor + laci di badan kotak, rak botol saus
//   merah/putih/oranye di ujung, gunting oranye, tumpukan mangkok.
tambahProperti('pikulanCuanki', (g, opsi, { THREE, kotak, tabung, bola, kerucut, cincin, kanvas }) => {
  const kayu = 0x8a5a33;
  const kayuGelap = 0x6b4226;
  const logam = 0x9aa3ab;        // seng/logam abu-abu kotak pikulan
  const logamTerang = 0xb8bfc6;
  const logamGelap = 0x6e767e;
  const baja = 0xd7dde3;         // panci kukusan
  const bajaGelap = 0xaeb6be;
  const tali = 0x4a3728;

  // Tali/kawat penghubung dua titik (silinder diarahkan dari a ke b)
  const taliAntara = (ax, ay, az, bx, by, bz, r = 0.009, warna = tali) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz) || 0.001;
    const m = tabung(g, r, r, len, 5, warna, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    if (m && m.quaternion && THREE.Vector3) {
      m.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx / len, dy / len, dz / len)
      );
    }
    return m;
  };

  // ---- Pikulan kayu melengkung (depan-belakang, -1.08..+1.08) ----
  const segKayu = 16;
  for (let i = 0; i < segKayu; i++) {
    const u0 = -1 + (2 * i) / segKayu;
    const u1 = -1 + (2 * (i + 1)) / segKayu;
    const um = (u0 + u1) * 0.5;
    const zMid = um * 1.04;
    const yMid = 0.05 - um * um * 0.13;             // melengkung turun di ujung
    const dy = (-2 * um * 0.13) / 1.04;
    const r = 0.034 - Math.abs(um) * 0.010;         // meruncing ke ujung
    const seg = tabung(g, r, r, 0.145, 8, i % 4 === 0 ? kayuGelap : kayu, 0, yMid, zMid);
    if (seg && seg.rotation) seg.rotation.x = Math.PI / 2 - Math.atan(dy);
  }
  // Ujung pikulan membulat + lilitan tali di titik gantung
  for (const sz of [-1, 1]) {
    bola(g, 0.030, 8, 6, kayuGelap, 0, -0.075, sz * 1.05);
    const lilit = cincin(g, 0.034, 0.011, 6, 12, tali, 0, -0.045, sz * 0.86);
    if (lilit && lilit.rotation) lilit.rotation.y = Math.PI / 2;
  }
  // Bantalan kain di tumpuan pundak
  kotak(g, 0.13, 0.040, 0.30, 0x7f1d2d, 0, 0.035, 0);
  kotak(g, 0.15, 0.018, 0.34, 0x991b1b, 0, 0.012, 0);

  // ---- Badan kotak logam (dipakai dua sisi) ----
  const yAtasKotak = -0.58;
  const tinggiKotak = 0.80;
  const yTengahKotak = yAtasKotak - tinggiKotak / 2;
  const buatKotakLogam = (zC) => {
    kotak(g, 0.54, tinggiKotak, 0.54, logam, 0, yTengahKotak, zC);
    // Pelat atas & alas lebih terang/gelap, lis tepi keliling
    kotak(g, 0.58, 0.045, 0.58, logamTerang, 0, yAtasKotak + 0.01, zC);
    kotak(g, 0.58, 0.05, 0.58, logamGelap, 0, yAtasKotak - tinggiKotak + 0.01, zC);
    kotak(g, 0.565, 0.035, 0.565, logamGelap, 0, yAtasKotak - 0.16, zC);
    // Tiang sudut + paku keling
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      kotak(g, 0.045, tinggiKotak, 0.045, logamGelap, sx * 0.255, yTengahKotak, zC + sz * 0.255);
      for (let k = 0; k < 4; k++) {
        bola(g, 0.011, 6, 5, bajaGelap, sx * 0.28, yAtasKotak - 0.14 - k * 0.19, zC + sz * 0.255);
      }
    }
    // Goresan/karat tipis di kaki kotak
    kotak(g, 0.545, 0.07, 0.545, 0x8a6a4f, 0, yAtasKotak - tinggiKotak + 0.09, zC);
    // Kaki penyangga kecil agar kotak tidak menyentuh tanah saat diletakkan
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      kotak(g, 0.05, 0.07, 0.05, logamGelap, sx * 0.21, yAtasKotak - tinggiKotak - 0.03, zC + sz * 0.21);
    }
    // Tali gantung empat sudut ke simpul pikulan
    const ySimpul = -0.045, zSimpul = Math.sign(zC) * 0.86;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      taliAntara(0, ySimpul, zSimpul, sx * 0.24, yAtasKotak + 0.03, zC + sz * 0.24);
    }
  };

  // Tulisan semprot CUANKI di sisi kotak (seperti coretan di foto)
  const gambarCuanki = (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#dc2626';
    ctx.fillText('CUANKI', w / 2 + 3, h / 2 + 4);
    ctx.fillStyle = '#16a34a';
    ctx.fillText('CUANKI', w / 2, h / 2);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#dc2626';
    ctx.fillText('• PANAS •', w / 2, h - 26);
  };
  const papanSisi = (zC) => {
    for (const sx of [-1, 1]) {
      const p = kanvas(g, 0.48, 0.24, '#9aa3ab', gambarCuanki, sx * 0.276, yTengahKotak - 0.08, zC, [256, 128]);
      if (p && p.rotation) p.rotation.y = sx * Math.PI / 2;
    }
  };

  // ================= DEPAN (+Z): panci kukusan + ember =================
  const zDepan = 0.84;
  buatKotakLogam(zDepan);
  papanSisi(zDepan);
  // Panci kukusan/dandang baja besar bertutup di atas kotak depan
  const yPanci = yAtasKotak + 0.16;
  tabung(g, 0.255, 0.235, 0.30, 18, baja, 0, yPanci, zDepan);
  tabung(g, 0.262, 0.262, 0.035, 18, bajaGelap, 0, yPanci + 0.15, zDepan); // bibir panci
  // Isi kukusan terlihat saat tutup dibuka: kuah + cuanki/siomay mengambang
  tabung(g, 0.235, 0.235, 0.02, 18, 0xf59e0b, 0, yPanci + 0.145, zDepan);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, rr = 0.07 + (i % 3) * 0.055;
    bola(g, 0.042, 8, 6, i % 2 ? 0xfef3c7 : 0xd97706, Math.cos(a) * rr, yPanci + 0.16, zDepan + Math.sin(a) * rr);
  }
  // Tutup panci berengsel di sisi kiri, dibuka saat melayani (userData.tutupPanci)
  const tutupGrup = new THREE.Group();
  tutupGrup.position.set(-0.255, yPanci + 0.165, zDepan);
  g.add(tutupGrup);
  const tutup = bola(tutupGrup, 0.255, 18, 10, baja, 0.255, 0, 0);
  if (tutup && tutup.scale) tutup.scale.set(1, 0.38, 1);                    // tutup melengkung
  tabung(tutupGrup, 0.262, 0.262, 0.025, 18, bajaGelap, 0.255, -0.01, 0);
  cincin(tutupGrup, 0.055, 0.013, 6, 14, 0x374151, 0.255, 0.105, 0, Math.PI);
  g.userData.tutupPanci = tutupGrup;
  // Pegangan samping panci
  for (const sx of [-1, 1]) {
    const h = cincin(g, 0.055, 0.012, 6, 12, 0x4b5563, sx * 0.27, yPanci + 0.05, zDepan, Math.PI);
    if (h && h.rotation) h.rotation.z = sx * Math.PI / 2;
  }
  // Lubang uap + kepulan uap tipis dari tutup
  tabung(g, 0.018, 0.018, 0.05, 8, bajaGelap, 0.13, yPanci + 0.24, zDepan + 0.08);
  const uapOpt = { opacity: 0.32, depthWrite: false, side: THREE.DoubleSide };
  const uapGrup = new THREE.Group();
  g.add(uapGrup);
  for (let i = 0; i < 6; i++) {
    const u = bola(uapGrup, 0.055 + i * 0.022, 10, 8, 0xf8fafc, Math.sin(i * 1.7) * 0.05, i * 0.11, Math.cos(i * 1.3) * 0.04, uapOpt);
    if (u && u.scale) u.scale.set(1, 0.75, 1);
  }
  uapGrup.position.set(0, yPanci + 0.30, zDepan);
  uapGrup.scale.setScalar(0.45);   // uap tipis saat tutup tertutup, membesar saat dibuka
  g.userData.uapPanci = uapGrup;
  // Centong kuah tersandar di panci
  taliAntara(0.20, yPanci + 0.02, zDepan + 0.18, 0.30, yPanci + 0.34, zDepan + 0.26, 0.013, bajaGelap);
  const sendok = bola(g, 0.05, 10, 8, baja, 0.315, yPanci + 0.37, zDepan + 0.27);
  if (sendok && sendok.scale) sendok.scale.set(1, 0.45, 1.25);
  // Ember putih tergantung di sisi kiri kotak depan (seperti foto)
  const xEmber = -0.42, yEmber = yAtasKotak - 0.34;
  tabung(g, 0.155, 0.125, 0.30, 16, 0xf1f5f9, xEmber, yEmber, zDepan);
  tabung(g, 0.16, 0.16, 0.03, 16, 0xe2e8f0, xEmber, yEmber + 0.15, zDepan);
  tabung(g, 0.14, 0.14, 0.015, 16, 0xbae6fd, xEmber, yEmber + 0.145, zDepan); // air cuci mangkok
  const gagangEmber = cincin(g, 0.15, 0.010, 6, 16, 0x64748b, xEmber, yEmber + 0.16, zDepan, Math.PI);
  if (gagangEmber && gagangEmber.rotation) gagangEmber.rotation.y = Math.PI / 2;
  taliAntara(-0.27, yAtasKotak - 0.05, zDepan, xEmber, yEmber + 0.30, zDepan, 0.008);
  // Kantong plastik bumbu tergantung di sisi kanan
  const kantong = bola(g, 0.085, 10, 8, 0xfde68a, 0.36, yAtasKotak - 0.30, zDepan - 0.10, { opacity: 0.9 });
  if (kantong && kantong.scale) kantong.scale.set(0.85, 1.25, 0.85);
  taliAntara(0.27, yAtasKotak - 0.04, zDepan - 0.10, 0.36, yAtasKotak - 0.16, zDepan - 0.10, 0.007);

  // ================= BELAKANG (-Z): kompor, laci, rak saus =================
  const zBelakang = -0.84;
  buatKotakLogam(zBelakang);
  papanSisi(zBelakang);
  // Meja atas belakang: alas kompor + tungku + api biru kecil
  kotak(g, 0.50, 0.035, 0.50, logamGelap, 0, yAtasKotak + 0.05, zBelakang);
  tabung(g, 0.13, 0.15, 0.07, 14, 0x374151, -0.12, yAtasKotak + 0.10, zBelakang + 0.10);
  const ringApi = cincin(g, 0.085, 0.016, 6, 18, 0x1f2937, -0.12, yAtasKotak + 0.145, zBelakang + 0.10);
  if (ringApi && ringApi.rotation) ringApi.rotation.x = Math.PI / 2;
  // Api biru kompor: hanya dinyalakan sistem pedagang saat berhenti melayani,
  // padam saat pikulan dipikul berjalan (userData.apiKompor).
  const apiGrup = new THREE.Group();
  apiGrup.position.set(-0.12, yAtasKotak + 0.145, zBelakang + 0.10);
  g.add(apiGrup);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    kerucut(apiGrup, 0.016, 0.055, 6, 0x38bdf8, Math.cos(a) * 0.07, 0.025, Math.sin(a) * 0.07,
      { opacity: 0.85, emissive: 0x0369a1 });
  }
  apiGrup.visible = false;
  g.userData.apiKompor = apiGrup;
  // Panci kecil di atas kompor
  tabung(g, 0.115, 0.105, 0.13, 14, baja, -0.12, yAtasKotak + 0.25, zBelakang + 0.10);
  tabung(g, 0.12, 0.12, 0.02, 14, bajaGelap, -0.12, yAtasKotak + 0.32, zBelakang + 0.10);
  bola(g, 0.028, 8, 6, 0x374151, -0.12, yAtasKotak + 0.35, zBelakang + 0.10);
  // Tabung gas kecil di sudut meja
  tabung(g, 0.075, 0.075, 0.24, 12, 0x16a34a, 0.17, yAtasKotak + 0.19, zBelakang + 0.16);
  tabung(g, 0.03, 0.03, 0.05, 8, 0x374151, 0.17, yAtasKotak + 0.33, zBelakang + 0.16);
  taliAntara(0.17, yAtasKotak + 0.34, zBelakang + 0.16, -0.05, yAtasKotak + 0.12, zBelakang + 0.12, 0.010, 0x1f2937);
  // Tumpukan mangkok + sendok di meja belakang
  for (let m = 0; m < 4; m++) {
    tabung(g, 0.085, 0.055, 0.045, 12, m % 2 ? 0xf8fafc : 0xdbeafe, 0.16, yAtasKotak + 0.09 + m * 0.034, zBelakang - 0.14);
  }
  // Laci & pintu kompor di sisi kanan kotak belakang (seperti foto)
  kotak(g, 0.03, 0.30, 0.40, logamTerang, 0.28, yAtasKotak - 0.30, zBelakang);
  kotak(g, 0.035, 0.035, 0.30, logamGelap, 0.29, yAtasKotak - 0.20, zBelakang);
  bola(g, 0.028, 8, 6, 0xdc2626, 0.30, yAtasKotak - 0.30, zBelakang);        // kenop laci merah
  kotak(g, 0.03, 0.34, 0.40, logamGelap, 0.28, yAtasKotak - 0.64, zBelakang);
  for (let i = 0; i < 3; i++) {
    kotak(g, 0.035, 0.025, 0.30, 0x1f2937, 0.29, yAtasKotak - 0.55 - i * 0.09, zBelakang); // celah udara kompor
  }
  bola(g, 0.026, 8, 6, 0x111827, 0.30, yAtasKotak - 0.64, zBelakang + 0.14);  // kenop kompor
  // Gunting oranye tergantung di sisi kotak belakang
  const xGunting = 0.31, yGunting = yAtasKotak - 0.12, zGunting = zBelakang + 0.20;
  for (const s of [-1, 1]) {
    const bilah = kotak(g, 0.012, 0.16, 0.028, baja, xGunting, yGunting - 0.08, zGunting + s * 0.018);
    if (bilah && bilah.rotation) bilah.rotation.x = s * 0.16;
    const peg = cincin(g, 0.032, 0.011, 6, 12, 0xf97316, xGunting, yGunting + 0.035, zGunting + s * 0.038);
    if (peg && peg.rotation) peg.rotation.y = Math.PI / 2;
  }
  bola(g, 0.014, 8, 6, 0x374151, xGunting, yGunting, zGunting);
  // Rak botol saus di ujung belakang (merah, putih, oranye seperti foto)
  const zRak = zBelakang - 0.36, yRak = yAtasKotak - 0.28;
  kotak(g, 0.46, 0.035, 0.20, logamGelap, 0, yRak - 0.16, zRak);
  kotak(g, 0.46, 0.16, 0.03, logam, 0, yRak - 0.07, zRak - 0.10);
  for (const sx of [-1, 1]) kotak(g, 0.03, 0.16, 0.20, logam, sx * 0.22, yRak - 0.07, zRak);
  taliAntara(-0.20, yRak + 0.02, zRak + 0.08, -0.20, yAtasKotak - 0.02, zBelakang - 0.27, 0.008, logamGelap);
  taliAntara(0.20, yRak + 0.02, zRak + 0.08, 0.20, yAtasKotak - 0.02, zBelakang - 0.27, 0.008, logamGelap);
  const botolSaus = (x, warna, warnaTutup, teks) => {
    tabung(g, 0.045, 0.050, 0.20, 12, warna, x, yRak - 0.04, zRak);
    kerucut(g, 0.032, 0.09, 10, warnaTutup, x, yRak + 0.10, zRak);
    tabung(g, 0.012, 0.012, 0.035, 8, warnaTutup, x, yRak + 0.16, zRak);
    const label = kanvas(g, 0.062, 0.085, '#f8fafc', (ctx, w, h) => {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, 16);
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 25px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(teks, w / 2, h / 2 + 8);
    }, x, yRak - 0.05, zRak - 0.052, [96, 128]);
    if (label && label.rotation) label.rotation.y = Math.PI;
  };
  botolSaus(-0.15, 0xdc2626, 0x991b1b, 'SAUS');    // saus sambal merah
  botolSaus(-0.05, 0xf8fafc, 0xe2e8f0, 'MAYO');    // mayones/putih
  botolSaus(0.05, 0xf97316, 0x7c2d12, 'PEDAS');    // saus oranye
  botolSaus(0.15, 0x451a03, 0xdc2626, 'KECAP');    // kecap
  // Botol kecil + sumpit di rak
  tabung(g, 0.026, 0.028, 0.12, 8, 0xdc2626, 0.20, yRak - 0.08, zRak + 0.05);
  for (let i = 0; i < 3; i++) {
    taliAntara(-0.20 + i * 0.015, yRak - 0.14, zRak + 0.05, -0.19 + i * 0.015, yRak + 0.10, zRak + 0.03, 0.005, 0xd6a35c);
  }

  g.userData.adalahPikulanPedagang = true;
  g.userData.jenisPikulan = 'cuanki';
}, { tipe: 'peralatan' });

// Mangkok cuanki nyata di tangan kiri penjual saat melayani
tambahProperti('mangkokCuanki', (g, opsi, { THREE, kotak, tabung, bola }) => {
  tabung(g, 0.105, 0.062, 0.075, 16, 0xf8fafc, 0, 0, 0);
  tabung(g, 0.108, 0.108, 0.016, 16, 0x2563eb, 0, 0.038, 0);       // lis biru mangkok ayam
  tabung(g, 0.092, 0.092, 0.014, 16, 0xf59e0b, 0, 0.042, 0);       // kuah kaldu
  for (let i = 0; i < 5; i++) {
    const a = i * 2.5;
    bola(g, 0.030, 8, 6, i % 2 ? 0xfef3c7 : 0xd97706, Math.cos(a) * 0.045, 0.055, Math.sin(a) * 0.045);
  }
  bola(g, 0.020, 8, 6, 0x16a34a, 0.02, 0.06, -0.02);                 // taburan seledri
  const uapOpt = { opacity: 0.30, depthWrite: false, side: THREE.DoubleSide };
  for (let i = 0; i < 3; i++) {
    bola(g, 0.030 + i * 0.012, 8, 6, 0xf8fafc, Math.sin(i * 2.1) * 0.025, 0.11 + i * 0.07, 0, uapOpt);
  }
  // Sendok bebek di mangkok
  const gagang = kotak(g, 0.018, 0.012, 0.13, 0xf8fafc, 0.07, 0.07, 0.05);
  if (gagang && gagang.rotation) gagang.rotation.set(-0.5, 0.5, 0);
}, { tipe: 'peralatan' });
