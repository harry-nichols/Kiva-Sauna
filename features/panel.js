// The Features button and its panel: everything added since the site as it is today, by category, each with a switch.
// What is on the list, and which of it is on, comes from features.js. The figures at the top come from the Finances.
import * as features from './features.js?v=5';
const $ = id => document.getElementById(id), body = document.body;
const STATE = {buy: 'to buy', give: 'to be donated', fund: 'to be funded'};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const pounds = n => '£' + Math.round(n).toLocaleString('en-GB');

export function initFeatures() {
  const btn = $('featbtn'), panel = el('section', 'glass'); if (!btn) return;
  panel.id = 'features'; panel.hidden = true; panel.setAttribute('aria-label', 'Features');
  panel.innerHTML = `<div class="feat-head"><i class="grab"></i><div class="libtitle"><h2>Features</h2><button id="featx" class="ghost icon" aria-label="Close features"><svg><use href="#i-x"/></svg></button></div>
    <p id="featsum" aria-live="polite"></p></div><div id="featlist"></div><button id="featreset" class="ghost" hidden>Put every switch back</button>`;
  body.append(panel);
  const phase = () => document.querySelector('#phases button.on')?.dataset.p, open = new Set(), listEl = $('featlist');

  function money(p) {
    const f = window.kivaFinance; if (!f) return '';
    const s = f.summary(p), g = f.gbp;
    if (!s) return '';
    if ('before' in s) return `<span><b>${pounds(s.setup)}</b> to set up</span><span><b>${g(s.trust)}</b> to the Trust</span><span><b>${g(Math.abs(s.before))}</b> ${s.before < 0 ? 'short' : 'over'} before set-up</span>`;
    return `<span><b>${g(s.setup)}</b> to set up</span><span><b>${g(s.trust)}</b> a year to the Trust</span><span><b>${g(Math.abs(s.left))}</b> a year ${s.left < 0 ? 'short' : 'profit'}</span>`;
  }
  function draw() {
    if (panel.hidden) return;
    const p = phase(), focus = document.activeElement?.closest?.('#features [data-id]')?.dataset.id, at = panel.scrollTop, groups = features.list(p);
    $('featreset').hidden = !features.changed(p); listEl.replaceChildren();
    if (!groups.length) { $('featsum').innerHTML = ''; listEl.append(el('p', 'feat-none', 'This is the site as it is today, so nothing has been added. Choose another phase to see what it adds.')); return; }
    $('featsum').innerHTML = money(p);
    const states = window.kivaFinance?.summary(p)?.states;
    for (const {group, items} of groups) {
      const d = el('details', 'feat-cat'), s = el('summary'), on = items.filter(i => i.on).length; d.open = open.has(group);
      s.append(el('span', '', group), el('i', '', on === items.length ? String(on) : `${on} of ${items.length}`)); d.append(s);
      d.addEventListener('toggle', () => { if (d.open) open.add(group); else open.delete(group); });
      for (const i of items) {
        const row = el('label', 'feat-row'), text = el('span', 'feat-name', i.name), box = el('input'), bits = [];
        if (i.count > 1) bits.push(`${i.count} placed`);
        if (i.cost) bits.push(pounds(i.cost)); else if (i.own) bits.push('no price yet'); else if (p === 'phase1' && /^(sauna|plunge)/.test(i.id)) bits.push('comes with the hire');
        if (i.on && STATE[states?.[i.id]]) bits.push(STATE[states[i.id]]);
        if (!i.on && i.extra) bits.push('optional extra');
        if (!i.on && i.must) bits.push('needed to open');
        if (bits.length) text.append(el('small', '', bits.join(' · ')));
        if (i.detail && i.detail !== i.name) row.title = i.detail;
        box.type = 'checkbox'; box.setAttribute('role', 'switch'); box.checked = i.on; box.dataset.id = i.id;
        row.append(text, box); d.append(row);
      }
      listEl.append(d);
    }
    panel.scrollTop = at; if (focus) listEl.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.focus({preventScroll: true});
  }
  let due = 0; const later = () => { cancelAnimationFrame(due); due = requestAnimationFrame(draw); };
  function toggle(on) {
    if (on && body.classList.contains('lib-open')) $('libtoggle').click();
    panel.hidden = !on; body.classList.toggle('feat-open', on); btn.classList.toggle('on', on); btn.setAttribute('aria-expanded', on); draw();
  }
  btn.addEventListener('click', () => toggle(panel.hidden));
  $('featx').addEventListener('click', () => { toggle(false); btn.focus(); });
  $('featreset').addEventListener('click', () => { features.reset(phase()); $('featx').focus(); });
  listEl.addEventListener('change', e => { const id = e.target.dataset.id; if (id) features.set(phase(), id, e.target.checked); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
  // One panel at a time on this side, and on a phone one at a time altogether
  new MutationObserver(() => { if (!panel.hidden && (body.classList.contains('lib-open') || matchMedia('(max-width:720px)').matches && /noise-open|finance-open|wild-open|plan-open/.test(body.className))) toggle(false); }).observe(body, {attributes: true, attributeFilter: ['class']});
  $('phases').addEventListener('click', later); addEventListener('kiva-features', later); addEventListener('kiva-change', later);
}
