// The way a towed trailer sauna would come in: Portway gate, grass track, a loop in the field, then back up the paved path to the slab.
// Shown in the Pop-up as a band as wide as a trailer, laid on the ground. Most of it runs past the site boundary, over land that is only
// drawn here as a route: the site itself doesn't grow. The line is in route.json; tools/route/check.py tests it against the EA LiDAR.
const WIDTH = 2.3, STEP = 3, KEY = 'kiva.route';

export async function initRoute({THREE, scene, heightAt, inside, button}) {
  const {line} = await fetch(new URL('route.json?v=1', import.meta.url)).then(r => { if (!r.ok) throw new Error('route.json ' + r.status); return r.json(); });
  const c = document.createElement('canvas'); c.width = 64; c.height = 96;
  const g = c.getContext('2d'); g.fillStyle = 'rgba(255,176,46,.5)'; g.fillRect(0, 0, 64, 96);
  g.fillStyle = '#ffc04d'; g.fillRect(0, 0, 4, 96); g.fillRect(60, 0, 4, 96);
  g.strokeStyle = '#fff7e2'; g.lineWidth = 9; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(18, 60); g.lineTo(32, 38); g.lineTo(46, 60); g.stroke();
  const map = new THREE.CanvasTexture(c); map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;

  // Four strips across, so the band follows ground that slopes sideways. Past the boundary it rides higher, clear of the 3D map's own ground.
  const pos = [], uv = [], idx = [], ACROSS = 4; let run = 0;
  line.forEach(([x, z], i) => {
    const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
    if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    for (let k = 0; k <= ACROSS; k++) {
      const f = k / ACROSS - .5, px = x + nx * f * WIDTH, pz = z + nz * f * WIDTH;
      pos.push(px, heightAt(px, pz) + (inside(px, pz) ? .1 : .7), pz); uv.push(k / ACROSS, run / STEP);
      if (i && k) { const q = i * (ACROSS + 1) + k; idx.push(q - 1, q - ACROSS - 2, q, q, q - ACROSS - 2, q - ACROSS - 1); }
    }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const group = new THREE.Group(); group.name = 'Trailer route'; group.visible = false;
  // Clear where it is in the open, and a faint ghost of it where trees stand in front
  for (const [opacity, depthTest, order] of [[.16, false, 5], [.85, true, 6]]) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map, transparent: true, opacity, depthTest, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false}));
    m.renderOrder = order; m.raycast = () => {}; group.add(m);
  }
  scene.add(group);

  let on = true, phase = null; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  const draw = () => { group.visible = on && phase === 'phase1'; button.style.display = phase === 'phase1' ? '' : 'none'; button.lastChild.textContent = on ? 'Hide trailer route' : 'Show trailer route'; };
  button.onclick = () => { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} draw(); };
  return {group, setPhase(p) { phase = p; draw(); }};
}
