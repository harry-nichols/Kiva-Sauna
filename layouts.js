// Which things stand where in each phase: the site's own layout, the version Harry saved (cloud.js) and what the viewer has changed.
// scene.js draws them and answers the buttons. Nothing here touches the page, so tools/layout/check.mjs can test it.
//
// A thing is {kind, x, z, r, s}: metres east and south, its turn in radians, and its size, left out when it is as made. Every layout that comes in,
// from wherever, is put in that one form, so the same layout always compares the same and saves as the same text.
//
// Only the phases a viewer has changed are kept, as {list, base, from}. `from` is the site's layout they started with and `base` is its stamp,
// so that a newer layout can be brought in around their own changes. Every other phase follows the site, whatever happens to it.

const TURN = 2 * Math.PI, ONE = [1, 1, 1];
const num = (v, or) => Number.isFinite(+v) ? +v : or, to = (n, places) => +n.toFixed(places);
export function thing(o) {
  const [kind, x, z, r, s] = Array.isArray(o) ? o : [o?.kind, o?.x, o?.z, o?.r, o?.s]; if (typeof kind !== 'string') return null;
  const turn = num(r, 0), size = Array.isArray(s) && s.length === 3 ? s.map(n => to(Math.max(.2, Math.abs(num(n, 1))), 3)) : ONE;   // nothing flat or inside out
  return {kind, x: to(num(x, 0), 2), z: to(num(z, 0), 2), r: to(Math.abs(turn) > 3.142 ? turn - TURN * Math.round(turn / TURN) : turn, 3), ...(size.some(n => n !== 1) && {s: size})};
}
const row = ({kind, x, z, r, s}) => s ? [kind, x, z, r, s] : [kind, x, z, r];
// Anything in it that isn't a thing is left out. A list with nothing else in it isn't a layout
const list = l => { if (!Array.isArray(l)) return null; const out = l.map(thing).filter(Boolean); return out.length || !l.length ? out : null; };

const between = (a, b) => { const d = Math.abs(a - b) % TURN; return Math.min(d, TURN - d); };   // two turns, the short way round
const same = (a, b) => a.kind === b.kind && Math.abs(a.x - b.x) < .02 && Math.abs(a.z - b.z) < .02 && between(a.r, b.r) < .005 && (a.s || ONE).every((n, i) => Math.abs(n - (b.s || ONE)[i]) < .002);
// How many things of one list stand just where the other has them
const shared = (a, b) => { const left = [...a]; return b.filter(o => { const i = left.findIndex(p => same(p, o)); if (i >= 0) left.splice(i, 1); return i >= 0; }).length; };
const alike = (a, b) => a.length === b.length && (a.every((o, i) => same(o, b[i])) || shared(a, b) === b.length);
const stamp = l => { let h = 0; for (const c of JSON.stringify(l)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };

// The site's layout as it is now with the viewer's own changes on top: what they moved, turned or resized stays where they put it, what they deleted
// stays deleted and what they added stays. Everything they left alone follows the site. Their changes are the difference from `start`, the layout they
// began with. newer(kind) says what the site has since swapped a kind for (the Pop-up's check-in desk for the basic one): it is still the same thing.
export function around(mine, start, now, newer = kind => kind) {
  // Which thing in one list is which in the other: first those that haven't moved, then the nearest of the same kind
  const pair = (a, b) => {
    const found = new Map(), used = new Set(), put = (o, q) => { if (!found.has(o) && !used.has(q)) { found.set(o, q); used.add(q); } };
    a.forEach(o => { const q = b.find(q => !used.has(q) && same(o, q)); if (q) put(o, q); });
    a.filter(o => !found.has(o)).flatMap(o => b.filter(q => !used.has(q) && q.kind === o.kind).map(q => [Math.hypot(o.x - q.x, o.z - q.z), o, q])).sort((x, y) => x[0] - y[0]).forEach(([, o, q]) => put(o, q));
    return found;
  };
  const own = pair(start, mine), next = pair(start, now);
  for (const w of start) if (!next.has(w) && newer(w.kind) !== w.kind) { const n = now.find(n => n.kind === newer(w.kind) && ![...next.values()].includes(n)); if (n) next.set(w, n); }
  const was = new Map([...next].map(([w, n]) => [n, w])), ofSite = new Set(own.values());
  // Something new on the site that it has only one of, when they already have one of their own: theirs is the one that stays
  for (const n of now) if (!was.has(n) && now.filter(q => q.kind === n.kind).length === 1) {
    const m = mine.find(m => !ofSite.has(m) && newer(m.kind) === n.kind); if (m) { const w = {}; was.set(n, w); own.set(w, m); ofSite.add(m); }   // it started nowhere, so theirs counts as moved
  }
  const out = now.flatMap(n => { const w = was.get(n), m = own.get(w); return w && !m ? [] : m && !same({...w, kind: m.kind}, m) ? [{...m, kind: n.kind}] : [n]; });
  for (const w of start) { const m = own.get(w); if (m && !next.has(w) && !same(w, m)) out.push(m); }   // moved by them, since dropped by the site
  return out.concat(mine.filter(m => !ofSite.has(m) && !out.some(o => same(o, m))));
}

// design: the site's rows for each phase. known(kind): can this page draw it? newer(phase, kind): what the site has since swapped it for
// screen: {phase(), list(), show(phase, list)}. save(text) keeps it in this browser. offer(update) shows the bar about a newer layout, or hides it
// wait: Harry's saved version is still to come, and until it has, nothing is judged against the site
export function initLayouts({design: rows, known, newer, screen, save, offer, wait}) {
  const drawn = l => l.filter(o => known(o.kind));   // what the page has no model for can't be shown, so that it is missing isn't a change
  const design = Object.fromEntries(Object.entries(rows).map(([k, l]) => [k, {list: drawn(list(l)), stamp: stamp(l)}]));
  let saved = {}, mine = {}, waiting = wait, visiting = false;
  // The site's layout is the design, unless Harry saved another one: then everyone else sees that
  const site = k => saved[k] || design[k], now = k => mine[k]?.list || site(k).list;
  const updated = (k, {list: l, from}, to) => around(l, from, to, kind => newer(k, kind));

  // Phases as they are kept, copied and sent, always in the same order
  const put = of => { const out = {layouts: {}, base: {}, from: {}}; for (const k in design) if (of[k]) { out.layouts[k] = of[k].list; out.base[k] = of[k].base; if (of[k].from) out.from[k] = of[k].from.map(row); } return out; };
  function read(d) {
    if (!d?.layouts || typeof d.layouts !== 'object') throw new Error('Not a layout');
    const out = {}; for (const k in design) { const l = list(d.layouts[k]); if (l) out[k] = {list: l, base: d.base?.[k] ?? 0, from: list(d.from?.[k])}; }
    return out;
  }
  const store = () => save(JSON.stringify({v: 2, ...put(mine)}));

  // What is on screen now. A phase that is as the site has it isn't theirs, or isn't any longer
  function note() {
    const k = screen.phase(), l = screen.list(), m = mine[k];
    if (!m) { if (!alike(l, site(k).list)) mine[k] = {list: l, base: site(k).stamp, from: site(k).list}; }
    else if (JSON.stringify(l) !== JSON.stringify(drawn(m.list))) m.list = l.concat(m.list.filter(o => !known(o.kind)));   // what can't be shown is kept
    drop();
  }
  function drop() { if (!waiting) for (const k in mine) if (alike(mine[k].list, site(k).list)) delete mine[k]; }
  function redraw() { const k = screen.phase(); if (!alike(drawn(now(k)), screen.list())) screen.show(k, now(k)); }

  // The phases of theirs that the site has a newer layout for
  function update() {
    if (waiting) return;
    for (const k in mine) if (!mine[k].from && mine[k].base === site(k).stamp) mine[k].from = site(k).list;
    const behind = Object.keys(mine).filter(k => {
      const m = mine[k], at = site(k); if (m.base === at.stamp) return false; if (!m.from) return true;
      const next = updated(k, m, at.list);
      // Nothing of their own is left once the update is in, so follow the site. A copy they asked for (its base is 0) stays as it is until they say
      if (m.base && alike(next, at.list)) { delete mine[k]; redraw(); return false; }
      if (alike(next, m.list)) { m.base = at.stamp; m.from = at.list; return false; }   // it has everything already
      return true;
    });
    offer(behind.length ? {
      keeps: behind.every(k => mine[k].from),   // some saves of 21 and 22 Dec 2026 don't say which layout they started from, so theirs can only stay as it is or be swapped for the site's
      go() {
        note(); for (const k of behind) if (mine[k]?.from) mine[k] = {list: updated(k, mine[k], site(k).list), base: site(k).stamp, from: site(k).list}; else delete mine[k];
        drop(); redraw(); store(); offer(null);
      },
      no() { for (const k of behind) if (mine[k]) mine[k].base = site(k).stamp; store(); offer(null); }
    } : null);
  }
  const settle = () => { drop(); redraw(); update(); store(); };

  // To keep or share: every phase that isn't as designed
  function copy() {
    note(); const all = {};
    for (const k in design) if (saved[k]) all[k] = {list: now(k), base: design[k].stamp, from: design[k].list}; else if (mine[k]) all[k] = mine[k];
    return {v: 2, phase: screen.phase(), ...put(all)};
  }

  return {
    copy, list: now, site: k => site(k).list, design: k => design[k].list, isMine: k => !!mine[k],
    // The start of a visit: what this browser kept, or nothing. Throws, with nothing changed, when that isn't a layout
    open(d) { mine = d ? read(d) : {}; const k = screen.phase(); screen.show(k, now(k)); settle(); },
    // After every change on screen
    changed() { note(); store(); },
    go(k) { if (!Object.hasOwn(design, k)) return; note(); screen.show(k, now(k)); store(); },
    // Another tab of the site has changed it: show the same here. Only the tab that was used saves, or two tabs could go on answering each other
    other(d) { try { mine = read(d); } catch (e) { return; } redraw(); update(); },

    // Bring back a copy. Throws, with nothing changed, when it isn't a layout. all: the phases that aren't in it follow the site again.
    // Copies made before 24 Dec 2026 (they have no `base`) don't say so, and only change the phases they hold
    load(d, all = !!d?.base) {
      const k = Object.hasOwn(design, d?.phase) ? d.phase : screen.phase(), got = Array.isArray(d?.objects) ? read({layouts: {[k]: d.objects}, from: {[k]: site(k).list}}) : read(d);
      note(); for (const p in got) got[p].base = got[p].from && alike(got[p].from, site(p).list) ? site(p).stamp : 0;
      mine = all ? got : {...mine, ...got}; drop(); screen.show(k, now(k)); update(); store();
    },

    // ---- For cloud.js ----
    get() { note(); return put(mine); },
    tidy: d => put(read({...d, layouts: d?.layouts || {}})),
    // A visitor: the saved version goes under their own changes. It gets the updates made to the design since it was saved, around Harry's changes
    visit(d) {
      note(); saved = {}; const got = read(d);
      for (const k in got) { const g = got[k], to = design[k], l = drawn(g.from && g.base !== to.stamp ? updated(k, g, to.list) : g.list); if (!alike(l, to.list)) saved[k] = {list: l, stamp: stamp(l)}; }
      visiting = true; waiting = false; settle();
    },
    visiting: () => visiting,
    // Harry: the saved version is his own to change, and is what he sees. Without `d` it is what is on screen already.
    // over: he has just signed in, so what was changed here goes on top. Those phases started where the saved ones did, or his earlier changes to them
    // would no longer count as his. Nothing is judged yet, because he may still choose the saved version
    take(d, over) {
      const all = copy(), here = mine; saved = {}; mine = read(d || all);
      if (over) for (const k in here) mine[k] = {...(mine[k] || here[k]), list: here[k].list};
      visiting = false; waiting = !!over; settle();
    }
  };
}
