// The 3D scene: it draws the site, puts the phases on it and answers the buttons in index.html, which it finds by their ids.
import * as THREE from 'three';
import {getJson} from './load.js?v=2';
import {isTap,shows,watchPresses} from './tap.js?v=2';
import {calm,forPicture,onEscape} from './panels.js?v=3';
import {initAdd} from './add.js?v=4';
import {onOtherTab} from './store.js?v=1';
import {initLayouts,thing} from './layouts.js?v=3';
import {DEFAULTS,EXTRAS,CHIP,LOGS} from './design.js?v=1';
import {SHED,VERANDA,DOORWAY,TOILET,TOILET_DOOR,PORTWAY,ROAD,SITE_LL,BOUNDARY} from './place.js?v=1';
import {initLabels} from './labels.js?v=27';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {registerPopupModels} from './models/popup/library.js?v=62';
import {fitSupports,dropSupports} from './models/popup/supports.js?v=4';
import {setupLook,groundMaterial,dressShed,showMural,roadMaterial,plantSite,surroundings,weather,standingPlant,wildClump} from './models/realism/realism.js?v=42';
import {createDaylight,unlit,lamp} from './models/realism/daylight.js?v=30';
import {picture,random} from './models/draw.js?v=1';
import {createDrawer,createPacer,shouldDraw,wake,onDetail,detail,drawn,joinParts,WEAK,LIGHT} from './models/realism/detail.js?v=2';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {openShed} from './models/site/shed-inside.js?v=14';
import {solarRoof} from './models/site/solar.js?v=2';
import {registerScreens} from './noise/screens.js?v=34';
import * as features from './features/features.js?v=27';
import {createStick} from './stick/stick.js?v=2';

const $=id=>document.getElementById(id);
const view=$('view');
// No alpha channel in the canvas: soft plant edges would otherwise let the page colour show through as pale outlines
const glCanvas=document.createElement('canvas'),antialias=!WEAK||matchMedia('(pointer: coarse)').matches;// phones smooth edges almost for free, slow computers don't
const renderer=new THREE.WebGLRenderer({canvas:glCanvas,context:glCanvas.getContext('webgl2',{alpha:false,antialias,depth:true,stencil:false})??undefined,antialias});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
view.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(55,1,0.1,4000);
camera.position.set(-45,40,55);
const hemi=new THREE.HemisphereLight(0xdfeaf2,0x4a5a3a,1.4);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1.6);
sun.position.set(-40,70,30);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:250});
scene.add(sun);
// Tone mapping and shadows, then the sun, sky and lamps for the chosen time of day (models/realism)
setupLook({renderer,sun});
const day=createDaylight({renderer,scene,sun,hemi,heightAt:(x,z)=>heightAt(x,z)});

/* ---- Site data. Local metres: x = east, z = south, y = up. Origin = shed centre. ---- */
const SITE={w:120,d:170};
let heightAt=()=>0;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(SITE.w,SITE.d,1,1),new THREE.MeshStandardMaterial({color:0x6f8a4e,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.name='ground';
scene.add(ground);

// The lie of the land, from the Environment Agency's LiDAR (tools/realism)
getJson('terrain.json').then(t=>{
 const g=new THREE.PlaneGeometry(t.w,t.d,t.nx-1,t.nz-1);ground.position.set(t.ox,0,t.oz);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,t.h[i]-t.base);
 g.computeVertexNormals();
 ground.geometry.dispose();ground.geometry=g;
 // Tarmac, slab, grass, moss, leaf litter and puddles where the LiDAR surveys show them
 groundMaterial(t).then(m=>{ground.material=m}).catch(e=>console.warn('Ground textures did not load',e));
 heightAt=(x,z)=>{
  x-=t.ox;z-=t.oz;const fx=(x+t.w/2)/t.w*(t.nx-1),fz=(z+t.d/2)/t.d*(t.nz-1);
  const i=Math.max(0,Math.min(t.nx-2,Math.floor(fx))),j=Math.max(0,Math.min(t.nz-2,Math.floor(fz)));
  const u=Math.min(1,Math.max(0,fx-i)),v=Math.min(1,Math.max(0,fz-j));
  const H=(a,b)=>t.h[b*t.nx+a]-t.base;
  return (H(i,j)*(1-u)+H(i+1,j)*u)*(1-v)+(H(i,j+1)*(1-u)+H(i+1,j+1)*u)*v;
 };
 buildSlab();settleAll();buildChip();
 buildSurfaces();buildFence();
 // Site sound: what you would hear from where the camera is (sound/)
 import('./sound/sound.js?v=6').then(m=>m.initSound({camera,objects,day,heightAt,shed:SHED,shedAngle:site.rotation.y,noise:()=>noise,roofOn:()=>!$('inside').classList.contains('on')})).catch(e=>console.warn('Sound did not load',e));
 // Road noise heatmap and before/after panel
 import('./noise/noise.js?v=19').then(m=>m.initNoise({THREE,scene,LIB,objects,heightAt,shed:SHED,shedAngle:site.rotation.y,lidarParts,add,remove:discard,settle,select,persist})).then(n=>{noise=n}).catch(e=>console.warn('Noise layer did not load',e));
 // Where trees and shrubs already grow, then the wildlife heatmap with its stop lines, key areas and panel
 import('./claim/claim.js?v=4').then(m=>m.initClaim({scene,objects,terrain:t,heightAt,inside:insideSite,wake})).then(c=>{claim=window.kivaClaim=c;info();$('growbtn').disabled=false;$('growbtn').onclick=()=>{c.show(!c.on);$('growbtn').classList.toggle('on',c.on);$('growbtn').setAttribute('aria-pressed',c.on)}}).catch(e=>console.warn('The map of existing trees did not load',e));
 import('./wildlife/wildlife.js?v=10').then(m=>m.initWildlife({THREE,scene,camera,orbit,LIB,objects,heightAt,boundary:BOUNDARY,getTiles:()=>tiles&&photoreal?tiles.group:null,isWalking:()=>walking,near})).catch(e=>console.warn('Wildlife layer did not load',e));
 // Trees, scrub and grass at their surveyed positions (models/realism), then what stands on the site today (models/site)
 surroundings({group:plainOutside,heightAt,boundary:BOUNDARY,planes:outsidePlanes}).catch(e=>console.warn('Surroundings did not load',e));
 plantSite({scene,terrain:t,heightAt,boundary:BOUNDARY,shed:SHED,parts:lidarParts}).then(g=>{plantGroup=g;clearPlants()}).catch(e=>console.warn('Vegetation did not load',e));
 import('./models/site/dressing.js?v=27').then(m=>m.dressSite({scene,THREE,heightAt,lidarParts})).then(g=>day.streetLamps(g.userData.lamps.filter(([x,z])=>insideSite(x,z)))).catch(e=>console.warn('Scenery did not load',e));
}).catch(e=>console.warn('The ground did not load',e));

/* ---- The shed ---- */
const M=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const site=new THREE.Group();site.name='Shed';scene.add(site);
site.rotation.y=THREE.MathUtils.degToRad(SHED.turn);site.position.set(SHED.x,0,SHED.z);
const P=.3,shed=new THREE.Group();site.add(shed);// P = height of the plinth
// The walls from Harry's photos, the roof and the veranda (models/realism), then the open doorway and the inside (models/site)
const {plinth,roofG,lifts,...outside}=dressShed({SHED,VERANDA,P,shed}),inShed=openShed({SHED,DOORWAY,TOILET,P,shed,roofG,...outside});
const cutaway=[...lifts,...inShed.cutaway];// hidden by the Look inside button
const inRoom=spot=>{const v=shed.worldToLocal(spot.clone());return Math.abs(v.x)<SHED.L/2&&Math.abs(v.z)<SHED.W/2&&v.y<P+SHED.eave};// is this spot inside the shed?
// The Vision's solar panels, on the slope that faces the sun
const solar=solarRoof({SHED,roofG});
// The parking strip, yard slab and path are part of the ground material (outlines in tools/realism/make-ground-masks.py)
const surfaceGroup=new THREE.Group();surfaceGroup.name='Portway';scene.add(surfaceGroup);
// A band along a centre line, from offset a to b metres (positive = east side of the line as you walk north to south)
function band(curve,a,b,yOff,{from=0,to=1,step=1.5}={}){const L=curve.getLength(),n=Math.max(2,Math.ceil(L*(to-from)/step)),across=Math.max(1,Math.ceil(Math.abs(b-a)/1.2));
 const pos=[],idx=[],P=new THREE.Vector3(),T=new THREE.Vector3();
 for(let i=0;i<=n;i++){const u=from+(to-from)*i/n;curve.getPointAt(u,P);curve.getTangentAt(u,T);const nx=-T.z,nz=T.x,l=Math.hypot(nx,nz);
  for(let k=0;k<=across;k++){const o=a+(b-a)*k/across,x=P.x+nx/l*o,z=P.z+nz/l*o;pos.push(x,heightAt(x,z)+yOff,z)}}
 for(let i=0;i<n;i++)for(let k=0;k<across;k++){const r=across+1,q=i*r+k;idx.push(q,q+r,q+1,q+1,q+r,q+r+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const surfMat=(c,r=.95)=>new THREE.MeshStandardMaterial({color:c,roughness:r,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide});
const paint=unlit(new THREE.MeshBasicMaterial({color:0x9c9c96,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide}));
function buildSurfaces(){surfaceGroup.clear();
 const curve=new THREE.CatmullRomCurve3(PORTWAY.map(([x,z])=>new THREE.Vector3(x,0,z)));
 const R=ROAD,half=R.median/2,cw=R.bus+R.lane,Y=.1,add=(g,mat,name)=>{const m=new THREE.Mesh(g,mat);m.receiveShadow=true;if(name)m.name=name;surfaceGroup.add(m)};
 const tarmac=roadMaterial(surfMat(0x3b3e41),0x4b4e52),busRed=roadMaterial(surfMat(0x9c3a30),0x84584f),kerbM=surfMat(0xb8b6ae,.8),verge=surfMat(0x4f6b38),white=paint;
 [-1,1].forEach(sd=>{
  add(band(curve,sd*half,sd*(half+R.lane),Y),tarmac,'Portway traffic lane');
  add(band(curve,sd*(half+R.lane),sd*(half+cw),Y),busRed,'Portway bus lane');
  add(band(curve,sd*(half+cw),sd*(half+cw+R.kerb),Y+.12),kerbM);
  add(band(curve,sd*(half+cw+R.kerb),sd*(half+cw+R.kerb+1.5),Y+.1),verge);
  // lining: edge line by the median, solid line between bus lane and traffic lane, edge line by the kerb
  [[half+.3,.12],[half+R.lane,.25],[half+cw-.3,.12]].forEach(([o,w])=>add(band(curve,sd*o,sd*(o+w),Y+.02),white));
 });
 // raised central reservation with a steel barrier
 add(band(curve,-half,half,Y+.15),kerbM,'Central reservation');
 const bar=band(curve,-.06,.06,Y+.75);add(bar,new THREE.MeshStandardMaterial({color:0x9aa2a8,metalness:.6,roughness:.4,side:THREE.DoubleSide}));
 const P=new THREE.Vector3(),postG=new THREE.BoxGeometry(.1,.7,.1);for(let u=0;u<=1;u+=2/curve.getLength()*1){curve.getPointAt(u,P);const post=new THREE.Mesh(postG,kerbM);post.position.set(P.x,heightAt(P.x,P.z)+Y+.5,P.z);surfaceGroup.add(post)}}
buildSurfaces();
const lidarParts=[ground,site,surfaceGroup];let photoreal=false;

/* ---- Object library (real-world sizes in metres) ---- */
const post=M(0x6b4f35),warm=new THREE.MeshStandardMaterial({color:0xffd27a,emissive:0xffb347,emissiveIntensity:1.5});weather(post);lamp(warm);
const LIB={
 lights:{n:'Festoon pole',s:'3 m',make(){const g=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3,8),post);pole.position.y=1.5;pole.castShadow=pole.receiveShadow=true;g.add(pole);for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),warm);b.position.set(.25+i*.5,2.85-Math.sin(i/4*Math.PI)*.25,0);g.add(b)}return g}},
 wild_meadow:{n:'Meadow grass patch',s:'2 m across',versions:8,make:n=>wildClump('meadow',n)},
 wild_sedge:{n:'Sedge and fern planting',s:'2 m across',versions:8,make:n=>wildClump('sedge',n)},
 wild_dogwood:{n:'Dogwood shrub clump',s:'2 m tall',versions:8,make:n=>wildClump('dogwood',n)},
 wild_bush:{n:'Wild bushes',s:'1 to 2 m tall',versions:8,make:n=>wildClump('bush',n)},
 wild_hazel:{n:'Hazel coppice stool',s:'3 to 4 m tall',versions:8,make:n=>wildClump('hazel',n)},
 tree:{n:'Tree',s:'6 m',make:()=>new THREE.Group().add(standingPlant('birch',6,3.4))},
 marker:{n:'Zone marker',s:'5 × 5 m',make(){const m=new THREE.Mesh(new THREE.PlaneGeometry(5,5),new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:.35,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.05;return new THREE.Group().add(m)}}
};
// The real-size GLB models (models/popup)
let arrived=0;
registerPopupModels(LIB,THREE,()=>{settleAll();liftRoofs();if(sel)info();clearTimeout(arrived);arrived=setTimeout(clearPlants,600)});// the planting gives way to a model's real outline, once the last of a batch is in
// Fences, banks and other noise screens (noise/)
const {closeWalls}=registerScreens(LIB,THREE);
// Each shape is made once and shared by every copy, so that a long visit doesn't fill the memory. Kinds with versions take them in turn
for(const kind of Object.values(LIB))if(!kind.glb){const {make,versions=1}=kind,made=[];kind.make=(n=0)=>(made[n%versions]??=make(n%versions)).clone()}
Object.setPrototypeOf(LIB,null);// a layout can name anything: only what is on this list counts

const objects=[];
// Things switched off in the Features list wait here, out of the scene but still part of the layout. `seq` keeps everything in the order it was added.
const aside=[];let seq=0,noise=null;
// Objects sit on whatever is under them: the ground, a deck or boardwalk, or the shed floor
const PLATFORMS=new Set(['deck','boardwalk']);const platRay=new THREE.Raycaster();
function groundY(o){const x=o.position.x,z=o.position.z,g=heightAt(x,z)+(slabGroup.children.length&&inPoly(x,z,SLAB)?SLAB_UP+.01:0);// on the veranda floor, so a thin rug isn't lost in it
 const under=[plinth,...objects.filter(p=>p!==o&&PLATFORMS.has(p.userData.kind))];under.forEach(u=>u.updateMatrixWorld(true));
 platRay.set(new THREE.Vector3(x,g+6,z),new THREE.Vector3(0,-1,0));platRay.far=7;
 const h=platRay.intersectObjects(under,true).find(i=>i.point.y<g+1.5);return h?Math.max(g,h.point.y):g}
const fit=o=>fitSupports(o,heightAt);// posts or blocks, and steps, down to the ground
const settle=o=>{o.position.y=groundY(o);fit(o)};
function settleAll(){objects.filter(o=>PLATFORMS.has(o.userData.kind)).forEach(settle);objects.filter(o=>!PLATFORMS.has(o.userData.kind)).forEach(settle)}
// The first of a kind in a phase is always the same version of it (which person, which colour of car), and so is the second
const add=(kind,o)=>LIB[kind]&&stand(kind,LIB[kind].make([...objects,...aside].filter(p=>p.userData.kind===kind).length),o);
function stand(kind,g,o={}){
 g.userData={kind,seq:seq++};
 g.position.set(o.x??0,0,o.z??14);g.position.y=heightAt(g.position.x,g.position.z);
 // Only the turn about the upright axis is saved. In three.js's usual order that reads back mirrored past a quarter turn; with Y first it is right all the way round
 g.rotation.reorder('YXZ');g.rotation.y=o.r??0;if(o.s)g.scale.set(...o.s);
 scene.add(g);objects.push(g);settle(g);return g;
}
// Takes something off the site, with its posts and steps, which are made to measure
function remove(o){for(const l of [objects,aside]){const i=l.indexOf(o);if(i>=0)l.splice(i,1)}scene.remove(o);dropSupports(o)}
// The same for good: a label that someone put on it goes too
const discard=o=>{window.kivaLabels?.drop(o);remove(o)};

/* ---- Controls ---- */
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.target.set(0,0,5);orbit.enableDamping=true;orbit.maxPolarAngle=Math.PI*.49;orbit.maxDistance=420;orbit.minDistance=1;orbit.screenSpacePanning=false;orbit.zoomToCursor=true;
// Mouse: left drag turns, right drag pans, wheel zooms. Touch: one finger turns, two zoom and turn, and the joystick (stick/) moves
orbit.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
const stick=createStick();if(stick.on)orbit.touches.TWO=THREE.TOUCH.DOLLY_ROTATE;
const tc=new TransformControls(camera,renderer.domElement);
tc.setSpace('local');tc.showY=false;tc.setTranslationSnap(.1);tc.setRotationSnap(THREE.MathUtils.degToRad(5));
scene.add(tc.getHelper());watchPresses(view,tc);
tc.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;claim?.drag(e.value&&tc.mode!=='rotate');if(!e.value)persist()});
tc.addEventListener('objectChange',()=>{const o=tc.object;if(!o)return;if(tc.mode==='scale')o.scale.clampScalar(...(LIB[o.userData.kind]?[.2,5]:[.001,1000]));if(tc.mode==='translate')settle(o);else fit(o);info()});// your own model may be in other units
let sel=null,claim=null;
function select(o){sel=o;$('sel').hidden=!o;if(!o)return tc.detach();window.kivaLabels?.close();tc.attach(o);$('selname').textContent=LIB[o.userData.kind]?.n||'Your own model';info()}
onEscape(()=>sel&&(select(null),true),true);
function info(){if(!sel)return;const grow=claim?.note(sel)||'';$('onplants').textContent=grow;$('onplants').hidden=!grow;const p=sel.position,b=new THREE.Box3().setFromObject(sel),s=b.getSize(new THREE.Vector3());
 $('info').textContent=`${s.x.toFixed(1)} × ${s.z.toFixed(1)} m, ${s.y.toFixed(1)} m high. ${Math.abs(p.x).toFixed(1)} m ${p.x<0?'west':'east'}, ${Math.abs(p.z).toFixed(1)} m ${p.z<0?'north':'south'} of the shed centre. Facing ${(Math.round(THREE.MathUtils.radToDeg(sel.rotation.y))%360+360)%360}°.`}
const mode=m=>{tc.setMode(m);tc.showY=m!=='translate';if(m==='rotate'){tc.showX=false;tc.showZ=false;tc.showY=true}else{tc.showX=true;tc.showZ=true}
 [['translate','mMove'],['rotate','mRot'],['scale','mScale']].forEach(([a,b])=>$(b).classList.toggle('on',a===m))};
$('mMove').onclick=()=>mode('translate');$('mRot').onclick=()=>mode('rotate');$('mScale').onclick=()=>mode('scale');
$('rot45').onclick=()=>{if(sel){sel.rotation.y+=Math.PI/4;fit(sel);info();persist()}};
$('del').onclick=()=>{if(!sel)return;
 // With the last piece of an optional extra its switch goes off too, or it would come straight back
 const all=placed(),ids=features.owners(phase,all.map(o=>o.userData.kind)),of=o=>o.userData.extra||ids[all.indexOf(o)],id=of(sel),last=id in(extrasIn[phase]||{})&&all.filter(o=>of(o)===id).length===1;
 discard(sel);select(null);if(last)features.reset(phase,[id]);persist()};
$('dup').onclick=async()=>{if(!sel)return;const o=sel,at={x:o.position.x+1.5,z:o.position.z+1.5,r:o.rotation.y,s:o.scale.toArray()};
 select(add(o.userData.kind,at)||stand('custom',(await import('three/addons/utils/SkeletonUtils.js')).clone(o),at));persist()};
// What is added goes to the middle of the view and, in Walk, 4 m ahead. Under the shed's roof it would be out of sight, so then it goes to the yard
function inView(){const t=orbit.target.clone();if(walking)t.sub(camera.position).setY(0).setLength(4).add(camera.position);else if(roofG.visible&&inRoom(t))return;return{x:+t.x.toFixed(1),z:+t.z.toFixed(1)}}
const added=o=>{select(o);mode('translate');persist()};
initAdd({LIB,add:kind=>added(add(kind,inView())),
 // Your own model stays until the page closes, in every phase, and isn't part of the layout
 async own(file){const g=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await file.arrayBuffer(),'')).scene;
  g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});added(stand('custom',g,inView()))}});

// tap to select, double tap ground to walk
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let lastTap=0;
renderer.domElement.addEventListener('pointerup',e=>{
 if(e.labelTap||!isTap(e))return;
 const r=renderer.domElement.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
 ray.setFromCamera(ptr,camera);const first=list=>ray.intersectObjects(list,true).find(h=>shows(h.object));
 let o=first([...objects,site])?.object;while(o&&!objects.includes(o))o=o.parent;// the shed in front of an object hides it from a tap too
 if(o)return select(o);
 const now=performance.now(),g=walking&&now-lastTap<350&&first([ground,site,...footing()]);lastTap=now;
 if(g)walkTo(g.point.x,g.point.z);else select(null)});

/* ---- Views ---- */
let walking=false;const EYE=1.65,FAR_HARD=420;
// Walking follows what is underfoot: the ground, a deck or boardwalk, the doorway ramp and the shed floor
const footing=()=>[plinth,...inShed.floor,...objects.filter(p=>PLATFORMS.has(p.userData.kind))],stepRay=new THREE.Raycaster();
function standY(x,z){const g=heightAt(x,z);stepRay.set(new THREE.Vector3(x,g+1.4,z),new THREE.Vector3(0,-1,0));stepRay.far=1.4;
 const h=stepRay.intersectObjects(footing(),true)[0];return h?Math.max(g,h.point.y):g}
function walkTo(x,z){const d=new THREE.Vector3().subVectors(orbit.target,camera.position);d.y=0;d.normalize();
 camera.position.set(x,standY(x,z)+EYE,z);orbit.target.set(x+d.x*.5,camera.position.y,z+d.z*.5)}
// Walk starts beside the fire pit, looking at the doorway: a spot where nothing stands in any phase
function setView(v){walking=v==='walk';['orbit','walk','top'].forEach(b=>$(b).classList.toggle('on',b===v));
 if(v==='walk'){orbit.minDistance=orbit.maxDistance=.5;orbit.enablePan=false;orbit.maxPolarAngle=Math.PI*.85;orbit.rotateSpeed=-.4;const a=site.localToWorld(new THREE.Vector3(-.5,0,10.5)),b=site.localToWorld(new THREE.Vector3(DOORWAY.x+DOORWAY.w/4,0,0));camera.position.set(a.x,EYE,a.z);orbit.target.set(b.x,EYE,b.z);walkTo(a.x,a.z)}
 else{orbit.minDistance=1;orbit.maxDistance=FAR_HARD;orbit.enablePan=true;orbit.maxPolarAngle=Math.PI*.49;orbit.rotateSpeed=1;
  if(v==='top'){camera.position.set(0,140,0.01);orbit.target.set(0,0,0)}else{camera.position.set(-45,40,55);orbit.target.set(0,0,5)}}
 orbit.update()}
$('inside').onclick=()=>{const open=!$('inside').classList.contains('on');$('inside').classList.toggle('on',open);cutaway.forEach(m=>m.visible=!open&&!m.userData.gone);liftRoofs()};
// Placed buildings with a furnished inside (the Snug) keep their roof in materials named *.roof: the same button lifts those
function liftRoofs(){const open=$('inside').classList.contains('on');objects.forEach(o=>{if(o.userData.kind==='snug')o.traverse(c=>{if(c.isMesh&&c.material.name.includes('.roof'))c.visible=!open})})}
$('orbit').onclick=()=>setView('orbit');$('walk').onclick=()=>setView('walk');$('top').onclick=()=>setView('top');
// The joystick moves too. Keyboard: W A S D or the arrow keys move, Q and E turn, R and F go up and down (in Orbit view). Hold Shift to go faster.
const keys=new Set();
addEventListener('keydown',e=>{if(!forPicture(e))return;const k=e.key.toLowerCase();
 if(['w','a','s','d','q','e','r','f','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){keys.add(k);if(k.startsWith('arrow'))e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
const kv=new THREE.Vector3(),kr=new THREE.Vector3(),kup=new THREE.Vector3(0,1,0);let lastT=performance.now();
function keyMove(){const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;stick.frame(dt);if(!keys.size&&!stick.x&&!stick.y)return;
 const f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+stick.y,r=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick.x;
 const turn=(keys.has('e')?1:0)-(keys.has('q')?1:0),lift=(keys.has('r')?1:0)-(keys.has('f')?1:0);
 const dist=camera.position.distanceTo(orbit.target),fast=keys.has('shift')?3:1;
 const sp=(walking?2.2:Math.max(4,dist*(keys.size?.6:.35)))*fast*dt;// the joystick is slower: a phone shows less of the site at once
 kv.subVectors(orbit.target,camera.position);kv.y=0;kv.normalize();kr.crossVectors(kv,kup);
 const mv=kv.multiplyScalar(f*sp).add(kr.multiplyScalar(r*sp));
 if(walking){const x=camera.position.x+mv.x,z=camera.position.z+mv.z,y=THREE.MathUtils.lerp(camera.position.y,standY(x,z)+EYE,Math.min(1,dt*10)),dy=y-camera.position.y;camera.position.set(x,y,z);orbit.target.x+=mv.x;orbit.target.z+=mv.z;orbit.target.y+=dy}
 else{camera.position.add(mv);orbit.target.add(mv);if(lift){const dy=lift*sp;camera.position.y+=dy;orbit.target.y=Math.max(0,orbit.target.y+dy)}}
 if(turn){const a=-turn*1.4*dt,o=walking?camera.position:orbit.target,p=walking?orbit.target:camera.position;const v=p.clone().sub(o).applyAxisAngle(kup,walking?a:-a);p.copy(o).add(v)}}

/* ---- Staying near the site ----
   Movement is free over the site and ROAM metres around it (WALK metres when walking), and out to FAR metres of zoom.
   Past that a spring eases the view back, whichever way it was moved: drag, pinch, wheel or keys. */
const ROAM=45,WALK=3,FAR=330;
const nearSite=new THREE.Vector3();let leashT=performance.now();
function siteDistance(x,z){if(insideSite(x,z))return 0;let best=1e9;
 BOUNDARY.forEach(([a,b],i)=>{const [c,d]=BOUNDARY[(i+1)%BOUNDARY.length],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v))),px=a+u*t,pz=b+v*t,q=Math.hypot(x-px,z-pz);if(q<best){best=q;nearSite.set(px,0,pz)}});return best}
// The nearest spot to this one that the view may stay on
const near=v=>{const far=siteDistance(v.x,v.z);return far>ROAM?v.sub(nearSite).multiplyScalar(ROAM/far).add(nearSite):v};
function stayNear(){const now=performance.now(),k=1-Math.exp(-6*Math.min(.1,(now-leashT)/1000));leashT=now;
 const p=walking?camera.position:orbit.target,free=walking?WALK:ROAM,far=siteDistance(p.x,p.z);
 if(far>free){const over=far-free,pull=Math.max(over*k,over-60)/far,dx=(nearSite.x-p.x)*pull,dz=(nearSite.z-p.z)*pull;
  camera.position.x+=dx;camera.position.z+=dz;orbit.target.x+=dx;orbit.target.z+=dz}
 if(!walking){const out=camera.position.distanceTo(orbit.target);if(out>FAR)camera.position.sub(orbit.target).multiplyScalar((out-(out-FAR)*k)/out).add(orbit.target)}}

/* ---- The phases: what stands where is worked out in layouts.js, and this part puts it on screen ---- */
let phase='phase1';
// An optional extra standing where EXTRAS puts it isn't part of the saved layout: its switch says it is there (see mind)
const placed=()=>[...objects,...aside].filter(o=>LIB[o.userData.kind]).sort((a,b)=>a.userData.seq-b.userData.seq);
const row=o=>thing({kind:o.userData.kind,x:o.position.x,z:o.position.z,r:o.rotation.y,s:o.scale.toArray()});
const snap=()=>placed().filter(o=>!o.userData.extra).map(row);
function show(k,list){phase=k;document.querySelectorAll('#phases button').forEach(b=>b.classList.toggle('on',b.dataset.p===k));
 select(null);const own=objects.filter(o=>!LIB[o.userData.kind]);[...objects,...aside].forEach(remove);
 for(const o of list)try{add(o.kind,o)}catch(e){console.warn('Could not place',o,e)}
 for(const o of own){scene.add(o);objects.push(o)}
 features.recount();sortOut();settleAll();dressPhase()}
const KEY='sauna-site-layout-v5',plans=initLayouts({design:DEFAULTS,known:kind=>!!LIB[kind],newer:features.asNow,screen:{phase:()=>phase,list:snap,show},offer,
 save(text){try{localStorage.setItem(KEY,text)}catch(e){}dispatchEvent(new Event('kiva-change'))},history:()=>getJson('./tools/layout/history.json?v=3'),wait:!!window.KIVA_CLOUD?.projectId});
const setPhase=plans.go;
function persist(){mind();clearPlants();features.recount();plans.changed()}// after every change on screen
function dressPhase(){buildChip();clearPlants();showMural(!!features.DRAWN[phase]?.includes('mural')&&features.isOn(phase,'mural'));inShed.setPhase(phase,!!features.DRAWN[phase]?.includes('floor')&&features.isOn(phase,'floor'));solar.show(features.DRAWN[phase]?.includes('solar')&&features.isOn(phase,'solar'));liftRoofs()}
/* ---- The Features list (features/): put switched-off things aside, bring switched-on ones back, and add the extras that are on ---- */
const extrasIn={phase1:EXTRAS};// which phases have optional extras
function sortOut(){const real=placed().filter(o=>!o.userData.extra),ids=features.owners(phase,real.map(o=>o.userData.kind)),of=new Map(real.map((o,i)=>[o,ids[i]]));let n=0;
 for(const o of placed()){const on=features.isOn(phase,o.userData.extra||of.get(o)),from=on?aside:objects,i=from.indexOf(o);if(i<0)continue;
  from.splice(i,1);if(on){objects.push(o);scene.add(o)}else{if(sel===o)select(null);aside.push(o);scene.remove(o)}n++}
 const EX=extrasIn[phase]||{};for(const k in EX)if(features.isOn(phase,k)&&!ids.includes(k)&&!placed().some(o=>o.userData.extra===k))for(const [kind,x,z,r=0] of EX[k]){const o=add(kind,{x,z,r});if(o){o.userData.extra=k;o.userData.home=[x,z,r];n++}}
 return n}
// An extra that was moved, copied, resized or partly deleted becomes an ordinary part of the layout, so it is saved with it
function mind(){const real=placed().filter(o=>!o.userData.extra),ids=features.owners(phase,real.map(o=>o.userData.kind));
 const EX=extrasIn[phase]||{};for(const k in EX){const own=placed().filter(o=>o.userData.extra===k);if(!own.length)continue;
  const same=own.length===EX[k].length&&!ids.includes(k)&&own.every(({position:p,rotation:r,scale:s,userData:{home:h}})=>Math.abs(p.x-h[0])<.02&&Math.abs(p.z-h[1])<.02&&Math.abs(r.y-h[2])<.005&&s.toArray().every(n=>Math.abs(n-1)<.002));
  if(!same)own.forEach(o=>{delete o.userData.extra})}}
features.connect({name:k=>LIB[k]?.n||k,layout:k=>(k===phase&&placed().length?snap():plans.list(k)).map(o=>o.kind),
 // Everything an item had was deleted by hand: put back what the site's design has
 restore(k,id){if(k!==phase)return;const pick=l=>{const ids=features.owners(k,l.map(o=>o.kind));return l.filter((o,i)=>ids[i]===id)},own=pick(plans.site(k));
  (own.length?own:pick(plans.design(k))).forEach(o=>add(o.kind,o));settleAll();persist()}});
let sorting=false;addEventListener('kiva-features',()=>{if(sorting)return;sorting=true;try{if(sortOut())settleAll();dressPhase()}finally{sorting=false}});
/* ---- Woodchip ground for the pop-up phases, the veranda floor, and clearing: no grass or undergrowth pokes through woodchip or pop-up objects ---- */
const chipTex=picture(512,512,g=>{g.fillStyle='#8a6a45';g.fillRect(0,0,512,512);const rnd=random(7),cols=['#a07a4c','#b89263','#7a5a38','#c9a877','#93703f','#6b4d2e','#ad8a5a','#d2b488'];
 for(let i=0;i<5200;i++){const x=rnd()*512,y=rnd()*512,w=5+rnd()*11,h=2+rnd()*4,a=rnd()*Math.PI;g.fillStyle=cols[Math.floor(rnd()*cols.length)];
  for(const dx of[-512,0,512])for(const dy of[-512,0,512]){if(x+dx<-20||x+dx>532||y+dy<-20||y+dy>532)continue;g.save();g.translate(x+dx,y+dy);g.rotate(a);g.globalAlpha=.55+rnd()*.45;g.fillRect(-w/2,-h/2,w,h);g.restore()}}});
const chipMat=new THREE.MeshStandardMaterial({map:chipTex,color:0xc9bba8,roughness:1,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
const chipGroup=new THREE.Group();chipGroup.name='Woodchip';scene.add(chipGroup);lidarParts.push(chipGroup);
const inPoly=(x,z,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// A grid laid on the terrain inside the outlines; it thins out over the last metre so the edge is soft and a little uneven
function drape(polys,mat,lift){
 const all=polys.flat(),xs=all.map(p=>p[0]),zs=all.map(p=>p[1]),x0=Math.min(...xs)-1,z0=Math.min(...zs)-1,S=.5,nx=Math.ceil((Math.max(...xs)+1-x0)/S),nz=Math.ceil((Math.max(...zs)+1-z0)/S);
 const into=(x,z,poly)=>{let d=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i],ex=b[0]-a[0],ez=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/(ex*ex+ez*ez)));d=Math.min(d,Math.hypot(x-a[0]-t*ex,z-a[1]-t*ez))}return inPoly(x,z,poly)?d:-d};
 const edge=(x,z)=>Math.max(...polys.map(p=>into(x,z,p)));
 const A=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*S,z=z0+j*S;A.push(Math.max(0,Math.min(1,(edge(x,z)+.25*Math.sin(x*2.3+z*1.1)+.2*Math.sin(z*3.1-x*1.7))/.7+.35)))}
 const pos=[],uv=[],col=[],P=(i,j)=>{const x=x0+i*S,z=z0+j*S;pos.push(x,heightAt(x,z)+lift,z);uv.push(x/2.6,z/2.6);col.push(1,1,1,A[j*(nx+1)+i])};
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){if(!(A[j*(nx+1)+i]||A[j*(nx+1)+i+1]||A[(j+1)*(nx+1)+i]||A[(j+1)*(nx+1)+i+1]))continue;P(i,j);P(i,j+1);P(i+1,j);P(i+1,j);P(i,j+1);P(i+1,j+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.raycast=()=>{};return m}
const chipNow=()=>features.isOn(phase,'woodchip')&&CHIP[phase]||[];// the outlines of its woodchip
// A bed of loose stones under each shower, so nobody stands in mud. It follows the shower when that is moved
const stoneTex=picture(256,256,g=>{g.fillStyle='#6d685f';g.fillRect(0,0,256,256);const rnd=random(5);
 for(let i=0;i<900;i++){const x=rnd()*256,y=rnd()*256,w=4+rnd()*7,h=w*(.6+rnd()*.35),a=rnd()*6.28,k=120+rnd()*95|0;for(const dx of[-256,0,256])for(const dy of[-256,0,256]){g.fillStyle='rgba(40,36,30,.5)';g.beginPath();g.ellipse(x+dx+1,y+dy+1.5,w,h,a,0,7);g.fill();g.fillStyle=`rgb(${k},${k-5},${k-14})`;g.beginPath();g.ellipse(x+dx,y+dy,w,h,a,0,7);g.fill()}}},1.7,1.7);
chipTex.anisotropy=stoneTex.anisotropy=4;
const stoneMat=new THREE.MeshStandardMaterial({map:stoneTex,color:0xb3aa9b,roughness:1,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const stoneGroup=new THREE.Group();stoneGroup.name='Shower stones';scene.add(stoneGroup);lidarParts.push(stoneGroup);let stonesAt='';
function buildStones(){const spots=objects.filter(o=>/^(bucket_)?shower(_hot)?$/.test(o.userData.kind)).map(o=>[o.position.x,o.position.z]),now=spots.join();if(now===stonesAt)return;stonesAt=now;
 stoneGroup.children.forEach(m=>m.geometry.dispose());stoneGroup.clear();if(!spots.length)return;
 const m=drape(spots.map(([x,z])=>Array.from({length:12},(_,i)=>[x+1.1*Math.cos(i*Math.PI/6),z+1.1*Math.sin(i*Math.PI/6)])),stoneMat,.045);m.renderOrder=2;stoneGroup.add(m)}
function buildChip(){stonesAt='';buildStones();chipGroup.children.forEach(m=>m.geometry.dispose());chipGroup.clear();const polys=chipNow();if(!polys.length)return;
 const m=drape(polys,chipMat,.035);m.renderOrder=1;chipGroup.add(m);buildLogs()}
// Lengths of cut trunk between each pair of points, a little thicker at one end
const logGeo=new THREE.CylinderGeometry(.075,.095,1,9);logGeo.rotateZ(Math.PI/2);const logMat=new THREE.MeshStandardMaterial({color:0x7c6248,roughness:1});weather(logMat);
function buildLogs(){const ends=(LOGS[phase]||[]).flatMap(l=>l.slice(1).map((b,i)=>[l[i],b]));if(!ends.length)return;
 const im=new THREE.InstancedMesh(logGeo,logMat,ends.length),X=new THREE.Vector3(1,0,0),m=new THREE.Matrix4(),q=new THREE.Quaternion(),a=new THREE.Vector3(),b=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();
 ends.forEach(([p,r],i)=>{const k=.9+.3*Math.abs(Math.sin(i*2.7));a.set(p[0],heightAt(...p),p[1]);b.set(r[0],heightAt(...r),r[1]);s.subVectors(b,a);const len=s.length();q.setFromUnitVectors(X,s.normalize());
  im.setMatrixAt(i,m.compose(a.add(b).multiplyScalar(.5).setY(a.y+.07*k),q,s.set(len-.04,k,k)));im.setColorAt(i,c.setScalar(.8+.35*Math.abs(Math.sin(i*4.1))))});
 im.name='Path edge logs';im.castShadow=im.receiveShadow=true;im.raycast=()=>{};chipGroup.add(im)}
/* ---- The veranda floor in every phase: bare worn concrete level with the yard, as in Harry's photos and his note of 21 Dec 2026 ---- */
const SLAB=[[-SHED.L/2-VERANDA.west-.6,SHED.W/2-.6],[SHED.L/2+.4,SHED.W/2-.6],[SHED.L/2+.4,SHED.W/2+VERANDA.depth+.45],[-SHED.L/2-VERANDA.west-.6,SHED.W/2+VERANDA.depth+.45]].map(([x,z])=>{const c=Math.cos(site.rotation.y),s=Math.sin(site.rotation.y);return[SHED.x+x*c+z*s,SHED.z-x*s+z*c]});
const SLAB_UP=.02;
const slabTex=picture(1024,1024,g=>{g.fillStyle='#8f897d';g.fillRect(0,0,1024,1024);const rnd=random(11);
 // everything is drawn at its wrapped copies too, so the repeat has no seams
 const wrap=(x,y,r,f)=>{for(const dx of[-1024,0,1024])for(const dy of[-1024,0,1024])if(x+dx>-r&&x+dx<1024+r&&y+dy>-r&&y+dy<1024+r)f(x+dx,y+dy)};
 for(let i=0;i<150;i++){const r=40+rnd()*170,k=rnd()<.5?'176,168,152':'84,76,64',a=.1+rnd()*.16;wrap(rnd()*1024,rnd()*1024,r,(x,y)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${k},${a})`);q.addColorStop(1,`rgba(${k},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)})}
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.55?'58,53,46':'206,200,186'},${rnd()*.4})`;const w=1+rnd()*3;g.fillRect(rnd()*1024,rnd()*1024,w,1+rnd()*3)}});
const slabMat=new THREE.MeshStandardMaterial({map:slabTex,color:0xb5b0a6,roughness:.88,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
const slabGroup=new THREE.Group();slabGroup.name='Veranda floor';scene.add(slabGroup);lidarParts.push(slabGroup);
function buildSlab(){slabGroup.children.forEach(m=>m.geometry.dispose());slabGroup.clear();slabGroup.add(drape([SLAB],slabMat,SLAB_UP))}
// Hide the small plants (not the trees) that stand on woodchip, on the veranda floor or under any placed object; they come back when the object moves away
let plantGroup=null;const plantHome=new WeakMap(),pM=new THREE.Matrix4(),pZero=new THREE.Matrix4().makeScale(0,0,0),pBox=new THREE.Box3();
const RESERVE_VIEW=[[8,-14],[30,-9],[30,29],[9,29],[6,10]];// site metres: east of the shed and saunas, out to the boundary by the railway
// The steps to the car park and the paving that leads to them (tools/site-dressing/make-stairs.mjs). They show in every phase (Harry, 22 Dec 2026)
const STAIRS=[[-15.3,-12.2],[-16.4,-11.9],[-17.9,-14.6],[-21.6,-14.6],[-21.6,-17.7],[-22.6,-20.6],[-21,-20.6],[-19.8,-17.7],[-19.8,-16.5],[-16.7,-16.5]];
// Shrubs (not grass) also stay back here, so the steps show from the car park
const STAIRS_VIEW=[[-19.6,-16.4],[-21.4,-14.4],[-24.4,-15],[-25,-20.5],[-20.4,-20.5]];
// The shipping container (models/site/layout.json) with a little room round it: nothing grows through it, and the leafy screens along the boundary (6 m wide or more) stay back so it can be seen
const CONTAINER=[[-3.6,-1.8],[3.6,-1.8],[3.6,1.8],[-3.6,1.8]].map(([u,v])=>[-15.77+u*Math.cos(.585)+v*Math.sin(.585),-22.15-u*Math.sin(.585)+v*Math.cos(.585)]);
function clearPlants(){buildStones();closeWalls(objects);if(!plantGroup)return;const chip=chipNow(),bare=[CONTAINER,STAIRS,SLAB,...chip],onBare=(x,z)=>bare.some(p=>inPoly(x,z,p)),verge=chip.length?(LOGS[phase]||[]).flat():[],boxes=objects.filter(o=>!o.userData.kind.startsWith('person')).map(o=>{pBox.setFromObject(o);return [pBox.min.x-.1,pBox.max.x+.1,pBox.min.z-.1,pBox.max.z+.1]});
 const first=plantGroup.children[0]&&plantGroup.children[0].material,isTree=im=>im.material===first||im.material.userData.stand;// stand: the young planted trees
 // Vision only: the birch scrub between the saunas and the railway is thinned to one tree in twelve (in leaf, one in four closed the view again), and the wood's edge behind it is kept low, so the wooded hillside of the Old Sneed Park
 // reserve shows from the seating, fire and saunas (Harry, 21 Dec 2026). Current and the pop-up keep every surveyed tree.
 plantGroup.children.forEach(im=>{if(!im.isInstancedMesh||!isTree(im))return;
  if(!plantHome.has(im))plantHome.set(im,im.instanceMatrix.array.slice());const home=plantHome.get(im);
  for(let i=0;i<im.count;i++){const x=home[i*16+12],z=home[i*16+14];
   // young growth (under about 5 m) gives way to woodchip, paths, walls and buildings; tall surveyed trees never do
   const young=home[i*16+5]<5&&(onBare(x,z)||inPoly(x,z,STAIRS_VIEW)||boxes.some(b=>x>b[0]-.6&&x<b[1]+.6&&z>b[2]-.6&&z<b[3]+.6));
   if(young||inPoly(x,z,CONTAINER)||phase==='phase2'&&inPoly(x,z,RESERVE_VIEW)&&Math.floor(Math.abs(x*7.3+z*3.1))%12)im.setMatrixAt(i,pZero);else{pM.fromArray(home,i*16);im.setMatrixAt(i,pM)}}
  im.instanceMatrix.needsUpdate=true});
 plantGroup.children.forEach(im=>{if(!im.isInstancedMesh||isTree(im))return;
  if(!plantHome.has(im))plantHome.set(im,im.instanceMatrix.array.slice());const home=plantHome.get(im);
  for(let i=0;i<im.count;i++){const x=home[i*16+12],z=home[i*16+14];
   // a wide bramble clump goes when its spread, not just its stem, reaches the woodchip or an object
   const w=Math.max(.25,Math.hypot(home[i*16],home[i*16+2])*.36);
   const gone=onBare(x,z)||verge.some(p=>Math.hypot(x-p[0],z-p[1])<1.1)||(im.material.userData.woodEdge&&Math.hypot(x+15.77,z+22.15)<6)||(w>.4&&[[w,0],[-w,0],[0,w],[0,-w]].some(([a,b])=>onBare(x+a,z+b)))||boxes.some(b=>x>b[0]-w&&x<b[1]+w&&z>b[2]-w&&z<b[3]+w);
   if(gone)im.setMatrixAt(i,pZero);else{pM.fromArray(home,i*16);if(phase==='phase2'&&im.material.userData.woodEdge&&inPoly(x,z,RESERVE_VIEW))pM.elements[5]*=.4;im.setMatrixAt(i,pM)}}
  im.instanceMatrix.needsUpdate=true})}
let spots=null;// 360° photo spots, loaded further down: while a picture is showing, the picture changes phase first
$('phases').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(!b)return;const k=b.dataset.p;
 if(spots?.open)return spots.phase(k,()=>setPhase(k));if(k!==phase)setPhase(k)});
dispatchEvent(new Event('kiva-features'));
/* ---- Copy layout, Load layout, and the earlier layout that can be swapped back ---- */
const BACKUP='sauna-site-layout-backup',kept=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
// The switches in the Features list go with a layout, because they say what is standing. In a saved version that was kept as the earlier layout they are with the numbers
const dump=()=>JSON.stringify({...plans.copy(),labels:window.kivaLabels?.get(),features:features.get()});
function restore(txt,all){const d=JSON.parse(txt);plans.load(d,all);if(Array.isArray(d.labels))window.kivaLabels?.set(d.labels);
 const on=d.features||(d.finance&&(d.finance.features||{}));if(on)features.load(on)}
function keepBackup(txt){try{localStorage.setItem(BACKUP,txt);$('earlier').style.display=''}catch(e){}}
const dlg=$('dlg');
$('save').onclick=async()=>{const t=dump();$('dlgT').textContent='Copy layout';$('dlgTxt').value=t;$('dlgGo').style.display='none';$('file').style.display='none';
 try{await navigator.clipboard.writeText(t);$('dlgP').textContent='All four phases are copied to your clipboard. Paste them into a note or email to keep or share them.'}catch(e){$('dlgP').textContent='Select all the text below and copy it to keep these layouts.'}
 dlg.showModal()};
$('load').onclick=()=>{$('dlgT').textContent='Load layout';$('dlgP').textContent='Paste layouts you copied earlier, or pick a saved .json file.';$('dlgTxt').value='';$('dlgGo').style.display='';$('file').style.display='';dlg.showModal()};
$('dlgX').onclick=()=>dlg.close();
$('dlgGo').onclick=()=>{try{const now=dump();restore($('dlgTxt').value);keepBackup(now);dlg.close()}catch(e){$('dlgP').textContent='That text is not a layout from this page.'}};
$('file').onchange=e=>{const f=e.target.files[0];if(f)f.text().then(t=>{$('dlgTxt').value=t})};

$('earlier').onclick=()=>{const says=$('earlier').lastChild;try{const now=dump();restore(kept(BACKUP),true);keepBackup(now);says.textContent='Swap back to the other layout';$('menu').hidePopover?.()}
 catch(e){console.warn('Could not restore the earlier layout',e);says.textContent='The earlier layout can’t be read'}};
// A phase the viewer changed keeps their version. If the site's own layout has moved on since, this offers it; theirs then goes to the backup
function offer(update){const bar=$('newer');bar.hidden=!update;if(!update)return;const {keeps,go,no}=update;
 bar.firstChild.textContent=keeps?'The site’s layout has been updated. Your own changes stay either way.':'You are seeing your own saved version. The site has a newer layout, which would replace it.';
 $('newerGo').textContent=keeps?'Add the updates around my changes':'Replace mine with the new layout';$('newerNo').textContent=keeps?'Leave it as it is':'Keep mine';
 $('newerGo').onclick=()=>{keepBackup(dump());go()};$('newerNo').onclick=no}

// Start where the viewer left off. Every visit opens on the Pop-up, whichever phase was showing last time
const mine=kept(KEY);let unread=false;// true when it could not be read: cloud.js then brings the saved version in instead of saving over it
// The names layouts were kept under on the first two days (21 Dec 2026): the first was one list for the Pop-up, the others are offered as the earlier layout
const oldest=mine?null:kept('sauna-site-layout-v1'),older=mine||kept(BACKUP)?null:['v4','v3','v2'].map(v=>kept('sauna-site-layout-'+v)).find(Boolean);
if(older)keepBackup(older);if(kept(BACKUP))$('earlier').style.display='';
try{plans.open(mine?JSON.parse(mine):oldest?{layouts:{phase1:JSON.parse(oldest).objects}}:null,!kept('sauna-site-one-desk'))}// browsers that were here since 22 Dec 2026, 20:40 have that mark
catch(e){console.warn('The saved layout could not be read. It is kept as the earlier layout',e);if(mine){unread=true;keepBackup(mine)}plans.open()}
onOtherTab(KEY,d=>{if(d)plans.other(d)});

// What cloud.js needs to save layouts and bring them back, and what the picture scripts (tools/render) need to know about the place. Their copy on Harry's Mac can be older than this page, so keep these names
window.kivaLayout={...plans,dump,backup:keepBackup,unread,ground:p=>({shed:SHED,veranda:VERANDA,road:PORTWAY,chip:CHIP[p]||[],thin:p==='phase2'?RESERVE_VIEW:[]})};

/* ---- Photoreal 3D map: Google Photorealistic 3D Tiles via Cesium ion ---- */
const insideSite=(x,z)=>{let c=false;for(let i=0,j=BOUNDARY.length-1;i<BOUNDARY.length;j=i++){const [a,b]=BOUNDARY[i],[d,e]=BOUNDARY[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
// The boundary is not convex, so clipping planes can't trace it. Every clipped material keeps one dummy plane (to get vClipPosition)
// and this shader test does the work: tiles (clipIntersection) drop what is inside, our model drops what is outside.
THREE.ShaderChunk.clipping_planes_pars_fragment+=`
#if NUM_CLIPPING_PLANES > 0
const int KIVA_N=${BOUNDARY.length};
const vec2 KIVA_B[${BOUNDARY.length}]=vec2[${BOUNDARY.length}](${BOUNDARY.map(([x,z])=>`vec2(${x.toFixed(2)},${z.toFixed(2)})`).join(',')});
bool kivaInside(vec2 p){bool c=false;for(int i=0,j=KIVA_N-1;i<KIVA_N;j=i++){vec2 a=KIVA_B[i],b=KIVA_B[j];
 if(((a.y>p.y)!=(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x))c=!c;}return c;}
#endif
`;
THREE.ShaderChunk.clipping_planes_fragment=`
#if NUM_CLIPPING_PLANES > 0
 {vec3 kv=-vClipPosition;vec3 kw=transpose(mat3(viewMatrix))*(kv-viewMatrix[3].xyz);bool kin=kivaInside(kw.xz);
 #if UNION_CLIPPING_PLANES == 0
  if(kin)discard;
 #else
  if(!kin)discard;
 #endif
 }
#endif
`;
// One plane that never cuts anything: it only switches clipping on for the shader test above
const clipPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),1e6)];
renderer.localClippingEnabled=true;
// The 3D map shows only outside the boundary, as context; our own model fills the inside
const outsidePlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),1e6)];
const clipOurs=()=>lidarParts.forEach(part=>part.traverse(o=>[o.material??[]].flat().forEach(m=>{if(!m.userData.keepWhole&&m.clippingPlanes!==clipPlanes){m.clippingPlanes=clipPlanes;m.needsUpdate=true}})));
// The site boundary: a low translucent teal band, fading upwards, with a lime edge on the ground
const outline=new THREE.Group();outline.renderOrder=2;scene.add(outline);
const fenceMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{color:{value:new THREE.Color(0x5ff7ef)}},
 vertexShader:'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
 fragmentShader:'uniform vec3 color; varying float vA; void main(){ gl_FragColor = vec4(color, vA); }'});
const edgeMat=new THREE.LineBasicMaterial({color:0x9be15d,transparent:true,opacity:.95});
function buildFence(){outline.clear();const BAND=2,pts=[];
 BOUNDARY.forEach((a,i)=>{const b=BOUNDARY[(i+1)%BOUNDARY.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;pts.push(new THREE.Vector3(x,heightAt(x,z),z))}});
 const pos=[],al=[];pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];pos.push(a.x,a.y-.5,a.z,b.x,b.y-.5,b.z,b.x,b.y+BAND,b.z,a.x,a.y-.5,a.z,b.x,b.y+BAND,b.z,a.x,a.y+BAND,a.z);al.push(.3,.3,0,.3,0,0)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('alpha',new THREE.Float32BufferAttribute(al,1));outline.add(new THREE.Mesh(g,fenceMat));
 outline.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(p=>p.clone().setY(p.y+.25))),edgeMat))}
buildFence();
// Google's woodland is a canopy shell with nothing under it, so at walking height the cut edge showed sky beneath the trees.
// A dark green curtain, the colour of the map's trees, just outside the boundary fills from our ground up to the map's surface there; over open ground it stays flat.
const skirtMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});skirtMat.userData.keepWhole=true;
const skirt=new THREE.Mesh(new THREE.BufferGeometry(),skirtMat);skirt.name='Map edge curtain';skirt.frustumCulled=false;scene.add(skirt);
const skirtRay=new THREE.Raycaster();let skirtBusy=false;
// A few hundred rays into the 3D map: done a few milliseconds at a time so the view never freezes
async function buildSkirt(){if(!tiles||skirtBusy)return;skirtBusy=true;let A=0,t0=performance.now();BOUNDARY.forEach((a,i)=>{const b=BOUNDARY[(i+1)%BOUNDARY.length];A+=a[0]*b[1]-b[0]*a[1]});
 const pos=[],col=[],lo=new THREE.Color(0x0f1714),hi=new THREE.Color(0x223332),ring=[];
 for(const [i,a] of BOUNDARY.entries()){const b=BOUNDARY[(i+1)%BOUNDARY.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/1.5));
  let nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L;if(A<0){nx=-nx;nz=-nz}
  for(let k=0;k<n;k++){if(performance.now()-t0>5){await new Promise(r=>setTimeout(r,12));t0=performance.now()}
   const x=a[0]+(b[0]-a[0])*k/n+nx*.35,z=a[1]+(b[1]-a[1])*k/n+nz*.35,g=heightAt(x,z);
   skirtRay.set(new THREE.Vector3(x,300,z),new THREE.Vector3(0,-1,0));const h=skirtRay.intersectObject(tiles.group,true)[0];
   const top=h&&h.point.y-g>1.2?Math.min(h.point.y+.3,g+30):g-.3;ring.push([x,z,g-.8,top])}}
 ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length];
  pos.push(p[0],p[2],p[1],q[0],q[2],q[1],q[0],q[3],q[1],p[0],p[2],p[1],q[0],q[3],q[1],p[0],p[3],p[1]);
  [lo,lo,hi,lo,hi,hi].forEach(c=>col.push(c.r,c.g,c.b))});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 skirt.geometry.dispose();skirt.geometry=g;skirtBusy=false;wake()}
let skirtRuns=0,mapNews=0,skirtNews=-1,levelNews=-1;setInterval(()=>{if(tiles&&photoreal&&skirtRuns<12&&skirtNews!==mapNews){skirtRuns++;skirtNews=mapNews;buildSkirt()}},4000);
let tiles=null,fixes=0;
// mapRoot only carries the small height correction; the map itself is placed by placeMap() below
const mapRoot=new THREE.Group();scene.add(mapRoot);
// Put the globe's tiles into this page's frame: x east, y up, z south, origin at the shed centre
function placeMap(t){
 const enu=new THREE.Matrix4();t.ellipsoid.getEastNorthUpFrame(SITE_LL.lat*Math.PI/180,SITE_LL.lon*Math.PI/180,SITE_LL.h,enu);
 const pageToEnu=new THREE.Matrix4().set(1,0,0,0, 0,0,-1,0, 0,1,0,0, 0,0,0,1);
 const m=enu.multiply(pageToEnu).invert();
 m.decompose(t.group.position,t.group.quaternion,t.group.scale);t.group.updateMatrixWorld(true)}
// Slower devices ask Google for a coarser map and keep less of it in memory
// Asked again every so often, because the map puts its own setting back when it has loaded
function tuneMap(t=tiles){if(!t)return;if(t.errorTarget!==detail.settings.map){t.errorTarget=detail.settings.map;wake(300)}if(WEAK){t.lruCache.minBytesSize=80e6;t.lruCache.maxBytesSize=120e6}}
function setPhotoreal(on){wake(300);photoreal=on;clipOurs();mapRoot.visible=skirt.visible=on;plainOutside.visible=!on;$('attr').hidden=!on}
// Our model only ever shows inside the boundary. With the 3D map off, hazy woodland (not survey data) fills the outside: see surroundings() below.
const plainOutside=new THREE.Group();plainOutside.visible=!photoreal;scene.add(plainOutside);
// The map's decoder isn't a module, so its two files are held against their hashes in the import map here
async function decoder(name){const {imports,integrity}=JSON.parse(document.querySelector('script[type=importmap]').textContent),url=imports['three/addons/']+'libs/draco/gltf/'+name;
 return URL.createObjectURL(await (await fetch(url,{integrity:integrity[url]})).blob())}
async function startTiles(token){
 try{
  const [{TilesRenderer},P,{DRACOLoader},js,wasm]=await Promise.all([import('3d-tiles-renderer/three'),import('3d-tiles-renderer/three/plugins'),import('three/addons/loaders/DRACOLoader.js'),decoder('draco_wasm_wrapper.js'),decoder('draco_decoder.wasm')]);
  const t=new TilesRenderer();
  t.registerPlugin(new P.CesiumIonAuthPlugin({apiToken:token,assetId:'2275207',autoRefreshToken:true}));
  t.registerPlugin(new P.GLTFExtensionsPlugin({dracoLoader:new DRACOLoader().setDecoderPath({js,wasm})}));
  t.registerPlugin(new P.TileCompressionPlugin());t.registerPlugin(new P.UnloadTilesPlugin());t.registerPlugin(new P.TilesFadePlugin());
  placeMap(t);t.addEventListener('load-root-tileset',()=>placeMap(t));
  t.setCamera(camera);t.setResolutionFromRenderer(camera,renderer);
  ['needs-update','needs-render','tile-visibility-change'].forEach(e=>t.addEventListener(e,()=>wake(300)));tuneMap(t);
  ['load-model','tile-visibility-change'].forEach(e=>t.addEventListener(e,()=>{mapNews++;wake(300)}));
  t.addEventListener('load-model',({scene:m})=>m.traverse(o=>{if(o.material){o.material.clippingPlanes=outsidePlanes;o.material.clipIntersection=true;o.material.side=THREE.DoubleSide;o.material.toneMapped=false}}));
  t.addEventListener('load-error',()=>{if(!t.root)setPhotoreal(false)});
  mapRoot.add(t.group);tiles=t;day.tiles=t.group;fixes=0;setPhotoreal(true);
 }catch(e){console.warn('The 3D map did not start',e);setPhotoreal(false)}
}
const groundRay=new THREE.Raycaster();
// Level the map to our LiDAR ground on the Portway's traffic lanes: open tarmac, so both surfaces are the real ground there.
// (A single point in the yard was hitting Google's trees and the shed and lifted the map about 2.5 m.) Median of a dozen samples.
const roadX=z=>{for(let k=0;k<PORTWAY.length-1;k++){const [x0,z0]=PORTWAY[k],[x1,z1]=PORTWAY[k+1];if(z>=z0&&z<=z1)return x0+(x1-x0)*(z-z0)/(z1-z0)}return null};
const levelPts=[];for(let z=-110;z<=40;z+=12.5){const x=roadX(z);if(x!==null)[-3.4,3.4].forEach(o=>levelPts.push([x+o,z]))}
const credit=()=>{$('attr').textContent='Map data: '+tiles.getAttributions().map(a=>a.type==='string'?a.value:'').filter(Boolean).join(', ')};
setInterval(()=>{clipOurs();if(!tiles||!photoreal)return;credit();tuneMap();if(fixes>20||levelNews===mapNews)return;levelNews=mapNews;
 const offs=[];for(const [x,z] of levelPts){groundRay.set(new THREE.Vector3(x,300,z),new THREE.Vector3(0,-1,0));const h=groundRay.intersectObject(tiles.group,true)[0];if(h)offs.push(h.point.y-heightAt(x,z))}
 if(offs.length>=8){offs.sort((a,b)=>a-b);const off=offs[offs.length>>1];
  // Until the detailed tiles arrive the rays can hit a coarse globe tile kilometres out; correcting to that would throw the map out of sight
  if(Math.abs(off)<80){mapRoot.position.y-=off;fixes++;wake()}}},1500);
// The 3D map shows round our own model from the start, when the site has a token (config.js). One that an older version saved in this browser is cleared
try{localStorage.removeItem('sauna.cesiumToken')}catch(e){}
if(window.KIVA_ION_TOKEN)startTiles(window.KIVA_ION_TOKEN);

/* ---- Toilet door and floating labels (labels.js) ---- */
const toiletDoor=new THREE.Group();toiletDoor.name='Toilet door';
{const frame=M(0x2f2a25),leaf=M(0x5c6b5a,.7);
 [[.06,2.06,-.48,1.03],[.06,2.06,.48,1.03],[1.02,.06,0,2.06]].forEach(([w,h,x,y])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.08),frame);b.position.set(x,y,0);b.castShadow=true;toiletDoor.add(b)});
 const d=new THREE.Mesh(new THREE.BoxGeometry(.9,2,.05),leaf);d.position.set(0,1,0);toiletDoor.add(d);
 const k=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),M(0xb9c0c6,.3));k.position.set(.34,1,.05);toiletDoor.add(k);
 const st=new THREE.Mesh(new THREE.BoxGeometry(1.1,P,.5),M(0x7d7a73,.95));st.position.set(0,-P/2,.25);st.receiveShadow=true;toiletDoor.add(st);
 toiletDoor.position.set(TOILET_DOOR.end*(SHED.L/2+.04),P,TOILET_DOOR.along);toiletDoor.rotation.y=TOILET_DOOR.end*Math.PI/2;shed.add(toiletDoor)}
// The shed's own fixed parts are joined up by material, so they take a few dozen draws instead of a few hundred
cutaway.push(...joinParts(site,cutaway,[plinth,...inShed.floor],mergeGeometries));
{scene.updateMatrixWorld(true);const at=(x,y,z)=>{const q=shed.localToWorld(new THREE.Vector3(x,y,z));return{x:q.x,y:q.y,z:q.z}};// a spot on the shed, in its own metres
 const GATE=[-67.03,7.34];// gate_portway in models/site/layout.json
 const p=toiletDoor.localToWorld(new THREE.Vector3(0,2.1,.05));
 // Standing in the shed, a label shows only if it is in the room or in view through the doorway. With the front lifted off, only the back wall hides things.
 const eye=new THREE.Vector3(),to=new THREE.Vector3();
 const seen=spot=>{if(!inRoom(camera.position)||inRoom(spot))return true;shed.worldToLocal(eye.copy(camera.position));shed.worldToLocal(to.copy(spot)).sub(eye);const side=(d,e,half)=>d?((d>0?half:-half)-e)/d:Infinity,tz=side(to.z,eye.z,SHED.W/2),front=to.z>0&&tz<side(to.x,eye.x,SHED.L/2);
  if(!roofG.visible)return to.z>0||tz>=1;
  return front&&Math.abs(eye.x+to.x*tz-DOORWAY.x)<DOORWAY.w/2&&eye.y+to.y*tz<P+DOORWAY.h+.1};
 window.kivaLabels=initLabels({seen,others:()=>Object.keys(DEFAULTS).filter(k=>k!==phase).flatMap(plans.list),deselect:()=>select(null),THREE,scene,camera,canvas:renderer.domElement,heightAt:(x,z)=>heightAt(x,z),objects,getPhase:()=>phase,features:[
  // Built-in labels, most important first: with "Every label at once" on, the ones lower down shrink to a dot where there isn't room.
  // To label something new, add a line. With `kinds` (names from the Add library) the label follows that object and shows
  // only in phases that have one; otherwise give a spot, and `phases` if it shouldn't be in every view. up = dot height in metres.
  {key:'toilet',text:'Toilet',x:p.x,y:p.y,z:p.z,h:1.6},
  {key:'sauna_blue',text:'Blue sauna · seats 10',kinds:['sauna_blue'],up:2.6},
  {key:'sauna_black',text:'Black sauna · seats 5',kinds:['sauna_black'],up:2.6},
  {key:'barrel_sauna',text:'Barrel sauna · seats 10',kinds:['barrel_sauna'],up:2.7},
  {key:'hottub_wood',text:'Wood-fired hot tub · 5',kinds:['hottub_wood'],up:1.2},
  {key:'plunge',text:'Plunge tubs',kinds:['plunge','plunge_round'],up:.6},
  {key:'snug',text:'The Snug · warm cabin',kinds:['snug'],up:3.1},
  {key:'eco_taco',text:'Coffee and taco stand',kinds:['eco_stall_taco'],up:3},
  {key:'compost_loo',text:'Composting toilets',kinds:['compost_loo'],up:2.8},
  {key:'resboard',text:'Reserve map and sightings',kinds:['reserve_board'],up:2.3},
  {key:'bughotel',text:'Bug hotel · made by a class',kinds:['bug_hotel'],up:1.8},
  {key:'discovery',text:'Discovery wall and nest camera',kinds:['discovery_wall'],up:2.2},
  {key:'volunteers',text:'Volunteer base',kinds:['volunteer_base'],up:2.4},
  {key:'plants',text:'Wildflower stall',kinds:['plant_stall'],up:2.2},
  {key:'slowworms',text:'Slow worm bank',kinds:['slowworm_bank'],up:.9},
  {key:'trail',text:'Nature trail',kinds:['trail_post'],up:1.1},
  {key:'arch',text:'Woven welcome arch',kinds:['willow_arch'],up:2.6},
  {key:'checkin',text:'Check-in',...at(DOORWAY.x,P+DOORWAY.h,SHED.W/2+.05),phases:['phase1','growth','phase2'],h:2.4},
  {key:'gate',text:'Portway gate',x:GATE[0],z:GATE[1],up:1.6},
  {key:'path',text:'Path to the gate',x:-36,z:10.2,up:.1,h:2.4},// the middle of the strip in tools/site-dressing/make-gate-path.py
  {key:'track',text:'Grass track to the field',x:-30,z:15,up:.1,h:2.4},// TRACK and PATH in tools/realism/make-ground-masks.py
  {key:'fieldpath',text:'Paved path to the field',x:8.8,z:21.6,up:.1,h:2.2},
  {key:'parking',text:'Parking',x:-40,z:-28.8,up:.1,h:3},
  {key:'bikes',text:'Bike rack',kinds:['bikerack'],up:.8},
  {key:'shed',text:'Shed',...at(-3.5,SHED.eave+.6,0),h:1.8},
  {key:'canopy',text:'Veranda',...at(2.5,2.55,SHED.W/2+3.4),h:1.4},
  {key:'shower',text:'Bucket shower',kinds:['bucket_shower'],up:2.6},
  {key:'showercold',text:'Cold shower',kinds:['shower'],up:2.2},
  {key:'showerhot',text:'Hot shower',kinds:['shower_hot'],up:2.2},
  {key:'logs',text:'Log seats from other reserves',kinds:['reserve_log'],up:.5},
  {key:'firepit',text:'Fire pit',kinds:['firepit'],up:.4},
  {key:'changing',text:'Changing areas',kinds:['changing_area','changing_canvas','changing','changing3'],up:2},
  {key:'tea',text:'Tea and water',kinds:['tea_table','tea_bar'],up:1.3},
  {key:'lounge',text:'Lounge',kinds:['pallet_sofa'],up:1.1},
  {key:'longtable',text:'Long table',kinds:['long_table'],up:1.1},
  {key:'robes',text:'Robes and towels',kinds:['robe_rail','lockers'],up:1.9},
  {key:'books',text:'Books and games',kinds:['crate_shelf','bookcase'],up:1.5},
  {key:'seating',text:'Seating',kinds:['chair'],up:.6},
  {key:'stepfree',text:'Step-free path',x:9.07,z:-.44,up:.2,phases:['phase1','growth','phase2']},
  {key:'doors',text:'Metal doors',...at(DOORWAY.x+DOORWAY.w*5/8,P+1.8,SHED.W/2+.2),h:2},
  {key:'board',text:'Interpretation board',x:-1.3,z:11.2,up:1.2},
  {key:'solar',text:'Solar panels',...at(2.5,SHED.eave+.45,1.5),phases:['phase2'],when:()=>features.isOn(phase,'solar'),h:1.4},
  {key:'wildmural',text:'Wildlife mural',...at(0,2.3,-SHED.W/2-.1),phases:['growth','phase2'],when:()=>features.isOn(phase,'mural'),h:2},
  {key:'wallcanvas',text:'Canvas over the graffiti',kinds:['wall_canvas'],up:2.2},
  {key:'mural',text:'Mural wall',x:-49.6,z:-58,up:1.5},
  {key:'portway',text:'The Portway (A4)',x:-79,z:-5,up:.1,h:3},
  {key:'container',text:'Shipping container',x:-15.77,z:-22.15,up:2.8,h:2.4},
  {key:'stairs',text:'Steps to the car park',x:-18.6,z:-15.5,up:1.2,h:2.4},
  {key:'railway',text:'Railway',x:28,z:-10,up:.2,h:3}
 ]})}

import('./cloud.js?v=7').then(m=>m.initCloud()).catch(e=>console.warn('Saving to the site did not load',e));

// For checking the scene from the browser console
window.kivaDebug={day,objects,select,persist,orbit,scene,camera,renderer,get tiles(){return tiles},heightAt:(x,z)=>heightAt(x,z),get mapRoot(){return mapRoot}};
/* ---- Time of day ---- */
{const TK='kiva.time',sl=$('timeslider'),icon=(b,n)=>b.querySelector('use').setAttribute('href','#i-'+n);let playing=false,last=0;
 const say=h=>h<6?'Before dawn':h<7?'Sunrise':h<11.5?'Morning':h<13?'Midday':h<16.75?'Afternoon':h<17.6?'Golden hour':h<18.6?'Sunset':h<19.2?'Dusk':'Night';
 const setTime=(h,keep=true)=>{h=Math.min(22,Math.max(5,h));day.set(h);const m=Math.round(h*12)*5,t=String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  sl.value=h;sl.setAttribute('aria-valuetext',t+', '+say(h));$('timeclock').textContent=$('timelabel').textContent=t;$('timename').textContent=say(h);icon($('timebtn'),h>6.2&&h<18.4?'sun':'moon');
  fenceMat.uniforms.color.value.set(0x5ff7ef).multiplyScalar(1-.8*day.glow);edgeMat.color.set(0x9be15d).multiplyScalar(1-.7*day.glow);
  document.querySelectorAll('#timepicks button').forEach(b=>b.classList.toggle('on',Math.abs(b.dataset.t-h)<.05));
  if(keep)try{localStorage.setItem(TK,h.toFixed(3))}catch(e){}};
 const play=on=>{playing=on;last=performance.now();icon($('timeplay'),on?'pause':'play');$('timeplay').setAttribute('aria-label',on?'Pause':'Play the day');if(on)requestAnimationFrame(tick);else setTime(day.hours)};
 // The whole day passes in about 35 seconds, slower around sunrise and sunset
 const tick=now=>{if(!playing)return;const h=day.hours,dt=Math.min(.1,(now-last)/1000);last=now;const slow=Math.min(Math.abs(h-6.3),Math.abs(h-18.3))<1?.28:.8;if(h>=22)return play(false);setTime(h+dt*slow,false);requestAnimationFrame(tick)};
 sl.oninput=()=>{if(playing)play(false);setTime(+sl.value)};
 $('timepicks').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(playing)play(false);setTime(+b.dataset.t)};
 $('timeplay').onclick=()=>{if(!playing&&day.hours>21.9)setTime(5);play(!playing)};
 let h=NaN;try{h=parseFloat(localStorage.getItem(TK))}catch(e){}setTime(h>=5&&h<=22?h:14,false)}

/* ---- Photo view: a clean picture and a prompt for an image AI (photo/). Google's map, and the curtain shaped from it, must never be in the picture ---- */
import('./photo/photo.js?v=24').then(m=>m.initPhoto({getLayout:()=>objects.filter(o=>LIB[o.userData.kind]).map(row),THREE,scene,camera,renderer,objects,LIB,day,shed:site,heightAt:(x,z)=>heightAt(x,z),getPhase:()=>phase,focus:()=>orbit.target,frame:()=>[...objects,inShed.lights],
 isCutaway:()=>!roofG.visible,insideShed:()=>roofG.visible&&inRoom(camera.position),
 hide:()=>[mapRoot,skirt,outline,tc.getHelper(),scene.getObjectByName('Road noise'),scene.getObjectByName('Wildlife'),scene.getObjectByName('Existing growth'),scene.getObjectByName('360° spots'),noise?.trying],show:()=>[plainOutside,...(noise?.aside??[])]})).then(()=>import('./gallery/gallery.js?v=9')).then(m=>m.initGallery()).catch(e=>console.warn('Photo view or the gallery did not load',e));

/* ---- Guided tours of the Pop-up, Growth and the Vision (tour/): the stops and their words are in tour/stops.js ---- */
let tour=null;
import('./tour/tour.js?v=33').then(m=>{tour=window.kivaTour=m.initTour({map:{shown:()=>photoreal,show:setPhotoreal},THREE,camera,orbit,objects,select,setView,getPhase:()=>phase,setPhase,heightAt:(x,z)=>heightAt(x,z),
 shedPoint:(x,y,z)=>{shed.updateWorldMatrix(true,false);return shed.localToWorld(new THREE.Vector3(x,P+y,z))}})}).catch(e=>console.warn('Tour did not load',e));

/* ---- 360° photo spots (spots/): a ring on the ground that opens a realistic picture from there, one for each phase ---- */
import('./spots/spots.js?v=10').then(m=>{spots=window.kivaSpots=m.initSpots({THREE,scene,camera,drawn,wake,light:LIGHT,select,getPhase:()=>phase,heightAt:(x,z)=>heightAt(x,z),isEdited:plans.isMine})}).catch(e=>console.warn('The 360° pictures did not load',e));

/* ---- Moving smoke, steam, flames and water (effects/). Off to start with for anyone whose device asks for less motion ---- */
let effects=null;
import('./effects/effects.js?v=4').then(m=>{effects=window.kivaEffects=m.initEffects({scene,camera,objects});const b=$('motionbtn'),K='kiva.motion';b.disabled=false;let v=null;try{v=localStorage.getItem(K)}catch(e){}
 const set=on=>{effects.set(on);b.classList.toggle('on',on)};set(v?v==='1':!calm.matches);
 b.onclick=()=>{set(!effects.on);try{localStorage.setItem(K,effects.on?'1':'0')}catch(e){}}}).catch(e=>console.warn('Smoke and water did not load',e));

/* ---- Render ---- */
function size(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',size);size();
// What each level of detail means here (models/realism/detail.js). The page only redraws when the view or the scene changes.
onDetail(n=>{const s=detail.settings;renderer.setPixelRatio(Math.min(devicePixelRatio,s.pixels));document.documentElement.classList.toggle('lite',n>1);tuneMap();
 if(sun.shadow.mapSize.x!==s.shadow){sun.shadow.mapSize.set(s.shadow,s.shadow);sun.shadow.map?.dispose();sun.shadow.map=null;renderer.shadowMap.needsUpdate=true}});
const drawer=createDrawer({renderer,scene,camera,sun,roots:()=>[...objects,surfaceGroup],skip:()=>[mapRoot,skirt,tc.getHelper()]}),pace=createPacer();
tc.addEventListener('change',()=>wake());
const view0=new THREE.Matrix4(),proj0=new THREE.Matrix4();
renderer.setAnimationLoop(()=>{if(spots?.open)return;// a 360° picture covers the model
 const touring=!!tour&&tour.frame();if(!touring)keyMove();
 // Close in, OrbitControls pans and zooms in tiny steps; keep them brisk at any distance
 {const d=camera.position.distanceTo(orbit.target);orbit.panSpeed=walking?1:Math.min(10,Math.max(1,12/d));orbit.zoomSpeed=d<15?2:1}
 if(!touring){stayNear();orbit.update()}
 camera.updateMatrixWorld();if(!view0.equals(camera.matrixWorld)||!proj0.equals(camera.projectionMatrix)){view0.copy(camera.matrixWorld);proj0.copy(camera.projectionMatrix);wake(300)}
 effects?.frame(touring);
 drawer.look(tc.dragging);const drawing=shouldDraw();pace(drawing);if(!drawing)return;
 day.frame(orbit.target,[...objects,inShed.lights]);if(tiles&&photoreal){tiles.setResolutionFromRenderer(camera,renderer);tiles.update()}drawer.draw()});
