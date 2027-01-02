// ============================================================================
// SISTEM MATAHARI 3D REALISTIS & BUSUR ASTRONOMIS (dunia/matahari.js)
// - Mengatur posisi matahari sepanjang siklus 24 jam (terbit di Timur saat
//   Sunrise 05:30 -> Pagi -> puncak Siang 12:00 -> Sore -> terbenam di Barat
//   saat Sunset 18:00 -> tersembunyi di bawah cakrawala saat Malam & Dini Hari).
// - Piringan matahari berpendar + korona hangat + halo atmosferik lembut
//   (otomatis meredup saat hujan dan berubah warna emas-merah saat sunrise/sunset).
// ============================================================================

const ATURAN_MATAHARI = {
  jamTerbit: 5.25,          // 05:15 WIB mulai muncul di ufuk timur
  jamPuncak: 12.25,         // 12:15 WIB kulminasi tertinggi
  jamTerbenam: 18.45,       // 18:27 WIB tenggelam di ufuk barat
  elevasiMaksDerajat: 78,   // matahari tropis Indonesia mendekati zenit siang hari
  jarakPeta: 310,
  jarakDunia: 88,
  radiusPiringanPeta: 10.5,
  radiusPiringanDunia: 4.8,
  warnaPerFase: {
    dini_hari: { inti: 0xff6a2a, halo: 0xe64a19, kuatHalo: 0.0 },
    sunrise: { inti: 0xffd9a8, halo: 0xffab6e, kuatHalo: 0.55 },
    pagi: { inti: 0xfff3c8, halo: 0xffe0a8, kuatHalo: 0.48 },
    siang: { inti: 0xfffef4, halo: 0xfff6d8, kuatHalo: 0.42 },
    sore: { inti: 0xffe0a3, halo: 0xffbe78, kuatHalo: 0.50 },
    sunset: { inti: 0xffb877, halo: 0xff8f57, kuatHalo: 0.60 },
    malam: { inti: 0xff5a2a, halo: 0xb91c1c, kuatHalo: 0.0 }
  }
};

const _cacheTexMatahari = new WeakMap();
const _cacheTexPermukaanMatahari = new WeakMap();

function _ambilTexPermukaanMatahari(THREE) {
  if (_cacheTexPermukaanMatahari.has(THREE)) return _cacheTexPermukaanMatahari.get(THREE);
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') {
    _cacheTexPermukaanMatahari.set(THREE, null);
    return null;
  }
  const W = 256, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#ffe3a1'; g.fillRect(0, 0, W, H);
    let benih = 77123;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    // Granulasi plasma: ribuan sel terang/gelap + bintik matahari.
    for (let i = 0; i < 1800; i++) {
      const x = acak() * W, y = acak() * H, r = 1 + acak() * 5;
      const terang = acak() > 0.42;
      g.fillStyle = terang ? 'rgba(255,248,214,0.35)' : 'rgba(244,178,92,0.22)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      if (x < 8) { g.beginPath(); g.arc(x + W, y, r, 0, Math.PI * 2); g.fill(); }
      if (x > W - 8) { g.beginPath(); g.arc(x - W, y, r, 0, Math.PI * 2); g.fill(); }
    }
    for (let i = 0; i < 4; i++) {
      const x = acak() * W, y = H * (0.25 + acak() * 0.5), r = 1.5 + acak() * 2.5;
      g.fillStyle = 'rgba(196,124,52,0.38)';
      g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,214,140,0.30)';
      g.beginPath(); g.ellipse(x, y, r * 2.1, r * 1.5, 0, 0, Math.PI * 2); g.globalCompositeOperation = 'destination-over'; g.fill();
      g.globalCompositeOperation = 'source-over';
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  _cacheTexPermukaanMatahari.set(THREE, tex);
  return tex;
}

function _ambilTexHaloMatahari(THREE) {
  if (_cacheTexMatahari.has(THREE)) return _cacheTexMatahari.get(THREE);
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') {
    _cacheTexMatahari.set(THREE, null);
    return null;
  }
  const N = 128;
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const g = c.getContext('2d');
  if (g && typeof g.createImageData === 'function') {
    const img = g.createImageData(N, N);
    const d = img.data;
    const mid = (N - 1) * 0.5;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (x - mid) / mid;
        const dy = (y - mid) / mid;
        const r = Math.hypot(dx, dy);
        // Halo radial murni tanpa modulasi sinar: tepi cakram bersih
        // bulat, bukan bercak bergerigi.
        const a = r >= 1 ? 0 : Math.min(1, Math.exp(-r * r * 5.2) * 0.9 + Math.pow(1 - r, 2.6) * 0.35);
        const idx = (y * N + x) * 4;
        d[idx] = 255;
        d[idx + 1] = Math.round(235 + a * 20);
        d[idx + 2] = Math.round(195 + a * 60);
        d[idx + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  _cacheTexMatahari.set(THREE, tex);
  return tex;
}

function hitungPosisiMatahari(jamDesimal = 12.25, jarak = ATURAN_MATAHARI.jarakPeta) {
  const jam = ((Number(jamDesimal) || 0) % 24 + 24) % 24;
  const durasiSiang = ATURAN_MATAHARI.jamTerbenam - ATURAN_MATAHARI.jamTerbit;
  const t = (jam - ATURAN_MATAHARI.jamTerbit) / durasiSiang; // 0 saat terbit (+X), 0.5 saat siang, 1 saat terbenam (-X)
  const terlihat = t >= -0.05 && t <= 1.05;
  const sudutBusur = Math.max(-0.12, Math.min(1.12, t)) * Math.PI;
  const elevMaksRad = (ATURAN_MATAHARI.elevasiMaksDerajat * Math.PI) / 180;
  const sinBusur = Math.sin(sudutBusur);
  const cosBusur = Math.cos(sudutBusur);
  const elevRad = sinBusur * elevMaksRad;
  // Timur (+X) -> puncak (+Y, sedikit +Z) -> Barat (-X)
  const ux = cosBusur * Math.cos(elevRad * 0.25);
  const uy = Math.sin(elevRad);
  const uz = 0.28 + 0.16 * Math.sin(sudutBusur);
  const len = Math.hypot(ux, uy, uz) || 1;
  const nx = ux / len, ny = uy / len, nz = uz / len;
  return {
    jam,
    terlihat: terlihat && ny > -0.06,
    elevasiDerajat: Number(((Math.asin(Math.max(-1, Math.min(1, ny))) * 180) / Math.PI).toFixed(1)),
    progresSiang: Math.max(0, Math.min(1, t)),
    arah: [nx, ny, nz],
    posisi: { x: nx * jarak, y: ny * jarak, z: nz * jarak },
    arahCahaya: [nx * 56, Math.max(6, ny * 56), nz * 56]
  };
}

function buatSistemMatahari(THREE, induk, opsi = {}) {
  const grup = new THREE.Group();
  grup.userData = { adalahLangit: true, jenisLangit: 'matahari', abaikanHangus: true };
  if (induk && typeof induk.add === 'function') induk.add(grup);

  const jarak = opsi.jarak || ATURAN_MATAHARI.jarakPeta;
  const rPiringan = opsi.radius || ATURAN_MATAHARI.radiusPiringanPeta;
  const texHalo = _ambilTexHaloMatahari(THREE);

  const texPermukaan = _ambilTexPermukaanMatahari(THREE);
  const matInti = new THREE.MeshBasicMaterial({
    color: 0xfffef0, ...(texPermukaan ? { map: texPermukaan } : {}), fog: false
  });
  const inti = new THREE.Mesh(new THREE.SphereGeometry(rPiringan, 36, 24), matInti);
  inti.frustumCulled = false;
  inti.castShadow = false;
  inti.receiveShadow = false;
  grup.add(inti);
  // Lidah api/prominensa di tepi piringan agar terbaca bintang hidup.
  if (typeof THREE.TorusGeometry === 'function') {
    const matApi = new THREE.MeshBasicMaterial({
      color: 0xffb066, transparent: true, opacity: 0.22,
      depthWrite: false, fog: false
    });
    let benihApi = 4157;
    const acakApi = () => (benihApi = (benihApi * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 7; i++) {
      const a = acakApi() * Math.PI * 2;
      const lidah = new THREE.Mesh(
        new THREE.TorusGeometry(rPiringan * (0.16 + acakApi() * 0.16), rPiringan * 0.035, 6, 14, Math.PI),
        matApi);
      lidah.position.set(Math.cos(a) * rPiringan * 0.98, Math.sin(a) * rPiringan * 0.98, 0);
      lidah.rotation.z = a - Math.PI / 2;
      lidah.frustumCulled = false;
      lidah.castShadow = false;
      lidah.receiveShadow = false;
      grup.add(lidah);
    }
  }

  const matKorona = new THREE.MeshBasicMaterial({
    color: 0xffd98a,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    depthTest: true,
    fog: false
  });
  const korona = new THREE.Mesh(new THREE.SphereGeometry(rPiringan * 1.18, 24, 16), matKorona);
  korona.frustumCulled = false;
  korona.castShadow = false;
  korona.receiveShadow = false;
  grup.add(korona);

  let halo = null;
  let matHalo = null;
  if (typeof THREE.Sprite === 'function' && typeof THREE.SpriteMaterial === 'function') {
    matHalo = new THREE.SpriteMaterial({
      map: texHalo || undefined,
      color: 0xffd58a,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      depthTest: true,
      fog: false,
      blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
    });
    halo = new THREE.Sprite(matHalo);
    halo.scale.set(rPiringan * 3.8, rPiringan * 3.8, 1);
    halo.frustumCulled = false;
    halo.castShadow = false;
    halo.receiveShadow = false;
    grup.add(halo);
  }

  // Lidah api hanya untuk tampilan bola api dari dekat.
  const daftarLidahApi = grup.children.filter((c) => c !== inti && c !== korona && c !== halo);
  let _petaApiAktif = null;
  let statusTerakhir = hitungPosisiMatahari(12.25, jarak);

  function perbarui(jamDesimal = 12.25, fase = 'siang', opsiU = {}) {
    const fokus = opsiU.fokus || { x: 0, y: 0, z: 0 };
    const hujan = Boolean(opsiU.hujan);
    const jarakAktif = opsiU.jarak || jarak;
    // Makin tinggi fokus (pesawat/jetpack/parasut/roket), matahari makin
    // jauh di luar angkasa; skala ikut membesar agar ukuran sudutnya tetap
    // seperti benda langit besar, bukan bola dekat permukaan.
    const tinggiFokus = Math.max(0, fokus.y || 0);
    const jarakEfektif = jarakAktif + Math.min(2600, tinggiFokus * 1.15);
    const skalaMode = jarakEfektif / jarak;
    const pos = hitungPosisiMatahari(jamDesimal, jarakEfektif);
    const warna = ATURAN_MATAHARI.warnaPerFase[fase] || ATURAN_MATAHARI.warnaPerFase.siang;

    const tampil = pos.terlihat && (opsiU.tampil !== false);
    grup.visible = tampil;
    if (tampil) {
      grup.position.set(
        (fokus.x || 0) + pos.posisi.x,
        (fokus.y || 0) + Math.max(-18, pos.posisi.y),
        (fokus.z || 0) + pos.posisi.z
      );
      inti.rotation.y += 0.0006; // rotasi permukaan perlahan
      // Dari kejauhan (permukaan) matahari hanya cahaya terang: cakram
      // putih-kuning polos + halo, tanpa bintik/tekstur api. Makin tinggi
      // fokus (jetpack/roket ke luar angkasa) makin dekat ke matahari:
      // tekstur bola api, korona, dan lidah api baru terlihat.
      const tDekat = Math.max(0, Math.min(1, (tinggiFokus - 350) / 1400));
      const faktorDekat = tDekat * tDekat * (3 - 2 * tDekat);
      const petaApi = faktorDekat > 0.35;
      if (petaApi !== _petaApiAktif) {
        _petaApiAktif = petaApi;
        matInti.map = petaApi ? (texPermukaan || null) : null;
        matInti.needsUpdate = true;
      }
      for (const lidah of daftarLidahApi) lidah.visible = faktorDekat > 0.05;
      var faktorDekatMatahari = faktorDekat;
      const faktorHorizon = pos.elevasiDerajat < 16 ? 1.12 : 1.0;
      const sk = skalaMode * faktorHorizon;
      grup.scale.set(sk, sk, sk);
      if (matInti.color && typeof matInti.color.setHex === 'function') {
        // Jauh: nyaris putih terang; dekat: warna api fase waktu.
        // Elevasi rendah (sunrise/sunset) cakram jauh ikut hangat fase,
        // elevasi tinggi nyaris putih terang.
        const hangat = Math.max(0, Math.min(1, (22 - pos.elevasiDerajat) / 20));
        const jauh = { r: 1.0, g: 0.98 - hangat * 0.16, b: 0.90 - hangat * 0.38 };
        const dekatC = { r: ((warna.inti >> 16) & 255) / 255, g: ((warna.inti >> 8) & 255) / 255, b: (warna.inti & 255) / 255 };
        const f = faktorDekatMatahari || 0;
        if (typeof matInti.color.setRGB === 'function') {
          matInti.color.setRGB(
            jauh.r + (dekatC.r - jauh.r) * f,
            jauh.g + (dekatC.g - jauh.g) * f,
            jauh.b + (dekatC.b - jauh.b) * f);
        } else matInti.color.setHex(warna.inti);
      }
      if (matKorona.color && typeof matKorona.color.setHex === 'function') matKorona.color.setHex(warna.halo);
      const faktorHorizonMatahari = Math.max(0, Math.min(1, (pos.elevasiDerajat - 1.5) / 13));
      const halusHorizon = faktorHorizonMatahari * faktorHorizonMatahari * (3 - 2 * faktorHorizonMatahari);
      matKorona.opacity = (hujan ? 0.02 : 0.28 * (faktorDekatMatahari || 0)) * halusHorizon; // korona bola hanya dari dekat; jauh cukup cakram+halo bersih
      if (matHalo) {
        if (matHalo.color && typeof matHalo.color.setHex === 'function') matHalo.color.setHex(warna.halo);
        matHalo.opacity = (warna.kuatHalo || 0.7) * (hujan ? 0.28 : 1.0) * halusHorizon * (1 - 0.45 * (faktorDekatMatahari || 0));
      }
      if (halo) halo.visible = halusHorizon > 0.01;
      korona.visible = halusHorizon > 0.01;
    }
    statusTerakhir = { ...pos, fase, tampil, hujan, jarakEfektif, faktorDekatMatahari: (typeof faktorDekatMatahari === 'number' ? faktorDekatMatahari : 0), posisiDunia: { x: grup.position.x, y: grup.position.y, z: grup.position.z } };
    return statusTerakhir;
  }

  return {
    grup,
    inti,
    korona,
    halo,
    perbarui,
    ambilStatus: () => statusTerakhir
  };
}

