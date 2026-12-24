// Tests the render gallery from the Photo view button to the finished picture, with Firebase's emulator, the real rules and the real helper.
// Nothing here touches the live project. Needs what tools/cloud/test.cjs needs, all in one folder, plus a Python with bpy, pillow and google-cloud-firestore, and the textures from fetch.py:
//   NM=/tmp/kiva-test/node_modules PY=<python> node tools/render/test.cjs <work folder with ph/> [folder for screenshots]
const NM = require('path').resolve(process.env.NM), {chromium} = require(NM + '/playwright'), path = require('path'), {spawn} = require('child_process');
const {serve, stayHome} = require('../serve.cjs'), {emulator, google, wait, OWNER, PROJECT} = require('../cloud/emulator.cjs');
const repo = path.join(__dirname, '../..'), work = path.resolve(process.argv[2]), shots = process.argv[3];
let bad = 0; const check = (name, ok, got) => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : (JSON.stringify(got) || '').slice(0, 400)); if (!ok) bad++; };
(async () => {
  let browser, srv, emu;
  try {
    emu = await emulator(NM); srv = await serve(repo, emu.answer); const {url} = srv, me = emu.owner.localId;
    browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
    async function person(viewport, mail) {
      const c = await browser.newContext({viewport, deviceScaleFactor: shots ? 2 : 1, acceptDownloads: true}), pg = await c.newPage(); pg.on('pageerror', e => check('no page error', false, e.message));
      await pg.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1500); });   // drawing the page over and over would starve everything else
      await stayHome(pg, NM, url, emu.auth, emu.data);
      await pg.goto(url); await pg.waitForFunction(() => window.kivaDebug && window.kivaCloud && document.getElementById('gallerybtn'), null, {timeout: 60000, polling: 500}); await pg.evaluate(() => kivaDebug.renderer.setAnimationLoop(null)); await wait(1500);
      const js = (f, a) => pg.evaluate(f, a), click = id => js(i => document.getElementById(i).click(), id), text = id => js(i => document.getElementById(i).textContent, id);
      const signIn = () => js(async g => { const {auth, m} = await kivaCloud.login.load(); await m.signInWithCredential(auth, m.GoogleAuthProvider.credential(g)); }, google(mail)).then(() => wait(1500));
      const shoot = async () => { await js(() => { document.getElementById('photo').open && document.getElementById('photo').close(); }); await click('photobtn'); await pg.waitForSelector('#photo[open]', {timeout: 60000}); };
      const ask = async () => { await shoot(); await click('photorender'); await pg.waitForFunction(() => !/several minutes|^$/.test(document.getElementById('photorendersay').textContent), null, {timeout: 20000, polling: 250}); return text('photorendersay'); };
      const snap = async n => { if (shots) await pg.screenshot({path: path.join(shots, n + '.png')}); };
      return {pg, js, click, text, signIn, shoot, ask, snap};
    }
    // Straight into the database, past the rules, as the helper's own key can
    const force = (doc, fields) => fetch(emu.base + doc, {method: 'PATCH', headers: {authorization: 'Bearer owner'}, body: JSON.stringify({fields})}).then(r => r.status);
    const today = Math.floor(Date.now() / 864e5), forced = (uid, ask) => ({uid: {stringValue: uid}, status: {stringValue: 'waiting'}, made: {timestampValue: new Date().toISOString()}, phase: {stringValue: 'phase1'}, hours: {doubleValue: 14}, ask: {stringValue: ask}, before: {bytesValue: 'AAAA'}});
    const shows = who => who.js(() => ['gallerybtn', 'photorender', 'photorendersay', 'photoquick'].filter(i => getComputedStyle(document.getElementById(i)).display !== 'none'));
    const ada = await person({width: 1280, height: 800}, OWNER);
    await ada.js(() => { const k = kivaDebug, g = a => [a[0], a[1] + k.heightAt(a[0], a[2]), a[2]]; k.camera.position.set(...g([10, 1.7, 14])); k.orbit.target.set(...g([2, 1.2, 4])); k.camera.lookAt(k.orbit.target); k.camera.updateMatrixWorld(); });
    await ada.shoot(); let s = await shows(ada); check('signed out: only the Gemini steps', !s.length, s); await ada.snap('photo-view-visitor');
    await ada.signIn(); await ada.js(() => document.querySelector('#phases button[data-p=growth]').click()); await wait(1500); await ada.shoot(); s = await shows(ada); check('Growth: says it can’t be made yet', !s.includes('photorender') && /Growth aren’t available/.test(await ada.text('photorendersay')), s); await ada.snap('growth');
    await ada.js(() => { document.getElementById('photo').close(); document.querySelector('#phases button[data-p=phase1]').click(); }); await wait(1500);
    await ada.shoot(); s = await shows(ada); check('the owner gets the gallery and the picture button', s.length === 4, s); await ada.snap('photo-view'); let t = await ada.ask(); check('request sent', /^Sent/.test(t), t);
    await ada.js(() => document.getElementById('photo').close()); await ada.click('gallerybtn'); await wait(1500);
    check('it shows as waiting, with the computer off', await ada.js(() => document.querySelectorAll('.rcard.waiting').length === 1) && /off or asleep/.test(await ada.text('gallerysay')), await ada.text('gallerysay')); await ada.snap('gallery-waiting');

    // What people must not be able to do
    const tries = await ada.js(async () => {
      const {db, fs} = await kivaCloud.login.db(), uid = kivaCloud.login.user.uid, out = {}, no = async (n, f) => { try { await f(); out[n] = 'allowed'; } catch (e) { out[n] = e.code; } };
      const id = (await fs.getDocs(fs.query(fs.collection(db, 'renders'), fs.where('uid', '==', uid)))).docs[0].id, day = Math.floor(Date.now() / 864e5); window.__id = id;
      const doc = u => ({uid: u, status: 'waiting', made: fs.serverTimestamp(), phase: 'phase1', hours: 14, ask: '{}', before: fs.Bytes.fromUint8Array(new Uint8Array(4))}), R = n => fs.doc(db, 'renders', n), me = fs.doc(db, 'people', uid);
      await no('a request without counting it', () => fs.setDoc(R('free1'), doc(uid)));
      await no('two requests counted as one', () => { const b = fs.writeBatch(db); b.set(me, {day, count: 2, render: 'x1'}); b.set(R('x1'), doc(uid)); b.set(R('x2'), doc(uid)); return b.commit(); });
      await no('setting the count back', () => fs.setDoc(me, {day, count: 1, render: 'x3'}));
      await no('a request in someone else’s name', () => { const b = fs.writeBatch(db); b.set(me, {day, count: 2, render: 'x4'}); b.set(R('x4'), doc('someone')); return b.commit(); });
      await no('changing a request', () => fs.updateDoc(R(id), {status: 'done'}));
      await no('listing everyone’s', () => fs.getDocs(fs.collection(db, 'renders')));
      await no('pretending to be the helper', () => fs.setDoc(fs.doc(db, 'site/helper'), {seen: 1}));
      return out; });
    for (const k in tries) check('refused: ' + k, tries[k] === 'permission-denied', tries[k]);
    const bob = await person({width: 390, height: 780}, 'bob@example.com'); await bob.signIn(); await bob.shoot(); s = await shows(bob); check('someone else signed in: only the Gemini steps', !s.length, s); await bob.snap('photo-view-other-phone');
    check('someone else can’t see it', await bob.js(async id => { const {db, fs} = await kivaCloud.login.db(); return fs.getDoc(fs.doc(db, 'renders', id)).then(() => 'read', e => e.code); }, await ada.js(() => window.__id)) === 'permission-denied');
    t = await bob.js(async () => { const {db, fs} = await kivaCloud.login.db(), uid = kivaCloud.login.user.uid, b = fs.writeBatch(db); b.set(fs.doc(db, 'people', uid), {day: Math.floor(Date.now() / 864e5), count: 1, render: 'bob1'});
      b.set(fs.doc(db, 'renders', 'bob1'), {uid, status: 'waiting', made: fs.serverTimestamp(), phase: 'phase1', hours: 14, ask: '{}', before: fs.Bytes.fromUint8Array(new Uint8Array(4))}); return b.commit().then(() => 'allowed', e => e.code); }); check('refused: a properly counted request from someone else', t === 'permission-denied', t);
    // The helper has to turn all of these down and carry on: one from someone else, and three that can't be read
    const other = await bob.js(() => kivaCloud.login.user.uid), good = await ada.js(async () => { const {db, fs} = await kivaCloud.login.db(); return (await fs.getDoc(fs.doc(db, 'renders', window.__id))).data().ask; });
    check('four more requests put in past the rules', await force('renders/bob1', forced(other, good)) === 200 && await force('renders/bad1', forced(me, '{"phase":"../../x"}')) === 200
      && await force('renders/bad2', forced(me, '['.repeat(100000))) === 200 && await force('renders/bad3', forced(me, good.replace(/"hours":[^,}]+/, '"hours":1' + '0'.repeat(400)))) === 200);

    const began = Date.now(), code = await new Promise((done, lost) => { const w = spawn(process.env.PY || 'python3', [path.join(__dirname, 'worker.py'), '--site', repo, '--work', work, '--project', PROJECT, '--owner', me, '--modules', NM, '--width', '640', '--samples', '6', '--once'], {env: {...process.env, FIRESTORE_EMULATOR_HOST: new URL(emu.data).host}, stdio: 'inherit'}); w.on('exit', done); w.on('error', lost); });
    check(`helper finished (${Math.round((Date.now() - began) / 1000)} s)`, code === 0, code);
    await ada.js(() => document.getElementById('gallery').close()); await ada.pg.reload(); await ada.pg.waitForFunction(() => window.kivaDebug && document.getElementById('gallerynew')?.textContent === '1', null, {timeout: 60000, polling: 500}).catch(() => {}); await ada.js(() => kivaDebug.renderer.setAnimationLoop(null));
    check('a new picture is announced', await ada.text('gallerynew') === '1' && await ada.js(() => !document.getElementById('gallerynew').hidden)); await ada.snap('announced');
    await ada.click('gallerybtn'); await wait(1500); check('it is in the gallery', await ada.js(() => document.querySelectorAll('.rcard.done img').length === 1)); check('the bad requests say they didn’t work', await ada.js(() => document.querySelectorAll('.rcard.failed').length === 3));
    t = await bob.js(async () => { const {db, fs} = await kivaCloud.login.db(); return (await fs.getDoc(fs.doc(db, 'renders', 'bob1'))).data(); }); check('the helper turned down someone else’s request', t.status === 'failed' && /Only the owner/.test(t.why) && !t.parts, t); await ada.snap('gallery-done');
    await ada.js(() => document.querySelector('.rcard.done').click()); await ada.pg.waitForSelector('#gallerysave:not([hidden])', {timeout: 15000});
    const size = await ada.js(async () => { const i = document.getElementById('gallerybig'); await i.decode(); return [i.naturalWidth, i.naturalHeight]; }); check('full picture opens', size[0] === 640, size); await ada.snap('picture');
    const [d] = await Promise.all([ada.pg.waitForEvent('download'), ada.click('gallerysave')]); check('and saves', /^SAMA-pop-up-render/.test(d.suggestedFilename()), d.suggestedFilename());
    const again = await ada.js(() => kivaCloud.login.db().then(({db, fs}) => fs.getDocs(fs.query(fs.collection(db, 'renders'), fs.where('uid', '==', kivaCloud.login.user.uid)))).then(d => d.docs.find(r => r.data().status === 'done').id));
    await ada.click('gallerydelete'); await ada.click('gallerydelete'); await wait(1500); check('and deletes', await ada.js(() => !document.querySelector('.rcard.done')), await ada.text('galleryabout'));
    t = await ada.js(async id => { const {db, fs} = await kivaCloud.login.db(); return fs.setDoc(fs.doc(db, 'renders', id), {uid: kivaCloud.login.user.uid, status: 'waiting', made: fs.serverTimestamp(), phase: 'phase1', hours: 14, ask: '{}', before: fs.Bytes.fromUint8Array(new Uint8Array(4))}).then(() => 'allowed', e => e.code); }, again);
    check('refused: using a deleted request again without counting it', t === 'permission-denied', t);
    await ada.js(() => document.getElementById('gallery').close()); await force('people/' + me, {day: {integerValue: today}, count: {integerValue: 19}, render: {stringValue: 'earlier'}});
    t = await ada.ask(); check('the twentieth of the day is fine', /^Sent/.test(t), t); t = await ada.ask(); check('the next is refused, and says why', /limit is 20/.test(t), t); await ada.snap('limit');
    await ada.js(() => { document.getElementById('photo').close(); return kivaCloud.login.signOut(); }); await wait(1500); s = await shows(ada); check('signing out hides it all again', !s.length, s);
  } catch (e) { console.error(e); bad++; }
  finally { await browser?.close(); srv?.close(); emu?.stop(); }
  console.log(bad ? bad + ' failed' : 'all passed'); setTimeout(() => process.exit(bad ? 1 : 0), 3000);
})();
