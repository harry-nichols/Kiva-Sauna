// Procedural props for the existing site (gate, fence, lamp column, bollard, info board, timber pile, mural, road marking).
// Metres, Y up, origin at the base centre on the ground. Usage: node make-props.mjs
import { Document, NodeIO } from '@gltf-transform/core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.resolve(HERE, "../../models/site");
const TMP = path.join(HERE, 'tmp');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

// ---------- utils ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rnd = mulberry32(1);
const R = (a = 0, b = 1) => a + (b - a) * rnd();
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
// sRGB hex -> linear (glTF vertex colours are linear)
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const lin = (rgb) => rgb.map(s2l);
const jitter = (c, amt) => { const k = 1 + R(-amt, amt); return c.map((v) => Math.min(1, Math.max(0, v * k))); };
const perp = (d) => norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
const rand_unit = () => { const z = R(-1, 1), a = R(0, Math.PI * 2), r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; };

// ---------- mesh builder ----------
class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  get vcount() { return this.p.length / 3; }
  get tris() { return this.i.length / 3; }
  v(p, n, c) { this.p.push(...p); this.n.push(...n); this.c.push(...c); return this.vcount - 1; }
  // pts: centreline; radii per point; cols per point (linear rgb)
  tube(pts, radii, cols, sides) {
    const base = this.vcount;
    let t0 = norm(sub(pts[1], pts[0]));
    let nrm = perp(t0);
    for (let k = 0; k < pts.length; k++) {
      const t = k < pts.length - 1 ? norm(sub(pts[k + 1], pts[k])) : norm(sub(pts[k], pts[k - 1]));
      const tt = k > 0 && k < pts.length - 1 ? norm(add(t, norm(sub(pts[k], pts[k - 1])))) : t;
      nrm = norm(sub(nrm, mul(tt, dot(nrm, tt))));
      const bin = cross(tt, nrm);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const dir = add(mul(nrm, Math.cos(a)), mul(bin, Math.sin(a)));
        this.v(add(pts[k], mul(dir, radii[k])), dir, cols[k]);
      }
    }
    for (let k = 0; k < pts.length - 1; k++) {
      for (let s = 0; s < sides; s++) {
        const a = base + k * sides + s, b = base + k * sides + ((s + 1) % sides);
        const c = a + sides, d = b + sides;
        this.i.push(a, c, b, b, c, d);
      }
    }
  }
  tri(a, b, c, col, nOverride) {
    const n = nOverride || norm(cross(sub(b, a), sub(c, a)));
    const i0 = this.v(a, n, col), i1 = this.v(b, n, col), i2 = this.v(c, n, col);
    this.i.push(i0, i1, i2);
  }
  // diamond / leaf (2 tris): centre, along-axis (leaf length dir), width axis
  leaf(c, ax, wx, L, W, col, nrm) {
    const n = nrm || norm(cross(wx, ax));
    const p0 = add(c, mul(ax, -L * 0.5)), p1 = add(c, mul(wx, W * 0.5)), p2 = add(c, mul(ax, L * 0.5)), p3 = add(c, mul(wx, -W * 0.5));
    const i0 = this.v(p0, n, col), i1 = this.v(p1, n, col), i2 = this.v(p2, n, col), i3 = this.v(p3, n, col);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
}
function writeGLB(file, parts) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('Scene');
  const mesh = doc.createMesh(path.basename(file).replace(/(\.raw)?\.glb$/, ''));
  let tris = 0;
  for (const { m, mat } of parts) {
    if (!m.tris) continue;
    const material = doc.createMaterial(mat.name)
      .setBaseColorFactor(mat.color || [1, 1, 1, 1])
      .setRoughnessFactor(mat.roughness ?? 0.9)
      .setMetallicFactor(0)
      .setDoubleSided(!!mat.doubleSided)
      .setAlphaMode(mat.blend ? 'BLEND' : 'OPAQUE');
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.p)).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.n)).setBuffer(buffer))
      .setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.c)).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(m.vcount > 65535 ? new Uint32Array(m.i) : new Uint16Array(m.i)).setBuffer(buffer))
      .setMaterial(material);
    mesh.addPrimitive(prim);
    tris += m.tris;
  }
  scene.addChild(doc.createNode(path.basename(file).replace(/(\.raw)?\.glb$/, '')).setMesh(mesh));
  return new NodeIO().write(file, doc).then(() => tris);
}

// ---------- simple solids (vertex colours, linear rgb) ----------
const C = (h) => lin(hex(h));
// axis-aligned box, then rotated about Y by ry and about X by rx (radians) around its own centre
function box(m, [cx, cy, cz], [w, h, d], col, { ry = 0, rx = 0, rz = 0 } = {}) {
  const rot = (p) => {
    let [x, y, z] = p;
    if (rz) { const c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; }
    if (rx) { const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; }
    if (ry) { const c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; }
    return [x, y, z];
  };
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const faces = [
    [[1, 0, 0], [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]]],
    [[-1, 0, 0], [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]]],
    [[0, 1, 0], [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]]],
    [[0, -1, 0], [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]]],
    [[0, 0, 1], [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]]],
    [[0, 0, -1], [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]]],
  ];
  for (const [n, q] of faces) {
    const nn = rot(n);
    const ids = q.map((p) => { const r = rot(p); return m.v([r[0] + cx, r[1] + cy, r[2] + cz], nn, col); });
    m.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
}
// vertical cylinder from y0 to y1
function cyl(m, [x, z], y0, y1, r0, r1, col, sides = 8) {
  m.tube([[x, y0, z], [x, y1, z]], [r0, r1], [col, col], sides);
}

// ---------- props ----------
const GREEN = C('#2c5236'), GALV = C('#9aa1a3'), DARKGALV = C('#6f7679');

// Weldmesh panel between x0..x1, posts at ends optional
function meshPanel(m, x0, x1, H, col, { gap = 0.05, wire = 0.2 } = {}) {
  const w = x1 - x0;
  for (const y of [gap + 0.02, H * 0.5, H - 0.03]) box(m, [x0 + w / 2, y, 0], [w, 0.04, 0.03], col);
  const n = Math.round(w / wire);
  for (let k = 0; k <= n; k++) box(m, [x0 + (k / n) * w, gap + (H - gap) / 2, 0], [0.012, H - gap, 0.012], col);
  for (let y = gap + 0.25; y < H - 0.1; y += 0.25) box(m, [x0 + w / 2, y, 0.008], [w, 0.01, 0.01], col);
}
function gate() {
  // Double weldmesh gate, two 2.5 m leaves, 2.2 m high, posts each side (photo: green mesh gate onto the Portway)
  const m = new Mesh();
  const H = 2.2, L = 2.5;
  for (const x of [-L - 0.08, L + 0.08]) box(m, [x, (H + 0.25) / 2, 0], [0.12, H + 0.25, 0.12], GREEN);
  meshPanel(m, -L, -0.02, H, GREEN);
  meshPanel(m, 0.02, L, H, GREEN);
  for (const x of [-L + 0.03, -0.05, 0.05, L - 0.03]) box(m, [x, H / 2 + 0.02, 0], [0.05, H - 0.04, 0.05], GREEN);
  // drop bolt and chain at the centre
  box(m, [-0.12, 1.1, 0.04], [0.16, 0.05, 0.03], DARKGALV);
  return m;
}
function fence() {
  // One 2.5 m weldmesh fence bay with a post at the left end, 2.0 m high
  const m = new Mesh();
  box(m, [-1.25, 1.05, 0], [0.08, 2.1, 0.08], GREEN);
  meshPanel(m, -1.21, 1.25, 2.0, GREEN);
  return m;
}
function lampColumn() {
  // Highway lighting column on the Portway verge: about 10 m, galvanised, single arm with a flat LED lantern
  const m = new Mesh();
  cyl(m, [0, 0], 0, 0.9, 0.11, 0.11, DARKGALV, 10);
  cyl(m, [0, 0], 0.9, 9.6, 0.095, 0.06, GALV, 10);
  m.tube([[0, 9.5, 0], [0.35, 9.85, 0], [1.2, 10.0, 0]], [0.045, 0.04, 0.035], [GALV, GALV, GALV], 6);
  box(m, [1.45, 9.97, 0], [0.65, 0.1, 0.28], DARKGALV, { rz: 0.05 });
  box(m, [1.45, 9.915, 0], [0.5, 0.02, 0.2], C('#e8eef2'), { rz: 0.05 });
  return m;
}
function bollard() {
  const m = new Mesh();
  cyl(m, [0, 0], 0, 0.95, 0.055, 0.055, GALV, 8);
  box(m, [0, 0.97, 0], [0.13, 0.04, 0.13], GALV);
  return m;
}
function infoBoard() {
  // Avon Wildlife Trust style lectern board: two posts, panel about 1.0 x 0.7 m tilted back 35 degrees (photo by the canopy)
  const m = new Mesh();
  const T = C('#5a4430'), FACE = C('#e9e4d2'), BAND = C('#3d6b3e');
  for (const x of [-0.42, 0.42]) box(m, [x, 0.5, 0], [0.09, 1.0, 0.09], T);
  const rx = -0.6, c = Math.cos(rx), sn = Math.sin(rx);
  // place a part at local (dy up the panel, dz out of the face) on the tilted board
  const at = (dy, dz) => [0, 1.05 + dy * c - dz * sn, 0.02 + dy * sn + dz * c];
  box(m, at(0, 0), [1.08, 0.78, 0.06], T, { rx });
  box(m, at(0, 0.032), [0.98, 0.66, 0.01], FACE, { rx });
  box(m, at(0.26, 0.039), [0.98, 0.12, 0.01], BAND, { rx });
  box(m, at(-0.08, 0.039), [0.4, 0.3, 0.01], C('#7aa6c2'), { rx });
  return m;
}
function timberPile(seed) {
  // Weathered planks and sleepers stacked on bearers, about 3.6 x 1.2 m and 0.6 m high (photos along the north wall of the shed)
  rnd = mulberry32(seed);
  const m = new Mesh();
  const cols = ['#8a7b68', '#7a6c5b', '#9a8a74', '#6e6153', '#a39279'].map(C);
  for (const x of [-1.2, 0, 1.2]) box(m, [x, 0.05, 0], [0.1, 0.1, 1.3], C('#4d4136'));
  let y = 0.1;
  for (let layer = 0; layer < 5; layer++) {
    const sleeper = layer === 0 && R() < 0.8;
    const th = sleeper ? 0.12 : 0.05, wd = sleeper ? 0.22 : R(0.12, 0.2);
    let z = -0.55;
    while (z < 0.55) {
      const len = R(2.6, 3.8), x = R(-0.25, 0.25);
      box(m, [x, y + th / 2, z + wd / 2], [len, th, wd], jitter(cols[Math.floor(R() * cols.length)], 0.12), { ry: R(-0.06, 0.06) });
      z += wd + R(0.01, 0.06);
    }
    y += th + 0.005;
    if (R() < 0.3) break;
  }
  return m;
}
function muralWall(seed) {
  // Painted plywood hoarding panels, 1.2 m wide and 1.0 m high, on timber posts: the bright mural along the hardstanding
  rnd = mulberry32(seed);
  const m = new Mesh();
  const paints = ['#d8342b', '#f2b51c', '#2f7fc1', '#3fa34d', '#8a4fb0', '#f07a1f', '#e85d9c', '#20b3b0'].map(C);
  const N = 6, W = 1.2, H = 1.0;
  for (let k = 0; k < N; k++) {
    const x = (k - (N - 1) / 2) * W;
    const a = paints[Math.floor(R() * paints.length)], b = paints[Math.floor(R() * paints.length)];
    box(m, [x, 0.1 + H / 2, 0], [W - 0.02, H, 0.03], a);
    // a painted shape on each face: a band and a blob, in a second colour
    for (const s of [1, -1]) {
      box(m, [x, 0.1 + R(0.25, 0.75), s * 0.018], [W - 0.1, R(0.12, 0.3), 0.006], b);
      box(m, [x + R(-0.3, 0.3), 0.1 + R(0.3, 0.7), s * 0.022], [R(0.2, 0.4), R(0.2, 0.4), 0.006], paints[Math.floor(R() * paints.length)], { rz: R(-0.6, 0.6) });
    }
    box(m, [x - W / 2, 0.6, -0.05], [0.07, 1.2, 0.07], C('#5a4a3a'));
  }
  box(m, [N * W / 2, 0.6, -0.05], [0.07, 1.2, 0.07], C('#5a4a3a'));
  return m;
}
function ringMarking() {
  // Faded painted turning circle on the tarmac inside the Portway gate, about 8 m across
  const m = new Mesh();
  const col = C('#b9b6ad'), n = [0, 1, 0], R0 = 3.9, R1 = 4.05, S = 64;
  for (let k = 0; k < S; k++) {
    const a0 = (k / S) * Math.PI * 2, a1 = ((k + 1) / S) * Math.PI * 2;
    const p = (r, a) => [r * Math.cos(a), 0.02, r * Math.sin(a)];
    const i0 = m.v(p(R0, a0), n, col), i1 = m.v(p(R1, a0), n, col), i2 = m.v(p(R1, a1), n, col), i3 = m.v(p(R0, a1), n, col);
    m.i.push(i0, i2, i1, i0, i3, i2);
  }
  return m;
}

const mat = (name, extra = {}) => ({ name, roughness: 0.85, ...extra });
const jobs = [
  ['gate_mesh', [{ m: gate(), mat: mat('powder_coat', { roughness: 0.6 }) }]],
  ['fence_mesh', [{ m: fence(), mat: mat('powder_coat', { roughness: 0.6 }) }]],
  ['lamp_column', [{ m: lampColumn(), mat: mat('galvanised', { roughness: 0.5 }) }]],
  ['bollard', [{ m: bollard(), mat: mat('galvanised', { roughness: 0.5 }) }]],
  ['info_board', [{ m: infoBoard(), mat: mat('board') }]],
  ['timber_pile', [{ m: timberPile(7), mat: mat('weathered_timber', { roughness: 0.95 }) }]],
  ['mural_wall', [{ m: muralWall(9), mat: mat('painted_ply', { roughness: 0.8 }) }]],
  ['ring_marking', [{ m: ringMarking(), mat: mat('road_paint', { roughness: 0.9 }) }]],
];
const bin = path.join(HERE, 'node_modules/.bin/gltf-transform');
const report = [];
for (const [name, parts] of jobs) {
  const raw = path.join(TMP, name + '.raw.glb'), out = path.join(OUT, name + '.glb');
  const tris = await writeGLB(raw, parts);
  execFileSync(bin, ['dedup', raw, raw], { stdio: 'ignore' });
  execFileSync(bin, ['meshopt', raw, out], { stdio: 'ignore' });
  report.push({ name, tris, KB: (fs.statSync(out).size / 1024).toFixed(1) });
}
console.table(report);
