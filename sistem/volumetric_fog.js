// ============================================================================
// SISTEM VOLUMETRIC FOG, GOD RAYS & ATMOSPHERIC SCATTERING (Rayleigh / Mie)
// (sistem/volumetric_fog.js)
// Mengimplementasikan aturan "3D-artist-animator" & "DSLR cinematography":
// - Volumetric Light Shafts (God Rays) miring mengikuti arah matahari dinamis
// - Lapisan kabut lembah rendah (Volumetric Height Mist) melayang lembut di
//   atas danau, sungai, lembah air terjun, & kaki gunung
// - Kubah gradien hamburan atmosfer Rayleigh (biru puncak) & Mie (halo ufuk)
//   mengikuti 7 fase waktu (Dini Hari, Sunrise, Pagi, Siang, Sore, Sunset, Malam)
// - Otomatis disederhanakan pada preset Performa (Smartphone WebGL).
// ============================================================================

const ATURAN_VOLUMETRIC_FOG = {
  jumlahLightShaft: 6,
  jumlahLapisanKabut: 5,
  warnaSkyPerFase: {
    dini_hari: { zenith: 0x10203f, horizon: 0x243d66, shaft: 0x5879b0, kuatShaft: 0.04, kuatKabut: 0.14 },
    sunrise:   { zenith: 0x7d9fc6, horizon: 0xf6c79c, shaft: 0xffcf9e, kuatShaft: 0.16, kuatKabut: 0.18 },
    pagi:      { zenith: 0x6db1e6, horizon: 0xd9effc, shaft: 0xfff0cc, kuatShaft: 0.14, kuatKabut: 0.10 },
    siang:     { zenith: 0x4f9fe0, horizon: 0xc7e6f8, shaft: 0xfff8e2, kuatShaft: 0.08, kuatKabut: 0.045 },
    sore:      { zenith: 0x74a3cc, horizon: 0xf7d3a2, shaft: 0xffd9a8, kuatShaft: 0.14, kuatKabut: 0.12 },
    sunset:    { zenith: 0x55639f, horizon: 0xf2a26e, shaft: 0xffab72, kuatShaft: 0.18, kuatKabut: 0.18 },
    malam:     { zenith: 0x14294e, horizon: 0x213a63, shaft: 0x6282b8, kuatShaft: 0.04, kuatKabut: 0.12 }
  }
};

function _buatTeksturGradienShaft(THREE) {
  if (typeof THREE.DataTexture !== 'function') return null;
  try {
    const w = 32, h = 64;
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1); // 0 bawah -> 1 atas
      const fallV = Math.sin(v * Math.PI) * (0.25 + 0.75 * v);
      for (let x = 0; x < w; x++) {
        const u = (x / (w - 1)) * 2 - 1;
        const fallH = Math.exp(-u * u * 3.8);
        const a = Math.max(0, Math.min(255, Math.round(fallH * fallV * 255)));
        const idx = (y * w + x) * 4;
        data[idx] = 255; data[idx + 1] = 255; data[idx + 2] = 255; data[idx + 3] = a;
      }
    }
    const fmt = THREE.RGBAFormat !== undefined ? THREE.RGBAFormat : 1023;
    const typ = THREE.UnsignedByteType !== undefined ? THREE.UnsignedByteType : 1009;
    const tex = new THREE.DataTexture(data, w, h, fmt, typ);
    if (THREE.LinearFilter !== undefined) { tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; }
    tex.needsUpdate = true;
    return tex;
  } catch (_) {
    return null;
  }
}

function _buatTeksturKabutLembut(THREE) {
  if (typeof THREE.DataTexture !== 'function') return null;
  try {
    const uk = 64;
    const data = new Uint8Array(uk * uk * 4);
    for (let y = 0; y < uk; y++) {
      const ny = (y / (uk - 1)) * 2 - 1;
      for (let x = 0; x < uk; x++) {
        const nx = (x / (uk - 1)) * 2 - 1;
        const r = Math.hypot(nx, ny);
        const rad = Math.max(0, 1 - r);
        const n = typeof fBmTile2D === 'function' ? fBmTile2D(x / uk, y / uk, 4, 3, 443) : 0.65;
        const a = Math.max(0, Math.min(255, Math.round(rad * rad * (0.45 + n * 0.75) * 255)));
        const idx = (y * uk + x) * 4;
        data[idx] = 255; data[idx + 1] = 255; data[idx + 2] = 255; data[idx + 3] = a;
      }
    }
    const fmt = THREE.RGBAFormat !== undefined ? THREE.RGBAFormat : 1023;
    const typ = THREE.UnsignedByteType !== undefined ? THREE.UnsignedByteType : 1009;
    const tex = new THREE.DataTexture(data, uk, uk, fmt, typ);
    if (THREE.LinearFilter !== undefined) { tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; }
    tex.needsUpdate = true;
    return tex;
  } catch (_) {
    return null;
  }
}

function buatSistemVolumetricFog(THREE, induk) {
  const grup = new THREE.Group();
  grup.userData = { adalahLangit: true, jenisLangit: 'volumetric_fog', abaikanHangus: true };
  if (induk && typeof induk.add === 'function') induk.add(grup);

  // 1. Kubah Atmosfer Rayleigh/Mie + Awan Volumetrik fBm GLSL Realistis (1 Draw Call, tanpa bola awan kaku!)
  let meshAtmosfer = null;
  let uniformSky = null;
  if (typeof THREE.ShaderMaterial === 'function' && typeof THREE.SphereGeometry === 'function' && typeof THREE.Color === 'function') {
    uniformSky = {
      uZenith: { value: new THREE.Color(0x1866c4) },
      uHorizon: { value: new THREE.Color(0x9cd1f5) },
      uSunColor: { value: new THREE.Color(0xfff4d4) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.75, 0.48) },
      uTime: { value: 0.0 },
      uCloudCover: { value: 0.46 },
      uCloudDark: { value: 0.0 },
      uDayFactor: { value: 1.0 }
    };
    const matSky = new THREE.ShaderMaterial({
      uniforms: uniformSky,
      side: THREE.BackSide !== undefined ? THREE.BackSide : 1,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDirW;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDirW = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uTime;
        uniform float uCloudCover;
        uniform float uCloudDark;
        uniform float uDayFactor;
        varying vec3 vDirW;

        float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        float sNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x),
                     mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float sFbm(vec2 p) {
          float s = 0.0, a = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 5; i++) {
            s += sNoise(p) * a;
            p = rot * p * 2.06 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec3 d = normalize(vDirW);
          vec3 sDir = normalize(uSunDir);
          float h = clamp(d.y * 1.42 + 0.04, 0.0, 1.0);
          vec3 sky = mix(uHorizon, uZenith, pow(h, 0.58));

          // Mie solar aureole + soft horizon aerial glow
          float sunDot = max(dot(d, sDir), 0.0);
          float mieHalo = pow(sunDot, 8.0) * 0.16 + pow(sunDot, 64.0) * 0.26 + pow(sunDot, 320.0) * 0.45;
          sky += uSunColor * mieHalo * clamp(uDayFactor, 0.08, 1.0);

          // Awan Cumulus & Cirrus volumetrik berbasis proyeksi langit (melayang halus!)
          if (d.y > 0.02) {
            float elevFade = smoothstep(0.02, 0.22, d.y);
            vec2 cloudUv = d.xz / (d.y + 0.22) * 1.35;
            vec2 drift = vec2(uTime * 0.018, uTime * 0.008);
            float nMain = sFbm(cloudUv + drift);
            float nDetail = sFbm(cloudUv * 2.6 - drift * 1.4);
            float cShape = nMain * 0.72 + nDetail * 0.28;
            float thresh = mix(0.68, 0.31, clamp(uCloudCover, 0.0, 1.0));
            float density = smoothstep(thresh, thresh + 0.22, cShape) * elevFade;

            // Pseudo Beer-Powder shading: puncak awan terang hangat, dasar lebih teduh
            float nSun = sFbm(cloudUv + drift + sDir.xz * 0.14);
            float lit = clamp(0.55 + (nMain - nSun) * 2.2, 0.12, 1.0);
            float silver = pow(sunDot, 6.0) * (1.0 - density * 0.5) * 0.42 * uDayFactor;

            vec3 cLit = mix(uHorizon * 1.05, mix(vec3(0.99, 0.99, 1.0), uSunColor, 0.38), clamp(uDayFactor, 0.15, 1.0));
            // Saat hujan/badai/topan: awan berubah HITAM PEKAT / arang kelam (bukan abu-putih terang!)
            vec3 cShade = mix(uZenith * 0.78 + uHorizon * 0.28, vec3(0.055, 0.068, 0.088), clamp(uCloudDark, 0.0, 1.0));
            cLit = mix(cLit, vec3(0.18, 0.21, 0.25), clamp(uCloudDark, 0.0, 1.0) * 0.94);

            vec3 cloudCol = mix(cShade, cLit, lit) + uSunColor * silver * (1.0 - uCloudDark * 0.9);
            sky = mix(sky, cloudCol, density * (0.86 + 0.14 * uCloudDark));

            // Lapisan Cirrus lembut di langit tinggi (bukan batang kotak!)
            float cirrus = smoothstep(0.64, 0.86, sFbm(cloudUv * vec2(0.7, 2.2) + drift * 0.5)) * smoothstep(0.08, 0.35, d.y);
            sky = mix(sky, mix(cLit, uHorizon, 0.25), cirrus * 0.22 * (1.0 - uCloudDark * 0.6));
          }

          // Aerial horizon blend agar batas gunung/laut/langit menyatu sinematik
          float horizBand = pow(1.0 - clamp(abs(d.y), 0.0, 1.0), 6.0);
          sky = mix(sky, uHorizon, horizBand * 0.42);
          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });
    meshAtmosfer = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 18), matSky);
    meshAtmosfer.frustumCulled = false;
    meshAtmosfer.castShadow = false;
    meshAtmosfer.receiveShadow = false;
    meshAtmosfer.userData = { adalahLangit: true, jenisLangit: 'atmosfer_rayleigh_mie' };
    grup.add(meshAtmosfer);
  }

  // 2. Volumetric Light Shafts (God Rays) di sekeliling fokus kamera
  const grupShaft = new THREE.Group();
  grup.add(grupShaft);
  const texShaft = _buatTeksturGradienShaft(THREE);
  const matShaft = new THREE.MeshBasicMaterial({
    color: 0xfff3d4,
    map: texShaft || null,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : (THREE.NormalBlending !== undefined ? THREE.NormalBlending : 1)
  });
  const daftarShaft = [];
  const geoShaft = new THREE.PlaneGeometry(18, 95);
  for (let i = 0; i < ATURAN_VOLUMETRIC_FOG.jumlahLightShaft; i++) {
    const m = new THREE.Mesh(geoShaft, matShaft);
    m.castShadow = false;
    m.receiveShadow = false;
    const sudut = (i / ATURAN_VOLUMETRIC_FOG.jumlahLightShaft) * Math.PI * 2;
    const rad = 52 + (i % 3) * 34;
    m.position.set(Math.cos(sudut) * rad, 36, Math.sin(sudut) * rad);
    m.rotation.z = 0.28;
    m.rotation.y = sudut * 0.5;
    m.userData = { adalahLangit: true, sudut, rad };
    grupShaft.add(m);
    daftarShaft.push(m);
  }

  // 3. Lapisan Kabut Lembah Rendah (Volumetric Height Mist) di atas danau, air terjun, & kaki gunung
  const grupMist = new THREE.Group();
  grup.add(grupMist);
  const texMist = _buatTeksturKabutLembut(THREE);
  const matMist = new THREE.MeshBasicMaterial({
    color: 0xdcebf7,
    map: texMist || null,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide
  });
  const lokasiMist = [
    { x: -240, y: 2.2, z: 190, s: 120 },  // Danau
    { x: -185, y: 3.8, z: -185, s: 95 },  // Air terjun
    { x: -295, y: 2.5, z: -110, s: 110 }, // Hutan Keramat
    { x: 0,    y: 1.8, z: 40,   s: 130 }, // Lembah sungai utama
    { x: 110,  y: 3.0, z: 220,  s: 140 }  // Hutan pinus selatan
  ];
  const daftarMist = [];
  const geoMist = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < lokasiMist.length; i++) {
    const L = lokasiMist[i];
    const m = new THREE.Mesh(geoMist, matMist);
    m.castShadow = false;
    m.receiveShadow = false;
    m.position.set(L.x, L.y, L.z);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(L.s, L.s, 1);
    m.userData = { adalahLangit: true, xAsli: L.x, zAsli: L.z, fase: i * 1.37 };
    grupMist.add(m);
    daftarMist.push(m);
  }

  let statusTerakhir = { fase: 'siang', shaftAktif: true, mistAktif: true, atmosferAktif: Boolean(meshAtmosfer) };

  function perbarui(opsi = {}) {
    const luar = Boolean(opsi.diPeta || opsi.diDunia);
    const fase = opsi.fase || 'siang';
    const hujan = Boolean(opsi.hujan);
    const waktu = Number(opsi.waktu) || 0;
    const fokus = opsi.fokus || { x: 0, y: 0, z: 0 };
    const arahSun = opsi.arahMatahari || [0.45, 0.75, 0.48];
    const presetLod = typeof ATURAN_LOD !== 'undefined' ? ATURAN_LOD.presetAktif : 'seimbang';
    const modeHemat = presetLod === 'performa';

    grup.visible = luar;
    if (!luar) return statusTerakhir;

    const pal = ATURAN_VOLUMETRIC_FOG.warnaSkyPerFase[fase] || ATURAN_VOLUMETRIC_FOG.warnaSkyPerFase.siang;
    const paletLangitAktif = opsi.paletLangit || null;
    const presetC = (typeof ATURAN_CUACA !== 'undefined' && opsi.cuaca && ATURAN_CUACA[opsi.cuaca]) ? ATURAN_CUACA[opsi.cuaca] : null;
    const cloudDarkTarget = presetC ? (presetC.awanHitam || 0) : (hujan ? 0.92 : 0.0);
    const cloudCoverTarget = presetC ? (presetC.tutupAwan ?? 0.58) : (hujan ? 0.94 : (fase === 'pagi' || fase === 'sore' || fase === 'sunset' ? 0.72 : 0.64));
    const kilat = Number(opsi.kilat) || 0;
    if (meshAtmosfer && uniformSky) {
      meshAtmosfer.position.set(fokus.x || 0, 0, fokus.z || 0);
      const zHex = (presetC && presetC.tintLangit) ? presetC.tintLangit : (hujan ? 0x2a333e : (paletLangitAktif && paletLangitAktif.langitBg ? paletLangitAktif.langitBg : pal.zenith));
      const hHex = (presetC && presetC.warnaLangitHujan && presetC.campurLangit > 0.25) ? presetC.warnaLangitHujan : (hujan ? 0x45505e : (paletLangitAktif && paletLangitAktif.kabutWarna ? paletLangitAktif.kabutWarna : pal.horizon));
      uniformSky.uZenith.value.setHex(kilat > 0.15 ? 0xdbeafe : zHex);
      uniformSky.uHorizon.value.setHex(kilat > 0.15 ? 0xf8fafc : hHex);
      uniformSky.uSunColor.value.setHex(pal.shaft);
      uniformSky.uTime.value = waktu;
      uniformSky.uCloudCover.value = cloudCoverTarget;
      uniformSky.uCloudDark.value = Math.max(0.0, Math.min(1.0, (fase === 'malam' || fase === 'dini_hari' ? Math.max(0.60, cloudDarkTarget) : cloudDarkTarget) - kilat * 0.65));
      uniformSky.uDayFactor.value = fase === 'malam' || fase === 'dini_hari' ? 0.14 : (cloudDarkTarget > 0.7 ? 0.22 : (fase === 'sunset' || fase === 'sunrise' ? 0.85 : 1.0));
      const len = Math.hypot(arahSun[0], arahSun[1], arahSun[2]) || 1;
      uniformSky.uSunDir.value.set(arahSun[0] / len, arahSun[1] / len, arahSun[2] / len);
    }

    // Matikan bidang PlaneGeometry tajam (mencegah garis laser vertikal di belakang gedung!).
    // Efek god rays & solar aureole kini menyatu halus di shader atmosfer Rayleigh/Mie!
    const shaftAktif = false;
    grupShaft.visible = false;

    const mistAktif = Boolean(opsi.diPeta && !modeHemat);
    grupMist.visible = mistAktif;
    if (mistAktif) {
      if (matMist.color && typeof matMist.color.setHex === 'function') matMist.color.setHex(hujan ? 0x9aa8b8 : pal.horizon);
      matMist.opacity = pal.kuatKabut * (hujan ? 1.25 : 0.85);
      for (let i = 0; i < daftarMist.length; i++) {
        const m = daftarMist[i];
        m.position.x = m.userData.xAsli + Math.sin(waktu * 0.08 + m.userData.fase) * 14;
        m.position.z = m.userData.zAsli + Math.cos(waktu * 0.06 + m.userData.fase) * 10;
      }
    }

    statusTerakhir = {
      fase,
      hujan,
      shaftAktif,
      mistAktif,
      atmosferAktif: Boolean(meshAtmosfer),
      kuatShaft: matShaft.opacity,
      kuatMist: matMist.opacity
    };
    return statusTerakhir;
  }

  return {
    grup,
    meshAtmosfer,
    daftarShaft,
    daftarMist,
    perbarui,
    ambilStatus: () => statusTerakhir
  };
}

