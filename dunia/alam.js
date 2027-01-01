// P6: kebun teh, hutan, camping ground, air terjun (pabrik ada di bangunan/pabrik.js)
Object.assign(TERBANGUN, { 'Kebun teh': 8, 'Hutan': 14, 'Camping ground': 9, 'Air terjun': 14 });
const TENDA = [[223, 165, 0xd9473f], [235, 155, 0x2f6fb3], [247, 165, 0xe8a91f]];
for (const [x, z] of TENDA) RINTANGAN.push([x, z, 4, 4, { punya3D: true }]);
let KOLISI_ALAM_SUDAH = false;

function buatAlam(THREE, grup) {
  const bahan = w => new THREE.MeshLambertMaterial({ color: w });
  function benda(geo, mat, x, y, z) {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); grup.add(o); return o;
  }
  const kotak = (w, h, d, warna, x, y, z) => benda(new THREE.BoxGeometry(w, h, d), bahan(warna), x, y, z);
  const tabung = (a, b, t, n, warna, x, y, z) => benda(new THREE.CylinderGeometry(a, b, t, n), bahan(warna), x, y, z);
  let benih = 11;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  const bantu = new THREE.Object3D();
  const warnaInst = typeof THREE.Color === 'function' ? new THREE.Color() : null;
  function sebar(geo, warnaAtauMat, daftar, paletTint = null) {
    const mat = (warnaAtauMat && typeof warnaAtauMat === 'object') ? warnaAtauMat : bahan(warnaAtauMat);
    const m = new THREE.InstancedMesh(geo, mat, daftar.length);
    daftar.forEach((d, i) => {
      bantu.position.set(d[0], d[1], d[2]);
      bantu.scale.set(d[3], d[5] || d[3], d[3]);
      bantu.rotation.set(0, d[4], 0);
      bantu.updateMatrix();
      m.setMatrixAt(i, bantu.matrix);
      if (paletTint && warnaInst && typeof m.setColorAt === 'function') {
        m.setColorAt(i, warnaInst.setHex(paletTint[i % paletTint.length]));
      }
    });
    if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false; grup.add(m);
    return m;
  }
  const jauhDariJalan = (x, z, sela) => JALAN.every(([jenis, t]) =>
    t.every((b, i) => i === 0 || jarakRuas(x, z, t[i - 1], b) > JENIS_JALAN[jenis].lebar / 2 + sela));

  // Kebun teh berbaris
  const teh = [[], []];
  for (let z = 150, baris = 0; z <= 236; z += 2, baris++) {
    for (let x = -98; x <= 28; x += 1.5) {
      if (!jauhDariJalan(x, z, 1) || Math.hypot(x + 40, z - 175) < 5) continue;
      teh[baris % 2].push([x, tinggiPeta(x, z) + 0.35, z, 0.85 + acak() * 0.2, acak() * 6]);
    }
  }
  const semak = new THREE.IcosahedronGeometry(0.85, 0);
  sebar(semak, 0x2f7a35, teh[0]); sebar(semak, 0x479442, teh[1]);

  // Hutan pinus/cemara realistis berlapis 5 tingkat + akar banir (hanya 2 Draw Call via InstancedMesh!)
  const batang = [], daun = [];
  const tambahKolisiAlam = (!KOLISI_ALAM_SUDAH && typeof tambahKolisi3D === 'function')
    ? (x, y, z, w, h, d) => tambahKolisi3D(x, y, z, w, h, d, { kategori: 'alam' })
    : () => {};
  if (!KOLISI_ALAM_SUDAH && typeof tambahKolisi3D === 'function') {
    for (const [tx, tz] of TENDA) tambahKolisiAlam(tx, 0, tz, 4.0, 2.9, 4.0);
    tambahKolisiAlam(235, 0, 169, 2.6, 1.4, 2.6); // batu & api unggun
    for (const s of [-1, 1]) tambahKolisiAlam(235 + s * 3.4, 0, 169, 0.9, 0.85, 3.1); // batang duduk
  }
  const pakaiPohonRealistis = typeof buatGeometriBatangCemara === 'function' && typeof buatGeometriDaunCemara === 'function';
  for (let n = 0; n < 900 && batang.length < 420; n++) {
    const x = 120 + (acak() - 0.5) * 120, z = 205 + (acak() - 0.5) * 120;
    if (z < 146 || !jauhDariJalan(x, z, 2.5) || Math.hypot(x - 120, z - 200) < 7 || Math.hypot(x - 235, z - 165) < 28) continue;
    const y = tinggiPeta(x, z), s = 0.82 + acak() * 0.68, sy = s * (0.90 + acak() * 0.24), rot = acak() * 6.28;
    if (pakaiPohonRealistis) {
      batang.push([x, y, z, s, rot, sy]);
      daun.push([x, y, z, s, rot, sy]);
    } else {
      batang.push([x, y + 1 * s, z, s, rot]);
      daun.push([x, y + 4.2 * s, z, s, rot]);
    }
    tambahKolisiAlam(x, y - 0.2, z, 0.75 * s, 5.2 * s, 0.75 * s);
  }
  if (pakaiPohonRealistis) {
    const matPohonVC = () => new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    sebar(buatGeometriBatangCemara(THREE), matPohonVC(), batang);
    sebar(buatGeometriDaunCemara(THREE), matPohonVC(), daun, ATURAN_POHON.cemara.paletVariasi);
  } else {
    sebar(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6), 0x6b4a31, batang);
    sebar(new THREE.ConeGeometry(2.1, 5.4, 7), 0x23593a, daun);
  }

  // Camping ground: tenda realistis, api unggun berlapis (+ particle firespark & asap), & batang kayu duduk (masing-masing dari properti/)
  const daftarApiUnggun = [];
  for (let iT = 0; iT < TENDA.length; iT++) {
    const [x, z, w] = TENDA[iT];
    const yT = tinggiPeta(x, z);
    const hadapApi = Math.atan2(235 - x, 169 - z);
    if (typeof buatProperti === 'function') {
      buatProperti('tenda', THREE, grup, { x, y: yT, z, warna: w, putarY: hadapApi, jarakLOD: 240 });
    } else {
      benda(new THREE.ConeGeometry(2.9, 2.8, 4), bahan(w), x, yT + 1.4, z).rotation.y = Math.PI / 4;
    }
  }
  const yApi = tinggiPeta(235, 169);
  if (typeof buatProperti === 'function') {
    const uApi = buatProperti('apiUnggun', THREE, grup, { x: 235, y: yApi, z: 169, tanpaLOD: true });
    if (uApi && uApi.userData && uApi.userData.apiUnggun) daftarApiUnggun.push(uApi.userData.apiUnggun);
    for (const s of [-1, 1]) {
      const yBt = tinggiPeta(235 + s * 3.4, 169);
      buatProperti('batangDuduk', THREE, grup, { x: 235 + s * 3.4, y: yBt, z: 169 });
    }
  } else {
    for (let n = 0; n < 8; n++) {
      const a = n * Math.PI / 4;
      const batuApi = benda(new THREE.IcosahedronGeometry(0.35, 0), bahan(0x8d8a82), 235 + Math.sin(a) * 1.3, 0.3, 169 + Math.cos(a) * 1.3);
      batuApi.userData.jarakLOD = 140;
    }
    const api = benda(new THREE.ConeGeometry(0.8, 2, 7), new THREE.MeshBasicMaterial({ color: 0xff8a1f }), 235, 1.2, 169);
    api.userData.jarakLOD = 220;
    for (const s of [-1, 1]) {
      const duduk = tabung(0.35, 0.35, 3, 8, 0x6b4a31, 235 + s * 3.4, 0.45, 169);
      duduk.rotation.x = Math.PI / 2;
      duduk.userData.jarakLOD = 180;
    }
  }

  // Tinggi permukaan jaring medan (sama persis dengan segitiga tanah yang digambar)
  function tinggiJaring(x, z) {
    const i = Math.floor((x + 400) / 4), j = Math.floor((z + 400) / 4);
    const x0 = i * 4 - 400, z0 = j * 4 - 400, fx = (x - x0) / 4, fz = (z - z0) / 4;
    const b = tinggiPeta(x0, z0 + 4), d = tinggiPeta(x0 + 4, z0);
    if (fx + fz <= 1) { const a = tinggiPeta(x0, z0); return a + (d - a) * fx + (b - a) * fz; }
    const c2 = tinggiPeta(x0 + 4, z0 + 4);
    return c2 + (b - c2) * (1 - fx) + (d - c2) * (1 - fz);
  }
  // Titik di lereng: m = jarak dari kolam ke arah puncak, sisi = geser ke samping
  const R2 = Math.SQRT1_2;
  const lereng = (m, sisi, angkat) => {
    const x = KOLAM[0] - m * R2 + sisi * R2, z = KOLAM[1] - m * R2 - sisi * R2;
    return [x, Math.max(tinggiJaring(x, z), MUKA_AIR) + angkat, z];
  };
  // Lembaran air terjun realistis ber-UV & bertekstur aliran busa putih transparan yang mengalir turun
  const lebar = m => m < 22 ? 7.4 : Math.max(2.2, 7.4 - (m - 22) * 0.2);
  const titik = [], uvs = [];
  const segM = 0.8, mAwal = 7, mAkhir = 48;
  for (let m = mAwal; m < mAkhir; m += segM) {
    const v0 = (m - mAwal) / (mAkhir - mAwal) * 3.0;
    const v1 = (m + segM - mAwal) / (mAkhir - mAwal) * 3.0;
    for (let k = 0; k < 8; k++) {
      const u0 = k / 8, u1 = (k + 1) / 8;
      const a = u0 - 0.5, b = u1 - 0.5;
      const p1 = lereng(m, a * lebar(m), 0.52), p2 = lereng(m, b * lebar(m), 0.52);
      const p3 = lereng(m + segM, a * lebar(m + segM), 0.52), p4 = lereng(m + segM, b * lebar(m + segM), 0.52);
      titik.push(...p1, ...p2, ...p3, ...p3, ...p2, ...p4);
      uvs.push(u0, v0, u1, v0, u0, v1, u0, v1, u1, v0, u1, v1);
    }
  }
  const lembar = new THREE.BufferGeometry();
  lembar.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3));
  lembar.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  lembar.computeVertexNormals();

  let texAirTerjun = null;
  if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function') {
    const cvAT = document.createElement('canvas');
    cvAT.width = 128; cvAT.height = 256;
    const gat = cvAT.getContext('2d');
    if (gat && typeof gat.createLinearGradient === 'function' && typeof gat.clearRect === 'function') {
      gat.clearRect(0, 0, 128, 256);
      // Dasar biru-toska jernih memudar lembut di tepi kiri/kanan (feathered edges!)
      const gr = gat.createLinearGradient(0, 0, 128, 0);
      gr.addColorStop(0.0, 'rgba(135, 206, 238, 0.0)');
      gr.addColorStop(0.14, 'rgba(92, 182, 224, 0.72)');
      gr.addColorStop(0.50, 'rgba(116, 200, 236, 0.88)');
      gr.addColorStop(0.86, 'rgba(92, 182, 224, 0.72)');
      gr.addColorStop(1.0, 'rgba(135, 206, 238, 0.0)');
      gat.fillStyle = gr;
      gat.fillRect(0, 0, 128, 256);
      // Goresan vertikal aliran air putih & busa bervariasi panjang (tileable V)
      for (let s = 0; s < 58; s++) {
        const sx = 12 + acak() * 104;
        const sy = acak() * 256;
        const sw = 1.6 + acak() * 5.2;
        const sh = 26 + acak() * 78;
        const edgeFade = 1 - Math.pow((sx - 64) / 56, 2);
        const alpha = (0.28 + acak() * 0.56) * Math.max(0.15, edgeFade);
        gat.fillStyle = `rgba(242, 250, 255, ${alpha.toFixed(2)})`;
        gat.fillRect(sx, sy, sw, sh);
        if (sy + sh > 256) gat.fillRect(sx, sy - 256, sw, sh);
      }
      texAirTerjun = new THREE.CanvasTexture(cvAT);
      texAirTerjun.wrapS = THREE.ClampToEdgeWrapping;
      texAirTerjun.wrapT = THREE.RepeatWrapping;
      texAirTerjun.needsUpdate = true;
    }
  }
  const matAirTerjun = new THREE.MeshBasicMaterial({
    map: texAirTerjun || null,
    color: texAirTerjun ? 0xffffff : 0x6ec3e8,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const meshAirTerjun = benda(lembar, matAirTerjun, 0, 0, 0);
  meshAirTerjun.userData = { abaikanPBR: true, adalahPermukaanAir: true };

  // Mata Air Pegunungan (Grotto batu granit berlumut + kolam mata air jernih + busa luapan!)
  // Menghilangkan tepi kotak tajam di awal kemunculan air terjun di lereng gunung.
  const pusatMataAir = lereng(49.2, 0, 0.25);
  const grupMataAir = new THREE.Group();
  grupMataAir.position.set(pusatMataAir[0], pusatMataAir[1], pusatMataAir[2]);
  if (grupMataAir.rotation) grupMataAir.rotation.y = Math.atan2(R2, R2); // menghadap arah jatuh air ke lembah
  const matBatuBasah = bahan(0x474540);
  const matBatuLumut = bahan(0x4d5c3b);
  const matKolamMata = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
  const matBuihMata = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide });
  // Kolam mata air bulat jernih yang meluap langsung ke lembaran air terjun
  const kolamAtas = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.05, 0.45, 16), matKolamMata);
  kolamAtas.position.set(0, 0.22, 0.85);
  kolamAtas.userData = { abaikanPBR: true, adalahPermukaanAir: true };
  grupMataAir.add(kolamAtas);
  // Lapisan buih putih lembut di mulut luapan air
  const buihLuap = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.25, 0.14, 14), matBuihMata);
  buihLuap.position.set(0, 0.46, 2.35);
  buihLuap.userData = { abaikanPBR: true, adalahBuihAir: true };
  grupMataAir.add(buihLuap);
  // Formasi gua / lengkung tebing batu granit di belakang & kedua sisi mata air
  const batuGua = [
    [0, 1.55, -2.15, 2.9, 2.2, 2.1, matBatuBasah],
    [-2.55, 1.30, -0.85, 1.9, 1.8, 1.8, matBatuBasah],
    [2.55, 1.30, -0.85, 1.9, 1.8, 1.8, matBatuBasah],
    [-1.45, 2.65, -1.65, 1.85, 1.25, 1.65, matBatuBasah],
    [1.45, 2.65, -1.65, 1.85, 1.25, 1.65, matBatuBasah],
    [0, 3.15, -1.75, 2.2, 1.15, 1.6, matBatuLumut], // atap gua batu berlumut!
    [-2.75, 0.55, 1.25, 1.45, 0.95, 1.45, matBatuLumut],
    [2.75, 0.55, 1.25, 1.45, 0.95, 1.45, matBatuLumut],
    [-2.05, 0.35, 2.55, 1.15, 0.72, 1.15, matBatuBasah],
    [2.05, 0.35, 2.55, 1.15, 0.72, 1.15, matBatuBasah]
  ];
  const geoBatuGua = new THREE.IcosahedronGeometry(1.0, 1);
  for (const [bx, by, bz, sx, sy, sz, mat] of batuGua) {
    const b = new THREE.Mesh(geoBatuGua, mat);
    b.position.set(bx, by, bz);
    if (b.scale) b.scale.set(sx, sy, sz);
    if (b.rotation) b.rotation.set(bx * 0.4, bz * 0.6, bx * 0.2);
    grupMataAir.add(b);
  }
  grup.add(grupMataAir);

  // Batu basalt lebih halus (detail 1) menancap kokoh di kedua sisi aliran dan buih di dasar
  const batu = bahan(0x69645c);
  const daftarBatu = [];
  for (let n = 0; n < 44; n++) {
    const sisi = (n % 2 ? 1 : -1) * (3.9 + acak() * 2.1), s2 = 0.7 + acak() * 1.35;
    const p = lereng(9 + acak() * 28, sisi, -s2 * 0.45);
    daftarBatu.push([p[0], p[1], p[2], s2, acak() * 6.28, s2 * (0.70 + acak() * 0.30)]);
    tambahKolisiAlam(p[0], p[1] - s2 * 0.5, p[2], s2 * 1.6, s2 * 1.8, s2 * 1.6);
  }
  if (daftarBatu.length) sebar(new THREE.IcosahedronGeometry(1.0, 1), batu, daftarBatu);
  KOLISI_ALAM_SUDAH = true;
  let kaki = 7;                                                      // titik air jatuh menyentuh kolam
  while (kaki < 30 && tinggiJaring(KOLAM[0] - kaki * R2, KOLAM[1] - kaki * R2) < MUKA_AIR) kaki += 0.5;
  // Buih lembut organik (CanvasTexture oval berbulu halus + depthWrite: false, BEBAS kotak putih!)
  let texBuih = null;
  if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function') {
    const cvB = document.createElement('canvas');
    cvB.width = 64; cvB.height = 64;
    const gb = cvB.getContext('2d');
    if (gb && typeof gb.clearRect === 'function' && typeof gb.createRadialGradient === 'function') {
      gb.clearRect(0, 0, 64, 64);
      const rg = gb.createRadialGradient(32, 32, 2, 32, 32, 30);
      rg.addColorStop(0.0, 'rgba(248, 252, 255, 0.85)');
      rg.addColorStop(0.38, 'rgba(225, 245, 255, 0.48)');
      rg.addColorStop(0.75, 'rgba(200, 236, 255, 0.14)');
      rg.addColorStop(1.0, 'rgba(200, 236, 255, 0.0)');
      gb.fillStyle = rg;
      gb.beginPath();
      gb.ellipse(32, 32, 20, 30, 0, 0, Math.PI * 2);
      gb.fill();
      // Urat buih halus memanjang
      gb.fillStyle = 'rgba(255,255,255,0.45)';
      gb.beginPath(); gb.ellipse(26, 26, 7, 15, 0.2, 0, Math.PI * 2); gb.fill();
      gb.beginPath(); gb.ellipse(38, 36, 6, 13, -0.18, 0, Math.PI * 2); gb.fill();
      texBuih = new THREE.CanvasTexture(cvB);
      texBuih.needsUpdate = true;
    }
  }
  const matBuihLembut = new THREE.MeshBasicMaterial({
    map: texBuih || null,
    color: 0xeef8ff,
    transparent: true,
    opacity: texBuih ? 0.62 : 0.36,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const daftarBuihDasar = [];
  for (let n = 0; n < 16; n++) {
    const p = lereng(kaki - acak() * 2, (acak() - 0.5) * 7, 0.28);
    const sb = 0.85 + acak() * 0.95;
    daftarBuihDasar.push([p[0], p[1], p[2], sb * 1.4, acak() * 6.28, sb * 0.42]);
  }
  if (daftarBuihDasar.length) sebar(new THREE.IcosahedronGeometry(1.0, 1), matBuihLembut, daftarBuihDasar);

  // Garis arus & buih air organik mengalir (PlaneGeometry rata bertekstur alpha oval halus, BUKAN BoxGeometry kotak!)
  const garis = [];
  const tambahGaris = (jalur, laju, jumlah, sebaran, ukuran) => {
    const panjang = [0];
    for (let i = 1; i < jalur.length; i++) {
      panjang.push(panjang[i - 1] + Math.hypot(...jalur[i].map((v, k) => v - jalur[i - 1][k])));
    }
    for (let n = 0; n < jumlah; n++) {
      garis.push({
        jalur, panjang, laju, geser: acak() * panjang[panjang.length - 1],
        dx: (acak() - 0.5) * sebaran, dz: (acak() - 0.5) * sebaran,
        sx: ukuran[0] * (0.75 + acak() * 0.55), sy: ukuran[1], sz: ukuran[2] * (0.85 + acak() * 0.75)
      });
    }
  };
  const jatuh = [];
  for (let m = 40; m >= kaki; m -= 1) jatuh.push(lereng(m, 0, 0.85));
  tambahGaris(jatuh, 14, 30, 4, [0.95, 1.0, 2.2]);
  for (const t of ALIRAN) tambahGaris(t.map(([x, z]) => [x, MUKA_AIR + 0.08, z]), 6, 40, 4.8, [1.15, 1.0, 2.4]);
  const geoBuihAlir = new THREE.PlaneGeometry(1, 1);
  if (typeof geoBuihAlir.rotateX === 'function') geoBuihAlir.rotateX(-Math.PI / 2);
  const meshGarisAir = new THREE.InstancedMesh(geoBuihAlir, matBuihLembut, Math.max(1, garis.length));
  meshGarisAir.frustumCulled = false;
  meshGarisAir.userData = { abaikanPBR: true, adalahBuihAir: true };
  grup.add(meshGarisAir);

  let waktu = 0;
  let _akumGaris = 99;
  function perbarui(dt, opsi = {}) {
    waktu += dt;
    _akumGaris += dt;
    const hujanAktif = !!(opsi && opsi.hujan);
    if (texAirTerjun && texAirTerjun.offset) {
      texAirTerjun.offset.y = (waktu * 1.45) % 1;
    }
    if (_akumGaris >= 0.033) {
      _akumGaris = 0;
      for (let idxG = 0; idxG < garis.length; idxG++) {
        const g = garis[idxG];
        const total = g.panjang[g.panjang.length - 1], d = (g.geser + waktu * g.laju) % total;
        let i = 1;
        while (i < g.jalur.length - 1 && g.panjang[i] < d) i++;
        const a = g.jalur[i - 1], b = g.jalur[i], k = (d - g.panjang[i - 1]) / (g.panjang[i] - g.panjang[i - 1] || 1);
        const dirX = b[0] - a[0], dirY = b[1] - a[1], dirZ = b[2] - a[2];
        const yaw = Math.atan2(dirX, dirZ);
        const miring = Math.abs(dirY) > 0.25 ? -0.95 : 0;
        const goyang = Math.sin(waktu * 2.2 + g.geser) * 0.22;
        bantu.position.set(a[0] + dirX * k + g.dx + goyang, a[1] + dirY * k, a[2] + dirZ * k + g.dz);
        bantu.scale.set(g.sx, 1, g.sz);
        bantu.rotation.set(miring, yaw, 0);
        bantu.updateMatrix();
        meshGarisAir.setMatrixAt(idxG, bantu.matrix);
      }
      if (meshGarisAir.instanceMatrix) meshGarisAir.instanceMatrix.needsUpdate = true;
    }
    for (let ia = 0; ia < daftarApiUnggun.length; ia++) {
      daftarApiUnggun[ia].perbarui(dt, { hujan: hujanAktif });
    }
  }
  return { perbarui, daftarApiUnggun };
}
