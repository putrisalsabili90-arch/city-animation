// ============================================================================
// PEMBUAT JALAN RAYA & JALAN TOL HALUS SEAMLESS (dunia/jalan_raya.js)
// Menghaluskan tikungan dengan kurva kuadratik kontinu, membuat persimpangan
// menyatu mulus tanpa garis X z-fighting, lengkungan sudut seperempat lingkaran
// pada marka tepi & bahu jalan, serta tanjakan landai ke jembatan sungai.
// ============================================================================

const ATURAN_JALAN_RAYA = {
  radiusTikunganRaya: 9.0,
  radiusTikunganTol: 14.0,
  radiusSudutSimpang: 4.4,
  segmenTikungan: 10,
  panjangLangkah: 2.2,
  lebarBahu: 0.65,
  lebarTrotoar: 1.85,
  tinggiTrotoar: 0.065,
  warnaTrotoar: 0xd6d3cd,
  warnaKanstin: 0x64748b,
  turunBahu: -0.18,
  warnaBahu: 0x7a8088,
  warnaBahuTol: 0x676d75
};

function haluskanJalurJalanRaya(titik, radius = 9.0, segmen = 10) {
  if (typeof haluskanKurvaJalan === 'function') return haluskanKurvaJalan(titik, radius, segmen);
  return titik ? titik.slice() : [];
}

function cacahPolylineJalan(titik, panjangLangkah = 2.2, batasX = [], batasZ = []) {
  if (typeof cacahKurvaBentukJalan === 'function') return cacahKurvaBentukJalan(titik, panjangLangkah, batasX, batasZ);
  return titik ? titik.slice() : [];
}

function buatJalanRaya(THREE, alat, { daftarJalan, aturanJenis, tinggiTanah, fungsiDiJembatan, fungsiDiPersimpangan, bahan }) {
  const { benda, segiEmpat, ambilMatJalan, grup } = alat;
  const segiTiga = alat.segiTiga || ((w, o, a, b, c) => segiEmpat(w, o, a, a, b, c));
  const A = ATURAN_JALAN_RAYA;

  const tinggiJalanTitik = (x, z, angkatDasar) => {
    if (typeof tinggiPendekatanJembatan === 'function') {
      const hj = tinggiPendekatanJembatan(x, z);
      if (hj !== null) return hj;
    }
    return Math.max(tinggiTanah(x, z), 0) + angkatDasar;
  };

  const catatKolisi = typeof tambahKolisi3D === 'function' ? tambahKolisi3D : null;

  // 1. Jembatan sungai + jalur pejalan kaki sisi jembatan + pagar pembatas solid
  const xJembatan = typeof X_JEMBATAN !== 'undefined' ? X_JEMBATAN : [0, 200];
  const fungsiSungai = typeof sungaiZ === 'function' ? sungaiZ : (() => 40);
  // Jembatan toon seperti bangunan, bukan Lambert yang dikonversi PBR
  // (kayu/beton ditebak dari warna oleh tingkatkanMaterialPBRDunia).
  const bahanJembatan = w => (typeof buatMaterialToon === 'function'
    ? buatMaterialToon(THREE, { color: w }) : bahan(w));
  const kayu = bahanJembatan(0x8a5a37), beton = bahanJembatan(0xb9bcbf), trotoarMat = bahanJembatan(0x8d959d);
  // Hard surface Tahap 5 dunia: girder I-beam + railing berpanel + plinth
  // abutment + sambungan dilatasi; menempel volume lama, kolisi/siluet tetap,
  // detail ber-LOD 190 dan tidak castShadow demi draw call.
  const bajaHS = bahanJembatan(0x475569), bajaTerangHS = bahanJembatan(0x94a3b8);
  const kotakHS = (w, h, d, mat, x, y, z) => {
    const o = benda(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    o.userData.jarakLOD = 190; o.castShadow = false; return o;
  };

  // Marka dek jembatan (segiEmpat tergabung, tanpa draw call baru) + lampu
  // jembatan otonom: tiang di parapet, lengan ke dalam, panel LED emissive,
  // berkas + pendar dek, PointLight pool malam via daftarkanLampuOtonom.
  const markaDekVertikal = (xj, zj) => {
    const yM = 0.618, pM = 18.6;
    for (const s of [-1, 1]) {
      segiEmpat(0xfacc15, -5, [xj + s * 0.18 - 0.08, yM, zj - pM], [xj + s * 0.18 - 0.08, yM, zj + pM],
        [xj + s * 0.18 + 0.08, yM, zj - pM], [xj + s * 0.18 + 0.08, yM, zj + pM]); // kuning ganda tengah
      segiEmpat(0xeef1ec, -5, [xj + s * 3.64 - 0.11, yM, zj - pM], [xj + s * 3.64 - 0.11, yM, zj + pM],
        [xj + s * 3.64 + 0.11, yM, zj - pM], [xj + s * 3.64 + 0.11, yM, zj + pM]); // marka tepi
      for (let dz = -16.5; dz <= 14.5; dz += 4.4)
        segiEmpat(0xf5f5eb, -5, [xj + s * 2.65 - 0.10, yM, zj + dz], [xj + s * 2.65 - 0.10, yM, zj + dz + 2.2],
          [xj + s * 2.65 + 0.10, yM, zj + dz], [xj + s * 2.65 + 0.10, yM, zj + dz + 2.2]); // putus lajur
    }
  };
  const markaDekHorizontal = (jh, pjg) => {
    const yM = 0.618, pM = pjg / 2 - 0.8, tepi = jh.setengahLebar - 1.76;
    for (const s of [-1, 1]) {
      segiEmpat(0xfacc15, -5, [jh.x - pM, yM, jh.z + s * 0.18 - 0.08], [jh.x + pM, yM, jh.z + s * 0.18 - 0.08],
        [jh.x - pM, yM, jh.z + s * 0.18 + 0.08], [jh.x + pM, yM, jh.z + s * 0.18 + 0.08]);
      segiEmpat(0xeef1ec, -5, [jh.x - pM, yM, jh.z + s * tepi - 0.11], [jh.x + pM, yM, jh.z + s * tepi - 0.11],
        [jh.x - pM, yM, jh.z + s * tepi + 0.11], [jh.x + pM, yM, jh.z + s * tepi + 0.11]);
      for (let dx = -pM + 1.5; dx <= pM - 3.7; dx += 4.4)
        segiEmpat(0xf5f5eb, -5, [jh.x + dx, yM, jh.z + s * 2.65 - 0.10], [jh.x + dx + 2.2, yM, jh.z + s * 2.65 - 0.10],
          [jh.x + dx, yM, jh.z + s * 2.65 + 0.10], [jh.x + dx + 2.2, yM, jh.z + s * 2.65 + 0.10]);
    }
  };
  const lampuJembatan = (titik) => {
    // titik: [{x, z, arahX, arahZ}] pangkal tiang di parapet, lengan ke arah dek
    if (!grup || !titik.length) return;
    const gL = new THREE.Group(); grup.add(gL);
    const matLed = new THREE.MeshLambertMaterial({ color: 0xfff5d4, emissive: 0x262d38 });
    const berkas = [], pendar = [], posisiLokal = [];
    const meshL = (geo, mat, x, y, z) => {
      const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z);
      o.castShadow = false; o.userData.jarakLOD = 240; gL.add(o); return o;
    };
    for (const t of titik) {
      const hx = t.x + t.arahX * 1.15, hz = t.z + t.arahZ * 1.15;
      meshL(new THREE.CylinderGeometry(0.16, 0.20, 0.22, 10), bajaHS, t.x, 1.72, t.z); // flensa parapet
      meshL(new THREE.CylinderGeometry(0.055, 0.085, 3.5, 8), bajaHS, t.x, 3.45, t.z); // tiang
      const lengan = meshL(new THREE.BoxGeometry(1.3, 0.07, 0.07), bajaHS,
        (t.x + hx) / 2, 5.22, (t.z + hz) / 2);
      lengan.rotation.y = Math.atan2(-(hz - t.z), hx - t.x);
      const rumah = meshL(new THREE.BoxGeometry(0.62, 0.09, 0.26), bajaHS, hx, 5.26, hz);
      rumah.rotation.y = lengan.rotation.y;
      const panel = meshL(new THREE.BoxGeometry(0.50, 0.025, 0.18), matLed, hx, 5.20, hz);
      panel.rotation.y = lengan.rotation.y;
      posisiLokal.push({ x: hx, y: 4.95, z: hz });
      if (typeof buatBerkasVolumetrik === 'function')
        berkas.push(buatBerkasVolumetrik(THREE, gL, { x: hx, y: 5.18, z: hz, radiusDekat: 0.14,
          radiusJauh: 3.1, panjang: 4.5, warna: 0xffe4ad, opacity: 0.11, kemiringan: Math.PI / 2 }));
      if (typeof buatPendarTanahOtonom === 'function')
        pendar.push(buatPendarTanahOtonom(THREE, gL, { x: hx, y: 0.635, z: hz, lebar: 5.6,
          panjang: 5.6, warna: 0xffd98e, opacity: 0.15 })); // pool dek sungai redup malam (soft falloff, tidak menyala)
    }
    if (typeof daftarkanLampuOtonom === 'function')
      daftarkanLampuOtonom({ tipe: 'jembatan', grup: gL, posisiLokal, panelMaterial: [matLed],
        berkas, pendar, warnaNyala: 0xffe4a3, warnaSore: 0xffcb74, warnaMati: 0x262d38,
        warnaCahaya: 0xffdca3, jarak: 20, intensitasMalam: 1.65, intensitasSore: 0.8 });
  };
  for (const xj of xJembatan) {
    const zj = fungsiSungai(xj), m = xj === 0 ? kayu : beton;
    benda(new THREE.BoxGeometry(10.8, 0.5, 38.4), m, xj, 0.35, zj);
    if (catatKolisi) catatKolisi(xj, 0.10, zj, 10.6, 0.50, 38.4, { kategori: 'jalan' });
    for (const s of [-1, 1]) {
      benda(new THREE.BoxGeometry(1.15, 0.10, 38.0), trotoarMat, xj + s * 4.55, 0.64, zj);
      benda(new THREE.BoxGeometry(0.3, 1, 38.4), m, xj + s * 5.25, 1.1, zj);
      benda(new THREE.BoxGeometry(1, 4.5, 1.4), beton, xj + s * 4.1, -2.1, zj);
      if (catatKolisi) {
        catatKolisi(xj + s * 5.25, 0.35, zj, 0.44, 1.35, 38.4, { kategori: 'bangunan' });
        catatKolisi(xj + s * 4.1, -4.35, zj, 1.1, 4.5, 1.5, { kategori: 'bangunan' });
      }
      // Girder I longitudinal di bawah dek + rel atas/tengah railing inset
      kotakHS(0.16, 0.62, 38.0, bajaHS, xj + s * 3.4, -0.18, zj);
      kotakHS(0.44, 0.10, 38.0, bajaTerangHS, xj + s * 3.4, -0.52, zj);
      kotakHS(0.36, 0.09, 38.4, bajaTerangHS, xj + s * 5.25, 1.64, zj);
      kotakHS(0.06, 0.10, 38.0, bajaHS, xj + s * 5.06, 1.12, zj);
      for (let pz = -16; pz <= 16; pz += 6.4) kotakHS(0.10, 0.92, 0.10, bajaHS, xj + s * 5.06, 1.12, zj + pz);
    }
    for (let pz = -15; pz <= 15; pz += 7.5) kotakHS(7.2, 0.34, 0.18, bajaHS, xj, -0.30, zj + pz); // cross beam
    for (const sz of [-1, 1]) {
      kotakHS(10.9, 0.07, 0.22, bajaHS, xj, 0.635, zj + sz * 18.6); // dilatasi ujung dek
      kotakHS(11.2, 0.55, 1.1, beton, xj, -0.12, zj + sz * 19.4); // plinth abutment
      kotakHS(11.5, 0.28, 1.5, trotoarMat, xj, -0.52, zj + sz * 19.4);
    }
    markaDekVertikal(xj, zj);
    lampuJembatan([-12, 0, 12].flatMap(dz => [-1, 1].map(s => // + lampu tengah: celah 24m lama gelap
      ({ x: xj + s * 5.25, z: zj + dz, arahX: -s, arahZ: 0 }))));
  }
  // Jembatan horizontal melintasi anak sungai (mis. Jembatan Pemakaman dekat Pos Ronda)
  const daftarJembatanHor = typeof JEMBATAN_HORISONTAL !== 'undefined' ? JEMBATAN_HORISONTAL : [];
  for (const jh of daftarJembatanHor) {
    const pjg = jh.setengahPanjang * 2 + 0.4;
    const lbr = jh.setengahLebar * 2;
    const mH = jh.jenis === 'kayu' ? kayu : beton;
    benda(new THREE.BoxGeometry(pjg, 0.5, lbr), mH, jh.x, 0.35, jh.z);
    if (catatKolisi) catatKolisi(jh.x, 0.10, jh.z, pjg, 0.50, lbr - 0.2, { kategori: 'jalan' });
    for (const s of [-1, 1]) {
      benda(new THREE.BoxGeometry(pjg - 0.4, 0.10, 1.15), trotoarMat, jh.x, 0.64, jh.z + s * (jh.setengahLebar - 0.85));
      benda(new THREE.BoxGeometry(pjg, 1.0, 0.32), mH, jh.x, 1.1, jh.z + s * (jh.setengahLebar - 0.15));
      const daftarTiang = [];
      if (jh.setengahPanjang <= 22) {
        daftarTiang.push(-9, 0, 9);
      } else {
        for (let tx = -jh.setengahPanjang + 12; tx <= jh.setengahPanjang - 12; tx += 18) daftarTiang.push(tx);
      }
      for (const tx of daftarTiang) {
        benda(new THREE.BoxGeometry(1.4, 5.2, 1.0), beton, jh.x + tx, -2.4, jh.z + s * (jh.setengahLebar - 1.2));
      }
      if (catatKolisi) {
        catatKolisi(jh.x, 0.35, jh.z + s * (jh.setengahLebar - 0.15), pjg, 1.35, 0.44, { kategori: 'bangunan' });
      }
      kotakHS(pjg - 0.4, 0.62, 0.16, bajaHS, jh.x, -0.18, jh.z + s * (jh.setengahLebar - 1.9));
      kotakHS(pjg - 0.4, 0.10, 0.44, bajaTerangHS, jh.x, -0.52, jh.z + s * (jh.setengahLebar - 1.9));
      kotakHS(pjg, 0.09, 0.36, bajaTerangHS, jh.x, 1.64, jh.z + s * (jh.setengahLebar - 0.15));
      kotakHS(pjg - 0.4, 0.10, 0.06, bajaHS, jh.x, 1.12, jh.z + s * (jh.setengahLebar - 0.34));
      const langkahPos = Math.max(6.4, pjg / 14);
      for (let px = -pjg / 2 + 3; px <= pjg / 2 - 3; px += langkahPos)
        kotakHS(0.10, 0.92, 0.10, bajaHS, jh.x + px, 1.12, jh.z + s * (jh.setengahLebar - 0.34));
    }
    for (const sx of [-1, 1]) {
      kotakHS(0.22, 0.07, lbr, bajaHS, jh.x + sx * (pjg / 2 - 0.7), 0.635, jh.z);
      kotakHS(1.1, 0.55, lbr + 0.3, beton, jh.x + sx * (pjg / 2 + 0.3), -0.12, jh.z);
    }
    markaDekHorizontal(jh, pjg);
    const titikLampuH = [];
    if (jh.setengahPanjang <= 22) {
      titikLampuH.push({ x: jh.x - 9, z: jh.z - (jh.setengahLebar - 0.15), arahX: 0, arahZ: 1 },
        { x: jh.x, z: jh.z + (jh.setengahLebar - 0.15), arahX: 0, arahZ: -1 },
        { x: jh.x + 9, z: jh.z - (jh.setengahLebar - 0.15), arahX: 0, arahZ: 1 });
    } else {
      let sisiL = -1;
      for (let tx = -jh.setengahPanjang + 12; tx <= jh.setengahPanjang - 12; tx += 18) {
        titikLampuH.push({ x: jh.x + tx, z: jh.z + sisiL * (jh.setengahLebar - 0.15), arahX: 0, arahZ: -sisiL });
        sisiL = -sisiL;
      }
    }
    lampuJembatan(titikLampuH);
  }

  // Kumpulkan semua simpul persimpangan raya/tol untuk disambungkan secara mulus
  const daftarSimpang = typeof temukanPersimpanganJalanBesar === 'function'
    ? temukanPersimpanganJalanBesar()
    : [];
  const batasSimpangX = [];
  const batasSimpangZ = [];
  for (const sp of daftarSimpang) {
    batasSimpangX.push(sp.x - sp.hwX - A.radiusSudutSimpang, sp.x + sp.hwX + A.radiusSudutSimpang);
    batasSimpangZ.push(sp.z - sp.hwZ - A.radiusSudutSimpang, sp.z + sp.hwZ + A.radiusSudutSimpang);
  }
  const daftarBatasZ = batasSimpangZ.slice();
  for (const xj of xJembatan) {
    const zj = fungsiSungai(xj);
    for (const arahZ of [-1, 1]) {
      for (let dz = 19; dz <= 25; dz += 1) daftarBatasZ.push(zj + arahZ * dz);
    }
  }
  const dalamZonaSimpang = (px, pz, padTambahan = 0) => {
    for (let i = 0; i < daftarSimpang.length; i++) {
      const sp = daftarSimpang[i];
      if (Math.abs(px - sp.x) <= sp.hwX + A.radiusSudutSimpang + padTambahan &&
          Math.abs(pz - sp.z) <= sp.hwZ + A.radiusSudutSimpang + padTambahan) {
        return sp;
      }
    }
    return null;
  };

  const tinggiBahuLuar = (x, z, angkatDasar) => {
    const yStandar = tinggiJalanTitik(x, z, angkatDasar) + A.turunBahu;
    const yTanahSisi = tinggiTanah(x, z) - 0.06;
    return Math.min(yStandar, Math.max(yTanahSisi, -1.6));
  };

  const cariLahanDepan = (ux, uz, fx, fz) => {
    if (typeof LOKASI_PETA === 'undefined') return null;
    for (let jarak = 0.5; jarak <= 9.5; jarak += 0.5) {
      const cx = ux + fx * jarak;
      const cz = uz + fz * jarak;
      for (const L of LOKASI_PETA) {
        if (!L.r) continue;
        const hw = (L.w || L.r * 2) * 0.5;
        const hd = (L.d || L.r * 2) * 0.5;
        if (Math.abs(cx - L.x) <= hw && Math.abs(cz - L.z) <= hd) {
          return { lokasi: L, jarakMasuk: jarak + 0.55 };
        }
      }
    }
    return null;
  };

  // 2. Ruas jalan raya & jalan tol kontinu (tepi & bahu dipangkas presisi tepat di batas sudut lengkung simpangan)
  for (const [jenis, mentah] of daftarJalan) {
    if (jenis === 'setapak') continue;
    const cfg = aturanJenis[jenis];
    if (!cfg) continue;
    const { lebar, warna, angkat, offset } = cfg;
    const defJalan = typeof DAFTAR_JALAN !== 'undefined' ? DAFTAR_JALAN.find(d => d.titik === mentah) : null;
    const rBelok = (defJalan && defJalan.radiusTikungan) || (jenis === 'tol' ? A.radiusTikunganTol : A.radiusTikunganRaya);
    const kurva = haluskanJalurJalanRaya(mentah, rBelok, A.segmenTikungan);
    const pts = cacahPolylineJalan(kurva, A.panjangLangkah, batasSimpangX, daftarBatasZ);
    if (pts.length < 2) continue;

    const normal = typeof hitungFrameKurvaJalan === 'function' ? hitungFrameKurvaJalan(pts) : [];

    const titikOffset = (idx, geser, naik = 0, luar = false) => {
      const [px, pz] = pts[idx];
      const [nx, nz] = normal[idx];
      const x = px + nx * geser;
      const z = pz + nz * geser;
      const y = luar ? tinggiBahuLuar(x, z, angkat) : (tinggiJalanTitik(x, z, angkat) + naik);
      return [x, y, z];
    };

    const setengah = lebar / 2;
    const lebarTrotoar = jenis === 'tol' ? 0 : (A.lebarTrotoar || 1.85);
    const tepiTrotoar = setengah + lebarTrotoar;
    const tepiBahu = tepiTrotoar + A.lebarBahu;
    const warnaBahu = jenis === 'tol' ? A.warnaBahuTol : A.warnaBahu;

    const titikDekatLokasi = (px, pz) => {
      if (typeof LOKASI_PETA === 'undefined') return false;
      for (const L of LOKASI_PETA) {
        if (!L.r) continue;
        if (Math.abs(px - L.x) <= L.r + 7 && Math.abs(pz - L.z) <= L.r + 17) return true;
      }
      return false;
    };
    const dekatSimpangBesar = (px, pz) => {
      for (const sp of daftarSimpang) {
        if (Math.hypot(px - sp.x, pz - sp.z) < 16) return true;
      }
      return false;
    };

    // Tutup ujung jalan mulus ber-bahu miring tanpa takik, atau sambungkan langsung ke apron pelat pondasi
    for (const idxUjung of [0, pts.length - 1]) {
      const [ux, uz] = pts[idxUjung];
      if (tinggiTanah(ux, uz) < -0.7 || fungsiDiJembatan(ux, uz)) continue;
      if (dalamZonaSimpang(ux, uz, 0.5)) continue;
      const yU = tinggiJalanTitik(ux, uz, angkat);
      const [nx, nz] = normal[idxUjung];
      const arahKeluar = idxUjung === 0 ? -1 : 1;
      // Normal = [-tz, tx] => tangent = [nz, -nx]
      const fx = arahKeluar * nz;
      const fz = arahKeluar * -nx;
      const sambungLahan = cariLahanDepan(ux, uz, fx, fz);

      if (sambungLahan) {
        // Sambungan landai rata ke pelat pondasi bangunan tanpa celah rumput
        const jm = sambungLahan.jarakMasuk;
        const ex = ux + fx * jm;
        const ez = uz + fz * jm;
        const yUjung = 0.072; // tepat menyentuh & sedikit di bawah pelat pondasi y = 0.08m
        const pAspal = (posX, posZ, yP, geser) => [posX + nx * geser, yP, posZ + nz * geser];
        segiEmpat(warna, offset,
          pAspal(ux, uz, yU, -setengah), pAspal(ex, ez, yUjung, -setengah),
          pAspal(ux, uz, yU, setengah), pAspal(ex, ez, yUjung, setengah)
        );
        segiEmpat(warnaBahu, offset + 1,
          pAspal(ux, uz, tinggiBahuLuar(ux - nx * tepiBahu, uz - nz * tepiBahu, angkat), -tepiBahu),
          pAspal(ex, ez, yUjung - 0.09, -tepiBahu),
          pAspal(ux, uz, yU, -setengah),
          pAspal(ex, ez, yUjung, -setengah)
        );
        segiEmpat(warnaBahu, offset + 1,
          pAspal(ux, uz, yU, setengah),
          pAspal(ex, ez, yUjung, setengah),
          pAspal(ux, uz, tinggiBahuLuar(ux + nx * tepiBahu, uz + nz * tepiBahu, angkat), tepiBahu),
          pAspal(ex, ez, yUjung - 0.09, tepiBahu)
        );
        const posTepi = setengah - 0.36;
        for (const s of [-1, 1]) {
          const gA = s * posTepi - 0.11, gB = s * posTepi + 0.11;
          segiEmpat(0xeef1ec, -5,
            pAspal(ux, uz, yU + 0.045, gA), pAspal(ex, ez, yUjung + 0.025, gA),
            pAspal(ux, uz, yU + 0.045, gB), pAspal(ex, ez, yUjung + 0.025, gB)
          );
        }
        if (catatKolisi) {
          catatKolisi(ux + fx * jm * 0.5, yUjung - 0.30, uz + fz * jm * 0.5, lebar, 0.36, jm, {
            kategori: 'jalan',
            rotY: Math.atan2(fx, fz),
            kemiringan: true
          });
        }
      } else {
        const segC = 12;
        const pusat = [ux, yU, uz];
        const posTepi = setengah - 0.36;
        const rMid = setengah * 0.52;
        for (let k = 0; k < segC; k++) {
          const a0 = -Math.PI * 0.5 + (k / segC) * Math.PI;
          const a1 = -Math.PI * 0.5 + ((k + 1) / segC) * Math.PI;
          const pt = (ang, rad, yVal) => {
            const c = Math.cos(ang), sn = Math.sin(ang);
            const rx = ux + (fx * c + nx * sn) * rad;
            const rz = uz + (fz * c + nz * sn) * rad;
            return [rx, yVal, rz];
          };
          const m0 = pt(a0, rMid, yU), m1 = pt(a1, rMid, yU);
          const p0 = pt(a0, setengah, yU), p1 = pt(a1, setengah, yU);
          segiTiga(warna, offset, pusat, m0, m1);
          segiEmpat(warna, offset, m0, m1, p0, p1);
          const o0 = pt(a0, tepiBahu, 0), o1 = pt(a1, tepiBahu, 0);
          o0[1] = tinggiBahuLuar(o0[0], o0[2], angkat);
          o1[1] = tinggiBahuLuar(o1[0], o1[2], angkat);
          segiEmpat(warnaBahu, offset + 1, p0, p1, o0, o1);
          const g0 = pt(a0, posTepi - 0.11, yU + 0.045), g1 = pt(a1, posTepi - 0.11, yU + 0.045);
          const g2 = pt(a0, posTepi + 0.11, yU + 0.045), g3 = pt(a1, posTepi + 0.11, yU + 0.045);
          segiEmpat(0xeef1ec, -5, g0, g1, g2, g3);
        }
        // Tonggak pembatas aman di ujung buntu yang berbatasan langsung dengan tepi sungai/air dalam
        const dekatAir = tinggiTanah(ux + fx * (setengah + 2.5), uz + fz * (setengah + 2.5)) < -0.45;
        if (dekatAir) {
          const posTonggak = setengah + 0.45;
          const bMat = bahan(0xf59e0b);
          const geoTong = new THREE.BoxGeometry(0.45, 0.95, 0.45);
          for (const gS of [-2.4, 0, 2.4]) {
            const bx = ux + fx * posTonggak + nx * gS;
            const bz = uz + fz * posTonggak + nz * gS;
            benda(geoTong, bMat, bx, yU + 0.45, bz);
            if (catatKolisi) catatKolisi(bx, yU, bz, 0.55, 1.05, 0.55, { kategori: 'objek' });
          }
        }
      }
    }

    let kolisiAwal = null;
    let kolisiAkhir = null;
    const segKolisi = [];
    const buangKolisi = () => {
      if (!catatKolisi || !kolisiAwal || !kolisiAkhir) {
        kolisiAwal = null;
        kolisiAkhir = null;
        return;
      }
      const dx = kolisiAkhir[0] - kolisiAwal[0];
      const dz = kolisiAkhir[2] - kolisiAwal[2];
      const panjangSeg = Math.hypot(dx, dz);
      if (panjangSeg > 0.4) {
        const cx = (kolisiAwal[0] + kolisiAkhir[0]) * 0.5;
        const cz = (kolisiAwal[2] + kolisiAkhir[2]) * 0.5;
        const yAtas = (kolisiAwal[1] + kolisiAkhir[1]) * 0.5;
        const miring = Math.abs(kolisiAkhir[1] - kolisiAwal[1]) > 0.08;
        catatKolisi(cx, yAtas - 0.35, cz, lebar + lebarTrotoar * 2, 0.35, panjangSeg, {
          kategori: 'jalan',
          rotY: Math.atan2(dx, dz),
          kemiringan: miring
        });
      }
      kolisiAwal = null;
      kolisiAkhir = null;
    };

    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
      const mz = (pts[i][1] + pts[i + 1][1]) * 0.5;
      if (tinggiTanah(mx, mz) < -0.7 || fungsiDiJembatan(mx, mz)) {
        buangKolisi();
        continue;
      }

      const spDekat = dalamZonaSimpang(mx, mz, -0.25);
      // Di dalam kotak persimpangan & area kurva sudut, pelat persimpangan terpadu menggantikan pita lurus agar 100% seamless tanpa garis X
      if (spDekat) {
        buangKolisi();
        continue;
      }

      const y0 = tinggiJalanTitik(pts[i][0], pts[i][1], angkat);
      const y1 = tinggiJalanTitik(pts[i + 1][0], pts[i + 1][1], angkat);
      const dxi = pts[i + 1][0] - pts[i][0];
      const dzi = pts[i + 1][1] - pts[i][1];
      const li = Math.hypot(dxi, dzi) || 1;
      const uxi = dxi / li, uzi = dzi / li;
      if (kolisiAwal && segKolisi.length) {
        const pPrev = segKolisi[segKolisi.length - 1];
        const dotDir = pPrev.ux * uxi + pPrev.uz * uzi;
        const panjNow = Math.hypot(pts[i + 1][0] - kolisiAwal[0], pts[i + 1][1] - kolisiAwal[2]);
        if (dotDir < 0.998 || panjNow > 14 || Math.abs(y1 - kolisiAwal[1]) > 0.14) {
          buangKolisi();
        }
      }
      if (!kolisiAwal) {
        kolisiAwal = [pts[i][0], y0, pts[i][1]];
        segKolisi.length = 0;
      }
      kolisiAkhir = [pts[i + 1][0], y1, pts[i + 1][1]];
      segKolisi.push({ ux: uxi, uz: uzi });

      // Lapisan permukaan aspal utama ruas jalan (2 jalur kiri & kanan)
      segiEmpat(warna, offset,
        titikOffset(i, -setengah, 0), titikOffset(i + 1, -setengah, 0),
        titikOffset(i, setengah, 0), titikOffset(i + 1, setengah, 0)
      );

      // Jalan khusus pejalan kaki (trotoar) di tepi kiri & kanan jalan raya + kanstin pengaman
      if (lebarTrotoar > 0) {
        const naikTr = A.tinggiTrotoar || 0.065;
        for (const s of [-1, 1]) {
          const inA = s < 0 ? -tepiTrotoar : setengah;
          const inB = s < 0 ? -setengah : tepiTrotoar;
          segiEmpat(A.warnaTrotoar || 0xd6d3cd, offset - 0.5,
            titikOffset(i, inA, naikTr), titikOffset(i + 1, inA, naikTr),
            titikOffset(i, inB, naikTr), titikOffset(i + 1, inB, naikTr)
          );
          const kA = s < 0 ? -(setengah + 0.16) : setengah;
          const kB = s < 0 ? -setengah : (setengah + 0.16);
          segiEmpat(A.warnaKanstin || 0x64748b, offset - 0.8,
            titikOffset(i, kA, naikTr + 0.025), titikOffset(i + 1, kA, naikTr + 0.025),
            titikOffset(i, kB, naikTr + 0.025), titikOffset(i + 1, kB, naikTr + 0.025)
          );
          // Hard surface Tahap 5: chamfer terang tepi kanstin + nat ubin trotoar berkala
          const cA = s < 0 ? -(setengah + 0.16) : setengah + 0.09;
          const cB = s < 0 ? -(setengah + 0.09) : setengah + 0.16;
          segiEmpat(0x9aa7b4, offset - 0.9,
            titikOffset(i, cA, naikTr + 0.038), titikOffset(i + 1, cA, naikTr + 0.038),
            titikOffset(i, cB, naikTr + 0.038), titikOffset(i + 1, cB, naikTr + 0.038)
          );
          if (i % 4 === 0) {
            const natPt = geser => {
              const a = titikOffset(i, geser, naikTr + 0.012), b = titikOffset(i + 1, geser, naikTr + 0.012);
              return [a[0] + (b[0] - a[0]) * 0.06, a[1] + (b[1] - a[1]) * 0.06, a[2] + (b[2] - a[2]) * 0.06];
            };
            segiEmpat(0x646d75, offset - 0.7,
              titikOffset(i, inA, naikTr + 0.012), titikOffset(i, inB, naikTr + 0.012), natPt(inA), natPt(inB));
          }
        }
      }

      segiEmpat(warnaBahu, offset + 1,
        titikOffset(i, -tepiBahu, A.turunBahu, true), titikOffset(i + 1, -tepiBahu, A.turunBahu, true),
        titikOffset(i, -tepiTrotoar, 0), titikOffset(i + 1, -tepiTrotoar, 0)
      );
      segiEmpat(warnaBahu, offset + 1,
        titikOffset(i, tepiTrotoar, 0), titikOffset(i + 1, tepiTrotoar, 0),
        titikOffset(i, tepiBahu, A.turunBahu, true), titikOffset(i + 1, tepiBahu, A.turunBahu, true)
      );

      if (fungsiDiPersimpangan(mx, mz)) continue;

      const posTepi = setengah - 0.36;
      for (const s of [-1, 1]) {
        const gA = s * posTepi - 0.11, gB = s * posTepi + 0.11;
        segiEmpat(0xeef1ec, -5,
          titikOffset(i, gA, 0.045), titikOffset(i + 1, gA, 0.045),
          titikOffset(i, gB, 0.045), titikOffset(i + 1, gB, 0.045)
        );
      }

      // Marka pemisah jalur kiri/kanan + pembatas jalan fisik di tengah jalan raya/tol
      if (jenis === 'tol') {
        if (i % 2 === 0) {
          for (const g of [-5.0, 5.0]) {
            segiEmpat(0xf5f5eb, -5,
              titikOffset(i, g - 0.14, 0.05), titikOffset(i + 1, g - 0.14, 0.05),
              titikOffset(i, g + 0.14, 0.05), titikOffset(i + 1, g + 0.14, 0.05)
            );
          }
        }
        segiEmpat(0x64748b, -6,
          titikOffset(i, -0.45, 0.18), titikOffset(i + 1, -0.45, 0.18),
          titikOffset(i, 0.45, 0.18), titikOffset(i + 1, 0.45, 0.18)
        );
        segiEmpat(0xe8b923, -6.5,
          titikOffset(i, -0.22, 0.22), titikOffset(i + 1, -0.22, 0.22),
          titikOffset(i, 0.22, 0.22), titikOffset(i + 1, 0.22, 0.22)
        );
      } else {
        const pasangPembatas = !dekatSimpangBesar(mx, mz) && !titikDekatLokasi(mx, mz);
        if (pasangPembatas) {
          // Median pembatas jalan beton + garis kuning tengah jalan raya 2 jalur
          segiEmpat(0x64748b, -5.5,
            titikOffset(i, -0.28, 0.13), titikOffset(i + 1, -0.28, 0.13),
            titikOffset(i, 0.28, 0.13), titikOffset(i + 1, 0.28, 0.13)
          );
          segiEmpat(0xfacc15, -6,
            titikOffset(i, -0.14, 0.16), titikOffset(i + 1, -0.14, 0.16),
            titikOffset(i, 0.14, 0.16), titikOffset(i + 1, 0.14, 0.16)
          );
        } else {
          // Garis kuning ganda pemisah jalur kiri/kanan pada akses simpangan/bangunan
          for (const g of [-0.18, 0.18]) {
            segiEmpat(0xfacc15, -5,
              titikOffset(i, g - 0.08, 0.048), titikOffset(i + 1, g - 0.08, 0.048),
              titikOffset(i, g + 0.08, 0.048), titikOffset(i + 1, g + 0.08, 0.048)
            );
          }
        }
        // Marka putus-putus tepi dalam lajur agar 2 jalur kiri/kanan jelas terlihat
        if (i % 2 === 0) {
          for (const g of [-2.65, 2.65]) {
            segiEmpat(0xf5f5eb, -5,
              titikOffset(i, g - 0.10, 0.046), titikOffset(i + 1, g - 0.10, 0.046),
              titikOffset(i, g + 0.10, 0.046), titikOffset(i + 1, g + 0.10, 0.046)
            );
          }
        }
      }
    }
    buangKolisi();
  }

  // 3. Pelat persimpangan & tikungan L melengkung konsentris mulus (didelegasikan ke bentuk_jalan.js)
  const R = A.radiusSudutSimpang;
  for (const sp of daftarSimpang) {
    const cfgHor = aturanJenis[sp.jenisHor || 'raya'] || aturanJenis.raya;
    const yS = tinggiJalanTitik(sp.x, sp.z, cfgHor.angkat);
    if (typeof bangunDekSimpangBentukJalan === 'function') {
      bangunDekSimpangBentukJalan({ segiEmpat, segiTiga }, sp, cfgHor, {
        radiusSudut: R,
        lebarBahu: A.lebarBahu,
        turunBahu: A.turunBahu,
        warnaBahu: A.warnaBahu,
        yS,
        catatKolisi
      });
    }
  }
}
