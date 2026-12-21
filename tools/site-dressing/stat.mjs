import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {getBounds} from '@gltf-transform/functions';import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
for(const f of process.argv.slice(2)){const d=await io.read(f);let t=0;d.getRoot().listMeshes().forEach(m=>m.listPrimitives().forEach(p=>{const i=p.getIndices();t+=(i?i.getCount():p.getAttribute('POSITION').getCount())/3}));
const b=getBounds(d.getRoot().listScenes()[0]);const s=b.max.map((v,i)=>(v-b.min[i]).toFixed(2));
console.log(f.split('/').pop(),'tris',t,'size',s.join('x'),'min',b.min.map(v=>v.toFixed(2)).join(','),'tex',d.getRoot().listTextures().map(x=>x.getSize()?.join('x')).join(' '))}
