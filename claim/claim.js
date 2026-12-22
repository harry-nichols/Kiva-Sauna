// What already grows on the ground: existing trees and shrubs from the laser survey and Harry's photo (tools/realism/make-young-trees.py writes
// models/realism/claim.png, 0.5 m a pixel over the same rectangle as terrain.json). Nothing the design plants is in it.
// It says when a placed object stands on something that already grows there, and colours the ground while an object is dragged or when switched on in Layers.
const KIND = [null, {n: 'shrubs or bramble', c: [240, 176, 48]}, {n: 'trees', c: [214, 64, 46]}, {n: 'big trees', c: [138, 24, 60]}];
// People, things hung overhead or on walls, and planting don't take up ground
const SKIP = /^person|festoon|bunting|lamp|string|wall_|^rug|^wild_|^tree|hanging|parasol|label/;
export const LEAST = 1;   // square metres of overlap worth mentioning: the survey is no finer

export async function initClaim({THREE, scene, objects, heightAt, inside, wake}) {
  const [im, t] = await Promise.all([new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL('../models/realism/claim.png?v=1', import.meta.url); }),
    fetch(new URL('../terrain.json', import.meta.url)).then(r => r.json())]);
  const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, W, H), x0 = t.ox - t.w / 2, z0 = t.oz - t.d / 2, S = t.w / W, grid = Uint8Array.from({length: W * H}, (_, i) => Math.round(px.data[i * 4] / 80));
  const at = (x, z) => { const i = Math.floor((x - x0) / S), j = Math.floor((z - z0) / S); return i < 0 || j < 0 || i >= W || j >= H ? 0 : grid[j * W + i]; };

  const box = new THREE.Box3(), part = new THREE.Box3(), M = new THREE.Matrix4(), inv = new THREE.Matrix4(), v = new THREE.Vector3();
  // An object's footprint in its own frame, leaving out parts more than 1.5 m up
  function foot(o) {
    o.updateWorldMatrix(true, true); inv.copy(o.matrixWorld).invert(); box.makeEmpty();
    o.traverse(m => { if (!m.isMesh || !m.geometry) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); part.copy(m.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)); if (part.min.y * o.scale.y < 1.5) box.union(part); });
    return box;
  }
  // Square metres of each kind of growth under an object, turned as it stands
  function under(o) {
    const out = [0, 0, 0, 0]; if (SKIP.test(o.userData.kind) || foot(o).isEmpty()) return out;
    const w = (box.max.x - box.min.x) * o.scale.x, d = (box.max.z - box.min.z) * o.scale.z, nx = Math.max(1, Math.round(w / .25)), nz = Math.max(1, Math.round(d / .25)), a = w * d / nx / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { v.set(box.min.x + (i + .5) / nx * (box.max.x - box.min.x), 0, box.min.z + (j + .5) / nz * (box.max.z - box.min.z)).applyMatrix4(o.matrixWorld); out[at(v.x, v.z)] += a; }
    return out;
  }
  // One line for the panel, or nothing when the ground is clear
  function note(o) {
    const u = under(o), hit = [3, 2, 1].filter(k => u[k] >= .4); if (u[1] + u[2] + u[3] < LEAST) return '';
    return `Stands on existing ${hit.map(k => KIND[k].n).join(' and ') || 'growth'}, about ${Math.round(u[1] + u[2] + u[3])} m²`;
  }

  // The coloured ground, made the first time it is wanted. It shows through objects and leaves, so a clash can't hide underneath
  let mesh = null, on = false, dragging = false;
  function build() {
    for (let i = 0; i < grid.length; i++) { const k = KIND[grid[i]]; px.data.set(k ? [...k.c, 255] : [0, 0, 0, 0], i * 4); } g.putImageData(px, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
    const pos = [], uv = [], N = 2, put = (i, j) => { const x = x0 + i * S, z = z0 + j * S; pos.push(x, heightAt(x, z) + .08, z); uv.push(i / W, 1 - j / H); };
    for (let j = 0; j < H; j += N) for (let i = 0; i < W; i += N) {
      if (!inside(x0 + (i + 1) * S, z0 + (j + 1) * S) || !(grid[j * W + i] || grid[j * W + i + 1] || grid[(j + 1) * W + i] || grid[(j + 1) * W + i + 1])) continue;
      put(i, j); put(i, j + N); put(i + N, j); put(i + N, j); put(i, j + N); put(i + N, j + N);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: tex, transparent: true, opacity: .5, depthTest: false, depthWrite: false, toneMapped: false}));
    mesh.name = 'Existing growth'; mesh.renderOrder = 5; mesh.raycast = () => {}; scene.add(mesh);
  }
  const draw = () => { if ((on || dragging) && !mesh) build(); if (mesh) mesh.visible = on || dragging; wake(300); };
  return {at, foot, under, note, show(v) { on = v; draw(); }, drag(v) { dragging = v; draw(); }, get on() { return on; },
    list: () => objects.map(o => [o, under(o)]).filter(([, u]) => u[1] + u[2] + u[3] >= LEAST)};
}
