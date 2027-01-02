// ============================================================================
// SISTEM POST-PROCESSING HDR: EMISSIVE BLOOM, ACES / AgX TONE MAPPING,
// COLOR GRADING (Lift/Gamma/Gain), HALATION, VIGNETTE & FILM GRAIN
// (sistem/post_processing.js)
// - Mandiri 100% tanpa ketergantungan CDN tambahan (native Three.js r128
//   WebGLRenderTarget + ShaderMaterial!).
// - Mendukung ACES Filmic (RRT+ODT) & AgX Tone Mapping, 4 preset Color Grading
//   DSLR (Natural, Kodak Portra 400, Teal & Amber, Moody Cinema), serta
//   Emissive Bloom multi-pass (threshold >= 0.90 + separable blur).
// - Mode Performa tetap memakai satu pass grading ringan untuk seluruh dunia;
//   efek bloom dan efek sinematik penuh tetap dilewati demi FPS.
// ============================================================================

const PRESET_COLOR_GRADING = {
  natural: {
    id: 'natural', label: 'Natural DSLR',
    lift: [0.00, 0.00, 0.00], gamma: [1.00, 1.00, 1.00], gain: [1.02, 1.01, 0.99],
    saturasi: (typeof ATURAN_WARNA_EKOSISTEM !== 'undefined' ? ATURAN_WARNA_EKOSISTEM.saturasiNatural : 1.22),
    kontras: (typeof ATURAN_WARNA_EKOSISTEM !== 'undefined' ? ATURAN_WARNA_EKOSISTEM.kontrasNatural : 1.10),
    bloom: 0.16, vignette: 0.10, grain: 0.0045
  },
  kodak_portra: {
    id: 'kodak_portra', label: 'Kodak Portra 400',
    lift: [0.006, 0.003, 0.008], gamma: [1.03, 1.01, 0.97], gain: [1.05, 1.01, 0.94],
    saturasi: 1.06, kontras: 1.04, bloom: 0.18, vignette: 0.12, grain: 0.0075
  },
  teal_amber: {
    id: 'teal_amber', label: 'Teal & Amber',
    lift: [-0.012, 0.004, 0.018], gamma: [0.99, 1.00, 1.01], gain: [1.07, 1.02, 0.92],
    saturasi: 1.14, kontras: 1.12, bloom: 0.22, vignette: 0.15, grain: 0.006
  },
  moody_film: {
    id: 'moody_film', label: 'Moody Cinema',
    lift: [-0.010, -0.006, 0.008], gamma: [0.96, 0.98, 1.00], gain: [0.99, 0.99, 1.03],
    saturasi: 0.88, kontras: 1.16, bloom: 0.20, vignette: 0.18, grain: 0.008
  }
};

const ATURAN_POST_FX = {
  aktif: true,
  toneMapper: 'aces', // 'aces' | 'agx' (hanya SATU operator aktif!)
  presetGrading: 'natural',
  exposure: 0.95, // v143 washout: 1,30 membuat pavement/rumput putih & bayangan hilang; kembali dekat 0,96 pra-regresi
  bloomThreshold: 0.85, // emissive LDR (lampu/sun disc <=1) tetap tertangkap siang
  halation: 0.04,
  chromaticAberration: 0.0008
};

function _shaderQuadVertex() {
  return `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;
}

function _shaderBrightPassFragment() {
  return `
    uniform sampler2D tDiffuse;
    uniform float uThreshold;
    varying vec2 vUv;
    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float knee = uThreshold * 0.35;
      float soft = clamp(lum - uThreshold + knee, 0.0, 2.0 * knee);
      soft = (soft * soft) / max(4.0 * knee, 0.0001);
      float contrib = max(soft, lum - uThreshold) / max(lum, 0.0001);
      // Anti-firefly clamp
      vec3 bright = min(col * max(contrib, 0.0), vec3(4.0));
      gl_FragColor = vec4(bright, 1.0);
    }
  `;
}

function _shaderBlurFragment() {
  return `
    uniform sampler2D tDiffuse;
    uniform vec2 uDir;
    varying vec2 vUv;
    void main() {
      // 9-tap separable Gaussian blur untuk pendaran bloom lembut
      vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
      sum += texture2D(tDiffuse, vUv + uDir * 1.384615).rgb * 0.316216;
      sum += texture2D(tDiffuse, vUv - uDir * 1.384615).rgb * 0.316216;
      sum += texture2D(tDiffuse, vUv + uDir * 3.230769).rgb * 0.070270;
      sum += texture2D(tDiffuse, vUv - uDir * 3.230769).rgb * 0.070270;
      gl_FragColor = vec4(sum, 1.0);
    }
  `;
}

function _shaderCompositeFragment() {
  return `
    uniform sampler2D tScene;
    uniform sampler2D tBloom;
    uniform float uTime;
    uniform float uExposure;
    uniform float uBloomStrength;
    uniform float uHalation;
    uniform float uToneMode; // 0 = ACES, 1 = AgX
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uChroma;
    varying vec2 vUv;

    // ACES Filmic Approximation (Narkowicz) di ruang Linear
    vec3 toneACES(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    // AgX Filmic dengan Punch Look yang benar di ruang Linear (bebas milky washout!)
    vec3 toneAgX(vec3 col) {
      // Inset matriks AgX (Rec.709 / sRGB linear -> AgX primaries)
      mat3 agxInset = mat3(
        0.842479062253094,  0.0423282422610123, 0.0423756549057051,
        0.0784335999999992, 0.878468636469772,  0.0784336,
        0.0792237451477643, 0.0791661274605434, 0.879142973793104
      );
      mat3 agxOutset = mat3(
        1.19687900512017,   -0.0528968517574562, -0.0529716355144438,
        -0.0980208811401368, 1.15190312990417,   -0.0980434501171241,
        -0.0990297440797205, -0.0989611768448433, 1.15107367264116
      );
      vec3 v = max(agxInset * max(col, vec3(0.0)), vec3(1e-6));
      // Log2 encoding AgX
      v = clamp((log2(v) + 12.47393) / 16.5, 0.0, 1.0);
      // Kontras polinomial S-curve AgX (menghasilkan nilai display gamma ~2.2)
      vec3 x2 = v * v;
      vec3 x4 = x2 * x2;
      v = 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + 0.4298 * x2 + 0.1191 * v - 0.00232;
      // Punch Look halus + kembalikan dari display gamma ke Linear agar seragam dengan pipeline ACES
      v = max(agxOutset * clamp(v, 0.0, 1.0), vec3(0.0));
      v = pow(v, vec3(2.2));
      // Power look Punch agar bayangan dalam & highlight bersih (tidak abu-abu pucat)
      v = pow(max(v, vec3(0.0)), vec3(1.18));
      float luma = dot(v, vec3(0.2126, 0.7152, 0.0722));
      v = mix(vec3(luma), v, 1.16);
      return clamp(v, 0.0, 1.0);
    }

    float hashGrain(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 37.719) * 43758.5453);
    }

    void main() {
      vec2 dariTengah = vUv - 0.5;
      float r2 = dot(dariTengah, dariTengah);

      // Subtle Chromatic Aberration hanya di tepi ekstrem layar DSLR
      vec3 sceneSrgb;
      if (uChroma > 0.0001) {
        vec2 off = dariTengah * r2 * uChroma * 3.0;
        sceneSrgb.r = texture2D(tScene, vUv + off).r;
        sceneSrgb.g = texture2D(tScene, vUv).g;
        sceneSrgb.b = texture2D(tScene, vUv - off).b;
      } else {
        sceneSrgb = texture2D(tScene, vUv).rgb;
      }

      // Audit v137: rtScene ber-encoding Linear (default WebGLRenderTarget),
      // jadi scene SUDAH linear HDR. Decode pow(2.2) lama adalah gamma
      // ganda: midtone 0,5 -> 0,22, variasi specular/roughness PBR
      // terkuadratkan hilang dan bayangan crushed. Jangan decode lagi.
      vec3 sceneLin = max(sceneSrgb, vec3(0.0));
      vec3 bloomLin = max(texture2D(tBloom, vUv).rgb, vec3(0.0));

      // Emissive Bloom + subtle warm optical halation di ruang HDR Linear
      vec3 hdr = sceneLin + bloomLin * uBloomStrength + bloomLin * vec3(1.0, 0.44, 0.22) * uHalation;
      hdr *= uExposure;

      // Satu pass Tone Mapping (ACES Filmic atau AgX Punch) di ruang Linear
      vec3 mappedLin = uToneMode > 1.5 ? hdr : ((uToneMode > 0.5) ? toneAgX(hdr) : toneACES(hdr * 1.06));

      // Encode kembali Linear -> sRGB display untuk Color Grading intuitif Lift/Gamma/Gain
      vec3 g = pow(max(mappedLin, vec3(0.0)), vec3(1.0 / 2.2));

      // Color Grading: Lift / Gamma / Gain
      g = max(g + uLift * (1.0 - g), vec3(0.0));
      g = pow(g, 1.0 / max(uGamma, vec3(0.2)));
      g *= uGain;

      // Contrast & Saturation seimbang (bebas washout, warna tetap hidup!)
      g = (g - 0.5) * uContrast + 0.5;
      float lum = dot(g, vec3(0.2126, 0.7152, 0.0722));
      g = mix(vec3(lum), g, uSaturation);

      // Subtle DSLR Optical Vignette
      float vig = 1.0 - r2 * uVignette * 1.85;
      g *= clamp(vig, 0.62, 1.0);

      // Ultra-fine Organic 35mm Film Grain + anti-banding dithering
      g += (hashGrain(vUv * 512.0) - 0.5) * uGrain;

      gl_FragColor = vec4(clamp(g, 0.0, 1.0), 1.0);
    }
  `;
}

function buatPostProcessingHDR(THREE, renderer) {
  const didukung = Boolean(
    THREE &&
    renderer &&
    typeof THREE.WebGLRenderTarget === 'function' &&
    typeof THREE.OrthographicCamera === 'function' &&
    typeof THREE.ShaderMaterial === 'function' &&
    typeof THREE.PlaneGeometry === 'function' &&
    typeof renderer.setRenderTarget === 'function'
  );

  let aktif = ATURAN_POST_FX.aktif;
  let toneMapper = ATURAN_POST_FX.toneMapper;
  let presetGradingId = ATURAN_POST_FX.presetGrading;
  let lebarAktif = 0;
  let skalaBloomAktif = 0;
  let tinggiAktif = 0;
  let passAktifTerakhir = false;
  let infoRenderUtama = { calls: 0, triangles: 0, lines: 0, points: 0 };

  if (!didukung) {
    return {
      didukung: false,
      aturAktif: (v) => { aktif = Boolean(v); return aktif; },
      aturToneMapper: (t) => { if (t === 'aces' || t === 'agx') toneMapper = t; return toneMapper; },
      aturPresetGrading: (id) => { if (PRESET_COLOR_GRADING[id]) presetGradingId = id; return presetGradingId; },
      render: (scene, kamera) => {
        if (renderer && typeof renderer.render === 'function') renderer.render(scene, kamera);
        if (renderer && renderer.info && renderer.info.render) {
          infoRenderUtama = {
            calls: renderer.info.render.calls || 0,
            triangles: renderer.info.render.triangles || 0,
            lines: renderer.info.render.lines || 0,
            points: renderer.info.render.points || 0
          };
        }
        passAktifTerakhir = false;
        return false;
      },
      ambilInfoRender: () => infoRenderUtama,
      ambilStatus: () => ({ didukung: false, aktif, passAktifTerakhir, toneMapper, presetGrading: presetGradingId }),
      hapus: () => {}
    };
  }

  // HDR sejati bila GPU mendukung: emissive >1 tidak terpotong di 8-bit
  // sebelum bright-pass. Fallback aman UnsignedByte (perilaku lama).
  const hdrDidukung = Boolean(
    THREE.HalfFloatType !== undefined &&
    renderer.capabilities && renderer.capabilities.isWebGL2 &&
    renderer.extensions && typeof renderer.extensions.has === 'function' &&
    (renderer.extensions.has('EXT_color_buffer_float') ||
     renderer.extensions.has('EXT_color_buffer_half_float'))
  );
  const buatRT = (w, h) => new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    type: hdrDidukung ? THREE.HalfFloatType : THREE.UnsignedByteType
  });

  let rtScene = buatRT(256, 256);
  let rtBloomA = buatRT(128, 128);
  let rtBloomB = buatRT(128, 128);

  const camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geoQuad = new THREE.PlaneGeometry(2, 2);

  const matBright = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uThreshold: { value: ATURAN_POST_FX.bloomThreshold } },
    vertexShader: _shaderQuadVertex(),
    fragmentShader: _shaderBrightPassFragment(),
    depthTest: false, depthWrite: false
  });
  const matBlur = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2(1 / 128, 0) } },
    vertexShader: _shaderQuadVertex(),
    fragmentShader: _shaderBlurFragment(),
    depthTest: false, depthWrite: false
  });
  const matComp = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: null },
      tBloom: { value: null },
      uTime: { value: 0 },
      uExposure: { value: ATURAN_POST_FX.exposure },
      uBloomStrength: { value: 0.22 },
      uHalation: { value: ATURAN_POST_FX.halation },
      uToneMode: { value: 0.0 },
      uLift: { value: new THREE.Vector3(0, 0, 0) },
      uGamma: { value: new THREE.Vector3(1, 1, 1) },
      uGain: { value: new THREE.Vector3(1, 1, 1) },
      uSaturation: { value: 1.04 },
      uContrast: { value: 1.03 },
      uVignette: { value: 0.14 },
      uGrain: { value: 0.014 },
      uChroma: { value: ATURAN_POST_FX.chromaticAberration }
    },
    vertexShader: _shaderQuadVertex(),
    fragmentShader: _shaderCompositeFragment(),
    depthTest: false, depthWrite: false
  });

  const sceneQuad = new THREE.Scene();
  const meshQuad = new THREE.Mesh(geoQuad, matComp);
  sceneQuad.add(meshQuad);

  function _pastikanUkuran(skalaBloom) {
    const sz = typeof renderer.getSize === 'function' ? renderer.getSize(new THREE.Vector2()) : { x: 640, y: 360 };
    const dpr = typeof renderer.getPixelRatio === 'function' ? renderer.getPixelRatio() : 1;
    const w = Math.max(2, Math.floor(sz.x * dpr));
    const h = Math.max(2, Math.floor(sz.y * dpr));
    if (w !== lebarAktif || h !== tinggiAktif || skalaBloom !== skalaBloomAktif) {
      lebarAktif = w;
      tinggiAktif = h;
      skalaBloomAktif = skalaBloom;
      rtScene.setSize(w, h);
      const bw = Math.max(2, Math.floor(w * skalaBloom));
      const bh = Math.max(2, Math.floor(h * skalaBloom));
      rtBloomA.setSize(bw, bh);
      rtBloomB.setSize(bw, bh);
    }
  }

  function render(scene, kamera, opsi = {}) {
    const presetLod = typeof ATURAN_LOD !== 'undefined' ? ATURAN_LOD.presetAktif : 'seimbang';
    const gradingPerforma = aktif && presetLod === 'performa';
    const izinkan = aktif && !opsi.bypass && presetLod !== 'performa';
    // Pastikan HANYA SATU tone mapper yang aktif (renderer NoToneMapping saat Post-FX HDR berjalan!)
    if (renderer && 'toneMapping' in renderer) {
      if ((izinkan || gradingPerforma) && THREE.NoToneMapping !== undefined) {
        renderer.toneMapping = THREE.NoToneMapping;
      } else if (!izinkan && THREE.ACESFilmicToneMapping !== undefined) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
      }
    }
    if (!izinkan && !gradingPerforma) {
      passAktifTerakhir = false;
      renderer.setRenderTarget(null);
      renderer.render(scene, kamera);
      if (renderer.info && renderer.info.render) {
        infoRenderUtama = {
          calls: renderer.info.render.calls || 0,
          triangles: renderer.info.render.triangles || 0,
          lines: renderer.info.render.lines || 0,
          points: renderer.info.render.points || 0
        };
      }
      return false;
    }

    _pastikanUkuran(gradingPerforma ? 0.25 : 0.5); // Performa: bloom 1/4 resolusi = 1/16 piksel
    const gr = PRESET_COLOR_GRADING[presetGradingId] || PRESET_COLOR_GRADING.natural;
    const malam = opsi.waktuHari === 'malam' || opsi.waktuHari === 'dini_hari';
    const senja = opsi.waktuHari === 'sunrise' || opsi.waktuHari === 'sunset';

    // 1. Render main scene ke RenderTarget & catat telemetri ASLI (sebelum fullscreen quad mereset renderer.info!)
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, kamera);
    if (renderer.info && renderer.info.render) {
      infoRenderUtama = {
        calls: renderer.info.render.calls || 0,
        triangles: renderer.info.render.triangles || 0,
        lines: renderer.info.render.lines || 0,
        points: renderer.info.render.points || 0
      };
    }

    // 2. Bright-pass threshold untuk Emissive Bloom
    matBright.uniforms.tDiffuse.value = rtScene.texture;
    matBright.uniforms.uThreshold.value = malam ? 0.50 : (senja ? 0.72 : ATURAN_POST_FX.bloomThreshold); // amber 0xff9a3d lum~0.66 wajib tertangkap
    meshQuad.material = matBright;
    renderer.setRenderTarget(rtBloomA);
    renderer.render(sceneQuad, camQuad);

    // 3. Separable Blur Horizontal + Vertical (2 iterasi untuk soft glow sinematik)
    const invW = 1.0 / Math.max(2, rtBloomA.width);
    const invH = 1.0 / Math.max(2, rtBloomA.height);
    meshQuad.material = matBlur;
    matBlur.uniforms.tDiffuse.value = rtBloomA.texture;
    matBlur.uniforms.uDir.value.set(invW * 1.5, 0);
    renderer.setRenderTarget(rtBloomB);
    renderer.render(sceneQuad, camQuad);

    matBlur.uniforms.tDiffuse.value = rtBloomB.texture;
    matBlur.uniforms.uDir.value.set(0, invH * 1.5);
    renderer.setRenderTarget(rtBloomA);
    renderer.render(sceneQuad, camQuad);

    // 4. Composite: Bloom + Halation + ACES/AgX Tone Map + Color Grading + Vignette + Film Grain
    const u = matComp.uniforms;
    u.tScene.value = rtScene.texture;
    u.tBloom.value = rtBloomA.texture;
    u.uTime.value = Number(opsi.waktu) || 0;
    u.uExposure.value = opsi.exposure !== undefined ? opsi.exposure : ATURAN_POST_FX.exposure * (malam ? 0.92 : (senja ? 0.98 : 1.0)); // malam 0,87 efektif: amber terbaca tanpa crushed/washout
    u.uBloomStrength.value = gr.bloom * (malam ? 2.60 : (senja ? 1.55 : 0.85)) * (gradingPerforma ? 0.85 : 1.0); // halo lampu/sign terbaca malam
    u.uHalation.value = senja || malam ? ATURAN_POST_FX.halation * 1.3 : ATURAN_POST_FX.halation;
    u.uToneMode.value = toneMapper === 'agx' ? 1.0 : 0.0;
    u.uLift.value.set(gr.lift[0], gr.lift[1], gr.lift[2]);
    u.uGamma.value.set(gr.gamma[0], gr.gamma[1], gr.gamma[2]);
    u.uGain.value.set(gr.gain[0], gr.gain[1], gr.gain[2]);
    // Performa/HP: ACES filmic + emissive bloom TETAP jalan (composite
    // sudah dibayar, bloom 1/4 resolusi); yang dimatikan hanya grain,
    // vignette, chromatic aberration. Saturasi performa dipertahankan.
    u.uSaturation.value = gradingPerforma && typeof ATURAN_WARNA_EKOSISTEM !== 'undefined'
      ? ATURAN_WARNA_EKOSISTEM.saturasiPerforma : gr.saturasi * (malam ? 0.88 : 1.0); // neon outfit tidak menyala malam
    u.uContrast.value = gradingPerforma && typeof ATURAN_WARNA_EKOSISTEM !== 'undefined'
      ? ATURAN_WARNA_EKOSISTEM.kontrasPerforma : gr.kontras;
    u.uVignette.value = gradingPerforma ? 0.0 : gr.vignette;
    u.uGrain.value = gradingPerforma ? 0.0 : gr.grain;
    u.uChroma.value = gradingPerforma ? 0.0 : ATURAN_POST_FX.chromaticAberration;

    meshQuad.material = matComp;
    renderer.setRenderTarget(null);
    renderer.render(sceneQuad, camQuad);
    passAktifTerakhir = true;
    return true;
  }

  function hapus() {
    for (const r of [rtScene, rtBloomA, rtBloomB]) if (r && typeof r.dispose === 'function') r.dispose();
    for (const m of [matBright, matBlur, matComp, geoQuad]) if (m && typeof m.dispose === 'function') m.dispose();
  }

  return {
    didukung: true,
    aturAktif: (v) => { aktif = Boolean(v); return aktif; },
    aturToneMapper: (t) => { if (t === 'aces' || t === 'agx') toneMapper = t; return toneMapper; },
    aturPresetGrading: (id) => { if (PRESET_COLOR_GRADING[id]) presetGradingId = id; return presetGradingId; },
    render,
    ambilInfoRender: () => infoRenderUtama,
    ambilStatus: () => ({
      didukung: true,
      aktif,
      passAktifTerakhir,
      toneMapper,
      presetGrading: presetGradingId,
      ukuran: `${lebarAktif}x${tinggiAktif}`, hdr: hdrDidukung, skalaBloom: skalaBloomAktif
    }),
    hapus
  };
}

