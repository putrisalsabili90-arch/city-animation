// Perilaku capung danau (sistem/perilaku_capung.js)
//
// Sistem hidup capung di habitat danau Peta besar (pusat -240,190):
// 14 individu (8 jantan merah, 4 betina, 2 muda) dengan state machine
// hinggap / patroli / berburu / makan / kejar / tandem / oviposisi /
// kabur / tidur, titik hinggap nyata (ranting kering miring, batu, daun
// lebar) di tepi air, dan 10 serangga mangsa kecil dekat permukaan air.
//
// Kontrak model (karakter/hewan/capung.js):
//   buatCapung(THREE, {varian:'jantan'|'betina'|'muda', skala}) -> Group
//     origin pusat toraks, kepala +Z, abdomen -Z, sayap +-X.
//   terapkanPoseCapung(grup, pose)
//     pose = {waktu, kepakFase, amplitudoKepak 0..1, sayapHinggap 0..1,
//             jentik, lengkungAbdomen -1..1, gelombangAbdomen, napas,
//             kepalaYaw, kepalaPitch,
//             kakiMode:'hinggap'|'keranjang'|'mendarat'|'grooming'|'makan',
//             kakiFase}
//   kepakFase / kakiFase dikirim sebagai fase radian (siap masuk sin),
//   gelombangAbdomen amplitudo 0..1, jentik progres flick 0->1,
//   kepalaYaw/Pitch radian relatif badan (pitch positif menunduk),
//   lengkungAbdomen positif = abdomen melengkung ke bawah.
//
// Aman di Node: tidak mengakses document/window. THREE dan fungsi model
// diambil dari argumen/opsi injeksi (opsi.buatCapung, opsi.terapkanPose,
// opsi.tinggiPeta, opsi.mukaAir) atau global, sehingga bisa disimulasi
// dengan stub. Acak ber-seed (mulberry32) agar perilaku wajar & terulang.

(function (global) {
  'use strict';

  // ---------- util ----------
  function jepit(v, min, maks) { return v < min ? min : (v > maks ? maks : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function selisihSudut(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function jarak3(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  const PUSAT_DANAU = { x: -240, z: 190 };
  // Sudut pemancing (bangunan/danau_pemancingan.js, radius 51,8):
  // -48,-24,18,48,78,108,138,168,-160,-132 derajat. Titik hinggap di bawah
  // dipilih di celah antar pemancing (utara -90 bebas) dan radius 45-48,5,
  // jadi tidak menghalangi pemancing/jalan. [sudutDeg, radius, jenis, tinggiDiAtasAir]
  const DEFINISI_HINGGAP = [
    [-99.1, 50.6, 'ranting', 0.80], // utama: (-248,140) tepi barat dekat daratan kering spawn
    [-72, 46.5, 'ranting', 0.55],
    [-108, 46.0, 'daun', 0.50],
    [-60, 48.5, 'batu', 0.45],
    [-122, 47.5, 'ranting', 0.60],
    [-36, 45.5, 'ranting', 0.50],
    [-12, 47.0, 'daun', 0.45],
    [3, 48.5, 'batu', 0.40],
    [33, 45.0, 'ranting', 0.65],
    [63, 47.0, 'daun', 0.50],
    [93, 48.5, 'batu', 0.45],
    [123, 45.5, 'ranting', 0.55],
    [153, 47.0, 'daun', 0.50],
    [-174, 46.0, 'ranting', 0.60],
    [-146, 48.5, 'batu', 0.40],
    [178, 47.0, 'daun', 0.48]
  ];

  function buatSistemCapung(THREE, grupInduk, opsi) {
    opsi = opsi || {};
    if (!THREE || typeof THREE.Group !== 'function') {
      throw new Error('buatSistemCapung: THREE tidak tersedia');
    }
    const buatCapung = opsi.buatCapung ||
      (typeof global.buatCapung === 'function' ? global.buatCapung : null);
    const terapkanPose = opsi.terapkanPose || opsi.terapkanPoseCapung ||
      (typeof global.terapkanPoseCapung === 'function' ? global.terapkanPoseCapung : null);
    if (!buatCapung || !terapkanPose) {
      throw new Error('buatSistemCapung: model capung (buatCapung/terapkanPoseCapung) belum dimuat');
    }
    const tinggiPeta = opsi.tinggiPeta ||
      (typeof global.tinggiPeta === 'function' ? global.tinggiPeta : null);
    const mukaAir = (typeof opsi.mukaAir === 'number' && Number.isFinite(opsi.mukaAir))
      ? opsi.mukaAir
      : (typeof global.MUKA_AIR === 'number' ? global.MUKA_AIR : -1.2);
    const pusat = opsi.pusatDanau || PUSAT_DANAU;
    const seed = (typeof opsi.seed === 'number' ? opsi.seed : 20270101) >>> 0;
    const acak = mulberry32(seed);

    const grup = new THREE.Group();
    grup.name = 'sistem-capung-danau';
    if (grupInduk && typeof grupInduk.add === 'function') grupInduk.add(grup);

    function tinggiTanah(x, z) {
      if (!tinggiPeta) return null;
      const h = tinggiPeta(x, z);
      return (typeof h === 'number' && Number.isFinite(h)) ? h : null;
    }
    // Lantai aman terbang: di atas muka air, dan tidak menembus tanah.
    function lantaiAman(x, z) {
      let lantai = mukaAir + 0.12;
      const h = tinggiTanah(x, z);
      if (h !== null) lantai = Math.max(lantai, h + 0.15);
      return lantai;
    }

    // ---------- bahan & geometri bersama (tanpa shadow) ----------
    const sisiGanda = (typeof THREE.DoubleSide === 'number') ? THREE.DoubleSide : 2;
    function bahanStandard(warna, kasar, extra) {
      const p = { color: warna, roughness: kasar, metalness: 0 };
      if (extra) for (const k in extra) p[k] = extra[k];
      return new THREE.MeshStandardMaterial(p);
    }
    const bahanRanting = bahanStandard(0x8a7355, 0.95);       // kayu kering pucat
    const bahanRantingGelap = bahanStandard(0x6b5638, 0.95);
    const bahanBatu = bahanStandard(0x8d9299, 0.9, { flatShading: true });
    const bahanDaun = bahanStandard(0x3e7d32, 0.75, { side: sisiGanda });
    const bahanTangkai = bahanStandard(0x4a6b2f, 0.85);
    const geoRanting = new THREE.CylinderGeometry(0.35, 1, 1, 7); // diskala per ranting
    const geoBatu = new THREE.SphereGeometry(1, 7, 5);
    const geoDaun = new THREE.CircleGeometry(0.42, 18);
    const geoBadanLalat = new THREE.SphereGeometry(1, 8, 6);
    const geoSayapLalat = new THREE.CircleGeometry(1, 12);
    const bahanLalat = bahanStandard(0x2b2118, 0.6);
    const bahanSayapLalat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.4, side: sisiGanda, depthWrite: false
    });
    const geoRiak = new THREE.RingGeometry(0.78, 1, 28);

    function tanpaBayangan(obj) {
      if (obj && typeof obj.traverse === 'function') {
        obj.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
      } else if (obj) { obj.castShadow = false; obj.receiveShadow = false; }
    }
    function mesh(geo, bahan, induk) {
      const m = new THREE.Mesh(geo, bahan);
      m.castShadow = false; m.receiveShadow = false;
      if (induk) induk.add(m);
      return m;
    }

    // ---------- titik hinggap nyata ----------
    const titikHinggap = [];
    DEFINISI_HINGGAP.forEach((def, i) => {
      const sudut = def[0] * Math.PI / 180;
      const radius = def[1], jenis = def[2], tinggiAir = def[3];
      const x = pusat.x + Math.cos(sudut) * radius;
      const z = pusat.z + Math.sin(sudut) * radius;
      const hTanah = tinggiTanah(x, z);
      // Di tepi darat terrain bisa di atas muka air: titik hinggap harus
      // tetap di atas tanah; di atas air cukup tinggiDiAtasAir dari muka air.
      let y = mukaAir + tinggiAir;
      if (hTanah !== null) y = Math.max(y, hTanah + 0.32);
      const utama = i === 0;
      // Arah hadap saat hinggap: umumnya ke tengah danau (mengawasi air),
      // titik utama miring tenggara agar profil capung terbaca dari spawn utara.
      const hadap = utama
        ? Math.atan2(0.85, 0.53)
        : Math.atan2(pusat.x - x, pusat.z - z) + (acak() - 0.5) * 0.7;
      const titik = {
        id: i, x, y, z, sudut, radius, jenis, hadap, utama,
        ditempati: null
      };
      titikHinggap.push(titik);

      const dasarY = Math.max(
        Math.min(hTanah !== null ? hTanah - 0.05 : mukaAir - 0.4, y - 0.45),
        mukaAir - 0.5
      );
      if (jenis === 'ranting') {
        // Ranting kering miring mencuat dari air/tepi, ujungnya titik hinggap
        // (seperti foto referensi capung merah di ujung ranting diagonal).
        const miring = utama ? 0.62 : 0.5 + acak() * 0.35; // radian dari vertikal
        const arahMiring = Math.atan2(pusat.x - x, pusat.z - z) + (acak() - 0.5) * 0.9;
        const panjang = Math.max(0.7, (y - dasarY) / Math.cos(miring));
        const tebal = utama ? 0.045 : 0.03 + acak() * 0.012;
        const ranting = mesh(geoRanting, utama ? bahanRanting : bahanRantingGelap, grup);
        ranting.scale.set(tebal, panjang, tebal);
        ranting.rotation.order = 'YXZ';
        ranting.rotation.y = arahMiring;
        ranting.rotation.x = miring;
        // Ujung atas tepat di titik hinggap: pusat = ujung - arah*panjang/2.
        const ux = Math.sin(arahMiring) * Math.sin(miring);
        const uy = Math.cos(miring);
        const uz = Math.cos(arahMiring) * Math.sin(miring);
        ranting.position.set(x - ux * panjang / 2, y - uy * panjang / 2, z - uz * panjang / 2);
        ranting.name = utama ? 'ranting-hinggap-utama-capung' : 'ranting-hinggap-capung';
        // Cabang kecil dekat ujung agar siluetnya alami.
        const cabang = mesh(geoRanting, bahanRantingGelap, grup);
        const panjangCabang = panjang * 0.34;
        cabang.scale.set(tebal * 0.55, panjangCabang, tebal * 0.55);
        cabang.rotation.order = 'YXZ';
        cabang.rotation.y = arahMiring + 0.9 + acak() * 0.6;
        cabang.rotation.x = miring + 0.55;
        const pangkalCabang = {
          x: x - ux * panjang * 0.22, y: y - uy * panjang * 0.22, z: z - uz * panjang * 0.22
        };
        const cx = Math.sin(cabang.rotation.y) * Math.sin(cabang.rotation.x);
        const cy = Math.cos(cabang.rotation.x);
        const cz = Math.cos(cabang.rotation.y) * Math.sin(cabang.rotation.x);
        cabang.position.set(
          pangkalCabang.x + cx * panjangCabang / 2,
          pangkalCabang.y + cy * panjangCabang / 2,
          pangkalCabang.z + cz * panjangCabang / 2
        );
      } else if (jenis === 'batu') {
        const batu = mesh(geoBatu, bahanBatu, grup);
        const sx = 0.5 + acak() * 0.25, sy = 0.3 + acak() * 0.12, sz = 0.42 + acak() * 0.2;
        batu.scale.set(sx, sy, sz);
        batu.position.set(x, y - sy * 0.82, z); // puncak batu = titik hinggap
        batu.rotation.y = acak() * Math.PI * 2;
        batu.name = 'batu-hinggap-capung';
        const batuKecil = mesh(geoBatu, bahanBatu, grup);
        batuKecil.scale.set(sx * 0.45, sy * 0.5, sz * 0.45);
        batuKecil.position.set(x + sx * 0.8, y - sy * 0.95, z + sz * 0.4);
        batuKecil.rotation.y = acak() * Math.PI * 2;
      } else { // daun lebar
        const tangkai = mesh(geoRanting, bahanTangkai, grup);
        const panjangTangkai = Math.max(0.5, y - dasarY);
        tangkai.scale.set(0.022, panjangTangkai, 0.022);
        tangkai.rotation.order = 'YXZ';
        tangkai.rotation.y = acak() * Math.PI * 2;
        tangkai.rotation.x = 0.16 + acak() * 0.14;
        tangkai.position.set(x, y - panjangTangkai / 2, z);
        const daun = mesh(geoDaun, bahanDaun, grup);
        daun.scale.set(1, 1.5, 1);
        daun.rotation.order = 'YXZ';
        daun.rotation.y = acak() * Math.PI * 2;
        daun.rotation.x = -Math.PI / 2 + 0.32 + acak() * 0.2; // nyaris datar, miring sedikit
        daun.position.set(x, y - 0.035, z);
        daun.name = 'daun-hinggap-capung';
      }
    });
    const titikUtama = titikHinggap[0];
    const titikHinggapUtama = { x: titikUtama.x, y: titikUtama.y, z: titikUtama.z };

    // ---------- serangga mangsa ----------
    const mangsa = [];
    function posisiMangsaBaru(rng) {
      const sudut = rng() * Math.PI * 2;
      const radius = 12 + rng() * 32;
      return {
        x: pusat.x + Math.cos(sudut) * radius,
        y: mukaAir + 0.45 + rng() * 1.5,
        z: pusat.z + Math.sin(sudut) * radius
      };
    }
    for (let i = 0; i < 10; i++) {
      const rng = mulberry32(seed + 5000 + i * 131);
      const g = new THREE.Group();
      g.name = 'serangga-mangsa-' + i;
      const badan = mesh(geoBadanLalat, bahanLalat, g);
      badan.scale.set(0.02, 0.018, 0.038);
      const sayapKiri = mesh(geoSayapLalat, bahanSayapLalat, g);
      sayapKiri.scale.set(0.055, 0.028, 1);
      sayapKiri.position.set(-0.045, 0.016, -0.004);
      sayapKiri.rotation.x = -Math.PI / 2 + 0.5;
      const sayapKanan = mesh(geoSayapLalat, bahanSayapLalat, g);
      sayapKanan.scale.set(0.055, 0.028, 1);
      sayapKanan.position.set(0.045, 0.016, -0.004);
      sayapKanan.rotation.x = -Math.PI / 2 - 0.5;
      const pos = posisiMangsaBaru(rng);
      g.position.set(pos.x, pos.y, pos.z);
      grup.add(g);
      mangsa.push({
        id: i, grup: g, sayapKiri, sayapKanan, rng,
        pos: { x: pos.x, y: pos.y, z: pos.z },
        vel: { x: 0, y: 0, z: 0 },
        tujuan: posisiMangsaBaru(rng),
        gantiTujuanT: rng() * 2,
        hidup: true, respawnT: 0,
        fase: rng() * Math.PI * 2
      });
    }

    // ---------- riak oviposisi (pool kecil) ----------
    const riakPool = [];
    for (let i = 0; i < 12; i++) {
      const bahan = new THREE.MeshBasicMaterial({
        color: 0xdff4ff, transparent: true, opacity: 0, depthWrite: false, side: sisiGanda
      });
      const m = mesh(geoRiak, bahan, grup);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      riakPool.push({ mesh: m, umur: 0, aktif: false });
    }
    function munculkanRiak(x, z) {
      const r = riakPool.find((e) => !e.aktif) || riakPool[0];
      r.aktif = true; r.umur = 0;
      r.mesh.visible = true;
      r.mesh.position.set(x, mukaAir + 0.02, z);
      r.mesh.scale.set(0.08, 0.08, 0.08);
      r.mesh.material.opacity = 0.55;
    }

    // ---------- individu capung ----------
    const daftar = [];
    const hitunganTransisi = {};
    let tertangkap = 0;
    let waktuGlobal = 0;
    let frameKe = 0;
    let waktuHariKini = 'siang';
    let timerTandem = 16 + acak() * 14; // pasangan pertama muncul < 30 dtk siang
    let timerCekTeritori = 0;
    let timerCekBerburu = 0;
    let pemainLalu = null;
    let kecepatanPemain = { x: 0, y: 0, z: 0 };

    const VARIAN = []
      .concat(Array(8).fill('jantan'))
      .concat(Array(4).fill('betina'))
      .concat(Array(2).fill('muda'));
    // Rumah/teritori: jantan tersebar mengelilingi danau, jantan-0 di titik utama.
    const INDEKS_RUMAH = [0, 5, 8, 10, 12, 13, 3, 7, 1, 6, 11, 14, 2, 9];

    function catatTransisi(ind, dari, ke) {
      const kunci = dari + '->' + ke;
      hitunganTransisi[kunci] = (hitunganTransisi[kunci] || 0) + 1;
      ind.riwayatState.push(ke);
      if (ind.riwayatState.length > 40) ind.riwayatState.shift();
    }
    function setState(ind, baru) {
      if (ind.state === baru) { ind.stateT = 0; return; }
      catatTransisi(ind, ind.state, baru);
      ind.state = baru;
      ind.status = baru;
      ind.stateT = 0;
      if (ind.grup.userData) {
        ind.grup.userData.perilakuCapung = ind.grup.userData.perilakuCapung || {};
        ind.grup.userData.perilakuCapung.state = baru;
      }
    }
    // Origin model = pusat toraks; ujung tarsus pose hinggap berada
    // 0,114*skala di bawah origin, jadi badan ditaruh setinggi itu di atas
    // permukaan titik hinggap agar tarsus menyentuh ranting/batu/daun.
    const TINGGI_BADAN_HINGGAP = 0.114;
    function posisiHinggap(ind, titik) {
      return { x: titik.x, y: titik.y + TINGGI_BADAN_HINGGAP * (ind.skala || 1), z: titik.z };
    }
    function lepasHinggap(ind) {
      if (ind.hinggap && ind.hinggap.ditempati === ind) ind.hinggap.ditempati = null;
      ind.hinggap = null;
    }
    function klaimHinggap(ind, titik) {
      lepasHinggap(ind);
      ind.hinggap = titik;
      if (titik) titik.ditempati = ind;
    }
    function titikHinggapBebas(ind, utamakanRumah) {
      if (utamakanRumah && ind.rumah && (!ind.rumah.ditempati || ind.rumah.ditempati === ind)) {
        return ind.rumah;
      }
      let terbaik = null, jarakTerbaik = Infinity;
      for (const t of titikHinggap) {
        if (t.ditempati && t.ditempati !== ind) continue;
        const d = jarak3(ind.pos, t) + (t === ind.rumah ? -4 : 0);
        if (d < jarakTerbaik) { jarakTerbaik = d; terbaik = t; }
      }
      return terbaik || ind.rumah;
    }
    function durasiHinggap(ind) {
      const r = ind.rng;
      if (waktuHariKini === 'sore') return 11 + r() * 14;  // berjemur lama
      if (waktuHariKini === 'pagi') return 6 + r() * 9;
      return 5 + r() * 8;                                  // siang aktif
    }
    function mulaiTerbang(ind, stateBaru, durasi) {
      lepasHinggap(ind);
      ind.faseTerbang = 'bebas';
      ind.stateSetelahMendarat = null;
      // Lepas landas: dorongan ke depan-atas dari posisi hinggap.
      ind.vel.x += Math.sin(ind.yaw) * 1.3;
      ind.vel.z += Math.cos(ind.yaw) * 1.3;
      ind.vel.y = Math.max(ind.vel.y, 1.35);
      setState(ind, stateBaru);
      ind.durasiState = durasi;
    }
    function mulaiMendarat(ind, stateSetelah, utamakanRumah) {
      const titik = titikHinggapBebas(ind, utamakanRumah);
      if (!titik) { setState(ind, 'patroli'); ind.durasiState = 6; return; }
      klaimHinggap(ind, titik); // reservasi agar tidak direbut individu lain
      ind.faseTerbang = 'mendarat';
      ind.stateSetelahMendarat = stateSetelah;
      ind.mendaratT = 0;
      if (ind.state === 'hinggap' || ind.state === 'makan' || ind.state === 'tidur') {
        setState(ind, 'patroli'); // terbang dulu menuju titik (bila pindah titik)
        ind.durasiState = 30;
      }
    }
    function selesaiMendarat(ind) {
      const titik = ind.hinggap;
      if (titik) {
        const ph = posisiHinggap(ind, titik);
        ind.pos.x = ph.x; ind.pos.y = ph.y; ind.pos.z = ph.z;
        ind.yaw = titik.hadap;
      }
      ind.vel.x = 0; ind.vel.y = 0; ind.vel.z = 0;
      ind.faseTerbang = 'hinggap';
      const setelah = ind.stateSetelahMendarat || 'hinggap';
      ind.stateSetelahMendarat = null;
      setState(ind, setelah);
      if (setelah === 'makan') ind.durasiState = 4 + ind.rng() * 4;
      else if (setelah === 'tidur') ind.durasiState = Infinity;
      else ind.durasiState = durasiHinggap(ind);
      ind.groomingT = 0;
    }
    function titikPatroliBaru(ind) {
      const r = ind.rng;
      // Jantan patroli di sektor teritorinya; betina/muda lebih bebas.
      let sudut;
      if (ind.varian === 'jantan' && ind.rumah) {
        sudut = ind.rumah.sudut + (r() - 0.5) * 1.9;
      } else {
        sudut = Math.atan2(ind.pos.z - pusat.z, ind.pos.x - pusat.x) + (r() - 0.5) * 2.4;
      }
      const radius = 20 + r() * 28; // 20..48 di atas air
      return {
        x: pusat.x + Math.cos(sudut) * radius,
        y: mukaAir + 0.5 + r() * 3.5,
        z: pusat.z + Math.sin(sudut) * radius
      };
    }
    function mulaiPatroli(ind, durasi) {
      if (ind.faseTerbang === 'hinggap') {
        mulaiTerbang(ind, 'patroli', durasi || (8 + ind.rng() * 14));
      } else {
        lepasHinggap(ind);
        ind.faseTerbang = 'bebas';
        ind.stateSetelahMendarat = null;
        setState(ind, 'patroli');
        ind.durasiState = durasi || (8 + ind.rng() * 14);
      }
      ind.modePatroli = 'jelajah';
      ind.modeT = 0;
      ind.tujuan = titikPatroliBaru(ind);
    }
    function mulaiBerburu(ind, target) {
      if (!target || !target.hidup) return false;
      if (ind.faseTerbang === 'hinggap') mulaiTerbang(ind, 'berburu', 7);
      else {
        lepasHinggap(ind);
        ind.faseTerbang = 'bebas';
        ind.stateSetelahMendarat = null;
        setState(ind, 'berburu');
        ind.durasiState = 7;
      }
      ind.targetMangsa = target;
      return true;
    }
    function mulaiOviposisi(ind) {
      if (ind.faseTerbang === 'hinggap') mulaiTerbang(ind, 'oviposisi', 10 + ind.rng() * 8);
      else {
        lepasHinggap(ind);
        ind.faseTerbang = 'bebas';
        ind.stateSetelahMendarat = null;
        setState(ind, 'oviposisi');
        ind.durasiState = 10 + ind.rng() * 8;
      }
      const sudut = ind.rng() * Math.PI * 2;
      const radius = 16 + ind.rng() * 24;
      ind.tujuan = {
        x: pusat.x + Math.cos(sudut) * radius,
        y: mukaAir + 0.36,
        z: pusat.z + Math.sin(sudut) * radius
      };
      ind.celupFase = ind.rng() * Math.PI * 2;
      ind.celupLalu = 0;
      ind.oviposisiT = 35 + ind.rng() * 45;
    }
    function mulaiKabur(ind, dariPos, alasan) {
      if (ind.state === 'kabur' && ind.stateT < 0.4) return;
      // Putus pasangan tandem / pengejaran yang melibatkan individu ini.
      if (ind.pasangan) {
        const p = ind.pasangan;
        ind.pasangan = null; p.pasangan = null;
        if (p.state === 'tandem') mulaiPatroli(p, 6 + p.rng() * 6);
      }
      lepasHinggap(ind);
      ind.faseTerbang = 'bebas';
      ind.stateSetelahMendarat = null;
      ind.targetMangsa = null;
      ind.targetKejar = null;
      const dx = ind.pos.x - dariPos.x, dz = ind.pos.z - dariPos.z;
      const d = Math.max(0.001, Math.hypot(dx, dz));
      // Kabur menjauh + naik, tetap di habitat: arah dicampur ke tengah danau
      // bila sudah dekat tepi habitat.
      let ax = dx / d, az = dz / d;
      const rHab = Math.hypot(ind.pos.x - pusat.x, ind.pos.z - pusat.z);
      if (rHab > 44) {
        ax = ax * 0.35 + (pusat.x - ind.pos.x) / Math.max(1, rHab) * 0.85;
        az = az * 0.35 + (pusat.z - ind.pos.z) / Math.max(1, rHab) * 0.85;
        const n = Math.max(0.001, Math.hypot(ax, az)); ax /= n; az /= n;
      }
      const jauh = 7 + ind.rng() * 5;
      ind.tujuan = {
        x: ind.pos.x + ax * jauh,
        y: Math.max(ind.pos.y + 1.2, mukaAir + 1.6 + ind.rng() * 1.6),
        z: ind.pos.z + az * jauh
      };
      // Ledakan kecepatan awal menjauh.
      ind.vel.x = ax * 3.2; ind.vel.z = az * 3.2;
      ind.vel.y = Math.max(ind.vel.y, 2.0);
      ind.alasanKabur = alasan || 'pemain';
      ind.sumberKabur = { x: dariPos.x, y: dariPos.y, z: dariPos.z };
      setState(ind, 'kabur');
      ind.durasiState = 2.6 + ind.rng() * 1.8;
    }
    function mulaiKejar(ind, penyusup) {
      if (ind.faseTerbang === 'hinggap') mulaiTerbang(ind, 'kejar', 3.6);
      else {
        lepasHinggap(ind);
        ind.faseTerbang = 'bebas';
        ind.stateSetelahMendarat = null;
        setState(ind, 'kejar');
        ind.durasiState = 3.6;
      }
      ind.targetKejar = penyusup;
      ind.kejarCooldownT = 14 + ind.rng() * 10;
    }
    function mulaiTandem(jantan, betina) {
      for (const ind of [jantan, betina]) {
        lepasHinggap(ind);
        ind.faseTerbang = 'bebas';
        ind.stateSetelahMendarat = null;
        ind.targetMangsa = null;
        setState(ind, 'tandem');
        ind.durasiState = 11 + ind.rng() * 7;
      }
      jantan.pasangan = betina;
      betina.pasangan = jantan;
      jantan.tujuan = titikPatroliBaru(jantan);
      jantan.tujuan.y = mukaAir + 1 + jantan.rng() * 2;
      jantan.modePatroli = 'jelajah';
      jantan.modeT = 0;
    }

    VARIAN.forEach((varian, i) => {
      const rng = mulberry32(seed + 1000 + i * 7919);
      const skala = varian === 'jantan' ? 1 : (varian === 'betina' ? 0.95 : 0.82);
      const grupCapung = buatCapung(THREE, { varian, skala });
      grupCapung.name = 'capung-' + varian + '-' + i;
      if (grupCapung.rotation) grupCapung.rotation.order = 'YXZ';
      tanpaBayangan(grupCapung);
      grup.add(grupCapung);
      const rumah = titikHinggap[INDEKS_RUMAH[i]];
      const ind = {
        id: i, varian, skala, grup: grupCapung, rng,
        state: 'hinggap', status: 'hinggap', stateT: 0, durasiState: 8,
        faseTerbang: 'hinggap', stateSetelahMendarat: null, mendaratT: 0,
        pos: { x: rumah.x, y: rumah.y + 0.114 * skala, z: rumah.z },
        vel: { x: 0, y: 0, z: 0 },
        yaw: rumah.hadap, pitch: 0, roll: 0, yawLalu: rumah.hadap,
        rumah, hinggap: null, tujuan: null,
        modePatroli: 'jelajah', modeT: 0, titikHover: null,
        targetMangsa: null, targetKejar: null, pasangan: null,
        bawaMangsa: false, alasanKabur: null, sumberKabur: null,
        laparT: 14 + rng() * 34,
        oviposisiT: varian === 'betina' ? 18 + (i - 8) * 22 + rng() * 18 : 60,
        kejarCooldownT: rng() * 6,
        jentikT: 2 + rng() * 6, jentikAktifT: 0, groomingT: 0,
        celupFase: 0, celupLalu: 0,
        fasePribadi: rng() * Math.PI * 2,
        kepakFase: rng() * Math.PI * 2, kakiFase: 0, gelombangFase: rng() * Math.PI * 2,
        amplitudo: 0, sayapHinggap: 1, lengkung: 0.05,
        kepalaYaw: 0, kepalaPitch: 0,
        riwayatState: ['hinggap'],
        pose: {
          waktu: 0, kepakFase: 0, amplitudoKepak: 0, sayapHinggap: 1,
          jentik: 0, lengkungAbdomen: 0, gelombangAbdomen: 0, napas: 0,
          kepalaYaw: 0, kepalaPitch: 0, kakiMode: 'hinggap', kakiFase: 0
        }
      };
      if (grupCapung.userData) {
        grupCapung.userData.perilakuCapung = { id: i, varian, state: ind.state };
      }
      daftar.push(ind);
    });

    // Keadaan awal: kebanyakan hinggap, beberapa patroli, satu betina
    // oviposisi — danau langsung terasa hidup saat spawn. Jantan-0 lama di
    // titik utama agar terbaca dari titik spawn Capung.
    daftar.forEach((ind, i) => {
      if (i === 0) {
        klaimHinggap(ind, titikUtama);
        ind.durasiState = 26;
      } else if (i === 5 || i === 6 || i === 10 || i === 13) {
        const sudut = ind.rng() * Math.PI * 2;
        const radius = 24 + ind.rng() * 20;
        ind.pos.x = pusat.x + Math.cos(sudut) * radius;
        ind.pos.z = pusat.z + Math.sin(sudut) * radius;
        ind.pos.y = mukaAir + 0.8 + ind.rng() * 2.2;
        ind.yaw = Math.atan2(-Math.sin(sudut), Math.cos(sudut));
        ind.vel.x = Math.sin(ind.yaw) * 3;
        ind.vel.z = Math.cos(ind.yaw) * 3;
        ind.faseTerbang = 'bebas';
        setState(ind, 'patroli');
        ind.durasiState = 9 + ind.rng() * 12;
        ind.tujuan = titikPatroliBaru(ind);
        if (i === 5) ind.laparT = 6; // berburu pertama tidak lama
      } else if (i === 8) {
        ind.pos.x = pusat.x + 14; ind.pos.z = pusat.z - 18;
        ind.pos.y = mukaAir + 0.36;
        ind.faseTerbang = 'bebas';
        setState(ind, 'oviposisi');
        ind.durasiState = 12;
        ind.tujuan = { x: ind.pos.x, y: mukaAir + 0.36, z: ind.pos.z };
        ind.oviposisiT = 45;
      } else {
        klaimHinggap(ind, ind.rumah);
        ind.durasiState = durasiHinggap(ind) + ind.rng() * 6;
      }
      ind.grup.position.set(ind.pos.x, ind.pos.y, ind.pos.z);
      ind.grup.rotation.y = ind.yaw;
    });

    // ---------- gerak terbang ----------
    // Steering kecepatan terbatas + percepatan terbatas menuju titik tujuan.
    function terbangKe(ind, tujuan, kecepatanMaks, percepatan, dt) {
      const dx = tujuan.x - ind.pos.x;
      const dy = tujuan.y - ind.pos.y;
      const dz = tujuan.z - ind.pos.z;
      const jarak = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let vx = 0, vy = 0, vz = 0;
      if (jarak > 0.0001) {
        // Melambat saat mendekat (hover/mendarat halus), penuh saat jauh.
        const kec = Math.min(kecepatanMaks, Math.max(0.35, jarak * 1.6));
        vx = dx / jarak * kec; vy = dy / jarak * kec; vz = dz / jarak * kec;
      }
      const dvx = vx - ind.vel.x, dvy = vy - ind.vel.y, dvz = vz - ind.vel.z;
      const dv = Math.sqrt(dvx * dvx + dvy * dvy + dvz * dvz);
      const dvMaks = percepatan * dt;
      if (dv > dvMaks && dv > 0.0001) {
        ind.vel.x += dvx / dv * dvMaks;
        ind.vel.y += dvy / dv * dvMaks;
        ind.vel.z += dvz / dv * dvMaks;
      } else {
        ind.vel.x += dvx; ind.vel.y += dvy; ind.vel.z += dvz;
      }
      return jarak;
    }
    function integrasiTerbang(ind, dt, konteks) {
      // Hindari pemain: dorongan menjauh bila terlalu dekat (kabur ditangani
      // terpisah untuk yang hinggap / pendekatan cepat).
      const pp = konteks.pemainPos;
      if (pp && ind.state !== 'kabur') {
        const dx = ind.pos.x - pp.x, dy = ind.pos.y - (pp.y + 1), dz = ind.pos.z - pp.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 3 && d > 0.001) {
          const kuat = (3 - d) * 6 * dt;
          ind.vel.x += dx / d * kuat;
          ind.vel.y += Math.abs(dy / d) * kuat * 0.7 + kuat * 0.4;
          ind.vel.z += dz / d * kuat;
        }
      }
      ind.pos.x += ind.vel.x * dt;
      ind.pos.y += ind.vel.y * dt;
      ind.pos.z += ind.vel.z * dt;
      // Tetap di habitat radius < 60 dari pusat danau.
      const dxp = ind.pos.x - pusat.x, dzp = ind.pos.z - pusat.z;
      const rHab = Math.hypot(dxp, dzp);
      if (rHab > 57) {
        const s = 57 / rHab;
        ind.pos.x = pusat.x + dxp * s;
        ind.pos.z = pusat.z + dzp * s;
        const nx = dxp / rHab, nz = dzp / rHab;
        const vRadial = ind.vel.x * nx + ind.vel.z * nz;
        if (vRadial > 0) { ind.vel.x -= nx * vRadial; ind.vel.z -= nz * vRadial; }
      }
      // Lantai aman: tidak menembus air/tanah.
      const lantai = lantaiAman(ind.pos.x, ind.pos.z);
      if (ind.pos.y < lantai) {
        ind.pos.y = lantai;
        if (ind.vel.y < 0) ind.vel.y = 0;
      }
      if (ind.pos.y > mukaAir + 7) ind.pos.y = mukaAir + 7;
    }
    function perbaruiOrientasi(ind, dt, yawTargetPaksa) {
      const kecHoriz = Math.hypot(ind.vel.x, ind.vel.z);
      let yawTarget = ind.yaw;
      if (typeof yawTargetPaksa === 'number') yawTarget = yawTargetPaksa;
      else if (ind.faseTerbang === 'hinggap' && ind.hinggap) yawTarget = ind.hinggap.hadap;
      else if (ind.modePatroli === 'mundur' && ind.state === 'patroli') yawTarget = ind.yaw; // mundur: hadap tetap
      else if (kecHoriz > 0.45) yawTarget = Math.atan2(ind.vel.x, ind.vel.z);
      const lajuYaw = ind.faseTerbang === 'hinggap' ? 2.2 : 6.5;
      const yawBaru = ind.yaw + selisihSudut(yawTarget, ind.yaw) * Math.min(1, dt * lajuYaw);
      const lajuBelok = dt > 0 ? selisihSudut(yawBaru, ind.yaw) / dt : 0;
      ind.yaw = yawBaru;
      // Banking mengikuti belokan; pitch dari naik/turun + akselerasi/rem.
      const kec = Math.sqrt(ind.vel.x ** 2 + ind.vel.y ** 2 + ind.vel.z ** 2);
      const rollTarget = ind.faseTerbang === 'hinggap'
        ? 0 : jepit(lajuBelok * Math.max(1, kec) * 0.16, -0.95, 0.95);
      ind.roll = lerp(ind.roll, rollTarget, Math.min(1, dt * 5));
      let pitchTarget;
      if (ind.faseTerbang === 'hinggap') {
        pitchTarget = ind.state === 'makan' ? 0.16 : -0.07; // kepala sedikit terangkat
      } else if (ind.state === 'oviposisi') {
        pitchTarget = -0.52; // kepala naik, ujung abdomen turun menyentuh air
      } else if (ind.modePatroli === 'hover' && ind.state === 'patroli') {
        pitchTarget = -0.24;
      } else {
        const akselMaju = (kec - (ind.kecLalu || kec)) / Math.max(dt, 0.001);
        pitchTarget = jepit(-ind.vel.y * 0.11 + akselMaju * 0.012, -0.5, 0.45);
      }
      ind.kecLalu = kec;
      ind.pitch = lerp(ind.pitch, pitchTarget, Math.min(1, dt * 4.5));
      ind.grup.position.set(ind.pos.x, ind.pos.y, ind.pos.z);
      ind.grup.rotation.y = ind.yaw;
      ind.grup.rotation.x = ind.pitch;
      ind.grup.rotation.z = ind.roll;
    }

    // ---------- keputusan akhir state ----------
    function mangsaTerdekat(ind, jarakMaks) {
      let terbaik = null, dTerbaik = jarakMaks;
      for (const m of mangsa) {
        if (!m.hidup) continue;
        const d = jarak3(ind.pos, m.pos);
        if (d < dTerbaik) { dTerbaik = d; terbaik = m; }
      }
      return terbaik;
    }
    function keputusanSetelahHinggap(ind) {
      const r = ind.rng;
      if (waktuHariKini === 'malam') { setState(ind, 'tidur'); ind.durasiState = Infinity; return; }
      if (ind.varian === 'betina' && ind.oviposisiT <= 0 && waktuHariKini !== 'sore') {
        mulaiOviposisi(ind); return;
      }
      if (ind.laparT <= 0) {
        const m = mangsaTerdekat(ind, 30);
        if (m && mulaiBerburu(ind, m)) return;
      }
      const roll = r();
      if (waktuHariKini === 'sore' && roll < 0.5) {
        ind.durasiState = durasiHinggap(ind); ind.stateT = 0; // lanjut berjemur
        return;
      }
      if (roll < 0.72) { mulaiPatroli(ind); return; }
      const m = mangsaTerdekat(ind, 9);
      if (m && roll < 0.88 && mulaiBerburu(ind, m)) return;
      ind.durasiState = durasiHinggap(ind) * 0.6; ind.stateT = 0;
    }
    function keputusanSetelahPatroli(ind) {
      const r = ind.rng;
      if (waktuHariKini === 'malam') { mulaiMendarat(ind, 'tidur', true); return; }
      if (ind.varian === 'betina' && ind.oviposisiT <= 0 && r() < 0.8) {
        mulaiOviposisi(ind); return;
      }
      if (ind.laparT <= 0) {
        const m = mangsaTerdekat(ind, 30);
        if (m && mulaiBerburu(ind, m)) return;
      }
      if (r() < 0.65) { mulaiMendarat(ind, 'hinggap', r() < 0.65); return; }
      ind.durasiState = 7 + r() * 12; ind.stateT = 0;
      ind.tujuan = titikPatroliBaru(ind);
    }

    // ---------- update per individu ----------
    function perbaruiIndividu(ind, dt, konteks) {
      ind.stateT += dt;
      ind.laparT -= dt;
      if (ind.varian === 'betina') ind.oviposisiT -= dt;
      ind.kejarCooldownT -= dt;
      const pp = konteks.pemainPos;

      // Kabur dari pemain: terlalu dekat, atau bergerak cepat mendekat.
      if (pp && ind.state !== 'kabur' && ind.state !== 'tidur') {
        const dPemain = jarak3(ind.pos, { x: pp.x, y: pp.y + 0.9, z: pp.z });
        let mendekatCepat = false;
        if (dPemain < 4.2) {
          const dx = ind.pos.x - pp.x, dy = ind.pos.y - (pp.y + 0.9), dz = ind.pos.z - pp.z;
          const d = Math.max(0.001, Math.sqrt(dx * dx + dy * dy + dz * dz));
          const lajuMendekat = (kecepatanPemain.x * dx + kecepatanPemain.y * dy +
            kecepatanPemain.z * dz) / d;
          mendekatCepat = lajuMendekat > 2.4;
        }
        if (dPemain < 2.2 || mendekatCepat) {
          mulaiKabur(ind, { x: pp.x, y: pp.y + 0.9, z: pp.z }, 'pemain');
        }
      }
      // Malam: semua pulang tidur di vegetasi/titik hinggap sayap terbuka.
      if (waktuHariKini === 'malam' && ind.state !== 'tidur' && ind.state !== 'kabur') {
        if (ind.pasangan) {
          const p = ind.pasangan; ind.pasangan = null; p.pasangan = null;
        }
        if (ind.faseTerbang === 'hinggap') { setState(ind, 'tidur'); ind.durasiState = Infinity; }
        else if (ind.faseTerbang !== 'mendarat' || ind.stateSetelahMendarat !== 'tidur') {
          mulaiMendarat(ind, 'tidur', true);
        }
      }
      if (waktuHariKini !== 'malam' && ind.state === 'tidur') {
        setState(ind, 'hinggap');
        ind.durasiState = durasiHinggap(ind);
      }

      // Fase mendarat mengesampingkan gerak state sampai menyentuh titik.
      if (ind.faseTerbang === 'mendarat' && ind.hinggap) {
        ind.mendaratT += dt;
        const titik = ind.hinggap;
        const jarak = terbangKe(ind, posisiHinggap(ind, titik), 2.6, 9, dt);
        integrasiTerbang(ind, dt, konteks);
        const yawPaksa = jarak < 1.4 ? titik.hadap : undefined;
        perbaruiOrientasi(ind, dt, yawPaksa);
        if (jarak < 0.1 || ind.mendaratT > 7) selesaiMendarat(ind);
        return;
      }

      switch (ind.state) {
        case 'hinggap': {
          // Berjemur sayap terbuka; grooming sesekali; jentik sayap.
          if (ind.groomingT > 0) ind.groomingT -= dt;
          else if (ind.rng() < dt * 0.06) ind.groomingT = 1.6 + ind.rng() * 1.8;
          ind.jentikT -= dt;
          if (ind.jentikT <= 0) {
            ind.jentikAktifT = 0.28;
            ind.jentikT = 3 + ind.rng() * 7;
          }
          if (ind.stateT >= ind.durasiState) keputusanSetelahHinggap(ind);
          perbaruiOrientasi(ind, dt);
          break;
        }
        case 'makan': {
          if (ind.stateT >= ind.durasiState) {
            ind.bawaMangsa = false;
            setState(ind, 'hinggap');
            ind.durasiState = durasiHinggap(ind);
          }
          perbaruiOrientasi(ind, dt);
          break;
        }
        case 'tidur': {
          perbaruiOrientasi(ind, dt);
          break;
        }
        case 'patroli': {
          ind.modeT += dt;
          if (ind.modePatroli === 'jelajah') {
            if (!ind.tujuan) ind.tujuan = titikPatroliBaru(ind);
            const jarak = terbangKe(ind, ind.tujuan, 3.9, 11, dt);
            if (jarak < 1.1) {
              const roll = ind.rng();
              if (roll < 0.34) {
                ind.modePatroli = 'hover';
                ind.titikHover = { x: ind.pos.x, y: ind.pos.y, z: ind.pos.z };
                ind.modeT = 0; ind.durasiMode = 0.7 + ind.rng() * 1.6;
              } else if (roll < 0.48) {
                ind.modePatroli = 'melesat';
                ind.tujuan = titikPatroliBaru(ind);
                ind.modeT = 0; ind.durasiMode = 0.8 + ind.rng() * 0.7;
              } else if (roll < 0.56) {
                ind.modePatroli = 'mundur';
                ind.modeT = 0; ind.durasiMode = 0.5 + ind.rng() * 0.45;
              } else {
                ind.tujuan = titikPatroliBaru(ind);
              }
            }
          } else if (ind.modePatroli === 'hover') {
            // Hover dengan koreksi kecil + bob halus.
            const t = ind.titikHover || ind.pos;
            terbangKe(ind, {
              x: t.x + Math.sin(waktuGlobal * 2.1 + ind.fasePribadi) * 0.08,
              y: t.y + Math.sin(waktuGlobal * 3.3 + ind.fasePribadi) * 0.05,
              z: t.z + Math.cos(waktuGlobal * 1.7 + ind.fasePribadi) * 0.08
            }, 1.5, 12, dt);
            if (ind.modeT >= (ind.durasiMode || 1)) {
              ind.modePatroli = 'jelajah';
              ind.tujuan = titikPatroliBaru(ind);
              ind.modeT = 0;
            }
          } else if (ind.modePatroli === 'melesat') {
            if (!ind.tujuan) ind.tujuan = titikPatroliBaru(ind);
            terbangKe(ind, ind.tujuan, 7.4, 21, dt);
            if (ind.modeT >= (ind.durasiMode || 1)) {
              ind.modePatroli = 'jelajah'; // berhenti mendadak lalu jelajah lagi
              ind.modeT = 0;
            }
          } else if (ind.modePatroli === 'mundur') {
            // Terbang mundur singkat: badan tetap menghadap arah semula.
            const mundur = {
              x: ind.pos.x - Math.sin(ind.yaw) * 2.2,
              y: ind.pos.y + 0.15,
              z: ind.pos.z - Math.cos(ind.yaw) * 2.2
            };
            terbangKe(ind, mundur, 1.9, 13, dt);
            if (ind.modeT >= (ind.durasiMode || 0.7)) {
              ind.modePatroli = 'jelajah';
              ind.tujuan = titikPatroliBaru(ind);
              ind.modeT = 0;
            }
          }
          integrasiTerbang(ind, dt, konteks);
          perbaruiOrientasi(ind, dt);
          if (ind.stateT >= ind.durasiState) keputusanSetelahPatroli(ind);
          break;
        }
        case 'berburu': {
          const m = ind.targetMangsa;
          if (!m || !m.hidup || ind.stateT >= ind.durasiState) {
            ind.targetMangsa = null;
            ind.laparT = Math.max(ind.laparT, 16 + ind.rng() * 16);
            mulaiPatroli(ind, 6 + ind.rng() * 8);
            break;
          }
          const jarak = jarak3(ind.pos, m.pos);
          // Intersep: bidik posisi mangsa sesaat lagi.
          const tIntersep = jepit(jarak / 6.5, 0, 0.7);
          terbangKe(ind, {
            x: m.pos.x + m.vel.x * tIntersep,
            y: m.pos.y + m.vel.y * tIntersep,
            z: m.pos.z + m.vel.z * tIntersep
          }, 7.0, 26, dt);
          integrasiTerbang(ind, dt, konteks);
          perbaruiOrientasi(ind, dt);
          if (jarak3(ind.pos, m.pos) < 0.34) {
            // Tertangkap dalam keranjang kaki: mangsa respawn, capung makan.
            m.hidup = false;
            m.respawnT = 2.5 + m.rng() * 2.5;
            m.grup.visible = false;
            tertangkap++;
            ind.targetMangsa = null;
            ind.bawaMangsa = true;
            ind.laparT = 45 + ind.rng() * 45;
            mulaiMendarat(ind, 'makan', ind.rng() < 0.6);
          }
          break;
        }
        case 'kejar': {
          const target = ind.targetKejar;
          if (!target || ind.stateT >= ind.durasiState ||
              jarak3(ind.pos, target.pos) > 26) {
            ind.targetKejar = null;
            if (ind.rng() < 0.55) mulaiMendarat(ind, 'hinggap', true);
            else mulaiPatroli(ind, 6 + ind.rng() * 8);
            break;
          }
          terbangKe(ind, {
            x: target.pos.x + target.vel.x * 0.22,
            y: target.pos.y + 0.12,
            z: target.pos.z + target.vel.z * 0.22
          }, 6.2, 21, dt);
          integrasiTerbang(ind, dt, konteks);
          perbaruiOrientasi(ind, dt);
          break;
        }
        case 'tandem': {
          const pasangan = ind.pasangan;
          if (!pasangan || ind.stateT >= ind.durasiState) {
            ind.pasangan = null;
            if (pasangan) pasangan.pasangan = null;
            if (ind.varian === 'betina' && waktuHariKini !== 'malam' && ind.rng() < 0.65) {
              mulaiOviposisi(ind);
            } else if (ind.rng() < 0.5) mulaiMendarat(ind, 'hinggap', false);
            else mulaiPatroli(ind, 6 + ind.rng() * 8);
            break;
          }
          if (ind.varian === 'jantan') {
            ind.modeT += dt;
            if (!ind.tujuan) ind.tujuan = titikPatroliBaru(ind);
            const jarak = terbangKe(ind, ind.tujuan, 3.5, 10, dt);
            if (jarak < 1.4) {
              ind.tujuan = titikPatroliBaru(ind);
              ind.tujuan.y = mukaAir + 0.9 + ind.rng() * 2.1;
            }
          } else {
            // Betina mengikuti tepat di belakang-bawah ujung abdomen jantan.
            const belakang = {
              x: pasangan.pos.x - Math.sin(pasangan.yaw) * 0.46,
              y: pasangan.pos.y - 0.07,
              z: pasangan.pos.z - Math.cos(pasangan.yaw) * 0.46
            };
            terbangKe(ind, belakang, 5.2, 18, dt);
            // Samakan kecepatan dasar pasangan agar formasi stabil.
            ind.vel.x = lerp(ind.vel.x, pasangan.vel.x, Math.min(1, dt * 2.4));
            ind.vel.y = lerp(ind.vel.y, pasangan.vel.y, Math.min(1, dt * 2.4));
            ind.vel.z = lerp(ind.vel.z, pasangan.vel.z, Math.min(1, dt * 2.4));
          }
          integrasiTerbang(ind, dt, konteks);
          perbaruiOrientasi(ind, dt, ind.varian === 'betina' ? pasangan.yaw : undefined);
          break;
        }
        case 'oviposisi': {
          if (!ind.tujuan) mulaiOviposisi(ind);
          ind.celupFase += dt * (Math.PI * 2 / 1.45); // celupan tiap ~1,45 dtk
          const celup = Math.pow(Math.max(0, Math.sin(ind.celupFase)), 2);
          const tujuan = {
            x: ind.tujuan.x + Math.sin(waktuGlobal * 0.35 + ind.fasePribadi) * 0.7,
            y: mukaAir + lerp(0.38, 0.15, celup),
            z: ind.tujuan.z + Math.cos(waktuGlobal * 0.29 + ind.fasePribadi) * 0.7
          };
          terbangKe(ind, tujuan, 1.9, 10, dt);
          integrasiTerbang(ind, dt, konteks);
          perbaruiOrientasi(ind, dt);
          ind.celupKini = celup;
          // Riak kecil saat ujung abdomen menyentuh air (puncak celupan).
          if (celup > 0.92 && ind.celupLalu <= 0.92) {
            munculkanRiak(
              ind.pos.x - Math.sin(ind.yaw) * 0.24,
              ind.pos.z - Math.cos(ind.yaw) * 0.24
            );
          }
          ind.celupLalu = celup;
          if (jarak3(ind.pos, ind.tujuan) < 1 && ind.rng() < dt * 0.25) {
            const sudut = Math.atan2(ind.pos.z - pusat.z, ind.pos.x - pusat.x) +
              (ind.rng() - 0.5) * 1.4;
            const radius = 15 + ind.rng() * 26;
            ind.tujuan = {
              x: pusat.x + Math.cos(sudut) * radius,
              y: mukaAir + 0.36,
              z: pusat.z + Math.sin(sudut) * radius
            };
          }
          if (ind.stateT >= ind.durasiState) {
            if (ind.rng() < 0.6) mulaiMendarat(ind, 'hinggap', false);
            else mulaiPatroli(ind, 6 + ind.rng() * 8);
          }
          break;
        }
        case 'kabur': {
          if (!ind.tujuan) ind.tujuan = titikPatroliBaru(ind);
          terbangKe(ind, ind.tujuan, 5.6, 21, dt);
          integrasiTerbang(ind, dt, konteks);
          perbaruiOrientasi(ind, dt);
          const amanDariPemain = !pp ||
            jarak3(ind.pos, { x: pp.x, y: pp.y + 0.9, z: pp.z }) > 5;
          if (ind.stateT >= ind.durasiState && (ind.alasanKabur !== 'pemain' || amanDariPemain)) {
            if (ind.bawaMangsa) mulaiMendarat(ind, 'makan', false);
            else if (waktuHariKini === 'malam') mulaiMendarat(ind, 'tidur', true);
            else if (ind.rng() < 0.62) mulaiMendarat(ind, 'hinggap', true); // kembali setelah aman
            else mulaiPatroli(ind, 6 + ind.rng() * 8);
          } else if (ind.stateT > ind.durasiState + 4) {
            mulaiPatroli(ind, 6); // pemain tetap dekat: patroli menjauh saja
          }
          break;
        }
        default: {
          mulaiPatroli(ind, 6);
          break;
        }
      }
    }

    // ---------- pose ----------
    function perbaruiPose(ind, dt, konteks) {
      const terbang = ind.faseTerbang !== 'hinggap';
      const pp = konteks.pemainPos;
      // Jentik sayap saat hinggap.
      let jentik = 0; // progres flick 0->1 (model membentuk sampulnya)
      if (ind.jentikAktifT > 0) {
        ind.jentikAktifT -= dt;
        jentik = jepit(1 - ind.jentikAktifT / 0.28, 0, 1);
      }
      const sampulJentik = Math.sin(jentik * Math.PI);
      let amplitudoTarget = 0;
      if (terbang) {
        amplitudoTarget = 0.85;
        if (ind.modePatroli === 'hover' && ind.state === 'patroli') amplitudoTarget = 1;
        if (ind.modePatroli === 'melesat' || ind.state === 'berburu' ||
            ind.state === 'kejar' || ind.state === 'kabur') amplitudoTarget = 1;
        if (ind.state === 'oviposisi') amplitudoTarget = 0.92;
        if (ind.faseTerbang === 'mendarat') amplitudoTarget = 0.95;
        // Luncur singkat sesekali saat jelajah.
        if (ind.state === 'patroli' && ind.modePatroli === 'jelajah' &&
            Math.sin(waktuGlobal * 0.55 + ind.fasePribadi * 3) > 0.93) {
          amplitudoTarget = 0.18;
        }
      } else if (jentik > 0) {
        amplitudoTarget = 0.3 * sampulJentik;
      }
      ind.amplitudo = lerp(ind.amplitudo, amplitudoTarget, Math.min(1, dt * 9));
      const sayapTarget = terbang ? (ind.faseTerbang === 'mendarat' ? 0.12 : 0) : 1;
      ind.sayapHinggap = lerp(ind.sayapHinggap, sayapTarget, Math.min(1, dt * 7));

      // Kepak ~30 Hz visual (aliasing wajar di 60 fps).
      const frekuensi = terbang ? 29 * (0.8 + 0.35 * ind.amplitudo)
        : (jentik > 0 ? 17 : 0);
      ind.kepakFase += dt * frekuensi * Math.PI * 2;
      ind.gelombangFase += dt * (terbang ? 9 : 2.2);
      const napasLaju = ind.state === 'tidur' ? 1.5 : 3.1;
      const napas = (0.5 + 0.5 * Math.sin(waktuGlobal * napasLaju + ind.fasePribadi)) *
        (terbang ? 0.35 : 1);

      let lengkungTarget = terbang ? 0.02 : 0.08 + napas * 0.05;
      if (ind.state === 'oviposisi') lengkungTarget = 0.5 + 0.45 * (ind.celupKini || 0);
      else if (ind.state === 'tandem' && ind.varian === 'betina') lengkungTarget = 0.35;
      else if (ind.state === 'makan') lengkungTarget = 0.22;
      else if (ind.state === 'berburu' || ind.state === 'kejar') lengkungTarget = 0.18;
      else if (terbang) lengkungTarget = jepit(-ind.vel.y * 0.06, -0.25, 0.3);
      ind.lengkung = lerp(ind.lengkung, lengkungTarget, Math.min(1, dt * 6));

      // Kepala: memindai saat hinggap, menoleh ke pemain/mangsa/penyusup.
      let kepalaYawTarget = 0, kepalaPitchTarget = 0;
      if (!terbang && ind.state !== 'tidur') {
        kepalaYawTarget = Math.sin(waktuGlobal * 0.45 + ind.fasePribadi) * 0.55;
        kepalaPitchTarget = Math.sin(waktuGlobal * 0.7 + ind.fasePribadi * 2) * 0.12;
        let targetLihat = null;
        if (pp && jarak3(ind.pos, pp) < 7) targetLihat = { x: pp.x, y: pp.y + 1.1, z: pp.z };
        const mDekat = mangsaTerdekat(ind, 5);
        if (mDekat) targetLihat = mDekat.pos;
        if (targetLihat) {
          const yawDunia = Math.atan2(targetLihat.x - ind.pos.x, targetLihat.z - ind.pos.z);
          kepalaYawTarget = jepit(selisihSudut(yawDunia, ind.yaw), -0.95, 0.95);
          const dHoriz = Math.max(0.3, Math.hypot(targetLihat.x - ind.pos.x, targetLihat.z - ind.pos.z));
          kepalaPitchTarget = jepit(Math.atan2(ind.pos.y - targetLihat.y, dHoriz), -0.55, 0.6);
        }
        if (ind.groomingT > 0) {
          kepalaPitchTarget = 0.48;
          kepalaYawTarget = Math.sin(waktuGlobal * 5 + ind.fasePribadi) * 0.3;
        }
        if (ind.state === 'makan') {
          kepalaPitchTarget = 0.5 + Math.sin(waktuGlobal * 6.5 + ind.fasePribadi) * 0.14;
          kepalaYawTarget = Math.sin(waktuGlobal * 2.2 + ind.fasePribadi) * 0.12;
        }
      } else if (terbang) {
        let targetLihat = null;
        if (ind.state === 'berburu' && ind.targetMangsa) targetLihat = ind.targetMangsa.pos;
        else if (ind.state === 'kejar' && ind.targetKejar) targetLihat = ind.targetKejar.pos;
        if (targetLihat) {
          const yawDunia = Math.atan2(targetLihat.x - ind.pos.x, targetLihat.z - ind.pos.z);
          kepalaYawTarget = jepit(selisihSudut(yawDunia, ind.yaw), -0.8, 0.8);
          const dHoriz = Math.max(0.3, Math.hypot(targetLihat.x - ind.pos.x, targetLihat.z - ind.pos.z));
          kepalaPitchTarget = jepit(Math.atan2(ind.pos.y - targetLihat.y, dHoriz), -0.5, 0.55);
        }
      }
      ind.kepalaYaw = lerp(ind.kepalaYaw, kepalaYawTarget, Math.min(1, dt * 7));
      ind.kepalaPitch = lerp(ind.kepalaPitch, kepalaPitchTarget, Math.min(1, dt * 7));

      let kakiMode;
      if (ind.faseTerbang === 'mendarat') kakiMode = 'mendarat';
      else if (!terbang && ind.state === 'makan') kakiMode = 'makan';
      else if (!terbang && ind.groomingT > 0) kakiMode = 'grooming';
      else if (!terbang) kakiMode = 'hinggap';
      else kakiMode = 'keranjang'; // kaki terlipat keranjang saat terbang
      ind.kakiFase += dt * ((kakiMode === 'grooming' || kakiMode === 'makan') ? 6.5 : 1.6);

      const pose = ind.pose;
      pose.waktu = waktuGlobal + ind.fasePribadi;
      pose.kepakFase = ind.kepakFase;
      pose.amplitudoKepak = jepit(ind.amplitudo, 0, 1);
      pose.sayapHinggap = jepit(ind.sayapHinggap, 0, 1);
      pose.jentik = jepit(jentik, 0, 1);
      pose.lengkungAbdomen = jepit(ind.lengkung, -1, 1);
      pose.gelombangAbdomen = jepit(
        terbang ? (ind.state === 'oviposisi' ? 0.85 : 0.55) : 0.22 + napas * 0.2, 0, 1);
      pose.napas = jepit(napas, 0, 1);
      pose.kepalaYaw = ind.kepalaYaw;
      pose.kepalaPitch = ind.kepalaPitch;
      pose.kakiMode = kakiMode;
      pose.kakiFase = ind.kakiFase;
      terapkanPose(ind.grup, pose);
    }

    // ---------- mangsa & riak ----------
    function perbaruiMangsa(dt) {
      const malam = waktuHariKini === 'malam';
      for (const m of mangsa) {
        if (malam) { m.grup.visible = false; continue; }
        if (!m.hidup) {
          m.respawnT -= dt;
          if (m.respawnT <= 0) {
            m.pos = posisiMangsaBaru(m.rng);
            m.tujuan = posisiMangsaBaru(m.rng);
            m.vel.x = 0; m.vel.y = 0; m.vel.z = 0;
            m.hidup = true;
            m.grup.visible = true;
          }
          continue;
        }
        m.grup.visible = true;
        m.gantiTujuanT -= dt;
        if (m.gantiTujuanT <= 0 || jarak3(m.pos, m.tujuan) < 0.5) {
          m.tujuan = posisiMangsaBaru(m.rng);
          m.gantiTujuanT = 1.2 + m.rng() * 2.4;
        }
        const dx = m.tujuan.x - m.pos.x, dy = m.tujuan.y - m.pos.y, dz = m.tujuan.z - m.pos.z;
        const d = Math.max(0.001, Math.sqrt(dx * dx + dy * dy + dz * dz));
        const kec = 1.15;
        // Gerak lalat gelisah: jitter sinus frekuensi tinggi amplitudo kecil.
        const jx = Math.sin(waktuGlobal * 13 + m.fase * 7) * 0.35;
        const jy = Math.sin(waktuGlobal * 17 + m.fase * 5) * 0.3;
        const jz = Math.cos(waktuGlobal * 11 + m.fase * 9) * 0.35;
        m.vel.x = lerp(m.vel.x, dx / d * kec + jx, Math.min(1, dt * 3.5));
        m.vel.y = lerp(m.vel.y, dy / d * kec * 0.6 + jy, Math.min(1, dt * 3.5));
        m.vel.z = lerp(m.vel.z, dz / d * kec + jz, Math.min(1, dt * 3.5));
        m.pos.x += m.vel.x * dt;
        m.pos.y += m.vel.y * dt;
        m.pos.z += m.vel.z * dt;
        if (m.pos.y < mukaAir + 0.22) m.pos.y = mukaAir + 0.22;
        if (m.pos.y > mukaAir + 2.6) m.pos.y = mukaAir + 2.6;
        const rHab = Math.hypot(m.pos.x - pusat.x, m.pos.z - pusat.z);
        if (rHab > 48) {
          m.pos.x = pusat.x + (m.pos.x - pusat.x) / rHab * 48;
          m.pos.z = pusat.z + (m.pos.z - pusat.z) / rHab * 48;
        }
        m.grup.position.set(m.pos.x, m.pos.y, m.pos.z);
        if (Math.hypot(m.vel.x, m.vel.z) > 0.15) {
          m.grup.rotation.y = Math.atan2(m.vel.x, m.vel.z);
        }
        const kibas = Math.sin(waktuGlobal * 65 + m.fase * 20) * 0.55;
        m.sayapKiri.rotation.z = kibas;
        m.sayapKanan.rotation.z = -kibas;
      }
    }
    function perbaruiRiak(dt) {
      for (const r of riakPool) {
        if (!r.aktif) continue;
        r.umur += dt;
        const f = r.umur / 1.5;
        if (f >= 1) { r.aktif = false; r.mesh.visible = false; continue; }
        const s = 0.08 + f * 0.55;
        r.mesh.scale.set(s, s, s);
        r.mesh.material.opacity = 0.55 * (1 - f);
      }
    }

    // ---------- pemicu sosial berkala ----------
    function cekTeritori() {
      if (waktuHariKini === 'malam') return;
      for (const pemilik of daftar) {
        if (pemilik.varian !== 'jantan' || pemilik.kejarCooldownT > 0) continue;
        if (pemilik.state !== 'hinggap' && pemilik.state !== 'patroli') continue;
        if (pemilik.faseTerbang === 'mendarat') continue;
        for (const penyusup of daftar) {
          if (penyusup === pemilik || penyusup.varian !== 'jantan') continue;
          if (penyusup.state === 'kabur' || penyusup.state === 'tandem' ||
              penyusup.state === 'tidur' || penyusup.state === 'kejar') continue;
          if (jarak3(penyusup.pos, pemilik.rumah) < 8.5 &&
              jarak3(pemilik.pos, pemilik.rumah) < 16) {
            mulaiKejar(pemilik, penyusup);
            mulaiKabur(penyusup, pemilik.pos, 'penyusup');
            return;
          }
        }
      }
    }
    function cekBerburuSpontan() {
      if (waktuHariKini === 'malam') return;
      for (const ind of daftar) {
        if (ind.state !== 'patroli' && ind.state !== 'hinggap') continue;
        if (ind.faseTerbang === 'mendarat') continue;
        if (ind.laparT > 10) continue; // hanya yang mulai lapar menyambar spontan
        const m = mangsaTerdekat(ind, 7.5);
        const peluang = waktuHariKini === 'sore' ? 0.08 : 0.2;
        if (m && ind.rng() < peluang) mulaiBerburu(ind, m);
      }
    }
    function cekTandem(dt) {
      if (waktuHariKini === 'malam') return;
      timerTandem -= dt;
      if (timerTandem > 0) return;
      timerTandem = 45 + acak() * 40;
      if (waktuHariKini === 'sore' && acak() < 0.5) return;
      const jantanSiap = daftar.filter((d) => d.varian === 'jantan' && d.id !== 0 &&
        (d.state === 'hinggap' || d.state === 'patroli') && d.faseTerbang !== 'mendarat');
      const betinaSiap = daftar.filter((d) => d.varian === 'betina' &&
        (d.state === 'hinggap' || d.state === 'patroli') && d.faseTerbang !== 'mendarat');
      if (jantanSiap.length && betinaSiap.length) {
        mulaiTandem(
          jantanSiap[Math.floor(acak() * jantanSiap.length)],
          betinaSiap[Math.floor(acak() * betinaSiap.length)]
        );
      } else {
        timerTandem = 8; // coba lagi sebentar lagi
      }
    }

    // ---------- API ----------
    function langkah(dt, konteks) {
      waktuGlobal += dt;
      frameKe++;
      // Kecepatan pemain untuk deteksi pendekatan cepat.
      const pp = konteks.pemainPos;
      if (pp && pemainLalu) {
        kecepatanPemain = {
          x: (pp.x - pemainLalu.x) / dt,
          y: (pp.y - pemainLalu.y) / dt,
          z: (pp.z - pemainLalu.z) / dt
        };
      } else {
        kecepatanPemain = { x: 0, y: 0, z: 0 };
      }
      if (pp) pemainLalu = { x: pp.x, y: pp.y, z: pp.z };

      cekTandem(dt);
      timerCekTeritori -= dt;
      if (timerCekTeritori <= 0) { timerCekTeritori = 0.45; cekTeritori(); }
      timerCekBerburu -= dt;
      if (timerCekBerburu <= 0) { timerCekBerburu = 0.35; cekBerburuSpontan(); }

      perbaruiMangsa(dt);
      for (const ind of daftar) perbaruiIndividu(ind, dt, konteks);
      perbaruiRiak(dt);

      // Pose: capung jauh dari kamera (>70 m) diperbarui tiap 3 frame.
      const kp = konteks.kameraPos;
      for (const ind of daftar) {
        if (kp && jarak3(ind.pos, kp) > 70 && (frameKe + ind.id) % 3 !== 0) {
          ind.kepakFase += dt * 29 * Math.PI * 2; // fase tetap maju
          continue;
        }
        perbaruiPose(ind, dt, konteks);
      }
    }
    function perbarui(dt, konteks) {
      konteks = konteks || {};
      if (typeof konteks.waktuHari === 'string') waktuHariKini = konteks.waktuHari;
      let sisa = (typeof dt === 'number' && Number.isFinite(dt)) ? jepit(dt, 0, 0.12) : 0;
      if (sisa <= 0) return;
      // Sub-langkah maks 1/30 agar steering stabil di fps rendah.
      while (sisa > 0.000001) {
        const h = Math.min(sisa, 1 / 30);
        langkah(h, konteks);
        sisa -= h;
      }
    }
    function statistik() {
      const perState = {};
      const perVarian = {};
      for (const ind of daftar) {
        perState[ind.state] = (perState[ind.state] || 0) + 1;
        perVarian[ind.varian] = (perVarian[ind.varian] || 0) + 1;
      }
      return {
        total: daftar.length,
        perState,
        perVarian,
        waktuHari: waktuHariKini,
        waktu: waktuGlobal,
        mangsaHidup: mangsa.filter((m) => m.hidup).length,
        mangsaTotal: mangsa.length,
        tertangkap,
        riakAktif: riakPool.filter((r) => r.aktif).length,
        transisi: Object.assign({}, hitunganTransisi)
      };
    }

    return {
      perbarui,
      daftar,
      titikHinggapUtama,
      titikHinggap,
      mangsa,
      grup,
      statistik
    };
  }

  global.buatSistemCapung = buatSistemCapung;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buatSistemCapung };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
