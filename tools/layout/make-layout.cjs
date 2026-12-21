// Source of the Phase 1 and Phase 2 default layouts and woodchip outlines in index.html, with a clash check.
// Positions are written in shed-local metres (x along the shed toward its east end, z out from the shed centre toward the canopy)
// and turned by the shed's angle (SHED in index.html) into site metres. Run: node tools/layout/make-layout.cjs  (npm i pngjs first to also check cars are on hard standing).
// It prints any clash (objects overlapping each other, the shed, canopy posts, doors, trees, props, or lying outside the boundary)
// and writes defaults.txt and chip.txt beside this file, to paste into DEFAULTS and CHIP in index.html.
const fs=require('fs'),path=require('path');const PI=Math.PI,H=PI/2;
const R=path.join(__dirname,'..','..')+path.sep;
// the shed's place, turn and size, the veranda and its posts, all from index.html
const HTML=fs.readFileSync(R+'index.html','utf8'),num=(o,k)=>+HTML.match(new RegExp('const '+o+'=\\{[^}]*\\b'+k+':(-?[\\d.]+)'))[1];
const SX=num('SHED','x'),SZ0=num('SHED','z'),HL=num('SHED','L')/2,VW=num('VERANDA','west'),VD=num('VERANDA','depth'),NP=num('VERANDA','posts');
const A=num('SHED','turn')*PI/180,c=Math.cos(A),s=Math.sin(A);
const W=(k,x,z,r=0)=>[k,+(SX+x*c+z*s).toFixed(2),+(SZ0-x*s+z*c).toFixed(2),+((r+A)%(2*PI)).toFixed(3)];
const toLocal=(x,z)=>[(x-SX)*c-(z-SZ0)*s,(x-SX)*s+(z-SZ0)*c];
// ---------- layouts (shed-local unless written as plain arrays) ----------
// Inside the shed. Left as you walk in from the canopy (the west end): two curtained changing areas side by side.
// Their boarded ends face the canopy and the curtains face along the shed, so nobody outside looks straight in through the wide doorway.
// Kept clear: the way in from both doors, a check-in spot on the north wall opposite them, the kitchen (south-east) and the east gable door.
// The room stops at the toilet's inner wall (TOILET in index.html), with the kitchen in front of it. The cosy corner (rug, low table, beanbags)
// is on the north wall between check-in and the kitchen, which serves water and tea.
const interior=[W('checkin_desk',-2.6,-1.5),W('changing_area',-5.85,1.31,H),W('changing_area',-5.85,-1.31,H),
 W('rug',0.9,-1.35),W('lowtable',0.9,-1.2),W('beanbag',-0.75,-1.1),W('beanbag',0.35,-2.1),W('beanbag',1.45,-2.1),W('beanbag',2.5,-1.1),
 ...[-2.9,0.1,3.1].map(x=>W('festoon_bay',x,0))];
// The canopy floor is bare concrete today (Harry, 21 Dec 2026) and stays that way in the pop-up; only the Vision lays decking over it.
const canopyDeck=[-7.7,-4.7,-1.7,1.3,4.3].map(x=>W('deck',x,4.4));
const canopyLights=[-7.54,-4.32,-1.1,2.12,5.34].flatMap(x=>[W('festoon_bay',x,3.4),W('festoon_bay',x,5.3)]);
// How it is meant to work. Guests arrive over the yard slab at the west end, check in at the open doorway, change on the left inside, then walk along the
// canopy (step-free) to rinse, sauna and plunge at the east end, and rest at the west end of the canopy or by the fire. East of LIMIT it is all bramble.
// Canopy: seating at the west end leaves the corner open to come in from the yard; the plunge tubs face the sauna doors, with a 1.3 m route behind them.
const seating=[W('rug',-3.6,5.1),W('lowtable',-3.6,5.1),W('chair',-4.85,5.1,H),W('chair',-2.35,5.1,-H)];
const tubs=[W('plunge',2.6,4.7),W('plunge',4.6,4.7),W('signpost',6.1,4.9,H)];
// The two hired Wildwood saunas stand side by side on the level slab in front of the canopy: doors to the tubs, windows to the open grass, 1.5 m apart.
const saunas=[W('sauna_black',3.9,9.95,-H),W('sauna_blue',7.55,10.45,-H)];
// Hot and cold showers at the canopy's east corner, beside the toilet's plumbing and the sauna doors; boardwalk on to the toilet door.
const showers=[W('shower',8.25,4.75),W('shower',8.25,5.8)];
// Vision only: in the pop-up the toilet end is woodchip
const toiletWalk=[W('boardwalk',7.05,3.6),W('boardwalk',8.0,1.75,H)];
// cycle parking on the yard slab by the west gable (Phase 1), or inside the yard wall (Phase 2)
const bikes=[W('bikerack',-9.4,-2.4),W('bike',-9.4,-2.9),W('bike',-9.4,-1.9,PI)];
const bikesYard=[W('bikerack',-14.9,-8.6),W('bike',-14.9,-9.1),W('bike',-14.9,-8.1,PI)];
// Phase 2: food and coffee on the level yard behind the shed (the graffiti side). Hatches face the shed, with 2.5 m kept clear for queues, then a row of tables.
// The yard has no made-up vehicle way in yet: see the note in the pull request.
const food=[W('coffee_truck',-10.6,-10.4),W('taco_trailer',-4.9,-10.6),W('menu_board',-7.6,-9.3),W('bin',-1.9,-9.4),
 ...[-13.2,-10.1,-7,-3.9,-0.8].flatMap((x,i)=>[W('table',x,-5.5),...(i%2?[]:[W('parasol',x,-5.5)])]),W('festoon',-8.5,-7.0),W('planter',-15.0,-5.5,H),W('planter',1.2,-5.8,H)];
// Double willow wall packed with soil, against the Portway noise: two flowing curves with one covered way in between them. The line is in willow-wall.cjs
const WILLOW=require('./willow-wall.cjs'),wall=WILLOW.pieces();
const signA=['sign',-22.5,-13.5,-2.36];
const bays=(xs,z,r,kinds)=>xs.map((x,i)=>[kinds?.[i]||'car',x,z,r]);
const C=[-1.65,9.2],RR=1.8;
const fire=[W('firepit',...C),...[1.55,2.5,3.6,4.8,5.95].map(a=>W('chair',C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI)),W('woodstore',0.9,7.0)];
const core=(deck,walk)=>[...deck,...canopyLights,...seating,...tubs,...saunas,...showers,...walk,...fire];
// 15 people in each phase: arriving, at the check-in desk, having tea, by the tubs and saunas, round the fire and under the canopy
const P=(x,z,r=0)=>W('person',x,z,r),sit=(x,z,r=0)=>W('person_seated',x,z,r),byFire=a=>sit(C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI);
const everyone=[W('person_host',-2.6,-2.25),P(-2.6,-0.7,PI),P(1.8,0.1,PI),P(3.6,3.6),P(5.8,6.7,PI),sit(-4.85,5.1,H),byFire(1.55),byFire(3.6)];
const people1=[...everyone,P(-14.6,2.35,H-.4),P(-20.8,-1.4,H),P(2.8,0.3,H),P(-10.9,-1.6,H),P(6.6,3.6,H),sit(-2.35,5.1,-H),byFire(5.95)];
// ---------- Phase 2, the eco Vision for 30 guests (Harry, 21 Dec 22:12) ----------
// Four saunas face one another across a small court, COURT, 3.6 m across: the hired Black (5) on the level slab to the north, the Blue (10) on the
// level strip to the south, and two 8-seat barrel saunas east and west on timber cradles and ground screws, which cope with the gentle bank there.
// 5 + 10 + 8 + 8 = 31 seats. It only fits here: the trees and willow wall are to the west and the bramble LIMIT to the east, 13.3 m apart.
const COURT=[2.2,12.7],CR=1.6;
const saunas2=[W('barrel_sauna',COURT[0]+.25,COURT[1]-CR-2.0,H),W('barrel_sauna',COURT[0]-.25,COURT[1]+CR+2.0,-H),
 W('barrel_sauna',COURT[0]+CR+2.0,COURT[1]+.25,-.12),W('barrel_sauna',COURT[0]-CR-2.0,COURT[1]-.25,PI+.12)];
// A third plunge tub under the veranda (all three moved up to clear the doorway), and the wood-fired hot tub (5) in the pocket between the Black sauna,
// the east barrel and the showers: open sky for the flue, logs beside it. The fire circle keeps four chairs; the fifth would sit against the Black sauna.
const tubs2=[W('plunge',1.0,4.7),W('plunge',3.0,4.7),W('plunge',5.0,4.7),W('signpost',6.3,4.9,H),W('hottub_wood',6.7,9.4,.25),W('woodstore',6.1,6.95),W('log_bench',5.9,11.5,.3)];
const fire2=[W('log_seat',0.0,9.75,1),W('habitat_pile',-2.7,20.6,.5),W('habitat_pile',4.4,23.6,2),W('firepit',...C),...[2.5,3.6,4.8,5.95].map(a=>W('chair',C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI))];
// Behind the shed (the graffiti side) the yard becomes a small court: the coffee stall on the north side and the taco stall on the east, both reclaimed
// timber with green roofs in place of the truck and trailer; the Snug, a small warm cabin, on the west side facing them; tables in the middle.
// Three more changing booths stand in the lane behind the Snug. The composting toilets are tucked into the bank south-east of the saunas,
// where their chambers can sit in the slope; a woodchip path leads to them from the court.
// The way in from the car park boardwalk is the gap between the end of the willow wall and the coffee stall.
const yard2=[W('snug',-12.7,-8.7,H),W('changing3',-16.35,-7.9,H),W('compost_loo',5.6,19.7,PI+.5),W('eco_stall_coffee',-4.65,-10.0),W('eco_stall_taco',0.1,-7.2,-H),
 W('menu_board',-7.3,-7.4),W('bin',-7.6,-10.6),...[-8.2,-5.9,-3.6].flatMap(x=>[W('table',x,-4.7)]),W('bikerack',-8.7,-1.6),W('bike',-8.7,-2.1),W('bike',-8.7,-1.1,PI)];
// 50 people (Harry, 21 Dec 22:14): 30 from the session under way, and 20 arriving from the car park for the changeover. Lighter figures keep phones quick.
const Q=(x,z,r=0)=>W('person_lite',x,z,r),qs=(x,z,r=0)=>W('person_seated_lite',x,z,r),qFire=a=>qs(C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI);
const session=[
 Q(1.7,13.6,H),Q(2.9,14.9,-2.2),Q(1.9,15.0,2.6),Q(3.0,13.4,-.6),               // in the court between rounds
 Q(4.5,8.3,H),Q(8.0,11.3,PI+.5),Q(6.9,12.2,PI),qs(5.9,11.5,PI+.3),                 // by the hot tub
 Q(2.0,3.6),Q(4.0,3.6),Q(6.0,3.7,.3),Q(7.3,5.3,H),                                // plunge tubs and showers
 qFire(2.5),qFire(3.6),qFire(5.95),Q(-0.3,6.6,PI+.6),                             // round the fire
 qs(-4.85,5.1,H),qs(-2.35,5.1,-H),Q(-6.6,4.9,H),                                  // under the veranda
 Q(1.8,0.1,PI),Q(2.8,0.3,H),Q(0.9,0.3,.4),                                      // tea and the cosy corner inside
 Q(-9.2,-7.3,-H),Q(-8.9,-9.3,-H+.5),Q(-15.4,-5.9,PI),                            // at the Snug and the changing booths
 Q(-4.8,-7.2,PI),Q(-3.0,-7.0,H),qs(-8.2,-5.38),qs(-5.9,-4.02,PI),qs(-3.6,-5.38)];  // coffee, tacos and the tables
const arriving=[
 ['person_lite',-58.5,-62,0],['person_lite',-57.6,-52.5,.2],['person_lite',-58.6,-51.8,0],['person_lite',-55,-41,.5],['person_lite',-48.5,-28.5,H],['person_lite',-47.4,-27.6,H],
 ['person_lite',-41,-28,H],['person_lite',-36.5,-27.6,H],['person_lite',-35.6,-28.6,H],['person_lite',-29.5,-26.5,H-.3],['person_lite',-25.6,-24.2,H-.4],
 ['person_lite',-22.3,-20.3,2.07],['person_lite',-20.6,-17.2,2.07],['person_lite',-18.9,-14.0,2.07],
 Q(-12.9,-15.1,H),Q(-10.2,-14.9,H),Q(-7.7,-13.0,.6),Q(-7.8,-9.4,0),Q(-10.3,0.2,.3),Q(-2.6,-0.7,PI),Q(-3.5,0.4,PI-.3)];
const people2=[...session,...arriving,W('person_host',-2.6,-2.25)];
// 30 cars on the paved area (Harry): 12 on the T-arm in two rows with a 6 m aisle, and 18 nose-in along the west edge of the strip.
// The east side of the strip stays clear to drive and walk; the boardwalk's foot stays clear at the east end of the arm.
const cars2=[...bays([-45.5,-42.7,-39.9,-37.1,-34.3],-33.0,H),...bays([-48.4,-45.8,-43.2,-40.6,-38,-35.4,-32.8],-22.7,-H),
 ...Array.from({length:18},(_,i)=>{const z=-42-2.6*i;return['car',+(-60.5+(z+40)*.0583).toFixed(2),z,PI]})];
const p1=[...core([],[]),signA,...bikes,...bays([-45.5,-42.7,-39.9],-33.0,H),...people1,...interior];
const walk=(x0,z0,x1,z1)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.round(d/2.4),ux=(x1-x0)/d,uz=(z1-z0)/d,r=Math.atan2(-uz,ux);return Array.from({length:n},(_,k)=>['boardwalk',+(x0+ux*(1.2+2.4*k)).toFixed(1),+(z0+uz*(1.2+2.4*k)).toFixed(1),+r.toFixed(2)])};
// The veranda keeps its concrete floor in the Vision too: nothing new is built that the site doesn't need.
const p2=[...canopyLights,...seating,...tubs2,...saunas2,...showers,...toiletWalk,...fire2,...yard2,...wall,
 signA,['sign',-62,-100,PI],...walk(-23.5,-22.5,-17.6,-11.6),...cars2,...people2,...interior];
// Woodchip areas, shed-local: one outline per phase, or a list of outlines that join where they overlap.
// Vision: kept close, the strip between canopy and saunas and the fire circle.
const front=[[-4.6,5.8],[-4.5,8.2],[-4,11.4],[-2.6,12],[-1.6,10.6],[0.4,10.4],[1.6,9.4],[2,7.7],[8.7,7.4],[8.6,6.2],[7.7,6.3],[7.6,4.3],[6.7,4.3],[6.6,5.8]];
// Pop-up: everywhere guests walk or sit outdoors (Harry, 21 Dec 2026), but not on the concrete under the canopy, in the trees or in the bramble.
// All the open ground in front of the canopy, round the saunas and fire, and up past the showers to the toilet door
const wide=[[-8.4,6.45],[7.4,6.45],[7.4,.7],[8.5,.7],[8.5,6.4],[8.65,9],[9,14.4],[4,14.7],[0,13.6],[-2.6,12.8],[-4.2,11.4],[-5.1,9.2],[-6.9,7.3]];
// the arrival corner by the west gable, with the bikes
const arrival=[[-9.75,6.1],[-9.75,2.6],[-7.4,2.4],[-7.4,-4],[-11.2,-4],[-12.6,-1],[-15.2,.9],[-14.6,2.9],[-12.6,3.9]];
// Edge of the trees south-west of the canopy, and the 1.5 m wide gate path (site metres, from the LiDAR): keep both clear.
const WOOD=[[-20,4.1],[-18,3.1],[-16,4.8],[-14,5.4],[-12,5.2],[-10,5.6],[-8,6],[-6,7.2],[-4,7.2],[-2,8.4],[0,10.6],[2,15.4],[2,30],[-20,30]];
const GATE=[[-6.4,5.4],[-10,4.5],[-14,4],[-17.5,2.6],[-20.5,2.3],[-24.3,3.7],[-29.5,5.6],[-33,8.2],[-39,12.2],[-46,13.3],[-50.2,11.8]];
// and the gate path, 1.8 m wide, from the veranda to the tarmac at the Portway gate
const pathChip=(half=>{const side=k=>GATE.map(([x,z],i)=>{const a=GATE[Math.max(0,i-1)],b=GATE[Math.min(GATE.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]);return toLocal(x-k*half*(b[1]-a[1])/d,z+k*half*(b[0]-a[0])/d)});return[...side(1),...side(-1).reverse()]})(.9);
// Vision: nothing ruled. Rounded patches at the fire, the court between the saunas and the hot tub, joined by winding paths, one of them on to the
// composting toilets; a wavy-edged strip along the veranda. Everything else is left to grow.
const blob=(cx,cz,r,k)=>Array.from({length:28},(_,i)=>{const a=i/28*2*PI,q=r*(1+.1*Math.sin(3*a+k)+.06*Math.sin(5*a+2*k));return[cx+q*Math.cos(a),cz+q*Math.sin(a)]});
const ribbon=(pts,hw)=>{const l=WILLOW.curve(pts).filter((_,i)=>i%8===0),side=k=>l.map(([x,z],i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]),w=hw*(1+.18*Math.sin(i*.9+k));return[x-k*w*(b[1]-a[1])/d,z+k*w*(b[0]-a[0])/d]});return[...side(1),...side(-1).reverse()]};
const strip=[[-4.8,5.8],[6.6,5.8],[6.7,4.3],[7.6,4.3],[7.7,6.2],[8.6,6.2],...Array.from({length:28},(_,i)=>{const x=8.7-13.5*i/27;return[x,6.95+.32*Math.sin(x*1.3)+.15*Math.sin(x*2.9+1)]})];
const paths2=[ribbon([[4.4,6.6],[4.35,8.6],[4.05,10.8],[3.4,12.5],[2.6,13.5]],.65),ribbon([[0.3,6.6],[0.7,8.5],[0.85,11],[1.5,12.9]],.6),
 ribbon([[3.2,15.3],[3.6,16.8],[4.3,17.8],[4.9,18.4]],.55)];
const chip2=[strip,blob(...C,2.7,1),blob(...COURT,2.3,2),blob(6.4,9.5,2.15,3),...paths2];
const chip={phase1:[wide,arrival,pathChip],phase2:chip2};
const rings=p=>typeof p[0][0]==='number'?[p]:p;
const toPath=(x,z,way=GATE)=>Math.min(...way.slice(1).map(([c,e],i)=>{const [a,b]=way[i],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));return Math.hypot(x-a-t*(c-a),z-b-t*(e-b))}));
// Harry, 21 Dec: nothing east of the old plunge tubs, it is bramble. Outside the toilet door only a 1.8 m strip is clear.
const LIMIT=(x,z)=>z<-2.75?7.2:z<6?8.8:8.83+.0735*(z-7.08);
// ---------- checks ----------
const man=(()=>{const t=fs.readFileSync(R+'models/popup/manifest.js','utf8');return JSON.parse(t.slice(t.indexOf('[',t.indexOf('POPUP_MODELS')),t.lastIndexOf(']')+1))})();
const SZ=Object.fromEntries(man.map(m=>[m.key,[m.size[0],m.size[2],0,0]]));
Object.assign(SZ,{barrel:[3,2.2,0,0],hottub:[2.2,2.2,0,0],shower:[1,1,0,0],table:[1.8,1.5,0,0],firepit:[1,1,0,0],planter:[1.2,.5,0,0],tree:[.6,.6,0,0],person:[.6,.6,0,0],person_seated:[.65,.84,0,0]});
for(const [k,s] of Object.entries({coffee_truck:[4.9,2],taco_trailer:[4.4,2.1],parasol:[.3,.3],menu_board:[.6,.6],bin:[.6,.6],checkin_desk:[1.6,.7],person_host:[.55,.57]}))SZ[k]=SZ[k]||[...s,0,0];SZ.parasol=[.1,.1,0,0];
SZ.earthwall=[4,.5,0,0];SZ.earthcurve=[2,.5,0,0];SZ.changing_area=SZ.changing_area||[2.6,1.85,0,0];SZ.plunge=[1.89,1.23,0,.31];SZ.plunge_round=[1.89,2.44,0,.305];SZ.trailer=[5.7,2.26,0,0];
// hired saunas: the ramp reaches past the origin toward -X, so the footprint is off-centre
SZ.barrel_sauna=[4.57,2.35,-.285,0];SZ.hottub_wood=[3.21,2.0,-.1,0];SZ.eco_stall_coffee=SZ.eco_stall_taco=[4.74,3.97,0,.26];SZ.snug=[6.76,5.32,0,.4];SZ.compost_loo=[3.72,3.1,0,.32];
SZ.habitat_pile=[2.3,1.5,0,0];SZ.person_lite=SZ.person;SZ.person_seated_lite=SZ.person_seated;SZ.bikerack=[1.1,2.1,0,0];SZ.bike=[1.75,.5,0,0];SZ.sauna_blue=[6.34,2.01,-.695,0];SZ.sauna_black=[5.49,1.81,-.62,0];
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
const E=(()=>{const m=fs.readFileSync(R+'index.html','utf8').match(/const TOILET=\{depth:([\d.]+)/);return HL-m[1]-.1})();// face of the toilet's inner wall
const shed=boxL(-HL,-2.75,HL,2.75),inner=boxL(.1-HL,-2.65,E,2.65),x0=-HL-VW+.15,posts=[[x0,2.87],...Array.from({length:NP},(_,i)=>[x0+i*(HL+.1-.15-x0)/(NP-1),2.6+VD])].map(([x,z])=>{const p=W('',x,z);return sq(p[1],p[2],.13,A)});
// the open doorway (DOORWAY in index.html): keep its whole width clear outside, and the leaves folded back:
// flat against the wall, or straight out where there is no wall left beside the opening
const [L,Rt]=(()=>{const m=fs.readFileSync(R+'index.html','utf8').match(/const DOORWAY=\{x:([-\d.]+),w:([\d.]+)/);return[+m[1]-m[2]/2,+m[1]+m[2]/2]})();
const doors=[boxL(L,2.75,Rt,4.5),L-(Rt-L)/4<-HL?boxL(L-.15,2.75,L-.01,2.8+(Rt-L)/4):boxL(L-(Rt-L)/4,2.75,L,2.95),boxL(Rt,2.75,Rt+(Rt-L)/4+.1,2.95)];
const keepClear={'the way in':[[Math.max(L,-3.5),-0.5,Rt,2.65]],'the check-in spot':[[-4.2,-2.65,-1.4,-0.6]],'the kitchen':[[E-1.6,0.8,E,2.6],[E-1,-0.1,E,0.8]],'the shelves or pale door':[[E-.35,-2.6,E,-1.15],[E-1,-1.1,E,-0.1]]};
const hard=(()=>{const {PNG}=(()=>{try{return require('pngjs')}catch(e){return {}}})();if(!PNG)return null;const im=PNG.sync.read(fs.readFileSync(R+'models/realism/ground-a.png'));const t=JSON.parse(fs.readFileSync(R+'terrain.json'));const x0=t.ox-t.w/2,z0=t.oz-t.d/2;
 return(x,z)=>{const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2);return i<0||j<0||i>=im.width||j>=im.height?0:im.data[(j*im.width+i)*4]/255}})();
const BOUND=(()=>{const m=fs.readFileSync(R+'index.html','utf8').match(/const BOUNDARY=(\[\[.*?\]\]);/);return m?JSON.parse(m[1]):null})();
const PPL=new Set(['person','person_seated','person_lite','person_seated_lite','person_host','checkin_desk']);// meant to be in the check-in spot and doorways
// the Vision's visitors walk round the end of the willow wall instead of straight along the mapped path
function check(name,L){const way=name==='phase2'?[...WILLOW.curve(WILLOW.WAY_IN).reverse(),...GATE.slice(GATE.findIndex(p=>p[0]===-20.5))]:GATE;const out=[];const PLAT=new Set(['deck','boardwalk']),FLAT=new Set(['rug','festoon_bay']);
 const items=L.map((o,i)=>({o,i,k:o[0],P:o[0]==='festoon'?null:rect(o)}));
 const solids=[];items.forEach(it=>{if(it.k==='festoon'){[-5,5].forEach(d=>{const cr=Math.cos(it.o[3]),sr=Math.sin(it.o[3]);solids.push({...it,k:'festoon post',P:sq(it.o[1]+d*cr,it.o[2]-d*sr,.1)})})}else if(!FLAT.has(it.k))solids.push(it)});
 const plats=solids.filter(s=>PLAT.has(s.k)),things=solids.filter(s=>!PLAT.has(s.k));
 const tag=s=>`${s.k}@${toLocal(s.o[1],s.o[2]).map(v=>v.toFixed(1))}`;
 for(let a=0;a<plats.length;a++)for(let b=a+1;b<plats.length;b++)if(sat(plats[a].P,plats[b].P))out.push(`platforms overlap: ${tag(plats[a])} / ${tag(plats[b])}`);
 for(let a=0;a<things.length;a++)for(let b=a+1;b<things.length;b++)if(sat(things[a].P,things[b].P)&&!(/^earth/.test(things[a].k)&&things[a].k===things[b].k)&&!(things[a].k!==things[b].k&&([things[a].k,things[b].k].every(k=>k==='bike'||k==='bikerack')||[things[a].k,things[b].k].every(k=>k==='table'||k==='parasol')||[things[a].k,things[b].k].some(k=>k.startsWith('person_seated'))&&[things[a].k,things[b].k].some(k=>k==='chair'||k==='table'||k==='bench'||k==='log_bench'))))out.push(`objects overlap: ${tag(things[a])} / ${tag(things[b])}`);
 for(const t of things){const on=t.P.map(p=>plats.some(q=>inPoly(p,q.P)));const touching=plats.some(q=>sat(t.P,q.P));
  if(touching&&!on.every(Boolean)&&!['person','person_seated','person_lite','person_seated_lite','person_host','festoon post'].includes(t.k))out.push(`half on a deck: ${tag(t)}`)}
 const toilet=boxL(HL+.05,0.9,HL+1.8,2.9);for(const s2 of solids)if(!PLAT.has(s2.k)&&sat(s2.P,toilet))out.push(`blocks the toilet door: ${tag(s2)}`);
 items.forEach(it=>{if((it.P||[]).some(p=>{const [x,z]=toLocal(...p);return x>LIMIT(x,z)+.02}))out.push(`past the eastern limit: ${tag(it)}`)});
 items.forEach(it=>{if(!it.P)return;const M=it.P.flatMap((p,i)=>{const q=it.P[(i+1)%4];return[p,[(p[0]+q[0])/2,(p[1]+q[1])/2]]}).concat([it.o.slice(1,3)]);
  if(!['tree','festoon_bay','deck','earthcurve'].includes(it.k)&&it.o[1]>-21&&M.some(p=>inPoly(p,WOOD)))out.push(`in the trees: ${tag(it)}`);
  if(!['person','person_seated','person_lite','person_seated_lite','boardwalk','deck','festoon_bay'].includes(it.k)&&M.some(p=>toPath(...p,way)<.75))out.push(`on the gate path: ${tag(it)}`)});
 for(const s2 of solids){const inside=s2.P.every(p=>inPoly(p,inner));if(inside&&!PPL.has(s2.k)){for(const [n,bs] of Object.entries(keepClear))for(const q of bs)if(sat(s2.P,boxL(...q)))out.push(`inside, in ${n}: ${tag(s2)}`);continue}
  if(!inside&&sat(s2.P,shed))out.push(`hits the shed: ${tag(s2)}`);
  if(!PLAT.has(s2.k))posts.forEach(p=>{if(sat(s2.P,p))out.push(`hits a canopy post: ${tag(s2)}`)});
  if(!PLAT.has(s2.k)&&!PPL.has(s2.k))doors.forEach(p=>{if(sat(s2.P,p))out.push(`blocks a door: ${tag(s2)}`)});
  for(const [x,z] of [...pl.trees,...(pl.belt||[])]){const r=PLAT.has(s2.k)?.5:1.0;if(sat(s2.P,sq(x,z,r)))out.push(`within ${r} m of a tree at ${x},${z}: ${tag(s2)}`)}
  for(const [m,x,z] of props){if(sat(s2.P,sq(x,z,m==='mural_wall'?3.7:m==='info_board'?.6:.8)))out.push(`hits ${m}: ${tag(s2)}`)}
  if(BOUND&&!s2.P.every(p=>inPoly(p,BOUND)))out.push(`outside the boundary: ${tag(s2)}`);
  if(hard&&['car','van'].includes(s2.k)&&!s2.P.every(p=>hard(p[0],p[1])>.62))out.push(`not fully on hard standing: ${tag(s2)}`)}
 console.log(name,L.length,'objects;',out.length?out.join('\n  '):'no clashes');return out.length}
// ---------- Vision planting: wild clumps round the foot of the willow wall, the saunas, the cabins and the paths, and loose in the open grass ----------
// Native and suited to a Bristol reserve on made ground: meadow tussocks left standing, sedge and fern, dogwood, and hazel on the outside of the wall.
// Nothing is planted on woodchip, on the ways in, on the yard where people queue and sit, within reach of a door, or in the bramble.
const wild2=(()=>{let sd=4242;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,pick=l=>l[Math.floor(rnd()*l.length)];
 const solid=p2.filter(o=>SZ[o[0]]&&!/^person|festoon|rug|earthcurve/.test(o[0])).map(rect),chips=chip2.map(p=>p.map(([x,z])=>W('',x,z).slice(1,3)));
 const way=[...WILLOW.curve(WILLOW.WAY_IN),...GATE],keep=[boxL(-HL-VW-.8,-3.2,HL+2,6.2),boxL(-10.4,-9.4,-2.3,-3),boxL(-9.2,-14.6,-6.2,-9),boxL(-17,-5.4,-9.6,3)];
 const near=(x,z,l,d)=>l.some(q=>Math.hypot(q[0]-x,q[1]-z)<d),out=[];
 const tryAt=(kind,x,z)=>{const [lx,lz]=toLocal(x,z),q=sq(x,z,kind==='wild_hazel'?.7:.4);
  if(x>3&&/hazel|dogwood/.test(kind))kind='wild_meadow';   // nothing tall on the east side: it would hide the Old Sneed Park hillside
  if(lx>LIMIT(lx,lz)-.4||near(x,z,way,1.5)||near(x,z,out.map(o=>o.slice(1)),.95)||chips.some(p=>inPoly([x,z],p)||p.some(v=>Math.hypot(v[0]-x,v[1]-z)<.45))||keep.some(p=>inPoly([x,z],p))||solid.some(p=>sat(p,q))||(BOUND&&!inPoly([x,z],BOUND)))return;
  out.push([kind,+x.toFixed(2),+z.toFixed(2),+(rnd()*6.28).toFixed(2)])};
 // both sides of the wall, taller on the outside
 for(const pts of Object.values(WILLOW.RUNS)){const l=WILLOW.steps(WILLOW.curve(pts),1.5);l.slice(1).forEach(([x,z],i)=>{const [a,b]=l[i],d=Math.hypot(x-a,z-b),nx=-(z-b)/d,nz=(x-a)/d;
  for(const k of[1,-1]){const off=k*(.75+rnd()*.5),kind=rnd()<.3?'wild_dogwood':rnd()<.25?'wild_hazel':rnd()<.4?'wild_sedge':'wild_meadow';tryAt(kind,x+nx*off+(rnd()-.5)*.5,z+nz*off+(rnd()-.5)*.5)}})}
 // round the saunas, hot tub, cabins and stalls
 for(const o of p2.filter(o=>/sauna|hottub|snug|stall|loo|changing3|woodstore/.test(o[0]))){const P=rect(o),c=[0,1].map(j=>(P[0][j]+P[2][j])/2);
  P.forEach((p,i)=>{const q=P[(i+1)%4],len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(len/1.5));for(let k=0;k<=n;k++){const x=p[0]+(q[0]-p[0])*k/n,z=p[1]+(q[1]-p[1])*k/n,d=Math.hypot(x-c[0],z-c[1]);
   tryAt(pick(['wild_meadow','wild_meadow','wild_sedge','wild_dogwood']),x+(x-c[0])/d*.75+(rnd()-.5)*.4,z+(z-c[1])/d*.75+(rnd()-.5)*.4)}})}
 // beside the paths and patches
 for(const p of chips)p.forEach(([x,z],i)=>{if(i%3)return;const c=[0,1].map(j=>p.reduce((t,v)=>t+v[j],0)/p.length),d=Math.hypot(x-c[0],z-c[1]);tryAt(pick(['wild_meadow','wild_sedge','wild_meadow']),x+(x-c[0])/d*.8,z+(z-c[1])/d*.8)});
 // loose in the open grass south of the saunas
 for(let i=0;i<60;i++){const p=W('',-3+rnd()*12,15+rnd()*9.5);tryAt(pick(['wild_meadow','wild_meadow','wild_dogwood','wild_hazel','wild_sedge']),p[1],p[2])}
 return out})();
console.log('phase2 planting:',wild2.length,'clumps');
for(const [k,p] of Object.entries(chip))if(rings(p).flat().some(([x,z])=>x>LIMIT(x,z)))console.log(k,'woodchip past the eastern limit');
const bad=check('phase1',p1)+check('phase2',p2);
const cw=p=>typeof p[0][0]==='number'?p.map(([x,z])=>W('',x,z).slice(1,3)):p.map(cw);
p2.push(...wild2);
fs.writeFileSync(path.join(__dirname,'defaults.txt'),' phase1:'+JSON.stringify(p1)+',\n phase2:'+JSON.stringify(p2));
fs.writeFileSync(path.join(__dirname,'chip.txt'),JSON.stringify({phase1:cw(chip.phase1),phase2:cw(chip.phase2)}));
if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify(p2.filter(o=>SZ[o[0]]).map(o=>({k:o[0],p:rect(o).map(p=>toLocal(...p))}))));
process.exitCode=bad?1:0;
