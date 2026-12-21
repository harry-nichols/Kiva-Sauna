// Simplify every primitive of a glTF to a total triangle budget with meshopt simplifySloppy, keeping UVs.
// Usage: node sloppy.mjs in.glb out.glb <triangles>
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,compactPrimitive} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;
const [inp,out,target]=process.argv.slice(2);const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const d=await io.read(inp);
const T=d.getRoot().listMeshes().reduce((a,mm)=>a+mm.listPrimitives().reduce((b,pp)=>b+pp.getIndices().getCount()/3,0),0);
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){
 const pos=p.getAttribute('POSITION').getArray();const idx=p.getIndices().getArray();
 const want=Math.min(idx.length/3,Math.max(100,Math.floor(+target*(idx.length/3)/T)))*3;
 const [ni,err]=MeshoptSimplifier.simplifySloppy(new Uint32Array(idx),new Float32Array(pos),3,null,want,0.05);
 p.getIndices().setArray(new Uint32Array(ni));compactPrimitive(p);
}
await d.transform(prune());await io.write(out,d);
