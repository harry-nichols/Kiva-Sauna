// Small kit for building real-size models with three.js geometry and writing compressed GLBs.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, KHRMaterialsEmissiveStrength, EXTTextureWebP} from '@gltf-transform/extensions';
import {dedup, weld, quantize, meshopt, prune} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import fs from 'node:fs';

export {THREE};
// Where the models go
export const OUT = process.env.OUT || new URL('../../models/popup', import.meta.url).pathname;
fs.mkdirSync(OUT, {recursive: true});
const D2R = Math.PI / 180;

export class Model {
  constructor(name) { this.name = name; this.parts = new Map(); this.mats = new Map(); }
  mat(key, o) { this.mats.set(key, o); return key; }
  // add a geometry (consumed) with a material key, position, rotation (degrees, XYZ), scale
  add(mat, geo, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R)),
      new THREE.Vector3(...scl));
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  // box by size and centre
  box(mat, [w, h, d], pos, rot, scl) { return this.add(mat, new THREE.BoxGeometry(w, h, d), pos, rot, scl); }
  // box sitting on y = pos[1]
  boxB(mat, [w, h, d], [x, y, z], rot) { return this.add(mat, new THREE.BoxGeometry(w, h, d), [x, y + h / 2, z], rot); }
  cyl(mat, rT, rB, h, pos, rot, seg = 16) { return this.add(mat, new THREE.CylinderGeometry(rT, rB, h, seg), pos, rot); }
  // cylinder between two points
  rod(mat, r, a, b, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
    return this.add(mat, g);
  }
  // beam (square section w x h) between two points; "up" keeps the section level
  beam(mat, w, h, a, b) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
    const g = new THREE.BoxGeometry(w, h, len);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, Math.abs(dir.y / len) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
    m.setPosition(A.clone().add(B).multiplyScalar(.5));
    g.applyMatrix4(m);
    return this.add(mat, g);
  }
  // extrude a 2D shape (in x,y) along z by depth, centred on z
  extrude(mat, shape, depth, pos, rot, bevel = 0) {
    const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12});
    g.translate(0, 0, -depth / 2);
    return this.add(mat, g, pos, rot);
  }
  stats() { let t = 0; for (const l of this.parts.values()) for (const g of l) t += g.attributes.position.count / 3; return Math.round(t); }
  bounds() { const b = new THREE.Box3(); for (const l of this.parts.values()) for (const g of l) { g.computeBoundingBox(); b.union(g.boundingBox); } return b; }

  async write(file) {
    const doc = new Document(); const buf = doc.createBuffer();
    const scene = doc.createScene(this.name); const root = doc.createNode(this.name); scene.addChild(root);
    const texCache = new Map();
    for (const [key, list] of this.parts) {
      const o = this.mats.get(key) || {};
      for (const p of list) if (!p.attributes.normal) p.computeVertexNormals();
      const g = mergeGeometries(list, false);
      const c = new THREE.Color(o.color ?? 0xffffff);
      const mat = doc.createMaterial(key).setBaseColorFactor([c.r, c.g, c.b, o.opacity ?? 1])
        .setRoughnessFactor(o.roughness ?? .85).setMetallicFactor(o.metalness ?? 0).setDoubleSided(!!o.doubleSide);
      if (o.opacity != null && o.opacity < 1) mat.setAlphaMode('BLEND');
      if (o.alphaTest) mat.setAlphaMode('MASK').setAlphaCutoff(o.alphaTest);
      if (o.emissive != null) { const e = new THREE.Color(o.emissive); mat.setEmissiveFactor([e.r, e.g, e.b]);
        if (o.emissiveStrength) mat.setExtension('KHR_materials_emissive_strength', doc.createExtension(KHRMaterialsEmissiveStrength).createEmissiveStrength().setEmissiveStrength(o.emissiveStrength)); }
      const prim = doc.createPrimitive().setMaterial(mat)
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.attributes.position.array)).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.attributes.normal.array)).setBuffer(buf));
      if (this.real) {   // photoreal models: UVs for the shared scanned textures, baked shading in COLOR_0
        prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setNormalized(true).setArray(Uint8Array.from(g.attributes.color.array, v => Math.max(0, Math.min(255, Math.round(v / 1.3 * 51) * 5)))).setBuffer(buf));
        prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(g.attributes.uv.array)).setBuffer(buf));
      }
      if (o.map) {
        if (!texCache.has(o.map)) texCache.set(o.map, doc.createTexture(o.map).setImage(fs.readFileSync(new URL(o.map, import.meta.url))).setMimeType(o.map.endsWith('.png') ? 'image/png' : o.map.endsWith('.webp') ? 'image/webp' : 'image/jpeg'));
        if (o.map.endsWith('.webp')) doc.createExtension(EXTTextureWebP).setRequired(true);
        mat.setBaseColorTexture(texCache.get(o.map));
        prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(g.attributes.uv.array).map((v, i) => i % 2 ? 1 - v : v)).setBuffer(buf));
      }
      const mesh = doc.createMesh(key).addPrimitive(prim);
      root.addChild(doc.createNode(key).setMesh(mesh));
    }
    await MeshoptEncoder.ready;
    await doc.transform(dedup(), weld(), quantize({quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12}),
      meshopt({encoder: MeshoptEncoder, level: 'medium'}), prune({keepAttributes: !!this.real}));
    doc.getRoot().getAsset().generator = 'kiva-sauna popup kit';
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder});
    await io.write(file, doc);
    return fs.statSync(file).size;
  }
}

export const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);

// The lists of models that the page reads, one line a model: the key, the name and note for the Add list, and the size [x, y, z] in metres when
// it isn't turned. The file is the key with .glb, unless there are files: then each copy placed takes the next one. paint holds the colours that take turns
export const writeList = (file, name, by, rows) => fs.writeFileSync(`${OUT}/${file}`, `// Written by tools/popup-models/${by}: don't edit it by hand. What the fields mean is in kit.mjs there\nexport const ${name} = [\n${rows.map(r => ' ' + JSON.stringify(r)).join(',\n')}\n];\n`);
