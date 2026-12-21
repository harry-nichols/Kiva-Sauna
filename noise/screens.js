// Noise screens for the Add library: timber, willow, earth, straw and stone, at real sizes in metres.
// "screen" is what the noise estimate reads: L length, h height, tl the most the screen can block (dB) once leaks are allowed for.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const SITE_MODELS = new URL('../models/site/', import.meta.url);

// Pop-up elements that also stand in the way of the road. Trailers and booths have gaps under them, so they block less.
const ALREADY = {
  trailer: {L: 3.2, h: 2.8, tl: 8}, barrel: {L: 3, h: 2.2, tl: 10}, van: {L: 5, h: 1.9, tl: 7},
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
  const straw = () => once('straw', () => texture(256, 256, (g, w, h) => {
    g.fillStyle = '#b3944f'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const v = rnd() * 80 | 0; g.strokeStyle = `rgba(${150 + v},${120 + v},${55 + v * .7},.7)`; const x = rnd() * w, y = rnd() * h, a = rnd() * .7 - .35; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 * Math.cos(a), y + 26 * Math.sin(a)); g.stroke(); }
  }));
  const stone = () => once('stone', () => texture(512, 512, (g, w, h) => {
    g.fillStyle = '#35342f'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 420; k++) { const v = rnd() * 60 | 0; g.fillStyle = `rgb(${122 + v},${116 + v},${104 + v})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 14 + rnd() * 18, 10 + rnd() * 12, rnd() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(205,210,212,.8)'; g.lineWidth = 2;
    for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * w / 10, 0); g.lineTo(i * w / 10, h); g.moveTo(0, i * h / 10); g.lineTo(w, i * h / 10); g.stroke(); }
  }, 2, 2));
  const timber = () => once('timber', () => mat({color: 0x6f5a41}));

  // Plants come from the site scenery models, so new planting matches what grows there
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), plants = {};
  const plant = name => plants[name] ??= loader.loadAsync(new URL(name + '.glb', SITE_MODELS).href).then(g => {
    const b = new THREE.Box3().setFromObject(g.scene); return {scene: g.scene, h: b.max.y - Math.max(0, b.min.y)};
  });
  // spots: [x, y, z, height]
  const addPlants = (g, name, spots) => {
    plant(name).then(p => spots.forEach(([x, y, z, h], i) => {
      const c = p.scene.clone(true), s = h / p.h; c.scale.setScalar(s); c.position.set(x, y, z); c.rotation.y = i * 2.4;
      c.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); g.add(c);
    })).catch(e => console.warn('Planting did not load', name, e));
  };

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
      const v = .82 + rnd() * .3; col.push(.24 * v, .33 * v, .13 * v);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const g = new THREE.Group(), m = new THREE.Mesh(geo, once('grass', () => mat({vertexColors: true, side: THREE.DoubleSide}))); m.castShadow = m.receiveShadow = true; g.add(m);
    addPlants(g, 'scrub_a', [[-2.6, 1.7, .5, 1.5], [.4, 1.8, -.3, 1.8], [2.9, 1.6, .6, 1.4]]);
    addPlants(g, 'bramble_a', [[-1.2, .8, 2.2, .9], [2, .8, -2.3, .9]]);
    return g;
  };

  const add = {
    fence2: {n: 'Timber noise fence, 2 m', s: '6 × 2 m', spec: 'Solid tongue-and-groove boards, no gaps, sealed to the ground', screen: {L: 6, h: 2, tl: 25}, make: fence(2)},
    fence3: {n: 'Timber noise fence, 3 m', s: '6 × 3 m', spec: 'As the 2 m fence. Over 2 m needs planning permission', screen: {L: 6, h: 3, tl: 25}, make: fence(3)},
    willowwall: {n: 'Willow noise wall', s: '4 × 2 m', spec: 'Woven willow both sides of a dense mineral core', screen: {L: 4, h: 2, tl: 25}, make() {
      const g = new THREE.Group(); g.add(box(4, 2, .3, once('weaveM', () => mat({map: weave()}))));
      for (const x of [-1.95, 1.95]) g.add(box(.1, 2.05, .34, timber(), x));
      addPlants(g, 'scrub_b', [[-1.3, 1.5, .1, .9], [0, 1.5, -.1, .8], [1.3, 1.5, .1, .9]]); return g; }},
    bund: {n: 'Planted earth bank', s: '8 × 8 m, 2 m high', spec: 'Native scrub and wildflower on a soil bank', screen: {L: 8, h: 1.9, tl: 40}, make: bund},
    strawwall: {n: 'Straw bale wall', s: '4.5 × 2 m', spec: 'Temporary, strapped and kept away from stoves', screen: {L: 4.5, h: 2, tl: 25}, make() {
      const g = new THREE.Group(), m = once('strawM', () => mat({map: straw()}));
      for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const w = i === 4 && r % 2 ? .43 : .88, x = -2.25 + (r % 2 ? .45 : 0) + i * .9 + w / 2; if (x + w / 2 <= 2.27) g.add(box(w, .48, .46, m, x, r * .5, 0)); if (r % 2 && !i) g.add(box(.43, .48, .46, m, -2.03, r * .5, 0)); }
      return g; }},
    gabion: {n: 'Gabion wall', s: '3 × 2 m, 1 m deep', spec: 'Stone-filled cages. Good for lizards and insects', screen: {L: 3, h: 2, tl: 22}, make() {
      const g = new THREE.Group(), m = once('stoneM', () => mat({map: stone()})); for (const x of [-.75, .75]) for (const y of [0, 1]) g.add(box(1.48, .98, .98, m, x, y)); return g; }},
    hurdle: {n: 'Woven willow hurdle', s: '1.8 × 1.8 m', spec: 'Looks right but is full of gaps: hides the road, barely quietens it', screen: {L: 1.8, h: 1.8, tl: 2}, make() {
      const g = new THREE.Group(), m = once('hurdleM', () => { const t = weave().clone(); t.repeat.set(1.4, 1); return mat({map: t}); });
      g.add(box(1.8, 1.75, .04, m)); for (const x of [-.88, 0, .88]) g.add(box(.05, 1.9, .06, timber(), x)); return g; }},
    hedgerow: {n: 'Native hedge', s: '4 × 2 m', spec: 'Great for wildlife. On its own about 1 to 2 dB', screen: {L: 4, h: 2, tl: 2}, make() {
      const g = new THREE.Group(); g.add(box(4, .05, .8, once('soil', () => mat({color: 0x4a3a28})))); addPlants(g, 'scrub_a', [[-1.5, 0, 0, 2], [.5, 0, .15, 2.1]]); addPlants(g, 'scrub_b', [[-.5, 0, -.1, 1.9], [1.5, 0, 0, 2]]); return g; }}
  };
  Object.assign(LIB, add);
  for (const [k, s] of Object.entries(ALREADY)) if (LIB[k]) LIB[k].screen = s;
}
