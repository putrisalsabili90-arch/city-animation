// Kontrol & fisika terbang pesawat airliner (sistem/kontrol_pesawat.js).
// Model titik-massa: kecepatan, sudut lintasan (gamma), pitch, roll, yaw.
// Lift ∝ kecepatan^2 x CL(sudut serang + flaps), stall bila AoA terlalu besar,
// drag kuadratik + induksi, thrust spool-up, gear/flaps animasi, rem &
// reverse thrust di darat, crash + reset ke parkir.
// Kontrol: W/S throttle, ArrowUp/Down pitch, A/D roll (darat: steering),
// F flaps, G gear, Space rem/reverse, R reset.
(function (global) {
  const G = 9.81;
  // Referensi lift dikalibrasi agar rotasi/lepas landas dengan flaps 1 di
  // ±150-170 km/jam dan pendekatan landing stabil ±130-150 km/jam.
  const V_LIFT = 39;          // kecepatan referensi lift = berat pada CL 1
  const V_MAKS = 66;          // m/s (~238 km/jam) wajar untuk peta kota
  const LANGIT_LANGIT = 320;  // m di atas tanah, lembut
  const THRUST_MAKS = 15.5;   // akselerasi dorong maksimum m/s^2 (runway peta pendek)

  function buatKontrolPesawat() {
    function siapkan(kd, pesawat) {
      if (kd._fisikaSiap) return;
      kd._fisikaSiap = true;
      kd.throttle = kd.throttle || 0;
      kd.spool = 0;
      kd.kecepatan = 0;
      kd.gamma = 0;        // sudut lintasan terbang
      kd.pitch = 0;        // hidung naik positif
      kd.roll = 0;         // bank kanan positif
      kd.flaps = 0;        // 0,1,2
      kd.flapPos = 0;
      kd.gearTurun = true;
      kd.gearPos = 1;      // 1 turun, 0 retract
      kd.fase = 'parkir';
      kd.crash = false;
      kd.stall = false;
      kd._stallTimer = 0;
      kd._rotasiAktif = false;
      kd.pesan = '';
      kd.waktu = 0;
      kd.parkir = {
        x: pesawat.position.x, y: pesawat.position.y, z: pesawat.position.z,
        rotY: pesawat.rotation ? pesawat.rotation.y : 0
      };
    }

    function reset(kd, pesawat) {
      const p = kd.parkir;
      if (p) {
        pesawat.position.set(p.x, p.y, p.z);
        if (pesawat.rotation) pesawat.rotation.set(0, p.rotY, 0);
      }
      kd.throttle = 0; kd.spool = 0; kd.kecepatan = 0;
      kd.gamma = 0; kd.pitch = 0; kd.roll = 0;
      kd.flaps = 0; kd.flapPos = 0;
      kd.gearTurun = true; kd.gearPos = 1;
      kd.fase = 'parkir'; kd.crash = false; kd.stall = false; kd._stallTimer = 0; kd._rotasiAktif = false;
      kd.pesan = 'Pesawat kembali ke parkir apron';
    }

    function animasi(kd, inputRoll) {
      // Fan berputar sesuai spool mesin.
      if (Array.isArray(kd.kipasMesin)) {
        for (const kipas of kd.kipasMesin) {
          if (kipas && kipas.rotation) kipas.rotation.z -= (2 + kd.spool * 46) * kd._dt;
        }
      }
      // Gear retract: hidung lipat ke belakang, utama lipat ke dalam, lalu
      // disembunyikan penuh di akhir animasi agar tidak menggantung terlihat;
      // pintu gear menutup rata mengikuti progres retract.
      const t = 1 - kd.gearPos;
      const gearTerlihat = kd.gearPos > 0.10;
      if (kd.gearHidung) {
        kd.gearHidung.rotation.x = t * 1.45;
        kd.gearHidung.visible = gearTerlihat;
      }
      if (Array.isArray(kd.gearUtama)) {
        for (const gu of kd.gearUtama) {
          if (gu && gu.grup) {
            gu.grup.rotation.z = gu.sisi * t * 1.35;
            gu.grup.visible = gearTerlihat;
          }
        }
      }
      if (Array.isArray(kd.pintuGear)) {
        // Pintu terbuka menggantung saat gear turun, menutup rata saat retract.
        const buka = Math.min(1, Math.max(0, (kd.gearPos - 0.30) / 0.50));
        for (const pg of kd.pintuGear) {
          if (pg && pg.grup) pg.grup.rotation.z = pg.sisi * buka * 1.25;
        }
      }
      // Flaps turun, aileron berlawanan mengikuti roll input.
      const flapSudut = kd.flapPos * 0.42;
      if (kd.flapKiri) kd.flapKiri.rotation.x = flapSudut;
      if (kd.flapKanan) kd.flapKanan.rotation.x = flapSudut;
      if (kd.aileronKiri) kd.aileronKiri.rotation.x = flapSudut * 0.4 - inputRoll * 0.30;
      if (kd.aileronKanan) kd.aileronKanan.rotation.x = flapSudut * 0.4 + inputRoll * 0.30;
      if (kd.rudder) kd.rudder.rotation.y = -inputRoll * 0.18;
      // Strobe ekor berkedip.
      if (kd.strobeEkor) kd.strobeEkor.visible = (kd.waktu % 1.1) < 0.09;
    }

    function perbarui(pesawat, input = {}, dt = 1 / 60, pijakan = 0) {
      const kd = pesawat && pesawat.userData && pesawat.userData.kendaraan;
      if (!pesawat || !kd || !pesawat.position) return { aktif: false };
      siapkan(kd, pesawat);
      const langkah = Math.max(0.001, Math.min(0.05, Number(dt) || 1 / 60));
      kd._dt = langkah;
      kd.waktu += langkah;
      const dasar = Number.isFinite(pijakan) ? pijakan : 0;
      const yTanah = dasar + 0.11;
      const tinggi = pesawat.position.y - yTanah;
      const diDarat = tinggi <= 0.05 && kd.gamma <= 0.01;

      // R reset dari fase apa pun (parkir/taxi/terbang tinggi/crash) ke parkir apron.
      if (input.reset) { reset(kd, pesawat); animasi(kd, 0); return hasil(kd, pesawat, dasar, false); }
      if (kd.crash) {
        kd.throttle = 0; kd.spool = Math.max(0, kd.spool - langkah * 1.5);
        kd.kecepatan = Math.max(0, kd.kecepatan - 14 * langkah);
        animasi(kd, 0);
        return hasil(kd, pesawat, dasar, true);
      }

      // Toggle flaps/gear (tepi naik tombol ditangani controller: input sekali).
      if (input.flapsToggle) kd.flaps = (kd.flaps + 1) % 3;
      if (input.gearToggle && !diDarat) kd.gearTurun = !kd.gearTurun;
      // Gerak linear (bukan eksponensial melambat): gear tuntas ±2 detik,
      // tidak ada sisa menggantung; flaps ±2,2 detik.
      const gerakKe = (nilai, target, laju) =>
        nilai + Math.max(-laju * langkah, Math.min(laju * langkah, target - nilai));
      kd.flapPos = gerakKe(kd.flapPos, kd.flaps / 2, 0.45);
      kd.gearPos = gerakKe(kd.gearPos, kd.gearTurun ? 1 : 0, 0.50);

      // Throttle W/S + spool mesin bertahap.
      if (input.throttleNaik) kd.throttle = Math.min(1, kd.throttle + langkah * 0.80);
      if (input.throttleTurun) kd.throttle = Math.max(0, kd.throttle - langkah * 0.90);
      kd.spool += (kd.throttle - kd.spool) * Math.min(1, langkah * 1.60);

      const v = kd.kecepatan;
      const inputPitch = Math.max(-1, Math.min(1, Number(input.pitch) || 0));
      const inputRoll = Math.max(-1, Math.min(1, Number(input.roll) || 0));

      // Sudut serang & koefisien lift. Stall HANYA stall sungguhan: di udara
      // cukup tinggi, AoA sangat besar (>17 derajat) DAN kecepatan di bawah
      // 42 m/s (151 km/j), bertahan 0,35 detik (bukan transien rotasi/
      // climb/descent normal), dengan hysteresis pulih. Tidak pernah saat
      // parkir/taxi/takeoff/cruise/descent normal.
      const aoa = kd.pitch - kd.gamma;
      const aoaStall = 0.30;
      let cl = 0.32 + 2.35 * aoa + kd.flapPos * 0.34;
      const kondisiStall = !diDarat && tinggi > 3 && aoa > aoaStall && v < 42;
      kd._stallTimer = kondisiStall ? (kd._stallTimer || 0) + langkah : 0;
      if (kd.stall) {
        if (diDarat || aoa < 0.20 || v > 48) { kd.stall = false; kd._stallTimer = 0; }
      } else if (kd._stallTimer >= 0.35) {
        kd.stall = true;
      }
      if (aoa > aoaStall) cl = Math.max(0.25, 1.02 - (aoa - aoaStall) * 2.6) + kd.flapPos * 0.2;
      cl = Math.max(-0.25, Math.min(1.45, cl));
      const lift = G * Math.pow(v / V_LIFT, 2) * cl;
      const drag = 0.00115 * v * v + 0.55 * Math.pow(Math.max(0, cl - 0.3), 2) * Math.pow(v / V_LIFT, 2)
        + kd.flapPos * 0.0018 * v * v + (1 - kd.gearPos) * -0.00035 * v * v + kd.gearPos * 0.0005 * v * v;
      const thrust = kd.spool * THRUST_MAKS * (1 - Math.max(0, v - 42) / 90);

      if (diDarat) {
        // --- Darat: gelinding, steering nosewheel, rem/reverse, rotasi.
        // Kurva throttle taxi: dorongan darat ∝ spool^2 + drag taxi linier
        // yang memudar di kecepatan takeoff, sehingga throttle 20% hanya
        // menggelinding ±5 m/s (18 km/j) terkendali, bukan melesat 86 km/j;
        // throttle penuh tetap akselerasi takeoff penuh.
        const thrustDarat = kd.spool * kd.spool * THRUST_MAKS;
        const dragTaxi = 0.040 * v * Math.max(0, 1 - v / 28);
        let aks = thrustDarat - drag * 0.55 - dragTaxi - 0.35; // rolling resistance
        if (input.rem) aks -= v > 6 ? 9.5 : 6.0; // rem + reverse thrust + spoiler
        if (kd.throttle < 0.03 && !input.rem) aks -= 0.5;
        kd.kecepatan = Math.max(0, Math.min(V_MAKS, v + aks * langkah));
        if (kd.kecepatan < 0.12 && kd.throttle < 0.05) kd.kecepatan = 0;
        // Nosewheel steering efektif: laju belok penuh sejak kecepatan taxi
        // rendah (radius belok ±12 m pada 6 m/s), bantuan belok sebanding
        // kecepatan, memudar halus mendekati kecepatan takeoff agar stabil.
        const faktorSteer = Math.min(1, kd.kecepatan / 2.2)
          * (kd.kecepatan > 18 ? Math.max(0.18, 1 - (kd.kecepatan - 18) / 36) : 1);
        pesawat.rotation.y -= inputRoll * 0.62 * faktorSteer * langkah;
        // Rotasi: pitch naik hanya bila mencapai Vr (flaps 1: ±148 km/jam),
        // dibatasi ±10 derajat agar tidak langsung stall saat lepas landas.
        const vRotasi = 40 - kd.flapPos * 6;
        if (inputPitch > 0 && kd.kecepatan >= vRotasi) {
          // Rotasi sungguhan: hanya input pitch (ArrowUp) pada/lewat Vr yang
          // mengangkat hidung; throttle saja tidak pernah melepas landas.
          kd._rotasiAktif = true;
          kd.pitch = Math.min(0.18, kd.pitch + inputPitch * 0.22 * langkah);
        } else {
          kd.pitch += (0 - kd.pitch) * Math.min(1, langkah * 2.2);
          if (kd.pitch < 0.02 || kd.kecepatan < vRotasi * 0.85) kd._rotasiAktif = false;
        }
        kd.roll += (0 - kd.roll) * Math.min(1, langkah * 3);
        kd.gamma = 0;
        pesawat.position.y = yTanah;
        // Lepas landas hanya sesudah rotasi aktif dan lift mengalahkan berat.
        // Di darat tanpa rotasi lift dibatasi (spoiler/ground effect): pesawat
        // tetap menggelinding di runway walau throttle penuh dan kecepatan tinggi.
        if (kd._rotasiAktif && lift > G * 1.02 && kd.pitch > 0.05) {
          kd.gamma = 0.045;
          pesawat.position.y = yTanah + 0.06;
          kd.fase = 'takeoff';
          kd.pesan = 'Lepas landas! [G] gear naik, [F] flaps';
        } else {
          kd.fase = kd.kecepatan > 1 ? (kd.kecepatan > 16 ? 'takeoff' : 'taxi') : 'parkir';
        }
      } else {
        // --- Udara: pitch/roll, belokan terkoordinasi, energi lintasan.
        const otoritas = Math.min(1, Math.max(0.25, v / 30));
        kd.pitch += inputPitch * 0.30 * otoritas * langkah;
        // Stabilitas: hidung cenderung ke trim AoA, stall menjatuhkan hidung.
        const pitchTrim = kd.gamma + 0.055 + kd.flapPos * 0.05;
        kd.pitch += (pitchTrim - kd.pitch) * Math.min(1, langkah * (kd.stall ? 1.5 : 0.45));
        if (kd.stall) kd.pitch -= 0.35 * langkah;
        kd.pitch = Math.max(-0.42, Math.min(0.36, kd.pitch));

        const rollTarget = inputRoll * 0.72;
        kd.roll += (rollTarget - kd.roll) * Math.min(1, langkah * 1.9);
        // Belokan terkoordinasi: yaw dari bank.
        if (v > 8) pesawat.rotation.y -= Math.tan(kd.roll) * G / Math.max(14, v) * langkah;

        // Ground effect + flare: dekat tanah lift bertambah dan lintasan
        // turun melunak agar pendekatan landing stabil dan touchdown wajar.
        const efekTanah = tinggi < 6 ? 1 + 0.20 * (1 - Math.max(0, tinggi) / 6) : 1;
        const liftVertikal = lift * efekTanah * Math.cos(kd.roll);
        const dGamma = (liftVertikal - G * Math.cos(kd.gamma)) / Math.max(12, v);
        kd.gamma = Math.max(-0.85, Math.min(0.75, kd.gamma + dGamma * langkah));
        // Energi: thrust - drag - komponen gravitasi sepanjang lintasan.
        let aks = thrust - drag - G * Math.sin(kd.gamma);
        kd.kecepatan = Math.max(0, Math.min(V_MAKS + 14, v + aks * langkah));
        if (kd.kecepatan > V_MAKS) kd.kecepatan -= (kd.kecepatan - V_MAKS) * langkah * 0.8;

        const vy = kd.kecepatan * Math.sin(kd.gamma);
        pesawat.position.y += vy * langkah;
        // Langit-langit lembut.
        if (tinggi > LANGIT_LANGIT) {
          pesawat.position.y = yTanah + LANGIT_LANGIT;
          if (kd.gamma > 0) kd.gamma *= Math.max(0, 1 - langkah * 2);
        }
        kd.fase = vy < -1.2 && tinggi < 45 ? 'landing' : 'terbang';

        // Sentuhan tanah.
        if (pesawat.position.y <= yTanah + 0.02 && vy <= 0.4) {
          // Toleransi touchdown wajar: sink sampai -7,5 m/s dan bank sampai
          // ±31 derajat masih selamat; pendekatan 130-150 km/jam stabil.
          const keras = vy < -8.5;
          const miring = Math.abs(kd.roll) > 0.60;
          const gearSiap = kd.gearPos > 0.80;
          pesawat.position.y = yTanah;
          if (keras || miring || !gearSiap) {
            kd.crash = true;
            kd.fase = 'crash';
            kd.pitch = Math.max(-0.16, Math.min(0.2, kd.pitch));
            kd.roll = miring ? Math.sign(kd.roll) * 0.55 : kd.roll * 0.4;
            kd.pesan = !gearSiap ? 'CRASH! Mendarat tanpa gear turun. [R] reset'
              : keras ? 'CRASH! Pendaratan terlalu keras. [R] reset'
              : 'CRASH! Sayap menyentuh tanah. [R] reset';
          } else {
            kd.gamma = 0;
            kd._rotasiAktif = false;
            kd.fase = 'landing';
            kd.pesan = 'Touchdown! [SPACE] rem + reverse, [W/S] throttle';
          }
        }
      }

      // Gerak horizontal mengikuti heading & lintasan.
      const vH = kd.kecepatan * Math.cos(kd.gamma);
      pesawat.position.x += Math.sin(pesawat.rotation.y) * vH * langkah;
      pesawat.position.z += Math.cos(pesawat.rotation.y) * vH * langkah;
      // Batas peta lembut.
      pesawat.position.x = Math.max(-392, Math.min(392, pesawat.position.x));
      pesawat.position.z = Math.max(-392, Math.min(392, pesawat.position.z));

      pesawat.rotation.x = -kd.pitch;
      pesawat.rotation.z = kd.roll;
      if (kd.stall) {
        kd.pesan = 'STALL! Turunkan hidung [ArrowDown], tambah throttle [W]';
      } else if (kd.pesan && kd.pesan.startsWith('STALL')) {
        kd.pesan = ''; // peringatan hilang begitu stall pulih / di darat
      }
      animasi(kd, inputRoll);
      return hasil(kd, pesawat, dasar, diDarat);
    }

    function hasil(kd, pesawat, dasar, diDarat) {
      return {
        aktif: true,
        fase: kd.fase,
        kecepatan: kd.kecepatan,
        kecepatanVertikal: kd.kecepatan * Math.sin(kd.gamma),
        ketinggian: Math.max(0, pesawat.position.y - dasar),
        throttle: Math.round(kd.throttle * 100),
        spool: Math.round(kd.spool * 100),
        flaps: kd.flaps,
        gearTurun: kd.gearTurun,
        gearPos: kd.gearPos,
        stall: kd.stall,
        crash: kd.crash,
        diTanah: diDarat,
        pesan: kd.pesan || ''
      };
    }

    return { perbarui, reset };
  }

  global.buatKontrolPesawat = buatKontrolPesawat;
  if (typeof module !== 'undefined' && module.exports) module.exports = { buatKontrolPesawat };
})(typeof window !== 'undefined' ? window : globalThis);
