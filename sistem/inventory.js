// ============================================================================
// SISTEM INVENTORY & EQUIP (sistem/inventory.js)
// Registri item yang bisa diperluas: item baru cukup didaftarkan lewat
// daftarkanItem({ id, nama, ikon, tipe, slot, deskripsi, buat }) tanpa
// mengubah inti inventory. State (dimiliki, equip per slot, nyala per item)
// disimpan ke localStorage agar bertahan antar sesi.
//
// Item pertama: SENTER (slot 'tangan'). Awalnya TIDAK ter-equip dan tidak
// terlihat di tangan: pemain memegangnya lewat tombol Equip di panel
// inventory (tombol I), melepasnya lewat Lepas, dan menyalakan/mematikan
// lewat Nyalakan/Matikan di panel yang sama. Tombol F hanya on/off bila
// senter sudah ter-equip, tidak pernah equip otomatis.
// ============================================================================

const REGISTRI_ITEM = {};
// v2: state lama (senter ter-equip otomatis) dibuang agar senter mulai
// dari tidak ter-equip; state pilihan pemain sesudahnya tetap tersimpan.
const KUNCI_SIMPAN_INVENTORY = 'city-animation-inventory-v2';

function daftarkanItem(def) {
  if (!def || !def.id || typeof def.buat !== 'function') return null;
  REGISTRI_ITEM[def.id] = {
    id: def.id,
    nama: def.nama || def.id,
    ikon: def.ikon || '📦',
    tipe: def.tipe || 'alat',
    slot: def.slot || 'tangan',
    deskripsi: def.deskripsi || '',
    bisaNyala: def.bisaNyala !== false,
    buat: def.buat
  };
  return REGISTRI_ITEM[def.id];
}

function buatStateInventory() {
  const state = {
    dimiliki: ['senter'],
    equip: {},   // slot -> id item
    nyala: {}    // id item -> bool
  };
  try {
    if (typeof localStorage !== 'undefined') {
      const mentah = localStorage.getItem(KUNCI_SIMPAN_INVENTORY);
      if (mentah) {
        const simpan = JSON.parse(mentah);
        if (Array.isArray(simpan.dimiliki)) state.dimiliki = simpan.dimiliki.filter(id => REGISTRI_ITEM[id]);
        if (!state.dimiliki.includes('senter')) state.dimiliki.push('senter');
        if (simpan.equip && typeof simpan.equip === 'object') {
          for (const slot of Object.keys(simpan.equip)) {
            const id = simpan.equip[slot];
            if (REGISTRI_ITEM[id] && REGISTRI_ITEM[id].slot === slot && state.dimiliki.includes(id)) state.equip[slot] = id;
          }
        }
        if (simpan.nyala && typeof simpan.nyala === 'object') state.nyala = { ...simpan.nyala };
      }
    }
  } catch (_) { /* localStorage tidak tersedia: pakai state awal */ }
  return state;
}

function simpanStateInventory(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(KUNCI_SIMPAN_INVENTORY, JSON.stringify({
        dimiliki: state.dimiliki, equip: state.equip, nyala: state.nyala
      }));
    }
  } catch (_) { /* abaikan */ }
}

// --- Item: Senter -----------------------------------------------------------
// Model, pose tangan stabil, berkas, dan partikel dikelola file khusus
// sistem/senter.js (buatItemSenter). Inventory hanya equip/on/off.
daftarkanItem({
  id: 'senter',
  nama: 'Senter',
  ikon: '🔦',
  tipe: 'alat',
  slot: 'tangan',
  deskripsi: 'Senter tangan untuk jalan kaki malam hari. Equip dari inventory, lalu Nyalakan/Matikan (F hanya on/off saat ter-equip).',
  buat: buatItemSenter
});

// --- Sistem inventory -------------------------------------------------------
function buatSistemInventory(THREE, scene, opsi = {}) {
  const state = buatStateInventory();
  const instans = {}; // id -> hasil buat()
  const pendengar = [];

  function beriTahu() {
    simpanStateInventory(state);
    for (const fn of pendengar) { try { fn(ambilRingkasan()); } catch (_) {} }
  }
  function ambilRingkasan() {
    return {
      dimiliki: [...state.dimiliki],
      equip: { ...state.equip },
      nyala: { ...state.nyala },
      item: state.dimiliki.map(id => REGISTRI_ITEM[id]).filter(Boolean)
    };
  }
  function pastikanInstans(id) {
    if (!instans[id]) {
      const def = REGISTRI_ITEM[id];
      if (!def) return null;
      instans[id] = def.buat(THREE, opsi);
      if (instans[id] && instans[id].grup) {
        instans[id].grup.visible = false;
        if (scene && typeof scene.add === 'function') scene.add(instans[id].grup);
      }
    }
    return instans[id];
  }
  function tambahItem(id) {
    if (!REGISTRI_ITEM[id] || state.dimiliki.includes(id)) return false;
    state.dimiliki.push(id);
    beriTahu();
    return true;
  }
  function equip(id) {
    const def = REGISTRI_ITEM[id];
    if (!def || !state.dimiliki.includes(id)) return false;
    state.equip[def.slot] = id;
    const inst = pastikanInstans(id);
    if (inst && typeof inst.aturNyala === 'function') inst.aturNyala(state.nyala[id] === true);
    beriTahu();
    return true;
  }
  function lepas(slot) {
    const id = state.equip[slot];
    if (!id) return false;
    delete state.equip[slot];
    state.nyala[id] = false;
    if (instans[id]) {
      if (typeof instans[id].aturNyala === 'function') instans[id].aturNyala(false);
      if (instans[id].grup) {
        instans[id].grup.visible = false;
        if (scene && typeof scene.add === 'function') scene.add(instans[id].grup);
      }
    }
    beriTahu();
    return true;
  }
  function aturNyala(id, v) {
    if (!apakahEquip(id)) return false;
    state.nyala[id] = !!v;
    const inst = instans[id];
    if (inst && typeof inst.aturNyala === 'function') inst.aturNyala(!!v);
    beriTahu();
    return !!v;
  }
  // On/off saja: item yang belum ter-equip dari inventory tidak akan
  // ter-equip otomatis (tombol F/HUD tidak memegang senter dari nol).
  function toggleItem(id) {
    const def = REGISTRI_ITEM[id];
    if (!def) return null;
    if (state.equip[def.slot] !== id) return { equip: false, nyala: false };
    const baru = state.nyala[id] !== true;
    aturNyala(id, baru);
    return { equip: true, nyala: baru };
  }
  function apakahEquip(id) {
    const def = REGISTRI_ITEM[id];
    return !!def && state.equip[def.slot] === id;
  }
  function apakahNyala(id) {
    return apakahEquip(id) && state.nyala[id] === true;
  }

  // Pulihkan equip tersimpan.
  for (const slot of Object.keys(state.equip)) {
    const id = state.equip[slot];
    const inst = pastikanInstans(id);
    if (inst && typeof inst.aturNyala === 'function') inst.aturNyala(state.nyala[id] === true);
  }

  // Posisikan item ter-equip mengikuti pemain jalan kaki.
  // konteks: { pemain, jalanKaki } — arah hadap dari pemain.rotation.y.
  function perbarui(dt, konteks = {}) {
    const pemain = konteks.pemain;
    const tampil = !!(pemain && konteks.jalanKaki);
    for (const slot of Object.keys(state.equip)) {
      const id = state.equip[slot];
      const inst = instans[id];
      if (!inst || !inst.grup) continue;
      inst.grup.visible = tampil;
      if (!tampil) continue;
      if (typeof inst.perbarui === 'function') inst.perbarui(dt, { ...konteks, scene });
    }
  }

  return {
    state,
    tambahItem, equip, lepas, aturNyala, toggleItem,
    apakahEquip, apakahNyala, ambilRingkasan, perbarui,
    saatBerubah(fn) { if (typeof fn === 'function') pendengar.push(fn); }
  };
}

// --- UI inventory (panel + tombol HUD) --------------------------------------
function buatUiInventory(inventory, wadah) {
  if (typeof document === 'undefined' || !wadah) return null;
  const gaya = document.createElement('style');
  gaya.textContent = `
    #hudInventory { position:absolute; left:12px; bottom:12px; z-index:14; display:flex; gap:6px; }
    #hudInventory button { padding:7px 11px; border-radius:999px; border:1px solid rgba(155,231,196,.45);
      background:rgba(17,27,30,.86); color:#f3f7f4; font:700 11.5px system-ui,sans-serif; cursor:pointer; }
    #hudInventory button.aktif { background:rgba(245,166,35,.9); color:#1c1405; border-color:#ffd98e; }
    #panelInventory { position:absolute; left:12px; bottom:52px; z-index:15; width:270px; padding:10px;
      border-radius:12px; border:1px solid rgba(155,231,196,.4); background:rgba(10,20,24,.94);
      color:#effff8; font:600 12px/1.4 system-ui,sans-serif; }
    #panelInventory[hidden] { display:none; }
    #panelInventory h3 { margin:0 0 8px; font-size:12px; letter-spacing:.06em; color:#7df3c2; }
    .barisItemInventory { display:flex; align-items:center; gap:8px; padding:7px 8px; border-radius:8px;
      background:rgba(255,255,255,.06); margin-bottom:6px; }
    .barisItemInventory .ikonItem { font-size:20px; }
    .barisItemInventory .infoItem { flex:1; }
    .barisItemInventory .infoItem small { display:block; opacity:.75; font-weight:500; }
    .barisItemInventory button { padding:5px 9px; border-radius:999px; border:1px solid rgba(155,231,196,.5);
      background:rgba(17,27,30,.9); color:#f3f7f4; font:700 11px system-ui,sans-serif; cursor:pointer; }
    .barisItemInventory button.aktif { background:rgba(245,166,35,.9); color:#1c1405; }`;
  document.head.appendChild(gaya);

  const hud = document.createElement('div');
  hud.id = 'hudInventory';
  const tombolSenter = document.createElement('button');
  tombolSenter.type = 'button';
  const tombolPanel = document.createElement('button');
  tombolPanel.type = 'button';
  tombolPanel.textContent = '🎒 Inventory [I]';
  hud.append(tombolSenter, tombolPanel);

  const panel = document.createElement('div');
  panel.id = 'panelInventory';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Inventory');
  wadah.append(hud, panel);

  function render() {
    const ringkas = inventory.ambilRingkasan();
    const senterNyala = inventory.apakahNyala('senter');
    const senterEquip = inventory.apakahEquip('senter');
    tombolSenter.textContent = senterNyala ? '🔦 Senter NYALA [F]' : (senterEquip ? '🔦 Senter Mati [F]' : '🔦 Senter di Inventory [I]');
    tombolSenter.classList.toggle('aktif', senterNyala);
    tombolSenter.setAttribute('aria-pressed', String(senterNyala));
    panel.innerHTML = '<h3>🎒 INVENTORY</h3>';
    for (const def of ringkas.item) {
      const baris = document.createElement('div');
      baris.className = 'barisItemInventory';
      const terEquip = ringkas.equip[def.slot] === def.id;
      const nyala = terEquip && ringkas.nyala[def.id] === true;
      baris.innerHTML = `<span class="ikonItem">${def.ikon}</span>
        <span class="infoItem">${def.nama}<small>${def.deskripsi || def.tipe}</small></span>`;
      const buatTombol = (teks, aksi, aktif) => {
        const tombol = document.createElement('button');
        tombol.type = 'button';
        tombol.textContent = teks;
        tombol.classList.toggle('aktif', !!aktif);
        tombol.onclick = aksi;
        baris.appendChild(tombol);
      };
      if (!terEquip) {
        buatTombol('Equip', () => inventory.equip(def.id), false);
      } else {
        if (def.bisaNyala) buatTombol(nyala ? 'Matikan' : 'Nyalakan', () => inventory.toggleItem(def.id), nyala);
        buatTombol('Lepas', () => inventory.lepas(def.slot), false);
      }
      panel.appendChild(baris);
    }
  }
  // HUD senter tidak equip dari nol: belum ter-equip -> buka panel
  // inventory agar pemain menekan Equip di sana; ter-equip -> on/off.
  tombolSenter.onclick = () => {
    if (inventory.apakahEquip('senter')) inventory.toggleItem('senter');
    else if (panel.hidden) { panel.hidden = false; render(); }
  };
  tombolPanel.onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) render(); };
  inventory.saatBerubah(render);
  render();

  return {
    render,
    togglePanel() { panel.hidden = !panel.hidden; if (!panel.hidden) render(); return !panel.hidden; },
    panelTerbuka: () => !panel.hidden
  };
}
