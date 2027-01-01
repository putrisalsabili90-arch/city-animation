// ============================================================================
// SISTEM PENGELOLAAN SAMPAH & PENYEBAB BANJIR (sistem/sampah.js)
// Tahap 1: Pondasi state sampah jalanan, sumbatan selokan/sungai, & kalkulasi
// luapan banjir otomatis saat hujan/badai!
// Siap dihubungkan ke selokan seluruh map, TPA, pabrik daur ulang, insinerator,
// truk sampah, dan 3 role pekerja baru pada tahap berikutnya.
// ============================================================================

const STATE_SAMPAH = {
  aktifVisual: false,
  sampahJalanan: 0,      // unit sampah berserakan di jalan / selokan (0 = bersih awal)
  sampahSungai: 0,       // unit sampah menyumbat aliran sungai
  sumbatanPersen: 0,     // 0..100% tingkat sumbatan saluran air & sungai
  daurUlangKg: 0,
  dibakarKg: 0,
  diTpaKg: 0,
  tinggiBanjirAktif: 0,
  banjirPaksa: false
};

function hitungSumbatanSampah() {
  const pct = Math.min(100, Math.round((STATE_SAMPAH.sampahSungai * 6.5) + (STATE_SAMPAH.sampahJalanan * 1.8)));
  STATE_SAMPAH.sumbatanPersen = Math.max(0, pct);
  return STATE_SAMPAH.sumbatanPersen;
}

function tambahSampah(lokasi = 'jalan', jumlah = 1) {
  if (lokasi === 'sungai' || lokasi === 'selokan') STATE_SAMPAH.sampahSungai += Math.max(0, jumlah);
  else STATE_SAMPAH.sampahJalanan += Math.max(0, jumlah);
  STATE_SAMPAH.aktifVisual = true;
  return hitungSumbatanSampah();
}

function bersihkanSampah(lokasi = 'semua', jumlah = 2, tujuan = 'tpa') {
  const angkut = Math.max(0, jumlah);
  if (lokasi === 'sungai' || lokasi === 'selokan' || lokasi === 'semua') {
    STATE_SAMPAH.sampahSungai = Math.max(0, STATE_SAMPAH.sampahSungai - angkut);
  }
  if (lokasi === 'jalan' || lokasi === 'semua') {
    STATE_SAMPAH.sampahJalanan = Math.max(0, STATE_SAMPAH.sampahJalanan - angkut);
  }
  if (tujuan === 'daur_ulang') STATE_SAMPAH.daurUlangKg += angkut * 4;
  else if (tujuan === 'bakar') STATE_SAMPAH.dibakarKg += angkut * 4;
  else STATE_SAMPAH.diTpaKg += angkut * 4;
  return hitungSumbatanSampah();
}

function hitungTinggiBanjirSaatIni(cuacaId = 'cerah') {
  const preset = (typeof ATURAN_CUACA !== 'undefined' && ATURAN_CUACA[cuacaId]) ? ATURAN_CUACA[cuacaId] : null;
  const banjirDasar = preset ? (preset.banjirDasar || 0) : 0;
  const adaHujan = preset ? Boolean(preset.hujan) : false;
  const faktorSumbatan = STATE_SAMPAH.sumbatanPersen / 100;
  // Saat hujan + sungai/selokan tersumbat sampah -> air meluap naik nyata di atas tebing!
  const luapanSampah = adaHujan ? (faktorSumbatan * 2.15 * (preset.intensitasHujan || 1.0)) : (faktorSumbatan * 0.35);
  const target = Math.min(3.4, banjirDasar + luapanSampah);
  return target;
}

function toggleModeSampah(paksa) {
  STATE_SAMPAH.aktifVisual = typeof paksa === 'boolean' ? paksa : !STATE_SAMPAH.aktifVisual;
  if (STATE_SAMPAH.aktifVisual) {
    STATE_SAMPAH.sampahJalanan = Math.max(STATE_SAMPAH.sampahJalanan, 18);
    STATE_SAMPAH.sampahSungai = Math.max(STATE_SAMPAH.sampahSungai, 14);
  } else {
    STATE_SAMPAH.sampahJalanan = 0;
    STATE_SAMPAH.sampahSungai = 0;
  }
  return { aktif: STATE_SAMPAH.aktifVisual, sumbatan: hitungSumbatanSampah() };
}

function ambilRingkasanSampah() {
  return {
    aktif: STATE_SAMPAH.aktifVisual,
    jalan: STATE_SAMPAH.sampahJalanan,
    sungai: STATE_SAMPAH.sampahSungai,
    sumbatanPersen: hitungSumbatanSampah(),
    tinggiBanjir: Number((STATE_SAMPAH.tinggiBanjirAktif || 0).toFixed(2)),
    daurUlangKg: STATE_SAMPAH.daurUlangKg,
    dibakarKg: STATE_SAMPAH.dibakarKg,
    diTpaKg: STATE_SAMPAH.diTpaKg
  };
}

