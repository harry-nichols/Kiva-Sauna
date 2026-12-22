// Cuts a scenery model to about a quarter of its triangles where that can't be seen (the 42 boulders). Run with tools/popup-models' packages installed:
//   node lighten.mjs in.glb out.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplify, meshopt} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';

await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const [, , from, to] = process.argv, doc = await io.read(from);
const tris = () => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0), before = tris();
await doc.transform(weld(), simplify({simplifier: MeshoptSimplifier, ratio: .25, error: .012}), meshopt({encoder: MeshoptEncoder, level: 'medium'}));
await io.write(to, doc);
console.log(before, '->', tris(), 'triangles');
