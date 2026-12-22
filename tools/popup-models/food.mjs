// Food area for the Vision: coffee truck, taco trailer, parasol, menu board, bin and café set, plus the check-in desk and the Pop-up's plain one.
// Every name and sign is invented. Sizes are typical for each kind of vehicle, not a particular make.
import {THREE} from './kit.mjs';
import {lathe} from './real.mjs';
import {runningGear, drawbar} from './trailer-gear.mjs';

const V2 = THREE.Vector2;
// Outline from corner points [x, y, radius], anticlockwise, with the corners rounded off
function rounded(pts) {
  const out = [], n = pts.length;
  pts.forEach(([x, y, r = 0], i) => {
    if (!r) return out.push([x, y]);
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], p = new V2(x, y), u = new V2(a[0] - x, a[1] - y).normalize(), v = new V2(b[0] - x, b[1] - y).normalize();
    const half = Math.acos(THREE.MathUtils.clamp(u.dot(v), -1, 1)) / 2, t = r / Math.tan(half), A = p.clone().addScaledVector(u, t), B = p.clone().addScaledVector(v, t);
    const c = p.clone().addScaledVector(u.clone().add(v).normalize(), r / Math.sin(half)), a0 = Math.atan2(A.y - c.y, A.x - c.x); let da = Math.atan2(B.y - c.y, B.x - c.x) - a0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const k = Math.max(2, Math.ceil(Math.abs(da) / .28)); for (let j = 0; j <= k; j++) out.push([c.x + r * Math.cos(a0 + da * j / k), c.y + r * Math.sin(a0 + da * j / k)]);
  });
  return out;
}
const arch = (x, y, r, y0) => { const a0 = Math.asin((y0 - y) / r), out = []; for (let i = 0; i <= 14; i++) { const a = Math.PI - a0 + (2 * a0 - Math.PI) * i / 14; out.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return out; };
const clipY = (P, y, keepAbove) => { const o = [], s = keepAbove ? 1 : -1, d = p => s * (p[1] - y); P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = d(p), b = d(q); if (a >= 0) o.push(p); if (a * b < 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, y]); } }); return o; };
const shapeOf = (P, holes = []) => { const s = new THREE.Shape(P.map(p => new V2(...p))); s.holes = holes.map(h => new THREE.Path(h.map(p => new V2(...p)))); return s; };
const rect = (x0, x1, y0, y1, r = .03) => rounded([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);

// A panelled body: the outline swept across the width with rounded side edges. Two-tone paint splits at `belt`.
// The big flat side panels are left out of the shading bake (.flat), because they have no points in the middle.
function shell(m, P, {hw, r, belt, hatch}) {
  const n = P.length, N = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], e = new V2(p[1] - a[1], a[0] - p[0]).normalize().add(new V2(b[1] - p[1], p[0] - b[0]).normalize()); const l = e.length(); return e.divideScalar(l).multiplyScalar(Math.min(1.6, 2 / l)); });
  const unit = N.map(v => v.clone().normalize()), rows = [];
  for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI / 2; rows.push([hw - r + r * Math.sin(a), r * (1 - Math.cos(a)), Math.sin(a)]); }
  const strip = [...rows.map(([z, d, s]) => [-z, d, -s]).reverse(), ...[-.5, 0, .5].map(t => [t * (hw - r) * 1.2, 0, 0]), ...rows], upper = [], lower = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = (P[i][1] + P[j][1]) / 2 > belt ? upper : lower, len = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
    for (let k = 0; k < strip.length - 1; k++) { const v = (h, [z, d]) => [P[h][0] - N[h].x * d, P[h][1] - N[h].y * d, z], nn = (h, [, , s]) => { const c = Math.sqrt(1 - s * s); return [unit[h].x * c, unit[h].y * c, s]; }, [a, b] = [strip[k], strip[k + 1]];
      q.push({p: [v(i, a), v(j, a), v(j, b), v(i, b)], n: [nn(i, a), nn(j, a), nn(j, b), nn(i, b)], uv: [[0, a[0]], [len, a[0]], [len, b[0]], [0, b[0]]]}); } }
  if (upper.length) m.quads('body.top', upper); if (lower.length) m.quads('body.low', lower);
  const inset = P.map((p, i) => [p[0] - N[i].x * r, p[1] - N[i].y * r]), sh = (k, side) => shapeOf(clipY(inset, belt, k), k && side > 0 && hatch ? [hatch] : []);
  for (const s of [1, -1]) for (const up of [true, false]) { const g = new THREE.ShapeGeometry(sh(up, s), 6); if (s < 0) g.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 0, s); m.add(up ? 'body.top.flat' : 'body.low.flat', g, [0, 0, s * hw]); }
}
const panel = (m, mat, P, z, d = .008) => m.add(mat, new THREE.ExtrudeGeometry(shapeOf(P), {depth: d, bevelEnabled: false}), [0, 0, z > 0 ? z : z - d]);

const mats = (m, top, low) => {
  // metalness .3 keeps the site's weathering from taking warm paint for wood
  for (const [k, c] of [['top', top], ['low', low]]) for (const f of ['', '.flat']) m.mat(`body.${k}${f}`, {color: c, roughness: .4, metalness: .3});
  m.mat('skin_paint', {color: 0x26272a, roughness: .5, metalness: .15}); m.mat('zinc', {color: 0xb9bec2, roughness: .38, metalness: .8}); m.mat('inox', {color: 0xcfd3d5, roughness: .3, metalness: .7});
  m.mat('iron', {color: 0x17191b, roughness: .6, metalness: .3}); m.mat('tyre', {color: 0x1b1b1c, roughness: .92});
  m.mat('lensR', {color: 0xa81214, roughness: .2, metalness: .35}); m.mat('lensA', {color: 0xe0760e, roughness: .2, metalness: .35}); m.mat('lensW', {color: 0xe8ecee, roughness: .12, metalness: .35});
  m.mat('pane', {color: 0x10181c, roughness: .05, metalness: .5}); m.mat('plate', {color: 0xf2c414, roughness: .5, metalness: .3}); m.mat('plateW', {color: 0xf0f0ec, roughness: .5});
  m.mat('cream', {color: 0xe9e3d3, roughness: .6}); m.mat('dark', {color: 0x24211e, roughness: .5, metalness: .3}); m.mat('paper', {color: 0xf4efe4, roughness: .8}); m.mat('kraft', {color: 0xb08a5e, roughness: .9, metalness: .3});
};
const pot = (m, mat, x, y, z, r, h, k = 1) => m.add(mat, new THREE.LatheGeometry([[0, 0], [r, 0], [r * k, h], [r * k * .9, h], [0, h * .92]].map(p => new V2(...p)), 14), [x, y, z]);

// The serving side: lined kitchen behind the hatch, lifted flap on gas struts, timber counter outside.
// h = {x0, x1, y0, y1} hatch opening; hw = half width of the body; floor/ceil/ends of the kitchen
function serving(m, h, {hw, floor, ceil, xa, xb, flap, lamps = 4}) {
  const w = h.x1 - h.x0, cx = (h.x0 + h.x1) / 2, zb = -hw + .07, zf = hw - .03;
  // lining
  const nb = 7, bh = (ceil - floor) / nb; for (let i = 0; i < nb; i++) m.box('cream', [xb - xa, bh - .004, .02], [(xa + xb) / 2, floor + bh * (i + .5), zb]);
  for (const x of [xa, xb]) for (let i = 0; i < nb; i++) m.box('cream', [.02, bh - .004, zf - zb], [x, floor + bh * (i + .5), (zb + zf) / 2]);
  m.box('dark', [xb - xa, .03, zf - zb], [(xa + xb) / 2, floor, (zb + zf) / 2]); for (let i = 0; i < 5; i++) m.box('cream', [xb - xa, .015, (zf - zb) / 5], [(xa + xb) / 2, ceil, zb + (zf - zb) * (i + .5) / 5]);
  for (let i = 0; i < lamps; i++) m.box('glow', [w / lamps * .5, .02, .05], [h.x0 + w * (i + .5) / lamps, ceil - .02, .1]);
  // frame round the opening, inner worktop, outside counter on brackets
  const f = .045; for (const y of [h.y0, h.y1]) m.box('zinc', [w + f, f, .05], [cx, y, hw]); for (const x of [h.x0, h.x1]) m.box('zinc', [f, h.y1 - h.y0, .05], [x, (h.y0 + h.y1) / 2, hw]);
  m.box('inox', [w + .1, .04, .5], [cx, h.y0 - .03, hw - .29]); m.box('cream', [w + .1, h.y0 - floor - .06, .03], [cx, (h.y0 + floor) / 2 - .02, hw - .5]);
  for (let i = 0; i < 3; i++) m.box('skin_furn', [w - .06, .035, .094], [cx, h.y0 + .035, hw + .075 + i * .097]);
  for (const x of [h.x0 + .07, h.x1 - .07]) { m.beam('iron', .025, .025, [x, h.y0 - .2, hw + .012], [x, h.y0 + .005, hw + .27]); m.box('iron', [.025, .025, .3], [x, h.y0 + .008, hw + .16]); }
  // flap
  const a = 12 * Math.PI / 180, L = flap, dz = Math.cos(a), dy = Math.sin(a), top = [cx, h.y1 + .035, hw + .02], C = [cx, top[1] + dy * L / 2, top[2] + dz * L / 2], rx = [-12, 0, 0];
  m.box('body.top', [w, .035, L], C, rx); m.box('cream', [w - .08, .006, L - .08], [C[0], C[1] - .021 * dz, C[2] + .021 * dy], rx); m.box('zinc', [w + .01, .045, .03], [cx, top[1] + dy * L, top[2] + dz * L], rx);
  for (const x of [h.x0 + .06, h.x1 - .06]) { const A = [x, h.y0 + .42, hw + .01], B = [x, top[1] + dy * L * .62 - .02, top[2] + dz * L * .62], M = A.map((v, i) => v + (B[i] - v) * .55); m.rod('iron', .013, A, M, 8); m.rod('zinc', .006, M, B, 6); }
  return {cx, w, zb, zf, tip: [top[1] + dy * L, top[2] + dz * L]};
}
function bulbs(m, x0, x1, y, z, n) {
  const sag = x => .07 * (1 - (2 * (x - x0) / (x1 - x0) - 1) ** 2), pts = []; for (let i = 0; i <= 24; i++) { const x = x0 + (x1 - x0) * i / 24; pts.push(new THREE.Vector3(x, y - sag(x), z)); }
  m.add('iron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .004, 4)); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n; m.cyl('iron', .011, .011, .05, [x, y - sag(x) - .025, z], undefined, 6); m.add('glow', new THREE.SphereGeometry(.024, 10, 8), [x, y - sag(x) - .07, z]); }
}
const face = (m, key, map, w, h, pos, rot) => { if (!m.mats.has(key)) m.mat(key, {color: 0xffffff, roughness: .75, map}); m.add(key, new THREE.PlaneGeometry(w, h), pos, rot); };
function cabWheel(m, x, z, r, w) {
  const s = Math.sign(z), ro = [0, s > 0 ? 0 : 180, 0];
  m.add('tyre', lathe([[r * .6, -w * .5], [r * .92, -w * .5], [r, -w * .36], [r, w * .36], [r * .95, w * .48], [r * .8, w * .52], [r * .64, w * .46]], 36), [x, r, z], ro);
  m.add('inox', lathe([[r * .65, w * .46], [r * .61, w * .44], [r * .58, w * .26], [r * .42, w * .3], [r * .3, w * .42], [r * .16, w * .46], [0, w * .47]], 30), [x, r, z], ro);
}

export async function foodModels(real, save) {
  /* ---------- Coffee truck: small step-van, 4.9 x 2.0 x 2.6 m ---------- */
  {
    const m = real('coffee_truck'), hw = .96, fx = 1.62, rx = -1.42, wr = .335, y0 = .42; mats(m, 0xe9e2cf, 0x26483f);
    const belt = 1.02, P = rounded([[-2.4, y0, .03], ...arch(rx, wr, .43, y0), ...arch(fx, wr, .43, y0), [2.4, y0, .04], [2.43, .98, .12], [2.2, 1.17, .2], [1.86, 1.26, .06], [1.5, 2.3, .16], [1.3, 2.5, .22], [-2.3, 2.5, .2], [-2.42, 1.4, 0], [-2.42, belt, 0]].map(p => p.length < 3 ? [...p, 0] : p));
    const h = {x0: -1.9, x1: .42, y0: 1.12, y1: 2.12};
    shell(m, P, {hw, r: .09, belt, hatch: rect(h.x0, h.x1, h.y0, h.y1, .02)});
    const s = serving(m, h, {hw, floor: .72, ceil: 2.34, xa: -2.25, xb: .62, flap: .95});
    m.box('iron', [4.2, .18, 1.3], [-.1, .4, 0]); for (const x of [fx, rx]) { for (const k of [1, -1]) cabWheel(m, x, k * (hw - .13), wr, .2); m.cyl('iron', .05, .05, 1.5, [x, wr, 0], [90, 0, 0], 8); m.cyl('iron', .4, .4, 1.5, [x, wr + .04, 0], [90, 0, 0], 20); }
    // cab: windscreen, side windows, door seams, handles, mirrors, bonnet detail
    const ws = (t, z, o) => [1.86 - .36 * t + .945 * o, 1.26 + 1.04 * t + .327 * o, z], q = (a, b, z, o, mat) => m.quads(mat, [{p: [ws(a, z, o), ws(a, -z, o), ws(b, -z * .985, o), ws(b, z * .985, o)], uv: [[0, 0], [1, 0], [1, 1], [0, 1]]}]);
    q(.05, .9, .87, .004, 'iron'); q(.08, .87, .83, .008, 'pane'); for (const z of [-.35, .3]) m.rod('iron', .008, ws(.07, z, .02), ws(.4, z + .33, .02), 6);
    for (const k of [1, -1]) {
      const w = rounded([[.86, 1.38, .05], [1.66, 1.38, .05], [1.41, 2.1, .06], [.86, 2.1, .05]]); panel(m, 'iron', w.map(([x, y]) => [1.25 + (x - 1.25) * 1.05, 1.74 + (y - 1.74) * 1.06]), k * hw, .004); panel(m, 'pane', w, k * (hw + .003), .005);
      for (const x of [.76, 1.74]) m.box('iron', [.007, x > 1 ? .58 : 1.74, .004], [x, x > 1 ? 1.05 : 1.34, k * hw]); m.box('inox', [.14, .025, .03], [.9, 1.2, k * (hw + .02)]);
      m.box('iron', [.03, .03, .16], [1.72, 1.5, k * (hw + .07)]); m.box('iron', [.07, .3, .17], [1.72, 1.56, k * (hw + .2)]); m.box('pane', [.006, .26, .14], [1.682, 1.56, k * (hw + .2)]);
      m.add('inox', new THREE.TorusGeometry(.105, .016, 8, 24), [2.424, .86, k * .68], [0, 90, 0]); m.add('lensW', new THREE.SphereGeometry(.1, 18, 8, 0, 6.3, 0, 1.3), [2.375, .86, k * .68], [0, 0, -90], [1, .75, 1]);
      m.box('lensA', [.03, .06, .1], [2.425, .64, k * .72]); m.box('lensR', [.02, .22, .09], [-2.43, .92, k * .78]); m.box('lensA', [.02, .08, .09], [-2.43, 1.09, k * .78]);
      m.box('inox', [3.05 - .43 * 2 - .3, .03, .012], [.1, .5, k * (hw + .003)]); m.box('body.top', [4.1, .022, .014], [-.3, belt, k * (hw + .002)]);
    }
    for (let i = 0; i < 5; i++) m.box('inox', [.02, .018, .8 - i * .03], [2.44, .72 + i * .05, 0]); m.board('inox', [.08, .12, 1.86], [2.44, .5, 0], [0, 0, 0], {ch: .03, tint: 1}); m.board('inox', [.08, .12, 1.86], [-2.42, .5, 0], [0, 0, 0], {ch: .03, tint: 1});
    m.box('plateW', [.01, .11, .52], [2.487, .5, 0]); m.box('plate', [.01, .11, .52], [-2.467, .5, 0]); m.box('iron', [.006, 1.5, .012], [-2.424, 1.5, 0]); for (const k of [1, -1]) { m.box('inox', [.02, .22, .03], [-2.435, 1.35, k * .07]); }
    // roof vent and name board
    m.add('zinc', lathe([[.12, 0], [.12, .1], [.19, .12], [.17, .17], [0, .2]], 20), [-1.9, 2.5, -.4], [-90, 0, 0]); m.board('cream', [.7, .09, .6], [-.4, 2.55, -.1], [0, 0, 0], {ch: .03});
    face(m, 'face.name', 'tex/name_coffee.jpg', 1.68, .275, [-.03, .8, hw + .004]);
    // kitchen: espresso machine, grinders, cups, jars, cakes under glass, menu
    const cy = h.y0 - .01, mz = hw - .3; m.board('inox', [.78, .34, .4], [-1.2, cy + .27, mz], [0, 0, 0], {ch: .03, tint: 1.1}); m.board('dark', [.72, .07, .36], [-1.2, cy + .07, mz], [0, 0, 0], {ch: .01}); m.box('skin_furn', [.6, .07, .01], [-1.2, cy + .32, mz + .205]); m.box('inox', [.76, .03, .38], [-1.2, cy + .46, mz]);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 1 + i % 2; j++) pot(m, 'paper', -1.5 + i * .086, cy + .475 + j * .07, mz + .1 - (i % 3) * .08, .032, .075, 1.2);
    for (const x of [-.66, -.5]) { m.board('dark', [.13, .3, .2], [x, cy + .15, mz], [0, 0, 0], {ch: .015}); m.add('skin_paint', lathe([[.03, 0], [.08, .16], [.08, .19], [0, .2]], 16), [x, cy + .3, mz], [-90, 0, 0]); }
    m.box('skin_furn', [.5, .02, .3], [.08, cy + .02, mz + .03]); for (let i = 0; i < 3; i++) { m.cyl(['kraft', 'dark', 'paper'][i], .06, .065, .07, [-.06 + i * .15, cy + .066, mz + .05], undefined, 16); }
    for (let i = 0; i < 3; i++) { m.box('skin_furn', [2.1, .025, .2], [-.8, 1.32 + i * .28, s.zb + .11]); for (let j = 0; j < 15; j++) { const x = -1.76 + j * .137, y = 1.335 + i * .28; if ((j + i * 2) % 5 === 4) continue; (j + i) % 3 === 0 ? m.board('kraft', [.1, .18, .07], [x, y + .09, s.zb + .11], [0, 0, 0], {ch: .012}) : pot(m, ['paper', 'cream', 'inox'][(j * 3 + i) % 3], x, y, s.zb + .11, .038, .1 + .04 * (j % 2), 1.12); } }
    face(m, 'face.menu', 'tex/menu_coffee.jpg', .56, .4, [.2, 1.8, s.zb + .02]);
    // on the outside counter
    pot(m, 'cream', -.55, h.y0 + .055, hw + .15, .05, .1, 1.05); m.board('paper', [.12, .1, .12], [-1.65, h.y0 + .1, hw + .15], [0, 0, 0], {ch: .008}); for (let i = 0; i < 2; i++) { m.cyl('paper', .042, .03, .11, [.05 + i * .13, h.y0 + .108, hw + .18], undefined, 16); m.cyl('dark', .044, .044, .012, [.05 + i * .13, h.y0 + .168, hw + .18], undefined, 16); }
    bulbs(m, h.x0, h.x1, s.tip[0] - .03, s.tip[1], 9);
    await save(m, {n: 'Coffee truck', s: '4.9 × 2.0 m', spec: 'Small step-van coffee truck, 4.9 x 2.0 x 2.6 m, hatch 2.3 m wide with a counter 1.15 m high. The flap and counter reach about 1 m out on +Z; keep 2.5 m clear for the queue. The name is invented.'});
  }
  /* ---------- Taco trailer: 4.4 m over the drawbar, 2.1 m over the mudguards ---------- */
  {
    const m = real('taco_trailer'), T = {L: 3.2, W: 1.66, floor: .5, overall: 4.4, wheel: .29}, hw = T.W / 2, xr = -2.2, xf = 1; mats(m, 0xe8c46a, 0xba4e2e);
    m.mat('teal', {color: 0x2f7f7a, roughness: .5}); m.mat('pink', {color: 0xc2447a, roughness: .7, metalness: .3, doubleSide: true}); m.mat('lime', {color: 0x7ea23c, roughness: .7, doubleSide: true}); m.mat('sun', {color: 0xe9a72c, roughness: .7, metalness: .3, doubleSide: true}); m.mat('aqua', {color: 0x3aa0a8, roughness: .7, doubleSide: true}); m.mat('red', {color: 0xb52a20, roughness: .45, metalness: .3}); m.mat('green', {color: 0x4f7a33, roughness: .6});
    const belt = 1.08, P = rounded([[xr, .5, .04], [xf, .5, .04], [xf, belt, 0], [xf, 2.42, .34], [xr, 2.42, .34], [xr, belt, 0]]), h = {x0: -1.85, x1: .55, y0: 1.16, y1: 2.08};
    shell(m, P, {hw, r: .07, belt, hatch: rect(h.x0, h.x1, h.y0, h.y1, .02)}); runningGear(m, T); drawbar(m, T);
    const s = serving(m, h, {hw, floor: .6, ceil: 2.28, xa: -2.06, xb: .86, flap: .9});
    for (const k of [1, -1]) { m.box('body.top', [3.0, .022, .014], [-.6, belt, k * (hw + .002)]); m.box('lensR', [.02, .1, .2], [xr - .008, .66, k * .66]); m.box('lensA', [.02, .1, .07], [xr - .008, .66, k * .5]); }
    // rear door, step, plate, gas bottles on the drawbar, roof vent
    m.box('iron', [.006, 1.62, .78], [xr - .002, 1.38, 0]); m.board('body.top', [.02, 1.58, .74], [xr - .008, 1.38, 0], [0, 0, 0], {ch: .005, tint: 1}); m.box('pane', [.008, .42, .42], [xr - .02, 1.82, 0]); m.box('zinc', [.04, .14, .03], [xr - .03, 1.3, .3]); m.box('plate', [.01, .11, .5], [xr - .02, .74, 0]);
    m.box('zinc', [.3, .03, .6], [xr - .16, .27, 0]); for (const k of [1, -1]) m.box('zinc', [.28, .24, .03], [xr - .16, .13, k * .28]);
    for (const k of [1, -1]) { m.add('red', lathe([[.13, 0], [.15, .03], [.15, .42], [.12, .5], [.04, .54], [.04, .6], [0, .6]], 20), [xf + .2, .5, k * .17], [-90, 0, 0]); } m.box('zinc', [.36, .02, .72], [xf + .2, .49, 0]);
    m.add('zinc', lathe([[.1, 0], [.1, .16], [.17, .18], [.15, .24], [0, .27]], 20), [-1.5, 2.42, -.3], [-90, 0, 0]);
    face(m, 'face.name', 'tex/name_taco.jpg', 1.9, .342, [-.65, .84, hw + .004].map((v, i) => i === 1 ? .895 : v));
    // paper flags along the flap
    const fl = ['pink', 'lime', 'sun', 'aqua']; for (let i = 0; i < 13; i++) { const x = h.x0 + .09 + i * .185, sh = new THREE.Shape(); sh.moveTo(-.08, 0); sh.lineTo(.08, 0); sh.lineTo(.08, -.13); for (let k = 0; k < 4; k++) { sh.lineTo(.08 - .04 * k - .02, -.165); sh.lineTo(.08 - .04 * (k + 1), -.13); } sh.lineTo(-.08, 0); const o = [[-.035, -.05], [.035, -.05], [0, -.095]].map(([a, b]) => { const c = new THREE.Path(); c.absarc(a, b, .017, 0, 6.283); return c; }); sh.holes = o; m.add(fl[i % 4], new THREE.ShapeGeometry(sh, 4), [x, s.tip[0] - .03, s.tip[1] - .015], [6 * Math.sin(i * 2.1), 0, 0]); }
    bulbs(m, h.x0, h.x1, s.tip[0] - .02, s.tip[1] - .3, 8);
    // kitchen: griddle with tortillas, tubs of fillings, bottles, shelves, menu
    const cy = h.y0 - .01, mz = hw - .29; m.board('iron', [.7, .12, .42], [-1.4, cy + .06, mz], [0, 0, 0], {ch: .01}); m.box('dark', [.66, .012, .36], [-1.4, cy + .126, mz]);
    for (let i = 0; i < 6; i++) m.cyl('sun', .068, .068, .008, [-1.62 + (i % 3) * .21, cy + .137, mz - .08 + (i > 2) * .17], undefined, 18);
    for (let i = 0; i < 6; i++) { const x = -.86 + i * .17; m.board('inox', [.15, .09, .3], [x, cy + .05, mz], [0, 0, 0], {ch: .008}); for (let k = 0; k < 14; k++) m.add(['green', 'red', 'kraft', 'paper', 'lime', 'dark'][i], new THREE.IcosahedronGeometry(.022, 0), [x + (m.rand() - .5) * .1, cy + .1, mz + (m.rand() - .5) * .23], [m.rand() * 90, m.rand() * 90, 0]); }
    for (let i = 0; i < 3; i++) { m.box('skin_furn', [2.2, .025, .18], [-.75, 1.38 + i * .27, s.zb + .1]); for (let j = 0; j < 14; j++) { const x = -1.76 + j * .15; if ((j * 2 + i) % 7 === 0 || (i === 2 && x > -.1)) continue; pot(m, ['red', 'green', 'paper', 'teal', 'sun', 'inox'][(j * 5 + i) % 6], x, 1.394 + i * .27, s.zb + .1, .04, .1 + .035 * (j % 3), j % 2 ? .7 : 1.05); } }
    face(m, 'face.menu', 'tex/menu_taco.jpg', .5, .36, [.42, 1.84, s.zb + .02]);
    // counter: salsa bottles, napkins, a tray of tacos
    ['red', 'green', 'sun'].forEach((c, i) => { m.cyl(c, .028, .03, .15, [-1.6 + i * .08, h.y0 + .13, hw + .14], undefined, 12); m.cyl('paper', .004, .02, .05, [-1.6 + i * .08, h.y0 + .23, hw + .14], undefined, 8); });
    m.box('kraft', [.36, .012, .2], [-.15, h.y0 + .06, hw + .19]); for (let i = 0; i < 3; i++) { m.add('sun', new THREE.CylinderGeometry(.065, .065, .045, 18, 1, true, 0, Math.PI), [-.25 + i * .1, h.y0 + .13, hw + .19], [90, 0, 90]); for (let k = 0; k < 8; k++) m.add(['green', 'red', 'paper'][k % 3], new THREE.IcosahedronGeometry(.014, 0), [-.25 + i * .1 + (m.rand() - .5) * .03, h.y0 + .132, hw + .13 + k * .017]); }
    await save(m, {n: 'Taco trailer', s: '4.4 × 2.1 m', spec: 'Street-food trailer, body 3.2 x 1.7 m, 4.4 m with the drawbar, 2.1 m over the mudguards, 2.5 m high, hatch 2.4 m wide. The flap and counter reach about 1 m out on +Z; keep 2.5 m clear for the queue. The name is invented.'});
  }
  /* ---------- Parasol: 3 m octagon on a centre pole ---------- */
  {
    const m = real('parasol'), R = 1.5, yt = 2.6, ye = 2.12, n = 8, q = [], v = [], P = (i, t, d = 0) => { const a = (i + .5) * Math.PI / 4; const y = yt - (yt - ye) * t - .05 * Math.sin(Math.PI * t) - d; return [R * t * Math.cos(a), y, R * t * Math.sin(a)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 4; k++) { // cloth dips a little between the ribs
      const g = (t, u) => { const a = P(i, t), b = P(i + 1, t); return a.map((x, c) => x + (b[c] - x) * u - (c === 1 ? .045 * t * Math.sin(Math.PI * u) : 0)); }, [a, b, c, d] = [g(j / 6, k / 4), g((j + 1) / 6, k / 4), g((j + 1) / 6, (k + 1) / 4), g(j / 6, (k + 1) / 4)];
      if (j) q.push({p: [a, d, c, b], uv: [[j, k], [j, k + 1], [j + 1, k + 1], [j + 1, k]].map(w => w.map(x => x * .28))}); else q.push({p: [a, c, b, b], uv: [[0, 0], [.28, .28], [.28, 0], [.28, 0]]});
      if (j === 5) { const dn = (w, u) => [w[0], w[1] - .13 - .025 * Math.sin(Math.PI * u * 2) ** 2, w[2]]; v.push({p: [b, c, dn(c, (k + 1) / 4), dn(b, k / 4)], uv: [[0, 0], [.28, 0], [.28, .14], [0, .14]]}); } }
    m.quads('linen', q); m.quads('linen', v, {});
    m.cyl('oak', .024, .024, 2.62, [0, 1.33, 0], undefined, 16); m.add('oak2', new THREE.SphereGeometry(.035, 12, 8), [0, 2.67, 0]); m.cyl('galv', .045, .045, .07, [0, 1.75, 0], undefined, 14); m.cyl('galv', .045, .045, .08, [0, 2.5, 0], undefined, 14);
    for (let i = 0; i < n; i++) { const A = P(i, .04, .03), B = P(i, .98, .025), M = P(i, .5, .035); m.beam('oak2', .018, .022, A, M); m.beam('oak2', .018, .022, M, B); m.beam('oak2', .014, .018, [.04 * M[0] / R, 1.76, .04 * M[2] / R], M); }
    m.mat('stone', {color: 0x77777a, roughness: .95}); m.board('stone', [.62, .07, .62], [0, .035, 0], [0, 0, 0], {ch: .015}); m.cyl('galv', .036, .036, .32, [0, .2, 0], undefined, 14);
    await save(m, {n: 'Parasol, 3 m', s: '3 m across', spec: 'Octagonal market parasol, 3 m across and 2.6 m high, about 2 m clear under the edge, on a 0.6 m slab base'});
  }
  /* ---------- Menu board, bin, café set ---------- */
  {
    const m = real('menu_board'), a = 12 * Math.PI / 180;
    for (const k of [1, -1]) { const at = (x, u, o = 0) => [x, .03 + u * Math.cos(a) + o * Math.sin(a), k * (.24 - u * Math.sin(a) + o * Math.cos(a))], ro = [-k * 12, 0, 0]; for (const x of [-.27, .27]) m.box('oak2', [.045, 1.05, .025], at(x, .5), ro); for (const u of [.13, .99]) m.box('oak2', [.5, .05, .025], at(0, u), ro); m.box('black', [.5, .84, .012], at(0, .56), ro); face(m, 'face.menu', 'tex/menu_board.jpg', .5, .81, at(0, .56, .0075), k > 0 ? [-12, 0, 0] : [12, 180, 0]); }
    for (const x of [-.27, .27]) m.rod('galv', .006, [x, .4, .155], [x, .4, -.155], 6);
    await save(m, {n: 'Menu board', s: '0.6 × 0.6 m', spec: 'A-frame chalk board, 0.6 x 0.6 m on the ground, 1.06 m high. Wording is a placeholder.'});
  }
  {
    const m = real('bin'), w = .56, h = 1.0;
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { m.box('timber', [.1, h - .12, .022], [-.224 + i * .112, .06 + (h - .12) / 2, s * w / 2]); m.box('timber', [.022, h - .12, .1], [s * w / 2, .06 + (h - .12) / 2, -.224 + i * .112]); }
    m.box('black', [w - .03, h - .1, w - .03], [0, .06 + (h - .1) / 2, 0]); for (const y of [.12, .9]) for (const s of [1, -1]) { m.box('galv', [w + .035, .03, .006], [0, y, s * (w / 2 + .014)]); m.box('galv', [.006, .03, w + .035], [s * (w / 2 + .014), y, 0]); }
    m.board('galv', [w + .06, .03, w + .06], [0, h, 0], [0, 0, 0], {ch: .01, tint: .9}); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box('galv', [.03, .16, .03], [x * .25, h + .09, z * .25]); m.board('galv', [w + .06, .03, w + .06], [0, h + .18, 0], [0, 0, 0], {ch: .01, tint: .9}); m.box('black', [w - .1, .005, w - .1], [0, h + .017, 0]);
    face(m, 'face.bin', 'tex/bin.jpg', .3, .15, [0, .68, w / 2 + .0135]);
    await save(m, {n: 'Litter bin', s: '0.6 × 0.6 m', spec: 'Timber-slatted litter and recycling bin, 0.6 x 0.6 x 1.2 m'});
  }
  {
    const m = real('cafe_set'); m.mat('frame', {color: 0x2c4a44, roughness: .5, metalness: .3}); m.alias.frame2 = ['frame', 1];
    m.add('skin_furn', lathe([[0, 0], [.34, 0], [.35, .008], [.35, .026], [.34, .032], [0, .032]], 40), [0, .705, 0], [-90, 0, 0]); m.cyl('frame', .022, .022, .68, [0, .37, 0], undefined, 12); m.cyl('frame', .2, .21, .015, [0, .0225, 0], undefined, 30); m.cyl('frame', .12, .12, .01, [0, .7, 0], undefined, 16);
    m.mat('paper', {color: 0xf4efe4, roughness: .8}); m.mat('dark', {color: 0x3b2417, roughness: .4, metalness: .3}); for (const [x, z] of [[.16, .08], [-.12, -.14]]) { pot(m, 'paper', x, .738, z, .034, .085, 1.15); m.cyl('dark', .035, .035, .004, [x, .815, z], undefined, 14); }
    for (const [i, a0] of [18, 138, 258].entries()) { // folding slatted chairs
      const a = a0 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), d = .68 + .05 * i, W = (x, y, z) => [x * c + (z + d) * s, y, -x * s + (z + d) * c];
      for (const x of [-.2, .2]) { m.rod('frame', .011, W(x, .01, -.2), W(x, .45, .17), 8); m.rod('frame', .011, W(x, .45, .17), W(x, .85, .24), 8); m.rod('frame', .011, W(x * .9, .01, .24), W(x * .9, .45, -.19), 8); }
      for (const [y, z] of [[.1, -.125], [.1, .155]]) m.rod('frame', .008, W(-.19, y, z), W(.19, y, z), 6);
      for (let k = 0; k < 6; k++) m.board('oak', [.42, .016, .056], W(0, .458, -.17 + k * .066), [0, a0, 0]); for (let k = 0; k < 3; k++) m.board('oak', [.42, .06, .014], W(0, .62 + k * .085, .192 + k * .015), [10, a0, 0].map((v, j) => j === 0 ? 0 : v)); }
    await save(m, {n: 'Café table and 3 chairs', s: '2.0 m across', spec: 'Round 0.7 m table with three folding slatted chairs; allow 2 m across'});
  }
  /* ---------- Check-in desk: 1.6 x 0.7 m, counter 1.05 m high ---------- */
  {
    const m = real('checkin_desk'), L = 1.6, D = .7, H = 1.02; mats(m, 0xffffff, 0xffffff);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.box('timber2', [.06, H - .04, .06], [x * (L / 2 - .07), (H - .04) / 2, z * (D / 2 - .1)]);
    const nb = 15, bw = (L - .06) / nb; for (let i = 0; i < nb; i++) m.box(['timber', 'timber2', 'timber3'][i * 7 % 3], [bw - .006, H - .07, .022], [-L / 2 + .03 + bw * (i + .5), .05 + (H - .07) / 2, D / 2 - .058]);
    m.box('stain', [L - .12, H - .1, .008], [0, .5, D / 2 - .074]);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) m.box(['timber', 'timber3', 'timber2'][(i + (s > 0)) % 3], [.022, H - .07, .108], [s * (L / 2 - .04), .05 + (H - .07) / 2, -.235 + i * .114]);
    for (let i = 0; i < 5; i++) m.board('oak', [L, .04, D / 5 - .003], [0, H, -D / 2 + D / 5 * (i + .5)], [0, 0, 0], {ch: .005}); m.box('oak2', [L - .16, .025, D - .24], [0, .5, -.05]); m.box('oak2', [L - .16, .025, D - .24], [0, .12, -.05]);
    m.board('oak2', [.96, .28, .02], [0, .62, D / 2 - .036], [0, 0, 0], {ch: .004}); face(m, 'face.sign', 'tex/checkin.jpg', .9, .24, [0, .62, D / 2 - .0245]);
    // on the counter: tablet, bell, card reader, small plant, towels; more towels and boxes on the shelves behind
    const y = H + .021; m.board('dark', [.25, .012, .18], [-.35, y + .1, -.1], [48, 180, 0], {ch: .004}); m.box('pane', [.23, .003, .16], [-.35, y + .1055, -.106], [48, 180, 0]); m.beam('zinc', .06, .012, [-.35, y + .006, -.02], [-.35, y + .1, -.085]); m.box('zinc', [.14, .008, .12], [-.35, y + .004, -.06]);
    m.add('brass', new THREE.SphereGeometry(.04, 18, 8, 0, 6.3, 0, 1.5), [.02, y + .012, .16]); m.mat('brass', {color: 0xc9a050, roughness: .25, metalness: .8}); m.cyl('dark', .044, .046, .012, [.02, y + .006, .16], undefined, 18); m.cyl('brass', .006, .006, .02, [.02, y + .058, .16], undefined, 8);
    m.board('dark', [.075, .02, .13], [-.1, y + .012, .14], [6, 0, 0], {ch: .006}); m.box('paper', [.055, .002, .05], [-.1, y + .0245, .115], [6, 0, 0]);
    const towel = (x, y, z, w, d, c) => { m.board(c, [w, .036, d], [x, y + .018, z], [0, (m.rand() - .5) * 5, 0], {ch: .014, tint: .92 + m.rand() * .14}); }; m.mat('skin_canvas.sage', {color: 0x8d9a80, roughness: 1});
    for (let i = 0; i < 4; i++) towel(.56, y + i * .037, .02, .32, .24, i % 2 ? 'linen' : 'skin_canvas.sage'); for (const x of [-.52, -.16, .2, .55]) for (let i = 0; i < 6; i++) towel(x, .513 + i * .037, -.06, .3, .34, (i + Math.round(x * 5)) % 3 ? 'linen' : 'skin_canvas.sage');
    for (const x of [-.45, .1]) { m.board('jute', [.42, .24, .34], [x, .255, -.06], [0, 0, 0], {ch: .008}); }
    m.mat('clay', {color: 0xa7694b, roughness: .9, metalness: .3}); m.mat('leaf', {color: 0x4d6b3c, roughness: .8, doubleSide: true}); pot(m, 'clay', .28, y, .14, .04, .08, 1.3); for (let i = 0; i < 22; i++) { const a = i * 2.4, l = .09 + .05 * m.rand(), t = .5 + .9 * m.rand(), g = new THREE.SphereGeometry(.5, 6, 4); m.add('leaf', g, [.28 + Math.cos(a) * l * .5 * Math.sin(t), y + .08 + l * .55 * Math.cos(t) + .02, .14 + Math.sin(a) * l * .5 * Math.sin(t)], [0, -a * 57.3, 90 - t * 57.3], [l, .006, .03]); }
    await save(m, {n: 'Check-in desk', s: '1.6 × 0.7 m', spec: 'Timber check-in desk, 1.6 x 0.7 m, counter 1.04 m high, with room for a host behind it at -Z (allow 0.9 m)'});
  }
  /* ---------- The Pop-up's desk: four legs and a plank top from scrap timber, nothing on it (Harry, 22 Dec 2026: "very much just a basic desk") ---------- */
  {
    const m = real('basic_desk'), L = 1.5, D = .66, H = .78, T = .032, lx = L / 2 - .09, lz = D / 2 - .07, wood = ['timber', 'timber3', 'timber2', 'timber']; mats(m, 0xffffff, 0xffffff);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.box('timber2', [.063, H - T, .063], [x * lx, (H - T) / 2, z * lz]);
    for (const z of [-1, 1]) m.board('timber', [L - .1, .095, .022], [0, H - T - .05, z * (lz + .043)], [0, 0, 0], {ch: .003});
    for (const x of [-1, 1]) for (const y of [H - T - .05, .2]) m.board('timber3', [.022, .095, D - .1], [x * (lx + .043), y, 0], [0, 0, 0], {ch: .003});
    m.board('timber2', [L - .12, .07, .022], [0, .2, 0], [0, 0, 0], {ch: .003});
    // the planks are odd lengths, as found
    for (let i = 0; i < 4; i++) m.board(wood[i], [L - [0, .018, .006, .024][i], T, D / 4 - .005], [[0, .005, -.002, -.006][i], H - T / 2, -D / 2 + D / 4 * (i + .5)], [0, 0, 0], {ch: .004});
    await save(m, {n: 'Basic desk', s: '1.5 × 0.7 m', spec: 'Plain desk from scrap timber, 1.5 x 0.66 m, 0.78 m high, with room for a host behind it at -Z (allow 0.9 m)'});
  }
}
