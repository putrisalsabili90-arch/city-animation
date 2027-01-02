// Loader GLB minimal (binary glTF 2.0) karena vendor three tidak membawa
// GLTFLoader. Mendukung: buffer BIN, accessor posisi/normal/uv/indeks,
// material toon polos (baseColorFactor, baseColorTexture embedded dari
// bufferView, emissive, doubleSided; metallic/roughness GLB sengaja
// diabaikan agar warna asli Cub tidak tercuci env PBR jadi pink),
// node dengan translation/rotation(quaternion)/scale/matrix.
// Varian warna tekstur: material bernama "TeksturC70_0X_<warna>" dipilih
// per instans oleh buatSalinan(hex) (merah/hijau/biru/kuning).
// API:
//   uraiGLB(arrayBuffer, THREE) -> { scene, node: {nama: Object3D},
//                                    buatSalinan(warnaBodiHex) }
//   muatModelGLB(THREE, url)    -> Promise<hasil uraiGLB>
function uraiGLB(arrayBuffer, THREE) {
  const dv = new DataView(arrayBuffer);
  if (dv.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) {
    throw new Error('GLB: magic tidak valid');
  }
  if (dv.getUint32(4, true) !== 2) throw new Error('GLB: versi bukan 2');
  let offset = 12;
  let gltf = null;
  let bin = null;
  while (offset + 8 <= dv.byteLength) {
    const panjang = dv.getUint32(offset, true);
    const tipe = dv.getUint32(offset + 4, true);
    const isi = arrayBuffer.slice(offset + 8, offset + 8 + panjang);
    if (tipe === 0x4e4f534a) {           // JSON
      gltf = JSON.parse(new TextDecoder('utf-8').decode(isi));
    } else if (tipe === 0x004e4942) {    // BIN\0
      bin = isi;
    }
    offset += 8 + panjang;
  }
  if (!gltf) throw new Error('GLB: chunk JSON hilang');

  const bacaAccessor = (idx) => {
    const acc = gltf.accessors[idx];
    const bv = gltf.bufferViews[acc.bufferView];
    const mulai = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const nKomp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
    const jumlah = acc.count * nKomp;
    let nilai;
    if (acc.componentType === 5126) {
      nilai = new Float32Array(bin, mulai, jumlah);
    } else if (acc.componentType === 5125) {
      nilai = new Uint32Array(bin, mulai, jumlah);
    } else if (acc.componentType === 5123) {
      nilai = new Uint16Array(bin, mulai, jumlah);
    } else if (acc.componentType === 5121) {
      nilai = new Uint8Array(bin, mulai, jumlah);
    } else {
      throw new Error('GLB: componentType tidak didukung ' + acc.componentType);
    }
    // Salin agar aman dari alignment/umur buffer sumber.
    return { nilai: nilai.slice(), nKomp, count: acc.count };
  };

  // Tekstur embedded: image dari bufferView -> Blob URL -> Image.
  const buatTekstur = (indeksTekstur) => {
    const defTekstur = (gltf.textures || [])[indeksTekstur];
    if (!defTekstur) return null;
    const defGambar = (gltf.images || [])[defTekstur.source];
    if (!defGambar || defGambar.bufferView === undefined) return null;
    const bv = gltf.bufferViews[defGambar.bufferView];
    const mulai = bv.byteOffset || 0;
    const bytes = new Uint8Array(bin, mulai, bv.byteLength);
    let tekstur = null;
    if (typeof THREE.Texture === 'function') {
      tekstur = new THREE.Texture();
    } else if (typeof THREE.DataTexture === 'function') {
      tekstur = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    }
    if (!tekstur) return null;
    tekstur.name = defGambar.name || ('tekstur' + indeksTekstur);
    tekstur.userData = {
      mimeType: defGambar.mimeType || '',
      byteLength: bv.byteLength,
      embedded: true
    };
    // UV glTF berorigin kiri-atas: jangan flip.
    tekstur.flipY = false;
    if (THREE.SRGBColorSpace !== undefined) {
      tekstur.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding !== undefined) {
      tekstur.encoding = THREE.sRGBEncoding;
    }
    const sampler = (gltf.samplers || [])[defTekstur.sampler] || {};
    const wrap = (v) => (v === 33071 ? THREE.ClampToEdgeWrapping
      : v === 33648 ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping);
    if (THREE.RepeatWrapping !== undefined) {
      tekstur.wrapS = wrap(sampler.wrapS);
      tekstur.wrapT = wrap(sampler.wrapT);
    }
    if (THREE.LinearFilter !== undefined) {
      tekstur.magFilter = sampler.magFilter === 9728
        ? THREE.NearestFilter : THREE.LinearFilter;
      tekstur.minFilter = (sampler.minFilter === 9728 ||
        sampler.minFilter === 9984 || sampler.minFilter === 9986)
        ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
    }
    tekstur.generateMipmaps = true;
    tekstur.anisotropy = 4;
    if (typeof document !== 'undefined' && typeof Image !== 'undefined' &&
        typeof Blob !== 'undefined' && typeof URL !== 'undefined' &&
        URL.createObjectURL) {
      const url = URL.createObjectURL(new Blob([bytes.slice()],
        { type: defGambar.mimeType || 'image/jpeg' }));
      const gambar = new Image();
      gambar.onload = () => {
        tekstur.image = gambar;
        tekstur.needsUpdate = true;
        URL.revokeObjectURL(url);
      };
      gambar.src = url;
    }
    return tekstur;
  };
  const textures = (gltf.textures || []).map((_, i) => buatTekstur(i));

  const buatMaterial = (def) => {
    const pbr = (def && def.pbrMetallicRoughness) || {};
    const fc = pbr.baseColorFactor || [1, 1, 1, 1];
    const opsi = {
      color: new THREE.Color(fc[0], fc[1], fc[2]),
      metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0,
      roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 1,
      side: def && def.doubleSided ? THREE.DoubleSide : THREE.FrontSide
    };
    if (pbr.baseColorTexture &&
        textures[pbr.baseColorTexture.index]) {
      opsi.map = textures[pbr.baseColorTexture.index];
    }
    if (fc[3] !== undefined && fc[3] < 1) {
      opsi.transparent = true;
      opsi.opacity = fc[3];
    }
    // GLB ini hanya Motor Cub (kendaraan): toon polos seperti karakter,
    // tekstur atlas + varian warna asli dipertahankan, tanpa env/metallic
    // PBR yang mencuci merah/hijau/biru/kuning jadi pink (screenshot v145).
    let mat = null;
    if (typeof buatMaterialToon === 'function') {
      mat = buatMaterialToon(THREE, {
        color: opsi.color, map: opsi.map || undefined, side: opsi.side,
        transparent: opsi.transparent, opacity: opsi.opacity
      });
    }
    if (!mat && typeof THREE.MeshToonMaterial === 'function') {
      mat = new THREE.MeshToonMaterial({
        color: opsi.color, map: opsi.map || null, side: opsi.side,
        transparent: !!opsi.transparent, opacity: opsi.opacity ?? 1
      });
    }
    if (!mat) {
      mat = new THREE.MeshLambertMaterial({
        color: opsi.color, side: opsi.side, map: opsi.map || null
      });
    }
    // Warna Cub terlalu gelap (screenshot Jack): atlas C70 sendiri gelap
    // dan tangga toon karakter [150,215,255] menenggelamkannya. Tangga
    // khusus Cub lebih terang + pengali warna 1,30; hue 4 varian utuh.
    if (mat.isMeshToonMaterial && typeof THREE.DataTexture === 'function') {
      const tanggaCub = new THREE.DataTexture(
        new Uint8Array([195, 235, 255]), 3, 1, THREE.LuminanceFormat);
      if (THREE.NearestFilter !== undefined) {
        tanggaCub.minFilter = tanggaCub.magFilter = THREE.NearestFilter;
      }
      tanggaCub.needsUpdate = true;
      mat.gradientMap = tanggaCub;
    }
    if (mat.color && typeof mat.color.multiplyScalar === 'function') {
      mat.color.multiplyScalar(1.30);
    }
    mat.userData = Object.assign({}, mat.userData,
      { modePBR: 'toon_kendaraan', toonKendaraan: true,
        toonOutlineCub: true, cerahCub: 1.30 });
    if (def && def.emissiveFactor && mat.emissive) {
      const e = def.emissiveFactor;
      mat.emissive = new THREE.Color(e[0], e[1], e[2]);
    }
    mat.name = (def && def.name) || '';
    return mat;
  };
  const materials = (gltf.materials || []).map(buatMaterial);

  const geometries = (gltf.meshes || []).map((meshDef) =>
    (meshDef.primitives || []).map((prim) => {
      const geo = new THREE.BufferGeometry();
      const pos = bacaAccessor(prim.attributes.POSITION);
      geo.setAttribute('position',
        new THREE.BufferAttribute(pos.nilai, 3));
      if (prim.attributes.NORMAL !== undefined) {
        const nor = bacaAccessor(prim.attributes.NORMAL);
        geo.setAttribute('normal', new THREE.BufferAttribute(nor.nilai, 3));
      }
      if (prim.attributes.TEXCOORD_0 !== undefined) {
        const uv = bacaAccessor(prim.attributes.TEXCOORD_0);
        geo.setAttribute('uv', new THREE.BufferAttribute(uv.nilai, 2));
      }
      if (prim.indices !== undefined) {
        const idx = bacaAccessor(prim.indices);
        geo.setIndex(new THREE.BufferAttribute(idx.nilai, 1));
      }
      if (typeof geo.computeBoundingSphere === 'function') {
        geo.computeBoundingSphere();
      }
      return { geo, material: prim.material };
    }));

  // Outline toon seperti karakter: inverted hull BackSide 0x1b1210.
  // Geometri GLB berkoordinat kendaraan (bukan terpusat), jadi outline
  // TIDAK diskala dari origin (akan bergeser); vertex digeser sepanjang
  // normal 0,011 m. Anak mesh agar ikut roda/kemudi berputar.
  const matOutlineCub = typeof THREE.MeshBasicMaterial === 'function'
    ? new THREE.MeshBasicMaterial({ color: 0x1b1210, side: THREE.BackSide })
    : null;
  const tambahOutlineCub = (mesh) => {
    if (!matOutlineCub || !mesh.geometry ||
        typeof mesh.geometry.clone !== 'function') return;
    const geo = mesh.geometry.clone();
    const pos = geo.attributes && geo.attributes.position;
    const nor = geo.attributes && geo.attributes.normal;
    if (!pos || !nor || pos.count !== nor.count) return;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i,
        pos.getX(i) + nor.getX(i) * 0.011,
        pos.getY(i) + nor.getY(i) * 0.011,
        pos.getZ(i) + nor.getZ(i) * 0.011);
    }
    pos.needsUpdate = true;
    if (typeof geo.computeBoundingSphere === 'function') {
      geo.computeBoundingSphere();
    }
    const outline = new THREE.Mesh(geo, matOutlineCub);
    outline.name = mesh.name + ':outlineCub';
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.userData.outlineCub = true;
    mesh.add(outline);
  };

  const buatNode = (idx) => {
    const def = gltf.nodes[idx];
    const obj = new THREE.Group();
    obj.name = def.name || ('node' + idx);
    if (def.matrix && typeof THREE.Matrix4 === 'function') {
      const m = new THREE.Matrix4();
      m.fromArray(def.matrix);
      m.decompose(obj.position, obj.quaternion, obj.scale);
    } else {
      if (def.translation) obj.position.fromArray(def.translation);
      if (def.rotation && obj.quaternion) obj.quaternion.fromArray(def.rotation);
      if (def.scale) obj.scale.fromArray(def.scale);
    }
    if (def.mesh !== undefined) {
      const meshDef = gltf.meshes[def.mesh];
      geometries[def.mesh].forEach((prim, i) => {
        const mat = prim.material !== undefined
          ? materials[prim.material] : buatMaterial(null);
        const mesh = new THREE.Mesh(prim.geo, mat);
        mesh.name = (meshDef.name || obj.name) +
          (mat.name ? ':' + mat.name : ':' + i);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        tambahOutlineCub(mesh);
        obj.add(mesh);
      });
    }
    (def.children || []).forEach((anak) => obj.add(buatNode(anak)));
    return obj;
  };

  const scene = new THREE.Group();
  scene.name = 'GLBScene';
  const sceneDef = gltf.scenes[gltf.scene || 0];
  (sceneDef.nodes || []).forEach((idx) => scene.add(buatNode(idx)));

  const petaNode = (akar) => {
    const peta = {};
    akar.traverse((o) => { if (o.name) peta[o.name] = o; });
    return peta;
  };

  return {
    scene,
    node: petaNode(scene),
    gltf,
    // Salinan per instans: geometri dibagi, material diklon agar warna
    // bodi bisa diganti per kendaraan. Untuk tekstur C70, material
    // "TeksturC70_0X_<warna>" ditukar ke varian hue-shift warna terpilih
    // (merah = tekstur asli); material lama "Bodi" diganti warnanya.
    buatSalinan(warnaBodiHex) {
      const namaWarna = {
        0xc1272d: 'merah', 0x1e7a46: 'hijau',
        0x1d5fa8: 'biru', 0xe8a91f: 'kuning'
      }[warnaBodiHex] || 'merah';
      const perNama = {};
      materials.forEach((m) => { if (m.name) perNama[m.name] = m; });
      const salinan = scene.clone(true);
      const cacheMat = new Map();
      salinan.traverse((o) => {
        if (o.isMesh && o.material) {
          if (!cacheMat.has(o.material)) {
            let sumber = o.material;
            const cocok = /^TeksturC70_(0[123])_\w+$/.exec(sumber.name || '');
            if (cocok) {
              const varian = perNama['TeksturC70_' + cocok[1] + '_' + namaWarna];
              if (varian) sumber = varian;
            }
            const klon = sumber.clone();
            if (klon.name === 'Bodi' && warnaBodiHex !== undefined &&
                klon.color && typeof klon.color.setHex === 'function') {
              klon.color.setHex(warnaBodiHex);
            }
            cacheMat.set(o.material, klon);
          }
          o.material = cacheMat.get(o.material);
        }
      });
      return { scene: salinan, node: petaNode(salinan) };
    }
  };
}

function muatModelGLB(THREE, url) {
  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('fetch tidak tersedia'));
  }
  const alamat = (typeof document !== 'undefined' && document.baseURI)
    ? new URL(url, document.baseURI).href : url;
  return fetch(alamat).then((res) => {
    if (!res.ok) throw new Error('GLB HTTP ' + res.status + ': ' + url);
    return res.arrayBuffer();
  }).then((buf) => uraiGLB(buf, THREE));
}
