// Writes tools/layout/history.json: every version of the site's layouts that has been live, newest first, read from the history of main.
//   node tools/layout/history.cjs      (needs a full clone)
// layouts.js looks in it only for someone whose saved changes are from before 22 Dec 2026. Those saves don't say which layout they were made from,
// only a stamp of it. Newer saves hold the layout itself, so this doesn't need running again when a layout changes.
//   {phase: [{stamp, rows: [[kind,x,z,r]], late: [kinds]}]}      late: kinds that were in the layout before the page had a model for them, so they didn't show
const {execSync} = require('child_process'), fs = require('fs'), path = require('path');
const git = (args, input) => execSync('git ' + args, {cwd: path.join(__dirname, '../..'), maxBuffer: 1e9, input, stdio: ['pipe', 'pipe', 'ignore']}).toString();
const stampOf = d => { let h = 0; for (const c of JSON.stringify(d)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }; // the same as `stamp` in layouts.js
const versions = {};
for (const commit of git('rev-list --first-parent --reverse origin/main').trim().split('\n')) {
  let page; try { page = git(`show ${commit}:index.html`); } catch (e) { continue; }
  const found = page.match(/const DEFAULTS=(\{[\s\S]*?\n\});/); if (!found) continue;
  const all = new Function('PI', 'return ' + found[1])(Math.PI);
  const code = page.replace(found[0], '') + git(`ls-tree -r --name-only ${commit} models`).split('\n').filter(f => f.endsWith('.js')).map(f => git(`show ${commit}:${f}`)).join('\n');
  for (const phase in all) {
    if (!all[phase].length) continue;
    const stamp = stampOf(all[phase]), v = (versions[phase] ||= new Map()).get(stamp) || {stamp, rows: all[phase].map(([kind, x, z, r = 0]) => [kind, x, z, +r.toFixed(3)]), late: []};
    // the page puts together the names of the noise walls, so they can't be looked for
    for (const kind of new Set(all[phase].map(o => o[0]))) if (!v.late.includes(kind) && !/^(earth|hurdle|road_wall)/.test(kind) && !new RegExp(`(['"])${kind}\\1|\\b${kind}\\s*:`).test(code)) v.late.push(kind);
    versions[phase].set(stamp, v);
  }
}
const out = Object.fromEntries(Object.entries(versions).map(([p, m]) => [p, [...m.values()].reverse()]));
fs.writeFileSync(path.join(__dirname, 'history.json'), JSON.stringify(out));
for (const p in out) for (const v of out[p]) console.log(p, v.stamp, v.rows.length, v.late.join(' '));
