// Signing in, with a Google account through Firebase's free plan. Shared by everything that needs to know who is here.
//
//   import {login} from './login.js'
//   login.on        false until config.js names a Firebase project; hide anything that needs an account
//   login.user      {uid, name} or null        login.owner   true only for Harry, the one person who may change the saved site
//   login.onChange(fn)  runs fn whenever either changes
//   login.signIn()  opens the sign-in box      login.signOut()
//   login.token()   an ID token, for Firebase's web addresses
//   login.db()      {db, fs}: Firestore Lite for the same project, loaded when first asked for
//
// Import it with exactly this address everywhere (no ?v=), or the page ends up with two logins.
// Firebase itself is only downloaded when someone signs in, or has signed in on this device before.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/', KEY = 'sauna-site-login-v1';
const cfg = window.KIVA_CLOUD || {}, $ = id => document.getElementById(id);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const write = v => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} };

let sdk = null, lite = null; const heard = new Set();
const was = read(); // who was signed in last time: taken as true until Firebase answers, so a slow start doesn't look like a sign-out
export const login = {
  on: !!(cfg.projectId && cfg.apiKey), user: was && {uid: was.uid, name: was.name}, owner: !!was?.owner,
  dataUrl: cfg.emulator ? cfg.emulator.data : 'https://firestore.googleapis.com',
  onChange(fn) { heard.add(fn); return () => heard.delete(fn); },
  load, signIn, signOut: async () => { const {auth, m} = await load(); await m.signOut(auth); },
  // A page just opened takes a moment to find out who is signed in, so wait for that
  token: async () => { const {auth} = await load(); await auth.authStateReady(); if (!auth.currentUser) throw Object.assign(new Error('Signed out'), {code: 'auth/signed-out'}); return auth.currentUser.getIdToken(); },
  db: () => lite ||= (async () => {
    const [{app}, fs] = await Promise.all([load(), import(SDK + 'firebase-firestore-lite.js')]), db = fs.getFirestore(app);
    if (cfg.emulator) { const u = new URL(cfg.emulator.data); fs.connectFirestoreEmulator(db, u.hostname, +u.port); }
    return {db, fs};
  })().catch(e => { lite = null; throw e; })
};

// Harry is whoever the database's rules let read site/owner, so no name or address needs to be in this public code
async function isOwner(u) {
  const r = await fetch(`${login.dataUrl}/v1/projects/${cfg.projectId}/databases/(default)/documents/site/owner?key=${encodeURIComponent(cfg.apiKey)}`, {headers: {authorization: 'Bearer ' + await u.getIdToken()}});
  if (r.ok || r.status === 404) return true;
  if (r.status === 401 || r.status === 403) return false;
  throw new Error('owner check ' + r.status);
}
function load() {
  return sdk ||= (async () => {
    const [{initializeApp}, m] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]);
    const app = initializeApp({apiKey: cfg.apiKey, projectId: cfg.projectId, authDomain: cfg.authDomain || cfg.projectId + '.firebaseapp.com'}), auth = m.getAuth(app);
    if (cfg.emulator) m.connectAuthEmulator(auth, cfg.emulator.auth, {disableWarnings: true});
    m.onAuthStateChanged(auth, async u => {
      let owner = false;
      if (u) try { owner = await isOwner(u); } catch (e) { owner = login.user?.uid === u.uid && login.owner; }
      if (auth.currentUser !== u) return; // changed again while asking
      login.user = u && {uid: u.uid, name: u.displayName || u.email || 'You'}; login.owner = owner;
      write(u && {...login.user, owner}); if (u && $('signin').open) $('signin').close();
      heard.forEach(fn => { try { fn(login); } catch (e) { console.error(e); } });
    });
    return {app, auth, m};
  })().catch(e => { sdk = null; throw e; });
}

const NEVER = /popup-closed-by-user|cancelled-popup-request/;
function signIn() {
  const go = $('signingo'), msg = $('signinmsg');
  msg.textContent = ''; $('signin').showModal();
  // Firebase must be here before the button is pressed: browsers block a Google window that opens late
  go.disabled = true;
  load().then(({auth, m}) => {
    go.disabled = false;
    go.onclick = async () => {
      msg.textContent = ''; const g = new m.GoogleAuthProvider(); g.setCustomParameters({prompt: 'select_account'});
      try { await m.signInWithPopup(auth, g); }
      catch (e) { if (!NEVER.test(e.code)) msg.textContent = /popup-blocked/.test(e.code) ? 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.' : /network/.test(e.code) ? 'Can’t reach Google. Check your connection.' : 'Sign-in didn’t work. Try again shortly.'; console.warn(e); }
    };
  }, e => { console.warn(e); msg.textContent = 'Can’t reach the sign-in service. Check your connection, then try again.'; });
}
if (login.on) {
  $('signinx').onclick = () => $('signin').close();
  $('signin').addEventListener('keydown', e => e.stopPropagation()); // keys here must not walk the camera about
  if (was) load().catch(e => console.warn('Could not check the login', e));
}
