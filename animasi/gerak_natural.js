// ============================================================================
// LAPISAN GERAK NATURAL TERPUSAT (animasi/gerak_natural.js)
// Diterapkan ke SELURUH karakter (player + NPC) dari animasikan() di
// animasi.js, di atas pose prosedural yang sudah ada, tanpa mengubah pose
// khusus (duduk, pikul, sapu, SAR, kendaraan, dsb. hanya menerima sentuhan
// mikro). Semua parameter diukur per karakter dari jarak tempuh, kecepatan,
// percepatan, laju belok, dan tanah di bawah kaki — bukan waktu global,
// sehingga fase antar-karakter tidak sinkron dan kaki tidak meluncur.
//
// 15 teknik:
//  1. Gait            siklus langkah stance/swing dari jarak tempuh nyata
//  2. Foot locking    kaki stance terkunci di titik tanam dunia (IK 2-tulang)
//  3. Counter rotation pinggul vs dada berlawanan, kepala distabilkan
//  4. Overlapping     pegas lag sekunder kepala/lengan mengikuti gerak utama
//  5. Additive lean   condong dari percepatan, kecepatan, belokan, beban
//  6. Stride warping  panjang langkah & amplitudo mengikuti kecepatan nyata
//  7. Anticipation    jongkok/ayun lawan sebelum bergerak/aksi/lepas landas
//  8. Hangtime        pose membuka & melambat di puncak lompatan
//  9. Landing recovery serapan lutut/pinggul pegas setelah mendarat
// 10. Motion warping  titik tanam & yaw pinggul di-warp ke arah kecepatan;
//                      target tangan di-warp ke titik pegangan tugas
// 11. Surface normal  normal tanah menilt pinggul & tinggi tanam tiap kaki
// 12. Hand IK         IK 2-tulang hanya pegangan tugas; ayun lengan bebas FK
// 13. Inertialization offset pose lama meluruh pegas saat ganti gerakan
// 14. Kinetic chain   rantai fase pinggul->dada->kepala, bahu->siku->telapak
// 15. Active ragdoll  pegas PD sendi + inersia akar saat jatuh/terpukul
//
// Target pegangan tangan (opsional, untuk sistem tugas): isi
//   karakter.userData.targetTangan = { kiri:{x,y,z,bobot}, kanan:{...} }
// koordinat lokal karakter; tangan di-IK ke titik itu (motion warping).
// ============================================================================

const _GN = {
  gaitPenuh: /^(jalan|lari|kabur_hutan|olahraga_jogging|mendaki|terborgol_jalan)$/,
  gaitKaki: /^(pikul_cuanki_jalan|jalan_jongkok|angkat_sampah_jalan|angkat_tandu|gotong_tandu|gotong_keranda|giring_polisi|dorong_.+)$/,
  udara: /^(lompat|jatuh_terpelanting|parasut_jatuh_bebas|parasut_membuka)$/,
  diam: /^(diam|berdiri|lambai|siaga_.+|jaga_.+|antri_.+|ngobrol_.+|terborgol_diam)$/,
  beban: /^(pikul_.+|dorong_.+|angkat_.+|gotong_.+)$/,
  aksi: /^(pukul_.+|tendang.*|injak)$/,
  L1Kaki: 0.44, L2Kaki: 0.40, L1Lengan: 0.34, L2Lengan: 0.365
};

function _gnJepit(v, a, b) { return Math.max(a, Math.min(b, Number.isFinite(v) ? v : 0)); }

// Penjaga NaN: pose/posisi NaN membuat mesh hilang dari render (bounding
// sphere NaN ter-cull frustum). Pulihkan posisi baik terakhir dan nolkan
// rotasi sendi yang tidak finite agar karakter tidak pernah menghilang.
function _gnJagaNaN(karakter, s, st) {
  const p = karakter && karakter.position;
  if (p) {
    if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
      if (st) st.posBaik = { x: p.x, y: p.y, z: p.z };
    } else if (st && st.posBaik) {
      p.x = st.posBaik.x; p.y = st.posBaik.y; p.z = st.posBaik.z;
      if (st) { st.vel = { x: 0, y: 0, z: 0 }; st.velHalus = { x: 0, y: 0, z: 0 }; }
    } else { p.x = 0; p.y = 0; p.z = 0; }
  }
  if (karakter && karakter.rotation && !Number.isFinite(karakter.rotation.y)) karakter.rotation.y = 0;
  const sendi = [s && s.pinggul, s && s.badan, s && s.dada, s && s.leher, s && s.kepala,
    s && s.lenganKiri && s.lenganKiri.bahu, s && s.lenganKiri && s.lenganKiri.siku,
    s && s.lenganKanan && s.lenganKanan.bahu, s && s.lenganKanan && s.lenganKanan.siku,
    s && s.kakiKiri && s.kakiKiri.paha, s && s.kakiKiri && s.kakiKiri.lutut,
    s && s.kakiKanan && s.kakiKanan.paha, s && s.kakiKanan && s.kakiKanan.lutut];
  for (const j of sendi) {
    if (!j || !j.rotation) continue;
    for (const a of ['x', 'y', 'z']) if (!Number.isFinite(j.rotation[a])) j.rotation[a] = 0;
  }
  if (s && s.pinggul && s.pinggul.position) {
    for (const a of ['x', 'y', 'z']) {
      if (!Number.isFinite(s.pinggul.position[a])) s.pinggul.position[a] = a === 'y' ? 1 : 0;
    }
  }
}
function _gnHalus(x) { const c = _gnJepit(x, 0, 1); return c * c * (3 - 2 * c); }
function _gnSelisihSudut(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}


// --- API pegangan tugas (hand IK) untuk sistem tugas ---
// Sistem tugas memanggil aturTargetTangan() sebelum animasikan() selama
// pegangan aktif, dan lepasTargetTangan() saat pegangan berakhir, agar
// target lama tidak menahan tangan selamanya.
function aturTargetTangan(karakter, kiri, kanan, sumber) {
  if (!karakter || !karakter.userData) return;
  const norm = t => (t && Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.z))
    ? { x: t.x, y: t.y, z: t.z, bobot: _gnJepit(t.bobot !== undefined ? t.bobot : 1, 0, 1) } : null;
  const k = norm(kiri), n = norm(kanan);
  if (!k && !n) { lepasTargetTangan(karakter, sumber); return; }
  karakter.userData.targetTangan = { kiri: k, kanan: n, sumber: sumber || 'tugas' };
}
// --- API pandangan kursor: kepala menoleh/menengadah mengikuti arah
// pandang kamera (mis. drag ke atas melihat matahari). Kamera memanggil
// ini tiap frame dengan bobot 0..1; bobot 0 = kepala kembali ke pose
// gerak biasa. Diterapkan di akhir gerakNaturalSesudah agar tidak
// ditimpa smoothing/inertialization/ragdoll.
function aturPandanganKursorKarakter(karakter, yawDunia, pitch, bobot) {
  if (!karakter || !karakter.userData) return;
  karakter.userData.pandanganKursor = {
    yaw: Number.isFinite(yawDunia) ? yawDunia : 0,
    pitch: Number.isFinite(pitch) ? pitch : 0,
    bobot: _gnJepit(bobot !== undefined ? bobot : 1, 0, 1)
  };
}
function lepasTargetTangan(karakter, sumber) {
  if (!karakter || !karakter.userData) return;
  const t = karakter.userData.targetTangan;
  if (!t) return;
  if (sumber && t.sumber && t.sumber !== sumber) return; // milik sistem lain
  karakter.userData.targetTangan = null;
}
// Titik pegangan dunia -> lokal karakter (yaw + skala), untuk tandu/hoist/kemudi.
function targetTanganDariDunia(karakter, wx, wy, wz, bobot) {
  const pos = (karakter && karakter.position) || { x: 0, y: 0, z: 0 };
  const yaw = (karakter && karakter.rotation && karakter.rotation.y) || 0;
  const skala = (karakter && karakter.scale && karakter.scale.x > 0) ? karakter.scale.x : 1;
  const relX = (wx - pos.x) / skala, relY = (wy - (pos.y || 0)) / skala, relZ = (wz - pos.z) / skala;
  const majuX = Math.sin(yaw), majuZ = Math.cos(yaw), kananX = Math.cos(yaw), kananZ = -Math.sin(yaw);
  return { x: relX * kananX + relZ * kananZ, y: relY, z: relX * majuX + relZ * majuZ,
           bobot: bobot !== undefined ? bobot : 1 };
}
// Motion warping titik-ke-titik: lintasan melengkung lewat titik pijakan
// (opsi.pijakan {x,y,z} atau titik tengah terangkat), anticipation dip di
// awal, settle di akhir, yaw di-warp mengikuti progres. Mengembalikan
// {x,y,z,rotY,sm} untuk progres p 0..1 naik/turun kendaraan & duduk kursi.
function warpTitikGerak(dari, ke, p, opsi) {
  const o = opsi || {};
  const u = _gnJepit(p, 0, 1);
  const sm = _gnHalus(u);
  const pijak = o.pijakan || {
    x: (dari.x + ke.x) / 2, z: (dari.z + ke.z) / 2,
    y: Math.max(dari.y || 0, ke.y || 0) + (o.angkatPijakan !== undefined ? o.angkatPijakan : 0.10)
  };
  // Bezier kuadrat dari -> pijakan -> ke: kaki menapak pijakan di tengah.
  const a = (1 - sm) * (1 - sm), b = 2 * (1 - sm) * sm, c = sm * sm;
  const dip = Math.sin(Math.min(1, u / 0.22) * Math.PI) * (o.dipAntisipasi || 0) * (u < 0.22 ? 1 : 0);
  const settle = Math.sin(Math.max(0, (u - 0.78) / 0.22) * Math.PI) * (o.settle || 0) * (u > 0.78 ? 1 : 0);
  const rotDari = dari.rotY || 0, rotKe = ke.rotY !== undefined ? ke.rotY : rotDari;
  return {
    x: a * dari.x + b * pijak.x + c * ke.x,
    y: a * (dari.y || 0) + b * (pijak.y || 0) + c * (ke.y || 0) - dip - settle,
    z: a * dari.z + b * pijak.z + c * ke.z,
    rotY: rotDari + _gnSelisihSudut(rotKe, rotDari) * sm,
    sm
  };
}


// Pegangan kemudi pengemudi: dua tangan terkunci ke lingkar setir (mobil,
// berputar mengikuti sudutStir) atau grip stang (motor/skuter).
function aturPeganganKemudi(karakter, sudutStir, jenis) {
  if (!karakter) return;
  const stir = _gnJepit(sudutStir || 0, -0.55, 0.55);
  if (jenis === 'motor' || jenis === 'skuter') {
    const gx = 0.34 * Math.cos(stir), gz = 0.44 - Math.abs(Math.sin(stir)) * 0.10;
    aturTargetTangan(karakter,
      { x: gx, y: 1.14, z: gz - Math.sin(stir) * 0.30, bobot: 1 },
      { x: -gx, y: 1.14, z: gz + Math.sin(stir) * 0.30, bobot: 1 }, 'kemudi');
    return;
  }
  const putar = stir * 2.4, r = 0.26, cy = 1.20, cz = 0.54;
  aturTargetTangan(karakter,
    { x: r * Math.cos(putar), y: cy + r * Math.sin(putar), z: cz, bobot: 1 },
    { x: -r * Math.cos(putar), y: cy - r * Math.sin(putar), z: cz, bobot: 1 }, 'kemudi');
}

function _gnState(karakter) {
  const u = karakter.userData;
  if (!u.gerakNatural) {
    const p = karakter.position || { x: 0, y: 0, z: 0 };
    // Benih fase dari posisi: karakter tidak melangkah serempak.
    const benih = Math.abs(Math.sin((p.x || 0) * 12.9898 + (p.z || 0) * 78.233) * 43758.5453) % 1;
    u.gerakNatural = {
      pos: { x: p.x || 0, y: p.y || 0, z: p.z || 0 },
      yaw: karakter.rotation ? (karakter.rotation.y || 0) : 0,
      vel: { x: 0, y: 0, z: 0 }, velHalus: { x: 0, y: 0, z: 0 },
      aksel: { x: 0, z: 0 }, lajuBelok: 0, kecepatan: 0,
      fase: benih, gerak: '', waktuGerak: 0,
      kaki: [
        { tanam: null, ayunDari: null, stance: false },
        { tanam: null, ayunDari: null, stance: false }
      ],
      normal: { x: 0, z: 0 }, normalTimer: 0, tanahY: p.y || 0,
      antisipasi: 0, mendarat: 0, dampakMendarat: 0, vySebelum: 0,
      inersia: null, poseAkhir: null,
      lag: { badanRy: 0, badanRyV: 0, dadaRx: 0, dadaRxV: 0, kepalaRx: 0, kepalaRxV: 0, kepalaRy: 0, kepalaRyV: 0,
             sikuKiri: 0, sikuKiriV: 0, sikuKanan: 0, sikuKananV: 0,
             bahuKiri: 0, bahuKiriV: 0, bahuKanan: 0, bahuKananV: 0,
             sikuBebasKiri: -0.3, sikuBebasKiriV: 0, sikuBebasKanan: -0.3, sikuBebasKananV: 0 },
      ragdoll: {}, ragdollBobot: 0
    };
  }
  return u.gerakNatural;
}

function _gnTanah(x, z, yAcuan) {
  if (typeof tinggiPermukaanPeta === 'function') {
    try {
      const h = tinggiPermukaanPeta(x, z);
      if (Number.isFinite(h) && Math.abs(h - yAcuan) < 0.9) return h;
    } catch (e) { /* abaikan */ }
  }
  return yAcuan;
}

// --- Matriks rotasi Euler XYZ (konvensi THREE) untuk IK kaki penuh ---
function _gnMatEuler(r) {
  const cx = Math.cos(r.x || 0), sx = Math.sin(r.x || 0);
  const cy = Math.cos(r.y || 0), sy = Math.sin(r.y || 0);
  const cz = Math.cos(r.z || 0), sz = Math.sin(r.z || 0);
  return [
    [cy * cz, -cy * sz, sy],
    [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
    [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]
  ];
}
function _gnMatKali(A, B) {
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
  return C;
}
function _gnMatVektor(A, v) {
  return {
    x: A[0][0] * v.x + A[0][1] * v.y + A[0][2] * v.z,
    y: A[1][0] * v.x + A[1][1] * v.y + A[1][2] * v.z,
    z: A[2][0] * v.x + A[2][1] * v.y + A[2][2] * v.z
  };
}
function _gnMatTransposVektor(A, v) { // A^T * v (rotasi invers)
  return {
    x: A[0][0] * v.x + A[1][0] * v.y + A[2][0] * v.z,
    y: A[0][1] * v.x + A[1][1] * v.y + A[2][1] * v.z,
    z: A[0][2] * v.x + A[1][2] * v.y + A[2][2] * v.z
  };
}
function _gnEulerDariMat(M) {
  const y = Math.asin(_gnJepit(M[0][2], -1, 1));
  if (Math.abs(Math.cos(y)) > 1e-4) {
    return { x: Math.atan2(-M[1][2], M[2][2]), y, z: Math.atan2(-M[0][1], M[0][0]) };
  }
  return { x: Math.atan2(M[2][1], M[1][1]), y, z: 0 };
}
const _gnNorm = v => {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
};
const _gnSilang = (a, b) => ({
  x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x
});

// Profil swing Hermite dengan kemiringan ujung NEGATIF (retraksi):
// relatif badan, kaki stance bergerak mundur secepat badan; kaki
// swing harus mulai dan mengakhiri ayunan juga bergerak mundur
// (kecepatan dunia ~0 di toe-off dan tanam), bukan maju lalu berbalik
// seketika saat tanam. Smoothstep lama (turunan 0) dan profil maju
// di ujung sama-sama membuat kecepatan kaki berbalik dalam satu
// frame di setiap tanam = sentakan glitch. Overshoot retraksi hanya
// ~0,01 lokal, di dalam jangkauan kaki.
function _gnProfilAyun(u, lari) {
  const c = _gnJepit(u, 0, 1), m = lari ? -0.5 : -0.35;
  const u2 = c * c, u3 = u2 * c;
  return (-2 * u3 + 3 * u2) + m * (u3 - 2 * u2 + c) + m * (u3 - u2);
}
// Busur angkat swing: turunan 0 di kedua ujung (sin(pow(u,0.8)*pi) lama
// turunannya meledak di toe-off sehingga sepatu melonjak naik seketika).
function _gnBusurAyun(u) {
  const c = _gnJepit(u, 0, 1);
  return 16 * c * c * (1 - c) * (1 - c);
}
// Interpolasi keyframe halus untuk sudut pergelangan/jari: nilai di
// batas fase harus sama persis dari kedua sisi agar tidak melompat.
function _gnKunciSudut(u, kunci) {
  const c = _gnJepit(u, 0, 1);
  for (let i = 1; i < kunci.length; i++) {
    if (c <= kunci[i][0]) {
      const [u0, v0] = kunci[i - 1], [u1, v1] = kunci[i];
      return v0 + (v1 - v0) * _gnHalus((c - u0) / Math.max(1e-6, u1 - u0));
    }
  }
  return kunci[kunci.length - 1][1];
}

// IK 2-tulang kaki PENUH: posisi sendi pinggul sebenarnya (translasi
// sway/lean pinggul + rotasi pinggul yaw/roll/lean) diperhitungkan,
// bukan hanya pinggulY dan kompensasi Rx. Cara lama mengabaikan
// pinggul.position.x/z dan rotasi yaw/roll: pergelangan meleset
// ~0,11 dunia dari titik tanam, kaki stance bergeser mengikuti sway
// (drift), dan kunci-ulang stance di akhir tahap 2 bahkan tidak
// mengirim pinggulZ sehingga kaki stance melompat 0,10 lokal di
// transisi stance<->swing — itulah sepatu melayang/glitch yang
// terlihat jelas di weight paint view. Kini arah paha/betis dihitung
// di ruang karakter (lutut ke depan lewat pole +Z), lalu diubah ke
// ruang pinggul; pergelangan mendarat tepat di target bila terjangkau.
function _gnIKKaki(kaki, sisi, pinggul, target) {
  const L1 = _GN.L1Kaki, L2 = _GN.L2Kaki;
  const posP = (pinggul && pinggul.position) || { x: 0, y: 1, z: 0 };
  const rotP = (pinggul && pinggul.rotation) || { x: 0, y: 0, z: 0 };
  const Rp = _gnMatEuler(rotP);
  const ofset = _gnMatVektor(Rp, { x: sisi * 0.14, y: -0.05, z: 0 });
  const H = { x: posP.x + ofset.x, y: posP.y + ofset.y, z: posP.z + ofset.z };
  let dx = target.x - H.x, dy = target.y - H.y, dz = target.z - H.z;
  let d = Math.hypot(dx, dy, dz);
  const dJepit = _gnJepit(d, 0.2, L1 + L2 - 0.0005);
  if (d > 1e-6 && dJepit !== d) { const k = dJepit / d; dx *= k; dy *= k; dz *= k; d = dJepit; }
  const u = { x: dx / d, y: dy / d, z: dz / d }; // arah pinggul -> pergelangan
  // Sumbu tekuk lutut: tegak lurus bidang langkah, lutut mengarah +Z.
  let n = _gnSilang({ x: 0, y: 0, z: 1 }, u);
  if (Math.hypot(n.x, n.y, n.z) < 1e-4) n = { x: 1, y: 0, z: 0 };
  n = _gnNorm(n);
  const w = _gnSilang(u, n); // arah tonjolan lutut (ke depan)
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const K = { x: H.x + u.x * a + w.x * h, y: H.y + u.y * a + w.y * h, z: H.z + u.z * a + w.z * h };
  const u1 = _gnNorm({ x: K.x - H.x, y: K.y - H.y, z: K.z - H.z }); // arah paha
  const u2 = _gnNorm({ x: H.x + dx - K.x, y: H.y + dy - K.y, z: H.z + dz - K.z }); // arah betis
  // Basis rangka paha di ruang karakter: X = sumbu lutut, -Y = arah paha.
  const xA = n, yA = { x: -u1.x, y: -u1.y, z: -u1.z };
  const zA = _gnNorm(_gnSilang(xA, yA));
  const yA2 = _gnSilang(zA, xA);
  const RpahaKarakter = [
    [xA.x, yA2.x, zA.x], [xA.y, yA2.y, zA.y], [xA.z, yA2.z, zA.z]
  ];
  // Ke ruang pinggul: Rpaha = Rp^T * RpahaKarakter.
  const RpT = [[Rp[0][0], Rp[1][0], Rp[2][0]], [Rp[0][1], Rp[1][1], Rp[2][1]], [Rp[0][2], Rp[1][2], Rp[2][2]]];
  const ePaha = _gnEulerDariMat(_gnMatKali(RpT, RpahaKarakter));
  kaki.paha.rotation.set(ePaha.x, ePaha.y, ePaha.z);
  const tekuk = Math.acos(_gnJepit(u1.x * u2.x + u1.y * u2.y + u1.z * u2.z, -1, 1));
  kaki.lutut.rotation.set(tekuk, 0, 0);
}

// Pitch sepatu di ruang karakter = sudutTujuan (heel strike negatif =
// ujung naik, toe-off positif), mengompensasi orientasi betis penuh.
// Cara lama hanya mengurangi lean pinggul, jadi sol sepatu ikut miring
// betis sampai ~44 derajat saat swing/stance: tumit terangkat jauh dari
// manset celana dan sepatu terbaca melayang terpisah.
function _gnAturPergelangan(s, kaki, sudutTujuan) {
  if (!kaki || !kaki.pergelanganKaki) return;
  const Rlutut = _gnMatKali(
    _gnMatKali(_gnMatEuler(s.pinggul.rotation), _gnMatEuler(kaki.paha.rotation)),
    _gnMatEuler(kaki.lutut.rotation));
  const n = _gnNorm({ x: Rlutut[0][0], y: Rlutut[1][0], z: Rlutut[2][0] }); // sumbu lutut karakter
  // Rangka sepatu tujuan: putar identitas mengelilingi sumbu lutut.
  const c = Math.cos(sudutTujuan), sn = Math.sin(sudutTujuan);
  const putar = v => {
    const sil = _gnSilang(n, v), dot = n.x * v.x + n.y * v.y + n.z * v.z;
    return {
      x: v.x * c + sil.x * sn + n.x * dot * (1 - c),
      y: v.y * c + sil.y * sn + n.y * dot * (1 - c),
      z: v.z * c + sil.z * sn + n.z * dot * (1 - c)
    };
  };
  const xA = n, yA = putar({ x: 0, y: 1, z: 0 }), zA = _gnNorm(_gnSilang(xA, yA));
  const yA2 = _gnSilang(zA, xA);
  const Rtujuan = [[xA.x, yA2.x, zA.x], [xA.y, yA2.y, zA.y], [xA.z, yA2.z, zA.z]];
  const RlututT = [[Rlutut[0][0], Rlutut[1][0], Rlutut[2][0]],
    [Rlutut[0][1], Rlutut[1][1], Rlutut[2][1]], [Rlutut[0][2], Rlutut[1][2], Rlutut[2][2]]];
  const e = _gnEulerDariMat(_gnMatKali(RlututT, Rtujuan));
  kaki.pergelanganKaki.rotation.set(e.x, e.y, e.z);
}

// IK 2-tulang lengan: target lokal karakter -> sudut bahu/siku (siku ke belakang).
function _gnIKLengan(lengan, sisi, pinggulY, target) {
  const bahuX = sisi * 0.4, bahuY = pinggulY + 0.68;
  const dx = target.x - bahuX, dy = target.y - bahuY, dz = target.z;
  const L1 = _GN.L1Lengan, L2 = _GN.L2Lengan;
  const d = _gnJepit(Math.hypot(dx, dy, dz), 0.15, L1 + L2 - 0.01);
  const alfa = Math.atan2(dz, -dy);
  const beta = Math.acos(_gnJepit((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  lengan.bahu.rotation.x = -(alfa - beta);
  lengan.bahu.rotation.y = 0;
  lengan.bahu.rotation.z = Math.asin(_gnJepit(dx / d, -0.85, 0.85));
  lengan.siku.rotation.x = -(Math.PI - Math.acos(_gnJepit((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)));
  lengan.siku.rotation.z = -sisi * 0.04;
}

function _gnPegas(st, kunci, target, k, c, dt) {
  const vK = kunci + 'V';
  if (!Number.isFinite(st[kunci])) st[kunci] = target;
  if (!Number.isFinite(st[vK])) st[vK] = 0;
  // Substep <=1/240 dtk: pegas kaku (k550) dengan Euler eksplisit pada
  // dt frame rendah (20 FPS = 0,05) menambah energi tiap langkah dan
  // amplitudo tumbuh tanpa batas sampai lengan/kepala berputar penuh.
  const langkah = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / langkah;
  for (let i = 0; i < langkah; i++) {
    const a = (target - st[kunci]) * k - st[vK] * c;
    st[vK] = _gnJepit(st[vK] + a * h, -14, 14);
    st[kunci] += st[vK] * h;
  }
  return st[kunci];
}

// ---------------------------------------------------------------------------
// Tahap 1 (sebelum penghalusan pose): ukur gerak nyata + gait/lean/dll.
// ---------------------------------------------------------------------------
function gerakNaturalSebelum(karakter, gerak, t, dtMentah) {
  const s = karakter && karakter.userData && karakter.userData.sendi;
  if (!s || !s.pinggul || !s.kakiKiri || !s.lenganKiri) return;
  const st = _gnState(karakter);
  _gnJagaNaN(karakter, s, st);
  const dt = _gnJepit(Number.isFinite(dtMentah) && dtMentah > 0 ? dtMentah : 0.016, 0.001, 0.05);
  st.dt = dt;
  const pos = karakter.position || { x: 0, y: 0, z: 0 };
  const yaw = karakter.rotation ? (karakter.rotation.y || 0) : 0;
  const skala = (karakter.scale && Number.isFinite(karakter.scale.x) && karakter.scale.x > 0) ? karakter.scale.x : 1;
  st.skala = skala; st.yaw = yaw;

  // --- Ukur kecepatan/percepatan/belokan nyata ---
  const dx = (pos.x || 0) - st.pos.x, dy = (pos.y || 0) - st.pos.y, dz = (pos.z || 0) - st.pos.z;
  const jarak = Math.hypot(dx, dz);
  if (jarak > 3 || Math.abs(dy) > 4) { // teleport: reset, jangan meledak
    st.vel = { x: 0, y: 0, z: 0 }; st.velHalus = { x: 0, y: 0, z: 0 };
    st.kaki[0].tanam = st.kaki[1].tanam = null; st.inersia = null;
  } else {
    const vx = dx / dt, vy = dy / dt, vz = dz / dt;
    const aAksel = 1 - Math.exp(-dt * 5);
    st.aksel.x += (_gnJepit((vx - st.vel.x) / dt, -14, 14) - st.aksel.x) * aAksel;
    st.aksel.z += (_gnJepit((vz - st.vel.z) / dt, -14, 14) - st.aksel.z) * aAksel;
    st.vel = { x: vx, y: vy, z: vz };
    const aVel = 1 - Math.exp(-dt * 9);
    st.velHalus.x += (vx - st.velHalus.x) * aVel;
    st.velHalus.y += (vy - st.velHalus.y) * aVel;
    st.velHalus.z += (vz - st.velHalus.z) * aVel;
  }
  st.kecepatan = Math.hypot(st.velHalus.x, st.velHalus.z) / skala;
  const belok = _gnSelisihSudut(yaw, st.yawLalu !== undefined ? st.yawLalu : yaw) / dt;
  st.lajuBelok += (_gnJepit(belok, -6, 6) - st.lajuBelok) * (1 - Math.exp(-dt * 7));
  st.yawLalu = yaw;
  st.pos = { x: pos.x || 0, y: pos.y || 0, z: pos.z || 0 };

  const g = gerak || 'diam';
  const gaitPenuh = _GN.gaitPenuh.test(g);
  const gaitKaki = _GN.gaitKaki.test(g);
  const diUdara = _GN.udara.test(g);
  const diamSaja = _GN.diam.test(g);
  const berbeban = _GN.beban.test(g);
  st.kategori = { gaitPenuh, gaitKaki, diUdara, diamSaja, berbeban, g };

  // --- Transisi: anticipation, landing recovery, inertialization ---
  if (g !== st.gerak) {
    const sebelum = st.gerak;
    if ((gaitPenuh || gaitKaki) && !_GN.gaitPenuh.test(sebelum) && !_GN.gaitKaki.test(sebelum)) st.antisipasi = 1;
    if (_GN.aksi.test(g)) st.antisipasi = Math.max(st.antisipasi, 0.8);
    if (g === 'lompat') st.antisipasi = Math.max(st.antisipasi, 0.9);
    if (_GN.udara.test(sebelum) && !diUdara) {
      st.mendarat = 1;
      st.dampakMendarat = _gnJepit(Math.abs(st.vySebelum) / 6.5, 0.25, 1.15);
      st.ragdollBobot = Math.max(st.ragdollBobot, st.dampakMendarat * 0.55);
    }
    if (g === 'kena_pukul') st.ragdollBobot = Math.max(st.ragdollBobot, 0.75);
    if (g === 'jatuh_terpelanting') st.ragdollBobot = 1;
    st.gerak = g; st.waktuGerak = 0;
    st.gantiGerak = true;
    if (diamSaja) {
      // Masuk idle: buang sisa kecepatan pegas gait agar lengan/kepala
      // tidak terus berputar dari momentum langkah terakhir.
      for (const kunci of Object.keys(st.lag)) {
        if (kunci.endsWith('V')) st.lag[kunci] = 0;
      }
      st.lag.bahuKiri = st.lag.bahuKanan = -0.06;
      st.lag.sikuBebasKiri = -0.34; st.lag.sikuBebasKanan = -0.24;
      st.lag.kepalaRy = 0; st.lag.kepalaRx = 0;
      st.lag.badanRy = 0; st.lag.dadaRx = 0;
      st.ragdollBobot = 0;
    }
  }
  st.waktuGerak += dt;
  st.vySebelum = st.velHalus.y;
  st.antisipasi = Math.max(0, st.antisipasi - dt / 0.16);
  st.mendarat = Math.max(0, st.mendarat - dt / 0.42);
  if (g !== 'jatuh_terpelanting') st.ragdollBobot = Math.max(0, st.ragdollBobot - dt * 1.6);

  // --- Surface normal (disampel berkala, bukan tiap frame) ---
  st.normalTimer -= dt;
  if ((gaitPenuh || gaitKaki || diamSaja) && st.normalTimer <= 0) {
    st.normalTimer = 0.14;
    const y0 = pos.y || 0, e = 0.38 * skala;
    const hx = (_gnTanah(pos.x + e, pos.z, y0) - _gnTanah(pos.x - e, pos.z, y0)) / (2 * e);
    const hz = (_gnTanah(pos.x, pos.z + e, y0) - _gnTanah(pos.x, pos.z - e, y0)) / (2 * e);
    st.normal.x += (_gnJepit(hx, -0.55, 0.55) - st.normal.x) * 0.5;
    st.normal.z += (_gnJepit(hz, -0.55, 0.55) - st.normal.z) * 0.5;
    st.tanahY = _gnTanah(pos.x, pos.z, y0);
  }

  const majuX = Math.sin(yaw), majuZ = Math.cos(yaw);
  const kananX = Math.cos(yaw), kananZ = -Math.sin(yaw);
  const velMaju = (st.velHalus.x * majuX + st.velHalus.z * majuZ) / skala;
  const velSamping = (st.velHalus.x * kananX + st.velHalus.z * kananZ) / skala;
  const akselMaju = (st.aksel.x * majuX + st.aksel.z * majuZ) / skala;
  st.velMaju = velMaju; st.velSamping = velSamping;

  // =========================================================================
  // GAIT + STRIDE WARPING + FOOT LOCKING (target kaki dihitung di sini,
  // IK diterapkan di tahap 2 setelah penghalusan agar tanam tidak meluncur)
  // =========================================================================
  st.targetKaki = null;
  if (gaitPenuh || gaitKaki) {
    const lari = g === 'lari' || g === 'kabur_hutan' || st.kecepatan > 2.4; // kecepatan nyata tinggi = pose lari, bukan shuffle jalan
    const nyata = st.kecepatan > 0.16;
    const kec = nyata ? st.kecepatan : (lari ? 4.1 : 1.35);
    const amp = _gnJepit(0.70 + kec * 0.15, 0.72, 1) * (berbeban ? 0.8 : 1);
    const fraksiStance = lari ? 0.42 : _gnJepit(0.66 - kec * 0.03, 0.56, 0.62);
    // Geometri langkah DITURUNKAN dari jangkauan kaki chibi, bukan
    // sebaliknya. Kaki total 0,84, sendi pinggul ~0,88 di atas
    // pergelangan stance: jangkauan horizontal nyata hanya ~0,35.
    // Cara lama: langkah 0,52 + fraksi stance 0,616 membuat badan
    // berjalan 0,64 lokal selama stance, padahal rentang kaki hanya
    // depan 0,27 + belakang 0,32 = 0,59, ditambah offset pinggul
    // z 0,10/0,20 yang memakan jangkauan belakang — target stance
    // akhir berjarak ~0,91 dari sendi pinggul, di luar kaki 0,84.
    // IK menjepit jaraknya: sepatu terangkat dari titik tanam,
    // melayang dan terseret (glitch). Kini rentang depan+belakang
    // menentukan langkah: travel stance = fraksiStance*siklus harus
    // persis sama dengan rentang kaki, dan kedua ujung rentang
    // terjangkau pada tinggi pinggul gait di bawah.
    const faktorKecepatan = lari ? _gnJepit(kec / 3.4, 0.6, 1) : _gnJepit(kec / 1.45, 0.55, 1);
    let faktorJangkau = faktorKecepatan * (berbeban ? 0.85 : 1);
    if (g === 'jalan_jongkok') faktorJangkau *= 0.7;
    const jangkauDepan = (lari ? 0.22 : 0.24) * faktorJangkau;
    const jangkauBelakang = (lari ? 0.38 : 0.32) * faktorJangkau;
    const langkah = (jangkauDepan + jangkauBelakang) / (2 * fraksiStance);
    const siklus = langkah * 2;
    const heelRise = lari ? 0.12 : 0.05;
    const yPergelangan = 0.125; // sol sepatu berakhir 0,13 di bawah pergelangan: target 0,11 lama membuat sol tenggelam
    const clearance = (lari ? 0.20 : 0.10) * amp;
    if (nyata) st.fase = (st.fase + (jarak / skala) / siklus) % 1;
    else st.fase = ((Number.isFinite(t) ? t : 0) * (lari ? 2.05 : 1.18)) % 1; // etalase di tempat: kadens terbaca
    st.gait = { fase: st.fase, amp, lari, kec, nyata, langkah, fraksiStance };

    // Target kaki lokal dari siklus (FK) — diganti tanam dunia bila nyata.
    const target = [];
    for (let i = 0; i < 2; i++) {
      const sisi = i === 0 ? 1 : -1;
      const f = (st.fase + i * 0.5) % 1;
      let zLokal, yLokal = yPergelangan;
      if (f < fraksiStance) { // stance: kaki bergerak ke belakang relatif badan
        const u = f / fraksiStance;
        zLokal = jangkauDepan + (-jangkauBelakang - jangkauDepan) * u;
        if (u > 0.68) yLokal += _gnHalus((u - 0.68) / 0.32) * heelRise; // heel rise toe-off
      } else { // swing: ayun ke depan, mulai dari tinggi heel-rise toe-off
        const u = (f - fraksiStance) / (1 - fraksiStance);
        zLokal = -jangkauBelakang + (jangkauDepan + jangkauBelakang) * _gnProfilAyun(u, lari);
        // y menyambung heel rise di u=0 (dulu jatuh 0,05/0,15 seketika)
        // dan kembali ke tinggi tanam di u=1, busur di tengah saja.
        yLokal = yPergelangan + heelRise * (1 - _gnHalus(Math.min(1, u / 0.35)))
          + _gnBusurAyun(u) * clearance;
      }
      target.push({ x: sisi * 0.16, y: yLokal, z: zLokal, f, sisi });
    }

    if (nyata) {
      // Foot locking + motion warping titik tanam.
      for (let i = 0; i < 2; i++) {
        const kk = st.kaki[i], tg = target[i];
        const stance = tg.f < fraksiStance;
        if (stance && !kk.stance) {
          // Tanam tepat di jangkauDepan: tambahan prediksi kecepatan
          // lama mendorong tanam ~0,03 lokal lebih jauh sampai di luar
          // jangkauan kaki. Motion warping belokan tetap lewat arah
          // hadap (maju/kanan) saat tanam.
          const wx = pos.x + majuX * skala * jangkauDepan + kananX * skala * tg.x;
          const wz = pos.z + majuZ * skala * jangkauDepan + kananZ * skala * tg.x;
          kk.tanam = { x: wx, y: _gnTanah(wx, wz, pos.y || 0)  + yPergelangan * skala, z: wz };
          kk.ayunDari = null;
        }
        if (!stance && kk.stance && kk.tanam) {
          // Swing mulai dari tinggi heel-rise toe-off, bukan tinggi
          // tanam: dulu pergelangan jatuh 0,05/0,15 lokal dalam satu
          // frame di awal swing (sepatu seperti terlepas lalu jatuh).
          kk.ayunDari = { x: kk.tanam.x, y: kk.tanam.y + heelRise * skala, z: kk.tanam.z };
        }
        kk.stance = stance;
        if (stance && kk.tanam) {
          // Stance: target dari titik tanam dunia yang terkunci.
          const dunia = kk.tanam;
          const relX = (dunia.x - pos.x) / skala, relY = (dunia.y - (pos.y || 0)) / skala, relZ = (dunia.z - pos.z) / skala;
          tg.x = relX * kananX + relZ * kananZ;
          tg.y = relY;
          tg.z = relX * majuX + relZ * majuZ;
          tg.x = tg.sisi * Math.max(0.13, Math.abs(tg.x)); // kaki tidak menyilang garis tengah
          const uS = tg.f / fraksiStance;
          if (uS > 0.68) tg.y += _gnHalus((uS - 0.68) / 0.32) * heelRise; // heel rise di atas tanam
        } else {
          // Swing: target LOKAL dari profil FK di atas. Interpolasi
          // dunia lama dari titik toe-off tetap ke tujuan yang ikut
          // bergerak bersama badan menggelembungkan kecepatan kaki
          // lokal di akhir swing (titik awal terus menjauh relatif
          // badan), lalu kecepatan berbalik seketika saat tanam —
          // sentakan glitch di setiap langkah. Profil lokal mendarat
          // tepat di jangkauDepan, sama dengan titik tanam stance.
          // Hanya beda tinggi tanah awal->tujuan yang ditambahkan
          // agar kaki mengikuti lereng.
          const u = _gnJepit((tg.f - fraksiStance) / (1 - fraksiStance), 0, 1);
          const tujuanX = pos.x + majuX * skala * jangkauDepan + kananX * skala * tg.x;
          const tujuanZ = pos.z + majuZ * skala * jangkauDepan + kananZ * skala * tg.x;
          const tanahTujuan = _gnTanah(tujuanX, tujuanZ, pos.y || 0);
          const tanahDari = kk.ayunDari ? kk.ayunDari.y - heelRise * skala - yPergelangan * skala : (pos.y || 0);
          tg.y += ((tanahTujuan - tanahDari) / skala) * _gnHalus(u);
        }
      }
    }
    st.targetKaki = target;
    st.targetKakiTerakhir = target.map(tg => ({ x: tg.x, y: tg.y, z: tg.z }));
    st.tutupIdle = 0;
    // Pergelangan kaki + jari kaki: heel strike (ujung naik saat tanam),
    // foot flat, heel rise, toe-off (jari menekuk, pergelangan plantar).
    for (let i = 0; i < 2; i++) {
      const kakiA = i === 0 ? s.kakiKiri : s.kakiKanan;
      if (!kakiA || !kakiA.pergelanganKaki) continue;
      const f = (st.fase + i * 0.5) % 1;
      // Keyframe menyambung persis di batas stance/swing: rumus lama
      // melompat 0,10 rad di tanam dan 0,04 rad di tengah stance.
      let ankleRx = 0, toeRx = 0;
      if (f < fraksiStance) {
        const u = f / fraksiStance;
        ankleRx = _gnKunciSudut(u, [[0, -0.20], [0.22, 0], [0.55, 0.03], [0.78, 0.08], [1, 0.20]]);
        toeRx = _gnKunciSudut(u, [[0, 0], [0.70, 0], [1, -0.22]]);
      } else {
        const u = (f - fraksiStance) / (1 - fraksiStance);
        ankleRx = _gnKunciSudut(u, [[0, 0.20], [0.25, -0.02], [0.70, -0.06], [1, -0.20]]);
        toeRx = _gnKunciSudut(u, [[0, -0.22], [0.35, -0.05], [1, 0]]);
      }
      kakiA.pergelanganKaki.rotation.x = ankleRx * amp;
      if (kakiA.jariKaki) kakiA.jariKaki.rotation.x = toeRx * amp;
      if (!st.anklePose) st.anklePose = [null, null];
      st.anklePose[i] = { ankle: ankleRx * amp, toe: toeRx * amp };
    }

    // Pinggul: bob 2x siklus, sway lateral, counter-rotation, surface normal.
    const sinF = Math.sin(st.fase * Math.PI * 2);
    // Jalan: terendah double-support, tertinggi midstance. Lari: terendah
    // midstance (serapan), tertinggi fase melayang — bukan bob jalan.
    const bob = lari ? Math.cos((st.fase - 0.46) * Math.PI * 4)
      : -Math.cos(st.fase * Math.PI * 4);
    const jongkok = g === 'jalan_jongkok';
    // Tinggi pinggul mengikuti geometri kaki 0,84: dasar 0,975 jalan
    // dengan bob +-0,02 (rendah di double-support, tinggi midstance)
    // membuat jarak sendi pinggul->pergelangan stance <=0,84 di
    // seluruh fase. Dasar lama 0,985 + offset z besar membuat target
    // stance akhir di luar jangkauan dan sepatu melayang terangkat.
    const pingY = (jongkok ? 0.72 : (lari ? 0.98 : 0.99)) + bob * (lari ? 0.022 : 0.02) * amp
      - (berbeban ? 0.02 : 0);
    if (s.pinggul.position) {
      s.pinggul.position.x = sinF * (lari ? 0.024 : 0.036) * amp; // sway sedang ke kaki tumpu
      s.pinggul.position.y = pingY;
      // Seluruh translasi lean di pinggul, bukan dibagi ke badan
      // (hem dan pelvis satu rangka, tidak tembus belakang), tetapi
      // besarnya kecil: offset 0,10/0,20 lama memakan jangkauan kaki
      // belakang sampai target toe-off tidak terjangkau. Lean terbaca
      // dari rotasi rantai pinggul->badan->dada.
      s.pinggul.position.z = lari ? 0.08 : 0.04;
    }
    const miringTanahX = (st.normal.x * majuX + st.normal.z * majuZ);   // tanjakan
    const miringTanahZ = (st.normal.x * kananX + st.normal.z * kananZ); // kemiringan samping
    s.pinggul.rotation.x = -Math.atan(miringTanahX) * 0.45;
    s.pinggul.rotation.y = sinF * (lari ? 0.18 : 0.18) * amp // rotasi pinggul tengah, tidak menari
      + _gnJepit(Math.atan2(velSamping, Math.max(0.4, Math.abs(velMaju))), -0.45, 0.45) * 0.55; // motion warp strafe
    s.pinggul.rotation.z = sinF * 0.045 * amp + Math.atan(miringTanahZ) * 0.4;

    if (gaitPenuh) {
      // Counter rotation dada + additive lean + kinetic chain (lag dada).
      // Lean dasar selalu condong ke depan kecil saat bergerak maju;
      // pengereman hanya menguranginya, tidak membaliknya ke belakang.
      const leanDasar = lari ? 0.34 : 0.19; // jalan ~11, lari ~19,5 derajat
      const leanMaju = _gnJepit(leanDasar + velMaju * 0.006 + _gnJepit(akselMaju, -3, 3) * 0.004,
        velMaju < -0.4 ? -0.03 : (lari ? 0.30 : 0.16), lari ? 0.38 : 0.22);
      const leanSamping = _gnJepit(-st.lajuBelok * kec * 0.045 + velSamping * 0.05, -0.20, 0.20);
      const dadaRyTarget = -sinF * (lari ? 0.23 : 0.22) * amp; // counter-rotation tengah
      const dadaRy = _gnPegas(st.lag, 'badanRy', dadaRyTarget, 550, 39, dt); // pegas tengah halus, tidak menyentak
      // Lean SATU rantai struktural pinggul -> badan -> dada (35/45/20):
      // pelvis celana ikut miring, tidak ada kink pinggang yang terbaca
      // rebah, dan tidak ada lapisan yang menimpa rotasi yang sama.
      // IK kaki dikompensasi rotasi pinggul di tahap 2.
      s.pinggul.rotation.x += leanMaju * 0.30;
      st.pinggulRx = s.pinggul.rotation.x;
      s.badan.rotation.x = leanMaju * 0.45 - Math.atan(miringTanahX) * 0.3;
      // Geser rantai torso ke depan: tudung bola raksasa (r~0,47) membuat
      // garis punggung tetap vertikal walau lean rotasi 15 derajat, jadi
      // lean harus juga translasi badan (kaki IK tidak ikut bergeser).
      if (s.badan.position) s.badan.position.z = 0; // translasi lean seluruhnya di pinggul; hem tidak meninggalkan pelvis belakang
      s.badan.rotation.y = dadaRy * 0.55;
      s.badan.rotation.z = (-sinF * 0.025 * amp + leanSamping + Math.atan(miringTanahZ) * 0.25) * 0.6;
      if (s.dada && s.dada.rotation) {
        const dadaRx = _gnPegas(st.lag, 'dadaRx', leanMaju * 0.25, 180, 23, dt);
        s.dada.rotation.set(dadaRx, dadaRy * 0.45,
          (-sinF * 0.025 * amp + leanSamping + Math.atan(miringTanahZ) * 0.25) * 0.4);
      }
      // Selangka bergoyang berlawanan ayun lengan (shoulder girdle).
      for (const [lenganS, sisiS] of [[s.lenganKiri, 1], [s.lenganKanan, -1]]) {
        if (lenganS && lenganS.selangka && lenganS.selangka.rotation) {
          lenganS.selangka.rotation.set(
            Math.sin((st.fase + (sisiS > 0 ? 0.5 : 0)) * Math.PI * 2) * 0.05 * amp,
            0,
            sisiS * (0.03 + Math.cos(st.fase * Math.PI * 2) * 0.025 * amp));
        }
      }
      // Kepala distabilkan melawan rotasi dada (overlapping lag).
      // Stabilisasi penuh: badan+dada berputar total dadaRy, kepala
      // melawan seluruhnya + yaw natural kecil saja, jadi kepala tidak
      // ikut berputar bersama dada (dunia: hanya ±0,03 rad).
      const kepRy = _gnPegas(st.lag, 'kepalaRy', -dadaRy + sinF * 0.03, 400, 36, dt);
      const kepRx = _gnPegas(st.lag, 'kepalaRx', -leanMaju * 0.08 + bob * 0.015, 160, 21, dt); // kepala ikut condong, tidak melawan
      if (s.leher && s.leher.rotation) {
        s.leher.rotation.set(kepRx * 0.35, kepRy * 0.35, -leanSamping * 0.3);
        s.kepala.rotation.set(kepRx * 0.65, kepRy * 0.65, -leanSamping * 0.2);
      } else s.kepala.rotation.set(kepRx, kepRy, -leanSamping * 0.4);
      // Lengan BEBAS FK (bukan target IK batang kaku): bahu berayun
      // berlawanan kaki, siku menekuk follow-through di tahap 2.
      // Target tangan IK hanya untuk pegangan tugas.
      st.targetTanganAyun = null;
      st.ayunLenganBebas = { fase: st.fase, amp, lari };
      st.poseGait = {
        pingPos: s.pinggul.position ? { x: s.pinggul.position.x, y: s.pinggul.position.y, z: s.pinggul.position.z } : null,
        pingRot: { ...s.pinggul.rotation }, badanRot: { ...s.badan.rotation },
        dadaRot: s.dada ? { ...s.dada.rotation } : null,
        leherRot: s.leher ? { ...s.leher.rotation } : null,
        kepalaRot: { ...s.kepala.rotation }
      };
    } else {
      st.poseGait = null; st.ayunLenganBebas = null;
      // Gait kaki saja: lengan/torso pose tugas dipertahankan, lean beban saja.
      st.targetTanganAyun = null;
      if (berbeban) {
        s.badan.rotation.x += _gnJepit(0.05 + kec * 0.02 + akselMaju * 0.015, 0, 0.22);
        s.badan.rotation.z += _gnJepit(-st.lajuBelok * kec * 0.03, -0.12, 0.12);
      }
    }
  } else {
    st.gait = null; st.targetTanganAyun = null; st.ayunLenganBebas = null; st.poseGait = null; st.pinggulRx = 0;
    st.kaki[0].stance = st.kaki[1].stance = false;
    if (diamSaja) {
      // Idle DIAM: napas mikro di dada saja (pose diam), tanpa pindah
      // berat berputar dan tanpa target sinus global kepala yang
      // membuat kepala menyapu terus walau tanpa input.
      const tt = Number.isFinite(t) ? t : st.waktuGerak;
      if (s.pinggul.rotation) {
        s.pinggul.rotation.z += Math.atan(st.normal.x * kananX + st.normal.z * kananZ) * 0.35;
      }
      // Mikro menoleh JARANG: satu lirikan kecil tiap ~9 dtk yang
      // meluruh kembali ke tengah, bukan ayunan sinus permanen.
      const siklusLirik = (st.waktuGerak + st.fase * 9) % 9;
      const envLirik = siklusLirik < 1.6 ? Math.sin(siklusLirik / 1.6 * Math.PI) : 0;
      const arahLirik = Math.sin(Math.floor((st.waktuGerak + st.fase * 9) / 9) * 2.39 + st.fase * 9) >= 0 ? 1 : -1;
      const kepRy = _gnPegas(st.lag, 'kepalaRy', envLirik * arahLirik * 0.05, 60, 14, dt);
      if (s.kepala) s.kepala.rotation.y = _gnJepit(s.kepala.rotation.y + kepRy * 0.6, -0.07, 0.07);
      if (s.leher && s.leher.rotation) s.leher.rotation.y = _gnJepit(s.leher.rotation.y + kepRy * 0.4, -0.05, 0.05);
      if (g !== 'lambai') st.ayunLenganBebas = { diam: true, tt }; // lengan bebas rileks + napas, bukan IK
      // Langkah kecil penutup: sisa pose gait (kaki tak sejajar, pinggul
      // rendah) dirapatkan ke kaki sejajar rapat telapak rata selama
      // ~0,4 detik dengan busur angkat kecil, bukan membeku di pose jalan.
      const sejajar = [{ x: 0.13, y: 0.12, z: 0 }, { x: -0.13, y: 0.12, z: 0 }];
      if (st.targetKakiTerakhir) {
        st.tutupIdle = Math.min(1, (st.tutupIdle || 0) + dt / 0.4);
        const u = _gnHalus(st.tutupIdle);
        st.targetKaki = sejajar.map((sj, i) => {
          const dari = st.targetKakiTerakhir[i] || sj;
          return {
            x: dari.x + (sj.x - dari.x) * u,
            y: dari.y + (sj.y - dari.y) * u + Math.sin(u * Math.PI) * 0.05,
            z: dari.z + (sj.z - dari.z) * u
          };
        });
        if (st.tutupIdle >= 1) st.targetKakiTerakhir = null;
      } else {
        st.targetKaki = sejajar;
      }
      st.anklePose = [{ ankle: -0.01, toe: 0 }, { ankle: -0.01, toe: 0 }];
    } else if (!diUdara) {
      // Pose tugas khusus: mikro overlapping saja (napas + pindah berat),
      // pegangan tangan/kaki pose tidak disentuh.
      const tt = Number.isFinite(t) ? t : st.waktuGerak;
      if (s.pinggul.position && s.pinggul.position.y > 0.55) {
        s.pinggul.position.y += Math.sin(tt * 1.6 + st.fase * 6.28) * 0.004;
        s.pinggul.position.x += Math.sin(tt * 0.5 + st.fase * 6.28) * 0.006;
      }
      s.badan.rotation.x += Math.sin(tt * 1.6 + 0.5) * 0.008;
    }
  }

  // --- Anticipation: dip lawan sebelum bergerak/aksi ---
  if (st.antisipasi > 0 && !diUdara) {
    const env = Math.sin((1 - st.antisipasi) * Math.PI) * st.antisipasi;
    if (s.pinggul.position) s.pinggul.position.y -= env * 0.045;
    // anticipation hanya dip pinggul; badan tidak diputar ke belakang
    s.pinggul.rotation.y -= env * 0.05;
    if (st.poseGait) {
      st.poseGait.badanRot.x = s.badan.rotation.x;
      if (st.poseGait.pingPos && s.pinggul.position) st.poseGait.pingPos.y = s.pinggul.position.y;
    }
  }
  if (g === 'lompat' && st.waktuGerak < 0.16) {
    // Anticipation lepas landas: jongkok cepat lalu memanjang.
    const env = Math.sin(st.waktuGerak / 0.16 * Math.PI);
    if (s.pinggul.position) s.pinggul.position.y -= env * 0.06;
    s.badan.rotation.x += env * 0.10;
  }

  // --- Hangtime: di puncak, pose membuka ---
  st.hangtime = 0;
  if (diUdara && g === 'lompat') {
    const vy = st.velHalus.y / skala;
    st.hangtime = _gnJepit(1 - Math.abs(vy) / 1.6, 0, 1);
    const h = st.hangtime;
    if (h > 0) {
      if (s.pinggul.position) s.pinggul.position.y += h * 0.025;
      s.badan.rotation.x -= h * 0.06;
      s.lenganKiri.bahu.rotation.z += h * 0.22;
      s.lenganKanan.bahu.rotation.z -= h * 0.22;
      s.kakiKiri.lutut.rotation.x += h * 0.18;
      s.kakiKanan.lutut.rotation.x += h * 0.30;
      if (s.kepala) s.kepala.rotation.x -= h * 0.08;
    }
    // Additive lean udara mengikuti kecepatan horizontal.
    s.badan.rotation.x += _gnJepit(velMaju * 0.02, -0.08, 0.16);
    s.badan.rotation.z += _gnJepit(-velSamping * 0.03, -0.14, 0.14);
  }

  // --- Landing recovery (dip pegas; lutut menekuk lewat IK kaki diam) ---
  if (st.mendarat > 0) {
    const env = Math.sin((1 - st.mendarat) * Math.PI) * st.dampakMendarat;
    if (s.pinggul.position) s.pinggul.position.y -= env * 0.11;
    s.badan.rotation.x += env * 0.16;
    if (s.kepala) s.kepala.rotation.x -= env * 0.10;
    s.lenganKiri.bahu.rotation.x += env * 0.35;
    s.lenganKanan.bahu.rotation.x += env * 0.35;
    st.serapMendarat = env;
  } else st.serapMendarat = 0;
}

// ---------------------------------------------------------------------------
// Tahap 2 (setelah penghalusan): IK kaki/tangan, inertialization, ragdoll.
// ---------------------------------------------------------------------------
const _GN_KANAL = ['pinggulRot', 'badanRot', 'dadaRot', 'leherRot', 'kepalaRot',
  'lenganKiriSelangka', 'lenganKiriBahu', 'lenganKiriSiku',
  'lenganKananSelangka', 'lenganKananBahu', 'lenganKananSiku',
  'kakiKiriPaha', 'kakiKiriLutut', 'kakiKiriPergelangan', 'kakiKiriJari',
  'kakiKananPaha', 'kakiKananLutut', 'kakiKananPergelangan', 'kakiKananJari'];

function gerakNaturalSesudah(karakter, gerak) {
  const s = karakter && karakter.userData && karakter.userData.sendi;
  if (!s || !characterSiap(s)) return;
  const st = karakter.userData.gerakNatural;
  if (!st || !st.kategori) return;
  const dt = st.dt || 0.016;
  const kat = st.kategori;
  if (st.poseGait && kat.gaitPenuh) {
    const pg = st.poseGait;
    if (pg.pingPos && s.pinggul.position) {
      s.pinggul.position.x = pg.pingPos.x;
      s.pinggul.position.y = pg.pingPos.y;
      s.pinggul.position.z = pg.pingPos.z;
    }
    s.pinggul.rotation.set(pg.pingRot.x, pg.pingRot.y, pg.pingRot.z);
    s.badan.rotation.set(pg.badanRot.x, pg.badanRot.y, pg.badanRot.z);
    if (pg.dadaRot && s.dada) s.dada.rotation.set(pg.dadaRot.x, pg.dadaRot.y, pg.dadaRot.z);
    if (pg.leherRot && s.leher) s.leher.rotation.set(pg.leherRot.x, pg.leherRot.y, pg.leherRot.z);
    s.kepala.rotation.set(pg.kepalaRot.x, pg.kepalaRot.y, pg.kepalaRot.z);
  }
  const pingY = s.pinggul.position ? s.pinggul.position.y : 1;

  // Foot IK gait (tanam dunia / siklus) — setelah smoothing agar tidak meluncur.
  const _terapkanIKKaki = () => {
    if (!st.targetKaki) return;
    _gnIKKaki(s.kakiKiri, 1, s.pinggul, st.targetKaki[0]);
    _gnIKKaki(s.kakiKanan, -1, s.pinggul, st.targetKaki[1]);
  };
  if (st.targetKaki) {
    _terapkanIKKaki();
  } else if (st.serapMendarat > 0.02 && (kat.diamSaja || kat.gaitPenuh)) {
    // Kaki tetap di tanah saat pinggul menyerap: lutut menekuk alami.
    _gnIKKaki(s.kakiKiri, 1, s.pinggul, { x: 0.15, y: 0.125, z: 0.04 });
    _gnIKKaki(s.kakiKanan, -1, s.pinggul, { x: -0.15, y: 0.125, z: -0.03 });
  }

  // Lengan bebas FK: bahu berayun dari pegas (follow-through), siku
  // menekuk tertinggal di belakang bahu lalu menyusul — bukan batang
  // kaku menuju target IK. Pegangan tugas di bawah menimpanya.
  if (st.ayunLenganBebas) {
    const ab = st.ayunLenganBebas;
    for (const [lengan, sisi, kunciB, kunciS] of [
      [s.lenganKiri, 1, 'bahuKiri', 'sikuBebasKiri'],
      [s.lenganKanan, -1, 'bahuKanan', 'sikuBebasKanan']]) {
      if (!lengan || !lengan.bahu) continue;
      let bahuTarget, sikuTarget;
      if (ab.diam) {
        bahuTarget = -0.06; // diam rileks tetap, napas hanya di dada
        sikuTarget = sisi > 0 ? -0.34 : -0.24; // asimetris rileks
      } else {
        // Maju = negatif rotation.x. Lengan kiri maju saat kaki kanan
        // menanam (fase 0,5), kanan sebaliknya: berlawanan kaki.
        const maju = (sisi > 0 ? -1 : 1) * Math.cos(ab.fase * Math.PI * 2);
        const amplitudo = (ab.lari ? 0.76 : 0.58) * ab.amp * (sisi > 0 ? 1.04 : 0.96);
        bahuTarget = -0.05 - maju * amplitudo;
        // Siku menekuk lebih saat lengan maju & bergerak cepat ke depan.
        const lajuMaju = Math.max(0, (sisi > 0 ? 1 : -1) * Math.sin(ab.fase * Math.PI * 2));
        // Siku lari tidak terlalu menekuk: siku 0,95 membuat lengan
        // belakang pun tangannya tetap di depan badan (menumpuk depan).
        sikuTarget = -((ab.lari ? 0.68 : 0.34) + Math.max(0, maju) * (ab.lari ? 0.24 : 0.30)
          + lajuMaju * 0.06) * ab.amp;
      }
      // Pegas bahu cukup kaku mengikuti gait, siku lebih lunak = lag.
      lengan.bahu.rotation.x = _gnPegas(st.lag, kunciB, bahuTarget, ab.diam ? 90 : 550, ab.diam ? 17 : 39, dt);
      if (ab.diam) lengan.bahu.rotation.x = _gnJepit(lengan.bahu.rotation.x, -0.22, 0.12);
      lengan.bahu.rotation.y = sisi * 0.05;
      lengan.bahu.rotation.z = sisi * (0.09 + (ab.diam ? 0.01 : 0.03 * ab.amp));
      lengan.siku.rotation.x = _gnPegas(st.lag, kunciS, sikuTarget, ab.diam ? 70 : 200, ab.diam ? 15 : 22, dt);
      if (ab.diam) lengan.siku.rotation.x = _gnJepit(lengan.siku.rotation.x, -0.55, -0.08);
      lengan.siku.rotation.z = -sisi * 0.05;
      if (lengan.telapak && lengan.telapak.rotation) {
        // Telapak tertinggal paling akhir (kinetic chain ujung).
        lengan.telapak.rotation.x = _gnJepit((st.lag[kunciS] - sikuTarget) * 0.7, -0.4, 0.4);
      }
    }
  }

  // Hand IK: HANYA target pegangan tugas (motion warping).
  const pegangan = karakter.userData.targetTangan;
  const tangan = [
    { lengan: s.lenganKiri, sisi: 1, ayun: st.targetTanganAyun && st.targetTanganAyun[0],
      pegang: pegangan && pegangan.kiri },
    { lengan: s.lenganKanan, sisi: -1, ayun: st.targetTanganAyun && st.targetTanganAyun[1],
      pegang: pegangan && pegangan.kanan }
  ];
  const _terapkanIKTangan = (hanyaTerkunci) => {
  for (const tg of tangan) {
    if (hanyaTerkunci && !(tg.pegang && Number.isFinite(tg.pegang.x)
        && _gnJepit(tg.pegang.bobot !== undefined ? tg.pegang.bobot : 1, 0, 1) > 0.02)) continue;
    const target = tg.pegang && Number.isFinite(tg.pegang.x) ? tg.pegang : null; // ayun bebas FK, bukan IK
    if (!target) continue;
    const sebelum = { bx: tg.lengan.bahu.rotation.x, by: tg.lengan.bahu.rotation.y,
      bz: tg.lengan.bahu.rotation.z, sx: tg.lengan.siku.rotation.x, sz: tg.lengan.siku.rotation.z };
    _gnIKLengan(tg.lengan, tg.sisi, pingY, target);
    const bobot = tg.pegang ? _gnJepit(tg.pegang.bobot !== undefined ? tg.pegang.bobot : 1, 0, 1) : 1;
    if (bobot < 1) {
      tg.lengan.bahu.rotation.x = sebelum.bx + (tg.lengan.bahu.rotation.x - sebelum.bx) * bobot;
      tg.lengan.bahu.rotation.y = sebelum.by + (tg.lengan.bahu.rotation.y - sebelum.by) * bobot;
      tg.lengan.bahu.rotation.z = sebelum.bz + (tg.lengan.bahu.rotation.z - sebelum.bz) * bobot;
      tg.lengan.siku.rotation.x = sebelum.sx + (tg.lengan.siku.rotation.x - sebelum.sx) * bobot;
      tg.lengan.siku.rotation.z = sebelum.sz + (tg.lengan.siku.rotation.z - sebelum.sz) * bobot;
    }
    // Kinetic chain siku->telapak: lag pegas kecil pada siku, dimatikan
    // sebanding bobot pegangan agar genggaman tidak bergeser dari titiknya.
    const kunci = tg.sisi > 0 ? 'sikuKiri' : 'sikuKanan';
    const lag = _gnPegas(st.lag, kunci, tg.lengan.siku.rotation.x, 120, 16, dt);
    const bebas = tg.pegang ? 1 - bobot : 1;
    tg.lengan.siku.rotation.x += (lag - tg.lengan.siku.rotation.x) * 0.35 * bebas;
    if (tg.lengan.telapak && tg.lengan.telapak.rotation) {
      tg.lengan.telapak.rotation.x = (lag - tg.lengan.siku.rotation.x) * 0.8 * bebas;
    }
  }
  };
  _terapkanIKTangan(false);

  // Inertialization: offset pose akhir lama meluruh pegas ke pose baru.
  if (typeof tangkapPoseSendi === 'function' && typeof terapkanPoseSendi === 'function') {
    const kini = tangkapPoseSendi(s);
    if (st.gantiGerak && st.poseAkhir) {
      st.inersia = { offset: {}, vel: {} };
      for (const k of _GN_KANAL) {
        st.inersia.offset[k] = {
          x: _gnSelisihSudut(st.poseAkhir[k].x, kini[k].x),
          y: _gnSelisihSudut(st.poseAkhir[k].y, kini[k].y),
          z: _gnSelisihSudut(st.poseAkhir[k].z, kini[k].z)
        };
        st.inersia.vel[k] = { x: 0, y: 0, z: 0 };
      }
      st.inersia.pingY = st.poseAkhir.pinggulPos.y - kini.pinggulPos.y;
      st.inersia.pingYV = 0;
      // Kaki stance terkunci & tangan menggenggam tidak boleh digeser
      // inertialization: offset kanal itu dinolkan sejak awal.
      const _nolkan = k => { st.inersia.offset[k] = { x: 0, y: 0, z: 0 }; };
      if (st.targetKaki) {
        if (st.kaki[0].stance) { _nolkan('kakiKiriPaha'); _nolkan('kakiKiriLutut'); }
        if (st.kaki[1].stance) { _nolkan('kakiKananPaha'); _nolkan('kakiKananLutut'); }
      }
      const _pg = karakter.userData.targetTangan;
      if (_pg && _pg.kiri) { _nolkan('lenganKiriBahu'); _nolkan('lenganKiriSiku'); }
      if (_pg && _pg.kanan) { _nolkan('lenganKananBahu'); _nolkan('lenganKananSiku'); }
      if (st.targetKaki && (st.kaki[0].stance || st.kaki[1].stance)) st.inersia.pingY = 0;
    }
    st.gantiGerak = false;
    if (st.inersia) {
      let sisa = 0;
      const terapan = tangkapPoseSendi(s);
      for (const k of _GN_KANAL) {
        for (const sumbu of ['x', 'y', 'z']) {
          const o = st.inersia.offset[k][sumbu];
          const a = -o * 110 - st.inersia.vel[k][sumbu] * 17; // pegas teredam kritis-ish
          st.inersia.vel[k][sumbu] += a * dt;
          st.inersia.offset[k][sumbu] += st.inersia.vel[k][sumbu] * dt;
          terapan[k][sumbu] += st.inersia.offset[k][sumbu];
          sisa = Math.max(sisa, Math.abs(st.inersia.offset[k][sumbu]));
        }
      }
      const aY = -st.inersia.pingY * 110 - st.inersia.pingYV * 17;
      st.inersia.pingYV += aY * dt;
      st.inersia.pingY += st.inersia.pingYV * dt;
      terapan.pinggulPos.y += st.inersia.pingY;
      terapkanPoseSendi(s, terapan);
      if (sisa < 0.002 && Math.abs(st.inersia.pingY) < 0.002) st.inersia = null;
    }
  }

  // Active ragdoll: pegas PD sendi melawan inersia akar + gravitasi bias.
  if (st.ragdollBobot > 0.01) {
    const w = st.ragdollBobot;
    const akselLokalX = (st.aksel.x * Math.cos(st.yaw) - st.aksel.z * Math.sin(st.yaw)) / (st.skala || 1);
    const akselLokalZ = (st.aksel.x * Math.sin(st.yaw) + st.aksel.z * Math.cos(st.yaw)) / (st.skala || 1);
    const sendiRag = [
      ['badan', s.badan, 0.5], ['kepala', s.kepala, 0.8],
      ['lenganKiriBahu', s.lenganKiri.bahu, 1.0], ['lenganKananBahu', s.lenganKanan.bahu, 1.0],
      ['lenganKiriSiku', s.lenganKiri.siku, 1.2], ['lenganKananSiku', s.lenganKanan.siku, 1.2],
      ['kakiKiriPaha', s.kakiKiri.paha, 0.7], ['kakiKananPaha', s.kakiKanan.paha, 0.7],
      ['kakiKiriLutut', s.kakiKiri.lutut, 0.9], ['kakiKananLutut', s.kakiKanan.lutut, 0.9]
    ];
    const tt = st.waktuGerak;
    for (const [nama, sendi, lentur] of sendiRag) {
      if (!sendi || !sendi.rotation) continue;
      if (!st.ragdoll[nama]) st.ragdoll[nama] = { x: 0, z: 0, vx: 0, vz: 0 };
      const r = st.ragdoll[nama];
      const kPegas = 26 / lentur, redam = 5.5;
      const gayaX = (-akselLokalZ * 0.18 + Math.sin(tt * 7 + nama.length) * 1.1) * lentur;
      const gayaZ = (akselLokalX * 0.18 + Math.cos(tt * 6.3 + nama.length * 2) * 0.95) * lentur;
      r.vx += (-r.x * kPegas - r.vx * redam + gayaX) * dt;
      r.vz += (-r.z * kPegas - r.vz * redam + gayaZ) * dt;
      r.x = _gnJepit(r.x + r.vx * dt, -0.65, 0.65);
      r.z = _gnJepit(r.z + r.vz * dt, -0.65, 0.65);
      sendi.rotation.x += r.x * w;
      sendi.rotation.z += r.z * w;
    }
  }

  // Kunci ulang kaki stance & tangan pegangan: inertialization/ragdoll
  // di atas tidak boleh menggeser titik tanam/genggaman.
  if (st.targetKaki) {
    const py = s.pinggul.position ? s.pinggul.position.y : pingY;
    if (st.kaki[0].stance) _gnIKKaki(s.kakiKiri, 1, s.pinggul, st.targetKaki[0]);
    if (st.kaki[1].stance) _gnIKKaki(s.kakiKanan, -1, s.pinggul, st.targetKaki[1]);
  }
  _terapkanIKTangan(true);
  // Heel-toe roll tidak dikaburkan smoothing pose.
  if (st.targetKaki && st.anklePose) {
    const pasangan = [[s.kakiKiri, st.anklePose[0]], [s.kakiKanan, st.anklePose[1]]];
    for (const [kakiA, ap] of pasangan) {
      if (!kakiA || !ap) continue;
      _gnAturPergelangan(s, kakiA, ap.ankle); // pitch sol di ruang karakter, betis dikompensasi penuh
      if (kakiA.jariKaki) kakiA.jariKaki.rotation.x = ap.toe;
    }
  }

  _gnJagaNaN(karakter, s, st);
  if (typeof tangkapPoseSendi === 'function') st.poseAkhir = tangkapPoseSendi(s);

  // Kepala mengikuti kursor/matahari: menoleh ke azimuth pandangan dan
  // menengadah sebanding pitch kamera, dibagi dada/leher/kepala agar
  // tidak patah di satu sendi. Hanya pose diam/gait; pose tugas,
  // kendaraan, dan udara tidak diganggu. Diterapkan setelah poseAkhir
  // ditangkap agar inertialization tidak menggandakannya.
  const pk = karakter.userData.pandanganKursor;
  if (!st.lihatKursor) st.lihatKursor = { x: 0, y: 0 };
  const aktifLihat = pk && pk.bobot > 0.01 && (kat.diamSaja || kat.gaitPenuh);
  const yawRel = aktifLihat
    ? _gnJepit(_gnSelisihSudut(pk.yaw, karakter.rotation ? (karakter.rotation.y || 0) : 0), -0.9, 0.9)
    : 0;
  const pitchTujuan = aktifLihat ? _gnJepit(pk.pitch, -0.15, 0.95) : 0;
  const bobotLihat = aktifLihat ? pk.bobot : 0;
  const fLihat = 1 - Math.exp(-8 * dt); // halus, bebas FPS, tidak menyentak
  st.lihatKursor.y += (yawRel * bobotLihat - st.lihatKursor.y) * fLihat;
  st.lihatKursor.x += (-pitchTujuan * bobotLihat - st.lihatKursor.x) * fLihat;
  if (Math.abs(st.lihatKursor.x) > 0.001 || Math.abs(st.lihatKursor.y) > 0.001) {
    if (s.dada && s.dada.rotation) {
      s.dada.rotation.x += st.lihatKursor.x * 0.15;
      s.dada.rotation.y += st.lihatKursor.y * 0.15;
    }
    if (s.leher && s.leher.rotation) {
      s.leher.rotation.x += st.lihatKursor.x * 0.35;
      s.leher.rotation.y += st.lihatKursor.y * 0.35;
      s.kepala.rotation.x += st.lihatKursor.x * 0.50;
      s.kepala.rotation.y += st.lihatKursor.y * 0.50;
    } else {
      s.kepala.rotation.x += st.lihatKursor.x * 0.85;
      s.kepala.rotation.y += st.lihatKursor.y * 0.85;
    }
  }
}

function characterSiap(s) {
  return !!(s.pinggul && s.badan && s.kepala && s.lenganKiri && s.lenganKanan && s.kakiKiri && s.kakiKanan);
}
