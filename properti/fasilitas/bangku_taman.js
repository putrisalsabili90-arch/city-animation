// Properti Bangku Taman Kayu & Rangka Besi (properti/fasilitas/bangku_taman.js)
tambahProperti('bangkuTaman', (g, opsi, { kotak, bautHS, lisHS }) => {
  const kayu = opsi.warnaKayu ?? 0x8f5d38;
  const besi = opsi.warnaBesi ?? 0x1e293b;
  const w = opsi.w ?? 2.0;
  // 2 kaki rangka besi cor + sandaran tangan
  for (const sx of [-w / 2 + 0.22, w / 2 - 0.22]) {
    kotak(g, 0.08, 0.44, 0.56, besi, sx, 0.22, 0);
    kotak(g, 0.08, 0.54, 0.08, besi, sx, 0.68, -0.24).rotation.x = -0.18;
    kotak(g, 0.08, 0.06, 0.46, besi, sx, 0.62, 0.02);
  }
  // 3 bilah dudukan & 2 bilah sandaran
  for (const dz of [-0.15, 0.0, 0.15]) {
    kotak(g, w, 0.055, 0.12, kayu, 0, 0.45, dz);
  }
  for (const dy of [0.68, 0.85]) {
    const s = kotak(g, w, 0.12, 0.05, kayu, 0, dy, -0.22 - (dy - 0.68) * 0.18);
    s.rotation.x = -0.18;
  }
  // Hard surface: baut bilah ke rangka + lis chamfer tepi depan dudukan
  for (const sx of [-w / 2 + 0.22, w / 2 - 0.22]) {
    for (const dz of [-0.15, 0.0, 0.15]) bautHS(g, sx, 0.485, dz, 0x94a3b8, 0.018).rotation.x = 0;
    bautHS(g, sx, 0.85, -0.225, 0x94a3b8, 0.018);
  }
  lisHS(g, w, kayu, 0, 0.435, 0.235, { tinggi: 0.05, dalam: 0.06, warnaAtas: 0xb07a4a });
}, { tipe: 'fasilitas' });

