// Site sound: the Portway, birds (owls after dark), people, the fire, the saunas and the music, heard from where the camera is.
// Each sound is a 5-minute loop (made by tools/sound/make-loops.py, sources in CREDITS.md). Their levels are worked out in dB at the
// camera, so what covers the road here is roughly what would cover it on site. Zooming in brings the camera nearer, so it does the mixing.
import {roadSources, change, levelToday} from '../noise/model.js?v=2';

const BASE = new URL('./', import.meta.url);
// Estimated levels in dB, 1 m from each source (the birds: anywhere outdoors). The road comes from the noise layer.
const DB = {birds: 51, night: 47, person: 56, fire: 58, sauna: 64, music: 65};
// How much quieter each loop was saved than the others, in dB (ref= in make-loops.py)
const SAVED = {fire: 12, sauna: 12};
const LOOPS = ['road', 'birds', 'night', 'people', 'fire', 'sauna', 'music'];
const FULL = 72;          // dB on site that plays at full volume
const BOOST = 6;          // the loops are saved quiet, to leave room for peaks
const WALLS = {road: 10, birds: 14, night: 14, other: 8}; // dB lost between outdoors and the shed, whose doors stand open. A guess, not measured
const SEATS = [-3.6, 5.1]; // the veranda seating, in metres along and out from the shed's middle
const SAUNA = /sauna|^trailer$|^barrel/, TUB = /^plunge|^hottub/;

const power = db => 10 ** (db / 10), decibels = p => p > 0 ? 10 * Math.log10(p) : -99;

// Levels in dB at the camera, and which side each sound is on. No audio here, so it can be tested on its own.
// screens and existing are the noise layer's walls; roofOn is false while the shed is opened up with the Inside button.
export function listen({camera, objects, hours, shed, shedAngle, heightAt, grid, sources, screens, existing, roofOn}) {
  const {x, y, z} = camera.position, e = camera.matrixWorld.elements, cos = Math.cos(shedAngle), sin = Math.sin(shedAngle);
  const ground = heightAt(x, z), floor = heightAt(shed.x, shed.z);
  const indoors = (px, py, pz) => { const u = px - shed.x, v = pz - shed.z; return Math.abs(u * cos - v * sin) < shed.L / 2 && Math.abs(u * sin + v * cos) < shed.W / 2 && py < floor + 3.6; };
  const inside = roofOn && indoors(x, y, z), out = {inside, db: {}, pan: {}};
  const side = (px, py, pz) => { const a = px - x, b = py - y, c = pz - z; return (a * e[0] + b * e[1] + c * e[2]) / Math.max(4, Math.hypot(a, b, c)); };
  // Adds up a set of spots, each as [x, z, height above ground, dB at 1 m]
  const spots = (name, list) => {
    let sum = 0, pan = 0;
    for (const [px, pz, up, db] of list) {
      const py = heightAt(px, pz) + up, wall = roofOn && indoors(px, py, pz) !== inside ? WALLS.other : 0;
      const p = power(db - wall) / Math.max(3, (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2);
      sum += p; pan += p * side(px, py, pz);
    }
    out.db[name] = decibels(sum); out.pan[name] = sum ? pan / sum * .8 : 0;
  };

  // The road: Defra's level on the ground here, less the walls and less the extra distance from being high up or off the map
  const gx = Math.max(grid.x0, Math.min(grid.x0 + (grid.nx - 1) * grid.step, x)), gz = Math.max(grid.z0, Math.min(grid.z0 + (grid.nz - 1) * grid.step, z));
  let near = 1e9, far = 1e9, at = null;
  for (const s of sources) { near = Math.min(near, Math.hypot(s.x - gx, s.z - gz)); const d = Math.hypot(s.x - x, s.y - y, s.z - z); if (d < far) { far = d; at = s; } }
  const away = 10 * Math.log10(Math.max(1, far / Math.max(8, near)));
  const drop = change({x, y: Math.max(y, ground + .5), z}, sources, screens, existing);
  out.today = levelToday(grid, gx, gz) - away;
  out.db.road = out.today + drop - (inside ? WALLS.road : 0);
  out.pan.road = side(at.x, at.y, at.z) * .5;
  // Distance and walls take the hiss off traffic before the rumble
  out.tone = inside ? 900 : Math.max(700, 14000 / (1 + far / 45) * 10 ** (drop / 20));

  // Birds are all around, thinning out as the camera rises above the trees. Owls take over after dark.
  const up = 20 * Math.log10(Math.max(1, (y - ground) / 25)), dark = Math.max(0, Math.min(1, Math.max(hours - 18.6, 6.2 - hours) / .6));
  for (const [n, share] of [['birds', 1 - dark], ['night', dark]]) { out.db[n] = DB[n] - up - (inside ? WALLS[n] : 0) + decibels(share); out.pan[n] = 0; }

  const seen = objects.filter(o => o.visible), kind = o => o.userData.kind || '', pick = re => seen.filter(o => re.test(kind(o))).map(o => o.position);
  const hot = pick(SAUNA), wet = [...hot, ...pick(TUB)], mean = a => wet.reduce((t, p) => t + p[a], 0) / wet.length;
  spots('people', pick(/^person/).map(p => [p.x, p.z, 1.4, DB.person]));
  spots('fire', pick(/^firepit/).map(p => [p.x, p.z, .4, DB.fire]));
  spots('sauna', wet.map(p => [p.x, p.z, 1, DB.sauna - decibels(wet.length)]));
  // Speakers: by the saunas, over the veranda seats and inside the shed. Only where the sauna is set up.
  spots('music', !wet.length ? [] : [[mean('x'), mean('z'), 2, DB.music], [shed.x + SEATS[0] * cos + SEATS[1] * sin, shed.z - SEATS[0] * sin + SEATS[1] * cos, 2, DB.music], [shed.x, shed.z, 2, DB.music]]);
  return out;
}

export function initSound({camera, objects, day, heightAt, shed, shedAngle, noise, roofOn}) {
  const btn = document.getElementById('soundbtn'), title = btn.title;
  let ctx = null, on = false, map = null, loading = null; const tracks = {};

  function build() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    // Lets an iPhone play with its silent switch on, as a video would
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx = new Audio();
    const master = ctx.createGain(), limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -6; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = .003;
    master.gain.value = 0; master.connect(limit).connect(ctx.destination);
    for (const n of LOOPS) {
      const el = document.createElement('audio'), gain = ctx.createGain(), pan = ctx.createStereoPanner();
      el.src = new URL(`${n}.mp3?v=1`, BASE); el.loop = true; el.preload = 'none'; gain.gain.value = 0;
      let last = ctx.createMediaElementSource(el), tone = null;
      if (n === 'road') { tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = .5; last = last.connect(tone); }
      last.connect(gain).connect(pan).connect(master);
      tracks[n] = {el, gain, pan, tone, quiet: 0};
    }
    tracks.master = master;
  }
  const load = () => loading ??= Promise.all(['defra-laeq16h.json', 'portway.json?v=1'].map(f => fetch(new URL(`../noise/${f}`, BASE)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })))
    .then(([grid, route]) => { map = {grid, sources: roadSources(route)}; }).catch(e => { loading = null; throw e; });

  function mix() {
    if (!on || !map || document.hidden) return;
    camera.updateMatrixWorld();
    const s = listen({camera, objects, hours: day.hours, shed, shedAngle, heightAt, ...map, screens: noise()?.screens() ?? [], existing: noise()?.existing() ?? [], roofOn: roofOn()});
    // Quiet spots are lifted halfway, so they can be heard without headphones. This follows today's road level, not the walls', so a wall is heard in full.
    const lift = Math.max(0, FULL - s.today) / 2, t = ctx.currentTime;
    for (const n of LOOPS) {
      const k = tracks[n], db = s.db[n] - FULL + lift, heard = db > -46;
      k.gain.gain.setTargetAtTime(heard ? 10 ** ((db + BOOST + (SAVED[n] || 0)) / 20) : 0, t, .25);
      k.pan.pan.setTargetAtTime(s.pan[n], t, .2);
      if (k.tone) k.tone.frequency.setTargetAtTime(s.tone, t, .25);
      // Loops too quiet to hear are paused, which also stops them downloading
      k.quiet = heard ? 0 : k.quiet + 1;
      if (heard && k.el.paused) k.el.play().catch(() => {}); else if (k.quiet > 8 && !k.el.paused) k.el.pause();
    }
    btn.dataset.mix = JSON.stringify(Object.fromEntries(LOOPS.map(n => [n, Math.round(s.db[n])])));
  }
  function set(v) {
    on = v;
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on);
    btn.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute');
    if (!on) { tracks.master.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => { if (!on) { stop(); ctx.suspend(); } }, 600); return; }
    btn.title = title; if (!ctx) build();
    ctx.resume(); tracks.master.gain.setTargetAtTime(1, ctx.currentTime, .4);
    // Phones only allow sounds that were started by the tap itself, so all of them start here and mix() pauses those not needed
    for (const n of LOOPS) { tracks[n].quiet = 0; tracks[n].el.play().catch(() => {}); }
    load().then(mix).catch(() => { btn.title = 'The sound did not load. Tap to try again.'; if (on) set(false); });
  }
  const stop = () => LOOPS.forEach(n => tracks[n].el.pause());
  btn.addEventListener('click', () => set(!on));
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) { stop(); ctx.suspend(); } else { ctx.resume(); mix(); } });
  setInterval(mix, 200);
  btn.hidden = false;
}
