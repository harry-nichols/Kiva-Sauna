// The Finances button and its panel, which sits beside the map. The sums are in model.js; finance.css uses the colours from ui.css.
import {START, SEATS, TEN, FIVE, ONCE, HOST, SAUNAS, KIT, discount, popup, vision} from './model.js?v=3';

const $ = id => document.getElementById(id);
const round = n => Math.abs(n) >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10;   // estimates, so no false precision
const gbp = n => { const r = round(n); return (r < 0 ? '−£' : '£') + Math.abs(r).toLocaleString('en-GB'); };
const pence = n => '£' + (Number.isInteger(n) ? n : n.toFixed(2));
const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const WAGE = link('real Living Wage', 'https://www.livingwage.org.uk/calculating-real-living-wage-london-and-rest-uk-2026');
const GUIDE = link('Saunista', 'https://saunista.co.uk/start-a-sauna-business'), TYPICAL = link('about a third', 'https://bookasession.org/guides/how-saunas-run-2026');

// key, label, min, max, step, how to show it
const RUN = [['weekends', 'Weekends', 1, 6, 1, v => v], ['sessions', 'Sessions a day, Saturday and Sunday', 6, 8, 1, v => v], ['fill', 'Places filled', 0, 100, 1, v => v + '%']];
const PRICE = [['cost', 'To cover costs', 0, 30, .5, pence], ['trust', 'To Avon Wildlife Trust', 0, 15, .5, pence], ['friends', 'To Old Sneed Park', 0, 15, .5, pence]];
const slider = ([k, label, min, max, step]) => `<div class="fin-in"><label for="fin-${k}">${label}</label><output for="fin-${k}"></output>
  <input type="range" id="fin-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}"></div>`;

export function initFinance() {
  const btn = $('financebtn'), panel = document.createElement('section');
  panel.id = 'finance'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Finances');
  const run = {...START};
  let phase = 'phase1';

  panel.innerHTML = `<div class="fin-head"><h2>Finances</h2>
     <div class="seg" role="group" aria-label="Phase"><button data-fp="phase1">Pop-up</button><button data-fp="phase2">Vision</button></div>
     <button class="ghost icon" id="finx" aria-label="Close finances"><svg><use href="#i-x"/></svg></button></div>
    <div class="fin-raised" aria-live="polite"><div class="lead"><span>Raised for Avon Wildlife Trust</span><strong id="fintrust"></strong></div>
     <div><span>For Old Sneed Park</span><b id="finfriends"></b></div><div><span id="finleftname"></span><b id="finleft"></b></div></div>
    <div class="fin-body">
     <p class="fin-warn">Estimate only. Nothing is agreed with either charity or with a sauna supplier.</p>
     <div id="finrun">
      ${RUN.map(slider).join('')}<p class="fin-note" id="finguests"></p>
      <h3 class="fin-ticket">Ticket price <output id="finprice"></output></h3>${PRICE.map(slider).join('')}
     </div>
     <div id="finyear"></div>
     <h3>Does it cover its costs?</h3><div id="fincover"></div>
     <details><summary>Where the costs come from</summary><div id="fincosts"></div></details>
     <details id="finkit"><summary>What set-up pays for</summary><div id="finsetup"></div></details>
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

  function drawRun() {
    const r = popup(run);
    for (const [k, , min, max, , show] of [...RUN, ...PRICE]) {
      const el = $('fin-' + k); el.value = run[k]; el.style.setProperty('--p', (run[k] - min) / (max - min));
      el.setAttribute('aria-valuetext', show(run[k])); el.previousElementSibling.textContent = show(run[k]);
    }
    $('finprice').textContent = pence(r.price);
    $('finguests').textContent = `${Math.round(r.guests).toLocaleString('en-GB')} bookings out of ${r.places.toLocaleString('en-GB')} places, with ${SEATS} guests at once.`;
    // Fewest filled places, in whole percent, that would cover the costs at this price
    let full = null; for (let f = 1; f <= 100 && full === null; f++) if (popup({...run, fill: f}).left >= 0) full = f;
    cover(r, `Cost share, ${pence(run.cost)} a booking`, r.left >= 0 ? `Costs are covered, and the ${gbp(r.left)} left over is reinvested in the site, for maintenance and repairs.`
      : `${gbp(-r.left)} short, which someone would have to cover. ${r.need === null ? '' : `Breaking even needs about ${pence(Math.ceil(r.need * 2) / 2)} of each ticket for costs. `}${full ? `Or ${full}% of places filled at this price.` : 'Filling every place would not be enough at this price.'}`);
    q('#fincosts').innerHTML = table([...r.costs.map(([n, v]) => [n, gbp(v)]), ['Total', gbp(r.spend), 'sum']]);
    q('#fincash').innerHTML = `<p class="fin-note">Running total of the cost share, less costs.</p>` + table(r.cash.map((v, n) => [n ? `After weekend ${n}` : 'Set-up, before opening', gbp(v)]));
    const off = Math.round(discount(run.weekends) * 100);
    q('#finnotes').innerHTML = [
      `Assumed sauna hire for a weekend: £${TEN} for the ten-seater, and about £${FIVE} for the five-seater, scaled from published hire prices for the two sizes. Neither is a quote.`,
      `Booking more weekends takes off 5% for each extra one, up to 20%${off ? ` (${off}% here)` : ''}. The size of the discount is a guess.`,
      'Delivery is 90p a mile for each trailer, one 32-mile trip every weekend. The hire is assumed to include a cold plunge and some firewood.',
      `One paid host at the ${WAGE} of £14.10 an hour plus 15%. A second host would add about ${gbp(run.weekends * 2 * (run.sessions * 1.25 + 2.5) * HOST)}.`,
      'Organising is 5 hours a weekend at £23. If it is done unpaid, take that off.',
      `One-off set-up of ${gbp(ONCE.reduce((t, [, v]) => t + v, 0))}: ${ONCE.map(([n, v]) => `${n.toLowerCase()} £${v}`).join(', ')}.`,
      `A typical UK sauna fills ${TYPICAL} of its places over a year, so 60% is hopeful, though weekends do better.`,
      'Not included: business rates, parking changes, the road noise wall, or any planning or ecology work.'
    ].map(t => `<li>${t}</li>`).join('');
    return r;
  }

  function drawYear() {
    const r = vision(), v = r.v, low = vision({fill: 40}), n = x => (Math.round(x / 10) * 10).toLocaleString('en-GB');
    q('#finyear').innerHTML = `<h3>A normal year</h3>` + table([
      ['Bookings', n(r.guests)], ['Normal ticket', pence(r.price)], ['Trust members’ ticket', pence(v.memberPrice)],
      [`£${v.trust} from each normal ticket, to the Trust`, gbp(r.fromTickets)], [`${v.members} memberships at £${v.membership} a month, to the Trust`, gbp(r.fromMembers)],
      [`£${v.friends} from each normal ticket, to Old Sneed Park`, gbp(r.friends)]]) +
      `<p class="fin-note">If only 40% of places were filled, the Trust would get ${gbp(low.trust)}, Old Sneed Park ${gbp(low.friends)}, and costs would be ${low.left < 0 ? `${gbp(-low.left)} short` : 'covered'}.</p>`;
    cover(r, 'Cost share, member tickets and food', `${r.left < 0 ? `${gbp(-r.left)} short each year, which someone would have to cover.` : `Costs are covered, and the ${gbp(r.left)} left over each year is reinvested in the site, for maintenance and repairs.`} It also needs about ${gbp(r.setup + r.saunas)} to set up, which no part of the ticket pays for.`);
    q('#fincosts').innerHTML = table([...r.costs.map(([a, b]) => [a, gbp(b)]), ['Total a year', gbp(r.spend), 'sum']]);
    q('#finsetup').innerHTML = table([...SAUNAS, ...KIT].map(([a, b]) => [a, gbp(b)]).concat([['Total', gbp(r.setup + r.saunas), 'sum']]));
    const open = r.setup + r.saunas, cash = r.left + r.wear;
    q('#fincash').innerHTML = `<p class="fin-note">Running total, before any grant or sponsor. Wear on the saunas and hot tub isn’t cash, so it isn’t counted here.</p>` + table([['Set-up and saunas', gbp(-open)], ...[1, 2, 3].map(y => [`After year ${y}`, gbp(-open + cash * y)])]);
    q('#finnotes').innerHTML = [
      `${v.seats} guests at once across four saunas, ${v.sessions} sessions a day, ${v.days} days a week, ${v.weeks} weeks a year, ${v.fill}% full. A typical UK sauna fills ${TYPICAL}.`,
      `A Trust member books ${v.visits} times a year: the first at £${r.price}, the rest at £${v.memberPrice.toFixed(2)}. All of the £${v.membership} goes to the Trust and all of the £${v.memberPrice.toFixed(2)} covers costs, so member bookings add nothing for Old Sneed Park.`,
      `The saunas are bought and wear out over 10 years. The trailer saunas are priced at £21,500 plus VAT for each 8 places (${GUIDE}). A barrel sauna for 6 to 8 is listed at ${link('£5,781 without a stove', 'https://finnmarksauna.com/products/thermo-wood-barrel-sauna-large')}, so £8,000 each allows for the stove, base and delivery.`,
      `VAT takes a sixth of sales once they pass ${link('£90,000 a year', 'https://www.gov.uk/how-vat-works/vat-thresholds')}. It is counted on the whole ticket, because the charity parts aren’t optional (${link('HMRC on donations', 'https://www.gov.uk/hmrc-internal-manuals/vat-supply-and-consideration/vatsc06110')}). An accountant should check this.`,
      `Two paid hosts at the ${WAGE} of £14.10 an hour plus 15%, and ${v.manager} hours a week of organising. A third host would add about ${gbp(v.weeks * v.days * (v.sessions * 1.25 + 2.5) * HOST)} a year.`,
      `The two food stalls take £${v.foodTakings} a day between them and pay us ${v.foodCut * 100}%, or ${gbp(r.food)} a year.`,
      `No set-up cost has a quote. Listed prices behind some of them: ${link('twin composting toilets, £8,895', 'https://www.waterlesstoilets.co.uk/toilets/woowoo-gt-wooden-cabin-double-cubicle/')}; ${link('wood-fired hot tub, £3,595', 'https://www.layzeeliving.co.uk/products/large-200cm-wood-fired-hot-tub-external-heater-fibreglass-liner')}; ${link('timber stall, £1,733', 'https://www.tuin.co.uk/kiosk-basic/')}; ${link('large log cabin, £15,000 to £30,000', 'https://www.checkatrade.com/blog/cost-guides/garden-room-cost-guide/')}. Bases, delivery and fitting are guesses on top.`,
      `Firewood is £20 a day for each sauna and £20 for the hot tub and fire pit. Hot tub water treatment and emptying the toilets are put at ${gbp(v.upkeep)} a year.`,
      'Any money left after costs is reinvested in the site, for maintenance and repairs.',
      'Not included: rent, business rates, loan interest and grants.'
    ].map(t => `<li>${t}</li>`).join('');
    return r;
  }

  function draw() {
    const pop = phase === 'phase1';
    panel.querySelectorAll('[data-fp]').forEach(b => { const on = b.dataset.fp === phase; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('finrun').hidden = !pop; $('finyear').hidden = pop; $('finkit').hidden = pop;
    const r = pop ? drawRun() : drawYear(), per = pop ? '' : '<small> a year</small>';
    $('fintrust').innerHTML = gbp(r.trust) + per; $('finfriends').textContent = gbp(r.friends);
    $('finleftname').textContent = r.left < 0 ? 'Costs fall short by' : 'Reinvested in the site';
    $('finleft').textContent = gbp(Math.abs(r.left)); $('finleft').className = r.left < 0 ? 'short' : '';
  }

  const mapPhase = () => document.querySelector('#phases button.on')?.dataset.p;
  function toggle(on) {
    if (on && $('noise') && !$('noise').hidden) $('noisebtn').click();   // they share the same corner
    if (on) { const p = mapPhase(); phase = p === 'phase2' ? p : 'phase1'; draw(); }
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
    if (b.id === 'finx') { toggle(false); btn.focus(); }
    // The map follows the panel, so the figures and the layout always match
    if (b.dataset.fp) { phase = b.dataset.fp; draw(); if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`).click(); q('.fin-body').scrollTop = 0; }
  });
  panel.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { run[k] = +e.target.value; draw(); } });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
  $('phases').addEventListener('click', e => { const p = e.target.closest('button')?.dataset.p; if (!panel.hidden && (p === 'phase1' || p === 'phase2') && p !== phase) { phase = p; draw(); } });
}
