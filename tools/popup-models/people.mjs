// Realistic people for scale, dressed for a winter sauna. Nobody real: bodies, faces, skin, hair and shoes come from
// the CC0 MakeHuman character data (npm package ara3d-data; only its data files are read, no code from it runs).
// Coats, dry robes, hats, scarves, towels and mugs are generated here to fit each body.
//
//   npm run people      in tools/: fetches the data (100 MB), runs this script and then people-lite.mjs, which adds the lighter copies
// By itself, node people.mjs person_a,person_b makes just those people again. DATA=<folder> takes the data from somewhere else.
import fs from 'node:fs';
import zlib from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {MeshoptSimplifier} from 'meshoptimizer';
import {OUT, THREE} from './kit.mjs';
import {RealModel, lathe, seeded} from './real.mjs';

const V3 = THREE.Vector3, Q = THREE.Quaternion, S = .1;   // the data is in decimetres
const DATA = process.env.DATA || new URL('../node_modules/ara3d-data/assets', import.meta.url).pathname;

/* ---------- reading the data ---------- */
const TYPES = {Uint32Array, Float32Array, Uint8Array, Uint16Array};
function pack(file) {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(DATA, file))), n = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + n)), out = {...head.meta};
  for (const a of head.arrays) { const T = TYPES[a.type], at = 8 + n + a.offset; out[a.name] = new T(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + a.length * T.BYTES_PER_ELEMENT)); }
  return out;
}
const base = pack('base.pack'), T = pack('targets.pack'), NV = base.positions.length / 3;
const boneAt = Object.fromEntries(base.bones.map((b, i) => [b.name, i]));
const domBone = Array.from({length: NV}, (_, i) => { let k = -1, w = -1; for (let q = base.wOff[i]; q < base.wOff[i + 1]; q++) if (base.wVal[q] > w) { w = base.wVal[q]; k = base.wBone[q]; } return k < 0 ? '' : base.bones[k].name; });
const isArm = n => /arm|wrist|finger|metacarpal/.test(n), isLeg = n => /leg|foot|toe/.test(n), isTorso = n => /^(spine|clavicle|shoulder|root|pelvis|breast)/.test(n), isNeck = n => /^neck/.test(n);
const isHead = n => n && !isArm(n) && !isLeg(n) && !isTorso(n) && !isNeck(n);
const PROXY = {}; const proxy = f => PROXY[f] ??= pack(`proxies/${f}.pack`);

/* ---------- body shape ---------- */
function shape(o) {
  const P = Float32Array.from(base.positions), add = (name, w) => { const t = T.targets[name]; if (!t || w < .001) return; const [a, n, k] = t; for (let i = a; i < a + n; i++) { const v = T.idx[i] * 3; [['xlo', 'xhi'], ['ylo', 'yhi'], ['zlo', 'zhi']].forEach(([l, h], c) => { P[v + c] += ((T[l][i] | T[h][i] << 8) << 16 >> 16) * k * w; }); } };
  const old = Math.min(1, Math.max(0, (o.age - 25) / 65)), ages = [['young', 1 - old], ['old', old]], split = (v, lo, mid, hi) => v < .5 ? [[lo, 1 - 2 * v], [mid, 2 * v]] : [[mid, 2 - 2 * v], [hi, 2 * v - 1]];
  for (const [a, wa] of ages) {
    for (const [r, wr] of Object.entries(o.race)) add(`macrodetails/${r}-${o.sex}-${a}`, wa * wr);
    for (const [m, wm] of split(o.muscle ?? .5, 'minmuscle', 'averagemuscle', 'maxmuscle')) for (const [f, wf] of split(o.weight ?? .5, 'minweight', 'averageweight', 'maxweight')) {
      add(`macrodetails/universal-${o.sex}-${a}-${m}-${f}`, wa * wm * wf);
      const h = o.height ?? .5; add(`macrodetails/height/${o.sex}-${a}-${m}-${f}-${h < .5 ? 'min' : 'max'}height`, wa * wm * wf * Math.abs(2 * h - 1));
    }
  }
  if (o.smile) for (const [r, wr] of Object.entries(o.race)) add(`expression/units/${r}/mouth-corner-puller`, o.smile * wr);
  for (const [k, w] of Object.entries(o.targets ?? {})) add(k, w);
  // several targets list point 0 as filler, so move it with its neighbours on the right eyelid instead
  for (let c = 0; c < 3; c++) P[c] = base.positions[c] + [1, 6, 4848, 6757].reduce((s, v) => s + P[v * 3 + c] - base.positions[v * 3 + c], 0) / 4;
  return P;
}
const at = (P, i) => new V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);

/* ---------- skeleton and pose ---------- */
// pose: {bone: {aim: [x,y,z]} | {rot: [x,y,z] degrees}}. aim points the bone along a direction in the model's frame.
function posed(P, pose) {
  const joint = n => base.joints[n].reduce((s, i) => s.add(at(P, i)), new V3()).multiplyScalar(1 / base.joints[n].length), G = {}, H = {}, H0 = {};
  const solve = b => { if (G[b.name]) return; const par = base.bones[boneAt[b.parent]]; if (par) solve(par);
    const h = H0[b.name] = joint(b.head), t = joint(b.tail), gp = par ? G[par.name] : new Q(), s = pose[b.name] ?? {};
    H[b.name] = par ? h.clone().sub(H0[par.name]).applyQuaternion(gp).add(H[par.name]) : h.clone();
    if (s.aim) { const d = (s.to ? joint(s.to) : t).clone().sub(h).normalize(); const now = d.clone().applyQuaternion(gp); G[b.name] = new Q().setFromUnitVectors(now, new V3(...s.aim).normalize()).multiply(gp); }
    else G[b.name] = s.rot ? gp.clone().multiply(new Q().setFromEuler(new THREE.Euler(...s.rot.map(v => v * Math.PI / 180)))) : gp.clone();
    if (s.axis) G[b.name].multiply(new Q().setFromAxisAngle(s.axis, s.ang)); };
  base.bones.forEach(solve);
  const names = base.bones.map(b => b.name);
  const point = (p, w) => { const o = new V3(); let sum = 0; for (const [k, v] of w) { const n = names[k]; o.addScaledVector(p.clone().sub(H0[n]).applyQuaternion(G[n]).add(H[n]), v); sum += v; } return sum ? o.divideScalar(sum) : p.clone(); };
  return {point, H, H0, G};
}
const weightsOf = i => { const w = []; for (let q = base.wOff[i]; q < base.wOff[i + 1]; q++) w.push([base.wBone[q], base.wVal[q]]); return w.length ? w : [[boneAt.head, 1]]; };
const mix = list => { const m = new Map(); for (const [w, k] of list) for (const [b, v] of w) m.set(b, (m.get(b) ?? 0) + v * k); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6); };
// fingers curl about the line across the knuckles
function curl(P, pose, side, deg, thumb = deg * .5) {
  const j = n => base.joints[n].reduce((s, i) => s.add(at(P, i)), new V3()).multiplyScalar(1 / base.joints[n].length), a = j(`finger2-1.${side}____head`), b = j(`finger5-1.${side}____head`), k = b.sub(a).normalize();
  for (let f = 2; f <= 5; f++) for (let s = 1; s <= 3; s++) pose[`finger${f}-${s}.${side}`] = {axis: k, ang: (side === 'L' ? 1 : -1) * deg * Math.PI / 180};
  pose[`finger1-2.${side}`] = {axis: k, ang: (side === 'L' ? 1 : -1) * thumb * Math.PI / 180};
}

/* ---------- meshes ---------- */
// A part before posing: points with bone weights, and triangles with their own uv
class Part { constructor() { this.p = []; this.w = []; this.tri = []; this.uv = []; } }
function proxyPart(P, f, keep) {
  const q = proxy(f), sc = q.scale.map(([a, b, d], c) => Math.abs(P[a * 3 + c] - P[b * 3 + c]) / d), o = new Part();
  for (let i = 0; i < q.vertexCount; i++) { const v = new V3(), w = []; for (let k = 0; k < 3; k++) { const r = q.refs[i * 3 + k], x = q.weights[i * 3 + k]; v.addScaledVector(at(P, r), x); w.push([weightsOf(r), x]); }
    v.x += q.offsets[i * 3] * sc[0]; v.y += q.offsets[i * 3 + 1] * sc[1]; v.z += q.offsets[i * 3 + 2] * sc[2]; o.p.push(v); o.w.push(mix(w)); }
  for (let i = 0; i < q.faceSizes.length; i++) face(o, q, i, q.faceSizes[i], keep);
  return o;
}
function face(o, q, i, n, keep, map = u => u) {
  const v = [0, 1, 2, 3].slice(0, n).map(k => q.faceVerts[i * 4 + k]), t = v.map((_, k) => { const u = q.faceUVs[i * 4 + k]; return [q.uvs[u * 2], q.uvs[u * 2 + 1]]; });
  if (keep && !keep(t, v)) return;
  for (const k of n === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) { o.tri.push(k.map(x => v[x])); o.uv.push(k.map(x => map(t[x], t))); }
}
function bodyPart(P, keep) { const o = new Part(); for (let i = 0; i < NV; i++) { o.p.push(at(P, i)); o.w.push(weightsOf(i)); } for (let i = 0; i < base.faceVerts.length / 4; i++) face(o, base, i, 4, (t, v) => keep(v)); return o; }

/* ---------- generated clothes: rings round the body ---------- */
function clothWeights(P, pts, filter) {
  const ids = []; for (let i = 0; i < NV; i++) if (domBone[i] && filter(domBone[i])) ids.push(i);
  return pts.map(p => { const best = []; for (const i of ids) { const d = (P[i * 3] - p.x) ** 2 + (P[i * 3 + 1] - p.y) ** 2 + (P[i * 3 + 2] - p.z) ** 2; if (best.length < 10) { best.push([d, i]); best.sort((a, b) => a[0] - b[0]); } else if (d < best[9][0]) { best[9] = [d, i]; best.sort((a, b) => a[0] - b[0]); } }
    return mix(best.map(([d, i]) => [weightsOf(i), 1 / (d + .02)])); });
}
// radius of the body's outline round a centre in M directions, from the convex hull of nearby points
function outline(pts, c, M) { const R = new Float32Array(M).fill(.05);
  const dirs = Array.from({length: M}, (_, k) => [Math.cos(k / M * 2 * Math.PI), Math.sin(k / M * 2 * Math.PI)]);
  const h = hull(pts.map(([x, z]) => [x - c[0], z - c[1]])); for (let k = 0; k < M; k++) for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], [dx, dz] = dirs[k], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const t = (a[0] * ez - a[1] * ex) / den, u = (a[0] * dz - a[1] * dx) / den; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) R[k] = Math.max(R[k], t); }
  return R; }
function hull(p) { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const r = []; for (const q of l) { while (r.length > 1 && x(r.at(-2), r.at(-1), q) <= 0) r.pop(); r.push(q); } r.pop(); return r; }; return [...half(p), ...half([...p].reverse())]; }
const smoothRows = (rows, n) => { for (let s = 0; s < n; s++) rows = rows.map((r, j) => { const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], M = r.length; return r.map((v, k) => .5 * v + .125 * (a[k] + b[k]) + .125 * (r[(k + 1) % M] + r[(k + M - 1) % M])); }); return rows; };

// Join rings into a tube. rows: [[V3 per direction]]; tint(j, k) shades it. Returns a Part with a colour per vertex
function tube(rows, col, close = [false, false]) {
  const o = new Part(), M = rows[0].length, mid = rows.map(r => r.reduce((s, p) => s.add(p), new V3()).multiplyScalar(1 / M)); o.c = []; o.tc = [];
  rows.forEach((r, j) => r.forEach((p, k) => { o.p.push(p); o.c.push(col(j / (rows.length - 1), k / M, j, k)); }));
  const put = (a, b, c, q = a) => { o.tri.push([a, b, c]); o.tc.push(q); };
  for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + (k + 1) % M, c = a + M, d = b + M; put(a, c, b, a); put(b, c, d, a); }
  close.forEach((on, e) => { if (!on) return; const j = e ? rows.length - 1 : 0, c = rows[j].reduce((s, p) => s.add(p), new V3()).multiplyScalar(1 / M), i = o.p.push(c) - 1; o.c.push(col(e, 0, j, 0)); for (let k = 0; k < M; k++) e ? put(j * M + k, i, j * M + (k + 1) % M) : put(j * M + k, j * M + (k + 1) % M, i); });
  // face outwards, whichever way the rings run
  let out = 0; for (const t of o.tri) { const [a, b, c] = t.map(i => o.p[i]); if (Math.max(...t) >= rows.length * M) continue; out += b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().add(b).add(c).multiplyScalar(1 / 3).sub(mid[Math.floor(t[0] / M)])); }
  if (out < 0) o.tri.forEach(t => t.reverse());
  return o;
}
// a cloth colour with a shade; each colour becomes its own material, so dark coats keep their hue
const rgb = h => [h, 1], mul = ([h, s], k) => [h, s * k];

// coat: {len: how far down (0 hip .. 1 ankle), ease, quilt, color, trim, hood, collar}
function coat(P, o, J) {
  const M = 32, out = [], col = rgb(o.color), trim = rgb(o.trim ?? o.color), hipY = J('upperleg01.L____head').y, footY = J('foot.L____head').y, neck = J('neck01____head'), shoulder = J('upperarm01.L____head');
  const yTop = neck.y + .35, yBot = hipY + (footY - hipY) * o.len, n = Math.round((yTop - yBot) / .33), pts = []; for (let i = 0; i < NV; i++) if (domBone[i] && !isArm(domBone[i]) && !isHead(domBone[i])) pts.push(i);
  let R = []; const C = [];
  for (let j = 0; j <= n; j++) { const y = yBot + (yTop - yBot) * j / n, near = pts.filter(i => Math.abs(P[i * 3 + 1] - y) < (y > shoulder.y - .3 ? .2 : .28) && !(y > shoulder.y + .15 && /shoulder/.test(domBone[i]))).map(i => [P[i * 3], P[i * 3 + 2]]), cz = near.reduce((s, p) => s + p[1], 0) / near.length; C.push(cz); R.push(Array.from(outline(near, [0, cz], M))); }
  for (let j = 1; j < C.length - 1; j++) C[j] = (C[j - 1] + C[j] * 2 + C[j + 1]) / 4;
  // cloth hangs from the widest point above it
  for (let j = n - 1; j >= 0; j--) if (yBot + (yTop - yBot) * j / n < shoulder.y - .8) R[j] = R[j].map((v, k) => Math.max(v, R[j + 1][k] * (o.hang ?? .97)));
  R = smoothRows(R, 2);
  const rnd = seeded(o.seed ?? 5), ph = Array.from({length: 6}, () => rnd() * 6.28);
  const rows = R.map((r, j) => { const y = yBot + (yTop - yBot) * j / n, up = Math.max(0, (y - shoulder.y + .1) / (yTop - shoulder.y)), low = Math.max(0, 1 - (y - yBot) / Math.max(1, hipY + 1.5 - yBot)), ease = (o.ease ?? .3) * (1 - .5 * Math.min(1, up));
    return r.map((v, k) => { const a = k / M * 2 * Math.PI, fold = low * (.07 * Math.sin(a * 5 + ph[0] + y * .25) + .05 * Math.sin(a * 9 + ph[1])) * (o.folds ?? 1) + .03 * Math.sin(y * 3.1 + ph[2] + a * 2) + (o.quilt ? .12 * Math.abs(Math.sin((y - yBot) * Math.PI / .84)) - .05 : 0), d = v + ease + fold + low * (o.flare ?? 0); return new V3(d * Math.cos(a), y - (up > .5 ? 0 : 0), C[j] + d * Math.sin(a)); }); });
  // turn the hem in
  rows.unshift(rows[0].map(p => new V3(p.x * .9, p.y + .15, C[0] + (p.z - C[0]) * .9)));
  // standing collar
  const top = rows.at(-1), nr = o.collar ?? .5; for (const [f, h] of [[.95, .2], [.97, .5], [.93, .58], [.82, .4]]) rows.push(top.map(p => new V3(p.x * f, p.y + h * nr * 1.4, C.at(-1) + (p.z - C.at(-1)) * f + .06 * h)));
  const front = M / 4, body = tube(rows, (v, u, j, k) => { const zip = k === front && j > 1; const edge = j < 3 && o.trimHem; const q = o.quilt ? .82 + .18 * Math.abs(Math.sin((rows[j][0].y - yBot) * Math.PI / .84)) : 1; return zip ? mul(trim, .5) : edge ? trim : j >= rows.length - 3 && o.trim ? trim : mul(col, q * (.94 + .1 * Math.sin(k * 2.3 + j))); });
  out.push([body, n => isTorso(n) || isLeg(n) || isNeck(n)]);
  // sleeves
  for (const s of ['L', 'R']) { const a = J(`shoulder01.${s}____head`).lerp(J(`upperarm01.${s}____head`), .3), e = J(`lowerarm01.${s}____head`), w = J(`wrist.${s}____head`), arm = []; for (let i = 0; i < NV; i++) if ((/arm|shoulder/.test(domBone[i]) || /wrist/.test(domBone[i])) && domBone[i].endsWith(s)) arm.push(i);
    const N = 11, m = 16, L = []; const path = t => t < .5 ? a.clone().lerp(e, t * 2) : e.clone().lerp(w, t * 2 - 1);
    for (let j = 0; j <= N; j++) { const t = j / N * 1.02, c = path(t), d = path(Math.min(1, t + .08)).sub(path(Math.max(0, t - .08))).normalize(), ux = new V3(0, 0, 1).cross(d).normalize(), uy = d.clone().cross(ux), near = arm.map(i => at(P, i).sub(c)).filter(v => Math.abs(v.dot(d)) < .22 && v.length() < 1.1).map(v => [v.dot(ux), v.dot(uy)]); L.push({c, ux, uy, r: near.length > 5 ? Array.from(outline(near, [0, 0], m)) : null}); }
    for (let j = 0; j <= N; j++) if (!L[j].r) L[j].r = (L[j - 1] ?? L[j + 1]).r; const RR = smoothRows(L.map(l => l.r.map(v => Math.min(v, .85))), 2);
    const rw = L.map((l, j) => RR[j].map((v, k) => { const an = k / m * 2 * Math.PI, q = v * ([.4, .62, .82, .95][j] ?? 1) + (o.sleeve ?? o.ease ?? .3) * (.5 + .4 * j / N) + .035 * Math.sin(j * 2.4 + an) + (o.quilt ? .06 * (j % 2) : 0); return l.c.clone().addScaledVector(l.ux, q * Math.cos(an)).addScaledVector(l.uy, q * Math.sin(an)); }));
    const last = L[N]; rw.push(rw[N].map(p => p.clone().lerp(last.c, .22))); rw.push(rw[N].map(p => p.clone().lerp(last.c, .3).lerp(L[N - 1].c, .4)));
    const sl = tube(rw, (v, u, j, k) => j >= N && o.trim ? trim : mul(col, (o.quilt && j % 2 ? .8 : .97) * (.95 + .08 * Math.sin(k * 1.7 + j * 2))), [true, false]);
    // faces must look outwards whichever arm it is
    out.push([sl, n => isArm(n) && n.endsWith(s) || n === `shoulder01.${s}` || n === `clavicle.${s}`]); }
  if (o.hood) { // a soft hood lying down the back
    const c = new V3(0, neck.y + .1, neck.z - 1.0), rowsH = []; for (let j = 0; j <= 7; j++) { const t = j / 7 * Math.PI, y = Math.cos(t); rowsH.push(Array.from({length: 18}, (_, k) => { const a = k / 18 * 2 * Math.PI, r = Math.sin(t) * (1 + .1 * Math.sin(a * 3 + 1)); return new V3(c.x + r * 1.2 * Math.cos(a), c.y + y * .85 - .5 + .35 * Math.sin(a), c.z + r * .62 * Math.sin(a) + .28 * y); })); }
    out.push([tube(rowsH.reverse(), v => v > .7 && o.trim ? trim : col), n => /spine01|neck/.test(n)]); }
  return out;
}
// a towel or fleece wrapped round the body between two heights (fractions of ankle..chin)
function wrap(P, o, J) {
  const M = 32, pts = []; for (let i = 0; i < NV; i++) if (domBone[i] && !isArm(domBone[i])) pts.push(i);
  let R = []; const C = [], n = 10, ys = []; for (let j = 0; j <= n; j++) { const y = o.y0 + (o.y1 - o.y0) * j / n, near = pts.filter(i => Math.abs(P[i * 3 + 1] - y) < .3).map(i => [P[i * 3], P[i * 3 + 2]]); ys.push(y); C.push(near.reduce((s, p) => s + p[1], 0) / near.length); R.push(Array.from(outline(near, [0, C[j]], M))); }
  for (let j = n - 1; j >= 0; j--) R[j] = R[j].map((v, k) => Math.max(v, R[j + 1][k] * .95)); R = smoothRows(R, 2);
  const rows = R.map((r, j) => r.map((v, k) => { const a = k / M * 2 * Math.PI, d = v + .1 + (1 - j / n) * (.05 + .06 * Math.sin(a * 6 + 1) + .04 * Math.sin(a * 11)) + (k > 6 && k < 14 ? .05 : 0); return new V3(d * Math.cos(a), ys[j] + (j === n ? .05 * Math.sin(a * 2) : 0), C[j] + d * Math.sin(a)); }));
  rows.push(rows.at(-1).map(p => new V3(p.x * .9, p.y - .1, C.at(-1) + (p.z - C.at(-1)) * .9)));
  const c = rgb(o.color), t = rgb(o.stripe ?? o.color); return [[tube(rows, (v, u, j) => j === 1 || j === 2 ? t : c), n => isTorso(n) || isLeg(n)]];
}
// knitted hat over the skull, with a turned-up brim
function beanie(P, o, J) {
  const ids = []; for (let i = 0; i < NV; i++) if (isHead(domBone[i])) ids.push(i); const eye = J('eye.L____head'), top = Math.max(...ids.map(i => P[i * 3 + 1])), y0 = eye.y + .42, M = 28, rows = [], N = 9; let rz = 0;
  const at0 = y => { const near = ids.filter(i => Math.abs(P[i * 3 + 1] - y) < .22).map(i => [P[i * 3], P[i * 3 + 2]]), xs = near.map(p => p[1]); rz = (Math.min(...xs) + Math.max(...xs)) / 2; return outline(near, [0, rz], M); };
  const tilt = (z, y) => y - .3 * (z < rz ? (rz - z) / .9 : 0);   // lower at the back
  for (let j = 0; j <= N; j++) { const f = j / N, y = y0 + (top + .27 - y0) * f, r = at0(Math.min(y, y0 + (top - y0) * .45)), k = f > .35 ? Math.sqrt(Math.max(0, 1 - ((f - .35) / .65) ** 2)) : 1, z0 = rz; rows.push(Array.from(r, (v, q) => { const a = q / M * 2 * Math.PI, d = (Math.min(v, 1.0) + .13 + .012 * (q % 2)) * Math.max(k, .02), z = z0 + d * Math.sin(a); return new V3(d * Math.cos(a), tilt(z, y) , z); })); }
  const c = rgb(o.color), brim = rows.slice(0, 1).concat([rows[0].map((p, q) => new V3(p.x * 1.07, p.y + .03, rz + (p.z - rz) * 1.07)), rows[2].map(p => new V3(p.x * 1.07, p.y - .02, rz + (p.z - rz) * 1.07)), rows[2]]);
  const w = n => isHead(n), out = [[tube(rows, (v, u, j, k) => mul(c, k % 2 ? .82 : 1.02), [false, true]), w], [tube(brim, (v, u, j, k) => mul(rgb(o.brim ?? o.color), k % 2 ? .78 : .95)), w]];
  if (o.bobble) { const p = new V3(0, top + .46, rows.at(-1)[0].z), b = []; for (let j = 0; j <= 6; j++) { const t = j / 6 * Math.PI; b.push(Array.from({length: 12}, (_, k) => new V3(p.x + .27 * Math.sin(t) * Math.cos(k / 6 * Math.PI), p.y - .27 * Math.cos(t), p.z + .27 * Math.sin(t) * Math.sin(k / 6 * Math.PI)))); } out.push([tube(b, (v, u, j, k) => mul(rgb(o.bobble), .75 + .3 * ((j + k) % 2))), w]); }
  return out;
}
function scarf(P, o, J) {
  const n = J('neck01____head'), h = J('head____head'), c = n.clone().lerp(h, .3), rows = [], M = 22, N = 8, out = []; c.z += .12;
  for (let j = 0; j <= N; j++) { const t = j / N * 2 * Math.PI; rows.push(Array.from({length: M}, (_, k) => { const a = k / M * 2 * Math.PI, R = .78 + .2 * Math.cos(t) + .03 * Math.sin(a * 4), y = c.y + .27 * Math.sin(t) + .07 * Math.sin(a * 3 + 1) - .12 * Math.sin(a); return new V3(R * 1.0 * Math.cos(a), y, c.z + R * .95 * Math.sin(a)); })); }
  const col = rgb(o.color), f = (v, u, j, k) => mul(col, .85 + .2 * ((j + (k >> 1)) % 2)); out.push([tube(rows, f), m => /neck|spine01/.test(m)]);
  return out;
}

/* ---------- textures: one small sheet per person ---------- */
// [name]: source rectangle (u0, v0, u1, v1 with v up) and where it goes on the 1024 x 1024 sheet (x, y, w, h)
const HEAD = [.632, .14, 1, .825], HANDS = [.352, 0, .772, .205], BODY = [0, .13, .765, .985], FEET = [.015, 0, .37, .18];
async function sheet(file, tiles, size = 1024) {
  const layers = [], maps = {};
  for (const [name, src, r, [x, y, w, h], tint] of tiles) { const f = path.join(DATA, 'textures', src), {width: W, height: Hh} = await sharp(f).metadata(), box = {left: Math.round(r[0] * W), top: Math.round((1 - r[3]) * Hh), width: Math.round((r[2] - r[0]) * W), height: Math.round((r[3] - r[1]) * Hh)};
    let im = sharp(f).extract(box).resize(w, h, {fit: 'fill'}).removeAlpha(); if (tint) im = im.linear(tint, [0, 0, 0]);
    layers.push({input: await im.png().toBuffer(), left: x, top: y}); maps[name] = ([u, v]) => [(x + (Math.min(Math.max(u, r[0]), r[2]) - r[0]) / (r[2] - r[0]) * w) / size, 1 - (y + (r[3] - Math.min(Math.max(v, r[1]), r[3])) / (r[3] - r[1]) * h) / size]; }
  await sharp({create: {width: size, height: size, channels: 3, background: '#8a6a58'}}).composite(layers).png().toBuffer().then(b => sharp(b).resize(768, 768).webp({quality: 74, effort: 6}).toFile(file));
  return maps;
}
const inside = (t, r) => t.every(([u, v]) => u >= r[0] - .004 && u <= r[2] + .004 && v >= r[1] - .004 && v <= r[3] + .004);

/* ---------- putting a person together ---------- */
await MeshoptSimplifier.ready;
export async function person(o) {
  const m = new RealModel(o.key, 3), P = shape(o), J = n => base.joints[n].reduce((s, i) => s.add(at(P, i)), new V3()).multiplyScalar(1 / base.joints[n].length), tmp = path.join(os.tmpdir(), `kiva-${o.key}`);
  const pose = structuredClone(o.pose); for (const s of ['L', 'R']) curl(P, pose, s, o.grip?.[s] ?? 16);
  const K = posed(P, pose), fem = o.sex === 'female', bare = !!o.bareLegs || !!o.towel;
  const jeansF = fem ? 'female_casualsuit01' : 'male_casualsuit04', jr = fem ? [0, 0, .74, .565] : [0, 0, .78, .585];
  const sheetMap = await sheet(tmp + '.webp', [['head', `skin_${o.skin}.jpg`, HEAD, [0, 0, 560, 1024]], ['hands', `skin_${o.skin}.jpg`, HANDS, [564, 0, 460, 224]], ['eyes', `eyes_${o.eyes ?? 'brown'}.png`, [0, 0, 1, 1], [564, 228, 96, 96]],
    ...(bare ? [['body', `skin_${o.skin}.jpg`, BODY, [564, 330, 460, 590]], ['feet', `skin_${o.skin}.jpg`, FEET, [664, 228, 240, 98]]] : [['jeans', `outfit_${jeansF}.jpg`, jr, [564, 640, 460, 384], o.jeans], ['shoes', `outfit_${o.shoes ?? 'shoes01'}.jpg`, [0, 0, 1, 1], [664, 228, 360, 400]]])]);
  m.mat('person', {color: 0xffffff, roughness: .72, map: tmp + '.webp'});
  m.mat('mug', {color: 0xe8e2d6, roughness: .35});
  const minY = [];
  // pose, simplify and add one part
  const put = (mat, part, {map, ratio = 1, err = .02, tint = 1} = {}) => {
    const pos = part.p.map((p, i) => K.point(p, part.w[i]).multiplyScalar(S)), key = new Map(), V = [], U = [], C = [], I = [];
    part.tri.forEach((t, f) => t.forEach((v, k) => { const uv = part.uv[f]?.[k] ?? [0, 0], u = map ? map(uv, part.uv[f]) : uv, id = part.uv[f] ? `${v},${u[0].toFixed(4)},${u[1].toFixed(4)}` : `${v}`; let n = key.get(id); if (n === undefined) { n = V.length / 3; key.set(id, n); V.push(pos[v].x, pos[v].y, pos[v].z); U.push(...u); C.push(...(part.c ? part.c[v] : [tint, tint, tint])); } I.push(n); }));
    let idx = Uint32Array.from(I); if (ratio < 1) [idx] = MeshoptSimplifier.simplify(idx, Float32Array.from(V), 3, Math.floor(idx.length * ratio / 3) * 3, err);
    // smooth normals shared across texture seams
    const nor = new Map(), id = i => `${Math.round(V[i * 3] * 5e3)},${Math.round(V[i * 3 + 1] * 5e3)},${Math.round(V[i * 3 + 2] * 5e3)}`, a = new V3(), b = new V3(), c = new V3(), pt = (v, i) => v.set(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]);
    if (part.whole) { const pid = v => `${Math.round(pos[v].x * 5e3)},${Math.round(pos[v].y * 5e3)},${Math.round(pos[v].z * 5e3)}`; for (const t of part.whole) { b.copy(pos[t[1]]).sub(pos[t[0]]); c.copy(pos[t[2]]).sub(pos[t[0]]); b.cross(c); for (const v of t) { const q = pid(v); if (!nor.has(q)) nor.set(q, new V3()); nor.get(q).add(b); } } }
    else for (let f = 0; f < idx.length; f += 3) { pt(a, idx[f]); pt(b, idx[f + 1]).sub(a); pt(c, idx[f + 2]).sub(a); b.cross(c); for (let k = 0; k < 3; k++) { const q = id(idx[f + k]); if (!nor.has(q)) nor.set(q, new V3()); nor.get(q).add(b); } }
    const g = new THREE.BufferGeometry(), pp = [], nn = [], uu = [], cc = []; for (const i of idx) { const q = nor.get(id(i)).clone().normalize(); pp.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); nn.push(q.x, q.y, q.z); uu.push(U[i * 2], U[i * 2 + 1]); cc.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); minY.push(V[i * 3 + 1]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uu, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    m.add(mat, g, undefined, undefined, undefined, {keepUV: !mat.startsWith('skin_cloth'), grain: 'y'});
  };
  const cloth = list => { for (const [part, f] of list) { part.w = clothWeights(P, part.p, f);
    for (const h of new Set(part.tc.map(i => part.c[i][0]))) { const k = 'skin_cloth.' + h.toString(16).padStart(6, '0'); m.mat(k, {color: h, roughness: .95, doubleSide: true}); const q = new Part(); q.p = part.p; q.w = part.w; q.c = part.c.map(c => [c[1], c[1], c[1]]); q.tri = part.tri.filter((t, i) => part.c[part.tc[i]][0] === h); q.whole = part.tri; put(k, q, {}); } } };
  // skin
  const hid = new Set(o.hair ? proxy('hair_' + o.hair).deleteVerts ?? [] : []);
  const pick = (r, f) => { const q = bodyPart(P, v => v.every(i => f(domBone[i])) && !v.every(i => hid.has(i))); return q; }, uvIn = (q, r) => { const o2 = new Part(); o2.p = q.p; o2.w = q.w; q.uv.forEach((t, i) => { if (inside(t, r)) { o2.tri.push(q.tri[i]); o2.uv.push(t); } }); return o2; };
  put('person', uvIn(pick(0, n => isHead(n) || isNeck(n) || isTorso(n)), HEAD), {map: sheetMap.head, ratio: .55, err: .003});
  put('person', uvIn(pick(0, isArm), HANDS), {map: sheetMap.hands, ratio: .22, err: .02});
  put('person', proxyPart(P, 'eyes_low-poly'), {map: sheetMap.eyes});
  if (bare) { put('person', uvIn(pick(0, n => o.coat ? isLeg(n) : !isHead(n)), BODY), {map: sheetMap.body, ratio: .7, err: .01}); put('person', uvIn(pick(0, isLeg), FEET), {map: sheetMap.feet, ratio: .35, err: .01}); }
  else { put('person', proxyPart(P, 'outfit_' + jeansF, t => inside(t, jr)), {map: sheetMap.jeans, ratio: .8, err: .01}); put('person', proxyPart(P, 'shoes_' + (o.shoes ?? 'shoes01'), t => !(t[0][0] > .8 && (t[0][1] > .72 || t[0][1] < .16))), {map: sheetMap.shoes, ratio: .3, err: .02}); }
  const cat = JSON.parse(fs.readFileSync(path.join(DATA, 'catalog.json'))), brow = cat.eyebrows.find(b => b.id === (o.brows ?? 'eyebrow001')), hf = tmp + '-hair.webp', layers = [];
  const hairPng = async (f, w, h) => sharp(path.join(DATA, 'textures', f)).ensureAlpha().resize(w, h, {fit: 'fill'}).png().toBuffer();
  if (o.hair) { const h = cat.hair.find(h => h.id === o.hair); layers.push({input: await hairPng(o.hairColor ? h.material.dye ?? h.material.diffuse : h.material.diffuse, 384, 384), left: 0, top: 0}); }
  layers.push({input: await hairPng(brow.material.diffuse, 128, 128), left: 0, top: 384});
  await sharp({create: {width: 384, height: 512, channels: 4, background: {r: 90, g: 70, b: 55, alpha: 0}}}).composite(layers).webp({quality: 70, alphaQuality: 70, effort: 6}).toFile(hf);
  m.mat('hair', {color: o.hairColor ?? 0xffffff, roughness: .6, map: hf, alphaTest: .4, doubleSide: true});
  if (o.hair) put('hair', proxyPart(P, 'hair_' + o.hair), {map: ([u, v]) => [u, .25 + v * .75], ratio: o.hairRatio ?? .55, err: .01});
  put('hair', proxyPart(P, 'eyebrows_' + brow.id), {map: ([u, v]) => [u / 3, v * .25]});
  // clothes
  if (o.coat) cloth(coat(P, o.coat, J)); if (o.towel) { const chin = J('neck01____head').y, knee = J('lowerleg01.L____head').y; cloth(wrap(P, {y0: knee + .3, y1: fem ? chin - 1.05 : J('spine05____head').y + .4, ...o.towel}, J)); }
  if (o.beanie) cloth(beanie(P, o.beanie, J)); if (o.scarf) cloth(scarf(P, o.scarf, J));
  // stand on the ground, then any mug
  let y = Infinity; for (const v of minY) if (v < y) y = v; const dy = -y + (o.lift ?? 0), dz = o.seated ? -.1 - K.H['upperleg01.L'].z * S : 0; if (o.seated) console.log('  hip joint', (K.H['upperleg01.L'].y * S + dy).toFixed(2));
  if (o.mug) { const s = o.mug, a = K.H[`finger3-1.${s}`].clone().multiplyScalar(S), b = K.H[`finger3-3.${s}`].clone().multiplyScalar(S), t = K.H[`finger1-3.${s}`].clone().multiplyScalar(S), c = a.add(b).add(t).multiplyScalar(1 / 3);
    m.add('mug', lathe([[0, -.045], [.036, -.045], [.04, -.038], [.041, .045], [.037, .046], [.035, -.03], [0, -.032]], 18), [c.x, c.y + .01, c.z], [-90, 0, 0]); }
  for (const l of m.parts.values()) for (const g of l) g.translate(0, dy, dz);
  m.bake({rays: 32, reach: .5, floor: .35, skip: []});
  return m;
}

/* ---------- the cast ---------- */
const relaxed = (sway = 0) => ({'upperarm01.L': {aim: [.2, -1, .04], to: 'lowerarm01.L____head'}, 'lowerarm01.L': {aim: [.06, -1, .26], to: 'wrist.L____head'}, 'upperarm01.R': {aim: [-.2, -1, .02], to: 'lowerarm01.R____head'}, 'lowerarm01.R': {aim: [-.05, -1, .3], to: 'wrist.R____head'},
  'upperleg01.L': {aim: [.05, -1, .02 + sway], to: 'lowerleg01.L____head'}, 'upperleg01.R': {aim: [-.09, -1, .05], to: 'lowerleg01.R____head'}, 'lowerleg01.L': {aim: [.02, -1, -.05], to: 'foot.L____head'}, 'lowerleg01.R': {aim: [-.04, -1, -.03], to: 'foot.R____head'}, head: {rot: [2, 8, 0]}, spine03: {rot: [0, 0, 1.5]}});
const mug = {'upperarm01.R': {aim: [-.22, -1, .12], to: 'lowerarm01.R____head'}, 'lowerarm01.R': {aim: [.42, .42, .8], to: 'wrist.R____head'}};
const walk = {'upperleg01.L': {aim: [.04, -1, .42], to: 'lowerleg01.L____head'}, 'lowerleg01.L': {aim: [.02, -1, .12], to: 'foot.L____head'}, 'foot.L': {rot: [-8, 0, 0]}, 'upperleg01.R': {aim: [-.04, -1, -.22], to: 'lowerleg01.R____head'}, 'lowerleg01.R': {aim: [-.02, -1, -.62], to: 'foot.R____head'}, 'foot.R': {rot: [22, 0, 0]},
  'upperarm01.L': {aim: [.2, -1, -.34], to: 'lowerarm01.L____head'}, 'lowerarm01.L': {aim: [.05, -1, .05], to: 'wrist.L____head'}, 'upperarm01.R': {aim: [-.2, -1, .3], to: 'lowerarm01.R____head'}, 'lowerarm01.R': {aim: [.05, -.8, .7], to: 'wrist.R____head'}, spine03: {rot: [4, -4, 0]}, head: {rot: [-2, 6, 0]}};
const pockets = {'upperarm01.L': {aim: [.34, -1, -.18], to: 'lowerarm01.L____head'}, 'lowerarm01.L': {aim: [-.42, -.75, .55], to: 'wrist.L____head'}, 'upperarm01.R': {aim: [-.34, -1, -.18], to: 'lowerarm01.R____head'}, 'lowerarm01.R': {aim: [.42, -.75, .55], to: 'wrist.R____head'}};
const stand = relaxed(), step = relaxed(.14);
// sitting: hips back, knees bent, feet on the ground. dz puts the hips over the seat
const sit = (lean, thigh, shin) => ({spine03: {rot: [lean, 0, 0]}, head: {rot: [-lean * .4, 10, 0]}, 'upperleg01.L': {aim: [.16, thigh, 1], to: 'lowerleg01.L____head'}, 'upperleg01.R': {aim: [-.16, thigh, 1], to: 'lowerleg01.R____head'}, 'lowerleg01.L': {aim: [.02, -1, shin], to: 'foot.L____head'}, 'lowerleg01.R': {aim: [-.02, -1, shin + .1], to: 'foot.R____head'},
  'upperarm01.L': {aim: [.2, -1, .42], to: 'lowerarm01.L____head'}, 'lowerarm01.L': {aim: [-.22, -.28, 1], to: 'wrist.L____head'}, 'upperarm01.R': {aim: [-.2, -1, .42], to: 'lowerarm01.R____head'}, 'lowerarm01.R': {aim: [.22, -.28, 1], to: 'wrist.R____head'}});
const dry = (color, trim, x = {}) => ({color, trim, len: .66, ease: .42, flare: .22, hood: true, collar: .6, ...x}), puffer = (color, x = {}) => ({color, len: .1, ease: .42, quilt: true, collar: .8, ...x}), wool = (color, x = {}) => ({color, len: .4, ease: .24, collar: .5, folds: .6, ...x});
export const CAST = [
  {key: 'person_a', smile: 0.5, sex: 'female', age: 34, race: {caucasian: 1}, weight: .45, height: .52, skin: 'young_caucasian_female', eyes: 'blue', hair: 'long01', shoes: 'shoes04', pose: {...stand, ...mug}, grip: {R: 48}, mug: 'R', coat: dry(0x24344a, 0xb9576a)},
  {key: 'person_b', smile: 0.3, sex: 'male', age: 42, race: {african: 1}, weight: .52, muscle: .6, height: .55, skin: 'middleage_african_male', shoes: 'shoes01', pose: step, coat: puffer(0x6b3a22), beanie: {color: 0x2f3b34}},
  {key: 'person_c', sex: 'female', age: 66, race: {caucasian: 1}, weight: .62, height: .4, skin: 'old_caucasian_female', hair: 'short01', hairColor: 0xcfcac2, shoes: 'shoes04', pose: walk, coat: wool(0x5d2430), scarf: {color: 0xc9b48a}},
  {key: 'person_d', sex: 'male', age: 29, race: {asian: 1}, weight: .42, height: .48, skin: 'young_asian_male', hair: 'short02', hairColor: 0x1b1613, shoes: 'shoes04', pose: walk, coat: puffer(0x1d2f45), jeans: [.45, .45, .5]},
  {key: 'person_e', smile: 0.7, sex: 'female', age: 45, race: {african: .7, caucasian: .3}, weight: .6, height: .5, skin: 'middleage_african_female', hair: 'afro01', shoes: 'shoes01', pose: {...step, ...pockets}, coat: wool(0xa8743a), scarf: {color: 0x31505a}},
  {key: 'person_f', smile: 0.6, sex: 'male', age: 61, race: {caucasian: 1}, weight: .66, height: .56, skin: 'old_caucasian_male', shoes: 'shoes01', pose: {...stand, ...mug}, grip: {R: 48}, mug: 'R', coat: dry(0x2c3a30, 0x8c8f86), beanie: {color: 0x9c3b24, bobble: 0xe6ddcb}},
  {key: 'person_g', smile: 0.4, sex: 'female', age: 28, race: {asian: 1}, weight: .4, height: .42, skin: 'young_asian_female', hair: 'ponytail01', hairColor: 0x1d1714, shoes: 'shoes04', pose: {...step, ...pockets}, coat: dry(0x15171a, 0x4f86a8), jeans: [.4, .4, .45]},
  {key: 'person_h', smile: 0.4, sex: 'male', age: 36, race: {caucasian: .8, asian: .2}, weight: .5, muscle: .75, height: .6, skin: 'young_caucasian_male', hair: 'short04', bareLegs: true, coat: {color: 0xd9d2c2, trim: 0xc3b9a4, len: .5, ease: .3, flare: .1, collar: .3, folds: 1.2}, pose: {...stand, ...pockets}},
  {key: 'person_sit_a', smile: 0.6, seated: true, sex: 'female', age: 52, race: {caucasian: 1}, weight: .55, height: .48, skin: 'middleage_caucasian_female', hair: 'bob02', hairColor: 0x5a3c2a, shoes: 'shoes04', pose: {...sit(4, -.06, .04), 'lowerarm01.R': {aim: [.3, .35, 1], to: 'wrist.R____head'}}, grip: {R: 48}, mug: 'R', coat: dry(0x3d2f4f, 0xa79bb5)},
  {key: 'person_sit_b', smile: 0.5, seated: true, sex: 'male', age: 33, race: {african: .8, caucasian: .2}, weight: .48, height: .55, skin: 'young_african_male', hair: 'short03', hairColor: 0x17120f, shoes: 'shoes01', pose: sit(9, -.04, .1), coat: puffer(0x7a6a2c)},
  {key: 'person_sit_c', smile: 0.3, seated: true, sex: 'male', age: 70, race: {asian: .9, caucasian: .1}, weight: .5, height: .4, skin: 'old_asian_male', shoes: 'shoes04', pose: sit(3, -.05, .02), coat: wool(0x39424a), beanie: {color: 0xb58a3a}, scarf: {color: 0x7a2f2a}},
  {key: 'person_host', smile: 0.8, sex: 'female', age: 31, race: {caucasian: .7, african: .3}, weight: .5, height: .55, skin: 'young_african_female', hair: 'elvs_reverse_french_braid_bun', hairColor: 0x2a1c15, shoes: 'shoes01', pose: {...stand, 'upperarm01.L': {aim: [.24, -1, .3], to: 'lowerarm01.L____head'}, 'lowerarm01.L': {aim: [-.1, -.1, 1], to: 'wrist.L____head'}, 'upperarm01.R': {aim: [-.24, -1, .3], to: 'lowerarm01.R____head'}, 'lowerarm01.R': {aim: [.1, -.1, 1], to: 'wrist.R____head'}, head: {rot: [6, 0, 0]}}, coat: wool(0x3f5a4a, {len: .05, ease: .2})},
];
// The library treats each group as one item and hands out the next person each time one is placed
const GROUPS = [
  {key: 'person', n: 'Person', s: 'mixed adults', pick: k => /^person_[a-h]$/.test(k), facing: 'Faces +Z. Origin: ground, between the feet.', spec: 'Eight different adults standing or walking in winter coats, dry robes and a bathrobe, 1.65 to 1.8 m tall'},
  {key: 'person_seated', n: 'Person, seated', s: 'mixed adults', pick: k => /_sit_/.test(k), facing: 'Faces +Z. Origin: ground, centre of the seat. Suits seats 0.4 to 0.45 m high.', spec: 'Three different adults sitting, one with a mug'},
  {key: 'person_host', n: 'Host', s: '1.7 m', pick: k => k === 'person_host', facing: 'Faces +Z with hands forward, to stand behind the check-in desk. Origin: ground, between the feet.', spec: 'Host for the check-in desk'},
];
if (process.argv[1].endsWith('people.mjs')) {
  const only = process.argv[2]?.split(','), size = {}, info = {};
  for (const o of CAST) { if (only && !only.includes(o.key)) continue; const m = await person(o), b = m.bounds().getSize(new V3()); size[o.key] = b.toArray().map(v => +v.toFixed(2)); info[o.key] = {tris: m.stats(), kb: +((await m.write(`${OUT}/${o.key}.glb`)) / 1024).toFixed(1)}; console.log(o.key, size[o.key].join(' x '), info[o.key].tris, 'tris', info[o.key].kb, 'KB'); }
  if (!only) fs.writeFileSync(`${OUT}/people.js`, '// Generated by tools/popup-models/people.mjs. Do not edit by hand.\nexport const PEOPLE = ' + JSON.stringify(GROUPS.map(({pick, ...g}) => { const ks = CAST.map(c => c.key).filter(pick); return {...g, files: ks.map(k => k + '.glb'), size: [0, 1, 2].map(i => Math.max(...ks.map(k => size[k][i]))), replaces: g.key === 'person' ? 'person' : null, tris: Math.max(...ks.map(k => info[k].tris)), kb: +ks.reduce((s, k) => s + info[k].kb, 0).toFixed(1)}; }), null, 1) + ';\n');
}
