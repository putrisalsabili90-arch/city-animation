// ============================================================================
// CONTROLLER KARAKTER & KENDARAAN (WASD, R Lari, SPACE Lompat / Turbo, E Masuk Mobil)
// Mengatur input keyboard, arah gerak relatif terhadap kamera, fisika lompat,
// pergeseran mulus di dinding (wall sliding), serta kontrol mengemudi mobil.
// ============================================================================

const _phys = typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS : null;
const ATURAN_CONTROLLER = {
  kecepatanJalan: _phys ? _phys.karakter.kecepatanJalan : 4.5,
  kecepatanLari: _phys ? _phys.karakter.kecepatanLari : 13.5,
  kecepatanJongkok: _phys ? _phys.karakter.kecepatanJongkok : 2.4,
  kecepatanTiarap: _phys ? _phys.karakter.kecepatanTiarap : 1.5,
  kecepatanJalanDunia: _phys ? _phys.karakter.kecepatanJalanDunia : 2.0,
  kecepatanLariDunia: _phys ? _phys.karakter.kecepatanLariDunia : 5.0,
  kecepatanLompat: _phys ? _phys.karakter.kecepatanLompat : 9.2,
  gravitasi: _phys ? _phys.gravitasi.percepatan : 24,
  batasTapLariMs: 280,     // tekan singkat 'R' = toggle lari; tahan lama = lari selama ditahan
  redamanPutar: _phys ? _phys.karakter.redamanPutar : 14,
  jarakMasukMobil: 4.8,
  mobilAkselerasi: _phys ? _phys.kendaraan.akselerasi : 18,
  mobilAkselerasiTurbo: _phys ? _phys.kendaraan.akselerasiTurbo : 36,
  mobilRem: _phys ? _phys.kendaraan.gayaRem : 34,
  mobilMundur: _phys ? _phys.kendaraan.kecepatanMundur : 12,
  mobilKecepatanMaks: _phys ? _phys.kendaraan.kecepatanMaks : 26,
  mobilKecepatanTurbo: _phys ? _phys.kendaraan.kecepatanTurbo : 46,
  mobilGesekan: _phys ? _phys.kendaraan.gesekanBan : 9,
  mobilStirMaks: _phys ? _phys.kendaraan.stirMaks : 0.52,
  mobilJarakSumbu: _phys ? _phys.kendaraan.panjangSumbu : 2.64
};

function buatControllerKarakter(opsi = {}) {
  const kontrolTerbangHelikopter = typeof window !== 'undefined' && typeof window.buatKontrolTerbangHelikopter === 'function'
    ? window.buatKontrolTerbangHelikopter() : null;
  const kontrolRoket = typeof window !== 'undefined' && typeof window.buatKontrolRoket === 'function'
    ? window.buatKontrolRoket() : null;
  const kontrolPesawat = typeof window !== 'undefined' && typeof window.buatKontrolPesawat === 'function'
    ? window.buatKontrolPesawat() : null;
  const tekananPesawat = { flaps: 0, gear: 0 };
  const A = ATURAN_CONTROLLER;
  const tombol = new Set();
  // Input SPACE khusus roket, dua jalur:
  // 1) Watchdog tahan fisik: sebagian pengirim input (termasuk otomasi
  //    browser) mengirim keydown berulang tanpa keyup saat "tahan" berakhir,
  //    jadi SPACE fisik hanya dianggap ditahan bila keydown terakhir <0,4
  //    detik lalu dan belum ada keyup.
  // 2) Tekanan berulang: browser tes tidak bisa menahan SPACE, ia mengirim
  //    keydown+keyup berulang. Setiap tekanan dicatat (penghitung + waktu)
  //    agar kontrol roket bisa memakai jendela tekanan 2,5/0,8 detik walau
  //    tekanan terjadi di antara frame. Melepas SPACE setelah ditahan lama
  //    (>=0,8 detik) menghapus catatan tekanan: mesin potong seketika.
  let spaceFisikDitahan = false;
  let waktuKeydownSpaceTerakhir = -Infinity;
  let waktuMulaiSpaceFisik = -Infinity;
  let waktuTekananSpaceTerakhir = -Infinity;
  const jumlahTekananRoket = { space: 0, naik: 0, turun: 0 };
  function spaceRoketDitahan(sekarang = Date.now()) {
    return spaceFisikDitahan && sekarang - waktuKeydownSpaceTerakhir < 400;
  }
  const state = {
    jalanToggle: false,
    waktuTekanQ: 0,
    lariToggle: false,
    waktuTekanR: 0,
    tinggiLompat: 0,
    kecepatanY: 0,
    diTanah: true,
    aktifInput: false,
    sedangMengemudi: false,
    mobilAktif: null,
    transisiMobil: null,
    kelajuanMobil: 0,
    sudutStir: 0,
    sedangTurbo: false,
    mobilDiAir: false,
    mobilMengapung: false,
    diAir: false,
    berenang: false,
    sedangJongkok: false,
    sedangTiarap: false,
    sedangDuduk: false,
    dudukTempat: null,
    transisiPose: null,
    lampuAktif: true,
    skalaAsliKarakter: 1,
    suspensi: { depan: 0, belakang: 0, vDepan: 0, vBelakang: 0, yLalu: null },
    wheelie: { sudut: 0, vSudut: 0, aktif: false, target: 0, menyentuhTanah: false, impulsTurun: 0 },
    jatuhMotor: null,
    parasut: null,
    jetpack: null,
    jetpackParkir: null,
    heliTanpaPilot: null,
    ekspresiOtomatis: { mimik: null, sisa: 0 },
    analog: { maju: 0, samping: 0, aktif: false }
  };

  function adalahInputForm(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  function selisihSudut(target, saatIni) {
    let d = (target - saatIni) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function padaKeyDown(e) {
    const kdAktif = state.mobilAktif && state.mobilAktif.userData && state.mobilAktif.userData.kendaraan;
    const sedangPilotHeli = !!(kdAktif && kdAktif.jenis === 'helikopter' && (state.sedangMengemudi || state.transisiMobil));
    const sedangPilotRoket = !!(kdAktif && kdAktif.jenis === 'roket' && (state.sedangMengemudi || state.transisiMobil));
    const sedangPilotPesawat = !!(kdAktif && kdAktif.jenis === 'pesawat' && (state.sedangMengemudi || state.transisiMobil));
    // Form focus must not swallow WASD after the player has boarded a helicopter/rocket.
    if (adalahInputForm(e.target) && !sedangPilotHeli && !sedangPilotRoket && !sedangPilotPesawat) return;
    const kode = e.code || '';
    const k = (e.key || '').toLowerCase();

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(kode)) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
    }

    // Di roket panah adalah miring pitch/roll tersendiri, bukan WASD
    // (W/S throttle, A/D roll). Di luar roket perilaku lama: panah = WASD.
    if (kode === 'ArrowUp' || k === 'arrowup') tombol.add((sedangPilotRoket || sedangPilotPesawat) ? 'panahAtas' : 'w');
    else if (kode === 'KeyW' || k === 'w') {
      tombol.add('w');
      if (sedangPilotRoket && !e.repeat) jumlahTekananRoket.naik++;
    }
    if (kode === 'ArrowDown' || k === 'arrowdown') tombol.add((sedangPilotRoket || sedangPilotPesawat) ? 'panahBawah' : 's');
    else if (kode === 'KeyS' || k === 's') {
      tombol.add('s');
      if (sedangPilotRoket && !e.repeat) jumlahTekananRoket.turun++;
    }
    if (kode === 'ArrowLeft' || k === 'arrowleft') tombol.add((sedangPilotRoket || sedangPilotPesawat) ? 'panahKi' : 'a');
    else if (kode === 'KeyA' || k === 'a') tombol.add('a');
    if (kode === 'ArrowRight' || k === 'arrowright') tombol.add((sedangPilotRoket || sedangPilotPesawat) ? 'panahKa' : 'd');
    else if (kode === 'KeyD' || k === 'd') tombol.add('d');
    if (kode === 'ShiftLeft' || kode === 'ShiftRight' || k === 'shift') tombol.add('shift');
    if ((kode === 'KeyW' || kode === 'ArrowUp' || k === 'w') && state.mobilAktif) {
      const kdHeli = state.mobilAktif.userData && state.mobilAktif.userData.kendaraan;
      if (kdHeli && kdHeli.jenis === 'helikopter') kdHeli.permintaanLepasLandas = true;
    }

    if ((kode === 'KeyE' || k === 'e') && !e.repeat) {
      if (typeof opsi.padaTriggerInteraksi === 'function') opsi.padaTriggerInteraksi();
    }

    if (kode === 'KeyX' || k === 'x') tombol.add('x');
    if ((kode === 'KeyX' || k === 'x') && !e.repeat) {
      if (!state.sedangMengemudi && !state.transisiMobil && !state.berenang && !state.jatuhMotor && !state.parasut && !state.jetpack) {
        const sedangCukur = typeof apakahSedangCukur === 'function' && apakahSedangCukur();
        if (!sedangCukur) {
          if (state.sedangDuduk) {
            const karD = typeof opsi.ambilKarakter === 'function' ? opsi.ambilKarakter() : null;
            aturDuduk(false, { karakter: karD, instan: true });
            if (typeof opsi.padaUbahDuduk === 'function') opsi.padaUbahDuduk(false, null);
          }
          state.sedangJongkok = false;
          state.sedangTiarap = false;
          if (typeof opsi.padaTriggerSerang === 'function') opsi.padaTriggerSerang();
        }
      }
    }

    if ((kode === 'KeyZ' || k === 'z') && !e.repeat) {
      if (!state.sedangMengemudi && !state.transisiMobil && !state.berenang && !state.jatuhMotor && !state.parasut && !state.jetpack) {
        if (typeof opsi.padaTriggerDuduk === 'function') {
          opsi.padaTriggerDuduk();
        } else {
          const kar = typeof opsi.ambilKarakter === 'function' ? opsi.ambilKarakter() : null;
          const okDuduk = aturDuduk(!state.sedangDuduk, { karakter: kar });
          if ((okDuduk || !state.sedangDuduk) && typeof opsi.padaUbahDuduk === 'function') {
            opsi.padaUbahDuduk(state.sedangDuduk, state.dudukTempat);
          }
        }
      }
    }

    if ((kode === 'KeyJ' || k === 'j') && !e.repeat) {
      if (!state.sedangMengemudi && !state.transisiMobil && !state.berenang && !state.jatuhMotor && !state.parasut && !state.jetpack) {
        aturJongkok(!state.sedangJongkok);
        if (typeof opsi.padaUbahJongkok === 'function') opsi.padaUbahJongkok(state.sedangJongkok);
      }
    }

    if ((kode === 'KeyT' || k === 't') && !e.repeat) {
      if (!state.sedangMengemudi && !state.transisiMobil && !state.berenang && !state.jatuhMotor && !state.parasut && !state.jetpack) {
        aturTiarap(!state.sedangTiarap);
        if (typeof opsi.padaUbahTiarap === 'function') opsi.padaUbahTiarap(state.sedangTiarap);
      }
    }

    if ((kode === 'KeyQ' || k === 'q') && !e.repeat) {
      if (!state.sedangMengemudi && !state.transisiMobil && !state.berenang && !state.jatuhMotor && !state.parasut && !state.jetpack) {
        state.waktuTekanQ = Date.now();
        state.jalanToggle = !state.jalanToggle;
        if (state.jalanToggle) {
          tombol.add('q');
          state.lariToggle = false;
          state.sedangJongkok = false;
          state.sedangTiarap = false;
          _hentikanDudukSaatGantiPose();
        } else {
          tombol.delete('q');
        }
        if (typeof opsi.padaUbahJalan === 'function') opsi.padaUbahJalan(sedangJalan());
      }
    }

    if ((kode === 'KeyR' || k === 'r') && !e.repeat) {
      tombol.add('r');
      state.waktuTekanR = Date.now();
      // Di roket R adalah reset ke landasan, bukan toggle lari.
      // Di jetpack R adalah boost, bukan toggle lari.
      if (sedangPilotRoket || sedangPilotPesawat || state.jetpack) {
        // tombol 'r' dibaca perbaruiRoket/perbaruiPesawat; toggle lari tidak berubah
      } else {
      state.lariToggle = !state.lariToggle;
      if (state.lariToggle) {
        state.jalanToggle = false;
        aturJongkok(false);
        aturTiarap(false);
      }
      if (typeof opsi.padaUbahLari === 'function') opsi.padaUbahLari(sedangLari());
      }
    }

    if ((kode === 'KeyF' || k === 'f') && !e.repeat && sedangPilotPesawat) tekananPesawat.flaps++;
    if ((kode === 'KeyG' || k === 'g') && !e.repeat && sedangPilotPesawat) tekananPesawat.gear++;
    if ((kode === 'KeyL' || k === 'l') && !e.repeat) {
      if (state.sedangMengemudi) {
        state.lampuAktif = !state.lampuAktif;
      }
    }

    if (kode === 'Space' || k === ' ') {
      tombol.add('space');
      spaceFisikDitahan = true;
      waktuKeydownSpaceTerakhir = Date.now();
      if (!e.repeat) waktuMulaiSpaceFisik = waktuKeydownSpaceTerakhir;
      if (sedangPilotRoket) {
        waktuTekananSpaceTerakhir = waktuKeydownSpaceTerakhir;
        if (!e.repeat) jumlahTekananRoket.space++;
      }
      if (!e.repeat && state.parasut && state.parasut.fase === 'jatuh_bebas') state.parasut.mintaBuka = true;
      else if (!e.repeat && !state.sedangMengemudi && !state.transisiMobil && !state.jatuhMotor && !state.parasut && !state.jetpack) lompat();
    }
  }

  function padaKeyUp(e) {
    const kode = e.code || '';
    const k = (e.key || '').toLowerCase();

    // Keyup selalu menghapus kedua set (WASD dan panah roket) agar tidak ada tombol nyangkut
    // bila pemain naik/turun roket selagi panah ditahan.
    if (kode === 'KeyW' || k === 'w') tombol.delete('w');
    if (kode === 'ArrowUp' || k === 'arrowup') { tombol.delete('w'); tombol.delete('panahAtas'); }
    if (kode === 'KeyS' || k === 's') tombol.delete('s');
    if (kode === 'ArrowDown' || k === 'arrowdown') { tombol.delete('s'); tombol.delete('panahBawah'); }
    if (kode === 'KeyA' || k === 'a') tombol.delete('a');
    if (kode === 'ArrowLeft' || k === 'arrowleft') { tombol.delete('a'); tombol.delete('panahKi'); }
    if (kode === 'KeyD' || k === 'd') tombol.delete('d');
    if (kode === 'ArrowRight' || k === 'arrowright') { tombol.delete('d'); tombol.delete('panahKa'); }
    if (kode === 'ShiftLeft' || kode === 'ShiftRight' || k === 'shift') tombol.delete('shift');
    if (kode === 'Space' || k === ' ') {
      tombol.delete('space');
      spaceFisikDitahan = false;
      waktuKeydownSpaceTerakhir = -Infinity;
      // Tekanan singkat tetap tercatat (jendela tekanan berulang), tetapi
      // melepas SPACE yang ditahan lama memotong thrust seketika.
      if (Date.now() - waktuMulaiSpaceFisik >= 800) waktuTekananSpaceTerakhir = -Infinity;
      waktuMulaiSpaceFisik = -Infinity;
    }

    if (kode === 'KeyX' || k === 'x') tombol.delete('x');
    if (kode === 'KeyQ' || k === 'q') {
      tombol.delete('q');
      if (Date.now() - state.waktuTekanQ > A.batasTapLariMs) {
        state.jalanToggle = false;
        if (typeof opsi.padaUbahJalan === 'function') opsi.padaUbahJalan(sedangJalan());
      }
    }

    if (kode === 'KeyR' || k === 'r') {
      tombol.delete('r');
      const kdAktif = state.mobilAktif && state.mobilAktif.userData && state.mobilAktif.userData.kendaraan;
      const sedangPilotRoket = !!(kdAktif && (kdAktif.jenis === 'roket' || kdAktif.jenis === 'pesawat') && (state.sedangMengemudi || state.transisiMobil));
      if (!sedangPilotRoket && Date.now() - state.waktuTekanR > A.batasTapLariMs) {
        state.lariToggle = false;
        if (typeof opsi.padaUbahLari === 'function') opsi.padaUbahLari(sedangLari());
      }
    }
  }

  function bersihkanTombol() {
    tombol.clear();
    spaceFisikDitahan = false;
    waktuKeydownSpaceTerakhir = -Infinity;
    waktuMulaiSpaceFisik = -Infinity;
    waktuTekananSpaceTerakhir = -Infinity;
    state.analog.maju = 0;
    state.analog.samping = 0;
    state.analog.aktif = false;
  }

  function aturInputAnalog(samping = 0, maju = 0) {
    const sx = Number.isFinite(samping) ? Math.max(-1, Math.min(1, samping)) : 0;
    const my = Number.isFinite(maju) ? Math.max(-1, Math.min(1, maju)) : 0;
    const aktif = Math.hypot(sx, my) > 0.08;
    state.analog.samping = aktif ? sx : 0;
    state.analog.maju = aktif ? my : 0;
    state.analog.aktif = aktif;
    return { maju: state.analog.maju, samping: state.analog.samping, aktif };
  }

  function pasang(target = typeof window !== 'undefined' ? window : null) {
    if (!target || typeof target.addEventListener !== 'function') return () => {};
    target.addEventListener('keydown', padaKeyDown);
    target.addEventListener('keyup', padaKeyUp);
    target.addEventListener('blur', bersihkanTombol);
    return () => {
      target.removeEventListener('keydown', padaKeyDown);
      target.removeEventListener('keyup', padaKeyUp);
      target.removeEventListener('blur', bersihkanTombol);
    };
  }

  function lompat(kecepatanAwal = A.kecepatanLompat) {
    if (!state.diTanah) return false;
    if (state.sedangDuduk) {
      const kar = typeof opsi.ambilKarakter === 'function' ? opsi.ambilKarakter() : null;
      aturDuduk(false, { karakter: kar });
      if (typeof opsi.padaUbahDuduk === 'function') opsi.padaUbahDuduk(false, null);
    }
    state.sedangJongkok = false;
    state.sedangTiarap = false;
    state.kecepatanY = kecepatanAwal;
    state.diTanah = false;
    return true;
  }

  function _hentikanDudukSaatGantiPose(kar) {
    if (!state.sedangDuduk) return;
    aturDuduk(false, { karakter: kar || (typeof opsi.ambilKarakter === 'function' ? opsi.ambilKarakter() : null) });
  }

  function aturJalan(aktif) {
    state.jalanToggle = !!aktif;
    if (state.jalanToggle) {
      state.lariToggle = false;
      state.sedangJongkok = false;
      state.sedangTiarap = false;
      _hentikanDudukSaatGantiPose();
    }
  }

  function aturLari(aktif) {
    state.lariToggle = !!aktif;
    if (state.lariToggle) {
      state.jalanToggle = false;
      state.sedangJongkok = false;
      state.sedangTiarap = false;
      _hentikanDudukSaatGantiPose();
    }
  }

  function aturJongkok(aktif) {
    state.sedangJongkok = !!aktif;
    if (state.sedangJongkok) {
      state.jalanToggle = false;
      state.lariToggle = false;
      state.sedangTiarap = false;
      _hentikanDudukSaatGantiPose();
    }
  }

  function aturTiarap(aktif) {
    state.sedangTiarap = !!aktif;
    if (state.sedangTiarap) {
      state.jalanToggle = false;
      state.lariToggle = false;
      state.sedangJongkok = false;
      _hentikanDudukSaatGantiPose();
    }
  }

  function aturDuduk(aktif, konteks = {}) {
    const kar = konteks.karakter || (typeof opsi.ambilKarakter === 'function' ? opsi.ambilKarakter() : null);
    if (!aktif) {
      if (!state.sedangDuduk && (!state.transisiPose || state.transisiPose.jenis !== 'duduk_masuk')) return false;
      const dtTemp = state.dudukTempat || (state.transisiPose && state.transisiPose.tempat) || { mode: 'tanah', x: 0, y: 0, z: 0, rotY: 0, asal: null };
      const mode = dtTemp.mode || 'tanah';
      state.sedangDuduk = false;
      const animKeluarMap = {
        posRonda: 'duduk_pos_keluar',
        kursiCukur: 'duduk_cukur_keluar',
        kursiTunggu: 'duduk_tunggu_keluar'
      };
      if (mode === 'kursiCukur' && typeof batalkanCukurRambut === 'function' && typeof apakahSedangCukur === 'function' && apakahSedangCukur()) {
        batalkanCukurRambut();
      }
      if (konteks.instan) {
        if (mode !== 'tanah' && dtTemp.asal && kar && kar.position) {
          let ex = dtTemp.asal.x, ez = dtTemp.asal.z;
          if (typeof dorongKeluarKolisi3D === 'function' && typeof kumpulkanKotak3D === 'function' && konteks.kolisi3D !== false) {
            const skK = (kar.scale && kar.scale.y) || 1;
            const aman = dorongKeluarKolisi3D(ex, dtTemp.asal.y, ez, skK, kumpulkanKotak3D(konteks), undefined, dtTemp.asal.rotY || 0);
            ex = aman.x; ez = aman.z;
          }
          kar.position.set(ex, dtTemp.asal.y, ez);
          if (kar.rotation) kar.rotation.y = dtTemp.asal.rotY || 0;
        }
        if (dtTemp.slotObj && (!kar || dtTemp.slotObj.penghuni === kar)) {
          dtTemp.slotObj.penghuni = null;
        }
        state.transisiPose = null;
        state.dudukTempat = null;
        return false;
      }
      state.transisiPose = {
        jenis: 'duduk_keluar',
        mode,
        anim: animKeluarMap[mode] || 'duduk_santai_keluar',
        progres: 0,
        durasi: 0.72,
        awalX: kar && kar.position ? kar.position.x : dtTemp.x,
        awalY: kar && kar.position ? kar.position.y : dtTemp.y,
        awalZ: kar && kar.position ? kar.position.z : dtTemp.z,
        awalRotY: kar && kar.rotation ? kar.rotation.y : (dtTemp.rotY || 0),
        tujuan: dtTemp.asal || (kar && kar.position ? { x: kar.position.x, y: kar.position.y, z: kar.position.z, rotY: (kar.rotation && kar.rotation.y) || 0 } : null),
        tempat: dtTemp
      };
      state.dudukTempat = null;
      return false;
    }
    if (state.sedangMengemudi || state.transisiMobil || state.berenang || !state.diTanah) return false;
    state.jalanToggle = false;
    state.lariToggle = false;
    state.sedangJongkok = false;
    state.sedangTiarap = false;

    let tempatBaru;
    if (kar && kar.position) {
      const terdekat = konteks.hanyaTanah !== true && typeof cariTempatDudukTerdekat === 'function'
        ? cariTempatDudukTerdekat(kar.position, { karakter: kar, aktor: konteks.aktor })
        : null;
      if (terdekat && terdekat.slot) {
        const sl = terdekat.slot;
        const rotSeat = sl.rotY || 0;
        const yDasarKursi = terdekat.tempat.yDasar !== undefined ? terdekat.tempat.yDasar : sl.y;
        const asalDefault = {
          x: sl.x + Math.sin(rotSeat) * 0.90,
          y: yDasarKursi,
          z: sl.z + Math.cos(rotSeat) * 0.90,
          rotY: rotSeat
        };
        const asalMentah = sl.asal || ((Math.abs((kar.position.y || 0) - yDasarKursi) <= 0.45 && Math.hypot((kar.position.x || 0) - sl.x, (kar.position.z || 0) - sl.z) >= 0.72)
          ? { x: kar.position.x, y: kar.position.y, z: kar.position.z, rotY: (kar.rotation && kar.rotation.y) || 0 }
          : asalDefault);
        let asalAman = { ...asalMentah };
        if (typeof dorongKeluarKolisi3D === 'function' && typeof kumpulkanKotak3D === 'function' && konteks.kolisi3D !== false) {
          const skK = (kar.scale && kar.scale.y) || 1;
          const pAman = dorongKeluarKolisi3D(asalAman.x, asalAman.y, asalAman.z, skK, kumpulkanKotak3D(konteks), undefined, asalAman.rotY || 0);
          asalAman.x = pAman.x;
          asalAman.z = pAman.z;
        }
        const poseTempat = terdekat.tempat.pose || 'duduk_pos';
        const modeTempat = poseTempat === 'duduk_cukur' ? 'kursiCukur' : (poseTempat === 'duduk_tunggu' ? 'kursiTunggu' : 'posRonda');
        sl.penghuni = kar;
        tempatBaru = {
          idTempat: terdekat.tempat.id,
          indeksSlot: terdekat.indeksSlot || 0,
          slotObj: sl,
          mode: modeTempat,
          pose: poseTempat,
          nama: terdekat.tempat.nama || 'Pos Ronda',
          x: sl.x, y: sl.y, z: sl.z, rotY: rotSeat,
          yDasar: yDasarKursi,
          asal: asalAman
        };
      } else if (konteks.hanyaTanah !== true && typeof cariKursiPenuhTerdekat === 'function' && cariKursiPenuhTerdekat(kar.position, { abaikan: kar, aktor: konteks.aktor })) {
        // Kursi di sekitar sedang diduduki karakter lain -> fungsi [Z] duduk dinonaktifkan sampai kursi kosong
        return false;
      } else {
        tempatBaru = {
          mode: 'tanah',
          pose: 'duduk_santai',
          nama: 'Rumput / Jalan',
          x: kar.position.x, y: kar.position.y, z: kar.position.z,
          rotY: (kar.rotation && kar.rotation.y) || 0,
          asal: null
        };
      }
    } else {
      tempatBaru = { mode: 'tanah', pose: 'duduk_santai', nama: 'Rumput / Jalan', asal: null };
    }

    state.dudukTempat = tempatBaru;
    state.sedangDuduk = true;
    if (konteks.instan) {
      if (kar && kar.position && tempatBaru.mode !== 'tanah') {
        kar.position.set(tempatBaru.x, tempatBaru.y, tempatBaru.z);
        if (kar.rotation) kar.rotation.y = tempatBaru.rotY || 0;
      }
      state.transisiPose = null;
      return true;
    }

    const animMasukMap = {
      posRonda: 'duduk_pos_masuk',
      kursiCukur: 'duduk_cukur_masuk',
      kursiTunggu: 'duduk_tunggu_masuk'
    };
    state.transisiPose = {
      jenis: 'duduk_masuk',
      mode: tempatBaru.mode,
      anim: animMasukMap[tempatBaru.mode] || 'duduk_santai_masuk',
      progres: 0,
      durasi: 0.74,
      awalX: kar && kar.position ? kar.position.x : (tempatBaru.x || 0),
      awalY: kar && kar.position ? kar.position.y : (tempatBaru.y || 0),
      awalZ: kar && kar.position ? kar.position.z : (tempatBaru.z || 0),
      awalRotY: kar && kar.rotation ? kar.rotation.y : (tempatBaru.rotY || 0),
      tempat: tempatBaru
    };
    return true;
  }

  function sedangJalan() {
    return !state.sedangJongkok && !state.sedangTiarap && !state.sedangDuduk && !sedangLari() && (state.jalanToggle || tombol.has('q'));
  }

  function sedangLari() {
    return !state.sedangJongkok && !state.sedangTiarap && !state.sedangDuduk && (state.lariToggle || tombol.has('shift') || tombol.has('r'));
  }

  function arahInput() {
    const kMaju = (tombol.has('w') ? 1 : 0) - (tombol.has('s') ? 1 : 0);
    const kSamping = (tombol.has('d') ? 1 : 0) - (tombol.has('a') ? 1 : 0);
    const maju = kMaju !== 0 ? kMaju : (state.analog.aktif ? state.analog.maju : 0);
    const samping = kSamping !== 0 ? kSamping : (state.analog.aktif ? state.analog.samping : 0);
    const mag = Math.hypot(maju, samping);
    return { maju, samping, kekuatan: Math.min(1, mag), bergerak: mag > 0.08 };
  }

  function perbaruiFisikaLompat(dt, skalaDunia = 1) {
    if (state.diTanah && state.kecepatanY === 0) return 0;
    state.tinggiLompat += state.kecepatanY * dt;
    state.kecepatanY -= A.gravitasi * skalaDunia * dt;
    if (state.tinggiLompat <= 0) {
      state.tinggiLompat = 0;
      state.kecepatanY = 0;
      state.diTanah = true;
    }
    return state.tinggiLompat;
  }

  // Hitung langkah gerak (dengan kolisi 3D: dinding, atap/kepala terbentur, atas objek, & wall sliding)
  function perbarui(dt, karakter, konteks = {}) {
    if (!karakter) return { bergerak: false, gerak: 'diam', tinggiLompat: 0, diTanah: true };
    if (state.jatuhMotor) return perbaruiJatuhMotor(dt, karakter, konteks);
    if (state.jetpack) return perbaruiJetpack(dt, karakter, konteks);
    if (state.parasut) return perbaruiParasut(dt, karakter, konteks);
    if (state.heliTanpaPilot) _perbaruiHeliTanpaPilot(dt, konteks);
    const input = arahInput();
    const autoJalan = !input.bergerak && (state.jalanToggle || tombol.has('q')) && !state.sedangDuduk && !state.transisiPose;
    const maju = autoJalan ? 1 : input.maju;
    const samping = input.samping;
    const bergerak = input.bergerak || autoJalan;

    if (state.transisiPose) {
      const tr = state.transisiPose;
      if (bergerak && tr.jenis === 'duduk_masuk') {
        aturDuduk(false, { ...konteks, karakter, instan: true });
        if (typeof opsi.padaUbahDuduk === 'function') opsi.padaUbahDuduk(false, null);
      } else {
        const langkah = Math.max(0.001, Math.min(0.1, dt || 0.016));
        tr.progres = Math.min(1, tr.progres + langkah / tr.durasi);
        const sm = tr.progres * tr.progres * (3 - 2 * tr.progres);
        if (tr.jenis === 'duduk_masuk' && tr.mode !== 'tanah' && tr.tempat && karakter.position) {
          // Motion warping duduk kursi: langkah ke pijakan depan kursi,
          // pinggul melengkung turun ke dudukan dengan settle.
          const _dari = { x: tr.awalX, y: tr.awalY, z: tr.awalZ, rotY: tr.awalRotY };
          const _ke = { x: tr.tempat.x, y: tr.tempat.y, z: tr.tempat.z, rotY: tr.tempat.rotY || 0 };
          const _wp = (typeof warpTitikGerak === 'function')
            ? warpTitikGerak(_dari, _ke, tr.progres, { angkatPijakan: 0.05, dipAntisipasi: 0.04, settle: 0.035 })
            : { x: _dari.x + (_ke.x - _dari.x) * sm, y: _dari.y + (_ke.y - _dari.y) * sm, z: _dari.z + (_ke.z - _dari.z) * sm, rotY: tr.awalRotY + selisihSudut(_ke.rotY, tr.awalRotY) * sm };
          karakter.position.set(_wp.x, _wp.y, _wp.z);
          if (karakter.rotation) karakter.rotation.y = _wp.rotY;
        } else if (tr.jenis === 'duduk_keluar' && tr.mode !== 'tanah' && tr.tujuan && karakter.position) {
          const _dari = { x: tr.awalX, y: tr.awalY, z: tr.awalZ, rotY: tr.awalRotY };
          const _ke = { x: tr.tujuan.x, y: tr.tujuan.y, z: tr.tujuan.z, rotY: tr.tujuan.rotY || 0 };
          const _wp = (typeof warpTitikGerak === 'function')
            ? warpTitikGerak(_dari, _ke, tr.progres, { angkatPijakan: 0.07, dipAntisipasi: 0.03, settle: 0.04 })
            : { x: _dari.x + (_ke.x - _dari.x) * sm, y: _dari.y + (_ke.y - _dari.y) * sm, z: _dari.z + (_ke.z - _dari.z) * sm, rotY: tr.awalRotY + selisihSudut(_ke.rotY, tr.awalRotY) * sm };
          karakter.position.set(_wp.x, _wp.y, _wp.z);
          if (karakter.rotation) karakter.rotation.y = _wp.rotY;
        }
        const namaAnimTransisi = tr.anim;
        const pTransisi = tr.progres;
        if (tr.progres >= 1) {
          if (tr.jenis === 'duduk_keluar' && tr.tempat && tr.tempat.slotObj && (!karakter || tr.tempat.slotObj.penghuni === karakter)) {
            tr.tempat.slotObj.penghuni = null;
          }
          state.transisiPose = null;
        }
        state.aktifInput = false;
        return {
          bergerak: false,
          lari: false,
          jongkok: false,
          tiarap: false,
          duduk: tr.jenis === 'duduk_masuk' || pTransisi < 1,
          modeDuduk: tr.mode,
          transisi: tr.jenis,
          progresAnimasi: pTransisi,
          gerak: namaAnimTransisi,
          tinggiLompat: 0,
          diTanah: true,
          diAir: false,
          berenang: false,
          dangkal: false,
          kedalamanAir: 0,
          terbenturDinding: false
        };
      }
    }

    if (state.sedangDuduk) {
      const sedangCukurPelanggan = state.dudukTempat && state.dudukTempat.pose === 'duduk_cukur' && typeof apakahSedangCukur === 'function' && apakahSedangCukur();
      if (bergerak && !sedangCukurPelanggan) {
        aturDuduk(false, { ...konteks, karakter, instan: state.dudukTempat && state.dudukTempat.mode === 'tanah' });
        if (typeof opsi.padaUbahDuduk === 'function') opsi.padaUbahDuduk(false, null);
        if (state.transisiPose && state.transisiPose.mode !== 'tanah') {
          aturDuduk(false, { ...konteks, karakter, instan: true });
        }
      } else {
        const dtTemp = state.dudukTempat || { mode: 'tanah', pose: 'duduk_santai' };
        if (dtTemp.mode !== 'tanah' && dtTemp.x !== undefined && karakter.position) {
          karakter.position.set(dtTemp.x, dtTemp.y, dtTemp.z);
          if (karakter.rotation) karakter.rotation.y = dtTemp.rotY || 0;
        }
        state.aktifInput = false;
        return {
          bergerak: false,
          lari: false,
          jongkok: false,
          tiarap: false,
          duduk: true,
          modeDuduk: dtTemp.mode,
          gerak: dtTemp.pose || 'duduk_santai',
          tinggiLompat: 0,
          diTanah: true,
          diAir: false,
          berenang: false,
          dangkal: false,
          kedalamanAir: 0,
          terbenturDinding: false
        };
      }
    }
    state.aktifInput = bergerak;
    const lari = sedangLari();
    const skalaDunia = konteks.skalaDunia || 1;
    const skalaKar = (karakter.scale && karakter.scale.y) || 1;
    const permAwal = typeof evaluasiPermukaanFisik === 'function'
      ? evaluasiPermukaanFisik(karakter.position.x, karakter.position.z, konteks)
      : null;

    let nx = karakter.position.x;
    let nz = karakter.position.z;
    let vx = 0, vz = 0;
    // Ramp gerak akar: kecepatan vektor nyata berakselerasi, mengerem, dan
    // berbelok bertahap (bukan seketika), agar gait/lean membaca percepatan
    // yang masuk akal dan berhenti tidak memotong langkah mendadak.
    if (!state.velGerakAkar) state.velGerakAkar = { x: 0, z: 0 };
    let targetVx = 0, targetVz = 0;

    if (bergerak) {
      const sudutKamera = konteks.sudutKamera || 0;
      const majuX = -Math.sin(sudutKamera), majuZ = -Math.cos(sudutKamera);
      const kananX = Math.cos(sudutKamera), kananZ = -Math.sin(sudutKamera);

      vx = majuX * maju + kananX * samping;
      vz = majuZ * maju + kananZ * samping;
      const panjang = Math.hypot(vx, vz) || 1;
      vx /= panjang;
      vz /= panjang;

      let laju = konteks.kecepatan !== undefined
        ? konteks.kecepatan
        : (state.sedangTiarap
          ? (konteks.kecepatanTiarap ?? A.kecepatanTiarap)
          : (state.sedangJongkok
            ? (konteks.kecepatanJongkok ?? A.kecepatanJongkok)
            : (lari ? (konteks.kecepatanLari ?? A.kecepatanLari) : (konteks.kecepatanJalan ?? A.kecepatanJalan))));
      if (permAwal && permAwal.diAir && typeof ATURAN_PHYSICS !== 'undefined') {
        const sedangRenang = permAwal.kedalaman >= ATURAN_PHYSICS.air.ambangBerenang * skalaKar && karakter.position.y <= permAwal.mukaAir + 0.1;
        if (sedangRenang) {
          laju = lari ? ATURAN_PHYSICS.karakter.kecepatanBerenangCepat : ATURAN_PHYSICS.karakter.kecepatanBerenang;
        } else if (permAwal.kedalaman > ATURAN_PHYSICS.air.ambangDangkal * skalaKar) {
          laju *= ATURAN_PHYSICS.air.pengaliKecepatanDangkal;
        }
      }

      const kekuatanInput = autoJalan ? 1 : Math.max(0.25, input.kekuatan || 1);
      targetVx = vx * laju * kekuatanInput;
      targetVz = vz * laju * kekuatanInput;
    }
    {
      const vel = state.velGerakAkar;
      const dvx = targetVx - vel.x, dvz = targetVz - vel.z;
      const dv = Math.hypot(dvx, dvz);
      const kecepatanKini = Math.hypot(vel.x, vel.z);
      const kecepatanTarget = Math.hypot(targetVx, targetVz);
      // Akselerasi lebih lembut dari pengereman; belok tajam saat lari
      // dibatasi gaya lateral agar arah berubah melengkung, bukan patah.
      const batasAksel = !state.diTanah ? 3.2
        : (kecepatanTarget < kecepatanKini - 0.05 ? 11.5 : (lari ? 8.5 : 7.0));
      const maksDelta = batasAksel * dt;
      if (dv > maksDelta && dv > 0) {
        vel.x += dvx / dv * maksDelta;
        vel.z += dvz / dv * maksDelta;
      } else {
        vel.x = targetVx; vel.z = targetVz;
      }
      if (Math.hypot(vel.x, vel.z) < 0.02 && !bergerak) { vel.x = 0; vel.z = 0; }
      state.kecepatanGerakAkar = Math.hypot(vel.x, vel.z);
      nx += vel.x * dt;
      nz += vel.z * dt;
      if (typeof konteks.jepit === 'function' && bergerak) {
        const j = konteks.jepit(nx, nz);
        nx = j.x;
        nz = j.z;
      }
    }

    // Jalur kolisi 3D penuh (jika kolisi.js tersedia & diaktifkan)
    if (typeof gerakDenganKolisi3D === 'function' && konteks.kolisi3D !== false) {
      const pDasar = konteks.pijakanDasar || konteks.pijakan || (() => (konteks.dasarY || 0));
      const res3D = gerakDenganKolisi3D({
        x: karakter.position.x,
        y: karakter.position.y,
        z: karakter.position.z,
        nx,
        nz,
        skala: skalaKar,
        pijakanDasar: pDasar,
        konteks: {
          ...konteks,
          sedangBerenang: Boolean(state.berenang),
          rotY: (karakter.rotation && karakter.rotation.y) || 0,
          sendi: karakter.userData && karakter.userData.sendi,
          punyaRansel: karakter.userData ? karakter.userData.punyaRansel !== false : true
        }
      });

      const permAkhir = res3D.permukaan || (typeof evaluasiPermukaanFisik === 'function'
        ? evaluasiPermukaanFisik(res3D.x, res3D.z, { ...konteks, pijakanDasar: pDasar })
        : null);

      let yBaru = karakter.position.y + state.kecepatanY * dt;
      let fisAir = { diAir: false, berenang: false, dangkal: false, gerakAir: null, kedalaman: 0 };

      const ambangRenangKar = (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.air.ambangBerenang : 0.68) * skalaKar;
      const tenggelamDiAirDalam = permAkhir && permAkhir.diAir && permAkhir.kedalaman >= ambangRenangKar &&
        karakter.position.y <= permAkhir.mukaAir - 0.1 * skalaKar &&
        res3D.lantaiY <= permAkhir.mukaAir - ambangRenangKar * 0.5;

      if (tenggelamDiAirDalam && typeof perbaruiFisikaAirKarakter === 'function') {
        fisAir = perbaruiFisikaAirKarakter({
          x: res3D.x,
          y: karakter.position.y,
          z: res3D.z,
          dt,
          waktu: konteks.waktu || 0,
          skala: skalaKar,
          kecepatanY: state.kecepatanY,
          inginNaik: tombol.has('space'),
          bergerak,
          lari
        }, permAkhir);
        yBaru = fisAir.y;
        state.kecepatanY = fisAir.kecepatanY;
        state.diTanah = true;
        state.tinggiLompat = 0;
      } else {
        if (permAkhir && permAkhir.diAir && typeof ATURAN_PHYSICS !== 'undefined' && permAkhir.kedalaman > ATURAN_PHYSICS.air.ambangDangkal * skalaKar) {
          fisAir.diAir = true;
          fisAir.dangkal = true;
          fisAir.kedalaman = permAkhir.kedalaman;
        }
        const diTanahSebelum = state.diTanah;
        if (!diTanahSebelum || state.kecepatanY !== 0) {
          state.kecepatanY -= A.gravitasi * skalaDunia * dt;
        }
        if (res3D.atapY !== null && yBaru + res3D.tinggiKarakter > res3D.atapY) {
          yBaru = Math.max(res3D.lantaiY, res3D.atapY - res3D.tinggiKarakter);
          if (state.kecepatanY > 0) state.kecepatanY = 0;
        }
        // Menapak mulus menuruni lereng bukit/rumput agar tidak memicu pose lompat (A-pose) saat berjalan turun
        const keluarAirKeDarat = state.berenang && res3D.lantaiY > yBaru;
        const turunLereng = diTanahSebelum && state.kecepatanY <= 0 &&
          yBaru > res3D.lantaiY && (yBaru - res3D.lantaiY) <= 0.45 * skalaKar;
        if (yBaru <= res3D.lantaiY || turunLereng || keluarAirKeDarat) {
          yBaru = res3D.lantaiY;
          state.kecepatanY = 0;
          state.diTanah = true;
        } else {
          state.diTanah = false;
        }
        state.tinggiLompat = Math.max(0, yBaru - res3D.lantaiY);
      }

      karakter.position.set(res3D.x, yBaru, res3D.z);
      state.diAir = fisAir.diAir;
      state.berenang = fisAir.berenang;
      if (fisAir.berenang) {
        state.sedangJongkok = false;
        state.sedangTiarap = false;
      }

      if (bergerak || state.kecepatanGerakAkar > 0.4) {
        const targetHadap = bergerak ? Math.atan2(vx, vz)
          : Math.atan2(state.velGerakAkar.x, state.velGerakAkar.z);
        const lajuPutarMaks = (lari ? 5.2 : 7.5) * dt;
        const dHadap = selisihSudut(targetHadap, karakter.rotation.y);
        karakter.rotation.y += Math.max(-lajuPutarMaks, Math.min(lajuPutarMaks,
          dHadap * Math.min(1, A.redamanPutar * dt)));
      }

      // Ambang pose lari RELATIF kecepatan konteks, bukan angka mati:
      // kecepatan lari lama peta 3,1 dan etalase 3,2 tidak pernah melewati
      // ambang lama 3,2, sehingga gerak selalu 'jalan' dan lean/siku
      // lari tidak pernah ter-render walau tombol LARI aktif.
      const ambangLari = ((konteks.kecepatanJalan ?? A.kecepatanJalan)
        + (konteks.kecepatanLari ?? A.kecepatanLari)) / 2;
      const animJalanJongkok = (typeof DAFTAR_ANIMASI !== 'undefined' && DAFTAR_ANIMASI.jalan_jongkok) ? 'jalan_jongkok' : 'jongkok';
      const animJalanTiarap = (typeof DAFTAR_ANIMASI !== 'undefined' && DAFTAR_ANIMASI.jalan_tiarap) ? 'jalan_tiarap' : 'tiarap';
      const gerakLantai = fisAir.berenang
        ? (fisAir.gerakAir || 'mengambang')
        : (state.sedangTiarap
          ? (bergerak ? animJalanTiarap : 'tiarap')
          : (state.sedangJongkok
            ? (bergerak ? animJalanJongkok : 'jongkok')
            : ((bergerak || state.kecepatanGerakAkar > 0.45) ? (lari && state.kecepatanGerakAkar > ambangLari ? 'lari' : 'jalan') : (konteks.gerakCadangan || 'diam'))));
      const gerakAnimasi = (!state.diTanah && !fisAir.berenang) ? 'lompat' : gerakLantai;
      return {
        bergerak,
        lari,
        jongkok: state.sedangJongkok,
        tiarap: state.sedangTiarap,
        gerak: gerakAnimasi,
        tinggiLompat: state.tinggiLompat,
        diTanah: state.diTanah,
        diAir: fisAir.diAir,
        berenang: fisAir.berenang,
        dangkal: fisAir.dangkal,
        kedalamanAir: fisAir.kedalaman || 0,
        terbenturDinding: res3D.terbenturDinding
      };
    }

    // Fallback tanpa kolisi.js
    const tinggiLompat = perbaruiFisikaLompat(dt, skalaDunia);
    const gerakLantai = bergerak ? (lari ? 'lari' : 'jalan') : (konteks.gerakCadangan || 'diam');
    const gerakAnimasi = !state.diTanah ? 'lompat' : gerakLantai;

    if (bergerak) {
      if (typeof konteks.pijakan === 'function') {
        let ny = konteks.pijakan(nx, nz);
        if (ny === null) {
          const nyX = konteks.pijakan(nx, karakter.position.z);
          const nyZ = konteks.pijakan(karakter.position.x, nz);
          if (nyX !== null) { nz = karakter.position.z; ny = nyX; }
          else if (nyZ !== null) { nx = karakter.position.x; ny = nyZ; }
        }
        if (ny !== null && ny !== undefined) karakter.position.set(nx, ny + tinggiLompat, nz);
      } else {
        karakter.position.set(nx, (konteks.dasarY || 0) + tinggiLompat, nz);
      }
      const targetHadap = Math.atan2(vx, vz);
      karakter.rotation.y += selisihSudut(targetHadap, karakter.rotation.y) * Math.min(1, A.redamanPutar * dt);
    } else if (typeof konteks.pijakan === 'function') {
      const ny = konteks.pijakan(karakter.position.x, karakter.position.z);
      if (ny !== null && ny !== undefined) karakter.position.y = ny + tinggiLompat;
    } else if (konteks.dasarY !== undefined) {
      karakter.position.y = konteks.dasarY + tinggiLompat;
    }

    return {
      bergerak,
      lari,
      gerak: gerakAnimasi,
      tinggiLompat,
      diTanah: state.diTanah
    };
  }

  function cariMobilTerdekat(posisi, daftarMobil, jarakMaks = A.jarakMasukMobil) {
    if (!posisi || !Array.isArray(daftarMobil)) return null;
    let terbaik = null, jMin = 1; // skor jarak ternormalisasi terhadap batas tiap kendaraan
    for (let i = 0; i < daftarMobil.length; i++) {
      const m = daftarMobil[i];
      const kd = m && m.userData && m.userData.kendaraan;
      if (!m || !kd || kd.tidakKendarai || !m.position) continue;
      let d = Math.hypot(m.position.x - posisi.x, m.position.z - posisi.z);
      if (kd.titikMasuk) {
        const pm = _posLokalMobil(m, kd.titikMasuk.x || 0, 0, kd.titikMasuk.z || 0);
        d = Math.min(d, Math.hypot(pm.x - posisi.x, pm.z - posisi.z));
      }
      if (typeof kd.ambangZ === 'number' && Math.abs(kd.ambangZ) > 0.4) {
        const pk = _posLokalMobil(m, 0, 0, kd.ambangZ);
        d = Math.min(d, Math.hypot(pk.x - posisi.x, pk.z - posisi.z));
      }
      // Kendaraan besar (pesawat) punya jangkauan boarding sendiri agar E
      // bekerja dari titik spawn di samping hidungnya.
      const batasKendaraan = Math.max(jarakMaks, kd.jarakNaik || 0);
      const skor = d / batasKendaraan;
      if (d <= batasKendaraan && skor <= jMin) { jMin = skor; terbaik = m; }
    }
    return terbaik;
  }

  function _posLokalMobil(mobil, lx, ly, lz, ikutiWheelie = false) {
    let bx = lx, by = ly, bz = lz;
    const kd = mobil && mobil.userData && mobil.userData.kendaraan;
    const sw = ikutiWheelie && kd ? (kd.sudutWheelie || 0) : 0;
    if (sw && kd && kd.titikPorosWheelie) {
      const py = kd.titikPorosWheelie.y || 0;
      const pz = kd.titikPorosWheelie.z || 0;
      const dy = by - py;
      const dz = bz - pz;
      const rxW = -sw;
      const cw = Math.cos(rxW), swSin = Math.sin(rxW);
      by = py + dy * cw - dz * swSin;
      bz = pz + dy * swSin + dz * cw;
    }
    const ry = (mobil.rotation && mobil.rotation.y) || 0;
    const rx = (mobil.rotation && mobil.rotation.x) || 0;
    const rz = (mobil.rotation && mobil.rotation.z) || 0;
    // Transformasi lokal kursi mengikuti pitch & roll agar pengemudi selalu menempel di kursi.
    // Tepat untuk urutan Euler 'XYZ' (roll, lalu yaw, lalu pitch) — penting untuk kursi
    // kapsul roket yang tinggi (y 14,2) saat roket miring jauh; untuk mobil/heli
    // sudutnya kecil sehingga hasilnya praktis sama seperti pendekatan lama.
    const x0 = bx * Math.cos(rz) - by * Math.sin(rz);
    const y0 = bx * Math.sin(rz) + by * Math.cos(rz);
    const c = Math.cos(ry), s = Math.sin(ry);
    const x1 = x0 * c + bz * s;
    const z1 = -x0 * s + bz * c;
    return {
      x: mobil.position.x + x1,
      y: mobil.position.y + y0 * Math.cos(rx) - z1 * Math.sin(rx),
      z: mobil.position.z + y0 * Math.sin(rx) + z1 * Math.cos(rx)
    };
  }

  function sinkronKarakterDiMobil(mobil, karakter) {
    if (!mobil || !karakter || !mobil.position || !karakter.position) return;
    const kd = (mobil.userData && mobil.userData.kendaraan) || {};
    const kursi = kd.kursiSupir || { x: -0.38, y: 0.26, z: -0.02 };
    const yDasarBodi = kd.porosWheelie && kd.titikPorosWheelie ? kd.titikPorosWheelie.y : 0;
    const ayunY = kd.bodi && kd.bodi.position ? ((kd.bodi.position.y || 0) + yDasarBodi) : 0;
    const wp = _posLokalMobil(mobil, kursi.x, kursi.y + ayunY, kursi.z, true);
    karakter.position.set(wp.x, wp.y, wp.z);
    if (karakter.rotation) {
      if ('order' in karakter.rotation) karakter.rotation.order = 'YXZ';
      karakter.rotation.y = (mobil.rotation && mobil.rotation.y) || 0;
      karakter.rotation.x = ((mobil.rotation && mobil.rotation.x) || 0) - (kd.sudutWheelie || 0);
      karakter.rotation.z = (mobil.rotation && mobil.rotation.z) || 0;
    }
    if (typeof aturPeganganKemudi === 'function') {
      aturPeganganKemudi(karakter, state.sudutStir || kd.sudutStir || 0, kd.jenis || 'mobil');
    }
  }

  function cariPosisiKeluar(mobil, karakter, konteks = {}) {
    const kd = (mobil.userData && mobil.userData.kendaraan) || {};
    const adalahRoda2 = kd.jenis === 'motor' || kd.jenis === 'skuter';
    const jarakSisi = adalahRoda2 ? 0.95 : (kd.offsetAmbang || 1.55);
    const ambangZ = typeof kd.ambangZ === 'number' ? kd.ambangZ : -0.05;
    const jarakUjung = adalahRoda2 ? 1.65 : Math.max(2.8, ((kd.panjang || 4.3) * 0.5) + 0.75);
    const skAsli = state.skalaAsliKarakter || 1;
    const ry = (mobil.rotation && mobil.rotation.y) || 0;
    const kandidat = [
      { lx: -jarakSisi, lz: ambangZ, sisi: 'kanan' },
      { lx: jarakSisi, lz: ambangZ, sisi: 'kiri' },
      { lx: 0, lz: -jarakUjung, sisi: 'kanan' },
      { lx: 0, lz: jarakUjung, sisi: 'kanan' }
    ];
    const pDasar = konteks.pijakanDasar || konteks.pijakan;
    const yAirKeluar = (tx, tz, yDasar) => {
      if (typeof evaluasiPermukaanFisik !== 'function') return yDasar;
      const perm = evaluasiPermukaanFisik(tx, tz, { ...konteks, pijakanDasar: pDasar });
      if (!perm) return yDasar;
      const ambang = (ATURAN_PHYSICS.air.ambangBerenang || 0.68) * skAsli;
      if (perm.kedalaman >= ambang) {
        return Math.max(perm.tinggiDasar + 0.02, perm.mukaAir - ATURAN_PHYSICS.air.kedalamanApungKarakter * skAsli);
      }
      return perm.tinggiDasar;
    };
    let hasil = { ..._posLokalMobil(mobil, -jarakSisi, 0, ambangZ), sisi: 'kanan' };
    hasil.y = yAirKeluar(hasil.x, hasil.z, mobil.position.y);
    // Helikopter mendarat di helipad atap (mis. Ryulab City Tower): karakter
    // turun ke permukaan pad/atap, bukan jatuh menembus gedung ke tanah.
    const permukaanHeli = kd.jenis === 'helikopter'
      && typeof ambilPermukaanPendaratanHelikopter === 'function'
      ? ambilPermukaanPendaratanHelikopter(mobil.position.x, mobil.position.z) : null;
    for (const k of kandidat) {
      const wp = _posLokalMobil(mobil, k.lx, 0, k.lz);
      if (permukaanHeli) {
        const permKandidat = ambilPermukaanPendaratanHelikopter(wp.x, wp.z);
        if (!permKandidat) continue;
        hasil = { x: wp.x, y: permKandidat.yPermukaan, z: wp.z, sisi: k.sisi };
        break;
      }
      const yD = typeof ambilTinggiDasarFisik === 'function'
        ? ambilTinggiDasarFisik(wp.x, wp.z, { ...konteks, pijakanDasar: pDasar })
        : (typeof pDasar === 'function' ? pDasar(wp.x, wp.z) : mobil.position.y);
      if (yD === null || yD === undefined) continue;
      if (typeof gerakDenganKolisi3D === 'function' && karakter) {
        const cek = gerakDenganKolisi3D({
          x: wp.x, y: yD, z: wp.z, nx: wp.x, nz: wp.z, skala: skAsli,
          pijakanDasar: pDasar,
          konteks: { ...konteks, rotY: ry, sendi: karakter.userData && karakter.userData.sendi }
        });
        if (!cek.terbenturDinding) {
          hasil = { x: cek.x, y: yAirKeluar(cek.x, cek.z, cek.lantaiY), z: cek.z, sisi: k.sisi };
          break;
        }
      } else {
        hasil = { x: wp.x, y: yAirKeluar(wp.x, wp.z, yD), z: wp.z, sisi: k.sisi };
        break;
      }
    }
    return hasil;
  }

  function masukMobil(mobil, karakter, opsi = {}) {
    if (!mobil || !mobil.userData || !mobil.userData.kendaraan || state.transisiMobil) return false;
    const kd = mobil.userData.kendaraan;
    const adalahRoda2 = kd.jenis === 'motor' || kd.jenis === 'skuter';
    const skalaSupir = kd.skalaSupir || (adalahRoda2 ? 0.72 : 0.48);
    const awalSkala = (karakter && karakter.scale && karakter.scale.y) || 1;
    state.skalaAsliKarakter = awalSkala;
    state.mobilAktif = mobil;
    state.kelajuanMobil = 0;
    state.sudutStir = 0;
    state.sedangTurbo = false;
    state.suspensi.depan = 0;
    state.suspensi.belakang = 0;
    state.suspensi.vDepan = 0;
    state.suspensi.vBelakang = 0;
    state.suspensi.yLalu = mobil && mobil.position ? mobil.position.y : null;
    state.wheelie.sudut = 0;
    state.wheelie.vSudut = 0;
    state.wheelie.aktif = false;
    state.wheelie.target = 0;
    state.wheelie.menyentuhTanah = false;
    state.wheelie.impulsTurun = 0;
    state.jatuhMotor = null;
    if (mobil.userData && mobil.userData.dinamika) {
      mobil.userData.dinamika.sedangJatuh = false;
      mobil.userData.dinamika.vx = 0;
      mobil.userData.dinamika.vz = 0;
      mobil.userData.dinamika.vRotY = 0;
    }
    kd.rollJatuh = 0;
    kd.sudutWheelie = 0;
    // Roket crash/mendarat miring tidak boleh snap tegak hanya karena pemain naik lagi;
    // reset [R] di kontrol roket yang menegakkannya kembali ke landasan.
    if (mobil.rotation && kd.jenis !== 'roket' && kd.jenis !== 'pesawat') { mobil.rotation.z = 0; mobil.rotation.x = 0; }
    if (kd.jenis === 'roket' || kd.jenis === 'pesawat') {
      // Bersihkan arah lama (mis. panah yang tadi berarti WASD saat berjalan)
      // agar tidak terbaca sebagai throttle/miring begitu duduk di kapsul.
      ['w', 'a', 's', 'd', 'panahAtas', 'panahBawah', 'panahKi', 'panahKa'].forEach(t => tombol.delete(t));
    }
    state.sedangJongkok = false;
    state.sedangTiarap = false;
    state.sedangDuduk = false;
    state.dudukTempat = null;
    state.diTanah = true;
    state.kecepatanY = 0;
    state.tinggiLompat = 0;

    if (opsi.instan) {
      state.sedangMengemudi = true;
      state.transisiMobil = null;
      if (typeof aturPintuMobil === 'function') aturPintuMobil(mobil, 'semua', 0);
      if (kd.standar && kd.standar.rotation) {
        kd.standar.rotation.x = 1.48;
        kd.standar.rotation.z = -0.03;
      }
      if (typeof putarRodaMobil === 'function') {
        putarRodaMobil(mobil, 0, 0, { akselerasi: 0, turbo: false, rem: false, kecepatan: 0, aktif: true, lampuAktif: state.lampuAktif });
      }
      if (karakter) {
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') {
          karakter.scale.setScalar(Math.min(awalSkala, skalaSupir));
        }
        sinkronKarakterDiMobil(mobil, karakter);
      }
      return true;
    }

    // Tentukan sisi masuk paling dekat dengan karakter (kanan/kiri)
    const offsetAmbang = adalahRoda2 ? 0.92 : (kd.offsetAmbang || 1.45);
    const ambangZ = typeof kd.ambangZ === 'number' ? kd.ambangZ : -0.05;
    const pKanan = _posLokalMobil(mobil, -offsetAmbang, 0, ambangZ);
    const pKiri = _posLokalMobil(mobil, offsetAmbang, 0, ambangZ);
    let sisi = 'kanan';
    if (karakter && karakter.position) {
      const dKa = Math.hypot(karakter.position.x - pKanan.x, karakter.position.z - pKanan.z);
      const dKi = Math.hypot(karakter.position.x - pKiri.x, karakter.position.z - pKiri.z);
      if (dKi + 0.15 < dKa) sisi = 'kiri';
    }
    if (kd.pintu && kd.pintu[sisi]) kd.pintu[sisi].target = 1;
    state.sedangMengemudi = false;
    state.transisiMobil = {
      jenis: 'masuk',
      jenisKendaraan: kd.jenis || 'mobil',
      sisi,
      progres: 0,
      // Naik gantry ke kapsul roket (kursi y 14,2) lebih lama dari masuk mobil.
      durasi: adalahRoda2 ? 0.68 : (kd.jenis === 'roket' ? 1.6 : 1.15),
      mobil,
      skalaSupir: Math.min(awalSkala, skalaSupir),
      awalSkala,
      awalPos: karakter && karakter.position
        ? { x: karakter.position.x, y: karakter.position.y, z: karakter.position.z }
        : _posLokalMobil(mobil, sisi === 'kiri' ? offsetAmbang : -offsetAmbang, 0, ambangZ),
      awalRotY: karakter && karakter.rotation ? karakter.rotation.y : 0
    };
    return true;
  }

  function keluarMobil(karakter, konteks = {}) {
    const mobil = state.mobilAktif;
    if (!mobil) return false;
    const kd = (mobil.userData && mobil.userData.kendaraan) || {};
    const adalahRoda2 = kd.jenis === 'motor' || kd.jenis === 'skuter';
    state.kelajuanMobil = 0;
    state.sudutStir = 0;
    state.sedangTurbo = false;
    state.suspensi.depan = 0;
    state.suspensi.belakang = 0;
    state.suspensi.vDepan = 0;
    state.suspensi.vBelakang = 0;
    state.suspensi.yLalu = mobil && mobil.position ? mobil.position.y : null;
    state.wheelie.sudut = 0;
    state.wheelie.vSudut = 0;
    state.wheelie.aktif = false;
    kd.sudutWheelie = 0;
    if (typeof putarRodaMobil === 'function') {
      putarRodaMobil(mobil, 0, 0, { akselerasi: 0, turbo: false, rem: false, kecepatan: 0, aktif: false, lampuAktif: false, sudutWheelie: 0 });
    }
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(mobil);

    const tujuan = cariPosisiKeluar(mobil, karakter, konteks);
    const skAsli = state.skalaAsliKarakter || 1;

    if (konteks.instan || !karakter) {
      state.sedangMengemudi = false;
      state.transisiMobil = null;
      state.mobilAktif = null;
      if (typeof aturPintuMobil === 'function') aturPintuMobil(mobil, 'semua', 0);
      if (kd.standar && kd.standar.rotation) {
        kd.standar.rotation.x = 0.10;
        kd.standar.rotation.z = -0.28;
      }
      if (karakter) {
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') {
          karakter.scale.setScalar(skAsli);
        }
        karakter.position.set(tujuan.x, tujuan.y, tujuan.z);
        if (karakter.rotation) karakter.rotation.y = (mobil.rotation && mobil.rotation.y) || 0;
      }
      return true;
    }

    if (kd.pintu && kd.pintu[tujuan.sisi]) kd.pintu[tujuan.sisi].target = 1;
    state.sedangMengemudi = false;
    state.transisiMobil = {
      jenis: 'keluar',
      jenisKendaraan: kd.jenis || 'mobil',
      sisi: tujuan.sisi,
      progres: 0,
      durasi: adalahRoda2 ? 0.64 : (kd.jenis === 'roket' ? 1.6 : 1.10),
      mobil,
      skalaSupir: kd.skalaSupir || (adalahRoda2 ? 0.72 : 0.48),
      skalaAsli: skAsli,
      tujuanPos: { x: tujuan.x, y: tujuan.y, z: tujuan.z },
      tujuanRotY: (mobil.rotation && mobil.rotation.y) || 0
    };
    return true;
  }

  function perbaruiTransisiMobil(dt, karakter) {
    const tr = state.transisiMobil;
    if (!tr || !tr.mobil) return null;
    const mobil = tr.mobil;
    const kd = (mobil.userData && mobil.userData.kendaraan) || {};
    const jenisK = tr.jenisKendaraan || kd.jenis || 'mobil';
    if (jenisK === 'helikopter') {
      // Start the rotor as soon as W is pressed, even while the boarding animation finishes.
      const mintaRotor = !!kd.permintaanLepasLandas || tombol.has('w');
      const targetRotor = mintaRotor ? 27 : 0;
      const langkahRotor = Math.max(0.001, Math.min(0.05, Number(dt) || 1 / 60));
      kd.kecepatanRotor = (kd.kecepatanRotor || 0) + (targetRotor - (kd.kecepatanRotor || 0)) * Math.min(1, langkahRotor * (mintaRotor ? 3.8 : 1.8));
      if (kd.rotorMain) kd.rotorMain.rotation.y += langkahRotor * kd.kecepatanRotor;
      if (kd.rotorTail) kd.rotorTail.rotation.z += langkahRotor * kd.kecepatanRotor * 1.28;
      kd.mesinAktif = mintaRotor;
    }
    const adalahRoda2 = jenisK === 'motor' || jenisK === 'skuter';
    const kursi = kd.kursiSupir || { x: adalahRoda2 ? 0 : -0.38, y: jenisK === 'skuter' ? 0.45 : (adalahRoda2 ? 0.49 : 0.26), z: adalahRoda2 ? -0.22 : -0.02 };
    const wpKursi = _posLokalMobil(mobil, kursi.x, kursi.y, kursi.z);
    const ambangOffset = adalahRoda2 ? 0.92 : (kd.offsetAmbang || 1.48);
    const ambangZ = typeof kd.ambangZ === 'number' ? kd.ambangZ : -0.05;
    const ambangX = tr.sisi === 'kiri' ? ambangOffset : -ambangOffset;
    const wpAmbang = _posLokalMobil(mobil, ambangX, 0, ambangZ);
    const ryMobil = (mobil.rotation && mobil.rotation.y) || 0;
    const pintuSisi = kd.pintu && kd.pintu[tr.sisi];
    const namaAnim = tr.jenis === 'masuk'
      ? (kd.poseMasuk || (jenisK === 'skuter' ? 'masuk_skuter' : (jenisK === 'motor' ? 'masuk_motor' : 'masuk_mobil')))
      : (kd.poseKeluar || (jenisK === 'skuter' ? 'keluar_skuter' : (jenisK === 'motor' ? 'keluar_motor' : 'keluar_mobil')));

    tr.progres = Math.min(1, tr.progres + dt / tr.durasi);
    const p = tr.progres;

    if (tr.jenis === 'masuk') {
      if (p < 0.32) {
        const f = p / 0.32;
        if (pintuSisi) pintuSisi.target = 1;
        if (karakter && karakter.position) {
          karakter.position.set(
            tr.awalPos.x + (wpAmbang.x - tr.awalPos.x) * f,
            tr.awalPos.y + (wpAmbang.y - tr.awalPos.y) * f,
            tr.awalPos.z + (wpAmbang.z - tr.awalPos.z) * f
          );
          const rotPintu = ryMobil + (tr.sisi === 'kiri' ? -Math.PI * 0.5 : Math.PI * 0.5);
          if (karakter.rotation) karakter.rotation.y = tr.awalRotY + selisihSudut(rotPintu, tr.awalRotY) * f;
        }
      } else if (p < 0.78) {
        const f = (p - 0.32) / 0.46;
        const sm = f * f * (3 - 2 * f);
        if (pintuSisi) pintuSisi.target = 1;
        if (karakter && karakter.position) {
          const _wpNaik = (typeof warpTitikGerak === 'function')
            ? warpTitikGerak(wpAmbang, wpKursi, f, { angkatPijakan: 0.14, dipAntisipasi: 0.05, settle: 0.03 })
            : { x: wpAmbang.x + (wpKursi.x - wpAmbang.x) * sm, y: wpAmbang.y + (wpKursi.y - wpAmbang.y) * sm + Math.sin(f * Math.PI) * 0.06, z: wpAmbang.z + (wpKursi.z - wpAmbang.z) * sm };
          karakter.position.set(_wpNaik.x, _wpNaik.y, _wpNaik.z);
          const sk = tr.awalSkala + (tr.skalaSupir - tr.awalSkala) * sm;
          if (karakter.scale && typeof karakter.scale.setScalar === 'function') karakter.scale.setScalar(sk);
          const rotPintu = ryMobil + (tr.sisi === 'kiri' ? -Math.PI * 0.5 : Math.PI * 0.5);
          if (karakter.rotation) karakter.rotation.y = rotPintu + selisihSudut(ryMobil, rotPintu) * sm;
        }
      } else {
        if (pintuSisi) pintuSisi.target = 0;
        if (karakter && karakter.scale && typeof karakter.scale.setScalar === 'function') {
          karakter.scale.setScalar(tr.skalaSupir);
        }
        sinkronKarakterDiMobil(mobil, karakter);
      }

      if (typeof perbaruiPintuMobil === 'function') perbaruiPintuMobil(mobil, dt, 5.0);
      if (kd.standar && kd.standar.rotation) {
        const lipat = Math.min(1, p * 1.4);
        kd.standar.rotation.x = 0.10 + lipat * 1.38;
        kd.standar.rotation.z = -0.28 + lipat * 0.25;
      }
      if (typeof animasikan === 'function' && karakter && karakter.userData && karakter.userData.sendi) {
        animasikan(karakter, namaAnim, p);
      }
      if (p >= 1) {
        if (pintuSisi) pintuSisi.target = 0;
        if (kd.standar && kd.standar.rotation) {
          kd.standar.rotation.x = 1.48;
          kd.standar.rotation.z = -0.03;
        }
        state.transisiMobil = null;
        state.sedangMengemudi = true;
        if (typeof putarRodaMobil === 'function') {
          putarRodaMobil(mobil, 0, 0, { akselerasi: 0, turbo: false, rem: false, kecepatan: 0, aktif: true, lampuAktif: state.lampuAktif });
        }
        sinkronKarakterDiMobil(mobil, karakter);
      }
      return {
        mengemudi: true,
        jenis: kd.jenis || 'mobil',
        transisi: 'masuk',
        animasi: namaAnim,
        progresAnimasi: p,
        kecepatan: 0,
        rotor: Math.round(Math.min(100, ((kd.kecepatanRotor || 0) / 30) * 100)),
        mesinAktif: !!kd.mesinAktif,
        ketinggian: Math.max(0, (mobil.position && mobil.position.y) || 0),
        fase: kd.fase || 'landasan',
        bahanBakar: kd.bahanBakar !== undefined ? kd.bahanBakar : 100,
        throttle: 0,
        pesan: jenisK === 'roket' ? 'Naik ke kapsul…' : undefined,
        turbo: false,
        sudutStir: 0,
        terbentur: false,
        gerakKamera: 'diam'
      };
    }

    // Transisi keluar mobil
    const targetKeluar = tr.tujuanPos || wpAmbang;
    if (p < 0.28) {
      if (pintuSisi) pintuSisi.target = 1;
      sinkronKarakterDiMobil(mobil, karakter);
    } else if (p < 0.74) {
      const f = (p - 0.28) / 0.46;
      const sm = f * f * (3 - 2 * f);
      if (pintuSisi) pintuSisi.target = 1;
      if (typeof lepasTargetTangan === 'function') lepasTargetTangan(karakter, 'kemudi');
      if (karakter && karakter.position) {
        const _wpTurun = (typeof warpTitikGerak === 'function')
          ? warpTitikGerak(wpKursi, targetKeluar, f, { angkatPijakan: 0.12, dipAntisipasi: 0.04, settle: 0.05 })
          : { x: wpKursi.x + (targetKeluar.x - wpKursi.x) * sm, y: wpKursi.y + (targetKeluar.y - wpKursi.y) * sm + Math.sin(f * Math.PI) * 0.06, z: wpKursi.z + (targetKeluar.z - wpKursi.z) * sm };
        karakter.position.set(_wpTurun.x, _wpTurun.y, _wpTurun.z);
        const sk = tr.skalaSupir + (tr.skalaAsli - tr.skalaSupir) * sm;
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') karakter.scale.setScalar(sk);
        const rotHadap = ryMobil + (tr.sisi === 'kiri' ? Math.PI * 0.4 : -Math.PI * 0.4);
        if (karakter.rotation) karakter.rotation.y = ryMobil + selisihSudut(rotHadap, ryMobil) * sm;
      }
    } else {
      const f = (p - 0.74) / 0.26;
      if (pintuSisi) pintuSisi.target = 0;
      if (karakter && karakter.position) {
        karakter.position.set(targetKeluar.x, targetKeluar.y, targetKeluar.z);
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') karakter.scale.setScalar(tr.skalaAsli);
        const rotHadap = ryMobil + (tr.sisi === 'kiri' ? Math.PI * 0.4 : -Math.PI * 0.4);
        if (karakter.rotation) karakter.rotation.y = rotHadap + selisihSudut(ryMobil, rotHadap) * f;
      }
    }

    if (typeof perbaruiPintuMobil === 'function') perbaruiPintuMobil(mobil, dt, 5.0);
    if (kd.standar && kd.standar.rotation) {
      kd.standar.rotation.x = 1.48 - p * 1.38;
      kd.standar.rotation.z = -0.03 - p * 0.25;
    }
    if (typeof animasikan === 'function' && karakter && karakter.userData && karakter.userData.sendi) {
      animasikan(karakter, namaAnim, p);
    }
    if (p >= 1) {
      if (pintuSisi) pintuSisi.target = 0;
      if (kd.standar && kd.standar.rotation) {
        kd.standar.rotation.x = 0.10;
        kd.standar.rotation.z = -0.28;
      }
      if (karakter) {
        karakter.position.set(targetKeluar.x, targetKeluar.y, targetKeluar.z);
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') karakter.scale.setScalar(tr.skalaAsli);
        if (karakter.rotation) {
          karakter.rotation.y = tr.tujuanRotY;
          karakter.rotation.x = 0;
          karakter.rotation.z = 0;
        }
      }
      state.transisiMobil = null;
      state.sedangMengemudi = false;
      state.mobilAktif = null;
    }
    return {
      mengemudi: true,
      jenis: kd.jenis || 'mobil',
      transisi: 'keluar',
      animasi: namaAnim,
      progresAnimasi: p,
      kecepatan: 0,
      rotor: Math.round(Math.min(100, ((kd.kecepatanRotor || 0) / 30) * 100)),
      mesinAktif: !!kd.mesinAktif,
      ketinggian: Math.max(0, (mobil.position && mobil.position.y) || 0),
      fase: kd.fase || 'landasan',
      bahanBakar: kd.bahanBakar !== undefined ? kd.bahanBakar : 100,
      throttle: 0,
      pesan: jenisK === 'roket' ? 'Turun dari kapsul…' : undefined,
      turbo: false,
      sudutStir: 0,
      terbentur: false,
      gerakKamera: 'diam'
    };
  }

  function picuJatuhDariMotor(mobil, karakter, info = {}) {
    if (!mobil || !karakter) return null;
    const kd = (mobil.userData && mobil.userData.kendaraan) || {};
    const jenisK = kd.jenis || 'motor';
    const ry = (mobil.rotation && mobil.rotation.y) || 0;
    const kecepatan = Math.max(8, info.kecepatanImpak || Math.abs(state.kelajuanMobil) || 12);
    const nx = info.nx || 0, nz = info.nz || 0;
    const arahDefleksi = (Math.cos(ry) * nx - Math.sin(ry) * nz) >= 0 ? 1 : -1;

    // 1. Lepas kendaraan & jalankan fisika motor tumbang/meluncur miring ke samping
    mobil.userData = mobil.userData || {};
    const din = mobil.userData.dinamika || { vx: 0, vz: 0, vRotY: 0 };
    const sudutLuncur = ry + arahDefleksi * 0.28;
    const vMotorLuncur = Math.min(22, kecepatan * 0.56);
    din.vx = Math.sin(sudutLuncur) * vMotorLuncur + nx * 2.2;
    din.vz = Math.cos(sudutLuncur) * vMotorLuncur + nz * 2.2;
    din.vRotY = arahDefleksi * Math.min(4.2, 1.4 + kecepatan * 0.10);
    din.sedangJatuh = true;
    din.arahRollJatuh = arahDefleksi;
    mobil.userData.dinamika = din;

    kd.sudutWheelie = 0;
    kd.turbo = false;
    if (typeof putarRodaMobil === 'function') {
      putarRodaMobil(mobil, 0, arahDefleksi * 0.45, {
        akselerasi: 0, turbo: false, rem: false, kecepatan: 0, aktif: false, lampuAktif: false, sudutWheelie: 0
      });
    }
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(mobil);

    // 2. Terpelantingkan pengendara ke depan dari jok motor dengan skala penuh & kecepatan balistik
    const kursi = kd.kursiSupir || { x: 0, y: 0.58, z: -0.14 };
    const posMulai = _posLokalMobil(mobil, kursi.x, kursi.y + 0.15, kursi.z + 0.25, true);
    const skAsli = state.skalaAsliKarakter || 1;
    const sudutTerlempar = ry - arahDefleksi * 0.14;
    const vHorizontal = Math.min(24, kecepatan * 0.64);
    const vVertikal = Math.max(4.4, Math.min(7.8, 3.6 + kecepatan * 0.18));

    karakter.position.set(posMulai.x, posMulai.y, posMulai.z);
    if (karakter.rotation) {
      karakter.rotation.order = 'YXZ';
      karakter.rotation.x = 0;
      karakter.rotation.z = 0;
      karakter.rotation.y = sudutTerlempar;
    }

    state.sedangMengemudi = false;
    state.transisiMobil = null;
    state.mobilAktif = null;
    state.kelajuanMobil = 0;
    state.sudutStir = 0;
    state.sedangTurbo = false;
    state.wheelie.sudut = 0;
    state.wheelie.vSudut = 0;
    state.wheelie.aktif = false;
    state.suspensi.depan = 0;
    state.suspensi.belakang = 0;
    state.suspensi.vDepan = 0;
    state.suspensi.vBelakang = 0;
    state.diTanah = false;
    state.kecepatanY = 0;

    state.jatuhMotor = {
      fase: 'terpelanting',
      waktuFase: 0,
      durasiBangkit: 0.85,
      vx: Math.sin(sudutTerlempar) * vHorizontal + nx * 1.4,
      vy: vVertikal,
      vz: Math.cos(sudutTerlempar) * vHorizontal + nz * 1.4,
      arahYaw: sudutTerlempar,
      motor: mobil,
      jenisKendaraan: jenisK,
      kecepatanImpak: kecepatan,
      sudahBenturTanah: false,
      skalaAsli: skAsli,
      skalaSupir: kd.skalaSupir || 0.72
    };
    state.ekspresiOtomatis = { mimik: 'panik', sisa: 2.2 };
    return state.jatuhMotor;
  }

  function perbaruiJatuhMotor(dt, karakter, konteks = {}) {
    const jm = state.jatuhMotor;
    if (!jm || !karakter || !karakter.position) return { mengemudi: false, jatuhMotor: false };
    const langkah = Math.max(0.001, Math.min(0.05, dt || 0.016));
    const skalaDunia = konteks.skalaDunia || 1;
    const pDasar = konteks.pijakanDasar || konteks.pijakan || (() => 0);
    jm.waktuFase += langkah;

    // Pulihkan skala supir ke skala karakter dunia secara mulus dalam 0.16 detik awal
    const progSkala = Math.min(1, jm.waktuFase / 0.16);
    if (karakter.scale && typeof karakter.scale.setScalar === 'function') {
      const skNow = jm.fase === 'terpelanting'
        ? jm.skalaSupir + (jm.skalaAsli - jm.skalaSupir) * progSkala
        : jm.skalaAsli;
      karakter.scale.setScalar(skNow);
    }

    let benturanTanah = null;
    let guncangan = 0;
    let efekMeluncur = null;

    if (jm.fase === 'terpelanting' || jm.fase === 'meluncur') {
      const nx = karakter.position.x + jm.vx * langkah;
      const nz = karakter.position.z + jm.vz * langkah;
      let rx = nx, rz = nz, lantaiY = karakter.position.y, perm = null;

      if (typeof gerakDenganKolisi3D === 'function' && konteks.kolisi3D !== false) {
        const res = gerakDenganKolisi3D({
          x: karakter.position.x,
          y: karakter.position.y,
          z: karakter.position.z,
          nx,
          nz,
          skala: jm.skalaAsli,
          pijakanDasar: pDasar,
          konteks: {
            ...konteks,
            rotY: jm.arahYaw,
            abaikanKendaraan: jm.waktuFase < 0.30 ? jm.motor : null,
            sendi: karakter.userData && karakter.userData.sendi
          }
        });
        rx = res.x;
        rz = res.z;
        lantaiY = res.lantaiY;
        perm = res.permukaan;
        if (res.terbenturDinding) {
          if (Math.abs(rx - nx) > 0.01) jm.vx *= -0.32;
          if (Math.abs(rz - nz) > 0.01) jm.vz *= -0.32;
        }
      } else {
        const yP = typeof pDasar === 'function' ? pDasar(nx, nz) : 0;
        lantaiY = (yP !== null && yP !== undefined) ? yP : karakter.position.y;
      }

      // Cek jatuh ke air dalam -> otomatis beralih menjadi berenang aman
      const ambangAir = (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.air.ambangBerenang : 0.68) * jm.skalaAsli;
      if (perm && perm.diAir && perm.kedalaman >= ambangAir && karakter.position.y <= perm.mukaAir + 0.1) {
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') karakter.scale.setScalar(jm.skalaAsli);
        karakter.position.set(rx, Math.max(perm.tinggiDasar + 0.04, perm.mukaAir - ATURAN_PHYSICS.air.kedalamanApungKarakter * jm.skalaAsli), rz);
        state.jatuhMotor = null;
        state.ekspresiOtomatis = { mimik: 'kaget', sisa: 0.7 };
        state.diTanah = true;
        state.diAir = true;
        state.berenang = true;
        return {
          mengemudi: false,
          jatuhMotor: false,
          gerak: 'mengambang',
          diAir: true,
          berenang: true,
          ekspresiDisarankan: 'kaget',
          benturan: { x: rx, y: perm.mukaAir, z: rz, kekuatan: 6, air: true, jumlahDebu: 10 }
        };
      }

      if (jm.fase === 'terpelanting') {
        jm.vy -= A.gravitasi * skalaDunia * langkah;
        let yBaru = karakter.position.y + jm.vy * langkah;
        if (yBaru <= lantaiY) {
          yBaru = lantaiY;
          const impakTanah = Math.abs(jm.vy);
          jm.vy = 0;
          jm.vx *= 0.72;
          jm.vz *= 0.72;
          jm.fase = 'meluncur';
          jm.waktuFase = 0;
          jm.sudahBenturTanah = true;
          state.ekspresiOtomatis = { mimik: 'meringis', sisa: 2.2 };
          benturanTanah = { x: rx, y: lantaiY + 0.08, z: rz, kekuatan: Math.max(5, impakTanah), jumlahPercikan: 5, jumlahDebu: 12 };
          guncangan = Math.min(0.65, 0.25 + impakTanah * 0.03);
        }
        karakter.position.set(rx, yBaru, rz);
      } else {
        karakter.position.set(rx, lantaiY, rz);
        const lajuLuncur = Math.hypot(jm.vx, jm.vz);
        const gesekLuncur = 11.5;
        if (lajuLuncur <= gesekLuncur * langkah || lajuLuncur < 0.75) {
          jm.vx = 0; jm.vz = 0;
          jm.fase = 'terkapar';
          jm.waktuFase = 0;
        } else {
          const rasio = (lajuLuncur - gesekLuncur * langkah) / lajuLuncur;
          jm.vx *= rasio;
          jm.vz *= rasio;
          efekMeluncur = { meluncur: true, x: rx, y: lantaiY, z: rz };
        }
      }
      if (karakter.rotation) karakter.rotation.y = jm.arahYaw;
    } else if (jm.fase === 'terkapar') {
      const yTanah = typeof pDasar === 'function' ? pDasar(karakter.position.x, karakter.position.z) : karakter.position.y;
      if (yTanah !== null && yTanah !== undefined) karakter.position.y = yTanah;
      const gerakInput = arahInput();
      const tekanBangkit = gerakInput.bergerak || tombol.has('space');
      if (jm.waktuFase >= 1.25 || (jm.waktuFase >= 0.45 && tekanBangkit)) {
        jm.fase = 'bangkit';
        jm.waktuFase = 0;
        state.ekspresiOtomatis = { mimik: 'wajah_terluka', sisa: jm.durasiBangkit };
      }
    } else if (jm.fase === 'bangkit') {
      const yTanah = typeof pDasar === 'function' ? pDasar(karakter.position.x, karakter.position.z) : karakter.position.y;
      if (yTanah !== null && yTanah !== undefined) karakter.position.y = yTanah;
      if (jm.waktuFase >= jm.durasiBangkit) {
        if (karakter.scale && typeof karakter.scale.setScalar === 'function') karakter.scale.setScalar(jm.skalaAsli);
        if (karakter.rotation) {
          karakter.rotation.x = 0;
          karakter.rotation.z = 0;
          karakter.rotation.y = jm.arahYaw;
        }
        state.jatuhMotor = null;
        state.diTanah = true;
        state.kecepatanY = 0;
        state.tinggiLompat = 0;
        state.ekspresiOtomatis = { mimik: null, sisa: 0 };
        return {
          mengemudi: false,
          jatuhMotor: false,
          selesaiBangkit: true,
          gerak: 'diam',
          tinggiLompat: 0,
          diTanah: true,
          ekspresiDisarankan: null
        };
      }
    }

    const animMap = {
      terpelanting: 'jatuh_terpelanting',
      meluncur: 'jatuh_meluncur',
      terkapar: 'jatuh_terkapar',
      bangkit: 'bangkit_jatuh'
    };
    const ekspMap = {
      terpelanting: 'panik',
      meluncur: 'meringis',
      terkapar: 'meringis',
      bangkit: 'wajah_terluka'
    };
    const pAnim = jm.fase === 'bangkit' ? Math.min(1, jm.waktuFase / jm.durasiBangkit) : jm.waktuFase;

    return {
      mengemudi: false,
      jatuhMotor: true,
      faseJatuh: jm.fase,
      gerak: animMap[jm.fase] || 'jatuh_terkapar',
      progresAnimasi: pAnim,
      tinggiLompat: 0,
      diTanah: jm.fase !== 'terpelanting',
      ekspresiDisarankan: ekspMap[jm.fase] || 'meringis',
      benturan: benturanTanah,
      guncangan,
      efekJatuhKarakter: efekMeluncur,
      gerakKamera: jm.fase === 'terpelanting' ? 'lari' : 'diam'
    };
  }

  function perbaruiHelikopter(dt, karakter, konteks = {}) {
    const heli = state.mobilAktif;
    const kd = heli && heli.userData && heli.userData.kendaraan;
    if (!heli || !kd || !heli.position) return { mengemudi: false };
    const { maju, samping } = arahInput();
    // Heli lives inside the airport pad group, so its local x/z are not map coordinates.
    // Sample the world terrain, then convert that floor height back to the heli's local space.
    let xDunia = heli.position.x;
    let yDunia = heli.position.y;
    let zDunia = heli.position.z;
    let rotDunia = (heli.rotation && heli.rotation.y) || 0;
    let dasarLokal = 0;
    if (heli.parent && typeof heli.parent.worldToLocal === 'function' && typeof heli.getWorldPosition === 'function' && typeof window !== 'undefined' && window.THREE) {
      heli.parent.updateWorldMatrix(true, false);
      const posisiDunia = heli.getWorldPosition(new window.THREE.Vector3());
      xDunia = posisiDunia.x;
      yDunia = posisiDunia.y;
      zDunia = posisiDunia.z;
      let induk = heli.parent;
      while (induk) {
        rotDunia += (induk.rotation && induk.rotation.y) || 0;
        induk = induk.parent;
      }
    }
    // Bila helikopter terlanjur berada di dalam atap (mis. posisi lama di
    // bawah permukaan helipad tower), angkat ke permukaan pad agar tidak
    // terjebak menembus atap.
    if (typeof ambilPermukaanPendaratanHelikopter === 'function') {
      const permukaanDiBawah = ambilPermukaanPendaratanHelikopter(xDunia, zDunia);
      if (permukaanDiBawah && yDunia < permukaanDiBawah.yDuduk
          && yDunia > permukaanDiBawah.yDuduk - 3.2) {
        heli.position.y += permukaanDiBawah.yDuduk - yDunia;
        yDunia = permukaanDiBawah.yDuduk;
      }
    }
    const dasarTanah = typeof konteks.pijakanDasar === 'function'
      ? konteks.pijakanDasar(xDunia, zDunia) : 0;
    // Lantai terbang = permukaan pendaratan terdaftar (helipad/atap tower)
    // bila helikopter di atasnya, selain itu tanah biasa.
    const dasar = typeof hitungDasarPendaratanHelikopter === 'function'
      ? hitungDasarPendaratanHelikopter(xDunia, zDunia,
          Number.isFinite(dasarTanah) ? dasarTanah : 0,
          { ySaatIni: yDunia, rotY: rotDunia, lebar: kd.lebar, panjang: kd.panjang }).dasar
      : dasarTanah;
    if (Number.isFinite(dasar)) {
      if (heli.parent && typeof heli.parent.worldToLocal === 'function' && typeof window !== 'undefined' && window.THREE) {
        const posisiLantaiLokal = heli.parent.worldToLocal(new window.THREE.Vector3(xDunia, dasar, zDunia));
        dasarLokal = posisiLantaiLokal.y;
      } else {
        dasarLokal = dasar;
      }
    }
    const hasilTerbang = kontrolTerbangHelikopter
      ? kontrolTerbangHelikopter.perbarui(heli, {
          maju,
          samping,
          lepasLandas: tombol.has('w') || (state.analog.aktif && maju > 0.65),
          mundur: tombol.has('s') || (state.analog.aktif && maju < -0.45),
          naik: tombol.has('space'),
          turun: tombol.has('shift')
        }, dt, dasarLokal)
      : { aktif: false, ketinggian: Math.max(0, heli.position.y - dasarLokal), kecepatan: 0, rotor: 0, mesinAktif: false };
    // Kolisi horizontal: badan/mahkota/atap tower solid, helikopter tidak
    // bisa menembus dari samping; gerak digeser menyusuri sisi bila bisa.
    if (typeof selesaikanKolisiHelikopter === 'function') {
      let xBaruDunia = heli.position.x, yBaruDunia = heli.position.y, zBaruDunia = heli.position.z;
      if (heli.parent && typeof heli.getWorldPosition === 'function' && typeof window !== 'undefined' && window.THREE) {
        heli.parent.updateWorldMatrix(true, false);
        const posisiBaru = heli.getWorldPosition(new window.THREE.Vector3());
        xBaruDunia = posisiBaru.x; yBaruDunia = posisiBaru.y; zBaruDunia = posisiBaru.z;
      }
      const hasilKolisi = selesaikanKolisiHelikopter({
        xLama: xDunia, zLama: zDunia, xBaru: xBaruDunia, zBaru: zBaruDunia,
        y: yBaruDunia, rotY: rotDunia,
        lebar: kd.lebar, panjang: kd.panjang, tinggi: kd.tinggi,
        // Kolisi per-bagian vs semua gedung (bukan jejak simetris vs tower
        // saja); kendaraan = pengecualian kotak bagian helikopter sendiri.
        bagian: kd.kotakKolisiBagian, kendaraan: heli
      });
      if (hasilKolisi.tertabrak) {
        if (heli.parent && typeof heli.parent.worldToLocal === 'function' && typeof window !== 'undefined' && window.THREE) {
          const lokal = heli.parent.worldToLocal(
            new window.THREE.Vector3(hasilKolisi.x, yBaruDunia, hasilKolisi.z));
          heli.position.x = lokal.x;
          heli.position.z = lokal.z;
        } else {
          heli.position.x = hasilKolisi.x;
          heli.position.z = hasilKolisi.z;
        }
        if (hasilKolisi.x === xDunia && hasilKolisi.z === zDunia) {
          kd.kecepatanMaju = (kd.kecepatanMaju || 0) * 0.2;
        }
      }
    }
    state.kelajuanMobil = kd.kecepatanMaju || 0;
    state.aktifInput = Math.abs(maju) > 0 || Math.abs(samping) > 0 || tombol.has('space') || tombol.has('shift');
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(heli);
    sinkronKarakterDiMobil(heli, karakter);
    return {
      mengemudi: true,
      jenis: 'helikopter',
      pose: 'duduk',
      kecepatan: hasilTerbang.kecepatan || 0,
      ketinggian: hasilTerbang.ketinggian || 0,
      rotor: hasilTerbang.rotor || 0,
      mesinAktif: !!hasilTerbang.mesinAktif,
      naik: hasilTerbang.naik,
      turun: hasilTerbang.turun,
      diTanah: !!hasilTerbang.diTanah,
      gerakKamera: Math.abs(hasilTerbang.kecepatan || 0) > 1 ? 'jalan' : 'diam'
    };
  }

  function perbaruiRoket(dt, karakter, konteks = {}) {
    const roket = state.mobilAktif;
    const kd = roket && roket.userData && roket.userData.kendaraan;
    if (!roket || !kd || !roket.position) return { mengemudi: false };
    // Roket direparent ke grup dunia oleh daftarkanKendaraanPeta, jadi position = dunia;
    // cukup sampel pijakan tanah di bawahnya (fallback 0,08 bila fungsi memberi null).
    let dasar = typeof konteks.pijakanDasar === 'function'
      ? konteks.pijakanDasar(roket.position.x, roket.position.z) : null;
    if (!Number.isFinite(dasar)) dasar = 0.08;
    // A/D + panah kiri/kanan + analog samping = roll; panah atas/bawah + analog maju = pitch.
    const tombolSamping = ((tombol.has('d') || tombol.has('panahKa')) ? 1 : 0)
      - ((tombol.has('a') || tombol.has('panahKi')) ? 1 : 0);
    const tombolDepan = (tombol.has('panahAtas') ? 1 : 0) - (tombol.has('panahBawah') ? 1 : 0);
    const spaceDitahan = spaceRoketDitahan();
    const umurTekananSpace = Number.isFinite(waktuTekananSpaceTerakhir)
      ? Math.max(0, (Date.now() - waktuTekananSpaceTerakhir) / 1000)
      : Infinity;
    const hasil = kontrolRoket
      ? kontrolRoket.perbarui(roket, {
          luncur: spaceDitahan,
          umurTekananSpace,
          jumlahTekananSpace: jumlahTekananRoket.space,
          jumlahTekananNaik: jumlahTekananRoket.naik,
          jumlahTekananTurun: jumlahTekananRoket.turun,
          throttleNaik: tombol.has('w'),
          throttleTurun: tombol.has('s'),
          miringSamping: tombolSamping !== 0 ? tombolSamping : (state.analog.aktif ? state.analog.samping : 0),
          miringDepan: tombolDepan !== 0 ? tombolDepan : (state.analog.aktif ? state.analog.maju : 0),
          parasutManual: tombol.has('shift'),
          reset: tombol.has('r')
        }, dt, dasar)
      : { aktif: false, fase: kd.fase || 'landasan', ketinggian: Math.max(0, roket.position.y - dasar),
          kecepatan: 0, kecepatanVertikal: 0, bahanBakar: kd.bahanBakar !== undefined ? kd.bahanBakar : 100,
          throttle: 0, diLuarAngkasa: false, diTanah: true, crash: false, guncangan: 0,
          pesan: 'Kontrol roket belum dimuat' };
    state.kelajuanMobil = hasil.kecepatan || 0;
    state.aktifInput = spaceDitahan || umurTekananSpace <= 2.5 || tombol.has('w') || tombol.has('s')
      || tombolSamping !== 0 || tombolDepan !== 0 || tombol.has('shift') || state.analog.aktif;
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(roket);
    sinkronKarakterDiMobil(roket, karakter);
    const bergerak = (hasil.kecepatan || 0) > 0.5
      || (hasil.fase && hasil.fase !== 'landasan' && hasil.fase !== 'mendarat' && hasil.fase !== 'crash');
    return {
      mengemudi: true,
      jenis: 'roket',
      pose: 'duduk',
      kecepatan: hasil.kecepatan || 0,
      kecepatanVertikal: hasil.kecepatanVertikal || 0,
      ketinggian: hasil.ketinggian || 0,
      bahanBakar: hasil.bahanBakar !== undefined ? hasil.bahanBakar : 100,
      throttle: hasil.throttle || 0,
      fase: hasil.fase || 'landasan',
      diLuarAngkasa: !!hasil.diLuarAngkasa,
      diTanah: !!hasil.diTanah,
      crash: !!hasil.crash,
      guncangan: hasil.guncangan || 0,
      pesan: hasil.pesan || '',
      gerakKamera: bergerak ? 'jalan' : 'diam'
    };
  }

  function perbaruiPesawat(dt, karakter, konteks = {}) {
    const pesawat = state.mobilAktif;
    const kd = pesawat && pesawat.userData && pesawat.userData.kendaraan;
    if (!pesawat || !kd || !pesawat.position) return { mengemudi: false };
    let dasar = typeof konteks.pijakanDasar === 'function'
      ? konteks.pijakanDasar(pesawat.position.x, pesawat.position.z) : null;
    if (!Number.isFinite(dasar)) dasar = 0;
    const rollTombol = ((tombol.has('d') || tombol.has('panahKa')) ? 1 : 0)
      - ((tombol.has('a') || tombol.has('panahKi')) ? 1 : 0);
    const pitchTombol = (tombol.has('panahAtas') ? 1 : 0) - (tombol.has('panahBawah') ? 1 : 0);
    const flapsToggle = tekananPesawat.flaps > 0;
    const gearToggle = tekananPesawat.gear > 0;
    tekananPesawat.flaps = 0;
    tekananPesawat.gear = 0;
    const hasil = kontrolPesawat
      ? kontrolPesawat.perbarui(pesawat, {
          throttleNaik: tombol.has('w'),
          throttleTurun: tombol.has('s'),
          pitch: pitchTombol !== 0 ? pitchTombol : (state.analog.aktif ? state.analog.maju : 0),
          roll: rollTombol !== 0 ? rollTombol : (state.analog.aktif ? state.analog.samping : 0),
          flapsToggle,
          gearToggle,
          rem: tombol.has('space'),
          reset: tombol.has('r')
        }, dt, dasar)
      : { aktif: false, fase: kd.fase || 'parkir', kecepatan: 0, ketinggian: 0, throttle: 0,
          flaps: 0, gearTurun: true, stall: false, crash: false, diTanah: true,
          pesan: 'Kontrol pesawat belum dimuat' };
    state.kelajuanMobil = hasil.kecepatan || 0;
    state.aktifInput = tombol.has('w') || tombol.has('s') || pitchTombol !== 0
      || rollTombol !== 0 || tombol.has('space') || state.analog.aktif;
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(pesawat);
    sinkronKarakterDiMobil(pesawat, karakter);
    return {
      mengemudi: true,
      jenis: 'pesawat',
      pose: 'duduk',
      kecepatan: hasil.kecepatan || 0,
      kecepatanVertikal: hasil.kecepatanVertikal || 0,
      ketinggian: hasil.ketinggian || 0,
      throttle: hasil.throttle || 0,
      fase: hasil.fase || 'parkir',
      flaps: hasil.flaps || 0,
      gearTurun: hasil.gearTurun !== false,
      stall: !!hasil.stall,
      crash: !!hasil.crash,
      diTanah: !!hasil.diTanah,
      pesan: hasil.pesan || '',
      gerakKamera: (hasil.kecepatan || 0) > 1 ? 'jalan' : 'diam'
    };
  }

  // ---- Parasut pemain: lompat dari helikopter di udara ----
  function _buatModelParasut() {
    const T = typeof window !== 'undefined' ? window.THREE : null;
    if (!T || !T.Group || !T.Mesh) return null;
    const grup = new T.Group();
    grup.name = 'parasutPemain';
    const mat = (warna, ekstra = {}) => new T.MeshLambertMaterial({ color: warna, side: T.DoubleSide, ...ekstra });
    // Ransel parasut detail di punggung: kontainer utama + cadangan,
    // flap, tali bahu/dada, gesper, pegangan ripcord, label, jahitan.
    // Sumbu lokal: +Z ke depan badan, sisi luar ransel menghadap -Z.
    const ransel = new T.Group();
    ransel.name = 'ranselParasut';
    const kotak = (w, h, d, warna, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(warna));
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = true; ransel.add(m); return m;
    };
    const tabung = (r, len, warna, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 12), mat(warna));
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = true; ransel.add(m); return m;
    };
    const HIJAU = 0x1f6b43, HIJAU_GELAP = 0x14402a, KUNING = 0xf2b705,
      MERAH = 0xd7263d, HITAM = 0x1c2126, LOGAM = 0xb8c0c8;
    // Badan kontainer berlapis agar tidak terbaca kotak polos.
    kotak(0.46, 0.60, 0.22, HIJAU, 0, 0, 0);
    kotak(0.50, 0.52, 0.16, HIJAU_GELAP, 0, -0.02, 0.035);
    tabung(0.115, 0.46, HIJAU, 0, 0.30, 0, 0, 0, Math.PI / 2); // bahu atas membulat
    tabung(0.10, 0.42, HIJAU_GELAP, 0, -0.30, 0, 0, 0, Math.PI / 2); // dasar membulat
    // Flap cadangan (atas) + flap utama (bawah) di sisi luar.
    kotak(0.40, 0.25, 0.045, 0x2e8b57, 0, 0.17, -0.125);
    kotak(0.42, 0.32, 0.045, 0x256f47, 0, -0.14, -0.125);
    kotak(0.40, 0.055, 0.052, KUNING, 0, 0.015, -0.128); // garis pemisah flap
    // Chevron merah-putih penanda flap cadangan.
    for (const s of [-1, 1]) {
      kotak(0.20, 0.045, 0.012, MERAH, s * 0.085, 0.20, -0.152, 0, 0, s * -0.55);
      kotak(0.20, 0.045, 0.012, 0xf5f2ea, s * 0.085, 0.135, -0.152, 0, 0, s * -0.55);
    }
    // Kantong pilot chute di bawah + pegangan lempar.
    kotak(0.26, 0.13, 0.07, HIJAU_GELAP, 0, -0.30, -0.10);
    tabung(0.035, 0.16, MERAH, 0.10, -0.38, -0.10, 0, 0, Math.PI / 2);
    // Kantong samping + tali kompresi vertikal/horizontal + gesper.
    for (const s of [-1, 1]) {
      kotak(0.09, 0.34, 0.18, HIJAU_GELAP, s * 0.265, -0.06, 0);
      kotak(0.055, 0.62, 0.02, HITAM, s * 0.14, 0, -0.155);
      kotak(0.09, 0.07, 0.03, LOGAM, s * 0.14, -0.24, -0.16);
    }
    kotak(0.48, 0.05, 0.02, HITAM, 0, -0.26, -0.155);
    // Jahitan tepi flap (garis tipis terang).
    for (const s of [-1, 1]) kotak(0.014, 0.54, 0.012, 0xd8e6c8, s * 0.20, 0, -0.152);
    kotak(0.41, 0.014, 0.012, 0xd8e6c8, 0, 0.285, -0.152);
    // Label nama di flap utama (canvas bila tersedia, pelat polos bila tidak).
    let matLabel = mat(0xf5f2ea);
    try {
      if (typeof document !== 'undefined' && document.createElement) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 96;
        const g = c.getContext('2d');
        g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, 256, 96);
        g.fillStyle = '#d7263d'; g.fillRect(0, 0, 256, 20); g.fillRect(0, 76, 256, 20);
        g.fillStyle = '#14402a'; g.font = '900 40px system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('PARASUT', 128, 50);
        const tex = new T.CanvasTexture(c); tex.needsUpdate = true;
        matLabel = new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide });
      }
    } catch (e) { /* label polos */ }
    const label = new T.Mesh(new T.BoxGeometry(0.30, 0.11, 0.014), matLabel);
    label.position.set(0, -0.14, -0.155); ransel.add(label);
    // Pegangan jinjing atas + cincin D logam.
    if (T.TorusGeometry) {
      const jinjing = new T.Mesh(new T.TorusGeometry(0.09, 0.018, 8, 16, Math.PI), mat(HITAM));
      jinjing.position.set(0, 0.40, 0); ransel.add(jinjing);
      for (const s of [-1, 1]) {
        const cincin = new T.Mesh(new T.TorusGeometry(0.045, 0.012, 8, 16), mat(LOGAM));
        cincin.position.set(s * 0.20, 0.30, 0.10); ransel.add(cincin);
      }
    }
    // Tali bahu melengkung ke depan dada + bantalan + gesper dada.
    for (const s of [-1, 1]) {
      kotak(0.10, 0.05, 0.34, HITAM, s * 0.16, 0.34, 0.20, 0.35, 0, 0); // di atas bahu
      kotak(0.11, 0.42, 0.045, 0x2a3138, s * 0.16, 0.08, 0.38, 0.10, 0, 0); // turun di dada
      kotak(0.13, 0.16, 0.055, HIJAU_GELAP, s * 0.16, 0.20, 0.39, 0.10, 0, 0); // bantalan
      kotak(0.09, 0.07, 0.03, LOGAM, s * 0.16, -0.10, 0.40); // gesper bawah
      kotak(0.05, 0.30, 0.04, HITAM, s * 0.24, -0.22, 0.22, 0.7, 0, s * 0.25); // tali pinggang
    }
    kotak(0.34, 0.055, 0.04, HITAM, 0, 0.10, 0.42); // tali dada
    kotak(0.09, 0.07, 0.035, LOGAM, 0, 0.10, 0.435); // gesper dada
    // Pegangan ripcord merah (kanan dada) + cutaway kuning (kiri dada).
    tabung(0.028, 0.13, MERAH, 0.16, -0.02, 0.43, 0, 0, Math.PI / 2);
    kotak(0.13, 0.05, 0.04, KUNING, -0.16, -0.02, 0.43);
    // Altimeter bulat di tali dada.
    tabung(0.055, 0.03, HITAM, 0.09, 0.10, 0.45, Math.PI / 2, 0, 0);
    tabung(0.042, 0.034, 0xf5f2ea, 0.09, 0.10, 0.452, Math.PI / 2, 0, 0);
    grup.add(ransel);
    // Kanopi: 12 panel gore merah-putih bergantian, kubah setengah bola pipih.
    const kanopi = new T.Group();
    const R = 2.6;
    for (let i = 0; i < 12; i++) {
      const panel = new T.Mesh(
        new T.SphereGeometry(R, 4, 6, (i / 12) * Math.PI * 2, (Math.PI * 2) / 12 + 0.02, 0, Math.PI * 0.52),
        mat(i % 2 ? 0xf5f2ea : 0xd7263d));
      panel.scale.y = 0.42;
      panel.castShadow = true;
      kanopi.add(panel);
    }
    const lubangUdara = new T.Mesh(new T.CylinderGeometry(0.34, 0.40, 0.16, 12, 1, true), mat(0x8f1626));
    lubangUdara.position.y = R * 0.42 - 0.02;
    kanopi.add(lubangUdara);
    // Tali suspensi dari tepi kanopi ke dua riser di bahu.
    const matTali = mat(0x333a42);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tepi = { x: Math.cos(a) * R * 0.985, y: -0.10, z: Math.sin(a) * R * 0.985 };
      const bahu = { x: Math.cos(a) >= 0 ? 0.34 : -0.34, y: -2.55, z: 0 };
      const dx = bahu.x - tepi.x, dy = bahu.y - tepi.y, dz = bahu.z - tepi.z;
      const panjang = Math.hypot(dx, dy, dz);
      const tali = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, panjang, 4), matTali);
      tali.position.set((tepi.x + bahu.x) / 2, (tepi.y + bahu.y) / 2, (tepi.z + bahu.z) / 2);
      if (T.Quaternion && T.Vector3 && tali.quaternion) {
        tali.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(dx / panjang, dy / panjang, dz / panjang));
      } else {
        tali.rotation.z = Math.atan2(dx, -dy);
        tali.rotation.x = -Math.atan2(dz, -dy);
      }
      kanopi.add(tali);
    }
    // Riser + toggle kendali di tangan.
    for (const sisi of [-1, 1]) {
      const riser = new T.Mesh(new T.BoxGeometry(0.07, 0.85, 0.03), mat(0x22262c));
      riser.position.set(sisi * 0.34, -2.95, 0);
      kanopi.add(riser);
      const toggle = new T.Mesh(new T.BoxGeometry(0.16, 0.05, 0.05), mat(0xf2b705));
      toggle.position.set(sisi * 0.34, -3.38, 0.05);
      kanopi.add(toggle);
    }
    kanopi.visible = false;
    grup.add(kanopi);
    grup.userData = { ransel, kanopi };
    return grup;
  }

  function _posisiDuniaObjek(obj) {
    if (obj && obj.parent && typeof obj.getWorldPosition === 'function'
        && typeof window !== 'undefined' && window.THREE) {
      obj.parent.updateWorldMatrix(true, false);
      const p = obj.getWorldPosition(new window.THREE.Vector3());
      let rotY = (obj.rotation && obj.rotation.y) || 0;
      let induk = obj.parent;
      while (induk) { rotY += (induk.rotation && induk.rotation.y) || 0; induk = induk.parent; }
      return { x: p.x, y: p.y, z: p.z, rotY };
    }
    return {
      x: obj.position.x, y: obj.position.y, z: obj.position.z,
      rotY: (obj.rotation && obj.rotation.y) || 0
    };
  }

  // Pemain keluar dari helikopter yang sedang terbang: jatuh bebas berparasut.
  // Helikopter tanpa pilot turun otomatis (autopilot) dan mendarat sendiri.
  function lompatDariHelikopter(karakter, konteks = {}) {
    const heli = state.mobilAktif;
    const kd = heli && heli.userData && heli.userData.kendaraan;
    if (!heli || !kd || kd.jenis !== 'helikopter' || !karakter || state.parasut) return false;
    const dunia = _posisiDuniaObjek(heli);
    const pDasar = konteks.pijakanDasar || konteks.pijakan;
    let tanah = typeof pDasar === 'function' ? pDasar(dunia.x, dunia.z) : 0;
    if (!Number.isFinite(tanah)) tanah = 0;
    if (typeof ambilPermukaanPendaratanHelikopter === 'function') {
      const perm = ambilPermukaanPendaratanHelikopter(dunia.x, dunia.z);
      if (perm) tanah = Math.max(tanah, perm.yPermukaan);
    }
    const ketinggian = dunia.y - tanah;
    if (ketinggian < 2.2) return false; // terlalu rendah: keluar biasa di darat
    const ry = dunia.rotY;
    const sisiX = Math.cos(ry), sisiZ = -Math.sin(ry);
    const majuX = Math.sin(ry), majuZ = Math.cos(ry);
    const vMaju = kd.kecepatanMaju || 0;
    const skAsli = state.skalaAsliKarakter || 1;
    karakter.position.set(
      dunia.x + sisiX * 2.3,
      dunia.y + 0.55,
      dunia.z + sisiZ * 2.3);
    if (karakter.rotation) {
      karakter.rotation.order = 'YXZ';
      karakter.rotation.set(0, ry, 0);
    }
    if (karakter.scale && typeof karakter.scale.setScalar === 'function') {
      karakter.scale.setScalar(skAsli);
    }
    _mulaiJatuhBebasParasut(karakter, {
      vx: majuX * vMaju + sisiX * 2.4,
      vy: Math.min(0, kd.kecepatanY || 0),
      vz: majuZ * vMaju + sisiZ * 2.4,
      yaw: ry,
      heli,
      skalaAsli: skAsli,
      ketinggianAwal: ketinggian
    });
    state.heliTanpaPilot = { heli, mendarat: false };
    state.sedangMengemudi = false;
    state.transisiMobil = null;
    state.mobilAktif = null;
    state.kelajuanMobil = 0;
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(heli);
    return true;
  }

  function _perbaruiHeliTanpaPilot(dt, konteks = {}) {
    const ap = state.heliTanpaPilot;
    if (!ap || !ap.heli) return;
    const heli = ap.heli;
    const kd = heli.userData && heli.userData.kendaraan;
    if (!kd) { state.heliTanpaPilot = null; return; }
    if (ap.mendarat) {
      // Rotor berputar turun sampai berhenti setelah touchdown.
      kd.kecepatanRotor = Math.max(0, (kd.kecepatanRotor || 0) - dt * 6);
      if (kd.rotorMain) kd.rotorMain.rotation.y += dt * kd.kecepatanRotor;
      if (kd.rotorTail) kd.rotorTail.rotation.z += dt * kd.kecepatanRotor * 1.28;
      kd.mesinAktif = kd.kecepatanRotor > 1;
      if (kd.kecepatanRotor <= 0) state.heliTanpaPilot = null;
      return;
    }
    if (!kontrolTerbangHelikopter) return;
    const dunia = _posisiDuniaObjek(heli);
    const pDasar = konteks.pijakanDasar || konteks.pijakan;
    let tanah = typeof pDasar === 'function' ? pDasar(dunia.x, dunia.z) : 0;
    if (!Number.isFinite(tanah)) tanah = 0;
    if (typeof hitungDasarPendaratanHelikopter === 'function') {
      tanah = hitungDasarPendaratanHelikopter(dunia.x, dunia.z, tanah,
        { ySaatIni: dunia.y, rotY: dunia.rotY, lebar: kd.lebar, panjang: kd.panjang }).dasar;
    }
    let dasarLokal = tanah;
    if (heli.parent && typeof heli.parent.worldToLocal === 'function'
        && typeof window !== 'undefined' && window.THREE) {
      dasarLokal = heli.parent.worldToLocal(
        new window.THREE.Vector3(dunia.x, tanah, dunia.z)).y;
    }
    // Autopilot: rem laju maju, turun perlahan sampai menyentuh tanah.
    const hasil = kontrolTerbangHelikopter.perbarui(heli,
      { maju: 0, samping: 0, turun: true }, dt, dasarLokal);
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(heli);
    if (hasil.diTanah && Math.abs(kd.kecepatanMaju || 0) < 0.4) {
      ap.mendarat = true;
      kd.permintaanLepasLandas = false;
      if (state.parasut) state.parasut.heliMendarat = true;
    }
  }

  function _sinkronModelParasut(ps, karakter) {
    const model = ps.model;
    if (!model) return;
    const { ransel, kanopi } = model.userData || {};
    const p = karakter.position;
    if (ps.fase === 'jatuh_bebas') {
      if (kanopi) kanopi.visible = false;
      if (ransel) {
        ransel.visible = true;
        ransel.position.set(0, 0, 0);
        ransel.rotation.set(0, 0, 0);
        // Ransel menempel di punggung yang menghadap ke atas saat jatuh bebas.
        model.position.set(p.x, p.y + 1.05, p.z);
        model.rotation.set(0.9, ps.yaw, 0);
      }
      return;
    }
    if (ransel) {
      ransel.visible = ps.fase !== 'mendarat' && ps.fase !== 'terkapar' && ps.fase !== 'bangkit';
      // Model berporos di kanopi; ransel diturunkan kembali menempel di
      // punggung karakter (bukan melayang di dekat kanopi).
      const bukaAwal = Math.max(0.02, ps.terbuka);
      ransel.position.set(0, -(1.62 + 2.55 * bukaAwal) + 1.02, -0.30);
      ransel.rotation.set(0, 0, 0);
    }
    if (!kanopi) return;
    kanopi.visible = true;
    const buka = Math.max(0.02, ps.terbuka);
    // Mengembang dengan overshoot kecil lalu stabil; bergoyang pendulum.
    const overshoot = 1 + Math.sin(Math.min(1, ps.terbuka) * Math.PI) * 0.10 * (ps.fase === 'membuka' ? 1 : 0);
    const kempis = (ps.fase === 'mendarat' || ps.fase === 'terkapar' || ps.fase === 'bangkit')
      ? Math.max(0.06, 1 - ps.waktuFase * 1.6) : 1;
    kanopi.scale.set(buka * overshoot, Math.max(0.08, buka) * kempis, buka * overshoot);
    const goyang = Math.sin(ps.waktuTotal * 1.7) * 0.07 * buka;
    const goyangDepan = Math.sin(ps.waktuTotal * 1.35 + 0.6) * 0.05 * buka
      + (ps.inputMaju || 0) * 0.10;
    const turunKanopi = (1 - kempis) * 2.6;
    model.position.set(p.x, p.y + 1.62 + 2.55 * buka - turunKanopi, p.z);
    model.rotation.set(goyangDepan, ps.yaw, goyang + (ps.inputSamping || 0) * -0.16);
  }

  function perbaruiParasut(dt, karakter, konteks = {}) {
    const ps = state.parasut;
    if (!ps || !karakter || !karakter.position) return { mengemudi: false, parasut: false };
    const langkah = Math.max(0.001, Math.min(0.05, dt || 0.016));
    ps.waktuFase += langkah;
    ps.waktuTotal = (ps.waktuTotal || 0) + langkah;
    _perbaruiHeliTanpaPilot(langkah, konteks);
    const pDasar = konteks.pijakanDasar || konteks.pijakan || (() => 0);
    const { maju, samping } = arahInput();
    ps.inputMaju = maju;
    ps.inputSamping = samping;
    let benturan = null;
    let guncangan = 0;

    if (ps.fase === 'jatuh_bebas' || ps.fase === 'membuka' || ps.fase === 'melayang') {
      if (ps.fase === 'jatuh_bebas' && ps.mintaBuka) {
        ps.fase = 'membuka';
        ps.waktuFase = 0;
        ps.mintaBuka = false;
        ps.pernahBuka = true;
        guncangan = 0.35;
        state.ekspresiOtomatis = { mimik: 'kaget', sisa: 0.8 };
      }
      if (ps.fase === 'jatuh_bebas') {
        // Gravitasi + hambatan udara menuju kecepatan terminal ~34 m/s.
        ps.vy += (-34 - ps.vy) * Math.min(1, langkah * (ps.vy > -12 ? 0.55 : 0.28));
        ps.vy -= 2.2 * langkah;
        // Kendali udara: WASD menggeser arah jatuh relatif kamera.
        const sudutKamera = konteks.sudutKamera !== undefined ? konteks.sudutKamera : ps.yaw + Math.PI;
        const fX = -Math.sin(sudutKamera), fZ = -Math.cos(sudutKamera);
        const rX = Math.cos(sudutKamera), rZ = -Math.sin(sudutKamera);
        ps.vx += (fX * maju + rX * samping) * 7.5 * langkah;
        ps.vz += (fZ * maju + rZ * samping) * 7.5 * langkah;
        const redam = Math.max(0, 1 - langkah * 0.35);
        ps.vx *= redam; ps.vz *= redam;
        if (maju || samping) {
          const targetYaw = Math.atan2(ps.vx, ps.vz);
          ps.yaw += selisihSudut(targetYaw, ps.yaw) * Math.min(1, langkah * 2.2);
        }
      } else {
        // Membuka lalu melayang: kanopi mengembang, laju turun direm keras.
        if (ps.fase === 'membuka') {
          ps.terbuka = Math.min(1, ps.terbuka + langkah / 0.85);
          if (ps.terbuka >= 1) { ps.fase = 'melayang'; ps.waktuFase = 0; }
        }
        const flare = maju < 0 ? -maju : 0;          // S = rem/flare
        const cepatTurun = tombol.has('shift') ? 1 : 0; // SHIFT = turun cepat
        const targetVy = ps.fase === 'membuka'
          ? -4.6
          : -4.3 + flare * 1.7 - cepatTurun * 3.8 - Math.max(0, maju) * 0.7;
        ps.vy += (targetVy - ps.vy) * Math.min(1, langkah * (ps.fase === 'membuka' ? 3.4 : 2.4));
        // A/D membelokkan kanopi, W menambah laju maju, S mengerem.
        ps.yaw += -samping * 0.85 * langkah;
        const lajuMaju = 3.2 + Math.max(0, maju) * 4.2 - flare * 2.4 + cepatTurun * 1.5;
        const targetVx = Math.sin(ps.yaw) * lajuMaju;
        const targetVz = Math.cos(ps.yaw) * lajuMaju;
        const campur = Math.min(1, langkah * 1.8);
        ps.vx += (targetVx - ps.vx) * campur;
        ps.vz += (targetVz - ps.vz) * campur;
      }

      const nx = karakter.position.x + ps.vx * langkah;
      const nz = karakter.position.z + ps.vz * langkah;
      let rx = nx, rz = nz, lantaiY = 0, perm = null;
      if (typeof gerakDenganKolisi3D === 'function' && konteks.kolisi3D !== false) {
        const res = gerakDenganKolisi3D({
          x: karakter.position.x, y: karakter.position.y, z: karakter.position.z,
          nx, nz, skala: ps.skalaAsli, pijakanDasar: pDasar,
          konteks: { ...konteks, rotY: ps.yaw, abaikanKendaraan: ps.heli,
            sendi: karakter.userData && karakter.userData.sendi }
        });
        rx = res.x; rz = res.z; lantaiY = res.lantaiY; perm = res.permukaan;
        if (res.terbenturDinding) { ps.vx *= 0.4; ps.vz *= 0.4; }
      } else {
        const yP = pDasar(nx, nz);
        lantaiY = Number.isFinite(yP) ? yP : 0;
      }
      // Atap/helipad tower juga permukaan pendaratan parasut.
      if (typeof ambilPermukaanPendaratanHelikopter === 'function') {
        const permPad = ambilPermukaanPendaratanHelikopter(rx, rz);
        if (permPad && karakter.position.y >= permPad.yPermukaan - 0.4) {
          lantaiY = Math.max(lantaiY, permPad.yPermukaan);
        }
      }
      let yBaru = karakter.position.y + ps.vy * langkah;
      const ambangAir = (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.air.ambangBerenang : 0.68) * ps.skalaAsli;
      if (perm && perm.diAir && perm.kedalaman >= ambangAir && yBaru <= perm.mukaAir + 0.05) {
        // Mendarat di air dalam: percikan, kanopi kempis, lanjut berenang.
        karakter.position.set(rx, Math.max(perm.tinggiDasar + 0.04,
          perm.mukaAir - (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.air.kedalamanApungKarakter : 0.55) * ps.skalaAsli), rz);
        benturan = { x: rx, y: perm.mukaAir, z: rz, kekuatan: Math.abs(ps.vy), air: true, jumlahDebu: 8 };
        ps.fase = 'mendarat_air';
        ps.waktuFase = 0;
        state.berenang = true;
        state.diAir = true;
        state.diTanah = true;
      } else if (yBaru <= lantaiY) {
        const impak = Math.abs(ps.vy);
        karakter.position.set(rx, lantaiY, rz);
        benturan = { x: rx, y: lantaiY + 0.08, z: rz, kekuatan: Math.max(3, impak),
          jumlahDebu: impak > 12 ? 22 : 10, jumlahPercikan: impak > 12 ? 6 : 0 };
        ps.vx = 0; ps.vz = 0; ps.vy = 0;
        state.diTanah = true;
        if (impak <= 7.5) {
          ps.fase = 'mendarat'; ps.waktuFase = 0; ps.cedera = null;
          guncangan = 0.18;
          state.ekspresiOtomatis = { mimik: 'senang', sisa: 1.2 };
        } else if (impak <= 15) {
          ps.fase = 'terkapar'; ps.waktuFase = 0; ps.cedera = 'sedang';
          ps.durasiTerkapar = 2.6;
          guncangan = 0.55;
          state.ekspresiOtomatis = { mimik: 'meringis', sisa: 3.0 };
        } else {
          // Tanpa parasut / membuka terlalu rendah: cedera berat, pingsan lama.
          ps.fase = 'terkapar'; ps.waktuFase = 0; ps.cedera = 'berat';
          ps.durasiTerkapar = 5.5;
          // Belum sempat membuka parasut: UI ASTAGA gaya GTA di index.
          ps.astaga = !ps.pernahBuka || ps.terbuka < 0.35;
          guncangan = 0.95;
          state.ekspresiOtomatis = { mimik: 'meringis', sisa: 6.0 };
        }
      } else {
        karakter.position.set(rx, yBaru, rz);
      }
      if (karakter.rotation) {
        karakter.rotation.order = 'YXZ';
        karakter.rotation.y = ps.yaw;
        karakter.rotation.x = 0;
        karakter.rotation.z = 0;
      }
    } else if (ps.fase === 'mendarat' || ps.fase === 'mendarat_air') {
      const durasi = ps.fase === 'mendarat_air' ? 0.7 : 1.05;
      if (ps.waktuFase >= durasi) {
        _akhiriParasut(ps, karakter);
        return { mengemudi: false, parasut: false, selesaiParasut: true,
          gerak: state.berenang ? 'mengambang' : 'diam', diTanah: true,
          berenang: state.berenang, ekspresiDisarankan: null };
      }
    } else if (ps.fase === 'terkapar') {
      if (ps.waktuFase >= (ps.durasiTerkapar || 2.6)) {
        ps.fase = 'bangkit'; ps.waktuFase = 0;
        ps.durasiBangkit = ps.cedera === 'berat' ? 1.6 : 1.0;
      }
    } else if (ps.fase === 'bangkit') {
      if (ps.waktuFase >= (ps.durasiBangkit || 1.0)) {
        _akhiriParasut(ps, karakter);
        return { mengemudi: false, parasut: false, selesaiParasut: true,
          gerak: 'diam', diTanah: true, cedera: ps.cedera,
          ekspresiDisarankan: 'wajah_terluka' };
      }
    }

    _sinkronModelParasut(ps, karakter);
    const tanahKini = pDasar(karakter.position.x, karakter.position.z);
    const animMap = {
      jatuh_bebas: 'parasut_jatuh_bebas',
      membuka: 'parasut_membuka',
      melayang: 'parasut_melayang',
      mendarat: 'parasut_mendarat',
      mendarat_air: 'parasut_mendarat',
      terkapar: 'jatuh_terkapar',
      bangkit: 'bangkit_jatuh'
    };
    const progres = ps.fase === 'membuka' ? ps.terbuka
      : ps.fase === 'mendarat' ? Math.min(1, ps.waktuFase / 1.05)
      : ps.fase === 'bangkit' ? Math.min(1, ps.waktuFase / (ps.durasiBangkit || 1.0))
      : ps.waktuTotal;
    return {
      mengemudi: false,
      parasut: true,
      faseParasut: ps.fase,
      gerak: animMap[ps.fase] || 'parasut_melayang',
      progresAnimasi: progres,
      ketinggian: Math.max(0, karakter.position.y - (Number.isFinite(tanahKini) ? tanahKini : 0)),
      kecepatanTurun: Math.abs(ps.vy),
      kecepatanMaju: Math.hypot(ps.vx, ps.vz),
      cedera: ps.cedera,
      astaga: !!ps.astaga && (ps.fase === 'terkapar' || ps.fase === 'bangkit'),
      waktuAstaga: ps.fase === 'bangkit'
        ? (ps.durasiTerkapar || 0) + ps.waktuFase : ps.waktuFase,
      heliMendarat: ps.heliMendarat,
      benturan,
      guncangan,
      diTanah: state.diTanah,
      berenang: state.berenang,
      ekspresiDisarankan: ps.fase === 'jatuh_bebas' ? 'panik'
        : (ps.fase === 'terkapar' ? 'meringis' : null),
      gerakKamera: 'lari'
    };
  }

  function _akhiriParasut(ps, karakter) {
    // Kanopi terlipat hilang dari dunia.
    if (ps.model && ps.model.parent && typeof ps.model.parent.remove === 'function') {
      ps.model.parent.remove(ps.model);
    }
    if (karakter && karakter.rotation) {
      karakter.rotation.x = 0;
      karakter.rotation.z = 0;
      karakter.rotation.y = ps.yaw;
    }
    state.parasut = null;
    state.diTanah = true;
    state.kecepatanY = 0;
    state.tinggiLompat = 0;
  }

  // Mulai jatuh bebas berparasut dari sumber apa pun (helikopter/jetpack).
  function _mulaiJatuhBebasParasut(karakter, opsi = {}) {
    if (!karakter || !karakter.position || state.parasut) return false;
    const model = _buatModelParasut();
    if (model && karakter.parent && typeof karakter.parent.add === 'function') {
      karakter.parent.add(model);
    }
    state.parasut = {
      fase: 'jatuh_bebas',
      waktuFase: 0,
      waktuTotal: 0,
      vx: opsi.vx || 0,
      vy: opsi.vy || 0,
      vz: opsi.vz || 0,
      yaw: opsi.yaw || 0,
      terbuka: 0,
      mintaBuka: false,
      pernahBuka: false,
      astaga: false,
      heli: opsi.heli || null,
      heliMendarat: false,
      dariJetpack: !!opsi.dariJetpack,
      model,
      skalaAsli: opsi.skalaAsli || state.skalaAsliKarakter || 1,
      ketinggianAwal: opsi.ketinggianAwal || 0,
      cedera: null
    };
    state.diTanah = false;
    state.berenang = false;
    state.diAir = false;
    state.ekspresiOtomatis = { mimik: 'panik', sisa: 2.0 };
    _sinkronModelParasut(state.parasut, karakter);
    return true;
  }

  // ---- Jetpack ATC: ransel terbang pemain ----
  // Terparkir di depan Menara ATC; E memakai/melepas. SPACE naik, SHIFT
  // turun, WASD arah relatif kamera, R boost, X rem udara. Melepas di udara
  // menyambung ke mekanisme parasut yang sama seperti lompat dari helikopter,
  // sedangkan jetpacknya jatuh sendiri dan bisa dipakai lagi di titik jatuhnya.
  const JETPACK_ATC = { x: 259.2, y: 0.14, z: -213.6, yaw: 0.42 };
  const JETPACK_BATAS_Y = 2600; // sama dengan langit-langit roket: luar angkasa

  function _apiJetpack(model) {
    return model && model.userData ? model.userData.jetpack : null;
  }

  function daftarkanJetpackParkir(model, opsi = {}) {
    if (!model) return null;
    const api = _apiJetpack(model);
    state.jetpackParkir = {
      model,
      api,
      x: Number.isFinite(opsi.x) ? opsi.x : JETPACK_ATC.x,
      y: Number.isFinite(opsi.y) ? opsi.y : JETPACK_ATC.y,
      z: Number.isFinite(opsi.z) ? opsi.z : JETPACK_ATC.z,
      yaw: Number.isFinite(opsi.yaw) ? opsi.yaw : JETPACK_ATC.yaw,
      bahanBakar: Number.isFinite(opsi.bahanBakar) ? opsi.bahanBakar : 100,
      terparkir: true,
      jatuh: null
    };
    if (api && typeof api.aturMode === 'function') api.aturMode('parkir');
    return state.jetpackParkir;
  }

  function jetpackTerdekat(posisi, jarakMaks = 3.6) {
    const jp = state.jetpackParkir;
    if (!jp || !jp.terparkir || jp.jatuh || state.jetpack || state.parasut || !posisi) return null;
    const jarak = Math.hypot(posisi.x - jp.x, posisi.z - jp.z);
    const bedaY = Math.abs((posisi.y || 0) - jp.y);
    if (jarak > jarakMaks || bedaY > 2.6) return null;
    return { ...jp, jarak };
  }

  function _tanahJetpack(x, z, konteks = {}, ySaatIni = Infinity) {
    const pDasar = konteks.pijakanDasar || konteks.pijakan;
    let tanah = typeof pDasar === 'function' ? pDasar(x, z) : 0;
    if (!Number.isFinite(tanah)) tanah = 0;
    if (typeof ambilPermukaanPendaratanHelikopter === 'function') {
      const perm = ambilPermukaanPendaratanHelikopter(x, z);
      if (perm && ySaatIni >= perm.yPermukaan - 0.4) {
        tanah = Math.max(tanah, perm.yPermukaan);
      }
    }
    return tanah;
  }

  function _sinkronModelJetpackDipakai(jp, karakter) {
    const api = jp && jp.api;
    if (!api || !karakter || !karakter.position) return;
    const sk = jp.skalaAsli || 1;
    const yaw = jp.yaw || 0;
    const pitch = jp.pitch || 0;
    const roll = jp.roll || 0;
    // Offset punggung lokal (0, 0.92, -0.34) diputar roll -> pitch -> yaw.
    let lx = 0, ly = 0.92 * sk, lz = -0.34 * sk;
    const cz = Math.cos(roll), sz = Math.sin(roll);
    let x1 = lx * cz - ly * sz;
    let y1 = lx * sz + ly * cz;
    const cx = Math.cos(pitch), sx = Math.sin(pitch);
    let y2 = y1 * cx - lz * sx;
    let z2 = y1 * sx + lz * cx;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x3 = x1 * cy + z2 * sy;
    const z3 = -x1 * sy + z2 * cy;
    api.aturTransform(
      karakter.position.x + x3,
      karakter.position.y + y2,
      karakter.position.z + z3,
      yaw, pitch, roll);
  }

  function pakaiJetpack(karakter, konteks = {}) {
    if (!karakter || !karakter.position || state.jetpack || state.parasut
        || state.sedangMengemudi || state.transisiMobil || state.jatuhMotor) return false;
    const dekat = jetpackTerdekat(karakter.position, 4.2);
    if (!dekat) return false;
    const jpParkir = state.jetpackParkir;
    jpParkir.terparkir = false;
    jpParkir.jatuh = null;
    const tanah = _tanahJetpack(karakter.position.x, karakter.position.z, konteks, karakter.position.y);
    const skAsli = (karakter.scale && karakter.scale.y) || state.skalaAsliKarakter || 1;
    state.skalaAsliKarakter = skAsli;
    state.jetpack = {
      fase: 'darat',
      waktuFase: 0,
      waktuTotal: 0,
      vx: 0, vy: 0, vz: 0,
      yaw: (karakter.rotation && karakter.rotation.y) || jpParkir.yaw || 0,
      pitch: 0, roll: 0,
      throttle: 0,
      bahanBakar: Math.max(0, Math.min(100, jpParkir.bahanBakar)),
      model: jpParkir.model,
      api: jpParkir.api,
      skalaAsli: skAsli,
      diTanah: karakter.position.y <= tanah + 0.35,
      tanahY: tanah,
      ketinggian: Math.max(0, karakter.position.y - tanah),
      pesan: 'Jetpack terpasang'
    };
    if (state.jetpack.api && typeof state.jetpack.api.aturMode === 'function') {
      state.jetpack.api.aturMode('dipakai');
    }
    state.sedangDuduk = false;
    state.sedangJongkok = false;
    state.sedangTiarap = false;
    state.jalanToggle = false;
    state.lariToggle = false;
    state.berenang = false;
    state.diAir = false;
    _sinkronModelJetpackDipakai(state.jetpack, karakter);
    if (state.jetpack.api) {
      state.jetpack.api.perbarui(0, { throttle: 0, bahanBakar: state.jetpack.bahanBakar });
    }
    return true;
  }

  function _parkirJetpackDi(karakter, konteks, x, z, yaw) {
    const jp = state.jetpack;
    const parkir = state.jetpackParkir;
    if (!jp || !parkir) return false;
    const tanah = _tanahJetpack(x, z, konteks, karakter ? karakter.position.y : Infinity);
    parkir.x = x; parkir.y = tanah; parkir.z = z; parkir.yaw = yaw || 0;
    parkir.bahanBakar = jp.bahanBakar;
    parkir.terparkir = true;
    parkir.jatuh = null;
    const diDudukan = Math.hypot(x - JETPACK_ATC.x, z - JETPACK_ATC.z) < 1.2;
    if (jp.api) {
      if (diDudukan) {
        jp.api.aturMode('parkir');
      } else {
        jp.api.aturMode('tergeletak');
        // Tergeletak miring di tanah, tetap bisa diambil lagi dengan E.
        jp.api.aturTransform(x, tanah + 0.34, z, yaw || 0, 0.25, 1.25);
      }
      jp.api.perbarui(0, { throttle: 0, bahanBakar: parkir.bahanBakar });
    }
    state.jetpack = null;
    if (karakter && karakter.rotation) {
      karakter.rotation.x = 0;
      karakter.rotation.z = 0;
    }
    state.diTanah = true;
    state.kecepatanY = 0;
    state.tinggiLompat = 0;
    return true;
  }

  function lepaskanJetpack(karakter, konteks = {}, opsi = {}) {
    const jp = state.jetpack;
    if (!jp || !karakter || !karakter.position) return false;
    const tanah = _tanahJetpack(karakter.position.x, karakter.position.z, konteks, karakter.position.y);
    const ketinggian = karakter.position.y - tanah;
    if (opsi.parkirInstan || jp.diTanah || ketinggian <= 0.35) {
      // Di darat: letakkan jetpack di samping pemain (atau kembali ke
      // dudukan ATC bila pemain sedang berada tepat di depannya).
      const dekatDudukan = Math.hypot(karakter.position.x - JETPACK_ATC.x,
        karakter.position.z - JETPACK_ATC.z) < 3.4;
      if (dekatDudukan && !opsi.parkirDiTempat) {
        return _parkirJetpackDi(karakter, konteks, JETPACK_ATC.x, JETPACK_ATC.z, JETPACK_ATC.yaw);
      }
      const sisiX = Math.cos(jp.yaw), sisiZ = -Math.sin(jp.yaw);
      return _parkirJetpackDi(karakter, konteks,
        karakter.position.x + sisiX * 0.95,
        karakter.position.z + sisiZ * 0.95,
        jp.yaw);
    }
    // Di udara: jetpack terlepas dan jatuh sendiri; pemain terjun bebas
    // dengan mekanisme parasut yang sudah ada (SPACE membuka kanopi).
    const parkir = state.jetpackParkir;
    if (parkir) {
      parkir.terparkir = false;
      parkir.bahanBakar = jp.bahanBakar;
      parkir.jatuh = {
        x: karakter.position.x - Math.sin(jp.yaw) * 0.4,
        y: karakter.position.y + 0.85,
        z: karakter.position.z - Math.cos(jp.yaw) * 0.4,
        vx: jp.vx * 0.92, vy: jp.vy * 0.9, vz: jp.vz * 0.92,
        yaw: jp.yaw, pitch: jp.pitch, roll: jp.roll,
        putarPitch: 2.6, putarRoll: -3.4,
        waktu: 0
      };
      if (jp.api && typeof jp.api.aturMode === 'function') jp.api.aturMode('jatuh');
    }
    const vx = jp.vx, vy = jp.vy, vz = jp.vz, yaw = jp.yaw;
    state.jetpack = null;
    if (karakter.rotation) {
      karakter.rotation.order = 'YXZ';
      karakter.rotation.set(0, yaw, 0);
    }
    return _mulaiJatuhBebasParasut(karakter, {
      vx, vy, vz, yaw,
      skalaAsli: jp.skalaAsli,
      ketinggianAwal: ketinggian,
      dariJetpack: true
    });
  }

  function perbaruiJetpackLingkungan(dt, konteks = {}) {
    const parkir = state.jetpackParkir;
    if (!parkir || !parkir.api) return null;
    const langkah = Math.max(0.001, Math.min(0.05, dt || 0.016));
    if (parkir.jatuh) {
      const j = parkir.jatuh;
      j.waktu += langkah;
      const rho = Math.exp(-Math.max(0, j.y) / 520);
      j.vy -= 22 * (1 - 0.45 * Math.min(1, Math.max(0, j.y) / JETPACK_BATAS_Y)) * langkah;
      j.vy += (-38 - j.vy) * Math.min(1, langkah * 0.22 * rho);
      const redam = Math.max(0, 1 - langkah * 0.28 * rho);
      j.vx *= redam; j.vz *= redam;
      j.x += j.vx * langkah;
      j.y += j.vy * langkah;
      j.z += j.vz * langkah;
      j.pitch += j.putarPitch * langkah;
      j.roll += j.putarRoll * langkah;
      const tanah = _tanahJetpack(j.x, j.z, konteks, j.y);
      let benturan = null;
      if (j.y <= tanah + 0.34) {
        const impak = Math.abs(j.vy);
        j.y = tanah + 0.34;
        benturan = { x: j.x, y: tanah + 0.10, z: j.z, kekuatan: Math.max(3, impak),
          jumlahDebu: impak > 14 ? 20 : 9, jumlahPercikan: impak > 18 ? 7 : 0 };
        parkir.x = j.x; parkir.y = tanah; parkir.z = j.z; parkir.yaw = j.yaw;
        parkir.terparkir = true;
        parkir.jatuh = null;
        parkir.api.aturMode('tergeletak');
        parkir.api.aturTransform(j.x, tanah + 0.34, j.z, j.yaw, 0.25, 1.25);
        parkir.api.perbarui(langkah, { throttle: 0, bahanBakar: parkir.bahanBakar,
          tanahY: tanah, jarakTanah: 0.3 });
        return { jatuh: false, terparkir: true, benturan, bahanBakar: parkir.bahanBakar };
      }
      parkir.api.aturTransform(j.x, j.y, j.z, j.yaw, j.pitch, j.roll);
      parkir.api.perbarui(langkah, {
        throttle: j.waktu < 0.45 ? 0.35 * (1 - j.waktu / 0.45) : 0,
        bahanBakar: parkir.bahanBakar,
        vx: j.vx, vy: j.vy, vz: j.vz,
        tanahY: tanah, jarakTanah: j.y - tanah,
        diLuarAngkasa: j.y >= 600
      });
      return { jatuh: true, terparkir: false, benturan, bahanBakar: parkir.bahanBakar,
        ketinggian: Math.max(0, j.y - tanah) };
    }
    if (parkir.terparkir && !state.jetpack) {
      // Mengisi bahan bakar perlahan saat terparkir/tergeletak.
      parkir.bahanBakar = Math.min(100, parkir.bahanBakar + langkah * 9);
      const diDudukan = Math.hypot(parkir.x - JETPACK_ATC.x, parkir.z - JETPACK_ATC.z) < 1.2;
      if (diDudukan) parkir.api.aturMode('parkir');
      parkir.api.perbarui(langkah, { throttle: 0, bahanBakar: parkir.bahanBakar });
      return { jatuh: false, terparkir: true, bahanBakar: parkir.bahanBakar };
    }
    return null;
  }

  function perbaruiJetpack(dt, karakter, konteks = {}) {
    const jp = state.jetpack;
    if (!jp || !karakter || !karakter.position) return { mengemudi: false, jetpack: false };
    const langkahTotal = Math.max(0.001, Math.min(0.05, dt || 0.016));
    jp.waktuTotal += langkahTotal;
    jp.waktuFase += langkahTotal;
    const pDasar = konteks.pijakanDasar || konteks.pijakan || (() => 0);
    const { maju, samping } = arahInput();
    const naik = tombol.has('space');
    const turun = tombol.has('shift');
    const boost = tombol.has('r');
    const rem = tombol.has('x');
    const sudutKamera = konteks.sudutKamera !== undefined ? konteks.sudutKamera : jp.yaw + Math.PI;
    const fX = -Math.sin(sudutKamera), fZ = -Math.cos(sudutKamera);
    const rX = Math.cos(sudutKamera), rZ = -Math.sin(sudutKamera);
    let benturan = null;
    let guncangan = 0;
    let pesan = '';

    // Sub-langkah agar kecepatan tinggi tidak menembus dinding/tanah.
    const lajuAwal = Math.hypot(jp.vx, jp.vy, jp.vz);
    const jumlahSub = Math.max(1, Math.min(8, Math.ceil(lajuAwal * langkahTotal / 0.55)));
    const langkah = langkahTotal / jumlahSub;

    for (let sub = 0; sub < jumlahSub; sub++) {
      const tanahAwal = _tanahJetpack(karakter.position.x, karakter.position.z, konteks, karakter.position.y);
      const alt = Math.max(0, karakter.position.y - tanahAwal);
      const rho = Math.exp(-alt / 520); // udara menipis menuju luar angkasa
      const gravitasi = 22 * (1 - 0.52 * Math.min(1, alt / JETPACK_BATAS_Y));
      const adaBahan = jp.bahanBakar > 0.01;
      let konsumsi = 0;

      if (jp.fase === 'terkapar' || jp.fase === 'bangkit' || jp.fase === 'mendarat') {
        jp.vx = 0; jp.vz = 0; jp.vy = 0;
        jp.throttle += (0 - jp.throttle) * Math.min(1, langkah * 7);
        karakter.position.y = tanahAwal;
        jp.diTanah = true;
        jp.tanahY = tanahAwal;
        jp.ketinggian = 0;
        break;
      }

      if (jp.diTanah && !(naik && adaBahan)) {
        // Di darat pemain tetap bisa berjalan memakai jetpack.
        jp.fase = 'darat';
        const lajuJalan = boost ? 6.4 : 3.9;
        let targetVx = 0, targetVz = 0;
        if (maju || samping) {
          const mag = Math.hypot(maju, samping) || 1;
          targetVx = (fX * maju + rX * samping) / mag * lajuJalan;
          targetVz = (fZ * maju + rZ * samping) / mag * lajuJalan;
          const targetYaw = Math.atan2(targetVx, targetVz);
          jp.yaw += selisihSudut(targetYaw, jp.yaw) * Math.min(1, langkah * 9);
        }
        const campur = Math.min(1, langkah * 8);
        jp.vx += (targetVx - jp.vx) * campur;
        jp.vz += (targetVz - jp.vz) * campur;
        jp.vy = 0;
        jp.throttle += ((adaBahan ? 0.045 : 0) - jp.throttle) * Math.min(1, langkah * 6);
        konsumsi = adaBahan ? 0.012 : 0;
        pesan = adaBahan
          ? 'Jetpack siap • tahan [SPACE] untuk lepas landas'
          : 'Bahan bakar habis • lepas [E] dan tunggu pengisian di dudukan';
      } else {
        if (jp.diTanah && naik && adaBahan) {
          jp.diTanah = false;
          jp.fase = 'terbang';
          jp.waktuFase = 0;
          jp.vy = Math.max(jp.vy, 2.6);
          guncangan = Math.max(guncangan, 0.16);
          benturan = benturan || { x: karakter.position.x, y: tanahAwal + 0.08,
            z: karakter.position.z, kekuatan: 5, jumlahDebu: 16 };
        }
        jp.fase = 'terbang';
        // --- Vertikal: hover otomatis, SPACE naik, SHIFT turun, X rem ---
        let targetVy;
        let targetThrottle;
        if (!adaBahan) {
          targetVy = -34;
          targetThrottle = 0;
          pesan = 'BAHAN BAKAR HABIS! • [E] lepas & terjun parasut';
        } else if (rem) {
          targetVy = 0;
          targetThrottle = 0.52;
          pesan = 'Rem udara aktif';
        } else if (naik) {
          const plafon = alt > JETPACK_BATAS_Y - 90
            ? Math.max(0, (JETPACK_BATAS_Y - alt) / 90) : 1;
          targetVy = (boost ? 46 : 19) * plafon + (alt > 900 ? 14 : 0);
          if (alt >= JETPACK_BATAS_Y) targetVy = 0;
          targetThrottle = boost ? 1.22 : 0.92;
          konsumsi += boost ? 1.02 : 0.60;
          pesan = alt >= 600 ? 'LUAR ANGKASA' : (boost ? 'Boost jetpack!' : 'Jetpack naik');
        } else if (turun) {
          targetVy = boost ? -19 : -10.5;
          targetThrottle = 0.24;
          konsumsi += 0.16;
          pesan = 'Jetpack turun';
        } else {
          targetVy = 0; // hover stabil
          targetThrottle = 0.46;
          konsumsi += 0.30;
          pesan = alt >= 600 ? 'Melayang di luar angkasa' : 'Hover jetpack';
        }
        // Flare pendaratan otomatis: semburan merem laju turun makin dekat
        // tanah, jadi SHIFT sampai menyentuh tanah tetap mendarat aman.
        if (adaBahan && targetVy < 0 && alt < 14) {
          targetVy = Math.max(targetVy, -(2.2 + alt * 0.6));
        }
        if (adaBahan) {
          const respons = rem ? 4.5 : (naik ? 1.55 : (turun ? 2.6 : 4.0));
          jp.vy += (targetVy - jp.vy) * Math.min(1, langkah * respons);
        } else {
          jp.vy -= gravitasi * langkah;
          jp.vy += (-34 - jp.vy) * Math.min(1, langkah * 0.35 * rho);
        }
        jp.throttle += (targetThrottle - jp.throttle) * Math.min(1, langkah * 7);

        // --- Horizontal: WASD relatif kamera, dinamis + drag udara ---
        const maksHorizontal = rem ? 0 : (boost ? (alt > 600 ? 48 : 34) : 17);
        let targetVx = 0, targetVz = 0;
        if ((maju || samping) && !rem && adaBahan) {
          const mag = Math.hypot(maju, samping) || 1;
          targetVx = (fX * maju + rX * samping) / mag * maksHorizontal;
          targetVz = (fZ * maju + rZ * samping) / mag * maksHorizontal;
          konsumsi += boost ? 0.34 : 0.16;
          const targetYaw = Math.atan2(targetVx, targetVz);
          jp.yaw += selisihSudut(targetYaw, jp.yaw) * Math.min(1, langkah * (boost ? 2.6 : 3.6));
        }
        const responsH = rem ? 3.4 : (adaBahan ? 1.65 : 0.35 * rho);
        const campurH = Math.min(1, langkah * responsH);
        jp.vx += (targetVx - jp.vx) * campurH;
        jp.vz += (targetVz - jp.vz) * campurH;
        if (!maju && !samping && !rem) {
          const redam = Math.max(0, 1 - langkah * (0.55 * rho + 0.08));
          jp.vx *= redam; jp.vz *= redam;
        }
        if (rem) konsumsi += 0.22;
      }

      jp.bahanBakar = Math.max(0, jp.bahanBakar - konsumsi * langkah);
      if (state.jetpackParkir) state.jetpackParkir.bahanBakar = jp.bahanBakar;

      // --- Integrasi + kolisi ---
      const nx = karakter.position.x + jp.vx * langkah;
      const nz = karakter.position.z + jp.vz * langkah;
      let rx = nx, rz = nz, lantaiY = tanahAwal, atapY = null, perm = null;
      if (typeof gerakDenganKolisi3D === 'function' && konteks.kolisi3D !== false) {
        const res = gerakDenganKolisi3D({
          x: karakter.position.x, y: karakter.position.y, z: karakter.position.z,
          nx, nz, skala: jp.skalaAsli, pijakanDasar: pDasar,
          konteks: { ...konteks, rotY: jp.yaw,
            sendi: karakter.userData && karakter.userData.sendi, punyaRansel: true }
        });
        rx = res.x; rz = res.z; lantaiY = res.lantaiY; atapY = res.atapY; perm = res.permukaan;
        if (res.terbenturDinding) {
          const impakDinding = Math.hypot(jp.vx, jp.vz);
          if (impakDinding > 7) {
            guncangan = Math.max(guncangan, Math.min(0.65, impakDinding / 42));
            benturan = benturan || { x: rx, y: karakter.position.y + 0.7, z: rz,
              kekuatan: impakDinding, jumlahDebu: 8, jumlahPercikan: 5 };
          }
          jp.vx *= 0.32; jp.vz *= 0.32;
        }
      } else {
        lantaiY = _tanahJetpack(nx, nz, konteks, karakter.position.y);
      }
      // Atap/helipad tower adalah permukaan pendaratan jetpack juga.
      if (typeof ambilPermukaanPendaratanHelikopter === 'function') {
        const permPad = ambilPermukaanPendaratanHelikopter(rx, rz);
        if (permPad && karakter.position.y >= permPad.yPermukaan - 0.4) {
          lantaiY = Math.max(lantaiY, permPad.yPermukaan);
        }
      }
      jp.tanahY = lantaiY;
      let yBaru = karakter.position.y + jp.vy * langkah;
      const tinggiKarakter = 1.55 * jp.skalaAsli;
      if (atapY !== null && atapY !== undefined && jp.vy > 0 && yBaru + tinggiKarakter > atapY) {
        yBaru = Math.max(lantaiY, atapY - tinggiKarakter);
        jp.vy = Math.min(jp.vy, 0);
        guncangan = Math.max(guncangan, 0.18);
      }
      if (yBaru >= JETPACK_BATAS_Y) {
        yBaru = JETPACK_BATAS_Y;
        jp.vy = Math.min(jp.vy, 0);
      }
      const ambangAir = (typeof ATURAN_PHYSICS !== 'undefined'
        ? ATURAN_PHYSICS.air.ambangBerenang : 0.68) * jp.skalaAsli;
      const diAirDalam = perm && perm.diAir && perm.kedalaman >= ambangAir;
      const lantaiEfektif = diAirDalam ? Math.max(lantaiY, perm.mukaAir - 0.12) : lantaiY;

      if (!jp.diTanah && yBaru <= lantaiEfektif && jp.vy <= 0.4) {
        const impak = Math.abs(jp.vy);
        const lajuHorizontal = Math.hypot(jp.vx, jp.vz);
        karakter.position.set(rx, lantaiEfektif, rz);
        benturan = { x: rx, y: lantaiEfektif + 0.08, z: rz,
          kekuatan: Math.max(4, impak + lajuHorizontal * 0.35),
          jumlahDebu: diAirDalam ? 4 : (impak > 10 ? 24 : 14),
          jumlahPercikan: diAirDalam ? 18 : (impak > 14 ? 7 : 0) };
        jp.vx = 0; jp.vz = 0; jp.vy = 0;
        jp.diTanah = true;
        jp.ketinggian = 0;
        jp.waktuFase = 0;
        if (impak > 15) {
          jp.fase = 'terkapar';
          jp.durasiTerkapar = 3.4;
          guncangan = Math.max(guncangan, 0.85);
          state.ekspresiOtomatis = { mimik: 'meringis', sisa: 4 };
          pesan = 'Mendarat keras! Jetpack menghantam tanah';
        } else if (impak > 8.5 || lajuHorizontal > 13) {
          jp.fase = 'mendarat';
          jp.durasiMendarat = 0.85;
          guncangan = Math.max(guncangan, 0.42);
          pesan = diAirDalam ? 'Mendarat di air!' : 'Mendarat keras, lutut menyerap benturan';
        } else {
          jp.fase = 'mendarat';
          jp.durasiMendarat = 0.58;
          guncangan = Math.max(guncangan, 0.16);
          pesan = diAirDalam ? 'Mendarat di permukaan air' : 'Mendarat aman';
          state.ekspresiOtomatis = { mimik: 'senang', sisa: 1.1 };
        }
        break;
      }
      karakter.position.set(rx, yBaru, rz);
      jp.ketinggian = Math.max(0, yBaru - lantaiY);
      if (jp.diTanah) {
        karakter.position.y = lantaiEfektif;
        jp.ketinggian = 0;
      }
    }

    // Fase pemulihan setelah mendarat/terkapar.
    if (jp.fase === 'mendarat' && jp.waktuFase >= (jp.durasiMendarat || 0.58)) {
      jp.fase = 'darat'; jp.waktuFase = 0;
    } else if (jp.fase === 'terkapar' && jp.waktuFase >= (jp.durasiTerkapar || 3.4)) {
      jp.fase = 'bangkit'; jp.waktuFase = 0;
    } else if (jp.fase === 'bangkit' && jp.waktuFase >= 1.15) {
      jp.fase = 'darat'; jp.waktuFase = 0;
    }
    if (jp.fase === 'terkapar') pesan = 'Terkapar setelah mendarat keras...';
    else if (jp.fase === 'bangkit') pesan = 'Bangkit kembali...';
    jp.pesan = pesan || jp.pesan;

    // Kemiringan badan dinamis mengikuti kecepatan lokal.
    const sinYaw = Math.sin(jp.yaw), cosYaw = Math.cos(jp.yaw);
    const vMajuLokal = jp.vx * sinYaw + jp.vz * cosYaw;
    const vSampingLokal = jp.vx * cosYaw - jp.vz * sinYaw;
    const targetPitch = jp.diTanah ? 0
      : Math.max(-0.18, Math.min(0.62, vMajuLokal * 0.016 + (naik ? -0.05 : 0)));
    const targetRoll = jp.diTanah ? 0
      : Math.max(-0.48, Math.min(0.48, -vSampingLokal * 0.018 - samping * 0.10));
    const campurTilt = Math.min(1, langkahTotal * 5.5);
    jp.pitch += (targetPitch - jp.pitch) * campurTilt;
    jp.roll += (targetRoll - jp.roll) * campurTilt;
    if (karakter.rotation) {
      karakter.rotation.order = 'YXZ';
      karakter.rotation.y = jp.yaw;
      karakter.rotation.x = jp.pitch;
      karakter.rotation.z = jp.roll;
    }
    state.diTanah = jp.diTanah;
    state.kecepatanY = jp.vy;
    state.aktifInput = naik || turun || boost || rem || maju !== 0 || samping !== 0;

    _sinkronModelJetpackDipakai(jp, karakter);
    if (jp.api) {
      jp.api.perbarui(langkahTotal, {
        throttle: jp.throttle,
        boost,
        bahanBakar: jp.bahanBakar,
        vx: jp.vx, vy: jp.vy, vz: jp.vz,
        tanahY: jp.tanahY,
        jarakTanah: jp.ketinggian,
        diLuarAngkasa: jp.ketinggian >= 600
      });
    }

    const kecepatan = Math.hypot(jp.vx, jp.vy, jp.vz);
    const gerakAnimasi = jp.fase === 'terkapar' ? 'jatuh_terkapar'
      : jp.fase === 'bangkit' ? 'bangkit_jatuh'
      : jp.fase === 'mendarat' ? 'jetpack_mendarat'
      : jp.diTanah ? (Math.hypot(jp.vx, jp.vz) > 0.5 ? (boost ? 'lari' : 'jalan') : 'diam')
      : 'jetpack_terbang';
    return {
      mengemudi: false,
      jetpack: true,
      faseJetpack: jp.fase,
      gerak: gerakAnimasi,
      progresAnimasi: gerakAnimasi === 'jetpack_terbang'
        ? { waktu: jp.waktuTotal, throttle: jp.throttle, maju, samping,
            kecepatanVertikal: jp.vy, boost, rem }
        : gerakAnimasi === 'jetpack_mendarat'
          ? { progres: Math.min(1, jp.waktuFase / (jp.durasiMendarat || 0.58)) }
          : jp.waktuTotal,
      ketinggian: jp.ketinggian,
      kecepatan,
      kecepatanVertikal: jp.vy,
      kecepatanHorizontal: Math.hypot(jp.vx, jp.vz),
      bahanBakar: jp.bahanBakar,
      throttle: Math.round(Math.min(1.3, jp.throttle) / 1.3 * 100),
      throttleMentah: jp.throttle,
      boost,
      rem,
      diTanah: jp.diTanah,
      diLuarAngkasa: jp.ketinggian >= 600,
      pesan: jp.pesan,
      benturan,
      guncangan,
      ekspresiDisarankan: jp.fase === 'terkapar' ? 'meringis'
        : (jp.bahanBakar <= 0.01 && !jp.diTanah ? 'panik' : null),
      gerakKamera: jp.diTanah ? 'jalan' : 'lari'
    };
  }

  function perbaruiMobil(dt, karakter, konteks = {}) {
    if (state.jatuhMotor) return perbaruiJatuhMotor(dt, karakter, konteks);
    if (state.jetpack) return perbaruiJetpack(dt, karakter, konteks);
    if (state.parasut) return perbaruiParasut(dt, karakter, konteks);
    if (state.transisiMobil) return perbaruiTransisiMobil(dt, karakter);
    const mobil = state.mobilAktif;
    if (!state.sedangMengemudi || !mobil || !mobil.position) return { mengemudi: false };
    const kd = (mobil.userData && mobil.userData.kendaraan) || {};
    const jenisK = kd.jenis || 'mobil';
    if (jenisK === 'helikopter') return perbaruiHelikopter(dt, karakter, konteks);
    if (jenisK === 'roket') return perbaruiRoket(dt, karakter, konteks);
    if (jenisK === 'pesawat') return perbaruiPesawat(dt, karakter, konteks);
    const adalahRoda2 = jenisK === 'motor' || jenisK === 'skuter';
    const { maju, samping } = arahInput();
    const turbo = tombol.has('space') && (maju >= 0 || state.kelajuanMobil > 1);
    state.sedangTurbo = turbo;

    if (state.ekspresiOtomatis.sisa > 0) {
      state.ekspresiOtomatis.sisa = Math.max(0, state.ekspresiOtomatis.sisa - dt);
      if (state.ekspresiOtomatis.sisa <= 0) state.ekspresiOtomatis.mimik = null;
    }

    const pijakanDasar = konteks.pijakanDasar || konteks.pijakan;
    const gas = turbo && maju === 0 ? 1 : maju;
    const kelSebelum = state.kelajuanMobil;
    const wheelieSebelum = state.wheelie.sudut || 0;
    const remAktif = gas < 0 && state.kelajuanMobil > 0.4;
    const lampuRemAktif = remAktif || (gas < 0 && state.kelajuanMobil >= -0.45);

    if (typeof perbaruiDinamikaLajuMobil === 'function') {
      state.kelajuanMobil = perbaruiDinamikaLajuMobil({
        kecepatan: state.kelajuanMobil,
        gas,
        turbo,
        rem: remAktif,
        mengapung: state.mobilMengapung,
        diAir: state.mobilDiAir,
        jenis: jenisK,
        dt
      });
    } else {
      const maksMaju = turbo ? A.mobilKecepatanTurbo : A.mobilKecepatanMaks;
      const aks = turbo ? A.mobilAkselerasiTurbo : A.mobilAkselerasi;
      if (gas > 0) state.kelajuanMobil = Math.min(maksMaju, state.kelajuanMobil + aks * gas * dt);
      else if (gas < 0) state.kelajuanMobil = Math.max(-A.mobilMundur, state.kelajuanMobil - A.mobilRem * dt);
      else state.kelajuanMobil = Math.abs(state.kelajuanMobil) <= A.mobilGesekan * dt ? 0 : state.kelajuanMobil - Math.sign(state.kelajuanMobil) * A.mobilGesekan * dt;
    }

    // Mekanisme standing/wheelie terukur saat mengendarai motor/skuter dan menekan SPACE
    if (adalahRoda2 && typeof perbaruiFisikaWheelie === 'function') {
      perbaruiFisikaWheelie(state.wheelie, {
        jenis: jenisK,
        kecepatan: state.kelajuanMobil,
        gas,
        turbo,
        rem: remAktif,
        mengapung: state.mobilMengapung,
        sudutStir: state.sudutStir,
        dt
      });
      if (state.wheelie.menyentuhTanah && state.wheelie.impulsTurun > 0) {
        state.suspensi.vDepan += state.wheelie.impulsTurun * 14;
      }
    } else {
      state.wheelie.sudut = 0;
      state.wheelie.vSudut = 0;
      state.wheelie.aktif = false;
      state.wheelie.menyentuhTanah = false;
      state.wheelie.impulsTurun = 0;
    }

    const stirMaks = jenisK === 'skuter' ? 0.64 : (jenisK === 'motor' ? 0.58 : A.mobilStirMaks);
    const panjangSumbu = kd.panjangSumbu || (jenisK === 'skuter' ? 1.38 : (jenisK === 'motor' ? 1.46 : A.mobilJarakSumbu));
    const efekStirWheelie = (adalahRoda2 && state.wheelie.aktif) ? Math.max(0.35, 1 - state.wheelie.sudut * 1.15) : 1.0;
    const stirBatas = (stirMaks / (1 + Math.abs(state.kelajuanMobil) * (adalahRoda2 ? 0.045 : 0.032))) * efekStirWheelie;
    const targetStir = -samping * stirBatas;
    state.sudutStir += (targetStir - state.sudutStir) * Math.min(1, (adalahRoda2 ? 12 : 10) * dt);
    // Kemudi visual wajib berbelok saat A/D ditahan walau motor diam:
    // terapkan langsung ke poros kemudi (stang-lampu-fork-roda satu
    // kesatuan) tanpa menunggu kendaraan bergerak.
    if (kd.porosKemudi && kd.porosKemudi.rotation) {
      kd.porosKemudi.rotation.y = state.sudutStir;
    }

    let ry = (mobil.rotation && mobil.rotation.y) || 0;
    const efekKemudiAir = state.mobilMengapung ? 0.65 : 1.0;
    if ((Math.abs(state.kelajuanMobil) > 0.08 || (state.mobilMengapung && Math.abs(samping) > 0)) && Math.abs(state.sudutStir) > 0.002) {
      const lajuPutar = state.mobilMengapung && Math.abs(state.kelajuanMobil) < 1.2
        ? Math.sign(state.sudutStir) * 0.85
        : (state.kelajuanMobil / panjangSumbu) * Math.tan(state.sudutStir) * efekKemudiAir;
      ry += lajuPutar * dt;
      if (mobil.rotation) mobil.rotation.y = ry;
    }

    const jarakTempuh = state.kelajuanMobil * dt;
    const nx = mobil.position.x + Math.sin(ry) * jarakTempuh;
    const nz = mobil.position.z + Math.cos(ry) * jarakTempuh;

    let fx = nx, fz = nz, fy = mobil.position.y, terbentur = false;
    let benturStatis = false, daftarTumbukan = [];
    let normalBenturX = 0, normalBenturZ = 0;
    let pitchTarget = 0, rollTarget = 0, diAir = false, mengapung = false, kedalaman = 0;

    if (typeof gerakMobilDenganKolisi3D === 'function' && konteks.kolisi3D !== false) {
      const massaA = typeof ambilMassaKendaraan === 'function' ? ambilMassaKendaraan(mobil) : (jenisK === 'skuter' ? 115 : (jenisK === 'motor' ? 175 : 1350));
      const res = gerakMobilDenganKolisi3D({
        x: mobil.position.x,
        y: mobil.position.y,
        z: mobil.position.z,
        nx,
        nz,
        rotY: ry,
        lebar: kd.lebar || 1.96,
        panjang: kd.panjang || 4.30,
        tinggi: kd.tinggi || 1.54,
        lebarSumbu: kd.lebarSumbu,
        panjangSumbu: kd.panjangSumbu,
        kecepatan: state.kelajuanMobil,
        massa: massaA,
        pijakanDasar,
        konteks: { ...konteks, abaikanKendaraan: mobil, abaikanAktor: karakter }
      });
      fx = res.x;
      fz = res.z;
      const faktorVert = Math.min(1, (res.mengapung ? 8 : 18) * dt);
      fy = mobil.position.y + (res.lantaiY - mobil.position.y) * faktorVert;
      pitchTarget = res.pitchTarget || 0;
      rollTarget = res.rollTarget || 0;
      diAir = !!res.diAir;
      mengapung = !!res.mengapung;
      kedalaman = res.kedalaman || 0;
      terbentur = !!res.terbentur;
      benturStatis = !!res.benturStatis;
      daftarTumbukan = Array.isArray(res.daftarTumbukan) ? res.daftarTumbukan : [];
      normalBenturX = res.normalStatisX || 0;
      normalBenturZ = res.normalStatisZ || 0;
    } else if (typeof pijakanDasar === 'function') {
      const d = pijakanDasar(nx, nz);
      if (d !== null && d !== undefined) fy = d;
      else { fx = mobil.position.x; fz = mobil.position.z; terbentur = true; benturStatis = true; }
    }

    state.mobilDiAir = diAir;
    state.mobilMengapung = mengapung;

    // Hitung intensitas benturan aktual & kelola fisika tumbukan realistis
    const mA = typeof ambilMassaKendaraan === 'function' ? ambilMassaKendaraan(mobil) : 1350;
    let kekuatanImpak = 0;
    let benturanVfx = null;
    let guncangan = 0;

    if (daftarTumbukan.length > 0) {
      let massaMaxB = 0;
      for (let i = 0; i < daftarTumbukan.length; i++) {
        const tb = daftarTumbukan[i];
        if ((tb.kekuatan || 0) > kekuatanImpak) {
          kekuatanImpak = tb.kekuatan || 0;
          normalBenturX = tb.nx || normalBenturX;
          normalBenturZ = tb.nz || normalBenturZ;
        }
        massaMaxB = Math.max(massaMaxB, tb.massaB || 45);
      }
      // Kendaraan berat yang menabrak motor/pot hanya melambat sedikit dan terus menggeser tanpa stuck
      const faktorBertahan = Math.max(0.22, Math.min(0.92, mA / (mA + massaMaxB * 0.65)));
      state.kelajuanMobil *= faktorBertahan;
      if (benturStatis && fx === mobil.position.x && fz === mobil.position.z) {
        state.kelajuanMobil = -kelSebelum * (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.tumbukan.koefisienPantul : 0.16);
      }
    } else if (benturStatis) {
      const arahV = kelSebelum >= 0 ? 1 : -1;
      const proyeksiNormal = Math.abs((Math.sin(ry) * arahV) * normalBenturX + (Math.cos(ry) * arahV) * normalBenturZ);
      const macetTotal = (fx === mobil.position.x && fz === mobil.position.z);
      kekuatanImpak = macetTotal ? Math.abs(kelSebelum) : Math.abs(kelSebelum) * Math.max(0.35, proyeksiNormal);
      if (macetTotal) {
        state.kelajuanMobil = -kelSebelum * (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.tumbukan.koefisienPantul : 0.16);
        if (Math.abs(state.kelajuanMobil) < 0.8) state.kelajuanMobil = 0;
      } else {
        state.kelajuanMobil *= (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.tumbukan.redamanGeserDinding : 0.62);
      }
    }

    if (terbentur && kekuatanImpak >= 2.6) {
      const depanTanda = kelSebelum >= 0 ? 1 : -1;
      const titikImpak = _posLokalMobil(mobil, 0, 0.55, (kd.panjang || 2.2) * 0.45 * depanTanda, false);
      benturanVfx = {
        x: titikImpak.x, y: titikImpak.y, z: titikImpak.z,
        kekuatan: kekuatanImpak,
        nx: normalBenturX, nz: normalBenturZ,
        jumlahPercikan: Math.min(18, Math.round(4 + kekuatanImpak * 0.6)),
        jumlahDebu: Math.min(14, Math.round(3 + kekuatanImpak * 0.45)),
        air: diAir
      };
      guncangan = Math.min(0.95, 0.08 + kekuatanImpak * 0.032);
      state.suspensi.vDepan += Math.min(1.8, kekuatanImpak * 0.12);
      state.suspensi.vBelakang -= Math.min(1.2, kekuatanImpak * 0.08);
      if (kekuatanImpak >= (typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.tumbukan.ambangImpakSedang : 6.2)) {
        state.ekspresiOtomatis = { mimik: 'kaget', sisa: 0.75 };
      }

      // Cek kondisi jatuh dari motor / skuter matic akibat tabrakan keras atau wheelie tidak stabil
      const T = typeof ATURAN_PHYSICS !== 'undefined' ? ATURAN_PHYSICS.tumbukan : {};
      const ambangJatuh = wheelieSebelum > 0.22
        ? (T.ambangWheelieJatuh || 7.2)
        : (jenisK === 'skuter' ? (T.ambangImpakJatuhSkuter || 9.2) : (T.ambangImpakJatuhMotor || 10.5));
      const kecepatanTabrak = Math.max(kekuatanImpak, Math.abs(kelSebelum) * 0.92);
      const hanyaObjekRingan = daftarTumbukan.length > 0 && !benturStatis && daftarTumbukan.every(t => (t.massaB || 0) < 90);

      if (adalahRoda2 && !mengapung && !hanyaObjekRingan && kecepatanTabrak >= ambangJatuh) {
        mobil.position.set(fx, fy, fz);
        picuJatuhDariMotor(mobil, karakter, {
          kecepatanImpak: kecepatanTabrak,
          nx: normalBenturX,
          nz: normalBenturZ,
          pijakanDasar,
          diAir
        });
        return {
          mengemudi: false,
          baruJatuhMotor: true,
          jatuhMotor: true,
          faseJatuh: 'terpelanting',
          jenis: jenisK,
          gerak: 'jatuh_terpelanting',
          progresAnimasi: 0,
          ekspresiDisarankan: 'panik',
          benturan: benturanVfx,
          guncangan: Math.max(0.45, guncangan),
          terbentur: true,
          gerakKamera: 'lari'
        };
      }
    }

    const ySebelum = mobil.position.y;
    const jarakAktual = Math.hypot(fx - mobil.position.x, fz - mobil.position.z) * (state.kelajuanMobil >= 0 ? 1 : -1);
    mobil.position.set(fx, fy, fz);
    if (mobil.rotation) {
      const fSusp = Math.min(1, 14 * dt);
      mobil.rotation.x += (pitchTarget - (mobil.rotation.x || 0)) * fSusp;
      mobil.rotation.z += (rollTarget - (mobil.rotation.z || 0)) * fSusp;
    }

    const aksel = dt > 0 ? (state.kelajuanMobil - kelSebelum) / dt : 0;
    const vyMedan = dt > 0 ? (fy - ySebelum) / dt : 0;
    if (typeof perbaruiFisikaSuspensiKendaraan === 'function') {
      perbaruiFisikaSuspensiKendaraan(state.suspensi, {
        dt,
        waktu: konteks.waktu || 0,
        jenis: kd.jenis || 'mobil',
        akselerasi: aksel,
        kecepatan: state.kelajuanMobil,
        impulsMedan: -vyMedan * 0.35
      });
    }

    if (typeof putarRodaMobil === 'function') {
      putarRodaMobil(mobil, jarakAktual, state.sudutStir, {
        akselerasi: aksel,
        turbo,
        rem: lampuRemAktif,
        aktif: true,
        lampuAktif: state.lampuAktif,
        faktorBerkas: konteks.faktorBerkas,
        kecepatan: state.kelajuanMobil,
        kompresiDepan: state.suspensi.depan,
        kompresiBelakang: state.suspensi.belakang,
        sudutWheelie: state.wheelie.sudut
      });
    }
    if (typeof perbaruiPintuMobil === 'function') perbaruiPintuMobil(mobil, dt, 5.0);
    if (typeof sinkronKotakKendaraan === 'function') sinkronKotakKendaraan(mobil);
    sinkronKarakterDiMobil(mobil, karakter);

    const ekspresiSekarang = state.ekspresiOtomatis.sisa > 0
      ? state.ekspresiOtomatis.mimik
      : (adalahRoda2 && state.wheelie.sudut > 0.22 ? 'senang' : null);

    return {
      mengemudi: true,
      jenis: jenisK,
      subJenis: kd.subJenis || null,
      pose: kd.posePengemudi || (jenisK === 'skuter' ? 'duduk_skuter' : (jenisK === 'motor' ? 'duduk_motor' : 'duduk')),
      sudutMiring: kd.bodi && kd.bodi.rotation ? kd.bodi.rotation.z : 0,
      sudutWheelie: state.wheelie.sudut || 0,
      sedangWheelie: !!state.wheelie.aktif,
      kecepatan: state.kelajuanMobil,
      gas,
      rem: remAktif,
      lampuRem: lampuRemAktif,
      lampuAktif: state.lampuAktif,
      turbo,
      sudutStir: state.sudutStir,
      kompresiDepan: state.suspensi.depan,
      kompresiBelakang: state.suspensi.belakang,
      terbentur,
      benturStatis,
      kekuatanImpak,
      benturan: benturanVfx,
      guncangan,
      ekspresiDisarankan: ekspresiSekarang,
      diAir,
      mengapung,
      kedalaman,
      gerakKamera: turbo ? 'lari' : (Math.abs(state.kelajuanMobil) > 1 ? 'jalan' : 'diam')
    };
  }

  return {
    aturan: A,
    state,
    tombol,
    pasang,
    padaKeyDown,
    padaKeyUp,
    spaceRoketDitahan,
    bersihkanTombol,
    aturInputAnalog,
    lompat,
    aturJalan,
    aturLari,
    aturJongkok,
    aturTiarap,
    aturDuduk,
    sedangJalan,
    sedangLari,
    arahInput,
    perbaruiFisikaLompat,
    perbarui,
    cariMobilTerdekat,
    masukMobil,
    keluarMobil,
    picuJatuhDariMotor,
    perbaruiJatuhMotor,
    lompatDariHelikopter,
    perbaruiParasut,
    daftarkanJetpackParkir,
    jetpackTerdekat,
    pakaiJetpack,
    lepaskanJetpack,
    perbaruiJetpack,
    perbaruiJetpackLingkungan,
    perbaruiMobil
  };
}

