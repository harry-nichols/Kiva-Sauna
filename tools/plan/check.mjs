// Checks the Transformation plan against the set-up lists in finance/items.js: node tools/plan/check.mjs
import assert from 'node:assert/strict';
import {PROJECTS, STEPS, WHO, STAGES, DATES} from '../../plan/packages.js';
import {ITEMS, ORDER, plan, standard} from '../../plan/sums.js';

assert.equal(new Set(PROJECTS.map(p => p.id)).size, PROJECTS.length);
for (const p of PROJECTS) {
  assert.ok(STEPS[p.step] && STAGES[p.stage] && p.who.every(w => WHO[w]), p.id);
  assert.ok(p.bar[0] < p.bar[1] && p.bar[0] >= STEPS[p.step].from && p.bar[1] <= STEPS[p.step].to, `${p.id} runs outside its step`);
  for (const j of p.jobs) { assert.ok(j.h >= 0 && j.full >= j.h && j.name, `${p.id}: ${j.name}`); if (j.parts) { const h = j.parts.reduce((t, s) => t + +(s.match(/, ([\d,]+) h$/)?.[1].replace(',', '') || 0), 0); assert.equal(h, j.full, `${p.id}: the parts of "${j.name}" add up to ${h}`); } }
}
// The list is in working order: by stage, then by start
PROJECTS.reduce((a, b) => { assert.ok(a.step !== b.step || a.stage < b.stage || a.stage === b.stage && a.bar[0] <= b.bar[0], `${b.id} is out of order`); return b; });
for (const [, , step] of DATES) assert.ok(STEPS[step]);
// Each set-up item is somebody's job, once, in every phase that has it
for (const phase of ORDER) {
  const have = PROJECTS.filter(p => p.step === phase).flatMap(p => p.jobs).filter(j => j.item).map(j => j.item).sort();
  assert.deepEqual(have, [...ITEMS[phase].keys()].sort(), `${phase}: plan/packages.js and finance/items.js don't have the same items`);
  const r = plan(phase), cost = [...ITEMS[phase].values()].filter(i => !i.extra).reduce((t, i) => t + i.cost, 0);
  assert.equal(Math.round(r.cost + r.kept), Math.round(cost));   // every pound of the list is in a project
  // Switching an item off takes away its cost and hours, and nothing else
  for (const key of ITEMS[phase].keys()) { const q = plan(phase, (p, k) => +(standard(p, k) && !(p === phase && k === key))); assert.ok(q.cost <= r.cost && q.hours <= r.hours, key); }
  console.log(phase.padEnd(7), `${r.count} projects, ${r.hours} h, £${Math.round(r.cost)} (£${Math.round(r.kept)} carried over)`);
  for (const p of r.projects) console.log('   ', p.name.padEnd(42), `${p.hours} h`.padStart(6), `£${Math.round(p.cost)}`.padStart(8));
}
console.log('all checks passed');
