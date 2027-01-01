#!/usr/bin/env python3
"""Edit model C70 unggahan user menjadi GLB siap game bertekstur asli.

Membaca glTF referensi (triangle-strip, satuan cm, UV dipertahankan),
mengonversi ke segitiga, menskala cm->m, menggeser origin ke tengah
wheelbase di tanah, mensegmentasi segitiga per wilayah ruang menjadi
node bernama (RodaDepan/RodaBelakang/Kemudi/Bodi/...). Pemetaan tekstur
base color asli (file sumber materialnya terstrip jadi satu; diverifikasi
render grid mesh x tekstur): mesh 0 -> hondaC70_01, mesh 1 -> _02,
mesh 2 -> _03. Tekstur di-downscale maks 1024px, di-JPEG-kan, disematkan
ke GLB sebagai baseColorTexture; varian hijau/biru/kuning dibuat dengan
hue-shift hanya piksel merah bodi. Menulis assets/motor_cub.glb dan
render pratinjau docs/pratinjau-cub.png (warna tersampel UV).

Jalankan di sandbox (file dari user):
  run-sandboxed --input tools/edit_cub_glb.py \
    --input ~/workspace/user/files/a118416920f24627a3af95964e56c093.gltf \
    --input <tex01.png> --input <tex02.png> --input <tex03.png> \
    --output assets/motor_cub.glb --output docs/pratinjau-cub.png -- \
    python3 tools/edit_cub_glb.py <file.gltf> assets/motor_cub.glb \
      docs/pratinjau-cub.png <tex01.png> <tex02.png> <tex03.png>
"""
import base64
import io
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

# Varian warna: merah = tekstur asli persis; lain = hue-shift piksel merah.
WARNA_VARIAN = ("merah", "hijau", "biru", "kuning")
HUE_TARGET = {"hijau": 0.38, "biru": 0.58, "kuning": 0.14}
# mesh sumber 0/1/2 -> tekstur hondaC70_01/02/03 (terverifikasi visual)
TEKSTUR_PER_MESH = (1, 2, 3)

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

    segitiga = []   # per segitiga: ([(pos cm, normal, uv)] x3, mesh sumber)

    def jalan(idx, induk):
        nd = g["nodes"][idx]
        M = mm(induk, node_mat(nd))
        if "mesh" in nd:
            for prim in g["meshes"][nd["mesh"]]["primitives"]:
                pos = acc(prim["attributes"]["POSITION"])
                nor = acc(prim["attributes"]["NORMAL"]) \
                    if "NORMAL" in prim["attributes"] else [(0, 1, 0)] * len(pos)
                uv = acc(prim["attributes"]["TEXCOORD_0"]) \
                    if "TEXCOORD_0" in prim["attributes"] else [(0, 0)] * len(pos)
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
                        segitiga.append(([(wp[a], wn[a], uv[a]),
                                          (wp[b], wn[b], uv[b]),
                                          (wp[c], wn[c], uv[c])],
                                         nd["mesh"]))
                else:
                    for i in range(0, len(idxs) - 2, 3):
                        a, b, c = idxs[i], idxs[i + 1], idxs[i + 2]
                        segitiga.append(([(wp[a], wn[a], uv[a]),
                                          (wp[b], wn[b], uv[b]),
                                          (wp[c], wn[c], uv[c])],
                                         nd["mesh"]))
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
    for i, (sudut, _mesh) in enumerate(segitiga):
        for p, _n, _uv in sudut:
            k = tuple(round(v, 2) for v in p)
            if k in terlihat:
                a, b = cari(i), cari(terlihat[k])
                if a != b:
                    induk[a] = b
            else:
                terlihat[k] = i
    kotak = {}
    for i, (sudut, _mesh) in enumerate(segitiga):
        r = cari(i)
        bb = kotak.setdefault(r, [[1e9, -1e9]] * 3)
        bb = [list(v) for v in bb]
        for p, _n, _uv in sudut:
            for a in range(3):
                bb[a][0] = min(bb[a][0], p[a])
                bb[a][1] = max(bb[a][1], p[a])
        kotak[r] = bb
    return [(sudut, kotak[cari(i)], mesh)
            for i, (sudut, mesh) in enumerate(segitiga)]

# --------------------------------------------------------- segmentasi ------
def jarak_as(c, as_yz):
    return math.hypot(c[1] - as_yz[0], c[2] - as_yz[1])

def klasifikasi(c, bb=None, mesh=0):
    """c = centroid cm (x, y, z), depan +Z. Return nama node.

    Segmentasi berbasis komponen terhubung: komponen leg shield utuh
    (x ±22,4, y 21,5-90,1, z -3,5..41,9) tidak boleh dicuri wilayah
    fork/kepala, karena potongan shield yang ikut kemudi membuat sayap
    terlihat sobek/berlubang saat stang belok. Komponen fork/spakbor
    seluruhnya di z>25; komponen kepala/stang/spion seluruhnya y>60.
    """
    x, y, z = c
    ax = abs(x)
    if bb is not None:
        pusat = [(bb[a][0] + bb[a][1]) / 2 for a in range(3)]
        ukuran = [bb[a][1] - bb[a][0] for a in range(3)]
        # Roda: komponen utuh ban+velg (bbox ~61,8 berpusat di as), hub
        # tromol, dan jari-jari mesh 1 (komponen kecil di dalam radius
        # roda) agar ban duduk konsentris di velg dan ikut berputar.
        # Rantai/swingarm/fork (mesh 0 / komponen besar) tidak ikut.
        for nama, as_ in (("RodaDepan", AS_DEPAN),
                          ("RodaBelakang", AS_BELAKANG)):
            if abs(pusat[1] - as_[0]) < 3 and abs(pusat[2] - as_[1]) < 3 \
                    and ((ukuran[1] > 55 and ukuran[2] > 55)
                         or (ukuran[1] < 16 and ukuran[2] < 16)):
                return nama
            if mesh == 1 and ukuran[1] < 22 and ukuran[2] < 22 \
                    and ax < 8 and jarak_as(c, as_) < 30:
                return nama
        # Komponen besar bodi (leg shield, jok, buritan) selalu Bodi.
        if ukuran[0] > 30 or (bb[2][0] < 15 and bb[1][0] < 60):
            if not (z < -84 and 46 < y < 66 and ax < 8):
                return "Bodi"
    # Lampu belakang: buritan rendah tengah.
    if z < -84 and 46 < y < 66 and ax < 8:
        return "LampuRem"
    # Lampu depan: cakram kaca di muka kepala, komponennya di z>33.
    if z > 33 and 90 < y < 110 and ax < 8 \
            and (bb is None or bb[2][0] > 30):
        return "LampuDepan"
    # Kemudi atas: hanya komponen yang seluruhnya tinggi (kepala, stang,
    # spion, sein); puncak leg shield (komponen y mulai 21,5) tetap Bodi.
    if y > 82 and z > 10 and (bb is None or bb[1][0] > 60):
        return "KepalaKemudi"
    # Fork + spakbor depan: hanya komponen yang seluruhnya di depan
    # (zmin>25); muka leg shield (zmin -3,5) tetap Bodi utuh.
    if bb is not None and bb[2][0] <= 25:
        return "Bodi"
    if z > 28 and y > 24 and ax < 11.5:
        return "ForkBawah"
    if z > 18 and y > 66 and ax < 11.5:
        return "ForkBawah"
    return "Bodi"

# ------------------------------------------------------------ tekstur ------
def _hue_shift_merah(arr, hue_target):
    """Geser hue piksel merah bodi saja; krem/hitam/chrome/oranye utuh.

    arr: numpy HxWx3 float 0..1 RGB. Deteksi merah: hue <0,035 atau
    >0,97, saturasi >0,35, value >0,15 (sein oranye hue ~0,08 aman).
    """
    import numpy as np
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mx = arr.max(axis=2)
    mn = arr.min(axis=2)
    d = mx - mn
    hue = np.zeros_like(mx)
    mask = d > 1e-6
    idx = mask & (mx == r)
    hue[idx] = ((g - b)[idx] / d[idx]) % 6.0
    idx = mask & (mx == g)
    hue[idx] = (b - r)[idx] / d[idx] + 2.0
    idx = mask & (mx == b)
    hue[idx] = (r - g)[idx] / d[idx] + 4.0
    hue /= 6.0
    sat = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    merah = ((hue < 0.035) | (hue > 0.97)) & (sat > 0.35) & (mx > 0.15)
    if hue_target > 0.10 and hue_target < 0.20:
        # Kuning: saturasi dan value dinaikkan agar tidak pucat tercuci
        # oleh lighting/ACES (kuning dari merah asli terbaca krem pucat).
        sat = np.where(merah, np.maximum(sat, 0.88), sat)
        mx = np.where(merah, np.maximum(mx, 0.82), mx)
    # HSV -> RGB dengan hue target, S/V asli dipertahankan.
    h6 = hue_target * 6.0
    i = int(h6) % 6
    f = h6 - int(h6)
    p_ = mx * (1 - sat)
    q = mx * (1 - f * sat)
    t = mx * (1 - (1 - f) * sat)
    pilihan = [(mx, t, p_), (q, mx, p_), (p_, mx, t),
               (p_, q, mx), (t, p_, mx), (mx, p_, q)][i]
    hasil = arr.copy()
    for k in range(3):
        hasil[..., k] = np.where(merah, pilihan[k], arr[..., k])
    return hasil, float(merah.mean())

def proses_tekstur(path_list):
    """Baca 3 tekstur base color, downscale 1024, JPEG + varian hue.

    Return {warna: [bytes JPEG tex01, tex02, tex03]} dan gambar merah
    1024 untuk pratinjau.
    """
    import numpy as np
    from PIL import Image
    per_warna = {w: [] for w in WARNA_VARIAN}
    gambar_merah = []
    for path in path_list:
        im = Image.open(path).convert("RGB")
        im.thumbnail((1024, 1024), Image.LANCZOS)
        gambar_merah.append(im)
        arr = np.asarray(im).astype(np.float64) / 255.0
        for warna in WARNA_VARIAN:
            if warna == "merah":
                hasil = im
                fraksi = 0.0
            else:
                geser, fraksi = _hue_shift_merah(arr, HUE_TARGET[warna])
                hasil = Image.fromarray(
                    (np.clip(geser, 0, 1) * 255).astype(np.uint8))
            buf = io.BytesIO()
            hasil.save(buf, "JPEG", quality=82, optimize=True)
            per_warna[warna].append(buf.getvalue())
            print("tekstur %s %s: %d byte (piksel merah digeser %.1f%%)"
                  % (path.split("_honda")[-1][:12], warna,
                     len(buf.getvalue()), fraksi * 100))
    return per_warna, gambar_merah

# ------------------------------------------------------------- GLB writer --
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

def tulis_glb(node_mesh, path, tekstur_per_warna):
    """node_mesh: [(nama, translasi, {mesh_sumber: (pos, nor, uv, idx)})].

    Material per mesh sumber per varian warna: TeksturC70_0X_<warna>
    dengan baseColorTexture tersemat; primitif memakai varian merah,
    loader menukar material per instans untuk warna lain.
    """
    w = PenulisGLB()
    images = []
    textures = []
    materials = []
    mat_index = {}
    for warna in WARNA_VARIAN:
        for no in TEKSTUR_PER_MESH:
            data = tekstur_per_warna[warna][no - 1]
            view = w.tambah_buffer(data)
            images.append({"name": "hondaC70_0%d_%s" % (no, warna),
                           "mimeType": "image/jpeg", "bufferView": view})
            textures.append({"name": "hondaC70_0%d_%s" % (no, warna),
                             "source": len(images) - 1, "sampler": 0})
            nama = "TeksturC70_0%d_%s" % (no, warna)
            mat_index[nama] = len(materials)
            materials.append({
                "name": nama, "doubleSided": True,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "baseColorTexture": {"index": len(textures) - 1},
                    "metallicFactor": 0.05, "roughnessFactor": 0.55}})

    meshes = []
    mesh_index = {}
    for nama, _trans, prims in node_mesh:
        prim_list = []
        for mesh_sumber, (pos, nor, uv, idx) in sorted(prims.items()):
            if not idx:
                continue
            data_pos = struct.pack("<%df" % len(pos), *pos)
            data_nor = struct.pack("<%df" % len(nor), *nor)
            data_uv = struct.pack("<%df" % len(uv), *uv)
            kecil = max(idx) < 65536
            data_idx = struct.pack("<%d%s" % (len(idx), "H" if kecil else "I"),
                                   *idx)
            xs, ys, zs = pos[0::3], pos[1::3], pos[2::3]
            acc_pos = w.accessor(w.tambah_buffer(data_pos, 34962), 5126,
                                 len(pos) // 3, "VEC3",
                                 ([min(xs), min(ys), min(zs)],
                                  [max(xs), max(ys), max(zs)]))
            acc_nor = w.accessor(w.tambah_buffer(data_nor, 34962), 5126,
                                 len(nor) // 3, "VEC3")
            acc_uv = w.accessor(w.tambah_buffer(data_uv, 34962), 5126,
                                len(uv) // 2, "VEC2")
            acc_idx = w.accessor(w.tambah_buffer(data_idx, 34963),
                                 5123 if kecil else 5125,
                                 len(idx), "SCALAR")
            no = TEKSTUR_PER_MESH[mesh_sumber]
            prim_list.append({"attributes": {"POSITION": acc_pos,
                                             "NORMAL": acc_nor,
                                             "TEXCOORD_0": acc_uv},
                              "indices": acc_idx,
                              "material": mat_index[
                                  "TeksturC70_0%d_merah" % no]})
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
            "textures": textures, "images": images,
            "samplers": [{"magFilter": 9729, "minFilter": 9987,
                          "wrapS": 10497, "wrapT": 10497}],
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
    tex_path = sys.argv[4:7]
    if len(tex_path) < 3:
        raise SystemExit("perlu 3 path tekstur base color 01/02/03")
    segitiga = baca_gltf(sumber)
    print("segitiga sumber:", len(segitiga))
    tekstur_per_warna, gambar_merah = proses_tekstur(tex_path)
    piksel = [im.load() for im in gambar_merah]
    ukuran_tex = [im.size for im in gambar_merah]

    # node -> mesh sumber -> (posisi, normal, uv, indeks) dedup vertex
    wadah = defaultdict(lambda: defaultdict(
        lambda: ([], [], [], [], {})))
    hitung_node = Counter()
    hitung_mesh = Counter()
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

    for sudut, bb, mesh_sumber in segitiga:
        c = tuple(sum(s[0][k] for s in sudut) / 3.0 for k in range(3))
        node = klasifikasi(c, bb, mesh_sumber)
        hitung_node[node] += 1
        hitung_mesh[mesh_sumber] += 1
        pos, nor, uv_list, idx, peta = wadah[node][mesh_sumber]
        for p_cm, n_cm, uv in sudut:
            p = titik_lokal(node, p_cm)
            p = tuple(round(v / 0.0025) * 0.0025 for v in p)  # snap 2,5mm
            kunci = p + (round(n_cm[0], 1), round(n_cm[1], 1),
                         round(n_cm[2], 1),
                         round(uv[0], 4), round(uv[1], 4))
            if kunci not in peta:
                peta[kunci] = len(pos) // 3
                pos.extend(p)
                nor.extend(n_cm)
                uv_list.extend((uv[0] % 1.0, uv[1] % 1.0))
            idx.append(peta[kunci])
        # Warna pratinjau: sampel tekstur asli pada UV centroid.
        u = sum(s[2][0] for s in sudut) / 3.0
        v = sum(s[2][1] for s in sudut) / 3.0
        W, H = ukuran_tex[mesh_sumber]
        r, g, b = piksel[mesh_sumber][
            min(W - 1, max(0, int((u % 1.0) * W))),
            min(H - 1, max(0, int((v % 1.0) * H)))]
        dunia = [((p[0][0]) * SKALA, p[0][1] * SKALA,
                  (p[0][2] - Z_TENGAH) * SKALA) for p in sudut]
        seg_warna.append((dunia, (r << 16) | (g << 8) | b))

    print("per node:", dict(hitung_node))
    print("per mesh sumber:", dict(hitung_mesh))

    translasi = {"RodaDepan": (0, Y_AS_M, 0),
                 "RodaBelakang": (0, Y_AS_M, Z_BELAKANG_M)}
    node_mesh = []
    for nama in ("Bodi", "LampuRem", "ForkBawah", "RodaDepan",
                 "KepalaKemudi", "LampuDepan", "RodaBelakang"):
        prims = {ms: (pos, nor, uv_list, idx)
                 for ms, (pos, nor, uv_list, idx, _p)
                 in wadah[nama].items()}
        node_mesh.append((nama, translasi.get(nama, (0, 0, 0)), prims))
        verts = sum(len(p[0]) // 3 for p in prims.values())
        tris = sum(len(p[3]) // 3 for p in prims.values())
        print("%s: %d segitiga, %d vertex dedup" % (nama, tris, verts))

    ukuran = tulis_glb(node_mesh, keluar, tekstur_per_warna)
    print("GLB ditulis: %s (%d byte)" % (keluar, ukuran))
    render_pratinjau(seg_warna, pratinjau)

if __name__ == "__main__":
    main()
