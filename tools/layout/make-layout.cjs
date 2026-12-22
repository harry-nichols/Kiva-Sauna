// Source of the Pop-up (phase1), Growth (growth) and Vision (phase2) default layouts and woodchip outlines in index.html, with a clash check.
// Positions are written in shed-local metres (x along the shed toward its east end, z out from the shed centre toward the canopy)
// and turned by the shed's angle (SHED in index.html) into site metres. Run: node tools/layout/make-layout.cjs  (npm i pngjs first to also check cars are on hard standing).
// It prints any clash (objects overlapping each other, the shed, canopy posts, doors, trees, props, or lying outside the boundary)
// and writes defaults.txt, extras.txt and chip.txt beside this file, to paste into DEFAULTS, EXTRAS and CHIP in index.html.
const fs=require('fs'),path=require('path');const PI=Math.PI,H=PI/2;
const R=path.join(__dirname,'..','..')+path.sep;
// the shed's place, turn and size, the veranda and its posts, all from index.html
const HTML=fs.readFileSync(R+'index.html','utf8'),num=(o,k)=>+HTML.match(new RegExp('const '+o+'=\\{[^}]*\\b'+k+':(-?[\\d.]+)'))[1];
const SX=num('SHED','x'),SZ0=num('SHED','z'),HL=num('SHED','L')/2,VW=num('VERANDA','west'),VD=num('VERANDA','depth'),NP=num('VERANDA','posts');
const A=num('SHED','turn')*PI/180,c=Math.cos(A),s=Math.sin(A);
const W=(k,x,z,r=0)=>[k,+(SX+x*c+z*s).toFixed(2),+(SZ0-x*s+z*c).toFixed(2),+((r+A)%(2*PI)).toFixed(3)];
const toLocal=(x,z)=>[(x-SX)*c-(z-SZ0)*s,(x-SX)*s+(z-SZ0)*c];
// The 1.5 m wide gate path (site metres, from the LiDAR)
const GATE=[[-6.4,5.4],[-10,4.5],[-14,4],[-17.5,2.6],[-20.5,2.3],[-24.3,3.7],[-29.5,5.6],[-33,8.2],[-39,12.2],[-46,13.3],[-50.2,11.8]];
// ---------- layouts (shed-local unless written as plain arrays) ----------
// Inside the shed. Left as you walk in from the canopy (the west end): two curtained changing areas side by side.
// Their boarded ends face the canopy and the curtains face along the shed, so nobody outside looks straight in through the wide doorway.
// Kept clear: the way in from both doors, a check-in spot on the north wall opposite them, the kitchen (south-east) and the east gable door.
// The room stops at the toilet's inner wall (TOILET in index.html), with the kitchen in front of it. The cosy corner (rug, low table, beanbags)
// is on the north wall between check-in and the kitchen, which serves water and tea.
// Everything inside is placed from the walls, so it follows the shed when SHED, DOORWAY or TOILET change after the tape survey:
// N(d) and S(d) are d metres in from the north (graffiti) and south (canopy) walls, Wd(d) from the west gable, Ea(d) from the toilet's
// inner wall, and J(d) is d metres east of the doorway's east jamb.
const HW=num('SHED','W')/2,EW=HL-num('TOILET','depth')-.1,DR=num('DOORWAY','x')+num('DOORWAY','w')/2;
const N=d=>-HW+d,S=d=>HW-d,Wd=d=>-HL+d,Ea=d=>EW-d,J=d=>DR+d;
// Both phases: check-in opposite the doors and two changing areas on the left.
const changing=k=>[W(k,Wd(1.15),1.31,H),W(k,Wd(1.15),-1.31,H)],desk=W('checkin_desk',-2.6,N(1.25));
// Pop-up: a plain desk in the same spot, just inside the doors (Harry, 22 Dec 2026: "add the reception desk to the pop up, but make it very much just a basic desk")
const plainDesk=W('basic_desk',-2.6,N(1.25));
// Vision: a boot bench between the curtains, a mirror beside them, a welcome board and lanterns.
const arrive=[desk,...changing('changing_area'),
 W('shoe_bench',Wd(2.42),0,H),W('mirror_stand',Wd(2.45),N(.25)),W('welcome_board',J(.55),HW+1.0,-H),W('lantern_set',J(.3),HW+.5)];
// Pop-up: the basics only (Harry, 22 Dec 2026: free or very cheap second-hand furniture, no frills or extra comforts, all self-built, canvas
// changing areas). Two plain benches and a low table on the north wall and a trestle tea table in front of the kitchen. The shed's own
// lights do for indoors. 1.6 m stays clear along the south side from the doors to the kitchen.
const LX=2.0;// middle of the sitting area along the shed
// Later that day he asked for "even more basic": what came out is in EXTRAS below, where the Features list can switch it back on.
const interior1=[...changing('changing_canvas'),W('bench',LX-1,N(.55)),W('bench',LX+1,N(.55)),plainDesk];
// Vision: settled and rustic. A built-in banquette and a long oak table on a kilim, woven pendant lamps in place of the festoons,
// a bookcase with two easy chairs on a wool rug, a tea bar with stools in front of the kitchen, cubbies and a robe bay by the door,
// botanical prints and hanging plants. The floor is boarded (shed-inside.js).
const TX=2.35;// middle of the long table
const interior2=[...arrive,
 W('banquette',TX,N(.57)),W('rug_kilim',TX+.3,N(1.5)),W('long_table',TX,N(1.42)),W('bench',TX,N(2.12)),
 ...[-.8,0,.8].map(d=>W('pendant_lamp',TX+d,N(1.42))),W('wall_art',TX+1.0,N(.1)),W('hanging_plant',TX-1.25,N(.35)),W('hanging_plant',TX+1.3,N(.35)),
 W('bookcase',J(-.15),N(.43)),W('rug_berber',J(-.15),N(1.45)),W('armchair',J(-.88),N(1.6),H),W('armchair',J(.68),N(1.6),-H),W('lowtable',J(-.1),N(1.6),H),
 W('floor_lamp',Ea(1.12),N(.42)),W('plant_pot',Ea(.62),N(.95)),
 W('lockers',J(1.05),S(.34),PI),W('hanging_plant',J(1.05),S(.36)),
 W('tea_bar',Ea(2.15),S(1.15),-H),...[.5,1.8].map(d=>W('stool',Ea(2.85),S(d))),W('pendant_lamp',Ea(2.15),S(.7)),W('pendant_lamp',Ea(2.15),S(1.6)),
 W('pendant_lamp',-2.6,N(1.45)),W('pendant_lamp',-3.6,.9),W('pendant_lamp',-1.2,.9)];
// The canopy floor is bare concrete today (Harry, 21 Dec 2026) and stays that way in the pop-up; only the Vision lays decking over it.
const canopyDeck=[-7.7,-4.7,-1.7,1.3,4.3].map(x=>W('deck',x,4.4));
const canopyLights=[-7.54,-4.32,-1.1,2.12,5.34].flatMap(x=>[W('festoon_bay',x,3.4),W('festoon_bay',x,5.3)]);
// Pop-up and Growth: one string of small warm bulbs wound round the veranda's six posts and front rail, instead of lamps (Harry, 22 Dec 2026: "like christmas lights")
// Pop-up: plain canvas over the graffiti, four sheets along the north wall (Harry, 22 Dec 2026: "cover it with some canvas or something")
const sheets=[-5.22,-1.74,1.74,5.22].map(x=>W('wall_canvas',x,-2.83,PI));
const wound=[-9.15,-5.93,-2.71,.51,3.73,6.95].flatMap((x,i,a)=>[W('festoon_post',x,5.8),...(i<a.length-1?[W('festoon_rail',(x+a[i+1])/2,5.9)]:[])]);
// How it is meant to work. Guests arrive over the yard slab at the west end, check in at the open doorway, change on the left inside, then walk along the
// canopy (step-free) to sauna and plunge at the east end, rinse at the slab's west edge, and rest at the west end of the canopy or by the fire. East of LIMIT it is all bramble.
// Canopy: seating at the west end leaves the corner open to come in from the yard; the plunge tubs face the sauna doors, with a 1.3 m route behind them.
const chairs=[W('chair',-4.85,5.1,H),W('chair',-2.35,5.1,-H)],seating=[W('rug',-3.6,5.1),W('lowtable',-3.6,5.1),...chairs];   // the rug and table are Vision only
const tubs=[W('plunge',2.6,4.7),W('plunge',4.6,4.7),W('signpost',6.1,4.9,H)];
// The two hired Wildwood saunas stand side by side along the east side of the paved path that comes up to the slab from the field, with their doors to it
// and to the fire across it (Harry, 22 Dec 2026: "move the portable saunas 90 degrees facing the path leading to the building").
const saunas=[W('sauna_black',5.6,9.2),W('sauna_blue',6.1,12.8)];
// Showers. Harry, 22 Dec 2026: not next to the toilet; "only one bucket plunge shower in each phase", "for growth add another cold shower, and then for vision add
// a hot shower", somewhere "that also has good drainage". The slab in front of the veranda is level to within 5 cm, so water would lie on it. These are at its edge.
// Pop-up: the bucket stands on the bank beyond the fire, exactly where Harry moved it on the site that day (SITE metres). LiDAR: 0.5 m above the paved path.
const bucket1=['bucket_shower',2.21,11.12,1.295];
// Vision (Harry, later on 22 Dec: "move the showers to a better location too"): in a row on the same grass bank as the Pop-up's, straight across the paved path from
// the three sauna doors, backs to the willow wall. LiDAR: 0.5 to 0.7 m above the path, and past them the ground falls about 1 m to the west, under the trees.
const showers2=[W('shower_hot',-3.3,12.7),W('bucket_shower',-3.3,14.5,H),W('shower',-3.3,16.3)];
// Growth: the bucket and the cold shower stand just where the Vision has them (Harry, 22 Dec 19:23: "move the growth showers to the same location that they are in the Vision")
const [,bucket,cold]=showers2;
// Vision only: in the pop-up the toilet end is woodchip
const toiletWalk=[W('boardwalk',7.05,3.6),W('boardwalk',8.0,1.75,H)];
// cycle parking on the yard slab by the west gable (Phase 1), or inside the yard wall (Phase 2)
const bikes=[W('bikerack',-9.4,-2.4),W('bike',-9.4,-2.9),W('bike',-9.4,-1.9,PI)];
const bikesYard=[W('bikerack',-14.9,-8.6),W('bike',-14.9,-9.1),W('bike',-14.9,-8.1,PI)];
// Phase 2: food and coffee on the level yard behind the shed (the graffiti side). Hatches face the shed, with 2.5 m kept clear for queues, then a row of tables.
// The yard has no made-up vehicle way in yet: see the note in the pull request.
const food=[W('coffee_truck',-10.6,-10.4),W('taco_trailer',-4.9,-10.6),W('menu_board',-7.6,-9.3),W('bin',-1.9,-9.4),
 ...[-13.2,-10.1,-7,-3.9,-0.8].flatMap((x,i)=>[W('table',x,-5.5),...(i%2?[]:[W('parasol',x,-5.5)])]),W('festoon',-8.5,-7.0),W('planter',-15.0,-5.5,H),W('planter',1.2,-5.8,H)];
// Double willow wall packed with soil, against the Portway noise: flowing curves with two covered ways in, from the Portway gate and from the meadow. The line is in willow-wall.cjs
const WILLOW=require('./willow-wall.cjs'),wall=WILLOW.pieces();
const signA=['sign',-22.5,-13.5,-2.36];
// The Vision's way in on foot, SITE metres: from the paving at the top of the car park steps, along the outside of the willow wall and round its end into the
// yard. Harry, 22 Dec 2026: "make a more defined path round the barrier, and put a logoed sign up on the wall to show its the entrance". Woodchip, 1.6 m wide,
// between logs laid on the ground, so nothing is dug. The sign hangs on the wall facing the top of the steps, its arrow pointing along the path.
const ENTRY=[[-16.1,-12.8],[-15,-13.15],[-13.4,-13.6],[-11.8,-13.65],[-10.2,-13.35],[-9.4,-12.4],[-9.5,-11.15]],ENTRY_HALF=.8;
const beyond=(line,d)=>line.map(([x,z],i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],q=Math.hypot(b[0]-a[0],b[1]-a[1]);return[x-d*(b[1]-a[1])/q,z+d*(b[0]-a[0])/q]});   // the line moved d metres to its right
const wallSign=['wall_sign',-15.55,-11.68,-2.52];
const bays=(xs,z,r,kinds)=>xs.map((x,i)=>[kinds?.[i]||'car',x,z,r]);
const C=[-1.65,9.2],RR=1.8;
const fire=[W('firepit',...C),...[1.55,2.5,3.6,4.8,5.95].map(a=>W('chair',C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI)),W('log_stack',-4.6,7.5,H)].map(o=>o[0]==='chair'?['reserve_log',...o.slice(1)]:o);   // Pop-up: a named log from a different Trust reserve at each seat
// ---------- built with volunteers and schools (Harry, 22 Dec 2026: natural things the community can build, and enough light) ----------
// Nothing here is dug in: the site is within 250 m of a newt pond, so posts stand on weighted feet or on the slab until an ecologist says otherwise.
// A woven arch on the gate path; the reserve map where the path meets the shed; a bug hotel facing the sun and dead hedges along the back of the arrival
// corner; a woven screen between the tubs and the seating; a peg rail by the tubs. The hedgehog and bird homes are away from the lamps.
const along=(i,t)=>{const [a,b]=[GATE[i],GATE[i+1]];return[+(a[0]+(b[0]-a[0])*t).toFixed(2),+(a[1]+(b[1]-a[1])*t).toFixed(2),Math.atan2(a[0]-b[0],a[1]-b[1])]};
const beside=(k,i,t,d)=>{const [x,z,r]=along(i,t);return[k,+(x+d*Math.cos(r)).toFixed(2),+(z-d*Math.sin(r)).toFixed(2),+(r-Math.sign(d)*H).toFixed(3)]};   // d metres off the gate path, facing it
const community=()=>[(([x,z,r])=>['willow_arch',x,z,+r.toFixed(3)])(along(5,.3)),W('reserve_board',-9.05,1.25,-H),W('bug_hotel',-12.55,-1.75,.62),W('dead_hedge',-14.6,-.55,.62),W('dead_hedge',-11.75,-3.9,1.3),
 W('woven_screen',1.15,4.75,H),W('peg_rail',5.2,3.12),W('hedgehog_home',-14.5,-2.3,2.6),W('bird_box',-10.6,-5.3,2.4)];
// Hooded, warm, motion-sensor lamps where people walk or climb steps in the dark: the gate path, arrivals, sauna steps, showers and toilet door
const safety=()=>[beside('hooded_light',2,.5,1.25),beside('hooded_light',5,.6,1.45),beside('hooded_light',7,.4,1.25),W('hooded_light',-9.2,3.3,-H),W('hooded_light',2.3,10.95,-H),W('hooded_light',7.05,6.5,H),W('hooded_light',7.45,3.3,H)];
// 15 people in each phase: arriving, at the check-in desk, having tea, by the tubs and saunas, round the fire and under the canopy
const P=(x,z,r=0)=>W('person',x,z,r),sit=(x,z,r=0)=>W('person_seated',x,z,r),byFire=a=>sit(C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI);
const everyone=[W('person_host',-2.6,-2.25),P(-2.6,-0.7,PI),sit(LX+.7,N(.62)),P(3.6,3.6),P(5.8,6.7,PI),sit(-4.85,5.1,H),byFire(1.55),byFire(3.6)];
const people1=[...everyone.map(o=>o[0]==='person_seated'&&o[1]===W('',-4.85,5.1)[1]?P(-6.1,5.0,-H):o),P(-14.6,2.35,H-.4),P(-20.8,-1.4,H),P(Ea(2.85),S(1.0),H),P(-10.9,-1.6,H),P(6.6,3.6,H),P(-7.0,5.0,H),byFire(5.95)];
// ---------- Phase 2, the eco Vision for 30 guests (Harry, 21 Dec 22:12) ----------
// Three matching 10-seat barrel saunas (Harry, 21 Dec 23:15), 30 seats, in place of the hired trailers. Harry, 22 Dec, 15:43: "make the saunas back into the 3
// next to each other position. The Newt pond is way further along outside our map, so we are ok". So all three lie side by side along the east side of the paved
// path, doors to it, 1.65 m apart. This replaces that morning's split, which kept every sauna 50 m from the pond's mapped edge: the third is now about 47 m from it.
// The hot tub (5) is in front of the veranda by the plunge tubs. The path stays open, and everything is west of the bramble LIMIT.
const saunas2=[10.75,14.85,18.95].map(z=>W('barrel_sauna',5.6,z,-.06));
const HT=[5.9,7.2],C2=[-1.75,8.65];   // the Vision's fire is half a metre nearer the veranda than the Pop-up's, where it has been since the third sauna stood beside it
const tubs2=[W('plunge',1.0,4.7),W('plunge',3.0,4.7),W('plunge',5.0,4.7),W('signpost',6.3,4.9,H),W('hottub_wood',...HT),W('woodstore',5.6,16.9)];
const FA=[1.5,2.6,3.6,5.4],fire2=[W('firepit',...C2),...FA.map(a=>W('reserve_log',C2[0]+RR*Math.sin(a),C2[1]+RR*Math.cos(a),a+PI))];
// Behind the shed (the graffiti side) the yard becomes a small court: one coffee and taco stand on the east side, reclaimed
// timber with a green roof (Harry, 22 Dec 2026: "remove the coffee building and incorporate into the taco stand"), and nothing on the north side, so the yard is open; the Snug, a small warm cabin, on the west side facing them; tables in the middle.
// Harry, 22 Dec, 15:44: "this is all looking a bit cramped too". The stand is about where Harry had just
// dragged the taco stall, a little further east. The bin is out of the way in.
// Three more changing booths stand in the lane behind the Snug. The composting toilets stand on the car park's tarmac at the foot of the
// steps, doors to the cars (Harry, 22 Dec), off the ground near the newt pond. SITE metres. The chambers can't go into the tarmac, so they stand above it.
// The way in from the car park steps is the gap between the end of the willow wall and the Snug, across the open side of the yard.
const yard2=[W('snug',-12.7,-8.7,H),W('changing3',-16.35,-7.9,H),['compost_loo',-26.8,-22.3,PI],W('eco_stall_taco',1.65,-7.4,-H),
 W('menu_board',-7.3,-7.2),W('bin',-2.1,-5.2),...[-8.2,-5.9,-3.6].flatMap(x=>[W('table',x,-4.7)]),W('bikerack',-8.7,-1.6),W('bike',-8.7,-2.1),W('bike',-8.7,-1.1,PI)];
// 50 people (Harry, 21 Dec 22:14): 30 from the session under way, and 20 arriving from the car park for the changeover. Lighter figures keep phones quick.
const Q=(x,z,r=0)=>W('person_lite',x,z,r),qs=(x,z,r=0)=>W('person_seated_lite',x,z,r),qFire=a=>qs(C2[0]+RR*Math.sin(a),C2[1]+RR*Math.cos(a),a+PI);
const session=[
 Q(1.9,7.2,H),Q(3.3,7.9,-2.2),Q(1.3,8.7,.4),                                 // on the strip between the first sauna and the tubs
 Q(1.7,11.2,H),Q(1.9,13.2,2.6),Q(1.4,15.6,H),Q(.3,12.6,-H),Q(-2.5,10.95,0),        // on the path and at the sauna doors
 Q(2.0,3.6),Q(3.1,3.55,PI-.4),Q(6.0,3.7,.3),Q(-1.7,14.5,-H),                                // plunge tubs and showers
 qFire(2.6),qFire(3.6),qFire(5.4),Q(.2,6.6,PI+.6),                             // round the fire
 qs(-4.85,5.1,H),qs(-2.35,5.1,-H),Q(-6.6,4.9,H),                                  // under the veranda
 qs(TX-.6,N(.62)),qs(TX+.5,N(2.12),PI),Q(Ea(2.9),S(1.15),H),                       // at the long table and the tea bar inside
 Q(-9.0,-7.3,-H),Q(-9.0,-8.9,-H+.5),Q(-15.4,-5.9,PI),                            // at the Snug and the changing booths
 Q(-1.2,-8.5,H),Q(-1.2,-6.3,H),qs(-8.2,-5.38),qs(-5.9,-4.02,PI),qs(-3.6,-5.38)];  // coffee, tacos and the tables
const arriving=[
 ['person_lite',-58.5,-62,0],['person_lite',-57.6,-52.5,.2],['person_lite',-58.6,-51.8,0],['person_lite',-55,-41,.5],['person_lite',-48.5,-28.5,H],['person_lite',-47.4,-27.6,H],
 ['person_lite',-41,-28,H],['person_lite',-36.5,-27.6,H],['person_lite',-35.6,-28.6,H],['person_lite',-29.5,-26.5,H-.3],['person_lite',-24.3,-25.3,H-.4],
 ['person_lite',-22.3,-22.0,.2],['person_lite',-21.6,-22.9,-.2],['person_lite',-14.1,-13.5,H],
 Q(-12.9,-15.1,H),Q(-10.2,-14.9,H),Q(-7.7,-13.0,.6),Q(-8.5,-10.6,0),Q(-11.9,-.5,PI-.3),Q(-2.6,-0.7,PI),Q(-3.5,0.4,PI-.3)];
// The community hub (Harry, 22 Dec 2026: "more ambitious", Trust things to see and do, enough light). What the Pop-up's volunteers and schools built carries
// over: reserve map, bug hotel, log seats, hedgehog and bird homes. New: the discovery wall with the nest box camera under the veranda; a five-post
// nature trail from the gate path to the yard; the volunteers' tool store and
// a wildflower stall; a slow worm bank on the hard ground by the way in; bat boxes on the dark side. All of it is off the wildlife stop ground, north of z 16.
const hub=[W('reserve_board',-9.05,1.25,-H),W('bug_hotel',-10.9,-1.6),W('slowworm_bank',-12.2,1.5),W('discovery_wall',4.5,2.9),
 beside('trail_post',7,.5,1.15),beside('trail_post',5,.7,1.15),W('trail_post',-9.2,3.6,-H),W('trail_post',.6,8.1,H),W('trail_post',-2.8,-10.1,PI),
 W('bird_box',4.4,-7.2,H),W('volunteer_base',2.2,-11.4),W('plant_stall',-1.0,-10.75),W('bat_box',-16.6,-12.8),W('hedgehog_home',-4.8,-13.2)];   // no viewing screen: Harry, 22 Dec, "you wouldn't see anything"
// Hooded lamps: the gate path, the car park steps and toilets, arrivals, the yard, the sauna doors, the hot tub, showers and toilet door.
// None by the bird and bat boxes, or the scrub, which stay dark.
const lamps2=[beside('hooded_light',5,.6,1.45),beside('hooded_light',7,.4,1.25),beside('hooded_light',3,.6,-1.0),['hooded_light',-24.0,-22.6,-H],['hooded_light',-16.7,-11.2,-H],W('hooded_light',-9.2,3.3,-H),W('hooded_light',-9.3,-3.6,PI),
 W('hooded_light',-8.1,-7.4),W('hooded_light',-2.0,-4.2,-H),W('hooded_light',3.0,7.4),...[12.8,16.7].map(z=>W('hooded_light',3.1,z,-H)),W('hooded_light',-.7,12.6,-H),W('hooded_light',-1.9,17.4,0),W('hooded_light',8.65,3.4,PI)];
const people2=[...session,...arriving,W('person_host',-2.6,-2.25)];
// 30 cars on the paved area (Harry): 12 on the T-arm in two rows with a 6 m aisle, and 18 nose-in along the west edge of the strip.
// The east side of the strip stays clear to drive and walk; the steps' foot stays clear at the east end of the arm.
const cars2=[...bays([-45.5,-42.7,-39.9,-37.1,-34.3],-33.0,H),...bays([-48.4,-45.8,-43.2,-40.6,-38,-35.4,-32.8],-22.7,-H),
 ...Array.from({length:18},(_,i)=>{const z=-42-2.6*i;return['car',+(-60.5+(z+40)*.0583).toFixed(2),z,PI]})];
// The Pop-up's optional extras by their key in finance/items.js, each where it would stand. The rest of community() stays in.
const made=community(),only=(...k)=>made.filter(o=>k.includes(o[0]));
const EXTRAS={chairs,tea:[W('tea_table',Ea(2.2),S(1.02),-H)],lowtable:[W('lowtable',LX,N(1.45))],signpost:[tubs[2]],
 woven:only('willow_arch','woven_screen','peg_rail'),wildlife:only('dead_hedge','hedgehog_home','bird_box')};
const popFire=fire.map(o=>o[0]==='log_stack'?W('log_stack',4.605,11.044,-.028):o);   // the firewood by the sauna doors, where Harry moved it on the site on 22 Dec 2026
const p1=[tubs[0],tubs[1],...saunas,bucket1,...popFire,signA,...bikes,...only('reserve_board','bug_hotel'),...wound,...sheets,...bays([-45.5,-42.7,-39.9],-33.0,H),...people1,...interior1];
// The veranda keeps its concrete floor in the Vision too: nothing new is built that the site doesn't need.
const p2=[...canopyLights,...seating,...tubs2,...saunas2,...showers2,...toiletWalk,...fire2,...yard2,...hub,...lamps2,...wall,
 ['sign',-62,-100,PI],wallSign,   // no board by the steps here: the wall sign does that job (Harry, 22 Dec 2026: "update this sign or get rid")
 ...cars2,...people2,...interior2];
// ---------- Growth, between the Pop-up and the Vision (Harry, 22 Dec 2026): "based off the vision, but with temporary elements that have naturally been
// acquired, and where some of the work to make the site nice to be at have been done". It is what a summer of volunteer days can have ready for October 2027:
// the Pop-up's kit kept in use, second-hand and home-made things, and the first of the Vision's features where the Vision has them, so nothing is moved later.
// Later that day: "maybe it has one second hand permanent but also some horse box ones to increase capacity, and any structures are temporary... projects that the
// community can build on rather than an upscale commercial site". So two horse box saunas visit at weekends, and a tea table does for the stall.
// Not here, because they need money, trades or an ecologist first: the rest of the willow wall, the other two barrels, the hot tub, the Snug, the food stalls,
// composting toilets, a boarded floor, built-in furniture and a step-free gate path.
// Harry, 22 Dec: "for growth, please use the models of the saunas we have in the pop-up instead of the generics". The first blue one is the site's own; the second blue one
// and the black one visit at weekends. All are on wheels, ramps to the paved path and the fire, and come up that path from the field. The site's own comes first in the
// list: features.js gives the first blue sauna to `saunas` and the next to `visitors`. The black one stood where the showers now are, so it is at the end of the
// row, about where the Vision's third sauna goes: clear of the scrub between it and the second blue one (models/realism/claim.png).
const saunasG=[W('sauna_blue',6.1,9.6),W('sauna_blue',6.1,13.5),W('sauna_black',5.3,18.7)];
// The first 12 m of the Vision's own willow wall: six of its pieces, same place, shape and type (Harry, 22 Dec 2026: "make the growth wall that is being built match the
// position and shape of the vision, just don't build all of it, so same amount of wall, and make it same type"). It is the end by the gate path, which hides the Portway from the
// tables. It stands on the yard's tarmac, so nothing is dug, which is what keeps
// a newt licence out of Growth. The stretch by the fire would quieten the fire and saunas more, but the survey map has bramble and trees along it, and the rest would close the visiting saunas' way in.
const wallG=wall.slice(3,9);
// Where the single woven panels stood before that. Only the planting is still set out from them, so the plants don't reshuffle
const panelsWere=(()=>{const L=1.8,s=WILLOW.steps(WILLOW.curve(WILLOW.RUNS.yard),L).slice(2);return s.slice(1).map(([x1,z1],i)=>{const [x0,z0]=s[i];return['hurdle',+((x0+x1)/2).toFixed(2),+((z0+z1)/2).toFixed(2),+Math.atan2(z0-z1,x1-x0).toFixed(3)]}).slice(2)})();
const sofa=[W('pallet_sofa',-3.6,5.1),W('chair',-5.55,5.15,H),W('chair',-1.65,5.15,-H)];
// The yard: a tea table under a parasol, two picnic tables, the tool store and the wildflower stall, within a metre or so of where the Vision keeps them
const yardG=[W('tea_table',-4.65,-8.8),W('parasol',-4.65,-9.5),W('menu_board',-6.6,-8.6),W('bin',-7.6,-10.6),...[-8.2,-4.8].map(x=>W('table',x,-4.9)),
 W('planter',-2.0,-7.35),W('planter',-7.0,-12.6),W('volunteer_base',2.3,-11.1),W('plant_stall',-1.2,-10.2)];
const hubG=[W('discovery_wall',4.5,2.9),...hub.filter(o=>o[0]==='trail_post').slice(0,-1),W('trail_post',2.6,-4.2,PI),...only('reserve_board','bug_hotel','dead_hedge','hedgehog_home','bird_box')];
const lampsG=[...safety().filter((o,i)=>[0,2,3].includes(i)),W('hooded_light',-9.3,-4.4,PI),['hooded_light',-16.7,-11.2,-H],W('hooded_light',-1.9,17.4,0),W('hooded_light',7.45,3.3,H)];
// Inside: the Pop-up's canvas changing areas and benches, and a corner of given armchairs, a rug and shelves made from crates. The concrete and the old lights stay.
const interiorG=[desk,...changing('changing_canvas'),W('shoe_bench',Wd(2.42),0,H),W('welcome_board',J(.55),HW+1.0,-H),
 W('crate_shelf',J(-.15),N(.3)),W('rug_berber',J(-.15),N(1.45)),W('armchair',J(-.88),N(1.6),H),W('armchair',J(.68),N(1.6),-H),W('lowtable',J(-.1),N(1.6),H),
 W('bench',TX+.2,N(.55)),W('bench',TX+.2,N(2.05)),W('lowtable',TX+.2,N(1.3))];
// 29 people: a weekend session and two hosts, eight arriving or leaving, and a volunteer morning: planting, at the tool store, at the wildflower stall
const gFire=a=>qs(C[0]+RR*Math.sin(a),C[1]+RR*Math.cos(a),a+PI);   // Growth keeps the Pop-up's fire
// one log seat moves round a little, to leave the way up the black sauna's ramp clear
const fireG=[...fire.slice(0,5),W('reserve_log',C[0]+RR*Math.sin(5.5),C[1]+RR*Math.cos(5.5),5.5+PI),W('log_stack',4.6,11.55)];   // and the logs are by the sauna doors, clear of the showers
const peopleG=[W('person_host',-2.6,-2.25),Q(1.6,7.3,H),Q(1.2,10.9,H),Q(3.6,3.6),Q(5.6,6.4,PI-.4),Q(-1.7,14.5,-H),gFire(1.55),gFire(3.6),gFire(5.5),qs(-4.0,5.1),qs(-5.55,5.15,H),
 qs(TX-.3,N(.62)),Q(-2.6,-.7,PI),Q(-4.8,-7.2,PI),qs(-8.2,-5.58),qs(-4.8,-4.22,PI),Q(-11.0,-1.0,H),
 ['person_lite',-41,-28,H],['person_lite',-35.6,-28.6,H],['person_lite',-21.6,-22.9,-.2],['person_lite',-14.6,-11.4,2.2],
 Q(.9,-9.2,H),Q(-1.0,-8.8,PI),Q(1.7,-9.5,PI),Q(-13.9,-5.2,-H),Q(-14.3,-7.4,-H+.4),Q(1.2,14.4,H),Q(-.9,12.2,PI-.5),Q(1.7,12.6,.3)];
const pG=[...wound,...sofa,tubs[0],tubs[1],...saunasG,cold,bucket,...fireG,...yardG,...hubG,...lampsG,...wallG,signA,...bikes,
 ...bays([-45.5,-42.7,-39.9,-37.1],-33.0,H),...bays([-45.8,-43.2,-40.6,-38],-22.7,-H),...peopleG,...interiorG];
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
// and the gate path, 1.8 m wide, from the veranda to the tarmac at the Portway gate
const pathChip=(half=>{const side=k=>GATE.map(([x,z],i)=>{const a=GATE[Math.max(0,i-1)],b=GATE[Math.min(GATE.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]);return toLocal(x-k*half*(b[1]-a[1])/d,z+k*half*(b[0]-a[0])/d)});return[...side(1),...side(-1).reverse()]})(.9);
// Vision: nothing ruled. Rounded patches at the fire, each sauna door, joined by a winding strip beside the paved path;
// a wavy-edged strip along the veranda. Everything else is left to grow.
const blob=(cx,cz,r,k)=>Array.from({length:28},(_,i)=>{const a=i/28*2*PI,q=r*(1+.1*Math.sin(3*a+k)+.06*Math.sin(5*a+2*k));return[cx+q*Math.cos(a),cz+q*Math.sin(a)]});
const ribbon=(pts,hw)=>{const l=WILLOW.curve(pts).filter((_,i)=>i%8===0),side=k=>l.map(([x,z],i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1]),w=hw*(1+.18*Math.sin(i*.9+k));return[x-k*w*(b[1]-a[1])/d,z+k*w*(b[0]-a[0])/d]});return[...side(1),...side(-1).reverse()]};
const strip=[[-4.8,5.8],[6.6,5.8],[6.7,4.3],[7.6,4.3],[7.7,6.2],[8.6,6.2],...Array.from({length:28},(_,i)=>{const x=8.7-13.5*i/27;return[x,(x>.6?8.05:7.1)+.3*Math.sin(x*1.3)+.15*Math.sin(x*2.9+1)]})];
const paths2=[ribbon([[.2,8.4],[.9,10.5],[1.3,13],[1.4,16],[1.5,19.2]],1.0),blob(1.5,10.8,1.4,1),blob(1.5,14.9,1.4,2),blob(1.5,18.95,1.4,3),blob(-1.5,14.5,1.5,3)];
const chip2=[strip,blob(...C2,2.7,1),...paths2];
// Growth: the Pop-up's arrival corner and gate path topped up, and in front of the veranda the Vision's rounded shapes, so the rest can green over
const chipG=[strip,blob(...C,2.7,1),ribbon([[.2,8.4],[1.0,11]],1.0),blob(1.5,10.8,1.4,1),arrival,pathChip];
// The Vision's entrance path. It is kept apart from chip2, which the planting is set out round
const entry=WILLOW.curve(ENTRY),entryChip=[...beyond(entry,ENTRY_HALF),...beyond(entry,-ENTRY_HALF).reverse()].filter((_,i)=>i%8===0).map(p=>toLocal(...p));
// The logs along both sides, end to end, as lines of SITE points. They stop where the path reaches the tarmac of the yard
const LOGS={phase2:[[1,-15.1],[-1,-15.7]].map(([side,from])=>WILLOW.steps(beyond(entry,side*(ENTRY_HALF+.1)).filter(([x,z])=>x>from&&!(x>-11.5&&z>-11.3)),1.2).map(p=>p.map(v=>+v.toFixed(2))))};
// ---------- More woodchip across the site (Harry, 22 Dec 2026: "make those more prevalent across the rest of the site, and more woodchip on the ground in places") ----------
// Laid on top, never dug in, and kept off the scrub, the paved strip for cars, and the ground within 50 m of the newt pond.
const site=(pts,hw)=>ribbon(pts.map(p=>toLocal(...p)),hw),spot=(x,z,r,k)=>blob(...toLocal(x,z),r,k);
// Every phase: from the car park's tarmac to the foot of the steps, and a wider pad where the gate path meets the tarmac at the Portway gate
const foot=site([[-22.6,-21.9],[-22.3,-20.6],[-21.6,-19.2],[-21.1,-17.9]],1.0),gatePad=spot(-49.2,12.2,1.7,2);
// Pop-up and Growth: from the top of the steps down the west side of the yard to the gate path, 1.8 m wide, with a branch to the bikes and the shed. It is as
// wide where it crosses the yard as the entrance path is in the Vision, and the middle of the yard stays bare for tipping loads and turning.
const YARD=[[-15.9,-12.3],[-14.7,-10.6],[-13.9,-8.2],[-13.6,-5.6],[-13.9,-2.6],[-14.3,.6],[-14.3,3.6]],YARD_HALF=.9;
const yardLine=WILLOW.curve(YARD),yardChip=[...beyond(yardLine,YARD_HALF),...beyond(yardLine,-YARD_HALF).reverse()].filter((_,i)=>i%8===0).map(p=>toLocal(...p));
const toBikes=site([[-13.6,-6.2],[-11.8,-5.4],[-10,-4.6],[-8.4,-3.4]],.85),stepsTop=spot(-15.2,-11.3,1.3,3);
const around=[foot,gatePad,stepsTop,yardChip,toBikes];
// Growth and Vision: the bare tarmac between the veranda and the first sauna, up to the sauna's side
const byTub=z=>[[1.8,7],[8.6,6],[8.55,z],[1.8,z]];
// Growth: a soft floor under the picnic tables, on to the tea table and the wildflower stall, along the paved path to both visiting saunas, and across it to the showers
const softG=[byTub(8.7),blob(-6.5,-5.0,3.1,1),ribbon([[-5.2,-6.2],[-4.4,-7.4],[-2.4,-8.6],[-.2,-8.7],[1.4,-9.2]],.85),blob(.2,-8.7,1.5,2),ribbon([[1.0,11],[1.3,13],[1.4,16],[1.5,19]],1.15),blob(1.6,14.4,1.4,2),blob(1.6,18.7,1.4,3),blob(-1.5,14.5,1.5,3)];
// Vision: the entrance path carries on through the yard to the tables, past the bikes to the veranda, and out along the gate path; side paths to the changing
// booths, and from the coffee and taco stand to the wildflower stall and tool store. The tarmac in front of the stand and the Snug stays bare, so there is a firm way for wheelchairs.
const gateIn=GATE.slice(GATE.findIndex(p=>p[0]===-20.5)),wayIn=[...WILLOW.WAY_IN].reverse();
const gateChip=ribbon([...wayIn.slice(2,-1),...gateIn].map(p=>toLocal(...p)),.8);
const meadowWay=WILLOW.curve(WILLOW.MEADOW_WAY),meadowChip=site(WILLOW.MEADOW_WAY,.8);   // the same round the wall's meadow entrance
const soft2=[foot,byTub(9.4),gatePad,gateChip,meadowChip,ribbon([[-8.2,-11.9],[-8.7,-10],[-8.8,-8.2],[-8.9,-6.4],[-8.6,-5]],.7),blob(-7.6,-4.6,1.9,1),blob(-5.0,-4.6,1.9,2),blob(-3.2,-4.5,1.5,3),
 ribbon([[-9.2,-4.4],[-10.4,-3.2],[-10.7,-1.4],[-10.2,.8],[-9.9,2.6]],.95),site([wayIn[6],[-14.4,-3.2],[-14.9,-5.0]],.8),
 ribbon([[-1.5,-9.6],[.2,-9.8],[2.0,-9.95],[3.2,-9.9]],.55),blob(1.2,12.9,1.7,2)];
// Logs. Pop-up: only the first stretch from the steps. Growth: both sides of the yard path, open where people cross it. Vision: the entrance path, and the gate path
// marked with single logs, a gap after each so that small animals and water get through.
const edge=(line,half,keep)=>[1,-1].map(k=>WILLOW.steps(beyond(line,k*(half+.1)).filter(([x,z])=>keep(x,z,k)),1.2)).filter(l=>l.length>1);
LOGS.phase1=edge(yardLine,YARD_HALF,(x,z)=>z>-10.7&&z<-6.9);
LOGS.growth=[...LOGS.phase1,...edge(yardLine,YARD_HALF,(x,z,k)=>z>-4.4&&z<1.6)];
const spaced=(line,a,b)=>[1,-1].flatMap(k=>WILLOW.steps(beyond(line,k*.95),1.2).slice(k>0?a:a+1,b)).reduce((l,p,i,q)=>i%2||!q[i+1]||Math.hypot(q[i+1][0]-p[0],q[i+1][1]-p[1])>1.3?l:[...l,[p,q[i+1]]],[]);
LOGS.phase2.push(...spaced(WILLOW.curve(gateIn),1,-3),...spaced(meadowWay,1,-2));
for(const k in LOGS)LOGS[k]=LOGS[k].map(l=>l.map(p=>p.map(v=>+(+v).toFixed(2))));
const chip={phase1:[wide,arrival,pathChip,...around],growth:[...chipG,...around,...softG],phase2:[...chip2,entryChip,...soft2]};
// the woodchip added after the planting was set out: plants on it are taken out, and the rest stay where they were
const later={growth:[...around,...softG],phase2:soft2};
const rings=p=>typeof p[0][0]==='number'?[p]:p;
const toPath=(x,z,way=GATE)=>Math.min(...way.slice(1).map(([c,e],i)=>{const [a,b]=way[i],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));return Math.hypot(x-a-t*(c-a),z-b-t*(e-b))}));
// Harry, 21 Dec: nothing east of the old plunge tubs, it is bramble. Outside the toilet door only a 1.8 m strip is clear.
const LIMIT=(x,z)=>z<-2.75?7.2:z<6?8.8:8.83+.0735*(z-7.08);
// ---------- checks ----------
const man=(()=>{const t=fs.readFileSync(R+'models/popup/manifest.js','utf8');return JSON.parse(t.slice(t.indexOf('[',t.indexOf('POPUP_MODELS')),t.lastIndexOf(']')+1))})();
const SZ=Object.fromEntries(man.map(m=>[m.key,[m.size[0],m.size[2],0,0]]));
Object.assign(SZ,{barrel:[3,2.2,0,0],hottub:[2.2,2.2,0,0],shower:[1,1,0,0],shower_hot:[1,1,0,0],table:[1.8,1.5,0,0],firepit:[1,1,0,0],planter:[1.2,.5,0,0],tree:[.6,.6,0,0],person:[.6,.6,0,0],person_seated:[.65,.84,0,0]});
for(const [k,s] of Object.entries({coffee_truck:[4.9,2],taco_trailer:[4.4,2.1],parasol:[.3,.3],menu_board:[.6,.6],bin:[.6,.6],checkin_desk:[1.6,.7],basic_desk:[1.5,.66],person_host:[.55,.57]}))SZ[k]=SZ[k]||[...s,0,0];SZ.parasol=[.1,.1,0,0];
SZ.plant_pot=[.5,.5,0,0];SZ.pallet_sofa=[2.4,.96,0,0];SZ.banquette=[3,.66,0,0];SZ.armchair=[.78,.82,0,0];SZ.earthwall=[4,.5,0,0];SZ.earthcurve=[2,.5,0,0];SZ.changing_area=SZ.changing_area||[2.6,1.85,0,0];SZ.container=[6.06,2.44,0,0];SZ.changing_canvas=SZ.changing_canvas||[2.6,1.85,0,0];SZ.plunge=[1.89,1.23,0,.31];SZ.plunge_round=[1.89,2.44,0,.305];SZ.trailer=[5.7,2.26,0,0];
// hired saunas: the ramp reaches past the origin toward -X, so the footprint is off-centre
SZ.barrel_sauna=[5.57,2.45,-.285,0];SZ.hottub_wood=[3.21,2.0,-.1,0];SZ.eco_stall_taco=[5.74,3.97,0,.26];SZ.snug=[6.76,5.32,0,.4];SZ.compost_loo=[3.72,3.1,0,.32];
SZ.hurdle=[1.8,.5,0,0];SZ.habitat_pile=[2.3,1.5,0,0];SZ.willow_arch=[.01,.01,0,0];SZ.hooded_light=[.14,.14,0,0];SZ.person_lite=SZ.person;SZ.person_seated_lite=SZ.person_seated;SZ.bikerack=[1.1,2.1,0,0];SZ.bike=[1.75,.5,0,0];SZ.sauna_blue=[6.34,2.01,-.695,0];SZ.sauna_black=[5.49,1.81,-.62,0];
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
// Where building should stop for wildlife (wildlife/map.json): reported, not counted as a clash
const STOP=(()=>{const f=process.env.WILDMAP||R+'wildlife/map.json';if(!fs.existsSync(f))return null;const m=JSON.parse(fs.readFileSync(f,'utf8'));return(x,z)=>(m.zones[Math.round((z-m.z0)/m.step)]||'')[Math.round((x-m.x0)/m.step)]==='s'})();
const PPL=new Set(['person','person_seated','person_lite','person_seated_lite','person_host','checkin_desk','basic_desk']);// meant to be in the check-in spot and doorways
// the Vision's visitors walk round the end of the willow wall instead of straight along the mapped path
function check(name,L){const way=name==='phase2'?[...WILLOW.curve(WILLOW.WAY_IN).reverse(),...GATE.slice(GATE.findIndex(p=>p[0]===-20.5))]:GATE;const out=[];const PLAT=new Set(['deck','boardwalk']),FLAT=new Set(['rug','festoon_bay','festoon_post','festoon_rail','wall_canvas','wall_sign','rug_kilim','rug_berber','bunting','pendant_lamp','hanging_plant','wall_art']);
 const items=L.map((o,i)=>({o,i,k:o[0],P:o[0]==='festoon'?null:rect(o)}));
 const solids=[];items.forEach(it=>{if(it.k==='festoon'){[-5,5].forEach(d=>{const cr=Math.cos(it.o[3]),sr=Math.sin(it.o[3]);solids.push({...it,k:'festoon post',P:sq(it.o[1]+d*cr,it.o[2]-d*sr,.1)})})}else if(!FLAT.has(it.k))solids.push(it)});
 const plats=solids.filter(s=>PLAT.has(s.k)),things=solids.filter(s=>!PLAT.has(s.k));
 const tag=s=>`${s.k}@${toLocal(s.o[1],s.o[2]).map(v=>v.toFixed(1))}`;
 for(let a=0;a<plats.length;a++)for(let b=a+1;b<plats.length;b++)if(sat(plats[a].P,plats[b].P))out.push(`platforms overlap: ${tag(plats[a])} / ${tag(plats[b])}`);
 for(let a=0;a<things.length;a++)for(let b=a+1;b<things.length;b++)if(sat(things[a].P,things[b].P)&&!(/^earth|^hurdle/.test(things[a].k)&&things[a].k===things[b].k)&&!(things[a].k!==things[b].k&&([things[a].k,things[b].k].every(k=>k==='bike'||k==='bikerack')||[things[a].k,things[b].k].every(k=>k==='table'||k==='parasol')||[things[a].k,things[b].k].some(k=>k.startsWith('person_seated'))&&[things[a].k,things[b].k].some(k=>k==='chair'||k==='table'||k==='bench'||k==='log_bench'||k==='reserve_log'||k==='pallet_sofa'||k==='banquette'||k==='armchair'||k==='long_table'))))out.push(`objects overlap: ${tag(things[a])} / ${tag(things[b])}`);
 for(const t of things){const on=t.P.map(p=>plats.some(q=>inPoly(p,q.P)));const touching=plats.some(q=>sat(t.P,q.P));
  if(touching&&!on.every(Boolean)&&!['person','person_seated','person_lite','person_seated_lite','person_host','festoon post'].includes(t.k))out.push(`half on a deck: ${tag(t)}`)}
 const toilet=boxL(HL+.05,0.9,HL+1.8,2.9);for(const s2 of solids)if(!PLAT.has(s2.k)&&sat(s2.P,toilet))out.push(`blocks the toilet door: ${tag(s2)}`);
 items.forEach(it=>{if((it.P||[]).some(p=>{const [x,z]=toLocal(...p);return x>LIMIT(x,z)+.02}))out.push(`past the eastern limit: ${tag(it)}`)});
 items.forEach(it=>{if(!it.P)return;const M=it.P.flatMap((p,i)=>{const q=it.P[(i+1)%4];return[p,[(p[0]+q[0])/2,(p[1]+q[1])/2]]}).concat([it.o.slice(1,3)]);
  if(!['tree','festoon_bay','festoon_post','festoon_rail','deck','earthcurve'].includes(it.k)&&it.o[1]>-21&&M.some(p=>inPoly(p,WOOD)))out.push(`in the trees: ${tag(it)}`);
  if(!['person','person_seated','person_lite','person_seated_lite','boardwalk','deck','festoon_bay','willow_arch'].includes(it.k)&&M.some(p=>toPath(...p,way)<.75))out.push(`on the gate path: ${tag(it)}`)});
 if(name==='phase2')for(const s2 of solids)if(!PPL.has(s2.k)&&meadowWay.some(([x,z])=>sat(s2.P,sq(x,z,.7))))out.push(`on the way in from the meadow: ${tag(s2)}`);
 if(name==='phase2')for(const s2 of solids)if(!PPL.has(s2.k)&&WILLOW.steps(entry,.25).some(([x,z])=>sat(s2.P,sq(x,z,ENTRY_HALF-.1))))out.push(`on the entrance path: ${tag(s2)}`);
 for(const s2 of solids){const inside=s2.P.every(p=>inPoly(p,inner));if(inside&&!PPL.has(s2.k)){for(const [n,bs] of Object.entries(keepClear))for(const q of bs)if(sat(s2.P,boxL(...q)))out.push(`inside, in ${n}: ${tag(s2)}`);continue}
  if(!inside&&sat(s2.P,shed))out.push(`hits the shed: ${tag(s2)}`);
  if(!PLAT.has(s2.k))posts.forEach(p=>{if(sat(s2.P,p))out.push(`hits a canopy post: ${tag(s2)}`)});
  if(!PLAT.has(s2.k)&&!PPL.has(s2.k))doors.forEach(p=>{if(sat(s2.P,p))out.push(`blocks a door: ${tag(s2)}`)});
  for(const [x,z] of [...pl.trees,...(pl.young||[]),...(pl.belt||[])]){const r=PLAT.has(s2.k)?.5:1.0;if(sat(s2.P,sq(x,z,r)))out.push(`within ${r} m of a tree at ${x},${z}: ${tag(s2)}`)}
  for(const [m,x,z,r] of props){if(m!=='stairs'&&sat(s2.P,m==='container'?rect([m,x,z,r]):sq(x,z,m==='mural_wall'?3.7:m==='info_board'?.6:.8)))out.push(`hits ${m}: ${tag(s2)}`)}
  if(BOUND&&!s2.P.every(p=>inPoly(p,BOUND)))out.push(`outside the boundary: ${tag(s2)}`);
  if(hard&&['car','van'].includes(s2.k)&&!s2.P.every(p=>hard(p[0],p[1])>.62))out.push(`not fully on hard standing: ${tag(s2)}`)}
 if(STOP)for(const s2 of solids)if(!/^person|^car$/.test(s2.k)&&[...s2.P,s2.o.slice(1,3)].some(p=>STOP(...p)))console.log('  on wildlife stop ground:',name,tag(s2));
 console.log(name,L.length,'objects;',out.length?out.join('\n  '):'no clashes');return out.length}
// ---------- Vision planting: wild clumps round the foot of the willow wall, the saunas, the cabins and the paths, and loose in the open grass ----------
// Native and suited to a Bristol reserve on made ground: meadow tussocks left standing, sedge and fern, leafy bushes, dogwood, and hazel on the outside of the wall.
// Nothing is planted on woodchip, across the sauna doors, on the ways in, on the yard where people queue and sit, within reach of a door, or in the bramble.
// place(tryAt,rnd,pick,chips) sets out a phase's plants (tryAt says whether there was room), there is what already grows, and clear is ground that phase needs kept open; the other ground rules above are the same for all of them.
const wild=(L,chipL,clear,place,there=[])=>{let sd=4242;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,pick=l=>l[Math.floor(rnd()*l.length)];
 const solid=L.filter(o=>SZ[o[0]]&&!/^person|festoon|rug|earthcurve/.test(o[0])).map(rect),chips=chipL.map(p=>p.map(([x,z])=>W('',x,z).slice(1,3)));
 const PAVED=[[4.7,8.6],[8.3,20],[11.8,31.5]],way=[...WILLOW.curve(WILLOW.WAY_IN),...GATE,...WILLOW.steps(PAVED,.8)],keep=[boxL(-HL-VW-.8,-3.2,HL+2,6.2),boxL(-10.4,-9.4,-2.3,-3),boxL(-9.2,-14.6,-6.2,-9),boxL(-17,-5.4,-9.6,3),boxL(-.6,7.5,3.6,20.6),boxL(.8,-10.6,5.2,-3.6),...clear];
 const near=(x,z,l,d)=>l.some(q=>Math.hypot(q[0]-x,q[1]-z)<d),out=[];
 const tryAt=(kind,x,z)=>{const [lx,lz]=toLocal(x,z),q=sq(x,z,kind==='wild_hazel'?.7:.4);
  if(x>3&&/hazel/.test(kind))kind='wild_bush';   // nothing tall on the east side: it would hide the Old Sneed Park hillside
  if(lx>LIMIT(lx,lz)-.4||near(x,z,way,1.5)||near(x,z,[...there,...out].map(o=>o.slice(1)),.95)||chips.some(p=>inPoly([x,z],p)||p.some(v=>Math.hypot(v[0]-x,v[1]-z)<.45))||keep.some(p=>inPoly([x,z],p))||solid.some(p=>sat(p,q))||(BOUND&&!inPoly([x,z],BOUND)))return false;
  out.push([kind,+x.toFixed(2),+z.toFixed(2),+(rnd()*6.28).toFixed(2)]);return true};
 place(tryAt,rnd,pick,chips);
 // The car park steps, the way on from them round the end of the wall, and the sign, which a bush would grow over from either side of the wall. Taken out last, so the rest of the planting stays as it was
 const UP=WILLOW.steps([[-21.8,-21],[-21.3,-18],[-20.6,-15.8],[-17.4,-15.4],...ENTRY],.5);
 return out.filter(([,x,z])=>!near(x,z,UP,1.2)&&!near(x,z,[wallSign.slice(1)],1.6))};
// Set out round where things stood on the morning of 22 Dec 2026, so that moving the saunas, showers and stalls that afternoon left the other plants alone (Harry: the
// layouts "seem to keep changing"). Plants in the way of what moved are taken out below. [row of p2, where it was]
const WAS=new Map([[saunas2[2],W('barrel_sauna',-2.6,14.75,-H+.04)],[showers2[0],W('shower',-6.4,6.4,1.06)],[showers2[1],W('bucket_shower',-5.2,7.15,2.63)],[showers2[2],W('shower_hot',-4.05,8.3,.53)],
 ...[['bin',-7.6,-10.6],['menu_board',-7.3,-7.4],['volunteer_base',2.3,-11.1],['plant_stall',-1.2,-10.2],['bird_box',3.3,-9.2,-H]].map(o=>[p2.find(q=>q[0]===o[0]),W(...o)]),
 [hub.filter(o=>o[0]==='trail_post').at(-1),W('trail_post',2.6,-4.2,PI)],[lamps2.at(-2),W('hooded_light',-7.55,6.3)],[tubs2.at(-1),W('woodstore',5.6,12.8)]]);
const chipWas=[strip,blob(...C2,2.7,1),ribbon([[.2,8.4],[.9,10.5],[1.3,13],[1.4,15.2]],1.0),blob(1.5,10.8,1.4,1),blob(1.5,14.9,1.4,2),blob(-2.4,11.2,1.3,3)];
// The coffee and taco stalls of that morning still count where they stood, so the plants round them stay
SZ.was_stall=[4.74,3.97,0,.26];
const p2was=p2.flatMap(o=>o[0]==='eco_stall_taco'?[W('was_stall',-4.65,-10.0),W('was_stall',.1,-7.2,-H)]:[WAS.get(o)||o]),wild2=wild(p2was,chipWas,[boxL(-4,10.4,-.6,12),boxL(3.6,5.6,8.6,9.2)],(tryAt,rnd,pick,chips)=>{
 // both sides of the wall, taller on the outside
 for(const pts of Object.values(WILLOW.PLANTED)){const l=WILLOW.steps(WILLOW.curve(pts),1.5);l.slice(1).forEach(([x,z],i)=>{const [a,b]=l[i],d=Math.hypot(x-a,z-b),nx=-(z-b)/d,nz=(x-a)/d;
  for(const k of[1,-1]){const off=k*(.75+rnd()*.5),kind=rnd()<.3?'wild_bush':rnd()<.25?'wild_dogwood':rnd()<.25?'wild_hazel':rnd()<.4?'wild_sedge':'wild_meadow';tryAt(kind,x+nx*off+(rnd()-.5)*.5,z+nz*off+(rnd()-.5)*.5)}})}
 // round the saunas, hot tub, cabins and stalls
 for(const o of p2was.filter(o=>/sauna|hottub|snug|stall|changing3|woodstore/.test(o[0]))){const P=rect(o),c=[0,1].map(j=>(P[0][j]+P[2][j])/2);
  P.forEach((p,i)=>{const q=P[(i+1)%4],len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(len/1.5));for(let k=0;k<=n;k++){const x=p[0]+(q[0]-p[0])*k/n,z=p[1]+(q[1]-p[1])*k/n,d=Math.hypot(x-c[0],z-c[1]);
   tryAt(pick(['wild_meadow','wild_bush','wild_sedge','wild_dogwood','wild_bush']),x+(x-c[0])/d*.75+(rnd()-.5)*.4,z+(z-c[1])/d*.75+(rnd()-.5)*.4)}})}
 // beside the paths and patches
 for(const p of chips)p.forEach(([x,z],i)=>{if(i%3)return;const c=[0,1].map(j=>p.reduce((t,v)=>t+v[j],0)/p.length),d=Math.hypot(x-c[0],z-c[1]);tryAt(pick(['wild_meadow','wild_sedge','wild_meadow']),x+(x-c[0])/d*.8,z+(z-c[1])/d*.8)});
 // loose in the open grass south of the saunas
 // bushes, as the aerial view shows them: thick behind the saunas and the wall, and along the edge of the trees west of the fire (Harry, 21 Dec 23:14)
 for(let i=0;i<110;i++){const p=W('',-6+rnd()*15,12.5+rnd()*12);tryAt(pick(['wild_bush','wild_bush','wild_bush','wild_meadow','wild_dogwood','wild_hazel','wild_sedge']),p[1],p[2])}
 for(let i=0;i<30;i++){const p=W('',-9+rnd()*5,7+rnd()*6);tryAt(pick(['wild_bush','wild_bush','wild_dogwood']),p[1],p[2])}
});
// Growth, its first autumn: meadow and sedge grown on in pots and set out with seed, so low and patchy. Along the new panels, round the sauna, beside the paths and
// thinly over the open grass, with a few bushes that are scrub left to grow. Set out round where the showers and the
// black sauna stood before the evening of 22 Dec, so that the other plants stay put. Hedges and shrubs wait for the winter planting season.
const pGwas=pG.flatMap(o=>o===wallG[0]?panelsWere:wallG.includes(o)?[]:[o]).map(o=>new Map([[cold,W('shower',-6.4,6.4,1.06)],[bucket,W('bucket_shower',-5.2,7.15,2.63)],[saunasG[2],W('sauna_black',-2.6,14.6,-H+.04)],[lampsG[5],W('hooded_light',-7.55,6.3)]]).get(o)||o);
const wildG=wild(pGwas,chipG,[],(tryAt,rnd,pick,chips)=>{const low=['wild_meadow','wild_meadow','wild_sedge'];
 for(const [,x,z,r] of panelsWere)for(const k of[1,-1])for(const t of[-.45,.45])tryAt(pick(low),x+t*Math.cos(r)+k*.65*Math.sin(r),z-t*Math.sin(r)+k*.65*Math.cos(r));
 for(const o of pGwas.filter(o=>/sauna|stall|volunteer/.test(o[0]))){const P=rect(o),c=[0,1].map(j=>(P[0][j]+P[2][j])/2);P.forEach((p,i)=>{const q=P[(i+1)%4];for(const t of[0,.35,.7]){const x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t,d=Math.hypot(x-c[0],z-c[1]);tryAt(pick(low),x+(x-c[0])/d*.75,z+(z-c[1])/d*.75)}})}
 chips.slice(0,4).forEach(p=>p.forEach(([x,z],i)=>{if(i%4)return;const c=[0,1].map(j=>p.reduce((t,v)=>t+v[j],0)/p.length),d=Math.hypot(x-c[0],z-c[1]);tryAt(pick(low),x+(x-c[0])/d*.8,z+(z-c[1])/d*.8)}));
 for(let i=0;i<34;i++){const p=W('',-6+rnd()*15,12+rnd()*4);if(p[2]<13.5)tryAt(pick([...low,'wild_bush']),p[1],p[2])}});
console.log('phase2 planting:',wild2.length,'clumps; growth',wildG.length);
for(const [k,p] of Object.entries(chip))if(rings(p).flat().some(([x,z])=>x>LIMIT(x,z)))console.log(k,'woodchip past the eastern limit');
const bad=check('phase1',p1)+check('phase1',[...p1,...Object.values(EXTRAS).flat()])+check('growth',pG)+check('phase2',p2);
const cw=p=>typeof p[0][0]==='number'?p.map(([x,z])=>W('',x,z).slice(1,3)):p.map(cw);
const offChip=(l,polys)=>{const ps=polys.map(p=>p.map(([x,z])=>W('',x,z).slice(1,3)));return l.filter(([,x,z])=>!ps.some(p=>inPoly([x,z],p)||p.some(v=>Math.hypot(v[0]-x,v[1]-z)<.45)))};
// room round what moved, and clear ground in front of the showers and the third sauna's door
const room=[...WAS.keys(),p2.find(o=>o[0]==='eco_stall_taco')].map(o=>{const [k,x,z,t]=o,[w,d,ox,oz]=SZ[k];SZ._=[w+.5,d+.5,ox,oz];return rect(['_',x,z,t])}),front2=[boxL(-4.9,9,-.6,17.8),boxL(-.6,16,3.4,20.6),boxL(-2.6,-10.6,3.4,-9),
 // round the veranda's west corner, inside the willow wall: a main walkway (Harry, 22 Dec 16:10)
 [[-10.9,1.5],[-3.8,1.5],[-3.8,11],[-4.8,11],[-5.5,9.2],[-6.1,8.9],[-6.1,7.95],[-7.81,6.96],[-9.64,6.2],[-10.9,5.8]].map(([x,z])=>W('',x,z).slice(1,3))];
const set2=offChip(wild2,[...paths2,...later.phase2]).filter(([,x,z])=>!room.some(p=>sat(p,sq(x,z,.4)))&&!front2.some(p=>inPoly([x,z],p))),roomG=[bucket,cold,saunasG[2]].map(o=>{const [k,x,z,t]=o,[w,d,ox,oz]=SZ[k];SZ._=[w+.5,d+.5,ox,oz];return rect(['_',x,z,t])}),frontG=[boxL(-4.9,13.4,-.6,17.8),boxL(-.6,16,2.6,20.6)],
 setG=offChip(wildG,later.growth).filter(([,x,z])=>!roomG.some(p=>sat(p,sq(x,z,.4)))&&!wallG.some(o=>sat(rect(o),sq(x,z,.25)))&&!frontG.some(p=>inPoly([x,z],p)));console.log('plants moved off the added woodchip:',wild2.length-set2.length,'Vision,',wildG.length-setG.length,'Growth');
// Nothing is lost when something is moved on to it: each plant that made room in front of the shed goes to the nearest free ground (Harry, 22 Dec 2026: "why has vision lost loads of shrubbery")
const lost=offChip(wild2,later.phase2).filter(o=>!set2.includes(o)&&toLocal(o[1],o[2])[1]>0),again=wild(p2,[...chip2,...soft2],front2,tryAt=>{
 for(const [k,x,z] of lost)for(let d=.5,done=false;d<14&&!done;d+=.5)for(let a=0;a<24&&!done;a++)done=tryAt(k,x+d*Math.cos(a*PI/12),z+d*Math.sin(a*PI/12))},set2);
// Both sides of the wall's newer length round the meadow side, where nothing grew before. The two ways past it stay clear
const SIDE=[WILLOW.RUNS.garden.slice(10),WILLOW.RUNS.meadow],skirts=wild(p2,[...chip2,...soft2],[...front2,...WILLOW.steps(meadowWay,.5).map(([x,z])=>sq(x,z,1.05))],(tryAt,rnd,pick)=>{
 for(const pts of SIDE){const l=WILLOW.steps(WILLOW.curve(pts),1.05);l.slice(1).forEach(([x,z],i)=>{const [a,b]=l[i],d=Math.hypot(x-a,z-b);for(const k of[1,-1]){const kind=pick(['wild_meadow','wild_meadow','wild_sedge','wild_bush','wild_dogwood']);[.7,.95,1.2,1.5].some(o=>tryAt(kind,x-(z-b)/d*o*k,z+(x-a)/d*o*k))}})}},[...set2,...again]);
console.log(lost.length,'plants made room,',again.length,'planted again,',skirts.length,'along the meadow side of the wall');
const lostG=offChip(wildG,[...around,...softG.slice(0,5)]).filter(o=>!setG.includes(o)),againG=wild(pG,[...chipG,...softG],[...frontG,...roomG,...wallG.map(rect)],tryAt=>{
 for(const [k,x,z] of lostG)for(let d=.5,done=false;d<14&&!done;d+=.5)for(let a=0;a<24&&!done;a++)done=tryAt(k,x+d*Math.cos(a*PI/12),z+d*Math.sin(a*PI/12))},setG);
console.log('Growth:',lostG.length,'plants made room,',againG.length,'planted again');
p2.push(...set2,...again,...skirts);pG.push(...setG,...againG);
// Square metres of woodchip a phase, not counting overlaps or the veranda's concrete, for finance/items.js; and metres of logs
for(const k in chip){const ps=cw(chip[k]),slab=boxL(-HL-VW-.6,HW-.6,HL+.4,HW+VD+.45);let n=0,stop=0,wood=0;for(let x=-60;x<20;x+=.2)for(let z=-30;z<25;z+=.2)if(!inPoly([x,z],slab)&&ps.some(p=>inPoly([x,z],p))){n++;if(STOP&&STOP(x,z))stop++;if(BOUND&&!inPoly([x,z],BOUND))wood++}
 console.log(k,'woodchip',Math.round(n*.04),'m²,',Math.round(stop*.04),'m² on wildlife stop ground,',wood,'cells outside the boundary; logs',Math.round((LOGS[k]||[]).reduce((t,l)=>t+l.slice(1).reduce((u,p,i)=>u+Math.hypot(p[0]-l[i][0],p[1]-l[i][1]),0),0)),'m')}
fs.writeFileSync(path.join(__dirname,'defaults.txt'),' phase1:'+JSON.stringify(p1)+',\n growth:'+JSON.stringify(pG)+',\n phase2:'+JSON.stringify(p2));
fs.writeFileSync(path.join(__dirname,'extras.txt'),JSON.stringify(EXTRAS));
fs.writeFileSync(path.join(__dirname,'chip.txt'),JSON.stringify({phase1:cw(chip.phase1),growth:cw(chip.growth),phase2:cw(chip.phase2)}));
fs.writeFileSync(path.join(__dirname,'logs.txt'),JSON.stringify(LOGS));
if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify(p2.filter(o=>SZ[o[0]]).map(o=>({k:o[0],p:rect(o).map(p=>toLocal(...p))}))));
process.exitCode=bad?1:0;
