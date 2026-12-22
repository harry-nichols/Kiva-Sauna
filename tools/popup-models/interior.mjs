// Cosy interior kit for the shed (and anywhere else under cover).
// Pop-up pieces are things you can carry in and take away again: a pallet sofa, floor cushions, lamps, lanterns, a trestle tea table,
// a robe rail, crate shelves, rugs, bunting, plants. Vision pieces are settled and rustic: a built-in banquette, a long oak table,
// a tea bar, bookcase, cubbies, woven pendant lamps, hanging plants and botanical prints.
// Generic designs at typical sizes; no product is chosen. Every flame is an LED candle or a lamp: nothing here burns.
// Conventions as the rest of the kit: metres, Y up, origin on the floor at the footprint centre, seats and fronts face +Z.
import {THREE} from './kit.mjs';
import {lathe} from './real.mjs';

const V2 = THREE.Vector2, TAU = Math.PI * 2;
const FABRIC = {oat: 0xd9cdb4, rust: 0xb5613c, sage: 0x8d9a80, ochre: 0xc79a4a, ink: 0x3d4c63, plum: 0x7a4a4e, cream: 0xeee6d2, coal: 0x4a4a48, moss: 0x5f6e4c};
const SCATTER = ['rust', 'sage', 'ochre', 'ink', 'plum', 'moss'];

function mats(m) {
  for (const [k, c] of Object.entries(FABRIC)) { m.mat('skin_canvas.' + k, {color: c, roughness: 1}); m.mat(`skin_canvas.${k}.flat`, {color: c, roughness: 1, doubleSide: true}); }
  m.mat('skin_cloth.fleece', {color: 0xf2ead8, roughness: 1}); m.mat('skin_cloth.knit', {color: 0xc9b99c, roughness: 1});
  m.mat('iron', {color: 0x1c1d1f, roughness: .6, metalness: .4}); m.mat('brass', {color: 0xc9a050, roughness: .3, metalness: .8}); m.mat('copper', {color: 0xb87348, roughness: .3, metalness: .85});
  m.mat('inox', {color: 0xcfd3d5, roughness: .28, metalness: .8}); m.mat('enamel', {color: 0xe9e4d6, roughness: .35, metalness: .3}); m.mat('enamel2', {color: 0x2f3e4e, roughness: .35, metalness: .3});
  m.mat('clay', {color: 0xa7694b, roughness: .9, metalness: .3}); m.mat('leaf', {color: 0x4a6b42, roughness: .75}); m.mat('leaf2', {color: 0x5d7d52, roughness: .75}); m.mat('leaf.flat', {color: 0x4f7046, roughness: .8, doubleSide: true}); m.mat('leaf2.flat', {color: 0x688a55, roughness: .8, doubleSide: true});
  m.mat('straw.flat', {color: 0xc7b07a, roughness: 1, metalness: .3, doubleSide: true});
  m.mat('jar', {color: 0xcfe2df, roughness: .08, metalness: .1, opacity: .45}); m.mat('tea', {color: 0x5a3b22, roughness: .6, metalness: .3}); m.mat('paper', {color: 0xefe9da, roughness: .9});
  m.mat('wax', {color: 0xf1e8d2, roughness: .6}); m.mat('mirror', {color: 0xd4dadc, roughness: .06, metalness: 1});
  // lamps inside stay softly lit by day (library.js gives names starting glow_in a higher daytime level)
  m.mat('glow_in', {color: 0xffd9a0, emissive: 0xffb060, emissiveStrength: 2.2, roughness: .4});
  m.mat('glow_in.shade', {color: 0xf3e2c0, emissive: 0xffb866, emissiveStrength: .75, roughness: .9, doubleSide: true});
  [0x7a3b34, 0x2f4f5c, 0x56683f, 0xb98a3c, 0x40394a, 0xa8562f, 0xd8cdb6, 0x364a3c].forEach((c, i) => m.mat('paint.' + i, {color: c, roughness: .7, metalness: .3}));
  return m;
}

/* ---------- small parts ---------- */
// A stuffed cushion: square-ish outline, fat in the middle, thin at the seams
function pillowGeo(w, h, d, seg = 12, sq = .5) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * .6))), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, Math.sign(x) * Math.abs(x) ** sq * w / 2, y * h / 2, Math.sign(z) * Math.abs(z) ** sq * d / 2); }
  g.computeVertexNormals(); return g;
}
const pillow = (m, mat, [w, h, d], pos, rot = [0, 0, 0], tint) => m.add(mat, pillowGeo(w, h, d), pos, rot, undefined, {tint: tint ?? .9 + m.rand() * .2});
const scatter = (m, i, size, pos, rot) => pillow(m, 'skin_canvas.' + SCATTER[i % SCATTER.length], [size, size * .32, size], pos, rot);
// Sheepskin: a flat fleece with a wavy edge
function fleece(m, [w, d], pos, rot) {
  const g = pillowGeo(w, .07, d, 16, .8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .09 * Math.sin(a * 5 + 1) + .06 * Math.sin(a * 9); p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals(); m.add('skin_cloth.fleece', g, pos, rot, undefined, {tint: 1.05});
}
// A folded throw lying over an edge: a flat part and a hanging part
function throwOver(m, mat, w, [x, y, z], depth, drop, ry = 0) {
  const c = Math.cos(ry * Math.PI / 180), s = Math.sin(ry * Math.PI / 180), at = (u, v, o) => [x + u * c + o * s, y + v, z - u * s + o * c];
  m.board(mat, [w, .025, depth], at(0, .012, 0), [0, ry, 0], {ch: .01, tint: 1});
  m.board(mat, [w, drop, .025], at(0, -drop / 2 + .02, depth / 2), [0, ry, 0], {ch: .01, tint: .92});
  for (let i = 0; i < 9; i++) m.box(mat, [.008, .05, .006], at(-w / 2 + w * (i + .5) / 9, -drop - .005, depth / 2));
}
const pot = (m, mat, x, y, z, r, h, k = 1.25) => m.add(mat, new THREE.LatheGeometry([[0, 0], [r, 0], [r * k, h], [r * k * .88, h], [r * .8, h * .9], [0, h * .9]].map(p => new V2(...p)), 14), [x, y, z]);
// Woven basket with a rolled rim
function basket(m, x, y, z, r, h, k = 1.15) {
  m.add('jute2', new THREE.LatheGeometry([[0, 0], [r, 0], [r * k, h], [r * k * .9, h], [r * .88, .03], [0, .03]].map(p => new V2(...p)), 16), [x, y, z]);
  m.add('jute', new THREE.TorusGeometry(r * k * .97, .014, 6, 18), [x, y + h, z], [90, 0, 0]);
  for (const f of [.3, .6]) m.add('jute', new THREE.TorusGeometry(r * (1 + (k - 1) * f) + .004, .006, 4, 18), [x, y + h * f, z], [90, 0, 0]);
}
// Leafy plant: stems from a point with oval leaves along them
function bush(m, [x, y, z], {stems = 7, h = .5, spread = .3, leaf = .12, per = 5, droop = 0}) {
  for (let s = 0; s < stems; s++) {
    const a = s / stems * TAU + m.rand(), lean = spread * (.4 + m.rand() * .6), hh = h * (.6 + m.rand() * .4), tip = [x + Math.cos(a) * lean, y + hh - droop * lean, z + Math.sin(a) * lean];
    m.rod('leaf', .006, [x, y, z], tip, 4);
    for (let i = 1; i <= per; i++) {
      const u = i / per, l = leaf * (.6 + m.rand() * .5), side = i % 2 ? 1 : -1, ang = a + side * (.6 + m.rand() * .5);
      const px = x + (tip[0] - x) * u + Math.cos(ang) * l * .45, pz = z + (tip[2] - z) * u + Math.sin(ang) * l * .45, py = y + (tip[1] - y) * u * (1 + droop * .2);
      m.add(i % 3 ? 'leaf' : 'leaf2', new THREE.SphereGeometry(.5, 6, 4), [px, py, pz], [0, -ang * 57.3, 18 + m.rand() * 30 - droop * 40], [l, .012, l * .5], {tint: .8 + m.rand() * .4});
    }
  }
}
// Trailing plant: strands that fall from a rim
function trail(m, [x, y, z], r, n, len) {
  const q = [];
  for (let s = 0; s < n; s++) {
    const a = s / n * TAU + m.rand() * .5, L = len * (.45 + m.rand() * .55), bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
    m.rod('leaf', .004, [x + Math.cos(a) * r * .5, y + .03, z + Math.sin(a) * r * .5], [bx, y, bz], 3); m.rod('leaf', .004, [bx, y, bz], [bx + Math.cos(a) * .03, y - L, bz + Math.sin(a) * .03], 3);
    for (let i = 0; i < L / .06; i++) { const yy = y - i * .06 - m.rand() * .03, b = a + (m.rand() - .5) * 2.4, w = .035 + m.rand() * .02, cx = bx + Math.cos(a) * .03 * i * .06 / L, cz = bz + Math.sin(a) * .03 * i * .06 / L;
      const t = [Math.cos(b + 1.57) * w, Math.sin(b + 1.57) * w], o = [Math.cos(b) * w * 1.6, Math.sin(b) * w * 1.6];
      q.push({p: [[cx, yy, cz], [cx + o[0] * .5 + t[0] * .5, yy - .01, cz + o[1] * .5 + t[1] * .5], [cx + o[0], yy - .03, cz + o[1]], [cx + o[0] * .5 - t[0] * .5, yy - .01, cz + o[1] * .5 - t[1] * .5]], uv: [[0, 0], [.02, 0], [.02, .02], [0, .02]], t: .75 + m.rand() * .5}); }
  }
  m.quads('leaf.flat', q.filter((_, i) => i % 2)); m.quads('leaf2.flat', q.filter((_, i) => !(i % 2)));
}
// A row of books standing on a shelf, from x0 to x1
function books(m, x0, x1, y, z, depth = .2) {
  let x = x0;
  while (x < x1 - .02) { const t = .022 + m.rand() * .03, h = .17 + m.rand() * .09, lean = x + t > x1 - .06 && m.rand() < .5 ? 9 : 0;
    m.add('paint.' + Math.floor(m.rand() * 8), new THREE.BoxGeometry(t, h, depth * (.75 + m.rand() * .2)), [x + t / 2 + (lean ? .02 : 0), y + h / 2, z], [0, 0, -lean], undefined, {tint: .85 + m.rand() * .3}); x += t + .002; }
}
function mug(m, x, y, z, mat = 'enamel') { m.cyl(mat, .04, .036, .085, [x, y + .0425, z], undefined, 10); m.add('enamel2', new THREE.TorusGeometry(.04, .004, 4, 10), [x, y + .085, z], [90, 0, 0]); m.add(mat, new THREE.TorusGeometry(.026, .006, 4, 8, Math.PI), [x + .04, y + .045, z], [0, 0, -90]); }
// Storm lantern with an LED candle
function lantern(m, x, y, z, w, h) {
  m.board('iron', [w, .02, w], [x, y + .01, z], [0, 0, 0], {ch: .004, tint: 1}); m.board('iron', [w, .02, w], [x, y + h, z], [0, 0, 0], {ch: .004, tint: 1});
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box('iron', [.012, h, .012], [x + a * (w / 2 - .008), y + h / 2, z + b * (w / 2 - .008)]);
  m.add('iron', new THREE.ConeGeometry(w * .62, w * .35, 4), [x, y + h + w * .18, z], [0, 45, 0]); m.add('iron', new THREE.TorusGeometry(w * .3, .006, 4, 12), [x, y + h + w * .5, z]);
  m.cyl('wax', w * .2, w * .2, h * .5, [x, y + .02 + h * .25, z], undefined, 10); m.add('glow_in', new THREE.SphereGeometry(w * .1, 8, 6), [x, y + .02 + h * .5 + w * .1, z], undefined, [1, 1.7, 1]);
}
// Candle in a glass jar (LED)
function candleJar(m, x, y, z, r = .04, h = .1) { m.cyl('jar', r, r * .9, h, [x, y + h / 2, z], undefined, 10); m.cyl('wax', r * .7, r * .7, h * .5, [x, y + h * .27, z], undefined, 8); m.add('glow_in', new THREE.SphereGeometry(r * .32, 6, 5), [x, y + h * .62, z], undefined, [1, 1.6, 1]); }
// Bath robe on a hanger, hanging from y
function robe(m, mat, x, y, z, ry = 0) {
  const g = pillowGeo(.46, 1.12, .13, 12, .62), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / .56; p.setX(i, p.getX(i) * (yy > .55 ? 1 - (yy - .55) * 1.3 : .82 + .18 * (1 - yy) / 1.55)); }
  g.computeVertexNormals(); m.add(mat, g, [x, y - .62, z], [0, ry, 0], undefined, {tint: .9 + m.rand() * .2});
  m.add('oak', new THREE.TorusGeometry(.2, .009, 4, 10, Math.PI), [x, y - .1, z], [0, ry, 0], [1, .35, 1]); m.rod('inox', .004, [x, y - .04, z], [x, y + .012, z], 4);
}
const towelRoll = (m, mat, a, b, r = .06) => m.rod(mat, r, a, b, 10);
const face = (m, key, map, w, h, pos, rot, uv) => {
  if (!m.mats.has(key)) m.mat(key, {color: 0xffffff, roughness: .85, map});
  const g = new THREE.PlaneGeometry(w, h); if (uv) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[1] - uv[0]), a.getY(i)); }
  m.add(key, g, pos, rot);
};
// EUR pallet, 1.2 x 0.8 x 0.144, boards along X; centre at pos, lying flat unless rot is given
function pallet(m, pos, rot = [0, 0, 0]) {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot.map(d => d * Math.PI / 180))), new THREE.Vector3(1, 1, 1));
  const put = (mat, size, p) => { const v = new THREE.Vector3(...p).applyMatrix4(M); m.box(mat, size, v.toArray(), rot); };
  for (const z of [-.35, -.175, 0, .175, .35]) put(z % .35 ? 'timber3' : 'timber', [1.2, .022, z % .35 ? .1 : .145], [0, .061, z]);
  for (const x of [-.55, 0, .55]) { put('timber2', [.1, .022, .8], [x, .039, 0]); for (const z of [-.35, 0, .35]) put('timber', [.1, .078, .145], [x, -.011, z]); }
  for (const z of [-.35, 0, .35]) put('timber2', [1.2, .022, .1], [0, -.061, z]);
}
// A rug with a woven picture and a fringe on the short ends
function rug(m, tex, w, d) {
  m.box('jute2', [w, .012, d], [0, .006, 0]); face(m, 'face.rug', tex, w - .01, d - .01, [0, .0135, 0], [-90, 0, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < d / .04; i++) m.add('skin_canvas.cream', new THREE.BoxGeometry(.07 + m.rand() * .02, .004, .012), [s * (w / 2 + .035), .003, -d / 2 + .02 + i * .04], [0, (m.rand() - .5) * 14, 0]);
}
// Chunky timber leg frame for tables: two splayed legs and a rail
function trestle(m, x, h, d, mat = 'oak2') {
  for (const s of [-1, 1]) m.beam(mat, .07, .045, [x, 0, s * (d / 2 - .03)], [x, h, s * (d / 2 - .2)]);
  m.box(mat, [.045, .07, d - .34], [x, h - .035, 0]); m.box(mat, [.04, .06, d - .2], [x, h * .35, 0]);
}

// With no save function this is a dry run: it only returns the unbaked models by name, for stamping into other models (the Snug in eco.mjs)
export async function interiorModels(real, write) {
  const built = {}, save = async (m, meta) => { built[m.name] = m; if (write) await write(m, meta); };
  const make = name => mats(real(name));
  const SEAT = 'Seat faces +Z, back at -Z. Origin: floor, centre of the footprint.', WALL = 'Stands against a wall at -Z, front faces +Z. Origin: floor, centre of the footprint.', ROUND = 'Round. Origin: floor, centre.', LONG = 'Long side along X. Origin: floor, centre.';

  /* ================= Pop-up: carried in, carried out ================= */
  /* ---------- Pallet sofa, 2.4 x 0.95 m, seat 0.43 m ---------- */
  {
    const m = make('pallet_sofa');
    for (const x of [-.6, .6]) { pallet(m, [x, .072, .075]); pallet(m, [x, .216, .075]); pallet(m, [x, .62, -.4], [78, 0, 0]); }
    for (const x of [-.6, .6]) pillow(m, 'skin_canvas.oat', [1.19, .17, .8], [x, .36, .08], [0, 0, 0], 1);
    for (let i = 0; i < 4; i++) pillow(m, i % 2 ? 'skin_canvas.cream' : 'skin_canvas.oat', [.58, .2, .44], [-.9 + i * .6, .66, -.2], [72, 0, 0]);
    scatter(m, 0, .42, [-.95, .56, .02], [58, 14, 6]); scatter(m, 1, .4, [-.5, .55, .06], [52, -10, -4]); scatter(m, 2, .44, [.92, .57, .02], [60, -16, 0]); scatter(m, 3, .36, [.55, .53, .12], [48, 8, 10]);
    throwOver(m, 'skin_canvas.sage', .7, [.2, .93, -.42], .12, .34);
    fleece(m, [.6, .75], [.15, .455, .12], [0, 12, 0]);
    await save(m, {n: 'Pallet sofa with cushions', s: '2.4 × 0.95 m', facing: SEAT, spec: 'Four EUR pallets (1.2 x 0.8 m) stacked two high with two more as the back, seat pads, back and scatter cushions, a throw and a sheepskin. Seats 3 to 4, seat 0.43 m high. Lifts apart to go in a van.'});
  }
  /* ---------- Easy chair with a sheepskin, 0.78 x 0.82 m ---------- */
  {
    const m = make('armchair');
    for (const s of [-1, 1]) { m.box('oak', [.05, .56, .05], [s * .36, .28, .32]); m.box('oak', [.05, .6, .05], [s * .36, .3, -.3], [-8, 0, 0]); m.board('oak', [.075, .03, .76], [s * .36, .575, .02], [0, 0, 0], {ch: .008}); m.box('oak2', [.03, .06, .62], [s * .36, .2, .01]); }
    m.box('oak2', [.7, .06, .03], [0, .25, .33]); m.box('oak2', [.7, .06, .03], [0, .25, -.3]);
    for (let i = 0; i < 6; i++) m.box('oak2', [.66, .018, .07], [0, .285, -.25 + i * .1]);
    for (let i = 0; i < 5; i++) m.box('oak2', [.05, .62, .018], [-.26 + i * .13, .62, -.36], [-14, 0, 0]); m.box('oak', [.7, .05, .03], [0, .93, -.435], [-14, 0, 0]);
    pillow(m, 'skin_canvas.oat', [.64, .16, .62], [0, .35, .02], [0, 0, 0], 1); pillow(m, 'skin_canvas.oat', [.62, .18, .5], [0, .66, -.27], [76, 0, 0], 1);
    fleece(m, [.5, .8], [0, .72, -.3], [74, 0, 0]); scatter(m, 4, .36, [.08, .52, -.1], [55, 10, 0]);
    await save(m, {n: 'Easy chair with sheepskin', s: '0.78 × 0.82 m', facing: SEAT, spec: 'Low timber-framed easy chair with seat and back cushions and a sheepskin, seat 0.42 m high'});
  }
  /* ---------- Floor cushions and a knitted pouffe ---------- */
  {
    const m = make('floor_cushion');
    const g = new THREE.SphereGeometry(.3, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .025 * Math.sin(a * 14); p.setXYZ(i, p.getX(i) * k, p.getY(i) * .58 + .175, p.getZ(i) * k); } g.computeVertexNormals();
    m.add('skin_cloth.knit', g, [-.3, 0, .05]);
    pillow(m, 'skin_canvas.rust', [.62, .15, .62], [.36, .07, -.02], [0, 12, 0]); pillow(m, 'skin_canvas.ink', [.58, .15, .58], [.38, .2, 0], [0, -9, 0]); pillow(m, 'skin_canvas.ochre', [.5, .13, .5], [.36, .32, .02], [0, 24, 0]);
    await save(m, {n: 'Floor cushions and pouffe', s: '1.3 × 0.7 m', facing: 'Pouffe at -X, cushion stack at +X. Origin: floor, centre.', spec: 'Knitted pouffe 0.6 m across and 0.35 m high, with a stack of three 0.6 m floor cushions'});
  }
  /* ---------- Tripod floor lamp, 1.6 m ---------- */
  {
    const m = make('floor_lamp');
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; m.rod('oak', .016, [Math.cos(a) * .26, 0, Math.sin(a) * .26], [Math.cos(a) * .03, 1.22, Math.sin(a) * .03], 8); }
    m.cyl('brass', .035, .045, .06, [0, 1.2, 0], undefined, 10); m.cyl('brass', .008, .008, .16, [0, 1.3, 0], undefined, 6); m.add('oak2', new THREE.TorusGeometry(.12, .008, 4, 14), [0, .55, 0], [90, 0, 0]);
    m.add('glow_in.shade', new THREE.CylinderGeometry(.19, .23, .3, 24, 1, true), [0, 1.44, 0]); m.add('glow_in', new THREE.SphereGeometry(.05, 10, 8), [0, 1.42, 0]);
    for (const y of [1.29, 1.59]) m.add('brass', new THREE.TorusGeometry(y < 1.4 ? .23 : .19, .004, 4, 24), [0, y, 0], [90, 0, 0]);
    await save(m, {n: 'Floor lamp', s: '1.6 m tall', facing: ROUND, spec: 'Timber tripod floor lamp with a linen drum shade, 1.6 m tall, warm LED bulb. Needs a socket or a battery pack.'});
  }
  /* ---------- Three storm lanterns ---------- */
  {
    const m = make('lantern_set');
    lantern(m, -.12, 0, -.05, .2, .42); lantern(m, .16, 0, .0, .16, .3); lantern(m, .0, 0, .2, .13, .2);
    await save(m, {n: 'Lanterns, set of 3', s: '0.5 m across', facing: ROUND, spec: 'Three black steel lanterns 0.2 to 0.42 m high with rechargeable LED candles: the glow of candlelight with no flame in a timber building'});
  }
  /* ---------- Trestle tea table, 1.8 x 0.7 m ---------- */
  {
    const m = make('tea_table'), H = .76, L = 1.8, D = .7, y = H + .001;
    for (let i = 0; i < 4; i++) m.board('oak', [L, .035, D / 4 - .004], [0, H - .018, -D / 2 + D / 4 * (i + .5)], [0, 0, 0], {ch: .005});
    for (const x of [-.62, .62]) trestle(m, x, H - .035, D);
    m.board('skin_canvas.cream', [1.5, .006, .42], [0, y + .003, 0], [0, 0, 0], {ch: .002, tint: 1});   // runner
    // hot water urn
    m.cyl('inox', .14, .14, .36, [-.62, y + .22, -.05], undefined, 20); m.cyl('iron', .15, .15, .04, [-.62, y + .02, -.05], undefined, 20); m.add('inox', new THREE.SphereGeometry(.14, 16, 6, 0, TAU, 0, 1.2), [-.62, y + .4, -.05], undefined, [1, .35, 1]); m.cyl('iron', .02, .02, .03, [-.62, y + .46, -.05], undefined, 8);
    m.cyl('iron', .012, .012, .07, [-.62, y + .1, .11], [90, 0, 0], 6); m.box('iron', [.015, .05, .02], [-.62, y + .13, .14]); for (const s of [-1, 1]) m.box('iron', [.02, .07, .04], [-.62 + s * .15, y + .3, -.05]);
    // glass water dispenser on a crate, with mint and lemon
    m.box('timber3', [.3, .14, .26], [.62, y + .07, -.06]); m.cyl('jar', .12, .12, .3, [.62, y + .29, -.06], undefined, 18); m.cyl('water', .112, .112, .22, [.62, y + .255, -.06], undefined, 16); m.cyl('inox', .125, .125, .025, [.62, y + .45, -.06], undefined, 18); m.cyl('inox', .01, .01, .05, [.62, y + .17, .07], [90, 0, 0], 6);
    // enamel mugs on a board, tins of tea, honey, a jug of spoons and a small plant
    m.board('oak2', [.46, .016, .3], [-.12, y + .014, .0], [0, 4, 0], {ch: .004}); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) mug(m, -.28 + i * .105, y + .022, -.06 + j * .11, (i + j) % 3 ? 'enamel' : 'enamel2');
    [['paint.3', .2], ['paint.2', .31], ['paint.0', .42]].forEach(([c, x], i) => { m.cyl(c, .045, .045, .12 + i * .012, [x, y + .066 + i * .006, -.2], undefined, 12); m.cyl('inox', .047, .047, .012, [x, y + .13 + i * .012, -.2], undefined, 12); });
    m.cyl('jar', .035, .035, .09, [.26, y + .05, .08], undefined, 10); m.cyl('brass', .03, .03, .06, [.26, y + .04, .08], undefined, 8); m.cyl('enamel', .04, .034, .1, [.38, y + .056, .1], undefined, 10); for (let i = 0; i < 5; i++) m.rod('inox', .003, [.38, y + .06, .1], [.38 + (m.rand() - .5) * .05, y + .2, .1 + (m.rand() - .5) * .05], 3);
    pot(m, 'clay', -.3, y + .006, -.24, .05, .09); bush(m, [-.3, y + .09, -.24], {stems: 6, h: .16, spread: .1, leaf: .06, per: 3});
    // spare mugs and a washing-up bowl in crates underneath, and the sign
    for (const x of [-.25, .28]) { for (const s of [-1, 1]) { m.box('timber', [.44, .2, .014], [x, .11, s * .15]); m.box('timber3', [.014, .2, .3], [x + s * .22, .11, 0]); } m.box('timber2', [.44, .014, .3], [x, .017, 0]); }
    for (let i = 0; i < 3; i++) mug(m, -.38 + i * .12, .03, 0); m.add('enamel', new THREE.CylinderGeometry(.17, .13, .12, 16, 1, true), [.28, .1, 0]);
    m.board('oak2', [.44, .18, .014], [0, H - .17, D / 2 + .012], [0, 0, 0], {ch: .003}); face(m, 'face.sign', 'tex/sign_tea.jpg', .4, .14, [0, H - .17, D / 2 + .0205]);
    for (const s of [-1, 1]) m.rod('jute', .004, [s * .18, H - .08, D / 2 + .012], [s * .18, H - .02, D / 2 - .004], 3);
    await save(m, {n: 'Tea table', s: '1.8 × 0.7 m', facing: 'Long side along X; guests help themselves from +Z (the sign side). Origin: floor, centre.', spec: 'Folding trestle table, 1.8 x 0.7 m, 0.76 m high, with a 10 L hot water urn, a glass water dispenser, enamel mugs, tins of tea and crates of spares underneath. The urn needs a 13 A socket.'});
  }
  /* ---------- Robe and towel rail, 1.5 m ---------- */
  {
    const m = make('robe_rail'), T = 1.62;
    for (const x of [-.72, .72]) { for (const s of [-1, 1]) m.beam('oak', .04, .028, [x, 0, s * .24], [x, T + .03, s * .015]); m.box('oak2', [.028, .04, .32], [x, .22, 0]); }
    m.rod('copper', .014, [-.76, T, 0], [.76, T, 0], 10);
    for (let i = 0; i < 6; i++) m.box('oak2', [1.44, .016, .045], [0, .24, -.13 + i * .052]);
    ['oat', 'sage', 'cream', 'rust', 'oat', 'ink'].forEach((c, i) => robe(m, 'skin_canvas.' + c, -.55 + i * .21, T - .012, 0, 90 + (m.rand() - .5) * 16));
    for (let i = 0; i < 5; i++) towelRoll(m, i % 2 ? 'skin_canvas.cream' : 'skin_canvas.sage', [-.62 + i * .13, .31, -.14], [-.62 + i * .13, .31, .14]); for (let i = 0; i < 4; i++) towelRoll(m, 'skin_canvas.oat', [-.555 + i * .13, .415, -.14], [-.555 + i * .13, .415, .14]);
    basket(m, .42, .25, 0, .15, .22);
    await save(m, {n: 'Robe and towel rail', s: '1.5 × 0.5 m', facing: LONG, spec: 'Freestanding timber rail, 1.5 m long and 1.65 m high, with six robes on hangers, rolled towels on the shelf and a basket for used ones'});
  }
  /* ---------- Crate shelves, 1.2 x 0.35 x 1.2 m ---------- */
  {
    const m = make('crate_shelf'), cw = .6, ch = .4, cd = .34;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
      const x = -cw / 2 + i * cw + (j === 1 ? .0 : (i ? .012 : -.012)), y = j * ch;
      for (const s of [-1, 1]) { m.box('timber', [.016, ch - .006, cd], [x + s * (cw / 2 - .01), y + ch / 2, 0]); for (const k of [0, 1, 2]) m.box(['timber3', 'timber', 'timber2'][(k + i + j) % 3], [cw - .01, .016, cd / 3 - .012], [x, y + ch / 2 + s * (ch / 2 - .011), -cd / 3 + k * cd / 3]); }
      for (const k of [0, 1, 2]) m.box('timber2', [cw - .03, ch / 3 - .02, .012], [x, y + ch / 6 + k * ch / 3, -cd / 2 + .008]);
    }
    const fy = j => j * ch + .022;
    books(m, -.56, -.2, fy(2), -.02); pot(m, 'clay', -.1, fy(2), 0, .05, .1); bush(m, [-.1, fy(2) + .1, 0], {stems: 6, h: .2, spread: .1, leaf: .07, per: 3});
    books(m, .06, .4, fy(2), -.02); lantern(m, .49, fy(2), .02, .1, .16);
    for (let i = 0; i < 3; i++) m.board('paint.' + [0, 2, 3][i], [.34, .045, .24], [-.32, fy(1) + .024 + i * .047, 0], [0, (m.rand() - .5) * 10, 0], {ch: .004});   // board games
    basket(m, .3, fy(1), 0, .14, .2); for (let i = 0; i < 3; i++) towelRoll(m, 'skin_canvas.' + ['rust', 'oat', 'sage'][i], [.2 + i * .1, fy(1) + .16, -.08], [.24 + i * .08, fy(1) + .34, .06], .05);
    books(m, -.56, -.1, fy(0), -.02); for (let i = 0; i < 4; i++) m.board('paint.' + (i + 4), [.2, .03, .26], [.3, fy(0) + .016 + i * .031, 0], [0, (m.rand() - .5) * 20, 0], {ch: .003});
    pot(m, 'clay', -.3, 1.2, 0, .08, .13); trail(m, [-.3, 1.33, 0], .1, 9, .5); candleJar(m, .15, 1.2, .03); candleJar(m, .28, 1.2, -.04, .032, .08);
    m.board('paint.6', [.3, .22, .012], [.4, 1.31, -.13], [-10, 0, 0], {ch: .002});
    await save(m, {n: 'Crate shelves', s: '1.2 × 0.35 m', facing: WALL, spec: 'Six apple crates stacked two wide and three high (1.2 x 1.2 m): books, board games, blankets, a lantern and plants'});
  }
  /* ---------- Big pot plants in baskets (two kinds in turn) ---------- */
  {
    const m = make('plant_pot');
    basket(m, 0, 0, 0, .2, .3); m.cyl('soil', .21, .21, .02, [0, .27, 0], undefined, 12); m.mat('soil', {color: 0x35291f, roughness: 1});
    for (const [dx, dz, h] of [[0, 0, 1.25], [.06, .03, .95], [-.05, .05, .7]]) { m.rod('bark', .012, [dx, .27, dz], [dx * 2.2, h, dz * 2.2], 6);
      for (let i = 0; i < h / .11; i++) { const a = i * 2.4 + dx * 9, y = .42 + i * .11, l = .2 + m.rand() * .08; if (y > h + .05) break; m.add(i % 3 ? 'leaf' : 'leaf2', new THREE.SphereGeometry(.5, 8, 5), [dx * 2.2 * y / h + Math.cos(a) * l * .5, y + .03, dz * 2.2 * y / h + Math.sin(a) * l * .5], [0, -a * 57.3, 24 - m.rand() * 30], [l, .014, l * .62], {tint: .8 + m.rand() * .4}); } }
    await save(m, {n: 'Pot plant, large', s: '0.6 m across, to 1.3 m', facing: ROUND, spec: 'Large house plant in a woven basket, about 1.3 m tall. Two kinds in turn: a rubber plant and a fern. Shade-tolerant, since the shed has only rooflights.'});
    const f = make('plant_fern'); f.mat('soil', {color: 0x35291f, roughness: 1});
    basket(f, 0, 0, 0, .19, .26); f.cyl('soil', .2, .2, .02, [0, .23, 0], undefined, 12);
    const q = []; for (let s = 0; s < 22; s++) { const a = s / 22 * TAU + f.rand() * .3, L = .45 + f.rand() * .3, up = .35 + f.rand() * .35, n = 9; let prev = null;
      for (let i = 0; i <= n; i++) { const u = i / n, r = L * u, y = .25 + up * Math.sin(u * 2.1) * 1.0 - .12 * u * u, w = .075 * Math.sin(Math.max(.05, u) * Math.PI) ** .6 + .008, c = [Math.cos(a) * r, y, Math.sin(a) * r], t = [-Math.sin(a) * w, Math.cos(a) * w];
        if (prev) q.push({p: [[prev.c[0] - prev.t[0], prev.c[1] - .012, prev.c[2] - prev.t[1]], [prev.c[0] + prev.t[0], prev.c[1] - .012, prev.c[2] + prev.t[1]], [c[0] + t[0], c[1] - .012, c[2] + t[1]], [c[0] - t[0], c[1] - .012, c[2] - t[1]]], uv: [[0, 0], [.02, 0], [.02, .02], [0, .02]], t: .7 + f.rand() * .5, k: s}); prev = {c, t}; } }
    f.quads('leaf.flat', q.filter(e => e.k % 2)); f.quads('leaf2.flat', q.filter(e => !(e.k % 2)));
    await save(f, {into: 'plant_pot'});
  }
  /* ---------- Welcome chalkboard, A-frame ---------- */
  {
    const m = make('welcome_board'), a = 13, h = .95;
    for (const s of [-1, 1]) { const rot = [-s * a, s > 0 ? 0 : 180, 0], z = s * .13, at = (x, y) => [x, y * Math.cos(a / 57.3), z + s * (h / 2 - y) * Math.sin(a / 57.3)];
      for (const x of [-.3, .3]) m.box('oak', [.04, h + .08, .025], at(x, h / 2), [-s * a, 0, 0]); m.box('oak', [.64, .04, .025], at(0, h), [-s * a, 0, 0]); m.box('oak', [.56, .04, .025], at(0, .12), [-s * a, 0, 0]);
      m.box('iron', [.56, .82, .012], at(0, .55), [-s * a, 0, 0]); face(m, 'face.board', 'tex/board_welcome.jpg', .55, .81, [0, .55 * Math.cos(a / 57.3), z + s * (h / 2 - .55) * Math.sin(a / 57.3) + s * .008], rot); }
    await save(m, {n: 'Welcome chalkboard', s: '0.65 × 0.5 m', facing: 'Lettered on both faces, +Z and -Z. Origin: floor, centre.', spec: 'Folding A-frame chalkboard, 0.95 m high. Wording is a placeholder.'});
  }
  /* ---------- Rugs ---------- */
  { const m = make('rug_kilim'); rug(m, 'tex/rug_kilim.jpg', 3, 2); await save(m, {n: 'Kilim rug', s: '3 × 2 m', facing: '3 m along X, 2 m along Z. Origin: floor, centre.', spec: 'Flat-woven wool kilim, 3 x 2 m, terracotta, ochre and blue. Pattern drawn for this model.'}); }
  { const m = make('rug_berber'); rug(m, 'tex/rug_berber.jpg', 2.4, 1.7); await save(m, {n: 'Wool rug, cream', s: '2.4 × 1.7 m', facing: '2.4 m along X, 1.7 m along Z. Origin: floor, centre.', spec: 'Undyed wool rug with a dark lattice, 2.4 x 1.7 m. Pattern drawn for this model.'}); }
  /* ---------- Bunting, 4 m run ---------- */
  {
    const m = make('bunting'), L = 4, top = 2.38, sag = .16, y = x => top - sag * (1 - (2 * x / L) ** 2), n = 16, q = {};
    for (let i = 0; i < 24; i++) { const a = -L / 2 + L * i / 24, b = a + L / 24; m.rod('jute', .004, [a, y(a), 0], [b, y(b), 0], 3); }
    for (let i = 0; i < n; i++) { const x = -L / 2 + L * (i + .5) / n, w = .1, c = ['rust', 'cream', 'sage', 'ochre', 'ink', 'oat'][i % 6], yy = y(x), sw = (m.rand() - .5) * .04;
      (q[c] ??= []).push({p: [[x - w, y(x - w), 0], [x + w, y(x + w), 0], [x + sw * .2, yy - .24, sw], [x + sw * .2, yy - .24, sw]], uv: [[0, 0], [.2, 0], [.1, .24], [.1, .24]], t: .9 + m.rand() * .2}); }
    for (const [c, l] of Object.entries(q)) m.quads(`skin_canvas.${c}.flat`, l);
    await save(m, {n: 'Bunting, 4 m', s: '4 m run', facing: 'Run along X, ends 2.4 m up. Origin: floor below the middle of the run.', spec: '4 m of cotton bunting, 16 flags, tied to the wall rail or the frames 2.4 m up'});
  }
  /* ---------- Boot bench, 1.2 m ---------- */
  {
    const m = make('shoe_bench'), L = 1.2, D = .38, H = .44;
    for (const x of [-1, 1]) { m.box('oak2', [.04, H - .03, D - .04], [x * (L / 2 - .04), (H - .03) / 2, 0]); }
    for (let i = 0; i < 3; i++) m.board('oak', [L, .03, D / 3 - .004], [0, H - .015, -D / 2 + D / 3 * (i + .5)], [0, 0, 0], {ch: .005}); for (let i = 0; i < 5; i++) m.box('oak2', [L - .1, .016, .04], [0, .14, -.14 + i * .07]);
    pillow(m, 'skin_canvas.oat', [.7, .07, D - .04], [-.2, H + .03, 0], [0, 0, 0], 1);
    const boot = (x, z, c, tall) => { m.board(c, [.1, .06, .27], [x, .18, z], [0, (m.rand() - .5) * 8, 0], {ch: .02, tint: 1}); if (tall) m.board(c, [.09, .14, .1], [x, .26, z - .08], [0, 0, 0], {ch: .02, tint: .9}); };
    m.mat('boot.a', {color: 0x4a3524, roughness: .7, metalness: .3}); m.mat('boot.b', {color: 0x2c3a30, roughness: .6, metalness: .3}); m.mat('boot.c', {color: 0x8d8478, roughness: .9, metalness: .3});
    [[-.42, 'boot.a', 1], [-.3, 'boot.a', 1], [-.1, 'boot.c', 0], [.02, 'boot.c', 0], [.2, 'boot.b', 1], [.32, 'boot.b', 1]].forEach(([x, c, t]) => boot(x, .02, c, t));
    await save(m, {n: 'Boot bench', s: '1.2 × 0.38 m', facing: LONG, spec: 'Timber bench 1.2 m long, 0.44 m high, with a slatted rack for boots and shoes underneath'});
  }
  /* ---------- Basket of blankets ---------- */
  {
    const m = make('blanket_basket'); basket(m, 0, 0, 0, .24, .4, 1.12);
    [['rust', 0, 8], ['oat', 72, -6], ['sage', 144, 10], ['ink', 216, -8], ['ochre', 288, 5]].forEach(([c, a, t]) => { const r = .12, x = Math.cos(a / 57.3) * r, z = Math.sin(a / 57.3) * r; towelRoll(m, 'skin_canvas.' + c, [x, .1, z], [x * 1.35 + t * .004, .56 + m.rand() * .08, z * 1.35], .085); });
    await save(m, {n: 'Basket of blankets', s: '0.55 m across', facing: ROUND, spec: 'Woven basket 0.55 m across with five rolled wool blankets to borrow'});
  }
  /* ---------- Leaning mirror ---------- */
  {
    const m = make('mirror_stand'), a = 8, w = .52, h = 1.65, at = y => [0, y * Math.cos(a / 57.3), -.1 + (h - y) * Math.sin(a / 57.3) - .11];
    for (const x of [-1, 1]) m.box('oak', [.04, h, .03], [x * (w / 2 - .02), ...at(h / 2).slice(1)], [a, 0, 0]); for (const y of [.02, h - .02]) m.box('oak', [w, .04, .03], at(y), [a, 0, 0]);
    m.add('mirror', new THREE.BoxGeometry(w - .07, h - .07, .006), [0, at(h / 2)[1], at(h / 2)[2] + .008], [a, 0, 0]);
    await save(m, {n: 'Leaning mirror', s: '0.52 × 1.65 m', facing: WALL, spec: 'Full-length mirror in a timber frame, 0.52 x 1.65 m, leaning on the wall'});
  }

  /* ================= Vision: settled and rustic ================= */
  /* ---------- Built-in banquette, 3.0 x 0.62 m, seat 0.45 m ---------- */
  {
    const m = make('banquette'), L = 3, D = .62, S = .38, B = 1.08, K = ['timber', 'timber2', 'timber3', 'oak2', 'timber3', 'stain2'];
    let u = -L / 2; while (u < L / 2 - .02) { const s = Math.min(L / 2 - u, .09 + m.rand() * .09); m.box(K[Math.floor(m.rand() * K.length)], [s - .005, S - .02, .022], [u + s / 2, (S - .02) / 2 + .02, D / 2 - .012]); u += s; }
    u = -L / 2; while (u < L / 2 - .02) { const s = Math.min(L / 2 - u, .1 + m.rand() * .1); m.box(K[Math.floor(m.rand() * K.length)], [s - .005, B - .04 - m.rand() * .0, .022], [u + s / 2, B / 2, -D / 2 + .012]); u += s; }
    for (const x of [-1, 1]) { m.box('timber2', [.03, S, D - .03], [x * (L / 2 - .015), S / 2, 0]); m.board('oak', [.045, .22, D - .1], [x * (L / 2 - .022), S + .17, -.03], [0, 0, 0], {ch: .01}); }
    for (let i = 0; i < 3; i++) m.board('oak', [L, .035, (D - .03) / 3 - .004], [0, S + .018, -D / 2 + .03 + (D - .03) / 3 * (i + .5)], [0, 0, 0], {ch: .006, seg: .75});
    m.board('oak', [L, .03, .13], [0, B + .012, -D / 2 + .06], [0, 0, 0], {ch: .006, seg: .75});
    m.add('black', new THREE.BoxGeometry(L - .08, S - .06, D - .08), [0, S / 2, -.01], undefined, undefined, {noAO: true});
    for (let i = 0; i < 3; i++) { pillow(m, 'skin_canvas.oat', [.97, .1, D - .14], [-1 + i, S + .075, .04], [0, 0, 0], 1); pillow(m, i % 2 ? 'skin_canvas.sage' : 'skin_canvas.oat', [.95, .16, .42], [-1 + i, S + .36, -D / 2 + .13], [80, 0, 0], 1); }
    fleece(m, [.62, .9], [-.95, S + .2, -.03], [38, 0, 0]); fleece(m, [.6, .7], [.75, S + .13, .06], [0, 20, 0]);
    scatter(m, 0, .4, [-.28, S + .27, -.1], [58, 12, 0]); scatter(m, 3, .36, [.22, S + .26, -.08], [54, -14, 4]); scatter(m, 2, .4, [1.25, S + .27, -.1], [60, -8, 0]); scatter(m, 5, .34, [-1.32, S + .25, -.02], [50, 30, 0]);
    candleJar(m, -1.1, B + .027, -D / 2 + .06); candleJar(m, -.95, B + .027, -D / 2 + .07, .03, .07); candleJar(m, 1.2, B + .027, -D / 2 + .06);
    pot(m, 'clay', .2, B + .027, -D / 2 + .06, .05, .09); bush(m, [.2, B + .11, -D / 2 + .06], {stems: 7, h: .2, spread: .12, leaf: .07, per: 3});
    await save(m, {n: 'Built-in banquette', s: '3.0 × 0.62 m', facing: SEAT, spec: 'Fixed bench of reclaimed boards against the wall, 3 m long, seat 0.45 m high with a boarded back to 1.1 m, wool seat pads, cushions and sheepskins. Seats 5 to 6, with storage under the lifting seat.'});
  }
  /* ---------- Long oak table, 2.4 x 0.85 m ---------- */
  {
    const m = make('long_table'), L = 2.4, D = .85, H = .75, y = H;
    const w = [.2, .23, .19, .22]; let z = -D / 2; w.forEach((b, i) => { m.board(i % 2 ? 'oak2' : 'oak', [L - m.rand() * .04, .05, b - .004], [(m.rand() - .5) * .02, H - .025, z + b / 2], [0, 0, 0], {ch: .008, seg: .6}); z += b; });
    for (const x of [-.85, .85]) { for (const s of [-1, 1]) m.beam('oak2', .09, .07, [x, 0, s * (D / 2 - .06)], [x, H - .05, s * (D / 2 - .24)]); m.box('oak2', [.07, .09, D - .4], [x, H - .095, 0]); }
    m.box('oak2', [1.76, .09, .05], [0, .3, 0]);
    m.board('skin_canvas.oat', [1.7, .005, .32], [0, y + .003, 0], [0, 0, 0], {ch: .002, tint: 1});
    // teapot, cups, a jar of dried stems, candles, books and a bowl of apples
    m.add('enamel2', lathe([[0, 0], [.07, 0], [.095, .05], [.085, .11], [.04, .13], [0, .13]], 14), [-.25, y + .006, .02], [-90, 0, 0]); m.add('enamel2', new THREE.TorusGeometry(.045, .008, 4, 10, Math.PI), [-.34, y + .07, .02], [0, 0, 90]); m.beam('enamel2', .022, .022, [-.17, y + .06, .02], [-.1, y + .11, .02]); m.cyl('enamel2', .012, .012, .02, [-.25, y + .145, .02], undefined, 6);
    for (const [x, z2] of [[-.52, -.1], [-.02, .14], [-.45, .16], [.02, -.12]]) { m.cyl('enamel', .042, .03, .06, [x, y + .036, z2], undefined, 10); m.cyl('enamel', .06, .06, .008, [x, y + .008, z2], undefined, 12); m.cyl('tea', .036, .036, .004, [x, y + .06, z2], undefined, 8); }
    m.cyl('jar', .06, .05, .2, [.42, y + .106, 0], undefined, 12); { const q = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, l = .3 + m.rand() * .25, lean = .05 + m.rand() * .12, b = [.42, y + .12, 0], t = [.42 + Math.cos(a) * lean, y + .12 + l, Math.sin(a) * lean]; m.rod('straw.flat', .003, b, t, 3); q.push({p: [[t[0] - .012, t[1], t[2]], [t[0] + .012, t[1], t[2]], [t[0], t[1] + .07, t[2] + .01], [t[0], t[1] + .07, t[2] + .01]], uv: [[0, 0], [.02, 0], [.01, .07], [.01, .07]]}); } m.quads('straw.flat', q); }
    candleJar(m, .7, y + .006, .08); candleJar(m, .8, y + .006, -.05, .032, .08); candleJar(m, -.78, y + .006, -.04);
    m.board('paint.1', [.2, .03, .15], [.95, y + .016, .12], [0, 20, 0], {ch: .003}); m.board('paint.5', [.18, .025, .13], [.95, y + .044, .12], [0, -8, 0], {ch: .003});
    m.add('oak', lathe([[0, 0], [.07, 0], [.14, .06], [.13, .06], [.065, .012], [0, .012]], 16), [-.92, y, .1], [-90, 0, 0]); m.mat('apple', {color: 0x9a3a2c, roughness: .5, metalness: .3}); m.mat('apple2', {color: 0x9aa050, roughness: .5, metalness: .3}); for (let i = 0; i < 5; i++) m.add(i % 2 ? 'apple' : 'apple2', new THREE.SphereGeometry(.036, 8, 6), [-.92 + Math.cos(i * 1.26) * .055, y + .05 + (i === 4 ? .04 : 0), .1 + Math.sin(i * 1.26) * .055 * (i === 4 ? 0 : 1)]);
    await save(m, {n: 'Long oak table', s: '2.4 × 0.85 m', facing: LONG, spec: 'Communal table of four thick oak boards on trestle legs, 2.4 x 0.85 m, 0.75 m high. Seats 8 with a bench each side.'});
  }
  /* ---------- Stool ---------- */
  {
    const m = make('stool'); m.cyl('oak', .17, .16, .04, [0, .65, 0], undefined, 18);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; m.rod('oak2', .02, [Math.cos(a) * .21, 0, Math.sin(a) * .21], [Math.cos(a) * .1, .64, Math.sin(a) * .1], 8); }
    m.add('iron', new THREE.TorusGeometry(.165, .008, 4, 16), [0, .24, 0], [90, 0, 0]);
    await save(m, {n: 'Stool', s: '0.65 m high', facing: ROUND, spec: 'Three-legged turned timber stool, seat 0.34 m across and 0.67 m high, with a steel foot ring'});
  }
  /* ---------- Tea bar, 2.0 x 0.65 m, counter 1.0 m ---------- */
  {
    const m = make('tea_bar'), L = 2.0, D = .65, H = 1.0, K = ['timber', 'timber2', 'timber3', 'oak2', 'stain2', 'timber'], y = H + .026;
    let u = -L / 2 + .02; while (u < L / 2 - .04) { const s = Math.min(L / 2 - .02 - u, .08 + m.rand() * .1); m.box(K[Math.floor(m.rand() * K.length)], [s - .005, H - .08, .024], [u + s / 2, .04 + (H - .08) / 2, D / 2 - .1]); u += s; }
    for (const x of [-1, 1]) { let v = -D / 2 + .03; while (v < D / 2 - .1) { const s = Math.min(D / 2 - .09 - v, .09 + m.rand() * .08); m.box(K[Math.floor(m.rand() * K.length)], [.024, H - .08, s - .005], [x * (L / 2 - .03), .04 + (H - .08) / 2, v + s / 2]); v += s; } }
    m.add('black', new THREE.BoxGeometry(L - .1, H - .1, .01), [0, H / 2, D / 2 - .12], undefined, undefined, {noAO: true});
    for (let i = 0; i < 3; i++) m.board(i % 2 ? 'oak2' : 'oak', [L + .08, .05, D / 3 - .004], [0, H, -D / 2 + D / 3 * (i + .5)], [0, 0, 0], {ch: .008, seg: .6});
    m.box('iron', [L - .1, .03, .03], [0, .22, D / 2 - .03]); for (const x of [-.9, 0, .9]) m.box('iron', [.03, .03, .1], [x, .22, D / 2 - .075]);   // foot rail
    for (const h2 of [.2, .58]) m.box('oak2', [L - .1, .025, D - .2], [0, h2, -.08]);
    // copper urn, stacked mugs, jars of loose tea, a cake under a dome, a plant and a jug of water
    m.add('copper', lathe([[0, 0], [.12, 0], [.15, .1], [.15, .3], [.1, .4], [.03, .42], [0, .42]], 18), [-.68, y, -.05], [-90, 0, 0]); m.cyl('brass', .012, .012, .08, [-.68, y + .12, .11], [90, 0, 0], 6); m.box('brass', [.014, .05, .02], [-.68, y + .15, .15]); m.cyl('brass', .02, .02, .03, [-.68, y + .43, -.05], undefined, 8);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + (i % 2); j++) mug(m, -.38 + i * .1, y + j * .07, -.14, (i + j) % 2 ? 'enamel' : 'enamel2');
    for (let i = 0; i < 4; i++) { const x = .0 + i * .13; m.cyl('jar', .05, .05, .16, [x, y + .08, -.16], undefined, 12); m.cyl(i % 2 ? 'tea' : 'leaf', .044, .044, .1 + i * .01, [x, y + .055, -.16], undefined, 10); m.cyl('oak2', .045, .04, .025, [x, y + .17, -.16], undefined, 10); }
    m.cyl('oak', .16, .16, .02, [.72, y + .01, -.02], undefined, 20); m.mat('cake', {color: 0xb98a4e, roughness: .9, metalness: .3}); m.cyl('cake', .11, .11, .07, [.72, y + .055, -.02], undefined, 18); m.add('jar', new THREE.SphereGeometry(.15, 16, 8, 0, TAU, 0, 1.5708), [.72, y + .02, -.02], undefined, [1, .9, 1]); m.add('brass', new THREE.SphereGeometry(.014, 6, 5), [.72, y + .165, -.02]);
    pot(m, 'clay', .46, y, .12, .045, .08); bush(m, [.46, y + .08, .12], {stems: 6, h: .16, spread: .09, leaf: .06, per: 3});
    m.cyl('jar', .05, .06, .2, [-.3, y + .1, .1], undefined, 12); m.cyl('water', .046, .054, .13, [-.3, y + .07, .1], undefined, 10);
    m.board('oak2', [.46, .19, .016], [0, .68, D / 2 - .08], [0, 0, 0], {ch: .003}); face(m, 'face.sign', 'tex/sign_tea.jpg', .4, .14, [0, .68, D / 2 - .0705]);
    // behind: crates of mugs and a compost caddy on the shelves
    for (const x of [-.6, .1]) m.box('timber3', [.5, .22, .3], [x, .72, -.1]); m.cyl('enamel2', .1, .09, .22, [.7, .32, -.1], undefined, 12);
    await save(m, {n: 'Tea bar', s: '2.0 × 0.65 m', facing: 'Long side along X; guests stand at +Z, the host works at -Z. Origin: floor, centre.', spec: 'Serving counter of reclaimed boards with a thick oak top, 2.0 x 0.65 m and 1.0 m high: copper hot water urn, jars of loose tea, mugs, water and cake. Stools go on the guest side.'});
  }
  /* ---------- Bookcase, 1.8 x 0.35 x 2.0 m ---------- */
  {
    const m = make('bookcase'), L = 1.8, D = .35, H = 2.0, ys = [.08, .5, .9, 1.28, 1.64];
    for (const x of [-L / 2 + .02, -.3, .3, L / 2 - .02]) m.board('oak2', [.04, H, D], [x, H / 2, 0], [0, 0, 0], {ch: .005, seg: .7}); for (const yy of [...ys, H - .02]) m.board('oak', [L - .04, .035, D], [0, yy, 0], [0, 0, 0], {ch: .005, seg: .7});
    for (let i = 0; i < 14; i++) m.box(['timber', 'timber2', 'timber3'][i % 3], [L / 14 - .004, H - .1, .012], [-L / 2 + L / 14 * (i + .5), H / 2 + .03, -D / 2 + .008]);
    const bay = [[-.86, -.34], [-.26, .26], [.34, .86]], top = i => ys[i] + .018;
    ys.forEach((_, r) => bay.forEach(([a, b], c) => { const k = (r * 3 + c * 5) % 7, yy = top(r);
      if (r === 0) { if (c !== 1) basket(m, (a + b) / 2, yy, 0, .17, .28, 1.08); else { for (let i = 0; i < 3; i++) towelRoll(m, 'skin_canvas.' + ['oat', 'rust', 'sage'][i], [a + .1 + i * .15, yy + .08, -.12], [a + .1 + i * .15, yy + .08, .13], .075); for (let i = 0; i < 2; i++) towelRoll(m, 'skin_canvas.' + ['ink', 'cream'][i], [a + .175 + i * .15, yy + .21, -.12], [a + .175 + i * .15, yy + .21, .13], .075); } }
      else if (k < 3) books(m, a + .02, b - .02, yy, -.02);
      else if (k === 3) { books(m, a + .02, a + .3, yy, -.02); pot(m, 'clay', b - .12, yy, 0, .05, .09); bush(m, [b - .12, yy + .09, 0], {stems: 6, h: .17, spread: .09, leaf: .06, per: 3}); }
      else if (k === 4) { for (let i = 0; i < 4; i++) m.board('paint.' + (i + r), [.24, .035, .2], [a + .16, yy + .018 + i * .036, 0], [0, (m.rand() - .5) * 16, 0], {ch: .003}); lantern(m, b - .12, yy, .02, .11, .18); }
      else if (k === 5) { for (let i = 0; i < 3; i++) { m.cyl('jar', .05, .05, .15, [a + .1 + i * .13, yy + .075, 0], undefined, 10); m.cyl(i % 2 ? 'tea' : 'straw.flat', .044, .044, .09, [a + .1 + i * .13, yy + .05, 0], undefined, 8); } books(m, b - .16, b - .02, yy, -.02); }
      else { pot(m, 'clay', (a + b) / 2, yy, 0, .07, .11); trail(m, [(a + b) / 2, yy + .12, .02], .08, 8, .34); }
    }));
    pot(m, 'clay', -.55, H, 0, .08, .13); trail(m, [-.55, H + .13, .03], .09, 10, .6); basket(m, .5, H, 0, .15, .2);
    await save(m, {n: 'Bookcase', s: '1.8 × 0.35 m', facing: WALL, spec: 'Oak bookcase, 1.8 m wide, 2.0 m high: nature books and field guides, blankets, baskets, jars and trailing plants'});
  }
  /* ---------- Woven pendant lamp ---------- */
  {
    const m = make('pendant_lamp'), y0 = 1.98, top = 2.62;
    m.add('jute', new THREE.LatheGeometry([[.3, 0], [.29, .05], [.24, .14], [.15, .22], [.05, .26]].map(p => new V2(...p)), 22), [0, y0, 0]); m.mats.get('skin_jute').doubleSide = true;
    for (const [r, yy] of [[.3, 0], [.265, .1], [.19, .19]]) m.add('jute2', new THREE.TorusGeometry(r + .004, .007, 4, 22), [0, y0 + yy, 0], [90, 0, 0]);
    m.rod('iron', .005, [0, y0 + .24, 0], [0, top, 0], 4); m.cyl('brass', .025, .03, .06, [0, y0 + .2, 0], undefined, 8); m.add('glow_in', new THREE.SphereGeometry(.055, 10, 8), [0, y0 + .12, 0]); m.cyl('iron', .04, .04, .015, [0, top, 0], undefined, 8);
    await save(m, {n: 'Woven pendant lamp', s: '0.6 m shade', facing: 'Hangs with the shade 2.0 m above the floor and the flex to 2.6 m. Origin: floor below the lamp.', spec: 'Woven rattan or willow shade, 0.6 m across, on a flex from the roof timbers, warm LED bulb'});
  }
  /* ---------- Hanging plant ---------- */
  {
    const m = make('hanging_plant'), y0 = 2.0, top = 2.56;
    pot(m, 'clay', 0, y0, 0, .1, .15, 1.2); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; m.rod('jute', .005, [Math.cos(a) * .12, y0 + .14, Math.sin(a) * .12], [0, y0 + .5, 0], 3); m.rod('jute', .005, [Math.cos(a) * .1, y0, Math.sin(a) * .1], [Math.cos(a) * .12, y0 + .14, Math.sin(a) * .12], 3); } m.rod('jute', .005, [0, y0 + .5, 0], [0, top, 0], 3);
    trail(m, [0, y0 + .15, 0], .11, 14, .5); bush(m, [0, y0 + .14, 0], {stems: 8, h: .2, spread: .2, leaf: .08, per: 3, droop: .5});
    await save(m, {n: 'Hanging plant', s: '0.5 m across', facing: 'Hangs with the pot 2.0 m above the floor; strands fall to about 1.6 m, so keep it over furniture, not a walkway. Origin: floor below.', spec: 'Trailing plant (ivy or pothos) in a clay pot on a jute hanger from the roof timbers'});
  }
  /* ---------- Cubbies with baskets and a hanging bay, 1.8 x 0.42 x 1.8 m ---------- */
  {
    const m = make('lockers'), L = 1.8, D = .42, H = 1.8, xs = [-L / 2 + .02, -.5, -.1, .3, L / 2 - .02], ys = [.1, .5, .9, 1.3];
    for (const x of xs) m.board('oak2', [.035, H, D], [x, H / 2, 0], [0, 0, 0], {ch: .005, seg: .7}); m.board('oak', [L, .035, D + .02], [0, H, 0], [0, 0, 0], {ch: .006, seg: .7}); m.board('oak', [L, .035, D], [0, .1, 0], [0, 0, 0], {ch: .005, seg: .7});
    for (const yy of ys.slice(1)) m.board('oak', [1.2, .03, D], [-.3, yy, 0], [0, 0, 0], {ch: .005, seg: .7});
    for (let i = 0; i < 12; i++) m.box(['timber', 'timber2', 'timber3'][i % 3], [L / 12 - .004, H - .12, .012], [-L / 2 + L / 12 * (i + .5), H / 2 + .05, -D / 2 + .008]);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) { const x = -.7 + c * .4, yy = ys[r] + .018;
      if (r < 2 || (r === 2 && c !== 1)) basket(m, x, yy, .02, .13, .26, 1.1);
      else for (let i = 0; i < 3 + (c % 2); i++) m.board('skin_canvas.' + ['cream', 'sage', 'oat', 'cream'][(i + c) % 4], [.3, .045, .3], [x, yy + .024 + i * .047, 0], [0, (m.rand() - .5) * 6, 0], {ch: .016, tint: .95 + m.rand() * .1}); }
    m.rod('copper', .012, [.32, 1.66, 0], [L / 2 - .04, 1.66, 0], 8); ['oat', 'sage', 'cream'].forEach((c, i) => robe(m, 'skin_canvas.' + c, .42 + i * .17, 1.65, .02, 90 + (m.rand() - .5) * 14));
    m.board('iron', [.5, .02, .3], [.6, .13, .02], [0, 0, 0], {ch: .004, tint: 1});
    await save(m, {n: 'Cubbies and robe bay', s: '1.8 × 0.42 m', facing: WALL, spec: 'Oak cubby unit, 1.8 m wide and 1.8 m high: twelve cubbies with baskets for clothes and bags, folded towels, and a hanging bay for robes over a boot tray'});
  }
  /* ---------- Three framed botanical prints ---------- */
  {
    const m = make('wall_art'), y = 1.55, w = .34, h = .46;
    for (let k = 0; k < 3; k++) { const x = (k - 1) * .46, z = .02;
      for (const s of [-1, 1]) { m.box('oak', [.025, h + .05, .025], [x + s * (w / 2 + .012), y, z]); m.box('oak', [w + .05, .025, .025], [x, y + s * (h / 2 + .012), z]); }
      m.box('paper', [w, h, .008], [x, y, z - .006]); face(m, 'face.art', 'tex/prints_botanical.jpg', w - .02, h - .02, [x, y, z + .001], [0, 0, 0], [k / 3, (k + 1) / 3]); }
    await save(m, {n: 'Botanical prints, set of 3', s: '1.3 m wide', facing: 'Hangs on a wall at -Z with its middle 1.55 m up; faces +Z. Origin: floor below the middle.', spec: 'Three framed prints, each 0.34 x 0.46 m: fern, oak and reedmace. Drawn for this model; local artists\' work would go here.'});
  }
  return built;
}
