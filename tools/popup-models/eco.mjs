// Eco Vision kit: barrel sauna for 8, wood-fired hot tub for 5, reclaimed-timber food stalls with green roofs,
// the Snug (a small warm cabin) and a twin composting toilet. Generic designs at typical sizes; no product is chosen yet.
// Names and signs are invented, the same ones as the old truck and trailer.
import {THREE} from './kit.mjs';

const face = (m, key, map, w, h, pos, rot) => { if (!m.mats.has(key)) m.mat(key, {color: 0xffffff, roughness: .75, map}); m.add(key, new THREE.PlaneGeometry(w, h), pos, rot); };
// turn the finished model half a turn, so its door end can follow the hired saunas (-X)
const turn = m => { for (const l of m.parts.values()) for (const g of l) g.rotateY(Math.PI); };

function mats(m) {
  m.mat('pane', {color: 0x141a1c, roughness: .05, metalness: .3, opacity: .82});
  m.mat('sedum', {color: 0x6f8a45, roughness: 1}); m.mat('sedum.flat', {color: 0x7c9148, roughness: 1, doubleSide: true}); m.mat('straw.flat', {color: 0xb9a468, roughness: 1, doubleSide: true}); m.mat('sedum3.flat', {color: 0x5d7a3e, roughness: 1, doubleSide: true}); m.mat('sedum2', {color: 0x8d7f4a, roughness: 1}); m.mat('sedum3', {color: 0x56733d, roughness: 1});
  m.mat('soil', {color: 0x3b3027, roughness: 1}); m.mat('zinc', {color: 0x8e9498, roughness: .5, metalness: .45});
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
function window_(m, side, a, b, y0, y1, {w, d, glow = true, bars = 1}) {
  const c = (a + b) / 2, L = b - a, f = .05;
  const put = (mat, [u, y, o], [su, sy, so]) => side === 'f' ? m.box(mat, [su, sy, so], [u, y, d / 2 + o]) : side === 'l' ? m.box(mat, [so, sy, su], [-w / 2 - o, y, u]) : m.box(mat, [so, sy, su], [w / 2 + o, y, u]);
  for (const y of [y0, y1]) put('oak', [c, y, .01], [L + f, f, .05]); for (const u of [a, b]) put('oak', [u, (y0 + y1) / 2, .01], [f, y1 - y0, .05]);
  for (let i = 1; i <= bars; i++) put('oak', [a + L * i / (bars + 1), (y0 + y1) / 2, .01], [.03, y1 - y0, .04]);
  const g = side === 'f' ? new THREE.BoxGeometry(L, y1 - y0, .008) : new THREE.BoxGeometry(.008, y1 - y0, L), P = (o) => side === 'f' ? [c, (y0 + y1) / 2, d / 2 + o] : side === 'l' ? [-w / 2 - o, (y0 + y1) / 2, c] : [w / 2 + o, (y0 + y1) / 2, c];
  m.add('pane', g, P(0)); if (glow) m.add('glow', g.clone().scale(.96, .5, .96), P(-.12));
}

export async function ecoModels(real, save, stepBox) {
  /* ---------- Barrel sauna for 8: 4.0 m long, 2.3 m across, door and porch at -X ---------- */
  {
    const m = mats(real('barrel_sauna')), L = 4.0, r = 1.15, cy = r + .2, xf = L / 2, porch = .75;
    const n = 48; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; m.board('oak', [L, .04, 2 * Math.PI * r / n + .002], [0, cy + r * Math.sin(a), r * Math.cos(a)], [90 - a * 57.2958, 0, 0], {ch: .004, seg: 1}); }
    for (const x of [-1.7, -.55, .6, 1.75]) { m.add('steel', new THREE.CylinderGeometry(r + .026, r + .026, .035, 56, 1, true), [x, cy, 0], [0, 0, 90]); m.box('steel', [.05, .05, .09], [x, cy + r + .03, 0]); }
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
    for (const x of [-1.45, 0, 1.45]) { const s = new THREE.Shape(); s.moveTo(-.95, 0); s.lineTo(.95, 0); s.lineTo(.95, .5); for (let i = 0; i <= 10; i++) { const z = .95 - 1.9 * i / 10; s.lineTo(z, cy - Math.sqrt((r + .02) ** 2 - z * z)); } s.closePath(); m.extrude('stain', s, .09, [x, 0, 0], [0, 90, 0]); for (const z of [-.8, .8]) m.cyl('zinc', .05, .05, .1, [x, .03, z], undefined, 8); }
    flue(m, -1.25, .42, cy + r - .05, cy + r + .95); m.cyl('black', .11, .14, .06, [-1.25, cy + r - .01, .42], undefined, 14);
    stepBox(m, .7, xf + .28, 0, 90);
    turn(m);
    await save(m, {n: 'Barrel sauna (8)', s: '4.0 × 2.3 m', spec: 'Typical 4 m barrel sauna in untreated larch or thermowood, 2.3 m across, 2.5 m to the top: a 3.2 m hot room with two benches for 7 to 8, a wood stove, a half-moon window and a small porch. Stands on timber cradles and ground screws, no concrete.'});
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
  /* ---------- Food stalls: reclaimed-timber kiosks with green roofs, on ground screws ---------- */
  const stall = async (key, title, name, menu, nameSize, spec) => {
    const m = mats(real(key)), w = 3.8, d = 2.3, yf = 2.75, yb = 2.35, h = {a: -1.25, b: 1.25, y0: 1.1, y1: 2.1};
    walls(m, {w, d, yf, yb, lining: false, openings: [{side: 'f', ...h}, {side: 'l', a: -.2, b: .6, y0: .2, y1: 2.15}]});
    // inside: lined in pale ply, a back shelf, a dark front below the counter
    m.add('cream', new THREE.BoxGeometry(w - .08, yb - .25, .03), [0, (yb + .2) / 2, -d / 2 + .04]); for (const s of [-1, 1]) m.add('cream', new THREE.BoxGeometry(.03, yb - .25, d - .1), [s * (w / 2 - .04), (yb + .2) / 2, 0]);
    m.add('black', new THREE.BoxGeometry(w - .1, h.y0 - .25, .03), [0, (h.y0 + .2) / 2, d / 2 - .04]); m.add('cream', new THREE.BoxGeometry(w - .1, .03, d - .1), [0, yb - .04, 0]); m.add('stain', new THREE.BoxGeometry(w - .1, .03, d - .1), [0, .2, 0]);
    m.box('oak2', [w - .3, .04, .4], [0, 1.0, -d / 2 + .28]); m.box('oak2', [w - .3, .04, .3], [0, 1.7, -d / 2 + .22]); for (const [x, hh] of [[-1.2, .3], [-.8, .22], [-.2, .35], [.5, .2], [1.0, .28]]) m.cyl(x > 0 ? 'zinc' : 'butt', .09, .09, hh, [x, 1.02 + hh / 2, -d / 2 + .28], undefined, 10);
    const at = greenRoof(m, {w: w + .9, d: d + 1.5, yf: yf + .23, yb: yb - .1, z0: .35});
    // serving hatch: lit inside, counter of scaffold boards, shutter propped open as an awning
    m.add('glow', new THREE.BoxGeometry(1.6, .04, .1), [0, 2.05, d / 2 - .4]);
    m.box('oak', [2.7, .05, .55], [0, h.y0 - .01, d / 2 + .1]); for (const x of [-1.2, 1.2]) m.beam('stain', .04, .04, [x, h.y0 - .35, d / 2 + .02], [x, h.y0 - .03, d / 2 + .33]);
    for (let i = 0; i < 5; i++) m.box(BOARDS[i], [2.5, .022, .19], [0, h.y1 + .13 + .037 * i, d / 2 + .1 + .187 * i], [11, 0, 0]);
    for (const x of [-1.15, 1.15]) m.rod('iron', .012, [x, h.y0 + .45, d / 2 + .02], [x, h.y1 + .23, d / 2 + .75], 6);
    for (const [x, y] of [[-.7, .16], [-.2, .2], [.5, .14]]) m.cyl('cream', .05, .04, y, [x, h.y0 + .02 + y / 2, d / 2 + .12], undefined, 10);
    m.box('stain', [nameSize[0] + .1, nameSize[1] + .08, .03], [0, .68, d / 2 + .02]); face(m, 'face.name', name, ...nameSize, [0, .68, d / 2 + .04]);
    m.box('stain', [.62, .46, .03], [1.52, 1.62, d / 2 + .02]); face(m, 'face.menu', menu, .56, .4, [1.52, 1.62, d / 2 + .04]);
    // side door, small solar panel on the roof, rainwater butt at the back corner
    m.box('timber2', [.02, 1.9, .76], [-w / 2 - .02, 1.17, .2]); m.box('iron', [.03, .1, .03], [-w / 2 - .04, 1.15, .5]);
    m.add('pv', new THREE.BoxGeometry(1.5, .03, .95), at(-.9, -1.0, .26), [-6, 0, 0]); m.box('zinc', [1.56, .02, 1.0], at(-.9, -1.0, .23), [-6, 0, 0]);
    waterButt(m, w / 2 + .1, -d / 2 - .25, yb - .1);
    for (let i = 0; i < 7; i++) { const x = -1.5 + i * .5; m.add('glow', new THREE.SphereGeometry(.03, 8, 6), [x, yf + .0 - .12, d / 2 + .95]); }
    await save(m, {n: title, s: '3.8 × 2.3 m, roof 4.7 × 3.8 m', spec});
  };
  await stall('eco_stall_coffee', 'Eco stall, coffee', 'tex/name_coffee.jpg', 'tex/menu_coffee.jpg', [1.68, .275], 'Timber-frame kiosk clad in reclaimed boards, 3.8 x 2.3 m, on ground screws (no concrete), with a sedum roof, a solar panel, a rainwater butt and a hatch 2.5 m wide. Replaces the coffee truck: no engine or generator.');
  await stall('eco_stall_taco', 'Eco stall, tacos', 'tex/name_taco.jpg', 'tex/menu_taco.jpg', [1.9, .342], 'Timber-frame kiosk clad in reclaimed boards, 3.8 x 2.3 m, on ground screws (no concrete), with a sedum roof, a solar panel, a rainwater butt and a hatch 2.5 m wide. Replaces the taco trailer: cooking on induction or bottled gas, not a generator.');
  /* ---------- The Snug: a small warm cabin, 6 x 3.6 m ---------- */
  {
    const m = mats(real('snug')), w = 6, d = 3.6, yf = 2.95, yb = 2.4;
    walls(m, {w, d, yf, yb, openings: [{side: 'f', a: -2.6, b: -1.0, y0: .9, y1: 2.2}, {side: 'f', a: -.55, b: .55, y0: .2, y1: 2.25}, {side: 'f', a: 1.0, b: 2.6, y0: .9, y1: 2.2}, {side: 'r', a: -.9, b: .9, y0: 1.0, y1: 2.1}]});
    greenRoof(m, {w: w + .7, d: d + 1.5, yf: yf + .3, yb: yb - .07, z0: .4});
    for (const [a, b] of [[-2.6, -1.0], [1.0, 2.6]]) window_(m, 'f', a, b, .9, 2.2, {w, d, bars: 1}); window_(m, 'r', -.9, .9, 1.0, 2.1, {w, d, bars: 2});
    // glazed double door
    for (const u of [-.55, 0, .55]) m.box('oak', [.06, 2.05, .05], [u, 1.225, d / 2 + .01]); m.box('oak', [1.16, .06, .05], [0, 2.25, d / 2 + .01]); m.box('oak', [1.1, .2, .04], [0, .3, d / 2 + .01]);
    m.add('pane', new THREE.BoxGeometry(1.06, 1.85, .008), [0, 1.32, d / 2]); m.add('glow', new THREE.BoxGeometry(.9, .6, .008), [0, 1.5, d / 2 - .15]); for (const s of [-1, 1]) m.box('iron', [.025, .16, .03], [s * .07, 1.2, d / 2 + .05]);
    // veranda deck and posts under the roof overhang, a bench, the stove flue and a rainwater butt
    for (let i = 0; i < 7; i++) m.box(BOARDS[i % 3], [w + .2, .03, .14], [0, .185, d / 2 + .1 + i * .145]); for (const x of [-w / 2, 0, w / 2]) m.box('stain', [.06, .17, 1.0], [x, .085, d / 2 + .52]);
    for (const x of [-w / 2 + .05, 0, w / 2 - .05]) { pole(m, [x, .1, d / 2 + 1.02], [x + (x ? 0 : .03), 3.12, d / 2 + 1.02], .075); pole(m, [x, 2.5, d / 2 + 1.02], [x + (x < 0 ? .5 : -.5), 3.05, d / 2 + 1.02], .045); }
    m.add('oak', new THREE.CylinderGeometry(.2, .2, 1.6, 12, 1, false, 0, Math.PI), [-1.8, .6, d / 2 + .32], [0, 0, 90]); for (const x of [-2.4, -1.2]) m.cyl('bark', .16, .17, .42, [x, .41, d / 2 + .32], undefined, 10);
    flue(m, 2.3, -.9, yb + .15, yb + 1.5); waterButt(m, -w / 2 - .1, -d / 2 - .25, yb - .08);
    for (let i = 0; i < 11; i++) m.add('glow', new THREE.SphereGeometry(.03, 8, 6), [-2.75 + i * .55, yf + .0, d / 2 + 1.0]);
    await save(m, {n: 'The Snug, warm cabin', s: '6 × 3.6 m, roof 6.7 × 5.1 m', spec: 'Small timber-frame cabin, 6 x 3.6 m inside the walls (about 20 m2, 12 to 14 seats), clad in reclaimed boards with reused windows, sheep\'s wool or wood-fibre insulation, a sedum roof, a small wood stove and a rainwater butt. On ground screws, no concrete, so it can be taken away again.'});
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
