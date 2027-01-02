/* Toon shading global (Three.js r128). Muat tepat setelah three.min.js.
   Menambal shader bawaan, jadi objek material, animasi warna, dan onBeforeCompile tetap utuh.
   Matikan untuk perbandingan: index.html?toon=0 */
(function (T) {
  if (!T || (typeof location !== 'undefined' && /[?&]toon=0\b/.test(location.search))) return;
  var akhir = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
  var toon = [
    '{',
    '  vec3 lit = max( outgoingLight - totalEmissiveRadiance, vec3( 0.0 ) );',
    '  float alas = max( dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ), 0.04 );',
    '  float t = dot( lit, vec3( 0.299, 0.587, 0.114 ) ) / alas;',
    // tiga tingkat terang dengan tepi sedikit halus
    '  float pita = 0.38 + 0.34 * smoothstep( 0.46, 0.50, t ) + 0.36 * smoothstep( 0.86, 0.90, t );',
    // di malam hari tetap gelap: pita tidak boleh jauh lebih terang dari cahaya asli
    '  pita = min( pita, t * 1.6 );',
    '  outgoingLight = lit * ( pita / max( t, 0.001 ) ) + totalEmissiveRadiance;',
    '}', akhir
  ].join('\n');
  var pasang = [];
  ['lambert', 'phong', 'standard', 'physical'].forEach(function (n) {
    var s = T.ShaderLib[n];
    if (s && s.fragmentShader.indexOf(akhir) >= 0) {
      s.fragmentShader = s.fragmentShader.replace(akhir, toon);
      pasang.push(n);
    }
  });
  T.TOON_AKTIF = pasang;
})(typeof THREE !== 'undefined' ? THREE : null);
