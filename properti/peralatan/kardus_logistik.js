// Properti Kardus Logistik Pabrik (properti/peralatan/kardus_logistik.js)
// Identifikasi queue: karton distribusi teh kering dari ruang produksi ke
// gudang logistik — pekerja mengangkatnya dari konveyor, memeriksa label
// lot, lalu menumpuknya di rak palet. Isi ringan tetapi menyerap lembap,
// jadi karton harus tetap kering, tidak ditumpuk berlebihan, dan arah
// atasnya tidak boleh terbalik. Siluetnya lahir dari karton lipat asli:
// empat flap atas, lakban pola H, sambungan pabrik berstaples, lubang
// tangan die-cut berfluting, cetakan penanganan, label lot/barcode, dan
// strap PP pengikat tumpukan — bukan peti berusuk/panel generik.
tambahProperti('kardusLogistik', (g, opsi, { kotak, tabung, kanvas }) => {
  const w = Math.max(0.28, opsi.w ?? 0.44);
  const h = Math.max(0.22, opsi.h ?? 0.34);
  const d = Math.max(0.24, opsi.d ?? 0.38);
  const karton = opsi.warna ?? 0xc2935b;
  const kartonGelap = 0xa97843;
  const kartonTerang = 0xd3a76d;
  const lakban = 0xe8dcc4;
  const tinta = 0x14532d;
  const strap = 0x15803d;

  const detail = (o, jarak = 90) => {
    if (o) { o.userData.jarakLOD = jarak; o.castShadow = false; }
    return o;
  };

  // Badan karton corrugated; garis skor vertikal di sudut adalah lipatan
  // lembaran karton, bukan pelindung sudut peti kayu/logam.
  kotak(g, w, h, d, karton, 0, h / 2, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      detail(kotak(g, 0.008, h * 0.94, 0.008, kartonGelap,
        sx * (w / 2 + 0.001), h / 2, sz * (d / 2 + 0.001)), 80);
    }
  }
  // Bekas gesekan alas dari konveyor/palet di kaki karton.
  detail(kotak(g, w * 0.94, 0.018, 0.006, kartonGelap,
    0, 0.018, d / 2 + 0.002), 70);
  detail(kotak(g, w * 0.94, 0.018, 0.006, kartonGelap,
    0, 0.018, -d / 2 - 0.002), 70);

  // Empat flap atas karton lipat: flap minor dari sisi kiri/kanan berada
  // di bawah, flap mayor depan/belakang bertemu di garis tengah. Satu
  // ujung flap sedikit terangkat karena karton baru dilipat pekerja.
  for (const sx of [-1, 1]) {
    const flapMinorKardus = kotak(g, w * 0.30, 0.010, d * 0.94, kartonGelap,
      sx * w * 0.34, h + 0.004, 0);
    detail(flapMinorKardus, 100);
  }
  for (const sz of [-1, 1]) {
    const flapMayorKardus = kotak(g, w * 0.98, 0.012, d * 0.49,
      sz > 0 ? kartonTerang : karton, 0, h + 0.012, sz * d * 0.255);
    flapMayorKardus.rotation.x = sz * 0.018;
    detail(flapMayorKardus, 110);
  }
  const ujungFlapTerangkat = kotak(g, w * 0.20, 0.008, d * 0.20, kartonTerang,
    -w * 0.39, h + 0.026, d * 0.39);
  ujungFlapTerangkat.rotation.set(-0.16, 0, 0.10);
  detail(ujungFlapTerangkat, 80);

  // Lakban pola H: satu jalur menutup pertemuan flap mayor, dua jalur
  // pendek mengunci tepi flap di muka depan/belakang.
  const lakbanPolaHKardus = kotak(g, w * 1.01, 0.008, 0.065, lakban,
    0, h + 0.022, 0);
  detail(lakbanPolaHKardus, 110);
  for (const sx of [-1, 1]) {
    detail(kotak(g, 0.065, 0.008, d * 1.01, lakban,
      sx * (w / 2 - 0.045), h + 0.020, 0), 100);
    for (const sz of [-1, 1]) {
      detail(kotak(g, 0.065, 0.075, 0.006, lakban,
        sx * (w / 2 - 0.045), h - 0.032, sz * (d / 2 + 0.003)), 90);
    }
  }

  // Sambungan pabrik (manufacturer's joint) di sisi kanan belakang:
  // lidah karton bertumpuk dijahit staples, tempat lembaran awal bertemu.
  const sambunganPabrikKardus = kotak(g, 0.006, h * 0.92, 0.055, kartonTerang,
    w / 2 + 0.003, h / 2, -d * 0.36);
  detail(sambunganPabrikKardus, 90);
  for (let i = 0; i < 5; i++) {
    detail(kotak(g, 0.008, 0.008, 0.030, 0x94a3b8,
      w / 2 + 0.007, h * (0.16 + i * 0.17), -d * 0.36), 65);
  }

  // Lubang tangan die-cut di kedua sisi untuk pekerja mengangkat karton;
  // bibir potongan memperlihatkan fluting gelombang karton corrugated.
  for (const sx of [-1, 1]) {
    const lubangTanganKardus = kotak(g, 0.008, 0.045, Math.min(0.16, d * 0.42),
      0x4a2f18, sx * (w / 2 + 0.003), h * 0.72, 0);
    detail(lubangTanganKardus, 90);
    for (let i = 0; i < 7; i++) {
      const gelombang = tabung(g, 0.006, 0.006, 0.010, 8, kartonTerang,
        sx * (w / 2 + 0.007), h * 0.72 + 0.026,
        -Math.min(0.14, d * 0.36) / 2 + i * Math.min(0.14, d * 0.36) / 6);
      gelombang.rotation.z = Math.PI / 2;
      detail(gelombang, 60);
    }
  }

  // Cetakan muka karton: nama isi, jumlah kemasan, dan tanda penanganan
  // yang sesuai teh kering — sisi atas, jaga kering, batas tumpukan.
  const cetakanTehKardus = kanvas(g, w * 0.86, h * 0.72, '#c2935b', (ctx, cw, ch) => {
    ctx.fillStyle = '#c2935b';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 7;
    ctx.strokeRect(12, 12, cw - 24, ch - 24);
    // Daun teh sederhana di kiri judul.
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(58, 58, 34, 17, -0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 78);
    ctx.quadraticCurveTo(58, 55, 88, 36);
    ctx.stroke();
    ctx.fillStyle = '#14532d';
    ctx.font = '900 43px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('TEH KERING', cw / 2 + 18, 62);
    ctx.font = '800 27px Arial';
    ctx.fillText('24 × 250 g', cw / 2, 104);
    ctx.font = '700 20px Arial';
    ctx.fillText('SIMPAN KERING', cw / 2, 136);
    // Panah sisi atas.
    ctx.lineWidth = 6;
    for (const px of [48, 78]) {
      ctx.beginPath();
      ctx.moveTo(px, ch - 28);
      ctx.lineTo(px, ch - 72);
      ctx.moveTo(px - 13, ch - 56);
      ctx.lineTo(px, ch - 76);
      ctx.lineTo(px + 13, ch - 56);
      ctx.stroke();
    }
    // Payung jaga kering.
    ctx.beginPath();
    ctx.arc(150, ch - 58, 34, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(150, ch - 58);
    ctx.lineTo(150, ch - 24);
    ctx.quadraticCurveTo(150, ch - 12, 166, ch - 18);
    ctx.stroke();
    // Batas tumpukan lima karton.
    ctx.font = '900 25px Arial';
    ctx.fillText('MAX 5', cw - 62, ch - 58);
    ctx.font = '700 17px Arial';
    ctx.fillText('TUMPUK', cw - 62, ch - 32);
  }, 0, h * 0.48, d / 2 + 0.004, [384, 288]);
  detail(cetakanTehKardus, 120);

  // Label lot di sisi kiri: pekerja QC membaca nomor lot, tujuan gudang,
  // dan memindai barcode sebelum karton masuk rak palet.
  const labelLotKardus = kanvas(g, d * 0.72, h * 0.52, '#f8fafc', (ctx, cw, ch) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, cw, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 25px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GUDANG LOGISTIK', cw / 2, 30);
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 24px Arial';
    ctx.fillText('LOT TEH-07', cw / 2, 78);
    ctx.font = '700 19px Arial';
    ctx.fillText('QC LULUS • 6 kg', cw / 2, 106);
    // Barcode lot.
    let bx = 42;
    const pola = [5, 2, 8, 3, 4, 9, 2, 6, 3, 8, 4, 2, 7, 3, 5];
    ctx.fillStyle = '#111827';
    for (const lebarBar of pola) {
      ctx.fillRect(bx, 126, lebarBar, 58);
      bx += lebarBar + 5;
    }
    ctx.font = '700 17px Arial';
    ctx.fillText('8 990701 250724', cw / 2, 206);
  }, -w / 2 - 0.004, h * 0.46, 0, [320, 240]);
  labelLotKardus.rotation.y = -Math.PI / 2;
  detail(labelLotKardus, 110);

  // Strap PP hijau mengikat karton agar tumpukan di palet tidak bergeser;
  // segel gesper berada di muka depan, bukan hiasan sudut.
  for (const px of [-w * 0.30, w * 0.30]) {
    const strapPpKardus = kotak(g, 0.026, h * 1.01, 0.006, strap,
      px, h / 2, d / 2 + 0.006);
    detail(strapPpKardus, 100);
    detail(kotak(g, 0.026, h * 1.01, 0.006, strap,
      px, h / 2, -d / 2 - 0.006), 90);
    detail(kotak(g, 0.026, 0.006, d * 1.01, strap,
      px, h + 0.028, 0), 100);
  }
  const segelStrapKardus = kotak(g, 0.055, 0.045, 0.014, 0x166534,
    w * 0.30, h * 0.58, d / 2 + 0.012);
  detail(segelStrapKardus, 80);
  detail(kotak(g, 0.034, 0.010, 0.006, 0xbbf7d0,
    w * 0.30, h * 0.58, d / 2 + 0.021), 65);

  // Garis sobek perforasi di bawah flap depan untuk membuka karton di
  // gudang tanpa merusak cetakan isi.
  for (let i = 0; i < 9; i++) {
    detail(kotak(g, w * 0.055, 0.006, 0.005, tinta,
      -w * 0.36 + i * w * 0.09, h * 0.88, d / 2 + 0.004), 65);
  }
}, { tipe: 'peralatan' });
