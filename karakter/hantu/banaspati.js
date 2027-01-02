// Karakter Hantu: Banaspati — roh bola api penghuni Hutan Lebat
// Gunung Curug yang melayang berpatroli malam di hutan keramat,
// mengejar dengan kobaran, bara mengorbit, dan cahaya hangatnya.
// Bukan Lampor (keranda mayat melayang berlentera sudut), bukan
// Kuyang (kepala berambut panjang berorgan menjuntai), dan bukan
// bola api generik aksesori bersama: siluetnya lahir dari wajah
// tengkorak bara yang mengintip dari dalam kobaran — alis arang
// miring marah, pupil merah di mata bara, rongga hidung segitiga,
// seringai gelap bertaring, lidah api menjulur, retakan pipi
// berpijar, tanduk api melengkung asimetris, cakar api di kedua
// sisi, kerak arang berjahitan pijar di permukaan bola, dan ekor
// asap spiral menjuntai ke belakang bawah saat melayang.
tambahTokoh({
  nama: 'Banaspati',
  berkas: 'karakter/hantu/banaspati.js',
  kategori: 'hantu',
  lokasi: 'Hutan Keramat',
  gayaHantu: 'banaspati',
  gerakHantu: 'hantu_banaspati',
  mulut: 'lebar',
  alis: 0.024,
  rambut: 'botak',
  ransel: false,
  lambai: false,
  tinggi: 1.05,
  tanpaAlasKaki: true,
  aksesori: ['apiBanaspati'],
  warna: { kulit: 0xea580c, jaket: 0xb91c1c, celana: 0x991b1b, garis: 0xfacc15, mata: 0xfef08a, mulut: 0x7f1d1d },
  tambahan({ THREE, akar, bagian, polos, buatSendi }) {
    const api = akar.userData.apiBanaspati;
    if (!api || !api.grup) return;
    const grupApi = api.grup;

    const matArangBanaspati = new THREE.MeshBasicMaterial({ color: 0x1c0a06 });
    const matKerakBanaspati = new THREE.MeshBasicMaterial({ color: 0x2b1008 });
    const matPijarBanaspati = new THREE.MeshBasicMaterial({ color: 0xff7a00 });
    const matKuningBanaspati = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const matMerahBanaspati = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    const matAsapBanaspati = new THREE.MeshBasicMaterial({
      color: 0x292524, transparent: true, opacity: 0.52, depthWrite: false
    });
    const pasangBanaspati = (induk, geo, m, x, y, z) => {
      const o = bagian(induk, polos(geo), m, x, y, z);
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
      return o;
    };

    const siluetBanaspati = buatSendi(grupApi, 0, 0, 0);

    // --- Wajah tengkorak bara di muka bola api -------------------
    // Alis arang tebal miring ke tengah (marah), pupil merah kecil
    // di tengah mata bara bawaan, rongga hidung segitiga gelap,
    // dan retakan pipi berpijar zigzag — wajah yang mengintip dari
    // dalam kobaran, bukan wajah kartun dan bukan bola polos.
    for (const s of [-1, 1]) {
      const alisArangBanaspati = pasangBanaspati(siluetBanaspati,
        new THREE.BoxGeometry(0.17, 0.045, 0.05), matArangBanaspati,
        s * 0.115, 0.145, 0.335);
      alisArangBanaspati.rotation.z = s * 0.42;
      alisArangBanaspati.rotation.y = s * -0.18;
      const pupilBaraBanaspati = pasangBanaspati(siluetBanaspati,
        new THREE.SphereGeometry(0.026, 10, 8), matMerahBanaspati,
        s * 0.11, 0.03, 0.365);
      pupilBaraBanaspati.scale.set(0.75, 1.25, 0.5);
      // Retakan pipi: tiga ruas garis pijar zigzag turun ke rahang.
      for (let i = 0; i < 3; i++) {
        const retakPipiBanaspati = pasangBanaspati(siluetBanaspati,
          new THREE.BoxGeometry(0.018, 0.085, 0.02), matPijarBanaspati,
          s * (0.20 + (i % 2) * 0.035), -0.045 - i * 0.07, 0.315 - i * 0.018);
        retakPipiBanaspati.rotation.z = s * (i % 2 ? -0.55 : 0.55);
        retakPipiBanaspati.rotation.y = s * -0.35;
      }
    }
    const ronggaHidungBanaspati = pasangBanaspati(siluetBanaspati,
      new THREE.ConeGeometry(0.045, 0.10, 3), matArangBanaspati, 0, -0.055, 0.375);
    ronggaHidungBanaspati.rotation.x = Math.PI;
    ronggaHidungBanaspati.scale.z = 0.45;

    // Seringai gelap melengkung bertaring atas-bawah, lidah api
    // menjulur dari tengah mulut — mulut Banaspati yang menganga
    // mengejar, bukan mulut kartun karakter dasar yang disembunyikan.
    const seringaiBanaspati = pasangBanaspati(siluetBanaspati,
      new THREE.TorusGeometry(0.155, 0.038, 8, 24, Math.PI), matArangBanaspati,
      0, -0.115, 0.335);
    seringaiBanaspati.rotation.z = Math.PI;
    seringaiBanaspati.scale.set(1, 0.72, 0.55);
    for (let i = 0; i < 5; i++) {
      const tx = -0.11 + i * 0.055;
      const taringAtasBanaspati = pasangBanaspati(siluetBanaspati,
        new THREE.ConeGeometry(0.018, i % 2 ? 0.055 : 0.085, 6), matKuningBanaspati,
        tx, -0.175 - Math.abs(i - 2) * -0.012, 0.36);
      taringAtasBanaspati.rotation.x = Math.PI;
      if (i % 2 === 0) {
        pasangBanaspati(siluetBanaspati,
          new THREE.ConeGeometry(0.015, 0.05, 6), matKuningBanaspati,
          tx + 0.026, -0.245, 0.35);
      }
    }
    const lidahJulurBanaspati = buatSendi(siluetBanaspati, 0.02, -0.20, 0.345);
    lidahJulurBanaspati.rotation.z = 0.10;
    for (let i = 0; i < 3; i++) {
      const ruasLidahBanaspati = pasangBanaspati(lidahJulurBanaspati,
        new THREE.SphereGeometry(0.045 - i * 0.009, 10, 8),
        i === 2 ? matKuningBanaspati : matMerahBanaspati,
        Math.sin(i * 1.2) * 0.018, -i * 0.075, 0.008 * i);
      ruasLidahBanaspati.scale.set(0.85, 1.45, 0.5);
    }

    // --- Tanduk api melengkung asimetris --------------------------
    // Dua tanduk tersusun ruas kerucut membesar-mengecil mengikuti
    // busur keluar-atas, kanan lebih panjang dari kiri, ujung
    // kuning paling panas — mahkota kobaran Banaspati.
    for (const s of [-1, 1]) {
      const tandukApiBanaspati = buatSendi(siluetBanaspati, s * 0.24, 0.30, -0.02);
      const ruasTanduk = s > 0 ? 5 : 4;
      for (let i = 0; i < ruasTanduk; i++) {
        const f = i / ruasTanduk;
        const ruas = pasangBanaspati(tandukApiBanaspati,
          new THREE.ConeGeometry(0.075 * (1 - f * 0.72), 0.20, 8),
          i === ruasTanduk - 1 ? matKuningBanaspati : (i % 2 ? matPijarBanaspati : matMerahBanaspati),
          s * (0.05 + f * 0.20), 0.06 + f * 0.30 - f * f * 0.10, -f * 0.05);
        ruas.rotation.z = s * -(0.35 + f * 0.75);
      }
    }

    // --- Cakar api kedua sisi -------------------------------------
    // Tiga cakar kerucut melengkung ke luar-bawah di tiap sisi bola,
    // seperti tangan api yang meraih mangsa saat mengejar di hutan.
    for (const s of [-1, 1]) {
      const cakarApiBanaspati = buatSendi(siluetBanaspati, s * 0.42, -0.06, 0.05);
      for (let i = 0; i < 3; i++) {
        const cakar = pasangBanaspati(cakarApiBanaspati,
          new THREE.ConeGeometry(0.040 - i * 0.006, 0.30 - i * 0.035, 8),
          i === 1 ? matKuningBanaspati : matPijarBanaspati,
          s * 0.13, 0.06 - i * 0.085, 0.05 - i * 0.055);
        cakar.rotation.z = s * (Math.PI / 2 + 0.35 - i * 0.30);
        cakar.rotation.y = s * -0.25;
      }
      const pangkalCakarBanaspati = pasangBanaspati(cakarApiBanaspati,
        new THREE.SphereGeometry(0.085, 12, 10), matMerahBanaspati, 0, -0.02, 0);
      pangkalCakarBanaspati.scale.set(1, 0.85, 0.9);
    }

    // --- Kerak arang berjahitan pijar -----------------------------
    // Pelat kerak gelap menempel permukaan bola di sisi/atas/
    // belakang (wajah bebas), dipisah jahitan garis pijar — inti
    // Banaspati retak membara, bukan bola plasma mulus generik.
    const kerakBanaspati = [
      [-0.34, 0.16, -0.12, 0.16], [0.35, 0.10, -0.16, 0.14],
      [-0.20, 0.34, -0.20, 0.15], [0.16, 0.36, -0.18, 0.13],
      [0, 0.12, -0.40, 0.18], [-0.30, -0.20, -0.22, 0.13],
      [0.31, -0.24, -0.18, 0.12], [0.02, -0.38, -0.14, 0.14]
    ];
    for (const [kx, ky, kz, kr] of kerakBanaspati) {
      const pelatKerakBanaspati = pasangBanaspati(siluetBanaspati,
        new THREE.SphereGeometry(kr, 12, 9), matKerakBanaspati, kx, ky, kz);
      pelatKerakBanaspati.scale.set(1, 0.82, 0.42);
      pelatKerakBanaspati.rotation.y = Math.atan2(kx, kz);
      pelatKerakBanaspati.rotation.x = -ky * 0.9;
      const jahitanPijarBanaspati = pasangBanaspati(siluetBanaspati,
        new THREE.BoxGeometry(kr * 1.25, 0.016, 0.016), matPijarBanaspati,
        kx * 1.04, ky * 1.04, kz * 1.04);
      jahitanPijarBanaspati.rotation.z = kx * 2.2 + ky;
      jahitanPijarBanaspati.rotation.y = -kx * 1.6;
    }

    // --- Ekor asap spiral -----------------------------------------
    // Kepulan asap gelap mengecil berputar menjuntai ke belakang
    // bawah, diselingi bara kecil — jejak Banaspati melayang
    // menyusuri hutan, terbaca arah geraknya dari belakang.
    const ekorAsapBanaspati = buatSendi(siluetBanaspati, 0, -0.30, -0.28);
    for (let i = 0; i < 7; i++) {
      const f = i / 7;
      const kepul = pasangBanaspati(ekorAsapBanaspati,
        new THREE.SphereGeometry(0.17 * (1 - f * 0.62), 12, 10), matAsapBanaspati,
        Math.sin(i * 1.35) * 0.11, -i * 0.13, -i * 0.14);
      kepul.scale.set(1, 0.82, 1);
      if (i % 2 === 0) {
        pasangBanaspati(ekorAsapBanaspati,
          new THREE.SphereGeometry(0.028, 8, 6), matPijarBanaspati,
          Math.sin(i * 1.35) * 0.11 + 0.07, -i * 0.13 + 0.05, -i * 0.14 + 0.08);
      }
    }

    akar.userData.siluetBanaspati = siluetBanaspati;
  }
});
