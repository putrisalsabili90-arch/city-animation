// ============================================================================
// SISTEM PENCAHAYAAN REALISTIS & BERKAS CAHAYA VOLUMETRIK (sistem/lighting.js)
// Menggabungkan palet waktu (sistem/waktu.js) & cuaca (sistem/cuaca.js) agar
// warna dunia tetap cerah, bersih, dan tidak pucat, dengan bayangan halus
// 2048px, serta sorot lampu depan volumetrik & pendar rem yang seimbang.
// ============================================================================

const ATURAN_CAHAYA = typeof ATURAN_WAKTU !== 'undefined' ? ATURAN_WAKTU : {
  pagi: { id: 'pagi', nama: 'Pagi', langitBg: 0xbfe7ff, kabutWarna: 0xd2eeff, kabutKepadatan: 0.00095, hemiLangit: 0xf0f9ff, hemiTanah: 0x46783d, hemiKuat: 0.24, matahariWarna: 0xffe5b8, matahariKuat: 0.68, arahMatahari: [40, 22, 26], isiWarna: 0x93caf2, isiKuat: 0.07, kuatSpotKendaraan: 1.1, faktorBerkasKendaraan: 0.26 },
  siang: { id: 'siang', nama: 'Siang', langitBg: 0x8ecdf5, kabutWarna: 0xb2e0fa, kabutKepadatan: 0.00065, hemiLangit: 0xf4fbff, hemiTanah: 0x44753c, hemiKuat: 0.24, matahariWarna: 0xfff9ee, matahariKuat: 0.68, arahMatahari: [22, 46, 28], isiWarna: 0x9bcff5, isiKuat: 0.06, kuatSpotKendaraan: 0.65, faktorBerkasKendaraan: 0.10 },
  sore: { id: 'sore', nama: 'Sore', langitBg: 0xf0ab70, kabutWarna: 0xf3bc88, kabutKepadatan: 0.00105, hemiLangit: 0xffe2be, hemiTanah: 0x3a5c36, hemiKuat: 0.56, matahariWarna: 0xffc278, matahariKuat: 0.92, arahMatahari: [-44, 14, 24], isiWarna: 0x7ca7e0, isiKuat: 0.24, kuatSpotKendaraan: 2.6, faktorBerkasKendaraan: 0.52 },
  malam: { id: 'malam', nama: 'Malam', langitBg: 0x162b4d, kabutWarna: 0x1b3359, kabutKepadatan: 0.0016, hemiLangit: 0x4d76b3, hemiTanah: 0x13242b, hemiKuat: 0.36, matahariWarna: 0xa5c8ff, matahariKuat: 0.42, arahMatahari: [-26, 38, -24], isiWarna: 0x2d4b7a, isiKuat: 0.14, kuatSpotKendaraan: 4.8, faktorBerkasKendaraan: 0.88 }
};

const _cacheTeksturCahaya = new WeakMap();
const DAFTAR_LAMPU_OTONOM = [];

function bersihkanLampuOtonom() {
  DAFTAR_LAMPU_OTONOM.length = 0;
}

function daftarkanLampuOtonom(entri) {
  if (!entri || !entri.grup) return null;
  DAFTAR_LAMPU_OTONOM.push(entri);
  return entri;
}

function _posisiDuniaObjek(obj, lx = 0, ly = 0, lz = 0) {
  let x = lx, y = ly, z = lz;
  let cur = obj;
  while (cur) {
    const ry = (cur.rotation && cur.rotation.y) || 0;
    if (ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      const nx = x * c + z * s;
      const nz = -x * s + z * c;
      x = nx; z = nz;
    }
    if (cur.position) {
      x += cur.position.x || 0;
      y += cur.position.y || 0;
      z += cur.position.z || 0;
    }
    cur = cur.parent;
  }
  return { x, y, z };
}

function _objekTerlihat(obj, akarScene) {
  let cur = obj;
  let diAkar = !akarScene;
  while (cur) {
    if (cur.visible === false) return false;
    if (cur === akarScene) diAkar = true;
    cur = cur.parent;
  }
  return diAkar;
}

function _ambilCacheTekstur(THREE) {
  if (_cacheTeksturCahaya.has(THREE)) return _cacheTeksturCahaya.get(THREE);
  const res = { berkas: null, halo: null };
  if (typeof document !== 'undefined' && typeof THREE.CanvasTexture === 'function') {
    // 1. Tekstur gradasi berkas cahaya: terang lembut di dekat lensa lalu memudar mulus ke 0 di ujung
    const cB = document.createElement('canvas');
    cB.width = 64;
    cB.height = 128;
    const gB = cB.getContext('2d');
    if (gB && typeof gB.createImageData === 'function') {
      const img = gB.createImageData(cB.width, cB.height);
      const data = img.data;
      for (let y = 0; y < cB.height; y++) {
        // CanvasTexture flipY=true: y=0 -> v=1 (ujung rDekat di lensa), y=height-1 -> v=0 (ujung rJauh di udara)
        const dariLensa = y / (cB.height - 1);
        const awalLembut = Math.min(1, dariLensa / 0.07);
        const pudarUjung = Math.pow(Math.max(0, 1 - dariLensa), 2.95);
        const alphaY = awalLembut * pudarUjung;
        for (let x = 0; x < cB.width; x++) {
          const idx = (y * cB.width + x) * 4;
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          data[idx + 3] = Math.round(Math.max(0, Math.min(1, alphaY)) * 255);
        }
      }
      gB.putImageData(img, 0, 0);
    }
    const texBerkas = new THREE.CanvasTexture(cB);
    texBerkas.needsUpdate = true;
    res.berkas = texBerkas;

    // 2. Tekstur halo radial halus tanpa batas lingkaran tajam (Gaussian falloff ke 0)
    const cH = document.createElement('canvas');
    cH.width = 128;
    cH.height = 128;
    const gH = cH.getContext('2d');
    if (gH && typeof gH.createImageData === 'function') {
      const imgH = gH.createImageData(cH.width, cH.height);
      const dH = imgH.data;
      const mid = (cH.width - 1) * 0.5;
      for (let y = 0; y < cH.height; y++) {
        for (let x = 0; x < cH.width; x++) {
          const r = Math.hypot(x - mid, y - mid) / mid;
          const a = r >= 1 ? 0 : Math.exp(-r * r * 5.6) * Math.pow(1 - r, 1.35);
          const idx = (y * cH.width + x) * 4;
          dH[idx] = 255;
          dH[idx + 1] = 255;
          dH[idx + 2] = 255;
          dH[idx + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
        }
      }
      gH.putImageData(imgH, 0, 0);
    }
    const texHalo = new THREE.CanvasTexture(cH);
    texHalo.needsUpdate = true;
    res.halo = texHalo;
  }
  _cacheTeksturCahaya.set(THREE, res);
  return res;
}

function buatBerkasVolumetrik(THREE, induk, opsi = {}) {
  const tex = _ambilCacheTekstur(THREE);
  const rDekat = opsi.radiusDekat ?? 0.09;
  const rJauh = opsi.radiusJauh ?? 0.92;
  const panjang = opsi.panjang ?? 5.2;
  const warna = opsi.warna ?? 0xfff5d6;
  const opasitas = opsi.opacity ?? 0.22;
  const x = opsi.x || 0, y = opsi.y || 0, z = opsi.z || 0;
  const kemiringan = opsi.kemiringan !== undefined ? opsi.kemiringan : 0.11;

  const wadah = new THREE.Group();
  wadah.position.set(x, y, z);
  wadah.rotation.x = kemiringan;
  wadah.visible = false;
  if (induk) induk.add(wadah);

  const buatMat = (op, pakaiTek) => new THREE.MeshBasicMaterial({
    color: warna,
    map: pakaiTek || null,
    transparent: true,
    opacity: op,
    depthWrite: false,
    depthTest: true,
    // FrontSide saja: DoubleSide membuat 4 permukaan aditif bertumpuk saat
    // kerucut dilihat menyamping/menuju kamera -> berkas terbaca opak
    // (kerucut senter helm pemadam menutupi badan, audit ?v=117).
    side: THREE.FrontSide !== undefined ? THREE.FrontSide : 0,
    blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
  });

  // Lapis luar menyebar lembut + lapis inti lebih fokus, keduanya silinder terbuka (tanpa tutup lingkaran!)
  const geoLuar = new THREE.CylinderGeometry(rDekat, rJauh, panjang, 20, 1, true);
  const matLuar = buatMat(opasitas, tex.berkas);
  const meshLuar = new THREE.Mesh(geoLuar, matLuar);
  meshLuar.castShadow = false;
  meshLuar.receiveShadow = false;
  meshLuar.rotation.x = -Math.PI / 2;
  meshLuar.position.set(0, 0, panjang * 0.5);
  wadah.add(meshLuar);

  const geoInti = new THREE.CylinderGeometry(rDekat * 0.72, rJauh * 0.52, panjang * 0.85, 16, 1, true);
  const matInti = buatMat(opasitas * 0.55, tex.berkas);
  const meshInti = new THREE.Mesh(geoInti, matInti);
  meshInti.castShadow = false;
  meshInti.receiveShadow = false;
  meshInti.rotation.x = -Math.PI / 2;
  meshInti.position.set(0, 0, panjang * 0.425);
  wadah.add(meshInti);

  // Pendar halus langsung di muka lensa lampu (Sprite selalu menghadap kamera jika tersedia)
  const opLensa = Math.min(0.42, opasitas * 1.7);
  let pendarLensa, matLensa;
  if (tex.halo && typeof THREE.Sprite === 'function' && typeof THREE.SpriteMaterial === 'function') {
    matLensa = new THREE.SpriteMaterial({
      color: warna, map: tex.halo, transparent: true, opacity: opLensa, depthWrite: false,
      blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
    });
    pendarLensa = new THREE.Sprite(matLensa);
    pendarLensa.scale.set(rDekat * 4.4, rDekat * 4.4, 1);
  } else {
    matLensa = buatMat(opLensa, tex.halo);
    pendarLensa = new THREE.Mesh(new THREE.PlaneGeometry(rDekat * 4.2, rDekat * 4.2), matLensa);
  }
  pendarLensa.position.set(0, 0, 0.04);
  pendarLensa.castShadow = false;
  pendarLensa.receiveShadow = false;
  wadah.add(pendarLensa);

  wadah.userData.opasitasDasar = { luar: opasitas, inti: opasitas * 0.55, lensa: Math.min(0.42, opasitas * 1.7) };
  wadah.userData.bahanBerkas = [
    { mat: matLuar, rasio: 1.0 },
    { mat: matInti, rasio: 0.55 },
    { mat: matLensa, rasio: 1.7 }
  ];
  return wadah;
}

function buatHaloRem(THREE, induk, opsi = {}) {
  const tex = _ambilCacheTekstur(THREE);
  const ukuran = opsi.ukuran ?? 0.56;
  const warna = opsi.warna ?? 0xff223d;
  const opasitas = opsi.opacity ?? 0.72;
  const x = opsi.x || 0, y = opsi.y || 0, z = opsi.z || 0;

  const wadah = new THREE.Group();
  wadah.position.set(x, y, z);
  wadah.visible = false;
  // haloRemAntiBocor: halo lampu rem adalah VFX dinamis, bukan objek
  // dunia. Tanpa penanda ini LOD/merge statis bisa menghidupkan wadah
  // yang sengaja dimatikan -> gumpalan merah melayang di jalan siang
  // hari tanpa kendaraan terbaca (screenshot Jack di zebra Pasar).
  wadah.userData.dinamis = true;
  wadah.userData.tanpaMerge = true;
  wadah.userData.tanpaCullLOD = true;
  wadah.userData.haloRemAntiBocor = true;
  if (induk) induk.add(wadah);

  const buatHalo = (sk, op) => {
    const opsiMat = {
      color: warna,
      map: tex.halo || null,
      transparent: true,
      opacity: op,
      depthWrite: false,
      blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
    };
    if (tex.halo && typeof THREE.Sprite === 'function' && typeof THREE.SpriteMaterial === 'function') {
      const m = new THREE.Sprite(new THREE.SpriteMaterial(opsiMat));
      m.scale.set(ukuran * sk, ukuran * sk * 0.78, 1);
      wadah.add(m);
      return m;
    }
    const mat = new THREE.MeshBasicMaterial({ ...opsiMat, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ukuran * sk, ukuran * sk * 0.72), mat);
    wadah.add(m);
    return m;
  };

  // Dua lapis halo lembut menghadap kamera (inti terang + pendar luar) tanpa ujung kerucut tajam
  const hBelakang = buatHalo(1.05, opasitas);
  hBelakang.position.set(0, 0, -0.02);
  const hDalam = buatHalo(0.55, Math.min(0.95, opasitas * 1.25));
  hDalam.position.set(0, 0, -0.03);

  wadah.userData.opasitasDasar = opasitas;
  return wadah;
}

function aturIntensitasBerkasVolumetrik(berkas, faktor = 1) {
  if (!berkas || !berkas.userData || !Array.isArray(berkas.userData.bahanBerkas)) return;
  const f = Math.max(0, Math.min(1.5, faktor));
  const base = berkas.userData.opasitasDasar ? berkas.userData.opasitasDasar.luar : 0.22;
  for (let i = 0; i < berkas.userData.bahanBerkas.length; i++) {
    const item = berkas.userData.bahanBerkas[i];
    if (item && item.mat) item.mat.opacity = Math.min(0.85, base * item.rasio * f);
  }
}

function buatPendarTanahOtonom(THREE, induk, opsi = {}) {
  const tex = _ambilCacheTekstur(THREE);
  const lebar = opsi.lebar ?? 5.6;
  const panjang = opsi.panjang ?? lebar;
  const warna = opsi.warna ?? 0xffe49e;
  const opasitas = opsi.opacity ?? 0.34;
  const mat = new THREE.MeshBasicMaterial({
    color: warna,
    map: tex.halo || null,
    transparent: true,
    opacity: opasitas,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(lebar, panjang), mat);
  m.position.set(opsi.x || 0, opsi.y || 0.045, opsi.z || 0);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  m.receiveShadow = false;
  m.visible = false;
  m.userData.opasitasDasar = opasitas;
  if (induk) induk.add(m);
  return m;
}

function buatSistemLighting(THREE, scene, renderer) {
  const waktu = typeof buatSistemWaktu === 'function' ? buatSistemWaktu('siang') : null;
  const cuaca = typeof buatSistemCuaca === 'function' ? buatSistemCuaca('cerah') : null;
  let namaWaktu = 'siang';
  let namaCuaca = 'cerah';

  function _gabungPalet() {
    const pw = waktu ? waktu.ambil() : (ATURAN_CAHAYA[namaWaktu] || ATURAN_CAHAYA.siang);
    if (cuaca && typeof cuaca.gabungDenganWaktu === 'function') return cuaca.gabungDenganWaktu(pw);
    return pw;
  }

  const presetAwal = _gabungPalet();

  // bayanganHalusToon: PCFShadowMap (bukan PCFSoft blur lebar, bukan
  // Basic satu tap yang pixelate/bertangga — temuan Jack sapi/karakter).
  // PCF merata-ratakan texel tetangga secukupnya: tepi tetap tegas cel
  // satu nada tapi tidak bertangga. Resolusi 4096 preset Seimbang
  // (texel ~1,8cm) + snap grid texel di perbarui(). toneMapping dikelola
  // tunggal oleh postProcessingHDR (atau fallback ACESFilmic jika bypass)
  if (renderer) {
    if (renderer.shadowMap) {
      renderer.shadowMap.enabled = true;
      if (THREE.PCFShadowMap !== undefined) renderer.shadowMap.type = THREE.PCFShadowMap; // bayanganHalusToon
    }
    if (THREE.NoToneMapping !== undefined && 'toneMapping' in renderer) {
      renderer.toneMapping = THREE.NoToneMapping;
    }
    if ('toneMappingExposure' in renderer) renderer.toneMappingExposure = 1.0;
  }

  const langit = new THREE.HemisphereLight(presetAwal.hemiLangit, presetAwal.hemiTanah, presetAwal.hemiKuat);
  if (scene && typeof scene.add === 'function') scene.add(langit);

  const matahari = new THREE.DirectionalLight(presetAwal.matahariWarna, presetAwal.matahariKuat);
  matahari.position.set(...presetAwal.arahMatahari);
  matahari.castShadow = true;
  if (matahari.shadow) {
    if (matahari.shadow.mapSize && typeof matahari.shadow.mapSize.set === 'function') {
      matahari.shadow.mapSize.set(4096, 4096);
    }
    if ('bias' in matahari.shadow) matahari.shadow.bias = -0.00045; // baseline v1
    if ('normalBias' in matahari.shadow) matahari.shadow.normalBias = 0.02; // v145: 0,06 justru peter-panning, contact shadow kaki/ban hilang
    if ('radius' in matahari.shadow) matahari.shadow.radius = 1; // bayanganHalusToon: radius minimum
    if (matahari.shadow.camera) {
      matahari.shadow.camera.near = 1;
      matahari.shadow.camera.far = 190;
    }
  }
  if (scene && typeof scene.add === 'function') {
    scene.add(matahari);
    if (matahari.target) scene.add(matahari.target);
  }

  // Cahaya pantulan langit dari arah berlawanan agar bayangan tidak flat hitam pekat
  const cahayaIsi = new THREE.DirectionalLight(presetAwal.isiWarna, presetAwal.isiKuat);
  cahayaIsi.position.set(-22, 18, -24);
  if (scene && typeof scene.add === 'function') scene.add(cahayaIsi);

  const lampuDepanSpot = new THREE.SpotLight(0xfff5d8, 0, 34, 0.44, 0.72, 1.45);
  const lampuRemPoint = new THREE.PointLight(0xff203b, 0, 5.2, 1.9);
  const poolLampuJalan = [];
  const poolLampuInterior = [];
  for (let i = 0; i < 4; i++) {
    const pl = new THREE.PointLight(0xffdca3, 0, 18, 2.0);
    poolLampuJalan.push(pl);
    if (scene && typeof scene.add === 'function') scene.add(pl);
  }
  for (let i = 0; i < 4; i++) {
    const pi = new THREE.PointLight(0xfff3db, 0, 26, 1.15); // poolInteriorMasjid: 4 titik, decay landai agar dinding/karpet jauh dari fixture tetap terang
    poolLampuInterior.push(pi);
    if (scene && typeof scene.add === 'function') scene.add(pi);
  }
  if (scene && typeof scene.add === 'function') {
    scene.add(lampuDepanSpot);
    if (lampuDepanSpot.target) scene.add(lampuDepanSpot.target);
    scene.add(lampuRemPoint);
  }

  const kabut = typeof THREE.FogExp2 === 'function'
    ? new THREE.FogExp2(presetAwal.kabutWarna, presetAwal.kabutKepadatan)
    : null;

  // Benda langit & awan 3D dinamis (dunia/matahari.js, dunia/bulan.js, dunia/awan.js)
  const sistemMatahari = typeof buatSistemMatahari === 'function' ? buatSistemMatahari(THREE, scene) : null;
  const sistemBulan = typeof buatSistemBulan === 'function' ? buatSistemBulan(THREE, scene) : null;
  const sistemAwanPeta = typeof buatSistemAwan === 'function' ? buatSistemAwan(THREE, scene, { modeDunia: false }) : null;
  if (sistemAwanPeta && sistemAwanPeta.grup) sistemAwanPeta.grup.visible = false;
  const sistemVolumetric = typeof buatSistemVolumetricFog === 'function' ? buatSistemVolumetricFog(THREE, scene) : null;
  if (sistemVolumetric && sistemVolumetric.grup) sistemVolumetric.grup.visible = false;

  // HDRI equirectangular dengan PMREM; panorama prosedural tetap menjadi fallback untuk cuaca/waktu lain.
  let _pmremGen = null;
  let _envRT = null;
  let _envBgTexture = null;
  let _hdrSkyTexture = null;
  let _hdrDisplayTexture = null;
  let _hdrEnvRT = null;
  let _hdrMaterialStrengthSet = false;
  let _kunciEnvTerakhir = '';
  const _bisaPMREM = Boolean(
    renderer &&
    typeof document !== 'undefined' &&
    typeof THREE.PMREMGenerator === 'function' &&
    typeof THREE.CanvasTexture === 'function'
  );
  if (_bisaPMREM) {
    try {
      _pmremGen = new THREE.PMREMGenerator(renderer);
      if (typeof _pmremGen.compileEquirectangularShader === 'function') _pmremGen.compileEquirectangularShader();
    } catch (_) {
      _pmremGen = null;
    }
  }
  // HDRI di-embed sebagai skrip lokal agar tetap bisa dibaca saat index.html
  // dibuka lewat file://, ketika permintaan XHR ke berkas lokal diblokir.
  if (_bisaPMREM && typeof THREE.RGBELoader === 'function') {
    try {
      const payload = typeof globalThis !== 'undefined' ? globalThis.__KLOPPENHEIM_HDR_BASE64 : null;
      if (!payload) throw new Error('Payload HDRI lokal tidak tersedia');
      const encoded = atob(payload);
      const bytes = new Uint8Array(encoded.length);
      for (let i = 0; i < encoded.length; i++) bytes[i] = encoded.charCodeAt(i);
      const buffer = bytes.buffer;
      const parsed = new THREE.RGBELoader().parse(buffer);
      if (!parsed || !parsed.data || !parsed.width || !parsed.height) throw new Error('Data HDRI tidak valid');
      // HDRI Kloppenheim memuat matahari bakarnya sendiri di u=0,5995,
      // v=0,0855 (azimut 35,8°, elevasi 74,6°), sedangkan mesh matahari
      // dinamis siang berada di azimut 101,5°, elevasi 65,3°. Tanpa
      // penekanan ini latar/IBL menggambar matahari kedua yang tidak
      // sejajar cakram+halo mesh dan DirectionalLight. Batasi luminansi
      // cakram+halo HDRI sampai setara langit/awan; satu-satunya matahari
      // tampak dan sumber cahaya arah kini mesh dinamis yang sama.
      const _pusatMatahariHdri = { u: 0.59954, v: 0.085456 };
      const _radiusMatahariHdri = { u: 0.23, v: 0.125 }; // feather lebar agar tidak ada bercak tetesan
      const _jarakMatahariHdri = (x, y) => {
        let du = x / parsed.width - _pusatMatahariHdri.u;
        du -= Math.round(du);
        const dv = y / parsed.height - _pusatMatahariHdri.v;
        return Math.hypot(du / _radiusMatahariHdri.u, dv / _radiusMatahariHdri.v);
      };
      const _halusHdri = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const _x0Hdri = Math.floor((_pusatMatahariHdri.u - _radiusMatahariHdri.u) * parsed.width);
      const _x1Hdri = Math.ceil((_pusatMatahariHdri.u + _radiusMatahariHdri.u) * parsed.width);
      const _y1Hdri = Math.min(parsed.height - 1, Math.ceil((_pusatMatahariHdri.v + _radiusMatahariHdri.v) * parsed.height));
      for (let y = 0; y <= _y1Hdri; y++) {
        for (let xx = _x0Hdri; xx <= _x1Hdri; xx++) {
          const x = ((xx % parsed.width) + parsed.width) % parsed.width;
          const d = _jarakMatahariHdri(x, y);
          if (d >= 1) continue;
          const p = (y * parsed.width + x) * 4;
          const exp = parsed.data[p + 3];
          if (!exp) continue;
          const skala = Math.pow(2, exp - 136);
          const lum = (0.2126 * parsed.data[p] + 0.7152 * parsed.data[p + 1] + 0.0722 * parsed.data[p + 2]) * skala;
          const batas = 1.1 + (1 - _halusHdri(1, 0.5, d)) * 7;
          if (lum <= batas) continue;
          let faktorSkala = batas / lum;
          let expBaru = exp;
          while (faktorSkala < 0.5 && expBaru > 0) { expBaru--; faktorSkala *= 2; }
          parsed.data[p] = Math.round(parsed.data[p] * faktorSkala);
          parsed.data[p + 1] = Math.round(parsed.data[p + 1] * faktorSkala);
          parsed.data[p + 2] = Math.round(parsed.data[p + 2] * faktorSkala);
          parsed.data[p + 3] = expBaru;
        }
      }
      _hdrSkyTexture = new THREE.DataTexture(parsed.data, parsed.width, parsed.height, parsed.format, parsed.type);
      _hdrSkyTexture.encoding = THREE.RGBEEncoding;
      _hdrSkyTexture.mapping = THREE.EquirectangularReflectionMapping;
      _hdrSkyTexture.minFilter = THREE.NearestFilter;
      _hdrSkyTexture.magFilter = THREE.NearestFilter;
      _hdrSkyTexture.generateMipmaps = false;
      _hdrSkyTexture.flipY = true;
      _hdrSkyTexture.needsUpdate = true;
      _hdrEnvRT = _pmremGen.fromEquirectangular(_hdrSkyTexture);
      // HDR mentah dipakai untuk pencahayaan/refleksi. Latar diberi langit biru
      // siang yang cerah secara terpisah agar exposure HDRI tidak membuatnya kelabu.
      const canvasSky = document.createElement('canvas');
      canvasSky.width = parsed.width;
      canvasSky.height = parsed.height;
      const ctxSky = canvasSky.getContext('2d');
      const imageSky = ctxSky.createImageData(parsed.width, parsed.height);
      const sumber = parsed.data;
      const target = imageSky.data;
      const eksposurLatar = 1.05;
      const saturasiLatar = 1.18;
      const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      for (let p = 0, q = 0; p < sumber.length; p += 4, q += 4) {
        const y = Math.floor(q / 4 / parsed.width) / Math.max(1, parsed.height - 1);
        const exp = sumber[p + 3];
        const skala = exp > 0 ? Math.pow(2, exp - 128) / 255 * eksposurLatar : 0;
        const rLin = sumber[p] * skala;
        const gLin = sumber[p + 1] * skala;
        const bLin = sumber[p + 2] * skala;
        const lum = 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
        const mapped = [rLin, gLin, bLin].map((v) => {
          const c = Math.max(0, lum + (v - lum) * saturasiLatar);
          return Math.pow(c / (1 + c), 1 / 2.2);
        });
        // Buat bagian langit atas tetap biru terang; luminansi HDR hanya
        // menentukan awan terang, bukan membuat seluruh langit jadi abu-abu gelap.
        const bagianLangit = 1 - smooth(0.47, 0.55, y);
        const lumDisplay = 0.2126 * mapped[0] + 0.7152 * mapped[1] + 0.0722 * mapped[2];
        const awan = smooth(0.42, 0.76, lumDisplay);
        let biru = [0.10 + awan * 0.82, 0.48 + awan * 0.40, 0.86 + awan * 0.12];
        // Sisa halo HDRI di latar juga diratakan ke biru langit, agar
        // tidak tersisa cakram putih kedua di samping mesh matahari.
        const _pxHdri = (q / 4) % parsed.width;
        const _pyHdri = Math.floor(q / 4 / parsed.width);
        const _dHdri = _jarakMatahariHdri(_pxHdri, _pyHdri);
        if (_dHdri < 1) {
          // Inpaint halus: samakan dengan gradien langit setempat menurut
          // ketinggian (bukan biru jenuh datar yang jadi bercak tetesan),
          // pertahankan sedikit luminansi awan agar tidak ada lubang.
          const _fHdri = _halusHdri(1, 0.15, _dHdri);
          const _tY = Math.max(0, Math.min(1, y / 0.5));
          const _awanHdri = Math.min(awan, 0.30);
          const _biruHdri = [
            0.20 + _tY * 0.42 + _awanHdri * 0.45,
            0.50 + _tY * 0.30 + _awanHdri * 0.32,
            0.84 + _tY * 0.10 + _awanHdri * 0.10
          ];
          biru = biru.map((v, i) => v * (1 - _fHdri) + _biruHdri[i] * _fHdri);
        }
        target[q] = Math.round(255 * (mapped[0] * (1 - bagianLangit) + biru[0] * bagianLangit));
        target[q + 1] = Math.round(255 * (mapped[1] * (1 - bagianLangit) + biru[1] * bagianLangit));
        target[q + 2] = Math.round(255 * (mapped[2] * (1 - bagianLangit) + biru[2] * bagianLangit));
        target[q + 3] = 255;
      }
      ctxSky.putImageData(imageSky, 0, 0);
      _hdrDisplayTexture = new THREE.CanvasTexture(canvasSky);
      _hdrDisplayTexture.mapping = THREE.EquirectangularReflectionMapping;
      _hdrDisplayTexture.encoding = THREE.sRGBEncoding;
      _hdrDisplayTexture.minFilter = THREE.LinearFilter;
      _hdrDisplayTexture.magFilter = THREE.LinearFilter;
      _hdrDisplayTexture.generateMipmaps = false;
      _hdrDisplayTexture.needsUpdate = true;
    } catch (err) {
      console.warn('HDRI lokal tidak dapat diproses; memakai langit cadangan.', err);
    }
  }
  function _perbaruiIBL(fase, hujan, luar) {
    if (!scene) return;
    const pakaiHdriSiang = luar && !hujan && (fase === 'pagi' || fase === 'siang');
    if (pakaiHdriSiang && _hdrSkyTexture && _hdrDisplayTexture && _hdrEnvRT) {
      scene.background = _hdrDisplayTexture;
      scene.environment = _hdrEnvRT.texture;
      if (!_hdrMaterialStrengthSet && typeof scene.traverse === 'function') {
        scene.traverse((obj) => {
          const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
          for (const mat of mats) {
            if ('envMapIntensity' in mat) {
              // Baseline v1: envMapIntensity rata 0,12 (IBL hanya aksen;
              // env per-bahan tinggi v136 mencuci warna toon jadi pucat).
              const target = 0.12;
              if (mat.envMapIntensity !== target) {
                mat.envMapIntensity = target;
                mat.needsUpdate = true;
              }
            }
          }
        });
        _hdrMaterialStrengthSet = true;
      }
      return;
    }
    const kunci = `${fase}|${hujan ? 1 : 0}|${luar ? 1 : 0}`;
    if (kunci === _kunciEnvTerakhir) return;
    _kunciEnvTerakhir = kunci;
    try {
      const hexToCss = (h) => '#' + (h >>> 0).toString(16).padStart(6, '0');
      const envPal = (typeof ATURAN_VOLUMETRIC_FOG !== 'undefined' && ATURAN_VOLUMETRIC_FOG.warnaSkyPerFase && ATURAN_VOLUMETRIC_FOG.warnaSkyPerFase[fase])
        ? ATURAN_VOLUMETRIC_FOG.warnaSkyPerFase[fase]
        : { zenith: 0x1e6ec7, horizon: 0x9bd2f5, shaft: 0xfff3d4 };
      const palWaktu = (typeof ATURAN_CAHAYA !== 'undefined' && ATURAN_CAHAYA[fase]) ? ATURAN_CAHAYA[fase] : ATURAN_CAHAYA.siang;
      const cZen = luar ? (hujan ? 0x536273 : (palWaktu.langitBg || envPal.zenith)) : 0x2f3f48;
      const cHor = luar ? (hujan ? 0x808e9e : envPal.horizon) : 0x627782;
      const cGnd = luar ? (fase === 'malam' || fase === 'dini_hari' ? 0x0b121c : 0x354d2b) : 0x232b30;

      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 256;
      const g = cv.getContext('2d');
      if (!g) return;
      const campurHex = (a, b, t) => {
        const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
        const gg = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
        const bb = Math.round((a & 255) * (1 - t) + (b & 255) * t);
        return `rgb(${r},${gg},${bb})`;
      };
      // Kamera default hanya melihat pita langit v 0.38..0.50 (elevasi
      // 0..22°), jadi gradien zenit->horizon harus berubah DI pita itu,
      // bukan di atasnya; kalau tidak horizon terbaca flat satu warna.
      // Horizon hangat juga dilembutkan ke arah zenit agar tidak pekat.
      const cHorLembut = campurHex(cHor, cZen, 0.38);
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, hexToCss(cZen));
      grad.addColorStop(0.28, campurHex(cZen, cHor, 0.12));
      grad.addColorStop(0.38, campurHex(cZen, cHor, 0.38));
      grad.addColorStop(0.45, cHorLembut);
      grad.addColorStop(0.495, campurHex(cHor, cZen, 0.18));
      grad.addColorStop(0.52, campurHex(cHor, cGnd, 0.55));
      grad.addColorStop(0.58, hexToCss(cGnd));
      grad.addColorStop(1.0, hexToCss(cGnd));
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 256);

      // Cumulus yang jelas pada panorama equirectangular; tekstur ini juga menjadi sumber IBL.
      // Seed tetap membuat panorama stabil saat fase/cuaca diperbarui.
      const seedFase = ({ dini_hari: 11, sunrise: 23, pagi: 37, siang: 41, sore: 53, sunset: 67, malam: 79 })[fase] || 31;
      let seedAwan = seedFase + (hujan ? 101 : 0) + (luar ? 7 : 0);
      const acakAwan = () => ((seedAwan = (seedAwan * 16807) % 2147483647) - 1) / 2147483646;
      const warnaAwan = ({ dini_hari: [120, 145, 190], sunrise: [255, 226, 205], pagi: [255, 255, 255], siang: [255, 255, 255], sore: [255, 238, 214], sunset: [255, 205, 175], malam: [130, 155, 200] })[fase] || [255, 255, 255];
      const jumlahGumpal = hujan ? 19 : 24;
      for (let i = 0; i < jumlahGumpal; i++) {
        const cx = acakAwan() * 512;
        const cy = 68 + acakAwan() * 44;
        const lebar = (26 + acakAwan() * 34) * (hujan ? 1.2 : 1);
        const puffs = 4 + Math.floor(acakAwan() * 4);
        for (let j = 0; j < puffs; j++) {
          const x = cx + (j / Math.max(1, puffs - 1) - 0.5) * lebar * 1.22;
          const y = cy - acakAwan() * lebar * 0.24;
          const rx = lebar * (0.22 + acakAwan() * 0.15);
          const ry = rx * (0.48 + acakAwan() * 0.2);
          const a = hujan ? 0.26 : ((fase === 'malam' || fase === 'dini_hari') ? 0.22 : 0.38);
          const puff = g.createRadialGradient(x, y, rx * 0.12, x, y, rx);
          puff.addColorStop(0, `rgba(${warnaAwan[0]},${warnaAwan[1]},${warnaAwan[2]},${a})`);
          puff.addColorStop(0.72, `rgba(${warnaAwan[0]},${warnaAwan[1]},${warnaAwan[2]},${a * 0.85})`);
          puff.addColorStop(1, `rgba(${warnaAwan[0]},${warnaAwan[1]},${warnaAwan[2]},0)`);
          g.save();
          g.translate(x, y);
          g.scale(1, ry / rx);
          g.fillStyle = puff;
          g.beginPath();
          g.arc(0, 0, rx, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }

      // Tanpa pendaran matahari lukisan di panorama cadangan: posisinya
      // tetap, sedangkan mesh matahari bergerak mengikuti jam, sehingga
      // lukisan itu menjadi matahari kedua. Cakram+halo mesh dan cahaya
      // arah dinamis adalah satu-satunya matahari yang tampak.

      const eqTex = new THREE.CanvasTexture(cv);
      if (THREE.EquirectangularReflectionMapping !== undefined) eqTex.mapping = THREE.EquirectangularReflectionMapping;
      if (THREE.sRGBEncoding !== undefined && 'encoding' in eqTex) eqTex.encoding = THREE.sRGBEncoding;
      eqTex.needsUpdate = true;

      const lamaBg = _envBgTexture;
      _envBgTexture = eqTex;
      if (luar) scene.background = eqTex;
      if (lamaBg && lamaBg !== eqTex && typeof lamaBg.dispose === 'function') lamaBg.dispose();

      if (!_pmremGen) return;
      // Env-only kontras tinggi (audit v136: fresnel kaca & clearcoat cat
      // tak terbaca karena env gradien flat -> refleksi seragam). Latar
      // tampak tetap eqTex; PMREM dari salinan ber-pita horizon terang,
      // tanah gelap, siluet blok bangunan, dan malam: glow amber kota +
      // titik bulan -> pantulan punya arah/bentuk di kaca & cat.
      const cvEnv = document.createElement('canvas');
      cvEnv.width = 512; cvEnv.height = 256;
      const gEnv = cvEnv.getContext('2d');
      let envTex = eqTex;
      if (gEnv) {
        gEnv.drawImage(cv, 0, 0);
        const malamEnv = fase === 'malam' || fase === 'dini_hari';
        const pita = gEnv.createLinearGradient(0, 104, 0, 140);
        if (malamEnv) {
          pita.addColorStop(0, 'rgba(255,166,77,0)');
          pita.addColorStop(0.72, 'rgba(255,150,60,0.85)'); // glow amber kota di horizon
          pita.addColorStop(1, 'rgba(20,16,12,0.95)');
        } else {
          pita.addColorStop(0, 'rgba(255,255,255,0)');
          pita.addColorStop(0.70, 'rgba(255,252,240,0.95)'); // horizon terang
          pita.addColorStop(1, 'rgba(24,34,24,0.92)'); // tanah gelap kontras
        }
        gEnv.fillStyle = pita;
        gEnv.fillRect(0, 104, 512, 36);
        gEnv.fillStyle = malamEnv ? 'rgba(8,10,16,0.96)' : 'rgba(30,42,34,0.94)';
        gEnv.fillRect(0, 140, 512, 116);
        // Siluet blok bangunan keliling horizon: variasi azimut refleksi.
        let seedBlok = seedFase * 31 + 7;
        const acakBlok = () => ((seedBlok = (seedBlok * 16807) % 2147483647) - 1) / 2147483646;
        for (let x = 0; x < 512;) {
          const wBlok = 18 + acakBlok() * 42;
          const hBlok = 10 + acakBlok() * 30;
          gEnv.fillStyle = malamEnv ? 'rgba(12,16,26,0.98)' : 'rgba(52,66,74,0.96)';
          gEnv.fillRect(x, 132 - hBlok, wBlok, hBlok + 8);
          if (malamEnv) { // jendela amber kecil: sparkle refleksi malam
            gEnv.fillStyle = 'rgba(255,176,92,0.95)';
            for (let j = 0; j < 7; j++) gEnv.fillRect(x + 3 + acakBlok() * (wBlok - 6), 134 - hBlok + acakBlok() * hBlok, 2.2, 2.8);
          }
          x += wBlok + 3 + acakBlok() * 10;
        }
        if (malamEnv) { // titik bulan env-only: highlight specular terarah
          const bulanEnv = gEnv.createRadialGradient(356, 52, 1, 356, 52, 26);
          bulanEnv.addColorStop(0, 'rgba(235,244,255,1)');
          bulanEnv.addColorStop(0.18, 'rgba(190,214,255,0.85)');
          bulanEnv.addColorStop(1, 'rgba(150,180,240,0)');
          gEnv.fillStyle = bulanEnv;
          gEnv.fillRect(322, 18, 68, 68);
        } else if (!hujan) { // pendaran langit terang env-only (bukan cakram matahari latar)
          const langitEnv = gEnv.createRadialGradient(150, 58, 4, 150, 58, 120);
          langitEnv.addColorStop(0, 'rgba(255,255,250,0.75)');
          langitEnv.addColorStop(1, 'rgba(255,255,250,0)');
          gEnv.fillStyle = langitEnv;
          gEnv.fillRect(20, 0, 260, 150);
        }
        envTex = new THREE.CanvasTexture(cvEnv);
        if (THREE.EquirectangularReflectionMapping !== undefined) envTex.mapping = THREE.EquirectangularReflectionMapping;
        if (THREE.sRGBEncoding !== undefined && 'encoding' in envTex) envTex.encoding = THREE.sRGBEncoding;
        envTex.needsUpdate = true;
      }
      const baruRT = _pmremGen.fromEquirectangular(envTex);
      if (envTex !== eqTex && typeof envTex.dispose === 'function') envTex.dispose();
      if (_envRT && typeof _envRT.dispose === 'function') _envRT.dispose();
      _envRT = baruRT;
      scene.environment = _envRT.texture;
    } catch (_) {
      if (_pmremGen) scene.environment = null;
    }
  }
  _perbaruiIBL('siang', false, true);
  let jamSimulasi = waktu ? waktu.ambilJam() : 12.25;
  let akWaktuLangit = 0;
  let akCekLampu = 99;
  let lastLampuFx = NaN;
  let lastLampuFz = NaN;
  let lastLampuKunci = '';
  let lastJalanMenyala = 0;
  const slotJalan = [null, null, null, null]; // kunci kandidat per slot pool (sticky)
  const slotInterior = [null, null];
  let lastInteriorMenyala = 0;
  let infoLangitTerakhir = { jam: jamSimulasi, fase: namaWaktu, matahari: null, bulan: null, awan: null };

  function _aturWarna(obj, hex) {
    if (obj && obj.color && typeof obj.color.setHex === 'function') obj.color.setHex(hex);
  }

  function _aturFrustumBayangan(rentang) {
    if (!matahari.shadow || !matahari.shadow.camera) return;
    const c = matahari.shadow.camera;
    if (c.left !== -rentang) {
      c.left = -rentang;
      c.right = rentang;
      c.top = rentang;
      c.bottom = -rentang;
      if (typeof c.updateProjectionMatrix === 'function') c.updateProjectionMatrix();
    }
  }

  function _terapkanPalet(p) {
    _aturWarna(langit, p.hemiLangit);
    if (langit.groundColor && typeof langit.groundColor.setHex === 'function') langit.groundColor.setHex(p.hemiTanah);
    langit.intensity = p.hemiKuat;

    _aturWarna(matahari, p.matahariWarna);
    matahari.intensity = p.matahariKuat;
    _aturWarna(cahayaIsi, p.isiWarna);
    cahayaIsi.intensity = p.isiKuat;

    if (kabut) {
      _aturWarna(kabut, p.kabutWarna);
      kabut.density = p.kabutKepadatan;
    }
  }

  function aturWaktu(nama = 'siang') {
    if (ATURAN_CAHAYA[nama]) namaWaktu = nama;
    if (waktu) {
      waktu.atur(namaWaktu);
      jamSimulasi = waktu.ambilJam();
    } else if (ATURAN_CAHAYA[namaWaktu] && typeof ATURAN_CAHAYA[namaWaktu].jamDefault === 'number') {
      jamSimulasi = ATURAN_CAHAYA[namaWaktu].jamDefault;
    }
    const p = _gabungPalet();
    _terapkanPalet(p);
    return p;
  }

  function aturJam(jamBaru = 12.25) {
    if (waktu && typeof waktu.aturJam === 'function') {
      const res = waktu.aturJam(jamBaru);
      jamSimulasi = res.jam;
      namaWaktu = res.fase;
    } else {
      jamSimulasi = ((Number(jamBaru) || 0) % 24 + 24) % 24;
      if (typeof tentukanFaseDariJam === 'function') namaWaktu = tentukanFaseDariJam(jamSimulasi);
    }
    const p = _gabungPalet();
    _terapkanPalet(p);
    return { jam: jamSimulasi, fase: namaWaktu, preset: p };
  }

  function aturSiklusOtomatis(aktif, kecepatan = null) {
    if (waktu && typeof waktu.aturSiklusOtomatis === 'function') {
      return waktu.aturSiklusOtomatis(aktif, kecepatan);
    }
    return false;
  }

  function aturCuaca(nama = 'cerah') {
    namaCuaca = (nama === 'hujan') ? 'hujan' : 'cerah';
    if (cuaca) cuaca.atur(namaCuaca);
    const p = _gabungPalet();
    _terapkanPalet(p);
    return p;
  }

  function perbarui(opsi = {}) {
    const dtLangit = typeof opsi.dt === 'number' && Number.isFinite(opsi.dt) ? Math.min(Math.max(opsi.dt, 0), 0.12) : 0.016;
    akWaktuLangit += dtLangit;
    if (waktu && typeof waktu.apakahOtomatis === 'function' && waktu.apakahOtomatis() && opsi.diPeta) {
      const majuH = waktu.maju(dtLangit);
      jamSimulasi = majuH.jam;
      namaWaktu = majuH.fase;
    }
    if (opsi.hujan !== undefined) {
      const targetC = opsi.hujan ? 'hujan' : 'cerah';
      if (targetC !== namaCuaca) {
        namaCuaca = targetC;
        if (cuaca) cuaca.atur(namaCuaca);
      }
    }
    const p = _gabungPalet();
    if (typeof perbaruiDeteksiGelap === 'function') {
      perbaruiDeteksiGelap(jamSimulasi, { hujan: namaCuaca === 'hujan', cuaca: opsi.cuaca || namaCuaca, fase: namaWaktu });
    }
    const luar = !!(opsi.diPeta || opsi.diDunia);
    const malamGelap = namaWaktu === 'malam' || namaWaktu === 'dini_hari';
    const malamAtauSore = malamGelap || namaWaktu === 'sore' || namaWaktu === 'sunset' || namaWaktu === 'sunrise';

    if (scene) {
      if (luar) {
        if (_envBgTexture) scene.background = _envBgTexture;
        else if (scene.background && typeof scene.background.setHex === 'function') scene.background.setHex(p.langitBg);
        else scene.background = new THREE.Color(p.langitBg);
        if (kabut) {
          _aturWarna(kabut, p.kabutWarna);
          kabut.density = opsi.diPeta
            ? (opsi.overviewPeta ? 0.00012 : Math.min(p.kabutKepadatan * 0.35, 0.00028))
            : p.kabutKepadatan;
        }
        scene.fog = kabut;
      } else {
        // Etalase ikut fase waktu (audit ?v=120: malam langit tetap siang):
        // latar = zenith fase, bukan warna studio tetap.
        if (scene.background && typeof scene.background.setHex === 'function') scene.background.setHex(p.langitBg);
        else scene.background = new THREE.Color(p.langitBg);
        scene.fog = null;
      }
    }

    _aturWarna(langit, p.hemiLangit);
    if (langit.groundColor && typeof langit.groundColor.setHex === 'function') {
      langit.groundColor.setHex(p.hemiTanah);
    }
    const penguatOverview = (opsi.overviewPeta && malamGelap) ? 1.45 : 1.0; // topdown malam terbaca
    langit.intensity = (luar ? p.hemiKuat : (malamGelap ? Math.max(p.hemiKuat, 0.20) : Math.max(p.hemiKuat, 0.34))) * penguatOverview;
    _aturWarna(matahari, p.matahariWarna);
    matahari.intensity = (luar ? p.matahariKuat : (malamGelap ? Math.max(p.matahariKuat, 0.16) : Math.max(p.matahariKuat, 0.22))) * penguatOverview;
    matahari.castShadow = !(malamGelap || opsi.overviewPeta); // shadow pass malam/topdown: DC besar, nyaris tak terlihat
    _aturWarna(cahayaIsi, p.isiWarna);
    cahayaIsi.intensity = luar ? p.isiKuat : Math.min(p.isiKuat, 0.08);

    const fokus = opsi.fokus || { x: 0, y: 0, z: 0 };
    // Perbarui Matahari 3D, Bulan + Bintang 3D, dan Awan 3D realistis mengikuti jam & fase waktu!
    const jarakLangit = opsi.diPeta ? 310 : 88;
    const stMatahari = sistemMatahari
      ? sistemMatahari.perbarui(jamSimulasi, namaWaktu, { fokus, hujan: namaCuaca === 'hujan', jarak: jarakLangit, tampil: true })
      : null;
    const stBulan = sistemBulan
      ? sistemBulan.perbarui(jamSimulasi, namaWaktu, { fokus, hujan: namaCuaca === 'hujan', jarak: jarakLangit * 0.96, waktuAnim: akWaktuLangit, tampil: true })
      : null;
    // Pertahankan awan volumetrik di latar dan tambahkan lapisan cumulus 3D.
    // Shader saja tampak seperti gradien pada beberapa perangkat/driver WebGL.
    const stAwan = sistemAwanPeta
      ? sistemAwanPeta.perbarui(dtLangit, akWaktuLangit, {
        fase: namaWaktu,
        hujan: namaCuaca === 'hujan',
        tampil: Boolean(opsi.diPeta) && !(_hdrSkyTexture && _hdrEnvRT && namaCuaca !== 'hujan' && (namaWaktu === 'pagi' || namaWaktu === 'siang')),
        fokus
      })
      : null;
    infoLangitTerakhir = {
      jam: jamSimulasi,
      teksJam: typeof formatJamWIB === 'function' ? formatJamWIB(jamSimulasi) : `${Math.floor(jamSimulasi)}:00`,
      fase: namaWaktu,
      matahari: stMatahari,
      bulan: stBulan,
      awan: stAwan,
      gelap: (typeof STATUS_GELAP_OTOMATIS !== 'undefined' ? { ...STATUS_GELAP_OTOMATIS } : null)
    };

    const arahLangitDinamis = luar
      ? (malamGelap && stBulan && stBulan.arahCahaya
        ? stBulan.arahCahaya
        : (stMatahari && stMatahari.terlihat && stMatahari.arahCahaya ? stMatahari.arahCahaya : p.arahMatahari))
      : [6, 10, 8];
    const [ax, ay, az] = arahLangitDinamis;
    _perbaruiIBL(namaWaktu, namaCuaca === 'hujan', luar);
    const idCuacaAktif = opsi.cuaca || namaCuaca || 'cerah';
    const isHujanAktif = (typeof ATURAN_CUACA !== 'undefined' && ATURAN_CUACA[idCuacaAktif]) ? Boolean(ATURAN_CUACA[idCuacaAktif].hujan) : (idCuacaAktif === 'hujan');
    const statusVolumetric = sistemVolumetric
      ? sistemVolumetric.perbarui({ diPeta: opsi.diPeta, diDunia: opsi.diDunia, fase: namaWaktu, hujan: isHujanAktif, cuaca: idCuacaAktif, kilat: opsi.kilat || 0, waktu: akWaktuLangit, fokus, arahMatahari: arahLangitDinamis, paletLangit: p })
      : null;
    // Gunakan panorama equirectangular sebagai langit tampak di mode peta.
    // Kubah shader sebelumnya menutup panorama dan menghasilkan gradien polos.
    if (opsi.diPeta && sistemVolumetric && sistemVolumetric.meshAtmosfer) {
      sistemVolumetric.meshAtmosfer.visible = false;
    }
    if (renderer && 'toneMappingExposure' in renderer) {
      renderer.toneMappingExposure = namaWaktu === 'malam' || namaWaktu === 'dini_hari' ? 0.94 : 1.0; // karakter neon tidak menyala malam
    }
    const jarakBayangan = opsi.diPeta ? 36 : (opsi.diDunia ? 22 : 7); // v144: 28m memotong bayangan bangunan di tepi layar
    _aturFrustumBayangan(jarakBayangan);

    // Snap koordinat bayangan ke grid texel aktual (1024/2048) agar bayangan tanah bebas shimmering
    const ukShadow = (matahari.shadow && matahari.shadow.mapSize && matahari.shadow.mapSize.x) ? matahari.shadow.mapSize.x : 1024;
    const langkahGrid = (jarakBayangan * 2) / ukShadow;
    const fx = Math.round((fokus.x || 0) / langkahGrid) * langkahGrid;
    const fz = Math.round((fokus.z || 0) / langkahGrid) * langkahGrid;
    const fy = fokus.y || 0;
    matahari.position.set(fx + ax, fy + ay, fz + az);
    if (matahari.target && matahari.target.position) matahari.target.position.set(fx, fy, fz);
    cahayaIsi.position.set(fx - ax * 0.6, fy + Math.max(12, ay * 0.7), fz - az * 0.6);

    const k = opsi.kendaraan;
    const nyalaDepan = !!(k && opsi.mengemudi && opsi.lampuAktif !== false);
    if (nyalaDepan && k.position) {
      const kd = (k.userData && k.userData.kendaraan) || {};
      const roda2 = kd.jenis === 'motor' || kd.jenis === 'skuter';
      const ry = ((k.rotation && k.rotation.y) || 0) + (opsi.sudutStir || 0) * 0.45;
      const dx = Math.sin(ry), dz = Math.cos(ry);
      const majuMuka = roda2 ? 0.72 : 2.15;
      lampuDepanSpot.position.set(k.position.x + dx * majuMuka, k.position.y + (roda2 ? 0.84 : 0.72), k.position.z + dz * majuMuka);
      if (lampuDepanSpot.target && lampuDepanSpot.target.position) {
        lampuDepanSpot.target.position.set(k.position.x + dx * 15, Math.max(-2, k.position.y - 0.35), k.position.z + dz * 15);
      }
      lampuDepanSpot.intensity = p.kuatSpotKendaraan;
      lampuDepanSpot.visible = lampuDepanSpot.intensity > 0.001;

      const remNyala = !!(opsi.lampuRem || opsi.rem);
      const mundurBel = roda2 ? -1.06 : -2.25;
      lampuRemPoint.position.set(k.position.x + Math.sin((k.rotation && k.rotation.y) || 0) * mundurBel, k.position.y + 0.82, k.position.z + Math.cos((k.rotation && k.rotation.y) || 0) * mundurBel);
      lampuRemPoint.intensity = remNyala ? (malamAtauSore || namaCuaca === 'hujan' ? 2.4 : 1.15) : 0.22;
      lampuRemPoint.visible = lampuRemPoint.intensity > 0.001;
    } else {
      lampuDepanSpot.intensity = 0;
      lampuDepanSpot.visible = false;
      lampuRemPoint.intensity = 0;
      lampuRemPoint.visible = false;
    }

    // Penerangan otonom lampu jalan & interior saat malam, dini_hari, sunset, sore, sunrise, atau hujan
    const malam = namaWaktu === 'malam' || namaWaktu === 'dini_hari';
    const sunset = namaWaktu === 'sunset';
    const sore = namaWaktu === 'sore';
    const sunrise = namaWaktu === 'sunrise';
    const hujan = namaCuaca === 'hujan';
    const otonomAktif = malam || sunset || sore || sunrise || hujan;
    const faktorOtonom = malam ? 1.0 : (sunset ? 0.80 : (sore ? 0.58 : (sunrise ? 0.42 : (hujan ? 0.45 : 0))));

    // Throttle pemindaian & pengurutan DAFTAR_LAMPU_OTONOM setiap 0.22 detik (atau segera saat fase/cuaca/posisi berubah)
    akCekLampu += dtLangit;
    const modeHematLampu = typeof ATURAN_LOD !== 'undefined' && ATURAN_LOD.presetAktif === 'performa';
    const kunciLampu = `${namaWaktu}|${namaCuaca}|${luar ? 1 : 0}|${DAFTAR_LAMPU_OTONOM.length}|${modeHematLampu ? 1 : 0}`;
    const geserLampuSq = Number.isFinite(lastLampuFx) ? ((fx - lastLampuFx) * (fx - lastLampuFx) + (fz - lastLampuFz) * (fz - lastLampuFz)) : Infinity;
    if (akCekLampu >= 0.35 || kunciLampu !== lastLampuKunci || geserLampuSq > 9.0) {
      akCekLampu = 0;
      lastLampuKunci = kunciLampu;
      lastLampuFx = fx;
      lastLampuFz = fz;
      const kandidatJalan = [];
      const kandidatInterior = [];
      for (let i = 0; i < DAFTAR_LAMPU_OTONOM.length; i++) {
        const ent = DAFTAR_LAMPU_OTONOM[i];
        if (!ent || !ent.grup) continue;
        const terlihat = _objekTerlihat(ent.grup, scene);
        // Lampu interior menyala SELALU (siang juga): ruangan beratap
        // gelap tanpa lampu plafon (masjid temuan Jack). Lampu jalan
        // tetap hanya saat gelap/sore/hujan.
        const nyala = terlihat && (otonomAktif || ent.tipe === 'interior');
        // Posisi dunia di-cache: grup lampu statis, hitung sekali saja.
        if (!ent._wpCache && Array.isArray(ent.posisiLokal)) {
          ent._wpCache = ent.posisiLokal.map(lp => _posisiDuniaObjek(ent.grup, lp.x || 0, lp.y || 0, lp.z || 0));
        }
        // Jarak grup = lampu TERDEKAT, bukan lampu pertama: jembatan
        // panjang (TPA) dulu glow-nya mati total saat pemain jauh dari
        // lampu pertama walau berdiri di samping lampu lain.
        let distGrup = 0;
        if (ent._wpCache && ent._wpCache.length) {
          distGrup = Infinity;
          for (const wp of ent._wpCache) distGrup = Math.min(distGrup, Math.hypot(wp.x - fx, wp.z - fz));
        }

        if (Array.isArray(ent.panelMaterial)) {
          const hexEmissive = nyala
            ? (malam ? (ent.warnaNyala ?? 0xffe8a3) : (ent.warnaSore ?? 0xffd27d))
            : (ent.warnaMati ?? 0x262d38);
          if (ent._hexEmissiveTerakhir !== hexEmissive) {
            ent._hexEmissiveTerakhir = hexEmissive;
            for (let m = 0; m < ent.panelMaterial.length; m++) {
              const mat = ent.panelMaterial[m];
              if (mat && mat.emissive && typeof mat.emissive.setHex === 'function') {
                mat.emissive.setHex(hexEmissive);
                // HDR emissive >1 agar bright-pass bloom menangkap lampu/sign
                if ('emissiveIntensity' in mat) mat.emissiveIntensity = nyala ? (malam ? 2.8 : 1.7) : 0.08;
              }
            }
          }
        }
        // Berkas volumetrik & pendar tanah: hanya dekat pemain. Dulu SEMUA
        // tiang di peta menyala tiap malam (ratusan mesh transparan aditif =
        // overdraw + draw call), penyebab utama drop FPS malam.
        const fxTampil = nyala && distGrup <= 60;
        if (Array.isArray(ent.berkas)) {
          for (let b = 0; b < ent.berkas.length; b++) {
            const bk = ent.berkas[b];
            if (!bk) continue;
            bk.visible = fxTampil;
            if (fxTampil) {
              const faktorBerkas = malam ? 1.0 : (sunset ? 0.55 : (sore ? 0.16 : (sunrise ? 0.20 : (hujan ? 0.45 : 0))));
              aturIntensitasBerkasVolumetrik(bk, faktorBerkas);
            }
          }
        }
        if (Array.isArray(ent.pendar)) {
          for (let d = 0; d < ent.pendar.length; d++) {
            const pd = ent.pendar[d];
            if (!pd) continue;
            pd.visible = fxTampil;
            if (fxTampil && pd.material) {
              pd.material.opacity = (pd.userData.opasitasDasar || 0.32) * (malam ? 1.0 : faktorOtonom * 0.45);
            }
          }
        }

        if (nyala && Array.isArray(ent.posisiLokal)) {
          const defaultIntenMalam = ent.tipe === 'interior' ? 1.5 : 1.25;
          const defaultIntenSore = ent.tipe === 'interior' ? 1.35 : 0.62;
          const faktorEnt = ent.tipe === 'interior' && !otonomAktif ? 1.0 : faktorOtonom; // interior beratap: siang pun lampu plafon penuh, bukan 0,72
          const inten = (malam ? (ent.intensitasMalam ?? defaultIntenMalam) : (ent.intensitasSore ?? defaultIntenSore)) * faktorEnt;
          const jarakMaks = ent.jarak ?? (ent.tipe === 'interior' ? 22 : 18);
          const batasCari = ent.tipe === 'interior' ? 95 : 75;
          for (let pt = 0; pt < ent.posisiLokal.length; pt++) {
            const wp = ent._wpCache[pt];
            const dist = Math.hypot(wp.x - fx, wp.z - fz);
            if (dist <= batasCari * 1.35) {
              const rek = { kunci: i + ':' + pt, wp, dist, inten, jarak: jarakMaks, warna: ent.warnaCahaya, batasCari };
              if (ent.tipe === 'interior') kandidatInterior.push(rek);
              else kandidatJalan.push(rek);
            }
          }
        }
      }

      kandidatJalan.sort((a, b) => a.dist - b.dist);
      kandidatInterior.sort((a, b) => a.dist - b.dist);
      const batasJalan = modeHematLampu ? 2 : poolLampuJalan.length;
      const batasInt = modeHematLampu ? 2 : poolLampuInterior.length;
      // Penugasan slot STICKY: lampu pool yang sudah menyala dipertahankan
      // selama kandidatnya masih dalam jangkauan longgar. Mengubah jumlah
      // lampu visible memaksa Three.js me-recompile shader SEMUA material
      // (hang sesaat) — dulu itu terjadi berulang saat berjalan malam hari.
      const terapkanPool = (pool, slot, kandidat, batas) => {
        const petaKandidat = new Map(kandidat.map(k => [k.kunci, k]));
        const terpakai = new Set();
        let menyala = 0;
        for (let i = 0; i < pool.length; i++) {
          const pl = pool[i];
          let kd = null;
          if (i < batas && slot[i] && petaKandidat.has(slot[i])) {
            const lama = petaKandidat.get(slot[i]);
            if (lama.dist <= lama.batasCari * 1.35) kd = lama;
          }
          if (!kd && i < batas) {
            for (const k of kandidat) {
              if (k.dist <= k.batasCari && !terpakai.has(k.kunci)) { kd = k; break; }
            }
          }
          if (kd && kd.inten > 0.001) {
            slot[i] = kd.kunci;
            terpakai.add(kd.kunci);
            pl.position.set(kd.wp.x, kd.wp.y, kd.wp.z);
            pl.intensity = kd.inten;
            pl.distance = kd.jarak;
            pl.visible = true;
            if (kd.warna !== undefined) _aturWarna(pl, kd.warna);
            menyala++;
          } else {
            slot[i] = null;
            pl.intensity = 0;
            pl.visible = false;
          }
        }
        return menyala;
      };
      lastJalanMenyala = terapkanPool(poolLampuJalan, slotJalan, kandidatJalan, batasJalan);
      lastInteriorMenyala = terapkanPool(poolLampuInterior, slotInterior, kandidatInterior, batasInt);
    }

    return {
      waktu: namaWaktu,
      jam: jamSimulasi,
      teksJam: infoLangitTerakhir.teksJam,
      cuaca: namaCuaca,
      preset: p,
      langit: infoLangitTerakhir,
      volumetric: statusVolumetric,
      faktorBerkas: p.faktorBerkasKendaraan,
      lampuOtonomAktif: otonomAktif,
      jumlahJalanMenyala: lastJalanMenyala,
      jumlahInteriorMenyala: lastInteriorMenyala
    };
  }

  return {
    langit,
    matahari,
    cahayaIsi,
    lampuDepanSpot,
    lampuRemPoint,
    poolLampuJalan,
    poolLampuInterior,
    kabut,
    sistemMatahari,
    sistemBulan,
    sistemAwan: sistemAwanPeta,
    sistemVolumetric,
    aturWaktu,
    aturJam,
    aturSiklusOtomatis,
    apakahOtomatis: () => (waktu && typeof waktu.apakahOtomatis === 'function' ? waktu.apakahOtomatis() : false),
    ambilJam: () => jamSimulasi,
    ambilFormatJam: () => (typeof formatJamWIB === 'function' ? formatJamWIB(jamSimulasi) : `${Math.floor(jamSimulasi)}:00`),
    ambilInfoLangit: () => infoLangitTerakhir,
    aturCuaca,
    ambilWaktu: () => namaWaktu,
    ambilCuaca: () => namaCuaca,
    faktorBerkasSaatIni: () => _gabungPalet().faktorBerkasKendaraan,
    perbarui
  };
}
