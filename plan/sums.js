// The sums behind the Transformation plan. Nothing here touches the page, so tools/plan/check.mjs can test it.
import * as items from '../finance/items.js?v=13';
import {PROJECTS, STEPS, DAY} from './packages.js?v=1';

// Every set-up item in a phase by key: [name, cost, optional extra]. The Pop-up's rows hold the key in a different column from the others.
const rows = {phase1: items.POPUP_ITEMS.map(r => [r[4], r[0], r[1], !!r[7]]),
  growth: (items.GROWTH_ITEMS || []).map(r => [r[5], r[0], r[1], false, r[4]]),
  phase2: [...items.SAUNAS, ...items.VISION_ITEMS].map(r => [r[5], r[0], r[1], false, r[4]])};
export const ITEMS = Object.fromEntries(Object.entries(rows).map(([p, list]) => [p, new Map(list.map(([key, name, cost, extra, again]) => [key, {key, name, cost, extra, again: again || {}}]))]));
export const ORDER = Object.keys(STEPS).filter(p => ITEMS[p].size);   // a phase with no items yet isn't shown
const before = phase => ORDER[ORDER.indexOf(phase) - 1];
export const standard = (phase, key) => ITEMS[phase].has(key) && !ITEMS[phase].get(key).extra;

// What each job comes to with the items that are on. `on(phase, key)` says whether an item is switched on
export function jobs(project, on = standard) {
  const {step} = project, prev = before(step);
  return project.jobs.flatMap(j => {
    if (!j.item) return [{...j, hours: j.h, cost: 0}];
    const it = ITEMS[step].get(j.item); if (!it || !on(step, j.item)) return [];
    const there = prev && ITEMS[prev].has(j.item) && on(prev, j.item);
    // Kit from the phase before saves what it cost then, if it was there
    const kept = step === 'phase2' && prev === 'growth' ? (there ? items.GROWTH_KEPT?.[j.item] || 0 : 0)
      : Object.entries(it.again).reduce((t, [k, v]) => t + (prev && on(prev, k) ? v : 0), 0);
    return [{...j, about: it.name, hours: there ? j.h : j.full, cost: Math.max(0, it.cost - kept), kept: Math.min(kept, it.cost)}];
  });
}
export const total = (list, key) => list.reduce((t, j) => t + (j[key] || 0), 0);

// One step: its projects with their hours and costs, and how many work days that takes with this many people
export function plan(phase, people, on = standard) {
  const projects = PROJECTS.filter(p => p.step === phase).map(p => { const list = jobs(p, on); return {...p, list, hours: total(list, 'hours'), cost: total(list, 'cost'), kept: total(list, 'kept'), off: !list.length}; });
  const site = total(projects.filter(p => !p.desk), 'hours'), desk = total(projects.filter(p => p.desk), 'hours');
  const need = Math.ceil(site / (people * DAY)), {days} = STEPS[phase];
  let least = 1; while (Math.ceil(site / (least * DAY)) > days) least++;
  return {projects, site, desk, cost: total(projects, 'cost'), kept: total(projects, 'kept'), need, days, fits: need <= days, least};
}
