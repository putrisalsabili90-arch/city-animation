/* Toon shading global (Three.js r128), muat tepat setelah three.min.js.
   Konsep diadaptasi dari Unity Toon Shader (implementasi sendiri):
   Base / 1st Shade / 2nd Shade + Step & Feather, High Color, Rim Light, Emissive tetap.
   Perbandingan: index.html?toon=0 */
(function (T) {
  if (!T || (typeof location !== 'undefined' && /[?&]toon=0\b/.test(location.search))) return;
  var C = {                       // ubah di sini untuk menyetel gaya
    step1: 0.60, step2: 0.30,     // batas base->bayangan1, bayangan1->bayangan2
    feather: 0.03,                // kelembutan batas
    base: [1.06, 1.06, 1.06],
    shade1: [0.74, 0.68, 0.80],
    shade2: [0.46, 0.42, 0.62],
    highStep: 0.12, high: 0.22,   // High Color (Phong/Standard/Physical)
    rimStep: 0.66, rim: 0.28      // Rim Light (Phong/Standard/Physical)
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
})(typeof THREE !== 'undefined' ? THREE : null);
