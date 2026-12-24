// The sums behind the Finances panel. Nothing here touches the page, so tools/finance/check.mjs can test it.
// All money is in pounds. The ticket has three parts: one covers costs, one goes to Avon Wildlife Trust and one to the
// Friends of Old Sneed Park Nature Reserve. The two charity parts are passed on in full, whether or not costs are covered.

import {setup, sum, standard, find, barrels} from './items.js?v=35';
import {wear} from './wear.js?v=24';

// Every hour it takes to run and organise the sauna is paid, in every phase. If one of us or a volunteer joins a session, that is extra help:
// it is never counted on, and it doesn't lower the cost. Volunteers build and look after the site. One person is on each shift in every phase, and a trader runs and staffs the Vision's cafe (Harry, 22 Dec 2026).
const CREW = 1;                                          // people on a shift
export const RATE = 14.10, FULL_TIME = 37.5;             // the real Living Wage, and the most hours one person works in a week
const open = sessions => sessions ? sessions * 1.25 - .25 : 0;   // hour-long sessions, 15 minutes between them
const shift = sessions => sessions * 1.25 + 2.5;         // hours: a session and changeover each, plus lighting up (1.5 before the first) and closing (1.25 after the last)
// The week in Growth and the Vision (Harry, 22 Dec 2026): six days, two sessions in the morning and three in the evening on weekdays, four and four at weekends.
// Start times are our guess, so that the last guests leave at 9 pm. The stoves go out in the break and are lit again. Different people work mornings and
// evenings, so nobody is paid for the break, and nobody who closes at night has to open the next morning.
export const WEEK = [
  {name: 'Four weekdays', days: 4, morning: [10, 2], evening: [17.5, 3]},
  {name: 'Saturday and Sunday', days: 2, morning: [9, 4], evening: [16.25, 4]}
];
const TIDY = .5, RELIGHT = 1.25;                         // hours: clearing up after the morning, and lighting and setting up again before the evening
// A week added up: days, sessions, hours open, times the stoves are lit, hours in the breaks, and hours one person of each shift is paid
export function hours(week) {
  const add = f => week.reduce((t, d) => t + d.days * f(d), 0), both = d => open(d.morning[1]) + open(d.evening[1]);
  return {days: add(() => 1), sessions: add(d => d.morning[1] + d.evening[1]), open: add(both), heats: add(() => 2), gap: add(d => d.evening[0] - d.morning[0] - open(d.morning[1])), shifts: add(d => 1.5 + both(d) + TIDY + RELIGHT + 1.25)};
}
// The first and last session of each half of a day, as people read them
const clock = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
export const times = ([start, n]) => ({n, from: clock(start), to: clock(start + open(n))});
// What an employer pays for one person's hours in a week (2026-27 weekly thresholds): holiday pay, National Insurance, pension
export function wage(hours) {
  const gross = hours * RATE * 1.1207, ni = Math.max(0, gross - 96) * .15, pension = gross > 192 ? (Math.min(gross, 967) - 120) * .03 : 0;
  return gross + ni + pension;
}
// The same for a week's hours shared out, with nobody working more than FULL_TIME: National Insurance depends on how much each person earns
export const payroll = hours => Math.floor(hours / FULL_TIME) * wage(FULL_TIME) + wage(hours % FULL_TIME);
// A week's paid hours: `running` is the shifts, for everyone on them
export function staff(running, organising) {
  const paid = running + organising;
  return {running, organising, paid, cost: payroll(paid)};
}
// A share of sales, leaving out VAT, which was never ours. Nothing sold, no margin
export const marginOf = (left, sales, vat = 0) => sales > 0 ? left / (sales - vat) : null;
const VAT_AT = 90000, VAT = 1 / 6; // 20% on top is one sixth of the price paid

// Firewood, all bought. Stoves burn from an hour before a run of sessions to the end of it; the fire pit only while open.
export const WOOD = {warm: 1, stove: 5, fire: 3, tubHeat: 20, tubHold: 2, snug: 1,   // hours, then kg an hour (tubHeat is kg to heat it up; the Snug's small stove burns 2, half the year)
  bag: 374, m3: 1.6, density: 350};                                          // a listed kiln-dried bulk bag, and kg in a cubic metre
export const PER_KG = WOOD.bag / (WOOD.m3 * WOOD.density);
// `time` has the days, the hours open on all of them, how often the stoves are lit and any hours in a break, when only the hot tub is kept warm
function wood({days, open, heats, gap = 0}, stoves, {fire = true, tub = 0, snug = false} = {}) {
  const burning = open + heats * WOOD.warm;
  const kg = stoves * burning * WOOD.stove + (fire ? open * WOOD.fire : 0) + tub * (days * WOOD.tubHeat + (open + gap) * WOOD.tubHold) + (snug ? open * WOOD.snug : 0);
  return {burn: days ? burning / days : 0, stoveHours: burning * stoves, kg, cost: kg * PER_KG};
}

// ---- Pop-up: a run of 1 to 6 weekends ----
export const TEN = 550;                                       // assumed hire of the ten-seater, one weekend
export const FIVE = Math.round(TEN * 195 / 245 / 10) * 10;    // scaled by published list prices, £195 and £245
export const TRIP = {miles: 32, rate: .9};                    // road miles there and back for one trailer, and pounds a mile
export const DAYS = 2;                                        // it opens on Saturday and Sunday, with both saunas hired and our own staff
export const ORGANISING = 2;                                  // paid hours of organising for each weekend, a guess
export const START = {weekends: 4, sessions: 6, fill: 60, cost: 11, trust: 3, friends: 1};
export const discount = weekends => Math.min(.2, (weekends - 1) * .05);

export const FULL_SETUP = sum(setup('phase1'));
// `once` is what is spent on set-up. `there` can say which saunas are hired and whether there is a fire: they are switches in the Features list.
export function popup({weekends, sessions, fill, cost, trust, friends}, once = FULL_SETUP, {ten = 1, five = 1, fire = true} = {}) {
  const saunas = ten + five, seats = 10 * ten + 5 * five, days = weekends * DAYS, places = days * sessions * seats, guests = places * fill / 100, price = cost + trust + friends;
  const logs = wood({days, open: days * open(sessions), heats: days}, saunas, {fire: fire && seats > 0}), team = saunas ? staff(CREW * DAYS * shift(sessions), ORGANISING) : staff(0, 0);
  const costs = [
    ['Sauna hire', weekends * (TEN * ten + FIVE * five) * (1 - discount(weekends))],
    ['Paid staff', weekends * team.cost],
    ['Cleaning and supplies', days * sessions * saunas * 3],
    ['Sauna delivery', weekends * saunas * TRIP.miles * TRIP.rate],
    ['Firewood', logs.cost],
    ['Water, power and waste', seats ? days * 20 : 0],
    ['Card and booking fees', guests * price * .02 + 20 * Math.ceil(weekends / 4)]
  ].filter(c => c[1] > 0);
  const running = costs.reduce((t, [, v]) => t + v, 0), spend = running + once, income = guests * cost, left = income - spend;
  // Cost share per guest that would break even, allowing for the card fee on it
  const need = guests ? cost - left / guests / .98 : null;
  return {places, guests, price, seats, saunas, takings: guests * price, trust: guests * trust, friends: guests * friends, costs, running, spend, income, left, budget: left + once, need, logs, team, weeks: weekends};
}

// ---- One profit and loss for every phase (Harry, 22 Dec 2026), with the same lines in the same order, so the three can be compared ----
// Direct costs come with each session. Overheads are paid to be open at all: organising, insurance, posters, power and water, and wear and tear.
// Set-up is what is paid once, before opening: kit, building, council fees and surveys. It only counts through its wear.
// The charities' ticket shares are promised on every ticket but are a choice about profit, not a cost of running, so they have their own line below operating profit.
// Memberships go straight to the Trust, so they aren't sales. `covers` is what has to be above zero for a phase to break even, and `repaid` how long its set-up takes to pay back.
const cost = (r, name) => r.costs.find(c => c[0] === name)?.[1] || 0, add = rows => rows.reduce((t, [, v]) => t + v, 0);
function statement({r, sales, scale = c => c, hire = 0, office, wearing, other = [], giving, sessions, ...more}) {
  const c = n => scale(cost(r, n), n), pay = cost(r, 'Paid staff'), organising = r.team.paid ? pay * r.team.organising / r.team.paid : 0;
  const direct = [['Sauna hire and delivery', hire], ['Paid hours, running sessions', pay - organising], ['Firewood', c('Firewood')], ['Cleaning and supplies', c('Cleaning and supplies')],
    ['Hot tub water and toilets', c('Hot tub water and toilets')], ['Card and booking fees', c('Card and booking fees')]];
  const overheads = [['Paid hours, organising', organising], ['Insurance, marketing, utilities', office], ['Wear, tear and repairs', wearing], ...other];
  const contribution = sales - add(direct), operating = contribution - add(overheads);
  return {sales, direct, contribution, overheads, operating, giving, left: operating - giving, guests: r.guests, sessions, ...more};
}
// The Pop-up: `items` is its set-up list and `kept` what Growth goes on using. A year's insurance and the posters are on that list because they are paid first, but they are
// overheads here, as in the other phases. Whatever Growth doesn't use is worn out by the end of the run. The hire is charged at the price for the run Harry plans,
// START.weekends long, so that the contribution doesn't depend on the number of weekends; the difference for another number is an overhead.
// The run is meant to pay for the whole set-up, so it only breaks even once it has (Harry, 24 Dec 2026).
const OFFICE = ['insurance', 'posters'], ONCE = ['permission', 'contingency'];
export function popupProfit(run, there, items, kept = 0) {
  const r = popup(run, 0, there), t = popup({...run, weekends: START.weekends}, 0, there), n = run.weekends / START.weekends, plan = x => cost(t, x) * n, of = f => sum(items.filter(f));
  const paid = of(i => OFFICE.includes(i.key)), covers = r.left - sum(items), shift = ['Sauna hire', 'Card and booking fees'].reduce((v, x) => v + cost(r, x) - plan(x), 0);
  return statement({r, sales: r.takings, scale: (v, x) => x === 'Card and booking fees' ? plan(x) : v, hire: plan('Sauna hire') + cost(r, 'Sauna delivery'), office: paid + cost(r, 'Water, power and waste'),
    wearing: Math.max(0, of(i => ![...OFFICE, ...ONCE].includes(i.key)) - kept), other: Math.abs(shift) > .005 ? [[`Hire price for ${run.weekends} weekend${run.weekends > 1 ? 's' : ''}, not ${START.weekends}`, shift]] : [],
    giving: r.trust + r.friends, sessions: run.weekends * DAYS * run.sessions, invest: sum(items) - paid, covers, repaid: covers < 0 || !r.guests ? null : Math.max(1, Math.ceil(sum(items) / r.left * run.weekends))});   // in weekends
}
export const yearProfit = r => statement({r, sales: r.sales - cost(r, 'VAT'), office: cost(r, 'Insurance, marketing, utilities'), wearing: r.bill, giving: r.fromTickets + r.friends, sessions: r.runs, invest: r.open, covers: r.left, repaid: r.payback});   // in years
// For each of these lines, the lowest share of places filled, in whole percent, from which it never falls short again, or null. `at(fill)` gives the statement.
// Passing the VAT line can tip a year back into a loss, so this goes down from full until a line falls short
export function evenAt(at, ...lines) {
  const from = lines.map(() => null); let left = lines.map((_, i) => i);
  for (let fill = 100; fill && left.length; fill--) { const x = at(fill); left = left.filter(i => x.guests && x[lines[i]] >= 0); for (const i of left) from[i] = fill; }
  return from;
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
  const fee = sum(items.filter(i => i.key === 'permission')), of = g => sum(items.filter(i => i.from === g && i.key !== 'permission')), hire = cost(r, 'Sauna hire'), staffing = cost(r, 'Paid staff');
  return flow(Array.from({length: FIRST + r.weeks}, (_, w) => {
    const day = new Date(Date.UTC(2027, 0, 4 + 7 * w)), name = day.toLocaleDateString('en-GB', {day: 'numeric', month: 'long', timeZone: 'UTC'}), open = w >= FIRST, n = r.weeks;
    return [name, [['Tickets', open ? r.takings / n : 0], ['Council planning fee', w === 2 ? -fee : 0], ['Set-up', -(w >= 4 && !open ? of('make') / 8 : 0) - (w >= 8 && !open ? (of('buy') + of('free')) / 4 : 0)], ['Sauna hire deposit', w === 4 ? -hire / 2 : 0], ['Sauna hire balance', w === FIRST - 1 ? -hire / 2 : 0],
      ['Paid staff', open ? -staffing / n : 0], ['Other running costs', open ? -(r.running - hire - staffing) / n : 0], ['To the two charities', open ? -(r.trust + r.friends) / n : 0]]];
  }));
}
// Growth and the Vision year by year, to two years past the payback. Each year pays the repairs and replacements that fall in it, not the even
// share set aside, so what is left once the set-up is paid back is the fund for later replacements. Memberships go straight to the Trust.
export function yearCash(r) {
  const years = r.payback === null ? 10 : Math.min(15, Math.max(6, Math.ceil(r.payback) + 2)), staffing = cost(r, 'Paid staff');
  return flow([['Set-up', [['Set-up', -r.open]]], ...r.worn.years.slice(0, years).map((y, i) => [`Year ${i + 1}`, [[r.pitch ? 'Tickets, tea and visiting saunas' : 'Tickets and food', r.sales], ['Paid staff', -staffing], ['Other running costs', -(r.spend - r.bill - staffing)],
    ['Repairs and replacements', -(y.repairs + y.replace)], ['Ticket share to the two charities', -(r.fromTickets + r.friends)], ['Profit to the Trust', -r.year(i + 1).profit]]])]);
}

// ---- Vision, and Growth on the way to it: one normal year, on fixed assumptions ----
export const SUN = {units: 3500, used: 60, price: 28, sold: 4};   // the shed's solar panels: units (kWh) made in a year, the percentage used here, and pence for a unit bought and sold
const SAVED = SUN.units * (SUN.used * SUN.price + (100 - SUN.used) * SUN.sold) / 1e4, CARE = {hottub: 2300, toilets: 1800};   // off the power bill, and for treating the tub's water and emptying the toilets, a year
const VISION = {
  weeks: 48, week: WEEK, saunas: 3, fill: 60, cost: 11, trust: 3, friends: 1,   // `saunas` of our own, with ten seats each
  members: 300, visits: 8, memberPrice: 8.5, membership: 5,   // each member's first booking is at the full price
  organising: 20, fixed: 14000, foodTakings: 110, foodCut: .12   // takings are for each session. The fixed costs and organising rose with the sessions, by a guess.
  // A trader runs the stand, pays their own person and pays us `foodCut` of what they take
  // One stand takes less than the two stalls did (£140), as there is one queue and one small kitchen: a guess
};

// ---- Growth: the same sums for the stage in between. One horse box sauna, a tea table, no members' ticket, hot tub or composting toilets yet ----
// The weeks, takings, organising and fixed costs are guesses.
// On Saturday and Sunday two more come too, for as many sessions as ours, with `seats` between them. Their owners bring, heat, staff and insure them, sell their own tickets at `rate` and pay
// us `cut` of that for the pitch. So they cost us nothing to run, and the only thing at risk is the income. They fill as well as our own sauna does.
const GROWTH = {
  weeks: 40, week: WEEK, saunas: 1, fill: 60, cost: 11, trust: 3, friends: 1,
  members: 0, visits: 1, memberPrice: 8.5, membership: 5,
  organising: 4, fixed: 6300, foodTakings: 30, foodCut: .12,
  visiting: {seats: 15, rate: 15, cut: .15}
};
export const YEARS = {growth: GROWTH, phase2: VISION};

// `change` puts other figures in place of the assumptions, `on(phase, key)` says how much of each item is there and `more` holds things added by hand (see items.js)
export function normalYear(phase, change = {}, on = standard, more = []) {
  const share = key => find(phase, key) ? on(phase, key) : 0;   // nothing for what this phase doesn't have
  const saunas = Math.round(YEARS[phase].saunas * share('saunas')), v = {...YEARS[phase], ...change, saunas, seats: 10 * saunas}, time = hours(v.week);
  const items = setup(phase, on, more).map(i => i.key === 'saunas' && YEARS[phase].saunas > 1 ? {...i, name: barrels(saunas)} : i), open = sum(items);
  const weeks = v.seats ? v.weeks : 0, runs = weeks * time.sessions, guests = runs * v.seats * v.fill / 100;   // with no sauna of our own there are no sessions, so no staff and no cafe either
  const cheap = Math.min(guests, v.members * (v.visits - 1)), full = guests - cheap, price = v.cost + v.trust + v.friends;
  const food = runs * v.foodTakings * v.foodCut * share('stalls'), tickets = full * price + cheap * v.memberPrice;
  const o = v.visiting, visitors = o ? v.weeks * hours(v.week.slice(-1)).sessions * o.seats * share('visitors') * v.fill / 100 : 0, pitch = o ? visitors * o.rate * o.cut : 0, sales = tickets + food + pitch;
  const worn = wear(phase, share, sum(more)), upkeep = CARE.hottub * share('hottub') + CARE.toilets * share('toilets'), saved = SAVED * share('solar');
  const logs = wood({days: weeks * time.days, open: weeks * time.open, heats: weeks * time.heats, gap: weeks * time.gap}, saunas, {fire: share('fire') > 0, tub: share('hottub'), snug: share('snug') > 0}), team = weeks ? staff(CREW * time.shifts, v.organising) : staff(0, 0);
  const vat = sales > VAT_AT ? sales * VAT : 0, costs = [
    ['VAT', vat],
    ['Paid staff', v.weeks * team.cost],
    ['Firewood', logs.cost],
    ['Insurance, marketing, utilities', v.fixed - saved],
    ['Hot tub water and toilets', upkeep],
    ['Depreciation', worn.wear],
    ['Repairs', worn.repairs],
    ['Cleaning and supplies', runs * v.seats / 7.5 * 3],
    ['Card and booking fees', tickets * .02 + 240]
  ].filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
  const spend = costs.reduce((t, [, c]) => t + c, 0), income = full * v.cost + cheap * v.memberPrice + food + pitch;
  const fromTickets = full * v.trust, fromMembers = v.members * v.membership * 12;
  // Harry's rule: the profit pays back the set-up first, then all of it goes to the Trust. Profit is after wear and tear is set aside.
  const left = income - spend, trust = fromTickets + fromMembers, payback = left > 0 ? open / left : null;
  const year = n => { const owed = Math.max(0, open - Math.max(0, left) * n), profit = Math.max(0, left * n - open) - Math.max(0, left * (n - 1) - open); return {year: n, owed, profit, trust: trust + profit}; };
  return {v, time, open, payback, year, trustAfter: trust + Math.max(0, left), runs, guests, price, sales, food, saved, visitors, pitch, trust, fromTickets, fromMembers,
    friends: full * v.friends, costs, spend, income, left, items, upkeep, worn, bill: worn.wear + worn.repairs, logs, team, weeks: v.weeks};
}
