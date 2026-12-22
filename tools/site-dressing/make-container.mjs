// The green 20 ft shipping container beside the stairs to the car park. Usage: npm install && node make-container.mjs
// Metres, Y up, origin on the ground at the middle. Long side along X. The painted end is +X and the painted long side is +Z; the doors are
// at -X, which no photo shows yet, so they are the standard pattern. The two paintings in container/ are Harry's photo of 22 Dec 2026, straightened,
// with plain paint where brambles hid the steel. Outside size: ISO 20 ft, 6.06 x 2.44 x 2.59 m, which also fits the 2021 LiDAR roof.
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP} from '@gltf-transform/extensions';
import {dedup, meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import fs from 'node:fs';

const here = new URL('./', import.meta.url), out = new URL('../../models/site/container.glb', here);
const L = 6.06, W = 2.44, H = 2.59, POST = .12, RAIL = .13, DEEP = .036;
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
// A pressed-steel wall seen from outside, running left to right along `dir` from `from`, facing `face`. The picture covers the whole side, posts included.
const wall = (part, width, from, dir, face, folds) => {
  const at = (s, d, y) => [from[0] + dir[0] * s - face[0] * d, y, from[1] + dir[1] * s - face[1] * d];
  const pts = [[POST, 0]], pitch = (width - 2 * POST) / folds;
  for (let k = 0; k < folds; k++) for (const [f, d] of [[.26, 0], [.5, DEEP], [.76, DEEP], [1, 0]]) pts.push([POST + pitch * (k + f), d]);
  const lo = RAIL, hi = H - RAIL;
  for (let k = 1; k < pts.length; k++) {
    const [s0, d0] = pts[k - 1], [s1, d1] = pts[k], l = Math.hypot(s1 - s0, d1 - d0), a = (s1 - s0) / l, b = (d1 - d0) / l;
    quad(part, [at(s0, d0, lo), at(s1, d1, lo), at(s1, d1, hi), at(s0, d0, hi)], [face[0] * a + dir[0] * b, 0, face[1] * a + dir[1] * b],
      [[s0 / width, 1 - lo / H], [s1 / width, 1 - lo / H], [s1 / width, 1 - hi / H], [s0 / width, 1 - hi / H]]);
  }
};
wall('side', L, [-L / 2, W / 2 - .01], [1, 0], [0, 1], 20);
wall('end', W, [L / 2 - .01, W / 2], [0, -1], [1, 0], 8);
wall('green', L, [L / 2, -W / 2 + .01], [-1, 0], [0, -1], 20);
// Frame, corner castings and roof
for (const x of [-1, 1]) for (const z of [-1, 1]) {
  box('frame', [x * (L - POST) / 2, H / 2, z * (W - POST) / 2], [POST, H - .02, POST]);
  for (const y of [.06, H - .06]) box('cast', [x * (L - .178) / 2, y, z * (W - .162) / 2], [.186, .12, .17]);
}
for (const y of [RAIL / 2 + .01, H - RAIL / 2 - .01]) {
  for (const z of [-1, 1]) box('frame', [0, y, z * (W - .06) / 2], [L - .2, RAIL, .06]);
  for (const x of [-1, 1]) box('frame', [x * (L - .06) / 2, y, 0], [.06, RAIL, W - .2]);
}
box('roof', [0, H - .05, 0], [L - .1, .03, W - .1]);
for (let k = 0; k < 26; k++) box('roof', [-L / 2 + .2 + k * (L - .4) / 25, H - .03, 0], [.11, .02, W - .2]);
// Doors: two leaves, four locking bars with handles, hinges
for (const z of [-1, 1]) {
  box('green', [-L / 2 + .05, H / 2, z * .55], [.05, H - 2 * RAIL, 1.08]);
  for (const y of [.55, 1.02, 1.5, 1.98]) box('green', [-L / 2 + .03, y, z * .55], [.03, .28, .98]);
  for (const s of [.22, .8]) {
    box('cast', [-L / 2 + .005, H / 2, z * s], [.034, H - .16, .034]);
    box('cast', [-L / 2 - .005, 1.1, z * (s + .12)], [.02, .03, .3]);
  }
  for (const y of [.4, 1, 1.6, 2.2]) box('frame', [-L / 2 + .02, y, z * 1.09], [.05, .14, .08]);
}
box('frame', [-L / 2 + .06, H / 2, 0], [.05, H - 2 * RAIL, .03]);

const doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh('container'); doc.createExtension(EXTTextureWebP).setRequired(true);
const lin = h => [16, 8, 0].map(s => { const c = (h >> s & 255) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const COL = {green: 0x283d2a, frame: 0x243526, cast: 0x30372f, roof: 0x59625a};
for (const [name, g] of Object.entries(parts)) {
  const mat = doc.createMaterial('container_' + name).setRoughnessFactor(.7).setMetallicFactor(0);
  if (COL[name]) mat.setBaseColorFactor([...lin(COL[name]), 1]);
  else mat.setBaseColorTexture(doc.createTexture(name).setImage(fs.readFileSync(new URL(`container/${name}.webp`, here))).setMimeType('image/webp'));
  const acc = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(g.i))).setAttribute('POSITION', acc('VEC3', new Float32Array(g.p))).setAttribute('NORMAL', acc('VEC3', new Float32Array(g.n)));
  if (!COL[name]) prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(g.t)));
  mesh.addPrimitive(prim);
}
doc.createScene('Scene').addChild(doc.createNode('container').setMesh(mesh));
await MeshoptEncoder.ready;
await doc.transform(dedup(), meshopt({encoder: MeshoptEncoder, level: 'medium'}));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder}).write(out.pathname, doc);
console.log('container.glb', (fs.statSync(out).size / 1024).toFixed(1), 'KB', Object.values(parts).reduce((t, g) => t + g.i.length / 3, 0), 'triangles');
