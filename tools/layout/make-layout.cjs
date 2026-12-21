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
// Inside the shed. Left as you walk in from the canopy (the west end): two curtained changing areas side by side.
// Their boarded ends face the canopy and the curtains face along the shed, so nobody outside looks straight in through the wide doorway.
// Kept clear: the way in from both doors, a check-in spot on the north wall opposite them, the kitchen (canopy side of the inner end wall) and the pale door beside it.
// The room stops at the toilet's inner wall: TOILET in index.html sets how far that is from the east gable.
// The cosy corner (rug, low table, beanbags) is at the east end, by the kitchen, which serves water and tea.
const interior=[W('changing_area',-5.35,1.31,H),W('changing_area',-5.35,-1.31,H),
 W('rug',1.4,-1.0),W('lowtable',1.4,-1.0),W('beanbag',0.2,-1.7),W('beanbag',1.4,-2.0),W('beanbag',2.6,-1.7),W('beanbag',2.75,-0.3),
 ...[-2.9,0.1,3.1].map(x=>W('festoon_bay',x,0))];
const canopyDeck=[-4.9,-1.9,1.1,4.1].map(x=>W('deck',x,4.4));
const canopyLights=[-4.65,-1.55,1.55,4.65].flatMap(x=>[W('festoon_bay',x,3.4),W('festoon_bay',x,5.4)]);
// Under the canopy: seating at the west end, the open doorway in the middle, the two plunge tubs at the sauna (east) end.
// The tubs' steps face the wall side, where a 1.2 m wide step-free route runs from the doorway to the toilet and the saunas.
const seating=[W('rug',-4.6,5.0),W('lowtable',-4.6,5.0),W('chair',-5.85,5.0,H),W('chair',-3.35,5.0,-H)];
const tubs=[W('plunge',2.6,5.5,PI),W('plunge',4.6,5.5,PI),W('bench',4.2,3.15),W('signpost',5.8,5.4,H)];
// cycle parking on the yard slab by the west gable, where people arrive from the car park
const bikes=[W('bikerack',-9.2,0.3),W('bike',-9.2,-0.2),W('bike',-9.2,0.8,PI)];
// The two hired Wildwood saunas stand close to the shed's east (toilet) end, beyond a 2 m clear strip outside the toilet door.
// This is the level slab: past x = 11.5 the ground climbs a 0.5 m bank, then drops away. Their ramps face each other; the boardwalk runs from the canopy deck to the toilet door and to both ramps.
const saunas=[W('sauna_blue',9.5,-1.4,H),W('sauna_black',9.7,7.8,-H),W('boardwalk',6.8,3.6),W('boardwalk',9.2,3.6),W('boardwalk',7.7,1.8,H)];
const signA=['sign',-22.5,-13.5,-2.36];
const bays=(xs,z,r,kinds)=>xs.map((x,i)=>[kinds?.[i]||'car',x,z,r]);
const p1=[...canopyDeck,...canopyLights,...seating,
 ...tubs,W('rug',3.6,8.2),W('lowtable',3.6,8.2),W('chair',2.35,8.2,H),W('chair',4.85,8.2,-H),
 ...saunas,W('woodstore',11.2,3.6,-H),
 signA,...bikes,...bays([-45.5,-42.7,-39.9],-33.0,H),
 W('person',-1.2,6.7),...interior];
const C=[-2.4,11.2],RR=2.4;
const fire=[W('firepit',...C),...[0,1,2,3,4,5].map(i=>{const a=i*PI/3+.5;return W('chair',C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI)}),W('festoon',C[0],C[1]-3.7),W('festoon',C[0],C[1]+3.7),W('woodstore',C[0]-4.3,C[1],H)];
const walk=(x0,z0,x1,z1)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.round(d/2.4),ux=(x1-x0)/d,uz=(z1-z0)/d,r=Math.atan2(-uz,ux);return Array.from({length:n},(_,k)=>['boardwalk',+(x0+ux*(1.2+2.4*k)).toFixed(1),+(z0+uz*(1.2+2.4*k)).toFixed(1),+r.toFixed(2)])};
// a hot tub and shower deck joins the canopy beside the saunas; the fire circle sits on the low rise in front
const p2=[...canopyDeck,W('deck',4.1,7.4),W('deck',7.1,7.4),...canopyLights,...seating,...tubs,
 W('hottub',4.0,7.4),W('shower',6.6,6.95),W('shower',8.0,6.95),W('table',4,10.4),W('table',6.8,10.4),
 W('planter',1.6,6.8),
 ...saunas,W('boardwalk',11.6,3.6),W('woodstore',11.3,1.6,-H),W('barrel',9.4,12.8,H),
 ...fire,W('tree',3.6,21.6),W('tree',-6.5,22),
 signA,...bikes,['sign',-62,-100,PI],...walk(-23.5,-22.5,-17.6,-11.6),
 ...bays([-45.5,-42.7,-39.9,-37.1,-34.3],-33.0,H,['car','car','car','car','van']),...bays([-44,-41.2,-38.4,-35.6],-24.6,-H),
 W('person',6.8,3.6),W('person',-1.2,6.7),W('person',7.2,8.2),...interior];
// woodchip areas, shed-local
// Kept close: only the ground people use in front of the canopy, round the saunas and (Phase 2) the fire circle
const chip={phase1:[[-4.6,5.8],[-4.2,7.2],[0.6,7.8],[2,9.6],[6,9.9],[10.8,10.4],[11.2,5],[12.1,4.6],[12.1,2.6],[11.1,1.8],[11,-4.2],[8.2,-4.3],[6.7,-1.8],[6.7,3],[5.4,5.8]],
 phase2:[[-5.4,5.8],[-7.6,8.6],[-7.6,13.4],[-5.4,15.4],[0.4,15.2],[2.8,12.2],[7.6,11.8],[7.9,14.6],[10.9,14.6],[11.1,5],[13,4.6],[13,2.6],[12.1,1],[11,0.2],[11,-4.2],[8.2,-4.3],[6.7,-1.8],[6.7,3],[5.4,5.8]]};
// ---------- checks ----------
const man=(()=>{const t=fs.readFileSync(R+'models/popup/manifest.js','utf8');return JSON.parse(t.slice(t.indexOf('[',t.indexOf('POPUP_MODELS')),t.lastIndexOf(']')+1))})();
const SZ=Object.fromEntries(man.map(m=>[m.key,[m.size[0],m.size[2],0,0]]));
Object.assign(SZ,{barrel:[3,2.2,0,0],hottub:[2.2,2.2,0,0],shower:[1,1,0,0],table:[1.8,1.5,0,0],firepit:[1,1,0,0],planter:[1.2,.5,0,0],tree:[.6,.6,0,0],person:[.4,.4,0,0]});
SZ.changing_area=SZ.changing_area||[2.6,1.85,0,0];SZ.plunge=[1.89,1.23,0,.31];SZ.plunge_round=[1.89,2.44,0,.305];SZ.trailer=[5.7,2.26,0,0];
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
const E=(()=>{const m=fs.readFileSync(R+'index.html','utf8').match(/const TOILET=\{depth:([\d.]+)/);return 6.5-m[1]-.1})();// face of the toilet's inner wall
const shed=boxL(-6.5,-2.75,6.5,2.75),inner=boxL(-6.4,-2.65,E,2.65),posts=[-6.2,-3.1,0,3.1,6.2].map(x=>{const p=W('',x,6.1);return sq(p[1],p[2],.13,A)});
// the open doorway (DOORWAY in index.html): keep its whole width clear outside, and the leaves folded back:
// flat against the wall, or straight out where there is no wall left beside the opening
const [L,Rt]=(()=>{const m=fs.readFileSync(R+'index.html','utf8').match(/const DOORWAY=\{x:([-\d.]+),w:([\d.]+)/);return[+m[1]-m[2]/2,+m[1]+m[2]/2]})();
const doors=[boxL(L,2.75,Rt,4.5),L-(Rt-L)/4<-6.5?boxL(-6.47,2.75,-6.33,4.4):boxL(L-(Rt-L)/4,2.75,L,2.95),boxL(Rt,2.75,Rt+(Rt-L)/4+.1,2.95)];
const keepClear={'the way in':[[Math.max(L,-4.4),-0.5,Rt,2.65]],'the check-in spot':[[-4.2,-2.65,-1.4,-0.6]],'the kitchen':[[E-1.6,0.8,E,2.6],[E-1,-0.1,E,0.8]],'the shelves or pale door':[[E-.35,-2.6,E,-1.15],[E-1,-1.1,E,-0.1]]};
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
 const toilet=boxL(6.55,0.9,8.4,2.9);for(const s2 of solids)if(!PLAT.has(s2.k)&&sat(s2.P,toilet))out.push(`blocks the toilet door: ${tag(s2)}`);
 for(const s2 of solids){const inside=s2.P.every(p=>inPoly(p,inner));if(inside){for(const [n,bs] of Object.entries(keepClear))for(const q of bs)if(sat(s2.P,boxL(...q)))out.push(`inside, in ${n}: ${tag(s2)}`);continue}
  if(!inside&&sat(s2.P,shed))out.push(`hits the shed: ${tag(s2)}`);
  if(!PLAT.has(s2.k))posts.forEach(p=>{if(sat(s2.P,p))out.push(`hits a canopy post: ${tag(s2)}`)});
  if(!PLAT.has(s2.k))doors.forEach(p=>{if(sat(s2.P,p))out.push(`blocks a door: ${tag(s2)}`)});
  for(const [x,z] of [...pl.trees,...(pl.belt||[])]){const r=PLAT.has(s2.k)?.5:1.0;if(sat(s2.P,sq(x,z,r)))out.push(`within ${r} m of a tree at ${x},${z}: ${tag(s2)}`)}
  for(const [m,x,z] of props){if(sat(s2.P,sq(x,z,m==='mural_wall'?3.7:.8)))out.push(`hits ${m}: ${tag(s2)}`)}
  if(BOUND&&!s2.P.every(p=>inPoly(p,BOUND)))out.push(`outside the boundary: ${tag(s2)}`);
  if(hard&&['car','van'].includes(s2.k)&&!s2.P.every(p=>hard(p[0],p[1])>.62))out.push(`not fully on hard standing: ${tag(s2)}`)}
 console.log(name,L.length,'objects;',out.length?out.join('\n  '):'no clashes');return out.length}
const bad=check('phase1',p1)+check('phase2',p2);
const cw=p=>p.map(([x,z])=>W('',x,z).slice(1,3));
fs.writeFileSync(path.join(__dirname,'defaults.txt'),' phase1:'+JSON.stringify(p1)+',\n phase2:'+JSON.stringify(p2));
fs.writeFileSync(path.join(__dirname,'chip.txt'),JSON.stringify({phase1:cw(chip.phase1),phase2:cw(chip.phase2)}));
process.exitCode=bad?1:0;
