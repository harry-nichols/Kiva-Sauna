// The guided tour: glides the camera from stop to stop, hovers at each one with a slow orbit or drift, and fades in a label and a description.
// What the tours show and say is in stops.js. This file only knows how to fly them.
//
// index.html calls frame() before drawing. While it returns true the tour owns the camera; when paused it hands the camera back to
// OrbitControls, so anyone can look around and then carry on from where the tour was.
import {TOURS} from './stops.js?v=29';
import {calm, centre} from '../panels.js?v=3';

const RAMP = 1.6;     // seconds the hover takes to get up to speed, and to settle
const OVERLAP = 1.3;  // seconds of hover blended into the end of each glide, so the camera never stops dead
const TURN = .75;     // radians a second, about as fast as the view turns
const N = 160;        // steps a glide is worked out in
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const near = (a, to) => a + Math.PI * 2 * Math.round((to - a) / (Math.PI * 2)); // the same angle, within half a turn of `to`

export function initTour({THREE, camera, orbit, objects, heightAt, shedPoint, getPhase, setPhase, select, setView, map}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const portrait = () => innerWidth / innerHeight < .8;

  // ---- page parts ----
  const icon = n => `<svg><use href="#i-${n}"/></svg>`;
  document.body.insertAdjacentHTML('beforeend', `<div id="tour" class="off" role="region" aria-label="Guided tour" hidden>
 <svg aria-hidden="true"><line/><circle r="4"/></svg><div id="tourlab" aria-hidden="true"></div><div id="tourfade"></div>
 <div id="tourbox">
  <div id="tourtext" class="glass"><div aria-live="polite"><h2></h2><p></p></div><div id="tourend" hidden><button id="tourother"></button><button id="touragain">Watch again</button><button id="tourlook">Look around</button></div></div>
  <div id="tourbar" class="glass"><div>
   <button id="tourprev" aria-label="Previous stop" title="Previous stop">${icon('back')}</button>
   <button id="tourplay">${icon('pause')}<span>Continue</span></button>
   <button id="tournext" aria-label="Next stop" title="Next stop">${icon('next')}</button>
   <p id="tourname"></p>
   <button id="tourstop" title="Leave the tour">${icon('x')}<span>End<i> tour</i></span></button></div>
   <p id="tourdots" aria-hidden="true"></p></div>
 </div></div>`);
  const root = $('tour'), lab = $('tourlab'), line = root.querySelector('line'), dot = root.querySelector('circle'), fadeEl = $('tourfade');
  const words = $('tourtext').querySelector('h2'), para = $('tourtext').querySelector('p');

  // ---- where a stop is ----
  // A place is {kinds, up} (the middle of those objects, wherever they have been moved), {shed: [x, y, z]} (metres from the shed's middle,
  // y above its floor) or {x, z, up} (site metres, up above the ground). Returns null when the layout has none of those objects.
  function where(p) {
    if (p.on && window.kivaFeatures && !window.kivaFeatures.isOn(getPhase(), p.on)) return null;   // switched off in the Features list
    if (p.shed) return shedPoint(...p.shed);
    if (!p.kinds) return V(p.x, heightAt(p.x, p.z) + (p.up ?? 0), p.z);
    let all = objects.filter(o => p.kinds.includes(o.userData.kind));
    if (!all.length) return null;
    if (p.one) all = [all[p.one === true ? 0 : Math.min(p.one, all.length - 1)]];
    else all = all.filter(o => o.position.distanceTo(all[0].position) < 14); // a stray one elsewhere shouldn't pull the middle away
    const m = V(0, 0, 0); all.forEach(o => m.add(o.position)); m.divideScalar(all.length);
    m.y += p.up ?? 1; return m;
  }
  const point = p => Array.isArray(p) ? V(p[0], heightAt(p[0], p[2]) + p[1], p[2]) : where(p); // waypoints: [x, metres above the ground, z]
  // The camera around `focus`: `deg` is the compass bearing it looks from (0 north, 90 east), `dist` how far out, `up` how high above it
  function around(focus, {deg, dist, up}) {
    const a = deg * Math.PI / 180, r = dist * (portrait() ? 1.28 : 1), p = V(focus.x + Math.sin(a) * r, 0, focus.z - Math.cos(a) * r);
    p.y = Math.max(focus.y + up, heightAt(p.x, p.z) + .9); return p;
  }
  const facing = (from, to) => { const d = to.clone().sub(from); return {yaw: Math.atan2(d.x, d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), far: d.length()}; };
  // Hovering: steady speed with a soft start and finish. Returns how far through the movement, 0 to 1
  const drift = (t, T) => { const all = T - RAMP; t = clamp(t, 0, T); return (t < RAMP ? t * t / (2 * RAMP) : t > T - RAMP ? all - (T - t) ** 2 / (2 * RAMP) : t - RAMP / 2) / all; };
  function hover(s, t) {
    const k = calm.matches ? .5 : drift(t, s.T), c = s.cam;
    if (c.from) {
      const p = s.a.clone().lerp(s.b, k), l = s.focus.clone().lerp(s.focus2, k); return {p, ...facing(p, l)};
    }
    const p = around(s.focus, {deg: c.deg + (k - .5) * (c.sweep ?? 24), dist: mix(c.dist, c.distTo ?? c.dist, k), up: mix(c.up, c.upTo ?? c.up, k)});
    return {p, ...facing(p, s.focus)};
  }
  function prepare(tour) {
    return tour.stops.map(d => {
      const at = where(d.at); if (!at) return null;
      const c = d.cam, s = {...d, mark: at}, look = d.look && where(d.look);
      s.focus = look || at.clone(); if (!look) s.focus.y += d.lookUp ?? 0;
      if (look && portrait()) { s.focus.x = mix(look.x, at.x, .6); s.focus.z = mix(look.z, at.z, .6); } // a narrow picture has to turn closer to the thing itself
      s.focus2 = d.lookTo && where(d.lookTo) || s.focus;
      if (c.from) { s.a = where(c.from); s.b = where(c.to ?? c.from); if (!s.a || !s.b) return null; }
      s.T = Math.max(7, 2.6 + (d.title + ' ' + d.text).split(/\s+/).length / 3.1); // long enough to read
      return s;
    }).filter(Boolean);
  }

  // ---- gliding ----
  // Works out a whole glide first: where the camera is and which way it faces at N steps, looking ahead on the long ones, all smoothed
  function glide(from, s) {
    const to = hover(s, 0), pts = [from.p, ...(s.via || []).map(point).filter(Boolean), to.p].filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > .05);
    if (pts.length < 2) pts.push(pts[0].clone().add(V(.01, 0, 0)));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 400;
    const len = curve.getLength(), P = curve.getSpacedPoints(N), ahead = s.gaze !== 'target' && len > 9;
    const yaw = [from.yaw], pitch = [from.pitch], q = V(0, 0, 0); let run = from.yaw;
    if (ahead) { // turn to the way it is going, then to the subject over the last part
      const lane = P.map((p, i) => { q.copy(P[Math.min(N, i + 8)]).sub(P[Math.max(0, i - 2)]); const flat = Math.hypot(q.x, q.z); if (flat > .2) run = near(Math.atan2(q.x, q.z), run); return [run, clamp(Math.atan2(q.y, flat || 1) * .5 - .1, -.5, .2)]; });
      for (let i = 1; i <= N; i++) {
        const u = i / N, a = ease(u / .4), f = facing(P[i], s.focus), b = ease((u - .5) / .5), y = mix(from.yaw, lane[i][0], a);
        yaw.push(mix(y, near(f.yaw, i > N * .5 ? yaw[i - 1] : y), b)); pitch.push(mix(mix(from.pitch, lane[i][1], a), f.pitch, b));
      }
    } else for (let i = 1; i <= N; i++) { // keep the subject in view, or turn straight to it
      const u = i / N, f = facing(P[i], s.focus), b = s.gaze === 'target' ? ease(u / .75) : u;
      yaw.push(mix(from.yaw, near(f.yaw, yaw[i - 1]), b)); pitch.push(mix(from.pitch, f.pitch, b));
    }
    yaw[N] = near(to.yaw, yaw[N - 1]); pitch[N] = to.pitch;
    for (let pass = 0; pass < 60; pass++) for (const l of [yaw, pitch]) { let last = l[0]; for (let i = 1; i < N; i++) { const now = l[i]; l[i] = (last + 2 * now + l[i + 1]) / 4; last = now; } }
    // Share the time out along the way by distance and by how much the view turns, so it slows for a corner instead of swinging round it
    let cost = [0]; for (let i = 1; i <= N; i++) cost.push((1.2 + Math.sqrt(len) * 1.15) / N + Math.hypot(yaw[i] - yaw[i - 1], pitch[i] - pitch[i - 1]) / TURN);
    for (let pass = 0; pass < 30; pass++) cost = cost.map((c, i) => i ? (cost[Math.max(1, i - 1)] + 2 * c + cost[Math.min(N, i + 1)]) / 4 : 0);
    const T = [0]; for (let i = 1; i <= N; i++) T.push(T[i - 1] + cost[i]);
    return {P, T, yaw, pitch, far0: from.far, far1: to.far, D: Math.max(2.4, T[N])};
  }
  function along(g, t) {
    const x = clamp(t / g.D, 0, 1), at = mix(ease(x), smooth(x), .3) * g.T[N]; let i = 0; while (i < N - 1 && g.T[i + 1] < at) i++;
    const f = clamp((at - g.T[i]) / (g.T[i + 1] - g.T[i]), 0, 1), u = i + f;
    return {p: g.P[i].clone().lerp(g.P[i + 1], f), yaw: mix(g.yaw[i], g.yaw[i + 1], f), pitch: mix(g.pitch[i], g.pitch[i + 1], f), far: mix(g.far0, g.far1, u / N)};
  }

  // ---- the camera ----
  const now = {p: V(0, 0, 0), yaw: 0, pitch: 0, far: 10};
  const readCamera = () => { const f = facing(camera.position, orbit.target); return {p: camera.position.clone(), ...f}; };
  function apply(o) {
    Object.assign(now, o);
    const c = Math.cos(o.pitch); camera.position.copy(o.p);
    orbit.target.set(o.p.x + Math.sin(o.yaw) * c * o.far, o.p.y + Math.sin(o.pitch) * o.far, o.p.z + Math.cos(o.yaw) * c * o.far);
    camera.lookAt(orbit.target); camera.updateMatrixWorld();
  }
  // Lift the picture so the subject sits above the words, and widen the view on upright phones and inside
  const FOV = camera.fov; let lift = 0, fov = FOV;
  function frameUp(dt, on, s) {
    const box = on ? $('tourbox').offsetHeight + 20 : 0, side = innerHeight <= 480 && innerWidth >= 600;
    const wantLift = side ? 0 : Math.min(innerHeight * .2, box * .42), wantFov = !on ? FOV : (s?.fov ?? FOV) + (portrait() ? 9 : 0), k = 1 - Math.exp(-dt * 1.8);
    lift = mix(lift, wantLift, k); fov = mix(fov, wantFov, k);
    if (!on) { lift = 0; fov = FOV; camera.clearViewOffset(); } else camera.setViewOffset(innerWidth, innerHeight, 0, lift, innerWidth, innerHeight);
    camera.fov = fov; camera.updateProjectionMatrix();
  }

  // ---- running a tour ----
  let run = null, last = 0, lock = Promise.resolve(), cutTimer = 0;
  const stop = () => run.stops[run.i];
  const show = on => root.classList.toggle('at', on);
  function write() {
    const s = stop(), end = run.i === run.stops.length - 1, other = TOURS[run.other];
    lab.textContent = s.label; words.textContent = s.title; para.textContent = s.text;
    $('tourend').hidden = !end; $('tourother').textContent = `Take the ${other.name} tour`;
  }
  function status() {
    $('tourname').innerHTML = `<b>${TOURS[run.phase].name}</b> ${run.i + 1}<span> of </span><i>/</i>${run.stops.length}`;
    $('tourprev').disabled = !run.i; $('tournext').disabled = run.i === run.stops.length - 1;
    root.classList.toggle('paused', !!run.paused);
    $('tourplay').setAttribute('aria-label', run.paused ? 'Continue the tour' : 'Pause the tour'); $('tourplay').title = run.paused ? 'Continue' : 'Pause and look around';
    $('tourplay').querySelector('use').setAttribute('href', run.paused ? '#i-play' : '#i-pause');
    $('tourplay').style.display = run.i === run.stops.length - 1 && run.ended ? 'none' : '';
  }
  const progress = () => { const k = run.g ? 0 : clamp(run.t / stop().T, 0, 1); [...$('tourdots').children].forEach((d, i) => d.style.setProperty('--f', (i < run.i ? 1 : i > run.i ? 0 : k).toFixed(3))); };
  // Go to a stop: gliding, or with a short fade when it isn't the next one along or the viewer prefers less motion
  function go(i, cut) {
    run.i = i; run.ended = false; run.back = null; show(false); run.said = false; status();
    if (cut || calm.matches) {
      run.hold = true; fadeEl.classList.add('up'); clearTimeout(cutTimer);
      cutTimer = setTimeout(() => { if (!run) return; run.g = null; run.t = 0; run.hold = false; apply(hover(stop(), 0)); fadeEl.classList.remove('up'); }, 400);
    } else { run.g = glide({...now, p: now.p.clone()}, stop()); run.t = 0; }
  }
  function pause(on) {
    if (!run || run.ended || !!run.paused === on) return;
    if (on) {
      run.paused = {...now, p: now.p.clone()}; handOver();
    } else {
      const was = run.paused, at = readCamera(), d = at.p.distanceTo(was.p); orbit.enabled = false; run.paused = null;
      // Back to where the tour was: a short glide, or a fade if the viewer has gone further away
      if (d < 7 && !calm.matches) { at.yaw = near(at.yaw, was.yaw); run.back = {from: at, to: was, t: 0, D: Math.max(.5, Math.min(2.2, .8 + d * .3 + Math.abs(at.yaw - was.yaw)))}; }
      else { run.hold = true; fadeEl.classList.add('up'); clearTimeout(cutTimer); cutTimer = setTimeout(() => { if (run) { run.hold = false; apply(was); fadeEl.classList.remove('up'); } }, 400); }
    }
    status();
  }
  // Give the camera to OrbitControls without a jump. It can't look up from below its target, so level the target off
  function handOver() {
    const far = clamp(now.far, 1.5, 60); apply({...now, pitch: Math.min(now.pitch, -.035), far}); orbit.enabled = true; orbit.update();
  }
  // Keeps the screen on, or a phone would dim half way. Each call lets go of the last lock first, so there is never more than one
  const awake = on => { lock = lock.then(l => l?.release()).then(() => on ? navigator.wakeLock?.request('screen') : null).catch(() => null); };
  function start(phase) {
    const fresh = !run;
    if (fresh) {   // the tour shows the site as it is, so what colours the ground or opens up the shed goes off
      $('labcancel').click();
      for (const b of ['inside', 'noisebtn', 'wildbtn', 'growbtn'].map($)) if (b.classList.contains('on')) b.click();
    }
    run = {phase, map: run?.map, other: {phase1: 'growth', growth: 'phase2', phase2: 'phase1'}[phase], stops: [], i: 0, t: 0, hold: true, g: null};
    $('tourpick').hidePopover?.(); document.body.classList.add('touring'); root.hidden = false; root.classList.remove('off'); show(false); orbit.enabled = false;
    fadeEl.classList.add('up'); clearTimeout(cutTimer); awake(true);
    cutTimer = setTimeout(() => {
      if (!run) return;
      setView('orbit'); if (getPhase() !== phase) setPhase(phase); else select(null);
      run.stops = prepare(TOURS[phase]); $('tourdots').innerHTML = '<i></i>'.repeat(run.stops.length);
      lift = Math.min(innerHeight * .2, 80); fov = FOV + (portrait() ? 9 : 0);
      go(0, true); $('tourplay').focus({preventScroll: true});
    }, 420);
  }
  function finish() {
    if (!run) return; clearTimeout(cutTimer); awake(false);
    if (run.stops.length && !run.paused) handOver();
    if (run.map) map.show(true);
    run = null; orbit.enabled = true; frameUp(0, false); show(false); root.classList.add('off'); root.hidden = true; fadeEl.classList.remove('up'); document.body.classList.remove('touring'); centre();   // a wide panel that was open is back
    ['tourbtn', 'morebtn'].map($).find(b => b.offsetWidth)?.focus({preventScroll: true});   // on a phone the Tour button is in the menu
  }

  function label(s) {
    const a = s.mark.clone().project(camera), seen = a.z < 1 && Math.abs(a.x) < .98 && Math.abs(a.y) < .98;
    lab.style.visibility = line.style.visibility = dot.style.visibility = seen ? '' : 'hidden'; if (!seen) return;
    const x = (a.x + 1) / 2 * innerWidth, y = (1 - a.y) / 2 * innerHeight, w = lab.offsetWidth / 2 + 10;
    const lx = clamp(x, w, innerWidth - w), ly = Math.max(46, y - 44);
    lab.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px) translate(-50%,-100%)`;
    for (const [n, v] of [['x1', x], ['y1', y], ['x2', lx], ['y2', ly]]) line.setAttribute(n, v.toFixed(1));
    dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1));
  }
  // Moves the tour on by dt seconds. True while the tour has the camera
  function step(dt) {
    if (!run) return false;
    // The tour shows our own model: Google's trees are rough close up, and drawing them slows the glides. It can also finish loading part way through
    if (map.shown()) { run.map = true; map.show(false); }
    if (!run.stops.length) return true;
    const s = stop(); frameUp(dt, true, s);
    if (run.paused) { label(s); return false; }
    if (run.hold) { apply(now); return true; }
    if (run.back) {
      const b = run.back; b.t += dt; const k = smooth(b.t / b.D);
      apply({p: b.from.p.clone().lerp(b.to.p, k), yaw: mix(b.from.yaw, b.to.yaw, k), pitch: mix(b.from.pitch, b.to.pitch, k), far: mix(b.from.far, b.to.far, k)});
      if (k >= 1) run.back = null; label(s); return true;
    }
    run.t += dt;
    if (run.g) {
      const g = run.g, o = along(g, run.t), h = run.t - (g.D - OVERLAP);
      if (h > 0) { const a = hover(s, 0), b = hover(s, h); o.p.add(b.p).sub(a.p); o.yaw += near(b.yaw, a.yaw) - a.yaw; o.pitch += b.pitch - a.pitch; }
      apply(o);
      if (!run.said && run.t > g.D - 1) say();
      if (run.t >= g.D) { run.g = null; run.t = OVERLAP; }
    } else {
      if (!run.said) say();
      apply(hover(s, run.t));
      if (run.t >= s.T) {
        if (run.i < run.stops.length - 1) go(run.i + 1);
        else if (!run.ended) { run.ended = true; status(); }
      }
    }
    label(s); progress(); return true;
  }
  function say() { run.said = true; write(); show(true); }
  function frame() { const t = performance.now(), dt = Math.min(.3, (t - last) / 1000); last = t; return step(dt); }

  // ---- buttons, touch and keys ----
  document.querySelectorAll('#tourpick button[data-tour]').forEach(b => { b.onclick = () => start(b.dataset.tour); });
  $('tourplay').onclick = () => pause(!run.paused);
  const skip = d => { if (!run?.stops.length || !run.stops[run.i + d]) return; const free = run.paused; if (free) { run.paused = null; orbit.enabled = false; Object.assign(now, readCamera()); } go(run.i + d, d < 0 || !!free || !!run.g || !!run.hold); };
  $('tourprev').onclick = () => skip(-1); $('tournext').onclick = () => skip(1);
  $('tourstop').onclick = finish; $('tourlook').onclick = finish;
  $('touragain').onclick = () => start(run.phase); $('tourother').onclick = () => start(run.other);
  // Touching the picture pauses the tour and turns the view in the same movement; #view hears it before OrbitControls does
  const take = () => { if (run && !run.hold && run.stops.length) { if (run.ended) finish(); else pause(true); } };
  $('view').addEventListener('pointerdown', take, true); $('view').addEventListener('wheel', take, {capture: true, passive: true});
  $('view').addEventListener('pointerup', e => { if (run) e.labelTap = true; }, true); // so a tap doesn't pick an object up
  addEventListener('keydown', e => {
    if (!run) return; const k = e.key, onButton = e.target.closest?.('#tour button');
    if (k === 'Escape') finish(); else if (k === 'ArrowRight') skip(1); else if (k === 'ArrowLeft') skip(-1);
    else if (k === ' ' && !onButton) pause(!run.paused); else { if (/^[wasdqerf]$/i.test(k)) take(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  document.addEventListener('visibilitychange', () => { if (run && !document.hidden) awake(true); });
  // How long each tour takes, for the chooser: 7 seconds to glide to a stop, then the time to read about it
  document.querySelectorAll('#tourpick [data-mins]').forEach(n => { const t = TOURS[n.dataset.mins], s = t.stops.reduce((a, d) => a + 7 + Math.max(7, 2.6 + (d.title + ' ' + d.text).split(/\s+/).length / 3.1), 0); n.textContent = `${t.blurb} About ${Math.round(s / 60)} minutes.`; });
  $('tourbtn').hidden = false;
  return {frame, step, start, finish, get state() { return run && {i: run.i, key: run.stops[run.i]?.key, n: run.stops.length, t: run.t, gliding: !!run.g, D: run.g?.D, T: run.stops[run.i]?.T, paused: !!run.paused, ended: !!run.ended, hold: run.hold}; }, get path() { return run?.g; }};
}
