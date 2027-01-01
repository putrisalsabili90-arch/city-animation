// ============================================================================
// SISTEM WATER SHADER, CAUSTICS, REFRACTION & PLANAR REFLECTION
// (sistem/water_shader.js)
// Mengimplementasikan aturan "3D-artist-animator":
// - Gelombang Gerstner multi-arah + riak mikro fBm dua lapis
// - Fresnel Schlick (sudut curam transparan -> sudut mendatar cermin langit)
// - Absorpsi Warna Beer-Lambert (dangkal toska jernih -> dalam biru tua)
// - Water Caustics seluler Voronoi beranimasi dengan sedikit chromatic offset
// - Specular Sun Glint ala GGX + busa tepi/puncak gelombang (shoreline/crest foam)
// - Dukungan Planar Reflection opsional via off-screen WebGLRenderTarget
//   (otomatis nonaktif pada preset Performa / Smartphone demi FPS tinggi!)
// ============================================================================

const ATURAN_WATER_SHADER = {
  warnaDangkal: 0x1e8fa8,
  warnaDalam: 0x072c4d,
  warnaBuih: 0xe6f3fa,
  kepadatanSerap: 0.42,
  kekuatanCaustics: 0.28,
  kekuatanDistorsi: 0.045,
  resolusiPlanar: 512
};

function _kodeVertexAir() {
  return `
    uniform float uTime;
    uniform float uWaveAmp;
    varying vec3 vWorldPos;
    varying vec3 vNormalW;
    varying float vWaveCrest;

    vec3 gerstner(vec2 xz, vec2 dir, float amp, float freq, float speed, inout vec3 tangent, inout vec3 binormal) {
      float phase = dot(dir, xz) * freq + uTime * speed;
      float s = sin(phase);
      float c = cos(phase);
      float steep = 0.36;
      tangent += vec3(-dir.x * dir.x * steep * amp * freq * s, dir.x * amp * freq * c, -dir.x * dir.y * steep * amp * freq * s);
      binormal += vec3(-dir.x * dir.y * steep * amp * freq * s, dir.y * amp * freq * c, -dir.y * dir.y * steep * amp * freq * s);
      return vec3(dir.x * steep * amp * c, amp * s, dir.y * steep * amp * c);
    }

    void main() {
      vec4 wp0 = modelMatrix * vec4(position, 1.0);
      vec3 tanV = vec3(1.0, 0.0, 0.0);
      vec3 binV = vec3(0.0, 0.0, 1.0);
      vec3 off = vec3(0.0);
      if (uWaveAmp > 0.001) {
        off += gerstner(wp0.xz, normalize(vec2(0.86, 0.51)), 0.14 * uWaveAmp, 0.18, 1.25, tanV, binV);
        off += gerstner(wp0.xz, normalize(vec2(-0.42, 0.91)), 0.09 * uWaveAmp, 0.31, 1.68, tanV, binV);
        off += gerstner(wp0.xz, normalize(vec2(0.28, -0.96)), 0.05 * uWaveAmp, 0.54, 2.15, tanV, binV);
      }
      vec4 wp = vec4(wp0.xyz + off, 1.0);
      vWorldPos = wp.xyz;
      vNormalW = normalize(cross(binV, tanV));
      vWaveCrest = clamp((off.y / max(0.06, 0.24 * max(uWaveAmp, 0.25))) * 0.5 + 0.5, 0.0, 1.0);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
}

function _kodeFragmentAir() {
  return `
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyColor;
    uniform vec3 uShallowColor;
    uniform vec3 uDeepColor;
    uniform vec3 uFoamColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uCausticsStrength;
    uniform float uOpacity;
    uniform sampler2D uReflectionTex;
    uniform float uHasPlanar;
    uniform mat4 uReflMatrix;
    uniform float uQuality;
    uniform float uHorizonFactor;
    uniform float uHorizonRadius;

    varying vec3 vWorldPos;
    varying vec3 vNormalW;
    varying float vWaveCrest;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float voronoiCaustic(vec2 p) {
      vec2 n = floor(p);
      vec2 f = fract(p);
      float md = 8.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = vec2(hash21(n + g), hash21(n + g + 17.3));
          o = 0.5 + 0.45 * sin(uTime * 1.15 + 6.2831 * o);
          vec2 r = g + o - f;
          float d = dot(r, r);
          if (d < md) md = d;
        }
      }
      return pow(clamp(sqrt(md), 0.0, 1.0), 2.3);
    }

    void main() {
      vec2 uv1 = vWorldPos.xz * 0.14 + vec2(uTime * 0.06, uTime * 0.04);
      vec2 uv2 = vWorldPos.xz * 0.24 - vec2(uTime * 0.05, -uTime * 0.07);
      float h1 = noise2(uv1);
      float h2 = noise2(uv2);
      float eps = 0.18;
      float nx = (noise2(uv1 + vec2(eps, 0.0)) - h1) * 0.55 + (noise2(uv2 + vec2(eps, 0.0)) - h2) * 0.45;
      float nz = (noise2(uv1 + vec2(0.0, eps)) - h1) * 0.55 + (noise2(uv2 + vec2(0.0, eps)) - h2) * 0.45;
      vec3 N = normalize(vNormalW + vec3(-nx * 0.55, 0.0, -nz * 0.55));

      vec3 V = normalize(cameraPosition - vWorldPos);
      vec3 L = normalize(uSunDir);
      float NdotV = max(dot(N, V), 0.001);

      // Fresnel Schlick (F0 = 0.02 untuk air IOR 1.333)
      float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

      // Absorpsi Beer-Lambert berbasis sudut pandang & variasi noise kedalaman semu
      float depthProxy = clamp(1.2 + (1.0 - NdotV) * 2.8 + (h1 - 0.5) * 0.8, 0.2, 6.0);
      vec3 absorb = exp(-vec3(0.45, 0.14, 0.08) * depthProxy);
      vec3 waterCol = mix(uDeepColor, uShallowColor, clamp(absorb.g, 0.0, 1.0));

      // Water Caustics dengan slight chromatic dispersion (R/G/B) hanya saat matahari terbit/siang/sore
      if (uQuality >= 0.5 && uCausticsStrength > 0.01) {
        vec2 cUv = vWorldPos.xz * 0.22 + N.xz * 0.42;
        float cR = voronoiCaustic(cUv + vec2(0.016, 0.0));
        float cG = voronoiCaustic(cUv);
        float cB = voronoiCaustic(cUv - vec2(0.016, 0.010));
        float sunVis = clamp(uSunDir.y * 2.2, 0.04, 1.0);
        vec3 caustics = vec3(cR, cG, cB) * uCausticsStrength * sunVis;
        waterCol += caustics * uSunColor * 0.52;
      }

      // Pantulan langit / Planar Reflection (ikut hangat saat sunset/sunrise & gelap saat malam!)
      vec3 R = reflect(-V, N);
      vec3 horizonRefl = mix(uSkyColor * 0.72, uSunColor * 0.92, clamp(1.0 - max(uSunDir.y, 0.0) * 1.9, 0.0, 0.65));
      vec3 envRefl = mix(horizonRefl, uSkyColor * 1.08, clamp(R.y * 1.5 + 0.12, 0.0, 1.0));
      if (uHasPlanar > 0.5) {
        vec4 rCoord = uReflMatrix * vec4(vWorldPos, 1.0);
        vec2 rUv = rCoord.xy / max(rCoord.w, 0.001) + N.xz * 0.032;
        rUv = clamp(rUv, 0.002, 0.998);
        vec3 planarCol = texture2D(uReflectionTex, rUv).rgb;
        envRefl = mix(envRefl, planarCol, 0.75);
      }

      // Specular Sun Glint (pendekatan GGX tajam untuk kilau matahari di atas riak air)
      vec3 H = normalize(L + V);
      float NdotH = max(dot(N, H), 0.0);
      float rough = 0.075;
      float a2 = rough * rough * rough * rough;
      float denom = (NdotH * NdotH * (a2 - 1.0) + 1.0);
      float D = a2 / (3.14159 * denom * denom + 0.0001);
      vec3 spec = uSunColor * min(D * 0.28, 3.0) * max(dot(N, L), 0.0);

      // Busa halus di puncak gelombang (crest foam) + riak acak
      float foamNoise = noise2(vWorldPos.xz * 0.68 + vec2(uTime * 0.14, -uTime * 0.1));
      float foamMask = smoothstep(0.72, 0.96, vWaveCrest * 0.75 + foamNoise * 0.42);
      vec3 col = mix(waterCol, envRefl, clamp(fresnel * 0.85 + 0.14, 0.0, 0.94)) + spec;
      col = mix(col, uFoamColor, foamMask * 0.26);

      // Exponential Fog agar horizon air menyatu mulus dengan atmosfer Volumetric Fog
      float dist = length(cameraPosition - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

      float alphaFinal = clamp(uOpacity + fresnel * 0.24 + foamMask * 0.12, 0.84, 0.98);
      // Di ketinggian pesawat/roket bidang samudra persegi 3400x3400
      // dipudarkan melingkar (pusat sekitar pulau utama + TPA) sehingga
      // tepi kotak/sudutnya hilang dan horizon melengkung bola planet di
      // bawahnya yang terlihat. Air pedalaman (danau/sungai, r < 0,62R)
      // tetap pekat; di permukaan tanah faktor 0 = perilaku lama persis.
      float jarakHorizon = length(vWorldPos.xz - vec2(40.0, 0.0));
      float alfaLingkaran = 1.0 - smoothstep(uHorizonRadius * 0.62, uHorizonRadius, jarakHorizon);
      alphaFinal *= mix(1.0, alfaLingkaran, clamp(uHorizonFactor, 0.0, 1.0));
      gl_FragColor = vec4(col, alphaFinal);
    }
  `;
}

function buatMaterialWaterShader(THREE, opsi = {}) {
  const pakaiShader = typeof THREE.ShaderMaterial === 'function' && typeof THREE.Color === 'function';
  if (!pakaiShader) {
    const matFallback = new THREE.MeshLambertMaterial({
      color: 0x3f8fc4,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });
    matFallback.userData = { adalahWaterShader: false, modeAir: 'fallback_lambert' };
    return matFallback;
  }

  const buatV3 = (x, y, z) => (typeof THREE.Vector3 === 'function' ? new THREE.Vector3(x, y, z) : { x, y, z });
  const buatCol = (hex) => {
    const c = new THREE.Color(hex);
    return c;
  };
  const mat4 = typeof THREE.Matrix4 === 'function' ? new THREE.Matrix4() : null;

  const uniforms = {
    uTime: { value: 0 },
    uWaveAmp: { value: opsi.waveAmp ?? 0.85 },
    uSunDir: { value: buatV3(0.45, 0.75, 0.48) },
    uSunColor: { value: buatCol(0xfff1d6) },
    uSkyColor: { value: buatCol(0x88c8f5) },
    uShallowColor: { value: buatCol(ATURAN_WATER_SHADER.warnaDangkal) },
    uDeepColor: { value: buatCol(ATURAN_WATER_SHADER.warnaDalam) },
    uFoamColor: { value: buatCol(ATURAN_WATER_SHADER.warnaBuih) },
    uFogColor: { value: buatCol(0xaed3ea) },
    uFogDensity: { value: 0.0012 },
    uCausticsStrength: { value: ATURAN_WATER_SHADER.kekuatanCaustics },
    uOpacity: { value: 0.78 },
    uReflectionTex: { value: null },
    uHasPlanar: { value: 0.0 },
    uReflMatrix: { value: mat4 },
    uQuality: { value: 1.0 },
    uHorizonFactor: { value: 0.0 },
    uHorizonRadius: { value: 1020.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: _kodeVertexAir(),
    fragmentShader: _kodeFragmentAir(),
    transparent: true,
    side: THREE.DoubleSide
  });
  mat.userData = {
    adalahWaterShader: true,
    modeAir: 'glsl_gerstner_caustics_fresnel',
    punyaCaustics: true,
    punyaFresnel: true,
    punyaBeerLambert: true
  };
  return mat;
}

// Pengelola Planar Reflection opsional (aktif hanya pada tier Tinggi/Ultra desktop)
function buatPengelolaPlanarReflection(THREE, waterMesh, waterY = -1.2) {
  const tersedia = Boolean(
    THREE &&
    typeof THREE.WebGLRenderTarget === 'function' &&
    typeof THREE.PerspectiveCamera === 'function' &&
    typeof THREE.Matrix4 === 'function' &&
    waterMesh &&
    waterMesh.material &&
    waterMesh.material.uniforms
  );
  if (!tersedia) {
    return { aktif: false, perbarui: () => false, hapus: () => {} };
  }

  const uk = ATURAN_WATER_SHADER.resolusiPlanar;
  const rt = new THREE.WebGLRenderTarget(uk, uk, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true
  });
  const camRefl = new THREE.PerspectiveCamera();
  const biasMat = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  const reflMat = new THREE.Matrix4();
  let frameCnt = 0;

  function perbarui(renderer, scene, kamera, izinkan = true) {
    const u = waterMesh.material.uniforms;
    if (!izinkan || !renderer || !scene || !kamera || !waterMesh.visible || kamera.position.y < waterY + 0.1) {
      u.uHasPlanar.value = 0.0;
      return false;
    }
    frameCnt = (frameCnt + 1) | 0;
    if (frameCnt % 2 !== 0 && u.uHasPlanar.value > 0.5) return true; // update 30 Hz agar sangat hemat!

    camRefl.fov = kamera.fov;
    camRefl.aspect = kamera.aspect;
    camRefl.near = kamera.near;
    camRefl.far = kamera.far;
    camRefl.updateProjectionMatrix();

    camRefl.position.set(kamera.position.x, waterY * 2 - kamera.position.y, kamera.position.z);
    if (typeof kamera.getWorldDirection === 'function') {
      const dir = new THREE.Vector3();
      kamera.getWorldDirection(dir);
      camRefl.lookAt(camRefl.position.x + dir.x * 10, camRefl.position.y - dir.y * 10, camRefl.position.z + dir.z * 10);
    }
    camRefl.updateMatrixWorld();

    reflMat.copy(biasMat);
    reflMat.multiply(camRefl.projectionMatrix);
    reflMat.multiply(camRefl.matrixWorldInverse);
    if (u.uReflMatrix && u.uReflMatrix.value && typeof u.uReflMatrix.value.copy === 'function') {
      u.uReflMatrix.value.copy(reflMat);
    }

    const prevVis = waterMesh.visible;
    const prevTarget = renderer.getRenderTarget();
    waterMesh.visible = false;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camRefl);
    renderer.setRenderTarget(prevTarget);
    waterMesh.visible = prevVis;

    u.uReflectionTex.value = rt.texture;
    u.uHasPlanar.value = 1.0;
    return true;
  }

  function hapus() {
    if (rt && typeof rt.dispose === 'function') rt.dispose();
  }

  return { aktif: true, renderTarget: rt, perbarui, hapus };
}

