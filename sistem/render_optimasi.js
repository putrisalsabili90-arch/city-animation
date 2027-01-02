// ============================================================================
// PENGELOLA OPTIMASI RENDER WEBGL & FPS ADAPTIF (sistem/render_optimasi.js)
// - Mengatur resolusi Shadow Map adaptif per preset LOD (Performa 1024px,
//   Seimbang/Tinggi/Ultra 4096px; bayangan PCF halus toon butuh texel
//   kecil agar tepi tegasnya tidak pixelate: frustum peta 72m / 4096
//   = texel 1,8cm) serta Shadow Map Frame-Cadence
//   (`shadowMap.autoUpdate = false` pada preset hemat agar tidak me-render
//   ulang seluruh shadow pass 60x/detik bila fokus tidak berpindah jauh).
// - Culling `castShadow` aktor yang berada di luar frustum bayangan (> 28m)
//   untuk mengurangi traversal & draw call pada shadow pass secara drastis.
// - Adaptive DPR Scaler otomatis menjaga FPS tetap tinggi (45-60 FPS) pada
//   perangkat laptop/GPU terintegrasi tanpa mengorbankan ketajaman visual.
// ============================================================================

const ATURAN_RENDER_OPTIMASI = {
  aktif: true,
  shadowMapPerPreset: {
    ultra: 4096,
    tinggi: 4096,
    seimbang: 4096, // bayanganHalusToon: texel ~1,8cm, tidak pixelate
    performa: 2048
  },
  // v144: cadence >1 (autoUpdate=false) membuat shadow map basi/hilang di
  // browser nyata (multi-pass post/planar mengonsumsi needsUpdate dan
  // matahari berpindah mengikuti fokus tiap frame). Shadow WAJIB render
  // tiap frame di semua preset; hemat DC dari frustum rapat + culling aktor.
  intervalFrameShadow: {
    ultra: 1,
    tinggi: 1,
    seimbang: 1,
    performa: 1
  },
  jarakBayanganAktorMaks: {
    ultra: 48,
    tinggi: 38,
    seimbang: 30, // selaras frustum bayangan 28m
    performa: 16
  },
  dprAdaptifAktif: true,
  dprMin: 0.78,
  dprMinHP: 0.65,
  ambangFpsTurunDpr: 30,
  ambangFpsNaikDpr: 58,
  intervalCekAktorDetik: 0.45
};

// Bekukan matriks dunia (`matrixAutoUpdate = false`) pada seluruh node statis bangunan, jalan,
// dinding, rak, & prop tak bergerak agar Three.js tidak mengalikan 40.000+ matriks 4x4 tiap frame!
function _apakahSubtreeDinamis(node) {
  if (!node) return true;
  if (node.isInstancedMesh || node.isSprite || node.isLight) return true;
  const ud = node.userData;
  if (!ud) return false;
  if (
    ud.sendi || ud.wajah || ud.kendaraan || ud.damkar || ud.jenazah || ud.molen ||
    ud.animTernak || ud.apiUnggun || ud.apiBanaspati ||
    ud.lampuLaluLintas || ud.palangSensor || ud.lift || ud.dapatDigeser ||
    ud.pintu || ud.daunKiri || ud.daunKanan || ud.adalahLangit || ud.tipeVfx ||
    ud.adalahVfx || ud.abaikanHangus || ud.adalahPermukaanAir || ud.adalahBuihAir ||
    ud.ikan || ud.perahu || ud.papanSelancar || ud.bendera || ud.efekPartikel ||
    ud.dinamis === true
  ) return true;
  return false;
}

function bekukanMatriksStatis(root) {
  if (!root) return 0;
  const setDinamis = new Set();
  if (typeof DAFTAR_PINTU !== 'undefined' && Array.isArray(DAFTAR_PINTU)) {
    for (let i = 0; i < DAFTAR_PINTU.length; i++) {
      const p = DAFTAR_PINTU[i];
      if (!p) continue;
      if (p.daunKiri) setDinamis.add(p.daunKiri);
      if (p.daunKanan) setDinamis.add(p.daunKanan);
      if (p.lampu) setDinamis.add(p.lampu);
    }
  }
  if (typeof DAFTAR_PALANG_SENSOR !== 'undefined' && Array.isArray(DAFTAR_PALANG_SENSOR)) {
    for (let i = 0; i < DAFTAR_PALANG_SENSOR.length; i++) {
      const pl = DAFTAR_PALANG_SENSOR[i];
      if (pl && pl.grup) setDinamis.add(pl.grup);
      if (pl && pl.palang) setDinamis.add(pl.palang);
    }
  }
  if (typeof DAFTAR_LIFT !== 'undefined' && Array.isArray(DAFTAR_LIFT)) {
    for (let i = 0; i < DAFTAR_LIFT.length; i++) {
      const lf = DAFTAR_LIFT[i];
      if (lf && lf.kabin) setDinamis.add(lf.kabin);
    }
  }
  let jumlahBeku = 0;
  const jalan = (node, diDalamDinamis) => {
    if (!node) return;
    const dinamis = diDalamDinamis || setDinamis.has(node) || _apakahSubtreeDinamis(node);
    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) {
        jalan(node.children[i], dinamis);
      }
    }
    if (!dinamis && node !== root && !node.isGroup && (node.isMesh || node.geometry)) {
      if (typeof node.updateMatrix === 'function') node.updateMatrix();
      node.matrixAutoUpdate = false;
      jumlahBeku++;
    }
  };
  jalan(root, false);
  return jumlahBeku;
}

// Contact blob (audit browser v145): bayangan kontak kaki/ban karakter
// & kendaraan bisa hilang tertelan normalBias. Elips di bawah aktor/
// kendaraan/pemain menjamin pijakan terbaca siang maupun malam
// (matahari.castShadow mati malam/topdown), tanpa draw call bayangan.
// bayanganKontakCel: geometri lingkaran diskalakan elips, tepi tegas
// satu nada cel — BUKAN tekstur halo Gaussian lama yang tepinya
// memudar soft-blur dan terbaca bukan toon (screenshot heli Jack).
let _geoBlobKontak = null;
let _matBlobKontak = null;
function _pastikanBlobKontak(entitas, lebar, panjang) {
  if (!entitas || typeof entitas.add !== 'function' ||
      typeof THREE === 'undefined' || typeof THREE.Mesh !== 'function' ||
      typeof THREE.CircleGeometry !== 'function' ||
      typeof THREE.MeshBasicMaterial !== 'function') return null;
  if (entitas.userData && entitas.userData._blobKontak) return entitas.userData._blobKontak;
  if (!_geoBlobKontak) _geoBlobKontak = new THREE.CircleGeometry(0.5, 40);
  if (!_matBlobKontak) {
    _matBlobKontak = new THREE.MeshBasicMaterial({
      color: 0x0b1410, transparent: true, opacity: 0.36, // contact shadow terbaca di karpet/lantai terang interior
      depthWrite: false, depthTest: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      side: THREE.DoubleSide !== undefined ? THREE.DoubleSide : 2
    });
  }
  const blob = new THREE.Mesh(_geoBlobKontak, _matBlobKontak);
  blob.name = 'bayanganKontakBlob';
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0, 0.03, 0);
  blob.scale.set(lebar, panjang, 1);
  blob.castShadow = false;
  blob.receiveShadow = false;
  blob.renderOrder = 2;
  blob.userData = { bayanganKontak: true, tanpaMerge: true, abaikanMerge: true };
  entitas.add(blob);
  if (!entitas.userData) entitas.userData = {};
  entitas.userData._blobKontak = blob;
  return blob;
}

function _posisiDuniaEntitas(entitas) {
  // Posisi dunia penuh (rantai induk), bukan hanya induk langsung:
  // aktor bersarang di subgrup bangunan dulu terhitung salah jarak
  // sehingga castShadow-nya dimatikan walau terlihat dekat pemain.
  try {
    if (typeof THREE !== 'undefined' && typeof THREE.Vector3 === 'function' &&
        typeof entitas.getWorldPosition === 'function') {
      const v = new THREE.Vector3();
      entitas.getWorldPosition(v);
      if (Number.isFinite(v.x) && Number.isFinite(v.z)) return v;
    }
  } catch (_) { /* jatuh ke hitung manual */ }
  let x = 0, y = 0, z = 0, cur = entitas;
  while (cur) {
    if (cur.position) { x += cur.position.x || 0; y += cur.position.y || 0; z += cur.position.z || 0; }
    cur = cur.parent;
  }
  return { x, y, z };
}

function _aturCastShadowAktor(aktor, aktif) {
  if (!aktor) return;
  if (aktor.userData) aktor.userData._castShadowAktif = aktif;
  // Tanpa early-return cache: mesh yang ditambah belakangan (senter NPC,
  // alat tangan, wardrobe) dulu tidak pernah diatur karena status aktor
  // dianggap sudah sama. Traversal hanya tiap interval cek (0,45 dtk).
  // Nilai asli builder dipertahankan per mesh (_castShadowAsli): kaca,
  // outline BackSide, berkas/VFX, sign basic, dan detail HS kecil tidak
  // dipaksa castShadow; badan/kaki/ban yang memang cast tetap cast.
  const setRec = (node) => {
    if (!node) return;
    if (node.isMesh || node.geometry) {
      const ud = node.userData || (node.userData = {});
      if (ud._castShadowAsli === undefined) ud._castShadowAsli = !!node.castShadow;
      const m = node.material;
      const terlarang = ud.bayanganKontak || ud.tipeVfx || ud.adalahVfx || ud.bahanBerkas ||
        (m && !Array.isArray(m) && (m.transparent || m.isMeshBasicMaterial || m.side === 1));
      const target = !!aktif && ud._castShadowAsli && !terlarang;
      if (node.castShadow !== target) node.castShadow = target;
    }
    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) setRec(node.children[i]);
    }
  };
  setRec(aktor);
}

function buatPengelolaOptimasiRender(renderer, sistemLighting, opsiInit = {}) {
  const adalahHP = Boolean(opsiInit.adalahHP);
  const dprLantai = adalahHP ? ATURAN_RENDER_OPTIMASI.dprMinHP : ATURAN_RENDER_OPTIMASI.dprMin;
  let presetKini = (typeof ATURAN_LOD !== 'undefined' && ATURAN_LOD.presetAktif) || (adalahHP ? 'performa' : 'seimbang');
  let shadowSizeAktif = 1024;
  let shadowCadence = 2;
  let frameKe = 0;
  let shadowKotor = true;
  let shadowPassDilewati = 0;
  let shadowPassTotal = 0;
  let lastFx = NaN;
  let lastFz = NaN;
  let dprSkalaAdaptif = 1.0;
  let dprAktif = 1.0;
  let durasiFpsRendah = 0;
  let durasiFpsTinggi = 0;
  let cooldownDpr = 0;
  let akumCekAktor = 99;
  let aktorBayanganAktif = 0;
  let nodeStatisBeku = 0;

  function _hitungDprTarget() {
    const devDpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
    const pr = typeof ambilPresetLOD === 'function' ? ambilPresetLOD(presetKini) : { maxDpr: 1.25 };
    const lodAktif = typeof ATURAN_LOD === 'undefined' ? true : !!ATURAN_LOD.aktif;
    const batas = lodAktif ? (pr.maxDpr || 1.25) : 2.0;
    const faktor = (ATURAN_RENDER_OPTIMASI.dprAdaptifAktif && (typeof ATURAN_LOD === 'undefined' || ATURAN_LOD.autoFps))
      ? dprSkalaAdaptif
      : 1.0;
    return Math.max(dprLantai, Math.min(devDpr, batas) * faktor);
  }

  function _terapkanDpr() {
    const baru = Number(_hitungDprTarget().toFixed(2));
    if (Math.abs(baru - dprAktif) >= 0.04 || dprAktif <= 0) {
      dprAktif = baru;
      if (renderer && typeof renderer.setPixelRatio === 'function') {
        renderer.setPixelRatio(dprAktif);
      }
    }
  }

  function terapkanPreset(presetId = null, paksa = false) {
    const target = presetId || ((typeof ATURAN_LOD !== 'undefined' && ATURAN_LOD.presetAktif) || 'seimbang');
    if (!paksa && target === presetKini && dprAktif > 0) return ambilStatistik();
    presetKini = target;
    dprSkalaAdaptif = 1.0;
    _terapkanDpr();

    const ukuranBaru = ATURAN_RENDER_OPTIMASI.shadowMapPerPreset[presetKini] || 1024;
    shadowCadence = ATURAN_RENDER_OPTIMASI.intervalFrameShadow[presetKini] || 2;
    const bayanganOn = typeof ATURAN_LOD === 'undefined' ? true : !!ATURAN_LOD.bayanganAktif;

    if (renderer && renderer.shadowMap) {
      renderer.shadowMap.enabled = bayanganOn;
      renderer.shadowMap.autoUpdate = shadowCadence <= 1;
      renderer.shadowMap.needsUpdate = bayanganOn;
    }

    const matahari = sistemLighting && sistemLighting.matahari;
    if (matahari && matahari.shadow && matahari.shadow.mapSize) {
      if (ukuranBaru !== shadowSizeAktif || paksa) {
        shadowSizeAktif = ukuranBaru;
        if (typeof matahari.shadow.mapSize.set === 'function') {
          matahari.shadow.mapSize.set(ukuranBaru, ukuranBaru);
        }
        if (matahari.shadow.map && typeof matahari.shadow.map.dispose === 'function') {
          matahari.shadow.map.dispose();
          matahari.shadow.map = null;
        }
      }
    }
    shadowKotor = true;
    akumCekAktor = 99;
    return ambilStatistik();
  }

  function tandaiBayanganKotor() {
    shadowKotor = true;
  }

  function sebelumRender(opsi = {}) {
    if (!ATURAN_RENDER_OPTIMASI.aktif) return;
    frameKe = (frameKe + 1) | 0;
    const dt = Number.isFinite(opsi.dt) && opsi.dt > 0 ? opsi.dt : 0.016;
    const fokus = opsi.fokus || null;
    const bayanganOn = typeof ATURAN_LOD === 'undefined' ? true : !!ATURAN_LOD.bayanganAktif;

    // 1. Adaptive DPR Scaler berdasarkan rata-rata FPS real-time
    if (ATURAN_RENDER_OPTIMASI.dprAdaptifAktif && typeof ATURAN_LOD !== 'undefined' && ATURAN_LOD.autoFps && ATURAN_LOD.aktif) {
      const fps = ATURAN_LOD.fpsRata || 60;
      // Cooldown panjang: mengubah DPR merealokasi canvas (hang sesaat);
      // osilasi turun-naik DPR adalah penyebab hang berkala di malam hari.
      cooldownDpr = Math.max(0, cooldownDpr - dt);
      if (fps < ATURAN_RENDER_OPTIMASI.ambangFpsTurunDpr) {
        durasiFpsRendah += dt;
        durasiFpsTinggi = 0;
        if (durasiFpsRendah >= 3.0 && cooldownDpr <= 0 && dprSkalaAdaptif > dprLantai) {
          dprSkalaAdaptif = Math.max(dprLantai, Number((dprSkalaAdaptif - 0.06).toFixed(2)));
          durasiFpsRendah = 0;
          cooldownDpr = 12;
          _terapkanDpr();
        }
      } else if (fps > ATURAN_RENDER_OPTIMASI.ambangFpsNaikDpr && dprSkalaAdaptif < 1.0) {
        durasiFpsTinggi += dt;
        durasiFpsRendah = 0;
        if (durasiFpsTinggi >= 15.0 && cooldownDpr <= 0) {
          dprSkalaAdaptif = Math.min(1.0, Number((dprSkalaAdaptif + 0.04).toFixed(2)));
          durasiFpsTinggi = 0;
          cooldownDpr = 12;
          _terapkanDpr();
        }
      } else {
        durasiFpsRendah = Math.max(0, durasiFpsRendah - dt * 0.4);
      }
    }

    // 2. Shadow Map Frame-Cadence: hindari re-render shadow map setiap frame pada preset Seimbang/Performa
    if (renderer && renderer.shadowMap && bayanganOn && shadowCadence > 1) {
      const fx = fokus && Number.isFinite(fokus.x) ? fokus.x : 0;
      const fz = fokus && Number.isFinite(fokus.z) ? fokus.z : 0;
      const gerakSq = Number.isFinite(lastFx) ? ((fx - lastFx) * (fx - lastFx) + (fz - lastFz) * (fz - lastFz)) : Infinity;
      const perluUpdate = shadowKotor || gerakSq > 0.16 || (frameKe % shadowCadence === 0);
      if (perluUpdate) {
        renderer.shadowMap.needsUpdate = true;
        shadowKotor = false;
        lastFx = fx;
        lastFz = fz;
        shadowPassTotal++;
      } else {
        shadowPassDilewati++;
      }
    } else if (bayanganOn) {
      shadowPassTotal++;
    }

    // 3. Distance-based Shadow Culling aktor NPC + kendaraan + pemain
    // (audit v145: kendaraan & pemain dulu TIDAK masuk daftar ini sama
    // sekali, jadi castShadow-nya tak pernah dipulihkan/diatur dan
    // contact shadow-nya hilang; kini ketiganya diatur + diberi blob).
    if (opsi.diPeta && fokus &&
        (Array.isArray(opsi.aktor) || Array.isArray(opsi.kendaraan) || opsi.pemain)) {
      akumCekAktor += dt;
      if (akumCekAktor >= ATURAN_RENDER_OPTIMASI.intervalCekAktorDetik) {
        akumCekAktor = 0;
        const jarakMaks = bayanganOn ? (ATURAN_RENDER_OPTIMASI.jarakBayanganAktorMaks[presetKini] ?? 28) : 0;
        const fx = fokus.x || 0, fz = fokus.z || 0;
        const prosesEntitas = (entitas, jenis) => {
          if (!entitas || !entitas.position) return false;
          const tampil = entitas.visible !== false;
          let dekat = jenis === 'pemain';
          if (!dekat && jarakMaks > 0) {
            const wp = _posisiDuniaEntitas(entitas);
            const batas = jenis === 'kendaraan' ? jarakMaks + 10 : jarakMaks;
            dekat = ((wp.x - fx) * (wp.x - fx) + (wp.z - fz) * (wp.z - fz)) <= batas * batas;
          }
          const castAktif = bayanganOn && tampil && dekat;
          _aturCastShadowAktor(entitas, castAktif);
          const kd = entitas.userData && entitas.userData.kendaraan;
          const bolehBlob = jenis !== 'kendaraan' ||
            !(kd && (kd.jenis === 'helikopter' || kd.jenis === 'pesawat' ||
                     kd.jenis === 'roket' || kd.jenis === 'perahu'));
          if (bolehBlob) {
            let blob = entitas.userData && entitas.userData._blobKontak;
            if (!blob && castAktif) {
              blob = jenis === 'kendaraan'
                ? _pastikanBlobKontak(entitas, ((kd && kd.lebar) || 2) * 1.14, ((kd && kd.panjang) || 4.3) * 1.05)
                : _pastikanBlobKontak(entitas, 1.2, 0.95);
            }
            if (blob) {
              const diKendaraan = jenis === 'aktor' &&
                typeof apakahAktorDiKendaraan === 'function' && apakahAktorDiKendaraan(entitas);
              blob.visible = castAktif && !diKendaraan &&
                !(jenis === 'pemain' && opsi.pemainSembunyiBlob);
            }
          }
          return castAktif;
        };
        let aktifCnt = 0;
        if (Array.isArray(opsi.aktor)) {
          for (let i = 0; i < opsi.aktor.length; i++) {
            if (prosesEntitas(opsi.aktor[i], 'aktor')) aktifCnt++;
          }
        }
        if (Array.isArray(opsi.kendaraan)) {
          for (let i = 0; i < opsi.kendaraan.length; i++) prosesEntitas(opsi.kendaraan[i], 'kendaraan');
        }
        if (opsi.pemain) prosesEntitas(opsi.pemain, 'pemain');
        aktorBayanganAktif = aktifCnt;
        if (_matBlobKontak) {
          const gelap = (typeof STATUS_GELAP_OTOMATIS !== 'undefined' &&
            Number.isFinite(STATUS_GELAP_OTOMATIS.faktor)) ? STATUS_GELAP_OTOMATIS.faktor : 0;
          _matBlobKontak.opacity = 0.30 - 0.12 * Math.min(1, Math.max(0, gelap)); // elips solid cel: lebih ringan dari halo lama agar tidak jadi noda hitam
        }
      }
    }
  }

  function bekukanAdegan(root) {
    nodeStatisBeku = bekukanMatriksStatis(root);
    return nodeStatisBeku;
  }

  function ambilStatistik() {
    const infoGrid = typeof ambilStatistikGridKolisi === 'function' ? ambilStatistikGridKolisi() : null;
    return {
      preset: presetKini,
      adalahHP,
      shadowSize: shadowSizeAktif,
      shadowCadence,
      dprAktif,
      dprSkalaAdaptif,
      shadowPassTotal,
      shadowPassDilewati,
      aktorBayanganAktif,
      nodeStatisBeku,
      gridKolisiSel: infoGrid ? infoGrid.jumlahSel : 0,
      gridKolisiStatis: infoGrid ? infoGrid.jumlahStatis : 0,
      gridKolisiDinamis: infoGrid ? infoGrid.jumlahDinamis : 0
    };
  }

  terapkanPreset(presetKini, true);

  return {
    terapkanPreset,
    tandaiBayanganKotor,
    bekukanAdegan,
    sebelumRender,
    ambilStatistik
  };
}



// ============================================================================
// MERGE MESH STATIS (audit v137: DC tetap 7k)
// Akar terukur (simulasi THREE r128, peta penuh 88.601 mesh): merge v136
// hanya kandidat 5.058 mesh karena grup bangunan (adalahBangunanPeta,
// 45.787 mesh) dan interior LOD dikecualikan total, dan kunci grup per
// material.uuid terfragmentasi warna (5.123 material unik). DC simulasi
// orbit pasar hanya turun ~3%.
// Perbaikan struktural:
// - Traversal MENEMBUS grup bangunan/interior; jarakLOD efektif mesh =
//   min(jarak mesh, jarak grup bangunan 230/320, jarak interior 96)
//   sehingga culling LOD/topdown tetap setara. Merged siluet (tier>=240)
//   mewarisi adalahBangunanPeta+namaBangunan; merged interior mewarisi
//   grupInteriorLOD.
// - Warna material dibake ke vertex color, kunci grup = KELAS material
//   (jenis PBR/roughness/metalness/env/clearcoat/maps/side/opacity/...)
//   bukan uuid: ratusan warna beton/kayu/cat jadi satu grup per sel.
// - Tier jarakLOD dikuantisasi (100/150/200/240/330), grup minimum 2.
// - Kaca transparan Standard/Physical ikut digabung; berkas/pool/halo
//   Basic transparan, additive, emissive menyala (diatur lighting),
//   atap topdown fade, subtree dinamis (sendi/kendaraan/dapatDigeser/
//   pintu/lift/palang/lampu lalu lintas/VFX/air) tetap dikecualikan.
// - UV dunia untuk material PBR ber-uvDuniaPerMeter: uv dihitung dari
//   posisi dunia sumbu dominan normal, skala tekstur konsisten per meter
//   (sebelumnya repeat per muka kotak: fasad 20m dan baut 5cm sama-sama
//   repeat 3 -> detail normal/roughness tak terbaca di fasad besar).
// Geometri dibake ke ruang sel (posisi merged = tengah sel).
// ============================================================================
function _tierJarakLOD(efektif) {
  if (!Number.isFinite(efektif)) return 0;
  if (efektif <= 100) return 100;
  if (efektif <= 150) return 150;
  if (efektif <= 200) return 200;
  if (efektif <= 240) return 240;
  return 330;
}

function _kunciKelasMaterial(m) {
  const ud = m.userData || {};
  const peta = (t) => (t ? (t.uuid || 'map') : '-');
  const ns = m.normalScale;
  return [
    m.type, ud.jenisPBR || '-', m.roughness ?? '-', m.metalness ?? '-',
    m.envMapIntensity ?? '-', m.clearcoat ?? '-', m.clearcoatRoughness ?? '-',
    m.reflectivity ?? '-', m.ior ?? '-', m.flatShading ? 1 : 0,
    m.side || 0, m.transparent ? 1 : 0,
    m.opacity === undefined ? 1 : Math.round(m.opacity * 50) / 50,
    m.alphaTest || 0, m.depthWrite === false ? 0 : 1, m.depthTest === false ? 0 : 1,
    m.blending ?? '-', m.polygonOffset ? (m.polygonOffsetFactor || 0) + '/' + (m.polygonOffsetUnits || 0) : 'x',
    peta(m.map), peta(m.emissiveMap), peta(m.alphaMap), peta(m.normalMap),
    peta(m.roughnessMap), peta(m.bumpMap), peta(m.gradientMap),
    m.bumpScale ?? '-', ns ? (ns.x ?? ns) + '/' + (ns.y ?? ns) : '-',
    m.emissive && typeof m.emissive.getHex === 'function' ? m.emissive.getHex() : 0,
    m.emissiveIntensity ?? 1, ud.uvDuniaPerMeter || 0
  ].join('|');
}

function gabungMeshStatis(THREE, root, opsi = {}) {
  const hasil = { sebelum: 0, sesudah: 0, grup: 0, dilewati: 0, kandidat: 0 };
  if (!THREE || !root || typeof THREE.BufferGeometry !== 'function' ||
      typeof THREE.Mesh !== 'function') return hasil;
  const ukuranSel = opsi.ukuranSel || 32;
  if (typeof root.updateMatrixWorld === 'function') root.updateMatrixWorld(true);

  const setDinamis = new Set();
  const kumpulDaftar = (daftar, kunci) => {
    if (typeof daftar === 'undefined' || !Array.isArray(daftar)) return;
    for (const it of daftar) for (const k of kunci) if (it && it[k]) setDinamis.add(it[k]);
  };
  if (typeof DAFTAR_PINTU !== 'undefined') kumpulDaftar(DAFTAR_PINTU, ['daunKiri', 'daunKanan', 'lampu']);
  if (typeof DAFTAR_PALANG_SENSOR !== 'undefined') kumpulDaftar(DAFTAR_PALANG_SENSOR, ['grup', 'palang']);
  if (typeof DAFTAR_LIFT !== 'undefined') kumpulDaftar(DAFTAR_LIFT, ['kabin']);

  const kandidat = [];
  const jalan = (node, warisan) => {
    if (!node) return;
    const ud = node.userData || {};
    // Grup bangunan/interior BUKAN dinamis: wariskan jarak + identitasnya.
    let { dinamis, jarakGrup, bangunan, interior } = warisan;
    // Node di dalam grup tersembunyi (mis. penanda debug jalan
    // visible=false) TIDAK boleh ikut merge: hasil merge selalu
    // terlihat, jadi pin debug hijau muncul melayang di peta besar.
    const tersembunyi = warisan.tersembunyi || node.visible === false;
    if (ud.adalahBangunanPeta) bangunan = ud.namaBangunan || bangunan || 'bangunan';
    if (ud.grupInteriorLOD) interior = true;
    if (node.isGroup && Number.isFinite(ud.jarakLOD) && (ud.adalahBangunanPeta || ud.grupInteriorLOD)) {
      jarakGrup = Math.min(jarakGrup, ud.jarakLOD);
    }
    dinamis = dinamis || setDinamis.has(node) || _apakahSubtreeDinamis(node) ||
      ud._atapTopdown || ud.sendi || ud.wajah || ud.adalahKarakter ||
      ud.adalahHewan || ud.roleId || ud.bahanBerkas || ud.opasitasDasar !== undefined;
    if (!dinamis && node.isMesh && !node.isSprite && !node.isSkinnedMesh &&
        node.geometry && node.material && !Array.isArray(node.material)) {
      const m = node.material;
      const emHex = m.emissive && typeof m.emissive.getHex === 'function' ? m.emissive.getHex() : 0;
      const geo = node.geometry;
      const transparanLayak = !m.transparent ||
        ((m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) &&
         (m.opacity === undefined || m.opacity >= 0.3) &&
         (m.blending === undefined || m.blending === 1)); // NormalBlending saja
      const layak = transparanLayak && !m.isShaderMaterial &&
        !(emHex !== 0 && (m.emissiveIntensity === undefined || m.emissiveIntensity > 0.1)) &&
        geo.attributes && geo.attributes.position &&
        geo.attributes.position.array instanceof Float32Array &&
        !(geo.morphAttributes && geo.morphAttributes.position) &&
        !tersembunyi && !ud.tanpaMerge && !ud.abaikanMerge;
      if (layak) {
        const jarakMesh = Number.isFinite(ud.jarakLOD) ? ud.jarakLOD : Infinity;
        kandidat.push({
          mesh: node, bangunan, interior,
          tier: _tierJarakLOD(Math.min(jarakMesh, jarakGrup))
        });
      } else hasil.dilewati++;
    }
    if (Array.isArray(node.children)) {
      const w = { dinamis, jarakGrup, bangunan, interior, tersembunyi };
      for (const c of node.children) jalan(c, w);
    }
  };
  jalan(root, { dinamis: false, jarakGrup: Infinity, bangunan: null, interior: false });
  hasil.kandidat = kandidat.length;
  hasil.sebelum = kandidat.length;
  if (kandidat.length < 2) { hasil.sesudah = kandidat.length; return hasil; }

  const grupMap = new Map();
  const cacheKunciKelas = new Map();
  const kunciKelas = (m) => {
    let k = cacheKunciKelas.get(m);
    if (k === undefined) { k = _kunciKelasMaterial(m); cacheKunciKelas.set(m, k); }
    return k;
  };
  const vPos = typeof THREE.Vector3 === 'function' ? new THREE.Vector3() : null;
  for (const item of kandidat) {
    const mesh = item.mesh;
    let wx = 0, wz = 0;
    if (vPos && typeof mesh.getWorldPosition === 'function') {
      mesh.getWorldPosition(vPos); wx = vPos.x; wz = vPos.z;
    } else if (mesh.position) { wx = mesh.position.x || 0; wz = mesh.position.z || 0; }
    const selX = Math.floor(wx / ukuranSel), selZ = Math.floor(wz / ukuranSel);
    const siluet = item.bangunan && item.tier >= 240;
    const kunci = [selX, selZ, kunciKelas(mesh.material), item.tier,
      mesh.castShadow ? 1 : 0, mesh.renderOrder || 0,
      siluet ? 'B:' + item.bangunan : '-', item.interior ? 'I' : '-'].join('|');
    let grup = grupMap.get(kunci);
    if (!grup) {
      grup = { selX, selZ, tier: item.tier, material: mesh.material, items: [],
        cast: !!mesh.castShadow, receive: false,
        renderOrder: mesh.renderOrder || 0,
        bangunan: siluet ? item.bangunan : null, interior: item.interior };
      grupMap.set(kunci, grup);
    }
    if (mesh.receiveShadow) grup.receive = true;
    grup.items.push(item);
  }

  const tengahSel = ukuranSel / 2;
  const cacheMaterialMerged = new Map();
  const hapusPerInduk = new Map(); // batch remove: splice per mesh O(n^2) di grup bangunan besar
  for (const grup of grupMap.values()) {
    if (grup.items.length < 2) { hasil.sesudah += grup.items.length; continue; }
    const cx = grup.selX * ukuranSel + tengahSel;
    const cz = grup.selZ * ukuranSel + tengahSel;
    const uvSkala = (grup.material.userData && grup.material.userData.uvDuniaPerMeter) || 0;
    // Bake cepat tanpa clone geometri: transform langsung dari index +
    // matrixWorld ke Float32Array teralokasi sekali per grup (merge
    // 36k mesh harus <2 dtk, bukan 6+ dtk clone/toNonIndexed).
    let totalVert = 0;
    for (const item of grup.items) {
      const g0 = item.mesh.geometry;
      totalVert += g0.index ? g0.index.count : g0.attributes.position.count;
    }
    const posArr = new Float32Array(totalVert * 3);
    const normArr = new Float32Array(totalVert * 3);
    const uvArr = new Float32Array(totalVert * 2);
    const colArr = new Float32Array(totalVert * 3);
    let gagal = false;
    let tulis = 0;
    const itemsLolos = [];
    for (const item of grup.items) {
      const tulisAwal = tulis;
      const mesh = item.mesh;
      const geo = mesh.geometry;
      const p = geo.attributes.position;
      const n = geo.attributes.normal;
      const uv = geo.attributes.uv;
      const col = geo.attributes.color;
      const idx = geo.index ? geo.index.array : null;
      const jumlah = idx ? idx.length : p.count;
      const e = mesh.matrixWorld && mesh.matrixWorld.elements;
      if (!p || !p.array || !e) { hasil.dilewati++; continue; }
      // Matriks normal = kofaktor 3x3 atas matrixWorld (det*inverse-
      // transpose; normalisasi membuang skala det) — jauh lebih murah
      // daripada Matrix3.getNormalMatrix untuk 36k mesh.
      let ne = null;
      if (n) {
        ne = [
          e[5] * e[10] - e[6] * e[9], e[6] * e[8] - e[4] * e[10], e[4] * e[9] - e[5] * e[8],
          e[2] * e[9] - e[1] * e[10], e[0] * e[10] - e[2] * e[8], e[1] * e[8] - e[0] * e[9],
          e[1] * e[6] - e[2] * e[5], e[2] * e[4] - e[0] * e[6], e[0] * e[5] - e[1] * e[4]
        ];
      }
      const cMat = mesh.material.color;
      const cr = cMat && Number.isFinite(cMat.r) ? cMat.r : 1;
      const cg = cMat && Number.isFinite(cMat.g) ? cMat.g : 1;
      const cb = cMat && Number.isFinite(cMat.b) ? cMat.b : 1;
      const pakaiVertexColorAsli = Boolean(mesh.material.vertexColors && col);
      const det = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
      let itemGagal = false;
      for (let k = 0; k < jumlah; k++) {
        let kk = k;
        if (det < 0) { const sisa = k % 3; if (sisa === 1) kk = k + 1; else if (sisa === 2) kk = k - 1; }
        const i = idx ? idx[kk] : kk;
        // Geometri degenerat (posisi NaN / indeks di luar rentang, mis.
        // segmen pecahan) TIDAK boleh meracuni grup merged -> banjir
        // error computeBoundingSphere. Lewati mesh itu saja.
        if (!(i >= 0 && i < p.count)) { itemGagal = true; break; }
        const lx = p.array[i * 3], ly = p.array[i * 3 + 1], lz = p.array[i * 3 + 2];
        if (!Number.isFinite(lx) || !Number.isFinite(ly) || !Number.isFinite(lz)) { itemGagal = true; break; }
        const x = e[0] * lx + e[4] * ly + e[8] * lz + e[12];
        const y = e[1] * lx + e[5] * ly + e[9] * lz + e[13];
        const z = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) { itemGagal = true; break; }
        posArr[tulis * 3] = x - cx;
        posArr[tulis * 3 + 1] = y;
        posArr[tulis * 3 + 2] = z - cz;
        let nx = 0, ny = 1, nz = 0;
        if (n && ne) {
          const ax0 = n.array[i * 3], ay0 = n.array[i * 3 + 1], az0 = n.array[i * 3 + 2];
          // ne tersimpan column-major (kofaktor transpos): baris C = ne[0,3,6] dst
          nx = ne[0] * ax0 + ne[3] * ay0 + ne[6] * az0;
          ny = ne[1] * ax0 + ne[4] * ay0 + ne[7] * az0;
          nz = ne[2] * ax0 + ne[5] * ay0 + ne[8] * az0;
          const len = Math.hypot(nx, ny, nz) || 1;
          nx /= len; ny /= len; nz /= len;
        }
        normArr[tulis * 3] = nx;
        normArr[tulis * 3 + 1] = ny;
        normArr[tulis * 3 + 2] = nz;
        if (uvSkala > 0) {
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
          if (ay >= ax && ay >= az) { uvArr[tulis * 2] = x * uvSkala; uvArr[tulis * 2 + 1] = z * uvSkala; }
          else if (az >= ax) { uvArr[tulis * 2] = x * uvSkala; uvArr[tulis * 2 + 1] = y * uvSkala; }
          else { uvArr[tulis * 2] = z * uvSkala; uvArr[tulis * 2 + 1] = y * uvSkala; }
        } else if (uv) {
          uvArr[tulis * 2] = uv.array[i * 2];
          uvArr[tulis * 2 + 1] = uv.array[i * 2 + 1];
        }
        if (pakaiVertexColorAsli) {
          colArr[tulis * 3] = col.array[i * 3] * cr;
          colArr[tulis * 3 + 1] = col.array[i * 3 + 1] * cg;
          colArr[tulis * 3 + 2] = col.array[i * 3 + 2] * cb;
        } else {
          colArr[tulis * 3] = cr;
          colArr[tulis * 3 + 1] = cg;
          colArr[tulis * 3 + 2] = cb;
        }
        tulis++;
      }
      if (itemGagal) { tulis = tulisAwal; hasil.dilewati++; continue; }
      itemsLolos.push(item);
    }
    if (gagal || tulis === 0 || itemsLolos.length < 2) { hasil.sesudah += grup.items.length; continue; }
    const geoBaru = new THREE.BufferGeometry();
    const Attr = typeof THREE.Float32BufferAttribute === 'function'
      ? THREE.Float32BufferAttribute : THREE.BufferAttribute;
    geoBaru.setAttribute('position', new Attr(posArr.subarray(0, tulis * 3), 3));
    geoBaru.setAttribute('normal', new Attr(normArr.subarray(0, tulis * 3), 3));
    geoBaru.setAttribute('uv', new Attr(uvArr.subarray(0, tulis * 2), 2));
    geoBaru.setAttribute('color', new Attr(colArr.subarray(0, tulis * 3), 3));
    if (typeof geoBaru.computeBoundingSphere === 'function') geoBaru.computeBoundingSphere();
    if (typeof geoBaru.computeBoundingBox === 'function') geoBaru.computeBoundingBox();

    const kunciMat = kunciKelas(grup.material);
    let matMerged = cacheMaterialMerged.get(kunciMat);
    if (!matMerged) {
      matMerged = typeof grup.material.clone === 'function' ? grup.material.clone() : grup.material;
      if (matMerged !== grup.material) {
        if (matMerged.color && typeof matMerged.color.setRGB === 'function') matMerged.color.setRGB(1, 1, 1);
        matMerged.vertexColors = true;
        matMerged.userData = Object.assign({}, grup.material.userData, { hasilMergeStatis: true });
        matMerged.needsUpdate = true;
      }
      cacheMaterialMerged.set(kunciMat, matMerged);
    }
    const merged = new THREE.Mesh(geoBaru, matMerged);
    merged.position.set(cx, 0, cz);
    merged.castShadow = grup.cast;
    merged.receiveShadow = grup.receive;
    merged.renderOrder = grup.renderOrder;
    merged.name = 'meshGabunganStatis';
    merged.userData = { hasilMergeStatis: itemsLolos.length, tanpaMerge: true };
    if (grup.tier > 0) merged.userData.jarakLOD = grup.tier + 16;
    if (grup.bangunan) {
      merged.userData.adalahBangunanPeta = true;
      merged.userData.namaBangunan = grup.bangunan;
    }
    if (grup.interior) merged.userData.grupInteriorLOD = true;
    root.add(merged);
    for (const item of itemsLolos) {
      const induk = item.mesh.parent;
      if (!induk) continue;
      let set = hapusPerInduk.get(induk);
      if (!set) { set = new Set(); hapusPerInduk.set(induk, set); }
      set.add(item.mesh);
    }
    hasil.grup++;
    hasil.sesudah++;
  }
  for (const [induk, set] of hapusPerInduk) {
    if (Array.isArray(induk.children)) induk.children = induk.children.filter((c) => !set.has(c));
    for (const mesh of set) mesh.parent = null;
  }
  return hasil;
}
