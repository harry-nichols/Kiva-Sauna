// Extras for the photoreal models: boards with softened edges, UVs in metres for the shared scanned textures
// (models/popup/tex), a tint per part, and ambient occlusion baked into the vertex colours.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {MeshBVH} from 'three-mesh-bvh';
import {Model} from './kit.mjs';

export const UV_SPAN = 4;            // metres covered by UV 0..1; library.js uses the same number
const D2R = Math.PI / 180, V3 = THREE.Vector3;
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class RealModel extends Model {
  constructor(name, seed = 7) { super(name); this.rand = seeded(seed); this.real = true; }
  // Every part gets: uv (metres, already offset) and a flat tint. opts: tint (0..1.3 or [r,g,b]), grain 'x'|'y'|'z', noAO
  add(mat, geo, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1], opts = {}) {
    if (this.alias?.[mat]) { const [k, t] = this.alias[mat]; mat = k; opts = {...opts, tint: (opts.tint ?? 1) * t}; }
    if (this.mats.get(mat)?.map) opts = {...opts, keepUV: true};
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!opts.keepUV) projectUV(g, opts.grain, [this.rand() * 1.9, this.rand() * 1.9]);
    const n = g.attributes.position.count, t = opts.tint ?? 1, c = Array.isArray(t) ? t : [t, t, t];
    if (!g.attributes.color) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    g.clearGroups(); g.morphAttributes = {};
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R)), new V3(...scl)));
    faceOut(g);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  // A sawn board: chamfered edges, split along its length so the baked shading has somewhere to live
  board(mat, size, pos, rot = [0, 0, 0], opts = {}) {
    return this.add(mat, chamferBox(size, opts.ch ?? .004, opts.seg ?? .4), pos, rot, [1, 1, 1], {tint: .82 + this.rand() * .32, ...opts});
  }
  // The kit's plain boxes and beams become boards, so older models pick up soft edges and shading unchanged
  box(mat, size, pos, rot, scl) { return scl ? super.box(mat, size, pos, rot, scl) : this.board(mat, size, pos, rot, {ch: .003, seg: .6}); }
  boxB(mat, [w, h, d], [x, y, z], rot) { return this.box(mat, [w, h, d], [x, y + h / 2, z], rot); }
  beam(mat, w, h, a, b) {
    const A = new V3(...a), B = new V3(...b), dir = B.clone().sub(A), len = dir.length(), g = chamferBox([w, h, len], .003, .6);
    const m = new THREE.Matrix4().lookAt(new V3(), dir, Math.abs(dir.y / len) > .99 ? new V3(1, 0, 0) : new V3(0, 1, 0)).setPosition(A.add(B).multiplyScalar(.5));
    projectUV(g, 'z', [this.rand() * 1.9, this.rand() * 1.9]); g.applyMatrix4(m);
    return this.add(mat, g, undefined, undefined, undefined, {keepUV: true, tint: .82 + this.rand() * .32});
  }
  // Quads given as [a,b,c,d] corners with a normal each (or one flat normal) and uv in metres
  quads(mat, list, opts = {}) {
    const P = [], N = [], U = [], C = [];
    for (const q of list) {
      const p = q.p.map(v => new V3(...v)), f = new V3().subVectors(p[1], p[0]).cross(new V3().subVectors(p[2], p[0]));
      if (f.lengthSq() < 1e-14) f.subVectors(p[2], p[0]).cross(new V3().subVectors(p[3], p[0]));
      f.normalize();
      for (const i of [0, 1, 2, 0, 2, 3]) {
        P.push(...q.p[i]); N.push(...(q.n ? q.n[i] : [f.x, f.y, f.z])); U.push(...fold(q.uv[i])); const t = q.t ?? 1; C.push(t, t, t);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return this.add(mat, g, undefined, undefined, undefined, {...opts, keepUV: true});
  }
  // Bake ambient occlusion from every part plus the ground into the vertex colours
  bake({rays = 48, reach = 1.1, floor = .3, skip = []} = {}) {
    const solids = []; for (const [k, l] of this.parts) if (!skip.includes(k)) solids.push(...l.map(g => { const c = new THREE.BufferGeometry(); c.setAttribute('position', g.attributes.position.clone()); return c; }));
    const gr = new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2).toNonIndexed(); const gp = new THREE.BufferGeometry(); gp.setAttribute('position', gr.attributes.position); solids.push(gp);
    const bvh = new MeshBVH(mergeGeometries(solids)), memo = new Map(), rnd = seeded(99), dirs = [];
    for (let i = 0; i < rays; i++) { const r = Math.sqrt((i + .5) / rays), a = i * 2.39996; dirs.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]); }
    const ray = new THREE.Ray(), n = new V3(), t = new V3(), b = new V3(), p = new V3();
    for (const [k, l] of this.parts) { if (skip.includes(k)) continue; for (const g of l) {
      const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color;
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i).normalize();
        const id = [p.x, p.y, p.z, n.x, n.y, n.z].map(v => Math.round(v * 400)).join();
        let ao = memo.get(id);
        if (ao === undefined) {
          t.set(Math.abs(n.y) > .9 ? 1 : 0, Math.abs(n.y) > .9 ? 0 : 1, 0).cross(n).normalize(); b.crossVectors(n, t); let o = 0;
          for (const d of dirs) {
            ray.origin.copy(p).addScaledVector(n, .006); ray.direction.set(0, 0, 0).addScaledVector(t, d[0]).addScaledVector(b, d[1]).addScaledVector(n, d[2]).normalize();
            const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, reach); if (h) o += 1 - h.distance / reach;
          }
          ao = 1 - o / dirs.length; memo.set(id, ao);
        }
        const s = floor + (1 - floor) * Math.pow(ao, 1.25); C.setXYZ(i, C.getX(i) * s, C.getY(i) * s, C.getZ(i) * s);
      }
    } }
    return this;
  }
}

// Turn round any triangle that faces against its own normals
function faceOut(g) {
  const P = g.attributes.position, N = g.attributes.normal, a = new V3(), b = new V3(), c = new V3(), n = new V3(), t = new V3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); b.cross(c);
    n.set(0, 0, 0); for (let k = 0; k < 3; k++) n.add(t.fromBufferAttribute(N, i + k));
    if (b.dot(n) < 0) for (const A of Object.values(g.attributes)) for (let k = 0; k < A.itemSize; k++) { const q = A.array, u = (i + 1) * A.itemSize + k, w = (i + 2) * A.itemSize + k; [q[u], q[w]] = [q[w], q[u]]; }
  }
}
const fold = ([u, v]) => [u / UV_SPAN, v / UV_SPAN];
// Box-project UVs in metres, with u (the grain) along the longest side unless told otherwise
function projectUV(g, grain, off) {
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new V3()), P = g.attributes.position, N = g.attributes.normal, mn = g.boundingBox.min;
  const ax = grain ?? (s.x >= s.y && s.x >= s.z ? 'x' : s.y >= s.z ? 'y' : 'z'), U = new Float32Array(P.count * 2);
  // whole triangles share a projection, so nothing smears
  const v = new V3(), n = new V3();
  for (let i = 0; i < P.count; i += 3) {
    n.set(0, 0, 0); for (let k = 0; k < 3; k++) n.add(v.fromBufferAttribute(N, i + k));
    const a = {x: Math.abs(n.x), y: Math.abs(n.y), z: Math.abs(n.z)}, m = a.x >= a.y && a.x >= a.z ? 'x' : a.y >= a.z ? 'y' : 'z';
    let axes = ['x', 'y', 'z'].filter(k => k !== m); if (axes[1] === ax) axes.reverse();
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, i + k).sub(mn); U.set(fold([v[axes[0]] + (s[axes[0]] > 2 ? 0 : off[0]), v[axes[1]] + (s[axes[1]] > 2 ? 0 : off[1])]), (i + k) * 2); }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
}

export function chamferBox([w, h, d], c, seg) {
  c = Math.min(c, w * .3, h * .3, d * .3);
  const dims = [w, h, d], L = dims.indexOf(Math.max(...dims)), A = (L + 1) % 3, B = (L + 2) % 3;
  const a = dims[A] / 2, b = dims[B] / 2, l = dims[L] / 2, n = Math.max(1, Math.round(dims[L] / seg));
  const ring = [[a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]];
  const P = [], N = [], put = (t, r, nl, nr) => { const v = [0, 0, 0], m = [0, 0, 0]; v[L] = t; v[A] = r[0]; v[B] = r[1]; m[L] = nl; m[A] = nr[0]; m[B] = nr[1]; P.push(...v); N.push(...m); };
  const flat = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let k = 0; k < 8; k++) {
    const p = ring[k], q = ring[(k + 1) % 8], f = k >> 1, np = flat[f], nq = k % 2 ? flat[(f + 1) % 4] : np;
    for (let s = 0; s < n; s++) { const t0 = -l + 2 * l * s / n, t1 = -l + 2 * l * (s + 1) / n;
      put(t0, p, 0, np); put(t0, q, 0, nq); put(t1, q, 0, nq); put(t0, p, 0, np); put(t1, q, 0, nq); put(t1, p, 0, np); }
  }
  for (const e of [1, -1]) for (let k = 1; k < 7; k++) { const t = [ring[0], ring[k], ring[k + 1]]; if (e < 0) t.reverse(); t.forEach(r => put(e * l, r, e, [0, 0])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}
// Solid of revolution with crisp or smooth profile, axis along Z. profile: [radius, z]
export function lathe(profile, seg) { return new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2); }
