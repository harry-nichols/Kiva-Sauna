// Pop-up element models for the Kiva sauna site planner. Units: metres, Y up, origin on the ground at the
// centre of the footprint. Long axis along X; the "front" faces +X (vehicles, trailer) or +Z (seats, signs).
import {saunaBlue, SIZE as BLUE} from './sauna-blue.mjs';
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
 "changing_area": "Curtain faces +Z; bench and hooks on the back wall at -Z; solid boarded ends at +X and -X. Origin: ground, centre of the footprint.",
 "changing3": "Row along X; curtains face +Z. Origin: ground, centre of the row.",
 "woodstore": "Open log face looks +Z; roof falls toward +Z. Origin: ground, centre.",
 "steps": "Climb from +Z towards -Z (taller tread at -Z). Origin: ground, centre.",
 "beanbag": "Round. Origin: ground, centre.",
 "rug": "2.3 m along X, 1.6 m along Z. Origin: ground, centre.",
 "car": "Long side along X, bonnet +X. Origin: ground, centre.",
 "van": "Long side along X, bonnet +X. Origin: ground, centre."
};
const R = [];
async function save(m, meta) {
  const b = m.bounds(), s = b.getSize(new THREE.Vector3());
  const bytes = await m.write(`${OUT}/${m.name}.glb`);
  R.push({key: m.name, file: `${m.name}.glb`, n: meta.n, s: meta.s, size: [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)], spec: meta.spec, facing: FACING[m.name], replaces: meta.replaces || null, variants: meta.variants ? meta.variants.map(([n, c]) => ({n, color: '#' + c.toString(16).padStart(6, '0')})) : undefined, tris: m.stats(), kb: +(bytes / 1024).toFixed(1)});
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
// Converted horseboxes from Wildwood Sauna (Frome). The supplier publishes no external sizes, so these are
// ESTIMATES from their photos and typical sizes of the trailers they are built from. Change the numbers in
// WILDWOOD below and rebuild. Both need level ground of at least 6.5 x 2.5 m (supplier), which the drawbar,
// the body and the lowered rear ramp fill.
//   Blue Sauna (seats 10): see sauna-blue.mjs, the first of the photoreal rebuilds. Round-topped double horsebox (Rice style), dark blue ribbed sides, timber upper rear
//     with a glass door between two round windows, parallel benches, skylight, wood stove.
//   Black Sauna (seats 5): smaller round-topped horsebox, smooth dark sides, timber rear with a dark-glass
//     sliding door, L-shaped benches, skylight, wood stove.
const WILDWOOD = {
  sauna_black: {L: 3.1, W: 1.75, H: 1.95, r: .38, overall: 4.25, ramp: 1.2, shell: 0x1e1e20, ribs: false, round: false, sliding: true, wheel: .29},
};
function wildwood(key, P) {
  const m = palette(new Model(key));
  m.mat('shell', {color: P.shell, roughness: .55, metalness: .25});
  m.mat('rib', {color: P.shell, roughness: .5, metalness: .3});
  m.mat('oiled', {color: 0x8a5a34, roughness: .6});           // oiled timber on the rear face
  m.mat('oiled2', {color: 0x74492a, roughness: .6});
  m.mat('dglass', {color: 0x151c22, roughness: .05, metalness: .6});
  m.mat('skyl', {color: 0x9fb4c2, roughness: .05, metalness: .5});
  m.mat('reflector', {color: 0xc01010, emissive: 0x400000, emissiveStrength: .3, roughness: .3});
  // Layout along X: rear (door, ramp) at -X, drawbar at +X. The body + drawbar is centred on the origin.
  const {L, W, H, r} = P, y0 = .55, xr = -P.overall / 2, xf = xr + L, x0 = (xr + xf) / 2;
  // body shell: rounded-top cross-section extruded along X
  const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H - r);
  s.absarc(W / 2 - r, H - r, r, 0, Math.PI / 2, false); s.lineTo(-W / 2 + r, H); s.absarc(-W / 2 + r, H - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-W / 2, 0);
  m.extrude('shell', s, L, [x0, y0, 0], [0, 90, 0]);
  // vertical ribs on the sides and over the roof (blue), or a plain rubbing strip (black)
  if (P.ribs) for (let x = xr + .15; x < xf - .1; x += .45) {
    const rib = new THREE.Shape(); rib.moveTo(-W / 2 - .02, 0); rib.lineTo(-W / 2 - .02, H - r);
    rib.absarc(-W / 2 + r, H - r, r + .02, Math.PI, Math.PI / 2, true); rib.lineTo(W / 2 - r, H + .02); rib.absarc(W / 2 - r, H - r, r + .02, Math.PI / 2, 0, true);
    rib.lineTo(W / 2 + .02, 0); rib.lineTo(W / 2, 0); rib.lineTo(W / 2, H - r); rib.absarc(W / 2 - r, H - r, r, 0, Math.PI / 2, false);
    rib.lineTo(-W / 2 + r, H); rib.absarc(-W / 2 + r, H - r, r, Math.PI / 2, Math.PI, false); rib.lineTo(-W / 2, 0);
    m.extrude('rib', rib, .05, [x, y0, 0], [0, 90, 0]);
  }
  [-1, 1].forEach(k => m.box('black', [L, .06, .03], [x0, y0 + .05, k * (W / 2 + .015)]));
  // rear face: oiled timber boards on the upper part, lowered ramp below
  const doorW = P.sliding ? .7 : .62, doorH = H - .3, doorZ = P.sliding ? .25 : 0;
  for (let y = 0; y < H - .05; y += .15) {
    const half = Math.min(W / 2 - .03, y > H - r ? (W / 2 - r) + Math.sqrt(Math.max(0, r * r - (y + .075 - (H - r)) ** 2)) - .03 : W / 2 - .03);
    // boards either side of the door opening
    const l = -half, rr = half, d0 = doorZ - doorW / 2 - .04, d1 = doorZ + doorW / 2 + .04;
    const segs = y < doorH + .02 ? [[l, d0], [d1, rr]] : [[l, rr]];
    for (const [a, b] of segs) if (b - a > .04) m.box(shade('oiled', Math.round(y / .15)), [.03, .14, b - a], [xr - .015, y0 + y + .07, (a + b) / 2]);
  }
  // door: glass door (blue) or dark-glass sliding door on a top rail (black)
  m.box('oiled2', [.04, doorH + .06, doorW + .08], [xr - .02, y0 + doorH / 2 + .02, doorZ]);
  m.box('dglass', [.02, doorH - .06, doorW - .06], [xr - .045, y0 + doorH / 2 + .02, doorZ]);
  if (P.sliding) { m.box('black', [.05, .05, doorW * 2 + .1], [xr - .06, y0 + doorH + .09, doorZ - doorW / 2]); }
  else m.cyl('steel', .015, .015, .2, [xr - .07, y0 + doorH / 2, doorW / 2 - .1], [0, 0, 0], 6);
  // round windows either side of the door (blue)
  if (P.round) [-1, 1].forEach(k => {
    const z = k * (doorW / 2 + .36), y = y0 + 1.35;
    m.cyl('steel', .23, .23, .05, [xr - .02, y, z], [0, 0, 90], 24);
    m.cyl('dglass', .19, .19, .06, [xr - .025, y, z], [0, 0, 90], 24);
  });
  // lower rear: open ramp lying as a deck down to the ground, with side gates folded back
  const rampLen = P.ramp, drop = y0, ang = Math.atan2(drop, rampLen);
  m.beam('oiled', W - .1, .05, [xr, drop - .02, 0], [xr - rampLen, .03, 0]);
  for (let i = 1; i < 6; i++) { const t = i / 6; m.box('black', [.03, .025, W - .12], [xr - rampLen * t, drop * (1 - t) + .045 - .02 * t, 0], [0, 0, ang * 180 / Math.PI]); }
    // front: plain, with a small window
  m.box('dglass', [.02, .3, .7], [xf + .012, y0 + 1.45, 0]);
  // roof skylight and wood-stove flue (front end)
  m.box('black', [.95, .06, .75], [x0 - .2, y0 + H + .03, 0]);
  m.box('skyl', [.85, .02, .65], [x0 - .2, y0 + H + .065, 0]);
  m.cyl('steel', .075, .075, .9, [xf - .55, y0 + H + .4, W / 2 - .5], [0, 0, 0], 12);
  m.cyl('black', .13, .13, .04, [xf - .55, y0 + H + .87, W / 2 - .5], [0, 0, 0], 12);
  // chassis, twin axle wheels and mudguards
  [-.6, .6].forEach(z => m.box('galv', [L, .12, .08], [x0, .45, z]));
  const wr = P.wheel, wz = W / 2 - .12;
  const ax = x0 + .15;
  [-.33, .33].forEach(dx => [-1, 1].forEach(k => wheel(m, ax + dx, wr, k * wz, wr, .17)));
  [-1, 1].forEach(k => m.box('black', [1.45, .03, .24], [ax, .7, k * wz]));
  // lights and reflectors on the rear corners
  [-1, 1].forEach(k => { m.box('lightR', [.04, .12, .18], [xr - .02, y0 + .3, k * (W / 2 - .12)]); m.add('reflector', new THREE.CircleGeometry(.07, 3), [xr - .045, y0 + .1, k * (W / 2 - .2)], [0, -90, 90]); });
  // A-frame drawbar, hitch, jockey wheel, corner steadies
  const hx = xr + P.overall;
  m.rod('galv', .04, [xf, .45, .55], [hx - .25, .45, .04]); m.rod('galv', .04, [xf, .45, -.55], [hx - .25, .45, -.04]);
  m.box('galv', [.3, .1, .12], [hx - .15, .45, 0]); m.cyl('black', .06, .06, .06, [hx - .03, .48, 0], [90, 0, 0], 12);
  m.cyl('galv', .03, .03, .55, [hx - .7, .3, .15]); wheel(m, hx - .7, .1, .15, .1, .06, 'galv');
  [[xr + .15, .6], [xr + .15, -.6], [xf - .15, .6], [xf - .15, -.6]].forEach(([x, z]) => m.box('galv', [.04, .4, .04], [x, .2, z]));
  return m;
}
{
  const P = BLUE, m = saunaBlue(P);
  m.bake({skip: ['pane', 'sky', 'glow']});
  await save(m, {n: 'Wildwood Blue Sauna (10)', s: `${P.overall + P.ramp} × ${P.W + .5} m est.`,
    spec: `ESTIMATE from supplier photos: round-topped double horsebox, body ${P.L} x ${P.W} x ${(P.H + P.floor).toFixed(2)} m high, about ${P.W + .5} m over the mudguards, ${P.overall} m with drawbar, ${P.ramp} m ramp/deck at the door end. Seats 10. Needs 6.5 x 2.5 m level ground.`});
}
{
  const P = WILDWOOD.sauna_black, m = wildwood('sauna_black', P);
  await save(m, {n: 'Wildwood Black Sauna (5)', s: `${P.overall + P.ramp} × ${P.W} m est.`,
    spec: `ESTIMATE from supplier photos: smaller round-topped horsebox, body ${P.L} x ${P.W} x ${P.H + .55} m high, ${P.overall} m with drawbar, ${P.ramp} m ramp/deck at the door end. Seats 5. Needs 6.5 x 2.5 m level ground.`});
}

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
  const prof = [[0, 0], [0, .05]];
  for (let y = .08; y < H - .1; y += .11) prof.push([0, y], [.012, y + .025], [.012, y + .055], [0, y + .08]);
  prof.push([0, H - .04], [.018, H - .02], [.022, H], [.012, H + .015], [-.005, H + .01], [-.008, H - .01], [-.008, .03]);
  const N = L === W ? 56 : 64;
  const rings = prof.map(([o, y]) => stadium(L, W, o, N).map(([x, z]) => [x + pos[0], y + pos[1], z + pos[2]]));
  const pos3 = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = rings[j][i], b = rings[j][(i + 1) % N], c = rings[j + 1][(i + 1) % N], d = rings[j + 1][i];
    pos3.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos3, 3));
  // smooth normals around the tub, crisp between profile bands
  g.computeVertexNormals();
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
  const m = palette(new Model('plunge'));
  tub(m, 1.83, .61, .61);
  stepBox(m, .6, 0, .61 / 2 + .31);
  await save(m, {n: 'Plunge tub, oval + steps', s: '1.8 × 0.6 m tub', spec: 'Tarter WT226 galvanised oval stock tank, 2 x 2 x 6 ft (1.83 x 0.61 x 0.61 m, 170 US gal / 640 L), with a 2-tread timber step', replaces: 'plunge'});
}
{
  const m = palette(new Model('plunge_round'));
  tub(m, 1.83, 1.83, .61);
  stepBox(m, .6, 0, 1.83 / 2 + .3);
  await save(m, {n: 'Plunge tub, round + steps', s: '1.8 m across', spec: 'CountyLine round galvanised stock tank, 6 ft x 2 ft (1.83 m across, 0.61 m deep, 390 US gal / 1,475 L), with a 2-tread timber step'});
}

/* ---------- 3. Decking and boardwalk ---------- */
// UK softwood decking boards 144 x 28 mm on 47 x 100 mm joists at 400 mm centres; 6 mm gaps.
{
  const m = palette(new Model('deck'));
  const S = 3, pitch = .15, top = .15;
  for (let i = 0; i < 20; i++) m.box(shade('timber', Math.floor(rand() * 3)), [S - .004, .028, .144], [0, top - .014, -S / 2 + .075 + i * pitch]);
  for (let x = -S / 2 + .05; x <= S / 2; x += .4) m.box('timber2', [.047, .1, S - .02], [Math.min(x, S / 2 - .03), top - .028 - .05, 0]);
  m.box('timber2', [S, .1, .022], [0, top - .078, S / 2 - .011]); m.box('timber2', [S, .1, .022], [0, top - .078, -S / 2 + .011]);
  for (const x of [-1.2, 0, 1.2]) for (const z of [-1.2, 0, 1.2]) m.box('black', [.2, .022, .2], [x, .011, z]);
  await save(m, {n: 'Decking platform', s: '3 × 3 m', spec: '144 x 28 mm grooved softwood boards, 47 x 100 mm joists at 400 mm centres, 150 mm high on pads', replaces: 'deck'});
}
{
  const m = palette(new Model('boardwalk'));
  const Lx = 2.4, Wz = 1.2, pitch = .15, top = .12;
  for (let i = 0; i < 16; i++) m.box(shade('timber', Math.floor(rand() * 3)), [.144, .028, Wz], [-Lx / 2 + .075 + i * pitch, top - .014, 0]);
  [-.5, 0, .5].forEach(z => m.box('timber2', [Lx, .09, .047], [0, top - .028 - .045, z]));
  await save(m, {n: 'Boardwalk section', s: '2.4 × 1.2 m', spec: 'Modular boardwalk: 144 x 28 mm boards across three 47 x 90 mm runners, 120 mm high'});
}

/* ---------- 4. Seating ---------- */
// Chunky rustic bench like the concept render: 1.8 m long, 0.38 m deep, 0.45 m seat height.
{
  const m = palette(new Model('bench'));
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
  const m = palette(new Model('chair'));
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
  const m = palette(new Model('lowtable'));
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
  const m = palette(new Model('festoon'));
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
  const m = palette(new Model('festoon_bay'));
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
  const m = palette(new Model('sign'));
  m.mat('face', {color: 0xffffff, roughness: .8, map: 'tex/sign_entrance.jpg'});
  [-.55, .55].forEach(x => { m.boxB('oak2', [.09, 1.85, .09], [x, 0, 0]); m.box('oak2', [.12, .03, .12], [x, 1.865, 0]); });
  m.box('stain2', [1.24, .84, .04], [0, 1.35, .05]);
  m.add('face', new THREE.PlaneGeometry(1.2, .8), [0, 1.35, .0705]);
  m.box('oak', [1.34, .05, .1], [0, 1.795, .05]);
  await save(m, {n: 'Entrance sign', s: '1.2 × 0.8 m board', spec: '1.2 x 0.8 m painted board on two 90 mm posts, 1.85 m high. Wording is a placeholder.', replaces: 'sign'});
}
{
  const m = palette(new Model('signpost'));
  m.mat('face', {color: 0xffffff, roughness: .8, map: 'tex/sign_plunge.jpg'});
  m.boxB('oak2', [.075, 1.3, .075], [0, 0, 0]);
  m.box('stain2', [.52, .22, .03], [0, 1.12, .053]);
  m.add('face', new THREE.PlaneGeometry(.5, .2), [0, 1.12, .0685]);
  await save(m, {n: 'Post sign, Cold plunge', s: '0.5 m board', spec: '0.5 x 0.2 m board on a 75 mm post, 1.3 m high'});
}
{
  const m = palette(new Model('infoboard'));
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
  const m = palette(new Model('changing')); booths(m, 1);
  await save(m, {n: 'Changing booth', s: '1.0 × 0.9 m', spec: 'Open-topped timber booth, 1.0 x 0.9 x 2.0 m, bench, hooks and linen curtain', replaces: 'changing'});
}
{
  const m = palette(new Model('changing3')); booths(m, 3);
  await save(m, {n: 'Changing booths, row of 3', s: '3.0 × 0.9 m', spec: 'Three booths in a row, 3.0 x 0.9 x 2.0 m'});
}

/* ---------- 7b. Larger curtained changing area ---------- */
// One shared open-topped space, 2.55 m wide and 1.8 m deep, with a full-width curtain drawn part open so you can see in.
// Sits in a clear depth of 1.85 m, and two fit side by side in 5.3 m.
{
  const m = palette(new Model('changing_area')), W = 2.55, D = 1.8, H = 2.0, zb = -D / 2, zc = D / 2 - .06, xi = W / 2 - .07;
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

/* ---------- 8. Wood store ---------- */
// Log store 1.5 m wide, 0.6 m deep, 1.6 m to the back of a pent roof; two bays of 33 cm sauna logs.
{
  const m = palette(new Model('woodstore'));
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
  const m = palette(new Model('steps'));
  stepBox(m, .6, 0, 0);
  await save(m, {n: 'Step stool, 2 tread', s: '0.6 × 0.5 m', spec: 'Two-tread timber step, 0.6 W x 0.5 D m, treads at 0.22 and 0.44 m'});
}
{
  const m = palette(new Model('beanbag'));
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
  const m = palette(new Model('rug'));
  m.mat('jute', {color: 0xb09468, roughness: 1});
  m.mat('jute2', {color: 0x9c8058, roughness: 1});
  m.box('jute', [2.3, .012, 1.6], [0, .006, 0]);
  m.box('jute2', [2.3, .013, .05], [0, .0065, .75]); m.box('jute2', [2.3, .013, .05], [0, .0065, -.75]);
  m.box('jute2', [.05, .013, 1.6], [1.125, .0065, 0]); m.box('jute2', [.05, .013, 1.6], [-1.125, .0065, 0]);
  await save(m, {n: 'Jute rug', s: '2.3 × 1.6 m', spec: 'Standard 160 x 230 cm jute rug'});
}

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
  const m = palette(new Model('bikerack'));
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
  const m = palette(new Model('bike'));
  m.mat('frame', {color: 0x2f5d50, roughness: .4, metalness: .4});
  vehicleMats(m, 0x000000);
  bicycle(m, 0, 0);
  await save(m, {n: 'Bicycle', s: '1.75 m', spec: 'Typical 700c hybrid bike, about 1.75 m long, 0.6 m across the bars, 1.0 m high'});
}

// Family hatchback: VW Golf Mk8 published size 4.284 x 1.789 x 1.456 m, wheelbase 2.636 m, 205/55 R16.
{
  const m = palette(new Model('car')); vehicleMats(m, VARIANTS_CAR[0][1]);
  const L = 4.284, W = 1.789, fx = 1.31, rx = fx - 2.636, wr = .316;
  loftBody(m, {L, W, sill: .3, tumble: .13, arches: [[fx, .375, wr], [rx, .375, wr]],
    belt: [[2.142, .62], [2.0, .74], [1.3, .9], [0, .96], [-1.7, 1.0], [-2.05, .98], [-2.142, .86]],
    top: [[2.142, .62], [2.0, .74], [1.3, .91], [.35, 1.40], [0, 1.44], [-1.35, 1.456], [-1.8, 1.38], [-2.08, 1.0], [-2.142, .86]],
    pillars: [[-.12, -.02], [-1.52, -1.3]], sideGlass: x => x < 1.18 && x > -1.98});
  // lights, grille, plates, bumpers
  [-1, 1].forEach(k => {
    m.box('lightW', [.06, .07, .34], [2.105, .7, k * .56], [0, -k * 12, 0]);
    m.box('lightR', [.05, .09, .3], [-2.12, .9, k * .62], [0, k * 8, 0]);
    m.box('amber', [.04, .03, .06], [1.98, .62, k * .82]);
  });
  m.box('black', [.05, .12, .9], [2.13, .52, 0]); m.box('black', [.05, .13, 1.6], [2.11, .34, 0]); m.box('black', [.05, .12, 1.6], [-2.12, .36, 0]);
  m.box('plateW', [.02, .11, .52], [2.155, .45, 0]); m.box('plateY', [.02, .11, .52], [-2.155, .62, 0]);
  mirrors(m, 1.05, 1.0, .85);
  m.box('black', [.03, .02, 1.0], [-1.0, 1.47, .45]); m.box('black', [.03, .02, 1.0], [-1.0, 1.47, -.45]);
  [[fx, 1], [fx, -1], [rx, 1], [rx, -1]].forEach(([x, k]) => tyre(m, x, k * (W / 2 - .115), wr, .205));
  await save(m, {n: 'Car (hatchback)', s: '4.3 × 1.8 m', spec: 'VW Golf Mk8: 4.284 L x 1.789 W x 1.456 H m, wheelbase 2.636 m, 205/55 R16', replaces: 'car', variants: VARIANTS_CAR});
}
// Medium panel van: Ford Transit Custom L1H1: about 4.97 x 1.99 x 1.97 m, wheelbase 2.93 m, 215/65 R16.
{
  const m = palette(new Model('van')); vehicleMats(m, VARIANTS_VAN[0][1]);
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
  m.box('black', [.06, .2, 1.1], [2.45, .66, 0]); m.box('black', [.08, .18, 1.94], [2.46, .42, 0]); m.box('black', [.08, .16, 1.94], [-2.49, .42, 0]);
  m.box('plateW', [.02, .11, .52], [2.505, .44, 0]); m.box('plateY', [.02, .11, .52], [-2.535, .62, 0]);
  m.box('black', [.02, 1.45, .015], [-2.492, 1.2, 0]);                         // rear door split
  [-1, 1].forEach(k => { m.box('black', [.012, 1.2, .01], [.3, 1.15, k * (W / 2 + .004)]); m.box('black', [.012, 1.25, .01], [-.75, 1.15, k * (W / 2 + .004)]); m.box('black', [1.0, .02, .015], [-.2, 1.72, k * (W / 2 + .004)]); });
  mirrors(m, 1.65, 1.35, .98);
  [-1, 1].forEach(k => m.box('black', [2.6, .03, .05], [-1.0, 1.985, k * .7]));
  [[fx, 1], [fx, -1], [rx, 1], [rx, -1]].forEach(([x, k]) => tyre(m, x, k * (W / 2 - .12), wr, .215));
  await save(m, {n: 'Van (Transit Custom size)', s: '5.0 × 2.0 m', spec: 'Ford Transit Custom L1H1: about 4.97 L x 1.99 W (excl. mirrors) x 1.97 H m, wheelbase 2.93 m', replaces: 'van', variants: VARIANTS_VAN});
}

fs.writeFileSync(`${OUT}/manifest.js`, '// Generated by tools/popup-models/models.mjs. Do not edit by hand.\n' +
  '// size = [x, y, z] in metres at rotation 0; tris and kb are for checking phone cost.\n' +
  'export const POPUP_MODELS = ' + JSON.stringify(R, null, 1) + ';\n');
