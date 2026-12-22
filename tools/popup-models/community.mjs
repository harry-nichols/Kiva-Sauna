// Things volunteers, schools and neighbours could build for the site: woven screens and an arch, a dead hedge, named log seats, a bug hotel,
// the reserve map, homes for wildlife, and the Vision's discovery wall, trail, viewing screen, volunteer base and plant stall.
// Also the hooded lights. Generic designs at sensible sizes; nothing here is a product. Pictures: mktex-community.py.
import {THREE} from './kit.mjs';
import {POST, RAIL, spaced} from '../../models/popup/string-lights.js';

const D = Math.PI / 180;
export async function communityModels(real, save) {
  const make = name => { const m = real(name);
    m.mat('willow', {color: 0x7d5f42, roughness: 1}); m.mat('willow2', {color: 0x95765a, roughness: 1}); m.mat('soil', {color: 0x4a3c30, roughness: 1}); m.mat('brick', {color: 0x9a5a45, roughness: 1}); m.mat('stone', {color: 0x9a968c, roughness: 1});
    m.mat('moss', {color: 0x66803e, roughness: 1}); m.mat('leaf.flat', {color: 0x7a7440, roughness: 1, doubleSide: true}); m.mat('green.flat', {color: 0x628a3c, roughness: 1, doubleSide: true}); m.mat('iron', {color: 0x26272a, roughness: .6, metalness: .4}); m.mat('straw', {color: 0xc4aa6c, roughness: 1});
    m.mat('pot', {color: 0x8a5a40, roughness: .9}); m.mat('pink.flat', {color: 0xc8789a, roughness: 1, doubleSide: true}); m.mat('blue.flat', {color: 0x6d7fc0, roughness: 1, doubleSide: true}); m.mat('white.flat', {color: 0xeceadc, roughness: 1, doubleSide: true}); m.mat('pv', {color: 0x10182c, roughness: .15, metalness: .5});
    return m; };
  const R = m => (a, b) => a + (b - a) * m.rand();
  // a picture on a flat panel; u0..u1 takes a slice of a strip
  const face = (m, map, w, h, pos, rot, [u0, u1] = [0, 1], geo = new THREE.PlaneGeometry(w, h)) => { const k = 'face.' + map.replace(/\W/g, ''); if (!m.mats.has(k)) m.mat(k, {color: 0xffffff, roughness: .8, map: 'tex/' + map}); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0)); m.add(k, geo, pos, rot); };
  const log = (m, a, b, r, seg = 9) => { m.rod('bark', r, a, b, seg); const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(); for (const [p, s] of [[a, -1], [b, 1]]) { const c = new THREE.CircleGeometry(r * .94, seg); c.lookAt(d.clone().multiplyScalar(s)); m.add('endgrain', c, p.map((v, i) => v + d.getComponent(i) * s * .003)); } };
  // Rods woven in and out of stakes along a line: at(t) gives [x, z] and the side it faces, t 0..1
  const weave = (m, at, n, y0, y1, step = .045, thick = .013) => { const r = R(m);
    for (let i = 0; i < n; i++) { const [x, z] = at(i / (n - 1)); m.rod('bark', .02, [x, 0, z], [x + r(-.01, .01), y1 + r(.04, .14), z], 6); }
    for (let k = 0, y = y0; y < y1; k++, y += step) { const pts = []; for (let i = 0; i < n; i++) { const [x, z, nx, nz] = at(i / (n - 1)), s = (i + k) % 2 ? 1 : -1; pts.push(new THREE.Vector3(x + nx * s * .026, y + r(-.008, .008), z + nz * s * .026)); }
      m.add(k % 3 ? 'willow' : 'willow2', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), (n - 1) * 2, thick * r(.85, 1.3), 4), undefined, undefined, undefined, {tint: r(.75, 1.2)}); } };
  const blades = (m, mat, n, spot, h, w = .014) => { const q = [], r = R(m); for (let i = 0; i < n; i++) { const [x, y, z] = spot(), a = r(0, 6.28), l = h * r(.6, 1.2), dx = Math.cos(a), dz = Math.sin(a), t = [x + dx * l * .35, y + l, z + dz * l * .35]; q.push({p: [[x - dz * w, y, z + dx * w], [x + dz * w, y, z - dx * w], t, t], uv: [[0, 0], [.02, 0], [.01, l], [.01, l]], t: r(.7, 1.3)}); } m.quads(mat, q); };
  const heads = (m, mat, n, spot, s) => { const q = [], r = R(m); for (let i = 0; i < n; i++) { const [x, y, z] = spot(), k = s * r(.7, 1.2); q.push({p: [[x - k, y, z - k], [x + k, y + r(-.01, .01), z - k], [x + k, y, z + k], [x - k, y, z + k]], uv: [[0, 0], [.1, 0], [.1, .1], [0, .1]], t: r(.85, 1.15)}); } m.quads(mat, q); };
  const roof = (m, w, d, y, pitch = 28, mat = 'timber2') => { const a = pitch * D, l = d / 2 / Math.cos(a); for (const s of [-1, 1]) for (let i = 0; i < Math.ceil(l / .12); i++) { const u = (i + .5) * l / Math.ceil(l / .12); m.box(mat, [w, .018, l / Math.ceil(l / .12) + .02], [0, y - u * Math.sin(a) + .012, s * u * Math.cos(a)], [s * (pitch - 4), 0, 0]); } };

  { const m = make('woven_screen'); weave(m, t => [-.9 + 1.8 * t, 0, 0, 1], 9, .1, 1.62); for (const x of [-.78, .78]) { m.beam('timber2', .09, .06, [x, .03, -.35], [x, .03, .35]); m.box('stone', [.22, .13, .2], [x, .12, -.24]); m.box('stone', [.2, .12, .22], [x, .12, .24]); }
    await save(m, {n: 'Woven willow screen', s: '1.8 × 1.7 m', facing: 'Runs along X. Origin: ground, centre.', spec: 'Hurdle of willow or hazel rods woven round nine stakes, 1.8 m long and about 1.7 m high. Stands on weighted feet, so nothing is dug in.'}); }
  { const m = make('willow_arch'), r = R(m), W = 1.15;
    for (const s of [-1, 1]) weave(m, t => [s * W, -.45 + .9 * t, 1, 0], 6, .08, 1.15, .05);
    for (let i = 0; i < 6; i++) { const z = -.45 + .18 * i, p = []; for (let k = 0; k <= 14; k++) { const a = Math.PI * k / 14; p.push(new THREE.Vector3(-W * Math.cos(a) * 1.0 + r(-.02, .02), 1.15 + Math.sin(a) * 1.35 + r(-.02, .02), z + r(-.03, .03))); } m.add('bark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 18, .02, 5)); }
    for (let k = 1; k < 14; k++) { const a = Math.PI * k / 14; m.rod('willow2', .011, [-W * Math.cos(a), 1.15 + Math.sin(a) * 1.35 + r(-.03, .03), -.56], [-W * Math.cos(a), 1.15 + Math.sin(a) * 1.35 + r(-.03, .03), .56], 4); }
    for (const d of [-1, 1]) for (let k = 0; k < 5; k++) { const p = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, t = .5 + .5 * Math.sin(i * 1.3 + k * 1.7) * d; p.push(new THREE.Vector3(-W * Math.cos(a) * 1.03, 1.15 + Math.sin(a) * 1.39, -.45 + .9 * t)); } m.add('willow', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, .011, 4)); }
    await save(m, {n: 'Woven welcome arch', s: '2.4 × 1.1 m', facing: 'Walk through along Z; 2.2 m clear between the sides. Origin: ground, centre.', spec: 'Coppiced poles bent into an arch 2.5 m high with woven sides, 2.2 m clear width. Held by weighted feet rather than dug in.'}); }
  { const m = make('dead_hedge'), r = R(m);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.rod('bark', .032, [-1.15 + i * .575, 0, s * .3], [-1.15 + i * .575 + r(-.03, .03), r(.95, 1.1), s * .29], 6);
    for (let i = 0; i < 120; i++) { const y = .03 + (i / 120) * .82, x = r(-.75, .75), l = r(.35, .62), z = r(-.22, .22), a = r(-.16, .16); m.rod(i % 4 ? 'bark' : 'willow2', r(.008, .03), [x - l, y + r(-.04, .04), z - l * a], [x + l, y + r(-.06, .1), z + l * a], 5); }
    for (let i = 0; i < 40; i++) { const x = r(-1.1, 1.1), z = r(-.2, .2), y = r(.4, .9); m.rod('willow', .006, [x, y, z], [x + r(-.35, .35), y + r(.05, .3), z + r(-.25, .25)], 3); }
    blades(m, 'leaf.flat', 160, () => [r(-1.15, 1.15), r(.1, .9), r(-.26, .26)], .07, .03);
    await save(m, {n: 'Dead hedge', s: '2.4 × 0.7 m', facing: 'Runs along X. Origin: ground, centre.', spec: 'Cut branches stacked between two rows of stakes, about 1 m high. Shelter for wrens, hedgehogs and insects; topped up as it rots down.'}); }
  const NAMES = 5;
  for (let i = 0; i < NAMES; i++) { const m = make('reserve_log' + (i ? '_' + (i + 1) : '')), r = .225, h = .43, seg = 18; for (let k = 0; k < i; k++) m.rand();
    m.add('bark', new THREE.LatheGeometry([[r * 1.06, 0], [r * 1.01, .1], [r, h - .02], [r * .97, h]].map(p => new THREE.Vector2(...p)), seg)); face(m, `log_name_${i + 1}.jpg`, 0, 0, [0, h + .002, 0], [-90, 0, 0], undefined, new THREE.CircleGeometry(r * .97, 28));
    await save(m, i ? {into: 'reserve_log'} : {n: 'Reserve log seat', s: '0.45 m', facing: 'Name reads from +Z. Origin: ground, centre.', spec: 'Sawn log 0.43 m high with a nature reserve’s name burned into the top; each copy takes the next of five names. The Trust would choose the reserves and supply the logs.'}); }
  { const m = make('bug_hotel'), r = R(m), w = 1.2, d = .34;
    for (const x of [-w / 2, 0, w / 2]) m.boxB('timber', [.05, 1.35, d], [x, .08, 0]); for (const y of [.1, .42, .74, 1.06, 1.38]) m.box('timber3', [w + .06, .035, d + .02], [0, y, 0]); m.box('stain', [w, 1.3, .015], [0, .74, -d / 2 + .01]);
    for (const x of [-.45, .45]) for (const z of [-.12, .12]) m.boxB('brick', [.2, .085, .1], [x, 0, z]);
    const cells = [[-.3, .44], [.3, .44], [-.3, .76], [.3, .76], [-.3, 1.08], [.3, 1.08], [-.3, .12], [.3, .12]];
    cells.forEach(([cx, y0], c) => { const t = c % 4;
      if (t === 0) for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) log(m, [cx - .23 + i * .066 + (j % 2) * .02, y0 + .035 + j * .068, -.12], [cx - .23 + i * .066 + (j % 2) * .02, y0 + .035 + j * .068, .13 + r(0, .03)], .031, 7);
      if (t === 1) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = cx - .13 + i * .26, y = y0 + .065 + j * .13; m.box('brick', [.24, .115, .22], [x, y, .02]); for (let k = 0; k < 3; k++) m.cyl('black', .019, .019, .01, [x - .07 + k * .07, y, .131], [90, 0, 0], 8); }
      if (t === 2) for (let i = 0; i < 60; i++) { const x = cx + r(-.24, .24), y = y0 + r(.02, .24); m.rod('straw', .008, [x, y, -.1], [x + r(-.01, .01), y + r(-.01, .01), .12 + r(0, .04)], 5); }
      if (t === 3) for (let i = 0; i < 34; i++) { const y = y0 + .02 + r(0, .24); m.rod('bark', r(.007, .016), [cx - .25 + r(0, .08), y, r(0, .15)], [cx + .25 - r(0, .08), y + r(-.03, .03), r(0, .15)], 5); } });
    roof(m, w + .24, d + .26, 1.72, 34, 'timber2'); for (const s of [-1, 1]) { const g = new THREE.Shape(); g.moveTo(-d / 2, 0); g.lineTo(d / 2, 0); g.lineTo(0, .22); g.closePath(); m.extrude('stain2', g, .02, [s * w / 2, 1.42, 0], [0, 90, 0]); }
    m.box('timber3', [w + .02, .17, .02], [0, 1.47, d / 2 + .005]); face(m, 'tiles.jpg', w, .15, [0, 1.47, d / 2 + .017]);
    await save(m, {n: 'Bug hotel with school tiles', s: '1.4 × 0.6 m', facing: 'Cells and painted tiles face +Z. Origin: ground, centre.', spec: 'Reclaimed boards filled with logs, bricks, straw and twigs, 1.8 m high, under a row of eight tiles painted by a class.'}); }
  { const m = make('reserve_board'), w = 2.02;
    for (const s of [-1, 1]) log(m, [s * (w / 2 + .06), 0, 0], [s * (w / 2 + .06), 2.12, 0], .06);
    m.box('timber', [w, 1.06, .04], [0, 1.33, 0]); for (const y of [.79, 1.87]) m.box('oak', [w + .02, .05, .075], [0, y, .01]); m.box('oak', [.045, 1.05, .075], [.155, 1.33, .01]);
    face(m, 'reserve_map.jpg', 1.1, .95, [-.43, 1.33, .024]); face(m, 'sightings.jpg', .75, .95, [.57, 1.33, .024]);
    roof(m, w + .42, .56, 2.24, 24, 'timber2'); m.box('oak2', [.8, .03, .16], [.57, .8, .1]); m.box('oak', [.13, .05, .08], [.87, .84, .11]);
    await save(m, {n: 'Reserve map and sightings board', s: '2.2 × 0.6 m', facing: 'Reads from +Z. Origin: ground, midway between the posts.', spec: 'Hand-painted sketch map of what to see on the reserve beside a chalkboard for today’s sightings, 2.2 m high with a small roof. Placeholder artwork, not agreed with the Trust.'}); }
  { const m = make('peg_rail'), r = R(m);
    for (const s of [-1, 1]) { log(m, [s * .82, 0, 0], [s * .82, 1.72, 0], .045); m.beam('timber2', .06, .05, [s * .82, .03, -.28], [s * .82, .03, .28]); }
    for (const y of [1.55, 1.15]) m.box('timber3', [1.68, .13, .035], [0, y, .02]);
    for (let i = 0; i < 7; i++) { const x = -.66 + i * .22, y = 1.55; m.rod('bark', .013, [x, y, .03], [x + r(-.02, .02), y + .05, .13], 6); m.rod('bark', .01, [x, y + .02, .08], [x + (i % 2 ? .05 : -.05), y + .09, .13], 5); }
    for (const [x, h, c] of [[-.44, .8, 'linen'], [.22, .68, 'fabric']]) { const q = []; for (let k = 0; k < 6; k++) { const a = x - .13 + k * .043, b = a + .043, za = .1 + (k % 2) * .025, zb = .1 + ((k + 1) % 2) * .025; q.push({p: [[a, 1.6 - h, za], [b, 1.6 - h, zb], [b, 1.6, zb], [a, 1.6, za]], uv: [[a, 0], [b, 0], [b, h], [a, h]]}); } m.mat('towel' + c + '.flat', {color: c === 'linen' ? 0xd9cfba : 0x8fa39a, roughness: 1, doubleSide: true}); m.quads('towel' + c + '.flat', q); }
    await save(m, {n: 'Branch peg rail', s: '1.7 × 0.6 m', facing: 'Pegs face +Z. Origin: ground, centre.', spec: 'Seven forked branches on reclaimed boards, for towels and robes. Free-standing, 1.7 m high.'}); }
  { const m = make('hedgehog_home'), r = R(m);
    m.box('timber', [.62, .3, .42], [0, .17, 0]); m.box('timber2', [.7, .025, .5], [0, .335, 0], [4, 0, 0]); m.box('timber3', [.17, .16, .22], [.17, .1, .3]); m.box('black', [.13, .12, .01], [.17, .09, .412]);
    m.add('moss', new THREE.SphereGeometry(.5, 14, 6, 0, 6.3, 0, 1.57), [-.04, .06, -.06], undefined, [1.02, .72, .78]);
    for (let i = 0; i < 26; i++) { const x = r(-.5, .4), z = r(-.4, .16), a = r(0, 6.28); m.rod('bark', r(.006, .012), [x, .3 + r(0, .08), z], [x + Math.cos(a) * .3, .1 + r(0, .2), z + Math.sin(a) * .22], 4); }
    blades(m, 'leaf.flat', 220, () => { const a = r(0, 6.28), k = r(.1, .5); return [-.06 + Math.cos(a) * k, .02 + .33 * (1 - k * 1.9) + .08, -.06 + Math.sin(a) * k * .72]; }, .08, .03);
    await save(m, {n: 'Hedgehog home', s: '0.9 × 0.7 m', facing: 'Tunnel opens at +Z. Origin: ground, centre.', spec: 'Untreated timber box with an entrance tunnel, covered with leaves and twigs. Best somewhere quiet and shady, and left alone.'}); }
  { const m = make('bird_box'); log(m, [0, 0, 0], [0, 2.5, 0], .05); m.box('timber3', [.16, .26, .15], [0, 2.3, .125]); m.box('timber', [.2, .02, .22], [0, 2.45, .14], [14, 0, 0]); m.cyl('black', .016, .016, .01, [0, 2.36, .202], [90, 0, 0], 10); m.box('timber2', [.06, .42, .02], [0, 2.3, .045]);
    await save(m, {n: 'Bird box on a pole', s: '0.2 m', facing: 'Hole faces +Z. Origin: ground, at the pole.', spec: 'Untreated timber nest box with a 32 mm hole, 2.3 m up a pole. Best facing between north and east.'}); }
  { const m = make('bat_box'); log(m, [0, 0, 0], [0, 4.6, 0], .07); for (const s of [0, 1]) { const z = s ? -1 : 1; m.box('timber3', [.24, .42, .12], [0, 4.2, z * .13]); m.box('timber', [.3, .025, .2], [0, 4.43, z * .15], [z * 14, 0, 0]); m.box('black', [.2, .01, .02], [0, 3.988, z * .15]); m.box('timber2', [.12, .2, .02], [0, 3.92, z * .08]); }
    await save(m, {n: 'Bat boxes on a pole', s: '0.3 m', facing: 'One box each at +Z and -Z. Origin: ground, at the pole.', spec: 'Two rough-sawn untreated boxes 4 m up. They can’t legally be opened without a licence once up, so the Trust should lead on these.'}); }
  { const m = make('hooded_light'), H = 2.25, p = [[0, 0, 0], [0, 1.5, 0], [0, H - .1, 0], [0, H, .12], [0, H - .03, .3]].map(v => new THREE.Vector3(...v)); m.add('iron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 26, .02, 7)); m.cyl('iron', .05, .06, .06, [0, .03, 0], undefined, 10);
    m.add('iron', new THREE.CylinderGeometry(.045, .13, .13, 20, 1, true), [0, H - .12, .3]); m.add('iron', new THREE.CylinderGeometry(.12, .035, .125, 20, 1, true).scale(-1, -1, 1), [0, H - .12, .3]); m.cyl('iron', .045, .045, .01, [0, H - .055, .3], undefined, 16); m.cyl('glow', .05, .05, .012, [0, H - .11, .3], undefined, 14); m.box('pv', [.16, .012, .12], [0, H + .03, -.03], [-14, 0, 0]);
    await save(m, {n: 'Hooded light, motion sensor', s: '0.4 m', facing: 'Lamp hangs toward +Z. Origin: ground, at the post.', spec: 'Rechargeable or solar lamp under a full hood, 2.1 m up on a post: very warm (2700 K or less), no light above or to the sides, off until someone walks by. An ecologist should approve the lights.'}); }

  /* ---------- String lights wound round the veranda's posts and front rail, in place of the Pop-up's lamps (Harry, 22 Dec 2026: "like christmas lights") ---------- */
  for (const [key, run, meta] of [['festoon_post', POST, {n: 'String lights round a post', s: '1.7 m', facing: 'Same on every side. Origin: ground, at the middle of the post.', spec: 'Low-voltage string of small, very warm bulbs wound four times round one of the veranda’s paired posts, from 0.3 to 2 m up. Tied on, not nailed.'}],
    ['festoon_rail', RAIL, {n: 'String lights along the rail', s: '3.2 m', facing: 'Run along X. Origin: ground below the middle of the rail.', spec: 'The same string wound six times round one bay of the veranda’s front rail, 2.1 m up.'}]]) {
    const m = make(key), n = run.turns * 16, pts = Array.from({length: n + 1}, (_, i) => new THREE.Vector3(...run.at(i / n)));
    m.add('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), n * 2, .003, 3)); for (const p of spaced(run, .15)) m.add('glow', new THREE.SphereGeometry(.013, 6, 5), p);
    await save(m, meta); }

  /* ---------- Plain canvas over the graffiti on the shed's north wall (Harry, 22 Dec 2026) ---------- */
  { const m = make('wall_canvas'), w = 3.44, y0 = .36, y1 = 2.62; m.mat('sheet', {color: 0xe8d6b0, roughness: 1, doubleSide: true}); m.mat('hem', {color: 0xcdb98f, roughness: 1, doubleSide: true}); m.mat('rope', {color: 0xc9b48a, roughness: 1});
    const fold = (x, k) => (1 - k) ** 3 * .012 * Math.cos((x + w / 2 - .12) / (w - .24) * 14 * Math.PI) + .022 * Math.sin(k * Math.PI) * (1 + .5 * Math.sin(x * 1.7 + 1)) + .014 * Math.sin(x * 5.3 + k * .8) * (.5 + .5 * Math.sin(x * 2.1));   // puckers at the ties, then a slack, slightly uneven belly
    const g = new THREE.PlaneGeometry(w, y1 - y0, 56, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, fold(p.getX(i), .5 - p.getY(i) / (y1 - y0))); g.computeVertexNormals(); m.add('sheet', g, [0, (y0 + y1) / 2, .02]);
    m.box('hem', [w, .05, .006], [0, y1 - .02, .034]); m.box('timber2', [w + .04, .045, .035], [0, y1 + .01, .005]); m.box('timber2', [w + .04, .05, .04], [0, y0, .025]);   // battens along the top and the bottom, so it doesn't flap
    for (let i = 0; i < 8; i++) { const x = -w / 2 + .12 + i * (w - .24) / 7; m.rod('rope', .005, [x, y1 - .03, .042], [x + .015, y1 + .075, .02], 5); m.cyl('steel', .013, .013, .006, [x, y1 - .035, .04], [90, 0, 0], 8); }
    await save(m, {n: 'Canvas over the wall', s: '3.5 × 2.3 m', facing: 'Hangs flat against a wall behind it, at -Z. Origin: ground, at the wall.', spec: 'Plain cotton canvas sheet with eyelets, tied to a batten under the eaves and held down by a second batten. A gap is left at the top and ends, so any bats or birds can still get out. Nothing is fixed to the boards.'}); }

  /* ---------- Entrance sign on the willow wall, facing the car park steps (Harry, 22 Dec 2026). Picture: make-wall-sign.cjs ---------- */
  { const m = make('wall_sign'), w = .9, h = 1.2, y = 1.2;
    m.box('timber2', [w + .02, h + .02, .024], [0, y, .012]); face(m, 'sign_wall.jpg', w, h, [0, y, .0255]);
    for (const s of [-1, 1]) { m.box('timber', [.05, h + .1, .045], [s * (w / 2 + .02), y, .022]); m.box('timber', [w + .09, .05, .045], [0, y + s * (h / 2 + .025), .022]); }
    for (const s of [-1, 1]) m.box('timber2', [w - .1, .07, .06], [0, y + s * .38, -.03]);   // battens tied to the wall's posts
    await save(m, {n: 'Entrance sign for a wall', s: '1 × 1.3 m', facing: 'Lettered face looks +Z, with the wall behind it at -Z. Origin: ground, at the wall.', spec: 'Painted board with the Sama logo and an arrow to the way in, 0.9 x 1.2 m in a timber frame, its middle 1.2 m up. Tied to the willow wall’s own posts, so it needs none of its own.'}); }

  /* ---------- Pop-up basics (Harry, 22 Dec 2026: "the bucket with a pull cord type" of shower, and "simply a stack of wood") ---------- */
  { const m = make('bucket_shower'), Y = 2.22, A = 14 * D, R0 = .15, R1 = .185, H = .34; m.mat('rope', {color: 0xc9b48a, roughness: 1});
    for (let i = 0; i < 6; i++) m.box(['timber', 'timber2', 'timber3'][i % 3], [.96, .025, .13], [0, .105, -.36 + i * .145]); for (const x of [-.42, 0, .42]) m.box('timber2', [.08, .09, .86], [x, .047, 0]);   // pallet to stand on
    for (const s of [-1, 1]) { m.boxB('oak2', [.085, 2.62, .085], [s * .56, 0, -.1]); m.beam('timber2', .1, .07, [s * .56, .035, -.52], [s * .56, .035, .42]); m.beam('timber2', .06, .05, [s * .56, .05, -.48], [s * .56, .85, -.12]);
      m.box('stone', [.2, .13, .2], [s * .56, .135, .3]); m.box('stone', [.2, .13, .2], [s * .56, .135, -.42]); }
    m.box('oak2', [1.3, .09, .09], [0, 2.6, -.1]); m.rod('iron', .012, [-.56, Y + .04, -.1], [.56, Y + .04, -.1], 8);   // top rail, and the bar the bucket tips on
    // The bucket: staves and two hoops, resting tipped a little toward the bather
    const at = (x, y, z) => { const c = Math.cos(A), n = Math.sin(A); return [x, Y + y * c - z * n, -.1 + y * n + z * c]; }, N = 14;
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, w = 2 * Math.PI * R1 / N * .98, g = new THREE.BoxGeometry(w, H, .02); g.rotateX(Math.atan2(R1 - R0, H)); g.translate(0, 0, (R0 + R1) / 2); g.rotateY(a); g.rotateX(A); g.translate(0, Y, -.1); m.add(['oak', 'timber', 'timber3'][i % 3], g); }
    for (const [y, r] of [[-.1, .172], [.1, .19]]) { const g = new THREE.CylinderGeometry(r + .004, r, .025, 28, 1, true); g.translate(0, y, 0); g.rotateX(A); g.translate(0, Y, -.1); m.add('iron', g); }
    { const g = new THREE.CylinderGeometry(R0, R0, .02, 24); g.translate(0, -H / 2 + .02, 0); g.rotateX(A); g.translate(0, Y, -.1); m.add('timber2', g); }
    { const g = new THREE.CircleGeometry(R1 - .02, 24); g.rotateX(-Math.PI / 2); g.translate(0, H / 2 - .06, 0); g.rotateX(A); g.translate(0, Y, -.1); m.add('pv', g); }
    const rim = at(0, H / 2, R1); m.rod('rope', .008, rim, [.02, 1.36, rim[2] + .05], 7); m.rod('oak', .018, [-.06, 1.35, rim[2] + .05], [.1, 1.35, rim[2] + .05], 9);   // the cord and its handle
    m.rod('black', .011, [.5, .1, -.16], [.5, 2.5, -.16], 7); m.rod('black', .011, [.5, 2.5, -.16], [.06, 2.5, -.16], 7); m.rod('black', .011, [.06, 2.5, -.16], [.06, 2.42, -.16], 7);   // hose that refills it
    await save(m, {n: 'Bucket shower with a pull cord', s: '1.3 × 1 m', facing: 'The bather stands on the pallet facing +Z; the cord hangs in front. Origin: ground, centre of the pallet.', spec: 'Wooden bucket on a bar between two posts, 2.6 m high. Pull the cord and it tips cold water over you, then a hose fills it again. Stands on weighted feet, so nothing is dug in.'}); }
  { const m = make('log_stack'), r = R(m), L = .36, W = 1.7; let y = .07;
    for (const z of [-.11, .11]) log(m, [-W / 2 - .03, .035, z], [W / 2 + .03, .035, z], .035);   // two poles keep it off the ground
    for (let row = 0; row < 9; row++) { const top = 1 - Math.max(0, row - 6) * .16; for (let i = 0; i < 16; i++) { const x = (-W / 2 + .055 + (i + (row % 2) * .5) * .106) * top, q = r(.043, .054); if (x > W / 2) continue; const z = r(-.02, .02); log(m, [x, y + q, z - L / 2], [x + r(-.006, .006), y + q, z + L / 2], q, 8); } y += .092; }
    for (const [x, z, a] of [[.55, .42, .5], [.82, .36, 1.2], [.3, .46, -.3]]) log(m, [x - Math.cos(a) * .17, .05, z - Math.sin(a) * .17], [x + Math.cos(a) * .17, .05, z + Math.sin(a) * .17], .05, 8);
    await save(m, {n: 'Stack of logs', s: '1.8 × 0.7 m', facing: 'Cut ends face +Z and -Z. Origin: ground, centre.', spec: 'About 140 split logs stacked on two poles, 0.9 m high. No store: a tarpaulin goes over it in the rain.'}); }

  /* ---------- Vision ---------- */
  { const m = make('discovery_wall'), w = 2.4, h = 1.3, y = 1.5; m.box('oak', [w + .12, h + .12, .05], [0, y, 0]); face(m, 'discovery.jpg', w, h, [0, y, .028]); m.box('black', [.4, .27, .03], [.95, 1.72, .045]); face(m, 'nestcam.jpg', .37, .235, [.95, 1.72, .062]);
    for (const x of [-1.1, 1.1]) m.boxB('oak2', [.07, 2.2, .05], [x, 0, -.02]); m.box('oak2', [w + .1, .035, .2], [0, .8, .1]);
    await save(m, {n: 'Discovery wall', s: '2.5 × 0.2 m', facing: 'Reads from +Z. Origin: ground, centre.', spec: 'Panel about the Trust’s reserves, the seasons and how to join in, with a small screen showing the nest box camera. Placeholder artwork, not agreed with the Trust.'}); }
  for (let i = 0; i < 5; i++) { const m = make('trail_post' + (i ? '_' + (i + 1) : '')), s = .15; m.boxB('oak2', [s, 1.0, s], [0, 0, 0]); m.box('oak2', [s, .02, s * 1.06], [0, 1.03, 0], [18, 0, 0]); face(m, 'trail_posts.jpg', .13, .2, [0, .84, s / 2 + .003], undefined, [i / 5, (i + 1) / 5]);
    await save(m, i ? {into: 'trail_post'} : {n: 'Nature trail post', s: '0.15 m', facing: 'Picture faces +Z. Origin: ground, centre.', spec: 'Oak post 1 m high with an animal or flower and a number cut into it; each copy takes the next of five. Children can take a rubbing.'}); }
  { const m = make('viewing_screen'), w = 2.6; for (const x of [-1.3, 0, 1.3]) log(m, [x, 0, 0], [x, 1.95, 0], .055);
    const slot = (x, y) => (Math.abs(y - 1.45) < .13 && x > -1.15 && x < -.15) || (Math.abs(y - 1.05) < .13 && x > .15 && x < 1.15); let n = 0;
    for (let y = .12; y < 1.85; y += .14, n++) for (const [a, b] of [[-1.28, -1.15], [-1.15, -.15], [-.15, .15], [.15, 1.15], [1.15, 1.28]]) if (!slot((a + b) / 2, y)) m.box(['timber', 'timber3', 'timber2'][n % 3], [b - a, .132, .025], [(a + b) / 2, y, .06]);
    m.box('oak', [1.0, .03, .2], [-.65, 1.27, -.06]); m.box('oak', [1.0, .03, .2], [.65, .87, -.06]); m.box('oak', [1.0, .05, .28], [.65, .45, -.42]); for (const x of [.25, 1.05]) m.boxB('oak2', [.07, .43, .22], [x, 0, -.42]);
    await save(m, {n: 'Wildlife viewing screen', s: '2.7 × 0.7 m', facing: 'Watchers stand or sit at -Z and look out toward +Z. Origin: ground, centre.', spec: 'Reclaimed board screen with one slot for standing and one lower down for children and wheelchair users, with elbow shelves and a bench.'}); }
  { const m = make('slowworm_bank'), r = R(m);
    m.add('soil', new THREE.SphereGeometry(1, 28, 10, 0, 6.3, 0, 1.57), [0, 0, -.1], undefined, [1.45, .7, .85]); m.add('moss', new THREE.SphereGeometry(1, 28, 10, 0, 6.3, 0, 1.1), [0, .03, -.14], undefined, [1.42, .7, .8]);
    for (let i = 0; i < 16; i++) { const x = r(-1.1, 1.1), z = r(.5, .85) * Math.sqrt(1 - (x / 1.5) ** 2); if (i % 3 === 0) log(m, [x, r(.06, .3), z - .5], [x + r(-.1, .1), r(.06, .2), z + .12], r(.05, .1), 8); else m.box(i % 3 === 1 ? 'brick' : 'stone', [r(.14, .28), r(.08, .16), r(.12, .22)], [x, r(.06, .26), z], [r(-20, 20), r(0, 90), r(-20, 20)]); }
    const top = () => { const a = r(0, 6.28), k = r(0, .92); const x = Math.cos(a) * k * 1.42, z = Math.sin(a) * k * .8; return [x, .7 * Math.sqrt(1 - k * k), z - .14]; }; blades(m, 'green.flat', 700, top, .2); heads(m, 'pink.flat', 26, () => top().map((v, i) => i === 1 ? v + .19 : v), .02); heads(m, 'white.flat', 30, () => top().map((v, i) => i === 1 ? v + .18 : v), .018);
    await save(m, {n: 'Slow worm bank', s: '3 × 1.8 m', facing: 'Sunny, open side faces +Z (best facing south). Origin: ground, centre.', spec: 'Logs, rubble and woodchip under soil and turf, 0.7 m high: somewhere for slow worms and toads to bask and spend the winter. Built on top of hard ground, not dug in. An ecologist should agree the spot.'}); }
  { const m = make('volunteer_base'), w = 2.6, d = 1.3, hf = 2.25, hb = 1.95; let i = 0;
    for (let x = -w / 2 + .07; x < w / 2; x += .142) m.boxB(['timber', 'timber2', 'timber3', 'oak2'][i++ % 4], [.136, hb, .025], [x, 0, -d / 2]);
    for (const s of [-1, 1]) for (let z = -d / 2 + .07; z < d / 2 - .02; z += .142) m.boxB(['timber3', 'timber', 'oak2'][i++ % 3], [.025, hb + (hf - hb) * (z + d / 2) / d - .02, .136], [s * w / 2, 0, z]);
    for (const x of [-w / 2, w / 2]) m.boxB('oak2', [.08, hf, .08], [x, 0, d / 2]); m.box('oak2', [w + .1, .1, .08], [0, hf - .03, d / 2]);
    for (let z = -d / 2 - .1; z < d / 2 + .25; z += .16) m.box('timber2', [w + .3, .022, .175], [0, hb + (hf - hb) * (z + d / 2) / d + .04, z], [-13, 0, 0]);
    m.box('oak', [1.55, .06, .6], [-.45, .88, -.2]); for (const x of [-1.15, .25]) for (const z of [-.44, .04]) m.boxB('oak2', [.07, .85, .07], [x, 0, z]); m.box('oak2', [1.4, .03, .5], [-.45, .25, -.2]); m.box('iron', [.12, .1, .16], [-1.0, .96, .02]);
    m.box('timber3', [2.4, .5, .02], [0, 1.5, -d / 2 + .03]); for (let k = 0; k < 6; k++) { const x = -1.0 + k * .24; m.rod('oak', .012, [x, 1.68, -.58], [x, 1.42, -.57], 6); m.box('iron', [.09, .07 + (k % 3) * .03, .02], [x, 1.37, -.57]); }
    for (let k = 0; k < 4; k++) { const x = .62 + k * .17; m.rod('oak', .015, [x, .22, -.42], [x + .02, 1.55, -.58], 7); if (k % 2) m.box('iron', [.17, .24, .015], [x, .13, -.4], [-6, 0, 0]); else for (const t of [-.06, 0, .06]) m.rod('iron', .006, [x + t, .24, -.42], [x + t, .02, -.38], 4); }
    m.boxB('timber', [.42, .3, .4], [-.8, .27, -.2]); m.boxB('timber3', [.42, .26, .4], [-.2, .27, -.2]);
    await save(m, {n: 'Volunteer base', s: '2.9 × 1.7 m', facing: 'Open front at +Z. Origin: ground, centre.', spec: 'Open-fronted reclaimed timber store with a workbench and hand tools, for the volunteer group and build days. Tools would be locked away when nobody is there.'}); }
  { const m = make('plant_stall'), r = R(m), w = 1.8; for (const x of [-w / 2, w / 2]) { m.boxB('oak2', [.06, 2.1, .06], [x, 0, -.4]); m.boxB('oak2', [.06, .5, .06], [x, 0, .42]); m.beam('oak2', .05, .05, [x, .5, .42], [x, 1.35, -.4]); }
    [[.42, .3], [.8, .0], [1.18, -.3]].forEach(([y, z], t) => { m.box('timber3', [w + .06, .03, .3], [0, y, z]); m.box('timber', [w + .06, .07, .02], [0, y + .03, z + .15]);
      for (let i = 0; i < 8; i++) { const x = -.79 + i * .225; m.cyl('pot', .075, .055, .13, [x, y + .08, z], undefined, 10); m.cyl('soil', .068, .068, .01, [x, y + .14, z], undefined, 10); blades(m, 'green.flat', 26, () => [x + r(-.05, .05), y + .14, z + r(-.05, .05)], .2, .012); heads(m, ['pink.flat', 'blue.flat', 'white.flat'][(i + t) % 3], 8, () => [x + r(-.09, .09), y + .3 + r(0, .08), z + r(-.08, .08)], .022); } });
    m.box('oak', [1.56, .28, .03], [0, 1.95, -.36]); face(m, 'sign_plants.jpg', 1.5, .24, [0, 1.95, -.343]);
    await save(m, {n: 'Wildflower plant stall', s: '1.9 × 1 m', facing: 'Shelves face +Z. Origin: ground, centre.', spec: 'Three stepped shelves of potted wildflowers from reclaimed boards, 2.1 m high. Plants could come from the Trust’s own nursery.'}); }
}
