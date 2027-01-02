// ===========================================================================
// KEBUN TEH PROCEDURAL (dunia/kebun_teh.js) — kebun teh Peta besar
// (dunia/alam.js, baris mengikuti kontur lereng) + boardwalk kayu wisata
// terangkat melintasi hedge. Adegan khusus lama sudah dihapus (redundan).
// - Semak teh SUNGGUHAN per tanaman (3 varian): akar permukaan + root flare
//   terkubur di gundukan mulsa, batang utama berkayu, 7 cabang primer +
//   sekunder, mahkota daun solid 7 klaster tumpang tindih rata atas hasil
//   pangkas. Mahkota antar semak bersentuhan membentuk hedge kontinu.
// - Daun terbaca: tekstur canvas daun BESAR kontras tinggi (daun ±0,2 m,
//   terbaca dari kamera 12-16 m) + vertex color hanya gradasi terang
//   (bawah gelap = bayangan kontak, atas terang + pucuk muda). Vertex
//   color TIDAK lagi berwarna hijau gelap: map x vertexColors x instance
//   color saling mengalikan, jadi vertex color harus mendekati putih agar
//   tekstur tidak tertutup/hilang.
// - Tanah terbaca: hamparan mulsa cokelat menutup sela baris, guludan
//   cokelat gelap di bawah baris, bayangan kontak, jalan setapak petak
//   tanah terang + jalan cabang antar petak, parit drainase (peta besar).
// - Semua instanced/merged: <= 7 draw call untuk seluruh kebun.
// ===========================================================================

const ATURAN_KEBUN_TEH = {
  wilayah: { xMin: -100, xMaks: 30, zMin: 148, zMaks: 238 },
  bedaKontur: 0.62,          // beda ketinggian antar baris kontur (m)
  jarakTanam: 1.65,          // jarak antar semak sepanjang baris (m)
  jarakBarisMaks: 2.15,      // baris pengisi paralel bila kontur terlalu renggang
  barisJalanSetiap: 4,       // tiap N baris kontur jadi jalan setapak petak
  varian: 3,
  paletTint: [0xffffff, 0xf4fbe9, 0xe4f2cf, 0xfff3d9, 0xd8edc4, 0xcfe6b2, 0xf8fdf0, 0xeaf6dc]
};

// Noise deterministik multi-oktaf (tanpa tabel permutasi, cukup untuk daun)
function _noiseTeh(x, y, z, benih) {
  const s = benih * 17.31;
  return (
    Math.sin(x * 3.1 + s) * Math.cos(z * 2.7 - s * 0.7) * 0.55 +
    Math.sin((x + y) * 6.3 - s * 1.3) * Math.cos((z - y) * 5.1 + s) * 0.30 +
    Math.sin(x * 12.7 + z * 9.3 + s * 2.1) * 0.15
  );
}

function _campurWarnaTeh(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}
const _rgbTeh = hex => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
// Vertex color diperlakukan THREE sebagai linear: warna sRGB mentah akan
// ter-render jauh lebih terang/pucat. Konversi ke linear agar tanah cokelat
// benar-benar cokelat, bukan strip pucat.
const _rgbLinearTeh = hex => _rgbTeh(hex).map(v => Math.pow(v, 2.2));

// ===========================================================================
// STRUKTUR SEMAK TEH SUNGGUHAN (bukan cangkang/plate bertekstur):
// akar permukaan + root flare terkubur -> batang utama berkayu pendek ->
// 6-8 cabang primer menyebar -> cabang sekunder -> mahkota daun SOLID dari
// beberapa klaster bola terdisplace noise yang tumpang tindih (atas rata
// hasil pangkas). Semua digabung satu geometri per varian; tekstur atlas
// separuh daun (u 0-0,5) separuh kulit kayu (u 0,5-1) agar satu material.
// Origin lokal = permukaan tanah di pangkal batang; akar/batang bawah
// menembus ke y negatif (terkubur), mahkota y 0,32-0,97, lebar x +-0,82.
// ===========================================================================
function _acakBenihTeh(benih) {
  let s = (benih * 2654435761) >>> 0 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Tabung tapered melengkung (batang/cabang/akar) mengikuti kurva kuadratik.
function _tambahTabungTeh(pos, col, uv, idx, p0, p1, p2, r0, r1, radial, rona, segmen) {
  const SEGMEN = segmen || 3;
  const awal = pos.length / 3;
  for (let i = 0; i <= SEGMEN; i++) {
    const t = i / SEGMEN;
    const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    const cx = a * p0[0] + b * p1[0] + c * p2[0];
    const cy = a * p0[1] + b * p1[1] + c * p2[1];
    const cz = a * p0[2] + b * p1[2] + c * p2[2];
    let tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    let ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    let tz = 2 * (1 - t) * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
    const tm = Math.hypot(tx, ty, tz) || 1;
    tx /= tm; ty /= tm; tz /= tm;
    const ref = Math.abs(ty) > 0.85 ? [1, 0, 0] : [0, 1, 0];
    let nx = ref[1] * tz - ref[2] * ty;
    let ny = ref[2] * tx - ref[0] * tz;
    let nz = ref[0] * ty - ref[1] * tx;
    const nm = Math.hypot(nx, ny, nz) || 1;
    nx /= nm; ny /= nm; nz /= nm;
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
    const r = r0 + (r1 - r0) * t;
    for (let k = 0; k <= radial; k++) {
      const sudut = k / radial * Math.PI * 2;
      const ca = Math.cos(sudut), sa = Math.sin(sudut);
      // Alur kulit kayu: radius beriak mengikuti sudut
      const riak = 1 + 0.10 * Math.sin(sudut * 5 + rona * 7);
      pos.push(
        cx + (nx * ca + bx * sa) * r * riak,
        cy + (ny * ca + by * sa) * r * riak,
        cz + (nz * ca + bz * sa) * r * riak);
      const terang = (0.88 + 0.24 * Math.max(0, ca * 0.4 + sa * 0.6 + 0.4)) *
        (0.88 + 0.12 * Math.sin(sudut * 5 + rona * 7));
      col.push(terang, terang * 0.97, terang * 0.92);
      uv.push(0.5 + (k / radial) * 0.5, t * 1.4 + rona);
    }
  }
  for (let i = 0; i < SEGMEN; i++) {
    for (let k = 0; k < radial; k++) {
      const a = awal + i * (radial + 1) + k, b = a + 1;
      const c = a + radial + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // Tutup ujung tabung (kipas) agar tidak bolong bila terlihat
  const pusat = pos.length / 3;
  pos.push(p2[0], p2[1], p2[2]);
  col.push(0.8, 0.78, 0.74);
  uv.push(0.75, 1.4 + rona);
  const ringAkhir = awal + SEGMEN * (radial + 1);
  for (let k = 0; k < radial; k++) idx.push(pusat, ringAkhir + k + 1, ringAkhir + k);
}

// Klaster daun solid: bola terdisplace noise, atas diratakan lembut
// (pangkasan), gradasi warna bawah teduh -> atas terang + pucuk.
function _tambahKlasterDaunTeh(pos, col, uv, idx, pusat, jari, benih) {
  const LON = 8, LAT = 5;
  const awal = pos.length / 3;
  const bawah = [0.56, 0.67, 0.55], tengah = [0.78, 0.88, 0.75],
        atas = [0.90, 0.97, 0.88], pucuk = [0.99, 1.0, 0.85];
  for (let j = 0; j <= LAT; j++) {
    const phi = j / LAT * Math.PI;           // 0 kutub atas .. PI kutub bawah
    for (let i = 0; i <= LON; i++) {
      const theta = i / LON * Math.PI * 2;
      const dx = Math.sin(phi) * Math.cos(theta);
      const dy = Math.cos(phi);
      const dz = Math.sin(phi) * Math.sin(theta);
      const n = _noiseTeh(dx * 1.8 + pusat[0] * 2, dy * 1.8, dz * 1.8 + pusat[2] * 2, benih);
      const r = 1 + n * 0.085;
      let x = pusat[0] + dx * jari[0] * r;
      let y = pusat[1] + dy * jari[1] * r;
      let z = pusat[2] + dz * jari[2] * r;
      if (y > 0.98) y = 0.98 + (y - 0.98) * 0.38;   // meja pangkas rata lembut
      pos.push(x, y, z);
      const tY = Math.min(1, Math.max(0, (y - 0.42) / 0.58));
      let c = tY < 0.5
        ? _campurWarnaTeh(bawah, tengah, tY / 0.5)
        : _campurWarnaTeh(tengah, atas, (tY - 0.5) / 0.5);
      if (y > 0.88 && n > 0.30) c = _campurWarnaTeh(c, pucuk, 0.55);
      const redup = 0.90 + 0.10 * (n * 0.5 + 0.5);
      col.push(c[0] * redup, c[1] * redup, c[2] * redup);
      uv.push((i / LON) * 0.5, (j / LAT) * 1.25);
    }
  }
  for (let j = 0; j < LAT; j++) {
    for (let i = 0; i < LON; i++) {
      const a = awal + j * (LON + 1) + i, b = a + 1;
      const c = a + LON + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
}

function buatGeometriSemakTeh(THREE, benih) {
  const acak = _acakBenihTeh(benih + 11);
  const pos = [], col = [], uv = [], idx = [];
  const miringX = (acak() - 0.5) * 0.10, miringZ = (acak() - 0.5) * 0.10;
  const pangkal = [0, -0.22, 0];
  const leher = [miringX * 0.4, 0.18, miringZ * 0.4];
  const garpu = [miringX, 0.44, miringZ];

  // Root flare: lathe melebar dari batang masuk ke tanah
  {
    const profilAkar = [[-0.20, 0.105], [-0.09, 0.195], [0.02, 0.245],
                        [0.11, 0.195], [0.19, 0.125]];
    const RADIAL = 8, awal = pos.length / 3;
    profilAkar.forEach(([y, r], j) => {
      for (let k = 0; k <= RADIAL; k++) {
        const sudut = k / RADIAL * Math.PI * 2;
        const lobus = 1 + 0.16 * Math.sin(sudut * 5 + benih);
        pos.push(Math.cos(sudut) * r * lobus, y, Math.sin(sudut) * r * lobus);
        const terang = 0.84 + 0.28 * Math.max(0, Math.cos(sudut - 0.7));
        col.push(terang, terang * 0.96, terang * 0.90);
        uv.push(0.5 + (k / RADIAL) * 0.5, j * 0.22);
      }
    });
    for (let j = 0; j < profilAkar.length - 1; j++) {
      for (let k = 0; k < RADIAL; k++) {
        const a = awal + j * (RADIAL + 1) + k, b = a + 1;
        const c = a + RADIAL + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
  }
  // Akar permukaan menjalar dari flare lalu terkubur masuk mulsa
  const jumlahAkar = 6;
  for (let i = 0; i < jumlahAkar; i++) {
    const sudut = i / jumlahAkar * Math.PI * 2 + acak() * 0.7;
    const dx = Math.cos(sudut), dz = Math.sin(sudut);
    const jangkau = 0.52 + acak() * 0.24;
    _tambahTabungTeh(pos, col, uv, idx,
      [dx * 0.09, 0.115, dz * 0.09],
      [dx * jangkau * 0.55, 0.105, dz * jangkau * 0.55],
      [dx * jangkau, -0.16, dz * jangkau],
      0.056, 0.012, 3, acak());
  }
  // Batang utama pendek berkayu, terkubur di bawah, bercabang di garpu
  _tambahTabungTeh(pos, col, uv, idx, pangkal, leher, garpu, 0.118, 0.072, 7, acak());

  // Mahkota: klaster solid tumpang tindih membentuk semak membulat rata atas
  // Dasar mahkota ±0,50 m: zona batang/cabang terbuka terbaca dari samping.
  // Klaster sisi lebih sempit + tepi bawah bervariasi: scalloping antar
  // semak jelas, mahkota atas tetap bersentuhan membentuk hedge.
  const klaster = [
    [[0, 0.80, 0], [0.54, 0.27, 0.43]],
    [[-0.44, 0.74, 0.07], [0.34, 0.23, 0.35]],
    [[0.44, 0.77, -0.07], [0.34, 0.24, 0.35]],
    [[-0.16, 0.75, 0.32], [0.40, 0.22, 0.27]],
    [[0.18, 0.75, -0.32], [0.40, 0.23, 0.27]],
    [[-0.30, 0.90, -0.09], [0.40, 0.18, 0.32]],
    [[0.32, 0.91, 0.10], [0.40, 0.18, 0.32]],
    [[-0.52, 0.70, -0.20], [0.26, 0.17, 0.26]],
    [[0.54, 0.73, 0.18], [0.26, 0.18, 0.26]],
  ].map(([p, r]) => [
    [p[0] + (acak() - 0.5) * 0.07, p[1] + (acak() - 0.5) * 0.09, p[2] + (acak() - 0.5) * 0.07],
    [r[0] * (0.92 + acak() * 0.16), r[1] * (0.92 + acak() * 0.16), r[2] * (0.92 + acak() * 0.16)]
  ]);

  // Cabang primer dari garpu menyebar ke tiap klaster + sekunder ke sisinya
  let cabangPrimer = 0, cabangSekunder = 0;
  klaster.forEach(([p], i) => {
    const asal = [garpu[0] * 0.7, 0.34 + acak() * 0.14, garpu[2] * 0.7];
    const tujuan = [p[0] * 0.82, p[1] - 0.10, p[2] * 0.82];
    const kontrol = [
      asal[0] + (tujuan[0] - asal[0]) * 0.45,
      asal[1] + (tujuan[1] - asal[1]) * 0.22,
      asal[2] + (tujuan[2] - asal[2]) * 0.45
    ];
    _tambahTabungTeh(pos, col, uv, idx, asal, kontrol, tujuan, 0.046, 0.020, 4, acak(), 2);
    cabangPrimer++;
    for (let s = 0; s < 1; s++) {
      const tAwal = 0.55 + s * 0.22;
      const dari = [
        kontrol[0] + (tujuan[0] - kontrol[0]) * tAwal,
        kontrol[1] + (tujuan[1] - kontrol[1]) * tAwal,
        kontrol[2] + (tujuan[2] - kontrol[2]) * tAwal
      ];
      const sudut = acak() * Math.PI * 2;
      const ke = [
        tujuan[0] + Math.cos(sudut) * 0.20,
        tujuan[1] + 0.10 + acak() * 0.08,
        tujuan[2] + Math.sin(sudut) * 0.16
      ];
      _tambahTabungTeh(pos, col, uv, idx, dari,
        [(dari[0] + ke[0]) / 2, (dari[1] + ke[1]) / 2 - 0.02, (dari[2] + ke[2]) / 2],
        ke, 0.017, 0.007, 3, acak(), 2);
      cabangSekunder++;
    }
  });
  // Klaster daun solid di atas rangka cabang
  klaster.forEach(([p, r], i) => _tambahKlasterDaunTeh(pos, col, uv, idx, p, r, benih + i * 3.7));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  if (typeof geo.computeVertexNormals === 'function') geo.computeVertexNormals();
  let yMin = Infinity, yMaks = -Infinity, xMaks = 0, zMaks = 0;
  for (let i = 0; i < pos.length; i += 3) {
    yMin = Math.min(yMin, pos[i + 1]);
    yMaks = Math.max(yMaks, pos[i + 1]);
    xMaks = Math.max(xMaks, Math.abs(pos[i]));
    zMaks = Math.max(zMaks, Math.abs(pos[i + 2]));
  }
  geo.userData = {
    cabangPrimer, cabangSekunder, akar: jumlahAkar, klaster: klaster.length,
    dasarMahkota: Math.min(...klaster.map(([p, r]) => p[1] - r[1] * 1.09)),
    radiusBatang: 0.118,
    yMin, yMaks, xMaks, zMaks, segitiga: idx.length / 3
  };
  return geo;
}

// Satu daun teh mengikuti contoh user: oval memanjang ujung runcing, tepi
// bergerigi halus, permukaan mengkilap (highlight memanjang), tulang daun
// tengah jelas + urat samping melengkung. Sumbu daun = +x, pangkal di -p/2.
function _gambarDaunTeh(ctx, p, l, warnaGelap, warnaDasar, warnaTerang) {
  const langkah = 14;
  const titikAtas = [], titikBawah = [];
  for (let i = 0; i <= langkah; i++) {
    const t = i / langkah;
    const x = (t - 0.5) * p;
    // Lebar oval: pangkal sempit, terlebar di 40% panjang, ujung runcing
    let lebar = Math.sin(Math.PI * Math.pow(t, 0.78));
    lebar = Math.pow(Math.max(0, lebar), 0.72) * l * 0.5;
    // Gerigi halus di tepi daun
    const gerigi = 1 - 0.10 * Math.abs(Math.sin(t * Math.PI * 9));
    titikAtas.push([x, -lebar * gerigi]);
    titikBawah.push([x, lebar * gerigi]);
  }
  ctx.beginPath();
  ctx.moveTo(titikAtas[0][0], titikAtas[0][1]);
  for (const [x, y] of titikAtas.slice(1)) ctx.lineTo(x, y);
  for (const [x, y] of titikBawah.reverse()) ctx.lineTo(x, y);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -l / 2, 0, l / 2);
  grad.addColorStop(0, warnaGelap);
  grad.addColorStop(0.34, warnaTerang);   // kilau permukaan daun
  grad.addColorStop(0.55, warnaDasar);
  grad.addColorStop(1, warnaGelap);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,34,14,0.55)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Tulang daun tengah terang, meruncing ke ujung
  ctx.strokeStyle = 'rgba(214,244,170,0.85)';
  ctx.lineWidth = Math.max(1, l * 0.055);
  ctx.beginPath();
  ctx.moveTo(-p / 2 + 1.5, 0);
  ctx.quadraticCurveTo(0, -l * 0.03, p / 2 - 2, 0);
  ctx.stroke();
  // Urat samping melengkung ke arah ujung daun
  ctx.strokeStyle = 'rgba(190,230,150,0.40)';
  ctx.lineWidth = 0.7;
  for (let i = 1; i <= 5; i++) {
    const t = 0.16 + i * 0.14;
    const x0 = (t - 0.5) * p;
    const lebarDi = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.78))), 0.72) * l * 0.42;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.quadraticCurveTo(x0 + p * 0.10, s * lebarDi * 0.55, x0 + p * 0.17, s * lebarDi);
      ctx.stroke();
    }
  }
  // Kilau glossy memanjang di separuh atas daun
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#eaffd8';
  ctx.beginPath();
  ctx.ellipse(-p * 0.05, -l * 0.17, p * 0.30, l * 0.11, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Rumpun pucuk teh seperti contoh: batang pendek, daun tua berselang
// menyebar, pucuk muda tegak hijau terang di tengah.
function _gambarRumpunTeh(ctx, skala, acak) {
  ctx.strokeStyle = '#4a6b2a';
  ctx.lineWidth = 2.2 * skala;
  ctx.beginPath();
  ctx.moveTo(0, 10 * skala);
  ctx.quadraticCurveTo(1.5 * skala, 0, 0, -9 * skala);
  ctx.stroke();
  const daun = [
    [-0.95, 6, 30, '#1e4622', '#2a5c2c', '#427f38'],
    [0.85, 5, 32, '#224e26', '#2f6634', '#4c8a3f'],
    [-0.75, -2, 27, '#27572b', '#38703a', '#598f46'],
    [0.70, -3, 28, '#2a5c2c', '#417a40', '#689a4e'],
    [-0.38, -8, 23, '#2f6634', '#427f38', '#7fae5c'],
    [0.34, -9, 24, '#38703a', '#4c8a3f', '#8ab465']
  ];
  for (const [sudut, y, p, gelap, dasar, terang] of daun) {
    ctx.save();
    ctx.translate(0, y * skala);
    ctx.rotate(sudut + (acak() - 0.5) * 0.16);
    ctx.translate(p * skala * 0.42, 0);
    _gambarDaunTeh(ctx, p * skala, p * skala * 0.40, gelap, dasar, terang);
    ctx.restore();
  }
  // Pucuk muda tegak di tengah, hijau terang menyala
  ctx.save();
  ctx.translate(0, -13 * skala);
  ctx.rotate(-Math.PI / 2 + (acak() - 0.5) * 0.14);
  ctx.translate(8 * skala, 0);
  _gambarDaunTeh(ctx, 19 * skala, 7.5 * skala, '#5f9247', '#689a4e', '#aec98c');
  ctx.restore();
}

// Tekstur canvas gugus daun teh mengikuti contoh user. Daun 24-36 px pada
// tekstur 256 px; dengan UV semak daun terbaca ±0,16-0,23 m dari kamera
// 12-16 m. Dasar sangat gelap agar sela antar daun/baris terbaca bayangan.
function _teksturDaunTeh(THREE) {
  try {
    if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256; // atlas: kiri daun, kanan kulit kayu
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx || typeof ctx.ellipse !== 'function' || typeof ctx.save !== 'function' ||
        typeof ctx.translate !== 'function' || typeof ctx.rotate !== 'function' ||
        typeof ctx.createLinearGradient !== 'function' ||
        typeof ctx.quadraticCurveTo !== 'function') return null;
    let benih = 1234567;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = '#1c4022';
    ctx.fillRect(0, 0, 256, 256);
    // Gambar dengan salinan wrap agar tekstur menyambung tanpa jahitan;
    // parameter dihitung SEKALI sebelum salinan agar identik di tepi.
    const gambarWrap = (x, y, gambar) => {
      for (const ox of [0, -256, 256]) for (const oy of [0, -256, 256]) {
        if ((ox && x > 52 && x < 204) || (oy && y > 52 && y < 204)) continue;
        ctx.save();
        ctx.translate(x + ox, y + oy);
        gambar();
        ctx.restore();
      }
    };
    const palet = [
      ['#1e4622', '#2a5c2c', '#427f38'],
      ['#224e26', '#2f6634', '#4c8a3f'],
      ['#27572b', '#38703a', '#598f46'],
      ['#2c6030', '#417a40', '#689a4e']
    ];
    // Lapisan daun tua gelap di bawah, makin terang ke atas
    for (let lapis = 0; lapis < 3; lapis++) {
      const jumlah = 300 - lapis * 60;
      for (let i = 0; i < jumlah; i++) {
        const x = acak() * 256, y = acak() * 256;
        const p = 15 + acak() * 9, l = p * (0.40 + acak() * 0.10);
        const sudut = acak() * Math.PI * 2;
        const warna = palet[Math.min(palet.length - 1,
          Math.floor(lapis * 1.15 + acak() * 2.2))];
        gambarWrap(x, y, () => {
          ctx.rotate(sudut);
          _gambarDaunTeh(ctx, p, l, warna[0], warna[1], warna[2]);
        });
      }
    }
    // Rumpun berpucuk muda tegak menyebar di permukaan
    for (let i = 0; i < 26; i++) {
      const x = acak() * 256, y = acak() * 256;
      const skala = 0.82 + acak() * 0.42;
      const sudut = acak() * Math.PI * 2;
      const goyang = acak();
      gambarWrap(x, y, () => {
        ctx.rotate(sudut);
        _gambarRumpunTeh(ctx, skala, () => goyang);
      });
    }

    // Separuh kanan atlas: kulit kayu batang teh cokelat abu beralur tegak
    ctx.save();
    ctx.beginPath();
    ctx.rect(256, 0, 256, 256);
    ctx.clip();
    ctx.fillStyle = '#8d765c';
    ctx.fillRect(256, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = 256 + acak() * 256;
      const lebar = 2 + acak() * 7;
      ctx.fillStyle = acak() > 0.55 ? 'rgba(84,64,44,0.50)' : 'rgba(188,164,130,0.50)';
      for (const ox of [0, -256, 256]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, -6);
        ctx.quadraticCurveTo(x + ox + (acak() - 0.5) * 14, 128, x + ox + (acak() - 0.5) * 10, 262);
        ctx.lineWidth = lebar;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
      }
    }
    for (let i = 0; i < 46; i++) { // bercak abu/lumut tipis
      ctx.fillStyle = acak() > 0.5 ? 'rgba(128,120,108,0.28)' : 'rgba(96,110,70,0.22)';
      ctx.beginPath();
      ctx.ellipse(256 + acak() * 256, acak() * 256, 6 + acak() * 16, 3 + acak() * 8,
        acak() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.RepeatWrapping !== undefined) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  } catch (e) {
    return null;
  }
}


// Tekstur kartu daun: rumpun daun teh transparan untuk lapisan foliage
// nyata di permukaan hedge (siluet berbulu daun, bukan balok mulus).
function _teksturKartuDaunTeh(THREE) {
  try {
    if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx || typeof ctx.ellipse !== 'function' || typeof ctx.save !== 'function' ||
        typeof ctx.translate !== 'function' || typeof ctx.rotate !== 'function' ||
        typeof ctx.createLinearGradient !== 'function' ||
        typeof ctx.quadraticCurveTo !== 'function') return null;
    let benih = 24681357;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    const palet = [
      ['#1e4622', '#2a5c2c', '#427f38'],
      ['#224e26', '#2f6634', '#4c8a3f'],
      ['#27572b', '#38703a', '#598f46'],
      ['#2c6030', '#417a40', '#689a4e']
    ];
    // Daun menyebar dari pangkal bawah-tengah ke segala arah
    for (let i = 0; i < 30; i++) {
      const sudut = -Math.PI / 2 + (acak() - 0.5) * 2.4;
      const jarak = 8 + acak() * 34;
      const x = 64 + Math.cos(sudut) * jarak * 0.8;
      const y = 78 + Math.sin(sudut) * jarak;
      const p = 26 + acak() * 20;
      const warna = palet[Math.floor(acak() * palet.length)];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sudut + (acak() - 0.5) * 0.7);
      ctx.translate(p * 0.36, 0);
      _gambarDaunTeh(ctx, p, p * 0.42, warna[0], warna[1], warna[2]);
      ctx.restore();
    }
    // Pucuk muda tegak terang di tengah
    ctx.save();
    ctx.translate(64, 52);
    ctx.rotate(-Math.PI / 2);
    ctx.translate(13, 0);
    _gambarDaunTeh(ctx, 30, 12, '#5f9247', '#7fae5c', '#aec98c');
    ctx.restore();
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  } catch (e) {
    return null;
  }
}

// --- Boardwalk kayu wisata kebun teh (contoh user) ------------------------
// Dek papan terangkat di atas tiang kayu melintasi hedge, berkelok zigzag
// dengan platform di belokan, pagar rendah, tangga di kedua ujung. Semua
// bagian digabung (merged) jadi SATU mesh / satu draw call.
let _KOLISI_BOARDWALK_TEH_SUDAH = false;

function _teksturKayuTeh(THREE) {
  try {
    if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx || typeof ctx.fillRect !== 'function') return null;
    let benih = 987654;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    // Papan melintang: seam tegak tiap 42 px, serat kayu memanjang
    const warnaPapan = ['#9c7146', '#a87c50', '#8f653c', '#b08858', '#96703f'];
    for (let px = 0; px < 256; px += 42) {
      ctx.fillStyle = warnaPapan[Math.floor(acak() * warnaPapan.length)];
      ctx.fillRect(px, 0, 42, 256);
      for (let i = 0; i < 26; i++) {           // serat kayu
        ctx.strokeStyle = acak() > 0.5 ? 'rgba(90,58,32,0.35)' : 'rgba(226,190,145,0.30)';
        ctx.lineWidth = 1;
        const gy = acak() * 256, gx = px + 3 + acak() * 8;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + 22 + acak() * 14, gy + (acak() - 0.5) * 5);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(52,34,18,0.9)';   // celah antar papan
      ctx.fillRect(px, 0, 2.5, 256);
      ctx.fillStyle = 'rgba(40,28,18,0.85)';  // paku di ujung papan
      for (const ny of [18, 128, 238]) {
        ctx.beginPath(); ctx.arc(px + 8, ny, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 34, ny, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(52,34,18,0.55)';    // sambungan memanjang tengah
    ctx.fillRect(0, 127, 256, 2);
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.RepeatWrapping !== undefined) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  } catch (e) {
    return null;
  }
}

// Pembangun geometri kayu merged: balok antar dua titik + kotak berorientasi
// + ribbon dek, semua dengan vertex color (pengali tekstur kayu).
function _pembuatKayuTeh() {
  const pos = [], col = [], uv = [], idx = [];
  // Vertex color = tint hangat mendekati putih (pengali tekstur papan yang
  // sudah cokelat). Warna cokelat linear x tekstur cokelat = rangka hitam.
  const warnaLinear = hex => {
    const f = 0.52 + 0.62 * _rgbTeh(hex)[0];
    return [f, f * 0.93, f * 0.84];
  };
  function quad(a, b, c, d, warna, u0, u1) {
    const awal = pos.length / 3;
    for (const p of [a, b, c, d]) { pos.push(p[0], p[1], p[2]); col.push(warna[0], warna[1], warna[2]); }
    uv.push(u0, 0, u1, 0, u1, 0.35, u0, 0.35);
    idx.push(awal, awal + 2, awal + 1, awal, awal + 3, awal + 2); // winding keluar
  }
  // Balok dari p1 ke p2, penampang lebar (samping) x tebal (tegak sumbu)
  function balok(p1, p2, tebal, lebar, hex) {
    const ax = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
    const panjang = Math.hypot(ax[0], ax[1], ax[2]) || 0.001;
    const a = ax.map(v => v / panjang);
    const ref = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let s = [ref[1] * a[2] - ref[2] * a[1], ref[2] * a[0] - ref[0] * a[2], ref[0] * a[1] - ref[1] * a[0]];
    const sMag = Math.hypot(s[0], s[1], s[2]) || 1;
    s = s.map(v => v / sMag);
    const u = [a[1] * s[2] - a[2] * s[1], a[2] * s[0] - a[0] * s[2], a[0] * s[1] - a[1] * s[0]];
    const sudut = [];
    for (const p of [p1, p2]) for (const ds of [-1, 1]) for (const du of [-1, 1]) {
      sudut.push([
        p[0] + s[0] * ds * lebar / 2 + u[0] * du * tebal / 2,
        p[1] + s[1] * ds * lebar / 2 + u[1] * du * tebal / 2,
        p[2] + s[2] * ds * lebar / 2 + u[2] * du * tebal / 2
      ]);
    }
    const w = warnaLinear(hex);
    const u1 = panjang / 1.6;
    // sudut: [p1(-s,-u), p1(-s,+u), p1(+s,-u), p1(+s,+u), p2...]
    quad(sudut[1], sudut[3], sudut[7], sudut[5], w, 0, u1); // atas
    quad(sudut[2], sudut[0], sudut[4], sudut[6], w, 0, u1); // bawah
    quad(sudut[3], sudut[2], sudut[6], sudut[7], w, 0, u1); // samping +
    quad(sudut[0], sudut[1], sudut[5], sudut[4], w, 0, u1); // samping -
    quad(sudut[0], sudut[2], sudut[3], sudut[1], w, 0, 0.2); // ujung awal
    quad(sudut[6], sudut[4], sudut[5], sudut[7], w, 0, 0.2); // ujung akhir
  }
  // Kotak berorientasi yaw (sumbu x lokal = arah jalur tx,tz)
  function kotak(cx, cy, cz, tx, tz, panjangX, tinggi, lebarZ, hex) {
    const nx = -tz, nz = tx;
    const sudut = [];
    for (const dy of [-tinggi / 2, tinggi / 2])
      for (const dx of [-panjangX / 2, panjangX / 2])
        for (const dz of [-lebarZ / 2, lebarZ / 2])
          sudut.push([cx + tx * dx + nx * dz, cy + dy, cz + tz * dx + nz * dz]);
    const w = warnaLinear(hex);
    // sudut: y-:(x-,z-)(x-,z+)(x+,z-)(x+,z+) lalu y+ sama
    quad(sudut[4], sudut[6], sudut[7], sudut[5], w, 0, panjangX / 1.6);
    quad(sudut[1], sudut[3], sudut[2], sudut[0], w, 0, panjangX / 1.6);
    quad(sudut[2], sudut[3], sudut[7], sudut[6], w, 0, lebarZ / 1.6);
    quad(sudut[1], sudut[0], sudut[4], sudut[5], w, 0, lebarZ / 1.6);
    quad(sudut[3], sudut[1], sudut[5], sudut[7], w, 0, panjangX / 1.6);
    quad(sudut[0], sudut[2], sudut[6], sudut[4], w, 0, panjangX / 1.6);
  }
  return { pos, col, uv, idx, balok, kotak };
}

function buatKebunTeh(THREE, grup, opsi) {
  const tinggiAsli = opsi.tinggiPeta;
  const jauhDariJalan = opsi.jauhDariJalan || (() => true);
  const bolehTanam = opsi.bolehTanam || (() => true);
  const acak = opsi.acak;
  const W = opsi.wilayah || ATURAN_KEBUN_TEH.wilayah;
  // Mesh kebun TIDAK BOLEH ter-cull LOD sama sekali di Peta besar:
  // seluruh kebun hanya 8 draw call (tanah, 3 varian semak, kartu daun,
  // batang+tajuk peneduh, boardwalk), jadi penghematan LOD tidak berarti,
  // sedangkan culling pernah menghilangkan seluruh kebun di lokasi Kebun
  // teh (jarakLOD 340 dari origin efektif hanya 153 m pada skala adaptif
  // terburuk 0,45 < jarak origin ke lokasi ±179 m; bahkan setelah posisi
  // dipusatkan ke tengah kebun, tes browser masih menemukan lapangan
  // kosong). jarakLOD dibuat sangat besar agar tidak ada skala/preset/
  // posisi kamera yang bisa menyembunyikannya; frustumCulled juga false
  // di semua mesh kebun. Posisi mesh tetap di pusat kebun dan
  // geometri/instance digeser relatif pusat ini agar render tetap sama.
  const PUSAT_KEBUN = { x: (W.xMin + W.xMaks) / 2, z: (W.zMin + W.zMaks) / 2 };
  const tandaiLOD = (mesh) => {
    if (mesh.position && typeof mesh.position.set === 'function') {
      mesh.position.set(PUSAT_KEBUN.x, 0, PUSAT_KEBUN.z);
    }
    mesh.userData.jarakLOD = 100000;
    mesh.userData.tanpaCullLOD = true;
    mesh.frustumCulled = false;
  };
  const polaBaris = opsi.polaBaris || 'kontur';
  const tinggiMin = opsi.tinggiMin !== undefined ? opsi.tinggiMin : 1.1;
  const jarakTanam = opsi.jarakTanam || ATURAN_KEBUN_TEH.jarakTanam;
  const pakaiParit = opsi.parit !== undefined ? opsi.parit : polaBaris === 'kontur';
  // Cache grid ketinggian 2 m + interpolasi bilinear: penelusuran kontur dan
  // ribbon tanah memanggil tinggi ribuan kali, tinggi asli terlalu mahal.
  const langkahGrid = 2;
  const gridX = Math.ceil((W.xMaks - W.xMin) / langkahGrid) + 1;
  const gridZ = Math.ceil((W.zMaks - W.zMin) / langkahGrid) + 1;
  const gridH = new Float32Array(gridX * gridZ);
  for (let gz = 0; gz < gridZ; gz++) {
    for (let gx = 0; gx < gridX; gx++) {
      gridH[gz * gridX + gx] = tinggiAsli(W.xMin + gx * langkahGrid, W.zMin + gz * langkahGrid);
    }
  }
  const tinggiPeta = (x, z) => {
    const fx = Math.min(gridX - 1.001, Math.max(0, (x - W.xMin) / langkahGrid));
    const fz = Math.min(gridZ - 1.001, Math.max(0, (z - W.zMin) / langkahGrid));
    const ix = Math.floor(fx), iz = Math.floor(fz);
    const ax = fx - ix, az = fz - iz;
    const a = gridH[iz * gridX + ix], b = gridH[iz * gridX + ix + 1];
    const c = gridH[(iz + 1) * gridX + ix], d = gridH[(iz + 1) * gridX + ix + 1];
    return a + (b - a) * ax + (c - a) * az + (a - b - c + d) * ax * az;
  };
  const gradien = (x, z) => {
    const e = 1.6;
    return [
      (tinggiPeta(x + e, z) - tinggiPeta(x - e, z)) / (2 * e),
      (tinggiPeta(x, z + e) - tinggiPeta(x, z - e)) / (2 * e)
    ];
  };
  const diWilayah = (x, z) => x >= W.xMin && x <= W.xMaks && z >= W.zMin && z <= W.zMaks;

  // --- Jalur boardwalk kayu zigzag melintasi kebun (contoh user) ----------
  // Dihitung SEBELUM tanam: semak diberi celah di koridor dek/tiang.
  // Jalur baku Peta besar: zigzag melintasi petak, menghindari gubuk
  // (-40,175) dan mulai/berakhir di tepi petak dekat jalan setapak.
  const titikBoardwalk = opsi.jalurBoardwalk ||
    (Math.abs(W.xMin + 100) < 1 && Math.abs(W.zMin - 148) < 1
      ? [[-86, 154], [-52, 163], [-70, 184], [-34, 193], [-48, 213], [-12, 221], [-24, 234]]
      : (() => {
    const titik = [];
    const jumlahBelok = 7;
    for (let i = 0; i < jumlahBelok; i++) {
      const f = i / (jumlahBelok - 1);
      const x = (i % 2 === 0 ? W.xMin + (W.xMaks - W.xMin) * 0.14
                             : W.xMin + (W.xMaks - W.xMin) * 0.58);
      titik.push([x, W.zMin + 8 + f * (W.zMaks - W.zMin - 14)]);
    }
    return titik;
  })());
  const sampelBoardwalk = [];
  {
    const langkahSampel = 1.1;
    let jarakKumulatif = 0;
    for (let i = 1; i < titikBoardwalk.length; i++) {
      const [ax, az] = titikBoardwalk[i - 1], [bx, bz] = titikBoardwalk[i];
      const panjangSeg = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.round(panjangSeg / langkahSampel));
      for (let k = (i === 1 ? 0 : 1); k <= n; k++) {
        const f = k / n;
        sampelBoardwalk.push({
          x: ax + (bx - ax) * f, z: az + (bz - az) * f,
          belok: k === 0 || k === n ? i - (k === 0 ? 1 : 0) : -1,
          jarak: jarakKumulatif + panjangSeg * f
        });
      }
      jarakKumulatif += panjangSeg;
    }
    const nS = sampelBoardwalk.length;
    for (let i = 0; i < nS; i++) {
      const s = sampelBoardwalk[i];
      const a = sampelBoardwalk[Math.max(0, i - 1)], b = sampelBoardwalk[Math.min(nS - 1, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z;
      const m = Math.hypot(tx, tz) || 1;
      s.tx = tx / m; s.tz = tz / m;
      s.nx = -s.tz; s.nz = s.tx;
      s.tanah = Math.max(
        tinggiPeta(s.x, s.z),
        tinggiPeta(s.x + s.nx, s.z + s.nz),
        tinggiPeta(s.x - s.nx, s.z - s.nz));
      // Platform lebih lebar di belokan, dek biasa 1,8 m
      let lebar = 1.8;
      for (let j = 1; j < titikBoardwalk.length - 1; j++) {
        const d = Math.hypot(s.x - titikBoardwalk[j][0], s.z - titikBoardwalk[j][1]);
        lebar = Math.max(lebar, 1.8 + 1.05 * Math.exp(-(d / 2.4) * (d / 2.4)));
      }
      s.lebar = lebar;
      // Target dek: di atas permukaan hedge (±1,15 m) dengan ruang bebas;
      // ujung lebih rendah sebagai landasan tangga.
      const diUjung = i === 0 || i === nS - 1;
      s.targetY = s.tanah + (diUjung ? 1.32 : 1.78);
    }
    // Amplop kemiringan: dek tidak lebih curam dari 0,17 m per sampel,
    // dan tidak pernah di bawah target (selalu di atas hedge).
    for (let i = 0; i < nS; i++) {
      let y = -Infinity;
      for (let j = 0; j < nS; j++) {
        y = Math.max(y, sampelBoardwalk[j].targetY - 0.17 * Math.abs(i - j));
      }
      sampelBoardwalk[i].y = y;
    }
  }
  const jarakBoardwalk = (x, z) => {
    let dMin = Infinity;
    for (let i = 1; i < sampelBoardwalk.length; i++) {
      const a = sampelBoardwalk[i - 1], b = sampelBoardwalk[i];
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      dMin = Math.min(dMin, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
    }
    return dMin;
  };

  // Jalan cabang antar petak (garis lurus dari-ke, disampel mengikuti tanah)
  const jalanCabang = (opsi.jalanCabang !== undefined ? opsi.jalanCabang
    : [[[-52, 150], [-46, 236]], [[2, 152], [-4, 234]]]).map(([a, b]) => {
    const titik = [];
    const panjangJalan = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const langkah = Math.max(2, Math.round(panjangJalan / 3));
    for (let i = 0; i <= langkah; i++) {
      titik.push([a[0] + (b[0] - a[0]) * i / langkah, a[1] + (b[1] - a[1]) * i / langkah]);
    }
    return titik;
  });
  const jarakKeJalanCabang = (x, z) => {
    let dMin = Infinity;
    for (const titik of jalanCabang) {
      for (let i = 1; i < titik.length; i++) {
        const [ax, az] = titik[i - 1], [bx, bz] = titik[i];
        const dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        dMin = Math.min(dMin, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
      }
    }
    return dMin;
  };

  // Pohon peneduh ditentukan SEBELUM tanam agar semak diberi celah di
  // sekitar batang (tidak tumbuh dari tengah semak).
  const titikPeneduh = (opsi.titikPeneduh !== undefined ? opsi.titikPeneduh : [
    [-88, 158], [-58, 206], [-24, 161], [8, 197], [-79, 229],
    [-36, 233], [16, 227], [-94, 197], [22, 163], [-62, 172]
  ]).filter(([x, z]) => tinggiPeta(x, z) > tinggiMin && jauhDariJalan(x, z, 2.2) &&
    bolehTanam(x, z) && jarakBoardwalk(x, z) > 2.6 &&
    (polaBaris !== 'kontur' || Math.hypot(x + 40, z - 175) > 8));
  const dekatPeneduh = (x, z) => titikPeneduh.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.8);

  const terlarang = (x, z) =>
    !bolehTanam(x, z) || !jauhDariJalan(x, z, 1.1) || dekatPeneduh(x, z) ||
    jarakBoardwalk(x, z) < 1.68 ||
    jarakKeJalanCabang(x, z) < 1.0 ||
    (polaBaris === 'kontur' && Math.hypot(x + 40, z - 175) < 5.5); // gubuk peta besar

  // --- Susun baris tanam ----------------------------------------------------
  const barisTanam = [];    // {jalanSetapak, segmen: [[x,z],...][]}
  const barisDaftar = [];   // untuk tiang penanda (baris jalan setapak)
  if (polaBaris === 'lurus') {
    // Adegan khusus: baris memanjang sumbu X, bergelombang halus, terpotong
    // oleh pengecualian kosong() (jalan utama, pabrik, terowongan, pohon).
    const jarakBaris = opsi.jarakBaris || 2.05;
    let indeks = 0;
    for (let z0 = W.zMin + 1.6; z0 <= W.zMaks - 1.6; z0 += jarakBaris, indeks++) {
      const jalanSetapak = indeks > 0 && indeks % 7 === 0;
      const segmen = [];
      let larian = [];
      const tutup = () => { if (larian.length >= 4) segmen.push(larian); larian = []; };
      for (let x = W.xMin + 1; x <= W.xMaks - 1; x += jarakTanam) {
        const z = z0 + Math.sin(x * 0.07 + indeks * 1.7) * 0.38;
        if (terlarang(x, z) || tinggiAsli(x, z) < tinggiMin) tutup();
        else larian.push([x, z]);
      }
      tutup();
      if (segmen.length) {
        barisTanam.push({ jalanSetapak, segmen });
        if (jalanSetapak) barisDaftar.push({ jalanSetapak, segmen });
      }
    }
  } else {
    // Peta besar: telusur baris kontur mengikuti lereng.
    const selTerpakai = new Set();
    const kunciSel = (x, z) => Math.round(x / 2.6) + ':' + Math.round(z / 2.6);
    let indeksBaris = 0;
    const targetMin = opsi.targetMin !== undefined ? opsi.targetMin : 2.3;
    const targetMaks = opsi.targetMaks !== undefined ? opsi.targetMaks : 13.4;
    for (let target = targetMin; target <= targetMaks;
         target += ATURAN_KEBUN_TEH.bedaKontur, indeksBaris++) {
      const baris = {
        target,
        jalanSetapak: indeksBaris > 0 && indeksBaris % ATURAN_KEBUN_TEH.barisJalanSetiap === 0,
        segmen: []
      };
      for (let sx = W.xMin; sx <= W.xMaks; sx += 3.2) {
        for (let sz = W.zMin; sz <= W.zMaks; sz += 3.2) {
          if (Math.abs(tinggiPeta(sx, sz) - target) > 0.10) continue;
          if (selTerpakai.has(kunciSel(sx, sz)) || terlarang(sx, sz)) continue;
          const gabung = [];
          for (const arahAwal of [1, -1]) {
            let x = sx, z = sz;
            const titik = arahAwal === 1 ? [[x, z]] : [];
            for (let langkah = 0; langkah < 240; langkah++) {
              const [gx, gz] = gradien(x, z);
              const gMag = Math.hypot(gx, gz);
              if (gMag < 0.015 || gMag > 0.95) break;
              let dx = (-gz / gMag) * arahAwal, dz = (gx / gMag) * arahAwal;
              x += dx * jarakTanam;
              z += dz * jarakTanam;
              const [cgx, cgz] = gradien(x, z);
              const cMag2 = cgx * cgx + cgz * cgz;
              if (cMag2 > 0.0004) {
                let koreksi = (target - tinggiPeta(x, z)) / cMag2;
                koreksi = Math.max(-2.2, Math.min(2.2, koreksi));
                x += cgx * koreksi;
                z += cgz * koreksi;
              }
              if (!diWilayah(x, z) || terlarang(x, z)) break;
              if (selTerpakai.has(kunciSel(x, z))) break;
              titik.push([x, z]);
            }
            if (arahAwal === 1) gabung.push(...titik);
            else gabung.unshift(...titik.reverse());
          }
          if (gabung.length >= 5) {
            baris.segmen.push(gabung);
            for (const [x, z] of gabung) selTerpakai.add(kunciSel(x, z));
          }
        }
      }
      if (baris.segmen.length) barisDaftar.push(baris);
    }
    // Baris pengisi paralel di lereng landai
    for (const baris of barisDaftar) {
      const entri = { jalanSetapak: baris.jalanSetapak, segmen: [...baris.segmen] };
      if (!baris.jalanSetapak) {
        for (const segmen of baris.segmen) {
          const jarakSampel = [];
          for (let i = 0; i < segmen.length; i += 6) {
            const [gx, gz] = gradien(segmen[i][0], segmen[i][1]);
            const g = Math.hypot(gx, gz);
            if (g > 0.02) jarakSampel.push(ATURAN_KEBUN_TEH.bedaKontur / g);
          }
          jarakSampel.sort((a, b) => a - b);
          const jarakKontur = jarakSampel.length ? jarakSampel[jarakSampel.length >> 1] : 2;
          for (let d = ATURAN_KEBUN_TEH.jarakBarisMaks;
               d < jarakKontur - 1.55 && d <= ATURAN_KEBUN_TEH.jarakBarisMaks * 3;
               d += ATURAN_KEBUN_TEH.jarakBarisMaks) {
            let larian = [];
            const tutupLarian = () => {
              if (larian.length >= 5) entri.segmen.push(larian);
              larian = [];
            };
            for (const [x, z] of segmen) {
              const [gx, gz] = gradien(x, z);
              const g = Math.hypot(gx, gz) || 1;
              const ox = x - (gx / g) * d, oz = z - (gz / g) * d;
              if (!diWilayah(ox, oz) || terlarang(ox, oz) || tinggiPeta(ox, oz) < tinggiMin) {
                tutupLarian();
              } else {
                larian.push([ox, oz]);
              }
            }
            tutupLarian();
          }
        }
      }
      barisTanam.push(entri);
    }
  }

  // Parit drainase menuruni lereng (peta besar)
  const paritX = z => [-70 + 6 * Math.sin(z * 0.030), -16 + 5 * Math.sin(z * 0.025 + 1.0)];
  const diParit = (x, z) => pakaiParit && paritX(z).some(px => Math.abs(x - px) < 1.05);

  // --- Kumpulkan instance semak --------------------------------------------
  const perVarian = [[], [], []];
  const sampelTanam = [];
  for (const baris of barisTanam) {
    if (baris.jalanSetapak) continue;
    for (const segmen of baris.segmen) {
      for (let i = 0; i < segmen.length; i++) {
        let [x, z] = segmen[i];
        x += (acak() - 0.5) * 0.30;
        z += (acak() - 0.5) * 0.30;
        if (diParit(x, z) || terlarang(x, z)) continue;
        const h = tinggiAsli(x, z);
        if (h < tinggiMin) continue;
        const [gx, gz] = gradien(x, z);
        if (Math.hypot(gx, gz) > 0.95) continue;
        const jarakTepi = Math.min(x - W.xMin, W.xMaks - x, z - W.zMin, W.zMaks - z);
        if (polaBaris === 'kontur' && jarakTepi < 6 &&
            acak() > 0.18 + 0.82 * (jarakTepi / 6)) continue;
        const a = segmen[Math.max(0, i - 1)], b = segmen[Math.min(segmen.length - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1];
        const tMag = Math.hypot(tx, tz) || 1;
        tx /= tMag; tz /= tMag;
        const yaw = Math.atan2(-tz, tx) + (acak() - 0.5) * 0.08;
        // Variasi nyata: memanjang searah baris, lebar dan tinggi berbeda
        const skala = 0.90 + acak() * 0.24;
        const skalaX = skala * (1.04 + acak() * 0.24);
        const skalaZ = skala * (0.96 + acak() * 0.24);
        const skalaY = skala * (0.84 + acak() * 0.42);
        const y = h - 0.02; // pangkal duduk di guludan, tidak tenggelam/melayang
        const varian = Math.floor(acak() * ATURAN_KEBUN_TEH.varian) % ATURAN_KEBUN_TEH.varian;
        perVarian[varian].push({
          x, y, z, yaw, skalaX, skalaY, skalaZ,
          miringZ: Math.atan(gx * tx + gz * tz) * 0.40,
          miringX: -Math.atan(-gx * tz + gz * tx) * 0.40,
          tint: ATURAN_KEBUN_TEH.paletTint[Math.floor(acak() * ATURAN_KEBUN_TEH.paletTint.length)]
        });
        if (sampelTanam.length < 4000) sampelTanam.push([x, y, z, h]);
      }
    }
  }

  // --- Mesh tanah: mulsa + guludan + kontak + jalan + parit + tiang --------
  const posTanah = [], colTanah = [], uvTanah = [], idxTanah = [];
  const tambahRibbon = (titik, lebar, angkatTepi, angkatTengah, warna, variasi) => {
    if (titik.length < 2) return;
    const awal = posTanah.length / 3;
    const dasar = _rgbLinearTeh(warna);
    for (let i = 0; i < titik.length; i++) {
      const [x, z] = titik[i];
      const a = titik[Math.max(0, i - 1)], b = titik[Math.min(titik.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const m = Math.hypot(tx, tz) || 1;
      tx /= m; tz /= m;
      const nx = -tz, nz = tx;
      const profilR = [[-lebar / 2, angkatTepi], [0, angkatTengah], [lebar / 2, angkatTepi]];
      for (const [geser, angkat] of profilR) {
        const vx = x + nx * geser, vz = z + nz * geser;
        posTanah.push(vx, tinggiPeta(vx, vz) + angkat, vz);
        const n = 1 - variasi / 2 + variasi * (0.5 + 0.5 * _noiseTeh(vx * 0.8, 0, vz * 0.8, 5));
        colTanah.push(dasar[0] * n, dasar[1] * n, dasar[2] * n);
        uvTanah.push(i * 0.7, geser / lebar + 0.5);
      }
    }
    for (let i = 0; i < titik.length - 1; i++) {
      for (let k = 0; k < 2; k++) {
        const p0 = awal + i * 3 + k, p1 = p0 + 1, p2 = p0 + 3, p3 = p0 + 4;
        idxTanah.push(p0, p1, p2, p1, p3, p2);
      }
    }
  };
  for (const baris of barisTanam) {
    for (const segmen of baris.segmen) {
      if (baris.jalanSetapak) {
        tambahRibbon(segmen, 2.30, 0.020, 0.030, 0x6b5636, 0.25);  // bahu mulsa
        tambahRibbon(segmen, 1.65, 0.045, 0.065, 0xc7a56e, 0.20);  // jalan tanah terang
      } else {
        tambahRibbon(segmen, 2.90, 0.015, 0.025, 0x3d6d35, 0.22);  // sela baris: bayangan hijau gelap, bukan hitam
        tambahRibbon(segmen, 1.90, 0.020, 0.075, 0x5f4429, 0.30);  // guludan cokelat rendah: batang/akar tetap terlihat
        tambahRibbon(segmen, 1.50, 0.055, 0.080, 0x2c4d26, 0.15);  // bayangan kontak di kaki semak
      }
    }
  }
  for (const titik of jalanCabang) {
    const bersih = titik.filter(([x, z]) =>
      diWilayah(x, z) && bolehTanam(x, z) && tinggiPeta(x, z) >= tinggiMin - 0.6);
    tambahRibbon(bersih, 2.10, 0.020, 0.030, 0x6b5636, 0.25);
    tambahRibbon(bersih, 1.45, 0.045, 0.065, 0xc7a56e, 0.20);
  }
  if (pakaiParit) {
    for (let pi = 0; pi < 2; pi++) {
      const titik = [];
      for (let z = W.zMin + 2; z <= W.zMaks - 2; z += 3) {
        const x = paritX(z)[pi];
        if (tinggiPeta(x, z) > tinggiMin && jauhDariJalan(x, z, 0.4)) titik.push([x, z]);
      }
      tambahRibbon(titik, 0.90, 0.02, -0.05, 0x33261a, 0.25);
    }
  }
  const tambahKotakTanah = (x, y, z, w, h, d, warna) => {
    const c = _rgbLinearTeh(warna);
    const sudut = [
      [-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2],
      [-w / 2, h, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]
    ];
    const sisi = [[0, 1, 2, 3], [4, 6, 5, 7], [0, 4, 1, 5], [1, 5, 2, 6], [2, 6, 3, 7], [3, 7, 0, 4]];
    for (const [a, b, cc, d2] of sisi) {
      for (const vi of [a, cc, b, a, d2, cc]) {
        const s = sudut[vi];
        posTanah.push(x + s[0], y + s[1], z + s[2]);
        colTanah.push(c[0], c[1], c[2]);
        uvTanah.push(0, 0);
        idxTanah.push(posTanah.length / 3 - 1);
      }
    }
  };
  let jumlahTiang = 0;
  for (const baris of barisDaftar) {
    if (!baris.jalanSetapak) continue;
    for (const segmen of baris.segmen) {
      for (const ujung of [segmen[0], segmen[segmen.length - 1]]) {
        const [x, z] = ujung;
        const y = tinggiPeta(x, z);
        tambahKotakTanah(x, y, z, 0.09, 0.85, 0.09, 0x7a5c3d);
        tambahKotakTanah(x, y + 0.85, z, 0.34, 0.20, 0.05, 0xf3ead2);
        jumlahTiang++;
      }
    }
  }

  // Gundukan tanah/mulsa di kaki tiap semak (merged ke mesh tanah):
  // pangkal batang dan akar permukaan duduk di gundukan, tidak melayang.
  {
    const SEGMEN_G = 10;
    const warnaMulsa = _rgbLinearTeh(0x6e4c2c);
    const warnaSerasah = _rgbLinearTeh(0x7d5f33);
    for (const daftar of perVarian) {
      for (const d of daftar) {
        const cosY = Math.cos(d.yaw), sinY = Math.sin(d.yaw);
        const cincin = [[0.15, 0.135], [0.34, 0.118], [0.55, 0.055], [0.80, -0.045]];
        const awalG = posTanah.length / 3;
        // Pusat gundukan di pangkal batang
        posTanah.push(d.x, d.y + 0.150, d.z);
        colTanah.push(warnaMulsa[0], warnaMulsa[1], warnaMulsa[2]);
        uvTanah.push(0.5, 0.5);
        for (const [r, dy] of cincin) {
          for (let k = 0; k <= SEGMEN_G; k++) {
            const sudut = k / SEGMEN_G * Math.PI * 2;
            const riak = 1 + 0.13 * _noiseTeh(Math.cos(sudut) * 2 + d.x, 0, Math.sin(sudut) * 2 + d.z, 9);
            const lx = Math.cos(sudut) * r * riak * d.skalaX;
            const lz = Math.sin(sudut) * r * riak * d.skalaZ;
            posTanah.push(d.x + lx * cosY + lz * sinY, d.y + dy, d.z - lx * sinY + lz * cosY);
            const c = (k % 3 === 0) ? warnaSerasah : warnaMulsa;
            const n = 0.85 + 0.3 * Math.abs(_noiseTeh(d.x + k, 0, d.z, 4));
            colTanah.push(c[0] * n, c[1] * n, c[2] * n);
            uvTanah.push(k / SEGMEN_G, r);
          }
        }
        for (let k = 0; k < SEGMEN_G; k++) {
          idxTanah.push(awalG, awalG + 1 + k + 1, awalG + 1 + k);
        }
        for (let j = 0; j < cincin.length - 1; j++) {
          const r0 = awalG + 1 + j * (SEGMEN_G + 1);
          const r1 = r0 + SEGMEN_G + 1;
          for (let k = 0; k < SEGMEN_G; k++) {
            idxTanah.push(r0 + k, r1 + k + 1, r1 + k, r0 + k, r0 + k + 1, r1 + k + 1);
          }
        }
      }
    }
  }
  const geoTanah = new THREE.BufferGeometry();
  geoTanah.setAttribute('position', new THREE.Float32BufferAttribute(posTanah, 3));
  geoTanah.setAttribute('color', new THREE.Float32BufferAttribute(colTanah, 3));
  geoTanah.setAttribute('uv', new THREE.Float32BufferAttribute(uvTanah, 2));
  geoTanah.setIndex(idxTanah);
  if (typeof geoTanah.translate === 'function') geoTanah.translate(-PUSAT_KEBUN.x, 0, -PUSAT_KEBUN.z);
  if (typeof geoTanah.computeVertexNormals === 'function') geoTanah.computeVertexNormals();
  const meshTanah = new THREE.Mesh(geoTanah,
    new THREE.MeshLambertMaterial({ vertexColors: true }));
  meshTanah.frustumCulled = false;
  tandaiLOD(meshTanah);
  grup.add(meshTanah);

  // --- InstancedMesh semak per varian ---------------------------------------
  const tekstur = _teksturDaunTeh(THREE);
  const matSemak = new THREE.MeshLambertMaterial({ color: 0xe6f2de, vertexColors: true, emissive: 0x47563d, emissiveIntensity: 0.82 });
  if (tekstur) { matSemak.map = tekstur; matSemak.emissiveMap = tekstur; }
  const bantu = new THREE.Object3D();
  if (bantu.rotation) bantu.rotation.order = 'YXZ';
  const warnaInst = typeof THREE.Color === 'function' ? new THREE.Color() : null;
  let totalInstance = 0, drawCall = 1; // mesh tanah
  const geoVarian = [];
  for (let v = 0; v < ATURAN_KEBUN_TEH.varian; v++) {
    const geo = buatGeometriSemakTeh(THREE, 3 + v * 7);
    geoVarian.push(geo);
    const daftar = perVarian[v];
    if (!daftar.length) continue;
    const m = new THREE.InstancedMesh(geo, matSemak, daftar.length);
    daftar.forEach((d, i) => {
      bantu.position.set(d.x - PUSAT_KEBUN.x, d.y, d.z - PUSAT_KEBUN.z);
      bantu.rotation.set(d.miringX, d.yaw, d.miringZ);
      bantu.scale.set(d.skalaX, d.skalaY, d.skalaZ);
      bantu.updateMatrix();
      m.setMatrixAt(i, bantu.matrix);
      if (warnaInst && typeof m.setColorAt === 'function') {
        m.setColorAt(i, warnaInst.setHex(d.tint));
      }
    });
    if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    tandaiLOD(m);
    grup.add(m);
    totalInstance += daftar.length;
    drawCall++;
  }

  // Lapisan kartu daun nyata di permukaan atas + sisi hedge: siluet organik
  // berbulu daun. Satu InstancedMesh, 14 kartu per semak (rapat di atas).
  let jumlahKartuDaun = 0;
  {
    const teksturKartu = _teksturKartuDaunTeh(THREE);
    const semuaSemak = perVarian[0].concat(perVarian[1], perVarian[2]);
    if (teksturKartu && semuaSemak.length && typeof THREE.PlaneGeometry === 'function') {
      const KARTU_PER_SEMAK = 14;
      const geoKartu = new THREE.PlaneGeometry(0.32, 0.25);
      const matKartu = new THREE.MeshLambertMaterial({
        color: 0xe6f2de,
        map: teksturKartu, emissiveMap: teksturKartu,
        emissive: 0x2e4c27, emissiveIntensity: 0.70,
        alphaTest: 0.42, side: THREE.DoubleSide
      });
      const mKartu = new THREE.InstancedMesh(
        geoKartu, matKartu, semuaSemak.length * KARTU_PER_SEMAK);
      let ki = 0;
      for (const d of semuaSemak) {
        const cosY = Math.cos(d.yaw), sinY = Math.sin(d.yaw);
        for (let k = 0; k < KARTU_PER_SEMAK; k++) {
          const diSisi = k >= 9;
          const sisi = k % 2 === 0 ? -1 : 1;
          const lx = (acak() - 0.5) * (diSisi ? 1.35 : 1.45) * d.skalaX;
          const lz = diSisi ? sisi * 0.54 * d.skalaZ
                            : (acak() - 0.5) * 0.80 * d.skalaZ;
          const ly = diSisi ? (0.64 + acak() * 0.30) * d.skalaY
                            : (0.98 + acak() * 0.09) * d.skalaY;
          bantu.position.set(
            d.x + lx * cosY + lz * sinY - PUSAT_KEBUN.x,
            d.y + ly,
            d.z - lx * sinY + lz * cosY - PUSAT_KEBUN.z);
          if (diSisi) {
            bantu.rotation.set((acak() - 0.5) * 0.5,
              d.yaw + (sisi > 0 ? 0 : Math.PI) + (acak() - 0.5) * 0.8,
              (acak() - 0.5) * 0.6);
          } else {
            bantu.rotation.set(-Math.PI / 2 + (acak() - 0.5) * 0.9,
              acak() * Math.PI * 2, (acak() - 0.5) * 0.5);
          }
          const sk = 0.8 + acak() * 0.55;
          bantu.scale.set(sk, sk, sk);
          bantu.updateMatrix();
          mKartu.setMatrixAt(ki, bantu.matrix);
          if (warnaInst && typeof mKartu.setColorAt === 'function') {
            mKartu.setColorAt(ki, warnaInst.setHex(
              ATURAN_KEBUN_TEH.paletTint[Math.floor(acak() * ATURAN_KEBUN_TEH.paletTint.length)]));
          }
          ki++;
        }
      }
      jumlahKartuDaun = ki;
      if (mKartu.instanceMatrix) mKartu.instanceMatrix.needsUpdate = true;
      if (mKartu.instanceColor) mKartu.instanceColor.needsUpdate = true;
      mKartu.frustumCulled = false;
      tandaiLOD(mKartu);
      grup.add(mKartu);
      drawCall++;
    }
  }

  // Pucuk muda TIDAK lagi klaster kerucut terpisah (tampil segitiga pucat
  // tersebar seperti tenda kecil); pucuk tegak terang sudah ada di tekstur
  // rumpun daun permukaan atas hedge.

  // --- Pohon peneduh (batang bercabang + tajuk klaster, 2 draw call) -------
  if (titikPeneduh.length && typeof THREE.SphereGeometry === 'function') {
    // Batang bercabang: balok merged dari pangkal ke cabang-cabang tajuk
    const kayuPeneduh = _pembuatKayuTeh();
    kayuPeneduh.balok([0, -0.2, 0], [0.10, 2.1, 0.05], 0.34, 0.34, 0x6b4a31);
    kayuPeneduh.balok([0.10, 2.0, 0.05], [-0.85, 3.05, 0.30], 0.17, 0.17, 0x6b4a31);
    kayuPeneduh.balok([0.10, 2.1, 0.05], [0.95, 3.20, -0.25], 0.17, 0.17, 0x755233);
    kayuPeneduh.balok([0.10, 2.05, 0.05], [0.15, 3.45, 0.75], 0.15, 0.15, 0x6b4a31);
    kayuPeneduh.balok([0.10, 1.95, 0.05], [-0.35, 3.30, -0.80], 0.15, 0.15, 0x755233);
    kayuPeneduh.balok([-0.45, 2.65, 0.18], [-1.25, 3.45, 0.55], 0.10, 0.10, 0x6b4a31);
    kayuPeneduh.balok([0.55, 2.75, -0.12], [1.35, 3.55, -0.45], 0.10, 0.10, 0x755233);
    const geoBatang = new THREE.BufferGeometry();
    geoBatang.setAttribute('position', new THREE.Float32BufferAttribute(kayuPeneduh.pos, 3));
    geoBatang.setAttribute('color', new THREE.Float32BufferAttribute(kayuPeneduh.col, 3));
    geoBatang.setAttribute('uv', new THREE.Float32BufferAttribute(kayuPeneduh.uv, 2));
    geoBatang.setIndex(kayuPeneduh.idx);
    if (typeof geoBatang.computeVertexNormals === 'function') geoBatang.computeVertexNormals();
    const mBatang = new THREE.InstancedMesh(geoBatang,
      new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x9a7a5c }),
      titikPeneduh.length);
    // Tajuk: 6 klaster daun bertumpuk tidak beraturan (bukan bola lolipop),
    // tiap klaster terdisplace noise + gradasi warna + tekstur daun.
    const klaster = [
      [0, 0.55, 0, 1.45], [-1.05, 0.05, 0.35, 1.05], [1.10, 0.15, -0.30, 1.10],
      [0.15, 0.30, 0.95, 0.95], [-0.30, 0.25, -0.95, 1.00], [0.45, 1.05, 0.25, 0.90]
    ];
    const posC = [], colC = [], uvC = [], idxC = [];
    const gelapT = [0.52, 0.62, 0.52], terangT = [0.98, 1.0, 0.92];
    klaster.forEach(([ox, oy, oz, r], ki) => {
      const bola = new THREE.SphereGeometry(r, 12, 9);
      const bp = bola.attributes.position, bu = bola.attributes.uv;
      const awalV = posC.length / 3;
      for (let i = 0; i < bp.count; i++) {
        const vx = bp.getX(i), vy = bp.getY(i), vz = bp.getZ(i);
        const n = 1 + _noiseTeh(vx * 1.6 + ki * 3, vy * 1.6, vz * 1.6, 21 + ki) * 0.16;
        posC.push(ox + vx * n, oy + vy * n * 0.80, oz + vz * n);
        const c = _campurWarnaTeh(gelapT, terangT,
          Math.min(1, Math.max(0, (oy + vy) / 2.2 * 0.5 + 0.5)));
        colC.push(c[0], c[1], c[2]);
        uvC.push(bu ? ((bu.getX(i) * 2.2) % 1) * 0.5 : 0, bu ? bu.getY(i) * 2.2 : 0); // separuh daun atlas
      }
      const bi = bola.index ? bola.index.array : null;
      if (bi) for (let i = 0; i < bi.length; i++) idxC.push(awalV + bi[i]);
    });
    const geoTajuk = new THREE.BufferGeometry();
    geoTajuk.setAttribute('position', new THREE.Float32BufferAttribute(posC, 3));
    geoTajuk.setAttribute('color', new THREE.Float32BufferAttribute(colC, 3));
    geoTajuk.setAttribute('uv', new THREE.Float32BufferAttribute(uvC, 2));
    geoTajuk.setIndex(idxC);
    if (typeof geoTajuk.computeVertexNormals === 'function') geoTajuk.computeVertexNormals();
    const matTajuk = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2e4c27, emissiveIntensity: 0.70 });
    if (tekstur) { matTajuk.map = tekstur; matTajuk.emissiveMap = tekstur; }
    const mTajuk = new THREE.InstancedMesh(geoTajuk, matTajuk, titikPeneduh.length);
    if (typeof pasangDaunKartu === 'function') pasangDaunKartu(THREE, mTajuk, 420);
    titikPeneduh.forEach(([x, z], i) => {
      const y = tinggiPeta(x, z) - 0.05;
      const s = 0.9 + acak() * 0.45;
      bantu.position.set(x - PUSAT_KEBUN.x, y, z - PUSAT_KEBUN.z);
      bantu.rotation.set(0, acak() * 6.28, 0);
      bantu.scale.set(s, s, s);
      bantu.updateMatrix();
      mBatang.setMatrixAt(i, bantu.matrix);
      bantu.position.set(x - PUSAT_KEBUN.x, y + 2.9 * s, z - PUSAT_KEBUN.z);
      bantu.updateMatrix();
      mTajuk.setMatrixAt(i, bantu.matrix);
    });
    for (const m of [mBatang, mTajuk]) {
      if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true;
      m.frustumCulled = false;
      tandaiLOD(m);
      grup.add(m);
      drawCall++;
    }
  }

  // --- Mesh boardwalk merged + kolisi --------------------------------------
  const kolisiBoardwalk = [];
  let statistikBoardwalk = null;
  {
    const kayu = _pembuatKayuTeh();
    const S = sampelBoardwalk;
    const nS = S.length;
    const titikSisi = (s, sisi, dy) => [
      s.x + s.nx * sisi * (s.lebar / 2), s.y + dy, s.z + s.nz * sisi * (s.lebar / 2)];
    // Ribbon dek: permukaan atas + rok samping (ketebalan papan)
    {
      const awal = kayu.pos.length / 3;
      const warnaDek = [1, 1, 1].map(v => Math.pow(v, 2.2));
      for (let i = 0; i < nS; i++) {
        const s = S[i];
        const nada = 0.90 + 0.10 * (0.5 + 0.5 * _noiseTeh(s.jarak * 0.7, 3, 0, 8));
        for (const [sisi, dy] of [[-1, 0], [1, 0], [-1, -0.14], [1, -0.14]]) {
          const p = titikSisi(s, sisi, dy);
          kayu.pos.push(p[0], p[1], p[2]);
          const gelap = dy < 0 ? 0.55 : 1;
          kayu.col.push(warnaDek[0] * nada * gelap, warnaDek[1] * nada * gelap,
            warnaDek[2] * nada * gelap);
          kayu.uv.push(s.jarak / 1.6, sisi < 0 ? 0 : 1);
        }
      }
      for (let i = 0; i < nS - 1; i++) {
        const a = awal + i * 4, b = awal + (i + 1) * 4;
        kayu.idx.push(a, a + 1, b, a + 1, b + 1, b);          // atas
        kayu.idx.push(a + 2, a, b, a + 2, b, b + 2);          // rok kiri
        kayu.idx.push(a + 1, a + 3, b + 3, a + 1, b + 3, b + 1); // rok kanan
      }
    }
    const warnaTiang = 0x8a6844, warnaPagar = 0x9a764e, warnaBalok = 0x7d5c3a;
    // Gelagar memanjang di bawah kedua tepi dek
    for (const sisi of [-1, 1]) {
      for (let i = 1; i < nS; i++) {
        const a = S[i - 1], b = S[i];
        kayu.balok(
          [a.x + a.nx * sisi * (a.lebar / 2 - 0.16), a.y - 0.22, a.z + a.nz * sisi * (a.lebar / 2 - 0.16)],
          [b.x + b.nx * sisi * (b.lebar / 2 - 0.16), b.y - 0.22, b.z + b.nz * sisi * (b.lebar / 2 - 0.16)],
          0.17, 0.11, warnaBalok);
      }
    }
    // Tiang berpasangan + balok melintang + penyangga diagonal tiap ±3,3 m
    for (let i = 2; i < nS - 2; i += 3) {
      const s = S[i];
      if (s.y - s.tanah < 0.5) continue;
      for (const sisi of [-1, 1]) {
        const px = s.x + s.nx * sisi * (s.lebar / 2 - 0.20);
        const pz = s.z + s.nz * sisi * (s.lebar / 2 - 0.20);
        const tanahTiang = tinggiPeta(px, pz);
        kayu.kotak(px, (tanahTiang - 0.25 + s.y - 0.14) / 2, pz, s.tx, s.tz,
          0.15, (s.y - 0.14) - (tanahTiang - 0.25), 0.15, warnaTiang);
        kolisiBoardwalk.push({
          x: px, yMin: tanahTiang - 0.25, z: pz, w: 0.20, h: s.y - tanahTiang,
          d: 0.20, rotY: Math.atan2(-s.tz, s.tx), kategori: 'objek'
        });
        // Penyangga diagonal dari tiang ke gelagar di depan/belakang
        for (const arah of [-1, 1]) {
          const t = S[Math.max(0, Math.min(nS - 1, i + arah * 2))];
          kayu.balok(
            [px, tanahTiang + (s.y - tanahTiang) * 0.38, pz],
            [t.x + t.nx * sisi * (t.lebar / 2 - 0.16), t.y - 0.26,
             t.z + t.nz * sisi * (t.lebar / 2 - 0.16)],
            0.09, 0.09, warnaBalok);
        }
      }
      kayu.balok(
        [s.x - s.nx * (s.lebar / 2 - 0.1), s.y - 0.30, s.z - s.nz * (s.lebar / 2 - 0.1)],
        [s.x + s.nx * (s.lebar / 2 - 0.1), s.y - 0.30, s.z + s.nz * (s.lebar / 2 - 0.1)],
        0.13, 0.12, warnaBalok);
    }
    // Pagar rendah kedua sisi (rel atas + rel tengah + tiang pagar),
    // berhenti di zona tangga ujung.
    for (const sisi of [-1, 1]) {
      for (let i = 1; i < nS; i++) {
        if (i < 3 || i > nS - 4) continue; // mulut tangga terbuka
        const a = S[i - 1], b = S[i];
        if (a.y - a.tanah < 0.85 || b.y - b.tanah < 0.85) continue;
        for (const tinggiRel of [0.58, 0.32]) {
          kayu.balok(
            [a.x + a.nx * sisi * (a.lebar / 2 - 0.07), a.y + tinggiRel,
             a.z + a.nz * sisi * (a.lebar / 2 - 0.07)],
            [b.x + b.nx * sisi * (b.lebar / 2 - 0.07), b.y + tinggiRel,
             b.z + b.nz * sisi * (b.lebar / 2 - 0.07)],
            0.07, 0.10, warnaPagar);
        }
      }
      for (let i = 3; i < nS - 3; i += 2) {
        const s = S[i];
        if (s.y - s.tanah < 0.85) continue;
        kayu.kotak(s.x + s.nx * sisi * (s.lebar / 2 - 0.07), s.y + 0.29,
          s.z + s.nz * sisi * (s.lebar / 2 - 0.07), s.tx, s.tz,
          0.08, 0.58, 0.08, warnaPagar);
      }
    }
    // Tangga turun di kedua ujung (6 anak tangga ke tanah)
    for (const ujung of [0, 1]) {
      const s = ujung ? S[nS - 1] : S[0];
      const keluar = ujung ? 1 : -1;
      const ox = s.tx * keluar, oz = s.tz * keluar;
      const kakiX = s.x + ox * 2.3, kakiZ = s.z + oz * 2.3;
      const tanahKaki = tinggiPeta(kakiX, kakiZ);
      const jumlahAnak = 6;
      for (let k = 1; k <= jumlahAnak; k++) {
        const f = k / (jumlahAnak + 0.5);
        const cx = s.x + ox * (0.25 + k * 0.34);
        const cz = s.z + oz * (0.25 + k * 0.34);
        const atasY = s.y + (tanahKaki + 0.10 - s.y) * f;
        kayu.kotak(cx, atasY - 0.05, cz, s.tx, s.tz, 0.38, 0.10, 1.7, warnaPagar);
        kolisiBoardwalk.push({
          x: cx, yMin: atasY - 0.10, z: cz, w: 0.42, h: 0.10, d: 1.7,
          rotY: Math.atan2(-s.tz, s.tx), kategori: 'lantai'
        });
        // Tiang penyangga tangga
        if (k === 3 || k === 6) {
          for (const sisi of [-1, 1]) {
            const px = cx + s.nx * sisi * 0.72, pz = cz + s.nz * sisi * 0.72;
            const tt = tinggiPeta(px, pz);
            if (atasY - tt > 0.25) {
              kayu.kotak(px, (tt - 0.2 + atasY - 0.1) / 2, pz, s.tx, s.tz,
                0.13, (atasY - 0.1) - (tt - 0.2), 0.13, warnaTiang);
            }
          }
        }
      }
      // Pijakan penghubung: menutup celah anak tangga teratas ke dek
      kolisiBoardwalk.push({
        x: s.x + ox * 0.22, yMin: s.y - 0.22, z: s.z + oz * 0.22,
        w: 0.62, h: 0.12, d: 1.7,
        rotY: Math.atan2(-s.tz, s.tx), kategori: 'lantai'
      });
      kayu.kotak(s.x + ox * 0.22, s.y - 0.16, s.z + oz * 0.22,
        s.tx, s.tz, 0.62, 0.12, 1.7, warnaPagar);
      // Pegangan tangga miring kedua sisi
      for (const sisi of [-1, 1]) {
        kayu.balok(
          [s.x + s.nx * sisi * 0.82, s.y + 0.58, s.z + s.nz * sisi * 0.82],
          [kakiX + s.nx * sisi * 0.82, tanahKaki + 0.75, kakiZ + s.nz * sisi * 0.82],
          0.07, 0.10, warnaPagar);
      }
    }
    const geoBoardwalk = new THREE.BufferGeometry();
    geoBoardwalk.setAttribute('position', new THREE.Float32BufferAttribute(kayu.pos, 3));
    geoBoardwalk.setAttribute('color', new THREE.Float32BufferAttribute(kayu.col, 3));
    geoBoardwalk.setAttribute('uv', new THREE.Float32BufferAttribute(kayu.uv, 2));
    geoBoardwalk.setIndex(kayu.idx);
    if (typeof geoBoardwalk.translate === 'function') {
      geoBoardwalk.translate(-PUSAT_KEBUN.x, 0, -PUSAT_KEBUN.z);
    }
    if (typeof geoBoardwalk.computeVertexNormals === 'function') {
      geoBoardwalk.computeVertexNormals();
    }
    const matBoardwalk = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a341e, emissiveIntensity: 0.55 });
    const teksturKayu = _teksturKayuTeh(THREE);
    if (teksturKayu) { matBoardwalk.map = teksturKayu; matBoardwalk.emissiveMap = teksturKayu; }
    const meshBoardwalk = new THREE.Mesh(geoBoardwalk, matBoardwalk);
    meshBoardwalk.frustumCulled = false;
    tandaiLOD(meshBoardwalk);
    grup.add(meshBoardwalk);
    drawCall++;

    // Kolisi dek (lantai bisa dinaiki) + pagar, per ±3,3 m
    // Kotak dek rapat (tiap 2 sampel, tumpang tindih) sampai ujung dek:
    // kotak tiap 3 sampel menyisakan celah lantai di ujung selatan.
    for (let i = 0; i < nS - 1; i++) {
      const a = S[i], b = S[i + 1];
      const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
      const yAtas = (a.y + b.y) / 2 + 0.03, yBawah = Math.min(a.y, b.y) - 0.16;
      const panjangSeg = Math.hypot(b.x - a.x, b.z - a.z) + 0.95;
      const rotY = Math.atan2(-(b.z - a.z), b.x - a.x);
      kolisiBoardwalk.push({
        x: cx, yMin: yBawah, z: cz, w: panjangSeg, h: yAtas - yBawah,
        d: Math.max(a.lebar, b.lebar), rotY, kategori: 'lantai'
      });
    }
    // Kolisi pagar berupa kubus kecil rapat: kotak panjang berputar
    // diaproksimasi AABB oleh dorongKeluarKolisi3D dan menutup jalur dek
    // diagonal. Kubus 0,20 m aman dari aproksimasi itu.
    for (let i = 3; i < nS - 4; i++) {
      const a = S[i], b = S[i + 1];
      for (const f of [0, 0.5]) {
        const cx = a.x + (b.x - a.x) * f, cz = a.z + (b.z - a.z) * f;
        const cy = a.y + (b.y - a.y) * f;
        const tanah = a.tanah + (b.tanah - a.tanah) * f;
        if (cy - tanah < 0.85) continue;
        const lebar = Math.max(a.lebar, b.lebar);
        for (const sisi of [-1, 1]) {
          kolisiBoardwalk.push({
            x: cx + a.nx * sisi * (lebar / 2 - 0.07),
            yMin: cy, z: cz + a.nz * sisi * (lebar / 2 - 0.07),
            w: 0.20, h: 0.58, d: 0.20, rotY: 0, kategori: 'objek'
          });
        }
      }
    }
    // Daftarkan ke kolisi peta besar sekali saja (dek bisa dinaiki pemain)
    if (opsi.kolisiBoardwalk && !_KOLISI_BOARDWALK_TEH_SUDAH &&
        typeof tambahKolisi3D === 'function') {
      for (const k of kolisiBoardwalk) {
        tambahKolisi3D(k.x, k.yMin, k.z, k.w, k.h, k.d,
          { rotY: k.rotY, kategori: k.kategori });
      }
      _KOLISI_BOARDWALK_TEH_SUDAH = true;
    }
    let minRuangBebas = Infinity, maksKemiringan = 0;
    for (let i = 0; i < nS; i++) {
      // Ruang bebas dek di atas permukaan hedge (±1,15 m di atas tanah)
      minRuangBebas = Math.min(minRuangBebas, S[i].y - (S[i].tanah + 1.15));
      if (i > 0) {
        maksKemiringan = Math.max(maksKemiringan,
          Math.abs(S[i].y - S[i - 1].y) / Math.max(0.01, S[i].jarak - S[i - 1].jarak));
      }
    }
    statistikBoardwalk = {
      panjang: S[nS - 1].jarak,
      sampel: nS,
      segitiga: kayu.idx.length / 3,
      minRuangBebasDiAtasHedge: minRuangBebas,
      maksKemiringanDek: maksKemiringan,
      jumlahKolisi: kolisiBoardwalk.length,
      sampelJalur: S
    };
  }

  return {
    instance: totalInstance,
    pucuk: 0, // pucuk dari tekstur, tanpa klaster kerucut
    kartuDaun: jumlahKartuDaun,
    strukturSemak: geoVarian.map(g => g.userData),
    baris: barisTanam.length,
    segmen: barisTanam.reduce((n, b) => n + b.segmen.length, 0),
    tiang: jumlahTiang,
    peneduh: titikPeneduh.length,
    drawCall,
    sampelTanam,
    barisDaftar,
    materialSemak: matSemak,
    teksturDaun: tekstur,
    geometriVarian: geoVarian,
    boardwalk: statistikBoardwalk,
    kolisiBoardwalk
  };
}
