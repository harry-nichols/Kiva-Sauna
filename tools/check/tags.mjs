// The site's files are asked for with a number (ui.css?v=31), because browsers keep a file for 10 minutes and fetch it again when the number
// goes up. This checks that everything asks for a file with the same number, since two would load it twice, and that every file that differs
// from an earlier version of the code has a higher number than it had then. No number may go back, which can happen when two pieces of work meet.
//   node tools/check/tags.mjs [the earlier version, such as origin/main]
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path/posix';

const git = (...a) => execFileSync('git', a, {encoding: 'utf8', maxBuffer: 1e9}), lines = t => t.split('\n').filter(Boolean), before = process.argv[2];
// Models, pictures and sounds share one number for the whole folder. Where it is written:
const SHARED = [['models/popup/', 'models/popup/library.js', /V = '\?v=(\d+)'/], ['models/realism/', 'models/realism/realism.js', /f \+ '\?v=(\d+)'/],
  ['guide/pics/', 'guide/guide.js', /PICS = (\d+)/], ['guide/pics/', 'guide/everything.js', /PICS = (\d+)/], ['spots/', 'spots/spots.js', /PICS = (\d+)/], ['sound/', 'sound/sound.js', /\.mp3\?v=(\d+)/]];

// file -> {number: [the files that ask for it so]}
function numbers(version) {
  const files = lines(version ? git('ls-tree', '-r', '--name-only', version) : git('ls-files', '-co', '--exclude-standard')), out = {};
  const read = f => version ? git('show', `${version}:${f}`) : readFileSync(f, 'utf8'), note = (f, n, by) => { ((out[f] ??= {})[n] ??= []).push(by); };
  for (const by of files.filter(f => /\.(js|mjs|html)$/.test(f))) for (const [, ref, n] of read(by).matchAll(/['"`]([\w./-]+\.\w+)(?:\?v=(\d+))?['"`]/g)) {
    if (!n && (by.startsWith('tools/') || !/^\.\.?\/.*\.js$/.test(ref))) continue;   // without a number only the page's own imports count
    const near = path.join(path.dirname(by), ref), f = files.includes(near) ? near : files.find(f => f.endsWith('/' + path.basename(ref))); if (f) note(f, n ?? 'none', by);
  }
  const own = new Set(Object.keys(out));
  for (const [folder, by, where] of SHARED) { const n = files.includes(by) && read(by).match(where)?.[1]; if (n) for (const f of files) if (f.startsWith(folder) && !own.has(f) && !/\.(js|css|md)$/.test(f)) note(f, n, by); }
  return out;
}
const now = numbers(), bad = [];
for (const [f, by] of Object.entries(now)) if (Object.keys(by).length > 1) bad.push(`${f} is asked for with different numbers: ${Object.entries(by).map(([n, who]) => `${n} in ${who.join(', ')}`).join('; ')}`);
if (before) {
  const then = numbers(before), top = by => Math.max(...Object.keys(by).map(Number)), changed = new Set(lines(git('diff', '--name-only', '--diff-filter=M', before)));
  for (const f in now) if (then[f] && !('none' in now[f])) {
    const is = top(now[f]), was = top(then[f]), who = Object.values(now[f]).flat().join(', ');
    if (is < was) bad.push(`${f} is asked for with ${is}, but was at ${was} already (${who})`);
    else if (is === was && changed.has(f)) bad.push(`${f} has changed, but its number is still ${is} (${who})`);
  }
}
console.log(bad.length ? bad.join('\n') : `version numbers: ${Object.keys(now).length} files, all agree${before ? ', and every changed file has a higher one than in ' + before : ''}`);
process.exit(bad.length ? 1 : 0);
