// Firebase's own emulator with the site's real rules, for test.cjs here and in tools/render. Nothing in it touches the live project.
// Needs Java, and firebase-tools in the folder of modules (14 for Java 21; newer ones need Java 25).
const fs = require('fs'), os = require('os'), path = require('path'), {spawn} = require('child_process');
const PROJECT = 'demo-kiva', OWNER = 'owner@example.com', wait = ms => new Promise(r => setTimeout(r, ms));
// What the emulator takes for a Google account
const google = mail => JSON.stringify({sub: mail, email: mail, email_verified: true, name: mail.split('@')[0]});

// shift moves its ports, so that several can run at the same time
async function emulator(modules, shift = 0) {
  const at = n => n + shift, auth = `http://127.0.0.1:${at(9099)}`, data = `http://127.0.0.1:${at(8085)}`, base = `${data}/v1/projects/${PROJECT}/databases/(default)/documents/`, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiva-emulator-'));
  const rules = fs.readFileSync(path.join(__dirname, 'firestore.rules'), 'utf8'); fs.writeFileSync(path.join(dir, 'firestore.rules'), rules);
  fs.writeFileSync(path.join(dir, 'firebase.json'), JSON.stringify({firestore: {rules: 'firestore.rules'}, emulators: {auth: {port: at(9099)}, firestore: {port: at(8085), websocketPort: at(9150)}, ui: {enabled: false}, hub: {port: at(4411)}, logging: {port: at(4511)}}}));
  const running = spawn(path.join(modules, '.bin/firebase'), ['emulators:start', '--project', PROJECT], {cwd: dir, detached: true}), stop = () => { try { process.kill(-running.pid, 'SIGINT'); } catch {} }; let log = '';
  for (const s of [running.stdout, running.stderr]) s.on('data', d => { log += d; });
  try {
    for (let i = 0; !/All emulators ready/.test(log); i++) { if (i > 90 || running.exitCode !== null) throw new Error('The emulator did not start\n' + log); await wait(1000); }
    const signUp = mail => fetch(`${auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=x`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({postBody: 'providerId=google.com&id_token=' + encodeURIComponent(google(mail)), requestUri: 'http://localhost', returnSecureToken: true})}).then(r => r.json());
    // The rules go by Harry's user ID, so the owner of the test takes that place
    const owner = await signUp(OWNER), own = rules.replace(/(request\.auth\.uid == ')[^']*/, `$1${owner.localId}`); if (own === rules) throw new Error('No user ID found in the rules');
    const put = await fetch(`${data}/emulator/v1/projects/${PROJECT}:securityRules`, {method: 'PUT', body: JSON.stringify({rules: {files: [{content: own}]}})}); if (!put.ok) throw new Error('The rules did not load: ' + await put.text());
    // For serve.cjs: settings that name this emulator, and a page that may talk to it
    const answer = place => place === '/config.js' ? `window.KIVA_CLOUD=${JSON.stringify({projectId: PROJECT, apiKey: 'x', emulator: {auth, data}})}`
      : place === '/index.html' ? fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').replace("connect-src 'self'", `connect-src 'self' ${auth} ${data}`) : undefined;
    return {auth, data, base, owner, signUp, answer, stop};
  } catch (e) { stop(); throw e; }
}

module.exports = {emulator, google, wait, OWNER, PROJECT};
