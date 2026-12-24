// Saving to the site: Harry signs in with Google once per device, and every change is then kept in a small Firebase database.
//
//  - Harry, signed in: changes save themselves about a second after they are made, and other signed-in devices pick them up when opened.
//  - Everyone else, signed in or not: sees the last saved version. Anything they move stays in their own browser, as it always has.
//
// One document, site/live, holds one piece of JSON: the phases Harry has edited (with the stamp of the default each came
// from), the changed labels and the moved finance sliders. Anything left out follows the code, so updates still come through.
// Visitors read it from a plain web address, so they download no library. login.js does the signing in; tools/cloud/ has the rules, steps and test.
import {login} from './login.js';
import {read, write, onOtherTab} from './store.js?v=1';
const LAST = 'sauna-site-cloud-v1';
const WAIT = 1200, RETRY = 20e3, RECHECK = {owner: 15e3, visitor: 3e5};   // how soon a change is saved, a failure is tried again, and the saved version is read again on coming back
const $ = id => document.getElementById(id), text = v => JSON.stringify(v);

// A visitor's numbers, switches and labels follow the saved version one by one: what they changed since they last saw it (`was`) stays as they have it
const follow = (was, mine, now) => Object.fromEntries(Object.keys({...now, ...mine}).map(k => [k, text(mine[k]) === text(was[k]) ? now[k] : mine[k]]).filter(([, v]) => v !== undefined));
const followNumbers = ({features: a = {}, ...was}, {features: b = {}, ...mine}, {features: c = {}, ...now}) =>
  ({...follow(was, mine, now), features: Object.fromEntries(Object.keys({...b, ...c}).map(phase => [phase, follow(a[phase] || {}, b[phase] || {}, c[phase] || {})]))});
// A label someone added has no name of its own, so it goes by what it says and where it is. One on an object moves with the object, which doesn't change the label
const named = list => Object.fromEntries(list.map(l => [l.key || text(l.kind ? [l.text, l.h, l.kind, l.off] : l), l]));

export async function initCloud() {
  if (!login.on) return;
  const {projectId, apiKey} = window.KIVA_CLOUD;
  await window.kivaFinanceReady;
  const root = `${login.dataUrl}/v1/projects/${projectId}/databases/(default)/documents`, doc = `${root}/site/live`, key = `key=${encodeURIComponent(apiKey)}`;

  // ---- what is on screen, as one piece of text ----
  // What this device last had in common with the saved version: {time, all, labels, finance}, and `sent`, marks of saves not confirmed since. A visitor's has no time
  let last = read(LAST) || {};
  const layout = window.kivaLayout, labels = window.kivaLabels, finance = window.kivaFinance || {get: () => JSON.parse(last.finance || '{}'), tidy: d => d || {}, set() {}};
  // A site label with nothing changed is left out. The toilet's always stays: labels.js reads a list without any site label as an old one.
  const few = list => list.filter(l => !l.key || l.key === 'toilet' || Object.keys(l).length > 1);
  const bundle = () => text({v: 2, ...layout.get(), labels: few(labels.get()), finance: finance.get()});
  const tidy = d => ({v: 2, ...layout.tidy(d), labels: few(labels.tidy(d.labels)), finance: finance.tidy(d.finance)});   // any version, as bundle() would have it, so that two can be compared
  const taken = () => tidy({labels: JSON.parse(last.labels || 'null'), finance: JSON.parse(last.finance || 'null')});
  const remember = (time, all = bundle()) => { const d = JSON.parse(all); last = {time, all, labels: text(d.labels), finance: text(d.finance)}; write(LAST, last); };
  if (last.all) last.all = text(tidy(JSON.parse(last.all)));
  if (layout.unread) last = {labels: last.labels, finance: last.finance};   // this device's own layout is lost, so it starts from the saved version again

  const mark = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h; };

  // ---- the saved version ----
  async function fetchSaved() { // {time, text, data}, or null when nothing has been saved yet
    const r = await fetch(`${doc}?${key}`, {cache: 'no-store'});
    if (r.status === 404) return null;
    if (!r.ok) throw Object.assign(new Error('read ' + r.status), {status: r.status});
    const d = await r.json(), all = d.fields.data.stringValue;
    return {time: d.updateTime, text: all, data: tidy(JSON.parse(all))};
  }
  async function send(all, leaving) {
    // Saves only if the saved version is still the one this device last saw, so one device can't wipe out another's work
    const body = text({writes: [{update: {name: doc.slice(doc.indexOf('projects/')), fields: {data: {stringValue: all}}}, currentDocument: last.time ? {updateTime: last.time} : {exists: false}}]});
    const r = await fetch(`${root}:commit?${key}`, {method: 'POST', body, headers: {'content-type': 'application/json', authorization: 'Bearer ' + await login.token()},
      keepalive: !!leaving && new Blob([body]).size < 64000});   // browsers only finish requests up to 64 KB once the page has closed
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error?.message || r.status), {status: r.status, changed: /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED|NOT_FOUND/.test(d.error?.status)});
    return d.writeResults[0].updateTime;
  }

  // ---- signs in the menu ----
  function say(words, bad) { const p = $('cloudstate'); p.textContent = words; p.classList.toggle('bad', !!bad); $('morebtn').classList.toggle('unsaved', !!bad); }
  function menu(why) { // why: a message to leave up after an unexpected sign-out
    $('cloudin').hidden = !!login.user; $('cloudout').hidden = !login.user; $('cloudstate').hidden = !login.user && !why; $('cloudrule').hidden = false;
    if (why) say(why, true); else if (!login.owner) say(login.user ? `Signed in as ${login.user.name}. Your changes to the layout stay on this device` : '');
  }
  const saved = () => say(last.time ? 'All changes saved, ' + new Date(last.time).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : 'Nothing to save yet');

  // ---- looking at the saved version, and saving ----
  // looked: this page has seen the saved version since it opened or someone signed in. joined: what is on screen is Harry's own version, not a visitor's
  let looked = false, clash = null, timer = 0, checked = 0, failed = 0, line = Promise.resolve();
  const joined = () => login.owner && last.time !== undefined && !layout.visiting();
  const soon = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); }, later = () => { if (joined() && !clash) soon(push, WAIT); };
  // One at a time, in the order asked for. Each can hand on what to do next
  const alone = job => line = line.then(async () => { while (job) job = await job(); }).catch(e => console.warn('Could not save', e));
  const look = () => alone(looking), push = () => alone(saving);

  async function looking() {
    if (clash) return;
    clearTimeout(timer); checked = Date.now(); if (login.owner && !looked) say('Checking…');
    try {
      const s = await fetchSaved(); looked = true; failed = 0;
      if (!login.owner) return visit(s);
      if (!s) { layout.take(); last.time = ''; last.all = ''; return saving; }
      if (!joined()) return join(s);
      if (last.sent?.includes(mark(s.text))) remember(s.time, text(s.data));   // this device's own save, which got there although the page was reloaded or lost its connection before hearing back
      if (s.time === last.time) { layout.take(); return saving; }
      if (bundle() === last.all) { take(s); saved(); } else ask(s);
    } catch (e) {
      console.warn('Could not fetch the saved version', e); if (login.owner) say('Can’t reach the saved version. Your changes are kept on this device', true);
      soon(() => { if (!document.hidden) look(); }, Math.min(RETRY * 2 ** failed++, 3e5));
    }
  }
  async function saving(leaving) {
    if (!joined() || clash) return;
    if (!looked && !leaving) return looking;
    if (!leaving) clearTimeout(timer);
    const all = bundle(); if (all === last.all) { if (looked) saved(); return; }
    say('Saving…'); last.sent = [...last.sent || [], mark(all)].slice(-20); write(LAST, last);
    try { remember(await send(all, leaving), all); if (bundle() === all) saved(); else later(); }
    catch (e) {
      if (!login.owner) return;   // signed out meanwhile
      if (e.changed) return looking;   // saved from another device since: compare the two
      if (e.status === 403) say('This login isn’t allowed to save here', true);
      else { say('Not saved yet. It will try again when you’re online', true); soon(push, RETRY); }
    }
  }
  addEventListener('kiva-change', later);
  addEventListener('online', () => { if (looked) push(); else look(); });
  // Leaving the page saves at once; coming back looks for changes made on another device
  document.addEventListener('visibilitychange', () => { if (document.hidden) alone(() => saving(true)); else if (!looked || Date.now() - checked > RECHECK[login.owner ? 'owner' : 'visitor']) look(); });
  // Another tab of the site has saved, or settled which version to keep. Its layout, labels and numbers have come over as well by now
  onOtherTab(LAST, d => { last = d || {}; if (clash) settle(); if (joined() && bundle() === last.all) saved(); });

  // ---- bringing the saved version in ----
  function take(s) { // everything on screen becomes the saved version
    layout.take(s.data); labels.set(s.data.labels, true); finance.set(s.data.finance); remember(s.time);
  }
  function visit(s) { // a visitor: the saved version, under any changes of their own
    const d = s ? s.data : tidy({}), was = taken(), mine = few(labels.get()), theirs = Object.values(follow(named(was.labels), named(mine), named(d.labels)));
    layout.visit(d); finance.set(followNumbers(was.finance, finance.get(), d.finance)); if (text(theirs) !== text(mine)) labels.set(theirs, true);
    last = {labels: text(d.labels), finance: text(d.finance)}; write(LAST, last);
  }
  function join(s) { // Harry has just signed in here: anything changed on this device sits on top of the saved version
    const was = taken(), changed = Object.keys(layout.get().layouts).length || text([few(labels.get()), finance.get()]) !== text([was.labels, was.finance]);
    if (!changed) { take(s); saved(); return; }
    layout.take(s.data, true);
    if (bundle() === text(s.data)) { layout.take(); remember(s.time); saved(); } else ask(s);
  }
  function ask(s) { clash = s; $('cloudbar').hidden = false; say('Choose which version to keep', true); }
  function settle() { clash = null; $('cloudbar').hidden = true; }
  $('cloudtake').onclick = () => { const s = clash; if (!s) return; layout.backup(layout.dump()); settle(); take(s); saved(); };
  $('cloudkeep').onclick = () => { const s = clash; if (!s) return; layout.backup(text(s.data)); settle(); layout.take(); last.time = s.time; last.all = ''; push(); };

  // ---- signing in and out ----
  let meant = false, owner = login.owner;
  $('cloudin').onclick = () => login.signIn();
  $('cloudout').onclick = async () => { meant = true; await push(); login.signOut().catch(e => { meant = false; console.warn(e); }); };
  login.onChange(() => {
    const before = owner; owner = login.owner;
    if (before && !owner) { clearTimeout(timer); if (clash) settle(); }
    menu(before && !login.user && !meant ? 'You’ve been signed out. Sign in again to keep saving' : ''); meant = false;
    if (before !== owner) { looked = false; look(); }
  });

  menu(); window.kivaCloud = {login};
  look();
}
