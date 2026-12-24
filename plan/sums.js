// The sums behind the Transformation plan. Nothing here touches the page, so tools/plan/check.mjs can test it.
import {GROUP_NAMES, setup, standard, already, wasThere} from '../finance/items.js?v=34';
import {PROJECTS} from './packages.js?v=20';

const total = (list, key) => list.reduce((t, j) => t + (j[key] || 0), 0);
// One step: its projects in working order, numbered, with their hours and costs. What is switched off keeps its place but has no number.
// share(phase, key) says how much of an item there is, as in finance/items.js
export function plan(phase, share = standard) {
  const items = setup(phase, share); let n = 0;
  const work = j => {
    if (!j.item) return [{...j, hours: j.h, cost: 0}];
    const i = items.find(i => i.key === j.item); if (!i) return [];
    const kept = already(phase, i, share);   // kit from the phase before saves what it cost then, if it was there, and there is less left to do
    return [{...j, from: i.how && GROUP_NAMES[i.from], hours: Math.round((wasThere(phase, i.key, share) ? j.h : j.full) * share(phase, i.key)), cost: i.cost - kept, kept}];
  };
  const projects = PROJECTS.filter(p => p.step === phase).map(p => { const list = p.jobs.flatMap(work), off = !list.length; return {...p, list, off, n: off ? 0 : ++n, hours: total(list, 'hours'), cost: total(list, 'cost')}; });
  return {projects, count: n, hours: total(projects, 'hours'), cost: total(projects, 'cost')};
}
