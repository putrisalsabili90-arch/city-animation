// Properti fasilitas: Tempat Sampah Pilah — dua tong bersih toon.
// Kiri ORGANIK hijau berlubang lebar, kanan ANORGANIK kuning
// berlubang bulat seukuran botol. Nama dan bentuk lubang menunjuk
// jenis yang sama. Rangka gantung, tuas, rantai, asbak, tatakan,
// ventilasi, dan papan ganda dihapus agar tidak rame dan label
// tidak terpotong.
tambahProperti('tempatSampah', (g, opsi, { kotak, tabung, kanvas }) => {
  const gelap = 0x14181d;
  const daftarTong = [
    { tx: -0.27, warna: 0x16a34a, warnaTua: 0x14532d, nama: 'ORGANIK', organik: true },
    { tx: 0.27, warna: 0xeab308, warnaTua: 0xa16207, nama: 'ANORGANIK', organik: false },
  ];
  for (const tong of daftarTong) {
    const { tx, warna, warnaTua, nama, organik } = tong;
    // Alas gelap, badan tong, dan tutup miring penahan hujan.
    kotak(g, 0.48, 0.06, 0.40, gelap, tx, 0.03, 0);
    kotak(g, 0.46, 0.68, 0.38, warna, tx, 0.40, 0);
    const tudungHujanTong = kotak(g, 0.52, 0.06, 0.44, warnaTua, tx, 0.78, 0);
    tudungHujanTong.rotation.x = 0.10;
    // lubangBentukPilah: organik lebar, anorganik bulat botol.
    if (organik) {
      kotak(g, 0.28, 0.11, 0.02, gelap, tx, 0.64, 0.195);
    } else {
      const lubangBotol = tabung(g, 0.065, 0.065, 0.02, 20, gelap, tx, 0.64, 0.195);
      lubangBotol.rotation.x = Math.PI / 2;
    }
    // labelPilahTong: satu label terbaca, tanpa teks kecil. Ukuran
    // font dihitung dari kata terpanjang (ANORGANIK) agar kedua label
    // sama besar dan teks selalu muat di dalam bingkai putih dengan
    // margin aman, tidak meluber keluar label/rangka tong.
    const gambarLabel = (ctx, cw, ch) => {
      ctx.fillStyle = organik ? '#14532d' : '#a16207';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, cw - 20, ch - 20);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let ukuranFont = 40;
      ctx.font = `bold ${ukuranFont}px sans-serif`;
      while (ctx.measureText('ANORGANIK').width > cw - 64 && ukuranFont > 20) {
        ukuranFont -= 2;
        ctx.font = `bold ${ukuranFont}px sans-serif`;
      }
      ctx.fillText(nama, cw / 2, ch / 2);
    };
    kanvas(g, 0.36, 0.19, organik ? '#14532d' : '#a16207', gambarLabel, tx, 0.34, 0.195, [320, 168]);
  }
}, { tipe: 'fasilitas' });
