// Procedural props for the existing site (Portway gate, chain-link fence, floodlight post, bollard, info board, timber pile, mural).
// Metres, Y up, origin at the base centre on the ground. Usage: node make-props.mjs [name ...]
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
// ---------- Portway gate (from Harry's photos, December 2026) ----------
// Local frame: x along the fence line (+x is on your right as you look out through the gate from the site),
// z = 0 on the gate line, +z into the site. Origin at the middle of the gateway on the ground.
const TIMBER_DARK = C('#2e2b26'), BLACK = C('#1f2122'), RUST = C('#6a3f26'), SIGN = C('#e6e3d6');
function chainLinkBay(frame, cloth, x0, x1, H, { post = true } = {}) {
  // black steel posts and top rail, chain-link cloth as one see-through sheet
  const w = x1 - x0;
  if (post) box(frame, [x0, H / 2, 0], [0.06, H, 0.06], BLACK);
  box(frame, [x0 + w / 2, H - 0.02, 0], [w, 0.035, 0.035], BLACK);
  box(frame, [x0 + w / 2, 0.08, 0], [w, 0.01, 0.01], BLACK);
  box(cloth, [x0 + w / 2, 0.05 + (H - 0.07) / 2, 0], [w, H - 0.07, 0.004], C('#3a3d3e'));
}
function portwayGate() {
  const frame = new Mesh(), cloth = new Mesh();
  const W = 5.0, H = 2.0, L = W / 2;
  // dark timber gate posts, 200 mm square, either side of the opening
  for (const x of [-L - 0.14, L + 0.14]) box(frame, [x, 1.2, 0], [0.2, 2.4, 0.2], TIMBER_DARK);
  // green weldmesh double gate on 50 mm box frames
  for (const [x0, x1] of [[-L, -0.02], [0.02, L]]) {
    const w = x1 - x0, cx = x0 + w / 2;
    for (const y of [0.1, H * 0.55, H]) box(frame, [cx, y, 0], [w, 0.05, 0.05], GREEN);
    for (const x of [x0 + 0.025, x1 - 0.025]) box(frame, [x, (H + 0.1) / 2, 0], [0.05, H - 0.1, 0.05], GREEN);
    const n = Math.round(w / 0.2);
    for (let k = 1; k < n; k++) box(frame, [x0 + (k / n) * w, (H + 0.1) / 2, 0], [0.01, H - 0.1, 0.01], GREEN);
    for (let y = 0.3; y < H - 0.05; y += 0.2) box(frame, [cx, y, 0.006], [w, 0.008, 0.008], GREEN);
  }
  // drop bolt in the middle, chain and padlock on the right post, white notice board on the right leaf
  box(frame, [-0.06, 0.45, 0.05], [0.03, 0.9, 0.03], DARKGALV);
  for (let k = 0; k < 6; k++) box(frame, [L + 0.02 - k * 0.05, 1.2 - k * 0.06, 0.06], [0.05, 0.02, 0.02], DARKGALV, { rz: 0.8 });
  box(frame, [1.05, 1.05, -0.03], [0.8, 0.75, 0.02], SIGN);
  // four galvanised drop bollards just inside the gate
  for (const x of [-2.2, -1.05, 0.25, 1.4]) { box(frame, [x, 0.4, 0.75], [0.1, 0.8, 0.1], GALV); box(frame, [x, 0.81, 0.75], [0.12, 0.02, 0.12], GALV); }
  // curved steel track set in the tarmac: a half circle about the right-hand post
  {
    const cx = L + 0.14, R0 = 2.62, R1 = 2.7, S = 40, n = [0, 1, 0];
    for (let k = 0; k < S; k++) {
      const a0 = Math.PI * (k / S), a1 = Math.PI * ((k + 1) / S);
      const p = (r, a) => [cx - r * Math.cos(a), 0.015, r * Math.sin(a)];
      const i0 = frame.v(p(R0, a0), n, RUST), i1 = frame.v(p(R1, a0), n, RUST), i2 = frame.v(p(R1, a1), n, RUST), i3 = frame.v(p(R0, a1), n, RUST);
      frame.i.push(i0, i1, i2, i0, i2, i3);
    }
  }
  // to the right: a short chain-link panel, then the black steel side gate with a diagonal brace
  const x0 = L + 0.24;
  chainLinkBay(frame, cloth, x0, x0 + 1.6, 2.0, { post: false });
  const g0 = x0 + 1.6, g1 = g0 + 2.4, gh = 1.9;
  for (const x of [g0, g1 + 0.06]) box(frame, [x, 1.05, 0], [0.08, 2.1, 0.08], BLACK);
  for (const y of [0.1, gh / 2, gh]) box(frame, [(g0 + g1) / 2, y, 0], [g1 - g0 - 0.08, 0.04, 0.04], BLACK);
  for (const x of [g0 + 0.06, g1 - 0.02]) box(frame, [x, gh / 2 + 0.05, 0], [0.04, gh - 0.1, 0.04], BLACK);
  const dl = Math.hypot(g1 - g0 - 0.1, gh - 0.2);
  box(frame, [(g0 + g1) / 2, gh / 2 + 0.05, 0], [dl, 0.03, 0.03], BLACK, { rz: Math.atan2(gh - 0.2, g1 - g0 - 0.1) });
  box(frame, [g1 - 0.25, 1.0, 0.04], [0.12, 0.05, 0.03], BLACK);
  box(cloth, [(g0 + g1) / 2, gh / 2 + 0.05, 0.01], [g1 - g0 - 0.1, gh - 0.1, 0.004], C('#3a3d3e'));
  return { frame, cloth };
}
function chainLink() {
  // One 2.5 m bay of the chain-link fence along the Portway, 2.0 m high, post at the left end
  const frame = new Mesh(), cloth = new Mesh();
  chainLinkBay(frame, cloth, -1.25, 1.25, 2.0);
  return { frame, cloth };
}
function floodlightPost() {
  // The car park's one lamp post, at the end of the mural (photos e1ca6a33 and 7dfdab86): about 6.5 m, grey steel with its lower third painted
  // blue, a round sign at head height and two floodlights splayed at the top. In site axes (x east, z south). Which way the lights face is approximate.
  const m = new Mesh(), BLUE = C('#1f8fdc'), BLACK = C('#24272a'), LENS = C('#e8eef2');
  cyl(m, [0, 0], 0, 0.95, 0.1, 0.1, BLUE, 10);
  cyl(m, [0, 0], 0.95, 1.0, 0.1, 0.07, BLUE, 10);
  cyl(m, [0, 0], 1.0, 2.4, 0.07, 0.066, BLUE, 10);
  cyl(m, [0, 0], 2.4, 6.3, 0.066, 0.05, GALV, 10);
  // round sign, 0.5 m across: the face looks east down the T, the back is painted blue
  const a = 1.3, out = [Math.sin(a), 0, Math.cos(a)], side = [Math.cos(a), 0, -Math.sin(a)];
  const disc = (rad, d, col, front) => {
    const mid = add([0, 2.15, 0], mul(out, d)), n = mul(out, front ? 1 : -1), N = 20;
    const at = (k) => add(mid, add(mul(side, Math.cos(k / N * 2 * Math.PI) * rad), [0, Math.sin(k / N * 2 * Math.PI) * rad, 0]));
    for (let k = 0; k < N; k++) front ? m.tri(mid, at(k), at(k + 1), col, n) : m.tri(mid, at(k + 1), at(k), col, n);
  };
  disc(0.25, 0.09, C('#c22a26'), true); disc(0.19, 0.095, C('#e9eae6'), true); disc(0.25, 0.085, BLUE, false);
  for (const ry of [-1.75, 0.95]) {   // one over the parking strip, one over the T
    const at = (reach, y) => [Math.sin(ry) * reach, y, Math.cos(ry) * reach];
    m.tube([[0, 6.25, 0], at(0.18, 6.27), at(0.3, 6.36)], [0.025, 0.025, 0.025], [BLACK, BLACK, BLACK], 6);
    box(m, at(0.32, 6.42), [0.5, 0.1, 0.42], BLACK, { rx: -0.7, ry });
    box(m, at(0.32 + 0.056 * Math.sin(0.7), 6.42 - 0.056 * Math.cos(0.7)), [0.44, 0.012, 0.36], LENS, { rx: -0.7, ry });
  }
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
const mat = (name, extra = {}) => ({ name, roughness: 0.85, ...extra });
const jobs = [
  ...[['gate_portway', portwayGate()], ['chainlink_fence', chainLink()]].map(([n, { frame, cloth }]) => [n, [
    { m: frame, mat: mat('painted_steel', { roughness: 0.6 }) },
    { m: cloth, mat: { name: 'chain_link', color: [1, 1, 1, 0.13], blend: true, doubleSided: true, roughness: 0.7 } }]]),
  ['floodlight_post', [{ m: floodlightPost(), mat: mat('painted_steel', { roughness: 0.5 }) }]],
  ['info_board', [{ m: infoBoard(), mat: mat('board') }]],
  ['timber_pile', [{ m: timberPile(7), mat: mat('weathered_timber', { roughness: 0.95 }) }]],
  ['mural_wall', [{ m: muralWall(9), mat: mat('painted_ply', { roughness: 0.8 }) }]],
];
const bin = path.join(HERE, 'node_modules/.bin/gltf-transform');
const report = [];
for (const [name, parts] of jobs) {
  if (process.argv.length > 2 && !process.argv.includes(name)) continue;
  const raw = path.join(TMP, name + '.raw.glb'), out = path.join(OUT, name + '.glb');
  const tris = await writeGLB(raw, parts);
  execFileSync(bin, ['dedup', raw, raw], { stdio: 'ignore' });
  execFileSync(bin, ['meshopt', raw, out], { stdio: 'ignore' });
  report.push({ name, tris, KB: (fs.statSync(out).size / 1024).toFixed(1) });
}
console.table(report);
