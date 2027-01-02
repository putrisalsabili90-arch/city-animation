// ============================================================================
// SISTEM POSE & ANIMASI KARAKTER TERPISAH (folder animasi/)
// Tiap pose dan animasi didaftarkan dari file masing-masing di folder animasi/
// agar rapi, mudah dirawat, dan bebas transisi antar-pose tanpa sisa sudut.
// ============================================================================

const GERAKAN = ['diam', 'jalan', 'lari', 'lambai', 'jongkok', 'tiarap', 'duduk_santai'];
const DAFTAR_ANIMASI = {};

function tambahAnimasi(nama, pembuat) {
  DAFTAR_ANIMASI[nama] = pembuat;
}

function poseNetral(s) {
  if (s.pinggul.position && typeof s.pinggul.position.set === 'function') {
    s.pinggul.position.set(0, 1.0, 0);
  } else if (s.pinggul.position) {
    s.pinggul.position.y = 1.0;
  }
  s.pinggul.rotation.set(0, 0, 0);
  s.badan.rotation.set(0, 0, 0);
  if (s.badan.position) s.badan.position.z = 0; // geser lean gait tidak bocor ke pose lain
  if (s.dada && s.dada.rotation) s.dada.rotation.set(0, 0, 0);
  if (s.leher && s.leher.rotation) s.leher.rotation.set(0, 0, 0);
  s.kepala.rotation.set(0, 0, 0);
  for (const [l, sisi] of [[s.lenganKiri, 1], [s.lenganKanan, -1]]) {
    if (l.selangka && l.selangka.rotation) l.selangka.rotation.set(0, 0, 0);
    l.bahu.rotation.set(0, 0, sisi * 0.04);
    l.siku.rotation.set(0, 0, 0);
    if (l.telapak && l.telapak.rotation) l.telapak.rotation.set(0, 0, 0);
  }
  for (const k of [s.kakiKiri, s.kakiKanan]) {
    k.paha.rotation.set(0, 0, 0);
    k.lutut.rotation.set(0, 0, 0);
    if (k.pergelanganKaki && k.pergelanganKaki.rotation) k.pergelanganKaki.rotation.set(0, 0, 0);
    if (k.jariKaki && k.jariKaki.rotation) k.jariKaki.rotation.set(0, 0, 0);
  }
}

// Pose tugas berdiri/jongkok: banyak pose menurunkan pinggul +
// menekuk lutut tanpa kompensasi pergelangan, sehingga pergelangan
// kaki di bawah tanah (tebar_paku -0,18, periksa_medis -0,08,
// layani_cuanki -0,06; simulasi FK audit Tahap 2) dan ujung sepatu
// menunduk tembus tanah. Tanam kaki terpusat: ratakan pergelangan
// terhadap betis dan angkat pinggul seperlunya agar pergelangan
// terendah tepat 0,11 (sol menyentuh tanah). Pose duduk/kendaraan/
// tiarap/jatuh/hantu/air/gait (di-IK gerak_natural) dikecualikan.
const _POSE_TANPA_TANAM = /^(diam|lambai|jalan|lari|kabur|mendaki|olahraga|terborgol_jalan|pikul|dorong|gotong|giring|angkat_tandu|angkat_sampah_jalan|duduk|masuk_|keluar_|naik_|turunkan_ramp|ceo_|belajar|tiarap|jatuh|terkapar|kena_pukul|pukul|tendang|injak|hantu|berenang|mengambang|berselancar|berjemur|korban|pasien|shalat|dzikir|memancing|strike|duduk_ngopi|minum|dayung|kemudi|rappelling|parasut|jetpack|lompat|senam|bermain|panik|siaga_|jaga_|antri_|ngobrol_|tandu|blankar)/;
function _tanamPergelanganTugas(s, gerak) {
  if (!gerak || _POSE_TANPA_TANAM.test(gerak)) return;
  if (!s.pinggul || !s.pinggul.position || !s.kakiKiri || !s.kakiKanan) return;
  const rotPinggul = s.pinggul.rotation ? (s.pinggul.rotation.x || 0) : 0;
  let ankleTerendah = Infinity;
  for (const k of [s.kakiKiri, s.kakiKanan]) {
    if (!k.paha || !k.lutut) return;
    const a1 = rotPinggul + (k.paha.rotation.x || 0);
    const a2 = a1 + (k.lutut.rotation.x || 0);
    // Pangkal paha 0,05 di bawah pinggul; ruas paha 0,44, betis 0,40.
    const ankleY = s.pinggul.position.y - 0.05 - 0.44 * Math.cos(a1) - 0.40 * Math.cos(a2);
    if (ankleY < ankleTerendah) ankleTerendah = ankleY;
    if (k.pergelanganKaki && k.pergelanganKaki.rotation) {
      k.pergelanganKaki.rotation.x = Math.max(-0.9, Math.min(0.9, -a2));
    }
    if (k.jariKaki && k.jariKaki.rotation) k.jariKaki.rotation.x = 0;
  }
  if (Number.isFinite(ankleTerendah) && ankleTerendah < 0.11) {
    s.pinggul.position.y += Math.min(0.40, 0.11 - ankleTerendah);
  }
}

function animasikan(karakter, gerak, t, dtHalus) {
  const s = karakter && karakter.userData && karakter.userData.sendi;
  if (!s) return;
  // t non-finite/undefined membuat ratusan kanal pose NaN (audit ekosistem):
  // sanitasi di pintu masuk, objek parameter (jetpack) diteruskan apa adanya.
  if (typeof t !== 'object' || t === null) t = Number.isFinite(t) ? t : 0;
  if (typeof karakter.userData.perbaruiTaliNeon === 'function') {
    karakter.userData.perbaruiTaliNeon(Number.isFinite(t) ? t : 0, gerak);
  }
  if (gerak !== 'smartphone' && gerak !== 'menelepon' && karakter.userData) {
    if (karakter.userData.alatSmartphone) karakter.userData.alatSmartphone.visible = false;
    karakter.userData._sedangPakaiSmartphone = null;
  }
  const pakaiHalus = typeof dtHalus === 'number' && Number.isFinite(dtHalus) && dtHalus > 0 && typeof tangkapPoseSendi === 'function' && typeof paduPoseHalus === 'function';
  poseNetral(s);
  const pembuat = DAFTAR_ANIMASI[gerak] || DAFTAR_ANIMASI.diam;
  if (typeof pembuat === 'function') pembuat(s, t, karakter);
  _tanamPergelanganTugas(s, gerak);
  // Lapisan gerak natural terpusat (gait jarak, foot locking, lean, dll.)
  if (typeof gerakNaturalSebelum === 'function') gerakNaturalSebelum(karakter, gerak, t, dtHalus);
  if (pakaiHalus) {
    const target = tangkapPoseSendi(s);
    paduPoseHalus(karakter, target, dtHalus, gerak || 'diam');
  } else if (typeof resetPoseHalus === 'function') {
    resetPoseHalus(karakter);
  }
  // IK kaki/tangan + inertialization + active ragdoll setelah penghalusan
  if (typeof gerakNaturalSesudah === 'function') gerakNaturalSesudah(karakter, gerak);
}
