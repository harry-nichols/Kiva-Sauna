// Multiply a GLB's base colour so Poly Haven scans match the photos (e.g. darker, greyer boulders).
// Usage: node tint.mjs file.glb r g b
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [f,r,g,b]=process.argv.slice(2);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const d=await io.read(f);for(const m of d.getRoot().listMaterials())m.setBaseColorFactor([+r,+g,+b,m.getBaseColorFactor()[3]]);
await io.write(f,d);
