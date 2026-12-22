// The shed's open doorway and its inside, matched to Harry's photos 1000087756 and 1000087758 and the 15 s video (21 Dec):
// two pairs of galvanised folding doors either side of a timber post, rough boarding, timber frames with big red gussets, five rooflights
// on the north slope only, pale tamped concrete, and on the end wall a pigeonhole unit, a blue-grey door, a ply cupboard and the kitchen.
// Proportions are read off the photos, not measured. Everything follows SHED and DOORWAY in index.html, so change those after the tape survey.
// Shed-local metres: x along the shed (east positive), z towards the canopy, y up from the yard.
import * as THREE from 'three';
import {unlit, lamp} from '../realism/daylight.js?v=27';

let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const boardTexture = () => canvas(1024, 1024, (g, w, h) => {   // 2.4 m square of rough-sawn boards
  const n = 16, b = w / n;
  for (let i = 0; i < n; i++) {
    const v = R(); g.fillStyle = `rgb(${150 + v * 42},${108 + v * 34},${66 + v * 24})`; g.fillRect(i * b, 0, b, h);
    for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(${R() < .6 ? '70,40,18' : '225,185,130'},${.04 + R() * .1})`; g.fillRect(i * b + R() * b, R() * h, 1 + R() * 2, 80 + R() * 500); }
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(66,34,14,${.35 + R() * .4})`; g.beginPath(); g.ellipse(i * b + 8 + R() * (b - 16), R() * h, 3 + R() * 4, 4 + R() * 7, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(28,16,8,.85)'; g.fillRect(i * b, 0, 3, h);
  }
});
const concreteTexture = () => canvas(1024, 1024, (g, w, h) => {
  g.fillStyle = '#d6cebf'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 110, k = g.createRadialGradient(x, y, 0, x, y, r); const c = R() < .5 ? '205,201,190' : '112,106,96'; k.addColorStop(0, `rgba(${c},.22)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(70,64,56,${R() * .3})`; g.fillRect(R() * w, R() * h, 4 + R() * 46, 1 + R() * 2.5); }   // tamping ridges
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < .5 ? '60,55,48' : '225,222,212'},${R() * .4})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
});

// Rooflight centres along the shed, as a share of its length from the middle; read from the video, so check on site
const ROOFLIGHTS = [-.36, -.17, .07, .18, .325];

export function openShed({SHED, DOORWAY, TOILET, P, shed, southWall, doors, roofG, rise}) {
  const {L, W, eave} = SHED, H = eave - P, x0 = DOORWAY.x - DOORWAY.w / 2, x1 = DOORWAY.x + DOORWAY.w / 2, top = P + DOORWAY.h;
  const std = o => new THREE.MeshStandardMaterial({roughness: .9, ...o});
  const boards = boardTexture(), wall = std({map: boards}), beamM = std({color: 0xb98a55}), red = std({color: 0xb51f1a, roughness: .7}), ply = std({color: 0x8d5230, roughness: .65});
  const galv = std({color: 0x8e979b, roughness: .5, metalness: .45}), pale = std({color: 0xd9dbd6, roughness: .6}), dark = std({color: 0x24272a, roughness: .6});
  const lifts = [];   // parts that lift away with the roof and front wall in the Inside view
  const part = (w, h, d, m, x, y, z, front) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; shed.add(b); if (front) lifts.push(b); return b; };

  /* The canopy-side wall, inside and out, is three pieces round the doorway */
  const around = (yb, yt) => [[-L / 2, x0, yb, yt], [x1, L / 2, yb, yt], [x0, x1, Math.max(top, yb), yt]];
  const panels = (rects, uv, back) => {   // cut at every board-panel joint so the picture mirrors where it did before
    const pos = [], tex = [], n = 7, step = L / n;
    rects.forEach(([a, b, c, d]) => { for (let q = 0; q < n; q++) {
      const s = Math.max(a, -L / 2 + q * step), e = Math.min(b, -L / 2 + (q + 1) * step); if (e - s < 1e-4) continue;
      const v = [[s, c], [e, c], [e, d], [s, d]]; (back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).forEach(i => { pos.push(v[i][0], v[i][1], 0); tex.push(...uv(v[i][0], v[i][1], q, step)); });
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.computeVertexNormals(); return g;
  };
  southWall.geometry.dispose(); southWall.position.set(0, 0, W / 2); southWall.rotation.set(0, 0, 0);
  southWall.geometry = panels(around(0, eave), (x, y, q, step) => { const u = (x + L / 2) / step - q; return [q % 2 ? 1 - u : u, y / eave]; });
  const metric = (x, y) => [x / 2.4, y / 2.4];
  shed.children.filter(o => o.name === 'inner wall').forEach(o => {
    if (o.position.z > W / 4) { o.geometry.dispose(); o.geometry = panels(around(P, eave), metric, true); o.position.set(0, 0, W / 2 - .03); o.rotation.set(0, 0, 0); lifts.push(o); }
    else { const w = Math.abs(o.position.x) > 1 ? W : L; o.geometry.dispose(); o.geometry = new THREE.PlaneGeometry(w, H); const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.4, uv.getY(i) * H / 2.4); }
    o.material = wall; o.castShadow = o.receiveShadow = true;
  });
  // gable triangles, seen from inside
  [-1, 1].forEach(e => { const g = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, rise)])), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.4, uv.getY(i) / 2.4); const m = new THREE.Mesh(g, wall); m.position.set(e * (L / 2 - .03), eave, 0); m.rotation.y = -e * Math.PI / 2; m.castShadow = m.receiveShadow = true; shed.add(m); lifts.push(m); });
  // door jambs and head, covering the wall's cut edges
  [x0, x1].forEach(x => part(.09, DOORWAY.h, .16, galv, x, P + DOORWAY.h / 2, W / 2 - .02, true));
  part(DOORWAY.w + .09, .1, .16, galv, DOORWAY.x, top + .05, W / 2 - .02, true);

  /* Four steel leaves in two folding pairs, padlocked to a fixed timber post when shut. The doorway runs up to the west gable,
     so the west pair has no wall to fold against and stands straight out; the east pair lies flat on the wall. */
  const steel = doors[0].material, leaf = DOORWAY.w / 4, leafH = DOORWAY.h - .03; doors.forEach(d => d.removeFromParent());
  const leafAt = (x, z, turn) => {
    const g = new THREE.Group(); g.position.set(x, P + DOORWAY.h / 2, z); g.rotation.y = turn; shed.add(g); lifts.push(g);
    const b = (w, h, d, m, bx, by, bz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(bx, by, bz); o.castShadow = o.receiveShadow = true; g.add(o); };
    b(leaf, leafH, .02, steel, 0, 0, 0);
    [-leaf / 2 + .03, 0, leaf / 2 - .03].forEach(u => b(.06, leafH, .05, galv, u, 0, .035));                               // the framed inner face
    [0, 1, 2, 3, 4].forEach(k => b(leaf, .06, .045, galv, 0, -leafH / 2 + .03 + k * (leafH - .06) / 4, .034));
  };
  const flat = x1 + .05 + leaf / 2 < L / 2 - leaf / 2, away = x0 - .05 - leaf < -L / 2;
  if (away) [[.1, -Math.PI / 2], [.02, Math.PI / 2]].forEach(([o, r]) => leafAt(x0 - o, W / 2 + .06 + leaf / 2, r));
  else [.03, .15].forEach(o => leafAt(x0 - .05 - leaf / 2, W / 2 + o, 0));
  if (flat) [.03, .15].forEach(o => leafAt(x1 + .05 + leaf / 2, W / 2 + o, 0));
  part(.2, DOORWAY.h, .2, beamM, DOORWAY.x, P + DOORWAY.h / 2, W / 2 - .06, true);

  /* Floor, and a short concrete fall from the doorway to the yard */
  const floorMap = concreteTexture(); floorMap.repeat.set(L / 3, W / 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L - .06, W - .06), std({map: floorMap, color: 0xfffaf0, roughness: .96})); floor.rotation.x = -Math.PI / 2; floor.position.y = P + .012; floor.receiveShadow = true; floor.name = 'Shed floor'; shed.add(floor);
  const fall = new THREE.Shape([new THREE.Vector2(0, -.3), new THREE.Vector2(.75, -.3), new THREE.Vector2(.75, 0), new THREE.Vector2(0, P)]);
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(fall, {depth: DOORWAY.w, bevelEnabled: false}), std({color: 0x8d8a82, roughness: .96})); ramp.rotation.y = -Math.PI / 2; ramp.position.set(x1, 0, W / 2 - .03); ramp.receiveShadow = true; ramp.name = 'Doorway ramp'; shed.add(ramp);

  /* Portal frames: rafters, a flatter lower chord meeting under the ridge on two short struts, big red gussets with a timber edge.
     The south columns at the doorway are the jambs and the middle post. */
  const slope = Math.atan2(rise, W / 2), raf = Math.hypot(rise, W / 2), at = z => eave + rise * (1 - Math.abs(z) / (W / 2));
  const bar = (a, b, w, h, m, front = true) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = part(w, h, A.distanceTo(B), m, 0, 0, 0, front); o.position.copy(A).add(B).multiplyScalar(.5); o.lookAt(shed.localToWorld(B.clone())); return o; };
  shed.updateWorldMatrix(true, false);
  const bay = DOORWAY.w / 2, frames = [Math.max(x0 - .05, -L / 2 + .15), DOORWAY.x, x1 + .12, Math.min(x1 + .12 + bay, L / 2 - TOILET.depth - .8)], gus = .95;
  frames.forEach(x => {
    [-1, 1].forEach(s => {
      const r = part(.1, .2, raf - .06, beamM, x, at(W / 4) - .24, s * W / 4, true); r.rotation.x = s * slope;
      const door = s > 0 && x > x0 - .2 && x < x1 + .05;
      if (!door) part(.12, H - .1, .15, beamM, x, P + (H - .1) / 2, s * (W / 2 - .105), s > 0);
      const g = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0, -gus], [gus, .1]].map(p => new THREE.Vector2(...p))), {depth: .09, bevelEnabled: false}), red);
      g.position.set(x + s * .045, eave - .16, s * (W / 2 - .04)); g.rotation.y = s * Math.PI / 2; g.castShadow = g.receiveShadow = true; shed.add(g); lifts.push(g);
      bar([x, eave - .16 - gus, s * (W / 2 - .1)], [x, eave - .1, s * (W / 2 - .06 - gus)], .12, .09, beamM);          // timber edge of the gusset
      bar([x, eave - .12, s * (W / 2 - .06 - gus)], [x, eave + rise - .6, 0], .08, .12, beamM);                         // lower chord
      bar([x, eave + rise - .56, s * .03], [x, eave + rise - .28, s * .13], .07, .06, beamM);                           // strut
    });
    part(.13, .17, .26, red, x, eave + rise - .28, 0, true); part(.1, .08, .16, galv, x, eave + rise - .6, 0, true);
  });
  // purlins: two each side of the rooflights on the north, one on the south, and the ridge; then wind bracing under the sheets
  [-.84, -.3, .5].forEach(f => { const z = W / 2 * f, b = part(L - .08, .15, .07, beamM, 0, at(z) - .1, z, true); b.rotation.x = Math.sign(f) * slope; });
  part(L - .08, .18, .07, beamM, 0, eave + rise - .13, 0, true);
  [0, 1, 2].forEach(i => { const a = frames[i], b = frames[i + 1], y = z => at(z) - .17; bar([a, y(-W / 2 + .2), -W / 2 + .2], [(a + b) / 2, y(-W * .15), -W * .15], .05, .09, beamM); bar([(a + b) / 2, y(-W * .15), -W * .15], [b, y(-W / 2 + .2), -W / 2 + .2], .05, .09, beamM); });
  // wall rails: a shelf at 0.95 m with level boards under it, a rail at 1.65 m
  const N = -W / 2, Wx = -L / 2;
  part(L - .5, .05, .22, beamM, -.2, P + .95, N + .14); part(L - .1, .09, .05, beamM, 0, P + 1.65, N + .06);
  part(.05, .09, W - .1, beamM, Wx + .06, P + 1.65, 0); part(.2, .05, W - .1, beamM, Wx + .13, P + .7, 0);
  const low = [0xa77a49, 0xb58857, 0x9c7142, 0xae8250].map(c => std({color: c}));
  [0, 1, 2, 3].forEach(k => part(L - .5, .19, .03, low[k], -.2, P + .26 + k * .2, N + .05)); [0, 1].forEach(k => part(.03, .24, W - .1, beamM, Wx + .05, P + .28 + k * .26, 0));
  part(L - .1, .16, .06, std({color: 0x9b978d}), 0, P + .08, N + .06);
  // the black and white Trust board on the north wall, as a plain board
  part(.62, .84, .03, pale, (frames[2] + frames[3]) / 2 - .5, P + 1.72, N + .1); part(.54, .76, .034, dark, (frames[2] + frames[3]) / 2 - .5, P + 1.72, N + .102);

  /* Rooflights: five on the north slope only. From below they are the brightest thing in the room. */
  const sheet = canvas(256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 205 + 40 * Math.cos(x / w * 12 * Math.PI * 2); g.fillStyle = `rgb(${v},${v + 6},${v + 6})`; g.fillRect(x, 0, 1, h); } });
  const sky = unlit(new THREE.MeshBasicMaterial({map: sheet, side: THREE.DoubleSide}));
  roofG.children.forEach(g => { const lights = g.children.slice(1).filter(o => o.isMesh && o.geometry.type === 'PlaneGeometry');
    if (!lights.length) return;
    if (g.position.z > 0) return lights.forEach(l => l.removeFromParent());
    const top0 = lights[0], len = top0.geometry.parameters.height; lights.slice(1).forEach(l => l.removeFromParent());
    ROOFLIGHTS.map(f => f * L).forEach((x, i) => {
      const l = i ? top0.clone() : top0; l.position.x = x; g.add(l);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, len * .82), sky); m.rotation.x = Math.PI / 2; m.position.set(x, -.045, l.position.z); g.add(m);
    });
  });

  /* The toilet has its own room at the east end, entered only from outside (Harry, 21 Dec). The wall in the photos with the pale door
     and the kitchen is taken to be this room's inner wall. Its depth is a guess: change TOILET in index.html after the tape survey. */
  const inner = new THREE.Shape([[-W / 2 + .03, P], [W / 2 - .03, P], [W / 2 - .03, eave], [0, eave + rise - .02], [-W / 2 + .03, eave]].map(p => new THREE.Vector2(...p)));
  const wallG = new THREE.ExtrudeGeometry(inner, {depth: .1, bevelEnabled: false}), wuv = wallG.attributes.uv; for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wuv.getX(i) / 2.4, wuv.getY(i) / 2.4);
  const tw = new THREE.Mesh(wallG, wall); tw.rotation.y = -Math.PI / 2; tw.position.x = L / 2 - TOILET.depth; tw.castShadow = tw.receiveShadow = true; tw.name = 'Toilet inner wall'; shed.add(tw);
  const tx = L / 2 - TOILET.depth, side = TOILET.from, white = std({color: 0xeceae4, roughness: .3});
  part(TOILET.depth - .05, H - .1, .08, wall, tx + TOILET.depth / 2, P + (H - .1) / 2, side);
  part(.2, .36, .42, white, tx + .1, P + .62, side + .55); part(.44, .4, .36, white, tx + .4, P + .2, side + .55); part(.46, .04, .38, white, tx + .41, P + .42, side + .55);
  part(.34, .14, .44, white, tx + .18, P + .8, W / 2 - .5);

  /* Inner end wall, north to south: pigeonholes, switch, door, ply cupboard, kitchen */
  const E = L / 2 - TOILET.depth - .1, S = W / 2 - .06, z0 = -2.6, uw = 1.45, base = .72, uh = 2.0;
  part(.35, base, uw, ply, E - .18, P + base / 2, z0 + uw / 2); part(.02, uh - base, uw, ply, E - .02, P + (uh + base) / 2, z0 + uw / 2);
  for (let k = 0; k <= 4; k++) part(.35, uh - base, .025, ply, E - .18, P + (uh + base) / 2, z0 + k * uw / 4);
  for (let k = 0; k <= 5; k++) part(.35, .025, uw, ply, E - .18, P + base + k * (uh - base) / 5, z0 + uw / 2);
  part(.03, .09, .13, pale, E, P + 1.25, -1.07);
  part(.05, 1.98, .8, std({color: 0xa9bcc6, roughness: .55}), E - .01, P + .99, -.6);
  part(1, 2.3, .9, ply, E - .5, P + 1.15, .35);
  part(.6, .86, S - .8, ply, E - .3, P + .43, (S + .8) / 2); part(.63, .04, S - .8, ply, E - .31, P + .88, (S + .8) / 2); part(.03, 1.4, S - .8, ply, E - .015, P + 1.6, (S + .8) / 2);
  part(.42, .02, .5, galv, E - .32, P + .905, 1.35);
  const urn = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .48, 24), std({color: 0xc4c9cb, roughness: .25, metalness: .8})); urn.position.set(E - .3, P + 1.14, S - .3); urn.castShadow = true; shed.add(urn);
  [1.72, 1.82, 1.92, 2.02].forEach((z, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.04, .034, .09, 12), pale); c.position.set(E - .28 - (i % 2) * .12, P + .945, z); shed.add(c); });

  /* Tube lights on chains; they come on at dusk with the other lamps (KIND.shed in daylight.js) */
  const tube = lamp(new THREE.MeshStandardMaterial({color: 0xf2efe6, emissive: 0xffe2b8, emissiveIntensity: 1.3}));
  const lights = new THREE.Group(); lights.userData.kind = 'shed'; shed.add(lights);
  const tubes = [], hang = (x, z, w, d) => { tubes.push(part(w, .05, d, tube, x, eave - .1, z, true)); [-1, 1].forEach(k => { const px = x + (w > d ? k * w * .4 : 0), pz = z + (d > w ? k * d * .4 : 0), h = at(pz) - eave - .02; tubes.push(part(.012, h, .012, galv, px, eave - .08 + h / 2, pz, true)); }); };
  [-.36, -.14, .06, .23].forEach(f => hang(f * L, -.6, 1.25, .07)); hang(E - 1.1, 1.7, .07, 1.1);
  /* The Vision boards the floor over and swaps the batten lights for pendant lamps (placed as objects in the layout); the Pop-up
     keeps the bare concrete and the old lights, as nothing there is fixed. */
  tubes.forEach(o => { o.userData.solo = true; });   // switched one by one, so never joined to other parts (joinParts in detail.js)
  let boarded = null;
  const concrete = floor.material, lifted = () => !roofG.visible, setPhase = (k, boards = true) => {
    const vision = k === 'phase2';
    if (vision && !boarded) { const t = boardTexture(); t.rotation = Math.PI / 2; t.repeat.set(W / 2.4, L / 2.4); boarded = std({map: t, color: 0xc9b08f, roughness: .8}); }
    floor.material = vision && boards ? boarded : concrete;
    lights.visible = !vision; lights.userData.kind = vision ? null : 'shed';
    tubes.forEach(o => { o.userData.gone = vision; if (vision) o.visible = false; else if (!lifted()) o.visible = true; });
  };
  return {cutaway: lifts, lights, floor: [floor, ramp], setPhase};
}
