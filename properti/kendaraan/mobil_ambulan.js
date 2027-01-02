// Properti Mobil Ambulan gawat darurat: identifikasi queue anti-templating —
// kendaraan evakuasi pasien bertandu dengan kru medis, oksigen, infus, dan
// monitor/defibrilator. Siluet lahir dari tugas itu: pintu geser kru hanya di
// sisi masuk, kompartemen oksigen hanya di sisi seberang, rel pengunci tandu
// + pijakan muat belakang, pod AC kabin pasien, lampu adegan samping, speaker
// sirine di gril, chevron reflektif pintu belakang. Bukan panel/ventilasi
// helper seragam kendaraan lain. Kabin tinggi anti-tembus kepala supir,
// lightbar merah-biru, pintu belakang ganda, roda kompatibel putarRodaMobil.

tambahProperti('mobilAmbulan', (g, opsi, { THREE, kotak, tabung, cincin, kanvas }) => {
  const putih = opsi.warna || 0xf8fafc;
  const merah = 0xdc2626;
  const kuning = 0xfacc15;
  const gelap = 0x181c22;
  const abu = 0x2b3340;
  const perak = 0xd8dee4;
  const kacaOpt = { opacity: 0.34, depthWrite: false, side: THREE.DoubleSide };

  const bodi = new THREE.Group();
  g.add(bodi);
  if (g.rotation) g.rotation.order = 'YXZ';

  // 1. Sasis lebar, lantai rendah kabin supir, bumper depan-belakang, & gril depan
  kotak(bodi, 2.26, 0.16, 5.76, gelap, 0, 0.38, 0);
  kotak(bodi, 2.34, 0.28, 0.34, abu, 0, 0.46, 2.80);
  kotak(bodi, 2.34, 0.28, 0.30, abu, 0, 0.46, -2.80);
  kotak(bodi, 1.42, 0.34, 0.08, 0x0f172a, 0, 0.72, 2.91);
  // Speaker sirine/PA kembar menembus gril: pengeras suara evakuasi, bukan
  // ventilasi generik. Kerucut + cincin pelindung menghadap lalu lintas.
  const speakerSirineAmbulan = [];
  for (const sx of [-0.43, 0.43]) {
    const corong = tabung(bodi, 0.13, 0.075, 0.09, 18, gelap, sx, 0.72, 2.94);
    corong.rotation.x = Math.PI / 2;
    const bibir = cincin(bodi, 0.125, 0.018, 8, 20, merah, sx, 0.72, 2.99);
    const pusat = tabung(bodi, 0.045, 0.045, 0.03, 12, perak, sx, 0.72, 2.99);
    pusat.rotation.x = Math.PI / 2;
    speakerSirineAmbulan.push(corong, bibir, pusat);
  }
  kotak(bodi, 0.46, 0.07, 0.03, abu, 0, 0.72, 2.96); // jembatan antar-speaker

  // 2. Kap mesin depan & panel 'AMBULANS' + lampu utama LED
  kotak(bodi, 2.28, 0.64, 1.32, putih, 0, 0.88, 2.24);
  kotak(bodi, 2.22, 0.10, 1.34, merah, 0, 0.62, 2.24);
  kanvas(bodi, 1.48, 0.38, '#f8fafc', (ctx, cw, ch) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, cw, 16);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AMBULANS', cw / 2, ch * 0.58);
  }, 0, 1.06, 2.92, [260, 72]);

  const lampuDepan = [];
  for (const sx of [-0.88, 0.88]) {
    const ld = kotak(bodi, 0.36, 0.18, 0.06, 0xfef08a, sx, 0.84, 2.91, { emissive: 0x3b4858 });
    lampuDepan.push(ld);
    kotak(bodi, 0.34, 0.06, 0.05, 0xf59e0b, sx, 0.70, 2.91);
  }

  // Lampu rem & lampu belakang kabin medis
  const lampuRem = [];
  for (const sx of [-0.98, 0.98]) {
    lampuRem.push(kotak(bodi, 0.16, 0.42, 0.06, 0xef4444, sx, 0.96, -2.91, { emissive: 0xb91c1c }));
  }

  // 3. Kabin pengemudi tinggi & lega (atap di y = 2.38 sehingga kepala & topi supir aman di dalam tanpa tembus!)
  kotak(bodi, 2.28, 0.12, 1.38, putih, 0, 2.38, 1.04); // atap kabin depan tinggi (ruang kepala 2.32m)
  for (const sx of [-1.06, 1.06]) {
    const pil = kotak(bodi, 0.11, 1.24, 0.11, gelap, sx, 1.74, 1.50);
    if (pil.rotation) pil.rotation.x = -0.26;
    kotak(bodi, 0.12, 1.26, 0.14, putih, sx, 1.72, 0.42);
  }
  const kacaDepan = kotak(bodi, 2.04, 1.10, 0.04, 0xbae6fd, 0, 1.78, 1.56, kacaOpt);
  if (kacaDepan.rotation) kacaDepan.rotation.x = -0.26;
  kotak(bodi, 2.08, 0.34, 0.44, 0x1e293b, 0, 1.12, 1.46); // dasbor

  // Jok supir & setir nyaman
  const kursiSupirGrup = new THREE.Group();
  kursiSupirGrup.position.set(0.52, 0.44, 0.86);
  bodi.add(kursiSupirGrup);
  kotak(kursiSupirGrup, 0.50, 0.14, 0.48, abu, 0, 0.08, 0);
  kotak(kursiSupirGrup, 0.50, 0.68, 0.10, abu, 0, 0.44, -0.20);
  const stir = new THREE.Group();
  stir.position.set(0.52, 1.24, 1.26);
  if (stir.rotation) stir.rotation.x = 0.46;
  bodi.add(stir);
  cincin(stir, 0.19, 0.024, 8, 18, gelap, 0, 0, 0);

  // Pintu kabin pengemudi berengsel tinggi kiri & kanan
  const buatPintuCab = (sx, arah) => {
    const engsel = new THREE.Group();
    engsel.position.set(sx * 1.12, 0.94, 1.46);
    bodi.add(engsel);
    kotak(engsel, 0.08, 0.68, 1.02, putih, 0, 0, -0.51);
    kotak(engsel, 0.09, 0.16, 1.02, merah, 0, -0.14, -0.51);
    kotak(engsel, 0.04, 0.72, 0.86, 0xbae6fd, 0, 0.72, -0.51, kacaOpt);
    kotak(engsel, 0.07, 0.10, 1.02, putih, 0, 1.14, -0.51);
    kotak(engsel, 0.07, 0.74, 0.08, gelap, 0, 0.72, -0.98);
    return { engsel, arah, sudutMaks: 1.05, progres: 0, target: 0 };
  };
  const pintuKiri = buatPintuCab(1, 1);
  const pintuKanan = buatPintuCab(-1, -1);

  // Spion tandu lebar: lengan keluar dari pilar A lalu cermin tegak besar
  // agar supir melihat sudut boks pasien saat mundur ke IGD.
  const spionAmbulan = [];
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.24, 0.045, 0.045, gelap, sx * 1.10, 2.12, 1.48);
    kotak(bodi, 0.045, 0.34, 0.045, gelap, sx * 1.20, 1.96, 1.48);
    const rumahSpion = kotak(bodi, 0.07, 0.42, 0.20, gelap, sx * 1.20, 1.78, 1.48);
    const kacaSpion = kotak(bodi, 0.025, 0.36, 0.16, 0xbfe3f2, sx * 1.20, 1.78, 1.37,
      { opacity: 0.82, depthWrite: false });
    spionAmbulan.push(rumahSpion, kacaSpion);
  }

  // 4. Boks kabin medis belakang besar & tinggi (ruang tandu luas) + tanda palang merah + AMBULANS
  kotak(bodi, 2.38, 0.12, 3.34, 0x334155, 0, 0.50, -1.24); // lantai kabin belakang
  kotak(bodi, 2.40, 0.16, 3.36, putih, 0, 2.66, -1.24);    // atap tinggi kabin medis
  kotak(bodi, 2.40, 0.56, 0.08, putih, 0, 2.36, 0.40);     // sekat atas kabin
  for (const sx of [-1.15, 1.15]) {
    kotak(bodi, 0.08, 2.10, 3.32, putih, sx, 1.58, -1.24);
    kotak(bodi, 0.09, 0.22, 3.32, merah, sx, 1.06, -1.24);
    kotak(bodi, 0.09, 0.10, 3.32, kuning, sx, 0.88, -1.24);
    kotak(bodi, 0.04, 0.56, 1.50, 0x1e293b, sx * 1.02, 1.84, -1.30, { opacity: 0.72, depthWrite: false });
    // Tanda Palang Merah samping
    const tx = sx * 1.045;
    kotak(bodi, 0.02, 0.16, 0.54, merah, tx, 1.44, -2.42);
    kotak(bodi, 0.02, 0.54, 0.16, merah, tx, 1.44, -2.42);
  }
  // Asimetri fungsi evakuasi: sisi +X adalah sisi naik kru (pintu geser),
  // sisi -X adalah sisi servis oksigen. Kedua sisi sengaja tidak kembar.
  const pintuGeserKruAmbulan = new THREE.Group();
  pintuGeserKruAmbulan.position.set(1.205, 0, 0.02);
  bodi.add(pintuGeserKruAmbulan);
  kotak(pintuGeserKruAmbulan, 0.025, 1.68, 0.84, 0xeef6f8, 0, 1.42, 0);
  kotak(pintuGeserKruAmbulan, 0.035, 0.50, 0.62, 0x17384a, 0.006, 1.94, 0,
    { opacity: 0.78, depthWrite: false });
  kotak(pintuGeserKruAmbulan, 0.04, 0.07, 0.88, merah, 0.008, 1.06, 0);
  kotak(pintuGeserKruAmbulan, 0.04, 0.05, 0.88, kuning, 0.008, 0.88, 0);
  kotak(pintuGeserKruAmbulan, 0.05, 0.28, 0.055, gelap, 0.02, 1.38, 0.34); // gagang tarik
  // Rel geser memanjang ke belakang di atas jendela kabin + dua roller.
  const relPintuGeserAmbulan = kotak(bodi, 0.045, 0.055, 1.72, abu, 1.21, 2.18, -0.78);
  for (const rz of [-0.28, -1.22]) {
    const roller = tabung(bodi, 0.045, 0.045, 0.04, 12, gelap, 1.22, 2.18, rz);
    roller.rotation.z = Math.PI / 2;
  }
  kotak(bodi, 0.16, 0.07, 0.82, abu, 1.15, 0.50, 0.02); // pijakan naik kru
  for (let i = 0; i < 5; i++) kotak(bodi, 0.17, 0.025, 0.045, gelap, 1.15, 0.545, -0.28 + i * 0.15);
  // Bintang Kehidupan biru enam ujung pada daun pintu geser.
  const bintangKehidupanAmbulan = new THREE.Group();
  bintangKehidupanAmbulan.position.set(1.235, 1.34, -0.08);
  bodi.add(bintangKehidupanAmbulan);
  for (const sudut of [0, Math.PI / 3, -Math.PI / 3]) {
    const lengan = kotak(bintangKehidupanAmbulan, 0.025, 0.52, 0.14, 0x1769c2, 0, 0, 0);
    lengan.rotation.x = sudut;
  }
  kotak(bintangKehidupanAmbulan, 0.03, 0.20, 0.045, putih, 0.004, 0, 0); // tongkat tengah

  // Kompartemen oksigen sisi seberang: hatch rendah berengsel bawah, celah
  // pelepas tekanan, kait putar, dan label O2 hijau di dekat palang merah.
  const kompartemenOksigenAmbulan = new THREE.Group();
  kompartemenOksigenAmbulan.position.set(-1.205, 0.72, -2.38);
  bodi.add(kompartemenOksigenAmbulan);
  kotak(kompartemenOksigenAmbulan, 0.03, 0.48, 0.78, 0xe8f3ee, 0, 0, 0);
  kotak(kompartemenOksigenAmbulan, 0.04, 0.05, 0.82, 0x0f766e, -0.004, 0.25, 0);
  kotak(kompartemenOksigenAmbulan, 0.04, 0.05, 0.82, 0x0f766e, -0.004, -0.25, 0);
  for (let i = 0; i < 3; i++)
    kotak(kompartemenOksigenAmbulan, 0.04, 0.035, 0.46, gelap, -0.008, -0.12 + i * 0.09, -0.08);
  const kaitOksigen = tabung(kompartemenOksigenAmbulan, 0.055, 0.055, 0.04, 12, perak, -0.025, 0.10, 0.28);
  kaitOksigen.rotation.z = Math.PI / 2;
  const labelOksigen = kanvas(kompartemenOksigenAmbulan, 0.34, 0.20, '#0f766e', (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('O2', cw / 2, ch / 2);
  }, -0.025, 0.10, -0.10, [128, 76]);
  labelOksigen.rotation.y = -Math.PI / 2;

  // Lampu adegan (scene light) tinggi di kedua sisi boks pasien untuk
  // menerangi area tandu saat evakuasi malam; lensa miring ke tanah.
  const lampuAdeganAmbulan = [];
  for (const sx of [-1, 1]) for (const lz of [-0.16, -2.34]) {
    kotak(bodi, 0.07, 0.08, 0.24, gelap, sx * 1.20, 2.52, lz);
    const lensa = kotak(bodi, 0.045, 0.15, 0.30, 0xfff2b8, sx * 1.22, 2.43, lz,
      { emissive: 0x8a6d1f });
    lensa.rotation.z = sx * 0.28;
    lampuAdeganAmbulan.push(lensa);
  }
  for (const sx of [-1, 1]) {
    const kS = kanvas(bodi, 1.64, 0.34, '#f8fafc', (ctx, cw, ch) => {
      ctx.fillStyle = '#0f766e';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AMBULANS 118', cw / 2, ch / 2);
    }, sx * 1.21, 2.38, -1.24, [256, 68]);
    if (kS.rotation) kS.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  // Ruang jangkar tandu medis & bangku duduk Tim Medis di dalam kabin belakang
  const slotTandu = new THREE.Group();
  slotTandu.position.set(0, 0.58, -1.28);
  bodi.add(slotTandu);
  for (const sx of [-0.84, 0.84]) {
    kotak(bodi, 0.36, 0.10, 1.85, abu, sx, 0.78, -1.30);
    kotak(bodi, 0.08, 0.34, 1.85, 0x334155, sx + (sx > 0 ? 0.16 : -0.16), 0.96, -1.30);
  }

  // Rel lantai + pengunci roda tandu: jalur lurus dari pintu belakang ke
  // slotTandu, bukan lantai boks kosong.
  const relTanduAmbulan = [];
  for (const sx of [-0.30, 0.30]) {
    relTanduAmbulan.push(kotak(bodi, 0.07, 0.045, 2.34, perak, sx, 0.585, -1.48));
    for (const rz of [-0.55, -1.48, -2.42])
      kotak(bodi, 0.13, 0.035, 0.10, abu, sx, 0.565, rz);
  }
  kotak(bodi, 0.72, 0.07, 0.10, merah, 0, 0.62, -2.58); // palang pengunci ujung tandu
  // Tabung oksigen hijau terikat tegak di dinding kiri depan kabin pasien.
  const tabungOksigenAmbulan = new THREE.Group();
  tabungOksigenAmbulan.position.set(-0.94, 0.58, -0.18);
  bodi.add(tabungOksigenAmbulan);
  tabung(tabungOksigenAmbulan, 0.13, 0.13, 0.92, 16, 0x15803d, 0, 0.46, 0);
  tabung(tabungOksigenAmbulan, 0.055, 0.10, 0.16, 12, perak, 0, 0.99, 0);
  kotak(tabungOksigenAmbulan, 0.30, 0.07, 0.30, gelap, 0, 0.55, 0); // sabuk pengikat
  // Monitor/defibrilator terpasang di dinding kanan menghadap tandu.
  const monitorDefibAmbulan = new THREE.Group();
  monitorDefibAmbulan.position.set(1.02, 1.58, -0.72);
  monitorDefibAmbulan.rotation.y = -Math.PI / 2;
  bodi.add(monitorDefibAmbulan);
  kotak(monitorDefibAmbulan, 0.52, 0.40, 0.10, 0xf1f5f9, 0, 0, 0);
  const layarEkg = kanvas(monitorDefibAmbulan, 0.42, 0.27, '#06251d', (ctx, cw, ch) => {
    ctx.strokeStyle = '#35f2a6'; ctx.lineWidth = 7; ctx.beginPath();
    ctx.moveTo(8, ch * 0.58); ctx.lineTo(cw * 0.30, ch * 0.58);
    ctx.lineTo(cw * 0.40, ch * 0.25); ctx.lineTo(cw * 0.50, ch * 0.82);
    ctx.lineTo(cw * 0.60, ch * 0.58); ctx.lineTo(cw - 8, ch * 0.58); ctx.stroke();
    ctx.fillStyle = '#ffdf6b'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('118', cw * 0.72, ch * 0.34);
  }, 0, 0.02, 0.056, [220, 140]);
  kotak(monitorDefibAmbulan, 0.34, 0.07, 0.04, merah, 0, -0.26, 0.03);
  // Rel plafon + dua gantungan kantong infus di atas posisi tandu.
  const gantunganInfusAmbulan = [];
  kotak(bodi, 0.05, 0.04, 1.70, perak, 0.34, 2.50, -1.35);
  for (const iz of [-0.85, -1.65]) {
    tabung(bodi, 0.014, 0.014, 0.28, 8, perak, 0.34, 2.34, iz);
    const kantong = kotak(bodi, 0.16, 0.24, 0.045, 0xdbeafe, 0.34, 2.08, iz,
      { opacity: 0.78, depthWrite: false });
    gantunganInfusAmbulan.push(kantong);
  }

  // 5. Pintu belakang ganda berengsel (membuka ke luar saat memasukkan / mengeluarkan tandu)
  const buatPintuBelakang = (sx) => {
    const eng = new THREE.Group();
    eng.position.set(sx * 1.12, 1.56, -2.86);
    bodi.add(eng);
    const lebarD = 1.08;
    kotak(eng, lebarD, 1.98, 0.08, putih, -sx * lebarD * 0.5, 0, 0);
    kotak(eng, lebarD, 0.22, 0.09, merah, -sx * lebarD * 0.5, -0.46, 0);
    kotak(eng, lebarD, 0.10, 0.09, kuning, -sx * lebarD * 0.5, -0.64, 0);
    kotak(eng, lebarD * 0.65, 0.56, 0.04, 0xbae6fd, -sx * lebarD * 0.5, 0.44, -0.02, kacaOpt);
    kotak(eng, 0.26, 0.09, 0.10, merah, -sx * lebarD * 0.5, -0.14, -0.01);
    kotak(eng, 0.09, 0.26, 0.10, merah, -sx * lebarD * 0.5, -0.14, -0.01);
    // Chevron reflektif merah-kuning khusus pintu muat tandu (ikut engsel),
    // engsel luar terlihat, dan gagang pegangan vertikal di tepi tengah.
    const chevronBelakangAmbulan = [];
    for (let i = 0; i < 4; i++) {
      const strip = kotak(eng, 0.13, 0.42, 0.025, i % 2 ? kuning : merah,
        -sx * lebarD * 0.5 + (i - 1.5) * 0.24, -0.80, -0.07);
      strip.rotation.z = sx * 0.72;
      chevronBelakangAmbulan.push(strip);
    }
    for (const hy of [-0.72, 0.72])
      kotak(eng, 0.09, 0.20, 0.07, abu, -sx * 0.035, hy, -0.055);
    const pegangan = tabung(eng, 0.024, 0.024, 0.72, 10, perak, -sx * 0.94, -0.05, -0.11);
    for (const hy of [-0.36, 0.26])
      kotak(eng, 0.07, 0.06, 0.09, abu, -sx * 0.94, hy, -0.065);
    return { engsel: eng, sx, sudut: 0 };
  };
  const pintuBelakangKiri = buatPintuBelakang(1);
  const pintuBelakangKanan = buatPintuBelakang(-1);

  function aturPintuBelakang(progres = 0) {
    const p = Math.max(0, Math.min(1, progres));
    pintuBelakangKiri.sudut = p;
    pintuBelakangKanan.sudut = p;
    if (pintuBelakangKiri.engsel && pintuBelakangKiri.engsel.rotation) {
      pintuBelakangKiri.engsel.rotation.y = p * 1.85;
    }
    if (pintuBelakangKanan.engsel && pintuBelakangKanan.engsel.rotation) {
      pintuBelakangKanan.engsel.rotation.y = -p * 1.85;
    }
  }

  // Pijakan muat tandu berusuk di bumper belakang + plat nomor + knalpot
  // menyamping menjauhi jalur tandu dan kepet lumpur roda belakang.
  const pijakanMuatTanduAmbulan = kotak(bodi, 1.72, 0.07, 0.24, abu, 0, 0.63, -2.86);
  for (let i = 0; i < 9; i++)
    kotak(bodi, 0.055, 0.025, 0.20, gelap, -0.72 + i * 0.18, 0.675, -2.86);
  const platBelakang = kanvas(bodi, 0.52, 0.16, '#111827', (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('B 118 AMB', cw / 2, ch / 2);
  }, 0, 0.43, -2.965, [256, 80]);
  platBelakang.rotation.y = Math.PI;
  const knalpot = tabung(bodi, 0.055, 0.055, 0.34, 12, abu, -0.92, 0.30, -2.78);
  knalpot.rotation.x = Math.PI / 2;
  for (const sx of [-1.08, 1.08])
    kotak(bodi, 0.30, 0.42, 0.035, gelap, sx, 0.30, -2.31);

  // Pod AC kabin pasien di atap boks: rumah rendah berundak, kipas bundar
  // di atas, dan selang kondensat turun di sudut belakang kanan.
  const podAcMedisAmbulan = new THREE.Group();
  podAcMedisAmbulan.position.set(0, 2.74, -1.62);
  bodi.add(podAcMedisAmbulan);
  kotak(podAcMedisAmbulan, 1.18, 0.13, 1.48, 0xe8eef2, 0, 0.065, 0);
  kotak(podAcMedisAmbulan, 0.92, 0.09, 1.16, putih, 0, 0.165, 0);
  const kipasAc = tabung(podAcMedisAmbulan, 0.34, 0.34, 0.035, 24, abu, 0, 0.225, -0.18);
  for (const r of [0.13, 0.23, 0.32]) {
    const ring = cincin(podAcMedisAmbulan, r, 0.012, 6, 24, gelap, 0, 0.247, -0.18);
    ring.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 5; i++)
    kotak(podAcMedisAmbulan, 0.70, 0.025, 0.035, abu, 0, 0.10, 0.48 + i * 0.055);
  tabung(bodi, 0.018, 0.018, 1.55, 8, 0x94a3b8, 1.17, 1.92, -2.72); // drain kondensat
  // Antena radio + puck GPS di atap depan boks, terpisah dari lightbar.
  tabung(bodi, 0.012, 0.018, 0.52, 8, gelap, -0.92, 2.98, -0.28);
  tabung(bodi, 0.11, 0.13, 0.06, 14, putih, 0.78, 2.77, -0.30);

  // 6. Lightbar Sirine Merah-Biru di atap kabin tinggi
  kotak(bodi, 1.56, 0.07, 0.34, gelap, 0, 2.75, 0.16);
  const lampuSirineMerah = kotak(bodi, 0.56, 0.14, 0.28, 0xef4444, -0.42, 2.84, 0.16, { emissive: 0x450a0a });
  const lampuSirineBiru = kotak(bodi, 0.56, 0.14, 0.28, 0x3b82f6, 0.42, 2.84, 0.16, { emissive: 0x172554 });
  kotak(bodi, 0.28, 0.14, 0.28, 0xf8fafc, 0, 2.84, 0.16, { emissive: 0x334155 });

  let sirineAktif = false;
  function aturSirine(aktif) {
    sirineAktif = !!aktif;
    if (!sirineAktif) perbaruiSirine(0);
  }
  function perbaruiSirine(waktu = 0) {
    const fase = sirineAktif ? Math.sin((waktu || 0) * 14) : 0;
    const nyalaMerah = sirineAktif && fase >= 0;
    const nyalaBiru = sirineAktif && fase < 0;
    if (lampuSirineMerah && lampuSirineMerah.material && lampuSirineMerah.material.emissive && typeof lampuSirineMerah.material.emissive.setHex === 'function') {
      lampuSirineMerah.material.emissive.setHex(nyalaMerah ? 0xff1e38 : 0x450a0a);
    }
    if (lampuSirineBiru && lampuSirineBiru.material && lampuSirineBiru.material.emissive && typeof lampuSirineBiru.material.emissive.setHex === 'function') {
      lampuSirineBiru.material.emissive.setHex(nyalaBiru ? 0x38bdf8 : 0x172554);
    }
  }

  // 7. 4 Roda 5-palang besar & independen kompatibel putarRodaMobil
  const rodaSemua = [];
  const rodaDepan = [];
  const rBan = 0.44;
  for (const [rz, depan] of [[1.92, true], [-1.78, false]]) {
    for (const rx of [-1.10, 1.10]) {
      const pivotBelok = new THREE.Group();
      pivotBelok.position.set(rx, rBan, rz);
      g.add(pivotBelok);
      const pivotPutar = new THREE.Group();
      pivotBelok.add(pivotPutar);

      const ban = tabung(pivotPutar, rBan, rBan, 0.28, 18, 0x171a20, 0, 0, 0);
      ban.rotation.z = Math.PI / 2;
      const velg = tabung(pivotPutar, rBan * 0.62, rBan * 0.62, 0.29, 14, perak, 0, 0, 0);
      velg.rotation.z = Math.PI / 2;
      const dop = tabung(pivotPutar, 0.09, 0.09, 0.30, 10, gelap, 0, 0, 0);
      dop.rotation.z = Math.PI / 2;
      for (let p = 0; p < 5; p++) {
        const pal = kotak(pivotPutar, 0.295, rBan * 1.12, 0.052, 0x475569, 0, 0, 0);
        pal.rotation.x = (p / 5) * Math.PI;
      }

      const dataRoda = { belok: pivotBelok, spin: pivotPutar, depan, sisi: rx > 0 ? 1 : -1 };
      rodaSemua.push(dataRoda);
      if (depan) rodaDepan.push(dataRoda);
    }
  }

  g.userData.mobilAmbulan = {
    bodi,
    slotTandu,
    slotKabinKru: [
      { x: -0.78, y: 0.42, z: -0.68, rotY: Math.PI / 2 },
      { x: 0.78, y: 0.42, z: -1.18, rotY: -Math.PI / 2 },
      { x: -0.78, y: 0.42, z: -1.68, rotY: Math.PI / 2 },
      { x: 0.78, y: 0.42, z: -1.88, rotY: -Math.PI / 2 }
    ],
    pintuBelakangKiri,
    pintuBelakangKanan,
    aturPintuBelakang,
    aturSirine,
    perbaruiSirine,
    isSirineAktif: () => sirineAktif
  };

  g.userData.kendaraan = {
    jenis: 'ambulan',
    nama: 'Mobil Ambulan',
    lebar: 2.46,
    panjang: 5.95,
    tinggi: 2.99, // pod AC kabin pasien (antena radio lentur di atasnya)
    massa: 2450,
    radiusRoda: rBan,
    panjangSumbu: 3.70,
    lebarSumbu: 2.20,
    kursiSupir: { x: 0.52, y: 0.36, z: 0.86 },
    titikMasuk: { x: 1.75, y: 0, z: 0.86 },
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
