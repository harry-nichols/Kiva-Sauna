// The Finances button and its panel. The sums are in model.js; styles in finance.css use the colours from ui.css.
import {CASES, SETUP, MONTHS, VAT_AT, year, run, breakEven, investment} from './model.js?v=1';

const $ = id => document.getElementById(id);
const gbp = n => (n < 0 ? '−£' : '£') + Math.abs(Math.round(n)).toLocaleString('en-GB');
// Estimates, so headline figures are rounded to the nearest hundred
const about = n => gbp(Math.round(n / 100) * 100);
const NAMES = {phase1: 'Pop-up', phase2: 'Vision'}, CASE = {cautious: 'Cautious', middle: 'Middle', strong: 'Strong'};

const LINK = {
  wild: ['Wildwood Sauna', 'https://wildwoodsauna.co/'],
  run: ['Session: how saunas run in 2026', 'https://bookasession.org/guides/how-saunas-run-2026'],
  index: ['Saunista UK sauna index, Oct 2026', 'https://saunista.co.uk/sauna-index'],
  start: ['Saunista start-up calculator', 'https://saunista.co.uk/start-a-sauna-business'],
  guide: ['Saunista guide', 'https://saunista.co.uk/start-a-sauna-business/guide'],
  yard: ['Bristol Sauna Yard listing', 'https://woodfiredsaunas.co.uk/sauna/bristol-sauna-yard'],
  biz: ['Wood Fired Saunas start-up guide', 'https://woodfiredsaunas.co.uk/guides/how-to-start-a-sauna-business-uk'],
  wage: ['Living Wage Foundation 2026-27', 'https://www.livingwage.org.uk/calculating-real-living-wage-london-and-rest-uk-2026'],
  van: ['Food truck costs UK 2026', 'https://menuthere.com/en-gb/guides/food-truck-cost-uk'],
  trailer: ['Food trailer costs 2026', 'https://mobcater.com/how-much-does-it-cost-to-start-a-food-trailer/'],
  vat: ['GOV.UK VAT thresholds', 'https://www.gov.uk/how-vat-works/vat-thresholds'],
  give: ['GOV.UK company gifts to charity', 'https://www.gov.uk/tax-limited-company-gives-to-charity/donating-money'],
  tax: ['GOV.UK Corporation Tax rates', 'https://www.gov.uk/corporation-tax-rates'],
  fee: ['Planning fees from 8 Dec 2026', 'https://assets.publishing.service.gov.uk/media/6af1a985bdaa07fdf9470e18/Planning_fees_national_increases_from_8_December_2026.pdf'],
  days28: ['Temporary use of land rules', 'https://legislation.gov.uk/uksi/2015/596/schedule/2/part/4/crossheading/class-b-temporary-use-of-land']
};
const a = k => `<a href="${LINK[k][1]}" target="_blank" rel="noopener">${LINK[k][0]}</a>`;

// key, label, min, max, step, how to show it, sourced?, note, only in this phase
const INPUTS = [
  ['price', 'Price per guest', 8, 30, 1, v => '£' + v, 1, {phase1: `UK median is £15 (${a('index')}). Bristol Sauna Yard charges £12 for 75 minutes (${a('yard')}).`, phase2: `UK median is £15 (${a('index')}). The middle Vision case assumes guests pay £18 for a bigger site with food.`}],
  ['fill', 'Places filled', 10, 80, 1, v => v + '%', 1, {phase1: `A typical UK sauna fills about a third of its places over the year (${a('run')}).`, phase2: `A typical UK sauna fills about a third (${a('run')}). The middle Vision case assumes 40%, which is better than typical.`}],
  ['seats', 'Guests at once', 5, 45, 5, v => v, 0, {phase1: `Wildwood's two saunas seat 10 and 5 (${a('wild')}).`, phase2: 'One more ten-seat sauna than the pop-up. The number isn’t settled.'}],
  ['days', 'Days open a week', 1, 7, 1, v => v, 1, `Most UK saunas open 4 days a week (${a('guide')}).`],
  ['sessions', 'Sessions a day', 2, 9, 1, v => v, 0, 'Hour-long sessions with 15 minutes between them.'],
  ['hire', 'Sauna hire a week', 100, 2500, 5, v => gbp(v), 0, `Wildwood lists £245 and £195 plus delivery for one standard hire, with multi-day discounts (${a('wild')}). The middle case assumes that £440 buys a whole week of both on a long hire, so it needs a real quote. Changing the number of guests scales this too.`],
  ['staff', 'Paid hosts on each shift', 0.5, 4, 0.5, v => v, 0, `Paid the real Living Wage, £14.10 an hour (${a('wage')}), plus 15% for holiday pay and pension.`],
  ['share', 'Profit that goes to the Trust', 0, 100, 5, v => v + '%', 0, 'Not agreed with anyone. 100% shows the most it could be.'],
  ['food', 'Food and coffee takings a day', 0, 2500, 50, v => gbp(v), 1, `Both trailers together. A food van might take £200 to £450 on a quiet weekday and £500 to £1,140 at a busy market (${a('trailer')}, ${a('van')}).`, 'phase2'],
  ['cut', 'Share of food takings we keep', 0, 30, 1, v => v + '%', 1, `One guide puts pitch fees at 12% of takings for a weekend market and 20% for a festival (${a('van')}).`, 'phase2'],
  ['weeks', 'Weeks open a year', 4, 52, 1, v => v, 0, `Starting in October. Using land for more than 28 days a year normally needs planning permission (${a('days28')}).`],
  ['extras', 'Drinks and towels per guest', 0, 8, 0.5, v => '£' + v.toFixed(2), 0, '40% of it goes on stock and laundry.'],
  ['manager', 'Hours a week running it', 0, 40, 1, v => v, 0, 'Bookings, rotas and accounts. Costed at £20 an hour plus 15%.'],
  ['fixed', 'Fixed costs a year', 1000, 40000, 500, v => gbp(v), 0, `Insurance, marketing, repairs, accounts, water, power and waste. Insurance alone runs £300 to £1,200 (${a('biz')}).`],
  ['setup', 'Setup cost, without saunas', 5000, 200000, 500, v => gbp(v), 0, `No quotes yet. Includes a £732 planning fee for change of use (${a('fee')}) and advice at £1,000 to £3,000 (${a('biz')}).`]
];
const FIRST = 8;   // the rest sit under "More assumptions"

const COSTS = {vat: 'VAT', staff: 'Hosts', hire: 'Sauna hire', manager: 'Running it', fuel: 'Firewood', supplies: 'Cleaning, towels, drinks', fixed: 'Insurance, marketing, repairs', wear: 'Wear on bought saunas', fees: 'Card and booking fees', tax: 'Corporation Tax'};

export function initFinance() {
  const btn = $('financebtn'), d = document.createElement('dialog');
  d.id = 'finance'; d.setAttribute('aria-labelledby', 'fintitle');
  let phase = 'phase1', which = {phase1: 'middle', phase2: 'middle'}, inputs = {};
  for (const p in CASES) inputs[p] = {...CASES[p].middle};
  const now = () => inputs[phase];
  const changed = () => { const c = CASES[phase][which[phase]]; return Object.keys(c).some(k => c[k] !== now()[k]); };

  const field = ([k, label, min, max, step, , sourced, note, only]) => `<div class="fin-in" data-in="${k}"${only ? ` data-only="${only}"` : ''}>
    <label for="fin-${k}">${label}</label><output for="fin-${k}"></output>
    <input type="range" id="fin-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" aria-describedby="fin-${k}-n">
    <p id="fin-${k}-n"><b class="${sourced ? 'src' : ''}">${sourced ? 'Source found' : 'Assumed'}</b> <span>${typeof note === 'string' ? note : ''}</span></p></div>`;

  d.innerHTML = `<div class="fin-top">
     <h2 id="fintitle" tabindex="-1" autofocus>Finances</h2>
     <div class="seg" id="finphase" role="group" aria-label="Phase"><button data-fp="phase1">Pop-up</button><button data-fp="phase2">Vision</button></div>
     <div class="fin-mini" aria-hidden="true"><small>For the Trust</small><b></b></div>
     <button class="ghost icon" id="finx" aria-label="Close finances"><svg><use href="#i-x"/></svg></button>
    </div>
    <div class="fin-body"><div class="fin-main">
     <section class="fin-hero" aria-live="polite"><h3>Profit that could go to Avon Wildlife Trust, in a normal year</h3><strong id="finbig"></strong><p id="finsub"></p></section>
     <div class="fin-cases" id="fincases" role="group" aria-label="Case">${Object.entries(CASE).map(([k, n]) => `<button data-fc="${k}"><small>${n}</small><b></b></button>`).join('')}</div>
     <p class="fin-warn">Early estimate, not a forecast. Nothing here has been agreed with Avon Wildlife Trust or Wildwood Sauna, and there are no quotes yet.</p>
     <dl class="fin-tiles" id="fintiles"></dl>
     <section><h3>Where a normal year’s money goes</h3><div id="finbars"></div></section>
     <section><h3>Running cash over three years</h3><p class="fin-cap">Starts at the setup cost, before anything is given away.</p><div id="finline"></div></section>
     <section><h3>What changes the profit most</h3><ul id="finmoves"></ul></section>
     <details><summary>Cash month by month, first year</summary><div class="fin-scroll" id="finmonths"></div></details>
     <details><summary>What the setup cost covers</summary><div id="finsetup"></div></details>
     <details><summary>How it is worked out, and what is left out</summary><div class="fin-notes">
      <p>The first three months of the opening year run at 60%, 75% and 90% of normal. Winter months are set up to 20% above average and summer up to 25% below. Both are assumptions, as no published UK monthly figures were found.</p>
      <p>Firewood is £20 a day for every 7 or 8 places, based on £4,160 a year for one sauna open 4 days a week. Card and booking fees are 2% plus £20 a month (${a('start')}). Cleaning supplies are £3 a session for each sauna (${a('guide')}), counted as two saunas.</p>
      <p>Once sales pass £${VAT_AT.toLocaleString('en-GB')} a year, VAT takes a sixth of the price guests pay (${a('vat')}). VAT that could be claimed back on costs isn’t counted, so the real figure may be a little better.</p>
      <p>A company pays no Corporation Tax on profit it gives to a charity, as long as the gift meets the rules (${a('give')}). Profit it keeps is taxed at 19% up to £50,000 and more above that (${a('tax')}).</p>
      <p>Buying is priced at £21,500 plus VAT for each 8 places (${a('guide')}), written off over 10 years.</p>
      <p><b>Left out:</b> rent to the Trust, business rates, loan interest, grants, private hire and memberships, sponsorship, and any limits that planning or the reserve puts on opening. Food traders pay their own costs.</p></div></details>
    </div>
    <aside class="fin-side"><div class="fin-sidehead"><h3>Change the assumptions</h3><button id="finreset" hidden>Reset</button></div>
     <div class="seg" id="finbuy" role="group" aria-label="Saunas"><button data-b="0">Hire the saunas</button><button data-b="1">Buy them</button></div>
     ${INPUTS.slice(0, FIRST).map(field).join('')}
     ${INPUTS.filter(i => i[8]).map(field).join('')}
     <details><summary>More assumptions</summary>${INPUTS.slice(FIRST).filter(i => !i[8]).map(field).join('')}</details>
    </aside></div>`;
  document.body.append(d);
  const q = s => d.querySelector(s), all = s => d.querySelectorAll(s);

  const press = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  const short = n => n < 0 ? `${about(-n)} short` : about(n);

  function bars(i, y) {
    const list = Object.entries({...y.costs, tax: y.tax}).filter(([, v]) => v > 0).sort((p, r) => r[1] - p[1]);
    const kept = y.profit - y.trust - y.tax, max = Math.max(y.sales, ...list.map(l => l[1]));
    const row = (n, v, c) => `<div class="fin-bar ${c}"><span>${n}</span><i><em style="width:${Math.max(.4, v / max * 100)}%"></em></i><b>${about(v)}</b></div>`;
    q('#finbars').innerHTML = row(y.food ? 'Sales, with food share' : 'Sales', y.sales, 'in') + list.map(([k, v]) => row(COSTS[k], v, '')).join('')
      + (y.profit < 0 ? row('Shortfall', -y.profit, 'bad') : row('For the Trust', y.trust, 'good') + (i.share < 100 ? row('Kept in the business', Math.max(0, kept), '') : ''));
  }

  function chart(r) {
    const W = 600, H = 220, L = matchMedia('(max-width:720px)').matches ? 74 : 58, R = 14, T = 14, B = 26, lo = Math.min(...r.line), hi = Math.max(0, ...r.line), raw = (hi - lo) / 4;
    const p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * p10).find(s => s >= raw), y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step;
    const x = m => L + m / 36 * (W - L - R), yy = v => T + (y1 - v) / (y1 - y0) * (H - T - B), k = v => v === 0 ? '£0' : (v < 0 ? '−£' : '£') + Math.abs(v) / 1000 + 'k';
    let g = ''; for (let v = y0; v <= y1 + 1; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${yy(v)}" y2="${yy(v)}" class="${Math.abs(v) < 1 ? 'zero' : ''}"/><text x="${L - 8}" y="${yy(v) + 4}" text-anchor="end">${k(Math.round(v))}</text>`;
    const pts = r.line.map((v, m) => `${x(m).toFixed(1)},${yy(v).toFixed(1)}`).join(' ');
    q('#finline').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Running cash: starts at ${about(r.line[0])}, ends year three at ${about(r.line[36])}.">
      ${g}${[1, 2, 3].map(n => `<text x="${x(n * 12 - 6)}" y="${H - 6}" text-anchor="middle">Year ${n}</text>`).join('')}
      <polygon points="${x(0)},${yy(0)} ${pts} ${x(36)},${yy(0)}"/><polyline points="${pts}"/>
      ${r.paid ? `<circle cx="${x(r.paid)}" cy="${yy(r.line[r.paid])}" r="5"/>` : ''}<g class="cur" visibility="hidden"><line y1="${T}" y2="${H - B}"/><circle r="5"/></g></svg><p class="fin-read"></p>`;
    const svg = q('#finline svg'), cur = q('#finline .cur'), read = q('#finline .fin-read');
    const rest = () => { cur.setAttribute('visibility', 'hidden'); read.textContent = r.paid ? `Setup is paid back in month ${r.paid}. After three years: ${about(r.line[36])}.` : `Setup isn’t paid back within three years. It is still ${about(-r.line[36])} behind.`; };
    rest();
    svg.onpointermove = e => {
      const b = svg.getBoundingClientRect(), m = Math.max(0, Math.min(36, Math.round(((e.clientX - b.left) / b.width * W - L) / (W - L - R) * 36)));
      cur.setAttribute('visibility', 'visible'); cur.firstChild.setAttribute('x1', x(m)); cur.firstChild.setAttribute('x2', x(m));
      cur.lastChild.setAttribute('cx', x(m)); cur.lastChild.setAttribute('cy', yy(r.line[m]));
      read.textContent = m ? `After month ${m} (${MONTHS[(m - 1) % 12]}, year ${Math.ceil(m / 12)}): ${about(r.line[m])}` : `Before opening: ${about(r.line[0])}`;
    };
    svg.onpointerdown = svg.onpointermove; svg.onpointerleave = rest;
  }

  function moves(i, y) {
    const tries = [
      ['5 more places in every 100 filled', {fill: i.fill + 5}], ['£1 more per guest', {price: i.price + 1}],
      ['One more paid host on every shift', {staff: i.staff + 1}], ['One more day open a week', i.days < 7 && {days: i.days + 1}],
      ['Hire £100 a week cheaper', !i.buy && i.hire > 100 && {hire: i.hire - 100}],
      ['Buying the saunas instead of hiring', !i.buy && {buy: true}]
    ].filter(t => t[1]).map(([n, c]) => { const t = year({...i, ...c}); return [n, t.profit - y.profit, t.vat && !y.vat, c.buy && investment({...i, ...c}) - investment(i)]; });
    tries.sort((p, r) => Math.abs(r[1]) - Math.abs(p[1]));
    q('#finmoves').innerHTML = tries.map(([n, v, vat, spend]) => `<li><span>${n}${vat ? '<small>Takes sales past the VAT threshold</small>' : spend ? `<small>Needs about ${about(spend)} more at the start</small>` : ''}</span><b>${v >= 0 ? '+' : ''}${about(v)} a year</b></li>`).join('');
  }

  function draw() {
    const i = now(), r = run(i), y = r.steady, be = breakEven(i), lost = y.profit < 0;
    all('[data-fp]').forEach(b => press(b, b.dataset.fp === phase));
    all('[data-fc]').forEach(b => {
      const on = b.dataset.fc === which[phase]; press(b, on);
      const v = year(on ? i : CASES[phase][b.dataset.fc]); b.querySelector('b').textContent = v.profit < 0 ? 'Loses money' : about(v.trust);
      b.querySelector('small').textContent = CASE[b.dataset.fc] + (on && changed() ? ', edited' : '');
    });
    all('[data-b]').forEach(b => press(b, !!+b.dataset.b === i.buy));
    const big = lost ? '£0' : about(y.trust);
    q('#finbig').textContent = big; q('.fin-mini b').textContent = big; q('.fin-hero').classList.toggle('none', lost);
    const per = y.trust / y.guests;
    q('#finsub').textContent = lost ? `This case runs ${about(-y.profit)} short each year, so there is nothing to give. ${be ? `It would need ${be}% of places filled to cover its costs.` : ''}`
      : `${per >= .01 ? `About £${per.toFixed(2)} from every visit. ` : ''}${r.trust3 >= 50 ? `Over the first three years, ${about(r.trust3)} once the setup cost is paid back.` : 'But the setup cost would not be paid back within three years, unless a grant or sponsor covers it.'}`;
    q('#fintiles').innerHTML = [
      ['To set up', about(r.spend), i.buy ? 'including buying saunas' : 'saunas hired, not bought'],
      ['Sales a year', about(y.sales), y.vat ? `VAT takes ${about(y.costs.vat)} of it` : 'under the VAT threshold'],
      ['Guests a year', (Math.round(y.guests / 10) * 10).toLocaleString('en-GB'), `${Math.round(y.guests / y.places * 100)}% of ${(Math.round(y.places / 100) * 100).toLocaleString('en-GB')} places`],
      ['Setup paid back', r.paid ? `Month ${r.paid}` : 'Over 3 years', be ? `breaks even at ${be}% full` : 'doesn’t break even']
    ].map(([n, v, s]) => `<div><dt>${n}</dt><dd>${v}<small>${s}</small></dd></div>`).join('');
    bars(i, y); chart(r); moves(i, y);

    const table = (h, rows) => `<table><thead><tr>${h.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(c => `<tr>${c.map((t, n) => n ? `<td>${t}</td>` : `<th scope="row">${t}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
    q('#finmonths').innerHTML = table(['Month', 'Guests', 'Money in', 'Money out', 'Left', 'Running total'],
      [['Setup', '', '', about(r.spend), about(-r.spend), about(-r.spend)], ...r.one.months.map((m, n) => [MONTHS[n], Math.round(m.guests), about(m.sales), about(m.out), about(m.net), about(r.line[n + 1])])]);
    const scale = i.setup / CASES[phase].middle.setup;
    q('#finsetup').innerHTML = table(['Item', 'Assumed cost'], [...SETUP[phase].map(([n, v]) => [n, about(v * scale)]), ...(i.buy ? [['Buying the saunas', about(r.spend - i.setup)]] : []), ['<b>Total</b>', `<b>${about(r.spend)}</b>`]]);

    for (const [k, , min, max, , show, , note, only] of INPUTS) {
      const el = q(`[data-in=${k}]`), inp = $('fin-' + k);
      el.hidden = (only && only !== phase) || (k === 'hire' && i.buy);
      inp.value = i[k]; inp.style.setProperty('--p', (i[k] - min) / (max - min)); inp.setAttribute('aria-valuetext', show(i[k]));
      el.querySelector('output').textContent = show(i[k]);
      if (typeof note !== 'string') el.querySelector('p span').innerHTML = note[phase];
    }
    $('finreset').hidden = !changed();
  }

  d.addEventListener('click', e => {
    if (e.target === d) return d.close();   // a click on the backdrop
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'finx') return d.close();
    if (b.dataset.fp) phase = b.dataset.fp;
    else if (b.dataset.fc) { which[phase] = b.dataset.fc; inputs[phase] = {...CASES[phase][b.dataset.fc]}; }
    else if (b.dataset.b) now().buy = !!+b.dataset.b;
    else if (b.id === 'finreset') inputs[phase] = {...CASES[phase][which[phase]]};
    draw();
  });
  d.addEventListener('input', e => { if (e.target.dataset.k) {
    const i = now(), k = e.target.dataset.k, v = +e.target.value;
    if (k === 'seats') i.hire = Math.min(2500, Math.max(100, Math.round(i.hire * v / i.seats / 5) * 5));
    i[k] = v; draw();
  } });
  // The 3D scene listens for keys to walk about, so keep them in here
  d.addEventListener('keydown', e => e.stopPropagation());
  btn.addEventListener('click', () => {
    const p = document.querySelector('#phases button.on')?.dataset.p; if (p in CASES) phase = p;
    draw(); d.showModal(); d.scrollTop = 0; d.querySelector('.fin-body').scrollTop = 0;
  });
}
