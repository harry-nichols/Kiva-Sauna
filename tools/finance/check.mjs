// Checks the sums behind the Finances panel: node tools/finance/check.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {popupProfit, yearProfit, evenAt, marginOf, typical, popup, popupItems, popupCash, yearCash, FULL_SETUP, FIRST, vision, growth, START, FIVE, discount, wage, payroll, staff, hours, times, WEEK} from '../../finance/model.js';
import {WEAR, GROWTH_WEAR, LASTING, wear, wearYear} from '../../finance/wear.js';
import {POPUP_ITEMS, POPUP_BASIC, SPARE, group, GROUP_NAMES, VISION_ITEMS, SAUNAS, REUSED, GROWTH_ITEMS, GROWTH_SAUNAS, GROWTH_KEPT, reused, kept, sum} from '../../finance/items.js?v=31';
import * as features from '../../features/features.js';

const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
// By hand: 4 weekends x 2 days x 6 sessions x 15 places at 60%
const p = popup(START);
assert.equal(p.guests, 432); near(p.trust, 1296); near(p.friends, 432); near(p.income, 4752); assert.equal(FIVE, 440);
near(p.costs[0][1], 4 * 990 * .85); near(discount(1), 0); near(discount(6), .2);
near(p.logs.burn, 8.25); near(p.logs.kg, 8 * (2 * 8.25 * 5 + 7.25 * 3)); near(p.team.running, 20); near(p.team.paid, 22); near(wage(0), 0); near(wage(20), 316.04 + 33.01 + 5.88, .02); near(payroll(75), 2 * wage(37.5)); near(payroll(56.25), wage(37.5) + wage(18.75)); near(staff(70, 16).paid, 86); near(staff(70, 16).cost, 2 * wage(37.5) + wage(11)); near(popup(START, 0, {ten: 0, five: 0}).team.cost, 0); near(p.takings, p.trust + p.friends + p.income);
for (let w = 1; w <= 6; w++) for (const sessions of [2, 6, 8]) for (const there of [{}, {ten: 0}, {five: 0}]) for (const fill of [20, 60, 100]) {
  const i = {...START, weekends: w, sessions, fill}, r = popup(i, FULL_SETUP, there);
  near(popup({...i, cost: r.need}, FULL_SETUP, there).left, 0, 1e-6);   // the break-even share really does break even
}
assert.equal(popup({...START, fill: 0}).need, null);
// The margin: what is left over sales without VAT, before set-up. The Pop-up's is the same however many weekends it runs and whatever the set-up costs
near(p.margin, (p.left + FULL_SETUP) / 6480, 1e-9); near(p.kept, p.margin + 4 / 15, 1e-9); assert.ok(p.margin < 0); assert.equal(typical({...START, fill: 0}).margin, null); near(marginOf(20, 120, 20), .2, 1e-9);
for (const weekends of [1, 3, 6]) { near(typical({...START, weekends}).margin, p.margin, 1e-9); near(popup({...START, weekends}, 9999).margin, popup({...START, weekends}, 0).margin, 1e-9); }
near(typical({...START, cost: typical(START).need}).left, 0, 1e-6);
near(vision({cost: 11}, id => +(id !== 'willow')).margin - vision().margin, (vision().bill - vision({}, id => +(id !== 'willow')).bill) / (vision().sales - vision().costs.find(c => c[0] === 'VAT')[1]), 1e-9);   // set-up only counts through its wear
for (const f of [vision, growth]) for (const fill of [10, 40, 60, 100]) { const r = f({fill}), vat = r.costs.find(c => c[0] === 'VAT')?.[1] || 0, others = r.spend - vat; near(r.kept, 1 - others / (r.sales - vat), 1e-9); near(r.margin, 1 - (others + r.fromTickets + r.friends) / (r.sales - vat), 1e-9); assert.equal(r.margin < 0, r.left < 0); }
// The week by hand: 4 weekdays of 2 + 3 and a weekend of 4 + 4. A weekday is 4.25 + 6 paid hours for one person, a weekend day 6.75 + 7.25
{ const h = hours(WEEK); assert.equal(h.days, 6); assert.equal(h.sessions, 36); near(h.open, 4 * (2.25 + 3.5) + 2 * 9.5); near(h.heats, 12); near(h.gap, 4 * 5.25 + 2 * 2.5); near(h.shifts, 4 * 10.25 + 2 * 14); assert.ok(WEEK.every(d => times(d.evening).to === '21:00')); }
const v = vision(); near(v.team.paid, 69 + 20 + 48); near(v.team.cafe, 42 + 12 * .5); near(growth().team.cafe, 0); near(vision({}, id => +(id !== 'stalls')).team.paid, 89); near(v.cafe.income, 1728 * 110 * .12 * 5 / 6); near(growth().team.paid, 69 + 4); near(v.logs.kg, 48 * (3 * 54 * 5 + 42 * 3 + 6 * 20 + 68 * 2 + 42));
near(v.full + v.cheap, v.guests); near(v.trust, v.full * 3 + 300 * 60);
near(v.trust + v.friends + v.income - v.fromMembers, v.sales);   // every pound of sales goes somewhere
// The profit pays back the set-up, then goes to the Trust, and every pound of it is one or the other
near(v.open, sum(VISION_ITEMS) + sum(SAUNAS)); near(v.year(1).trust, v.trust); near(v.year(1).owed, v.open - v.left); near(v.year(9).trust, v.trust + v.left); assert.equal(v.year(9).owed, 0);
{ let given = 0; for (let y = 1; y <= 9; y++) given += v.year(y).profit; near(given + v.open, v.left * 9); }
assert.equal(vision({fill: 10}).payback, null); assert.equal(vision({fill: 10}).year(5).profit, 0);
console.log('payback', v.payback.toFixed(2), 'years; Trust', [1, 2, 3].map(y => Math.round(v.year(y).trust)).join(', '), '; at 40 and 50%', [40, 50].map(fill => vision({fill})).map(x => `${x.payback?.toFixed(1) ?? "never"} then ${Math.round(x.trustAfter)}`).join(', '));
const show = (n, r) => console.log(n.padEnd(14), `guests ${Math.round(r.guests)}  Trust ${Math.round(r.trust)}  Friends ${Math.round(r.friends)}  income ${Math.round(r.income)}  costs ${Math.round(r.spend)}  left ${Math.round(r.left)}  paid ${r.team.paid} (£${Math.round(r.team.cost * r.weeks)})  wood ${Math.round(r.logs.kg)} kg £${Math.round(r.logs.cost)}`);
for (const w of [1, 2, 4, 6]) show(`${w} weekends`, popup({...START, weekends: w}));
show('6 wk, 8, 100%', popup({...START, weekends: 6, sessions: 8, fill: 100})); console.log('need', p.need.toFixed(2));
for (const fill of [40, 50, 60]) show(`Vision ${fill}%`, vision({fill}));
console.log(v.costs, 'saunas', v.saunas, 'site', v.setup);

// Wear and tear: every item is covered, no part costs more than its item, and saving the average always covers the next bill
const buys = [...SAUNAS, ...VISION_ITEMS], split = {};
for (const [, item, list] of WEAR) split[item] = (split[item] || 0) + list.reduce((t, [, c]) => t + c, 0);
assert.deepEqual([...Object.keys(split), ...LASTING].sort(), buys.map(k => k[5]).sort(), 'finance/wear.js no longer matches finance/items.js');
// What was donated at first is replaced at full price
for (const [item, cost] of Object.entries(split)) { const row = buys.find(k => k[5] === item); if (group(row) === 'free') assert.ok(cost >= row[1], item); else near(cost, row[1]); }
// Growth: one normal year, the same wear cover, and what it keeps for the Vision is in Growth and never worth more than it cost
const g = growth(), gRows = [...GROWTH_SAUNAS, ...GROWTH_ITEMS], gWear = {};
near(g.guests, 40 * 36 * 10 * .6); near(g.trust, g.guests * 3); near(g.friends, g.guests); near(g.trust + g.friends + g.income, g.sales); near(g.open, sum(gRows)); near(g.upkeep, 0); assert.ok(g.sales > 90000 && g.costs.some(c => c[0] === 'VAT'));
// The visiting horse boxes: 16 sessions a weekend, 15 seats at 60%, paying 15% of £15. Without them only that income and their standing go, and the Vision has none
near(g.visitors, 40 * 16 * 15 * .6); near(g.pitch, g.visitors * 2.25); assert.equal(vision().pitch, 0);
{ const n = growth({}, id => +(id !== 'visitors')); near(n.pitch, 0); near(g.sales - n.sales, g.pitch); near(g.left - n.left, g.pitch * 5 / 6 - g.worn.wear - g.worn.repairs + n.worn.wear + n.worn.repairs); near(n.guests, g.guests); console.log('Growth without visitors', [40, 50, 60].map(fill => Math.round(growth({fill}, id => +(id !== 'visitors')).left)).join(', ')); }
for (const [, item, list] of GROWTH_WEAR) gWear[item] = (gWear[item] || 0) + list.reduce((t, [, c]) => t + c, 0);
assert.deepEqual([...Object.keys(gWear), ...LASTING.filter(k => gRows.some(r => r[5] === k))].sort(), gRows.map(k => k[5]).sort(), 'GROWTH_WEAR no longer matches GROWTH_ITEMS');
for (const [id, cost] of Object.entries({...gWear})) near(cost, gRows.find(k => k[5] === id)[1]);
for (const [id, n] of Object.entries(GROWTH_KEPT)) assert.ok(gRows.find(k => k[5] === id)?.[1] >= n, `Growth keeps too much of ${id}`);
for (const fill of [40, 50, 60]) show(`Growth ${fill}%`, growth({fill}));
console.log('Growth set-up', g.open, ' from the Pop-up', reused(id => POPUP_BASIC.some(i => i[4] === id), GROWTH_ITEMS), ' kept for the Vision', kept(() => true), ' payback', g.payback?.toFixed(1), g.costs);
const w = wear(); near(v.bill, w.wear + w.repairs);
near(w.groups.reduce((t, g) => t + g.wear + g.repairs, 0), v.bill);
near(w.parts.find(k => k.name === 'sauna barrels').wear, 19500 / 6);
assert.equal(v.session.runs, 48 * 36); near(v.session.guests, 18); near(v.session.left * 1728, v.left); near(v.session.costs.find(c => c[0] === 'Depreciation')[1] * 1728, w.wear);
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
near(FULL_SETUP, sum(POPUP_BASIC) * (1 + SPARE), 2.5);
// Every row has its own key, what is reused comes from a Pop-up row that costs as much, and every optional extra stands somewhere or is named here
const popKeys = POPUP_ITEMS.map(i => i[4]), visionKeys = [...SAUNAS, ...VISION_ITEMS].map(i => i[5]);
assert.equal(new Set(visionKeys).size, visionKeys.length); assert.ok(visionKeys.every(Boolean));
for (const i of VISION_ITEMS) for (const [k, v] of Object.entries(i[4] || {})) assert.ok(popKeys.includes(k) && v <= POPUP_ITEMS.find(r => r[4] === k)[1], `${i[5]} reuses ${k}`);
assert.deepEqual(Object.keys(JSON.parse(page.match(/^const EXTRAS=(.*);$/m)[1])).sort(), POPUP_ITEMS.filter(i => i[7]).map(i => i[4]).sort(), 'EXTRAS in index.html no longer matches the extras in finance/items.js');

// Every item is in one of the three groups, and the cashflows end where the sums do
for (const i of [...POPUP_ITEMS, ...SAUNAS, ...VISION_ITEMS, ...GROWTH_ITEMS]) assert.ok(group(i) in GROUP_NAMES && (i[2] !== undefined), i[0]);
for (const [name, rows] of [['Pop-up', popupItems().items], ['Growth', growth().items], ['Vision', v.items]]) { const by = Object.keys(GROUP_NAMES).map(g => [g, sum(rows.filter(i => group(i) === g))]); near(by.reduce((t, b) => t + b[1], 0), sum(rows)); assert.ok(by.every(b => b[1] > 0)); console.log(name, 'set-up', by.map(b => b.join(' £')).join(', ')); }
near(popup(START, popup({...START, cost: 16}).budget).budget, p.budget); near(popup({...START, cost: 16}, popup({...START, cost: 16}).budget).left, 0);
for (const weekends of [1, 4, 6]) for (const there of [{}, {ten: 0, five: 0}]) { const r = popup({...START, weekends}, FULL_SETUP, there), c = popupCash(r, popupItems().items); assert.equal(c.length, FIRST + weekends); near(c.at(-1).left, r.left); near(c.reduce((t, s) => t + s.in, 0), r.takings); }
{ const c = popupCash(p, popupItems().items); assert.equal(c[FIRST].name, '29 March'); console.log('Pop-up cash', c.filter(s => s.in || s.out).map(s => `${s.name} ${Math.round(s.left)}`).join(', ')); }
for (const f of [vision, growth]) for (const fill of [40, 50, 60, 80]) { const r = f({fill}), c = yearCash(r), n = c.length - 1, bills = r.worn.years.slice(0, n).reduce((t, y) => t + y.repairs + y.replace, 0); let given = 0; for (let y = 1; y <= n; y++) given += r.year(y).profit;
  near(c[0].left, -r.open); near(c.at(-1).left, r.left * n + r.bill * n - bills - given - r.open); assert.ok(r.payback === null || n >= Math.min(15, r.payback)); }
near(v.setup, sum(VISION_ITEMS));
console.log('Pop-up set-up', FULL_SETUP, ' Vision set-up', sum(VISION_ITEMS) + sum(SAUNAS), ' reused', REUSED); 
// Switching things: the designs as they stand give the same sums with or without the Features list, and each switch moves the figures the right way
features.connect({layout: p => layouts[p], name: k => k, restore() {}});
const S1 = id => features.share('phase1', id), S2 = id => features.share('phase2', id), now = () => vision({}, S2);
near(now().left, v.left); near(now().open, v.open); near(popupItems(S1).spend, FULL_SETUP);
features.set('phase2', 'barrel2', false); { const n = now(); assert.equal(n.v.seats, 20); assert.equal(n.saunas, 16000); assert.ok(n.guests < v.guests && n.logs.kg < v.logs.kg && n.worn.wear < v.worn.wear); }
features.set('phase2', 'saunas', false); { const n = now(); assert.equal(n.guests, 0); assert.ok(Number.isFinite(n.left) && n.payback === null); }
features.set('phase2', 'saunas', true); assert.deepEqual(features.get(), {});
features.set('phase2', 'hottub', false); near(now().open, v.open - 4500 - 450); near(v.upkeep - now().upkeep, 2300);
features.set('phase2', 'snug', false); assert.ok(!features.isOn('phase2', 'snugin')); features.set('phase2', 'snugin', true); assert.ok(features.isOn('phase2', 'snug'));
features.reset('phase2'); near(now().left, v.left);
features.set('phase2', 'solar', false); near(now().open, v.open - 9500 - 950); near(now().costs.find(c => /utilities/.test(c[0]))[1], 14000); near(growth().saved, 0); features.reset('phase2');   // the panels only ever lower the Vision's power bill
features.set('phase2', 'stalls', false); near(v.food, 1728 * 110 * .12); near(now().food, 0); features.reset('phase2');
features.set('phase1', 'tea', true); near(popupItems(S1).spend, FULL_SETUP + 55); features.set('phase1', 'tea', false); assert.deepEqual(features.get(), {});
features.set('phase1', 'logs', false); near(popupItems(S1).spend, FULL_SETUP - POPUP_ITEMS.find(i => i[4] === 'logs')[1] * 1.1, 5); assert.ok(!popupItems(S1).items.some(i => i[4] === 'logs')); features.reset('phase1');
// Deleting some, all or adding more by hand
layouts.phase2 = layouts.phase2.filter((k, i, l) => k !== 'hooded_light' || l.indexOf(k) === i); features.recount(); near(S2('lamps'), 1 / 15);
layouts.phase1 = [...layouts.phase1.filter(k => k !== 'firepit' && k !== 'log_stack'), 'hottub_wood', 'reserve_log', 'tree']; features.recount(); assert.equal(S1('fire'), 0); near(S1('logs'), 1.2);
assert.deepEqual(features.added('phase1').map(a => [a.kind, a.cost]), [['hottub_wood', 4500], ['tree', null]]);
// One profit and loss for every phase: the same lines, every pound accounted for, and the same totals as the sums it is drawn from
features.reset('phase1');
{ const items = popupItems().items, again = reused(id => POPUP_BASIC.some(i => i[4] === id), GROWTH_ITEMS), P = (fill, more = {}) => popupProfit({...START, fill, ...more}, {}, items, again), Y = f => fill => yearProfit(f({fill})), t = rows => rows.reduce((a, r) => a + r[1], 0);
  const base = P(60), worn = base.overheads.find(o => /^Wear/.test(o[0]))[1];
  for (const x of [P(40), base, P(60, {weekends: 1}), P(60, {weekends: 6, sessions: 8}), ...[growth, vision].flatMap(f => [40, 60, 90].map(Y(f)))]) { near(x.contribution, x.sales - t(x.direct)); near(x.operating, x.contribution - t(x.overheads)); near(x.left, x.operating - x.giving); assert.deepEqual(x.direct.map(d => d[0]), base.direct.map(d => d[0])); assert.deepEqual(x.overheads.slice(0, 3).map(d => d[0]), base.overheads.map(d => d[0])); }
  for (const weekends of [1, 2, 4, 6]) { const x = P(60, {weekends}), r = popup({...START, weekends}, FULL_SETUP); near(x.left + worn - x.invest, r.left); near(x.contribution / x.guests, base.contribution / base.guests); near(x.contribution / x.sessions, base.contribution / base.sessions); }
  for (const f of [growth, vision]) for (const fill of [40, 60, 90]) { const r = f({fill}), x = yearProfit(r); near(x.left, r.left); near(marginOf(x.operating, x.sales), r.kept, 1e-9); }
  const money = x => [x.contribution, x.operating, x.left].map(v => `${(v / x.sales * 100).toFixed(1)}% (£${(v / x.guests).toFixed(2)} a guest, £${(v / x.sessions).toFixed(2)} a session)`).join(' | ');
  for (const [n, at] of [['Pop-up', P], ['Growth', Y(growth)], ['Vision', Y(vision)]]) { for (const fill of [40, 50, 60]) console.log(n, fill + '%: contribution | operating | after charities:', money(at(fill))); console.log(n, 'contribution from', evenAt(at, 'contribution'), 'operating from', evenAt(at, 'operating'), 'all from', evenAt(at), 'invest', at(60).invest, at(60).overheads.map(o => o.map(v => v.toFixed ? Math.round(v) : v).join(' ')).join(', ')); } }
console.log('all checks passed');
