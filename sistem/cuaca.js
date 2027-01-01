// ============================================================================
// SISTEM CUACA & MUSIM ATMOSFER (sistem/cuaca.js)
// Mengelola 9 kondisi cuaca & musim lengkap:
// Cerah, Hujan, Berkabut, Badai, Angin Topan, Banjir, Pelangi, Salju, Musim Gugur.
// Awan otomatis berubah hitam pekat saat hujan/badai/topan/banjir.
// ============================================================================

const DAFTAR_CUACA = ['cerah', 'hujan', 'berkabut', 'badai', 'topan', 'banjir', 'pelangi', 'salju', 'gugur'];

const ATURAN_CUACA = {
  cerah: {
    id: 'cerah', nama: 'Cerah',
    pengaliHemi: 1.0, pengaliMatahari: 1.0, pengaliIsi: 1.0, pengaliKabut: 1.0,
    pengaliLampuKendaraan: 1.0, pengaliBerkas: 1.0,
    campurLangit: 0, warnaLangitHujan: null, warnaLangitMalam: null, warnaHemiHujan: null,
    tutupAwan: 0.44, awanHitam: 0.0, kuatAngin: 0.13,
    hujan: false, intensitasHujan: 0, petir: false, topan: false,
    pelangi: false, salju: false, gugur: false, banjirDasar: 0,
    tintRumput: 0xffffff, tintLangit: null
  },
  hujan: {
    id: 'hujan', nama: 'Hujan',
    pengaliHemi: 0.62, pengaliMatahari: 0.28, pengaliIsi: 0.90, pengaliKabut: 2.8,
    pengaliLampuKendaraan: 1.45, pengaliBerkas: 1.35,
    campurLangit: 0.78, warnaLangitHujan: 0x3b4654, warnaLangitMalam: 0x0b1220, warnaHemiHujan: 0x7d8ea1,
    tutupAwan: 0.94, awanHitam: 0.92, kuatAngin: 0.36,
    hujan: true, intensitasHujan: 1.0, petir: false, topan: false,
    pelangi: false, salju: false, gugur: false, banjirDasar: 0.0,
    tintRumput: 0xbecbd6, tintLangit: 0x384350
  },
  berkabut: {
    id: 'berkabut', nama: 'Berkabut',
    pengaliHemi: 0.85, pengaliMatahari: 0.35, pengaliIsi: 1.05, pengaliKabut: 6.2,
    pengaliLampuKendaraan: 1.55, pengaliBerkas: 1.60,
    campurLangit: 0.72, warnaLangitHujan: 0xaab6c2, warnaLangitMalam: 0x1c2736, warnaHemiHujan: 0xcbd5e1,
    tutupAwan: 0.82, awanHitam: 0.35, kuatAngin: 0.08,
    hujan: false, intensitasHujan: 0, petir: false, topan: false,
    pelangi: false, salju: false, gugur: false, banjirDasar: 0,
    tintRumput: 0xd0d8de, tintLangit: 0xa2aeb8
  },
  badai: {
    id: 'badai', nama: 'Badai',
    pengaliHemi: 0.42, pengaliMatahari: 0.14, pengaliIsi: 0.75, pengaliKabut: 4.0,
    pengaliLampuKendaraan: 1.80, pengaliBerkas: 1.65,
    campurLangit: 0.90, warnaLangitHujan: 0x1e252e, warnaLangitMalam: 0x070b14, warnaHemiHujan: 0x4b5868,
    tutupAwan: 0.99, awanHitam: 0.98, kuatAngin: 0.78,
    hujan: true, intensitasHujan: 1.65, petir: true, topan: false,
    pelangi: false, salju: false, gugur: false, banjirDasar: 0.65,
    tintRumput: 0x8d9aa6, tintLangit: 0x1b222c
  },
  topan: {
    id: 'topan', nama: 'Angin Topan',
    pengaliHemi: 0.38, pengaliMatahari: 0.12, pengaliIsi: 0.72, pengaliKabut: 4.5,
    pengaliLampuKendaraan: 1.85, pengaliBerkas: 1.65,
    campurLangit: 0.92, warnaLangitHujan: 0x1a222b, warnaLangitMalam: 0x060912, warnaHemiHujan: 0x45515e,
    tutupAwan: 1.0, awanHitam: 1.0, kuatAngin: 1.25,
    hujan: true, intensitasHujan: 1.4, petir: true, topan: true,
    pelangi: false, salju: false, gugur: false, banjirDasar: 0.45,
    tintRumput: 0x86929c, tintLangit: 0x182028
  },
  banjir: {
    id: 'banjir', nama: 'Banjir',
    pengaliHemi: 0.56, pengaliMatahari: 0.24, pengaliIsi: 0.85, pengaliKabut: 3.1,
    pengaliLampuKendaraan: 1.55, pengaliBerkas: 1.40,
    campurLangit: 0.84, warnaLangitHujan: 0x313c48, warnaLangitMalam: 0x0a101d, warnaHemiHujan: 0x6f8092,
    tutupAwan: 0.97, awanHitam: 0.95, kuatAngin: 0.46,
    hujan: true, intensitasHujan: 1.3, petir: false, topan: false,
    pelangi: false, salju: false, gugur: false, banjirDasar: 2.35,
    tintRumput: 0xa6b8c4, tintLangit: 0x2d3742
  },
  pelangi: {
    id: 'pelangi', nama: 'Pelangi',
    pengaliHemi: 1.04, pengaliMatahari: 0.94, pengaliIsi: 1.06, pengaliKabut: 1.25,
    pengaliLampuKendaraan: 1.0, pengaliBerkas: 1.0,
    campurLangit: 0.14, warnaLangitHujan: 0x7cbde6, warnaLangitMalam: 0x162b4d, warnaHemiHujan: 0xe6f4ff,
    tutupAwan: 0.56, awanHitam: 0.12, kuatAngin: 0.16,
    hujan: false, intensitasHujan: 0, petir: false, topan: false,
    pelangi: true, salju: false, gugur: false, banjirDasar: 0,
    tintRumput: 0xf4fff4, tintLangit: null
  },
  salju: {
    id: 'salju', nama: 'Salju',
    pengaliHemi: 0.96, pengaliMatahari: 0.55, pengaliIsi: 1.12, pengaliKabut: 2.9,
    pengaliLampuKendaraan: 1.30, pengaliBerkas: 1.25,
    campurLangit: 0.68, warnaLangitHujan: 0xcbd5e1, warnaLangitMalam: 0x1c2b45, warnaHemiHujan: 0xe2e8f0,
    tutupAwan: 0.88, awanHitam: 0.25, kuatAngin: 0.24,
    hujan: false, intensitasHujan: 0, petir: false, topan: false,
    pelangi: false, salju: true, gugur: false, banjirDasar: 0,
    tintRumput: 0xe6eff7, tintLangit: 0xc5d2df
  },
  gugur: {
    id: 'gugur', nama: 'Musim Gugur',
    pengaliHemi: 0.92, pengaliMatahari: 0.86, pengaliIsi: 1.02, pengaliKabut: 1.65,
    pengaliLampuKendaraan: 1.12, pengaliBerkas: 1.10,
    campurLangit: 0.34, warnaLangitHujan: 0xe0a26a, warnaLangitMalam: 0x1f2238, warnaHemiHujan: 0xffd7b0,
    tutupAwan: 0.52, awanHitam: 0.10, kuatAngin: 0.30,
    hujan: false, intensitasHujan: 0, petir: false, topan: false,
    pelangi: false, salju: false, gugur: true, banjirDasar: 0,
    tintRumput: 0xd9a862, tintLangit: 0xdca06a
  }
};

function _campurHex(hexA, hexB, t) {
  const f = Math.max(0, Math.min(1, t));
  const rA = (hexA >> 16) & 255, gA = (hexA >> 8) & 255, bA = hexA & 255;
  const rB = (hexB >> 16) & 255, gB = (hexB >> 8) & 255, bB = hexB & 255;
  const r = Math.round(rA + (rB - rA) * f);
  const g = Math.round(gA + (gB - gA) * f);
  const b = Math.round(bA + (bB - bA) * f);
  return (r << 16) | (g << 8) | b;
}

function hitungPaletCuacaWaktu(presetWaktu, presetCuaca) {
  const w = presetWaktu || {};
  const c = presetCuaca || ATURAN_CUACA.cerah;
  const malam = w.id === 'malam' || w.id === 'dini_hari' || Boolean(w.modeGelap);
  const campuran = c.campurLangit || 0;
  const targetLangit = malam && c.warnaLangitMalam ? c.warnaLangitMalam : (c.warnaLangitHujan || w.langitBg);
  const langitBg = campuran > 0 ? _campurHex(w.langitBg, targetLangit, campuran) : w.langitBg;
  const kabutWarna = campuran > 0 ? _campurHex(w.kabutWarna, targetLangit, campuran) : w.kabutWarna;
  const hemiLangit = !malam && campuran > 0 && c.warnaHemiHujan
    ? _campurHex(w.hemiLangit, c.warnaHemiHujan, campuran * 0.65)
    : w.hemiLangit;

  return {
    id: w.id || 'siang',
    nama: w.nama || 'Siang',
    langitBg,
    kabutWarna,
    kabutKepadatan: (w.kabutKepadatan || 0.0007) * (c.pengaliKabut || 1),
    hemiLangit,
    hemiTanah: w.hemiTanah,
    hemiKuat: (w.hemiKuat || 0.6) * (c.pengaliHemi || 1),
    matahariWarna: w.matahariWarna,
    matahariKuat: (w.matahariKuat || 0.85) * (c.pengaliMatahari || 1),
    isiWarna: w.isiWarna,
    isiKuat: (w.isiKuat || 0.16) * (c.pengaliIsi || 1),
    arahMatahari: w.arahMatahari || [22, 46, 28],
    kuatSpotKendaraan: (w.kuatSpotKendaraan || 1.0) * (c.pengaliLampuKendaraan || 1),
    faktorBerkasKendaraan: Math.min(1.15, (w.faktorBerkasKendaraan || 0.2) * (c.pengaliBerkas || 1)),
    lampuOtonomFaktor: w.lampuOtonomFaktor || 0,
    modeGelap: malam,
    cuacaId: c.id || 'cerah',
    awanHitam: c.awanHitam || 0,
    tutupAwan: c.tutupAwan !== undefined ? c.tutupAwan : 0.44
  };
}

function buatSistemCuaca(awal = 'cerah') {
  let cuacaAktif = ATURAN_CUACA[awal] ? awal : 'cerah';

  function atur(nama = 'cerah') {
    if (ATURAN_CUACA[nama]) cuacaAktif = nama;
    return ATURAN_CUACA[cuacaAktif];
  }

  function ambil() {
    return ATURAN_CUACA[cuacaAktif];
  }

  return {
    daftar: DAFTAR_CUACA,
    aturan: ATURAN_CUACA,
    atur,
    ambil,
    id: () => cuacaAktif,
    gabungDenganWaktu: (presetWaktu) => hitungPaletCuacaWaktu(presetWaktu, ATURAN_CUACA[cuacaAktif])
  };
}
