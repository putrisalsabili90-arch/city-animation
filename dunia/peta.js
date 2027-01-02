// Peta besar 800 x 800. Semua posisi lokasi diatur di LOKASI_PETA.
const sungaiZ = x => 40 + 35 * Math.sin(x * 0.012);
const MUKA_AIR = -1.2;
// Air terjun: kolam di lereng gunung, anak sungai ke sungai utama, lalu saluran ke danau
const KOLAM = [-197, -197];
const ALIRAN = [
  [KOLAM, [-171, -169], [-156, -138], [-166, -80], [-172, -30], [-172, sungaiZ(-172)]],
  [[-230, sungaiZ(-230)], [-236, 85], [-240, 165]]
];
// [nama, x, z, radius lahan, tahap pengerjaan]; radius 0 = tidak diratakan
const LOKASI_PETA = [
  ['Pusat kota', 60, -95, 28, 'P3'], ['Perumahan', -50, -100, 34, 'P3'], ['Warung', -50, -32, 12, 'P3'],
  ['Pasar', 40, -32, 20, 'P3'], ['Barbershop', 84, -31, 16, 'P3'], ['Supermarket', 130, -30, 18, 'P3'],
  ['Rumah sakit', 150, -95, 28, 'P4'], ['Sekolah', 60, -185, 30, 'P4'], ['Kantor polisi', 145, -180, 20, 'P4'],
  ['Pos ronda', 54, 114, 10, 'P4'], ['Lapangan', -30, -190, 32, 'P4'], ['Taman bermain', -108, -140, 20, 'P4'],
  ['Tambal ban', 182, -30, 10, 'P5'], ['Bengkel motor', 220, -32, 14, 'P5'], ['Bengkel mobil', 262, -32, 16, 'P5'],
  ['Pom bensin', 315, -32, 18, 'P5'],
  ['Kebun teh', -40, 175, 0, 'P6'], ['Pabrik', -135, 150, 24, 'P6'], ['Hutan', 120, 200, 0, 'P6'],
  ['Camping ground', 235, 165, 24, 'P6'], ['Air terjun', -167, -186, 0, 'P6'], ['Gunung', -265, -265, 0, 'P1'],
  ['Danau', -240, 190, 0, 'P1'], ['Jembatan', 0, sungaiZ(0), 0, 'P1'],
  ['Bandara', 270, -240, 80, 'P7'],
  ['Pemadam kebakaran', -80, 98, 20, 'P7'],
  ['Kantor tukang bangunan', 148, 110, 16, 'P7'],
  ['Jembatan pemakaman', -172, -26, 0, 'P7'],
  ['Pemakaman', -245, -35, 28, 'P7'],
  ['Posko Tim SAR', 258, -102, 28, 'P7'],
  ['Sawah & kebun sayur', 60, -268, 36, 'P7'],
  ['Kebun jagung', 305, 165, 26, 'P7'],
  ['Masjid', -112, -94, 20, 'P7'],
  ['Peternakan', -106, -52, 16, 'P7'],
  ['Pantai', -255, 295, 0, 'P7'],
  ['Hutan Keramat', -295, -110, 0, 'P7'],
  ['TPA Sampah', 536, 108, 20, 'P8'],
  ['Pabrik Daur Ulang', 588, 108, 18, 'P8'],
  ['Insinerator Sampah', 486, 108, 14, 'P8']
].map(([nama, x, z, r, tahap]) => ({ nama, x, z, r, tahap }));

// Cek apakah koordinat berada di Pulau Utama, Jembatan Laut TPA, atau Pulau TPA Sampah
function _dalamBatasPeta(x, z) {
  if (Math.abs(x) <= 390 && Math.abs(z) <= 390) return true;
  if (x >= 335 && x <= 480 && Math.abs(z - 135) <= 7.5) return true; // Jembatan Laut TPA
  if (x >= 425 && x <= 645 && z >= 38 && z <= 178) return true;     // Pulau TPA Sampah
  return false;
}

const halus = k => (typeof halusTerrain === 'function' ? halusTerrain(k) : (k = Math.min(1, Math.max(0, k)), k * k * (3 - 2 * k)));
function tinggiPeta(x, z) {
  if (typeof hitungTinggiTerrainDasar === 'function') {
    return hitungTinggiTerrainDasar(x, z, {
      lokasiPeta: LOKASI_PETA,
      sungaiZ,
      aliran: ALIRAN,
      kolam: KOLAM
    });
  }
  let h = 3.0 + 2.4 * Math.sin(x * 0.025) * Math.cos(z * 0.021) + 1.2 * Math.sin(x * 0.047 + z * 0.039);
  for (const L of LOKASI_PETA) if (L.r) {
    const jarakKotak = Math.max(Math.abs(x - L.x), Math.abs(z - L.z)) - (L.r + 3);
    h *= halus(jarakKotak / 14);
  }
  return h;
}
// Tinggi permukaan fisik nyata (cocok 1:1 dengan segitiga jaring tanah, jalan, jembatan, & dasar air)
function tinggiTanahNyataPeta(x, z) {
  if (!_dalamBatasPeta(x, z)) return null;
  if (typeof diJembatan === 'function' && diJembatan(x, z)) return 0.6;
  const hJaring = typeof tinggiJaringTanah === 'function' ? tinggiJaringTanah(x, z, tinggiPeta) : tinggiPeta(x, z);
  if (typeof tinggiDiJalan === 'function') {
    const hJalan = tinggiDiJalan(x, z, tinggiPeta);
    if (hJalan !== null && hJaring >= MUKA_AIR + 0.2) return hJalan;
  }
  const diLahan = LOKASI_PETA.some(L => L.r && Math.abs(x - L.x) <= L.r && Math.abs(z - L.z) <= L.r);
  return diLahan ? Math.max(hJaring, 0.08) : hJaring;
}

// Tinggi permukaan dasar daratan saja (tanah, jembatan, jalan, lahan; null di air dalam untuk rute/AI)
function tinggiPermukaanPeta(x, z) {
  if (!_dalamBatasPeta(x, z)) return null;
  if (typeof diJembatan === 'function' && diJembatan(x, z)) return 0.6;
  const h = typeof tinggiJaringTanah === 'function' ? tinggiJaringTanah(x, z, tinggiPeta) : tinggiPeta(x, z);
  if (h < MUKA_AIR + 0.3) return null;
  if (typeof tinggiDiJalan === 'function') {
    const hJalan = tinggiDiJalan(x, z, tinggiPeta);
    if (hJalan !== null) return hJalan;
  }
  const diLahan = LOKASI_PETA.some(L => L.r && Math.abs(x - L.x) <= L.r && Math.abs(z - L.z) <= L.r);
  return diLahan ? Math.max(h, 0.08) : h;
}

// Tinggi pijakan; null = tidak bisa dilewati (terhalang rintangan, air, atau tepi peta)
function pijakan(x, z) {
  if (!_dalamBatasPeta(x, z)) return null;
  if (typeof diJembatan === 'function' && diJembatan(x, z)) return 0.6;
  if (typeof RINTANGAN !== 'undefined' &&
      RINTANGAN.some(([rx, rz, w, d]) => Math.abs(x - rx) < w / 2 + 0.4 && Math.abs(z - rz) < d / 2 + 0.4)) return null;
  if (typeof RINTANGAN_PINTU !== 'undefined' &&
      RINTANGAN_PINTU.some(p => {
        if (!p.aktif) return false;
        // Pintu dinding samping terputar 90°: lebar lokal memanjang sumbu Z.
        const cP = Math.abs(Math.cos(p.rotY || 0)), sP = Math.abs(Math.sin(p.rotY || 0));
        const wEf = p.w * cP + p.d * sP, dEf = p.w * sP + p.d * cP;
        return Math.abs(x - p.x) < wEf / 2 + 0.35 && Math.abs(z - p.z) < dEf / 2 + 0.35;
      })) return null;
  return tinggiPermukaanPeta(x, z);
}

function buatPeta(THREE) {
  if (typeof bersihkanLampuOtonom === 'function') bersihkanLampuOtonom();
  const grup = new THREE.Group();
  const bahan = w => new THREE.MeshLambertMaterial({ color: w });
  function benda(geo, mat, x, y, z) {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grup.add(o); return o;
  }
  let infoTerrainPeta = null;
  if (typeof buatJaringTerrainPeta === 'function') {
    infoTerrainPeta = buatJaringTerrainPeta(THREE, grup, { fungsiTinggi: tinggiPeta, mukaAir: MUKA_AIR, kolam: KOLAM });
  } else {
    const tanah = new THREE.PlaneGeometry(800, 800, 200, 200);
    tanah.rotateX(-Math.PI / 2);
    const p = tanah.attributes.position, warna = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const h = tinggiPeta(p.getX(i), p.getZ(i));
      p.setY(i, h);
      c.setHex(h < MUKA_AIR + 0.8 ? 0xb9a574 : 0x5f8f42);
      warna.push(c.r, c.g, c.b);
    }
    tanah.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    tanah.computeVertexNormals();
    benda(tanah, new THREE.MeshLambertMaterial({ vertexColors: true }), 0, 0, 0);
    const air = new THREE.PlaneGeometry(800, 800);
    air.rotateX(-Math.PI / 2);
    benda(air, new THREE.MeshLambertMaterial({ color: 0x3f8fc4, transparent: true, opacity: 0.78, side: THREE.DoubleSide }), 0, MUKA_AIR, 0);
  }

  // Jembatan & jaringan jalan (diatur oleh jalan.js + berkas dunia/jalan/*.js)
  const penandaJalan = typeof buatJaringanJalan === 'function'
    ? buatJaringanJalan(THREE, grup, { tinggiTanah: tinggiPeta, fungsiSungaiZ: sungaiZ, bahan })
    : null;

  // Penanda lokasi: lahan, tiang, dan papan nama
  function papan(teks) {
    const k = document.createElement('canvas'); k.width = 512; k.height = 96;
    const g = k.getContext('2d');
    g.fillStyle = '#172326'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#ffffff'; g.font = 'bold 48px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(teks, 256, 50);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k) }));
    s.scale.set(16, 3, 1); return s;
  }
  const label = [];
  const lahan = new THREE.MeshLambertMaterial({ color: 0xc9b994 }), tiang = bahan(0x4a4a4a);
  for (const L of LOKASI_PETA) {
    const y = Math.max(tinggiPeta(L.x, L.z), 0);
    if (L.r) {
      if (typeof buatDasarPondasi === 'function') {
        buatDasarPondasi(THREE, grup, L, { bahan });
      } else {
        const wLahan = L.w || L.r * 2;
        const dLahan = L.d || L.r * 2;
        const alas = new THREE.BoxGeometry(wLahan, 0.14, dLahan);
        benda(alas, lahan, L.x, 0.01, L.z);
      }
    }
    const berdiri = typeof TERBANGUN !== 'undefined' && TERBANGUN[L.nama];
    const tanpaTiang = L.nama === 'Jembatan' || L.nama === 'Gunung' || L.nama === 'Air terjun' || L.nama === 'Hutan Keramat' || L.nama === 'Pantai';
    if (!tanpaTiang && !berdiri) {
      benda(new THREE.CylinderGeometry(0.2, 0.2, 9, 6), tiang, L.x, y + 4.5, L.z - 4);
      if (typeof tambahKolisi3D === 'function') tambahKolisi3D(L.x, y, L.z - 4, 0.65, 9.2, 0.65, { kategori: 'objek' });
    }
    const s = papan(L.nama); s.position.set(L.x, y + (berdiri || 10), L.z - 4); grup.add(s); label.push(s);
  }
  if (typeof buatBangunan === 'function') buatBangunan(THREE, grup);
  // Mobil siap kendarai di area parkir tepi luar jalan (bukan di badan aspal/trotoar agar tidak menghalangi lalu lintas)
  const daftarLampuLaluLintas = [];
  if (typeof globalThis !== 'undefined') globalThis.DAFTAR_LAMPU_LALU_LINTAS = daftarLampuLaluLintas;
  if (typeof buatProperti === 'function' && typeof daftarkanKendaraanPeta === 'function') {
    const yMobilAwal = tinggiPermukaanPeta(16.5, -17.0) ?? 0.1;
    const mobilAwal = buatProperti('mobilParkir', THREE, grup, {
      x: 16.5, y: yMobilAwal, z: -17.0, warna: 0x1d68a8, putarY: -Math.PI / 2, tanpaLOD: true
    });
    daftarkanKendaraanPeta(mobilAwal, grup);

    // Deretan tiang lampu penerangan jalan utama otonom di tepi luar trotoar jalan raya 2 jalur
    const daftarPersimpanganX = [0, 105, 200];
    for (let xL = -40; xL <= 330; xL += 34) {
      if (daftarPersimpanganX.some(px => Math.abs(xL - px) < 13) || Math.abs(xL - 64) < 8 || Math.abs(xL - 158) < 8) continue;
      const yL = tinggiPeta(xL, 0.25);
      if (yL < MUKA_AIR + 0.4) continue;
      buatProperti('tiangLampu', THREE, grup, { x: xL, y: yL, z: 0.25, putarY: -Math.PI / 2, tinggi: 5.2 });
      if (typeof tambahKolisi3D === 'function') tambahKolisi3D(xL, yL, 0.25, 0.50, 5.5, 0.50, { kategori: 'objek' });
    }
    for (let zL = -120; zL <= 116; zL += 36) {
      if (Math.abs(zL - (-8)) < 13 || Math.abs(zL - (-140)) < 13 || Math.abs(zL - sungaiZ(0)) < 24) continue;
      const yL = tinggiPeta(-8.0, zL);
      if (yL < MUKA_AIR + 0.4) continue;
      buatProperti('tiangLampu', THREE, grup, { x: -8.0, y: yL, z: zL, putarY: 0, tinggi: 5.2 });
      if (typeof tambahKolisi3D === 'function') tambahKolisi3D(-8.0, yL, zL, 0.50, 5.5, 0.50, { kategori: 'objek' });
    }

    // 1 & 2. Lampu lalu lintas & Zebra cross di persimpangan utama jalan 2 jalur (hanya pada lengan jalan yang ada)
    const daftarSimpangPeta = typeof temukanPersimpanganJalanBesar === 'function' ? temukanPersimpanganJalanBesar() : [];
    const kakiSimpang = (sx, sz, cad) => {
      const kt = daftarSimpangPeta.find(item => Math.hypot(item.x - sx, item.z - sz) < 3.0);
      return kt ? { utara: !!kt.utara, selatan: !!kt.selatan, barat: !!kt.barat, timur: !!kt.timur } : cad;
    };
    const simpangUtama = [
      { id: 'simpang_pusat', x: 0, z: -8, ...kakiSimpang(0, -8, { utara: true, selatan: true, barat: true, timur: true }) },
      { id: 'simpang_pasar', x: 105, z: -8, ...kakiSimpang(105, -8, { utara: true, selatan: false, barat: true, timur: true }) },
      { id: 'simpang_timur', x: 200, z: -8, ...kakiSimpang(200, -8, { utara: true, selatan: true, barat: true, timur: true }) },
      { id: 'simpang_utara', x: 0, z: -140, ...kakiSimpang(0, -140, { utara: false, selatan: true, barat: true, timur: true }) }
    ];
    for (const sp of simpangUtama) {
      const yS = Math.max(tinggiPeta(sp.x, sp.z), 0) + 0.245;
      const dZebra = 10.2;
      // Pasang zebra cross tegak lurus hanya pada lengan jalan yang benar-benar ada (termasuk pertigaan Barbershop-Supermarket)
      if (sp.utara) buatProperti('zebraCross', THREE, grup, { x: sp.x, y: yS, z: sp.z - dZebra, lebarJalan: 9.8, panjang: 2.5, putarY: Math.PI / 2, tanpaRambu: true, tanpaAlas: true, tanpaLOD: true });
      if (sp.selatan) buatProperti('zebraCross', THREE, grup, { x: sp.x, y: yS, z: sp.z + dZebra, lebarJalan: 9.8, panjang: 2.5, putarY: Math.PI / 2, tanpaRambu: true, tanpaAlas: true, tanpaLOD: true });
      if (sp.barat) buatProperti('zebraCross', THREE, grup, { x: sp.x - dZebra, y: yS, z: sp.z, lebarJalan: 9.8, panjang: 2.5, putarY: 0, tanpaRambu: true, tanpaAlas: true, tanpaLOD: true });
      if (sp.timur) buatProperti('zebraCross', THREE, grup, { x: sp.x + dZebra, y: yS, z: sp.z, lebarJalan: 9.8, panjang: 2.5, putarY: 0, tanpaRambu: true, tanpaAlas: true, tanpaLOD: true });

      // 4 unit tiang lampu lalu lintas di tepi luar sudut trotoar simpangan (mengatur sumbu Barat-Timur & Utara-Selatan)
      const sudutLampu = [
        { dx: -7.45, dz: -7.45, rot: 0, arah: 'utara_selatan' },
        { dx: 7.45, dz: 7.45, rot: Math.PI, arah: 'utara_selatan' },
        { dx: -7.45, dz: 7.45, rot: Math.PI / 2, arah: 'barat_timur' },
        { dx: 7.45, dz: -7.45, rot: -Math.PI / 2, arah: 'barat_timur' }
      ];
      for (const sd of sudutLampu) {
        const lx = sp.x + sd.dx, lz = sp.z + sd.dz;
        const yL = Math.max(tinggiPeta(lx, lz), 0) + 0.16;
        const lampu = buatProperti('lampuLaluLintas', THREE, grup, {
          x: lx, y: yL, z: lz, putarY: sd.rot, tanpaLOD: true
        });
        if (typeof tambahKolisi3D === 'function') tambahKolisi3D(lx, yL, lz, 0.42, 4.4, 0.42, { kategori: 'objek' });
        daftarLampuLaluLintas.push({ id: `${sp.id}_${sd.arah}`, simpangId: sp.id, arah: sd.arah, grup: lampu, x: lx, z: lz });
      }
    }
    // Zebra cross penyeberangan depan Pasar (melintang jalan raya Barat-Timur dengan rambu di kedua trotoar)
    buatProperti('zebraCross', THREE, grup, {
      x: 40, y: Math.max(tinggiPeta(40, -8), 0) + 0.245, z: -8,
      lebarJalan: 10.4, panjang: 2.6, putarY: 0, tanpaAlas: true, tanpaLOD: true
    });

    // 5. Jembatan penyeberangan orang (JPO) melintang Utara-Selatan di atas jalan raya 2 jalur dengan tangga di tepi trotoar
    for (const xJpo of [64, 158]) {
      const yJpo = Math.max(tinggiPeta(xJpo, -8), 0) + 0.18;
      buatProperti('jembatanPenyeberangan', THREE, grup, {
        x: xJpo, y: yJpo, z: -8, bentang: 14.8, tinggi: 4.95, lebar: 2.3, putarY: 0, tanpaLOD: true
      });
      if (typeof tambahKolisi3D === 'function') {
        // Kolisi JPO mengikuti geometri jembatan_penyeberangan.js persis:
        // 4 kolom, 22 anak tangga per sisi (kenaikan 0,23 <= toleransi
        // 0,28), bordes + dek lantai kategori 'lantai' agar bisa dinaiki
        // dan diseberangi, pagar dek/tangga kategori 'objek'.
        // (Sebelumnya hanya 2 kotak 1,35 di tengah bordes: tangga/dek
        // tembus dan bordes justru tertutup kotak tak terlihat.)
        const lebarJpo = 2.3, tinggiJpo = 4.95, atasDekJpo = tinggiJpo + 0.12;
        for (const szJ of [-1, 1]) {
          for (const sxJ of [-1, 1]) {
            for (const dzKJ of [-0.9, 0.9]) {
              tambahKolisi3D(xJpo + sxJ * lebarJpo * 0.45, yJpo, -8 + szJ * 7.4 + dzKJ,
                0.52, tinggiJpo, 0.52, { kategori: 'objek', nama: 'Kolom JPO' });
            }
          }
          const zBordesJ = -8 + szJ * 7.4;
          const arahXJ = szJ > 0 ? 1 : -1;
          // Bordes atas (permukaan sama tinggi dengan dek)
          tambahKolisi3D(xJpo, yJpo + tinggiJpo - 0.06, zBordesJ,
            lebarJpo + 0.3, 0.18, lebarJpo, { kategori: 'lantai', nama: 'Bordes JPO' });
          for (let kJ = 0; kJ < 22; kJ++) {
            const fJ = (kJ + 0.5) / 22;
            const yTopJ = ((22 - kJ) / 22) * atasDekJpo;
            const txJ = xJpo + arahXJ * (lebarJpo * 0.55 + fJ * 4.6);
            tambahKolisi3D(txJ, yJpo, zBordesJ,
              4.6 / 22 + 0.14, yTopJ, lebarJpo * 0.78,
              { kategori: 'lantai', nama: 'Anak tangga JPO' });
            // Pagar tangga per anak: segmen mengikuti kemiringan tangga
            for (const rZJ of [-lebarJpo * 0.38, lebarJpo * 0.38]) {
              tambahKolisi3D(txJ, yJpo + yTopJ, zBordesJ + rZJ,
                4.6 / 22 + 0.14, 0.95, 0.10,
                { kategori: 'objek', nama: 'Pagar tangga JPO' });
            }
          }
        }
        // Dek penyeberangan: lantai di atas jalan (kendaraan/pejalan di
        // bawah tidak terhalang karena kotak mulai di y dek) + pagar sisi
        tambahKolisi3D(xJpo, yJpo + tinggiJpo, -8,
          lebarJpo, 0.12, 15.2, { kategori: 'lantai', nama: 'Dek JPO' });
        for (const sxJ of [-1, 1]) {
          // Pagar dek hanya antar-bordes agar mulut tangga terbuka
          tambahKolisi3D(xJpo + sxJ * lebarJpo * 0.48, yJpo + atasDekJpo, -8,
            0.12, 1.15, 14.8 - lebarJpo, { kategori: 'objek', nama: 'Pagar dek JPO' });
        }
        for (const szJ of [-1, 1]) {
          const zBordesJ = -8 + szJ * 7.4;
          const arahXJ = szJ > 0 ? 1 : -1;
          tambahKolisi3D(xJpo, yJpo + atasDekJpo, zBordesJ + szJ * lebarJpo * 0.5,
            lebarJpo + 0.3, 1.15, 0.12, { kategori: 'objek', nama: 'Pagar bordes JPO' });
          tambahKolisi3D(xJpo - arahXJ * lebarJpo * 0.55, yJpo + atasDekJpo, zBordesJ,
            0.12, 1.15, lebarJpo, { kategori: 'objek', nama: 'Pagar bordes JPO' });
        }
      }
    }

    // 6, 7 & 8. Pohon pinggir jalan, tanaman penghias jalan & bunga liar di tepi luar trotoar
    for (let xA = -32; xA <= 296; xA += 22) {
      if (daftarPersimpanganX.some(px => Math.abs(xA - px) < 15) || Math.abs(xA - 64) < 8 || Math.abs(xA - 158) < 8) continue;
      const zSisi = 0.35;
      const yA = tinggiPeta(xA, zSisi);
      if (yA < MUKA_AIR + 0.5) continue;
      if (xA % 44 === 12 || xA % 44 === -10) {
        buatProperti('pohonJalan', THREE, grup, { x: xA, y: yA, z: zSisi, skalaTinggi: 0.95 });
        if (typeof tambahKolisi3D === 'function') tambahKolisi3D(xA, yA, zSisi, 0.85, 3.6, 0.85, { kategori: 'objek' });
      } else {
        buatProperti('tanamanJalan', THREE, grup, { x: xA, y: yA, z: zSisi, panjang: 1.8 });
      }
      buatProperti('bungaLiar', THREE, grup, { x: xA + 3.8, y: Math.max(tinggiPeta(xA + 3.8, zSisi + 0.65), 0), z: zSisi + 0.65, jumlah: 8 });
    }
    for (let zA = -112; zA <= 110; zA += 26) {
      if (Math.abs(zA - (-8)) < 15 || Math.abs(zA - sungaiZ(0)) < 26) continue;
      const xSisi = -8.35;
      const yA = tinggiPeta(xSisi, zA);
      if (yA < MUKA_AIR + 0.5) continue;
      buatProperti('pohonJalan', THREE, grup, { x: xSisi, y: yA, z: zA, skalaTinggi: 0.9 });
      if (typeof tambahKolisi3D === 'function') tambahKolisi3D(xSisi, yA, zA, 0.85, 3.6, 0.85, { kategori: 'objek' });
      buatProperti('tanamanJalan', THREE, grup, { x: 8.35, y: Math.max(tinggiPeta(8.35, zA), 0), z: zA, putarY: Math.PI / 2, panjang: 1.6 });
      buatProperti('bungaLiar', THREE, grup, { x: xSisi - 0.85, y: yA, z: zA + 4.5, jumlah: 7 });
    }
    // 9. Sebaran Tempat Sampah Pilah 2 Warna di seluruh lokasi publik kota
    const lokasiTongSampah = [
      [-43.2, -29.5], [32.5, -24.5], [47.5, -24.5], [76.5, -25.0],
      [120.5, -23.5], [139.5, -23.5], [49.0, -82.0], [71.0, -82.0],
      [48.5, -168.0], [137.0, -82.0], [-98.5, -126.0], [-103.5, -81.0],
      [136.0, -169.0], [304.0, -23.5], [49.0, 108.0],
      // Tepi utara danau di daratan kering dekat jalan setapak:
      // (-224,138) h≈2,10 dan tanah terendah dalam radius 1 m ≈1,85,
      // jadi alas tong (1,06x0,44) sepenuhnya di tanah kering jauh dari
      // garis air. Titik (-228,139) sebelumnya masih di garis air dan
      // (-232,166) di tengah danau (h=-4, tong melayang di atas air).
      [-224.0, 138.0]
    ];
    for (const [bx, bz] of lokasiTongSampah) {
      // Tinggi mentah tanpa clamp: clamp ke 0 sebelum cek membuat titik
      // di air dalam lolos penjaga dan tong melayang di atas air.
      // Y alas mengikuti jaring terrain yang ter-render, bukan tinggi
      // analitik: di lereng tepi danau selisihnya bisa ~0,3 m dan tong
      // tampak melayang di atas tanah/air.
      const by = typeof tinggiJaringTanah === 'function'
        ? tinggiJaringTanah(bx, bz, tinggiPeta) : tinggiPeta(bx, bz);
      if (by < MUKA_AIR + 0.4) continue;
      buatProperti('tempatSampah', THREE, grup, { x: bx, y: by, z: bz });
    }
  }
  // Hujan di sekitar tokoh
  const tetes = [];
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 60 - 30, y = Math.random() * 24, z = Math.random() * 60 - 30;
    tetes.push(x, y, z, x, y - 0.8, z);
  }
  const geoHujan = new THREE.BufferGeometry();
  geoHujan.setAttribute('position', new THREE.Float32BufferAttribute(tetes, 3));
  const hujan = new THREE.LineSegments(geoHujan,
    new THREE.LineBasicMaterial({ color: 0xdbe8f5, transparent: true, opacity: 0.7 }));
  hujan.visible = false; hujan.frustumCulled = false; grup.add(hujan);
  const vfxCuacaGlobal = (typeof buatVfxCuacaGlobal === 'function') ? buatVfxCuacaGlobal(THREE, grup) : null;
  const selokanSampah = (typeof buatSelokanDanSampahSungai === 'function')
    ? buatSelokanDanSampahSungai(THREE, grup, { tinggiTanah: tinggiPeta, fungsiSungaiZ: sungaiZ })
    : null;
  let namaCuacaPeta = 'cerah';
  function setCuaca(nama) {
    namaCuacaPeta = nama || 'cerah';
    const pc = (typeof ATURAN_CUACA !== 'undefined' && ATURAN_CUACA[namaCuacaPeta]) ? ATURAN_CUACA[namaCuacaPeta] : null;
    const isHujan = pc ? Boolean(pc.hujan) : (namaCuacaPeta === 'hujan');
    hujan.visible = !vfxCuacaGlobal && isHujan;
  }
  const alam = typeof buatAlam === 'function' ? buatAlam(THREE, grup) : null;
  if (typeof inisialisasiAktorAlam === 'function') {
    inisialisasiAktorAlam(THREE, grup, { tinggiTanah: tinggiTanahNyataPeta });
  }
  if (typeof inisialisasiTrafficAI === 'function') {
    inisialisasiTrafficAI(THREE, grup, {
      daftarLampu: daftarLampuLaluLintas,
      tinggiPermukaan: tinggiPermukaanPeta
    });
  }
  const lod = typeof buatPengelolaLOD === 'function' ? buatPengelolaLOD() : null;
  if (lod) lod.daftarkan(grup);
  let waktuPeta = 0;
  const meshAirPeta = infoTerrainPeta && infoTerrainPeta.meshAir ? infoTerrainPeta.meshAir : null;
  const uniformRumputPeta = infoTerrainPeta && infoTerrainPeta.uniformRumput ? infoTerrainPeta.uniformRumput : null;
  const instRumputPeta = infoTerrainPeta && infoTerrainPeta.instRumput3D ? infoTerrainPeta.instRumput3D : null;
  const daftarUniformAngin = [];
  const daftarMatDaunPohon = [];
  grup.traverse && grup.traverse((nd) => {
    if (nd && nd.material && nd.material.userData && nd.material.userData.uniformAngin) {
      daftarUniformAngin.push(nd.material.userData.uniformAngin);
    }
    if (nd && nd.userData && nd.userData.matDaunPohon) {
      daftarMatDaunPohon.push(nd.userData.matDaunPohon);
    }
  });
  function perbarui(dt, pusat, posisiKamera, opsiSensor) {
    waktuPeta += dt;
    // Animasi gelombang Gerstner, Fresnel, Caustics, & kabut pada Water Shader
    if (meshAirPeta && meshAirPeta.material && meshAirPeta.material.uniforms) {
      const uA = meshAirPeta.material.uniforms;
      uA.uTime.value = waktuPeta;
      const presetLod = typeof ATURAN_LOD !== 'undefined' ? ATURAN_LOD.presetAktif : 'seimbang';
      uA.uQuality.value = presetLod === 'performa' ? 0.0 : (presetLod === 'seimbang' ? 0.75 : 1.0);
      uA.uWaveAmp.value = opsiSensor && opsiSensor.cuaca === 'hujan' ? 1.25 : 0.78;
      const faseWAir = (opsiSensor && opsiSensor.waktuHari) || 'siang';
      const malamAir = faseWAir === 'malam' || faseWAir === 'dini_hari';
      const arahSumberAir = malamAir && opsiSensor && opsiSensor.infoLangit && opsiSensor.infoLangit.bulan && opsiSensor.infoLangit.bulan.arahCahaya
        ? opsiSensor.infoLangit.bulan.arahCahaya
        : (opsiSensor && opsiSensor.infoLangit && opsiSensor.infoLangit.matahari && opsiSensor.infoLangit.matahari.arahCahaya);
      if (arahSumberAir) {
        const ln = Math.hypot(arahSumberAir[0], arahSumberAir[1], arahSumberAir[2]) || 1;
        if (uA.uSunDir && uA.uSunDir.value && typeof uA.uSunDir.value.set === 'function') {
          uA.uSunDir.value.set(arahSumberAir[0] / ln, arahSumberAir[1] / ln, arahSumberAir[2] / ln);
        }
      }
      if (opsiSensor && opsiSensor.paletLangit) {
        const pl = opsiSensor.paletLangit;
        const hexSkyAir = pl.langitBg !== undefined ? pl.langitBg : pl.hemiLangit;
        if (uA.uSkyColor && uA.uSkyColor.value && typeof uA.uSkyColor.value.setHex === 'function' && hexSkyAir !== undefined) {
          uA.uSkyColor.value.setHex(hexSkyAir);
        }
        if (uA.uSunColor && uA.uSunColor.value && typeof uA.uSunColor.value.setHex === 'function' && pl.matahariWarna !== undefined) {
          uA.uSunColor.value.setHex(pl.matahariWarna);
        }
        if (uA.uFogColor && uA.uFogColor.value && typeof uA.uFogColor.value.setHex === 'function' && pl.kabutWarna !== undefined) {
          uA.uFogColor.value.setHex(pl.kabutWarna);
        }
        if (uA.uFogDensity && pl.kabutKepadatan !== undefined) uA.uFogDensity.value = pl.kabutKepadatan;
      }
    }
    // Animasi gelombang angin & pencahayaan waktu/musim pada rumpun rumput 3D!
    const cuacaPeta = (opsiSensor && opsiSensor.cuaca) || namaCuacaPeta || 'cerah';
    const presetCPeta = (typeof ATURAN_CUACA !== 'undefined' && ATURAN_CUACA[cuacaPeta]) ? ATURAN_CUACA[cuacaPeta] : null;
    if (uniformRumputPeta) {
      uniformRumputPeta.uTime.value = waktuPeta;
      uniformRumputPeta.uWindAmp.value = presetCPeta ? Math.max(0.14, presetCPeta.kuatAngin * 0.9) : (cuacaPeta === 'hujan' ? 0.34 : 0.20);
    }
    if (instRumputPeta && instRumputPeta.material && instRumputPeta.material.color && typeof instRumputPeta.material.color.setHex === 'function') {
      const fw = (opsiSensor && opsiSensor.waktuHari) || 'siang';
      const tintHex = fw === 'malam' ? 0x223347 : (fw === 'dini_hari' ? 0x2b3e59 : (presetCPeta && presetCPeta.tintRumput && presetCPeta.tintRumput !== 0xffffff ? presetCPeta.tintRumput : (fw === 'sunset' ? 0xffb37d : (fw === 'sunrise' ? 0xffd0a6 : (fw === 'sore' ? 0xffe6ba : 0xffffff)))));
      instRumputPeta.material.color.setHex(tintHex);
    }
    // Tinggi air sungai & danau naik dinamis (BANJIR) saat hujan + sampah menyumbat!
    let naikYBanjir = 0;
    if (meshAirPeta && meshAirPeta.position) {
      const targetBanjir = (typeof hitungTinggiBanjirSaatIni === 'function') ? hitungTinggiBanjirSaatIni(cuacaPeta) : (presetCPeta ? (presetCPeta.banjirDasar || 0) : 0);
      if (typeof STATE_SAMPAH !== 'undefined') STATE_SAMPAH.tinggiBanjirAktif += (targetBanjir - (STATE_SAMPAH.tinggiBanjirAktif || 0)) * Math.min(1, dt * 1.4);
      naikYBanjir = (typeof STATE_SAMPAH !== 'undefined') ? STATE_SAMPAH.tinggiBanjirAktif : targetBanjir;
      meshAirPeta.position.y = MUKA_AIR + naikYBanjir;
    }
    if (selokanSampah) selokanSampah.perbarui(waktuPeta, naikYBanjir);
    // VFX Cuaca Global seluruh map 800x800m (hujan luas, badai, petir, topan, pelangi, salju, musim gugur)
    if (vfxCuacaGlobal) {
      const resVC = vfxCuacaGlobal.perbarui(dt, { cuaca: cuacaPeta, fokus: posisiKamera || pusat, waktu: waktuPeta });
      if (typeof globalThis !== 'undefined') globalThis.__kilatPetirAktif = resVC ? resVC.flashAktif : 0;
    }
    // Animasi angin halus & kekuatan SSS matahari pada Instanced Foliage (0 saat malam agar tidak menyala!)
    if (daftarUniformAngin.length) {
      const kuatAngin = opsiSensor && opsiSensor.cuaca === 'hujan' ? 0.24 : 0.13;
      const faseW = (opsiSensor && opsiSensor.waktuHari) || 'siang';
      const sunY = (opsiSensor && opsiSensor.infoLangit && opsiSensor.infoLangit.matahari && opsiSensor.infoLangit.matahari.arahCahaya)
        ? opsiSensor.infoLangit.matahari.arahCahaya[1]
        : (faseW === 'malam' || faseW === 'dini_hari' ? -1 : 1);
      const kuatSun = (faseW === 'malam' || faseW === 'dini_hari')
        ? 0.0
        : (opsiSensor && opsiSensor.cuaca === 'hujan' ? 0.22 : Math.max(0.0, Math.min(1.0, sunY > 0 ? 0.85 : 0.15)));
      for (let i = 0; i < daftarUniformAngin.length; i++) {
        daftarUniformAngin[i].uTime.value = waktuPeta;
        daftarUniformAngin[i].uWindAmp.value = kuatAngin;
        if (daftarUniformAngin[i].uSunStrength) daftarUniformAngin[i].uSunStrength.value = kuatSun;
      }
    }
    if (daftarMatDaunPohon.length) {
      const hexDaun = cuacaPeta === 'gugur' ? 0xf59e0b : (cuacaPeta === 'salju' ? 0xdbeafe : 0xffffff);
      for (let i = 0; i < daftarMatDaunPohon.length; i++) {
        if (daftarMatDaunPohon[i].color && typeof daftarMatDaunPohon[i].color.setHex === 'function') {
          daftarMatDaunPohon[i].color.setHex(hexDaun);
        }
      }
    }
    if (alam) alam.perbarui(dt, { hujan: Boolean(presetCPeta ? presetCPeta.hujan : hujan.visible) });
    if (typeof perbaruiBangunan === 'function') perbaruiBangunan(dt, pusat, waktuPeta, opsiSensor);
    if (typeof perbaruiTrafficAI === 'function') {
      // Teruskan opsi pemain/aktor dari index: dulu hanya {waktu, pusat}
      // yang dikirim, sehingga tabrakan kendaraan pemain -> NPC, sensor
      // hindar pemain jalan kaki, dan navigasi aktor traffic semuanya mati.
      const os = opsiSensor || {};
      perbaruiTrafficAI(dt, {
        waktu: waktuPeta,
        pusat,
        pemain: os.pemain || null,
        kendaraanPemain: os.kendaraanPemain || null,
        kecepatanPemain: os.kecepatanPemain || 0,
        aktor: Array.isArray(os.aktor) ? os.aktor : [],
        pijakanDasar: typeof os.pijakanDasar === 'function' ? os.pijakanDasar : tinggiPermukaanPeta,
        kolisiAktif: os.kolisiAktif !== false,
        malam: os.waktuHari === 'malam' || os.waktuHari === 'dini_hari'
      });
    }
    if (lod) lod.perbarui(posisiKamera || pusat, { dt, overviewPeta: Boolean(opsiSensor && opsiSensor.overviewPeta) });
    if (!hujan.visible) return;
    hujan.position.set(pusat.x, pusat.y - 1, pusat.z);
    const a = geoHujan.attributes.position;
    for (let i = 0; i < a.count; i += 2) {
      let y = a.getY(i) - 22 * dt;
      if (y < 0) y += 24;
      a.setY(i, y); a.setY(i + 1, y - 0.8);
    }
    a.needsUpdate = true;
  }
  return { grup, label, lod, penandaJalan, meshAir: meshAirPeta, setCuaca, perbarui };
}
