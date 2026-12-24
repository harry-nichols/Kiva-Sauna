// The site as it is today, apart from the shed, the ground and what grows: boulders, the Portway gate and fence, the car park lamp, the mural, timber stacks,
// the info board, the container and the steps. Where they stand is in layout.json. Each model is loaded once and drawn as one InstancedMesh per part.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {again, getJson} from '../../load.js?v=2';

const BASE = new URL('./', import.meta.url);
const SINK = new Set(['boulder_01', 'rock_07']);
// Stands level, with its roof where the 2021 LiDAR has it: 12.67 m above sea level, less the 2.59 m box and the model's zero at 12.33 m
const LEVEL = {container: -2.25, stairs: 0};   // the stairs are built at their own heights

export async function dressSite({scene, THREE, heightAt, lidarParts}) {
  const layout = await getJson(new URL('layout.json?v=15', BASE)), byModel = {};
  for (const [name, x, z, r, s] of layout.items) (byModel[name] ??= []).push({x, z, r, s: Array.isArray(s) ? s : [s, s, s]});
  const group = new THREE.Group();
  group.name = 'Existing site scenery';
  // For the light at night. streetLamps() expects a post with an arm: a scale of .65 puts the light 6.4 m up, and the shift puts it on the post
  group.userData.lamps = layout.items.filter(i => i[0] === 'floodlight_post').map(([, x, z]) => [x - 1.45 * .65, z, 0, .65]);
  // Follow the 3D map switch like the rest of the LiDAR model
  group.visible = lidarParts[0] ? lidarParts[0].visible : true;
  scene.add(group);
  lidarParts.push(group);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const box = new THREE.Box3(), lift = new THREE.Matrix4();
  const M = new THREE.Matrix4(), P = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  await Promise.all(Object.entries(byModel).map(([name, list]) => again(() => loader.loadAsync(new URL(name + '.glb', BASE).href)).then(gltf => {
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      if (name === 'timber_pile') { o.material = o.material.clone(); o.material.color.multiplyScalar(.38); } // old, wet and mossy in the photos
      // The container stands across the boundary line, so it is drawn whole instead of being cut off there
      if (name === 'container') o.material.userData.keepWhole = true;
      const inst = new THREE.InstancedMesh(o.geometry, o.material, list.length);
      inst.name = name;
      list.forEach((it, i) => {
        // sink a little so stems and stones sit in the ground on slopes
        const y = LEVEL[name] ?? heightAt(it.x, it.z) - 0.05 * it.s[1];
        M.compose(v.set(it.x, y, it.z), q.setFromAxisAngle(up, it.r), sc.set(...it.s));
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
      inst.castShadow = inst.receiveShadow = true;
      group.add(inst);
    });
  }).catch(err => console.warn('Could not load scenery model', name, err))));

  return group;
}
