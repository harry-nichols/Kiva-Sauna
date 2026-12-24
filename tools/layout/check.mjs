// Checks that what people change in a layout survives whatever the site does next: node tools/layout/check.mjs
// It runs layouts.js without a page. Signing in and saving to the site are tested in a browser, by tools/cloud/test.cjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {around, initLayouts, thing} from '../../layouts.js';

const clone = v => JSON.parse(JSON.stringify(v)), read = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const SITE = {phase1: [['sauna', 0, 0, 0], ['bench', 2, 0, 0], ['bench', 4, 0, 1.571], ['old_desk', 6, 0, 0]], phase2: [['tub', 0, 5, 0]]};
const NEWER = {phase1: [['sauna', 0, 1, 0], ['bench', 2, 0, 0], ['bench', 4, 0, 1.571], ['new_desk', 6, 0, 0], ['bin', 8, 0, 0]], phase2: SITE.phase2};   // the sauna moved, the desk was swapped, a bin came

// Just enough of a page: what is on screen, what the browser keeps, and the bar that offers a newer layout
function visit({design = SITE, kept = null, wait = false, history = {}, known = () => true, desks = false} = {}) {
  const p = {phase: 'phase1', screen: [], kept, bar: null, asked: 0};
  const plans = initLayouts({design: clone(design), known, newer: (phase, kind) => kind === 'old_desk' ? 'new_desk' : kind, wait,
    screen: {phase: () => p.phase, list: () => clone(p.screen), show(k, list) { p.phase = k; p.screen = clone(list.filter(o => known(o.kind))); }},
    save(text) { p.kept = text; }, offer(update) { p.bar = update; }, history: async () => { p.asked++; return clone(history); }});
  plans.open(kept && JSON.parse(kept), desks);
  const find = (kind, n = 0) => p.screen.filter(o => o.kind === kind)[n], change = fn => { fn(); plans.changed(); };
  return Object.assign(p, {plans, find, move: (kind, x, z, n) => change(() => Object.assign(find(kind, n), {x, z})), drop: (kind, n) => change(() => p.screen.splice(p.screen.indexOf(find(kind, n)), 1)),
    put: (kind, x, z) => change(() => p.screen.push({kind, x, z, r: 0})), turn: (kind, r) => change(() => { p.screen = p.screen.map(o => o.kind === kind ? thing({...o, r}) : o); }),
    own: () => Object.keys(JSON.parse(p.kept).layouts).join(), at: kind => p.screen.filter(o => o.kind === kind).map(o => [o.x, o.z]).join(' ')});
}

// ---- One form for every layout, wherever it comes from ----
assert.deepEqual(thing(['bench', 1.004, '2', 3.14159265]), {kind: 'bench', x: 1, z: 2, r: 3.142});
assert.deepEqual(thing({id: 7, kind: 'bench', x: 1, z: 2, r: Math.PI * 2, s: [1, 1, 1]}), {kind: 'bench', x: 1, z: 2, r: 0});
assert.deepEqual(thing({kind: 'bench', x: null, z: 'far', s: [2, 'a', 1]}), {kind: 'bench', x: 0, z: 0, r: 0, s: [2, 1, 1]});
for (const bad of [null, 5, 'bench', {}, {kind: 5}, []]) assert.equal(thing(bad), null);

// ---- A phase is only kept while it is different ----
let p = visit(); assert.equal(p.own(), ''); assert.equal(p.bar, null);
p.move('bench', 9, 9); assert.equal(p.own(), 'phase1'); p.plans.go('phase2'); p.plans.go('phase1'); assert.equal(p.own(), 'phase1'); assert.equal(p.at('bench'), '9,9 4,0');
let again = visit({kept: p.kept}); assert.equal(again.kept, p.kept); assert.equal(again.bar, null);
p.move('bench', 2, 0); assert.equal(p.own(), ''); p.turn('sauna', Math.PI * 2); assert.equal(p.own(), '', 'a full turn changes nothing');

// ---- The site gets a newer layout ----
p = visit(); p.move('bench', 9, 9); p.drop('bench', 1); p.put('bench', 5, 5); p.move('old_desk', 7, 7);
again = visit({kept: p.kept, design: NEWER}); assert.ok(again.bar?.keeps); assert.equal(again.at('bin'), '', 'nothing changes until they say so');
again.bar.go(); assert.deepEqual(['bench', 'sauna', 'bin', 'new_desk', 'old_desk'].map(again.at), ['9,9 5,5', '0,1', '8,0', '7,7', '']); assert.equal(again.bar, null);
assert.equal(visit({kept: again.kept, design: NEWER}).bar, null);
again = visit({kept: p.kept, design: NEWER}); again.bar.no(); assert.equal(again.at('bin'), ''); assert.equal(visit({kept: again.kept, design: NEWER}).bar, null, 'left as it is, so it isn’t offered twice');
// Nothing to say when the update brings nothing they don't have
p = visit(); p.move('sauna', 0, 1); p.move('old_desk', 7, 7); again = visit({kept: p.kept, design: {...SITE, phase1: [['sauna', 0, 1, 0], ...SITE.phase1.slice(1)]}}); assert.equal(again.bar, null); assert.equal(again.own(), 'phase1');
p = visit(); p.move('sauna', 0, 1); again = visit({kept: p.kept, design: {...SITE, phase1: [['sauna', 0, 1, 0], ...SITE.phase1.slice(1)]}}); assert.equal(again.bar, null); assert.equal(again.own(), '');

// ---- Harry's saved version, for everyone else ----
const harry = visit(); harry.put('bench', 20, 20); harry.move('sauna', 3, 3); const saved = harry.plans.get();
let guest = visit({wait: true}); guest.plans.visit(saved); assert.equal(guest.at('bench'), '2,0 4,0 20,20'); assert.equal(guest.own(), '');
guest.drop('bench', 2); assert.equal(guest.own(), 'phase1');
again = visit({kept: guest.kept, wait: true}); assert.equal(again.bar, null); assert.equal(again.kept, guest.kept, 'before it has arrived nothing is judged');
again.plans.visit(saved); assert.equal(again.at('bench'), '2,0 4,0'); assert.equal(again.bar, null);
harry.put('bin', 1, 1); again.plans.visit(harry.plans.get()); assert.ok(again.bar); again.bar.go(); assert.equal(again.at('bin') + ' ' + again.at('bench'), '1,1 2,0 4,0');
guest = visit({wait: true, design: NEWER}); guest.plans.visit(saved); assert.equal(guest.at('sauna') + ' ' + guest.at('bin'), '3,3 8,0', 'updates to the design reach it, round Harry’s changes');

// ---- Harry signs in on a device where something was changed first: what he had saved before still counts as his at the next update ----
let device = visit({wait: true}); device.plans.visit(saved); device.move('bench', 9, 9); device.plans.take(saved, true); assert.equal(device.bar, null);
assert.equal(device.at('bench') + ' ' + device.at('sauna'), '9,9 4,0 20,20 3,3'); device.plans.take();
again = visit({kept: device.kept, design: NEWER}); again.bar.go(); assert.equal(again.at('bench') + ' ' + again.at('sauna'), '9,9 4,0 20,20 3,3');

// ---- Copy layout and Load layout ----
p = visit(); p.move('bench', 9, 9); p.plans.go('phase2'); const copy = p.plans.copy(); assert.equal(Object.keys(copy.layouts).join(), 'phase1', 'a phase someone only looked at isn’t copied as theirs');
device = visit(); device.plans.go('phase2'); device.put('bin', 1, 1); device.plans.load(copy); assert.equal(device.own(), 'phase1'); assert.equal(device.phase, 'phase2'); assert.equal(visit({kept: device.kept}).bar, null);
for (const bad of [null, 5, {}, {layouts: 3}, {objects: 3}]) assert.throws(() => device.plans.load(bad)); assert.equal(device.own(), 'phase1');
device.plans.load({layouts: {phase1: [null, 5, {kind: 'bin', x: 1, z: 2}], constructor: [], phase2: [6]}}); device.plans.go('phase1'); assert.deepEqual(device.screen, [{kind: 'bin', x: 1, z: 2, r: 0}]);

// ---- Two tabs of one browser ----
const [one, two] = [visit(), visit()]; one.move('bench', 9, 9); two.plans.other(JSON.parse(one.kept)); assert.equal(two.at('bench'), '9,9 4,0'); two.put('bin', 1, 1); one.plans.other(JSON.parse(two.kept)); assert.equal(one.at('bench') + ' ' + one.at('bin'), '9,9 4,0 1,1');

// ---- Things this page has no model for don't show, and aren't lost ----
p = visit(); p.put('robot', 1, 1); again = visit({kept: p.kept, known: kind => kind !== 'robot'}); assert.equal(again.at('robot'), ''); again.move('bench', 9, 9); assert.equal(visit({kept: again.kept}).at('robot'), '1,1');

// ---- Saves from before 22 Dec 2026, 14:00, which don't say what they started from: tools/layout/history.json knows ----
const page = read('index.html'), design = new Function('return ' + page.match(/const DEFAULTS=(\{[\s\S]*?\n\});/)[1])(), history = JSON.parse(read('tools/layout/history.json')), soon = () => new Promise(ok => setTimeout(ok));
const past = history.phase2.at(-1), rows = past.rows.filter(([kind]) => !past.late.includes(kind)), fire = rows.findIndex(([kind]) => kind === 'firepit');
for (const base of [past.stamp, 5]) {   // the stamp of a layout the site had, and one nobody knows
  const list = rows.map(thing), open = async kept => { const v = visit({design, history, kept: JSON.stringify({v: 2, ...kept})}); await soon(); return v; };
  p = await open({layouts: {phase2: list}, base: {phase2: base}}); assert.equal(p.own(), '', 'nothing of their own, so it follows the site');
  p = await open({layouts: {phase2: list.map((o, i) => i === fire ? {...o, x: -6, z: 14} : o)}, base: {phase2: base}}); assert.ok(p.bar?.keeps); p.bar.go(); p.plans.go('phase2');
  assert.equal(p.at('firepit'), '-6,14'); assert.equal(p.screen.length, design.phase2.length); assert.equal(p.asked, 1);
}

// ---- A second check-in desk, left by an update on 22 Dec 2026: one stays, where they put it ----
const DESK = {...SITE, phase1: [['sauna', 0, 0, 0], ['basic_desk', 6, 0, 0]]}, pair = (...at) => JSON.stringify({v: 2, layouts: {phase1: [['sauna', 0, 0, 0], ...at]}, base: {phase1: 5}, from: {phase1: DESK.phase1}});
for (const [was, now] of [[[['checkin_desk', 9, 9, 0], ['basic_desk', 6, 0, 0]], '9,9'], [[['basic_desk', 6, 0, 0], ['basic_desk', 7, 7, 1]], '7,7'], [[['basic_desk', 6, 0, 0], ['basic_desk', 6, 0, 0]], '6,0'], [[['checkin_desk', 9, 9, 0]], '9,9']]) {
  p = visit({design: DESK, kept: pair(...was), desks: true}); assert.deepEqual([p.at('basic_desk') || p.at('checkin_desk'), p.screen.length, p.bar], [now, 2, null]);
}
p = visit({design: DESK, kept: pair(['basic_desk', 6, 0, 0], ['basic_desk', 7, 7, 1])}); assert.equal(p.at('basic_desk'), '6,0 7,7', 'a second one that someone wants stays');

// ---- Whatever two sides change at random: what someone changed stays, everything else follows the site ----
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, spot = () => +(rnd() * 40 - 20).toFixed(1);
for (let run = 0; run < 300; run++) {
  const start = Array.from({length: 12}, (_, i) => thing(['k' + i, spot(), spot(), 0])), edit = (list, who) => list.concat({kind: who, x: spot(), z: spot(), r: 0}).flatMap(o => { const w = rnd(); return w < .15 ? [] : [w < .4 ? {...o, x: spot(), z: spot()} : o]; });
  const mine = edit(start, 'mine'), now = edit(start, 'now'), out = around(mine, start, now), get = (l, kind) => l.find(o => o.kind === kind);
  const want = [...start.map(o => o.kind), 'mine', 'now'].map(kind => { const was = get(start, kind), m = get(mine, kind), n = get(now, kind); return JSON.stringify(m) === JSON.stringify(was) ? n : m; }).filter(Boolean);
  assert.deepEqual(out.map(o => JSON.stringify(o)).sort(), want.map(o => JSON.stringify(o)).sort(), 'run ' + run);
}
console.log('all checks passed');
