// Bangunan Tempat Pembuangan Akhir (TPA Sampah) — Pulau TPA Sampah khusus di timur (536, 108)
// Dilengkapi gunungan sampah berlapis, dinding penahan beton, pagar keliling, pos timbang, & gerbang truk.
tambahBangunan({
  nama: 'TPA Sampah',
  tinggiPapan: 16,
  jenis: 'tpaSampah',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const x = 536, z = 108, w = 36, d = 28, h = 5.5;
    tambahUnit('tpaSampah', x, z, w, d, { tembus: true, tinggiDinding: h });
    tambahKolisi3D(x, -0.02, z, w, 0.14, d, { kategori: 'lantai' });
    const meta = { punya3D: true };
    for (const [ox, oz, ow, od, oh] of [
      [-17.6, 0.5, 0.5, d - 1.6, 2.2], [17.6, 0.5, 0.5, d - 1.6, 2.2], [0, -13.6, w - 1.2, 0.5, 2.4],
      [-12.5, 11.2, 4.2, 3.6, 3.2], // pos timbang
      [2.5, -3.5, 18.0, 12.0, 4.8]  // gundukan sampah utama
    ]) {
      rintangan.push([x + ox, z + oz, ow, od, meta]);
      tambahKolisi3D(x + ox, 0.1, z + oz, ow, oh, od, { kategori: 'bangunan' });
    }
  },
  buat(g, b, { THREE, kotak, kotakKaca, tabung, tulisan }) {
    const beton = 0x64748b;
    const pagar = 0x334155;
    const atapKuning = 0xd97706;
    // 1. Landasan beton TPA & jalur timbang truk sampah
    kotak(g, 36, 0.12, 28, 0x475569, 0, 0.06, 0);
    kotak(g, 7.6, 0.14, 14, 0x334155, -7.2, 0.08, 6.2); // jembatan timbang
    kotak(g, 7.8, 0.04, 0.22, 0xfacc15, -7.2, 0.16, 11.2);
    // 2. Dinding penahan beton keliling & pagar kawat gelap
    kotak(g, 36, 2.2, 0.5, beton, 0, 1.1, -13.6);
    for (const sx of [-17.6, 17.6]) kotak(g, 0.5, 2.0, 28, beton, sx, 1.0, 0);
    for (const fx of [-13.5, 9.5]) kotak(g, 8.2, 1.8, 0.18, pagar, fx, 1.0, 13.5);
    // Gerbang & papan nama TPA SAMPAH
    for (const gx of [-9.4, 5.4]) kotak(g, 0.55, 5.2, 0.55, atapKuning, gx, 2.6, 13.5);
    kotak(g, 15.6, 0.55, 0.55, pagar, -2.0, 5.15, 13.5);
    tulisan(g, 'TPA SAMPAH TERPADU', 11.8, '#7c2d12', -2.0, 5.95, 13.6);
    // 3. Pos Timbang & operator berkaca
    kotak(g, 4.2, 3.0, 3.6, 0xe2e8f0, -12.5, 1.6, 11.2);
    kotak(g, 4.6, 0.26, 4.0, atapKuning, -12.5, 3.22, 11.2);
    kotakKaca(g, 2.8, 1.2, 0.08, 0x93c5fd, 0.45, -12.5, 1.9, 13.0);
    // 4. Gunungan sampah berlapis organik & plastik (warna matte alami tidak mengkilap seperti balon!)
    const palTpa = [0x57534e, 0x6b7280, 0x4b5563, 0x78716c, 0x4d5d2b, 0x7c5332, 0x475569];
    const geoGunduk = new THREE.IcosahedronGeometry(1.0, 1);
    const posisi = [
      [2.5, 1.4, -3.5, 8.5, 3.8, 6.2], [-3.0, 1.0, -5.2, 5.2, 2.9, 4.4],
      [8.0, 1.2, -5.0, 4.8, 3.1, 4.6], [3.5, 2.8, -3.8, 5.2, 2.4, 3.8],
      [-0.5, 2.1, -2.0, 3.8, 1.9, 3.2], [7.2, 0.9, 1.2, 3.2, 1.6, 2.8],
      [11.8, 1.1, 4.8, 2.4, 1.8, 2.4], [1.2, 0.7, 2.8, 2.8, 1.3, 2.4]
    ];
    posisi.forEach(([px, py, pz, sx, sy, sz], i) => {
      const matG = new THREE.MeshLambertMaterial({ color: palTpa[i % palTpa.length] });
      matG.userData = { abaikanPBR: true };
      const m = new THREE.Mesh(geoGunduk, matG);
      m.position.set(px, py, pz);
      if (m.scale) m.scale.set(sx, sy, sz);
      if (m.rotation) m.rotation.set(i * 0.35, i * 0.8, 0.15);
      g.add(m);
    });
    // Kontainer sampah hijau besar samping jalur & armada Truk Sampah + Gerobak Sampah
    for (let k = 0; k < 2; k++) {
      kotak(g, 2.6, 1.5, 4.8, k === 0 ? 0x15803d : 0x1d4ed8, 13.8, 0.88, 6.2 - k * 5.6);
    }
    tabung(g, 0.14, 0.16, 4.8, pagar, -15.5, 2.5, 2.0, 8);
    kotak(g, 0.95, 0.25, 0.45, 0xfef08a, -15.2, 4.85, 2.0); // kap lampu sorot TPA
    if (typeof buatProperti === 'function') {
      // Catatan: bangunan.js otomatis mengangkat & mendaftarkan trukSampah ke DAFTAR_KENDARAAN di koordinat dunia
      buatProperti('trukSampah', THREE, g, { x: -7.2, y: 0.14, z: 5.5, putarY: 0, tanpaLOD: true });
      buatProperti('gerobakSampah', THREE, g, { x: -1.8, y: 0.14, z: 7.2, putarY: Math.PI * 0.18 });
      buatProperti('tempatSampah', THREE, g, { x: -10.0, y: 0.14, z: 12.6 });
    }
  }
});
