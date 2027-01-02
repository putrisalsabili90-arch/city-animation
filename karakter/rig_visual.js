// ============================================================================
// RIG VISUAL KARAKTER (karakter/rig_visual.js)
// Prinsip Auto-Rig Pro (addon Blender) diterapkan sebagai tampilan rig
// real-time di atas hierarki sendi prosedural yang sudah ada:
//   root -> pinggul -> spine (badan) -> dada -> leher -> kepala
//   dada -> selangka -> bahu -> siku -> pergelangan -> telapak (FK + IK)
//   pinggul -> paha -> lutut -> pergelangan kaki -> jari kaki
// Dilengkapi penanda sendi (bola), garis tulang berwarna kiri/kanan beda,
// cincin controller (root/pinggul/dada/kepala/tangan/kaki), dan pole target
// siku/lutut. Digambar x-ray (depthTest mati) agar terbaca menembus badan,
// diperbarui tiap frame setelah animasi dari posisi dunia sendi asli
// sehingga tidak ada lag terhadap pose.
// Toggle dari menu panel "Rig & Bone" (aturRigVisual).
// ============================================================================

const RIG_VISUAL = { aktif: false, jarakMaks: 48 };
const _RIG_WARNA = {
  tengah: 0xfacc15,   // kuning: root/spine/dada/leher/kepala
  kiri: 0x22d3ee,     // cyan: sisi kiri
  kanan: 0xfb7185,    // merah muda: sisi kanan
  controller: 0xf97316,
  pole: 0xa3e635
};
let _rigGeoSendi = null;
let _rigGeoPole = null;
const _rigMatCache = new Map();

function _rigMat(THREE, warna) {
  if (!_rigMatCache.has(warna)) {
    _rigMatCache.set(warna, new THREE.MeshBasicMaterial({
      color: warna, depthTest: false, transparent: true, opacity: 0.95
    }));
  }
  return _rigMatCache.get(warna);
}

function _rigDaftarSendi(karakter) {
  const s = karakter && karakter.userData && karakter.userData.sendi;
  if (!s) return null;
  const sisi = (lengan, kaki, nama) => ([
    [`selangka${nama}`, lengan && lengan.selangka],
    [`bahu${nama}`, lengan && lengan.bahu],
    [`siku${nama}`, lengan && lengan.siku],
    [`pergelangan${nama}`, lengan && (lengan.pergelangan || lengan.telapak)],
    [`paha${nama}`, kaki && kaki.paha],
    [`lutut${nama}`, kaki && kaki.lutut],
    [`pergelanganKaki${nama}`, kaki && kaki.pergelanganKaki],
    [`jariKaki${nama}`, kaki && kaki.jariKaki]
  ]);
  return {
    root: null, // asal akar karakter
    pinggul: s.pinggul,
    spine: s.badan,
    dada: s.dada || s.badan,
    leher: s.leher,
    kepala: s.kepala,
    ...Object.fromEntries(sisi(s.lenganKiri, s.kakiKiri, 'Kiri')),
    ...Object.fromEntries(sisi(s.lenganKanan, s.kakiKanan, 'Kanan'))
  };
}

const _RIG_TULANG = [
  ['root', 'pinggul', 'tengah'], ['pinggul', 'spine', 'tengah'],
  ['spine', 'dada', 'tengah'], ['dada', 'leher', 'tengah'],
  ['leher', 'kepala', 'tengah'],
  ['dada', 'selangkaKiri', 'kiri'], ['selangkaKiri', 'bahuKiri', 'kiri'],
  ['bahuKiri', 'sikuKiri', 'kiri'], ['sikuKiri', 'pergelanganKiri', 'kiri'],
  ['dada', 'selangkaKanan', 'kanan'], ['selangkaKanan', 'bahuKanan', 'kanan'],
  ['bahuKanan', 'sikuKanan', 'kanan'], ['sikuKanan', 'pergelanganKanan', 'kanan'],
  ['pinggul', 'pahaKiri', 'kiri'], ['pahaKiri', 'lututKiri', 'kiri'],
  ['lututKiri', 'pergelanganKakiKiri', 'kiri'],
  ['pergelanganKakiKiri', 'jariKakiKiri', 'kiri'],
  ['pinggul', 'pahaKanan', 'kanan'], ['pahaKanan', 'lututKanan', 'kanan'],
  ['lututKanan', 'pergelanganKakiKanan', 'kanan'],
  ['pergelanganKakiKanan', 'jariKakiKanan', 'kanan']
];

function pasangRigVisual(THREE, karakter) {
  if (!THREE || !karakter || !karakter.userData) return null;
  if (karakter.userData.rigVisual) return karakter.userData.rigVisual;
  const sendi = _rigDaftarSendi(karakter);
  if (!sendi) return null;
  if (!_rigGeoSendi) _rigGeoSendi = new THREE.SphereGeometry(0.035, 10, 8);
  if (!_rigGeoPole) _rigGeoPole = new THREE.OctahedronGeometry(0.055);

  const grup = new THREE.Group();
  grup.name = 'rigVisual';
  grup.renderOrder = 999;
  grup.frustumCulled = false;

  // Garis tulang (vertex colors kiri/kanan/tengah)
  const jmlTitik = _RIG_TULANG.length * 2;
  const posArr = new Float32Array(jmlTitik * 3);
  const colArr = new Float32Array(jmlTitik * 3);
  const warnaTmp = new THREE.Color();
  _RIG_TULANG.forEach(([, , sisi], i) => {
    warnaTmp.setHex(_RIG_WARNA[sisi]);
    for (let k = 0; k < 2; k++) {
      colArr[(i * 2 + k) * 3] = warnaTmp.r;
      colArr[(i * 2 + k) * 3 + 1] = warnaTmp.g;
      colArr[(i * 2 + k) * 3 + 2] = warnaTmp.b;
    }
  });
  const geoGaris = new THREE.BufferGeometry();
  geoGaris.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geoGaris.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const garis = new THREE.LineSegments(geoGaris, new THREE.LineBasicMaterial({
    vertexColors: true, depthTest: false, transparent: true, opacity: 0.95
  }));
  garis.renderOrder = 999;
  garis.frustumCulled = false;
  grup.add(garis);

  // Penanda sendi
  const penanda = {};
  for (const nama of Object.keys(sendi)) {
    const sisi = nama.endsWith('Kiri') ? 'kiri' : (nama.endsWith('Kanan') ? 'kanan' : 'tengah');
    const m = new THREE.Mesh(_rigGeoSendi, _rigMat(THREE, _RIG_WARNA[sisi]));
    m.renderOrder = 1000;
    m.frustumCulled = false;
    if (nama === 'root' || nama === 'pinggul' || nama === 'kepala') m.scale.setScalar(1.5);
    grup.add(m);
    penanda[nama] = m;
  }

  // Cincin controller: root, pinggul, dada, kepala, tangan IK, kaki IK
  const controller = {};
  const buatCincin = (nama, radius, warna, rotX) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.012, 8, 28), _rigMat(THREE, warna));
    m.rotation.x = rotX;
    m.renderOrder = 1000;
    m.frustumCulled = false;
    grup.add(m);
    controller[nama] = m;
  };
  buatCincin('root', 0.42, _RIG_WARNA.controller, Math.PI / 2);
  buatCincin('pinggul', 0.34, _RIG_WARNA.controller, Math.PI / 2);
  buatCincin('dada', 0.40, _RIG_WARNA.controller, Math.PI / 2);
  buatCincin('kepala', 0.30, _RIG_WARNA.controller, Math.PI / 2);
  buatCincin('pergelanganKiri', 0.13, _RIG_WARNA.kiri, 0);
  buatCincin('pergelanganKanan', 0.13, _RIG_WARNA.kanan, 0);
  buatCincin('pergelanganKakiKiri', 0.14, _RIG_WARNA.kiri, Math.PI / 2);
  buatCincin('pergelanganKakiKanan', 0.14, _RIG_WARNA.kanan, Math.PI / 2);

  // Pole target siku (di belakang) & lutut (di depan)
  const pole = {};
  for (const nama of ['sikuKiri', 'sikuKanan', 'lututKiri', 'lututKanan']) {
    const m = new THREE.Mesh(_rigGeoPole, _rigMat(THREE, _RIG_WARNA.pole));
    m.renderOrder = 1000;
    m.frustumCulled = false;
    grup.add(m);
    pole[nama] = m;
  }

  grup.visible = false;
  karakter.add(grup);
  const rig = { grup, garis, posArr, penanda, controller, pole, sendi };
  karakter.userData.rigVisual = rig;
  return rig;
}

const _rigV = { x: 0, y: 0, z: 0 };
function _rigPosLokal(karakter, objek, THREE) {
  if (!objek) return { x: 0, y: 0, z: 0 };
  if (typeof objek.getWorldPosition === 'function' && THREE && THREE.Vector3) {
    const v = objek.getWorldPosition(new THREE.Vector3());
    if (typeof karakter.worldToLocal === 'function') {
      const l = karakter.worldToLocal(v);
      return { x: l.x, y: l.y, z: l.z };
    }
    return { x: v.x, y: v.y, z: v.z };
  }
  // Fallback manual: jumlahkan posisi leluhur sampai akar karakter.
  let x = 0, y = 0, z = 0, cur = objek;
  while (cur && cur !== karakter) {
    if (cur.position) { x += cur.position.x || 0; y += cur.position.y || 0; z += cur.position.z || 0; }
    cur = cur.parent;
  }
  return { x, y, z };
}

function perbaruiRigVisual(THREE, karakter) {
  const rig = karakter && karakter.userData && karakter.userData.rigVisual;
  if (!rig) return;
  if (typeof karakter.updateMatrixWorld === 'function') karakter.updateMatrixWorld(true);
  const pos = {};
  for (const nama of Object.keys(rig.sendi)) {
    pos[nama] = nama === 'root' ? { x: 0, y: 0, z: 0 }
      : _rigPosLokal(karakter, rig.sendi[nama], THREE);
    const m = rig.penanda[nama];
    if (m) m.position.set(pos[nama].x, pos[nama].y, pos[nama].z);
  }
  _RIG_TULANG.forEach(([a, b], i) => {
    const pa = pos[a] || _rigV, pb = pos[b] || _rigV;
    rig.posArr.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6);
  });
  if (rig.garis.geometry.attributes.position) {
    rig.garis.geometry.attributes.position.needsUpdate = true;
  }
  for (const [nama, m] of Object.entries(rig.controller)) {
    const p = pos[nama];
    if (p) m.position.set(p.x, p.y, p.z);
  }
  // Pole target: siku ke belakang-bawah, lutut ke depan (ruang lokal karakter).
  for (const nama of ['sikuKiri', 'sikuKanan']) {
    const p = pos[nama];
    if (p && rig.pole[nama]) rig.pole[nama].position.set(p.x, p.y - 0.08, p.z - 0.38);
  }
  for (const nama of ['lututKiri', 'lututKanan']) {
    const p = pos[nama];
    if (p && rig.pole[nama]) rig.pole[nama].position.set(p.x, p.y, p.z + 0.42);
  }
}

// Toggle global dari menu; rig dibuat malas (lazy) hanya untuk karakter
// dekat kamera agar ratusan NPC tidak membebani render saat mati.
function aturRigVisual(aktif) {
  RIG_VISUAL.aktif = !!aktif;
  return RIG_VISUAL.aktif;
}

function perbaruiRigVisualSemua(THREE, pemain, daftarAktor, posisiKamera) {
  if (!RIG_VISUAL.aktif) return;
  const proses = (kar) => {
    if (!kar || !kar.position) return;
    if (posisiKamera) {
      const dx = kar.position.x - posisiKamera.x;
      const dz = kar.position.z - posisiKamera.z;
      if (dx * dx + dz * dz > RIG_VISUAL.jarakMaks * RIG_VISUAL.jarakMaks) {
        if (kar.userData.rigVisual) kar.userData.rigVisual.grup.visible = false;
        return;
      }
    }
    const rig = pasangRigVisual(THREE, kar);
    if (!rig) return;
    rig.grup.visible = true;
    perbaruiRigVisual(THREE, kar);
  };
  proses(pemain);
  if (Array.isArray(daftarAktor)) {
    for (const ak of daftarAktor) {
      if (ak !== pemain) proses(ak);
    }
  }
}

// Posisi tulang untuk panel status: nama + posisi lokal & dunia (2 desimal),
// berkelompok tengah/kiri/kanan, plus pose/kecepatan/fase gait karakter.
const _RIG_KELOMPOK = [
  ['Tengah', ['root', 'pinggul', 'spine', 'dada', 'leher', 'kepala']],
  ['Kiri', ['selangkaKiri', 'bahuKiri', 'sikuKiri', 'pergelanganKiri',
    'pahaKiri', 'lututKiri', 'pergelanganKakiKiri', 'jariKakiKiri']],
  ['Kanan', ['selangkaKanan', 'bahuKanan', 'sikuKanan', 'pergelanganKanan',
    'pahaKanan', 'lututKanan', 'pergelanganKakiKanan', 'jariKakiKanan']]
];

function ambilPosisiTulang(THREE, karakter) {
  const sendi = _rigDaftarSendi(karakter);
  if (!sendi) return null;
  if (typeof karakter.updateMatrixWorld === 'function') karakter.updateMatrixWorld(true);
  const hasil = {};
  for (const nama of Object.keys(sendi)) {
    const lokal = nama === 'root' ? { x: 0, y: 0, z: 0 }
      : _rigPosLokal(karakter, sendi[nama], THREE);
    const obj = sendi[nama];
    let dunia;
    if (obj && typeof obj.getWorldPosition === 'function' && THREE && THREE.Vector3) {
      const v = obj.getWorldPosition(new THREE.Vector3());
      dunia = { x: v.x, y: v.y, z: v.z };
    } else {
      const p = karakter.position || { x: 0, y: 0, z: 0 };
      dunia = { x: p.x + lokal.x, y: p.y + lokal.y, z: p.z + lokal.z };
    }
    hasil[nama] = { lokal, dunia };
  }
  const gn = karakter.userData && karakter.userData.gerakNatural;
  return {
    tulang: hasil,
    pose: (gn && gn.gerak) || '-',
    kecepatan: gn && Number.isFinite(gn.kecepatan) ? gn.kecepatan : 0,
    faseGait: gn && Number.isFinite(gn.fase) ? gn.fase : 0
  };
}

function formatStatusTulang(THREE, karakter) {
  const data = ambilPosisiTulang(THREE, karakter);
  if (!data) return 'Rig: karakter tanpa sendi';
  const f = v => (Number.isFinite(v) ? v.toFixed(2) : 'NaN');
  const baris = [`Pose: ${data.pose} • Kecepatan: ${f(data.kecepatan)} m/s • Fase gait: ${f(data.faseGait)}`];
  for (const [kelompok, daftar] of _RIG_KELOMPOK) {
    baris.push(`— ${kelompok} —`);
    for (const nama of daftar) {
      const t = data.tulang[nama];
      if (!t) continue;
      baris.push(`${nama}: lokal(${f(t.lokal.x)}, ${f(t.lokal.y)}, ${f(t.lokal.z)}) dunia(${f(t.dunia.x)}, ${f(t.dunia.y)}, ${f(t.dunia.z)})`);
    }
  }
  return baris.join('\n');
}

function sembunyikanRigVisual(pemain, daftarAktor) {
  const sembunyi = (kar) => {
    if (kar && kar.userData && kar.userData.rigVisual) {
      kar.userData.rigVisual.grup.visible = false;
    }
  };
  sembunyi(pemain);
  if (Array.isArray(daftarAktor)) daftarAktor.forEach(sembunyi);
}
