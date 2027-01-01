// capung.js — Model capung (Sympetrum flaveolum) prosedural untuk city-animation.
//
// Kontrak global:
//   buatCapung(THREE, opsi={varian:'jantan'|'betina'|'muda', skala:1}) -> THREE.Group
//   terapkanPoseCapung(grup, pose)
// Origin grup di pusat toraks, kepala menghadap +Z, abdomen ke -Z,
// sayap membentang ±X, atas +Y. Panjang tubuh ±0,42 m, rentang sayap ±0,62 m.
//
// Ciri dari foto referensi: abdomen panjang ramping bersegmen, atas merah-oranye
// terang, bawah hitam mengkilap dengan garis batas tegas, ujung meruncing gelap;
// toraks besar cokelat-oranye berbulu halus dengan garis jahitan hitam; mata
// majemuk sangat besar membungkus sisi kepala (atas merah, bawah hijau zaitun
// berbintik), wajah kuning-oranye, antena sangat pendek; 4 sayap transparan
// lebar (belakang lebih lebar di pangkal) berurat halus rapat, pangkal oranye
// keemasan, urat tepi depan oranye, pterostigma gelap; 6 kaki hitam ramping
// beruas dengan garis kuning, kaki depan dekat kepala.
//
// Geometri/material/tekstur dipakai bersama antar individu (cache per THREE),
// mesh per capung < 70, castShadow mati. Aman dimuat di Node tanpa document:
// tekstur canvas dilewati dan material polos/vertex-color dipakai sebagai ganti.

var __modelCapung = (function () {
  'use strict';

  // ---------- util kecil ----------
  function jepit(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function angka(v, bawaan) {
    var n = (typeof v === 'number') ? v : parseFloat(v);
    return (n === n && n !== Infinity && n !== -Infinity) ? n : bawaan;
  }
  function jepit01(v, bawaan) { return jepit(angka(v, bawaan), 0, 1); }
  function campur(a, b, t) { return a + (b - a) * t; }
  function halus(t) { t = jepit01(t, 0); return t * t * (3 - 2 * t); }
  // RNG deterministik supaya tekstur urat/bintik sama di setiap muatan.
  function rngBenih(benih) {
    var s = benih >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function hexKeRgb(hex) {
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  }

  var adaDokumen = (typeof document !== 'undefined') && !!document &&
    (typeof document.createElement === 'function');

  // ---------- palet varian ----------
  var PALET = {
    jantan: {
      abdomenAtas: '#e83c0c', abdomenAtas2: '#f4701a', abdomenBawah: '#101216',
      garisPunggung: null, toraks: '#c46a1c', toraksGelap: '#7e4210',
      wajah: '#e8a41c', kakiBawah: '#101216'
    },
    betina: {
      abdomenAtas: '#d9a832', abdomenAtas2: '#c48f22', abdomenBawah: '#16130d',
      garisPunggung: '#17130c', toraks: '#b57a28', toraksGelap: '#6e4a14',
      wajah: '#e0aa30', kakiBawah: '#14120e'
    },
    muda: {
      abdomenAtas: '#ecd9a8', abdomenAtas2: '#e2c184', abdomenBawah: '#4a3a28',
      garisPunggung: null, toraks: '#d9b878', toraksGelap: '#9a7c46',
      wajah: '#f0d090', kakiBawah: '#3a2e20'
    }
  };

  // ---------- bentuk sayap ----------
  // Garis luar sayap sebagai tabel titik kontrol (t = posisi span 0..1,
  // yDepan = tepi depan/leading, yBelakang = tepi belakang/trailing, meter).
  // Sayap belakang jauh lebih lebar di pangkal (cuping anal) seperti foto.
  var SAYAP = {
    depan: {
      panjang: 0.292,
      titik: [
        [0.00, 0.008, -0.008], [0.08, 0.016, -0.026], [0.20, 0.020, -0.042],
        [0.40, 0.021, -0.052], [0.60, 0.019, -0.052], [0.80, 0.014, -0.042],
        [0.92, 0.008, -0.026], [1.00, 0.001, -0.006]
      ]
    },
    belakang: {
      panjang: 0.288,
      titik: [
        [0.00, 0.008, -0.034], [0.08, 0.015, -0.056], [0.20, 0.018, -0.070],
        [0.40, 0.019, -0.072], [0.60, 0.017, -0.064], [0.80, 0.012, -0.048],
        [0.92, 0.007, -0.028], [1.00, 0.001, -0.006]
      ]
    }
  };
  function tepiSayap(def, t) {
    var p = def.titik, i;
    if (t <= 0) return [p[0][1], p[0][2]];
    for (i = 1; i < p.length; i++) {
      if (t <= p[i][0]) {
        var f = halus((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
        return [campur(p[i - 1][1], p[i][1], f), campur(p[i - 1][2], p[i][2], f)];
      }
    }
    return [p[p.length - 1][1], p[p.length - 1][2]];
  }
  function batasSayap(def) {
    var yMin = 1e9, yMax = -1e9, i;
    for (i = 0; i < def.titik.length; i++) {
      yMin = Math.min(yMin, def.titik[i][2]);
      yMax = Math.max(yMax, def.titik[i][1]);
    }
    return [yMin, yMax];
  }

  // ---------- tekstur canvas prosedural ----------
  function buatCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function keTekstur(THREE, canvas) {
    var tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Tekstur sayap: membran bening, jaringan urat rapat (urat memanjang dari
  // pangkal + urat melintang membentuk sel), pangkal oranye keemasan memudar,
  // urat tepi depan (kosta) oranye tebal, pterostigma cokelat gelap dekat ujung.
  // Koordinat gambar: x = span pangkal->ujung, y canvas atas = tepi depan.
  function teksturSayap(THREE, jenis) {
    var def = SAYAP[jenis], batas = batasSayap(def);
    var W = 640, H = 320, canvas = buatCanvas(W, H), ctx = canvas.getContext('2d');
    var rnd = rngBenih(jenis === 'depan' ? 1234567 : 7654321);
    function X(t) { return t * W; }
    function Y(t, s) { // s: 0 = tepi depan, 1 = tepi belakang
      var tepi = tepiSayap(def, t);
      var y = campur(tepi[0], tepi[1], s);
      return (1 - (y - batas[0]) / (batas[1] - batas[0])) * H;
    }
    // Klip ke garis luar sayap.
    ctx.beginPath();
    var i, t;
    for (i = 0; i <= 40; i++) { t = i / 40; if (i === 0) ctx.moveTo(X(t), Y(t, 0)); else ctx.lineTo(X(t), Y(t, 0)); }
    for (i = 40; i >= 0; i--) { t = i / 40; ctx.lineTo(X(t), Y(t, 1)); }
    ctx.closePath();
    ctx.save();
    ctx.clip();

    // Membran bening + kilau tipis diagonal.
    ctx.fillStyle = 'rgba(255,250,240,0.10)';
    ctx.fillRect(0, 0, W, H);
    var kilau = ctx.createLinearGradient(0, 0, W, H);
    kilau.addColorStop(0, 'rgba(190,225,255,0.10)');
    kilau.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    kilau.addColorStop(1, 'rgba(255,215,170,0.08)');
    ctx.fillStyle = kilau;
    ctx.fillRect(0, 0, W, H);

    // Pangkal oranye keemasan memudar (lebih luas di sayap belakang).
    var jangkau = jenis === 'belakang' ? 0.46 : 0.36;
    var pangkal = ctx.createRadialGradient(0, H * 0.42, 4, 0, H * 0.42, W * jangkau);
    pangkal.addColorStop(0, 'rgba(245,140,20,0.62)');
    pangkal.addColorStop(0.45, 'rgba(240,120,16,0.34)');
    pangkal.addColorStop(1, 'rgba(240,120,16,0)');
    ctx.fillStyle = pangkal;
    ctx.fillRect(0, 0, W, H);

    // Urat memanjang: kipas dari pangkal menuju tepi/ujung.
    // Tiap urat: [tAkhir, sAkhir]; s(t) melengkung dari gugus pangkal.
    var urat = [
      [1.00, 0.02], [1.00, 0.10], [1.00, 0.20], [0.99, 0.32], [0.97, 0.45],
      [0.93, 0.58], [0.87, 0.70], [0.79, 0.82], [0.68, 0.93], [0.55, 1.00],
      [0.40, 1.00], [0.26, 1.00]
    ];
    function titikUrat(u, t) {
      var f = Math.pow(jepit01(t / u[0], 0), 0.72);
      var sPangkal = 0.30 + (u[1] - 0.30) * 0.25;
      return campur(sPangkal, u[1], f);
    }
    var j, langkah;
    // Urat melintang dulu (di bawah urat memanjang): sel-sel rapat.
    ctx.strokeStyle = 'rgba(70,45,28,0.42)';
    ctx.lineWidth = 1;
    for (t = 0.035; t < 0.985; t += 0.016 + rnd() * 0.010) {
      for (j = 0; j < urat.length - 1; j++) {
        if (t > urat[j][0] || t > urat[j + 1][0]) continue;
        var goyang = (rnd() - 0.5) * 0.008;
        ctx.beginPath();
        ctx.moveTo(X(t), Y(t, titikUrat(urat[j], t)));
        ctx.lineTo(X(t + goyang), Y(t + goyang, titikUrat(urat[j + 1], t + goyang)));
        ctx.stroke();
      }
    }
    // Urat memanjang gelap, lalu lapisan oranye di dekat pangkal.
    for (j = 0; j < urat.length; j++) {
      for (var lapis = 0; lapis < 2; lapis++) {
        ctx.beginPath();
        langkah = 28;
        var tBatas = lapis === 0 ? urat[j][0] : Math.min(urat[j][0], 0.34);
        for (i = 0; i <= langkah; i++) {
          t = (i / langkah) * tBatas;
          if (i === 0) ctx.moveTo(X(t), Y(t, titikUrat(urat[j], t)));
          else ctx.lineTo(X(t), Y(t, titikUrat(urat[j], t)));
        }
        if (lapis === 0) {
          ctx.strokeStyle = 'rgba(58,36,22,0.62)';
          ctx.lineWidth = j < 3 ? 2.2 : 1.5;
        } else {
          ctx.strokeStyle = 'rgba(238,118,14,0.85)';
          ctx.lineWidth = 2.4;
        }
        ctx.stroke();
      }
    }
    // Kosta: urat tepi depan oranye tebal mengikuti tepi sayap.
    ctx.beginPath();
    for (i = 0; i <= 40; i++) { t = i / 40; if (i === 0) ctx.moveTo(X(t), Y(t, 0.005)); else ctx.lineTo(X(t), Y(t, 0.005)); }
    ctx.strokeStyle = 'rgba(232,110,10,0.95)';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Nodus: penebalan kecil di tepi depan sekitar tengah span.
    ctx.beginPath();
    ctx.moveTo(X(0.465), Y(0.465, 0));
    ctx.lineTo(X(0.50), Y(0.50, 0.10));
    ctx.strokeStyle = 'rgba(120,60,20,0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Pterostigma: bercak gelap memanjang dekat ujung tepi depan.
    ctx.beginPath();
    var p0 = 0.79, p1 = 0.905;
    for (i = 0; i <= 10; i++) { t = campur(p0, p1, i / 10); if (i === 0) ctx.moveTo(X(t), Y(t, 0.01)); else ctx.lineTo(X(t), Y(t, 0.01)); }
    for (i = 10; i >= 0; i--) { t = campur(p0, p1, i / 10); ctx.lineTo(X(t), Y(t, 0.17)); }
    ctx.closePath();
    ctx.fillStyle = 'rgba(92,32,18,0.92)';
    ctx.fill();
    ctx.restore();
    return keTekstur(THREE, canvas);
  }

  // Tekstur abdomen: x canvas = keliling segmen (tengah = atas punggung,
  // tepi kiri/kanan = bawah perut), y = sepanjang segmen (cincin gelap di ujung).
  function teksturAbdomen(THREE, palet) {
    var W = 256, H = 128, canvas = buatCanvas(W, H), ctx = canvas.getContext('2d');
    var rnd = rngBenih(24680);
    ctx.fillStyle = palet.abdomenBawah;
    ctx.fillRect(0, 0, W, H);
    // Pita atas dengan garis batas tegas sedikit di atas garis tengah sisi.
    var x0 = W * 0.274, x1 = W * 0.726;
    var grad = ctx.createLinearGradient(x0, 0, x1, 0);
    grad.addColorStop(0, palet.abdomenAtas2);
    grad.addColorStop(0.5, palet.abdomenAtas);
    grad.addColorStop(1, palet.abdomenAtas2);
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, x1 - x0, H);
    // Garis punggung hitam (betina).
    if (palet.garisPunggung) {
      ctx.fillStyle = palet.garisPunggung;
      ctx.fillRect(W * 0.472, 0, W * 0.056, H);
    }
    // Garis terang tipis tepat di batas atas/bawah seperti foto.
    ctx.fillStyle = 'rgba(255,214,140,0.85)';
    ctx.fillRect(x0 - 1.5, 0, 3, H);
    ctx.fillRect(x1 - 1.5, 0, 3, H);
    // Kilau memanjang di sisi hitam bawah.
    var kilau = ctx.createLinearGradient(0, 0, W, 0);
    kilau.addColorStop(0, 'rgba(140,170,220,0.20)');
    kilau.addColorStop(0.16, 'rgba(140,170,220,0)');
    kilau.addColorStop(0.84, 'rgba(140,170,220,0)');
    kilau.addColorStop(1, 'rgba(140,170,220,0.20)');
    ctx.fillStyle = kilau;
    ctx.fillRect(0, 0, W, H);
    // Cincin gelap antar-segmen di kedua ujung + bintik halus.
    var cincin = ctx.createLinearGradient(0, 0, 0, H);
    cincin.addColorStop(0, 'rgba(10,8,6,0.55)');
    cincin.addColorStop(0.14, 'rgba(10,8,6,0)');
    cincin.addColorStop(0.86, 'rgba(10,8,6,0)');
    cincin.addColorStop(1, 'rgba(10,8,6,0.55)');
    ctx.fillStyle = cincin;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(30,16,8,0.35)';
    for (var i = 0; i < 130; i++) {
      ctx.fillRect(rnd() * W, rnd() * H, 1.6, 1.6);
    }
    var tex = keTekstur(THREE, canvas);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  // Tekstur toraks: cokelat-oranye, garis jahitan hitam miring, noise bulu halus.
  function teksturToraks(THREE, palet) {
    var W = 256, H = 256, canvas = buatCanvas(W, H), ctx = canvas.getContext('2d');
    var rnd = rngBenih(13579);
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, palet.toraksGelap);
    grad.addColorStop(0.42, palet.toraks);
    grad.addColorStop(0.75, '#e0a04a');
    grad.addColorStop(1, palet.toraksGelap);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Bercak terang di sisi toraks.
    ctx.fillStyle = 'rgba(246,190,90,0.35)';
    for (var b = 0; b < 7; b++) {
      ctx.beginPath();
      ctx.ellipse(rnd() * W, H * (0.35 + rnd() * 0.4), 18 + rnd() * 30, 12 + rnd() * 20, rnd(), 0, 6.2832);
      ctx.fill();
    }
    // Garis jahitan hitam (sutura) miring khas Sympetrum.
    ctx.strokeStyle = 'rgba(18,12,8,0.9)';
    ctx.lineCap = 'round';
    var jahitan = [[0.08, 0.30, 0.42, 0.62], [0.52, 0.26, 0.86, 0.58], [0.30, 0.62, 0.58, 0.86], [0.74, 0.60, 0.98, 0.84]];
    for (var s = 0; s < jahitan.length; s++) {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(jahitan[s][0] * W, jahitan[s][1] * H);
      ctx.quadraticCurveTo(
        (jahitan[s][0] + jahitan[s][2]) / 2 * W + 10, (jahitan[s][1] + jahitan[s][3]) / 2 * H,
        jahitan[s][2] * W, jahitan[s][3] * H);
      ctx.stroke();
    }
    // Kesan bulu: ribuan goresan rambut sangat halus terang/gelap.
    for (var i = 0; i < 2600; i++) {
      var x = rnd() * W, y = rnd() * H, a = rnd() * 6.2832, l = 3 + rnd() * 6;
      ctx.strokeStyle = rnd() < 0.55 ? 'rgba(255,226,170,0.20)' : 'rgba(60,34,12,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l - 2);
      ctx.stroke();
    }
    var tex = keTekstur(THREE, canvas);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  // Tekstur mata majemuk: atas merah, bawah hijau zaitun, batas tegas, bintik hitam.
  function teksturMata(THREE) {
    var W = 256, H = 256, canvas = buatCanvas(W, H), ctx = canvas.getContext('2d');
    var rnd = rngBenih(97531);
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#c23a26');
    grad.addColorStop(0.36, '#a82c1e');
    grad.addColorStop(0.44, '#6d6c30');
    grad.addColorStop(0.72, '#7d7f3c');
    grad.addColorStop(1, '#565c26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Fasets halus: titik-titik kecil rapat.
    for (var i = 0; i < 3200; i++) {
      var y = rnd() * H;
      ctx.fillStyle = y < H * 0.4 ? 'rgba(70,14,8,0.25)' : 'rgba(30,34,10,0.28)';
      ctx.fillRect(rnd() * W, y, 2, 2);
    }
    // Bintik hitam lebih besar di bagian zaitun seperti foto.
    ctx.fillStyle = 'rgba(12,12,8,0.85)';
    for (var b = 0; b < 26; b++) {
      ctx.beginPath();
      ctx.ellipse(rnd() * W, H * (0.48 + rnd() * 0.44), 2.5 + rnd() * 4, 3.5 + rnd() * 6, 0, 0, 6.2832);
      ctx.fill();
    }
    var tex = keTekstur(THREE, canvas);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  // Tekstur kaki: hitam mengkilap dengan garis kuning memanjang + titik duri.
  function teksturKaki(THREE) {
    var W = 64, H = 128, canvas = buatCanvas(W, H), ctx = canvas.getContext('2d');
    var rnd = rngBenih(11223);
    ctx.fillStyle = '#121317';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8c33c';
    ctx.fillRect(W * 0.44, 0, W * 0.13, H);
    ctx.fillStyle = 'rgba(160,190,230,0.28)';
    ctx.fillRect(W * 0.12, 0, W * 0.08, H);
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    for (var i = 0; i < 60; i++) ctx.fillRect(rnd() * W, rnd() * H, 1.5, 3);
    var tex = keTekstur(THREE, canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Tekstur halo bulu toraks: noise alfa untuk cangkang transparan tipis.
  function teksturBulu(THREE) {
    var W = 128, H = 128, canvas = buatCanvas(W, H), ctx = canvas.getContext('2d');
    var rnd = rngBenih(44556);
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < 2400; i++) {
      var x = rnd() * W, y = rnd() * H;
      ctx.strokeStyle = 'rgba(255,230,185,' + (0.10 + rnd() * 0.30).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 4, y - 3 - rnd() * 5);
      ctx.stroke();
    }
    var tex = keTekstur(THREE, canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // ---------- cache per THREE (geometri/material/tekstur bersama) ----------
  var cachePerTHREE = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  var cacheCadangan = null;

  function warnaiVertex(THREE, geo, fungsi) {
    var pos = geo.attributes.position, warna = new Float32Array(pos.count * 3);
    for (var i = 0; i < pos.count; i++) {
      var c = fungsi(pos.getX(i), pos.getY(i), pos.getZ(i));
      warna[i * 3] = c[0]; warna[i * 3 + 1] = c[1]; warna[i * 3 + 2] = c[2];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(warna, 3));
    return geo;
  }

  // Geometri satu segmen abdomen (lathe satuan: jari-jari 1, panjang 1 di sumbu Z).
  // Warna vertex dua nada tegas sebagai cadangan tanpa canvas:
  // atas warna varian, bawah hitam, cincin gelap di ujung segmen.
  function geometriSegmen(THREE, palet) {
    var profil = [
      [0.52, -0.50], [0.86, -0.43], [0.99, -0.18], [1.00, 0.05],
      [0.96, 0.30], [0.80, 0.50]
    ].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var geo = new THREE.LatheGeometry(profil, 26);
    geo.rotateX(Math.PI / 2); // sumbu lathe Y -> Z; +Y tetap atas
    var atas = hexKeRgb(parseInt(palet.abdomenAtas.slice(1), 16));
    var bawah = hexKeRgb(parseInt(palet.abdomenBawah.slice(1), 16));
    var garis = palet.garisPunggung ? hexKeRgb(parseInt(palet.garisPunggung.slice(1), 16)) : null;
    return warnaiVertex(THREE, geo, function (x, y, z) {
      var r = Math.sqrt(x * x + y * y) || 1;
      var atasness = y / r;
      var f = halus((atasness - 0.02) / 0.16); // batas tegas sedikit di atas tengah sisi
      var c = [
        campur(bawah[0], atas[0], f),
        campur(bawah[1], atas[1], f),
        campur(bawah[2], atas[2], f)
      ];
      if (garis && atasness > 0.93) c = garis.slice();
      var cincin = 1 - 0.38 * halus((Math.abs(z) - 0.36) / 0.14);
      return [c[0] * cincin, c[1] * cincin, c[2] * cincin];
    });
  }

  // Geometri sayap satuan arah +X (kanan); kiri dicerminkan dari geometri sama.
  function geometriSayap(THREE, jenis) {
    var def = SAYAP[jenis], batas = batasSayap(def);
    var bentuk = new THREE.Shape(), i, t, tepi;
    for (i = 0; i <= 30; i++) {
      t = i / 30; tepi = tepiSayap(def, t);
      if (i === 0) bentuk.moveTo(0, tepi[0]); else bentuk.lineTo(t * def.panjang, tepi[0]);
    }
    for (i = 30; i >= 0; i--) {
      t = i / 30; tepi = tepiSayap(def, t);
      bentuk.lineTo(t * def.panjang, tepi[1]);
    }
    var geo = new THREE.ShapeGeometry(bentuk);
    // UV dinormalkan: u = span, v = 0 tepi belakang .. 1 tepi depan.
    var pos = geo.attributes.position, uv = geo.attributes.uv;
    for (i = 0; i < pos.count; i++) {
      uv.setXY(i,
        pos.getX(i) / def.panjang,
        (pos.getY(i) - batas[0]) / (batas[1] - batas[0]));
    }
    geo.rotateX(Math.PI / 2); // bidang XY -> XZ; tepi depan (+Y bentuk) -> +Z kepala
    return geo;
  }

  function ambilCache(THREE) {
    var cache = cachePerTHREE ? cachePerTHREE.get(THREE) : cacheCadangan;
    if (cache) return cache;
    cache = { geometri: {}, material: {}, tekstur: {} };
    var G = cache.geometri;
    G.bola = new THREE.SphereGeometry(1, 20, 14);
    // Mata: warna vertex cadangan atas merah bawah zaitun (tanpa canvas).
    G.mata = warnaiVertex(THREE, new THREE.SphereGeometry(1, 24, 18), function (x, y) {
      var f = halus((y - 0.02) / 0.18);
      var merah = [0.66, 0.16, 0.11], zaitun = [0.42, 0.44, 0.20];
      return [campur(zaitun[0], merah[0], f), campur(zaitun[1], merah[1], f), campur(zaitun[2], merah[2], f)];
    });
    G.silinder = new THREE.CylinderGeometry(0.70, 1, 1, 10); // meruncing ke +Y
    G.kerucut = new THREE.ConeGeometry(1, 1, 10);
    G.sayapDepanKanan = geometriSayap(THREE, 'depan');
    G.sayapBelakangKanan = geometriSayap(THREE, 'belakang');
    G.sayapDepanKiri = G.sayapDepanKanan.clone(); G.sayapDepanKiri.scale(-1, 1, 1);
    G.sayapBelakangKiri = G.sayapBelakangKanan.clone(); G.sayapBelakangKiri.scale(-1, 1, 1);
    G.segmen = {};
    for (var nama in PALET) G.segmen[nama] = geometriSegmen(THREE, PALET[nama]);

    // Tekstur hanya bila ada document; di Node semua null -> material polos.
    var T = cache.tekstur;
    if (adaDokumen) {
      try {
        T.sayapDepan = teksturSayap(THREE, 'depan');
        T.sayapBelakang = teksturSayap(THREE, 'belakang');
        T.mata = teksturMata(THREE);
        T.kaki = teksturKaki(THREE);
        T.bulu = teksturBulu(THREE);
        T.abdomen = {}; T.toraks = {};
        for (var v in PALET) {
          T.abdomen[v] = teksturAbdomen(THREE, PALET[v]);
          T.toraks[v] = teksturToraks(THREE, PALET[v]);
        }
      } catch (e) {
        cache.tekstur = T = {}; // gagal canvas -> lanjut polos, jangan crash
      }
    }

    var M = cache.material;
    function standar(opsi) { return new THREE.MeshStandardMaterial(opsi); }
    // Sayap: transparan dua sisi, tidak menulis depth (tidak menelan badan).
    function materialSayap(tex) {
      return new THREE.MeshPhongMaterial({
        map: tex || null,
        color: tex ? 0xffffff : 0xf5ead2,
        transparent: true,
        opacity: tex ? 1 : 0.30,
        side: THREE.DoubleSide,
        depthWrite: false,
        shininess: 90,
        specular: 0x99bbdd
      });
    }
    M.sayapDepan = materialSayap(T.sayapDepan);
    M.sayapBelakang = materialSayap(T.sayapBelakang);
    M.mata = standar(T.mata
      ? { map: T.mata, roughness: 0.14, metalness: 0.05 }
      : { vertexColors: true, roughness: 0.14, metalness: 0.05 });
    M.kaki = standar(T.kaki
      ? { map: T.kaki, roughness: 0.38, metalness: 0.10 }
      : { color: 0x141519, roughness: 0.38, metalness: 0.10 });
    M.gelap = standar({ color: 0x17130f, roughness: 0.42, metalness: 0.08 });
    M.ocelli = standar({ color: 0x2a1408, roughness: 0.10, metalness: 0.20 });
    M.bulu = T.bulu ? new THREE.MeshBasicMaterial({
      map: T.bulu, transparent: true, depthWrite: false, side: THREE.DoubleSide
    }) : null;
    M.varian = {};
    for (var namaV in PALET) {
      var p = PALET[namaV];
      var abdomen = T.abdomen && T.abdomen[namaV]
        ? standar({ map: T.abdomen[namaV], roughness: 0.30, metalness: 0.06 })
        : standar({ vertexColors: true, roughness: 0.30, metalness: 0.06 });
      var abdomenUjung = abdomen.clone();
      abdomenUjung.color = new THREE.Color(0x8a7264); // ujung abdomen menggelap
      M.varian[namaV] = {
        abdomen: abdomen,
        abdomenUjung: abdomenUjung,
        toraks: T.toraks && T.toraks[namaV]
          ? standar({ map: T.toraks[namaV], roughness: 0.72, metalness: 0.0 })
          : standar({ color: parseInt(p.toraks.slice(1), 16), roughness: 0.72 }),
        wajah: standar({ color: parseInt(p.wajah.slice(1), 16), roughness: 0.50 }),
        wajahGelap: standar({ color: parseInt(p.toraksGelap.slice(1), 16), roughness: 0.60 })
      };
    }
    if (cachePerTHREE) cachePerTHREE.set(THREE, cache); else cacheCadangan = cache;
    return cache;
  }

  // ---------- pembantu bangun ----------
  function mesh(THREE, geo, mat, x, y, z, sx, sy, sz) {
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  }
  function grupDi(THREE, induk, x, y, z) {
    var g = new THREE.Group();
    g.position.set(x, y, z);
    induk.add(g);
    return g;
  }

  // Ukuran abdomen: 9 segmen berantai pangkal -> ujung.
  var PANJANG_SEGMEN = [0.034, 0.032, 0.031, 0.030, 0.029, 0.028, 0.027, 0.024, 0.020];
  var JARI_SEGMEN = [0.0155, 0.0148, 0.0134, 0.0123, 0.0113, 0.0103, 0.0093, 0.0079, 0.0063];
  // Kaki per baris (depan/tengah/belakang): posisi pangkal, panjang femur/tibia.
  var BARIS_KAKI = [
    { x: 0.016, y: -0.026, z: 0.038, femur: 0.056, tibia: 0.062 },
    { x: 0.020, y: -0.030, z: 0.004, femur: 0.066, tibia: 0.078 },
    { x: 0.020, y: -0.028, z: -0.030, femur: 0.076, tibia: 0.098 }
  ];

  function buat(THREE, opsi) {
    opsi = opsi || {};
    var varian = PALET[opsi.varian] ? opsi.varian : 'jantan';
    var palet = PALET[varian];
    var skala = angka(opsi.skala, 1);
    if (!(skala > 0)) skala = 1;
    var cache = ambilCache(THREE);
    var G = cache.geometri, M = cache.material, MV = M.varian[varian];

    var grup = new THREE.Group();
    grup.name = 'capung';
    grup.scale.setScalar(skala);

    // Toraks: pivot pusat; napas menggerakkan pivot ini halus.
    var toraks = grupDi(THREE, grup, 0, 0, 0);
    toraks.name = 'toraks';
    // Sintoraks besar miring (punggung miring khas capung), protoraks kecil,
    // perut toraks gelap, dua punuk bahu pangkal sayap, halo bulu tipis.
    var sintoraks = mesh(THREE, G.bola, MV.toraks, 0, 0.004, -0.005, 0.030, 0.038, 0.052);
    sintoraks.rotation.x = 0.38;
    toraks.add(sintoraks);
    toraks.add(mesh(THREE, G.bola, MV.toraks, 0, -0.002, 0.042, 0.019, 0.020, 0.020));
    toraks.add(mesh(THREE, G.bola, MV.wajahGelap, 0, -0.026, 0.002, 0.022, 0.020, 0.042));
    toraks.add(mesh(THREE, G.bola, MV.toraks, -0.017, 0.030, -0.004, 0.016, 0.015, 0.034));
    toraks.add(mesh(THREE, G.bola, MV.toraks, 0.017, 0.030, -0.004, 0.016, 0.015, 0.034));
    if (M.bulu) {
      var halo = mesh(THREE, G.bola, M.bulu, 0, 0.006, -0.004, 0.034, 0.043, 0.057);
      halo.rotation.x = 0.38;
      halo.renderOrder = 3;
      toraks.add(halo);
    }

    // ----- Kepala: pivot di leher, rotasi.y menoleh, rotasi.x angguk -----
    var kepala = grupDi(THREE, toraks, 0, 0.006, 0.060);
    kepala.name = 'kepala';
    kepala.add(mesh(THREE, G.bola, MV.wajah, 0, -0.002, 0.008, 0.027, 0.026, 0.024));
    // Frons/dahi menonjol kuning-oranye + mulut gelap di bawah depan.
    kepala.add(mesh(THREE, G.bola, MV.wajah, 0, 0.004, 0.026, 0.017, 0.018, 0.014));
    kepala.add(mesh(THREE, G.bola, MV.wajahGelap, 0, -0.016, 0.024, 0.014, 0.011, 0.012));
    kepala.add(mesh(THREE, G.bola, M.gelap, 0, -0.022, 0.028, 0.008, 0.006, 0.007));
    // Mata majemuk SANGAT besar membungkus sisi kepala, hampir bertemu di atas.
    [-1, 1].forEach(function (sisi) {
      var mata = mesh(THREE, G.mata, M.mata, sisi * 0.019, 0.011, 0.010, 0.023, 0.0285, 0.031);
      mata.rotation.set(-0.18, sisi * 0.22, -sisi * 0.30);
      kepala.add(mata);
    });
    // Tiga ocelli kecil mengkilap di atas dahi.
    kepala.add(mesh(THREE, G.bola, M.ocelli, 0, 0.024, 0.024, 0.0032));
    kepala.add(mesh(THREE, G.bola, M.ocelli, -0.008, 0.022, 0.020, 0.0028));
    kepala.add(mesh(THREE, G.bola, M.ocelli, 0.008, 0.022, 0.020, 0.0028));
    // Antena sangat pendek: pivot + tangkai tipis + ujung kecil.
    function antena(sisi) {
      var pivot = grupDi(THREE, kepala, sisi * 0.007, 0.018, 0.034);
      pivot.rotation.set(-0.9, 0, -sisi * 0.35);
      var tangkai = mesh(THREE, G.silinder, M.gelap, 0, 0.008, 0, 0.0011, 0.016, 0.0011);
      pivot.add(tangkai);
      pivot.add(mesh(THREE, G.bola, M.gelap, 0, 0.017, 0, 0.0018));
      pivot.userData.capungSisi = sisi;
      return pivot;
    }
    var antenaKiri = antena(-1), antenaKanan = antena(1);

    // ----- Sayap: pivot di pangkal di toraks, membentang ±X -----
    // rotasi pivot.z = kepak naik/turun, pivot.y = sapuan, pivot.x = puntiran.
    function sayap(jenis, sisi) {
      var depan = jenis === 'depan';
      var pivot = grupDi(THREE, toraks,
        sisi * (depan ? 0.016 : 0.017),
        depan ? 0.034 : 0.031,
        depan ? 0.012 : -0.018);
      pivot.rotation.order = 'YZX';
      pivot.name = 'sayap' + (depan ? 'Depan' : 'Belakang') + (sisi < 0 ? 'Kiri' : 'Kanan');
      var geo = depan
        ? (sisi < 0 ? G.sayapDepanKiri : G.sayapDepanKanan)
        : (sisi < 0 ? G.sayapBelakangKiri : G.sayapBelakangKanan);
      var daun = mesh(THREE, geo, depan ? M.sayapDepan : M.sayapBelakang, 0, 0, 0);
      daun.renderOrder = 2;
      pivot.add(daun);
      // Bonggol pangkal sayap menutup sambungan ke toraks.
      pivot.add(mesh(THREE, G.bola, MV.wajahGelap, sisi * 0.004, -0.002, 0, 0.009, 0.007, 0.011));
      pivot.userData.capungSayap = { jenis: jenis, sisi: sisi };
      return pivot;
    }
    var sayapDepanKiri = sayap('depan', -1), sayapDepanKanan = sayap('depan', 1);
    var sayapBelakangKiri = sayap('belakang', -1), sayapBelakangKanan = sayap('belakang', 1);

    // ----- Abdomen: 9 pivot berantai, rotasi.x melengkung vertikal -----
    var segmenAbdomen = [];
    var indukSegmen = toraks, zPangkal = -0.048;
    for (var i = 0; i < 9; i++) {
      var pivotSeg = (i === 0)
        ? grupDi(THREE, indukSegmen, 0, 0.010, zPangkal)
        : grupDi(THREE, indukSegmen, 0, 0, -PANJANG_SEGMEN[i - 1]);
      pivotSeg.name = 'segmenAbdomen' + (i + 1);
      var r = JARI_SEGMEN[i];
      var badanSeg = mesh(THREE, G.segmen[varian],
        i >= 7 ? MV.abdomenUjung : MV.abdomen,
        0, 0, -PANJANG_SEGMEN[i] / 2, r * 1.08, r * 0.88, PANJANG_SEGMEN[i]);
      pivotSeg.add(badanSeg);
      segmenAbdomen.push(pivotSeg);
      indukSegmen = pivotSeg;
    }
    // Ujung gelap meruncing: sepasang cerci kecil + epiprokt di segmen terakhir.
    var ujung = segmenAbdomen[8];
    [-1, 1].forEach(function (sisi) {
      var cerci = mesh(THREE, G.kerucut, M.gelap, sisi * 0.0035, 0.001, -PANJANG_SEGMEN[8] - 0.005,
        0.0022, 0.013, 0.0022);
      cerci.rotation.set(-Math.PI / 2, 0, sisi * 0.18);
      ujung.add(cerci);
    });

    // ----- Kaki: 6, urutan kiri depan/tengah/belakang lalu kanan -----
    // pangkal pivot di toraks (rotasi bebas), lutut pivot anaknya.
    // Femur/tibia memanjang ke -Y lokal dari pivotnya.
    var kaki = [];
    [-1, 1].forEach(function (sisi) {
      BARIS_KAKI.forEach(function (baris, idxBaris) {
        var pangkal = grupDi(THREE, toraks, sisi * baris.x, baris.y, baris.z);
        pangkal.name = 'kaki' + (sisi < 0 ? 'Kiri' : 'Kanan') + idxBaris;
        var rFemur = idxBaris === 0 ? 0.0034 : 0.0038;
        pangkal.add(mesh(THREE, G.silinder, M.kaki, 0, -baris.femur / 2, 0,
          rFemur, baris.femur, rFemur));
        var lutut = grupDi(THREE, pangkal, 0, -baris.femur, 0);
        var rTibia = 0.0021;
        lutut.add(mesh(THREE, G.silinder, M.kaki, 0, -baris.tibia / 2, 0,
          rTibia, baris.tibia, rTibia));
        // Tarsus tipis miring di ujung tibia.
        var tarsus = mesh(THREE, G.silinder, M.gelap, 0, -baris.tibia - 0.008, 0.004,
          0.0012, 0.024, 0.0012);
        tarsus.rotation.x = 0.55;
        lutut.add(tarsus);
        kaki.push({ pangkal: pangkal, lutut: lutut });
      });
    });

    grup.userData.capung = {
      varian: varian,
      panjang: 0.42,
      rentangSayap: 0.62,
      bagian: {
        kepala: kepala,
        toraks: toraks,
        sayapDepanKiri: sayapDepanKiri,
        sayapDepanKanan: sayapDepanKanan,
        sayapBelakangKiri: sayapBelakangKiri,
        sayapBelakangKanan: sayapBelakangKanan,
        segmenAbdomen: segmenAbdomen,
        kaki: kaki,
        antenaKiri: antenaKiri,
        antenaKanan: antenaKanan
      }
    };
    // Pose awal hinggap datar supaya tampil wajar sebelum pose pertama.
    terapkanPoseAwal(grup);
    return grup;
  }

  // ---------- pose ----------
  // Target rotasi kaki per mode. Sumbu lokal: femur/tibia memanjang ke -Y.
  // pangkal.x negatif = kaki menjulur ke depan, positif = ke belakang;
  // pangkal.z = sisi * buka (menyamping keluar); lutut.x positif = tibia
  // menekuk ke belakang/bawah relatif femur.
  var KAKI_MODE = {
    hinggap: [
      { x: -0.55, buka: 0.80, lutut: 1.20 },
      { x: -0.05, buka: 0.95, lutut: 1.30 },
      { x: 0.55, buka: 0.90, lutut: 1.10 }
    ],
    keranjang: [ // terlipat ke depan membentuk sangkar di bawah toraks
      { x: -1.20, buka: 0.38, lutut: 1.95 },
      { x: -1.00, buka: 0.45, lutut: 2.05 },
      { x: -0.80, buka: 0.50, lutut: 2.15 }
    ],
    mendarat: [ // menjulur ke bawah siap menyentuh
      { x: -0.70, buka: 0.50, lutut: 0.60 },
      { x: -0.40, buka: 0.58, lutut: 0.55 },
      { x: -0.10, buka: 0.62, lutut: 0.50 }
    ]
  };

  function targetKaki(mode, baris, sisi, waktu, kakiFase) {
    var dasar, t;
    if (mode === 'grooming' && baris === 0) {
      // Kaki depan menyeka mata bergantian mengikuti kakiFase.
      var s = Math.sin(kakiFase);
      var amt = Math.pow(Math.max(0, sisi < 0 ? s : -s), 0.7);
      dasar = KAKI_MODE.hinggap[0];
      t = {
        x: campur(dasar.x, -1.82, amt),
        buka: campur(dasar.buka, 0.30, amt),
        lutut: campur(dasar.lutut, 2.30 + Math.sin(kakiFase * 2) * 0.30, amt),
        y: -sisi * 0.28 * amt,
        lututZ: -sisi * 0.20 * amt
      };
      return t;
    }
    if (mode === 'makan' && baris === 0) {
      // Kedua kaki depan ke mulut, mengunyah halus.
      return {
        x: -1.42, buka: 0.20,
        lutut: 2.12 + Math.sin(waktu * 13 + sisi * 1.7) * 0.09,
        y: -sisi * 0.15, lututZ: -sisi * 0.12
      };
    }
    var tabel = KAKI_MODE[mode] || (mode === 'makan' ? KAKI_MODE.keranjang : KAKI_MODE.hinggap);
    dasar = tabel[baris];
    t = { x: dasar.x, buka: dasar.buka, lutut: dasar.lutut, y: 0, lututZ: 0 };
    if (mode === 'keranjang' || mode === 'makan') t.lututZ = -sisi * 0.30;
    if (mode === 'mendarat') t.x += Math.sin(waktu * 2.6 + baris * 1.3 + sisi) * 0.05;
    if (mode === 'hinggap' || mode === 'grooming') {
      t.x += Math.sin(waktu * 1.7 + baris * 2.1 + sisi * 0.8) * 0.015; // goyang sangat halus
    }
    return t;
  }

  function terapkanPoseAwal(grup) {
    pose(grup, { waktu: 0, amplitudoKepak: 0, sayapHinggap: 1, napas: 0, kakiMode: 'hinggap' }, true);
  }

  // pose = {waktu, kepakFase, amplitudoKepak 0..1, sayapHinggap 0..1,
  //         jentik 0..1, lengkungAbdomen -1..1 (+ melengkung ke bawah),
  //         gelombangAbdomen 0..1, napas 0..1, kepalaYaw, kepalaPitch
  //         (+ menunduk), kakiMode, kakiFase}
  // Semua nilai disanitasi: pose ekstrem/parsial tidak menghasilkan NaN.
  function pose(grup, p, langsung) {
    if (!grup || !grup.userData || !grup.userData.capung) return grup;
    p = p || {};
    var bagian = grup.userData.capung.bagian;
    var waktu = angka(p.waktu, 0);
    var fase = angka(p.kepakFase, 0);
    var amp = jepit01(p.amplitudoKepak, 0);
    var hinggap = jepit01(p.sayapHinggap, 1) * (1 - amp * 0.72);
    var jentik = jepit01(p.jentik, 0);
    var lengkung = jepit(angka(p.lengkungAbdomen, 0), -1, 1);
    var gelombang = jepit01(p.gelombangAbdomen, 0);
    var napas = jepit01(p.napas, 0.4);
    var kakiFase = angka(p.kakiFase, waktu * 2.2);
    var kakiMode = (typeof p.kakiMode === 'string') ? p.kakiMode : 'hinggap';

    // --- Sayap: kepak counterphase depan vs belakang (beda fase pi) ---
    var sampulJentik = Math.sin(Math.PI * jentik); // flick sesekali 0->1->0
    function aturSayap(pivot, depan) {
      var sisi = pivot.userData.capungSayap.sisi;
      var f = depan ? fase : fase + Math.PI;
      var kepak = Math.sin(f) * (depan ? 1.00 : 0.90) * amp;
      var dasar = (depan ? 0.05 : 0.03) - 0.05 * hinggap + 0.04 * amp;
      var flick = sampulJentik * (depan ? 0.62 : 0.50);
      pivot.rotation.z = sisi * (dasar + kepak + flick);
      // Sapuan: + = ujung sayap ke depan. Hinggap = terbuka menyamping datar
      // khas capung, sedikit miring ke depan; depan/belakang terpisah.
      var sapuan = Math.cos(f) * (depan ? 0.16 : 0.13) * amp
        + hinggap * (depan ? 0.10 : -0.05)
        - sampulJentik * 0.34;
      pivot.rotation.y = -sisi * sapuan;
      // Puntiran daun mengikuti kecepatan kepak.
      pivot.rotation.x = -Math.cos(f) * 0.20 * amp + sampulJentik * 0.12;
    }
    aturSayap(bagian.sayapDepanKiri, true);
    aturSayap(bagian.sayapDepanKanan, true);
    aturSayap(bagian.sayapBelakangKiri, false);
    aturSayap(bagian.sayapBelakangKanan, false);

    // --- Abdomen: lengkung + gelombang berurutan antar segmen ---
    for (var i = 0; i < bagian.segmenAbdomen.length; i++) {
      var seg = bagian.segmenAbdomen[i];
      var bobot = 0.45 + (i / 8) * 1.05; // ujung melengkung lebih banyak
      seg.rotation.x = -lengkung * 0.062 * bobot
        + Math.sin(waktu * 7.0 - i * 0.62) * 0.050 * gelombang * (0.35 + 0.65 * i / 8)
        + Math.sin(waktu * 2.4 - i * 0.35) * 0.007 * napas;
      seg.rotation.y = Math.sin(waktu * 3.5 - i * 0.52) * 0.026 * gelombang;
      seg.rotation.z = 0;
    }

    // --- Napas: bobbing halus toraks (seluruh badan ikut) ---
    bagian.toraks.position.y = Math.sin(waktu * 2.4) * 0.0016 * napas;
    bagian.toraks.rotation.x = Math.sin(waktu * 2.4 + 0.6) * 0.012 * napas;

    // --- Kepala: yaw/pitch ter-clamp wajar ---
    bagian.kepala.rotation.y = jepit(angka(p.kepalaYaw, 0), -0.75, 0.75);
    bagian.kepala.rotation.x = jepit(angka(p.kepalaPitch, 0), -0.45, 0.55)
      + Math.sin(waktu * 2.4) * 0.010 * napas;
    bagian.kepala.rotation.z = jepit(angka(p.kepalaYaw, 0), -0.75, 0.75) * 0.10;

    // --- Antena: goyang halus, tertekuk ke belakang saat terbang ---
    [bagian.antenaKiri, bagian.antenaKanan].forEach(function (ant) {
      var sisi = ant.userData.capungSisi;
      ant.rotation.x = -0.90 + Math.sin(waktu * 3.1 + sisi * 1.3) * 0.06 * (0.3 + 0.7 * napas)
        + amp * 0.35;
      ant.rotation.z = -sisi * 0.35 + Math.sin(waktu * 2.3 + sisi) * 0.03;
    });

    // --- Kaki per mode, dihaluskan antar panggilan supaya ganti mode mulus ---
    var faktor = langsung ? 1 : 0.35;
    for (var k = 0; k < bagian.kaki.length; k++) {
      var sisiK = k < 3 ? -1 : 1;
      var barisK = k % 3;
      var t = targetKaki(kakiMode, barisK, sisiK, waktu, kakiFase);
      var pangkal = bagian.kaki[k].pangkal, lutut = bagian.kaki[k].lutut;
      pangkal.rotation.x += (t.x - pangkal.rotation.x) * faktor;
      pangkal.rotation.y += (t.y - pangkal.rotation.y) * faktor;
      pangkal.rotation.z += (sisiK * t.buka - pangkal.rotation.z) * faktor;
      lutut.rotation.x += (t.lutut - lutut.rotation.x) * faktor;
      lutut.rotation.y += (0 - lutut.rotation.y) * faktor;
      lutut.rotation.z += (t.lututZ - lutut.rotation.z) * faktor;
    }
    return grup;
  }

  return { buat: buat, pose: function (grup, p) { return pose(grup, p, false); } };
})();

// Kontrak global (browser & Node vm): deklarasi fungsi global.
function buatCapung(THREE, opsi) { return __modelCapung.buat(THREE, opsi); }
function terapkanPoseCapung(grup, pose) { return __modelCapung.pose(grup, pose); }
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buatCapung: buatCapung, terapkanPoseCapung: terapkanPoseCapung };
}
