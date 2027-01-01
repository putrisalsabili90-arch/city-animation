// Skenario Pengelolaan Sampah, Kebersihan Jalan & Pencegahan Banjir
// (sistem/skenario/pengelolaan_sampah.js)
daftarSkenarioTambahan('pengelolaanSampah', {
  id: 'skenario_pengelolaan_sampah_dan_banjir',
  nama: 'Pengelolaan Sampah, Petugas Kebersihan & Pencegahan Banjir',
  lokasi: 'TPA Sampah',
  fileModul: 'sistem/skenario/pengelolaan_sampah.js',
  fileSistem: 'sistem/pengelolaan_sampah.js',
  peranTerlibat: ['penyapu_jalan', 'penarik_sampah', 'pengelola_sampah', 'warga_kota'],
  waktuAktif: ['pagi', 'siang', 'sore'],
  lokasiPos: ['Warung', 'Pasar', 'Pusat kota', 'TPA Sampah', 'Pabrik Daur Ulang', 'Insinerator Sampah'],
  jadwalFase: {
    pagi: 'sapu_bahu_jalan_dan_angkut_gerobak',
    siang: 'pilah_daur_ulang_dan_insinerator',
    sore: 'bersihkan_tumpukan_sampah_dan_selokan'
  },
  animasiUtama: [
    'menyapu_jalan',
    'dorong_gerobak_sampah',
    'buang_sampah_benar',
    'buang_sampah_sembarangan',
    'kelola_sampah_tpst'
  ],
  reaksiHujan: {
    fase: 'waspada_sumbatan_banjir',
    label: 'Saat hujan turun dan sampah menyumbat selokan/sungai, air meluap banjir; petugas mempercepat pembersihan hingga air surut.'
  }
});

