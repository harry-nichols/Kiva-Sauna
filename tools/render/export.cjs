// Saves the live site's own scene as GLB files for Blender: objects, shed, props and road, plus where everything stands.
// node export.cjs <repo> <work>/exp/<phase> <phase>     phase1 = Pop-up, growth = Growth, phase2 = Vision
// A fourth argument names a request file (see README.md): its phase, layout and lifted roof are used instead of the site's own.
// Needs Playwright, and three and 3d-tiles-renderer in the node_modules folder named by MODULES.
// Nothing from Google's 3D map is loaded: the map token is blanked and other hosts are blocked.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [repo,out,phaseArg,ask]=process.argv.slice(2);const want=ask?JSON.parse(require('fs').readFileSync(ask,'utf8')):null,phase=want?want.phase:phaseArg;const NM=path.resolve(process.env.MODULES||'node_modules')+'/';
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp'};
// Serves the site copy and nothing else: the helper's key is in the folder above, so a path or link that leads out of the copy gets a 404
const root=fs.realpathSync(repo),inside=p=>{try{const f=fs.realpathSync(path.join(root,p));return f.startsWith(root+path.sep)?f:null}catch{return null}};
const srv=http.createServer((q,r)=>{let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}if(p==='/')p='/index.html';
 if(q.method==='POST'){const w=fs.createWriteStream(path.join(out,path.basename(p)));q.pipe(w);w.on('finish',()=>{r.writeHead(200);r.end()});return}
 if(p==='/config.js'){r.writeHead(200,{'content-type':'text/javascript'});return r.end('')}
 if(p.endsWith('_lite.glb'))p=p.replace('_lite','');  // the full-detail people
 const f=inside(p);if(!f){r.writeHead(404);return r.end()}
 fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(0,'localhost',async()=>{   // this computer only, not the network
 const port=srv.address().port,b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage({viewport:{width:1280,height:720}});pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.route('**/*',rt=>{const u=rt.request().url();const m=u.match(/cdn\.jsdelivr\.net\/npm\/([^@\/]+(?:\/[^@\/]+)?)@[^\/]+\/(.*)$/);
  if(m){const f=NM+m[1]+'/'+m[2];return fs.existsSync(f)?rt.fulfill({path:f,contentType:'text/javascript'}):rt.abort()}
  return new URL(u).origin===`http://localhost:${port}`||/^(data|blob):/.test(u)?rt.continue():rt.abort()});
 if(want)await pg.addInitScript(w=>{localStorage.setItem('sauna-site-layout-v5',JSON.stringify({v:2,phase:w.phase,layouts:{[w.phase]:w.layout}}))},want);
 await pg.goto(`http://localhost:${port}/`);await pg.waitForFunction(()=>window.kivaDebug);
 await pg.evaluate(p=>{document.querySelector(`#phases button[data-p="${p}"]`)?.click()},phase);
 if(want?.cutaway)await pg.evaluate(()=>document.getElementById('inside').click());
 await pg.waitForLoadState('networkidle').catch(()=>{});await pg.waitForFunction(()=>{const g=kivaDebug.scene.children.find(o=>o.name==='Existing site scenery');const n=g?g.children.length:0;const ok=n>5&&n===window.__n;window.__n=n;return ok},null,{polling:1500,timeout:60000}).catch(()=>console.log('scenery wait timed out'));
 await pg.evaluate(()=>kivaDebug.renderer.setAnimationLoop(null));
 console.log(await pg.evaluate(async()=>{
  const THREE=await import('three'),{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
  const d=kivaDebug,log=[];d.scene.updateMatrixWorld(true);
  log.push(d.scene.children.map(o=>o.type+':'+(o.name||o.userData.kind||'')+':'+o.children.length).join(' '));
  const ex=new GLTFExporter();
  const save=async(g,n)=>{const buf=await ex.parseAsync(g,{binary:true,onlyVisible:true,maxTextureSize:4096});await fetch('/'+n,{method:'POST',body:buf});log.push(n+' '+(buf.byteLength/1e6).toFixed(1)+'MB')};
  const strip=g=>{const rm=[];g.traverse(o=>{if(o.isLight||o.isPoints||o.isLine||o.isSprite)rm.push(o)});rm.forEach(o=>o.removeFromParent());return g};
  const O=new THREE.Group();d.objects.forEach((o,i)=>{const c=o.clone(true);c.name=o.userData.kind+'__'+i;O.add(c)});await save(strip(O),'objects.glb');
  const site=d.scene.children.find(o=>o.type==='Group'&&Math.abs(o.rotation.y-15.8*Math.PI/180)<1e-4&&!d.objects.includes(o));
  const S=site.clone(true);S.traverse(o=>{if(o.material&&!Array.isArray(o.material)&&!o.name)o.name='p'});await save(strip(S),'shed.glb');
  const dr=d.scene.children.find(o=>o.name==='Existing site scenery'),D=new THREE.Group(),M=new THREE.Matrix4();
  const spread=(from,to)=>from.traverse(o=>{if(!o.isInstancedMesh)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);const m=new THREE.Mesh(o.geometry,o.material);m.name=(o.name||'p')+'__'+i;m.applyMatrix4(M);to.add(m)}});
  spread(dr,D);await save(D,'props.glb');
  const E=new THREE.Group();for(const n of['Woodchip','Shower stones']){const g=d.scene.getObjectByName(n);if(g?.visible)spread(g,E)}await save(E,'edges.glb');  // the logs along the woodchip and the stones under the showers
  const rd=d.scene.children.find(o=>o.type==='Group'&&o.children.some(c=>c.name==='Portway bus lane'));if(rd)await save(rd.clone(true),'road.glb');
  await fetch('/layout.json',{method:'POST',body:JSON.stringify(d.objects.map(o=>[o.userData.kind,...o.position.toArray(),o.rotation.y]))});
  return log.join('\n')}));
 await b.close();srv.close()});
