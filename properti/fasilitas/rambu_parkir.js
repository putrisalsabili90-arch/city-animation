// Properti fasilitas: Rambu Parkir — penanda zona parkir di tepi petak.
// Identifikasi (queue anti-templating #26): pengemudi harus membaca rambu
// SEBELUM masuk petak — huruf P, jenis kendaraan yang boleh parkir di zona
// ini, dan arah masuknya — dan rambu harus tetap terbaca malam hari dari
// lampu kendaraan (lembar reflektif), tidak roboh membahayakan saat
// tersenggol (sambungan lepas-bentur di pangkal tiang), dan papan aluminium
// tipisnya tidak melengkung diterpa angin. Blok helper seragam lama
// (flensa baut + panel servis umpak) dihapus; siluet lahir dari kerja
// rambu itu sendiri. Piktogram kendaraan mengikuti teks pemanggil agar
// nama zona dan kendaraan yang ditunjuk tidak bertolak belakang.
tambahProperti('rambuParkir', (g, opsi, { kotak, tabung, bola, kanvas }) => {
  const judul = (opsi.teks || 'PARKIR').toUpperCase();
  const sub = (opsi.sub || 'PENGUNJUNG').toUpperCase();
  // Jenis kendaraan dibaca dari teks zona itu sendiri: rambu MOTOR
  // bergambar motor, rambu PARKIR/MOBIL bergambar mobil.
  const zonaMotor = /MOTOR|RODA 2/.test(judul + ' ' + sub);
  const biru = 0x1e5ca8;
  const baja = 0xc3ccd4;
  const bajaGelap = 0x5b6672;
  const beton = 0x9aa1a9;
  const kuning = 0xf2b01e;
  const gelap = 0x232a31;
  const lod = (o, j = 120) => { if (o) { o.userData.jarakLOD = j; o.castShadow = false; } return o; };

  // 1. umpakHazardRambu: umpak beton rendah bertepi miring (air hujan
  //    mengalir turun, tidak menggenang di pangkal tiang) dengan strip
  //    hazard kuning-hitam di keempat muka setinggi bemper agar umpak
  //    terbaca pengemudi yang sedang mundur masuk petak.
  kotak(g, 0.46, 0.16, 0.46, beton, 0, 0.08, 0);
  const tudungUmpak = tabung(g, 0.17, 0.30, 0.12, 4, beton, 0, 0.22, 0);
  tudungUmpak.rotation.y = Math.PI / 4;
  for (let sisi = 0; sisi < 4; sisi++) {
    const a = sisi * Math.PI / 2;
    for (let k = -1; k <= 1; k++) {
      const strip = kotak(g, 0.11, 0.09, 0.015, k === 0 ? gelap : kuning,
        Math.sin(a) * 0.232 + Math.cos(a) * k * 0.14, 0.08,
        Math.cos(a) * 0.232 - Math.sin(a) * k * 0.14);
      strip.rotation.y = a;
      lod(strip, 110);
    }
  }

  // 2. sambunganLepasBenturRambu: pangkal tiang berupa kopling pendek
  //    berpin geser — bila tersenggol kendaraan, tiang lepas di titik ini
  //    dan jatuh rata, bukan patah tajam atau menyeret umpak.
  tabung(g, 0.075, 0.085, 0.14, 14, bajaGelap, 0, 0.33, 0);
  lod(tabung(g, 0.088, 0.088, 0.035, 14, kuning, 0, 0.405, 0), 110);
  const pinGeser = tabung(g, 0.016, 0.016, 0.20, 8, baja, 0, 0.33, 0);
  pinGeser.rotation.z = Math.PI / 2;
  lod(pinGeser, 100);
  for (const sx of [-1, 1]) lod(bola(g, 0.026, 8, 6, bajaGelap, sx * 0.105, 0.33, 0), 100);

  // 3. Tiang pipa galvanis berhenti di belakang papan (tidak menembus
  //    huruf P) + pitaReflektifTiangRambu biru-putih setinggi mata
  //    pengemudi duduk agar tiang terbaca malam sebelum papannya.
  tabung(g, 0.038, 0.044, 1.86, 12, baja, 0, 1.32, 0);
  lod(tabung(g, 0.047, 0.047, 0.16, 12, biru, 0, 1.18, 0), 130);
  lod(tabung(g, 0.047, 0.047, 0.07, 12, 0xf4f1e6, 0, 1.295, 0), 130);
  lod(tabung(g, 0.047, 0.047, 0.07, 12, 0xf4f1e6, 0, 1.065, 0), 130);

  // 4. pelatZonaRambu: pelat kecil di tiang mengulang jenis zona pada
  //    ketinggian pejalan kaki/petugas parkir yang memeriksa petak.
  const gambarZona = (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#1e5ca8'; ctx.fillRect(5, 5, cw - 10, ch - 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(zonaMotor ? 'ZONA MOTOR' : 'ZONA MOBIL', cw / 2, ch / 2 + 1);
  };
  for (const sz of [-1, 1]) {
    const pelat = kanvas(g, 0.34, 0.11, '#1e5ca8', gambarZona, 0, 1.52, sz * 0.052, [256, 80]);
    if (sz < 0) pelat.rotation.y = Math.PI;
    lod(pelat, 110);
  }
  kotak(g, 0.36, 0.13, 0.07, bajaGelap, 0, 1.52, 0);

  // 5. Papan aluminium: lipatanTepiPapanRambu (tepi papan dilipat ke
  //    belakang keliling agar kaku dan tidak tajam) + rusukPengakuPapanRambu
  //    dua rusuk horizontal di punggung papan menahan lengkung angin,
  //    diikat ke tiang dengan klemPitaPapanRambu — dua pita baja melingkari
  //    tiang ber-baut pengencang di belakang, bukan bracket tempel.
  kotak(g, 0.74, 0.74, 0.035, biru, 0, 2.34, 0.055);
  for (const sx of [-1, 1]) lod(kotak(g, 0.035, 0.74, 0.07, baja, sx * 0.365, 2.34, 0.043), 130);
  for (const sy of [-1, 1]) lod(kotak(g, 0.74, 0.035, 0.07, baja, 0, 2.34 + sy * 0.365, 0.043), 130);
  for (const ry of [2.14, 2.54]) {
    lod(kotak(g, 0.62, 0.055, 0.045, bajaGelap, 0, ry, 0.012), 120);
    const pita = tabung(g, 0.056, 0.056, 0.05, 14, bajaGelap, 0, ry, 0);
    lod(pita, 120);
    lod(kotak(g, 0.05, 0.05, 0.06, gelap, 0.075, ry, 0), 100);
    const bautKlem = tabung(g, 0.014, 0.014, 0.07, 6, baja, 0.075, ry, 0);
    bautKlem.rotation.x = Math.PI / 2;
    lod(bautKlem, 100);
  }
  // Tutup atas tiang di belakang papan: air tidak masuk pipa.
  lod(bola(g, 0.045, 10, 6, bajaGelap, 0, 2.26, 0), 110);

  // 6. Muka rambu lembar reflektif dua sisi: huruf P besar,
  //    piktogramKendaraanRambu sesuai zona, nama zona + keterangan, dan
  //    panahMasukRambu chevron ke bawah menunjuk petak di kaki rambu.
  //    Bintik prisma halus meniru lembar reflektif yang memantulkan
  //    lampu kendaraan malam hari.
  const gambarRambu = (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#1e5ca8'; ctx.fillRect(10, 10, cw - 20, ch - 20);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 22; y < ch - 14; y += 18)
      for (let x = 22 + ((y / 18) % 2) * 9; x < cw - 14; x += 18)
        ctx.fillRect(x, y, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('P', cw / 2, 66);
    // Piktogram kendaraan zona ini.
    ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (zonaMotor) {
      for (const wx of [78, 178]) {
        ctx.beginPath(); ctx.arc(wx, 140, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(wx, 140, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(78, 140); ctx.lineTo(112, 112); ctx.lineTo(146, 112);
      ctx.lineTo(166, 140); ctx.moveTo(146, 112); ctx.lineTo(178, 140);
      ctx.moveTo(160, 104); ctx.lineTo(172, 96); ctx.lineTo(184, 100);
      ctx.moveTo(96, 104); ctx.lineTo(122, 104);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(52, 146); ctx.lineTo(58, 122); ctx.lineTo(86, 118);
      ctx.lineTo(102, 100); ctx.lineTo(154, 100); ctx.lineTo(172, 118);
      ctx.lineTo(200, 124); ctx.lineTo(204, 146); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1e5ca8';
      ctx.fillRect(108, 106, 18, 12); ctx.fillRect(132, 106, 18, 12);
      for (const wx of [82, 176]) {
        ctx.beginPath(); ctx.arc(wx, 148, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(wx, 148, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e5ca8';
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px sans-serif';
    ctx.fillText(judul.slice(0, 12), cw / 2, 188);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(sub.slice(0, 16), cw / 2, 216);
    // Chevron panah masuk ke petak di bawah rambu.
    ctx.beginPath();
    ctx.moveTo(cw / 2 - 22, 232); ctx.lineTo(cw / 2, 246); ctx.lineTo(cw / 2 + 22, 232);
    ctx.lineWidth = 8; ctx.strokeStyle = '#ffd23e'; ctx.stroke();
  };
  kanvas(g, 0.68, 0.68, '#1e5ca8', gambarRambu, 0, 2.34, 0.076, [256, 256]);
  const sisiBelakang = kanvas(g, 0.68, 0.68, '#1e5ca8', gambarRambu, 0, 2.34, 0.034, [256, 256]);
  sisiBelakang.rotation.y = Math.PI;
});
