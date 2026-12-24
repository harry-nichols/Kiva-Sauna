// How much the page draws, and when. Good devices get the full look; slower ones step down by themselves.
//   detail.level   0 full, 1, 2, 3 lightest. It can change while the page is open.
//   onDetail(fn)   calls fn(level) now and every time the level changes.
//   wake(ms)       asks for a redraw, and keeps drawing for ms. Cheap enough to call on every frame.
// The page only redraws when something asks for it, so anything that animates must call wake() while it moves and is in view.
// To try a level by hand, add ?detail=0 to 3 to the page address: it then stays there.
import * as THREE from 'three';

const COARSE = matchMedia('(pointer: coarse)').matches, asked = new URLSearchParams(location.search).get('detail');
const fixed = /^[0-3]$/.test(asked ?? '') ? +asked : null;
// Little memory or few processor cores. Only Chromium says how much memory there is, and iPhones under-report their cores, so cores alone don't count.
const {deviceMemory: memory, hardwareConcurrency: cores = 8} = navigator;
export const WEAK = fixed !== null ? fixed >= 2 : memory !== undefined && (memory <= 4 || cores <= 4);
// Chosen once, as the page loads: smaller textures, fewer texture reads, half the undergrowth, lighter people
export const LIGHT = COARSE || WEAK;

/* ---- Levels ---- */
const LEVELS = [{pixels: 1.5, shadow: LIGHT ? 1024 : 2048, map: 20}, {pixels: 1.25, shadow: LIGHT ? 1024 : 2048, map: 28}, {pixels: 1, shadow: 1024, map: 36}, {pixels: .75, shadow: 1024, map: 48}];
export const detail = {level: fixed ?? (WEAK ? 2 : 0), get settings() { return LEVELS[this.level]; }};
const told = [];
export function onDetail(fn) { told.push(fn); fn(detail.level); }
function setLevel(n) { if (n === detail.level) return; detail.level = n; told.forEach(fn => fn(n)); wake(300); }

/* ---- When to draw ---- */
let until = 0, due = true, last = 0, stirred = 0;
export function wake(ms = 0) { due = true; if (ms) until = Math.max(until, performance.now() + ms); }
export const drawn = {count: 0};   // goes up with every redraw, for things that follow the picture (labels, pins)
const REST = 1000;   // a redraw now and then at rest, in case something changed without asking
export function shouldDraw(now = performance.now()) {
  if (!due && now > until && now - last < REST) return false;
  due = false; last = now; drawn.count++; return true;
}
// Whoever touches the page may be changing the scene, so check it on the next frame
for (const e of ['pointerdown', 'pointerup', 'click', 'wheel', 'keydown', 'keyup', 'input', 'change', 'resize', 'kiva-change', 'kiva-features']) addEventListener(e, () => { stirred++; wake(400); }, {capture: true, passive: true});
addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') wake(200); }, {capture: true, passive: true});
document.addEventListener('visibilitychange', () => wake(400));
// Models and pictures arriving
let loading = performance.now();
{ const M = THREE.DefaultLoadingManager, was = M.itemEnd; M.itemEnd = u => { was(u); loading = performance.now(); wake(300); }; }

/* ---- Steps down on a device that can't hold about 24 frames a second, and back up if that passes ----
   The time from one frame that drew to the next tells how long drawing takes. Displays and embedded views capped at 30 frames
   a second are not slow, and stutters while things load don't count. */
export function createPacer() {
  const born = performance.now(); let was = born, drew = false, n = 0, slow = 0, quick = 0, sum = 0, good = 0, fell = 0, rises = 0;
  return drawing => {
    const now = performance.now(), dt = now - was, count = drew; was = now; drew = drawing;
    if (fixed !== null || !count || dt > 400 || now - born < 4000 || now - loading < 1500 || document.hidden) return;
    n++; sum += dt; if (dt > 42) slow++; if (dt < 20) quick++;
    if (n < 40) return;
    if (slow > 24) { setLevel(Math.min(3, detail.level + (sum / n > 90 ? 2 : 1))); fell = now; good = 0; }
    else if (quick > 34 && detail.level > 0) { if (++good >= 4 && rises < 2 && now - fell > 15000) { rises++; good = 0; setLevel(detail.level - 1); } }
    else good = 0;
    n = slow = quick = sum = 0;
  };
}

/* ---- Less work per redraw ----
   Copies of the same part (cars, lamps, wall panels) are drawn together in one go, and shadows are redrawn only when something that
   casts one, or the sun, has changed. The scene itself is untouched: the grouping exists only while a frame is being drawn, so
   picking, moving and Photo view work on the real objects. */
export function createDrawer({renderer, scene, camera, sun, roots, skip}) {
  const group = new THREE.Group(); group.name = 'Drawn together'; group.visible = false; group.matrixAutoUpdate = false; scene.add(group);
  const sunAt = new THREE.Vector3(NaN); let hidden = [], groups = new Map(), partsWere = NaN, shadowsWere = NaN, looked = -1e9, seen = -1;
  renderer.shadowMap.autoUpdate = false;
  const F = new Float32Array(1), I = new Int32Array(F.buffer), mix = (h, x) => { F[0] = x; return Math.imul(h ^ I[0], 16777619) ^ h >>> 13; };
  const place = (h, m) => { const e = m.matrixWorld.elements; for (const i of [0, 2, 5, 8, 10, 12, 13, 14]) h = mix(h, e[i]); return h; };
  const walk = (o, f) => { if (!o.visible || o === group || skip().includes(o)) return; f(o); for (const c of o.children) walk(c, f); };
  function check() {
    let parts = 7, shadows = 7; const list = [];
    scene.updateMatrixWorld();
    walk(scene, o => { if (o.isMesh && o.castShadow) { shadows = place(mix(mix(shadows, o.id), o.geometry.id), o); if (o.isInstancedMesh) shadows = mix(shadows, o.instanceMatrix.version); const t = o.customDepthMaterial?.map; if (t) shadows = mix(shadows, t.version); } });
    for (const r of roots()) walk(r, o => { if (!o.isMesh) return; list.push(o); parts = place(mix(mix(mix(parts, o.id), o.geometry.id), o.material.id ?? 0), o); });
    if (shadows !== shadowsWere) { shadowsWere = shadows; renderer.shadowMap.needsUpdate = true; wake(); }
    if (parts !== partsWere) { partsWere = parts; gather(list); wake(); }
  }
  // Only the groups that something moved in, came to or went from are touched, so that a drag stays quick
  function gather(list) {
    const sets = new Map(), were = groups; groups = new Map(); hidden = [];
    for (const o of list) {
      const m = o.material;
      if (o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(m) || m.transparent || o.customDepthMaterial || o.renderOrder || o.layers.mask !== 1 || o.matrixWorld.determinant() <= 0) continue;
      const k = o.geometry.id + '|' + m.id + '|' + +o.castShadow + +o.receiveShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o);
    }
    for (const [k, set] of sets) {
      if (set.length < 3) continue;
      const [a] = set; let im = were.get(k);
      if (im?.count === set.length) were.delete(k);
      else { im = new THREE.InstancedMesh(a.geometry, a.material, set.length); im.castShadow = a.castShadow; im.receiveShadow = a.receiveShadow; im.raycast = () => {}; group.add(im); }
      const at = im.instanceMatrix, now = new Float32Array(at.array.length); set.forEach((o, i) => o.matrixWorld.toArray(now, i * 16));
      if (now.some((x, i) => x !== at.array[i])) { at.array.set(now); at.needsUpdate = true; im.computeBoundingSphere(); }
      groups.set(k, im); hidden.push(...set);
    }
    for (const im of were.values()) { im.removeFromParent(); im.dispose(); }
  }
  return {
    // Call on every tick. `now` checks the whole scene at once, for something being dragged
    look(always) { const t = performance.now(); if (always || seen !== stirred || t - looked > 250) { looked = t; seen = stirred; check(); }
      if (!sunAt.equals(sun.position)) { sunAt.copy(sun.position); renderer.shadowMap.needsUpdate = true; } },
    draw() {
      group.visible = true; for (const o of hidden) o.layers.mask = 0;
      try { renderer.render(scene, camera); } finally { group.visible = false; for (const o of hidden) o.layers.mask = 1; }
    },
  };
}

// Joins fixed parts that share a material into one mesh each, in `root`'s own space. `lifted` parts are switched off together, so they are
// joined apart from the rest; the joined ones are returned. Parts marked userData.solo, named, or listed in `keep` stay as they are.
export function joinParts(root, lifted, keep, merge) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), up = new Set(lifted), stay = new Set(keep), sets = new Map(), out = [];
  const walk = (o, lift) => {
    if (stay.has(o) || o.userData.solo || !o.visible || (o.isMesh && o.name)) return;
    lift ||= up.has(o);
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.userData.weathered && !o.material.transparent && o.geometry.attributes.uv && o.geometry.attributes.normal && Math.abs(o.matrixWorld.determinant()) > 1e-9) {
      const k = [o.material.id, +lift, +o.castShadow, +o.receiveShadow].join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o);
    }
    [...o.children].forEach(c => walk(c, lift));
  };
  walk(root, false);
  for (const [k, set] of sets) {
    if (set.length < 2) continue;
    const g = merge(set.map(o => { const s = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n in s.attributes) if (!['position', 'normal', 'uv'].includes(n)) s.deleteAttribute(n); s.morphAttributes = {}; return s.applyMatrix4(inv.clone().multiply(o.matrixWorld)); }));
    if (!g) continue;
    const [a] = set, m = new THREE.Mesh(g, a.material); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow;
    set.forEach(o => { [...o.children].forEach(c => root.attach(c)); o.removeFromParent(); }); root.add(m); if (+k.split(',')[1]) out.push(m);
  }
  return out;
}
