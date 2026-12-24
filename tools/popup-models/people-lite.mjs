// Lighter copies of the people for crowded layouts (the Vision shows 50): each figure is cut to about a third of its
// triangles and keeps its textures. npm run people runs it after people.mjs, which leaves the lighter copies out of people.js.
// Writes person_*_lite.glb and adds the keys person_lite and person_seated_lite to people.js.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplify, meshopt, textureCompress} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {OUT, writeList} from './kit.mjs';

const RATIO = .33;
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const PEOPLE = (await import(pathToFileURL(`${OUT}/people.js`).href)).PEOPLE.filter(p => !p.key.endsWith('_lite'));
const tris = d => { let t = 0; for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; return t; };
const lite = [];
for (const [key, n] of [['person', 'Person, lighter'], ['person_seated', 'Person, seated, lighter']]) {
  const p = PEOPLE.find(x => x.key === key), files = [];
  for (const f of p.files) {
    const doc = await io.read(`${OUT}/${f}`), before = tris(doc);
    await doc.transform(weld(), simplify({simplifier: MeshoptSimplifier, ratio: RATIO, error: .01}), textureCompress({encoder: sharp, resize: [512, 512]}), meshopt({encoder: MeshoptEncoder, level: 'medium'}));
    const name = f.replace('.glb', '_lite.glb'); await io.write(`${OUT}/${name}`, doc);
    files.push(name); console.log(name, before, '->', tris(doc), 'tris', (fs.statSync(`${OUT}/${name}`).size / 1024).toFixed(0), 'KB');
  }
  lite.push({...p, key: key + '_lite', n, files});
}
writeList('people.js', 'PEOPLE', 'people.mjs', [...PEOPLE, ...lite]);
