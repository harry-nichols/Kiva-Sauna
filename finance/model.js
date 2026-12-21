// The sums behind the Finances panel. Nothing here touches the page, so tools/finance/check.mjs can test it.
// All money is in pounds. The ticket has three parts: one covers costs, one goes to Avon Wildlife Trust and one to the
// Friends of Old Sneed Park Nature Reserve. The two charity parts are passed on in full, whether or not costs are covered.

export const HOST = 14.10 * 1.15;        // real Living Wage, plus holiday pay and pension
export const ORGANISER = 20 * 1.15;
export const VAT_AT = 90000, VAT = 1 / 6; // 20% on top is one sixth of the price paid

// ---- Pop-up: a run of 1 to 6 weekends ----
export const TEN = 550;                                       // assumed hire of the ten-seater, one weekend
export const FIVE = Math.round(TEN * 195 / 245 / 10) * 10;    // scaled by published list prices, £195 and £245
const TRIP = 2 * 32 * .9;                                     // two trailers, about 32 road miles, 90p a mile
export const START = {weekends: 4, sessions: 6, fill: 60, cost: 10, trust: 3, friends: 2};
export const SEATS = 15;
export const discount = weekends => Math.min(.2, (weekends - 1) * .05);
export const ONCE = [['Shower and changing set-up', 800], ['Fire pit, seating, lights and signs', 700], ['Insurance', 400],
  ['Launch marketing', 300], ['First aid and fire safety kit', 150], ['Contingency', 250]];
const once = ONCE.reduce((t, [, v]) => t + v, 0);

export function popup({weekends, sessions, fill, cost, trust, friends}) {
  const places = weekends * 2 * sessions * SEATS, guests = places * fill / 100, price = cost + trust + friends;
  const costs = [
    ['Sauna hire', weekends * (TEN + FIVE) * (1 - discount(weekends))],
    ['Host’s wages', weekends * 2 * (sessions * 1.25 + 2.5) * HOST],
    ['Organising', weekends * 5 * ORGANISER],
    ['Cleaning and supplies', weekends * 2 * sessions * 2 * 3],
    ['Sauna delivery', weekends * TRIP],
    ['Extra firewood', weekends * 40],
    ['Water, power and waste', weekends * 40],
    ['Card and booking fees', guests * price * .02 + 20 * Math.ceil(weekends / 4)],
    ['One-off set-up', once]
  ];
  const spend = costs.reduce((t, [, v]) => t + v, 0), income = guests * cost, left = income - spend;
  // Cost share per guest that would break even, allowing for the card fee on it
  const need = guests ? cost - left / guests / .98 : null;
  // Weekend by weekend: the set-up is spent first, everything else evenly
  const cash = [-once]; for (let w = 1; w <= weekends; w++) cash.push(-once + (left + once) * w / weekends);
  return {places, guests, price, takings: guests * price, trust: guests * trust, friends: guests * friends, costs, spend, income, left, need, cash};
}

// ---- Vision: one normal year, on fixed assumptions ----
export const VISION = {
  weeks: 48, days: 4, sessions: 5, seats: 15, fill: 60, cost: 10, trust: 3, friends: 2,
  members: 150, visits: 8, memberPrice: 8.5, membership: 5,   // each member's first booking is at the full price
  hosts: 1, manager: 12, fixed: 11000, foodTakings: 400, foodCut: .12,
  setup: 62000, seatPrice: 21500 * 1.2 / 8, life: 10          // buying: an 8-seat trailer sauna at £21,500 plus VAT
};

export function vision(change = {}) {
  const v = {...VISION, ...change}, days = v.weeks * v.days, places = days * v.sessions * v.seats, guests = places * v.fill / 100;
  const cheap = Math.min(guests, v.members * (v.visits - 1)), full = guests - cheap, price = v.cost + v.trust + v.friends;
  const food = days * v.foodTakings * v.foodCut, tickets = full * price + cheap * v.memberPrice, sales = tickets + food;
  const saunas = v.seats * v.seatPrice;
  const costs = [
    ['Hosts’ wages', days * (v.sessions * 1.25 + 2.5) * v.hosts * HOST],
    ['VAT', sales > VAT_AT ? sales * VAT : 0],
    ['Organising', v.weeks * v.manager * ORGANISER],
    ['Firewood', days * v.seats / 7.5 * 20],
    ['Insurance, marketing, repairs', v.fixed],
    ['Wear on the saunas', saunas / v.life],
    ['Cleaning and supplies', days * v.sessions * Math.ceil(v.seats / 7.5) * 3],
    ['Card and booking fees', tickets * .02 + 240]
  ].filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
  const spend = costs.reduce((t, [, c]) => t + c, 0), income = full * v.cost + cheap * v.memberPrice + food;
  const fromTickets = full * v.trust, fromMembers = v.members * v.membership * 12;
  return {v, places, guests, full, cheap, price, sales, food, trust: fromTickets + fromMembers, fromTickets, fromMembers,
    friends: full * v.friends, costs, spend, income, left: income - spend, setup: v.setup, saunas};
}
