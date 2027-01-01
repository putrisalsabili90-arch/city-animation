#!/usr/bin/env python3
"""Gambar ulang Motor Cub C70 sebagai GLB procedural.

Geometri digambar sendiri dari pengukuran docs/analisis-c70.md dan foto
referensi user (lathe, loft profil, extrude, tube kurva, torus, ellipsoid).
Tidak ada vertex/mesh yang disalin dari file glTF referensi.

Koordinat: meter, X lebar, Y atas, Z depan (+Z = depan motor), tanah y=0.
Target bbox: panjang 1,88 m, lebar spion 0,71 m, tinggi spion 1,19 m.
Jalankan: python3 tools/buat_cub_glb.py
"""
import json
import math
import struct
import sys
from pathlib import Path

# ---------------------------------------------------------------- vektor ---
def vadd(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def vsub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def vmul(a, s): return (a[0] * s, a[1] * s, a[2] * s)
def vdot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def vcross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0])
def vlen(a): return math.sqrt(max(vdot(a, a), 1e-18))
def vnorm(a):
    l = vlen(a)
    return (a[0] / l, a[1] / l, a[2] / l)
def vlerp(a, b, t): return vadd(a, vmul(vsub(b, a), t))

def kerangka(sumbu):
    """Dua vektor tegak lurus terhadap sumbu (untuk cincin/lathe/tube)."""
    a = vnorm(sumbu)
    bantu = (0.0, 1.0, 0.0) if abs(a[1]) < 0.9 else (1.0, 0.0, 0.0)
    u = vnorm(vcross(bantu, a))
    v = vcross(a, u)
    return u, v

# ---------------------------------------------------------------- material -
def srgb_ke_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def warna(hexcode):
    r = ((hexcode >> 16) & 255) / 255.0
    g = ((hexcode >> 8) & 255) / 255.0
    b = (hexcode & 255) / 255.0
    return [srgb_ke_linear(r), srgb_ke_linear(g), srgb_ke_linear(b), 1.0]

# nama: (hex, metallic, roughness, emissive_hex, double_sided)
MATERIAL = {
    "Bodi":            (0xc1272d, 0.15, 0.32, 0x000000, False),
    "Krem":            (0xf2ead6, 0.05, 0.42, 0x000000, False),
    "Hitam":           (0x1d2025, 0.00, 0.72, 0x000000, False),
    "KaretBan":        (0x15181d, 0.00, 0.92, 0x000000, False),
    "Chrome":          (0xd8dee6, 0.95, 0.16, 0x000000, False),
    "SilverMesin":     (0xb9c0c8, 0.85, 0.38, 0x000000, False),
    "AbuGelap":        (0x39414c, 0.55, 0.55, 0x000000, False),
    "KacaLampu":       (0xfff6d8, 0.10, 0.18, 0x8a7134, False),
    "OranyeSein":      (0xf59e0b, 0.05, 0.35, 0xb45309, False),
    "MerahLampuBelakang": (0xdc2626, 0.05, 0.30, 0x3b080d, False),
    "KacaSpion":       (0xdbeafe, 0.90, 0.08, 0x000000, False),
    "PlatNomor":       (0x111418, 0.20, 0.60, 0x000000, True),
}

# ---------------------------------------------------------------- mesh -----
class Mesh:
    """Satu mesh glTF: primitif per material, vertex digabung."""
    def __init__(self, nama):
        self.nama = nama
        self.primitif = {}   # material -> [posisi, normal, uv, indeks]

    def _slot(self, material):
        if material not in self.primitif:
            self.primitif[material] = ([], [], [], [])
        return self.primitif[material]

    def tambah(self, material, posisi, indeks, uv=None, grup_halus=0):
        """Tambah geometri; normal dihitung halus per grup (weld posisi)."""
        pos, nor, uvs, idx = self._slot(material)
        dasar = len(pos) // 3
        # normal wajah terakumulasi ke vertex yang berimpit dalam grup sama
        kunci = {}
        peta = []
        for i in range(len(posisi) // 3):
            p = (posisi[i * 3], posisi[i * 3 + 1], posisi[i * 3 + 2])
            k = (grup_halus, round(p[0], 5), round(p[1], 5), round(p[2], 5))
            if k not in kunci:
                kunci[k] = len(peta)
                peta.append([p, [0.0, 0.0, 0.0]])
            peta[kunci[k]][1]  # noqa - akumulasi di bawah
        akum = [[0.0, 0.0, 0.0] for _ in peta]
        for t in range(0, len(indeks), 3):
            ia, ib, ic = indeks[t], indeks[t + 1], indeks[t + 2]
            pa = posisi[ia * 3:ia * 3 + 3]
            pb = posisi[ib * 3:ib * 3 + 3]
            pc = posisi[ic * 3:ic * 3 + 3]
            n = vcross(vsub(pb, pa), vsub(pc, pa))
            for ii in (ia, ib, ic):
                p = (posisi[ii * 3], posisi[ii * 3 + 1], posisi[ii * 3 + 2])
                k = (grup_halus, round(p[0], 5), round(p[1], 5), round(p[2], 5))
                a = akum[kunci[k]]
                a[0] += n[0]; a[1] += n[1]; a[2] += n[2]
        for i in range(len(posisi) // 3):
            p = (posisi[i * 3], posisi[i * 3 + 1], posisi[i * 3 + 2])
            k = (grup_halus, round(p[0], 5), round(p[1], 5), round(p[2], 5))
            n = vnorm(tuple(akum[kunci[k]]))
            pos.extend(p)
            nor.extend(n)
            if uv:
                uvs.extend(uv[i * 2:i * 2 + 2])
            else:
                uvs.extend((p[0] * 2.0 + 0.5, p[1] * 2.0))
        idx.extend(dasar + i for i in indeks)

class Node:
    def __init__(self, nama, translasi=(0, 0, 0), mesh=None):
        self.nama = nama
        self.translasi = translasi
        self.mesh = mesh
        self.anak = []

    def tambah_anak(self, node):
        self.anak.append(node)
        return node

_grup = [0]
def grup_baru():
    _grup[0] += 1
    return _grup[0]

# ------------------------------------------------------------- primitif ----
def cincin_titik(pusat, u, v, radius, segmen, fase=0.0):
    titik = []
    for i in range(segmen):
        a = fase + i * 2 * math.pi / segmen
        titik.append(vadd(pusat, vadd(vmul(u, math.cos(a) * radius),
                                      vmul(v, math.sin(a) * radius))))
    return titik

def loft_cincin(mesh, material, cincin, tutup_awal=True, tutup_akhir=True):
    """Sambung daftar cincin (list titik sama panjang) jadi permukaan."""
    seg = len(cincin[0])
    posisi = []
    for c in cincin:
        for p in c:
            posisi.extend(p)
    indeks = []
    for r in range(len(cincin) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            a, b = r * seg + i, r * seg + j
            c, d = (r + 1) * seg + i, (r + 1) * seg + j
            indeks.extend((a, b, c, b, d, c))
    def tutup(r, balik):
        pusat = tuple(sum(p[k] for p in cincin[r]) / seg for k in range(3))
        ci = len(posisi) // 3
        posisi.extend(pusat)
        for i in range(seg):
            j = (i + 1) % seg
            if balik:
                indeks.extend((ci, r * seg + j, r * seg + i))
            else:
                indeks.extend((ci, r * seg + i, r * seg + j))
    if tutup_awal:
        tutup(0, True)
    if tutup_akhir:
        tutup(len(cincin) - 1, False)
    mesh.tambah(material, posisi, indeks, grup_halus=grup_baru())

def tabung_antara(mesh, material, p1, p2, r1, r2=None, segmen=12, tutup=True):
    if r2 is None:
        r2 = r1
    sumbu = vsub(p2, p1)
    u, v = kerangka(sumbu)
    loft_cincin(mesh, material, [
        cincin_titik(p1, u, v, r1, segmen),
        cincin_titik(p2, u, v, r2, segmen),
    ], tutup, tutup)

def kurva_catmull(titik, sampel_per_segmen=8):
    if len(titik) < 3:
        return list(titik)
    hasil = []
    ext = [titik[0]] + list(titik) + [titik[-1]]
    for i in range(len(ext) - 3):
        p0, p1, p2, p3 = ext[i:i + 4]
        for s in range(sampel_per_segmen):
            t = s / sampel_per_segmen
            t2, t3 = t * t, t * t * t
            hasil.append(tuple(
                0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t +
                       (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
                       (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
                for k in range(3)))
    hasil.append(titik[-1])
    return hasil

def tube_kurva(mesh, material, titik, radius, segmen=10, sampel=8, radius_akhir=None):
    jalur = kurva_catmull(titik, sampel)
    cincin = []
    u = None
    for i, p in enumerate(jalur):
        if i == 0:
            arah = vsub(jalur[1], jalur[0])
        elif i == len(jalur) - 1:
            arah = vsub(jalur[-1], jalur[-2])
        else:
            arah = vsub(jalur[i + 1], jalur[i - 1])
        a = vnorm(arah)
        if u is None:
            u, v = kerangka(a)
        else:
            # transport paralel sederhana agar cincin tidak berputar liar
            u = vnorm(vsub(u, vmul(a, vdot(u, a))))
            v = vcross(a, u)
        t = i / max(len(jalur) - 1, 1)
        r = radius if radius_akhir is None else radius + (radius_akhir - radius) * t
        if callable(radius):
            r = radius(t)
        cincin.append(cincin_titik(p, u, v, r, segmen))
    loft_cincin(mesh, material, cincin)

def lathe(mesh, material, asal, arah, profil, segmen=24, tutup=True):
    """Revolve profil [(jarak_sepanjang_sumbu, radius)] mengelilingi sumbu."""
    a = vnorm(arah)
    u, v = kerangka(a)
    cincin = []
    for jarak, radius in profil:
        pusat = vadd(asal, vmul(a, jarak))
        cincin.append(cincin_titik(pusat, u, v, max(radius, 0.0001), segmen))
    loft_cincin(mesh, material, cincin, tutup, tutup)

def ellipsoid(mesh, material, pusat, jari, seg_u=20, seg_v=14, pangkat=1.0):
    """Bola lonjong; pangkat<1 = superellipsoid (kotak membulat)."""
    posisi, indeks = [], []
    for iv in range(seg_v + 1):
        phi = -math.pi / 2 + iv * math.pi / seg_v
        for iu in range(seg_u):
            th = iu * 2 * math.pi / seg_u
            d = (math.cos(phi) * math.cos(th), math.sin(phi),
                 math.cos(phi) * math.sin(th))
            if pangkat != 1.0:
                d = tuple(math.copysign(abs(c) ** pangkat, c) for c in d)
            posisi.extend((pusat[0] + d[0] * jari[0],
                           pusat[1] + d[1] * jari[1],
                           pusat[2] + d[2] * jari[2]))
    for iv in range(seg_v):
        for iu in range(seg_u):
            j = (iu + 1) % seg_u
            a, b = iv * seg_u + iu, iv * seg_u + j
            c, d = (iv + 1) * seg_u + iu, (iv + 1) * seg_u + j
            indeks.extend((a, c, b, b, c, d))
    mesh.tambah(material, posisi, indeks, grup_halus=grup_baru())

def kotak_bulat(mesh, material, pusat, ukuran, pangkat=0.55):
    ellipsoid(mesh, material, pusat,
              (ukuran[0] / 2, ukuran[1] / 2, ukuran[2] / 2),
              seg_u=14, seg_v=10, pangkat=pangkat)

def loft_z(mesh, material, seksi, segmen=26, pangkat=0.72):
    """Loft penampang superellipse (x,y) sepanjang z.
    seksi: [(z, pusat_y, setengah_lebar, setengah_tinggi)]"""
    cincin = []
    for z, cy, hw, hh in seksi:
        titik = []
        for i in range(segmen):
            a = i * 2 * math.pi / segmen
            cx, sy = math.cos(a), math.sin(a)
            x = hw * math.copysign(abs(cx) ** pangkat, cx)
            y = cy + hh * math.copysign(abs(sy) ** pangkat, sy)
            titik.append((x, y, z))
        cincin.append(titik)
    loft_cincin(mesh, material, cincin)

def extrude_profil_zy(mesh, material, profil, x_pusat, tebal, bevel=0.012):
    """Ekstrusi profil samping [(z,y)] selebar x dengan tepi bevel."""
    lapisan = [(-0.5, bevel), (-0.5 + bevel / max(tebal, 1e-6), 0.0),
               (0.5 - bevel / max(tebal, 1e-6), 0.0), (0.5, bevel)]
    cz = sum(p[0] for p in profil) / len(profil)
    cy = sum(p[1] for p in profil) / len(profil)
    cincin = []
    for fx, susut in lapisan:
        titik = []
        for z, y in profil:
            dz, dy = z - cz, y - cy
            l = math.hypot(dz, dy) or 1.0
            s = max(l - susut, 0.0) / l
            titik.append((x_pusat + fx * tebal, cy + dy * s, cz + dz * s))
        cincin.append(titik)
    # profil tidak tertutup melingkar: sambung manual + tutup ujung x
    n = len(profil)
    posisi = []
    for c in cincin:
        for p in c:
            posisi.extend(p)
    indeks = []
    for r in range(len(cincin) - 1):
        for i in range(n):
            j = (i + 1) % n
            a, b = r * n + i, r * n + j
            c, d = (r + 1) * n + i, (r + 1) * n + j
            indeks.extend((a, c, b, b, c, d))
    for r, balik in ((0, True), (len(cincin) - 1, False)):
        for i in range(1, n - 1):
            if balik:
                indeks.extend((r * n, r * n + i + 1, r * n + i))
            else:
                indeks.extend((r * n, r * n + i, r * n + i + 1))
    mesh.tambah(material, posisi, indeks, grup_halus=grup_baru())

def spakbor(mesh, material, pusat_roda, radius, lebar, tebal,
            sudut_awal, sudut_akhir, arah=1, langkah=22):
    """Band melengkung mengikuti roda; sudut dari vertikal, arah +1 ke depan."""
    cincin = []
    for s in range(langkah + 1):
        a = sudut_awal + (sudut_akhir - sudut_awal) * s / langkah
        titik = []
        # penampang: melintang x dengan mahkota, lalu kembali sisi dalam
        for fx, naik in ((-0.5, 0.0), (-0.25, 0.010), (0.0, 0.014),
                         (0.25, 0.010), (0.5, 0.0),
                         (0.5, -tebal), (0.0, -tebal + 0.008), (-0.5, -tebal)):
            r = radius + naik
            titik.append((fx * lebar,
                          pusat_roda[1] + r * math.cos(a),
                          pusat_roda[2] + arah * r * math.sin(a)))
        cincin.append(titik)
    # sambung sebagai loft terbuka (penampang tertutup 8 titik)
    seg = len(cincin[0])
    posisi = []
    for c in cincin:
        for p in c:
            posisi.extend(p)
    indeks = []
    for r in range(len(cincin) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            a, b = r * seg + i, r * seg + j
            c, d = (r + 1) * seg + i, (r + 1) * seg + j
            indeks.extend((a, c, b, b, c, d))
    mesh.tambah(material, posisi, indeks, grup_halus=grup_baru())

# ------------------------------------------------------------- roda --------
def buat_roda(nama, lebar_ban):
    """Roda jari-jari 36: ban beralur, pelek chrome, hub tromol. Pusat node = as."""
    m = Mesh(nama)
    # Ban: lathe mengelilingi sumbu X, profil tapak berlekuk (alur).
    hw = lebar_ban / 2
    profil = [(-hw, 0.228), (-hw, 0.278), (-hw * 0.80, 0.300),
              (-hw * 0.42, 0.308), (-hw * 0.24, 0.303), (0.0, 0.310),
              (hw * 0.24, 0.303), (hw * 0.42, 0.308),
              (hw * 0.80, 0.300), (hw, 0.278), (hw, 0.228)]
    lathe(m, "KaretBan", (-0.0, 0, 0), (1, 0, 0),
          [(x, r) for x, r in profil], segmen=40, tutup=False)
    # Dinding ban dalam menuju pelek.
    for sx in (-1, 1):
        lathe(m, "KaretBan", (0, 0, 0), (1, 0, 0),
              [(sx * hw, 0.228), (sx * hw * 0.70, 0.222)], segmen=40, tutup=False)
    # Pelek chrome: kanal U melingkar.
    lathe(m, "Chrome", (0, 0, 0), (1, 0, 0),
          [(-0.024, 0.234), (-0.024, 0.220), (-0.010, 0.214),
           (0.010, 0.214), (0.024, 0.220), (0.024, 0.234)], segmen=40, tutup=False)
    # Hub tromol silver + tutup + as.
    tabung_antara(m, "SilverMesin", (-0.038, 0, 0), (0.038, 0, 0),
                  0.058, 0.058, segmen=28)
    for sx in (-1, 1):
        lathe(m, "AbuGelap", (0, 0, 0), (1, 0, 0),
              [(sx * 0.038, 0.058), (sx * 0.045, 0.046),
               (sx * 0.047, 0.024)], segmen=28)
        # Flensa jari-jari.
        tabung_antara(m, "SilverMesin", (sx * 0.030, 0, 0), (sx * 0.038, 0, 0),
                      0.045, 0.045, segmen=24)
    tabung_antara(m, "AbuGelap", (-0.075, 0, 0), (0.075, 0, 0),
                  0.013, 0.013, segmen=10)
    # 36 jari-jari menyilang bergantian dari flensa hub ke pelek.
    for j in range(36):
        a = j * 2 * math.pi / 36
        sx = 1 if j % 2 == 0 else -1
        a_hub = a + sx * 0.42
        p_hub = (sx * 0.034, math.cos(a_hub) * 0.042, math.sin(a_hub) * 0.042)
        p_rim = (-sx * 0.007, math.cos(a) * 0.218, math.sin(a) * 0.218)
        tabung_antara(m, "Chrome", p_hub, p_rim, 0.0029, 0.0029,
                      segmen=5, tutup=False)
    return m

# ------------------------------------------------------------- bodi --------
def buat_bodi():
    """Bodi belakang ramping dari profil samping C70, bukan slab loft.

    Siluet: punggung rendah di bawah jok menurun ke buritan, perut bodi
    terangkat di atas as belakang agar roda belakang terlihat penuh,
    celah step-through kosong antara leg shield dan jok.
    """
    m = Mesh("Bodi")
    # Profil samping (z,y) bodi belakang: lebar hanya 0,23 m.
    extrude_profil_zy(m, "Bodi", [
        (0.06, 0.60), (-0.04, 0.695), (-0.24, 0.72), (-0.50, 0.70),
        (-0.72, 0.66), (-0.87, 0.59), (-0.93, 0.51), (-0.92, 0.44),
        (-0.85, 0.42), (-0.74, 0.50), (-0.60, 0.545), (-0.42, 0.54),
        (-0.22, 0.515), (-0.02, 0.52), (0.05, 0.55),
    ], 0, 0.23, bevel=0.035)
    # Tulang tengah sangat ramping dari bawah jok turun ke dek rendah;
    # menyisakan celah step-through terbuka di depannya.
    extrude_profil_zy(m, "Bodi", [
        (0.10, 0.30), (0.06, 0.48), (-0.02, 0.62), (-0.14, 0.66),
        (-0.20, 0.52), (-0.18, 0.34), (-0.08, 0.27), (0.04, 0.26),
    ], 0, 0.13, bevel=0.025)
    # Panel samping krem kecil pipih mengikuti bodi (bukan ellipsoid bola).
    for sx in (-1, 1):
        extrude_profil_zy(m, "Krem", [
            (-0.18, 0.58), (-0.30, 0.612), (-0.46, 0.605), (-0.55, 0.575),
            (-0.48, 0.552), (-0.30, 0.548), (-0.20, 0.56),
        ], sx * 0.118, 0.014, bevel=0.008)
        # Strip chrome tipis di atas panel.
        tube_kurva(m, "Chrome",
                   [(sx * 0.122, 0.665, -0.10), (sx * 0.126, 0.675, -0.34),
                    (sx * 0.118, 0.64, -0.62)],
                   0.006, segmen=8, sampel=6)
        # Dek kaki datar rendah terlihat jelas di samping tulang tengah.
        kotak_bulat(m, "Hitam", (sx * 0.155, 0.205, 0.08),
                    (0.17, 0.022, 0.34))
        for k in range(5):
            kotak_bulat(m, "AbuGelap", (sx * 0.155, 0.219, -0.04 + k * 0.065),
                        (0.14, 0.008, 0.018))
    # Spakbor belakang tipis rapat roda, menyatu buritan + mudflap kecil.
    spakbor(m, "Bodi", (0, 0.31, -0.62), 0.335, 0.145, 0.016,
            -0.55, 1.72, arah=-1)
    extrude_profil_zy(m, "Hitam",
                      [(-0.905, 0.40), (-0.94, 0.38), (-0.945, 0.24),
                       (-0.92, 0.21), (-0.895, 0.30)],
                      0, 0.11, bevel=0.008)
    # Cover rantai ramping kiri sampai as belakang.
    extrude_profil_zy(m, "Bodi",
                      [(0.02, 0.27), (0.00, 0.35), (-0.16, 0.375),
                       (-0.48, 0.385), (-0.63, 0.365), (-0.66, 0.30),
                       (-0.62, 0.24), (-0.30, 0.215), (-0.04, 0.225)],
                      -0.095, 0.035, bevel=0.012)
    # Tutup tangki chrome kecil di bawah jok depan.
    lathe(m, "Chrome", (0, 0.70, -0.03), (0, 1, 0),
          [(0.0, 0.034), (0.010, 0.036), (0.018, 0.026)], segmen=20)
    return m

def buat_leg_shield():
    """Panel krem TIPIS melengkung miring mengikuti fork, lebar sempit.

    Bukan bola/telur: ketebalan hanya 0,035 m, lebar maks 0,30 m,
    puncak 0,66 m, muka hampir rata dengan tepi melengkung mundur.
    """
    m = Mesh("LegShield")
    # (y, setengah lebar, z muka tengah, tebal)
    seksi = [
        (0.17, 0.082, 0.165, 0.032),
        (0.26, 0.118, 0.230, 0.034),
        (0.38, 0.150, 0.285, 0.036),
        (0.50, 0.148, 0.310, 0.035),
        (0.59, 0.132, 0.305, 0.034),
        (0.65, 0.105, 0.285, 0.032),
        (0.67, 0.078, 0.268, 0.030),
    ]
    nx = 13
    depan, belakang = [], []
    for y, hw, zc, tebal in seksi:
        baris_d, baris_b = [], []
        for i in range(nx):
            fx = -1 + 2 * i / (nx - 1)
            x = fx * hw
            # muka nyaris rata: cembung tengah sangat tipis, tepi mundur
            z_muka = zc + 0.026 * (1 - fx * fx) - 0.060 * abs(fx) ** 2.5
            baris_d.append((x, y, z_muka))
            baris_b.append((x * 0.97, y, z_muka - tebal))
        depan.append(baris_d)
        belakang.append(baris_b)
    posisi, indeks = [], []
    for grid in (depan, belakang):
        for baris in grid:
            for p in baris:
                posisi.extend(p)
    ny = len(seksi)
    def idx(grid_i, r, i):
        return grid_i * ny * nx + r * nx + i
    for r in range(ny - 1):
        for i in range(nx - 1):
            indeks.extend((idx(0, r, i), idx(0, r, i + 1), idx(0, r + 1, i),
                           idx(0, r, i + 1), idx(0, r + 1, i + 1),
                           idx(0, r + 1, i)))
            indeks.extend((idx(1, r, i), idx(1, r + 1, i), idx(1, r, i + 1),
                           idx(1, r, i + 1), idx(1, r + 1, i),
                           idx(1, r + 1, i + 1)))
    keliling = ([(0, i) for i in range(nx)] +
                [(r, nx - 1) for r in range(1, ny)] +
                [(ny - 1, i) for i in range(nx - 2, -1, -1)] +
                [(r, 0) for r in range(ny - 2, 0, -1)])
    for k in range(len(keliling)):
        r1, i1 = keliling[k]
        r2, i2 = keliling[(k + 1) % len(keliling)]
        indeks.extend((idx(0, r1, i1), idx(1, r1, i1), idx(0, r2, i2),
                       idx(0, r2, i2), idx(1, r1, i1), idx(1, r2, i2)))
    m.tambah("Krem", posisi, indeks, grup_halus=grup_baru())
    # Strip tengah berwarna bodi + emblem kecil, mengikuti kemiringan panel.
    tube_kurva(m, "Bodi",
               [(0, 0.24, 0.265), (0, 0.40, 0.312), (0, 0.56, 0.332),
                (0, 0.64, 0.318)],
               0.016, segmen=10, sampel=6)
    ellipsoid(m, "Chrome", (0, 0.575, 0.338), (0.034, 0.044, 0.010),
              seg_u=18, seg_v=12)
    return m

def buat_jok():
    """Jok panjang rendah membulat dari profil samping, lebar 0,24 m."""
    m = Mesh("Jok")
    extrude_profil_zy(m, "Hitam", [
        (0.045, 0.735), (0.02, 0.785), (-0.12, 0.812), (-0.38, 0.818),
        (-0.62, 0.808), (-0.74, 0.782), (-0.775, 0.742), (-0.74, 0.712),
        (-0.50, 0.700), (-0.18, 0.702), (0.01, 0.712),
    ], 0, 0.24, bevel=0.065)
    for sx in (-1, 1):
        tube_kurva(m, "Chrome",
                   [(sx * 0.105, 0.718, 0.0), (sx * 0.122, 0.712, -0.34),
                    (sx * 0.112, 0.718, -0.64), (sx * 0.082, 0.728, -0.755)],
                   0.006, segmen=8, sampel=6)
    return m

def buat_rak_belakang():
    m = Mesh("RakBelakang")
    for dx in (-0.11, -0.055, 0.0, 0.055, 0.11):
        tube_kurva(m, "Chrome",
                   [(dx, 0.785, -0.68), (dx, 0.795, -0.82),
                    (dx, 0.788, -0.925)],
                   0.008, segmen=8, sampel=5)
    for dz in (-0.70, -0.82, -0.92):
        tabung_antara(m, "Chrome", (-0.125, 0.792, dz), (0.125, 0.792, dz),
                      0.008, segmen=8)
    for sx in (-1, 1):
        tabung_antara(m, "Chrome", (sx * 0.11, 0.79, -0.92),
                      (sx * 0.115, 0.68, -0.86), 0.009, segmen=8)
        tabung_antara(m, "Chrome", (sx * 0.11, 0.79, -0.70),
                      (sx * 0.13, 0.70, -0.64), 0.009, segmen=8)
    return m

def buat_lampu_belakang():
    m = Mesh("LampuRem")
    kotak_bulat(m, "Chrome", (0, 0.60, -0.905), (0.11, 0.09, 0.04))
    ellipsoid(m, "MerahLampuBelakang", (0, 0.60, -0.928),
              (0.044, 0.034, 0.020), seg_u=20, seg_v=14)
    return m

def buat_detail_buritan():
    m = Mesh("DetailBuritan")
    for sx in (-1, 1):
        tabung_antara(m, "Chrome", (sx * 0.10, 0.64, -0.88),
                      (sx * 0.185, 0.64, -0.88), 0.009, segmen=8)
        lathe(m, "OranyeSein", (sx * 0.185, 0.64, -0.88), (sx, 0, 0),
              [(0.0, 0.020), (0.018, 0.032), (0.045, 0.030),
               (0.055, 0.012)], segmen=18)
    # Plat nomor miring + bracket.
    tabung_antara(m, "Hitam", (0, 0.60, -0.90), (0, 0.50, -0.93),
                  0.016, segmen=8)
    extrude_profil_zy(m, "PlatNomor",
                      [(-0.918, 0.525), (-0.938, 0.435), (-0.928, 0.425),
                       (-0.908, 0.515)],
                      0, 0.17, bevel=0.004)
    return m

# ------------------------------------------------------------- mesin -------
def buat_mesin():
    m = Mesh("Mesin")
    # Bak mesin / crankcase membulat.
    ellipsoid(m, "SilverMesin", (0, 0.27, -0.03), (0.105, 0.095, 0.145),
              seg_u=20, seg_v=14, pangkat=0.78)
    for sx in (-1, 1):
        lathe(m, "SilverMesin", (sx * 0.09, 0.27, -0.02), (sx, 0, 0),
              [(0.0, 0.080), (0.020, 0.082), (0.036, 0.066),
               (0.044, 0.034)], segmen=26)
        tabung_antara(m, "AbuGelap", (sx * 0.128, 0.27, -0.02),
                      (sx * 0.142, 0.27, -0.02), 0.018, segmen=10)
    # Blok silinder horizontal menghadap depan, miring turun, bersirip.
    pangkal = (0, 0.33, 0.04)
    ujung = (0, 0.265, 0.25)
    tabung_antara(m, "AbuGelap", pangkal, ujung, 0.046, 0.042, segmen=16)
    arah = vnorm(vsub(ujung, pangkal))
    for f in range(7):
        t = 0.12 + f * 0.125
        c = vlerp(pangkal, ujung, t)
        # sirip: pelat kotak membulat tegak lurus sumbu silinder (aproksimasi
        # miring mengikuti sumbu lewat ellipsoid pipih yang diputar manual)
        lebar = 0.170 - f * 0.006
        ellipsoid(m, "AbuGelap", c, (lebar / 2, 0.074, 0.010),
                  seg_u=20, seg_v=12, pangkat=0.55)
    # Kepala silinder + tutup klep silver di ujung depan.
    ellipsoid(m, "SilverMesin", (0, 0.262, 0.268), (0.066, 0.062, 0.046),
              seg_u=18, seg_v=12, pangkat=0.7)
    kotak_bulat(m, "SilverMesin", (0, 0.318, 0.235), (0.105, 0.038, 0.105))
    # Kick starter kanan, pedal persneling kiri, pedal rem kanan.
    tube_kurva(m, "Chrome",
               [(0.145, 0.30, -0.10), (0.20, 0.30, -0.14),
                (0.205, 0.24, -0.22)], 0.011, segmen=8, sampel=5)
    kotak_bulat(m, "Hitam", (0.205, 0.225, -0.255), (0.04, 0.032, 0.11))
    tube_kurva(m, "Chrome",
               [(-0.145, 0.26, 0.0), (-0.20, 0.25, 0.05),
                (-0.205, 0.245, 0.13)], 0.010, segmen=8, sampel=5)
    kotak_bulat(m, "Hitam", (-0.205, 0.24, 0.165), (0.04, 0.03, 0.10))
    tube_kurva(m, "Chrome",
               [(0.145, 0.255, 0.03), (0.20, 0.25, 0.08),
                (0.205, 0.245, 0.15)], 0.010, segmen=8, sampel=5)
    kotak_bulat(m, "Hitam", (0.205, 0.24, 0.185), (0.045, 0.03, 0.09))
    # Footpeg karet kiri-kanan (lebar maks mesin ±0,29).
    for sx in (-1, 1):
        tabung_antara(m, "AbuGelap", (sx * 0.13, 0.24, -0.14),
                      (sx * 0.20, 0.24, -0.14), 0.011, segmen=8)
        tabung_antara(m, "Hitam", (sx * 0.19, 0.24, -0.14),
                      (sx * 0.29, 0.24, -0.14), 0.021, segmen=12)
    return m

def buat_knalpot():
    m = Mesh("Knalpot")
    # Leher chrome melengkung dari kepala silinder turun lalu ke belakang.
    tube_kurva(m, "Chrome",
               [(0.055, 0.265, 0.30), (0.13, 0.20, 0.28),
                (0.155, 0.175, 0.12), (0.16, 0.20, -0.08),
                (0.165, 0.235, -0.28)],
               0.021, segmen=14, sampel=6)
    # Muffler lathe meruncing memanjang ke buritan.
    lathe(m, "Chrome", (0.165, 0.24, -0.26), (0, 0.012, -1),
          [(0.0, 0.020), (0.06, 0.032), (0.20, 0.038), (0.38, 0.036),
           (0.50, 0.032), (0.545, 0.024)], segmen=26)
    lathe(m, "Hitam", (0.165, 0.246, -0.80), (0, 0, -1),
          [(0.0, 0.027), (0.035, 0.024), (0.045, 0.014)], segmen=20)
    # Klem + gantungan muffler.
    tabung_antara(m, "AbuGelap", (0.165, 0.30, -0.62), (0.14, 0.42, -0.60),
                  0.009, segmen=8)
    return m

def buat_lengan_ayun():
    """Node di as roda belakang; geometri lokal relatif as."""
    m = Mesh("LenganAyun")
    for sx in (-1, 1):
        tube_kurva(m, "AbuGelap",
                   [(sx * 0.095, 0.0, 0.0), (sx * 0.10, 0.015, 0.28),
                    (sx * 0.095, 0.03, 0.55)],
                   0.024, segmen=10, sampel=6)
    tabung_antara(m, "AbuGelap", (-0.10, 0.03, 0.55), (0.10, 0.03, 0.55),
                  0.020, segmen=10)
    return m

def buat_pegas_belakang():
    """Node di dudukan atas shock (0, 0.68, -0.52); geometri lokal ke bawah."""
    m = Mesh("PegasBelakang")
    for sx in (-1, 1):
        atas = (sx * 0.145, 0.0, 0.0)
        bawah = (sx * 0.145, -0.335, -0.075)
        tabung_antara(m, "Chrome", atas, bawah, 0.015, 0.013, segmen=10)
        kotak_bulat(m, "Hitam", (sx * 0.145, 0.015, 0.0), (0.05, 0.075, 0.05))
        # Pegas helix tube mengelilingi shock, warna bodi.
        sumbu = vnorm(vsub(bawah, atas))
        u, v = kerangka(sumbu)
        titik = []
        lilitan, langkah = 6, 54
        for i in range(langkah + 1):
            t = i / langkah
            a = t * lilitan * 2 * math.pi
            pusat = vlerp(vadd(atas, vmul(sumbu, 0.045)),
                          vadd(bawah, vmul(sumbu, -0.045)), t)
            titik.append(vadd(pusat, vadd(vmul(u, math.cos(a) * 0.032),
                                          vmul(v, math.sin(a) * 0.032))))
        # tube manual tanpa catmull (titik sudah rapat)
        cincin = []
        for i, p in enumerate(titik):
            arah = vsub(titik[min(i + 1, langkah)], titik[max(i - 1, 0)])
            uu, vv = kerangka(arah)
            cincin.append(cincin_titik(p, uu, vv, 0.0075, 7))
        loft_cincin(m, "Bodi", cincin)
    return m

def buat_standar():
    """Node pivot standar samping (-0.15, 0.26, -0.08)."""
    m = Mesh("Standar")
    tube_kurva(m, "Chrome", [(0, 0, 0), (-0.015, -0.13, 0.01),
                             (-0.03, -0.245, 0.02)],
               0.011, segmen=9, sampel=6)
    kotak_bulat(m, "Hitam", (-0.035, -0.252, 0.025), (0.055, 0.016, 0.07))
    return m

def buat_standar_tengah():
    m = Mesh("StandarTengah")
    for sx in (-1, 1):
        tube_kurva(m, "AbuGelap",
                   [(sx * 0.09, 0.20, -0.16), (sx * 0.10, 0.10, -0.20),
                    (sx * 0.10, 0.02, -0.26)],
                   0.010, segmen=8, sampel=5)
    tabung_antara(m, "AbuGelap", (-0.10, 0.02, -0.26), (0.10, 0.02, -0.26),
                  0.010, segmen=8)
    return m

# ------------------------------------------------------------- kemudi ------
# Node Kemudi berporos di tanah bawah as roda depan (0, 0, 0.64);
# semua geometri anak memakai koordinat lokal (z dunia - 0.64).
def buat_fork_bawah():
    m = Mesh("ForkBawah")
    for sx in (-1, 1):
        # Tabung fork bawah chrome dari as roda naik miring ke belakang.
        tabung_antara(m, "Chrome", (sx * 0.070, 0.31, 0.0),
                      (sx * 0.070, 0.60, -0.165), 0.013, 0.015, segmen=12)
        # Cover fork atas berwarna bodi, meruncing.
        tabung_antara(m, "Bodi", (sx * 0.070, 0.52, -0.12),
                      (sx * 0.068, 0.84, -0.295), 0.034, 0.027, segmen=16)
        # Baut as + dudukan spakbor.
        tabung_antara(m, "AbuGelap", (sx * 0.055, 0.31, 0.0),
                      (sx * 0.090, 0.31, 0.0), 0.016, segmen=10)
        tabung_antara(m, "Chrome", (sx * 0.070, 0.46, -0.085),
                      (sx * 0.070, 0.60, -0.11), 0.006, segmen=7)
    # Segitiga bawah penghubung fork.
    kotak_bulat(m, "AbuGelap", (0, 0.80, -0.28), (0.20, 0.055, 0.09))
    # Spakbor depan melengkung rapat roda, ujung depan turun.
    spakbor(m, "Bodi", (0, 0.31, 0.0), 0.340, 0.135, 0.016,
            -1.28, 0.92, arah=1)
    return m

def buat_kepala_kemudi():
    m = Mesh("KepalaKemudi")
    # Batok kepala membulat berwarna bodi + leher kemudi ke leg shield.
    ellipsoid(m, "Bodi", (0, 0.99, -0.395), (0.068, 0.082, 0.105),
              seg_u=20, seg_v=14, pangkat=0.82)
    tube_kurva(m, "Bodi",
               [(0, 0.90, -0.40), (0, 0.76, -0.36), (0, 0.64, -0.315)],
               0.040, segmen=14, sampel=6, radius_akhir=0.048)
    # Sein depan oranye bertangkai chrome.
    for sx in (-1, 1):
        tabung_antara(m, "Chrome", (sx * 0.10, 0.94, -0.37),
                      (sx * 0.185, 0.94, -0.37), 0.009, segmen=8)
        lathe(m, "OranyeSein", (sx * 0.185, 0.94, -0.37), (sx, 0, 0),
              [(0.0, 0.021), (0.02, 0.033), (0.048, 0.031),
               (0.058, 0.013)], segmen=18)
    # Speedometer bulat chrome miring menghadap pengendara.
    lathe(m, "Chrome", (0, 1.065, -0.415), (0, 0.55, -0.835),
          [(0.0, 0.030), (0.018, 0.047), (0.038, 0.048),
           (0.046, 0.042)], segmen=24)
    lathe(m, "Krem", (0, 1.090, -0.453), (0, 0.55, -0.835),
          [(0.0, 0.040), (0.006, 0.040)], segmen=24)
    # Stang chrome melengkung: tengah maju, grip di ±0,29 (jangkauan pose).
    tube_kurva(m, "Chrome",
               [(-0.295, 1.03, -0.38), (-0.22, 1.04, -0.395),
                (-0.10, 1.05, -0.41), (0, 1.052, -0.415),
                (0.10, 1.05, -0.41), (0.22, 1.04, -0.395),
                (0.295, 1.03, -0.38)],
               0.013, segmen=10, sampel=6)
    for sx in (-1, 1):
        # Riser stang.
        tabung_antara(m, "Chrome", (sx * 0.065, 0.985, -0.40),
                      (sx * 0.075, 1.045, -0.41), 0.013, segmen=9)
        # Grip karet beralur.
        tabung_antara(m, "Hitam", (sx * 0.235, 1.032, -0.383),
                      (sx * 0.345, 1.028, -0.377), 0.022, 0.022, segmen=14)
        for k in range(4):
            x = sx * (0.255 + k * 0.024)
            lathe(m, "AbuGelap", (x, 1.031 - k * 0.001, -0.382 + k * 0.0015),
                  (sx, 0, 0), [(0.0, 0.0235), (0.006, 0.0235)], segmen=14)
        # Rumah saklar + tuas rem chrome di depan grip.
        kotak_bulat(m, "Hitam", (sx * 0.222, 1.035, -0.385),
                    (0.048, 0.042, 0.05))
        tube_kurva(m, "Chrome",
                   [(sx * 0.225, 1.02, -0.355), (sx * 0.28, 1.008, -0.335),
                    (sx * 0.335, 1.005, -0.345)],
                   0.006, segmen=7, sampel=5)
        # Spion bulat chrome bertangkai panjang: puncak 1,19, lebar ±0,355.
        tube_kurva(m, "Chrome",
                   [(sx * 0.205, 1.05, -0.39), (sx * 0.255, 1.10, -0.40),
                    (sx * 0.295, 1.125, -0.40)],
                   0.006, segmen=8, sampel=6)
        lathe(m, "Chrome", (sx * 0.305, 1.13, -0.385), (0, 0, -1),
              [(0.0, 0.018), (0.012, 0.058), (0.024, 0.064),
               (0.030, 0.060)], segmen=26)
        lathe(m, "KacaSpion", (sx * 0.305, 1.13, -0.413), (0, 0, -1),
              [(0.0, 0.056), (0.005, 0.056)], segmen=26)
        # Kabel rem turun mengikuti fork.
        tube_kurva(m, "Hitam",
                   [(sx * 0.21, 1.02, -0.37), (sx * 0.13, 0.88, -0.33),
                    (sx * 0.095, 0.66, -0.20), (sx * 0.09, 0.42, -0.07)],
                   0.005, segmen=7, sampel=6)
    return m

def buat_lampu_depan():
    m = Mesh("LampuDepan")
    # Mangkuk chrome lathe + ring + kaca cembung bulat Ø0,21.
    lathe(m, "Chrome", (0, 1.02, -0.40), (0, 0, 1),
          [(0.0, 0.036), (0.03, 0.066), (0.06, 0.080),
           (0.082, 0.083)], segmen=26)
    lathe(m, "Chrome", (0, 1.02, -0.318), (0, 0, 1),
          [(0.0, 0.083), (0.012, 0.087), (0.022, 0.080)], segmen=26)
    ellipsoid(m, "KacaLampu", (0, 1.02, -0.306), (0.077, 0.077, 0.034),
              seg_u=18, seg_v=14)
    lathe(m, "SilverMesin", (0, 1.02, -0.326), (0, 0, 1),
          [(0.0, 0.024), (0.02, 0.062), (0.032, 0.074)], segmen=28)
    return m

# ------------------------------------------------------------- rakitan -----
def bangun_model():
    root = Node("MotorCub")
    root.tambah_anak(Node("Bodi", mesh=buat_bodi()))
    root.tambah_anak(Node("LegShield", mesh=buat_leg_shield()))
    root.tambah_anak(Node("Jok", mesh=buat_jok()))
    root.tambah_anak(Node("Mesin", mesh=buat_mesin()))
    root.tambah_anak(Node("Knalpot", mesh=buat_knalpot()))
    root.tambah_anak(Node("RakBelakang", mesh=buat_rak_belakang()))
    root.tambah_anak(Node("LampuRem", mesh=buat_lampu_belakang()))
    root.tambah_anak(Node("DetailBuritan", mesh=buat_detail_buritan()))
    root.tambah_anak(Node("LenganAyun", (0, 0.31, -0.62),
                          mesh=buat_lengan_ayun()))
    root.tambah_anak(Node("RodaBelakang", (0, 0.31, -0.62),
                          mesh=buat_roda("RodaBelakang", 0.085)))
    root.tambah_anak(Node("PegasBelakang", (0, 0.68, -0.52),
                          mesh=buat_pegas_belakang()))
    root.tambah_anak(Node("Standar", (-0.15, 0.26, -0.08),
                          mesh=buat_standar()))
    root.tambah_anak(Node("StandarTengah", mesh=buat_standar_tengah()))
    kemudi = root.tambah_anak(Node("Kemudi", (0, 0, 0.64)))
    kemudi.tambah_anak(Node("ForkBawah", mesh=buat_fork_bawah()))
    kemudi.tambah_anak(Node("RodaDepan", (0, 0.31, 0),
                            mesh=buat_roda("RodaDepan", 0.075)))
    kepala = kemudi.tambah_anak(Node("KepalaKemudi",
                                     mesh=buat_kepala_kemudi()))
    kepala.tambah_anak(Node("LampuDepan", mesh=buat_lampu_depan()))
    return root

# ------------------------------------------------------------- GLB writer --
def tulis_glb(root, path):
    meshes, nodes = [], []

    def kumpulkan(node):
        idx_mesh = None
        if node.mesh is not None:
            idx_mesh = len(meshes)
            meshes.append(node.mesh)
        idx = len(nodes)
        nodes.append((node, idx_mesh, []))
        for anak in node.anak:
            nodes[idx][2].append(kumpulkan(anak))
        return idx
    idx_root = kumpulkan(root)

    bin_data = bytearray()
    buffer_views, accessors = [], []

    def tambah_buffer(data, target):
        while len(bin_data) % 4:
            bin_data.append(0)
        offset = len(bin_data)
        bin_data.extend(data)
        buffer_views.append({"buffer": 0, "byteOffset": offset,
                             "byteLength": len(data), "target": target})
        return len(buffer_views) - 1

    def accessor_float(nilai, komponen):
        data = struct.pack("<%df" % len(nilai), *nilai)
        bv = tambah_buffer(data, 34962)
        mins = [min(nilai[i::komponen]) for i in range(komponen)]
        maks = [max(nilai[i::komponen]) for i in range(komponen)]
        accessors.append({
            "bufferView": bv, "componentType": 5126,
            "count": len(nilai) // komponen,
            "type": {2: "VEC2", 3: "VEC3"}[komponen],
            "min": mins, "max": maks})
        return len(accessors) - 1

    def accessor_indeks(indeks):
        data = struct.pack("<%dI" % len(indeks), *indeks)
        bv = tambah_buffer(data, 34963)
        accessors.append({"bufferView": bv, "componentType": 5125,
                          "count": len(indeks), "type": "SCALAR"})
        return len(accessors) - 1

    nama_material = list(MATERIAL.keys())
    gltf_meshes = []
    total_seg = 0
    for mesh in meshes:
        prims = []
        for mat, (pos, nor, uv, idx) in mesh.primitif.items():
            total_seg += len(idx) // 3
            prims.append({
                "attributes": {
                    "POSITION": accessor_float(pos, 3),
                    "NORMAL": accessor_float(nor, 3),
                    "TEXCOORD_0": accessor_float(uv, 2),
                },
                "indices": accessor_indeks(idx),
                "material": nama_material.index(mat),
                "mode": 4,
            })
        gltf_meshes.append({"name": mesh.nama, "primitives": prims})

    gltf_materials = []
    for nama in nama_material:
        hexcode, metal, kasar, emissive, dua_sisi = MATERIAL[nama]
        mat = {
            "name": nama,
            "pbrMetallicRoughness": {
                "baseColorFactor": warna(hexcode),
                "metallicFactor": metal,
                "roughnessFactor": kasar,
            },
            "doubleSided": dua_sisi,
        }
        if emissive:
            e = warna(emissive)
            mat["emissiveFactor"] = e[:3]
        gltf_materials.append(mat)

    gltf_nodes = []
    for node, idx_mesh, anak in nodes:
        n = {"name": node.nama}
        if any(abs(c) > 1e-9 for c in node.translasi):
            n["translation"] = list(node.translasi)
        if idx_mesh is not None:
            n["mesh"] = idx_mesh
        if anak:
            n["children"] = anak
        gltf_nodes.append(n)

    gltf = {
        "asset": {"version": "2.0",
                  "generator": "buat_cub_glb.py - procedural redraw C70"},
        "scene": 0,
        "scenes": [{"name": "MotorCub", "nodes": [idx_root]}],
        "nodes": gltf_nodes,
        "meshes": gltf_meshes,
        "materials": gltf_materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_data)}],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode()
    while len(json_bytes) % 4:
        json_bytes += b" "
    while len(bin_data) % 4:
        bin_data.append(0)
    total = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_data), 0x004E4942))
        f.write(bin_data)
    return total_seg


# ------------------------------------------------------------- pratinjau ---
def render_pratinjau(root, path):
    """Rasterizer PIL sederhana: proyeksi samping + 3/4, painter sort."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("PIL tidak tersedia, pratinjau dilewati")
        return
    segitiga = []  # (titik dunia, hex material)
    def jalan(node, offset):
        off = vadd(offset, node.translasi)
        if node.mesh is not None:
            for mat, (pos, nor, uv, idx) in node.mesh.primitif.items():
                hexcode = MATERIAL[mat][0]
                for t in range(0, len(idx), 3):
                    titik = []
                    for ii in idx[t:t + 3]:
                        titik.append((pos[ii * 3] + off[0],
                                      pos[ii * 3 + 1] + off[1],
                                      pos[ii * 3 + 2] + off[2]))
                    segitiga.append((titik, hexcode))
        for anak in node.anak:
            jalan(anak, off)
    jalan(root, (0, 0, 0))
    W, H = 1600, 760
    img = Image.new("RGB", (W, H), (52, 54, 58))
    dr = ImageDraw.Draw(img)
    panel = [(30, 30, 790, 700, "samping"), (820, 30, 1570, 700, "3/4 depan")]
    for x0, y0, x1, y1, mode in panel:
        dr.rectangle([x0, y0, x1, y1], fill=(66, 68, 72))
        if mode == "samping":
            # kamera dari +X: layar z->kanan (depan kanan), y ke atas
            proyek = [( [(p[2], p[1], p[0]) for p in t], h) for t, h in segitiga]
        else:
            ca, sa = math.cos(0.65), math.sin(0.65)
            proyek = []
            for t, h in segitiga:
                q = []
                for p in t:
                    # putar yaw lalu sedikit pitch
                    rx = p[0] * ca + p[2] * sa
                    rz = -p[0] * sa + p[2] * ca
                    q.append((rx, p[1] - rz * 0.18, rz))
                proyek.append((q, h))
        proyek.sort(key=lambda th: sum(p[2] for p in th[0]))
        skala = min((x1 - x0 - 60) / 2.05, (y1 - y0 - 60) / 1.32)
        cx, dasar = (x0 + x1) / 2, y1 - 45
        for titik, hexcode in proyek:
            # bayangan sederhana dari normal wajah terhadap cahaya atas-depan
            n = vnorm(vcross(vsub(titik[1], titik[0]), vsub(titik[2], titik[0])))
            terang = 0.45 + 0.55 * abs(n[1] * 0.7 + n[2] * 0.45 + n[0] * 0.3)
            r = min(255, int(((hexcode >> 16) & 255) * terang))
            g = min(255, int(((hexcode >> 8) & 255) * terang))
            b = min(255, int((hexcode & 255) * terang))
            poli = [(cx + p[0] * skala, dasar - p[1] * skala) for p in titik]
            dr.polygon(poli, fill=(r, g, b))
        dr.line([x0 + 20, dasar, x1 - 20, dasar], fill=(150, 150, 150), width=2)
        dr.text((x0 + 18, y0 + 12), mode, fill=(230, 230, 230))
    img.save(path)
    print("pratinjau siluet: %s" % path)
    # Angka siluet kunci
    print("siluet: roda Ø0,62 / panjang 1,92 = %.2f; jok 0,82; "
          "leg shield puncak 0,67 lebar 0,30; celah step-through "
          "z 0,06..0,27 di atas dek 0,21" % (0.62 / 1.92))

# ------------------------------------------------------------- verifikasi --
def verifikasi(path):
    data = Path(path).read_bytes()
    magic, versi, total = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and versi == 2 and total == len(data), \
        "header GLB tidak valid"
    json_len, json_type = struct.unpack_from("<II", data, 12)
    assert json_type == 0x4E4F534A
    gltf = json.loads(data[20:20 + json_len])
    off = 20 + json_len
    bin_len, bin_type = struct.unpack_from("<II", data, off)
    assert bin_type == 0x004E4942
    bin_data = data[off + 8:off + 8 + bin_len]

    def baca_accessor(i):
        acc = gltf["accessors"][i]
        bv = gltf["bufferViews"][acc["bufferView"]]
        mulai = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        n_komp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[acc["type"]]
        fmt = {5126: "f", 5125: "I", 5123: "H"}[acc["componentType"]]
        ukuran = struct.calcsize(fmt)
        nilai = struct.unpack_from("<%d%s" % (acc["count"] * n_komp, fmt),
                                   bin_data, mulai)
        return nilai, n_komp

    mins = [1e9] * 3
    maks = [-1e9] * 3
    total_seg = 0
    nama_node = []

    def jalan(idx_node, offset):
        node = gltf["nodes"][idx_node]
        nama_node.append(node["name"])
        t = node.get("translation", [0, 0, 0])
        offset = vadd(offset, tuple(t))
        if "mesh" in node:
            for prim in gltf["meshes"][node["mesh"]]["primitives"]:
                pos, _ = baca_accessor(prim["attributes"]["POSITION"])
                idx, _ = baca_accessor(prim["indices"])
                total_seg_local = len(idx) // 3
                nonlocal_seg[0] += total_seg_local
                for i in range(0, len(pos), 3):
                    for k in range(3):
                        v = pos[i + k] + offset[k]
                        mins[k] = min(mins[k], v)
                        maks[k] = max(maks[k], v)
        for anak in node.get("children", []):
            jalan(anak, offset)

    nonlocal_seg = [0]
    for n in gltf["scenes"][gltf["scene"]]["nodes"]:
        jalan(n, (0, 0, 0))
    total_seg = nonlocal_seg[0]
    ukuran = [maks[k] - mins[k] for k in range(3)]
    print("GLB valid: %s (%.1f KB)" % (path, len(data) / 1024))
    print("mesh: %d, material: %d, segitiga: %d" %
          (len(gltf["meshes"]), len(gltf["materials"]), total_seg))
    print("bbox min  x %.3f y %.3f z %.3f" % tuple(mins))
    print("bbox maks x %.3f y %.3f z %.3f" % tuple(maks))
    print("ukuran    lebar %.3f tinggi %.3f panjang %.3f" %
          (ukuran[0], ukuran[1], ukuran[2]))
    print("referensi lebar 0.710 tinggi 1.190 panjang 1.880")
    print("node: " + ", ".join(nama_node))
    wajib = ["RodaDepan", "RodaBelakang", "Kemudi", "Bodi", "Jok",
             "Mesin", "Knalpot", "LegShield", "KepalaKemudi", "LampuDepan"]
    hilang = [n for n in wajib if n not in nama_node]
    assert not hilang, "node wajib hilang: %s" % hilang
    assert abs(ukuran[2] - 1.88) < 0.05, "panjang menyimpang"
    assert abs(ukuran[1] - 1.19) < 0.03, "tinggi menyimpang"
    assert abs(ukuran[0] - 0.71) < 0.04, "lebar menyimpang"
    assert mins[1] > -0.01, "roda menembus tanah"
    return gltf

def main():
    akar = Path(__file__).resolve().parent.parent
    tujuan = akar / "assets" / "motor_cub.glb"
    tujuan.parent.mkdir(parents=True, exist_ok=True)
    root = bangun_model()
    seg = tulis_glb(root, tujuan)
    print("ditulis %s (%d segitiga)" % (tujuan, seg))
    verifikasi(tujuan)
    render_pratinjau(root, akar / "docs" / "pratinjau-cub.png")

if __name__ == "__main__":
    main()
