// ============================================================================
// JALUR & AKTIVITAS PENDAKIAN GUNUNG BARAT (sistem/pendakian.js)
// Sebab-akibat jelas:
//  - Pendaki yang MENGIKUTI jalur berpenanda + beristirahat di Pos 1-3
//    staminanya pulih, sampai puncak dengan selamat, lalu turun kembali.
//  - Pendaki yang MENYIMPANG dari jalur / melewatkan istirahat / memaksa
//    naik saat cuaca buruk staminanya terkuras jauh lebih cepat, lalu
//    tersesat/cedera -> memicu misi pencarian Tim SAR (orang_hilang)
//    dengan titik korban & penyebab yang sebenarnya, korban diantar ke RS.
//  - Pemain yang mendaki dipantau HUD: ketinggian, pos terdekat, stamina,
//    peringatan menyimpang dari jalur; istirahat di pos memulihkan stamina.
// Jalur terhubung ke jaringan jalur SAR (kaki_gunung -> Pos 1-3 -> puncak)
// sehingga tim pencari menyisir mengikuti jalur pendakian yang sama.
// ============================================================================

const PENDAKIAN_PUNCAK = { x: -265, z: -265 };
// Titik jalur switchback lereng tenggara: [jarak dari puncak, sudut derajat]
// Sudut 45 = arah tenggara (ke kaki gunung / air terjun), bergantian
// 30-58 derajat membentuk zigzag agar tanjakan tidak terlalu curam.
const PENDAKIAN_TITIK_POLAR = [
  [88, 45], [80, 30], [74, 58], [68, 33], [62, 57], [56, 34], [50, 56],
  [44, 35], [38, 55], [32, 36], [26, 54], [20, 37], [14, 52], [8, 42], [3, 45]
];
const PENDAKIAN_POS = [
  { indeks: 3, nama: 'Pos 1', ket: 'istirahat & isi air' },
  { indeks: 6, nama: 'Pos 2', ket: 'tenda & api unggun' },
  { indeks: 9, nama: 'Pos 3', ket: 'pos terakhir sebelum puncak' }
];
const JALUR_PENDAKIAN = PENDAKIAN_TITIK_POLAR.map(([r, deg], i) => {
  const a = deg * Math.PI / 180;
  const pos = PENDAKIAN_POS.find(p => p.indeks === i);
  return {
    x: PENDAKIAN_PUNCAK.x + Math.cos(a) * r,
    z: PENDAKIAN_PUNCAK.z + Math.sin(a) * r,
    nama: i === 0 ? 'Gerbang Pendakian' : (i === PENDAKIAN_TITIK_POLAR.length - 1 ? 'Puncak Gunung Barat' : (pos ? pos.nama : `Titik ${i}`)),
    pos: pos || null
  };
});
// Panjang kumulatif jalur (meter) untuk gerak NPC & hitung stamina
const PENDAKIAN_PANJANG = [0];
for (let i = 1; i < JALUR_PENDAKIAN.length; i++) {
  PENDAKIAN_PANJANG.push(PENDAKIAN_PANJANG[i - 1] +
    Math.hypot(JALUR_PENDAKIAN[i].x - JALUR_PENDAKIAN[i - 1].x, JALUR_PENDAKIAN[i].z - JALUR_PENDAKIAN[i - 1].z));
}
const PENDAKIAN_TOTAL = PENDAKIAN_PANJANG[PENDAKIAN_PANJANG.length - 1];

function _pendakianTanah(x, z) {
  if (typeof tinggiTanahNyataPeta === 'function') {
    const h = tinggiTanahNyataPeta(x, z);
    if (Number.isFinite(h)) return h;
  }
  const d = Math.hypot(x - PENDAKIAN_PUNCAK.x, z - PENDAKIAN_PUNCAK.z);
  return Math.max(0.12, 95 * Math.pow(Math.max(0, 1 - d / 160), 1.6));
}
function _pendakianCuacaBuruk(cuaca) {
  return ['hujan', 'badai', 'petir', 'kabut', 'berkabut'].includes(String(cuaca || '').toLowerCase());
}
// Titik di jalur pada jarak s meter dari gerbang
function titikJalurPendakian(s) {
  const ss = Math.max(0, Math.min(PENDAKIAN_TOTAL, s));
  let i = 1;
  while (i < PENDAKIAN_PANJANG.length - 1 && PENDAKIAN_PANJANG[i] < ss) i++;
  const s0 = PENDAKIAN_PANJANG[i - 1], s1 = PENDAKIAN_PANJANG[i];
  const f = s1 > s0 ? (ss - s0) / (s1 - s0) : 0;
  const a = JALUR_PENDAKIAN[i - 1], b = JALUR_PENDAKIAN[i];
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, indeks: i, f };
}
// Jarak titik (x,z) ke garis jalur + jarak s titik terdekatnya
function jarakKeJalurPendakian(x, z) {
  let terbaik = Infinity, sTerbaik = 0;
  for (let i = 1; i < JALUR_PENDAKIAN.length; i++) {
    const a = JALUR_PENDAKIAN[i - 1], b = JALUR_PENDAKIAN[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len2 = dx * dx + dz * dz || 1;
    const f = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
    const px = a.x + dx * f, pz = a.z + dz * f;
    const d = Math.hypot(x - px, z - pz);
    if (d < terbaik) { terbaik = d; sTerbaik = PENDAKIAN_PANJANG[i - 1] + Math.sqrt(len2) * f; }
  }
  return { jarak: terbaik, s: sTerbaik };
}

let _pendakian = null;

function inisialisasiPendakian(THREE, grupDunia, daftarAktor) {
  if (_pendakian || !THREE || !grupDunia) return null;
  const bahan = w => new THREE.MeshLambertMaterial({ color: w });
  const grup = new THREE.Group();
  grup.name = 'jalurPendakian';
  grupDunia.add(grup);
  const kotak = (induk, w, h, d, warna, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bahan(warna));
    m.position.set(x, y, z); induk.add(m); return m;
  };
  const tabungAntara = (induk, a, b, r, warna) => {
    const va = new THREE.Vector3(a.x, a.y, a.z), vb = new THREE.Vector3(b.x, b.y, b.z);
    const panjang = va.distanceTo(vb);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, panjang, 6), bahan(warna));
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
    induk.add(m); return m;
  };
  const papanTeks = (teks, lebar = 3.4, warnaLatar = '#14532d') => {
    const g = new THREE.Group();
    let mat = bahan(0x14532d);
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = warnaLatar; ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 116);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(teks, 256, 66);
      const tex = new THREE.CanvasTexture(c);
      mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    }
    const papan = new THREE.Mesh(new THREE.BoxGeometry(lebar, lebar * 0.25, 0.08), mat);
    g.add(papan);
    return g;
  };

  // ---- Pita setapak tanah mengikuti kontur ----
  {
    const titik = [];
    for (let s = 0; s <= PENDAKIAN_TOTAL; s += 3) titik.push(titikJalurPendakian(s));
    titik.push(titikJalurPendakian(PENDAKIAN_TOTAL));
    const pos = [], idx = [];
    titik.forEach((t, i) => {
      const t2 = titik[Math.min(i + 1, titik.length - 1)], t1 = titik[Math.max(i - 1, 0)];
      let dx = t2.x - t1.x, dz = t2.z - t1.z;
      const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
      const lebar = 1.15;
      for (const sisi of [-1, 1]) {
        const x = t.x + (-dz) * lebar * sisi, z = t.z + dx * lebar * sisi;
        pos.push(x, _pendakianTanah(x, z) + 0.07, z);
      }
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const pita = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x9a7b52, side: THREE.DoubleSide }));
    pita.userData.jarakLOD = 100000; pita.userData.tanpaCullLOD = true; pita.frustumCulled = false;
    grup.add(pita);
  }

  // ---- Tangga batu di tanjakan curam + tali pengaman sisi luar ----
  const tiangTali = [];
  for (let s = 4; s < PENDAKIAN_TOTAL - 2; s += 4) {
    const t = titikJalurPendakian(s), t2 = titikJalurPendakian(s + 4);
    const y = _pendakianTanah(t.x, t.z), y2 = _pendakianTanah(t2.x, t2.z);
    if (y2 - y > 1.1) { // curam: anak tangga batu
      const anak = kotak(grup, 2.0, 0.28, 0.9, 0x8d8a82, t.x, y + 0.14, t.z);
      anak.rotation.y = Math.atan2(t2.x - t.x, t2.z - t.z);
    }
  }
  for (let s = 0; s <= PENDAKIAN_TOTAL; s += 12) {
    const t = titikJalurPendakian(s), t2 = titikJalurPendakian(Math.min(PENDAKIAN_TOTAL, s + 6));
    let dx = t2.x - t.x, dz = t2.z - t.z;
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    // Sisi luar = menjauhi puncak (sisi jurang)
    let nx = -dz, nz = dx;
    if ((t.x + nx - PENDAKIAN_PUNCAK.x) ** 2 + (t.z + nz - PENDAKIAN_PUNCAK.z) ** 2 <
        (t.x - PENDAKIAN_PUNCAK.x) ** 2 + (t.z - PENDAKIAN_PUNCAK.z) ** 2) { nx = -nx; nz = -nz; }
    const x = t.x + nx * 1.5, z = t.z + nz * 1.5, y = _pendakianTanah(x, z);
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.05, 6), bahan(0x6b4a31));
    tiang.position.set(x, y + 0.52, z); grup.add(tiang);
    kotak(grup, 0.2, 0.12, 0.2, 0xfacc15, x, y + 1.08, z); // penanda kuning di ujung tiang
    tiangTali.push({ x, y: y + 0.98, z });
  }
  for (let i = 1; i < tiangTali.length; i++) {
    const a = tiangTali[i - 1], b = tiangTali[i];
    const tengah = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 0.16, z: (a.z + b.z) / 2 };
    tabungAntara(grup, a, tengah, 0.035, 0xdc2626);
    tabungAntara(grup, tengah, b, 0.035, 0xdc2626);
  }

  // ---- Penanda titik & papan arah tiap simpul ----
  JALUR_PENDAKIAN.forEach((t, i) => {
    const y = _pendakianTanah(t.x, t.z);
    const berikut = JALUR_PENDAKIAN[Math.min(i + 1, JALUR_PENDAKIAN.length - 1)];
    const hadap = Math.atan2(berikut.x - t.x, berikut.z - t.z);
    if (t.pos || i === 0 || i === JALUR_PENDAKIAN.length - 1) return; // pos/gerbang/puncak dibangun khusus
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 6), bahan(0x6b4a31));
    tiang.position.set(t.x + 1.6, _pendakianTanah(t.x + 1.6, t.z) + 0.75, t.z);
    grup.add(tiang);
    const papan = papanTeks(i < 6 ? 'PUNCAK ↑' : (i < 11 ? 'PUNCAK ↑↑' : 'PUNCAK ↑↑↑'), 1.7);
    papan.position.set(t.x + 1.6, _pendakianTanah(t.x + 1.6, t.z) + 1.55, t.z);
    papan.rotation.y = hadap;
    grup.add(papan);
  });

  // ---- Gerbang pendakian ----
  {
    const t = JALUR_PENDAKIAN[0], y = _pendakianTanah(t.x, t.z);
    const berikut = JALUR_PENDAKIAN[1];
    const hadap = Math.atan2(berikut.x - t.x, berikut.z - t.z);
    const g = new THREE.Group(); g.position.set(t.x, y, t.z); g.rotation.y = hadap; grup.add(g);
    for (const sx of [-2.2, 2.2]) {
      const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.2, 8), bahan(0x6b4a31));
      tiang.position.set(sx, 2.1, 0); g.add(tiang);
      kotak(g, 0.7, 0.5, 0.7, 0x8d8a82, sx, 0.25, 0);
    }
    kotak(g, 5.6, 0.35, 0.5, 0x7c5636, 0, 4.25, 0);
    const papan = papanTeks('GERBANG PENDAKIAN', 4.6);
    papan.position.set(0, 3.55, 0.1); g.add(papan);
    const papan2 = papanTeks('IKUTI JALUR • ISTIRAHAT DI POS', 4.2, '#7c2d12');
    papan2.position.set(3.4, 1.5, 0.6); papan2.rotation.y = 0.3; g.add(papan2);
    kotak(g, 0.12, 1.5, 0.12, 0x6b4a31, 3.4, 0.75, 0.6);
  }

  // ---- Area parkir datar titik jalan setapak kaki gunung ----
  // Mobil SAR hanya sampai titik setapak ini (-132,-176) dan parkir level;
  // sesudahnya tim berjalan kaki menyusuri setapak ke gerbang pendakian.
  {
    const px = -132, pz = -176, py = _pendakianTanah(px, pz);
    const pelataran = kotak(grup, 13, 1.8, 9, 0x6b7280, px, py - 0.9, pz); // permukaan atas rata di py, rok tebal menutup lereng
    pelataran.userData.jarakLOD = 100000; pelataran.userData.tanpaCullLOD = true;
    for (const sx of [-4.2, 0, 4.2]) kotak(grup, 0.18, 0.04, 7.6, 0xfacc15, px + sx, py + 0.02, pz); // marka petak
    kotak(grup, 12.6, 0.04, 0.18, 0xffffff, px, py + 0.02, pz - 4.2);
    kotak(grup, 12.6, 0.04, 0.18, 0xffffff, px, py + 0.02, pz + 4.2);
    const papan = papanTeks('PARKIR MOBIL SAR • TITIK SETAPAK', 5.2, '#7c2d12');
    papan.position.set(px + 5.6, py + 2.1, pz - 3.4); papan.rotation.y = -0.6; grup.add(papan);
    kotak(grup, 0.12, 2.1, 0.12, 0x6b4a31, px + 5.6, py + 1.05, pz - 3.4);
  }

  // ---- Pos 1-3: platform, shelter, tenda, api unggun, bangku log ----
  const apiPos = [];
  for (const p of PENDAKIAN_POS) {
    const t = JALUR_PENDAKIAN[p.indeks], y = _pendakianTanah(t.x, t.z);
    const g = new THREE.Group(); g.position.set(t.x, y, t.z); grup.add(g);
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.35, 18), bahan(0xa08b6d));
    platform.position.y = 0.1; g.add(platform);
    // Shelter beratap
    for (const [sx, sz] of [[-2.4, -3.4], [2.4, -3.4], [-2.4, -0.6], [2.4, -0.6]]) {
      const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 6), bahan(0x6b4a31));
      tiang.position.set(sx, 1.3, sz); g.add(tiang);
    }
    const atap = kotak(g, 5.8, 0.16, 3.8, 0x14532d, 0, 2.75, -2.0);
    atap.rotation.x = 0.12;
    kotak(g, 4.6, 0.14, 0.7, 0x7c5636, 0, 0.75, -3.1); // bangku shelter
    const papan = papanTeks(`${p.nama.toUpperCase()} • ${p.ket}`, 4.4);
    papan.position.set(0, 2.25, -0.45); g.add(papan);
    // Tenda + api unggun dari properti yang ada bila tersedia
    let api = null;
    if (typeof buatProperti === 'function') {
      buatProperti('tenda', THREE, grup, { x: t.x + 3.6, y: _pendakianTanah(t.x + 3.6, t.z + 2.2), z: t.z + 2.2, warna: p.indeks === 3 ? 0xdc2626 : (p.indeks === 6 ? 0xf59e0b : 0x2563eb), putarY: -0.7, tanpaLOD: true });
      api = buatProperti('apiUnggun', THREE, grup, { x: t.x - 2.8, y: _pendakianTanah(t.x - 2.8, t.z + 2.4), z: t.z + 2.4, tanpaLOD: true });
    }
    if (!api) {
      const kerucut = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 7),
        new THREE.MeshBasicMaterial({ color: 0xff8a1f }));
      kerucut.position.set(-2.8, 0.8, 2.4); g.add(kerucut);
      api = kerucut;
    }
    apiPos.push(api);
    for (const s of [-1, 1]) { // bangku log mengelilingi api
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 8), bahan(0x7c5636));
      log.position.set(-2.8 + s * 1.7, 0.35, 2.4); log.rotation.z = Math.PI / 2; log.rotation.y = s * 0.4;
      g.add(log);
    }
  }

  // ---- Puncak: platform pandang, bendera berkibar, teropong, papan ----
  let bendera = null;
  {
    const t = JALUR_PENDAKIAN[JALUR_PENDAKIAN.length - 1], y = _pendakianTanah(t.x, t.z);
    const g = new THREE.Group(); g.position.set(t.x, y, t.z); grup.add(g);
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.4, 18), bahan(0x8d8a82));
    platform.position.y = 0.12; g.add(platform);
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 8), bahan(0xd8dee4));
    tiang.position.set(0, 2.6, 0); g.add(tiang);
    bendera = new THREE.Group(); bendera.position.set(0, 4.75, 0); g.add(bendera);
    kotak(bendera, 1.9, 0.55, 0.05, 0xdc2626, 0.98, 0.14, 0);   // merah
    kotak(bendera, 1.9, 0.55, 0.05, 0xffffff, 0.98, -0.42, 0);  // putih
    const papan = papanTeks('PUNCAK GUNUNG BARAT', 4.2, '#7c2d12');
    papan.position.set(0, 1.5, 2.6); g.add(papan);
    kotak(g, 0.12, 1.5, 0.12, 0x6b4a31, -1.4, 0.75, 2.6);
    kotak(g, 0.12, 1.5, 0.12, 0x6b4a31, 1.4, 0.75, 2.6);
    // Teropong pandang menghadap kota (tenggara)
    const kaki = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.25, 8), bahan(0x374151));
    kaki.position.set(2.6, 0.85, 2.2); g.add(kaki);
    const tabung = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.95, 10), bahan(0x1f2937));
    tabung.position.set(2.6, 1.62, 2.2); tabung.rotation.x = Math.PI / 2 - 0.18; tabung.rotation.y = Math.PI / 4;
    g.add(tabung);
  }

  // ---- Pendaki NPC ----
  const pendaki = [];
  if (typeof buatKarakter === 'function' && typeof DAFTAR_TOKOH !== 'undefined') {
    const dtPendaki = DAFTAR_TOKOH.find(t => t.nama === 'Pendaki');
    if (dtPendaki) {
      const skala = typeof skalaProporsionalPeta === 'function' ? skalaProporsionalPeta(dtPendaki.tinggi || 1.05) : 0.72;
      const profil = [
        { nama: 'Pendaki Aman', warnaJaket: 0x16a34a, perilaku: 'aman', jedaAwal: 2 },
        { nama: 'Pendaki Nekat', warnaJaket: 0xdc2626, perilaku: 'nekat', jedaAwal: 26 },
        { nama: 'Pendaki Santai', warnaJaket: 0x2563eb, perilaku: 'aman', jedaAwal: 70 }
      ];
      for (const pr of profil) {
        const ak = buatKarakter(THREE, { ...dtPendaki, lambai: false });
        ak.scale.setScalar(skala);
        ak.userData.nama = pr.nama;
        ak.userData.namaTokoh = 'Pendaki';
        // Ransel + tongkat pendaki terlihat
        const s = ak.userData.sendi;
        if (s && s.badan) {
          kotak(s.badan, 0.52, 0.66, 0.28, pr.warnaJaket, 0, 0.22, -0.38);
          kotak(s.badan, 0.4, 0.18, 0.3, 0xfacc15, 0, 0.62, -0.38);
        }
        const t0 = JALUR_PENDAKIAN[0];
        ak.position.set(t0.x + 2, _pendakianTanah(t0.x + 2, t0.z + 2), t0.z + 2);
        grupDunia.add(ak);
        if (Array.isArray(daftarAktor)) daftarAktor.push(ak);
        pendaki.push({
          aktor: ak, ...pr, fase: 'menunggu', s: 0, arah: 1, stamina: 100,
          timer: pr.jedaAwal, posBerikut: 0, menyimpang: 0, sebab: null,
          titikSesat: null, sarDipicu: false, totalSelesai: 0
        });
      }
    }
  }

  let hud = null;
  if (typeof document !== 'undefined' && document.body) {
    hud = document.createElement('div');
    hud.id = 'hudPendakian';
    hud.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:126px;z-index:40;' +
      'background:rgba(20,83,45,.92);color:#fff;padding:7px 16px;border-radius:999px;' +
      'font:600 13px system-ui,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35);display:none';
    document.body.appendChild(hud);
  }

  _pendakian = {
    THREE, grup, pendaki, bendera, apiPos, hud, waktu: 0,
    pemain: { aktif: false, stamina: 100, sTerjauh: 0, diLuarJalur: 0, puncakDicapai: false, cooldownSar: 0, pesan: '', pesanTimer: 0 },
    kejadianTerakhir: null
  };
  return _pendakian;
}

function _pendakianHud(teks) {
  if (!_pendakian || !_pendakian.hud) return;
  if (!teks) { _pendakian.hud.style.display = 'none'; return; }
  _pendakian.hud.style.display = 'block';
  _pendakian.hud.textContent = teks;
}
function _pendakianAnim(aktor, gerak, waktu) {
  if (aktor && typeof animasikan === 'function') {
    aktor.userData._gerakAktif = gerak;
    animasikan(aktor, gerak, waktu);
  }
}
function _pendakianGerakKe(p, tx, tz, kecepatan, dt) {
  const ak = p.aktor;
  const dx = tx - ak.position.x, dz = tz - ak.position.z;
  const jarak = Math.hypot(dx, dz);
  if (jarak < 0.4) return true;
  const langkah = Math.min(jarak, kecepatan * dt);
  ak.position.x += dx / jarak * langkah;
  ak.position.z += dz / jarak * langkah;
  ak.position.y = _pendakianTanah(ak.position.x, ak.position.z);
  ak.rotation.y = Math.atan2(dx, dz);
  return jarak - langkah < 0.4;
}

// Picu misi pencarian SAR dengan titik & penyebab sebenarnya.
// Bila SAR sibuk, laporan mengantre di tim_sar.js dan dimulai saat siaga.
function _pendakianPicuSar(x, z, sebab, nama) {
  const info = { x, z, sebab, nama: nama || 'Pendaki' };
  if (typeof picuMisiSarPendaki === 'function') return picuMisiSarPendaki(info);
  return false;
}

function _pendakianMulaiNaik(p) {
  p.fase = 'naik'; p.s = 0; p.arah = 1; p.stamina = 100; p.posBerikut = 0;
  p.menyimpang = 0; p.sebab = null; p.titikSesat = null; p.sarDipicu = false;
  p.aktor.visible = true;
}

function _pendakianPerbaruiNpc(p, dt, waktu, cuacaBuruk) {
  const ak = p.aktor;
  if (p.fase === 'menunggu') {
    _pendakianAnim(ak, 'diam', waktu);
    p.timer -= dt;
    if (p.timer <= 0) _pendakianMulaiNaik(p);
    return;
  }

  if (p.fase === 'tersesat') {
    // Duduk cedera + melambai minta tolong bergantian, menunggu SAR
    _pendakianAnim(ak, Math.sin(waktu * 0.7) > 0 ? 'lambai' : 'duduk_santai', waktu);
    if (!p.sarDipicu) {
      p.sarDipicu = _pendakianPicuSar(ak.position.x, ak.position.z, p.sebab, p.nama);
      _pendakian.kejadianTerakhir = { nama: p.nama, sebab: p.sebab, x: ak.position.x, z: ak.position.z };
    }
    // SAR menemukan & mengevakuasi: aktor SAR mengambil alih sebagai korban.
    // Setelah misi SAR selesai, pendaki pulih dan kembali menunggu di gerbang.
    const sarAktif = typeof apakahMisiSarAktif === 'function' && apakahMisiSarAktif();
    if (sarAktif) ak.visible = false;
    else if (!ak.visible) {
      const t0 = JALUR_PENDAKIAN[0];
      ak.position.set(t0.x + 2, _pendakianTanah(t0.x + 2, t0.z + 2), t0.z + 2);
      ak.visible = true;
      p.fase = 'menunggu'; p.timer = 45; p.stamina = 100;
    }
    return;
  }

  if (p.fase === 'istirahat') {
    _pendakianAnim(ak, 'duduk_santai', waktu);
    p.stamina = Math.min(100, p.stamina + dt * 9); // istirahat di pos memulihkan stamina
    p.timer -= dt;
    if (p.timer <= 0 || p.stamina >= 99) {
      // Cuaca buruk + pendaki aman: putar balik dari Pos 2 (sebab-akibat)
      if (cuacaBuruk && p.perilaku === 'aman' && p.posBerikut >= 2 && p.arah === 1) {
        p.arah = -1; p.fase = 'turun';
        _pendakianHud(`🌧️ Cuaca buruk — ${p.nama} putar balik dari ${PENDAKIAN_POS[p.posBerikut - 1].nama} demi keselamatan`);
        _pendakian.pemain.pesanTimer = 6;
      } else {
        p.fase = p.arah === 1 ? 'naik' : 'turun';
      }
    }
    return;
  }

  if (p.fase === 'puncak') {
    _pendakianAnim(ak, 'lambai', waktu);
    p.timer -= dt;
    if (p.timer <= 0) { p.arah = -1; p.fase = 'turun'; p.posBerikut = PENDAKIAN_POS.length - 1; }
    return;
  }

  // ---- naik / turun mengikuti jalur ----
  const kecepatanDasar = p.arah === 1 ? 3.1 : 3.8;
  // Nekat menyimpang setelah Pos 2: keluar jalur memotong lereng
  const sPos2 = PENDAKIAN_PANJANG[PENDAKIAN_POS[1].indeks];
  const sedangMenyimpang = p.perilaku === 'nekat' && p.arah === 1 && p.s > sPos2 + 6;
  let target;
  if (sedangMenyimpang) {
    if (!p.titikSesat) {
      const t = titikJalurPendakian(p.s + 26);
      // Menyimpang 22 m ke sisi luar jalur (menjauhi puncak = lereng curam)
      const dx = t.x - PENDAKIAN_PUNCAK.x, dz = t.z - PENDAKIAN_PUNCAK.z;
      const len = Math.hypot(dx, dz) || 1;
      p.titikSesat = { x: t.x + dx / len * 22, z: t.z + dz / len * 22 };
    }
    target = p.titikSesat;
    p.menyimpang += dt;
  } else {
    target = titikJalurPendakian(p.s + p.arah * 6);
  }

  const ySebelum = ak.position.y;
  const sampaiTarget = _pendakianGerakKe(p, target.x, target.z, kecepatanDasar, dt);
  _pendakianAnim(ak, 'jalan', waktu + p.s * 0.1);
  const naik = Math.max(0, ak.position.y - ySebelum);
  // Kuras stamina: tanjakan + menyimpang dari jalur + cuaca buruk berlipat
  let kuras = dt * (p.arah === 1 ? 1.15 : 0.55) + naik * 0.55;
  if (sedangMenyimpang) kuras *= 3.2;
  if (cuacaBuruk) kuras *= 1.9;
  p.stamina -= kuras;

  if (!sedangMenyimpang) {
    p.s += p.arah * kecepatanDasar * dt;
    // Sampai pos berikutnya -> istirahat (nekat melewatkan Pos 2!)
    const posTujuan = p.arah === 1 ? PENDAKIAN_POS[p.posBerikut] : PENDAKIAN_POS[p.posBerikut];
    if (posTujuan) {
      const sPos = PENDAKIAN_PANJANG[posTujuan.indeks];
      const lewat = p.arah === 1 ? p.s >= sPos : p.s <= sPos;
      if (lewat) {
        const lewati = p.perilaku === 'nekat' && p.arah === 1 && posTujuan.nama === 'Pos 2';
        p.posBerikut += p.arah;
        if (!lewati) {
          p.fase = 'istirahat';
          p.timer = cuacaBuruk ? 14 : 8;
          return;
        }
        p.stamina -= 12; // melewatkan istirahat: stamina langsung terkuras
      }
    }
    if (p.arah === 1 && p.s >= PENDAKIAN_TOTAL - 1) {
      p.fase = 'puncak'; p.timer = 10; p.totalSelesai++;
      _pendakianHud(`🏔️ ${p.nama} sampai Puncak Gunung Barat dengan selamat (stamina ${Math.round(p.stamina)}%)`);
      _pendakian.pemain.pesanTimer = 6;
      return;
    }
    if (p.arah === -1 && p.s <= 0) {
      p.fase = 'menunggu'; p.timer = 30; p.totalSelesai++;
      return;
    }
  }

  // ---- Sebab-akibat: stamina habis / tersesat -> cedera -> misi SAR ----
  if (p.stamina <= 0 || (sedangMenyimpang && sampaiTarget)) {
    p.stamina = Math.max(0, p.stamina);
    p.fase = 'tersesat';
    p.sebab = sedangMenyimpang
      ? `menyimpang dari jalur pendakian${cuacaBuruk ? ' saat cuaca buruk' : ''} dan melewatkan istirahat di Pos 2`
      : `kelelahan (stamina habis)${cuacaBuruk ? ' akibat cuaca buruk' : ''} di jalur pendakian`;
    _pendakianHud(`🆘 ${p.nama} tersesat/cedera karena ${p.sebab} — Tim SAR dipanggil!`);
    _pendakian.pemain.pesanTimer = 8;
  }
}

function _pendakianPerbaruiPemain(dt, cuacaBuruk, pemain) {
  const st = _pendakian.pemain;
  st.cooldownSar = Math.max(0, st.cooldownSar - dt);
  st.pesanTimer = Math.max(0, st.pesanTimer - dt);
  if (!pemain || !pemain.position) return null;
  const px = pemain.position.x, pz = pemain.position.z;
  const { jarak, s } = jarakKeJalurPendakian(px, pz);
  const diGunung = Math.hypot(px - PENDAKIAN_PUNCAK.x, pz - PENDAKIAN_PUNCAK.z) < 105;
  const diJalur = jarak < 7;
  if (!diGunung && !st.aktif) return null;
  if (diJalur && s > 2) st.aktif = true;
  if (!st.aktif) return null;

  const posTerdekat = PENDAKIAN_POS
    .map(p => ({ ...p, s: PENDAKIAN_PANJANG[p.indeks] }))
    .sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s))[0];
  const dekatPos = Math.abs(posTerdekat.s - s) < 9 && diJalur;
  const ketinggian = Math.round(pemain.position.y);

  if (dekatPos) {
    st.stamina = Math.min(100, st.stamina + dt * 8);
    st.diLuarJalur = 0;
  } else if (diJalur) {
    st.diLuarJalur = 0;
    const menanjak = s > st.sTerjauh;
    st.stamina -= dt * (menanjak ? 0.85 : 0.35) * (cuacaBuruk ? 1.9 : 1);
  } else {
    // Menyimpang dari jalur berpenanda: stamina terkuras cepat + peringatan
    st.diLuarJalur += dt;
    st.stamina -= dt * 2.6 * (cuacaBuruk ? 1.9 : 1);
  }
  st.sTerjauh = Math.max(st.sTerjauh, s);
  st.stamina = Math.max(0, Math.min(100, st.stamina));

  if (s >= PENDAKIAN_TOTAL - 6 && diJalur && !st.puncakDicapai) {
    st.puncakDicapai = true;
    st.pesan = `🏔️ Kamu sampai Puncak Gunung Barat! Ketinggian ${ketinggian} m — turun ikuti jalur & istirahat di pos`;
    st.pesanTimer = 8;
  }
  if (s < 4 && diJalur && st.sTerjauh > 40) {
    // Turun kembali ke gerbang dengan selamat: pendakian selesai
    st.aktif = false; st.sTerjauh = 0; st.puncakDicapai = false; st.stamina = 100;
    _pendakianHud('✅ Pendakian selesai — kamu turun dengan selamat mengikuti jalur');
    st.pesanTimer = 6;
    return { selesai: true };
  }

  const batasSesat = cuacaBuruk ? 22 : 45;
  if ((st.stamina <= 0 || st.diLuarJalur > batasSesat) && st.cooldownSar <= 0) {
    const sebab = st.diLuarJalur > batasSesat
      ? `menyimpang dari jalur pendakian${cuacaBuruk ? ' saat cuaca buruk' : ''}`
      : `kelelahan (stamina habis)${cuacaBuruk ? ' akibat cuaca buruk' : ''} dan tidak beristirahat di pos`;
    _pendakianPicuSar(px, pz, sebab, 'Kamu (pemain)');
    st.cooldownSar = 180;
    st.stamina = 35; // ditolong SAR, stamina pulih sebagian
    st.diLuarJalur = 0;
    st.pesan = `🆘 Kamu tersesat/cedera karena ${sebab} — Tim SAR berangkat mencarimu!`;
    st.pesanTimer = 10;
  }

  if (st.pesanTimer > 0 && st.pesan) { _pendakianHud(st.pesan); return { aktif: true }; }
  const statusJalur = diJalur ? 'di jalur ✅' : `⚠️ MENYIMPANG ${Math.round(jarak)} m dari jalur!`;
  const statusPos = dekatPos ? ` • istirahat di ${posTerdekat.nama} (stamina pulih)` : ` • pos terdekat ${posTerdekat.nama}`;
  _pendakianHud(`🥾 Pendakian Gunung Barat • ketinggian ${ketinggian} m • stamina ${Math.round(st.stamina)}% • ${statusJalur}${statusPos}${cuacaBuruk ? ' • 🌧️ cuaca buruk' : ''}`);
  return { aktif: true, stamina: st.stamina, s, jarakJalur: jarak };
}

function perbaruiPendakian(dt = 0.016, opsi = {}) {
  if (!_pendakian) return null;
  const waktu = Number.isFinite(opsi.waktu) ? opsi.waktu : (_pendakian.waktu += dt);
  _pendakian.waktu = waktu;
  const cuacaBuruk = _pendakianCuacaBuruk(opsi.cuaca);
  // Bendera puncak berkibar + api pos berdenyut
  if (_pendakian.bendera) {
    _pendakian.bendera.rotation.y = Math.sin(waktu * 1.8) * 0.28;
    _pendakian.bendera.scale.x = 1 + Math.sin(waktu * 5.2) * 0.05;
  }
  for (const api of _pendakian.apiPos) {
    const u = api && api.userData && api.userData.apiUnggun;
    if (u && typeof u.perbarui === 'function') u.perbarui(dt, { waktu, hujan: cuacaBuruk });
    else if (api && api.scale) api.scale.setScalar(1 + Math.sin(waktu * 7) * 0.12);
  }
  for (const p of _pendakian.pendaki) _pendakianPerbaruiNpc(p, dt, waktu, cuacaBuruk);
  const hasilPemain = _pendakianPerbaruiPemain(dt, cuacaBuruk, opsi.pemain);
  if (!hasilPemain && _pendakian.pemain.pesanTimer <= 0) _pendakianHud(null);
  return {
    pendaki: _pendakian.pendaki.map(p => ({ nama: p.nama, fase: p.fase, stamina: Math.round(p.stamina), s: Math.round(p.s), sebab: p.sebab })),
    pemain: hasilPemain,
    kejadianTerakhir: _pendakian.kejadianTerakhir
  };
}
function bersihkanPendakian() { _pendakian = null; }
