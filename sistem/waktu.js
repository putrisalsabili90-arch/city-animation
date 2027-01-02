// ============================================================================
// SISTEM WAKTU HARI 7 FASE & SIKLUS JAM 24 JAM (sistem/waktu.js)
// Mendukung 7 fase realistis sepanjang hari:
//   1. dini_hari (00:00 - 04:59) : gelap sejuk, bulan turun barat, bintang penuh
//   2. sunrise   (05:00 - 06:29) : fajar jingga-merah muda, matahari terbit timur
//   3. pagi      (06:30 - 10:59) : biru cerah segar, matahari naik timur
//   4. siang     (11:00 - 14:59) : biru langit terik, matahari dekat zenit
//   5. sore      (15:00 - 17:14) : emas hangat, matahari turun barat
//   6. sunset    (17:15 - 18:44) : senja jingga-merah dramatis, bulan mulai muncul
//   7. malam     (18:45 - 23:59) : biru malam berbintang, bulan bersinar tinggi
// ============================================================================

const DAFTAR_WAKTU = ['dini_hari', 'sunrise', 'pagi', 'siang', 'sore', 'sunset', 'malam'];

const ATURAN_WAKTU = {
  dini_hari: {
    id: 'dini_hari',
    nama: 'Dini Hari',
    jamDefault: 3.0,
    jamMulai: 0.0,
    jamSelesai: 5.0,
    langitBg: 0x10203f,
    kabutWarna: 0x1d3358,
    kabutKepadatan: 0.00185,
    hemiLangit: 0x36507e,
    hemiTanah: 0x45301c, // pantulan amber lampu kota: siluet tidak hitam
    hemiKuat: 0.27,
    matahariWarna: 0x9dbdea,
    matahariKuat: 0.27,
    arahMatahari: [-32, 26, -26],
    isiWarna: 0x7a5228, // isi hangat amber dominan
    isiKuat: 0.12,
    kuatSpotKendaraan: 4.8,
    faktorBerkasKendaraan: 0.90,
    modeGelap: true,
    matahariAktif: false,
    bulanAktif: true,
    bintangAktif: true,
    lampuOtonomFaktor: 1.0
  },
  sunrise: {
    id: 'sunrise',
    nama: 'Sunrise',
    jamDefault: 5.75,
    jamMulai: 5.0,
    jamSelesai: 6.5,
    langitBg: 0x7d9fc6,
    kabutWarna: 0xf6c79c,
    kabutKepadatan: 0.0012,
    hemiLangit: 0xd9dcea,
    hemiTanah: 0x3d6338,
    hemiKuat: 0.32,
    matahariWarna: 0xffbe82,
    matahariKuat: 0.82,
    arahMatahari: [54, 11, 18],
    isiWarna: 0x919fd6,
    isiKuat: 0.16,
    kuatSpotKendaraan: 1.65,
    faktorBerkasKendaraan: 0.44,
    modeGelap: false,
    matahariAktif: true,
    bulanAktif: true,
    bintangAktif: false,
    lampuOtonomFaktor: 0.42
  },
  pagi: {
    id: 'pagi',
    nama: 'Pagi',
    jamDefault: 8.5,
    jamMulai: 6.5,
    jamSelesai: 11.0,
    langitBg: 0x87c3ee,
    kabutWarna: 0xd9effc,
    kabutKepadatan: 0.00095,
    hemiLangit: 0xf0f9ff,
    hemiTanah: 0x46783d,
    hemiKuat: 0.34, // toon lembut: pengisi langit, bukan matahari keras
    matahariWarna: 0xffe5b8,
    matahariKuat: 0.92,
    arahMatahari: [40, 26, 26],
    isiWarna: 0x93caf2,
    isiKuat: 0.06,
    kuatSpotKendaraan: 1.1,
    faktorBerkasKendaraan: 0.26,
    modeGelap: false,
    matahariAktif: true,
    bulanAktif: false,
    bintangAktif: false,
    lampuOtonomFaktor: 0
  },
  siang: {
    id: 'siang',
    nama: 'Siang',
    jamDefault: 12.25,
    jamMulai: 11.0,
    jamSelesai: 15.0,
    langitBg: 0x5ea9e8,
    kabutWarna: 0xc7e6f8,
    kabutKepadatan: 0.00065,
    hemiLangit: 0xf4fbff,
    hemiTanah: 0x44753c,
    hemiKuat: 0.36, // toon lembut siang: bayangan lunak, warna tidak washout
    matahariWarna: 0xfff9ee,
    matahariKuat: 0.98,
    arahMatahari: [18, 52, 24],
    isiWarna: 0x9bcff5,
    isiKuat: 0.05,
    kuatSpotKendaraan: 0.65,
    faktorBerkasKendaraan: 0.10,
    modeGelap: false,
    matahariAktif: true,
    bulanAktif: false,
    bintangAktif: false,
    lampuOtonomFaktor: 0
  },
  sore: {
    id: 'sore',
    nama: 'Sore',
    jamDefault: 16.0,
    jamMulai: 15.0,
    jamSelesai: 17.25,
    langitBg: 0x74a3cc,
    kabutWarna: 0xf7d3a2,
    kabutKepadatan: 0.00105,
    hemiLangit: 0xffe2be,
    hemiTanah: 0x3a5c36,
    hemiKuat: 0.38,
    matahariWarna: 0xffcb8f,
    matahariKuat: 0.84,
    arahMatahari: [-44, 18, 24],
    isiWarna: 0x7ca7e0,
    isiKuat: 0.16,
    kuatSpotKendaraan: 2.2,
    faktorBerkasKendaraan: 0.46,
    modeGelap: false,
    matahariAktif: true,
    bulanAktif: false,
    bintangAktif: false,
    lampuOtonomFaktor: 0.56
  },
  sunset: {
    id: 'sunset',
    nama: 'Sunset',
    jamDefault: 17.9,
    jamMulai: 17.25,
    jamSelesai: 18.75,
    langitBg: 0x55639f,
    kabutWarna: 0xf2a26e,
    kabutKepadatan: 0.00135,
    hemiLangit: 0xc7b3c4,
    hemiTanah: 0x2d4430,
    hemiKuat: 0.30,
    matahariWarna: 0xff9a58,
    matahariKuat: 0.86,
    arahMatahari: [-58, 9, 16],
    isiWarna: 0x6c6fa8,
    isiKuat: 0.16,
    kuatSpotKendaraan: 3.4,
    faktorBerkasKendaraan: 0.72,
    modeGelap: false,
    matahariAktif: true,
    bulanAktif: true,
    bintangAktif: false,
    lampuOtonomFaktor: 0.80
  },
  malam: {
    id: 'malam',
    nama: 'Malam',
    jamDefault: 21.25,
    jamMulai: 18.75,
    jamSelesai: 24.0,
    langitBg: 0x14294e,
    kabutWarna: 0x213a63,
    kabutKepadatan: 0.0016,
    hemiLangit: 0x3d5a8a,
    hemiTanah: 0x4a2f18, // pantulan amber lampu kota: siluet tidak hitam
    hemiKuat: 0.30,
    matahariWarna: 0xaecdf5,
    matahariKuat: 0.30,
    arahMatahari: [-26, 38, -24],
    isiWarna: 0x8a5a30, // isi hangat amber dominan
    isiKuat: 0.14,
    kuatSpotKendaraan: 4.8,
    faktorBerkasKendaraan: 0.88,
    modeGelap: true,
    matahariAktif: false,
    bulanAktif: true,
    bintangAktif: true,
    lampuOtonomFaktor: 1.0
  }
};

function tentukanFaseDariJam(jamDesimal = 12.25) {
  const jam = ((Number(jamDesimal) || 0) % 24 + 24) % 24;
  for (let i = 0; i < DAFTAR_WAKTU.length; i++) {
    const id = DAFTAR_WAKTU[i];
    const a = ATURAN_WAKTU[id];
    if (jam >= a.jamMulai && jam < a.jamSelesai) return id;
  }
  return 'malam';
}

function formatJamWIB(jamDesimal = 12.25) {
  const jam = ((Number(jamDesimal) || 0) % 24 + 24) % 24;
  const h = Math.floor(jam);
  const m = Math.floor((jam - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} WIB`;
}

// Deteksi gelap otomatis: faktor 0 (terang) .. 1 (gelap) dari elevasi
// matahari + cuaca. Dipakai lampu kendaraan NPC, senter pejalan kaki,
// lampu jalan/interior. Histeresis lewat ambang gelap 0.45.
const STATUS_GELAP_OTOMATIS = { faktor: 0, gelap: false, jam: 12.25, fase: 'siang', elevasiMatahari: 78 };
function deteksiGelapOtomatis(jamDesimal = 12.25, opsi = {}) {
  let elev = null;
  if (typeof hitungPosisiMatahari === 'function') {
    try { elev = hitungPosisiMatahari(jamDesimal).elevasiDerajat; } catch (_) {}
  }
  if (elev === null || !Number.isFinite(elev)) {
    const jam = ((Number(jamDesimal) || 0) % 24 + 24) % 24;
    elev = Math.sin(((jam - 5.25) / 13.2) * Math.PI) * 78;
  }
  const t = Math.max(0, Math.min(1, (20 - elev) / 26)); // 20° mulai redup (senja lampu menyala), -6° gelap penuh
  let faktor = t * t * (3 - 2 * t);
  if (opsi.hujan) faktor = Math.min(1, faktor + 0.38);
  if (opsi.cuaca === 'badai' || opsi.cuaca === 'topan') faktor = Math.min(1, faktor + 0.25);
  return { faktor, gelap: faktor > 0.45, elevasiMatahari: elev };
}
function perbaruiDeteksiGelap(jamDesimal, opsi = {}) {
  const d = deteksiGelapOtomatis(jamDesimal, opsi);
  STATUS_GELAP_OTOMATIS.faktor = d.faktor;
  STATUS_GELAP_OTOMATIS.gelap = d.gelap;
  STATUS_GELAP_OTOMATIS.jam = jamDesimal;
  STATUS_GELAP_OTOMATIS.fase = opsi.fase || tentukanFaseDariJam(jamDesimal);
  STATUS_GELAP_OTOMATIS.elevasiMatahari = d.elevasiMatahari;
  return STATUS_GELAP_OTOMATIS;
}

function buatSistemWaktu(awal = 'siang') {
  let waktuAktif = ATURAN_WAKTU[awal] ? awal : 'siang';
  let jamAktif = ATURAN_WAKTU[waktuAktif].jamDefault;
  let siklusOtomatis = false;
  let kecepatanJamPerDetik = 0.25; // 1 jam simulasi tiap 4 detik saat Auto 24j dinyalakan

  function atur(nama = 'siang') {
    if (ATURAN_WAKTU[nama]) {
      waktuAktif = nama;
      jamAktif = ATURAN_WAKTU[nama].jamDefault;
    }
    return ATURAN_WAKTU[waktuAktif];
  }

  function aturJam(jamBaru = 12.25) {
    jamAktif = ((Number(jamBaru) || 0) % 24 + 24) % 24;
    waktuAktif = tentukanFaseDariJam(jamAktif);
    return { jam: jamAktif, fase: waktuAktif, preset: ATURAN_WAKTU[waktuAktif], teksJam: formatJamWIB(jamAktif) };
  }

  function maju(dt = 0, kecepatan = null) {
    if (!siklusOtomatis) return { jam: jamAktif, fase: waktuAktif, preset: ATURAN_WAKTU[waktuAktif] };
    const kec = typeof kecepatan === 'number' ? kecepatan : kecepatanJamPerDetik;
    return aturJam(jamAktif + Math.max(0, dt || 0) * kec);
  }

  function aturSiklusOtomatis(aktif, kecepatan = null) {
    siklusOtomatis = Boolean(aktif);
    if (typeof kecepatan === 'number' && kecepatan > 0) kecepatanJamPerDetik = kecepatan;
    return siklusOtomatis;
  }

  function ambil() {
    return ATURAN_WAKTU[waktuAktif];
  }

  return {
    daftar: DAFTAR_WAKTU,
    aturan: ATURAN_WAKTU,
    atur,
    aturJam,
    maju,
    aturSiklusOtomatis,
    apakahOtomatis: () => siklusOtomatis,
    ambilJam: () => jamAktif,
    ambilFormatJam: () => formatJamWIB(jamAktif),
    ambil,
    id: () => waktuAktif
  };
}
