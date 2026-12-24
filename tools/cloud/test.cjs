// Tests saving with Firebase's own emulator and the real rules. Nothing here touches the live project.
//   npm run test-saving      in tools/, after npm ci. Needs Java and Playwright, and fetches Firebase. NM=<node_modules> takes everything from another folder
// It has three parts, about a minute each: PART=1 is signing in and sharing, PART=2 is changes surviving a reload, PART=3 is two tabs, keeping up with
// Harry's version and lost connections. Run them at once to save time.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), {serve, stayHome} = require('../serve.cjs'), {emulator, google, wait, OWNER} = require('./emulator.cjs');
const NM = path.resolve(process.env.NM || path.join(__dirname, '../node_modules')), repo = path.join(__dirname, '../..'), shots = process.argv[2], PART = +process.env.PART || 0;
const design = path.join(repo, 'design.js'); let redesign = null; // stands in for an update to the site: it is given the layouts, and changes them
const redesigned = () => { const all = structuredClone(require(design).DEFAULTS); redesign(all); return fs.readFileSync(design, 'utf8').replace(/(?<=DEFAULTS = )\{[^]*?\n\}/, () => JSON.stringify(all)); };
let bad = 0; const check = (name, ok, got) => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : (JSON.stringify(got) || '').slice(0, 300)); if (!ok) bad++; };
(async () => {
  let browser, srv, emu;
  try {
    emu = await emulator(NM, PART * 20);   // each part has its own, so that they can run at the same time
    const {base, owner} = emu, other = await emu.signUp('other@example.com');
    const put = (doc, tok, fields = {data: {stringValue: '{}'}}) => fetch(base + doc, {method: 'PATCH', headers: tok ? {authorization: 'Bearer ' + tok} : {}, body: JSON.stringify({fields})}).then(r => r.status);
    check('rules: no login cannot save', await put('site/live') === 403);
    check('rules: another login cannot save', await put('site/live', other.idToken) === 403);
    check('rules: owner cannot write elsewhere', await put('other/x', owner.idToken) === 403);
    check('rules: only the data field', await put('site/live', owner.idToken, {junk: {stringValue: 'x'}}) === 403);
    const ask = (doc, tok) => fetch(base + doc, {headers: tok ? {authorization: 'Bearer ' + tok} : {}}).then(r => r.status);
    check('rules: only Harry can see when the helper was last on', await ask('site/helper') === 403 && await ask('site/helper', other.idToken) === 403 && await ask('site/helper', owner.idToken) === 404);
    const savedDoc = () => fetch(base + 'site/live').then(r => r.json()).then(d => d.fields && JSON.parse(d.fields.data.stringValue));

    srv = await serve(repo, place => place === '/blank.html' ? 'x' : place === '/design.js' && redesign ? redesigned() : emu.answer(place)); const {url} = srv;
    browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
    async function device(viewport, seed, c) { // c: another tab in that browser
      c ||= await browser.newContext({viewport}); const pg = await c.newPage();
      pg.on('pageerror', e => check('no page error', false, e.message));
      await pg.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1500); }); // the picture isn't what is being tested
      await stayHome(pg, NM, url, emu.auth, emu.data);
      if (seed) { await pg.goto(url + 'blank.html'); await pg.evaluate(s => { for (const k in s) localStorage.setItem(k, s[k]); }, seed); }
      const open = async () => { await pg.goto(url); await pg.waitForFunction(() => window.kivaCloud && window.kivaDebug, null, {timeout: 40000}); await pg.evaluate(() => kivaDebug.renderer.setAnimationLoop(null)); await wait(1200); };
      await open();
      return {pg, open, c,
        n: () => pg.evaluate(() => kivaDebug.objects.length),
        add: () => pg.evaluate(() => document.querySelector('#lib button[data-k=bench]').click()),
        phase: p => pg.evaluate(p => document.querySelector(`#phases [data-p=${p}]`).click(), p),
        at: kind => pg.evaluate(k => kivaDebug.objects.filter(o => o.userData.kind === k).map(o => [o.position.x, o.position.z]).join(' '), kind),
        move: (kind, x, z) => pg.evaluate(([kind, x, z]) => { const o = kivaDebug.objects.find(o => o.userData.kind === kind); o.position.x = x; o.position.z = z; kivaDebug.persist(); }, [kind, x, z]),
        signIn: async (mail = OWNER) => { // the same account Google's own window would hand back; the window itself can't be tested here
          await pg.evaluate(() => document.getElementById('cloudin').click()); await pg.waitForSelector('#signingo:enabled');
          if (shots) await pg.screenshot({path: path.join(shots, `sign-in-${viewport.width}.png`)});
          await pg.evaluate(async g => { const {auth, m} = await kivaCloud.login.load(); await m.signInWithCredential(auth, m.GoogleAuthProvider.credential(g)); }, google(mail)); await wait(1500); },
        text: id => pg.evaluate(i => document.getElementById(i).textContent, id),
        shown: id => pg.evaluate(i => !document.getElementById(i).hidden && getComputedStyle(document.getElementById(i)).display !== 'none', id),
        click: id => pg.evaluate(i => document.getElementById(i).click(), id)};
    }
    const DESK = {width: 1280, height: 800}, PHONE = {width: 390, height: 780}, forget = () => fetch(base + 'site/live', {method: 'DELETE', headers: {authorization: 'Bearer owner'}});

    let d;
    if (!PART || PART === 1) {
    const mac = await device(DESK), start = await mac.n();
    check('nothing saved yet: site layout shows', start > 20, start);
    await mac.add(); await wait(1600);
    check('not signed in: nothing sent', !await savedDoc());
    await mac.signIn('other@example.com');
    check('someone else can sign in but does not save', !await savedDoc() && /stay on this device/.test(await mac.text('cloudstate')), await mac.text('cloudstate'));
    await mac.click('cloudout'); await wait(1200); check('and sign out', await mac.shown('cloudin'));
    await mac.signIn(); check('sign-in box closes', !await mac.pg.evaluate(() => document.getElementById('signin').open));
    check('edits made before signing in are saved', (await savedDoc())?.layouts.phase1?.length === start + 1, await mac.text('cloudstate'));
    check('menu says saved', /All changes saved/.test(await mac.text('cloudstate')), await mac.text('cloudstate'));
    await mac.pg.evaluate(() => { const e = document.getElementById('fin-fill'); e.value = 75; e.dispatchEvent(new Event('input', {bubbles: true})); kivaLabels.set([...kivaLabels.get(), {text: 'Harry label', x: 1, y: 1, z: 1, h: 2}]); });
    await wait(2200); d = await savedDoc();
    check('finance slider and label saved', d.finance.fill === 75 && d.labels.some(l => l.text === 'Harry label'), d);

    const guest = await device(PHONE);
    check('visitor sees the saved version', await guest.n() === start + 1 && await guest.pg.evaluate(() => kivaFinance.get().fill === 75 && kivaLabels.get().some(l => l.text === 'Harry label')), await guest.n());
    check('visitor: no version bar', !await guest.shown('newer') && !await guest.shown('cloudbar'));
    if (shots) { await guest.pg.evaluate(() => document.getElementById('menu').showPopover()); await guest.pg.screenshot({path: path.join(shots, 'visitor-menu-phone.png')}); await guest.pg.evaluate(() => document.getElementById('menu').hidePopover()); }

    const phone = await device(PHONE); await phone.signIn();
    check('clean second device signs in without a question', !await phone.shown('cloudbar') && await phone.n() === start + 1);
    await phone.add(); await wait(2000);
    check('phone edit saved', (await savedDoc()).layouts.phase1.length === start + 2);
    if (shots) { await phone.pg.evaluate(() => document.getElementById('menu').showPopover()); await phone.pg.screenshot({path: path.join(shots, 'signed-in-menu-phone.png')}); await phone.pg.evaluate(() => document.getElementById('menu').hidePopover()); }
    await mac.open(); check('laptop picks it up when opened', await mac.n() === start + 2 && !await mac.shown('cloudbar'), await mac.n());
    await guest.open(); check('visitor follows it too', await guest.n() === start + 2, await guest.n());

    await guest.pg.evaluate(() => document.querySelector('#lib button[data-k=chair]').click()); await wait(1500); await guest.open();
    check('visitor keeps own edit, nothing sent', await guest.n() === start + 3 && (await savedDoc()).layouts.phase1.length === start + 2 && !await guest.shown('newer'), await guest.n());
    await mac.add(); await wait(2000); await guest.open();
    check('visitor with edits is offered the newer one', await guest.shown('newer') && await guest.n() === start + 3);
    await guest.click('newerGo'); check('and can take it, with their own chair still there', await guest.n() === start + 4 && await guest.pg.evaluate(() => kivaLayout.get().layouts.phase1.length) === start + 4, await guest.n());

    // Phone is now behind; it edits before looking
    await phone.add(); await phone.add(); await wait(2200);
    check('two devices changed: asks', await phone.shown('cloudbar') && (await savedDoc()).layouts.phase1.length === start + 3);
    if (shots) await phone.pg.screenshot({path: path.join(shots, 'choose-version-phone.png')});
    await phone.click('cloudkeep'); await wait(1500);
    check('keep this device: saved', (await savedDoc()).layouts.phase1.length === start + 4 && !await phone.shown('cloudbar'), (await savedDoc()).layouts.phase1.length);
    await mac.pg.evaluate(() => document.querySelector('#lib button[data-k=chair]').click()); await wait(2200); check('laptop asks in turn', await mac.shown('cloudbar'));
    await mac.click('cloudtake'); await wait(800); check('use saved: taken, own copy kept', await mac.n() === start + 4 && await mac.shown('earlier'), await mac.n());

    await mac.c.setOffline(true); await mac.add(); await wait(2500);
    check('offline: says not saved', /Not saved yet/.test(await mac.text('cloudstate')), await mac.text('cloudstate'));
    await mac.c.setOffline(false); await mac.pg.evaluate(() => dispatchEvent(new Event('online'))); await wait(1500);
    check('back online: saved', (await savedDoc()).layouts.phase1.length === start + 5);
    await mac.click('cloudout'); await wait(1500);
    check('sign out keeps the view and stops saving', await mac.n() === start + 5 && await mac.shown('cloudin') && !await mac.shown('newer'), await mac.n());
    await mac.add(); await wait(2000); check('signed out edit not sent', (await savedDoc()).layouts.phase1.length === start + 5);

    await phone.pg.evaluate(() => kivaCloud.login.signOut()); await wait(1200);
    check('losing the login says so', await phone.shown('cloudstate') && /Sign in again/.test(await phone.text('cloudstate')), await phone.text('cloudstate'));

    // A browser that already held edits from before this feature
    const list = (await savedDoc()).layouts.phase1.slice(0, 10), stampless = JSON.stringify({v: 2, phase: 'phase2', layouts: {phase2: list}, base: {phase2: 5}});
    const old = await device(DESK, {'sauna-site-layout-v5': stampless});
    const vision = () => old.pg.evaluate(() => kivaLayout.get().layouts.phase2?.length);
    check('old edits still show', await vision() === 10, await vision());
    await old.signIn(); check('old edits: asks before anything is replaced', await old.shown('cloudbar') && await vision() === 10);
    await old.click('cloudkeep'); await wait(1500); d = await savedDoc();
    check('old edits join the saved version', d.layouts.phase2?.length === 10 && d.layouts.phase1.length === start + 5, Object.keys(d.layouts));

    // The owner's browser holds a layout that can no longer be read: what is left of it must not replace the saved version
    const torn = await device(DESK), text = JSON.stringify(d); await torn.signIn(); await torn.pg.goto(url + 'blank.html');
    await torn.pg.evaluate(() => { const k = 'sauna-site-layout-v5'; localStorage.setItem(k, localStorage.getItem(k).slice(0, 40)); });
    await torn.open(); await wait(1500);
    check('unreadable layout: the saved version brings it back', await torn.n() === start + 5 && !await torn.shown('cloudbar') && await torn.shown('earlier'), await torn.n());
    check('and it saves nothing by itself', JSON.stringify(await savedDoc()) === text);
    }
    if (!PART || PART === 2) {
    // ---- What Harry and visitors change is still there after a reload, also when the site's own design is updated in between ----
    const stays = async (who, dev, signedIn) => {
      const state = () => dev.pg.evaluate(() => { const {layouts} = kivaLayout.get(), at = (p, k) => (layouts[p] || []).filter(o => o.kind === k).map(o => [o.x, o.z, o.r]); return {logs: at('phase1', 'log_stack'), hosts: at('phase1', 'person_host').length, tables: at('growth', 'table').length, vision: at('phase2', 'hottub_wood'), money: kivaFinance.get()}; });
      const {phase, move} = dev;
      // Turned the way the rotate ring does it, all the way round. What counts is the way each object faces on screen, not the saved number
      const TURN = ['sauna_black', 'sauna_blue', 'bucket_shower', 'firepit', 'reserve_log', 'sign', 'reserve_board', 'festoon_post', 'festoon_rail', 'wall_canvas', 'car', 'bike'];
      const facing = v => v.pg.evaluate(async ([kinds, spots]) => { document.querySelector('#phases [data-p=phase1]').click(); return kinds.map((k, i) => { const [x, z] = spots[i], o = kivaDebug.objects.filter(o => o.userData.kind === k).sort((a, b) => Math.hypot(a.position.x - x, a.position.z - z) - Math.hypot(b.position.x - x, b.position.z - z))[0]; o.updateMatrixWorld(true); const e = o.matrixWorld.elements; return (Math.round(Math.atan2(e[8], e[10]) * 180 / Math.PI) + 360) % 360; }).join(); }, [TURN, spots]);
      await phase('phase1'); await move('log_stack', -4, 8.5);
      const spots = await dev.pg.evaluate(kinds => { const at = kinds.map((k, i) => { const o = kivaDebug.objects.find(o => o.userData.kind === k), a = (i * 30 + 10) * Math.PI / 360; o.quaternion.set(0, Math.sin(a), 0, Math.cos(a)); return [o.position.x, o.position.z]; }); kivaDebug.persist(); return at; }, TURN);
      const turned = TURN.map((k, i) => i * 30 + 10).join(), turnsKept = async (when, v = dev) => { const f = await facing(v); check(`${who}: turned objects face the same way ${when}`, f === turned, f); };
      await turnsKept('before a reload');
      await dev.pg.evaluate(() => { const o = kivaDebug.objects.find(o => o.userData.kind === 'person_host'); kivaDebug.select(o); document.getElementById('del').click(); });
      await phase('growth'); await dev.pg.evaluate(() => { kivaDebug.select(kivaDebug.objects.find(o => o.userData.kind === 'table')); document.getElementById('dup').click(); });
      await phase('phase2'); await move('hottub_wood', 20, 12);
      await dev.pg.evaluate(() => { const v = {weekends: 5, sessions: 7, fill: 45, cost: 12.5, trust: 2, friends: .5}; for (const k in v) { const e = document.getElementById('fin-' + k); e.value = v[k]; e.dispatchEvent(new Event('input', {bubbles: true})); } kivaFeatures.set('phase1', 'bughotel', false); kivaFeatures.set('growth', 'mural', false); });
      const before = await state();
      check(who + ': the changes were made', before.logs[0]?.[0] === -4 && before.hosts === 0 && before.tables === 3 && before.vision[0]?.[0] === 20 && before.money.features?.phase1?.bughotel === false, before);
      await dev.open(); // straight away, before the save has had time to finish
      check(who + ': reload at once keeps everything', JSON.stringify(await state()) === JSON.stringify(before), await state());
      await turnsKept('after a reload');
      check(who + ': and asks nothing', !await dev.shown('cloudbar') && !await dev.shown('newer'), [await dev.shown('cloudbar'), await dev.shown('newer')]);
      await wait(1500); await dev.open();
      check(who + ': and again later', JSON.stringify(await state()) === JSON.stringify(before) && !await dev.shown('cloudbar') && !await dev.shown('newer'), await state());
      if (signedIn) check('and says it is saved', /All changes saved/.test(await dev.text('cloudstate')), await dev.text('cloudstate'));
      // The site's own Pop-up changes: the firewood and the plunge tub move, the bike rack goes, a bin arrives
      redesign = ({phase1: l}) => { const at = kind => { const i = l.findIndex(o => o[0] === kind); if (i < 0) throw new Error('No ' + kind + ' in the design'); return i; }; l[at('log_stack')] = ['log_stack', 1, 1, 0]; l[at('plunge')] = ['plunge', 6, 3, .5]; l.splice(at('bikerack'), 1); l.unshift(['bin', 5, -20, 0]); };
      await dev.open();
      check(who + ': a new design leaves the changes alone', JSON.stringify(await state()) === JSON.stringify(before) && await dev.shown('newer'), await state());
      if (shots) await dev.pg.screenshot({path: path.join(shots, `newer-layout-${signedIn ? 'phone' : 'desk'}.png`)});
      await dev.click('newerGo'); await wait(200);
      const now = await dev.pg.evaluate(() => { const l = kivaLayout.get().layouts.phase1 || [], n = k => l.filter(o => o.kind === k); return {bins: n('bin').length, racks: n('bikerack').length, tub: n('plunge')[0]?.x, twice: l.length - new Set(l.map(o => JSON.stringify(o))).size}; });
      check(who + ': taking the new design keeps what was changed', JSON.stringify(await state()) === JSON.stringify(before), await state());
      await turnsKept('after a design update');
      check(who + ': and brings in the rest', now.bins === 1 && now.racks === 0 && now.tub === 6 && now.twice === 0, now);
      await dev.open(); check(who + ': and that stays too', JSON.stringify(await state()) === JSON.stringify(before) && !await dev.shown('newer') && !await dev.shown('cloudbar'), await state());
      if (signedIn) { // saved, but the page is reloaded before it hears back, and changed again meanwhile
        await dev.pg.route(/documents:commit/, async rt => { await rt.fetch(); await rt.abort(); }); await phase('phase2'); await move('hottub_wood', 21, 12); await wait(2200); await move('hottub_wood', 22, 12);
        await dev.pg.unroute(/documents:commit/); await dev.open(); check('a save cut off by a reload asks nothing', !await dev.shown('cloudbar') && (await state()).vision[0][0] === 22, await state()); }
      if (signedIn) { await wait(1500); d = await savedDoc(); check(who + ': all in the saved version', d.layouts.phase1.some(o => o.kind === 'log_stack' && o.x === -4) && d.layouts.phase1.some(o => o.kind === 'bin') && d.layouts.growth && d.layouts.phase2 && d.finance.cost === 12.5, d); }
      // The site changes again. Visitors see that at once, around the changes in the saved version, although Harry hasn't taken the update yet
      if (signedIn) {
        const text = JSON.stringify(await savedDoc()), first = redesign, look = v => v.pg.evaluate(() => { const at = k => kivaDebug.objects.filter(o => o.userData.kind === k).map(o => [o.position.x, o.position.z]); return {logs: at('log_stack'), bins: at('bin'), hosts: at('person_host').length, edited: Object.keys(kivaLayout.get().layouts), money: kivaFinance.get().cost}; });
        redesign = d => { first(d); d.phase1.splice(0, 1, ['bin', 9, -20, 0], ['bin', 12, -20, 0]); };
        const visitor = await device(PHONE); let v = await look(visitor);
        const right = v => String(v.logs) === '-4,8.5' && String(v.bins) === '9,-20,12,-20' && !v.hosts && !v.edited.length && v.money === 12.5;
        check('visitor sees the newest design with the saved changes in it', right(v) && !await visitor.shown('newer') && !await visitor.shown('cloudbar'), v);
        await turnsKept('for a visitor', visitor);
        await visitor.open(); v = await look(visitor); check('and again after a reload', right(v) && !await visitor.shown('newer'), v);
        await visitor.add(); await wait(1600); await visitor.open(); check('visitor keeps their own edit on top', (await look(visitor)).edited.join() === 'phase1' && !await visitor.shown('newer'), await look(visitor));
        check('a visitor changes nothing in the saved version', JSON.stringify(await savedDoc()) === text);
        await dev.open(); check('Harry is still asked', await dev.shown('newer')); await dev.click('newerNo'); await wait(2200);
        const last = await device(PHONE); v = await look(last); check('Harry left it as it is: visitors see it as saved', String(v.logs) === '-4,8.5' && String(v.bins) === '5,-20', v);
      }
      redesign = null;
    };
    await forget();
    const [out, inn] = await Promise.all([device(DESK), device(PHONE)]); await inn.signIn();
    await stays('signed out', out); await stays('signed in', inn, true);

    // ---- Changes saved before 22 Dec 2026, which don't say what layout they were made from ----
    await forget();
    const past = JSON.parse(fs.readFileSync(path.join(repo, 'tools/layout/history.json'))), objs = rows => rows.map(([kind, x, z, r], i) => ({id: i + 1, kind, x, z, r, s: [1, 1, 1]}));
    const was = (p, stamp) => { const v = past[p].find(v => v.stamp === stamp); return objs(v.rows.filter(r => !v.late.includes(r[0]))); };
    const shift = (l, kind, x, z) => { Object.assign(l.find(o => o.kind === kind), {x, z}); return l; }, keep = (layouts, stamps) => ({'sauna-site-layout-v5': JSON.stringify({v: 2, phase: 'phase2', layouts, base: stamps})});
    const V = -1159790602, G = 96828736, POP = 886629276; // Vision on 21 Dec, when five kinds had no model yet; Growth and Pop-up on 22 Dec
    const [plain, real] = await Promise.all([
      device(DESK, keep({phase1: shift(was('phase1', POP), 'log_stack', 8.75, 7.39).map(o => o.kind === 'log_stack' ? {...o, r: .248} : o), phase2: was('phase2', V)}, {phase1: 1383630117, phase2: V})),
      device(PHONE, keep({phase1: shift(was('phase1', POP), 'firepit', -5, 12), growth: shift(was('growth', G), 'barrel_sauna', 12, 9), phase2: shift(was('phase2', V), 'firepit', -6, 14).filter(o => o.kind !== 'hottub')}, {phase1: 1, growth: G, phase2: V}))]);
    const own = dev => dev.pg.evaluate(() => { const {layouts: l} = kivaLayout.get(), at = (p, k) => (l[p] || []).filter(o => o.kind === k).map(o => [o.x, o.z]); return {edited: Object.keys(l), n: Object.values(l).map(l => l.length), fires: [at('phase1', 'firepit'), at('phase2', 'firepit')], barrel: at('growth', 'barrel_sauna'), menus: at('phase2', 'menu_board').length, decks: at('phase2', 'deck').length, walls: at('phase2', 'earthwall').length}; });
    await wait(1500); let o = await own(plain);
    check('old save with nothing of its own left follows the site', !o.edited.length && !await plain.shown('newer'), o);
    o = await own(real); check('old save with changes is left as it is', o.edited.length === 3 && o.fires[1][0]?.[0] === -6 && o.decks > 0 && await real.shown('newer') && /Add the updates/.test(await real.text('newerGo')), [o, await real.text('newerGo')]);
    await real.click('newerGo'); await wait(300);
    const right = o => o.edited.length === 3 && String(o.fires) === '-5,12,-6,14' && String(o.barrel[0]) === '12,9' && o.menus === 1 && o.decks === 0 && o.walls === 0;
    o = await own(real); check('and its changes stay when the updates are added', right(o), o);
    await real.open(); o = await own(real); check('and after a reload', right(o) && !await real.shown('newer'), o);
    }
    if (!PART || PART === 3) {
    // ---- Two tabs of one browser, a visitor who keeps up with Harry, signing out and in again, and a connection that comes and goes ----
    await forget();
    const [mac, guest] = await Promise.all([device(DESK), device(PHONE)]); await mac.signIn(); const tab = await device(DESK, null, mac.c), n = await mac.n(), fire = await mac.at('firepit'), quiet = async v => !await v.shown('cloudbar') && !await v.shown('newer');
    await mac.add(); await wait(400); check('two tabs: what changes in one shows in the other', await tab.n() === n + 1, await tab.n());
    await tab.phase('growth'); await tab.phase('phase1'); await tab.move('log_stack', -4, 8.5); await wait(2200); d = await savedDoc();
    check('two tabs: both changes are saved, and neither asks', d?.layouts.phase1.length === n + 1 && await mac.at('log_stack') === '-4,8.5' && await quiet(mac) && await quiet(tab) && /All changes saved/.test(await mac.text('cloudstate')), [d?.layouts.phase1.length, await mac.at('log_stack')]);
    await tab.pg.close();

    const set = (v, slider, value, item) => v.pg.evaluate(([k, value, item]) => { const e = document.getElementById('fin-' + k); e.value = value; e.dispatchEvent(new Event('input', {bubbles: true})); kivaFeatures.set('phase1', item, false); }, [slider, value, item]);
    await guest.open(); await set(guest, 'fill', 75, 'bughotel'); await guest.pg.evaluate(() => { kivaDebug.select(kivaDebug.objects.filter(o => o.userData.kind === 'bench').pop()); document.getElementById('del').click(); });
    await set(mac, 'cost', 12.5, 'canvas'); await wait(2200); await guest.open(); const m = await guest.pg.evaluate(() => kivaFinance.get());
    check('visitor: own slider and switch stay, and Harry’s later ones arrive', m.fill === 75 && m.cost === 12.5 && m.features.phase1.bughotel === false && m.features.phase1.canvas === false, m);
    check('visitor: something Harry added stays deleted, with nothing to ask', await guest.at('log_stack') === '-4,8.5' && !(await guest.at('bench')).includes('0,5') && await quiet(guest), await guest.at('bench'));

    await mac.click('cloudout'); await wait(1200); await mac.move('firepit', -5, 12); await mac.signIn(); check('something changed while signed out: asks', await mac.shown('cloudbar'));
    await mac.click('cloudkeep'); await wait(1500); redesign = d => d.phase1.unshift(['bin', 5, -20, 0]);
    const late = await device(PHONE), places = async v => [await v.at('log_stack'), await v.at('firepit'), await v.at('bin')].join(' | ');
    check('a new design undoes nothing from before or after', await places(late) === '-4,8.5 | -5,12 | 5,-20', await places(late)); redesign = null;

    await late.pg.route(/documents\/site\/live/, rt => rt.abort()); await late.open(); check('no connection: the site’s own layout shows', await late.at('firepit') === fire && await quiet(late), await late.at('firepit'));
    await late.pg.unroute(/documents\/site\/live/); await late.pg.evaluate(() => dispatchEvent(new Event('online'))); await wait(1000); const shown = await late.n();
    check('back online: Harry’s version, without a reload', await late.at('firepit') === '-5,12', await late.at('firepit'));
    d = await savedDoc(); d.layouts.phase1.push(null, 5, {kind: 7}, {kind: 'constructor', x: 0, z: 0}); d.layouts.constructor = []; await put('site/live', owner.idToken, {data: {stringValue: JSON.stringify(d)}});
    await late.open(); check('rows that are no things are left out', await late.n() === shown && await late.at('firepit') === '-5,12', await late.n());
    }
  } catch (e) { console.error(e); bad++; }
  finally { await browser?.close(); srv?.close(); emu?.stop(); }
  console.log(bad ? bad + ' failed' : 'all passed'); setTimeout(() => process.exit(bad ? 1 : 0), 3000);
})();
