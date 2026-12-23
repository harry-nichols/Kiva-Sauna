// Posts and steps that fit a barrel sauna to the ground it stands on.
// A barrel stands level at the height of the ground under its middle. On a slope the rest of it would hang in the air, so this
// puts timber posts under its cradles, beams and braces where the drop is big enough, and as many steps as the porch needs.
// Everything is worked out from the real ground each time the barrel moves. Local metres: door at -X, up is Y, origin at the ground.
import * as THREE from 'three';

const POSTS = [-1.9, 0, 1.9], SIDE = .8, POST = .12;          // under both ends of the three cradles in barrel_sauna.glb
const PORCH = .737, EDGE = -2.5, WIDE = 1.1;                   // top of the porch floor, and where it ends
const RISE = .21, GOING = .28, TREAD = .045, RAIL_FROM = .6;   // steepest riser, depth of a step, and the height that needs handrails
const SINK = .3;                                               // how far posts go into the ground

/* ---- What is needed, as plain numbers: also handy for checking a layout ---- */
export function planSupports(ground) {   // ground(x, z) = height of the ground in the barrel's own metres
  const posts = POSTS.flatMap(x => [-SIDE, SIDE].map(z => ({x, z, drop: -ground(x, z)})));
  const foot = x => Math.max(ground(x, -WIDE / 2), ground(x, 0), ground(x, WIDE / 2));
  let risers = 0, end = EDGE, climb = 0;
  for (let n = 1; n <= 24; n++) { end = EDGE - (n - 1) * GOING; climb = PORCH - foot(end - .1); if (climb < .05) break; if (climb / n <= RISE) { risers = n; break; } }
  return {posts, risers, rise: risers ? climb / risers : 0, climb, end};
}

/* ---- Timber, all in one mesh per material ---- */
function timber() {
  const P = [], N = [], U = [], C = []; let k = 0;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), size = new THREE.Vector3();
  return {
    // A board of size [x, y, z] centred at pos, tilted about Z then turned with `rot`
    box(dim, pos, rot = [0, 0, 0]) {
      const g = new THREE.BoxGeometry(...dim).toNonIndexed(), M = new THREE.Matrix4().compose(v.set(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), size.set(1, 1, 1));
      const p = g.attributes.position, q = g.attributes.normal, long = dim.indexOf(Math.max(...dim)), off = (k * .37) % 1.9, tint = .86 + (k * .618) % 1 * .26; k++;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i);
        const flat = [0, 1, 2].filter(a => Math.abs(n.getComponent(a)) < .5), u = flat.includes(long) ? long : flat[0], w = flat.find(a => a !== u);
        U.push((v.getComponent(u) + off) / 4, (v.getComponent(w) + off * 1.7) / 4);   // metres / 4, as in library.js
        v.applyMatrix4(M); n.transformDirection(M); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(tint, tint, tint);
      }
      g.dispose();
    },
    // A square length of timber from a to b
    bar(a, b, thick, deep = thick) {
      const d = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), flat = Math.hypot(d.x, d.z);
      this.box([L, deep, thick], [0, 1, 2].map(i => (a[i] + b[i]) / 2), new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeRotationY(-Math.atan2(d.z, d.x)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(d.y, flat)))).toArray().slice(0, 3));
    },
    mesh(name, material, shade) {
      if (!P.length) return null;
      const g = new THREE.BufferGeometry(); for (const [a, d, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C.map((c, i) => c * shade[i % 3]), 3]]) g.setAttribute(a, new THREE.Float32BufferAttribute(d, s));
      const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; return m;
    },
  };
}

function build(plan, ground) {
  const dark = timber(), pale = timber(), {posts, risers, rise, end} = plan, at = (x, z) => posts.find(p => p.x === x && p.z === z);
  for (const p of posts) if (p.drop > .03) dark.box([POST, p.drop + SINK, POST], [p.x, -(p.drop + SINK) / 2 + .01, p.z]);
  // Beams along each side, where there is room for one above the ground
  for (const z of [-SIDE, SIDE]) for (const [a, b] of [[-1.9, 0], [0, 1.9]]) if (Math.min(at(a, z).drop, at(b, z).drop) > .14) dark.box([b - a + POST, .13, .06], [(a + b) / 2, -.075, z + Math.sign(z) * (POST / 2 + .03)]);
  // Cross braces across the barrel, where the posts are tall
  for (const x of POSTS) { const l = at(x, -SIDE), r = at(x, SIDE); if (Math.min(l.drop, r.drop) > .18 && Math.max(l.drop, r.drop) > .4) {
    dark.bar([x + .075, -.05, -SIDE], [x + .075, -r.drop + .08, SIDE], .035, .09); dark.bar([x - .075, -l.drop + .08, -SIDE], [x - .075, -.05, SIDE], .035, .09); } }
  if (!risers) return [dark, pale];
  // Steps: a tread for every riser but the last, which is the porch itself
  const top = i => PORCH - i * rise, tilt = Math.atan2(rise, GOING), treads = risers - 1, sides = [-1, 1].map(s => s * (WIDE / 2 - .03));
  for (let i = 1; i <= treads; i++) {
    const x = EDGE - (i - .5) * GOING;
    for (const d of [-1, 1]) pale.box([GOING / 2 + .008, TREAD, WIDE - .13], [x + d * (GOING / 4 + .007) - .01, top(i) - TREAD / 2, 0]);   // two boards, with the front one overhanging
    pale.box([.022, rise - TREAD, WIDE - .13], [EDGE - (i - 1) * GOING - .011, top(i) + (rise - TREAD) / 2, 0]);
  }
  pale.box([.022, rise - .005, WIDE - .13], [end - .011, top(risers) + (rise - TREAD) / 2, 0]);
  if (treads) for (const z of sides) {
    // The sloping boards that carry the treads, their feet and, on a tall flight, posts part way
    const run = treads * GOING, L = Math.hypot(run, treads * rise);
    dark.box([L + .1, .27, .055], [EDGE - run / 2 - .01, PORCH - (treads * rise) / 2 - .1 - rise / 2, z], [0, 0, tilt]);
    for (const x of [EDGE - .06, EDGE - run / 2, end + .06]) { const g = ground(x, z), y = PORCH - (EDGE - x) / GOING * rise - .22; if (y > g + .04) dark.box([.09, y - g + SINK, .09], [x, (y + g - SINK) / 2, z - Math.sign(z) * .07]); }
  }
  if (plan.climb > RAIL_FROM && treads) for (const z of [-1, 1].map(s => s * (WIDE / 2 + .025))) {
    const line = x => PORCH - (EDGE - x) / GOING * rise, first = EDGE - .05, last = end + .02, n = Math.max(1, Math.ceil((first - last) / 1.1));
    for (let i = 0; i <= n; i++) { const x = first + (last - first) * i / n; dark.box([.07, 1.16, .07], [x, line(x) + .9 - .58, z]); }
    pale.bar([first + .06, line(first + .06) + .92, z], [last - .1, line(last - .1) + .92, z], .075, .045); pale.bar([first, line(first) + .48, z], [last, line(last) + .48, z], .035, .08);
  }
  return [dark, pale];
}

const fitted = new WeakMap();   // kept off userData, which is copied and exported with the object
// Fits (or refits) a placed barrel. Does nothing until its model has loaded, because it borrows the model's own timber.
export function fitSupports(o, heightAt) {
  let stain, furn; o.traverse(c => { if (c.isMesh && !c.userData.support) { const n = c.material.name.split('.')[0]; if (n === 'skin_stain') stain ??= c; if (n === 'skin_furn') furn ??= c; } });
  if (!stain || !furn) return;
  o.updateMatrixWorld(true); const w = new THREE.Vector3();
  const ground = (x, z) => { w.set(x, 0, z).applyMatrix4(o.matrixWorld); return (heightAt(w.x, w.z) - o.position.y) / o.scale.y; };
  const plan = planSupports(ground), key = JSON.stringify([plan.posts.map(p => p.drop.toFixed(3)), plan.risers, plan.rise.toFixed(3)]);
  if (fitted.get(o)?.key === key) return;
  dropSupports(o);
  const [dark, pale] = build(plan, ground), g = new THREE.Group(); g.name = 'Posts and steps';
  for (const m of [dark.mesh('Posts', stain.material, tone(stain)), pale.mesh('Steps', furn.material, tone(furn))]) if (m) { m.userData.support = true; g.add(m); }
  o.add(g); fitted.set(o, {key, group: g});
}
function dropSupports(o) { const s = fitted.get(o); if (!s) return; s.group.removeFromParent(); s.group.traverse(c => c.geometry?.dispose()); fitted.delete(o); }

// The usual colour of the model's own timber, so new boards match it
function tone(mesh) {
  const c = mesh.geometry.attributes.color; if (!c) return [1, 1, 1];
  const sum = [0, 0, 0]; for (let i = 0; i < c.count; i++) { sum[0] += c.getX(i); sum[1] += c.getY(i); sum[2] += c.getZ(i); }
  return sum.map(s => s / c.count);
}
