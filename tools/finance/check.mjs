// Checks the sums behind the Finances panel: node tools/finance/check.mjs
import assert from 'node:assert/strict';
import {CASES, SETUP, SEASON, year, run, breakEven, investment, VAT_AT} from '../../finance/model.js';

const near = (a, b, d = .01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
near(SEASON.reduce((a, b) => a + b) / 12, 1, 1e-9);
for (const p in CASES) {
  near(SETUP[p].reduce((t, [, v]) => t + v, 0), CASES[p].middle.setup);
  for (const c in CASES[p]) {
    const i = CASES[p][c], y = year(i), r = run(i);
    near(y.sales - Object.values(y.costs).reduce((a, b) => a + b), y.profit);
    near(y.months.reduce((t, m) => t + m.net, 0), y.cash);
    near(r.line[36], r.one.cash + 2 * r.steady.cash - r.spend);
    assert.equal(y.vat, y.sales > VAT_AT); assert.ok(r.one.guests < y.guests);
    console.log(p, c.padEnd(8), `guests ${Math.round(y.guests)}  sales ${Math.round(y.sales)}  profit ${Math.round(y.profit)}  setup ${r.spend}  paid back month ${r.paid}  three years ${Math.round(r.trust3)}  break-even fill ${breakEven(i)}%  if bought ${Math.round(year({...i, buy: true}).profit)}  buy setup ${Math.round(investment({...i, buy: true}))}  VAT ${Math.round(y.costs.vat)}`);
  }
}
// By hand: one full-year week pattern, 52 weeks x 4 days x 5 sessions x 15 places at 40%, £15
const h = year({...CASES.phase1.middle, weeks: 52, fill: 40});
near(h.guests, 52 * 4 * 5 * 15 * .4, 1e-6); near(h.tickets, 93600, 1e-6); near(h.costs.vat, h.sales / 6, 1e-6);
near(h.costs.staff, 52 * 4 * 8.75 * 14.10 * 1.15, 1e-6);
// Keeping half the profit is taxed; giving it all away is not
assert.equal(year(CASES.phase1.strong).tax, 0); assert.ok(year({...CASES.phase1.strong, share: 50}).tax > 0);
console.log('all checks passed');
