// Saving to the site: Harry signs in with Google once per device, and every change is then kept in a small Firebase database.
//
//  - Harry, signed in: changes save themselves about a second after they are made, and other signed-in devices pick them up when opened.
//  - Everyone else, signed in or not: sees the last saved version. Anything they move stays in their own browser, as it always has.
//
// One document, site/live, holds one piece of JSON: the phases Harry has edited (with the stamp of the default each came
// from), the changed labels and the moved finance sliders. Anything left out follows the code, so updates still come through.
// Visitors read it from a plain web address, so they download no library. login.js does the signing in; tools/cloud/ has the rules, steps and test.
import {login} from './login.js';
const LAST = 'sauna-site-cloud-v1';
const WAIT = 1200, RETRY = 20000, RECHECK = 15000;
const $ = id => document.getElementById(id);
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) {} };

export async function initCloud() {
  if (!login.on) return;
  const {projectId, apiKey} = window.KIVA_CLOUD;
  await window.kivaFinanceReady;
  const root = `${login.dataUrl}/v1/projects/${projectId}/databases/(default)/documents`, doc = `${root}/site/live`, key = `key=${encodeURIComponent(apiKey)}`;

  // ---- what is on screen, as one piece of text ----
  // A site label with nothing changed is left out. The toilet's always stays: labels.js reads a list without any site label as an old one.
  const labels = () => window.kivaLabels.get().filter(l => !l.key || l.key === 'toilet' || Object.keys(l).length > 1);
  const PLAIN = {labels: '[{"key":"toilet"}]', finance: '{}'};
  let last = read(LAST) || {};  // what this device last had in common with the saved version: {time, all, labels, finance}, and `sent`, marks of saves not confirmed since
  if (window.kivaLayout.unread) last = {labels: last.labels, finance: last.finance};   // its own layout is lost, so ask rather than save an empty one over the saved version
  const finance = () => window.kivaFinance ? window.kivaFinance.get() : JSON.parse(last.finance || PLAIN.finance);
  const bundle = () => JSON.stringify({v: 2, ...window.kivaLayout.get(), labels: labels(), finance: finance()});
  const remember = (time, all = bundle()) => { const d = JSON.parse(all); last = {time, all, labels: JSON.stringify(d.labels), finance: JSON.stringify(d.finance)}; write(LAST, last); };

  const mark = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h; };

  // ---- the saved version ----
  async function fetchSaved() { // {time, data} or null when nothing has been saved yet
    const r = await fetch(`${doc}?${key}`, {cache: 'no-store'});
    if (r.status === 404) return null;
    if (!r.ok) throw Object.assign(new Error('read ' + r.status), {status: r.status});
    const d = await r.json(), text = d.fields.data.stringValue, data = JSON.parse(text);
    return {time: d.updateTime, text, data: {...data, layouts: data.layouts || {}, base: data.base || {}, labels: data.labels || JSON.parse(PLAIN.labels), finance: data.finance || {}}};
  }
  async function send(all, keepalive) {
    // Saves only if the saved version is still the one this device last saw, so one device can't wipe out another's work
    const r = await fetch(`${root}:commit?${key}`, {method: 'POST', keepalive, headers: {'content-type': 'application/json', authorization: 'Bearer ' + await login.token()},
      body: JSON.stringify({writes: [{update: {name: doc.slice(doc.indexOf('projects/')), fields: {data: {stringValue: all}}}, currentDocument: last.time ? {updateTime: last.time} : {exists: false}}]})});
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error?.message || r.status), {status: r.status, changed: /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED|NOT_FOUND/.test(d.error?.status)});
    return d.writeResults[0].updateTime;
  }

  // ---- signs in the menu ----
  let owner = login.owner, clash = null, busy = false, timer = 0, checked = 0;
  function say(text, bad) { const p = $('cloudstate'); p.textContent = text; p.classList.toggle('bad', !!bad); $('morebtn').classList.toggle('unsaved', !!bad); }
  function menu(why) { // why: a message to leave up after an unexpected sign-out
    $('cloudin').hidden = !!login.user; $('cloudout').hidden = !login.user; $('cloudstate').hidden = !login.user && !why; $('cloudrule').hidden = false;
    if (why) say(why, true); else if (!login.owner) say(login.user ? `Signed in as ${login.user.name}. Your changes to the layout stay on this device` : '');
  }
  const saved = () => say(last.time ? 'All changes saved, ' + new Date(last.time).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : 'Nothing to save yet');
  // ---- saving ----
  const later = (ms = WAIT) => { clearTimeout(timer); timer = setTimeout(push, ms); };
  async function push(keepalive = false) {
    clearTimeout(timer);
    if (!owner || clash) return;
    if (busy) return later(300);
    const all = bundle();
    if (all === last.all) return saved();
    busy = true; say('Saving…'); last.sent = [...last.sent || [], mark(all)].slice(-20); write(LAST, last);
    let again = 0;
    try { remember(await send(all, keepalive === true && all.length < 60000), all); if (bundle() !== all) again = WAIT; else saved(); }
    catch (e) {
      if (!owner) return; // signed out meanwhile
      if (e.changed) again = -1; // saved from another device since: compare the two
      else if (e.status === 403) say('This login isn’t allowed to save here', true);
      else { say('Not saved yet. It will try again when you’re online', true); again = RETRY; }
    } finally { busy = false; }
    if (again < 0) pull(); else if (again) later(again);
  }
  addEventListener('kiva-change', () => { if (owner && !clash) later(); });
  addEventListener('online', () => push());

  // ---- bringing the saved version in ----
  function take(s) { // everything on screen becomes the saved version
    window.kivaLayout.publish(null); window.kivaLayout.set(s.data); window.kivaLabels.set(s.data.labels, true); window.kivaFinance?.set(s.data.finance);
    remember(s.time);
  }
  function visit(s) { // a visitor: the saved version, under any changes of their own
    window.kivaLayout.publish(s?.data.layouts, s?.data.base, s?.data.from);
    const d = s ? s.data : {labels: JSON.parse(PLAIN.labels), finance: {}}, own = {};
    if (JSON.stringify(labels()) === (last.labels || PLAIN.labels)) { window.kivaLabels.set(d.labels, true); own.labels = JSON.stringify(labels()); }
    if (JSON.stringify(finance()) === (last.finance || PLAIN.finance)) { window.kivaFinance?.set(d.finance); own.finance = JSON.stringify(finance()); }
    last = {labels: last.labels, finance: last.finance, ...own}; write(LAST, last);
  }
  function ask(s) {
    clash = s; $('cloudbar').hidden = false; say('Choose which version to keep', true);
  }
  const settle = () => { clash = null; $('cloudbar').hidden = true; };
  $('cloudtake').onclick = () => { const s = clash; if (!s) return; window.kivaLayout.backup(window.kivaLayout.dump()); settle(); take(s); saved(); };
  $('cloudkeep').onclick = () => { const s = clash; if (!s) return; window.kivaLayout.backup(JSON.stringify(s.data)); settle(); last.time = s.time; last.all = ''; push(); };
  async function pull() {
    if (busy || clash) return;
    busy = true; checked = Date.now(); let send = false;
    try {
      const s = await fetchSaved();
      if (!owner) return visit(s);
      if (!s) { last.time = ''; last.all = ''; send = true; }
      // This device's own save, which got there although the page was reloaded or lost its connection before hearing back
      else if (s.time !== last.time && last.sent?.includes(mark(s.text))) { remember(s.time, s.text); send = bundle() !== last.all; if (!send) saved(); }
      else if (s.time === last.time) { send = bundle() !== last.all; if (!send) saved(); }
      else if (bundle() === last.all) { take(s); saved(); }
      else ask(s);
    } catch (e) { console.warn('Could not fetch the saved version', e); if (owner) { say('Can’t reach the saved version. Your changes are kept on this device', true); later(RETRY); } }
    finally { busy = false; }
    if (send) push();
  }
  // Leaving the page saves at once; coming back looks for changes made on another device
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (owner) push(true); } else if (Date.now() - checked > RECHECK) pull(); });

  // ---- signing in and out ----
  let leaving = false;
  $('cloudin').onclick = () => login.signIn();
  $('cloudout').onclick = async () => { leaving = true; if (owner) await push(); login.signOut().catch(e => { leaving = false; console.warn(e); }); };
  login.onChange(async () => {
    const before = owner; owner = login.owner;
    if (before && !owner) { clearTimeout(timer); if (clash) settle(); }
    menu(before && !login.user && !leaving ? 'You’ve been signed out. Sign in again to keep saving' : ''); leaving = false;
    if (!before && owner) join(); else if (before !== owner) pull();
  });
  async function join() { // Harry has just signed in here: anything changed on this device sits on top of the saved version
    if (busy) return void setTimeout(join, 200);
    busy = true; say('Checking…'); let send = false;
    try {
      const s = await fetchSaved(), mine = window.kivaLayout.get(), changed = Object.keys(mine.layouts).length || JSON.stringify(labels()) !== (last.labels || PLAIN.labels) || JSON.stringify(finance()) !== (last.finance || PLAIN.finance);
      if (!s) { last.time = ''; last.all = ''; send = true; }
      else if (!changed) { take(s); saved(); }
      else {
        window.kivaLayout.publish(null); window.kivaLayout.set({layouts: {...s.data.layouts, ...mine.layouts}, base: {...mine.base, ...s.data.base}, from: {...s.data.from, ...mine.from}});
        if (bundle() === JSON.stringify(s.data)) { remember(s.time); saved(); } else ask(s);
      }
    } catch (e) { console.warn(e); say('Can’t reach the saved version. Your changes are kept on this device', true); setTimeout(() => { if (owner) join(); }, RETRY); }
    finally { busy = false; }
    if (send) push();
  }

  menu(); if (owner) say('Checking…');
  window.kivaCloud = {push, pull, login, get state() { return {owner, clash: !!clash, last}; }};
  pull();
}
