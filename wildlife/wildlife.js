// Wildlife layer: a heatmap of how much each spot matters to wildlife, a map of where building should stop, numbered key areas, and a panel.
// The map is made by tools/wildlife/make-map.py, which lists what it rests on. This site is public: never add badger setts, bat roosts,
// nests or the places of rare species here, or in map.json.
const BASE = new URL('./', import.meta.url);
// One hue, light (matters less) to dark (matters more). Scores run 0 to 100.
const STEPS = [[0, '#efe3f5'], [25, '#d2b1e3'], [50, '#ae7bcb'], [65, '#8447ab'], [80, '#561c80']];
// Told apart by lightness and by stripes on the stop ground, not by colour alone
const ZONES = {s: ['#a3231c', 'Stop', 'Newt pond land, scrub, bramble, woodland and river edge'], a: ['#f0b740', 'Ask first', 'Soft ground: an ecologist checks before any digging or clearing'], b: ['#cfe6f2', 'Build here', 'Already tarmac or slab']};
const FROM = {seen: 'Recorded here', mapped: 'Published map', none: 'No survey found'};
// Key areas in the order they are numbered. `pin` is [x, z] in site metres, `ev` is the evidence. Outlines are in map.json under the same key.
const AREAS = [
  {k: 'pond', n: 'Newt pond', ev: 'seen', pin: [30.5, 64], who: 'Great crested, smooth and palmate newts were recorded in and around it in 2023, and a common lizard in 2024.', care: 'Stop 50 m short of the water. Newts live on that land for most of the year, and government advice rates harm there as normally high. Keep dogs and tub water away.', why: 'iNaturalist and iRecord sightings. Trust volunteers also found great crested newts on the reserve in 2022.'},
  {k: 'bramble', n: 'Bramble bank', ev: 'none', pin: [19, 8], who: 'Dense bramble is where slow worms shelter and hibernate, by the Trust’s own surveys.', care: 'Don’t clear it, stack anything on it or light it. It is right beside the saunas, so mark the edge.', why: 'No survey of this bank is published. Its outline is ours, from photos.'},
  {k: 'scrub', n: 'Scrub by the gate path', ev: 'none', pin: [-38, -6], who: 'Slow worms bask where scrub meets grass. Likely nesting cover for birds.', care: 'Keep people on the path, and leave the scrub standing.', why: 'No survey of this patch is published. Its outline is ours, from height data.'},
  {k: 'young', n: 'Young woodland', ev: 'seen', pin: [-14, -48], who: 'A slow worm was recorded near the parking in 2022. Bullfinches and dunnocks are listed for the reserve.', care: 'Don’t widen the parking into it. Keep music and lights turned away, most of all from March to August.', why: 'iNaturalist sighting and the RSPB’s list. The Trust planted over 4,000 trees on the reserve.'},
  {k: 'meadow', n: 'Meadow', ev: 'seen', pin: [6, 80], who: '17 kinds of butterfly were recorded in the 100 m square here, mostly in 2014 and 2016, including marbled white and common blue.', care: 'Bring trailers in on the one grass track, in dry weather, and keep off the 50 m of land by the pond.', why: 'Bristol Regional Environmental Records Centre, on the NBN Atlas. The square also takes in the pond.'},
  {k: 'rail', n: 'Tree line by the railway', ev: 'none', pin: [48, 34], who: 'Bats often feed along dark lines of trees. Greater and lesser horseshoe bats, which avoid light, are recorded within 2 km.', care: 'Treat it as a bat route until someone checks. Use low, warm lamps that point down, and turn them off after the last session.', why: 'No bat survey of the reserve is published.'},
  {k: 'wood', n: 'Bishops Knoll woodland', ev: 'mapped', pin: [62, -6], who: 'Older broadleaved woodland with ancient oaks, part of the wildlife corridor along the gorge.', care: 'It is outside the site. Keep light and smoke from drifting over it.', why: 'Natural England’s priority habitats, and the Woodland Trust’s plan for the wood.'},
  {k: 'river', n: 'River edge', ev: 'mapped', pin: [-150, 10], who: 'Saltmarsh, reeds and mud, where wading birds can feed at low tide.', care: 'It is across the Portway. Let no waste water drain towards it.', why: 'Natural England’s priority habitats.'}
];
// What the project could do for the reserve. Each says what it rests on.
const HELP = [
  ['Look after the newt pond', 'Pay for yearly clearing and a dog-proof edge. The local nature recovery plan asks for pond creation and care for great crested newts.'],
  ['Build log and rubble shelters', 'Newts and slow worms winter in them. Put them by the scrub, using wood cut on the reserve.'],
  ['Join the scrub to the pond', 'Leave a strip of long grass between them, so animals can cross without open ground.'],
  ['Replace the lost survey mats', 'The Trust started with 34, and some were lost or overgrown. Guests and schools could help check them with the volunteers.'],
  ['Pay for the missing surveys', 'Bats along the tree line, then newts and reptiles round the yard. We found neither published.'],
  ['Keep the edges dark', 'No light on the bramble, the tree line or the pond.']
];
const NAMES = {barrel_sauna: 'Barrel sauna', compost_loo: 'Composting toilets', hottub_wood: 'Hot tub', earthcurve: 'Willow wall', road_wall: 'Willow wall', earthwall: 'Willow wall'};
const SKIP = /road_wall|person|people|guest|host|^wild_|habitat|^car|^van|marker|tree|plant/;

export async function initWildlife({THREE, scene, camera, orbit, LIB, objects, heightAt, boundary, getTiles, isWalking}) {
  const $ = id => document.getElementById(id), btn = $('wildbtn');
  let map = null, group = null, tex = null, on = false, lit = null, job = 0, view = 'heat';

  const panel = document.createElement('section');
  panel.id = 'wild'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Wildlife');
  panel.innerHTML = `<div class="whead"><h2>Wildlife</h2><button class="ghost icon" id="wx" aria-label="Close wildlife"><svg><use href="#i-x"/></svg></button></div>
   <p id="wsum" aria-live="polite">Loading the wildlife map…</p>
   <div class="seg" id="wview" role="group" aria-label="Map shows"><button data-v="heat" class="on" aria-pressed="true">Where it matters</button><button data-v="stop" aria-pressed="false">Where to stop</button></div>
   <div id="wheat"><div class="wscale" aria-hidden="true">${STEPS.map(([, c]) => `<i style="background:${c}"></i>`).join('')}</div>
    <div class="wticks"><span>Matters less</span><span>Matters more</span></div></div>
   <div id="wstop" hidden><ul class="wkey">${Object.entries(ZONES).map(([k, [c, n, t]]) => `<li><i class="z-${k}" style="background-color:${c}"></i><span><b>${n}</b>${t}</span></li>`).join('')}</ul>
    <p id="wcheck" aria-live="polite"></p></div>
   <ol id="wlist">${AREAS.map((a, i) => `<li><button aria-expanded="false" aria-controls="wa-${a.k}" data-a="${a.k}"><span class="wnum">${i + 1}</span><span>${a.n}</span><span class="wfrom">${FROM[a.ev]}</span></button>
    <div id="wa-${a.k}" hidden><p>${a.who}</p><p><b>Take care:</b> ${a.care}</p><p class="wfrom">${a.why}</p></div></li>`).join('')}</ol>
   <h3>What we could do for the reserve</h3>
   <ul class="wrec">${HELP.map(([a, b]) => `<li><b>${a}.</b> ${b}</li>`).join('')}</ul>
   <h3>What surveys have found</h3>
   <ul class="wrec">
    <li><b>Slow worms:</b> 240 counted by Trust volunteers from 2018 to 2022, in the northern part of the reserve. That includes our site.</li>
    <li><b>Great crested newts:</b> at or near the pond south of us in 2023, on the reserve in 2022, and about 230 m south in 2017.</li>
    <li><b>Bats, badgers and hedgehogs:</b> listed by the Trust, with no survey published.</li>
    <li><b>42 birds, 22 butterflies and 118 flowering plants:</b> from the Trust’s monitoring.</li>
   </ul>
   <h3>What we couldn’t find</h3>
   <p>We found no survey of the yard, the shed or the scrub round them. The sightings there are chance ones, so a blank is not proof that nothing lives there. The Trust and the records centre may hold more. Any setts, roosts and nests are left off this map to protect them.</p>
   <details><summary>How this is worked out</summary><p>Land near the newt pond scores by the distances in government planning advice: within 50 m, then 50 to 250 m, which covers our whole site. Scrub, bramble and edges score for slow worms, as the Trust’s surveys describe. Priority habitats come from Natural England. How many points each earns, and where the stop line falls, is our reading of that evidence and not an ecologist’s. A solid outline follows a published map. A dashed one is ours.</p>
    <p>Ask the Trust and an ecologist before anything is cleared, dug or lit. Great crested newts, slow worms, bats, badgers and nesting birds are protected by law, and work that could harm newts needs a licence.</p>
    <p>Evidence: Avon Wildlife Trust’s <a href="https://www.avonwildlifetrust.org.uk/node/378" target="_blank" rel="noopener">reserve page</a> and <a href="https://www.avonwildlifetrust.org.uk/blog/neill-and-kay/slow-worm-surveys-our-volunteers-ground" target="_blank" rel="noopener">slow worm surveys</a>; <a href="https://records.nbnatlas.org/" target="_blank" rel="noopener">NBN Atlas</a>, <a href="https://www.gbif.org/" target="_blank" rel="noopener">GBIF</a>, <a href="https://www.inaturalist.org/observations/161800830" target="_blank" rel="noopener">iNaturalist</a> and iRecord, read on 22 December 2026; Natural England’s great crested newt licence returns; <a href="https://www.gov.uk/guidance/great-crested-newts-advice-for-making-planning-decisions" target="_blank" rel="noopener">GOV.UK newt advice</a>; <a href="https://group.rspb.org.uk/bristol/local-wild-places/bennetts-patch-whites-paddock/" target="_blank" rel="noopener">RSPB Bristol</a>; the Woodland Trust’s <a href="https://www.woodlandtrust.org.uk/media/46712/4089-bishops-knoll.pdf" target="_blank" rel="noopener">Bishops Knoll plan</a>; the West of England’s <a href="https://naturerecoverywest.co.uk/files/Local%20Nature%20Recovery%20Toolkit_Priority%20Species.pdf" target="_blank" rel="noopener">nature recovery toolkit</a>.</p>
    <p>Maps: Natural England Priority Habitats Inventory, © Natural England, contains Ordnance Survey data © Crown copyright and database right 2026. Environment Agency LiDAR. Both under the Open Government Licence v3.0. Pond © OpenStreetMap contributors.</p></details>`;
  document.body.append(panel);

  const pins = document.createElement('div'); pins.id = 'wpins'; pins.hidden = true;
  pins.innerHTML = AREAS.map((a, i) => `<button data-a="${a.k}" aria-label="${a.n}" title="${a.n}"><span class="wnum">${i + 1}</span></button>`).join('');
  document.body.append(pins);
  const pinOf = Object.fromEntries([...pins.children].map(b => [b.dataset.a, b]));

  // ---- the picture on the ground: scores as smooth bands, then the outlines ----
  const PX = 8; // canvas pixels per grid step, so 4 a metre
  const rgb = STEPS.map(([, c]) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  let heat = null, stops = null;
  function drawHeat() {
    const {nx, nz, rows} = map, v = (i, j) => { const c = rows[Math.min(nz - 1, j)].charCodeAt(Math.min(nx - 1, i)); return c === 32 ? NaN : (c - 35) * 2; };
    heat = document.createElement('canvas'); heat.width = nx * PX; heat.height = nz * PX;
    const g = heat.getContext('2d'), img = g.createImageData(heat.width, heat.height);
    for (let y = 0; y < heat.height; y++) for (let x = 0; x < heat.width; x++) {
      const fx = Math.max(0, (x + .5) / PX - .5), fz = Math.max(0, (y + .5) / PX - .5), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j;
      let s = (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b;
      if (isNaN(s)) s = v(Math.round(fx), Math.round(fz)); // beside blank ground there is nothing to blend with
      if (isNaN(s)) continue;
      let k = STEPS.length - 1; while (k && s < STEPS[k][0]) k--;
      const q = (y * heat.width + x) * 4; img.data[q] = rgb[k][0]; img.data[q + 1] = rgb[k][1]; img.data[q + 2] = rgb[k][2];
      img.data[q + 3] = [95, 165, 185, 195, 205][k]; // the least important ground stays the clearest
    }
    g.putImageData(img, 0, 0);
  }
  function drawStops() {
    stops = document.createElement('canvas'); stops.width = heat.width; stops.height = heat.height;
    const g = stops.getContext('2d'), {nx, nz, zones} = map;
    for (const [k, [c]] of Object.entries(ZONES)) {
      const m = document.createElement('canvas'); m.width = nx; m.height = nz; const q = m.getContext('2d');
      zones.forEach((row, j) => { for (let i = 0; i < nx; i++) if (row[i] === k) q.fillRect(i, j, 1, 1); });
      const l = document.createElement('canvas'); l.width = heat.width; l.height = heat.height; const t = l.getContext('2d');
      t.imageSmoothingEnabled = false; t.drawImage(m, 0, 0, l.width, l.height); t.globalCompositeOperation = 'source-in'; t.fillStyle = c; t.fillRect(0, 0, l.width, l.height);
      if (k === 's') { t.globalCompositeOperation = 'source-atop'; t.strokeStyle = 'rgba(255,255,255,.4)'; t.lineWidth = 3; for (let x = -l.height; x < l.width; x += 18) { t.beginPath(); t.moveTo(x, l.height); t.lineTo(x + l.height, 0); t.stroke(); } }
      g.globalAlpha = .72; g.drawImage(l, 0, 0);
    }
  }
  function draw() {
    const c = tex.image, g = c.getContext('2d'), {x0, z0, step} = map;
    g.clearRect(0, 0, c.width, c.height); g.drawImage(view === 'stop' ? stops : heat, 0, 0); g.lineJoin = 'round';
    for (const {k} of [...AREAS].sort((a, b) => (a.k === lit) - (b.k === lit))) for (const ring of map.areas[k].rings) {
      g.beginPath(); ring.forEach(([x, z]) => g.lineTo(((x - x0) / step + .5) * PX, ((z - z0) / step + .5) * PX)); g.closePath();
      g.setLineDash(map.areas[k].from === 'mapped' ? [] : [9, 7]);
      g.strokeStyle = 'rgba(40,10,60,.55)'; g.lineWidth = k === lit ? 7 : 4.5; g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = k === lit ? 4.5 : 2.5; g.stroke();
    }
    tex.needsUpdate = true;
  }

  // ---- two sheets: one on our ground inside the boundary, one outside it, which lies on the 3D map when that is showing ----
  const inside = (x, z) => { let c = false; for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) { const [a, b] = boundary[i], [d, e] = boundary[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
  let outer = null, rayed = null;
  function build() {
    const {x0, z0, step, nx, nz} = map, w = nx * step, d = nz * step, cx = x0 + w / 2 - step / 2, cz = z0 + d / 2 - step / 2;
    const c = document.createElement('canvas'); c.width = nx * PX; c.height = nz * PX;
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    group = new THREE.Group(); group.name = 'Wildlife'; scene.add(group);
    // The boundary cut is a shader test in index.html. Any clipping plane switches it on: on its own it keeps the inside, with clipIntersection the outside.
    const sheet = (cell, out) => {
      const g = new THREE.PlaneGeometry(w, d, Math.round(w / cell), Math.round(d / cell)); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, toneMapped: false, fog: false,
        clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)], clipIntersection: out}));
      m.renderOrder = 1; group.add(m); return m;
    };
    const p = sheet(2, false).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)) + .3);
    outer = sheet(4, true);
  }
  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const top = (x, z) => { const t = getTiles(); if (!t) return null; ray.set(from.set(x, 300, z), down); const h = ray.intersectObject(t, true)[0]; return h && Math.abs(h.point.y) < 120 ? h.point.y : null; };
  // Heights for the outside sheet, a few at a time so the page stays smooth. Tiles sharpen as they load, so it runs again until they settle.
  let draping = false;
  function drape() {
    const me = ++job, p = outer.geometry.attributes.position, tiles = getTiles(); let i = 0; draping = true;
    (function some() {
      if (me !== job || !on) { if (me === job) draping = false; return; }
      const t0 = performance.now();
      while (i < p.count && performance.now() - t0 < 8) {
        const x = p.getX(i), z = p.getZ(i), y = tiles && !inside(x, z) ? top(x, z) : null;
        p.setY(i++, y === null ? heightAt(x, z) + .3 : y + 1);
      }
      p.needsUpdate = true; // show what is done so far
      if (i < p.count) return void setTimeout(some);
      draping = false; outer.geometry.computeBoundingSphere(); placePins();
    })();
  }
  const spots = {};
  function placePins() { for (const {k, pin: [x, z]} of AREAS) spots[k] = new THREE.Vector3(x, Math.max(heightAt(x, z), (!inside(x, z) && top(x, z)) || -99) + 2.5, z); }
  let runs = 0, lastTiles;
  setInterval(() => {
    if (!on || !map) return;
    const t = getTiles(); if (t !== lastTiles) { lastTiles = t; runs = 0; draping = false; }
    // Let a pass finish before starting the next, or slow ones would never get to the end
    if (!draping && runs < (t ? 6 : 1)) { runs++; drape(); }
  }, 4000);

  // ---- pins ----
  const v = new THREE.Vector3();
  const screen = k => { v.copy(spots[k]).project(camera); return {x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1}; };
  const HIDE = '.brand, #phases, .tools, #libtoggle, #quick > button, #wild, #lib, #sel, #labedit';
  let boxes = [], looked = -1e9;
  function follow(now = 0) {
    if (!on) return;
    requestAnimationFrame(follow); if (!spots.pond) return;
    if (now - looked > 250) { looked = now; boxes = [...document.querySelectorAll(HIDE)].map(n => n.getBoundingClientRect()).filter(b => b.width); }
    for (const {k} of AREAS) {
      const s = screen(k), under = boxes.some(b => s.x > b.left - 12 && s.x < b.right + 12 && s.y > b.top - 12 && s.y < b.bottom + 12);
      const e = pinOf[k]; e.style.visibility = s.ok && !under ? '' : 'hidden'; e.style.transform = `translate(${s.x}px,${s.y}px)`;
    }
  }
  // Opening an area lights its outline. If its pin is out of sight the view slides over to it at the same angle.
  function open(k, slide = true) {
    lit = lit === k ? null : k;
    panel.querySelectorAll('#wlist button').forEach(b => { const o = b.dataset.a === lit; b.setAttribute('aria-expanded', o); b.parentNode.lastElementChild.hidden = !o; });
    for (const a in pinOf) pinOf[a].classList.toggle('lit', a === lit);
    draw();
    if (!lit) return;
    panel.querySelector(`[data-a=${k}]`).scrollIntoView({block: 'nearest'});
    if (slide && !isWalking() && spots[k] && (looked = -1e9, pinOf[k].style.visibility === 'hidden')) {
      const d = v.copy(spots[k]).sub(orbit.target).setY(0); camera.position.add(d); orbit.target.add(d);
    }
  }

  // ---- does the layout on screen keep off the stop ground? ----
  const sizes = {}, at = (x, z) => map.zones[Math.round((z - map.z0) / map.step)]?.[Math.round((x - map.x0) / map.step)];
  function size(o) {
    return sizes[o.userData.kind] ||= (() => {
      const c = LIB[o.userData.kind].make(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(c); return b.isEmpty() ? null : b;
    })();
  }
  function onStop(o) {
    const k = o.userData.kind; if (SKIP.test(k) || !LIB[k] || !insideKnown(o)) return false;
    const b = size(o); if (!b || (b.max.x - b.min.x) * (b.max.z - b.min.z) < 1.5) return false;
    const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y); let hits = 0, n = 0;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const u = (b.min.x + (b.max.x - b.min.x) * i / 4) * o.scale.x, w = (b.min.z + (b.max.z - b.min.z) * j / 4) * o.scale.z;
      n++; if (at(o.position.x + u * c + w * s, o.position.z - u * s + w * c) === 's') hits++;
    }
    return hits / n >= .25; // the map is a 2 m grid, so a corner over the line is not counted
  }
  const insideKnown = o => at(o.position.x, o.position.z) !== undefined;
  let last = null; // null, not '', so an empty layout is checked too
  function check() {
    if (!on || !map || view !== 'stop') return;
    const sig = objects.map(o => [o.userData.kind, o.position.x.toFixed(1), o.position.z.toFixed(1), o.rotation.y.toFixed(2)].join()).join(';'); if (sig === last) return; last = sig;
    const n = {}; for (const o of objects) if (onStop(o)) { const k = NAMES[o.userData.kind] || LIB[o.userData.kind].n || o.userData.kind; n[k] = (n[k] || 0) + 1; }
    const list = Object.entries(n).map(([k, v]) => v > 1 ? `${k} (${v} pieces)` : k);
    $('wcheck').textContent = list.length ? `In this layout, these stand on stop ground: ${list.join(', ')}. Move them, or ask an ecologist first.` : 'Nothing big in this layout stands on stop ground.';
    panel.dataset.check = list.join('|');
  }
  setInterval(check, 500);
  function show(v) {
    view = v; $('wheat').hidden = v !== 'heat'; $('wstop').hidden = v !== 'stop';
    panel.querySelectorAll('[data-v]').forEach(b => { const o = b.dataset.v === v; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); });
    $('wsum').textContent = v === 'heat' ? 'The darker the ground, the more it matters to wildlife. Tap a number to see what lives there.' : 'Building belongs on the hard ground that is already there.';
    draw(); last = null; check();
  }

  async function toggle(want = !on) {
    if (want) for (const [p, b] of [['noise', 'noisebtn'], ['finance', 'financebtn']]) if ($(p) && !$(p).hidden) $(b).click(); // they share the same corner
    on = want; panel.hidden = pins.hidden = !on; document.body.classList.toggle('wild-open', on);
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on);
    if (group) group.visible = on;
    if (!on) { job++; return; }
    if (!map) {
      try { const r = await fetch(new URL('map.json?v=1', BASE)); if (!r.ok) throw new Error(r.status); map = await r.json(); }
      catch (e) { $('wsum').textContent = 'The wildlife map did not load. Close this and try again.'; return; }
      build(); drawHeat(); drawStops(); draw(); group.visible = on;
      show(view);
    }
    if (!on) return;
    runs = 1; lastTiles = getTiles(); placePins(); drape(); follow(); panel.dataset.ready = '1';
  }
  btn.addEventListener('click', () => toggle());
  for (const id of ['noisebtn', 'financebtn']) $(id).addEventListener('click', () => { if (on) toggle(false); }, true);
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'wx') { toggle(false); $('layersbtn').focus(); } else if (b.dataset.v) { if (map) show(b.dataset.v); } else if (map) open(b.dataset.a);
  });
  pins.addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.a, false); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); $('layersbtn').focus(); } });
}
