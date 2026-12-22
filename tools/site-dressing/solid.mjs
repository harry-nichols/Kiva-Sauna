// Small helper for props made of flat-coloured boxes and a few pictures: collects quads by material and writes models/site/<name>.glb.
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP} from '@gltf-transform/extensions';
import {dedup, meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import fs from 'node:fs';


const here = new URL('./', import.meta.url);
const lin = h => [16, 8, 0].map(s => { const c = (h >> s & 255) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

export function solid() {
  const parts = {};
  const quad = (part, pts, n, uv = [[0, 0], [0, 0], [0, 0], [0, 0]]) => {
    const g = parts[part] ??= {p: [], n: [], t: [], i: []}, b = g.p.length / 3;
    pts.forEach((q, k) => { g.p.push(...q); g.n.push(...n); g.t.push(...uv[k]); });
    g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const box = (part, [x, y, z], [w, h, d]) => {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2];
    quad(part, [[X[1], Y[0], Z[1]], [X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]]], [1, 0, 0]);
    quad(part, [[X[0], Y[0], Z[0]], [X[0], Y[0], Z[1]], [X[0], Y[1], Z[1]], [X[0], Y[1], Z[0]]], [-1, 0, 0]);
    quad(part, [[X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]]], [0, 1, 0]);
    quad(part, [[X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]]], [0, 0, 1]);
    quad(part, [[X[1], Y[0], Z[0]], [X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]]], [0, 0, -1]);
  };
  // colours: {part: 0xrrggbb}; pictures: {part: file beside this script}
  const save = async (name, colours, pictures = {}) => {
    const doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh(name), out = new URL(`../../models/site/${name}.glb`, here);
    if (Object.keys(pictures).length) doc.createExtension(EXTTextureWebP).setRequired(true);
    for (const [part, g] of Object.entries(parts)) {
      const mat = doc.createMaterial(name + '_' + part).setRoughnessFactor(.7).setMetallicFactor(0), pic = pictures[part];
      if (pic) mat.setBaseColorTexture(doc.createTexture(part).setImage(fs.readFileSync(new URL(pic, here))).setMimeType('image/webp'));
      else mat.setBaseColorFactor([...lin(colours[part]), 1]);
      const acc = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf);
      const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(g.i))).setAttribute('POSITION', acc('VEC3', new Float32Array(g.p))).setAttribute('NORMAL', acc('VEC3', new Float32Array(g.n)));
      if (pic) prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(g.t)));
      mesh.addPrimitive(prim);
    }
    doc.createScene('Scene').addChild(doc.createNode(name).setMesh(mesh));
    await MeshoptEncoder.ready;
    await doc.transform(dedup(), meshopt({encoder: MeshoptEncoder, level: 'medium'}));
    await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder}).write(out.pathname, doc);
    console.log(name + '.glb', (fs.statSync(out).size / 1024).toFixed(1), 'KB', Object.values(parts).reduce((t, g) => t + g.i.length / 3, 0), 'triangles');
  };
  return {quad, box, save};
}
