// ===========================================================================
// KEBUN TEH PROCEDURAL (dunia/kebun_teh.js)
// - Semak teh terpangkas: profil meja rata membulat, sisi melengkung turun,
//   permukaan terdisplace noise multi-oktaf (3 varian benih berbeda).
// - Tekstur canvas gugus daun teh + vertex color gradasi vertikal
//   (atas terang matahari, bawah/sela gelap) + tint per instance.
// - Baris tanam ditelusur mengikuti garis kontur terrain (marching tegak
//   lurus gradien + koreksi ketinggian), bukan grid lurus menembus lereng.
// - Guludan tanah cokelat, jalan setapak petak, parit drainase, pucuk muda,
//   pohon peneduh, dan tiang penanda petak — semua instanced/merged,
//   total <= 7 draw call untuk seluruh kebun.
// ===========================================================================

const ATURAN_KEBUN_TEH = {
  wilayah: { xMin: -100, xMaks: 30, zMin: 148, zMaks: 238 },
  bedaKontur: 0.62,          // beda ketinggian antar baris kontur (m)
  jarakTanam: 1.55,          // jarak antar semak sepanjang baris (m)
  jarakBarisMaks: 2.15,      // baris pengisi paralel bila kontur terlalu renggang
  barisJalanSetiap: 8,       // tiap N baris kontur jadi jalan setapak petak
  varian: 3,
  paletTint: [0xffffff, 0xeef7e2, 0xdff0cf, 0xf6fbe9, 0xe2f2d8, 0xcfe8bd, 0xf1f8df]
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

// Geometri satu semak teh terpangkas: cincin profil superellipse-ish
// sepanjang sumbu X (arah baris), atas rata membulat, ujung menyempit.
function buatGeometriSemakTeh(THREE, benih) {
  // Profil penampang (z, y): bawah -> sisi -> bahu -> meja pangkas rata -> turun
  const profil = [
    [-0.50, 0.00], [-0.58, 0.20], [-0.57, 0.46], [-0.47, 0.69],
    [-0.31, 0.83], [-0.12, 0.88], [0.12, 0.88], [0.31, 0.83],
    [0.47, 0.69], [0.57, 0.46], [0.58, 0.20], [0.50, 0.00], [0.00, -0.05]
  ];
  const NP = profil.length;
  const NX = 9;                // segmen sepanjang semak
  const panjang = 1.65;
  const pos = [], col = [], uv = [], idx = [];
  const gelap = _rgbTeh(0x14351a), tengah = _rgbTeh(0x2c6428),
        terang = _rgbTeh(0x5da244), pucuk = _rgbTeh(0x9ed36a);
  for (let ix = 0; ix <= NX; ix++) {
    const fx = ix / NX;
    const x = (fx - 0.5) * panjang;
    // Ujung semak menyempit halus agar antar semak menyatu seperti hedge
    const taper = 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, Math.max(0, fx * 1.15 - 0.075)));
    for (let ip = 0; ip < NP; ip++) {
      let [pz, py] = profil[ip];
      pz *= taper;
      py = py > 0 ? py * (0.78 + 0.22 * taper) : py;
      const n = _noiseTeh(x * 1.6, py * 1.8, pz * 1.6, benih + ip * 0.13);
      const n2 = _noiseTeh(x * 3.4 + 9, py * 3.0, pz * 3.4, benih * 2.7);
      // Displace keluar dari sumbu tengah semak, lebih kuat di sisi/bahu
      const arahZ = pz === 0 ? 0 : Math.sign(pz);
      let z = pz + arahZ * (n * 0.045 + n2 * 0.02) * (py > 0.05 ? 1 : 0.3);
      let y = py + (py > 0.6 ? n * 0.028 : n * 0.015);
      // Meja pangkas: permukaan atas diratakan, hanya riak daun kecil
      if (y > 0.80) y = 0.80 + (y - 0.80) * 0.42 + Math.max(0, n2) * 0.018;
      pos.push(x + n2 * 0.012, y, z);
      uv.push(fx * 2.6, ip / NP * 1.6);
      const tY = Math.min(1, Math.max(0, y / 0.88));
      let c = tY < 0.55
        ? _campurWarnaTeh(gelap, tengah, tY / 0.55)
        : _campurWarnaTeh(tengah, terang, (tY - 0.55) / 0.45);
      if (y > 0.76 && n > 0.42) c = _campurWarnaTeh(c, pucuk, 0.55); // pucuk muda
      const redup = 0.88 + 0.12 * (n * 0.5 + 0.5);
      col.push(c[0] * redup, c[1] * redup, c[2] * redup);
    }
  }
  for (let ix = 0; ix < NX; ix++) {
    for (let ip = 0; ip < NP; ip++) {
      const a = ix * NP + ip, b = ix * NP + (ip + 1) % NP;
      const c = (ix + 1) * NP + ip, d = (ix + 1) * NP + (ip + 1) % NP;
      idx.push(a, c, b, b, c, d);
    }
  }
  // Tutup kedua ujung dengan kipas ke titik tengah ujung
  for (const sisi of [0, 1]) {
    const cx = (sisi ? 0.5 : -0.5) * (panjang + 0.10);
    const pusat = pos.length / 3;
    pos.push(cx, 0.40, 0);
    uv.push(sisi * 2.6, 0.8);
    const c = _campurWarnaTeh(gelap, tengah, 0.6);
    col.push(c[0], c[1], c[2]);
    const awal = sisi ? NX * NP : 0;
    for (let ip = 0; ip < NP; ip++) {
      const a = awal + ip, b = awal + (ip + 1) % NP;
      if (sisi) idx.push(pusat, a, b); else idx.push(pusat, b, a);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  if (typeof geo.computeVertexNormals === 'function') geo.computeVertexNormals();
  return geo;
}

// Tekstur canvas gugus daun teh: daun elips kecil berlapis di atas dasar gelap
function _teksturDaunTeh(THREE) {
  try {
    if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx || typeof ctx.ellipse !== 'function' || typeof ctx.save !== 'function' ||
        typeof ctx.translate !== 'function' || typeof ctx.rotate !== 'function') return null;
    let benih = 1234567;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = '#1c4520';
    ctx.fillRect(0, 0, 256, 256);
    const warnaDaun = ['#265c26', '#2f6e2b', '#3a8232', '#47963c', '#57a848', '#6cbb52'];
    for (let lapis = 0; lapis < 3; lapis++) {
      const jumlah = 420 - lapis * 90;
      for (let i = 0; i < jumlah; i++) {
        const x = acak() * 256, y = acak() * 256;
        const p = 7 + acak() * 9, l = p * (0.36 + acak() * 0.16);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(acak() * Math.PI * 2);
        ctx.fillStyle = warnaDaun[Math.min(warnaDaun.length - 1,
          Math.floor(lapis * 1.6 + acak() * 3))];
        ctx.beginPath();
        ctx.ellipse(0, 0, p / 2, l / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tulang daun tengah terang tipis
        ctx.strokeStyle = 'rgba(190,230,150,0.35)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-p / 2 + 1, 0);
        ctx.lineTo(p / 2 - 1, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
    // Pucuk muda hijau terang menyebar
    for (let i = 0; i < 130; i++) {
      const x = acak() * 256, y = acak() * 256;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(acak() * Math.PI * 2);
      ctx.fillStyle = acak() > 0.5 ? '#a8dc72' : '#8fce5e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.4, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    if (THREE.RepeatWrapping !== undefined) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    tex.needsUpdate = true;
    return tex;
  } catch (e) {
    return null;
  }
}

function buatKebunTeh(THREE, grup, opsi) {
  const tinggiAsli = opsi.tinggiPeta;
  const jauhDariJalan = opsi.jauhDariJalan || (() => true);
  const acak = opsi.acak;
  const W = ATURAN_KEBUN_TEH.wilayah;
  // Cache grid ketinggian 2 m + interpolasi bilinear: penelusuran kontur dan
  // ribbon tanah memanggil tinggi ribuan kali, tinggiPeta asli terlalu mahal.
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
  const terlarang = (x, z) =>
    !jauhDariJalan(x, z, 1.1) || Math.hypot(x + 40, z - 175) < 5.5; // jalan + gubuk

  // --- Telusur baris kontur -------------------------------------------------
  // Seed dicari di grid, lalu marching tegak lurus gradien sambil dikoreksi
  // kembali ke ketinggian target baris, sehingga baris melengkung mengikuti
  // kontur lereng dan ketinggian sepanjang baris nyaris konstan.
  const barisDaftar = [];   // {target, jalanSetapak, segmen: [[x,z],...][]}
  const selTerpakai = new Set();
  const kunciSel = (x, z) => Math.round(x / 2.6) + ':' + Math.round(z / 2.6);
  let indeksBaris = 0;
  for (let target = 2.3; target <= 13.4; target += ATURAN_KEBUN_TEH.bedaKontur, indeksBaris++) {
    const baris = {
      target,
      jalanSetapak: indeksBaris > 0 && indeksBaris % ATURAN_KEBUN_TEH.barisJalanSetiap === 0,
      segmen: []
    };
    for (let sx = W.xMin; sx <= W.xMaks; sx += 3.2) {
      for (let sz = W.zMin; sz <= W.zMaks; sz += 3.2) {
        if (Math.abs(tinggiPeta(sx, sz) - target) > 0.10) continue;
        if (selTerpakai.has(kunciSel(sx, sz)) || terlarang(sx, sz)) continue;
        // Telusur dua arah dari seed
        const gabung = [];
        for (const arahAwal of [1, -1]) {
          let x = sx, z = sz;
          const titik = arahAwal === 1 ? [[x, z]] : [];
          for (let langkah = 0; langkah < 240; langkah++) {
            const [gx, gz] = gradien(x, z);
            const gMag = Math.hypot(gx, gz);
            if (gMag < 0.015 || gMag > 0.95) break;
            // Arah kontur = tegak lurus gradien
            let dx = (-gz / gMag) * arahAwal, dz = (gx / gMag) * arahAwal;
            x += dx * ATURAN_KEBUN_TEH.jarakTanam;
            z += dz * ATURAN_KEBUN_TEH.jarakTanam;
            // Koreksi kembali ke ketinggian target sepanjang gradien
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

  // Baris pengisi paralel: di lereng landai jarak antar kontur bisa >6 m,
  // jadi tambahkan baris sejajar bergeser menuruni lereng mengikuti lengkung
  // baris kontur induknya sampai jarak baris wajar (~2,15 m).
  const barisTanam = [];
  for (const baris of barisDaftar) {
    const entri = { jalanSetapak: baris.jalanSetapak, segmen: [...baris.segmen] };
    if (!baris.jalanSetapak) {
      for (const segmen of baris.segmen) {
        // Perkiraan jarak horizontal ke kontur berikutnya dari kemiringan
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
            if (!diWilayah(ox, oz) || terlarang(ox, oz) || tinggiPeta(ox, oz) < 1.1) {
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

  // Parit drainase menuruni lereng (celah tanam + strip gelap)
  const paritX = z => [-70 + 6 * Math.sin(z * 0.030), -16 + 5 * Math.sin(z * 0.025 + 1.0)];
  const diParit = (x, z) => paritX(z).some(px => Math.abs(x - px) < 1.05);

  // --- Kumpulkan instance semak --------------------------------------------
  const perVarian = [[], [], []];
  const pucukDaftar = [];
  const sampelTanam = [];
  for (const baris of barisTanam) {
    if (baris.jalanSetapak) continue;
    for (const segmen of baris.segmen) {
      for (let i = 0; i < segmen.length; i++) {
        let [x, z] = segmen[i];
        // Jitter posisi tanam agar tidak terlihat stempel grid
        x += (acak() - 0.5) * 0.34;
        z += (acak() - 0.5) * 0.34;
        if (diParit(x, z) || terlarang(x, z)) continue;
        const h = tinggiAsli(x, z);
        if (h < 1.1) continue;
        const [gx, gz] = gradien(x, z);
        if (Math.hypot(gx, gz) > 0.95) continue;
        // Kerapatan menipis di tepi petak
        const jarakTepi = Math.min(x - W.xMin, W.xMaks - x, z - W.zMin, W.zMaks - z);
        if (jarakTepi < 6 && acak() > 0.18 + 0.82 * (jarakTepi / 6)) continue;
        // Arah baris dari tetangga segmen
        const a = segmen[Math.max(0, i - 1)], b = segmen[Math.min(segmen.length - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1];
        const tMag = Math.hypot(tx, tz) || 1;
        tx /= tMag; tz /= tMag;
        const yaw = Math.atan2(-tz, tx) + (acak() - 0.5) * 0.10;
        const skala = 0.86 + acak() * 0.34;
        const skalaY = skala * (0.88 + acak() * 0.30);
        const y = h - 0.06; // pangkal duduk di guludan, tidak melayang
        const varian = Math.floor(acak() * ATURAN_KEBUN_TEH.varian) % ATURAN_KEBUN_TEH.varian;
        perVarian[varian].push({
          x, y, z, yaw, skala, skalaY,
          miringZ: Math.atan(gx * tx + gz * tz) * 0.45,
          miringX: -Math.atan(-gx * tz + gz * tx) * 0.45,
          tint: ATURAN_KEBUN_TEH.paletTint[Math.floor(acak() * ATURAN_KEBUN_TEH.paletTint.length)]
        });
        if (sampelTanam.length < 4000) sampelTanam.push([x, y, z, h]);
        // Klaster pucuk muda di permukaan atas sebagian semak
        if (acak() < 0.38) {
          const geser = (acak() - 0.5) * 0.9;
          pucukDaftar.push({
            x: x + tx * geser, y: y + 0.86 * skalaY, z: z + tz * geser,
            yaw: acak() * 6.28, skala: 0.8 + acak() * 0.7
          });
        }
      }
    }
  }

  // --- Mesh tanah: guludan + jalan setapak + parit + tiang penanda --------
  const posTanah = [], colTanah = [], uvTanah = [], idxTanah = [];
  const tambahRibbon = (titik, lebar, angkatTepi, angkatTengah, warna, variasi) => {
    if (titik.length < 2) return;
    const awal = posTanah.length / 3;
    const dasar = _rgbTeh(warna);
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
        idxTanah.push(p0, p2, p1, p1, p2, p3);
      }
    }
  };
  for (const baris of barisTanam) {
    for (const segmen of baris.segmen) {
      if (baris.jalanSetapak) tambahRibbon(segmen, 1.35, 0.045, 0.06, 0xb59a6d, 0.22);
      else tambahRibbon(segmen, 1.60, 0.025, 0.115, 0x5d4630, 0.30);
    }
  }
  // Parit: strip gelap lembap mengikuti celah drainase
  for (let pi = 0; pi < 2; pi++) {
    const titik = [];
    for (let z = W.zMin + 2; z <= W.zMaks - 2; z += 3) {
      const x = paritX(z)[pi];
      if (tinggiPeta(x, z) > 1.1 && jauhDariJalan(x, z, 0.4)) titik.push([x, z]);
    }
    tambahRibbon(titik, 0.85, 0.02, -0.05, 0x3e2f22, 0.25);
  }
  // Tiang penanda petak di ujung jalan setapak (kotak kecil tergabung)
  const tambahKotakTanah = (x, y, z, w, h, d, warna) => {
    const c = _rgbTeh(warna);
    const sudut = [
      [-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2],
      [-w / 2, h, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]
    ];
    const sisi = [[0, 1, 2, 3], [4, 6, 5, 7], [0, 4, 1, 5], [1, 5, 2, 6], [2, 6, 3, 7], [3, 7, 0, 4]];
    for (const [a, b, cc, d2] of sisi) {
      for (const vi of [a, b, cc, a, cc, d2]) {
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
  const geoTanah = new THREE.BufferGeometry();
  geoTanah.setAttribute('position', new THREE.Float32BufferAttribute(posTanah, 3));
  geoTanah.setAttribute('color', new THREE.Float32BufferAttribute(colTanah, 3));
  geoTanah.setAttribute('uv', new THREE.Float32BufferAttribute(uvTanah, 2));
  geoTanah.setIndex(idxTanah);
  if (typeof geoTanah.computeVertexNormals === 'function') geoTanah.computeVertexNormals();
  const meshTanah = new THREE.Mesh(geoTanah,
    new THREE.MeshLambertMaterial({ vertexColors: true }));
  meshTanah.frustumCulled = false;
  meshTanah.userData.jarakLOD = 340;
  grup.add(meshTanah);

  // --- InstancedMesh semak per varian ---------------------------------------
  const tekstur = _teksturDaunTeh(THREE);
  const matSemak = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  if (tekstur) matSemak.map = tekstur;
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
      bantu.position.set(d.x, d.y, d.z);
      bantu.rotation.set(d.miringX, d.yaw, d.miringZ);
      bantu.scale.set(d.skala, d.skalaY, d.skala);
      bantu.updateMatrix();
      m.setMatrixAt(i, bantu.matrix);
      if (warnaInst && typeof m.setColorAt === 'function') {
        m.setColorAt(i, warnaInst.setHex(d.tint));
      }
    });
    if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    m.userData.jarakLOD = 340;
    grup.add(m);
    totalInstance += daftar.length;
    drawCall++;
  }

  // --- Pucuk muda instanced --------------------------------------------------
  if (pucukDaftar.length && typeof THREE.ConeGeometry === 'function') {
    const geoPucuk = new THREE.ConeGeometry(0.17, 0.24, 6);
    const matPucuk = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const m = new THREE.InstancedMesh(geoPucuk, matPucuk, pucukDaftar.length);
    const paletPucuk = [0xa8dc72, 0x8fce5e, 0xbde88a, 0x97d468];
    pucukDaftar.forEach((d, i) => {
      bantu.position.set(d.x, d.y, d.z);
      bantu.rotation.set(0, d.yaw, 0);
      bantu.scale.set(d.skala, d.skala, d.skala);
      bantu.updateMatrix();
      m.setMatrixAt(i, bantu.matrix);
      if (warnaInst && typeof m.setColorAt === 'function') {
        m.setColorAt(i, warnaInst.setHex(paletPucuk[i % paletPucuk.length]));
      }
    });
    if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    m.userData.jarakLOD = 220;
    grup.add(m);
    drawCall++;
  }

  // --- Pohon peneduh di sela petak (batang + tajuk, 2 draw call) ------------
  const titikPeneduh = [
    [-88, 158], [-58, 206], [-24, 161], [8, 197], [-79, 229],
    [-36, 233], [16, 227], [-94, 197], [22, 163], [-62, 172]
  ].filter(([x, z]) => tinggiPeta(x, z) > 1.2 && jauhDariJalan(x, z, 2.2) &&
    Math.hypot(x + 40, z - 175) > 8);
  if (titikPeneduh.length && typeof THREE.CylinderGeometry === 'function' &&
      typeof THREE.IcosahedronGeometry === 'function') {
    const geoBatang = new THREE.CylinderGeometry(0.14, 0.24, 2.6, 7);
    geoBatang.translate(0, 1.3, 0);
    const mBatang = new THREE.InstancedMesh(geoBatang,
      new THREE.MeshLambertMaterial({ color: 0x6b4a31 }), titikPeneduh.length);
    // Tajuk organik: icosahedron detail 1 terdisplace + gradasi warna
    const geoTajuk = new THREE.IcosahedronGeometry(1.75, 1);
    const posT = geoTajuk.attributes && geoTajuk.attributes.position;
    if (posT && typeof posT.getX === 'function') {
      const colT = [];
      const gelapT = _rgbTeh(0x1e4d24), terangT = _rgbTeh(0x4c8a3e);
      for (let i = 0; i < posT.count; i++) {
        const vx = posT.getX(i), vy = posT.getY(i), vz = posT.getZ(i);
        const n = 1 + _noiseTeh(vx * 1.4, vy * 1.4, vz * 1.4, 21) * 0.16;
        posT.setXYZ(i, vx * n, vy * n * 0.78, vz * n);
        const c = _campurWarnaTeh(gelapT, terangT,
          Math.min(1, Math.max(0, vy / 1.75 * 0.5 + 0.5)));
        colT.push(c[0], c[1], c[2]);
      }
      geoTajuk.setAttribute('color', new THREE.Float32BufferAttribute(colT, 3));
      if (typeof geoTajuk.computeVertexNormals === 'function') geoTajuk.computeVertexNormals();
    }
    const mTajuk = new THREE.InstancedMesh(geoTajuk,
      new THREE.MeshLambertMaterial({ vertexColors: true }), titikPeneduh.length);
    titikPeneduh.forEach(([x, z], i) => {
      const y = tinggiPeta(x, z) - 0.05;
      const s = 0.9 + acak() * 0.45;
      bantu.position.set(x, y, z);
      bantu.rotation.set(0, acak() * 6.28, 0);
      bantu.scale.set(s, s, s);
      bantu.updateMatrix();
      mBatang.setMatrixAt(i, bantu.matrix);
      bantu.position.set(x, y + 3.1 * s, z);
      bantu.updateMatrix();
      mTajuk.setMatrixAt(i, bantu.matrix);
    });
    for (const m of [mBatang, mTajuk]) {
      if (m.instanceMatrix) m.instanceMatrix.needsUpdate = true;
      m.frustumCulled = false;
      m.userData.jarakLOD = 340;
      grup.add(m);
      drawCall++;
    }
  }

  return {
    instance: totalInstance,
    pucuk: pucukDaftar.length,
    baris: barisDaftar.length,
    segmen: barisTanam.reduce((n, b) => n + b.segmen.length, 0),
    tiang: jumlahTiang,
    peneduh: titikPeneduh.length,
    drawCall,
    sampelTanam,
    barisDaftar
  };
}
