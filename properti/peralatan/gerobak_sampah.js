// Properti Gerobak Sampah Dorong ('gerobakSampah', untuk Pekerja Penarik Sampah)
// Bak baja berusuk + bibir penguat, sekat pilah, kantong sampah membulat terpilah,
// botol/kardus muatan, rangka bawah, stang dorong bergrip karet, kaki penyangga beralas,
// roda berjari-jari dengan hub + as, spakbor lengkung, signage "SAMPAH" + reflektor.
tambahProperti('gerobakSampah', (g, opsi, { kotak, tabung, bola, cincin, kanvas }) => {
  const bak = opsi.warna || 0x15803d;
  const bakTua = 0x14532d;
  const rangka = 0x1e293b;
  const baja = 0x94a3b8;
  const kuning = 0xeab308;

  // Rangka bawah + as roda
  for (const sx of [-0.38, 0.38]) kotak(g, 0.07, 0.09, 1.42, rangka, sx, 0.34, 0);
  kotak(g, 0.84, 0.07, 0.07, rangka, 0, 0.34, 0.52);
  kotak(g, 0.84, 0.07, 0.07, rangka, 0, 0.34, -0.52);
  const as = tabung(g, 0.03, 0.03, 1.22, 8, baja, 0, 0.32, 0);
  as.rotation.z = Math.PI / 2;

  // Bak: dinding berusuk, bibir penguat, lantai, sekat pilah
  kotak(g, 0.96, 0.10, 1.38, bakTua, 0, 0.40, 0); // lantai bak
  for (const sx of [-1, 1]) {
    kotak(g, 0.06, 0.52, 1.38, bak, sx * 0.46, 0.68, 0); // dinding samping
    for (let rz = -0.56; rz <= 0.57; rz += 0.28) kotak(g, 0.05, 0.50, 0.09, bakTua, sx * 0.50, 0.68, rz); // rusuk
    kotak(g, 0.08, 0.07, 1.44, kuning, sx * 0.48, 0.96, 0); // bibir samping
    const pl = kanvas(g, 0.92, 0.30, '#14532d', (ctx, cw, ch) => {
      ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, cw, 8); ctx.fillRect(0, ch - 8, cw, 8);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SAMPAH', cw / 2, ch * 0.54);
    }, sx * 0.54, 0.68, 0, [256, 84]);
    pl.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    kotak(g, 0.04, 0.10, 0.16, 0xdc2626, sx * 0.52, 0.48, -0.62, { emissive: 0x7f1d1d }); // reflektor
  }
  for (const sz of [-1, 1]) {
    kotak(g, 0.96, 0.52, 0.06, bak, 0, 0.68, sz * 0.67); // dinding ujung
    for (let rx = -0.32; rx <= 0.33; rx += 0.32) kotak(g, 0.09, 0.50, 0.05, bakTua, rx, 0.68, sz * 0.71);
    kotak(g, 1.02, 0.07, 0.08, kuning, 0, 0.96, sz * 0.69); // bibir ujung
  }
  kotak(g, 0.88, 0.44, 0.05, bakTua, 0, 0.70, 0.02); // sekat pilah tengah
  kotak(g, 0.86, 0.40, 1.26, 0x0f172a, 0, 0.66, 0); // ruang dalam gelap

  // Muatan: kantong membulat terpilah + botol + kardus
  const kantong = (warna, x, y, z, s) => {
    const k = bola(g, 0.21, 10, 8, warna, x, y, z);
    k.scale.set(s, s * 0.82, s * 1.15);
    const ikat = tabung(g, 0.045, 0.07, 0.10, 8, warna, x, y + 0.17 * s, z);
    ikat.rotation.z = 0.3;
  };
  kantong(0x16a34a, -0.20, 0.90, 0.34, 1.0); // organik
  kantong(0x2563eb, 0.20, 0.88, 0.30, 0.92); // plastik
  kantong(0x1f2937, -0.18, 0.88, -0.34, 0.95); // residu
  kantong(0xeab308, 0.22, 0.86, -0.38, 0.85); // kertas
  for (let i = 0; i < 3; i++) { // botol plastik mencuat
    const botol = tabung(g, 0.035, 0.045, 0.22, 8, [0x38bdf8, 0xa3e635, 0xf8fafc][i], -0.05 + i * 0.12, 1.00, -0.12 + (i % 2) * 0.14, { opacity: 0.75, depthWrite: false });
    botol.rotation.z = 0.35 - i * 0.3;
    tabung(g, 0.02, 0.02, 0.05, 6, 0xdc2626, -0.05 + i * 0.12 - Math.sin(botol.rotation.z) * 0.12, 1.12, -0.12 + (i % 2) * 0.14);
  }
  const kardus = kotak(g, 0.42, 0.26, 0.34, 0xb45309, 0.05, 0.98, 0.52);
  kardus.rotation.y = 0.25;
  kotak(g, 0.44, 0.04, 0.36, 0x92400e, 0.05, 1.12, 0.52).rotation.y = 0.25;

  // Stang dorong bergrip + kaki penyangga beralas
  for (const sx of [-0.40, 0.40]) {
    const gag = tabung(g, 0.026, 0.026, 0.78, 8, rangka, sx, 0.80, -0.98);
    gag.rotation.x = Math.PI / 2 - 0.20;
    const penopang = tabung(g, 0.02, 0.02, 0.55, 6, rangka, sx, 0.52, -0.82);
    penopang.rotation.x = 0.65;
    tabung(g, 0.024, 0.024, 0.40, 6, rangka, sx, 0.20, 0.50); // kaki depan
    kotak(g, 0.14, 0.04, 0.20, rangka, sx, 0.02, 0.50); // alas kaki
  }
  const peg = tabung(g, 0.027, 0.027, 0.92, 8, baja, 0, 0.88, -1.32);
  peg.rotation.z = Math.PI / 2;
  for (const sx of [-0.34, 0.34]) { // grip karet
    const grip = tabung(g, 0.038, 0.038, 0.26, 8, 0x11151b, sx, 0.88, -1.32);
    grip.rotation.z = Math.PI / 2;
  }

  // Roda berjari-jari + hub + spakbor lengkung
  for (const sx of [-0.56, 0.56]) {
    const ban = cincin(g, 0.28, 0.05, 8, 18, 0x1a1e24, sx, 0.32, 0);
    ban.rotation.y = Math.PI / 2;
    const pelek = cincin(g, 0.235, 0.02, 6, 18, baja, sx, 0.32, 0);
    pelek.rotation.y = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const jari = kotak(g, 0.018, 0.46, 0.018, baja, sx, 0.32, 0);
      jari.rotation.x = a;
    }
    const hub = tabung(g, 0.065, 0.065, 0.10, 10, 0xdbe4ee, sx, 0.32, 0);
    hub.rotation.z = Math.PI / 2;
    bola(g, 0.04, 8, 6, kuning, sx + (sx > 0 ? 0.06 : -0.06), 0.32, 0); // tutup hub
    const spakbor = cincin(g, 0.35, 0.035, 6, 12, bakTua, sx, 0.34, 0, Math.PI * 0.85);
    spakbor.rotation.y = Math.PI / 2;
    spakbor.rotation.x = Math.PI * 0.08;
    spakbor.scale.set(1, 1, 2.2);
  }
}, { tipe: 'peralatan' });
