// Fondasi bangunan P3-P6. Tiap bangunan didaftarkan dari folder bangunan/.
// Semua pintu menghadap +Z (ke arah jalan raya selatan masing-masing).
const TERBANGUN = {};
// Tapak bangunan [x, z, lebar, dalam]: tokoh tidak bisa menembusnya
const RINTANGAN = [];
// Penghalang pintu dinamis: { x, z, w, d, aktif }
const RINTANGAN_PINTU = [];
const DAFTAR_PINTU = [];
const AKTOR_BANGUNAN = [];
const DAFTAR_TERNAK = [];
const DAFTAR_KENDARAAN = [];
const RENCANA = [];
const PEMBUAT_BANGUNAN = {};
const DAFTAR_BANGUNAN = [];
const GRUP_BANGUNAN_PETA = {};
let MODE_PINTU_GLOBAL = 'otomatis'; // 'otomatis' | 'buka' | 'tutup'

const TINGGI_UNIT_DEFAULT = {
  rumah: 5.5,
  warung: 3.6,
  lapak: 3.2,
  barbershop: 4.2,
  rumahSakit: 13.0,
  kelas: 4.8,
  tiangBendera: 9.0,
  polisi: 7.0,
  posRonda: 4.2,
  tambalBan: 3.4,
  kantorPom: 4.1,
  pompa: 2.2,
  pabrik: 9.5
};

function tambahUnit(jenis, x, z, w, d, opsi = {}) {
  RENCANA.push({ jenis, x, z, w, d, ...opsi });
  if (!opsi.tembus) {
    const tKotak = opsi.t || opsi.tinggiDinding || TINGGI_UNIT_DEFAULT[jenis] || 6.5;
    RINTANGAN.push([x, z, w, d, { punya3D: true }]);
    if (typeof tambahKolisi3D === 'function') {
      tambahKolisi3D(x, 0, z, w, tKotak, d, { kategori: tKotak <= 2.5 && w <= 2 ? 'objek' : 'bangunan' });
    }
  }
}

// Ruangan berdinding dengan celah pintu di sisi depan (+Z) agar bisa dimasuki
function tambahRuangan(jenis, x, z, w, d, opsi = {}) {
  const tebal = opsi.tebalDinding || 0.4;
  const lebarPintu = opsi.lebarPintu || 4.8;
  const tinggiDinding = opsi.tinggiDinding || 7.2;
  const tinggiPintu = opsi.tinggiPintu || 4.6;
  const meta = { punya3D: true };
  if (typeof tambahAreaRuangan === 'function') {
    tambahAreaRuangan({ nama: opsi.namaRuangan || jenis, x, z, w, d, tinggiPlafon: tinggiDinding, tebalDinding: tebal });
  }
  tambahUnit(jenis, x, z, w, d, { tembus: true, tebalDinding: tebal, lebarPintu, tinggiDinding, tinggiPintu, ...opsi });

  // Rintangan 2D (untuk rute/pijakan) + Kolisi 3D (untuk lompat, atap, dan objek bertingkat)
  RINTANGAN.push([x, z - d / 2 + tebal / 2, w, tebal, meta]); // belakang
  if (typeof tambahKolisi3D === 'function') {
    tambahKolisi3D(x, 0, z - d / 2 + tebal / 2, w, tinggiDinding, tebal);
    tambahKolisi3D(x, tinggiPintu, z + d / 2 - tebal / 2, lebarPintu, tinggiDinding - tinggiPintu, tebal); // ambang atas pintu
    tambahKolisi3D(x, tinggiDinding - 0.15, z, w + 0.4, 1.5, d + 0.4); // atap bangunan
  }
  for (const s of [-1, 1]) {
    const zSamping = d - 2 * tebal - 0.02;
    RINTANGAN.push([x + s * (w / 2 - tebal / 2), z, tebal, zSamping, meta]); // kiri & kanan
    if (typeof tambahKolisi3D === 'function') {
      tambahKolisi3D(x + s * (w / 2 - tebal / 2), 0, z, tebal, tinggiDinding, zSamping);
    }
    const segDepan = (w - lebarPintu) / 2;
    if (segDepan > 0.2) {
      const xd = x + s * (lebarPintu / 2 + segDepan / 2);
      RINTANGAN.push([xd, z + d / 2 - tebal / 2, segDepan, tebal, meta]);
      if (typeof tambahKolisi3D === 'function') {
        tambahKolisi3D(xd, 0, z + d / 2 - tebal / 2, segDepan, tinggiDinding, tebal);
      }
    }
  }
}

// Garasi terbuka di depan: hanya dinding belakang, samping, atap, & meja kerja yang menghalangi (punya kolisi 3D penuh)
function tambahGarasi(jenis, x, z, w, d, opsi = {}) {
  tambahUnit(jenis, x, z, w, d, { tembus: true, ...opsi });
  const meta = { punya3D: true };
  RINTANGAN.push([x, z - d / 2 + 0.2, w, 0.4, meta]);
  for (const s of [-1, 1]) RINTANGAN.push([x + s * (w / 2 - 0.2), z + 0.25, 0.4, d - 0.55, meta]);
  if (typeof tambahKolisi3D === 'function') {
    tambahKolisi3D(x, 0, z - d / 2 + 0.2, w, 4.5, 0.45, { kategori: 'bangunan' });
    for (const s of [-1, 1]) {
      tambahKolisi3D(x + s * (w / 2 - 0.2), 0, z + 0.25, 0.45, 4.5, d - 0.5, { kategori: 'bangunan' });
    }
    tambahKolisi3D(x, 4.42, z, w + 0.6, 0.42, d + 0.8, { kategori: 'bangunan' }); // atap garasi
    tambahKolisi3D(x - w / 2 + 2.4, 0, z - d / 2 + 0.9, 3.0, 1.0, 0.8, { kategori: 'objek' }); // meja kerja
  }
}

function tambahBangunan({ nama, tinggiPapan, jenis, buat, pembuat, rencana }) {
  if (nama && tinggiPapan) TERBANGUN[nama] = tinggiPapan;
  if (jenis && buat) PEMBUAT_BANGUNAN[jenis] = buat;
  if (pembuat) Object.assign(PEMBUAT_BANGUNAN, pembuat);
  const awal = RENCANA.length;
  if (typeof rencana === 'function') {
    rencana({
      tambahUnit,
      tambahRuangan,
      tambahGarasi,
      rintangan: RINTANGAN,
      tambahKolisi3D: typeof tambahKolisi3D === 'function' ? tambahKolisi3D : () => {}
    });
  }
  const unitTambahan = RENCANA.slice(awal);
  if (nama && unitTambahan.length > 0) {
    for (const u of unitTambahan) u._namaBangunan = nama;
    const id = jenis || nama.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const idx = DAFTAR_BANGUNAN.findIndex(item => item.nama === nama);
    const data = { id, nama, tinggiPapan: tinggiPapan || 12, jenis: jenis || unitTambahan[0].jenis, unit: unitTambahan };
    if (idx >= 0) DAFTAR_BANGUNAN[idx] = data;
    else DAFTAR_BANGUNAN.push(data);
  }
}

function aturModePintu(mode) {
  MODE_PINTU_GLOBAL = (mode === 'buka' || mode === 'tutup') ? mode : 'otomatis';
  for (const p of DAFTAR_PINTU) p.mode = MODE_PINTU_GLOBAL;
}

function perbaruiBangunan(dt, posisiKarakter, waktu = 0, opsiSensor = {}) {
  // Lampu statis peran (lentera lapak pasar dsb.): auto deteksi gelap terpusat
  if (typeof perbaruiLampuStatis === 'function') perbaruiLampuStatis(dt);
  for (const p of DAFTAR_PINTU) {
    let target = 0;
    if (p.mode === 'buka') target = 1;
    else if (p.mode === 'tutup') target = 0;
    else {
      let adaDekat = false;
      const cekTitik = (px, pz, batas) => {
        if (Math.hypot(px - p.xDunia, pz - p.zDunia) < batas) adaDekat = true;
      };
      const batasPintu = p.terbuka ? 7.5 : 6.5;
      if (posisiKarakter) cekTitik(posisiKarakter.x, posisiKarakter.z, batasPintu);
      if (!adaDekat && typeof DAFTAR_UNIT_MEDIS !== 'undefined') {
        for (const u of DAFTAR_UNIT_MEDIS) {
          if (!u.misi) continue;
          if (u.resepsionis && u.resepsionis.position) cekTitik(u.resepsionis.position.x, u.resepsionis.position.z, batasPintu);
          if (u.blankar && u.blankar.position) cekTitik(u.blankar.position.x, u.blankar.position.z, batasPintu);
          if (u.tandu && u.tandu.position) cekTitik(u.tandu.position.x, u.tandu.position.z, batasPintu);
          for (const tm of (u.timMedis || [])) {
            if (tm && tm.position) cekTitik(tm.position.x, tm.position.z, batasPintu);
          }
        }
      }
      if (!adaDekat && typeof DAFTAR_TARGET_PERTARUNGAN !== 'undefined') {
        for (const tg of DAFTAR_TARGET_PERTARUNGAN) {
          if (tg && tg.status === 'sembuh_pulang' && tg.posisiDunia) {
            cekTitik(tg.posisiDunia.x, tg.posisiDunia.z, batasPintu);
          }
        }
      }
      if (!adaDekat && typeof DAFTAR_NPC_AI !== 'undefined') {
        for (const nAi of DAFTAR_NPC_AI) {
          const kAi = nAi && nAi.karakter;
          if (kAi && kAi.position && typeof kAi.position.x === 'number') {
            cekTitik(kAi.position.x, kAi.position.z, batasPintu);
          }
        }
      }
      if (!adaDekat && typeof DAFTAR_UNIT_POLISI_AI !== 'undefined') {
        for (const up of DAFTAR_UNIT_POLISI_AI) {
          if (up.polisi && up.polisi.position && typeof up.polisi.position.x === 'number') cekTitik(up.polisi.position.x, up.polisi.position.z, batasPintu);
          if (up.penjahat && up.penjahat.position && typeof up.penjahat.position.x === 'number') cekTitik(up.penjahat.position.x, up.penjahat.position.z, batasPintu);
        }
      }
      if (!adaDekat && typeof DAFTAR_HANSIP_AI !== 'undefined') {
        for (const uh of DAFTAR_HANSIP_AI) {
          if (uh.hansip && uh.hansip.position && typeof uh.hansip.position.x === 'number') cekTitik(uh.hansip.position.x, uh.hansip.position.z, batasPintu);
        }
      }
      if (!adaDekat && typeof DAFTAR_POLISI_LALULINTAS !== 'undefined') {
        for (const upl of DAFTAR_POLISI_LALULINTAS) {
          if (upl && upl.polisi && upl.polisi.position && typeof upl.polisi.position.x === 'number') {
            cekTitik(upl.polisi.position.x, upl.polisi.position.z, batasPintu);
          }
        }
      }
      const daftarTrPintu = (typeof globalThis !== 'undefined' && Array.isArray(globalThis.DAFTAR_KENDARAAN_TRAFFIC_AI))
        ? globalThis.DAFTAR_KENDARAAN_TRAFFIC_AI
        : (typeof DAFTAR_KENDARAAN_TRAFFIC_AI !== 'undefined' ? DAFTAR_KENDARAAN_TRAFFIC_AI : null);
      if (!adaDekat && daftarTrPintu) {
        for (const et of daftarTrPintu) {
          if (et && et.pengemudi && et.pengemudi.position && typeof et.pengemudi.position.x === 'number' &&
              (et._pengemudiTurun || et.status === 'menunggu_di_kantor_polisi' || et.status === 'lapor_polisi_lalulintas' || et.status === 'menuju_kantor_polisi')) {
            cekTitik(et.pengemudi.position.x, et.pengemudi.position.z, batasPintu);
          }
        }
      }
      if (!adaDekat && typeof DAFTAR_EVAKUASI_API !== 'undefined') {
        for (const evA of DAFTAR_EVAKUASI_API) {
          if (evA && evA.aktor && evA.aktor.position) {
            const pInd = evA.aktor.parent && evA.aktor.parent.position ? evA.aktor.parent.position : { x: 0, z: 0 };
            cekTitik(pInd.x + evA.aktor.position.x, pInd.z + evA.aktor.position.z, batasPintu);
          }
        }
      }
      if (!adaDekat && typeof SISTEM_PEMAKAMAN !== 'undefined' && SISTEM_PEMAKAMAN.aktif && p.nama === 'Pintu Ruang Jenazah RS') {
        if (SISTEM_PEMAKAMAN.fase === 'keluarga_jemput_rs') adaDekat = true;
      }
      target = adaDekat ? 1 : 0;
    }
    p.terbuka = target > 0.5;
    const langkah = Math.min(1, dt * 3.5);
    p.progres += (target - p.progres) * langkah;
    if (p.progres < 0.005 && target === 0) p.progres = 0;
    if (p.progres > 0.995 && target === 1) p.progres = 1;

    if (p.jenisGerak === 'geser') {
      const lebarDaun = p.lebar / 2;
      if (p.daunKiri) p.daunKiri.position.x = -lebarDaun / 2 - p.progres * p.geserMax;
      if (p.daunKanan) p.daunKanan.position.x = lebarDaun / 2 + p.progres * p.geserMax;
    } else if (p.jenisGerak === 'putar') {
      if (p.daunKiri) p.daunKiri.rotation.y = -p.progres * (Math.PI * 0.52);
      if (p.daunKanan) p.daunKanan.rotation.y = p.progres * (Math.PI * 0.52);
    }
    if (p.lampu && p.lampu.material && p.lampu.material.color) {
      p.lampu.material.color.setHex(p.progres > 0.4 ? 0x38c96b : 0xe0483e);
    }
    if (p.blok) p.blok.aktif = p.progres < 0.65;
  }

  const modeHematBgn = typeof ATURAN_LOD !== 'undefined' && ATURAN_LOD.presetAktif === 'performa' && dt < 0.08 && Boolean(posisiKarakter);
  perbaruiBangunan._tick = ((perbaruiBangunan._tick || 0) + 1) | 0;
  const jalankanZonaJauh = (kunci, zx, zz, batasJarak) => {
    if (!modeHematBgn) return dt;
    const dx = (posisiKarakter.x || 0) - zx;
    const dz = (posisiKarakter.z || 0) - zz;
    if (dx * dx + dz * dz <= batasJarak * batasJarak) return dt;
    const mapAk = perbaruiBangunan._akumZona || (perbaruiBangunan._akumZona = {});
    mapAk[kunci] = (mapAk[kunci] || 0) + dt;
    if (perbaruiBangunan._tick % 5 !== 0) return 0;
    const dtOut = Math.min(0.1, mapAk[kunci]);
    mapAk[kunci] = 0;
    return dtOut;
  };

  if (typeof perbaruiSensor === 'function') {
    perbaruiSensor(dt, { posisiKarakter, ...opsiSensor });
  }
  const dukaPause = typeof apakahAktivitasNPCDipauseDuka === 'function' && apakahAktivitasNPCDipauseDuka();
  if (!dukaPause && typeof perbaruiSistemPantai === 'function') {
    const dtPantai = jalankanZonaJauh('pantai', -255, 295, 130);
    if (dtPantai > 0) perbaruiSistemPantai(dtPantai, waktu, opsiSensor);
  }
  if (!dukaPause && typeof perbaruiSistemDanau === 'function') {
    const dtDanau = jalankanZonaJauh('danau', -240, 190, 130);
    if (dtDanau > 0) perbaruiSistemDanau(dtDanau, waktu, opsiSensor);
  }
  if (typeof perbaruiSistemHantu === 'function') {
    const dtHantu = jalankanZonaJauh('hantu', -295, -110, 130);
    if (dtHantu > 0) perbaruiSistemHantu(dtHantu, waktu, opsiSensor);
  }
  if (!dukaPause && typeof perbaruiSistemMasjid === 'function') {
    const dtMasjid = jalankanZonaJauh('masjid', -112, -94, 110);
    if (dtMasjid > 0) {
      perbaruiSistemMasjid(dtMasjid, waktu, {
        pemain: opsiSensor && opsiSensor.pemain,
        waktuHari: opsiSensor && opsiSensor.waktuHari,
        cuaca: opsiSensor && opsiSensor.cuaca
      });
    }
  }
  if (!dukaPause && typeof perbaruiAktorAlam === 'function') {
    const dtAlam = modeHematBgn ? ((perbaruiBangunan._tick % 3 === 0) ? Math.min(0.1, dt * 3) : 0) : dt;
    if (dtAlam > 0) perbaruiAktorAlam(dtAlam, waktu, opsiSensor || {});
  }
  // Animasi hidup hewan ternak (bernapas, merumput/angguk kepala, kibas ekor, kedip telinga!)
  if (DAFTAR_TERNAK.length) {
    for (let it = 0; it < DAFTAR_TERNAK.length; it++) {
      const trn = DAFTAR_TERNAK[it];
      const an = trn && trn.userData && trn.userData.animTernak;
      if (!an) continue;
      if (posisiKarakter && trn.parent && trn.parent.position) {
        const dxT = (trn.parent.position.x + (trn.position ? trn.position.x : 0)) - posisiKarakter.x;
        const dzT = (trn.parent.position.z + (trn.position ? trn.position.z : 0)) - posisiKarakter.z;
        if (dxT * dxT + dzT * dzT > 160 * 160) continue;
      }
      const f = an.fase || 0;
      // 1. Napas halus pada badan (scale Y & rise)
      const nafas = Math.sin(waktu * 1.9 + f);
      if (an.badanGrup && an.badanGrup.scale) {
        an.badanGrup.scale.y = 1.0 + nafas * 0.024;
        if (an.baseBadanY !== undefined) an.badanGrup.position.y = an.baseBadanY + nafas * 0.008;
      }
      // 2. Kepala mengangguk merumput / menoleh kiri-kanan organik
      if (an.kepalaGrup && an.kepalaGrup.rotation) {
        const siklusRumput = Math.max(0, Math.sin(waktu * 0.42 + f * 1.3));
        const tunduk = an.jenis === 'sapi' ? 0.36 : 0.42;
        an.kepalaGrup.rotation.x = siklusRumput * tunduk + Math.sin(waktu * 3.1 + f) * (siklusRumput > 0.3 ? 0.06 : 0.02);
        an.kepalaGrup.rotation.y = Math.sin(waktu * 0.72 + f * 0.9) * (siklusRumput > 0.4 ? 0.08 : 0.26);
      }
      // 3. Kibas ekor berirama mengusir lalat
      if (an.ekorGrup && an.ekorGrup.rotation) {
        const lajuEkor = an.jenis === 'kambing' ? 4.4 : 2.8;
        an.ekorGrup.rotation.z = Math.sin(waktu * lajuEkor + f) * (an.jenis === 'kambing' ? 0.28 : 0.24);
        an.ekorGrup.rotation.x = Math.sin(waktu * (lajuEkor * 0.5) + f) * 0.08;
      }
      // 4. Telinga lentik berkedut halus (kambing)
      if (Array.isArray(an.telingaArr)) {
        for (let ie = 0; ie < an.telingaArr.length; ie++) {
          const tel = an.telingaArr[ie];
          if (tel && tel.rotation) tel.rotation.z = (ie === 0 ? -1 : 1) * (0.04 + Math.max(0, Math.sin(waktu * 2.7 + f * 2 + ie)) * 0.14);
        }
      }
      // 5. Sedikit pergeseran kaki santai
      if (Array.isArray(an.kakiArr) && an.kakiArr.length === 4) {
        const goyang = Math.sin(waktu * 1.05 + f * 0.7) * 0.05;
        an.kakiArr[0].rotation.x = goyang;
        an.kakiArr[3].rotation.x = -goyang * 0.6;
      }
    }
  }
  if (typeof perbaruiVisibilitasLODKendaraan === 'function' && opsiSensor && Array.isArray(opsiSensor.daftarKendaraan) && opsiSensor.posisiKamera) {
    perbaruiVisibilitasLODKendaraan(opsiSensor.daftarKendaraan, opsiSensor.posisiKamera, {
      kendaraanWajib: opsiSensor.kendaraanAktif || opsiSensor.kendaraanPemain || null,
      overviewPeta: Boolean(opsiSensor.overviewPeta)
    });
  }
  if (typeof perbaruiSistemSPBU === 'function') perbaruiSistemSPBU(dt, waktu);
  if (typeof perbaruiBengkelMobil === 'function') perbaruiBengkelMobil(dt, waktu);
  if (typeof perbaruiBengkelMotor === 'function') perbaruiBengkelMotor(dt, waktu);
  if (typeof perbaruiSistemTambalBan === 'function') perbaruiSistemTambalBan(dt, waktu);
  if (typeof perbaruiTukangParkir === 'function') perbaruiTukangParkir(dt, waktu, opsiSensor || {});
  if (typeof perbaruiSistemKebakaran === 'function') perbaruiSistemKebakaran(dt, waktu, opsiSensor || {});
  if (typeof perbaruiEvakuasiKebakaran === 'function') perbaruiEvakuasiKebakaran(dt, waktu);
  if (typeof perbaruiTukangBangunan === 'function') perbaruiTukangBangunan(dt, waktu, opsiSensor || {});
  if (typeof perbaruiSistemPemakaman === 'function') perbaruiSistemPemakaman(dt, waktu);
  if (typeof perbaruiPengelolaanSampah === 'function') perbaruiPengelolaanSampah(dt, waktu, opsiSensor || {});
  if (typeof perbaruiPedagangKeliling === 'function') perbaruiPedagangKeliling(dt, waktu);
  if (typeof perbaruiAirMancurPlaza === 'function') perbaruiAirMancurPlaza(waktu);
  if (typeof animasikan === 'function') {
    const barberSibuk = typeof ambilStasiunBarberSibuk === 'function'
      ? ambilStasiunBarberSibuk()
      : (typeof ambilStasiunCukurAktif === 'function' ? ambilStasiunCukurAktif() : null);
    const waktuHariAktif = (opsiSensor && opsiSensor.waktuHari) || 'siang';
    const cuacaAktif = (opsiSensor && opsiSensor.cuaca) || 'cerah';
    const posPem = (opsiSensor && opsiSensor.pemain && opsiSensor.pemain.position) || posisiKarakter || null;
    const posKam = (opsiSensor && opsiSensor.posisiKamera) || posPem || null;
    const fokusKar = (opsiSensor && opsiSensor.karakterFokus) || null;
    const konteksAktor = { waktuHari: waktuHariAktif, cuaca: cuacaAktif };
    const adaLodAnim = typeof evaluasiLODAnimasiAktor === 'function';
    const adaLodVis = typeof perbaruiVisibilitasLODAktor === 'function';
    const pemakamanAktifFrame = typeof SISTEM_PEMAKAMAN !== 'undefined' && SISTEM_PEMAKAMAN.aktif;

    for (let idxAk = 0; idxAk < AKTOR_BANGUNAN.length; idxAk++) {
      const aktor = AKTOR_BANGUNAN[idxAk];
      if (!aktor || !aktor.userData) continue;
      if (aktor.userData.hanyaSiang) {
        const tampilSiang = waktuHariAktif !== 'malam' && waktuHariAktif !== 'dini_hari';
        if (aktor.visible !== tampilSiang && !aktor.userData._dikendalikanLOD) aktor.visible = tampilSiang;
        if (!tampilSiang) continue;
      }
      if (posPem && aktor.position) {
        const ind = aktor.parent && aktor.parent.position ? aktor.parent.position : { x: 0, y: 0, z: 0 };
        const wx = ind.x + (aktor.position.x || 0);
        const wy = ind.y + (aktor.position.y || 0);
        const wz = ind.z + (aktor.position.z || 0);
        aktor.userData._jarakPemain = Math.hypot((posPem.x || 0) - wx, (posPem.y || 0) - wy, (posPem.z || 0) - wz);
      }

      const wajibVis = aktor === fokusKar
        || (aktor.userData._jarakPemain !== undefined && aktor.userData._jarakPemain < 14)
        || (pemakamanAktifFrame && typeof apakahAktorPemakaman === 'function' && apakahAktorPemakaman(aktor))
        || (typeof apakahAktorDamkar === 'function' && apakahAktorDamkar(aktor))
        || (typeof apakahAktorSedangBertugasMedis === 'function' && apakahAktorSedangBertugasMedis(aktor));

      // Pastikan SELURUH 154+ aktor mendapat distance culling & outline culling (termasuk AI/Pantai/Danau/Hantu/Masjid/Bengkel!)
      if (adaLodVis && posKam) {
        perbaruiVisibilitasLODAktor(aktor, posKam, { wajibTampil: wajibVis });
      }

      // Senter pejalan kaki NPC: otomatis menyala saat deteksi gelap
      // bila aktor bergerak jalan kaki & dekat pemain. Memakai item
      // senter yang sama seperti karakter utama (sistem/senter.js mode
      // ringan): pose lengan kanan terkunci menyorot ke depan sehingga
      // tidak naik-turun mengikuti ayunan jalan, berkas volumetrik, dan
      // partikel debu dalam kerucut cahaya; tanpa SpotLight per NPC.
      // Tangan kanan yang sedang memegang alat/pegangan tugas (pikulan,
      // sapu, tandu, dsb.) tidak diganggu.
      {
        const _gelap = (typeof STATUS_GELAP_OTOMATIS !== 'undefined') ? STATUS_GELAP_OTOMATIS.faktor : 0;
        const _posKini = aktor.position ? { x: aktor.position.x, z: aktor.position.z } : null;
        let _bergerak = false;
        if (_posKini && aktor.userData._posSenterPrev && dt > 0) {
          _bergerak = Math.hypot(_posKini.x - aktor.userData._posSenterPrev.x, _posKini.z - aktor.userData._posSenterPrev.z) / dt > 0.25;
        }
        if (_posKini) aktor.userData._posSenterPrev = _posKini;
        const _dekat = aktor.userData._jarakPemain === undefined || aktor.userData._jarakPemain < 70;
        // Pemadam punya senter helm sendiri (sistem/kebakaran.js), pedagang
        // lentera gerobak/pikulan, tukang sapu lampu dada: tangan mereka
        // tidak boleh dikunci pose senter generik.
        const _tanganSibuk = aktor.userData.peranPedagangKeliling || aktor.userData.peranKebersihan
          || (typeof apakahAktorDamkar === 'function' && apakahAktorDamkar(aktor))
          || (aktor.userData.alatTangan && aktor.userData.alatTangan.visible)
          || (aktor.userData.targetTangan && aktor.userData.targetTangan.kanan);
        const _perlu = _gelap > 0.45 && _bergerak && _dekat && aktor.visible !== false
          && !(aktor.userData.hanyaSiang) && !aktor.userData.pemainUtama && !_tanganSibuk;
        aktor.userData._senterNpcPerlu = _perlu;
        if (_perlu && !aktor.userData._senterNpc && typeof THREE !== 'undefined'
            && typeof buatItemSenter === 'function'
            && aktor.userData.sendi && aktor.userData.sendi.lenganKanan) {
          aktor.userData._senterNpc = buatItemSenter(THREE, {
            ringan: true, panjangBerkas: 6.5, radiusJauh: 1.45,
            opacityBerkas: 0.30, jumlahPartikel: 60
          });
        }
        if (aktor.userData._senterNpc) {
          aktor.userData._senterNpc.aturNyala(_perlu);
          // Kunci pose sekarang (aktor tugas yang dianimasikan sistemnya
          // sendiri sebelum loop ini) dan sekali lagi sesudah animasikan
          // di bawah untuk aktor generik, agar ayunan jalan tidak menimpa.
          if (_perlu) aktor.userData._senterNpc.perbarui(dt, { pemain: aktor, indukLokal: true });
        }
      }
      if (barberSibuk && barberSibuk.tukangCukur === aktor) continue;
      if (typeof apakahAktorDalamPertarungan === 'function' && apakahAktorDalamPertarungan(aktor)) continue;
      if (typeof apakahAktorSedangBertugasMedis === 'function' && apakahAktorSedangBertugasMedis(aktor)) continue;
      if (typeof apakahAktorDikendalikanAI === 'function' && apakahAktorDikendalikanAI(aktor)) continue;
      if (typeof apakahAktorBertugasPolisi === 'function' && apakahAktorBertugasPolisi(aktor)) continue;
      if (typeof apakahAktorPolisiLaluLintas === 'function' && apakahAktorPolisiLaluLintas(aktor)) continue;
      if (typeof apakahAktorBertugasHansip === 'function' && apakahAktorBertugasHansip(aktor)) continue;
      if (typeof apakahAktorPantai === 'function' && apakahAktorPantai(aktor)) continue;
      if (typeof apakahAktorDanau === 'function' && apakahAktorDanau(aktor)) continue;
      if (typeof apakahAktorHantu === 'function' && apakahAktorHantu(aktor)) continue;
      if (typeof apakahAktorMasjid === 'function' && apakahAktorMasjid(aktor)) continue;
      if (typeof apakahAktorSPBU === 'function' && apakahAktorSPBU(aktor)) continue;
      if (typeof apakahAktorBengkelMobil === 'function' && apakahAktorBengkelMobil(aktor)) continue;
      if (typeof apakahAktorBengkelMotor === 'function' && apakahAktorBengkelMotor(aktor)) continue;
      if (typeof apakahAktorTambalBan === 'function' && apakahAktorTambalBan(aktor)) continue;
      if (typeof apakahAktorTukangParkir === 'function' && apakahAktorTukangParkir(aktor)) continue;
      if (typeof apakahAktorDamkar === 'function' && apakahAktorDamkar(aktor)) continue;
      if (typeof apakahAktorTimSar === 'function' && apakahAktorTimSar(aktor)) continue;
      if (typeof apakahAktorTukangBangunan === 'function' && apakahAktorTukangBangunan(aktor)) continue;
      if (typeof apakahAktorEvakuasiApi === 'function' && apakahAktorEvakuasiApi(aktor)) continue;
      if (typeof apakahAktorPemakaman === 'function' && apakahAktorPemakaman(aktor)) continue;
      if (aktor.userData.peranKebersihan) continue;
      if (aktor.userData.peranPedagangKeliling) continue;
      if (aktor.userData.dikelolaAlam) continue;

      let bolehAnim = true;
      let dtAnim = dt;
      if (adaLodAnim) {
        const stLod = evaluasiLODAnimasiAktor(aktor, dt, {
          posisiKamera: posKam,
          wajibTampil: wajibVis
        });
        bolehAnim = stLod.update;
        dtAnim = stLod.dt;
      }
      if (!bolehAnim) continue;
      let gerakTugas = typeof ambilGerakTugasAktor === 'function' ? ambilGerakTugasAktor(aktor, konteksAktor) : 'diam';
      if (aktor.userData.peranPedagangPasar && typeof perbaruiLoopPedagangPasar === 'function') {
        gerakTugas = perbaruiLoopPedagangPasar(aktor, dtAnim, waktu) || gerakTugas;
      }
      aktor.userData._gerakAktif = gerakTugas;
      animasikan(aktor, gerakTugas, waktu + idxAk * 0.43, dtAnim);
      // Senter NPC: kunci ulang pose lengan kanan sesudah animasi gerak
      // (sama seperti karakter utama) agar tangan stabil tidak naik-turun.
      if (aktor.userData._senterNpc && aktor.userData._senterNpcPerlu) {
        aktor.userData._senterNpc.perbarui(0, { pemain: aktor, indukLokal: true });
      }
    }
  }
}

function buatAlatBangunan(THREE, opsi = {}) {
  const modeEtalase = !!opsi.modeEtalase;
  const simpanan = new Map();
  // Toon shader seperti karakter/cuanki (tangga [150,215,255]): bangunan
  // tidak lagi Lambert yang diubah PBR jadi Standard di peta besar.
  const bahan = w => simpanan.get(w) || simpanan.set(w, buatMaterialToon(THREE, { color: w })).get(w);
  const bahanKaca = (w, opacity = 0.35) => {
    const k = `kaca:${w}:${opacity}`;
    return simpanan.get(k) || simpanan.set(k, buatMaterialToon(THREE, { color: w, transparent: true, opacity, depthWrite: false })).get(k); // kaca tidak menulis depth: hindari artefak sorting
  };
  const geoKotak = new THREE.BoxGeometry(1, 1, 1);

  function benda(i, geo, warna, x, y, z) {
    const o = new THREE.Mesh(geo, bahan(warna));
    o.position.set(x, y, z);
    // Bayangan normal: benda buram menerima bayangan; yang cukup besar
    // juga menjatuhkan bayangan (detail mungil dilewati demi performa).
    o.receiveShadow = true;
    if (geo && typeof geo.computeBoundingSphere === 'function' && !geo.boundingSphere) geo.computeBoundingSphere();
    const rGeo = geo && geo.boundingSphere ? geo.boundingSphere.radius : 0;
    o.castShadow = rGeo >= 0.45; // audit performa: bayangan hanya benda cukup besar
    i.add(o);
    return o;
  }

  function kotak(i, w, h, d, warna, x, y, z) {
    const o = new THREE.Mesh(geoKotak, bahan(warna));
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    o.receiveShadow = true;
    // Lempeng lantai/apron sangat tipis tidak menjatuhkan bayangan;
    // dinding/atap/perabot menjatuhkan bayangan normal ke tanah.
    o.castShadow = h >= 0.60 && Math.max(w, d) >= 0.80;
    i.add(o);
    return o;
  }

  function tulisan(i, teks, lebar, latar, x, y, z) {
    const cw = 1024, ch = 192;
    const maksLebar = cw - 128; // margin aman kiri & kanan agar teks tidak pernah terpotong
    const k = document.createElement('canvas'); k.width = cw; k.height = ch;
    const g = k.getContext('2d');
    g.fillStyle = latar; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#ffffff';
    const isi = String(teks || '');
    let ukuranFont = 104;
    g.font = `bold ${ukuranFont}px system-ui, sans-serif`;
    if (typeof g.measureText === 'function') {
      const m = g.measureText(isi);
      const lebarTeks = m && typeof m.width === 'number' ? m.width : 0;
      if (lebarTeks > maksLebar && lebarTeks > 0) {
        ukuranFont = Math.max(28, Math.floor(ukuranFont * (maksLebar / lebarTeks)));
        g.font = `bold ${ukuranFont}px system-ui, sans-serif`;
      }
    } else {
      const perkiraan = isi.length * ukuranFont * 0.62;
      if (perkiraan > maksLebar) {
        ukuranFont = Math.max(28, Math.floor(ukuranFont * (maksLebar / perkiraan)));
        g.font = `bold ${ukuranFont}px system-ui, sans-serif`;
      }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(isi, cw / 2, ch / 2 + 2, maksLebar);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(lebar, lebar * 3 / 16),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k) }));
    o.position.set(x, y, z);
    o.userData.teksPapan = isi;
    o.userData.ukuranFont = ukuranFont;
    i.add(o);
    return o;
  }

  const warna = { kaca: 0x86c2d6, gelap: 0x33383f, kayu: 0x8a5a37, putih: 0xf2efe6, merah: 0xc0392b, biru: 0x2f6fb3 };

  // Atap pelana: dua bidang miring + lis fascia & bubungan atap (bebas tepi kotak mentah!)
  function atap(i, w, d, y, wAtap) {
    for (const s of [-1, 1]) {
      const bid = kotak(i, w + 0.9, 0.20, d * 0.64, wAtap, 0, y + d * 0.13, s * d * 0.26);
      bid.rotation.x = s * 0.48;
      if(!modeEtalase&&typeof daftarkanAtapTopdown==='function')daftarkanAtapTopdown(bid);
      // Lis fascia gelap tipis di ujung tritisan atap
      const lis = kotak(i, w + 0.96, 0.22, 0.12, warna.gelap, 0, y - d * 0.015, s * d * 0.56);
      if (!modeEtalase) lis.userData.jarakLOD = 210;
    }
    kotak(i, w - 0.1, d * 0.14, d * 0.55, warna.putih, 0, y + d * 0.07, 0);
    // Gevel segitiga ujung pelana (siluet atap tertutup, bukan lempeng melayang)
    if (typeof THREE.Shape === 'function' && typeof THREE.ExtrudeGeometry === 'function') {
      const shG = new THREE.Shape();
      shG.moveTo(-d * 0.5, 0); shG.lineTo(d * 0.5, 0); shG.lineTo(0, d * 0.30); shG.closePath();
      const geoG = new THREE.ExtrudeGeometry(shG, { depth: 0.22, bevelEnabled: false });
      geoG.translate(0, 0, -0.11); geoG.rotateY(Math.PI / 2);
      for (const sx of [-1, 1]) {
        const mg = new THREE.Mesh(geoG, bahan(warna.putih));
        mg.position.set(sx * (w / 2 - 0.12), y - d * 0.02, 0); mg.castShadow = false;
        if (!modeEtalase) mg.userData.jarakLOD = 240;
        i.add(mg);
      }
    }
    // Nok / bubungan puncak atap
    const nok = kotak(i, w + 0.98, 0.18, 0.26, warna.gelap, 0, y + d * 0.29, 0);
    if (!modeEtalase) nok.userData.jarakLOD = 220;
  }

  // Segmen WAJIB bilangan bulat >= 3: segmen pecahan (mis. tertukar urutan
  // argumen dengan posisi) membuat CylinderGeometry degenerat berposisi
  // NaN -> banjir error computeBoundingSphere di console.
  const _segmenAman = (s, bawaan) => {
    const n = Math.floor(Number(s));
    return Number.isFinite(n) && n >= 3 ? n : bawaan;
  };
  const tabung = (i, a, b, t, w, x, y, z, segmen = 8) =>
    benda(i, new THREE.CylinderGeometry(a, b, t, _segmenAman(segmen, 8)), w, x, y, z);

  const silinder = (i, r, t, w, x, y, z, segmen = 8) =>
    tabung(i, r, r, t, w, x, y, z, segmen);

  const kerucut = (i, r, t, w, x, y, z, segmen = 14) =>
    benda(i, new THREE.ConeGeometry(r, t, _segmenAman(segmen, 14)), w, x, y, z);

  // Deret jendela di sisi depan berbingkai 3D, ambang bawah (sill), & palang mullion silang
  const jendela = (g, w, d, y, jarak) => {
    for (let x = -w / 2 + jarak / 2 + 0.4; x < w / 2 - 1; x += jarak) {
      const zJ = d / 2 + 0.04;
      const o = kotak(g, 1.56, 1.36, 0.10, warna.kaca, x, y, zJ);
      if (o.material && o.material.userData) o.material.userData.jenisPBR = 'kaca';
      const sill = kotak(g, 1.82, 0.12, 0.28, warna.putih, x, y - 0.72, zJ + 0.06);
      const top = kotak(g, 1.78, 0.11, 0.22, warna.gelap, x, y + 0.71, zJ + 0.04);
      const mv = kotak(g, 0.07, 1.36, 0.14, warna.gelap, x, y, zJ + 0.03);
      const mh = kotak(g, 1.56, 0.07, 0.14, warna.gelap, x, y, zJ + 0.03);
      if (!modeEtalase) {
        for (const p of [o, sill, top, mv, mh]) p.userData.jarakLOD = 210;
      }
    }
  };

  // Ban
  const roda = (i, r, x, y, z, hadapZ) => {
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.35, 8, 18), bahan(0x1d1f23));
    o.position.set(x, y, z);
    if (!hadapZ) o.rotation.y = Math.PI / 2;
    i.add(o);
    return o;
  };

  // Memanjang ke arah z (memakai model motor/skuter realistis yang bisa dinaiki)
  function motor(i, x, z, wMotor, y = 0.04, jenisProperti = 'motorParkir') {
    if (typeof buatProperti === 'function') {
      const m = buatProperti(jenisProperti, THREE, i, { x, y, z, warna: wMotor, tanpaLOD: true });
      return m;
    }
    for (const s of [-0.75, 0.75]) roda(i, 0.36, x, y + 0.5, z + s);
    kotak(i, 0.42, 0.4, 1.3, wMotor, x, y + 0.8, z);
    kotak(i, 0.36, 0.16, 0.7, warna.gelap, x, y + 1.08, z - 0.25);
    kotak(i, 0.12, 0.8, 0.12, warna.gelap, x, y + 1, z + 0.7).rotation.x = -0.3;
    kotak(i, 0.9, 0.08, 0.08, warna.gelap, x, y + 1.4, z + 0.58);
  }

  function mobil(i, x, y, z, wMobil) {
    if (typeof buatProperti === 'function') {
      const m = buatProperti('mobilParkir', THREE, i, { x, y, z, warna: wMobil, tanpaLOD: true });
      if (m && m.userData && m.userData.kendaraan && y > 0.6) m.userData.kendaraan.tidakKendarai = true;
      return m;
    }
    kotak(i, 2.2, 0.8, 4.2, wMobil, x, y + 0.85, z);
    kotak(i, 2, 0.7, 2.2, warna.kaca, x, y + 1.6, z - 0.2);
    kotak(i, 2.05, 0.14, 1.9, wMobil, x, y + 2, z - 0.2);
    for (const sx of [-1.1, 1.1]) for (const sz of [-1.35, 1.35]) roda(i, 0.34, x + sx, y + 0.5, z + sz);
  }

  function garasi(g, b) {
    kotak(g, b.w - 0.2, 0.05, b.d, 0x8e9094, 0, 0.13, 0);
    kotak(g, b.w, 4.4, 0.4, 0xdcd8cc, 0, 2.2, -b.d / 2 + 0.2);
    for (const s of [-1, 1]) kotak(g, 0.4, 4.4, b.d - 0.5, 0xdcd8cc, s * (b.w / 2 - 0.2), 2.2, 0.25);
    const atapGarasi=kotak(g, b.w + 0.6, 0.35, b.d + 0.8, b.c, 0, 4.6, 0);
    if(!modeEtalase&&typeof daftarkanAtapTopdown==='function')daftarkanAtapTopdown(atapGarasi);
    tulisan(g, b.papan, b.w - 3, '#1d1f23', 0, 5.8, b.d / 2);
    kotak(g, 3, 1, 0.8, warna.kayu, -b.w / 2 + 2.4, 0.5, -b.d / 2 + 0.9); // meja kerja
  }

  function kotakKaca(i, w, h, d, wKaca, opacity, x, y, z) {
    const mk = bahanKaca(wKaca, opacity);
    if (mk && typeof mk === 'object') {
      mk.userData = mk.userData || {};
      mk.userData.jenisPBR = 'kaca';
    }
    const o = new THREE.Mesh(geoKotak, mk);
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    i.add(o);
    return o;
  }

  function daftarPintu(opsiPintu) {
    if (modeEtalase) return null;
    // rotY: pintu dinding samping (daun memanjang sumbu Z) wajib rotY ±90°
    // agar blok kolisi/wireframe tidak terputar 90° dari daunnya; w=lebar
    // lokal, d=tebal lokal. yDunia: dasar pintu di lantai terangkat.
    const yDasarPintu = Number.isFinite(opsiPintu.yDunia) ? opsiPintu.yDunia : 0;
    const blok = {
      x: opsiPintu.xDunia, z: opsiPintu.zDunia, w: opsiPintu.lebar, d: opsiPintu.tebal || 0.6,
      rotY: Number.isFinite(opsiPintu.rotY) ? opsiPintu.rotY : 0,
      yMin: yDasarPintu, yMax: yDasarPintu + (opsiPintu.tinggi || 4.8),
      aktif: MODE_PINTU_GLOBAL !== 'buka'
    };
    RINTANGAN_PINTU.push(blok);
    const entri = {
      nama: opsiPintu.nama || 'Pintu',
      jenisGerak: opsiPintu.jenisGerak || 'geser',
      xDunia: opsiPintu.xDunia,
      zDunia: opsiPintu.zDunia,
      yDunia: yDasarPintu,
      rotY: blok.rotY,
      lebar: opsiPintu.lebar,
      geserMax: opsiPintu.geserMax ?? (opsiPintu.lebar * 0.45),
      daunKiri: opsiPintu.daunKiri || null,
      daunKanan: opsiPintu.daunKanan || null,
      lampu: opsiPintu.lampu || null,
      mode: MODE_PINTU_GLOBAL,
      terbuka: MODE_PINTU_GLOBAL === 'buka',
      progres: MODE_PINTU_GLOBAL === 'buka' ? 1 : 0,
      blok
    };
    for (const ndP of [opsiPintu.daunKiri, opsiPintu.daunKanan, opsiPintu.lampu]) {
      if (ndP) {
        ndP.userData = ndP.userData || {};
        ndP.userData.dinamis = true;
      }
    }
    DAFTAR_PINTU.push(entri);
    return entri;
  }

  function daftarAktor(aktor) {
    if (!modeEtalase && aktor) {
      if (typeof pasangAlatTanganAktor === 'function') pasangAlatTanganAktor(aktor, THREE);
      AKTOR_BANGUNAN.push(aktor);
    }
    return aktor;
  }

  function grupInterior(induk, jarak = 96) {
    const ig = new THREE.Group();
    ig.userData.grupInteriorLOD = true;
    if (!modeEtalase && Number.isFinite(jarak) && jarak > 0) ig.userData.jarakLOD = jarak;
    if (induk) induk.add(ig);
    return ig;
  }

  // --- Hard surface modeling (Tahap 1 bangunan, docs/plan-hard-surface.md) ---
  // Detail menempel di permukaan volume lama: siluet & kolisi tidak berubah,
  // detail kecil ber-LOD dan tidak castShadow demi draw call.
  const _hsLOD = (o, jarak = 180) => { if (!modeEtalase && o) o.userData.jarakLOD = jarak; return o; };
  function bautHS(i, x, y, z, warnaBaut = 0x475569) {
    const b = benda(i, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 6), warnaBaut, x, y, z);
    b.rotation.x = Math.PI / 2; b.castShadow = false;
    return _hsLOD(b, 150);
  }
  // Panel dinding inset: bingkai strip + pelat cekung + baut sudut (fasad +Z)
  function panelHS(i, w, h, warnaPanel, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const warnaBingkai = opsi.warnaBingkai ?? warna.gelap;
    const t = opsi.tebalBingkai || 0.09;
    _hsLOD(kotak(g, w, h, 0.04, warnaPanel, 0, 0, 0)); // pelat cekung
    for (const s of [-1, 1]) {
      _hsLOD(kotak(g, w + t, t, 0.09, warnaBingkai, 0, s * (h / 2 + t / 2 - 0.01), 0.02));
      _hsLOD(kotak(g, t, h, 0.09, warnaBingkai, s * (w / 2 + t / 2 - 0.01), 0, 0.02));
    }
    if (opsi.baut !== false) for (const sx of [-1, 1]) for (const sy of [-1, 1])
      bautHS(g, sx * (w / 2 - 0.09), sy * (h / 2 - 0.09), 0.05);
    if (opsi.seam) _hsLOD(kotak(g, 0.035, h - 0.1, 0.05, warnaBingkai, 0, 0, 0.025)); // seam tengah panel
    return g;
  }
  // Lis/trim horizontal dengan tutup ujung miring (chamfer terbaca cahaya)
  function lisHS(i, w, warnaLis, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const h = opsi.tinggi || 0.14, d = opsi.dalam || 0.16;
    _hsLOD(kotak(g, w, h, d, warnaLis, 0, 0, 0), 210);
    _hsLOD(kotak(g, w, h * 0.45, d * 0.55, opsi.warnaAtas ?? warna.putih, 0, h * 0.72, 0), 210);
    for (const s of [-1, 1]) {
      const cap = kotak(g, 0.16, h, d, warnaLis, s * (w / 2 + 0.05), 0, 0);
      cap.rotation.z = s * 0.6; _hsLOD(cap, 210);
    }
    return g;
  }
  // Ventilasi dinding: bingkai + slat miring berlapis (fasad +Z)
  function ventilasiHS(i, w, h, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const warnaBingkai = opsi.warnaBingkai ?? warna.gelap;
    _hsLOD(kotak(g, w, h, 0.05, 0x1f2937, 0, 0, -0.01)); // rongga gelap
    for (const s of [-1, 1]) {
      _hsLOD(kotak(g, w + 0.12, 0.09, 0.10, warnaBingkai, 0, s * (h / 2 + 0.03), 0.02));
      _hsLOD(kotak(g, 0.09, h, 0.10, warnaBingkai, s * (w / 2 + 0.03), 0, 0.02));
    }
    const n = Math.max(3, Math.round(h / 0.16));
    for (let k = 0; k < n; k++) {
      const slat = kotak(g, w - 0.06, 0.045, 0.13, opsi.warnaSlat ?? 0x64748b, 0, -h / 2 + (k + 0.5) * (h / n), 0.03);
      slat.rotation.x = -0.65; slat.castShadow = false; _hsLOD(slat, 160);
    }
    return g;
  }
  // Bracket L penyangga kanopi/papan: pelat dinding + lengan + diagonal
  function bracketHS(i, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const wB = opsi.warna || warna.gelap, jangkau = opsi.jangkau || 0.85, turun = opsi.turun || 0.7;
    _hsLOD(kotak(g, 0.10, turun + 0.15, 0.07, wB, 0, -turun / 2, 0.03), 170);
    _hsLOD(kotak(g, 0.09, 0.09, jangkau, wB, 0, 0, jangkau / 2), 170);
    const diag = kotak(g, 0.07, Math.hypot(jangkau, turun), 0.07, wB, 0, -turun / 2, jangkau / 2);
    diag.rotation.x = Math.atan2(jangkau, turun); diag.castShadow = false; _hsLOD(diag, 170);
    bautHS(g, 0, -0.08, 0.08); bautHS(g, 0, -turun + 0.05, 0.08);
    return g;
  }
  // Plinth dasar berprofil chamfer dua tingkat (sepanjang fasad +Z)
  function plinthHS(i, w, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); i.add(g);
    const warnaPlinth = opsi.warna || 0x64748b;
    _hsLOD(kotak(g, w, 0.34, 0.20, warnaPlinth, 0, 0.17, 0), 220);
    const chamfer = kotak(g, w, 0.16, 0.16, opsi.warnaAtas ?? 0x94a3b8, 0, 0.40, -0.02);
    chamfer.rotation.x = 0.7; _hsLOD(chamfer, 220);
    return g;
  }


  // --- Hard surface STRUKTURAL (audit screenshot 2027-01-02) ---
  // Bukan panel tempel: mengubah siluet terbaca — sudut bevel oktagonal,
  // cornice bertingkat keliling, atap bertingkat mundur, kolom berkapital,
  // bukaan inset dalam (jamb menonjol + kaca mundur), sirip fasad menonjol,
  // massa chamfer ekstrusi. Semua ber-LOD jauh (siluet) & tanpa castShadow.
  const _hsStruk = o => { if (o) { o.castShadow = false; if (!modeEtalase) o.userData.jarakLOD = 260; } return o; };
  function sudutBevelHS(i, w, h, d, y, warnaSudut, opsi = {}) {
    const g = new THREE.Group(); g.position.set(opsi.x || 0, 0, opsi.z || 0); i.add(g);
    const s = opsi.ukuran || 0.55;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * (w / 2 - s * 0.16), pz = sz * (d / 2 - s * 0.16);
      const prisma = kotak(g, s, h, s, warnaSudut, px, y, pz);
      prisma.rotation.y = Math.PI / 4; _hsStruk(prisma); // bidang chamfer 45° menangkap cahaya
      if (opsi.ringkas) continue;
      for (const sy of [-1, 1]) { // kapital & basis sudut bertingkat
        const cap = kotak(g, s * 1.35, 0.30, s * 1.35, opsi.warnaCap ?? warna.putih, px, y + sy * (h / 2 - 0.15), pz);
        cap.rotation.y = Math.PI / 4; _hsStruk(cap);
        const cap2 = kotak(g, s * 1.12, 0.22, s * 1.12, warnaSudut, px, y + sy * (h / 2 - 0.42), pz);
        cap2.rotation.y = Math.PI / 4; _hsStruk(cap2);
      }
    }
    return g;
  }
  function corniceHS(i, w, d, y, warnaCornice, opsi = {}) {
    const g = new THREE.Group(); g.position.set(opsi.x || 0, 0, opsi.z || 0); i.add(g);
    for (let tier = 0; tier < 3; tier++) { // 3 tingkat menjorok keluar ke atas
      const out = 0.16 + tier * 0.17, yy = y + tier * 0.24, tebal = 0.34;
      const wc = tier === 2 ? (opsi.warnaAtas ?? warna.putih) : warnaCornice;
      for (const sz of [-1, 1]) _hsStruk(kotak(g, w + out * 2, 0.24, tebal, wc, 0, yy, sz * (d / 2 + out - tebal / 2 + 0.10)));
      for (const sx of [-1, 1]) _hsStruk(kotak(g, tebal, 0.24, d + out * 2, wc, sx * (w / 2 + out - tebal / 2 + 0.10), yy, 0));
      if (tier < 2) continue;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // sudut cornice chamfer
        const c = kotak(g, 0.42, 0.24, 0.42, wc, sx * (w / 2 + out - 0.06), yy, sz * (d / 2 + out - 0.06));
        c.rotation.y = Math.PI / 4; _hsStruk(c);
      }
    }
    return g;
  }
  function atapBertingkatHS(i, w, d, y, warnaAtap, opsi = {}) {
    const g = new THREE.Group(); g.position.set(opsi.x || 0, 0, opsi.z || 0); i.add(g);
    const tingkat = opsi.tingkat || 3;
    for (let tIdx = 0; tIdx < tingkat; tIdx++) { // massa mundur bertingkat, bukan lempeng datar
      const f = 1 - tIdx * 0.24, hh = 0.55 - tIdx * 0.10;
      const slab = kotak(g, w * f, hh, d * f, tIdx % 2 ? (opsi.warnaAlt ?? warna.putih) : warnaAtap, 0, y + tIdx * 0.52 + hh / 2, 0);
      _hsStruk(slab);
      if (!modeEtalase && typeof daftarkanAtapTopdown === 'function') daftarkanAtapTopdown(slab);
      sudutBevelHS(g, w * f, hh, d * f, y + tIdx * 0.52 + hh / 2, opsi.warnaSudut ?? warna.gelap, { ukuran: 0.42, ringkas: true });
    }
    const nok = kotak(g, w * 0.34, 0.30, d * 0.34, opsi.warnaNok ?? warna.gelap, 0, y + tingkat * 0.52 + 0.15, 0);
    nok.rotation.y = Math.PI / 4; _hsStruk(nok); // puncak berlian chamfer
    return g;
  }
  function kolomHS(i, x, z, h, warnaKolom, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, opsi.y || 0, z); i.add(g);
    const r = opsi.radius || 0.24;
    _hsStruk(kotak(g, r * 3.0, 0.22, r * 3.0, opsi.warnaBasis ?? warna.gelap, 0, 0.11, 0));
    _hsStruk(kotak(g, r * 2.4, 0.20, r * 2.4, warnaKolom, 0, 0.32, 0));
    const shaft = benda(g, new THREE.CylinderGeometry(r, r * 1.12, h - 0.85, 8), warnaKolom, 0, 0.42 + (h - 0.85) / 2, 0);
    _hsStruk(shaft); // batang oktagonal: faset hard-surface, bukan silinder halus/kotak
    _hsStruk(kotak(g, r * 2.4, 0.20, r * 2.4, warnaKolom, 0, h - 0.32, 0));
    _hsStruk(kotak(g, r * 3.0, 0.22, r * 3.0, opsi.warnaBasis ?? warna.gelap, 0, h - 0.11, 0));
    return g;
  }
  function bukaanInsetHS(i, w, h, x, y, z, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = opsi.rotY || 0; i.add(g);
    const wB = opsi.warnaBingkai ?? warna.gelap;
    _hsStruk(kotak(g, w, h, 0.08, 0x16202b, 0, 0, -0.30)); // rongga gelap mundur
    const kacaInset = kotakKaca(g, w - 0.16, h - 0.16, 0.06, opsi.warnaKaca ?? warna.kaca, 0.5, 0, 0, -0.22);
    _hsStruk(kacaInset);
    for (const sx of [-1, 1]) _hsStruk(kotak(g, 0.24, h + 0.24, 0.62, wB, sx * (w / 2 + 0.12), 0, 0.02)); // jamb dalam menonjol
    _hsStruk(kotak(g, w + 0.48, 0.26, 0.62, wB, 0, h / 2 + 0.13, 0.02)); // header
    const sill = kotak(g, w + 0.56, 0.16, 0.78, opsi.warnaSill ?? warna.putih, 0, -h / 2 - 0.10, 0.08);
    sill.rotation.x = 0.28; _hsStruk(sill); // ambang miring membuang air
    const nM = opsi.mullion ?? 2;
    for (let m = 1; m <= nM; m++) _hsStruk(kotak(g, 0.09, h - 0.1, 0.14, wB, -w / 2 + m * w / (nM + 1), 0, -0.16));
    _hsStruk(kotak(g, w - 0.1, 0.09, 0.14, wB, 0, 0, -0.16));
    return g;
  }
  function siripFasadHS(i, w, h, x, y, z, jumlah, warnaSirip, opsi = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = opsi.rotY || 0; i.add(g);
    for (let k = 0; k < jumlah; k++) { // sirip vertikal menonjol 0,42 m: bayangan ritme fasad
      const fx = jumlah === 1 ? 0 : -w / 2 + k * w / (jumlah - 1);
      _hsStruk(kotak(g, 0.16, h, 0.42, warnaSirip, fx, 0, 0.21));
      const ujung = kotak(g, 0.20, h, 0.20, opsi.warnaUjung ?? warna.putih, fx, 0, 0.44);
      ujung.rotation.y = Math.PI / 4; _hsStruk(ujung); // ujung sirip chamfer
    }
    return g;
  }
  function massaChamferHS(i, w, h, d, x, y, z, warnaMassa, opsi = {}) {
    // Massa bervolume dengan tapak oktagonal (sudut terpotong nyata)
    if (typeof THREE.Shape === 'function' && typeof THREE.ExtrudeGeometry === 'function') {
      const c = Math.min(w, d) * (opsi.potong || 0.22), hw = w / 2, hd = d / 2;
      const sh = new THREE.Shape();
      sh.moveTo(-hw + c, -hd); sh.lineTo(hw - c, -hd); sh.lineTo(hw, -hd + c); sh.lineTo(hw, hd - c);
      sh.lineTo(hw - c, hd); sh.lineTo(-hw + c, hd); sh.lineTo(-hw, hd - c); sh.lineTo(-hw, -hd + c); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 });
      geo.rotateX(-Math.PI / 2);
      const m = benda(i, geo, warnaMassa, x, y, z);
      _hsStruk(m); return m;
    }
    const m = kotak(i, w, h, d, warnaMassa, x, y + h / 2, z); _hsStruk(m); return m;
  }

  return { THREE, modeEtalase, warna, bahan, bahanKaca, benda, kotak, kotakKaca, tabung, silinder, kerucut, tulisan, atap, jendela, roda, motor, mobil, garasi, daftarPintu, daftarAktor, grupInterior, panelHS, lisHS, ventilasiHS, bracketHS, plinthHS, bautHS, sudutBevelHS, corniceHS, atapBertingkatHS, kolomHS, bukaanInsetHS, siripFasadHS, massaChamferHS };
}

function _transformDuniaObjek(obj, batasRoot) {
  const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  let x = num(obj.position && obj.position.x, 0);
  let y = num(obj.position && obj.position.y, 0);
  let z = num(obj.position && obj.position.z, 0);
  let rotY = num(obj.rotation && obj.rotation.y, 0);
  let cur = obj.parent;
  let langkah = 0;
  while (cur && cur !== batasRoot && typeof cur !== 'function' && langkah++ < 16) {
    const pry = num(cur.rotation && cur.rotation.y, 0);
    const psk = num(cur.scale && cur.scale.y, 1);
    const c = Math.cos(pry), s = Math.sin(pry);
    const nx = (x * c + z * s) * psk + num(cur.position && cur.position.x, 0);
    const ny = y * psk + num(cur.position && cur.position.y, 0);
    const nz = (-x * s + z * c) * psk + num(cur.position && cur.position.z, 0);
    x = nx; y = ny; z = nz;
    rotY += pry;
    cur = cur.parent;
  }
  return { x, y, z, rotY };
}

function daftarkanKendaraanPeta(mobil, indukDunia) {
  if (!mobil || !mobil.userData || !mobil.userData.kendaraan) return mobil;
  const kd = mobil.userData.kendaraan;
  if (kd.tidakKendarai) return mobil;
  const tr = _transformDuniaObjek(mobil, indukDunia);
  if (mobil.parent && mobil.parent !== indukDunia && typeof mobil.parent.remove === 'function') {
    mobil.parent.remove(mobil);
  }
  if (mobil.position && typeof mobil.position.set === 'function') {
    mobil.position.set(tr.x, tr.y, tr.z);
  }
  if (mobil.rotation) mobil.rotation.y = tr.rotY;
  delete mobil.userData.jarakLOD; // jangan disembunyikan LOD saat dikendarai keliling peta
  if (indukDunia && mobil.parent !== indukDunia && typeof indukDunia.add === 'function') {
    indukDunia.add(mobil);
  }

  let kotak = null;
  if (typeof RINTANGAN_3D !== 'undefined') {
    // Kendaraan berkolisi PER BAGIAN (helikopter): tidak ada kotak utama
    // raksasa selebar rotor; tiap bagian (hidung/kabin/ekor/roda/dll.)
    // kotak sendiri mengikuti bentuk, kotak 'utama' (kabin) jadi rujukan
    // userData.kolisi. Celah pintu bebas agar karakter mudah mendekat.
    const defBagian = Array.isArray(kd.kotakKolisiBagian) && kd.kotakKolisiBagian.length
      ? kd.kotakKolisiBagian : null;
    if (defBagian && typeof tambahKolisi3D === 'function') {
      if (!mobil.userData.kolisiTambahan) {
        mobil.userData.kolisiTambahan = defBagian.map(def => {
          const kt = tambahKolisi3D(tr.x + (def.x || 0), tr.y + (def.yMin || 0), tr.z + (def.z || 0),
            def.w || 1, (def.yMax || 1) - (def.yMin || 0), def.d || 1,
            { kategori: 'objek', nama: def.nama || null });
          kt.kendaraan = mobil;
          kt.kotakTambahanKendaraan = true;
          kt.kotakBagianKendaraan = true;
          kt.defLokal = def;
          return kt;
        });
      }
      kotak = mobil.userData.kolisiTambahan.find(kt => kt.defLokal && kt.defLokal.utama)
        || mobil.userData.kolisiTambahan[0];
      mobil.userData.kolisi = kotak;
      if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(mobil);
    } else {
    kotak = RINTANGAN_3D.find(b => b.kategori === 'objek' && !b.kendaraan && Math.hypot(b.x - tr.x, b.z - tr.z) < 1.2);
    if (!kotak && typeof tambahKolisi3D === 'function') {
      kotak = tambahKolisi3D(tr.x, tr.y, tr.z, kd.lebar || 1.96, kd.tinggi || 1.54, kd.panjang || 4.30, { kategori: 'objek' });
    }
    if (kotak) {
      kotak.kendaraan = mobil;
      mobil.userData.kolisi = kotak;
      // Kotak kolisi tambahan kendaraan besar (mis. sayap & mesin pesawat):
      // definisi lokal di kd.kotakKolisiTambahan, disinkronkan mengikuti
      // posisi/yaw kendaraan oleh sinkronKotakKendaraan.
      if (Array.isArray(kd.kotakKolisiTambahan) && typeof tambahKolisi3D === 'function'
          && !mobil.userData.kolisiTambahan) {
        mobil.userData.kolisiTambahan = kd.kotakKolisiTambahan.map(def => {
          const kt = tambahKolisi3D(tr.x + (def.x || 0), tr.y + (def.yMin || 0), tr.z + (def.z || 0),
            def.w || 1, (def.yMax || 1) - (def.yMin || 0), def.d || 1, { kategori: 'objek' });
          kt.kendaraan = mobil;
          kt.kotakTambahanKendaraan = true;
          kt.defLokal = def;
          return kt;
        });
      }
      if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(mobil);
    }
    }
  }
  if (!DAFTAR_KENDARAAN.includes(mobil)) DAFTAR_KENDARAAN.push(mobil);
  return mobil;
}

function daftarkanObjekDinamisPeta(objek, indukDunia) {
  if (!objek || !objek.userData || !objek.userData.dapatDigeser) return objek;
  const tr = _transformDuniaObjek(objek, indukDunia);
  if (objek.parent && objek.parent !== indukDunia && typeof objek.parent.remove === 'function') {
    objek.parent.remove(objek);
  }
  if (objek.position && typeof objek.position.set === 'function') {
    objek.position.set(tr.x, tr.y, tr.z);
  }
  if (objek.rotation) objek.rotation.y = tr.rotY;
  delete objek.userData.jarakLOD;
  if (indukDunia && objek.parent !== indukDunia && typeof indukDunia.add === 'function') {
    indukDunia.add(objek);
  }
  if (typeof RINTANGAN_3D !== 'undefined') {
    const kotak = RINTANGAN_3D.find(b => b.kategori === 'objek' && !b.kendaraan && !b.objekMesh && Math.hypot(b.x - tr.x, b.z - tr.z) < 1.0);
    if (kotak) {
      kotak.dapatDigeser = true;
      kotak.objekMesh = objek;
      kotak.wAsli = kotak.w;
      kotak.dAsli = kotak.d;
      objek.userData.kolisi = kotak;
      if (typeof sinkronKotakObjek === 'function') sinkronKotakObjek(objek, kotak);
    }
  }
  return objek;
}

function buatBangunan(THREE, grup) {
  DAFTAR_PINTU.length = 0;
  RINTANGAN_PINTU.length = 0;
  AKTOR_BANGUNAN.length = 0;
  DAFTAR_TERNAK.length = 0;
  DAFTAR_KENDARAAN.length = 0;
  if (typeof bersihkanBarbershop === 'function') bersihkanBarbershop();
  if (typeof bersihkanPertarungan === 'function') bersihkanPertarungan();
  if (typeof bersihkanMedis === 'function') bersihkanMedis();
  if (typeof bersihkanTimSar === 'function') bersihkanTimSar();
  if (typeof bersihkanAI === 'function') bersihkanAI();
  if (typeof bersihkanPolisiAI === 'function') bersihkanPolisiAI();
  if (typeof bersihkanHansipAI === 'function') bersihkanHansipAI();
  if (typeof bersihkanSistemPantai === 'function') bersihkanSistemPantai();
  if (typeof bersihkanSistemDanau === 'function') bersihkanSistemDanau();
  if (typeof bersihkanSistemHantu === 'function') bersihkanSistemHantu();
  if (typeof bersihkanLift === 'function') bersihkanLift();
  if (typeof bersihkanSPBU === 'function') bersihkanSPBU();
  if (typeof bersihkanBengkelMobil === 'function') bersihkanBengkelMobil();
  if (typeof bersihkanBengkelMotor === 'function') bersihkanBengkelMotor();
  if (typeof bersihkanTambalBan === 'function') bersihkanTambalBan();
  if (typeof bersihkanTukangParkir === 'function') bersihkanTukangParkir();
  if (typeof bersihkanPedagangKeliling === 'function') bersihkanPedagangKeliling();
  if (typeof bersihkanAirMancurPlaza === 'function') bersihkanAirMancurPlaza();
  if (typeof bersihkanKebakaran === 'function') bersihkanKebakaran();
  if (typeof bersihkanEvakuasiKebakaran === 'function') bersihkanEvakuasiKebakaran();
  if (typeof bersihkanTukangBangunan === 'function') bersihkanTukangBangunan();
  if (typeof bersihkanSistemPemakaman === 'function') bersihkanSistemPemakaman();
  for (const kG of Object.keys(GRUP_BANGUNAN_PETA)) delete GRUP_BANGUNAN_PETA[kG];
  const alat = buatAlatBangunan(THREE, { modeEtalase: false });
  alat.grupDunia = grup;

  for (const b of RENCANA) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    PEMBUAT_BANGUNAN[b.jenis](g, b, alat);
    if (typeof pasangModelProseduralBangunan === 'function') {
      pasangModelProseduralBangunan(THREE, g, b, alat);
    }
    grup.add(g);
    if (b._namaBangunan) {
      g.userData.namaBangunan = b._namaBangunan;
      g.userData.adalahBangunanPeta = true;
      const adalahLandmark = b._namaBangunan === 'Pusat kota' || b._namaBangunan === 'Masjid' || b._namaBangunan === 'Bandara' || b._namaBangunan === 'Rumah sakit';
      g.userData.jarakLOD = adalahLandmark ? 320 : 230;
      if (!GRUP_BANGUNAN_PETA[b._namaBangunan]) GRUP_BANGUNAN_PETA[b._namaBangunan] = [];
      GRUP_BANGUNAN_PETA[b._namaBangunan].push(g);
    }
    if (g.userData && Array.isArray(g.userData.entitasDunia)) {
      for (const ent of g.userData.entitasDunia) {
        if (!ent || !ent.position) continue;
        const trE = _transformDuniaObjek(ent, grup);
        if (ent.parent && typeof ent.parent.remove === 'function') ent.parent.remove(ent);
        ent.position.set(trE.x, trE.y, trE.z);
        if (ent.rotation) ent.rotation.y = trE.rotY;
        grup.add(ent);
      }
    }
  }

  // Lampu penerangan plafon SEMUA ruangan terdaftar (DAFTAR_RUANGAN):
  // fixture fisik terlihat + PointLight pool interior yang menyala juga
  // siang, agar tidak ada ruangan bangunan gelap (masjid temuan Jack).
  // Masjid memakai lentera gantung, ruangan lain panel plafon — jumlah
  // titik mengikuti luas ruangan, bukan satu pola untuk semua.
  if (typeof DAFTAR_RUANGAN !== 'undefined' && Array.isArray(DAFTAR_RUANGAN)) {
    for (const ruang of DAFTAR_RUANGAN) {
      const gLampu = new THREE.Group();
      gLampu.position.set(ruang.x, ruang.yDasar || 0, ruang.z);
      const nx = Math.max(1, Math.min(4, Math.round(ruang.w / 7)));
      const nz = Math.max(1, Math.min(3, Math.round(ruang.d / 7)));
      const yPlafon = Math.max(2.6, (ruang.tinggiPlafon || 4) - 0.25);
      const posisiLokal = [];
      const panelMaterialRuang = [];
      const masjid = /masjid/i.test(ruang.nama || '');
      for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
        const lx = nx === 1 ? 0 : -ruang.w / 2 + (ix + 0.5) * (ruang.w / nx);
        const lz = nz === 1 ? 0 : -ruang.d / 2 + (iz + 0.5) * (ruang.d / nz);
        if (masjid) {
          // lenteraMasjidTerang: fixture gantung besar terlihat dari lantai,
          // bohlam emissive hangat (panelMaterial) — bukan silinder toon
          // pucat yang ikut gelap bersama ruangan (temuan browser Jack).
          alat.silinder(gLampu, 0.025, 0.85, 0x5c3a21, lx, yPlafon - 0.42, lz, 6);
          alat.kerucut(gLampu, 0.42, 0.34, 0x1f6e5c, lx, yPlafon - 0.98, lz, 14);
          alat.silinder(gLampu, 0.30, 0.07, 0xd9a62e, lx, yPlafon - 1.16, lz, 14);
          const matBohlamMasjid = new THREE.MeshLambertMaterial({ color: 0xfff6d8, emissive: 0xffdf9e, emissiveIntensity: 1.9 });
          const bolaLampu = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), matBohlamMasjid);
          bolaLampu.position.set(lx, yPlafon - 1.38, lz);
          gLampu.add(bolaLampu);
          bolaLampu.castShadow = false;
          bolaLampu.receiveShadow = false;
          bolaLampu.userData.tanpaMerge = true;
          panelMaterialRuang.push(matBohlamMasjid);
          posisiLokal.push({ x: lx, y: yPlafon - 1.45, z: lz });
        } else {
          alat.kotak(gLampu, 1.25, 0.09, 0.42, 0x334155, lx, yPlafon, lz);
          const panel = alat.kotak(gLampu, 1.12, 0.05, 0.32, 0xfff3d6, lx, yPlafon - 0.06, lz);
          panel.castShadow = false;
          posisiLokal.push({ x: lx, y: yPlafon - 0.35, z: lz });
        }
      }
      gLampu.userData.lampuPlafonRuangan = ruang.nama;
      grup.add(gLampu);
      if (typeof daftarkanLampuOtonom === 'function') {
        daftarkanLampuOtonom({
          tipe: 'interior', grup: gLampu, posisiLokal,
          panelMaterial: panelMaterialRuang.length ? panelMaterialRuang : undefined,
          warnaCahaya: masjid ? 0xffd9a0 : 0xfff1d6,
          warnaNyala: 0xffdf9e, warnaSore: 0xffdf9e,
          jarak: masjid ? 32 : Math.max(14, Math.min(30, Math.max(ruang.w, ruang.d) * 1.15)),
          intensitasMalam: masjid ? 2.1 : 1.5, intensitasSore: masjid ? 1.9 : 1.35
        });
      }
    }
  }

  // Pisahkan seluruh mobil/motor yang berada di daratan menjadi kendaraan yang dapat dikendarai & digeser,
  // serta tautkan properti yang dapat digeser (mis. pot tanaman) dengan kotak kolisinya
  const daftarMobil = [];
  const daftarGeser = [];
  const kumpulMobil = (node) => {
    if (!node) return;
    if (node.userData && node.userData.animTernak) {
      DAFTAR_TERNAK.push(node);
    }
    if (node.userData && node.userData.kendaraan && !node.userData.kendaraan.tidakKendarai) {
      daftarMobil.push(node);
      return;
    }
    if (node.userData && node.userData.dapatDigeser) {
      daftarGeser.push(node);
      return;
    }
    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) kumpulMobil(node.children[i]);
    }
  };
  kumpulMobil(grup);
  for (const m of daftarMobil) daftarkanKendaraanPeta(m, grup);
  for (const o of daftarGeser) daftarkanObjekDinamisPeta(o, grup);
  if (typeof daftarkanSemuaPalangSensor === 'function') daftarkanSemuaPalangSensor(grup);
  if (typeof inisialisasiTukangParkir === 'function') inisialisasiTukangParkir(THREE, grup, alat.daftarAktor);
  if (typeof inisialisasiPengelolaanSampah === 'function') inisialisasiPengelolaanSampah(THREE, grup, alat.daftarAktor);
  if (typeof inisialisasiPedagangKeliling === 'function') inisialisasiPedagangKeliling(THREE, grup, alat.daftarAktor);
  if (typeof inisialisasiWargaKotaAI === 'function') inisialisasiWargaKotaAI(THREE, grup, alat.daftarAktor);
  if (typeof inisialisasiTimSar === 'function') inisialisasiTimSar(THREE, grup, alat.daftarAktor);
  if (typeof inisialisasiPendakian === 'function') inisialisasiPendakian(THREE, grup, alat.daftarAktor);
}

// Bangun satu model bangunan terisolasi untuk Etalase Bangunan (tidak mengubah daftar pintu/aktor peta)
function buatModelBangunan(THREE, idAtauNama, opsi = {}) {
  const entri = DAFTAR_BANGUNAN.find(b => b.id === idAtauNama || b.nama === idAtauNama) || DAFTAR_BANGUNAN[0];
  const wadah = new THREE.Group();
  if (!entri || !entri.unit || !entri.unit.length) return wadah;

  const alat = buatAlatBangunan(THREE, { modeEtalase: true });
  const semuaSama = entri.unit.every(u => u.jenis === entri.unit[0].jenis);
  const daftarUnit = (semuaSama && entri.unit.length > 5 && !opsi.semuaUnit)
    ? [entri.unit[0]]
    : entri.unit;

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const b of daftarUnit) {
    minX = Math.min(minX, b.x - (b.w || 4) / 2);
    maxX = Math.max(maxX, b.x + (b.w || 4) / 2);
    minZ = Math.min(minZ, b.z - (b.d || 4) / 2);
    maxZ = Math.max(maxZ, b.z + (b.d || 4) / 2);
  }
  const pusatX = (minX + maxX) / 2;
  const pusatZ = (minZ + maxZ) / 2;

  for (const b of daftarUnit) {
    const pembuat = PEMBUAT_BANGUNAN[b.jenis];
    if (typeof pembuat !== 'function') continue;
    const g = new THREE.Group();
    g.position.set(b.x - pusatX, 0, b.z - pusatZ);
    pembuat(g, b, alat);
    wadah.add(g);
  }
  return wadah;
}
