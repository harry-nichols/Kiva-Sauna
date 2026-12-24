// Checks the sums behind the Finances panel: node tools/finance/check.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {popupProfit, yearProfit, evenAt, marginOf, popup, popupCash, yearCash, normalYear, FULL_SETUP, FIRST, START, FIVE, SUN, discount, wage, payroll, staff, hours, times, WEEK} from '../../finance/model.js';
import {WEAR, wearYear} from '../../finance/wear.js';
import {ITEMS, GROUP_NAMES, barrels, find, setup, standard, already, carried, sum} from '../../finance/items.js?v=34';
import * as features from '../../features/features.js';

const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), add = rows => rows.reduce((t, r) => t + r[1], 0);
const growth = (...a) => normalYear('growth', ...a), vision = (...a) => normalYear('phase2', ...a), without = gone => (phase, key) => +(standard(phase, key) && key !== gone);
const cost = (r, name) => r.costs.find(c => c[0] === name)?.[1] || 0;

// ---- The Pop-up, by hand: 4 weekends x 2 days x 6 sessions x 15 places at 60% ----
const p = popup(START);
assert.equal(p.guests, 432); near(p.trust, 1296); near(p.friends, 432); near(p.income, 4752); assert.equal(FIVE, 440); near(p.takings, p.trust + p.friends + p.income);
near(cost(p, 'Sauna hire'), 4 * 990 * .85); near(discount(1), 0); near(discount(6), .2);
near(p.logs.burn, 8.25); near(p.logs.kg, 8 * (2 * 8.25 * 5 + 7.25 * 3)); near(p.team.running, 20); near(p.team.paid, 22); near(popup(START, 0, {ten: 0, five: 0}).team.cost, 0);
near(wage(0), 0); near(wage(20), 316.04 + 33.01 + 5.88, .02); near(payroll(75), 2 * wage(37.5)); near(payroll(56.25), wage(37.5) + wage(18.75)); near(staff(70, 16).paid, 86); near(staff(70, 16).cost, 2 * wage(37.5) + wage(11));
for (let w = 1; w <= 6; w++) for (const sessions of [2, 6, 8]) for (const there of [{}, {ten: 0}, {five: 0}]) for (const fill of [20, 60, 100]) {
  const i = {...START, weekends: w, sessions, fill}, r = popup(i, FULL_SETUP, there);
  near(popup({...i, cost: r.need}, FULL_SETUP, there).left, 0, 1e-6);   // the break-even share really does break even
}
assert.equal(popup({...START, fill: 0}).need, null); near(marginOf(20, 120, 20), .2, 1e-9);
near(popup(START, popup({...START, cost: 16}).budget).budget, p.budget); near(popup({...START, cost: 16}, popup({...START, cost: 16}).budget).left, 0);

// ---- Growth and the Vision: one normal year ----
// The week by hand: 4 weekdays of 2 + 3 and a weekend of 4 + 4. A weekday is 4.25 + 6 paid hours for one person, a weekend day 6.75 + 7.25
{ const h = hours(WEEK); assert.equal(h.days, 6); assert.equal(h.sessions, 36); near(h.open, 4 * (2.25 + 3.5) + 2 * 9.5); near(h.heats, 12); near(h.gap, 4 * 5.25 + 2 * 2.5); near(h.shifts, 4 * 10.25 + 2 * 14); assert.ok(WEEK.every(d => times(d.evening).to === '21:00')); }
const v = vision(), g = growth();
near(v.team.paid, 69 + 20); near(g.team.paid, 69 + 4); near(v.logs.kg, 48 * (3 * 54 * 5 + 42 * 3 + 6 * 20 + 68 * 2 + 42));
assert.equal(v.runs, 48 * 36); near(v.guests / v.runs, 18); near(v.trust, v.fromTickets + 300 * 60); near(v.food, 1728 * 110 * .12); near(v.saved, 644); assert.equal(SUN.units, 3500);
for (const r of [v, g]) { near(r.trust + r.friends + r.income - r.fromMembers, r.sales); near(r.spend, add(r.costs)); near(r.left, r.income - r.spend); near(r.open, sum(r.items)); near(r.bill, r.worn.wear + r.worn.repairs); }   // every pound goes somewhere
near(g.guests, 40 * 36 * 10 * .6); near(g.trust, g.guests * 3); near(g.friends, g.guests); near(g.upkeep, 0); assert.ok(g.sales > 90000 && cost(g, 'VAT'));
// The visiting horse boxes: 16 sessions a weekend, 15 seats at 60%, paying 15% of £15. Without them only that income and their standing go, and the Vision has none
near(g.visitors, 40 * 16 * 15 * .6); near(g.pitch, g.visitors * 2.25); assert.equal(v.pitch, 0);
{ const n = growth({}, without('visitors')); near(n.pitch, 0); near(g.sales - n.sales, g.pitch); near(g.left - n.left, g.pitch * 5 / 6 - g.bill + n.bill); near(n.guests, g.guests); }
// With no sauna of our own there are no sessions, so nobody is paid and the cafe earns nothing, as in the Pop-up
for (const f of [growth, vision]) { const n = f({}, without('saunas')); assert.equal(n.guests, 0); assert.equal(n.team.paid, 0); assert.equal(n.food, 0); assert.ok(!cost(n, 'Paid staff') && !cost(n, 'Firewood') && Number.isFinite(n.left)); near(n.income, n.pitch); near(yearProfit(n).left, n.left); }
// The profit pays back the set-up, then goes to the Trust, and every pound of it is one or the other
near(v.year(1).trust, v.trust); near(v.year(1).owed, v.open - v.left); near(v.year(9).trust, v.trust + v.left); assert.equal(v.year(9).owed, 0);
{ let given = 0; for (let y = 1; y <= 9; y++) given += v.year(y).profit; near(given + v.open, v.left * 9); }
assert.equal(vision({fill: 10}).payback, null); assert.equal(vision({fill: 10}).year(5).profit, 0);

// ---- Set-up ----
// A tenth of everything else, saunas too, is kept back in every phase
for (const phase of Object.keys(ITEMS)) { const all = setup(phase), rest = all.slice(0, -1); assert.equal(all.at(-1).key, 'contingency'); near(all.at(-1).cost, sum(rest) / 10, 25); near(sum(rest), sum(ITEMS[phase].filter(i => !i.extra))); assert.deepEqual(setup(phase, () => 0), []); }
assert.equal(barrels(1), 'One second-hand 10-seat barrel sauna, with a new stove'); assert.equal(find('phase2', 'saunas').name, barrels(3)); assert.equal(find('phase2', 'picnic').cost, 3 * 264); assert.equal(find('phase2', 'permission').cost, 760 + 450 + 600);
// Every row has its own key and is come by in one of the three ways, and what the phase before paid for is there, at no more than it cost
for (const [phase, items] of Object.entries(ITEMS)) {
  assert.equal(new Set(items.map(i => i.key)).size, items.length);
  const before = {growth: 'phase1', phase2: 'growth'}[phase];
  for (const i of items) { assert.ok(i.key && i.name && i.cost > 0 && i.from in GROUP_NAMES, i.name); for (const [k, n] of Object.entries(i.paid)) assert.ok(find(before, k)?.cost >= n, `${phase} ${i.key} reuses too much of ${k}`); near(already(phase, i, standard), Math.min(i.cost, Object.entries(i.paid).reduce((t, [k, n]) => t + (standard(before, k) ? n : 0), 0))); }
}
assert.equal(carried('growth', () => 0), 0); assert.equal(carried('growth', phase => +(phase === 'phase1')), 0); assert.ok(carried('growth', () => 1) > carried('growth', standard));

// ---- Wear and tear: every item is covered, no part costs more than its item, and saving the average always covers the next bill ----
for (const [phase, table] of Object.entries(WEAR)) {
  const parts = {}; for (const [, key, list] of table) parts[key] = (parts[key] || 0) + list.reduce((t, [, c]) => t + c, 0);
  assert.deepEqual([...Object.keys(parts), ...ITEMS[phase].map(i => i.key).filter(k => ['advice', 'permission'].includes(k))].sort(), ITEMS[phase].map(i => i.key).sort(), `finance/wear.js no longer matches finance/items.js in ${phase}`);
  // In the Vision, what was donated at first is replaced at full price
  for (const [key, c] of Object.entries(parts)) { const i = find(phase, key); if (phase === 'phase2' && i.from === 'free') assert.ok(c >= i.cost, key); else near(c, i.cost); }
}
const w = v.worn; near(w.groups.reduce((t, g) => t + g.wear + g.repairs, 0), v.bill); near(w.parts.find(k => k.name === 'sauna barrels').wear, 19500 / 6);
{ let pot = 0, all = 0; const years = 4200;   // years after which every life has come round a whole number of times
  for (let y = 1; y <= years; y++) { const {repairs, replace} = wearYear(y, w.parts); pot += w.wear - replace; all += repairs + replace; assert.ok(pot > -1e-3, `the replacement pot runs out in year ${y}`); }
  near(all / years, v.bill); }   // the year-by-year bills average out to the yearly figure
near(vision({cost: 11}, without('willow')).left - v.left, v.bill - vision({}, without('willow')).bill);   // set-up only counts through its wear
assert.equal(growth({}, () => 0).bill, 0);

// ---- Cashflows end where the sums do ----
for (const weekends of [1, 4, 6]) for (const there of [{}, {ten: 0, five: 0}]) { const r = popup({...START, weekends}, FULL_SETUP, there), c = popupCash(r, setup('phase1')); assert.equal(c.length, FIRST + weekends); near(c.at(-1).left, r.left); near(c.reduce((t, s) => t + s.in, 0), r.takings); }
assert.equal(popupCash(p, setup('phase1'))[FIRST].name, '29 March');
for (const f of [vision, growth]) for (const fill of [40, 50, 60, 80]) { const r = f({fill}), c = yearCash(r), n = c.length - 1, bills = r.worn.years.slice(0, n).reduce((t, y) => t + y.repairs + y.replace, 0); let given = 0; for (let y = 1; y <= n; y++) given += r.year(y).profit;
  near(c[0].left, -r.open); near(c.at(-1).left, r.left * n + r.bill * n - bills - given - r.open); assert.ok(r.payback === null || n >= Math.min(15, r.payback)); }

// ---- What stands in each layout must be what features/features.js (PLACED) says each item is made of ----
// When this fails, a layout has changed: look at finance/items.js, change the costs to suit, then update PLACED
const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), layouts = {};
const extras = JSON.parse(page.match(/^const EXTRAS=(.*);$/m)[1]), tally = kinds => { const n = {}; for (const k of kinds) n[k] = (n[k] || 0) + 1; return n; };
for (const [phase, items] of Object.entries(features.PLACED)) {
  const row = page.match(new RegExp(`^ ${phase}:(\\[\\[.*?\\]\\]),?$`, 'm')); assert.ok(row, `can't find the ${phase} layout in index.html`);
  layouts[phase] = JSON.parse(row[1]).map(o => o[0]);
  const want = {}; for (const [id, has] of Object.entries(items)) if (!(phase === 'phase1' && id in extras)) for (const [k, v] of Object.entries(has)) want[k] = (want[k] || 0) + (Array.isArray(v) ? v[0] : v);
  assert.deepEqual(tally(layouts[phase].filter(k => !/^(person|car|bike$)/.test(k))), want, `the ${phase} layout no longer matches PLACED in features/features.js`);
  for (const {key} of ITEMS[phase]) assert.ok(features.GROUPS.some(g => key in g[1]), `${phase} ${key} is in no category in features/features.js`);
}
for (const [id, rows] of Object.entries(extras)) assert.deepEqual(tally(rows.map(o => o[0])), features.PLACED.phase1[id], `the extra ${id} no longer matches PLACED`);
assert.deepEqual(Object.keys(extras).sort(), ITEMS.phase1.filter(i => i.extra).map(i => i.key).sort(), 'EXTRAS in index.html no longer matches the extras in finance/items.js');

// ---- Switching things: the designs as they stand give the same sums with or without the Features list, and each switch moves the figures the right way ----
features.connect({layout: p => layouts[p], name: k => k, restore() {}});
const {share, set, reset} = features, now = () => vision({}, share), pop = () => setup('phase1', share);
near(now().left, v.left); near(now().open, v.open); near(sum(pop()), FULL_SETUP);
set('phase2', 'barrel2', false); { const n = now(); assert.equal(n.v.seats, 20); assert.equal(n.items[0].cost, 16000); assert.equal(n.items[0].name, barrels(2)); assert.ok(n.guests < v.guests && n.logs.kg < v.logs.kg && n.worn.wear < v.worn.wear); }
set('phase2', 'saunas', false); assert.equal(now().guests, 0); set('phase2', 'saunas', true); assert.deepEqual(features.get(), {});
set('phase2', 'hottub', false); near(now().open, v.open - 4500 * 1.1, 50); near(v.upkeep - now().upkeep, 2300);
set('phase2', 'snug', false); assert.ok(!features.isOn('phase2', 'snugin')); set('phase2', 'snugin', true); assert.ok(features.isOn('phase2', 'snug'));
reset('phase2'); near(now().left, v.left);
set('phase2', 'solar', false); near(now().open, v.open - 9500 * 1.1, 50); near(cost(now(), 'Insurance, marketing, utilities'), 14000); near(g.saved, 0); reset('phase2');   // the panels only ever lower the Vision's power bill
set('phase2', 'stalls', false); near(now().food, 0); reset('phase2');
set('phase1', 'tea', true); near(sum(pop()), FULL_SETUP + 55); assert.equal(carried('growth', share), carried('growth', standard) + 50); set('phase1', 'tea', false); assert.deepEqual(features.get(), {});
set('growth', 'saunas', false); set('growth', 'festoon', false); assert.equal(carried('growth', share), carried('growth', standard) - 60); reset('growth');   // only what is on in both phases is already there
set('phase1', 'logs', false); near(sum(pop()), FULL_SETUP - 33, 5); assert.ok(!pop().some(i => i.key === 'logs')); reset('phase1');
// Deleting some, all or adding more by hand
layouts.phase2 = [...layouts.phase2.filter((k, i, l) => k !== 'hooded_light' || l.indexOf(k) === i), 'sauna_black', 'sauna_blue']; features.recount(); near(share('phase2', 'lamps'), 1 / 15);
assert.deepEqual(features.added('phase2').map(a => [a.kind, a.cost]), [['sauna_black', null], ['sauna_blue', 8000]]);   // Growth pays only for a visiting sauna's standing, so that is no price for one
layouts.phase1 = [...layouts.phase1.filter(k => k !== 'firepit' && k !== 'log_stack'), 'hottub_wood', 'reserve_log', 'tree']; features.recount(); assert.equal(share('phase1', 'fire'), 0); near(share('phase1', 'logs'), 1.2);
assert.deepEqual(features.added('phase1').map(a => [a.kind, a.cost]), [['hottub_wood', 4500], ['tree', null]]);

// ---- One profit and loss for every phase: the same lines, every pound accounted for, and the same totals as the sums it is drawn from ----
const items = setup('phase1'), P = (fill, more = {}) => popupProfit({...START, fill, ...more}, {}, items, carried('growth')), Y = f => fill => yearProfit(f({fill}));
const base = P(60), worn = base.overheads.find(o => /^Wear/.test(o[0]))[1];
for (const x of [P(40), base, P(60, {weekends: 1}), P(60, {weekends: 6, sessions: 8}), ...[growth, vision].flatMap(f => [40, 60, 90].map(Y(f)))]) {
  near(x.contribution, x.sales - add(x.direct)); near(x.operating, x.contribution - add(x.overheads)); near(x.left, x.operating - x.giving);
  assert.deepEqual(x.direct.map(d => d[0]), base.direct.map(d => d[0])); assert.deepEqual(x.overheads.slice(0, 3).map(d => d[0]), base.overheads.map(d => d[0]));
}
for (const weekends of [1, 2, 4, 6]) { const x = P(60, {weekends}), r = popup({...START, weekends}); near(x.left + worn - x.invest, r.left); near(x.covers, r.left); near(x.contribution / x.guests, base.contribution / base.guests); near(x.contribution / x.sessions, base.contribution / base.sessions); }
for (const f of [growth, vision]) for (const fill of [40, 60, 90]) { const r = f({fill}), x = yearProfit(r); near(x.left, r.left); near(x.covers, r.left); }
// The Pop-up breaks even once it has paid for its whole set-up, and that is when it is paid back within the run
{ const dear = f => P(f, {cost: 24}), [, all] = evenAt(dear, 'contribution', 'covers'); assert.ok(all > 1 && popup({...START, cost: 24, fill: all}).left >= 0 && popup({...START, cost: 24, fill: all - 1}).left < 0); assert.equal(dear(all - 1).repaid, null); assert.equal(dear(all).repaid, 4); assert.ok(dear(100).repaid < 4 && dear(100).repaid >= 1); assert.equal(P(0).repaid, null); }
for (const at of [P, Y(growth), Y(vision)]) { const [direct, all] = evenAt(at, 'contribution', 'covers'); assert.deepEqual([evenAt(at, 'contribution')[0], evenAt(at, 'covers')[0]], [direct, all]); if (all) assert.ok(at(all).covers >= 0 && (all === 1 || at(all - 1).covers < 0) && direct <= all); }

// ---- The results, to read ----
const show = (n, r) => console.log(n.padEnd(14), `guests ${Math.round(r.guests)}  Trust ${Math.round(r.trust)}  Friends ${Math.round(r.friends)}  income ${Math.round(r.income)}  costs ${Math.round(r.spend)}  left ${Math.round(r.left)}  paid ${r.team.paid} (£${Math.round(r.team.cost * r.weeks)})  wood ${Math.round(r.logs.kg)} kg £${Math.round(r.logs.cost)}`);
for (const weekends of [1, 2, 4, 6]) show(`${weekends} weekends`, popup({...START, weekends})); show('6 wk, 8, 100%', popup({...START, weekends: 6, sessions: 8, fill: 100}));
for (const fill of [40, 50, 60]) { show(`Growth ${fill}%`, growth({fill})); show(`Vision ${fill}%`, vision({fill})); }
for (const [name, phase] of [['Pop-up', 'phase1'], ['Growth', 'growth'], ['Vision', 'phase2']]) { const all = setup(phase), by = Object.keys(GROUP_NAMES).map(k => [k, sum(all.filter(i => i.from === k))]); near(add(by), sum(all)); assert.ok(by.every(b => b[1] > 0)); console.log(name, 'set-up', sum(all), by.map(b => b.join(' £')).join(', '), 'already there', phase === 'phase1' ? 0 : carried(phase)); }
console.log('Pop-up cash', popupCash(p, items).filter(s => s.in || s.out).map(s => `${s.name} ${Math.round(s.left)}`).join(', '));
console.log('wear', Math.round(w.wear), 'repairs', Math.round(w.repairs), 'by year', w.years.map(y => Math.round(y.repairs + y.replace)).join(' '));
const money = x => [x.contribution, x.operating, x.left].map(n => `${(n / x.sales * 100).toFixed(1)}% (£${(n / x.guests).toFixed(2)} a guest, £${(n / x.sessions).toFixed(2)} a session)`).join(' | ');
for (const [n, at] of [['Pop-up', P], ['Growth', Y(growth)], ['Vision', Y(vision)]]) {
  for (const fill of [40, 50, 60]) console.log(n, fill + '%: contribution | operating | after charities:', money(at(fill)));
  console.log(n, 'covers its direct costs from', evenAt(at, 'contribution')[0], 'and breaks even from', evenAt(at, 'covers')[0], '; paid back', at(60).repaid?.toFixed(1), '; invest', at(60).invest, at(60).overheads.map(o => o.map(v => v.toFixed ? Math.round(v) : v).join(' ')).join(', '));
}
console.log('all checks passed');
