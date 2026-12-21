// Lighter copies of the people for crowded layouts (the Vision shows 50): each figure is cut to about a third of its
// triangles and keeps its textures. Run after people.mjs:  node people-lite.mjs ../../models/popup
// Writes person_*_lite.glb and adds the keys person_lite and person_seated_lite to people.js.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplify, meshopt, textureCompress} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';

const OUT = process.argv[2] || '../../models/popup', RATIO = +(process.argv[3] || .33);
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const src = fs.readFileSync(`${OUT}/people.js`, 'utf8'), PEOPLE = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1)).filter(p => !p.key.endsWith('_lite'));
const tris = d => { let t = 0; for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; return t; };
const lite = [];
for (const [key, n] of [['person', 'Person, lighter'], ['person_seated', 'Person, seated, lighter']]) {
  const p = PEOPLE.find(x => x.key === key), files = []; let most = 0, kb = 0;
  for (const f of p.files) {
    const doc = await io.read(`${OUT}/${f}`), before = tris(doc);
    await doc.transform(weld(), simplify({simplifier: MeshoptSimplifier, ratio: RATIO, error: .01}), textureCompress({encoder: sharp, resize: [512, 512]}), meshopt({encoder: MeshoptEncoder, level: 'medium'}));
    const name = f.replace('.glb', '_lite.glb'); await io.write(`${OUT}/${name}`, doc);
    const after = tris(doc), size = fs.statSync(`${OUT}/${name}`).size / 1024; most = Math.max(most, after); kb += size; files.push(name);
    console.log(name, before, '->', after, 'tris', size.toFixed(0), 'KB');
  }
  lite.push({...p, key: key + '_lite', n, spec: p.spec + '. The same figures with about a third of the detail, for layouts with many people.', files, replaces: null, tris: most, kb: +kb.toFixed(1)});
}
fs.writeFileSync(`${OUT}/people.js`, src.slice(0, src.indexOf('[')) + JSON.stringify([...PEOPLE, ...lite], null, 1) + ';\n');
