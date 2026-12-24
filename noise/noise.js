// Road noise layer: a heatmap over the ground, and a panel comparing today with the screens in the current layout.
// The estimate itself is in model.js; the starting levels are Defra's 2022 road noise map (defra-laeq16h.json).
import {EAR, arrivals, change, levelToday, screenLine, seating, shedWalls, hurdlePrice} from './model.js?v=55';
import {road} from './road.js?v=3';
import {SAUNAS, isSauna} from '../models/popup/saunas.js?v=1';
import {sidePanel} from '../panels.js?v=3';
import {gbp} from '../finance/words.js?v=1';

// One warm hue, pale (quiet) to dark (loud), in 3 dB steps
const STEPS = [[0, '#fff3d6'], [51, '#fee3ae'], [54, '#fcc982'], [57, '#f8a75c'], [60, '#ec8040'], [63, '#d6592e'], [66, '#b43823'], [69, '#8a1f1d'], [72, '#5c1018']];
const TUBS = new Set(['plunge', 'plunge_round']);
const AREA = {x0: -104, x1: 44, z0: -108, z1: 64, step: 2};
// The slider's options, quietest result last (order checked with the model). Each line is [x, z] points on plan; the overlapped gap
// on the west side is the way in from the track. cost(m) is for a wall m metres long, the length drawn: rough, with sources in the options write-up.
const WRAP = [[[-9, -3], [-12.5, 11]], [[-10.4, 9], [-8.5, 21], [12, 24.5]]];
const BANK = [[[-17.5, -10], [-20.5, 8]], [[-22, 20], [-12, 23], [13, 22]]];   // its foot reaches 4 m further on every side, and stays inside the site
const WHOLE = 40;   // metres: a wall in the layout that is at least this long is the line the others are tried on. WRAP is 47 m, and Growth's own wall only 12
const LOW = 'Usually not needed, but check reserve rules', fill = m => `${Math.round(m * .8)} m³`;
const STOPS = [
  {n: 'Nothing added'},
  {k: 'hurdle', n: 'Woven willow hurdles', run: WRAP, cost: m => `About ${gbp(hurdlePrice(m) / 2)}`, plan: LOW, wild: 'Neutral. Hides the road, but sound goes straight through.'},
  {k: 'hedgerow', n: 'Native hedge', run: WRAP, cost: m => `About ${gbp(23 * m)}`, plan: 'Not needed', wild: 'The best for wildlife. Takes years to fill out.'},
  {k: 'shield', n: 'Saunas parked as a shield', cost: () => 'Free, if the saunas are coming anyway', plan: 'Nothing extra for moving them', wild: 'No digging. Board the gap underneath, or sound leaks through.'},
  {k: 'willowchip', n: 'Double willow wall, packed with woodchip', run: WRAP, cost: m => `About ${gbp(hurdlePrice(m))} in hurdles, plus posts and ${fill(m)} of chip`, plan: LOW, wild: 'Good for insects. Chip lets sound through and rots down, so it needs topping up.'},
  {k: 'bund', n: 'Planted earth bank', run: BANK, cost: m => `Get a quote: about ${Math.round(m * .9 + 7.5) * 10} m³ of soil`, plan: 'Normally needs permission', wild: 'Very good once grown. Needs an ecologist first, as badgers and slow worms live here.'},
  {k: 'logwall', n: 'Stacked log wall', run: WRAP, cost: m => `About ${gbp(63 * m)} of logs, less from tree surgeons`, plan: LOW, wild: 'Very good for insects. Keep it well away from stoves.'},
  {k: 'reclaimed', n: 'Reclaimed scaffold boards', run: WRAP, cost: m => `About ${gbp(95 * m)} in boards, plus posts`, plan: LOW, wild: 'Good with climbers. Leave small hedgehog gaps.'},
  {k: 'gabion', n: 'Rubble gabions', run: WRAP, cost: m => `About ${gbp(78 * m)} of cages, plus free rubble`, plan: LOW, wild: 'Very good for slow worms and insects. Needs a firm base.'},
  {k: 'strawwall', n: 'Straw bales', run: WRAP, cost: m => `About ${Math.round(m * .444) * 10} bales, at a farm price`, plan: 'Ask the council', wild: 'Compostable, lasts a season. Keep it well away from stoves.'},
  {k: 'fence2', n: 'New timber fence, 2 m', run: WRAP, cost: m => `${gbp(180 * m)} to ${gbp(400 * m)} fitted`, plan: LOW, wild: 'Neutral. Better with climbers and hedgehog gaps.'},
  {k: 'willowwall', n: 'Factory-made willow noise wall', run: WRAP, cost: () => 'Get a quote', plan: LOW, wild: 'Good, with planting along it'},
  {k: 'earthwall', n: 'Double willow wall, packed with soil', run: WRAP, cost: m => `About ${gbp(hurdlePrice(m))} in hurdles, plus posts and ${fill(m)} of soil`, plan: LOW, wild: 'Very good for insects and ferns. Heavy, so it needs strong posts tied across.'},
  {k: 'fence3', n: 'New timber fence, 3 m', run: WRAP, cost: () => 'Get a quote, well above the 2 m price', plan: 'Needs permission', wild: 'Neutral. The most out of place on a reserve.'}
];
// The layout's saunas, parked nose to tail along a line west of the veranda
const SHIELD = {x: -8.9, z: -3.2, dx: -.243, dz: .97, max: 3};
// Solid walls and banks. The slider swaps them for one another, so a wall built into the layout is never counted beside the one being tried
const SOIL = new Set(['earthwall', 'earthcurve']); // the double willow wall, straight or in curved lengths
const SCREENS = new Set([...STOPS.filter(s => s.run && !['hurdle', 'hedgerow'].includes(s.k)).map(s => s.k), ...SOIL]);
const WATER = {x: -5.9, z: 4.9, r: 1.92};

// add, remove and settle are the page's own ways of placing an object, taking it away and standing it on the ground
export async function initNoise({THREE, scene, LIB, objects, heightAt, shed, shedAngle, lidarParts, add, remove, settle, select, persist}) {
  const $ = id => document.getElementById(id);
  const cache = {}, seat = seating(shed, shedAngle), SEATS = ['Veranda seating', seat.x, seat.z], existing = shedWalls(shed, shedAngle);
  // What is being tried and isn't part of the layout: a wall and the water, with what stands aside for them in `hidden`
  const trying = new THREE.Group(); trying.name = 'Being tried'; scene.add(trying);
  let grid = null, sources = null, mesh = null, tex = null, on = false, view = 'after', trial = null, water = null, stop = 0, hidden = [], first, job = 0, last = '';

  const {el: panel} = sidePanel({id: 'noise', title: 'Road noise', btn: $('noisebtn'), back: $('layersbtn'), change: show, html: `
   <input type="range" id="nstop" min="0" max="${STOPS.length - 1}" step="1" value="0" aria-label="Noise screen, from lowest to highest impact">
   <div class="nticks" aria-hidden="true"><span>Lowest impact</span><span>Highest impact</span></div>
   <h3 id="nname">Nothing added</h3>
   <p id="nsum" aria-live="polite">Loading the noise map…</p>
   <dl id="nfacts" hidden><dt></dt><dd></dd><dt>Planning</dt><dd></dd><dt>Wildlife</dt><dd></dd></dl>
   <label class="nwater"><input type="checkbox" id="nwater"><span>Add trickling water by the seats<small>It covers the road sound. It takes no dB off.</small></span></label>
   <button id="nkeep" hidden>Keep it in this layout</button>
   <div class="seg" id="nview" role="group" aria-label="Heatmap shows"><button data-v="today" aria-pressed="false">Today</button><button data-v="after" class="on" aria-pressed="true">With screens</button></div>
   <table><thead><tr><th scope="col">Seated ear height</th><th scope="col">Today</th><th scope="col">With screens</th></tr></thead><tbody></tbody></table>
   <div class="nscale" aria-hidden="true">${STEPS.map(([, c]) => `<i style="background:${c}"></i>`).join('')}</div>
   <div class="nticks" aria-hidden="true"><span>under 51 dB</span><span>60</span><span>over 72 dB</span></div>
   <figure class="nmap"><svg id="nmap" viewBox="-1500 -1650 3000 3750" role="img" aria-label="Map of the Portway round the site"></svg>
    <figcaption><b>Where the road sound comes from</b><span id="nshare"></span><small>Darker road is louder there. North is up.</small></figcaption></figure>
   <details><summary>How this is worked out</summary><p>Today's levels are Defra's 2022 road noise map: a daytime average (7am to 11pm), modelled on a 10 m grid at 4 m height, not measured here. It leaves out the railway. The change from screens adds up the whole Portway, from Hotwells to Avonmouth, with its real bends and heights and the hills in the way. It uses the UK road noise method and is an estimate, good to about 3 dB. Contains Defra and Environment Agency data under the Open Government Licence v3.0. Road route © OpenStreetMap contributors.</p></details>`});
  const body = panel.querySelector('tbody');

  const line = o => { const s = LIB[o.userData.kind]?.screen; return s && screenLine({x: o.position.x, z: o.position.z, r: o.rotation.y, y: o.position.y, L: s.L * o.scale.x, h: s.h * o.scale.y, tl: s.tl}); };
  const inPlay = () => [...objects.filter(o => !hidden.includes(o)), ...(trial ? trial.children : [])];
  const screens = () => inPlay().map(line).filter(Boolean);

  // Seats, tubs and each end's saunas, wherever this layout has them. Sauna levels are for the spot between the group's
  // doors, so the saunas themselves are not counted as shelter there.
  const end = o => (o.position.x - shed.x) * Math.cos(shedAngle) - (o.position.z - shed.z) * Math.sin(shedAngle); // along the shed: west is negative
  function spots() {
    const items = inPlay(), mean = list => ['x', 'z'].map(a => list.reduce((t, p) => t + p[a], 0) / list.length);
    const near = (n, list) => list.length ? [[n, ...mean(list)]] : [];
    const doors = items.filter(o => isSauna(o.userData.kind)).map(o => { const d = SAUNAS[o.userData.kind].door; return {x: o.position.x + d * Math.cos(o.rotation.y), z: o.position.z - d * Math.sin(o.rotation.y), o}; });
    const west = doors.filter(d => end(d.o) < 0), east = doors.filter(d => end(d.o) >= 0), both = west.length && east.length;
    const south = east.length && mean(east.map(d => ({x: (d.o.position.x - shed.x) * Math.sin(shedAngle) + (d.o.position.z - shed.z) * Math.cos(shedAngle), z: 0})))[0] > 6;
    const tubs = items.filter(o => TUBS.has(o.userData.kind)).map(o => o.position), close = tubs.filter(p => Math.hypot(p.x - SEATS[1], p.z - SEATS[2]) < 9);
    return [SEATS, ...near('Plunge tubs', close.length ? close : tubs), ...near(both ? 'Saunas, west end' : 'Saunas', west), ...near(both ? `Saunas, ${south ? 'south side' : 'east end'}` : 'Saunas', east)];
  }

  function buildMesh() {
    const {x0, x1, z0, z1, step} = AREA, nx = (x1 - x0) / step, nz = (z1 - z0) / step;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)) + .3);
    const c = document.createElement('canvas'); c.width = nx + 1; c.height = nz + 1;
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: tex, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, toneMapped: false, fog: false}));
    mesh.name = 'Road noise'; mesh.renderOrder = 1; scene.add(mesh); lidarParts.push(mesh);
  }
  // The small map: the real road, coloured by how much of the sound at the veranda seating comes from each length of it
  let stretches = [];
  function buildMap(route) {
    const NS = 'http://www.w3.org/2000/svg', el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const svg = $('nmap'), route2 = el('g', {class: 'nroute'}), dots = el('g', {});
    for (const l of route.lines) route2.append(el('polyline', {points: l.join(' ')}));
    // Quietest first, so the loud lengths are drawn on top
    stretches = sources.map(s => el('circle', {cx: s.x, cy: s.z, r: 34}));
    [...stretches].sort((a, b) => Math.hypot(b.getAttribute('cx'), b.getAttribute('cy')) - Math.hypot(a.getAttribute('cx'), a.getAttribute('cy'))).forEach(c => dots.append(c));
    const name = (x, y, t, a = 'start') => { const e = el('text', {x, y, 'text-anchor': a}); e.textContent = t; return e; };
    svg.replaceChildren(route2, dots, el('circle', {class: 'nsite', cx: 0, cy: 0, r: 52}), name(110, 40, 'Sauna site'), name(-1440, -1010, 'to Avonmouth'), name(1130, 2040, 'to Hotwells', 'end'));
  }
  function paintMap(list) {
    const [, x, z] = SEATS, part = []; let sum = 0, near = 0;
    arrivals({x, z, y: heightAt(x, z) + EAR}, sources, view === 'after' ? list : [], existing, (i, a, b) => { part[i] = b; sum += b; if (Math.hypot(sources[i].x - x, sources[i].z - z) < 250) near += b; });
    const per = part.map((p, i) => p / sources[i].len), top = Math.max(...per);
    stretches.forEach((c, i) => { const q = 10 * Math.log10(per[i] / top); c.setAttribute('fill', STEPS[Math.max(1, 8 - Math.floor(-q / 4))][1]); });
    $('nshare').textContent = `About ${Math.round(near / sum * 100)}% of what reaches the veranda seating comes from within 250 m, where the road curves round the site.`;
  }
  const rgb = STEPS.map(([, c]) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const colour = db => { let k = 0; while (k < STEPS.length - 1 && db >= STEPS[k + 1][0]) k++; return rgb[k]; };

  // Fill the heatmap a few rows at a time so the page stays smooth on a phone
  function paint(list) {
    const me = ++job, c = tex.image, g = c.getContext('2d'), img = g.createImageData(c.width, c.height), use = view === 'after' ? list : [];
    let j = 0;
    (function rows() {
      if (me !== job) return;
      const t0 = performance.now();
      while (j < c.height && performance.now() - t0 < 12) {
        for (let i = 0; i < c.width; i++) {
          const x = AREA.x0 + i * AREA.step, z = AREA.z0 + j * AREA.step;
          const db = levelToday(grid, x, z) + change({x, z, y: heightAt(x, z) + EAR}, sources, use, existing), q = (j * c.width + i) * 4;
          const [r, gr, b] = colour(db); img.data[q] = r; img.data[q + 1] = gr; img.data[q + 2] = b; img.data[q + 3] = 255;
        }
        j++;
      }
      if (j < c.height) return void setTimeout(rows);
      g.putImageData(img, 0, 0); tex.needsUpdate = true; panel.dataset.ready = '1';
    })();
  }
  // d is a whole number of dB, as shown. 3 dB is about the least people notice and 10 dB sounds about half as loud.
  const words = d => d < 1 ? 'no real difference' : d < 3 ? 'hard to notice' : d < 5 ? 'just noticeable' : d < 8 ? 'a clear drop' : 'getting on for half as loud';
  function update() {
    const list = screens(), walls = inPlay().filter(o => !isSauna(o.userData.kind)).map(line).filter(Boolean);
    const vals = spots().map(([n, x, z]) => { const a = levelToday(grid, x, z); return [n, a, a + change({x, z, y: heightAt(x, z) + EAR}, sources, n.startsWith('Saunas') ? walls : list, existing)]; });
    body.innerHTML = vals.map(([n, a, b]) => `<tr><th scope="row">${n}</th><td>${Math.round(a)} dB</td><td>${Math.round(b)} dB</td></tr>`).join('');
    const d = Math.round(vals[0][1] - vals[0][2]);
    $('nsum').textContent = !list.length ? 'Nothing here screens the road yet. Move the slider to try something.'
      : d < 1 ? `${stop ? 'Takes' : 'What is already here takes'} less than 1 dB off at the veranda seating: no real difference.`
      : `${stop ? 'Takes' : 'What is already here takes'} about ${d} dB off at the veranda seating: ${words(d)}.${['logwall', 'reclaimed', 'gabion', 'strawwall', 'willowwall', 'fence2', 'earthwall'].includes(STOPS[stop].k) ? ' All the solid 2 m walls score about the same.' : ''}`;
    describe(); panel.dataset.spots = vals.map(([n, a, b]) => `${n} ${(b - a).toFixed(1)}`).join(', ');
    panel.dataset.db = (vals[0][1] - vals[0][2]).toFixed(2); panel.dataset.ready = ''; paintMap(list); paint(list);
  }
  const sig = () => view + (trial?.name || '') + inPlay().filter(o => LIB[o.userData.kind]?.screen || TUBS.has(o.userData.kind))
    .map(o => [o.userData.kind, ...o.position.toArray(), o.rotation.y, ...o.scale.toArray()].map(v => typeof v === 'number' ? v.toFixed(2) : v).join()).join(';');
  const saunas = () => objects.filter(o => isSauna(o.userData.kind)).slice(0, SHIELD.max);
  // The phase changed, or something standing aside for the preview was removed: plan it again
  const stale = () => stop > 0 && (objects[0] !== first || hidden.some(o => !objects.includes(o)));
  const check = () => {
    if (!on || !grid) return;
    if (stale()) return setStop(stop);
    const s = sig(); if (s !== last) { last = s; update(); }
  };

  // Saunas at the west end already stand between the road and the seats, so there is nothing to move
  const parked = () => objects.some(o => isSauna(o.userData.kind) && end(o) < 0);
  const built = () => objects.filter(o => SCREENS.has(o.userData.kind)), metres = list => list.reduce((t, o) => t + LIB[o.userData.kind].screen.L * o.scale.x, 0);
  // Name and notes under the slider, for the length that is drawn. With nothing added, they describe the wall this layout already has.
  function describe() {
    let s = STOPS[stop]; const own = built(), m = metres(s.run ? trial.children : own);
    if (!stop && own.length && own.every(o => SOIL.has(o.userData.kind))) s = {...STOPS.find(o => o.k === 'earthwall'), n: 'Built in: double willow wall',
      cost: m => `Willow, posts and about ${fill(m)} of soil gathered on the site. Tests, liner and fixings are extra. Bought hurdles would be about ${gbp(hurdlePrice(m))}`};
    if (s.k === 'shield' && !trial) s = {...s, wild: 'The west end saunas already stand on the road side, so nothing moves.'};
    $('nname').textContent = s.n; $('nfacts').hidden = !s.k;
    if (s.k) { $('nfacts').querySelector('dt').textContent = s.run ? `Cost of ${Math.round(m)} m` : 'Cost'; $('nfacts').querySelectorAll('dd').forEach((d, j) => { d.textContent = [s.cost(m), s.plan, s.wild][j]; }); }
    $('nkeep').textContent = stop && hidden.length && s.run ? 'Swap it for the wall in this layout' : 'Keep it in this layout';
  }

  const place = (kind, x, z, r, sx = 1, n = 0) => { const o = LIB[kind].make(n); o.userData = {kind}; o.position.set(x, heightAt(x, z), z); o.rotation.y = r; o.scale.x = sx; return o; };
  function build({k, run}) {
    const g = new THREE.Group(); g.name = k;
    if (k === 'shield') {
      const {x, z, dx, dz} = SHIELD; let at = 0;
      for (const kind of hidden.length ? hidden.map(o => o.userData.kind) : ['sauna_blue', 'sauna_black']) { const L = SAUNAS[kind].park, m = at + L / 2; at += L; g.add(place(kind, x + dx * m, z + dz * m, Math.atan2(-dz, dx))); }
      return g;
    }
    const L = LIB[k].screen.L;
    // Where the layout has a whole wall of its own, other walls are tried on the same line. A bank is too wide for that.
    if (metres(hidden) >= WHOLE && k !== 'bund') {
      for (const o of hidden) {
        const own = LIB[o.userData.kind].screen.L * o.scale.x, n = Math.max(1, Math.round(own / L)), r = o.rotation.y;
        for (let j = 0; j < n; j++) { const d = ((j + .5) / n - .5) * own; g.add(place(k, o.position.x + d * Math.cos(r), o.position.z - d * Math.sin(r), r, own / n / L, g.children.length)); }
      }
      return g;
    }
    for (const pts of run) for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / L));
      for (let j = 0; j < n; j++) { const t = (j + .5) / n; g.add(place(k, ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(az - bz, bx - ax), len / n / L, g.children.length)); }
    }
    return g;
  }

  // Everything on the slider is only a preview until it is kept. The layout's own saunas, or its own wall, step aside for it.
  function setStop(i) {
    trial?.removeFromParent(); trial = null;
    for (const o of hidden) o.visible = true; hidden = []; stop = i; first = objects[0];
    const s = STOPS[i];
    if (s.k && !(s.k === 'shield' && parked())) {
      hidden = s.run ? built() : saunas(); if (hidden.length) select(null); for (const o of hidden) o.visible = false;
      trial = cache[[s.k, ...hidden.map(o => [o.userData.kind, o.position.x, o.position.z, o.rotation.y, o.scale.x])].join()] ??= build(s); trying.add(trial); view = 'after';
    }
    $('nstop').value = i; $('nstop').setAttribute('aria-valuetext', s.n); $('nstop').style.setProperty('--p', i / (STOPS.length - 1));
    describe(); sync(); check();
  }
  function setWater(v) {
    water?.removeFromParent(); water = null;
    if (v) trying.add(water = place('trickle', WATER.x, WATER.z, WATER.r));
    $('nwater').checked = v; sync();
  }
  function keep() {
    if (stale()) setStop(stop);
    const pieces = [...(trial ? trial.children : []), ...(water ? [water] : [])].map(o => [o.userData.kind, {x: o.position.x, z: o.position.z, r: o.rotation.y, s: o.scale.toArray()}]);
    const move = [...hidden]; setStop(0); setWater(false);
    for (const o of move) if (SCREENS.has(o.userData.kind)) remove(o);
    for (const [k, o] of pieces) {
      const own = isSauna(k) && move.shift();
      if (own) { own.position.set(o.x, 0, o.z); own.rotation.y = o.r; settle(own); } else add(k, o);
    }
    persist(); check();
  }
  function sync() {
    $('nkeep').hidden = !trial && !water;
    panel.querySelectorAll('[data-v]').forEach(b => { const v = view === b.dataset.v; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); });
  }
  // What the map needs is fetched the first time the panel opens
  const load = () => road().then(r => {
    if (grid) return;
    grid = r.levels; sources = r.sources; buildMap(r.route); buildMesh(); mesh.visible = on; check();
  }).catch(e => { console.warn('The noise map did not load', e); $('nsum').textContent = 'The noise map did not load. Close this and try again.'; });
  function show(now) {
    on = now; if (mesh) mesh.visible = on;
    if (on) { load(); last = ''; check(); } else { setStop(0); setWater(false); job++; }
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !grid) return;
    if (b.dataset.v) { view = b.dataset.v; sync(); check(); }
    if (b.id === 'nkeep') keep();
  });
  $('nstop').addEventListener('input', e => { if (grid) setStop(+e.target.value); });
  $('nwater').addEventListener('change', e => setWater(e.target.checked));
  setInterval(check, 300);
  // For the site sound (sound/sound.js), the walls in place now, with the slider's preview. For Photo view, what to leave out of the picture and what to put back
  return {screens, trying, get aside() { return hidden; }};
}
