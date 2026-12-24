// Keeps people on the newest version of the site. Browsers may show a copy of the page that is up to 10 minutes old, and a tab left open keeps its version
// for days. So the page asks the server for its date as it opens, and again when someone comes back to it, and reloads itself if there is a newer one.
// It never reloads over something in progress: changes not yet saved online, an open window or panel, a selected object or label, a tour or a 360° picture. Layout changes are kept either way.
(() => {
  const AWAY = 60e3, KEY = 'sauna-site-fresh', mine = Date.parse(document.lastModified), opened = performance.now();
  let hidden = 0, used = false;
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { used = true; }, {capture: true, passive: true});
  const busy = () => document.querySelector('dialog[open], #morebtn.unsaved, #cloudbar:not([hidden]), #sel:not([hidden]), #labedit:not([hidden]), .side:not([hidden])') || document.body.matches('.touring, .pano-open, .lab-placing');
  async function check(first) {
    try {
      const r = await fetch(location.pathname, {cache: 'no-cache'}), at = r.headers.get('last-modified'), then = Date.parse(at);
      if (!r.ok || !(then > mine + 1000) || (first ? used || performance.now() - opened > 15e3 : false) || busy()) return;
      const [was, time] = (sessionStorage.getItem(KEY) || '').split('|');
      if (was === at || Date.now() - time < 60e3) return;   // already tried this one, or only just reloaded: never go round in circles
      sessionStorage.setItem(KEY, `${at}|${Date.now()}`); location.reload();
    } catch (e) {}   // no connection: carry on with what is here
  }
  check(true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidden = Date.now(); else if (hidden && Date.now() - hidden > AWAY) check(false); });
  addEventListener('pageshow', e => { if (e.persisted) check(false); });
})();
