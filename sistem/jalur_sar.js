// ============================================================================
// JARINGAN JALUR KHUSUS TIM SAR (sistem/jalur_sar.js)
// Tim SAR punya path sendiri dan memahami jalur di map:
//  - DARAT: waypoint graph mengikuti jalan raya/setapak/akses yang ada
//    (posko -> gerbang -> Jl. Raya Timur/Utara/Utama/Selatan -> setapak
//    danau -> titik launching; kaki gunung; IGD Rumah Sakit; kecelakaan),
//    dicari dengan A* berbobot jenis jalur agar Mobil SAR mengikuti jalan,
//    tidak memotong bangunan/air. Spur akses hanya di apron posko, halaman
//    IGD, ramp launching, dan jalur pendakian kaki gunung.
//  - UDARA: koridor titik aman berketinggian (helipad posko, koridor timur/
//    utara/barat, hover danau, hover gunung, helipad RS).
//  - AIR: jalur perahu di danau (ramp -> titik korban -> ramp).
// Visualisasi jalur TIDAK ditampilkan ke pemain (SAR_TAMPILKAN_JALUR=false);
// pathfinding berjalan internal saja.
// ============================================================================

const SAR_SIMUL_DARAT = {
  bay_mobil:      { x: 273.5, z: -91,    nama: 'Bay Mobil SAR' },
  titik_trailer:  { x: 267.4, z: -87.75, nama: 'Titik Trailer Posko' },
  apron_posko:    { x: 258,   z: -84,    nama: 'Apron Posko' },
  gerbang_posko:  { x: 233,   z: -102,   nama: 'Gerbang Posko' },
  simpang_pos_sar:{ x: 200,   z: -102,   nama: 'Simpang Jl. Posko Tim SAR' },
  timur_utara:    { x: 200,   z: -140,   nama: 'Jl. Raya Timur x Utara' },
  utara_rs:       { x: 150,   z: -140,   nama: 'Jl. Raya Utara (RS)' },
  pasar_utara:    { x: 105,   z: -140,   nama: 'Jl. Raya Pasar x Utara' },
  tengah_utara:   { x: 0,     z: -140,   nama: 'Jl. Raya Tengah x Utara' },
  perumahan_utara:{ x: -72,   z: -140,   nama: 'Jl. Raya Perumahan x Utara' },
  setapak_gunung1:{ x: -88,   z: -165,   nama: 'Setapak Air Terjun 1' },
  setapak_gunung2:{ x: -132,  z: -176,   nama: 'Setapak Air Terjun 2' },
  kaki_gunung:    { x: -132,  z: -176,   nama: 'Titik Setapak Kaki Gunung (Parkir Mobil SAR)' }, // mobil BERHENTI di titik setapak ini, tidak naik lereng/air terjun
  gerbang_pendakian:{ x: -202.8, z: -202.8, nama: 'Gerbang Pendakian' },
  pos1_pendakian: { x: -208.0, z: -228.0, nama: 'Pos 1 Pendakian' },
  pos2_pendakian: { x: -237.0, z: -223.6, nama: 'Pos 2 Pendakian' },
  pos3_pendakian: { x: -239.1, z: -246.2, nama: 'Pos 3 Pendakian' },
  puncak_gunung:  { x: -262.9, z: -262.9, nama: 'Puncak Gunung Barat' },
  timur_utama:    { x: 200,   z: -8,     nama: 'Jl. Raya Timur x Utama' },
  pasar_utama:    { x: 105,   z: -8,     nama: 'Jl. Raya Pasar x Utama' },
  tengah_utama:   { x: 0,     z: -8,     nama: 'Jl. Raya Tengah x Utama' },
  utama_barat:    { x: -68,   z: -8,     nama: 'Jl. Raya Utama Barat' },
  simpang_pemakaman:{ x: -142, z: -26,   nama: 'Simpang Jembatan Pemakaman' },
  jembatan_pemakaman:{ x: -172, z: -26,  nama: 'Jembatan Pemakaman' },
  pemakaman_barat:{ x: -211,  z: -26,    nama: 'Area Pemakaman' },
  tengah_selatan: { x: 0,     z: 135,    nama: 'Jl. Raya Tengah x Selatan' },
  selatan_barat:  { x: -108,  z: 135,    nama: 'Jl. Raya Selatan Barat' },
  setapak_danau1: { x: -102,  z: 119,    nama: 'Setapak Danau 1' },
  setapak_danau2: { x: -118,  z: 114,    nama: 'Setapak Danau 2' },
  setapak_danau3: { x: -146,  z: 116,    nama: 'Setapak Danau 3' },
  setapak_danau4: { x: -182,  z: 152,    nama: 'Setapak Danau 4' },
  danau_tepi_jalur:{ x: -182, z: 186,    nama: 'Tepi Danau (jalur)' },
  launching:      { x: -174,  z: 182,    nama: 'Titik Launching Perahu' },
  ramp_danau:     { x: -188,  z: 177,    nama: 'Ramp Danau' },
  rs_igd:         { x: 150,   z: -85,    nama: 'IGD Rumah Sakit' },
  rs_simpang:     { x: 200,   z: -85,    nama: 'Jl. Raya Timur (RS)' },
  kecelakaan:     { x: 206,   z: -64,    nama: 'Titik Kecelakaan' },
  kecelakaan_jalan:{ x: 200,  z: -64,    nama: 'Jl. Raya Timur (Kecelakaan)' }
};

// [dari, ke, jenis] — jenis menentukan bobot: raya paling ringan, setapak dan
// spur akses lebih berat agar A* mengutamakan jalan raya bila tersedia.
const SAR_SISI_DARAT = [
  ['bay_mobil', 'apron_posko', 'akses'], ['titik_trailer', 'apron_posko', 'akses'],
  ['apron_posko', 'gerbang_posko', 'akses'], ['gerbang_posko', 'simpang_pos_sar', 'raya'],
  ['simpang_pos_sar', 'timur_utara', 'raya'], ['simpang_pos_sar', 'rs_simpang', 'raya'],
  ['rs_simpang', 'kecelakaan_jalan', 'raya'], ['kecelakaan_jalan', 'timur_utama', 'raya'],
  ['kecelakaan_jalan', 'kecelakaan', 'akses'], ['rs_simpang', 'rs_igd', 'akses'],
  ['timur_utara', 'utara_rs', 'raya'], ['utara_rs', 'pasar_utara', 'raya'],
  ['pasar_utara', 'tengah_utara', 'raya'], ['tengah_utara', 'perumahan_utara', 'raya'],
  ['pasar_utara', 'pasar_utama', 'raya'], ['tengah_utara', 'tengah_utama', 'raya'],
  ['timur_utama', 'pasar_utama', 'raya'], ['pasar_utama', 'tengah_utama', 'raya'],
  ['tengah_utama', 'utama_barat', 'raya'], ['utama_barat', 'simpang_pemakaman', 'raya'],
  ['simpang_pemakaman', 'jembatan_pemakaman', 'raya'], ['jembatan_pemakaman', 'pemakaman_barat', 'raya'],
  ['perumahan_utara', 'setapak_gunung1', 'setapak'], ['setapak_gunung1', 'setapak_gunung2', 'setapak'],
  ['setapak_gunung2', 'kaki_gunung', 'akses'], // ujung rute MOBIL: parkir datar titik setapak kaki gunung
  // Sesudah kaki_gunung hanya pejalan kaki (jalur pendakian fisik di
  // sistem/pendakian.js); simpul gerbang/pos/puncak TIDAK disambung ke
  // graf darat kendaraan agar Mobil SAR tidak pernah naik lereng.
  ['tengah_utama', 'tengah_selatan', 'raya'], ['tengah_selatan', 'selatan_barat', 'raya'],
  ['selatan_barat', 'setapak_danau1', 'setapak'], ['setapak_danau1', 'setapak_danau2', 'setapak'],
  ['setapak_danau2', 'setapak_danau3', 'setapak'], ['setapak_danau3', 'setapak_danau4', 'setapak'],
  ['setapak_danau4', 'danau_tepi_jalur', 'setapak'], ['danau_tepi_jalur', 'launching', 'akses'],
  ['launching', 'ramp_danau', 'akses']
];

const SAR_SIMUL_UDARA = {
  helipad_posko: { x: 247, z: -96,  y: 18, nama: 'Helipad Posko' },
  koridor_timur: { x: 220, z: -170, y: 26, nama: 'Koridor Udara Timur' },
  koridor_rs:    { x: 190, z: -120, y: 22, nama: 'Koridor Udara RS' },
  helipad_rs:    { x: 160, z: -82,  y: 16, nama: 'Helipad Rumah Sakit' },
  koridor_utara: { x: 40,  z: -195, y: 30, nama: 'Koridor Udara Utara' },
  koridor_barat: { x: -150, z: -130, y: 38, nama: 'Koridor Udara Barat' },
  // Mengelilingi Gunung Barat (puncak -265,-265, tinggi ±95, radius 160)
  // lewat lereng timur dengan ketinggian aman di atas tanah setempat:
  // lereng tanah ±16 -> y48, pendekatan puncak tanah ±48 -> y74,
  // hover tanah ±70 -> y92. Jalur TIDAK menembus gunung.
  koridor_lereng: { x: -185, z: -175, y: 48, nama: 'Koridor Lereng Gunung' },
  koridor_puncak: { x: -222, z: -222, y: 74, nama: 'Koridor Pendekatan Puncak' },
  hover_gunung:  { x: -246, z: -244, y: 92, nama: 'Hover Gunung' },
  koridor_danau: { x: -160, z: 60,  y: 28, nama: 'Koridor Udara Danau' },
  hover_danau:   { x: -238, z: 174, y: 14, nama: 'Hover Danau' },
  koridor_kota:  { x: 20,   z: -40, y: 30, nama: 'Koridor Udara Kota' },
  // Helipad Ryulab City Tower (60,-112): pendekatan vertikal di atas pad
  // y=52, touchdown di permukaan pad y=39,64 (origin heli duduk y=39,51).
  koridor_tower: { x: 60,   z: -112, y: 52, nama: 'Koridor Pendekatan Ryulab City Tower' },
  helipad_tower: { x: 60,   z: -112, y: 39.51, nama: 'Helipad Ryulab City Tower' },
  hover_pasar:   { x: 105,  z: -70, y: 26, nama: 'Hover Pasar (pantau lalu lintas)' },
  koridor_bandara:{ x: 270, z: -215, y: 28, nama: 'Koridor Udara Bandara' }
};
const SAR_SISI_UDARA = [
  ['helipad_posko', 'koridor_timur'], ['koridor_timur', 'koridor_rs'],
  ['koridor_rs', 'helipad_rs'], ['helipad_posko', 'koridor_rs'],
  ['koridor_timur', 'koridor_utara'], ['koridor_utara', 'koridor_barat'],
  ['koridor_barat', 'koridor_lereng'], ['koridor_lereng', 'koridor_puncak'],
  ['koridor_puncak', 'hover_gunung'], ['koridor_barat', 'koridor_danau'],
  ['koridor_danau', 'hover_danau'], ['koridor_utara', 'koridor_danau'],
  ['helipad_rs', 'koridor_utara'], ['koridor_utara', 'koridor_kota'],
  ['koridor_kota', 'hover_pasar'], ['hover_pasar', 'koridor_rs'],
  ['koridor_kota', 'koridor_tower'], ['koridor_tower', 'hover_pasar'],
  ['koridor_tower', 'koridor_utara'], ['koridor_tower', 'helipad_tower'],
  ['koridor_kota', 'koridor_danau'], ['koridor_timur', 'koridor_bandara'],
  ['koridor_bandara', 'helipad_posko']
];

const SAR_SIMUL_AIR = {
  ramp_air:     { x: -197, z: 177, nama: 'Ramp Air Danau' },
  danau_barat:  { x: -220, z: 182, nama: 'Danau Barat' },
  dekat_korban: { x: -234.8, z: 176, nama: 'Dekat Korban' },
  korban_danau: { x: -238, z: 176, nama: 'Korban Danau' }
};
const SAR_SISI_AIR = [
  ['ramp_air', 'danau_barat'], ['danau_barat', 'dekat_korban'],
  ['ramp_air', 'dekat_korban'], ['dekat_korban', 'korban_danau']
];

const SAR_BOBOT_JALUR = { raya: 1, akses: 1.25, setapak: 1.7, udara: 1, air: 1 };

function _sarGrafJalur(mode) {
  if (mode === 'udara') return { simpul: SAR_SIMUL_UDARA, sisi: SAR_SISI_UDARA.map(([a, b]) => [a, b, 'udara']) };
  if (mode === 'air') return { simpul: SAR_SIMUL_AIR, sisi: SAR_SISI_AIR.map(([a, b]) => [a, b, 'air']) };
  return { simpul: SAR_SIMUL_DARAT, sisi: SAR_SISI_DARAT };
}
function _sarSimpulTerdekat(titik, mode) {
  const { simpul } = _sarGrafJalur(mode);
  if (typeof titik === 'string' && simpul[titik]) return titik;
  let terbaik = null, jarakTerbaik = Infinity;
  for (const id of Object.keys(simpul)) {
    const d = Math.hypot(simpul[id].x - titik.x, simpul[id].z - titik.z);
    if (d < jarakTerbaik) { jarakTerbaik = d; terbaik = id; }
  }
  return terbaik;
}
// Pathfinding A* di jaringan jalur SAR. asal/tujuan: id simpul atau {x,z}.
// Kembalikan daftar titik {id,x,z,y?,nama,jenis} dari asal ke tujuan.
// Simpul khusus pejalan kaki: kendaraan darat tidak boleh melewati
// kaki_gunung (titik setapak) menuju gerbang/pos/puncak gunung.
const SAR_SIMPUL_KHUSUS_PEJALAN = new Set([
  'gerbang_pendakian', 'pos1_pendakian', 'pos2_pendakian', 'pos3_pendakian', 'puncak_gunung'
]);
function cariJalurSar(asal, tujuan, mode = 'darat') {
  const { simpul, sisi } = _sarGrafJalur(mode);
  let idAsal = _sarSimpulTerdekat(asal, mode);
  let idTujuan = _sarSimpulTerdekat(tujuan, mode);
  if (mode === 'darat') { // tujuan/asal di gunung dipangkas ke titik setapak
    if (SAR_SIMPUL_KHUSUS_PEJALAN.has(idAsal)) idAsal = 'kaki_gunung';
    if (SAR_SIMPUL_KHUSUS_PEJALAN.has(idTujuan)) idTujuan = 'kaki_gunung';
  }
  if (!idAsal || !idTujuan) return [];
  const tetangga = {};
  for (const id of Object.keys(simpul)) tetangga[id] = [];
  for (const [a, b, jenis] of sisi) {
    if (mode === 'darat' && (SAR_SIMPUL_KHUSUS_PEJALAN.has(a) || SAR_SIMPUL_KHUSUS_PEJALAN.has(b))) continue;
    const jarak = Math.hypot(simpul[b].x - simpul[a].x, simpul[b].z - simpul[a].z);
    const bobot = jarak * (SAR_BOBOT_JALUR[jenis] || 1);
    tetangga[a].push({ ke: b, bobot, jenis });
    tetangga[b].push({ ke: a, bobot, jenis });
  }
  const heuristik = id => Math.hypot(simpul[idTujuan].x - simpul[id].x, simpul[idTujuan].z - simpul[id].z);
  const gSkor = { [idAsal]: 0 };
  const dari = {};
  const terbuka = [{ id: idAsal, f: heuristik(idAsal) }];
  const tertutup = new Set();
  while (terbuka.length) {
    terbuka.sort((a, b) => a.f - b.f);
    const { id } = terbuka.shift();
    if (id === idTujuan) break;
    if (tertutup.has(id)) continue;
    tertutup.add(id);
    for (const e of tetangga[id]) {
      const g = (gSkor[id] || 0) + e.bobot;
      if (gSkor[e.ke] === undefined || g < gSkor[e.ke]) {
        gSkor[e.ke] = g;
        dari[e.ke] = { id, jenis: e.jenis };
        terbuka.push({ id: e.ke, f: g + heuristik(e.ke) });
      }
    }
  }
  if (idAsal !== idTujuan && !dari[idTujuan]) return [];
  const jalur = [];
  let kini = idTujuan;
  while (kini) {
    jalur.unshift({ id: kini, ...simpul[kini], jenis: dari[kini] ? dari[kini].jenis : mode });
    kini = dari[kini] ? dari[kini].id : null;
  }
  return jalur;
}

// Jalur SAR TIDAK ditampilkan ke pemain (keputusan user): pathfinding
// berjalan internal saja. Setapak pendakian fisik di tanah tetap terlihat.
// Visualisasi pita di bawah dipertahankan untuk debug, dimatikan flag ini.
const SAR_TAMPILKAN_JALUR = false;
// Visualisasi jalur aktif: PITA (ribbon) tebal kontinu mengikuti waypoint,
// bukan Line 1px yang hanya tampil sebagai serpihan tipis. Dua lapis:
// pita luar oranye gelap lebar 2,4 m + pita dalam kuning terang 1,1 m,
// disubdivisi tiap ±3,5 m dan mengikuti tinggi tanah agar tidak tenggelam
// di jalan/tanah miring. Penanda simpul berupa cakram datar besar + bola,
// plus panah arah berkala. depthTest mati + renderOrder tinggi agar jelas
// dari kamera posko maupun peta atas. Ringan: 2 mesh pita + pool penanda.
function buatVisualJalurSar(THREE, grupInduk) {
  // Dimatikan total: tidak ada pita/penanda/panah yang dibuat di scene,
  // jadi tidak mungkin tampil di fase mana pun. Pathfinding tetap internal.
  return null; // jalur internal saja: pita/penanda/panah TIDAK PERNAH dibuat di scene
  const grup = new THREE.Group();
  grup.name = 'visualJalurSar';
  grup.userData.dinamis = true;
  const buatPita = (warna, urutan) => {
    const bahan = new THREE.MeshBasicMaterial({
      color: warna, transparent: true, opacity: 0.92,
      depthTest: false, depthWrite: false, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), bahan);
    mesh.renderOrder = urutan;
    mesh.frustumCulled = false;
    grup.add(mesh);
    return mesh;
  };
  const pitaLuar = buatPita(0xea580c, 20);
  const pitaDalam = buatPita(0xfde047, 21);
  const penanda = [];
  const geoCakram = new THREE.CylinderGeometry(1.55, 1.55, 0.22, 20);
  const geoBola = new THREE.SphereGeometry(0.72, 12, 10);
  const bahanCakram = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
  const bahanBola = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, depthTest: false, depthWrite: false });
  for (let i = 0; i < 40; i++) {
    const g = new THREE.Group();
    const cakram = new THREE.Mesh(geoCakram, bahanCakram);
    cakram.renderOrder = 22; cakram.frustumCulled = false;
    const bola = new THREE.Mesh(geoBola, bahanBola);
    bola.position.y = 0.55; bola.renderOrder = 23; bola.frustumCulled = false;
    g.add(cakram); g.add(bola);
    g.visible = false;
    grup.add(g);
    penanda.push(g);
  }
  const panah = [];
  const geoPanah = new THREE.ConeGeometry(1.05, 2.6, 4);
  const bahanPanah = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
  for (let i = 0; i < 48; i++) {
    const m = new THREE.Mesh(geoPanah, bahanPanah);
    m.renderOrder = 22;
    m.frustumCulled = false;
    m.visible = false;
    grup.add(m);
    panah.push(m);
  }
  grup.visible = false;
  grupInduk.add(grup);
  return { grup, pitaLuar, pitaDalam, penanda, panah, THREE };
}

// Bangun geometri pita dari daftar titik subdivisi {x,y,z}: tiap titik
// dilebarkan tegak lurus arah jalur (rata-rata arah segmen tetangga agar
// sambungan di belokan tidak putus), diindeks jadi strip segitiga kontinu.
function _sarGeometriPita(THREE, titik, lebar) {
  const posisi = [];
  const indeks = [];
  const n = titik.length;
  for (let i = 0; i < n; i++) {
    const a = titik[Math.max(0, i - 1)];
    const b = titik[Math.min(n - 1, i + 1)];
    let dx = b.x - a.x, dz = b.z - a.z;
    const panjang = Math.hypot(dx, dz) || 1;
    dx /= panjang; dz /= panjang;
    const px = -dz * lebar / 2, pz = dx * lebar / 2;
    posisi.push(titik[i].x - px, titik[i].y, titik[i].z - pz);
    posisi.push(titik[i].x + px, titik[i].y, titik[i].z + pz);
    if (i > 0) {
      const k = (i - 1) * 2;
      indeks.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posisi, 3));
  geo.setIndex(indeks);
  return geo;
}

function perbaruiVisualJalurSar(visual, titik, tinggiTanah, yTetap) {
  if (true) { // jalur internal saja, tidak ditampilkan
    if (visual && visual.grup) {
      visual.grup.visible = false;
      if (typeof visual.grup.traverse === 'function') {
        visual.grup.traverse(o => { o.visible = false; });
      }
    }
    return;
  }
  if (!visual || !titik || titik.length < 2) {
    if (visual) visual.grup.visible = false;
    return;
  }
  const THREE = visual.THREE;
  const yDi = (t, x, z) => Number.isFinite(yTetap) ? yTetap
    : (Number.isFinite(t.y) ? t.y : ((typeof tinggiTanah === 'function' ? tinggiTanah(x, z) : 0) + 0.38));
  // Subdivisi tiap segmen waypoint agar pita mengikuti kontur tanah/jalan
  // dan tidak melayang/memotong di tengah segmen panjang.
  const halus = [];
  for (let i = 0; i < titik.length - 1; i++) {
    const a = titik[i], b = titik[i + 1];
    const jarak = Math.hypot(b.x - a.x, b.z - a.z);
    const langkah = Math.max(1, Math.ceil(jarak / 3.5));
    for (let s = 0; s < langkah; s++) {
      const f = s / langkah;
      const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
      const yA = yDi(a, x, z), yB = yDi(b, x, z);
      halus.push({ x, y: yA + (yB - yA) * f, z });
    }
  }
  const akhir = titik[titik.length - 1];
  halus.push({ x: akhir.x, y: yDi(akhir, akhir.x, akhir.z), z: akhir.z });
  if (THREE) {
    visual.pitaLuar.geometry.dispose();
    visual.pitaLuar.geometry = _sarGeometriPita(THREE, halus, 2.4);
    visual.pitaDalam.geometry.dispose();
    visual.pitaDalam.geometry = _sarGeometriPita(
      THREE, halus.map(t => ({ x: t.x, y: t.y + 0.06, z: t.z })), 1.1);
  }
  titik.forEach((t, i) => {
    const m = visual.penanda[i];
    if (m) { m.position.set(t.x, yDi(t, t.x, t.z) + 0.1, t.z); m.visible = true; }
  });
  for (let i = titik.length; i < visual.penanda.length; i++) visual.penanda[i].visible = false;
  // Panah arah datar tiap ±22 m sepanjang pita, menunjuk arah perjalanan.
  let sisa = 11, idxPanah = 0;
  for (let i = 1; i < halus.length && idxPanah < visual.panah.length; i++) {
    const a = halus[i - 1], b = halus[i];
    sisa -= Math.hypot(b.x - a.x, b.z - a.z);
    if (sisa <= 0) {
      const m = visual.panah[idxPanah++];
      m.position.set(b.x, b.y + 0.16, b.z);
      m.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
      m.rotateX(Math.PI / 2); // ujung kerucut rebah menunjuk arah perjalanan
      m.scale.set(1, 1, 0.28);
      m.visible = true;
      sisa = 22;
    }
  }
  for (let i = idxPanah; i < visual.panah.length; i++) visual.panah[i].visible = false;
  visual.grup.visible = SAR_TAMPILKAN_JALUR;
}
