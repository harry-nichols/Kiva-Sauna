// Checks the noise estimate outside the browser: node tools/noise/check.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {EAR, crtn, roadSources, arrivals, change, levelToday, screenLine} from '../../noise/model.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../../' + f, import.meta.url)));
const t = read('terrain.json'), grid = read('noise/defra-laeq16h.json');
const heightAt = (x, z) => {
  const i = Math.max(0, Math.min(t.nx - 1, Math.round((x - t.ox + t.w / 2) / t.w * (t.nx - 1)))), j = Math.max(0, Math.min(t.nz - 1, Math.round((z - t.oz + t.d / 2) / t.d * (t.nz - 1))));
  return t.h[j * t.nx + i] - t.base;
};
const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const road = JSON.parse(html.match(/const PORTWAY=(\[\[.*?\]\]);/)[1]);
const sources = roadSources(read('noise/portway.json')), ear = {x: 0, z: 5, y: heightAt(0, 5) + EAR};
const wall = (h, tl = 25, L = 40) => [screenLine({x: -12, z: 5, r: Math.PI / 2, L, h, tl, y: heightAt(-12, 5)})];

assert.equal(grid.db.length, grid.nx * grid.nz);
assert(levelToday(grid, road[3][0], road[3][1]) > 70, 'the road should be the loudest place');
assert(Math.abs(crtn(1, true) - 15.4) < .01 && Math.abs(crtn(1e-3, true) - 5) < .1, 'CRTN curve');
assert.equal(change(ear, sources, []), 0);
const d = [1, 2, 3].map(h => change(ear, sources, wall(h)));
assert(d[0] > d[1] && d[1] > d[2], 'taller screens should do more');
assert(change(ear, sources, wall(2, 2)) > -2, 'a gappy screen should do little');
assert(change(ear, sources, wall(2, 25, 6)) > d[1], 'a short screen should do less');

// The whole road, not just the stretch beside the site
assert(Math.max(...sources.map(s => s.z)) > 2000 && Math.min(...sources.map(s => s.x)) < -2500, 'the route should run from Hotwells to Avonmouth');
assert(sources.every(s => s.ground.length === sources.grid.nx * sources.grid.nz && s.land.length === s.ground.length), 'loss grids');
// Its pattern across the site should match Defra's own map, which was made separately
const off = [];
for (let x = -95; x <= 40; x += 9) for (let z = -100; z <= 60; z += 10) {
  if (Math.min(...sources.map(s => Math.hypot(s.x - x, s.z - z))) < 15) continue;
  let e = 0; arrivals({x, z, y: heightAt(x, z) + EAR}, sources, [], [], (i, a) => { e += a; });
  off.push(10 * Math.log10(e) - levelToday(grid, x, z));
}
const mid = [...off].sort((a, b) => a - b)[off.length >> 1], rms = Math.sqrt(off.reduce((a, v) => a + (v - mid) ** 2, 0) / off.length);
console.log(`Against Defra's map at ${off.length} spots: typically ${rms.toFixed(1)} dB apart`);
assert(rms < 2.5, 'the route model should agree with Defra');
console.log('Veranda seating today', levelToday(grid, 0, 5).toFixed(1), 'dB. A 40 m screen 12 m west, at 1, 2 and 3 m high:', d.map(v => v.toFixed(1)).join(', '), 'dB');
