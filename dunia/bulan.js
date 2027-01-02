// ============================================================================
// SISTEM BULAN 3D REALISTIS & BINTANG MALAM (dunia/bulan.js)
// - Mengatur orbit bulan yang berlawanan dengan matahari:
//   * Terbit samar saat Sunset (17:45) -> bersinar terang di puncak Malam
//     (22:00-01:30) -> turun ke barat saat Dini Hari (02:00-05:15) ->
//     menghilang lembut saat Sunrise (05:45) dan tidak tampil saat Pagi/Siang/Sore.
// - Piringan bulan bertekstur kawah & maria lunar prosedural + halo perak
//   lembut + 120 bintang berkedip di kubah langit malam & dini hari.
// ============================================================================

const ATURAN_BULAN = {
  jamTerbit: 17.65,         // 17:39 WIB muncul rendah di ufuk timur saat senja
  jamTerbenam: 5.75,        // 05:45 WIB tenggelam di ufuk barat saat fajar
  elevasiMaksDerajat: 68,
  jarakPeta: 300,
  jarakDunia: 84,
  radiusPiringanPeta: 9.5,
  radiusPiringanDunia: 3.9,
  jumlahBintang: 170
};

const _cacheTexBulan = new WeakMap();

function _ambilTeksturBulan(THREE) {
  if (_cacheTexBulan.has(THREE)) return _cacheTexBulan.get(THREE);
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') {
    _cacheTexBulan.set(THREE, { permukaan: null, halo: null });
    return _cacheTexBulan.get(THREE);
  }
  // 1. Tekstur permukaan bulan: maria gelap besar + kawah bertepi terang
  //    agar teksturnya terbaca jelas dari kejauhan (bukan bola putih polos).
  const cB = document.createElement('canvas');
  cB.width = 256; cB.height = 128;
  const gB = cB.getContext('2d');
  if (gB) {
    gB.fillStyle = '#dfe6ee'; gB.fillRect(0, 0, 256, 128);
    let benihB = 90210;
    const acakB = () => (benihB = (benihB * 16807) % 2147483647) / 2147483647;
    // Maria: bercak basalt gelap kebiruan-abu (sisi dekat bulan).
    const maria = [
      [0.30, 0.34, 0.15], [0.44, 0.28, 0.12], [0.55, 0.40, 0.16],
      [0.38, 0.52, 0.11], [0.62, 0.58, 0.10], [0.24, 0.55, 0.08],
      [0.70, 0.34, 0.07], [0.48, 0.68, 0.09]
    ];
    for (const [mx, my, mr] of maria) {
      for (let k = 0; k < 26; k++) {
        const a = acakB() * Math.PI * 2, rr = Math.sqrt(acakB()) * mr;
        const x = (mx + Math.cos(a) * rr) * 256, y = (my + Math.sin(a) * rr * 0.8) * 128;
        const rad = (0.02 + acakB() * 0.05) * 256;
        const grad = gB.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, 'rgba(96,110,132,0.55)');
        grad.addColorStop(1, 'rgba(96,110,132,0)');
        gB.fillStyle = grad;
        gB.beginPath(); gB.arc(x, y, rad, 0, Math.PI * 2); gB.fill();
      }
    }
    // Kawah: lingkaran gelap bertepi terang di sisi cahaya.
    for (let i = 0; i < 90; i++) {
      const x = acakB() * 256, y = 14 + acakB() * 100, r = 1.2 + acakB() * 4.2;
      gB.fillStyle = 'rgba(120,132,150,0.50)';
      gB.beginPath(); gB.arc(x, y, r, 0, Math.PI * 2); gB.fill();
      gB.strokeStyle = 'rgba(255,255,255,0.65)';
      gB.lineWidth = 1;
      gB.beginPath(); gB.arc(x, y, r, Math.PI * 0.9, Math.PI * 1.7); gB.stroke();
      if (x < 6) { gB.beginPath(); gB.arc(x + 256, y, r, 0, Math.PI * 2); gB.fill(); }
      if (x > 250) { gB.beginPath(); gB.arc(x - 256, y, r, 0, Math.PI * 2); gB.fill(); }
    }
    // Butiran regolit halus.
    for (let i = 0; i < 1400; i++) {
      const x = acakB() * 256, y = acakB() * 128;
      gB.fillStyle = acakB() > 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(140,152,170,0.20)';
      gB.fillRect(x, y, 1.4, 1.4);
    }
  }
  const permukaan = new THREE.CanvasTexture(cB);
  if (THREE.sRGBEncoding !== undefined) permukaan.encoding = THREE.sRGBEncoding;
  permukaan.needsUpdate = true;

  // 2. Halo cahaya bulan perak-biru lembut
  const cH = document.createElement('canvas');
  cH.width = 128; cH.height = 128;
  const gH = cH.getContext('2d');
  if (gH && typeof gH.createImageData === 'function') {
    const imgH = gH.createImageData(128, 128);
    const dH = imgH.data;
    const mid = 63.5;
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const r = Math.hypot(x - mid, y - mid) / mid;
        const a = r >= 1 ? 0 : Math.exp(-r * r * 5.2) * Math.pow(1 - r, 1.35);
        const idx = (y * 128 + x) * 4;
        dH[idx] = 200;
        dH[idx + 1] = 224;
        dH[idx + 2] = 255;
        dH[idx + 3] = Math.round(a * 255);
      }
    }
    gH.putImageData(imgH, 0, 0);
  }
  const halo = new THREE.CanvasTexture(cH);
  halo.needsUpdate = true;

  const res = { permukaan, halo };
  _cacheTexBulan.set(THREE, res);
  return res;
}

function hitungPosisiBulan(jamDesimal = 21.5, jarak = ATURAN_BULAN.jarakPeta) {
  const jam = ((Number(jamDesimal) || 0) % 24 + 24) % 24;
  // Geser waktu malam agar kontinyu dari 17.65 -> 24 -> 5.75 (total 12.1 jam)
  const jamMalam = jam >= ATURAN_BULAN.jamTerbit ? (jam - ATURAN_BULAN.jamTerbit) : (jam + 24 - ATURAN_BULAN.jamTerbit);
  const durasiMalam = (24 - ATURAN_BULAN.jamTerbit) + ATURAN_BULAN.jamTerbenam;
  const t = jamMalam / durasiMalam;
  const terlihat = t >= 0 && t <= 1;
  const sudutBusur = Math.max(0, Math.min(1, t)) * Math.PI;
  const elevMaksRad = (ATURAN_BULAN.elevasiMaksDerajat * Math.PI) / 180;
  const elevRad = Math.sin(sudutBusur) * elevMaksRad;
  const ux = Math.cos(sudutBusur) * 0.95;
  const uy = Math.sin(elevRad);
  const uz = -0.34 - 0.14 * Math.sin(sudutBusur);
  const len = Math.hypot(ux, uy, uz) || 1;
  const nx = ux / len, ny = uy / len, nz = uz / len;
  return {
    jam,
    terlihat: terlihat && ny > 0.02,
    elevasiDerajat: Number(((Math.asin(Math.max(-1, Math.min(1, ny))) * 180) / Math.PI).toFixed(1)),
    progresMalam: terlihat ? t : 0,
    arah: [nx, ny, nz],
    posisi: { x: nx * jarak, y: ny * jarak, z: nz * jarak },
    arahCahaya: [nx * 50, Math.max(10, ny * 50), nz * 50]
  };
}

function buatSistemBulan(THREE, induk, opsi = {}) {
  const grup = new THREE.Group();
  grup.userData = { adalahLangit: true, jenisLangit: 'bulan', abaikanHangus: true };
  if (induk && typeof induk.add === 'function') induk.add(grup);

  const jarak = opsi.jarak || ATURAN_BULAN.jarakPeta;
  const rPiringan = opsi.radius || ATURAN_BULAN.radiusPiringanPeta;
  const tex = _ambilTeksturBulan(THREE);

  // Grup piringan bulan + halo perak
  const grupBulan = new THREE.Group();
  grup.add(grupBulan);

  const matBulan = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: tex.permukaan || undefined,
    fog: false
  });
  const bolaBulan = new THREE.Mesh(new THREE.SphereGeometry(rPiringan, 40, 28), matBulan);
  bolaBulan.castShadow = false;
  bolaBulan.receiveShadow = false;
  grupBulan.add(bolaBulan);

  let haloBulan = null;
  let matHalo = null;
  if (typeof THREE.Sprite === 'function' && typeof THREE.SpriteMaterial === 'function') {
    matHalo = new THREE.SpriteMaterial({
      map: tex.halo || undefined,
      color: 0x9ec5ff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      depthTest: true,
      fog: false,
      blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
    });
    haloBulan = new THREE.Sprite(matHalo);
    haloBulan.scale.set(rPiringan * 3.6, rPiringan * 3.6, 1);
    haloBulan.castShadow = false;
    haloBulan.receiveShadow = false;
    grupBulan.add(haloBulan);
  }

  // Kubah bintang malam & dini hari (110 bintang dalam 1 InstancedMesh = hanya 1 Draw Call!)
  const kubahBintang = new THREE.Group();
  grup.add(kubahBintang);
  let benih = 91823;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  const geoBintang = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const matBintang = new THREE.MeshBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: 0.85, fog: false });
  const jmlBintang = opsi.jumlahBintang || ATURAN_BULAN.jumlahBintang;
  const bintangInstanced = typeof THREE.InstancedMesh === 'function' && typeof THREE.Object3D === 'function';
  if (bintangInstanced) {
    const mBintang = new THREE.InstancedMesh(geoBintang, matBintang, jmlBintang);
    const bantuB = new THREE.Object3D();
    for (let i = 0; i < jmlBintang; i++) {
      const theta = acak() * Math.PI * 2;
      const phi = 0.16 + acak() * (Math.PI * 0.38);
      const r = jarak * 0.96;
      bantuB.position.set(Math.cos(theta) * Math.cos(phi) * r, Math.sin(phi) * r, Math.sin(theta) * Math.cos(phi) * r);
      const sk = 0.5 + acak() * 1.1;
      bantuB.scale.set(sk, sk, sk);
      bantuB.rotation.set(0, theta, 0);
      bantuB.updateMatrix();
      mBintang.setMatrixAt(i, bantuB.matrix);
    }
    if (mBintang.instanceMatrix) mBintang.instanceMatrix.needsUpdate = true;
    mBintang.frustumCulled = false;
    mBintang.castShadow = false;
    mBintang.receiveShadow = false;
    kubahBintang.add(mBintang);
  } else {
    for (let i = 0; i < jmlBintang; i++) {
      const theta = acak() * Math.PI * 2;
      const phi = 0.16 + acak() * (Math.PI * 0.38);
      const r = jarak * 0.96;
      const b = new THREE.Mesh(geoBintang, matBintang);
      b.position.set(Math.cos(theta) * Math.cos(phi) * r, Math.sin(phi) * r, Math.sin(theta) * Math.cos(phi) * r);
      const sk = 0.55 + acak() * 1.15;
      b.scale.set(sk, sk, sk);
      kubahBintang.add(b);
    }
  }

  let statusTerakhir = { terlihat: false, bintangAktif: false, elevasiDerajat: 0 };

  function perbarui(jamDesimal = 21.5, fase = 'malam', opsiU = {}) {
    const fokus = opsiU.fokus || { x: 0, y: 0, z: 0 };
    const hujan = Boolean(opsiU.hujan);
    const waktuAnim = Number(opsiU.waktuAnim) || 0;
    const jarakAktif = opsiU.jarak || jarak;
    const skalaMode = jarakAktif / jarak;
    const pos = hitungPosisiBulan(jamDesimal, jarakAktif);

    const modeGelap = fase === 'malam' || fase === 'dini_hari';
    const modeSenjaFajar = fase === 'sunset' || fase === 'sunrise';
    const tampilBulan = pos.terlihat && (modeGelap || modeSenjaFajar) && (opsiU.tampil !== false);
    const tampilBintang = (modeGelap || (fase === 'sunset' && !hujan) || (fase === 'sunrise' && !hujan)) && (opsiU.tampil !== false);

    grup.visible = tampilBulan || tampilBintang;
    grupBulan.visible = tampilBulan;
    if (tampilBulan) {
      grupBulan.position.set(
        (fokus.x || 0) + pos.posisi.x,
        Math.max(10, pos.posisi.y),
        (fokus.z || 0) + pos.posisi.z
      );
      grupBulan.scale.set(skalaMode, skalaMode, skalaMode);
      const faktorTerang = modeGelap ? 1.0 : 0.42;
      const faktorHorizonBulan = Math.max(0, Math.min(1, (pos.elevasiDerajat - 1.5) / 13));
      const halusHorizonBulan = faktorHorizonBulan * faktorHorizonBulan * (3 - 2 * faktorHorizonBulan);
      if (matHalo) matHalo.opacity = 0.34 * faktorTerang * (hujan ? 0.25 : 1.0) * halusHorizonBulan;
      if (haloBulan) haloBulan.visible = halusHorizonBulan > 0.01;
    }

    kubahBintang.visible = tampilBintang;
    if (tampilBintang) {
      kubahBintang.position.set(fokus.x || 0, 0, fokus.z || 0);
      kubahBintang.scale.set(skalaMode, skalaMode, skalaMode);
      const kedip = 0.78 + 0.22 * Math.sin(waktuAnim * 2.4);
      const baseOp = modeGelap ? 0.88 : 0.26;
      matBintang.opacity = baseOp * kedip * (hujan ? 0.18 : 1.0);
    }

    statusTerakhir = {
      ...pos,
      fase,
      terlihat: tampilBulan,
      bintangAktif: tampilBintang,
      jumlahBintang: jmlBintang
    };
    return statusTerakhir;
  }

  return {
    grup,
    grupBulan,
    bolaBulan,
    kubahBintang,
    perbarui,
    ambilStatus: () => statusTerakhir
  };
}

