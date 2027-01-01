// Kontrol dan dinamika penerbangan roket (fisika sungguhan, skala game).
// SPACE bisa ditahan fisik ATAU ditekan berulang: selama hitung mundur
// tekanan SPACE terakhir boleh berjarak maksimal 2,5 detik (ketukan tunggal
// tetap batal karena hitung mundur 3 detik belum selesai), di udara thrust
// SPACE aktif selama tekanan terakhir <0,8 detik lalu. Berhenti menekan
// membatalkan hitung mundur / mematikan mesin, jadi ketukan tunggal tidak
// pernah mengunci throttle. W/S mengatur throttle manual juga di landasan
// (melewati 65% memulai peluncuran tanpa SPACE), A/D miring roll,
// panah atas/bawah miring pitch, Shift parasut manual, R reset setelah mendarat/crash.
//
// Model (dibangun terpisah) menyediakan roket.userData.kendaraan dengan ref visual:
// apiMesin (api booster), apiAtas (api kapsul), boosterBawah (tahap 1, bisa dilepas),
// kapsulAtas, parasut, parasutBooster, asapDarat, ledakan. Semua manipulasi visual
// di-guard bila ref tidak ada, jadi file ini aman diuji dengan stub polos di Node.
(function (global) {
  var BATAS_LUAR_ANGKASA = 600;   // m: di atas ini fase luarAngkasa, drag ~0
  var ALT_MAKS = 2600;            // m: langit-langit lembut, roket tidak hilang ke atas
  var GRAVITASI_PERMUKAAN = 12;   // m/s^2 di permukaan, menurun g = 12/(1+alt/1500)
  var THRUST_MAKS = 30;           // m/s^2 pada massa penuh (TWR 2,5 di permukaan)
  var DRAG_K = 0.0031;            // drag kuadratik a=-k*rho*|v|*v, rho=exp(-alt/230);
                                  // terminal jatuh di permukaan sqrt(12/k) ~= 62 m/s
  var BAKAR_TAHAP1 = 1.6;         // % bahan bakar/detik pada throttle penuh tahap 1
  var BAKAR_TAHAP_ATAS = 0.9;     // %/detik setelah pemisahan tahap
  var PISAH_PADA_BAHAN_BAKAR = 45;
  var LAJU_MIRING = 0.35;         // rad/detik
  var BATAS_MIRING = 1.25;        // rad, batas miring total (pitch+roll)
  var KECEPATAN_HORIZONTAL_MAKS = 120;
  var KECEPATAN_VERTIKAL_LEMBUT = 165;
  var PARASUT_OTOMATIS_ALT = 260;
  var PARASUT_OTOMATIS_VY = 12;
  var JEDA_TEKNAN_SPACE_HITUNG = 2.5; // detik: jarak tekanan SPACE maks selama hitung mundur (< 3 dtk hitung mundur)
  var JEDA_TEKNAN_SPACE_UDARA = 0.8;  // detik: thrust SPACE mati bila tekanan terakhir lebih lama
  var AMBANG_THROTTLE_LUNCUR = 0.65;  // throttle manual di landasan melewati ini = meluncur
  var LOMPAT_THROTTLE_TEKNAN = 0.12;  // tambahan throttle per tekanan W/S (tekan berulang terasa)
  var LAJU_THROTTLE_MANUAL = 0.5;     // throttle/detik selama W/S ditahan

  function jepit(nilai, min, maks) {
    return Math.max(min, Math.min(maks, nilai));
  }
  function angka(nilai, cadangan) {
    return Number.isFinite(nilai) ? nilai : cadangan;
  }
  function gravitasi(alt) {
    return GRAVITASI_PERMUKAAN / (1 + Math.max(0, alt) / 1500);
  }
  function kerapatan(alt) {
    return Math.exp(-Math.max(0, alt) / 230);
  }

  // --- Helper visual ter-guard (objek THREE asli maupun stub polos) ---
  function aturSkala(obj, x, y, z) {
    if (!obj || !obj.scale) return;
    if (typeof obj.scale.set === 'function') obj.scale.set(x, y, z);
    else { obj.scale.x = x; obj.scale.y = y; obj.scale.z = z; }
    if ('visible' in obj) obj.visible = x > 0.001 || y > 0.001 || z > 0.001;
  }
  function aturPosisi(obj, x, y, z) {
    if (!obj || !obj.position) return;
    if (typeof obj.position.set === 'function') obj.position.set(x, y, z);
    else { obj.position.x = x; obj.position.y = y; obj.position.z = z; }
  }
  function salinTransform(obj) {
    if (!obj) return null;
    var p = obj.position || {}, r = obj.rotation || {}, s = obj.scale || {};
    return {
      x: angka(p.x, 0), y: angka(p.y, 0), z: angka(p.z, 0),
      rx: angka(r.x, 0), ry: angka(r.y, 0), rz: angka(r.z, 0),
      sx: angka(s.x, 1), sy: angka(s.y, 1), sz: angka(s.z, 1)
    };
  }
  function pulihkanTransform(obj, t) {
    if (!obj || !t) return;
    aturPosisi(obj, t.x, t.y, t.z);
    if (obj.rotation) { obj.rotation.x = t.rx; obj.rotation.y = t.ry; obj.rotation.z = t.rz; }
    aturSkala(obj, t.sx, t.sy, t.sz);
  }
  function apakahTurunan(obj, leluhur) {
    var kini = obj;
    var jaga = 0;
    while (kini && jaga++ < 64) {
      if (kini === leluhur) return true;
      kini = kini.parent;
    }
    return false;
  }
  function pindahInduk(obj, indukBaru) {
    if (!obj || !indukBaru || obj.parent === indukBaru) return;
    try {
      if (typeof indukBaru.attach === 'function') { indukBaru.attach(obj); return; }
    } catch (e) { /* jatuh ke add biasa */ }
    try {
      if (typeof indukBaru.add === 'function') indukBaru.add(obj);
    } catch (e) { /* stub tanpa add: abaikan */ }
  }
  function aturOpacityGrup(obj, opacity) {
    if (!obj || typeof obj.traverse !== 'function') return;
    obj.traverse(function (anak) {
      if (!anak || !anak.material) return;
      var daftar = Array.isArray(anak.material) ? anak.material : [anak.material];
      daftar.forEach(function (mat) {
        if (!mat) return;
        mat.transparent = true;
        // Sprite asap punya faktor opacity sendiri agar lapisannya bervolume,
        // bukan satu cakram putih seragam.
        var faktor = mat.userData && Number.isFinite(mat.userData.faktorOpacity)
          ? mat.userData.faktorOpacity : 1;
        mat.opacity = opacity * faktor;
      });
    });
  }

  // --- Warna badan untuk crash (gelap) dan reset (pulih) ---
  function salinWarna(warna) {
    if (!warna) return null;
    if (typeof warna.clone === 'function') return warna.clone();
    if (Number.isFinite(warna.r)) return { r: warna.r, g: warna.g, b: warna.b };
    return null;
  }
  function pulihkanWarna(warna, asli) {
    if (!warna || !asli) return;
    if (typeof warna.copy === 'function') { warna.copy(asli); return; }
    if (Number.isFinite(asli.r)) { warna.r = asli.r; warna.g = asli.g; warna.b = asli.b; }
  }
  function gelapkanBadan(roket, kd) {
    if (kd.badanGelap || typeof roket.traverse !== 'function') return;
    kd.badanGelap = true;
    var dikecualikan = [kd.apiMesin, kd.apiAtas, kd.parasut, kd.parasutBooster, kd.asapDarat, kd.ledakan]
      .filter(Boolean);
    var materialSudah = new Set();
    var warnaPerMaterial = new Map();
    roket.traverse(function (anak) {
      if (!anak || !anak.material) return;
      for (var i = 0; i < dikecualikan.length; i++) {
        if (apakahTurunan(anak, dikecualikan[i])) return;
      }
      var daftar = Array.isArray(anak.material) ? anak.material : [anak.material];
      daftar.forEach(function (mat) {
        if (!mat || !mat.color) return;
        anak.userData = anak.userData || {};
        if (!warnaPerMaterial.has(mat)) {
          warnaPerMaterial.set(mat, salinWarna(mat.color));
        }
        // Warna asli disimpan sekali di mesh.userData (material bersama tidak digelapkan dobel).
        if (!anak.userData.warnaAsliRoket) anak.userData.warnaAsliRoket = warnaPerMaterial.get(mat);
        if (materialSudah.has(mat)) return;
        materialSudah.add(mat);
        pulihkanWarna(mat.color, warnaPerMaterial.get(mat));
        if (typeof mat.color.multiplyScalar === 'function') mat.color.multiplyScalar(0.32);
        else if (Number.isFinite(mat.color.r)) {
          mat.color.r *= 0.32; mat.color.g *= 0.32; mat.color.b *= 0.32;
        }
      });
    });
  }
  function pulihkanWarnaBadan(roket, kd) {
    if (!kd.badanGelap || typeof roket.traverse !== 'function') { kd.badanGelap = false; return; }
    kd.badanGelap = false;
    var materialSudah = new Set();
    roket.traverse(function (anak) {
      if (!anak || !anak.material || !anak.userData || !anak.userData.warnaAsliRoket) return;
      var daftar = Array.isArray(anak.material) ? anak.material : [anak.material];
      daftar.forEach(function (mat) {
        if (!mat || !mat.color || materialSudah.has(mat)) return;
        materialSudah.add(mat);
        pulihkanWarna(mat.color, anak.userData.warnaAsliRoket);
      });
    });
  }

  function buatKontrolRoket() {
    function pesanSementara(kd, teks, detik) {
      kd.pesanSementara = teks;
      kd.pesanTimer = detik;
    }

    function siapkan(roket, kd, dasar) {
      if (kd._fisikaRoketSiap) return;
      kd._fisikaRoketSiap = true;
      kd.fase = kd.fase || 'landasan';
      kd.vx = angka(kd.vx, 0);
      kd.vy = angka(kd.vy, 0);
      kd.vz = angka(kd.vz, 0);
      kd.throttle = jepit(angka(kd.throttle, 0), 0, 1);
      kd.bahanBakar = jepit(angka(kd.bahanBakar, 100), 0, 100);
      kd.miringX = angka(kd.miringX, (roket.rotation && roket.rotation.x) || 0);
      kd.miringZ = angka(kd.miringZ, (roket.rotation && roket.rotation.z) || 0);
      kd.tahapTerpisah = !!kd.tahapTerpisah;
      kd.parasutTerbuka = !!kd.parasutTerbuka;
      kd.hitungMundur = 0;
      kd.waktuTerbang = 0;
      kd.ketinggianMaks = 0;
      kd.sudahTerbang = kd.fase !== 'landasan';
      kd.throttleEfektif = 0;
      kd.apiVisual = 0;
      kd.asapVisual = 0;
      kd.asapMendarat = 0;
      kd.skalaParasut = kd.parasutTerbuka ? 1 : 0;
      kd.skalaParasutBooster = 0;
      kd.waktuCrash = 0;
      kd.targetMiringCrash = 1.35;
      kd.angkatCrash = 0;
      kd.yCrashDasar = null;
      kd.guncangan = 0;
      kd.luncurSebelumnya = false;
      kd.naikSebelumnya = false;
      kd.turunSebelumnya = false;
      kd.sejakTekananSpace = Infinity;
      kd.abaikanTekananSpace = false;
      kd.hitungMundurManual = false;
      kd.jumlahTekananTerakhir = { space: null, naik: null, turun: null };
      kd.throttleManualAktif = false;
      kd.resetSebelumnya = false;
      kd.pesanSementara = null;
      kd.pesanTimer = 0;
      kd.badanGelap = false;
      kd.boosterJatuh = null;
      if (!kd.posisiAwal) {
        kd.posisiAwal = {
          x: roket.position.x,
          y: kd.fase === 'landasan' ? roket.position.y : dasar + 0.03,
          z: roket.position.z,
          rotY: (roket.rotation && roket.rotation.y) || 0
        };
      }
      // Transform lokal awal untuk memasang kembali tahap/api/parasut booster saat reset.
      kd._transformBoosterAwal = salinTransform(kd.boosterBawah);
      kd._transformApiMesinAwal = salinTransform(kd.apiMesin);
      kd._indukAwalApiMesin = kd.apiMesin ? kd.apiMesin.parent : null;
      kd._transformParasutBoosterAwal = salinTransform(kd.parasutBooster);
      kd._indukAwalParasutBooster = kd.parasutBooster ? kd.parasutBooster.parent : null;
    }

    // Vektor atas roket dari rotasi (arah thrust; condong = dorongan horizontal).
    function vektorAtas(roket, kd) {
      var rx = kd.miringX, rz = kd.miringZ;
      var ry = (roket.rotation && roket.rotation.y) || 0;
      var cx = Math.cos(rx), sx = Math.sin(rx);
      var cy = Math.cos(ry), sy = Math.sin(ry);
      var cz = Math.cos(rz), sz = Math.sin(rz);
      if (roket.rotation && roket.rotation.order === 'YXZ') {
        return {
          x: -sz * cy + cz * sx * sy,
          y: cz * cx,
          z: sz * sy + cz * sx * cy
        };
      }
      // Urutan Euler bawaan THREE 'XYZ'.
      return {
        x: -sz * cy,
        y: cz * cx - sz * sy * sx,
        z: cz * sx + sz * sy * cx
      };
    }

    function pisahkanTahap(roket, kd, atas) {
      kd.tahapTerpisah = true;
      pesanSementara(kd, 'Pemisahan tahap!', 3.5);
      // Dorongan kecil ke kapsul saat booster lepas.
      kd.vx += atas.x * 0.8;
      kd.vy += atas.y * 0.8;
      kd.vz += atas.z * 0.8;
      var booster = kd.boosterBawah;
      aturSkala(kd.apiMesin, 0, 0, 0);
      if (!booster) { kd.boosterJatuh = null; return; }
      if (roket.parent && booster.parent !== roket.parent) {
        pindahInduk(booster, roket.parent);
      }
      // Api mesin dan parasut kecil ikut booster, bukan kapsul.
      if (kd.apiMesin && !apakahTurunan(kd.apiMesin, booster)) pindahInduk(kd.apiMesin, booster);
      if (kd.parasutBooster && !apakahTurunan(kd.parasutBooster, booster)) {
        pindahInduk(kd.parasutBooster, booster);
      }
      aturSkala(kd.apiMesin, 0, 0, 0);
      // Fisika jatuh booster hanya bila benar-benar sudah lepas dari roket;
      // tanpa induk dunia (stub telanjang) booster tetap menempel sebagai cadangan.
      var lepas = !apakahTurunan(booster, roket);
      kd.boosterJatuh = {
        aktif: lepas,
        mendarat: false,
        vx: kd.vx - atas.x * 3.3,
        vy: kd.vy - atas.y * 3.3,
        vz: kd.vz - atas.z * 3.3,
        putarX: 0.45,
        putarZ: -0.30,
        parasutTerbuka: false
      };
    }

    function perbaruiBooster(kd, dt, dasar) {
      var bj = kd.boosterJatuh;
      var booster = kd.boosterBawah;
      if (!bj || !booster || !booster.position) return;
      if (bj.mendarat || !bj.aktif) {
        kd.skalaParasutBooster = Math.max(0, kd.skalaParasutBooster - dt * 1.6);
        var s0 = kd.skalaParasutBooster;
        aturSkala(kd.parasutBooster, s0, s0, s0);
        return;
      }
      var altB = Math.max(0, booster.position.y - dasar);
      var g = gravitasi(altB);
      var rho = kerapatan(altB);
      if (!bj.parasutTerbuka && bj.vy < 0 && altB < 200) bj.parasutTerbuka = true;

      var ax = 0, ay = -g, az = 0;
      var laju = Math.hypot(bj.vx, bj.vy, bj.vz);
      var dragK = 0.005; // booster tumbang: terminal ~49 m/s tanpa parasut
      ax -= dragK * rho * laju * bj.vx;
      ay -= dragK * rho * laju * bj.vy;
      az -= dragK * rho * laju * bj.vz;
      if (bj.parasutTerbuka) {
        ay += jepit(rho * (14 + 3 * (-8 - bj.vy)), -40, 40);
        ax += jepit(-rho * 2.5 * bj.vx, -35, 35);
        az += jepit(-rho * 2.5 * bj.vz, -35, 35);
      }
      bj.vx += ax * dt;
      bj.vy += ay * dt;
      bj.vz += az * dt;
      booster.position.x += bj.vx * dt;
      booster.position.y += bj.vy * dt;
      booster.position.z += bj.vz * dt;

      if (booster.rotation) {
        if (bj.parasutTerbuka) {
          var f = Math.min(1, dt * 1.6);
          booster.rotation.x += (0 - booster.rotation.x) * f;
          booster.rotation.z += (0 - booster.rotation.z) * f;
        } else {
          booster.rotation.x += bj.putarX * dt;
          booster.rotation.z += bj.putarZ * dt;
        }
      }
      var targetSkala = bj.parasutTerbuka ? 1 : 0;
      kd.skalaParasutBooster += jepit(targetSkala - kd.skalaParasutBooster, -dt * 2.2, dt * 2.2);
      var s = kd.skalaParasutBooster;
      aturSkala(kd.parasutBooster, s, s, s);

      // Pijakan yang sama dengan roket dipakai sebagai pendekatan tanah booster.
      if (bj.vy <= 0 && booster.position.y <= dasar + 0.03) {
        booster.position.y = dasar + 0.03;
        bj.vx = 0; bj.vy = 0; bj.vz = 0;
        bj.mendarat = true;
        if (booster.rotation) { booster.rotation.x = 0; booster.rotation.z = 0; }
      }
    }

    function resetRoket(roket, kd) {
      var awal = kd.posisiAwal || { x: roket.position.x, y: roket.position.y, z: roket.position.z, rotY: 0 };
      aturPosisi(roket, awal.x, awal.y, awal.z);
      if (roket.rotation) {
        roket.rotation.x = 0;
        roket.rotation.y = angka(awal.rotY, 0);
        roket.rotation.z = 0;
      }
      kd.miringX = 0;
      kd.miringZ = 0;
      kd.vx = 0; kd.vy = 0; kd.vz = 0;
      kd.throttle = 0;
      kd.throttleEfektif = 0;
      kd.throttleManualAktif = false;
      kd.sejakTekananSpace = Infinity;
      kd.abaikanTekananSpace = false;
      kd.hitungMundurManual = false;
      kd.bahanBakar = 100;
      kd.fase = 'landasan';
      kd.tahapTerpisah = false;
      kd.parasutTerbuka = false;
      kd.skalaParasut = 0;
      kd.skalaParasutBooster = 0;
      kd.hitungMundur = 0;
      kd.waktuTerbang = 0;
      kd.ketinggianMaks = 0;
      kd.sudahTerbang = false;
      kd.waktuCrash = 0;
      kd.angkatCrash = 0;
      kd.yCrashDasar = null;
      kd.guncangan = 0;
      kd.apiVisual = 0;
      kd.asapVisual = 0;
      kd.asapMendarat = 0;
      kd.boosterJatuh = null;
      pulihkanWarnaBadan(roket, kd);
      // Pasang kembali booster, lalu api/parasut booster ke induk asalnya.
      if (kd.boosterBawah) {
        if (kd.boosterBawah.parent !== roket) pindahInduk(kd.boosterBawah, roket);
        pulihkanTransform(kd.boosterBawah, kd._transformBoosterAwal);
      }
      if (kd.apiMesin) {
        var indukApi = kd._indukAwalApiMesin || kd.boosterBawah || roket;
        if (kd.apiMesin.parent !== indukApi) pindahInduk(kd.apiMesin, indukApi);
        pulihkanTransform(kd.apiMesin, kd._transformApiMesinAwal);
        aturSkala(kd.apiMesin, 0, 0, 0);
      }
      if (kd.parasutBooster) {
        var indukParasut = kd._indukAwalParasutBooster || kd.boosterBawah || roket;
        if (kd.parasutBooster.parent !== indukParasut) pindahInduk(kd.parasutBooster, indukParasut);
        pulihkanTransform(kd.parasutBooster, kd._transformParasutBoosterAwal);
        aturSkala(kd.parasutBooster, 0, 0, 0);
      }
      aturSkala(kd.apiAtas, 0, 0, 0);
      aturSkala(kd.parasut, 0, 0, 0);
      aturSkala(kd.asapDarat, 0, 0, 0);
      aturOpacityGrup(kd.asapDarat, 0);
      aturSkala(kd.ledakan, 0, 0, 0);
      pesanSementara(kd, 'Roket kembali ke landasan — [Space] meluncur', 2.5);
    }

    function mulaiCrash(roket, kd, dasar) {
      kd.fase = 'crash';
      kd.waktuCrash = 0;
      kd.yCrashDasar = dasar + 0.03;
      roket.position.y = kd.yCrashDasar;
      var tanda = Math.abs(kd.miringZ) > 0.05
        ? Math.sign(kd.miringZ)
        : (Math.abs(kd.vx) > 1 ? -Math.sign(kd.vx) : 1);
      kd.targetMiringCrash = 1.35 * tanda;
      kd.vx = 0; kd.vy = 0; kd.vz = 0;
      kd.throttle = 0;
      kd.throttleEfektif = 0;
      kd.throttleManualAktif = false;
      kd.sejakTekananSpace = Infinity;
      kd.abaikanTekananSpace = false;
      kd.hitungMundurManual = false;
      kd.parasutTerbuka = false;
      kd.guncangan = 1;
      kd.pesanSementara = null;
      kd.pesanTimer = 0;
      gelapkanBadan(roket, kd);
    }

    function mendaratLembut(roket, kd, dasar) {
      kd.fase = 'mendarat';
      roket.position.y = dasar + 0.03;
      kd.vx = 0; kd.vy = 0; kd.vz = 0;
      kd.throttle = 0;
      kd.throttleEfektif = 0;
      kd.throttleManualAktif = false;
      kd.sejakTekananSpace = Infinity;
      kd.abaikanTekananSpace = false;
      kd.hitungMundurManual = false;
      kd.parasutTerbuka = false;
      kd.guncangan = Math.max(kd.guncangan, 0.25);
      kd.asapMendarat = 1;
      pesanSementara(kd, 'Mendarat dengan selamat — [R] reset', 4);
    }

    function perbaruiVisual(roket, kd, dt, alt) {
      // Api mesin mengikuti throttle efektif dengan kedip kecil.
      var targetApi = 0;
      if (kd.parasutTerbuka) {
        // Mutlak: parasut terbuka = mesin/api mati, termasuk di batas
        // ketinggian dan walau SPACE/manual masih memberi input.
        kd.throttle = 0;
        kd.throttleEfektif = 0;
        targetApi = 0;
      } else if (kd.fase === 'hitungMundur') targetApi = kd.apiVisual; // diatur fase hitung mundur
      else if (kd.bahanBakar > 0 && kd.fase !== 'landasan' && kd.fase !== 'mendarat' && kd.fase !== 'crash') {
        targetApi = kd.throttleEfektif;
      }
      if (kd.fase !== 'hitungMundur' || kd.parasutTerbuka) {
        kd.apiVisual += (targetApi - kd.apiVisual) * Math.min(1, dt * (kd.parasutTerbuka ? 16 : 10));
        if (kd.apiVisual < 0.01 && targetApi === 0) kd.apiVisual = 0;
      }
      var kedip = 1 + (Math.random() - 0.5) * 0.16;
      var panjangApi = kd.apiVisual * kedip;
      var lebarApi = kd.apiVisual > 0.01 ? (0.55 + 0.45 * kd.apiVisual) * kedip : 0;
      if (kd.tahapTerpisah) {
        aturSkala(kd.apiMesin, 0, 0, 0);
        aturSkala(kd.apiAtas, lebarApi, panjangApi, lebarApi);
      } else {
        aturSkala(kd.apiMesin, lebarApi, panjangApi, lebarApi);
        aturSkala(kd.apiAtas, 0, 0, 0);
      }

      // Asap darat: hitung mundur, lepas landas rendah, mendarat, dan crash.
      var targetAsap = 0;
      if (kd.fase === 'hitungMundur') targetAsap = kd.asapVisual; // diatur fase hitung mundur
      else if (kd.fase === 'crash') targetAsap = Math.max(0, 1 - kd.waktuCrash / 2.2);
      else if (kd.asapMendarat > 0) targetAsap = kd.asapMendarat * 0.55;
      else if (kd.throttleEfektif > 0 && alt < 25 && kd.fase !== 'landasan' && kd.fase !== 'mendarat') {
        targetAsap = kd.throttleEfektif * jepit(1 - alt / 25, 0, 1);
      }
      if (kd.fase !== 'hitungMundur') {
        kd.asapVisual += (targetAsap - kd.asapVisual) * Math.min(1, dt * 3.2);
        if (kd.asapVisual < 0.02 && targetAsap === 0) kd.asapVisual = 0;
      }
      kd.asapMendarat = Math.max(0, kd.asapMendarat - dt * 0.7);
      var asap = kd.asapVisual;
      if (asap > 0.02) {
        // Menyebar menyamping rendah di tanah, bukan membesar jadi cakram.
        aturSkala(kd.asapDarat, 0.7 + 3.3 * asap, 0.45 + 0.75 * asap, 0.7 + 3.3 * asap);
        aturOpacityGrup(kd.asapDarat, 0.34 * asap);
      } else {
        aturSkala(kd.asapDarat, 0, 0, 0);
        aturOpacityGrup(kd.asapDarat, 0);
      }

      // Ledakan crash: membesar cepat lalu mengecil.
      var skalaLedakan = 0;
      if (kd.fase === 'crash') {
        var t = kd.waktuCrash;
        skalaLedakan = t < 0.35
          ? (t / 0.35) * 1.7
          : Math.max(0, 1.7 * (1 - (t - 0.35) / 1.1));
      }
      aturSkala(kd.ledakan, skalaLedakan, skalaLedakan, skalaLedakan);

      // Parasut kapsul membuka/menutup beranimasi.
      var targetParasut = kd.parasutTerbuka ? 1 : 0;
      kd.skalaParasut += jepit(targetParasut - kd.skalaParasut, -dt * 1.8, dt * 2.2);
      var sp = kd.skalaParasut;
      aturSkala(kd.parasut, sp, sp, sp);
    }

    function pesanFase(kd, alt) {
      switch (kd.fase) {
        case 'landasan':
          return kd.bahanBakar > 0
            ? 'Di landasan — tahan/tekan berulang [Space] atau [W] throttle >65% untuk luncur'
            : 'Bahan bakar kosong — [R] reset';
        case 'hitungMundur':
          return 'Hitung mundur… ' + Math.max(1, Math.ceil(kd.hitungMundur)) +
            (kd.hitungMundurManual ? ' — throttle manual' : ' — tahan/tekan berulang SPACE');
        case 'meluncur':
          return 'Meluncur — W/S throttle, A/D miring';
        case 'atmosfer':
          return 'Atmosfer — W/S throttle, panah miring';
        case 'luarAngkasa':
          return alt > ALT_MAKS - 250
            ? 'Batas ketinggian — miringkan atau matikan mesin'
            : 'Luar angkasa!';
        case 'turun':
          return kd.bahanBakar <= 0
            ? 'Bahan bakar habis — [Shift] parasut'
            : 'Turun — [Shift] parasut';
        case 'parasut':
          return 'Parasut terbuka';
        case 'mendarat':
          return 'Mendarat dengan selamat — [R] reset';
        case 'crash':
          return 'CRASH — [R] reset ke landasan';
        default:
          return '';
      }
    }

    function buatStatus(roket, kd, dasar) {
      var alt = Math.max(0, roket.position.y - dasar);
      var kecepatan = Math.hypot(kd.vx, kd.vy, kd.vz);
      return {
        aktif: true,
        fase: kd.fase,
        ketinggian: alt,
        kecepatan: kecepatan,
        kecepatanVertikal: kd.vy,
        bahanBakar: Math.round(kd.bahanBakar * 10) / 10,
        throttle: Math.round(jepit(kd.throttleEfektif, 0, 1) * 100),
        diLuarAngkasa: alt >= BATAS_LUAR_ANGKASA,
        diTanah: kd.fase === 'landasan' || kd.fase === 'mendarat' || kd.fase === 'crash',
        crash: kd.fase === 'crash',
        guncangan: jepit(kd.guncangan, 0, 1),
        tahapTerpisah: kd.tahapTerpisah,
        parasutTerbuka: kd.parasutTerbuka,
        pesan: kd.pesanTimer > 0 && kd.pesanSementara ? kd.pesanSementara : pesanFase(kd, alt)
      };
    }

    function perbarui(roket, input, dt, pijakan) {
      input = input || {};
      var kd = roket && roket.userData && roket.userData.kendaraan;
      if (!roket || !kd || !roket.position) return { aktif: false };
      var langkah = jepit(angka(dt, 1 / 60), 0.001, 0.05);
      var dasar = Number.isFinite(pijakan) ? pijakan : 0;
      siapkan(roket, kd, dasar);

      var luncur = !!input.luncur;
      var reset = !!input.reset;
      var naikManual = !!input.throttleNaik;
      var turunManual = !!input.throttleTurun;
      var luncurBaru = luncur && !kd.luncurSebelumnya;
      var resetBaru = reset && !kd.resetSebelumnya;
      var miringSamping = jepit(angka(input.miringSamping, 0), -1, 1);
      var miringDepan = jepit(angka(input.miringDepan, 0), -1, 1);

      // Tekanan tombol yang terjadi di antara frame (keydown+keyup cepat dari
      // otomasi browser) diteruskan controller sebagai penghitung tekanan;
      // tanpa penghitung, tepi naik boolean dipakai (simulasi Node langsung).
      function deltaTekanan(nama, penghitung, tepiNaik) {
        if (Number.isFinite(penghitung)) {
          if (kd.jumlahTekananTerakhir[nama] === null) {
            kd.jumlahTekananTerakhir[nama] = penghitung;
            return 0;
          }
          var delta = Math.max(0, penghitung - kd.jumlahTekananTerakhir[nama]);
          kd.jumlahTekananTerakhir[nama] = penghitung;
          return delta;
        }
        return tepiNaik ? 1 : 0;
      }
      var tekananSpaceBaru = deltaTekanan('space', input.jumlahTekananSpace, luncurBaru);
      var tekananNaikBaru = deltaTekanan('naik', input.jumlahTekananNaik, naikManual && !kd.naikSebelumnya);
      var tekananTurunBaru = deltaTekanan('turun', input.jumlahTekananTurun, turunManual && !kd.turunSebelumnya);

      // Umur tekanan SPACE terakhir: ditahan fisik / tekanan baru = 0;
      // tekanan berulang menyegarkan; berhenti menekan membuat umur tumbuh
      // melewati jendela hitung mundur (2,5 dtk) lalu jendela udara (0,8 dtk).
      if (luncur || tekananSpaceBaru > 0) {
        kd.sejakTekananSpace = 0;
        kd.abaikanTekananSpace = false;
      } else if (input.umurTekananSpace === Infinity) {
        // Controller mengirim Infinity saat SPACE fisik lama dilepas / blur:
        // potong seketika seperti perilaku tahan-fisik sebelumnya.
        kd.sejakTekananSpace = Infinity;
      } else {
        kd.sejakTekananSpace += langkah;
        if (Number.isFinite(input.umurTekananSpace) && !kd.abaikanTekananSpace) {
          kd.sejakTekananSpace = Math.min(kd.sejakTekananSpace, Math.max(0, input.umurTekananSpace));
        }
      }
      // Tekanan S baru tanpa SPACE ditahan = niat manual memotong thrust SPACE
      // yang masih dalam jendela tekanan; S sesudahnya mengatur throttle manual.
      if (tekananTurunBaru > 0 && !luncur) {
        kd.abaikanTekananSpace = true;
        kd.sejakTekananSpace = Infinity;
      }
      var tekananSpaceHitung = kd.sejakTekananSpace <= JEDA_TEKNAN_SPACE_HITUNG;
      var tekananSpaceUdara = kd.sejakTekananSpace <= JEDA_TEKNAN_SPACE_UDARA;

      function sesuaikanThrottleManual() {
        if (tekananNaikBaru > 0 || tekananTurunBaru > 0 || naikManual || turunManual) {
          kd.throttleManualAktif = true;
        }
        if (tekananNaikBaru > 0) kd.throttle += LOMPAT_THROTTLE_TEKNAN * tekananNaikBaru;
        if (tekananTurunBaru > 0) kd.throttle -= LOMPAT_THROTTLE_TEKNAN * tekananTurunBaru;
        if (naikManual) kd.throttle += LAJU_THROTTLE_MANUAL * langkah;
        if (turunManual) kd.throttle -= LAJU_THROTTLE_MANUAL * langkah;
        kd.throttle = jepit(kd.throttle, 0, 1);
      }
      function catatInputSebelumnya() {
        kd.luncurSebelumnya = luncur;
        kd.naikSebelumnya = naikManual;
        kd.turunSebelumnya = turunManual;
        kd.resetSebelumnya = reset;
      }

      if (kd.pesanTimer > 0) kd.pesanTimer = Math.max(0, kd.pesanTimer - langkah);
      kd.guncangan = Math.max(0, kd.guncangan - langkah * 1.4);

      // Reset hanya dari mendarat/crash/landasan, edge-trigger.
      if (resetBaru && (kd.fase === 'mendarat' || kd.fase === 'crash' || kd.fase === 'landasan')) {
        resetRoket(roket, kd);
        catatInputSebelumnya();
        perbaruiVisual(roket, kd, langkah, 0);
        return buatStatus(roket, kd, dasar);
      }

      var alt = Math.max(0, roket.position.y - dasar);
      if (kd.parasutTerbuka) {
        kd.throttle = 0;
        kd.throttleEfektif = 0;
        kd.throttleManualAktif = false;
      }

      if (kd.fase === 'landasan' || kd.fase === 'mendarat') {
        kd.vx = 0; kd.vy = 0; kd.vz = 0;
        // W/S bekerja di landasan juga: throttle manual terlihat di HUD dan
        // melewati ambang memulai peluncuran tanpa SPACE.
        if (kd.bahanBakar > 0 && !kd.parasutTerbuka) sesuaikanThrottleManual();
        else kd.throttle = 0;
        kd.throttleEfektif = kd.throttle;
        // Tegak kembali perlahan setelah mendarat miring sedikit.
        var fTegak = Math.min(1, langkah * 3);
        kd.miringX += (0 - kd.miringX) * fTegak;
        kd.miringZ += (0 - kd.miringZ) * fTegak;
        if (roket.rotation) { roket.rotation.x = kd.miringX; roket.rotation.z = kd.miringZ; }
        var mulaiSpace = (luncurBaru || tekananSpaceBaru > 0) && kd.bahanBakar > 0;
        var mulaiManual = !mulaiSpace && kd.bahanBakar > 0 && kd.throttle > AMBANG_THROTTLE_LUNCUR;
        if (mulaiSpace || mulaiManual) {
          kd.fase = 'hitungMundur';
          kd.hitungMundurManual = mulaiManual;
          kd.hitungMundur = 3;
          kd.sudahTerbang = false;
          kd.waktuTerbang = 0;
          kd.ketinggianMaks = 0;
        }
      } else if (kd.fase === 'hitungMundur') {
        // W/S tetap bisa mengatur throttle manual selama hitung mundur;
        // melewati ambang mengambil alih hitung mundur jadi mode manual.
        if (kd.bahanBakar > 0) sesuaikanThrottleManual();
        if (!kd.hitungMundurManual && kd.throttle > AMBANG_THROTTLE_LUNCUR) {
          kd.hitungMundurManual = true;
        }
        if (luncur || tekananSpaceBaru > 0) kd.hitungMundurManual = false;
        var hitungBerlanjut = kd.hitungMundurManual
          ? kd.throttle > AMBANG_THROTTLE_LUNCUR
          : tekananSpaceHitung;
        if (!hitungBerlanjut) {
          // Tekanan SPACE berhenti >2,5 detik (ketukan tunggal termasuk,
          // karena hitung mundur 3 detik belum selesai),
          // SPACE fisik dilepas, atau throttle manual diturunkan S sampai
          // <=65%: peluncuran batal, tidak ada throttle yang mengunci.
          var batalManual = kd.hitungMundurManual;
          kd.fase = 'landasan';
          kd.hitungMundur = 0;
          kd.hitungMundurManual = false;
          if (!kd.throttleManualAktif) kd.throttle = 0;
          kd.throttleEfektif = kd.throttle;
          kd.abaikanTekananSpace = true;
          kd.sejakTekananSpace = Infinity;
          // apiVisual/asapVisual dibiarkan memudar lewat perbaruiVisual.
          kd.guncangan = 0;
          pesanSementara(kd, batalManual
            ? 'Peluncuran dibatalkan — throttle manual di bawah 65%'
            : 'Peluncuran dibatalkan — tahan SPACE untuk luncur', 3);
          perbaruiBooster(kd, langkah, dasar);
          perbaruiVisual(roket, kd, langkah, alt);
          catatInputSebelumnya();
          return buatStatus(roket, kd, dasar);
        }
        kd.hitungMundur -= langkah;
        var progres = jepit(1 - Math.max(0, kd.hitungMundur) / 3, 0, 1);
        kd.apiVisual = 0.2 + 0.8 * progres;
        kd.asapVisual = 0.25 + 0.75 * progres;
        kd.throttleEfektif = kd.apiVisual;
        kd.guncangan = Math.max(kd.guncangan, 0.25 + 0.6 * progres);
        if (kd.hitungMundur <= 0) {
          kd.fase = 'meluncur';
          if (kd.hitungMundurManual) {
            kd.throttleManualAktif = true;
          } else {
            kd.throttle = 1;
            kd.throttleManualAktif = false;
          }
          kd.hitungMundurManual = false;
          // Mesin sudah menyala penuh selama hitung mundur: beri jendela
          // thrust udara penuh sejak lepas landas, agar tekanan berulang
          // berjarak 2 detik (tekanan terakhir 1 detik sebelum liftoff)
          // benar-benar mengangkat roket, bukan langsung terpotong.
          if (!kd.throttleManualAktif) kd.sejakTekananSpace = 0;
          kd.throttleEfektif = kd.bahanBakar > 0 ? kd.throttle : 0;
          kd.waktuTerbang = 0;
          kd.guncangan = 1;
          pesanSementara(kd, 'Lepas landas!', 2.5);
        }
      } else if (kd.fase === 'crash') {
        kd.waktuCrash += langkah;
        kd.throttleEfektif = 0;
        kd.vx = 0; kd.vy = 0; kd.vz = 0;
        // Badan tumbang ke sisi; sedikit terangkat agar sisi badan menapak tanah
        // (poros roket di dasar, badan silinder berjari-jari ~1,6 m).
        var fJatuh = Math.min(1, langkah * 1.9);
        kd.miringZ += (kd.targetMiringCrash - kd.miringZ) * fJatuh;
        kd.miringX += (0 - kd.miringX) * fJatuh;
        var targetAngkat = 1.15 * Math.sin(Math.min(Math.abs(kd.targetMiringCrash), 1.35));
        kd.angkatCrash += (targetAngkat - kd.angkatCrash) * Math.min(1, langkah * 1.6);
        if (kd.yCrashDasar !== null) roket.position.y = kd.yCrashDasar + kd.angkatCrash;
        if (roket.rotation) { roket.rotation.x = kd.miringX; roket.rotation.z = kd.miringZ; }
      } else {
        // --- Fase udara: meluncur / atmosfer / luarAngkasa / turun / parasut ---
        kd.waktuTerbang += langkah;

        // Parasut manual kapan pun di udara (termasuk fase luarAngkasa di
        // batas ketinggian 2600 m); membuka parasut mematikan mesin mutlak.
        if (input.parasutManual && !kd.parasutTerbuka && kd.sudahTerbang) {
          kd.parasutTerbuka = true;
          kd.throttle = 0;
          kd.throttleEfektif = 0;
          kd.throttleManualAktif = false;
          pesanSementara(kd, 'Parasut terbuka — mesin mati', 2.5);
        }

        if (kd.parasutTerbuka) {
          // Mengalahkan SPACE dan throttle manual dalam fase udara apa pun.
          kd.throttle = 0;
          kd.throttleEfektif = 0;
          kd.throttleManualAktif = false;
        } else if (tekananSpaceUdara) {
          // Ditahan fisik atau ditekan berulang (tekanan terakhir <0,8 detik).
          kd.throttle = 1;
          kd.throttleManualAktif = false;
          kd.throttleEfektif = kd.bahanBakar > 0 ? 1 : 0;
        } else {
          // Berhenti menekan SPACE >0,8 detik = throttle SPACE diputus ke 0.
          // Hanya input manual W/S yang boleh menghidupkan throttle lagi.
          if (!kd.throttleManualAktif &&
              !(tekananNaikBaru > 0 || tekananTurunBaru > 0 || naikManual || turunManual)) {
            kd.throttle = 0;
          }
          sesuaikanThrottleManual();
          kd.throttleEfektif = kd.bahanBakar > 0 ? kd.throttle : 0;
        }

        // Miring: D/kanan mencondongkan ke +X (rotation.z turun), panah atas ke depan (+Z lokal).
        if (kd.parasutTerbuka) {
          var rhoAwal = kerapatan(alt);
          var fTegakParasut = Math.min(1, langkah * (0.35 + 0.85 * Math.min(1, rhoAwal * 2)));
          kd.miringX += (0 - kd.miringX) * fTegakParasut;
          kd.miringZ += (0 - kd.miringZ) * fTegakParasut;
        } else {
          kd.miringX += miringDepan * LAJU_MIRING * langkah;
          kd.miringZ -= miringSamping * LAJU_MIRING * langkah;
          var miringTotal = Math.hypot(kd.miringX, kd.miringZ);
          if (miringTotal > BATAS_MIRING) {
            kd.miringX *= BATAS_MIRING / miringTotal;
            kd.miringZ *= BATAS_MIRING / miringTotal;
          }
        }
        if (roket.rotation) { roket.rotation.x = kd.miringX; roket.rotation.z = kd.miringZ; }

        var atas = vektorAtas(roket, kd);
        var g = gravitasi(alt);
        var rho = kerapatan(alt);

        // Massa efektif menurun seiring bahan bakar terbakar.
        var faktorMassa = 0.55 + 0.45 * (kd.bahanBakar / 100);
        var akselerasiThrust = kd.throttleEfektif * THRUST_MAKS / faktorMassa;
        var ax = atas.x * akselerasiThrust;
        var ay = atas.y * akselerasiThrust - g;
        var az = atas.z * akselerasiThrust;
        // Langit-langit lembut: komponen thrust vertikal dipotong halus mendekati ALT_MAKS.
        if (alt > ALT_MAKS - 450 && atas.y > 0) {
          var faktorLangit = jepit((ALT_MAKS + 50 - alt) / 500, 0.08, 1);
          ay = atas.y * akselerasiThrust * faktorLangit - g;
        }

        // Drag atmosfer kuadratik.
        var laju = Math.hypot(kd.vx, kd.vy, kd.vz);
        ax -= DRAG_K * rho * laju * kd.vx;
        ay -= DRAG_K * rho * laju * kd.vy;
        az -= DRAG_K * rho * laju * kd.vz;

        // Drag parasut TIDAK diskala rho (di ketinggian rho~0 parasut lama
        // tidak bekerja sama sekali): kecepatan turun terminal dibatasi
        // bertahap 23 m/s di ketinggian -> 5 m/s di permukaan, dengan
        // pengereman kuat dari kecepatan jatuh berapa pun.
        if (kd.parasutTerbuka) {
          var vTerminalParasut = 5 + 18 * jepit(alt / 2200, 0, 1);
          ay += jepit(g + 1.6 * (-vTerminalParasut - kd.vy), -55, 55);
          // Horizontal diredam kuat + pemandu lembut kembali ke landasan
          // agar kapsul tidak hanyut keluar peta ke kehampaan.
          var tujuanX = kd.posisiAwal ? kd.posisiAwal.x : roket.position.x;
          var tujuanZ = kd.posisiAwal ? kd.posisiAwal.z : roket.position.z;
          var dxTujuan = tujuanX - roket.position.x;
          var dzTujuan = tujuanZ - roket.position.z;
          var jarakTujuan = Math.hypot(dxTujuan, dzTujuan);
          var lajuPandu = Math.min(12, jarakTujuan * 0.025);
          var vPanduX = jarakTujuan > 0.5 ? dxTujuan / jarakTujuan * lajuPandu : 0;
          var vPanduZ = jarakTujuan > 0.5 ? dzTujuan / jarakTujuan * lajuPandu : 0;
          ax += jepit(1.8 * (vPanduX - kd.vx), -50, 50);
          az += jepit(1.8 * (vPanduZ - kd.vz), -50, 50);
        }

        // Batas lembut tepi peta 800x800: dorongan balik halus bila roket
        // melewati ±380 m agar tidak hilang/mendarat di luar peta.
        if (Math.abs(roket.position.x) > 380) {
          ax -= jepit((Math.abs(roket.position.x) - 380) * 0.08, 0, 22) * Math.sign(roket.position.x);
        }
        if (Math.abs(roket.position.z) > 380) {
          az -= jepit((Math.abs(roket.position.z) - 380) * 0.08, 0, 22) * Math.sign(roket.position.z);
        }

        // Batas vertikal lembut + pengereman langit-langit agar tidak hilang ke atas.
        if (kd.vy > KECEPATAN_VERTIKAL_LEMBUT) ay -= (kd.vy - KECEPATAN_VERTIKAL_LEMBUT) * 1.5;
        if (kd.vy < -KECEPATAN_VERTIKAL_LEMBUT) ay += (-KECEPATAN_VERTIKAL_LEMBUT - kd.vy) * 1.5;
        if (alt > 1400 && kd.vy > 0) {
          var vyIzin = 150 * Math.pow(jepit((ALT_MAKS - alt) / 1200, 0, 1), 0.65);
          if (kd.vy > vyIzin) ay -= Math.min(80, (kd.vy - vyIzin) * 1.4);
        }

        kd.vx += ax * langkah;
        kd.vy += ay * langkah;
        kd.vz += az * langkah;

        // Batas horizontal lembut.
        var lajuHorizontal = Math.hypot(kd.vx, kd.vz);
        if (lajuHorizontal > KECEPATAN_HORIZONTAL_MAKS) {
          kd.vx *= KECEPATAN_HORIZONTAL_MAKS / lajuHorizontal;
          kd.vz *= KECEPATAN_HORIZONTAL_MAKS / lajuHorizontal;
        }

        roket.position.x += kd.vx * langkah;
        roket.position.y += kd.vy * langkah;
        roket.position.z += kd.vz * langkah;
        if (roket.position.y > dasar + ALT_MAKS + 20) {
          roket.position.y = dasar + ALT_MAKS + 20;
          if (kd.vy > 0) kd.vy = 0;
        }
        alt = Math.max(0, roket.position.y - dasar);
        if (alt > 0.5) kd.sudahTerbang = true;
        kd.ketinggianMaks = Math.max(kd.ketinggianMaks, alt);

        // Bahan bakar terbakar mengikuti throttle efektif.
        if (kd.throttleEfektif > 0 && kd.bahanBakar > 0) {
          var lajuBakar = kd.tahapTerpisah ? BAKAR_TAHAP_ATAS : BAKAR_TAHAP1;
          kd.bahanBakar = Math.max(0, kd.bahanBakar - kd.throttleEfektif * lajuBakar * langkah);
          if (kd.bahanBakar <= 0) {
            kd.throttleEfektif = 0;
            pesanSementara(kd, 'Bahan bakar habis!', 3);
          }
        }

        // Pemisahan tahap pada 45% bahan bakar selagi di udara.
        if (!kd.tahapTerpisah && kd.bahanBakar <= PISAH_PADA_BAHAN_BAKAR && kd.sudahTerbang) {
          pisahkanTahap(roket, kd, atas);
        }

        // Parasut otomatis saat turun cepat di atmosfer rendah.
        if (!kd.parasutTerbuka && kd.sudahTerbang && kd.vy < -PARASUT_OTOMATIS_VY && alt < PARASUT_OTOMATIS_ALT) {
          kd.parasutTerbuka = true;
          kd.throttle = 0;
          kd.throttleEfektif = 0;
          if (kd.vy < -25) kd.guncangan = Math.max(kd.guncangan, 0.6);
          pesanSementara(kd, 'Parasut terbuka', 2.5);
        }

        // Guncangan kamera: thrust besar dekat tanah.
        if (kd.throttleEfektif > 0 && alt < 60) {
          kd.guncangan = Math.max(kd.guncangan, kd.throttleEfektif * jepit(1 - alt / 60, 0, 1) * 0.9);
        }

        // Sentuhan tanah: lembut atau crash. Di landasan awal tidak pernah crash.
        var menyentuhTanah = kd.vy <= 0 && roket.position.y <= dasar + 0.03 &&
          (kd.sudahTerbang || (kd.posisiAwal && roket.position.y <= kd.posisiAwal.y && kd.waktuTerbang > 0.2));
        if (menyentuhTanah) {
          var kecepatanTotal = Math.hypot(kd.vx, kd.vy, kd.vz);
          var miring = Math.hypot(kd.miringX, kd.miringZ);
          if (Math.abs(kd.vy) <= 9 && kecepatanTotal <= 14 && miring < 0.55) {
            mendaratLembut(roket, kd, dasar);
          } else {
            mulaiCrash(roket, kd, dasar);
          }
        } else if (kd.parasutTerbuka) {
          kd.fase = 'parasut';
        } else if (alt >= BATAS_LUAR_ANGKASA) {
          kd.fase = 'luarAngkasa';
        } else if (kd.vy < -2 && kd.sudahTerbang) {
          kd.fase = 'turun';
        } else if (alt < 150) {
          kd.fase = 'meluncur';
        } else {
          kd.fase = 'atmosfer';
        }
      }

      // Booster yang sudah lepas terus jatuh walau roket sudah mendarat/crash.
      perbaruiBooster(kd, langkah, dasar);
      alt = Math.max(0, roket.position.y - dasar);
      perbaruiVisual(roket, kd, langkah, alt);

      catatInputSebelumnya();
      return buatStatus(roket, kd, dasar);
    }

    return { perbarui: perbarui };
  }

  global.buatKontrolRoket = buatKontrolRoket;
})(typeof window !== 'undefined' ? window : globalThis);
