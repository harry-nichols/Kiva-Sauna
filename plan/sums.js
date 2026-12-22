// The sums behind the Transformation plan. Nothing here touches the page, so tools/plan/check.mjs can test it.
import * as items from '../finance/items.js?v=18';
import {PROJECTS, STEPS, DAY} from './packages.js?v=1';

// Every set-up item in a phase by key: [name, cost, optional extra]. The Pop-up's rows hold the key in a different column from the others.
const spareRow = ['contingency', 'Kept back for surprises, 10%', items.sum(items.POPUP_BASIC) * items.SPARE, false];
const rows = {phase1: [...items.POPUP_ITEMS.map(r => [r[4], r[0], r[1], !!r[7], 0, items.group(r)]), spareRow],
  growth: [...items.GROWTH_SAUNAS, ...items.GROWTH_ITEMS].map(r => [r[5], r[0], r[1], false, r[4], items.group(r)]),
  phase2: [...items.SAUNAS, ...items.VISION_ITEMS].map(r => [r[5], r[0], r[1], false, r[4], items.group(r)])};
export const ITEMS = Object.fromEntries(Object.entries(rows).map(([p, list]) => [p, new Map(list.map(([key, name, cost, extra, again, group]) => [key, {key, name, cost, extra, again: again || {}, from: key === 'contingency' ? '' : items.GROUP_NAMES[group]}]))]));
export const ORDER = Object.keys(STEPS).filter(p => ITEMS[p].size);   // a phase with no items yet isn't shown
const before = phase => ORDER[ORDER.indexOf(phase) - 1];
export const standard = (phase, key) => ITEMS[phase].has(key) && !ITEMS[phase].get(key).extra;

// What each job comes to with the items that are on. `share(phase, key)` says how much of an item there is: 0 is switched off, 1 is as designed.
// The money kept back for surprises has no switch: it stays a tenth of the rest, as in Finances
const SPARE = 'contingency', full = (phase, key) => standard(phase, key) ? 1 : 0;
function spare(phase, share) {
  const rest = [...ITEMS[phase].values()].filter(i => i.key !== SPARE), all = rest.reduce((t, i) => t + (i.extra ? 0 : i.cost), 0);
  return all ? rest.reduce((t, i) => t + i.cost * share(phase, i.key), 0) / all : 0;
}
export function jobs(project, share = full) {
  const {step} = project, prev = before(step);
  return project.jobs.flatMap(j => {
    if (!j.item) return [{...j, hours: j.h, cost: 0}];
    const it = ITEMS[step].get(j.item), much = !it ? 0 : j.item === SPARE ? spare(step, share) : share(step, j.item); if (!much) return [];
    const on = (p, key) => ITEMS[p].has(key) && share(p, key) > 0, there = prev && on(prev, j.item), cost = it.cost * much;
    // Kit from the phase before saves what it cost then, if it was there
    const kept = step === 'phase2' && prev === 'growth' ? (there ? items.GROWTH_KEPT?.[j.item] || 0 : 0)
      : Object.entries(it.again).reduce((t, [k, v]) => t + (prev && on(prev, k) ? v : 0), 0);
    return [{...j, about: it.name, from: it.from, hours: Math.round((there ? j.h : j.full) * much), cost: Math.max(0, cost - kept), kept: Math.min(kept, cost)}];
  });
}
export const total = (list, key) => list.reduce((t, j) => t + (j[key] || 0), 0);

// One step: its projects with their hours and costs, and how many work days that takes with this many people
export function plan(phase, people, share = full) {
  const projects = PROJECTS.filter(p => p.step === phase).map(p => { const list = jobs(p, share); return {...p, list, hours: total(list, 'hours'), cost: total(list, 'cost'), kept: total(list, 'kept'), off: !list.length}; });
  const site = total(projects.filter(p => !p.desk), 'hours'), desk = total(projects.filter(p => p.desk), 'hours');
  const need = Math.ceil(site / (people * DAY)), {days} = STEPS[phase];
  let least = 1; while (Math.ceil(site / (least * DAY)) > days) least++;
  return {projects, site, desk, cost: total(projects, 'cost'), kept: total(projects, 'kept'), need, days, fits: need <= days, least};
}
