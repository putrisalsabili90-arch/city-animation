// Properti Bangku Taman (properti/fasilitas/bangku_taman.js)
// Identifikasi queue anti-templating: bangku publik untuk duduk lama di
// taman/lapangan/plaza — punggung ditopang sandaran miring berlumbar,
// sandaran tangan kayu membantu lansia bangkit (besi cor panas dijemur),
// bilah dudukan bercelah agar air hujan mengalir turun bukan menggenang,
// tepi depan membulat agar tidak menekan paha, rangka besi cor ber-scroll
// diangkur ke paving agar tidak digeser/dicuri, pembagi tengah menjadi
// pegangan bangkit sekaligus mencegah bangku dipakai tiduran memanjang.
// Blok helper seragam (bautHS + lisHS chamfer) dihapus.
tambahProperti('bangkuTaman', (g, opsi, { THREE, kotak, tabung, bola, cincin, kanvas }) => {
  const kayu = opsi.warnaKayu ?? 0x8f5d38;
  const besi = opsi.warnaBesi ?? 0x1e293b;
  const w = opsi.w ?? 2.0;
  const gelap = (warna, f) => new THREE.Color(warna).multiplyScalar(f).getHex();
  const kayuGelap = gelap(kayu, 0.68);
  const kayuTerang = gelap(kayu, 1.18);
  const baja = 0x9aa5ae;
  const xRangka = w / 2 - 0.20;

  // Pipa besi cor di antara dua titik pada bidang sisi (x tetap):
  // kaki miring, tiang sandaran, dan lengkung sandaran tangan.
  const pipaSisi = (induk, x, y1, z1, y2, z2, r, warna) => {
    const pipa = tabung(induk, r, r, Math.hypot(y2 - y1, z2 - z1), 10, warna,
      x, (y1 + y2) / 2, (z1 + z2) / 2);
    pipa.rotation.x = Math.atan2(z2 - z1, y2 - y1);
    return pipa;
  };
  // Tabung memanjang sumbu X (tepi membulat bilah, palang anti-goyang).
  const pipaMendatar = (induk, panjang, r, warna, x, y, z) => {
    const pipa = tabung(induk, r, r, panjang, 12, warna, x, y, z);
    pipa.rotation.z = -Math.PI / 2;
    return pipa;
  };

  // --- Rangka besi cor dua sisi: kaki depan miring, kaki belakang
  // berlanjut jadi tiang sandaran, scroll cor di antara kaki, bantalan
  // sandaran tangan kayu di atas lengkung besi.
  const rangkaBesiCorBangku = new THREE.Group(); g.add(rangkaBesiCorBangku);
  for (const sx of [-xRangka, xRangka]) {
    // Alas kaki memanjang depan-belakang + bantalan + angkur paving:
    // bangku taman diangkur baut tanam agar tidak digeser/diangkat.
    kotak(rangkaBesiCorBangku, 0.09, 0.05, 0.64, besi, sx, 0.025, -0.01);
    const angkurPavingBangku = new THREE.Group(); rangkaBesiCorBangku.add(angkurPavingBangku);
    for (const az of [0.24, -0.26]) {
      tabung(angkurPavingBangku, 0.058, 0.064, 0.03, 12, gelap(besi, 1.25), sx, 0.045, az);
      const kepalaAngkur = bola(angkurPavingBangku, 0.024, 10, 8, baja, sx, 0.062, az);
      kepalaAngkur.scale.y = 0.55;
    }
    pipaSisi(rangkaBesiCorBangku, sx, 0.04, 0.24, 0.45, 0.19, 0.036, besi); // kaki depan
    pipaSisi(rangkaBesiCorBangku, sx, 0.04, -0.27, 0.45, -0.22, 0.036, besi); // kaki belakang
    pipaSisi(rangkaBesiCorBangku, sx, 0.45, -0.22, 0.94, -0.35, 0.034, besi); // tiang sandaran
    kotak(rangkaBesiCorBangku, 0.07, 0.05, 0.54, besi, sx, 0.42, -0.01); // penopang bilah dudukan
    // Scroll cor klasik di antara kaki: ciri rangka bangku taman,
    // sekaligus pengaku diagonal agar rangka tidak melintir.
    const gulunganScrollBangku = cincin(rangkaBesiCorBangku, 0.105, 0.017, 8, 20, besi, sx, 0.24, -0.01, Math.PI * 1.55);
    gulunganScrollBangku.rotation.set(0, Math.PI / 2, 0.7);
    bola(rangkaBesiCorBangku, 0.026, 10, 8, besi, sx, 0.24, -0.01); // pusar scroll
    // Sandaran tangan: lengkung besi dari tiang sandaran turun ke kaki
    // depan, dibantali kayu agar tidak panas/keras di siku.
    pipaSisi(rangkaBesiCorBangku, sx, 0.70, -0.27, 0.67, 0.10, 0.026, besi);
    pipaSisi(rangkaBesiCorBangku, sx, 0.67, 0.10, 0.60, 0.23, 0.026, besi);
    pipaSisi(rangkaBesiCorBangku, sx, 0.60, 0.23, 0.45, 0.20, 0.026, besi);
    const sandaranTanganKayuBangku = kotak(rangkaBesiCorBangku, 0.095, 0.038, 0.46, kayuTerang, sx, 0.685, -0.05);
    sandaranTanganKayuBangku.rotation.x = 0.045;
  }
  // Palang baja bawah dudukan menghubungkan dua rangka: menahan goyangan
  // menyamping saat beberapa orang duduk/bangkit bersamaan.
  const palangAntiGoyangBangku = pipaMendatar(g, xRangka * 2, 0.024, gelap(besi, 1.3), 0, 0.30, 0.14);
  palangAntiGoyangBangku.name = 'palangAntiGoyangBangku';

  // --- Bilah dudukan kayu bercelah drainase, miring turun ke belakang
  // mengikuti paha; celah antar-bilah membuang air hujan ke tanah.
  const bilahDudukanDrainaseBangku = new THREE.Group(); g.add(bilahDudukanDrainaseBangku);
  const bilahDuduk = [
    { z: 0.195, y: 0.468 }, { z: 0.068, y: 0.458 },
    { z: -0.059, y: 0.448 }, { z: -0.186, y: 0.438 }
  ];
  for (const [i, b] of bilahDuduk.entries()) {
    const bilah = kotak(bilahDudukanDrainaseBangku, w, 0.045, 0.098, kayu, 0, b.y, b.z);
    bilah.rotation.x = -0.08;
    // Serat kayu memanjang di muka atas, bergeser tiap bilah (bukan cetakan sama).
    const serat = kotak(bilahDudukanDrainaseBangku, w - 0.16, 0.006, 0.013, kayuGelap,
      0, b.y + 0.025, b.z + (i % 2 ? -0.018 : 0.016));
    serat.rotation.x = -0.08;
    // Baut tanam kepala rata menembus bilah ke penopang rangka.
    for (const sx of [-xRangka, xRangka]) {
      tabung(bilahDudukanDrainaseBangku, 0.016, 0.016, 0.012, 6, baja, sx, b.y + 0.026, b.z);
    }
  }
  // Tepi depan membulat (waterfall): bilah terdepan tidak menekan lipatan lutut.
  const tepiAirTerjunBangku = pipaMendatar(bilahDudukanDrainaseBangku, w, 0.034, kayuTerang, 0, 0.455, 0.245);
  tepiAirTerjunBangku.name = 'tepiAirTerjunBangku';

  // --- Sandaran punggung tiga bilah miring: bilah bawah menonjol sebagai
  // penopang lumbar, bilah atas lebar bertepi atas membulat.
  const sandaranLumbarBangku = new THREE.Group(); g.add(sandaranLumbarBangku);
  const bilahSandaran = [
    { y: 0.60, z: -0.245, h: 0.11 }, // lumbar, paling menonjol ke depan
    { y: 0.74, z: -0.285, h: 0.11 },
    { y: 0.885, z: -0.325, h: 0.14 } // bilah atas lebar
  ];
  for (const b of bilahSandaran) {
    const bilah = kotak(sandaranLumbarBangku, w, b.h, 0.045, kayu, 0, b.y, b.z);
    bilah.rotation.x = -0.20;
    for (const sx of [-xRangka, xRangka]) {
      const baut = tabung(sandaranLumbarBangku, 0.015, 0.015, 0.012, 6, baja, sx, b.y, b.z + 0.028);
      baut.rotation.x = Math.PI / 2 - 0.20;
    }
  }
  const tepiAtasSandaran = pipaMendatar(sandaranLumbarBangku, w, 0.032, kayuTerang, 0, 0.955, -0.34);
  tepiAtasSandaran.name = 'tepiAtasSandaranBangku';

  // --- Pembagi tengah: pegangan untuk bangkit dari duduk dan penanda
  // batas tempat duduk, mencegah bangku dipakai tiduran memanjang.
  const pembagiTengahBangku = new THREE.Group(); g.add(pembagiTengahBangku);
  pipaSisi(pembagiTengahBangku, 0, 0.45, 0.16, 0.66, 0.12, 0.024, besi);
  pipaSisi(pembagiTengahBangku, 0, 0.66, -0.10, 0.78, -0.27, 0.024, besi);
  const bantalanPembagi = kotak(pembagiTengahBangku, 0.07, 0.035, 0.36, kayuTerang, 0, 0.675, -0.01);
  bantalanPembagi.rotation.x = 0.045;

  // --- Plakat kuningan fasilitas publik di bilah sandaran atas,
  // dipasang dua sekrup kecil di sudutnya.
  const plakatDedikasiBangku = new THREE.Group(); g.add(plakatDedikasiBangku);
  const alasPlakat = kotak(plakatDedikasiBangku, 0.40, 0.105, 0.014, 0xb08a3e, 0, 0.885, -0.296);
  alasPlakat.rotation.x = -0.20;
  const mukaPlakat = kanvas(plakatDedikasiBangku, 0.38, 0.09, '#c9a24d', (ctx, cw, ch) => {
    ctx.fillStyle = '#4a3410'; ctx.textAlign = 'center';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('FASILITAS PUBLIK', cw / 2, 44);
    ctx.font = '24px sans-serif';
    ctx.fillText('jaga kebersihan taman', cw / 2, 80);
  }, 0, 0.885, -0.287, [384, 96]);
  mukaPlakat.rotation.x = -0.20;
  for (const px of [-0.17, 0.17]) {
    const sekrup = tabung(plakatDedikasiBangku, 0.010, 0.010, 0.010, 8, 0x6b4e16, px, 0.885, -0.284);
    sekrup.rotation.x = Math.PI / 2 - 0.20;
  }
}, { tipe: 'fasilitas' });
