// Tests saving with Firebase's own emulator and the real rules. Nothing here touches the live project.
// Needs Java, playwright, and firebase-tools (14 for Java 21; newer ones need Java 25), firebase@13.5.1, three@0.187.0 and 3d-tiles-renderer@0.5.5 installed in one folder:
//   NM=/tmp/kiva-test/node_modules node tools/cloud/test.cjs [folder for screenshots]
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), {spawn} = require('child_process');
const NM = process.env.NM, repo = path.join(__dirname, '../..'), shots = process.argv[2];
const P = 'demo-kiva', AUTH = 'http://127.0.0.1:9099', DATA = 'http://127.0.0.1:8085', MAIL = 'owner@example.com';
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'};
let bad = 0; const check = (name, ok, got) => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : (JSON.stringify(got) || '').slice(0, 300)); if (!ok) bad++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiva-cloud-'));
  fs.copyFileSync(path.join(__dirname, 'firestore.rules'), path.join(dir, 'firestore.rules'));
  fs.writeFileSync(path.join(dir, 'firebase.json'), JSON.stringify({firestore: {rules: 'firestore.rules'}, emulators: {auth: {port: 9099}, firestore: {port: 8085}, ui: {enabled: false}, hub: {port: 4411}, logging: {port: 4511}}}));
  const emu = spawn(path.join(NM, '.bin/firebase'), ['emulators:start', '--project', P], {cwd: dir, detached: true}); let log = '';
  emu.stdout.on('data', d => log += d); emu.stderr.on('data', d => log += d);
  let browser, srv;
  try {
    for (let i = 0; !/All emulators ready/.test(log); i++) { if (i > 90 || emu.exitCode !== null) throw new Error('emulator did not start\n' + log); await wait(1000); }
    const google = mail => JSON.stringify({sub: mail, email: mail, email_verified: true, name: mail.split('@')[0]}); // what the emulator takes for a Google account
    const signUp = mail => fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=x`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({postBody: 'providerId=google.com&id_token=' + encodeURIComponent(google(mail)), requestUri: 'http://localhost', returnSecureToken: true})}).then(r => r.json());
    const owner = await signUp(MAIL), other = await signUp('other@example.com');
    const rules = fs.readFileSync(path.join(__dirname, 'firestore.rules'), 'utf8').replace('HARRY-EMAIL-HERE', MAIL);
    await fetch(`${DATA}/emulator/v1/projects/${P}:securityRules`, {method: 'PUT', body: JSON.stringify({rules: {files: [{content: rules}]}})});
    const base = `${DATA}/v1/projects/${P}/databases/(default)/documents/`;
    const put = (doc, tok, fields = {data: {stringValue: '{}'}}) => fetch(base + doc, {method: 'PATCH', headers: tok ? {authorization: 'Bearer ' + tok} : {}, body: JSON.stringify({fields})}).then(r => r.status);
    check('rules: no login cannot save', await put('site/live') === 403);
    check('rules: another login cannot save', await put('site/live', other.idToken) === 403);
    check('rules: owner cannot write elsewhere', await put('other/x', owner.idToken) === 403);
    check('rules: only the data field', await put('site/live', owner.idToken, {junk: {stringValue: 'x'}}) === 403);
    const savedDoc = () => fetch(base + 'site/live').then(r => r.json()).then(d => d.fields && JSON.parse(d.fields.data.stringValue));

    srv = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
      if (p === '/blank') return r.end('x');
      if (p === '/config.js') return r.end(`window.KIVA_CLOUD=${JSON.stringify({projectId: P, apiKey: 'x', emulator: {auth: AUTH, data: DATA}})}`);
      fs.readFile(path.join(repo, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': mime[path.extname(p)] || 'application/octet-stream'}); r.end(d); });
    });
    await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`;
    browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
    async function device(viewport, seed) {
      const c = await browser.newContext({viewport}), pg = await c.newPage();
      pg.on('pageerror', e => check('no page error', false, e.message));
      await pg.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1500); }); // the picture isn't what is being tested
      await pg.route(/gstatic\.com\/firebasejs/, rt => rt.fulfill({path: path.join(NM, 'firebase', rt.request().url().split('/').pop()), contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}}));
      await pg.route(/jsdelivr|googleapis\.com\/css|ion\.cesium/, rt => { const m = rt.request().url().match(/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/), f = m && path.join(NM, m[1], m[2]); return f && fs.existsSync(f) ? rt.fulfill({path: f, contentType: 'text/javascript'}) : rt.abort(); });
      if (seed) { await pg.goto(url + 'blank'); await pg.evaluate(s => { for (const k in s) localStorage.setItem(k, s[k]); }, seed); }
      const open = async () => { await pg.goto(url); await pg.waitForFunction(() => window.kivaCloud && window.kivaDebug, null, {timeout: 40000}); await pg.evaluate(() => kivaDebug.renderer.setAnimationLoop(null)); await wait(1200); };
      await open();
      return {pg, open, c,
        n: () => pg.evaluate(() => kivaDebug.objects.length),
        add: () => pg.evaluate(() => document.querySelector('#lib button[data-k=bench]').click()),
        signIn: async (mail = MAIL) => { // the same account Google's own window would hand back; the window itself can't be tested here
          await pg.evaluate(() => document.getElementById('cloudin').click()); await pg.waitForSelector('#signingo:enabled');
          if (shots) await pg.screenshot({path: path.join(shots, `sign-in-${viewport.width}.png`)});
          await pg.evaluate(async g => { const {auth, m} = await kivaCloud.login.load(); await m.signInWithCredential(auth, m.GoogleAuthProvider.credential(g)); }, google(mail)); await wait(1500); },
        text: id => pg.evaluate(i => document.getElementById(i).textContent, id),
        shown: id => pg.evaluate(i => !document.getElementById(i).hidden && getComputedStyle(document.getElementById(i)).display !== 'none', id),
        click: id => pg.evaluate(i => document.getElementById(i).click(), id)};
    }
    const DESK = {width: 1280, height: 800}, PHONE = {width: 390, height: 780};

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
    await wait(2200); let d = await savedDoc();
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
    await guest.click('newerGo'); check('and can take it', await guest.n() === start + 3 && await guest.pg.evaluate(() => !Object.keys(kivaLayout.get().layouts).length));

    // Phone is now behind; it edits before looking
    await phone.add(); await phone.add(); await wait(2200);
    check('two devices changed: asks', await phone.shown('cloudbar') && (await savedDoc()).layouts.phase1.length === start + 3);
    if (shots) await phone.pg.screenshot({path: path.join(shots, 'choose-version-phone.png')});
    await phone.click('cloudkeep'); await wait(1500);
    check('keep this device: saved', (await savedDoc()).layouts.phase1.length === start + 4 && !await phone.shown('cloudbar'), (await savedDoc()).layouts.phase1.length);
    await mac.add(); await wait(2200); check('laptop asks in turn', await mac.shown('cloudbar'));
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
    check('old edits still show', await old.n() === 10, await old.n());
    await old.signIn(); check('old edits: asks before anything is replaced', await old.shown('cloudbar') && await old.n() === 10);
    await old.click('cloudkeep'); await wait(1500); d = await savedDoc();
    check('old edits join the saved version', d.layouts.phase2?.length === 10 && d.layouts.phase1.length === start + 5, Object.keys(d.layouts));
  } catch (e) { console.error(e); bad++; }
  finally { await browser?.close(); srv?.close(); try { process.kill(-emu.pid, 'SIGINT'); } catch (e) {} }
  console.log(bad ? bad + ' failed' : 'all passed'); setTimeout(() => process.exit(bad ? 1 : 0), 3000);
})();
