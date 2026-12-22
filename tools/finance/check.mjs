// Checks the sums behind the Finances panel: node tools/finance/check.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {popup, setupPlan, FULL_SETUP, vision, growth, START, WAYS, FIVE, discount, wage, payroll, staff} from '../../finance/model.js';
import {WEAR, GROWTH_WEAR, LASTING, wear, wearYear} from '../../finance/wear.js';
import {POPUP_ITEMS, POPUP_BASIC, SPARE, VISION_ITEMS, SAUNAS, REUSED, GROWTH_ITEMS, GROWTH_SAUNAS, GROWTH_KEPT, reused, kept, sum} from '../../finance/items.js?v=15';
import * as features from '../../features/features.js';

const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
// By hand: 4 weekends x 2 days x 6 sessions x 15 places at 60%
const p = popup(START);
assert.equal(p.guests, 432); near(p.trust, 1296); near(p.friends, 432); near(p.income, 4752); assert.equal(FIVE, 440);
near(p.costs[0][1], 4 * 990 * .85); near(p.cash.at(-1), p.left); near(discount(1), 0); near(discount(6), .2);
near(p.logs.burn, 8.25); near(p.logs.kg, 8 * (2 * 8.25 * 5 + 7.25 * 3)); near(p.team.paid, 18.75); near(p.team.gap, 1.25); near(wage(0), 0); near(wage(20), 316.04 + 33.01 + 5.88, .02); near(payroll(2), 2 * wage(37.5)); near(payroll(1.5), wage(37.5) + wage(18.75)); near(staff(5, 4, 16, 2).paid, 75); near(staff(5, 4, 16, 2).gap, 0); near(staff(5, 4, 16, 2).rest, 11); near(staff(5, 4, 16, 1).gap, 32.5); near(staff(5, 4, 16, 9).paid, 86); near(p.takings, p.trust + p.friends + p.income);
for (let w = 1; w <= 6; w++) for (const [days, sessions, way] of [[2, 6, 'both'], [2, 8, 'both'], [1, 3, 'bothday'], [2, 6, 'staffed'], [1, 2, 'tenday'], [2, 6, 'ten'], [1, 3, 'operator']]) for (const fill of [20, 60, 100]) {
  const i = {...START, weekends: w, days, sessions, way, fill}, r = popup(i);
  near(popup({...i, cost: r.need}).left, 0, 1e-6);   // the break-even share really does break even
}
assert.equal(popup({...START, fill: 0}).need, null);
const v = vision();
near(v.full + v.cheap, v.guests); near(v.trust, v.full * 3 + 300 * 60);
near(v.trust + v.friends + v.income - v.fromMembers, v.sales);   // every pound of sales goes somewhere
// The profit pays back the set-up, then goes to the Trust, and every pound of it is one or the other
near(v.open, sum(VISION_ITEMS) + sum(SAUNAS)); near(v.year(1).trust, v.trust); near(v.year(1).owed, v.open - v.left); near(v.year(9).trust, v.trust + v.left); assert.equal(v.year(9).owed, 0);
{ let given = 0; for (let y = 1; y <= 9; y++) given += v.year(y).profit; near(given + v.open, v.left * 9); }
assert.equal(vision({fill: 10}).payback, null); assert.equal(vision({fill: 10}).year(5).profit, 0);
console.log('payback', v.payback.toFixed(2), 'years; Trust', [1, 2, 3].map(y => Math.round(v.year(y).trust)).join(', '), '; at 40 and 50%', [40, 50].map(fill => vision({fill})).map(x => `${x.payback?.toFixed(1) ?? "never"} then ${Math.round(x.trustAfter)}`).join(', '));
const show = (n, r) => console.log(n.padEnd(14), `guests ${Math.round(r.guests)}  Trust ${Math.round(r.trust)}  Friends ${Math.round(r.friends)}  income ${Math.round(r.income)}  costs ${Math.round(r.spend)}  left ${Math.round(r.left)}  paid ${r.team.paid} (£${Math.round(r.team.cost * r.weeks)}) unpaid running hours ${r.team.gap}  wood ${Math.round(r.logs.kg)} kg £${Math.round(r.logs.cost)}`);
for (const w of [1, 2, 4, 6]) show(`${w} weekends`, popup({...START, weekends: w}));
show('6 wk, 8, 100%', popup({...START, weekends: 6, sessions: 8, fill: 100})); console.log('need', p.need.toFixed(2));
for (const fill of [40, 50, 60]) show(`Vision ${fill}%`, vision({fill}));
console.log(v.costs, 'saunas', v.saunas, 'site', v.setup);

// Wear and tear: every item is covered, no part costs more than its item, and saving the average always covers the next bill
const buys = [...SAUNAS, ...VISION_ITEMS], split = {};
for (const [, item, list] of WEAR) split[item] = (split[item] || 0) + list.reduce((t, [, c]) => t + c, 0);
assert.deepEqual([...Object.keys(split), ...LASTING].sort(), buys.map(k => k[5]).sort(), 'finance/wear.js no longer matches finance/items.js');
for (const [item, cost] of Object.entries(split)) near(cost, buys.find(k => k[5] === item)[1]);
// Growth: one normal year, the same wear cover, and what it keeps for the Vision is in Growth and never worth more than it cost
const g = growth(), gRows = [...GROWTH_SAUNAS, ...GROWTH_ITEMS], gWear = {};
near(g.guests, 40 * 4 * 5 * 10 * .6); near(g.trust, g.guests * 3); near(g.friends, g.guests); near(g.trust + g.friends + g.income, g.sales); near(g.open, sum(gRows)); near(g.upkeep, 0); assert.ok(g.sales < 90000);
for (const [, item, list] of GROWTH_WEAR) gWear[item] = (gWear[item] || 0) + list.reduce((t, [, c]) => t + c, 0);
assert.deepEqual([...Object.keys(gWear), ...LASTING].sort(), gRows.map(k => k[5]).sort(), 'GROWTH_WEAR no longer matches GROWTH_ITEMS');
for (const [id, cost] of Object.entries({...gWear})) near(cost, gRows.find(k => k[5] === id)[1]);
for (const [id, n] of Object.entries(GROWTH_KEPT)) assert.ok(gRows.find(k => k[5] === id)?.[1] >= n, `Growth keeps too much of ${id}`);
for (const fill of [40, 50, 60]) show(`Growth ${fill}%`, growth({fill}));
console.log('Growth set-up', g.open, ' from the Pop-up', reused(id => POPUP_BASIC.some(i => i[4] === id), GROWTH_ITEMS), ' kept for the Vision', kept(() => true), ' payback', g.payback?.toFixed(1), g.costs);
const w = wear(); near(v.bill, w.wear + w.repairs);
near(w.groups.reduce((t, g) => t + g.wear + g.repairs, 0), v.bill);
near(w.parts.find(k => k.name === 'sauna barrels').wear, 19500 / 8);
assert.equal(v.session.runs, 48 * 4 * 5); near(v.session.guests, 18); near(v.session.left * 960, v.left); near(v.session.costs.find(c => c[0] === 'Depreciation')[1] * 960, w.wear);
console.log('a session', v.session);
let pot = 0, all = 0; const span = 4200;   // years after which every life has come round a whole number of times
for (let y = 1; y <= span; y++) { const {repairs, replace} = wearYear(y); pot += w.wear - replace; all += repairs + replace; assert.ok(pot > -1e-3, `the replacement pot runs out in year ${y}`); }
near(all / span, v.bill);   // the year-by-year bills average out to the yearly figure
console.log(w.groups.map(g => `${g.name}: £${Math.round(g.wear)} + £${Math.round(g.repairs)}`).join('\n'));
console.log('wear', Math.round(w.wear), 'repairs', Math.round(w.repairs), 'bill', Math.round(v.bill), 'by year', w.years.map(y => Math.round(y.repairs + y.replace)).join(' '));

// What stands in each layout must be what features/features.js (PLACED) says each item is made of. When this fails, a layout has
// changed: look at finance/items.js, change the costs to suit, then update PLACED.
const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), layouts = {};
const extras = JSON.parse(page.match(/^const EXTRAS=(.*);$/m)[1]), tally = kinds => { const n = {}; for (const k of kinds) n[k] = (n[k] || 0) + 1; return n; };
for (const [phase, items] of Object.entries(features.PLACED)) {
  const row = page.match(new RegExp(`^ ${phase}:(\\[\\[.*?\\]\\]),?$`, 'm')); assert.ok(row, `can't find the ${phase} layout in index.html`);
  layouts[phase] = JSON.parse(row[1]).map(o => o[0]);
  const want = {}; for (const [id, has] of Object.entries(items)) if (!(phase === 'phase1' && id in extras)) for (const [k, v] of Object.entries(has)) want[k] = (want[k] || 0) + (Array.isArray(v) ? v[0] : v);
  assert.deepEqual(tally(layouts[phase].filter(k => !/^(person|car|bike$)/.test(k))), want, `the ${phase} layout no longer matches PLACED in features/features.js`);
}
for (const [id, rows] of Object.entries(extras)) assert.deepEqual(tally(rows.map(o => o[0])), features.PLACED.phase1[id], `the extra ${id} no longer matches PLACED`);
// Every item has a name and a category in the Features panel, and every version of a shared file is asked for by the same address, or there would be two copies
for (const [phase, rows] of [['phase1', POPUP_ITEMS.map(i => i[4])], ['growth', gRows.map(i => i[5]).filter(k => k !== 'contingency')], ['phase2', buys.map(i => i[5]).filter(k => k !== 'contingency')]]) for (const id of rows) assert.ok(features.GROUPS.some(g => id in g[1]), `${phase} ${id} is in no category in features/features.js`);
for (const file of ['features/features.js', 'finance/items.js']) { const seen = new Set(['index.html', 'features/panel.js', 'features/features.js', 'finance/finance.js', 'finance/model.js'].flatMap(f => [...readFileSync(new URL('../../' + f, import.meta.url), 'utf8').matchAll(new RegExp(file.split('/')[1].replace('.', '\\.') + '\\?v=(\\d+)', 'g'))].map(m => m[1]))); assert.equal(seen.size, 1, `${file} is asked for as versions ${[...seen]}`); }
for (const [name, cost, , , again] of VISION_ITEMS) assert.ok(cost > 0 && Object.values(again || {}).reduce((t, v) => t + v, 0) <= cost, name);
near(p.cash[0], -FULL_SETUP); near(FULL_SETUP, sum(POPUP_BASIC) * 1.1);
// Every row has its own key, what is reused comes from a Pop-up row that costs as much, and every optional extra stands somewhere or is named here
const popKeys = POPUP_ITEMS.map(i => i[4]), visionKeys = [...SAUNAS, ...VISION_ITEMS].map(i => i[5]);
assert.equal(new Set(visionKeys).size, visionKeys.length); assert.ok(visionKeys.every(Boolean));
for (const i of VISION_ITEMS) for (const [k, v] of Object.entries(i[4] || {})) assert.ok(popKeys.includes(k) && v <= POPUP_ITEMS.find(r => r[4] === k)[1], `${i[5]} reuses ${k}`);
assert.deepEqual(Object.keys(JSON.parse(page.match(/^const EXTRAS=(.*);$/m)[1])).sort(), POPUP_ITEMS.filter(i => i[7]).map(i => i[4]).sort(), 'EXTRAS in index.html no longer matches the extras in finance/items.js');

// The set-up budget: spending exactly the budget breaks even, whatever was spent, and buying by hand can overspend it but the automatic choices can't
assert.equal(new Set(POPUP_ITEMS.map(i => i[4])).size, POPUP_ITEMS.length);
const pays = {...START, cost: 16}; near(popup(pays, popup(pays).budget).left, 0); near(popup(START, 0).budget, p.budget); near(popup(START, 0).left, p.budget);
const musts = POPUP_ITEMS.filter(i => i[5]);
for (let b = -2000; b <= 3000; b += 50) {
  const s = setupPlan(b); assert.ok(s.spend <= Math.max(0, b) + .01, `overspent at £${b}`); near(s.bought + s.give + s.fund, sum(POPUP_BASIC));
  if (s.rows.some(r => r.must && r.state !== 'buy')) assert.ok(!s.rows.some(r => !r.must && r.state === 'buy'), `an extra was bought before an essential at £${b}`);
}
near(setupPlan(FULL_SETUP).spend, FULL_SETUP); assert.equal(setupPlan(sum(musts) * (1 + SPARE)).rows.filter(r => r.state === 'buy').length, musts.length);
{ const s = setupPlan(0, {insurance: 'buy', bikes: 'skip', woodchip: 'fund'}); near(s.spend, 440); near(s.left, -440); near(s.give + s.fund, sum(POPUP_BASIC) - 400 - POPUP_ITEMS.find(i => i[4] === 'bikes')[1]); }
{ const s = popup({...START, way: 'staffed'}, 0); assert.equal(s.team.paid, 0); near(s.costs.find(c => c[0] === 'Supplier’s host')[1], 4 * 20 * 15); near(s.left - p.budget, p.team.cost * 4 - 1200); console.log('both days, staffed hire', Math.round(s.left)); }
const mornings = way => popup({...START, days: 1, sessions: 3, way}, 0);
{ const m = mornings('both'); near(m.guests, 108); near(m.team.paid, 6.25); near(m.team.gap, 0); near(m.costs[0][1], 4 * 990 * .85); near(mornings('bothday').costs[0][1], 4 * 990 * .85 * .56); near(mornings('operator').costs[0][1], 108 * 9.5); assert.equal(mornings('operator').team.paid, 0); }
console.log('budget', Math.round(p.budget), ' one morning', Object.keys(WAYS).map(w => `${w} ${Math.round(mornings(w).left)}`).join(', '), ' one day', Object.keys(WAYS).map(w => `${w} ${Math.round(popup({...START, days: 1, way: w}, 0).left)}`).join(', '));
near(v.setup, sum(VISION_ITEMS));
console.log('Pop-up set-up', FULL_SETUP, ' Vision set-up', sum(VISION_ITEMS) + sum(SAUNAS), ' reused', REUSED); 
// Switching things: the designs as they stand give the same sums with or without the Features list, and each switch moves the figures the right way
features.connect({layout: p => layouts[p], name: k => k, restore() {}});
const S1 = id => features.share('phase1', id), S2 = id => features.share('phase2', id), now = () => vision({}, S2);
near(now().left, v.left); near(now().open, v.open); near(setupPlan(5000, {}, S1).spend, FULL_SETUP); near(setupPlan(5000).spend, FULL_SETUP);
features.set('phase2', 'barrel2', false); { const n = now(); assert.equal(n.v.seats, 20); assert.equal(n.saunas, 16000); assert.ok(n.guests < v.guests && n.logs.kg < v.logs.kg && n.worn.wear < v.worn.wear); }
features.set('phase2', 'saunas', false); { const n = now(); assert.equal(n.guests, 0); assert.ok(Number.isFinite(n.left) && n.payback === null); }
features.set('phase2', 'saunas', true); assert.deepEqual(features.get(), {});
features.set('phase2', 'hottub', false); near(now().open, v.open - 4500 - 450); near(v.upkeep - now().upkeep, 1500);
features.set('phase2', 'snug', false); assert.ok(!features.isOn('phase2', 'snugin')); features.set('phase2', 'snugin', true); assert.ok(features.isOn('phase2', 'snug'));
features.reset('phase2'); near(now().left, v.left);
features.set('phase1', 'festoon', true); near(setupPlan(5000, {}, S1).spend, FULL_SETUP + 110); features.set('phase1', 'festoon', false); assert.deepEqual(features.get(), {});
features.set('phase1', 'logs', false); near(setupPlan(5000, {}, S1).spend, FULL_SETUP - POPUP_ITEMS.find(i => i[4] === 'logs')[1] * 1.1); assert.equal(setupPlan(5000, {}, S1).rows.find(r => r.key === 'logs').state, 'skip'); features.reset('phase1');
// Deleting some, all or adding more by hand
layouts.phase2 = layouts.phase2.filter((k, i, l) => k !== 'hooded_light' || l.indexOf(k) === i); features.recount(); near(S2('lamps'), 1 / 15);
layouts.phase1 = [...layouts.phase1.filter(k => k !== 'firepit' && k !== 'log_stack'), 'hottub_wood', 'reserve_log', 'tree']; features.recount(); assert.equal(S1('fire'), 0); near(S1('logs'), 1.2);
assert.deepEqual(features.added('phase1').map(a => [a.kind, a.cost]), [['hottub_wood', 4500], ['tree', null]]);
console.log('all checks passed');
