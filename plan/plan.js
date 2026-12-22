// The Transformation plan button and its panel beside the map. The projects are in packages.js, the sums in sums.js.
import {NEEDS, LEVELS} from './permissions.js?v=2';
import {STEPS, STAGES, WHO, DATES} from './packages.js?v=14';
import {ITEMS, ORDER, plan, standard} from './sums.js?v=16';

const $ = id => document.getElementById(id);
const round = n => n >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 5) * 5;
const gbp = n => '£' + round(n).toLocaleString('en-GB');
const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], YEAR = 2027;
const month = m => `${MONTHS[Math.floor(m) % 12]}`, dated = m => `${month(m)} ${YEAR + Math.floor(m / 12)}`;
const span = ([a, b]) => { const from = Math.floor(a), to = Math.ceil(b) - 1; return from === to ? dated(from) : `${Math.floor(from / 12) === Math.floor(to / 12) ? month(from) : dated(from)} to ${dated(to)}`; };
const ASSUMED = [
  `Hours are the time each job itself should take, with a small margin. If two people are needed for an hour, that is 2 hours. Breaks, travel to the site and running the open weekends aren’t counted. They are estimates, set on 22 December 2026 with help from ${link('barrow sizes', 'https://conservationhandbooks.com/footpaths-introduction/surfacing/planning-and-organising/')}, ${link('paint times', 'https://www.resene.co.nz/paintdec/productivity-tables/index.htm')}, ${link('a hurdle maker’s day', 'https://www.fwi.co.uk/arable/orders-pour-in-for-traditional-hazel-hurdles')}, ${link('sauna kits', 'https://techbullion.com/barrel-sauna-kit-assembly-a-step-by-step-walkthrough/')} and ${link('toilet kits', 'https://www.waterlesstoilets.co.uk/toilets/woowoo-gt-wooden-cabin-double-cubicle/')}. The rest are judgement. A group of children, or people learning as they go, will take longer.`,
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
  let phase = ORDER[0], open = new Set();
  const share = (p, key) => window.kivaFeatures ? window.kivaFeatures.share(p, key) : +standard(p, key);

  panel.innerHTML = `<div class="plan-head"><h2>Transformation plan</h2><button class="ghost icon" id="planx" aria-label="Close the plan"><svg><use href="#i-x"/></svg></button></div>
    <div class="seg plan-steps" role="group" aria-label="Step">${ORDER.map(p => `<button data-step="${p}">To ${STEPS[p].name}</button>`).join('')}</div>
    <div class="plan-sum" aria-live="polite"><div><b id="plancount"></b><span>projects</span></div><div><b id="planhours"></b><span>volunteer hours</span></div><div><b id="plancost"></b><span>to pay for</span></div></div>
    <div class="plan-body">
     <h3 id="plantitle"></h3><p class="plan-when" id="planwhen"></p><p class="plan-text" id="plantext"></p>
     <div id="planlist"></div>
     <details id="planneeds"><summary><span>What the law needs, and what it doesn’t</span></summary><div></div></details>
     <details><summary>Dates that decide the rest</summary><dl id="plandates"></dl></details>
     <details><summary>What is assumed</summary><ul id="plannotes">${ASSUMED.map(t => `<li>${t}</li>`).join('')}</ul></details>
     <button id="plancopy">Copy this step as text</button><span id="plancopied" role="status"></span>
    </div>`;
  document.body.append(panel);
  const q = s => panel.querySelector(s);

  const jobRow = j => `<li><b>${j.name}</b>${j.hours ? `<span>${j.hours} h</span>` : '<span></span>'}${j.parts ? `<ul>${j.parts.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}
    ${j.need ? `<p>${j.need}</p>` : ''}${j.item ? `<p>${j.cost ? `${j.from ? j.from + ', ' : ''}${gbp(j.cost)}` : 'Nothing more to buy'}${j.kept ? `, with ${gbp(j.kept)} saved by what is already there` : ''}</p>` : ''}</li>`;
  const who = p => p.who.map(w => WHO[w]).join(', ');
  const card = p => `<details class="plan-card${p.off ? ' off' : ''}" id="plan-${p.id}"${open.has(p.id) ? ' open' : ''}><summary><i>${p.n || ''}</i><span><b>${p.name}</b><small>${p.off ? 'Switched off in Features' : span(p.bar)}</small></span><span class="plan-nums"><b>${p.hours} h</b><small>${p.cost ? gbp(p.cost) : 'no cost'}</small></span></summary>
      <p>${p.goal}</p><dl><dt>Good for</dt><dd>${who(p)}</dd>${p.first ? `<dt>Comes after</dt><dd>${p.first}</dd>` : ''}</dl>
      <ol>${p.list.map(jobRow).join('')}</ol>${p.care ? `<p class="plan-care"><b>Take care</b> ${p.care}</p>` : ''}
      <div class="plan-acts">${p.see ? `<button data-see="${p.id}">Show on the map</button>` : ''}<button data-copy="${p.id}">Copy for a group</button></div></details>`;

  // Must do, sensible and can skip, with who can do it free and who has the last word
  const needs = p => `<p class="plan-note">Checked on 22 December 2026. This is research, not legal advice. Only the names after “Confirm with” can say for certain.</p>` + Object.entries(LEVELS).map(([k, [name, text]]) => `<h4>${name}</h4><p class="plan-note">${text}</p><ul class="plan-needs ${k}">${NEEDS[p][k].map(n => `<li><b>${n.what}</b><p>${n.why}</p>${
    n.free || n.ask || n.source ? `<p class="plan-note">${[n.free && `${n.free}.`, n.ask && `Confirm with: ${n.ask.replace(/^The /, 'the ').replace(/^An /, 'an ')}.`, n.source && link(...n.source)].filter(Boolean).join(' ')}</p>` : ''}</li>`).join('')}</ul>`).join('');

  let now = null;
  function draw() {
    const s = STEPS[phase], r = now = plan(phase, share);
    panel.querySelectorAll('[data-step]').forEach(b => { b.classList.toggle('on', b.dataset.step === phase); b.setAttribute('aria-pressed', b.dataset.step === phase); });
    $('plancount').textContent = r.count; $('planhours').textContent = r.hours.toLocaleString('en-GB'); $('plancost').textContent = gbp(r.cost);
    $('plantitle').textContent = s.title; $('planwhen').textContent = s.when; $('plantext').textContent = s.text;
    q('#planneeds>div').innerHTML = needs(phase);
    q('#planlist').innerHTML = Object.entries(STAGES).map(([k, name]) => `<h3>${name}</h3>${r.projects.filter(p => p.stage === +k).map(card).join('')}`).join('');
    q('#plandates').innerHTML = DATES.filter(d => d[2] === phase).map(([d, t]) => `<dt>${d}</dt><dd>${t}</dd>`).join('');
    $('plancopied').textContent = '';
  }

  const text = p => [`${p.n}. ${p.name.toUpperCase()} (${span(p.bar)})`, p.goal, `Good for: ${who(p)}.`, `Volunteer time: about ${p.hours} hours in all.${p.cost ? ` Materials: about ${gbp(p.cost)}.` : ''}`, p.first && `Comes after: ${p.first}.`,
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
    if (d.see) { if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`)?.click(); if (!show(now.projects.find(p => p.id === d.see).see)) b.textContent = 'Not on the map now'; }
    if (d.copy) copy(text(now.projects.find(p => p.id === d.copy)) + '\n\n' + END, t => { b.textContent = t; });
    if (b.id === 'plancopy') copy([STEPS[phase].title.toUpperCase(), STEPS[phase].when, `${now.count} projects, ${now.hours} volunteer hours, about ${gbp(now.cost)}.`, ...Object.entries(STAGES).flatMap(([k, name]) => [`\n--- ${name} ---`, ...now.projects.filter(p => !p.off && p.stage === +k).map(p => '\n' + text(p))]), '\n' + END].join('\n'), t => { $('plancopied').textContent = t; });
  });
  panel.addEventListener('toggle', e => { const id = e.target.id?.replace(/^plan-/, ''); if (e.target.classList?.contains('plan-card') && e.target.isConnected) open[e.target.open ? 'add' : 'delete'](id); }, true);
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
  $('phases').addEventListener('click', e => { const p = e.target.closest('button')?.dataset.p; if (!panel.hidden && ORDER.includes(p) && p !== phase) { phase = p; open.clear(); draw(); } });
  addEventListener('kiva-features', () => { if (!panel.hidden) draw(); });
  btn.hidden = false;
}
