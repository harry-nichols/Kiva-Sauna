// Existing-site scenery: trees, scrub, bramble, boulders, the Portway fence, gate and lamps, the mural, timber stacks
// and the info board, as they are today. Positions are in layout.json (made by tools/site-dressing/make-layout.py).
// Each model is loaded once and drawn as one InstancedMesh per part, so a few hundred plants stay light on a phone.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const BASE = new URL('./', import.meta.url);

// Which models cast shadows. Low ground cover only receives them, which keeps the shadow pass cheap.
const NO_SHADOW = new Set(['bramble_a', 'bramble_b', 'shrub_02', 'scrub_a', 'scrub_b']);
// Trees and undergrowth now come from models/realism, at their 2024 LiDAR positions
const PLANTS = new Set(['birch_a', 'birch_b', 'birch_c', 'scrub_a', 'scrub_b', 'bramble_a', 'bramble_b', 'shrub_02', 'ivy_trunk']);
// Instances are split into 40 m tiles so the camera and the sun's shadow pass skip the tiles they can't see
const TILE = 40;
const SINK = new Set(['boulder_01', 'rock_07']);
// Stands level, with its roof where the 2021 LiDAR has it: 12.67 m above sea level, less the 2.59 m box and the model's zero at 12.33 m
const LEVEL = {container: -2.25, stairs: 0};   // the stairs are built at their own heights

export async function dressSite({scene, THREE, heightAt, lidarParts}) {
  const layout = await fetch(new URL('layout.json?v=12', BASE)).then(r => r.json());
  const byModel = new Map();
  // Phones and tablets draw half of the infill scrub and bramble, and only trees and props cast shadows
  const light = matchMedia('(pointer: coarse)').matches;
  let skip = 0;
  for (const [m, x, z, r, s, fill] of layout.items) {
    if (PLANTS.has(m)) continue;
    if (light && fill && (skip++ % 2)) continue;
    if (!byModel.has(m)) byModel.set(m, new Map());
    const tiles = byModel.get(m), key = Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push({x, z, r, s});
  }
  const group = new THREE.Group();
  group.name = 'Existing site scenery';
  group.userData.lamps = layout.items.filter(i => i[0] === 'lamp_column').map(i => i.slice(1, 5));   // for the lights at night
  // Follow the 3D map switch like the rest of the LiDAR model
  group.visible = lidarParts[0] ? lidarParts[0].visible : true;
  scene.add(group);
  lidarParts.push(group);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const box = new THREE.Box3(), lift = new THREE.Matrix4();
  const M = new THREE.Matrix4(), P = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  await Promise.all([...byModel].map(([name, tiles]) => loader.loadAsync(new URL(name + '.glb', BASE).href).then(gltf => {
    gltf.scene.updateMatrixWorld(true);
    const shadow = !NO_SHADOW.has(name) && !(light && name === 'birch_a');
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      if (name === 'timber_pile') { o.material = o.material.clone(); o.material.color.multiplyScalar(.38); } // old, wet and mossy in the photos
      // The container stands across the boundary line, so it is drawn whole instead of being cut off there
      if (name === 'container') o.material.userData.keepWhole = true;
      for (const list of tiles.values()) {
        const inst = new THREE.InstancedMesh(o.geometry, o.material, list.length);
        inst.name = name; if (name === 'stairs') inst.visible = false;   // index.html shows them once it knows whether a boardwalk stands there
        list.forEach((it, i) => {
          const s = Array.isArray(it.s) ? it.s : [it.s, it.s, it.s];
          // sink a little so stems and stones sit in the ground on slopes
          const y = LEVEL[name] ?? heightAt(it.x, it.z) - 0.05 * s[1];
          M.compose(v.set(it.x, y, it.z), q.setFromAxisAngle(up, it.r), sc.set(...s));
          P.multiplyMatrices(M, o.matrixWorld);
          if (SINK.has(name)) {
            // Stones bed into the ground by about a third of their height, below the lowest ground under them, so none look like they float
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const b = box.copy(o.geometry.boundingBox).applyMatrix4(P);
            let g = Infinity;
            for (const [gx, gz] of [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z], [it.x, it.z]]) g = Math.min(g, heightAt(gx, gz));
            P.premultiply(lift.makeTranslation(0, g - 0.33 * (b.max.y - b.min.y) - b.min.y, 0));
          }
          inst.setMatrixAt(i, P);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        inst.castShadow = shadow;
        inst.receiveShadow = true;
        group.add(inst);
      }
    });
  }).catch(err => console.warn('Could not load scenery model', name, err))));

  // The real trees replace the LiDAR blob trees (green spheres on sticks)
  const dropBlobs = () => {
    for (let i = lidarParts.length - 1; i >= 0; i--) {
      const o = lidarParts[i];
      if (o.isInstancedMesh && o !== group && !group.children.includes(o) &&
          (o.geometry.type === 'IcosahedronGeometry' || o.geometry.type === 'CylinderGeometry')) {
        o.removeFromParent(); lidarParts.splice(i, 1);
      }
    }
  };
  dropBlobs(); setTimeout(dropBlobs, 1500); setTimeout(dropBlobs, 5000);

  // Credit line for the free models
  const small = document.querySelector('h1 small');
  if (small && !document.getElementById('sceneryCredits')) {
    small.insertAdjacentHTML('beforeend', ' · <a id="sceneryCredits" href="models/CREDITS.md" target="_blank" rel="noopener" style="color:inherit">model credits</a>');
  }
  return group;
}
