// Bangunan Markas / Posko Tim SAR realistis prosedural (20m x 14m, tinggi 6.2m):
// - Gedung fasad berbingkai (jendela bermullion + ambang, pilaster, lis oranye-navy BASARNAS),
//   atap berlapis berparapet + unit AC/antena, signage POSKO TIM SAR & RUANG KOMANDO.
// - Ruang Komando Operasi SAR (mejaKomando peta topografi, lokerPetugas) pintu kaca geser fungsional.
// - Garasi/Gudang Logistik Evakuasi pintu rolling berslat fungsional (rakPeralatanSar, tanduMedis, tabungApar).
// - Helipad beton tebal bermarka H + lingkaran + lampu sudut, apron beton bertekstur bermarka,
//   perahuSar, menaraPantauSar kokoh berkabin, pagar keliling bergerbang, lampu sorot, peralatan penyelamatan.
// - 2 personel Tim SAR siaga. Fungsi/misi SAR dan kolisi dipertahankan.
// Queue anti-templating #2 (2027-01-02): blok helper seragam + atap dobel
// dihapus; siluet lahir dari fungsi SAR — dek observasi komando asimetris
// menghadap helipad, portal hoist di atas garasi logistik, dinding panjat
// latihan penyelamatan di sisi timur, tangga sangkar akses atap di barat.

// Tekstur beton prosedural (sambungan dilatasi + noda) untuk apron/helipad.
function teksturBetonSar(THREE, ulangX, ulangY, dasar = '#7d868f') {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = dasar; c.fillRect(0, 0, 256, 256);
  let benih = 98765;
  const acak = () => { benih = (benih * 1103515245 + 12345) % 2147483648; return benih / 2147483648; };
  for (let i = 0; i < 2600; i++) {
    const v = 104 + Math.floor(acak() * 48);
    c.fillStyle = `rgba(${v},${v + 4},${v + 9},0.35)`;
    c.fillRect(acak() * 256, acak() * 256, 2, 2);
  }
  for (let i = 0; i < 12; i++) {
    c.fillStyle = `rgba(46,52,58,${0.05 + acak() * 0.10})`;
    c.beginPath(); c.ellipse(acak() * 256, acak() * 256, 14 + acak() * 42, 8 + acak() * 24, acak() * 3, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(22,28,34,0.95)'; c.lineWidth = 7;
  c.strokeRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 1;
  c.strokeRect(3, 3, 250, 250);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(ulangX, ulangY);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function pelatBetonSar(THREE, g, w, t, d, x, y, z, dasar) {
  const tex = teksturBetonSar(THREE, Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(d / 5)), dasar);
  const mat = tex
    ? buatMaterialToon(THREE, { map: tex })
    : buatMaterialToon(THREE, { color: 0x7d868f });
  mat.userData = { abaikanPBR: true };
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), mat);
  m.userData.abaikanPBR = true;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  g.add(m);
  return m;
}

tambahBangunan({
  nama: 'Posko Tim SAR',
  tinggiPapan: 17,
  jenis: 'pos_sar',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const x = 263, z = -108, w = 20, d = 14, h = 6.2;
    const meta = { punya3D: true };
    tambahUnit('pos_sar', x, z, w, d, { tembus: true, tinggiDinding: h });

    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Posko Komando Tim SAR', x, z, w, d, tinggiPlafon: h - 0.15, tebalDinding: 0.32 });
    }
    tambahKolisi3D(x - 5, -0.02, z + 6, 44, 0.14, 42, { kategori: 'lantai' });
    tambahKolisi3D(x, h - 0.1, z, w + 0.6, 0.55, d + 0.6, { kategori: 'bangunan' });

    const struktur = [
      [x, z - 6.84, 20.0, 0.32, h],           // dinding belakang
      [x - 9.84, z, 0.32, 13.26, h],          // dinding kiri
      [x + 9.84, z, 0.32, 13.26, h],          // dinding kanan
      // Dinding depan (+Z): Pintu Komando (-6.2..-3.0) & Gerbang Gudang (+2.2..+6.6)
      [x - 8.10, z + 6.84, 3.76, 0.32, h],
      [x - 0.40, z + 6.84, 5.16, 0.32, h],
      [x + 8.30, z + 6.84, 3.36, 0.32, h],
      // Sekat tengah Komando | Gudang SAR (celah pintu dz -0.9..+0.9)
      [x, z - 3.70, 0.28, 5.40, h],
      [x, z + 3.70, 0.28, 5.40, h],
      // Interior tidak bertumpuk
      [x - 5.00, z - 3.80, 2.95, 1.50, 1.45], // meja komando operasi SAR
      [x - 8.70, z + 2.20, 0.70, 2.10, 2.00], // loker petugas SAR
      [x + 4.40, z - 5.60, 2.40, 0.90, 2.10], // rak peralatan SAR belakang
      [x + 8.60, z + 1.50, 0.90, 2.40, 2.10]  // rak peralatan SAR kanan
    ];
    for (const [cx, cz, cw, cd, ch] of struktur) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0.08, cz, cw, ch, cd, { kategori: ch > 4 ? 'bangunan' : 'objek' });
    }
    tambahKolisi3D(x - 4.60, 3.00, z + 6.84, 3.20, h - 3.00, 0.32, { kategori: 'bangunan' });
    tambahKolisi3D(x + 4.40, 4.20, z + 6.84, 4.40, h - 4.20, 0.32, { kategori: 'bangunan' });
    tambahKolisi3D(x, 2.70, z, 0.28, h - 2.70, 1.80, { kategori: 'bangunan' });

    // Menara pantau radio SAR di tenggara pelataran
    tambahKolisi3D(x + 12, 0, z + 18, 3.8, 11.5, 3.8, { kategori: 'bangunan' });
    tambahKolisi3D(x + 12, 0, z + 22.3, 1.1, 2.2, 1.4, { kategori: 'objek' }); // pangkal tangga menara

    // Pagar keliling apron (gerbang terbuka di barat sejajar Jl. Posko Tim SAR, z lokal 2..10)
    const pagar = [
      [x - 26.5, z - 6, 0.25, 16],   // barat utara
      [x - 26.5, z + 18, 0.25, 16],  // barat selatan
      [x - 5, z + 26.5, 43, 0.25],   // selatan
      [x + 16.5, z + 6, 0.25, 41]    // timur
    ];
    for (const [cx, cz, cw, cd] of pagar) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0, cz, cw, 1.9, cd, { kategori: 'objek' });
    }
    // Tiang lampu sorot apron + tiang bendera + rak peralatan luar
    for (const [lx, lz] of [[-24, 24], [14, 24], [-24, -12]]) {
      tambahKolisi3D(x + lx, 0, z + lz, 0.4, 7.5, 0.4, { kategori: 'objek' });
    }
    tambahKolisi3D(x - 12.5, 0, z + 9.5, 0.35, 8, 0.35, { kategori: 'objek' });
    tambahKolisi3D(x + 9.2, 0, z + 10.5, 3.4, 1.6, 0.9, { kategori: 'objek' });
  },
  buat(g, b, { THREE, modeEtalase, benda, bahan, kotak, kotakKaca, tabung, silinder, kerucut, tulisan, warna, daftarPintu, daftarAktor, grupInterior }) {
    const h = 6.2;
    const oranye = 0xf97316;
    const oranyeTua = 0xc2410c;
    const navy = 0x1e3a5f;
    const navyGelap = 0x16283f;
    const putih = 0xf8fafc;
    const krem = 0xe8e2d4;
    const aspal = 0x334155;
    const abu = 0x64748b;
    const abuGelap = 0x3c4652;
    const kuning = 0xfacc15;
    const merah = 0xdc2626;
    const kaca = warna.kaca || 0x9bd3e6;

    // Jendela berbingkai: kaca + bingkai navy + mullion silang + ambang bawah.
    const jendelaBingkai = (x, y, z, rotY, wJ = 1.7, hJ = 1.6) => {
      const jg = new THREE.Group();
      jg.position.set(x, y, z); jg.rotation.y = rotY; g.add(jg);
      kotakKaca(jg, wJ, hJ, 0.08, kaca, 0.5, 0, 0, 0.02);
      kotak(jg, wJ + 0.16, 0.13, 0.14, navy, 0, hJ / 2 + 0.05, 0.03);
      kotak(jg, wJ + 0.24, 0.13, 0.24, krem, 0, -hJ / 2 - 0.06, 0.06); // ambang
      kotak(jg, 0.13, hJ + 0.1, 0.14, navy, -wJ / 2 - 0.03, 0, 0.03);
      kotak(jg, 0.13, hJ + 0.1, 0.14, navy, wJ / 2 + 0.03, 0, 0.03);
      kotak(jg, 0.07, hJ, 0.11, navy, 0, 0, 0.05);
      kotak(jg, wJ, 0.07, 0.11, navy, 0, 0, 0.05);
      return jg;
    };

    // 1. Apron beton bertekstur + plaza depan gedung + lantai interior
    pelatBetonSar(THREE, g, 44, 0.14, 42, -5, 0.07, 6, '#78818a');
    pelatBetonSar(THREE, g, 24, 0.16, 6.5, 0, 0.09, 10.2, '#6e777f'); // plaza depan
    kotak(g, 19.6, 0.04, 13.6, abu, 0, 0.15, 0);
    kotak(g, 9.6, 0.05, 13.3, 0xf1f5f9, -4.9, 0.155, 0); // keramik ruang komando
    kotak(g, 9.6, 0.05, 13.3, 0x9aa3ab, 4.9, 0.155, 0);  // beton garasi

    // Marka apron: garis pemandu kuning ke garasi, kotak parkir peralatan, garis aman helipad
    kotak(g, 0.28, 0.03, 17, kuning, 4.4, 0.16, 16.5);
    kotak(g, 3.2, 0.03, 0.28, kuning, 4.4, 0.16, 24.8);
    for (const [mx, mz, mw, md] of [[10.5, 13.5, 7, 0.22], [10.5, 20.5, 7, 0.22], [7.1, 17, 0.22, 7.2], [13.9, 17, 0.22, 7.2]]) {
      kotak(g, mw, 0.03, md, putih, mx, 0.16, mz);
    }
    tulisan(g, 'AREA SIAGA SAR', 6.5, '#1e3a5f', 10.5, 0.18, 21.35).rotation.x = -Math.PI / 2; // sejajar tengah bay mobil (x 7,1..13,9)

    // 2. Dinding luar + strip oranye-navy BASARNAS + pilaster sudut
    const dinding = (wD, dD, x, z) => {
      kotak(g, wD, h, dD, putih, x, h / 2, z);
      kotak(g, wD + 0.05, 1.15, dD + 0.05, oranye, x, 0.62, z);
      kotak(g, wD + 0.07, 0.22, dD + 0.07, navy, x, 1.31, z);
      kotak(g, wD + 0.07, 0.30, dD + 0.07, navy, x, h - 0.32, z); // lis atas
    };
    dinding(20.0, 0.32, 0, -6.84);
    dinding(0.32, 13.26, -9.84, 0);
    dinding(0.32, 13.26, 9.84, 0);
    dinding(3.76, 0.32, -8.10, 6.84);
    dinding(5.16, 0.32, -0.40, 6.84);
    dinding(3.36, 0.32, 8.30, 6.84);
    for (const sx of [-9.84, 9.84]) for (const sz of [-6.84, 6.84]) {
      kotak(g, 0.55, h, 0.55, krem, sx, h / 2, sz); // pilaster sudut
    }
    // Jendela berbingkai semua sisi
    jendelaBingkai(-8.10, 4.35, 7.02, 0, 2.3, 1.7);
    jendelaBingkai(-0.40, 4.35, 7.02, 0, 3.6, 1.7);
    jendelaBingkai(8.30, 4.35, 7.02, 0, 2.2, 1.7);
    jendelaBingkai(-8.10, 2.35, 7.02, 0, 1.7, 1.3);
    for (const jx of [-6.5, -2.2, 2.2, 6.5]) jendelaBingkai(jx, 4.35, -7.02, Math.PI, 2.2, 1.7);
    for (const jz of [-3.6, 0.4, 4.2]) {
      jendelaBingkai(-10.02, 4.35, jz, -Math.PI / 2, 2.2, 1.7);
      jendelaBingkai(10.02, 4.35, jz, Math.PI / 2, 2.2, 1.7);
    }

    // Pintu kaca geser Ruang Komando SAR + kanopi berkolom
    kotak(g, 3.24, h - 3.00, 0.32, putih, -4.60, 3.00 + (h - 3.00) / 2, 6.84);
    kotak(g, 3.3, 0.22, 0.36, navy, -4.60, 3.06, 6.86);
    kotak(g, 4.6, 0.20, 2.1, navy, -4.60, 3.42, 7.85);
    kotak(g, 4.6, 0.14, 2.1, oranye, -4.60, 3.56, 7.85);
    for (const kx of [-6.55, -2.65]) {
      silinder(g, 0.11, 3.35, abuGelap, kx, 1.68, 8.65, 10);
      silinder(g, 0.20, 0.16, abuGelap, kx, 0.10, 8.65, 10);
    }
    kotak(g, 3.6, 0.08, 1.5, kuning, -4.60, 0.19, 7.9); // marka ambang pintu
    const wrapKom = new THREE.Group();
    wrapKom.position.set(-4.60, 0, 6.84);
    g.add(wrapKom);
    const buatKaca = (px) => {
      const d = new THREE.Group();
      kotakKaca(d, 1.50, 2.86, 0.07, kaca, 0.42, 0, 1.46, 0);
      kotak(d, 1.58, 0.11, 0.10, oranye, 0, 0.08, 0);
      kotak(d, 1.58, 0.11, 0.10, oranye, 0, 2.90, 0);
      kotak(d, 0.09, 2.86, 0.10, navy, px < 0 ? 0.76 : -0.76, 1.46, 0);
      silinder(d, 0.035, 0.85, abuGelap, px < 0 ? 0.58 : -0.58, 1.35, 0.12, 8);
      d.position.set(px, 0, 0);
      wrapKom.add(d);
      return d;
    };
    daftarPintu({
      nama: 'Pintu Komando Posko SAR',
      jenisGerak: 'geser',
      xDunia: b.x - 4.60,
      zDunia: b.z + 6.84,
      lebar: 3.20,
      tinggi: 3.00,
      tebal: 0.45,
      daunKiri: buatKaca(-0.80),
      daunKanan: buatKaca(0.80),
      geserMax: 1.42
    });

    // Gerbang garasi logistik pintu rolling berslat fungsional
    kotak(g, 4.44, h - 4.20, 0.32, putih, 4.40, 4.20 + (h - 4.20) / 2, 6.84);
    kotak(g, 4.90, 0.34, 0.55, oranye, 4.40, 4.38, 6.92);
    for (const rx of [2.22, 6.58]) kotak(g, 0.22, 4.25, 0.30, abuGelap, rx, 2.12, 6.92); // rel samping
    const wrapGar = new THREE.Group();
    wrapGar.position.set(4.40, 0, 6.84);
    g.add(wrapGar);
    const buatGate = (px) => {
      const d = new THREE.Group();
      kotak(d, 2.15, 4.06, 0.12, aspal, 0, 2.08, 0);
      for (let ly = 0.35; ly <= 3.95; ly += 0.42) kotak(d, 2.05, 0.09, 0.17, 0x8fa0b3, 0, ly, 0.01);
      for (const wx of [-0.62, 0, 0.62]) kotakKaca(d, 0.46, 0.34, 0.16, kaca, 0.55, wx, 3.55, 0.01);
      kotak(d, 2.15, 0.30, 0.18, oranye, 0, 0.22, 0.01); // palang bawah oranye
      d.position.set(px, 0, 0);
      wrapGar.add(d);
      return d;
    };
    daftarPintu({
      nama: 'Garasi Logistik Tim SAR',
      jenisGerak: 'geser',
      xDunia: b.x + 4.40,
      zDunia: b.z + 6.84,
      lebar: 4.40,
      tinggi: 4.20,
      tebal: 0.48,
      daunKiri: buatGate(-1.10),
      daunKanan: buatGate(1.10),
      geserMax: 1.92
    });
    tulisan(g, 'GUDANG PERALATAN', 4.4, '#c2410c', 4.40, 5.15, 7.06);

    // Sekat kaca Komando | Gudang SAR
    kotak(g, 0.28, h, 5.40, putih, 0, h / 2, -3.70);
    kotak(g, 0.28, 1.25, 5.40, putih, 0, 0.625, 3.70);
    kotak(g, 0.28, 2.40, 5.40, putih, 0, h - 1.20, 3.70);
    kotakKaca(g, 0.10, 2.55, 4.90, kaca, 0.30, 0, 2.52, 3.70);
    kotak(g, 0.28, h - 2.70, 1.80, putih, 0, 2.70 + (h - 2.70) / 2, 0);

    // Queue anti-templating #2 Pos SAR — penanda lahir dari fungsi SAR:
    // (a) portalHoistSar di atas garasi logistik untuk angkat mesin/perahu:
    //     dua tiang mengapit pintu rolling (jalur kendaraan bebas di bawah
    //     balok), brace miring ke fasad, troli + kabel + kait menggantung.
    for (const px of [1.95, 6.85]) {
      kotak(g, 0.30, 5.40, 0.30, navy, px, 2.87, 8.35);
      kotak(g, 0.62, 0.16, 0.62, abuGelap, px, 0.25, 8.35); // sepatu portal
      const brace = kotak(g, 0.14, 0.14, 1.55, oranyeTua, px, 5.28, 7.68);
      brace.rotation.x = -0.40; // dari puncak tiang turun ke fasad
    }
    kotak(g, 5.60, 0.34, 0.34, oranye, 4.40, 5.58, 8.35); // balok hoist
    kotak(g, 0.52, 0.42, 0.52, abuGelap, 5.70, 5.28, 8.35); // troli hoist
    silinder(g, 0.030, 0.72, abuGelap, 5.70, 4.74, 8.35, 6); // kabel kait
    kotak(g, 0.16, 0.24, 0.10, kuning, 5.70, 4.30, 8.35); // kait angkat
    // (b) dindingPanjatSar latihan penyelamatan vertikal di dinding timur:
    //     panel miring rendah + pegangan warna-warni + palang jangkar tali
    //     + matras jatuh; jendela lantai atas tetap bebas di atasnya.
    kotak(g, 0.18, 3.10, 4.20, navy, 10.08, 1.85, -3.40);
    kotak(g, 0.24, 0.22, 4.34, oranye, 10.10, 3.48, -3.40);
    const warnaPegangan = [merah, kuning, oranye, 0x22c55e, 0x38bdf8];
    for (let baris = 0; baris < 5; baris++) {
      for (let kolom = 0; kolom < 6; kolom++) {
        const pegangan = kotak(g, 0.16, 0.15, 0.24,
          warnaPegangan[(baris * 2 + kolom) % warnaPegangan.length],
          10.24, 0.78 + baris * 0.56, -5.08 + kolom * 0.68 + (baris % 2) * 0.30);
        pegangan.rotation.x = (baris + kolom) % 2 ? 0.5 : -0.5;
      }
    }
    const palangJangkar = silinder(g, 0.05, 4.30, abuGelap, 10.34, 3.66, -3.40, 8);
    palangJangkar.rotation.x = Math.PI / 2;
    kotak(g, 0.95, 0.14, 4.45, merah, 10.58, 0.22, -3.40); // matras jatuh
    tulisan(g, 'LATIHAN PANJAT', 3.4, '#1e3a5f', 10.24, 3.92, -3.40).rotation.y = Math.PI / 2;
    // (c) tanggaSangkarSar akses dak di dinding barat, di celah antar
    //     jendela: rel + anak tangga + sangkar pengaman persegi tiga tingkat.
    for (const rz of [2.02, 2.58]) kotak(g, 0.07, 6.55, 0.07, abuGelap, -10.58, 3.42, rz);
    for (let ry = 0.55; ry <= 6.45; ry += 0.42)
      kotak(g, 0.06, 0.06, 0.56, abu, -10.58, ry, 2.30);
    for (const by of [1.50, 3.50, 5.50])
      for (const rz of [2.02, 2.58]) kotak(g, 0.58, 0.06, 0.06, abuGelap, -10.29, by, rz); // standoff ke dinding
    for (const cy of [2.85, 4.25, 5.65]) {
      for (const cz of [1.88, 2.72]) kotak(g, 0.38, 0.06, 0.06, oranyeTua, -10.75, cy, cz);
      kotak(g, 0.06, 0.06, 0.90, oranyeTua, -10.92, cy, 2.30);
    }
    // (d) strip reflektor chevron di pangkal fasad depan (segmen dinding
    //     saja, celah pintu komando/garasi bebas) memandu kendaraan malam.
    for (const [sx, sw] of [[-8.10, 3.76], [-0.40, 5.16], [8.30, 3.36]]) {
      for (let cx = sx - sw / 2 + 0.42; cx < sx + sw / 2 - 0.25; cx += 0.72) {
        const chevron = kotak(g, 0.17, 0.66, 0.05, putih, cx, 0.62, 7.06);
        chevron.rotation.z = 0.55;
      }
    }

    // 3. Atap berlapis berparapet + signage rapi + unit atap
    kotak(g, 21.0, 0.42, 15.0, navyGelap, 0, h + 0.18, 0);          // slab overhang
    kotak(g, 21.15, 0.20, 15.15, oranyeTua, 0, h + 0.46, 0);        // fascia oranye
    kotak(g, 19.6, 0.55, 13.6, abu, 0, h + 0.78, 0);                // parapet/atap atas
    kotak(g, 19.9, 0.16, 13.9, navy, 0, h + 1.10, 0);
    kotak(g, 12.6, 1.55, 0.35, oranyeTua, 0, h + 1.85, 6.95);       // papan signage
    kotak(g, 12.6, 0.16, 0.42, navy, 0, h + 2.68, 6.95);
    for (const px of [-5.2, 5.2]) kotak(g, 0.22, 1.1, 0.22, abuGelap, px, h + 0.95, 6.95);
    // (e) dekObservasiKomandoSar: kabin kaca asimetris di dak barat daya,
    //     menghadap helipad + apron untuk komando operasi; satu dak parapet
    //     asli saja (atap bertingkat template yang menumpuk dihapus), atap
    //     kabin mono-pitch miring turun ke arah helipad.
    kotak(g, 5.60, 0.22, 3.80, abuGelap, -6.10, h + 1.28, 3.10); // lantai dek
    kotak(g, 5.60, 2.00, 0.18, putih, -6.10, h + 2.35, 1.32); // dinding belakang kabin
    kotak(g, 0.18, 2.00, 3.80, putih, -3.38, h + 2.35, 3.10); // dinding timur kabin
    kotakKaca(g, 5.30, 1.70, 0.08, kaca, 0.42, -6.10, h + 2.45, 4.92); // kaca depan
    kotakKaca(g, 0.08, 1.70, 3.40, kaca, 0.42, -8.82, h + 2.45, 3.10); // kaca barat
    for (const mx of [-8.72, -7.42, -6.10, -4.80, -3.48])
      kotak(g, 0.13, 1.86, 0.13, navy, mx, h + 2.45, 4.94); // mullion kaca depan
    kotak(g, 5.60, 0.30, 0.20, navy, -6.10, h + 1.52, 4.94); // ambang kaca
    kotak(g, 5.60, 0.28, 0.20, navy, -6.10, h + 3.38, 4.94); // header kaca
    const atapDek = kotak(g, 6.10, 0.18, 4.40, oranyeTua, -6.10, h + 3.66, 3.10);
    atapDek.rotation.x = 0.12; // mono-pitch turun ke helipad
    tulisan(g, 'POSKO TIM SAR', 11.8, '#ea580c', 0, h + 1.85, 7.15);
    tulisan(g, 'RUANG KOMANDO', 3.2, '#1e3a5f', -4.60, 3.86, 7.06);
    // Unit AC, ventilasi, antena radio atap
    for (const [ax, az] of [[-6.5, -3.5], [5.5, -4.2]]) {
      kotak(g, 1.9, 0.95, 1.3, 0xc3ccd4, ax, h + 1.55, az);
      silinder(g, 0.42, 0.14, abuGelap, ax, h + 2.08, az, 14);
    }
    // (f) cerobongGensetSar dak timur: muffler horizontal + stack knalpot
    //     genset siaga berstrip oranye + tutup hujan miring.
    kotak(g, 1.70, 0.85, 1.05, abuGelap, 8.2, h + 1.58, 3.8); // rumah genset
    silinder(g, 0.16, 1.55, abu, 8.75, h + 2.55, 3.8, 10); // stack knalpot
    silinder(g, 0.20, 0.28, oranye, 8.75, h + 2.95, 3.8, 10); // strip peringatan
    const tutupHujan = kerucut(g, 0.34, 0.30, navy, 8.75, h + 3.48, 3.8, 12);
    tutupHujan.rotation.z = 0.16;
    silinder(g, 0.035, 3.4, putih, -8.6, h + 2.7, -5.4, 6);
    silinder(g, 0.10, 0.16, merah, -8.6, h + 4.45, -5.4, 8);

    // 4. Helipad beton tebal bermarka H + lingkaran + lampu sudut + windsock
    pelatBetonSar(THREE, g, 14.5, 0.38, 14.5, -16, 0.30, 12, '#5f686f');
    kotak(g, 15.1, 0.18, 15.1, abuGelap, -16, 0.10, 12); // alas tepi helipad
    const ringH = benda(g, new THREE.TorusGeometry(5.4, 0.30, 6, 36), bahan(kuning), -16, 0.52, 12);
    ringH.rotation.x = Math.PI / 2; ringH.scale.z = 0.35;
    kotak(g, 0.80, 0.07, 4.6, putih, -17.45, 0.52, 12);
    kotak(g, 0.80, 0.07, 4.6, putih, -14.55, 0.52, 12);
    kotak(g, 2.9, 0.07, 0.80, putih, -16.0, 0.52, 12);
    for (const sx of [-6.6, 6.6]) for (const sz of [-6.6, 6.6]) {
      silinder(g, 0.14, 0.34, abuGelap, -16 + sx, 0.62, 12 + sz, 8);
      silinder(g, 0.11, 0.14, kuning, -16 + sx, 0.84, 12 + sz, 8);
    }
    silinder(g, 0.05, 4.6, putih, -24.6, 2.3, 4.6, 8); // windsock
    const kaos = kerucut(g, 0.34, 1.7, oranye, -23.75, 4.45, 4.6, 12);
    kaos.rotation.z = Math.PI / 2 - 0.18;

    // 5. Pagar keliling + gerbang barat terbuka + lampu sorot + bendera
    const pagarSeg = (x1, z1, x2, z2) => {
      const dx = x2 - x1, dz = z2 - z1;
      const panjang = Math.hypot(dx, dz);
      const pg = new THREE.Group();
      pg.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
      pg.rotation.y = -Math.atan2(dz, dx);
      g.add(pg);
      kotak(pg, panjang, 0.10, 0.10, abuGelap, 0, 1.82, 0);
      kotak(pg, panjang, 0.08, 0.08, abuGelap, 0, 0.95, 0);
      kotak(pg, panjang, 0.30, 0.16, abu, 0, 0.18, 0);
      for (let px = -panjang / 2; px <= panjang / 2 + 0.1; px += 3.6) {
        kotak(pg, 0.13, 1.9, 0.13, navy, px, 0.95, 0);
      }
    };
    pagarSeg(-26.5, -14, -26.5, 2);
    pagarSeg(-26.5, 10, -26.5, 26.5);
    pagarSeg(-26.5, 26.5, 16.5, 26.5);
    pagarSeg(16.5, -14.5, 16.5, 26.5);
    for (const gz of [2, 10]) { // tiang gerbang + papan arah
      kotak(g, 0.34, 2.6, 0.34, oranye, -26.5, 1.3, gz);
      silinder(g, 0.16, 0.18, kuning, -26.5, 2.68, gz, 10);
    }
    tulisan(g, 'POSKO TIM SAR', 5.2, '#1e3a5f', -26.7, 2.35, 6).rotation.y = -Math.PI / 2;
    // Lampu sorot apron
    for (const [lx, lz] of [[-24, 24], [14, 24], [-24, -12]]) {
      silinder(g, 0.09, 7.5, abuGelap, lx, 3.75, lz, 8);
      kotak(g, 0.9, 0.16, 0.16, abuGelap, lx, 7.45, lz);
      for (const ox of [-0.32, 0.32]) kotak(g, 0.34, 0.26, 0.18, 0xfef9c3, lx + ox, 7.28, lz);
    }
    // Tiang bendera oranye BASARNAS
    silinder(g, 0.05, 8, putih, -12.5, 4, 9.5, 8);
    kotak(g, 1.9, 1.05, 0.05, oranye, -11.5, 7.35, 9.5);
    kotak(g, 1.9, 0.30, 0.06, navy, -11.5, 6.98, 9.5);
    silinder(g, 0.34, 0.30, abu, -12.5, 0.15, 9.5, 12);

    // 6. Peralatan penyelamatan luar: rak pelampung, tandu, peti, kerucut
    const rak = new THREE.Group(); rak.position.set(9.2, 0, 10.5); g.add(rak);
    for (const rx of [-1.55, 1.55]) kotak(rak, 0.12, 1.55, 0.7, navy, rx, 0.78, 0);
    kotak(rak, 3.3, 0.10, 0.75, navy, 0, 1.52, 0);
    kotak(rak, 3.3, 0.10, 0.75, navy, 0, 0.55, 0);
    for (let i = 0; i < 3; i++) {
      const ring = benda(rak, new THREE.TorusGeometry(0.34, 0.11, 8, 18), bahan(i % 2 ? putih : merah), -1.05 + i * 1.05, 1.02, 0.42);
      ring.rotation.x = 0.12;
    }
    for (let i = 0; i < 3; i++) kotak(rak, 0.82, 0.42, 0.58, i % 2 ? oranye : kuning, -1.05 + i * 1.05, 0.32, 0);
    for (const [cx, cz] of [[-9.5, 15.5], [-9.5, 20], [7.5, 24], [13.5, 10]]) {
      kerucut(g, 0.30, 0.78, oranye, cx, 0.55, cz, 12);
      kotak(g, 0.55, 0.09, 0.55, oranyeTua, cx, 0.19, cz);
      silinder(g, 0.20, 0.16, putih, cx, 0.55, cz, 12);
    }

    // 6b. Trailer perahu SAR: rangka, bunk penyangga lambung, as roda, drawbar
    const trailer = new THREE.Group();
    trailer.name = 'trailerPerahuSar';
    trailer.userData.trailerPerahuSar = true; // diambil sistem misi untuk ditarik Mobil SAR
    trailer.position.set(4.4, 0, 12.6);
    g.add(trailer);
    for (const sx of [-0.58, 0.58]) kotak(trailer, 0.12, 0.16, 4.9, abuGelap, sx, 0.42, -0.2); // rel rangka
    for (const cz of [-2.3, -1.2, 0, 1.2, 2.2]) kotak(trailer, 1.30, 0.10, 0.14, abuGelap, 0, 0.42, cz); // palang rangka
    for (const sx of [-0.62, 0.62]) { // bunk berlapis karpet menyangga tabung/lambung
      const bunk = kotak(trailer, 0.34, 0.09, 3.6, 0x1f2937, sx, 0.56, -0.3);
      bunk.rotation.z = sx > 0 ? -0.28 : 0.28;
      for (const bz of [-1.7, 0.9]) kotak(trailer, 0.09, 0.22, 0.09, abu, sx, 0.45, bz); // tiang bunk
    }
    kotak(trailer, 0.24, 0.08, 2.6, 0x1f2937, 0, 0.50, 0.4); // bunk tengah keel
    tabung(trailer, 0.045, 0.045, 2.3, abu, 0, 0.34, -0.9, 10).rotation.z = Math.PI / 2; // as roda trailer
    for (const sx of [-1.08, 1.08]) {
      const rodaTrailer = tabung(trailer, 0.34, 0.34, 0.20, 0x171a20, sx, 0.34, -0.9, 18);
      rodaTrailer.rotation.z = Math.PI / 2;
      rodaTrailer.userData.rodaTrailer = true;
      const velgTrailer = tabung(trailer, 0.17, 0.17, 0.22, 0xd8dee4, sx, 0.34, -0.9, 14);
      velgTrailer.rotation.z = Math.PI / 2;
      kotak(trailer, 0.30, 0.07, 0.95, oranye, sx, 0.72, -0.9); // fender trailer
    }
    for (const sx of [-1, 1]) { // drawbar menyatu ke hitch di depan haluan
      const draw = kotak(trailer, 0.09, 0.12, 2.5, abuGelap, sx * 0.30, 0.40, 3.35);
      draw.rotation.y = sx * 0.22;
    }
    kotak(trailer, 0.22, 0.14, 0.34, 0x171a20, 0, 0.42, 4.55); // coupler hitch
    silinder(trailer, 0.035, 0.52, abu, 0.22, 0.28, 4.05, 8); // tiang roda joki
    const rodaJoki = tabung(trailer, 0.13, 0.13, 0.09, 0x171a20, 0.22, 0.13, 4.05, 14);
    rodaJoki.rotation.z = Math.PI / 2;
    kotak(trailer, 0.10, 0.85, 0.10, abuGelap, 0, 0.85, 2.55); // tiang winch haluan
    kotak(trailer, 0.30, 0.22, 0.24, oranyeTua, 0, 1.18, 2.55); // winch trailer
    const rolHaluan = tabung(trailer, 0.09, 0.09, 0.30, 0x171a20, 0, 1.34, 2.42, 12);
    rolHaluan.rotation.z = Math.PI / 2; // rol penyangga haluan
    for (const sx of [-0.62, 0.62]) kotak(trailer, 0.16, 0.12, 0.06, merah, sx, 0.48, -2.68); // lampu belakang trailer

    // 7. Interior LOD & properti eksterior
    if (typeof buatProperti === 'function') {
      const ig = grupInterior ? grupInterior(g, 100) : g;
      for (const lx of [-5.0, 4.8]) {
        kotakKaca(ig, 2.4, 0.08, 0.35, 0xfef9c3, 0.9, lx, h - 0.18, 0);
      }
      buatProperti('mejaKomando', THREE, ig, { x: -5.0, y: 0.14, z: -3.8, warna: navy, judul: 'SAR BASARNAS', tanpaLOD: modeEtalase });
      buatProperti('lokerPetugas', THREE, ig, { x: -8.7, y: 0.14, z: 2.2, putarY: Math.PI / 2, warna: navy, warnaPintu: oranye, jumlah: 4, tanpaLOD: modeEtalase });
      buatProperti('rakPeralatanSar', THREE, ig, { x: 4.4, y: 0.14, z: -5.6, tanpaLOD: modeEtalase });
      buatProperti('rakPeralatanSar', THREE, ig, { x: 8.6, y: 0.14, z: 1.5, putarY: -Math.PI / 2, tanpaLOD: modeEtalase });
      buatProperti('tanduMedis', THREE, ig, { x: 4.4, y: 0.14, z: -1.6, tanpaLOD: modeEtalase });
      buatProperti('tabungApar', THREE, ig, { x: -0.6, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
      // Eksterior (pakai LOD di peta besar). Perahu karet & personel disediakan
      // sistem misi Tim SAR (sistem/tim_sar.js) agar bisa berangkat bertugas;
      // di etalase tampilkan perahu statis sebagai pajangan.
      if (modeEtalase) buatProperti('perahuSar', THREE, g, { x: 4.4, y: 0.52, z: 12.6, putarY: 0, tanpaLOD: true });
      buatProperti('menaraPantauSar', THREE, g, { x: 12.0, y: 0.14, z: 18.0, tanpaLOD: modeEtalase });
    }
  }
});
