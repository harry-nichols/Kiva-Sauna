// The Features button and its panel: everything added since the site as it is today, by category, each with a switch.
// What is on the list, and which of it is on, comes from features.js. The figures at the top come from the Finances.
import * as features from './features.js?v=26';
import {gbp} from '../finance/words.js?v=1';
import {mapPhase, sidePanel} from '../panels.js?v=3';
const $ = id => document.getElementById(id);
const FROM = {buy: 'to buy', make: 'built by us', free: 'free or donated'};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export function initFeatures() {
  const {el: panel} = sidePanel({
    id: 'features', title: 'Features', btn: $('featbtn'), left: true, change: draw,
    under: '<p id="featsum" aria-live="polite"></p>', html: '<div id="featlist"></div><button id="featreset" class="ghost" hidden>Put every switch back</button>'
  });
  const open = new Set(), listEl = $('featlist');

  function money(p) {
    const s = window.kivaFinance?.summary(p), run = s && 'before' in s; if (!s) return '';
    return [`<b>${gbp(s.setup)}</b> to set up`, `<b>${gbp(s.trust)}</b> ${run ? '' : 'a year '}to the Trust`,
      run ? `<b>${gbp(Math.abs(s.before))}</b> ${s.before < 0 ? 'short' : 'over'} before set-up` : `<b>${gbp(Math.abs(s.left))}</b> a year ${s.left < 0 ? 'short' : 'profit'}`].map(t => `<span>${t}</span>`).join('');
  }
  function draw() {
    if (panel.hidden) return;
    const p = mapPhase(), focus = document.activeElement?.closest?.('#features [data-id]')?.dataset.id, at = panel.scrollTop, groups = features.list(p);
    $('featreset').hidden = !features.changed(p); listEl.replaceChildren();
    if (!groups.length) { $('featsum').innerHTML = ''; listEl.append(el('p', 'feat-none', 'This is the site as it is today, so nothing has been added. Choose another phase to see what it adds.')); return; }
    $('featsum').innerHTML = money(p);
    for (const {group, items} of groups) {
      const d = el('details', 'cat'), s = el('summary'), on = items.filter(i => i.on).length; d.open = open.has(group);
      s.append(el('span', '', group), el('i', '', on === items.length ? String(on) : `${on} of ${items.length}`)); d.append(s);
      d.addEventListener('toggle', () => { if (d.open) open.add(group); else open.delete(group); });
      for (const i of items) {
        const row = el('label', 'feat-row'), text = el('span', 'feat-name', i.name), box = el('input'), bits = [];
        if (i.count > 1) bits.push(`${i.count} placed`);
        if (i.cost) bits.push(gbp(i.cost)); else if (i.own) bits.push('no price yet'); else if (p === 'phase1' && /^(sauna|plunge)/.test(i.id)) bits.push('comes with the hire');
        if (i.from) bits.push(FROM[i.from]);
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
  $('featreset').addEventListener('click', () => { features.reset(mapPhase()); panel.querySelector('.shut').focus(); });
  listEl.addEventListener('change', e => { const id = e.target.dataset.id; if (id) features.set(mapPhase(), id, e.target.checked); });
  addEventListener('kiva-features', later); addEventListener('kiva-change', later);
}
