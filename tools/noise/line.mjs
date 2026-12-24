// Noise drops and length of a wall line, without opening the site.
//   node tools/noise/line.mjs                      the walls in the Vision (or: phase1, growth)
//   node tools/noise/line.mjs '[[[-7,2.6],[-7,6.6]],[[-3.4,8.4],[-3.4,16.4]]]'     runs of [x, z] corners, shed-local metres
// Runs are tried with the Vision's saunas and tubs. Figures are for a solid 2 m wall, good to about 3 dB. The panel on the site has the final say.
import fs from 'node:fs';
import {EAR, roadSources, change, levelToday, screenLine, seating, shedWalls} from '../../noise/model.js';
import {SAUNAS, isSauna} from '../../models/popup/saunas.js';

const read = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const t = JSON.parse(read('terrain.json')), grid = JSON.parse(read('noise/defra-laeq16h.json')), html = read('index.html');
const heightAt = (x, z) => {
  const i = Math.max(0, Math.min(t.nx - 1, Math.round((x - t.ox + t.w / 2) / t.w * (t.nx - 1)))), j = Math.max(0, Math.min(t.nz - 1, Math.round((z - t.oz + t.d / 2) / t.d * (t.nz - 1))));
  return t.h[j * t.nx + i] - t.base;
};
const sources = roadSources(JSON.parse(read('noise/portway.json')));
const num = (o, k) => +html.match(new RegExp('const ' + o + '=\\{[^}]*\\b' + k + ':(-?[\\d.]+)'))[1];
const SHED = Object.fromEntries(['x', 'z', 'L', 'W'].map(k => [k, num('SHED', k)])), A = num('SHED', 'turn') * Math.PI / 180, c = Math.cos(A), s = Math.sin(A);
const world = ([x, z]) => [SHED.x + x * c + z * s, SHED.z - x * s + z * c], local = (x, z) => [(x - SHED.x) * c - (z - SHED.z) * s, (x - SHED.x) * s + (z - SHED.z) * c];
const arg = process.argv[2], phase = !arg || arg.startsWith('[') ? 'phase2' : arg;
if (!['phase1', 'growth', 'phase2'].includes(phase)) throw new Error(`Not a phase: ${phase}. Try phase1, growth or phase2`);
const items = JSON.parse(html.match(new RegExp(` ${phase}:(\\[\\[.*?\\]\\])`))[1]);
const wall = (x, z, r, L) => ({L, line: screenLine({x, z, r, L, h: 2, tl: 30, y: heightAt(x, z)})});

let walls;
if (arg?.startsWith('[')) {
  walls = JSON.parse(arg).flatMap(run => run.slice(1).flatMap((b, i) => {
    const [p, q] = [world(run[i]), world(b)], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / 4)), r = Math.atan2(p[1] - q[1], q[0] - p[0]);
    return Array.from({length: n}, (_, k) => wall(p[0] + (q[0] - p[0]) * (k + .5) / n, p[1] + (q[1] - p[1]) * (k + .5) / n, r, len / n));
  }));
} else walls = items.filter(o => /^earth(wall|curve)$/.test(o[0])).map(([k, x, z, r]) => wall(x, z, r, k === 'earthwall' ? 4 : 2));

const mean = list => ['0', '1'].map(i => list.reduce((a, p) => a + p[i], 0) / list.length);
const doors = items.filter(o => isSauna(o[0])).map(([k, x, z, r]) => ({west: local(x, z)[0] < 0, at: [x + SAUNAS[k].door * Math.cos(r), z - SAUNAS[k].door * Math.sin(r)]}));
const tubs = items.filter(o => /^plunge/.test(o[0]) && Math.hypot(...local(o[1], o[2])) < 9).map(o => [o[1], o[2]]), fire = items.filter(o => o[0] === 'firepit').map(o => [o[1], o[2]]);
const spots = {'Veranda seating': [Object.values(seating(SHED, A))], 'Plunge tubs': tubs, 'Saunas, west end': doors.filter(d => d.west).map(d => d.at), 'Saunas, other': doors.filter(d => !d.west).map(d => d.at), 'Fire pit': fire, 'Food tables': items.filter(o => o[0] === 'table').map(o => [o[1], o[2]])};
for (const [name, list] of Object.entries(spots)) {
  if (!list.length) continue;
  const [x, z] = mean(list), before = levelToday(grid, x, z), d = change({x, z, y: heightAt(x, z) + EAR}, sources, walls.map(w => w.line), shedWalls(SHED, A));
  console.log(name.padEnd(18), `${before.toFixed(0)} dB, ${d.toFixed(1)}`);
}
const len = walls.reduce((a, w) => a + w.L, 0);
console.log(`${len.toFixed(1)} m of wall in ${walls.length} pieces, with ${Math.round(len * .8)} m³ of soil`);
