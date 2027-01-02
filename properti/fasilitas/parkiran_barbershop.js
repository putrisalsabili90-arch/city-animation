// Properti Area Parkir Mobil & Motor khusus Barbershop:
// 4 slot parkir motor beratap kanopi baja modern berbingkai & atap polikarbonat bergaris di sisi kiri,
// jalur masuk tengah bebas hambatan menuju pintu kaca, serta 2 slot parkir mobil & rambu di sisi kanan.

tambahProperti('parkiranBarbershop', (g, opsi, { THREE, kotak, tabung }) => {
  const aspal = 0x3b424c;
  const garis = 0xf1f5f9;
  const kanstin = 0xcfd4da;
  const baja = 0x263140;
  const bajaTerang = 0x475569;

  // 1. Pelat aspal utama (24m x 12.6m), trotoar depan pintu, & kanstin tepi kuning-hitam
  kotak(g, 24.0, 0.07, 12.6, aspal, 0, 0.035, 0);
  kotak(g, 24.0, 0.12, 2.2, kanstin, 0, 0.06, -5.2);
  for (let kx = -11.4; kx <= 11.4; kx += 1.2) {
    const warnaKanstin = Math.round(kx * 2) % 2 === 0 ? 0xf2c14e : 0x20252d;
    kotak(g, 1.15, 0.14, 0.24, warnaKanstin, kx, 0.07, -4.1);
  }

  // 2. Marka 2 slot parkir mobil di sisi kanan (x = +4.8 & +9.0) + wheel stop
  for (const gx of [2.8, 6.9, 11.0]) {
    kotak(g, 0.14, 0.015, 5.2, garis, gx, 0.076, 1.8);
  }
  for (const sx of [4.8, 9.0]) {
    kotak(g, 1.5, 0.08, 0.16, 0x22262d, sx, 0.11, -0.5);
  }

  // 3. Zona parkir motor modern & kanopi rangka baja arsitektural di sisi kiri (x = -6.0, z = 1.6)
  // Pelat beton abu gelap + 4 petak motor sejajar selebar 1,15 m.
  // Hidung motor menghadap -Z; buritan dan gang keluar terbuka di z>3,65.
  const pusatSlotMotor = [-7.725, -6.575, -5.425, -4.275];
  kotak(g, 4.9, 0.03, 4.4, 0x333c48, -6.0, 0.075, 1.6);
  for (const gx of [-8.3, -7.15, -6.0, -4.85, -3.7]) {
    kotak(g, 0.09, 0.018, 3.8, garis, gx, 0.092, 1.6);
  }
  kotak(g, 4.7, 0.018, 0.10, 0xf2c14e, -6.0, 0.092, 3.65);
  for (const wx of pusatSlotMotor) {
    kotak(g, 0.70, 0.07, 0.13, 0x262d36, wx, 0.115, 0.35);
  }
  // Panah keluar dari gang motor ke halaman depan (+Z), tidak menutup slot.
  kotak(g, 0.16, 0.018, 0.90, garis, -6.0, 0.082, 4.35);
  kotak(g, 0.44, 0.018, 0.44, garis, -6.0, 0.082, 4.92).rotation.y = Math.PI / 4;

  // 4 Kolom baja WF kokoh dengan umpak/plint beton dasar & braket siku (gusset)
  const kolomKanopi = [[-8.1, -0.25], [-3.9, -0.25], [-8.1, 3.45], [-3.9, 3.45]];
  for (const [tx, tz] of kolomKanopi) {
    kotak(g, 0.30, 0.24, 0.30, 0x9ca3af, tx, 0.18, tz); // plint beton angkur
    kotak(g, 0.16, 0.06, 0.16, bajaTerang, tx, 0.31, tz); // plat dasar baja
    tabung(g, 0.075, 0.082, 2.52, 10, baja, tx, 1.56, tz); // tiang baja kokoh
    const siku = kotak(g, 0.08, 0.52, 0.08, bajaTerang, tx, 2.54, tz + (tz < 1 ? 0.26 : -0.26));
    if (siku && siku.rotation) siku.rotation.x = tz < 1 ? 0.78 : -0.78;
  }

  // Rangka atap baja miring (kuda-kuda, balok fascia, & rusuk purlin) + atap polikarbonat asap elegan
  const grupAtap = new THREE.Group();
  grupAtap.position.set(-6.0, 2.86, 1.6);
  if (grupAtap.rotation) grupAtap.rotation.x = 0.06;
  kotak(grupAtap, 4.95, 0.14, 0.14, baja, 0, 0, -2.02); // balok fascia belakang
  kotak(grupAtap, 4.95, 0.16, 0.14, baja, 0, 0, 2.02);  // balok fascia depan + talang
  for (const rx of [-2.42, -1.21, 0, 1.21, 2.42]) {
    kotak(grupAtap, 0.09, 0.11, 4.18, bajaTerang, rx, 0.01, 0); // rusuk melintang
  }
  for (const rz of [-1.0, 0, 1.0]) {
    kotak(grupAtap, 4.86, 0.06, 0.06, bajaTerang, 0, 0.06, rz); // gording/purlin
  }
  // Lis aksen merah-putih barbershop tipis di fascia depan
  kotak(grupAtap, 4.88, 0.04, 0.03, 0xdc2626, 0, 0.03, 2.10);
  kotak(grupAtap, 4.88, 0.04, 0.03, 0x2563eb, 0, -0.03, 2.10);
  // Lembaran atap polikarbonat tinted gelap (tidak melayang biru terang!)
  kotak(grupAtap, 4.90, 0.045, 4.12, 0x334155, 0, 0.09, 0, { opacity: 0.68, depthWrite: false, side: THREE.DoubleSide });
  g.add(grupAtap);

  // 4. Penempatan kendaraan terparkir (mobil, motor sport, skuter matic), rambu parkir, pot, & lampu
  if (typeof buatProperti === 'function') {
    buatProperti('mobilParkir', THREE, g, { x: 9.0, y: 0.07, z: 2.1, warna: 0x334155, putarY: Math.PI });
    buatProperti('motorParkir', THREE, g, { x: pusatSlotMotor[0], y: 0.09, z: 1.65, warna: 0x1d68a8, putarY: Math.PI });
    buatProperti('skuterMatic', THREE, g, { x: pusatSlotMotor[2], y: 0.09, z: 1.65, warna: 0xf1f5f9, aksen: 0xb91c1c, putarY: Math.PI });

    buatProperti('rambuParkir', THREE, g, { x: -6.0, y: 0.07, z: 5.5, teks: 'MOTOR', sub: 'PARKIR BARBER' });
    buatProperti('rambuParkir', THREE, g, { x: 6.9, y: 0.07, z: 5.5, teks: 'PARKIR', sub: 'MOBIL BARBER' });

    buatProperti('potTanaman', THREE, g, { x: -3.2, y: 0.12, z: -5.2 });
    buatProperti('potTanaman', THREE, g, { x: 3.2, y: 0.12, z: -5.2 });

    buatProperti('tiangLampu', THREE, g, { x: -10.8, y: 0.12, z: -5.0, duaLengan: false, tinggi: 4.8 });
    buatProperti('tiangLampu', THREE, g, { x: 10.8, y: 0.12, z: -5.0, duaLengan: false, tinggi: 4.8 });
  }
});
