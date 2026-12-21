// Shared trailer parts for the two hired saunas. P = {L, W, floor, overall, wheel} in metres. Rear at -X, coupling at +X.
import {THREE} from './kit.mjs';
import {lathe} from './real.mjs';

const frame = P => { const xr = -P.overall / 2, xf = xr + P.L; return {xr, xf, x0: (xr + xf) / 2, hw: P.W / 2, y0: P.floor, L: P.L, W: P.W}; };

export function runningGear(m, P) {
  const {xr, x0, hw, y0, L, W} = frame(P);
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
}

export function drawbar(m, P) {
  const {xr, xf, hw, y0} = frame(P);
  /* Drawbar, coupling, jockey wheel and corner steadies */
  const hx = xr + P.overall, dy = y0 - .05;
  for (const s of [1, -1]) m.beam('iron', .05, .08, [xf - .3, dy, s * (hw - .14)], [hx - .32, dy, s * .045]);
  m.board('zinc', [.34, .08, .09], [hx - .2, dy + .04, 0], [0, 0, 0], {ch: .015, tint: 1}); m.add('zinc', new THREE.SphereGeometry(.052, 12, 8), [hx - .055, dy + .03, 0]);
  m.rod('iron', .01, [hx - .28, dy + .09, 0], [hx - .12, dy + .17, 0], 6);
  m.rod('zinc', .024, [hx - .5, .2, .12], [hx - .5, dy + .42, .12], 10); m.rod('zinc', .008, [hx - .5, dy + .42, .12], [hx - .4, dy + .42, .12], 6); m.board('iron', [.07, .09, .1], [hx - .5, dy, .09], [0, 0, 0], {tint: 1});
  m.add('tyre', lathe([[.03, -.03], [.1, -.028], [.1, .028], [.03, .03]], 20), [hx - .5, .1, .12]); m.add('zinc', lathe([[.05, .032], [0, .034]], 12), [hx - .5, .1, .12]);
  for (const x of [xr + .16, xf - .16]) for (const s of [1, -1]) { m.rod('zinc', .018, [x, .02, s * (hw - .16)], [x, y0 - .02, s * (hw - .16)], 8); m.board('zinc', [.1, .012, .1], [x, .008, s * (hw - .16)], [0, 0, 0], {tint: 1}); }
}
