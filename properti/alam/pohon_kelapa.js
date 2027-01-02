// Properti Alam Pohon Kelapa Pantai Tropis ('pohonKelapa', tinggi ~7.2m)
// Batang melengkung beruas-ruas alami, tandan kelapa hijau, & 12 pelepah menyirip
// alpha-cutout kontinu berporos tepat di mahkota (0% segmen melayang/terputus!).
let _cacheTexDaunKelapa = null;
const _cacheMatPelepahKelapa = new Map();

function _ambilTexPelepahKelapa(THREE) {
  if (_cacheTexDaunKelapa) return _cacheTexDaunKelapa;
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  if (!ctx || typeof ctx.clearRect !== 'function' || typeof ctx.createLinearGradient !== 'function' || typeof ctx.quadraticCurveTo !== 'function') {
    return null;
  }
  ctx.clearRect(0, 0, 256, 128);

  // Tulang tengah pelepah (rachis) dari pangkal x=0 sampai ujung x=254
  ctx.fillStyle = '#5c7c28';
  ctx.beginPath();
  ctx.moveTo(0, 61);
  ctx.lineTo(254, 63);
  ctx.lineTo(254, 65);
  ctx.lineTo(0, 67);
  ctx.closePath();
  ctx.fill();

  // 19 pasang helai daun kelapa menyirip rimbun, runcing & melengkung lembut ke arah ujung
  const jmlPasang = 19;
  for (let i = 0; i < jmlPasang; i++) {
    const u = i / (jmlPasang - 1);
    const bx = 8 + u * 238;
    const lebarProfil = Math.sin(Math.pow(u, 0.68) * Math.PI * 0.96);
    const pjg = 22 + lebarProfil * 42;
    const condong = 12 + u * 26;
    const lebarHelai = 9.2 - u * 3.0;

    for (const s of [-1, 1]) {
      const gr = ctx.createLinearGradient(bx, 64, bx + condong, 64 + s * pjg);
      gr.addColorStop(0.0, '#367e2c');
      gr.addColorStop(0.5, '#52ab3c');
      gr.addColorStop(1.0, '#85d457');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(bx - lebarHelai * 0.45, 64 + s * 1.2);
      ctx.quadraticCurveTo(bx + condong * 0.52, 64 + s * (pjg * 0.68), bx + condong, 64 + s * pjg);
      ctx.quadraticCurveTo(bx + condong * 0.25 + lebarHelai * 0.62, 64 + s * (pjg * 0.52), bx + lebarHelai * 0.68, 64 + s * 1.2);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true; // biarkan LinearEncoding default r128 agar tidak double-gamma hitam!
  _cacheTexDaunKelapa = tex;
  return tex;
}

tambahProperti('pohonKelapa', (g, opsi, { THREE, kotak, tabung, bola }) => {
  const skala = opsi.skala || 1.0;
  const batang = 0x8c6239;
  const batangGelap = 0x6b4724;
  const kelapa = 0x5c8a1f;

  // Pangkal akar sedikit melebar & 7 ruas batang melengkung anggun menyambung rapat
  tabung(g, 0.28 * skala, 0.40 * skala, 0.52 * skala, 7, batangGelap, 0, 0.24 * skala, 0);
  let cx = 0, cy = 0.30 * skala, cz = 0;
  const segTinggi = 0.88 * skala;
  for (let i = 0; i < 7; i++) {
    const miring = 0.04 + i * 0.042;
    const rBawah = (0.27 - i * 0.020) * skala;
    const rAtas = (0.24 - i * 0.019) * skala;
    const midY = cy + segTinggi * 0.5 * Math.cos(miring);
    const midZ = cz + segTinggi * 0.5 * Math.sin(miring);
    const seg = tabung(g, rAtas, rBawah, segTinggi * 1.16, 7, i % 2 === 0 ? batang : batangGelap, cx, midY, midZ);
    seg.rotation.x = miring;
    cy += segTinggi * Math.cos(miring);
    cz += segTinggi * Math.sin(miring);
  }

  // Mahkota pelepah & tandan 5 buah kelapa hijau
  for (let k = 0; k < 5; k++) {
    const ang = k * (Math.PI * 0.4) + 0.35;
    bola(g, 0.17 * skala, 7, 6, kelapa, cx + Math.cos(ang) * 0.24 * skala, cy - 0.18 * skala, cz + Math.sin(ang) * 0.24 * skala);
  }
  bola(g, 0.20 * skala, 7, 6, 0x3b6e22, cx, cy + 0.04 * skala, cz);

  // Bangun geometri 1 pelepah melengkung kontinu (sepanjang sumbu +Z, melengkung turun di ujung!)
  const texDaun = THREE ? _ambilTexPelepahKelapa(THREE) : null;
  let geoPelepah = null;
  if (THREE && typeof THREE.PlaneGeometry === 'function') {
    const pjg = 3.25 * skala;
    const lbr = 1.48 * skala;
    geoPelepah = new THREE.PlaneGeometry(lbr, pjg, 2, 7);
    if (geoPelepah.attributes && geoPelepah.attributes.position && typeof geoPelepah.attributes.position.getX === 'function' && typeof geoPelepah.attributes.position.setZ === 'function') {
      const pos = geoPelepah.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);              // -lbr/2 .. +lbr/2
        const vRaw = Math.max(0, Math.min(1, pos.getY(i) / pjg + 0.5)); // clamp 0..1 cegah Math.pow(negatif)=NaN!
        // Putar bidang agar membentang di sumbu +Z dan melengkung parabolik anggun ke bawah!
        const z = vRaw * pjg;
        const lekukV = Math.sin(vRaw * Math.PI * 0.85) * 0.56 * skala - Math.pow(vRaw, 1.95) * 1.48 * skala;
        // Sedikit lipatan V-shape di kedua sisi tulang tengah agar tampak 3D dari bawah!
        const lipat = -Math.abs(lx) * 0.26;
        pos.setY(i, lekukV + lipat);
        pos.setZ(i, z);
        pos.setX(i, lx);
      }
      pos.needsUpdate = true;
      if (typeof geoPelepah.computeVertexNormals === 'function') geoPelepah.computeVertexNormals();
      // Pastikan UV sejajar tekstur (x = panjang pelepah 0..1, y = lebar menyirip 0..1)
      if (geoPelepah.attributes.uv) {
        const uv = geoPelepah.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          const ou = uv.getX(i), ov = uv.getY(i);
          uv.setXY(i, ov, ou);
        }
        uv.needsUpdate = true;
      }
    }
  }

  // 12 pelepah kelapa dalam 3 tingkat (pucuk atas, tengah rimbun, bawah menjuntai) — SEMUA menyatu di mahkota!
  // Tekstur pelepah sudah hijau bergradasi: color material hanya tint
  // nyaris putih per tingkat. Warna hijau penuh dulu mengalikan tekstur
  // hijau (tint ganda) sehingga pelepah terlalu gelap.
  const konfigTingkat = [
    { jumlah: 4, angOffset: 0.20, pitch: -0.46, skPjg: 0.80, warna: 0x86e06a, tint: 0xf2ffe8 },
    { jumlah: 5, angOffset: 0.00, pitch: -0.08, skPjg: 1.02, warna: 0x5cc44c, tint: 0xffffff },
    { jumlah: 3, angOffset: 0.52, pitch: 0.24,  skPjg: 0.96, warna: 0x459f3a, tint: 0xdcead2 }
  ];

  for (const tk of konfigTingkat) {
    for (let i = 0; i < tk.jumlah; i++) {
      const ang = (i / tk.jumlah) * Math.PI * 2 + tk.angOffset;
      if (THREE && geoPelepah && typeof THREE.Mesh === 'function') {
        // 3 material bersama per tingkat (dulu 12 material baru/pohon).
        const kunciMat = texDaun ? `tex:${tk.tint}` : `polos:${tk.warna}`;
        let mat = _cacheMatPelepahKelapa.get(kunciMat);
        if (!mat) {
          mat = new THREE.MeshLambertMaterial({
            color: texDaun ? tk.tint : tk.warna,
            map: texDaun || null,
            alphaTest: texDaun ? 0.34 : 0,
            side: THREE.DoubleSide
          });
          _cacheMatPelepahKelapa.set(kunciMat, mat);
        }
        const grp = new THREE.Group();
        grp.position.set(cx, cy + 0.08 * skala, cz);
        grp.rotation.y = ang;
        grp.rotation.x = tk.pitch;
        const m = new THREE.Mesh(geoPelepah, mat);
        if (m.scale) m.scale.set(tk.skPjg, tk.skPjg, tk.skPjg);
        grp.add(m);
        g.add(grp);
      } else {
        // Fallback aman di lingkungan mock Node tanpa PlaneGeometry penuh
        const sinA = Math.sin(ang), cosA = Math.cos(ang);
        const bilah = kotak(g, 0.55 * skala, 0.05 * skala, 2.4 * skala * tk.skPjg, tk.warna,
          cx + sinA * 1.1 * skala, cy, cz + cosA * 1.1 * skala);
        bilah.rotation.y = ang;
        bilah.rotation.x = 0.28 + tk.pitch;
      }
    }
  }
}, { tipe: 'alam' });
