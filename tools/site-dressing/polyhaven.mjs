// Fetches the Poly Haven (CC0) models of the existing site, 1k glTF, and packs them for phones: far fewer triangles, 512 px WebP pictures, meshopt.
//   npm run polyhaven      in tools/, after npm ci. Uses curl, because Poly Haven turns some other programs away
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {compactPrimitive, meshopt, prune, simplify, textureCompress, weld} from '@gltf-transform/functions';
import {MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';

// How many triangles it is cut to roughly, how much of that a second and more careful cut keeps, and a tint that makes the scan match the photos
const MODELS = {boulder_01: {triangles: 4000, keep: .25, tint: [.42, .42, .45]}, rock_07: {triangles: 2500, tint: [.4, .4, .43]}};
const here = new URL('.', import.meta.url).pathname, get = (url, file) => execFileSync('curl', ['-sSf', '--create-dirs', '-o', file, url]);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder});

for (const [name, {triangles, keep, tint}] of Object.entries(MODELS)) {
  const folder = path.join(here, 'dl', name); get(`https://api.polyhaven.com/files/${name}`, `${folder}/files.json`);
  const {url, include = {}} = JSON.parse(fs.readFileSync(`${folder}/files.json`)).gltf['1k'].gltf, model = `${folder}/model.gltf`; get(url, model);
  for (const [place, file] of Object.entries(include)) get(file.url, path.join(folder, path.normalize('/' + place)));   // never outside the folder
  const doc = await io.read(model), parts = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()), count = () => parts.reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  await doc.transform(weld()); const all = count();
  for (const p of parts) {
    const from = p.getIndices(), share = Math.max(100, Math.floor(triangles * from.getCount() / 3 / all)) * 3;
    from.setArray(MeshoptSimplifier.simplifySloppy(new Uint32Array(from.getArray()), new Float32Array(p.getAttribute('POSITION').getArray()), 3, null, Math.min(from.getCount(), share), .05)[0]); compactPrimitive(p);
  }
  if (keep) await doc.transform(weld(), simplify({simplifier: MeshoptSimplifier, ratio: keep, error: .012}));
  if (tint) for (const m of doc.getRoot().listMaterials()) m.setBaseColorFactor([...tint, m.getBaseColorFactor()[3]]);
  await doc.transform(prune(), textureCompress({encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80}), meshopt({encoder: MeshoptEncoder, level: 'medium'}));
  const file = path.join(process.env.OUT || `${here}../../models/site`, `${name}.glb`); await io.write(file, doc);
  console.log(name, all, '->', count(), 'triangles', (fs.statSync(file).size / 1024).toFixed(0), 'KB');
}
