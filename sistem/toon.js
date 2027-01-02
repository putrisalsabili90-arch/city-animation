/* Toon shading global (Three.js r128), muat tepat setelah three.min.js.
   Konsep diadaptasi dari Unity Toon Shader (implementasi sendiri):
   Base / 1st Shade / 2nd Shade + Step & Feather, High Color, Rim Light, Emissive tetap.
   Perbandingan: index.html?toon=0 */
(function (T) {
  if (!T || (typeof location !== 'undefined' && /[?&]toon=0\b/.test(location.search))) return;
  var C = {                       // ubah di sini untuk menyetel gaya
    step1: 0.80, step2: 0.40,     // batas base->bayangan1, bayangan1->bayangan2
    feather: 0.012,                // kelembutan batas
    base: [1.06, 1.06, 1.06],
    shade1: [0.66, 0.58, 0.76],
    shade2: [0.40, 0.34, 0.56],
    highStep: 0.12, high: 0.22,   // High Color (Phong/Standard/Physical)
    rimStep: 0.60, rim: 0.45      // Rim Light (Phong/Standard/Physical)
  };
  function f(x) { return x.toFixed(3); }
  function v(a) { return 'vec3(' + a.map(f).join(',') + ')'; }
  function batas(s, x) { return 'smoothstep(' + f(s - C.feather) + ',' + f(s + C.feather) + ',' + x + ')'; }
  var akhir = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
  function kode(kilap) {
    return ['{',
      'const vec3 LUMA = vec3(0.299, 0.587, 0.114);',
      'vec3 spek = reflectedLight.directSpecular;',
      'vec3 lit = max(outgoingLight - totalEmissiveRadiance - spek, vec3(0.0));',
      'float t = dot(lit, LUMA) / max(dot(diffuseColor.rgb, LUMA), 0.04);',
      'vec3 warna = mix(' + v(C.shade2) + ',' + v(C.shade1) + ',' + batas(C.step2, 't') + ');',
      'warna = mix(warna,' + v(C.base) + ',' + batas(C.step1, 't') + ');',
      // redupkan pita saat cahaya sangat lemah agar malam tetap gelap
      'warna *= min(1.0, t * 2.5);',
      'vec3 hasil = diffuseColor.rgb * warna * clamp(lit / max(diffuseColor.rgb * t, vec3(0.001)), 0.5, 1.6);',
      kilap ? [
        'hasil += ' + f(C.high) + ' * step(' + f(C.highStep) + ', dot(spek, LUMA)) * min(spek * 4.0, vec3(1.0));',
        'float tepi = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));',
        'hasil += ' + f(C.rim) + ' * ' + batas(C.rimStep, 'tepi') + ' * ' + batas(C.step1, 't') + ' * diffuseColor.rgb;'
      ].join('\n') : '',
      'outgoingLight = hasil + totalEmissiveRadiance;',
      '}', akhir].join('\n');
  }
  T.TOON_AKTIF = ['lambert', 'phong', 'standard', 'physical'].filter(function (n) {
    var s = T.ShaderLib && T.ShaderLib[n];
    if (!s || s.fragmentShader.indexOf(akhir) < 0) return false;
    s.fragmentShader = s.fragmentShader.replace(akhir, kode(n !== 'lambert'));
    return true;
  });

  // Outline inverted-hull (konsep UTS2): lebar memudar menurut jarak. Opsional: ?outline=1
  T.pasangOutline = function (scene) {
    if (typeof location === 'undefined' || !/[?&]outline=1\b/.test(location.search)) return;
    var mat = new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { lebar: { value: 0.018 }, dekat: { value: 6 }, jauh: { value: 35 } },
      vertexShader: 'uniform float lebar, dekat, jauh; void main(){' +
        ' float d = length((modelViewMatrix * vec4(position,1.0)).xyz);' +
        ' vec3 p = position + normalize(normal) * lebar * (1.0 - smoothstep(dekat, jauh, d));' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.09,0.06,0.07,1.0); }'
    });
    function pindai() {
      var baru = [];
      scene.traverse(function (o) {
        var m = o.material, g = o.geometry;
        if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.userData.sudahOutline) return;
        if (!m || m.transparent || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial)) return;
        if (!g || !g.attributes || !g.attributes.normal) return;
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (!(g.boundingSphere.radius < 2.5)) return;        // lewati medan, jalan, dinding besar
        if (o.children.some(function (c) { return c.material && c.material.side === T.BackSide; })) return;
        baru.push(o);
      });
      baru.forEach(function (o) {
        var h = new T.Mesh(o.geometry, mat);
        h.userData.sudahOutline = o.userData.sudahOutline = true;
        h.raycast = function () {};
        o.add(h);
      });
    }
    setInterval(pindai, 2000);
  };
})(typeof THREE !== 'undefined' ? THREE : null);
