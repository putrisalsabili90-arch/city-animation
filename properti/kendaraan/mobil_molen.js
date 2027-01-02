// ============================================================================
// PROPERTI KENDARAAN MOBIL MOLEN PENGECORAN ('mobilMolen')
// - Truk Ready-Mix Concrete Mixer 3D realistis lengkap dengan:
//   * Kabin truk kuning-oranye berkontur, kaca depan miring + wiper + spion,
//     gril krom, lampu LED proyektor, bumper baja berat, rotator atap oranye,
//     dasbor, setir berputar, kursi pengemudi & penumpang, serta 2 PINTU KABIN
//     BERENGSEL FUNGSIONAL (`pintu.kanan` & `pintu.kiri`)!
//   * Drum molen beton miring (`drumMolen`) bermotif spiral putih-oranye yang
//     berputar saat melaju maupun saat pengecoran, tangki air, corong pengisi
//     (hopper), & talang tuang beton belakang (`talangCor`)!
//   * 6 roda truk (2 depan dapat berbelok + 4 tandem belakang) & terdaftar
//     sebagai kendaraan penuh (`userData.kendaraan`) sehingga dapat dikendarai
//     layaknya mobil oleh pemain maupun kru Tukang Bangunan!
// ============================================================================
tambahProperti('mobilMolen', (g, opsi, { THREE, benda, kotak, tabung, kerucut, cincin, kanvas }) => {
  const kuning = opsi.warna || 0xf59e0b;
  const oranye = 0xd97706;
  const putih = 0xf8fafc;
  const abuBaja = 0x334155;
  const gelap = 0x161b22;
  const interior = 0x1f2937;
  const jok = 0x374151;
  const perak = 0xd8dee4;
  const krom = 0xe8edf2;
  const kacaOpt = { opacity: 0.34, depthWrite: false, side: THREE.DoubleSide };

  const bodi = new THREE.Group();
  g.add(bodi);
  if (g.rotation) g.rotation.order = 'YXZ';

  // 1. Sasis baja C-channel berat, tangki solar, pelindung samping, & bumper depan-belakang
  for (const sx of [-0.46, 0.46]) {
    kotak(bodi, 0.16, 0.24, 6.75, gelap, sx, 0.56, 0.02);
  }
  kotak(bodi, 1.08, 0.14, 6.50, 0x11161d, 0, 0.50, 0);
  // Bumper baja depan dengan lampu kabut & kait derek
  kotak(bodi, 2.38, 0.36, 0.36, abuBaja, 0, 0.62, 3.44);
  kotak(bodi, 2.40, 0.09, 0.38, kuning, 0, 0.78, 3.44);
  for (const sx of [-0.72, 0.72]) {
    kotak(bodi, 0.10, 0.10, 0.12, 0xdc2626, sx, 0.52, 3.64); // kait derek merah
    const fog = tabung(bodi, 0.06, 0.06, 0.05, 10, 0xfef3c7, sx * 1.32, 0.60, 3.62, { emissive: 0xd97706 });
    fog.rotation.x = Math.PI / 2;
  }
  // Bumper belakang + reflektor strip kuning-hitam + mudflap karet
  kotak(bodi, 2.32, 0.28, 0.24, abuBaja, 0, 0.58, -3.44);
  for (let kx = -0.96; kx <= 0.96; kx += 0.32) {
    kotak(bodi, 0.16, 0.12, 0.04, Math.round(kx * 10) % 2 === 0 ? 0xfacc15 : gelap, kx, 0.58, -3.57);
  }
  // Tangki solar aluminium kiri & kotak aki kanan + side guard
  tabung(bodi, 0.22, 0.22, 1.15, 12, perak, 0.92, 0.66, 0.62).rotation.x = Math.PI / 2;
  kotak(bodi, 0.42, 0.34, 0.68, abuBaja, -0.92, 0.66, 0.78);
  for (const sx of [-1.14, 1.14]) {
    kotak(bodi, 0.05, 0.08, 1.75, perak, sx, 0.52, 0.25);
    kotak(bodi, 0.05, 0.08, 1.75, perak, sx, 0.72, 0.25);
    // Mudflap karet belakang roda tandem
    kotak(bodi, 0.46, 0.52, 0.04, gelap, sx * 0.88, 0.42, -3.14);
    // Lengkung fender depan & tandem belakang
    const fDepan = cincin(bodi, 0.56, 0.045, 6, 14, gelap, sx * 0.98, 0.52, 2.24, Math.PI);
    fDepan.rotation.y = Math.PI / 2;
    kotak(bodi, 0.56, 0.06, 2.75, abuBaja, sx * 0.86, 1.08, -1.68); // fender datar di atas roda tandem
  }

  // 2. Kabin depan Truk Molen berkontur (z: +1.50 .. +3.40) dengan ruang interior terbuka!
  kotak(bodi, 2.22, 0.12, 1.82, interior, 0, 0.90, 2.40);      // lantai kabin
  kotak(bodi, 2.26, 1.72, 0.14, kuning, 0, 1.76, 1.54);        // dinding belakang kabin
  kotak(bodi, 1.50, 0.52, 0.05, 0x93c5fd, 0, 2.16, 1.48, kacaOpt); // kaca belakang kabin
  kotak(bodi, 2.28, 0.82, 0.22, kuning, 0, 1.32, 3.28);        // fascia depan bawah
  kotak(bodi, 2.30, 0.12, 0.24, putih, 0, 1.34, 3.29);         // garis putih depan
  // Atap kabin + topi pelindung matahari (sun visor)
  kotak(bodi, 2.26, 0.14, 1.86, kuning, 0, 2.66, 2.38);
  kotak(bodi, 2.28, 0.12, 0.34, oranye, 0, 2.60, 3.36).rotation.x = 0.22;
  // Pilar A depan miring + kaca depan lebar + 2 wiper
  for (const sx of [-1.06, 1.06]) {
    const pilA = kotak(bodi, 0.12, 0.96, 0.12, kuning, sx, 2.18, 3.24);
    pilA.rotation.x = -0.14;
    kotak(bodi, 0.12, 0.96, 0.14, kuning, sx, 2.18, 1.62);     // pilar B belakang pintu
  }
  const kacaDepan = kotak(bodi, 2.02, 0.90, 0.05, 0x93c5fd, 0, 2.18, 3.27, kacaOpt);
  kacaDepan.rotation.x = -0.14;
  kotak(bodi, 0.62, 0.03, 0.03, gelap, -0.42, 1.82, 3.35).rotation.z = 0.08;
  kotak(bodi, 0.62, 0.03, 0.03, gelap, 0.42, 1.82, 3.35).rotation.z = -0.08;

  // Gril radiator krom modern + emblem + lampu proyektor LED + plat nomor
  kotak(bodi, 1.46, 0.48, 0.08, 0x11151b, 0, 1.24, 3.38);
  for (let gi = -2; gi <= 2; gi++) {
    kotak(bodi, 1.38, 0.032, 0.04, krom, 0, 1.24 + gi * 0.085, 3.42);
  }
  kotak(bodi, 0.22, 0.12, 0.05, krom, 0, 1.32, 3.44);
  const lampuDepan = [];
  const sorotDepan = [];
  const matDepan = new THREE.MeshLambertMaterial({ color: 0xf8fbff, emissive: 0x3b4858 });
  for (const sx of [-0.90, 0.90]) {
    kotak(bodi, 0.38, 0.20, 0.08, gelap, sx, 1.02, 3.38);
    const ld = benda(bodi, new THREE.BoxGeometry(0.32, 0.14, 0.06), matDepan, sx, 1.02, 3.41);
    lampuDepan.push(ld);
    kotak(bodi, 0.12, 0.14, 0.06, 0xf59e0b, sx + (sx > 0 ? 0.18 : -0.18), 1.02, 3.40, { emissive: 0xb45309 });
    const sorot = typeof buatBerkasVolumetrik === 'function'
      ? buatBerkasVolumetrik(THREE, bodi, { x: sx, y: 1.02, z: 3.45, radiusDekat: 0.14, radiusJauh: 1.15, panjang: 7.0, warna: 0xfff6d2, opacity: 0.22, kemiringan: 0.10 })
      : (() => {
          const k = kerucut(bodi, 0.95, 5.8, 12, 0xfff8cf, sx, 0.72, 6.2, { emissive: 0xfef3c7, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide });
          k.rotation.x = -Math.PI / 2 - 0.08;
          k.visible = false;
          return k;
        })();
    sorotDepan.push(sorot);
  }
  const lampuRem = [];
  const pendarRem = [];
  const matRem = new THREE.MeshLambertMaterial({ color: 0xe11d48, emissive: 0x3b080d });
  for (const sx of [-0.88, 0.88]) {
    kotak(bodi, 0.40, 0.16, 0.08, gelap, sx, 0.62, -3.56);
    const lr = benda(bodi, new THREE.BoxGeometry(0.32, 0.11, 0.06), matRem, sx, 0.62, -3.59);
    lampuRem.push(lr);
    const pr = typeof buatHaloRem === 'function'
      ? buatHaloRem(THREE, bodi, { x: sx, y: 0.62, z: -3.63, ukuran: 0.68, warna: 0xff223d, opacity: 0.75 })
      : (() => {
          const p = kerucut(bodi, 0.34, 1.05, 10, 0xff2b43, sx, 0.62, -4.10, { emissive: 0xff1e38, opacity: 0.20, depthWrite: false, side: THREE.DoubleSide });
          p.rotation.x = Math.PI / 2;
          p.visible = false;
          return p;
        })();
    pendarRem.push(pr);
  }
  if (typeof kanvas === 'function') {
    kanvas(bodi, 0.56, 0.13, '#11161c', (ctx, cw, ch) => {
      ctx.fillStyle = '#facc15'; ctx.font = 'bold 38px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('B 8804 COR', cw / 2, ch * 0.52);
    }, 0, 0.62, 3.63, [256, 64]);
    const platBlkg = kanvas(bodi, 0.56, 0.13, '#11161c', (ctx, cw, ch) => {
      ctx.fillStyle = '#facc15'; ctx.font = 'bold 38px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('B 8804 COR', cw / 2, ch * 0.52);
    }, 0, 0.58, -3.59, [256, 64]);
    platBlkg.rotation.y = Math.PI;
  }

  // Lampu penanda atap, garis bodi, dan lengkung spakbor depan
  for (let mi = -2; mi <= 2; mi++) {
    kotak(bodi, 0.11, 0.05, 0.05, 0xf59e0b, mi * 0.34, 2.72, 3.30, { emissive: 0xb45309 });
  }
  for (const sx of [-1.15, 1.15]) {
    kotak(bodi, 0.03, 0.10, 1.78, oranye, sx, 1.02, 2.42); // strip bawah kabin
    const lengkung = cincin(bodi, 0.58, 0.07, 6, 16, kuning, sx * 0.99, 0.52, 2.24, Math.PI);
    lengkung.rotation.y = Math.PI / 2;
    // Dua anak tangga baja berlubang menuju pintu kabin
    kotak(bodi, 0.34, 0.05, 0.66, abuBaja, sx * 1.02, 0.34, 2.42);
    kotak(bodi, 0.30, 0.05, 0.60, abuBaja, sx * 1.00, 0.62, 2.42);
  }
  // Lampu rotator kuning konstruksi & klakson angin di atap kabin
  kotak(bodi, 0.96, 0.08, 0.24, gelap, 0, 2.75, 2.55);
  const rotatorKiri = tabung(bodi, 0.09, 0.11, 0.16, 10, 0xf59e0b, -0.34, 2.86, 2.55, { emissive: 0xd97706 });
  const rotatorKanan = tabung(bodi, 0.09, 0.11, 0.16, 10, 0xf59e0b, 0.34, 2.86, 2.55, { emissive: 0xd97706 });
  tabung(bodi, 0.04, 0.07, 0.34, 8, krom, 0.68, 2.78, 2.68).rotation.x = Math.PI / 2;

  // Knalpot vertikal krom di belakang kabin + api turbo
  tabung(bodi, 0.065, 0.065, 2.15, 10, krom, -1.06, 1.88, 1.38);
  const apiKnalpot = kerucut(bodi, 0.09, 0.55, 8, 0x38bdf8, -1.06, 3.22, 1.38, { emissive: 0x0ea5e9, opacity: 0.82, depthWrite: false });
  apiKnalpot.visible = false;

  // 3. Interior kabin lengkap (dasbor, spidometer, setir berputar, tuas, & 2 kursi)
  kotak(bodi, 2.04, 0.34, 0.44, interior, 0, 1.50, 2.98);
  kotak(bodi, 0.42, 0.14, 0.05, 0x38bdf8, -0.68, 1.56, 2.76, { emissive: 0x0284c7 });
  kotak(bodi, 0.36, 0.16, 0.05, 0x22c55e, 0.02, 1.56, 2.76, { emissive: 0x15803d }); // panel kontrol molen
  const batangSetir = tabung(bodi, 0.032, 0.038, 0.36, 8, gelap, -0.68, 1.48, 2.74);
  batangSetir.rotation.x = Math.PI / 2 - 0.55;
  const setirGrup = new THREE.Group();
  setirGrup.position.set(-0.68, 1.62, 2.62);
  setirGrup.rotation.x = 0.62;
  cincin(setirGrup, 0.18, 0.024, 8, 18, gelap, 0, 0, 0);
  kotak(setirGrup, 0.32, 0.03, 0.022, perak, 0, 0, 0);
  kotak(setirGrup, 0.036, 0.14, 0.022, perak, 0, -0.07, 0);
  bodi.add(setirGrup);
  // Jok bench 3 orang (supir + 2 kru): kru ketiga duduk terlihat di tengah,
  // bukan disembunyikan di belakang kursi penumpang.
  kotak(bodi, 2.02, 0.10, 0.54, interior, 0, 0.97, 2.28); // rangka bawah bench
  for (const sx of [-0.68, 0, 0.68]) {
    kotak(bodi, 0.60, 0.15, 0.52, jok, sx, 1.07, 2.28);
    kotak(bodi, 0.58, 0.62, 0.12, jok, sx, 1.43, 2.02).rotation.x = -0.10;
    kotak(bodi, 0.26, 0.16, 0.09, gelap, sx, 1.81, 1.98);
    kotak(bodi, 0.05, 0.55, 0.02, 0x111827, sx - 0.20, 1.42, 2.10).rotation.z = 0.35; // sabuk pengaman
  }

  // 4. Dua pintu kabin truk berengsel fungsional (membuka & menutup bersama jendela, gagang, tangga pijakan, & spion)
  const buatPintuKabin = (sisi) => {
    // sisi = -1 (pintu kanan/pengemudi -X), +1 (pintu kiri/penumpang +X)
    const engsel = new THREE.Group();
    engsel.position.set(sisi * 1.13, 0, 3.16);
    bodi.add(engsel);

    // Panel pintu bawah + strip putih + gagang pintu krom + pijakan naik kabin
    kotak(engsel, 0.09, 0.88, 1.44, kuning, 0, 1.34, -0.72);
    kotak(engsel, 0.03, 0.12, 1.42, putih, sisi * 0.045, 1.34, -0.72);
    kotak(engsel, 0.04, 0.045, 0.16, krom, sisi * 0.055, 1.44, -1.24);
    kotak(engsel, 0.02, 0.05, 1.30, gelap, sisi * 0.05, 1.78, -0.72); // garis jendela bawah
    if (typeof kanvas === 'function') {
      const logoPintu = kanvas(engsel, 0.92, 0.30, '#f59e0b', (ctx, cw, ch) => {
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('CV KARYA', cw / 2, ch * 0.34);
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('KONSTRUKSI', cw / 2, ch * 0.72);
      }, sisi * 0.055, 1.18, -0.72, [256, 84]);
      logoPintu.rotation.y = sisi > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    kotak(engsel, 0.04, 0.78, 1.34, interior, -sisi * 0.04, 1.34, -0.72);
    // Bingkai jendela pintu + kaca jendela samping
    kotak(engsel, 0.08, 0.08, 1.42, kuning, 0, 2.58, -0.72);
    kotak(engsel, 0.08, 0.82, 0.09, kuning, 0, 2.18, -1.39);
    kotak(engsel, 0.04, 0.76, 1.24, 0x93c5fd, 0, 2.18, -0.72, kacaOpt);
    // Pijakan kaki besi naik truk + pegangan tangan
    kotak(engsel, 0.14, 0.05, 0.62, perak, sisi * 0.06, 0.68, -0.74);
    tabung(engsel, 0.018, 0.018, 0.56, 6, krom, sisi * 0.065, 1.88, -1.34);
    // Spion truk besar bertangkai ganda (ikut berayun saat pintu dibuka)
    for (const dy of [1.82, 2.34]) {
      kotak(engsel, 0.22, 0.025, 0.025, gelap, sisi * 0.14, dy, -0.14);
    }
    kotak(engsel, 0.06, 0.46, 0.16, gelap, sisi * 0.24, 2.08, -0.14);
    kotak(engsel, 0.015, 0.40, 0.12, 0xdbeafe, sisi * 0.24, 2.08, -0.225);

    return {
      engsel,
      arah: -sisi, // kanan (-1) buka ke +rotY; kiri (+1) buka ke -rotY
      progres: 0,
      target: 0,
      sudutMaks: 1.08
    };
  };
  const pintu = {
    kanan: buatPintuKabin(-1),
    kiri: buatPintuKabin(1)
  };

  // 5. Sub-rangka molen, tangki air cuci, DRUM MOLEN BERPUTAR bermotif spiral, hopper & talang cor belakang!
  // Tangki air silinder perak di belakang kabin
  tabung(bodi, 0.30, 0.30, 1.52, 18, perak, 0, 1.88, 1.12).rotation.z = Math.PI / 2;
  for (const tx of [-0.52, 0, 0.52]) {
    cincin(bodi, 0.305, 0.025, 6, 18, gelap, tx, 1.88, 1.12).rotation.y = Math.PI / 2; // ikat tangki air
  }
  kotak(bodi, 0.10, 0.34, 0.05, 0x38bdf8, 0.78, 1.88, 1.12, { emissive: 0x0369a1 }); // kaca pengukur air
  tabung(bodi, 0.035, 0.035, 0.90, 8, abuBaja, 0.62, 1.45, 1.12); // pipa air ke drum
  kotak(bodi, 1.24, 0.92, 0.28, abuBaja, 0, 1.12, 1.06); // pedestal penyangga depan drum
  // Rangka A-frame penyangga roller belakang
  for (const sx of [-0.68, 0.68]) {
    kotak(bodi, 0.14, 1.48, 0.22, abuBaja, sx, 1.38, -2.62);
  }
  kotak(bodi, 1.56, 0.16, 0.28, abuBaja, 0, 2.08, -2.62);
  for (const sx of [-0.58, 0.58]) {
    const roller = tabung(bodi, 0.17, 0.17, 0.20, 14, gelap, sx, 1.98, -2.62);
    roller.rotation.z = Math.PI / 2;
    tabung(bodi, 0.06, 0.06, 0.24, 8, perak, sx, 1.98, -2.62).rotation.z = Math.PI / 2;
  }
  // Motor hidrolik pemutar drum di leher depan + selang
  tabung(bodi, 0.20, 0.20, 0.42, 12, abuBaja, 0, 2.02, 1.30).rotation.x = Math.PI / 2;
  kotak(bodi, 0.30, 0.34, 0.30, gelap, 0.52, 1.55, 1.22);
  tabung(bodi, 0.03, 0.03, 0.85, 6, gelap, 0.34, 1.78, 1.26).rotation.z = 0.7;

  // Poros kemiringan drum molen (miring ke atas arah belakang -Z seperti truk molen asli!)
  const dudukanDrum = new THREE.Group();
  dudukanDrum.position.set(0, 1.78, -0.82);
  dudukanDrum.rotation.x = -0.22;
  bodi.add(dudukanDrum);

  const drumMolen = new THREE.Group();
  dudukanDrum.add(drumMolen);

  // Badan drum hasil bubut (lathe) satu kulit mulus: leher depan kecil ->
  // kerucut depan -> perut silinder -> kerucut belakang -> mulut cor.
  // Profil [jari-jari, posisi sumbu] dari mulut belakang ke leher depan.
  const profilDrum = [
    [0.50, -2.18], [0.56, -2.05], [0.78, -1.62], [0.98, -1.12],
    [1.06, -0.62], [1.08, 0.10], [1.06, 0.72], [0.94, 1.28],
    [0.72, 1.74], [0.50, 2.02], [0.42, 2.16]
  ].map(([r, z]) => new THREE.Vector2(r, z));
  const badanDrum = benda(drumMolen, new THREE.LatheGeometry(profilDrum, 30),
    new THREE.MeshLambertMaterial({ color: kuning }), 0, 0, 0);
  badanDrum.rotation.x = Math.PI / 2; // sumbu lathe Y -> sumbu truk Z
  // Pita warna oranye di kerucut belakang + pita putih di perut
  const pitaBlkg = tabung(drumMolen, 0.86, 0.68, 0.52, 28, oranye, 0, 0, -1.62);
  pitaBlkg.rotation.x = Math.PI / 2;
  const pitaPutih = tabung(drumMolen, 1.085, 1.085, 0.30, 28, putih, 0, 0, 0.42);
  pitaPutih.rotation.x = Math.PI / 2;
  // Cincin baja rel roller drum + cincin penguat perut
  cincin(drumMolen, 0.84, 0.055, 8, 28, perak, 0, 0, -1.62);
  cincin(drumMolen, 1.085, 0.035, 8, 28, abuBaja, 0, 0, -0.58);
  cincin(drumMolen, 1.045, 0.035, 8, 28, abuBaja, 0, 0, 0.98);
  // Spiral sirip tipis mengikuti kulit drum agar putaran terbaca jelas
  for (let sp = 0; sp < 22; sp++) {
    const tSp = sp / 21;
    const ang = tSp * Math.PI * 3.2;
    const zSp = 1.55 - tSp * 3.15;
    const rSp = zSp > 0.9 ? 1.02 - (zSp - 0.9) * 0.42
      : (zSp < -0.7 ? 1.06 - (-0.7 - zSp) * 0.34 : 1.085);
    const sirip = kotak(drumMolen, 0.30, 0.035, 0.16, sp % 2 === 0 ? putih : 0x1e293b,
      Math.cos(ang) * rSp, Math.sin(ang) * rSp, zSp);
    sirip.rotation.z = ang + Math.PI / 2;
    sirip.rotation.y = 0.5;
  }
  // Lubang inspeksi (manhole) berengsel + baut keliling di perut drum
  const hatch = tabung(drumMolen, 0.30, 0.30, 0.07, 18, abuBaja, 0, 1.06, 0.10);
  for (let bi = 0; bi < 8; bi++) {
    const ba = (bi / 8) * Math.PI * 2;
    tabung(drumMolen, 0.028, 0.028, 0.05, 6, perak, Math.cos(ba) * 0.25, 1.10, 0.10 + Math.sin(ba) * 0.25);
  }
  kotak(drumMolen, 0.20, 0.05, 0.08, gelap, 0, 1.12, 0.10); // gagang hatch
  // Bercak adukan semen kering menempel di kulit drum
  for (const [bx, by, bz, br] of [[0.72, 0.78, -0.9, 0.20], [-0.95, 0.45, 0.55, 0.16], [0.45, -0.96, 0.9, 0.18], [-0.62, -0.82, -1.35, 0.14]]) {
    const bercak = tabung(drumMolen, br, br * 1.15, 0.03, 10, 0x9a958c, bx, by, bz);
    bercak.rotation.z = Math.atan2(by, bx) - Math.PI / 2;
    bercak.rotation.x = Math.PI / 2;
  }
  // Mulut drum + cincin penahan + isi adukan beton abu-abu basah
  cincin(drumMolen, 0.52, 0.05, 8, 24, abuBaja, 0, 0, -2.16);
  const adukan = tabung(drumMolen, 0.46, 0.46, 0.12, 20, 0x8d9299, 0, 0, -2.12);
  adukan.rotation.x = Math.PI / 2;

  // Corong isi (charging hopper) baja terbuka berbingkai di mulut drum,
  // ditopang strut ke rangka belakang; bukan kerucut hitam melayang.
  const hopperGrup = new THREE.Group();
  hopperGrup.position.set(0, 2.62, -3.02);
  hopperGrup.rotation.x = 0.22; // sejajar sumbu drum yang miring
  bodi.add(hopperGrup);
  const corong = benda(hopperGrup, new THREE.CylinderGeometry(0.54, 0.30, 0.62, 20, 1, true),
    new THREE.MeshLambertMaterial({ color: 0x475569, side: THREE.DoubleSide }), 0, 0, 0);
  cincin(hopperGrup, 0.54, 0.035, 8, 24, kuning, 0, 0.31, 0).rotation.x = Math.PI / 2;
  cincin(hopperGrup, 0.31, 0.04, 8, 20, abuBaja, 0, -0.30, 0).rotation.x = Math.PI / 2;
  const isiCorong = tabung(hopperGrup, 0.40, 0.28, 0.10, 16, 0x8d9299, 0, 0.16, 0); // sisa adukan
  for (const sx of [-0.52, 0.52]) {
    const strut = kotak(bodi, 0.07, 1.05, 0.07, abuBaja, sx, 2.18, -2.86);
    strut.rotation.z = sx > 0 ? 0.28 : -0.28;
    kotak(bodi, 0.07, 0.07, 0.62, abuBaja, sx * 0.92, 2.62, -2.78);
  }
  // Talang pengecoran (discharge chute) berporos + ram hidrolik + talang sambungan terlipat di samping
  const talangCor = new THREE.Group();
  talangCor.position.set(0, 1.92, -3.18);
  bodi.add(talangCor);
  tabung(talangCor, 0.13, 0.13, 0.30, 12, abuBaja, 0, 0, 0); // poros putar talang
  const dasarTalang = kotak(talangCor, 0.44, 0.05, 1.30, perak, 0, -0.34, -0.52);
  dasarTalang.rotation.x = 0.42;
  for (const sx of [-0.22, 0.22]) {
    const dindingTalang = kotak(talangCor, 0.04, 0.20, 1.30, kuning, sx, -0.27, -0.52);
    dindingTalang.rotation.x = 0.42;
  }
  kotak(talangCor, 0.40, 0.04, 0.30, 0x8d9299, 0, -0.52, -0.98).rotation.x = 0.42; // sisa beton di ujung
  const ramHidrolik = tabung(bodi, 0.045, 0.045, 0.85, 8, krom, 0.34, 2.05, -2.86);
  ramHidrolik.rotation.x = 0.85;
  tabung(bodi, 0.065, 0.065, 0.42, 8, gelap, 0.34, 2.28, -2.70).rotation.x = 0.85;
  // Talang sambungan cadangan terikat di sisi kanan rangka
  kotak(bodi, 0.34, 0.05, 1.55, perak, 1.08, 1.28, -2.30);
  for (const sx of [0.92, 1.24]) kotak(bodi, 0.04, 0.16, 1.55, abuBaja, sx, 1.34, -2.30);
  for (const zz of [-2.85, -1.75]) kotak(bodi, 0.40, 0.05, 0.08, gelap, 1.08, 1.42, zz); // tali pengikat
  // Platform inspeksi belakang + pagar pengaman di samping hopper
  kotak(bodi, 0.85, 0.05, 0.70, abuBaja, -0.78, 2.42, -2.95);
  for (const px of [-1.16, -0.42]) tabung(bodi, 0.025, 0.025, 0.62, 6, kuning, px, 2.74, -3.26);
  kotak(bodi, 0.78, 0.04, 0.04, kuning, -0.79, 3.04, -3.26);
  // Tangga inspeksi belakang
  for (const sx of [0.84, 1.14]) kotak(bodi, 0.04, 2.10, 0.04, perak, sx, 1.68, -2.92);
  for (let ay = 0.85; ay <= 2.55; ay += 0.32) {
    kotak(bodi, 0.30, 0.03, 0.03, perak, 0.99, ay, -2.92);
  }

  // Tulisan identitas KARYA KONSTRUKSI di kanan-kiri tangki/samping
  if (typeof kanvas === 'function') {
    for (const sx of [-1, 1]) {
      const pNama = kanvas(bodi, 1.30, 0.24, '#1e293b', (ctx, cw, ch) => {
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('MOLEN COR', cw / 2, ch / 2);
      }, sx * 1.16, 1.08, 2.44, [256, 48]);
      pNama.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  // 6. 6 Roda truk besar (2 depan dapat berbelok + 4 tandem belakang) berputar penuh
  const radiusRoda = 0.50;
  const rodaSemua = [];
  const rodaDepan = [];
  const porosZ = [2.24, -1.04, -2.26];
  for (let zi = 0; zi < porosZ.length; zi++) {
    const sz = porosZ[zi];
    const depan = zi === 0;
    for (const sx of [-1.04, 1.04]) {
      const porosBelok = new THREE.Group();
      porosBelok.position.set(sx, radiusRoda, sz);
      g.add(porosBelok);

      const rodaSpin = new THREE.Group();
      porosBelok.add(rodaSpin);
      const lebarBan = depan ? 0.30 : 0.42;
      // Ban belakang ganda (dual tire) seperti truk molen asli
      const offsetBan = depan ? [0] : [-0.13, 0.13];
      for (const ox of offsetBan) {
        tabung(rodaSpin, radiusRoda, radiusRoda, depan ? lebarBan : 0.24, 22, 0x161a20, ox, 0, 0).rotation.z = Math.PI / 2;
        const dinding = cincin(rodaSpin, radiusRoda * 0.80, 0.085, 6, 22, 0x111418, ox, 0, 0);
        dinding.rotation.y = Math.PI / 2;
      }
      // Blok alur tapak keliling ban
      for (let ti = 0; ti < 16; ti++) {
        const ta = (ti / 16) * Math.PI * 2;
        const blok = kotak(rodaSpin, lebarBan * 0.92, 0.045, 0.13, 0x0d1013,
          0, Math.sin(ta) * (radiusRoda - 0.01), Math.cos(ta) * (radiusRoda - 0.01));
        blok.rotation.x = -ta;
      }
      // Velg baja cekung berlubang + hub kecil + 8 mur roda
      const sisiLuar = sx > 0 ? 1 : -1;
      tabung(rodaSpin, 0.27, 0.27, lebarBan * 0.72, 18, 0xb6bfc9, 0, 0, 0).rotation.z = Math.PI / 2;
      tabung(rodaSpin, 0.20, 0.23, 0.06, 18, 0x8b95a1, sisiLuar * lebarBan * 0.38, 0, 0).rotation.z = Math.PI / 2;
      for (let li = 0; li < 6; li++) {
        const la = (li / 6) * Math.PI * 2;
        tabung(rodaSpin, 0.045, 0.045, 0.05, 8, gelap,
          sisiLuar * lebarBan * 0.42, Math.sin(la) * 0.155, Math.cos(la) * 0.155).rotation.z = Math.PI / 2;
      }
      tabung(rodaSpin, 0.10, 0.10, lebarBan + 0.04, 10, abuBaja, 0, 0, 0).rotation.z = Math.PI / 2;
      for (let ni = 0; ni < 8; ni++) {
        const na = (ni / 8) * Math.PI * 2;
        tabung(rodaSpin, 0.026, 0.026, 0.05, 6, perak,
          sisiLuar * (lebarBan * 0.5 + 0.01), Math.sin(na) * 0.085, Math.cos(na) * 0.085).rotation.z = Math.PI / 2;
      }

      const entriRoda = { belok: porosBelok, spin: rodaSpin, depan, sisiX: sx };
      rodaSemua.push(entriRoda);
      if (depan) rodaDepan.push(entriRoda);
    }
  }

  g.userData.nama = 'Mobil Molen Pengecoran';
  g.userData.molen = {
    bodi,
    drumMolen,
    talangCor,
    rotator: [rotatorKiri, rotatorKanan],
    kecepatanDrum: 0.9,
    sedangCor: false
  };
  g.userData.kendaraan = {
    jenis: 'mobil',
    subJenis: 'mobil_molen',
    bodi,
    pintu,
    rodaSemua,
    rodaDepan,
    stir: setirGrup,
    lampuRem,
    pendarRem,
    lampuDepan,
    sorotDepan,
    knalpotApi: [apiKnalpot],
    drumMolen,
    talangCor,
    rotatorMolen: [rotatorKiri, rotatorKanan],
    ujungKnalpot: { x: -1.06, y: 2.95, z: 1.38 },
    titikRodaJejak: [
      { x: -1.04, z: -2.26, lebar: 0.42 },
      { x: 1.04, z: -2.26, lebar: 0.42 }
    ],
    kursiSupir: { x: -0.68, y: 1.04, z: 2.36 },
    kursiPenumpang: [
      { x: 0, y: 1.04, z: 2.36 },
      { x: 0.68, y: 1.04, z: 2.36 }
    ],
    skalaSupir: 0.56,
    offsetAmbang: 1.72,
    ambangZ: 2.36,
    panjang: 7.35,
    lebar: 2.40,
    tinggi: 3.10,
    panjangSumbu: 4.10,
    lebarSumbu: 2.08,
    radiusRoda,
    massa: 6800,
    putaranRoda: 0,
    putaranRodaDepan: 0,
    putaranDrum: 0,
    sudutWheelie: 0,
    rollJatuh: 0,
    sudutStir: 0,
    kecepatan: 0,
    turbo: false
  };
}, { tipe: 'kendaraan' });

