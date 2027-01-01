// ============================================================================
// Panel notifikasi terpusat.
//
// Semua status sistem (Tim SAR, mobil sampah, gerobak, supir jenazah,
// pendakian) masuk ke SATU panel rapi di sisi kiri atas panggung, berantrean
// dari atas ke bawah sehingga tidak pernah tumpang tindih di tengah bawah.
//
// - kirimNotifikasi(kunci, teks, { warna, durasi }): satu slot per kunci;
//   teks baru dari kunci yang sama memperbarui slotnya (tidak menumpuk),
//   teks yang sama persis diabaikan agar status per-frame tidak berkedip.
// - Maksimal 5 notifikasi tampil; sisanya menunggu di antrean dan naik
//   begitu ada slot bebas.
// - Notifikasi lama memudar sendiri setelah durasinya habis.
// - Bisa di-on/off-kan lewat tombol "Notifikasi" di bar atas atau tombol di
//   kepala panel; pilihan tersimpan di localStorage antar sesi. Saat OFF
//   panel sembunyi, tetapi status terakhir tiap kunci tetap dicatat dan
//   ditampilkan lagi saat dinyalakan.
// ============================================================================

const KUNCI_SIMPAN_NOTIFIKASI = 'city-animation-notifikasi-v1';
const NOTIFIKASI_MAKS_TAMPIL = 5;
const NOTIFIKASI_DURASI_BAWAAN = 9000; // ms sebelum mulai memudar
const NOTIFIKASI_LAMA_PUDAR = 450;     // ms animasi memudar

const NOTIFIKASI_SISTEM = {
  aktif: true,
  panel: null,       // elemen panel di DOM
  daftar: null,      // elemen wadah item
  tombolPanel: null, // tombol on/off di kepala panel
  entri: new Map(),  // kunci -> { kunci, teks, warna, durasi, el, timer, timerPudar, tampil }
  urutan: []         // kunci sesuai urutan masuk (antrean FIFO)
};

function _bacaPengaturanNotifikasi() {
  try {
    if (typeof localStorage !== 'undefined') {
      const mentah = localStorage.getItem(KUNCI_SIMPAN_NOTIFIKASI);
      if (mentah) {
        const data = JSON.parse(mentah);
        if (data && typeof data.aktif === 'boolean') return data.aktif;
      }
    }
  } catch (_) { /* localStorage tidak tersedia: pakai bawaan ON */ }
  return true;
}

function _simpanPengaturanNotifikasi() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(KUNCI_SIMPAN_NOTIFIKASI,
        JSON.stringify({ aktif: NOTIFIKASI_SISTEM.aktif }));
    }
  } catch (_) { /* abaikan: pengaturan hanya tidak tersimpan */ }
}

function _gayaPanelNotifikasi() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById && document.getElementById('gayaPanelNotifikasi')) return;
  const gaya = document.createElement('style');
  gaya.id = 'gayaPanelNotifikasi';
  gaya.textContent = `
    #panelNotifikasi { position:absolute; left:12px; top:12px; z-index:16;
      width:min(320px, calc(100% - 24px)); max-height:calc(100% - 96px);
      display:flex; flex-direction:column; gap:6px; pointer-events:none;
      font:600 12px/1.4 system-ui,sans-serif; }
    #panelNotifikasi[hidden] { display:none; }
    #kepalaPanelNotifikasi { display:flex; align-items:center; justify-content:space-between;
      padding:5px 10px; border-radius:10px; color:#effff8;
      background:rgba(10,20,24,.88); border:1px solid rgba(155,231,196,.4);
      backdrop-filter:blur(7px); box-shadow:0 6px 18px rgba(0,0,0,.35); }
    #kepalaPanelNotifikasi .judulNotifikasi { font-size:11px; font-weight:800;
      letter-spacing:.08em; color:#7df3c2; }
    #tombolToggleNotifikasi { pointer-events:auto; padding:3px 10px; border-radius:999px;
      border:1px solid rgba(155,231,196,.55); background:rgba(17,27,30,.92);
      color:#f3f7f4; font:700 11px system-ui,sans-serif; cursor:pointer; }
    #tombolToggleNotifikasi[aria-pressed="false"] { opacity:.65; }
    #daftarNotifikasi { display:flex; flex-direction:column; gap:6px; overflow:hidden; }
    .itemNotifikasi { padding:7px 11px; border-radius:10px; color:#fff;
      background:rgba(12,24,28,.9); border:1px solid rgba(255,255,255,.16);
      border-left:4px solid #4ea88a; box-shadow:0 4px 14px rgba(0,0,0,.35);
      backdrop-filter:blur(7px); overflow-wrap:anywhere;
      opacity:1; transform:translateX(0);
      transition:opacity ${NOTIFIKASI_LAMA_PUDAR}ms ease, transform ${NOTIFIKASI_LAMA_PUDAR}ms ease; }
    .itemNotifikasi.masuk { animation:notifikasiMasuk .3s ease; }
    .itemNotifikasi.memudar { opacity:0; transform:translateX(-14px); }
    @keyframes notifikasiMasuk {
      from { opacity:0; transform:translateX(-14px); }
      to { opacity:1; transform:translateX(0); }
    }
    @media (pointer:coarse), (max-width:920px) {
      #kepalaPanelNotifikasi, .itemNotifikasi {
        backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }
    }`;
  document.head.appendChild(gaya);
}

function _pastikanPanelNotifikasi() {
  if (typeof document === 'undefined' || !document.body) return null;
  if (NOTIFIKASI_SISTEM.panel) return NOTIFIKASI_SISTEM.panel;
  _gayaPanelNotifikasi();

  const panel = document.createElement('section');
  panel.id = 'panelNotifikasi';
  panel.setAttribute('aria-label', 'Panel notifikasi');
  panel.setAttribute('aria-live', 'polite');

  const kepala = document.createElement('div');
  kepala.id = 'kepalaPanelNotifikasi';
  const judul = document.createElement('span');
  judul.className = 'judulNotifikasi';
  judul.textContent = '🔔 NOTIFIKASI';
  const tombol = document.createElement('button');
  tombol.id = 'tombolToggleNotifikasi';
  tombol.type = 'button';
  tombol.addEventListener('click', () => toggleNotifikasi());
  kepala.appendChild(judul);
  kepala.appendChild(tombol);

  const daftar = document.createElement('div');
  daftar.id = 'daftarNotifikasi';

  panel.appendChild(kepala);
  panel.appendChild(daftar);

  const panggung = document.getElementById ? document.getElementById('panggung') : null;
  if (panggung) panggung.appendChild(panel);
  else {
    panel.style.position = 'fixed';
    document.body.appendChild(panel);
  }

  NOTIFIKASI_SISTEM.panel = panel;
  NOTIFIKASI_SISTEM.daftar = daftar;
  NOTIFIKASI_SISTEM.tombolPanel = tombol;
  _perbaruiTombolNotifikasi();
  return panel;
}

function _perbaruiTombolNotifikasi() {
  const aktif = NOTIFIKASI_SISTEM.aktif;
  const label = aktif ? 'Notifikasi: ON' : 'Notifikasi: OFF';
  if (NOTIFIKASI_SISTEM.tombolPanel) {
    NOTIFIKASI_SISTEM.tombolPanel.textContent = aktif ? 'ON' : 'OFF';
    NOTIFIKASI_SISTEM.tombolPanel.setAttribute('aria-pressed', String(aktif));
    NOTIFIKASI_SISTEM.tombolPanel.title = aktif
      ? 'Matikan notifikasi' : 'Nyalakan notifikasi';
  }
  if (typeof document !== 'undefined' && document.getElementById) {
    const tombolAtas = document.getElementById('tombolNotifikasiAtas');
    if (tombolAtas) {
      tombolAtas.textContent = label;
      tombolAtas.setAttribute('aria-pressed', String(aktif));
    }
  }
  if (NOTIFIKASI_SISTEM.panel) NOTIFIKASI_SISTEM.panel.hidden = !aktif;
}

function _hentikanTimerEntri(entri) {
  if (entri.timer) { clearTimeout(entri.timer); entri.timer = null; }
  if (entri.timerPudar) { clearTimeout(entri.timerPudar); entri.timerPudar = null; }
}

function _jadwalkanPudar(entri) {
  _hentikanTimerEntri(entri);
  if (!NOTIFIKASI_SISTEM.aktif || !entri.tampil) return;
  entri.timer = setTimeout(() => {
    entri.timer = null;
    if (entri.el) entri.el.classList.add('memudar');
    entri.timerPudar = setTimeout(() => {
      entri.timerPudar = null;
      hapusNotifikasi(entri.kunci);
    }, NOTIFIKASI_LAMA_PUDAR);
  }, entri.durasi);
}

// Render ulang daftar dari antrean: 5 terdepan tampil berurutan ke bawah,
// sisanya menunggu. Urutan DOM selalu mengikuti urutan antrean.
function _renderNotifikasi() {
  const panel = _pastikanPanelNotifikasi();
  if (!panel) return;
  const daftar = NOTIFIKASI_SISTEM.daftar;
  let jumlahTampil = 0;
  for (const kunci of NOTIFIKASI_SISTEM.urutan) {
    const entri = NOTIFIKASI_SISTEM.entri.get(kunci);
    if (!entri) continue;
    const bolehTampil = NOTIFIKASI_SISTEM.aktif && jumlahTampil < NOTIFIKASI_MAKS_TAMPIL;
    if (bolehTampil) {
      jumlahTampil++;
      if (!entri.el) {
        entri.el = document.createElement('div');
        entri.el.className = 'itemNotifikasi masuk';
        entri.el.dataset.kunci = kunci;
      }
      entri.el.textContent = entri.teks;
      entri.el.style.borderLeftColor = entri.warna;
      entri.el.classList.remove('memudar');
      daftar.appendChild(entri.el); // append ulang = pindah ke urutan benar
      if (!entri.tampil) {
        entri.tampil = true;
        _jadwalkanPudar(entri);
      }
    } else {
      if (entri.el && entri.el.parentNode) entri.el.parentNode.removeChild(entri.el);
      if (entri.tampil) {
        entri.tampil = false;
        _hentikanTimerEntri(entri);
      }
    }
  }
  _perbaruiTombolNotifikasi();
}

function kirimNotifikasi(kunci, teks, opsi = {}) {
  if (!kunci || !teks) return null;
  const warna = opsi.warna || '#4ea88a';
  const durasi = Number.isFinite(opsi.durasi) && opsi.durasi > 0
    ? opsi.durasi : NOTIFIKASI_DURASI_BAWAAN;
  let entri = NOTIFIKASI_SISTEM.entri.get(kunci);
  if (entri) {
    if (entri.teks === teks && !entri.timerPudar) return entri; // dedupe per-frame
    entri.teks = teks;
    entri.warna = warna;
    entri.durasi = durasi;
    if (entri.el) entri.el.classList.remove('memudar');
    _renderNotifikasi();
    if (entri.tampil) _jadwalkanPudar(entri);
    return entri;
  }
  entri = { kunci, teks, warna, durasi, el: null, timer: null, timerPudar: null, tampil: false };
  NOTIFIKASI_SISTEM.entri.set(kunci, entri);
  NOTIFIKASI_SISTEM.urutan.push(kunci);
  _renderNotifikasi();
  return entri;
}

function hapusNotifikasi(kunci) {
  const entri = NOTIFIKASI_SISTEM.entri.get(kunci);
  if (!entri) return false;
  _hentikanTimerEntri(entri);
  if (entri.el && entri.el.parentNode) entri.el.parentNode.removeChild(entri.el);
  NOTIFIKASI_SISTEM.entri.delete(kunci);
  NOTIFIKASI_SISTEM.urutan = NOTIFIKASI_SISTEM.urutan.filter(k => k !== kunci);
  _renderNotifikasi(); // slot bebas: antrean berikutnya naik
  return true;
}

function aturNotifikasiAktif(aktif) {
  NOTIFIKASI_SISTEM.aktif = !!aktif;
  _simpanPengaturanNotifikasi();
  if (!NOTIFIKASI_SISTEM.aktif) {
    for (const entri of NOTIFIKASI_SISTEM.entri.values()) _hentikanTimerEntri(entri);
  }
  _renderNotifikasi();
  return NOTIFIKASI_SISTEM.aktif;
}

function toggleNotifikasi() {
  return aturNotifikasiAktif(!NOTIFIKASI_SISTEM.aktif);
}

function notifikasiAktif() {
  return NOTIFIKASI_SISTEM.aktif;
}

function ambilStatusNotifikasi() {
  const tampil = [];
  const antre = [];
  for (const kunci of NOTIFIKASI_SISTEM.urutan) {
    const entri = NOTIFIKASI_SISTEM.entri.get(kunci);
    if (!entri) continue;
    (entri.tampil ? tampil : antre).push(kunci);
  }
  return { aktif: NOTIFIKASI_SISTEM.aktif, tampil, antre };
}

function bersihkanNotifikasi() {
  for (const entri of NOTIFIKASI_SISTEM.entri.values()) {
    _hentikanTimerEntri(entri);
    if (entri.el && entri.el.parentNode) entri.el.parentNode.removeChild(entri.el);
  }
  NOTIFIKASI_SISTEM.entri.clear();
  NOTIFIKASI_SISTEM.urutan = [];
  _renderNotifikasi();
}

// Inisialisasi: baca pengaturan tersimpan, buat panel, pasang tombol bar atas.
NOTIFIKASI_SISTEM.aktif = _bacaPengaturanNotifikasi();
if (typeof document !== 'undefined') {
  const pasang = () => {
    _pastikanPanelNotifikasi();
    const tombolAtas = document.getElementById
      ? document.getElementById('tombolNotifikasiAtas') : null;
    if (tombolAtas && !tombolAtas.dataset.notifikasiTerpasang) {
      tombolAtas.dataset.notifikasiTerpasang = '1';
      tombolAtas.addEventListener('click', () => toggleNotifikasi());
    }
    _renderNotifikasi();
  };
  if (document.body) pasang();
  else if (document.addEventListener) document.addEventListener('DOMContentLoaded', pasang);
}
