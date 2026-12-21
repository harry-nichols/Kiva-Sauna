// The hired Wildwood Blue Sauna (seats 10), modelled from the look of the supplier's photos (reference only).
// The supplier publishes no external sizes: every number in SIZE is an ESTIMATE. Change them and rebuild.
import {THREE} from './kit.mjs';
import {RealModel, lathe} from './real.mjs';

export const SIZE = {L: 3.7, W: 1.7, H: 2.08, floor: .44, overall: 4.95, ramp: 1.35, corner: .4, crown: .07, wheel: .3};

export function saunaBlue(P = SIZE) {
  const m = new RealModel('sauna_blue', 11), {L, W, H, floor: y0, corner: r, crown} = P;
  const xr = -P.overall / 2, xf = xr + L, x0 = (xr + xf) / 2, hw = W / 2, R = m.rand;
  m.mat('skin_paint', {color: 0x2b3f4e, roughness: .45, metalness: .1});
  m.mat('skin_oak', {color: 0xb8956f, roughness: .5});
  m.mat('skin_lining', {color: 0x9c7450, roughness: .75});
  m.mat('ply', {color: 0x2b2624, roughness: .6});
  m.mat('zinc', {color: 0xb9bec2, roughness: .38, metalness: .8});
  m.mat('iron', {color: 0x17191b, roughness: .6, metalness: .3});
  m.mat('tyre', {color: 0x1b1b1c, roughness: .92});
  m.mat('pane', {color: 0x33424c, roughness: .04, metalness: .2, opacity: .62});
  m.mat('sky', {color: 0x5a6f7d, roughness: .04, metalness: .3, opacity: .75});
  m.mat('lensR', {color: 0xa81214, roughness: .15, metalness: .35}); m.mat('lensA', {color: 0xe0760e, roughness: .15, metalness: .35});
  m.mat('glow', {color: 0xffc070, emissive: 0xffa040, emissiveStrength: 1.4, roughness: .3});

  /* Outline of the body, one side: straight wall, round corner, gently crowned roof. [z, y, nz, ny] */
  const yc = y0 + H - crown - r;
  const roofY = z => { const a = Math.abs(z); return a > hw - r ? yc + Math.sqrt(Math.max(0, r * r - (a - (hw - r)) ** 2)) : yc + r + crown * (1 - (a / (hw - r)) ** 2); };
  const arc = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; arc.push([hw - r + r * Math.cos(a), yc + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i <= 4; i++) { const z = (hw - r) * (1 - i / 4), s = 2 * crown * z / (hw - r) ** 2, l = Math.hypot(1, s); arc.push([z, roofY(z), s / l, 1 / l]); }
  // sweep a [z, y, nz, ny] path along X on both sides. off pushes it outwards
  const sweep = (mat, path, a, b, step, off = 0, t = 1) => {
    const n = Math.max(1, Math.round((b - a) / step)), q = []; let v = .1;
    for (let i = 0; i < path.length - 1; i++) { const A = path[i], B = path[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      for (let k = 0; k < n; k++) for (const s of [1, -1]) { const u = a + (b - a) * k / n, w = a + (b - a) * (k + 1) / n, p = (x, S) => [x, S[1] + off * S[3], s * (S[0] + off * S[2])], N = S => [0, S[3], s * S[2]];
        q.push({p: [p(u, A), p(w, A), p(w, B), p(u, B)], n: [N(A), N(A), N(B), N(B)], uv: [[u - a, v], [w - a, v], [w - a, v + l], [u - a, v + l]], t}); }
      v += l; }
    m.quads(mat, q);
  };
  /* Lower walls: folded sheet with a crisp drip ledge at every course; upper walls and roof: smooth sheet */
  const courses = 9, yl = y0 + 1.22, ch = (yl - y0) / courses;
  for (let c = 0; c < courses; c++) { const y = y0 + c * ch, F = 1, D = .016;
    sweep('skin_paint', [[hw + D, y + .012, F, 0], [hw + D * .35, y + ch - .02, F, 0]], xr, xf, .3);                 // face, leaning out to the ledge
    sweep('skin_paint', [[hw + D * .35, y + ch - .02, .7, .7], [hw - .004, y + ch, .7, .7]], xr, xf, .3);
    sweep('skin_paint', [[hw - .004, y, .3, -1], [hw + D, y + .012, .3, -1]], xr, xf, .3); }
  sweep('skin_paint', [[hw, yl, 1, 0], [hw, (yl + yc) / 2, 1, 0], [hw, yc, 1, 0], ...arc.slice(1)], xr, xf, .3);
  sweep('skin_paint', [[hw + .012, yl - .02, 1, 0], [hw + .012, yl + .03, 1, 0]], xr, xf, .3);
  /* Frame hoops: flat bar standing proud, wrapped over the roof */
  const full = [[hw, y0, 1, 0], [hw, y0 + .6, 1, 0], [hw, yl, 1, 0], [hw, yc, 1, 0], ...arc.slice(1)];
  const hoops = [xr, xr + L * .335, xr + L * .665, xf - .05];
  for (const x of hoops) { const a = x - (x === xr ? .012 : 0), b = x + .055, h = .034; sweep('skin_paint', full, a, b, .1, h, 1.12);
    for (const [e, nx] of [[a, -1], [b, 1]]) { const q = []; let v = 0; for (let i = 0; i < full.length - 1; i++) for (const s of [1, -1]) { const A = full[i], B = full[i + 1], p = (S, o) => [e, S[1] + o * S[3], s * (S[0] + o * S[2])];
      q.push({p: [p(A, -.038), p(A, h), p(B, h), p(B, -.038)], n: Array(4).fill([nx, 0, 0]), uv: [[v, 0], [v, .05], [v + .2, .05], [v + .2, 0]]}); } m.quads('skin_paint', q); } }
  /* Zinc dome bolts down the hoops and along the courses */
  const bolts = []; const bolt = (x, y, z, n) => bolts.push([x, y, z, n]);
  for (const x of hoops) for (const s of [1, -1]) for (let y = y0 + .1; y < yc; y += .19) bolt(x + .025, y, s * (hw + .034), s);
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const a = hoops[i] + .2, b = hoops[i + 1] - .1; for (let c = 1; c < courses; c += 2) for (let x = a; x < b; x += .3) bolt(x, y0 + (c + .45) * ch, s * (hw + .011), s); for (let x = a; x < b; x += .3) bolt(x, yl + .22, s * hw, s); }
  for (const [x, y, z, n] of bolts) m.add('zinc', new THREE.ConeGeometry(.0105, .007, 6, 1, true), [x, y, z + n * .0035], [n * 90, 0, 0]);
  /* Closed front wall */
  const wall = (x, nx, mat, inset = 0) => { const q = [], N = 14; for (let i = 0; i < N; i++) { const a = -hw + inset + (W - 2 * inset) * i / N, b = -hw + inset + (W - 2 * inset) * (i + 1) / N, n = [nx, 0, 0]; let y = y0; for (let j = 0; j < 6; j++) { const ya = y0 + (roofY(a) - inset - y0) * j / 6, yb = y0 + (roofY(b) - inset - y0) * j / 6, yc2 = y0 + (roofY(b) - inset - y0) * (j + 1) / 6, yd = y0 + (roofY(a) - inset - y0) * (j + 1) / 6;
      q.push({p: [[x, ya, a], [x, yb, b], [x, yc2, b], [x, yd, a]], n: Array(4).fill(n), uv: [[a + 1, ya], [b + 1, yb], [b + 1, yc2], [a + 1, yd]]}); } } m.quads(mat, q); };
  wall(xf, 1, 'skin_paint');

  /* Rear wall: waney-edged oak boards, cut round the door and the two portholes */
  const doorW = .62, doorH = 1.74, port = {z: .575, y: y0 + 1.2, r: .2}, zMax = hw - .004;
  const edge = []; for (let y = 0, i = 0; y < H + .3; i++) { edge.push({y: y0 + y, a: .008 + R() * .016, f: 2.5 + R() * 4, p: R() * 6, s: (R() - .5) * .05}); y += .13 + R() * .07; }
  const eY = (e, z) => e === edge[0] ? y0 : e.y + e.a * Math.sin(z * e.f + e.p) + .006 * Math.sin(z * 17 + e.p * 3) + e.s * z;
  const top = z => roofY(z) - .003;
  const cols = new Set([-zMax, zMax, -doorW / 2, doorW / 2, port.z, -port.z]); for (const s of [1, -1]) for (let i = -6; i <= 6; i++) cols.add(+(s * port.z + port.r * Math.sin(i / 6 * Math.PI / 2)).toFixed(5)); for (let z = -zMax; z < zMax; z += .085) cols.add(z);
  const zs = [...cols].filter(z => Math.abs(z) <= zMax + 1e-6).sort((a, b) => a - b).filter((z, i, A) => !i || z - A[i - 1] > .002);
  const gaps = (z, mid) => { if (Math.abs(mid) < doorW / 2) return [[y0 + doorH, top(z)]]; const d = Math.abs(Math.abs(z) - port.z); if (Math.abs(Math.abs(mid) - port.z) >= port.r) return [[y0, top(z)]]; const k = Math.sqrt(Math.max(0, port.r ** 2 - d * d)); return [[y0, port.y - k], [port.y + k, top(z)]]; };
  const oak = [];
  const meta = edge.map(() => ({u: R() * 1.6, v: R() * 1.6, t: .5 + R() * .78}));
  for (let c = 0; c < zs.length - 1; c++) { const a = zs[c], b = zs[c + 1], ga = gaps(a, (a + b) / 2), gb = gaps(b, (a + b) / 2);
    ga.forEach((pa, gi) => { const pb = gb[gi]; for (let i = 0; i < edge.length - 1; i++) { const e = edge[i], f = edge[i + 1], cl = (v, p) => Math.min(Math.max(v, p[0]), p[1]);
      const La = cl(eY(e, a), pa), Ha = cl(eY(f, a), pa), Lb = cl(eY(e, b), pb), Hb = cl(eY(f, b), pb); if (Ha - La < 1e-4 && Hb - Lb < 1e-4) continue;
      const d = (y, z) => xr - .012 - .024 * (1 - Math.min(1, Math.max(0, (y - eY(e, z)) / Math.max(.02, eY(f, z) - eY(e, z))))), M = meta[i + (a > 0 && i % 2 ? 0 : 0)], U = (y, z) => [z + 1 + M.u * .6, y - e.y + .1 + M.v], n = [-.985, .17, 0];
      // a rounded lower lip, then the face of the board
      const mid = (l, h) => l + Math.min(.016, (h - l) * .5), Ma = mid(La, Ha), Mb = mid(Lb, Hb);
      oak.push({p: [[d(Ma, a), Ma, a], [d(Mb, b), Mb, b], [d(Hb, b), Hb, b], [d(Ha, a), Ha, a]], n: Array(4).fill(n), uv: [U(Ma, a), U(Mb, b), U(Hb, b), U(Ha, a)], t: M.t});
      oak.push({p: [[xr - .012, La, a], [xr - .012, Lb, b], [d(Mb, b), Mb, b], [d(Ma, a), Ma, a]], n: [[-.35, -.93, 0], [-.35, -.93, 0], [-.95, -.1, 0], [-.95, -.1, 0]], uv: [U(La, a), U(Lb, b), U(Mb, b), U(Ma, a)], t: M.t * .8}); } }); }
  m.quads('skin_oak', oak);
  // door frame, glass door and turned knob
  const xd = xr - .03;
  [-1, 1].forEach(s => m.board('skin_oak', [.09, doorH + .05, .05], [xd, y0 + doorH / 2, s * (doorW / 2 + .01)], [0, 0, 0], {ch: .008, tint: .72}));
  m.board('skin_oak', [.09, .055, doorW + .12], [xd, y0 + doorH + .01, 0], [0, 0, 0], {ch: .008, tint: .72});
  m.board('skin_oak', [.1, .035, doorW + .06], [xd - .005, y0 + .018, 0], [0, 0, 0], {ch: .006, tint: .7});
  m.add('pane', new THREE.BoxGeometry(.01, doorH - .06, doorW - .05), [xr - .025, y0 + doorH / 2 + .01, 0]);
  m.add('skin_oak', lathe([[0, .05], [.018, .048], [.026, .035], [.022, .02], [.011, .012], [.011, -.01]], 12), [xr - .032, y0 + 1.0, doorW / 2 - .07], [0, -90, 0], [1, 1, 1], {tint: 1.25});
  [.3, 1.45].forEach(y => m.board('zinc', [.02, .07, .05], [xr - .034, y0 + y, -doorW / 2 + .045], [0, 0, 0], {tint: 1}));
  // portholes: dark seal, oak reveal ring, glass
  for (const s of [1, -1]) {
    m.add('skin_oak', lathe([[port.r + .034, -.03], [port.r + .03, .036], [port.r + .02, .044], [port.r - .006, .04], [port.r - .012, .03], [port.r - .012, -.03]], 32), [xr, port.y, s * port.z], [0, -90, 0], [1, 1, 1], {tint: .7});
    m.add('iron', new THREE.TorusGeometry(port.r - .016, .008, 6, 32), [xr - .012, port.y, s * port.z], [0, 90, 0]);
    m.add('pane', new THREE.CircleGeometry(port.r - .01, 28), [xr - .01, port.y, s * port.z], [0, -90, 0]);
  }

  /* Inside, seen through the glass: lining, two long benches, stove and a warm strip light */
  const ix0 = xr + .02, ix1 = xf - .06, iw = hw - .06, q = [];
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = ix0 + (ix1 - ix0) * i / 6, b = ix0 + (ix1 - ix0) * (i + 1) / 6; q.push({p: [[a, y0 + .04, s * iw], [b, y0 + .04, s * iw], [b, yc + .1, s * iw], [a, yc + .1, s * iw]], n: Array(4).fill([0, 0, -s]), uv: [[.1, a - ix0], [.1, b - ix0], [1.5, b - ix0], [1.5, a - ix0]], t: .8});
    q.push({p: [[a, yc + .1, s * iw], [b, yc + .1, s * iw], [b, y0 + H - .14, s * .3], [a, y0 + H - .14, s * .3]], n: Array(4).fill([0, -.8, -s * .6]), uv: [[a - ix0, .1], [b - ix0, .1], [b - ix0, .7], [a - ix0, .7]], t: .7}); }
  m.quads('skin_lining', q); wall(ix1, -1, 'skin_lining', .06);
  m.add('iron', new THREE.BoxGeometry(L - .1, .03, W - .1), [x0, y0 + .02, 0]);
  for (const s of [1, -1]) { for (let k = 0; k < 4; k++) m.board('skin_lining', [L - .75, .025, .098], [x0 - .3, y0 + .78, s * (iw - .055 - k * .106)], [0, 0, 0], {tint: 1 + R() * .3}); m.board('skin_lining', [L - .75, .09, .025], [x0 - .3, y0 + .72, s * (iw - .43)]); m.board('skin_lining', [L - .75, .025, .2], [x0 - .3, y0 + .38, s * (iw - .4)]); }
  m.add('iron', new THREE.CylinderGeometry(.19, .19, .75, 14), [ix1 - .3, y0 + .42, .05]);
  m.add('glow', new THREE.BoxGeometry(1.9, .012, .02), [x0 - .3, y0 + .69, iw - .4]); m.add('glow', new THREE.BoxGeometry(1.9, .012, .02), [x0 - .3, y0 + .69, -iw + .4]);

  /* Roof: long skylight and stove flue with a cowl */
  const ys = y0 + H, sl = 1.5, sx = x0 - .35;
  [-1, 1].forEach(s => { m.board('iron', [sl, .05, .045], [sx, ys + .008, s * .3], [0, 0, 0], {tint: 1}); m.board('iron', [.045, .05, .645], [sx + s * sl / 2, ys + .008, 0], [0, 0, 0], {tint: 1}); });
  m.add('sky', new THREE.BoxGeometry(sl - .02, .012, .58), [sx, ys + .024, 0]);
  const fx = ix1 - .3; m.add('zinc', lathe([[.078, -.12], [.078, .68], [.088, .68], [.088, .73], [.078, .73]], 20), [fx, ys, .05], [-90, 0, 0]);
  m.add('iron', lathe([[.17, -.05], [.15, .015], [.086, .04]], 20), [fx, ys, .05], [-90, 0, 0]);
  m.add('zinc', lathe([[0, .84], [.06, .83], [.145, .79], [.145, .782], [0, .8]], 20), [fx, ys, .05], [-90, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; m.add('zinc', new THREE.BoxGeometry(.012, .08, .003), [fx + .083 * Math.cos(a), ys + .76, .05 + .083 * Math.sin(a)], [0, -a * 57.3, 0]); }

  /* Ramp lowered as the entrance deck: phenolic ply, oak end board, grip battens, hinges and struts */
  const ang = Math.atan2(y0 - .03, P.ramp) * 57.3, along = (t, up) => { const l = Math.hypot(P.ramp, y0 - .03), c = P.ramp / l, s = (y0 - .03) / l; return [xr - .02 - t * c - up * s, y0 - .01 - t * s + up * c, 0]; }, rl = Math.hypot(P.ramp, y0 - .03) - .02;
  [-1, 1].forEach(s => m.board('ply', [rl - .16, .03, hw - .07], along(rl / 2 - .08, 0).map((v, i) => i === 2 ? s * (hw / 2 - .03) : v), [0, 0, ang], {tint: 1}));
  m.board('skin_oak', [.15, .034, W - .13], along(rl - .075, 0), [0, 0, ang], {ch: .006, tint: 1});
  for (let i = 1; i < 6; i++) m.board('ply', [.035, .018, W - .2], along(i * rl / 6.6, .024), [0, 0, ang], {tint: .7});
  [-1, 1, 0].forEach(s => m.board('skin_paint', [rl - .02, .045, s ? .035 : .05], along(rl / 2, -.004).map((v, i) => i === 2 ? s * (hw - .045) : v), [0, 0, ang], {tint: 1}));
  [-1, 1].forEach(s => m.add('zinc', new THREE.CylinderGeometry(.016, .016, .16, 8), [xr - .02, y0 - .015, s * (hw - .2)], [90, 0, 0]));

  /* Chassis, axles, wheels and pressed mudguards */
  [-1, 1].forEach(s => m.board('iron', [L, .09, .05], [x0, y0 - .05, s * (hw - .12)], [0, 0, 0], {tint: 1}));
  for (let i = 0; i < 6; i++) m.board('iron', [.05, .06, W - .1], [xr + .1 + (L - .2) * i / 5, y0 - .04, 0], [0, 0, 0], {tint: 1});
  const wr = P.wheel, ax = x0 + .1, gap = .335, wz = hw + .115;
  for (const dx of [-gap, gap]) { m.board('iron', [.07, .07, W + .06], [ax + dx, wr, 0], [0, 0, 0], {tint: 1});
    for (const s of [1, -1]) { const at = [ax + dx, wr, s * wz], ro = [0, s > 0 ? 0 : 180, 0], w = .082;
      m.add('tyre', lathe([[wr * .62, -w * .8], [wr * .8, -w], [wr * .95, -w * .9], [wr, -w * .66], [wr, -w * .2], [wr - .008, -w * .17], [wr - .008, w * .17 - .004], [wr, w * .2], [wr, w * .66], [wr * .95, w * .9], [wr * .8, w], [wr * .66, w * .86], [wr * .62, w * .7]], 36), at, ro);
      m.add('skin_paint', lathe([[wr * .65, w * .78], [wr * .6, w * .74], [wr * .56, w * .3], [wr * .46, w * .16], [wr * .36, w * .34], [wr * .24, w * .4], [wr * .22, w * .3], [0, w * .3]], 28), at, ro, [1, 1, 1], {tint: 1.2});
      m.add('zinc', lathe([[.036, w * .3], [.036, w * .62], [.03, w * .7], [0, w * .72]], 14), at, ro);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; m.add('zinc', new THREE.CylinderGeometry(.009, .009, .02, 6), [at[0] + .056 * Math.cos(a), at[1] + .056 * Math.sin(a), at[2] + s * w * .42], [90, 0, 0]); } } }
  const gr = wr + .055, g0 = [], N = 9; for (let i = 0; i <= N; i++) { const a = Math.PI * 1.06 - i / N * Math.PI * .56; g0.push([ax - gap + gr * Math.cos(a), wr + gr * Math.sin(a), Math.cos(a), Math.sin(a)]); } for (let i = N; i >= 0; i--) { const p = g0[i]; g0.push([2 * ax - p[0], p[1], -p[2], p[3]]); }
  for (const s of [1, -1]) { const q2 = []; let u = 0; for (let i = 0; i < g0.length - 1; i++) { const A = g0[i], B = g0[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), zi = s * (hw - .005), zo = s * (hw + .235);
      for (const k of [1, -1]) { const o = k < 0 ? -.004 : 0, p = (S, z) => [S[0] + o * S[2], S[1] + o * S[3], z], n = S => [k * S[2], k * S[3], 0]; for (let j = 0; j < 2; j++) { const za = zi + (zo - zi) * j / 2, zb = zi + (zo - zi) * (j + 1) / 2; q2.push({p: [p(A, za), p(B, za), p(B, zb), p(A, zb)], n: [n(A), n(B), n(B), n(A)], uv: [[u, j * .12], [u + l, j * .12], [u + l, j * .12 + .12], [u, j * .12 + .12]], t: 1.1}); } }
      const dn = S => [S[0] - .03 * S[2], S[1] - .03 * S[3], zo]; for (const k of [1, -1]) q2.push({p: [[A[0], A[1], zo], [B[0], B[1], zo], dn(B), dn(A)], n: Array(4).fill([0, 0, s * k]), uv: [[u, .3], [u + l, .3], [u + l, .33], [u, .33]], t: 1.15}); u += l; } m.quads('skin_paint', q2); }

  /* Lamps, handles and latches on the rear corners */
  for (const s of [1, -1]) { m.board('iron', [.03, .15, .1], [xr + .05, y0 + 1.1, s * (hw + .075)], [0, 0, 0], {tint: 1});
    m.board('lensR', [.045, .14, .05], [xr + .02, y0 + 1.1, s * (hw + .052)], [0, 0, 0], {ch: .012, tint: 1}); m.board('lensA', [.045, .14, .045], [xr + .02, y0 + 1.1, s * (hw + .1)], [0, 0, 0], {ch: .012, tint: 1});
    const X = xr + .13, Z = s * (hw + .055); m.rod('iron', .008, [X, y0 + 1.36, Z], [X, y0 + 1.55, Z], 6); m.rod('iron', .008, [X, y0 + 1.36, Z], [X, y0 + 1.36, s * hw], 6); m.rod('iron', .008, [X, y0 + 1.55, Z], [X, y0 + 1.55, s * hw], 6);
    m.rod('zinc', .007, [xr + .03, y0 + .36, s * (hw + .06)], [xr + .03, y0 + .62, s * (hw + .06)], 6); m.add('zinc', new THREE.TorusGeometry(.022, .007, 5, 12), [xr + .03, y0 + .335, s * (hw + .06)], [0, 90, 0]); m.board('iron', [.05, .02, .07], [xr + .03, y0 + .6, s * (hw + .045)], [0, 0, 0], {tint: 1}); }
  // small vent window each side
  for (const s of [1, -1]) { m.board('iron', [.09, .2, .02], [xr + L * .52, yl + .3, s * (hw + .006)], [0, 0, 0], {ch: .008, tint: 1}); m.board('skin_oak', [.055, .16, .02], [xr + L * .52, yl + .3, s * (hw + .01)], [0, 0, 0], {tint: 1}); }

  /* Drawbar, coupling, jockey wheel and corner steadies */
  const hx = xr + P.overall, dy = y0 - .05;
  for (const s of [1, -1]) m.beam('iron', .05, .08, [xf - .3, dy, s * (hw - .14)], [hx - .32, dy, s * .045]);
  m.board('zinc', [.34, .08, .09], [hx - .2, dy + .04, 0], [0, 0, 0], {ch: .015, tint: 1}); m.add('zinc', new THREE.SphereGeometry(.052, 12, 8), [hx - .055, dy + .03, 0]);
  m.rod('iron', .01, [hx - .28, dy + .09, 0], [hx - .12, dy + .17, 0], 6);
  m.rod('zinc', .024, [hx - .5, .2, .12], [hx - .5, dy + .42, .12], 10); m.rod('zinc', .008, [hx - .5, dy + .42, .12], [hx - .4, dy + .42, .12], 6); m.board('iron', [.07, .09, .1], [hx - .5, dy, .09], [0, 0, 0], {tint: 1});
  m.add('tyre', lathe([[.03, -.03], [.1, -.028], [.1, .028], [.03, .03]], 20), [hx - .5, .1, .12]); m.add('zinc', lathe([[.05, .032], [0, .034]], 12), [hx - .5, .1, .12]);
  for (const x of [xr + .16, xf - .16]) for (const s of [1, -1]) { m.rod('zinc', .018, [x, .02, s * (hw - .16)], [x, y0 - .02, s * (hw - .16)], 8); m.board('zinc', [.1, .012, .1], [x, .008, s * (hw - .16)], [0, 0, 0], {tint: 1}); }
  return m;
}
