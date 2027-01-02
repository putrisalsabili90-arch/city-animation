// ============================================================================
// SENTER (sistem/senter.js)
// File khusus mengelola senter: model, pose tangan stabil menyorot ke
// depan, berkas cahaya, dan partikel debu dalam kerucut cahaya.
// Inventory (sistem/inventory.js) hanya mengelola equip/on/off dan
// memanggil buatItemSenter + perbarui() di sini.
// ============================================================================

const POSE_SENTER = {
  bahu: { x: -0.72, y: -0.06, z: -0.14 },
  siku: { x: -0.78, y: 0, z: 0.05 },
  telapak: { x: 0.95, y: 0, z: 0 }
};

function buatPartikelDebuSenter(THREE, grup, opsi = {}) {
  const JUMLAH = opsi.jumlah || 90;
  const PANJANG = opsi.panjang || 8.5;
  const posisi = new Float32Array(JUMLAH * 3);
  const biji = [];
  let benih = 424243;
  const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
  function tempatkan(i, acakZ) {
    const z = acakZ ? 0.25 + acak() * (PANJANG - 0.9) : 0.25 + acak() * 0.6;
    const rMaks = 0.05 + (z / PANJANG) * (opsi.radiusJauh || 1.55);
    const sudut = acak() * Math.PI * 2;
    const r = Math.sqrt(acak()) * rMaks;
    posisi[i * 3] = Math.cos(sudut) * r;
    posisi[i * 3 + 1] = Math.sin(sudut) * r - z * 0.13;
    posisi[i * 3 + 2] = z;
    biji[i] = { fase: acak() * Math.PI * 2, lambat: 0.25 + acak() * 0.7 };
  }
  for (let i = 0; i < JUMLAH; i++) tempatkan(i, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posisi, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xfff3d0, size: 0.035, sizeAttenuation: true,
    transparent: true, opacity: 0.55, depthWrite: false,
    blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : 1
  });
  const titik = new THREE.Points(geo, mat);
  titik.frustumCulled = false;
  titik.visible = false;
  grup.add(titik);
  let waktu = 0;
  return {
    titik,
    aturNyala(v) { titik.visible = !!v; },
    perbarui(dt) {
      if (!titik.visible) return;
      waktu += dt;
      for (let i = 0; i < JUMLAH; i++) {
        const b = biji[i];
        posisi[i * 3 + 2] += dt * b.lambat * 0.55;
        posisi[i * 3] += Math.sin(waktu * 0.9 + b.fase) * dt * 0.03;
        posisi[i * 3 + 1] += Math.cos(waktu * 0.7 + b.fase) * dt * 0.025 - dt * b.lambat * 0.55 * 0.13;
        if (posisi[i * 3 + 2] > PANJANG - 0.5) tempatkan(i, false);
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

function buatItemSenter(THREE, konteks = {}) {
  const grup = new THREE.Group();
  grup.name = 'ItemSenter';
  grup.rotation.order = 'YXZ';
  const matBodi = new THREE.MeshStandardMaterial
    ? new THREE.MeshStandardMaterial({ color: 0xd94f1e, roughness: 0.4, metalness: 0.3 })
    : new THREE.MeshLambertMaterial({ color: 0xd94f1e });
  const matAksen = new THREE.MeshLambertMaterial({ color: 0xf5a623 });
  const tabung = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.22, 14), matBodi);
  tabung.rotation.x = Math.PI / 2;
  grup.add(tabung);
  for (const zz of [-0.06, -0.01, 0.04]) { const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 8, 18), matAksen); cincin.position.z = zz; grup.add(cincin); }
  const kepala = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.09, 16), matAksen);
  kepala.rotation.x = Math.PI / 2;
  kepala.position.z = 0.145;
  grup.add(kepala);
  const matLensa = new THREE.MeshBasicMaterial({ color: 0x8a94a0 });
  const lensa = new THREE.Mesh(new THREE.CircleGeometry(0.064, 16), matLensa);
  lensa.position.z = 0.192;
  grup.add(lensa);

  // Mode ringan untuk NPC pejalan kaki: model, berkas volumetrik, dan
  // partikel debu yang sama seperti karakter utama, tetapi tanpa
  // SpotLight per NPC (mahal bila banyak pejalan kaki menyala bersamaan).
  const ringan = !!konteks.ringan;
  const panjangBerkas = konteks.panjangBerkas || 8.5;
  let berkas = null;
  if (typeof buatBerkasVolumetrik === 'function') {
    berkas = buatBerkasVolumetrik(THREE, grup, {
      x: 0, y: 0, z: 0.19, radiusDekat: 0.065,
      radiusJauh: konteks.radiusJauh || 1.9,
      panjang: panjangBerkas, warna: 0xfff2cf,
      opacity: konteks.opacityBerkas || 0.30, kemiringan: 0.13
    });
  }
  const partikel = buatPartikelDebuSenter(THREE, grup, {
    jumlah: konteks.jumlahPartikel || 90,
    panjang: panjangBerkas,
    radiusJauh: (konteks.radiusJauh || 1.9) * 0.82
  });
  const sorot = ringan ? null : new THREE.SpotLight(0xfff2cf, 0, 26, 0.42, 0.55, 1.25);
  if (sorot) {
    sorot.castShadow = false;
    grup.add(sorot);
    grup.add(sorot.target);
    sorot.target.position.set(0, -1.35, 10);
  }

  let nyala = false;
  function aturNyala(v) {
    nyala = !!v;
    if (sorot) sorot.intensity = nyala ? 6.5 : 0;
    if (ringan) grup.visible = nyala;
    if (berkas) berkas.visible = nyala;
    partikel.aturNyala(nyala);
    if (matLensa.color && typeof matLensa.color.setHex === 'function') {
      matLensa.color.setHex(nyala ? 0xfff6d8 : 0x8a94a0);
    }
    return nyala;
  }
  aturNyala(false);

  // Pose tangan stabil: lengan kanan ditahan menyorot ke depan, menimpa
  // ayunan jalan tiap frame (dipanggil sesudah animasi gerak), jadi tangan
  // tidak naik-turun saat berjalan. Senter diposisikan di telapak tetapi
  // orientasinya dikunci ke hadap karakter agar berkas tetap ke depan.
  const _posTelapak = new THREE.Vector3();
  function perbarui(dt, konteks = {}) {
    const pemain = konteks.pemain;
    if (!pemain) return;
    const sendi = pemain.userData && pemain.userData.sendi;
    const lengan = sendi && sendi.lenganKanan;
    if (lengan) {
      if (lengan.bahu) lengan.bahu.rotation.set(POSE_SENTER.bahu.x, POSE_SENTER.bahu.y, POSE_SENTER.bahu.z);
      if (lengan.siku) lengan.siku.rotation.set(POSE_SENTER.siku.x, POSE_SENTER.siku.y, POSE_SENTER.siku.z);
      if (lengan.telapak) lengan.telapak.rotation.set(POSE_SENTER.telapak.x, POSE_SENTER.telapak.y, POSE_SENTER.telapak.z);
    }
    const ry = (pemain.rotation && pemain.rotation.y) || 0;
    const telapak = lengan && lengan.telapak;
    if (konteks.indukLokal) {
      // NPC: grup menempel di akar aktor. Posisi diambil dari telapak
      // terkunci lalu diubah ke koordinat lokal aktor; orientasi hanya
      // pitch tetap (yaw mengikuti akar), jadi berkas tidak ikut
      // berayun naik-turun bersama langkah.
      if (grup.parent !== pemain) pemain.add(grup);
      if (telapak && typeof telapak.getWorldPosition === 'function'
          && typeof pemain.worldToLocal === 'function') {
        if (typeof pemain.updateWorldMatrix === 'function') pemain.updateWorldMatrix(true, true);
        telapak.getWorldPosition(_posTelapak);
        pemain.worldToLocal(_posTelapak);
        grup.position.copy(_posTelapak);
        grup.position.z += 0.10;
      } else {
        grup.position.set(-0.34, 1.05, 0.42);
      }
      grup.rotation.set(0.10, 0, 0);
    } else {
      const scene = konteks.scene;
      if (scene && grup.parent !== scene) scene.add(grup);
      if (telapak && typeof telapak.getWorldPosition === 'function') {
        if (typeof pemain.updateWorldMatrix === 'function') pemain.updateWorldMatrix(true, true);
        telapak.getWorldPosition(_posTelapak);
        grup.position.copy(_posTelapak);
        grup.position.x += Math.sin(ry) * 0.10;
        grup.position.z += Math.cos(ry) * 0.10;
      } else {
        grup.position.set(
          pemain.position.x + Math.sin(ry) * 0.42 - Math.cos(ry) * 0.34,
          (pemain.position.y || 0) + 1.05,
          pemain.position.z + Math.cos(ry) * 0.42 + Math.sin(ry) * 0.34
        );
      }
      grup.rotation.set(0.10, ry, 0);
    }
    grup.scale.setScalar(1.15);
    partikel.perbarui(dt || 0);
  }

  return { grup, aturNyala, apakahNyala: () => nyala, perbarui };
}
