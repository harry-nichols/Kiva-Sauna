// Pop-up element models (GLB, meshopt-compressed) for the Add library.
// The models are built from real-world dimensions by tools/popup-models (npm run models in tools/).
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

import {again, getTexture} from '../../load.js?v=2';
import {WEAK} from '../realism/detail.js?v=2';
import {weather, standingPlant} from '../realism/realism.js?v=40';
import {lamp} from '../realism/daylight.js?v=28';
import {POPUP_MODELS as KIT} from './manifest.js?v=49';
import {PEOPLE} from './people.js?v=34';
export const POPUP_MODELS = [...KIT, ...PEOPLE];

const BASE = new URL('./', import.meta.url), V = '?v=43'; // raise with the ?v= on this file in index.html

// Photoreal models (tools/popup-models/real.mjs) name their materials skin_*. Each skin is a small scanned texture
// (models/popup/tex, CC0) shared by every model that uses it, so it downloads once. UVs in the GLBs are metres / UV_SPAN.
const UV_SPAN = 4, SKINS = {
  skin_oak: {tex: 'oak', tile: 1.2, bump: 1}, skin_lining: {tex: 'oak', tile: 1.2, bump: .6}, skin_paint: {tex: 'metal', tile: 1, bump: .7},
  skin_timber: {tex: 'oak', tile: 1.2, bump: 1.4}, skin_furn: {tex: 'oak', tile: 1.2, bump: 1}, skin_stain: {tex: 'oak', tile: 1.2, bump: 1}, skin_galv: {tex: 'metal', tile: .8, bump: .5},
  skin_bark: {tex: 'oak', tile: .6, bump: 2.5}, skin_endgrain: {tex: 'oak', tile: .6, bump: .4},
  skin_linen: {tex: 'weave', tile: .1, bump: .5}, skin_canvas: {tex: 'weave', tile: .08, bump: .5}, skin_cloth: {tex: 'weave', tile: .04, bump: .35}, skin_jute: {tex: 'weave', tile: .3, bump: 1}, skin_jute2: {tex: 'weave', tile: .3, bump: 1},
};
const maps = {}, sheets = {};
function skin(m, THREE) {
  if (m.vertexColors && !m.userData.skinned) { m.userData.skinned = true; m.color.multiplyScalar(1.3); }   // baked shading is stored / 1.3
  const k = SKINS[m.name.split('.')[0]]; if (!k || m.map) return;
  const get = (f, srgb) => maps[f + k.tile] ??= (() => {
    // One picture in memory for every tile size it is used at. The list of them is kept beside the picture: three.js copies what a texture holds the slow way
    const {first, sizes} = sheets[f] ??= {sizes: [], first: getTexture(new URL(`tex/${f}.webp${V}`, BASE).href, () => sheets[f].sizes.forEach(t => { t.needsUpdate = true; }))};
    const t = first.clone(); if (!first.image) t.version = 0;   // nothing to send to the graphics card yet
    sizes.push(t);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(UV_SPAN / k.tile); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t; })();
  m.map = get(k.tex + '-col', true); m.normalMap = get(k.tex + '-nrm', false); m.normalScale.setScalar(k.bump); m.needsUpdate = true;
}

// Adds every model to LIB (replacing the simple box versions that share a key) and loads the GLBs.
// Objects placed before a GLB arrives show the old shape, or a faint box, and swap over when it loads.
export function registerPopupModels(LIB, THREE, onLoaded = () => {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const ghost = new THREE.MeshStandardMaterial({color: 0xb58a5c, transparent: true, opacity: .35});
  // Each file is loaded and kept once: on slower phones the full and the lighter people are the same files
  const models = {}, model = file => models[file] ??= again(() => loader.loadAsync(new URL(file + V, BASE).href)).then(({scene}) => {
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material; o.castShadow = o.receiveShadow = true; skin(m, THREE);
      if (!m.name.startsWith('glow')) weather(m); else if (!m.userData.lamp) lamp(m, m.name.startsWith('glow_in') ? .45 : .06); });   // glow_in... are lamps indoors, half lit by day
    return scene;
  }).catch(err => { delete models[file]; throw err; });
  for (const m of POPUP_MODELS) {
    // Some items (people, cars) have several models or paint colours. make(n) takes them in turn, so a phase looks the same every time it is shown
    const old = LIB[m.key], files = m.files ?? [m.file], tmpl = files.map(() => null), waiting = files.map(() => []), paints = [];
    const dress = (o, n) => {
      if (!m.variants) return o;
      const i = n % m.variants.length;
      o.traverse(c => { if (c.isMesh && c.material.name === 'paint') {
        if (!paints[i]) { paints[i] = c.material.clone(); paints[i].color.set(m.variants[i].color); if (paints[i].vertexColors) paints[i].color.multiplyScalar(1.3); paints[i].userData.weathered = false; weather(paints[i]); }
        c.material = paints[i];
      } });
      return o;
    };
    let shape = null;   // what stands in for the model until it is here, the same one for every copy
    const standIn = () => { if (old) return old.make(); const b = new THREE.Mesh(new THREE.BoxGeometry(...m.size), ghost); b.position.y = m.size[1] / 2; return b; };
    LIB[m.key] = {n: m.n, s: m.s, spec: m.spec, glb: true, make(n = 0) {
      const g = new THREE.Group(), f = n % files.length;
      if (tmpl[f]) g.add(dress(tmpl[f].clone(true), n));
      else { load(f); const b = (shape ??= standIn()).clone(); b.userData.placeholder = true; g.add(b); waiting[f].push([g, n]); }
      return g;
    }};
    // Each file is fetched the first time a copy of it is placed, so a phase only downloads what stands in it. After a failure the next copy placed asks again
    const asked = files.map(() => false);
    const load = f => { if (asked[f]) return; asked[f] = true; const file = WEAK && /^person_(sit_)?[a-h]\.glb$/.test(files[f]) ? files[f].replace('.glb', '_lite.glb') : files[f]; model(file).then(t => {
      tmpl[f] = t;
      if (m.key === 'planter') { const p = standingPlant('shrub', .75, 1.15); p.position.y = .43; t.add(p); }
      for (const [g, n] of waiting[f].splice(0)) { g.children.filter(c => c.userData.placeholder).forEach(c => g.remove(c)); g.add(dress(t.clone(true), n)); }
      onLoaded(m.key);
    }).catch(err => { asked[f] = false; console.warn('Could not load', file, err); }); };
  }
}
