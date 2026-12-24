import {drawn} from './models/realism/detail.js?v=2';
import {isTap, shows} from './tap.js?v=2';
import {read as stored, write as store, onOtherTab} from './store.js?v=1';
import {phone, covered, onEscape} from './panels.js?v=3';

// Floating labels: a light pill with a thin line down to a dot on a feature of the site.
//
// Two sorts of label:
//  - Site labels come from the `features` list passed in by index.html. Each is either fixed to a spot
//    ({key, text, x, z, y or up}) or tied to a kind of object ({key, text, kinds, up}). A tied label follows its object
//    when it is moved and only shows in the phases that have one. `phases` limits a fixed label to some phases, `when` to times its test passes.
//  - Labels the viewer adds. If the spot tapped is on an object, the label follows that object too, and goes when it is deleted.
// Each feature shows a faint dot once the camera is near it, so that a view of the whole site is clear of them. Its label fades in when the mouse comes near, or when the dot is tapped on a touch screen;
// "Every label at once" in Layers keeps them all up, for presenting.
// `others()` lists what stands in the phases that aren't on screen. `seen(point)` can hide a label, such as one behind a wall. Labels also keep clear of the buttons and panels. `deselect()` lets go of the selected object:
// it is either an object or a label that is open for changes.
// Both can be renamed, moved, raised, lowered and deleted. Changes are kept in this browser and travel with Copy layout.
export function initLabels({THREE, scene, camera, canvas, heightAt, objects, getPhase, features, others = () => [], seen = () => true, deselect}) {
  const KEY = 'sauna-site-labels-v1';
  const SHOWS = 26, GONE = 40; // metres from the camera: dots are at their clearest within the first and gone by the second
  const NEAR = 1.5; // metres: how close an object must be to where a viewer's label last saw it
  const $ = id => document.getElementById(id);
  const host = $('view');
  const layer = document.createElement('div'); layer.id = 'labels';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); layer.append(svg); document.body.append(layer);

  let list = [], show = true, all = false, active = null, near = null, placing = null; // placing: 'new' or a label to move
  const els = new Map();
  const num = v => v !== null && v !== '' && isFinite(+v);
  const r2 = v => +(+v).toFixed(2);
  const high = (v, or) => Math.min(30, Math.max(.3, num(v) ? +v : or));

  // ---- storage ----
  // Site label: {f: feature, text, h, off (dot moved: offset from the object, or world spot), gone}. Viewer's: {text, h, x, y, z, kind?, off?}
  const site = (f, s = {}) => ({f, text: String(s.text ?? f.text).slice(0, 60), h: high(s.h, f.h ?? 2), off: Array.isArray(s.off) && s.off.length === 3 && s.off.every(num) ? s.off.map(Number) : null, gone: !!s.gone});
  function read(a) {
    a = (Array.isArray(a) ? a : []).filter(l => l && typeof l === 'object');
    const old = !a.some(l => l.key); // saved before site labels existed: a plain list that began with the Toilet label
    const own = a.filter(l => !l.key && num(l.x) && num(l.y) && num(l.z));
    const out = features.map(f => {
      let s = a.find(l => l.key === f.key);
      if (old && a.length && f.key === 'toilet') {
        const i = own.findIndex(l => l.text === 'Toilet' || Math.hypot(l.x - f.x, l.z - f.z) < .05);
        if (i >= 0) { const o = own.splice(i, 1)[0]; s = {text: o.text, h: o.h}; if (Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z) > .05) s.off = [o.x, o.y, o.z]; }
      }
      return site(f, s);
    });
    own.forEach(l => out.push({text: String(l.text ?? 'Label').slice(0, 60), h: high(l.h, 2.2), x: +l.x, y: +l.y, z: +l.z,
      ...(l.kind && Array.isArray(l.off) && l.off.length === 3 && l.off.every(num) ? {kind: String(l.kind), off: l.off.map(Number)} : {})}));
    return out;
  }
  const plain = (l = list) => l.map(l => l.f
    ? {key: l.f.key, ...(l.text !== l.f.text && {text: l.text}), ...(l.h !== (l.f.h ?? 2) && {h: r2(l.h)}), ...(l.off && {off: l.off.map(r2)}), ...(l.gone && {gone: true})}
    : {text: l.text, x: r2(l.x), y: r2(l.y), z: r2(l.z), h: r2(l.h), ...(l.kind && {kind: l.kind, off: l.off.map(r2)})});
  const save = () => { store(KEY, {show, all, list: plain()}); dispatchEvent(new Event('kiva-change')); };
  const load = () => {
    const d = stored(KEY); if (d) { show = d.show !== false; all = d.all === true; }
    return read(d?.list);
  };

  // ---- where a label points ----
  // The object a label is tied to, or null. Phases rebuild their objects, so look again once the old one has gone.
  function target(l) {
    if (l.o && objects.includes(l.o)) return l.o;
    if (l.f) l.o = objects.find(o => l.f.kinds.includes(o.userData.kind)) || null;
    else {
      let best = NEAR; l.o = null;
      objects.forEach(o => { if (o.userData.kind !== l.kind) return; const d = Math.hypot(o.position.x - l.x, o.position.z - l.z); if (d < best) { best = d; l.o = o; } });
    }
    return l.o;
  }
  const v = new THREE.Vector3();
  function spot(l, out) {
    const f = l.f;
    if (f ? f.kinds : l.kind) {
      const o = target(l); if (!o) return false;
      if (l.off) { out.fromArray(l.off).applyQuaternion(o.quaternion).add(o.position); }
      else out.copy(o.position).setY(o.position.y + (f.up ?? 1) * o.scale.y);
      if (!f && (l.x !== o.position.x || l.z !== o.position.z)) { l.x = o.position.x; l.y = o.position.y; l.z = o.position.z; later(); }
      return true;
    }
    if (f) {
      if (f.phases && !f.phases.includes(getPhase())) return false;
      if (f.when && !f.when()) return false;
      if (l.off) out.fromArray(l.off); else out.set(f.x, f.y ?? heightAt(f.x, f.z) + (f.up ?? 0), f.z);
    } else out.set(l.x, l.y, l.z);
    return true;
  }
  let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(save, 600); };

  // ---- elements ----
  // "Blue sauna · seats 10" shows its second half lighter, and phones leave it out
  function write(pill, l) {
    const [a, ...rest] = (l.text || ' ').split(' · ');
    pill.textContent = a;
    if (rest.length) { const s = document.createElement('small'); s.textContent = rest.join(' · '); pill.append(s); }
    pill.setAttribute('aria-label', l.text);
  }
  function build() {
    els.forEach(e => { e.pill.remove(); e.line.remove(); e.dot.remove(); }); els.clear();
    list.forEach(l => {
      if (l.gone) return;
      const pill = document.createElement('button'); pill.className = 'lab' + (l.f ? ' site' : ''); pill.type = 'button'; write(pill, l);
      pill.addEventListener('click', () => edit(l));
      const line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 3.5);
      svg.append(line, dot); layer.append(pill); els.set(l, {pill, line, dot, w: 0, out: false, on: false});
    });
    syncUi();
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const rank = l => l === active ? -3 : l === near ? -2 : l.f ? list.indexOf(l) : -1; // the one being edited, then the viewer's own, then site labels in list order
  let nudged = false, placedAt = -1e9, frame = -1;
  function place(now = 0) {
    requestAnimationFrame(place);
    // Nothing to move unless the picture or the pointer did
    if (!show || (frame === drawn.count && !nudged && now - placedAt < 250)) return;
    frame = drawn.count; nudged = false; placedAt = now;
    const w = innerWidth, h = innerHeight, small = phone.matches, top = small && h > 500 ? 146 : 96, foot = small ? 84 : 12;
    const taken = [], controls = covered(now);
    hover();
    [...els.keys()].sort((p, q) => rank(p) - rank(q)).forEach(l => {
      const e = els.get(l);
      let ok = spot(l, v) && (l === active || seen(v));
      if (ok) {
        a.copy(v).project(camera); b.copy(v).setY(v.y + l.h).project(camera);
        ok = a.z > -1 && a.z < 1 && Math.abs(a.x) < 1 && Math.abs(a.y) < 1;
      }
      const strength = all || l === active ? 1 : Math.min(1, Math.max(0, (GONE - v.distanceTo(camera.position)) / (GONE - SHOWS))); if (strength < .05) ok = false;
      const ax = (a.x + 1) / 2 * w, ay = (1 - a.y) / 2 * h;
      if (ok && l !== active) ok = !controls.some(c => ax > c.left - 4 && ax < c.right + 4 && ay > c.top - 4 && ay < c.bottom + 4);
      e.pill.style.display = e.line.style.display = e.dot.style.display = ok ? '' : 'none';
      e.ok = ok; if (!ok) { e.on = false; return; }
      e.dot.style.setProperty('--near', strength.toFixed(2));
      let bx = (b.x + 1) / 2 * w, by = (1 - b.y) / 2 * h;
      // keep a readable stalk however far away the camera is, and a short one while labels come and go with the pointer. The one being edited shows its real height
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 26) { bx = ax; by = ay - 26; }
      else if (!all && l !== active && len > 60) { bx = ax + (bx - ax) * 60 / len; by = ay + (by - ay) * 60 / len; }
      // a label near the camera would fly off the screen: keep the pill in view
      const pw = (e.w ||= e.pill.offsetWidth), ph = 26;
      bx = Math.min(w - pw / 2 - 8, Math.max(pw / 2 + 8, bx)); by = Math.min(h - foot, Math.max(top, by));
      const under = y => controls.find(c => bx + pw / 2 > c.left - 6 && bx - pw / 2 < c.right + 6 && y > c.top - 6 && y - ph < c.bottom + 6);
      const c = under(by);
      if (c && c.top > h / 2) by = c.top - 8;
      else if (c) { by = c.bottom + 8 + ph; if (by > ay - 6 && by - ph < ay + 10) by = ay + 10 + ph; } // below the button, and below its own dot if they'd meet
      const forced = l === active || l === near;
      e.on = forced || all;
      if (e.on) {
        // Where pills would overlap, lift this one clear; if there is no room, leave just its dot until the view opens up
        const gap = e.out ? 10 : 4;
        const hits = y => !!under(y) || taken.some(t => Math.abs(t.x - bx) < (t.w + pw) / 2 + gap && Math.abs(t.y - y) < ph + gap);
        let y = by, tries = small ? 2 : 3; while (hits(y) && tries--) y -= ph + 6;
        e.out = !forced && (y < top || hits(y));
        if (e.out) e.on = false; else { by = forced && y < top ? by : y; taken.push({x: bx, y: by, w: pw}); }
      }
      Object.assign(e, {ax, ay, bx, by});
      [e.pill, e.line, e.dot].forEach(n => n.classList.toggle('lit', e.on));
      e.pill.tabIndex = e.on ? 0 : -1;
      e.pill.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px) translate(-50%,-100%)`;
      e.line.setAttribute('x1', ax); e.line.setAttribute('y1', ay); e.line.setAttribute('x2', bx); e.line.setAttribute('y2', by);
      e.dot.setAttribute('cx', ax); e.dot.setAttribute('cy', ay);
      e.pill.classList.toggle('sel', l === active);
    });
  }

  // ---- which label the pointer is near ----
  const REACH = 60, TAP = 24; // pixels from the dot: mouse, finger
  let mouse = null, tapped = null, tapTimer = 0, over = null;
  // The label at a point. The picture has the pointer even there (ui.css), so that the wheel and a drag work on a label as anywhere
  const labelAt = (x, y) => { for (const [l, e] of els) if (e.on && Math.abs(x - e.bx) < e.w / 2 && y > e.by - 26 && y < e.by) return l; return null; };
  const nearest = (x, y, reach) => {
    let best = null, d = reach;
    els.forEach((e, l) => { if (!e.ok) return; const q = Math.hypot(e.ax - x, e.ay - y); if (q < d) { d = q; best = l; } });
    return {l: best, d};
  };
  // Distance from the pointer to a label's line, so it stays up on the way from the dot to the label
  const toLine = (e, x, y) => { const dx = e.bx - e.ax, dy = e.by - e.ay, t = Math.min(1, Math.max(0, ((x - e.ax) * dx + (y - e.ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(e.ax + dx * t - x, e.ay + dy * t - y); };
  function hover() {
    const was = over; over = mouse && !placing ? labelAt(mouse.x, mouse.y) : null;
    if (over !== was) { els.get(was)?.pill.classList.remove('over'); els.get(over)?.pill.classList.add('over'); document.body.classList.toggle('lab-over', !!over); }
    if (tapped && !els.has(tapped)) tapped = null;
    if (!mouse) { near = tapped; return; }
    const {x, y} = mouse, e = near && els.get(near), n = nearest(x, y, REACH);
    if (e && e.ok) {
      if (Math.abs(x - e.bx) < e.w / 2 + 6 && y > e.by - 34 && y < e.by + 6) return; // on the label itself
      if (n.l !== near && n.d > 12 && toLine(e, x, y) < 12) return;
    }
    near = n.l;
  }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    nudged = true;
    mouse = host.contains(e.target) && !e.buttons ? {x: e.clientX, y: e.clientY} : null; tapped = null; // not while turning the view or over the controls
  });
  document.documentElement.addEventListener('pointerleave', () => { mouse = null; });
  const remeasure = () => els.forEach(e => { e.w = 0; });
  phone.addEventListener('change', remeasure); document.fonts?.ready.then(remeasure);

  // ---- picking a point on the model ----
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const isHelper = o => { for (; o; o = o.parent) if (o.isTransformControlsGizmo || o.isTransformControlsPlane || o.isTransformControlsRoot || o.isLine || o.type === 'GridHelper') return true; return false; };
  function pick(ev) {
    const r = canvas.getBoundingClientRect(); ptr.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(scene.children, true).find(i => i.object.isMesh && shows(i.object) && !isHelper(i.object) && i.object.material && !i.object.material.isShaderMaterial);
    if (!hit) return null;
    let o = hit.object; while (o && !objects.includes(o)) o = o.parent;
    return {p: hit.point, o};
  }
  const offset = (o, p) => p.clone().sub(o.position).applyQuaternion(o.quaternion.clone().invert()).toArray();
  function point(l, {p, o}) {
    if (l.f) { const t = l.f.kinds && target(l); l.off = t ? offset(t, p) : p.toArray(); return; }
    delete l.kind; delete l.off; l.o = null; l.x = p.x; l.y = p.y; l.z = p.z;
    // your own .glb models aren't saved with the layout, so a label on one stays where it is
    if (o && o.userData.kind !== 'custom') { l.kind = o.userData.kind; l.off = offset(o, p); l.o = o; l.x = o.position.x; l.y = o.position.y; l.z = o.position.z; }
  }
  host.addEventListener('pointerup', e => {
    if (!isTap(e)) return;
    // e.labelTap tells the scene script this tap is ours. The event itself must carry on, or the camera control never sees the release.
    if (!placing) {
      const l = show && labelAt(e.clientX, e.clientY); if (l) { e.labelTap = e.onLabel = true; return edit(l); }
      if (e.pointerType !== 'touch' || !show) return;
      const n = nearest(e.clientX, e.clientY, TAP);
      mouse = null; tapped = n.l; clearTimeout(tapTimer);
      if (n.l) { e.labelTap = true; tapTimer = setTimeout(() => { tapped = null; }, 6000); }
      return;
    }
    e.labelTap = true;
    const hit = pick(e); if (!hit) return;
    let l = placing; const fresh = l === 'new';
    if (fresh) { l = {text: 'New label', x: 0, y: 0, z: 0, h: 2.2}; list.push(l); }
    point(l, hit); setPlacing(null); build(); save(); edit(l, fresh);
  }, true);
  function setPlacing(t) {
    placing = t; document.body.classList.toggle('lab-placing', !!t);
    $('labhint').hidden = !t; if (t) { show = true; closeEdit(); }
  }

  // ---- edit bar ----
  const bar = $('labedit'), input = $('labtext');
  function edit(l, focus) { if (active !== l) closeEdit(); deselect(); active = l; bar.hidden = false; input.value = l.text; if (focus) { input.focus(); input.select(); } }
  function closeEdit() { if (!active) return; if (!active.text.trim()) active.text = active.f ? active.f.text : 'Label'; active = null; bar.hidden = true; build(); save(); }
  input.addEventListener('input', () => { if (!active) return; active.text = input.value.slice(0, 60); const e = els.get(active); if (e) { write(e.pill, active); e.w = 0; } save(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') closeEdit(); });
  $('labdone').addEventListener('click', closeEdit);
  $('labmove').addEventListener('click', () => { if (active) setPlacing(active); });
  $('labdel').addEventListener('click', () => { if (!active) return; if (active.f) active.gone = true; else list = list.filter(l => l !== active); active = null; bar.hidden = true; build(); save(); });
  $('labup').addEventListener('click', () => { if (active) { active.h = Math.min(30, active.h + .5); save(); } });
  $('labdown').addEventListener('click', () => { if (active) { active.h = Math.max(.3, active.h - .5); save(); } });
  $('labcancel').addEventListener('click', () => setPlacing(null));
  onEscape(() => placing ? (setPlacing(null), true) : active && (closeEdit(), true), true);

  // ---- menu and Layers ----
  function syncUi() {
    layer.classList.toggle('off', !show);
    $('labtoggle').classList.toggle('on', show); $('laball').classList.toggle('on', all && show); // switches in the Layers list
    $('labback').style.display = list.some(l => l.gone) ? '' : 'none';
  }
  $('labadd').addEventListener('click', () => { setPlacing('new'); syncUi(); save(); });
  $('labtoggle').addEventListener('click', () => { show = !show; if (!show) closeEdit(); syncUi(); save(); });
  $('laball').addEventListener('click', () => { all = !all || !show; show = true; syncUi(); save(); });
  $('labback').addEventListener('click', () => { list.forEach(l => { l.gone = false; }); show = true; build(); save(); });

  const put = a => { setPlacing(null); list = read(a); active = null; bar.hidden = true; build(); };
  list = load(); build(); requestAnimationFrame(place);
  onOtherTab(KEY, d => { if (d && JSON.stringify(d.list) !== JSON.stringify(plain())) put(d.list); });
  return {
    get: () => plain(),
    tidy: a => plain(read(a)),   // any saved list, as get() would give it
    set: (a, keep) => { if (!keep) show = true; put(a); save(); },
    // Call before an object is deleted: the viewer's own labels go with it. Not where another phase has one like it in the same place, which the label is on as well
    drop(o) {
      if (others().some(w => w.kind === o.userData.kind && Math.hypot(w.x - o.position.x, w.z - o.position.z) < NEAR)) return;
      const left = list.filter(l => l.f || !l.kind || target(l) !== o); if (left.length === list.length) return;
      setPlacing(null); closeEdit(); list = left; build(); save();
    },
    close: closeEdit
  };
}
