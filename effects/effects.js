// Moving smoke, steam, flames and water. Everything moves on the graphics card from one clock, so it costs one extra draw call
// (plus a few lines in the water's own shader) and no work per frame on the processor.
// Smoke leaves the flues of the saunas, hot tub and Snug, steam lifts off the hot tub, and the fire pits burn.
// To add one, give the object's kind a line in FX: [kind of puff, how many, x, y, z, spread] in the model's own metres.
// Flue tops were measured from the models, so change them here if a model's flue moves.
import * as THREE from 'three';
import {DAY} from '../models/realism/daylight.js?v=26';

const SMOKE = 0, STEAM = 1, FLAME = 2;
const FX = {
  barrel_sauna: [[SMOKE, 12, 1.7, 3.6, -.42, .04]], sauna_blue: [[SMOKE, 12, .86, 3.3, .05, .04]], sauna_black: [[SMOKE, 12, .12, 2.95, -.42, .04]],
  hottub_wood: [[SMOKE, 9, 1.2, 2.68, 0, .04], [STEAM, 12, -.17, .95, 0, .7]], snug: [[SMOKE, 10, 2.3, 3.95, -.9, .04]],
  firepit: [[FLAME, 16, 0, .3, 0, .15], [SMOKE, 8, 0, .95, 0, .08]],
};
const WATER = /^plunge|^hottub/, FAR = 110;   // metres from the viewer at which the puffs have faded out

const vertexShader = `
attribute vec3 aFrom; attribute vec4 aPuff; uniform float uTime; varying vec2 vUv; varying vec4 vP; varying float vSeed;
void main(){
 float kind=aPuff.x,s=aPuff.y,dur=kind<.5?7.:kind<1.5?4.5:.95; dur*=.85+.3*fract(s*7.13);
 float age=uTime/dur+aPuff.z,t=fract(age),turn=floor(age); vec2 r=fract(vec2(s*13.7+turn*.37,s*5.3+turn*.61))*6.2832;
 vec3 p=aFrom; p.xz+=vec2(cos(r.x),sin(r.x))*sqrt(r.y/6.2832)*aPuff.w; float size,a; vec2 shape=vec2(1.);
 if(kind<.5){ // smoke: straight up at first, then leaning north-east with the usual south-westerly
  float gust=.75+.25*sin(uTime*.31+aFrom.x); p.y+=2.6*t-.7*t*t; p.xz+=vec2(.85,-.5)*gust*2.4*t*t+.16*t*vec2(sin(uTime*.8+s*40.),cos(uTime*.7+s*31.));
  size=.26+1.2*t; a=.8*smoothstep(0.,.08,t)*pow(1.-t,1.3); }
 else if(kind<1.5){ p.y+=.75*t; p.xz+=vec2(.3,-.18)*t*t+.1*t*vec2(sin(uTime+s*50.),cos(uTime*.9+s*20.)); size=.35+.55*t; a=.62*smoothstep(0.,.25,t)*(1.-t); }
 else { p.y+=.62*t; p.xz=mix(p.xz,aFrom.xz,.75*t); p.x+=.05*sin(uTime*9.+s*40.)*t; size=.32*(1.-.7*t); shape.y=1.7; a=.8*smoothstep(0.,.12,t)*(1.-t); }
 vec4 mv=viewMatrix*vec4(p,1.); float d=-mv.z; a*=smoothstep(${FAR.toFixed(1)},${(FAR * .6).toFixed(1)},d)*smoothstep(.5,2.2,d);
 float w=kind<1.5?r.y+t*.8*(s-.5):0.; vec2 q=position.xy; mv.xy+=mat2(cos(w),sin(w),-sin(w),cos(w))*(q*shape)*size;
 vUv=q*2.; vP=vec4(kind,t,a,0.); vSeed=s*17.+turn; gl_Position=a<.003?vec4(2.,2.,2.,1.):projectionMatrix*mv;
}`;
const fragmentShader = `
uniform vec3 uAmb,uSunC; varying vec2 vUv; varying vec4 vP; varying float vSeed;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
 float r=length(vUv); if(r>1.)discard; float soft=1.-r*r*(3.-2.*r),a=vP.z,add=0.; vec3 c;
 if(vP.x<1.5){ a*=soft*(.35+1.1*vn(vUv*1.9+mod(vSeed,31.))); c=(uAmb*.75+uSunC*.6)*(vP.x<.5?vec3(.8,.82,.85):vec3(1.)); }
 else { a*=soft*(.5+.9*vn(vUv*vec2(2.4,1.3)-vec2(0.,vP.y*3.)+mod(vSeed,31.))); c=mix(vec3(3.2,1.7,.45),vec3(1.9,.38,.04),smoothstep(0.,.7,vP.y+r*.45)); add=.85; }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));
}`;

export function initEffects({scene, objects}) {
  const uTime = {value: 0}, quad = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.ShaderMaterial({uniforms: {uTime, uAmb: DAY.uAmb, uSunC: DAY.uSunC}, vertexShader, fragmentShader, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false});
  const puffs = new THREE.Mesh(new THREE.InstancedBufferGeometry(), mat);
  puffs.name = 'Smoke and steam'; puffs.frustumCulled = false; puffs.renderOrder = 4; puffs.raycast = () => {}; puffs.visible = false; scene.add(puffs);

  // Water gets small moving ripples on top of whatever its material already does
  const uRipple = {value: 1};
  function ripple(m) {
    if (m.userData.ripples) return; m.userData.ripples = true;
    const before = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r); s.uniforms.uTime = uTime; s.uniforms.uRipple = uRipple;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRip;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRip=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRip; uniform float uTime,uRipple;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec2 g=vec2(0.),p=vRip; g+=vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*13.+uTime*1.7); g+=vec2(-.5,.86)*cos(dot(p,vec2(-.5,.86))*19.-uTime*2.1); g+=vec2(.2,-.98)*cos(dot(p,vec2(.2,-.98))*29.+uTime*2.9+2.*sin(p.x*5.))*.8;
   g*=.05*uRipple*(1.-smoothstep(10.,40.,length(vViewPosition))); normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`);
    };
    m.customProgramCacheKey = () => 'ripple' + key.call(m); m.needsUpdate = true;
  }

  let on = false, seen = NaN, due = 0;
  // Changes when something that smokes, steams or holds water is added, moved, hidden or finishes loading
  const stamp = () => { let h = 0, n = 0; for (const o of objects) { const k = o.userData.kind; if (!FX[k] && !WATER.test(k) || !o.visible) continue;
    n++; h = (h * 31 + o.position.x * 7.1 + o.position.y * 3.7 + o.position.z * 13.3 + o.rotation.y * 5.9 + o.children.length + (o.children[0]?.userData.placeholder ? 1 : 0) + n) % 1e6; } return h + n * 1e6; };
  const v = new THREE.Vector3();
  function rebuild() {
    const from = [], puff = [];
    for (const o of objects) {
      const k = o.userData.kind; if (!o.visible) continue;
      if (WATER.test(k)) o.traverse(c => { if (c.isMesh && c.material.name === 'water') ripple(c.material); });
      if (!FX[k]) continue; o.updateWorldMatrix(true, false);
      for (const [kind, n, x, y, z, spread] of FX[k]) for (let i = 0; i < n; i++) {
        v.set(x, y, z).applyMatrix4(o.matrixWorld); from.push(v.x, v.y, v.z);
        puff.push(kind, (i * .618 + from.length * .0137) % 1, i / n, spread);
      }
    }
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(from), 3)); g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puff), 4));
    g.instanceCount = from.length / 3; puffs.geometry.dispose(); puffs.geometry = g; puffs.visible = from.length > 0;
  }
  return {
    get on() { return on; },
    set(v) { on = v; seen = NaN; due = 0; uRipple.value = v ? 1 : 0; if (!v) puffs.visible = false; },
    frame(now = performance.now()) {
      if (!on) return; uTime.value = now / 1000 % 3600;
      if (now >= due || now < due - 1000) { due = now + 250; const s = stamp(); if (s !== seen) { seen = s; rebuild(); } }
    },
  };
}
