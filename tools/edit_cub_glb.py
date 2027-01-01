#!/usr/bin/env python3
"""Edit model C70 unggahan user menjadi GLB siap game.

Membaca glTF referensi (triangle-strip, satu material, satuan cm),
mengonversi ke segitiga, menskala cm->m, menggeser origin ke tengah
wheelbase di tanah, mensegmentasi segitiga per wilayah ruang menjadi
node bernama (RodaDepan/RodaBelakang/Kemudi/Bodi/...), memberi material
PBR per wilayah/part, dedup vertex, lalu menulis assets/motor_cub.glb
dan render pratinjau docs/pratinjau-cub.png.

Jalankan di sandbox (file dari user):
  run-sandboxed --input tools/edit_cub_glb.py \
    --input ~/workspace/user/files/a118416920f24627a3af95964e56c093.gltf \
    --output assets/motor_cub.glb --output docs/pratinjau-cub.png -- \
    python3 tools/edit_cub_glb.py <file.gltf> assets/motor_cub.glb docs/pratinjau-cub.png
"""
import base64
import json
import math
import struct
import sys
from collections import Counter, defaultdict

SKALA = 0.00971          # cm -> m, panjang 193,6 cm -> 1,88 m
AS_DEPAN = (30.9, 66.1)  # (y, z) cm, dari irisan geometri
AS_BELAKANG = (30.9, -60.0)
Z_TENGAH = (AS_DEPAN[1] + AS_BELAKANG[1]) / 2.0   # 3,05 cm
Z_DEPAN_M = (AS_DEPAN[1] - Z_TENGAH) * SKALA      # 0,612
Z_BELAKANG_M = (AS_BELAKANG[1] - Z_TENGAH) * SKALA
Y_AS_M = AS_DEPAN[0] * SKALA                      # 0,300

MATERIAL = {
    # nama: (hex, metallic, roughness, emissive_hex, double_sided)
    "Bodi":            (0xc1272d, 0.15, 0.32, 0x000000, True),
    "Krem":            (0xf2ead6, 0.05, 0.42, 0x000000, True),
    "Hitam":           (0x1d2025, 0.00, 0.72, 0x000000, True),
    "KaretBan":        (0x15181d, 0.00, 0.92, 0x000000, True),
    "Chrome":          (0xd8dee6, 0.95, 0.16, 0x000000, True),
    "SilverMesin":     (0xb9c0c8, 0.85, 0.38, 0x000000, True),
    "AbuGelap":        (0x39414c, 0.55, 0.55, 0x000000, True),
    "KacaLampu":       (0xfff6d8, 0.10, 0.18, 0x8a7134, True),
    "OranyeSein":      (0xf59e0b, 0.05, 0.35, 0xb45309, True),
    "MerahLampuBelakang": (0xdc2626, 0.05, 0.30, 0x3b080d, True),
    "KacaSpion":       (0xdbeafe, 0.90, 0.08, 0x000000, True),
    "PlatNomor":       (0x111418, 0.20, 0.60, 0x000000, True),
}

# ------------------------------------------------------------ baca glTF ----
def baca_gltf(path):
    g = json.load(open(path))
    buffers = []
    for b in g.get("buffers", []):
        uri = b.get("uri", "")
        buffers.append(base64.b64decode(uri.split(",", 1)[1])
                       if uri.startswith("data:") else b"")

    def acc(i):
        a = g["accessors"][i]
        bv = g["bufferViews"][a["bufferView"]]
        buf = buffers[bv.get("buffer", 0)]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        comp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        fmt = {5126: "f", 5123: "H", 5125: "I", 5121: "B", 5122: "h"}[
            a["componentType"]]
        stride = bv.get("byteStride", struct.calcsize(fmt) * comp)
        return [struct.unpack_from("<" + fmt * comp, buf, off + k * stride)
                for k in range(a["count"])]

    def mm(A, B):
        return [[sum(A[r][k] * B[k][c] for k in range(4))
                 for c in range(4)] for r in range(4)]

    def node_mat(nd):
        if "matrix" in nd:
            m = nd["matrix"]
            return [[m[c * 4 + r] for c in range(4)] for r in range(4)]
        t = nd.get("translation", [0, 0, 0])
        x, y, z, w = nd.get("rotation", [0, 0, 0, 1])
        s = nd.get("scale", [1, 1, 1])
        R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w),
              2 * (x * z + y * w)],
             [2 * (x * y + z * w), 1 - 2 * (x * x + z * z),
              2 * (y * z - x * w)],
             [2 * (x * z - y * w), 2 * (y * z + x * w),
              1 - 2 * (x * x + y * y)]]
        return [[R[r][c] * s[c] for c in range(3)] + [t[r]]
                for r in range(3)] + [[0, 0, 0, 1]]

    segitiga = []   # [(titik cm, normal)] per sudut: (pos, nor) x3

    def jalan(idx, induk):
        nd = g["nodes"][idx]
        M = mm(induk, node_mat(nd))
        if "mesh" in nd:
            for prim in g["meshes"][nd["mesh"]]["primitives"]:
                pos = acc(prim["attributes"]["POSITION"])
                nor = acc(prim["attributes"]["NORMAL"]) \
                    if "NORMAL" in prim["attributes"] else [(0, 1, 0)] * len(pos)
                idxs = [v[0] for v in acc(prim["indices"])] \
                    if "indices" in prim else list(range(len(pos)))

                def ubah(p, arah=False):
                    v = [p[0], p[1], p[2], 0 if arah else 1]
                    return tuple(sum(M[r][k] * v[k] for k in range(4))
                                 for r in range(3))

                wp = [ubah(p) for p in pos]
                wn = []
                for n in nor:
                    v = ubah(n, True)
                    l = math.sqrt(sum(c * c for c in v)) or 1.0
                    wn.append(tuple(c / l for c in v))
                if prim.get("mode", 4) == 5:      # triangle strip
                    for i in range(len(idxs) - 2):
                        a, b, c = idxs[i], idxs[i + 1], idxs[i + 2]
                        if 4294967295 in (a, b, c) or len({a, b, c}) < 3:
                            continue
                        if i % 2:
                            b, c = c, b
                        segitiga.append([(wp[a], wn[a]), (wp[b], wn[b]),
                                         (wp[c], wn[c])])
                else:
                    for i in range(0, len(idxs) - 2, 3):
                        a, b, c = idxs[i], idxs[i + 1], idxs[i + 2]
                        segitiga.append([(wp[a], wn[a]), (wp[b], wn[b]),
                                         (wp[c], wn[c])])
        for anak in nd.get("children", []):
            jalan(anak, M)

    I = [[1 if r == c else 0 for c in range(4)] for r in range(4)]
    for s in g["scenes"][g.get("scene", 0)]["nodes"]:
        jalan(s, I)
    # Komponen terhubung (weld posisi 0,01 cm): roda/hub adalah komponen
    # utuh tersendiri, jadi segmentasi roda tidak membawa rantai/fork.
    induk = list(range(len(segitiga)))

    def cari(a):
        while induk[a] != a:
            induk[a] = induk[induk[a]]
            a = induk[a]
        return a

    terlihat = {}
    for i, sudut in enumerate(segitiga):
        for p, _n in sudut:
            k = tuple(round(v, 2) for v in p)
            if k in terlihat:
                a, b = cari(i), cari(terlihat[k])
                if a != b:
                    induk[a] = b
            else:
                terlihat[k] = i
    kotak = {}
    for i, sudut in enumerate(segitiga):
        r = cari(i)
        bb = kotak.setdefault(r, [[1e9, -1e9]] * 3)
        bb = [list(v) for v in bb]
        for p, _n in sudut:
            for a in range(3):
                bb[a][0] = min(bb[a][0], p[a])
                bb[a][1] = max(bb[a][1], p[a])
        kotak[r] = bb
    return [(sudut, kotak[cari(i)]) for i, sudut in enumerate(segitiga)]

# --------------------------------------------------------- segmentasi ------
def jarak_as(c, as_yz):
    return math.hypot(c[1] - as_yz[0], c[2] - as_yz[1])

def klasifikasi(c, bb=None):
    """c = centroid cm (x, y, z), depan +Z. Return nama node."""
    x, y, z = c
    ax = abs(x)
    # Roda: hanya komponen utuh roda (bbox ~61,8x61,8 berpusat di as)
    # dan hub tromol (bbox <16 berpusat di as). Rantai/swingarm/fork yang
    # kebetulan masuk silinder as tidak ikut berputar.
    if bb is not None:
        pusat = [(bb[a][0] + bb[a][1]) / 2 for a in range(3)]
        ukuran = [bb[a][1] - bb[a][0] for a in range(3)]
        for nama, as_ in (("RodaDepan", AS_DEPAN),
                          ("RodaBelakang", AS_BELAKANG)):
            if abs(pusat[1] - as_[0]) < 3 and abs(pusat[2] - as_[1]) < 3 \
                    and ((ukuran[1] > 55 and ukuran[2] > 55)
                         or (ukuran[1] < 16 and ukuran[2] < 16)):
                return nama
    # Lampu belakang: buritan rendah tengah.
    if z < -84 and 46 < y < 66 and ax < 8:
        return "LampuRem"
    # Lampu depan: cakram kaca di muka kepala.
    if z > 33 and 90 < y < 110 and ax < 8:
        return "LampuDepan"
    # Kemudi atas: kepala, stang, spion, sein (y tinggi, z depan).
    if y > 82 and z > 10:
        return "KepalaKemudi"
    # Fork + spakbor depan: wilayah depan sempit di luar radius roda.
    if z > 28 and y > 24 and ax < 11.5:
        return "ForkBawah"
    if z > 18 and y > 66 and ax < 11.5:
        return "ForkBawah"
    return "Bodi"

def material_untuk(node, c, n):
    """Material PBR per wilayah/part dari centroid cm + normal rata-rata."""
    x, y, z = c
    ax = abs(x)
    # Sisa jari-jari/rem di silinder roda (komponen terpisah) tetap chrome.
    for as_ in (AS_DEPAN, AS_BELAKANG):
        if ax < 7 and 9 < jarak_as(c, as_) < 25.5:
            return "Chrome"
    if node in ("RodaDepan", "RodaBelakang"):
        as_ = AS_DEPAN if node == "RodaDepan" else AS_BELAKANG
        r = jarak_as(c, as_)
        if r > 25.5:
            return "KaretBan"
        if r > 9.0:
            return "Chrome"          # pelek + jari-jari
        return "SilverMesin"         # hub tromol
    if node == "LampuRem":
        return "MerahLampuBelakang"
    if node == "LampuDepan":
        return "KacaLampu" if z > 35.5 else "Chrome"
    if node == "KepalaKemudi":
        if y > 108:                                   # spion
            return "KacaSpion" if n[2] < -0.55 else "Chrome"
        if 13.5 < ax < 20.5 and 100 < y < 108.5 and 24 < z < 34:
            return "OranyeSein"
        if ax > 19 and 99 < y < 108:                  # grip
            return "Hitam"
        if y > 100 and ax < 6 and z < 33:             # speedometer
            return "Chrome"
        if y > 99:                                    # stang/tuas
            return "Chrome"
        return "Bodi"                                 # batok/leher
    if node == "ForkBawah":
        if z < 54 and y < 76 and ax < 12 and jarak_as(c, AS_DEPAN) < 34:
            # Panel depan leg shield krem (strip tengah berwarna bodi).
            return "Bodi" if ax < 3.2 and y > 34 else "Krem"
        if y > 56 and z > 36 and ax < 10.5:
            return "Bodi"                             # spakbor depan
        if y < 50:
            return "Chrome"                           # fork bawah
        return "Bodi"                                 # cover fork
    # ---- Bodi ----
    if z < -72 and y > 77:
        return "Chrome"                               # rak belakang
    if 67 < y < 86 and -78 < z < 2 and ax < 15.5:
        return "Hitam"                                # jok
    if z < -76 and 57 < y < 71 and 5 < ax < 15:
        return "OranyeSein"                           # sein belakang
    if z < -82 and y > 40:
        return "Bodi"                                 # buritan
    # Leg shield krem: panel depan rendah; strip tengah berwarna bodi.
    if -6 < z < 32 and 18 < y < 72:
        if ax < 3.2 and z > 8 and y > 28:
            return "Bodi"
        if ax > 3.0 or z <= 8:
            return "Krem"
    # Panel samping krem di bodi belakang.
    if 10 < ax < 16 and 45 < y < 64 and -56 < z < -18:
        return "Krem"
    # Knalpot chrome rendah sisi kiri (x negatif pada model).
    if x < -5 and 15 < y < 35 and -82 < z < 24:
        return "Chrome"
    # Cover rantai / swingarm berwarna bodi sisi kanan.
    if x > 6 and 24 < y < 44 and -66 < z < -12:
        return "Bodi"
    # Shock belakang: pegas chrome, cover atas bodi.
    if -84 < z < -68 and 38 < y < 74 and 5 < ax < 15:
        return "Chrome" if y < 58 else "Bodi"
    # Mesin silver rendah tengah.
    if -30 < z < 20 and 13 < y < 48 and ax < 18:
        return "SilverMesin" if y > 23 else "AbuGelap"
    # Dek/footboard karet.
    if 16 < y < 30 and -14 < z < 24 and ax >= 8:
        return "Hitam"
    # Standar / rangka bawah gelap.
    if y < 24 and z < 6:
        return "AbuGelap"
    return "Bodi"

# ------------------------------------------------------------- GLB writer --
def srgb_ke_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def warna_linear(hexcode):
    return [srgb_ke_linear(((hexcode >> s) & 255) / 255.0)
            for s in (16, 8, 0)] + [1.0]

class PenulisGLB:
    def __init__(self):
        self.bin = bytearray()
        self.views = []
        self.accessors = []

    def tambah_buffer(self, data, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        off = len(self.bin)
        self.bin.extend(data)
        view = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target:
            view["target"] = target
        self.views.append(view)
        return len(self.views) - 1

    def accessor(self, view, comp_type, count, typ, minmax=None):
        a = {"bufferView": view, "componentType": comp_type,
             "count": count, "type": typ}
        if minmax:
            a["min"], a["max"] = minmax
        self.accessors.append(a)
        return len(self.accessors) - 1

def tulis_glb(node_mesh, path):
    """node_mesh: [(nama, translasi, {material: (posisi, normal, indeks)})]
    plus struktur pohon tetap MotorCub > Bodi/LampuRem/Kemudi/..."""
    w = PenulisGLB()
    mat_nama = list(MATERIAL.keys())
    materials = []
    for nama in mat_nama:
        hexcode, metal, rough, emis, ds = MATERIAL[nama]
        m = {"name": nama, "doubleSided": ds,
             "pbrMetallicRoughness": {
                 "baseColorFactor": warna_linear(hexcode),
                 "metallicFactor": metal, "roughnessFactor": rough}}
        if emis:
            m["emissiveFactor"] = warna_linear(emis)[:3]
        materials.append(m)

    meshes = []
    mesh_index = {}
    for nama, _trans, prims in node_mesh:
        prim_list = []
        for mat, (pos, nor, idx) in sorted(prims.items()):
            if not idx:
                continue
            data_pos = struct.pack("<%df" % len(pos), *pos)
            data_nor = struct.pack("<%df" % len(nor), *nor)
            data_idx = struct.pack("<%dI" % len(idx), *idx)
            xs, ys, zs = pos[0::3], pos[1::3], pos[2::3]
            acc_pos = w.accessor(w.tambah_buffer(data_pos, 34962), 5126,
                                 len(pos) // 3, "VEC3",
                                 ([min(xs), min(ys), min(zs)],
                                  [max(xs), max(ys), max(zs)]))
            acc_nor = w.accessor(w.tambah_buffer(data_nor, 34962), 5126,
                                 len(nor) // 3, "VEC3")
            acc_idx = w.accessor(w.tambah_buffer(data_idx, 34963), 5125,
                                 len(idx), "SCALAR")
            prim_list.append({"attributes": {"POSITION": acc_pos,
                                             "NORMAL": acc_nor},
                              "indices": acc_idx,
                              "material": mat_nama.index(mat)})
        mesh_index[nama] = len(meshes)
        meshes.append({"name": nama, "primitives": prim_list})

    trans = {nama: t for nama, t, _ in node_mesh}
    nodes = []

    def buat_node(nama, anak=()):
        nd = {"name": nama}
        if nama in mesh_index:
            nd["mesh"] = mesh_index[nama]
        t = trans.get(nama)
        if t and any(abs(v) > 1e-9 for v in t):
            nd["translation"] = list(t)
        if anak:
            nd["children"] = list(anak)
        nodes.append(nd)
        return len(nodes) - 1

    i_bodi = buat_node("Bodi")
    i_rem = buat_node("LampuRem")
    i_fork = buat_node("ForkBawah")
    i_roda_d = buat_node("RodaDepan")
    i_kepala = buat_node("KepalaKemudi")
    i_lampu = buat_node("LampuDepan")
    # Kemudi: grup poros di tanah bawah as depan; anak memakai z relatif.
    nodes.append({"name": "Kemudi", "translation": [0, 0, Z_DEPAN_M],
                  "children": [i_fork, i_roda_d, i_kepala, i_lampu]})
    i_kemudi = len(nodes) - 1
    i_roda_b = buat_node("RodaBelakang")
    nodes.append({"name": "MotorCub",
                  "children": [i_bodi, i_rem, i_kemudi, i_roda_b]})
    root = len(nodes) - 1

    gltf = {"asset": {"version": "2.0",
                      "generator": "edit_cub_glb.py (edit model user)"},
            "scene": 0,
            "scenes": [{"name": "MotorCub", "nodes": [root]}],
            "nodes": nodes, "meshes": meshes, "materials": materials,
            "accessors": w.accessors, "bufferViews": w.views,
            "buffers": [{"byteLength": len(w.bin)}]}
    js = json.dumps(gltf, separators=(",", ":")).encode()
    while len(js) % 4:
        js += b" "
    bin_data = bytes(w.bin)
    while len(bin_data) % 4:
        bin_data += b"\0"
    total = 12 + 8 + len(js) + 8 + len(bin_data)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(bin_data), 0x004E4942))
        f.write(bin_data)
    return total

# ------------------------------------------------------------- pratinjau ---
def render_pratinjau(segitiga_warna, path):
    """segitiga_warna: [(titik dunia m x3, hex)] rasterizer PIL painter."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("PIL tidak tersedia, pratinjau dilewati")
        return
    W, H = 1600, 760
    img = Image.new("RGB", (W, H), (52, 54, 58))
    dr = ImageDraw.Draw(img)
    panel = [(30, 30, 790, 700, "samping"), (820, 30, 1570, 700, "3/4 depan")]
    for x0, y0, x1, y1, mode in panel:
        dr.rectangle([x0, y0, x1, y1], fill=(66, 68, 72))
        proyek = []
        for titik, hexcode in segitiga_warna:
            q = []
            for p in titik:
                if mode == "samping":
                    q.append((p[2], p[1], p[0]))
                else:
                    ca, sa = math.cos(0.65), math.sin(0.65)
                    rx = p[0] * ca + p[2] * sa
                    rz = -p[0] * sa + p[2] * ca
                    q.append((rx, p[1] - rz * 0.18, rz))
            proyek.append((q, hexcode))
        proyek.sort(key=lambda th: sum(p[2] for p in th[0]))
        skala = min((x1 - x0 - 60) / 2.05, (y1 - y0 - 60) / 1.32)
        cx, dasar = (x0 + x1) / 2, y1 - 45
        for titik, hexcode in proyek:
            a, b, c = titik
            ux, uy, uz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
            vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
            nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
            l = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            terang = 0.45 + 0.55 * abs((ny * 0.7 + nz * 0.45 + nx * 0.3) / l)
            r = min(255, int(((hexcode >> 16) & 255) * terang))
            g = min(255, int(((hexcode >> 8) & 255) * terang))
            bl = min(255, int((hexcode & 255) * terang))
            dr.polygon([(cx + p[0] * skala, dasar - p[1] * skala)
                        for p in titik], fill=(r, g, bl))
        dr.line([x0 + 20, dasar, x1 - 20, dasar], fill=(150, 150, 150), width=2)
        dr.text((x0 + 18, y0 + 12), mode, fill=(230, 230, 230))
    img.save(path)
    print("pratinjau:", path)

# ----------------------------------------------------------------- main ----
def main():
    sumber = sys.argv[1] if len(sys.argv) > 1 else \
        "a118416920f24627a3af95964e56c093.gltf"
    keluar = sys.argv[2] if len(sys.argv) > 2 else "assets/motor_cub.glb"
    pratinjau = sys.argv[3] if len(sys.argv) > 3 else "docs/pratinjau-cub.png"
    segitiga = baca_gltf(sumber)
    print("segitiga sumber:", len(segitiga))

    # node -> material -> (posisi, normal, indeks) dengan dedup vertex
    wadah = defaultdict(lambda: defaultdict(
        lambda: ([], [], [], {})))
    hitung_node = Counter()
    hitung_mat = Counter()
    seg_warna = []

    def titik_lokal(node, p_cm):
        """cm dunia -> m lokal node."""
        x = p_cm[0] * SKALA
        y = p_cm[1] * SKALA
        z = (p_cm[2] - Z_TENGAH) * SKALA
        if node == "RodaDepan":
            return (x, y - Y_AS_M, z - Z_DEPAN_M)
        if node == "RodaBelakang":
            return (x, y - Y_AS_M, z - Z_BELAKANG_M)
        if node in ("ForkBawah", "KepalaKemudi", "LampuDepan"):
            return (x, y, z - Z_DEPAN_M)
        return (x, y, z)

    for sudut, bb in segitiga:
        c = tuple(sum(s[0][k] for s in sudut) / 3.0 for k in range(3))
        n = tuple(sum(s[1][k] for s in sudut) / 3.0 for k in range(3))
        node = klasifikasi(c, bb)
        mat = material_untuk(node, c, n)
        hitung_node[node] += 1
        hitung_mat[mat] += 1
        pos, nor, idx, peta = wadah[node][mat]
        for p_cm, n_cm in sudut:
            p = titik_lokal(node, p_cm)
            p = tuple(round(v / 0.0025) * 0.0025 for v in p)  # snap 2,5mm
            kunci = p + (round(n_cm[0], 1), round(n_cm[1], 1),
                         round(n_cm[2], 1))
            if kunci not in peta:
                peta[kunci] = len(pos) // 3
                pos.extend(p)
                nor.extend(n_cm)
            idx.append(peta[kunci])
        dunia = [((p[0][0]) * SKALA, p[0][1] * SKALA,
                  (p[0][2] - Z_TENGAH) * SKALA) for p in sudut]
        seg_warna.append((dunia, MATERIAL[mat][0]))

    print("per node:", dict(hitung_node))
    print("per material:", dict(hitung_mat))

    translasi = {"RodaDepan": (0, Y_AS_M, 0),
                 "RodaBelakang": (0, Y_AS_M, Z_BELAKANG_M)}
    node_mesh = []
    for nama in ("Bodi", "LampuRem", "ForkBawah", "RodaDepan",
                 "KepalaKemudi", "LampuDepan", "RodaBelakang"):
        prims = {mat: (pos, nor, idx)
                 for mat, (pos, nor, idx, _p) in wadah[nama].items()}
        node_mesh.append((nama, translasi.get(nama, (0, 0, 0)), prims))
        verts = sum(len(p[0]) // 3 for p in prims.values())
        tris = sum(len(p[2]) // 3 for p in prims.values())
        print("%s: %d segitiga, %d vertex dedup" % (nama, tris, verts))

    ukuran = tulis_glb(node_mesh, keluar)
    print("GLB ditulis: %s (%d byte)" % (keluar, ukuran))
    render_pratinjau(seg_warna, pratinjau)

if __name__ == "__main__":
    main()
