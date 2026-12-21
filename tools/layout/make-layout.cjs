// Source of the Phase 1 and Phase 2 default layouts and woodchip outlines in index.html, with a clash check.
// Positions are written in shed-local metres (x along the shed toward its east end, z out from the shed centre toward the canopy)
// and turned 20 degrees into site metres. Run: node tools/layout/make-layout.cjs  (npm i pngjs first to also check cars are on hard standing).
// It prints any clash (objects overlapping each other, the shed, canopy posts, doors, trees, props, or lying outside the boundary)
// and writes defaults.txt and chip.txt beside this file, to paste into DEFAULTS and CHIP in index.html.
const fs=require('fs'),path=require('path');const PI=Math.PI,H=PI/2;
const R=path.join(__dirname,'..','..')+path.sep;
const A=20*PI/180,c=Math.cos(A),s=Math.sin(A);
const W=(k,x,z,r=0)=>[k,+(x*c+z*s).toFixed(2),+(-x*s+z*c).toFixed(2),+((r+A)%(2*PI)).toFixed(3)];
const toLocal=(x,z)=>[x*c-z*s,x*s+z*c];
// ---------- layouts (shed-local unless written as plain arrays) ----------
// Inside the shed. Left as you walk in from the canopy (the west end): two curtained changing areas side by side, curtains facing the room.
// Kept clear: the way in from both doors, a check-in spot on the north wall opposite the left door, and the toilet corner (south-east).
// The cosy corner (rug, low table, beanbags) is at the east end, with the bench on the east wall beside room for water and tea.
const interior=[W('changing_area',-5.45,1.31,H),W('changing_area',-5.45,-1.31,H),
 W('rug',2.4,-1.0),W('lowtable',2.4,-1.0),W('beanbag',1.2,-1.7),W('beanbag',2.4,-2.0),W('beanbag',3.6,-1.7),W('beanbag',3.7,-0.3),
 W('bench',6.1,-1.4,H),...[-2.9,0.1,3.1].map(x=>W('festoon_bay',x,0))];
const canopyDeck=[-4.9,-1.9,1.1,4.1].map(x=>W('deck',x,4.4));
const canopyLights=[-4.65,-1.55,1.55,4.65].flatMap(x=>[W('festoon_bay',x,3.4),W('festoon_bay',x,5.4)]);
// seating keeps to the outer half of the canopy so the two doors and a walkway along the wall stay clear
const seating=[W('rug',-4.6,5.0),W('lowtable',-4.6,5.0),W('chair',-5.85,5.0,H),W('chair',-3.35,5.0,-H),
 W('rug',1.6,5.0),W('lowtable',1.6,5.0),W('chair',0.35,5.0,H),W('chair',2.85,5.0,-H),
 W('bench',-5.4,3.15),W('bench',3.2,3.15),W('bench',4.7,5.6)];
// cycle parking on the yard slab by the west gable, where people arrive from the car park
const bikes=[W('bikerack',-9.2,0.3),W('bike',-9.2,-0.2),W('bike',-9.2,0.8,PI)];
const signA=['sign',-22.5,-13.5,-2.36];
const bays=(xs,z,r,kinds)=>xs.map((x,i)=>[kinds?.[i]||'car',x,z,r]);
const p1=[...canopyDeck,...canopyLights,...seating,
 W('boardwalk',5.1,7.1,H),W('deck',6,9.8),W('deck',9,9.8),
 W('plunge',7.2,9.8,-H),W('plunge',9.4,9.8,-H),W('bench',10.15,9.8,H),W('signpost',5.6,11.9,-H),
 W('boardwalk',11.7,8.9),
 // the two hired Wildwood saunas: doors and ramps face each other across the gap the boardwalk leads into
 W('sauna_blue',13.7,4.1,H),W('sauna_black',13.7,13.3,-H),W('woodstore',16.2,8.9,-H),
 signA,...bikes,...bays([-45.5,-42.7,-39.9],-33.0,H),
 W('person',5.1,7.4),...interior];
const C=[-3.8,15.2],RR=2.4;
const fire=[W('firepit',...C),...[0,1,2,3,4,5].map(i=>{const a=i*PI/3+.5;return W('chair',C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI)}),W('festoon',C[0],C[1]-3.7),W('festoon',C[0],C[1]+3.7),W('woodstore',C[0]-4.3,C[1],H)];
const walk=(x0,z0,x1,z1)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.round(d/2.4),ux=(x1-x0)/d,uz=(z1-z0)/d,r=Math.atan2(-uz,ux);return Array.from({length:n},(_,k)=>['boardwalk',+(x0+ux*(1.2+2.4*k)).toFixed(1),+(z0+uz*(1.2+2.4*k)).toFixed(1),+r.toFixed(2)])};
const p2=[...canopyDeck,...[-4.9,-1.9,1.1,4.1].map(x=>W('deck',x,7.4)),...canopyLights,...seating,
 W('table',-4.65,7.5),W('table',-1.55,7.5),W('table',1.55,7.5),W('bench',4.6,8.4),
 ...[-5,-2,1,4].map(x=>W('planter',x,9.35)),
 W('boardwalk',6.8,7.4),
 ...[6.8,9.8,12.8].flatMap(z=>[W('deck',9.5,z),W('deck',12.5,z)]),
 W('plunge',9.5,6.6,-H),W('plunge',9.5,9.2,-H),W('plunge_round',12.6,7.0,-H),W('hottub',12.6,10.7),
 W('shower',8.8,13.6),W('shower',10.2,13.6),W('bench',12.6,13.6),W('signpost',7.5,10.2,-H),
 W('boardwalk',15.2,6.8),W('boardwalk',15.2,13.9),
 W('sauna_blue',17.6,1.9,H),W('sauna_black',17.6,11.1,-H),W('trailer',17.6,17.6,-H),W('woodstore',14.3,-1.3),
 W('boardwalk',11,15.5,H),W('boardwalk',11,17.9,H),W('barrel',8.8,17.2,H),W('barrel',13.2,17.2,H),
 ...fire,W('table',-9.6,10.6),W('tree',3.6,21.6),W('tree',-6.5,22),
 signA,...bikes,['sign',-62,-100,PI],...walk(-23.5,-22.5,-17.6,-11.6),
 ...bays([-45.5,-42.7,-39.9,-37.1,-34.3],-33.0,H,['car','car','car','car','van']),...bays([-44,-41.2,-38.4,-35.6],-24.6,-H),
 W('person',6.8,7.4),W('person',-0.6,12.2),W('person',11,12),...interior];
// woodchip areas, shed-local
const chip={phase1:[[-7.4,5.9],[-7.6,8.6],[-3,10.6],[2.5,12.6],[7,14.2],[12.5,16.6],[16.6,16.2],[17.6,9],[16.4,0.6],[14.6,-0.6],[7.1,-0.4],[7.1,5.9]],
 phase2:[[-7.4,8.9],[-9.3,12],[-9.6,17.5],[-6.5,20.3],[-1,20.8],[4,19.6],[7.5,20.6],[14,21.3],[19.6,21.2],[20,8],[19.4,-0.6],[17,-2.6],[7.1,-2.6],[7.1,5.3],[7.9,5.3],[7.9,8.9],[5.7,8.9]]};
// ---------- checks ----------
const man=(()=>{const t=fs.readFileSync(R+'models/popup/manifest.js','utf8');return JSON.parse(t.slice(t.indexOf('[',t.indexOf('POPUP_MODELS')),t.lastIndexOf(']')+1))})();
const SZ=Object.fromEntries(man.map(m=>[m.key,[m.size[0],m.size[2],0,0]]));
Object.assign(SZ,{barrel:[3,2.2,0,0],hottub:[2.2,2.2,0,0],shower:[1,1,0,0],table:[1.8,1.5,0,0],firepit:[1,1,0,0],planter:[1.2,.5,0,0],tree:[.6,.6,0,0],person:[.4,.4,0,0]});
SZ.plunge=[1.89,1.23,0,.31];SZ.plunge_round=[1.89,2.44,0,.305];SZ.trailer=[5.7,2.26,0,0];
// hired saunas: the ramp reaches past the origin toward -X, so the footprint is off-centre
SZ.bikerack=[1.1,2.1,0,0];SZ.bike=[1.75,.5,0,0];SZ.sauna_blue=[6.34,2.01,-.695,0];SZ.sauna_black=[5.49,1.81,-.62,0];
const rect=([k,x,z,r=0])=>{const [w,d,ox,oz]=SZ[k];const cr=Math.cos(r),sr=Math.sin(r);const cx=x+ox*cr+oz*sr,cz=z-ox*sr+oz*cr;
 return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[cx+a*cr+b*sr,cz-a*sr+b*cr])};
const sq=(x,z,h,r=0)=>{const cr=Math.cos(r),sr=Math.sin(r);return [[-h,-h],[h,-h],[h,h],[-h,h]].map(([a,b])=>[x+a*cr+b*sr,z-a*sr+b*cr])};
const boxL=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>W('',x,z).slice(1,3));
const sat=(P,Q)=>{for(const poly of[P,Q])for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],nx=b[1]-a[1],nz=a[0]-b[0];
 let p0=1e9,p1=-1e9,q0=1e9,q1=-1e9;P.forEach(v=>{const t=v[0]*nx+v[1]*nz;p0=Math.min(p0,t);p1=Math.max(p1,t)});Q.forEach(v=>{const t=v[0]*nx+v[1]*nz;q0=Math.min(q0,t);q1=Math.max(q1,t)});
 const L=Math.hypot(nx,nz);if(p1-q0<.03*L||q1-p0<.03*L)return false}return true};
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!=(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const pl=JSON.parse(fs.readFileSync(R+'models/realism/planting.json'));
const PLANT=new Set(['birch_a','birch_b','birch_c','scrub_a','scrub_b','bramble_a','bramble_b','shrub_02','ivy_trunk','fence_mesh','ring_marking']);
const props=JSON.parse(fs.readFileSync(R+'models/site/layout.json')).items.filter(i=>!PLANT.has(i[0]));
const shed=boxL(-6.5,-2.75,6.5,2.75),inner=boxL(-6.4,-2.65,6.4,2.65),posts=[-6.2,-3.1,0,3.1,6.2].map(x=>{const p=W('',x,6.1);return sq(p[1],p[2],.13,A)});
const doors=[-3.2,0.4].map(x=>boxL(x-1,2.75,x+1,4.0));
const keepClear={'the way in':[[-4.5,0.4,-1.9,2.65],[-0.9,0.4,1.7,2.65],[-4.5,-0.6,0.6,0.4]],'the check-in spot':[[-4.2,-2.65,-1.4,-0.6]],'the toilet corner':[[4.6,0.6,6.4,2.65]]};
const hard=(()=>{const {PNG}=(()=>{try{return require('pngjs')}catch(e){return {}}})();if(!PNG)return null;const im=PNG.sync.read(fs.readFileSync(R+'models/realism/ground-a.png'));const t=JSON.parse(fs.readFileSync(R+'terrain.json'));const x0=t.ox-t.w/2,z0=t.oz-t.d/2;
 return(x,z)=>{const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2);return i<0||j<0||i>=im.width||j>=im.height?0:im.data[(j*im.width+i)*4]/255}})();
const BOUND=(()=>{const m=fs.readFileSync(R+'index.html','utf8').match(/const BOUNDARY=(\[\[.*?\]\]);/);return m?JSON.parse(m[1]):null})();
function check(name,L){const out=[];const PLAT=new Set(['deck','boardwalk']),FLAT=new Set(['rug','festoon_bay']);
 const items=L.map((o,i)=>({o,i,k:o[0],P:o[0]==='festoon'?null:rect(o)}));
 const solids=[];items.forEach(it=>{if(it.k==='festoon'){[-5,5].forEach(d=>{const cr=Math.cos(it.o[3]),sr=Math.sin(it.o[3]);solids.push({...it,k:'festoon post',P:sq(it.o[1]+d*cr,it.o[2]-d*sr,.1)})})}else if(!FLAT.has(it.k))solids.push(it)});
 const plats=solids.filter(s=>PLAT.has(s.k)),things=solids.filter(s=>!PLAT.has(s.k));
 const tag=s=>`${s.k}@${toLocal(s.o[1],s.o[2]).map(v=>v.toFixed(1))}`;
 for(let a=0;a<plats.length;a++)for(let b=a+1;b<plats.length;b++)if(sat(plats[a].P,plats[b].P))out.push(`platforms overlap: ${tag(plats[a])} / ${tag(plats[b])}`);
 for(let a=0;a<things.length;a++)for(let b=a+1;b<things.length;b++)if(sat(things[a].P,things[b].P)&&!(things[a].k!==things[b].k&&[things[a].k,things[b].k].every(k=>k==='bike'||k==='bikerack')))out.push(`objects overlap: ${tag(things[a])} / ${tag(things[b])}`);
 for(const t of things){const on=t.P.map(p=>plats.some(q=>inPoly(p,q.P)));const touching=plats.some(q=>sat(t.P,q.P));
  if(touching&&!on.every(Boolean)&&!['person','festoon post'].includes(t.k))out.push(`half on a deck: ${tag(t)}`)}
 for(const s2 of solids){const inside=s2.P.every(p=>inPoly(p,inner));if(inside){for(const [n,bs] of Object.entries(keepClear))for(const q of bs)if(sat(s2.P,boxL(...q)))out.push(`inside, in ${n}: ${tag(s2)}`);continue}
  if(!inside&&sat(s2.P,shed))out.push(`hits the shed: ${tag(s2)}`);
  if(!PLAT.has(s2.k))posts.forEach(p=>{if(sat(s2.P,p))out.push(`hits a canopy post: ${tag(s2)}`)});
  if(!PLAT.has(s2.k))doors.forEach(p=>{if(sat(s2.P,p))out.push(`blocks a door: ${tag(s2)}`)});
  for(const [x,z,h] of pl.trees){const r=PLAT.has(s2.k)?.5:1.0;if(sat(s2.P,sq(x,z,r)))out.push(`within ${r} m of a tree at ${x},${z}: ${tag(s2)}`)}
  for(const [m,x,z] of props){if(sat(s2.P,sq(x,z,m==='mural_wall'?3.7:.8)))out.push(`hits ${m}: ${tag(s2)}`)}
  if(BOUND&&!s2.P.every(p=>inPoly(p,BOUND)))out.push(`outside the boundary: ${tag(s2)}`);
  if(hard&&['car','van'].includes(s2.k)&&!s2.P.every(p=>hard(p[0],p[1])>.62))out.push(`not fully on hard standing: ${tag(s2)}`)}
 console.log(name,L.length,'objects;',out.length?out.join('\n  '):'no clashes');return out.length}
const bad=check('phase1',p1)+check('phase2',p2);
const cw=p=>p.map(([x,z])=>W('',x,z).slice(1,3));
fs.writeFileSync(path.join(__dirname,'defaults.txt'),' phase1:'+JSON.stringify(p1)+',\n phase2:'+JSON.stringify(p2));
fs.writeFileSync(path.join(__dirname,'chip.txt'),JSON.stringify({phase1:cw(chip.phase1),phase2:cw(chip.phase2)}));
process.exitCode=bad?1:0;
