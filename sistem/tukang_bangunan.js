// ============================================================================
// SISTEM KANTOR TUKANG BANGUNAN, MOBIL MOLEN, & RENOVASI (sistem/tukang_bangunan.js)
// - Armada permanen standby di `Kantor tukang bangunan` (148, 110):
//   * 1 unit `mobilMolen` (Truk Ready-Mix pengecoran, bisa dikendarai pemain
//     maupun kru Tukang Bangunan dengan animasi buka/tutup pintu kabin realistis!)
//   * 3 kru Tukang Bangunan lapangan + 1 Mandor Kantor.
// - Di luar kebakaran kru HANYA siaga/briefing/perawatan molen di kantor;
//   TIDAK ada proyek membangun di lahan kosong.
// - Siklus lengkap saat bangunan hangus selesai dipadamkan:
//   0. `muat_material`  : kru angkut karung semen/bata dari tumpukan gudang ke sisi Mobil Molen
//   1. `naik_molen`     : kru jalan ke pintu kabin -> buka pintu -> `masuk_mobil` -> duduk di kabin
//   2. `menuju_lokasi`  : mengemudi `mobilMolen` lewat jalan raya (`cariRuteJalan`, drum berputar!)
//   3. `turun_molen`    : buka pintu kabin -> `keluar_mobil` -> turun di lokasi
//   4. `bongkar_material`: kru angkut karung/bata dari molen ke titik material dekat perancah
//   5. `pasang_perancah`: perancah naik bertahap (2 tingkat) sambil kru memalu di kakinya
//   6. `renovasi` (24d) : bersihkan_puing (7d) -> perbaiki_struktur + pengecoran molen (10d) -> cat_ulang (7d)
//      Kerja dinding atas dari platform perancah; posisi kaki terkunci selama animasi
//      kerja, pindah titik hanya dengan langkah `jalan` yang terlihat.
//   7. `bongkar_perancah`: perancah turun bertahap -> naik `mobilMolen` -> pulang -> standby!
// - Mandor kantor punya loop sendiri: cek blueprint -> briefing kru di pelataran ->
//   inspeksi drum molen -> cek material gudang -> kembali ke blueprint.
// ============================================================================

const ATURAN_RENOVASI = {
  durasiTotal: 24.0,
  tahap: {
    bersihkan_puing: 7.0,
    perbaiki_struktur: 10.0,
    cat_ulang: 7.0
  },
  jumlahTukang: 3,
  kecepatanJalan: 3.8,
  kecepatanMolen: 23.0,
  kecepatanMolenPulang: 19.5
};

const DAFTAR_RENOVASI_AKTIF = [];
const _setAktorTukangBangunan = new Set();
let _totalRenovasiSelesai = 0;

const _markasKonst = {
  terdaftar: false,
  THREE: null,
  grupDunia: null,
  trukMolen: null,
  kru: [],
  posParkir: { x: 144.2, y: 0.14, z: 116.2, rot: 0 },
  posStandby: [
    { x: 141.8, z: 117.4, rot: 0.25 },
    { x: 146.8, z: 117.0, rot: -0.20 },
    { x: 148.8, z: 116.8, rot: -0.25 }
  ],
  statusPulang: 'siaga', // 'siaga' | 'naik_molen' | 'mengemudi_pulang' | 'turun_molen'
  transisiPulang: null,
  jalurPulang: [],
  stateJalurPulang: { idx: 0 },
  // Mandor kantor: TIDAK dikirim kantor_tukang_bangunan.js ke
  // daftarkanMarkasKonstruksi (hanya kru lapangan). Diambil dari
  // konfig.mandor bila suatu saat dikirim, atau dicari malas (lazy) di
  // grupDunia berdasarkan nama 'Mandor Kantor Konstruksi'.
  mandor: null,
  cariMandorTimer: 0
};

function _sudutRenov(dari, ke) {
  let d = ke - dari;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Titik lokal kendaraan (mis. drum/chute/roda molen: +Z = depan kabin,
// -Z = buritan talang cor) -> koordinat dunia mengikuti posisi & rotasi
// truk SEBENARNYA, bukan titik parkir statis. Kru perawatan selalu
// menghadap bagian molen yang diperiksa walau truk bergeser/berputar.
function _titikLokalKeDunia(obj, lx, ly, lz) {
  if (!obj || !obj.position) return { x: lx, y: ly, z: lz };
  const ry = (obj.rotation && obj.rotation.y) || 0;
  const c = Math.cos(ry), s = Math.sin(ry);
  return {
    x: obj.position.x + lx * c + lz * s,
    y: (obj.position.y || 0) + ly,
    z: obj.position.z - lx * s + lz * c
  };
}

function _jarakXZ(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

function _pasangAlatTukang(aktor, THREE, jenisProp) {
  if (!aktor || !aktor.userData || !THREE || typeof buatProperti !== 'function') return;
  if (aktor.userData._alatRenovNama === jenisProp) return;
  const s = aktor.userData.sendi;
  const sikuKanan = s && s.lenganKanan && s.lenganKanan.siku;
  if (!sikuKanan) return;

  if (aktor.userData._alatRenovObj && aktor.userData._alatRenovObj.parent && typeof aktor.userData._alatRenovObj.parent.remove === 'function') {
    aktor.userData._alatRenovObj.parent.remove(aktor.userData._alatRenovObj);
  }
  aktor.userData._alatRenovObj = null;
  aktor.userData.alatTangan = null;
  aktor.userData._alatRenovNama = jenisProp;

  if (!jenisProp) { if (typeof lepasTargetTangan === 'function') lepasTargetTangan(aktor, 'tukang_bangunan'); return; }
  if (typeof DAFTAR_PROPERTI === 'undefined' || !DAFTAR_PROPERTI[jenisProp]) return;
  const obj = buatProperti(jenisProp, THREE, sikuKanan, {
    x: 0,
    y: -0.34,
    z: 0.08,
    skala: jenisProp === 'kuasCatRoll' ? 1.05 : 1.0,
    tanpaLOD: true
  });
  if (obj && obj.rotation) {
    obj.rotation.set(jenisProp === 'kuasCatRoll' ? 0.25 : Math.PI * 0.45, 0, 0);
  }
  aktor.userData._alatRenovObj = obj;
  aktor.userData.alatTangan = obj;
}


// Hand IK pegangan alat tukang: tangan kanan terkunci ke gagang alat yang
// terpasang di siku kanan, mengikuti lintasan kerja animasinya; tangan
// kiri jadi pegangan kedua sekop / penopang beban angkut. Dilepas saat
// alat dilepas (_pasangAlatTukang null) atau berjalan tanpa alat.
function _aturPeganganAlatTukang(aktor, anim, waktu) {
  if (!aktor || typeof aturTargetTangan !== 'function') return;
  const w = Number.isFinite(waktu) ? waktu : 0;
  const ayun = Math.sin(w * 2.4), ayun2 = Math.sin(w * 2.4 + 0.9);
  if (anim === 'aduk_semen') { // sekop: dua tangan di gagang, gerak mengaduk
    aturTargetTangan(aktor,
      { x: 0.18 + ayun2 * 0.10, y: 0.86 + Math.abs(ayun) * 0.10, z: 0.52 + ayun * 0.14, bobot: 0.9 },
      { x: -0.16 + ayun * 0.12, y: 1.02 + Math.abs(ayun2) * 0.08, z: 0.40 + ayun2 * 0.12, bobot: 1 },
      'tukang_bangunan');
  } else if (anim === 'pasang_bata' || anim === 'renovasi_bangunan') { // palu memukul
    const pukul = Math.pow(Math.max(0, Math.sin(w * 3.1)), 1.6);
    aturTargetTangan(aktor,
      { x: 0.30, y: 0.98, z: 0.46, bobot: 0.75 },
      { x: -0.30, y: 1.18 + pukul * 0.42, z: 0.34 + pukul * 0.22, bobot: 1 },
      'tukang_bangunan');
  } else if (anim === 'mengecat_dinding') { // kuas roll naik-turun dinding
    const sapu = Math.sin(w * 1.9);
    aturTargetTangan(aktor, null,
      { x: -0.26, y: 1.28 + sapu * 0.34, z: 0.55, bobot: 1 }, 'tukang_bangunan');
  } else if (anim === 'kerja_kantor' || anim === 'siaga_tukang') { // clipboard mandor di tangan kanan, kiri menunjuk/menopang
    const tunjuk = Math.max(0, Math.sin(w * 0.7)) ** 2;
    aturTargetTangan(aktor,
      { x: 0.34, y: 1.02 + tunjuk * 0.34, z: 0.42 + tunjuk * 0.20, bobot: 0.8 },
      { x: -0.24, y: 1.06, z: 0.40, bobot: 1 },
      'tukang_bangunan');
  } else if (anim === 'angkut_material') { // dua tangan menopang tumpukan bata
    aturTargetTangan(aktor,
      { x: 0.30, y: 0.88, z: 0.44, bobot: 0.95 },
      { x: -0.30, y: 0.88, z: 0.44, bobot: 0.95 }, 'tukang_bangunan');
  } else if (typeof lepasTargetTangan === 'function') {
    lepasTargetTangan(aktor, 'tukang_bangunan');
  }
}

// Perancah + kerucut dibuat SEKALI dengan skala ~0 lalu dinaikkan
// bertahap (tingkat 1 -> jeda -> tingkat 2) saat fase pasang_perancah dan
// diturunkan bertahap saat bongkar_perancah: tidak ada pop-in/pop-out.
function _pasangPerancahProyek(proyek) {
  if (!proyek || proyek.perancahTerpasang || !proyek.THREE || !proyek.grup) return;
  proyek.perancahTerpasang = true;
  proyek.perancahObjek = [];
  proyek.perancahProgres = 0;
  proyek.perancahTarget = 1;
  proyek.perancahJeda = 0;
  if (typeof buatProperti !== 'function' || typeof DAFTAR_PROPERTI === 'undefined') return;
  const { THREE: T, grup, cx, cy, cz, radius } = proyek;
  if (DAFTAR_PROPERTI.perancahBangunan) {
    for (const sx of [-radius * 0.55, radius * 0.55]) {
      const p = buatProperti('perancahBangunan', T, grup, {
        x: cx + sx, y: cy, z: cz + radius * 0.62, putarY: 0, tanpaLOD: true
      });
      if (p) {
        p.userData.abaikanHangus = true;
        p.userData._jenisPerancah = 'perancah';
        p.scale.set(1, 0.02, 1);
        p.visible = false;
        proyek.perancahObjek.push(p);
      }
    }
  }
  if (DAFTAR_PROPERTI.kerucutParkir) {
    for (const ox of [-radius * 0.72, 0, radius * 0.72]) {
      const kr = buatProperti('kerucutParkir', T, grup, {
        x: cx + ox, y: cy, z: cz + radius * 0.92, tanpaLOD: true
      });
      if (kr) {
        kr.userData.abaikanHangus = true;
        kr.userData._jenisPerancah = 'kerucut';
        kr.scale.setScalar(0.02);
        kr.visible = false;
        proyek.perancahObjek.push(kr);
      }
    }
  }
}

// Gerakkan progres perancah menuju target; berhenti sejenak di 0.5
// (tingkat pertama selesai, kru mengencangkan) agar terbaca bertahap.
// Kembalikan true bila progres sudah mencapai target.
function _perbaruiPerancahProyek(proyek, step) {
  if (!proyek || !proyek.perancahTerpasang) return true;
  const target = proyek.perancahTarget ?? 1;
  let progres = proyek.perancahProgres ?? 0;
  if (proyek.perancahJeda > 0) {
    proyek.perancahJeda -= step;
  } else if (Math.abs(progres - target) > 0.001) {
    const arah = target > progres ? 1 : -1;
    const sebelum = progres;
    progres += arah * step / 3.4; // ~3.4 dtk penuh + jeda tingkat
    if ((sebelum < 0.5 && progres >= 0.5) || (sebelum > 0.5 && progres <= 0.5)) {
      progres = 0.5;
      proyek.perancahJeda = 0.9;
    }
    progres = Math.max(0, Math.min(1, progres));
    if (arah > 0) progres = Math.min(progres, target); else progres = Math.max(progres, target);
  }
  proyek.perancahProgres = progres;
  for (const obj of proyek.perancahObjek || []) {
    if (!obj) continue;
    obj.visible = progres > 0.02;
    if (obj.userData && obj.userData._jenisPerancah === 'kerucut') {
      obj.scale.setScalar(Math.max(0.02, progres));
    } else if (obj.scale) {
      // Origin perancah di tanah: scaleY menumbuhkan tiang+platform ke atas.
      const s = Math.max(0.02, progres);
      obj.scale.set(1, s, 1);
    }
  }
  // Tumpukan material di lokasi ikut menyusut saat perancah dibongkar
  // (material habis terpakai), bukan hilang mendadak bersama grup proyek.
  if (proyek.tumpukanLokasi && target === 0) {
    proyek.tumpukanLokasi.scale.set(1, Math.max(0.02, progres), 1);
    proyek.tumpukanLokasi.visible = progres > 0.02;
  }
  return Math.abs(progres - target) <= 0.001;
}

// Satu item material terlihat (karung semen / tumpukan bata) untuk
// tumpukan di truk & di lokasi renovasi.
function _buatItemMaterial(T, jenis) {
  const grup = new T.Group();
  if (jenis === 'bata') {
    const bahan = new T.MeshLambertMaterial({ color: 0x9a3412 });
    for (let baris = 0; baris < 3; baris++) {
      for (let kolom = 0; kolom < 2; kolom++) {
        const bata = new T.Mesh(new T.BoxGeometry(0.38, 0.15, 0.24), bahan);
        bata.position.set((kolom - 0.5) * 0.40, 0.08 + baris * 0.16, (baris % 2) * 0.05);
        grup.add(bata);
      }
    }
  } else {
    const karung = new T.Mesh(
      new T.SphereGeometry(0.34, 10, 8),
      new T.MeshLambertMaterial({ color: 0xe7e5e4 })
    );
    karung.scale.set(1.15, 0.55, 0.8);
    karung.position.y = 0.18;
    grup.add(karung);
    const label = new T.Mesh(
      new T.BoxGeometry(0.42, 0.05, 0.30),
      new T.MeshLambertMaterial({ color: 0xd97706 })
    );
    label.position.y = 0.34;
    grup.add(label);
  }
  grup.userData.abaikanHangus = true;
  return grup;
}

// Tumpukan material yang menempel di sisi rangka molen selama perjalanan:
// bertambah tiap kru selesai memuat, berkurang tiap kru membongkar.
function _tambahMaterialTruk(proyek, jenis) {
  const truk = proyek && proyek.trukMolen;
  if (!truk || !proyek.THREE) return;
  if (!proyek.tumpukanTruk) {
    proyek.tumpukanTruk = new proyek.THREE.Group();
    proyek.tumpukanTruk.position.set(-1.22, 0.92, -1.75);
    proyek.tumpukanTruk.userData.abaikanHangus = true;
    truk.add(proyek.tumpukanTruk);
  }
  const item = _buatItemMaterial(proyek.THREE, jenis);
  const n = proyek.tumpukanTruk.children.length;
  item.position.set(0, n * 0.34, (n % 2) * 0.1 - 0.05);
  item.rotation.y = (n % 2) * 0.25;
  proyek.tumpukanTruk.add(item);
}

function _ambilMaterialTruk(proyek) {
  const tumpukan = proyek && proyek.tumpukanTruk;
  if (!tumpukan || !tumpukan.children.length) return;
  const item = tumpukan.children[tumpukan.children.length - 1];
  tumpukan.remove(item);
}

function _tambahMaterialLokasi(proyek, jenis) {
  if (!proyek || !proyek.THREE || !proyek.grup) return;
  if (!proyek.tumpukanLokasi) {
    proyek.tumpukanLokasi = new proyek.THREE.Group();
    proyek.tumpukanLokasi.position.set(
      proyek.cx + proyek.radius * 0.92,
      proyek.cy,
      proyek.cz + proyek.radius * 0.95
    );
    proyek.tumpukanLokasi.userData.abaikanHangus = true;
    proyek.grup.add(proyek.tumpukanLokasi);
  }
  const item = _buatItemMaterial(proyek.THREE, jenis);
  const n = proyek.tumpukanLokasi.children.length;
  item.position.set((n % 2) * 0.55 - 0.28, Math.floor(n / 2) * 0.36, 0);
  item.rotation.y = n * 0.3;
  proyek.tumpukanLokasi.add(item);
}

// Aliran beton terlihat dari ujung talang cor ke titik cor + genangan
// yang membesar, hanya selama tahap perbaiki_struktur (pengecoran).
function _perbaruiAliranBeton(proyek, step, waktu, aktif) {
  const truk = proyek && proyek.trukMolen;
  const talang = truk && truk.userData && truk.userData.molen
    ? truk.userData.molen.talangCor
    : null;
  if (!aktif || !truk || !proyek.THREE || !proyek.grup) {
    if (proyek && proyek.aliranBeton) proyek.aliranBeton.visible = false;
    if (proyek && proyek.genanganBeton) proyek.genanganBeton.visible = false;
    if (talang && talang.rotation) {
      // Talang kembali ke posisi simpan perlahan, tidak menyentak.
      talang.rotation.y += (0 - talang.rotation.y) * Math.min(1, step * 3);
      talang.rotation.x += (0 - talang.rotation.x) * Math.min(1, step * 3);
    }
    return;
  }
  const T = proyek.THREE;
  // Talang berayun mengarahkan aliran menyapu titik cor di sisi bangunan.
  const ayun = Math.sin(waktu * 0.55) * 0.38;
  if (talang && talang.rotation) {
    talang.rotation.y += (ayun - talang.rotation.y) * Math.min(1, step * 4);
    talang.rotation.x = Math.sin(waktu * 0.8) * 0.05;
  }
  // Ujung talang: poros (0,1.92,-3.18), ujung ~1.07m ke buritan & 0.47m
  // turun dari poros, ikut berputar bersama ayunan talang.
  const ryTalang = talang && talang.rotation ? talang.rotation.y : ayun;
  const ujungLokal = {
    x: -Math.sin(ryTalang) * 1.07,
    y: 1.45,
    z: -3.18 - Math.cos(ryTalang) * 1.07
  };
  const ujung = _titikLokalKeDunia(truk, ujungLokal.x, ujungLokal.y, ujungLokal.z);
  const titikCor = {
    x: proyek.cx + Math.sin(waktu * 0.55) * proyek.radius * 0.22,
    y: proyek.cy + 0.18,
    z: proyek.cz + proyek.radius * 0.52
  };
  if (!proyek.aliranBeton) {
    const bahan = new T.MeshLambertMaterial({ color: 0x8d9299 });
    proyek.aliranBeton = new T.Mesh(new T.CylinderGeometry(0.065, 0.12, 1, 10), bahan);
    proyek.aliranBeton.userData.abaikanHangus = true;
    proyek.grup.add(proyek.aliranBeton);
    proyek.genanganBeton = new T.Mesh(
      new T.CylinderGeometry(1, 1.15, 0.10, 18),
      new T.MeshLambertMaterial({ color: 0x9a958c })
    );
    proyek.genanganBeton.userData.abaikanHangus = true;
    proyek.grup.add(proyek.genanganBeton);
    proyek.genanganSkala = 0.35;
  }
  const aliran = proyek.aliranBeton;
  aliran.visible = true;
  const dx = titikCor.x - ujung.x;
  const dy = titikCor.y - ujung.y;
  const dz = titikCor.z - ujung.z;
  const panjang = Math.max(0.1, Math.hypot(dx, dy, dz));
  aliran.position.set(
    (ujung.x + titikCor.x) / 2,
    (ujung.y + titikCor.y) / 2,
    (ujung.z + titikCor.z) / 2
  );
  aliran.scale.set(1 + Math.sin(waktu * 9) * 0.12, panjang, 1 + Math.cos(waktu * 9) * 0.12);
  if (aliran.quaternion && typeof aliran.quaternion.setFromUnitVectors === 'function' && T.Vector3) {
    aliran.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(dx / panjang, dy / panjang, dz / panjang)
    );
  }
  proyek.genanganSkala = Math.min(1.7, (proyek.genanganSkala || 0.35) + step * 0.10);
  const genangan = proyek.genanganBeton;
  genangan.visible = true;
  genangan.position.set(titikCor.x, proyek.cy + 0.06, titikCor.z);
  genangan.scale.set(proyek.genanganSkala, 1, proyek.genanganSkala * 0.8);
}

function _hapusProyekRenovasi(proyek) {
  if (!proyek) return;
  if (proyek.vfx && typeof proyek.vfx.hapus === 'function') proyek.vfx.hapus();
  _perbaruiAliranBeton(proyek, 0.1, 0, false);
  const talangSisa = proyek.trukMolen && proyek.trukMolen.userData && proyek.trukMolen.userData.molen
    ? proyek.trukMolen.userData.molen.talangCor
    : null;
  if (talangSisa && talangSisa.rotation) talangSisa.rotation.set(0, 0, 0);
  if (proyek.tumpukanTruk && proyek.tumpukanTruk.parent) {
    proyek.tumpukanTruk.parent.remove(proyek.tumpukanTruk);
  }
  proyek.tumpukanTruk = null;
  for (const t of proyek.tukang) {
    if (t.aktor) {
      _pasangAlatTukang(t.aktor, proyek.THREE, null);
      _aturBebanKru(t.aktor, false);
    }
    if (!proyek.pakaiKruMarkas && t.aktor) {
      _setAktorTukangBangunan.delete(t.aktor);
    }
  }
  if (proyek.grup && proyek.grup.parent && typeof proyek.grup.parent.remove === 'function') {
    proyek.grup.parent.remove(proyek.grup);
  }
}

function bersihkanTukangBangunan() {
  for (const p of DAFTAR_RENOVASI_AKTIF) {
    if (p.grupBangunan && typeof pulihkanMaterialBangunan === 'function') {
      pulihkanMaterialBangunan(p.grupBangunan);
    }
    if (p.puing && typeof hapusPuingKebakaran === 'function') {
      hapusPuingKebakaran(p.puing);
    }
    _hapusProyekRenovasi(p);
  }
  DAFTAR_RENOVASI_AKTIF.length = 0;
  _resetSiagaKantor();
  _setAktorTukangBangunan.clear();
  _markasKonst.terdaftar = false;
  _markasKonst.THREE = null;
  _markasKonst.grupDunia = null;
  _markasKonst.trukMolen = null;
  _markasKonst.kru = [];
  _markasKonst.statusPulang = 'siaga';
  _markasKonst.transisiPulang = null;
  _markasKonst.jalurPulang = [];
  _markasKonst.stateJalurPulang = { idx: 0 };
  _markasKonst.mandor = null;
  _markasKonst.cariMandorTimer = 0;
  _mandorKonst.fase = 'blueprint';
  _mandorKonst.mode = 'kerja';
  _mandorKonst.timer = 0;
  _mandorKonst.rute = [];
  _mandorKonst.idxRute = 0;
}

function daftarkanMarkasKonstruksi(konfig = {}) {
  _markasKonst.THREE = konfig.THREE || null;
  _markasKonst.grupDunia = konfig.grupDunia || null;
  _markasKonst.trukMolen = konfig.trukMolen || null;
  _markasKonst.kru = Array.isArray(konfig.kru) ? konfig.kru.filter(Boolean) : [];
  if (konfig.posParkir) _markasKonst.posParkir = { ..._markasKonst.posParkir, ...konfig.posParkir };
  if (Array.isArray(konfig.posStandby) && konfig.posStandby.length) {
    _markasKonst.posStandby = konfig.posStandby.map(p => ({ ...p }));
  }
  _markasKonst.statusPulang = 'siaga';
  _markasKonst.transisiPulang = null;
  _markasKonst.jalurPulang = [];
  _markasKonst.stateJalurPulang = { idx: 0 };
  _siagaKonst.fase = 'briefing';
  _siagaKonst.timer = 0;
  // Mandor saat ini TIDAK dikirim pemanggil (kantor_tukang_bangunan.js
  // hanya mengirim kru lapangan); bila kelak dikirim lewat konfig.mandor
  // langsung dipakai, selain itu dicari malas di grupDunia per nama.
  _markasKonst.mandor = konfig.mandor || null;
  _markasKonst.cariMandorTimer = 0;
  _mandorKonst.fase = 'blueprint';
  _mandorKonst.mode = 'kerja';
  _mandorKonst.timer = 0;
  _mandorKonst.rute = [];
  _mandorKonst.idxRute = 0;
  if (_markasKonst.mandor) _setAktorTukangBangunan.add(_markasKonst.mandor);
  for (const ak of _markasKonst.kru) _setAktorTukangBangunan.add(ak);
  _markasKonst.terdaftar = Boolean(_markasKonst.trukMolen || _markasKonst.kru.length);
}

function apakahAktorTukangBangunan(aktor) {
  return Boolean(aktor && _setAktorTukangBangunan.has(aktor));
}

function _gerakStandbyKonstruksi(aktor, tx, tz, rotAkhir, step, waktu) {
  if (!aktor || !aktor.position) return true;
  if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(aktor)) return false;
  aktor.visible = true;
  if (aktor.userData && typeof aktor.userData._skalaAsliKru === 'number' && aktor.scale && typeof aktor.scale.setScalar === 'function') {
    aktor.scale.setScalar(aktor.userData._skalaAsliKru);
  }
  const yFn = typeof tinggiPermukaanPeta === 'function' ? tinggiPermukaanPeta : (() => 0.14);
  const dx = tx - aktor.position.x;
  const dz = tz - aktor.position.z;
  const dist = Math.hypot(dx, dz);
  aktor.position.y = Math.max(0.14, yFn(aktor.position.x, aktor.position.z) ?? 0.14);
  if (dist > 0.30) {
    const s = Math.min(dist, ATURAN_RENOVASI.kecepatanJalan * step);
    aktor.position.x += (dx / dist) * s;
    aktor.position.z += (dz / dist) * s;
    if (aktor.rotation) aktor.rotation.y += _sudutRenov(aktor.rotation.y, Math.atan2(dx, dz)) * Math.min(1, step * 10);
    if (typeof animasikan === 'function') animasikan(aktor, 'jalan', waktu * 1.1, step);
    return false;
  }
  aktor.position.x = tx;
  aktor.position.z = tz;
  if (aktor.rotation && typeof rotAkhir === 'number') {
    aktor.rotation.y += _sudutRenov(aktor.rotation.y, rotAkhir) * Math.min(1, step * 8);
  }
  if (typeof animasikan === 'function') animasikan(aktor, 'diam', waktu, step);
  return true;
}

// ----------------------------------------------------------------------------
// ANGKUT MATERIAL TERLIHAT (muat di kantor & bongkar di lokasi renovasi)
// Tiap kru: jalan ke sumber -> ambil (membungkuk) -> angkut karung semen /
// tumpukan bata di dada -> letakkan di tujuan. Tumpukan di truk/lokasi
// bertambah-berkurang mengikuti, jadi muatan terbaca nyata.
// ----------------------------------------------------------------------------
// Jalan ke titik tanpa menembus bodi molen: bila segmen lurus memotong
// lingkaran truk, singgah dulu mengitari buritan/depan truk terdekat.
function _jalanMenghindariTruk(aktor, tx, tz, step, waktu, animJalan, kecepatan, truk) {
  if (truk && truk.position && aktor && aktor.position) {
    const ax = aktor.position.x, az = aktor.position.z;
    const cx = truk.position.x, cz = truk.position.z;
    const dx = tx - ax, dz = tz - az;
    const len2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / len2));
    const jarakSegmen = Math.hypot(cx - (ax + dx * u), cz - (az + dz * u));
    const jarakAktor = Math.hypot(cx - ax, cz - az);
    const jarakTarget = Math.hypot(cx - tx, cz - tz);
    if (jarakSegmen < 2.7 && jarakAktor > 3.6 && jarakTarget > 2.2) {
      // Sisi singgah stabil mengikuti letak target di sumbu truk (target
      // kabin/roda depan lewat depan, target drum/buritan/gudang lewat
      // buritan) agar tidak berosilasi depan-buritan di tengah jalan.
      const ry = (truk.rotation && truk.rotation.y) || 0;
      const targetLokalZ = (tx - cx) * Math.sin(ry) + (tz - cz) * Math.cos(ry);
      const singgah = targetLokalZ > 1.2
        ? _titikLokalKeDunia(truk, 0, 0, 5.2)
        : _titikLokalKeDunia(truk, 0, 0, -5.6);
      // Histeresis: yang sudah melewati titik singgah (lebih dekat ke
      // target daripada titik singgah) lanjut lurus, tidak ditarik balik.
      const sudahLewatSinggah = _jarakXZ(ax, az, tx, tz) <= _jarakXZ(singgah.x, singgah.z, tx, tz) + 0.3;
      if (!sudahLewatSinggah && _jarakXZ(ax, az, singgah.x, singgah.z) > 0.5) {
        _jalanKruKonst(aktor, singgah.x, singgah.z, step, waktu, animJalan, kecepatan);
        return Math.max(0.6, _jarakXZ(aktor.position.x, aktor.position.z, tx, tz));
      }
    }
  }
  return _jalanKruKonst(aktor, tx, tz, step, waktu, animJalan, kecepatan);
}

function _perbaruiAngkutMaterial(proyek, step, waktu, mode) {
  if (!proyek.angkut || proyek.angkut.mode !== mode) {
    proyek.angkut = {
      mode,
      timerTotal: 0,
      perKru: proyek.tukang.map((t, i) => ({
        fase: 'ke_ambil',
        timer: 0,
        jenis: i === 1 ? 'bata' : 'karung'
      }))
    };
  }
  const st = proyek.angkut;
  st.timerTotal += step;
  const truk = proyek.trukMolen;
  // Sisi rangka molen tempat material dimuat/dibongkar (mengikuti truk).
  const sisiTruk = truk ? _titikLokalKeDunia(truk, -2.05, 0, -1.6) : { x: proyek.cx, z: proyek.cz };
  const hadapTruk = truk ? _titikLokalKeDunia(truk, -1.0, 0, -1.6) : sisiTruk;
  // Tumpukan material luar gudang kantor: palet bata (156.6,116.6) &
  // karung semen (158.6,116.5) di pelataran timur kantor (148,104).
  const sumberGudang = [
    { x: 155.6, z: 116.6, hadapX: 156.6, hadapZ: 116.6 },
    { x: 155.6, z: 117.8, hadapX: 156.6, hadapZ: 116.8 },
    { x: 157.6, z: 116.5, hadapX: 158.6, hadapZ: 116.5 }
  ];
  const titikLokasi = {
    x: proyek.cx + proyek.radius * 0.92,
    z: proyek.cz + proyek.radius * 0.95
  };
  let semuaSelesai = true;
  for (let k = 0; k < proyek.tukang.length; k++) {
    const tk = proyek.tukang[k];
    const a = tk.aktor;
    const s = st.perKru[k];
    if (!a || !a.position || !s) continue;
    if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(a)) {
      s.fase = 'selesai';
      continue;
    }
    a.visible = true;
    const ambil = mode === 'muat'
      ? sumberGudang[k % sumberGudang.length]
      : { x: sisiTruk.x, z: sisiTruk.z, hadapX: hadapTruk.x, hadapZ: hadapTruk.z };
    const letak = mode === 'muat'
      ? { x: sisiTruk.x + (k - 1) * 0.7, z: sisiTruk.z + (k % 2) * 0.5, hadapX: hadapTruk.x, hadapZ: hadapTruk.z }
      : { x: titikLokasi.x + (k - 1) * 0.8, z: titikLokasi.z + 0.9, hadapX: titikLokasi.x, hadapZ: titikLokasi.z };
    if (s.fase === 'ke_ambil') {
      semuaSelesai = false;
      _aturBebanKru(a, false);
      _pasangAlatTukang(a, proyek.THREE, null);
      if (_jalanMenghindariTruk(a, ambil.x, ambil.z, step, waktu + k, 'jalan', 4.8, truk) < 0.45) {
        s.fase = 'ambil';
        s.timer = 0;
      }
    } else if (s.fase === 'ambil') {
      semuaSelesai = false;
      _hadapKruKonst(a, ambil.hadapX, ambil.hadapZ, step);
      a.userData._tahapRenovasi = 'bersihkan_puing'; // pose membungkuk mengangkat
      if (typeof animasikan === 'function') animasikan(a, 'renovasi_bangunan', waktu + k, step);
      s.timer += step;
      if (s.timer >= 0.8) {
        if (mode === 'bongkar') _ambilMaterialTruk(proyek);
        _aturBebanKru(a, true, s.jenis);
        s.fase = 'ke_letak';
        s.timer = 0;
      }
    } else if (s.fase === 'ke_letak') {
      semuaSelesai = false;
      _aturBebanKru(a, true, s.jenis);
      _aturPeganganAlatTukang(a, 'angkut_material', waktu + k);
      if (_jalanMenghindariTruk(a, letak.x, letak.z, step, waktu + k, 'angkut_material', 4.0, truk) < 0.45) {
        s.fase = 'letak';
        s.timer = 0;
      }
    } else if (s.fase === 'letak') {
      semuaSelesai = false;
      _hadapKruKonst(a, letak.hadapX, letak.hadapZ, step);
      a.userData._tahapRenovasi = 'bersihkan_puing';
      if (typeof animasikan === 'function') animasikan(a, 'renovasi_bangunan', waktu + k, step);
      s.timer += step;
      if (s.timer >= 0.45) _aturBebanKru(a, false);
      if (s.timer >= 0.8) {
        if (mode === 'muat') _tambahMaterialTruk(proyek, s.jenis);
        else _tambahMaterialLokasi(proyek, s.jenis);
        s.fase = 'selesai';
        s.timer = 0;
      }
    } else {
      _aturBebanKru(a, false);
      _pasangAlatTukang(a, proyek.THREE, null);
      _hadapKruKonst(a, letak.hadapX, letak.hadapZ, step);
      if (typeof animasikan === 'function') animasikan(a, 'siaga_tukang', waktu + k * 1.7, step);
    }
  }
  if (st.timerTotal > 26) { // pengaman anti-macet: jangan tahan armada selamanya
    for (const tk of proyek.tukang) if (tk.aktor) _aturBebanKru(tk.aktor, false);
    return true;
  }
  return semuaSelesai;
}

// Peran + titik kerja tiap kru per tahap renovasi. Kerja dinding atas
// (pasang bata & cat) dilakukan dari platform perancah; alat tangan selalu
// sesuai tahap: sekop untuk aduk/puing, palu untuk bata, rol untuk cat.
function _peranKerjaRenovasi(proyek, k) {
  const { cx, cy, cz, radius } = proyek;
  const zDinding = cz + radius * 0.78;
  const zPerancah = cz + radius * 0.62;
  const perancahSiap = (proyek.perancahProgres ?? 0) >= 0.98;
  const spotTanah = (x) => ({
    x, z: zDinding, y: _lantaiKonst(x, zDinding),
    aksesX: x, aksesZ: zDinding, hadapX: cx, hadapZ: cz, diPerancah: false
  });
  const spotPlatform = (sisi) => {
    const sx = cx + sisi * radius * 0.55;
    return {
      x: sx, z: zPerancah, y: cy + 2.10,
      aksesX: sx + sisi * 2.65, aksesZ: zPerancah,
      hadapX: sx, hadapZ: cz, diPerancah: true, pusatPerancahX: sx
    };
  };
  if (proyek.tahap === 'bersihkan_puing') {
    if (k === 1) return { prop: 'sekopKubur', anim: 'renovasi_bangunan', shuttle: true, spot: spotTanah(cx) };
    return { prop: 'sekopKubur', anim: 'aduk_semen', spot: spotTanah(cx + (k === 0 ? -1 : 1) * radius * 0.48) };
  }
  if (proyek.tahap === 'perbaiki_struktur') {
    if (k === 0) return { prop: 'sekopKubur', anim: 'aduk_semen', spot: spotTanah(cx - radius * 0.48) };
    if (k === 1) return { prop: 'paluTukang', anim: 'pasang_bata', spot: perancahSiap ? spotPlatform(-1) : spotTanah(cx) };
    return { prop: 'paluTukang', anim: 'renovasi_bangunan', spot: spotTanah(cx + radius * 0.48) };
  }
  // cat_ulang
  if (k === 0) return { prop: 'kuasCatRoll', anim: 'mengecat_dinding', spot: spotTanah(cx - radius * 0.48) };
  if (k === 1) return { prop: 'kuasCatRoll', anim: 'mengecat_dinding', spot: perancahSiap ? spotPlatform(-1) : spotTanah(cx) };
  return { prop: 'kuasCatRoll', anim: 'mengecat_dinding', spot: perancahSiap ? spotPlatform(1) : spotTanah(cx + radius * 0.48) };
}

// Jalan/panjat menuju titik kerja. Kembalikan true hanya bila sudah tepat
// di titik (kaki terkunci); selama bergerak animasi 'jalan' yang dipakai,
// jadi perpindahan titik tidak pernah terbaca sebagai kaki meluncur.
function _gerakKeSpotKerja(aktor, spot, step, waktu) {
  const pos = aktor.position;
  const jalanXZ = (tx, tz, kecepatan) => {
    const dx = tx - pos.x, dz = tz - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05) {
      const s = Math.min(dist, kecepatan * step);
      pos.x += (dx / dist) * s;
      pos.z += (dz / dist) * s;
      if (aktor.rotation) {
        aktor.rotation.y += _sudutRenov(aktor.rotation.y, Math.atan2(dx, dz)) * Math.min(1, step * 10);
      }
    }
    if (typeof animasikan === 'function') animasikan(aktor, 'jalan', waktu, step);
    return Math.hypot(tx - pos.x, tz - pos.z);
  };
  if (Math.abs(pos.y - spot.y) > 0.07) {
    // Beda ketinggian: jalan dulu ke ujung perancah, lalu panjat/turun
    // vertikal di ujungnya (bukan melayang diagonal menembus platform).
    if (_jarakXZ(pos.x, pos.z, spot.aksesX, spot.aksesZ) > 0.4) {
      jalanXZ(spot.aksesX, spot.aksesZ, 3.8);
    } else {
      pos.x = spot.aksesX;
      pos.z = spot.aksesZ;
      const dy = spot.y - pos.y;
      pos.y += Math.sign(dy) * Math.min(Math.abs(dy), 1.5 * step);
      if (aktor.rotation) {
        aktor.rotation.y = Math.atan2(spot.hadapX - pos.x, spot.hadapZ - pos.z);
      }
      if (typeof animasikan === 'function') animasikan(aktor, 'jalan', waktu, step);
    }
    return false;
  }
  pos.y = spot.y;
  if (_jarakXZ(pos.x, pos.z, spot.x, spot.z) > 0.10) {
    jalanXZ(spot.x, spot.z, 3.8);
    return false;
  }
  pos.x = spot.x;
  pos.z = spot.z;
  pos.y = spot.y;
  return true;
}

function panggilRenovasiBangunan(kasus, opsi = {}) {
  if (!kasus) return null;
  const sudah = DAFTAR_RENOVASI_AKTIF.find(p => p.nama === kasus.nama);
  if (sudah) return sudah;
  _resetSiagaKantor(); // kru berangkat dari siaga kantor ke bangunan hangus

  const THREEref = opsi.THREE || kasus.THREE || _markasKonst.THREE || (typeof THREE !== 'undefined' ? THREE : null);
  const induk = opsi.induk || kasus.grupDunia || _markasKonst.grupDunia || null;
  const cx = Number(kasus.x) || 0;
  const cz = Number(kasus.z) || 0;
  const yFn = typeof tinggiPermukaanPeta === 'function' ? tinggiPermukaanPeta : (() => 0.14);
  const cy = typeof kasus.y === 'number' ? kasus.y : Math.max(0.08, yFn(cx, cz) ?? 0.14);
  const radius = Math.max(4.5, Math.min(14, Number(kasus.radius) || 6.5));

  const grup = THREEref ? new THREEref.Group() : null;
  if (grup) {
    grup.userData = { adalahPerancah: true, abaikanHangus: true };
    if (induk && typeof induk.add === 'function') induk.add(grup);
  }

  const titikKerja = [
    { x: cx - radius * 0.48, z: cz + radius * 0.72 },
    { x: cx, z: cz + radius * 0.76 },
    { x: cx + radius * 0.48, z: cz + radius * 0.72 }
  ];

  // Pakai kru permanen + Mobil Molen dari Kantor Tukang Bangunan bila tersedia & tidak sedang dipakai proyek lain
  const pakaiKruMarkas = Boolean(
    _markasKonst.terdaftar &&
    _markasKonst.trukMolen &&
    _markasKonst.kru.length > 0 &&
    !DAFTAR_RENOVASI_AKTIF.some(p => p.pakaiKruMarkas)
  );

  const daftarTukang = [];
  if (pakaiKruMarkas) {
    for (let i = 0; i < _markasKonst.kru.length; i++) {
      const ak = _markasKonst.kru[i];
      const tkPos = titikKerja[i % titikKerja.length];
      ak.userData = ak.userData || {};
      ak.userData._tahapRenovasi = 'bersihkan_puing';
      daftarTukang.push({
        idx: i,
        aktor: ak,
        targetX: tkPos.x,
        targetZ: tkPos.z,
        spotIdx: 1,
        timerSpot: 0,
        pernahSampai: false,
        shuttleFase: 'ke_dinding',
        shuttleTimer: 0
      });
    }
  } else {
    // Fallback aman bila dipanggil tanpa inisialisasi peta/markas
    const dt = (typeof DAFTAR_TOKOH !== 'undefined') ? DAFTAR_TOKOH.find(tk => tk.nama === 'Tukang Bangunan') : null;
    const sk = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta((dt && dt.tinggi) || 1.02) : 0.73;
    if (THREEref && grup && dt && typeof buatKarakter === 'function') {
      for (let i = 0; i < ATURAN_RENOVASI.jumlahTukang; i++) {
        const res = buatKarakter(THREEref, { ...dt, lambai: false });
        const aktor = res.grup || res;
        aktor.scale.setScalar(sk);
        aktor.position.set(cx + (i - 1) * 2.2, cy, cz + radius + 3.8 + i * 0.6);
        aktor.userData = aktor.userData || {};
        aktor.userData.nama = `Tukang Bangunan ${i + 1} (${kasus.nama})`;
        aktor.userData.namaTokoh = dt.nama;
        aktor.userData.abaikanHangus = true;
        aktor.userData._tahapRenovasi = 'bersihkan_puing';
        grup.add(aktor);
        _setAktorTukangBangunan.add(aktor);
        daftarTukang.push({
          idx: i, aktor, targetX: titikKerja[i].x, targetZ: titikKerja[i].z,
          spotIdx: 1, timerSpot: 0, pernahSampai: false,
          shuttleFase: 'ke_dinding', shuttleTimer: 0
        });
      }
    }
  }

  const vfx = (THREEref && grup && typeof buatVfxRenovasi === 'function')
    ? buatVfxRenovasi(THREEref, grup, { jumlah: 18 })
    : null;

  const posParkirTkp = { x: cx + Math.min(5.2, radius * 0.45), z: cz + radius + 6.4 };
  const trukMolen = pakaiKruMarkas ? _markasKonst.trukMolen : null;
  const sudahDiKabin = pakaiKruMarkas && _markasKonst.statusPulang === 'mengemudi_pulang';
  // Muat material hanya masuk akal bila molen masih di pelataran kantor
  // dekat gudang; bila pemain memindahkannya jauh, kru langsung naik.
  const trukDiKantor = Boolean(trukMolen && trukMolen.position &&
    _jarakXZ(trukMolen.position.x, trukMolen.position.z, _markasKonst.posParkir.x, _markasKonst.posParkir.z) < 8);
  const kruAktor = daftarTukang.map(t => t.aktor);
  const jalurKeTkp = (trukMolen && typeof buatJalurJalanTruk === 'function')
    ? buatJalurJalanTruk(trukMolen.position, posParkirTkp)
    : [posParkirTkp];

  const proyek = {
    nama: kasus.nama,
    THREE: THREEref,
    grup,
    cx, cy, cz, radius,
    grupBangunan: kasus.grupBangunan || [],
    puing: kasus.puing || [],
    tukang: daftarTukang,
    pakaiKruMarkas,
    trukMolen,
    posParkirTkp,
    jalurTruk: jalurKeTkp,
    stateJalur: { idx: 0 },
    // Fase armada: 'muat_material' -> 'naik_molen' -> 'menuju_lokasi' ->
    // 'turun_molen' -> 'bongkar_material' -> 'pasang_perancah' ->
    // 'kerja_renovasi' -> 'bongkar_perancah' -> (pulang)
    faseArmada: pakaiKruMarkas
      ? (sudahDiKabin ? 'menuju_lokasi' : (trukDiKantor ? 'muat_material' : 'naik_molen'))
      : 'kerja_renovasi',
    transisiKru: (pakaiKruMarkas && !sudahDiKabin && !trukDiKantor && trukMolen && typeof mulaiTransisiNaikTruk === 'function')
      ? mulaiTransisiNaikTruk(trukMolen, kruAktor)
      : null,
    perancahTerpasang: false,
    perancahObjek: [],
    perancahProgres: 0,
    perancahTarget: 1,
    perancahJeda: 0,
    faseTimer: 0,
    angkut: null,
    tumpukanTruk: null,
    tumpukanLokasi: null,
    aliranBeton: null,
    genanganBeton: null,
    genanganSkala: 0.35,
    renovasiSelesai: false,
    vfx,
    tahap: 'bersihkan_puing',
    timer: 0,
    durasiTotal: opsi.durasiTotal || ATURAN_RENOVASI.durasiTotal,
    hangusAwal: typeof kasus.hangusAwal === 'number' ? kasus.hangusAwal : 0.85,
    progres: 0,
    onSelesai: typeof kasus.onSelesai === 'function' ? kasus.onSelesai : null
  };

  if (pakaiKruMarkas) {
    _markasKonst.statusPulang = 'siaga';
    _markasKonst.transisiPulang = null;
  } else {
    _pasangPerancahProyek(proyek);
  }

  DAFTAR_RENOVASI_AKTIF.push(proyek);
  _notifKonstruksi(`👷 Laporan kebakaran diterima: tukang bangunan berangkat memperbaiki ${kasus.nama}`);
  return proyek;
}

function _mulaiKepulanganMolen() {
  if (!_markasKonst.terdaftar || !_markasKonst.trukMolen) return;
  _markasKonst.statusPulang = 'naik_molen';
  _markasKonst.transisiPulang = typeof mulaiTransisiNaikTruk === 'function'
    ? mulaiTransisiNaikTruk(_markasKonst.trukMolen, _markasKonst.kru)
    : null;
  _markasKonst.jalurPulang = typeof buatJalurJalanTruk === 'function'
    ? buatJalurJalanTruk(_markasKonst.trukMolen.position, _markasKonst.posParkir)
    : [{ x: _markasKonst.posParkir.x, z: _markasKonst.posParkir.z }];
  _markasKonst.stateJalurPulang = { idx: 0 };
}

function _perbaruiKepulanganMolen(step, waktu, opsi = {}) {
  if (!_markasKonst.terdaftar || !_markasKonst.trukMolen) return false;
  if (_markasKonst.statusPulang === 'siaga') return false;
  // Jangan bajak Mobil Molen jika pemain sedang mengendarainya!
  if (opsi.kendaraanPemain && opsi.kendaraanPemain === _markasKonst.trukMolen) return true;

  const truk = _markasKonst.trukMolen;
  const kru = _markasKonst.kru;

  if (_markasKonst.statusPulang === 'naik_molen') {
    const selesaiNaik = typeof perbaruiTransisiNaikTruk === 'function' && _markasKonst.transisiPulang
      ? perbaruiTransisiNaikTruk(truk, kru, _markasKonst.transisiPulang, step, waktu)
      : true;
    if (selesaiNaik) {
      _markasKonst.statusPulang = 'mengemudi_pulang';
      _markasKonst.transisiPulang = null;
      _markasKonst.jalurPulang = typeof buatJalurJalanTruk === 'function'
        ? buatJalurJalanTruk(truk.position, _markasKonst.posParkir)
        : [{ x: _markasKonst.posParkir.x, z: _markasKonst.posParkir.z }];
      _markasKonst.stateJalurPulang = { idx: 0 };
      if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(truk, kru, waktu, step);
    }
    return true;
  }

  if (_markasKonst.statusPulang === 'mengemudi_pulang') {
    const tiba = typeof gerakTrukIkutiJalur === 'function'
      ? gerakTrukIkutiJalur(truk, _markasKonst.jalurPulang, _markasKonst.stateJalurPulang, ATURAN_RENOVASI.kecepatanMolenPulang, step, _markasKonst.posParkir.rot, { lampuAktif: false, sedangCor: false })
      : true;
    if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(truk, kru, waktu, step);
    if (tiba) {
      _markasKonst.statusPulang = 'turun_molen';
      _markasKonst.transisiPulang = typeof mulaiTransisiTurunTruk === 'function'
        ? mulaiTransisiTurunTruk(truk, kru)
        : null;
    }
    return true;
  }

  if (_markasKonst.statusPulang === 'turun_molen') {
    const selesaiTurun = typeof perbaruiTransisiTurunTruk === 'function' && _markasKonst.transisiPulang
      ? perbaruiTransisiTurunTruk(truk, kru, _markasKonst.transisiPulang, step, waktu)
      : true;
    if (selesaiTurun) {
      _markasKonst.statusPulang = 'siaga';
      _markasKonst.transisiPulang = null;
      return false;
    }
    return true;
  }

  return false;
}

function perbaruiTukangBangunan(dt, waktu = 0, opsi = {}) {
  const step = Math.min(Math.max(dt || 0, 0), 0.12);
  const sedangAdaProyekMarkas = DAFTAR_RENOVASI_AKTIF.some(p => p.pakaiKruMarkas);

  // Mandor kantor berloop terus (blueprint/briefing/inspeksi/cek material),
  // termasuk saat kru lapangan berangkat renovasi.
  if (_markasKonst.terdaftar) _perbaruiMandorKonst(step, waktu, opsi);

  // Jika markas konstruksi tidak sedang menjalankan proyek: selesaikan kepulangan Mobil Molen atau standby di kantor!
  if (_markasKonst.terdaftar && !sedangAdaProyekMarkas) {
    const masihPulang = _perbaruiKepulanganMolen(step, waktu, opsi);
    if (!masihPulang) _perbaruiSiagaKantor(step, waktu, opsi);
  }

  if (!DAFTAR_RENOVASI_AKTIF.length) return;

  for (let i = DAFTAR_RENOVASI_AKTIF.length - 1; i >= 0; i--) {
    const p = DAFTAR_RENOVASI_AKTIF[i];
    const kruAktor = p.tukang.map(t => t.aktor);
    const pemainMengemudiMolen = Boolean(p.trukMolen && opsi.kendaraanPemain && opsi.kendaraanPemain === p.trukMolen);

    // Fase armada di luar kerja renovasi: muat -> naik -> mengemudi ->
    // turun -> bongkar material -> pasang perancah -> kerja ->
    // bongkar perancah -> pulang.
    if (((p.pakaiKruMarkas && p.trukMolen) || p.faseArmada === 'bongkar_perancah') && p.faseArmada !== 'kerja_renovasi') {
      if (pemainMengemudiMolen && p.faseArmada !== 'bongkar_perancah') {
        // Pemain mengendarai Mobil Molen: jangan bajak kendaraan, kru
        // langsung kerja (perancah tetap naik bertahap di bawah).
        p.faseArmada = 'kerja_renovasi';
        p.angkut = null;
        for (const tk of p.tukang) if (tk.aktor) _aturBebanKru(tk.aktor, false);
        _pasangPerancahProyek(p);
      } else if (p.faseArmada === 'muat_material') {
        if (_perbaruiAngkutMaterial(p, step, waktu, 'muat')) {
          p.faseArmada = 'naik_molen';
          p.angkut = null;
          p.transisiKru = typeof mulaiTransisiNaikTruk === 'function'
            ? mulaiTransisiNaikTruk(p.trukMolen, kruAktor)
            : null;
          _notifKonstruksi(`🚛 Material termuat, Mobil Molen berangkat ke ${p.nama}`);
        }
        continue;
      } else if (p.faseArmada === 'naik_molen') {
        const selesai = typeof perbaruiTransisiNaikTruk === 'function' && p.transisiKru
          ? perbaruiTransisiNaikTruk(p.trukMolen, kruAktor, p.transisiKru, step, waktu)
          : true;
        if (selesai) {
          p.faseArmada = 'menuju_lokasi';
          p.transisiKru = null;
          if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(p.trukMolen, kruAktor, waktu, step);
        }
        continue;
      } else if (p.faseArmada === 'menuju_lokasi') {
        const rotTkp = Math.atan2(p.cx - p.posParkirTkp.x, p.cz - p.posParkirTkp.z) + Math.PI; // buritan talang cor menghadap bangunan!
        const tiba = typeof gerakTrukIkutiJalur === 'function'
          ? gerakTrukIkutiJalur(p.trukMolen, p.jalurTruk, p.stateJalur, ATURAN_RENOVASI.kecepatanMolen, step, rotTkp, { lampuAktif: true, sedangCor: false })
          : true;
        if (typeof sinkronKruDiDalamTruk === 'function') sinkronKruDiDalamTruk(p.trukMolen, kruAktor, waktu, step);
        if (tiba) {
          p.faseArmada = 'turun_molen';
          p.transisiKru = typeof mulaiTransisiTurunTruk === 'function'
            ? mulaiTransisiTurunTruk(p.trukMolen, kruAktor)
            : null;
        }
        continue;
      } else if (p.faseArmada === 'turun_molen') {
        const selesai = typeof perbaruiTransisiTurunTruk === 'function' && p.transisiKru
          ? perbaruiTransisiTurunTruk(p.trukMolen, kruAktor, p.transisiKru, step, waktu)
          : true;
        if (selesai) {
          p.faseArmada = 'bongkar_material';
          p.transisiKru = null;
          p.faseTimer = 0;
        }
        continue;
      } else if (p.faseArmada === 'bongkar_material') {
        if (_perbaruiAngkutMaterial(p, step, waktu, 'bongkar')) {
          p.faseArmada = 'pasang_perancah';
          p.angkut = null;
          p.faseTimer = 0;
          _pasangPerancahProyek(p);
          p.perancahTarget = 1;
        }
        continue;
      } else if (p.faseArmada === 'pasang_perancah' || p.faseArmada === 'bongkar_perancah') {
        const pasang = p.faseArmada === 'pasang_perancah';
        p.faseTimer += step;
        _pasangPerancahProyek(p);
        p.perancahTarget = pasang ? 1 : 0;
        const perancahBeres = _perbaruiPerancahProyek(p, step);
        // Kru memalu/mengencangkan di kaki perancah selama naik/turun.
        let kruDiKaki = true;
        for (let k = 0; k < p.tukang.length; k++) {
          const tk = p.tukang[k];
          const a = tk.aktor;
          if (!a || !a.position) continue;
          if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(a)) continue;
          a.visible = true;
          _aturBebanKru(a, false);
          const sisi = k === 0 ? -1 : 1;
          const kakiX = p.cx + sisi * p.radius * 0.55 + (k === 2 ? 1.6 : -0.4);
          const kakiZ = p.cz + p.radius * 0.62 + 1.15;
          const spotKaki = {
            x: kakiX, z: kakiZ, y: _lantaiKonst(kakiX, kakiZ),
            aksesX: kakiX, aksesZ: kakiZ,
            hadapX: p.cx + sisi * p.radius * 0.55, hadapZ: p.cz + p.radius * 0.62
          };
          // Kru di platform harus turun dulu lewat ujung perancah.
          if (a.position.y > spotKaki.y + 0.3) {
            const peranTurun = _peranKerjaRenovasi(p, k);
            spotKaki.aksesX = peranTurun.spot.aksesX;
            spotKaki.aksesZ = peranTurun.spot.aksesZ;
          }
          if (_gerakKeSpotKerja(a, spotKaki, step, waktu + k)) {
            a.userData._tahapRenovasi = 'perbaiki_struktur';
            if (a.rotation) a.rotation.y = Math.atan2(spotKaki.hadapX - a.position.x, spotKaki.hadapZ - a.position.z);
            _pasangAlatTukang(a, p.THREE, 'paluTukang');
            _aturPeganganAlatTukang(a, 'renovasi_bangunan', waktu + k * 1.3);
            if (typeof animasikan === 'function') animasikan(a, 'renovasi_bangunan', waktu + k * 1.3, step);
          } else {
            kruDiKaki = false;
            if (typeof lepasTargetTangan === 'function') lepasTargetTangan(a, 'tukang_bangunan');
          }
        }
        if ((perancahBeres && kruDiKaki) || p.faseTimer > 11) {
          p.faseTimer = 0;
          if (pasang) {
            p.faseArmada = 'kerja_renovasi';
          } else {
            // Perancah terbongkar: proyek benar-benar selesai, kru pulang.
            const pakaiMolen = p.pakaiKruMarkas;
            _hapusProyekRenovasi(p);
            DAFTAR_RENOVASI_AKTIF.splice(i, 1);
            if (pakaiMolen) _mulaiKepulanganMolen();
          }
        }
        continue;
      }
    }

    _pasangPerancahProyek(p);
    _perbaruiPerancahProyek(p, step);

    // Putar drum molen lebih cepat saat tahap perbaikan struktur & pengecoran!
    if (p.trukMolen && !pemainMengemudiMolen && typeof putarRodaMobil === 'function') {
      const sedangCor = p.tahap === 'perbaiki_struktur';
      if (p.trukMolen.userData && p.trukMolen.userData.molen) {
        p.trukMolen.userData.molen.sedangCor = sedangCor;
      }
      putarRodaMobil(p.trukMolen, 0, 0, { kecepatan: 0, aktif: true, lampuAktif: false, sedangCor });
    }
    // Talang cor berayun + aliran beton terlihat hanya saat pengecoran.
    _perbaruiAliranBeton(p, step, waktu, p.tahap === 'perbaiki_struktur' && !pemainMengemudiMolen);

    const t1 = ATURAN_RENOVASI.tahap.bersihkan_puing;
    const t2 = t1 + ATURAN_RENOVASI.tahap.perbaiki_struktur;
    const skalaWaktu = p.durasiTotal / ATURAN_RENOVASI.durasiTotal;
    const batas1 = t1 * skalaWaktu;
    const batas2 = t2 * skalaWaktu;

    let semuaSampai = p.tukang.length === 0;
    for (let k = 0; k < p.tukang.length; k++) {
      const tk = p.tukang[k];
      const a = tk.aktor;
      if (!a || !a.position) continue;
      if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(a)) {
        tk.pernahSampai = true;
        continue;
      }
      a.visible = true;
      a.userData._tahapRenovasi = p.tahap;
      const peran = _peranKerjaRenovasi(p, k);

      if (peran.shuttle) {
        // Kru tengah mengangkut puing bolak-balik dinding -> tumpukan:
        // ambil dengan sekop, angkut di dada, buang, kembali kosong.
        const dinding = { x: p.cx, z: p.cz + p.radius * 0.78 };
        const tumpukan = { x: p.cx + p.radius * 0.92, z: p.cz + p.radius * 0.95 + 0.9 };
        if (tk.shuttleFase === 'ke_dinding') {
          _aturBebanKru(a, false);
          _pasangAlatTukang(a, p.THREE, 'sekopKubur');
          if (typeof lepasTargetTangan === 'function') lepasTargetTangan(a, 'tukang_bangunan');
          if (_jalanKruKonst(a, dinding.x, dinding.z, step, waktu + k, 'jalan', 3.9) < 0.45) {
            tk.shuttleFase = 'ambil_puing';
            tk.shuttleTimer = 0;
            tk.pernahSampai = true;
          }
        } else if (tk.shuttleFase === 'ambil_puing') {
          _hadapKruKonst(a, p.cx, p.cz, step);
          _pasangAlatTukang(a, p.THREE, 'sekopKubur');
          _aturPeganganAlatTukang(a, 'aduk_semen', waktu + k);
          if (typeof animasikan === 'function') animasikan(a, 'aduk_semen', waktu + k, step);
          tk.shuttleTimer += step;
          if (tk.shuttleTimer >= 1.1) {
            _pasangAlatTukang(a, p.THREE, null);
            _aturBebanKru(a, true, 'puing');
            tk.shuttleFase = 'ke_tumpukan';
          }
        } else if (tk.shuttleFase === 'ke_tumpukan') {
          _aturBebanKru(a, true, 'puing');
          _aturPeganganAlatTukang(a, 'angkut_material', waktu + k);
          if (_jalanKruKonst(a, tumpukan.x, tumpukan.z, step, waktu + k, 'angkut_material', 3.5) < 0.45) {
            tk.shuttleFase = 'buang_puing';
            tk.shuttleTimer = 0;
          }
        } else {
          _hadapKruKonst(a, tumpukan.x, tumpukan.z - 0.9, step);
          if (typeof animasikan === 'function') animasikan(a, 'renovasi_bangunan', waktu + k, step);
          tk.shuttleTimer += step;
          if (tk.shuttleTimer >= 0.4) _aturBebanKru(a, false);
          if (tk.shuttleTimer >= 0.8) tk.shuttleFase = 'ke_dinding';
        }
        continue;
      }

      _aturBebanKru(a, false);
      // Titik kerja bergeser hanya antar-spot diskret: kru BERJALAN ke
      // spot berikutnya (animasi jalan), lalu kaki terkunci persis di
      // spot selama animasi kerja — tidak ada lagi geser/meluncur halus.
      const geserSpot = [-0.85, 0, 0.85][tk.spotIdx % 3];
      const spot = { ...peran.spot, x: peran.spot.x + geserSpot };
      if (spot.diPerancah && typeof spot.pusatPerancahX === 'number') {
        spot.x = Math.max(spot.pusatPerancahX - 1.7, Math.min(spot.pusatPerancahX + 1.7, spot.x));
      }
      if (_gerakKeSpotKerja(a, spot, step, waktu + k)) {
        tk.pernahSampai = true;
        if (a.rotation) a.rotation.y = Math.atan2(spot.hadapX - a.position.x, spot.hadapZ - a.position.z);
        _pasangAlatTukang(a, p.THREE, peran.prop);
        _aturPeganganAlatTukang(a, peran.anim, waktu + k * 1.3);
        if (typeof animasikan === 'function') animasikan(a, peran.anim, waktu + k * 1.3, step);
        tk.timerSpot += step;
        if (tk.timerSpot > 6.5 + k * 1.7) {
          tk.timerSpot = 0;
          tk.spotIdx = (tk.spotIdx + 1) % 3;
        }
      } else {
        // Sedang melangkah/panjat ke spot: alat tetap di tangan tapi
        // pegangan IK dilepas agar lengan berayun jalan wajar.
        _pasangAlatTukang(a, p.THREE, peran.prop);
        if (typeof lepasTargetTangan === 'function') lepasTargetTangan(a, 'tukang_bangunan');
      }
    }
    semuaSampai = p.tukang.every(tk => tk.pernahSampai);
    if (!semuaSampai) continue;

    p.timer += step;
    p.progres = Math.min(1, p.timer / Math.max(1, p.durasiTotal));
    if (p._tahapTerakhir !== p.tahap) {
      p._tahapTerakhir = p.tahap;
      const labelTahap = {
        bersihkan_puing: `🧹 Tukang membersihkan puing hangus di ${p.nama}`,
        perbaiki_struktur: `🧱 Tukang memperbaiki dinding & atap hangus di ${p.nama} (drum molen mengecor)`,
        cat_ulang: `🎨 Struktur pulih, tukang mengecat ulang ${p.nama}`
      }[p.tahap];
      if (labelTahap) _notifKonstruksi(labelTahap);
    }

    if (p.timer < batas1) {
      p.tahap = 'bersihkan_puing';
      const u = p.timer / Math.max(0.1, batas1);
      if (typeof aturSkalaPuing === 'function') aturSkalaPuing(p.puing, 1 - u);
      if (typeof terapkanHangusBangunan === 'function') {
        terapkanHangusBangunan(p.grupBangunan, p.hangusAwal * (1 - u * 0.12), false, 0, waktu);
      }
    } else if (p.timer < batas2) {
      p.tahap = 'perbaiki_struktur';
      const u = (p.timer - batas1) / Math.max(0.1, batas2 - batas1);
      if (typeof aturSkalaPuing === 'function') aturSkalaPuing(p.puing, 0);
      if (typeof terapkanHangusBangunan === 'function') {
        terapkanHangusBangunan(p.grupBangunan, p.hangusAwal * (0.88 - u * 0.35), false, u, waktu);
      }
    } else {
      p.tahap = 'cat_ulang';
      const u = Math.min(1, (p.timer - batas2) / Math.max(0.1, p.durasiTotal - batas2));
      if (typeof terapkanHangusBangunan === 'function') {
        terapkanHangusBangunan(p.grupBangunan, p.hangusAwal * 0.53 * (1 - u), false, 1 - u, waktu);
      }
    }

    if (p.vfx) {
      p.vfx.perbarui(step, p.cx, p.cy, p.cz + p.radius * 0.55, p.radius * 0.75, p.tahap, true);
    }

    if (p.timer >= p.durasiTotal && !p.renovasiSelesai) {
      p.renovasiSelesai = true;
      if (typeof hapusPuingKebakaran === 'function') hapusPuingKebakaran(p.puing);
      if (typeof pulihkanMaterialBangunan === 'function') pulihkanMaterialBangunan(p.grupBangunan);
      if (p.trukMolen && p.trukMolen.userData && p.trukMolen.userData.molen) {
        p.trukMolen.userData.molen.sedangCor = false;
      }
      _perbaruiAliranBeton(p, step, waktu, false);
      _notifKonstruksi(`✅ ${p.nama} pulih sepenuhnya, tukang membongkar perancah lalu pulang ke kantor`);
      _totalRenovasiSelesai += 1;
      if (p.onSelesai) p.onSelesai(p.nama);
      if (p.perancahTerpasang) {
        // Perancah dibongkar bertahap dulu; kepulangan dimulai setelahnya.
        p.faseArmada = 'bongkar_perancah';
        p.faseTimer = 0;
      } else {
        _hapusProyekRenovasi(p);
        DAFTAR_RENOVASI_AKTIF.splice(i, 1);
      }
    }
  }
}

function ambilTargetKameraKonstruksi() {
  if (DAFTAR_RENOVASI_AKTIF.length > 0) {
    const p = DAFTAR_RENOVASI_AKTIF[0];
    if (p.trukMolen && p.trukMolen.position && p.faseArmada !== 'kerja_renovasi') {
      return {
        x: p.trukMolen.position.x,
        y: (p.trukMolen.position.y || 0) + 2.4,
        z: p.trukMolen.position.z,
        label: `Mobil Molen (${p.faseArmada})`
      };
    }
    return { x: p.cx, y: p.cy + 3.0, z: p.cz, label: `Renovasi ${p.nama}` };
  }
  if (_markasKonst.statusPulang !== 'siaga' && _markasKonst.trukMolen && _markasKonst.trukMolen.position) {
    return {
      x: _markasKonst.trukMolen.position.x,
      y: (_markasKonst.trukMolen.position.y || 0) + 2.4,
      z: _markasKonst.trukMolen.position.z,
      label: `Mobil Molen (${_markasKonst.statusPulang})`
    };
  }
  return { x: _markasKonst.posParkir.x, y: 2.5, z: _markasKonst.posParkir.z, label: 'Kantor Tukang Bangunan' };
}

function ambilRingkasanRenovasi() {
  const proyek = DAFTAR_RENOVASI_AKTIF.map(p => ({
    nama: p.nama,
    faseArmada: p.faseArmada,
    tahap: p.tahap,
    persen: Math.round(p.progres * 100),
    progres: Math.round(p.progres * 100),
    sisaDetik: Math.max(0, Math.ceil(p.durasiTotal - p.timer)),
    perancahProgres: Math.round((p.perancahProgres || 0) * 100)
  }));
  return {
    aktif: DAFTAR_RENOVASI_AKTIF.length,
    totalSelesai: _totalRenovasiSelesai,
    markasTerdaftar: _markasKonst.terdaftar,
    statusPulangMolen: _markasKonst.statusPulang,
    siagaKantor: {
      fase: _siagaKonst.fase,
      lokasi: null,
      progresDinding: 0,
      totalSelesai: _totalRenovasiSelesai
    },
    proyekRutin: {
      fase: 'tidak_ada',
      lokasi: null,
      progresDinding: 0,
      totalSelesai: _totalRenovasiSelesai
    },
    punyaMobilMolen: Boolean(_markasKonst.trukMolen),
    mandor: {
      terdaftar: Boolean(_markasKonst.mandor),
      fase: _mandorKonst.fase,
      mode: _mandorKonst.mode
    },
    proyek,
    daftar: proyek
  };
}

// ============================================================================
// SIAGA KANTOR CV KARYA KONSTRUKSI (di luar kebakaran)
// Kru TIDAK membangun di lahan kosong. Selama tidak ada laporan kebakaran,
// mereka hanya briefing, merawat/memeriksa mobil molen, dan istirahat di
// kantor, siap berangkat begitu ada bangunan hangus yang harus diperbaiki.
// ============================================================================

const _siagaKonst = {
  fase: 'briefing', // briefing|perawatan|istirahat
  timer: 0
};

function _notifKonstruksi(teks) {
  if (typeof kirimNotifikasi === 'function') {
    kirimNotifikasi('tukang_bangunan', teks, { warna: '#f59e0b' });
  }
}

function _lantaiKonst(x, z) {
  const yFn = typeof tinggiPermukaanPeta === 'function' ? tinggiPermukaanPeta : null;
  const y = yFn ? yFn(x, z) : 0.14;
  return Math.max(0.12, (typeof y === 'number' && Number.isFinite(y)) ? y : 0.14);
}

// Jalan menuju titik dengan kolisi 3D; kembalikan jarak tersisa.
function _jalanKruKonst(aktor, tx, tz, step, waktu, animJalan = 'jalan', kecepatan = 2.6) {
  if (!aktor || !aktor.position) return 0;
  const pos = aktor.position;
  const dx = tx - pos.x, dz = tz - pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.28) {
    const maju = Math.min(dist, kecepatan * step);
    let nx = pos.x + (dx / dist) * maju;
    let nz = pos.z + (dz / dist) * maju;
    let ny = _lantaiKonst(nx, nz);
    if (typeof gerakDenganKolisi3D === 'function') {
      const sk = (aktor.scale && aktor.scale.y) || 0.73;
      const r3 = gerakDenganKolisi3D({
        x: pos.x, y: pos.y, z: pos.z, nx, nz, skala: sk,
        pijakanDasar: _lantaiKonst,
        konteks: { abaikanAktor: aktor, rotY: Math.atan2(dx, dz) }
      });
      nx = r3.x; nz = r3.z; ny = Math.max(ny, r3.lantaiY || 0);
    }
    pos.set(nx, ny, nz);
    if (aktor.rotation) {
      aktor.rotation.y += _sudutRenov(aktor.rotation.y, Math.atan2(dx, dz)) * Math.min(1, step * 9);
    }
    if (typeof animasikan === 'function') animasikan(aktor, animJalan, waktu, step);
  }
  return Math.hypot(tx - pos.x, tz - pos.z);
}

function _hadapKruKonst(aktor, tx, tz, step) {
  if (aktor && aktor.rotation && aktor.position) {
    const target = Math.atan2(tx - aktor.position.x, tz - aktor.position.z);
    aktor.rotation.y += _sudutRenov(aktor.rotation.y, target) * Math.min(1, step * 8);
  }
}

// Beban yang dipeluk saat mengangkut: karung semen, tumpukan bata, atau
// puing hangus — bentuknya beda agar jenis angkutan terbaca dari jauh.
function _aturBebanKru(aktor, tampil, jenis = 'puing') {
  if (!aktor) return;
  aktor.userData = aktor.userData || {};
  if (tampil && aktor.userData._bebanKonst && aktor.userData._bebanJenis !== jenis) {
    if (aktor.userData._bebanKonst.parent) aktor.userData._bebanKonst.parent.remove(aktor.userData._bebanKonst);
    aktor.userData._bebanKonst = null;
  }
  if (tampil && !aktor.userData._bebanKonst && _markasKonst.THREE) {
    const T = _markasKonst.THREE;
    const grup = new T.Group();
    if (jenis === 'karung') {
      const karung = new T.Mesh(
        new T.SphereGeometry(0.36, 10, 8),
        new T.MeshLambertMaterial({ color: 0xe7e5e4 })
      );
      karung.scale.set(1.15, 0.62, 0.85);
      grup.add(karung);
      const label = new T.Mesh(
        new T.BoxGeometry(0.44, 0.06, 0.32),
        new T.MeshLambertMaterial({ color: 0xd97706 })
      );
      label.position.y = 0.20;
      grup.add(label);
    } else {
      const bahanBata = new T.MeshLambertMaterial({ color: jenis === 'bata' ? 0x9a3412 : 0xb45309 });
      const bahanAbu = new T.MeshLambertMaterial({ color: 0x78716c });
      for (let baris = 0; baris < 3; baris++) {
        for (let kolom = 0; kolom < 2; kolom++) {
          const bata = new T.Mesh(new T.BoxGeometry(0.30, 0.11, 0.16), baris === 1 ? bahanAbu : bahanBata);
          bata.position.set((kolom - 0.5) * 0.32 + (baris % 2) * 0.05, (baris - 1) * 0.12, 0);
          if (jenis === 'puing') bata.rotation.z = (baris - 1) * 0.18;
          grup.add(bata);
        }
      }
    }
    grup.position.set(0, 0.92, 0.42);
    grup.rotation.x = -0.12;
    aktor.add(grup);
    aktor.userData._bebanKonst = grup;
    aktor.userData._bebanJenis = jenis;
  }
  if (aktor.userData._bebanKonst) aktor.userData._bebanKonst.visible = !!tampil;
}

function _resetSiagaKantor() {
  for (const ak of _markasKonst.kru) {
    _aturBebanKru(ak, false);
    _pasangAlatTukang(ak, _markasKonst.THREE, null);
  }
  _siagaKonst.fase = 'briefing';
  _siagaKonst.timer = 0;
}

// Siklus siaga di kantor: briefing -> perawatan molen -> istirahat -> briefing.
// Semua titik di pelataran kantor (148,104); tidak ada situs di lahan kosong.
function _perbaruiSiagaKantor(step, waktu, opsi = {}) {
  const kru = _markasKonst.kru;
  const truk = _markasKonst.trukMolen;
  if (!kru.length) return false;
  const pemainPakaiMolen = Boolean(truk && opsi.kendaraanPemain && opsi.kendaraanPemain === truk);
  _siagaKonst.timer += step;
  const fase = _siagaKonst.fase;
  const durasi = fase === 'briefing' ? 18 : (fase === 'perawatan' ? 26 : 16);
  // Titik perawatan dihitung dari posisi+rotasi molen SEBENARNYA (lokal
  // truk: +Z kabin, -Z buritan talang cor) sehingga kru selalu berdiri
  // di samping & menghadap bagian yang diperiksa — drum, talang cor,
  // roda depan — bukan menghadap ruang kosong di titik parkir statis.
  // Bila molen dipindah pemain jauh dari kantor, perawatan dilewati
  // (kru briefing di standby) agar tidak berjalan menyeberangi kota.
  const parkir = _markasKonst.posParkir;
  const trukDekatKantor = Boolean(truk && truk.position &&
    _jarakXZ(truk.position.x, truk.position.z, parkir.x, parkir.z) < 8);
  const titikRawatLokal = [
    // Kencangkan baut/cek drum dengan kunci pas dari sisi kanan drum.
    { berdiri: [1.95, -0.6], hadap: [0.4, -0.6], anim: 'renovasi_bangunan', alat: 'kunciPas', tahap: 'perbaiki_struktur' },
    // Sekop sisa beton di bawah ujung talang cor buritan.
    { berdiri: [1.05, -4.55], hadap: [0, -4.15], anim: 'aduk_semen', alat: 'sekopKubur', tahap: 'bersihkan_puing' },
    // Ketuk/cek roda depan kiri dengan palu.
    { berdiri: [-1.95, 2.24], hadap: [-1.04, 2.24], anim: 'renovasi_bangunan', alat: 'paluTukang', tahap: 'perbaiki_struktur' }
  ];
  const titikRawat = trukDekatKantor ? titikRawatLokal.map(t => {
    const b = _titikLokalKeDunia(truk, t.berdiri[0], 0, t.berdiri[1]);
    const h = _titikLokalKeDunia(truk, t.hadap[0], 0, t.hadap[1]);
    return { x: b.x, z: b.z, hadapX: h.x, hadapZ: h.z, anim: t.anim, alat: t.alat, tahap: t.tahap };
  }) : [];
  for (let i = 0; i < kru.length; i++) {
    const ak = kru[i];
    const stP = _markasKonst.posStandby[i] || _markasKonst.posStandby[0];
    if (fase === 'perawatan' && !pemainPakaiMolen && titikRawat.length) {
      const t = titikRawat[i % titikRawat.length];
      _aturBebanKru(ak, false);
      _pasangAlatTukang(ak, _markasKonst.THREE, t.alat);
      ak.userData._tahapRenovasi = t.tahap;
      if (_jalanMenghindariTruk(ak, t.x, t.z, step, waktu + i, 'jalan', 3.4, truk) < 0.4) {
        // Terkunci menghadap bagian molen yang dirawat selama bekerja.
        if (ak.rotation) ak.rotation.y = Math.atan2(t.hadapX - ak.position.x, t.hadapZ - ak.position.z);
        _aturPeganganAlatTukang(ak, t.anim, waktu + i * 1.9);
        if (typeof animasikan === 'function') animasikan(ak, t.anim, waktu + i * 1.9, step);
      } else if (typeof lepasTargetTangan === 'function') {
        lepasTargetTangan(ak, 'tukang_bangunan');
      }
    } else if (fase === 'istirahat') {
      _aturBebanKru(ak, false);
      _pasangAlatTukang(ak, _markasKonst.THREE, null);
      if (_jalanKruKonst(ak, stP.x, stP.z, step, waktu + i, 'jalan') < 0.4) {
        _hadapKruKonst(ak, stP.x, stP.z + 4, step);
        if (typeof animasikan === 'function') animasikan(ak, 'istirahat_tukang', waktu + i * 2.3, step);
      }
    } else {
      // Briefing siaga menghadap papan kantor, siap laporan kebakaran.
      _aturBebanKru(ak, false);
      _pasangAlatTukang(ak, _markasKonst.THREE, null);
      if (_jalanKruKonst(ak, stP.x, stP.z, step, waktu + i, 'jalan') < 0.4) {
        _hadapKruKonst(ak, 148, 104, step);
        if (typeof animasikan === 'function') animasikan(ak, 'siaga_tukang', waktu + i * 1.7, step);
      }
    }
  }
  // Drum molen diputar perlahan saat perawatan agar adukan tidak mengeras.
  if (fase === 'perawatan' && truk && !pemainPakaiMolen && typeof putarRodaMobil === 'function') {
    putarRodaMobil(truk, 0, 0, { kecepatan: 0, aktif: true, lampuAktif: false, sedangCor: false });
  }
  if (_siagaKonst.timer > durasi) {
    _siagaKonst.timer = 0;
    _siagaKonst.fase = fase === 'briefing' ? 'perawatan' : (fase === 'perawatan' ? 'istirahat' : 'briefing');
  }
  return true;
}

// ============================================================================
// LOOP MANDOR KANTOR KONSTRUKSI
// Mandor dibuat bangunan/kantor_tukang_bangunan.js di ruang kantor dan
// TIDAK dikirim ke daftarkanMarkasKonstruksi (hanya kru lapangan), juga
// tidak masuk entitasDunia sehingga tetap anak grup bangunan. Dari file
// ini ia diakses dengan: (a) konfig.mandor bila kelak dikirim pemanggil,
// atau (b) pencarian malas di grupDunia berdasarkan nama persis
// 'Mandor Kantor Konstruksi', lalu di-reparent ke grupDunia dengan
// transform dunia dipertahankan (sama seperti kru lapangan) dan
// didaftarkan ke _setAktorTukangBangunan agar loop NPC generik tidak
// menimpanya dengan animasi kerja_kantor diam di tempat.
// Loop terlihat: cek blueprint di meja gambar -> briefing kru di
// pelataran -> inspeksi drum molen -> cek material gudang -> blueprint.
// ============================================================================

const _mandorKonst = {
  fase: 'blueprint', // blueprint|briefing|inspeksi_molen|cek_material
  mode: 'kerja', // kerja|jalan
  timer: 0,
  rute: [],
  idxRute: 0
};

function _transformDuniaSederhana(obj) {
  let x = 0, y = 0, z = 0, rotY = 0;
  let cur = obj;
  const rantai = [];
  while (cur) { rantai.push(cur); cur = cur.parent; }
  for (let i = rantai.length - 1; i >= 0; i--) {
    const n = rantai[i];
    const p = n.position || { x: 0, y: 0, z: 0 };
    const c = Math.cos(rotY), s = Math.sin(rotY);
    x += p.x * c + p.z * s;
    z += -p.x * s + p.z * c;
    y += p.y || 0;
    rotY += (n.rotation && n.rotation.y) || 0;
  }
  return { x, y, z, rotY };
}

function _cariMandorKonst(step) {
  if (_markasKonst.mandor) return _markasKonst.mandor;
  _markasKonst.cariMandorTimer -= step;
  if (_markasKonst.cariMandorTimer > 0) return null;
  _markasKonst.cariMandorTimer = 1.5;
  const akar = _markasKonst.grupDunia;
  if (!akar) return null;
  // Saat daftarkanMarkasKonstruksi dipanggil, grup bangunan belum masuk
  // grupDunia; pencarian malas ini menemukannya beberapa frame kemudian.
  const tumpukan = [akar];
  let diperiksa = 0;
  while (tumpukan.length && diperiksa < 30000) {
    const node = tumpukan.pop();
    diperiksa += 1;
    if (!node) continue;
    if (node.userData && node.userData.nama === 'Mandor Kantor Konstruksi') {
      const tr = _transformDuniaSederhana(node);
      if (node.parent && node.parent !== akar && typeof node.parent.remove === 'function') {
        node.parent.remove(node);
        node.position.set(tr.x, tr.y, tr.z);
        if (node.rotation) node.rotation.y = tr.rotY;
        if (typeof akar.add === 'function') akar.add(node);
      }
      _markasKonst.mandor = node;
      _setAktorTukangBangunan.add(node);
      return node;
    }
    if (Array.isArray(node.children)) {
      for (let i = node.children.length - 1; i >= 0; i--) tumpukan.push(node.children[i]);
    }
  }
  return null;
}

// Titik berhenti mandor (koordinat dunia; kantor di 148,104, pintu kantor
// x=142.6, gerbang gudang x=151.7, meja gambar 145.6/100.4, palet semen
// gudang 155.2/100.4). Rute masuk memakai waypoint lewat pintu/gerbang
// agar tidak menembus dinding/sekat.
function _tujuanMandorKonst(fase, opsi = {}) {
  const truk = _markasKonst.trukMolen;
  if (fase === 'briefing') {
    return {
      rute: [
        { x: 145.6, z: 103.8 }, { x: 142.6, z: 106.5 },
        { x: 142.6, z: 111.5 }, { x: 143.6, z: 114.4 }
      ],
      hadapX: 145.5, hadapZ: 117.1, anim: 'siaga_tukang', durasi: 12
    };
  }
  if (fase === 'inspeksi_molen') {
    const parkir = _markasKonst.posParkir;
    const trukDekat = Boolean(truk && truk.position &&
      _jarakXZ(truk.position.x, truk.position.z, parkir.x, parkir.z) < 8 &&
      !(opsi.kendaraanPemain && opsi.kendaraanPemain === truk));
    if (!trukDekat) return null; // molen pergi/dipakai pemain: lewati inspeksi
    const berdiri = _titikLokalKeDunia(truk, -1.95, 0, -0.6);
    const hadap = _titikLokalKeDunia(truk, 0, 0, -0.6);
    return {
      rute: [{ x: berdiri.x, z: berdiri.z }],
      hadapX: hadap.x, hadapZ: hadap.z, anim: 'kerja_kantor', durasi: 10
    };
  }
  if (fase === 'cek_material') {
    return {
      rute: [
        { x: 141.8, z: 111.4 }, { x: 148.5, z: 111.6 }, { x: 151.7, z: 111.5 }, { x: 151.7, z: 106.0 },
        { x: 154.2, z: 103.2 }, { x: 155.2, z: 102.3 }
      ],
      hadapX: 155.2, hadapZ: 100.4, anim: 'kerja_kantor', durasi: 12
    };
  }
  return { // blueprint
    rute: [
      { x: 154.2, z: 103.2 }, { x: 151.7, z: 106.0 }, { x: 151.7, z: 111.5 },
      { x: 142.6, z: 111.5 }, { x: 142.6, z: 106.5 },
      { x: 145.6, z: 103.8 }, { x: 145.6, z: 101.9 }
    ],
    hadapX: 145.6, hadapZ: 100.4, anim: 'kerja_kantor', durasi: 14
  };
}

function _perbaruiMandorKonst(step, waktu, opsi = {}) {
  const mandor = _cariMandorKonst(step);
  if (!mandor || !mandor.position) return false;
  if (typeof apakahAktorTakBerdayaPertarungan === 'function' && apakahAktorTakBerdayaPertarungan(mandor)) return true;
  mandor.visible = true;
  _pasangAlatTukang(mandor, _markasKonst.THREE, 'clipboardMedis');
  const urutan = ['blueprint', 'briefing', 'inspeksi_molen', 'cek_material'];
  let tujuan = _tujuanMandorKonst(_mandorKonst.fase, opsi);
  if (!tujuan) { // fase tak bisa dijalankan sekarang (molen pergi): lanjut berikutnya
    _mandorKonst.fase = urutan[(urutan.indexOf(_mandorKonst.fase) + 1) % urutan.length];
    _mandorKonst.mode = 'jalan';
    _mandorKonst.rute = [];
    _mandorKonst.idxRute = 0;
    tujuan = _tujuanMandorKonst(_mandorKonst.fase, opsi);
    if (!tujuan) return true;
  }
  if (_mandorKonst.mode === 'jalan') {
    if (!_mandorKonst.rute.length) {
      _mandorKonst.rute = tujuan.rute;
      _mandorKonst.idxRute = 0;
    }
    const titik = _mandorKonst.rute[_mandorKonst.idxRute];
    if (!titik) {
      _mandorKonst.mode = 'kerja';
      _mandorKonst.timer = 0;
      return true;
    }
    mandor.userData._gerakAktif = 'jalan';
    if (typeof lepasTargetTangan === 'function') lepasTargetTangan(mandor, 'tukang_bangunan');
    if (_jalanKruKonst(mandor, titik.x, titik.z, step, waktu, 'jalan', 2.7) < 0.4) {
      _mandorKonst.idxRute += 1;
      if (_mandorKonst.idxRute >= _mandorKonst.rute.length) {
        _mandorKonst.mode = 'kerja';
        _mandorKonst.timer = 0;
        _mandorKonst.rute = [];
        _mandorKonst.idxRute = 0;
      }
    }
    return true;
  }
  // Mode kerja di titik berhenti: posisi terkunci, menghadap objek kerja
  // (meja blueprint / kru briefing / drum molen / palet material).
  const akhir = tujuan.rute[tujuan.rute.length - 1];
  if (_jarakXZ(mandor.position.x, mandor.position.z, akhir.x, akhir.z) > 1.2) {
    _mandorKonst.mode = 'jalan';
    _mandorKonst.rute = [];
    _mandorKonst.idxRute = 0;
    return true;
  }
  mandor.position.x = akhir.x;
  mandor.position.z = akhir.z;
  mandor.position.y = _lantaiKonst(akhir.x, akhir.z);
  if (mandor.rotation) {
    mandor.rotation.y = Math.atan2(tujuan.hadapX - akhir.x, tujuan.hadapZ - akhir.z);
  }
  mandor.userData._gerakAktif = tujuan.anim;
  _aturPeganganAlatTukang(mandor, tujuan.anim, waktu);
  if (typeof animasikan === 'function') animasikan(mandor, tujuan.anim, waktu, step);
  _mandorKonst.timer += step;
  if (_mandorKonst.timer >= tujuan.durasi) {
    _mandorKonst.timer = 0;
    _mandorKonst.fase = urutan[(urutan.indexOf(_mandorKonst.fase) + 1) % urutan.length];
    _mandorKonst.mode = 'jalan';
    _mandorKonst.rute = [];
    _mandorKonst.idxRute = 0;
  }
  return true;
}
