// The sums behind the Finances panel. Nothing here touches the page, so tools/finance/check.mjs can test it.
// All money is in pounds. The ticket has three parts: one covers costs, one goes to Avon Wildlife Trust and one to the
// Friends of Old Sneed Park Nature Reserve. The two charity parts are passed on in full, whether or not costs are covered.

// Running the site takes two people on every shift, plus organising. One paid person covers some of those hours and
// volunteers the rest. Volunteers also do the unskilled set-up work; trades that need a qualified person are costed.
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
export const WOOD = {warm: 1, stove: 5, fire: 3, tubHeat: 20, tubHold: 2,   // hours, then kg an hour (tubHeat is kg to heat it up)
  bag: 374, m3: 1.6, density: 350};                                          // a listed kiln-dried bulk bag, and kg in a cubic metre
export const PER_KG = WOOD.bag / (WOOD.m3 * WOOD.density);
const open = sessions => sessions * 1.25 - .25;                              // hour-long sessions, 15 minutes between them
export function wood(sessions, stoves, days, tub = false) {
  const burn = open(sessions) + WOOD.warm;
  const kg = days * (stoves * burn * WOOD.stove + open(sessions) * WOOD.fire + (tub ? WOOD.tubHeat + open(sessions) * WOOD.tubHold : 0));
  return {burn, stoveHours: burn * stoves * days, kg, cost: kg * PER_KG};
}

// ---- Pop-up: a run of 1 to 6 weekends ----
export const TEN = 550;                                       // assumed hire of the ten-seater, one weekend
export const FIVE = Math.round(TEN * 195 / 245 / 10) * 10;    // scaled by published list prices, £195 and £245
const TRIP = 2 * 32 * .9;                                     // two trailers, about 32 road miles, 90p a mile
export const START = {weekends: 4, sessions: 6, fill: 60, cost: 10, trust: 3, friends: 2, paid: 20};
export const SEATS = 15;
export const discount = weekends => Math.min(.2, (weekends - 1) * .05);
export const ONCE = [['Shower and changing materials', 600], ['Fire pit, seating, lights and signs', 600], ['Insurance', 400],
  ['Launch marketing', 300], ['First aid and fire safety kit', 150], ['Contingency', 200]];
const once = ONCE.reduce((t, [, v]) => t + v, 0);

export function popup({weekends, sessions, fill, cost, trust, friends, paid}) {
  const places = weekends * 2 * sessions * SEATS, guests = places * fill / 100, price = cost + trust + friends;
  const logs = wood(sessions, 2, weekends * 2), team = staff(sessions, 2, 5, paid);
  const costs = [
    ['Sauna hire', weekends * (TEN + FIVE) * (1 - discount(weekends))],
    ['Paid person', weekends * team.cost],
    ['Cleaning and supplies', weekends * 2 * sessions * 2 * 3],
    ['Sauna delivery', weekends * TRIP],
    ['Firewood', logs.cost],
    ['Water, power and waste', weekends * 40],
    ['Card and booking fees', guests * price * .02 + 20 * Math.ceil(weekends / 4)],
    ['One-off set-up', once]
  ].filter(c => c[1] > 0);
  const spend = costs.reduce((t, [, v]) => t + v, 0), income = guests * cost, left = income - spend;
  // Cost share per guest that would break even, allowing for the card fee on it
  const need = guests ? cost - left / guests / .98 : null;
  // Weekend by weekend: the set-up is spent first, everything else evenly
  const cash = [-once]; for (let w = 1; w <= weekends; w++) cash.push(-once + (left + once) * w / weekends);
  return {places, guests, price, takings: guests * price, trust: guests * trust, friends: guests * friends, costs, spend, income, left, need, cash, logs, team, weeks: weekends};
}

// ---- Vision: one normal year, on fixed assumptions ----
// Set-up, item by item. No quotes yet: the listed prices some start from are in the panel's notes.
export const SAUNAS = [['Three 10-seat barrel saunas, with stoves', 33000]];
export const KIT = [
  ['The Snug, a 6 × 3.6 m warm cabin with stove', 11000], ['Twin composting toilets', 9500], ['Double willow wall with soil', 7000],
  ['Two timber food stalls with turf roofs', 5500], ['Wood-fired hot tub for 5', 4500], ['Three plunge baths', 1500],
  ['Showers, water, power and drainage, fitted', 12000], ['Check-in, tea area and changing booths', 4500],
  ['Seating, fire pit and lights', 6000], ['Parking and paths', 6000], ['Planning, ecology and design', 7500]
];
const total = list => list.reduce((t, [, v]) => t + v, 0), CONTINGENCY = Math.round(total(KIT) * .1 / 500) * 500;
KIT.push(['Contingency', CONTINGENCY]);

export const VISION = {
  weeks: 48, days: 4, sessions: 5, seats: 30, fill: 60, cost: 10, trust: 3, friends: 2,
  members: 300, visits: 8, memberPrice: 8.5, membership: 5,   // each member's first booking is at the full price
  organising: 16, paid: 35, fixed: 14000, foodTakings: 700, foodCut: .12,
  stoves: 3,
  upkeep: 2500,                                               // hot tub water treatment and emptying the toilets, a year
  life: 10                                                    // years before the saunas and hot tub need replacing
};

export function vision(change = {}) {
  const v = {...VISION, ...change}, days = v.weeks * v.days, places = days * v.sessions * v.seats, guests = places * v.fill / 100;
  const cheap = Math.min(guests, v.members * (v.visits - 1)), full = guests - cheap, price = v.cost + v.trust + v.friends;
  const food = days * v.foodTakings * v.foodCut, tickets = full * price + cheap * v.memberPrice, sales = tickets + food;
  const saunas = total(SAUNAS), tub = KIT.find(k => k[0].includes('hot tub'))[1];
  const logs = wood(v.sessions, v.stoves, days, true), team = staff(v.sessions, v.days, v.organising, v.paid);
  const costs = [
    ['VAT', sales > VAT_AT ? sales * VAT : 0],
    ['Paid person', v.weeks * team.cost],
    ['Firewood', logs.cost],
    ['Insurance, marketing, repairs', v.fixed],
    ['Hot tub water and toilets', v.upkeep],
    ['Wear on saunas and hot tub', (saunas + tub) / v.life],
    ['Cleaning and supplies', days * v.sessions * v.seats / 7.5 * 3],
    ['Card and booking fees', tickets * .02 + 240]
  ].filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
  const spend = costs.reduce((t, [, c]) => t + c, 0), income = full * v.cost + cheap * v.memberPrice + food;
  const fromTickets = full * v.trust, fromMembers = v.members * v.membership * 12;
  return {v, places, guests, full, cheap, price, sales, food, trust: fromTickets + fromMembers, fromTickets, fromMembers,
    friends: full * v.friends, costs, spend, income, left: income - spend, setup: total(KIT), saunas, wear: (saunas + tub) / v.life, logs, team, weeks: v.weeks};
}
