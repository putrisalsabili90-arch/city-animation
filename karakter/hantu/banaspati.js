// Karakter Hantu: Banaspati — roh bola api Hutan Keramat.
// Versi bersih toon: wajah marah sederhana (alis, pupil,
// seringai dua taring) dan dua tanduk api. Retakan pipi,
// lidah menjulur, cakar, kerak arang, dan ekor asap dihapus
// agar kobaran api tetap jadi penanda utamanya.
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
    const siluetBanaspati = buatSendi(api.grup, 0, 0, 0);
    const matArang = new THREE.MeshBasicMaterial({ color: 0x1c0a06 });
    const matMerah = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    const matKuning = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const pasang = (geo, m, x, y, z) => {
      const o = bagian(siluetBanaspati, polos(geo), m, x, y, z);
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
      return o;
    };
    for (const s of [-1, 1]) {
      const alisArangBanaspati = pasang(new THREE.BoxGeometry(0.17, 0.045, 0.05), matArang, s * 0.115, 0.145, 0.335);
      alisArangBanaspati.rotation.z = s * 0.42;
      const pupilBaraBanaspati = pasang(new THREE.SphereGeometry(0.026, 10, 8), matMerah, s * 0.11, 0.03, 0.365);
      pupilBaraBanaspati.scale.set(0.75, 1.25, 0.5);
      // Satu tanduk api kerucut tiap sisi.
      const tandukApiBanaspati = pasang(new THREE.ConeGeometry(0.085, 0.42, 8),
        s > 0 ? matKuning : matMerah, s * 0.30, 0.48, -0.02);
      tandukApiBanaspati.rotation.z = -s * 0.45;
    }
    const seringaiBanaspati = pasang(new THREE.TorusGeometry(0.155, 0.038, 8, 24, Math.PI),
      matArang, 0, -0.115, 0.335);
    seringaiBanaspati.rotation.z = Math.PI;
    seringaiBanaspati.scale.set(1, 0.72, 0.55);
    for (const s of [-1, 1]) {
      const taringAtasBanaspati = pasang(new THREE.ConeGeometry(0.022, 0.09, 6),
        matKuning, s * 0.085, -0.19, 0.36);
      taringAtasBanaspati.rotation.x = Math.PI;
    }
    akar.userData.siluetBanaspati = siluetBanaspati;
  }
});
