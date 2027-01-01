// ============================================================================
// VFX CUACA GLOBAL SELURUH MAP 800x800m (sistem/vfx/vfx_cuaca_global.js)
// - Hujan & Badai: 3.600 garis hujan miring luas (BEBAS kotak tirai transparan!)
// - Salju: 1.500 kepingan salju bulat lembut (CanvasTexture Gaussian, bukan kotak!)
// - Musim Gugur: 650 daun gugur 3D bertekstur siluet daun (InstancedMesh berputar!)
// - Pelangi: busur pelangi 3D multi-spektrum lembut di ufuk langit
// - Angin Topan: corong tornado 3D berputar berlapis + kilat petir berkala
// ============================================================================

function _buatTeksturSaljuBulat(THREE) {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  if (!g || typeof g.createRadialGradient !== 'function') return null;
  g.clearRect(0, 0, 64, 64);
  const rg = g.createRadialGradient(32, 32, 1, 32, 32, 30);
  rg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  rg.addColorStop(0.45, 'rgba(240,248,255,0.85)');
  rg.addColorStop(1.0, 'rgba(240,248,255,0.0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function _buatTeksturDaunGugur(THREE) {
  if (typeof document === 'undefined' || typeof THREE.CanvasTexture !== 'function') return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  if (!g || typeof g.clearRect !== 'function') return null;
  g.clearRect(0, 0, 64, 64);
  // Siluet daun runcing berurat alami (BUKAN kotak!)
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(32, 4);
  g.bezierCurveTo(54, 16, 56, 40, 32, 56);
  g.bezierCurveTo(8, 40, 10, 16, 32, 4);
  g.closePath();
  g.fill();
  // Tangkai daun kecil & urat tengah halus
  g.strokeStyle = 'rgba(180,120,60,0.65)';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(32, 10);
  g.lineTo(32, 62);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function buatVfxCuacaGlobal(THREE, induk) {
  const grup = new THREE.Group();
  grup.userData = { adalahVfx: true, tipeVfx: 'cuaca_global', dinamis: true, abaikanHangus: true };
  if (induk && typeof induk.add === 'function') induk.add(grup);

  let benih = 918273;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;

  // 1. Hujan Luas (3.600 tetes miring dalam volume 250x250x58m, TANPA panel kotak tirai transparan!)
  const jmlHujan = 3600;
  const posHujan = new Float32Array(jmlHujan * 6);
  for (let i = 0; i < jmlHujan; i++) {
    const x = (acak() - 0.5) * 250;
    const y = acak() * 58;
    const z = (acak() - 0.5) * 250;
    const k = i * 6;
    posHujan[k] = x; posHujan[k + 1] = y; posHujan[k + 2] = z;
    posHujan[k + 3] = x + 0.35; posHujan[k + 4] = y - 2.1; posHujan[k + 5] = z + 0.15;
  }
  const geoHujan = new THREE.BufferGeometry();
  geoHujan.setAttribute('position', new THREE.Float32BufferAttribute(posHujan, 3));
  const matHujan = new THREE.LineBasicMaterial({ color: 0xcbe2f5, transparent: true, opacity: 0.72 });
  const hujanMesh = new THREE.LineSegments(geoHujan, matHujan);
  hujanMesh.frustumCulled = false;
  hujanMesh.visible = false;
  grup.add(hujanMesh);

  // 2. Salju Bulat Lembut (1.500 keping Gaussian CanvasTexture — bebas kotak!)
  const texSalju = _buatTeksturSaljuBulat(THREE);
  const jmlSalju = 1500;
  const posSalju = new Float32Array(jmlSalju * 3);
  const fasaSalju = new Float32Array(jmlSalju);
  for (let i = 0; i < jmlSalju; i++) {
    posSalju[i * 3] = (acak() - 0.5) * 190;
    posSalju[i * 3 + 1] = acak() * 44;
    posSalju[i * 3 + 2] = (acak() - 0.5) * 190;
    fasaSalju[i] = acak() * Math.PI * 2;
  }
  const geoSalju = new THREE.BufferGeometry();
  geoSalju.setAttribute('position', new THREE.Float32BufferAttribute(posSalju, 3));
  const matSalju = (typeof THREE.PointsMaterial === 'function')
    ? new THREE.PointsMaterial({ color: 0xffffff, map: texSalju || null, size: 1.35, transparent: true, opacity: 0.92, depthWrite: false, alphaTest: 0.05 })
    : new THREE.LineBasicMaterial({ color: 0xf8fafc });
  const saljuMesh = (typeof THREE.Points === 'function') ? new THREE.Points(geoSalju, matSalju) : new THREE.Group();
  saljuMesh.frustumCulled = false;
  saljuMesh.visible = false;
  grup.add(saljuMesh);

  // 3. Daun Musim Gugur 3D Realistis (650 helai daun alpha-cutout berputar & melayang!)
  const texDaun = _buatTeksturDaunGugur(THREE);
  const jmlGugur = 650;
  const palGugurHex = [0xd97706, 0xf59e0b, 0xc2410c, 0xb91c1c, 0xea580c, 0xeab308];
  const geoDaunGugur = new THREE.PlaneGeometry(0.58, 0.72);
  const matDaunGugur = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: texDaun || null,
    transparent: true,
    alphaTest: texDaun ? 0.35 : 0.0,
    side: THREE.DoubleSide
  });
  const gugurMesh = (typeof THREE.InstancedMesh === 'function')
    ? new THREE.InstancedMesh(geoDaunGugur, matDaunGugur, jmlGugur)
    : new THREE.Group();
  const dataGugur = [];
  const bantuD = new THREE.Object3D();
  const cTmp = typeof THREE.Color === 'function' ? new THREE.Color() : null;
  for (let i = 0; i < jmlGugur; i++) {
    dataGugur.push({
      x: (acak() - 0.5) * 140,
      y: acak() * 32,
      z: (acak() - 0.5) * 140,
      vx: 1.6 + acak() * 2.2,
      vy: 1.4 + acak() * 1.4,
      vz: (acak() - 0.5) * 1.2,
      sk: 0.72 + acak() * 0.78,
      fase: acak() * Math.PI * 2,
      spin: (acak() - 0.5) * 4.5
    });
    if (cTmp && typeof gugurMesh.setColorAt === 'function') {
      gugurMesh.setColorAt(i, cTmp.setHex(palGugurHex[i % palGugurHex.length]));
    }
  }
  if (gugurMesh.instanceColor) gugurMesh.instanceColor.needsUpdate = true;
  gugurMesh.frustumCulled = false;
  gugurMesh.visible = false;
  grup.add(gugurMesh);

  // 4. Pelangi 3D Multi-Spektrum Lembut di langit kota
  const grupPelangi = new THREE.Group();
  grupPelangi.visible = false;
  const warnaPelangi = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x6366f1, 0xa855f7];
  if (typeof THREE.TorusGeometry === 'function') {
    warnaPelangi.forEach((hex, idx) => {
      const matP = new THREE.MeshBasicMaterial({
        color: hex, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide
      });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(132 - idx * 3.0, 2.5, 6, 48, Math.PI), matP);
      arc.position.set(0, -48, -195);
      arc.frustumCulled = false;
      grupPelangi.add(arc);
    });
  }
  grup.add(grupPelangi);

  // 5. Corong Angin Topan / Tornado 3D berputar berlapis
  const grupTopan = new THREE.Group();
  grupTopan.visible = false;
  const daftarRingTopan = [];
  if (typeof THREE.TorusGeometry === 'function') {
    for (let r = 0; r < 14; r++) {
      const t = r / 13;
      const rad = 2.6 + Math.pow(t, 1.45) * 24.0;
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 1.1 + t * 2.2, 6, 18),
        new THREE.MeshBasicMaterial({
          color: r % 2 === 0 ? 0x334155 : 0x475569, transparent: true, opacity: 0.42 - t * 0.14, depthWrite: false
        })
      );
      if (m.rotation) m.rotation.x = Math.PI / 2;
      m.position.y = 1.5 + r * 4.8;
      m.frustumCulled = false;
      grupTopan.add(m);
      daftarRingTopan.push({ mesh: m, idx: r, rad });
    }
  }
  grup.add(grupTopan);

  // 6. Kilat Petir Vertikal sesaat pada mode Badai & Angin Topan
  const geoPetir = new THREE.BufferGeometry();
  geoPetir.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(18), 3));
  const petirLine = new THREE.Line(geoPetir, new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.95 }));
  petirLine.visible = false;
  petirLine.frustumCulled = false;
  grup.add(petirLine);
  let timerPetir = 2.2;
  let durasiKilat = 0;

  function perbarui(dt, opsi = {}) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    const cuacaId = opsi.cuaca || 'cerah';
    const preset = (typeof ATURAN_CUACA !== 'undefined' && ATURAN_CUACA[cuacaId]) ? ATURAN_CUACA[cuacaId] : {};
    const fokus = opsi.fokus || { x: 0, y: 0, z: 0 };
    const waktu = Number(opsi.waktu) || 0;
    const fx = Number.isFinite(fokus.x) ? fokus.x : 0;
    const fy = Number.isFinite(fokus.y) ? Math.max(-2, Math.min(45, fokus.y)) : 0;
    const fz = Number.isFinite(fokus.z) ? fokus.z : 0;

    // Hujan (bebas panel kotak tirai transparan!)
    const adaHujan = Boolean(preset.hujan);
    hujanMesh.visible = adaHujan;
    if (adaHujan) {
      const kuat = preset.intensitasHujan || 1.0;
      const condongX = 0.35 + (preset.kuatAngin || 0.3) * 1.45;
      hujanMesh.position.set(fx, Math.max(0, fy - 18), fz);
      matHujan.opacity = Math.min(0.92, 0.56 + kuat * 0.22);
      const attr = geoHujan.attributes.position;
      const laju = 28 * (0.9 + kuat * 0.35);
      for (let i = 0; i < attr.count; i += 2) {
        let x = attr.getX(i) + condongX * step * 10;
        let y = attr.getY(i) - laju * step;
        if (y < -4) { y += 60; x = (acak() - 0.5) * 250; }
        if (x > 125) x -= 250;
        attr.setX(i, x); attr.setY(i, y);
        attr.setX(i + 1, x + condongX); attr.setY(i + 1, y - 2.2);
      }
      attr.needsUpdate = true;
    }

    // Salju Bulat
    const adaSalju = Boolean(preset.salju);
    saljuMesh.visible = adaSalju;
    if (adaSalju) {
      saljuMesh.position.set(fx, Math.max(0, fy - 12), fz);
      const attr = geoSalju.attributes.position;
      for (let i = 0; i < jmlSalju; i++) {
        let x = attr.getX(i) + Math.sin(waktu * 0.8 + fasaSalju[i]) * 1.2 * step;
        let y = attr.getY(i) - 3.6 * step;
        if (y < -2) { y += 46; x = (acak() - 0.5) * 190; }
        attr.setX(i, x); attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }

    // Daun Musim Gugur 3D berputar lembut
    const adaGugur = Boolean(preset.gugur);
    gugurMesh.visible = adaGugur;
    if (adaGugur && typeof gugurMesh.setMatrixAt === 'function') {
      gugurMesh.position.set(fx, Math.max(0, fy - 6), fz);
      for (let i = 0; i < jmlGugur; i++) {
        const d = dataGugur[i];
        d.x += (d.vx + Math.sin(waktu * 1.8 + d.fase) * 1.6) * step;
        d.y -= d.vy * step;
        d.z += (d.vz + Math.cos(waktu * 1.3 + d.fase) * 0.9) * step;
        if (d.y < -1) { d.y += 32; d.x = (acak() - 0.5) * 140; d.z = (acak() - 0.5) * 140; }
        if (d.x > 70) d.x -= 140;
        bantuD.position.set(d.x, d.y, d.z);
        bantuD.rotation.set(
          Math.sin(waktu * 2.2 + d.fase) * 0.85,
          waktu * d.spin + d.fase,
          Math.cos(waktu * 1.9 + d.fase) * 0.72
        );
        bantuD.scale.set(d.sk, d.sk, d.sk);
        bantuD.updateMatrix();
        gugurMesh.setMatrixAt(i, bantuD.matrix);
      }
      if (gugurMesh.instanceMatrix) gugurMesh.instanceMatrix.needsUpdate = true;
    }

    // Pelangi
    grupPelangi.visible = Boolean(preset.pelangi);
    if (grupPelangi.visible) {
      grupPelangi.position.set(fx * 0.2, 0, fz * 0.2);
    }

    // Angin Topan / Tornado 3D bergerak memutar melintasi kota
    grupTopan.visible = Boolean(preset.topan);
    if (grupTopan.visible) {
      grupTopan.position.set(Math.sin(waktu * 0.14) * 58, 0.2, -32 + Math.cos(waktu * 0.11) * 42);
      for (let i = 0; i < daftarRingTopan.length; i++) {
        const rt = daftarRingTopan[i];
        rt.mesh.position.x = Math.sin(waktu * 2.4 + rt.idx * 0.45) * (0.6 + rt.idx * 0.48);
        rt.mesh.position.z = Math.cos(waktu * 2.1 + rt.idx * 0.42) * (0.6 + rt.idx * 0.42);
        if (rt.mesh.rotation) rt.mesh.rotation.z = waktu * (4.2 - rt.idx * 0.12);
      }
    }

    // Kilat petir berkala pada Badai & Topan
    let flashAktif = 0;
    if (preset.petir) {
      timerPetir -= step;
      if (timerPetir <= 0) {
        timerPetir = 2.6 + acak() * 4.5;
        durasiKilat = 0.22;
        const bx = fx + (acak() - 0.5) * 160;
        const bz = fz - 40 + (acak() - 0.5) * 140;
        const ap = geoPetir.attributes.position;
        for (let i = 0; i < 6; i++) {
          const t = i / 5;
          ap.setXYZ(i, bx + (i === 0 || i === 5 ? 0 : (acak() - 0.5) * 14), 78 * (1 - t), bz + (acak() - 0.5) * 8);
        }
        ap.needsUpdate = true;
      }
      if (durasiKilat > 0) {
        durasiKilat -= step;
        petirLine.visible = true;
        flashAktif = Math.max(0, durasiKilat / 0.22);
      } else {
        petirLine.visible = false;
      }
    } else {
      petirLine.visible = false;
    }
    return { flashAktif, adaHujan, adaSalju, adaGugur, topanAktif: grupTopan.visible, pelangiAktif: grupPelangi.visible };
  }

  return { grup, perbarui };
}
