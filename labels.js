// Floating labels: a light pill with a thin line down to a dot on a feature of the site.
// Labels belong to the site, not to a phase. They are kept in this browser and travel with Copy layout.
export function initLabels({THREE, scene, camera, canvas, heightAt, defaults = []}) {
  const KEY = 'sauna-site-labels-v1';
  const $ = id => document.getElementById(id);
  const host = $('view');
  const layer = document.createElement('div'); layer.id = 'labels';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); layer.append(svg); document.body.append(layer);

  let list = [], show = true, uid = 1, active = null, placing = null; // placing: 'new' or a label to move
  const els = new Map();

  // ---- storage ----
  const clean = a => (Array.isArray(a) ? a : []).filter(l => l && isFinite(+l.x) && isFinite(+l.y) && isFinite(+l.z))
    .map(l => ({id: uid++, text: String(l.text ?? 'Label').slice(0, 60), x: +l.x, y: +l.y, z: +l.z, h: Math.min(30, Math.max(.3, +l.h || 2.2))}));
  const plain = () => list.map(({text, x, y, z, h}) => ({text, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), h: +h.toFixed(2)}));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({show, list: plain()})); } catch (e) {} };
  const load = () => {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (d && Array.isArray(d.list)) { show = d.show !== false; return clean(d.list); }
    return clean(defaults);
  };

  // ---- elements ----
  function build() {
    els.forEach(e => { e.pill.remove(); e.line.remove(); e.dot.remove(); }); els.clear();
    list.forEach(l => {
      const pill = document.createElement('button'); pill.className = 'lab'; pill.type = 'button'; pill.textContent = l.text;
      pill.addEventListener('click', () => edit(l));
      const line = document.createElementNS(NS, 'line'), dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 3.5);
      svg.append(line, dot); layer.append(pill); els.set(l, {pill, line, dot});
    });
    syncUi();
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function place() {
    const w = innerWidth, h = innerHeight;
    list.forEach(l => {
      const e = els.get(l); if (!e) return;
      a.set(l.x, l.y, l.z).project(camera); b.set(l.x, l.y + l.h, l.z).project(camera);
      const ok = show && a.z > -1 && a.z < 1 && Math.abs(a.x) < 1.3 && Math.abs(a.y) < 1.3;
      e.pill.style.display = ok ? '' : 'none'; e.line.style.display = e.dot.style.display = ok ? '' : 'none';
      if (!ok) return;
      const ax = (a.x + 1) / 2 * w, ay = (1 - a.y) / 2 * h; let bx = (b.x + 1) / 2 * w, by = (1 - b.y) / 2 * h;
      // keep a readable stalk however far away the camera is
      const len = Math.hypot(bx - ax, by - ay); if (len < 30) { bx = ax; by = ay - 30; }
      // a label near the camera would fly off the screen: keep the pill in view
      bx = Math.min(w - 50, Math.max(50, bx)); by = Math.min(h - 12, Math.max(96, by));
      e.pill.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px) translate(-50%,-100%)`;
      e.line.setAttribute('x1', ax); e.line.setAttribute('y1', ay); e.line.setAttribute('x2', bx); e.line.setAttribute('y2', by);
      e.dot.setAttribute('cx', ax); e.dot.setAttribute('cy', ay);
      e.pill.classList.toggle('sel', l === active);
    });
    requestAnimationFrame(place);
  }

  // ---- picking a point on the model ----
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const isHelper = o => { for (; o; o = o.parent) if (o.isTransformControlsGizmo || o.isTransformControlsPlane || o.isTransformControlsRoot || o.isLine || o.type === 'GridHelper') return true; return false; };
  function pick(ev) {
    const r = canvas.getBoundingClientRect(); ptr.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(scene.children, true).find(i => i.object.isMesh && i.object.visible && !isHelper(i.object) && i.object.material && !i.object.material.isShaderMaterial);
    return hit ? hit.point : null;
  }
  let down = null;
  host.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; }, true);
  host.addEventListener('pointerup', e => {
    if (!placing || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const p = pick(e); if (!p) return;
    e.stopPropagation();
    let l = placing;
    if (l === 'new') { l = {id: uid++, text: 'New label', x: 0, y: 0, z: 0, h: 2.2}; list.push(l); }
    l.x = p.x; l.y = p.y; l.z = p.z; setPlacing(null); build(); save(); edit(l, l.text === 'New label');
  }, true);
  function setPlacing(v) {
    placing = v; document.body.classList.toggle('lab-placing', !!v);
    $('labhint').hidden = !v; if (v) { show = true; closeEdit(false); }
  }

  // ---- edit bar ----
  const bar = $('labedit'), input = $('labtext');
  function edit(l, focus) { active = l; bar.hidden = false; input.value = l.text; if (focus) { input.focus(); input.select(); } }
  function closeEdit(keep) { if (active && !active.text.trim()) active.text = 'Label'; active = null; bar.hidden = true; if (keep !== false) { build(); save(); } }
  input.addEventListener('input', () => { if (!active) return; active.text = input.value.slice(0, 60); els.get(active).pill.textContent = active.text || ' '; save(); });
  input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') closeEdit(); });
  $('labdone').addEventListener('click', () => closeEdit());
  $('labmove').addEventListener('click', () => { if (active) setPlacing(active); });
  $('labdel').addEventListener('click', () => { if (!active) return; list.splice(list.indexOf(active), 1); active = null; bar.hidden = true; build(); save(); });
  $('labup').addEventListener('click', () => { if (active) { active.h = Math.min(30, active.h + .5); save(); } });
  $('labdown').addEventListener('click', () => { if (active) { active.h = Math.max(.3, active.h - .5); save(); } });
  $('labcancel').addEventListener('click', () => setPlacing(null));
  addEventListener('keydown', e => { if (e.key === 'Escape' && placing) setPlacing(null); });

  // ---- menu ----
  function syncUi() {
    layer.classList.toggle('off', !show);
    const t = $('labtoggle'); if (t) t.lastChild.textContent = show ? 'Hide labels' : 'Show labels';
  }
  $('labadd').addEventListener('click', () => { setPlacing('new'); syncUi(); save(); });
  $('labtoggle').addEventListener('click', () => { show = !show; if (!show) closeEdit(false); syncUi(); save(); });

  list = load(); build(); requestAnimationFrame(place);
  return {
    get: () => plain(),
    set: a => { list = clean(a); active = null; bar.hidden = true; show = true; build(); save(); }
  };
}
