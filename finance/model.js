// The sums behind the Finances panel. Nothing here touches the page, so tools/finance/check.mjs can test it.
// All money is in pounds. The ticket has three parts: one covers costs, one goes to Avon Wildlife Trust and one to the
// Friends of Old Sneed Park Nature Reserve. The two charity parts are passed on in full, whether or not costs are covered.

import {POPUP_BASIC, SPARE, VISION_ITEMS, SAUNAS, sum} from './items.js?v=13';
import {wear} from './wear.js?v=5';

// The Vision takes two people on every shift, plus organising. One paid person covers some of those hours and volunteers the
// rest. The Pop-up has one paid person at every session. Its volunteers only build, maintain and improve the site.
export const CREW = 2, RATE = 14.10, FULL_TIME = 37.5;   // people on a shift, the real Living Wage, hours a week
const shift = sessions => sessions * 1.25 + 2.5;         // hours: a session and changeover each, plus lighting up and closing
// What an employer pays for one person's hours in a week (2026-27 weekly thresholds): holiday pay, National Insurance, pension
export function wage(hours) {
  const gross = hours * RATE * 1.1207, ni = Math.max(0, gross - 96) * .15, pension = gross > 192 ? (Math.min(gross, 967) - 120) * .03 : 0;
  return gross + ni + pension;
}
// How a week's (or weekend's) hours split. One person can't be on a shift twice, so that caps the paid hours too.
export function staff(sessions, days, organising, paid) {
  const total = days * shift(sessions) * CREW + organising, most = Math.floor(Math.min(FULL_TIME, days * shift(sessions) + organising) * 2) / 2;
  const hours = Math.min(paid, most);
  return {total, most, paid: hours, volunteer: total - hours, cost: wage(hours)};
}
export const VAT_AT = 90000, VAT = 1 / 6; // 20% on top is one sixth of the price paid

// Firewood, all bought. Stoves burn from an hour before the first session to the end of the last; the fire pit only while open.
export const WOOD = {warm: 1, stove: 5, fire: 3, tubHeat: 20, tubHold: 2, snug: 1,   // hours, then kg an hour (tubHeat is kg to heat it up; the Snug's small stove burns 2, half the year)
  bag: 374, m3: 1.6, density: 350};                                          // a listed kiln-dried bulk bag, and kg in a cubic metre
export const PER_KG = WOOD.bag / (WOOD.m3 * WOOD.density);
const open = sessions => sessions * 1.25 - .25;                              // hour-long sessions, 15 minutes between them
export function wood(sessions, stoves, days, vision = false) {
  const burn = open(sessions) + WOOD.warm;
  const kg = days * (stoves * burn * WOOD.stove + open(sessions) * WOOD.fire + (vision ? WOOD.tubHeat + open(sessions) * (WOOD.tubHold + WOOD.snug) : 0));
  return {burn, stoveHours: burn * stoves * days, kg, cost: kg * PER_KG};
}

// ---- Pop-up: a run of 1 to 6 weekends ----
export const TEN = 550;                                       // assumed hire of the ten-seater, one weekend
export const FIVE = Math.round(TEN * 195 / 245 / 10) * 10;    // scaled by published list prices, £195 and £245
const TRIP = 32 * .9;                                         // one trailer, about 32 road miles, 90p a mile
export const DAY = .56;                                       // one day's hire as a share of a weekend's, from one published price list
export const HOST = 15;                                       // an hour, for a self-employed sauna host sent by the hire company
export const OPERATOR = 9.5;                                  // what a visiting sauna operator would keep of each ticket
// Ways to get the saunas. A day price only applies when the run opens one day a weekend
export const WAYS = {
  both: {name: 'Hire both, weekend price', hire: TEN + FIVE, saunas: 2, seats: 15},
  staffed: {name: 'Hire both, with the supplier’s staff', hire: TEN + FIVE, saunas: 2, seats: 15, host: true},
  bothday: {name: 'Hire both, one-day price', hire: TEN + FIVE, saunas: 2, seats: 15, day: true},
  ten: {name: 'Hire the ten-seater, weekend price', hire: TEN, saunas: 1, seats: 10},
  tenday: {name: 'Hire the ten-seater, one-day price', hire: TEN, saunas: 1, seats: 10, day: true},
  operator: {name: 'A sauna operator, for a share', hire: 0, saunas: 0, seats: 15}   // brings, heats and staffs its own
};
export const START = {weekends: 4, days: 2, sessions: 6, fill: 60, cost: 11, trust: 3, friends: 1, way: 'both'};
export const discount = weekends => Math.min(.2, (weekends - 1) * .05);
export const FULL_SETUP = sum(POPUP_BASIC) * (1 + SPARE);   // buying the whole list

// `once` is what is spent on set-up. `budget` is the most it could be without the run losing money, so it doesn't depend on `once`.

export function popup({weekends, days, sessions, fill, cost, trust, friends, way}, once = FULL_SETUP) {
  const {hire, saunas, seats, day, host} = WAYS[way], open = weekends * days, places = open * sessions * seats, guests = places * fill / 100, price = cost + trust + friends;
  const logs = wood(sessions, saunas, open), hours = saunas ? days * shift(sessions) : 0, team = {paid: host ? 0 : hours, cost: host ? 0 : wage(hours), host: host ? hours : 0};
  const costs = [
    ['Sauna hire', weekends * hire * (day && days === 1 ? DAY : 1) * (1 - discount(weekends))],
    ['Sauna operator’s share', saunas ? 0 : guests * OPERATOR],
    ['Paid person', weekends * team.cost],
    ['Supplier’s host', weekends * team.host * HOST],
    ['Cleaning and supplies', open * sessions * saunas * 3],
    ['Sauna delivery', weekends * saunas * TRIP],
    ['Firewood', logs.cost],
    ['Water, power and waste', open * 20],
    ['Card and booking fees', guests * price * .02 + 20 * Math.ceil(weekends / 4)],
    ['One-off set-up', once]
  ].filter(c => c[1] > 0);
  const spend = costs.reduce((t, [, v]) => t + v, 0), income = guests * cost, left = income - spend;
  // Cost share per guest that would break even, allowing for the card fee on it
  const need = guests ? cost - left / guests / .98 : null;
  // Weekend by weekend: the set-up is spent first, everything else evenly
  const cash = [-once]; for (let w = 1; w <= weekends; w++) cash.push(-once + (left + once) * w / weekends);
  return {places, guests, price, takings: guests * price, trust: guests * trust, friends: guests * friends, costs, spend, income, left, budget: left + once, need, cash, logs, team, weeks: weekends};
}

// What the set-up budget buys. `picks` holds the choices made by hand: buy, give (donated), fund or skip. Everything else is bought in
// list order while the money lasts, and asked for when it runs out. Nothing optional is bought while an essential is still unpaid for.
export function setupPlan(budget, picks = {}) {
  const rows = POPUP_BASIC.map(([name, cost, , , key, must, ask]) => ({name, cost, key, must, ask, own: key in picks, state: picks[key]}));
  let bought = rows.reduce((t, r) => t + (r.state === 'buy' ? r.cost : 0), 0), waiting = false;
  for (const must of [true, false]) for (const r of rows) if (r.must === must && !r.own) {
    const fits = (must || !waiting) && (bought + r.cost) * (1 + SPARE) <= budget + 1e-6;
    r.state = fits ? 'buy' : r.ask;
    if (fits) bought += r.cost; else if (must) waiting = true;
  }
  const of = s => rows.filter(r => r.state === s), total = s => of(s).reduce((t, r) => t + r.cost, 0), spend = bought * (1 + SPARE);
  return {rows, bought, spare: spend - bought, spend, left: budget - spend, give: total('give'), fund: total('fund'), gives: of('give'), funds: of('fund')};
}

// ---- Vision: one normal year, on fixed assumptions ----
export const VISION = {
  weeks: 48, days: 4, sessions: 5, seats: 30, fill: 60, cost: 11, trust: 3, friends: 1,
  members: 300, visits: 8, memberPrice: 8.5, membership: 5,   // each member's first booking is at the full price
  organising: 16, paid: 35, fixed: 11000, foodTakings: 700, foodCut: .12,
  stoves: 3,
  upkeep: 2500                                                // hot tub water treatment and emptying the toilets, a year
};

export function vision(change = {}) {
  const v = {...VISION, ...change}, days = v.weeks * v.days, places = days * v.sessions * v.seats, guests = places * v.fill / 100;
  const cheap = Math.min(guests, v.members * (v.visits - 1)), full = guests - cheap, price = v.cost + v.trust + v.friends;
  const food = days * v.foodTakings * v.foodCut, tickets = full * price + cheap * v.memberPrice, sales = tickets + food;
  const saunas = sum(SAUNAS), worn = wear();
  const logs = wood(v.sessions, v.stoves, days, true), team = staff(v.sessions, v.days, v.organising, v.paid);
  const costs = [
    ['VAT', sales > VAT_AT ? sales * VAT : 0],
    ['Paid person', v.weeks * team.cost],
    ['Firewood', logs.cost],
    ['Insurance, marketing, utilities', v.fixed],
    ['Hot tub water and toilets', v.upkeep],
    ['Depreciation', worn.wear],
    ['Repairs', worn.repairs],
    ['Cleaning and supplies', days * v.sessions * v.seats / 7.5 * 3],
    ['Card and booking fees', tickets * .02 + 240]
  ].filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
  const spend = costs.reduce((t, [, c]) => t + c, 0), income = full * v.cost + cheap * v.memberPrice + food;
  const fromTickets = full * v.trust, fromMembers = v.members * v.membership * 12;
  // One average session: the year's figures shared equally over the sessions run
  const runs = days * v.sessions, session = {runs, guests: guests / runs, income: income / runs, costs: costs.map(([n, c]) => [n, c / runs]), spend: spend / runs, left: (income - spend) / runs};
  // Harry's rule: the profit pays back the set-up first, then all of it goes to the Trust. Profit is after wear and tear is set aside.
  const left = income - spend, trust = fromTickets + fromMembers, open = sum(VISION_ITEMS) + saunas, payback = left > 0 ? open / left : null;
  const year = n => { const owed = Math.max(0, open - Math.max(0, left) * n), profit = Math.max(0, left * n - open) - Math.max(0, left * (n - 1) - open); return {year: n, owed, profit, trust: trust + profit}; };
  return {v, open, payback, year, trustAfter: trust + Math.max(0, left), session, places, guests, full, cheap, price, sales, food, trust, fromTickets, fromMembers,
    friends: full * v.friends, costs, spend, income, left, setup: sum(VISION_ITEMS), saunas, worn, bill: worn.wear + worn.repairs, logs, team, weeks: v.weeks};
}
