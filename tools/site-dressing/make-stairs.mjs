// The steps from the yard down to the car park, with their green side walls and handrail. Usage: npm install && node make-stairs.mjs
// Built in site metres (x east, z south, y above the model's zero at 12.33 m above sea level) about ORIGIN, so layout.json places it unturned.
// Worked out from Harry's photos ee027199 and 127730a1 and the 2021 and 2024 LiDAR: paving slabs from the yard, a flight going west beside a low
// green wall, a landing in a dip in the bank, then a few steps north to the tarmac. Good to about half a metre. The number of steps, the lower
// flight and the walls round the landing are read from the LiDAR and partly hidden in the photos. The model's ground is coarser and sits about
// 0.2 m higher than the real landing, so the landing is raised to match.
import {solid} from './solid.mjs';

const ORIGIN = [-18, -15.5], ZERO = 12.33, {quad, box, save} = solid();
const slab = (part, x0, x1, z0, z1, top, deep) => box(part, [(x0 + x1) / 2 - ORIGIN[0], top - ZERO - deep / 2, (z0 + z1) / 2 - ORIGIN[1]], [Math.abs(x1 - x0), deep, Math.abs(z1 - z0)]);
const TOP = 12.28, LAND = 11.1, X0 = -17.85, Z = [-16.1, -14.9];
// Paving slabs, 0.9 m wide, curving down from the yard's corner: [x, z] along the middle, each turned to face the next
const way = [[-15.9, -12.3], [-16.35, -13.1], [-16.75, -13.9], [-17.1, -14.65], [-17.4, -15.5]];
way.slice(1).forEach((b, k) => {
  const a = way[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], n = [-u[1], u[0]], y = TOP + .012 * (k % 2) - ZERO, w = k === 3 ? .56 : .45;
  const P = (s, t) => [a[0] + u[0] * s + n[0] * t - ORIGIN[0], a[1] + u[1] * s + n[1] * t - ORIGIN[1]], c = [P(-.02, -w), P(-.02, w), P(d - .03, w), P(d - .03, -w)];
  quad('paving', c.map(([x, z]) => [x, y, z]), [0, 1, 0]);
  c.forEach((p, i) => { const q = c[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l];
    quad('paving', [[q[0], y - .3, q[1]], [p[0], y - .3, p[1]], [p[0], y, p[1]], [q[0], y, q[1]]], m.map(v => -v)); });
});
slab('paving', X0, -17.0, Z[0], Z[1], TOP, .5);
// Upper flight, going west
const N = 8, RISE = (TOP - LAND) / N, GO = .29;
for (let k = 1; k < N; k++) slab(k % 2 ? 'step' : 'paving', X0 - GO * (k - 1), X0 - GO * k, Z[0], Z[1], TOP - RISE * k, 1.1);
const foot = X0 - GO * (N - 1), west = foot - 1.4;
slab('paving', foot, west, Z[0], Z[1], LAND, .6);
// Lower flight, going north off the landing to the tarmac
for (let k = 1; k <= 4; k++) slab(k % 2 ? 'step' : 'paving', foot - .15, west, Z[0] - .34 * (k - 1), Z[0] - .34 * k, LAND - .145 * k, .6);
// Green walls with a wider top board, stepping down once along the flight
const wall = (x0, x1, z0, z1, top, low) => { slab('green', x0, x1, z0, z1, top, top - low); const o = .03; slab('board', Math.min(x0, x1) - o, Math.max(x0, x1) + o, Math.min(z0, z1) - o, Math.max(z0, z1) + o, top + .04, .04); };
for (const [a, b] of [[Z[0] - .16, Z[0]], [Z[1], Z[1] + .16]]) { wall(X0 + .1, X0 - .95, a, b, TOP + .2, 11.3); wall(X0 - .98, foot + .05, a, b, TOP - .3, 10.6); }
wall(foot + .02, west - .16, Z[1], Z[1] + .16, TOP - .3, 10.6);
wall(west - .16, west, Z[0] - .1, Z[1] - .03, TOP - .3, 10.6);
// Handrail on the north side: a round green tube that levels off over the top post
const tube = (p, q, r = .024) => {
  const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), t = d.map(v => v / l), h = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = cross(t, h), m = Math.hypot(...u), U = u.map(v => v / m), V = cross(t, U), S = 8;
  const at = (o, a) => o.map((v, i) => v + r * (U[i] * Math.cos(a) + V[i] * Math.sin(a)));
  for (let k = 0; k < S; k++) { const a = k / S * 2 * Math.PI, b = (k + 1) / S * 2 * Math.PI, c = (a + b) / 2; quad('rail', [at(p, a), at(p, b), at(q, b), at(q, a)], U.map((v, i) => v * Math.cos(c) + V[i] * Math.sin(c))); }
};
const R = (x, y) => [x - ORIGIN[0], y - ZERO, Z[0] - .22 - ORIGIN[1]], up = .95;
tube(R(X0 + .12, TOP - .4), R(X0 + .12, TOP + up)); tube(R(X0 + .14, TOP + up), R(X0 - .1, TOP + up)); tube(R(X0 - .1, TOP + up), R(foot, LAND + up)); tube(R(foot, LAND - .4), R(foot, LAND + up));
await save('stairs', {paving: 0x6d6a62, step: 0x625f58, green: 0x2c4a37, board: 0x4a6152, rail: 0x24402f});
