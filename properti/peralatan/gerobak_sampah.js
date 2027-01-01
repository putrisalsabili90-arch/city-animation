// Properti Gerobak Sampah Dorong ('gerobakSampah', untuk Pekerja Penarik Sampah)
tambahProperti('gerobakSampah', (g, opsi, { kotak, tabung, cincin }) => {
  const bak = opsi.warna || 0x15803d;
  const rangka = 0x1e293b;
  const rodaW = 0x1a1e24;
  // Bak gerobak + bibir penguat + pegangan dorong belakang
  kotak(g, 0.96, 0.56, 1.38, bak, 0, 0.64, 0);
  kotak(g, 1.02, 0.08, 1.44, 0xeab308, 0, 0.94, 0);
  kotak(g, 0.88, 0.46, 1.28, 0x0f172a, 0, 0.72, 0); // ruang dalam gelap
  // Kantong sampah terpilah di dalam bak
  kotak(g, 0.36, 0.34, 0.44, 0x16a34a, -0.20, 0.92, 0.25);
  kotak(g, 0.34, 0.32, 0.42, 0x2563eb, 0.20, 0.90, -0.18);
  kotak(g, 0.32, 0.28, 0.38, 0x1f2937, -0.18, 0.88, -0.32);
  // Stang & pegangan dorong
  for (const sx of [-0.40, 0.40]) {
    const gag = tabung(g, 0.025, 0.025, 0.72, 6, rangka, sx, 0.78, -0.96);
    if (gag && gag.rotation) gag.rotation.x = Math.PI / 2 - 0.18;
    // Kaki penyangga depan
    tabung(g, 0.022, 0.022, 0.38, 6, rangka, sx, 0.19, 0.48);
  }
  const peg = tabung(g, 0.026, 0.026, 0.88, 8, 0xeab308, 0, 0.86, -1.28);
  if (peg && peg.rotation) peg.rotation.z = Math.PI / 2;
  // 2 Roda besar kanan & kiri
  for (const sx of [-0.55, 0.55]) {
    const r = cincin(g, 0.28, 0.045, 7, 14, rodaW, sx, 0.32, 0);
    if (r && r.rotation) r.rotation.y = Math.PI / 2;
    const hub = tabung(g, 0.06, 0.06, 0.08, 8, 0xdbe4ee, sx, 0.32, 0);
    if (hub && hub.rotation) hub.rotation.z = Math.PI / 2;
  }
}, { tipe: 'peralatan' });

