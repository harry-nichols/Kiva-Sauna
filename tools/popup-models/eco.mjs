// Eco Vision kit: barrel sauna for 10, wood-fired hot tub for 5, a reclaimed-timber coffee and taco stand with a green roof,
// the Snug (a small warm cabin) and a twin composting toilet. Generic designs at typical sizes; no product is chosen yet.
// Names and signs are invented.
import {THREE} from './kit.mjs';

const face = (m, key, map, w, h, pos, rot) => { if (!m.mats.has(key)) m.mat(key, {color: 0xffffff, roughness: .75, map}); m.add(key, new THREE.PlaneGeometry(w, h), pos, rot); };
// turn the finished model half a turn, so its door end can follow the hired saunas (-X)
const turn = m => { for (const l of m.parts.values()) for (const g of l) g.rotateY(Math.PI); };

function mats(m) {
  m.mat('pane', {color: 0x141a1c, roughness: .05, metalness: .3, opacity: .82});
  m.mat('sedum', {color: 0x6f8a45, roughness: 1}); m.mat('sedum.flat', {color: 0x7c9148, roughness: 1, doubleSide: true}); m.mat('straw.flat', {color: 0xb9a468, roughness: 1, doubleSide: true}); m.mat('sedum3.flat', {color: 0x5d7a3e, roughness: 1, doubleSide: true}); m.mat('sedum2', {color: 0x8d7f4a, roughness: 1}); m.mat('sedum3', {color: 0x56733d, roughness: 1});
  m.mat('straw', {color: 0xd9b45c, roughness: .9}); m.mat('soil', {color: 0x3b3027, roughness: 1}); m.mat('zinc', {color: 0x8e9498, roughness: .5, metalness: .45});
  m.mat('iron', {color: 0x26272a, roughness: .6, metalness: .4}); m.mat('pv', {color: 0x10182c, roughness: .15, metalness: .5});
  m.mat('butt', {color: 0x2f4a3a, roughness: .6, metalness: .3}); m.mat('cream', {color: 0xe6dfcc, roughness: .8, metalness: .3});
  return m;
}
const BOARDS = ['timber', 'timber2', 'timber3', 'timber', 'oak2', 'timber3', 'timber2', 'stain2'];

// A mono-pitch green roof: deck, timber upstand, soil and a carpet of sedum in patches. Falls toward -Z.
function greenRoof(m, {w, d, yf, yb, z0 = 0}) {
  const a = Math.atan2(yf - yb, d), len = Math.hypot(d, yf - yb), ym = (yf + yb) / 2, rx = [-a * 57.2958, 0, 0];
  const at = (x, u, o) => [x, ym + u * Math.sin(a) + o * Math.cos(a), z0 + u * Math.cos(a) - o * Math.sin(a)];   // u along the slope (+ toward the front), o off the deck
  m.box('timber2', [w, .05, len], at(0, 0, .025), rx);
  for (const s of [1, -1]) { pole(m, at(s * (w / 2 - .02), -len / 2 - .12, .1), at(s * (w / 2 - .02), len / 2 + .12, .1), .08); pole(m, at(-w / 2 - .12, s * (len / 2), .1), at(w / 2 + .12, s * (len / 2), .1), .08); }
  m.add('soil', new THREE.BoxGeometry(w - .1, .08, len - .1), at(0, 0, .09), rx);
  // one unbroken sward first, so no soil shows between the cushions from above
  m.add('sedum', new THREE.BoxGeometry(w - .12, .07, len - .12), at(0, 0, .145), rx, undefined, {tint: .68});
  // sedum: low cushions of mixed green and russet
  const nx = Math.round(w / .42), nz = Math.round(len / .42);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const r = m.rand(), sx = (w - .14) / nx, sz = (len - .14) / nz, h = .05 + m.rand() * .06;
    const kx = sx * (1.3 + m.rand() * .5), kz = sz * (1.3 + m.rand() * .5), cl = (v, lim) => Math.max(-lim, Math.min(lim, v));
    m.add(r < .6 ? 'sedum' : r < .85 ? 'sedum3' : 'sedum2', new THREE.SphereGeometry(.5, 10, 4, 0, 6.3, 0, 1.5708), at(cl(-w / 2 + sx * (i + .5) + (m.rand() - .5) * .3, w / 2 - .1 - kx / 2), cl(-len / 2 + sz * (j + .5) + (m.rand() - .5) * .3, len / 2 - .1 - kz / 2), .16), rx, [kx, h * .9, kz], {tint: .62 + m.rand() * .2});
  }
  // long grass and seed heads growing out of the turf, thickest at the edges
  const blades = [], N = Math.round(w * len * 30);
  for (let i = 0; i < N; i++) {
    const e = m.rand() < .45, x = (m.rand() - .5) * (w - .1), u = e ? (m.rand() < .5 ? -1 : 1) * (len / 2 - .05 - m.rand() * .25) : (m.rand() - .5) * (len - .1), h = .12 + m.rand() * .3, lx = (m.rand() - .5) * .16, lz = (m.rand() - .5) * .16, t = .012 + m.rand() * .012, b = at(x, u, .16), tp = at(x + lx, u + lz, .16 + h);
    blades.push({p: [[b[0] - t, b[1], b[2]], [b[0] + t, b[1], b[2]], tp, tp], uv: [[0, 0], [.02, 0], [.01, h], [.01, h]], t: .7 + m.rand() * .6});
  }
  for (let k = 0; k < 3; k++) m.quads(['sedum', 'straw', 'sedum3'][k] + '.flat', blades.filter((_, i) => i % 3 === k));
  for (let x = -w / 2 + .3; x < w / 2; x += .6) m.beam('timber2', .045, .12, at(x, -len / 2 + .02, -.06), at(x, len / 2 - .02, -.06));
  return at;
}
// Four walls of upright reclaimed boards with openings cut out. openings: {side:'f'|'b'|'l'|'r', a, b, y0, y1} (a..b along the wall)
function walls(m, {w, d, yf, yb, base = .2, openings = [], lining = true}) {
  const top = z => yb + (yf - yb) * (z + d / 2) / d, bw = .145;
  // Reclaimed, waney-edged boards: every width, length and lean a little different, nothing ruled
  const run = (side, len, place, hAt) => {
    let u = -len / 2;
    while (u < len / 2 - .02) {
      const s = Math.min(len / 2 - u, .09 + m.rand() * .13), c = u + s / 2, h1 = hAt(c) - .02 - m.rand() * .03, mat = BOARDS[Math.floor(m.rand() * BOARDS.length)], drop = m.rand() * .07;
      let spans = [[base - drop, h1]];
      for (const o of openings) if (o.side === side && c + s / 2 > o.a && c - s / 2 < o.b) spans = spans.flatMap(([p, q]) => [[p, Math.min(q, o.y0 + (m.rand() - .5) * .03)], [Math.max(p, o.y1), q]]).filter(([p, q]) => q - p > .03);
      for (const [p, q] of spans) place(mat, c, s - .004 - m.rand() * .006, p, q, (m.rand() - .5) * 1.4, .02 + m.rand() * .012);
      u += s;
    }
  };
  run('f', w, (mat, u, s, p, q, lean, t) => m.box(mat, [s, q - p, t], [u, (p + q) / 2, d / 2], [0, 0, lean]), () => yf);
  run('b', w, (mat, u, s, p, q, lean, t) => m.box(mat, [s, q - p, t], [u, (p + q) / 2, -d / 2], [0, 0, lean]), () => yb);
  run('l', d, (mat, u, s, p, q, lean, t) => m.box(mat, [t, q - p, s], [-w / 2, (p + q) / 2, u], [lean, 0, 0]), top);
  run('r', d, (mat, u, s, p, q, lean, t) => m.box(mat, [t, q - p, s], [w / 2, (p + q) / 2, u], [lean, 0, 0]), top);
  // dark lining behind the boards, corner posts, and the base on ground screws: no concrete
  if (lining) m.add('black', new THREE.BoxGeometry(w - .06, yb - base - .05, d - .06), [0, (yb + base) / 2, 0], undefined, undefined, {noAO: true});
  for (const x of [-1, 1]) for (const z of [-1, 1]) pole(m, [x * (w / 2 + .02), .02, z * (d / 2 + .02)], [x * (w / 2 + .02), (z > 0 ? yf : yb), z * (d / 2 + .02)], .065);
  m.box('stain', [w + .06, .09, d + .06], [0, base - .045, 0]);
  for (let x = -w / 2 + .25; x <= w / 2 - .2; x += (w - .5) / Math.max(1, Math.round(w / 1.6))) for (const z of [-d / 2 + .2, d / 2 - .2]) m.cyl('zinc', .045, .045, base - .08, [x, (base - .08) / 2, z], undefined, 8);
}
// round timber between two points, bark on
function pole(m, a, b, r) { m.rod('bark', r, a, b, 9); }
function waterButt(m, x, z, yTop) {
  m.add('oak2', new THREE.LatheGeometry([[.26, 0], [.31, .25], [.33, .48], [.31, .72], [.26, .95]].map(([r, y]) => new THREE.Vector2(r, y)), 18), [x, .14, z]); m.cyl('oak', .26, .26, .02, [x, 1.09, z], undefined, 18); for (const y of [.3, .92]) m.add('steel', new THREE.CylinderGeometry(.305, .305, .04, 20, 1, true), [x, y, z]); m.boxB('stain', [.5, .14, .5], [x, 0, z]);
  m.cyl('zinc', .035, .035, yTop - 1.1, [x, (yTop + 1.1) / 2, z], undefined, 8); m.cyl('zinc', .012, .012, .08, [x, .3, z + .3], [90, 0, 0], 6);
}
function flue(m, x, z, y0, y1) { m.cyl('zinc', .065, .065, y1 - y0, [x, (y0 + y1) / 2, z], undefined, 14); m.cyl('iron', .1, .1, .03, [x, y1 + .06, z], undefined, 14); m.cyl('iron', .02, .02, .06, [x, y1 + .02, z], undefined, 6); }
function window_(m, side, a, b, y0, y1, {w, d, glow = true, bars = 1, pane = 'pane'}) {
  const c = (a + b) / 2, L = b - a, f = .05;
  const put = (mat, [u, y, o], [su, sy, so]) => side === 'f' ? m.box(mat, [su, sy, so], [u, y, d / 2 + o]) : side === 'l' ? m.box(mat, [so, sy, su], [-w / 2 - o, y, u]) : m.box(mat, [so, sy, su], [w / 2 + o, y, u]);
  for (const y of [y0, y1]) put('oak', [c, y, .01], [L + f, f, .05]); for (const u of [a, b]) put('oak', [u, (y0 + y1) / 2, .01], [f, y1 - y0, .05]);
  for (let i = 1; i <= bars; i++) put('oak', [a + L * i / (bars + 1), (y0 + y1) / 2, .01], [.03, y1 - y0, .04]);
  const g = side === 'f' ? new THREE.BoxGeometry(L, y1 - y0, .008) : new THREE.BoxGeometry(.008, y1 - y0, L), P = (o) => side === 'f' ? [c, (y0 + y1) / 2, d / 2 + o] : side === 'l' ? [-w / 2 - o, (y0 + y1) / 2, c] : [w / 2 + o, (y0 + y1) / 2, c];
  m.add(pane, g, P(0)); if (glow) m.add('glow', g.clone().scale(.96, .5, .96), P(-.12));
}

// Copy an unbaked model's parts into another, moved and turned (degrees about Y)
function stamp(m, sub, [x, y, z], ry = 0) {
  const M = new THREE.Matrix4().makeRotationY(ry * Math.PI / 180).setPosition(x, y, z);
  for (const [k, list] of sub.parts) { if (!m.mats.has(k)) m.mats.set(k, sub.mats.get(k)); if (!m.parts.has(k)) m.parts.set(k, []); for (const g of list) m.parts.get(k).push(g.clone().applyMatrix4(M)); }
}
// While fn runs, everything added goes into materials named *.roof, so the site's Inside button can lift it off
function asRoof(m, fn) {
  const add = m.add.bind(m);
  m.add = (mat, geo, pos, rot, scl, opts = {}) => {
    if (m.alias?.[mat]) { const [k, t] = m.alias[mat]; mat = k; opts = {...opts, tint: (opts.tint ?? 1) * t}; }
    const nm = mat.endsWith('.flat') ? mat.slice(0, -5) + '.roof.flat' : mat + '.roof'; if (!m.mats.has(nm)) { const o = m.mats.get(mat); m.mats.set(nm, {...o, roughness: (o.roughness ?? .85) - .004}); }   // a hair different, or the writer merges it back into its twin
    return add(nm, geo, pos, rot, scl, opts);
  };
  try { return fn(); } finally { delete m.add; }
}

export async function ecoModels(real, save, stepBox, kit = {}) {
  /* ---------- Barrel sauna for 10: 5.0 m long, 2.4 m across, door and porch at -X ---------- */
  {
    const m = mats(real('barrel_sauna')), L = 5.0, r = 1.2, cy = r + .2, xf = L / 2, porch = .75;
    const n = 48; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; m.board('oak', [L, .04, 2 * Math.PI * r / n + .002], [0, cy + r * Math.sin(a), r * Math.cos(a)], [90 - a * 57.2958, 0, 0], {ch: .004, seg: 1}); }
    for (const x of [-2.15, -.7, .75, 2.2]) { m.add('steel', new THREE.CylinderGeometry(r + .026, r + .026, .035, 56, 1, true), [x, cy, 0], [0, 0, 90]); m.box('steel', [.05, .05, .09], [x, cy + r + .03, 0]); }
    const end = (x, hole) => { const w = .1; for (let z = -r + w / 2; z < r; z += w) { const h = Math.sqrt(Math.max(0, (r - .02) ** 2 - Math.max(Math.abs(z - w / 2), Math.abs(z + w / 2)) ** 2)); if (h < .05) continue; const lo = cy - h, hi = cy + h;
      if (hole === 'door' && Math.abs(z) < .34) { m.box('oak2', [.036, hi - cy - .74, w - .003], [x, (hi + cy + .74) / 2, z]); continue; }
      if (hole === 'moon' && Math.abs(z) < .78) { const t = cy + .05 + Math.sqrt(.8 ** 2 - z * z) * .9; m.box('oak2', [.036, Math.max(.02, hi - t), w - .003], [x, (hi + t) / 2, z]); m.box('oak2', [.036, cy + .05 - lo, w - .003], [x, (cy + .05 + lo) / 2, z]); continue; }
      m.box('oak2', [.036, hi - lo, w - .003], [x, cy, z]); } };
    // back wall with a half-moon window looking out to the trees, front wall set back behind the porch
    end(-xf + .1, 'moon'); { const s = new THREE.Shape(); s.absarc(0, 0, .8, 0, Math.PI); s.closePath(); m.add('pane', new THREE.ExtrudeGeometry(s, {depth: .01, bevelEnabled: false, curveSegments: 16}), [-xf + .1, cy + .05, 0], [0, 90, 0], [1, .9, 1]); m.add('glow', new THREE.BoxGeometry(.01, .3, 1), [-xf + .3, cy + .25, 0]); }
    const xd = xf - porch; end(xd, 'door');
    [-1, 1].forEach(s => m.box('stain', [.06, 1.56, .05], [xd + .01, cy - .04, s * .34])); m.box('stain', [.06, .05, .73], [xd + .01, cy + .74, 0]); m.box('stain', [.06, .05, .73], [xd + .01, cy - .82, 0]);
    m.add('pane', new THREE.BoxGeometry(.01, 1.5, .64), [xd + .01, cy - .04, 0]); m.add('glow', new THREE.BoxGeometry(.01, .5, .5), [xd - .25, cy + .2, 0]); m.box('oak', [.04, .32, .035], [xd + .05, cy, .26]);
    // porch floor and two seats, benches seen through the door are left out
    m.box('oak', [porch - .06, .035, 1.6], [xf - porch / 2, cy - .68, 0]); [-1, 1].forEach(s => m.box('oak', [porch - .1, .035, .34], [xf - porch / 2, cy - .25, s * .8]));
    // timber cradles on ground screws, so it can stand level on a slope with no concrete
    for (const x of [-1.9, 0, 1.9]) { const s = new THREE.Shape(); s.moveTo(-.95, 0); s.lineTo(.95, 0); s.lineTo(.95, .5); for (let i = 0; i <= 10; i++) { const z = .95 - 1.9 * i / 10; s.lineTo(z, cy - Math.sqrt((r + .02) ** 2 - z * z)); } s.closePath(); m.extrude('stain', s, .09, [x, 0, 0], [0, 90, 0]); for (const z of [-.8, .8]) m.cyl('zinc', .05, .05, .1, [x, .03, z], undefined, 8); }
    flue(m, -1.7, .42, cy + r - .05, cy + r + .95); m.cyl('black', .11, .14, .06, [-1.7, cy + r - .01, .42], undefined, 14);
    // no steps here: models/popup/supports.js adds posts and steps to suit the ground, from the porch floor and these cradles
    turn(m);
    await save(m, {n: 'Barrel sauna (10)', s: '5.0 × 2.4 m', spec: 'Typical 5 m barrel sauna in untreated larch or thermowood, 2.4 m across, 2.6 m to the top: a 4.2 m hot room with two benches for 10, a wood stove, a half-moon window and a small porch. Stands level on timber cradles, with posts and steps down to the ground where it slopes, no concrete.'});
  }
  /* ---------- Wood-fired hot tub for 5: 1.9 m round tub with an outside stove ---------- */
  {
    const m = mats(real('hottub_wood')), R = .95, H = 1.0, tx = -.2, n = 40;
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; m.board(i % 3 ? 'oak' : 'oak2', [2 * Math.PI * R / n + .002, H, .04], [tx + R * Math.sin(a), H / 2 + .08, R * Math.cos(a)], [0, a * 57.2958, 0], {ch: .004, seg: .5}); }
    for (const y of [.3, .88]) m.add('steel', new THREE.CylinderGeometry(R + .028, R + .028, .04, 48, 1, true), [tx, y, 0]);
    m.add('black', new THREE.CylinderGeometry(R - .03, R - .03, .1, 32), [tx, .3, 0]); m.add('oak2', new THREE.RingGeometry(R - .06, R + .05, 40), [tx, H + .085, 0], [-90, 0, 0]);
    m.add('water', new THREE.CircleGeometry(R - .05, 32), [tx, H - .06, 0], [-90, 0, 0]);
    for (let i = 0; i < 3; i++) m.box('stain', [.09, .08, 1.8 - i * .1], [tx - .55 + i * .55, .04, 0]);
    // outside stove: the fire never touches the bathers; two pipes circulate the water by convection
    const sx = 1.2; m.board('iron', [.5, .75, .5], [sx, .5, 0], [0, 0, 0], {ch: .02, tint: 1}); for (const z of [-.2, .2]) for (const x of [-.2, .2]) m.box('iron', [.04, .14, .04], [sx + x, .07, z]);
    m.box('black', [.02, .26, .3], [sx + .255, .42, 0]); m.add('glow', new THREE.BoxGeometry(.012, .1, .18), [sx + .262, .42, 0]);
    m.cyl('zinc', .06, .06, 1.75, [sx, 1.75, 0], undefined, 14); m.cyl('iron', .1, .1, .03, [sx, 2.68, 0], undefined, 14);
    for (const y of [.35, .75]) m.rod('zinc', .035, [tx + R, y, 0], [sx - .25, y, 0], 10);
    for (const z of [-.5, .5]) m.box('stain', [.05, 1.05, .05], [sx - .45, .52, z]); for (let i = 0; i < 4; i++) m.box('oak2', [.025, .1, 1.05], [sx - .45, .35 + i * .22, 0]);   // guard rail between tub and stove
    stepBox(m, .7, tx - R - .3, 0, -90);
    await save(m, {n: 'Wood-fired hot tub (5)', s: '1.9 m tub, 3.3 × 1.9 m in all', spec: 'Typical round timber hot tub for 5 to 6, 1.9 m across and 1.0 m deep (about 1,600 L), heated by an outside wood stove with a flue, a guard rail and a 2-tread step. Insulated lid not shown. Water can be kept for weeks with a filter and low chlorine, then let down onto the ground well away from the river.'});
  }
  /* ---------- Coffee and taco stand: one reclaimed-timber kiosk with two hatches and a green roof, on ground screws (Harry, 22 Dec 2026: "both coffee shop and taco place") ---------- */
  {
    const m = mats(real('eco_stall_taco')), w = 4.8, d = 2.3, yf = 2.75, yb = 2.35, y0 = 1.1, y1 = 2.1, hatches = [-1.17, 1.17], half = .92;   // coffee on the left as you face it, tacos on the right
    walls(m, {w, d, yf, yb, lining: false, openings: [...hatches.map(c => ({side: 'f', a: c - half, b: c + half, y0, y1})), {side: 'l', a: -.2, b: .6, y0: .2, y1: 2.15}]});
    // inside: lined in pale ply, a half-height partition between the two ends, back shelves, a dark front below the counters
    m.add('cream', new THREE.BoxGeometry(w - .08, yb - .25, .03), [0, (yb + .2) / 2, -d / 2 + .04]); for (const s of [-1, 1]) m.add('cream', new THREE.BoxGeometry(.03, yb - .25, d - .1), [s * (w / 2 - .04), (yb + .2) / 2, 0]);
    m.add('black', new THREE.BoxGeometry(w - .1, y0 - .25, .03), [0, (y0 + .2) / 2, d / 2 - .04]); m.add('cream', new THREE.BoxGeometry(w - .1, .03, d - .1), [0, yb - .04, 0]); m.add('stain', new THREE.BoxGeometry(w - .1, .03, d - .1), [0, .2, 0]);
    m.box('oak2', [w - .3, .04, .45], [0, 1.0, -d / 2 + .3]); m.box('oak2', [w - .3, .04, .3], [0, 1.75, -d / 2 + .22]);
    // coffee end: an espresso machine with cups on top, a grinder, and jars on the shelf
    m.board('zinc', [.72, .4, .4], [-1.3, 1.24, -d / 2 + .32], [0, 0, 0], {ch: .03}); m.box('iron', [.74, .05, .42], [-1.3, 1.46, -d / 2 + .32]); m.box('black', [.6, .14, .02], [-1.3, 1.2, -d / 2 + .53]);
    for (const x of [-1.48, -1.12]) m.rod('iron', .018, [x, 1.27, -d / 2 + .52], [x, 1.25, -d / 2 + .66], 6);
    for (let i = 0; i < 6; i++) m.cyl('cream', .035, .028, .07, [-1.55 + i * .1, 1.52, -d / 2 + .32], undefined, 10);
    m.cyl('iron', .08, .09, .3, [-.68, 1.17, -d / 2 + .3], undefined, 12); m.cyl('butt', .1, .05, .16, [-.68, 1.4, -d / 2 + .3], undefined, 12);
    for (const [x, hh] of [[-1.7, .24], [-1.4, .2], [-1.1, .24], [-.75, .18]]) m.cyl('butt', .08, .08, hh, [x, 1.77 + hh / 2, -d / 2 + .22], undefined, 10);
    // taco end: a hot plate, two pans, a hood above it
    m.board('iron', [.8, .1, .4], [1.25, 1.08, -d / 2 + .32], [0, 0, 0], {ch: .015}); for (const x of [1.05, 1.42]) m.cyl('zinc', .13, .11, .1, [x, 1.18, -d / 2 + .32], undefined, 14);
    m.box('zinc', [1.0, .22, .5], [1.25, 1.95, -d / 2 + .34]); for (const [x, hh] of [[.5, .2], [.72, .26], [1.9, .22]]) m.cyl('cream', .08, .08, hh, [x, 1.02 + hh / 2, -d / 2 + .28], undefined, 10);
    const at = greenRoof(m, {w: w + .9, d: d + 1.5, yf: yf + .23, yb: yb - .1, z0: .35});   // no solar panel here: the shed's roof carries them (models/site/solar.js)
    // a hatch each: lit inside, counter of scaffold boards, shutter propped open as an awning
    for (const c of hatches) {
      m.add('glow', new THREE.BoxGeometry(1.2, .04, .1), [c, 2.05, d / 2 - .4]);
      m.box('oak', [2 * half + .2, .05, .55], [c, y0 - .01, d / 2 + .1]); for (const x of [c - .8, c + .8]) m.beam('stain', .04, .04, [x, y0 - .35, d / 2 + .02], [x, y0 - .03, d / 2 + .33]);
      for (let i = 0; i < 5; i++) m.box(BOARDS[i], [2 * half, .022, .19], [c, y1 + .13 + .037 * i, d / 2 + .1 + .187 * i], [11, 0, 0]);
      for (const x of [c - .85, c + .85]) m.rod('iron', .012, [x, y0 + .45, d / 2 + .02], [x, y1 + .23, d / 2 + .75], 6);
    }
    // coffee counter: takeaway cups and a cake under a dome. Taco counter: sauce bottles and a tray
    for (const [x, n] of [[-1.85, 5], [-1.72, 3]]) for (let i = 0; i < n; i++) m.cyl('cream', .042, .032, .05, [x, y0 + .04 + i * .035, d / 2 + .1], undefined, 10);
    m.cyl('oak2', .15, .15, .02, [-.62, y0 + .03, d / 2 + .1], undefined, 18); m.cyl('soil', .1, .1, .08, [-.62, y0 + .08, d / 2 + .1], undefined, 16);
    for (const [x, k] of [[.5, 'butt'], [.6, 'cream'], [.7, 'butt']]) m.cyl(k, .03, .035, .18, [x, y0 + .1, d / 2 + .12], undefined, 10);
    m.box('zinc', [.42, .025, .26], [1.5, y0 + .03, d / 2 + .1]); for (let i = 0; i < 4; i++) m.add('straw', new THREE.CylinderGeometry(.06, .06, .035, 12, 1, false, 0, Math.PI), [1.36 + i * .095, y0 + .05, d / 2 + .1], [0, 90, 90]);
    // one name over both hatches' fronts, and a menu for each
    m.box('stain', [3.06, .43, .03], [0, .66, d / 2 + .02]); face(m, 'face.name', 'tex/name_stand.jpg', 2.98, .355, [0, .66, d / 2 + .04]);
    for (const [x, k] of [[-2.27, 'coffee'], [2.27, 'taco']]) { m.box('stain', [.25, .62, .03], [x, 1.6, d / 2 + .03]); face(m, 'face.' + k, `tex/menu_${k}_tall.jpg`, .22, .58, [x, 1.6, d / 2 + .05]); }
    m.box('timber2', [.02, 1.9, .76], [-w / 2 - .02, 1.17, .2]); m.box('iron', [.03, .1, .03], [-w / 2 - .04, 1.15, .5]);   // side door
    waterButt(m, w / 2 + .1, -d / 2 - .25, yb - .1);
    for (let i = 0; i < 9; i++) { const x = -2 + i * .5; m.add('glow', new THREE.SphereGeometry(.03, 8, 6), [x, yf + .0 - .12, d / 2 + .95]); }
    await save(m, {n: 'Coffee and taco stand', s: '4.8 × 2.3 m, roof 5.7 × 3.8 m', spec: 'One timber-frame kiosk for both: a coffee hatch and a taco hatch, each 1.8 m wide. Clad in reclaimed boards, 4.8 x 2.3 m, on ground screws (no concrete), with a sedum roof and a rainwater butt. Cooking on induction or bottled gas, not a generator. The name is invented.'});
  }
  /* ---------- The Snug: a small warm cabin, 6 x 3.6 m ---------- */
  {
    const m = mats(real('snug')), w = 6, d = 3.6, yf = 2.95, yb = 2.4, F = .2; m.mat('pane.clear', {color: 0x8fa3a6, roughness: .05, metalness: .3, opacity: .22});   // clear glass: the inside is really there now
    for (const [k, o] of kit.banquette?.mats ?? []) if (!m.mats.has(k)) m.mats.set(k, o);
    walls(m, {w, d, yf, yb, lining: false, openings: [{side: 'f', a: -2.6, b: -1.0, y0: .9, y1: 2.2}, {side: 'f', a: -.55, b: .55, y0: .2, y1: 2.25}, {side: 'f', a: 1.0, b: 2.6, y0: .9, y1: 2.2}, {side: 'r', a: -.9, b: .9, y0: 1.0, y1: 2.1}]});
    asRoof(m, () => greenRoof(m, {w: w + .7, d: d + 1.5, yf: yf + .3, yb: yb - .07, z0: .4}));
    for (const [a, b] of [[-2.6, -1.0], [1.0, 2.6]]) window_(m, 'f', a, b, .9, 2.2, {w, d, bars: 1, glow: false, pane: 'pane.clear'}); window_(m, 'r', -.9, .9, 1.0, 2.1, {w, d, bars: 2, glow: false, pane: 'pane.clear'});
    // glazed double door, standing open
    for (const u of [-.55, .55]) m.box('oak', [.06, 2.05, .05], [u, 1.225, d / 2 + .01]); m.box('oak', [1.16, .06, .05], [0, 2.25, d / 2 + .01]);
    for (const s of [-1, 1]) { const x = s * .6, z = d / 2 + .3; for (const dz of [-.25, .25]) m.box('oak', [.04, 2.0, .05], [x, 1.22, z + dz]); for (const y of [.25, 1.2, 2.2]) m.box('oak', [.04, .06, .5], [x, y, z]); m.box('oak', [.03, .5, .46], [x, .52, z]); m.add('pane.clear', new THREE.BoxGeometry(.008, 1.4, .46), [x, 1.5, z]); m.box('iron', [.03, .16, .025], [x - s * .03, 1.2, z + .2]); }
    // veranda deck and posts under the roof overhang, a bench, the stove flue and a rainwater butt
    for (let i = 0; i < 7; i++) m.box(BOARDS[i % 3], [w + .2, .03, .14], [0, .185, d / 2 + .1 + i * .145]); for (const x of [-w / 2, 0, w / 2]) m.box('stain', [.06, .17, 1.0], [x, .085, d / 2 + .52]);
    for (const x of [-w / 2 + .05, 0, w / 2 - .05]) { const px = x || -1.35; pole(m, [px, .1, d / 2 + 1.02], [px + (x ? 0 : .03), 3.12, d / 2 + 1.02], .075); pole(m, [px, 2.5, d / 2 + 1.02], [px + (px < 0 ? .5 : -.5), 3.05, d / 2 + 1.02], .045); }
    m.add('oak', new THREE.CylinderGeometry(.2, .2, 1.6, 12, 1, false, 0, Math.PI), [-1.95, .6, d / 2 + .5], [0, 0, 90]); for (const x of [-2.55, -1.35]) m.cyl('bark', .16, .17, .42, [x, .41, d / 2 + .5], undefined, 10);
    flue(m, 2.3, -.9, yb + .15, yb + 1.5); waterButt(m, -w / 2 - .1, -d / 2 - .25, yb - .08);
    for (let i = 0; i < 11; i++) m.add('glow', new THREE.SphereGeometry(.03, 8, 6), [-2.75 + i * .55, yf + .0, d / 2 + 1.0]);
    /* Inside: a boarded floor, a wood stove on a slate hearth in the back corner under the flue, a banquette along the back wall,
       two easy chairs by the stove, a wool rug and low table, lamps, a plant and prints. The pieces are the indoor kit (interior.mjs). */
    for (let i = 0; i < 24; i++) m.box(BOARDS[(i * 5) % 3], [w - .06, .03, (d - .06) / 24 - .004], [0, F - .015, -d / 2 + .03 + (d - .06) / 24 * (i + .5)]);
    m.add('black', new THREE.BoxGeometry(w - .1, .05, d - .1), [0, F - .06, 0], undefined, undefined, {noAO: true});
    m.mat('slate', {color: 0x4b4f52, roughness: .7, metalness: .3}); m.board('slate', [1.1, .04, 1.1], [2.3, F + .02, -1.15], [0, 0, 0], {ch: .008, tint: 1}); m.board('slate', [.03, 1.2, 1.1], [w / 2 - .06, F + .62, -1.15], [0, 0, 0], {ch: .004, tint: .9}); m.board('slate', [1.1, 1.2, .03], [2.3, F + .62, -d / 2 + .06], [0, 0, 0], {ch: .004, tint: .9});
    m.board('iron', [.46, .56, .4], [2.3, F + .46, -.95], [0, 0, 0], {ch: .02, tint: 1}); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box('iron', [.04, .16, .04], [2.3 + sx * .19, F + .1, -.95 + sz * .16]); m.board('iron', [.5, .03, .44], [2.3, F + .75, -.95], [0, 0, 0], {ch: .008, tint: 1});
    m.box('black', [.3, .28, .02], [2.3, F + .46, -.745]); m.add('glow_in', new THREE.BoxGeometry(.24, .2, .012), [2.3, F + .45, -.738]); m.cyl('iron', .065, .065, yb + .2 - F - .76, [2.3, (yb + .2 + F + .76) / 2, -.9], undefined, 14);
    for (let i = 0; i < 9; i++) { const r = Math.floor(i / 4), k = i % 4; m.cyl(i % 2 ? 'bark' : 'endgrain', .055, .055, .3, [1.45 + k * .115 + (r % 2) * .055, F + .06 + r * .1, -1.5], [90, 0, 0], 8); }
    if (kit.banquette) {
      stamp(m, kit.banquette, [-1.2, F, -d / 2 + .45]); stamp(m, kit.wall_art, [-1.2, F + .25, -d / 2 + .09]); stamp(m, kit.rug_berber, [-.3, F, .1]);
      stamp(m, kit.armchair, [.95, F, .55, ], 80); stamp(m, kit.armchair, [-2.3, F, .5], 75); stamp(m, kit.floor_lamp, [-2.6, F, -.75]); stamp(m, kit.plant_pot, [2.55, F, 1.35]); stamp(m, kit.blanket_basket, [.75, F, -1.35]); stamp(m, kit.lantern_set, [-2.6, F, 1.45]);
      stamp(m, kit.pendant_lamp, [-.9, F - .1, .1]); stamp(m, kit.pendant_lamp, [1.2, F - .1, .3]);
      // low table with a teapot and mugs
      for (let i = 0; i < 4; i++) m.board('oak', [1.0, .03, .135], [-.5, F + .4, -.1 + i * .14], [0, 0, 0], {ch: .005}); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box('oak2', [.05, .38, .05], [-.5 + sx * .42, F + .19, .11 + sz * .2]);
      m.cyl('enamel2', .08, .07, .11, [-.6, F + .47, .1], undefined, 12); for (const [x, z] of [[-.35, .0], [-.3, .22], [-.75, .25]]) m.cyl('enamel', .04, .034, .08, [x, F + .455, z], undefined, 10);
    }
    await save(m, {n: 'The Snug, warm cabin', s: '6 × 3.6 m, roof 6.7 × 5.1 m', spec: 'Small timber-frame cabin, 6 x 3.6 m inside the walls (about 20 m2, 12 to 14 seats), clad in reclaimed boards with reused windows, sheep\'s wool or wood-fibre insulation, a sedum roof, a small wood stove on a slate hearth and a rainwater butt, furnished with a banquette, easy chairs, a wool rug and lamps. On ground screws, no concrete, so it can be taken away again.'});
  }
  /* ---------- Twin composting toilet ---------- */
  {
    const m = mats(real('compost_loo')), w = 3.2, d = 1.9, yf = 2.6, yb = 2.25, base = .2;
    walls(m, {w, d, yf, yb, base, openings: [{side: 'f', a: -1.45, b: -.35, y0: base, y1: 2.4}, {side: 'f', a: .35, b: 1.25, y0: base, y1: 2.4}]});
    greenRoof(m, {w: w + .5, d: d + .9, yf: yf + .2, yb: yb - .05, z0: .2});
    for (const [c, dw] of [[-.9, 1.05], [.8, .85]]) { m.box('timber2', [dw, 1.95, .03], [c, base + .99, d / 2 + .005]); m.box('iron', [.03, .12, .03], [c + dw / 2 - .12, base + .95, d / 2 + .03]); m.box('cream', [.22, .22, .012], [c, base + 1.6, d / 2 + .025]); }
    // landing at the level of a raised woodchip path (no steps), the compost hatch behind, two vent stacks
    for (let i = 0; i < 6; i++) m.box(BOARDS[i % 3], [w, .03, .145], [0, base - .015, d / 2 + .09 + i * .15]); for (const x of [-w / 2 + .05, w / 2 - .05]) m.boxB('stain', [.07, base - .03, .07], [x, 0, d / 2 + .85]);
    m.box('stain', [1.0, .22, .03], [0, .14, -d / 2 - .02]);
    for (const x of [-.9, .9]) { m.cyl('black', .055, .055, 1.5, [x, yb + .5, -d / 2 - .08], undefined, 10); m.cyl('black', .08, .08, .04, [x, yb + 1.27, -d / 2 - .08], undefined, 10); }
    await save(m, {n: 'Composting toilets, twin', s: '3.2 × 1.9 m', spec: 'Two waterless composting toilet cubicles (one wide, with a level threshold from a raised path) over sealed chambers, with vent stacks and a sedum roof. No mains water or sewer needed; needs emptying and somewhere agreed for the compost.'});
  }
  /* ---------- Rough seats and a habitat pile, all from logs felled on site ---------- */
  const log = (m, a, b, r) => { m.rod('bark', r, a, b, 10); const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d), u = d.map(v => v / l); for (const [p, s] of [[a, -1], [b, 1]]) { const c = new THREE.CircleGeometry(r * .93, 10); c.lookAt(new THREE.Vector3(...u.map(v => v * s))); m.add('endgrain', c, p.map((v, i) => v + u[i] * s * .003)); } };
  {
    const m = mats(real('log_seat'));
    for (const [x, z, r, h] of [[-.42, .1, .23, .43], [.2, -.3, .2, .4], [.38, .3, .21, .45]]) log(m, [x, 0, z], [x, h, z], r);
    await save(m, {n: 'Log seats, three', s: '1.2 m across', spec: 'Three sawn log rounds, 0.4 to 0.45 m high, from timber felled on site'});
  }
  {
    const m = mats(real('log_bench'));
    m.add('oak', new THREE.CylinderGeometry(.21, .21, 2.0, 12, 4, false, 0, Math.PI), [0, .43, 0], [-90, 0, 90]); m.add('endgrain', new THREE.BoxGeometry(1.98, .012, .4), [0, .433, 0]);
    for (const x of [-.7, .7]) log(m, [x, .12, -.3], [x, .12, .3], .15);
    await save(m, {n: 'Log bench', s: '2.0 m', spec: 'Half a log, flat side up, on two short logs: seat 0.43 m high'});
  }
  {
    const m = mats(real('habitat_pile'));
    for (let i = 0; i < 16; i++) { const lay = i < 7 ? 0 : i < 12 ? 1 : 2, r = .07 + m.rand() * .07, x = (m.rand() - .5) * .3, z = -.55 + ((i % 7) + (lay ? .5 : 0)) * (lay === 2 ? .3 : .19) * (lay === 2 ? 1 : 1), y = r + lay * .19, a = (m.rand() - .5) * .25, L = .7 + m.rand() * .45; log(m, [x - L * Math.cos(a), y, z - L * Math.sin(a)], [x + L * Math.cos(a), y + (m.rand() - .5) * .08, z + L * Math.sin(a)], r); }
    for (let i = 0; i < 26; i++) { const x = (m.rand() - .5) * 2.2, z = (m.rand() - .5) * 1.5, a = m.rand() * 6.28, l = .4 + m.rand() * .6; m.rod('bark', .012 + m.rand() * .012, [x, .05 + m.rand() * .5, z], [x + Math.cos(a) * l, .1 + m.rand() * .6, z + Math.sin(a) * l], 4); }
    await save(m, {n: 'Habitat log pile', s: '2.3 × 1.5 m', spec: 'Stacked logs and brash left to rot: cover for slow-worms, toads, beetles and fungi'});
  }
}
