// Procedural bare winter trees / scrub / ivy / bramble GLBs for the Bristol site model.
// Metres, Y up, origin at base centre on ground. Deterministic (seeded).
// Usage: node make-trees.mjs   (writes raw GLBs, then compresses via gltf-transform CLI)
import { Document, NodeIO } from '@gltf-transform/core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.resolve(HERE, '../../models/site');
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

// polyline walker: returns points of a growing branch
function walk(start, dir, length, segs, { noise = 0.15, droop = 0, up = 0, outward = null, out = 0 }) {
  const pts = [start];
  let d = norm(dir), p = start;
  const step = length / segs;
  for (let i = 0; i < segs; i++) {
    const f = (i + 1) / segs;
    d = add(d, mul(rand_unit(), noise));
    d[1] += up * (1 - f) - droop * f;
    if (outward) d = add(d, mul(outward, out));
    d = norm(d);
    p = add(p, mul(d, step));
    pts.push(p);
  }
  return pts;
}
function pointAt(pts, t) {
  const f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f));
  return { p: lerp3(pts[k], pts[k + 1], f - k), d: norm(sub(pts[k + 1], pts[k])), k, f };
}
function childDir(d, angle, az) {
  const n = perp(d), b = cross(d, n);
  const pp = add(mul(n, Math.cos(az)), mul(b, Math.sin(az)));
  return norm(add(mul(d, Math.cos(angle)), mul(pp, Math.sin(angle))));
}

// twig haze: fan of thin single triangles (slivers)
function hazeFan(m, p, dir, count, L, w, col, droop = 0.6) {
  for (let i = 0; i < count; i++) {
    let d = norm(add(dir, mul(rand_unit(), 0.7)));
    d[1] -= droop * R(0.4, 1); d = norm(d);
    const l = L * R(0.5, 1.1);
    const a = perp(d);
    const ww = w * R(0.6, 1.2);
    const tip = add(p, mul(d, l));
    // slightly bent upward normal for nicer lighting
    m.tri(add(p, mul(a, -ww)), add(p, mul(a, ww)), tip, jitter(col, 0.15), norm(add(cross(a, d), [0, 0.6, 0])));
  }
}

// ---------- BIRCH ----------
const C = {
  birchWhite: hex('#e8e4dc'), birchBand: hex('#3b3431'), birchBase: hex('#4d4642'),
  twig: hex('#5a3f3a'), scrub: hex('#6b5b4e'), ivy: hex('#2f4a22'),
  cane: hex('#5b2f2a'), bramLeaf: hex('#3b5a2a'), dead: hex('#7a5a3a'), oakBark: hex('#5d554c'),
};

function birch(seed, H) {
  rnd = mulberry32(seed);
  const bark = new Mesh(), haze = new Mesh();
  const lean = [R(-1, 1) * 0.06, 1, R(-1, 1) * 0.06];
  const r0 = 0.012 * H + 0.03; // base radius
  const trunkSegs = Math.round(H / 0.8);
  const trunk = walk([0, -0.1, 0], lean, H * 1.02, trunkSegs, { noise: 0.035, up: 0.02 });
  const tr = trunk.map((_, k) => { const f = k / trunkSegs; return Math.max(0.006, r0 * Math.pow(1 - f, 0.9) * (1 + 0.25 * Math.max(0, 0.08 - f) / 0.08)); });
  // colour rings: dark fissured base, white with dark bands above, purple-brown at very top
  const tc = trunk.map((p, k) => {
    const f = k / trunkSegs, h = p[1];
    let c = C.birchWhite;
    if (h < 1.6) c = lerp3(C.birchBase, C.birchWhite, Math.pow(Math.max(0, h) / 1.6, 1.5));
    else if (rnd() < 0.28) c = lerp3(C.birchWhite, C.birchBand, R(0.5, 0.85));
    if (f > 0.78) c = lerp3(c, C.twig, (f - 0.78) / 0.22);
    return lin(jitter(c, 0.04));
  });
  bark.tube(trunk, tr, tc, 5);

  const colByR = (r) => {
    // thick = white, thin = purple brown
    const t = Math.min(1, Math.max(0, (r - 0.012) / 0.045));
    return lin(jitter(lerp3(C.twig, C.birchWhite, t), 0.06));
  };
  const hazeCol = lin(C.twig);

  function branch(start, dir, L, r, level) {
    const segs = [4, 3, 2][level - 1];
    const sides = [4, 3, 3][level - 1];
    const droop = [0.18, 0.4, 0.9][level - 1];
    const pts = walk(start, dir, L, segs, { noise: 0.18 + 0.06 * level, droop, up: level === 1 ? 0.12 : 0 });
    const rr = pts.map((_, k) => Math.max(0.0035, r * (1 - 0.8 * k / segs)));
    bark.tube(pts, rr, rr.map(colByR), sides);
    if (level < 3) {
      const n = level === 1 ? Math.round(R(2.5, 3.5) + L * 0.2) : Math.round(R(1, 2.2));
      for (let i = 0; i < n; i++) {
        const t = R(0.3, 0.95);
        const { p, d } = pointAt(pts, t);
        const cd = childDir(d, R(0.5, 0.9), R(0, Math.PI * 2));
        branch(p, cd, L * R(0.35, 0.55) * (1.1 - t * 0.4), r * R(0.45, 0.6), level + 1);
      }
      // drooping haze on level-2 branches too
      if (level === 2) {
        for (let i = 0; i < 1; i++) { const { p, d } = pointAt(pts, R(0.4, 1)); hazeFan(haze, p, d, 3, L * 0.45, 0.016, hazeCol, 1.0); }
      }
    } else {
      // pendulous twig end: haze fan of hanging slivers
      const end = pts[pts.length - 1], d = norm(sub(end, pts[pts.length - 2]));
      hazeFan(haze, end, d, 7, R(0.5, 0.9) * (H / 12), 0.024, hazeCol, 1.2);
      const mid = pointAt(pts, 0.5);
      hazeFan(haze, mid.p, mid.d, 3, R(0.4, 0.7) * (H / 12), 0.02, hazeCol, 1.2);
    }
  }
  // main branches along trunk from ~35% height, spiral
  const nMain = Math.round(8 + H * 0.5);
  let az = R(0, 6.28);
  for (let i = 0; i < nMain; i++) {
    const t = lerp(0.32, 0.93, (i + R(0, 0.6)) / nMain);
    const { p, d } = pointAt(trunk, t);
    az += 2.39996 + R(-0.4, 0.4);
    const ang = lerp(1.05, 0.45, t) + R(-0.15, 0.15); // lower branches more spreading
    const L = H * lerp(0.32, 0.14, t) * R(0.8, 1.15);
    const rt = tr[Math.min(tr.length - 1, Math.round(t * trunkSegs))];
    branch(p, childDir(d, ang, az), L, Math.min(rt * 0.6, 0.012 + 0.04 * (1 - t)), 1);
  }
  // twig haze at top
  hazeFan(haze, trunk[trunk.length - 1], [0, 1, 0], 10, H * 0.06, 0.01, hazeCol, 0.4);
  return { bark, haze };
}

// ---------- SCRUB (sallow / hazel) ----------
function scrub(seed, H, W) {
  rnd = mulberry32(seed);
  const bark = new Mesh(), haze = new Mesh();
  const hazeCol = lin(hex('#4f4038'));
  const nStems = Math.round(R(10, 14));
  for (let s = 0; s < nStems; s++) {
    const a = R(0, Math.PI * 2), rr = R(0, 0.35);
    const base = [Math.cos(a) * rr, -0.05, Math.sin(a) * rr];
    const outward = norm([Math.cos(a) + R(-0.3, 0.3), 0, Math.sin(a) + R(-0.3, 0.3)]);
    const tilt = R(0.12, 0.5) * (W / H);
    const L = H * R(0.65, 1.1);
    const pts = walk(base, add([0, 1, 0], mul(outward, tilt)), L, 7, { noise: 0.08, outward, out: 0.05, droop: 0.05 });
    const r = R(0.018, 0.04);
    const radii = pts.map((_, k) => Math.max(0.004, r * (1 - 0.85 * k / 7)));
    const cols = pts.map((p) => lin(jitter(lerp3(hex('#5a4c42'), C.scrub, Math.min(1, p[1] / 1.5)), 0.08)));
    bark.tube(pts, radii, cols, 5);
    const nb = Math.round(R(4, 6));
    for (let i = 0; i < nb; i++) {
      const t = R(0.3, 0.92);
      const { p, d } = pointAt(pts, t);
      const cd = childDir(d, R(0.35, 0.75), R(0, Math.PI * 2));
      const bl = L * R(0.2, 0.38);
      const bp = walk(p, cd, bl, 3, { noise: 0.15, up: 0.1 });
      const br = r * R(0.3, 0.45);
      bark.tube(bp, bp.map((_, k) => Math.max(0.003, br * (1 - 0.8 * k / 3))), bp.map(() => lin(jitter(C.scrub, 0.1))), 3);
      // upright twig haze
      hazeFan(haze, bp[bp.length - 1], cd, 4, bl * 0.5, 0.011, hazeCol, -0.3);
      hazeFan(haze, bp[1], cd, 1, bl * 0.4, 0.01, hazeCol, -0.3);
    }
    hazeFan(haze, pts[pts.length - 1], norm(sub(pts[7], pts[6])), 7, L * 0.15, 0.008, hazeCol, -0.2);
  }
  return { bark, haze };
}

// ---------- IVY TRUNK ----------
function ivyTrunk(seed) {
  rnd = mulberry32(seed);
  const bark = new Mesh(), ivy = new Mesh(), haze = new Mesh();
  const H = 7;
  const segs = 16;
  const trunk = walk([0, -0.1, 0], [R(-0.05, 0.05), 1, R(-0.05, 0.05)], H, segs, { noise: 0.04 });
  const r0 = 0.24;
  const tr = trunk.map((_, k) => Math.max(0.03, r0 * (1 - 0.75 * k / segs) * (k === 0 ? 1.25 : 1)));
  bark.tube(trunk, tr, trunk.map(() => lin(jitter(C.oakBark, 0.08))), 7);
  const twigCol = lin(C.twig);
  // bare upper branches
  const branches = [];
  for (let i = 0; i < 5; i++) {
    const t = R(0.55, 0.95);
    const { p, d } = pointAt(trunk, t);
    const cd = childDir(d, R(0.5, 0.9), i * 1.3 + R(0, 0.6));
    const L = R(1.8, 3.0) * (1.2 - t * 0.5);
    const pts = walk(p, cd, L, 5, { noise: 0.15, up: 0.1, droop: 0.1 });
    const r = tr[Math.round(t * segs)] * 0.5;
    bark.tube(pts, pts.map((_, k) => Math.max(0.006, r * (1 - 0.8 * k / 5))), pts.map(() => lin(jitter(C.oakBark, 0.08))), 5);
    branches.push({ pts, t });
    for (let j = 0; j < 4; j++) {
      const q = pointAt(pts, R(0.3, 0.95));
      const cd2 = childDir(q.d, R(0.4, 0.8), R(0, 6.28));
      const bp = walk(q.p, cd2, L * R(0.3, 0.45), 3, { noise: 0.2 });
      bark.tube(bp, bp.map((_, k) => Math.max(0.004, r * 0.4 * (1 - 0.8 * k / 3))), bp.map(() => lin(jitter(lerp3(C.oakBark, C.twig, 0.5), 0.08))), 3);
      hazeFan(haze, bp[bp.length - 1], cd2, 8, 0.5, 0.01, twigCol, 0.2);
    }
  }
  // ivy clusters on trunk surface
  const ivyLeaf = (c, out, size) => {
    const ax = norm(add(add([0, 1, 0], mul(rand_unit(), 0.8)), mul(out, -0.2)));
    const wx = norm(cross(out, ax));
    const n = norm(add(out, mul(rand_unit(), 0.5)));
    const ax2 = norm(cross(wx, n));
    const col = lin(jitter(lerp3(C.ivy, hex('#3d5e2b'), rnd() * 0.6), 0.18));
    ivy.leaf(c, ax2, wx, size * 1.1, size, col, n);
  };
  let leaves = 0;
  const ivyTop = 5.6;
  for (let i = 0; i < 270; i++) {
    const h = ivyTop * Math.pow(rnd(), 0.8);
    const t = h / H;
    const { p } = pointAt(trunk, Math.min(1, t));
    const rt = tr[Math.min(segs, Math.round(t * segs))];
    const a = R(0, Math.PI * 2);
    const out = [Math.cos(a), 0, Math.sin(a)];
    const bush = R(0.02, 0.28) * (h > 1 ? 1 : 0.6); // adult ivy bushes out
    const cc = add(p, mul(out, rt + bush));
    const n = Math.round(R(7, 12));
    for (let k = 0; k < n; k++) {
      const off = mul(rand_unit(), R(0.03, 0.17) + bush * 0.4);
      let c = add(cc, off);
      // keep outside bark
      const rel = sub(c, p); rel[1] = 0;
      if (len(rel) < rt + 0.01) c = add(p, add(mul(norm(rel), rt + 0.015), [0, c[1] - p[1], 0]));
      const o = norm([c[0] - p[0], R(-0.2, 0.3), c[2] - p[2]]);
      ivyLeaf(c, o, R(0.06, 0.11));
      leaves++;
    }
  }
  // ivy creeping a little onto the lowest branch bases
  for (const b of branches.slice(0, 3)) {
    for (let k = 0; k < 25; k++) {
      const q = pointAt(b.pts, R(0, 0.35));
      const o = norm(add(perp(q.d), mul(rand_unit(), 0.8)));
      ivyLeaf(add(q.p, mul(o, R(0.04, 0.12))), o, R(0.05, 0.09));
    }
  }
  return { bark, ivy, haze };
}

// ---------- BRAMBLE ----------
function bramble(seed, SX, SZ, H) {
  rnd = mulberry32(seed);
  const cane = new Mesh(), leaf = new Mesh();
  const ex = SX / 2, ez = SZ / 2;
  const leafAt = (c, big = 1, deadBias = 0.3) => {
    const n = norm(add([0, 1, 0], mul(rand_unit(), 0.9)));
    const ax = perp(n), wx = cross(n, ax);
    const ang = R(0, 6.28);
    const a2 = add(mul(ax, Math.cos(ang)), mul(wx, Math.sin(ang)));
    const w2 = cross(n, a2);
    const dead = rnd() < deadBias;
    const base = dead ? lerp3(C.dead, hex('#5e4630'), rnd()) : lerp3(C.bramLeaf, hex('#4a3a30'), rnd() * 0.35);
    const s = R(0.07, 0.13) * big;
    leaf.leaf(c, a2, w2, s * 1.2, s, lin(jitter(base, 0.15)), norm(add(n, [0, 0.5, 0])));
  };
  const nCanes = 26;
  for (let i = 0; i < nCanes; i++) {
    const a = R(0, Math.PI * 2);
    const r0 = Math.sqrt(rnd()) * 0.55;
    const P0 = [Math.cos(a) * ex * r0, -0.03, Math.sin(a) * ez * r0];
    const a2 = a + R(-0.9, 0.9);
    const r2 = R(0.6, 1.05);
    const P2 = [Math.cos(a2) * ex * r2, R(-0.05, 0.25), Math.sin(a2) * ez * r2];
    const mid = lerp3(P0, P2, 0.5);
    const dm = Math.hypot(mid[0] / ex, mid[2] / ez);
    const apex = H * Math.max(0.25, 1 - dm * dm) * R(0.65, 1.05);
    const P1 = [mid[0], apex * 2 - (P0[1] + P2[1]) / 2, mid[2]];
    const segs = 6;
    const pts = [];
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, u = 1 - t;
      const p = add(add(mul(P0, u * u), mul(P1, 2 * u * t)), mul(P2, t * t));
      pts.push(add(p, k > 0 && k < segs ? mul(rand_unit(), 0.05) : [0, 0, 0]));
    }
    const r = R(0.007, 0.012);
    cane.tube(pts, pts.map((_, k) => r * (1 - 0.6 * k / segs)), pts.map(() => lin(jitter(C.cane, 0.12))), 3);
    // leaf clumps along cane
    for (let k = 1; k < segs; k++) {
      if (rnd() < 0.75) {
        const n = Math.round(R(1, 3));
        for (let j = 0; j < n; j++) leafAt(add(pts[k], mul(rand_unit(), 0.12)), 1.6, 0.35);
      }
    }
  }
  // dense leaf mound core (green on top/outside, dead brown low/inside)
  for (let i = 0; i < 380; i++) {
    const a = R(0, 6.28), rr = Math.sqrt(rnd());
    const x = Math.cos(a) * ex * rr * 0.95, z = Math.sin(a) * ez * rr * 0.95;
    const hmax = H * 0.92 * Math.max(0, 1 - rr * rr);
    const y = hmax * Math.pow(rnd(), 0.45);
    const deadBias = y < 0.35 ? 0.65 : 0.25;
    leafAt([x, y, z], 2.1, deadBias);
  }
  return { cane, leaf };
}

// ---------- glTF writing ----------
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

const BARK = (name = 'bark') => ({ name, roughness: 0.9 });
const HAZE = { name: 'twig_haze', color: [1, 1, 1, 0.35], blend: true, doubleSided: true, roughness: 0.95 };

const jobs = [];
for (const [name, seed, H] of [['birch_a', 11, 9], ['birch_b', 23, 12], ['birch_c', 37, 15]]) {
  const { bark, haze } = birch(seed, H);
  jobs.push([name, [{ m: bark, mat: BARK('birch_bark') }, { m: haze, mat: HAZE }]]);
}
for (const [name, seed, H, W] of [['scrub_a', 101, 3.8, 4], ['scrub_b', 202, 4.6, 4.8]]) {
  const { bark, haze } = scrub(seed, H, W);
  jobs.push([name, [{ m: bark, mat: BARK('scrub_bark') }, { m: haze, mat: HAZE }]]);
}
{
  const { bark, ivy, haze } = ivyTrunk(303);
  jobs.push(['ivy_trunk', [{ m: bark, mat: BARK('bark') }, { m: ivy, mat: { name: 'ivy', roughness: 0.45, doubleSided: true } }, { m: haze, mat: HAZE }]]);
}
for (const [name, seed, SX, SZ] of [['bramble_a', 404, 3, 2.5], ['bramble_b', 505, 3.2, 2.4]]) {
  const { cane, leaf } = bramble(seed, SX, SZ, 1.2);
  jobs.push([name, [{ m: cane, mat: BARK('cane') }, { m: leaf, mat: { name: 'bramble_leaf', roughness: 0.75, doubleSided: true } }]]);
}

const bin = path.join(HERE, 'node_modules/.bin/gltf-transform');
const report = [];
for (const [name, parts] of jobs) {
  const raw = path.join(TMP, name + '.raw.glb');
  const tris = await writeGLB(raw, parts);
  const w = path.join(TMP, name + '.weld.glb');
  const out = path.join(OUT, name + '.glb');
  execFileSync(bin, ['weld', raw, w], { stdio: 'ignore' });
  execFileSync(bin, ['dedup', w, w], { stdio: 'ignore' });
  execFileSync(bin, ['meshopt', w, out], { stdio: 'ignore' });
  const kb = (fs.statSync(out).size / 1024).toFixed(1);
  report.push({ name, tris, parts: parts.map((p) => `${p.mat.name}:${p.m.tris}`).join(' '), rawKB: (fs.statSync(raw).size / 1024).toFixed(0), KB: kb });
}
console.table(report);
