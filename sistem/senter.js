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
    posisi[i * 3 + 1] = Math.sin(sudut) * r - z * (opsi.kemiringan !== undefined ? opsi.kemiringan : 0.13);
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
        posisi[i * 3 + 1] += Math.cos(waktu * 0.7 + b.fase) * dt * 0.025 - dt * b.lambat * 0.55 * (opsi.kemiringan !== undefined ? opsi.kemiringan : 0.13);
        if (posisi[i * 3 + 2] > PANJANG - 0.5) tempatkan(i, false);
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

function buatItemSenter(THREE, konteks = {}) {
  const grup = new THREE.Group();
  grup.name = 'ItemSenter';
  grup.userData.abaikanWeightPaint = true; // efek cahaya, bukan tubuh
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
  // Hard surface Tahap 4: bezel berulir, tombol switch, tutup ekor.
  // Grup ItemSenter abaikanWeightPaint (efek cahaya) -> kaku di tangan.
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 20), matBodi);
  bezel.position.z = 0.19; grup.add(bezel);
  const tombol = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.06), matAksen);
  tombol.position.set(0, 0.052, -0.02); grup.add(tombol);
  const ekor = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.035, 14), matAksen);
  ekor.rotation.x = Math.PI / 2; ekor.position.z = -0.125; grup.add(ekor);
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
      matLensa.color.setHex(nyala ? 0xfff6d8 : 0x8a94a0); if (nyala && matLensa.color.multiplyScalar) matLensa.color.multiplyScalar(3.0);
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

// ============================================================================
// LAMPU PERAN NPC (mekanisme senter sendiri per peran, auto deteksi gelap)
// - 'helm'    : pemadam kebakaran — senter sisi helm, tangan bebas memegang
//               selang; berkas mengikuti arah kepala.
// - 'dada'    : tukang sapu — lampu kerja dada stabil menyorot area sapu,
//               kedua tangan tetap memegang gagang sapu.
// - 'lentera' : pedagang — lentera gantung di tiang gerobak / ujung pikulan,
//               cahaya hangat menerangi dagangan & jalan di depan.
// Semua memakai berkas volumetrik + partikel debu yang sama seperti senter
// karakter utama, tanpa SpotLight per NPC. Menyala otomatis dari
// STATUS_GELAP_OTOMATIS (sistem/waktu.js).
// ============================================================================

function faktorGelapOtomatis() {
  return (typeof STATUS_GELAP_OTOMATIS !== 'undefined' && STATUS_GELAP_OTOMATIS)
    ? (STATUS_GELAP_OTOMATIS.faktor || 0) : 0;
}

function buatLampuPeran(THREE, opsi = {}) {
  const jenis = opsi.jenis || 'helm';
  const warna = opsi.warna || (jenis === 'lentera' ? 0xffc98a : 0xfff2cf);
  const panjang = opsi.panjangBerkas || (jenis === 'helm' ? 9.0 : 3.4);
  const radiusJauh = opsi.radiusJauh || (jenis === 'helm' ? 1.9 : 1.35);
  const kemiringan = opsi.kemiringan !== undefined ? opsi.kemiringan
    : (jenis === 'helm' ? 0.16 : jenis === 'dada' ? 0.55 : 0.85);

  const grup = new THREE.Group();
  grup.name = 'LampuPeran_' + jenis;
  grup.userData.abaikanWeightPaint = true; // berkas/pool bukan tubuh: view bobot jangan mewarnainya opak
  if (opsi.posisi) grup.position.set(opsi.posisi.x || 0, opsi.posisi.y || 0, opsi.posisi.z || 0);
  if (opsi.induk) opsi.induk.add(grup);

  const matBodi = new THREE.MeshLambertMaterial({ color: opsi.warnaBodi || (jenis === 'lentera' ? 0x7c4a21 : 0x334155) });
  const matAksen = new THREE.MeshLambertMaterial({ color: jenis === 'helm' ? 0xdc2626 : jenis === 'dada' ? 0xf59e0b : 0x92400e });
  const matLensa = new THREE.MeshBasicMaterial({ color: 0x8a94a0 });
  const kepala = new THREE.Group(); // bagian yang menunduk (pitch tetap)
  grup.add(kepala);
  let titikLensa = { x: 0, y: 0, z: 0.10 };

  if (jenis === 'lentera') {
    // Tiang di sudut gerobak + lengan melengkung + lentera kaca tergantung
    const tinggiTiang = opsi.tinggiTiang !== undefined ? opsi.tinggiTiang : 0.78;
    if (tinggiTiang > 0) {
      const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, tinggiTiang, 8), matBodi);
      tiang.position.y = tinggiTiang / 2;
      grup.add(tiang);
      const lengan = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), matBodi);
      lengan.rotation.z = Math.PI / 2 - 0.35;
      lengan.position.set(-0.13, tinggiTiang + 0.05, 0);
      grup.add(lengan);
    }
    const gantungY = tinggiTiang > 0 ? tinggiTiang - 0.02 : 0;
    const gantungX = tinggiTiang > 0 ? -0.24 : 0;
    const kait = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.10, 6), matBodi);
    kait.position.set(gantungX, gantungY - 0.03, 0);
    grup.add(kait);
    kepala.position.set(gantungX, gantungY - 0.16, 0);
    const kap = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.11, 12), matAksen);
    kap.position.y = 0.11;
    kepala.add(kap);
    const kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.108, 0.19, 12), matLensa);
    kepala.add(kaca);
    const alas = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.035, 12), matBodi);
    alas.position.y = -0.10;
    kepala.add(alas);
    titikLensa = { x: 0, y: -0.02, z: 0.06 };
  } else if (jenis === 'dada') {
    // Kotak lampu kerja di dada + tali pengikat, lensa miring ke area sapu
    const kotakLampu = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.09), matBodi);
    kepala.add(kotakLampu);
    const bingkai = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.05, 0.10), matAksen);
    bingkai.position.y = 0.085;
    kepala.add(bingkai);
    const lensa = new THREE.Mesh(new THREE.CircleGeometry(0.052, 14), matLensa);
    lensa.position.z = 0.047;
    kepala.add(lensa);
    const tali = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.016, 6, 20), matAksen);
    tali.rotation.x = Math.PI / 2.6;
    tali.position.set(0, 0.16, -0.16);
    grup.add(tali);
    titikLensa = { x: 0, y: 0, z: 0.06 };
  } else { // helm
    // Senter tabung di sisi helm + braket ke helm, lensa ke depan
    const braket = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.16), matBodi);
    braket.position.set(0.07, 0.01, -0.02);
    kepala.add(braket);
    const tabung = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.20, 12), matAksen);
    tabung.rotation.x = Math.PI / 2;
    kepala.add(tabung);
    const kepalaLampu = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.08, 14), matBodi);
    kepalaLampu.rotation.x = Math.PI / 2;
    kepalaLampu.position.z = 0.13;
    kepala.add(kepalaLampu);
    const lensa = new THREE.Mesh(new THREE.CircleGeometry(0.060, 14), matLensa);
    lensa.position.z = 0.172;
    kepala.add(lensa);
    titikLensa = { x: 0, y: 0, z: 0.18 };
  }
  kepala.rotation.x = kemiringan;

  let berkas = null;
  if (typeof buatBerkasVolumetrik === 'function') {
    berkas = buatBerkasVolumetrik(THREE, kepala, {
      x: titikLensa.x, y: titikLensa.y, z: titikLensa.z,
      radiusDekat: jenis === 'lentera' ? 0.10 : 0.06,
      radiusJauh, panjang, warna,
      opacity: opsi.opacityBerkas || (jenis === 'lentera' ? 0.30 : jenis === 'helm' ? 0.10 : 0.20),
      kemiringan: 0 // pitch sudah dari grup kepala
    });
  }
  const partikel = buatPartikelDebuSenter(THREE, kepala, {
    jumlah: opsi.jumlahPartikel || 45,
    panjang,
    radiusJauh: radiusJauh * 0.82,
    kemiringan: 0
  });
  partikel.titik.position.set(titikLensa.x, titikLensa.y, titikLensa.z);

  // Genangan cahaya lembut di tanah (opsional, menempel induk terpisah
  // agar tetap rata di tanah walau badan/gerobak bergoyang)
  let pool = null;
  const opacityPool = Math.min(0.26, opsi.pool && opsi.pool.opacity !== undefined ? opsi.pool.opacity : 0.20); // rendah: pendar, bukan cakram
  if (opsi.pool && opsi.indukPool) {
    // Soft radial falloff: tekstur halo Gaussian (alpha -> 0 di tepi),
    // sama seperti buatPendarTanahOtonom; tanpa tekstur (uji Node) plane
    // tetap transparan rendah. depthTest true + polygonOffset agar
    // menempel tanah tanpa tembus objek / z-fighting.
    const texHalo = typeof _ambilCacheTekstur === 'function' ? _ambilCacheTekstur(THREE).halo : null;
    const diameter = (opsi.pool.radius || 1.0) * 2;
    pool = new THREE.Mesh(
      new THREE.PlaneGeometry(diameter, diameter),
      new THREE.MeshBasicMaterial({
        color: warna, map: texHalo || null, transparent: true, opacity: 0,
        depthWrite: false, depthTest: true,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        blending: THREE.AdditiveBlending !== undefined ? THREE.AdditiveBlending : 1
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(opsi.pool.x || 0, opsi.pool.y !== undefined ? opsi.pool.y : 0.03, opsi.pool.z || 0);
    if (opsi.pool.skalaZ) pool.scale.set(1, opsi.pool.skalaZ, 1);
    pool.renderOrder = 2;
    pool.userData.abaikanWeightPaint = true;
    pool.userData.softRadialFalloff = true;
    opsi.indukPool.add(pool);
  }

  let nyala = false;
  let waktuKedip = Math.random() * 10;
  function aturNyala(v) {
    nyala = !!v;
    grup.visible = true; // model lampu tetap terlihat siang (mati), berkas yang padam
    if (berkas) berkas.visible = nyala;
    partikel.aturNyala(nyala);
    if (pool) pool.material.opacity = nyala ? opacityPool : 0;
    if (matLensa.color && typeof matLensa.color.setHex === 'function') {
      matLensa.color.setHex(nyala ? warna : 0x8a94a0);
      if (nyala && typeof matLensa.color.multiplyScalar === 'function') matLensa.color.multiplyScalar(3.2); // HDR lens -> bloom halo
    }
    return nyala;
  }
  aturNyala(false);

  return {
    grup, kepala, pool,
    aturNyala,
    apakahNyala: () => nyala,
    // Panggil tiap frame: nyala otomatis saat gelap melewati ambang peran,
    // partikel debu bergerak, lentera pedagang berkedip halus seperti api.
    perbarui(dt, ambangGelap = 0.45) {
      const perlu = faktorGelapOtomatis() > ambangGelap;
      if (perlu !== nyala) aturNyala(perlu);
      if (!nyala) return false;
      partikel.perbarui(dt || 0);
      if (jenis === 'lentera') {
        waktuKedip += dt || 0;
        const kedip = 0.92 + Math.sin(waktuKedip * 11.0) * 0.04 + Math.sin(waktuKedip * 23.7) * 0.04;
        if (pool) pool.material.opacity = opacityPool * kedip;
        kepala.rotation.z = Math.sin(waktuKedip * 1.6) * 0.035; // lentera bergoyang pelan
      }
      return true;
    }
  };
}

// Lampu peran statis (lapak pasar, warung, dsb.): didaftarkan sekali saat
// bangunan dibangun, diperbarui terpusat tiap frame dari perbaruiBangunan
// agar auto deteksi gelap + partikel + kedip lentera berjalan tanpa sistem
// per-bangunan. Etalase membangun ulang scene: registrasi lama yang grupnya
// sudah tidak menempel di scene dibersihkan saat perbarui.
const _daftarLampuStatis = [];
function daftarkanLampuStatis(lampu, ambangGelap = 0.35) {
  if (!lampu || !lampu.grup) return lampu;
  _daftarLampuStatis.push({ lampu, ambangGelap });
  return lampu;
}
function perbaruiLampuStatis(dt) {
  for (let i = _daftarLampuStatis.length - 1; i >= 0; i--) {
    const e = _daftarLampuStatis[i];
    let akar = e.lampu.grup;
    while (akar && akar.parent) akar = akar.parent;
    if (!akar || akar === e.lampu.grup) { _daftarLampuStatis.splice(i, 1); continue; }
    e.lampu.perbarui(dt || 0, e.ambangGelap);
  }
  return _daftarLampuStatis.length;
}
