// Pop-up element models for the Kiva sauna site planner. Units: metres, Y up, origin on the ground at the
// centre of the footprint. Long axis along X; the "front" faces +X (vehicles, trailer) or +Z (seats, signs).
import {saunaBlue, SIZE as BLUE} from './sauna-blue.mjs';
import {saunaBlack, SIZE as BLACK} from './sauna-black.mjs';
import {foodModels} from './food.mjs';
import {ecoModels} from './eco.mjs';
import {interiorModels} from './interior.mjs';
import {communityModels} from './community.mjs';
import {RealModel} from './real.mjs';
import {Model, THREE, rand, roundedRect} from './kit.mjs';
import fs from 'node:fs';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const OUT = process.argv[2] || '../../models/popup';
fs.mkdirSync(OUT, {recursive: true});

function palette(m) {
  m.mat('timber', {color: 0x8c7056, roughness: .9});          // weathered softwood decking
  m.mat('timber2', {color: 0x7a604a, roughness: .9});
  m.mat('timber3', {color: 0x9a7c5e, roughness: .9});
  m.mat('oak', {color: 0xa8825a, roughness: .8});             // furniture
  m.mat('oak2', {color: 0x96714c, roughness: .8});
  m.mat('stain', {color: 0x3a2b21, roughness: .8});           // dark stained cladding
  m.mat('stain2', {color: 0x463428, roughness: .8});
  m.mat('steel', {color: 0xc2c8cc, roughness: .35, metalness: .35});
  m.mat('galv', {color: 0xb3babf, roughness: .5, metalness: .3});
  m.mat('black', {color: 0x1d1d1d, roughness: .7});
  m.mat('rubber', {color: 0x202020, roughness: .9});
  m.mat('roof', {color: 0x50565c, roughness: .55, metalness: .2});
  m.mat('glow', {color: 0xffc070, emissive: 0xffa040, emissiveStrength: 2, roughness: .3});
  m.mat('water', {color: 0x3d6f80, roughness: .05, metalness: .1, opacity: .85});
  m.mat('linen', {color: 0xd8d0be, roughness: 1, doubleSide: true});
  m.mat('glass', {color: 0x1a232b, roughness: .1, metalness: .3});
  m.mat('lightW', {color: 0xf4f4ee, emissive: 0xffffff, emissiveStrength: .4, roughness: .2});
  m.mat('lightR', {color: 0xa01818, emissive: 0x700000, emissiveStrength: .5, roughness: .3});
  m.mat('bark', {color: 0x5a4636, roughness: 1});
  m.mat('endgrain', {color: 0xc9a77a, roughness: .9});
  return m;
}
// Photoreal version of a model: timber and metal use the shared scanned textures, boxes become boards with softened
// edges, and save() bakes the shading in.
function real(name) {
  const m = palette(new RealModel(name));
  m.mat('skin_timber', {color: 0x9fadad, roughness: .88});
  m.mat('skin_furn', {color: 0xc2b58c, roughness: .7});
  m.mat('skin_stain', {color: 0x4d4a45, roughness: .8});
  m.mat('skin_galv', {color: 0xc4cacf, roughness: .42, metalness: .55});
  m.mat('skin_bark', {color: 0x56524c, roughness: 1}); m.mat('skin_endgrain', {color: 0xd5d7ae, roughness: .9});
  m.mat('skin_linen', {color: 0xf4ecdc, roughness: 1, doubleSide: true}); m.mat('skin_canvas', {color: 0xd8ccb4, roughness: 1}); m.mat('skin_jute', {color: 0xe0bf88, roughness: 1}); m.mat('skin_jute2', {color: 0xb08a58, roughness: 1});
  m.alias = {bark: ['skin_bark', 1], endgrain: ['skin_endgrain', 1], linen: ['skin_linen', 1], fabric: ['skin_canvas', 1], jute: ['skin_jute', 1], jute2: ['skin_jute2', 1], timber: ['skin_timber', 1], timber2: ['skin_timber', .84], timber3: ['skin_timber', 1.14], oak: ['skin_furn', 1], oak2: ['skin_furn', .86],
    stain: ['skin_stain', 1], stain2: ['skin_stain', 1.1], galv: ['skin_galv', 1]};
  return m;
}
const shade = (base, i) => [base, base + '2', base === 'timber' ? 'timber3' : base][i % 3];

const FACING = {
 "bikerack": "Stands run along X (bikes park along X, either side of each stand); the 3 stands are 1 m apart along Z. Origin: ground, centre.",
 "bike": "Long side along X, front wheel toward +X. Origin: ground, centre.",
 "sauna_blue": "Long side along X. Drawbar and hitch point +X; door, round windows and the lowered ramp/deck at -X. Origin: ground, middle of body + drawbar (the ramp adds its length beyond -X).",
 "sauna_black": "Long side along X. Drawbar and hitch point +X; sliding door and the lowered ramp/deck at -X. Origin: ground, middle of body + drawbar (the ramp adds its length beyond -X).",
 "trailer": "Long side along X. Drawbar and hitch point +X; rear door and steps at -X; lit side window on +Z. Origin: ground, middle of the 4.3 m overall length.",
 "plunge": "Long side along X. Step faces +Z. Origin: ground, centre of the tub.",
 "plunge_round": "Step on the +Z side. Origin: ground, centre of the tub.",
 "deck": "Square. Boards run along X. Top 0.15 m. Origin: ground, centre.",
 "boardwalk": "2.4 m along X, 1.2 m across Z; boards run across Z. Top 0.12 m. Origin: ground, centre.",
 "bench": "Long side along X. Origin: ground, centre.",
 "chair": "Seat faces +Z. Origin: ground, centre of the seat.",
 "lowtable": "Long side along X. Origin: ground, centre.",
 "festoon": "Run along X, posts at x = ±5 m. Origin: ground, midway between the posts.",
 "festoon_bay": "Run along X, hook points at x = ±1.5 m, 2.4 m up. Origin: ground below the middle of the span.",
 "sign": "Lettered face looks +Z. Origin: ground, between the posts.",
 "signpost": "Lettered face looks +Z. Origin: ground, at the post.",
 "infoboard": "Panel faces +Z, tilted back. Origin: ground, between the posts.",
 "changing": "Curtain (open side) faces +Z; bench on the back wall at -Z. Origin: ground, centre.",
 "changing_canvas": "Way in (a canvas flap) faces +Z; bench and hooks at -Z; canvas ends at +X and -X. Origin: ground, centre of the footprint.",
 "changing_area": "Curtain faces +Z; bench and hooks on the back wall at -Z; solid boarded ends at +X and -X. Origin: ground, centre of the footprint.",
 "changing3": "Row along X; curtains face +Z. Origin: ground, centre of the row.",
 "woodstore": "Open log face looks +Z; roof falls toward +Z. Origin: ground, centre.",
 "barrel": "Long side along X. Door and porch at +X. Origin: ground, centre.",
 "hottub": "Square. Step on the +Z side. Origin: ground, centre of the tub.",
 "shower": "Screens at -X and -Z; walk in from +X or +Z. Origin: ground, centre.",
 "firepit": "Round. Origin: ground, centre.",
 "table": "Long side along X, benches at +Z and -Z. Origin: ground, centre.",
 "planter": "Long side along X. Origin: ground, centre.",
 "steps": "Climb from +Z towards -Z (taller tread at -Z). Origin: ground, centre.",
 "beanbag": "Round. Origin: ground, centre.",
 "rug": "2.3 m along X, 1.6 m along Z. Origin: ground, centre.",
 "checkin_desk": "Guests stand at +Z, the host behind at -Z. Origin: ground, centre.",
 "barrel_sauna": "Long side along X. Door, porch and step at -X; half-moon window at +X. Origin: ground, centre of the barrel.",
 "hottub_wood": "Tub toward -X with its step at -X; stove and flue at +X. Origin: ground, 0.2 m from the tub's centre toward the stove.",
 "eco_stall_coffee": "Long side along X. Serving hatch faces +Z; door at -X; water butt behind at -Z. Origin: ground, centre of the walls.",
 "eco_stall_taco": "Long side along X. Serving hatch faces +Z; door at -X; water butt behind at -Z. Origin: ground, centre of the walls.",
 "snug": "Long side along X. Glazed door, windows and covered deck face +Z; side window at +X. Origin: ground, centre of the walls.",
 "compost_loo": "Doors and landing face +Z; the ramp runs along the +X side from behind. Origin: ground, centre of the walls.",
 "log_seat": "Round group. Origin: ground, centre.",
 "log_bench": "Long side along X. Origin: ground, centre.",
 "habitat_pile": "Logs lie along X. Origin: ground, centre.",
 "coffee_truck": "Long side along X, cab at +X. Serving hatch faces +Z. Origin: ground, centre of the truck without the open flap.",
 "taco_trailer": "Long side along X, drawbar at +X, door at -X. Serving hatch faces +Z. Origin: ground, middle of body + drawbar.",
 "parasol": "Round. Origin: ground, at the pole.",
 "menu_board": "Readable from +Z and -Z. Origin: ground, centre.",
 "bin": "Label faces +Z. Origin: ground, centre.",
 "cafe_set": "Round. Origin: ground, centre of the table.",
 "car": "Long side along X, bonnet +X. Origin: ground, centre.",
 "van": "Long side along X, bonnet +X. Origin: ground, centre."
};
const R = [], ONLY = process.argv[3]?.split(',');   // optional: rebuild just these keys, leaving the manifest alone
async function save(m, meta) {
  if (ONLY && !ONLY.includes(m.name)) return;
  if (m.real) m.bake({skip: [...m.parts.keys()].filter(k => /^(pane|sky|glow|water|face)|\.flat$/.test(k))});
  const b = m.bounds(), s = b.getSize(new THREE.Vector3());
  const bytes = await m.write(`${OUT}/${m.name}.glb`);
  if (meta.into) { // another shape for an item that is already in the list
    const r = R.find(x => x.key === meta.into); r.files ??= [r.file]; r.files.push(`${m.name}.glb`); r.kb = +(r.kb + bytes / 1024).toFixed(1);
  } else R.push({key: m.name, file: `${m.name}.glb`, n: meta.n, s: meta.s, size: [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)], spec: meta.spec, facing: meta.facing ?? FACING[m.name], replaces: meta.replaces || null, variants: meta.variants ? meta.variants.map(([n, c]) => ({n, color: '#' + c.toString(16).padStart(6, '0')})) : undefined, tris: m.stats(), kb: +(bytes / 1024).toFixed(1)});
  console.log(m.name, s.toArray().map(v => v.toFixed(2)).join(' x '), m.stats(), 'tris', (bytes / 1024).toFixed(1), 'KB');
}

/* ---------- wheels ---------- */
function wheel(m, x, y, z, r, w, rimMat = 'steel') {
  m.cyl('rubber', r, r, w, [x, y, z], [90, 0, 0], 24);
  m.cyl(rimMat, r * .62, r * .62, w + .01, [x, y, z], [90, 0, 0], 16);
  m.cyl('black', r * .2, r * .2, w + .02, [x, y, z], [90, 0, 0], 8);
}

/* ---------- 1. Horsebox sauna trailer ---------- */
// Based on an Ifor Williams HB506 double horsebox: 4.30 m long overall (with drawbar), 2.13 m wide over the
// mudguards, 165R13C tyres on twin axles. Body height to the roof crown is taken as 2.55 m from the ground.
{
  const m = palette(new Model('trailer'));
  const L = 3.3, W = 1.86, y0 = .56, H = 1.82, x0 = -.35; // body centred at x0
  const xr = x0 - L / 2, xf = x0 + L / 2;
  // chassis + floor
  [-.62, .62].forEach(z => m.box('galv', [L + .1, .12, .08], [x0, .44, z]));
  m.box('black', [L, .06, W], [x0, y0 - .03, 0]);
  // inner core so gaps between boards read dark
  m.box('stain', [L - .04, H, W - .04], [x0, y0 + H / 2, 0]);
  // vertical cladding boards on the long sides
  const bw = .125; const nL = Math.round(L / bw);
  for (let i = 0; i < nL; i++) {
    const x = xr + bw / 2 + i * bw;
    if (x > x0 - .25 && x < x0 + .75) { // window opening on +Z side
      m.box(shade('stain', i), [bw - .008, .62, .025], [x, y0 + .31, W / 2]);
      m.box(shade('stain', i), [bw - .008, .3, .025], [x, y0 + H - .15, W / 2]);
    } else m.box(shade('stain', i), [bw - .008, H, .025], [x, y0 + H / 2, W / 2]);
    m.box(shade('stain', i + 1), [bw - .008, H, .025], [x, y0 + H / 2, -W / 2]);
  }
  // window on the side (lit), with a frame
  m.box('glow', [.98, .88, .01], [x0 + .25, y0 + .62 + .45, W / 2 - .005]);
  m.box('black', [1.04, .05, .05], [x0 + .25, y0 + .62, W / 2 + .01]);
  m.box('black', [1.04, .05, .05], [x0 + .25, y0 + H - .3, W / 2 + .01]);
  m.box('black', [.04, .9, .03], [x0 + .25, y0 + 1.07, W / 2 + .01]);
  // end boards (front and rear); rear has a glazed door
  const nW = Math.round(W / bw);
  for (let i = 0; i < nW; i++) {
    const z = -W / 2 + bw / 2 + i * bw;
    m.box(shade('stain', i), [.025, H, bw - .008], [xf, y0 + H / 2, z]);
    if (Math.abs(z - .25) > .4) m.box(shade('stain', i + 1), [.025, H, bw - .008], [xr, y0 + H / 2, z]);
  }
  // front window
  m.box('glow', [.01, .4, .9], [xf + .03, y0 + 1.25, 0]);
  m.box('black', [.03, .46, .96], [xf + .008, y0 + 1.25, 0]);
  // rear door: 0.75 x 1.7 with a tall glass panel
  m.box('stain2', [.04, 1.72, .78], [xr - .01, y0 + .86, .25]);
  m.box('glow', [.01, 1.1, .4], [xr - .035, y0 + 1.08, .25]);
  m.box('steel', [.05, .2, .025], [xr - .045, y0 + .95, -.07]);
  // corner trims
  [[xr, W / 2], [xr, -W / 2], [xf, W / 2], [xf, -W / 2]].forEach(([x, z]) => m.box('black', [.06, H, .06], [x, y0 + H / 2, z]));
  // curved roof: arc across the width, extruded along X
  {
    const span = W + .14, rise = .17, Rr = (span * span / 4 + rise * rise) / (2 * rise), a = Math.asin(span / 2 / Rr), t = .035;
    const s = new THREE.Shape(); const N = 16;
    for (let i = 0; i <= N; i++) { const th = -a + 2 * a * i / N; const p = [Rr * Math.sin(th), Rr * Math.cos(th) - (Rr - rise)]; i ? s.lineTo(...p) : s.moveTo(...p); }
    for (let i = N; i >= 0; i--) { const th = -a + 2 * a * i / N; s.lineTo((Rr - t) * Math.sin(th), (Rr - t) * Math.cos(th) - (Rr - rise)); }
    m.extrude('roof', s, L + .16, [x0, y0 + H + .005, 0], [0, 90, 0]);
    // end fillets under the roof arc
    const f = new THREE.Shape(); f.moveTo(-W / 2, 0);
    for (let i = 0; i <= N; i++) { const th = -a + 2 * a * i / N; const zz = Rr * Math.sin(th) * (W / span); f.lineTo(zz, Math.max(0, Rr * Math.cos(th) - (Rr - rise) - t)); }
    f.lineTo(W / 2, 0);
    m.extrude('stain2', f, .03, [xf, y0 + H, 0], [0, 90, 0]);
    m.extrude('stain2', f, .03, [xr, y0 + H, 0], [0, 90, 0]);
  }
  // stove flue through the roof
  m.cyl('steel', .065, .065, .85, [x0 - .9, y0 + H + .5, -.45], [0, 0, 0], 12);
  m.cyl('steel', .12, .12, .03, [x0 - .9, y0 + H + .95, -.45], [0, 0, 0], 12);
  m.cyl('black', .1, .1, .04, [x0 - .9, y0 + H + .17, -.45], [0, 0, 0], 12);
  // twin axle wheels, 165R13C (580 mm) and mudguards
  const wr = .29, wz = W / 2 + .1;
  [-.32, .32].forEach(dx => [-1, 1].forEach(sz => wheel(m, x0 + dx, wr, sz * wz, wr, .17)));
  [-1, 1].forEach(sz => {
    m.box('galv', [1.42, .02, .2], [x0, .71, sz * wz]);
    m.box('galv', [.02, .18, .2], [x0 - .71, .62, sz * wz]); m.box('galv', [.02, .18, .2], [x0 + .71, .62, sz * wz]);
  });
  // A-frame drawbar, hitch and jockey wheel (overall length 4.30 m)
  const hx = xr + 4.30;
  m.rod('galv', .04, [xf, .45, .6], [hx - .25, .45, .04]); m.rod('galv', .04, [xf, .45, -.6], [hx - .25, .45, -.04]);
  m.box('galv', [.3, .1, .12], [hx - .15, .45, 0]);
  m.cyl('black', .06, .06, .06, [hx - .03, .48, 0], [90, 0, 0], 12);
  m.cyl('galv', .03, .03, .55, [hx - .7, .3, .15]);
  wheel(m, hx - .7, .1, .15, .1, .06, 'galv');
  // corner steadies
  [[xr + .1, .6], [xr + .1, -.6], [xf - .1, .6], [xf - .1, -.6]].forEach(([x, z]) => m.box('galv', [.04, .38, .04], [x, .19, z]));
  // free-standing timber steps to the rear door
  {
    const sx = xr - .38, sz = .25, sw = .8;
    [[.18, .52], [.36, .34], [.54, .16]].forEach(([y, dx], i) => m.box('oak', [.28, .04, sw], [xr - dx - .02, y, sz]));
    [-1, 1].forEach(s => m.extrude('oak2', (() => { const p = new THREE.Shape(); p.moveTo(-.65, 0); p.lineTo(0, 0); p.lineTo(0, .54); p.lineTo(-.16, .54); p.lineTo(-.65, .14); p.lineTo(-.65, 0); return p; })(), .04, [xr - .02, 0, sz + s * (sw / 2 - .02)]));
  }
  await save(m, {n: 'Sauna horsebox trailer', s: '4.3 × 2.1 m', spec: 'Ifor Williams HB506 double horsebox: 4.30 m overall, 2.13 m wide, twin axle, 165R13C tyres', replaces: 'trailer'});
}

/* ---------- 1b. The two hired Wildwood saunas ---------- */
// Converted horseboxes from Wildwood Sauna (Frome). The supplier publishes no external sizes, so these are ESTIMATES
// from their photos: change SIZE in sauna-blue.mjs or sauna-black.mjs and rebuild. Both need level ground of at least
// 6.5 x 2.5 m (supplier), which the drawbar, the body and the lowered rear ramp fill.
for (const [m, P, n, seats, look] of [
  [saunaBlue(), BLUE, 'Blue', 10, 'round-topped double horsebox'],
  [saunaBlack(), BLACK, 'Black', 5, 'smaller horsebox with a rounded nose'],
]) await save(m, {n: `Wildwood ${n} Sauna (${seats})`, s: `${+(P.overall + P.ramp).toFixed(2)} × ${+(P.W + .5).toFixed(2)} m est.`,
  spec: `ESTIMATE from supplier photos: ${look}, body ${P.L} x ${P.W} x ${(P.H + P.floor).toFixed(2)} m high, about ${+(P.W + .5).toFixed(2)} m over the mudguards, ${P.overall} m with drawbar, ${P.ramp} m ramp/deck at the door end. Seats ${seats}. Needs 6.5 x 2.5 m level ground.`});

/* ---------- 2. Galvanised stock-tank plunge tubs ---------- */
// Corrugated tub made by sweeping a profile around a stadium (oval) outline. L == W gives a round tub.
function stadium(L, W, off, N = 48) {
  const r = W / 2 + off, h = (L - W) / 2, pts = [];
  // perimeter param: right semicircle, top straight, left semicircle, bottom straight
  const P = 2 * Math.PI * r + 4 * h;
  for (let i = 0; i < N; i++) {
    let t = i / N * P;
    if (h === 0) { const a = t / r; pts.push([r * Math.cos(a), r * Math.sin(a)]); continue; }
    if (t < Math.PI * r) { const a = -Math.PI / 2 + t / r; pts.push([h + r * Math.cos(a), r * Math.sin(a)]); continue; } t -= Math.PI * r;
    if (t < 2 * h) { pts.push([h - t, r]); continue; } t -= 2 * h;
    if (t < Math.PI * r) { const a = Math.PI / 2 + t / r; pts.push([-h + r * Math.cos(a), r * Math.sin(a)]); continue; } t -= Math.PI * r;
    pts.push([-h + t, -r]);
  }
  return pts;
}
function tub(m, L, W, H, pos = [0, 0, 0]) {
  // profile: [outward offset, y] from the bottom outside, up over the rolled rim, down the inside
  const prof = [[0, 0], [0, .04]], y1 = .07, y2 = H - .07, ribs = 3;
  for (let i = 0; i <= ribs * 6; i++) prof.push([.013 * Math.sin(i / 6 * Math.PI) ** 2, y1 + (y2 - y1) * i / (ribs * 6)]);
  prof.push([0, H - .03], [.014, H - .024], [.022, H - .01], [.021, H + .004], [.011, H + .013], [-.001, H + .009], [-.006, H - .004], [-.008, H - .03], [-.008, .32], [-.008, .03]);
  const N = L === W ? 56 : 64;
  const rings = prof.map(([o, y]) => stadium(L, W, o, N).map(([x, z]) => [x + pos[0], y + pos[1], z + pos[2]]));
  const pos3 = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = rings[j][i], b = rings[j][(i + 1) % N], c = rings[j + 1][(i + 1) % N], d = rings[j + 1][i];
    pos3.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos3, 3));
  g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  m.add('galv', g);
  // base and water
  const base = new THREE.Shape(stadium(L, W, 0, N).map(([x, z]) => new THREE.Vector2(x, z)));
  m.add('galv', new THREE.ShapeGeometry(base), [pos[0], pos[1] + .03, pos[2]], [-90, 0, 0]);
  const wat = new THREE.Shape(stadium(L, W, -.009, N).map(([x, z]) => new THREE.Vector2(x, z)));
  m.add('water', new THREE.ShapeGeometry(wat), [pos[0], pos[1] + H - .1, pos[2]], [-90, 0, 0]);
  // drain plug
  m.cyl('galv', .025, .025, .05, [pos[0] - L / 2 - .01, pos[1] + .06, pos[2]], [0, 0, 90], 8);
}
function stepBox(m, w, x, z, ry = 0) {
  // two-tread timber step, 0.22 and 0.44 m, 0.5 m deep overall; local +Z faces away from the tub
  const c = Math.cos(ry * Math.PI / 180), s = Math.sin(ry * Math.PI / 180);
  const P = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  for (let i = 0; i < 3; i++) m.box(shade('oak', i), [w, .03, .08], P(0, .425, -.2 + i * .088 + .04 - .04), [0, ry, 0]);
  for (let i = 0; i < 3; i++) m.box(shade('oak', i + 1), [w, .03, .08], P(0, .205, .06 + i * .088), [0, ry, 0]);
  m.box('oak2', [w - .04, .41, .02], P(0, .205, -.24), [0, ry, 0]);
  m.box('oak2', [w - .04, .19, .02], P(0, .095, .28), [0, ry, 0]);
  m.box('oak2', [w - .04, .22, .02], P(0, .305, .02), [0, ry, 0]);
  [-1, 1].forEach(k => { m.box('oak', [.03, .44, .26], P(k * (w / 2 - .015), .22, -.12), [0, ry, 0]); m.box('oak', [.03, .22, .26], P(k * (w / 2 - .015), .11, .16), [0, ry, 0]); });
}
{
  const m = real('plunge');
  tub(m, 1.83, .61, .61);
  stepBox(m, .6, 0, .61 / 2 + .31);
  await save(m, {n: 'Plunge tub, oval + steps', s: '1.8 × 0.6 m tub', spec: 'Tarter WT226 galvanised oval stock tank, 2 x 2 x 6 ft (1.83 x 0.61 x 0.61 m, 170 US gal / 640 L), with a 2-tread timber step', replaces: 'plunge'});
}
{
  const m = real('plunge_round');
  tub(m, 1.83, 1.83, .61);
  stepBox(m, .6, 0, 1.83 / 2 + .3);
  await save(m, {n: 'Plunge tub, round + steps', s: '1.8 m across', spec: 'CountyLine round galvanised stock tank, 6 ft x 2 ft (1.83 m across, 0.61 m deep, 390 US gal / 1,475 L), with a 2-tread timber step'});
}

/* ---------- 3. Decking and boardwalk ---------- */
// UK softwood decking boards 144 x 28 mm on 47 x 100 mm joists at 400 mm centres; 6 mm gaps.
{
  const m = real('deck');
  const S = 3, pitch = .15, top = .15;
  for (let i = 0; i < 20; i++) m.box(shade('timber', Math.floor(rand() * 3)), [S - .004, .028, .144], [0, top - .014, -S / 2 + .075 + i * pitch]);
  for (let x = -S / 2 + .05; x <= S / 2; x += .4) m.box('timber2', [.047, .1, S - .02], [Math.min(x, S / 2 - .03), top - .028 - .05, 0]);
  m.box('timber2', [S, .1, .022], [0, top - .078, S / 2 - .011]); m.box('timber2', [S, .1, .022], [0, top - .078, -S / 2 + .011]);
  for (const x of [-1.2, 0, 1.2]) for (const z of [-1.2, 0, 1.2]) m.box('black', [.2, .022, .2], [x, .011, z]);
  await save(m, {n: 'Decking platform', s: '3 × 3 m', spec: '144 x 28 mm grooved softwood boards, 47 x 100 mm joists at 400 mm centres, 150 mm high on pads', replaces: 'deck'});
}
{
  const m = real('boardwalk');
  const Lx = 2.4, Wz = 1.2, pitch = .15, top = .12;
  for (let i = 0; i < 16; i++) m.box(shade('timber', Math.floor(rand() * 3)), [.144, .028, Wz], [-Lx / 2 + .075 + i * pitch, top - .014, 0]);
  [-.5, 0, .5].forEach(z => m.box('timber2', [Lx, .09, .047], [0, top - .028 - .045, z]));
  await save(m, {n: 'Boardwalk section', s: '2.4 × 1.2 m', spec: 'Modular boardwalk: 144 x 28 mm boards across three 47 x 90 mm runners, 120 mm high'});
}

// The way up from the car park to the yard: five level platforms joined by four flights of three steps, with handrails. It is made for one spot,
// the bank north-west of the shed (carParkWalk in tools/layout/make-layout.cjs), so its legs reach that ground. Model x = distance along - 6.
{
  const m = real('boardwalk_climb'), END = 12, W = 1.2, Y = 1.78, RISE = .5 / 3, GO = .3, E = W / 2 - .04;   // Y: how far the ground under the origin lies below site zero
  // Site ground height along the line, every 0.4 m from 2.2 m on: at the left edge, the middle and the right edge (heightAt in index.html)
  const G = [[-2.2, -2.2, -2.19], [-2.21, -2.2, -2.19], [-2.21, -2.2, -2.2], [-2.22, -2.21, -2.15], [-2.23, -2.16, -2.07], [-2.17, -2.09, -2], [-2.1, -2.02, -1.93], [-2.04, -1.95, -1.86], [-1.97, -1.88, -1.79],
    [-1.91, -1.82, -1.72], [-1.85, -1.74, -1.64], [-1.71, -1.67, -1.57], [-1.48, -1.59, -1.49], [-1.28, -1.51, -1.41], [-1.1, -1.36, -1.34], [-.94, -1.2, -1.31], [-.82, -1.08, -1.3], [-.72, -.97, -1.21], [-.62, -.87, -1.1],
    [-.54, -.78, -1], [-.46, -.69, -.85], [-.39, -.57, -.66], [-.34, -.44, -.5], [-.3, -.36, -.38], [-.26, -.3, -.29], [-.22, -.26, -.24]];
  const lerp = (a, b, t) => a + (b - a) * t, ground = (s, z) => { const q = Math.max(0, Math.min(G.length - 1.001, (s - 2.2) / .4)), i = Math.floor(q), at = r => z < 0 ? lerp(r[1], r[0], -z / .6) : lerp(r[1], r[2], z / .6); return lerp(at(G[i]), at(G[i + 1]), q - i) + Y; };
  const decks = [[0, 2.4], [3, 5.1], [5.7, 6.9], [7.5, 8.4], [9, END]].map(([a, b], i) => [a, b, -2.08 + .5 * i + Y]);
  const leg = (s, z, top) => { const g = ground(s, z) - .06; if (top - g > .2) m.box('timber2', [.075, top - g, .075], [s - 6, (top + g) / 2, z]); };
  decks.forEach(([a, b, top], i) => {
    const n = Math.round((b - a) / .15), p = (b - a) / n;
    for (let k = 0; k < n; k++) m.box(shade('timber', Math.floor(rand() * 3)), [p - .006, .028, W], [a + (k + .5) * p - 6, top - .014, 0]);
    [-.5, 0, .5].forEach(z => m.box('timber2', [b - a, .09, .047], [(a + b) / 2 - 6, top - .073, z]));
    const next = decks[i + 1]; if (!next) return;
    for (const z of [-.5, .5]) m.beam('timber2', .047, .2, [b - 6 - .02, top - .1, z], [next[0] - 6 + .02, next[2] - .15, z]);   // stringers
    for (let k = 0; k < 2; k++) for (const d of [.073, .222]) m.box(shade('timber', k + (d > .1)), [.144, .035, W - .04], [b + k * GO + d - 6, top + (k + 1) * RISE - .0175, 0]);
  });
  // Handrails on both sides wherever there is a step or a drop; every other post is also a leg
  const posts = [[2.35, 0], [3.05, 1], [4.05, 1], [5.05, 1], [5.75, 2], [6.85, 2], [7.55, 3], [8.35, 3], [9.05, 4], [10.1, 4], [11.15, 4]].map(([s, i]) => [s, decks[i][2]]);
  for (const z of [-E, E]) {
    posts.forEach(([s, top]) => { leg(s, z, top - .02); m.box('timber2', [.07, .99, .07], [s - 6, top + .435, z]); });
    for (let i = 1; i < posts.length; i++) { const [a, ta] = posts[i - 1], [b, tb] = posts[i];
      m.beam('timber', .09, .04, [a - 6 - .03, ta + .95, z], [b - 6 + .03, tb + .95, z]); m.beam('timber2', .03, .09, [a - 6, ta + .5, z], [b - 6, tb + .5, z]); }
  }
  await save(m, {n: 'Stepped boardwalk', s: '12 × 1.2 m', facing: 'Climbs toward +X, 2 m in all. Made for the bank by the car park. Origin: ground, centre.',
    spec: 'Five level platforms joined by four flights of three steps (167 mm rise, 300 mm tread), with 0.95 m handrails: 144 x 28 mm boards on 47 x 90 mm runners and 75 mm legs that rest on the ground'});
}

/* ---------- 4. Seating ---------- */
// Chunky rustic bench like the concept render: 1.8 m long, 0.38 m deep, 0.45 m seat height.
{
  const m = real('bench');
  m.box('oak', [1.8, .06, .19], [0, .42, -.097]); m.box('oak2', [1.8, .06, .19], [0, .42, .097]);
  [-.72, .72].forEach(x => {
    [-.13, .13].forEach(z => m.box('oak2', [.09, .39, .09], [x, .195, z]));
    m.box('oak', [.1, .07, .36], [x, .355, 0]); m.box('oak', [.1, .06, .34], [x, .08, 0]);
  });
  m.box('oak', [1.36, .07, .06], [0, .1, 0]);
  await save(m, {n: 'Bench', s: '1.8 m', spec: 'Rustic timber bench, 1.8 x 0.38 m, seat 0.45 m high', replaces: 'bench'});
}
// Classic Adirondack chair: 0.76 m wide, 0.94 m deep, 0.95 m high, seat 0.36 m at the front. Faces +Z.
{
  const m = real('chair');
  const zF = .42; // front edge
  // seat stringers sloping down to the back
  [-.28, .28].forEach(x => m.beam('oak2', .03, .1, [x, .36, zF], [x, .24, zF - .62]));
  // seat slats
  for (let i = 0; i < 6; i++) { const z = zF - .04 - i * .085, y = .375 - (i * .085) * (.12 / .62) + .01; m.box(shade('oak', i), [.6, .02, .07], [0, y, z]); }
  // front legs and arm supports
  [-.3, .3].forEach(x => m.box('oak2', [.03, .58, .09], [x + Math.sign(x) * .015, .29, zF - .06]));
  // back legs (raked)
  [-.3, .3].forEach(x => m.beam('oak2', .03, .07, [x, 0, zF - .62], [x, .6, zF - .52]));
  // arms
  [-.33, .33].forEach(x => m.box('oak', [.14, .02, .76], [x, .6, zF - .29]));
  // back slats fanning out, reclined about 22 degrees
  const nS = 7;
  for (let i = 0; i < nS; i++) {
    const t = (i - (nS - 1) / 2) / ((nS - 1) / 2);
    const xb = t * .2, xt = t * .27, yb = .27, len = .75, lean = 22 * Math.PI / 180;
    const top = [xt, yb + len * Math.cos(lean) - Math.abs(t) * t * 0 - (t * t) * .06, zF - .6 - len * Math.sin(lean)];
    m.beam(shade('oak', i), .02, .075, [xb, yb, zF - .6], top);
  }
  // back cross rails
  m.box('oak2', [.6, .05, .02], [0, .55, zF - .72], [-22, 0, 0]);
  m.box('oak2', [.48, .05, .02], [0, .34, zF - .64], [-22, 0, 0]);
  await save(m, {n: 'Adirondack chair', s: '0.76 × 0.94 m', spec: 'Classic Adirondack chair, 0.76 W x 0.94 D x 0.95 H m, seat 0.36 m at the front', replaces: 'chair'});
}
// Low coffee table like the render: 1.0 x 0.55 m, 0.42 m high, with a slatted lower shelf.
{
  const m = real('lowtable');
  for (let i = 0; i < 4; i++) m.box(shade('oak', i), [1.0, .04, .13], [0, .4, -.205 + i * .137]);
  [-.43, .43].forEach(x => [-.2, .2].forEach(z => m.box('oak2', [.07, .38, .07], [x, .19, z])));
  [-.2, .2].forEach(z => m.box('oak2', [.8, .06, .04], [0, .33, z]));
  for (let i = 0; i < 3; i++) m.box(shade('oak', i + 1), [.8, .025, .1], [0, .12, -.13 + i * .13]);
  [-.43, .43].forEach(x => m.box('oak2', [.04, .05, .4], [x, .1, 0]));
  await save(m, {n: 'Low table', s: '1.0 × 0.55 m', spec: 'Low timber coffee table, 1.0 x 0.55 m, 0.42 m high'});
}

/* ---------- 5. Festoon lights ---------- */
// 10 m festoon run with 20 G45 globe bulbs at 0.5 m spacing, slung between two 3 m timber posts, 0.5 m sag.
{
  const m = real('festoon');
  const span = 10, h = 3, sag = .5;
  [-span / 2, span / 2].forEach(x => { m.boxB('oak2', [.09, h + .1, .09], [x, 0, 0]); m.box('black', [.2, .04, .2], [x, .02, 0]); m.cyl('steel', .01, .01, .12, [x + Math.sign(-x) * .06, h - .05, 0], [0, 0, 90], 6); });
  const yAt = x => h - .05 - sag * (1 - (2 * x / span) ** 2);
  const pts = []; for (let i = 0; i <= 40; i++) { const x = -span / 2 + span * i / 40; pts.push(new THREE.Vector3(x, yAt(x), 0)); }
  m.add('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .005, 4));
  for (let i = 0; i < 20; i++) {
    const x = -span / 2 + .25 + i * .5, y = yAt(x);
    m.cyl('black', .012, .012, .07, [x, y - .035, 0], [0, 0, 0], 6);
    m.add('glow', new THREE.SphereGeometry(.0225, 10, 8), [x, y - .095, 0]);
  }
  await save(m, {n: 'Festoon lights, 10 m', s: '10 m run', spec: '10 m festoon string, 20 x G45 (45 mm) globe bulbs at 0.5 m, on two 3 m posts, 0.5 m sag'});
}

// Short festoon drop for one canopy bay: 3 m span hung from hooks 2.4 m up, 6 G45 bulbs, 0.25 m sag. No posts.
{
  const m = real('festoon_bay');
  const span = 3, h = 2.4, sag = .25;
  const yAt = x => h - sag * (1 - (2 * x / span) ** 2);
  const pts = []; for (let i = 0; i <= 20; i++) { const x = -span / 2 + span * i / 20; pts.push(new THREE.Vector3(x, yAt(x), 0)); }
  m.add('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .005, 4));
  [-span / 2, span / 2].forEach(x => m.cyl('steel', .012, .012, .05, [x, h + .02, 0], [0, 0, 0], 6));
  for (let i = 0; i < 6; i++) {
    const x = -span / 2 + .25 + i * .5, y = yAt(x);
    m.cyl('black', .012, .012, .07, [x, y - .035, 0], [0, 0, 0], 6);
    m.add('glow', new THREE.SphereGeometry(.0225, 10, 8), [x, y - .095, 0]);
  }
  await save(m, {n: 'Festoon lights, 3 m bay', s: '3 m span', spec: '3 m festoon drop, 6 x G45 bulbs at 0.5 m, hung from hooks 2.4 m up (canopy eave), 0.25 m sag'});
}

/* ---------- 6. Signs ---------- */
{
  const m = real('sign');
  m.mat('face', {color: 0xffffff, roughness: .8, map: 'tex/sign_entrance.jpg'});
  [-.55, .55].forEach(x => { m.boxB('oak2', [.09, 1.85, .09], [x, 0, 0]); m.box('oak2', [.12, .03, .12], [x, 1.865, 0]); });
  m.box('stain2', [1.24, .84, .04], [0, 1.35, .05]);
  m.add('face', new THREE.PlaneGeometry(1.2, .8), [0, 1.35, .0705]);
  m.box('oak', [1.34, .05, .1], [0, 1.795, .05]);
  await save(m, {n: 'Entrance sign', s: '1.2 × 0.8 m board', spec: '1.2 x 0.8 m painted board on two 90 mm posts, 1.85 m high. Wording is a placeholder.', replaces: 'sign'});
}
{
  const m = real('signpost');
  m.mat('face', {color: 0xffffff, roughness: .8, map: 'tex/sign_plunge.jpg'});
  m.boxB('oak2', [.075, 1.3, .075], [0, 0, 0]);
  m.box('stain2', [.52, .22, .03], [0, 1.12, .053]);
  m.add('face', new THREE.PlaneGeometry(.5, .2), [0, 1.12, .0685]);
  await save(m, {n: 'Post sign, Cold plunge', s: '0.5 m board', spec: '0.5 x 0.2 m board on a 75 mm post, 1.3 m high'});
}
{
  const m = real('infoboard');
  m.mat('face', {color: 0xffffff, roughness: .6, map: 'tex/infoboard.jpg'});
  [-.38, .38].forEach(x => m.boxB('oak2', [.09, .95, .09], [x, 0, 0]));
  const ang = -35;
  m.box('stain2', [.96, .66, .05], [0, 1.02, .02], [ang, 0, 0]);
  const c = Math.cos(ang * Math.PI / 180), s = Math.sin(ang * Math.PI / 180);
  m.add('face', new THREE.PlaneGeometry(.9, .6), [0, 1.02 - .026 * s, .02 + .026 * c], [ang, 0, 0]);
  await save(m, {n: 'Interpretation board', s: '0.9 × 0.6 m', spec: 'Lectern-style A1-ish panel (0.9 x 0.6 m) at 35 degrees on two posts, front edge about 0.85 m high'});
}

/* ---------- 7. Changing booths ---------- */
// Open-topped timber booths with linen curtains, as in the shed render: each 1.0 m wide, 0.9 m deep, 2.0 m high.
function booths(m, n) {
  const w = 1.0, d = .9, H = 2.0, x0 = -n * w / 2;
  const post = (x, z) => m.boxB('oak2', [.07, H, .07], [x, 0, z]);
  for (let i = 0; i <= n; i++) { const x = x0 + i * w; post(x, -d / 2); post(x, d / 2); }
  m.box('oak', [n * w + .07, .07, .07], [0, H - .035, d / 2]); m.box('oak', [n * w + .07, .07, .07], [0, H - .035, -d / 2]);
  // back wall: vertical boards up to 1.9 m
  const nb = Math.round(n * w / .12);
  for (let i = 0; i < nb; i++) m.box(shade('timber', i), [.115, 1.85, .02], [x0 + .06 + i * (n * w / nb), .05 + .925, -d / 2 + .01]);
  // side and dividing walls: horizontal boards
  for (let i = 0; i <= n; i++) for (let k = 0; k < 12; k++) m.box(shade('timber', k + i), [.02, .145, d - .07], [x0 + i * w, .1 + k * .15 + .07, 0]);
  for (let i = 0; i < n; i++) {
    const cx = x0 + w / 2 + i * w;
    // bench and hooks
    m.box('oak', [w - .1, .04, .32], [cx, .45, -d / 2 + .18]); m.box('oak2', [.04, .43, .3], [cx - w / 2 + .1, .215, -d / 2 + .18]); m.box('oak2', [.04, .43, .3], [cx + w / 2 - .1, .215, -d / 2 + .18]);
    m.box('oak2', [w - .1, .09, .02], [cx, 1.6, -d / 2 + .03]);
    for (let k = 0; k < 3; k++) m.cyl('black', .008, .008, .06, [cx - .25 + k * .25, 1.6, -d / 2 + .06], [90, 0, 0], 6);
    // curtain rail and a gathered curtain, drawn mostly closed
    m.cyl('steel', .012, .012, w - .07, [cx, 1.92, d / 2 + .04], [0, 0, 90], 8);
    const cw = w - .2, ch = 1.78, g = new THREE.PlaneGeometry(cw, ch, 24, 1); const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, Math.sin(p.getX(j) / cw * Math.PI * 9) * .03);
    g.computeVertexNormals();
    m.add('linen', g, [cx - .08, 1.92 - ch / 2 - .02, d / 2 + .04]);
  }
  // floor slats
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) m.box('timber2', [w - .1, .025, .1], [x0 + w / 2 + i * w, .04, -d / 2 + .12 + k * .13]);
}
{
  const m = real('changing'); booths(m, 1);
  await save(m, {n: 'Changing booth', s: '1.0 × 0.9 m', spec: 'Open-topped timber booth, 1.0 x 0.9 x 2.0 m, bench, hooks and linen curtain', replaces: 'changing'});
}
{
  const m = real('changing3'); booths(m, 3);
  await save(m, {n: 'Changing booths, row of 3', s: '3.0 × 0.9 m', spec: 'Three booths in a row, 3.0 x 0.9 x 2.0 m'});
}

/* ---------- 7b. Larger curtained changing area ---------- */
// One shared open-topped space, 2.55 m wide and 1.8 m deep, with a full-width curtain drawn part open so you can see in.
// Sits in a clear depth of 1.85 m, and two fit side by side in 5.3 m.
{
  const m = real('changing_area'), W = 2.55, D = 1.8, H = 2.0, zb = -D / 2, zc = D / 2 - .06, xi = W / 2 - .07;
  for (const x of [-W / 2 + .035, W / 2 - .035]) for (const z of [zb + .035, zc - .06]) m.boxB('oak2', [.07, H, .07], [x, 0, z]);
  for (const z of [zb + .035, zc - .06]) m.box('oak', [W, .07, .07], [0, H - .035, z]);
  for (const x of [-W / 2 + .035, W / 2 - .035]) m.box('oak', [.07, .07, D - .2], [x, H - .035, -.05]);
  // back wall: vertical boards. Ends: horizontal boards, solid from just above the ground.
  const nb = 21, bw = (W - .14) / nb;
  for (let i = 0; i < nb; i++) m.box(shade('timber', i), [bw - .004, 1.85, .02], [-xi + bw * (i + .5), .975, zb + .02]);
  for (const x of [-W / 2 + .03, W / 2 - .03]) for (let k = 0; k < 12; k++) m.box(shade('timber', k), [.02, .148, D - .2], [x, .125 + k * .152, -.06]);
  // floor slats running left to right
  for (const x of [-.95, 0, .95]) m.box('oak2', [.06, .03, D - .25], [x, .015, -.06]);
  for (let k = 0; k < 13; k++) m.box('timber2', [W - .16, .022, .112], [0, .041, zb + .12 + k * .122]);
  // bench along the back wall
  for (let k = 0; k < 3; k++) m.box('oak', [W - .16, .035, .125], [0, .44, zb + .11 + k * .133]);
  for (const x of [-1.05, -.35, .35, 1.05]) { m.box('oak2', [.05, .37, .05], [x, .237, zb + .36]); m.box('oak2', [.05, .05, .34], [x, .398, zb + .21]); }
  // hook rail
  m.box('oak2', [W - .2, .1, .022], [0, 1.6, zb + .041]);
  for (let k = 0; k < 8; k++) {
    const x = -1.015 + k * .29;
    m.cyl('black', .008, .008, .07, [x, 1.61, zb + .085], [90, 0, 0], 6);
    m.cyl('black', .008, .008, .04, [x, 1.625, zb + .118], [0, 0, 0], 6);
  }
  // curtain rail on two end brackets, with a pair of gathered curtains: a wide one drawn across, a narrow one pushed back
  const rail = 1.9;
  m.cyl('steel', .013, .013, W - .04, [0, rail, zc], [0, 0, 90], 8);
  for (const x of [-W / 2 + .035, W / 2 - .035]) m.box('steel', [.02, .03, .08], [x, rail, zc - .03]);
  const curtain = (x0, x1, folds) => {
    const cw = x1 - x0, ch = 1.78, g = new THREE.PlaneGeometry(cw, ch, folds * 8, 3), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = p.getX(j) / cw + .5, low = .5 - p.getY(j) / ch;
      p.setZ(j, Math.sin(t * folds * Math.PI * 2) * (.026 + .016 * low) + Math.sin(t * 5) * .006 * low);
    }
    g.computeVertexNormals();
    m.add('linen', g, [(x0 + x1) / 2, rail - ch / 2 - .025, zc]);
    for (let f = 0; f < folds; f++) m.add('steel', new THREE.TorusGeometry(.02, .003, 4, 10), [x0 + (f + .25) * cw / folds, rail - .008, zc], [0, 90, 0]);
  };
  curtain(-W / 2 + .06, -.05, 9); curtain(W / 2 - .42, W / 2 - .06, 6);
  await save(m, {n: 'Changing booth, large curtained', s: '2.55 × 1.8 m', spec: 'Shared open-topped changing space, 2.55 W x 1.8 D x 2.0 H m: full-width linen curtain, bench and 8 hooks on the back wall, boarded ends'});
}

/* ---------- 7c. The same changing area at its cheapest: canvas on a batten frame ---------- */
// For the Pop-up, which volunteers build from scratch: a frame of roofing battens with cotton canvas sheets tied to it on all four sides,
// a plank bench on two crates and a row of hooks. Same footprint as changing_area, so the two swap over. For indoors: it has no roof.
{
  const m = real('changing_canvas'), W = 2.55, D = 1.8, H = 2.0, zb = -D / 2, zf = D / 2 - .06, x1 = W / 2 - .025;
  for (const z of [zb + .025, zf]) {
    for (const x of [-x1, x1]) m.boxB('oak', [.05, H, .04], [x, 0, z]);
    m.box('oak', [W, .05, .04], [0, H - .025, z]);
  }
  for (const x of [-x1, x1]) for (const y of [.1, H - .025]) m.box('oak', [.04, .05, D - .12], [x, y, -.03]);
  m.box('oak', [W - .1, .05, .04], [0, .1, zb + .025]);
  // One hanging sheet: w wide, centred on [x, z], turned by ry, with soft folds that deepen toward the hem and rope ties along the top
  const sheet = (w, x, z, ry, folds, depth) => {
    const h = 1.86, g = new THREE.PlaneGeometry(w, h, folds * 8, 6), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = p.getX(j) / w + .5, low = .5 - p.getY(j) / h;
      p.setZ(j, Math.sin(t * folds * Math.PI * 2) * depth * (.35 + .65 * low) + Math.sin(t * 7 + low * 3) * .01 * low);
      p.setY(j, p.getY(j) - (1 - low) * .02 * (1 - Math.abs(Math.cos(t * folds * Math.PI))));   // sags a little between the ties
    }
    g.computeVertexNormals();
    m.add('linen', g, [x, H - .06 - h / 2, z], [0, ry, 0]);
    const a = ry * Math.PI / 180, n = Math.max(2, folds);
    for (let k = 0; k <= n; k++) { const d = (k / n - .5) * (w - .06); m.add('jute', new THREE.TorusGeometry(.034, .005, 5, 12), [x + d * Math.cos(a), H - .035, z - d * Math.sin(a)], [0, ry + 90, 0]); }
  };
  sheet(W - .1, 0, zb + .055, 0, 5, .012);
  for (const k of [-1, 1]) sheet(D - .14, k * (x1 - .03), -.03, 90, 4, .012);
  sheet(1.5, -W / 2 + .8, zf + .03, 0, 6, .022); sheet(.42, W / 2 - .26, zf + .03, 0, 5, .03);   // the way in, with one flap pushed back
  for (const x of [-.8, .8]) m.box('oak2', [.34, .4, .3], [x, .2, zb + .3]);
  m.box('oak', [2.2, .04, .3], [0, .42, zb + .3]);
  m.box('oak', [W - .1, .09, .022], [0, 1.6, zb + .09]);
  for (let k = 0; k < 8; k++) m.cyl('black', .007, .007, .07, [-1.015 + k * .29, 1.61, zb + .13], [90, 0, 0], 6);
  await save(m, {n: 'Changing area, canvas', s: '2.55 × 1.8 m', spec: 'Shared open-topped changing space, 2.55 W x 1.8 D x 2.0 H m: cotton canvas tied to a batten frame, plank bench on crates and 8 hooks. Home-made, for indoors'});
}

/* ---------- 8. Wood store ---------- */
// Log store 1.5 m wide, 0.6 m deep, 1.6 m to the back of a pent roof; two bays of 33 cm sauna logs.
{
  const m = real('woodstore');
  const w = 1.5, d = .6, hF = 1.45, hB = 1.6;
  [[-w / 2, d / 2, hF], [w / 2, d / 2, hF], [-w / 2, -d / 2, hB], [w / 2, -d / 2, hB]].forEach(([x, z, h]) => m.boxB('oak2', [.07, h, .07], [x, 0, z]));
  m.box('oak2', [.05, 1.5, .05], [0, .75, d / 2 - .03]);
  for (let i = 0; i < 6; i++) m.box('timber2', [w, .03, .09], [0, .12, -d / 2 + .06 + i * .1]);
  for (let i = 0; i < 12; i++) m.box(shade('timber', i), [w, .09, .02], [0, .15 + i * .12, -d / 2 - .02]);
  [-1, 1].forEach(s => { for (let i = 0; i < 12; i++) m.box(shade('timber', i + 1), [.02, .09, d], [s * (w / 2 + .03), .15 + i * .12, 0]); });
  m.box('timber2', [w, .03, d], [0, .78, 0]);
  const slope = Math.atan2(hB - hF, d) * 180 / Math.PI;
  m.box('roof', [w + .2, .03, d + .25], [0, (hF + hB) / 2 + .03, 0], [slope, 0, 0]);
  // logs, ends facing out
  const lr = .055, ll = .33;
  for (const [yb, yt] of [[.135, .76], [.795, 1.42]]) {
    for (let row = 0; row * lr * 1.75 + lr * 2 < yt - yb; row++) {
      const y = yb + lr + row * lr * 1.75, off = row % 2 ? lr : 0;
      for (let x = -w / 2 + lr + .04 + off; x < w / 2 - lr - .03; x += lr * 2.05) {
        if (yb > .5 && y > 1.3 && rand() > .5) continue;
        const r = lr * (.85 + rand() * .2);
        m.add('bark', new THREE.CylinderGeometry(r, r, ll, 7, 1, true), [x, y, .27 - ll / 2], [90, 0, 0]);
        m.add('endgrain', new THREE.CircleGeometry(r * .97, 7), [x, y, .271]);
      }
    }
  }
  await save(m, {n: 'Wood store', s: '1.5 × 0.6 m', spec: 'Pent-roof log store 1.5 W x 0.6 D x 1.6 H m, two bays of 33 cm sauna logs'});
}

/* ---------- 8b. Soft furnishings and steps ---------- */
{
  const m = real('steps');
  stepBox(m, .6, 0, 0);
  await save(m, {n: 'Step stool, 2 tread', s: '0.6 × 0.5 m', spec: 'Two-tread timber step, 0.6 W x 0.5 D m, treads at 0.22 and 0.44 m'});
}
{
  const m = real('beanbag');
  m.mat('fabric', {color: 0xb7ab95, roughness: 1});
  const g = new THREE.SphereGeometry(.45, 28, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    y = y < 0 ? y * .25 : y * (.95 + .2 * (r / .45)) - .1 * Math.exp(-(r * r) / .03); // flat base, dished seat
    const k = 1 + .08 * (y < .05 ? 1 : 0); x *= k; z *= k;
    p.setXYZ(i, x, y + .115, z);
  }
  g.computeVertexNormals();
  m.add('fabric', g);
  await save(m, {n: 'Bean bag', s: '0.9 m', spec: 'Large outdoor bean bag, about 0.9 m across and 0.55 m high'});
}
{
  const m = real('rug');
  m.mat('jute', {color: 0xb09468, roughness: 1});
  m.mat('jute2', {color: 0x9c8058, roughness: 1});
  m.box('jute', [2.3, .012, 1.6], [0, .006, 0]);
  m.box('jute2', [2.3, .013, .05], [0, .0065, .75]); m.box('jute2', [2.3, .013, .05], [0, .0065, -.75]);
  m.box('jute2', [.05, .013, 1.6], [1.125, .0065, 0]); m.box('jute2', [.05, .013, 1.6], [-1.125, .0065, 0]);
  await save(m, {n: 'Jute rug', s: '2.3 × 1.6 m', spec: 'Standard 160 x 230 cm jute rug'});
}

/* ---------- 8d. Phase 2 kit: barrel sauna, hot tub, shower, fire pit, picnic table, planter ---------- */
// Generic products at typical sizes; none is chosen yet.
{
  const m = real('barrel'), L = 3, r = 1.0, cy = r + .16, xf = L / 2;
  m.mat('pane', {color: 0x141a1c, roughness: .05, metalness: .3, opacity: .85});
  const n = 44; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; m.board('oak', [L, .038, 2 * Math.PI * r / n + .002], [0, cy + r * Math.sin(a), r * Math.cos(a)], [90 - a * 57.2958, 0, 0], {ch: .004, seg: .75}); }
  for (const x of [-1.2, 0, 1.2]) { m.add('steel', new THREE.CylinderGeometry(r + .024, r + .024, .035, 56, 1, true), [x, cy, 0], [0, 0, 90]); m.box('steel', [.05, .05, .09], [x, cy + r + .03, 0]); }
  // end walls of upright boards, cut to the curve; the front one is set back to leave a small porch
  const end = (x, hole) => { const w = .1; for (let z = -r + w / 2; z < r; z += w) { const h = Math.sqrt(Math.max(0, (r - .02) ** 2 - Math.max(Math.abs(z - w / 2), Math.abs(z + w / 2)) ** 2)); if (h < .05) continue; const lo = cy - h, hi = cy + h; if (hole && Math.abs(z) < .32) { m.box('oak2', [.036, hi - cy - .72, w - .003], [x, (hi + cy + .72) / 2, z]); continue; } m.box('oak2', [.036, hi - lo, w - .003], [x, cy, z]); } };
  end(-xf + .12, false); end(xf - .55, true);
  const xd = xf - .54; [-1, 1].forEach(s => m.box('stain', [.06, 1.5, .05], [xd, cy - .03, s * .32])); m.box('stain', [.06, .05, .69], [xd, cy + .72, 0]); m.box('stain', [.06, .05, .69], [xd, cy - .77, 0]);
  m.add('pane', new THREE.BoxGeometry(.01, 1.44, .6), [xd, cy - .02, 0]); m.box('oak', [.04, .3, .035], [xd + .04, cy, .24]);
  m.box('oak', [.48, .035, 1.5], [xf - .27, cy - .62, 0]); [-1, 1].forEach(s => m.box('oak', [.46, .035, .3], [xf - .27, cy - .22, s * .72]));
  for (const x of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(-.85, 0); s.lineTo(.85, 0); s.lineTo(.85, .42); for (let i = 0; i <= 10; i++) { const z = .85 - 1.7 * i / 10; s.lineTo(z, cy - Math.sqrt((r + .02) ** 2 - z * z)); } s.closePath(); m.extrude('stain', s, .09, [x, 0, 0], [0, 90, 0]); }
  m.cyl('steel', .06, .06, .75, [-.95, cy + r + .3, .35], [0, 0, 0], 16); m.cyl('black', .02, .13, .06, [-.95, cy + r + .73, .35], [0, 0, 0], 18); m.cyl('black', .1, .13, .06, [-.95, cy + r - .02, .35], [0, 0, 0], 18);
  await save(m, {n: 'Barrel sauna', s: '3 × 2.1 m', spec: 'Typical 3 m barrel sauna, 2.05 m across and 2.2 m to the top, with a glass door and small porch', replaces: 'barrel'});
}
{
  const m = real('hottub'), S = 2.2, H = .9;
  for (const [ax, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) for (let i = 0; i < 6; i++) m.box(shade('oak', i), ax === 'x' ? [.028, .125, S - .1] : [S - .1, .125, .028], ax === 'x' ? [s * (S / 2 - .03), .1 + i * .131, 0] : [0, .1 + i * .131, s * (S / 2 - .03)]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.boxB('oak2', [.09, H - .06, .09], [x * (S / 2 - .045), 0, z * (S / 2 - .045)]);
  m.mat('shell', {color: 0xd9dcdc, roughness: .22});
  // moulded rim and sloping inside
  const ring = (a, ya, b, yb) => { for (let k = 0; k < 4; k++) { const g = new THREE.BufferGeometry(), q = [[-a, ya, a], [a, ya, a], [b, yb, b], [-b, yb, b]]; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => q[i]), 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setAttribute('normal', new THREE.Float32BufferAttribute(g.attributes.normal.array.map(v => -v), 3)); } m.add('shell', g, [0, 0, 0], [0, k * 90, 0]); } };
  ring(1.1, H - .05, 1.09, H - .005); ring(1.09, H - .005, .9, H); ring(.9, H, .84, H - .06); ring(.84, H - .06, .78, .3);
  m.add('water', new THREE.PlaneGeometry(1.67, 1.67), [0, H - .12, 0], [-90, 0, 0]);
  for (const [x, z] of [[.55, .8], [-.55, .8], [.55, -.8], [-.55, -.8]]) m.cyl('steel', .03, .03, .01, [x, H - .09, z], [90, 0, 0], 12);
  stepBox(m, .7, 0, S / 2 + .3);
  await save(m, {n: 'Hot tub, square + steps', s: '2.2 × 2.2 m', spec: 'Typical timber-clad square hot tub, 2.2 x 2.2 x 0.9 m, about 6 seats, with a 2-tread step', replaces: 'hottub'});
}
{
  const m = real('shower');
  for (let i = 0; i < 7; i++) m.box(shade('timber', i), [1, .028, .13], [0, .086, -.43 + i * .143]); [-.42, 0, .42].forEach(x => m.box('timber2', [.047, .07, .98], [x, .036, 0]));
  for (const [x, z] of [[-.47, -.47], [.47, -.47], [-.47, .47]]) m.boxB('oak2', [.075, 2.15, .075], [x, 0, z]);
  for (let i = 0; i < 14; i++) { m.box(shade('oak', i), [.87, .125, .022], [0, .22 + i * .138, -.47]); m.box(shade('oak', i + 1), [.022, .125, .87], [-.47, .22 + i * .138, 0]); }
  m.rod('steel', .012, [.0, .95, -.43], [0, 2.12, -.43], 10); m.rod('steel', .012, [0, 2.12, -.43], [0, 2.12, -.08], 10); m.rod('steel', .01, [0, 2.12, -.08], [0, 2.07, -.08], 8);
  m.cyl('steel', .11, .11, .012, [0, 2.065, -.08], [0, 0, 0], 28); m.cyl('steel', .035, .035, .05, [0, 1.05, -.435], [90, 0, 0], 16); m.rod('steel', .007, [0, 1.05, -.405], [.07, 1.05, -.4], 6);
  [.2, .33].forEach(z => m.rod('black', .007, [-.455, 1.65, z], [-.39, 1.67, z], 6));
  await save(m, {n: 'Outdoor shower', s: '1 × 1 m', spec: 'Timber screened outdoor shower, 1 x 1 m tray, 2.15 m high, rain head and hooks', replaces: 'shower'});
}
{
  const m = real('firepit');
  m.mat('rust', {color: 0x3b2a22, roughness: .85, metalness: .35}); m.mat('ash', {color: 0x4c4845, roughness: 1}); m.mat('ember', {color: 0x3a1408, emissive: 0xff4a08, emissiveStrength: .9, roughness: 1});
  m.add('rust', new THREE.LatheGeometry([[0, .14], [.2, .15], [.36, .2], [.47, .29], [.5, .37], [.525, .372], [.522, .385], [.49, .385], [.45, .29], [.34, .215], [.2, .17], [0, .16]].map(p => new THREE.Vector2(...p)), 40));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; m.rod('rust', .016, [.3 * Math.cos(a), .19, .3 * Math.sin(a)], [.4 * Math.cos(a), 0, .4 * Math.sin(a)], 8); }
  m.cyl('ash', .35, .3, .05, [0, .225, 0], [0, 0, 0], 24); m.cyl('ember', .2, .24, .012, [0, .256, 0], [0, 0, 0], 14);
  for (let i = 0; i < 5; i++) { const a = i * 1.257, c = Math.cos(a), s = Math.sin(a); m.rod('bark', .038 + .008 * (i % 3), [.31 * c, .27, .31 * s], [-.04 * c, .46, -.04 * s], 9); }
  await save(m, {n: 'Fire pit', s: '1 m across', spec: 'Steel fire bowl, about 1.05 m across and 0.39 m high, on three legs', replaces: 'firepit'});
}
{
  const m = real('table'), L = 1.8;
  for (let i = 0; i < 5; i++) m.box(shade('oak', i), [L, .038, .14], [0, .73, -.29 + i * .145]);
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) m.box(shade('oak', i + 1), [L, .038, .14], [0, .45, s * (.61 + i * .145)]);
  for (const x of [-.62, .62]) { m.box('oak2', [.045, .09, .7], [x, .665, 0]); m.box('oak2', [.045, .09, 1.5], [x, .385, 0]); for (const s of [1, -1]) m.beam('oak2', .045, .095, [x + .045, .69, s * .26], [x + .045, .02, s * .62]); m.beam('oak2', .045, .07, [x, .36, 0], [x * .28, .7, 0]); }
  await save(m, {n: 'Picnic table', s: '1.8 × 1.5 m', spec: 'A-frame picnic table, 1.8 x 1.5 m, top 0.75 m high, seats 6', replaces: 'table'});
}
{
  const m = real('planter'), L = 1.2, D = .5, H = .5;
  m.mat('soil', {color: 0x2e2620, roughness: 1, metalness: .3});
  for (let i = 0; i < 3; i++) { for (const s of [1, -1]) { m.box(shade('timber', i), [L - .04, .15, .028], [0, .1 + i * .155, s * (D / 2 - .02)]); m.box(shade('timber', i + 1), [.028, .15, D - .06], [s * (L / 2 - .02), .1 + i * .155, 0]); } }
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.boxB('timber2', [.06, H - .02, .06], [x * (L / 2 - .05), 0, z * (D / 2 - .05)]);
  for (const s of [1, -1]) { m.box('timber', [L, .025, .07], [0, H - .012, s * (D / 2 - .035)]); m.box('timber', [.07, .025, D - .14], [s * (L / 2 - .035), H - .012, 0]); }
  m.box('soil', [L - .12, .04, D - .12], [0, H - .07, 0]);
  await save(m, {n: 'Planter', s: '1.2 × 0.5 m', spec: 'Timber planter, 1.2 x 0.5 x 0.5 m', replaces: 'planter'});
}

/* ---------- 8d. Check-in desk and food area ---------- */
await foodModels(real, save);
await ecoModels(real, save, stepBox, await interiorModels(real));
await interiorModels(real, save);
await communityModels(real, save);

/* ---------- 9. Vehicles ---------- */
// Bodies are lofted from cross-sections every 5 cm along the length, so they taper in plan, have a narrower
// glass cabin on top (tumblehome), a sloped bonnet and windscreen, and wheel arches cut out of the sills.
// The paint material is called 'paint' so the library can swap in colour variants.
const lerpTable = (t, x) => { if (x >= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x >= t[i][0]) { const [x0, y0] = t[i - 1], [x1, y1] = t[i]; return y1 + (y0 - y1) * (x - x1) / (x0 - x1); } return t.at(-1)[1]; };
function loftBody(m, o) {
  const {L, W, belt, top, sill, arches, tumble, pillars, sideGlass, cornerK = .28} = o;
  const xs = []; for (let x = L / 2; x > -L / 2 - 1e-6; x -= .06) xs.push(+Math.max(x, -L / 2).toFixed(4));
  if (xs.at(-1) > -L / 2 + 1e-4) xs.push(-L / 2);
  const st = xs.map(x => {
    const u = Math.abs(x) / (L / 2), wb = W / 2 * (1 - cornerK * u ** 8);
    const yB = lerpTable(belt, x), yT = Math.max(lerpTable(top, x), yB + .02);
    let yS = sill;
    for (const [ax, ar, ay] of arches) { const dx = x - ax; if (Math.abs(dx) < ar) yS = Math.max(yS, ay + Math.sqrt(ar * ar - dx * dx)); }
    const g = Math.min(1, Math.max(0, (yT - yB - .03) / .3));
    const wr = wb - .035 - tumble * g;
    // half ring, from the bottom centre up the +Z side to the roof centre
    const lowIn = Math.min(.1, (yB - yS) * .4);
    const half = [[0, yS], [wb - .06, yS], [wb - .01, yS + lowIn * .5], [wb, yS + lowIn], [wb, yB - .02], [wb - .02, yB + .01], [wr, yT - .035], [wr - .03, yT - .005], [0, yT + .012]];
    return {x, yT, yB, half};
  });
  // band materials for the half ring segments
  const bandMat = (i, a, b) => {
    const xm = (a.x + b.x) / 2, steep = Math.abs((a.yT - b.yT) / (a.x - b.x)) > .4;
    const cabin = (a.yT - a.yB > .12) && (b.yT - b.yB > .12);
    if (i === 0) return 'black';
    if (i === 5) return cabin && sideGlass(xm) && !pillars.some(([p0, p1]) => xm > p0 && xm < p1) ? 'glass' : 'paint';
    if (i === 6) return cabin ? 'glassEdge' : 'paint';
    if (i === 7) return steep && (a.yT - a.yB > .05 || b.yT - b.yB > .05) ? 'glass' : 'paint';
    return 'paint';
  };
  const buckets = {};
  const push = (mat, ...v) => (buckets[mat] ||= []).push(...v);
  for (let s = 0; s < st.length - 1; s++) {
    const A = st[s], B = st[s + 1];
    for (const side of [1, -1]) for (let i = 0; i < A.half.length - 1; i++) {
      const p = (S, k) => [S.x, S.half[k][1], side * S.half[k][0]];
      const a = p(A, i), b = p(A, i + 1), c = p(B, i + 1), d = p(B, i), mat = bandMat(i, A, B);
      if (side > 0) push(mat, ...a, ...b, ...c, ...a, ...c, ...d); else push(mat, ...a, ...c, ...b, ...a, ...d, ...c);
    }
  }
  // end caps (fan)
  for (const [S, dir] of [[st[0], 1], [st.at(-1), -1]]) {
    const ring = [...S.half.map(([z, y]) => [z, y]), ...S.half.slice(0, -1).reverse().map(([z, y]) => [-z, y])];
    const cy = ring.reduce((t, p) => t + p[1], 0) / ring.length;
    for (let i = 0; i < ring.length - 1; i++) {
      const a = [S.x, cy, 0], b = [S.x, ring[i][1], ring[i][0]], c = [S.x, ring[i + 1][1], ring[i + 1][0]];
      if (dir > 0) push('paint', ...a, ...c, ...b); else push('paint', ...a, ...b, ...c);
    }
  }
  for (const [mat, v] of Object.entries(buckets)) {
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g = mergeVertices(g, 1e-4); g.computeVertexNormals(); m.add(mat, g);
  }
  // dark wheel-well liners and underbody so the arches don't show daylight through the car
  m.box('black', [L - .5, .3, W - .36], [0, sill + .12, 0]);
  for (const [ax, ar, ay] of arches) m.cyl('black', ar - .06, ar - .06, W - .25, [ax, ay + .07, 0], [90, 0, 0], 20);
  return st;
}
function tyre(m, x, z, r, w) {
  const side = Math.sign(z);
  m.cyl('rubber', r, r, w, [x, r, z], [90, 0, 0], 24);
  m.cyl('rubber', r * .93, r * .93, w + .02, [x, r, z], [90, 0, 0], 24);
  m.cyl('alloy', r * .64, r * .64, .02, [x, r, z + side * (w / 2 + .005)], [90, 0, 0], 20);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; m.box('alloyDark', [.05, r * .5, .012], [x + Math.sin(a) * r * .32, r + Math.cos(a) * r * .32, z + side * (w / 2 + .017)], [0, 0, -a * 180 / Math.PI]); }
  m.cyl('alloyDark', r * .14, r * .14, .03, [x, r, z + side * (w / 2 + .01)], [90, 0, 0], 10);
}
function vehicleMats(m, paint) {
  m.mat('paint', {color: paint, roughness: .28, metalness: .45});
  m.mat('glass', {color: 0x10161c, roughness: .06, metalness: .6});
  m.mat('glassEdge', {color: 0x0b0f13, roughness: .2, metalness: .4});
  m.mat('alloy', {color: 0xc4c8cc, roughness: .3, metalness: .7});
  m.mat('alloyDark', {color: 0x50555a, roughness: .4, metalness: .6});
  m.mat('plateW', {color: 0xf2f2ee, roughness: .5});
  m.mat('plateY', {color: 0xf2c414, roughness: .5});
  m.mat('amber', {color: 0xe08a1e, emissive: 0x803c00, emissiveStrength: .3, roughness: .3});
}
const VARIANTS_CAR = [['Silver', 0x9a9fa4], ['Dark grey', 0x45494e], ['Navy', 0x1d2a47], ['White', 0xeeeeea], ['Red', 0x9a1a1a]];
const VARIANTS_VAN = [['White', 0xeeeeea], ['Silver', 0x9a9fa4], ['Dark grey', 0x45494e], ['Navy', 0x1d2a47], ['Red', 0x9a1a1a]];
function mirrors(m, x, y, z) { [-1, 1].forEach(k => { m.box('black', [.05, .05, .12], [x, y - .04, k * (z + .05)]); m.box('paint', [.1, .11, .16], [x - .02, y, k * (z + .13)]); m.box('glassEdge', [.01, .08, .13], [x - .075, y, k * (z + .13)]); }); }
/* ---------- 8c. Bike parking ---------- */
// Sheffield stands: the UK standard (LTN 1/20 and Sustrans guidance). Each is an inverted U in 48.3 mm galvanised
// tube, about 0.75 m high and 1.0 m long, set 1.0 m apart, with 2 bikes per stand. Three stands = 6 bikes.
function bicycle(m, x, z, ry = 0) {
  // 700c hybrid: about 1.75 m long, wheels 0.68 m across, bars about 1.0 m high; long side along X.
  const c = Math.cos(ry * Math.PI / 180), s = Math.sin(ry * Math.PI / 180);
  const P = (lx, ly, lz = 0) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const R = .34, wb = 1.05, rear = -wb / 2, front = wb / 2;
  for (const wx of [rear, front]) {
    const g = new THREE.TorusGeometry(R, .018, 6, 28); m.add('rubber', g, P(wx, R), [0, ry, 0]);
    m.add('alloyDark', new THREE.TorusGeometry(R - .03, .008, 4, 24), P(wx, R), [0, ry, 0]);
    m.cyl('black', .03, .03, .08, P(wx, R), [90, ry, 0], 8);
  }
  const bb = P(-.05, .3), seat = P(-.22, .78), head = P(.38, .78), headLow = P(.42, .62);
  m.rod('frame', .016, bb, seat, 6); m.rod('frame', .016, seat, head, 6); m.rod('frame', .018, bb, headLow, 6);
  m.rod('frame', .012, bb, P(rear, R), 5); m.rod('frame', .012, seat, P(rear, R), 5);
  m.rod('frame', .015, headLow, P(front, R), 5); m.rod('frame', .015, head, headLow, 5);
  m.rod('black', .012, P(.38, .78), P(.36, .98), 5);
  m.rod('black', .012, P(.36, .98, -.3), P(.36, .98, .3), 5);
  m.rod('black', .012, P(-.22, .78), P(-.25, .9), 5);
  m.box('black', [.26, .05, .13], P(-.26, .92), [0, ry, 0]);
  m.cyl('black', .08, .08, .02, P(-.05, .3, .06), [90, ry, 0], 12);
}
{
  const m = real('bikerack');
  m.mat('frame', {color: 0x2f5d50, roughness: .4, metalness: .4});
  const r = .024, h = .75, half = .5, bend = .12;
  for (const z of [-1, 0, 1]) {
    // inverted U: two legs and a top with rounded corners, made as a tube along a path
    const pts = [new THREE.Vector3(-half, 0, z), new THREE.Vector3(-half, h - bend, z)];
    for (let i = 1; i < 8; i++) { const a = Math.PI - i / 8 * Math.PI / 2; pts.push(new THREE.Vector3(-half + bend + bend * Math.cos(a), h - bend + bend * Math.sin(a), z)); }
    pts.push(new THREE.Vector3(-half + bend, h, z), new THREE.Vector3(half - bend, h, z));
    for (let i = 1; i < 8; i++) { const a = Math.PI / 2 - i / 8 * Math.PI / 2; pts.push(new THREE.Vector3(half - bend + bend * Math.cos(a), h - bend + bend * Math.sin(a), z)); }
    pts.push(new THREE.Vector3(half, h - bend, z), new THREE.Vector3(half, 0, z));
    const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    m.add('galv', new THREE.TubeGeometry(path, 60, r, 10));
    [-half, half].forEach(x => m.cyl('black', .06, .06, .01, [x, .005, z], [0, 0, 0], 10));
  }
  await save(m, {n: 'Bike rack, 3 Sheffield stands', s: '1.0 × 2.0 m, 6 bikes', spec: 'Three galvanised Sheffield stands, 48 mm tube, 0.75 m high x 1.0 m long, at 1.0 m centres. 2 bikes each; allow about 2.0 m along the bikes and a 1.0 m aisle.'});
}
{
  const m = real('bike');
  m.mat('frame', {color: 0x2f5d50, roughness: .4, metalness: .4});
  vehicleMats(m, 0x000000);
  bicycle(m, 0, 0);
  await save(m, {n: 'Bicycle', s: '1.75 m', spec: 'Typical 700c hybrid bike, about 1.75 m long, 0.6 m across the bars, 1.0 m high'});
}

// Everyday cars. All share the key 'car': each copy placed on the site takes the next shape and the next colour.
// belt = waistline, top = roofline, both as [x, y] from the nose backwards; wr = wheel radius; f = front wheel x; wb = wheelbase.
const CARS = [
  {key: 'car', n: 'hatchback', L: 4.284, W: 1.789, f: 1.31, wb: 2.636, wr: .316, sill: .3, spec: 'hatchback (VW Golf size) 4.28 x 1.79 x 1.46 m',
    belt: [[2.142, .62], [2.0, .74], [1.3, .9], [0, .96], [-1.7, 1.0], [-2.05, .98], [-2.142, .86]],
    top: [[2.142, .62], [2.0, .74], [1.3, .91], [.35, 1.40], [0, 1.45], [-1.0, 1.445], [-1.58, 1.33], [-2.06, 1.0], [-2.142, .86]],
    pillars: [[-.12, -.02], [-1.52, -1.3]], glass: [-1.98, 1.18], tail: .9, mirror: [1.05, 1.0]},
  {key: 'car_city', n: 'city car', L: 3.6, W: 1.65, f: 1.2, wb: 2.42, wr: .285, sill: .28, spec: 'city car 3.6 x 1.65 x 1.5 m',
    belt: [[1.8, .62], [1.68, .78], [1.15, .93], [0, .97], [-1.4, 1.02], [-1.72, 1.0], [-1.8, .82]],
    top: [[1.8, .62], [1.68, .78], [1.15, .94], [.38, 1.42], [.05, 1.485], [-1.2, 1.49], [-1.56, 1.42], [-1.74, 1.02], [-1.8, .82]],
    pillars: [[-.32, -.22], [-1.34, -1.12]], glass: [-1.66, 1.06], tail: .92, mirror: [.92, 1.02]},
  {key: 'car_estate', n: 'estate', L: 4.69, W: 1.83, f: 1.45, wb: 2.69, wr: .325, sill: .29, rails: 1, spec: 'estate 4.69 x 1.83 x 1.5 m',
    belt: [[2.345, .6], [2.2, .74], [1.45, .92], [0, .96], [-2.0, 1.0], [-2.28, .97], [-2.345, .84]],
    top: [[2.345, .6], [2.2, .74], [1.45, .93], [.45, 1.40], [.05, 1.45], [-1.75, 1.455], [-2.05, 1.38], [-2.3, .99], [-2.345, .84]],
    pillars: [[-.1, 0], [-1.28, -1.16], [-2.02, -1.9]], glass: [-2.18, 1.3], tail: .92, mirror: [1.18, 1.0]},
  {key: 'car_suv', n: 'SUV', L: 4.45, W: 1.85, f: 1.38, wb: 2.68, wr: .355, sill: .37, rails: 1, clad: 1, spec: 'SUV 4.45 x 1.85 x 1.7 m',
    belt: [[2.225, .76], [2.1, .94], [1.35, 1.08], [0, 1.12], [-1.8, 1.17], [-2.15, 1.14], [-2.225, .98]],
    top: [[2.225, .76], [2.1, .94], [1.35, 1.09], [.5, 1.57], [.1, 1.63], [-1.5, 1.64], [-1.9, 1.56], [-2.17, 1.16], [-2.225, .98]],
    pillars: [[-.12, 0], [-1.48, -1.3]], glass: [-2.05, 1.22], tail: 1.06, mirror: [1.1, 1.17]},
];
for (const c of CARS) {
  const m = real(c.key), {L, W, wr, f: fx} = c, rx = fx - c.wb, nose = L / 2, lx = c.belt[1][0], ly = c.belt[1][1], E = W / 2 * .74; vehicleMats(m, VARIANTS_CAR[0][1]);
  loftBody(m, {L, W, sill: c.sill, tumble: .13, arches: [[fx, wr + .06, wr], [rx, wr + .06, wr]], belt: c.belt, top: c.top, pillars: c.pillars, sideGlass: x => x < c.glass[1] && x > c.glass[0]});
  for (const k of [-1, 1]) { // lights, bumper corners, door seams, handles
    m.box('lightW', [.06, .075, .36], [lx + .09, ly - .05, k * (E - .15)], [0, -k * 14, 0]); m.box('lightR', [.05, .12, .26], [-nose + .015, c.tail, k * (E - .13)], [0, k * 10, 0]); m.box('lightW', [.03, .03, .14], [nose + .004, c.sill + .14, k * (E - .14)], [0, -k * 14, 0]);
    const door = [fx - wr - .16, c.pillars[0][0] + .05, rx + wr + .1]; for (const x of door) m.box('black', [.006, .5, .004], [x, c.sill + .36, k * (W / 2 - .0015)]); for (const x of door.slice(1)) m.box('paint', [.17, .028, .03], [x + .13, lerpTable(c.belt, x) - .1, k * (W / 2 + .006)]);
    m.box('black', [rx + c.wb - rx - .8, .07, .02], [(fx + rx) / 2, c.sill + .07, k * (W / 2 - .012)]);
    if (c.clad) for (const x of [fx, rx]) m.add('black', new THREE.TorusGeometry(wr + .075, .03, 6, 18, Math.PI), [x, wr, k * (W / 2 - .012)], [0, 0, 0], [1, 1, .7]);
    if (c.rails) { m.box('alloy', [1.7, .025, .03], [-.75, c.top[5][1] + .035, k * (W / 2 - .3)]); for (const x of [-1.55, -.75, .05]) m.box('black', [.06, .04, .025], [x, c.top[5][1] + .012, k * (W / 2 - .3)]); }
  }
  m.box('black', [.05, .12, W - .85], [nose - .02, c.belt[0][1] - .06, 0]); m.box('black', [.05, .14, E * 2 - .06], [nose - .012, c.sill + .05, 0]); m.box('black', [.05, .14, E * 2 - .06], [-nose + .012, c.sill + .06, 0]);
  m.box('plateW', [.02, .11, .52], [nose + .012, c.belt[0][1] - .17, 0]); m.box('plateY', [.02, .11, .52], [-nose - .012, c.tail - .22, 0]); m.rod('black', .007, [c.top[4][0] - .3, c.top[5][1] - .01, 0], [c.top[4][0] - .5, c.top[5][1] + .1, 0], 6);
  mirrors(m, c.mirror[0], c.mirror[1], W / 2 - .045);
  [[fx, 1], [fx, -1], [rx, 1], [rx, -1]].forEach(([x, k]) => tyre(m, x, k * (W / 2 - .115), wr, .205));
  await save(m, c.key === 'car' ? {n: 'Car', s: 'about 4.3 × 1.8 m', spec: 'Four shapes in turn: ' + CARS.map(x => x.spec).join('; '), replaces: 'car', variants: VARIANTS_CAR} : {into: 'car'});
}
// Medium panel van: Ford Transit Custom L1H1: about 4.97 x 1.99 x 1.97 m, wheelbase 2.93 m, 215/65 R16.
{
  const m = real('van'); vehicleMats(m, VARIANTS_VAN[0][1]);
  const L = 4.973, W = 1.986, fx = 1.62, rx = fx - 2.933, wr = .345;
  loftBody(m, {L, W, sill: .34, tumble: .05, cornerK: .12, arches: [[fx, .41, wr], [rx, .41, wr]],
    belt: [[2.487, .74], [2.35, .92], [1.8, 1.1], [1.0, 1.15], [-2.487, 1.15]],
    top: [[2.487, .74], [2.35, .92], [1.8, 1.12], [.95, 1.86], [.7, 1.94], [.4, 1.968], [-2.44, 1.968], [-2.487, 1.93]],
    pillars: [[.33, 1e3], [-1e3, -.0]], sideGlass: x => x > .45 && x < 1.75});
  [-1, 1].forEach(k => {
    m.box('lightW', [.08, .1, .36], [2.36, .9, k * .66], [0, -k * 18, 0]);
    m.box('lightR', [.04, .4, .1], [-2.495, 1.25, k * .9]);
    m.box('amber', [.05, .04, .08], [2.3, .78, k * .9]);
  });
  m.box('black', [.06, .2, 1.1], [2.45, .66, 0]); m.box('black', [.08, .18, 1.76], [2.46, .42, 0]); m.box('black', [.08, .16, 1.76], [-2.49, .42, 0]);
  m.box('plateW', [.02, .11, .52], [2.505, .44, 0]); m.box('plateY', [.02, .11, .52], [-2.535, .62, 0]);
  m.box('black', [.02, 1.45, .015], [-2.492, 1.2, 0]);                         // rear door split
  [-1, 1].forEach(k => { m.box('black', [.012, 1.2, .01], [.3, 1.15, k * (W / 2 + .004)]); m.box('black', [.012, 1.25, .01], [-.75, 1.15, k * (W / 2 + .004)]); m.box('black', [1.0, .02, .015], [-.2, 1.72, k * (W / 2 + .004)]); });
  mirrors(m, 1.65, 1.35, .98);
  [-1, 1].forEach(k => m.box('black', [2.6, .03, .05], [-1.0, 1.985, k * .7]));
  [[fx, 1], [fx, -1], [rx, 1], [rx, -1]].forEach(([x, k]) => tyre(m, x, k * (W / 2 - .12), wr, .215));
  await save(m, {n: 'Van (Transit Custom size)', s: '5.0 × 2.0 m', spec: 'Ford Transit Custom L1H1: about 4.97 L x 1.99 W (excl. mirrors) x 1.97 H m, wheelbase 2.93 m', replaces: 'van', variants: VARIANTS_VAN});
}

if (!ONLY) fs.writeFileSync(`${OUT}/manifest.js`, '// Generated by tools/popup-models/models.mjs. Do not edit by hand.\n' +
  '// size = [x, y, z] in metres at rotation 0; tris and kb are for checking phone cost.\n' +
  'export const POPUP_MODELS = ' + JSON.stringify(R, null, 1) + ';\n');
