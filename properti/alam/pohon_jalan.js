// Properti alam jalan: Pohon peneduh pinggir jalan realistis
// - Bak pohon beton & tanah gembur di pinggir trotoar
// - Batang meruncing berakar banir + 5 dahan utama & ranting bercabang alami
// - Tajuk daun rimbun berlapis dari kartu rumpun daun alpha-cutout (BUKAN bola bulat!)
// - Otomatis ikut berubah warna keemasan saat Musim Gugur melalui `userData.matDaunPohon`!
const _cacheTexRumpunDaun = new WeakMap();

function _ambilTexRumpunDaun(THREE) {
  if (_cacheTexRumpunDaun.has(THREE)) return _cacheTexRumpunDaun.get(THREE);
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const c = document.createElement('canvas'); c.width = 192; c.height = 192;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.clearRect !== 'function') return null;
  ctx.clearRect(0, 0, 192, 192);
  let seed = 42071;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Ranting kecil di bagian tengah rumpun
  ctx.strokeStyle = '#5c4028';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(96, 178); ctx.quadraticCurveTo(92, 118, 96, 62); ctx.stroke();
  // 42 helai daun oval runcing berlapis rimbun (pangkal lebih gelap AO -> pucuk lebih cerah!)
  const hijau = ['#1f4d1e', '#2a6624', '#377e2a', '#489831', '#5db03a', '#74c244'];
  for (let i = 0; i < 42; i++) {
    const rad = 14 + rand() * 68;
    const ang = rand() * Math.PI * 2;
    const lx = 96 + Math.cos(ang) * rad * 0.96;
    const ly = 96 + Math.sin(ang) * rad * 0.86;
    const rot = Math.atan2(ly - 110, lx - 96) + (rand() - 0.5) * 0.6;
    const lw = 14 + rand() * 14;
    const lh = 9 + rand() * 9;
    const idx = Math.min(hijau.length - 1, Math.floor((1 - ly / 192) * 3.5 + rand() * 3.0));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = hijau[idx];
    ctx.beginPath();
    ctx.moveTo(-lw, 0);
    ctx.quadraticCurveTo(0, -lh, lw, 0);
    ctx.quadraticCurveTo(0, lh, -lw, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  _cacheTexRumpunDaun.set(THREE, tex);
  return tex;
}

tambahProperti('pohonJalan', (g, opsi, { THREE, kotak, tabung }) => {
  const s = opsi.skalaTinggi || 1.0;
  const kayu = 0x543824;
  const kayuMuda = 0x6b4a31;

  // 1. Pembatas bak pohon & tanah gembur di pinggir trotoar
  kotak(g, 1.24, 0.16, 1.24, 0x64748b, 0, 0.08, 0);
  kotak(g, 1.02, 0.06, 1.02, 0x4b3621, 0, 0.15, 0);

  // 2. Akar banir & batang utama meruncing alami
  for (let a = 0; a < 4; a++) {
    const ang = (a / 4) * Math.PI * 2 + 0.3;
    const akar = tabung(g, 0.06, 0.14, 0.65 * s, 6, kayu, Math.cos(ang) * 0.22 * s, 0.32 * s, Math.sin(ang) * 0.22 * s);
    if (akar && akar.rotation) {
      akar.rotation.z = Math.cos(ang) * 0.58;
      akar.rotation.x = -Math.sin(ang) * 0.58;
    }
  }
  const tBatang = 2.65 * s;
  tabung(g, 0.14 * s, 0.25 * s, tBatang, 9, kayu, 0, 0.14 + tBatang * 0.5, 0);

  // 3. 5 Dahan utama menyebar + ranting sekunder (menopang tajuk daun rimbun!)
  const dahan = [
    { rx: 0.42, rz: 0.58, len: 1.55 * s, tx: -0.52 * s, ty: 3.10 * s, tz: 0.42 * s },
    { rx: -0.38, rz: -0.56, len: 1.48 * s, tx: 0.50 * s, ty: 3.05 * s, tz: -0.38 * s },
    { rx: -0.55, rz: 0.28, len: 1.38 * s, tx: -0.26 * s, ty: 3.22 * s, tz: -0.52 * s },
    { rx: 0.52, rz: -0.26, len: 1.42 * s, tx: 0.28 * s, ty: 3.18 * s, tz: 0.50 * s },
    { rx: 0.08, rz: -0.10, len: 1.35 * s, tx: 0.06 * s, ty: 3.65 * s, tz: -0.05 * s }
  ];
  dahan.forEach((d, idx) => {
    const m = tabung(g, 0.055 * s, 0.105 * s, d.len, 7, idx % 2 === 0 ? kayu : kayuMuda, d.tx * 0.52, 2.38 * s + d.len * 0.24, d.tz * 0.52);
    if (m && m.rotation) { m.rotation.x = d.rx; m.rotation.z = d.rz; }
    // Ranting kecil bercabang keluar
    const r = tabung(g, 0.03 * s, 0.055 * s, 0.72 * s, 6, kayuMuda, d.tx * 0.92, d.ty - 0.12 * s, d.tz * 0.92);
    if (r && r.rotation) { r.rotation.x = d.rx * 1.35; r.rotation.z = d.rz * 1.35; }
  });

  // 4. Tajuk Daun Rimbun Berlapis (24 kartu silang alpha-cutout di ujung tiap dahan — BUKAN bola bulat!)
  const texDaun = _ambilTexRumpunDaun(THREE);
  const matDaun = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    map: texDaun || null,
    alphaTest: texDaun ? 0.36 : 0.0,
    side: THREE.DoubleSide
  });
  matDaun.userData = { abaikanPBR: true, adalahDaunPohon: true };
  g.userData.matDaunPohon = matDaun;

  const geoKartu = new THREE.PlaneGeometry(1.55 * s, 1.45 * s);
  const pusatTajuk = [
    [0, 3.85 * s, 0, 1.18],
    [0.12 * s, 4.35 * s, -0.08 * s, 0.95],
    [-0.95 * s, 3.25 * s, 0.65 * s, 1.05],
    [0.98 * s, 3.22 * s, -0.58 * s, 1.05],
    [-0.58 * s, 3.45 * s, -0.92 * s, 1.00],
    [0.58 * s, 3.40 * s, 0.92 * s, 1.00],
    [-0.92 * s, 3.65 * s, -0.18 * s, 0.92],
    [0.92 * s, 3.68 * s, 0.24 * s, 0.92]
  ];
  // 3 bidang menyilang tiap rumpun daun agar tampak penuh & rimbun dari segala sudut 360°!
  pusatTajuk.forEach(([px, py, pz, sk], i) => {
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(geoKartu, matDaun);
      m.position.set(px + (k - 1) * 0.14 * s, py + (k === 1 ? 0.12 * s : -0.06 * s), pz + (k % 2 ? 0.10 : -0.10) * s);
      if (m.rotation) m.rotation.set((k - 1) * 0.36 + (i % 2 ? 0.12 : -0.12), (k * Math.PI) / 3 + i * 0.45, (i % 3 - 1) * 0.18);
      if (m.scale) m.scale.set(sk, sk, sk);
      m.castShadow = true;
      m.userData = { abaikanPBR: true, adalahDaunPohon: true };
      g.add(m);
    }
  });
}, { tipe: 'alam' });
