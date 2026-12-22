// Checks the sums behind the Finances panel: node tools/finance/check.mjs
import assert from 'node:assert/strict';
import {popup, vision, START, FIVE, discount, wage, staff} from '../../finance/model.js';

const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
// By hand: 4 weekends x 2 days x 6 sessions x 15 places at 60%
const p = popup(START);
assert.equal(p.guests, 432); near(p.trust, 1296); near(p.friends, 864); near(p.income, 4320); assert.equal(FIVE, 440);
near(p.costs[0][1], 4 * 990 * .85); near(p.cash.at(-1), p.left); near(discount(1), 0); near(discount(6), .2);
near(p.logs.burn, 8.25); near(p.logs.kg, 8 * (2 * 8.25 * 5 + 7.25 * 3)); near(p.team.total, 45); near(p.team.volunteer, 25); near(wage(0), 0); near(wage(20), 316.04 + 33.01 + 5.88, .02); near(staff(5, 4, 16, 99).paid, 37.5); near(staff(6, 2, 5, 99).paid, 25); near(p.takings, p.trust + p.friends + p.income);
for (let w = 1; w <= 6; w++) for (const sessions of [6, 7, 8]) for (const fill of [20, 60, 100]) {
  const i = {...START, weekends: w, sessions, fill}, r = popup(i);
  near(popup({...i, cost: r.need}).left, 0, 1e-6);   // the break-even share really does break even
}
assert.equal(popup({...START, fill: 0}).need, null);
const v = vision();
near(v.full + v.cheap, v.guests); near(v.trust, v.full * 3 + 300 * 60);
near(v.trust + v.friends + v.income - v.fromMembers, v.sales);   // every pound of sales goes somewhere
const show = (n, r) => console.log(n.padEnd(14), `guests ${Math.round(r.guests)}  Trust ${Math.round(r.trust)}  Friends ${Math.round(r.friends)}  income ${Math.round(r.income)}  costs ${Math.round(r.spend)}  left ${Math.round(r.left)}  paid ${r.team.paid} (£${Math.round(r.team.cost * r.weeks)}) volunteers ${r.team.volunteer}  wood ${Math.round(r.logs.kg)} kg £${Math.round(r.logs.cost)}`);
for (const w of [1, 2, 4, 6]) show(`${w} weekends`, popup({...START, weekends: w}));
show('6 wk, 8, 100%', popup({...START, weekends: 6, sessions: 8, fill: 100})); console.log('need', p.need.toFixed(2));
for (const fill of [40, 50, 60]) show(`Vision ${fill}%`, vision({fill}));
console.log(v.costs, 'saunas', v.saunas, 'site', v.setup, 'wear', v.wear); console.log('all checks passed');
