// The Finances button and its panel, which sits beside the map. The sums are in model.js; finance.css uses the colours from ui.css.
import {START, WAYS, DAY, HOST, OPERATOR, TEN, FIVE, VISION, RATE, FULL_TIME, PEOPLE, CREW, WOOD, PER_KG, discount, popup, setupPlan, vision, growth} from './model.js?v=28';
import {POPUP_ITEMS, SPARE, FREE, GROWTH_ITEMS, reused, kept, sum} from './items.js?v=15';
import * as features from '../features/features.js?v=3';

const $ = id => document.getElementById(id);
const round = n => Math.abs(n) >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10;   // estimates, so no false precision
const gbp = n => { const r = round(n); return (r < 0 ? '−£' : '£') + Math.abs(r).toLocaleString('en-GB'); };
const pence = n => '£' + (Number.isInteger(n) ? n : n.toFixed(2));
const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const WAGE = link('real Living Wage', 'https://www.livingwage.org.uk/calculating-real-living-wage-london-and-rest-uk-2026');
const TYPICAL = link('about a third', 'https://bookasession.org/guides/how-saunas-run-2026');

const FIRE = (l, days, tub, stoves = 3) => [
  `Firewood: each sauna stove burns ${l.burn} hours a day, counting an hour to warm up. ${['No stoves', 'One stove', 'Two stoves', 'Three stoves'][stoves] || stoves + ' stoves'} over ${days} days is ${Math.round(l.stoveHours).toLocaleString('en-GB')} stove hours.`,
  `Each stove uses about ${WOOD.stove} kg an hour, worked out from ${link('one supplier’s guide', 'https://www.scandinaviansauna.dk/faq/wood-burner-oven')} and ${link('Finnish figures', 'https://www.homesaunatips.com/wood-saunas/')}. The fire pit is put at ${WOOD.fire} kg an hour while open${tub ? `, and the hot tub at ${WOOD.tubHeat} kg to heat (${link('one maker says 15 to 30', 'https://www.skargards.com/uk/customer-service/faq/usage/how-much-wood-do-i-need/')}) plus ${WOOD.tubHold} kg an hour. The Snug’s small stove averages ${WOOD.snug} kg an hour over the year` : ''}.`,
  `That is about ${l.kg >= 5000 ? `${Math.round(l.kg / 1000)} tonnes` : `${(Math.round(l.kg / 10) * 10).toLocaleString('en-GB')} kg`} of kiln-dried logs, or ${Math.round(l.kg / WOOD.density * 10) / 10} m³, at ${Math.round(PER_KG * 100)}p a kg. That is ${link(`£${WOOD.bag} for a ${WOOD.m3} m³ bag`, 'https://firewoodfund.co.uk/kiln-dried-logs-sale-bristol/')}, delivered to Bristol.`
];

// Where the listed prices in items.js come from, checked in December 2026
const LISTED = [link('Adirondack chair, £70', 'https://www.thompson-morgan.com/p/wooden-adirondack-chair/d8637TM'), link('25 m of festoon lights, £268', 'https://lights4fun.co.uk/products/ultimate-connect-25m-50-warm-white-festoon-lights-black-cable'),
  link('fire bowl, £425', 'https://www.blackcountrymetalworks.co.uk/classic-steel-fire-pit-80cm.htm'), link('gas shower heater, £218', 'https://ukcampingandleisure.co.uk/products/kampa-geyser-lpg-gas-hot-water-system-water-heater-shower-1'),
  link('10-litre urn, £102', 'https://www.nextdaycatering.co.uk/product/72344/buffalo-manual-fill-water-boiler-10ltr'), link('pallet sofa cushions, £50 a set', 'https://opalretail.co.uk/products/light-grey-pallet-cushion-set-garden-seating-comfort-outsunny'),
  link('cotton robe, £12', 'https://www.absolutehometextiles.co.uk/100-cotton-value-range-kimono-bathrobes/'), link('bike stand, £50', 'https://cyclehoop.com/product/sheffield-stand/')].join('; ');
const TAGS = 'Items marked “from a listed price” start from a price on a UK shop’s site, with a guess on top for fixings or delivery. The rest are guesses. None is a quote.';

const TEAM = `Paid staff earn the ${WAGE} of £${RATE.toFixed(2)} an hour, plus 12.07% holiday pay, 3% pension and ${link('employer National Insurance', 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027')}, worked out on a normal week. ${link('Employment Allowance', 'https://www.gov.uk/claim-employment-allowance')} could cancel the National Insurance.`;

const WEAR_NOTES = [
  `Depreciation spreads the cost of each thing evenly over the years it lasts, in today’s prices. Repairs start small and build up as things age. The lives start from published figures where there are some, but the repair costs are guesses.`,
  `Barrel saunas last ${link('10 to 20 years', 'https://sweatdecks.com/blogs/sauna-blog/how-long-does-sauna-last')}, so about 12 new on a busy public site. Second-hand ones are taken to be about 4 years old, leaving 8, and to need twice the repairs. The barrels need oiling ${link('once or twice a year', 'https://www.oceanic-saunas.co.uk/knowledge-hub/sauna-living-advice/how-long-do-timber-saunas-last-in-british-weather')}.`,
  `Sauna stoves are listed at ${link('15 to 25 years', 'https://teloswellness.co.uk/blogs/journal/sauna-heater-guide')}, which we take to mean home use. These burn about 1,300 hours a year, perhaps four times as much, so 5 years is assumed. Three new stoves and flues are put at £4,500 of the £24,000. Stones need changing ${link('at least once a year', 'https://huum.eu/education/how-frequently-should-sauna-rocks-be-replaced')}.`,
  `A wood-fired hot tub lasts ${link('10 to 20 years', 'https://baltresto.com/blog/how-long-does-a-wood-fired-hot-tub-last-maintenance-care-guide')} and willow hurdles ${link('5 to 7', 'https://wovenwood.co.uk/collections/willow-fencing')}. We use 10 and 6.`,
  'Volunteers do the repairs and general rebuilding, so those count materials only. The shed’s own roof, walls and veranda aren’t included, because who looks after them isn’t settled.',
  'An earlier version had £14,000 for insurance, marketing, utilities and repairs together. Repairs are now counted separately, so £11,000 is left for the rest. That split is a guess.'
];

// key, label, min, max, step, how to show it
const RUN = [['weekends', 'Weekends', 1, 6, 1, v => v], ['days', 'Days open each weekend', 1, 2, 1, v => v], ['sessions', 'Sessions each open day', 2, 8, 1, v => v], ['fill', 'Places filled', 0, 100, 1, v => v + '%']];
const PRICE = [['cost', 'To cover costs', 0, 30, .5, pence], ['trust', 'To Avon Wildlife Trust', 0, 15, .5, pence], ['friends', 'To Old Sneed Park', 0, 15, .5, pence]];
const slider = ([k, label, min, max, step]) => `<div class="fin-in"><label for="fin-${k}">${label}</label><output for="fin-${k}"></output>
  <input type="range" id="fin-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}"></div>`;

// Ways of opening to compare. The weekends, places filled and ticket stay as set
const PLANS = [['Both days, hire both, our own staff', {days: 2, sessions: 6, way: 'both'}], ['Both days, hire both, supplier’s staff', {days: 2, sessions: 6, way: 'staffed'}],
  ['One full day, hire both, supplier’s staff', {days: 1, sessions: 6, way: 'staffed'}], ['One morning, hire both, supplier’s staff', {days: 1, sessions: 3, way: 'staffed'}],
  ['One morning, an operator for a share', {days: 1, sessions: 3, way: 'operator'}]];

// What can happen to each set-up item. Anything not chosen by hand follows the budget
const CHOICES = [['buy', 'Buy'], ['give', 'Donated'], ['fund', 'Funded'], ['skip', 'Leave out']];

// The sums below follow the Features list: what is switched off there costs nothing here, and the other way round
const has = (phase, id) => features.isOn(phase, id), P1 = id => features.share('phase1', id);
// Things added by hand that have a price, as rows like those in items.js
const mine = phase => features.added(phase).filter(a => a.on && a.cost);
const minePop = () => mine('phase1').map(a => [`Added by you: ${a.name}${a.count > 1 ? `, ${a.count} of them` : ''}`, a.cost, '', false, a.id, false, 'fund', true]);
const mineYear = p => mine(p).map(a => [`Added by you: ${a.name}${a.count > 1 ? `, ${a.count} of them` : ''}`, a.cost, 'Priced as in another phase', false, 0, a.id]);
// Growth and the Vision are both worked out for a normal year
const YEARS = {growth: growth, phase2: vision};
const yearIn = (p, change) => YEARS[p](change, id => features.share(p, id), mineYear(p));

export function initFinance() {
  const btn = $('financebtn'), panel = document.createElement('section');
  panel.id = 'finance'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Finances');
  const run = {...START};
  let phase = 'phase1';
  let picks = {};
  // How the saunas are paid for: 'week', 'day', 'staffed' or 'operator'. Which saunas there are is the Features list's business, and the two together make a way in WAYS
  const CREWED = new Set(['staffed', 'operator']);   // someone else runs the saunas, whichever there are
  let mode = 'week';
  const way = (on = id => has('phase1', id)) => { const ten = on('sauna_blue'), five = on('sauna_black'), d = mode === 'day' ? 'day' : ''; return CREWED.has(mode) ? mode : ten && five ? 'both' + d : ten ? 'ten' + d : five ? 'five' + d : 'none'; };
  const modeOf = w => CREWED.has(w) ? w : WAYS[w].day ? 'day' : 'week';
  function setWay(w) { mode = modeOf(w); run.way = w; const {ten, five} = WAYS[w]; if (has('phase1', 'sauna_blue') !== !!ten) features.set('phase1', 'sauna_blue', !!ten); if (has('phase1', 'sauna_black') !== !!five) features.set('phase1', 'sauna_black', !!five); }
  const there = () => ({ten: P1('sauna_blue'), five: P1('sauna_black'), fire: has('phase1', 'fire')});
  let yearPeople = VISION.people;   // full-time people. Saved hours from when there was only one paid person are ignored
  const peopleIn = p => p === 'phase2' ? yearPeople : PEOPLE[p], year = (change = {}) => yearIn(phase, {people: peopleIn(phase), ...change});
  // Only sliders that were moved and items chosen by hand are saved, so the others follow the starting figures when those are updated
  const KEY = 'sauna-site-finance-v1';
  // Switches that were moved in the Features list are saved here too. The ones older versions of this page know, items left out of the Pop-up
  // and which saunas are hired, keep the form they always had
  const core = POPUP_ITEMS.filter(i => !i[7]).map(i => i[4]), TWO = ['sauna_blue', 'sauna_black'];
  const get = () => {
    const d = {}, f = features.get(), pop = {...f.phase1}, setup = {};
    run.way = way(id => pop[id] !== false);
    for (const k in START) if (run[k] !== START[k]) d[k] = run[k];
    if (yearPeople !== VISION.people) d.people = yearPeople;
    for (const [, , , , key] of POPUP_ITEMS) if (core.includes(key) && pop[key] === false) { setup[key] = 'skip'; delete pop[key]; } else if (picks[key]) setup[key] = picks[key];
    if (Object.keys(setup).length) d.setup = setup;
    if (!CREWED.has(mode)) TWO.forEach(id => delete pop[id]);
    if (run.way === 'none' && mode === 'day') d.day = true;
    f.phase1 = pop; const left = Object.fromEntries(Object.entries(f).filter(([, v]) => Object.keys(v || {}).length)); if (Object.keys(left).length) d.features = left;
    return d;
  };
  function set(d) {
    const num = (v, or, min, max) => typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : or;
    for (const [k, , min, max] of [...RUN, ...PRICE]) run[k] = num(d?.[k], START[k], min, max);
    run.way = Object.hasOwn(WAYS, d?.way) ? d.way : START.way; yearPeople = num(d?.people, VISION.people, 0, 2);
    mode = d?.day ? 'day' : modeOf(run.way);
    const pop = {...d?.features?.phase1};
    if (!CREWED.has(mode)) { if (!WAYS[run.way].ten) pop.sauna_blue = false; if (!WAYS[run.way].five) pop.sauna_black = false; }
    picks = {}; for (const [, , , , key, , , extra] of POPUP_ITEMS) { const c = d?.setup?.[key]; if (c === 'skip') { if (!extra) pop[key] = false; } else if (CHOICES.some(o => o[0] === c)) picks[key] = c; }
    features.load({...d?.features, phase1: pop});
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(get())); } catch (e) {} dispatchEvent(new Event('kiva-change')); };
  try { set(JSON.parse(localStorage.getItem(KEY))); } catch (e) {}

  panel.innerHTML = `<div class="fin-head"><h2>Finances</h2>
     <div class="seg" role="group" aria-label="Phase"><button data-fp="phase1">Pop-up</button><button data-fp="growth">Growth</button><button data-fp="phase2">Vision</button></div>
     <button class="ghost icon" id="finx" aria-label="Close finances"><svg><use href="#i-x"/></svg></button></div>
    <div class="fin-raised" aria-live="polite"><div class="lead"><span id="fintrustname"></span><strong id="fintrust"></strong></div>
     <div><span>For Old Sneed Park</span><b id="finfriends"></b></div><div><span id="finleftname"></span><b id="finleft"></b></div></div>
    <div class="fin-body">
     <p class="fin-warn">Estimate only. Nothing is agreed with either charity or with a sauna supplier.</p>
     <div id="finbudget" role="group" aria-labelledby="finbudgetname"><h3 id="finbudgetname"></h3><strong id="finbudgetsum" aria-live="polite"></strong>
      <p class="fin-note" id="finbudgettext"></p></div>
     <div class="fin-crew"><div class="fin-in" id="finhours"><label for="fin-paid" id="finpaidname"></label><output for="fin-paid"></output>
      <input type="range" id="fin-paid" min="0" max="2" step="0.5" aria-describedby="fincrew"></div><p id="fincrew" class="fin-note"></p></div>
     <div id="finrun">
      <h3>Ways to open</h3><div id="finplans"></div>
      <div class="fin-item"><label for="fin-way">Saunas</label><select id="fin-way">${Object.entries(WAYS).map(([k, w]) => `<option value="${k}">${w.name}</option>`).join('')}</select></div>
      ${RUN.map(slider).join('')}<p class="fin-note" id="finguests"></p>
      <h3 class="fin-ticket">Ticket price <output id="finprice"></output></h3>${PRICE.map(slider).join('')}
     </div>
     <div id="finyear"></div>
     <div id="finbuy"><h3>What to buy, and what to ask for</h3><div id="finfill"></div><div id="finitems"></div>
      <div class="fin-asks"><h3 id="finaskname"></h3><div id="finasks"></div><button id="fincopy">Copy the ask list</button><span id="fincopied" role="status"></span></div></div>
     <h3>Does it cover its costs?</h3><div id="fincover"></div>
     <div id="finwear"></div>
     <details><summary>Where the costs come from</summary><div id="fincosts"></div></details>
     <details id="finsetupbox"><summary>What set-up pays for</summary><div id="finsetup"></div></details>
     <details><summary>Cash, step by step</summary><div id="fincash"></div></details>
     <details><summary>What is assumed</summary><ul id="finnotes"></ul></details>
    </div>`;
  document.body.append(panel);
  const q = s => panel.querySelector(s);
  const table = rows => `<table><tbody>${rows.map(([n, v, c]) => `<tr${c ? ` class="${c}"` : ''}><th scope="row">${n}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;

  function cover(r, name, text) {
    const max = Math.max(r.income, r.spend, 1), bar = (n, v, c) => `<div class="fin-bar ${c}"><span>${n}</span><b>${gbp(v)}</b><i><em style="width:${v / max * 100}%"></em></i></div>`;
    q('#fincover').innerHTML = bar(name, r.income, '') + bar('Costs', r.spend, 'out') + `<p class="${r.left < 0 ? 'short' : ''}">${text}</p>`;
  }

  // Every item placed in the layout, how we would get it, and what is there but free
  function items(list, note) {
    q('#finsetup').innerHTML = `<p class="fin-note">${note}</p>` + table([...list.map(([n, v, how, listed]) => [n + (how ? `<small>${how}, ${listed ? 'from a listed price' : 'guess'}</small>` : ''), gbp(v)]), ['Total', gbp(sum(list)), 'sum']])
      + FREE[phase].map(t => `<p class="fin-note">${t}</p>`).join('');
  }

  // The most the run can spend on set-up, how the list fills it, and what is left to ask for
  let asks = '';
  function drawBudget(r, budget, plan) {
    const weekend = (r.costs.find(c => c[0] === 'Sauna hire')?.[1] || 0) / run.weekends, over = plan.left < -.5 && plan.spend > 0;
    $('finbudgetname').textContent = budget < 0 ? 'Support needed before any set-up' : 'You can spend on set-up';
    $('finbudgetsum').textContent = gbp(Math.abs(budget)); $('finbudgetsum').className = budget < 0 ? 'short' : '';
    $('finbudgettext').textContent = budget < 0 ? `Running costs take more than the tickets bring in, so all the set-up has to be given or funded too.${weekend ? ` A sponsor paying for one weekend’s sauna hire would add about ${gbp(weekend)}.` : ''}`
      : `What ${run.weekends === 1 ? 'one weekend earns' : `${run.weekends} weekends earn`} after running costs. Spend up to this and the Pop-up still breaks even, with both charities paid in full.`;
    const top = Math.max(budget, plan.spend, 1), pc = n => (Math.max(0, n) / top * 100).toFixed(1) + '%';
    q('#finfill').innerHTML = budget <= 0 && !plan.spend ? '' : `<div class="fin-fill" role="img" aria-label="${gbp(plan.spend)} spent of a ${gbp(Math.max(0, budget))} budget"><i style="width:${pc(plan.spend)}" class="${over ? 'over' : ''}"></i>${over && budget > 0 ? `<u style="left:${pc(budget)}"></u>` : ''}</div>
      <p class="fin-note">${gbp(plan.spend)} to buy, including ${SPARE * 100}% for surprises. ${over ? `<b class="short">That is ${gbp(-plan.left)} more than the budget.</b>` : `${gbp(plan.left)} of the budget is left.`}</p>`;
    const list = (must, title, extra = false) => `<h4>${title}</h4>` + plan.rows.filter(i => i.must === must && i.extra === extra).map(i => `<div class="fin-item ${i.state}"><label for="fin-pick-${i.key}">${i.name}<small>${gbp(i.cost)}${i.own && !(i.extra && i.state === 'skip') ? ', your choice' : ''}</small></label>
      <select id="fin-pick-${i.key}" data-pick="${i.key}">${CHOICES.map(([k, n]) => `<option value="${k}"${k === i.state ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`).join('');
    const focus = document.activeElement?.dataset?.pick;
    q('#finitems').innerHTML = `<p class="fin-note">Items are bought in this order while the budget lasts, and the rest go on the ask list. Change any of them. “Leave out” also takes it off the map, the same as switching it off in Features.</p>` + list(true, 'Can’t open without') + list(false, 'Makes it work well') + list(false, 'Optional extras', true)
      + (Object.keys(picks).length || plan.rows.some(i => i.own && !(i.extra && i.state === 'skip')) ? '<button id="finreset" class="ghost">Undo my choices</button>' : '');
    if (focus) q(`[data-pick="${focus}"]`)?.focus();
    const gap = Math.max(0, -budget), total = gap + plan.give + plan.fund, row = i => [i.name, gbp(i.cost)];
    $('finaskname').textContent = total ? `Ask list: ${gbp(total)}` : 'Nothing to ask for';
    q('#finasks').innerHTML = total ? table([...(gap ? [['Running costs the tickets don’t cover', gbp(gap)]] : []), ...plan.gives.map(i => [i.name + '<small>To be donated</small>', gbp(i.cost)]), ...plan.funds.map(i => [i.name + '<small>To be funded</small>', gbp(i.cost)])])
      : '<p class="fin-note">The budget covers everything on the list.</p>';
    $('fincopy').hidden = !total; $('fincopied').textContent = '';
    const lines = l => l.map(i => `- ${i.name} (worth about ${gbp(i.cost)})`).join('\n');
    asks = [`We’re planning a pop-up community sauna by the Portway in Bristol, to raise money for nature and introduce people to local nature reserves. It is a proposal, and nothing is agreed yet.`,
      `With ${run.weekends} weekend${run.weekends > 1 ? 's' : ''} at ${pence(run.cost + run.trust + run.friends)} a ticket and ${run.fill}% of places filled, we estimate it would raise ${gbp(r.trust + r.friends)} for two local nature charities. We’re looking for help worth about ${gbp(total)}.`,
      plan.gives.length && `Things that could be donated or lent:\n${lines(plan.gives)}`, plan.funds.length && `Things that need funding:\n${lines(plan.funds)}`,
      gap && `Running costs:\n- ${gbp(gap)} towards running it.${weekend ? ` One weekend’s sauna hire is about ${gbp(weekend)}.` : ''}`, 'All figures are estimates.'].filter(Boolean).join('\n\n');
  }

  // The same run opened in different ways, before any set-up. Pressing one sets the days, sessions and saunas
  function drawPlans() {
    q('#finplans').innerHTML = `<table class="fin-plans"><thead><tr><th scope="col"></th><th scope="col">For charity</th><th scope="col">Before set-up</th></tr></thead><tbody>${PLANS.map(([name, p], i) => {
      const x = popup({...run, ...p}, 0, {fire: has('phase1', 'fire')}), on = Object.keys(p).every(k => run[k] === p[k]), b = round(x.left);
      return `<tr class="${on ? 'on' : ''}"><th scope="row"><button data-plan="${i}" aria-pressed="${on}">${name}</button></th><td>${gbp(x.trust + x.friends)}</td><td class="${b < 0 ? 'short' : ''}">${b < 0 ? gbp(-b) + ' short' : b ? gbp(b) + ' over' : 'breaks even'}</td></tr>`;
    }).join('')}</tbody></table>`;
    const w = $('fin-way'); for (const o of w.options) { o.disabled = !!WAYS[o.value].day && run.days > 1; o.hidden = o.value === 'none' && run.way !== 'none'; }
    w.value = run.way;
  }

  // The Pop-up with what is switched on, and what that leaves to buy
  function pop(more = {}) {
    const now = {...run, way: way(), ...more}, budget = popup(now, 0, there()).budget, plan = setupPlan(budget, picks, P1, minePop());
    return {budget, plan, r: popup(now, plan.spend, there())};
  }
  function drawRun() {
    run.way = way();
    const {r, plan, budget} = pop();
    for (const [k, , min, max, , show] of [...RUN, ...PRICE]) {
      const el = $('fin-' + k); el.value = run[k]; el.style.setProperty('--p', (run[k] - min) / (max - min));
      el.setAttribute('aria-valuetext', show(run[k])); el.previousElementSibling.textContent = show(run[k]);
    }
    $('finprice').textContent = pence(r.price);
    $('finguests').textContent = `${Math.round(r.guests).toLocaleString('en-GB')} bookings out of ${r.places.toLocaleString('en-GB')} places, with ${r.seats} guests at once.`;
    drawPlans();
    // Fewest filled places, in whole percent, that would cover the costs at this price
    let full = null; for (let f = 1; f <= 100 && full === null; f++) if (popup({...run, fill: f}, 0, there()).left >= 0) full = f;
    // The cost share that would leave nothing for set-up but no gap either
    const even = popup(run, 0, there()).need, ways = `${even === null ? '' : `Covering the running costs needs about ${pence(Math.ceil(even * 2) / 2)} of each ticket. `}${full ? `Or ${full}% of places filled at this price.` : 'Filling every place would not be enough at this price.'}`;
    cover(r, `Cost share, ${pence(run.cost)} a booking`, r.left >= 0 ? `Costs and everything marked “Buy” are covered, with ${gbp(r.left)} left over to reinvest in the site.`
      : budget < 0 ? `${gbp(-r.left)} short${plan.spend ? `, counting ${gbp(plan.spend)} of set-up` : ' before any set-up'}, which someone would have to cover. ${ways}` : `${gbp(-r.left)} short, because more is marked “Buy” than the budget covers.`);
    drawBudget(r, budget, plan);
    q('#fincosts').innerHTML = table([...r.costs.map(([n, v]) => [n, gbp(v)]), ['Total', gbp(r.spend), 'sum']]);
    q('#fincash').innerHTML = `<p class="fin-note">Running total of the cost share, less costs.</p>` + table(r.cash.map((v, n) => [n ? `After weekend ${n}` : 'Set-up, before opening', gbp(v)])) + (plan.spend ? `<p class="fin-note">Set-up is paid for before any tickets are used, so someone has to put up that ${gbp(plan.spend)} first.</p>` : '');
    const off = Math.round(discount(run.weekends) * 100);
    q('#finnotes').innerHTML = [
      `Half a full-time person, ${PEOPLE.phase1 * FULL_TIME} hours a weekend, runs the sessions, including lighting up and closing. They are paid only for the weekends it opens. A second person at every session isn’t counted. Volunteers build, maintain and improve the site. Our own organising time isn’t counted.`,
      `Published hire prices don’t include anyone to run the saunas. A host from the hire company is put at £${HOST} an hour, what ${link('one sauna club pays', 'https://www.wildsaunaclub.co.uk/blog/were-looking-for-sauna-hosts')} its self-employed hosts. ${link('One Scottish supplier', 'https://www.saunaonwheels.co.uk/prices')} lists £285 a day without a host and from £385 with one. No supplier has confirmed a price.`,
      `With a sauna operator, it brings, heats, cleans and staffs its own saunas and keeps £${OPERATOR.toFixed(2)} of each ticket. That share is a guess, and no operator has been asked. One Bristol mobile sauna ${link('charges £12 a person', 'https://sites.google.com/view/stoneandsteam/faqs')} at its own sessions, and operators often ${link('give a site 10 to 15% of takings', 'https://discuss.britishsaunasociety.org.uk/t/operating-a-sauna-in-the-uk-securing-land-site-agreements/119')}.`,
      `A one-day hire is put at ${DAY * 100}% of a weekend’s, because ${link('one supplier', 'https://thesauna.co.uk/')} lists £250 for one day and £450 for two.`,
      `Assumed sauna hire for a weekend: £${TEN} for the ten-seater, and about £${FIVE} for the five-seater, scaled from published hire prices for the two sizes. Neither is a quote.`,
      `Booking more weekends takes off 5% for each extra one, up to 20%${off ? ` (${off}% here)` : ''}. The size of the discount is a guess.`,
      'Delivery is 90p a mile for each trailer, one 32-mile trip every weekend. The hire is assumed to include a cold plunge.',
      ...(mode !== 'operator' ? [...FIRE(r.logs, run.weekends * run.days, false, r.saunas), 'The hire may come with some firewood, which would lower this. It is charged in full here.'] : ['The operator buys its own firewood. Only the fire pit’s is counted here.']),
      'The string lights need a socket at the shed, which hasn’t been checked. Their £60 is a guess for a 50 m low-voltage string with a timer. The Pop-up has no lamps on its paths, so anyone clearing up after sunset needs a torch.',
      TEAM,
      'Set-up prices are the least each thing can sensibly cost. They depend on finding cheap furniture, scrap timber and pallets. The shower is cold, and guests bring their own towels, drinks and flasks. Garden chairs, tea things, a check-in desk and most of the woven and wildlife features are optional extras and aren’t counted. Insurance, the first aid and fire kit, and mats to stop the trailers sinking are kept.', ...FREE.phase1,
      `The changing areas are four ${link('3.7 × 2.7 m cotton canvas sheets, £14 each', 'https://www.screwfix.com/p/heavy-duty-cotton-twill-dust-sheet-12-x-9/42620')}, plus battens, hooks and flame-retardant spray. An insurer may ask for certified flame-retardant canvas, which costs more.`,
      'The canvas over the graffiti is four more of the same sheets, about £56, with eyelets, cord and battens. It is tied to the eaves, so nothing is fixed to the boards.',
      `Woodchip is 17 m³, about six small tipper loads. Tree surgeons ${link('often give it away', 'https://www.chiprun.co.uk/')}, so this is £25 a load towards delivery. If each load cost £75, it would be £450. In ${link('500-litre bags at £128', 'https://www.screwfix.com/p/hallstone-play-grade-wood-chippings-500ltr/583HA')} it would be about ${gbp(35 * 128)}.`,
      TAGS,
      `A typical UK sauna fills ${TYPICAL} of its places over a year, so 60% is hopeful, though weekends do better.`,
      'Not included: business rates, or any planning or ecology work.'
    ].map(t => `<li>${t}</li>`).join('');
    return r;
  }

  // What one session makes, then wear and tear: the yearly bill, when replacements fall due, and what wears fastest
  const names = list => list.map(p => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const yearText = y => `<b>Year ${y.year}: ${gbp(y.repairs + y.replace)}</b>. ${gbp(y.repairs)} of repairs and ${gbp(y.replace)} of replacements: ${names(y.due.slice(0, 3))}${y.due.length > 3 ? `, plus ${y.due.length - 3} smaller` : ''}.`;
  let wearAt = 5;
  function drawWear(r) {
    const w = r.worn, top = Math.max(...w.years.map(y => y.repairs + y.replace)), h = n => (n / top * 100).toFixed(2) + '%';
    const peak = w.years.find(y => y.repairs + y.replace === top), ten = w.years.slice(0, 10).reduce((t, y) => t + y.repairs + y.replace, 0);
    const one = r.session, p = n => (n < 0 ? '−£' : '£') + Math.abs(n).toFixed(2), row = (n, v, c = '') => `<tr class="${c}"><th scope="row">${n}</th><td>${p(v)}</td><td>${one.guests ? p(v / one.guests) : '–'}</td></tr>`;
    let least = null; for (let g = 1; g <= r.v.seats && least === null; g++) if (year({fill: g / r.v.seats * 100}).left >= 0) least = g;
    q('#finwear').innerHTML = `<h3>Margin per session</h3>
      <p class="fin-note">An average session has ${Math.round(one.guests)} guests, and there are ${one.runs} a year. The charities’ shares aren’t included.</p>
      <table class="fin-per"><thead><tr><th scope="col"></th><th scope="col">A session</th><th scope="col">A guest</th></tr></thead><tbody>
      ${row('Income', one.income, 'sum')}${one.costs.map(([n, c]) => row(n, c, n === 'Depreciation' ? 'dep' : '')).join('')}${row('Total costs', one.spend, 'sum')}${row(`Margin, ${one.income ? Math.round(one.left / one.income * 100) : 0}%`, one.left, one.left < 0 ? 'sum short' : 'sum')}</tbody></table>
      <p class="fin-note">${least ? `It breaks even at about ${least} guests a session.` : 'It would not break even with every seat filled.'} Depreciation is the same however many come, so fuller sessions spread it further.</p>
      <details><summary>Repairs and replacements, year by year</summary>
      <p class="fin-note">The bill averages ${gbp(r.bill)} a year: ${gbp(w.wear)} of depreciation and ${gbp(w.repairs)} of repairs. The real bill is uneven: the first ten years come to ${gbp(ten)}, then year ${peak.year} alone costs ${gbp(top)}, when the ${names(peak.due.slice(0, 2))} are due. Setting the average aside every year covers it.</p>
      <div class="fin-key"><span><i class="new"></i>Replacements</span><span><i></i>Repairs</span><span><i class="line"></i>Average, ${gbp(r.bill)}</span></div>
      <div class="fin-years" role="group" aria-label="Maintenance bill in each of the first ${w.years.length} years"><u style="bottom:${h(r.bill)}"></u>${w.years.map(y => `<button data-wy="${y.year}" aria-label="Year ${y.year}, ${gbp(y.repairs + y.replace)}"><i class="new" style="height:${h(y.replace)}"></i><i style="height:${h(y.repairs)}"></i></button>`).join('')}</div>
      <div class="fin-axis" aria-hidden="true">${w.years.map(y => `<span>${y.year === 1 || y.year % 5 === 0 || y === peak ? y.year : ''}</span>`).join('')}</div>
      <p class="fin-note" id="finwearyear" aria-live="polite"></p></details>
      <details><summary>What wears out, and how fast</summary>
      <p class="fin-note">The average for each year, repairs and replacements together.</p>${table([...w.groups.map(g => [`${g.name}<small>${cap(g.lives.map(p => `${p.name} ${p.life} year${p.life > 1 ? 's' : ''}`).join(', '))}</small>`, gbp(g.wear + g.repairs)]), ['Total a year', gbp(r.bill), 'sum']])}
      <p class="fin-note">If everything wore out a third faster, the bill would be about ${gbp(r.bill * 4 / 3)} a year, leaving ${gbp(r.left - r.bill / 3)} of profit.</p></details>`;
    showYear(wearAt);
  }
  function showYear(n) {
    wearAt = n; q('#finwearyear').innerHTML = yearText(year().worn.years[n - 1]);
    panel.querySelectorAll('[data-wy]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.wy === n));
  }

  // When the set-up is paid back, and what the Trust gets each year up to then and after
  const span = y => y === null ? 'payback' : y < 10 ? `${y.toFixed(1)} years` : `${Math.round(y)} years`;
  function paidBack(r) {
    const head = '<h3>Paying back the set-up</h3>', rough = [40, 50].map(fill => [fill, year({fill})]);
    if (r.payback === null) return head + `<p class="fin-note">Costs aren’t covered, so the ${gbp(r.open)} of set-up is never paid back and no profit reaches the Trust.</p>`;
    const last = Math.min(Math.ceil(r.payback) + 1, 10), rows = Array.from({length: last}, (_, i) => r.year(i + 1));
    return head + `<p class="fin-note">The set-up costs about ${gbp(r.open)}. A profit of ${gbp(r.left)} a year pays it back in about <b>${span(r.payback)}</b>. After that all the profit goes to the Trust, on top of its £${r.v.trust} a ticket${r.v.members ? ' and the memberships' : ''}.</p>
      <table class="fin-per"><thead><tr><th scope="col"></th><th scope="col">Still to pay back</th><th scope="col">To the Trust</th></tr></thead><tbody>${rows.map(y => `<tr class="${y.owed ? '' : 'sum'}"><th scope="row">Year ${y.year}${y.year - 1 >= r.payback ? ' onwards' : ''}</th><td>${gbp(y.owed)}</td><td>${gbp(y.trust)}</td></tr>`).join('')}</tbody></table>
      <p class="fin-note">${rough.map(([f, x]) => x.payback === null ? `At ${f}% full it is never paid back` : `At ${f}% full it takes about ${span(x.payback)}, then the Trust gets ${gbp(x.trustAfter)} a year`).join('. ')}.</p>`;
  }

  function drawYear() {
    const r = year(), v = r.v, G = phase === 'growth', low = year({fill: 40}), n = x => (Math.round(x / 10) * 10).toLocaleString('en-GB');
    q('#finyear').innerHTML = paidBack(r) + `<h3>A normal year</h3>` + table([
      ['Bookings', n(r.guests)], ['Normal ticket', pence(r.price)], ...(v.members ? [['Trust members’ ticket', pence(v.memberPrice)]] : []),
      [`£${v.trust} from each normal ticket, to the Trust`, gbp(r.fromTickets)], ...(v.members ? [[`${v.members} memberships at £${v.membership} a month, to the Trust`, gbp(r.fromMembers)]] : []),
      [`£${v.friends} from each normal ticket, to Old Sneed Park`, gbp(r.friends)]]) +
      `<p class="fin-note">If only 40% of places were filled, the Trust would get ${gbp(low.trust)}, Old Sneed Park ${gbp(low.friends)}, and costs would be ${low.left < 0 ? `${gbp(-low.left)} short` : 'covered'}.</p>`;
    cover(r, G ? 'Cost share and the stall' : 'Cost share, member tickets and food', `${r.left < 0 ? `${gbp(-r.left)} short each year, which someone would have to cover.` : `Costs are covered, and the ${gbp(r.left)} left over each year pays back the set-up, then goes to the Trust. That is after depreciation and repairs.`}`);
    q('#fincosts').innerHTML = table([...r.costs.map(([a, b]) => [a, gbp(b)]), ['Total a year', gbp(r.spend), 'sum']]);
    items(r.items, `About ${gbp(G ? reused(id => has('phase1', id), GROWTH_ITEMS) : kept(id => has('growth', id)))} of this is already there from ${G ? 'the Pop-up' : 'Growth'}. Anything switched off in Features isn’t counted.`);
    drawWear(r);
    // Cash pays each year's real repairs and replacements, not the even share set aside
    const open = r.open; let run = -open;
    const after = r.worn.years.slice(0, 5).map(y => [`After year ${y.year}`, gbp(run += r.left + r.bill - y.repairs - y.replace - r.year(y.year).profit)]);
    q('#fincash').innerHTML = `<p class="fin-note">Running total, before any grant or sponsor. Each year pays for the repairs and replacements that fall in it. Once the set-up is paid back the profit goes to the Trust, so what stays here is the fund for later replacements.</p>` + table([['Set-up and saunas', gbp(-open)], ...after]);
    if (G) { q('#finnotes').innerHTML = [
      'Growth is what a summer of volunteer days could have ready for October 2027. It runs until the Vision is built, two or three years later.',
      `${v.seats ? `${v.seats} guests at once in one barrel sauna` : 'No sauna'}, ${v.sessions} sessions a day, ${v.days} days a week, ${v.weeks} weeks a year, ${v.fill}% full. A typical UK sauna fills ${TYPICAL}. It closes for 12 weeks, for holidays, building and the worst of the weather. The weeks are a guess.`,
      TEAM,
      'Volunteers build, plant and maintain. Their travel and food aren’t counted.',
      'The barrel sauna is second hand, at about £8,000: £3,600 for the barrel, £1,500 for a new stove and flue, £2,300 for the base, flue fitting and delivery, and £600 to repair it. No UK price for a used 10-seater was found.',
      `The willow panels are seven ${link('hurdles at about £92 each', 'https://wovenwood.co.uk/collections/willow-fencing')}, plus about £150 of feet and stakes. They stand on the ground and hold no soil, so nothing is dug near the newt pond. They hide the road but hardly quieten it. The soil goes in for the Vision, once an ecologist has agreed.`,
      `The stall takes about £${v.foodTakings} a day and pays us ${v.foodCut * 100}%, or ${gbp(r.food)} a year. That is a guess.`,
      `Insurance, marketing and utilities are put at ${gbp(v.fixed)} a year, a guess.`,
      'Surveys and planning advice are put at £2,500, a guess. A site open all year may need planning permission, which a few pop-up weekends may not.',
      ...FIRE(r.logs, v.weeks * v.days, false, v.stoves),
      `VAT isn’t charged below ${link('£90,000 of sales a year', 'https://www.gov.uk/how-vat-works/vat-thresholds')}. Sales here are ${gbp(r.sales)}.`,
      WEAR_NOTES[0], TAGS,
      'Profit pays back this set-up first, then goes to the Trust, the same rule as in the Vision. Anything saved towards building the Vision would come out of that.',
      'Not included: rent, business rates, loan interest and grants.'
    ].map(t => `<li>${t}</li>`).join(''); return r; }
    q('#finnotes').innerHTML = [
      `${v.seats} guests at once in ${v.stoves === 1 ? 'one barrel sauna' : `${['no', '', 'two', 'three'][v.stoves] ?? v.stoves} barrel saunas`}, ${v.sessions} sessions a day, ${v.days} days a week, ${v.weeks} weeks a year, ${v.fill}% full. A typical UK sauna fills ${TYPICAL}.`,
      `A Trust member books ${v.visits} times a year: the first at £${r.price}, the rest at £${v.memberPrice.toFixed(2)}. All of the £${v.membership} goes to the Trust and all of the £${v.memberPrice.toFixed(2)} covers costs, so member bookings add nothing for Old Sneed Park.`,
      ...WEAR_NOTES,
      `The saunas are second hand, at about £8,000 each: £3,600 for the barrel, £1,500 for a new stove and flue, £2,300 for the base, flue fitting and delivery, and £600 to repair it. The barrel is half the price of a new one, listed at ${link('£7,210 without a stove', 'https://www.wooden-me.uk/product/sauna-barrel-5-9m-d1-97-with-changing-room/')}. ${link('A US guide', 'https://restoresuite.com/blogs/blog/what-is-a-used-sauna-worth')} says used ones fetch 30% to 50% after 3 to 5 years. No UK price for a used 10-seater was found. New ones would be about £11,000 each.`,
      `VAT takes a sixth of sales once they pass ${link('£90,000 a year', 'https://www.gov.uk/how-vat-works/vat-thresholds')}. It is counted on the whole ticket, because the charity parts aren’t optional (${link('HMRC on donations', 'https://www.gov.uk/hmrc-internal-manuals/vat-supply-and-consideration/vatsc06110')}). An accountant should check this.`,
      `${CREW} people on every shift, plus ${v.organising} hours a week of organising. Paid hours go to running sessions first. Volunteers build and look after the site on top, and their travel and food aren’t counted.`,
      TEAM,
      `Full time is ${FULL_TIME} hours a week, paid for the ${v.weeks} weeks it is open plus holiday pay. A year-round salary for the other ${52 - v.weeks} weeks, sickness cover and recruitment aren’t counted.`,
      'Set-up counts materials and equipment, with volunteers doing the general building work. Water, power, drainage and stove fitting stay in, as they need qualified people, and so does planning and ecology advice. Water and power are the least certain: it depends on what already reaches the shed. The lamps and the tea urn need power.',
      `The two food stalls take £${v.foodTakings} a day between them and pay us ${v.foodCut * 100}%, or ${gbp(r.food)} a year.`,
      TAGS,
      `Listed prices used: ${link('twin composting toilets, £8,895', 'https://www.waterlesstoilets.co.uk/toilets/woowoo-gt-wooden-cabin-double-cubicle/')}; ${link('wood-fired hot tub, £3,595', 'https://www.layzeeliving.co.uk/products/large-200cm-wood-fired-hot-tub-external-heater-fibreglass-liner')}; ${link('timber stall, £1,733', 'https://www.tuin.co.uk/kiosk-basic/')}; ${link('large log cabin, £15,000 to £30,000', 'https://www.checkatrade.com/blog/cost-guides/garden-room-cost-guide/')}; ${link('metal plunge tub, £599', 'https://www.decathlon.co.uk/p/mp/steel-ice-bath-5ft-galvanised-stock-tank/5b2cab6a-c157-4e41-8bc3-73b73b293832/c249')}; ${link('picnic table, £264', 'https://charlesbentley.com/garden-living/superior-wooden-picnic-table-fscr-certified.html')}; ${link('native shrubs, £1.91 each', 'https://www.grasslands.co.uk/products/dogwood-hedging-bare-root-60-100-cm-delivery-jan-feb')}; ${link('floorboards, £44 a m²', 'https://www.wickes.co.uk/Wickes-PTG-Floorboards-21-x-137-x-3000mm-Pack-5/p/178237')}; ${LISTED}.`,
      `The willow wall is about £4,950 of hurdles, £450 of posts and 38 m³ of soil at ${link('£25 to £60 a tonne', 'https://topsoilfinder-co-uk.pages.dev/areas/bristol')}. Clean spare soil from a local building job could be much cheaper.`,
      `The mural is paint only, with a volunteer artist. A paid one, at ${link('£130 to £150 a m²', 'https://www.checkatrade.com/blog/cost-guides/mural-painting-cost/')}, would cost about £5,500.`,
      ...FIRE(r.logs, v.weeks * v.days, true),
      `Hot tub water treatment and emptying the toilets are put at ${gbp(r.upkeep)} a year.`,
      'Profit is what is left after all costs, including the money set aside for wear and tear. It pays back the set-up first, then all of it goes to the Trust. Grants or gifts towards the set-up would bring that forward. Tax on profit isn’t counted.',
      'Not included: rent, business rates, loan interest and grants.'
    ].map(t => `<li>${t}</li>`).join('');
    return r;
  }

  function draw() {
    const pop = phase === 'phase1';
    panel.querySelectorAll('[data-fp]').forEach(b => { const on = b.dataset.fp === phase; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('finrun').hidden = !pop; $('finyear').hidden = $('finwear').hidden = $('finsetupbox').hidden = pop; $('finbudget').hidden = $('finbuy').hidden = !pop;
    const r = pop ? drawRun() : drawYear();
    const t = r.team, el = $('fin-paid');
    $('finhours').hidden = phase !== 'phase2';   // only the Vision's staffing can be changed
    if (pop) $('fincrew').innerHTML = t.paid ? `<b>Half a full-time person runs the sessions.</b> That is ${t.paid} paid hours a weekend, about ${gbp(t.cost * r.weeks)} for the run. ${t.gap ? `The other ${t.gap} hour${t.gap === 1 ? '' : 's'} of the ${t.running} needed ${t.gap === 1 ? 'is' : 'are'} for one of us to cover. ` : ''}Volunteers build, maintain and improve the site.`
      : t.host ? `<b>The hire company’s host runs every session.</b> That is ${t.host} hours a weekend, about ${gbp(t.host * HOST * r.weeks)} for the run. Volunteers build, maintain and improve the site.`
      : '<b>The operator’s own staff run every session.</b> Volunteers build, maintain and improve the site.';
    else if (phase === 'growth') $('fincrew').innerHTML = `<b>One full-time person runs every session.</b> That takes ${t.running} of the ${FULL_TIME} hours in their week, and costs ${gbp(t.cost * r.weeks)} a year. Volunteers build, maintain and improve the site.`;
    else {
      $('finpaidname').textContent = 'Full-time paid staff';
      el.value = t.people; el.style.setProperty('--p', t.people / el.max); el.previousElementSibling.textContent = t.people;
      el.setAttribute('aria-valuetext', `${t.people} full time, ${t.paid} hours a week`);
      $('fincrew').innerHTML = (t.gap ? `<b>Paid staff cover ${t.paid} of the ${t.running} running hours a week.</b> Volunteers would have to run the other ${t.gap}.` : `<b>Paid staff run every session</b>, two at a time. That takes ${t.running} of their ${t.paid} hours a week.`)
        + ` ${t.gap ? `The ${t.rest - t.gap} hours of organising are unpaid too.` : `The rest goes on organising, which leaves ${t.rest} hours of that unpaid.`} ${t.paid ? `They cost ${gbp(t.cost * r.weeks)} a year.` : ''}`;
    }
    const per = pop ? '' : '<small> a year</small>';
    $('fintrust').innerHTML = gbp(r.trust) + per; $('finfriends').textContent = gbp(r.friends);
    $('fintrustname').textContent = pop ? 'Raised for Avon Wildlife Trust' : r.left > 0 ? 'For Avon Wildlife Trust at first' : 'For Avon Wildlife Trust';
    $('finleftname').textContent = r.left < 0 ? 'Costs fall short by' : pop ? 'Reinvested in the site' : `To the Trust after ${span(r.payback)}`;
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
    if (b.dataset.wy) showYear(+b.dataset.wy);
    if (b.dataset.plan) { const p = PLANS[b.dataset.plan][1]; Object.assign(run, p); setWay(p.way); draw(); save(); q(`[data-plan="${b.dataset.plan}"]`).focus(); }
    if (b.id === 'finreset') { picks = {}; features.reset('phase1', POPUP_ITEMS.map(i => i[4])); draw(); save(); q('#finitems select').focus(); }
    if (b.id === 'fincopy') navigator.clipboard.writeText(asks).then(() => { $('fincopied').textContent = 'Copied. Paste it into an email.'; }, () => { $('fincopied').textContent = 'Couldn’t copy here.'; });
    if (b.id === 'finx') { toggle(false); btn.focus(); }
    // The map follows the panel, so the figures and the layout always match
    if (b.dataset.fp) { phase = b.dataset.fp; draw(); if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`).click(); q('.fin-body').scrollTop = 0; }
  });
  panel.addEventListener('input', e => {
    if (e.target.id === 'fin-paid') { yearPeople = +e.target.value; draw(); save(); return; }
    const k = e.target.dataset.k; if (k) { run[k] = +e.target.value; if (run.days > 1 && mode === 'day') mode = 'week'; draw(); save(); }
  });
  panel.addEventListener('change', e => { if (e.target.id === 'fin-way') { setWay(e.target.value); draw(); save(); return; } const k = e.target.dataset.pick; if (k) { const v = e.target.value; if (v === 'skip') delete picks[k]; else { picks[k] = v; if (POPUP_ITEMS.some(i => i[4] === k)) picks = Object.fromEntries(POPUP_ITEMS.filter(i => picks[i[4]]).map(i => [i[4], picks[i[4]]])); } features.set('phase1', k, v !== 'skip'); draw(); save(); } });
  for (const on of ['pointerover', 'focusin']) panel.addEventListener(on, e => { const b = e.target.closest('[data-wy]'); if (b && +b.dataset.wy !== wearAt) showYear(+b.dataset.wy); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
  $('phases').addEventListener('click', e => { const p = e.target.closest('button')?.dataset.p; if (!panel.hidden && (p === 'phase1' || p in YEARS) && p !== phase) { phase = p; draw(); } });
  // Switched in the Features list, or something was added or deleted on the map
  addEventListener('kiva-features', () => { if (!panel.hidden) draw(); save(); });
  // The few figures the Features panel shows under its title
  const summary = p => { if (p in YEARS) { const r = yearIn(p, {people: peopleIn(p)}); return {setup: r.open, trust: r.trust, left: r.left, payback: r.payback}; }
    if (p !== 'phase1') return null;
    const {r, plan} = pop(), on = plan.rows.filter(i => i.state !== 'skip'); return {setup: on.reduce((t, i) => t + i.cost, 0), trust: r.trust, before: r.left + plan.spend, states: Object.fromEntries(plan.rows.map(i => [i.key, i.state]))}; };
  window.kivaFinance = {get, summary, gbp, set: d => { set(d); if (!panel.hidden) draw(); save(); }};
}
