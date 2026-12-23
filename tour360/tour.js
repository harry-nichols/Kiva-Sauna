// The 360° tour. Each stop is one rendered picture that covers every direction, so any phone only has to draw one flat picture bent round the viewer.
// stops.json: the words, where each camera stood (eye), what it opens on (to) and which other stops can be seen from it (sees), in site metres.
// small/<key>.webp shows at once and pano/<key>.webp replaces it when it has arrived. north is in the middle of every picture.
const $ = id => document.getElementById(id), root = document.body, canvas = $('view');
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const stops = await (await fetch('stops.json')).json(), byKey = new Map(stops.map((s, i) => [s.key, i]));

// ---- drawing ----
const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, powerPreference: 'high-performance'});
if (!gl) { $('words').querySelector('p').textContent = 'This browser can’t show 360° pictures. Please try a newer one.'; throw new Error('no WebGL2'); }
const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); return s; };
const prog = gl.createProgram();
gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'out vec2 p;void main(){p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));
gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `precision highp float;in vec2 p;out vec4 c;uniform sampler2D now,was;uniform vec2 size,turn,turn0;uniform float fade;
vec2 place(vec2 t){vec3 d=vec3(p*size,1.);float s=sin(t.y),k=cos(t.y);d=vec3(d.x,d.y*k+s,k-d.y*s);
 return vec2(.5+(atan(d.x,d.z)+t.x)/6.2831853,.5-atan(d.y,length(d.xz))/3.14159265);}
void main(){vec3 a=textureLod(now,place(turn),0.).rgb;if(fade<1.)a=mix(textureLod(was,place(turn0),0.).rgb,a,fade);c=vec4(a,1);}`));
gl.linkProgram(prog); gl.useProgram(prog);
const U = Object.fromEntries(['now', 'was', 'size', 'turn', 'turn0', 'fade'].map(n => [n, gl.getUniformLocation(prog, n)]));
gl.uniform1i(U.now, 0); gl.uniform1i(U.was, 1);
const biggest = gl.getParameter(gl.MAX_TEXTURE_SIZE);
async function texture(blob) {
  let pic = await createImageBitmap(blob);
  if (pic.width > biggest) { const w = biggest; pic.close(); pic = await createImageBitmap(blob, {resizeWidth: w, resizeHeight: w / 2, resizeQuality: 'high'}); }
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); pic.close(); return t;
}

// ---- where the viewer is looking ----
const look = {yaw: 0, pitch: 0, fov: 70, vy: 0, vp: 0};   // yaw is the compass bearing, both in radians; fov is top to bottom, in degrees
const towards = (from, to) => { const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2]; return {yaw: Math.atan2(x, -z), pitch: Math.atan2(y, Math.hypot(x, z)), far: Math.hypot(x, z)}; };
let now = null, was = null, turn0 = [0, 0], fade = 1, at = -1, next = -1, asked = 0, dirty = true, drifting = !calm.matches, playing = false, stay = 0;
const half = () => Math.tan(look.fov * RAD / 2), wide = () => innerWidth / innerHeight;
function startFov() { return wide() < .8 ? 88 : wide() > 1.9 ? 62 : 72; }
function draw() {
  const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); if (!now) return;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, now); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, was || now);
  gl.uniform2f(U.size, half() * wide(), half()); gl.uniform2f(U.turn, look.yaw, look.pitch); gl.uniform2f(U.turn0, ...turn0); gl.uniform1f(U.fade, was ? fade : 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3); pins();
}

// ---- labels and hops ----
let marks = [];
function setPins() {
  const s = stops[at], box = $('pins'); box.textContent = '';
  const mark = document.createElement('p'); mark.className = 'mark'; mark.textContent = s.label; box.append(mark);
  marks = [{el: mark, ...towards(s.eye, s.to), up: 34}];
  // Nearest first, and never two on top of each other
  const near = s.sees.map(k => stops[byKey.get(k)]).filter(Boolean).map(o => ({o, ...towards(s.eye, [o.eye[0], o.eye[1] - 1.1, o.eye[2]])})).sort((a, b) => a.far - b.far);
  for (const n of near) {
    if (marks.length > 6) break;
    if (marks.slice(1).some(m => Math.abs(Math.atan2(Math.sin(m.yaw - n.yaw), Math.cos(m.yaw - n.yaw))) < .24)) continue;
    const b = document.createElement('button'); b.className = 'hop' + (n.far > 9 ? ' far' : ''); b.textContent = n.o.short; b.setAttribute('aria-label', `Go to ${n.o.label}`);
    b.onclick = () => go(byKey.get(n.o.key)); box.append(b); marks.push({el: b, yaw: n.yaw, pitch: clamp(n.pitch, -.62, .5), up: 0, hop: true});
  }
}
function pins() {
  const sy = Math.sin(look.pitch), cy = Math.cos(look.pitch), f = innerHeight / 2 / half();
  for (const m of marks) {
    const c = Math.cos(m.pitch), x = Math.sin(m.yaw - look.yaw) * c, z0 = Math.cos(m.yaw - look.yaw) * c, y0 = Math.sin(m.pitch), z = z0 * cy + y0 * sy, y = y0 * cy - z0 * sy;
    const X = innerWidth / 2 + x / z * f, Y = innerHeight / 2 - y / z * f, on = z > .1 && X > -80 && X < innerWidth + 80 && Y > -60 && Y < innerHeight + 60;
    m.el.style.visibility = on ? '' : 'hidden';
    if (on) m.el.style.transform = `translate(${X.toFixed(1)}px,${(Y - m.up).toFixed(1)}px) translate(-50%,${m.hop ? '-22px' : '-100%'})`;
  }
}

// ---- pictures ----
const store = new Map();   // key -> promise of a blob; only the last few big ones are kept
function get(path, progress) {
  if (!store.has(path)) store.set(path, (async () => {
    const r = await fetch(path); if (!r.ok) throw new Error(path);
    const total = stops.find(s => path === `pano/${s.key}.webp`)?.bytes, parts = []; let got = 0; const read = r.body.getReader();
    for (;;) { const {done, value} = await read.read(); if (done) break; parts.push(value); got += value.length; loading.set(path, total ? got / total : 0); if (path === showing) progressBar(); }
    return new Blob(parts, {type: 'image/webp'});
  })().catch(e => { store.delete(path); throw e; }));
  const big = [...store.keys()].filter(k => k.startsWith('pano/')); for (const k of big.slice(0, Math.max(0, big.length - 6))) if (k !== path) store.delete(k);
  return store.get(path);
}
const loading = new Map(); let showing = '';
function progressBar(done) { $('bar').classList.toggle('on', !done); $('bar').firstElementChild.style.transform = `scaleX(${done ? 1 : clamp(loading.get(showing) || 0, .03, 1)})`; }

async function go(i, first) {
  if (i < 0 || i >= stops.length || i === next) return;
  next = i;
  const s = stops[i], ask = ++asked, big = `pano/${s.key}.webp`; showing = big; let small;
  $('pins').classList.add('off'); progressBar();
  try { small = await texture(await get(`small/${s.key}.webp`)); } catch { if (ask === asked) { say('That picture didn’t load', 'Check the connection, then try the stop again.'); progressBar(true); next = at; $('pins').classList.toggle('off', at < 0); if (playing) play(false); } return; }
  if (ask !== asked) return gl.deleteTexture(small);
  if (was) gl.deleteTexture(was);
  was = now; turn0 = [look.yaw, look.pitch]; now = small; fade = was && !calm.matches ? 0 : 1; at = i; stay = 0; look.vy = look.vp = 0;
  const t = towards(s.eye, s.to); look.fov = startFov(); look.yaw = t.yaw; look.pitch = clamp(t.pitch - (wide() < .8 ? 10 : 6) * RAD, -50 * RAD, 20 * RAD);   // the subject sits above the words
  say(s.title, s.text); $('count').textContent = `${i + 1} of ${stops.length}`; $('prev').disabled = !i; $('next').disabled = i === stops.length - 1;
  document.querySelectorAll('#stops button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  if (!first || location.hash) history.replaceState(null, '', '#' + s.key);
  setPins(); $('pins').classList.remove('off'); drifting = !calm.matches; dirty = true;
  try {
    const sharp = await get(big).then(texture); if (ask !== asked) return gl.deleteTexture(sharp);
    gl.deleteTexture(small); now = sharp; dirty = true; progressBar(true); root.dataset.sharp = s.key;
    if (stops[i + 1]) { get(`small/${stops[i + 1].key}.webp`).catch(() => {}); if (!navigator.connection?.saveData) get(`pano/${stops[i + 1].key}.webp`).catch(() => {}); }
  } catch { if (ask === asked) progressBar(true); }   // the small picture stays
}
function say(h, p) { $('words').querySelector('h1').textContent = h; $('words').querySelector('p').textContent = p; }

// ---- every frame ----
let last = 0;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (was) { fade = Math.min(1, fade + dt / .7); dirty = true; if (fade >= 1) { gl.deleteTexture(was); was = null; } }
  if (!held.size && (Math.abs(look.vy) > .002 || Math.abs(look.vp) > .002)) { const k = Math.exp(-dt * 4.5); turn(look.vy * dt, look.vp * dt); look.vy *= k; look.vp *= k; }
  if (keys.size) { const s = dt * 1.1, k = n => keys.has(n) ? s : 0; turn(k('ArrowRight') - k('ArrowLeft'), k('ArrowUp') - k('ArrowDown')); }
  else if (drifting && now && !held.size && $('stops').hidden) turn(dt * (playing ? 3.4 : 1.6) * RAD, 0);
  if (playing && root.dataset.sharp === stops[at]?.key) { stay += dt; if (stay > Math.max(9, 3 + stops[at].text.split(' ').length / 2.8)) at < stops.length - 1 ? go(at + 1) : play(false); }
  if (dirty) { dirty = false; draw(); }
  requestAnimationFrame(frame);
}
function turn(y, p) { look.yaw += y; look.pitch = clamp(look.pitch + p, -88 * RAD, 88 * RAD); dirty = true; }
function zoom(k) { look.fov = clamp(look.fov * k, 28, 100); dirty = true; }

// ---- touch, mouse and keys ----
const held = new Map(), keys = new Set(); let pinch = 0, moved = 0;
const touched = () => { drifting = false; $('hint').classList.add('off'); if (playing) play(false); };
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); canvas.classList.add('held'); look.vy = look.vp = 0; pinch = 0; touched(); list(false); });
canvas.addEventListener('pointermove', e => {
  const p = held.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; held.set(e.pointerId, [e.clientX, e.clientY]);
  if (held.size > 1) { const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
  const k = 2 * half() / innerHeight, dt = Math.max(8, e.timeStamp - moved) / 1000; moved = e.timeStamp; turn(-dx * k, dy * k);
  look.vy = look.vy * .6 - dx * k / dt * .4; look.vp = look.vp * .6 + dy * k / dt * .4;
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { held.delete(e.pointerId); pinch = 0; if (!held.size) canvas.classList.remove('held'); if (e.timeStamp - moved > 90) look.vy = look.vp = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .0022)); }, {passive: false});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.startsWith('Arrow') && $('stops').hidden) { keys.add(e.key); touched(); e.preventDefault(); }
  else if (e.key === '+' || e.key === '=') zoom(.9); else if (e.key === '-') zoom(1.1);
  else if (e.key === 'PageDown') go(at + 1); else if (e.key === 'PageUp') go(at - 1);
  else if (e.key === 'Escape' && !$('stops').hidden) { list(false); $('list').focus(); }
});
addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
addEventListener('resize', () => { dirty = true; });
addEventListener('hashchange', () => { const i = byKey.get(location.hash.slice(1)); if (i !== undefined) go(i); });

// ---- buttons ----
function play(on) { playing = on; stay = 0; drifting = !calm.matches && on; $('play').querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play'); $('play').title = on ? 'Pause the tour' : 'Play the tour'; $('play').setAttribute('aria-label', $('play').title); }
function list(on) { $('stops').hidden = !on; $('list').setAttribute('aria-expanded', on); if (on) $('stops').querySelector('[aria-current]')?.scrollIntoView({block: 'center'}); }
$('prev').onclick = () => go(at - 1); $('next').onclick = () => go(at + 1);
$('play').onclick = () => { const on = !playing; if (on && at === stops.length - 1) go(0); play(on); $('hint').classList.add('off'); };
$('list').onclick = () => list($('stops').hidden);
$('hide').onclick = () => { const q = root.classList.toggle('quiet'), n = q ? 'Show the words' : 'Hide the words'; $('hide').title = n; $('hide').setAttribute('aria-label', n); $('hide').setAttribute('aria-expanded', !q); };
if (document.fullscreenEnabled) $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('full').hidden = true; });
else $('full').hidden = true;
stops.forEach((s, i) => {
  const b = document.createElement('button'), img = new Image(), t = document.createElement('span'); img.loading = 'lazy'; img.alt = ''; img.src = `thumb/${s.key}.webp`; t.textContent = s.label;
  b.append(img, t); b.onclick = () => { if (playing) play(false); list(false); go(i); }; $('stops').append(b);
});
canvas.addEventListener('webglcontextlost', () => location.reload());
setTimeout(() => $('hint').classList.add('off'), 9000);
requestAnimationFrame(frame);
go(byKey.get(location.hash.slice(1)) ?? 0, true);
Object.assign(window, {tour360: {go, look, stops, get at() { return at; }, redraw() { dirty = true; }}});
