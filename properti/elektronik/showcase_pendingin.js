// Showcase pendingin minuman supermarket.
// Identifikasi queue objek: tiga unit berdampingan di dinding belakang
// supermarket bukan tiga klon. Unit A jus & susu, unit B teh/air/isotonik,
// unit C soda & kopi; papan nama, suhu target, warna aksen, dan isi rak
// mengikuti kategori unitnya. Siluet lahir dari kerja pendingin: kipas dan
// sirip kondensor di kompartemen mesin bawah, pintu servis kompresor,
// evaporator berkipas di dinding belakang atas, gasket magnet + engsel cam
// pintu kaca, strip anti-embun, tirai malam tergulung, rel pendorong botol,
// pembagi lajur rak, saluran pembuangan kondensat, dan kaki leveling.
tambahProperti('showcasePendingin', (g, opsi, { THREE, kotak, tabung, cincin, kanvas }) => {
  const putih = 0xf2efe6;
  const dalam = 0xe9f5fb;
  const gelap = 0x232930;
  const logam = 0xc5cdd4;
  const unit = Math.max(0, Math.min(2, Math.floor(opsi.unit || 0)));
  const identitas = [
    { nama: 'JUS & SUSU DINGIN', kode: 'UNIT A', suhu: '4.0°C', aksen: 0xe67e22, latar: '#a85410' },
    { nama: 'TEH • AIR • ISOTONIK', kode: 'UNIT B', suhu: '3.5°C', aksen: 0x2f8f6b, latar: '#1f6b4f' },
    { nama: 'SODA & KOPI DINGIN', kode: 'UNIT C', suhu: '2.5°C', aksen: 0xc9322c, latar: '#8f211d' }
  ][unit];
  const detail = o => { if (o) { o.userData.jarakLOD = 95; o.castShadow = false; } return o; };

  // Kabinet berongga: panel belakang, dinding samping, lapisan enamel dalam.
  kotak(g, 4.4, 3.12, 0.16, putih, 0, 1.60, -0.62);
  kotak(g, 4.08, 2.74, 0.04, dalam, 0, 1.72, -0.52);
  for (let vx = -1.6; vx <= 1.6; vx += 0.8) {
    detail(kotak(g, 0.28, 2.35, 0.02, 0xcde3ee, vx, 1.72, -0.49));
  }
  for (const s of [-1, 1]) {
    kotak(g, 0.16, 3.12, 1.40, putih, s * 2.12, 1.60, 0);
    kotak(g, 0.03, 2.72, 1.18, dalam, s * 2.025, 1.72, 0.06);
    detail(kotak(g, 0.05, 2.55, 0.06, 0xfffdf2, s * 1.98, 1.72, 0.56, { emissive: 0xbfe8ff }));
    // Pita aksen kategori hanya di tepi luar dinding samping unit ini.
    detail(kotak(g, 0.035, 2.72, 0.10, identitas.aksen, s * 2.205, 1.72, 0.58));
  }

  // Kipas evaporator di dinding belakang atas: udara dingin ditiup turun
  // melewati rak, bukan sekadar kisi tempelan.
  for (const fx of [-1.05, 1.05]) {
    const cincinKipasEvaporatorShowcase = detail(cincin(g, 0.30, 0.025, 8, 24, 0x9fb4c0, fx, 2.82, -0.47));
    cincinKipasEvaporatorShowcase.name = 'kipasEvaporatorShowcase';
    detail(tabung(g, 0.075, 0.075, 0.05, 12, gelap, fx, 2.82, -0.46)).rotation.x = Math.PI / 2;
    for (let b = 0; b < 5; b++) {
      const bilah = detail(kotak(g, 0.09, 0.24, 0.018, 0xb9cbd4, fx, 2.82, -0.455));
      bilah.rotation.z = b * Math.PI * 2 / 5;
      bilah.position.x = fx + Math.sin(bilah.rotation.z) * -0.14;
      bilah.position.y = 2.82 + Math.cos(bilah.rotation.z) * 0.14;
    }
    for (const gy of [-0.18, 0, 0.18]) {
      detail(kotak(g, 0.62, 0.018, 0.018, logam, fx, 2.82 + gy, -0.435));
    }
  }
  // Sensor suhu menggantung di aliran udara balik dekat evaporator kanan.
  detail(kotak(g, 0.025, 0.34, 0.025, gelap, 1.78, 2.88, -0.42));
  detail(tabung(g, 0.035, 0.035, 0.12, 10, identitas.aksen, 1.78, 2.66, -0.42)).name = 'sensorSuhuShowcase';

  // Kompartemen mesin bawah: intake kipas kondensor di kiri, sirip pelepas
  // panas di tengah, pintu servis kompresor berkunci putar di kanan.
  kotak(g, 4.4, 0.42, 1.40, putih, 0, 0.21, 0);
  kotak(g, 4.18, 0.10, 1.18, gelap, 0, 0.05, -0.04); // toe-kick mundur
  kotak(g, 3.72, 0.26, 0.035, 0x161d22, -0.28, 0.23, 0.695);
  const kipasKondensorShowcase = detail(cincin(g, 0.145, 0.022, 8, 24, 0x59636b, -1.62, 0.23, 0.72));
  kipasKondensorShowcase.name = 'kipasKondensorShowcase';
  detail(tabung(g, 0.045, 0.045, 0.045, 12, logam, -1.62, 0.23, 0.725)).rotation.x = Math.PI / 2;
  for (let b = 0; b < 6; b++) {
    const bilah = detail(kotak(g, 0.055, 0.125, 0.016, 0x7d8891, -1.62, 0.23, 0.722));
    bilah.rotation.z = b * Math.PI / 3;
    bilah.position.x = -1.62 - Math.sin(bilah.rotation.z) * 0.075;
    bilah.position.y = 0.23 + Math.cos(bilah.rotation.z) * 0.075;
  }
  for (let gx = -1.88; gx <= -1.36; gx += 0.13) {
    detail(kotak(g, 0.025, 0.25, 0.025, 0x454f57, gx, 0.23, 0.735));
  }
  for (let sx = -1.08; sx <= 0.28; sx += 0.17) {
    const siripKondensorShowcase = detail(kotak(g, 0.055, 0.22, 0.045, 0x8a949c, sx, 0.23, 0.715));
    siripKondensorShowcase.name = 'siripKondensorShowcase';
  }
  // Panah aliran udara masuk ke kipas, keluar lewat sirip.
  for (const ax of [-1.24, 0.48]) {
    detail(kotak(g, 0.16, 0.035, 0.025, identitas.aksen, ax, 0.23, 0.73));
    const kepala = detail(kotak(g, 0.07, 0.07, 0.025, identitas.aksen, ax + 0.11, 0.23, 0.73));
    kepala.rotation.z = Math.PI / 4;
  }
  const pintuServisKompresor = kotak(g, 0.72, 0.30, 0.035, 0xe2ded2, 1.02, 0.23, 0.705);
  pintuServisKompresor.name = 'pintuServisKompresor';
  detail(kotak(g, 0.64, 0.018, 0.02, logam, 1.02, 0.365, 0.725));
  detail(kotak(g, 0.64, 0.018, 0.02, logam, 1.02, 0.095, 0.725));
  detail(tabung(g, 0.045, 0.045, 0.035, 12, gelap, 1.30, 0.23, 0.735)).rotation.x = Math.PI / 2;
  detail(kotak(g, 0.018, 0.075, 0.02, 0xf4f6f7, 1.30, 0.23, 0.755));
  kanvas(g, 0.38, 0.11, '#f5c542', (ctx, cw, ch) => {
    ctx.fillStyle = '#232930';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SERVIS', cw / 2, ch / 2);
  }, 0.92, 0.23, 0.73, [160, 48]);
  // Layar suhu digital sesuai target kategori unit.
  kotak(g, 0.52, 0.18, 0.05, 0x161d22, 1.78, 0.24, 0.69);
  kanvas(g, 0.44, 0.12, '#0c1c16', (ctx, cw, ch) => {
    ctx.fillStyle = '#4ef29c';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(identitas.suhu, cw / 2, ch / 2);
  }, 1.78, 0.24, 0.72, [160, 64]);
  // Kaki leveling berulir di sudut depan, bukan plinth generik.
  for (const s of [-1, 1]) {
    detail(tabung(g, 0.035, 0.035, 0.10, 10, logam, s * 1.95, 0.055, 0.56)).name = 'kakiLevelingShowcase';
    detail(tabung(g, 0.085, 0.095, 0.035, 14, gelap, s * 1.95, 0.018, 0.56));
  }
  // Selang pembuangan kondensat turun di sisi kanan kompartemen mesin.
  detail(tabung(g, 0.028, 0.028, 0.34, 10, 0x7fb6c9, 2.08, 0.24, 0.62)).name = 'saluranPembuanganShowcase';
  detail(tabung(g, 0.055, 0.065, 0.10, 12, 0xd8dee3, 2.08, 0.05, 0.62));

  // Lightbox kategori + tirai malam tergulung di bawahnya. Tirai ditarik
  // turun saat toko tutup agar udara dingin tidak bocor lewat kaca.
  kotak(g, 4.48, 0.46, 1.48, identitas.aksen, 0, 3.35, 0);
  kotak(g, 4.08, 0.08, 1.24, dalam, 0, 3.10, 0.04);
  detail(kotak(g, 3.85, 0.06, 0.22, 0xffffff, 0, 3.04, 0.30, { emissive: 0xcff0ff }));
  kanvas(g, 4.0, 0.30, identitas.latar, (ctx, cw, ch) => {
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 43px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(identitas.nama, cw / 2, ch / 2);
  }, 0, 3.35, 0.75, [640, 64]);
  const tiraiMalamShowcase = detail(tabung(g, 0.055, 0.055, 3.86, 14, 0x9fc6d8, 0, 3.08, 0.64));
  tiraiMalamShowcase.rotation.z = Math.PI / 2;
  tiraiMalamShowcase.name = 'tiraiMalamShowcase';
  detail(kotak(g, 0.34, 0.035, 0.035, gelap, 1.72, 2.99, 0.66));
  kanvas(g, 0.62, 0.16, '#232930', (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(identitas.kode, cw / 2, ch / 2);
  }, -1.72, 3.08, 0.72, [192, 48]);

  // Katalog per unit: nama papan, isi rak, dan penanda harga satu kategori.
  const botol = (nama, harga, warna, label, aksen, tutup, promo) =>
    ({ jenis: 'botol', nama, harga, warna, label, aksen, tutup, promo });
  const kotakSusu = (nama, harga, warna, aksen, pita, promo) =>
    ({ jenis: 'kotakSusu', nama, harga, warna, aksen, pita, promo });
  const kaleng = (nama, harga, warna, label, aksen, promo) =>
    ({ jenis: 'kaleng', nama, harga, warna, label, aksen, promo });
  const katalogUnit = [
    [
      [botol('JUS MANGGA', 'Rp 9.500', 0xf08a24, 0xfff8e6, 0x2f8f6b, 0xd9473f, true),
       kotakSusu('SUSU 1L', 'Rp 16.000', 0xf7f9fa, 0x2f6fb3, 0x5dade2),
       botol('JUS JAMBU', 'Rp 9.000', 0xe77b9b, 0xfff2f4, 0x2f8f6b, 0xc94f78),
       kotakSusu('SUSU COKLAT 1L', 'Rp 16.500', 0xf4ece4, 0x6f4325, 0xd99b26)],
      [botol('JUS JERUK', 'Rp 8.500', 0xe88b1e, 0xfff6d6, 0x3a8f5a, 0xe67e22, true),
       kotakSusu('SUSU PUTIH', 'Rp 7.500', 0xf6f7f9, 0x2f6fb3, 0x99d9f2),
       botol('JUS APEL', 'Rp 9.000', 0xa8c256, 0xf5f9ee, 0x4ca64c, 0xd9473f),
       kotakSusu('SUSU STROBERI', 'Rp 8.000', 0xfff2f4, 0xd94b6b, 0xf6b9c8)],
      [botol('JUS ALPUKAT', 'Rp 11.000', 0x6fae4e, 0xf2f8e8, 0x386b2f, 0x386b2f),
       kotakSusu('YOGURT MANGGA', 'Rp 8.500', 0xfff4dc, 0xe67e22, 0xf6c453),
       kotakSusu('SUSU PISANG', 'Rp 8.000', 0xfff8d6, 0xd9a514, 0x6fae4e),
       botol('JUS MELON', 'Rp 9.500', 0x8fd14f, 0xf4fbe8, 0x2f8f6b, 0x2f8f6b)],
      [botol('JUS ANGGUR', 'Rp 10.000', 0x7d4b9e, 0xf6eefc, 0x4b2a66, 0x4b2a66),
       kotakSusu('SUSU VANILA', 'Rp 8.000', 0xfffaf0, 0xc9a24b, 0xe8dcc0),
       botol('JUS NANAS', 'Rp 9.500', 0xf2c230, 0xfffbe6, 0x2f8f6b, 0x2f8f6b, true),
       kotakSusu('YOGURT STROBERI', 'Rp 8.500', 0xfff2f4, 0xd94b6b, 0xf6b9c8)]
    ],
    [
      [botol('TEH MELATI', 'Rp 6.500', 0x7c4a21, 0xf5e6c4, 0x3a8f5a, 0x3a8f5a),
       botol('AIR MINERAL', 'Rp 4.000', 0x99d9f2, 0x2563a6, 0xffffff, 0x2f6fb3),
       botol('TEH HIJAU', 'Rp 5.500', 0x2f8f6b, 0xf4f6f7, 0x9be7c4, 0x236b50),
       botol('ISOTONIK', 'Rp 7.000', 0x3b6fb6, 0xffffff, 0x5dade2, 0xf4f6f7)],
      [botol('TEH LEMON', 'Rp 6.000', 0xc98a2d, 0xfff6d6, 0xe8c832, 0xe8c832, true),
       botol('AIR OKSIGEN', 'Rp 8.000', 0xbfe8f7, 0xffffff, 0x2f6fb3, 0x5dade2),
       botol('TEH JAHE', 'Rp 6.500', 0x9c5a24, 0xf7ead2, 0xd9473f, 0x8a3b2e),
       botol('ISOTONIK JERUK', 'Rp 7.500', 0xe88b1e, 0xffffff, 0x2f6fb3, 0xe67e22)],
      [botol('TEH BUNGA', 'Rp 7.000', 0xb8547d, 0xfff2f4, 0xe77b9b, 0xc94f78),
       botol('AIR KELAPA', 'Rp 9.000', 0xdff3e4, 0xffffff, 0x2f8f6b, 0x2f8f6b),
       botol('TEH SERAI', 'Rp 6.500', 0xa8a24b, 0xf8f6dc, 0x6f7d2f, 0x6f7d2f),
       botol('ISOTONIK LEMON', 'Rp 7.500', 0xe8c832, 0xffffff, 0x2f8f6b, 0xe8c832)],
      [botol('TEH HITAM', 'Rp 6.000', 0x5c3421, 0xf4ece1, 0xc9964c, 0x3a2415),
       botol('AIR MINERAL MINI', 'Rp 3.000', 0x99d9f2, 0x2563a6, 0xffffff, 0x2f6fb3, true),
       botol('TEH PANDAN', 'Rp 6.500', 0x4b8f4e, 0xf0f8e8, 0x9be7c4, 0x2f6b35),
       botol('ISOTONIK ANGGUR', 'Rp 7.500', 0x7d4b9e, 0xffffff, 0xb58fd1, 0x4b2a66)]
    ],
    [
      [kaleng('COLA DINGIN', 'Rp 6.500', 0xc9322c, 0xffffff, 0x222930, true),
       kaleng('LEMON SODA', 'Rp 6.000', 0x2f8f5c, 0xf9e547, 0xffffff),
       kaleng('JERUK SODA', 'Rp 6.000', 0xe67e22, 0xfff6d6, 0xd9473f),
       kaleng('KOPI LATTE', 'Rp 8.500', 0x5c3a21, 0xf4ece1, 0xc9964c)],
      [kaleng('KOPI HITAM', 'Rp 7.500', 0x2b211c, 0xf4ece1, 0xc9964c),
       kaleng('SODA ANGGUR', 'Rp 6.500', 0x7d4b9e, 0xf6eefc, 0xffffff),
       kaleng('SODA MELON', 'Rp 6.500', 0x58b368, 0xf4fbe8, 0xffffff, true),
       kaleng('KOPI SUSU', 'Rp 8.500', 0x8a5a33, 0xfff8e6, 0x5c3a21)],
      [kaleng('SODA STROBERI', 'Rp 6.500', 0xd94b6b, 0xfff2f4, 0xffffff),
       kaleng('KOPI AREN', 'Rp 9.000', 0x6f4325, 0xf7ead2, 0xd99b26),
       kaleng('COLA VANILA', 'Rp 7.000', 0x8a2f2b, 0xfff8e6, 0xe8dcc0),
       kaleng('SODA NANAS', 'Rp 6.500', 0xf2c230, 0xfffbe6, 0x2f8f6b)],
      [kaleng('KOPI MOCHA', 'Rp 9.000', 0x4b2e20, 0xf4ece1, 0xc9322c),
       kaleng('SODA APEL', 'Rp 6.500', 0xa8c256, 0xf5f9ee, 0xd9473f),
       kaleng('KOPI KARAMEL', 'Rp 9.000', 0xa86a2d, 0xfff4dc, 0x5c3a21, true),
       kaleng('SODA JAMBU', 'Rp 6.500', 0xe77b9b, 0xfff2f4, 0x2f8f6b)]
    ]
  ];
  const tinggiRak = [0.52, 1.15, 1.78, 2.38];
  const skalaRak = [1.48, 1.38, 1.40, 1.44];

  katalogUnit[unit].forEach((slot, tingkat) => {
    const y = tinggiRak[tingkat];
    kotak(g, 3.96, 0.04, 1.02, logam, 0, y, 0.06);
    kotak(g, 3.96, 0.055, 0.03, 0xe8edf1, 0, y + 0.005, 0.56);
    detail(kotak(g, 3.96, 0.015, 0.015, 0xd8dee3, 0, y + 0.095, 0.56));
    // Pembagi lajur menjaga tiap merek tetap di jalurnya saat pintu dibuka.
    for (let d = 0; d <= 4; d++) {
      const pembagiLajurRakShowcase = detail(kotak(g, 0.025, 0.20, 0.82, 0xb9cbd4, -1.90 + d * 0.95, y + 0.12, 0.08));
      pembagiLajurRakShowcase.name = 'pembagiLajurRakShowcase';
    }
    // Rel pendorong pegas di tengah lajur: produk belakang maju sendiri
    // mengisi baris depan yang diambil pembeli.
    detail(kotak(g, 3.80, 0.025, 0.035, 0x8a949c, 0, y + 0.045, -0.34)).name = 'relPendorongBotol';
    slot.forEach((item, idx) => {
      const pusatX = -1.42 + idx * 0.95;
      const pelatPendorong = detail(kotak(g, 0.62, 0.24, 0.025, identitas.aksen, pusatX, y + 0.14, -0.34));
      pelatPendorong.name = 'pelatPendorongShowcase';
      if (typeof buatProperti === 'function') {
        for (const dx of [-0.18, 0.18]) {
          for (const bz of [-0.16, 0.22]) {
            buatProperti(item.jenis, THREE, g, {
              x: pusatX + dx,
              y: y + 0.02,
              z: bz,
              skala: skalaRak[tingkat],
              warna: item.warna,
              label: item.label,
              aksen: item.aksen,
              pita: item.pita,
              tutup: item.tutup
            });
          }
        }
        buatProperti('penandaHarga', THREE, g, {
          x: pusatX,
          y: y - 0.055,
          z: 0.575,
          lebar: 0.62,
          tinggi: 0.15,
          nama: item.nama,
          harga: item.harga,
          promo: item.promo,
          sudut: -0.22
        });
      }
    });
  });

  // Saluran air lelehan es di lantai kabinet menuju selang pembuangan.
  detail(kotak(g, 3.80, 0.025, 0.10, 0x9fc6d8, 0, 0.445, -0.38)).name = 'talangKondensatShowcase';
  detail(tabung(g, 0.045, 0.045, 0.025, 12, gelap, 1.82, 0.45, -0.38));

  // Pintu kaca ganda: gasket magnet menempel ke kusen, engsel cam menutup
  // sendiri, strip pemanas anti-embun di pertemuan daun tengah.
  for (const s of [-1, 1]) {
    kotak(g, 1.94, 2.58, 0.025, 0xa8e4f7, s * 1.01, 1.72, 0.69, { opacity: 0.16, depthWrite: false });
    const gasketMagnetPintu = detail(kotak(g, 0.055, 2.58, 0.035, 0x39424a, s * 1.955, 1.72, 0.665));
    gasketMagnetPintu.name = 'gasketMagnetPintu';
    detail(kotak(g, 1.94, 0.055, 0.035, 0x39424a, s * 1.01, 2.985, 0.665));
    detail(kotak(g, 1.94, 0.055, 0.035, 0x39424a, s * 1.01, 0.455, 0.665));
    kotak(g, 0.06, 2.66, 0.06, gelap, s * 1.99, 1.72, 0.69);
    kotak(g, 0.05, 2.66, 0.06, gelap, s * 0.04, 1.72, 0.69);
    kotak(g, 2.0, 0.06, 0.06, gelap, s * 1.01, 0.42, 0.69);
    kotak(g, 2.0, 0.06, 0.06, gelap, s * 1.01, 3.02, 0.69);
    for (const hy of [0.58, 2.86]) {
      const engselCamShowcase = detail(tabung(g, 0.045, 0.045, 0.20, 12, logam, s * 2.03, hy, 0.69));
      engselCamShowcase.name = 'engselCamShowcase';
      detail(kotak(g, 0.10, 0.05, 0.05, logam, s * 1.97, hy, 0.69));
    }
    tabung(g, 0.022, 0.022, 1.05, 10, logam, s * 0.14, 1.65, 0.77);
    for (const py of [1.18, 2.12]) {
      detail(kotak(g, 0.035, 0.035, 0.08, logam, s * 0.14, py, 0.73));
    }
  }
  const stripAntiEmbunShowcase = detail(kotak(g, 0.035, 2.52, 0.02, 0xffd9a0, 0, 1.72, 0.705, { emissive: 0xcc7722 }));
  stripAntiEmbunShowcase.name = 'stripAntiEmbunShowcase';
});
