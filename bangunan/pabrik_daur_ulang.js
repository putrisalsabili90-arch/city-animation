// Bangunan Pabrik Daur Ulang Sampah — Pulau TPA Sampah khusus di timur (588, 108)
// Dilengkapi konveyor pemilah, 3 corong pilah (Organik/Plastik/Kertas), balok hasil daur ulang, & kantor kontrol.
tambahBangunan({
  nama: 'Pabrik Daur Ulang',
  tinggiPapan: 16,
  jenis: 'pabrikDaurUlang',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const x = 588, z = 108, w = 24, d = 16, h = 6.2;
    tambahUnit('pabrikDaurUlang', x, z, w, d, { tembus: true, tinggiDinding: h });
    tambahKolisi3D(x, -0.02, z + 1.0, 28, 0.14, 22, { kategori: 'lantai' });
    const meta = { punya3D: true };
    for (const [ox, oz, ow, od, oh] of [
      [0, -7.8, 23.0, 0.34, h], [-11.8, 0, 0.34, 14.8, h], [11.8, 0, 0.34, 14.8, h],
      [-7.8, 7.8, 7.6, 0.34, h], [7.8, 7.8, 7.6, 0.34, h],
      [0, -1.8, 12.0, 1.8, 1.6]
    ]) {
      rintangan.push([x + ox, z + oz, ow, od, meta]);
      tambahKolisi3D(x + ox, 0.1, z + oz, ow, oh, od, { kategori: 'bangunan' });
    }
    tambahKolisi3D(x, 4.2, z + 7.8, 7.4, h - 4.2, 0.34, { kategori: 'bangunan' });
  },
  buat(g, b, { THREE, kotak, kotakKaca, tabung, tulisan , sudutBevelHS, corniceHS, atapBertingkatHS, kolomHS, siripFasadHS, bukaanInsetHS }) {
    const dinding = 0xe2ece9;
    const hijau = 0x15803d;
    const baja = 0x1e293b;
    const h = 6.2;
    // 1. Apron beton & lantai produksi
    kotak(g, 28, 0.12, 22, 0x94a3b8, 0, 0.06, 1.0);
    kotak(g, 23.6, 0.05, 15.6, 0x64748b, 0, 0.13, 0);
    // 2. Dinding ber-plint hijau daur ulang & jendela industri
    kotak(g, 24, h, 0.34, dinding, 0, h / 2, -7.8);
    kotak(g, 0.34, h, 15.6, dinding, -11.8, h / 2, 0);
    kotak(g, 0.34, h, 15.6, dinding, 11.8, h / 2, 0);
    for (const sx of [-7.8, 7.8]) {
      kotak(g, 8.2, h, 0.34, dinding, sx, h / 2, 7.8);
      kotak(g, 8.3, 1.15, 0.38, hijau, sx, 0.62, 7.8);
      kotakKaca(g, 4.8, 1.8, 0.10, 0x7dd3fc, 0.42, sx, 4.0, 7.8);
    }
    kotak(g, 7.6, h - 4.2, 0.34, dinding, 0, 4.2 + (h - 4.2) / 2, 7.8);
    // Atap miring industri + lis hijau & skylight
    kotak(g, 25.0, 0.35, 17.0, 0x334155, 0, h + 0.18, 0);
    kotak(g, 25.2, 0.22, 17.2, hijau, 0, h + 0.42, 0);
    for (const sz of [-3.8, 3.8]) kotakKaca(g, 18.0, 0.18, 1.8, 0xbae6fd, 0.55, 0, h + 0.56, sz);
    sudutBevelHS(g, 24, 6.2, 16, 6.2/2, 0x14532d, { ukuran: 0.85 });
    corniceHS(g, 24+0.4, 16+0.4, 6.2+0.30, 0x14532d, { warnaAtas: 0xf8fafc });
    atapBertingkatHS(g, 24*0.58, 16*0.6, 6.2+1.0, 0x14532d, { warnaAlt: 0x94a3b8 });
    for (const px of [-24/2+1.2, -24/6, 24/6, 24/2-1.2]) kolomHS(g, px, 16/2+0.55, 6.2, 0xf8fafc, { radius: 0.24, warnaBasis: 0x14532d });
    siripFasadHS(g, 24-3, 6.2-1.6, 0, 6.2/2, 16/2+0.02, 9, 0x475569);
    for (const sx of [-1,1]) bukaanInsetHS(g, 3.8, 2.8, sx*(24/2+0.02), 3.0, 0, { rotY: sx*Math.PI/2, warnaBingkai: 0x14532d });
    tulisan(g, 'PABRIK DAUR ULANG', 10.6, '#14532d', 0, h + 1.35, 8.35);
    // 3. Mesin Konveyor Pemilah & 3 Corong (Organik Hijau, Plastik Kuning, Kertas Biru)
    kotak(g, 12.2, 0.95, 1.65, baja, 0, 0.62, -1.8);
    kotak(g, 11.8, 0.14, 1.25, 0x0f172a, 0, 1.14, -1.8);
    const corong = [[-3.8, 0x16a34a], [0, 0xeab308], [3.8, 0x2563eb]];
    for (const [cx, wr] of corong) {
      kotak(g, 2.2, 1.8, 2.1, wr, cx, 2.1, -3.6);
      kotak(g, 1.8, 0.6, 1.8, 0x334155, cx, 3.25, -3.6);
      // Tumpukan balok hasil daur ulang siap angkut
      kotak(g, 1.35, 1.0, 1.35, wr, cx, 0.65, 2.2);
      kotak(g, 1.35, 1.0, 1.35, wr, cx, 1.68, 2.2);
    }
    // 4. Cerobong filter udara & 2 silo pelet plastik
    for (const sx of [-9.0, -6.2]) {
      tabung(g, 1.05, 1.15, 4.6, 0xdbeafe, sx, 2.45, -10.5, 12);
      tabung(g, 1.12, 1.12, 0.35, hijau, sx, 4.8, -10.5, 12);
    }
    tabung(g, 0.42, 0.56, 5.2, baja, 9.2, h + 2.8, -4.5, 10);
    // Upgrade: signage zona, bak pilah luar, forklift & deret balok siap kirim
    tulisan(g, 'ZONA DAUR ULANG', 6.4, '#14532d', 0, 5.0, 8.0);
    const bakLuar = [['ORGANIK', 0x16a34a], ['PLASTIK', 0xeab308], ['KERTAS', 0x2563eb]];
    bakLuar.forEach(([nama, wr], i) => {
      const bx = -6.4 + i * 6.4;
      kotak(g, 2.4, 1.35, 2.0, wr, bx, 0.8, 10.6);
      kotak(g, 2.5, 0.16, 2.1, baja, bx, 1.55, 10.6);
      tulisan(g, nama, 2.0, '#1e293b', bx, 2.2, 11.68);
    });
    for (let i = 0; i < 8; i++) {
      kotak(g, 1.3, 0.95, 1.3, [0xeab308, 0x2563eb, 0x16a34a, 0xf8fafc][i % 4],
        -9.6 + (i % 4) * 1.55, 0.6 + Math.floor(i / 4) * 1.0, 13.6);
    }
    const fork = new THREE.Group(); fork.position.set(8.6, 0.12, 11.4); fork.rotation.y = 0.5; g.add(fork);
    kotak(fork, 1.15, 0.85, 2.1, 0xf59e0b, 0, 0.72, -0.2);
    kotak(fork, 1.05, 1.15, 1.05, 0x334155, 0, 1.72, -0.55);
    kotakKaca(fork, 0.9, 0.7, 0.08, 0x7dd3fc, 0.45, 0, 1.8, -0.02);
    for (const sx of [-0.5, 0.5]) {
      kotak(fork, 0.12, 2.5, 0.12, baja, sx, 1.35, 1.05);
      kotak(fork, 0.14, 0.08, 1.15, 0xdbe4ee, sx, 0.16, 1.65);
      for (const sz of [0.72, -0.85]) {
        const rf = tabung(fork, 0.34, 0.34, 0.26, 0x1a1e24, sx * 1.12, 0.34, sz);
        rf.rotation.z = Math.PI / 2;
      }
    }
    kotak(fork, 1.15, 0.85, 1.15, 0xeab308, 0, 0.68, 1.7); // balok plastik di garpu
    for (let fx = -12; fx <= 12; fx += 2.4) kotak(g, 0.09, 1.1, 0.09, 0x94a3b8, fx, 0.66, 15.4);
    kotak(g, 24.4, 0.1, 0.1, hijau, 0, 1.24, 15.4);
  }
});
