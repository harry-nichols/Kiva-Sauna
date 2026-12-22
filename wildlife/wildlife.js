// Wildlife layer: a heatmap of how much each spot matters to wildlife, numbered key areas, and a panel about them.
// The map is made by tools/wildlife/make-map.py. This site is public: never add badger setts, bat roosts, nests or
// the places of rare species here, or in map.json.
const BASE = new URL('./', import.meta.url);
// One hue, light (matters less) to dark (matters more). Scores run 0 to 100.
const STEPS = [[0, '#efe3f5'], [25, '#d2b1e3'], [50, '#ae7bcb'], [65, '#8447ab'], [80, '#561c80']];
const FROM = {mapped: 'Published map', judged: 'Our judgement'};
// Key areas in the order they are numbered. `pin` is [x, z] in site metres. Outlines are in map.json under the same key.
const AREAS = [
  {k: 'pond', n: 'Pond', pin: [30.5, 64], who: 'Newts and toads, which also spend much of the year in the grass and scrub around the water.', care: 'Leave the bank and the rough ground round it alone. Keep dogs, hot tub water and cleaning products away.', why: 'The pond is on OpenStreetMap. The value round it is our judgement.'},
  {k: 'bramble', n: 'Bramble bank', pin: [19, 8], who: 'Slow worms shelter and hibernate in dense bramble. Good cover for nesting birds and hedgehogs.', care: 'Don’t clear it, stack anything on it or light it. It is right beside the saunas, so mark the edge.', why: 'Drawn from photos and height data. The Trust names dense bramble as slow worm habitat.'},
  {k: 'scrub', n: 'Scrub by the gate path', pin: [-38, -6], who: 'Slow worms bask where scrub meets grass. Likely cover for small birds and hedgehogs.', care: 'Keep people on the path. Cut nothing from March to August without a nest check.', why: 'Drawn from height data.'},
  {k: 'young', n: 'Young woodland', pin: [-14, -48], who: 'Likely nesting birds such as bullfinches and dunnocks, both listed for the reserve.', care: 'Keep music and lights turned away from it, most of all from March to August.', why: 'Drawn from height data. The Trust planted over 4,000 trees on the reserve.'},
  {k: 'meadow', n: 'Meadow', pin: [6, 80], who: 'Wildflowers, bees and butterflies in summer.', care: 'Bring trailers in on the one grass track. Avoid wet ground, and don’t park on the flowers.', why: 'Open grass in the height data. We have not checked which parts are sown meadow.'},
  {k: 'rail', n: 'Tree line by the railway', pin: [48, 34], who: 'Bats often follow dark lines of trees to feed, so this is a likely route for them.', care: 'Keep it dark. Use low, warm lamps that point down, and turn them off when the session ends.', why: 'Our reading of the trees. No bat survey has been seen, so ask the Trust.'},
  {k: 'wood', n: 'Bishops Knoll woodland', pin: [62, -6], who: 'Older broadleaved woodland across the railway, for woodland birds, bats and insects.', care: 'It is outside the site. Keep light and smoke from drifting over it.', why: 'On Natural England’s map of priority habitats.'},
  {k: 'river', n: 'River edge', pin: [-150, 10], who: 'Saltmarsh, reeds and mud beside the Avon, where wading birds can feed at low tide.', care: 'It is across the Portway. Let no waste water drain towards it.', why: 'On Natural England’s map of priority habitats.'}
];

export async function initWildlife({THREE, scene, camera, orbit, heightAt, boundary, getTiles, isWalking}) {
  const $ = id => document.getElementById(id), btn = $('wildbtn');
  let map = null, group = null, tex = null, on = false, lit = null, job = 0;

  const panel = document.createElement('section');
  panel.id = 'wild'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Wildlife');
  panel.innerHTML = `<div class="whead"><h2>Wildlife</h2><button class="ghost icon" id="wx" aria-label="Close wildlife"><svg><use href="#i-x"/></svg></button></div>
   <p id="wsum" aria-live="polite">Loading the wildlife map…</p>
   <div class="wscale" aria-hidden="true">${STEPS.map(([, c]) => `<i style="background:${c}"></i>`).join('')}</div>
   <div class="wticks"><span>Matters less</span><span>Matters more</span></div>
   <ol id="wlist">${AREAS.map((a, i) => `<li><button aria-expanded="false" aria-controls="wa-${a.k}" data-a="${a.k}"><span class="wnum">${i + 1}</span><span>${a.n}</span><span class="wfrom"></span></button>
    <div id="wa-${a.k}" hidden><p>${a.who}</p><p><b>Take care:</b> ${a.care}</p><p class="wfrom">${a.why}</p></div></li>`).join('')}</ol>
   <h3>Recorded on the reserve</h3>
   <ul class="wrec">
    <li><b>Slow worms:</b> 35 found in 5 visits in 2022, by the Trust’s volunteers in the northern part of the reserve.</li>
    <li><b>Great crested newts</b>, palmate newts and toads, under the same survey mats in 2022.</li>
    <li><b>Bats, badgers and hedgehogs</b>, listed by the Trust.</li>
    <li><b>42 birds, 22 butterflies and 118 flowering plants</b>, from the Trust’s monitoring.</li>
   </ul>
   <p style="margin-top:8px">These are for the reserve as a whole, so the map doesn’t pin any of them to a spot. Setts, roosts and nests are left off on purpose, to protect them.</p>
   <details><summary>How this is worked out</summary><p>This is a guide to habitat, not a survey. The scores are our judgement of how much each kind of habitat matters: open grass is in the middle, and cover, edges, water and mapped priority habitat add to it. Tarmac, the road and the railway score lowest. A solid outline follows a published map. A dashed one is our judgement. Blank ground has no data.</p>
    <p>Ask the Trust and an ecologist before anything is cleared, dug or lit. Slow worms, great crested newts, bats, badgers and nesting birds are all protected by law.</p>
    <p>Records: Avon Wildlife Trust’s <a href="https://www.avonwildlifetrust.org.uk/node/378" target="_blank" rel="noopener">reserve page</a> and <a href="https://www.avonwildlifetrust.org.uk/blog/neill-and-kay/slow-worm-surveys-our-volunteers-ground" target="_blank" rel="noopener">slow worm surveys</a>, and the <a href="https://group.rspb.org.uk/bristol/local-wild-places/bennetts-patch-whites-paddock/" target="_blank" rel="noopener">RSPB Bristol group</a>.</p>
    <p>Maps: Natural England Priority Habitats Inventory, © Natural England, contains Ordnance Survey data © Crown copyright and database right 2026. Environment Agency LiDAR. Both under the Open Government Licence v3.0. Pond © OpenStreetMap contributors.</p></details>`;
  document.body.append(panel);

  const pins = document.createElement('div'); pins.id = 'wpins'; pins.hidden = true;
  pins.innerHTML = AREAS.map((a, i) => `<button data-a="${a.k}" aria-label="${a.n}" title="${a.n}"><span class="wnum">${i + 1}</span></button>`).join('');
  document.body.append(pins);
  const pinOf = Object.fromEntries([...pins.children].map(b => [b.dataset.a, b]));

  // ---- the picture on the ground: scores as smooth bands, then the outlines ----
  const PX = 8; // canvas pixels per grid step, so 4 a metre
  const rgb = STEPS.map(([, c]) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  let heat = null;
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
  function draw() {
    const c = tex.image, g = c.getContext('2d'), {x0, z0, step} = map;
    g.clearRect(0, 0, c.width, c.height); g.drawImage(heat, 0, 0); g.lineJoin = 'round';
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
  function drape() {
    const me = ++job, p = outer.geometry.attributes.position, tiles = getTiles(); let i = 0;
    (function some() {
      if (me !== job || !on) return;
      const t0 = performance.now();
      while (i < p.count && performance.now() - t0 < 8) {
        const x = p.getX(i), z = p.getZ(i), y = tiles && !inside(x, z) ? top(x, z) : null;
        p.setY(i++, y === null ? heightAt(x, z) + .3 : y + 1);
      }
      if (i < p.count) return void setTimeout(some);
      p.needsUpdate = true; outer.geometry.computeBoundingSphere(); placePins();
    })();
  }
  const spots = {};
  function placePins() { for (const {k, pin: [x, z]} of AREAS) spots[k] = new THREE.Vector3(x, Math.max(heightAt(x, z), (!inside(x, z) && top(x, z)) || -99) + 2.5, z); }
  let runs = 0, lastTiles;
  setInterval(() => {
    if (!on || !map) return;
    const t = getTiles(); if (t !== lastTiles) { lastTiles = t; runs = 0; }
    if (runs < (t ? 6 : 1)) { runs++; drape(); }
  }, 4000);

  // ---- pins ----
  const v = new THREE.Vector3();
  const screen = k => { v.copy(spots[k]).project(camera); return {x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1}; };
  const HIDE = '.brand, #phases, .tools, #libtoggle, #noisebtn, #financebtn, #wildbtn, #photobtn, #resetview, #wild, #lib, #sel, #labedit';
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

  async function toggle(want = !on) {
    if (want) for (const [p, b] of [['noise', 'noisebtn'], ['finance', 'financebtn']]) if ($(p) && !$(p).hidden) $(b).click(); // they share the same corner
    on = want; panel.hidden = pins.hidden = !on; document.body.classList.toggle('wild-open', on);
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on);
    if (group) group.visible = on;
    if (!on) { job++; return; }
    if (!map) {
      try { const r = await fetch(new URL('map.json?v=1', BASE)); if (!r.ok) throw new Error(r.status); map = await r.json(); }
      catch (e) { $('wsum').textContent = 'The wildlife map did not load. Close this and try again.'; return; }
      build(); drawHeat(); draw(); group.visible = on;
      $('wsum').textContent = 'The darker the ground, the more it matters to wildlife. The hard yard and the parking strip matter least. Tap a number to see what lives there.';
      panel.querySelectorAll('#wlist button').forEach(b => { b.lastElementChild.textContent = FROM[map.areas[b.dataset.a].from]; });
    }
    if (!on) return;
    runs = 1; lastTiles = getTiles(); placePins(); drape(); follow(); panel.dataset.ready = '1';
  }
  btn.addEventListener('click', () => toggle());
  for (const id of ['noisebtn', 'financebtn']) $(id).addEventListener('click', () => { if (on) toggle(false); }, true);
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'wx') { toggle(false); btn.focus(); } else if (map) open(b.dataset.a);
  });
  pins.addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.a, false); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
}
