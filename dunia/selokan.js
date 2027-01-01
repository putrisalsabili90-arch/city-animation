// ============================================================================
// SISTEM SALURAN AIR / SELOKAN SELURUH MAP & VISUAL SUMBATAN SAMPAH
// (dunia/selokan.js)
// - Menggambar selokan beton + air keruh + jeruji besi drainase di kedua sisi
//   seluruh jalan raya peta besar menggunakan InstancedMesh (hanya ~3 Draw Call!).
// - Menampilkan tumpukan sampah 3D yang benar-benar menyumbat sungai & selokan
//   secara dinamis mengikuti STATE_SAMPAH.sumbatanPersen!
// ============================================================================

function buatSelokanDanSampahSungai(THREE, grup, opsi = {}) {
  const tinggiTanah = opsi.tinggiTanah || (typeof tinggiPeta === 'function' ? tinggiPeta : (() => 0));
  const fungsiSungaiZ = opsi.fungsiSungaiZ || (typeof sungaiZ === 'function' ? sungaiZ : (x => 40 + 35 * Math.sin(x * 0.012)));
  const mukaAir = typeof MUKA_AIR === 'number' ? MUKA_AIR : -1.2;
  const bantu = new THREE.Object3D();

  const daftarSegmen = [];
  const daftarJeruji = [];
  const cekJembatan = typeof diJembatan === 'function' ? diJembatan : (() => false);
  const cekSimpang = typeof diPersimpanganJalanBesar === 'function' ? diPersimpanganJalanBesar : (() => false);

  if (typeof DAFTAR_JALAN !== 'undefined' && Array.isArray(DAFTAR_JALAN)) {
    for (const def of DAFTAR_JALAN) {
      if (def.jenis !== 'raya' || !Array.isArray(def.titik) || def.titik.length < 2) continue;
      const cfg = (typeof JENIS_JALAN !== 'undefined' && JENIS_JALAN[def.jenis]) || { lebar: 9.0 };
      const offsetSisi = cfg.lebar * 0.5 + 1.05;
      for (let i = 1; i < def.titik.length; i++) {
        const a = def.titik[i - 1], b = def.titik[i];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const pjg = Math.hypot(dx, dz);
        if (pjg < 6) continue;
        const tx = dx / pjg, tz = dz / pjg;
        const nx = -tz, nz = tx;
        const yaw = Math.atan2(tx, tz);
        const langkah = 12.0;
        const nLangkah = Math.max(1, Math.floor(pjg / langkah));
        for (let s = 0; s < nLangkah; s++) {
          const dist = (s + 0.5) * (pjg / nLangkah);
          const cx = a[0] + tx * dist, cz = a[1] + tz * dist;
          if (cekJembatan(cx, cz) || cekSimpang(cx, cz)) continue;
          const yDasar = tinggiTanah(cx, cz);
          if (yDasar < mukaAir + 0.35) continue;
          for (const sisi of [-1, 1]) {
            const sx = cx + nx * offsetSisi * sisi;
            const sz = cz + nz * offsetSisi * sisi;
            if (cekSimpang(sx, sz) || cekJembatan(sx, sz)) continue;
            const ys = Math.max(yDasar, tinggiTanah(sx, sz));
            daftarSegmen.push({ x: sx, y: ys, z: sz, yaw, len: pjg / nLangkah - 0.3 });
            if (s % 2 === 0) daftarJeruji.push({ x: sx, y: ys + 0.14, z: sz, yaw });
          }
        }
      }
    }
  }

  // 1. Parit beton selokan + alur air gelap + jeruji besi drainase (3 Draw Call total!)
  const instBeton = daftarSegmen.length
    ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.24, 1.0), new THREE.MeshLambertMaterial({ color: 0x64748b }), daftarSegmen.length)
    : null;
  const instAirParit = daftarSegmen.length
    ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.12, 0.96), new THREE.MeshBasicMaterial({ color: 0x2c5c75, transparent: true, opacity: 0.78 }), daftarSegmen.length)
    : null;
  const instJeruji = daftarJeruji.length
    ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.06, 1.45), new THREE.MeshLambertMaterial({ color: 0x1e293b }), daftarJeruji.length)
    : null;

  if (instBeton && instAirParit) {
    daftarSegmen.forEach((d, idx) => {
      bantu.position.set(d.x, d.y + 0.02, d.z);
      bantu.rotation.set(0, d.yaw, 0);
      bantu.scale.set(1, 1, d.len);
      bantu.updateMatrix();
      instBeton.setMatrixAt(idx, bantu.matrix);
      bantu.position.set(d.x, d.y + 0.10, d.z);
      bantu.updateMatrix();
      instAirParit.setMatrixAt(idx, bantu.matrix);
    });
    if (instBeton.instanceMatrix) instBeton.instanceMatrix.needsUpdate = true;
    if (instAirParit.instanceMatrix) instAirParit.instanceMatrix.needsUpdate = true;
    instBeton.frustumCulled = false;
    instAirParit.frustumCulled = false;
    grup.add(instBeton);
    grup.add(instAirParit);
  }
  if (instJeruji) {
    daftarJeruji.forEach((d, idx) => {
      bantu.position.set(d.x, d.y, d.z);
      bantu.rotation.set(0, d.yaw, 0);
      bantu.scale.set(1, 1, 1);
      bantu.updateMatrix();
      instJeruji.setMatrixAt(idx, bantu.matrix);
    });
    if (instJeruji.instanceMatrix) instJeruji.instanceMatrix.needsUpdate = true;
    instJeruji.frustumCulled = false;
    grup.add(instJeruji);
  }

  // 2. Visual tumpukan sampah 3D mengapung di sungai & selokan (menyumbat saat STATE_SAMPAH aktif!)
  const jmlSampah = 90;
  const geoSampah = new THREE.IcosahedronGeometry(0.55, 0);
  const matSampah = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: false });
  const instSampah = new THREE.InstancedMesh(geoSampah, matSampah, jmlSampah);
  instSampah.frustumCulled = false;
  instSampah.visible = false;
  const warnaSampah = [0x1f2937, 0x2563eb, 0xd97706, 0x16a34a, 0x991b1b, 0xe2e8f0];
  const colorTmp = typeof THREE.Color === 'function' ? new THREE.Color() : null;
  const dataSampah = [];
  let benih = 55109;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < jmlSampah; i++) {
    const x = -180 + acak() * 340;
    const zSungai = fungsiSungaiZ(x) + (acak() - 0.5) * 9.5;
    dataSampah.push({
      x, z: zSungai,
      sk: 0.65 + acak() * 0.95,
      fase: acak() * 6.28
    });
    if (colorTmp && typeof instSampah.setColorAt === 'function') {
      instSampah.setColorAt(i, colorTmp.setHex(warnaSampah[i % warnaSampah.length]));
    }
  }
  if (instSampah.instanceColor) instSampah.instanceColor.needsUpdate = true;
  grup.add(instSampah);

  function perbarui(waktu = 0, tinggiBanjir = 0) {
    const sumbatan = (typeof STATE_SAMPAH !== 'undefined') ? (STATE_SAMPAH.sumbatanPersen || 0) : 0;
    const aktif = (typeof STATE_SAMPAH !== 'undefined' && STATE_SAMPAH.aktifVisual) || sumbatan > 0;
    instSampah.visible = aktif;
    if (!aktif) return;
    const jmlTampil = Math.max(12, Math.min(jmlSampah, Math.round((sumbatan / 100) * jmlSampah)));
    const yAir = mukaAir + tinggiBanjir + 0.12;
    for (let i = 0; i < jmlSampah; i++) {
      const ds = dataSampah[i];
      if (i >= jmlTampil) {
        bantu.position.set(0, -99, 0);
        bantu.scale.set(0.01, 0.01, 0.01);
      } else {
        bantu.position.set(
          ds.x + Math.sin(waktu * 0.8 + ds.fase) * 0.35,
          yAir + Math.sin(waktu * 1.9 + ds.fase) * 0.09,
          ds.z + Math.cos(waktu * 0.6 + ds.fase) * 0.25
        );
        bantu.rotation.set(waktu * 0.2 + ds.fase, ds.fase, waktu * 0.15);
        bantu.scale.set(ds.sk * 1.2, ds.sk * 0.65, ds.sk);
      }
      bantu.updateMatrix();
      instSampah.setMatrixAt(i, bantu.matrix);
    }
    if (instSampah.instanceMatrix) instSampah.instanceMatrix.needsUpdate = true;
  }

  return { jumlahSelokan: daftarSegmen.length, jumlahJeruji: daftarJeruji.length, perbarui };
}

