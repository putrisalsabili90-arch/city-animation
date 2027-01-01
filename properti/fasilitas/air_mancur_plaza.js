// ============================================================================
// PROPERTI AIR MANCUR PLAZA BERTINGKAT BERANIMASI (properti/fasilitas/air_mancur_plaza.js)
// Menggantikan tumpukan silinder & 4 kotak cyan primitif di Plaza Pusat Kota:
// - Kolam marmer/granit segi-16 berundak dengan bibir membulat & lantai mozaik biru
// - Permukaan air kolam biru jernih transparan + 3 cincin riak membesar dinamis
// - 4 lampu sorot bawah air kuningan hangat (menggantikan kotak cyan!)
// - Pedestal berukir, mangkok tengah melebar berisi air, & nozzle puncak kuningan
// - 8 lengkungan pancaran air atas, 12 tirai kucuran air tengah, & 20 partikel percikan
//   beranimasi real-time setiap frame melalui perbaruiAirMancurPlaza(waktu)!
// ============================================================================

const DAFTAR_AIR_MANCUR_PLAZA = [];

function perbaruiAirMancurPlaza(waktu = 0) {
  const t = Number.isFinite(waktu) ? waktu : 0;
  for (let i = 0; i < DAFTAR_AIR_MANCUR_PLAZA.length; i++) {
    const am = DAFTAR_AIR_MANCUR_PLAZA[i];
    if (!am) continue;
    // 1. Cincin riak air kolam bawah mengembang & memudar bergantian
    for (let r = 0; r < am.riak.length; r++) {
      const rk = am.riak[r];
      const f = (t * 0.55 + r / am.riak.length) % 1;
      const sc = 0.55 + f * 1.45;
      rk.scale.set(sc, sc, 1);
      if (rk.material) rk.material.opacity = Math.max(0, (1 - f) * 0.42);
    }
    // 2. Denyut tekanan lembut pancaran air atas & kucuran tengah
    for (let j = 0; j < am.pancaranAtas.length; j++) {
      const pj = am.pancaranAtas[j];
      const den = 0.94 + Math.sin(t * 7.5 + j * 0.85) * 0.08;
      pj.scale.set(den, 0.95 + Math.sin(t * 6.2 + j * 1.1) * 0.09, den);
    }
    for (let j = 0; j < am.kucuranTengah.length; j++) {
      const kc = am.kucuranTengah[j];
      kc.scale.y = 0.94 + Math.sin(t * 8.4 + j * 0.65) * 0.08;
      if (kc.material) kc.material.opacity = 0.48 + Math.sin(t * 9.0 + j) * 0.14;
    }
    // 3. Partikel percikan buih naik-turun parabolik di sekitar nozzle puncak & mangkok
    for (let p = 0; p < am.percikan.length; p++) {
      const pr = am.percikan[p];
      const f = (t * pr.kec + pr.fase) % 1;
      const rad = pr.r0 + f * pr.dr;
      const y = pr.y0 + 4 * pr.hArc * f * (1 - f) - f * pr.turun;
      pr.mesh.position.set(Math.cos(pr.sudut) * rad, y, Math.sin(pr.sudut) * rad);
      const sc = (1 - Math.abs(f - 0.5) * 1.4) * pr.sk;
      pr.mesh.scale.setScalar(Math.max(0.01, sc));
    }
  }
}

function bersihkanAirMancurPlaza() {
  DAFTAR_AIR_MANCUR_PLAZA.length = 0;
}

tambahProperti('airMancurPlaza', (g, opsi, { THREE, kotak, tabung, bola, cincin }) => {
  const marmer = 0xe8edf2;
  const granit = 0x9aa5b1;
  const granitTua = 0x64748b;
  const mozaik = 0x0e7490;
  const kuningan = 0xd4a43a;
  const skala = opsi.skala || 1.0;

  const matAir = typeof THREE.MeshPhongMaterial === 'function'
    ? new THREE.MeshPhongMaterial({
        color: 0x38bdf8,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.25,
        specular: 0xe0f2fe,
        shininess: 95,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide
      })
    : new THREE.MeshLambertMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide
      });
  const matSemburan = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.62,
    depthWrite: false
  });
  const matBuih = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const matLampu = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // 1. Undakan pondasi segi-16 & dinding kolam melengkung + bibir marmer halus
  tabung(g, 3.05, 3.18, 0.14, 24, granitTua, 0, 0.07, 0);
  // Lantai mozaik biru kolam bawah
  tabung(g, 2.52, 2.52, 0.12, 24, mozaik, 0, 0.18, 0);
  // Dinding luar kolam (Cincin tebal torus agar bibir kolam mulus & membulat!)
  const dindingKolam = cincin(g, 2.66, 0.26, 10, 28, marmer, 0, 0.42, 0);
  if (dindingKolam && dindingKolam.rotation) dindingKolam.rotation.x = Math.PI / 2;
  const bibirAtas = cincin(g, 2.66, 0.14, 10, 28, granit, 0, 0.64, 0);
  if (bibirAtas && bibirAtas.rotation) bibirAtas.rotation.x = Math.PI / 2;

  // Permukaan air kolam bawah transparan berkilau
  const airBawah = new THREE.Mesh(
    typeof THREE.CylinderGeometry === 'function'
      ? new THREE.CylinderGeometry(2.54, 2.54, 0.05, 24)
      : new THREE.BoxGeometry(4.8, 0.05, 4.8),
    matAir
  );
  airBawah.position.set(0, 0.50, 0);
  g.add(airBawah);

  // 4 lampu sorot bawah air kuningan hangat (menggantikan 4 balok cyan!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const lx = Math.cos(a) * 1.98, lz = Math.sin(a) * 1.98;
    tabung(g, 0.11, 0.13, 0.12, 10, kuningan, lx, 0.30, lz);
    const bohlam = new THREE.Mesh(
      typeof THREE.SphereGeometry === 'function' ? new THREE.SphereGeometry(0.08, 8, 6) : new THREE.BoxGeometry(0.12, 0.08, 0.12),
      matLampu
    );
    bohlam.position.set(lx, 0.38, lz);
    g.add(bohlam);
  }

  // 2. Cincin riak air animasi
  const riak = [];
  if (typeof THREE.RingGeometry === 'function') {
    for (let r = 0; r < 3; r++) {
      const mRiak = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
      const mr = new THREE.Mesh(new THREE.RingGeometry(0.88, 0.96, 24), mRiak);
      mr.rotation.x = -Math.PI / 2;
      mr.position.set(0, 0.54, 0);
      g.add(mr);
      riak.push(mr);
    }
  }

  // 3. Pedestal tengah berukir berpinggang + mangkok tengah melebar + finial puncak kuningan
  tabung(g, 0.62, 0.80, 0.36, 16, granit, 0, 0.36, 0);
  tabung(g, 0.44, 0.58, 0.88, 16, marmer, 0, 0.96, 0);
  const sabukTengah = cincin(g, 0.48, 0.075, 8, 20, kuningan, 0, 1.32, 0);
  if (sabukTengah && sabukTengah.rotation) sabukTengah.rotation.x = Math.PI / 2;

  // Mangkok tengah lebar (kerucut terbalik + bibir torus halus + air di dalamnya)
  tabung(g, 1.34, 0.52, 0.28, 22, marmer, 0, 1.48, 0);
  const bibirMangkok = cincin(g, 1.32, 0.095, 8, 24, granit, 0, 1.62, 0);
  if (bibirMangkok && bibirMangkok.rotation) bibirMangkok.rotation.x = Math.PI / 2;
  const airMangkok = new THREE.Mesh(
    typeof THREE.CylinderGeometry === 'function'
      ? new THREE.CylinderGeometry(1.26, 1.26, 0.04, 22)
      : new THREE.BoxGeometry(2.4, 0.04, 2.4),
    matAir
  );
  airMangkok.position.set(0, 1.60, 0);
  g.add(airMangkok);

  // Tiang puncak & nozzle kuningan semburan utama
  tabung(g, 0.20, 0.30, 0.72, 14, marmer, 0, 1.94, 0);
  tabung(g, 0.24, 0.20, 0.14, 14, kuningan, 0, 2.34, 0);
  tabung(g, 0.08, 0.15, 0.26, 12, kuningan, 0, 2.52, 0);
  bola(g, 0.095, 10, 8, 0xfef08a, 0, 2.66, 0);

  // 4. Pancaran air parabolik atas (8 lengkungan dari nozzle -> mangkok tengah)
  const pancaranAtas = [];
  if (typeof THREE.TubeGeometry === 'function' && typeof THREE.QuadraticBezierCurve3 === 'function') {
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ca * 0.07, 2.58, sa * 0.07),
        new THREE.Vector3(ca * 0.56, 3.16, sa * 0.56),
        new THREE.Vector3(ca * 1.02, 1.60, sa * 1.02)
      );
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.036, 6, false), matSemburan);
      g.add(tube);
      pancaranAtas.push(tube);
    }
  } else {
    // Fallback mock uji.js tanpa TubeGeometry
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2;
      const jet = tabung(g, 0.03, 0.04, 1.1, 6, 0xe0f2fe, Math.cos(a) * 0.55, 2.25, Math.sin(a) * 0.55);
      pancaranAtas.push(jet);
    }
  }

  // 5. Tirai kucuran air dari bibir mangkok tengah -> kolam bawah (12 aliran!)
  const kucuranTengah = [];
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const matK = typeof matSemburan.clone === 'function' ? matSemburan.clone() : matSemburan;
    const kucur = new THREE.Mesh(
      typeof THREE.CylinderGeometry === 'function'
        ? new THREE.CylinderGeometry(0.032, 0.068, 1.14, 6)
        : new THREE.BoxGeometry(0.08, 1.14, 0.08),
      matK
    );
    kucur.position.set(ca * 1.38, 1.06, sa * 1.38);
    kucur.rotation.z = -ca * 0.16;
    kucur.rotation.x = sa * 0.16;
    g.add(kucur);
    kucuranTengah.push(kucur);
  }

  // 6. 20 Partikel percikan buih berkilau dinamis
  const percikan = [];
  const geoPercik = typeof THREE.SphereGeometry === 'function' ? new THREE.SphereGeometry(0.055, 6, 5) : new THREE.BoxGeometry(0.08, 0.08, 0.08);
  for (let p = 0; p < 20; p++) {
    const m = new THREE.Mesh(geoPercik, matBuih);
    g.add(m);
    const atas = p < 10;
    percikan.push({
      mesh: m,
      sudut: (p / 10) * Math.PI * 2 + (atas ? 0 : 0.3),
      r0: atas ? 0.06 : 1.24,
      dr: atas ? 0.96 : 0.42,
      y0: atas ? 2.60 : 1.62,
      hArc: atas ? 0.56 : 0.12,
      turun: atas ? 0.98 : 1.08,
      kec: 0.85 + (p % 5) * 0.14,
      fase: p * 0.19,
      sk: atas ? 0.95 : 1.15
    });
  }

  g.userData.adalahAirMancur = true;
  g.userData.dinamis = true;
  if (skala !== 1) g.scale.setScalar(skala);

  DAFTAR_AIR_MANCUR_PLAZA.push({
    grup: g,
    riak,
    pancaranAtas,
    kucuranTengah,
    percikan
  });
}, { tipe: 'fasilitas' });

