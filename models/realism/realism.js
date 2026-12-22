// Photoreal look for the site: ground built from the LiDAR surveys, the shed's real walls and
// green vegetation at its surveyed positions. Assets are made by tools/realism (sources in models/CREDITS.md).
import * as THREE from 'three';
import {DAY, unlit} from './daylight.js?v=27';
import {LIGHT, WEAK} from './detail.js?v=1';
import {RUNS as WALL} from '../../noise/road-wall.js?v=1';

const url = f => new URL(f + '?v=29', import.meta.url).href;   // raise with the ?v= on this file when an image or JSON here changes
// Phones and slower computers (LIGHT, in detail.js) get half-size ground textures, fewer texture reads and less undergrowth
export {LIGHT};
const loader = new THREE.TextureLoader();
const SMALL = new Set(['trees.webp', 'plants.webp', 'thicket.webp']);   // half-size copies (tools/realism/make-small.py) for WEAK devices
const kept = {};   // each picture is loaded and held in memory once, however many things use it
const tex = (f, srgb = true) => {
  if (WEAK && SMALL.has(f)) f = f.replace('.webp', '-s.webp');
  return kept[f] ??= fresh(f, srgb);
};
const fresh = (f, srgb) => {
  const t = loader.load(url(f));
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
};
const image = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(f); });

/* ---- Tone mapping and shadows. The sky, sun and lamps are in daylight.js ---- */
export function setupLook({renderer, sun}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
  if (LIGHT) sun.shadow.mapSize.set(1024, 1024);
}

/* ---- Ground ---- */
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}

#ifdef RICH
float fbm(vec2 p){return vn(p)*.5+vn(p*2.13+7.1)*.27+vn(p*4.31+3.7)*.15+vn(p*9.1+1.3)*.08;}
#else
float fbm(vec2 p){return vn(p)*.62+vn(p*2.9+7.1)*.38;}
#endif`;

// Layers in the atlases: 0 tarmac, 1 slab, 2 grass, 3 moss, 4 leaf litter, 5 ballast
async function layers(file, srgb, size) {
  const im = await image(file), n = Math.round(im.height / im.width), c = document.createElement('canvas');
  c.width = size; c.height = size * n;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, size, size * n);
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, size, size * n).data.buffer), size, size, n);
  t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = LIGHT ? 2 : 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

export async function groundMaterial(t) {
  const [col, nrm] = await Promise.all([layers(LIGHT ? 'ground-col-s.webp' : 'ground-col.webp', true, LIGHT ? 512 : 1024), layers(LIGHT ? 'ground-nrm-s.webp' : 'ground-nrm.webp', false, LIGHT ? 256 : 512)]);
  const a = tex('ground-a.png', false), b = tex('ground-b.png', false); a.anisotropy = b.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({roughness: 1, metalness: 0});
  if (!LIGHT) m.defines = {...m.defines, RICH: 1};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uCol: {value: col}, uNrm: {value: nrm}, uA: {value: a}, uB: {value: b}, uRect: {value: new THREE.Vector4(t.ox - t.w / 2, t.oz - t.d / 2, t.w, t.d)}});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vW; uniform mediump sampler2DArray uCol,uNrm; uniform sampler2D uA,uB; uniform vec4 uRect;
${NOISE}
float gRough; vec2 gN; float gAO;
// One layer, read at two scales on desktop so the repeat never shows
void lay(float l,float scale,float w,float mixn,inout vec4 acc,inout vec4 nacc){
 if(w<.004)return;
 vec2 p=vW.xz/scale; vec3 c=texture(uCol,vec3(p,l)).rgb; vec3 n=texture(uNrm,vec3(p,l)).rgb;
#ifdef RICH
 vec2 q=mat2(.8,-.6,.6,.8)*vW.xz/(scale*1.73)+.37; c=mix(c,texture(uCol,vec3(q,l)).rgb,mixn);
#endif
 float ww=w*(.35+n.b); acc+=vec4(c,1.)*ww; nacc+=vec4(n.rg*2.-1.,0.,1.)*ww;
}`)
      .replace('#include <color_fragment>', `
 vec2 gu=(vW.xz-uRect.xy)/uRect.zw; vec4 A=texture2D(uA,vec2(gu.x,1.-gu.y)),B=texture2D(uB,vec2(gu.x,1.-gu.y));
 float n1=fbm(vW.xz*.35),n2=fbm(vW.xz*1.7+9.),n3=fbm(vW.xz*6.+3.),big=fbm(vW.xz*.06+20.);
 float hard=smoothstep(.36,.62,A.r+(n2-.5)*.5+(n3-.5)*.22);
 // moss creeps in from the edges, and in patches across the old slab
 float moss=smoothstep(.93,.5,A.r)*smoothstep(.1,.35,A.r); moss=max(moss,B.r*smoothstep(.55,.72,n1+.12*n3)*.95);
 moss*=smoothstep(.3,.62,n2+.12); 
 float onhard=hard*(1.-moss*smoothstep(.35,.6,n3+.15));
 float slab=smoothstep(.4,.6,B.r),ball=smoothstep(.35,.65,B.b+(n2-.5)*.4);
 float litter=smoothstep(.22,.7,A.g+.1+(n1-.5)*.8+(n2-.5)*.45),soft=(1.-hard)*(1.-ball);
 // off the hard surfaces the blue channel marks the grass path to the gate: half strength at its sides, full where it is trodden
 float trail=soft*smoothstep(.12,.42,A.b+(n2-.5)*.16),worn=soft*smoothstep(.62,.95,A.b+(n2-.5)*.5+(n3-.5)*.25); litter*=1.-trail*.9;
 float mossy=clamp(hard*(1.-onhard/max(hard,.001))+soft*smoothstep(.62,.85,n1+.1*n2)*.35*smoothstep(.02,.2,A.r),0.,1.);
 vec4 ac=vec4(0.),nc=vec4(0.);
 lay(0.,3.1,onhard*(1.-slab),.5*step(.5,n1),ac,nc); lay(1.,3.4,onhard*slab,.0,ac,nc);
 lay(3.,2.2,max(mossy,worn*.5),.4,ac,nc); lay(5.,1.6,ball,.4,ac,nc);
 lay(2.,2.6,soft*(1.-litter*.85),.45,ac,nc); lay(4.,1.5,soft*litter,.35,ac,nc);
 vec3 gc=ac.rgb/max(ac.a,.001); gN=nc.xy/max(nc.w,.001);
 // broad tone changes: drier and lusher patches in the grass, stains on the tarmac
 gc*=mix(vec3(1.),mix(vec3(.8,.88,.74),vec3(1.14,1.16,.92),big),soft); gc*=mix(1.,.72+.5*n1,hard);
 gc*=mix(vec3(1.),vec3(1.12,1.12,.92),trail); gc=mix(gc,gc*vec3(.74,.66,.6),worn*.75);
 // grass and moss take the same cooler green as the planting (see LEAF); trodden earth keeps its brown
 gc=mix(gc,.72*mix(dot(gc,vec3(.2126,.7152,.0722))*vec3(.8,1.1,.6),gc,.45),max(soft,mossy)*(1.-worn*.6));
 // pale lichen spots on the slab
 vec2 lc=vW.xz*3.2,li=floor(lc); float lr=h21(li+3.); vec2 lo=vec2(h21(li),h21(li+17.))*.6+.2;
 float ls=.05+.15*h21(li+41.); float spot=step(.8,lr)*step(.42,n1)*smoothstep(ls,ls*.55,length(fract(lc)-lo)+.09*(n3-.5))*onhard*slab; gc=mix(gc,vec3(.36,.36,.31),spot*(.35+.4*h21(li+9.)));
 // a dry day after rain: hard surfaces still a little damp, a few puddles left in the deepest hollows
 float damp=onhard*smoothstep(.35,.7,n1*.65+A.b*.8+.12+slab*.12); float pud=onhard*smoothstep(.62,.7,A.b*.62+fbm(vW.xz*.55+4.)*.72+slab*.1);
 damp*=.35; pud*=smoothstep(.8,.95,A.b);
 gc*=mix(1.,.55,damp*.85); gc=mix(gc,gc*vec3(.55,.53,.5),pud);
 gRough=mix(.97,mix(.88,.66,damp),onhard); gRough=mix(gRough,.05,pud); gN*=mix(1.,.0,pud)*mix(1.,.6,onhard);
 float fade=1.-smoothstep(25.,90.,length(vViewPosition)); gN*=fade; gAO=B.g;
 diffuseColor.rgb=gc*mix(1.,B.g,.55);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gN.x,0.,-gN.y,0.)).xyz*.9);')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=mix(gAO,1.,.4);`);
  };
  return m;
}

/* ---- The Vision's wildlife mural, painted over the graffiti (artwork: tools/mural). Its two images load the first time the Vision is shown ---- */
const mural = {on: false, walls: []};
export function showMural(on) {
  mural.on = on;
  for (const w of mural.walls) {
    if (on && !w.paint) loader.load(url(w.file), t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; w.paint = t; if (mural.on) w.mat.map = t; }, undefined, () => console.warn('Mural image did not load', w.file));
    w.mat.map = on && w.paint ? w.paint : w.today;
  }
}

/* ---- Shed: Harry's photos of the real walls, a corrugated roof and the open timber canopy ---- */
export function dressShed({SHED, VERANDA, shed, southWall, walls, gables, doors, roofG, plinth}) {
  const {L, W, eave, rise} = SHED, std = o => new THREE.MeshStandardMaterial({roughness: .9, ...o});
  const north = tex('shed-north.webp'), west = tex('shed-west.webp');
  // a graffiti-free stretch of the north wall dresses the two walls we have no square-on photo of
  const boards = (len, mirror) => { const t = north.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set((mirror ? -1 : 1) * .15, 1); t.offset.set(mirror ? .505 : .355, 0); return std({map: t}); };
  const strip = (len, h, mat, n) => { // several short panels, alternately mirrored, so the boards run on without a seam
    const g = new THREE.PlaneGeometry(len, h, n, 1).toNonIndexed(), uv = g.attributes.uv;
    for (let q = 0; q < n; q++) for (let k = 0; k < 6; k++) { const i = q * 6 + k; let u = uv.getX(i) * n - q; uv.setX(i, q % 2 ? 1 - u : u); }
    return new THREE.Mesh(g, mat);
  };
  const put = (m, x, y, z, r) => { m.position.set(x, y, z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; shed.add(m); return m; };
  walls.forEach(w => w.removeFromParent());
  const northWall = std({map: north}), westWall = std({map: west});
  mural.walls = [{mat: northWall, today: north, file: 'mural-north.webp'}, {mat: westWall, today: west, file: 'mural-west.webp'}];
  put(new THREE.Mesh(new THREE.PlaneGeometry(L, eave), northWall), 0, eave / 2, -W / 2, Math.PI);
  // west gable, one piece up to the ridge, trimmed to the roof line
  const shape = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, eave], [0, eave + rise], [-W / 2, eave]].map(p => new THREE.Vector2(...p)));
  const wg = new THREE.ShapeGeometry(shape), wu = wg.attributes.uv, wp = wg.attributes.position;
  for (let i = 0; i < wu.count; i++) wu.setXY(i, wp.getX(i) / W + .5, Math.min(.94, wp.getY(i) / eave * .81));
  put(new THREE.Mesh(wg, westWall), -L / 2, 0, 0, -Math.PI / 2);
  put(strip(W, eave, boards(), 3), L / 2, eave / 2, 0, Math.PI / 2);
  southWall.geometry.dispose(); southWall.geometry = strip(L, eave, null, 7).geometry; southWall.material = boards(); southWall.position.y = eave / 2;
  gables.forEach((g, i) => { const m = boards(); m.map.repeat.set(.05, .1); m.map.offset.set(.38, .55); g.material = m; g.visible = i === 1; if (i === 0) g.scale.setScalar(0); });
  plinth.material = std({color: 0x3a342d});
  // galvanised steel sliding doors
  const steel = steelTexture();
  doors.forEach(d => d.material = std({map: steel, roughness: .55, metalness: .35, color: 0xb9c1c6}));
  // fibre-cement sheets, 146 mm corrugations, mossy towards the gutter
  const sheet = new THREE.MeshStandardMaterial({map: roofTexture(), roughness: .85, side: THREE.DoubleSide});
  roofG.children.forEach(s => {
    const old = s.children[0], {width, height} = old.geometry.parameters, waves = Math.round(width / .146), g = new THREE.PlaneGeometry(width, height, waves * (LIGHT ? 4 : 8), 1);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / width + .5) * waves * Math.PI * 2) * .027);
    g.computeVertexNormals(); old.geometry.dispose(); old.geometry = g; old.material = sheet;
    s.children.slice(1).forEach(l => { l.position.y = .035; l.material.color.set(0xc9d2cf); l.material.opacity = .8; });
  });
  const dark = std({color: 0x33383a, roughness: .5}), part = (w, h, d, m, x, y, z, parent = shed) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
  part(L + .4, .1, .12, dark, 0, eave - .02, -W / 2 - .13);      // gutter
  const barge = Math.hypot(rise, W / 2) + .3;
  [-1, 1].forEach(e => [-1, 1].forEach(sd => { const b = part(.05, .2, barge, dark, e * (L / 2 + .17), eave + rise / 2, sd * W / 4, roofG); b.rotation.x = sd * Math.atan2(rise, W / 2); }));
  // Veranda: it runs on past the west end (photos 1000087747 and 1000087751) and stops flush with the toilet end. Paired posts with a rusty
  // bracket, a top and bottom rail with two short struts to each bay, joists, ply underside and a felt roof. A second rail and a post against
  // the shed's corner line close the west end.
  const G = new THREE.Group(), D = VERANDA.depth, z0 = W / 2, out = z0 + D - .15, xw = -L / 2 - VERANDA.west, xe = L / 2 + .1, V = xe - xw, xm = (xe + xw) / 2, wood = std({map: timberTexture(), color: 0xc9b8a4}), rust = std({color: 0x4a2a22});
  const beam = (w, h, d, x, y, z) => part(w, h, d, wood, x, y, z, G);
  const bay = (V - .3) / (VERANDA.posts - 1), xs = Array.from({length: VERANDA.posts}, (_, i) => xw + .15 + i * bay);
  xs.forEach(x => { beam(.09, 2.5, .2, x - .075, 1.25, out); beam(.09, 2.5, .2, x + .075, 1.25, out); part(.14, .22, .05, rust, x, 2.2, out + .16, G); });
  beam(.18, 2.5, .2, xs[0], 1.25, z0 + .14);
  beam(V, .15, .07, xm, 2.12, out + .1); beam(V, .17, .07, xm, 2.46, out + .1); beam(V, .17, .07, xm, 2.46, z0 + .06);
  [2.12, 2.46].forEach(y => beam(.07, .16, D - .2, xw + .05, y, z0 + D / 2));
  xs.slice(0, -1).forEach(x => [1, 2].forEach(k => beam(.07, .26, .07, x + k * bay / 3, 2.29, out + .1)));
  [1, 2].forEach(k => beam(.07, .26, .07, xw + .05, 2.29, z0 + k * D / 3));
  for (let x = xw + .1; x < xe; x += .45) beam(.05, .15, D, x, 2.5, z0 + D / 2);
  part(V + .1, .018, D + .1, std({color: 0xa27a50}), xm, 2.585, z0 + D / 2, G);
  part(V + .16, .07, D + .16, std({color: 0x2c2e2f}), xm, 2.63, z0 + D / 2 + .03, G);
  shed.parent.add(G);
  const inner = shed.children.filter(o => o.name === 'inner wall');
  inner.forEach(o => { const len = o.geometry.parameters.width, h = o.geometry.parameters.height; o.geometry.dispose(); o.geometry = strip(len, h, null, Math.max(2, Math.round(len / 2))).geometry; o.material = boards(); o.material.map.repeat.y = .6; o.material.map.offset.y = .36; o.material.color.setRGB(2.1, 1.6, 1.12); });
  return G.children.filter(o => o.position.y > 2.48);   // canopy roof and joists lift away with the shed roof in the inside view
}
function canvas(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; }
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const blotch = (g, w, h, n, c, r, a) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, q = r * (.3 + R()), k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(${c},${a * R()})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - q, y - q, 2 * q, 2 * q); } };
const steelTexture = () => canvas(512, 512, (g, w, h) => { g.fillStyle = '#9aa2a6'; g.fillRect(0, 0, w, h); blotch(g, w, h, 160, '210,218,222', 60, .25); blotch(g, w, h, 120, '70,78,82', 70, .22); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(60,64,66,${R() * .1})`; g.fillRect(R() * w, 0, 1 + R() * 3, h * R()); } g.fillStyle = '#4b5154'; g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); g.fillRect(0, h * .62, w, 3); });
const roofTexture = () => canvas(1024, 512, (g, w, h) => { g.fillStyle = '#74777a'; g.fillRect(0, 0, w, h); blotch(g, w, h, 300, '150,152,150', 50, .3); blotch(g, w, h, 260, '50,52,54', 60, .3); blotch(g, w, h, 170, '112,116,58', 34, .55); g.fillStyle = 'rgba(20,20,22,.6)'; g.fillRect(0, h * .5, w, 3); });
const timberTexture = () => canvas(256, 256, (g, w, h) => { g.fillStyle = '#7d6b58'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < .6 ? '44,34,26' : '178,160,138'},${R() * .16})`; g.fillRect(R() * w, 0, 1 + R() * 4, h); } blotch(g, w, h, 20, '60,72,40', 40, .25); });

/* ---- Tarmac for the Portway bands ---- */
export function roadMaterial(m, tint) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE)
      .replace('#include <color_fragment>', 'float a1=fbm(vW.xz*.4),a2=fbm(vW.xz*2.),a3=h21(floor(vW.xz*45.)); diffuseColor.rgb*=(.72+.4*a1+.2*a2)*(1.+(a3-.5)*.22*(1.-smoothstep(8.,40.,length(vViewPosition))));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.68,.92,smoothstep(.3,.65,a1));');
  };
  m.color.set(tint);
  return m;
}

/* ---- Damp, slightly uneven surfaces for the flat-coloured models, so new kit doesn't look like plastic ---- */
export function weather(m) {
  if (!m || !m.isMeshStandardMaterial || m.map || m.transparent || m.userData.weathered || m.emissiveIntensity * (m.emissive.r + m.emissive.g) > .1) return;
  m.userData.weathered = true;
  const wood = m.metalness < .3 && !/^(sheet|hem)/.test(m.name) && m.color.r > m.color.b * 1.35;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
 vec3 an=abs(vON); vec2 wp=an.y>.6?vO.xz:(an.x>.6?vO.zy:vO.xy); float w1=vn(wp*3.1+vO.y),near=1.-smoothstep(6.,22.,length(vViewPosition));
 ${wood ? 'float gr=an.y>.6?vn(wp*vec2(4.,90.)):vn(wp*vec2(90.,4.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34)))*vec3(1.08,.98,.86),.38)*(.5+.3*w1)*(1.+(gr-.5)*.55*near);'
        : 'diffuseColor.rgb*=.76+.3*w1+(vn(wp*24.)-.5)*.12*near;'}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.7+.5*w1),.08,1.);');
  };
  m.customProgramCacheKey = () => 'weather' + (wood ? 1 : 0);
  m.needsUpdate = true;
}

// One colour grade over every plant sheet, set by eye so our planting sits with the woodland on the 3D map: mid green where leaves catch
// the light, blue-green in their shade. The blue is distance haze, so it fades out for plants close to the viewer. Bark, seed heads and dead stems keep their own colour.
const LEAF = `
vec3 leaf(vec3 c){
 float green=smoothstep(1.02,.86,max(c.r,c.b)/max(c.g,.001)); vec3 d=c*vec3(.6,.74,.66); float l=dot(d,vec3(.2126,.7152,.0722)),far=smoothstep(12.,60.,1./gl_FragCoord.w);
 return mix(d*.8,.54*mix(l*mix(mix(vec3(.62,1.04,.6),vec3(.5,.84,1.35),far),mix(vec3(.66,1.1,.55),vec3(.6,1.07,.74),far),smoothstep(.01,.15,l)),d,mix(.42,.26,far)),green);
}`;
// The same grade for plants that are ordinary meshes. `gain` makes up for darker tints of their own, which only keep a little of their hue
function leafy(m, gain = 1) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + LEAF).replace('#include <map_fragment>', `#include <map_fragment>
 diffuseColor.rgb=leaf(diffuseColor.rgb/max(diffuse,vec3(.0001)))*diffuse*${gain.toFixed(2)};`)
    .replace('#include <color_fragment>', m.vertexColors ? 'diffuseColor.rgb*=mix(vec3(dot(vColor.rgb,vec3(.2126,.7152,.0722))),vColor.rgb,.3);' : ''); };
  m.customProgramCacheKey = () => 'leafy' + gain;
  return m;
}

/* ---- Vegetation: sprites that turn to face the viewer, at LiDAR positions and heights ---- */
// `still` ones mostly keep the way they were turned (woodland-edge cards along the boundary), so they don't swing out over the tarmac
function spriteMaterial(map, cols, rows, tilt, still) {
  const m = new THREE.MeshBasicMaterial({map, alphaTest: .35, side: THREE.DoubleSide});
  m.userData.keepWhole = true;   // plants are kept or dropped by where they are rooted, never sliced at the boundary
  if (!LIGHT) { m.alphaToCoverage = true; m.alphaTest = 0; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, DAY);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSpr; uniform vec3 uSunD; varying float vShade; varying float vUp; varying float vFace;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
 { float c=mod(aSpr.x,${cols}.),r=floor(aSpr.x/${cols}.); float u=aSpr.y>0.?uv.x:1.-uv.x; vMapUv=vec2((c+mix(.004,.996,u))/${cols}.,1.-(r+1.-mix(.003,.997,uv.y))/${rows}.); vShade=aSpr.z; vUp=uv.y; }`)
      .replace('#include <project_vertex>', `
 vec3 ip=instanceMatrix[3].xyz; vec3 to=cameraPosition-ip; vec3 rt=normalize(vec3(to.z,0.,-to.x)+vec3(1e-5,0.,0.)); ${still ? 'vec3 fx=normalize(instanceMatrix[0].xyz); rt=normalize(mix(fx,dot(rt,fx)<0.?-rt:rt,.3));' : ''} vec3 vd=normalize(to);
 vec3 up=normalize(mix(vec3(0.,1.,0.),${still ? 'vec3(0.,1.,0.)' : 'cross(vd,rt)'},${tilt.toFixed(2)})); if(up.y<0.)up=-up;
 vFace=.5+.5*dot(normalize(to.xz+1e-5),normalize(uSunD.xz+1e-5));   // sunlit when the sun is behind the viewer, in shade against the light
 vec4 mvPosition=viewMatrix*vec4(ip+rt*position.x*length(instanceMatrix[0].xyz)+up*position.y*instanceMatrix[1].y,1.); gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAmb; uniform vec3 uSunC; varying float vShade; varying float vUp; varying float vFace;' + LEAF)
      .replace('#include <map_fragment>', `#include <map_fragment>
 { vec2 d=fwidth(vMapUv*vec2(textureSize(map,0))); float l=max(0.,log2(max(d.x,d.y))); diffuseColor.a=clamp(diffuseColor.a*(1.+l*.2),0.,1.); ${LIGHT ? '' : 'if(diffuseColor.a<.12)discard; diffuseColor.a=smoothstep(.12,.75,diffuseColor.a);'} }
 diffuseColor.rgb=leaf(diffuseColor.rgb)*vShade*mix(.62,1.08,smoothstep(0.,.55,vUp))*(uAmb+uSunC*mix(.35,1.35,vFace)*mix(.6,1.,vUp));`);
  };
  m.customProgramCacheKey = () => `sprite${cols}x${rows}${still ? 'still' : ''}`;
  return m;
}

// The same sprite turned towards the sun, so plants throw a shadow of their own shape
function shadowMaterial(map, cols, rows) {
  const m = new THREE.MeshDepthMaterial({map, alphaTest: .4, side: THREE.DoubleSide});
  m.onBeforeCompile = s => {
    s.uniforms.uSunD = DAY.uSunD;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSpr; uniform vec3 uSunD;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
 { float c=mod(aSpr.x,${cols}.),r=floor(aSpr.x/${cols}.); float u=aSpr.y>0.?uv.x:1.-uv.x; vMapUv=vec2((c+mix(.004,.996,u))/${cols}.,1.-(r+1.-mix(.003,.997,uv.y))/${rows}.); }`)
      .replace('#include <project_vertex>', `
 vec3 rt=normalize(vec3(uSunD.z,0.,-uSunD.x)+vec3(1e-5,0.,0.)); vec4 mvPosition=viewMatrix*vec4(instanceMatrix[3].xyz+rt*position.x*instanceMatrix[0].x+vec3(0.,position.y*instanceMatrix[1].y,0.),1.); gl_Position=projectionMatrix*mvPosition;`);
  };
  m.customProgramCacheKey = () => `spriteshadow${cols}x${rows}`;
  return m;
}

const within = boundary => (x, z) => { let c = false; for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) { const [a, b] = boundary[i], [d, e] = boundary[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const json = f => fetch(url(f)).then(r => r.json());
// Rows of [x, z, height, sprite, y?, turn?] become instanced sprites, split into tiles so off-screen ones are skipped
function planter(group, heightAt, TILE = 40) {
  const quad = new THREE.PlaneGeometry(1, 1), M = new THREE.Matrix4(), V = new THREE.Vector3(); quad.translate(0, .5, 0);
  return (rows, mat, aspect, top, shadow) => {
    const tiles = new Map();
    rows.forEach(r => { const k = Math.floor(r[0] / TILE) + ',' + Math.floor(r[1] / TILE); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(r); });
    for (const list of tiles.values()) {
      const g = quad.clone(), spr = new Float32Array(list.length * 3), im = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach(([x, z, h, k, y, turn = 0], i) => {
        const s = h / top[k], v = R(), a = typeof aspect === 'function' ? aspect(k) : aspect;
        M.makeRotationY(turn).scale(V.set(s * a * (.85 + v * .3), s, 1)); M.setPosition(x, (y ?? heightAt(x, z)) - .04 * h - .02, z); im.setMatrixAt(i, M);
        spr.set([k, R() - .5, .78 + R() * .42], i * 3);
      });
      g.setAttribute('aSpr', new THREE.InstancedBufferAttribute(spr, 3));
      im.computeBoundingSphere(); im.boundingSphere.radius += 6; im.raycast = () => {};
      if (shadow) { im.castShadow = true; im.customDepthMaterial = shadow; }
      group.add(im);
    }
  };
}

export async function plantSite({scene, heightAt, boundary, parts, visible}) {
  const [plan, tops] = await Promise.all([json('planting.json'), json('sprites.json')]);
  const group = new THREE.Group(); group.name = 'Vegetation'; group.visible = visible(); scene.add(group); parts.push(group);
  const batch = planter(group, heightAt), inside = within(boundary), rooted = l => l.filter(p => inside(p[0], p[1]));
  const trees = tex('trees.webp'), plants = tex('plants.webp');
  const tm = spriteMaterial(trees, 6, 1, .22), pm = spriteMaterial(plants, 4, 3, .5);
  batch(rooted(plan.trees), tm, .5, tops.trees, shadowMaterial(trees, 6, 1));
  // Two drawings of each common plant, picked at random, and bramble spread wider than it is tall
  const twin = {0: 8, 1: 9, 7: 10, 4: 11}, wide = k => k < 2 || k > 6 && k < 11 ? 1.35 : 1;
  const mixed = rows => rows.map(([x, z, h, k]) => [x, z, h, twin[k] && R() < (k === 4 ? .3 : .5) ? twin[k] : k]);
  batch(mixed(rooted(plan.under)).filter((_, i) => !LIGHT || i % 2), pm, wide, tops.plants, LIGHT ? null : shadowMaterial(plants, 4, 3));
  batch(mixed(rooted(plan.bank || [])), pm, wide, tops.plants, LIGHT ? null : shadowMaterial(plants, 4, 3));   // brambles past the toilet door: make-toilet-end.py
  batch(mixed(rooted(plan.bankDeep || [])).filter((_, i) => !LIGHT || i % 2), pm, wide, tops.plants);
  batch(mixed(rooted(await tufts(heightAt))), pm, wide, tops.plants);
  // The belt just inside the boundary that hides the cut edge of the 3D map: see tools/realism/make-edge-belt.py
  const edge = tex('thicket.webp'), em = spriteMaterial(edge, 3, 1, 0, true); em.userData.woodEdge = true;
  batch(rooted(plan.belt || []), tm, .5, tops.trees, shadowMaterial(trees, 6, 1));
  batch(rooted(plan.beltUnder || []).filter((_, i) => !LIGHT || i % 2), pm, wide, tops.plants);
  batch(rooted(plan.thicket || []).map(([x, z, h, k, turn]) => [x, z, h, k, undefined, turn]), em, 1, tops.thicket);
  // The bushes either side of the path to the gate, which turn to face you: tools/site-dressing/make-gate-path.py
  if (plan.gap) { const gm = spriteMaterial(edge, 3, 1, 0); batch(rooted(plan.gap), gm, 1, tops.thicket); }
  return group;
}

// Grass and small brambles along the edges of the hard surfaces and round the shed, where people walk and look closely
async function tufts(heightAt) {
  const im = await image('ground-a.png'), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
  const t = await fetch(new URL('../../terrain.json', import.meta.url)).then(r => r.json()), x0 = t.ox - t.w / 2, z0 = t.oz - t.d / 2;
  const at = (x, z, k) => { const i = Math.floor((x - x0) * 2), j = Math.floor((z - z0) * 2); return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4 + k] / 255; };
  const out = [], want = LIGHT ? 4500 : 15000, cs = Math.cos(.2758), sn = Math.sin(.2758);   // the shed's turn and middle, as SHED in index.html
  for (let n = 0; n < want * 9 && out.length < want; n++) {
    const near = R() < .7, a = R() * 6.283, r = Math.sqrt(R()) * 36, x = near ? Math.cos(a) * r - 2 : -72 + R() * 62, z = near ? Math.sin(a) * r : -108 + R() * 135;
    const dx = x - 1.31, dz = z + 1.98, sx = dx * cs - dz * sn, sz = dx * sn + dz * cs; if (sx > -9.6 && sx < 7.4 && sz > -3 && sz < 6.3) continue;
    const hard = at(x, z, 0), lit = at(x, z, 1), edge = hard > .12 && hard < .62, trail = hard < .5 && at(x, z, 2) > .18;
    if (hard > .62 || R() > (edge ? 1 : lit > .5 ? .25 : .5)) continue;
    if (trail) { if (at(x, z, 2) < .7) out.push([x, z, .07 + R() * .07, 3]); continue; }   // short grass on the path to the gate, none where it is trodden
    const u = R(); out.push([x, z, edge ? .08 + R() * .12 : .14 + R() * .3, lit > .5 ? (u < .5 ? 7 : u < .8 ? 3 : 4) : u < .5 ? 3 : u < .8 ? 2 : 4]);
  }
  return out;
}

// Outside the boundary, when the 3D map is off: wooded slopes fading into the haze. Only suggested, not surveyed.
export async function surroundings({group, heightAt, boundary, planes}) {
  const tops = await json('sprites.json'), mat = spriteMaterial(tex('trees.webp'), 6, 1, .22);
  const inside = within(boundary);
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Along the reserve's road edge it keeps the surveyed height, so the Vision's wall there neither floats nor sinks
  const edge = WALL.flat().filter((_, i) => i % 5 === 0), beside = (x, z) => { let d = 1e9, y = 0; for (const p of edge) { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; y = p[2]; } } return [d, y]; };
  const H = (x, z) => { const h = far(x, z), [d, y] = beside(x, z), k = Math.hypot(x, z) < 110 ? 0 : 1 - smooth(25, 80, d); return h * (1 - k) + (y - .15) * k; };
  const far = (x, z) => { const k = smooth(110, 260, Math.hypot(x, z)), hill = x > 0 ? 40 * smooth(110, 480, x) : 38 * smooth(230, 520, -x); return (heightAt(x, z) - .5) * (1 - k) + (hill - 3 + 3 * Math.sin(x * .013) * Math.cos(z * .011)) * k; };
  const g = new THREE.RingGeometry(1, 900, 96, 70); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = (r / 900) ** .8; p.setXYZ(i, x * k, H(x * k, z * k), z * k); }
  g.computeVertexNormals();
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: 0x34492f, roughness: 1, clippingPlanes: planes, clipIntersection: true})));
  const field = within([[-18, 24], [-8, 24], [6, 44], [9, 26], [16, 26], [22, 55], [48, 105], [-4, 115], [-12, 60], [-6, 47]]);   // open ground in the LiDAR
  const rows = [], n = LIGHT ? 1100 : 3600;
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, r = 45 + R() ** 1.3 * 420, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (inside(x, z) || (x < -118 && x > -215) || field(x, z) || beside(x, z)[0] < 5) continue;   // leaves the river open to the west, and the big field to the south
    rows.push([x, z, 4.5 + R() * 8, Math.floor(R() * 6), H(x, z)]);
  }
  planter(group, heightAt, 120)(rows, mat, .56, tops.trees);
}

// A plant that can be placed and moved like any other object: three crossed cards from the sprite sheets
const cards = {};
export function standingPlant(kind, h, w) {
  const [file, cols, rows, cell, top] = kind === 'birch' ? ['trees.webp', 6, 1, 0, .984] : ['plants.webp', 4, 3, 0, .8];
  cards[kind] ??= leafy(unlit(new THREE.MeshBasicMaterial({map: tex(file), alphaTest: .3, side: THREE.DoubleSide})));
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(w, h / top), uv = p.attributes.uv; p.translate(0, h / top / 2, 0);
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (cell + .004 + uv.getX(k) * .992) / cols, 1 - (1.003 - uv.getY(k) * .996) / rows);
    const m = new THREE.Mesh(p, cards[kind]); m.rotation.y = i * Math.PI / 3; g.add(m);
  }
  return g;
}

// Wild planting for the Vision: a clump of plants from the same sheet as one mesh, so a hundred clumps stay cheap on a phone.
// Winter drawings, tinted: tussock grass and seed heads, evergreen sedge and fern green, red dogwood stems, hazel coppice.
const WILD = {
  meadow: {n: 9, spread: 1.1, cells: [2, 3, 4, 11, 11, 4], h: [.35, .85], tint: [[1, 1, 1], [1.05, 1, .85], [.92, .95, .8]]},
  sedge: {n: 7, spread: .9, cells: [2, 3, 4], h: [.3, .6], tint: [[.5, .78, .42], [.42, .66, .36], [.62, .82, .45]]},
  dogwood: {n: 4, spread: .7, cells: [5, 6], h: [1.3, 2.1], tint: [[1.15, .8, .45], [.8, .95, .5], [.7, .88, .45]], under: 3},
  bush: {n: 5, spread: .85, cells: [0, 1, 8, 9, 0, 8], h: [1.1, 2.0], tint: [[.62, .95, .5], [.5, .82, .42], [.72, 1, .55], [.56, .88, .5]], under: 2},
  hazel: {n: 3, spread: .6, cells: [5, 6], h: [2.6, 3.8], tint: [[.82, 1, .6], [.9, 1, .66]], under: 4},
};
let wildMat, wildN = 0;
// Plants as crossed cards from the sheet, gathered into one mesh. plant(x, z, height, width, cell on the sheet, tint, ground height)
function wildSheet(rnd) {
  const cols = 4, rows = 3, P = [], U = [], C = [], I = [];
  const plant = (x, z, h, w, cell, t, y = 0) => {
    const turn = rnd() * 3.14, cu = cell % cols, cv = Math.floor(cell / cols);
    for (let k = 0; k < (LIGHT ? 2 : 3); k++) {
      const a = turn + k * Math.PI / (LIGHT ? 2 : 3), dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2, i = P.length / 3;
      P.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dx, y + h / .8, z + dz, x - dx, y + h / .8, z - dz);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { U.push((cu + .004 + u * .992) / cols, 1 - (cv + 1.003 - v * .996) / rows); C.push(...t); }
      I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  };
  const mesh = () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    wildMat ??= leafy(unlit(new THREE.MeshBasicMaterial({map: tex('plants.webp'), alphaTest: .3, side: THREE.DoubleSide, vertexColors: true})), 1.25);
    return new THREE.Mesh(g, wildMat);
  };
  return {plant, mesh};
}
// Many wild plants of mixed kinds in one mesh, where they are told to stand: [x, y, z, kind, size (1 as in WILD)]
export function wildRow(list) {
  let sd = 4211; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, {plant, mesh} = wildSheet(rnd);
  for (const [x, y, z, kind, size = 1] of list) {
    const W = WILD[kind], h = (W.h[0] + rnd() * (W.h[1] - W.h[0])) * size;
    plant(x, z, h, h * (W.cells[0] > 4 ? .8 : W.under ? 1.1 : 1.5), W.cells[Math.floor(rnd() * W.cells.length)], W.tint[Math.floor(rnd() * W.tint.length)], y);
  }
  return mesh();
}
export function wildClump(kind) {
  const W = WILD[kind];
  let sd = 977 + 131 * wildN++ + kind.length * 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const {plant, mesh} = wildSheet(rnd);
  for (let i = 0; i < W.n; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * W.spread, h = W.h[0] + rnd() * (W.h[1] - W.h[0]);
    plant(Math.cos(a) * r, Math.sin(a) * r, h, h * (W.cells[0] > 4 ? .8 : 1.5), W.cells[Math.floor(rnd() * W.cells.length)], W.tint[Math.floor(rnd() * W.tint.length)]);
  }
  for (let i = 0; i < (W.under || 0); i++) { const a = rnd() * 6.283, r = .3 + rnd() * W.spread, h = .3 + rnd() * .35; plant(Math.cos(a) * r, Math.sin(a) * r, h, h * 1.5, [2, 3, 4][i % 3], i % 2 ? [.5, .75, .42] : [1, 1, .9]); }
  const grp = new THREE.Group(); grp.add(mesh()); return grp;
}
