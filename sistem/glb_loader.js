// Loader GLB minimal (binary glTF 2.0) karena vendor three tidak membawa
// GLTFLoader. Mendukung: buffer BIN, accessor posisi/normal/uv/indeks,
// material PBR (baseColorFactor, metallic, roughness, emissive, doubleSided),
// node dengan translation/rotation(quaternion)/scale/matrix.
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

  const buatMaterial = (def) => {
    const pbr = (def && def.pbrMetallicRoughness) || {};
    const fc = pbr.baseColorFactor || [1, 1, 1, 1];
    const opsi = {
      color: new THREE.Color(fc[0], fc[1], fc[2]),
      metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0,
      roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 1,
      side: def && def.doubleSided ? THREE.DoubleSide : THREE.FrontSide
    };
    if (fc[3] !== undefined && fc[3] < 1) {
      opsi.transparent = true;
      opsi.opacity = fc[3];
    }
    let mat;
    if (typeof THREE.MeshStandardMaterial === 'function') {
      mat = new THREE.MeshStandardMaterial(opsi);
    } else {
      mat = new THREE.MeshLambertMaterial({ color: opsi.color, side: opsi.side });
    }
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
    // bodi (material bernama "Bodi") bisa diganti per kendaraan.
    buatSalinan(warnaBodiHex) {
      const salinan = scene.clone(true);
      const cacheMat = new Map();
      salinan.traverse((o) => {
        if (o.isMesh && o.material) {
          if (!cacheMat.has(o.material)) {
            const klon = o.material.clone();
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
