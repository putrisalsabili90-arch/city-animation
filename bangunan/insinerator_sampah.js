// Bangunan Mesin Pembakar Sampah / Insinerator — Pulau TPA Sampah khusus di timur (486, 108)
// Tungku pembakaran baja suhu tinggi, jendela api menyala, hopper muat sampah, & cerobong berfilter.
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
  buat(g, b, { THREE, kotak, kotakKaca, tabung, tulisan }) {
    const baja = 0x1e293b;
    const oranye = 0xea580c;
    const beton = 0x94a3b8;
    // 1. Pelataran tahan panas & kanopi pelindung terbuka
    kotak(g, 22, 0.14, 18, 0x475569, 0, 0.07, 0);
    kotak(g, 18.2, 0.30, 14.2, 0x334155, 0, 5.75, 0);
    kotak(g, 18.4, 0.18, 14.4, oranye, 0, 5.95, 0);
    for (const cx of [-8.4, 8.4]) {
      for (const cz of [-6.4, 6.4]) {
        tabung(g, 0.22, 0.26, 5.6, baja, cx, 2.9, cz, 10);
      }
    }
    tulisan(g, 'INSINERATOR SAMPAH', 9.6, '#9a3412', 0, 6.85, 7.15);
    // 2. Tungku Pembakar Sampah (Incinerator Furnace) + kaca api menyala
    kotak(g, 7.6, 4.4, 4.8, baja, 0, 2.35, -1.8);
    kotak(g, 7.9, 0.45, 5.1, oranye, 0, 4.35, -1.8);
    kotak(g, 2.6, 1.5, 0.14, 0xf97316, 0, 2.15, 0.62, { emissive: 0xc2410c }); // kaca ruang bakar
    kotak(g, 3.0, 1.9, 0.08, 0x0f172a, 0, 2.15, 0.59);
    // Hopper/Corong pemasukan sampah di samping tungku
    kotak(g, 2.6, 2.8, 2.6, beton, 5.2, 1.55, -1.8);
    kotak(g, 3.2, 0.85, 3.2, oranye, 5.2, 3.2, -1.8);
    // 3. Cerobong pembuangan ganda berfilter dengan lis peringatan merah-putih
    for (const cx of [-2.0, 2.0]) {
      tabung(g, 0.52, 0.72, 7.2, 0x64748b, cx, 7.8, -2.2, 12);
      tabung(g, 0.58, 0.58, 0.65, 0xdc2626, cx, 10.6, -2.2, 12);
      tabung(g, 0.55, 0.55, 0.65, 0xf8fafc, cx, 9.95, -2.2, 12);
    }
    // Panel kontrol operator & tabung APAR
    kotak(g, 3.2, 2.8, 3.2, 0xe2e8f0, -5.6, 1.55, 1.8);
    kotakKaca(g, 2.2, 1.0, 0.08, 0x7dd3fc, 0.45, -5.6, 1.95, 3.42);
    tabung(g, 0.16, 0.16, 0.72, 0xdc2626, -3.5, 0.52, 2.2, 10);
    // Upgrade: konveyor umpan ke hopper, bak abu, signage & pagar pengaman
    const konv = kotak(g, 1.0, 0.2, 6.4, 0x1e293b, 5.2, 1.7, 2.6);
    konv.rotation.x = 0.42;
    for (let s2 = 0; s2 < 6; s2++) kotak(g, 0.34, 0.24, 0.34, [0x57534e, 0x9a3412, 0x365314][s2 % 3], 5.2, 0.75 + s2 * 0.42, 5.2 - s2 * 0.95);
    kotak(g, 2.8, 1.1, 2.2, 0x64748b, -1.8, 0.68, 2.6); // bak abu hasil bakar
    kotak(g, 2.5, 0.35, 1.9, 0x9ca3af, -1.8, 1.35, 2.6);
    tulisan(g, 'BAK ABU', 2.2, '#334155', -1.8, 2.15, 3.78);
    tulisan(g, 'ZONA PEMBAKARAN', 5.2, '#7c2d12', 0, 5.15, 7.15);
    for (let fx = -8; fx <= 8; fx += 1.6) kotak(g, 0.09, 1.15, 0.09, 0x94a3b8, fx, 0.68, 7.6);
    kotak(g, 16.4, 0.1, 0.1, oranye, 0, 1.28, 7.6);
    for (let a = 0; a < 3; a++) tabung(g, 0.15, 0.15, 0.68, 0xdc2626, -3.9 + a * 0.45, 0.48, 3.6, 10);
    tabung(g, 0.1, 0.14, 5.2, baja, 8.2, 2.7, 6.6, 8);
    kotak(g, 1.05, 0.28, 0.46, 0xfef08a, 8.2, 5.4, 6.6);
  }
});
