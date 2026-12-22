// The Transformation plan button and its panel beside the map. The projects are in packages.js, the sums in sums.js.
import {NEEDS, LEVELS} from './permissions.js?v=1';
import {STEPS, WHO, DAY, DATES} from './packages.js?v=3';
import {ITEMS, ORDER, plan, standard} from './sums.js?v=5';

const $ = id => document.getElementById(id);
const round = n => n >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 5) * 5;
const gbp = n => '£' + round(n).toLocaleString('en-GB');
const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], YEAR = 2027;
const month = m => `${MONTHS[Math.floor(m) % 12]}`, dated = m => `${month(m)} ${YEAR + Math.floor(m / 12)}`;
const span = ([a, b]) => { const from = Math.floor(a), to = Math.ceil(b) - 1; return from === to ? dated(from) : `${Math.floor(from / 12) === Math.floor(to / 12) ? month(from) : dated(from)} to ${dated(to)}`; };
const ASSUMED = [
  `Hours are all the volunteers’ time added together, estimated job by job. A work day is ${DAY} useful hours for each person. Woodchip uses a listed ${link('0.07 m³ a barrow', 'https://conservationhandbooks.com/footpaths-introduction/surfacing/planning-and-organising/')} at about 8 minutes a load. Track the first few days and correct the rest.`,
  'Costs are the same ones as in Finances, and follow what is switched on in the Features list. Volunteers aren’t paid, so “Made” items are materials only. Tools are borrowed.',
  `Newt surveys: ${link('ponds from mid-March to mid-June, the water DNA test from mid-April to the end of June', 'https://www.ecologybydesign.co.uk/ecology-resources/great-crested-newts-surveys-and-district-level-licensing')}. The site is within 250 m of a pond with a newt record, where ${link('harm is normally rated medium to high', 'https://www.gov.uk/guidance/great-crested-newts-surveys-and-mitigation-for-development-projects')}.`,
  `Grants: ${link('Quartet Express', 'https://quartetcf.org.uk/grants/express-grant-programme/')} gives up to £5,000 in 8 to 12 weeks. ${link('Awards for All', 'https://tnlcommunityfund.org.uk/funding/programmes/national-lottery-awards-for-all-england')} gives up to £20,000 in up to 16 weeks. ${link('Bristol’s local infrastructure fund', 'https://www.bristol.gov.uk/files/documents/11327-local-community-infrastructure-levy-and-s106-timeline-2026-2027/file')} decides in the winter. The group applying has to be constituted, and none has been asked yet. The full list is in Finances.`,
  `Planning: land can be used for something else for ${link('28 days a year, but not within the grounds of a building', 'https://legislation.gov.uk/uksi/2015/596/schedule/2/part/4/crossheading/class-b-temporary-use-of-land?view=plain')}. Only the council can say whether this site counts. The planning fees are ${link('the ones from 8 December 2026', 'https://assets.publishing.service.gov.uk/media/6af1a985bdaa07fdf9470e18/Planning_fees_national_increases_from_8_December_2026.pdf')}, and rise by 3.5% on 1 April 2027.`,
  `Safety: the ${link('CDM rules cover all construction work', 'https://www.hse.gov.uk/construction/CDM/2015/buildingcontrol.htm')}, and a job over 500 person-days has to be reported to HSE.`,
  'Under 18s use hand tools with their own leaders. Power tools, roofs, heavy lifting and fire are for trained adults. That is this plan’s rule: each group’s own rules come first.',
  'Nothing here is agreed with the Trust, the council, the Scouts or any school.'
];

export function initPlan() {
  const btn = $('planbtn'), panel = document.createElement('section');
  panel.id = 'plan'; panel.className = 'glass'; panel.hidden = true; panel.setAttribute('aria-label', 'Transformation plan');
  const KEY = 'sauna-site-plan-v1'; let phase = ORDER[0], people = 10, who = '', open = new Set();
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.people >= 4 && d.people <= 25) people = Math.round(d.people); } catch (e) {}
  const share = (p, key) => window.kivaFeatures ? window.kivaFeatures.share(p, key) : +standard(p, key);

  panel.innerHTML = `<div class="plan-head"><h2>Transformation plan</h2><button class="ghost icon" id="planx" aria-label="Close the plan"><svg><use href="#i-x"/></svg></button></div>
    <div class="seg plan-steps" role="group" aria-label="Step">${ORDER.map(p => `<button data-step="${p}">To ${STEPS[p].name}</button>`).join('')}</div>
    <div class="plan-sum" aria-live="polite"><div><b id="planhours"></b><span>volunteer hours</span></div><div><b id="plandays"></b><span id="plandaysname"></span></div><div><b id="plancost"></b><span>to pay for</span></div></div>
    <div class="plan-body">
     <h3 id="plantitle"></h3><p class="plan-when" id="planwhen"></p><p class="plan-text" id="plantext"></p>
     <div class="plan-in"><label for="planpeople">People at each work day</label><output for="planpeople" id="planpeopleout"></output><input type="range" id="planpeople" min="4" max="25" step="1"><p id="planfit" class="plan-note"></p></div>
     <details id="planneeds"><summary><span>What the law needs, and what it doesn’t</span></summary><div></div></details>
     <h3>When</h3><div id="planbars"></div>
     <div class="plan-pick"><h3>Projects</h3><select id="planwho" aria-label="Show projects for"><option value="">For everyone</option>${Object.entries(WHO).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
     <div id="planlist"></div>
     <h3>Dates that decide the rest</h3><dl id="plandates"></dl>
     <details><summary>What is assumed</summary><ul id="plannotes">${ASSUMED.map(t => `<li>${t}</li>`).join('')}</ul></details>
     <button id="plancopy">Copy this step as text</button><span id="plancopied" role="status"></span>
    </div>`;
  document.body.append(panel);
  const q = s => panel.querySelector(s);

  // A bar for each project across the step's months. Pressing one opens the project below
  function bars(r, s) {
    const n = s.to - s.from, at = m => ((m - s.from) / n * 100).toFixed(2) + '%', every = n > 12 ? 6 : 1, ticks = [];
    for (let m = Math.ceil(s.from / every) * every; m < s.to; m += every) ticks.push(m);
    q('#planbars').innerHTML = `<div class="plan-axis" aria-hidden="true">${ticks.map(m => `<span style="left:${at(m)}">${month(m)}${every > 1 ? ` ${String(YEAR + Math.floor(m / 12)).slice(2)}` : ''}</span>`).join('')}</div>
      <div class="plan-rows"><div class="plan-grid" aria-hidden="true">${ticks.map(m => `<i style="left:${at(m)}"></i>`).join('')}${s.marks.map(([m]) => `<u style="left:${at(m)}"></u>`).join('')}</div>
      ${r.projects.map(p => { const [a, b] = p.bar; return `<button data-go="${p.id}" class="${p.off ? 'off' : p.desk ? 'desk' : ''}" title="${p.name}, ${span(p.bar)}"><span>${p.name}</span><b><em style="left:${at(a)};width:${((b - a) / n * 100).toFixed(2)}%"></em></b></button>`; }).join('')}</div>
      <p class="plan-note"><i class="plan-key"></i>${{phase1: 'The four April weekends the Pop-up is open.', growth: 'The October launch.', phase2: 'The Vision opens.'}[phase]}</p>`;
  }

  const saysDays = n => `${n} work day${n === 1 ? '' : 's'}`;
  const jobRow = j => `<li><b>${j.name}</b>${j.hours ? `<span>${j.hours} h</span>` : '<span></span>'}${j.parts ? `<ul>${j.parts.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
    ${j.need ? `<p>${j.need}</p>` : ''}${j.item ? `<p>${j.cost ? `${j.from ? j.from + ', ' : ''}${gbp(j.cost)}` : 'Nothing more to buy'}${j.kept ? `, with ${gbp(j.kept)} saved by what is already there` : ''}</p>` : ''}</li>`;
  function card(p) {
    const size = p.desk ? 0 : Math.ceil(p.hours / (people * DAY) * 2) / 2;
    return `<details class="plan-card${p.off ? ' off' : ''}" id="plan-${p.id}"${open.has(p.id) ? ' open' : ''}><summary><span><b>${p.name}</b><small>${p.off ? 'Switched off in Features' : `${span(p.bar)}`}</small></span><span class="plan-nums"><b>${p.hours} h</b><small>${p.cost ? gbp(p.cost) : 'no cost'}</small></span></summary>
      <p>${p.goal}</p><div class="plan-tags">${p.who.map(w => `<span>${WHO[w]}</span>`).join('')}</div>
      <dl><dt>People at once</dt><dd>${p.crew}</dd>${size ? `<dt>Size</dt><dd>About ${size === .5 ? 'half a work day' : saysDays(size)} for ${people} people</dd>` : ''}${p.first ? `<dt>Comes after</dt><dd>${p.first}</dd>` : ''}</dl>
      <ol>${p.list.map(jobRow).join('')}</ol>${p.care ? `<p class="plan-care"><b>Take care</b> ${p.care}</p>` : ''}
      <div class="plan-acts">${p.see ? `<button data-see="${p.id}">Show on the map</button>` : ''}<button data-copy="${p.id}">Copy for a group</button></div></details>`;
  }

  // Must do, sensible and can skip, with who can do it free and who has the last word
  const needs = p => `<p class="plan-note">Checked on 22 December 2026. This is research, not legal advice. Only the names after “Confirm with” can say for certain.</p>` + Object.entries(LEVELS).map(([k, [name, text]]) => `<h4>${name}</h4><p class="plan-note">${text}</p><ul class="plan-needs ${k}">${NEEDS[p][k].map(n => `<li><b>${n.what}</b><p>${n.why}</p>${
    n.free || n.ask || n.source ? `<p class="plan-note">${[n.free && `${n.free}.`, n.ask && `Confirm with: ${n.ask.replace(/^The /, 'the ').replace(/^An /, 'an ')}.`, n.source && link(...n.source)].filter(Boolean).join(' ')}</p>` : ''}</li>`).join('')}</ul>`).join('');

  let now = null;
  function draw() {
    const s = STEPS[phase], r = now = plan(phase, people, share), key = document.activeElement?.closest?.('#plan [data-step], #plan [data-go]');
    panel.querySelectorAll('[data-step]').forEach(b => { b.classList.toggle('on', b.dataset.step === phase); b.setAttribute('aria-pressed', b.dataset.step === phase); });
    $('planhours').textContent = (r.site + r.desk).toLocaleString('en-GB'); $('plandays').textContent = r.need; $('plancost').textContent = gbp(r.cost);
    $('plandaysname').textContent = `work days, ${people} people`;
    $('plantitle').textContent = s.title; $('planwhen').textContent = s.when; $('plantext').textContent = s.text;
    $('planpeople').value = people; $('planpeople').style.setProperty('--p', (people - 4) / 21); $('planpeopleout').textContent = people;
    $('planfit').innerHTML = r.fits ? `${r.site.toLocaleString('en-GB')} hours on site is ${saysDays(r.need)}. There is room for ${r.days}, at ${s.pace}. The fewest people that would do it is ${r.least} a day, with no bad weather.`
      : `<b class="short">This doesn’t fit.</b> It needs ${saysDays(r.need)}, and there is room for ${r.days}, at ${s.pace}. Bring at least ${r.least} people a day, or switch things off in Features.`;
    q('#planneeds>div').innerHTML = needs(phase);
    bars(r, s);
    const list = r.projects.filter(p => !who || p.who.includes(who));
    q('#planlist').innerHTML = list.map(card).join('') || '<p class="plan-note">Nothing in this step.</p>';
    q('#plandates').innerHTML = DATES.filter(d => d[2] === phase).map(([d, t]) => `<dt>${d}</dt><dd>${t}</dd>`).join('');
    $('plancopied').textContent = '';
    if (key && !key.isConnected) q(`[data-go="${key.dataset.go}"]`)?.focus();
  }

  const text = p => [`${p.name.toUpperCase()} (${span(p.bar)})`, p.goal, `Who: ${p.who.map(w => WHO[w]).join(', ')}. People at once: ${p.crew}.`, `Volunteer time: about ${p.hours} hours in all.${p.cost ? ` Materials: about ${gbp(p.cost)}.` : ''}`, p.first && `Comes after: ${p.first}.`,
    p.list.map(j => [`- ${j.name}${j.hours ? `, ${j.hours} h` : ''}${j.cost ? `, ${gbp(j.cost)}` : ''}`, ...(j.parts || []).map(t => `    ${t}`), j.need && `    ${j.need}`].filter(Boolean).join('\n')).join('\n'), p.care && `Take care: ${p.care}`].filter(Boolean).join('\n');
  const END = 'All figures are estimates, and nothing is agreed yet with Avon Wildlife Trust or the council.';
  const copy = (t, done) => navigator.clipboard.writeText(t).then(() => done('Copied'), () => done('Couldn’t copy here'));

  // Glide to a project's place, keeping the direction the map is seen from unless the place needs its own
  let fly = 0;
  function show(see) {
    const k = window.kivaDebug; if (!k) return;
    const kinds = Array.isArray(see), o = kinds && see.map(kind => k.objects.find(o => o.userData.kind === kind)).find(Boolean), at = kinds ? o && [o.position.x, o.position.z] : see.at;
    if (!at) return false;
    if (!$('orbit').classList.contains('on')) $('orbit').click();
    const V = k.camera.position.constructor, to = new V(at[0], k.heightAt(at[0], at[1]) + 1, at[1]), dir = k.camera.position.clone().sub(k.orbit.target); dir.y = 0;
    const end = see.from ? new V(see.from[0], k.heightAt(see.from[0], see.from[1]) + 6, see.from[1]) : to.clone().add(dir.normalize().multiplyScalar(12)).add(new V(0, 10, 0));
    const p0 = k.camera.position.clone(), t0 = k.orbit.target.clone(), start = performance.now(), mine = ++fly, long = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 1100;
    const step = t => { if (mine !== fly) return; const u = Math.min(1, (t - start) / long), e = u * u * (3 - 2 * u); k.camera.position.lerpVectors(p0, end, e); k.orbit.target.lerpVectors(t0, to, e); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); return true;
  }
  $('view').addEventListener('pointerdown', () => { fly++; });

  const mapPhase = () => document.querySelector('#phases button.on')?.dataset.p;
  const OTHERS = [['finance', 'financebtn'], ['noise', 'noisebtn'], ['wild', 'wildbtn']];   // they share the same corner
  function toggle(want) {
    if (want) { for (const [id, b] of OTHERS) if ($(b)?.classList.contains('on') || ($(id) && !$(id).hidden && $(b)?.getAttribute('aria-pressed') === 'true')) $(b).click(); const p = mapPhase(); phase = ORDER.includes(p) ? p : ORDER[0]; draw(); }
    panel.hidden = !want; document.body.classList.toggle('plan-open', want); btn.classList.toggle('on', want); btn.setAttribute('aria-pressed', want); centre();
  }
  // Centre the map in the space the panel leaves free, as Finances does
  function centre() {
    const c = window.kivaDebug?.camera; if (!c) return;
    if (panel.hidden) { if (c.view?.enabled) c.clearViewOffset(); return; }
    const w = innerWidth, h = innerHeight, r = panel.getBoundingClientRect(); if (!r.width) return;
    if (r.width > w * .8) c.setViewOffset(w, h, 0, Math.round((h - r.top) / 2 - 50), w, h); else c.setViewOffset(w, h, Math.round((w - r.left) / 2), 0, w, h);
  }
  addEventListener('resize', () => { if (!panel.hidden) centre(); });
  btn.addEventListener('click', () => toggle(panel.hidden));
  for (const [, b] of OTHERS) $(b)?.addEventListener('click', () => { if (!panel.hidden) toggle(false); }, true);
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'planx') { toggle(false); btn.focus(); }
    // The map follows the panel, so the projects and the layout always match
    if (d.step) { phase = d.step; open.clear(); draw(); if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`)?.click(); q('.plan-body').scrollTop = 0; }
    if (d.go) { if (who && !now.projects.find(p => p.id === d.go).who.includes(who)) { who = $('planwho').value = ''; draw(); } const c = $('plan-' + d.go); c.open = true; c.scrollIntoView({block: 'start', behavior: 'smooth'}); c.querySelector('summary').focus({preventScroll: true}); }
    if (d.see) { if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`)?.click(); if (!show(now.projects.find(p => p.id === d.see).see)) b.textContent = 'Not on the map now'; }
    if (d.copy) copy(text(now.projects.find(p => p.id === d.copy)) + '\n\n' + END, t => { b.textContent = t; });
    if (b.id === 'plancopy') copy([STEPS[phase].title.toUpperCase(), STEPS[phase].when, `${now.site + now.desk} volunteer hours, ${saysDays(now.need)} of ${people} people, about ${gbp(now.cost)}.`, ...now.projects.filter(p => !p.off).map(p => '\n' + text(p)), '\n' + END].join('\n'), t => { $('plancopied').textContent = t; });
  });
  panel.addEventListener('toggle', e => { const id = e.target.id?.replace(/^plan-/, ''); if (e.target.classList?.contains('plan-card') && e.target.isConnected) open[e.target.open ? 'add' : 'delete'](id); }, true);
  $('planpeople').addEventListener('input', e => { people = +e.target.value; try { localStorage.setItem(KEY, JSON.stringify({people})); } catch (x) {} draw(); });
  $('planwho').addEventListener('change', e => { who = e.target.value; draw(); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
  $('phases').addEventListener('click', e => { const p = e.target.closest('button')?.dataset.p; if (!panel.hidden && ORDER.includes(p) && p !== phase) { phase = p; open.clear(); draw(); } });
  addEventListener('kiva-features', () => { if (!panel.hidden) draw(); });
  btn.hidden = false;
}
