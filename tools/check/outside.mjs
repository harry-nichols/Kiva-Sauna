// The import map in index.html holds the address of every module that comes from outside, and a hash for each file: browsers refuse a file that doesn't
// match its hash. This checks that every file has one, and the right one. After a change of version it prints the list that belongs there.
//   node tools/check/outside.mjs                             fetches the files. Without the internet it checks nothing, and says so
//   MODULES=<node_modules> node tools/check/outside.mjs      takes them from there: three, 3d-tiles-renderer and firebase, in the same versions
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import serve from '../serve.cjs';

const {imports, integrity} = JSON.parse(readFileSync('index.html', 'utf8').match(/<script type="importmap">(.*?)<\/script>/s)[1]), found = {};
// What a file imports from outside, as addresses. One that is itself from outside also has neighbours there
const asked = (text, from) => [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"\s]+)\1/g)].map(([, , to]) => {
  const name = Object.keys(imports).find(k => k === to || k.endsWith('/') && to.startsWith(k)); if (name) return imports[name] + to.slice(name.length);
  const near = from && /^(\.|https:)/.test(to) && new URL(to, from); return near && near.origin === new URL(from).origin ? near.href : null;
}).filter(Boolean);
async function take(url) {
  if (url in found) return; found[url] = '';
  const file = process.env.MODULES && serve.library(url, process.env.MODULES), data = file ? readFileSync(file) : Buffer.from(await fetch(url).then(r => { if (!r.ok) throw new Error(`${url} answered ${r.status}`); return r.arrayBuffer(); }));
  found[url] = 'sha384-' + createHash('sha384').update(data).digest('base64');
  if (url.endsWith('.js') && !url.includes('/libs/draco/')) await Promise.all(asked(data.toString(), url).map(take));
}
const site = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'index.html', '*.js'], {encoding: 'utf8'}).split('\n').filter(f => f && !f.startsWith('tools/'));
try { await Promise.all([...site.flatMap(f => asked(readFileSync(f, 'utf8'))), ...Object.keys(integrity)].map(take)); }
catch (e) { if (process.env.MODULES || !e.cause) throw e; console.log(`outside files: not checked, because there is no connection (${e.cause.code || e.message})`); process.exit(0); }

const list = o => Object.keys(o).sort().map(url => ` ${JSON.stringify(url)}:${JSON.stringify(o[url])}`).join(',\n');
if (list(found) === list(integrity)) console.log(`outside files: ${Object.keys(found).length}, and each matches its hash`);
else { console.log(`The hashes in index.html are not those of the files. This is the list that belongs there:\n"integrity":{\n${list(found)}\n}`); process.exit(1); }
