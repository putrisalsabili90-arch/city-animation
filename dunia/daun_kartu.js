/* Alpha-cut foliage: ganti tajuk primitif dengan kartu daun yang disebar di permukaan aslinya. */
(function () {
  var tekstur = null;
  function teksturDaun(T) {
    if (tekstur) return tekstur;
    var N = 128, d = new Uint8Array(N * N * 4), s = 7;
    function acak() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < N * N; i++) d.set([235, 245, 225, 0], i * 4);
    for (var k = 0; k < 38; k++) {
      var r = Math.sqrt(acak()) * 46, a = acak() * 6.283, cx = 64 + r * Math.cos(a), cy = 64 + r * Math.sin(a);
      var sudut = a + (acak() - 0.5), p = 11 + acak() * 7, l = p * 0.45, terang = 200 + acak() * 55;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var u = (x - cx) * Math.cos(sudut) + (y - cy) * Math.sin(sudut);
        var v = -(x - cx) * Math.sin(sudut) + (y - cy) * Math.cos(sudut);
        if (Math.abs(u) < p && Math.abs(v) < l * (1 - (u * u) / (p * p))) {
          var t = Math.abs(v) < 0.8 ? terang * 0.82 : terang;
          d.set([t, t, t, 255], (y * N + x) * 4);
        }
      }
    }
    tekstur = new T.DataTexture(d, N, N, T.RGBAFormat);
    tekstur.magFilter = T.LinearFilter;
    tekstur.minFilter = T.LinearMipmapLinearFilter;
    tekstur.generateMipmaps = true;
    tekstur.needsUpdate = true;
    return tekstur;
  }
  function kartu(T, geo, jumlah) {
    var g = geo.index ? geo.toNonIndexed() : geo;
    var P = g.attributes.position, W = g.attributes.color, luas = [], total = 0;
    var a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
    var e = new T.Vector3(), q = new T.Vector3(), t = new T.Vector3(), s = 11;
    function acak() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < P.count; i += 3) {
      a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
      total += b.sub(a).cross(c.sub(a)).length() / 2; luas.push(total);
    }
    var ukuran = Math.sqrt(total / jumlah) * 1.25;   // setengah sisi kartu
    var pos = [], nor = [], uv = [], col = [], idx = [], j = 0;
    for (var k = 0; k < jumlah; k++) {
      var target = (k + acak()) / jumlah * total;
      while (j < luas.length - 1 && luas[j] < target) j++;
      a.fromBufferAttribute(P, j * 3); b.fromBufferAttribute(P, j * 3 + 1); c.fromBufferAttribute(P, j * 3 + 2);
      var r1 = Math.sqrt(acak()), r2 = acak();
      var pusat = a.clone().multiplyScalar(1 - r1).addScaledVector(b, r1 * (1 - r2)).addScaledVector(c, r1 * r2);
      n.copy(b).sub(a).cross(e.copy(c).sub(a)).normalize();
      // bidang kartu: menghadap keluar dengan kemiringan acak
      q.copy(n).add(e.set(acak() - 0.5, acak() - 0.5, acak() - 0.5).multiplyScalar(1.4)).normalize();
      t.set(acak() - 0.5, acak() - 0.5, acak() - 0.5).cross(q).normalize().multiplyScalar(ukuran);
      e.copy(q).cross(t);
      var awal = pos.length / 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s2) {
        pos.push(pusat.x + t.x * s2[0] + e.x * s2[1], pusat.y + t.y * s2[0] + e.y * s2[1], pusat.z + t.z * s2[0] + e.z * s2[1]);
        nor.push(n.x, n.y, n.z);
        uv.push((s2[0] + 1) / 2, (s2[1] + 1) / 2);
        if (W) col.push(W.getX(j * 3), W.getY(j * 3), W.getZ(j * 3));
      });
      // dua arah muka dengan normal sama, agar sisi belakang tidak menghitam
      [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].forEach(function (o) { idx.push(awal + o); });
    }
    var h = new T.BufferGeometry();
    h.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    h.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    h.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (W) h.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    h.setIndex(idx);
    return h;
  }
  window.pasangDaunKartu = function (T, mesh, jumlah) {
    if (!mesh || !T.DataTexture || !mesh.geometry || !mesh.material.clone) return mesh;
    var map = teksturDaun(T), m = mesh.material.clone();
    m.map = map; if (m.emissiveMap) m.emissiveMap = map;
    m.onBeforeCompile = mesh.material.onBeforeCompile; m.userData = mesh.material.userData;
    m.alphaTest = 0.45; m.side = T.FrontSide;
    mesh.geometry = kartu(T, mesh.geometry, jumlah || 220);
    mesh.material = m;
    mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: map, alphaTest: 0.45 });
    return mesh;
  };
})();
