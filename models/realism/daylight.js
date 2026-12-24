// Sun, sky and lights for any time of day: the sun follows its real path over the site, the sky and everything lit by it
// change colour with the sun's height, and lamps, festoons and windows come on by themselves around sunset.
import {POST, RAIL, spaced} from '../popup/string-lights.js?v=1';
import * as THREE from 'three';
import {LIGHT, wake} from './detail.js?v=2';

const {degToRad, smoothstep, clamp, lerp} = THREE.MathUtils;

// Every lit surface works through all the lamp lights at every pixel. Skip the ones that are off or out of reach: same picture, far less work by day.
{ const C = THREE.ShaderChunk, [a, b] = [C.lights_fragment_begin.indexOf('NUM_POINT_LIGHTS'), C.lights_fragment_begin.indexOf('NUM_SPOT_LIGHTS')];
  if (a > 0 && b > a) C.lights_fragment_begin = C.lights_fragment_begin.slice(0, a) + C.lights_fragment_begin.slice(a, b).replace('RE_Direct( directLight', 'if ( directLight.visible ) RE_Direct( directLight') + C.lights_fragment_begin.slice(b); }

/* ---- Where the sun is ----
   Spring equinox (20 March) at the site, in clock time (GMT): sunrise about 06:15, sunset about 18:20. */
const LAT = degToRad(51.475), NOON = 12 + 2.65 / 15 + .125;   // solar noon: 2.65 degrees west, equation of time 7.5 minutes
export function sunAt(hours, out = new THREE.Vector3()) {
  const h = degToRad((hours - NOON) * 15);
  return out.set(-Math.sin(h), Math.cos(LAT) * Math.cos(h), Math.sin(LAT) * Math.cos(h));   // x east, y up, z south
}
const MOON = new THREE.Vector3(.55, .62, .56).normalize();

/* ---- The look at each sun height, in degrees. Colours are linear light, not sRGB. ---- */
const KEYS = [
  {a: -12, zen: [.006, .011, .03], hor: [.016, .024, .05], glow: [0, 0, 0], belt: [0, 0, 0], lit: [.02, .026, .045], shade: [.008, .011, .022], sun: [0, 0, 0], amb: [.09, .12, .21], env: 3.4, star: 1},
  {a: -6, zen: [.018, .036, .105], hor: [.11, .1, .17], glow: [.5, .2, .08], belt: [.03, .02, .05], lit: [.14, .09, .13], shade: [.04, .045, .09], sun: [0, 0, 0], amb: [.19, .19, .29], env: 2.5, star: .35},
  {a: -1, zen: [.045, .085, .23], hor: [.27, .14, .16], glow: [1.15, .26, .03], belt: [.13, .05, .09], lit: [1, .27, .13], shade: [.2, .15, .23], sun: [1, .27, .07], amb: [.48, .4, .45], env: 1.9, star: 0},
  {a: 3, zen: [.075, .155, .37], hor: [.36, .165, .095], glow: [1.25, .3, .02], belt: [.16, .07, .09], lit: [1.35, .42, .13], shade: [.38, .3, .36], sun: [6, 2.5, .85], amb: [.56, .48, .48], env: .95, star: 0},
  {a: 11, zen: [.14, .3, .66], hor: [.68, .6, .52], glow: [1.2, .68, .26], belt: [.04, .03, .03], lit: [1.5, 1.3, 1.05], shade: [.56, .57, .64], sun: [6.4, 4.5, 2.6], amb: [.66, .66, .68], env: .7, star: 0},
  {a: 32, zen: [.13, .33, .82], hor: [.66, .82, .98], glow: [.5, .48, .4], belt: [0, 0, 0], lit: [1.5, 1.48, 1.42], shade: [.74, .8, .9], sun: [7.2, 6.5, 5.4], amb: [.8, .82, .82], env: .62, star: 0},
];
const FIELDS = ['zen', 'hor', 'glow', 'belt', 'lit', 'shade', 'sun', 'amb'];
const look = Object.fromEntries(FIELDS.map(f => [f, new THREE.Color()]));
function lookAt(alt) {
  let i = 0; while (i < KEYS.length - 2 && alt > KEYS[i + 1].a) i++;
  const p = KEYS[i], q = KEYS[i + 1], t = clamp((alt - p.a) / (q.a - p.a), 0, 1);
  FIELDS.forEach(f => look[f].setRGB(...p[f].map((v, k) => lerp(v, q[f][k], t))));
  look.env = lerp(p.env, q.env, t); look.star = lerp(p.star, q.star, t);
  return look;
}

/* ---- Pictures of real plants, road paint and the 3D map take no light from three.js, so they are tinted instead ---- */
export const DAY = {uAmb: {value: new THREE.Color(1, 1, 1)}, uSunC: {value: new THREE.Color(0, 0, 0)}, uSunD: {value: new THREE.Vector3(0, 1, 0)}};
const flat = [], tint = new THREE.Color(1, 1, 1), noonTint = new THREE.Color();
const tintOf = (l, out) => out.setRGB(l.amb.r + l.sun.r * .1, l.amb.g + l.sun.g * .1, l.amb.b + l.sun.b * .1);
export function unlit(m) { m.userData.base = m.color.clone(); m.color.copy(m.userData.base).multiply(tint); flat.push(m); return m; }

/* ---- Materials that glow at night (bulbs, lit windows) ---- */
const lamps = []; let glow = 0;
export function lamp(m, day = .06) { m.userData.lamp = {on: m.emissiveIntensity * 1.6, day}; lamps.push(m); m.emissiveIntensity = m.userData.lamp.on * lerp(day, 1, glow); return m; }

const SKY = `
uniform vec3 uZen,uHor,uGlow,uBelt,uLit,uShade,uSun,uMoon,uFloor,uEarth; uniform float uStar,uEnv,uDisc; varying vec3 vD;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<${LIGHT ? 4 : 6};i++){s+=a*vn(p);p=mat2(.8,-.6,.6,.8)*p*2.07+3.1;a*=.5;}return s;}
void main(){
 vec3 d=normalize(vD); float y=max(d.y,0.),sd=max(dot(d,uSun),0.);
 float near=pow(dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5))*.5+.5,3.);
 vec3 c=mix(uHor,uZen,1.-exp(-y*3.6));
 c+=uGlow*(near*exp(-y*7.)*.6+pow(sd,10.)*.16+pow(sd,90.)*.35);
 c+=uBelt*(1.-near)*exp(-pow((y-.16)/.11,2.));
 // small fair-weather clouds and high wisps, lit from the sun's side
 vec2 p=d.xz/(y+.16); vec2 s=normalize(uSun.xz+1e-5)*.16;
 float f=fbm(p*1.15+4.),f2=fbm(p*1.15+4.+s),w=fbm(p*vec2(.5,2.1)+20.);
 float cov=smoothstep(.53,.7,f)*.92,wisp=smoothstep(.5,.85,w)*.42; float up=smoothstep(.015,.14,y);
 vec3 cc=mix(uShade,uLit*(1.+.5*pow(sd,6.)),clamp(.62+(f-f2)*4.5-(f-.6)*1.1,0.,1.));
 c=mix(c,mix(c,uLit,.75),wisp*up); c=mix(c,cc,cov*up);
 if(uEnv<.5){
  float clear=1.-cov*up;
  c+=uGlow*vec3(5.,5.,4.)*uDisc*smoothstep(.99955,.99985,sd)*(.25+.75*clear);
  if(uStar>.01){ vec2 q=d.xz/(d.y+.35)*90.,i=floor(q); float r=h2(i); vec2 o=vec2(h2(i+7.),h2(i+19.))*.6+.2;
   c+=vec3(.8,.88,1.)*uStar*clear*up*step(.955,r)*smoothstep(.16,.02,length(fract(q)-o))*(.15+.85*h2(i+3.));
   float md=max(dot(d,uMoon),0.); c+=vec3(.75,.8,.9)*uStar*(smoothstep(.99972,.99984,md)*1.1+pow(md,400.)*.09); }
 }
 // well below the horizon: shaded undergrowth, seen through gaps where the 3D map is cut along the boundary
 vec3 low=mix(uFloor,uEarth,smoothstep(-.03,-.14,d.y)); c=mix(low,c,smoothstep(-.02,.005,d.y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function createDaylight({renderer, scene, sun, hemi, heightAt}) {
  scene.fog = new THREE.Fog(0xffffff, 80, 950);
  scene.background = null; hemi.intensity = 0;
  const U = {uSun: {value: new THREE.Vector3()}, uMoon: {value: MOON}, uFloor: {value: new THREE.Color()}, uEarth: {value: new THREE.Color()}, uStar: {value: 0}, uDisc: {value: 1}};
  for (const f of ['zen', 'hor', 'glow', 'belt', 'lit', 'shade']) U['u' + f[0].toUpperCase() + f.slice(1)] = {value: look[f]};
  const vertexShader = 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }';
  const envFloor = {value: new THREE.Color()};
  const dome = env => new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({uniforms: {...U, uEnv: {value: env}, ...(env ? {uFloor: envFloor, uEarth: envFloor} : {})}, vertexShader, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false, depthTest: !env, fog: false}));
  const sky = dome(0); sky.name = 'Sky'; sky.frustumCulled = false; sky.renderOrder = 1; sky.raycast = () => {}; scene.add(sky);
  // The same sky, without the sun's disc, lights everything from all around
  const envScene = new THREE.Scene(), envDome = dome(1), pmrem = new THREE.PMREMGenerator(renderer); envDome.frustumCulled = false; envScene.add(envDome);
  let envRT = null, envDue = 0, envAt = -1e9;
  function refreshEnv() { const old = envRT; envRT = pmrem.fromScene(envScene, 0, .1, 100, {size: 128}); scene.environment = envRT.texture; old?.dispose(); envDue = 0; envAt = performance.now(); }

  let hours = 14; const dir = new THREE.Vector3(), tiles = {tint: new THREE.Color(1, 1, 1), group: null};
  tintOf(lookAt(34), noonTint);
  function set(h) {
    wake(600);   // long enough for the light from the sky to catch up
    hours = h; sunAt(h, dir);
    const alt = THREE.MathUtils.radToDeg(Math.asin(dir.y)), l = lookAt(alt), night = smoothstep(-alt, 3, 9);
    U.uSun.value.copy(dir); U.uStar.value = l.star; U.uDisc.value = smoothstep(alt, -3, 0);
    // One light does both jobs: the sun by day, then a faint moon once the sun is well down
    const moon = alt < -3;
    sun.position.copy(moon ? MOON : dir); if (!moon) sun.position.y = Math.max(sun.position.y, .035); sun.position.normalize().multiplyScalar(125);
    if (moon) { sun.color.setRGB(.5, .66, 1); sun.intensity = .95 * night; }
    else { const m = Math.max(l.sun.r, l.sun.g, l.sun.b, 1e-4); sun.color.copy(l.sun).multiplyScalar(1 / m); sun.intensity = m * smoothstep(alt, -1.5, 1.5); }
    // Long shadows near sunset soften
    sun.shadow.radius = lerp(4.5, 1.8, smoothstep(alt, 2, 20)); sun.shadow.intensity = lerp(.8, .94, smoothstep(alt, 2, 20));
    scene.fog.color.copy(l.hor).lerp(l.zen, .12).add(new THREE.Color().copy(l.glow).multiplyScalar(.07)); U.uFloor.value.copy(scene.fog.color);
    U.uEarth.value.copy(l.amb).multiply(new THREE.Color(.05, .058, .032)); envFloor.value.copy(l.amb).multiply(new THREE.Color(.2, .19, .14)).add(new THREE.Color().copy(l.sun).multiplyScalar(.035 * Math.max(0, dir.y)));
    scene.environmentIntensity = l.env; envDue = 1;
    DAY.uAmb.value.copy(l.amb); DAY.uSunC.value.copy(l.sun).multiplyScalar(.15); DAY.uSunD.value.copy(dir);
    tintOf(l, tint); flat.forEach(m => m.color.copy(m.userData.base).multiply(tint));
    tiles.tint.setRGB(...['r', 'g', 'b'].map(k => Math.min(1, tint[k] / noonTint[k]))); tintTiles();
    glow = 1 - smoothstep(alt, -3, 4);
    lamps.forEach(m => m.emissiveIntensity = m.userData.lamp.on * lerp(m.userData.lamp.day, 1, glow));
    halos.material.uniforms.uGlow.value = glow; halos.visible = glow > .01; pools.visible = glow > .01; poolMat.color.setRGB(1, .9, .72).multiplyScalar(.075 * glow);
  }
  const tintTiles = () => tiles.group?.traverse(o => { if (o.material?.color) o.material.color.copy(tiles.tint); });

  /* ---- Lights. Bulbs near each other share one real light; the few nearest the viewer's focus are lit for real, the rest glow ---- */
  const SLOTS = LIGHT ? 4 : 8, REACH = LIGHT ? 4.6 : 3.2;
  const slots = Array.from({length: SLOTS}, () => { const p = new THREE.PointLight(0xffb469, 0, 13, 2); scene.add(p); return {p, src: null, level: 0}; });
  const bays = (n, span, h, sag) => Array.from({length: n}, (_, i) => { const x = -span / 2 + .25 + i * .5; return [x, h - sag * (1 - (2 * x / span) ** 2) - .095, 0, .34]; });
  const KIND = {   // bulbs: [x, y, z, halo size]; at: where the light comes from; power in candela
    festoon_bay: {bulbs: bays(6, 3, 2.4, .25), at: [[0, 2, 0]], power: 2.6},
    festoon_post: {bulbs: spaced(POST, .15).map(p => [...p, .13]), at: [[0, 1.3, .3]], power: .8},   // dim and warm: enough to see the veranda by, not to light the trees
    festoon_rail: {bulbs: spaced(RAIL, .15).map(p => [...p, .13]), at: [[0, 2, .25]], power: 1.2},
    festoon: {bulbs: bays(20, 10, 2.95, .5), at: [[-2.6, 2.3, 0], [2.6, 2.3, 0]], power: 5},
    lights: {bulbs: [0, 1, 2, 3, 4].map(i => [.25 + i * .5, 2.85 - Math.sin(i / 4 * Math.PI) * .25, 0, .4]), at: [[1.2, 2.4, 0]], power: 4},
    trailer: {bulbs: [], at: [[0, 1.6, 1.9]], power: 3.5},
    shed: {bulbs: [], at: [[-3.9, 2.6, -.4], [0, 2.6, -.4], [3.9, 2.6, -.4]], power: 6},   // batten lights inside (models/site/shed-inside.js)
    snug: {bulbs: [], at: [[-.9, 1.9, .1], [1.6, 1.2, -.4]], power: 4},   // pendant lamps and the stove inside the Snug
    // indoor lamps (tools/popup-models/interior.mjs)
    floor_lamp: {bulbs: [[0, 1.44, 0, .55]], at: [[0, 1.35, 0]], power: 3},
    pendant_lamp: {bulbs: [[0, 2.08, 0, .5]], at: [[0, 1.85, 0]], power: 3.2},
    lantern_set: {bulbs: [[-.12, .27, -.05, .3], [.16, .2, 0, .24]], at: [[0, .45, 0]], power: 1.2},
    hooded_light: {bulbs: [[0, 2.13, .3, .3]], at: [[0, 1.75, .4]], power: 8, color: 0xffa95c, pool: 3.4},   // warm, hooded and low: light on the ground, none sideways or up
    firepit: {bulbs: [[0, .5, 0, 1.5]], at: [[0, .8, 0]], power: 7, color: 0xff8a3c},
  };
  const WARM = new THREE.Color(0xffb469);
  const halos = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uGlow: {value: 0}, uH: {value: 800}},
    vertexShader: 'attribute float size; attribute vec3 tone; varying vec3 vC; uniform float uH; void main(){ vC=tone; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(size*projectionMatrix[1][1]*uH*.5/max(-p.z,.1),2.,220.); gl_Position.z-=.0002*gl_Position.w; }',
    fragmentShader: 'varying vec3 vC; uniform float uGlow; void main(){ float r=length(gl_PointCoord-.5)*2.; float k=max(0.,1.-r); gl_FragColor=vec4(vC*(k*k*k*.55+smoothstep(.2,.08,r)*.7)*uGlow,1.); }'}));
  halos.frustumCulled = false; halos.raycast = () => {}; halos.renderOrder = 3; scene.add(halos);
  const poolMat = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false});
  const pools = new THREE.Group(); scene.add(pools);
  let spots = [];   // a soft pool under each hooded lamp, so the lit routes show from far off too; it gives way to the real light up close
  let street = [], sources = [], sign = '', nextScan = 0;

  // Lighting columns: a pale lantern and a pool of light on the ground under each
  function streetLamps(list) {
    street = list.map(([x, z, r, s]) => ({x: x + Math.cos(r) * 1.45 * s, z: z - Math.sin(r) * 1.45 * s, y: heightAt(x, z) + 9.85 * s, s}));
    street.forEach(l => {
      const R = 13 * l.s + 2, g = new THREE.RingGeometry(.01, R, 28, 10), p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), k = Math.max(0, 1 - Math.hypot(u, v) / R); p.setXYZ(i, l.x + u, heightAt(l.x + u, l.z - v) + .16, l.z - v); c.fill(k * k * (3 - 2 * k), i * 3, i * 3 + 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, poolMat); m.raycast = () => {}; pools.add(m);
    });
    sign = '';
  }
  const v = new THREE.Vector3();
  function lampPool(at, R, c) {
    const g = new THREE.RingGeometry(.01, R, 24, 6), p = g.attributes.position, k = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), w = p.getY(i), f = Math.max(0, 1 - Math.hypot(u, w) / R); p.setXYZ(i, at.x + u, heightAt(at.x + u, at.z - w) + .12, at.z - w); k.fill(f * f * (3 - 2 * f), i * 3, i * 3 + 3); }
    g.setAttribute('color', new THREE.BufferAttribute(k, 3));
    const m = new THREE.Mesh(g, poolMat.clone()); m.raycast = () => {}; m.userData.tone = c; pools.add(m); return m;
  }
  function scan(objects) {
    const lit = objects.filter(o => KIND[o.userData.kind]);
    const now = street.length + '|' + lit.map(o => o.userData.kind + o.position.toArray().concat(o.rotation.y, o.scale.x).map(n => n.toFixed(2))).join();
    if (now === sign) return; sign = now;
    const pos = [], size = [], tone = [], raw = [];
    spots.forEach(m => { pools.remove(m); m.geometry.dispose(); m.material.dispose(); }); spots = [];
    lit.forEach(o => { const K = KIND[o.userData.kind], c = K.color ? new THREE.Color(K.color) : WARM; o.updateMatrixWorld();
      K.bulbs.forEach(([x, y, z, s]) => { v.set(x, y, z).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); size.push(s); tone.push(c.r, c.g, c.b); });
      K.at.forEach(a => { const at = new THREE.Vector3(...a).applyMatrix4(o.matrixWorld), pool = K.pool ? lampPool(at, K.pool, c) : null; if (pool) spots.push(pool); raw.push({at, power: K.power, c, solo: !!K.color, pool}); }); });
    street.forEach(l => { pos.push(l.x, l.y, l.z); size.push(2.6 * l.s); tone.push(.95, .9, .78); if (l.s < .9) raw.push({at: new THREE.Vector3(l.x, l.y - .3, l.z), power: 26, c: new THREE.Color(1, .88, .7), solo: true}); });
    halos.geometry.dispose(); const g = halos.geometry = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 3));
    sources = [];
    raw.forEach(s => { const near = !s.solo && sources.find(q => !q.solo && q.at.distanceTo(s.at) < REACH);
      if (near) { near.at.multiplyScalar(near.power).addScaledVector(s.at, s.power).divideScalar(near.power + s.power); near.power += s.power; } else sources.push({...s, at: s.at.clone()}); });
    slots.forEach(s => { s.src = null; });
  }
  function share(focus) {
    const best = [...sources].sort((a, b) => a.at.distanceTo(focus) - b.at.distanceTo(focus)).slice(0, SLOTS);
    slots.forEach(s => { if (s.src && !best.includes(s.src)) s.src = null; });
    const held = new Set(slots.map(s => s.src)), free = slots.filter(s => !s.src);
    best.filter(b => !held.has(b)).forEach(b => { const s = free.shift(); s.src = b; s.level = 0; s.p.position.copy(b.at); s.p.color.copy(b.c); s.p.distance = b.power > 20 ? 22 : 13; if (glow > 0) wake(600); });
  }
  function frame(focus, objects) {
    const now = performance.now();
    if (envDue && now - envAt > 140) refreshEnv();
    if (now > nextScan) { nextScan = now + 300; scan(objects); share(focus); tintTiles(); }
    slots.forEach(s => { s.level = Math.min(1, s.level + .05); s.p.intensity = s.src ? s.src.power * s.level * glow : 0; });
    spots.forEach(m => m.material.color.copy(m.userData.tone).multiplyScalar(.12 * glow));
    slots.forEach(s => s.src?.pool?.material.color.multiplyScalar(1 - .85 * s.level));
    halos.material.uniforms.uH.value = renderer.domElement.height;
  }
  set(hours);
  return {set, frame, streetLamps, get hours() { return hours; }, set tiles(g) { tiles.group = g; tintTiles(); }, get glow() { return glow; }};
}
