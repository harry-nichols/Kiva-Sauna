// Checks the Transformation plan against the set-up lists in finance/items.js: node tools/plan/check.mjs
import assert from 'node:assert/strict';
import {PROJECTS, STEPS, WHO, STAGES, DATES} from '../../plan/packages.js';
import {NEEDS} from '../../plan/permissions.js';
import {plan} from '../../plan/sums.js';
import {ITEMS, setup, standard, carried, sum} from '../../finance/items.js?v=35';

assert.equal(new Set(PROJECTS.map(p => p.id)).size, PROJECTS.length); assert.deepEqual(Object.keys(STEPS), Object.keys(ITEMS));
for (const p of PROJECTS) {
  assert.ok(STEPS[p.step] && STAGES[p.stage] && p.who.every(w => WHO[w]), p.id);
  assert.ok(p.bar[0] < p.bar[1] && p.bar[0] >= STEPS[p.step].from && p.bar[1] <= STEPS[p.step].to, `${p.id} runs outside its step`);
  for (const j of p.jobs) { assert.ok(j.h >= 0 && j.full >= j.h && j.name, `${p.id}: ${j.name}`); if (j.parts) { const h = j.parts.reduce((t, s) => t + +(s.match(/, (\d+) h$/)?.[1] || 0), 0); assert.equal(h, j.full, `${p.id}: the parts of "${j.name}" add up to ${h}`); } }
}
// The list is in working order: by stage, then by start
PROJECTS.reduce((a, b) => { assert.ok(a.step !== b.step || a.stage < b.stage || a.stage === b.stage && a.bar[0] <= b.bar[0], `${b.id} is out of order`); return b; });
for (const [, , step] of DATES) assert.ok(STEPS[step]);
// Each set-up item is somebody's job, once, in every phase that has it, and so is the money kept back for surprises
for (const phase of Object.keys(ITEMS)) {
  const have = PROJECTS.filter(p => p.step === phase).flatMap(p => p.jobs).filter(j => j.item).map(j => j.item).sort();
  assert.deepEqual(have, [...ITEMS[phase].map(i => i.key), 'contingency'].sort(), `${phase}: plan/packages.js and finance/items.js don't have the same items`);
  // Whatever is switched off, in this phase or the one before, every pound that Finances counts is in a project: still to pay, or there already
  const r = plan(phase), agree = share => { const q = plan(phase, share); assert.ok(Math.abs(q.cost - (sum(setup(phase, share)) - (phase === 'phase1' ? 0 : carried(phase, share)))) < .01); return q; };
  agree(standard);
  for (const [p, items] of Object.entries(ITEMS)) for (const {key} of items) { const q = agree((x, k) => +(standard(x, k) && !(x === p && k === key))); if (p === phase) assert.ok(q.cost <= r.cost && q.hours <= r.hours, key); }
  console.log(phase.padEnd(7), `${r.count} projects, ${r.hours} h, £${Math.round(r.cost)}`);
  for (const p of r.projects) console.log('   ', p.name.padEnd(42), `${p.hours} h`.padStart(6), `£${Math.round(p.cost)}`.padStart(8));
}
// The person-days in the text about site safety roles
const days = Math.round(plan('phase2').hours / 40) * 10; assert.ok(NEEDS.phase2.must.some(n => n.why.includes(`The volunteers alone come to about ${days}, at four hours each.`)), `the volunteers' hours for the Vision now come to about ${days} days: change it in plan/permissions.js`);
console.log('all checks passed');
