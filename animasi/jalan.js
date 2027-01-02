// Animasi berjalan biomekanis alami: pelvic yaw berlawanan thoracic counter-yaw,
// stabilisasi kepala-leher, ayunan tangan rapat samping badan (bebas A-pose), & kurva lutut natural.
// Catatan: lapisan gerak_natural.js menimpa kaki/lengan dengan gait berbasis
// jarak + foot locking; pose ini jadi dasar/fallback yang seirama dengannya.
tambahAnimasi('jalan', (s, t = 0) => {
  const w = Number.isFinite(t) ? t : 0;
  const fase = w * 6.4; // rad; satu siklus penuh = 2 langkah
  const ayunKaki = 0.58;
  const ayunTangan = 0.58; // bahu ~28 derajat, tengah natural

  for (const [k, l, sisiLengan, geser] of [
    [s.kakiKiri, s.lenganKanan, -1, 0],
    [s.kakiKanan, s.lenganKiri, 1, Math.PI]
  ]) {
    const a = Math.sin(fase + geser);
    const c = Math.cos(fase + geser);
    k.paha.rotation.x = -a * ayunKaki;
    k.paha.rotation.z = -sisiLengan * 0.012;
    // Lutut: hampir lurus selama stance (kaki menapak, a dari + ke -),
    // menekuk hanya pada fase swing (c > 0 saat kaki terangkat ke depan).
    const swing = Math.max(0, c);
    k.lutut.rotation.x = 0.03 + swing * swing * 0.65;
    // Heel-toe roll: dorsifleksi saat heel strike, plantar saat toe-off.
    if (k.pergelanganKaki) {
      k.pergelanganKaki.rotation.x = -0.22 * Math.max(0, a) + 0.34 * Math.max(0, -a) * Math.max(0, -c + 0.4);
    }
    if (k.jariKaki) k.jariKaki.rotation.x = -0.4 * Math.max(0, -a) * Math.max(0, -c);

    // Lengan berlawanan kaki, rapat di sisi tubuh, siku menekuk saat tangan maju
    const maju = Math.max(0, a);
    l.bahu.rotation.set(-a * ayunTangan, sisiLengan * maju * 0.08, sisiLengan * 0.045);
    l.siku.rotation.set(-0.28 - maju * 0.28, 0, -sisiLengan * 0.05); // siku menekuk saat tangan maju
  }

  const sinF = Math.sin(fase);
  // Bob vertikal: terendah saat double-support, tertinggi saat midstance.
  const bob = -Math.cos(fase * 2);
  if (s.pinggul.position && typeof s.pinggul.position.set === 'function') {
    s.pinggul.position.set(sinF * 0.036, 0.985 + bob * 0.018, 0.02); // sway+bob sedang
  } else {
    s.pinggul.position.y = 0.955 + bob * 0.026;
  }
  // Pelvic counter-yaw & tilt halus berlawanan bahu/dada
  s.pinggul.rotation.set(0, -sinF * 0.11, sinF * 0.04);
  s.badan.rotation.set(0.14 + bob * 0.006, sinF * 0.13, -sinF * 0.025); // condong maju ~5 derajat

  // Stabilisasi pandangan kepala melalui sendi leher + kepala
  if (typeof aturTolehLeherKepala === 'function') {
    aturTolehLeherKepala(s, -0.01 + bob * 0.008, -sinF * 0.055, -sinF * 0.008);
  } else {
    s.kepala.rotation.set(-0.01, -sinF * 0.055, 0);
  }
});
