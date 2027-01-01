// Lapisan arsitektur parametrik yang dipasang pada semua bangunan berstruktur.
// Detail mengikuti ukuran unit masing-masing; area alam dan ruang terbuka dilewati.
// Catatan: ukuran unit banyak bangunan adalah kapling/halaman (mis. rumah
// 15,6x18,4 padahal badan rumah 14,4x10,4), jadi lapisan ini TIDAK boleh
// memasang lis atap/pilaster/tiang rooftop mengikuti w/d/h unit — rangka
// seperti itu melayang di luar badan bangunan. Jendela modular fasad juga
// dicabut: semua unit ruangan (barbershop, polisi, masjid, rumah sakit,
// supermarket) sudah punya fasad kaca/jendela sendiri, jadi jendela modular
// hanya menempel melayang di atas kaca etalase. Hanya plint tanah (selalu
// menapak) yang dipasang.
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
  const warnaBingkai = industri ? 0x26394a : (sipil ? 0x243c59 : 0x573b2d);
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

  // Plint tanah membentuk ritme arsitektur yang konsisten.
  const plintY = 0.20;
  box(w + 0.12, 0.20, 0.16, warnaBingkai, 0, plintY, d / 2 + 0.025);
  box(w + 0.12, 0.20, 0.16, warnaBingkai, 0, plintY, -d / 2 - 0.025);
  for (const sx of [-1, 1]) box(0.16, 0.20, d + 0.12, warnaBingkai, sx * (w / 2 + 0.025), plintY, 0);

  // Tiang ventilasi/unit rooftop di h+... juga dicabut: atap bangunan
  // (pelana, kubah, kanopi) tidak rata di tinggi dinding unit, jadi tiang
  // dan unit itu melayang/menembus atap.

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
