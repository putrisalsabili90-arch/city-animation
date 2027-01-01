// Lapisan arsitektur parametrik yang dipasang pada semua bangunan berstruktur.
// Detail mengikuti ukuran unit masing-masing; area alam dan ruang terbuka dilewati.
const JENIS_AREA_TERBUKA = new Set([
  'lapangan', 'taman', 'pemakaman', 'sawah_sayur', 'kebun_jagung',
  'pantai', 'danau_pemancingan', 'hutan_keramat', 'helipadBandara'
]);
const _cacheGeoBangunanProsedural = new WeakMap();

function _ambilGeoBangunanProsedural(THREE) {
  if (!_cacheGeoBangunanProsedural.has(THREE)) {
    _cacheGeoBangunanProsedural.set(THREE, new THREE.BoxGeometry(1, 1, 1));
  }
  return _cacheGeoBangunanProsedural.get(THREE);
}

function pasangModelProseduralBangunan(THREE, induk, unit, alat) {
  if (!THREE || !induk || !unit || !alat || JENIS_AREA_TERBUKA.has(unit.jenis)) return null;
  const w = Number(unit.w) || 0;
  const d = Number(unit.d) || 0;
  const h = Number(unit.tinggiDinding || unit.t || TINGGI_UNIT_DEFAULT[unit.jenis]) || 0;
  if (w < 5.5 || d < 4 || h < 3.0) return null;

  const nama = String(unit.jenis || 'bangunan');
  const seed = [...nama].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const industri = /pabrik|insinerator|tpa|bengkel|pomBensin|bandara/i.test(nama);
  const sipil = /rumahSakit|sekolah|polisi|pemadam|kantor|pos_sar|masjid/i.test(nama);
  const warnaLis = industri ? 0x16a6a1 : (sipil ? 0x2788d8 : 0xe1a329);
  const warnaBingkai = industri ? 0x26394a : (sipil ? 0x243c59 : 0x573b2d);
  const warnaKaca = industri ? 0x36b9e6 : (sipil ? 0x43b8f2 : 0x50bce9);
  const detail = new THREE.Group();
  detail.name = `ProceduralArchitecture:${nama}`;
  detail.userData.proceduralArchitecture = { seed, jenis: nama, ukuran: [w, h, d] };
  detail.userData.jarakLOD = 230;
  induk.add(detail);

  const batch = new Map();
  const box = (bw, bh, bd, color, x, y, z) => {
    if (!batch.has(color)) batch.set(color, []);
    batch.get(color).push({ w: bw, h: bh, d: bd, x, y, z });
  };

  // Plint, lis atap, dan pilaster membentuk ritme arsitektur yang konsisten.
  const plintY = 0.20;
  box(w + 0.12, 0.20, 0.16, warnaBingkai, 0, plintY, d / 2 + 0.025);
  box(w + 0.12, 0.20, 0.16, warnaBingkai, 0, plintY, -d / 2 - 0.025);
  for (const sx of [-1, 1]) box(0.16, 0.20, d + 0.12, warnaBingkai, sx * (w / 2 + 0.025), plintY, 0);

  const yLis = h + 0.04;
  box(w + 0.36, 0.18, 0.22, warnaLis, 0, yLis, d / 2 + 0.035);
  box(w + 0.36, 0.18, 0.22, warnaLis, 0, yLis, -d / 2 - 0.035);
  for (const sx of [-1, 1]) box(0.22, 0.18, d + 0.36, warnaLis, sx * (w / 2 + 0.035), yLis, 0);

  const jumlahPilar = Math.max(2, Math.min(6, Math.floor(w / 5.4)));
  for (let i = 0; i <= jumlahPilar; i++) {
    const x = -w / 2 + (w * i) / jumlahPilar;
    if (Math.abs(x) < Math.min(2.0, Number(unit.lebarPintu || 3.2) * 0.48)) continue;
    box(0.13, Math.max(2.4, h - 0.34), 0.12, warnaLis, x, Math.max(1.35, h / 2), d / 2 + 0.075);
  }

  // Jendela modular dibuat dari kusen, kaca, dan mullion. Pintu tengah dibiarkan lega.
  const lebarPintu = Math.max(1.8, Number(unit.lebarPintu) || 3.2);
  const batas = Math.max(2.7, lebarPintu / 2 + 0.65);
  const jarak = w > 20 ? 4.2 : 3.1;
  const yBaris = h >= 8.5 ? [3.2, 6.4] : [Math.max(1.95, Math.min(h - 1.25, h * 0.58))];
  let jendelaDibuat = 0;
  for (let x = -w / 2 + 1.85; x <= w / 2 - 1.85 && jendelaDibuat < 12; x += jarak) {
    if (Math.abs(x) < batas) continue;
    for (const y of yBaris) {
      if (y > h - 0.65) continue;
      box(1.22, 1.28, 0.11, warnaBingkai, x, y, d / 2 + 0.065);
      box(0.98, 1.04, 0.035, warnaKaca, x, y, d / 2 + 0.135);
      box(0.055, 1.02, 0.045, warnaBingkai, x, y, d / 2 + 0.16);
      box(0.96, 0.055, 0.045, warnaBingkai, x, y, d / 2 + 0.16);
      box(1.34, 0.10, 0.20, warnaLis, x, y - 0.69, d / 2 + 0.11);
      jendelaDibuat++;
    }
  }

  // Ventilasi dan unit rooftop berbeda menurut archetype, dibuat deterministik per jenis.
  if (industri) {
    const unitAtap = Math.max(1, Math.min(3, 1 + (seed % 3)));
    for (let i = 0; i < unitAtap; i++) {
      const x = (i - (unitAtap - 1) / 2) * 2.1;
      box(1.25, 0.42, 1.05, warnaBingkai, x, h + 0.34, -d * 0.18);
      box(0.92, 0.10, 0.74, warnaLis, x, h + 0.60, -d * 0.18);
    }
  } else if (w >= 9 && h >= 5.2) {
    for (let i = -1; i <= 1; i++) {
      box(0.18, 0.58, 0.18, warnaBingkai, i * Math.min(2.1, w * 0.16), h + 0.40, -d * 0.24);
    }
  }

  // Batch warna agar setiap bangunan hanya menambah beberapa draw call.
  const geoUnit = _ambilGeoBangunanProsedural(THREE);
  const dummy = new THREE.Object3D();
  for (const [color, items] of batch) {
    if (typeof THREE.InstancedMesh === 'function') {
      const mesh = new THREE.InstancedMesh(geoUnit, alat.bahan(color), items.length);
      items.forEach((item, index) => {
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(item.w, item.h, item.d);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.proceduralBuildingDetail = true;
      detail.add(mesh);
    } else {
      for (const item of items) {
        const mesh = alat.kotak(detail, item.w, item.h, item.d, color, item.x, item.y, item.z);
        mesh.userData.proceduralBuildingDetail = true;
      }
    }
  }
  return detail;
}
