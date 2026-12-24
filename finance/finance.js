// The Finances button and its panel, which sits beside the map. The sums are in model.js; finance.css uses the colours from ui.css.
import {START, DAYS, TEN, FIVE, RATE, FULL_TIME, ORGANISING, WOOD, PER_KG, discount, popup, popupItems, popupCash, popupProfit, yearProfit, evenAt, marginOf, vision, growth, yearCash, times} from './model.js?v=53';
import {POPUP_ITEMS, GROUP_NAMES, group, FREE, GROWTH_ITEMS, reused, kept, sum} from './items.js?v=33';
import {GRANTS} from '../plan/permissions.js?v=6';
import * as features from '../features/features.js?v=25';
import {read as stored, write as store, onOtherTab} from '../store.js?v=1';

const $ = id => document.getElementById(id);
const round = n => Math.abs(n) >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10;   // estimates, so no false precision
const gbp = n => { const r = round(n); return (r < 0 ? '−£' : '£') + Math.abs(r).toLocaleString('en-GB'); };
const percent = m => { const r = Math.round(m * 100); return m === null ? '–' : (r < 0 ? '−' : '') + Math.abs(r) + '%'; };   // a margin, to the nearest whole percent
const pence = n => '£' + (Number.isInteger(n) ? n : n.toFixed(2));
const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const WAGE = link('real Living Wage', 'https://www.livingwage.org.uk/calculating-real-living-wage-london-and-rest-uk-2026');
const TYPICAL = link('about a third', 'https://bookasession.org/guides/how-saunas-run-2026');

const FIRE = (l, days, tub, stoves = 3) => [
  `Firewood: each sauna stove burns ${Math.round(l.burn * 100) / 100} hours a day${tub === null ? '' : ' on average'}, counting an hour to warm up${tub === null ? '' : ' before each morning and each evening'}. ${['No stoves', 'One stove', 'Two stoves', 'Three stoves'][stoves] || stoves + ' stoves'} over ${days} days is ${Math.round(l.stoveHours).toLocaleString('en-GB')} stove hours.`,
  `Each stove uses about ${WOOD.stove} kg an hour, worked out from ${link('one supplier’s guide', 'https://www.scandinaviansauna.dk/faq/wood-burner-oven')} and ${link('Finnish figures', 'https://www.homesaunatips.com/wood-saunas/')}. The fire pit is put at ${WOOD.fire} kg an hour while open${tub ? `, and the hot tub at ${WOOD.tubHeat} kg to heat (${link('one maker says 15 to 30', 'https://www.skargards.com/uk/customer-service/faq/usage/how-much-wood-do-i-need/')}) plus ${WOOD.tubHold} kg an hour. The Snug’s small stove averages ${WOOD.snug} kg an hour over the year` : ''}.`,
  `That is about ${l.kg >= 5000 ? `${Math.round(l.kg / 1000)} tonnes` : `${(Math.round(l.kg / 10) * 10).toLocaleString('en-GB')} kg`} of kiln-dried logs, or ${Math.round(l.kg / WOOD.density * 10) / 10} m³, at ${Math.round(PER_KG * 100)}p a kg. That is ${link(`£${WOOD.bag} for a ${WOOD.m3} m³ bag`, 'https://firewoodfund.co.uk/kiln-dried-logs-sale-bristol/')}, delivered to Bristol.`
];

// Where the listed prices in items.js come from, checked in December 2026
const LISTED = [link('Adirondack chair, £70', 'https://www.thompson-morgan.com/p/wooden-adirondack-chair/d8637TM'), link('25 m of festoon lights, £268', 'https://lights4fun.co.uk/products/ultimate-connect-25m-50-warm-white-festoon-lights-black-cable'),
  link('fire bowl, £425', 'https://www.blackcountrymetalworks.co.uk/classic-steel-fire-pit-80cm.htm'), link('gas shower heater, £218', 'https://ukcampingandleisure.co.uk/products/kampa-geyser-lpg-gas-hot-water-system-water-heater-shower-1'),
  link('10-litre urn, £102', 'https://www.nextdaycatering.co.uk/product/72344/buffalo-manual-fill-water-boiler-10ltr'), link('pallet sofa cushions, £50 a set', 'https://opalretail.co.uk/products/light-grey-pallet-cushion-set-garden-seating-comfort-outsunny'),
  link('cotton robe, £12', 'https://www.absolutehometextiles.co.uk/100-cotton-value-range-kimono-bathrobes/'), link('bike stand, £50', 'https://cyclehoop.com/product/sheffield-stand/')].join('; ');
const TAGS = 'Items marked “from a listed price” start from a price on a UK shop’s site, with a guess on top for fixings or delivery. The rest are guesses. None is a quote.';

const TEAM = `Paid staff earn the ${WAGE} of £${RATE.toFixed(2)} an hour, plus 12.07% holiday pay, 3% pension and ${link('employer National Insurance', 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027')}, worked out as if nobody works more than ${FULL_TIME} hours a week. Sharing the hours between more people would lower the National Insurance. ${link('Employment Allowance', 'https://www.gov.uk/claim-employment-allowance')} could cancel the National Insurance.`;

// Harry's rule: nothing depends on an unpaid hour
const EXTRA = 'If one of us or a volunteer joins a session, that is extra help. It isn’t needed, and it doesn’t lower the cost. Volunteers build and look after the site.';

// Growth and the Vision run mornings and evenings with a break between
const ROTA = `The stoves go out in the break and are lit again, and nobody is paid for it, because different people work mornings and evenings. Staff finish about 10:15 pm, so whoever closes can’t open the next morning: the law gives most workers ${link('11 hours’ rest between working days', 'https://www.gov.uk/rest-breaks-work')}.`;

const WEAR_NOTES = [
  `Depreciation spreads the cost of each thing evenly over the years it lasts, in today’s prices. Repairs start small and build up as things age. The lives start from published figures where there are some, but the repair costs are guesses. Things that were donated at first are replaced at full price.`,
  `Barrel saunas last ${link('10 to 20 years', 'https://sweatdecks.com/blogs/sauna-blog/how-long-does-sauna-last')}, so about 10 new on a public site this busy. Second-hand ones are taken to be about 4 years old, leaving 6, and to need twice the repairs. The barrels need oiling ${link('once or twice a year', 'https://www.oceanic-saunas.co.uk/knowledge-hub/sauna-living-advice/how-long-do-timber-saunas-last-in-british-weather')}.`,
  `Sauna stoves are listed at ${link('15 to 25 years', 'https://teloswellness.co.uk/blogs/journal/sauna-heater-guide')}, which we take to mean home use. These burn about 2,600 hours a year, perhaps eight times as much, so 3 years is assumed. Three new stoves and flues are put at £4,500 of the £24,000. Stones need changing ${link('at least once a year', 'https://huum.eu/education/how-frequently-should-sauna-rocks-be-replaced')}.`,
  `A wood-fired hot tub lasts ${link('10 to 20 years', 'https://baltresto.com/blog/how-long-does-a-wood-fired-hot-tub-last-maintenance-care-guide')} and willow hurdles ${link('5 to 7', 'https://wovenwood.co.uk/collections/willow-fencing')}. We use 8 and 6. Things guests use every session, such as showers and benches, were given shorter lives for a week of 36 sessions.`,
  'Volunteers do the repairs and general rebuilding, so those count materials only. The shed’s own roof, walls and veranda aren’t included, because who looks after them isn’t settled.',
  'An earlier version had £14,000 for insurance, marketing, utilities and repairs together. Repairs are now counted separately, leaving £11,000 for the rest. It went up to £14,000 with the longer week, for more water, power and insurance. Both are guesses.'
];

// key, label, min, max, step, how to show it
const RUN = [['weekends', 'Weekends', 1, 6, 1, v => v], ['sessions', 'Sessions each open day', 2, 8, 1, v => v], ['fill', 'Places filled', 0, 100, 1, v => v + '%']];
const PRICE = [['cost', 'To cover costs', 0, 30, .5, pence], ['trust', 'To Avon Wildlife Trust', 0, 15, .5, pence], ['friends', 'To Old Sneed Park', 0, 15, .5, pence]];
const slider = ([k, label, min, max, step]) => `<div class="fin-in"><label for="fin-${k}">${label}</label><output for="fin-${k}"></output>
  <input type="range" id="fin-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}"></div>`;

// The parts of the panel, in order: id, title, whether it starts open, and what is in it when that isn't redrawn. Each one collapses, and shows its main figure beside the title
const PARTS = [
  ['run', 'Weekends, guests and ticket', true, `${RUN.map(slider).join('')}<p class="fin-note" id="finguests"></p>${PRICE.map(slider).join('')}`],
  ['margin', 'Profit and loss, all phases', true], ['cash', 'Cashflow', true], ['setup', 'Set-up costs', false], ['grants', 'Grants to try for', false], ['costs', 'Running costs', false],
  ['crew', 'Paid staff', false, '<div id="fincrew"></div>'],
  ['year', 'A normal year', false], ['pay', 'Paying back the set-up', false], ['wear', 'Wear and tear', false], ['notes', 'What is assumed', false, '<ul id="finnotes"></ul>']
];

// The sums below follow the Features list: what is switched off there costs nothing here, and the other way round
const has = (phase, id) => features.isOn(phase, id), P1 = id => features.share('phase1', id);
// Things added by hand that have a price, as rows like those in items.js
const mine = phase => features.added(phase).filter(a => a.on && a.cost);
const minePop = () => mine('phase1').map(a => [`Added by you: ${a.name}${a.count > 1 ? `, ${a.count} of them` : ''}`, a.cost, 'Priced as in another phase', false, a.id]);
const mineYear = p => mine(p).map(a => [`Added by you: ${a.name}${a.count > 1 ? `, ${a.count} of them` : ''}`, a.cost, 'Priced as in another phase', false, 0, a.id]);
// Growth and the Vision are both worked out for a normal year
const YEARS = {growth: growth, phase2: vision};
const yearIn = (p, change) => YEARS[p](change, id => features.share(p, id), mineYear(p));

export function initFinance() {
  const btn = $('financebtn'), panel = document.createElement('section');
  panel.id = 'finance'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Finances');
  const run = {...START};
  let phase = 'phase1';
  const year = change => yearIn(phase, change);
  // Only sliders that were moved are saved, so the others follow the starting figures when those are updated. Switches moved in the Features list are saved here too
  const KEY = 'sauna-site-finance-v1';
  function tidy(d) {   // any saved version, as get() would give it
    const out = {};
    for (const [k, , min, max] of [...RUN, ...PRICE]) { const v = d?.[k]; if (typeof v === 'number' && isFinite(v) && Math.min(max, Math.max(min, v)) !== START[k]) out[k] = Math.min(max, Math.max(min, v)); }
    // `people` in older saves was the Vision's paid staff. All the hours are paid now, so it is ignored
    // Older saves kept items left out of the Pop-up in `setup`. Their other choices, and their ways of hiring the saunas, are gone
    const pop = {...d?.features?.phase1};
    for (const i of POPUP_ITEMS) if (d?.setup?.[i[4]] === 'skip' && !i[7]) pop[i[4]] = false;
    const on = features.tidy({...d?.features, phase1: pop}); if (Object.keys(on).length) out.features = on;
    return out;
  }
  const get = () => tidy({...run, features: features.get()});
  function set(d) { const {features: on, ...moved} = tidy(d); Object.assign(run, START, moved); features.load(on); }
  let held = '';   // what this browser holds, so that only a real change is saved
  const save = () => { const now = JSON.stringify(get()); if (now === held) return; held = now; store(KEY, get()); dispatchEvent(new Event('kiva-change')); };
  set(stored(KEY)); held = JSON.stringify(get());

  panel.innerHTML = `<div class="fin-head"><h2>Finances</h2>
     <div class="seg" role="group" aria-label="Phase"><button data-fp="phase1">Pop-up</button><button data-fp="growth">Growth</button><button data-fp="phase2">Vision</button></div>
     <button class="ghost icon" id="finx" aria-label="Close finances"><svg><use href="#i-x"/></svg></button></div>
    <div class="fin-raised" aria-live="polite"><div class="lead"><span>Contribution margin</span><strong id="finmargin"></strong><p id="finmarginnote"></p></div>
     <div class="each"><div><span>Operating margin</span><b id="finop"></b></div><div><span>After charities</span><b id="finafter"></b></div><div><span>Breaks even at</span><b id="fineven"></b></div></div>
     <div class="trust"><span id="fintrustname"></span><b id="fintrust"></b></div><div><span>For Old Sneed Park</span><b id="finfriends"></b></div><div><span id="finleftname"></span><b id="finleft"></b></div></div>
    <div class="fin-body">
     <p class="fin-warn">Estimate only. Nothing is agreed with either charity or with a sauna supplier.</p>
     ${PARTS.map(([id, title, open, body]) => `<details id="fin-${id}"${open ? ' open' : ''}><summary><span>${title}</span><output></output></summary>${body || '<div class="fin-in-part"></div>'}</details>`).join('')}
    </div>`;
  document.body.append(panel);
  const q = s => panel.querySelector(s);
  const table = rows => `<table><tbody>${rows.map(([n, v, c]) => `<tr${c ? ` class="${c}"` : ''}><th scope="row">${n}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;

  // Fill one part, and set the figure beside its title
  const fill = (id, html) => { q(`#fin-${id} .fin-in-part`).innerHTML = html; }, figure = (id, text, short) => { const o = q(`#fin-${id}>summary output`); o.textContent = text; o.className = short ? 'short' : ''; };

  function cover(r, name, text) {
    const max = Math.max(r.income, r.spend, 1), bar = (n, v, c) => `<div class="fin-bar ${c}"><span>${n}</span><b>${gbp(v)}</b><i><em style="width:${v / max * 100}%"></em></i></div>`;
    return `<div class="fin-cover">${bar(name, r.income, '')}${bar('Costs', r.spend, 'out')}<p class="${r.left < 0 ? 'short' : ''}">${text}</p></div>`;
  }

  // Every item that is switched on, in three groups by how we assume it is come by
  function drawSetup(list, note) {
    const shown = new Set([...panel.querySelectorAll('#fin-setup [data-group][open]')].map(d => d.dataset.group));   // stay open when the figures change
    const INFO = {free: 'We pay only for collecting and finishing these.', make: 'Volunteers build these, so this is materials only.', buy: 'New, second hand or done by a tradesperson.'};
    fill('setup', Object.entries(GROUP_NAMES).map(([g, name]) => { const rows = list.filter(i => group(i) === g).sort((a, b) => !!b[2] - !!a[2] || b[1] - a[1]);
      return rows.length ? `<details class="fin-sub" data-group="${g}"${shown.has(g) ? ' open' : ''}><summary><span>${name}</span><output>${gbp(sum(rows))}</output></summary><p class="fin-note">${INFO[g]}</p>${table(rows.map(([n, v, how, listed]) => [n + (how ? `<small>${how}${g === 'free' ? '' : listed ? ', from a listed price' : ', guess'}</small>` : ''), gbp(v)]))}</details>` : ''; }).join('')
      + table([['Total', gbp(sum(list)), 'sum']]) + `<p class="fin-note">${note} Nobody has offered anything yet, so the groups are our assumptions.</p>` + FREE[phase].map(t => `<p class="fin-note">${t}</p>`).join(''));
    figure('setup', gbp(sum(list)));
  }

  // Money in above the line, money out below it, and the balance running through them. Pointing at, tapping or tabbing to a column says what is in it
  let steps = [], stepAt = {};
  const whole = n => `${n < 0 ? '−' : ''}£${Math.abs(n) >= 1000 ? Math.abs(n) / 1000 + 'k' : Math.abs(n)}`;
  function drawCash(rows, note, label) {
    steps = rows; const W = 344, H = 190, L = 42, B = 18, top = Math.max(...rows.map(s => Math.max(s.in, s.left)), 1), low = Math.min(...rows.map(s => Math.min(-s.out, s.left)), 0);
    const rough = (top - low) / 4, ten = 10 ** Math.floor(Math.log10(rough)), gap = [1, 2, 2.5, 5, 10].map(n => n * ten).find(n => n >= rough), hi = Math.ceil(top / gap) * gap, lo = Math.floor(low / gap) * gap;
    const y = v => 6 + (hi - v) / (hi - lo) * (H - B - 12), each = (W - L) / rows.length, x = i => L + each * (i + .5), w = Math.min(24, each - 3), f = n => n.toFixed(1), ticks = Array.from({length: Math.round((hi - lo) / gap) + 1}, (_, i) => lo + i * gap);
    const bar = (i, v, c) => { const h = Math.abs(y(v) - y(0)); if (h < .4) return ''; const k = Math.min(4, h, w / 2), a = x(i) - w / 2, b = a + w, e = y(v), z = y(0) + (v > 0 ? -1 : 1), d = v > 0 ? k : -k; return `<path class="${c}" d="M${f(a)} ${f(z)}V${f(e + d)}Q${f(a)} ${f(e)} ${f(a + k)} ${f(e)}H${f(b - k)}Q${f(b)} ${f(e)} ${f(b)} ${f(e + d)}V${f(z)}Z"/>`; };
    const worst = rows.reduce((m, s, i) => s.left < rows[m].left - .5 ? i : m, 0), last = rows.length - 1; if (!(stepAt[phase] <= last)) stepAt[phase] = phase === 'phase1' ? worst : 1;
    const lines = [['in', 'Money in'], ['out', 'Money out'], ['line', 'Balance']];
    fill('cash', `<p class="fin-note">${note(rows[worst], rows[last])}</p><div class="fin-key">${lines.map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join('')}</div>
      <div class="fin-flow" role="group" aria-label="Cashflow chart"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${ticks.map(t => `<line class="${t ? 'grid' : 'zero'}" x1="${L}" x2="${W}" y1="${f(y(t))}" y2="${f(y(t))}"/><text x="${L - 6}" y="${f(y(t) + 3.5)}" text-anchor="end">${whole(t)}</text>`).join('')}
      ${rows.map((s, i) => bar(i, s.in, 'in') + bar(i, -s.out, 'out')).join('')}<polyline points="${rows.map((s, i) => `${f(x(i))},${f(y(s.left))}`).join(' ')}"/><circle r="4.5" cx="${f(x(last))}" cy="${f(y(rows[last].left))}"/>
      ${rows.map((s, i) => { const t = label(s, i); return t ? `<text x="${f(x(i))}" y="${H - 3}" text-anchor="middle">${t}</text>` : ''; }).join('')}</svg>
      <div class="fin-cols" style="left:${L / W * 100}%">${rows.map((s, i) => `<button data-step="${i}" aria-label="${s.name}: ${gbp(s.in)} in, ${gbp(s.out)} out, balance ${gbp(s.left)}"></button>`).join('')}</div></div><div id="finstep"></div>
      <details class="fin-sub"${q('#fin-cash .fin-sub')?.open ? ' open' : ''}><summary><span>The same as a table</span></summary><table class="fin-per"><thead><tr><th scope="col"></th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Balance</th></tr></thead><tbody>${rows.map(s => `<tr><th scope="row">${s.name}</th><td>${gbp(s.in)}</td><td>${gbp(s.out)}</td><td>${gbp(s.left)}</td></tr>`).join('')}</tbody></table></details>`);
    showStep(stepAt[phase]);
  }
  function showStep(n) {
    stepAt[phase] = n; const s = steps[n];
    q('#finstep').innerHTML = `<p><b>${phase === 'phase1' ? 'Week of ' : ''}${s.name}</b><b>Balance ${gbp(s.left)}</b></p>` + (s.parts.length ? table(s.parts.map(([what, v]) => [what, (v > 0 ? '+' : '') + gbp(v)])) : '<p class="fin-note">No money in or out.</p>');
    panel.querySelectorAll('[data-step]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.step === n));
  }

  // The Pop-up with what is switched on
  const there = () => ({ten: P1('sauna_blue'), five: P1('sauna_black'), fire: has('phase1', 'fire')});
  function pop() { const setup = popupItems(P1, minePop()); return {setup, r: popup(run, setup.spend, there())}; }
  function drawRun() {
    const {r, setup} = pop();
    for (const [k, , min, max, , show] of [...RUN, ...PRICE]) {
      const el = $('fin-' + k); el.value = run[k]; el.style.setProperty('--p', (run[k] - min) / (max - min));
      el.setAttribute('aria-valuetext', show(run[k])); el.previousElementSibling.textContent = show(run[k]);
    }
    figure('run', `${pence(r.price)} a ticket`);
    $('finguests').textContent = `${Math.round(r.guests).toLocaleString('en-GB')} bookings out of ${r.places.toLocaleString('en-GB')} places, with ${r.seats} guests at once. Open Saturday and Sunday.`;
    // Fewest filled places, in whole percent, that would cover everything at this price
    let full = null; for (let f = 1; f <= 100 && full === null; f++) if (popup({...run, fill: f}, setup.spend, there()).left >= 0) full = f;
    fill('costs', table([...r.costs.map(([n, v]) => [n, gbp(v)]), ['Total to run', gbp(r.running), 'sum'], ['Set-up', gbp(setup.spend)]])
      + cover(r, `Cost share, ${pence(run.cost)} a booking`, r.left >= 0 ? `Running and set-up costs are covered, with ${gbp(r.left)} left over to reinvest in the site.`
        : `${gbp(-r.left)} short, which a sponsor or grant would have to cover. ${r.need === null ? '' : `Covering it all from tickets needs about ${pence(Math.ceil(r.need * 2) / 2)} of each one for costs. `}${full ? `Or ${full}% of places filled at this price.` : 'Filling every place would not be enough at this price.'}`));
    figure('costs', gbp(r.running));
    drawSetup(setup.items, r.budget >= 0 ? `The tickets leave ${gbp(r.budget)} for set-up after running costs.` : 'The tickets don’t cover the running costs, so nothing is left over for set-up.');
    const flow = popupCash(r, setup.items);
    drawCash(flow, (worst, last) => `From January 2027 to the end of the run, a week at a time. ${worst.left < 0 ? `The balance is lowest in the week of ${worst.name}, so someone has to put up about <b>${gbp(-worst.left)}</b> before the first ticket money. ` : ''}It ends ${last.left < -.5 ? `<b>${gbp(-last.left)} short</b>` : `with <b>${gbp(last.left)}</b>`}.`,
      (s, i) => { const m = s.name.split(' ')[1]; return !i || flow[i - 1].name.split(' ')[1] !== m ? m.slice(0, 3) : ''; });
    figure('cash', r.left < 0 ? `${gbp(-r.left)} short` : `${gbp(r.left)} over`, r.left < 0);
    const off = Math.round(discount(run.weekends) * 100);
    q('#finnotes').innerHTML = [
      `The groups in the set-up costs are what we think could be donated, built or bought. Lent ground mats, free woodchip and a free fire bowl are the least certain. Hiring the mats instead would add about £260.`,
      `The cashflow assumes building materials are bought through February and March, everything else for set-up in March, and half the sauna hire at the start of February to book it, with the rest a week before opening. The first weekend is 3 and 4 April 2027. Both charities get their share as the tickets are used.`,
      `One paid person runs every session, including lighting up and closing, plus ${ORGANISING} paid hours of organising a weekend, which is a guess. They are paid only for the weekends it opens. ${EXTRA} A second paid person at every session, training before the first weekend and planning before April aren’t counted.`,
      `Assumed sauna hire for a weekend: £${TEN} for the ten-seater, and about £${FIVE} for the five-seater, scaled from published hire prices for the two sizes. Neither is a quote.`,
      `Booking more weekends takes off 5% for each extra one, up to 20%${off ? ` (${off}% here)` : ''}. The size of the discount is a guess.`,
      'Delivery is 90p a mile for each trailer, one 32-mile trip every weekend. The hire is assumed to include a cold plunge.',
      ...FIRE(r.logs, run.weekends * DAYS, null, r.saunas), 'The hire may come with some firewood, which would lower this. It is charged in full here.',
      'The string lights need a socket at the shed, which hasn’t been checked. Their £60 is a guess for a 50 m low-voltage string with a timer. The Pop-up has no lamps on its paths, so anyone clearing up after sunset needs a torch.',
      TEAM,
      'Set-up prices are the least each thing can sensibly cost. They depend on finding cheap furniture, scrap timber and pallets. The shower is cold, and guests bring their own towels, drinks and flasks. Garden chairs, tea things and most of the woven and wildlife features are optional extras and aren’t counted. Insurance, training, the first aid and fire kit, and mats to stop the trailers sinking are kept.',
      `Insurance is a guess for a year’s cover. The British Sauna Society says ${link('several hundred pounds to over £1,000', 'https://discuss.britishsaunasociety.org.uk/t/faq-where-to-start-setting-up-as-a-sauna-operator-in-the-uk/89')} a year. ${link('Employers’ liability is compulsory', 'https://www.gov.uk/employers-liability-insurance')} once anyone is paid. The first aid course is ${link('from £160', 'https://shop.sja.org.uk/products/emergency-first-aid-at-work-course')}.`,
      `The council’s fee is ${link('£732 until 1 April 2027', 'https://assets.publishing.service.gov.uk/media/6af1a985bdaa07fdf9470e18/Planning_fees_national_increases_from_8_December_2026.pdf')}. It is only due if the council says the four weekends need permission. If it says they don’t, switch off “Council fees” in Features.`, ...FREE.phase1,
      `The changing areas are four ${link('3.7 × 2.7 m cotton canvas sheets, £14 each', 'https://www.screwfix.com/p/heavy-duty-cotton-twill-dust-sheet-12-x-9/42620')}, plus battens, hooks and flame-retardant spray. An insurer may ask for certified flame-retardant canvas, which costs more.`,
      'The canvas over the graffiti is four more of the same sheets, about £56, with eyelets, cord and battens. It is tied to the eaves, so nothing is fixed to the boards.',
      `Woodchip is 21 m³, about seven small tipper loads. Tree surgeons ${link('often give it away', 'https://www.chiprun.co.uk/')}, so this is £25 a load towards delivery. If each load cost £75, it would be £525. In ${link('500-litre bags at £128', 'https://www.screwfix.com/p/hallstone-play-grade-wood-chippings-500ltr/583HA')} it would be about ${gbp(42 * 128)}.`,
      TAGS,
      `A typical UK sauna fills ${TYPICAL} of its places over a year, so 60% is hopeful, though weekends do better.`,
      'Not included: business rates, or paid ecology work. A walk round with one of the Trust’s ecologists is assumed to be free.'
    ].map(t => `<li>${t}</li>`).join('');
    return r;
  }

  // What one session makes, then wear and tear: the yearly bill, when replacements fall due, and what wears fastest
  const names = list => list.map(p => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const yearText = y => `<b>Year ${y.year}: ${gbp(y.repairs + y.replace)}</b>. ${gbp(y.repairs)} of repairs and ${gbp(y.replace)} of replacements: ${names(y.due.slice(0, 3))}${y.due.length > 3 ? `, plus ${y.due.length - 3} smaller` : ''}.`;
  let wearAt = 5;
  const pounds = n => (n < 0 ? '−£' : '£') + Math.abs(n).toFixed(2);
  // One phase's profit and loss with this share of places filled. Growth uses some of the Pop-up's kit again, so that part isn't worn out
  const profit = (p, fill) => p === 'phase1' ? popupProfit({...run, fill}, there(), popupItems(P1, minePop()).items, reused(P1, GROWTH_ITEMS)) : yearProfit(yearIn(p, {fill}));
  const NAMES = [['phase1', 'Pop-up'], ['growth', 'Growth'], ['phase2', 'Vision']], UNITS = [['guest', 'A guest'], ['session', 'A session'], ['all', 'In total']];
  let unit = 'session';
  // The three phases side by side, all with the same share of places filled as the one being shown
  function drawProfit(fillAt) {
    const all = NAMES.map(([p]) => profit(p, fillAt)), by = {guest: x => x.guests, session: x => x.sessions, all: () => 1}[unit];
    const money = (x, v) => { const n = by(x); return n ? unit === 'all' ? gbp(v) : pounds(v / n) : '–'; };
    const row = (name, cell, c = '') => `<tr class="${c}"><th scope="row">${name}</th>${all.map((x, i) => { const [t, bad] = [cell(x, i)].flat(); return `<td class="${NAMES[i][0] === phase ? 'now' : ''}${bad ? ' short' : ''}">${t}</td>`; }).join('')}</tr>`;
    const line = (name, get, c) => row(name, x => [money(x, get(x)), get(x) < 0], c), share = (name, key) => row(name, x => [percent(marginOf(x[key], x.sales)), x[key] < 0], 'sum');
    const lines = key => [...new Set(all.flatMap(x => x[key].map(l => l[0])))].map(n => row(n, x => { const v = x[key].find(l => l[0] === n)?.[1]; return v ? money(x, v) : '–'; })).join('');
    const even = key => NAMES.map(([p]) => evenAt(f => profit(p, f), key)), direct = even('contribution'), total = even('left'), pc = v => v ? v + '% full' : 'Never';
    const pop = all[0], price = pop.guests && pop.left < 0 ? Math.ceil((run.cost + run.trust + run.friends - pop.left / pop.guests / .98) * 2) / 2 : null;
    fill('margin', `<div class="seg fin-units" role="group" aria-label="Show amounts for">${UNITS.map(([k, n]) => `<button data-unit="${k}" class="${k === unit ? 'on' : ''}" aria-pressed="${k === unit}">${n}</button>`).join('')}</div>
      <p class="fin-note">All three with ${fillAt}% of places filled.${unit === 'all' ? ` The Pop-up is its run of ${run.weekends} weekend${run.weekends > 1 ? 's' : ''}, the others a year.` : ''}</p>
      <table class="fin-per fin-pl"><thead><tr><th scope="col"></th>${NAMES.map(([, n]) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>
      ${line('Sales, without VAT', x => x.sales, 'sum')}${lines('direct')}${line('Contribution', x => x.contribution, 'sum')}${share('Contribution margin', 'contribution')}
      ${lines('overheads')}${line('Operating profit', x => x.operating, 'sum')}${share('Operating margin', 'operating')}
      ${line('Charities’ ticket shares', x => x.giving)}${line('Left after charity shares', x => x.left, 'sum')}${share('Margin after charity shares', 'left')}</tbody></table>
      <h3>Set-up and breaking even</h3><table class="fin-per fin-pl"><thead><tr><th scope="col"></th>${NAMES.map(([, n]) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>
      ${row('Set-up investment', x => gbp(x.invest))}${row('Paid back in', x => x.repaid ? span(x.repaid) : ['Not paid back', true])}
      ${row('Sessions cover their direct costs at', (x, i) => pc(direct[i]))}${row('Breaks even after charity shares at', (x, i) => [pc(total[i]), !total[i]])}</tbody></table>
      <p class="fin-note">Direct costs come with every session. Overheads are paid to be open at all. Set-up is paid once, before opening, and counts here only through its wear. Tax on profit isn’t counted.</p>
      <p class="fin-note">The charities’ shares are promised on every ticket, so the contribution alone doesn’t show that a phase pays its way. A typical UK sauna fills ${TYPICAL} of its places.</p>
      <p class="fin-note">The Pop-up carries a full year’s insurance and its posters as overheads, though they are paid before opening and so are listed under its set-up costs too. Kit that Growth doesn’t use again counts as worn out.${price ? ` With ${fillAt}% of places filled, its tickets would have to be about ${pence(price)} to break even after the charities’ shares.` : ''}</p>`);
    const me = all[NAMES.findIndex(n => n[0] === phase)], i = NAMES.findIndex(n => n[0] === phase), m = key => percent(marginOf(me[key], me.sales));
    const put = (id, text, bad) => { $(id).textContent = text; $(id).className = bad ? 'short' : ''; };
    put('finmargin', m('contribution'), me.contribution < 0); put('finop', m('operating'), me.operating < 0); put('finafter', m('left'), me.left < 0); put('fineven', pc(total[i]), !total[i]);
    $('finmarginnote').textContent = !me.guests ? 'No tickets are sold with these settings.' : `Share of sales left after the direct cost of running sessions: ${pounds(me.contribution / me.guests)} a guest, or ${pounds(me.contribution / me.sessions)} a session. With ${fillAt}% of places filled, before set-up.`;
    figure('margin', `${m('contribution')} contribution`, me.contribution < 0);
  }
  function drawWear(r) {
    const w = r.worn, top = Math.max(...w.years.map(y => y.repairs + y.replace)), h = n => (n / top * 100).toFixed(2) + '%';
    const peak = w.years.find(y => y.repairs + y.replace === top), ten = w.years.slice(0, 10).reduce((t, y) => t + y.repairs + y.replace, 0);
    fill('wear', `      <p class="fin-note">The bill averages ${gbp(r.bill)} a year: ${gbp(w.wear)} of depreciation and ${gbp(w.repairs)} of repairs. The real bill is uneven: the first ten years come to ${gbp(ten)}, then year ${peak.year} alone costs ${gbp(top)}, when the ${names(peak.due.slice(0, 2))} are due. Setting the average aside every year covers it.</p>
      <div class="fin-key"><span><i class="new"></i>Replacements</span><span><i></i>Repairs</span><span><i class="line"></i>Average, ${gbp(r.bill)}</span></div>
      <div class="fin-years" role="group" aria-label="Maintenance bill in each of the first ${w.years.length} years"><u style="bottom:${h(r.bill)}"></u>${w.years.map(y => `<button data-wy="${y.year}" aria-label="Year ${y.year}, ${gbp(y.repairs + y.replace)}"><i class="new" style="height:${h(y.replace)}"></i><i style="height:${h(y.repairs)}"></i></button>`).join('')}</div>
      <div class="fin-axis" aria-hidden="true">${w.years.map(y => `<span>${y.year === 1 || y.year % 5 === 0 || y === peak ? y.year : ''}</span>`).join('')}</div>
      <p class="fin-note" id="finwearyear" aria-live="polite"></p>
      <h3>What wears out, and how fast</h3>
      <p class="fin-note">The average for each year, repairs and replacements together.</p>${table([...w.groups.map(g => [`${g.name}<small>${cap(g.lives.map(p => `${p.name} ${p.life} year${p.life > 1 ? 's' : ''}`).join(', '))}</small>`, gbp(g.wear + g.repairs)]), ['Total a year', gbp(r.bill), 'sum']])}
      <p class="fin-note">If everything wore out a third faster, the bill would be about ${gbp(r.bill * 4 / 3)} a year, leaving ${gbp(r.left - r.bill / 3)} of profit.</p>`);
    figure('wear', `${gbp(r.bill)} a year`);
    showYear(wearAt);
  }
  function showYear(n) {
    wearAt = n; q('#finwearyear').innerHTML = yearText(year().worn.years[n - 1]);
    panel.querySelectorAll('[data-wy]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.wy === n));
  }

  // The lowest share of places filled, in whole percent, from which it never falls short again. Passing the VAT line can tip it back into a loss
  function breaksEven() { let f = 101; while (f > 1 && year({fill: f - 1}).left >= 0) f--; return f > 100 ? null : f; }
  // The week's sessions, and what the year comes to with fewer places filled
  function week(r) {
    const part = d => { const t = times(d); return `${t.n}<br>${t.from} to ${t.to}`; }, least = breaksEven();
    return `<h3>The week</h3><table class="fin-per"><thead><tr><th scope="col"></th><th scope="col">Morning sessions</th><th scope="col">Evening sessions</th></tr></thead><tbody>${r.v.week.map(d => `<tr><th scope="row">${d.name}</th><td>${part(d.morning)}</td><td>${part(d.evening)}</td></tr>`).join('')}</tbody></table>
      <p class="fin-note">That is ${r.time.sessions} sessions a week, closed on one weekday. The times are a suggestion.</p>
      <h3>If it is less full</h3><table class="fin-per"><thead><tr><th scope="col" style="text-align:left;padding-left:0">Places filled</th><th scope="col">To the Trust</th><th scope="col">After costs</th><th scope="col">Margin after shares</th></tr></thead><tbody>${[40, 50, 60].map(f => { const x = year({fill: f}); return `<tr${x.left < 0 ? ' class="short"' : ''}><th scope="row">${f}%</th><td>${gbp(x.trust)}</td><td>${gbp(Math.abs(x.left))} ${x.left < 0 ? 'short' : 'over'}</td><td>${percent(x.margin)}</td></tr>`; }).join('')}</tbody></table>
      <p class="fin-note">${least ? `It needs about <b>${least}% of places filled</b> to cover its costs.` : 'It would not cover its costs even with every place filled.'} A typical UK sauna fills ${TYPICAL}. The Trust’s share here is ${r.v.members ? 'from tickets and memberships' : 'from tickets'}, before any profit.</p>`;
  }

  // When the set-up is paid back, and what the Trust gets each year up to then and after
  const span = y => y === null ? 'payback' : y < 10 ? `${y.toFixed(1)} years` : `${Math.round(y)} years`;
  function paidBack(r) {
    const rough = [40, 50].map(fill => [fill, year({fill})]);
    if (r.payback === null) return `<p class="fin-note">Costs aren’t covered, so the ${gbp(r.open)} of set-up is never paid back and no profit reaches the Trust.</p>`;
    const last = Math.min(Math.ceil(r.payback) + 1, 10), rows = Array.from({length: last}, (_, i) => r.year(i + 1));
    return `<p class="fin-note">The set-up costs about ${gbp(r.open)}. A profit of ${gbp(r.left)} a year pays it back in about <b>${span(r.payback)}</b>. After that all the profit goes to the Trust, on top of its £${r.v.trust} a ticket${r.v.members ? ' and the memberships' : ''}.</p>
      <table class="fin-per"><thead><tr><th scope="col"></th><th scope="col">Still to pay back</th><th scope="col">To the Trust</th></tr></thead><tbody>${rows.map(y => `<tr class="${y.owed ? '' : 'sum'}"><th scope="row">Year ${y.year}${y.year - 1 >= r.payback ? ' onwards' : ''}</th><td>${gbp(y.owed)}</td><td>${gbp(y.trust)}</td></tr>`).join('')}</tbody></table>
      <p class="fin-note">${rough.map(([f, x]) => x.payback === null ? `At ${f}% full it is never paid back` : `At ${f}% full it takes about ${span(x.payback)}, then the Trust gets ${gbp(x.trustAfter)} a year`).join('. ')}.</p>`;
  }

  function drawYear() {
    const r = year(), v = r.v, G = phase === 'growth', n = x => (Math.round(x / 10) * 10).toLocaleString('en-GB');
    fill('pay', paidBack(r)); figure('pay', r.payback === null ? 'Never' : span(r.payback), r.payback === null);
    figure('year', `${n(r.guests)} bookings`);
    fill('year', table([
      ['Bookings', n(r.guests)], ['Normal ticket', pence(r.price)], ...(v.members ? [['Trust members’ ticket', pence(v.memberPrice)]] : []),
      [`£${v.trust} from each normal ticket, to the Trust`, gbp(r.fromTickets)], ...(v.members ? [[`${v.members} memberships at £${v.membership} a month, to the Trust`, gbp(r.fromMembers)]] : []),
      [`£${v.friends} from each normal ticket, to Old Sneed Park`, gbp(r.friends)],
      ...(r.pitch ? [['Guests of the visiting saunas', n(r.visitors)], [`${v.visiting.cut * 100}% of their £${v.visiting.rate} tickets, towards our costs`, gbp(r.pitch)]] : [])]) + week(r));
    fill('costs', table([...r.costs.map(([a, b]) => [a, gbp(b)]), ['Total a year', gbp(r.spend), 'sum']])
      + cover(r, G ? 'Cost share, tea and visiting saunas' : 'Cost share, member tickets and food', `${r.left < 0 ? `${gbp(-r.left)} short each year, which someone would have to cover.` : `Costs are covered, and the ${gbp(r.left)} left over each year pays back the set-up, then goes to the Trust. That is after depreciation and repairs.`}`));
    figure('costs', `${gbp(r.spend)} a year`);
    drawSetup(r.items, `About ${gbp(G ? reused(id => has('phase1', id), GROWTH_ITEMS) : kept(id => has('growth', id)))} of this is already there from ${G ? 'the Pop-up' : 'Growth'}. Anything switched off in Features isn’t counted.`);
    drawWear(r);
    const flow = yearCash(r), every = flow.length > 9 ? 5 : 1;
    drawCash(flow, (worst, last) => r.payback === null ? `Each year costs more than it brings in, so the balance never recovers from the ${gbp(r.open)} of set-up.`
      : `The ${gbp(r.open)} of set-up is paid back in about <b>${span(r.payback)}</b>, before any grant or sponsor. After that the profit goes to the Trust, so the balance that stays is the fund for later replacements. Each year pays for the repairs and replacements that fall in it.`,
      (s, i) => !i ? 'Set-up' : i === 1 && every === 1 || i > 1 && i % every === 0 || every === 1 ? String(i) : '');
    figure('cash', r.payback === null ? 'Never paid back' : `Paid back in ${span(r.payback)}`, r.payback === null);
    if (G) { q('#finnotes').innerHTML = [
      'Growth is what a summer of volunteer days could have ready for October 2027. It runs until the Vision is built, two or three years later. Nothing is fixed down, and most of it is given or home-made. The only digging is a shallow scrape for the willow wall’s soil.',
      `${v.seats ? `${v.seats} guests at once in our own blue horse box sauna` : 'No sauna of our own'}, ${r.time.sessions} sessions a week over ${r.time.days} days, ${v.weeks} weeks a year, ${v.fill}% full. A typical UK sauna fills ${TYPICAL}. It closes for 12 weeks, for holidays, building and the worst of the weather. The weeks are a guess.`,
      TEAM,
      `One paid person runs every session in our own sauna, plus ${v.organising} paid hours a week of organising, a guess. ${ROTA} ${EXTRA} Volunteers’ travel and food aren’t counted.`,
      `Volunteers convert our own sauna from a used double horse trailer, at about £8,000: £3,000 for the trailer (${link('listed at £1,595 to £3,250', 'https://www.autotrader.co.uk/plant/plant-machinery/ifor-williams/hb505')}), £1,500 for a new stove and flue, £2,500 for insulation, timber and glass, and £1,000 for a qualified fitter and checks. It is a guess. A ready-made one would cost far more: ${link('refurbished 6-seaters are about £12,600', 'https://www.ebay.co.uk/shop/trailer-sauna?_nkw=trailer+sauna')}.`,
      'The Vision has three barrel saunas, so the horse box isn’t counted as saving it anything. It could be sold or lent to another reserve then.',
      ...(r.visitors ? [`At weekends a blue and a black horse box sauna come too, for all eight sessions a day, with ${v.visiting.seats} seats between them. Their owners bring, heat, staff and insure them, and keep the rest of each £${v.visiting.rate} ticket. Paying us ${v.visiting.cut * 100}% is the top of the ${link('10% to 15% landowners usually get', 'https://discuss.britishsaunasociety.org.uk/t/operating-a-sauna-in-the-uk-securing-land-site-agreements/119')}. No owner has been asked, and we assume they fill as well as our own. Without them there would be ${gbp(r.pitch)} a year less.`,
        'Nothing from the visiting saunas’ tickets is set aside for either charity. The Trust gains through the profit.'] : []),
      `The willow wall is the first 12 m of the Vision’s, in the same place. The willow, posts and about 10 m³ of soil come from the site and cost nothing. The £950 left is two soil tests at ${link('£250 to £400 each', 'https://www.mybuilder.com/groundwork-foundations/price-guides/cost-of-soil-testing')}, the council’s ${link('letter on the land’s history, £81', 'https://bristol.gov.uk/residents/pests-pollution-noise-and-food/contaminated-land')}, one roll of liner at ${link('£80 a roll', 'https://www.gclproducts.co.uk/p/geotextile-membranes-fabrics/non-woven-membrane/2x50m/')}, about £40 of screws and wire, and a weaver to teach for a day at ${link('£250', 'https://www.countrysideclassroom.org.uk/people/257')}. If the Trust can find the tests and the weaver, only about £120 is left.`,
      `The tests are there because the reserve is reported to lie on ${link('several metres of rubble from the Bristol Blitz', 'https://www.bristol247.com/news-and-features/green-capital/green-capital-2015-a-peoples-nature-reserve/')}, and volunteers will handle the soil. If it fails, buying 10 m³ of clean soil adds about £600. The wall stands on the old yard’s tarmac, and someone qualified has to check it can’t tip.`,
      `A local trader runs the tea table. It takes about £${v.foodTakings} a session and pays us ${v.foodCut * 100}%, or ${gbp(r.food)} a year. That is a guess.`,
      `Insurance, marketing and utilities are put at ${gbp(v.fixed)} a year, a guess.`,
      `The newt DNA test is ${link('£250 to £500 a pond', 'https://ecologybydesign.co.uk/ecology-resources/costs-of-an-ecological-impact-assessment')} plus VAT, and free if the Trust has a licensed surveyor. A sauna that stays needs planning permission. This assumes the Pop-up’s temporary permission covers Growth too. If it doesn’t, that is another £760 or so.`,
      ...FIRE(r.logs, v.weeks * r.time.days, false, v.stoves),
      `${r.sales > 90000 ? 'VAT takes a sixth of sales above' : 'VAT isn’t charged below'} ${link('£90,000 of sales a year', 'https://www.gov.uk/how-vat-works/vat-thresholds')}. Sales here are ${gbp(r.sales)}, not counting what the visiting saunas’ owners keep. A charity’s own tax-free side trading ${link('stops at £80,000', 'https://gov.uk/guidance/charities-and-trading')}, so a separate not-for-profit should run it.`,
      WEAR_NOTES[0], TAGS,
      'Profit pays back this set-up first, then goes to the Trust, the same rule as in the Vision. Anything saved towards building the Vision would come out of that.',
      'Not included: rent, business rates, loan interest and grants.'
    ].map(t => `<li>${t}</li>`).join(''); return r; }
    q('#finnotes').innerHTML = [
      `${v.seats} guests at once in ${v.stoves === 1 ? 'one barrel sauna' : `${['no', '', 'two', 'three'][v.stoves] ?? v.stoves} barrel saunas`}, ${r.time.sessions} sessions a week over ${r.time.days} days, ${v.weeks} weeks a year, ${v.fill}% full. A typical UK sauna fills ${TYPICAL}.`,
      `A Trust member books ${v.visits} times a year: the first at £${r.price}, the rest at £${v.memberPrice.toFixed(2)}. All of the £${v.membership} goes to the Trust and all of the £${v.memberPrice.toFixed(2)} covers costs, so member bookings add nothing for Old Sneed Park.`,
      ...WEAR_NOTES,
      `The saunas are second hand, at about £8,000 each: £3,600 for the barrel, £1,500 for a new stove and flue, £2,300 for the base, flue fitting and delivery, and £600 to repair it. The barrel is half the price of a new one, listed at ${link('£7,210 without a stove', 'https://www.wooden-me.uk/product/sauna-barrel-5-9m-d1-97-with-changing-room/')}. ${link('A US guide', 'https://restoresuite.com/blogs/blog/what-is-a-used-sauna-worth')} says used ones fetch 30% to 50% after 3 to 5 years. No UK price for a used 10-seater was found. New ones would be about £11,000 each.`,
      `VAT takes a sixth of sales once they pass ${link('£90,000 a year', 'https://www.gov.uk/how-vat-works/vat-thresholds')}. It is counted on the whole ticket, because the charity parts aren’t optional (${link('HMRC on donations', 'https://www.gov.uk/hmrc-internal-manuals/vat-supply-and-consideration/vatsc06110')}). An accountant should check this.`,
      `One person on every shift, plus ${v.organising} hours a week of organising, all paid. They look after ${v.seats} guests, ${v.stoves} stoves and the hot tub alone, so the insurer and the safety plan need to agree to that. ${ROTA} ${EXTRA} Volunteers’ travel and food aren’t counted.`,
      TEAM,
      `Hours are paid for the ${v.weeks} weeks it is open, plus holiday pay. Pay for the other ${52 - v.weeks} weeks, sickness cover and recruitment aren’t counted.`,
      `Set-up counts materials and equipment, with volunteers doing the general building work. Water, power, drainage and stove fitting stay in, as they need qualified people, and so do the council’s fees and an ecologist. The ecology line is £1,170 for a survey, £1,110 for the report, £600 for bats and £450 for newts, from ${link('one firm’s prices', 'https://ecologybydesign.co.uk/ecology-resources/costs-of-an-ecological-impact-assessment')} with VAT, plus guesses of £1,000 for a licence and £1,000 for drawings. Water and power are the least certain: it depends on what already reaches the shed. The lamps and the tea urn need power.`,
      ...(r.food ? [`A trader runs and staffs the cafe, one stand for both coffee and tacos. It takes about £${v.foodTakings} a session and pays us ${v.foodCut * 100}%, or ${gbp(r.food)} a year before VAT. No trader has been asked. The takings are a guess: two separate stalls were put at £140, and one stand has one queue and one small kitchen.`] : []),
      ...(r.saved ? [`The ten solar panels make about 3,500 kWh a year, allowing for shade from the trees. About 60% is used here, at ${link('28p a unit', 'https://www.moneysupermarket.com/gas-and-electricity/business-energy/a/business-electricity/')}, and the rest is sold at ${link('about 4p', 'https://www.moneysavingexpert.com/utilities/best-solar-rates-seg-tariffs')}, so they take about ${gbp(r.saved)} a year off the power bill. How much sun and use there is are guesses. ${link('A 4.5 kW system is about £7,600', 'https://www.which.co.uk/reviews/solar-panels/article/solar-panels/solar-panel-costs-aDxBY2v7kr60')} on a home without VAT, so £9,100 with it, and £400 is allowed to check the roof. The roof sheets look like fibre cement, which can contain asbestos. A new roof isn’t included.`] : []),
      TAGS,
      `Listed prices used: ${link('twin composting toilets, £8,895', 'https://www.waterlesstoilets.co.uk/toilets/woowoo-gt-wooden-cabin-double-cubicle/')}; ${link('wood-fired hot tub, £3,595', 'https://www.layzeeliving.co.uk/products/large-200cm-wood-fired-hot-tub-external-heater-fibreglass-liner')}; ${link('timber stall, £1,733', 'https://www.tuin.co.uk/kiosk-basic/')}; ${link('large log cabin, £15,000 to £30,000', 'https://www.checkatrade.com/blog/cost-guides/garden-room-cost-guide/')}; ${link('metal plunge tub, £599', 'https://www.decathlon.co.uk/p/mp/steel-ice-bath-5ft-galvanised-stock-tank/5b2cab6a-c157-4e41-8bc3-73b73b293832/c249')}; ${link('picnic table, £264', 'https://charlesbentley.com/garden-living/superior-wooden-picnic-table-fscr-certified.html')}; ${link('native shrubs, £1.91 each', 'https://www.grasslands.co.uk/products/dogwood-hedging-bare-root-60-100-cm-delivery-jan-feb')}; ${link('floorboards, £44 a m²', 'https://www.wickes.co.uk/Wickes-PTG-Floorboards-21-x-137-x-3000mm-Pack-5/p/178237')}; ${LISTED}.`,
      `The willow wall is 64 m long, and the first 12 m comes from Growth. The willow, posts and 51 m³ of soil come from the site and cost nothing. For all of it, the £2,000 is about £1,330 for five soil tests and the council’s letter, £240 for three rolls of liner, £180 for fixings and £250 for a weaver’s day. Growth’s stretch has already paid £700 of that. Buying the hurdles, at ${link('about £92 each', 'https://wovenwood.co.uk/collections/willow-fencing')}, and the soil and posts would cost about £10,400. If the site’s soil fails its tests, buying soil adds about £3,200.`,
      `The mural is paint only, with a volunteer artist. A paid one, at ${link('£130 to £150 a m²', 'https://www.checkatrade.com/blog/cost-guides/mural-painting-cost/')}, would cost about £5,500.`,
      ...FIRE(r.logs, v.weeks * r.time.days, true),
      `Hot tub water treatment and emptying the toilets are put at ${gbp(r.upkeep)} a year.`,
      'Profit is what is left after all costs, including the money set aside for wear and tear. It pays back the set-up first, then all of it goes to the Trust. Grants or gifts towards the set-up would bring that forward. Tax on profit isn’t counted.',
      'Not included: rent, business rates, loan interest and grants.'
    ].map(t => `<li>${t}</li>`).join('');
    return r;
  }

  // Grants that could fit this phase. None is counted in the sums above
  function drawGrants() {
    const list = GRANTS.filter(g => g[6].includes(phase)), cap = s => s[0].toUpperCase() + s.slice(1);
    fill('grants', `<p class="fin-note">None of these is counted in the figures, because nobody has applied yet. Most need a not-for-profit group with a constitution, and grants don’t pay for anything bought before they say yes.</p>`
      + list.map(([name, much, what, when, but, url]) => `<div class="fin-grant"><b>${link(name, url)}</b><span>${cap(much)}</span><p>${what}. ${when}.</p><p class="fin-note">${but}.</p></div>`).join('')
      + '<p class="fin-note">A defibrillator, timber, tools and professional time are better asked for as gifts. What the law needs in each phase is in the Transformation plan.</p>');
    figure('grants', `${list.length} to try`);
  }

  function draw() {
    const pop = phase === 'phase1'; drawGrants();
    panel.querySelectorAll('[data-fp]').forEach(b => { const on = b.dataset.fp === phase; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('fin-run').hidden = !pop; for (const id of ['year', 'pay', 'wear']) $('fin-' + id).hidden = pop;
    const r = pop ? drawRun() : drawYear();
    const t = r.team;
    // By the hour: the hours, what each one costs with everything an employer pays, and the total
    const wk = pop ? 'weekend' : 'week', hrs = n => `${n.toLocaleString('en-GB')} hour${n === 1 ? '' : 's'}`;
    $('fincrew').innerHTML = !t.paid ? '<p class="fin-note">No sauna is switched on, so no hours are needed.</p>'
      : table([[`Running sessions, each ${wk}`, hrs(t.running)], [`Organising, each ${wk}`, hrs(t.organising)], [`Paid hours, each ${wk}`, hrs(t.paid), 'sum'], [pop ? 'Paid hours for the run' : 'Paid hours a year', hrs(t.paid * r.weeks)],
        [`Cost of an hour<small>£${RATE.toFixed(2)} pay, plus holiday pay, pension and National Insurance</small>`, `£${(t.cost / t.paid).toFixed(2)}`], [pop ? 'Total for the run' : 'Total a year', gbp(t.cost * r.weeks), 'sum']])
      + `<p class="fin-note">One person is paid for every session${phase === 'growth' ? ' in our own sauna. Visiting saunas bring their own staff' : pop ? '' : '. The cafe’s trader brings their own staff'}. ${EXTRA}</p>`;
    figure('crew', `${gbp(t.cost * r.weeks)}${pop ? '' : ' a year'}`);
    const per = pop ? '' : '<small> a year</small>';
    drawProfit(pop ? run.fill : r.v.fill);
    $('fintrust').innerHTML = gbp(r.trust) + per; $('finfriends').textContent = gbp(r.friends);
    $('fintrustname').textContent = pop ? 'Raised for Avon Wildlife Trust' : r.left > 0 ? 'For Avon Wildlife Trust at first' : 'For Avon Wildlife Trust';
    $('finleftname').textContent = pop ? r.left < 0 ? 'Short once set-up is paid' : 'Left once set-up is paid' : r.left < 0 ? 'Costs fall short by' : `To the Trust after ${span(r.payback)}`;
    $('finleft').textContent = gbp(pop || r.left < 0 ? Math.abs(r.left) : r.trustAfter); $('finleft').className = r.left < 0 ? 'short' : '';
  }

  const mapPhase = () => document.querySelector('#phases button.on')?.dataset.p;
  function toggle(on) {
    if (on && $('noise') && !$('noise').hidden) $('noisebtn').click();   // they share the same corner
    if (on) { const p = mapPhase(); phase = p in YEARS ? p : 'phase1'; draw(); }
    panel.hidden = !on; document.body.classList.toggle('finance-open', on);
    btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); centre();
  }
  // Centre the map in the space the panel leaves free: beside it on wide screens, above it on phones
  function centre() {
    const c = window.kivaDebug?.camera; if (!c) return;
    if (panel.hidden) { if (c.view?.enabled) c.clearViewOffset(); return; }
    const w = innerWidth, h = innerHeight, r = panel.getBoundingClientRect(); if (!r.width) return;
    if (r.width > w * .8) c.setViewOffset(w, h, 0, Math.round((h - r.top) / 2 - 50), w, h); else c.setViewOffset(w, h, Math.round((w - r.left) / 2), 0, w, h);
  }
  addEventListener('resize', centre);
  btn.addEventListener('click', () => toggle(panel.hidden));
  $('noisebtn').addEventListener('click', () => { if (!panel.hidden) toggle(false); }, true);
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.unit) { unit = b.dataset.unit; draw(); q(`[data-unit=${unit}]`).focus(); }
    if (b.dataset.wy) showYear(+b.dataset.wy);
    if (b.dataset.step) showStep(+b.dataset.step);
    if (b.id === 'finx') { toggle(false); btn.focus(); }
    // The map follows the panel, so the figures and the layout always match
    if (b.dataset.fp) { phase = b.dataset.fp; draw(); if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`).click(); q('.fin-body').scrollTop = 0; }
  });
  panel.addEventListener('input', e => {
    const k = e.target.dataset.k; if (k) { run[k] = +e.target.value; draw(); save(); }
  });
  for (const on of ['pointerover', 'focusin']) panel.addEventListener(on, e => { const b = e.target.closest('[data-wy]'); if (b && +b.dataset.wy !== wearAt) showYear(+b.dataset.wy); const c = e.target.closest('[data-step]'); if (c && +c.dataset.step !== stepAt[phase]) showStep(+c.dataset.step); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
  $('phases').addEventListener('click', e => { const p = e.target.closest('button')?.dataset.p; if (!panel.hidden && (p === 'phase1' || p in YEARS) && p !== phase) { phase = p; draw(); } });
  // Switched in the Features list, or something was added or deleted on the map
  addEventListener('kiva-features', () => { if (!panel.hidden) draw(); save(); });
  // The few figures the Features panel shows under its title
  const summary = p => { if (p in YEARS) { const r = yearIn(p); return {setup: r.open, trust: r.trust, left: r.left, payback: r.payback}; }
    if (p !== 'phase1') return null;
    const {r, setup} = pop(); return {setup: setup.spend, trust: r.trust, before: r.budget}; };
  onOtherTab(KEY, d => { held = JSON.stringify(d); set(d); if (!panel.hidden) draw(); });
  window.kivaFinance = {get, tidy, summary, gbp, set: d => { set(d); if (!panel.hidden) draw(); save(); }};
}
