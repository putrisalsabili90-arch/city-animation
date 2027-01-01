// Skenario Pedagang Keliling Seluruh Peta (sistem/skenario/pedagang_keliling.js)
// Mengatur Tukang Bakso, Tukang Mie Ayam, Tukang Cuanki (pikulan), & Tukang Es Krim
// berjalan kaki membawa dagangan berkeliling acak ke seluruh penjuru peta.
daftarSkenarioTambahan('pedagangKeliling', {
  id: 'skenario_pedagang_keliling_peta',
  nama: 'Pedagang Keliling (Bakso, Mie Ayam, Cuanki, Es Krim)',
  lokasi: 'Pasar',
  fileModul: 'sistem/skenario/pedagang_keliling.js',
  fileSistem: 'sistem/pedagang_keliling.js',
  peranTerlibat: ['tukang_bakso', 'tukang_mie_ayam', 'tukang_cuanki', 'tukang_es_krim'],
  waktuAktif: ['pagi', 'siang', 'sore', 'malam'],
  lokasiPos: ['Warung', 'Pasar', 'Barbershop', 'Supermarket', 'Pusat kota', 'Perumahan', 'Sekolah', 'Taman bermain', 'Pantai', 'Danau'],
  jadwalFase: {
    pagi: 'dorong_dan_pikul_keliling_perumahan',
    siang: 'melayani_pasar_sekolah_dan_pusat_kota',
    sore: 'berkeliling_taman_danau_pantai',
    malam: 'jualan_sore_malam_lalu_keliling_kota'
  },
  animasiUtama: [
    'dorong_gerobak_bakso',
    'racik_bakso',
    'dorong_gerobak_mie_ayam',
    'racik_mie_ayam',
    'pikul_cuanki_jalan',
    'layani_cuanki',
    'dorong_gerobak_es_krim',
    'sajikan_es_krim'
  ],
  reaksiHujan: {
    fase: 'tetap_berkeliling_pelan',
    label: 'Pedagang keliling tetap berjalan pelan mencari pembeli sambil sesekali berteduh/berhenti melayani.'
  }
});

