// Bangunan TPA Sampah Terpadu — Pulau TPA di timur (536, 108)
// Grafik upgrade: gunungan sampah terasering bertekstur bintik (vertex color),
// zona pilah beratap + konveyor, zona kompos windrow, area bongkar (tipping
// floor), pos timbang + jembatan timbang + palang, gerbang portal berplang,
// pagar kawat keliling, kontainer skip, wheel loader, pipa gas + flare,
// kolam lindi, lampu sorot, dan signage zona lengkap.
// Jalur truk internal: gerbang (x lokal -2) -> area bongkar (-2, 5) -> putar
// balik lewat lajur barat (-9,5) -> keluar gerbang. Lajur ini bebas struktur.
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
      [-17.6, 0, 0.5, d - 1.0, 2.4], [17.6, 0, 0.5, d - 1.0, 2.4], [0, -13.6, w - 1.2, 0.5, 2.6],
      [-14.8, 11.4, 4.4, 3.8, 3.4],   // pos timbang
      [3.0, -4.5, 17.0, 11.0, 5.2],   // gunungan sampah utama
      [-13.2, -7.5, 7.6, 9.0, 1.6],   // zona kompos windrow
      [14.2, 3.5, 6.4, 11.0, 3.4],    // zona pilah beratap
      [14.6, -9.5, 5.6, 5.4, 1.8],    // kontainer skip + balok daur ulang
      [-13.8, 4.6, 5.2, 4.6, 0.8]     // kolam lindi berpagar
    ]) {
      rintangan.push([x + ox, z + oz, ow, od, meta]);
      tambahKolisi3D(x + ox, 0.1, z + oz, ow, oh, od, { kategori: 'bangunan' });
    }
  },
  buat(g, b, { THREE, kotak, kotakKaca, tabung, silinder, kerucut, tulisan, benda, bahan }) {
    const beton = 0x8b95a1, betonGelap = 0x5b6572, baja = 0x334155;
    const hijau = 0x15803d, hijauTua = 0x14532d, kuning = 0xeab308, oranye = 0xea580c;
    // Acak deterministik agar tampilan stabil antar muat
    let benih = 987654321;
    const acak = () => { benih = (benih * 1103515245 + 12345) & 0x7fffffff; return benih / 0x7fffffff; };

    // 1. Pelataran beton beralur sambungan + marka lajur truk
    kotak(g, 36, 0.12, 28, 0x6b7280, 0, 0.06, 0);
    for (let lx = -16; lx <= 16; lx += 4) kotak(g, 0.09, 0.135, 27.6, 0x4b5563, lx, 0.065, 0);
    for (let lz = -12; lz <= 12; lz += 4) kotak(g, 35.6, 0.135, 0.09, 0x4b5563, 0, 0.065, lz);
    // Lajur masuk/keluar truk (kuning) dari gerbang ke area bongkar
    for (const lx of [-4.4, 0.4]) kotak(g, 0.22, 0.15, 9.5, kuning, lx, 0.075, 9.2);
    for (const lz of [12.6, 9.6, 6.6]) { // panah arah masuk (utara)
      const panah = kotak(g, 0.9, 0.15, 0.9, 0xf8fafc, -2, 0.075, lz);
      panah.rotation.y = Math.PI / 4;
    }
    // Area bongkar (tipping floor) lebih gelap di depan gunungan
    kotak(g, 11, 0.15, 6.4, 0x3f4750, -1.5, 0.075, 4.6);
    tulisan(g, 'AREA BONGKAR', 4.6, '#713f12', -1.5, 1.15, 7.85);

    // 2. Dinding penahan beton berpenopang + pagar kawat keliling
    kotak(g, 36, 2.6, 0.5, beton, 0, 1.3, -13.6);
    for (const sx of [-17.6, 17.6]) kotak(g, 0.5, 2.4, 28, beton, sx, 1.2, 0);
    for (let bx = -16; bx <= 16; bx += 4) kotak(g, 0.7, 2.9, 0.9, betonGelap, bx, 1.45, -13.3);
    const bahanKawat = new THREE.MeshLambertMaterial({ color: 0x9fb3c8, transparent: true, opacity: 0.20, side: THREE.DoubleSide });
    bahanKawat.userData = { abaikanPBR: true };
    const pagarKawat = (wP, xP, zP, rotY) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(wP, 1.5), bahanKawat);
      m.position.set(xP, 3.15, zP); m.rotation.y = rotY; g.add(m);
      const rel = kotak(g, rotY ? 0.08 : wP, 0.08, rotY ? wP : 0.08, baja, xP, 3.92, zP);
      rel.userData.jarakLOD = 260;
      for (let t = -wP / 2; t <= wP / 2 + 0.1; t += 4) {
        tabung(g, 0.05, 0.05, 1.6, baja, rotY ? xP : xP + t, 3.15, rotY ? zP + t : zP, 6);
      }
    };
    pagarKawat(35, 0, -13.6, 0);
    pagarKawat(27, -17.6, 0, Math.PI / 2);
    pagarKawat(27, 17.6, 0, Math.PI / 2);
    // Pagar depan kiri-kanan gerbang
    for (const [fx, fw] of [[-13.9, 7.4], [11.4, 12.4]]) {
      kotak(g, fw, 1.7, 0.18, baja, fx, 0.95, 13.5);
      kotak(g, fw, 0.22, 0.24, hijau, fx, 1.9, 13.5);
      for (let t = -fw / 2 + 0.4; t < fw / 2; t += 1.15) kotak(g, 0.09, 1.55, 0.09, 0x64748b, fx + t, 0.95, 13.5);
    }

    // 3. Gerbang portal + papan nama + plang MASUK/KELUAR + gerbang geser terbuka
    for (const gx of [-9.6, 5.6]) {
      kotak(g, 0.7, 6.4, 0.7, oranye, gx, 3.2, 13.5);
      kotak(g, 0.95, 0.5, 0.95, baja, gx, 0.25, 13.5);
      kotak(g, 0.76, 0.5, 0.76, kuning, gx, 5.55, 13.5);
    }
    kotak(g, 16.4, 0.7, 0.7, baja, -2.0, 6.55, 13.5);
    kotak(g, 13.6, 2.1, 0.28, 0x7c2d12, -2.0, 7.85, 13.5);
    tulisan(g, 'TPA SAMPAH TERPADU', 12.6, '#7c2d12', -2.0, 7.85, 13.68);
    tulisan(g, 'MASUK', 2.6, '#14532d', -7.6, 4.7, 13.62);
    tulisan(g, 'KELUAR', 2.6, '#7f1d1d', 3.6, 4.7, 13.62);
    // Daun gerbang geser setengah terbuka di sisi kanan
    const daun = new THREE.Group(); daun.position.set(3.4, 0, 13.5); g.add(daun);
    kotak(daun, 4.4, 0.12, 0.1, baja, 0, 2.2, 0);
    kotak(daun, 4.4, 0.12, 0.1, baja, 0, 0.35, 0);
    for (let t = -2.1; t <= 2.15; t += 0.42) kotak(daun, 0.07, 1.95, 0.07, 0x94a3b8, t, 1.28, 0);
    kotak(daun, 4.4, 0.34, 0.06, kuning, 0, 1.28, 0.06);

    // 4. Pos timbang + jembatan timbang + palang + papan
    kotak(g, 4.4, 3.1, 3.8, 0xf1f5f9, -14.8, 1.67, 11.4);
    kotak(g, 4.5, 0.9, 3.9, hijau, -14.8, 0.57, 11.4);
    kotak(g, 5.0, 0.28, 4.4, oranye, -14.8, 3.36, 11.4);
    kotakKaca(g, 3.4, 1.25, 0.08, 0x7dd3fc, 0.45, -14.8, 2.15, 13.32);
    kotakKaca(g, 0.08, 1.25, 2.6, 0x7dd3fc, 0.45, -12.56, 2.15, 11.4);
    tulisan(g, 'POS TIMBANG', 3.4, '#14532d', -14.8, 3.95, 13.35);
    kotak(g, 0.9, 0.7, 0.5, 0xdbe4ee, -16.6, 2.6, 9.62); // unit AC
    // Jembatan timbang baja di lajur masuk
    kotak(g, 4.6, 0.16, 9.0, 0x475569, -2, 0.14, 10.6);
    for (let tz = 6.6; tz <= 14.6; tz += 1.0) kotak(g, 4.6, 0.05, 0.12, 0x334155, -2, 0.235, tz);
    for (const sx of [-4.45, 0.45]) kotak(g, 0.28, 0.2, 9.0, kuning, sx, 0.2, 10.6);
    // Palang timbang (terbuka miring)
    tabung(g, 0.16, 0.2, 1.05, baja, 1.3, 0.62, 13.2, 8);
    const palang = kotak(g, 4.6, 0.14, 0.14, 0xdc2626, -0.9, 1.75, 13.2);
    palang.rotation.z = 0.42;
    for (let s = 0; s < 5; s++) {
      const strip = kotak(g, 0.5, 0.16, 0.16, 0xf8fafc, -2.7 + s * 0.92, 1.75 + Math.tan(0.42) * (s * 0.92 - 1.8), 13.2);
      strip.rotation.z = 0.42;
    }

    // 5. Gunungan sampah terasering bertekstur bintik + puing berserakan
    const paletSampah = [0x6b5d4f, 0x57534e, 0x78716c, 0x4d5d2b, 0x7c5332, 0x64748b,
      0x9a3412, 0x365314, 0x713f12, 0x475569, 0xa16207, 0x7f1d1d];
    const buatGunduk = (px, py, pz, sx, sy, sz, detail) => {
      const geo = new THREE.IcosahedronGeometry(1, detail);
      const posA = geo.attributes.position;
      const warnaArr = new Float32Array(posA.count * 3);
      const cTmp = new THREE.Color();
      for (let i = 0; i < posA.count; i++) {
        const vx = posA.getX(i), vy = posA.getY(i), vz = posA.getZ(i);
        const n = 1 + (Math.sin(vx * 12.9 + vy * 7.7 + vz * 9.3 + px) * 0.5 + (acak() - 0.5)) * 0.16;
        posA.setXYZ(i, vx * n, Math.max(vy * n, -0.12), vz * n);
        cTmp.setHex(paletSampah[Math.floor(acak() * paletSampah.length)]);
        const terang = 0.82 + acak() * 0.36;
        warnaArr[i * 3] = cTmp.r * terang; warnaArr[i * 3 + 1] = cTmp.g * terang; warnaArr[i * 3 + 2] = cTmp.b * terang;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(warnaArr, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
      mat.userData = { abaikanPBR: true };
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz); m.scale.set(sx, sy, sz);
      m.rotation.y = acak() * Math.PI;
      g.add(m);
      return m;
    };
    // Teras bawah lebar -> puncak (sanitary landfill berjenjang)
    buatGunduk(3.0, 0.4, -4.5, 9.2, 3.4, 6.4, 2);
    buatGunduk(3.2, 2.2, -4.8, 7.0, 2.9, 5.0, 2);
    buatGunduk(3.4, 3.9, -5.0, 4.6, 2.4, 3.6, 2);
    buatGunduk(-3.6, 0.3, -7.6, 4.4, 2.5, 3.8, 1);
    buatGunduk(9.8, 0.3, -7.8, 4.2, 2.7, 3.6, 1);
    buatGunduk(8.6, 0.25, 0.6, 3.0, 1.7, 2.6, 1);
    buatGunduk(-2.8, 0.2, -0.6, 2.7, 1.4, 2.3, 1);
    // Puing di lereng: kantong, kaleng, ban bekas, kardus
    const warnaPuing = [0x1f2937, 0xdc2626, 0x2563eb, 0xeab308, 0xf8fafc, 0x16a34a, 0xb45309];
    for (let i = 0; i < 90; i++) {
      const sudut = acak() * Math.PI * 2, rF = 0.35 + acak() * 0.62;
      const px = 3.1 + Math.cos(sudut) * 8.6 * rF;
      const pz = -4.7 + Math.sin(sudut) * 5.9 * rF;
      const py = 0.35 + (1 - rF) * 5.4 + acak() * 0.3;
      const uk = 0.16 + acak() * 0.3;
      const puing = kotak(g, uk, uk * 0.75, uk, warnaPuing[i % warnaPuing.length], px, py, pz);
      puing.rotation.set(acak() * 0.8, acak() * 3, acak() * 0.8);
      puing.userData.jarakLOD = 200;
    }
    for (let i = 0; i < 7; i++) {
      const ban = benda(g, new THREE.TorusGeometry(0.34, 0.13, 7, 14), 0x1d1f23,
        -3 + acak() * 13, 0.5 + acak() * 2.2, -8.5 + acak() * 6);
      ban.rotation.set(acak() * 1.2, acak() * 3, 0);
    }
    // Pipa ventilasi gas metana + flare api di puncak
    for (const [vx, vz, vy] of [[1.2, -6.4, 5.6], [5.6, -3.4, 5.0], [3.4, -8.2, 4.4]]) {
      tabung(g, 0.14, 0.18, 2.2, 0xdbe4ee, vx, vy, vz, 8);
      tabung(g, 0.22, 0.22, 0.24, oranye, vx, vy + 1.05, vz, 8);
    }
    const flare = kerucut(g, 0.34, 1.15, 0xf97316, 3.4, 7.15, -5.0, 10);
    if (flare.material) { flare.material = flare.material.clone(); flare.material.emissive = new THREE.Color(0xc2410c); }
    tabung(g, 0.1, 0.14, 1.5, baja, 3.4, 6.0, -5.0, 8);
    tulisan(g, 'ZONA LANDFILL', 4.8, '#44403c', 3.2, 2.5, 1.95);

    // 6. Zona pilah beratap (timur): konveyor, bak pilah berwarna, balok hasil pilah
    for (const cx of [11.4, 17.0]) for (const cz of [-1.2, 8.2]) tabung(g, 0.14, 0.17, 3.6, baja, cx, 1.8, cz, 8);
    const atapPilah = kotak(g, 6.8, 0.22, 11.0, hijau, 14.2, 3.75, 3.5);
    atapPilah.rotation.z = 0.05;
    kotak(g, 6.9, 0.3, 0.3, kuning, 14.2, 3.55, 8.95);
    tulisan(g, 'ZONA PILAH', 4.4, '#14532d', 14.2, 4.55, 8.6);
    // Konveyor miring ke bak pilah
    const konveyor = kotak(g, 1.15, 0.22, 7.6, 0x1e293b, 14.2, 1.55, 3.4);
    konveyor.rotation.x = -0.24;
    for (let s = 0; s < 7; s++) {
      const rol = tabung(g, 0.09, 0.09, 1.2, 0x94a3b8, 14.2, 0.78 + s * 0.26, 6.6 - s * 1.05, 8);
      rol.rotation.z = Math.PI / 2;
    }
    for (let s = 0; s < 9; s++) { // sampah di atas konveyor
      kotak(g, 0.3, 0.22, 0.3, warnaPuing[s % warnaPuing.length],
        14.2 + (acak() - 0.5) * 0.6, 0.95 + s * 0.21, 6.4 - s * 0.78);
    }
    const bakPilah = [['ORGANIK', 0x16a34a], ['PLASTIK', 0xeab308], ['KERTAS', 0x2563eb], ['B3', 0xdc2626]];
    bakPilah.forEach(([nama, wr], i) => {
      const bx = 11.9 + (i % 2) * 4.6, bz = -0.6 + Math.floor(i / 2) * 3.4;
      kotak(g, 1.9, 1.25, 1.9, wr, bx, 0.75, bz);
      kotak(g, 2.0, 0.16, 2.0, baja, bx, 1.45, bz);
      kotak(g, 1.6, 0.35, 1.6, 0x57534e, bx, 1.35, bz);
      tulisan(g, nama, 1.7, '#1e293b', bx, 2.05, bz + 1.0);
    });
    // Balok hasil pilah siap angkut ke pabrik daur ulang
    for (let i = 0; i < 6; i++) {
      kotak(g, 1.25, 0.95, 1.25, [0xeab308, 0x2563eb, 0x16a34a][i % 3],
        12.4 + (i % 3) * 1.45, 0.6 + Math.floor(i / 3) * 1.0, 7.6);
    }

    // 7. Zona kompos (barat laut): windrow memanjang + papan + karung kompos
    tulisan(g, 'ZONA KOMPOS', 4.4, '#365314', -13.2, 2.6, -2.6);
    for (let r = 0; r < 3; r++) {
      const wx = -15.6 + r * 2.5;
      for (let s = 0; s < 4; s++) {
        const gunduk = benda(g, new THREE.SphereGeometry(1, 10, 7), s % 2 ? 0x4d5d2b : 0x5b4632,
          wx, 0.32, -10.6 + s * 2.05);
        gunduk.scale.set(1.05, 0.62, 1.25);
      }
    }
    for (let i = 0; i < 5; i++) {
      const karung = benda(g, new THREE.SphereGeometry(0.34, 9, 7), 0xf8fafc, -10.6 + (i % 3) * 0.75, 0.34 + Math.floor(i / 3) * 0.55, -3.4);
      karung.scale.set(1, 0.85, 1);
      kotak(g, 0.5, 0.2, 0.06, hijau, -10.6 + (i % 3) * 0.75, 0.42 + Math.floor(i / 3) * 0.55, -3.05);
    }

    // 8. Kontainer skip berusuk + wheel loader di area bongkar
    for (let k = 0; k < 2; k++) {
      const cx = 13.6 + k * 3.1, cz = -9.6;
      kotak(g, 2.7, 1.6, 4.6, k ? 0x1d4ed8 : hijau, cx, 0.95, cz);
      for (let rz = -1.9; rz <= 1.9; rz += 0.64) kotak(g, 2.78, 1.45, 0.14, k ? 0x1e40af : hijauTua, cx, 0.95, cz + rz);
      kotak(g, 2.45, 0.4, 4.3, 0x44403c, cx, 1.85, cz);
    }
    // Wheel loader kuning: bodi, kabin, lengan, bucket, roda besar
    const loader = new THREE.Group(); loader.position.set(7.6, 0.12, 5.6); loader.rotation.y = -0.7; g.add(loader);
    kotak(loader, 1.9, 1.15, 3.6, 0xf59e0b, 0, 1.15, -0.3);
    kotak(loader, 1.7, 1.35, 1.5, 0x334155, 0, 2.35, -0.9);
    kotakKaca(loader, 1.5, 0.95, 0.08, 0x7dd3fc, 0.45, 0, 2.45, -0.12);
    kotak(loader, 1.94, 0.35, 1.2, 0x1e293b, 0, 1.95, -2.2);
    for (const sx of [-0.85, 0.85]) {
      const lengan = kotak(loader, 0.28, 0.4, 2.6, 0xd97706, sx, 1.75, 1.5);
      lengan.rotation.x = 0.38;
      for (const sz of [1.15, -1.55]) {
        const rodaL = tabung(loader, 0.62, 0.62, 0.42, 0x1a1e24, sx * 1.08, 0.62, sz);
        rodaL.rotation.z = Math.PI / 2;
        const velgL = tabung(loader, 0.3, 0.3, 0.44, 0xdbe4ee, sx * 1.08, 0.62, sz);
        velgL.rotation.z = Math.PI / 2;
      }
    }
    const bucket = kotak(loader, 2.3, 0.85, 0.95, 0x475569, 0, 0.62, 2.85);
    bucket.rotation.x = -0.35;
    kotak(loader, 2.0, 0.5, 0.7, 0x57534e, 0, 1.05, 2.8); // muatan sampah di bucket

    // 9. Kolam lindi berpagar (barat daya) + tangki air + lampu sorot + CCTV
    kotak(g, 5.2, 0.3, 4.6, betonGelap, -13.8, 0.22, 4.6);
    kotak(g, 4.7, 0.14, 4.1, 0x134e4a, -13.8, 0.42, 4.6);
    for (let t = -2.5; t <= 2.55; t += 0.85) {
      kotak(g, 0.07, 0.95, 0.07, baja, -13.8 + t, 0.85, 2.45);
      kotak(g, 0.07, 0.95, 0.07, baja, -13.8 + t, 0.85, 6.75);
    }
    tulisan(g, 'KOLAM LINDI', 3.2, '#134e4a', -13.8, 1.65, 6.95);
    tabung(g, 1.05, 1.05, 2.6, 0x0ea5e9, -16.4, 1.45, -1.6, 14);
    tabung(g, 1.12, 1.12, 0.3, baja, -16.4, 2.85, -1.6, 14);
    for (const [lx, lz] of [[-16.6, 8.6], [16.6, 10.8], [16.6, -12.4]]) {
      tabung(g, 0.11, 0.15, 5.6, baja, lx, 2.9, lz, 8);
      kotak(g, 1.15, 0.3, 0.5, 0xfef08a, lx, 5.8, lz);
      kotak(g, 1.3, 0.12, 0.62, baja, lx, 6.0, lz);
    }
    tabung(g, 0.07, 0.09, 4.4, baja, 6.4, 2.3, 12.9, 8);
    kotak(g, 0.55, 0.24, 0.24, 0xf8fafc, 6.4, 4.55, 12.9); // kamera CCTV gerbang
    // Papan arah zona di persimpangan lajur
    tabung(g, 0.07, 0.07, 2.5, baja, 1.8, 1.35, 8.6, 8);
    tulisan(g, 'PILAH >', 2.2, '#14532d', 1.8, 2.45, 8.68);
    tulisan(g, '< KOMPOS', 2.2, '#365314', 1.8, 1.85, 8.68);
    // Sabuk hijau: semak & pohon peneduh di luar pagar depan
    for (let i = 0; i < 8; i++) {
      const tx = -16.5 + i * 4.6;
      if (tx > -10.5 && tx < 6.5) continue; // jangan tutup gerbang
      tabung(g, 0.14, 0.2, 1.5, 0x6b4a2f, tx, 0.75, 15.6, 7);
      const tajuk = benda(g, new THREE.SphereGeometry(1.15, 10, 8), i % 2 ? 0x2f7d32 : 0x43a047, tx, 2.35, 15.6);
      tajuk.scale.set(1, 0.85, 1);
      if (typeof pasangDaunKartu === 'function') pasangDaunKartu(THREE, tajuk, 160);
    }

    if (typeof buatProperti === 'function') {
      // Truk sampah armada (diangkat & didaftarkan ke DAFTAR_KENDARAAN oleh
      // bangunan.js; sistem pengelolaan sampah mengemudikannya bertugas)
      buatProperti('trukSampah', THREE, g, { x: -2, y: 0.14, z: 10.6, putarY: Math.PI, tanpaLOD: true });
      buatProperti('gerobakSampah', THREE, g, { x: 9.8, y: 0.14, z: 8.8, putarY: Math.PI * 0.18 });
      buatProperti('tempatSampah', THREE, g, { x: -11.2, y: 0.14, z: 12.8 });
    }
  }
});
