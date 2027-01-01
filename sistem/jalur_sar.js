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
// Visualisasi jalur aktif: satu garis putus-putus + penanda titik ringan,
// ditampilkan selama misi berjalan.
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
  air_terjun:     { x: -167,  z: -185,   nama: 'Air Terjun' },
  kaki_gunung:    { x: -208,  z: -208,   nama: 'Kaki Gunung' },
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
  launching:      { x: -211,  z: 143,    nama: 'Titik Launching Perahu' },
  ramp_danau:     { x: -226,  z: 160,    nama: 'Ramp Danau' },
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
  ['setapak_gunung2', 'air_terjun', 'setapak'], ['air_terjun', 'kaki_gunung', 'akses'],
  ['tengah_utama', 'tengah_selatan', 'raya'], ['tengah_selatan', 'selatan_barat', 'raya'],
  ['selatan_barat', 'setapak_danau1', 'setapak'], ['setapak_danau1', 'setapak_danau2', 'setapak'],
  ['setapak_danau2', 'setapak_danau3', 'setapak'], ['setapak_danau3', 'setapak_danau4', 'setapak'],
  ['setapak_danau4', 'danau_tepi_jalur', 'setapak'], ['setapak_danau4', 'launching', 'akses'],
  ['launching', 'ramp_danau', 'akses']
];

const SAR_SIMUL_UDARA = {
  helipad_posko: { x: 247, z: -96,  y: 18, nama: 'Helipad Posko' },
  koridor_timur: { x: 220, z: -170, y: 26, nama: 'Koridor Udara Timur' },
  koridor_rs:    { x: 190, z: -120, y: 22, nama: 'Koridor Udara RS' },
  helipad_rs:    { x: 160, z: -82,  y: 16, nama: 'Helipad Rumah Sakit' },
  koridor_utara: { x: 40,  z: -195, y: 30, nama: 'Koridor Udara Utara' },
  koridor_barat: { x: -150, z: -130, y: 30, nama: 'Koridor Udara Barat' },
  hover_gunung:  { x: -246, z: -244, y: 34, nama: 'Hover Gunung' },
  koridor_danau: { x: -160, z: 60,  y: 28, nama: 'Koridor Udara Danau' },
  hover_danau:   { x: -238, z: 174, y: 14, nama: 'Hover Danau' },
  koridor_kota:  { x: 20,   z: -40, y: 30, nama: 'Koridor Udara Kota' },
  hover_pasar:   { x: 105,  z: -70, y: 26, nama: 'Hover Pasar (pantau lalu lintas)' },
  koridor_bandara:{ x: 270, z: -215, y: 28, nama: 'Koridor Udara Bandara' }
};
const SAR_SISI_UDARA = [
  ['helipad_posko', 'koridor_timur'], ['koridor_timur', 'koridor_rs'],
  ['koridor_rs', 'helipad_rs'], ['helipad_posko', 'koridor_rs'],
  ['koridor_timur', 'koridor_utara'], ['koridor_utara', 'koridor_barat'],
  ['koridor_barat', 'hover_gunung'], ['koridor_barat', 'koridor_danau'],
  ['koridor_danau', 'hover_danau'], ['koridor_utara', 'koridor_danau'],
  ['helipad_rs', 'koridor_utara'], ['koridor_utara', 'koridor_kota'],
  ['koridor_kota', 'hover_pasar'], ['hover_pasar', 'koridor_rs'],
  ['koridor_kota', 'koridor_danau'], ['koridor_timur', 'koridor_bandara'],
  ['koridor_bandara', 'helipad_posko']
];

const SAR_SIMUL_AIR = {
  ramp_air:     { x: -232, z: 168, nama: 'Ramp Air Danau' },
  danau_barat:  { x: -246, z: 186, nama: 'Danau Barat' },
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
function cariJalurSar(asal, tujuan, mode = 'darat') {
  const { simpul, sisi } = _sarGrafJalur(mode);
  const idAsal = _sarSimpulTerdekat(asal, mode);
  const idTujuan = _sarSimpulTerdekat(tujuan, mode);
  if (!idAsal || !idTujuan) return [];
  const tetangga = {};
  for (const id of Object.keys(simpul)) tetangga[id] = [];
  for (const [a, b, jenis] of sisi) {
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

// Visualisasi jalur aktif: garis putus-putus oranye + penanda simpul kecil.
// Ringan: 1 Line + penanda dipakai ulang. Kembalikan grup; panggil
// perbaruiVisualJalurSar untuk mengganti rute, sembunyikan dengan visible=false.
function buatVisualJalurSar(THREE, grupInduk) {
  const grup = new THREE.Group();
  grup.name = 'visualJalurSar';
  grup.userData.dinamis = true;
  const bahanGaris = new THREE.LineDashedMaterial({
    color: 0xf97316, dashSize: 2.2, gapSize: 1.4, transparent: true, opacity: 0.95, depthTest: false
  });
  const garis = new THREE.Line(new THREE.BufferGeometry(), bahanGaris);
  garis.renderOrder = 20;
  garis.frustumCulled = false;
  grup.add(garis);
  const penanda = [];
  const geoPenanda = new THREE.SphereGeometry(0.55, 10, 8);
  const bahanPenanda = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95, depthTest: false });
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(geoPenanda, bahanPenanda);
    m.renderOrder = 21;
    m.frustumCulled = false;
    m.visible = false;
    grup.add(m);
    penanda.push(m);
  }
  grup.visible = false;
  grupInduk.add(grup);
  return { grup, garis, penanda, THREE };
}
function perbaruiVisualJalurSar(visual, titik, tinggiTanah, yTetap) {
  if (!visual || !titik || titik.length < 2) {
    if (visual) visual.grup.visible = false;
    return;
  }
  const THREE = visual.THREE;
  const vektor = [];
  titik.forEach((t, i) => {
    const y = Number.isFinite(yTetap) ? yTetap
      : (Number.isFinite(t.y) ? t.y : ((typeof tinggiTanah === 'function' ? tinggiTanah(t.x, t.z) : 0) + 0.55));
    if (THREE) vektor.push(new THREE.Vector3(t.x, y, t.z));
    const m = visual.penanda[i];
    if (m) { m.position.set(t.x, y, t.z); m.visible = true; }
  });
  for (let i = titik.length; i < visual.penanda.length; i++) visual.penanda[i].visible = false;
  if (THREE) {
    visual.garis.geometry.dispose();
    visual.garis.geometry = new THREE.BufferGeometry().setFromPoints(vektor);
  }
  if (typeof visual.garis.computeLineDistances === 'function') visual.garis.computeLineDistances();
  visual.grup.visible = true;
}
