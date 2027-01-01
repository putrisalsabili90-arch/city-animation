// Area Pantai Pasir Putih ('Pantai') di belakang Danau dekat kaki Gunung Teh (-255, 295)
// Menampilkan hamparan pasir putih dengan kolisi lantai 1:1 (anti-tenggelam!),
// gelombang air & buih ombak bertekstur alpha organik menyatu dengan Water Shader laut,
// pohon kelapa menyirip realistis, payung & kursi berjemur, menara penjaga pantai,
// papan selancar, serta 25 karakter pantai dari karakter/pantai/*.js.
function _buatTexGelombangPantai(THREE) {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  if (!ctx || typeof ctx.clearRect !== 'function' || typeof ctx.createLinearGradient !== 'function') return null;
  ctx.clearRect(0, 0, 256, 128);
  // Gradien vertikal halus: transparan penuh di tepi pasir (y=0) & tepi laut lepas (y=128)
  const gY = ctx.createLinearGradient(0, 0, 0, 128);
  gY.addColorStop(0.0, 'rgba(72, 182, 206, 0.0)');
  gY.addColorStop(0.18, 'rgba(92, 198, 218, 0.42)');
  gY.addColorStop(0.55, 'rgba(38, 134, 168, 0.28)');
  gY.addColorStop(1.0, 'rgba(26, 102, 138, 0.0)');
  ctx.fillStyle = gY;
  ctx.fillRect(0, 0, 256, 128);
  // Pudarkan tepi kiri & kanan agar tidak pernah muncul batas kotak!
  ctx.globalCompositeOperation = 'destination-in';
  const gX = ctx.createLinearGradient(0, 0, 256, 0);
  gX.addColorStop(0.0, 'rgba(0,0,0,0)');
  gX.addColorStop(0.16, 'rgba(0,0,0,1)');
  gX.addColorStop(0.84, 'rgba(0,0,0,1)');
  gX.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = gX;
  ctx.fillRect(0, 0, 256, 128);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

function _buatTexBuihOmbakPantai(THREE) {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  if (!ctx || typeof ctx.clearRect !== 'function' || typeof ctx.createRadialGradient !== 'function') return null;
  ctx.clearRect(0, 0, 512, 64);
  let seed = 4219;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Rangkaian busa laut organik melengkung & tipis merata, memudar ke 0 di ujung kiri/kanan!
  for (let i = 0; i < 82; i++) {
    const u = (i + 0.5) / 82;
    const edgeFade = Math.sin(u * Math.PI);
    const px = 12 + u * 488;
    const py = 28 + Math.sin(u * Math.PI * 5.0) * 7 + (rnd() - 0.5) * 9;
    const rx = 14 + rnd() * 22;
    const ry = (8 + rnd() * 13) * (0.45 + 0.55 * edgeFade);
    const rg = ctx.createRadialGradient(px, py, 1, px, py, rx);
    const a = (0.55 + rnd() * 0.42) * edgeFade;
    rg.addColorStop(0.0, `rgba(252, 254, 255, ${a.toFixed(2)})`);
    rg.addColorStop(0.60, `rgba(228, 247, 255, ${(a * 0.65).toFixed(2)})`);
    rg.addColorStop(1.0, 'rgba(224, 245, 255, 0)');
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

// Bentuk lengkung teluk pantai organik di sepanjang sumbu X lokal (-66..+66)
// Disinkronkan tepat dengan zBibirLaut di dunia/terrain.js (301.5 - 295 = +6.5!)
function _zBibirTelukPantai(lx) {
  const n = Math.max(-1, Math.min(1, lx / 72));
  return 6.5 + Math.sin(lx * 0.048) * 3.4 + Math.cos(lx * 0.115 + 0.4) * 1.45 - Math.pow(Math.abs(n), 2.2) * 3.2;
}

// Tekstur alpha lembut agar pinggiran kiri/kanan/belakang hamparan pasir putih 100% melebur ke pulau!
function _buatTexAlphaPasirTeluk(THREE) {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  if (!ctx || typeof ctx.clearRect !== 'function' || typeof ctx.createRadialGradient !== 'function') return null;
  ctx.clearRect(0, 0, 256, 128);
  // Dasar pasir putih hangat yang memudar organik ke 0 di ujung kiri, kanan, & atas (belakang darat)
  ctx.fillStyle = '#efe5cc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.globalCompositeOperation = 'destination-in';
  const rg = ctx.createRadialGradient(128, 74, 48, 128, 72, 128);
  rg.addColorStop(0.0, 'rgba(0,0,0,1)');
  rg.addColorStop(0.70, 'rgba(0,0,0,1)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.translate(128, 74);
  ctx.scale(1.0, 0.72);
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

function _buatMeshPasirOrganik(THREE, zBibirFn) {
  if (!THREE || typeof THREE.PlaneGeometry !== 'function') return null;
  const w = 136, d = 72, sx = 54, sz = 28;
  const geo = new THREE.PlaneGeometry(w, d, sx, sz);
  if (typeof geo.rotateX === 'function') geo.rotateX(-Math.PI / 2);
  if (!geo.attributes || !geo.attributes.position || typeof geo.attributes.position.getX !== 'function' || typeof geo.attributes.position.setY !== 'function') {
    return null;
  }
  const pos = geo.attributes.position;
  const warna = [];
  const cPutih = new THREE.Color(0xf7f1e1);
  const cLembab = new THREE.Color(0xe6d6b4);
  const cBasah = new THREE.Color(0xc2ab80);
  const cTemp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i); // -68 .. +68
    const oz = pos.getZ(i); // -36 .. +36
    const u = (oz + d * 0.5) / d; // 0 = tepi belakang (darat), 1 = tepi depan (laut)
    const nx = ox / (w * 0.5); // -1 .. +1
    const absNx = Math.abs(nx);

    // Garis belakang (-Z) memeluk Danau & bukit secara melengkung tanpa sudut siku!
    const zBelakang = -45.0 + Math.pow(absNx, 2.0) * 19.0 + Math.sin(ox * 0.065) * 2.2 + Math.cos(ox * 0.13) * 1.0;
    const zBibir = zBibirFn(ox);
    const zLautDalam = zBibir + 9.0;
    const zReal = zBelakang + (zLautDalam - zBelakang) * u;

    const distKeLaut = zReal - zBibir;
    // Tempelkan permukaan pasir putih tepat 3.5cm di atas kontur terrain asli -> 0% tenggelam, 0% melayang, 0 kotak kolisi lantai!
    const wxV = -255 + ox;
    const wzV = 295 + zReal;
    let y = 0.38;
    if (typeof tinggiJaringTanah === 'function' && typeof tinggiPeta === 'function') {
      y = tinggiJaringTanah(wxV, wzV, tinggiPeta) + 0.035;
    } else if (distKeLaut > 0) {
      const f = Math.min(1, distKeLaut / 9.0);
      const fs = f * f * (3 - 2 * f);
      y = 0.38 * (1 - fs) + (-1.52) * fs;
    }
    pos.setZ(i, zReal);
    pos.setY(i, y);

    if (distKeLaut < -2.0) {
      cTemp.copy(cPutih);
    } else if (distKeLaut < 2.2) {
      cTemp.copy(cPutih).lerp(cLembab, (distKeLaut + 2.0) / 4.2);
    } else {
      cTemp.copy(cLembab).lerp(cBasah, Math.min(1, (distKeLaut - 2.2) / 5.0));
    }
    warna.push(cTemp.r, cTemp.g, cTemp.b);
  }
  pos.needsUpdate = true;
  if (typeof geo.setAttribute === 'function' && typeof THREE.Float32BufferAttribute === 'function') {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  }
  if (typeof geo.computeVertexNormals === 'function') geo.computeVertexNormals();
  const texAlpha = _buatTexAlphaPasirTeluk(THREE);
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: texAlpha || null,
    transparent: Boolean(texAlpha),
    opacity: 0.96,
    side: THREE.DoubleSide
  });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.userData = { adalahPasirPantaiOrganik: true };
  return m;
}

tambahBangunan({
  nama: 'Pantai',
  tinggiPapan: 15,
  jenis: 'pantai',
  rencana({ tambahUnit, tambahKolisi3D }) {
    const x = -255, z = 295;
    tambahUnit('pantai', x, z, 124, 108, { tembus: true });
    // Tanpa kotak kolisi 'lantai' buatan di Pantai: karakter mengikuti kontur terrain pasir -> laut secara alami!
    // (0 kotak wireframe di pasir/laut, 0 melayang, 0 tenggelam, & keluar-masuk air 100% mulus!)
    // Hanya kolisi solid untuk 2 Menara Penjaga Pantai & 2 tiang gapura pintu masuk, menempel tepat di permukaan pasir
    const yT = (lx, lz) => (typeof tinggiJaringTanah === 'function' && typeof tinggiPeta === 'function')
      ? tinggiJaringTanah(x + lx, z + lz, tinggiPeta) + 0.035
      : 0.38;
    tambahKolisi3D(x - 30, yT(-30, -11) - 0.06, z - 11, 3.4, 5.2, 3.4, { kategori: 'bangunan' });
    tambahKolisi3D(x + 30, yT(30, -11) - 0.06, z - 11, 3.4, 5.2, 3.4, { kategori: 'bangunan' });
    tambahKolisi3D(x - 3.6, yT(-3.6, -43) - 0.06, z - 43, 0.55, 4.1, 0.55, { kategori: 'objek' });
    tambahKolisi3D(x + 3.6, yT(3.6, -43) - 0.06, z - 43, 0.55, 4.1, 0.55, { kategori: 'objek' });
  },
  buat(g, b, { THREE, modeEtalase, kotak, silinder, tulisan, daftarAktor }) {
    const wx = b ? b.x : -255;
    const wz = b ? b.z : 295;
    const mukaAir = typeof MUKA_AIR !== 'undefined' ? MUKA_AIR : -1.2;
    const zBibirLokal = 10; // z dunia = 305 (perbatasan pasir basah & laut dangkal)
    const yPasir = 0.38;
    // Tinggi pasti permukaan pasir organik pada koordinat lokal (lx, lz) agar 0% objek/NPC melayang!
    const yTanahPantai = (lx, lz) => (typeof tinggiJaringTanah === 'function' && typeof tinggiPeta === 'function')
      ? tinggiJaringTanah(wx + lx, wz + lz, tinggiPeta) + 0.035
      : yPasir;

    // 1. Hamparan Pasir Putih ORGANIK melengkung seperti teluk alami (0% kotak!)
    const meshPasirOrganik = _buatMeshPasirOrganik(THREE, _zBibirTelukPantai);
    if (meshPasirOrganik) {
      g.add(meshPasirOrganik);
    } else {
      kotak(g, 128, 0.32, 48, 0xefe5cc, 0, 0.22, -21);
    }

    // 2. Permukaan ombak dangkal MELENGKUNG mengikuti kontur bibir teluk & pudar halus (0% belah 2 warna laut!)
    const texOmbak = _buatTexGelombangPantai(THREE);
    const geoOmbak = new THREE.PlaneGeometry(132, 60, 32, 16);
    if (typeof geoOmbak.rotateX === 'function') geoOmbak.rotateX(-Math.PI / 2);
    if (geoOmbak.attributes && geoOmbak.attributes.position && typeof geoOmbak.attributes.position.getX === 'function' && typeof geoOmbak.attributes.position.setZ === 'function') {
      const po = geoOmbak.attributes.position;
      for (let k = 0; k < po.count; k++) {
        const lx = po.getX(k);
        const lz = po.getZ(k);
        po.setZ(k, lz + (_zBibirTelukPantai(lx) - 6.5));
      }
      po.needsUpdate = true;
    }
    const matOmbak = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: texOmbak || null,
      transparent: true,
      opacity: texOmbak ? 0.18 : 0.08,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const ombakMesh = new THREE.Mesh(geoOmbak, matOmbak);
    ombakMesh.position.set(0, mukaAir + 0.04, 38);
    ombakMesh.userData.ombakPantai = true;
    g.add(ombakMesh);

    // 4 pita buih ombak tipis bertekstur busa organik MELENGKUNG mengikuti kontur bibir teluk!
    const texBuih = _buatTexBuihOmbakPantai(THREE);
    const buihList = [];
    for (let i = 0; i < 4; i++) {
      const matBuih = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: texBuih || null,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const lebarB = 118 - i * 5;
      const geoBuih = new THREE.PlaneGeometry(lebarB, 3.8, 28, 1);
      if (typeof geoBuih.rotateX === 'function') geoBuih.rotateX(-Math.PI / 2);
      if (geoBuih.attributes && geoBuih.attributes.position && typeof geoBuih.attributes.position.getX === 'function' && typeof geoBuih.attributes.position.setZ === 'function') {
        const pb = geoBuih.attributes.position;
        for (let k = 0; k < pb.count; k++) {
          const lx = pb.getX(k);
          const lz = pb.getZ(k);
          pb.setZ(k, lz + (_zBibirTelukPantai(lx) - 6.5));
        }
        pb.needsUpdate = true;
      }
      const meshBuih = new THREE.Mesh(geoBuih, matBuih);
      const zAwal = zBibirLokal + 2.8 + i * 2.8;
      const yDasar = mukaAir + 0.12 + i * 0.005;
      meshBuih.position.set((i % 2 === 0 ? -1 : 1) * 1.5, yDasar, zAwal);
      g.add(meshBuih);
      buihList.push({
        mesh: meshBuih,
        zAwal,
        yDasar,
        jarakSapu: 4.8 + i * 0.9,
        fase: i * 0.25
      });
    }

    // 3. Gapura kayu gerbang masuk Pantai di sisi selatan-barat (-Z, menghadap Setapak Pantai)
    const kayu = 0x8a5a37;
    const yGapura = yTanahPantai(0, -43) - 0.06;
    for (const sx of [-3.6, 3.6]) {
      const yTiang = yTanahPantai(sx, -43) - 0.06;
      kotak(g, 0.34, 4.1, 0.34, kayu, sx, yTiang + 2.05, -43);
    }
    kotak(g, 7.8, 0.28, 0.42, kayu, 0, yGapura + 4.05, -43);
    tulisan(g, 'PANTAI PASIR PUTIH', 7.2, '#0284c7', 0, yGapura + 3.62, -43.24).rotation.y = Math.PI;
    tulisan(g, 'PANTAI PASIR PUTIH', 7.2, '#0284c7', 0, yGapura + 3.62, -42.76);

    // 4. Properti Pantai: Pohon Kelapa, Menara Penjaga Pantai, Payung & Kursi Berjemur, Papan Selancar
    const posisiPayung = [
      { x: -42, z: -21, warna: 0xef4444, handuk: 0x38bdf8 },
      { x: -35, z: -22, warna: 0xf59e0b, handuk: 0xf472b6 },
      { x: -24, z: -16, warna: 0x10b981, handuk: 0xfacc15 },
      { x: -13, z: -21, warna: 0x3b82f6, handuk: 0xfb923c },
      { x: -2,  z: -16, warna: 0xec4899, handuk: 0x22d3ee },
      { x: 9,   z: -21, warna: 0x8b5cf6, handuk: 0x4ade80 },
      { x: 20,  z: -16, warna: 0xf97316, handuk: 0x60a5fa },
      { x: 31,  z: -22, warna: 0x06b6d4, handuk: 0xfbbf24 },
      { x: 42,  z: -17, warna: 0xe11d48, handuk: 0xa78bfa },
      { x: 52,  z: -21, warna: 0x14b8a6, handuk: 0xfde047 }
    ];

    if (typeof buatProperti === 'function') {
      const posKelapa = [
        [-56, -34, 1.15, 0.2], [-44, -36, 1.0, -0.3], [-30, -37, 1.2, 0.15],
        [-16, -38, 0.95, -0.2], [14, -38, 1.1, 0.3], [28, -36, 1.05, -0.25],
        [42, -35, 1.22, 0.1], [54, -32, 1.1, -0.4], [58, -12, 1.0, -0.8],
        [-49, -28, 1.05, 0.7], [56, -24, 0.92, -0.5], [-47, -30, 0.98, 0.45]
      ];
      for (const [kx, kz, ks, kr] of posKelapa) {
        buatProperti('pohonKelapa', THREE, g, { x: kx, y: yTanahPantai(kx, kz) - 0.08, z: kz, skala: ks, putarY: kr, tanpaLOD: modeEtalase });
      }

      buatProperti('menaraPenjagaPantai', THREE, g, { x: -30, y: yTanahPantai(-30, -11) - 0.06, z: -11, putarY: 0, tanpaLOD: modeEtalase });
      buatProperti('menaraPenjagaPantai', THREE, g, { x: 30, y: yTanahPantai(30, -11) - 0.06, z: -11, putarY: 0, tanpaLOD: modeEtalase });

      for (const p of posisiPayung) {
        buatProperti('payungPantai', THREE, g, {
          x: p.x, y: yTanahPantai(p.x, p.z) - 0.03, z: p.z,
          warna: p.warna,
          warnaHanduk: p.handuk,
          tanpaLOD: true
        });
      }

      buatProperti('papanSelancar', THREE, g, { x: -34, y: yTanahPantai(-34, -10) - 0.06, z: -10, warna: 0x06b6d4, warnaStrip: 0xfacc15, berdiri: true, tanpaLOD: modeEtalase });
      buatProperti('papanSelancar', THREE, g, { x: -35.2, y: yTanahPantai(-35.2, -10.4) - 0.06, z: -10.4, warna: 0xf97316, warnaStrip: 0xffffff, berdiri: true, tanpaLOD: modeEtalase });
      buatProperti('papanSelancar', THREE, g, { x: 34.4, y: yTanahPantai(34.4, -10.2) - 0.06, z: -10.2, warna: 0xec4899, warnaStrip: 0x38bdf8, berdiri: true, tanpaLOD: modeEtalase });
    }

    // Deretan pelampung pembatas zona berenang di air
    for (let bx = -45; bx <= 45; bx += 15) {
      silinder(g, 0.28, 0.38, bx % 30 === 0 ? 0xf97316 : 0xfacc15, bx, mukaAir + 0.14, 36, 8);
    }

    // 5. Muat 25 Karakter Pantai langsung dari file .js masing-masing di karakter/pantai/*.js
    const entitasDunia = [];
    const daftarNpcPantai = [];
    if (!modeEtalase && typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
      const cariTokoh = (nm) => DAFTAR_TOKOH.find(tk => tk && tk.nama === nm) || null;
      const skalaTokoh = (dt) => (typeof skalaProporsionalPeta === 'function'
        ? skalaProporsionalPeta(dt.tinggi || 1.0)
        : 0.72 * (dt.tinggi || 1.0));

      const buatNpcDariBerkas = (namaTokoh, x, y, z, rotY = 0) => {
        const dt = cariTokoh(namaTokoh);
        if (!dt) return null;
        const kar = buatKarakter(THREE, { ...dt, lambai: false, ransel: false });
        kar.scale.setScalar(skalaTokoh(dt));
        kar.position.set(x, y, z);
        kar.rotation.y = rotY;
        kar.userData.nama = dt.nama;
        kar.userData.namaTokoh = dt.nama;
        kar.userData.berkasKarakter = dt.berkas || '';
        kar.userData.aktivitasPantai = dt.aktivitasPantai || '';
        kar.userData.kategoriUsia = dt.kategoriUsia || 'Dewasa';
        kar.userData.peranPantai = dt.peranPantai || '';
        kar.userData.lokasi = 'Pantai';

        g.add(kar);
        daftarAktor(kar);
        entitasDunia.push(kar);
        return { kar, dt };
      };

      // A. 10 Pengunjung Berjemur (karakter/pantai/pengunjung_pantai_berjemur_*.js)
      const daftarBerjemur = [
        { namaTokoh: 'Budi (Berjemur)', idxP: 0 },
        { namaTokoh: 'Sinta (Berjemur)', idxP: 1 },
        { namaTokoh: 'Dika (Anak Berjemur)', idxP: 2 },
        { namaTokoh: 'Kakek Darma (Lansia Berjemur)', idxP: 3 },
        { namaTokoh: 'Rina (Berjemur)', idxP: 4 },
        { namaTokoh: 'Lala (Anak Berjemur)', idxP: 5 },
        { namaTokoh: 'Nenek Sari (Lansia Berjemur)', idxP: 6 },
        { namaTokoh: 'Andi (Berjemur)', idxP: 7 },
        { namaTokoh: 'Fajar (Anak Berjemur)', idxP: 8 },
        { namaTokoh: 'Kakek Slamet (Lansia Berjemur)', idxP: 9 }
      ];
      daftarBerjemur.forEach((d, idx) => {
        const pay = posisiPayung[d.idxP];
        const yKursi = yTanahPantai(pay.x + 0.20, pay.z - 0.10) - 0.03;
        const h = buatNpcDariBerkas(d.namaTokoh, pay.x + 0.20, yKursi + 0.30, pay.z - 0.10, 0);
        if (!h) return;
        daftarNpcPantai.push({
          nama: h.dt.nama,
          berkas: h.dt.berkas,
          usia: h.dt.kategoriUsia,
          aktivitas: h.dt.aktivitasPantai,
          peranPantai: 'berjemur',
          aktor: h.kar,
          fase: idx * 0.7
        });
      });

      // B. 9 Pengunjung Berenang (karakter/pantai/pengunjung_pantai_berenang_*.js)
      const daftarBerenang = [
        { namaTokoh: 'Agus (Berenang)', lx: -40, lz: 20, rx: 4.6, rz: 2.6, kec: 0.46 },
        { namaTokoh: 'Dewi (Berenang)', lx: -26, lz: 24, rx: 4.2, rz: 2.8, kec: 0.42 },
        { namaTokoh: 'Bimo (Anak Berenang)', lx: -14, lz: 17, rx: 3.4, rz: 2.0, kec: 0.56 },
        { namaTokoh: 'Kakek Hasan (Lansia Berenang)', lx: -2, lz: 21, rx: 3.2, rz: 2.1, kec: 0.30 },
        { namaTokoh: 'Caca (Anak Berenang)', lx: 10, lz: 16, rx: 3.5, rz: 2.0, kec: 0.54 },
        { namaTokoh: 'Tono (Berenang)', lx: 22, lz: 25, rx: 4.8, rz: 2.9, kec: 0.48 },
        { namaTokoh: 'Nenek Murni (Lansia Berenang)', lx: 34, lz: 18, rx: 3.0, rz: 1.9, kec: 0.28 },
        { namaTokoh: 'Maya (Berenang)', lx: 45, lz: 23, rx: 4.4, rz: 2.5, kec: 0.40 },
        { namaTokoh: 'Rafi (Anak Berenang)', lx: -32, lz: 15, rx: 3.2, rz: 1.8, kec: 0.58 }
      ];
      daftarBerenang.forEach((d, idx) => {
        const dtCek = cariTokoh(d.namaTokoh);
        const benamY = dtCek && dtCek.kategoriUsia === 'Anak' ? 0.38 : 0.54;
        const h = buatNpcDariBerkas(d.namaTokoh, d.lx, mukaAir - benamY, d.lz, 0);
        if (!h) return;
        daftarNpcPantai.push({
          nama: h.dt.nama,
          berkas: h.dt.berkas,
          usia: h.dt.kategoriUsia,
          aktivitas: h.dt.aktivitasPantai,
          peranPantai: 'berenang',
          aktor: h.kar,
          pusatX: wx + d.lx,
          pusatZ: wz + d.lz,
          radiusX: d.rx,
          radiusZ: d.rz,
          kecepatan: d.kec,
          benamY,
          fase: idx * 1.15
        });
      });

      // C. 4 Peselancar (karakter/pantai/peselancar_*.js) di atas papan selancar
      const daftarPeselancar = [
        { namaTokoh: 'Raka (Peselancar)', lx: -34, lz: 46, rx: 12.0, rz: 4.5, kec: 0.56, warnaPapan: 0x06b6d4, strip: 0xfacc15 },
        { namaTokoh: 'Gita (Peselancar)', lx: -10, lz: 52, rx: 13.0, rz: 5.0, kec: 0.52, warnaPapan: 0xec4899, strip: 0xffffff },
        { namaTokoh: 'Bintang (Peselancar)', lx: 16, lz: 48, rx: 12.5, rz: 4.4, kec: 0.58, warnaPapan: 0xf59e0b, strip: 0x0f172a },
        { namaTokoh: 'Vina (Peselancar)', lx: 38, lz: 54, rx: 11.5, rz: 4.6, kec: 0.50, warnaPapan: 0x22c55e, strip: 0xfef08a }
      ];
      daftarPeselancar.forEach((d, idx) => {
        let papan = null;
        if (typeof buatProperti === 'function') {
          papan = buatProperti('papanSelancar', THREE, g, {
            x: d.lx, y: mukaAir + 0.06, z: d.lz,
            warna: d.warnaPapan, warnaStrip: d.strip, tanpaLOD: true
          });
          if (papan) entitasDunia.push(papan);
        }
        const h = buatNpcDariBerkas(d.namaTokoh, d.lx, mukaAir + 0.14, d.lz, 0);
        if (!h) return;
        daftarNpcPantai.push({
          nama: h.dt.nama,
          berkas: h.dt.berkas,
          usia: h.dt.kategoriUsia,
          aktivitas: h.dt.aktivitasPantai,
          peranPantai: 'peselancar',
          aktor: h.kar,
          papan,
          pusatX: wx + d.lx,
          pusatZ: wz + d.lz,
          radiusX: d.rx,
          radiusZ: d.rz,
          kecepatan: d.kec,
          fase: idx * 1.6
        });
      });

      // D. 2 Penjaga Pantai (karakter/pantai/penjaga_pantai_*.js)
      const hTeguh = buatNpcDariBerkas('Pak Teguh (Penjaga Pantai)', -30, yTanahPantai(-30, -10.8) + 2.72, -10.8, 0);
      if (hTeguh) {
        daftarNpcPantai.push({
          nama: hTeguh.dt.nama,
          berkas: hTeguh.dt.berkas,
          usia: hTeguh.dt.kategoriUsia,
          aktivitas: hTeguh.dt.aktivitasPantai,
          peranPantai: 'penjaga_menara',
          aktor: hTeguh.kar,
          fase: 0
        });
      }

      const hDimas = buatNpcDariBerkas('Bang Dimas (Penjaga Pantai)', 6, yTanahPantai(6, -2.2), -2.2, 0);
      if (hDimas) {
        daftarNpcPantai.push({
          nama: hDimas.dt.nama,
          berkas: hDimas.dt.berkas,
          usia: hDimas.dt.kategoriUsia,
          aktivitas: hDimas.dt.aktivitasPantai,
          peranPantai: 'penjaga_patroli',
          aktor: hDimas.kar,
          xMin: wx - 22,
          xMax: wx + 28,
          fase: 3.5
        });
      }

      if (typeof daftarkanSistemPantai === 'function') {
        daftarkanSistemPantai({
          pusat: { x: wx, z: wz },
          mukaAir,
          zBibirPantai: wz + zBibirLokal,
          ombakMesh,
          buihList,
          daftarNpc: daftarNpcPantai
        });
      }
    }
    g.userData.entitasDunia = entitasDunia;
  }
});
