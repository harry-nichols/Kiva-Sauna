// Noise drops, length and cost of a wall line, without opening the site.
//   node tools/noise/line.mjs                      the walls in Phase 2 of index.html (or: phase1)
//   node tools/noise/line.mjs '[[[-7,2.6],[-7,6.6]],[[-3.4,8.4],[-3.4,16.4]]]'     runs of [x, z] corners, shed-local metres
// Runs are tried with the Phase 2 saunas and tubs. Figures are for a solid 2 m wall, good to about 3 dB. The panel on the site has the final say.
import fs from 'node:fs';
import {EAR, roadSources, change, levelToday, screenLine} from '../../noise/model.js';
import {SIMPLE, LONG, HIGH} from '../../noise/road-wall.js';

const read = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const t = JSON.parse(read('terrain.json')), grid = JSON.parse(read('noise/defra-laeq16h.json')), html = read('index.html');
const heightAt = (x, z) => {
  const i = Math.max(0, Math.min(t.nx - 1, Math.round((x - t.ox + t.w / 2) / t.w * (t.nx - 1)))), j = Math.max(0, Math.min(t.nz - 1, Math.round((z - t.oz + t.d / 2) / t.d * (t.nz - 1))));
  return t.h[j * t.nx + i] - t.base;
};
const sources = roadSources(JSON.parse(read('noise/portway.json')));
const num = (o, k) => +html.match(new RegExp('const ' + o + '=\\{[^}]*\\b' + k + ':(-?[\\d.]+)'))[1];
const SX = num('SHED', 'x'), SZ = num('SHED', 'z'), A = num('SHED', 'turn') * Math.PI / 180, c = Math.cos(A), s = Math.sin(A);
const world = ([x, z]) => [SX + x * c + z * s, SZ - x * s + z * c], local = (x, z) => [(x - SX) * c - (z - SZ) * s, (x - SX) * s + (z - SZ) * c];
const arg = process.argv[2], phase = arg === 'phase1' ? 'phase1' : 'phase2';
const items = JSON.parse(html.match(new RegExp(` ${phase}:(\\[\\[.*?\\]\\])`))[1]);
const wall = (x, z, r, L) => ({L, line: screenLine({x, z, r, L, h: 2, tl: 30, y: heightAt(x, z)})});

let walls;
if (arg?.startsWith('[')) {
  walls = JSON.parse(arg).flatMap(run => run.slice(1).flatMap((b, i) => {
    const [p, q] = [world(run[i]), world(b)], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / 4)), r = Math.atan2(p[1] - q[1], q[0] - p[0]);
    return Array.from({length: n}, (_, k) => wall(p[0] + (q[0] - p[0]) * (k + .5) / n, p[1] + (q[1] - p[1]) * (k + .5) / n, r, len / n));
  }));
} else walls = items.filter(o => /^earth(wall|curve)$/.test(o[0])).map(([k, x, z, r]) => wall(x, z, r, k === 'earthwall' ? 4 : 2));

// The Vision's wall along the whole road is one object, with its line in noise/road-wall.js
if (!arg?.startsWith('[') && items.some(o => o[0] === 'road_wall')) walls.push(...SIMPLE.flatMap(r => r.slice(1).map((b, i) => ({L: Math.hypot(b[0] - r[i][0], b[1] - r[i][1]), line: {x1: r[i][0], z1: r[i][1], x2: b[0], z2: b[1], top: (r[i][2] + b[2]) / 2 + HIGH, tl: 30}}))));

const mean = list => ['0', '1'].map(i => list.reduce((a, p) => a + p[i], 0) / list.length);
const doors = items.filter(o => /^sauna_|^trailer$|^barrel_sauna$/.test(o[0])).map(([, x, z, r]) => ({west: local(x, z)[0] < 0, at: [x - 2.5 * Math.cos(r), z + 2.5 * Math.sin(r)]}));
const tubs = items.filter(o => /^plunge/.test(o[0]) && Math.hypot(...local(o[1], o[2])) < 9).map(o => [o[1], o[2]]), fire = items.filter(o => o[0] === 'firepit').map(o => [o[1], o[2]]);
const spots = {'Canopy seating': [world([-3.6, 5.1])], 'Plunge tubs': tubs, 'Saunas, west end': doors.filter(d => d.west).map(d => d.at), 'Saunas, other': doors.filter(d => !d.west).map(d => d.at), 'Fire pit': fire, 'Food tables': items.filter(o => o[0] === 'table').map(o => [o[1], o[2]])};
const shed = [screenLine({x: SX, z: SZ, r: A, L: num('SHED', 'L'), h: 3.3, tl: 22}), screenLine({x: SX, z: SZ, r: A + Math.PI / 2, L: 5.5, h: 3.3, tl: 22})];
for (const [name, list] of Object.entries(spots)) {
  if (!list.length) continue;
  const [x, z] = mean(list), before = levelToday(grid, x, z), d = change({x, z, y: heightAt(x, z) + EAR}, sources, walls.map(w => w.line), shed);
  console.log(name.padEnd(18), `${before.toFixed(0)} dB, ${d.toFixed(1)}`);
}
const len = walls.reduce((a, w) => a + w.L, 0);
console.log(`${len.toFixed(1)} m of wall in ${walls.length} pieces: about £${(Math.round(len * 2 / 1.8 * 92.39 / 100) * 100).toLocaleString('en-GB')} in hurdles, plus posts and ${Math.round(len * .8)} m³ of soil`);
