// Pose & animasi diam alami (normal idle): napas 2-harmonik dengan dada
// mengembang, pindah berat pinggul, lengan rileks asimetris menjauh badan,
// kepala mikro menoleh, kaki sejajar rapat telapak rata di tanah.
// Sisa pose gait (kaki tak sejajar, pinggul rendah) dibereskan lapisan
// gerak natural dengan langkah kecil penutup ke posisi sejajar.
tambahAnimasi('diam', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const napas = Math.sin(w * 1.9) * 0.78 + Math.sin(w * 3.8 + 0.4) * 0.22;
  const geser = Math.sin(w * 0.48) * 0.35; // pindah berat sangat mikro
  const lirik = 0; // kepala diam; lirikan jarang diatur lapisan gerak natural
  const angguk = Math.sin(w * 1.9) * 0.008; // ikut napas mikro saja

  if (s.pinggul.position && typeof s.pinggul.position.set === 'function') {
    s.pinggul.position.set(geser * 0.016, 1.0 + napas * 0.004 - Math.abs(geser) * 0.003, 0);
  } else {
    s.pinggul.position.y = 1.0 + napas * 0.004;
  }
  s.pinggul.rotation.set(0, geser * 0.02, geser * 0.022);
  s.badan.rotation.set(0.02 + napas * 0.014, -geser * 0.016, -geser * 0.017);
  if (s.dada && s.dada.rotation) {
    // Dada mengembang saat menarik napas, bahu ikut naik sedikit.
    s.dada.rotation.set(napas * 0.02, -geser * 0.01, -geser * 0.008);
  }

  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, napas * 0.02 + angguk, lirik, -geser * 0.014);
  } else {
    s.kepala.rotation.set(napas * 0.02 + angguk, lirik, -geser * 0.014);
  }

  // Kaki sejajar rapat, telapak rata: lutut hampir lurus, tekuk mikro
  // asimetris mengikuti perpindahan berat, pergelangan kaki netral.
  const tekukKiri = 0.02 + Math.max(0, -geser) * 0.03;
  const tekukKanan = 0.02 + Math.max(0, geser) * 0.03;
  s.kakiKiri.paha.rotation.set(-tekukKiri * 0.5, 0.015, 0.008);
  s.kakiKiri.lutut.rotation.set(tekukKiri, 0, 0);
  s.kakiKanan.paha.rotation.set(-tekukKanan * 0.5, -0.015, -0.008);
  s.kakiKanan.lutut.rotation.set(tekukKanan, 0, 0);
  for (const k of [s.kakiKiri, s.kakiKanan]) {
    if (k.pergelanganKaki && k.pergelanganKaki.rotation) {
      k.pergelanganKaki.rotation.set(-0.01, 0, 0);
    }
    if (k.jariKaki && k.jariKaki.rotation) k.jariKaki.rotation.set(0, 0, 0);
  }

  // Lengan rileks: menjauh badan secukupnya, siku menekuk wajar dan
  // asimetris, berayun mikro mengikuti napas (bukan lurus kaku di sisi).
  for (const [l, sisi, fase] of [[s.lenganKiri, 1, 0], [s.lenganKanan, -1, 2.1]]) {
    const ayun = 0; // tangan diam rileks, napas hanya dada
    if (l.selangka && l.selangka.rotation) {
      l.selangka.rotation.set(napas * 0.015, 0, sisi * (0.02 + napas * 0.01));
    }
    l.bahu.rotation.set(0.04 + ayun + sisi * geser * 0.014, 0, sisi * (0.09 + napas * 0.01));
    l.siku.rotation.set(-0.24 - napas * 0.03 - (sisi > 0 ? 0.04 : 0), 0, -sisi * 0.05);
    if (l.telapak && l.telapak.rotation) {
      l.telapak.rotation.set(ayun * 0.6, sisi * 0.06, 0);
    }
  }
});
