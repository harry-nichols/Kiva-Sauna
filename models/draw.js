// Small helpers for what is drawn or built in code instead of loaded
import * as THREE from 'three';

// random(7) gives a function whose numbers, between 0 and 1, are the same on every visit
export const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// A picture that repeats over a surface, rx times across and ry times up. draw(g, w, h) paints it
export function picture(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t;
}

// A box round the spot x, y, z that casts and takes shadows
export const block = (w, h, d, material, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
