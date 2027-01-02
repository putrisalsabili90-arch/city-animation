// Properti Mobil SAR double cabin oranye BASARNAS ('mobilSar') — pikap penyelamatan
// prosedural detail: kabin 2 baris, bak peralatan (peti/tandu/pelampung), lightbar
// strobo merah-biru bergantian (aturStrobo/perbaruiStrobo), sirene visual (corong +
// panel kontrol), winch depan berkabel+kait, ban offroad besar berpola, bullbar,
// snorkel, tulisan BASARNAS/TIM SAR via kanvas, 4 pintu berengsel, & kursi supir.
// Kontrak kendaraan mengikuti pola mobil_polisi.js (rodaSemua/rodaDepan pivot
// belok+spin, lampuDepan/lampuRem, kursiSupir, titikMasuk, dimensi).

tambahProperti('mobilSar', (g, opsi, { THREE, kotak, tabung, cincin, kanvas }) => {
  const oranye = opsi.warna || 0xf97316; // oranye BASARNAS
  const oranyeTua = 0xc2410c;
  const putih = 0xf8fafc;
  const hitam = 0x161b22;
  const abu = 0x2b3340;
  const abuMuda = 0x64748b;
  const perak = 0xd8dee4;
  const kuning = 0xfacc15;
  const merah = 0xdc2626;
  const kacaOpt = { opacity: 0.34, depthWrite: false, side: THREE.DoubleSide };

  const bodi = new THREE.Group();
  g.add(bodi);
  if (g.rotation) g.rotation.order = 'YXZ';

  // Pipa bantu (bullbar, roll bar, pegangan): sumbu X / Y / Z
  const pipaX = (induk, panjang, r, warna, x, y, z) => {
    const p = tabung(induk, r, r, panjang, 10, warna, x, y, z);
    p.rotation.z = Math.PI / 2;
    return p;
  };
  const pipaY = (induk, panjang, r, warna, x, y, z) => tabung(induk, r, r, panjang, 10, warna, x, y, z);
  const pipaZ = (induk, panjang, r, warna, x, y, z) => {
    const p = tabung(induk, r, r, panjang, 10, warna, x, y, z);
    p.rotation.x = Math.PI / 2;
    return p;
  };

  // Tulisan kanvas (BASARNAS / TIM SAR) dengan garis aksen di bawah teks
  const tulisan = (induk, w, h, teks, latar, warnaTeks, x, y, z, rotY = 0, fontPx = 40) => {
    const plat = kanvas(induk, w, h, latar, (ctx, cw, ch) => {
      ctx.fillStyle = warnaTeks;
      ctx.font = `bold ${fontPx}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(teks, cw / 2, ch * 0.44);
      ctx.fillRect(cw * 0.18, ch * 0.78, cw * 0.64, Math.max(3, ch * 0.07));
    }, x, y, z, [320, 96]);
    if (rotY) plat.rotation.y = rotY;
    return plat;
  };

  // ------------------------------------------------------------------
  // 1. Sasis tinggi offroad, skid plate, side step, bumper, knalpot
  // ------------------------------------------------------------------
  kotak(bodi, 1.98, 0.18, 5.30, hitam, 0, 0.50, 0); // sasis ladder frame
  kotak(bodi, 2.10, 0.12, 2.30, abu, 0, 0.58, 0.22); // lantai kabin
  const skid = kotak(bodi, 1.30, 0.06, 0.85, abuMuda, 0, 0.38, 2.28); // skid plate depan
  skid.rotation.x = 0.38;
  kotak(bodi, 2.24, 0.26, 0.30, hitam, 0, 0.56, 2.56); // bumper depan
  kotak(bodi, 2.24, 0.26, 0.28, hitam, 0, 0.56, -2.68); // bumper belakang
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.16, 0.07, 2.20, hitam, sx * 1.16, 0.50, 0.22); // side step / rock slider
    kotak(bodi, 0.05, 0.16, 2.20, abuMuda, sx * 1.16, 0.60, 0.22);
    kotak(bodi, 0.34, 0.42, 0.05, hitam, sx * 1.02, 0.34, -2.28); // mudflap belakang
    kotak(bodi, 0.34, 0.36, 0.05, hitam, sx * 1.02, 0.38, 1.06); // mudflap depan
  }
  pipaZ(bodi, 0.55, 0.055, abuMuda, 0.72, 0.34, -2.62); // knalpot
  pipaZ(bodi, 0.16, 0.07, hitam, 0.72, 0.34, -2.88); // ujung knalpot

  // ------------------------------------------------------------------
  // 2. Kap mesin, gril, lampu depan, tulisan TIM SAR di hidung
  // ------------------------------------------------------------------
  kotak(bodi, 2.16, 0.56, 1.28, oranye, 0, 0.94, 1.92); // kap mesin + fender
  kotak(bodi, 1.72, 0.07, 1.10, oranyeTua, 0, 1.24, 1.94); // panel atas kap
  kotak(bodi, 0.62, 0.10, 0.42, hitam, 0, 1.27, 1.60); // scoop udara kap (di belakang tulisan)
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.30, 0.34, 1.30, oranye, sx * 0.96, 1.06, 1.92); // bahu fender
    kotak(bodi, 0.04, 0.16, 1.24, putih, sx * 1.09, 0.82, 1.92); // strip reflektif fender
  }
  kotak(bodi, 1.30, 0.42, 0.08, hitam, 0, 0.92, 2.57); // gril
  for (let i = 0; i < 4; i++) kotak(bodi, 1.22, 0.045, 0.03, abuMuda, 0, 0.78 + i * 0.10, 2.62);
  const teksKap = tulisan(bodi, 1.34, 0.36, 'TIM SAR', '#f97316', '#ffffff', 0, 1.282, 2.16, 0, 58);
  teksKap.rotation.x = -Math.PI / 2; // rata di kap, tidak tertutup lampu sorot/bullbar

  const lampuDepan = [];
  for (const sx of [-0.84, 0.84]) {
    kotak(bodi, 0.42, 0.30, 0.07, hitam, sx, 0.98, 2.56); // rumah lampu
    lampuDepan.push(kotak(bodi, 0.34, 0.20, 0.06, 0xfef08a, sx, 1.00, 2.60, { emissive: 0x3b4859 }));
    kotak(bodi, 0.34, 0.07, 0.06, 0xf59e0b, sx, 0.84, 2.60); // sein
  }
  // Lampu rem vertikal di sudut bak + lampu mundur
  const lampuRem = [];
  for (const sx of [-1.00, 1.00]) {
    kotak(bodi, 0.18, 0.52, 0.07, hitam, sx, 1.02, -2.70);
    lampuRem.push(kotak(bodi, 0.13, 0.30, 0.06, 0xef4444, sx, 1.10, -2.74, { emissive: 0xb91c1d }));
    kotak(bodi, 0.13, 0.12, 0.06, putih, sx, 0.86, -2.74, { emissive: 0x334156 });
  }

  // ------------------------------------------------------------------
  // 3. Kabin double cabin 2 baris: atap, pilar, kaca, interior
  // ------------------------------------------------------------------
  kotak(bodi, 2.16, 0.12, 2.30, oranye, 0, 2.26, 0.22); // atap kabin
  kotak(bodi, 2.20, 0.06, 2.34, hitam, 0, 2.18, 0.22); // lis atap
  for (const sx of [-1.03, 1.03]) {
    const pilA = kotak(bodi, 0.11, 1.14, 0.11, oranye, sx, 1.72, 1.30); // pilar A miring
    pilA.rotation.x = -0.24;
    kotak(bodi, 0.11, 1.02, 0.13, hitam, sx, 1.70, 0.24); // pilar B
    kotak(bodi, 0.12, 1.02, 0.16, oranye, sx, 1.70, -0.86); // pilar C
    kotak(bodi, 0.10, 0.20, 2.24, oranye, sx, 0.66, 0.22); // sill bawah pintu
  }
  const kacaDepan = kotak(bodi, 1.92, 1.02, 0.04, 0xbae6fd, 0, 1.74, 1.33, kacaOpt);
  kacaDepan.rotation.x = -0.24;
  kotak(bodi, 1.90, 0.86, 0.04, 0xbae6fd, 0, 1.74, -0.90, kacaOpt); // kaca belakang kabin
  kotak(bodi, 2.12, 0.52, 0.08, oranye, 0, 0.92, -0.90); // dinding belakang kabin bawah
  // Pelindung kaca belakang (jaring pipa ke arah bak)
  for (const gx of [-0.72, -0.36, 0, 0.36, 0.72]) pipaY(bodi, 0.86, 0.022, hitam, gx, 1.74, -0.97);
  pipaX(bodi, 1.80, 0.025, hitam, 0, 2.16, -0.97);
  // Wiper kaca depan
  for (const sx of [-0.48, 0.48]) {
    const wiper = kotak(bodi, 0.035, 0.62, 0.02, hitam, sx, 1.52, 1.47);
    wiper.rotation.x = -0.24;
    wiper.rotation.z = sx > 0 ? 0.5 : -0.5;
  }

  // Dasbor + panel kontrol sirene/strobo + radio HT
  kotak(bodi, 2.02, 0.34, 0.42, 0x1e293b, 0, 1.14, 1.16);
  kotak(bodi, 0.52, 0.26, 0.05, hitam, 0, 1.20, 0.96); // layar/konsol tengah
  kotak(bodi, 0.40, 0.16, 0.03, 0x0ea5e9, 0, 1.22, 0.93, { emissive: 0x075985 });
  kotak(bodi, 0.44, 0.14, 0.06, hitam, -0.52, 1.10, 0.96); // panel sirene visual
  kotak(bodi, 0.09, 0.07, 0.03, 0xef4444, -0.64, 1.10, 0.92, { emissive: 0x7f1d1d }); // tombol strobo merah
  kotak(bodi, 0.09, 0.07, 0.03, 0x3b82f6, -0.50, 1.10, 0.92, { emissive: 0x1e3a8a }); // tombol strobo biru
  kotak(bodi, 0.09, 0.07, 0.03, kuning, -0.36, 1.10, 0.92, { emissive: 0x713f12 }); // tombol sirene
  for (const vx of [-0.85, -0.30, 0.30, 0.85]) kotak(bodi, 0.20, 0.06, 0.03, abuMuda, vx, 1.26, 0.95); // ventilasi AC
  kotak(bodi, 0.10, 0.24, 0.06, hitam, 0.34, 1.02, 0.94); // radio HT
  pipaY(bodi, 0.30, 0.012, hitam, 0.37, 1.28, 0.94); // antena HT
  kotak(bodi, 0.44, 0.10, 0.05, hitam, 0, 2.08, 1.18); // spion tengah

  // Kursi baris 1 (supir kanan + penumpang) & bangku baris 2, sabuk pengaman
  const buatKursi = (x, z) => {
    kotak(bodi, 0.54, 0.14, 0.52, abu, x, 0.78, z); // dudukan
    kotak(bodi, 0.54, 0.72, 0.12, abu, x, 1.16, z - 0.26); // sandaran
    kotak(bodi, 0.40, 0.56, 0.05, oranyeTua, x, 1.16, z - 0.19); // aksen sandaran
    kotak(bodi, 0.30, 0.18, 0.10, abu, x, 1.62, z - 0.27); // headrest
    const sabuk = kotak(bodi, 0.07, 0.78, 0.02, hitam, x, 1.18, z - 0.16);
    sabuk.rotation.z = x > 0 ? 0.55 : -0.55;
  };
  buatKursi(0.52, 0.72); // kursi supir (kanan)
  buatKursi(-0.52, 0.72); // kursi penumpang depan
  kotak(bodi, 1.78, 0.14, 0.52, abu, 0, 0.78, -0.34); // bangku baris 2
  kotak(bodi, 1.78, 0.72, 0.12, abu, 0, 1.16, -0.60);
  for (const hx of [-0.58, 0, 0.58]) kotak(bodi, 0.30, 0.18, 0.10, abu, hx, 1.62, -0.61);
  kotak(bodi, 0.34, 0.30, 0.80, 0x1e293b, 0, 0.82, 0.62); // konsol tengah
  const tuas = pipaY(bodi, 0.30, 0.025, hitam, 0, 1.08, 0.78); // tuas persneling
  tuas.rotation.x = 0.25;
  kotak(bodi, 0.09, 0.09, 0.09, abuMuda, 0, 1.23, 0.74);

  // Setir supir + kolom setir + palang
  const stir = new THREE.Group();
  stir.position.set(0.52, 1.26, 0.98);
  stir.rotation.x = 0.46;
  bodi.add(stir);
  cincin(stir, 0.20, 0.024, 8, 20, hitam, 0, 0, 0);
  kotak(stir, 0.38, 0.05, 0.04, abu, 0, 0, 0);
  kotak(stir, 0.05, 0.20, 0.04, abu, 0, -0.10, 0);
  tabung(stir, 0.06, 0.06, 0.07, 10, abuMuda, 0, 0, 0).rotation.x = Math.PI / 2;
  const kolom = pipaZ(bodi, 0.34, 0.035, hitam, 0.52, 1.18, 1.12);
  kolom.rotation.x = Math.PI / 2 - 0.46;

  // ------------------------------------------------------------------
  // 4. Empat pintu berengsel (depan BASARNAS, belakang TIM SAR)
  // ------------------------------------------------------------------
  const buatPintu = (sx, zEng, panjangP, teksPintu, depan) => {
    const eng = new THREE.Group();
    eng.position.set(sx * 1.10, 0.90, zEng);
    bodi.add(eng);
    kotak(eng, 0.08, 0.60, panjangP, oranye, 0, 0, -panjangP * 0.5); // panel pintu
    kotak(eng, 0.09, 0.15, panjangP, putih, 0, -0.16, -panjangP * 0.5); // strip reflektif
    kotak(eng, 0.09, 0.10, panjangP, hitam, 0, -0.27, -panjangP * 0.5); // lis bawah
    tulisan(eng, panjangP * 0.86, 0.24, teksPintu, '#f97316', '#ffffff',
      sx * 0.046, 0.10, -panjangP * 0.5, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 46);
    kotak(eng, 0.04, 0.92, panjangP - 0.14, 0xbae6fd, 0, 0.78, -panjangP * 0.5, kacaOpt); // kaca pintu
    kotak(eng, 0.07, 0.10, panjangP, oranye, 0, 1.28, -panjangP * 0.5); // rangka atas
    kotak(eng, 0.07, 0.94, 0.08, hitam, 0, 0.78, -panjangP + 0.05); // rangka belakang
    kotak(eng, 0.05, 0.05, 0.22, hitam, sx * 0.06, 0.20, -panjangP + 0.20); // gagang pintu
    // Pelindung bawah pintu SAR: pelat injak bergerigi untuk sepatu rescue
    // berlumpur, tersegmentasi mengikuti pintu dan ikut engsel.
    const pelindungBawahPintuSar = new THREE.Group();
    pelindungBawahPintuSar.position.set(sx * 0.055, -0.045, -panjangP * 0.5);
    eng.add(pelindungBawahPintuSar);
    kotak(pelindungBawahPintuSar, 0.025, 0.055, panjangP - 0.12, hitam, 0, 0, 0);
    for (let i = 0; i < 7; i++) {
      const gerigi = kotak(pelindungBawahPintuSar, 0.018, 0.018, 0.055, abuMuda,
        sx * 0.018, 0.018, -panjangP * 0.38 + i * (panjangP * 0.76 / 6));
      gerigi.rotation.x = 0.55;
    }
    if (depan) { // spion samping ikut pintu depan: pelat dudukan + lengan ganda
      kotak(eng, 0.06, 0.36, 0.16, hitam, sx * 0.05, 0.94, -0.08); // pelat dudukan di rangka pintu
      kotak(eng, 0.32, 0.045, 0.045, hitam, sx * 0.19, 1.06, -0.08); // lengan atas
      const lenganBawah = kotak(eng, 0.34, 0.04, 0.04, hitam, sx * 0.18, 0.88, -0.08);
      lenganBawah.rotation.z = sx * 0.42; // lengan bawah diagonal menyatu ke rumah spion
      kotak(eng, 0.07, 0.32, 0.19, hitam, sx * 0.36, 1.00, -0.08); // rumah spion
      kotak(eng, 0.055, 0.27, 0.02, perak, sx * 0.36, 1.00, -0.182); // kaca spion menghadap belakang
    }
    return { engsel: eng, target: 0, progres: 0, sudutMaks: 1.05, arah: sx > 0 ? 1 : -1, sisi: sx };
  };
  const pintuKanan = buatPintu(1, 1.28, 1.00, 'BASARNAS', true);
  const pintuKiri = buatPintu(-1, 1.28, 1.00, 'BASARNAS', true);
  const pintuBelakangKanan = buatPintu(1, 0.22, 0.96, 'TIM SAR', false);
  const pintuBelakangKiri = buatPintu(-1, 0.22, 0.96, 'TIM SAR', false);

  const putarPintu = (pintu, prog) => {
    const p = Math.max(0, Math.min(1, prog));
    pintu.progres = p;
    if (pintu.engsel && pintu.engsel.rotation) pintu.engsel.rotation.y = -pintu.sisi * p * pintu.sudutMaks;
  };
  function aturPintuSupir(prog = 0) { putarPintu(pintuKanan, prog); }
  function aturPintuBelakang(prog = 0) { putarPintu(pintuBelakangKanan, prog); putarPintu(pintuBelakangKiri, prog); }
  function aturPintu(prog = 0) {
    putarPintu(pintuKanan, prog); putarPintu(pintuKiri, prog); aturPintuBelakang(prog);
  }

  // ------------------------------------------------------------------
  // 5. Bak peralatan: dinding, roll bar, peti, tandu, pelampung, dll
  // ------------------------------------------------------------------
  kotak(bodi, 2.12, 0.12, 1.76, abu, 0, 0.72, -1.82); // lantai bak
  for (const sx of [-1, 1]) {
    kotak(bodi, 0.10, 0.66, 1.76, oranye, sx * 1.04, 1.05, -1.82); // dinding bak samping
    kotak(bodi, 0.12, 0.08, 1.80, hitam, sx * 1.04, 1.40, -1.82); // lis atas bak
    kotak(bodi, 0.03, 0.14, 1.70, putih, sx * 1.10, 0.86, -1.82); // strip reflektif bak
    tulisan(bodi, 1.30, 0.30, 'TIM SAR', '#f97316', '#ffffff',
      sx * 1.10, 1.14, -1.82, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 54);
  }
  kotak(bodi, 2.12, 0.66, 0.10, oranye, 0, 1.05, -0.97); // dinding bak depan
  kotak(bodi, 2.12, 0.66, 0.09, oranye, 0, 1.05, -2.67); // pintu bak belakang (tailgate)
  kotak(bodi, 2.14, 0.08, 0.11, hitam, 0, 1.40, -2.67);
  tulisan(bodi, 1.55, 0.34, 'BASARNAS', '#f97316', '#ffffff', 0, 1.14, -2.72, Math.PI, 58);
  for (let i = 0; i < 6; i++) { // strip chevron merah-putih di tailgate
    const chev = kotak(bodi, 0.30, 0.09, 0.02, i % 2 ? putih : merah, -0.83 + i * 0.33, 0.82, -2.72);
    chev.rotation.z = 0.6;
  }
  kotak(bodi, 0.30, 0.06, 0.05, hitam, 0, 1.34, -2.72); // gagang tailgate
  // Rel luncur tandu di lantai bak menuju tailgate: korban dimuat dari
  // belakang tanpa mengangkat tandu melewati dinding bak.
  const relLuncurTanduSar = new THREE.Group();
  bodi.add(relLuncurTanduSar);
  for (const rx of [-0.62, -0.14]) {
    kotak(relLuncurTanduSar, 0.07, 0.035, 1.58, perak, rx, 0.80, -1.84);
    for (let i = 0; i < 6; i++) pipaX(relLuncurTanduSar, 0.055, 0.026, hitam, rx, 0.835, -2.48 + i * 0.27);
  }
  // Tangga lipat + pijakan penyelamat di tailgate, di bawah tulisan BASARNAS.
  const tanggaTailgateSar = new THREE.Group();
  bodi.add(tanggaTailgateSar);
  for (const tx of [0.58, 0.92]) pipaY(tanggaTailgateSar, 0.52, 0.028, perak, tx, 0.78, -2.76);
  for (const ty of [0.58, 0.78, 0.98]) pipaX(tanggaTailgateSar, 0.36, 0.024, hitam, 0.75, ty, -2.76);
  tulisan(bodi, 0.62, 0.16, '115', '#161b22', '#facc15', -0.68, 0.96, -2.725, Math.PI, 72);
  // Asimetri fender dari tugas: kiri jalur snorkel air, kanan papan alat
  // ekstrikasi (kapak + linggis) yang bisa diambil tanpa membuka bak.
  const papanAlatEkstrikasiSar = new THREE.Group();
  papanAlatEkstrikasiSar.position.set(1.115, 1.02, 2.20);
  bodi.add(papanAlatEkstrikasiSar);
  kotak(papanAlatEkstrikasiSar, 0.035, 0.34, 0.62, hitam, 0, 0, 0);
  const gagangKapak = pipaZ(papanAlatEkstrikasiSar, 0.48, 0.022, 0x92400e, 0.045, -0.07, 0);
  kotak(papanAlatEkstrikasiSar, 0.045, 0.16, 0.14, abuMuda, 0.05, 0.02, 0.22); // mata kapak
  const linggisSar = pipaZ(papanAlatEkstrikasiSar, 0.52, 0.018, merah, 0.045, 0.11, 0);
  linggisSar.rotation.x = Math.PI / 2;
  for (const kz of [-0.18, 0.18]) kotak(papanAlatEkstrikasiSar, 0.055, 0.07, 0.055, kuning, 0.04, 0, kz); // klem alat
  // Cincin pengikat muatan di lis bak (lashing point) menggantikan rivet
  // generik: tali tandu/peti diikat ke titik ini.
  const cincinPengikatBakSar = [];
  for (const sx of [-1, 1]) {
    for (const rz of [-2.42, -1.82, -1.22]) {
      const cincinIkat = cincin(bodi, 0.055, 0.014, 6, 14, perak, sx * 1.12, 1.34, rz);
      cincinIkat.rotation.y = Math.PI / 2;
      cincinPengikatBakSar.push(cincinIkat);
      kotak(bodi, 0.035, 0.07, 0.07, hitam, sx * 1.10, 1.42, rz);
    }
  }

  // Roll bar bak dua lengkung + rel memanjang + lampu kerja belakang
  for (const rz of [-1.12, -2.48]) {
    for (const sx of [-0.96, 0.96]) pipaY(bodi, 0.78, 0.045, hitam, sx, 1.76, rz);
    pipaX(bodi, 1.96, 0.045, hitam, 0, 2.14, rz);
  }
  for (const sx of [-0.96, 0.96]) pipaZ(bodi, 1.36, 0.04, hitam, sx, 2.14, -1.80);
  for (const sx of [-0.55, 0.55]) {
    kotak(bodi, 0.24, 0.16, 0.08, hitam, sx, 2.02, -2.52); // lampu kerja bak
    kotak(bodi, 0.18, 0.11, 0.03, 0xfef08a, sx, 2.02, -2.57, { emissive: 0x3b485a });
  }

  // Peti peralatan kanan bak (besar + kecil) dengan tutup, kait, label
  const buatPeti = (x, z, w, h, d, warnaPeti) => {
    kotak(bodi, w, h, d, warnaPeti, x, 0.78 + h / 2, z);
    kotak(bodi, w + 0.05, 0.08, d + 0.05, hitam, x, 0.82 + h, z); // tutup peti
    for (const lx of [-w * 0.32, w * 0.32]) kotak(bodi, 0.07, 0.14, 0.04, perak, x + lx, 0.78 + h - 0.04, z + d / 2 + 0.02); // kait
    kotak(bodi, 0.30, 0.05, 0.05, hitam, x, 0.90 + h, z); // gagang tutup
    tulisan(bodi, w * 0.72, 0.20, 'SAR', '#161b22', '#facc15', x, 0.78 + h / 2, z + d / 2 + 0.012, 0, 64);
  };
  // Peti memanjang di tengah bak sebagai pembatas tandu (kiri) dan anjing
  // pelacak (kanan): slot anjing x=0,72 bebas, tidak menembus peti.
  buatPeti(0.19, -1.82, 0.48, 0.42, 1.35, abuMuda);
  // Gulungan tali penyelamat di atas peti besar
  const tali = cincin(bodi, 0.17, 0.05, 8, 18, kuning, 0.19, 1.30, -1.55);
  tali.rotation.x = Math.PI / 2;

  // Tandu (spine board) oranye memanjang di kiri bak: papan, tepi, strap, pegangan
  kotak(bodi, 0.58, 0.06, 1.52, oranyeTua, -0.38, 0.92, -1.84);
  kotak(bodi, 0.48, 0.04, 1.40, kuning, -0.38, 0.97, -1.84);
  for (const sx of [-0.65, -0.11]) pipaZ(bodi, 1.52, 0.03, perak, sx, 0.92, -1.84); // rel pegangan tandu
  for (const sz of [-2.30, -1.84, -1.38]) kotak(bodi, 0.60, 0.03, 0.10, hitam, -0.38, 1.00, sz); // strap pengikat
  kotak(bodi, 0.30, 0.10, 0.34, merah, -0.38, 1.02, -1.20); // bantal kepala tandu

  // Tabung oksigen hijau di dinding kiri bak + jeriken + sekop
  pipaZ(bodi, 0.95, 0.095, 0x15803d, -0.86, 0.92, -1.84);
  pipaY(bodi, 0.12, 0.035, perak, -0.86, 1.02, -1.40); // katup tabung
  kotak(bodi, 0.30, 0.42, 0.16, merah, 0.82, 1.00, -2.48); // jeriken BBM
  kotak(bodi, 0.20, 0.06, 0.08, hitam, 0.82, 1.24, -2.48);
  const gagangSekop = pipaZ(bodi, 1.05, 0.025, 0x92400e, 0.94, 1.18, -1.70);
  gagangSekop.rotation.x = Math.PI / 2;
  kotak(bodi, 0.05, 0.26, 0.22, abuMuda, 0.94, 1.18, -2.28); // mata sekop

  // Pelampung cincin merah-putih tergantung di roll bar belakang
  const pelampung = new THREE.Group();
  pelampung.position.set(0, 1.74, -2.65); // di belakang roll bar, tidak menembus pipa
  bodi.add(pelampung);
  cincin(pelampung, 0.30, 0.085, 10, 22, putih, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const seg = kotak(pelampung, 0.20, 0.20, 0.19, merah, Math.cos(a) * 0.30, Math.sin(a) * 0.30, 0);
    seg.rotation.z = a;
  }

  for (const sx of [-0.18, 0.18]) { // strap gantungan pelampung ke palang roll bar
    pipaY(bodi, 0.36, 0.022, hitam, sx, 1.98, -2.60);
    pipaZ(bodi, 0.26, 0.022, hitam, sx, 2.15, -2.54);
  }

  // ------------------------------------------------------------------
  // 6. Bullbar, winch berkabel+kait, corong sirene, lampu sorot
  // ------------------------------------------------------------------
  for (const sx of [-0.80, 0.80]) {
    pipaY(bodi, 0.86, 0.05, hitam, sx, 0.82, 2.80); // tiang bullbar
    pipaZ(bodi, 0.34, 0.045, hitam, sx, 1.22, 2.66); // lengan bullbar ke fender
    pipaZ(bodi, 0.34, 0.045, hitam, sx, 0.46, 2.66);
  }
  pipaX(bodi, 1.66, 0.05, hitam, 0, 1.24, 2.80); // palang atas bullbar
  pipaX(bodi, 1.66, 0.05, hitam, 0, 0.44, 2.80); // palang bawah bullbar
  for (const sx of [-0.34, 0.34]) pipaY(bodi, 0.80, 0.04, hitam, sx, 0.84, 2.80); // tiang tengah
  const lampuSorot = [];
  for (const sx of [-0.58, 0.58]) {
    kotak(bodi, 0.26, 0.22, 0.12, hitam, sx, 1.38, 2.78); // lampu sorot bullbar
    lampuSorot.push(kotak(bodi, 0.20, 0.16, 0.04, 0xfff7cc, sx, 1.38, 2.85, { emissive: 0x44403c }));
  }
  for (const sx of [-0.55, 0.55]) kotak(bodi, 0.08, 0.16, 0.05, merah, sx, 0.40, 2.74); // tow hook merah
  const platSar = tulisan(bodi, 0.58, 0.17, 'B 115 SAR', '#161b22', '#ffffff', 0, 0.56, 2.725, 0, 52);

  // Winch elektrik di tengah bumper: drum, gulungan kabel, motor, fairlead
  kotak(bodi, 0.86, 0.10, 0.30, abu, 0, 0.50, 2.68); // dudukan winch
  pipaX(bodi, 0.52, 0.11, abuMuda, 0, 0.66, 2.70); // drum winch
  for (let i = 0; i < 5; i++) { // lilitan kabel baja di drum
    const lilit = cincin(bodi, 0.115, 0.018, 6, 16, 0x334155, -0.18 + i * 0.09, 0.66, 2.70);
    lilit.rotation.y = Math.PI / 2;
  }
  for (const sx of [-0.30, 0.30]) pipaX(bodi, 0.05, 0.16, hitam, sx, 0.66, 2.70); // piringan drum
  kotak(bodi, 0.20, 0.24, 0.24, hitam, 0.46, 0.66, 2.70); // motor winch
  kotak(bodi, 0.52, 0.08, 0.05, perak, 0, 0.66, 2.84); // fairlead
  // Kabel winch menjulur ke depan-bawah berakhir kait + strap merah
  const kabel = tabung(bodi, 0.018, 0.018, 0.30, 6, 0x1f2937, 0, 0.58, 2.87);
  kabel.rotation.x = 0.18; // kabel pendek dari fairlead ke kait tersimpan
  const kait = cincin(bodi, 0.075, 0.026, 6, 14, perak, 0, 0.45, 2.90, Math.PI * 1.45);
  kait.rotation.z = 2.4; // kait tersangkut di palang bawah bullbar, tidak menggantung bebas
  kotak(bodi, 0.07, 0.18, 0.03, merah, 0, 0.58, 2.92); // strap kait

  // Corong sirene visual di gril (speaker TOA) + cincin pelindung
  kotak(bodi, 0.24, 0.24, 0.18, hitam, 0, 1.06, 2.60); // boks speaker sirene
  const corong = tabung(bodi, 0.17, 0.06, 0.26, 14, abuMuda, 0, 1.06, 2.76);
  corong.rotation.x = Math.PI / 2;
  cincin(bodi, 0.17, 0.02, 6, 18, hitam, 0, 1.06, 2.89);
  cincin(bodi, 0.10, 0.015, 6, 14, hitam, 0, 1.06, 2.90);

  // ------------------------------------------------------------------
  // 7. Snorkel kiri, roof rack + ban serep, antena, lightbar strobo
  // ------------------------------------------------------------------
  pipaY(bodi, 1.34, 0.075, hitam, -1.17, 1.68, 1.44); // pipa snorkel naik di pilar A kiri
  pipaZ(bodi, 0.42, 0.07, hitam, -1.17, 1.06, 1.62); // siku snorkel ke fender
  kotak(bodi, 0.17, 0.20, 0.24, hitam, -1.17, 2.32, 1.46); // leher kepala snorkel menyatu pipa
  kotak(bodi, 0.20, 0.18, 0.34, hitam, -1.17, 2.44, 1.52); // kepala snorkel
  for (const by of [1.42, 1.98]) kotak(bodi, 0.24, 0.07, 0.12, hitam, -1.09, by, 1.40); // braket snorkel ke pilar A
  kotak(bodi, 0.22, 0.10, 0.30, hitam, -1.10, 1.04, 1.62); // dudukan siku snorkel di fender
  kotak(bodi, 0.16, 0.12, 0.03, abu, -1.17, 2.44, 1.70); // mulut isap snorkel
  for (const cy of [1.30, 1.95]) {
    const klem = cincin(bodi, 0.082, 0.018, 6, 14, perak, -1.17, cy, 1.44);
    klem.rotation.x = Math.PI / 2;
  }

  for (const sx of [-0.86, 0.86]) pipaZ(bodi, 1.55, 0.035, hitam, sx, 2.40, -0.28); // rel roof rack
  for (const rz of [-0.98, -0.28, 0.42]) pipaX(bodi, 1.76, 0.03, hitam, 0, 2.40, rz);
  const serep = cincin(bodi, 0.34, 0.13, 10, 22, 0x171a20, 0, 2.48, -0.28); // ban serep di roof rack
  serep.rotation.x = Math.PI / 2;
  const velgSerep = cincin(bodi, 0.21, 0.05, 8, 20, abu, 0, 2.50, -0.28); // bibir velg serep
  velgSerep.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) { // palang velg serep
    const palang = kotak(bodi, 0.40, 0.045, 0.09, abu, 0, 2.50, -0.28);
    palang.rotation.y = (i / 5) * Math.PI;
  }
  pipaY(bodi, 0.12, 0.075, hitam, 0, 2.50, -0.28); // hub serep
  for (let i = 0; i < 6; i++) { // baut serep
    const a = (i / 6) * Math.PI * 2;
    pipaY(bodi, 0.14, 0.022, perak, Math.cos(a) * 0.13, 2.50, -0.28 + Math.sin(a) * 0.13);
  }
  for (let i = 0; i < 16; i++) { // lug tapak ban serep
    const a = (i / 16) * Math.PI * 2;
    const lug = kotak(bodi, 0.16, 0.20, 0.14, 0x1f242c, Math.cos(a) * 0.45, 2.48, -0.28 + Math.sin(a) * 0.45);
    lug.rotation.y = -a;
  }
  pipaY(bodi, 0.62, 0.014, hitam, 0.92, 2.60, -0.78); // antena radio atap
  kotak(bodi, 0.10, 0.07, 0.16, hitam, -0.70, 2.36, 0.55); // antena GPS

  // Lightbar strobo merah-biru di atap depan + modul strobo gril & belakang
  kotak(bodi, 1.50, 0.07, 0.34, hitam, 0, 2.36, 0.92); // dudukan lightbar
  const stroboMerah = [];
  const stroboBiru = [];
  stroboMerah.push(kotak(bodi, 0.58, 0.15, 0.28, 0xef4444, -0.42, 2.47, 0.92, { emissive: 0x4a0d12 }));
  stroboBiru.push(kotak(bodi, 0.58, 0.15, 0.28, 0x3b82f6, 0.42, 2.47, 0.92, { emissive: 0x16275c }));
  kotak(bodi, 0.24, 0.15, 0.28, putih, 0, 2.47, 0.92, { emissive: 0x334157 }); // modul tengah putih
  for (let i = 0; i < 3; i++) { // sekat reflektor lightbar
    kotak(bodi, 0.03, 0.16, 0.30, hitam, -0.42 + (i - 1) * 0.20, 2.47, 0.92);
    kotak(bodi, 0.03, 0.16, 0.30, hitam, 0.42 + (i - 1) * 0.20, 2.47, 0.92);
  }
  // Modul strobo kecil di gril depan & bumper belakang (ikut bergantian)
  stroboMerah.push(kotak(bodi, 0.16, 0.09, 0.05, 0xef4444, -0.48, 0.72, 2.63, { emissive: 0x4a0d12 }));
  stroboBiru.push(kotak(bodi, 0.16, 0.09, 0.05, 0x3b82f6, 0.48, 0.72, 2.63, { emissive: 0x16275c }));
  stroboMerah.push(kotak(bodi, 0.16, 0.09, 0.05, 0xef4444, 0.62, 0.62, -2.83, { emissive: 0x4a0d12 }));
  stroboBiru.push(kotak(bodi, 0.16, 0.09, 0.05, 0x3b82f6, -0.62, 0.62, -2.83, { emissive: 0x16275c }));
  // Selubung cahaya (glow) strobo, tampil bergantian saat aktif
  const glowMerah = kotak(bodi, 0.74, 0.30, 0.44, 0xff1e38, -0.42, 2.47, 0.92,
    { opacity: 0.18, depthWrite: false, emissive: 0x7f1d20 });
  const glowBiru = kotak(bodi, 0.74, 0.30, 0.44, 0x38bdf8, 0.42, 2.47, 0.92,
    { opacity: 0.19, depthWrite: false, emissive: 0x1e3a8b });
  glowMerah.visible = false;
  glowBiru.visible = false;

  let stroboAktif = false;
  function aturStrobo(aktif) {
    stroboAktif = !!aktif;
    if (!stroboAktif) perbaruiStrobo(0);
  }
  // Pola strobo ganda bergantian: merah berkedip 2x, lalu biru berkedip 2x (siklus 1 dtk)
  function perbaruiStrobo(waktu = 0) {
    const siklus = stroboAktif ? ((waktu || 0) % 1 + 1) % 1 : -1;
    const nyalaMerah = stroboAktif && (siklus < 0.12 || (siklus >= 0.18 && siklus < 0.30));
    const nyalaBiru = stroboAktif && ((siklus >= 0.50 && siklus < 0.62) || (siklus >= 0.68 && siklus < 0.80));
    for (const m of stroboMerah) {
      if (m && m.material && m.material.emissive && typeof m.material.emissive.setHex === 'function') {
        m.material.emissive.setHex(nyalaMerah ? 0xff1e38 : 0x4a0d12);
      }
    }
    for (const m of stroboBiru) {
      if (m && m.material && m.material.emissive && typeof m.material.emissive.setHex === 'function') {
        m.material.emissive.setHex(nyalaBiru ? 0x38bdf8 : 0x16275c);
      }
    }
    glowMerah.visible = nyalaMerah;
    glowBiru.visible = nyalaBiru;
  }

  // Identitas udara + pencarian malam: nomor atap dibaca helikopter SAR,
  // tiang lampu pencari teleskopik di belakang kabin menghadap bak/TKP.
  const nomorAtapSar = tulisan(bodi, 1.05, 0.42, 'SAR 01', '#f97316', '#ffffff', 0, 2.325, 0.42, 0, 64);
  nomorAtapSar.rotation.x = -Math.PI / 2;
  const tiangLampuPencariSar = new THREE.Group();
  tiangLampuPencariSar.position.set(-0.88, 1.42, -1.08);
  bodi.add(tiangLampuPencariSar);
  pipaY(tiangLampuPencariSar, 0.92, 0.032, hitam, 0, 0.46, 0);
  pipaY(tiangLampuPencariSar, 0.55, 0.022, perak, 0, 1.05, 0);
  kotak(tiangLampuPencariSar, 0.30, 0.20, 0.12, hitam, 0, 1.38, -0.05);
  kotak(tiangLampuPencariSar, 0.24, 0.15, 0.035, 0xfff7cc, 0, 1.38, -0.125, { emissive: 0x44403c });
  pipaZ(tiangLampuPencariSar, 0.34, 0.018, hitam, 0, 1.18, 0.10); // pegangan arah lampu
  // Alas + mangkuk anjing pelacak di sisi kanan bak (slot anjing tim SAR),
  // berdampingan dengan peti peralatan, bukan kandang tertutup.
  const alasAnjingPelacakSar = new THREE.Group();
  alasAnjingPelacakSar.position.set(0.72, 0.805, -1.55);
  bodi.add(alasAnjingPelacakSar);
  kotak(alasAnjingPelacakSar, 0.58, 0.04, 1.05, 0x14532d, 0, 0, 0);
  kotak(alasAnjingPelacakSar, 0.50, 0.02, 0.97, kuning, 0, 0.03, 0);
  const mangkukAnjingSar = tabung(alasAnjingPelacakSar, 0.10, 0.07, 0.07, 14, perak, 0.16, 0.07, -0.62);
  tulisan(bodi, 0.52, 0.15, 'K9 SAR', '#14532d', '#ffffff', 1.115, 0.82, -1.55, Math.PI / 2, 54);
  // Tas lempar tali air (throw bag) merah di dinding kiri bak untuk rescue air.
  const tasLemparTaliSar = new THREE.Group();
  tasLemparTaliSar.position.set(-1.12, 1.18, -1.18);
  bodi.add(tasLemparTaliSar);
  kotak(tasLemparTaliSar, 0.10, 0.34, 0.24, merah, 0, 0, 0);
  kotak(tasLemparTaliSar, 0.11, 0.07, 0.26, kuning, 0, 0.12, 0);
  const taliLempar = cincin(tasLemparTaliSar, 0.09, 0.022, 6, 16, kuning, -0.065, -0.02, 0);
  taliLempar.rotation.y = Math.PI / 2;

  // ------------------------------------------------------------------
  // 8. Ban offroad besar berpola + fender flare (pivot belok + spin)
  // ------------------------------------------------------------------
  const rodaSemua = [];
  const rodaDepan = [];
  const rBan = 0.48;
  for (const [rz, depan] of [[1.72, true], [-1.62, false]]) {
    for (const rx of [-1.08, 1.08]) {
      const sisi = rx > 0 ? 1 : -1;
      // Rumah roda gelap + fender flare lengkung di bodi
      pipaX(bodi, 0.10, 0.60, hitam, sisi * 0.94, rBan, rz);
      const flare = cincin(bodi, 0.60, 0.10, 8, 20, hitam, sisi * 1.12, rBan, rz, Math.PI);
      flare.rotation.y = Math.PI / 2;
      flare.scale.z = 0.55;

      const pivotBelok = new THREE.Group();
      pivotBelok.position.set(rx, rBan, rz);
      g.add(pivotBelok);
      const pivotPutar = new THREE.Group();
      pivotBelok.add(pivotPutar);

      pipaX(pivotPutar, 0.34, 0.47, 0x171a20, 0, 0, 0); // ban utama lebar
      // Pola tapak offroad: lug chevron dua sisi mengelilingi ban
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        for (const lx of [-0.095, 0.095]) {
          const lug = kotak(pivotPutar, 0.17, 0.09, 0.17, 0x1f242c,
            lx, Math.cos(a) * 0.445, Math.sin(a) * 0.445);
          lug.rotation.x = a;
          lug.rotation.y = lx > 0 ? 0.38 : -0.38; // miring chevron
        }
      }
      pipaX(pivotPutar, 0.30, 0.27, abu, 0, 0, 0); // velg baja
      const beadlock = cincin(pivotPutar, 0.27, 0.032, 8, 20, hitam, sisi * 0.16, 0, 0);
      beadlock.rotation.y = Math.PI / 2;
      const ringDinding = cincin(pivotPutar, 0.38, 0.028, 8, 22, 0x2b3340, sisi * 0.175, 0, 0);
      ringDinding.rotation.y = Math.PI / 2;
      pipaX(pivotPutar, 0.36, 0.10, hitam, 0, 0, 0); // hub tengah
      for (let b = 0; b < 6; b++) { // baut roda
        const a = (b / 6) * Math.PI * 2;
        pipaX(pivotPutar, 0.38, 0.028, perak, 0, Math.cos(a) * 0.16, Math.sin(a) * 0.16);
      }
      for (let p = 0; p < 6; p++) { // lubang/palang velg
        const palang = kotak(pivotPutar, 0.315, 0.46, 0.07, 0x1e293b, 0, 0, 0);
        palang.rotation.x = (p / 6) * Math.PI;
      }

      const dataRoda = { belok: pivotBelok, spin: pivotPutar, depan, sisi };
      rodaSemua.push(dataRoda);
      if (depan) rodaDepan.push(dataRoda);
    }
  }

  // ------------------------------------------------------------------
  // 9. Kontrak userData (pola mobil_polisi.js)
  // ------------------------------------------------------------------
  g.userData.mobilSar = {
    bodi,
    aturStrobo,
    perbaruiStrobo,
    isStroboAktif: () => stroboAktif,
    // Alias sirene agar kompatibel dengan pemanggil pola mobil polisi/ambulan
    aturSirine: aturStrobo,
    perbaruiSirine: perbaruiStrobo,
    isSirineAktif: () => stroboAktif,
    aturPintu,
    aturPintuSupir,
    aturPintuBelakang,
    pintuKanan,
    pintuKiri,
    pintuBelakangKanan,
    pintuBelakangKiri,
    stroboMerah,
    stroboBiru,
    lampuSorot,
    kursiPenumpangDepan: { x: -0.52, y: 0.52, z: 0.72 },
    kursiBelakang: [
      { x: -0.58, y: 0.52, z: -0.34 },
      { x: 0, y: 0.52, z: -0.34 },
      { x: 0.58, y: 0.52, z: -0.34 }
    ]
  };

  g.userData.kendaraan = {
    jenis: 'mobil',
    subJenis: 'sar',
    nama: 'Mobil SAR',
    lebar: 2.44,
    panjang: 5.95, // termasuk bullbar, kabel & kait winch di depan
    tinggi: 2.91, // termasuk tiang lampu pencari teleskopik
    massa: 2350,
    radiusRoda: rBan,
    panjangSumbu: 3.34,
    lebarSumbu: 2.16,
    kursiSupir: { x: 0.52, y: 0.52, z: 0.72 },
    titikMasuk: { x: 1.70, y: 0, z: 0.72 },
    skalaSupir: typeof ATURAN_PROPORSI !== 'undefined' ? ATURAN_PROPORSI.skalaKarakterPeta : 0.72,
    rodaSemua,
    rodaDepan,
    stir,
    bodi,
    lampuDepan,
    lampuRem,
    pintu: { kiri: pintuKiri, kanan: pintuKanan },
    pintuBelakang: { kiri: pintuBelakangKiri, kanan: pintuBelakangKanan },
    aturStrobo,
    perbaruiStrobo,
    kecepatan: 0,
    sudutStir: 0,
    putaranRoda: 0
  };
}, { tipe: 'kendaraan' });
