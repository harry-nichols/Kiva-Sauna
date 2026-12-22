// The sums behind the Finances panel. Nothing here touches the page, so tools/finance/check.mjs can test it.
// All money is in pounds. The ticket has three parts: one covers costs, one goes to Avon Wildlife Trust and one to the
// Friends of Old Sneed Park Nature Reserve. The two charity parts are passed on in full, whether or not costs are covered.

import {POPUP_ITEMS, SPARE, VISION_ITEMS, SAUNAS, sum, group, GROWTH_ITEMS, GROWTH_SAUNAS} from './items.js?v=20';
import {wear, WEAR, GROWTH_WEAR} from './wear.js?v=11';

// How much of each item is there comes from the Features list as share(id): 0 when switched off, 1 as designed (features/features.js).
// Without one, the sums are for the designs as they stand: everything in the Vision, and the Pop-up without its optional extras.
const basic = id => +!POPUP_ITEMS.some(i => i[4] === id && i[7]), all = () => 1;
// An item's cost for the part of it that is there, to the nearest £5 unless it is whole
const part = (cost, n) => n === 1 ? cost : Math.round(cost * n / 5) * 5;

// Full-time paid people in each phase, as Harry set them. The Vision takes two people on every shift, plus organising. The Pop-up has one
// on every shift. Paid hours go to running sessions first. Volunteers build, maintain and improve the site, and don't run the Pop-up.
export const PEOPLE = {phase1: .5, growth: 1, phase2: 2};
export const CREW = 2, RATE = 14.10, FULL_TIME = 37.5;   // people on a shift, the real Living Wage, hours a week
const shift = sessions => sessions * 1.25 + 2.5;         // hours: a session and changeover each, plus lighting up and closing
// What an employer pays for one person's hours in a week (2026-27 weekly thresholds): holiday pay, National Insurance, pension
export function wage(hours) {
  const gross = hours * RATE * 1.1207, ni = Math.max(0, gross - 96) * .15, pension = gross > 192 ? (Math.min(gross, 967) - 120) * .03 : 0;
  return gross + ni + pension;
}
// The same for several full-time people, or a part of one
export const payroll = people => Math.floor(people) * wage(FULL_TIME) + wage(people % 1 * FULL_TIME);
// How a week's hours split: `running` is the shifts, `gap` the running hours nobody is paid for, `rest` everything nobody is paid for
export function staff(sessions, days, organising, people, crew = CREW) {
  const running = days * shift(sessions) * crew, total = running + organising, paid = Math.min(people * FULL_TIME, total);
  return {running, total, people, paid, gap: Math.max(0, running - paid), rest: total - paid, cost: payroll(paid / FULL_TIME)};
}
export const VAT_AT = 90000, VAT = 1 / 6; // 20% on top is one sixth of the price paid

// Firewood, all bought. Stoves burn from an hour before the first session to the end of the last; the fire pit only while open.
export const WOOD = {warm: 1, stove: 5, fire: 3, tubHeat: 20, tubHold: 2, snug: 1,   // hours, then kg an hour (tubHeat is kg to heat it up; the Snug's small stove burns 2, half the year)
  bag: 374, m3: 1.6, density: 350};                                          // a listed kiln-dried bulk bag, and kg in a cubic metre
export const PER_KG = WOOD.bag / (WOOD.m3 * WOOD.density);
const open = sessions => sessions * 1.25 - .25;                              // hour-long sessions, 15 minutes between them
export function wood(sessions, stoves, days, {fire = true, tub = 0, snug = false} = {}) {
  const burn = open(sessions) + WOOD.warm;
  const kg = days * (stoves * burn * WOOD.stove + (fire ? open(sessions) * WOOD.fire : 0) + tub * (WOOD.tubHeat + open(sessions) * WOOD.tubHold) + (snug ? open(sessions) * WOOD.snug : 0));
  return {burn, stoveHours: burn * stoves * days, kg, cost: kg * PER_KG};
}

// ---- Pop-up: a run of 1 to 6 weekends ----
export const TEN = 550;                                       // assumed hire of the ten-seater, one weekend
export const FIVE = Math.round(TEN * 195 / 245 / 10) * 10;    // scaled by published list prices, £195 and £245
const TRIP = 32 * .9;                                         // one trailer, about 32 road miles, 90p a mile
export const DAYS = 2;                                        // it opens on Saturday and Sunday, with both saunas hired and our own staff
export const START = {weekends: 4, sessions: 6, fill: 60, cost: 11, trust: 3, friends: 1};
export const discount = weekends => Math.min(.2, (weekends - 1) * .05);

// What the Pop-up needs, how each thing is come by and what we pay for it. `more` holds things added by hand that have a price.
export function popupItems(share = basic, more = []) {
  const rows = [...POPUP_ITEMS, ...more].filter(i => share(i[4]) > 0).map(i => [i[0], part(i[1], share(i[4])), ...i.slice(2)]), spare = Math.round(sum(rows) * SPARE / 5) * 5;
  const items = spare ? [...rows, ['Kept back for surprises, 10%', spare, '', false, 'spare']] : rows;
  return {items, spend: sum(items)};
}
export const FULL_SETUP = popupItems().spend;

// `once` is what is spent on set-up. `there` can say which saunas are hired and whether there is a fire: they are switches in the Features list.
export function popup({weekends, sessions, fill, cost, trust, friends}, once = FULL_SETUP, {ten = 1, five = 1, fire = true} = {}) {
  const saunas = ten + five, seats = 10 * ten + 5 * five, open = weekends * DAYS, places = open * sessions * seats, guests = places * fill / 100, price = cost + trust + friends;
  const logs = wood(sessions, saunas, seats ? open : 0, {fire}), hours = saunas ? DAYS * shift(sessions) : 0, paid = Math.min(hours, PEOPLE.phase1 * FULL_TIME);
  const team = {running: hours, paid, gap: hours - paid, cost: payroll(paid / FULL_TIME)};
  const costs = [
    ['Sauna hire', weekends * (TEN * ten + FIVE * five) * (1 - discount(weekends))],
    ['Paid staff', weekends * team.cost],
    ['Cleaning and supplies', open * sessions * saunas * 3],
    ['Sauna delivery', weekends * saunas * TRIP],
    ['Firewood', logs.cost],
    ['Water, power and waste', seats ? open * 20 : 0],
    ['Card and booking fees', guests * price * .02 + 20 * Math.ceil(weekends / 4)]
  ].filter(c => c[1] > 0);
  const running = costs.reduce((t, [, v]) => t + v, 0), spend = running + once, income = guests * cost, left = income - spend;
  // Cost share per guest that would break even, allowing for the card fee on it
  const need = guests ? cost - left / guests / .98 : null;
  return {places, guests, price, seats, saunas, takings: guests * price, trust: guests * trust, friends: guests * friends, costs, running, spend, income, left, budget: left + once, need, logs, team, weeks: weekends};
}

// ---- Cashflow: [{name, in, out, left, parts: [[what, pounds]]}], where money out is negative in `parts` and `left` is the running balance ----
function flow(steps) {
  let left = 0;
  return steps.map(([name, parts]) => { parts = parts.filter(p => Math.abs(p[1]) > .005); const plus = parts.reduce((t, p) => t + Math.max(0, p[1]), 0), minus = parts.reduce((t, p) => t - Math.min(0, p[1]), 0); left += plus - minus; return {name, in: plus, out: minus, left, parts}; });
}
// The Pop-up week by week, from the first Monday of January 2027 to the end of the run. The first weekend is 3 and 4 April.
// Assumed: materials for building are bought through February and March and everything else in March; half the hire is paid at the start of
// February, to book it, and half the week before opening. Everything else is paid, and both charities get their share, the weekend it happens.
export const FIRST = 12;
export function popupCash(r, items) {
  const fee = items.find(i => i[4] === 'permission')?.[1] || 0, of = g => items.filter(i => group(i) === g && i[4] !== 'permission').reduce((t, i) => t + i[1], 0), hire = r.costs.find(c => c[0] === 'Sauna hire')?.[1] || 0, staffing = r.costs.find(c => c[0] === 'Paid staff')?.[1] || 0;
  return flow(Array.from({length: FIRST + r.weeks}, (_, w) => {
    const day = new Date(Date.UTC(2027, 0, 4 + 7 * w)), name = day.toLocaleDateString('en-GB', {day: 'numeric', month: 'long', timeZone: 'UTC'}), open = w >= FIRST, n = r.weeks;
    return [name, [['Tickets', open ? r.takings / n : 0], ['Council planning fee', w === 2 ? -fee : 0], ['Set-up', -(w >= 4 && !open ? of('make') / 8 : 0) - (w >= 8 && !open ? (of('buy') + of('free')) / 4 : 0)], ['Sauna hire deposit', w === 4 ? -hire / 2 : 0], ['Sauna hire balance', w === FIRST - 1 ? -hire / 2 : 0],
      ['Paid staff', open ? -staffing / n : 0], ['Other running costs', open ? -(r.running - hire - staffing) / n : 0], ['To the two charities', open ? -(r.trust + r.friends) / n : 0]]];
  }));
}
// Growth and the Vision year by year, to two years past the payback. Each year pays the repairs and replacements that fall in it, not the even
// share set aside, so what is left once the set-up is paid back is the fund for later replacements. Memberships go straight to the Trust.
export function yearCash(r) {
  const years = r.payback === null ? 10 : Math.min(15, Math.max(6, Math.ceil(r.payback) + 2)), wearing = r.worn.wear + r.worn.repairs, staffing = r.costs.find(c => c[0] === 'Paid staff')?.[1] || 0;
  return flow([['Set-up', [['Set-up', -r.open]]], ...r.worn.years.slice(0, years).map((y, i) => [`Year ${i + 1}`, [[r.pitch ? 'Tickets, tea and visiting saunas' : 'Tickets and food', r.sales], ['Paid staff', -staffing], ['Other running costs', -(r.spend - wearing - staffing)],
    ['Repairs and replacements', -(y.repairs + y.replace)], ['Ticket share to the two charities', -(r.fromTickets + r.friends)], ['Profit to the Trust', -r.year(i + 1).profit]]])]);
}

// ---- Vision, and Growth on the way to it: one normal year, on fixed assumptions ----
export const VISION = {
  weeks: 48, days: 4, sessions: 5, seats: 30, fill: 60, cost: 11, trust: 3, friends: 1,
  members: 300, visits: 8, memberPrice: 8.5, membership: 5,   // each member's first booking is at the full price
  organising: 16, people: PEOPLE.phase2, crew: CREW, fixed: 11000, foodTakings: 700, foodCut: .12,
  stoves: 3,
  tubCare: 1500, looCare: 1000                                // hot tub water treatment and emptying the toilets, a year
};

// ---- Growth: the same sums for the stage in between. One barrel, a tea table, no members' ticket, hot tub or composting toilets yet ----
// One full-time person's week covers four days of sessions. The weeks, takings and fixed costs are guesses.
// On two of the four days, two horse box saunas come too. Their owners bring, heat, staff and insure them, sell their own tickets at `rate` and pay
// us `cut` of that for the pitch. So they cost us nothing to run, and the only thing at risk is the income. They fill as well as our own sauna does.
export const GROWTH = {
  weeks: 40, days: 4, sessions: 5, seats: 10, fill: 60, cost: 11, trust: 3, friends: 1,
  members: 0, visits: 1, memberPrice: 8.5, membership: 5,
  people: PEOPLE.growth, crew: 1, organising: 2, fixed: 5000, foodTakings: 150, foodCut: .12,
  visiting: {boxes: 2, seats: 6, days: 2, rate: 15, cut: .15},
  stoves: 1, tubCare: 0, looCare: 0
};
const PLANS = {
  phase2: {start: VISION, saunas: SAUNAS, items: VISION_ITEMS, wear: WEAR, barrels: 3},
  growth: {start: GROWTH, saunas: GROWTH_SAUNAS, items: GROWTH_ITEMS, wear: GROWTH_WEAR, barrels: 1}
};

// A phase's set-up with only what is switched on. The contingency stays a tenth of the rest
function setupItems(plan, share, more) {
  const saunas = plan.saunas.map(i => [i[0], part(i[1], share(i[5])), ...i.slice(2)]).filter(i => i[1]);
  const items = [...plan.items.filter(i => i[5] !== 'contingency').map(i => [i[0], part(i[1], share(i[5])), ...i.slice(2)]), ...more].filter(i => i[1]), spare = plan.items.find(i => i[5] === 'contingency');
  return {saunas, items: [...items, [spare[0], Math.round(sum(items) * .1 / 50) * 50, ...spare.slice(2)]]};
}

export const vision = (change, share, more) => yearOf(PLANS.phase2, change, share, more), growth = (change, share, more) => yearOf(PLANS.growth, change, share, more);
function yearOf(plan, change = {}, on = all, more = []) {
  const share = id => plan.items.some(i => i[5] === id) || id === 'saunas' ? on(id) : 0;   // nothing for what this phase doesn't have
  const barrels = Math.round(plan.barrels * share('saunas')), v = {...plan.start, seats: 10 * barrels, stoves: barrels, ...change}, {saunas: bought, items} = setupItems(plan, share, more), setup = sum(items), days = v.weeks * v.days, places = days * v.sessions * v.seats, guests = places * v.fill / 100;
  const cheap = Math.min(guests, v.members * (v.visits - 1)), full = guests - cheap, price = v.cost + v.trust + v.friends;
  const food = days * v.foodTakings * v.foodCut * share('stalls'), tickets = full * price + cheap * v.memberPrice;
  const o = v.visiting, visitors = o ? v.weeks * o.days * v.sessions * o.boxes * o.seats * share('visitors') * v.fill / 100 : 0, pitch = o ? visitors * o.rate * o.cut : 0, sales = tickets + food + pitch;
  const saunas = sum(bought), worn = wear(share, sum(more), 15, plan.wear), upkeep = v.tubCare * share('hottub') + v.looCare * share('toilets');
  const logs = wood(v.sessions, v.stoves, days, {fire: share('fire') > 0, tub: share('hottub'), snug: share('snug') > 0}), team = staff(v.sessions, v.days, v.organising, v.people, v.crew);
  const costs = [
    ['VAT', sales > VAT_AT ? sales * VAT : 0],
    ['Paid staff', v.weeks * team.cost],
    ['Firewood', logs.cost],
    ['Insurance, marketing, utilities', v.fixed],
    ['Hot tub water and toilets', upkeep],
    ['Depreciation', worn.wear],
    ['Repairs', worn.repairs],
    ['Cleaning and supplies', days * v.sessions * v.seats / 7.5 * 3],
    ['Card and booking fees', tickets * .02 + 240]
  ].filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
  const spend = costs.reduce((t, [, c]) => t + c, 0), income = full * v.cost + cheap * v.memberPrice + food + pitch;
  const fromTickets = full * v.trust, fromMembers = v.members * v.membership * 12;
  // One average session: the year's figures shared equally over the sessions run
  const runs = days * v.sessions, session = {runs, guests: guests / runs, income: income / runs, costs: costs.map(([n, c]) => [n, c / runs]), spend: spend / runs, left: (income - spend) / runs};
  // Harry's rule: the profit pays back the set-up first, then all of it goes to the Trust. Profit is after wear and tear is set aside.
  const left = income - spend, trust = fromTickets + fromMembers, open = setup + saunas, payback = left > 0 ? open / left : null;
  const year = n => { const owed = Math.max(0, open - Math.max(0, left) * n), profit = Math.max(0, left * n - open) - Math.max(0, left * (n - 1) - open); return {year: n, owed, profit, trust: trust + profit}; };
  return {v, open, payback, year, trustAfter: trust + Math.max(0, left), session, places, guests, full, cheap, price, sales, food, visitors, pitch, trust, fromTickets, fromMembers,
    friends: full * v.friends, costs, spend, income, left, setup, items: [...bought, ...items], upkeep, saunas, worn, bill: worn.wear + worn.repairs, logs, team, weeks: v.weeks};
}
