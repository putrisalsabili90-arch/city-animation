// Bangunan Bandara Kota RYULAB ('Bandara', P7) di (270, -240, r=80):
// - Terminal Penumpang (28m x 14m) dengan Lobi Check-In & Ruang Tunggu Gate + 2 pintu kaca geser fungsional,
//   mejaCheckin, xrayBagasi, kursiTunggu, plang merah RYULAB AIRPORT.
// - Menara ATC berkaca 360 derajat (tinggi 19.5m) dengan ruang kontrol dasar berpintu.
// - Landasan pacu (runway) aspal 112m x 16m bermarka lengkap + apron + pesawatTerbang.
// - Menjaga penuh titik tiang penanda Bandara (270, -244) & koridor Jl. Raya Bandara (x <= 189.5).
// - Aktor: Pilot (inspeksi pesawat di apron) & 2 Petugas Bandara (check-in terminal & radio apron).


// Tekstur beton prosedural (sambungan dilatasi + noda) untuk apron/plaza.
function teksturBetonBandara(THREE, ulangX, ulangY, dasar = '#8b939c') {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = dasar; c.fillRect(0, 0, 256, 256);
  let benih = 12345;
  const acak = () => { benih = (benih * 1103515245 + 12345) % 2147483648; return benih / 2147483648; };
  for (let i = 0; i < 2600; i++) {
    const v = 118 + Math.floor(acak() * 46);
    c.fillStyle = `rgba(${v},${v + 4},${v + 9},0.35)`;
    c.fillRect(acak() * 256, acak() * 256, 2, 2);
  }
  for (let i = 0; i < 14; i++) {
    c.fillStyle = `rgba(52,58,64,${0.05 + acak() * 0.10})`;
    c.beginPath(); c.ellipse(acak() * 256, acak() * 256, 14 + acak() * 42, 8 + acak() * 24, acak() * 3, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(24,30,36,0.95)'; c.lineWidth = 7;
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
function pelatBetonBandara(THREE, g, w, d, x, y, z, dasar) {
  const tex = teksturBetonBandara(THREE, Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(d / 5)), dasar);
  const mat = tex
    ? buatMaterialToon(THREE, { map: tex })
    : buatMaterialToon(THREE, { color: 0x8b939c });
  mat.userData = { abaikanPBR: true };
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.10, d), mat);
  m.userData.abaikanPBR = true;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  g.add(m);
  return m;
}

tambahBangunan({
  nama: 'Bandara',
  tinggiPapan: 24,
  jenis: 'bandara',
  rencana({ tambahUnit, rintangan, tambahKolisi3D }) {
    const meta = { punya3D: true };

    // 1. Landasan pacu (runway) di sisi utara lahan (z = -278, tembus)
    tambahUnit('runwayBandara', 270, -278, 112, 16, { tembus: true });

    // 2. Gedung Terminal Penumpang (28m x 14m, tinggi 6.2m) di barat daya (236, -220)
    const tx = 236, tz = -220, tw = 28, td = 14, th = 6.2;
    tambahUnit('terminalBandara', tx, tz, tw, td, { tembus: true, tinggiDinding: th });
    if (typeof tambahAreaRuangan === 'function') {
      tambahAreaRuangan({ nama: 'Terminal RYULAB Airport', x: tx, z: tz, w: tw, d: td, tinggiPlafon: th - 0.15, tebalDinding: 0.34 });
    }
    tambahKolisi3D(tx, -0.02, tz, tw + 6, 0.14, td + 6, { kategori: 'lantai' });
    tambahKolisi3D(tx, th - 0.1, tz, tw + 0.8, 0.60, td + 0.8, { kategori: 'bangunan' });

    const dindingTerm = [
      // Dinding samping kiri & kanan
      [tx - 13.83, tz, 0.34, 13.24, th],
      [tx + 13.83, tz, 0.34, 13.24, th],
      // Dinding depan selatan (+Z): Pintu Masuk Utama (-2.4..+2.4, lebar 4.8m)
      [tx - 8.20, tz + 6.83, 11.56, 0.34, th],
      [tx + 8.20, tz + 6.83, 11.56, 0.34, th],
      // Dinding belakang utara (-Z menuju apron): Pintu Gate 1 (-2.2..+2.2, lebar 4.4m)
      [tx - 8.10, tz - 6.83, 11.76, 0.34, th],
      [tx + 8.10, tz - 6.83, 11.76, 0.34, th],
      // Interior check-in, X-ray, & kursi tunggu
      [tx - 8.00, tz - 3.60, 4.80, 1.15, 1.35], // meja check-in
      [tx - 4.20, tz + 2.20, 3.20, 1.15, 1.75], // mesin X-ray bagasi
      [tx + 7.80, tz + 1.40, 4.20, 0.90, 0.95], // kursi tunggu 1
      [tx + 7.80, tz - 2.60, 4.20, 0.90, 0.95]  // kursi tunggu 2
    ];
    for (const [cx, cz, cw, cd, ch] of dindingTerm) {
      rintangan.push([cx, cz, cw, cd, meta]);
      tambahKolisi3D(cx, 0.08, cz, cw, ch, cd, { kategori: ch > 4 ? 'bangunan' : 'objek' });
    }
    tambahKolisi3D(tx, 3.40, tz + 6.83, 4.80, th - 3.40, 0.34, { kategori: 'bangunan' });
    tambahKolisi3D(tx, 3.40, tz - 6.83, 4.40, th - 3.40, 0.34, { kategori: 'bangunan' });

    // 3. Menara ATC (Air Traffic Control) di (264, -220), tapak 7.2x7.2m (clear dari 270,-244!)
    const ax = 264, az = -220;
    tambahUnit('menaraAtc', ax, az, 7.2, 7.2, { tembus: true });
    rintangan.push([ax, az, 6.8, 6.8, meta]);
    tambahKolisi3D(ax, 0.08, az, 6.8, 19.5, 6.8, { kategori: 'bangunan' });

    // 4. Apron & Pesawat Terbang RYULAB AIR di timur laut (298, -246)
    tambahUnit('apronBandara', 298, -246, 28, 28, { tembus: true });
    // Kotak kolisi pesawat dibuat daftarkanKendaraanPeta dari dimensi kendaraan
    // (27,4 x 3,6), bukan kotak apron statis yang menghalangi boarding/taxi.

    // 4b. Helipad operasional di apron sisi barat, dekat terminal.
    tambahUnit('helipadBandara', 256, -246, 16, 16, { tembus: true });

    // 4c. Landasan luncur roket di tenggara bandara (312, -212), 26x26m.
    // Cek tabrakan: apron x284-312/z-260..-232 (pad z-225..-199, celah 7m),
    // terminal x222-250, ATC x260-268, runway z-286..-270, totem (270,-244),
    // Jl. Raya Bandara x172-186 — semua bebas, tidak perlu geser.
    tambahUnit('landasanRoket', 312, -212, 26, 26, { tembus: true });
    // Kolisi hanya gantry + tangki (pad/roket/spawn tenggara tetap bebas).
    rintangan.push([307.5, -212, 2.6, 2.6, meta]);        // menara gantry
    rintangan.push([321, -220.8, 4.4, 4.4, meta]);        // tangki bola
    rintangan.push([316.8, -221.3, 5.4, 2.4, meta]);      // tangki horizontal
    rintangan.push([312, -224.4, 24, 0.3, meta]);         // pagar utara
    rintangan.push([299.6, -212, 0.3, 24, meta]);         // pagar barat
    tambahKolisi3D(307.5, 0.08, -212, 2.6, 15.2, 2.6, { kategori: 'bangunan' });
    tambahKolisi3D(321, 0.08, -220.8, 4.4, 5.2, 4.4, { kategori: 'objek' });
    tambahKolisi3D(316.8, 0.08, -221.3, 5.4, 2.6, 2.4, { kategori: 'objek' });

    // 4d. Kolisi detail baru: kolom kanopi terminal, kolom jet bridge,
    // tiang lampu apron, pagar apron selatan/timur (celah gerbang di x 298).
    for (const px of [tx - 6.2, tx + 6.2]) {
      rintangan.push([px, tz + 9.7, 0.5, 0.5, meta]);
      tambahKolisi3D(px, 0.08, tz + 9.7, 0.5, 4.0, 0.5, { kategori: 'objek' });
    }
    rintangan.push([261.1, -234.0, 0.9, 0.9, meta]); // kolom jet bridge
    tambahKolisi3D(261.1, 0.08, -234.0, 0.9, 4.6, 0.9, { kategori: 'objek' });
    for (const [lx, lz] of [[286, -258], [310, -258], [310, -234]]) {
      rintangan.push([lx, lz, 0.5, 0.5, meta]);
      tambahKolisi3D(lx, 0.08, lz, 0.5, 9.0, 0.5, { kategori: 'objek' });
    }
    rintangan.push([290, -231.6, 12, 0.3, meta]);  // pagar apron selatan barat
    rintangan.push([306, -231.6, 12, 0.3, meta]);  // pagar apron selatan timur
    rintangan.push([312.4, -246, 0.3, 28, meta]);  // pagar apron timur
    tambahKolisi3D(290, 0.08, -231.6, 12, 1.6, 0.3, { kategori: 'objek' });
    tambahKolisi3D(306, 0.08, -231.6, 12, 1.6, 0.3, { kategori: 'objek' });
    tambahKolisi3D(312.4, 0.08, -246, 0.3, 1.6, 28, { kategori: 'objek' });

    // 5. Tiang penanda arah & papan totem RYULAB AIRPORT di (270, -244) beserta kolisi 3D
    tambahUnit('totemBandara', 270, -244, 1.2, 1.2, { tembus: true });
    tambahKolisi3D(270, 0, -244, 0.56, 6.5, 0.56, { kategori: 'objek' });
  },
  pembuat: {
    runwayBandara(g, b, { kotak }) {
      kotak(g, b.w, 0.12, b.d, 0x1e293b, 0, 0.06, 0);
      // Garis tepi putih runway
      for (const sz of [-b.d / 2 + 0.6, b.d / 2 - 0.6]) {
        kotak(g, b.w - 2, 0.03, 0.35, 0xf8fafc, 0, 0.135, sz);
      }
      // Marka zebra threshold di kedua ujung
      for (const sx of [-b.w / 2 + 4.5, b.w / 2 - 4.5]) {
        for (let mz = -5.4; mz <= 5.4; mz += 1.8) {
          kotak(g, 5.2, 0.03, 0.82, 0xf8fafc, sx, 0.138, mz);
        }
      }
      // Garis tengah putus-putus
      for (let mx = -b.w / 2 + 14; mx <= b.w / 2 - 14; mx += 11) {
        kotak(g, 5.6, 0.03, 0.42, 0xf8fafc, mx, 0.138, 0);
      }
      // Lampu tepi landasan (emissive halus)
      for (let lx = -b.w / 2 + 6; lx <= b.w / 2 - 6; lx += 14) {
        for (const sz of [-b.d / 2 - 0.5, b.d / 2 + 0.5]) {
          kotak(g, 0.28, 0.32, 0.28, 0xfef08a, lx, 0.22, sz);
        }
      }
    },

    terminalBandara(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, benda, tulisan, daftarPintu, daftarAktor, grupInterior }) {
      const h = 6.2;
      const putih = 0xf1f5f9;
      const navy = 0x16324f;
      const baja = 0x2f3e4e;
      const merah = 0xc81e1e;
      const kaca = 0x5fb6d9;
      const kacaGelap = 0x2e7ea6;
      const aluminium = 0xb8c4cf;

      // Plaza beton bertekstur + lantai lobi + karpet boarding.
      pelatBetonBandara(THREE, g, 36, 24, 0, 0.05, 1.5, '#9aa3ab');
      kotak(g, 27.5, 0.04, 13.5, 0xdde5ec, 0, 0.13, 0);
      kotak(g, 3.4, 0.02, 12.6, navy, 0, 0.155, 0);
      // Marka drop-off kuning di plaza depan.
      kotak(g, 16, 0.02, 0.28, 0xfacc15, 0, 0.115, 11.6);
      for (let mx = -7.5; mx <= 7.5; mx += 2.5) kotak(g, 1.1, 0.02, 0.24, 0xf8fafc, mx, 0.115, 10.6);

      // Fasad kaca berbingkai: plint navy, panel kaca tersegmentasi dengan
      // mullion vertikal + transom horizontal, spandrel putih di atas.
      const fasad = (sz, sw, ox) => {
        for (const s of [-1, 1]) {
          const cx = s * ox;
          kotak(g, sw, 0.85, 0.38, navy, cx, 0.425, sz);
          kotak(g, sw, 1.15, 0.38, putih, cx, h - 0.575, sz);
          kotak(g, sw, 0.16, 0.44, merah, cx, h - 1.22, sz);
          const nPanel = Math.max(3, Math.round(sw / 1.85));
          const lebarPanel = sw / nPanel;
          for (let i = 0; i < nPanel; i++) {
            const px = cx - sw / 2 + lebarPanel * (i + 0.5);
            kotakKaca(g, lebarPanel - 0.14, 3.85, 0.09, i % 2 ? kacaGelap : kaca, 0.42, px, 2.92, sz);
          }
          for (let i = 0; i <= nPanel; i++) {
            kotak(g, 0.13, 4.05, 0.20, baja, cx - sw / 2 + lebarPanel * i, 2.92, sz);
          }
          for (const ty of [0.92, 2.92, 4.92]) kotak(g, sw, 0.13, 0.20, baja, cx, ty, sz);
        }
      };
      fasad(6.83, 11.56, 8.20);
      fasad(-6.83, 11.76, 8.10);
      // Dinding samping: kaca tersegmentasi + kolom sudut.
      for (const sx of [-13.83, 13.83]) {
        kotak(g, 0.38, 0.85, 13.24, navy, sx, 0.425, 0);
        kotak(g, 0.38, 1.15, 13.24, putih, sx, h - 0.575, 0);
        kotak(g, 0.44, 0.16, 13.24, merah, sx, h - 1.22, 0);
        for (let i = 0; i < 7; i++) {
          const pz = -5.67 + i * 1.89;
          kotakKaca(g, 0.09, 3.85, 1.72, i % 2 ? kaca : kacaGelap, 0.42, sx, 2.92, pz);
          kotak(g, 0.20, 4.05, 0.13, baja, sx, 2.92, pz - 0.945);
        }
        kotak(g, 0.20, 4.05, 0.13, baja, sx, 2.92, 6.62);
        for (const ty of [0.92, 4.92]) kotak(g, 0.20, 0.13, 13.24, baja, sx, ty, 0);
      }
      for (const sx of [-13.9, 13.9]) for (const sz of [-6.9, 6.9]) {
        kotak(g, 0.55, h, 0.55, aluminium, sx, h / 2, sz);
      }

      // 2 Pintu Kaca Geser Otomatis (Depan Utama + Gate Apron), bingkai rapi.
      const buatPintuGeser = (nama, dz, lebar) => {
        kotak(g, lebar + 0.5, h - 3.40, 0.40, putih, 0, 3.40 + (h - 3.40) / 2, dz);
        kotak(g, lebar + 0.5, 0.22, 0.46, merah, 0, 3.52, dz);
        for (const s of [-1, 1]) kotak(g, 0.22, 3.45, 0.46, baja, s * (lebar / 2 + 0.14), 1.72, dz);
        const wrap = new THREE.Group();
        wrap.position.set(0, 0, dz);
        g.add(wrap);
        const half = lebar / 2;
        const buatD = (px) => {
          const d = new THREE.Group();
          kotakKaca(d, half - 0.16, 3.10, 0.07, kaca, 0.46, 0, 1.72, 0);
          kotak(d, half - 0.04, 0.14, 0.11, baja, 0, 0.10, 0);
          kotak(d, half - 0.04, 0.14, 0.11, baja, 0, 3.34, 0);
          kotak(d, 0.10, 3.24, 0.11, baja, px > 0 ? -half / 2 + 0.08 : half / 2 - 0.08, 1.72, 0);
          kotak(d, half - 0.30, 0.10, 0.09, merah, 0, 1.05, 0.02);
          d.position.set(px, 0, 0);
          wrap.add(d);
          return d;
        };
        daftarPintu({
          nama,
          jenisGerak: 'geser',
          xDunia: b.x,
          zDunia: b.z + dz,
          lebar,
          tinggi: 3.40,
          tebal: 0.48,
          daunKiri: buatD(-half / 2),
          daunKanan: buatD(half / 2),
          geserMax: half - 0.25
        });
      };
      buatPintuGeser('Pintu Utama Bandara', 6.83, 4.80);
      buatPintuGeser('Pintu Gate 1 Bandara', -6.83, 4.40);

      // Drop-off keberangkatan TIDAK berkanopi pelat sendiri: atap sayap
      // terminal (di bawah) menyapu turun sampai menaungi curb ini, ditopang
      // dua kolom miring berbentuk V dari titik kolisi kolom lama (±6,2; 9,7).
      for (const px of [-6.2, 6.2]) {
        silinder(g, 0.20, 5.5, aluminium, px, 2.75, 9.7, 12);
        const strutV = silinder(g, 0.09, 3.22, baja, px, 6.10, 8.30, 8);
        strutV.rotation.x = -1.05;
        silinder(g, 0.34, 0.22, baja, px, 0.11, 9.7, 12);
      }
      for (let lx = -6; lx <= 6; lx += 3) kotak(g, 1.4, 0.06, 0.30, 0xfef9c3, lx, 5.02, 9.6);
      tulisan(g, 'KEBERANGKATAN • DEPARTURES', 8.6, '#16324f', 0, 4.95, 7.08);
      // Bollard + planter di depan pintu.
      for (const px of [-3.6, -1.8, 1.8, 3.6]) {
        silinder(g, 0.11, 0.85, baja, px, 0.43, 10.9, 10);
        silinder(g, 0.115, 0.16, 0xfacc15, px, 0.72, 10.9, 10);
      }
      // Planter berbingkai: tanah gelap, tangkai bercabang, daun oval
      // berurat, bunga berkelopak + putik (bukan bola hijau polos).
      for (const px of [-9.5, 9.5]) {
        kotak(g, 3.55, 0.10, 1.05, 0x475569, px, 0.05, 8.6);
        kotak(g, 3.4, 0.50, 0.9, 0x64748b, px, 0.32, 8.6);
        kotak(g, 3.52, 0.09, 1.02, 0x94a3b8, px, 0.60, 8.6);
        kotak(g, 3.24, 0.05, 0.76, 0x3d2a18, px, 0.645, 8.6);
        const paletBunga = [0xe84393, 0xfacc15, 0xef4444, 0xa855f7];
        for (let i = 0; i < 5; i++) {
          const tx = px - 1.3 + i * 0.65, tz = 8.6 + (i % 2 ? 0.13 : -0.13);
          const tinggi = 0.55 + (i % 3) * 0.12;
          const tangkai = silinder(g, 0.022, tinggi, 0x3e7d33, tx, 0.67 + tinggi / 2, tz, 6);
          tangkai.rotation.z = (i % 2 ? -0.09 : 0.09);
          const cabang = silinder(g, 0.014, 0.34, 0x4d9e3d, tx + 0.09, 0.67 + tinggi * 0.7, tz, 5);
          cabang.rotation.z = -0.85;
          for (let d = 0; d < 6; d++) {
            const a = i * 1.7 + d * 2.4;
            const lx = tx + Math.cos(a) * 0.15, lz = tz + Math.sin(a) * 0.15;
            const ly = 0.78 + tinggi * (0.25 + d * 0.13);
            const daunM = benda(g, new THREE.SphereGeometry(0.11, 8, 6),
              d % 2 ? 0x2f7d32 : 0x43a047, lx, ly, lz);
            daunM.scale.set(1.5, 0.28, 0.75); daunM.rotation.y = -a; daunM.rotation.z = 0.4;
            const urat = kotak(g, 0.26, 0.012, 0.02, 0x1b5e20, lx, ly + 0.012, lz);
            urat.rotation.y = -a; urat.rotation.z = 0.4;
          }
          const fy = 0.72 + tinggi;
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + i;
            const kelopak = benda(g, new THREE.SphereGeometry(0.06, 7, 5),
              paletBunga[i % paletBunga.length],
              tx + Math.cos(a) * 0.068, fy, tz + Math.sin(a) * 0.068);
            kelopak.scale.set(1.25, 0.38, 0.8); kelopak.rotation.y = -a;
          }
          benda(g, new THREE.SphereGeometry(0.036, 7, 5), 0xf59e0b, tx, fy + 0.02, tz);
          benda(g, new THREE.SphereGeometry(0.042, 7, 5),
            paletBunga[(i + 2) % paletBunga.length], tx + 0.23, 0.67 + tinggi * 0.7 + 0.14, tz);
        }
      }
      // Tiang bendera di plaza.
      for (const [px, warnaB] of [[-12.5, merah], [12.5, navy]]) {
        silinder(g, 0.07, 7.5, aluminium, px, 3.75, 10.5, 8);
        kotak(g, 1.7, 1.05, 0.05, warnaB, px + 0.88, 6.85, 10.5);
      }

      // Queue #3 anti-templating — identitas terminal penumpang: SATU atap
      // sayap airfoil (atapSayapTerminal), bukan slab clerestory ditumpuk
      // atap bertingkat template. Profil melengkung dari tepi airside utara,
      // memuncak di atas lobi check-in, lalu menyapu turun menaungi curb
      // drop-off selatan; ujung timur-barat meruncing + swept-back seperti
      // wingtip. Sirip ekor tegak di ujung barat jadi penanda dari apron.
      const atapSayapTerminal = new THREE.Group();
      g.add(atapSayapTerminal);
      const profilSayap = [ // [z, y, lebarStrip]
        [-8.1, h + 0.55, 1.7], [-6.2, h + 1.25, 2.2], [-3.6, h + 1.85, 3.1],
        [-0.4, h + 2.12, 3.4], [2.9, h + 1.92, 3.3], [5.9, h + 1.38, 2.8],
        [8.4, h + 0.55, 2.4], [10.4, h - 0.62, 1.9]
      ];
      for (let i = 0; i < profilSayap.length; i++) {
        const [pz, py, lebar] = profilSayap[i];
        const berikut = profilSayap[Math.min(i + 1, profilSayap.length - 1)];
        const sebelum = profilSayap[Math.max(i - 1, 0)];
        const kemiringan = Math.atan2(-(berikut[1] - sebelum[1]), berikut[0] - sebelum[0]);
        for (let j = 0; j < 7; j++) {
          const px = -13.5 + j * 4.5;
          const runcing = 1 - Math.pow(Math.abs(px) / 15.75, 2) * 0.30;
          const segmen = kotak(atapSayapTerminal, 4.62, 0.26, lebar * runcing + 0.22,
            i === profilSayap.length - 1 ? merah : aluminium,
            px, py - Math.pow(Math.abs(px) / 15.75, 2) * 0.55,
            pz - Math.pow(Math.abs(px) / 15.75, 2) * 1.9);
          segmen.rotation.x = kemiringan;
        }
      }
      // Pita clerestory kaca inset menutup celah fasad -> sayap (cahaya lobi).
      for (const sz of [-6.70, 6.70]) kotakKaca(atapSayapTerminal, 27.4, 1.05, 0.10, kacaGelap, 0.48, 0, h + 0.52, sz);
      for (const sx of [-13.70, 13.70]) kotakKaca(atapSayapTerminal, 0.10, 0.70, 13.4, kacaGelap, 0.48, sx, h + 0.35, 0);
      // Tulang punggung skylight mengikuti puncak sayap di atas lobi.
      for (let j = 0; j < 7; j++) {
        const px = -13.5 + j * 4.5;
        const droop = Math.pow(Math.abs(px) / 15.75, 2);
        const skylight = kotakKaca(atapSayapTerminal, 4.3, 0.10, 1.55, 0x9fd8ef, 0.55,
          px, h + 2.30 - droop * 0.55, -0.4 - droop * 1.9);
        skylight.rotation.x = 0.03;
      }
      // Sirip ekor (vertical stabilizer) di wingtip barat + stripe merah.
      const siripEkorTerminal = new THREE.Group();
      siripEkorTerminal.position.set(-14.6, h + 0.9, -3.4);
      atapSayapTerminal.add(siripEkorTerminal);
      const sirip = kotak(siripEkorTerminal, 0.34, 3.6, 4.6, navy, 0, 1.7, 0);
      sirip.rotation.x = 0.16;
      const siripMiring = kotak(siripEkorTerminal, 0.34, 3.9, 0.85, navy, 0, 1.55, 2.35);
      siripMiring.rotation.x = 0.62;
      const stripeSirip = kotak(siripEkorTerminal, 0.40, 0.72, 4.15, merah, 0, 2.55, -0.1);
      stripeSirip.rotation.x = 0.16;
      kotak(siripEkorTerminal, 0.40, 0.30, 4.3, putih, 0, 1.95, 0.02).rotation.x = 0.16;
      // Signage tergantung di leading edge selatan + tepi airside utara.
      kotak(g, 17.5, 1.55, 0.30, merah, 0, h - 0.72, 11.05);
      tulisan(g, 'RYULAB AIRPORT', 16.6, '#c81e1e', 0, h - 0.72, 11.24);
      kotak(g, 17.5, 1.55, 0.30, merah, 0, h + 0.42, -8.85);
      const papanGate = tulisan(g, 'RYULAB AIRPORT • GATE 1', 13.5, '#c81e1e', 0, h + 0.42, -9.04);
      papanGate.rotation.y = Math.PI;

      // Jet bridge dari sudut timur laut terminal ke arah apron.
      const jb = new THREE.Group();
      jb.position.set(13.0, 0, -7.0);
      jb.rotation.y = -1.05;
      g.add(jb);
      kotak(jb, 2.3, 2.5, 2.6, aluminium, 0, 3.6, 0);
      kotak(jb, 2.0, 2.2, 19.0, putih, 0, 3.75, -10.8);
      kotak(jb, 2.15, 0.28, 19.2, baja, 0, 4.98, -10.8);
      kotak(jb, 2.15, 0.30, 19.2, navy, 0, 2.52, -10.8);
      for (const sx of [-1.02, 1.02]) {
        kotakKaca(jb, 0.07, 0.85, 18.0, kacaGelap, 0.55, sx, 4.25, -10.8);
        for (let mz = -19.5; mz <= -2.0; mz += 1.7) kotak(jb, 0.10, 2.2, 0.14, baja, sx, 3.75, mz);
      }
      kotak(jb, 2.5, 2.7, 2.2, baja, 0, 3.65, -20.8);
      kotakKaca(jb, 1.9, 1.1, 0.08, kaca, 0.5, 0, 4.1, -21.92);
      // Kolom penyangga + roda bogie jet bridge (kolisi di rencana: 254.7,-232.9).
      silinder(jb, 0.34, 2.6, baja, 0, 1.3, -14.0, 12);
      kotak(jb, 1.7, 0.5, 0.9, baja, 0, 0.42, -14.0);
      for (const sx of [-0.62, 0.62]) {
        const rodaJb = silinder(jb, 0.34, 0.24, 0x1d1f23, sx, 0.34, -14.0, 14);
        rodaJb.rotation.z = Math.PI / 2;
      }

      // Interior Terminal (Check-in, X-ray, kursi tunggu, APAR)
      if (typeof buatProperti === 'function') {
        const ig = grupInterior ? grupInterior(g, 110) : g;
        for (const lx of [-8.0, 0, 8.0]) {
          kotakKaca(ig, 3.4, 0.08, 0.42, 0xfef9c3, 0.9, lx, h - 0.18, 0);
        }
        buatProperti('mejaCheckin', THREE, ig, { x: -8.6, y: 0.14, z: -3.6, label: 'CHECK-IN • RYULAB AIR', tanpaLOD: modeEtalase });
        buatProperti('xrayBagasi', THREE, ig, { x: -4.2, y: 0.14, z: 2.2, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 6.6, y: 0.14, z: 1.4, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 9.0, y: 0.14, z: 1.4, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 6.6, y: 0.14, z: -2.6, putarY: Math.PI, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('bangkuTaman', THREE, ig, { x: 9.0, y: 0.14, z: -2.6, putarY: Math.PI, w: 2.0, warnaKayu: 0x334155, tanpaLOD: modeEtalase });
        buatProperti('tempatSampah', THREE, ig, { x: 3.4, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
        buatProperti('tabungApar', THREE, ig, { x: -12.8, y: 0.14, z: 5.8, tanpaLOD: modeEtalase });
      }

      // Petugas Bandara Check-In di dalam terminal
      if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
        const dtPb = DAFTAR_TOKOH.find(tk => tk.nama === 'Petugas Bandara');
        if (dtPb) {
          const ak = buatKarakter(THREE, { ...dtPb, lambai: false });
          const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtPb.tinggi || 1.01) : 0.72;
          ak.scale.setScalar(sk);
          ak.position.set(-8.6, 0.15, -4.8);
          ak.rotation.y = 0;
          ak.userData.nama = 'Petugas Check-In Bandara';
          ak.userData.namaTokoh = 'Petugas Bandara';
          ak.userData.gerakTugas = 'terima_tamu';
          g.add(ak);
          daftarAktor(ak);
        }
      }
    },
    menaraAtc(g, b, { THREE, kotak, kotakKaca, silinder, benda, tulisan, panelHS, ventilasiHS, plinthHS, lisHS }) {
      const putih = 0xe8edf2;
      const navy = 0x16324f;
      const baja = 0x2f3e4e;
      const merah = 0xc81e1e;
      const kaca = 0x3fa7cf;
      const aluminium = 0xb8c4cf;
      // Podium dasar berpintu + jendela + lis.
      kotak(g, 7.0, 0.35, 7.0, baja, 0, 0.18, 0);
      kotak(g, 6.8, 3.6, 6.8, navy, 0, 2.0, 0);
      kotak(g, 7.0, 0.28, 7.0, merah, 0, 3.92, 0);
      kotakKaca(g, 1.5, 2.6, 0.12, kaca, 0.5, 0, 1.45, 3.44);
      kotak(g, 1.7, 0.16, 0.18, aluminium, 0, 2.82, 3.44);
      for (const sx of [-2.3, 2.3]) {
        kotakKaca(g, 1.5, 1.3, 0.12, kaca, 0.5, sx, 2.2, 3.44);
        kotak(g, 1.66, 0.12, 0.18, aluminium, sx, 1.48, 3.44);
        kotakKaca(g, 0.12, 1.3, 1.5, kaca, 0.5, sx > 0 ? 3.44 : -3.44, 2.2, 0);
      }
      tulisan(g, 'MENARA ATC', 4.4, '#16324f', 0, 3.35, 3.52);
      // Hard surface Tahap 5 dunia: plinth podium, ventilasi samping,
      // panel akses batang, lis balkon (teks tidak tertutup)
      plinthHS(g, 6.6, 0, 0.02, 3.48, { warna: baja });
      const ventAtc = ventilasiHS(g, 1.1, 0.8, 3.44, 1.05, -1.8);
      ventAtc.rotation.y = Math.PI / 2;
      const panelBatang = panelHS(g, 1.15, 1.7, 0xd7dee6, 0, 8.0, 2.15, { seam: true });
      panelBatang.rotation.x = -0.045;
      lisHS(g, 7.2, baja, 0, 14.96, 3.68, { tinggi: 0.10, dalam: 0.12 });
      // Batang menara meruncing (prisma 4 sisi) + rusuk sudut + celah jendela.
      const batang = benda(g, new THREE.CylinderGeometry(2.55, 3.25, 11.0, 4), putih, 0, 9.55, 0);
      batang.rotation.y = Math.PI / 4;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const rusuk = kotak(g, 0.22, 11.0, 0.22, aluminium, sx * 1.98, 9.55, sz * 1.98);
        rusuk.rotation.z = -sx * 0.045;
        rusuk.rotation.x = sz * 0.045;
      }
      for (const y of [6.4, 9.4, 12.4]) {
        kotak(g, 4.62 - (y - 6.4) * 0.07, 0.34, 4.62 - (y - 6.4) * 0.07, merah, 0, y, 0);
        kotakKaca(g, 0.85, 1.5, 0.10, kaca, 0.55, 0, y + 1.35, 2.18 - (y - 6.4) * 0.035);
      }
      // Balkon keliling dengan pagar sebelum kabin.
      kotak(g, 7.3, 0.42, 7.3, baja, 0, 15.25, 0);
      kotak(g, 7.5, 0.16, 7.5, merah, 0, 15.52, 0);
      for (let i = -3; i <= 3; i++) {
        kotak(g, 0.07, 0.85, 0.07, aluminium, i * 1.05, 16.0, 3.58);
        kotak(g, 0.07, 0.85, 0.07, aluminium, i * 1.05, 16.0, -3.58);
        kotak(g, 0.07, 0.85, 0.07, aluminium, 3.58, 16.0, i * 1.05);
        kotak(g, 0.07, 0.85, 0.07, aluminium, -3.58, 16.0, i * 1.05);
      }
      for (const sz of [-3.58, 3.58]) kotak(g, 7.3, 0.08, 0.08, aluminium, 0, 16.44, sz);
      for (const sx of [-3.58, 3.58]) kotak(g, 0.08, 0.08, 7.3, aluminium, sx, 16.44, 0);
      // Kabin kaca miring: lebih lebar di atas, mullion miring mengikuti kaca.
      const kabin = benda(g, new THREE.CylinderGeometry(4.35, 3.55, 2.7, 8), kaca, 0, 17.55, 0);
      kabin.material = buatMaterialToon(THREE, { color: kaca, transparent: true, opacity: 0.52 });
      kabin.material.userData = { jenisPBR: 'kaca' };
      kabin.rotation.y = Math.PI / 8;
      kotak(g, 6.4, 0.35, 6.4, navy, 0, 16.28, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const mullion = kotak(g, 0.16, 2.95, 0.16, baja, Math.sin(a) * 3.95, 17.55, Math.cos(a) * 3.95);
        mullion.rotation.z = -Math.sin(a) * 0.29;
        mullion.rotation.x = Math.cos(a) * 0.29;
      }
      for (const [y, r] of [[16.35, 3.62], [18.78, 4.42]]) {
        const cincin = benda(g, new THREE.TorusGeometry(r, 0.09, 8, 8), baja, 0, y, 0);
        cincin.rotation.x = Math.PI / 2;
        cincin.rotation.z = Math.PI / 8;
      }
      // Atap kabin overhang berlapis + radar + antena + beacon.
      const atapKabin = benda(g, new THREE.CylinderGeometry(4.95, 4.95, 0.34, 8), merah, 0, 19.12, 0);
      atapKabin.rotation.y = Math.PI / 8;
      const atapAtas = benda(g, new THREE.CylinderGeometry(4.35, 4.65, 0.30, 8), baja, 0, 19.44, 0);
      atapAtas.rotation.y = Math.PI / 8;
      silinder(g, 0.30, 0.85, aluminium, 0, 20.0, 0, 12);
      const radar = kotak(g, 3.4, 0.16, 0.85, putih, 0, 20.55, 0);
      radar.rotation.y = 0.5;
      kotak(g, 3.4, 0.10, 0.18, merah, 0, 20.68, 0).rotation.y = 0.5;
      const matBeaconAtc = new THREE.MeshLambertMaterial({ color: 0xff6b5e, emissive: 0x3a0d0d });
      const posisiBeaconAtc = [];
      for (const [px, pz, t] of [[-2.6, -2.2, 2.6], [2.8, -1.8, 1.9], [2.4, 2.5, 1.5]]) {
        silinder(g, 0.045, t, baja, px, 19.6 + t / 2, pz, 6);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matBeaconAtc);
        beacon.position.set(px, 19.68 + t, pz); beacon.castShadow = false; g.add(beacon);
        posisiBeaconAtc.push({ x: px, y: 19.68 + t, z: pz });
      }
      // Beacon menyala merah HDR malam/sore (bloom) via lampu otonom;
      // spawn ?spawn=atc kini jarak 60 agar beacon tidak terpotong.
      if (typeof daftarkanLampuOtonom === 'function')
        daftarkanLampuOtonom({ tipe: 'jembatan', grup: g, posisiLokal: posisiBeaconAtc,
          panelMaterial: [matBeaconAtc], berkas: [], pendar: [],
          warnaNyala: 0xff2a1a, warnaSore: 0xff4a2a, warnaMati: 0x3a0d0d,
          warnaCahaya: 0xff5040, jarak: 22, intensitasMalam: 0.9, intensitasSore: 0.45 });
      tulisan(g, 'ATC TOWER', 4.6, '#16324f', 0, 15.25, 3.72);
    },
    apronBandara(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, benda, tulisan, daftarAktor }) {
      const baja = 0x2f3e4e;
      const kuning = 0xfacc15;
      const putih = 0xf8fafc;
      const merah = 0xc81e1e;
      // Pelat apron beton bertekstur + hamparan beton penghubung ke terminal
      // dan helipad (di bawah dek helipad/plaza, mengganti tanah putih kosong).
      pelatBetonBandara(THREE, g, 86, 30, -29, 0.02, 1, '#6e777f');
      pelatBetonBandara(THREE, g, 28, 28, 0, 0.055, 0, '#78818a');
      // Taxiway penghubung apron -> runway (lokal z -14..-24) + garis tengah.
      pelatBetonBandara(THREE, g, 12, 11, 0, 0.045, -19, '#5f686f');
      kotak(g, 0.5, 0.04, 10.6, kuning, 0, 0.12, -19);
      for (const sx of [-5.6, 5.6]) {
        kotak(g, 0.22, 0.025, 10.6, putih, sx, 0.115, -19);
        for (let lz = -23.5; lz <= -14.5; lz += 3) {
          silinder(g, 0.13, 0.22, 0x2563eb, sx, 0.16, lz, 10);
        }
      }
      // Marka stand parkir pesawat: garis lead-in, stop bar, kotak peralatan.
      kotak(g, 0.55, 0.04, 22, kuning, 0, 0.12, 0);
      kotak(g, 5.2, 0.04, 0.6, kuning, 0, 0.122, -9.5);
      kotak(g, 4.6, 0.025, 0.42, putih, 0, 0.118, 10.5);
      for (const [mx, mz, mw, md] of [[-10.5, -6, 7, 0.26], [-10.5, 6, 7, 0.26], [-14, 0, 0.26, 12.3]]) {
        kotak(g, mw, 0.025, md, putih, mx, 0.112, mz);
      }
      const nomorStand = tulisan(g, 'STAND 1', 5.2, '#3f4750', 6.8, 0.12, 8.6);
      nomorStand.rotation.x = -Math.PI / 2;
      // Kerucut pengaman mengelilingi stand.
      for (const [cx, cz] of [[-8, -10], [8, -10], [-8, 10], [8, 10], [-11, 0], [11, 0]]) {
        benda(g, new THREE.ConeGeometry(0.44, 1.05, 12), 0xf97316, cx, 0.62, cz);
        kotak(g, 0.8, 0.08, 0.8, 0x9a3412, cx, 0.14, cz);
        silinder(g, 0.29, 0.18, putih, cx, 0.66, cz, 12);
      }
      // Tiang lampu apron (floodlight) 3 titik, kolisi di rencana.
      for (const [lx, lz] of [[-12, -12], [12, -12], [12, 12]]) {
        silinder(g, 0.16, 9.0, baja, lx, 4.5, lz, 10);
        silinder(g, 0.42, 0.35, baja, lx, 0.18, lz, 12);
        const kepala = kotak(g, 1.9, 0.55, 0.35, baja, lx, 9.15, lz);
        kepala.rotation.y = Math.atan2(-lx, -lz);
        for (let i = -1; i <= 1; i++) {
          const lampu = kotak(g, 0.5, 0.36, 0.08, 0xfef9c3,
            lx + Math.cos(kepala.rotation.y) * i * 0.6 - Math.sin(kepala.rotation.y) * 0.2,
            9.15, lz - Math.sin(kepala.rotation.y) * i * 0.6 - Math.cos(kepala.rotation.y) * 0.2);
          lampu.rotation.y = kepala.rotation.y;
        }
      }
      // Pagar apron selatan + timur dengan celah gerbang di tengah selatan.
      const pagar = (x0, z0, x1, z1) => {
        const panjang = Math.hypot(x1 - x0, z1 - z0);
        const sudut = Math.atan2(x1 - x0, z1 - z0);
        for (const y of [0.55, 1.05, 1.55]) {
          const rel = kotak(g, 0.06, 0.07, panjang, 0x8fa3b5, (x0 + x1) / 2, y, (z0 + z1) / 2);
          rel.rotation.y = sudut;
        }
        const n = Math.max(2, Math.round(panjang / 2.4));
        for (let i = 0; i <= n; i++) {
          kotak(g, 0.09, 1.65, 0.09, baja, x0 + ((x1 - x0) * i) / n, 0.83, z0 + ((z1 - z0) * i) / n);
        }
        // Kawat miring tipis antar tiang agar terbaca pagar kawat.
        for (let i = 0; i < n; i++) {
          const ax = x0 + ((x1 - x0) * i) / n, az = z0 + ((z1 - z0) * i) / n;
          const bx = x0 + ((x1 - x0) * (i + 1)) / n, bz = z0 + ((z1 - z0) * (i + 1)) / n;
          const kawat = kotak(g, 0.03, 0.03, Math.hypot(bx - ax, bz - az, 1.0), 0xaebfcc,
            (ax + bx) / 2, 1.05, (az + bz) / 2);
          kawat.rotation.y = sudut;
          kawat.rotation.x = 0.62;
        }
      };
      pagar(-14, 14.4, -2, 14.4);
      pagar(2, 14.4, 14, 14.4);
      pagar(14.4, -14, 14.4, 14);
      // Gerbang pagar terbuka di celah selatan.
      const gerbang = kotak(g, 0.06, 1.3, 3.6, 0x8fa3b5, 3.4, 0.85, 13.2);
      gerbang.rotation.y = 0.9;

      // Peralatan darat: tangga pesawat, gerobak bagasi, GPU, truk tangki kecil.
      const tangga = new THREE.Group();
      tangga.position.set(-11.5, 0, 8.5);
      tangga.rotation.y = 0.5;
      g.add(tangga);
      kotak(tangga, 1.6, 0.5, 3.6, putih, 0, 0.65, 0);
      kotakKaca(tangga, 1.4, 0.7, 0.9, 0x3fa7cf, 0.55, 0, 1.25, 1.55);
      for (let i = 0; i < 8; i++) {
        kotak(tangga, 1.25, 0.10, 0.42, aluminiumTangga(i), 0, 0.95 + i * 0.34, 1.1 - i * 0.40);
      }
      function aluminiumTangga() { return 0xb8c4cf; }
      for (const sx of [-0.68, 0.68]) {
        const relT = kotak(tangga, 0.07, 0.07, 3.6, baja, sx, 2.35, -0.35);
        relT.rotation.x = 0.71;
        for (const sz of [-1.35, 1.35]) {
          const rodaT = silinder(tangga, 0.34, 0.22, 0x1d1f23, sx, 0.34, sz, 14);
          rodaT.rotation.z = Math.PI / 2;
        }
      }
      kotak(tangga, 1.5, 0.12, 1.0, baja, 0, 3.72, -2.15);
      // Gerobak bagasi berkanopi + koper warna-warni.
      const gerobak = new THREE.Group();
      gerobak.position.set(10.8, 0, 6.5);
      gerobak.rotation.y = -0.35;
      g.add(gerobak);
      kotak(gerobak, 1.7, 0.18, 3.2, baja, 0, 0.55, 0);
      kotak(gerobak, 1.85, 0.14, 3.35, merah, 0, 2.05, 0);
      for (const sx of [-0.78, 0.78]) for (const sz of [-1.5, 1.5]) {
        kotak(gerobak, 0.09, 1.5, 0.09, baja, sx, 1.3, sz);
        const rodaG = silinder(gerobak, 0.30, 0.20, 0x1d1f23, sx, 0.30, sz * 0.82, 12);
        rodaG.rotation.z = Math.PI / 2;
      }
      const warnaKoper = [0x2563eb, 0xf59e0b, 0x16a34a, 0x9333ea, 0xdc2626, 0x0ea5e9];
      warnaKoper.forEach((wk, i) => {
        kotak(gerobak, 0.62, 0.85, 0.30, wk, -0.42 + (i % 2) * 0.84, 1.08, -1.05 + Math.floor(i / 2) * 1.0);
      });
      // Unit daya darat (GPU) + kabel.
      kotak(g, 1.5, 1.05, 2.3, 0xf59e0b, 9.6, 0.72, -6.5);
      kotak(g, 1.56, 0.16, 2.36, baja, 9.6, 1.32, -6.5);
      tulisan(g, 'GPU', 1.1, '#92400e', 9.6, 0.85, -5.32);
      for (const sx of [-0.6, 0.6]) for (const sz of [-0.85, 0.85]) {
        const rodaU = silinder(g, 0.26, 0.18, 0x1d1f23, 9.6 + sx, 0.26, -6.5 + sz, 12);
        rodaU.rotation.z = Math.PI / 2;
      }
      // Papan petunjuk apron.
      for (const px of [-13.2, -9.8]) kotak(g, 0.14, 2.2, 0.14, baja, px, 1.1, -12.8);
      kotak(g, 4.2, 1.0, 0.14, 0x16324f, -11.5, 2.35, -12.8);
      tulisan(g, 'APRON • STAND 1', 3.9, '#16324f', -11.5, 2.35, -12.68);
      const papanApronBelakang = tulisan(g, 'GATE 1 ← • TAXIWAY A →', 3.9, '#16324f', -11.5, 2.35, -12.92);
      papanApronBelakang.rotation.y = Math.PI;
      // Papan arah taxiway di mulut taxiway, terbaca dua sisi.
      for (const px of [-6.8, -3.2]) kotak(g, 0.14, 2.0, 0.14, baja, px, 1.0, -15.5);
      kotak(g, 4.4, 1.0, 0.14, 0x111827, -5.0, 2.15, -15.5);
      tulisan(g, 'TAXIWAY A → RUNWAY', 4.1, '#111827', -5.0, 2.15, -15.38);
      const papanTaxiBelakang = tulisan(g, '← APRON • GATE 1', 4.1, '#111827', -5.0, 2.15, -15.62);
      papanTaxiBelakang.rotation.y = Math.PI;

      if (typeof buatProperti === 'function') {
        // Parkir SIAP TAKEOFF di threshold barat runway (228,-278), hidung
        // menghadap timur (+X) sejajar runway z=-278: throttle langsung
        // menggelinding lurus di runway tanpa taxi alignment melintasi
        // runway ke laut. Ekor x±214,4 di threshold, hidung x±241,7,
        // bentang sayap z -290,4..-265,6. Di etalase tetap di tengah unit.
        // Lokal terhadap unit apron (298,-246): (-70,-32).
        if (modeEtalase) {
          buatProperti('pesawatTerbang', THREE, g, { x: 0, y: 0.11, z: 0, putarY: Math.PI / 2, tanpaLOD: true });
        } else {
          buatProperti('pesawatTerbang', THREE, g, { x: -70, y: 0.11, z: -32, putarY: Math.PI / 2 });
        }
      }
      if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
        const spawn = (nm, label, lx, lz, ry, gerak) => {
          const dt = DAFTAR_TOKOH.find(tk => tk.nama === nm);
          if (!dt) return;
          const ak = buatKarakter(THREE, { ...dt, lambai: false });
          const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dt.tinggi || 1.02) : 0.72;
          ak.scale.setScalar(sk);
          ak.position.set(lx, 0.12, lz);
          ak.rotation.y = ry;
          ak.userData.nama = label;
          ak.userData.namaTokoh = nm;
          ak.userData.gerakTugas = gerak;
          g.add(ak);
          daftarAktor(ak);
        };
        spawn('Pilot', 'Kapten Pilot RYULAB Air', -7.2, 9.8, 0.35, 'bos_eksekutif');
        spawn('Petugas Bandara', 'Ground Staff Apron', -4.6, 11.4, -0.45, 'lapor_radio_ht');
      }
    },
    helipadBandara(g, b, { THREE, modeEtalase, silinder, kotak }) {
      silinder(g, 7.6, 0.18, 0x29445a, 0, 0.09, 0, 40);
      silinder(g, 7.15, 0.05, 0x53a9c6, 0, 0.205, 0, 40);
      for (const side of [-1, 1]) {
        kotak(g, 0.24, 0.035, 3.2, 0xf4f8fb, side * 0.62, 0.25, 0);
        kotak(g, 1.45, 0.035, 0.24, 0xf4f8fb, side * 1.22, 0.25, 0);
      }
      if (typeof buatProperti === 'function') {
        // Roda duduk tepat di atas dek helipad; rotor punya ruang bebas.
        // Merah seperti referensi AW139 user, stripe putih ada di modelnya.
        buatProperti('helikopter', THREE, g, { x: 0, y: 0.03, z: 0, warna: 0xc81e1e, tanpaLOD: modeEtalase });
      }
    },

    landasanRoket(g, b, { THREE, modeEtalase, kotak, kotakKaca, silinder, tulisan, benda }) {
      const beton = 0x9aa3ab, betonGelap = 0x6b7280, baja = 0x475569;
      const merah = 0xc81e1e, putih = 0xf8fafc, kuning = 0xfacc15, gelap = 0x1e293b;
      // Balok antar dua titik (truss gantry, lengan, pipa miring).
      const balokAntar = (ax, ay, az, bx, by, bz, tebal, warna) => {
        const a = new THREE.Vector3(ax, ay, az), c = new THREE.Vector3(bx, by, bz);
        const arah = new THREE.Vector3().subVectors(c, a);
        const mesh = kotak(g, tebal, arah.length(), tebal, warna,
          (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize());
        return mesh;
      };

      // Material pad toon eksplisit (tangga karakter),
      // envMapIntensity nyaris 0, dan abaikanPBR agar peningkatan PBR dunia
      // tidak mengubahnya jadi PBR mengkilap seperti cermin/kaca.
      const bahanPadMatte = warna => {
        const mat = buatMaterialToon(THREE, { color: warna });
        mat.userData = { abaikanPBR: true, padRoketMatte: true };
        return mat;
      };
      const jadikanMatte = (mesh, warna) => {
        mesh.material = bahanPadMatte(warna);
        mesh.userData = Object.assign({}, mesh.userData, { abaikanPBR: true });
        mesh.receiveShadow = true;
        return mesh;
      };
      // Pelat beton pad 26x26 + sambungan dilatasi + lingkaran luncur terangkat
      // (permukaan atas y=0,16; kaki roket spawn y=0,03+0,13 duduk tepat di sini).
      jadikanMatte(kotak(g, 26, 0.12, 26, beton, 0, 0.06, 0), beton);
      for (const p of [-8.7, 0, 8.7]) {
        jadikanMatte(kotak(g, 25.6, 0.02, 0.12, betonGelap, 0, 0.125, p), betonGelap);
        jadikanMatte(kotak(g, 0.12, 0.02, 25.6, betonGelap, p, 0.125, 0), betonGelap);
      }
      jadikanMatte(silinder(g, 5.2, 0.16, 0xb6bec7, 0, 0.08, 0, 44), 0xb6bec7);
      const cincinMarka = (rDalam, rLuar, warna) => {
        const ring = benda(g, new THREE.RingGeometry(rDalam, rLuar, 48), warna, 0, 0.168, 0);
        ring.rotation.x = -Math.PI / 2;
        return jadikanMatte(ring, warna);
      };
      cincinMarka(4.82, 5.08, putih);
      cincinMarka(2.72, 2.92, merah);
      jadikanMatte(kotak(g, 9.4, 0.02, 0.30, putih, 0, 0.165, 0), putih);
      jadikanMatte(kotak(g, 0.30, 0.02, 9.4, putih, 0, 0.165, 0), putih);
      // Garis hazard kuning-hitam mengelilingi lingkaran pad.
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const strip = kotak(g, 1.05, 0.025, 0.42, i % 2 ? gelap : kuning,
          Math.sin(a) * 5.75, 0.135, Math.cos(a) * 5.75);
        strip.rotation.y = a;
        jadikanMatte(strip, i % 2 ? gelap : kuning);
      }
      // Parit/dudukan tahan api di bawah roket: cakram gelap + ring mount +
      // 4 tiang hold-down diagonal (bebas dari kaki mata angin & badan roket).
      jadikanMatte(silinder(g, 1.72, 0.03, 0x27272a, 0, 0.165, 0, 36), 0x27272a);
      const ringMount = benda(g, new THREE.TorusGeometry(1.38, 0.09, 10, 36), baja, 0, 0.24, 0);
      ringMount.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        kotak(g, 0.20, 0.42, 0.20, merah, Math.sin(a) * 1.48, 0.34, Math.cos(a) * 1.48);
      }
      // Tulisan cat di beton sisi selatan pad, terbaca dari arah spawn.
      const catPad = tulisan(g, 'LANDASAN LUNCUR', 7.2, '#1e3a5f', 0, 0.14, 8.9);
      catPad.rotation.x = -Math.PI / 2;

      // ---- Menara gantry truss di barat roket (x lokal -4,5), tinggi ±15 ----
      const gx0 = -5.6, gx1 = -3.4, gz = 1.1, gTinggi = 15;
      for (const px of [gx0, gx1]) for (const pz of [-gz, gz]) {
        kotak(g, 0.24, gTinggi, 0.24, baja, px, gTinggi / 2, pz);
        kotak(g, 0.62, 0.30, 0.62, betonGelap, px, 0.15, pz);
      }
      for (let tingkat = 0; tingkat <= 6; tingkat++) {
        const y = 0.4 + tingkat * 2.43;
        for (const px of [gx0, gx1]) kotak(g, 0.16, 0.16, gz * 2, baja, px, y, 0);
        for (const pz of [-gz, gz]) kotak(g, gx1 - gx0, 0.16, 0.16, baja, (gx0 + gx1) / 2, y, pz);
        if (tingkat < 6) {
          const yAtas = 0.4 + (tingkat + 1) * 2.43;
          const flip = tingkat % 2 ? 1 : -1;
          // Diagonal di muka selatan/utara + muka barat.
          for (const pz of [-gz, gz]) {
            balokAntar(gx0, y, pz, gx1, yAtas, pz, 0.11, flip > 0 ? baja : merah);
          }
          balokAntar(gx0, y, -gz * flip, gx0, yAtas, gz * flip, 0.11, baja);
        }
      }
      kotak(g, 2.7, 0.28, 2.7, gelap, -4.5, gTinggi + 0.14, 0); // dek puncak
      silinder(g, 0.05, 2.2, baja, -4.5, gTinggi + 1.3, 0, 6);  // tiang penangkal petir
      benda(g, new THREE.SphereGeometry(0.13, 10, 8), merah, -4.5, gTinggi + 2.45, 0);
      // Lengan crane puncak berhenti di x=-1,9 (bebas jalur naik roket).
      kotak(g, 3.4, 0.22, 0.22, merah, -3.6, gTinggi - 0.35, 0);
      balokAntar(-5.4, gTinggi + 0.1, 0, -2.0, gTinggi - 0.3, 0, 0.07, baja);
      silinder(g, 0.025, 1.6, gelap, -2.05, gTinggi - 1.25, 0, 5);
      kotak(g, 0.30, 0.34, 0.30, kuning, -2.05, gTinggi - 2.2, 0);
      // Kabin lift kecil di muka selatan gantry + rel & kabelnya.
      kotak(g, 1.5, 2.3, 0.95, putih, -4.5, 9.2, gz + 0.55);
      kotakKaca(g, 1.24, 1.15, 0.08, 0x38bdf8, 0.5, -4.5, 9.55, gz + 1.05);
      kotak(g, 1.62, 0.16, 1.07, merah, -4.5, 10.42, gz + 0.55);
      for (const px of [-5.15, -3.85]) kotak(g, 0.10, gTinggi, 0.10, gelap, px, gTinggi / 2, gz + 0.18);
      silinder(g, 0.03, gTinggi - 10.5, gelap, -4.5, (gTinggi + 10.5) / 2, gz + 0.55, 5);

      // Lengan umbilical horizontal di 2 ketinggian port roket (y 6,2 & 13,45):
      // ujung menyentuh port barat badan (x=-1,16), roket naik bebas vertikal.
      for (const y of [6.2, 13.45]) {
        for (const pz of [-0.30, 0.30]) kotak(g, 2.30, 0.14, 0.14, baja, -2.32, y, pz);
        for (const px of [-3.25, -2.55, -1.85]) kotak(g, 0.12, 0.12, 0.72, baja, px, y, 0);
        kotak(g, 0.12, 0.52, 0.78, merah, -1.22, y, 0); // pelat ujung menyentuh port
        balokAntar(-3.45, y + 2.3, 0, -1.95, y + 0.08, 0, 0.07, baja); // kabel penopang
        silinder(g, 0.09, 2.1, putih, -2.35, y - 0.34, 0, 10).rotation.z = Math.PI / 2; // pipa umbilical
      }

      // ---- Tangki bahan bakar di sudut timur laut pad ----
      // Bola putih di penyangga (9,-8,8).
      const bolaTangki = benda(g, new THREE.SphereGeometry(2.05, 26, 18), putih, 9, 3.05, -8.8);
      bolaTangki.scale.y = 0.96;
      const pitaTangki = benda(g, new THREE.TorusGeometry(2.06, 0.07, 8, 36), merah, 9, 3.05, -8.8);
      pitaTangki.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        balokAntar(9 + Math.sin(a) * 1.85, 0.1, -8.8 + Math.cos(a) * 1.85,
          9 + Math.sin(a) * 1.35, 2.05, -8.8 + Math.cos(a) * 1.35, 0.18, baja);
      }
      silinder(g, 0.16, 0.8, baja, 9, 5.25, -8.8, 10);
      // Silinder horizontal (4,8,-9,3) di atas dua dudukan beton.
      const tangkiH = silinder(g, 1.05, 4.9, putih, 4.8, 1.45, -9.3, 24);
      tangkiH.rotation.z = Math.PI / 2;
      for (const px of [3.1, 6.5]) {
        kotak(g, 0.55, 0.85, 1.7, betonGelap, px, 0.43, -9.3);
        const cincinTangki = benda(g, new THREE.TorusGeometry(1.06, 0.05, 8, 28), merah, px, 1.45, -9.3);
        cincinTangki.rotation.y = Math.PI / 2;
      }
      // Pipa darat dari tangki menuju gantry (tidak melintasi tengah pad/spawn).
      silinder(g, 0.13, 9.5, baja, -0.2, 0.30, -9.3, 10).rotation.z = Math.PI / 2;
      silinder(g, 0.13, 8.2, baja, -4.9, 0.30, -5.2, 10).rotation.x = Math.PI / 2;
      for (const px of [-4.2, -1.4, 1.4]) kotak(g, 0.34, 0.30, 0.34, betonGelap, px, 0.15, -9.3);

      // Lampu pad kecil mengelilingi lingkaran + 2 tiang floodlight sudut utara.
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
        const lx = Math.sin(a) * 6.55, lz = Math.cos(a) * 6.55;
        kotak(g, 0.14, 0.42, 0.14, gelap, lx, 0.21, lz);
        kotak(g, 0.30, 0.18, 0.30, 0xfef08a, lx, 0.50, lz);
      }
      for (const [px, pz] of [[-11, -11], [11.5, -11]]) {
        silinder(g, 0.11, 6.4, baja, px, 3.2, pz, 8);
        const kepala = kotak(g, 1.15, 0.42, 0.30, gelap, px, 6.55, pz);
        kepala.rotation.y = Math.atan2(-px, -pz);
        const muka = kotak(g, 1.0, 0.30, 0.06, 0xfef9c3,
          px - Math.sign(px) * 0.10, 6.55, pz + 0.16);
        muka.rotation.y = kepala.rotation.y;
      }

      // Pagar rendah sebagian: utara + barat + timur separuh utara saja.
      // Sisi selatan/tenggara terbuka agar pemain masuk & spawn bebas.
      const pagar = (x0, z0, x1, z1) => {
        const panjang = Math.hypot(x1 - x0, z1 - z0);
        const sudut = Math.atan2(x1 - x0, z1 - z0);
        for (const y of [0.55, 0.98]) {
          const rel = kotak(g, 0.06, 0.07, panjang, baja, (x0 + x1) / 2, y, (z0 + z1) / 2);
          rel.rotation.y = sudut;
        }
        const n = Math.max(2, Math.round(panjang / 3));
        for (let i = 0; i <= n; i++) {
          kotak(g, 0.10, 1.05, 0.10, gelap,
            x0 + ((x1 - x0) * i) / n, 0.53, z0 + ((z1 - z0) * i) / n);
        }
      };
      pagar(-12.4, -12.4, 12.4, -12.4);
      pagar(-12.4, -12.4, -12.4, 12.4);
      pagar(12.4, -12.4, 12.4, -1.5);

      // Papan nama di tepi barat daya (tidak menghalangi masuk dari tenggara).
      for (const px of [-10.2, -5.4]) kotak(g, 0.16, 1.5, 0.16, gelap, px, 0.75, 11.7);
      kotak(g, 5.9, 1.05, 0.16, 0x1e3a5f, -7.8, 1.55, 11.7);
      tulisan(g, 'LANDASAN LUNCUR', 5.6, '#1e3a5f', -7.8, 1.55, 11.82);

      if (typeof buatProperti === 'function') {
        // Roket di tengah pad; kaki duduk di permukaan lingkaran y=0,16.
        buatProperti('roket', THREE, g, { x: 0, y: 0.03, z: 0, tanpaLOD: modeEtalase });
      }
    },

    totemBandara(g, b, { silinder, kotak, tulisan }) {
      kotak(g, 0.72, 0.35, 0.72, 0x334155, 0, 0.175, 0);
      silinder(g, 0.20, 6.2, 0x475569, 0, 3.25, 0, 8);
      kotak(g, 4.4, 1.15, 0.22, 0x1e3a5f, 0, 5.4, 0);
      kotak(g, 4.5, 0.16, 0.26, 0xdc2626, 0, 6.02, 0);
      tulisan(g, 'TERMINAL  •  APRON', 4.1, '#1e3a5f', 0, 5.4, 0.14);
      const totemBelakang = tulisan(g, 'GATE 1  •  TAXIWAY A', 4.1, '#1e3a5f', 0, 5.4, -0.14);
      totemBelakang.rotation.y = Math.PI;
    }
  }
});

