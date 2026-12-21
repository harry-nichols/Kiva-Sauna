// The hired Wildwood Black Sauna (seats 5), modelled from the look of the supplier's photos (reference only).
// The supplier publishes no external sizes: every number in SIZE is an ESTIMATE. Change them and rebuild.
import {THREE} from './kit.mjs';
import {RealModel, lathe} from './real.mjs';
import {runningGear, drawbar} from './trailer-gear.mjs';

export const SIZE = {L: 3.0, W: 1.6, H: 2.05, floor: .42, overall: 4.25, ramp: 1.2, nose: .42, edge: .24, crown: .05, wheel: .29};

export function saunaBlack(P = SIZE) {
  const m = new RealModel('sauna_black', 23), {L, W, H, floor: y0, nose, edge, crown} = P, R = m.rand;
  const xr = -P.overall / 2, xf = xr + L, x0 = (xr + xf) / 2, hw = W / 2, yc = y0 + H - crown - edge;
  m.mat('skin_paint', {color: 0x26272a, roughness: .5, metalness: .15});
  m.mat('skin_oak', {color: 0xc4a678, roughness: .55});
  m.mat('skin_lining', {color: 0xaa7042, roughness: .75});
  m.mat('skin_timber', {color: 0x9fadad, roughness: .9});
  m.mat('zinc', {color: 0xb9bec2, roughness: .38, metalness: .8});
  m.mat('iron', {color: 0x17191b, roughness: .6, metalness: .3});
  m.mat('tyre', {color: 0x1b1b1c, roughness: .92});
  m.mat('rubber', {color: 0x202122, roughness: .85});
  m.mat('pane', {color: 0x0f1618, roughness: .04, metalness: .3, opacity: .82});
  m.mat('sky', {color: 0x5a6f7d, roughness: .04, metalness: .3, opacity: .75});
  m.mat('lensR', {color: 0xa81214, roughness: .2, metalness: .35}); m.mat('lensA', {color: 0xe0760e, roughness: .2, metalness: .35});
  m.mat('glow', {color: 0xffc070, emissive: 0xffa040, emissiveStrength: 1.4, roughness: .3});

  /* Plan outline from the rear +Z corner, along the side, round the nose and back: [x, z, nx, nz, distance] */
  const plan = []; const put = (x, z, nx, nz) => { const q = plan.at(-1); plan.push([x, z, nx, nz, q ? q[4] + Math.hypot(x - q[0], z - q[1]) : 0]); };
  const nS = 9, nA = 8; for (let i = 0; i < nS; i++) put(xr + (L - nose) * i / nS, hw, 0, 1);
  for (let i = 0; i <= nA; i++) { const a = i / nA * Math.PI / 2; put(xf - nose + nose * Math.sin(a), hw - nose + nose * Math.cos(a), Math.sin(a), Math.cos(a)); }
  const half = plan.length, U = S => Math.min(S[4], plan.at(-1)[4] - S[4]); for (let i = half - 1; i >= 0; i--) { const p = plan[i]; put(p[0], -p[1], p[2], -p[3]); }
  // rows: [inset, y, outward share of the normal, upward share]
  const skin = (rows, t = 1) => { const q = []; let v = .1;
    for (let j = 0; j < rows.length - 1; j++) { const [ia, ya, oa, ua] = rows[j], [ib, yb, ob, ub] = rows[j + 1], l = Math.hypot(ib - ia, yb - ya);
      for (let i = 0; i < plan.length - 1; i++) { const A = plan[i], B = plan[i + 1], p = (S, k, y) => [S[0] - k * S[2], y, S[1] - k * S[3]], n = (S, o, u) => [S[2] * o, u, S[3] * o];
        q.push({p: [p(A, ia, ya), p(B, ia, ya), p(B, ib, yb), p(A, ib, yb)], n: [n(A, oa, ua), n(B, oa, ua), n(B, ob, ub), n(A, ob, ub)], uv: [[U(A), v], [U(B), v], [U(B), v + l], [U(A), v + l]], t}); }
      v += l; } m.quads('skin_paint', q); };
  const wall = []; for (let i = 0; i <= 5; i++) wall.push([0, y0 + (yc - y0) * i / 5, 1, 0]);
  skin(wall);
  // rolled gutter lip where the moulded roof sits over the walls
  skin([[0, yc - .03, .3, -1], [-.022, yc - .026, .6, -.8], [-.03, yc - .008, 1, 0], [-.026, yc + .014, .8, .6], [-.004, yc + .024, .3, 1]], 1.1);
  const dome = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; dome.push([edge * (1 - Math.cos(a)) - .006, yc + .015 + (edge - .015) * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  skin(dome, 1.05);
  const roofY = z => { const a = Math.abs(z), f = hw - edge; return a > f ? yc + Math.sqrt(Math.max(0, edge ** 2 - (a - f) ** 2)) : yc + edge + crown * (1 - (a / f) ** 2); };
  { const q = [], K = 6; for (let i = 0; i < half - 1; i++) { const A = plan[i], B = plan[i + 1], xa = A[0] - edge * A[2], xb = B[0] - edge * B[2], za = A[1] - edge * A[3], zb = B[1] - edge * B[3], c = (x, u) => yc + edge + crown * (1 - u * u) * Math.min(1, Math.sqrt(Math.max(0, (xf - edge - x) / .5)));
      for (let k = 0; k < K; k++) { const u = -1 + 2 * k / K, w = -1 + 2 * (k + 1) / K; q.push({p: [[xa, c(xa, u), za * u], [xb, c(xb, u), zb * u], [xb, c(xb, w), zb * w], [xa, c(xa, w), za * w]], n: [u, u, w, w].map(e => [0, 1, .12 * e]), uv: [[xa + 3, za * u + 1], [xb + 3, zb * u + 1], [xb + 3, zb * w + 1], [xa + 3, za * w + 1]], t: 1.05}); } }
    m.quads('skin_paint', q); }
  /* Panel seams, side door outline and handle, vent */
  for (const s of [1, -1]) for (const x of [xr + .05, xr + .72, xr + 1.36, xf - nose - .06]) m.board('skin_paint', [.028, yc - y0 - .04, .012], [x, (y0 + yc) / 2 - .02, s * (hw + .004)], [0, 0, 0], {ch: .004, tint: 1.12});
  for (const s of [1, -1]) { m.board('iron', [L - nose, .07, .02], [xr + (L - nose) / 2, y0 + .035, s * (hw + .008)], [0, 0, 0], {tint: 1}); for (let x = xr + .15; x < xf - nose; x += .2) m.add('zinc', new THREE.ConeGeometry(.009, .006, 6, 1, true), [x, y0 + .05, s * (hw + .021)], [s * 90, 0, 0]); }
  { const X = xf - nose - .16, Z = hw + .05; m.rod('iron', .008, [X, y0 + .95, Z], [X, y0 + 1.15, Z], 6); m.rod('iron', .008, [X, y0 + .95, Z], [X, y0 + .95, hw], 6); m.rod('iron', .008, [X, y0 + 1.15, Z], [X, y0 + 1.15, hw], 6); }
  m.board('iron', [.02, .09, .3], [xf + .004, yc - .16, 0], [0, 0, 0], {tint: 1});

  /* Rear wall: upright oak boards on the left of the door as you face it, dark sliding glass door on the right */
  const xb = xr - .018, doorH = 1.72, d0 = .06, d1 = .7, zr = hw - .03, top = yc - .02;
  const uprights = (a, b, n, y1, y2) => { let z = a; const w = Array.from({length: n}, () => .8 + R() * .4), sum = w.reduce((p, c) => p + c, 0); for (const k of w) { const bw = (b - a) * k / sum; m.board('skin_oak', [.03, y2 - y1, bw - .003], [xb, (y1 + y2) / 2, z + bw / 2], [0, 0, 0], {ch: .005, seg: .3, tint: .55 + R() * .6}); z += bw; } };
  uprights(-zr, d0 - .035, 6, y0 + .02, top); uprights(d1 + .035, zr, 1, y0 + .02, top); uprights(d0 - .035, d1 + .035, 4, y0 + doorH + .06, top);
  [d0 - .017, d1 + .017].forEach(z => m.board('skin_oak', [.055, doorH + .05, .035], [xb - .008, y0 + doorH / 2 + .02, z], [0, 0, 0], {ch: .005, tint: .85}));
  m.board('skin_oak', [.055, .04, d1 - d0 + .07], [xb - .008, y0 + doorH + .045, (d0 + d1) / 2], [0, 0, 0], {ch: .005, tint: .8}); m.board('skin_oak', [.07, .035, W - .08], [xb - .01, y0 + .012, 0], [0, 0, 0], {ch: .005, tint: .75});
  // end of the moulded roof above the boards
  { const q = [], N = 16; for (let i = 0; i < N; i++) { const a = -hw + W * i / N, b = -hw + W * (i + 1) / N, n = Array(4).fill([-1, 0, 0]); q.push({p: [[xr - .004, top - .03, a], [xr - .004, top - .03, b], [xr - .004, roofY(b), b], [xr - .004, roofY(a), a]], n, uv: [[a + 1, 0], [b + 1, 0], [b + 1, .3], [a + 1, .3]], t: 1}); } m.quads('skin_paint', q); }
  [-1, 1].forEach(s => m.board('iron', [.05, yc - y0, .035], [xr - .02, (y0 + yc) / 2, s * (hw - .012)], [0, 0, 0], {tint: 1.2}));
  // the door, with an oak heart let into it
  const xg = xb - .042, zd = (d0 + d1) / 2;
  m.add('pane', new THREE.BoxGeometry(.01, doorH, d1 - d0), [xg, y0 + doorH / 2 + .03, zd]);
  const heart = (k, o = new THREE.Shape()) => { o.moveTo(0, -.055 * k); o.bezierCurveTo(-.03 * k, -.03 * k, -.06 * k, -.005 * k, -.06 * k, .025 * k); o.bezierCurveTo(-.06 * k, .055 * k, -.015 * k, .06 * k, 0, .03 * k); o.bezierCurveTo(.015 * k, .06 * k, .06 * k, .055 * k, .06 * k, .025 * k); o.bezierCurveTo(.06 * k, -.005 * k, .03 * k, -.03 * k, 0, -.055 * k); return o; };
  { const h = heart(1.15); h.holes.push(heart(.72, new THREE.Path())); m.add('skin_oak', new THREE.ExtrudeGeometry(h, {depth: .018, bevelEnabled: false, curveSegments: 6}), [xg - .004, y0 + 1.0, zd], [0, -90, 0], [1, 1, 1], {tint: 1.2}); }
  // flat black rail with two strap hangers
  const yr = y0 + doorH + .09; m.board('iron', [.012, .042, W - .14], [xg - .004, yr, 0], [0, 0, 0], {tint: 1.2});
  [d0 + .05, d1 - .05].forEach(z => { m.board('iron', [.008, .22, .042], [xg - .014, yr - .05, z], [0, 0, 0], {tint: 1.2}); m.add('iron', new THREE.CylinderGeometry(.034, .034, .012, 16), [xg - .014, yr + .045, z], [0, 0, 90]); });
  [-zr + .1, -zr + .55].forEach(z => m.add('zinc', new THREE.CylinderGeometry(.009, .009, .02, 6), [xg - .012, yr, z], [0, 0, 90]));
  // two coat hooks on the boards
  [-.5, -.32].forEach(z => { m.rod('iron', .006, [xb - .015, y0 + 1.45, z], [xb - .07, y0 + 1.44, z], 6); m.rod('iron', .006, [xb - .07, y0 + 1.44, z], [xb - .075, y0 + 1.475, z], 6); });

  /* Visor: the upper door flap propped open over the entrance */
  const vl = .46, va = 16, vx = xr - .03, vy = yc + .1, end = [vx - vl * Math.cos(va / 57.3), vy + vl * Math.sin(va / 57.3)];
  m.board('skin_paint', [vl, .03, W - .02], [(vx + end[0]) / 2, (vy + end[1]) / 2, 0], [0, 0, -va], {ch: .006, tint: 1});
  m.board('zinc', [.02, .042, W], [end[0], end[1], 0], [0, 0, -va], {tint: .8});
  for (const s of [1, -1]) m.rod('iron', .007, [xr - .03, yc - .42, s * (hw - .012)], [end[0] + .08, end[1] - .03, s * (hw - .04)], 6);

  /* Inside, seen faintly through the glass: lining, L-shaped bench, warm light */
  const ix1 = xf - .12, iw = hw - .06; const lq = [];
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = xr + .02 + (ix1 - xr) * i / 4, b = xr + .02 + (ix1 - xr) * (i + 1) / 4; lq.push({p: [[a, y0 + .04, s * iw], [b, y0 + .04, s * iw], [b, yc, s * iw], [a, yc, s * iw]], n: Array(4).fill([0, 0, -s]), uv: [[.1, a - xr], [.1, b - xr], [1.6, b - xr], [1.6, a - xr]], t: .9}); }
  lq.push({p: [[ix1 - .12, y0 + .04, -iw], [ix1 - .12, y0 + .04, iw], [ix1 - .12, yc, iw], [ix1 - .12, yc, -iw]], n: Array(4).fill([-1, 0, 0]), uv: [[.1, .2], [.1, 1.6], [1.6, 1.6], [1.6, .2]], t: .9});
  m.quads('skin_lining', lq); m.add('iron', new THREE.BoxGeometry(L - .5, .03, W - .1), [x0 - .2, y0 + .01, 0]);
  for (let k = 0; k < 4; k++) m.board('skin_lining', [1.9, .03, .11], [ix1 - 1.1, y0 + .5, -iw + .07 + k * .115], [0, 0, 0], {tint: 1 + R() * .25});
  for (let k = 0; k < 4; k++) m.board('skin_lining', [.11, .03, W - .7], [ix1 - .2 - k * .115, y0 + .5, .24], [0, 0, 0], {tint: 1 + R() * .25});
  m.add('glow', new THREE.BoxGeometry(1.4, .012, .02), [ix1 - 1.1, y0 + .46, -iw + .48]);

  /* Roof: skylight and stove flue with a wide cowl */
  const ys = y0 + H, sl = .95, sx = x0 - .25;
  [-1, 1].forEach(s => { m.board('iron', [sl, .05, .045], [sx, ys + .005, s * .33], [0, 0, 0], {tint: 1}); m.board('iron', [.045, .05, .7], [sx + s * sl / 2, ys + .005, 0], [0, 0, 0], {tint: 1}); m.board('iron', [sl, .03, .02], [sx, ys + .02, s * .11], [0, 0, 0], {tint: 1}); });
  m.add('sky', new THREE.BoxGeometry(sl - .02, .012, .64), [sx, ys + .015, 0]);
  const fx = xf - .75, fz = -.42; m.add('zinc', lathe([[.07, -.12], [.07, .34], [.08, .34], [.08, .39], [.07, .39]], 20), [fx, ys - .03, fz], [-90, 0, 0]);
  m.add('iron', lathe([[.15, -.04], [.13, .02], [.078, .045]], 20), [fx, ys - .03, fz], [-90, 0, 0]);
  m.add('iron', lathe([[0, .52], [.08, .505], [.165, .47], [.17, .455], [.15, .455], [0, .48]], 22), [fx, ys - .03, fz], [-90, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; m.rod('iron', .007, [fx + .075 * Math.cos(a), ys + .34, fz + .075 * Math.sin(a)], [fx + .1 * Math.cos(a), ys + .43, fz + .1 * Math.sin(a)], 5); }

  /* Ramp lowered as a small timber deck, with a rubber mat by the door */
  const drop = y0 - .05, l = Math.hypot(P.ramp, drop), c = P.ramp / l, s0 = drop / l, ang = Math.atan2(drop, P.ramp) * 57.2958, at = (t, up, z = 0) => [xr - .05 - t * c - up * s0, y0 - .02 - t * s0 + up * c, z];
  const nb = 9, bw = (l - .04) / nb; for (let i = 0; i < nb; i++) m.board('skin_timber', [bw - .006, .026, W - .12], at((i + .5) * bw, .02), [0, 0, ang], {ch: .004, tint: .75 + R() * .45});
  [-1, 1].forEach(s => m.board('iron', [l, .06, .03], at(l / 2, 0, s * (hw - .045)), [0, 0, ang], {tint: 1.2})); m.board('iron', [.03, .05, W - .06], at(l - .02, 0), [0, 0, ang], {tint: 1.2});
  m.board('rubber', [.5, .008, d1 - d0], at(.27, .038, zd), [0, 0, ang], {tint: 1});

  runningGear(m, P);
  /* Lamp guards: bent bar round a red triangle and two lamps */
  for (const s of [1, -1]) { const X = xr - .01, Z = s * (hw + .1), Y = y0 + .1, a = [X, Y, Z - s * .085], b = [X, Y + .3, Z - s * .085], c2 = [X, Y + .46, Z - s * .1], d = [X, Y + .3, Z + s * .085], e = [X, Y, Z + s * .085];
    [[a, b], [c2, d], [d, e], [e, a]].forEach(([p, q]) => m.rod('iron', .01, p, q, 6));
    m.board('iron', [.02, .3, .15], [X + .02, Y + .15, Z], [0, 0, 0], {tint: 1});
    m.board('lensR', [.04, .06, .11], [X, Y + .14, Z], [0, 0, 0], {ch: .012, tint: 1}); m.board('lensA', [.04, .06, .11], [X, Y + .06, Z], [0, 0, 0], {ch: .012, tint: 1});
    const tr = new THREE.Shape(); tr.moveTo(-.07, 0); tr.lineTo(.07, 0); tr.lineTo(0, .115); tr.closePath(); m.add('lensR', new THREE.ExtrudeGeometry(tr, {depth: .012, bevelEnabled: false}), [X, Y + .2, Z], [0, -90, 0]); }
  drawbar(m, P);
  return m;
}
