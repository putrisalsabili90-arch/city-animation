// Kontrol dan dinamika penerbangan helikopter.
// W menyalakan rotor dan memulai lepas landas; di udara W/S mengatur maju/mundur.
(function (global) {
  function buatKontrolTerbangHelikopter() {
    function perbarui(heli, input = {}, dt = 1 / 60, pijakan = 0) {
      const kd = heli && heli.userData && heli.userData.kendaraan;
      if (!heli || !kd || !heli.position) return { aktif: false };
      const langkah = Math.max(0.001, Math.min(0.05, Number(dt) || 1 / 60));
      const dasar = Number.isFinite(pijakan) ? pijakan : 0;
      const minY = dasar + (Number.isFinite(kd.ketinggianMin) ? kd.ketinggianMin : 0.03);
      const maxY = dasar + (Number.isFinite(kd.ketinggianMaks) ? kd.ketinggianMaks : 48);
      const tinggi = Math.max(0, heli.position.y - minY);
      const diTanah = tinggi < 0.10;
      // Ketukan W memulai satu siklus lepas landas penuh walau tombol segera dilepas.
      if (input.lepasLandas) kd.permintaanLepasLandas = true;
      if ((kd.permintaanLepasLandas && tinggi >= 2.4) || (kd.permintaanLepasLandas && heli.position.y > maxY - 0.1)) {
        kd.permintaanLepasLandas = false;
      }
      const mintaNaik = !!kd.permintaanLepasLandas || !!input.lepasLandas || !!input.naik;
      const mintaTurun = !!input.turun || (!!input.mundur && !diTanah);
      const mesinAktif = mintaNaik || tinggi > 0.12;
      const targetRotor = mesinAktif ? 27 + Math.min(5, Math.abs(input.maju || 0) * 2.5) : 0;

      // Putaran naik/turun bertahap, bukan muncul seketika.
      kd.kecepatanRotor = (kd.kecepatanRotor || 0) + (targetRotor - (kd.kecepatanRotor || 0)) * Math.min(1, langkah * (mesinAktif ? 3.8 : 1.8));
      if (kd.rotorMain) kd.rotorMain.rotation.y += langkah * kd.kecepatanRotor;
      // Tail blades are modeled in the XY plane; spin around their Z shaft.
      if (kd.rotorTail) kd.rotorTail.rotation.z += langkah * kd.kecepatanRotor * 1.28;

      // W/Space mengangkat setelah rotor cukup cepat. Di udara helikopter melayang,
      // Shift/S menurunkan, dan W/S juga menggerakkan maju/mundur.
      const rotorSiap = kd.kecepatanRotor > 16;
      let targetVy = 0;
      if (mintaNaik && rotorSiap && (diTanah || ((kd.permintaanLepasLandas || input.lepasLandas) && tinggi < 2.4) || input.naik)) targetVy = 4.0;
      if (mintaTurun) targetVy = -3.6;
      kd.kecepatanY = (kd.kecepatanY || 0) + (targetVy - (kd.kecepatanY || 0)) * Math.min(1, langkah * (targetVy ? 2.7 : 3.8));

      const maju = Math.max(-1, Math.min(1, Number(input.maju) || 0));
      const samping = Math.max(-1, Math.min(1, Number(input.samping) || 0));
      const bisaMaju = !diTanah || rotorSiap;
      const targetMaju = bisaMaju ? (maju > 0 ? maju * 9.0 : maju * 5.0) : 0;
      kd.kecepatanMaju = (kd.kecepatanMaju || 0) + (targetMaju - (kd.kecepatanMaju || 0)) * Math.min(1, langkah * (Math.abs(targetMaju) > Math.abs(kd.kecepatanMaju || 0) ? 2.4 : 1.5));

      heli.rotation.y += samping * 1.0 * langkah;
      const jarak = (kd.kecepatanMaju || 0) * langkah;
      heli.position.x += Math.sin(heli.rotation.y) * jarak;
      heli.position.z += Math.cos(heli.rotation.y) * jarak;
      heli.position.y = Math.max(minY, Math.min(maxY, heli.position.y + kd.kecepatanY * langkah));
      if (heli.position.y <= minY + 1e-4 && kd.kecepatanY < 0) kd.kecepatanY = 0;
      if (heli.position.y >= maxY - 1e-4 && kd.kecepatanY > 0) kd.kecepatanY = 0;

      const pitchTarget = -Math.max(-1, Math.min(1, (kd.kecepatanMaju || 0) / 9)) * 0.105;
      const rollTarget = -samping * 0.08;
      heli.rotation.x += (pitchTarget - heli.rotation.x) * Math.min(1, langkah * 3.4);
      heli.rotation.z += (rollTarget - heli.rotation.z) * Math.min(1, langkah * 3.4);
      kd.mesinAktif = mesinAktif;

      return {
        aktif: true,
        mesinAktif,
        rotor: Math.round(Math.min(100, (kd.kecepatanRotor / 30) * 100)),
        ketinggian: Math.max(0, heli.position.y - dasar),
        kecepatan: kd.kecepatanMaju || 0,
        naik: mintaNaik,
        turun: mintaTurun,
        diTanah: heli.position.y <= minY + 0.11
      };
    }

    return { perbarui };
  }

  global.buatKontrolTerbangHelikopter = buatKontrolTerbangHelikopter;
})(window);
