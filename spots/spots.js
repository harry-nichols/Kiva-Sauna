// 360° photo spots: a quiet ring painted on the ground of the model, part of the scene like anything else there. It says "360° view" only when pointed at,
// or once the camera is near on a touch screen. Pressing it shows a realistic picture taken from that spot, which you can look round
// in every direction. The phase buttons then switch between the four phases' pictures without turning the view, so before and after line up.
//
// The pictures are rendered in Blender (tools/render), not drawn from the live model, so they always show the site's own design and never a viewer's changes.
// spots/<spot>/<phase>.webp is the full picture and <phase>-small.webp shows until it arrives; tools/spots/pack.py makes both. North is in the
// middle of every picture, and all the pictures of one spot are taken from exactly the same place. Nothing is downloaded until a ring is pressed.
//
// index.html asks `open` before drawing the model, which rests while a picture covers it, and sends phase changes through phase().
import {isTap} from '../tap.js?v=2';
import {calm, forPicture, onEscape, tell} from '../panels.js?v=3';

const PICS = 1;   // raise when a picture changes
const SPOTS = [
  // eye: where the camera stood; to: what the picture opens on. Site metres: x east, y up, z south
  // phases: the ones whose picture is ready to be seen. The ring shows only in those, and going to another phase leads back to the model
  {key: 'barrels', phases: ['current', 'phase1', 'growth', 'phase2'], name: 'the barrel saunas spot', eye: [4.29, 2.85, 12.97], to: [10.34, 1.64, 10.84]}
];
const PHASES = {current: 'The site today', phase1: 'The Pop-up', growth: 'Growth', phase2: 'The Vision'};
// These change or move about the model, so pressing one goes back to it first
const MODEL = '#orbit, #walk, #top, #layersbtn, #timebtn, #resetview, #libtoggle, #featbtn, #photobtn, #tourpick button, #labadd, #labback, #load, #earlier';

const FADE = .55, RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function initSpots({THREE, camera, scene, heightAt, getPhase, isEdited, select, drawn, wake, light}) {
  const $ = id => document.getElementById(id), body = document.body;
  body.insertAdjacentHTML('beforeend', `<div id="spots"></div>
<section id="pano" aria-label="360° picture" hidden>
 <canvas tabindex="0" aria-label="360° picture. Drag, or use the arrow keys, to look around"></canvas>
 <i id="panoload" aria-hidden="true"></i>
</section>
<div id="panobar" class="glass" hidden>
 <button id="panoback"><svg><use href="#i-orbit"/></svg><span><i>Back to </i>3D model</span></button>
 <p aria-live="polite"><b></b><span></span></p>
</div>`);
  const pano = $('pano'), canvas = pano.querySelector('canvas'), bar = $('panobar'), load = $('panoload');

  // ---- the rings ----
  // Two arcs that chase each other, for "all the way round", with a faint dark edge so they read on both grass and woodchip
  function ringPicture() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512; g.translate(256, 256); g.lineCap = 'round';
    const arcs = () => { for (const a of [0, Math.PI]) {
      g.beginPath(); g.arc(0, 0, 196, a + .22, a + Math.PI - .34); g.stroke();
      g.save(); g.rotate(a + Math.PI - .3); g.translate(196, 0); g.beginPath(); g.moveTo(-34, -30); g.lineTo(0, 4); g.lineTo(34, -30); g.stroke(); g.restore();
    } };
    g.shadowColor = 'rgba(20,24,14,.9)'; g.shadowBlur = 16; g.strokeStyle = '#fff'; g.lineWidth = 17; arcs(); g.shadowBlur = 0; arcs();
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 176); f.addColorStop(0, 'rgba(255,255,255,.3)'); f.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 170, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const SIZE = 1.15, COLOUR = 0xf3c878, LIT = 0xffe9c4, SEEN = .85, BEHIND = [.25, .8];   // metres from middle to edge; how strong it is in view, and through what stands in front, close up and from afar
  const group = new THREE.Group(), map = ringPicture(); group.name = '360° spots'; scene.add(group);
  const paint = more => new THREE.MeshBasicMaterial({map, color: COLOUR, transparent: true, fog: false, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, ...more});
  const v = new THREE.Vector3(), touch = matchMedia('(hover:none)');
  const rings = SPOTS.map(s => {
    const mesh = new THREE.Group(), [x, , z] = s.eye;
    for (const m of [paint({opacity: SEEN}), paint({opacity: BEHIND[0], depthFunc: THREE.GreaterDepth})]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 2, SIZE * 2, 8, 8), m); o.raycast = () => {}; o.renderOrder = 8; mesh.add(o); }
    group.add(mesh);
    const b = document.createElement('button'); b.className = 'spot'; b.textContent = '360° view'; b.setAttribute('aria-label', `Open the 360° picture from ${s.name}`);
    b.onclick = () => enter(s, b); $('spots').append(b); return {s, b, mesh, x, z, on: false};
  });
  // Laid over the slope of the ground, which is not final until a moment after the page opens
  function lay() { for (const {mesh, x, z} of rings) {
    const y = heightAt(x, z); mesh.position.set(x, y + .05, z);
    for (const o of mesh.children) { const p = o.geometry.attributes.position, flat = o.userData.flat ??= p.array.slice(); for (let i = 0; i < p.count; i++) { const a = flat[i * 3], b = -flat[i * 3 + 1]; p.setXYZ(i, a, heightAt(x + a, z + b) - y, b); } p.needsUpdate = true; o.geometry.computeBoundingSphere(); }
  } wake(); }
  lay(); setTimeout(lay, 3500);

  let frame = -1, over = null;
  function place() {
    requestAnimationFrame(place);
    if (spot || frame === drawn.count) return; frame = drawn.count;
    for (const r of rings) {
      const show = r.s.phases.includes(getPhase()) && !body.classList.contains('touring'); if (r.mesh.visible !== show) { r.mesh.visible = show; wake(); }
      const far = v.copy(r.mesh.position).distanceTo(camera.position), size = clamp(far / 28, 1, 3); if (Math.abs(r.mesh.scale.x - size) > .01) { r.mesh.scale.setScalar(size); wake(); }
      r.behind = BEHIND[0] + (BEHIND[1] - BEHIND[0]) * clamp((far - 18) / 40, 0, 1); if (r !== over) r.mesh.children[1].material.opacity = r.behind;
      const tilt = Math.abs(camera.position.y - v.y) / far, w = SIZE * size * innerHeight / (2 * far * Math.tan(camera.fov * RAD / 2)); v.project(camera);
      r.on = show && v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; r.b.hidden = !r.on; if (!r.on) continue;
      Object.assign(r, {px: (v.x + 1) / 2 * innerWidth, py: (1 - v.y) / 2 * innerHeight, w, h: w * tilt});
      r.b.classList.toggle('near', touch.matches && far < 28);
      r.b.style.transform = `translate(${r.px.toFixed(1)}px,${(r.py - r.h - 8).toFixed(1)}px) translate(-50%,-100%)`;
    }
    if (over && !over.on) point(null);
  }
  // Pointing at a ring, or tapping it. `least` keeps a small one easy to hit; the ring itself stays part of the scene, so dragging and zooming over it still work
  const at = (x, y, least) => rings.find(r => r.on && ((x - r.px) / Math.max(least, r.w)) ** 2 + ((y - r.py) / Math.max(least, r.h)) ** 2 < 1) || null;
  function point(r) {
    if (r === over) return; if (over) over.b.classList.remove('lit'); over = r; r?.b.classList.add('lit'); $('view').style.cursor = r ? 'pointer' : '';
    for (const q of rings) q.mesh.children.forEach(({material: m}, i) => { m.color.set(q === r ? LIT : COLOUR); m.opacity = i ? (q === r ? .75 : q.behind) : q === r ? 1 : SEEN; }); wake();
  }
  addEventListener('pointermove', e => { if (!spot && e.pointerType !== 'touch') point(!e.buttons && e.target instanceof Element && e.target.closest('#view') && !body.classList.contains('lab-placing') ? at(e.clientX, e.clientY, 12) : null); });
  $('view').addEventListener('pointerup', e => {
    if (spot || !isTap(e) || e.onLabel || body.classList.contains('lab-placing')) return;
    const r = at(e.clientX, e.clientY, e.pointerType === 'touch' ? 24 : 12); if (!r || (e.labelTap && !at(e.clientX, e.clientY, 0))) return;
    e.labelTap = true; point(null); enter(r.s, r.b);   // labelTap: the scene leaves this tap alone (see labels.js)
  }, true);

  // ---- drawing: one flat picture bent round the viewer ----
  let gl = null, U, biggest;
  function start() {
    gl = canvas.getContext('webgl2', {antialias: false, alpha: false}); if (!gl || gl.isContextLost()) { gl = null; return false; }
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'out vec2 p;void main(){p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `precision highp float;in vec2 p;out vec4 c;uniform sampler2D now,was;uniform vec2 size,turn;uniform float fade;
void main(){vec3 d=vec3(p*size,1.);float s=sin(turn.y),k=cos(turn.y);d=vec3(d.x,d.y*k+s,k-d.y*s);
 vec2 at=vec2(.5+(atan(d.x,d.z)+turn.x)/6.2831853,.5-atan(d.y,length(d.xz))/3.14159265);
 vec3 a=textureLod(now,at,0.).rgb;if(fade<1.)a=mix(textureLod(was,at,0.).rgb,a,fade);c=vec4(a,1);}`));
    gl.linkProgram(prog); gl.useProgram(prog);
    U = Object.fromEntries(['now', 'was', 'size', 'turn', 'fade'].map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.uniform1i(U.now, 0); gl.uniform1i(U.was, 1); biggest = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    return true;
  }
  // A phone short of memory can take the graphics away. preventDefault asks for them back, so that the next press on a ring can start again
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); textures.clear(); now = was = null; gl = null; if (spot) { leave(); tell('The 360° picture closed because this device ran short of memory. Press the ring to open it again.'); } });
  async function texture(blob) {
    if (!spot) throw new Error('closed');
    let pic = await createImageBitmap(blob);
    if (pic.width > biggest) { pic.close(); pic = await createImageBitmap(blob, {resizeWidth: biggest, resizeHeight: biggest / 2, resizeQuality: 'high'}); }
    if (!gl || !spot) { pic.close(); throw new Error('closed'); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); pic.close(); return t;
  }

  // ---- pictures ----
  const url = (k, small) => `spots/${spot.key}/${k}${small ? '-small' : ''}.webp?v=${PICS}`;
  const files = new Map(), arrived = new Map(), ready = new Set();   // address -> promise of the file, how much of it is here, and which are complete
  function file(u) {
    if (!files.has(u)) files.set(u, (async () => {
      const r = await fetch(u); if (!r.ok) throw new Error(u);
      const total = +r.headers.get('content-length'), parts = [], read = r.body.getReader(); let got = 0;
      for (;;) { const {done, value} = await read.read(); if (done) break; parts.push(value); got += value.length; arrived.set(u, total ? Math.min(1, got / total) : 0); progress(); }
      ready.add(u); return new Blob(parts, {type: 'image/webp'});
    })().catch(e => { files.delete(u); arrived.delete(u); throw e; }));
    return files.get(u);
  }
  // Pictures already on the graphics chip, so flicking back and forth is instant. A full one takes about 75 MB there, so phones keep two.
  // One that is asked for again while it is on its way is unpacked once, and one that arrives after the viewer has closed isn't unpacked at all
  const textures = new Map(), coming = new Map(), KEEP = light ? 2 : 4;
  async function picture(u) {
    if (!textures.has(u)) {
      if (!coming.has(u)) coming.set(u, file(u).then(texture).then(t => { textures.set(u, t); }).finally(() => coming.delete(u)));
      await coming.get(u);
    }
    const t = textures.get(u); if (!t) throw new Error('closed');
    textures.delete(u); textures.set(u, t);     // newest last
    const full = [...textures].filter(([k]) => !k.includes('-small'));
    for (const [k, old] of full.slice(0, Math.max(0, full.length - KEEP))) if (old !== now && old !== was) { gl.deleteTexture(old); textures.delete(k); }
    return t;
  }

  // ---- which picture is showing ----
  let spot = null, opener = null, key = null, asked = 0, now = null, was = null, fade = 1, waiting = '', later = null, laterTimer = 0, dirty = false, running = false;
  const progress = () => { load.classList.toggle('on', !!waiting); if (waiting) load.style.transform = `scaleX(${Math.max(.04, arrived.get(waiting) || 0)})`; };
  function put(t) { if (t === now) return; was = now; now = t; fade = was && !calm.matches ? 0 : 1; if (fade === 1) was = null; dirty = true; }
  function say(problem) {
    bar.querySelector('b').textContent = PHASES[key];
    bar.querySelector('p span').textContent = problem || `Computer-made picture from ${spot.name}${isEdited(key) ? ', without your own changes' : ''}`;
  }
  async function show(k) {
    key = k; say(); document.querySelectorAll('#phases button').forEach(b => b.classList.toggle('on', b.dataset.p === k)); const ask = ++asked, big = url(k), current = () => spot && ask === asked;
    waiting = ready.has(big) ? '' : big; progress();
    try {
      if (waiting) {   // the small one stands in while the full one arrives
        const s = await picture(url(k, true)); if (!current()) return; put(s); pano.classList.add('up');
      }
      const t = await picture(big); if (!current()) return;
      put(t); pano.classList.add('up'); pano.dataset.sharp = k; waiting = ''; progress();
      if (!navigator.connection?.saveData) fetchRest();
    } catch (e) {
      if (!current()) return; waiting = ''; progress();
      if (now && pano.classList.contains('up') && textures.get(url(k, true)) === now) return;   // the small picture stays
      say('This picture didn’t load. Check the connection, then press the phase again.'); pano.classList.add('up');
    }
  }
  // The other phases one at a time, so that switching doesn't wait. Phones fetch only the small pictures ahead: the full ones are 12 MB, and each comes when its phase is chosen
  async function fetchRest() { const s = spot; for (const small of light ? [true] : [true, false]) for (const k of s.phases) { if (spot !== s) return; await file(url(k, small)).catch(() => {}); } }

  // ---- in and out ----
  function enter(s, b) {
    if (spot || !s.phases.includes(getPhase())) return;
    if (!gl && !start()) return tell('The 360° picture can’t open just now, as this device is short of memory. Wait a moment, then press the ring again.');
    for (const [open, id] of [['features-open', 'featbtn'], ['lib-open', 'libtoggle']]) if (body.classList.contains(open)) $(id).click();   // these change the model
    spot = s; opener = b; select(null); body.classList.add('pano-open'); pano.hidden = bar.hidden = false;
    const x = s.to[0] - s.eye[0], y = s.to[1] - s.eye[1], z = s.to[2] - s.eye[2], tall = innerWidth / innerHeight;
    look.yaw = Math.atan2(x, -z); look.pitch = Math.atan2(y, Math.hypot(x, z)); look.fov = tall < .8 ? 88 : tall > 1.9 ? 62 : 72; look.vy = look.vp = 0;
    canvas.focus({preventScroll: true}); show(getPhase());
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }
  function settle() { clearTimeout(laterTimer); const f = later; later = null; f?.(); }
  function leave() {
    if (!spot) return; settle();   // the model catches up with the phase shown
    const inside = pano.contains(document.activeElement) || bar.contains(document.activeElement);
    spot = null; asked++; waiting = ''; progress(); held.clear(); keys.clear(); canvas.classList.remove('held');
    body.classList.remove('pano-open'); bar.hidden = true; pano.classList.remove('up'); delete pano.dataset.sharp; frame = -1; wake(600);
    setTimeout(() => {
      if (spot) return; pano.hidden = true; was = now = null;
      for (const t of textures.values()) gl?.deleteTexture(t); textures.clear();
    }, calm.matches ? 0 : 400);
    if (inside) opener?.focus({preventScroll: true});
  }
  $('panoback').onclick = leave;
  document.addEventListener('click', e => { if (spot && e.target instanceof Element && e.target.closest(MODEL)) leave(); }, true);
  // Something other than the phase buttons changed the phase, such as loading a saved layout
  addEventListener('kiva-change', () => { if (spot && !later && getPhase() !== key) spot.phases.includes(getPhase()) ? show(getPhase()) : leave(); });

  // ---- looking around ----
  const look = {yaw: 0, pitch: 0, fov: 72, vy: 0, vp: 0}, held = new Map(), keys = new Set(); let pinch = 0, moved = 0, last = 0;
  const half = () => Math.tan(look.fov * RAD / 2);
  const turn = (y, p) => { look.yaw += y; look.pitch = clamp(look.pitch + p, -88 * RAD, 88 * RAD); dirty = true; };
  const zoom = k => { look.fov = clamp(look.fov * k, 28, 100); dirty = true; };
  function tick(t) {
    if (pano.hidden) { running = false; return; } requestAnimationFrame(tick);
    const dt = clamp((t - last) / 1000, 0, .05); last = t;
    if (was) { fade = Math.min(1, fade + dt / FADE); dirty = true; if (fade === 1) was = null; }
    if (!held.size && (Math.abs(look.vy) > .002 || Math.abs(look.vp) > .002)) { const k = Math.exp(-dt * 4.5); turn(look.vy * dt, look.vp * dt); look.vy *= k; look.vp *= k; }
    if (keys.size) { const s = dt * 1.1, k = n => keys.has(n) ? s : 0; turn(k('ArrowRight') - k('ArrowLeft'), k('ArrowUp') - k('ArrowDown')); }
    if (!dirty || !now || !gl) return; dirty = false;
    const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * r), h = Math.round(innerHeight * r);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, now); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, was || now);
    gl.uniform2f(U.size, half() * innerWidth / innerHeight, half()); gl.uniform2f(U.turn, look.yaw, look.pitch); gl.uniform1f(U.fade, fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add('held'); look.vy = look.vp = 0; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = held.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; held.set(e.pointerId, [e.clientX, e.clientY]);
    if (held.size > 1) { const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
    const k = 2 * half() / innerHeight, dt = Math.max(8, e.timeStamp - moved) / 1000; moved = e.timeStamp; turn(-dx * k, dy * k);
    look.vy = look.vy * .6 - dx * k / dt * .4; look.vp = look.vp * .6 + dy * k / dt * .4;
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { held.delete(e.pointerId); pinch = 0; if (!held.size) canvas.classList.remove('held'); if (e.timeStamp - moved > 90) look.vy = look.vp = 0; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .0022)); }, {passive: false});
  addEventListener('keydown', e => {
    if (!spot || !forPicture(e)) return;
    if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); }
    else if (e.key === '+' || e.key === '=') zoom(.9); else if (e.key === '-') zoom(1.1);
  });
  onEscape(() => spot && (leave(), true));
  addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear()); addEventListener('resize', () => { dirty = true; });

  requestAnimationFrame(place);
  return {
    get open() { return !!spot; }, look, enter: k => { const r = rings.find(r => r.s.key === k); if (r) enter(r.s, r.b); }, leave,
    // The picture changes first. The model behind it takes up to half a second to rebuild, which would freeze the fade, so it follows once that is over
    phase(k, change) {
      if (!spot.phases.includes(k)) { clearTimeout(laterTimer); later = null; leave(); if (getPhase() !== k) change(); return; }
      if (k === key) { if (!pano.dataset.sharp || pano.dataset.sharp !== k) show(k); return; }
      show(k); clearTimeout(laterTimer);
      later = () => { if (getPhase() !== k) change(); }; laterTimer = setTimeout(settle, calm.matches ? 50 : FADE * 1000 + 250);
    }
  };
}
