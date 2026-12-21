// Road noise layer: a heatmap over the ground, and a panel comparing today with the screens in the current layout.
// The estimate itself is in model.js; the starting levels are Defra's 2022 road noise map (defra-laeq16h.json).
import {EAR, roadSources, change, levelToday, screenLine} from './model.js?v=1';

const BASE = new URL('./', import.meta.url);
// One warm hue, pale (quiet) to dark (loud), in 3 dB steps
const STEPS = [[0, '#fff3d6'], [51, '#fee3ae'], [54, '#fcc982'], [57, '#f8a75c'], [60, '#ec8040'], [63, '#d6592e'], [66, '#b43823'], [69, '#8a1f1d'], [72, '#5c1018']];
const SPOTS = [['Canopy seating', 0, 5], ['Plunge tubs', 11.5, 6.2], ['Sauna doors', 13.5, 2.5]];
const AREA = {x0: -104, x1: 44, z0: -108, z1: 64, step: 2};
// Ready-made screens to try. Each is a list of lines on plan [x, z]; an overlapped gap on the west side is the way in from the track.
const WRAP = [[[-9, -3], [-12.5, 11]], [[-10.4, 9], [-8.5, 21], [12, 24.5]]];
const TRY = {
  fence2: ['Timber, 2 m', WRAP], fence3: ['Timber, 3 m', WRAP], willowwall: ['Willow, 2 m', WRAP], strawwall: ['Straw bales', WRAP],
  bund: ['Earth bank', [[[-17, -15], [-20.5, 8]], [[-15, 17], [-13, 30], [14, 34]]]]
};

export async function initNoise({THREE, scene, LIB, objects, heightAt, road, shed, shedAngle, lidarParts, add, persist}) {
  const $ = id => document.getElementById(id), btns = [$('noisebtn'), $('noisemenu')];
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${new URL('noise.css?v=1', BASE).href}">`);
  let grid = null, sources = null, mesh = null, tex = null, on = false, view = 'after', trial = null, job = 0, last = '';

  const panel = document.createElement('section');
  panel.id = 'noise'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Road noise');
  panel.innerHTML = `<div class="nhead"><h2>Road noise</h2><button class="ghost icon" id="nx" aria-label="Close road noise"><svg><use href="#i-x"/></svg></button></div>
   <p id="nsum" aria-live="polite">Loading the noise map…</p>
   <div class="seg" id="nview" role="group" aria-label="Heatmap shows"><button data-v="today" aria-pressed="false">Today</button><button data-v="after" class="on" aria-pressed="true">With screens</button></div>
   <table><thead><tr><th scope="col">Seated ear height</th><th scope="col">Today</th><th scope="col">With screens</th></tr></thead><tbody></tbody></table>
   <div class="nscale" aria-hidden="true">${STEPS.map(([, c]) => `<i style="background:${c}"></i>`).join('')}</div>
   <div class="nticks" aria-hidden="true"><span>under 51 dB</span><span>60</span><span>over 72 dB</span></div>
   <h3>Try a screen</h3>
   <div class="ntry">${Object.entries(TRY).map(([k, v]) => `<button data-t="${k}" aria-pressed="false">${v[0]}</button>`).join('')}</div>
   <button id="nkeep" hidden>Keep it in this layout</button>
   <details><summary>How this is worked out</summary><p>Today's levels are Defra's 2022 road noise map: a daytime average (7am to 11pm), modelled on a 10 m grid at 4 m height, not measured here. It leaves out the railway. The change from screens uses the UK road noise method and is an estimate, good to about 3 dB. Contains Defra data under the Open Government Licence v3.0.</p></details>`;
  document.body.append(panel);
  const body = panel.querySelector('tbody');

  const existing = () => [screenLine({x: 0, z: 0, r: shedAngle, L: shed.L, h: 3.3, tl: 22}), screenLine({x: 0, z: 0, r: shedAngle + Math.PI / 2, L: shed.W, h: 3.3, tl: 22})];
  const line = o => { const s = LIB[o.userData.kind]?.screen; return s && screenLine({x: o.position.x, z: o.position.z, r: o.rotation.y, y: o.position.y, L: s.L * o.scale.x, h: s.h * o.scale.y, tl: s.tl}); };
  const screens = () => [...objects, ...(trial ? trial.children : [])].map(line).filter(Boolean);

  function buildMesh() {
    const {x0, x1, z0, z1, step} = AREA, nx = (x1 - x0) / step, nz = (z1 - z0) / step;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)) + .3);
    const c = document.createElement('canvas'); c.width = nx + 1; c.height = nz + 1;
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: tex, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, toneMapped: false, fog: false}));
    mesh.name = 'Road noise'; mesh.renderOrder = 1; scene.add(mesh); lidarParts.push(mesh);
  }
  const rgb = STEPS.map(([, c]) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const colour = db => { let k = 0; while (k < STEPS.length - 1 && db >= STEPS[k + 1][0]) k++; return rgb[k]; };

  // Fill the heatmap a few rows at a time so the page stays smooth on a phone
  function paint(list) {
    const me = ++job, c = tex.image, g = c.getContext('2d'), img = g.createImageData(c.width, c.height), ex = existing(), use = view === 'after' ? list : [];
    let j = 0;
    (function rows() {
      if (me !== job) return;
      const t0 = performance.now();
      while (j < c.height && performance.now() - t0 < 12) {
        for (let i = 0; i < c.width; i++) {
          const x = AREA.x0 + i * AREA.step, z = AREA.z0 + j * AREA.step;
          const db = levelToday(grid, x, z) + change({x, z, y: heightAt(x, z) + EAR}, sources, use, ex), q = (j * c.width + i) * 4;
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
    const list = screens(), ex = existing();
    const vals = SPOTS.map(([n, x, z]) => { const a = levelToday(grid, x, z); return [n, a, a + change({x, z, y: heightAt(x, z) + EAR}, sources, list, ex)]; });
    body.innerHTML = vals.map(([n, a, b]) => `<tr><th scope="row">${n}</th><td>${Math.round(a)} dB</td><td>${Math.round(b)} dB</td></tr>`).join('');
    const d = Math.round(vals[0][1] - vals[0][2]);
    $('nsum').textContent = list.length ? `At the canopy seating, what is in this layout takes off about ${d} dB: ${words(d)}.` : 'Nothing in this layout screens the road yet. Try one below, or add screens from the library.';
    panel.dataset.ready = ''; paint(list);
  }
  const sig = () => view + (trial?.name || '') + [...objects, ...(trial ? trial.children : [])].filter(o => LIB[o.userData.kind]?.screen)
    .map(o => [o.userData.kind, ...o.position.toArray(), o.rotation.y, ...o.scale.toArray()].map(v => typeof v === 'number' ? v.toFixed(2) : v).join()).join(';');
  const check = () => { if (!on || !grid) return; const s = sig(); if (s !== last) { last = s; update(); } };

  // A trial screen is only a preview until it is kept
  function setTrial(kind) {
    if (trial) { scene.remove(trial); trial = null; }
    if (kind) {
      trial = new THREE.Group(); trial.name = kind; const L = LIB[kind].screen.L;
      for (const run of TRY[kind][1]) for (let i = 1; i < run.length; i++) {
        const [ax, az] = run[i - 1], [bx, bz] = run[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / L));
        for (let k = 0; k < n; k++) {
          const t = (k + .5) / n, o = LIB[kind].make(); o.userData = {kind}; o.position.set(ax + (bx - ax) * t, 0, az + (bz - az) * t);
          o.position.y = heightAt(o.position.x, o.position.z); o.rotation.y = Math.atan2(az - bz, bx - ax); o.scale.x = len / n / L; trial.add(o);
        }
      }
      scene.add(trial); view = 'after';
    }
    $('nkeep').hidden = !kind; sync(); check();
  }
  function sync() {
    panel.querySelectorAll('[data-t]').forEach(b => { const v = trial?.name === b.dataset.t; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); });
    panel.querySelectorAll('[data-v]').forEach(b => { const v = view === b.dataset.v; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); });
  }
  async function toggle(v = !on) {
    on = v; panel.hidden = !on; document.body.classList.toggle('noise-open', on);
    btns.forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (!on) { setTrial(null); job++; if (mesh) mesh.visible = false; return; }
    if (!grid) {
      try { grid = await fetch(new URL('defra-laeq16h.json', BASE)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
      catch (e) { $('nsum').textContent = 'The noise map did not load. Close this and try again.'; return; }
      sources = roadSources(road, heightAt); buildMesh();
    }
    mesh.visible = on; last = ''; check();
  }
  btns.forEach(b => b.addEventListener('click', () => toggle()));
  $('nx').addEventListener('click', () => toggle(false));
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !grid) return;
    if (b.dataset.t) setTrial(trial?.name === b.dataset.t ? null : b.dataset.t);
    if (b.dataset.v) { view = b.dataset.v; sync(); check(); }
    if (b.id === 'nkeep' && trial) {
      const items = trial.children.map(o => [o.userData.kind, {x: o.position.x, z: o.position.z, r: o.rotation.y, s: o.scale.toArray()}]);
      setTrial(null); items.forEach(([k, o]) => add(k, o)); persist(); check();
    }
  });
  setInterval(check, 300);
}
