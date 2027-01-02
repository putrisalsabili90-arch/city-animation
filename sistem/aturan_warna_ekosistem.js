// Aturan grading bersama untuk seluruh frame game, termasuk aset environment.
// Diterapkan sesudah scene dirender agar karakter, kendaraan, vegetasi, jalan,
// bangunan, properti, dan langit memakai satu respons warna yang konsisten.
const ATURAN_WARNA_EKOSISTEM = Object.freeze({
  saturasiNatural: 1.22,
  kontrasNatural: 1.18,
  saturasiPerforma: 1.30,
  kontrasPerforma: 1.16
});
