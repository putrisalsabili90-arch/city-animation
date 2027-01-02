// Properti tiang lampu penerangan jalan umum (PJU) LED otonom untuk jalan
// & parkir. Identifikasi queue anti-templating: sensor fotosel membaca
// gelap lalu menyalakan LED sendiri, modul LED membuang panas lewat sirip
// heatsink dan cahayanya dipotong perisai anti-silau agar tidak menyilaukan
// pengemudi, teknisi membuka pintu servis berkunci segitiga di pangkal
// tiang untuk MCB/driver, kabel datang dari tanah dan rangka ditanahkan.
// Berkas sorot, pendar aspal, dan PointLight otonom malam dipertahankan.
tambahProperti('tiangLampu', (g, opsi, { THREE, benda, kotak, tabung, bola, kerucut, kanvas }) => {
  const duaLengan = !!opsi.duaLengan;
  const tinggi = opsi.tinggi || 5.2;
  const besi = opsi.warna || 0x2a3138;
  const besiGelap = 0x1c2126;
  const beton = 0x8e959c;

  // Pipa baja di antara dua titik lokal (lengan lengkung, batang tarik,
  // kabel pentanahan): sumbu tabung Y diputar mengikuti arah ruasnya.
  const pipaAntara = (x1, y1, z1, x2, y2, z2, r, warna) => {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const panjang = Math.hypot(dx, dy, dz);
    const pipa = tabung(g, r, r, panjang, 8, warna,
      (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    pipa.rotation.z = Math.atan2(-dx, dy);
    pipa.rotation.x = Math.atan2(dz, Math.hypot(dx, dy));
    return pipa;
  };

  // --- Pondasi: umpak beton tirus berputar 45 derajat, pelat dasar baja,
  // baut angkur ber-ring + mur segi enam di empat sudut pelat.
  const umpak = tabung(g, 0.27, 0.32, 0.34, 4, beton, 0, 0.17, 0);
  umpak.rotation.y = Math.PI / 4;
  kotak(g, 0.40, 0.05, 0.40, besiGelap, 0, 0.365, 0);
  const bautAngkurPju = new THREE.Group(); g.add(bautAngkurPju);
  for (const bx of [-0.14, 0.14]) {
    for (const bz of [-0.14, 0.14]) {
      tabung(bautAngkurPju, 0.035, 0.035, 0.012, 12, 0x9aa5ae, bx, 0.396, bz); // ring
      tabung(bautAngkurPju, 0.026, 0.026, 0.035, 6, 0xcfd6dc, bx, 0.42, bz); // mur
      tabung(bautAngkurPju, 0.013, 0.013, 0.075, 6, 0x7d8894, bx, 0.43, bz); // ujung ulir
    }
  }
  // Saluran kabel tanah masuk dari belakang umpak: pipa PVC oranye
  // menyembul dari tanah lalu menekuk masuk ke pangkal tiang.
  const saluranKabelTanahPju = new THREE.Group(); g.add(saluranKabelTanahPju);
  const pipaTanah = tabung(saluranKabelTanahPju, 0.045, 0.045, 0.42, 10, 0xd97706, 0, 0.10, -0.34);
  pipaTanah.rotation.x = Math.PI / 2 - 0.35;
  bola(saluranKabelTanahPju, 0.052, 10, 8, 0xb45309, 0, 0.20, -0.20); // siku tekukan
  pipaAntara(0, 0.20, -0.20, 0, 0.34, -0.08, 0.042, 0xd97706);
  // Pentanahan rangka: batang tembaga tertancap di samping umpak, klem
  // kuningan, kabel hijau-kuning naik menempel belakang tiang ke pelat dasar.
  const pentanahanPju = new THREE.Group(); g.add(pentanahanPju);
  tabung(pentanahanPju, 0.016, 0.010, 0.34, 8, 0xb87333, 0.34, 0.10, -0.24);
  kotak(pentanahanPju, 0.07, 0.05, 0.07, 0xc9a227, 0.34, 0.29, -0.24); // klem
  pipaAntara(0.34, 0.30, -0.24, 0.16, 0.40, -0.16, 0.013, 0x16a34a);
  pipaAntara(0.16, 0.40, -0.16, 0.10, 0.52, -0.10, 0.013, 0xfacc15);

  // --- Tiang baja tirus + kerah pangkal tempat las keliling.
  tabung(g, 0.065, 0.105, tinggi, 12, besi, 0, tinggi * 0.5 + 0.38, 0);
  tabung(g, 0.115, 0.135, 0.16, 12, besiGelap, 0, 0.47, 0); // kerah pangkal
  const cincinLas = tabung(g, 0.108, 0.118, 0.035, 12, 0x39424c, 0, 0.565, 0);
  cincinLas.name = 'lasKerahPangkalPju';

  // --- Pintu servis melengkung mengikuti keliling tiang (tiga bilah
  // miring), engsel silinder di kiri, kunci segitiga teknisi di kanan:
  // di baliknya MCB + driver LED, bukan panel tempel datar.
  const pintuServisPju = new THREE.Group(); g.add(pintuServisPju);
  for (const bilah of [-1, 0, 1]) {
    const daun = kotak(pintuServisPju, 0.054, 0.38, 0.016, 0x39424c,
      bilah * 0.052, 0.94, bilah === 0 ? 0.100 : 0.085);
    daun.rotation.y = -bilah * 0.55;
  }
  for (const hy of [0.82, 1.06]) {
    tabung(pintuServisPju, 0.014, 0.014, 0.07, 8, 0x9aa5ae, -0.082, hy, 0.072); // engsel
  }
  const kunciSegitigaPju = kerucut(pintuServisPju, 0.026, 0.03, 3, 0xcfd6dc, 0.058, 0.94, 0.098);
  kunciSegitigaPju.rotation.x = Math.PI / 2;
  kunciSegitigaPju.rotation.z = Math.PI;
  // Label nomor tiang + peringatan tegangan menghadap jalan: teknisi dan
  // warga melapor kerusakan menyebut nomor ini.
  kotak(g, 0.24, 0.32, 0.018, 0xf8fafc, 0, 1.42, 0.092);
  const labelNomorPju = kanvas(g, 0.22, 0.30, '#f8fafc', (ctx, w, h) => {
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('PJU 07', w / 2, 38);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(w / 2, 66); ctx.lineTo(w / 2 + 34, 126);
    ctx.lineTo(w / 2 - 34, 126); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.font = 'bold 40px sans-serif';
    ctx.fillText('ϟ', w / 2, 118);
    ctx.font = 'bold 30px sans-serif'; ctx.fillText('220 V', w / 2, 162);
    ctx.font = '20px sans-serif'; ctx.fillStyle = '#475569';
    ctx.fillText('LAPOR GANGGUAN', w / 2, 188);
  }, 0, 1.42, 0.103, [256, 320]);
  labelNomorPju.name = 'labelNomorPju';
  // Pita reflektif kuning-hitam keliling tiang setinggi mata pengemudi
  // agar tiang terbaca saat lampu kendaraan menyapu tepi jalan.
  const pitaReflektifPju = tabung(g, 0.094, 0.097, 0.13, 12, 0xfacc15, 0, 2.05, 0);
  pitaReflektifPju.name = 'pitaReflektifPju';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const strip = kotak(g, 0.045, 0.13, 0.012, 0x111827,
      Math.sin(a) * 0.096, 2.05, Math.cos(a) * 0.096);
    strip.rotation.y = a;
    strip.rotation.z = 0.5;
  }

  // --- Kepala lampu: lengan leher angsa melengkung (ruas pipa mengikuti
  // busur), batang tarik dari mast puncak ke rumah lampu dengan turnbuckle,
  // rumah die-cast bersirip heatsink memanjang, enam lensa modul LED,
  // perisai anti-silau di ujung luar, fotosel twist-lock di atas rumah.
  const matLed = new THREE.MeshLambertMaterial({ color: 0xfff5d4, emissive: 0x262d38 });
  const geoPanelLed = new THREE.BoxGeometry(0.50, 0.025, 0.18);
  const berkas = [];
  const pendar = [];
  const posisiLokal = [];
  const pangkalY = tinggi + 0.25;

  // Mast puncak di atas sambungan lengan: titik tumpu batang tarik dan
  // penangkal burung bertengger di atas fotosel.
  tabung(g, 0.028, 0.045, 0.62, 10, besi, 0, pangkalY + 0.28, 0);
  bola(g, 0.045, 10, 8, besiGelap, 0, pangkalY + 0.61, 0);

  const pasangLengan = (arah) => {
    // Lengan leher angsa: busur kuadrat dari tiang naik lalu mendatar
    // menuju rumah lampu, bukan balok lurus berpenyangga bracket.
    const lenganLeherAngsaPju = new THREE.Group(); g.add(lenganLeherAngsaPju);
    let px = 0, py = pangkalY - 0.28;
    for (let k = 1; k <= 7; k++) {
      const t = k / 7;
      const qx = arah * 0.78 * t;
      const qy = (1 - t) * (1 - t) * (pangkalY - 0.28)
        + 2 * (1 - t) * t * (pangkalY + 0.30) + t * t * (pangkalY + 0.30);
      const ruas = pipaAntara(px, py, 0, qx, qy, 0, 0.042 - t * 0.010, besi);
      ruas.name = 'lenganLeherAngsaPju';
      lenganLeherAngsaPju.add(ruas);
      px = qx; py = qy;
    }
    // Batang tarik baja dari mast puncak ke pangkal rumah lampu +
    // turnbuckle penyetel tegangan di tengah bentang.
    const batangTarikPju = pipaAntara(0, pangkalY + 0.56, 0,
      arah * 0.72, pangkalY + 0.36, 0, 0.011, 0x9aa5ae);
    batangTarikPju.name = 'batangTarikPju';
    const turnbuckle = tabung(g, 0.024, 0.024, 0.11, 6, 0xcfd6dc,
      arah * 0.36, pangkalY + 0.46, 0);
    turnbuckle.rotation.z = arah * (Math.PI / 2 - 0.27);
    turnbuckle.name = 'turnbuckleBatangTarikPju';

    // Rumah lampu die-cast miring sedikit mengikuti arah sorot jalan.
    const rumah = new THREE.Group();
    rumah.position.set(arah * 0.98, pangkalY + 0.30, 0);
    rumah.rotation.z = -arah * 0.05;
    g.add(rumah);
    kotak(rumah, 0.62, 0.085, 0.26, besi, 0, 0, 0);
    const hidung = kotak(rumah, 0.14, 0.06, 0.22, besi, arah * 0.36, -0.012, 0);
    hidung.rotation.z = -arah * 0.18; // ujung luar meruncing turun
    // Sirip heatsink memanjang searah aliran udara di punggung rumah:
    // panas modul LED dibuang ke atas, bukan panel dekorasi.
    const siripPendinginLedPju = new THREE.Group(); rumah.add(siripPendinginLedPju);
    for (let s = -2; s <= 2; s++) {
      kotak(siripPendinginLedPju, 0.52, 0.055, 0.018, besiGelap, -arah * 0.02, 0.068, s * 0.045);
    }
    // Fotosel twist-lock di atas rumah dekat pangkal: kubah sensor
    // membaca gelap/terang langit untuk nyala otonom.
    const sensorFotocellPju = new THREE.Group(); rumah.add(sensorFotocellPju);
    sensorFotocellPju.position.set(-arah * 0.20, 0.075, 0);
    tabung(sensorFotocellPju, 0.038, 0.045, 0.035, 12, 0x111827, 0, 0.018, 0);
    const kubahFotosel = bola(sensorFotocellPju, 0.036, 12, 8, 0x334155, 0, 0.052, 0);
    kubahFotosel.scale.y = 0.72;
    // Panel + enam lensa modul LED berkubah kecil di muka bawah.
    benda(rumah, geoPanelLed, matLed, 0, -0.052, 0);
    const lensaModulLedPju = new THREE.Group(); rumah.add(lensaModulLedPju);
    for (const lx of [-0.17, 0, 0.17]) {
      for (const lz of [-0.055, 0.055]) {
        const lensa = bola(lensaModulLedPju, 0.037, 10, 8, matLed, lx, -0.062, lz);
        lensa.scale.y = 0.45;
      }
    }
    // Perisai anti-silau (cutoff shield) di ujung luar + bibir tetes air
    // keliling muka bawah agar sorot jatuh ke jalan, tidak ke mata.
    const perisaiSilauPju = kotak(rumah, 0.03, 0.13, 0.27, besiGelap, arah * 0.335, -0.055, 0);
    perisaiSilauPju.rotation.z = arah * 0.22;
    perisaiSilauPju.name = 'perisaiSilauPju';
    for (const sz of [-1, 1]) {
      kotak(rumah, 0.58, 0.045, 0.02, besiGelap, 0, -0.058, sz * 0.125);
    }
    posisiLokal.push({ x: arah * 1.05, y: pangkalY - 0.10, z: 0 });

    if (typeof buatBerkasVolumetrik === 'function') {
      const b = buatBerkasVolumetrik(THREE, g, {
        x: arah * 0.98,
        y: pangkalY + 0.19,
        z: 0,
        radiusDekat: 0.14,
        radiusJauh: 2.15,
        panjang: tinggi - 0.15,
        warna: 0xffe4ad,
        opacity: 0.105,
        kemiringan: Math.PI / 2
      });
      berkas.push(b);
    }
    if (typeof buatPendarTanahOtonom === 'function') {
      const pd = buatPendarTanahOtonom(THREE, g, {
        x: arah * 1.45,
        y: 0.045,
        z: 0,
        lebar: 4.2,
        panjang: 4.2,
        warna: 0xffd98e,
        opacity: 0.09
      });
      pendar.push(pd);
    }
  };

  pasangLengan(1);
  if (duaLengan) pasangLengan(-1);

  if (typeof daftarkanLampuOtonom === 'function') {
    daftarkanLampuOtonom({
      tipe: 'jalan',
      grup: g,
      posisiLokal,
      panelMaterial: [matLed],
      berkas,
      pendar,
      warnaNyala: 0xffe4a3,
      warnaSore: 0xffcb74,
      warnaMati: 0x262d38,
      warnaCahaya: 0xffdca3,
      jarak: 18,
      intensitasMalam: 1.25,
      intensitasSore: 0.60
    });
  }
});
