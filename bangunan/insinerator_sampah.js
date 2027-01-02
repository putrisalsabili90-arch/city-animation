// Bangunan Mesin Pembakar Sampah / Insinerator — Pulau TPA Sampah khusus di timur (486, 108)
// Tungku pembakaran baja suhu tinggi berpanel + pintu refractory beroda putar, jendela api
// menyala bernyala, burner + pipa gas, hopper miring, konveyor umpan berol + rel samping,
// baghouse filter + ducting ke cerobong ganda bertangga + platform, ruang kontrol berkaca,
// bak abu berpenutup, pagar pengaman, APAR, lampu sorot, signage zona.
tambahBangunan({
  nama: 'Insinerator Sampah',
  tinggiPapan: 16,
  jenis: 'insineratorSampah',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const x = 486, z = 108, w = 18, d = 14, h = 5.6;
    tambahUnit('insineratorSampah', x, z, w, d, { tembus: true, tinggiDinding: h });
    tambahKolisi3D(x, -0.02, z, 22, 0.14, 18, { kategori: 'lantai' });
    const meta = { punya3D: true };
    for (const [ox, oz, ow, od, oh] of [
      [0, -1.8, 7.6, 4.8, 4.8],
      [-5.6, 1.8, 3.2, 3.2, 3.2]
    ]) {
      rintangan.push([x + ox, z + oz, ow, od, meta]);
      tambahKolisi3D(x + ox, 0.1, z + oz, ow, oh, od, { kategori: 'bangunan' });
    }
  },
  buat(g, b, { THREE, benda, kotak, kotakKaca, tabung, tulisan , sudutBevelHS, corniceHS, atapBertingkatHS, kolomHS, siripFasadHS, bukaanInsetHS }) {
    const baja = 0x1e293b;
    const bajaMuda = 0x475569;
    const oranye = 0xea580c;
    const beton = 0x94a3b8;
    const kuning = 0xeab308;
    const bolaL = (r, warna, x, y, z, opsiMat) => benda(g, new THREE.SphereGeometry(r, 10, 8), warna, x, y, z, opsiMat);
    const cincinL = (r, pipa, warna, x, y, z, arc) => benda(g, new THREE.TorusGeometry(r, pipa, 8, 18, arc || Math.PI * 2), warna, x, y, z);
    const kerucutL = (r, t, warna, x, y, z, opsiMat) => benda(g, new THREE.ConeGeometry(r, t, 10), warna, x, y, z, opsiMat);

    // 1. Pelataran tahan panas beralur + kanopi pelindung terbuka berangka
    kotak(g, 22, 0.14, 18, 0x475569, 0, 0.07, 0);
    for (let lx = -9; lx <= 9; lx += 3) kotak(g, 0.10, 0.03, 17.6, 0x334155, lx, 0.15, 0); // sambungan pelat
    for (let lz = -7.5; lz <= 7.5; lz += 3) kotak(g, 21.6, 0.03, 0.10, 0x334155, 0, 0.15, lz);
    kotak(g, 18.2, 0.30, 14.2, 0x334155, 0, 5.75, 0);
    kotak(g, 18.4, 0.18, 14.4, oranye, 0, 5.95, 0);
    for (let rx = -8; rx <= 8; rx += 2) kotak(g, 0.16, 0.14, 13.8, baja, rx, 5.52, 0); // rangka bawah kanopi
    for (const cx of [-8.4, 8.4]) {
      for (const cz of [-6.4, 0, 6.4]) {
        tabung(g, 0.22, 0.26, 5.6, baja, cx, 2.9, cz, 10);
        kotak(g, 0.62, 0.30, 0.62, beton, cx, 0.29, cz); // fondasi kolom
        kotak(g, 0.50, 0.55, 0.50, kuning, cx, 0.72, cz); // pelindung tabrak kolom
      }
    }
    sudutBevelHS(g, 18, 5.6, 14, 5.6/2, 0x9a3412, { ukuran: 0.85 });
    corniceHS(g, 18+0.4, 14+0.4, 5.6+0.30, 0x9a3412, { warnaAtas: 0xf8fafc });
    atapBertingkatHS(g, 18*0.58, 14*0.6, 5.6+1.0, 0x9a3412, { warnaAlt: 0x94a3b8 });
    for (const px of [-18/2+1.2, -18/6, 18/6, 18/2-1.2]) kolomHS(g, px, 14/2+0.55, 5.6, 0xf8fafc, { radius: 0.24, warnaBasis: 0x9a3412 });
    siripFasadHS(g, 18-3, 5.6-1.6, 0, 5.6/2, 14/2+0.02, 9, 0x475569);
    for (const sx of [-1,1]) bukaanInsetHS(g, 3.8, 2.8, sx*(18/2+0.02), 3.0, 0, { rotY: sx*Math.PI/2, warnaBingkai: 0x9a3412 });
    tulisan(g, 'INSINERATOR SAMPAH', 9.6, '#9a3412', 0, 6.85, 7.15);
    tulisan(g, 'ZONA PEMBAKARAN', 5.2, '#7c2d12', 0, 5.15, 7.15);

    // 2. Tungku pembakar berpanel: rusuk, pintu refractory, jendela api bernyala
    kotak(g, 7.6, 4.4, 4.8, baja, 0, 2.35, -1.8);
    kotak(g, 7.9, 0.45, 5.1, oranye, 0, 4.35, -1.8);
    kotak(g, 7.9, 0.35, 5.1, bajaMuda, 0, 0.32, -1.8); // skirt tungku
    for (let px = -3.3; px <= 3.4; px += 1.1) kotak(g, 0.14, 3.9, 0.10, bajaMuda, px, 2.35, 0.64); // rusuk panel depan
    for (const sx of [-1, 1]) for (let pz = -3.6; pz <= 0.1; pz += 1.2) kotak(g, 0.10, 3.9, 0.14, bajaMuda, sx * 3.84, 2.35, pz);
    // Pintu ruang bakar + roda putar pengunci + engsel
    kotak(g, 2.2, 2.5, 0.16, 0x0f172a, -1.9, 1.95, 0.66);
    kotak(g, 1.9, 2.2, 0.10, 0x7c2d12, -1.9, 1.95, 0.72);
    for (let i = 0; i < 4; i++) kotak(g, 1.9, 0.09, 0.06, 0x431407, -1.9, 1.15 + i * 0.55, 0.78);
    const rodaPutar = cincinL(0.34, 0.045, kuning, -1.9, 1.95, 0.86);
    for (let i = 0; i < 3; i++) {
      const jari = kotak(g, 0.05, 0.64, 0.05, kuning, -1.9, 1.95, 0.86);
      jari.rotation.z = (i / 3) * Math.PI;
    }
    tabung(g, 0.07, 0.07, 0.22, bajaMuda, -1.9, 1.95, 0.78, ).rotation.x = Math.PI / 2;
    for (const hy of [1.1, 2.8]) kotak(g, 0.22, 0.34, 0.18, bajaMuda, -3.05, hy, 0.70); // engsel
    // Jendela intip api: bingkai, kaca menyala, nyala kerucut di dalam
    kotak(g, 2.5, 1.6, 0.12, 0x0f172a, 1.35, 2.30, 0.63);
    kotak(g, 2.2, 1.32, 0.08, 0xf97316, 1.35, 2.30, 0.68, { emissive: 0xc2410c });
    for (let i = 0; i < 4; i++) {
      const nyala = kerucutL(0.20, 0.85, i % 2 ? 0xfacc15 : 0xfb923c, 0.62 + i * 0.48, 2.12, 0.72, { emissive: i % 2 ? 0xa16207 : 0xc2410c, opacity: 0.9, depthWrite: false });
      nyala.rotation.z = (i - 1.5) * 0.12;
    }
    kotak(g, 2.5, 0.10, 0.14, bajaMuda, 1.35, 3.14, 0.66);
    kotak(g, 2.5, 0.10, 0.14, bajaMuda, 1.35, 1.46, 0.66);
    // Burner + pipa gas + katup
    for (const bx of [0.4, 2.3]) {
      const burner = tabung(g, 0.20, 0.26, 0.75, bajaMuda, bx, 0.95, 0.85);
      burner.rotation.x = Math.PI / 2;
      tabung(g, 0.09, 0.09, 0.30, oranye, bx, 0.95, 1.28).rotation.x = Math.PI / 2;
    }
    const pipaGas = tabung(g, 0.07, 0.07, 2.6, kuning, 1.35, 0.62, 1.05);
    pipaGas.rotation.z = Math.PI / 2;
    for (const bx of [0.4, 2.3]) {
      const katup = cincinL(0.13, 0.03, 0xdc2626, bx, 0.82, 1.05);
      katup.rotation.x = Math.PI / 2;
    }
    // Papan peringatan panas
    tulisan(g, 'AWAS PANAS', 1.9, '#7f1d1d', 1.35, 3.62, 0.72);

    // 3. Hopper pemasukan miring + konveyor umpan berol berel
    kotak(g, 2.6, 2.8, 2.6, beton, 5.2, 1.55, -1.8);
    for (let i = 0; i < 3; i++) kotak(g, 2.66, 0.10, 2.66, bajaMuda, 5.2, 0.75 + i * 0.85, -1.8);
    const corongDepan = kotak(g, 3.2, 1.15, 0.14, oranye, 5.2, 3.25, -0.28);
    corongDepan.rotation.x = -0.42;
    const corongBelakang = kotak(g, 3.2, 1.15, 0.14, oranye, 5.2, 3.25, -3.32);
    corongBelakang.rotation.x = 0.42;
    for (const sx of [-1, 1]) {
      const corongSisi = kotak(g, 0.14, 1.15, 3.2, oranye, 5.2 + sx * 1.52, 3.25, -1.8);
      corongSisi.rotation.z = sx * 0.42;
    }
    kotak(g, 2.5, 0.30, 2.5, 0x292524, 5.2, 3.05, -1.8); // sampah di mulut hopper
    for (let i = 0; i < 5; i++) bolaL(0.20, [0x57534e, 0x365314, 0x9a3412][i % 3], 4.5 + (i % 3) * 0.65, 3.28, -2.4 + Math.floor(i / 3) * 1.0);
    const konv = kotak(g, 1.0, 0.16, 6.6, 0x1e293b, 5.2, 1.78, 2.55);
    konv.rotation.x = 0.42;
    for (const sx of [-1, 1]) {
      const rel = kotak(g, 0.08, 0.30, 6.6, bajaMuda, 5.2 + sx * 0.54, 1.90, 2.55);
      rel.rotation.x = 0.42;
    }
    for (let s2 = 0; s2 < 7; s2++) { // rol konveyor + sampah berjalan
      const rol = tabung(g, 0.09, 0.09, 1.0, baja, 5.2, 0.62 + s2 * 0.40, 5.35 - s2 * 0.92);
      rol.rotation.z = Math.PI / 2;
      kotak(g, 0.36, 0.26, 0.36, [0x57534e, 0x9a3412, 0x365314][s2 % 3], 5.2, 0.82 + s2 * 0.40, 5.35 - s2 * 0.92);
    }
    for (const lz of [1.2, 3.4, 5.4]) for (const sx of [-1, 1]) {
      tabung(g, 0.05, 0.05, 0.6 + (5.4 - lz) * 0.42, baja, 5.2 + sx * 0.48, (0.6 + (5.4 - lz) * 0.42) / 2 + 0.1, lz);
    }
    kotak(g, 1.3, 0.7, 0.9, bajaMuda, 5.2, 0.55, 5.9); // motor penggerak konveyor
    tabung(g, 0.22, 0.22, 0.5, oranye, 5.2, 1.05, 5.9).rotation.z = Math.PI / 2;

    // 4. Baghouse filter + ducting + cerobong ganda bertangga berplatform
    kotak(g, 3.4, 3.6, 2.6, bajaMuda, -5.4, 2.05, -2.6);
    for (let i = 0; i < 4; i++) kotak(g, 3.46, 0.12, 2.66, baja, -5.4, 0.85 + i * 0.85, -2.6);
    const corongFilter = kerucutL(1.55, 1.3, baja, -5.4, 0.55, -2.6);
    corongFilter.rotation.y = Math.PI / 4;
    corongFilter.rotation.x = Math.PI;
    tulisan(g, 'FILTER', 1.7, '#1e3a5f', -5.4, 3.15, -1.24);
    const duct1 = tabung(g, 0.42, 0.42, 3.4, baja, -3.6, 4.55, -2.2);
    duct1.rotation.z = Math.PI / 2;
    const duct2 = tabung(g, 0.42, 0.42, 2.6, baja, -5.4, 4.55, -2.2);
    duct2.rotation.x = Math.PI / 2;
    for (const cx of [-2.0, 2.0]) {
      tabung(g, 0.52, 0.72, 7.2, 0x64748b, cx, 7.8, -2.2, 14);
      tabung(g, 0.58, 0.58, 0.65, 0xdc2626, cx, 10.6, -2.2, 14);
      tabung(g, 0.55, 0.55, 0.65, 0xf8fafc, cx, 9.95, -2.2, 14);
      tabung(g, 0.60, 0.60, 0.22, baja, cx, 11.02, -2.2, 14); // bibir cerobong
      for (const ry of [5.6, 7.4, 9.2]) cincinL(0.66 - (ry - 5.6) * 0.03, 0.035, baja, cx, ry, -2.2).rotation.x = Math.PI / 2;
      bolaL(0.09, 0xdc2626, cx, 11.28, -2.2, { emissive: 0x7f1d1d }); // lampu peringatan
    }
    // Tangga + platform inspeksi di antara cerobong
    kotak(g, 3.2, 0.10, 1.1, bajaMuda, 0, 6.35, -2.2);
    for (let px = -1.5; px <= 1.51; px += 0.75) kotak(g, 0.05, 0.85, 0.05, kuning, px, 6.82, -1.70);
    kotak(g, 3.2, 0.06, 0.06, kuning, 0, 7.22, -1.70);
    for (let ty = 0; ty < 9; ty++) kotak(g, 0.62, 0.06, 0.24, baja, -1.95, 0.75 + ty * 0.66, -0.55); // anak tangga
    for (const sx of [-1, 1]) {
      const relTangga = tabung(g, 0.03, 0.03, 6.1, kuning, -1.95 + sx * 0.34, 3.6, -0.55);
      relTangga.rotation.x = 0.0;
    }

    // 5. Ruang kontrol berkaca + pintu + AC + panel indikator
    kotak(g, 3.2, 2.8, 3.2, 0xe2e8f0, -5.6, 1.55, 1.8);
    kotak(g, 3.45, 0.22, 3.45, bajaMuda, -5.6, 3.05, 1.8);
    kotakKaca(g, 2.2, 1.0, 0.08, 0x7dd3fc, 0.45, -5.6, 1.95, 3.42);
    kotak(g, 2.3, 0.08, 0.10, baja, -5.6, 2.48, 3.42);
    kotak(g, 2.3, 0.08, 0.10, baja, -5.6, 1.42, 3.42);
    kotak(g, 0.08, 1.0, 0.10, baja, -5.6, 1.95, 3.42);
    kotak(g, 0.85, 2.0, 0.10, baja, -3.95, 1.15, 2.6).rotation.y = Math.PI / 2; // pintu samping
    bolaL(0.05, kuning, -3.88, 1.15, 2.28);
    kotak(g, 0.9, 0.55, 0.35, 0xf1f5f9, -6.4, 2.55, 3.45); // unit AC
    for (let i = 0; i < 4; i++) kotak(g, 0.78, 0.05, 0.04, bajaMuda, -6.4, 2.38 + i * 0.12, 3.64);
    tulisan(g, 'RUANG KONTROL', 2.6, '#1e3a5f', -5.6, 3.55, 3.42);
    // Panel indikator suhu di dinding tungku
    kotak(g, 1.1, 1.4, 0.14, bajaMuda, 3.15, 1.75, 0.66);
    for (let i = 0; i < 3; i++) {
      const dial = tabung(g, 0.16, 0.16, 0.06, 0xf8fafc, 3.15, 2.15 - i * 0.42, 0.76);
      dial.rotation.x = Math.PI / 2;
      const jarum = kotak(g, 0.03, 0.13, 0.03, 0xdc2626, 3.15, 2.15 - i * 0.42, 0.80);
      jarum.rotation.z = -0.7 + i * 0.6;
    }

    // 6. Bak abu berpenutup + sekop, APAR berderet, pagar pengaman, lampu sorot
    kotak(g, 2.8, 1.1, 2.2, 0x64748b, -1.8, 0.68, 2.6);
    kotak(g, 2.9, 0.14, 2.3, baja, -1.8, 1.28, 2.6);
    kotak(g, 2.5, 0.30, 1.9, 0x9ca3af, -1.8, 1.42, 2.6); // tumpukan abu
    for (const sx of [-1, 1]) {
      const gagang = cincinL(0.16, 0.03, baja, -1.8 + sx * 1.48, 0.95, 2.6, Math.PI);
      gagang.rotation.y = Math.PI / 2;
    }
    tulisan(g, 'BAK ABU', 2.2, '#334155', -1.8, 2.15, 3.78);
    const sekop = tabung(g, 0.025, 0.025, 1.15, 0x92400e, -0.15, 0.72, 3.35);
    sekop.rotation.z = 0.5;
    kotak(g, 0.30, 0.05, 0.38, baja, 0.14, 0.22, 3.35);
    for (let a = 0; a < 3; a++) {
      tabung(g, 0.15, 0.15, 0.68, 0xdc2626, -3.9 + a * 0.45, 0.48, 3.6, 10);
      tabung(g, 0.05, 0.05, 0.16, baja, -3.9 + a * 0.45, 0.90, 3.6, 6);
      kotak(g, 0.16, 0.20, 0.03, 0xf8fafc, -3.9 + a * 0.45, 0.52, 3.76);
    }
    tulisan(g, 'APAR', 1.1, '#7f1d1d', -3.45, 1.45, 3.78);
    // Pagar pengaman depan + samping dengan gerbang celah tengah
    for (let fx = -8; fx <= 8; fx += 1.6) {
      if (Math.abs(fx) < 1.2) continue;
      kotak(g, 0.09, 1.15, 0.09, 0x94a3b8, fx, 0.68, 7.6);
    }
    kotak(g, 6.6, 0.1, 0.1, oranye, -4.7, 1.28, 7.6);
    kotak(g, 6.6, 0.1, 0.1, oranye, 4.7, 1.28, 7.6);
    kotak(g, 6.6, 0.07, 0.07, bajaMuda, -4.7, 0.72, 7.6);
    kotak(g, 6.6, 0.07, 0.07, bajaMuda, 4.7, 0.72, 7.6);
    for (const sx of [-1, 1]) {
      for (let fz = -6; fz <= 7.6; fz += 1.7) kotak(g, 0.09, 1.15, 0.09, 0x94a3b8, sx * 8.8, 0.68, fz);
      kotak(g, 0.1, 0.1, 13.8, oranye, sx * 8.8, 1.28, 0.8);
      kotak(g, 0.07, 0.07, 13.8, bajaMuda, sx * 8.8, 0.72, 0.8);
    }
    for (const [lx, lz] of [[8.2, 6.6], [-8.2, 6.6]]) {
      tabung(g, 0.09, 0.13, 5.2, baja, lx, 2.7, lz, 8);
      kotak(g, 1.05, 0.28, 0.46, 0xfef08a, lx, 5.4, lz, { emissive: 0x713f12 });
      kotak(g, 1.15, 0.10, 0.56, baja, lx, 5.60, lz);
    }
  }
});
