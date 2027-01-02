// ============================================================================
// WEIGHT PAINT KARAKTER (karakter/weight_paint.js)
// Bobot vertex per sendi (linear blend skinning) untuk outfit, celana,
// dan sepatu agar sambungan antar-sendi berdeformasi halus dan tidak
// tembus/terpisah saat jalan, lari, dan duduk.
//
// Cara kerja:
// - Setiap vertex mesh outfit/celana/sepatu diberi bobot ke maksimal 2
//   sendi (sendi induk mesh + sendi tetangga di rantai tulang), dihitung
//   dari jarak vertex ke titik sendi pada pose ikat (bind pose), lalu
//   disimpan sebagai atribut skinIndex/skinWeight seperti skinned mesh.
// - Tiap frame (karakter dekat kamera saja) posisi vertex dihitung ulang:
//     p = Σ w_i * (matriksSendi_i * bindInverse_i) * p_ikat
//   sehingga kain di sekitar pinggul/lutut/pergelangan menekuk mengikuti
//   kedua sendi, bukan patah kaku di satu sendi.
// - Anggota badan neon (anggotaNeon2027) sudah berdeformasi halus lewat
//   kurva Bezier; bobotnya dicatat per cincin (ring) untuk tampilan.
// - Menu "Weight Paint" menampilkan warna bobot ala Blender
//   (biru 0 -> hijau -> kuning -> merah 1) untuk tulang terpilih, atau
//   warna sendi dominan pada mode Semua, pada semua karakter dekat
//   kamera beserta objek terkaitnya (outfit, sepatu, aksesori, alat
//   yang dipegang).
// ============================================================================

const WEIGHT_PAINT = { aktif: false, tulang: 'semua', jarakMaks: 48 };
const _WP_REGISTRI = new Set();
let _wpMatTampil = null;

// Rantai tulang: nama -> [induk, anak...]. Sisi kiri/kanan dibedakan
// agar celana kaki kiri tidak tertarik sendi kaki kanan.
const _WP_RANTAI = {
  pinggul: [null, 'badan', 'pahaKiri', 'pahaKanan'],
  badan: ['pinggul', 'dada'],
  dada: ['badan', 'leher', 'selangkaKiri', 'selangkaKanan'],
  leher: ['dada', 'kepala'],
  kepala: ['leher'],
  selangkaKiri: ['dada', 'bahuKiri'],
  bahuKiri: ['selangkaKiri', 'sikuKiri'],
  sikuKiri: ['bahuKiri', 'pergelanganKiri'],
  pergelanganKiri: ['sikuKiri'],
  selangkaKanan: ['dada', 'bahuKanan'],
  bahuKanan: ['selangkaKanan', 'sikuKanan'],
  sikuKanan: ['bahuKanan', 'pergelanganKanan'],
  pergelanganKanan: ['sikuKanan'],
  pahaKiri: ['pinggul', 'lututKiri'],
  lututKiri: ['pahaKiri', 'pergelanganKakiKiri'],
  pergelanganKakiKiri: ['lututKiri', 'jariKakiKiri'],
  jariKakiKiri: ['pergelanganKakiKiri'],
  pahaKanan: ['pinggul', 'lututKanan'],
  lututKanan: ['pahaKanan', 'pergelanganKakiKanan'],
  pergelanganKakiKanan: ['lututKanan', 'jariKakiKanan'],
  jariKakiKanan: ['pergelanganKakiKanan']
};
const _WP_NAMA_SENDI = Object.keys(_WP_RANTAI);
// Warna sendi dominan (mode Semua), dibedakan per kelompok tulang.
const _WP_WARNA_SENDI = {
  pinggul: 0xfacc15, badan: 0xf59e0b, dada: 0xfb923c, leher: 0xfda4af,
  kepala: 0xf9a8d4,
  selangkaKiri: 0x67e8f9, bahuKiri: 0x22d3ee, sikuKiri: 0x38bdf8,
  pergelanganKiri: 0x818cf8,
  selangkaKanan: 0xfda4af, bahuKanan: 0xfb7185, sikuKanan: 0xf472b6,
  pergelanganKanan: 0xc084fc,
  pahaKiri: 0x4ade80, lututKiri: 0xa3e635, pergelanganKakiKiri: 0x2dd4bf,
  jariKakiKiri: 0x5eead4,
  pahaKanan: 0xf87171, lututKanan: 0xfb923c, pergelanganKakiKanan: 0xe879f9,
  jariKakiKanan: 0xf0abfc
};

function _wpDaftarSendi(karakter) {
  const s = karakter && karakter.userData && karakter.userData.sendi;
  if (!s) return null;
  const sisi = (lengan, kaki, nama) => ({
    [`selangka${nama}`]: lengan && lengan.selangka,
    [`bahu${nama}`]: lengan && lengan.bahu,
    [`siku${nama}`]: lengan && lengan.siku,
    [`pergelangan${nama}`]: lengan && (lengan.pergelangan || lengan.telapak),
    [`paha${nama}`]: kaki && kaki.paha,
    [`lutut${nama}`]: kaki && kaki.lutut,
    [`pergelanganKaki${nama}`]: kaki && kaki.pergelanganKaki,
    [`jariKaki${nama}`]: kaki && kaki.jariKaki
  });
  return {
    pinggul: s.pinggul, badan: s.badan, dada: s.dada || s.badan,
    leher: s.leher, kepala: s.kepala,
    ...sisi(s.lenganKiri, s.kakiKiri, 'Kiri'),
    ...sisi(s.lenganKanan, s.kakiKanan, 'Kanan')
  };
}

// Peta objek sendi -> nama, untuk mencari sendi induk terdekat sebuah mesh.
function _wpPetaSendi(sendi) {
  const peta = new Map();
  for (const nama of _WP_NAMA_SENDI) if (sendi[nama]) peta.set(sendi[nama], nama);
  return peta;
}

// Mesh efek cahaya (berkas volumetrik, genangan pool, lampu peran/senter
// yang menempel di sendi kepala/dada/akar aktor) BUKAN bagian tubuh:
// view bobot tidak boleh mewarnainya jadi kerucut opak warna dominan
// (pink kepala pemadam, kuning dada tukang sapu) dan deformasi tidak
// boleh menyentuhnya. Ditandai userData.abaikanWeightPaint pada grup
// lampu, atau dikenali dari material transparan aditifnya.
function _wpDiabaikan(mesh, karakter) {
  let cur = mesh;
  while (cur && cur !== karakter) {
    if (cur.userData && cur.userData.abaikanWeightPaint) return true;
    if (cur.name && (cur.name.indexOf('LampuPeran_') === 0 ||
        cur.name === 'ItemSenter' || cur.name === 'rigVisual')) return true;
    cur = cur.parent;
  }
  const mat = mesh.material;
  if (mat && mat.transparent && mat.blending === 2 /* AdditiveBlending */) return true;
  return false;
}

function _wpSendiIndukMesh(mesh, karakter, peta) {
  let cur = mesh.parent;
  while (cur && cur !== karakter) {
    if (peta.has(cur)) return peta.get(cur);
    cur = cur.parent;
  }
  return null;
}

const _wpHalus = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// Bobot berbasis SEGMEN tulang, bukan jarak ke titik sendi. Cara lama
// (jarak titik, pangkat tinggi) menarik vertex yang dekat sendi tetangga
// ke sendi itu walau vertex itu milik segmen lain: manset celana di
// pergelangan jadi mengikuti pergelangan (bukan betis), sol/kerah sepatu
// berbaur ke lutut/jari, hem berbaur pinggul penuh. Akibatnya saat gait
// pakaian tembus dan sepatu terlepas dari celana/kaki. Kini vertex hanya
// berbaur bila ia melewati bidang sendi induk ke arah induknya (proksimal)
// atau melewati sendi anak (distal), dibatasi maks 45%, sehingga segmen
// pakaian tetap menempel segmen tubuh yang ditutupinya. Sepatu kaku 100%
// di pergelangan: ia benda keras, bukan kain.
function _wpHitungBobot(px, py, pz, induk, posSendi, kaku) {
  const rigid = [{ nama: induk, w: 1 }];
  if (kaku || !posSendi[induk]) return rigid;
  if (['pinggul', 'selangkaKiri', 'selangkaKanan',
       'pergelanganKakiKiri', 'pergelanganKakiKanan',
       'jariKakiKiri', 'jariKakiKanan'].includes(induk)) return rigid;
  const rantai = _WP_RANTAI[induk] || [];
  const indukPos = posSendi[induk];
  const baur = [];
  const tambahBaur = (nama, dari, ke) => {
    // t = jarak bertanda melewati bidang sendi `dari` menuju `ke`.
    let ax = ke.x - dari.x, ay = ke.y - dari.y, az = ke.z - dari.z;
    const len = Math.hypot(ax, ay, az);
    if (!(len > 1e-6)) return;
    ax /= len; ay /= len; az /= len;
    const t = (px - dari.x) * ax + (py - dari.y) * ay + (pz - dari.z) * az;
    if (t <= 0) return;
    const w = 0.45 * _wpHalus(t / 0.16);
    if (w > 0.02) baur.push({ nama, w });
  };
  const orangTua = rantai[0];
  if (orangTua && posSendi[orangTua]) {
    tambahBaur(orangTua, indukPos, posSendi[orangTua]);
  }
  // Anak tunggal saja (dada punya leher+selangka: dada kaku ke anak).
  const anak = rantai.slice(1).filter(n => posSendi[n]);
  if (anak.length === 1) {
    tambahBaur(anak[0], posSendi[anak[0]],
      { x: posSendi[anak[0]].x + (posSendi[anak[0]].x - indukPos.x),
        y: posSendi[anak[0]].y + (posSendi[anak[0]].y - indukPos.y),
        z: posSendi[anak[0]].z + (posSendi[anak[0]].z - indukPos.z) });
  }
  if (!baur.length) return rigid;
  let totalBaur = baur.reduce((a, e) => a + e.w, 0);
  if (totalBaur > 0.5) {
    for (const e of baur) e.w *= 0.5 / totalBaur;
    totalBaur = 0.5;
  }
  return [{ nama: induk, w: 1 - totalBaur }, ...baur];
}

function _wpWarnaBobot(w) {
  // Peta panas Blender: biru (0) -> cyan -> hijau -> kuning -> merah (1).
  const berhenti = [
    [0, 0, 0, 1], [0.25, 0, 1, 1], [0.5, 0, 1, 0],
    [0.75, 1, 1, 0], [1, 1, 0, 0]
  ];
  w = Math.min(1, Math.max(0, w));
  for (let i = 1; i < berhenti.length; i++) {
    if (w <= berhenti[i][0]) {
      const [w0, r0, g0, b0] = berhenti[i - 1];
      const [w1, r1, g1, b1] = berhenti[i];
      const t = (w - w0) / (w1 - w0);
      return [r0 + (r1 - r0) * t, g0 + (g1 - g0) * t, b0 + (b1 - b0) * t];
    }
  }
  return [1, 0, 0];
}

// Kumpulkan mesh outfit/celana/sepatu: daftar meshPakaian dari
// buatKarakter, grup pakaian neon, dan daftar sepatu yang bisa dilepas.
function _wpKumpulkanMeshOutfit(karakter) {
  const hasil = new Set();
  const tambah = (obj) => {
    if (!obj || typeof obj.traverse !== 'function') return;
    obj.traverse(o => { if (o && o.isMesh && o.geometry) hasil.add(o); });
  };
  const ud = karakter.userData || {};
  if (Array.isArray(ud.meshPakaian)) {
    for (const e of ud.meshPakaian) if (e && e.mesh) hasil.add(e.mesh);
  }
  if (ud.neon2027 && Array.isArray(ud.neon2027.pakaian)) {
    for (const g of ud.neon2027.pakaian) tambah(g);
  }
  if (ud.alasKaki && Array.isArray(ud.alasKaki.daftarSepatu)) {
    for (const g of ud.alasKaki.daftarSepatu) {
      if (g && typeof g.traverse === 'function') {
        g.traverse(o => { if (o && o.isMesh) o.userData._wpSepatuKaku = true; });
      }
      tambah(g);
    }
  }
  // Buang garis tepi (outline BackSide): ia berbagi geometri dengan mesh
  // induknya dan mengikuti deformasi lewat geometri yang sama.
  for (const m of [...hasil]) {
    const mat = m.material;
    if (mat && mat.side === 1 /* BackSide */ && mat.color &&
        typeof mat.color.getHex === 'function' && mat.color.getHex() === 0x1b1210) {
      hasil.delete(m);
    }
    // Kepala/wajah tidak dideformasi bobot outfit.
    if (m.userData && m.userData.abaikanWeightPaint) hasil.delete(m);
    // Efek cahaya lampu peran/senter bukan outfit.
    if (_wpDiabaikan(m, karakter)) hasil.delete(m);
  }
  return [...hasil];
}

function siapkanWeightPaint(THREE, karakter) {
  if (!THREE || !karakter || !karakter.userData) return null;
  if (karakter.userData.weightPaint) return karakter.userData.weightPaint;
  const sendi = _wpDaftarSendi(karakter);
  if (!sendi || !sendi.pinggul) return null;
  const peta = _wpPetaSendi(sendi);

  // Bind pose WAJIB netral: dulu pose apa pun saat karakter pertama
  // dekat kamera (jongkok, duduk kendaraan, lambai) menjadi pose ikat,
  // sehingga bobot/deformasi miring selamanya. Simpan pose berjalan,
  // terapkan poseNetral selama penangkapan, lalu pulihkan persis.
  const sendiAsli = karakter.userData.sendi;
  const poseSimpan = [];
  const poseTerlihat = new Set();
  const kumpulkanPose = (obj) => {
    if (!obj || typeof obj !== 'object' || poseTerlihat.has(obj)) return;
    poseTerlihat.add(obj);
    if (obj.position && obj.rotation) {
      poseSimpan.push({
        obj,
        pos: [obj.position.x, obj.position.y, obj.position.z],
        rot: [obj.rotation.x, obj.rotation.y, obj.rotation.z]
      });
    }
    // Hanya wadah sendi bersarang (lenganKiri/kakiKiri); jangan ikuti
    // parent/children/userData (siklus ke akar & scene).
    for (const k of Object.keys(obj)) {
      if (k === 'parent' || k === 'children' || k === 'userData' ||
          k === 'position' || k === 'rotation' || k === 'scale') continue;
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) kumpulkanPose(v);
    }
  };
  kumpulkanPose(sendiAsli);
  if (typeof poseNetral === 'function') poseNetral(sendiAsli);
  else {
    for (const e of poseSimpan) e.obj.rotation.set(0, 0, 0);
    if (sendi.pinggul.position) sendi.pinggul.position.set(0, 1.0, 0);
  }

  karakter.updateMatrixWorld(true);
  const akarInv = new THREE.Matrix4().copy(karakter.matrixWorld).invert();
  // Posisi + matriks ikat tiap sendi dalam ruang lokal karakter.
  const posSendi = {}, bindInv = {};
  const tmpM = new THREE.Matrix4();
  for (const nama of _WP_NAMA_SENDI) {
    const obj = sendi[nama];
    if (!obj) continue;
    tmpM.multiplyMatrices(akarInv, obj.matrixWorld);
    bindInv[nama] = new THREE.Matrix4().copy(tmpM).invert();
    const v = new THREE.Vector3().setFromMatrixPosition(tmpM);
    posSendi[nama] = { x: v.x, y: v.y, z: v.z };
  }

  const daftar = [];
  const vTmp = new THREE.Vector3();
  for (const mesh of _wpKumpulkanMeshOutfit(karakter)) {
    const induk = _wpSendiIndukMesh(mesh, karakter, peta);
    if (!induk) continue;
    // Wajah/kepala dan telapak tangan tidak ikut deformasi outfit.
    if (induk === 'kepala' || induk === 'leher' ||
        induk === 'pergelanganKiri' || induk === 'pergelanganKanan') continue;
    const geoLama = mesh.geometry;
    if (!geoLama.attributes || !geoLama.attributes.position) continue;
    const halusNeon = !!(mesh.userData && mesh.userData.anggotaNeonHalus);
    // Geometri diklon agar bobot/deformasi per karakter tidak menimpa
    // geometri cache bersama karakter lain. Outline anak mesh diarahkan
    // ke klon yang sama agar tetap menempel.
    const geo = halusNeon ? geoLama : geoLama.clone();
    if (!halusNeon) {
      mesh.geometry = geo;
      for (const anak of mesh.children || []) {
        if (anak && anak.isMesh && anak.geometry === geoLama) anak.geometry = geo;
      }
    }
    const pos = geo.attributes.position;
    const jml = pos.count;
    const kandidat = [induk, ...(_WP_RANTAI[induk] || []).filter(Boolean)];
    // Posisi ikat vertex dalam ruang karakter + bobotnya.
    tmpM.multiplyMatrices(akarInv, mesh.matrixWorld);
    const ikat = new Float32Array(jml * 3);
    const bobot = new Array(jml);
    const skinIndex = new Float32Array(jml * 4);
    const skinWeight = new Float32Array(jml * 4);
    const infoNeon = mesh.userData && mesh.userData.anggotaNeonInfo;
    for (let i = 0; i < jml; i++) {
      vTmp.fromBufferAttribute(pos, i).applyMatrix4(tmpM);
      ikat[i * 3] = vTmp.x; ikat[i * 3 + 1] = vTmp.y; ikat[i * 3 + 2] = vTmp.z;
      let b;
      if (halusNeon && infoNeon) {
        // Cincin sepanjang anggota: bobot sendi anak naik halus dari
        // pangkal ke ujung, persis deformasi kurva yang sudah berjalan.
        const cincin = Math.floor(i / infoNeon.k);
        const f = infoNeon.n > 0 ? cincin / infoNeon.n : 0;
        const anak = (_WP_RANTAI[induk] || [])[1];
        const wAnak = anak ? _wpHalus((f - 0.32) / 0.36) : 0;
        b = wAnak > 0.02 && anak
          ? [{ nama: induk, w: 1 - wAnak }, { nama: anak, w: wAnak }]
          : [{ nama: induk, w: 1 }];
      } else {
        b = _wpHitungBobot(vTmp.x, vTmp.y, vTmp.z, induk, posSendi, !!(mesh.userData && mesh.userData._wpSepatuKaku));
      }
      bobot[i] = b;
      b.forEach((e, k) => {
        skinIndex[i * 4 + k] = _WP_NAMA_SENDI.indexOf(e.nama);
        skinWeight[i * 4 + k] = e.w;
      });
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
    if (!geo.attributes.color) {
      geo.setAttribute('color',
        new THREE.BufferAttribute(new Float32Array(jml * 3), 3));
    }
    daftar.push({
      mesh, geo, ikat, bobot, induk, halusNeon,
      bahanAsli: mesh.material, tampilBobot: false
    });
  }

  const wp = {
    sendi, bindInv, daftar,
    matriksSendi: {}, // nama -> Matrix4 relatif karakter (per frame)
    checksum: null
  };
  for (const nama of _WP_NAMA_SENDI) wp.matriksSendi[nama] = new THREE.Matrix4();
  karakter.userData.weightPaint = wp;
  _WP_REGISTRI.add(karakter);
  // Pulihkan pose berjalan yang disimpan sebelum poseNetral bind.
  for (const e of poseSimpan) {
    e.obj.position.set(e.pos[0], e.pos[1], e.pos[2]);
    e.obj.rotation.set(e.rot[0], e.rot[1], e.rot[2]);
  }
  karakter.updateMatrixWorld(true);
  if (WEIGHT_PAINT.aktif) _wpTerapkanTampilan(THREE, karakter, true);
  return wp;
}

// Deformasi LBS satu karakter untuk frame ini.
function perbaruiWeightPaint(THREE, karakter) {
  const wp = karakter && karakter.userData && karakter.userData.weightPaint;
  if (!wp) return;
  karakter.updateMatrixWorld(true);
  const akarInv = new THREE.Matrix4().copy(karakter.matrixWorld).invert();
  // Matriks kulit tiap sendi: M = sendiRelatif * bindInverse.
  let checksum = 0;
  const tmpM = new THREE.Matrix4();
  for (const nama of _WP_NAMA_SENDI) {
    const obj = wp.sendi[nama];
    if (!obj || !wp.bindInv[nama]) continue;
    tmpM.multiplyMatrices(akarInv, obj.matrixWorld);
    wp.matriksSendi[nama].multiplyMatrices(tmpM, wp.bindInv[nama]);
    const e = wp.matriksSendi[nama].elements;
    checksum += e[0] + e[5] + e[10] + e[12] * 3 + e[13] * 5 + e[14] * 7;
  }
  if (wp.checksum !== null && Math.abs(checksum - wp.checksum) < 1e-9) return;
  wp.checksum = checksum;

  const v = new THREE.Vector3(), v2 = new THREE.Vector3();
  for (const e of wp.daftar) {
    if (e.halusNeon) continue; // sudah halus lewat kurva anggota neon
    const pos = e.geo.attributes.position;
    // Ke ruang mesh: p_mesh = meshWorldInv * akarWorld * p_karakter.
    tmpM.copy(e.mesh.matrixWorld).invert().multiply(karakter.matrixWorld);
    const jml = pos.count;
    for (let i = 0; i < jml; i++) {
      const x = e.ikat[i * 3], y = e.ikat[i * 3 + 1], z = e.ikat[i * 3 + 2];
      v.set(0, 0, 0);
      for (const b of e.bobot[i]) {
        v2.set(x, y, z).applyMatrix4(wp.matriksSendi[b.nama]);
        v.addScaledVector(v2, b.w);
      }
      v.applyMatrix4(tmpM);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    if (typeof e.geo.computeVertexNormals === 'function') e.geo.computeVertexNormals();
  }
}

// Warna vertex untuk tampilan bobot: tulang terpilih memakai peta panas,
// mode Semua memakai warna sendi dominan dicampur menurut bobot.
function _wpCatWarna(THREE, entri) {
  const warna = entri.geo.attributes.color;
  if (!warna) return;
  const cTmp = new THREE.Color();
  for (let i = 0; i < entri.bobot.length; i++) {
    let r, g, b;
    if (WEIGHT_PAINT.tulang === 'semua') {
      r = g = b = 0;
      for (const e of entri.bobot[i]) {
        cTmp.setHex(_WP_WARNA_SENDI[e.nama] || 0x888888);
        r += cTmp.r * e.w; g += cTmp.g * e.w; b += cTmp.b * e.w;
      }
    } else {
      const e = entri.bobot[i].find(x => x.nama === WEIGHT_PAINT.tulang);
      [r, g, b] = _wpWarnaBobot(e ? e.w : 0);
    }
    warna.setXYZ(i, r, g, b);
  }
  warna.needsUpdate = true;
}

// Mesh terkait lain (kulit, aksesori, alat dipegang, sepatu telanjang)
// ikut tampil dengan bobot kaku sendi induknya, agar view mencakup
// semua objek karakter, bukan hanya outfit yang dideformasi.
function _wpSiapkanTampilObjekLain(THREE, karakter, wp) {
  if (wp.daftarTampil) return wp.daftarTampil;
  const peta = _wpPetaSendi(wp.sendi);
  const sudah = new Set(wp.daftar.map(e => e.mesh));
  const hasil = [];
  karakter.traverse(o => {
    if (!o || !o.isMesh || !o.geometry || sudah.has(o)) return;
    if (o.material && o.material.side === 1 && o.material.color &&
        typeof o.material.color.getHex === 'function' &&
        o.material.color.getHex() === 0x1b1210) return; // outline
    if (_wpDiabaikan(o, karakter)) return; // berkas/pool/lampu peran/senter/rig
    const induk = _wpSendiIndukMesh(o, karakter, peta) || 'pinggul';
    const geoLama = o.geometry;
    if (!geoLama.attributes || !geoLama.attributes.position) return;
    const geo = geoLama.clone();
    o.geometry = geo;
    for (const anak of o.children || []) {
      if (anak && anak.isMesh && anak.geometry === geoLama) anak.geometry = geo;
    }
    const jml = geo.attributes.position.count;
    const bobot = new Array(jml).fill([{ nama: induk, w: 1 }]);
    if (!geo.attributes.color) {
      geo.setAttribute('color',
        new THREE.BufferAttribute(new Float32Array(jml * 3), 3));
    }
    hasil.push({ mesh: o, geo, bobot, induk, bahanAsli: o.material, tampilBobot: false });
  });
  wp.daftarTampil = hasil;
  return hasil;
}

function _wpTerapkanTampilan(THREE, karakter, aktif) {
  const wp = karakter && karakter.userData && karakter.userData.weightPaint;
  if (!wp) return;
  if (!_wpMatTampil) {
    _wpMatTampil = new THREE.MeshBasicMaterial({ vertexColors: true });
  }
  wp.tampilAktif = !!aktif;
  const semua = [...wp.daftar, ..._wpSiapkanTampilObjekLain(THREE, karakter, wp)];
  for (const e of semua) {
    if (_wpDiabaikan(e.mesh, karakter)) {
      // Sembuhkan sisa pewarnaan view pada efek cahaya dari cache lama.
      if (e.tampilBobot) { e.mesh.material = e.bahanAsli; e.tampilBobot = false; }
      continue;
    }
    if (aktif) {
      if (!e.tampilBobot) { e.bahanAsli = e.mesh.material; e.tampilBobot = true; }
      _wpCatWarna(THREE, e);
      e.mesh.material = _wpMatTampil;
    } else if (e.tampilBobot) {
      e.mesh.material = e.bahanAsli;
      e.tampilBobot = false;
    }
  }
  // Outline disembunyikan selama view agar warna bobot terbaca bersih.
  const outlines = karakter.userData.daftarOutline || [];
  if (aktif) {
    wp.outlineTampilSebelum = outlines.map(o => o.visible);
    outlines.forEach(o => { o.visible = false; });
  } else if (wp.outlineTampilSebelum) {
    outlines.forEach((o, i) => { o.visible = wp.outlineTampilSebelum[i] !== false; });
    wp.outlineTampilSebelum = null;
  }
}

function aturWeightPaint(THREE, aktif, tulang) {
  WEIGHT_PAINT.aktif = !!aktif;
  if (tulang) WEIGHT_PAINT.tulang = tulang;
  for (const kar of _WP_REGISTRI) {
    _wpTerapkanTampilan(THREE, kar, WEIGHT_PAINT.aktif);
  }
  return WEIGHT_PAINT.aktif;
}

// Dipanggil tiap frame dari loop render: siapkan + deformasi karakter
// dekat kamera (pemain selalu), terapkan view bila menu aktif.
function perbaruiWeightPaintSemua(THREE, pemain, daftarAktor, posisiKamera) {
  const proses = (kar, selalu) => {
    if (!kar || !kar.position || !kar.userData || !kar.userData.sendi) return;
    if (!selalu && posisiKamera) {
      const dx = kar.position.x - posisiKamera.x;
      const dz = kar.position.z - posisiKamera.z;
      if (dx * dx + dz * dz > WEIGHT_PAINT.jarakMaks * WEIGHT_PAINT.jarakMaks) return;
    }
    if (!siapkanWeightPaint(THREE, kar)) return;
    // Sembuhkan sisa warna view (mis. telapak biru di masjid) bila view
    // sudah OFF tetapi material bobot masih terpasang.
    if (!WEIGHT_PAINT.aktif && kar.userData.weightPaint.tampilAktif) {
      _wpTerapkanTampilan(THREE, kar, false);
    }
    perbaruiWeightPaint(THREE, kar);
  };
  proses(pemain, true);
  if (Array.isArray(daftarAktor)) {
    for (const ak of daftarAktor) if (ak !== pemain) proses(ak, false);
  }
}

function statusWeightPaint() {
  let mesh = 0, vertex = 0, berbaur = 0;
  for (const kar of _WP_REGISTRI) {
    const wp = kar.userData.weightPaint;
    if (!wp) continue;
    for (const e of wp.daftar) {
      mesh++;
      vertex += e.bobot.length;
      for (const b of e.bobot) if (b.length > 1) berbaur++;
    }
  }
  return { karakter: _WP_REGISTRI.size, mesh, vertex, berbaur };
}
