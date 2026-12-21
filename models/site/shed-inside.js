// The shed's open doorway and its inside, from Harry's photos (21 Dec): galvanised doors folded back, warm timber boarding,
// timber frames with red gussets, rooflights on the north slope only, rough concrete floor, and the kitchen in the canopy-side east corner.
// Sizes are read off the photos, not measured. Everything follows SHED and DOORWAY in index.html, so change those after the tape survey.
// Shed-local metres: x along the shed (east positive), z towards the canopy, y up from the yard.
import * as THREE from 'three';
import {unlit, lamp} from '../realism/daylight.js?v=20';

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
  g.fillStyle = '#aaa69c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 110, k = g.createRadialGradient(x, y, 0, x, y, r); const c = R() < .5 ? '205,201,190' : '112,106,96'; k.addColorStop(0, `rgba(${c},.22)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(70,64,56,${R() * .3})`; g.fillRect(R() * w, R() * h, 4 + R() * 46, 1 + R() * 2.5); }   // tamping ridges
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < .5 ? '60,55,48' : '225,222,212'},${R() * .4})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
});

export function openShed({SHED, DOORWAY, P, shed, southWall, doors, roofG, rise}) {
  const {L, W, eave} = SHED, H = eave - P, x0 = DOORWAY.x - DOORWAY.w / 2, x1 = DOORWAY.x + DOORWAY.w / 2, top = P + DOORWAY.h;
  const std = o => new THREE.MeshStandardMaterial({roughness: .9, ...o});
  const boards = boardTexture(), wall = std({map: boards}), beamM = std({color: 0xa87a48}), red = std({color: 0x9c1f1c, roughness: .7}), ply = std({color: 0x7a4524, roughness: .65});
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

  /* Four steel leaves, each pair folded back flat against the outside wall */
  const steel = doors[0].material, leaf = DOORWAY.w / 4; doors.forEach(d => d.removeFromParent());
  [[x0, -1], [x1, 1]].forEach(([x, s]) => {
    const cx = x + s * (leaf / 2 + .05), z = W / 2;
    [.06, .13].forEach(o => part(leaf, DOORWAY.h - .03, .045, steel, cx, P + DOORWAY.h / 2, z + o, true));
    // the outer leaf shows its framed inner face
    [-1, 1].forEach(k => part(.07, DOORWAY.h - .03, .04, galv, cx + k * (leaf / 2 - .035), P + DOORWAY.h / 2, z + .17, true));
    [.05, .7, 1.35, DOORWAY.h - .06].forEach(y => part(leaf - .14, .06, .04, galv, cx, P + y, z + .17, true));
  });

  /* Floor, and a short concrete fall from the doorway to the yard */
  const floorMap = concreteTexture(); floorMap.repeat.set(L / 3, W / 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L - .06, W - .06), std({map: floorMap, color: 0xf6ead6, roughness: .96})); floor.rotation.x = -Math.PI / 2; floor.position.y = P + .012; floor.receiveShadow = true; floor.name = 'Shed floor'; shed.add(floor);
  const fall = new THREE.Shape([new THREE.Vector2(0, -.3), new THREE.Vector2(.75, -.3), new THREE.Vector2(.75, 0), new THREE.Vector2(0, P)]);
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(fall, {depth: DOORWAY.w, bevelEnabled: false}), std({color: 0x8d8a82, roughness: .96})); ramp.rotation.y = -Math.PI / 2; ramp.position.set(x1, 0, W / 2 - .03); ramp.receiveShadow = true; ramp.name = 'Doorway ramp'; shed.add(ramp);

  /* Frames, purlins and ledges. No column stands in the doorway: the frame over it rests on the door head. */
  const slope = Math.atan2(rise, W / 2), raf = Math.hypot(rise, W / 2), at = z => eave + rise * (1 - Math.abs(z) / (W / 2));
  const frames = [x0 - .15, DOORWAY.x, x1 + .15, (x1 + .15 + L / 2) / 2 + .15];
  frames.forEach(x => [-1, 1].forEach(s => {
    const r = part(.1, .2, raf - .06, beamM, x, at(W / 4) - .24, s * W / 4, true); r.rotation.x = s * slope;
    const clear = s < 0 || x < x0 || x > x1;
    if (clear) part(.12, H - .1, .15, beamM, x, P + (H - .1) / 2, s * (W / 2 - .105), s > 0);
    if (clear) { const g = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0, -.75], [.75, .02]].map(p => new THREE.Vector2(...p))), {depth: .13, bevelEnabled: false}), red); g.position.set(x + s * .065, eave - .12, s * (W / 2 - .04)); g.rotation.y = s * Math.PI / 2; g.castShadow = g.receiveShadow = true; shed.add(g); lifts.push(g); }
  }));
  frames.forEach(x => { part(.06, .13, 2.2, beamM, x, eave + .06, 0, true); part(.14, .22, .26, red, x, eave + rise - .3, 0, true); });
  [-1, 1].forEach(s => [.32, .7].forEach(f => { const z = s * W / 2 * f, b = part(L - .08, .13, .07, beamM, 0, at(z) - .1, z, true); b.rotation.x = s * slope; }));
  part(L - .5, .05, .22, beamM, -.2, P + .95, -W / 2 + .14); part(L - .1, .09, .05, beamM, 0, P + 1.65, -W / 2 + .06);
  part(.05, .09, W - .1, beamM, -L / 2 + .06, P + 1.65, 0);
  part(L - .1, .16, .06, std({color: 0x8d8a82}), 0, P + .08, -W / 2 + .06);

  /* Rooflights: the photos show them on the north slope only. From below they are the brightest thing in the room. */
  const sky = unlit(new THREE.MeshBasicMaterial({color: 0xdfe9ea, side: THREE.DoubleSide}));
  roofG.children.forEach(g => { const lights = g.children.slice(1).filter(o => o.isMesh && o.geometry.type === 'PlaneGeometry');
    if (g.position.z > 0) lights.forEach(l => l.removeFromParent());
    else lights.forEach(l => { const {width, height} = l.geometry.parameters, m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), sky); m.rotation.x = Math.PI / 2; m.position.set(l.position.x, -.045, l.position.z); g.add(m); }); });

  /* Kitchen in the canopy-side east corner, shelves and the end-wall door */
  const E = L / 2 - .05, S = W / 2 - .06;
  part(1.8, 2.1, .06, ply, E - .9, P + 1.05, .3); part(.04, 1.5, S - .33, ply, E - .02, P + 1.35, (S + .33) / 2);
  part(.6, .86, S - .35, ply, E - .32, P + .43, (S + .35) / 2); part(.66, .04, S - .35, dark, E - .33, P + .88, (S + .35) / 2);
  part(.42, .02, .5, galv, E - .33, P + .905, 1.1);
  const urn = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .42, 20), std({color: 0xc4c9cb, roughness: .25, metalness: .8})); urn.position.set(E - .3, P + 1.11, 2.2); urn.castShadow = true; shed.add(urn);
  [1.5, 1.62, 1.74, 1.86].forEach((z, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.04, .034, .09, 12), pale); c.position.set(E - .28 - (i % 2) * .12, P + .945, z); shed.add(c); });
  part(.05, 1.98, .84, pale, E - .01, P + .99, -.83);
  part(.32, .05, 1.1, ply, E - .17, P + 1.95, -2.05); part(.32, .6, 1.1, ply, E - .17, P + .3, -2.05); part(.02, 1.4, 1.1, ply, E - .02, P + 1.25, -2.05);
  [-2.6, -2.05, -1.5].forEach(z => part(.32, 1.35, .03, ply, E - .17, P + 1.27, z)); [.9, 1.25, 1.6].forEach(y => part(.32, .03, 1.1, ply, E - .17, P + y, -2.05));

  /* Batten lights under the frames; they come on at dusk with the other lamps (KIND.shed in daylight.js) */
  const tube = lamp(new THREE.MeshStandardMaterial({color: 0xf2efe6, emissive: 0xffe2b8, emissiveIntensity: 1.3}));
  const lights = new THREE.Group(); lights.userData.kind = 'shed'; shed.add(lights);
  [-L * .3, 0, L * .3].forEach(x => part(1.3, .05, .07, tube, x, eave - .06, -.55, true));
  return {cutaway: lifts, lights, floor: [floor, ramp]};
}
