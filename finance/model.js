// The sums behind the Finances panel. Nothing here touches the page, so tools/finance/check.mjs can test it.
// All money is in pounds. Prices are what a guest pays, so VAT comes out of them once sales pass the threshold.

const WEEKS = 52 / 12, HOUR = 14.10, ONCOST = 1.15, MANAGER = 20;   // real Living Wage; holiday pay and pension; organiser
export const VAT_AT = 90000, VAT = 1 / 6;                             // 20% on top is one sixth of the price paid
export const SEAT_PRICE = 21500 * 1.2 / 8;                            // buying: an 8-seat trailer sauna at £21,500 plus VAT
const LIFE = 10;                                                      // years a bought sauna is written off over
// October to September. Averages 1: busier in winter, quieter in summer. No published UK monthly figures were found.
export const SEASON = [1.1, 1.15, 1.1, 1.2, 1.15, 1.1, 1, .9, .8, .75, .75, 1];
export const MONTHS = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
const RAMP = [.6, .75, .9];                                           // first three months, while people find out about it

const both = {days: 4, sessions: 5, extras: 1.5, share: 100, buy: false};
const p1 = {...both, seats: 15, weeks: 44, manager: 5, fixed: 6500, food: 0, cut: 0};
const p2 = {...both, seats: 25, weeks: 48, manager: 12, fixed: 11000};
export const CASES = {
  phase1: {
    cautious: {...p1, price: 12, fill: 25, staff: 1, hire: 600, setup: 26000},
    middle: {...p1, price: 15, fill: 35, staff: 1, hire: 440, setup: 20000},
    strong: {...p1, price: 18, fill: 50, staff: 1.5, hire: 330, setup: 17000}
  },
  phase2: {
    cautious: {...p2, price: 15, fill: 30, staff: 1.5, hire: 935, food: 200, cut: 10, setup: 78000},
    middle: {...p2, price: 18, fill: 40, staff: 2, hire: 685, food: 400, cut: 12, setup: 62000},
    strong: {...p2, price: 20, fill: 50, staff: 2.5, hire: 515, food: 900, cut: 15, setup: 53000}
  }
};

// What the middle setup figure is made of. The other cases scale it.
export const SETUP = {
  phase1: [['Two plunge tubs, steps and covers', 1500], ['Hot and cold showers, water and drainage', 4500], ['Power and lighting', 2500],
    ['Changing area, check-in desk and tea point', 2500], ['Fire pit, seating, woodchip and signs', 2500],
    ['Planning advice, application and ecology check', 3500], ['Delivery, launch and safety kit', 1000], ['Contingency', 2000]],
  phase2: [['Everything in the pop-up', 20000], ['Seating, decking and shelter for the food area', 11000], ['Power and water for the food trailers', 6000],
    ['Double willow wall packed with soil', 9000], ['Parking and paths', 6000], ['Further planning and ecology work', 4000], ['Contingency', 6000]]
};
const buying = i => i.buy ? i.seats * SEAT_PRICE : 0;
export const investment = i => i.setup + buying(i);

const taxOn = p => p <= 0 ? 0 : p <= 50000 ? p * .19 : 9500 + (Math.min(p, 250000) - 50000) * .265 + Math.max(0, p - 250000) * .25;

// One year, month by month. first = the opening year, with the slow start.
export function year(i, first = false) {
  const perDay = i.seats * i.sessions, wood = i.seats / 7.5 * 20, hours = i.sessions * 1.25 + 2.5;
  const months = SEASON.map((s, m) => {
    const weeks = Math.max(0, Math.min(WEEKS, i.weeks - m * WEEKS)), days = weeks * i.days;
    const guests = days * perDay * Math.min(.95, i.fill / 100 * s * (first ? RAMP[m] ?? 1 : 1));
    return {
      weeks, guests, tickets: guests * i.price, extras: guests * i.extras, food: days * i.food * i.cut / 100,
      costs: {
        staff: days * hours * i.staff * HOUR * ONCOST, manager: weeks * i.manager * MANAGER * ONCOST,
        hire: i.buy ? 0 : weeks * i.hire, fuel: days * wood, supplies: days * i.sessions * 6 + guests * i.extras * .4,
        fixed: i.fixed * weeks / i.weeks
      }
    };
  });
  const sum = f => months.reduce((t, m) => t + f(m), 0);
  const tickets = sum(m => m.tickets), extras = sum(m => m.extras), food = sum(m => m.food), sales = tickets + extras + food;
  const vat = sales > VAT_AT;
  for (const m of months) {
    const s = m.tickets + m.extras + m.food;
    Object.assign(m.costs, {fees: (m.tickets + m.extras) * .02 + m.weeks / WEEKS * 20, vat: vat ? s * VAT : 0});
    m.sales = s; m.out = Object.values(m.costs).reduce((a, b) => a + b, 0); m.net = s - m.out;
  }
  const costs = {}; for (const k in months[0].costs) costs[k] = sum(m => m.costs[k]);
  const cash = sales - Object.values(costs).reduce((a, b) => a + b, 0);
  if (i.buy) costs.wear = buying(i) / LIFE;
  const profit = cash - (costs.wear || 0), donated = Math.max(0, profit) * i.share / 100;
  return {months, guests: sum(m => m.guests), places: sum(m => m.weeks) * i.days * perDay, tickets, extras, food, sales, vat, costs, cash, profit,
    trust: donated, tax: taxOn(profit - donated)};
}

// Three years of running cash, starting from the setup cost, before anything is given away
export function run(i) {
  const spend = investment(i), one = year(i, true), steady = year(i), line = [-spend];
  for (const y of [one, steady, steady]) for (const m of y.months) line.push(line[line.length - 1] + m.net);
  // Paid back from the month after which the total never dips below zero again, so a good winter alone doesn't count
  const behind = line.findLastIndex(v => v < 0), paid = behind < 36 ? behind + 1 : null;
  // Once the setup cost is earned back, what is left can go to the Trust
  return {spend, one, steady, line, paid, trust3: Math.max(0, line[36]) * i.share / 100};
}

// Lowest fill, in whole percent, at which a normal year covers its costs
export function breakEven(i) {
  for (let f = 1; f <= 95; f++) if (year({...i, fill: f}).profit >= 0) return f;
  return null;
}
