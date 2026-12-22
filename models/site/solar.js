// The Vision's solar panels, flat on the shed's sunny slope (Harry, 22 Dec 2026: "put solar panels on the roof of the main building").
// Ten panels of about 440 W, 1.76 x 1.13 m each, upright in one row: 4.4 kW. The slope faces just east of south at about 15 degrees.
// The rooflights are all on the other slope. The row keeps 1 m from the gutter and the two ends, which is the limit in the national rules for
// panels on a roof like this without a full planning application, and stands about 0.1 m off the sheets.
import * as THREE from 'three';

const N = 10, PW = 1.134, PH = 1.762, GAP = .02, EDGE = 1, OFF = .1;

// one panel's face: dark cells, with fine silver lines between them
function cells() {
  const c = document.createElement('canvas'); c.width = 192; c.height = 288; const g = c.getContext('2d'), cw = 192 / 6, ch = 288 / 9;
  g.fillStyle = '#1b2430'; g.fillRect(0, 0, 192, 288);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { g.fillStyle = (i * 7 + j * 5) % 3 ? '#0d1626' : '#0f1a2c'; g.fillRect(i * cw + 1, j * ch + 1, cw - 2, ch - 2); g.fillStyle = 'rgba(150,165,180,.22)'; for (const k of [.25, .5, .75]) g.fillRect((i + k) * cw, j * ch + 1, 1, ch - 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// roofG holds one group for each slope: along the ridge is x, and +z runs down to the gutter on the canopy side
export function solarRoof({SHED, roofG}) {
  const slope = roofG.children.find(s => s.isGroup && s.position.z > 0), down = Math.hypot(SHED.rise, SHED.W / 2) + .35;
  const all = new THREE.Group(); all.name = 'solar panels'; all.visible = false;
  const width = N * PW + (N - 1) * GAP, z = down / 2 - EDGE - PH / 2, room = SHED.L + .4 - 2 * EDGE;
  if (width > room) console.warn('The solar panels come nearer than 1 m to the ends of the roof');
  const at = i => -width / 2 + PW / 2 + i * (PW + GAP);
  // frames, faces and rails are three instanced meshes, so the whole row is three draws
  const row = (geo, mat, spots) => { const m = new THREE.InstancedMesh(geo, mat, spots.length), M = new THREE.Matrix4(); spots.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(...p))); m.castShadow = m.receiveShadow = true; m.userData.solo = true; all.add(m); return m; };
  const spots = Array.from({length: N}, (_, i) => i);
  row(new THREE.BoxGeometry(PW, .035, PH), new THREE.MeshStandardMaterial({color: 0x1c1f22, roughness: .45, metalness: .5}), spots.map(i => [at(i), OFF, z]));
  row(new THREE.PlaneGeometry(PW - .03, PH - .03).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: cells(), roughness: .16, metalness: .35}), spots.map(i => [at(i), OFF + .0185, z])).castShadow = false;
  row(new THREE.BoxGeometry(width + .1, .04, .04), new THREE.MeshStandardMaterial({color: 0x9aa1a6, roughness: .4, metalness: .6}), [-.45, .45].map(d => [0, OFF - .04, z + d]));
  slope.add(all);
  return {panels: all, show: on => { all.visible = !!on; }};
}
