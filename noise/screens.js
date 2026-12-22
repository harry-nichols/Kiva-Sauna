// Noise screens for the Add library: timber, logs, willow, earth, straw and rubble, at real sizes in metres.
// "screen" is what the noise estimate reads: L length, h height, tl the most the screen can block (dB) once leaks are allowed for.
import {standingPlant, wildRow} from '../models/realism/realism.js?v=37';
import {RUNS, SIMPLE, HIGH, LONG} from './road-wall.js?v=1';

// Elements that also stand in the way of the road. Trailers, big barrels and booths have gaps under them, so they block less.
const ALREADY = {
  trailer: {L: 3.2, h: 2.8, tl: 8}, sauna_blue: {L: 3.7, h: 2.5, tl: 8}, sauna_black: {L: 3, h: 2.5, tl: 8}, barrel: {L: 3, h: 2.2, tl: 10}, barrel_sauna: {L: 5, h: 2.6, tl: 8}, van: {L: 5, h: 1.9, tl: 7},
  changing: {L: 1, h: 2, tl: 8}, changing3: {L: 3, h: 2, tl: 8}, woodstore: {L: 1.7, h: 1.6, tl: 10}
};

export function registerScreens(LIB, THREE) {
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const texture = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry);
    return t;
  };
  const cache = {}, once = (k, f) => cache[k] ??= f();
  const mat = (o) => new THREE.MeshStandardMaterial({roughness: .95, ...o});
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return b;
  };

  // Tongue-and-groove boards, new larch weathering to grey
  const boards = () => once('boards', () => texture(512, 256, (g, w, h) => {
    for (let i = 0; i < 16; i++) {
      const v = rnd() * 26 | 0; g.fillStyle = `rgb(${158 + v},${128 + v},${94 + v})`; g.fillRect(i * w / 16, 0, w / 16, h);
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(70,48,28,${.04 + rnd() * .08})`; g.fillRect((i + rnd()) * w / 16, rnd() * h, 1, 30 + rnd() * 160); }
      g.fillStyle = 'rgba(50,34,20,.75)'; g.fillRect(i * w / 16, 0, 2, h);
    }
  }, 2.5, 1));
  const weave = () => once('weave', () => texture(512, 512, (g, w, h) => {
    g.fillStyle = '#3a2a1b'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 40; y++) for (let x = 0; x < 9; x++) {
      const up = (x + y) % 2, v = rnd() * 34 | 0, r = w / 8;
      g.strokeStyle = `rgb(${106 + v},${80 + v},${50 + v})`; g.lineWidth = 8;
      g.beginPath(); g.moveTo(x * r - r / 2, y * 13 + 6); g.quadraticCurveTo(x * r, y * 13 + (up ? 1 : 11), x * r + r / 2, y * 13 + 6); g.stroke();
    }
  }, 3, 1));
  // Hand-woven hazel: thin rods of uneven colour and thickness going in and out of three posts
  const rods = () => once('rods', () => texture(512, 640, (g, w, h) => {
    g.fillStyle = '#1f1710'; g.fillRect(0, 0, w, h);
    for (let y = 0, i = 0; y < h; i++) {
      const t = 5 + rnd() * 5, tone = rnd(), v = 64 + rnd() * 66, side = i % 2 ? 1 : -1, end = rnd() * w;
      for (let x = 0; x < w; x += 4) {
        const f = side * Math.cos(x / w * Math.PI * 6), l = v * (.74 + .3 * f) * (Math.abs(x - end) < 4 ? .3 : 1), yy = y + 1.6 * Math.sin(x * .02 + i * 1.7);
        g.fillStyle = `rgb(${l * (1.12 + tone * .14) | 0},${l * .93 | 0},${l * (.68 + (1 - tone) * .14) | 0})`; g.fillRect(x, yy, 4.5, t);
        g.fillStyle = 'rgba(255,240,215,.1)'; g.fillRect(x, yy + 1, 4.5, 1.4); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(x, yy + t - 1.6, 4.5, 2);
      }
      y += t * .95;
    }
  }));
  const turf = () => once('turfT', () => texture(256, 128, (g, w, h) => {
    g.fillStyle = '#3a3122'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2200; k++) { const r = rnd(), v = rnd() * 40 | 0; g.strokeStyle = r < .45 ? `rgb(${70 + v},${72 + v},${32 + v * .4 | 0})` : r < .8 ? `rgb(${112 + v},${94 + v},${56 + v * .6 | 0})` : `rgb(${44 + v},${34 + v * .7 | 0},${22 + v * .4 | 0})`; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 10 - 5, y + rnd() * 9 - 2); g.stroke(); }
  }));
  const straw = () => once('straw', () => texture(256, 256, (g, w, h) => {
    g.fillStyle = '#b3944f'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const v = rnd() * 80 | 0; g.strokeStyle = `rgba(${150 + v},${120 + v},${55 + v * .7},.7)`; const x = rnd() * w, y = rnd() * h, a = rnd() * .7 - .35; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 * Math.cos(a), y + 26 * Math.sin(a)); g.stroke(); }
  }));
  // Broken brick and stone behind galvanised mesh
  const rubble = () => once('rubble', () => texture(512, 512, (g, w, h) => {
    g.fillStyle = '#2c2822'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 190; k++) {
      const v = rnd() * 46 | 0, r = rnd(); g.fillStyle = r < .38 ? `rgb(${100 + v},${54 + v * .5 | 0},${40 + v * .4 | 0})` : r < .5 ? `rgb(${124 + v},${112 + v},${92 + v})` : `rgb(${80 + v},${74 + v},${64 + v})`;
      g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3); g.beginPath();
      if (r < .38) g.rect(-36, -17, 44 + rnd() * 30, 34); else g.ellipse(0, 0, 22 + rnd() * 26, 17 + rnd() * 18, 0, 0, 7);
      g.fill(); g.strokeStyle = 'rgba(25,20,15,.55)'; g.lineWidth = 2.5; g.stroke(); g.restore();
    }
    g.strokeStyle = 'rgba(178,184,186,.75)'; g.lineWidth = 1.6;
    for (let i = 0; i <= 13; i++) { g.beginPath(); g.moveTo(i * w / 13, 0); g.lineTo(i * w / 13, h); g.moveTo(0, i * h / 13); g.lineTo(w, i * h / 13); g.stroke(); }
  }));
  const logEnd = () => once('logEnd', () => texture(128, 128, (g, w) => {
    g.fillStyle = '#a58a66'; g.fillRect(0, 0, w, w);
    for (let r = 58; r > 3; r -= 5) { g.strokeStyle = `rgba(88,62,38,${.25 + rnd() * .3})`; g.lineWidth = 1.5 + rnd(); g.beginPath(); g.ellipse(64, 64, r, r * (.94 + rnd() * .06), 0, 0, 7); g.stroke(); }
    g.strokeStyle = 'rgba(50,34,22,.7)'; for (let k = 0; k < 4; k++) { const a = rnd() * 6.3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 46 * Math.cos(a), 64 + 46 * Math.sin(a)); g.stroke(); }
    g.strokeStyle = '#43321f'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.stroke();
  }));
  // Weathered board with grain and nail marks
  const oldBoard = () => once('oldBoard', () => texture(512, 64, (g, w, h) => {
    g.fillStyle = '#a99c88'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 150; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,48,36' : '205,194,174'},${.05 + rnd() * .16})`; g.fillRect(rnd() * w - 60, rnd() * h, 60 + rnd() * 260, 1 + rnd() * 1.5); }
    g.fillStyle = 'rgba(45,34,26,.8)'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(rnd() * w, 8 + rnd() * 48, 1.5 + rnd() * 2.5, 0, 7); g.fill(); }
  }));
  // Ivy: evergreen, so it stays green in winter. Ferns turn half brown.
  const ivy = () => once('ivy', () => mat({alphaTest: .4, side: THREE.DoubleSide, map: texture(512, 512, (g, w, h) => {
    for (let s = 0; s < 9; s++) {
      let x = w * (.08 + s * .105), y = h; const top = h * (.05 + rnd() * .5);
      while (y > top) {
        y -= 7; x += rnd() * 14 - 7;
        for (let k = 0; k < 3; k++) { const v = rnd() * 34 | 0; g.fillStyle = `rgb(${34 + v},${42 + v * .8 | 0},${20 + v * .4 | 0})`; g.beginPath(); g.ellipse(x + rnd() * 52 - 26, y + rnd() * 16 - 8, 6 + rnd() * 5, 5 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); }
      }
    }
  })}));
  const fern = () => once('fern', () => mat({alphaTest: .35, side: THREE.DoubleSide, map: texture(256, 256, (g, w, h) => {
    for (let f = 0; f < 11; f++) {
      const a = -2.75 + f * .235, L = 105 + rnd() * 35, brown = rnd() < .4; g.strokeStyle = brown ? '#6d5230' : `rgb(${58 + rnd() * 24 | 0},${78 + rnd() * 20 | 0},38)`; g.lineWidth = 3;
      for (let t = .1; t < 1; t += .045) { const x = w / 2 + Math.cos(a) * L * t, y = h - 6 + Math.sin(a) * L * 1.5 * t + 60 * t * t, l = 20 * (1 - t) + 3; g.beginPath(); g.moveTo(x - l * .7, y - l * .4); g.lineTo(x, y); g.lineTo(x + l * .7, y - l * .4); g.stroke(); }
    }
  })}));
  const sheet = (w, h, m, x, y, z, r = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y + h / 2, z); p.rotation.y = r; p.receiveShadow = true; return p; };
  const ferns = (g, spots) => spots.forEach(([x, y, z, s], i) => { for (let k = 0; k < 2; k++) g.add(sheet(s, s, fern(), x, y, z, i + k * Math.PI / 2)); });
  // Many copies of one part in a single draw. list: [x, y, z, sx, sy, sz, shade]
  const many = (geo, m, list) => {
    const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, y, z, sx, sy, sz, v], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setScalar(v)); });
    im.castShadow = im.receiveShadow = true; return im;
  };
  const earth = () => once('earth', () => mat({color: 0x3d3023}));
  const timber = () => once('timber', () => mat({color: 0x6f5a41}));

  // The same photo plants as the rest of the site. spots: [x, y, z, height]
  const addPlants = (g, spots) => spots.forEach(([x, y, z, h], i) => {
    const p = standingPlant('shrub', h, h); p.position.set(x, y, z); p.rotation.y = i * 2.4; g.add(p);
  });

  const fence = h => () => {
    const g = new THREE.Group(), face = once('face' + h, () => mat({map: boards()}));
    g.add(box(6, h, .05, face));
    for (let x = -3; x <= 3; x += 2) g.add(box(.12, h + .05, .14, timber(), x, 0, -.08));
    g.add(box(6, .05, .16, timber(), 0, h, 0)); g.add(box(6, .2, .07, timber(), 0, 0, .02));
    return g;
  };

  // Grassed bank with a rounded top and sloping ends
  const bund = () => {
    const L = 8, W = 8, H = 2, nx = 24, nz = 20, geo = new THREE.PlaneGeometry(L, W, nx, nz); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const z = Math.abs(p.getZ(i)), t = Math.min(1, Math.max(0, (W / 2 - z) / (W / 2 - .5))), y = H * (t * t * (3 - 2 * t) * .35 + t * .65);
      const edge = z > W / 2 - .01 || Math.abs(p.getX(i)) > L / 2 - .01 && t < .15;
      p.setY(i, edge ? -.8 : y); // the foot goes below ground so the bank meets a slope
      const v = .82 + rnd() * .3; col.push(.085 * v, .105 * v, .035 * v);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const g = new THREE.Group(), m = new THREE.Mesh(geo, once('grass', () => mat({vertexColors: true, side: THREE.DoubleSide}))); m.castShadow = m.receiveShadow = true; g.add(m);
    addPlants(g, [[-2.6, 1.7, .5, 1.5], [.4, 1.8, -.3, 1.8], [2.9, 1.6, .6, 1.4]]);
    addPlants(g, [[-1.2, .8, 2.2, .9], [2, .8, -2.3, .9]]);
    return g;
  };

  // Two woven willow walls 40 cm apart with a fill between
  const skins = fill => {
    const g = new THREE.Group(), w = once('weaveM', () => mat({map: weave()}));
    // Carried 0.6 m below ground so no gap shows where a piece crosses a slope
    g.add(box(4, 2.5, .4, fill, 0, -.6)); for (const z of [-.22, .22]) g.add(box(4, 2.58, .05, w, 0, -.6, z));
    for (let x = -1.9; x <= 1.91; x += .95) for (const z of [-.25, .25]) g.add(box(.06, 2.7, .06, timber(), x, -.6, z));
    return g;
  };
  const chips = () => once('chips', () => texture(256, 256, (g, w, h) => {
    g.fillStyle = '#5a4430'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { const v = rnd() * 70 | 0; g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3); g.fillStyle = `rgb(${118 + v},${88 + v},${58 + v * .8 | 0})`; g.fillRect(0, 0, 8 + rnd() * 10, 3 + rnd() * 4); g.restore(); }
  }, 3, 1));

  function roadWall() {
    const g = new THREE.Group(), posts = [], plants = [], leaves = {P: [], U: [], I: []}, skin = {P: [], U: [], I: []}, heap = {P: [], U: [], I: []};
    const quadStrip = (b, n) => { const r = b.P.length / 3 - n, q = r - n; for (let k = 0; k < n - 1; k++) b.I.push(q + k, q + k + 1, r + k, q + k + 1, r + k + 1, r + k); };
    for (const run of RUNS) {
      const line = new THREE.CatmullRomCurve3(run.map(([x, z, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), L = line.getLength(), n = Math.round(L / .6), p = new THREE.Vector3(), t = new THREE.Vector3();
      line.arcLengthDivisions = run.length * 6; line.updateArcLengths();
      const spot = (u, side) => { line.getPointAt(Math.min(1, u), p); line.getTangentAt(Math.min(1, u), t); const l = Math.hypot(t.x, t.z); return [p.x - side * t.z / l, p.y, p.z + side * t.x / l]; };
      const lift = s => .07 * Math.sin(s * .9) + .06 * Math.sin(s * 2.3 + 1);
      for (const side of [-1, 1]) for (let i = 0; i <= n; i++) {
        const s = L * i / n, [x, y, z] = spot(i / n, side * (.24 + .03 * Math.cos(s * Math.PI / .72)));
        // Carried 0.7 m below ground so no gap shows where the ground falls away
        for (const [h, v] of side > 0 ? [[-.7, 0], [1.9 + lift(s), 1]] : [[1.9 + lift(s), 1], [-.7, 0]]) { skin.P.push(x, y + h, z); skin.U.push(s / 2.16, v); }
        if (i) quadStrip(skin, 2);
      }
      for (let i = 0; i <= n; i++) {
        const s = L * i / n;
        [-.28, -.1, .1, .28].forEach((o, k) => { const [x, y, z] = spot(i / n, o); heap.P.push(x, y + (k % 3 ? 2.02 : 1.86) + lift(s) + (rnd() - .5) * .07, z); heap.U.push(s / 2, k / 3); });
        if (i) quadStrip(heap, 4);
      }
      for (let s = .36; s < L; s += .72) for (const side of [-.29, .29]) { const h = 2.6 + rnd() * .28, [x, y, z] = spot((s + rnd() * .1) / L, side); posts.push([x, y + h / 2 - .6, z, 1, h, 1, .7 + rnd() * .4]); }
      // Ivy on some lengths, shrubs and grass out of the top, and hedgerow plants along the foot on both sides
      for (let s = 1; s < L - 1; s += 1.5 + rnd() * 2.6) {
        const side = rnd() < .5 ? -1 : 1, w = 1.2 + rnd() * .5, h = 1.1 + rnd() * .8, i = leaves.P.length / 3, a = spot(s / L, side * .33), b = spot((s + w) / L, side * .33);
        leaves.P.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] + h, b[2], a[0], a[1] + h, a[2]); leaves.U.push(0, 0, 1, 0, 1, 1, 0, 1); leaves.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
      for (let s = .5; s < L; s += .7 + rnd() * 1.1) { const [x, y, z] = spot(s / L, (rnd() - .5) * .3); plants.push(rnd() < .4 ? [x, y + 1.93, z, 'bush', .3 + rnd() * .25] : [x, y + 1.93, z, 'meadow', .6 + rnd() * .5]); }
      for (const side of [-1, 1]) for (let s = .8; s < L - .8; s += .8 + rnd() * 1.3) { const r = rnd(), [x, y, z] = spot(s / L, side * (.6 + rnd() * .5)); plants.push([x, y - .05, z, r < .3 ? 'bush' : r < .42 ? 'dogwood' : r < .7 ? 'sedge' : 'meadow', .7 + rnd() * .4]); }
    }
    const mesh = ({P, U, I}, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); const o = new THREE.Mesh(q, m); o.receiveShadow = true; return o; };
    const woven = mesh(skin, once('rodsD', () => mat({map: rods(), side: THREE.DoubleSide}))), top = mesh(heap, once('turf', () => mat({map: turf(), side: THREE.DoubleSide}))); woven.castShadow = top.castShadow = true;
    const sticks = many(once('hazelLow', () => new THREE.CylinderGeometry(.026, .038, 1, 5, 1, true)), once('hazel', () => mat({color: 0x5d4a36})), posts); sticks.castShadow = false;
    g.add(woven, top, sticks, mesh(leaves, ivy()), wildRow(plants)); g.children.forEach(o => { o.raycast = () => {}; });
    return g;
  }

  const add = {
    fence2: {n: 'Timber noise fence, 2 m', s: '6 × 2 m', spec: 'Solid tongue-and-groove boards, no gaps, sealed to the ground', screen: {L: 6, h: 2, tl: 25}, make: fence(2)},
    fence3: {n: 'Timber noise fence, 3 m', s: '6 × 3 m', spec: 'As the 2 m fence. Over 2 m needs planning permission', screen: {L: 6, h: 3, tl: 25}, make: fence(3)},
    willowwall: {n: 'Willow noise wall', s: '4 × 2 m', spec: 'Woven willow both sides of a dense mineral core', screen: {L: 4, h: 2, tl: 25}, make() {
      const g = new THREE.Group(); g.add(box(4, 2, .3, once('weaveM', () => mat({map: weave()}))));
      for (const x of [-1.95, 1.95]) g.add(box(.1, 2.05, .34, timber(), x));
      addPlants(g, [[-1.3, 1.5, .1, .9], [0, 1.5, -.1, .8], [1.3, 1.5, .1, .9]]); return g; }},
    bund: {n: 'Planted earth bank', s: '8 × 8 m, 2 m high', spec: 'Native scrub and wildflower on a soil bank', screen: {L: 8, h: 1.9, tl: 40}, make: bund},
    strawwall: {n: 'Straw bale wall', s: '4.5 × 2 m', spec: 'Temporary, strapped and kept away from stoves', screen: {L: 4.5, h: 2, tl: 25}, make() {
      const g = new THREE.Group(), m = once('strawM', () => mat({map: straw()}));
      for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const w = i === 4 && r % 2 ? .43 : .88, x = -2.25 + (r % 2 ? .45 : 0) + i * .9 + w / 2; if (x + w / 2 <= 2.27) g.add(box(w, .48, .46, m, x, r * .5, 0)); if (r % 2 && !i) g.add(box(.43, .48, .46, m, -2.03, r * .5, 0)); }
      return g; }},
    logwall: {n: 'Stacked log wall', s: '3 × 2 m, 0.45 m deep', spec: 'Logs stacked end-out, every gap packed with clay and earth', screen: {L: 3, h: 2, tl: 18}, make() {
      const g = new THREE.Group(), geo = once('logGeo', () => new THREE.CylinderGeometry(.5, .5, 1, 9).rotateX(Math.PI / 2)), list = [];
      for (let r = 0; r < 10; r++) for (let i = 0; i < 14; i++) { const d = .2 + rnd() * .035, x = -1.39 + i * .214 - (r % 2 ? .04 : -.04); list.push([x, .1 + r * .2, rnd() * .04 - .02, d, d, .45 + rnd() * .06, .62 + rnd() * .45]); }
      g.add(many(geo, once('logM', () => [mat({color: 0x4a3a29}), mat({map: logEnd()}), mat({map: logEnd()})]), list), box(3, 1.96, .36, earth()));
      for (const x of [-1.47, 1.47]) g.add(box(.1, 2.1, .5, timber(), x));
      ferns(g, [[-.9, 1.97, 0, .45], [.7, 1.97, .05, .5]]); return g; }},
    earthwall: {n: 'Double willow wall, soil', s: '4 × 2 m, 0.5 m deep', spec: 'Two woven willow walls 40 cm apart, packed with soil or compost and planted', screen: {L: 4, h: 2, tl: 30}, make() {
      const g = skins(earth());
      g.add(sheet(1.7, 1.75, ivy(), -.95, .02, .29), sheet(1.7, 1.6, ivy(), 1.05, .02, -.29, Math.PI), sheet(1.2, 1.3, ivy(), 1.3, .02, .29));
      ferns(g, [[-1.5, 1.88, .08, .6], [-.7, 1.88, -.1, .7], [.2, 1.88, .1, .6], [1.6, 1.88, 0, .65]]); addPlants(g, [[.95, 1.75, 0, .7]]); return g; }},
    // The same wall in 2 m lengths, for laying out in curves: a rounded planted top, hazel posts of uneven height, few straight edges.
    // Each length is drawn a little long so the joints close on the outside of a bend. Few draw calls, as a wall uses dozens
    earthcurve: {n: 'Willow wall, curved length', s: '2 × 2 m, 0.5 m deep', spec: 'As the soil wall, in short lengths that follow a curve. Planted along the top', screen: {L: 2, h: 2, tl: 30}, make() {
      const g = new THREE.Group(), W = 2.16, k = rnd(), w = once('rodsM', () => mat({map: rods()}));
      // Earth heaped along the top, lumpy and sagging between the posts
      const top = new THREE.PlaneGeometry(W, .56, 10, 4); top.rotateX(-Math.PI / 2);
      for (let a = top.attributes.position, i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, 1.86 + .2 * Math.cos(z * 5.2) + (Math.abs(x) > 1 ? 0 : .07 * Math.sin(x * 7 + k * 9) * Math.cos(z * 4))); }
      top.computeVertexNormals(); const heap = new THREE.Mesh(top, once('turf', () => mat({map: turf(), side: THREE.DoubleSide}))); heap.castShadow = heap.receiveShadow = true; g.add(heap);
      for (const side of [-1, 1]) {
        const p = new THREE.BoxGeometry(W, 2.5, .05, 10, 1), a = p.attributes.position, uv = p.attributes.uv;
        for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, a.getZ(i) + side * .025 * Math.cos(x * Math.PI / .72)); if (a.getY(i) > 0 && Math.abs(x) < 1) a.setY(i, a.getY(i) + .05 * Math.sin(x * 5 + k * 7)); uv.setX(i, uv.getX(i) + k); }
        const m = new THREE.Mesh(p, w); m.position.set(0, .64, side * .23); m.castShadow = m.receiveShadow = true; g.add(m);
      }
      const posts = []; for (const x of [-.72, 0, .72]) for (const z of [-.28, .28]) { const h = 2.55 + rnd() * .28; posts.push([x + rnd() * .1 - .05, h / 2 - .6, z, 1, h, 1, .7 + rnd() * .4]); }
      g.add(many(once('hazelGeo', () => new THREE.CylinderGeometry(.026, .038, 1, 7)), once('hazel', () => mat({color: 0x5d4a36})), posts));
      // Ivy on some lengths, scrub growing out of the top. The planting round the foot belongs to the layout
      if (k < .55) g.add(sheet(1.5, 1.2 + rnd() * .6, ivy(), rnd() * .4 - .2, .02, .31));
      if (k > .45) g.add(sheet(1.4, 1.1 + rnd() * .7, ivy(), rnd() * .4 - .2, .02, -.31, Math.PI));
      addPlants(g, [[rnd() * 1.2 - .6, 1.9, 0, .4 + rnd() * .4]]);
      return g; }},
    // The Vision's wall along the whole road edge: one fixed object that follows the ground, drawn in a handful of goes. It can't be picked up or dragged,
    // and is not in the Add list; the Features switch takes it away. Its line is in road-wall.js, in site metres, so it always stands at 0, 0.
    road_wall: {n: 'Willow wall along the Portway', s: `${LONG} × ${HIGH} m, 0.5 m deep`, spec: 'Two woven willow walls 40 cm apart, packed with soil and planted, just inside the reserve’s road edge', fixed: true,
      screens: SIMPLE.flatMap(r => r.slice(1).map((b, i) => ({x1: r[i][0], z1: r[i][1], x2: b[0], z2: b[1], top: (r[i][2] + b[2]) / 2 + HIGH, tl: 30}))), long: LONG, make: roadWall},
    // Woodchip has air paths right through it. tl is from a porous-layer sum for 40 cm of chips, coarse (5 dB) to small (9 dB)
    willowchip: {n: 'Double willow wall, woodchip', s: '4 × 2 m, 0.5 m deep', spec: 'As the soil version but packed with coarse woodchip, which lets more sound through', screen: {L: 4, h: 2, tl: 6}, make: () => skins(once('chip', () => mat({map: chips()})))},
    gabion: {n: 'Rubble gabion wall', s: '3 × 2 m, 1 m deep', spec: 'Cages of reclaimed brick and stone round a solid core, planted on top', screen: {L: 3, h: 2, tl: 25}, make() {
      const g = new THREE.Group(), m = once('rubbleM', () => mat({map: rubble()}));
      for (const x of [-.75, .75]) for (const y of [0, 1]) g.add(box(1.48, .98, .98, m, x, y)); g.add(box(2.9, .05, .85, earth(), 0, 1.98));
      ferns(g, [[-1.1, 2, .2, .55], [.3, 2, -.2, .6], [1.15, 2, .15, .5]]); addPlants(g, [[-.4, 1.9, 0, .75]]); g.add(sheet(1.2, 1.5, ivy(), .7, .02, .5)); return g; }},
    reclaimed: {n: 'Reclaimed board wall', s: '3.9 × 2 m', spec: 'Two layers of old scaffold boards with the joints overlapped, and climbers', screen: {L: 3.9, h: 2, tl: 22}, make() {
      const g = new THREE.Group(), geo = once('unit', () => new THREE.BoxGeometry(1, 1, 1)), list = [];
      for (let r = 0; r < 9; r++) list.push([0, .112 + r * .222, .03 + rnd() * .01, 3.9, .218, .035, .55 + rnd() * .5], [0, Math.min(.225 + r * .222, 1.89), -.012, 3.9, .218, .035, .5 + rnd() * .4]);
      g.add(many(geo, once('oldM', () => mat({map: oldBoard()})), list)); for (const x of [-1.9, 0, 1.9]) g.add(box(.12, 2.08, .12, timber(), x, 0, -.09));
      g.add(sheet(1.6, 1.8, ivy(), -.8, 0, .07), sheet(1.1, 1.2, ivy(), 1.2, 0, .07), sheet(1.5, 1.7, ivy(), .7, 0, -.17, Math.PI)); return g; }},
    trickle: {n: 'Trickling water', s: '1.5 × 0.7 m', spec: 'A spout into a reclaimed trough. Covers road noise near the seats, does not reduce it', make() {
      const g = new THREE.Group(), z = once('zinc', () => mat({color: 0x8d9494, metalness: .55, roughness: .5})), water = once('water', () => mat({color: 0x31474a, roughness: .08, metalness: .2}));
      for (const s of [-.33, .33]) g.add(box(1.5, .5, .04, z, 0, 0, s)); for (const s of [-.73, .73]) g.add(box(.04, .5, .7, z, s)); g.add(box(1.44, .43, .64, water));
      g.add(box(.2, 1.05, .2, timber(), -.55), box(.42, .05, .1, timber(), -.32, .86));
      g.add(box(.05, .43, .02, once('fall', () => mat({color: 0xcfe0e2, transparent: true, opacity: .6, roughness: .1})), -.13, .43));
      for (const [x, s, h] of [[-.8, .42, .22], [.86, -.3, .18], [.2, .48, .16]]) g.add(box(.34, h, .26, once('rubbleM', () => mat({map: rubble()})), x, 0, s));
      ferns(g, [[-.95, 0, -.3, .6], [.95, 0, .25, .5]]); return g; }},
    hurdle: {n: 'Woven willow hurdle', s: '1.8 × 1.8 m', spec: 'Looks right but is full of gaps: hides the road, barely quietens it', screen: {L: 1.8, h: 1.8, tl: 2}, make() {
      const g = new THREE.Group(), m = once('hurdleM', () => { const t = weave().clone(); t.repeat.set(1.4, 1); return mat({map: t}); });
      g.add(box(1.8, 1.75, .04, m)); for (const x of [-.88, 0, .88]) g.add(box(.05, 1.9, .06, timber(), x)); return g; }},
    hedgerow: {n: 'Native hedge', s: '4 × 2 m', spec: 'Great for wildlife. On its own about 1 to 2 dB', screen: {L: 4, h: 2, tl: 2}, make() {
      const g = new THREE.Group(); g.add(box(4, .05, .8, once('soil', () => mat({color: 0x4a3a28})))); addPlants(g, [[-1.5, 0, 0, 2], [.5, 0, .15, 2.1]]); addPlants(g, [[-.5, 0, -.1, 1.9], [1.5, 0, 0, 2]]); return g; }}
  };
  Object.assign(LIB, add);
  for (const [k, s] of Object.entries(ALREADY)) if (LIB[k]) LIB[k].screen = s;
}
