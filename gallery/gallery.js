// The render gallery: Harry asks for a Blender picture from Photo view, and it appears here when it is made. Nobody else is shown any of it.
// Requests and pictures are kept in Firestore under rules in tools/cloud/firestore.rules, which let only Harry ask.
// The pictures are made by tools/render/worker.py, which runs on a computer of Harry's: it can take a while, and longer if that computer is off.
import {login} from '../login.js';
import {read, write} from '../store.js?v=1';

const $ = id => document.getElementById(id), KEEP = 24, PER_DAY = 20;   // the same numbers are in the rules
const PHASE = {current: 'Today', phase1: 'Pop-up', growth: 'Growth', phase2: 'Vision'}, OPEN = ['waiting', 'working'], RULES = ['current', 'phase1', 'phase2'];   // RULES: the phases the rules take a request for
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const pic = (bytes, alt) => { const i = el('img'); i.alt = alt; if (bytes) i.src = URL.createObjectURL(new Blob([bytes.toUint8Array()], {type: 'image/jpeg'})); return i; };
const day = ms => Math.floor(ms / 864e5), clock = h => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export function initGallery() {
  if (!login.on) return;
  $('photobtn').insertAdjacentHTML('afterend', '<button id="gallerybtn" class="glass" hidden title="The realistic pictures you have asked for"><svg><use href="#i-gallery"/></svg><span>Gallery</span><b id="gallerynew" hidden></b></button>');
  document.body.insertAdjacentHTML('beforeend', `<dialog id="gallery" aria-labelledby="galleryT">
 <div class="photohead"><h2 id="galleryT">Your gallery</h2><button id="galleryx" class="ghost icon" aria-label="Close"><svg><use href="#i-x"/></svg></button></div>
 <p id="gallerysay" role="status"></p>
 <div id="gallerylist"></div>
 <div id="galleryone" hidden><button id="galleryback" class="ghost">Back to all</button><img id="gallerybig" alt=""><p id="galleryabout"></p>
  <div class="dlgrow"><button id="gallerydelete" class="danger">Delete</button><button id="gallerysave" class="go">Save picture</button></div></div>
 <p class="photonote">Made by computer from the site model. They are artist's impressions, so say so whenever you share one.</p>
</dialog>`);
  const dlg = $('gallery'), say = t => { $('gallerysay').textContent = t; };
  let list = [], seen = null, helper = 0, timer = 0, shot = null, one = null, url = '', loaded = '';

  /* ---- Reading ---- */
  async function refresh() {
    const me = login.owner && login.user; if (!me) { list = []; loaded = ''; draw(); return; }
    const {db, fs} = await login.db(), {auth} = await login.load(); await auth.authStateReady();   // before that, the database would answer a stranger
    const [mine, beat] = await Promise.all([fs.getDocs(fs.query(fs.collection(db, 'renders'), fs.where('uid', '==', me.uid))), fs.getDoc(fs.doc(db, 'site/helper')).catch(() => null)]);
    if (login.user?.uid !== me.uid || !login.owner) return;
    list = mine.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => b.made.toMillis() - a.made.toMillis()); loaded = me.uid;
    helper = beat?.data()?.seen?.toMillis() || 0; draw(); wait();
  }
  // Only while something is being made, and only the unfinished ones are read, which keeps to the free daily allowance
  function wait() { clearTimeout(timer); if (list.some(r => OPEN.includes(r.status))) timer = setTimeout(check, 20000); }
  async function check() {
    if (document.hidden) return wait();
    try {
      const {db, fs} = await login.db(), open = list.filter(r => OPEN.includes(r.status));
      // The rules refuse one that has been deleted on another device
      const [beat, ...now] = await Promise.all([fs.getDoc(fs.doc(db, 'site/helper')), ...open.map(r => fs.getDoc(fs.doc(db, 'renders', r.id)).catch(e => { if (e.code !== 'permission-denied') throw e; }))]);
      helper = beat.data()?.seen?.toMillis() || 0; open.forEach((r, i) => { if (now[i]?.exists()) Object.assign(r, now[i].data()); else list = list.filter(x => x !== r); }); draw();
    } catch (e) { console.info('Could not check the gallery', e); }
    wait();
  }

  /* ---- Showing ---- */
  const SEEN = () => 'kiva-gallery-seen-' + login.user?.uid;
  function draw() {
    if (dlg.open) write(SEEN(), list.filter(r => r.status === 'done').map(r => r.id));
    seen = read(SEEN()) || []; const fresh = list.filter(r => r.status === 'done' && !seen.includes(r.id)).length;
    $('gallerynew').hidden = !fresh; $('gallerynew').textContent = fresh;
    if (!dlg.open) return;
    const off = Date.now() - helper > 6e5, busy = list.some(r => OPEN.includes(r.status));
    say(!loaded ? 'Loading…' : !list.length ? 'Nothing here yet. Press Photo view, then Make a realistic picture.'
      : busy ? off ? 'The computer that makes the pictures is off or asleep. Yours will be made when it is back.' : 'Your picture is on its way. You can close this page and come back.' : '');
    $('gallerylist').querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src));
    $('gallerylist').replaceChildren(...list.map(card));
  }
  function card(r) {
    const b = el('button', 'rcard ' + r.status), what = `${PHASE[r.phase]}, ${clock(r.hours)}`;
    b.append(pic(r.thumb || r.before, what)); b.append(el('span', '', what));
    b.append(el('small', '', {waiting: 'Waiting its turn', working: 'Being made now', failed: 'Didn’t work'}[r.status] || r.made.toDate().toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})));
    b.onclick = () => open(r); return b;
  }
  const show = single => { $('galleryone').hidden = !single; $('gallerylist').hidden = single; if (!single) { one = null; $('gallerybig').removeAttribute('src'); if (url) URL.revokeObjectURL(url); url = ''; } };
  async function open(r) {
    show(true); one = r; $('gallerysave').hidden = true; const big = $('gallerybig'), first = pic(r.thumb || r.before, ''); big.src = url = first.src; big.alt = `${PHASE[r.phase]} at ${clock(r.hours)}`;
    $('galleryabout').textContent = r.status === 'failed' ? r.why || 'The picture could not be made. Try again from Photo view.' : OPEN.includes(r.status) ? 'This is your view as it was sent. The realistic picture will replace it.' : 'Loading the full picture…';
    if (r.status !== 'done') return;
    try {
      const {db, fs} = await login.db(), parts = await Promise.all(Array.from({length: r.parts}, (_, i) => fs.getDoc(fs.doc(db, 'renders', r.id, 'parts', String(i)))));
      if (one !== r) return;
      const old = url; url = URL.createObjectURL(new Blob(parts.map(p => p.data().data.toUint8Array()), {type: 'image/jpeg'})); big.src = url; URL.revokeObjectURL(old);
      $('gallerysave').hidden = false; $('galleryabout').textContent = '';
    } catch (e) { console.warn(e); if (one === r) $('galleryabout').textContent = 'The full picture could not be loaded. Check your connection and try again.'; }
  }
  $('gallerysave').onclick = () => { const a = el('a'); a.href = url; a.download = `SAMA-${PHASE[one.phase].toLowerCase()}-render-${one.id.slice(0, 5)}.jpg`; document.body.append(a); a.click(); a.remove(); };
  let sure = 0;
  $('gallerydelete').onclick = async e => {
    const b = e.currentTarget; if (Date.now() - sure > 4000) { sure = Date.now(); b.textContent = 'Press again to delete'; setTimeout(() => { b.textContent = 'Delete'; }, 4000); return; }
    sure = 0; b.textContent = 'Delete'; const r = one;
    try {
      const {db, fs} = await login.db(), batch = fs.writeBatch(db), ref = fs.doc(db, 'renders', r.id);
      for (let i = 0; i < 10; i++) batch.delete(fs.doc(ref, 'parts', String(i)));   // as many as a picture can have: it may have been finished since this page looked
      batch.delete(ref); await batch.commit(); list = list.filter(x => x !== r); show(false); draw();
    }
    catch (err) { console.warn(err); $('galleryabout').textContent = 'It could not be deleted. Try again shortly.'; }
  };
  $('galleryback').onclick = () => { show(false); draw(); };
  $('galleryx').onclick = () => dlg.close();
  function openGallery() { show(false); if (!dlg.open) dlg.showModal(); draw(); refresh().catch(e => { console.warn(e); say('The gallery could not be loaded. Check your connection and try again.'); }); }
  $('gallerybtn').onclick = openGallery;

  /* ---- Asking for a picture, from the Photo view box ---- */
  const go = el('button', 'go', 'Make a realistic picture'); go.id = 'photorender'; const quick = el('h3', '', 'Or, quicker, with Gemini'); quick.id = 'photoquick';
  const note = el('p', 'photonote'); note.id = 'photorendersay'; note.setAttribute('role', 'status'); $('photoimg').after(go, note, quick);
  const idle = () => { go.disabled = false; go.textContent = 'Make a realistic picture'; };
  const forHarry = () => { for (const e of [$('gallerybtn'), go, note, quick]) e.hidden = !login.owner; if (!login.owner && dlg.open) dlg.close(); }; forHarry();
  $('photo').addEventListener('kiva-shot', e => { shot = e.detail; const can = RULES.includes(shot.ask.phase); go.hidden = !login.owner || !can;
    note.textContent = !can ? `Realistic pictures of ${PHASE[shot.ask.phase] || 'this phase'} aren’t available yet.` : 'A realistic picture takes several minutes and goes to your gallery. It keeps everything exactly where you put it.'; idle(); });
  go.onclick = async () => {
    go.disabled = true; go.textContent = 'Sending…';
    try { await send(shot); note.textContent = 'Sent. It will appear in your gallery when it is ready.'; go.textContent = 'Sent'; refresh().catch(() => {}); }
    catch (e) { console.warn(e); note.textContent = e.plain || `It could not be sent. Check your connection${/permission/.test(e.code) ? ' and this device’s date and time' : ''}, then try again.`; idle(); }
  };
  async function small(blob) {   // a little copy of the view, shown while the picture is being made
    const i = await createImageBitmap(blob), k = 400 / Math.max(i.width, i.height), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', .72))).arrayBuffer());
  }
  async function send({ask, jpg}) {
    if (loaded !== login.user.uid) await refresh();
    if (list.length >= KEEP) throw Object.assign(new Error('full'), {plain: `Your gallery is full (${KEEP} pictures). Delete one to make room.`});
    const {db, fs} = await login.db(), uid = login.user.uid, person = fs.doc(db, 'people', uid), ref = fs.doc(fs.collection(db, 'renders')), before = fs.Bytes.fromUint8Array(await small(jpg));
    // The person's count goes up in the same step as the request goes in: the rules refuse one without the other
    const had = (await fs.getDoc(person)).data(), today = day(Date.now()), count = had?.day === today ? had.count + 1 : 1, batch = fs.writeBatch(db);
    if (count > PER_DAY) throw Object.assign(new Error('limit'), {plain: `You have used today’s pictures: the limit is ${PER_DAY} a day.`});
    batch.set(person, {day: today, count, render: ref.id});
    batch.set(ref, {uid, status: 'waiting', made: fs.serverTimestamp(), phase: ask.phase, hours: ask.hours, ask: JSON.stringify(ask), before});
    await batch.commit();
  }

  // A slow connection gets a second try; after that, opening the gallery tries again
  const quietly = (again = true) => refresh().catch(e => { console.info('Gallery not loaded', e); if (again) setTimeout(quietly, 4000, false); });
  login.onChange(() => { forHarry(); idle(); quietly(); }); if (login.owner) quietly();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && list.some(r => OPEN.includes(r.status))) check(); });
}
