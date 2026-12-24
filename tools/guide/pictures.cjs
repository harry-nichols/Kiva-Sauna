// Takes the pictures for the user guide and the list of everything you can do (guide/pics/*.webp) from the site as it is now. Run it again whenever a feature in the guide looks different:
//   mkdir /tmp/ui && cd /tmp/ui && npm i three@0.187.0 3d-tiles-renderer@0.5.5
//   NM=/tmp/ui/node_modules node tools/guide/pictures.cjs [names]      (needs Playwright, and Python with Pillow for the WebP files)
// Then raise PICS in guide/guide.js and guide/everything.js, so browsers fetch the new ones.
//
// The page is served without config.js. That leaves out the Cesium token, so Google's 3D map can never be in a picture (its terms don't allow
// it to be stored), and the sign-in, so nobody's account can be either.
const {chromium} = require('playwright'), {execFileSync} = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'guide/pics'), NM = process.env.NM || '/tmp/ui/node_modules', only = process.argv.slice(2);
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
const RIGHT = [640, 62, 640, 400], LEFT = [0, 62, 640, 400];   // the parts of a 1280 x 800 window that are kept: left, top, width, height

// Young trees stand west of the yard (x below 1, z from 13): a camera there sees only leaves.
// pano: [360° spot, how far to turn right in radians]. half: the phase shown in the left half of the picture
// cam: [where the camera is, what it looks at], in site metres. shift: moves the scene right and up by that many pixels, clear of a panel. hour: time of day. go: what to press, by id or selector
const SHOTS = {
  hero: {phase: 'phase2', cam: [[4, 8.5, 16.5], [5.6, 0, 3]], hour: 14, bare: true, clip: [160, 80, 960, 600], width: 1600},
  look: {phase: 'phase1', cam: [[3, 6.5, 15.5], [4, 0, 4]], shift: [0, -170], hour: 14, clip: [320, 400, 640, 400]},
  phases: {phase: 'growth', cam: [[2.5, 6.5, 15], [4, 0, 3]], shift: [0, 130], hour: 15, clip: [320, 0, 640, 400]},
  spot: {phase: 'phase2', pano: ['barrels', -.3], half: 'current', hour: 14, bare: true, clip: [160, 100, 960, 600], width: 1200},
  time: {phase: 'phase1', cam: [[3, 6.5, 15.5], [4, 0, 4]], shift: [0, -150], hour: 17.8, go: ['#timebtn'], clip: [320, 400, 640, 400]},
  sound: {phase: 'phase1', cam: [[-1, 2.8, 13], [3, .5, 6]], shift: [-60, -210], hour: 20, go: ['#soundbtn'], clip: [480, 500, 480, 300]},
  labels: {phase: 'phase1', cam: [[3, 6.5, 15.5], [4, 0, 4]], shift: [0, -40], hour: 14, go: ['#laball'], clip: [320, 130, 640, 400]},
  stick: {phase: 'phase1', cam: [[3, 6.5, 15.5], [4, 0, 4]], shift: [-60, -170], hour: 14, stick: true, clip: [0, 400, 640, 400]},
  tour: {phase: 'phase1', tour: ['phase1', 'blue'], hour: 16.5, clip: [200, 250, 880, 550]},
  photo: {phase: 'phase1', cam: [[0, 4.6, 16], [7, 1, 4]], hour: 16.8, go: ['#photobtn'], wait: 4000, clip: [320, 100, 640, 400]},
  plan: {phase: 'phase1', cam: [[0, 4.6, 16], [7, 1, 4]], shift: [110, 140], hour: 14, go: ['#planbtn'], clip: RIGHT},
  finance: {phase: 'growth', cam: [[2.5, 6.5, 15], [4, 0, 3]], shift: [-250, 0], hour: 14, go: ['#financebtn'], clip: [160, 62, 1120, 700], width: 1200},
  inside: {phase: 'phase2', cam: [[2, 11, 14], [0, 0, -.5]], hour: 14, go: ['#inside'], clip: [320, 200, 640, 400]},
  noise: {phase: 'phase1', cam: [[-105, 48, 40], [-42, 0, -12]], shift: [40, 60], hour: 14, go: ['#noisebtn'], wait: 12000, clip: RIGHT},
  wildlife: {phase: 'phase1', cam: [[-40, 60, 48], [-4, 0, 0]], shift: [90, 120], hour: 14, go: ['#wildbtn'], clip: RIGHT},
  add: {phase: 'phase1', cam: [[-1, 6, 17], [5, 0, 5]], shift: [-120, 140], hour: 14, go: ['#libtoggle', '#lib .cat:first-of-type summary'], clip: LEFT},
  move: {phase: 'phase1', cam: [[4.4, 5, 13.5], [2.4, 0, 6.5]], shift: [0, -120], hour: 14, select: 'firepit', clip: [320, 400, 640, 400]},
  features: {phase: 'growth', cam: [[2.5, 6.5, 15], [4, 0, 3]], shift: [-120, 140], hour: 14, go: ['#featbtn', '#featlist details:nth-of-type(1) summary'], clip: LEFT},
  growth: {phase: 'growth', cam: [[2.5, 6.5, 15], [4, 0, 3]], hour: 16, bare: true, clip: [160, 100, 960, 600]},
  popup: {phase: 'phase1', cam: [[0, 4.6, 16], [7, 1, 4]], hour: 16, bare: true, clip: [160, 100, 960, 600]}
};

const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  if (p === '/config.js') { r.writeHead(200, {'content-type': MIME['.js']}); return r.end(''); }
  fs.readFile(path.join(ROOT, p), (e, d) => { r.writeHead(e ? 404 : 200, {'content-type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(d); });
}).listen(0, async () => {
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  const pg = await browser.newPage({viewport: {width: 1280, height: 800}, deviceScaleFactor: +process.env.DPR || 1.5, colorScheme: 'light', reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write']});
  pg.on('pageerror', e => console.log('page error:', e.message));
  await pg.route('**/*', rt => {
    const u = rt.request().url(), m = u.match(/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/), f = m && path.join(NM, m[1], m[2]);
    if (f && fs.existsSync(f)) return rt.fulfill({path: f, contentType: MIME['.js'], headers: {'access-control-allow-origin': '*'}});
    return u.startsWith('http://localhost') || /fonts\.(googleapis|gstatic)/.test(u) ? rt.continue() : rt.abort();
  });
  // Drawing is slow without a graphics card, so frames are only let through when a picture needs them
  await pg.addInitScript(() => {
    const real = requestAnimationFrame.bind(window); let held = [], open = true;
    window.requestAnimationFrame = fn => open ? real(fn) : (held.push(fn), 0);
    window.hold = () => { open = false; };
    window.frames = async n => { for (let i = 0; i < n; i++) { const now = held; held = []; await new Promise(real); now.forEach(fn => fn(performance.now())); } };
  });
  await pg.addInitScript(() => addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>.spot{display:none!important}*{transition:none!important}</style>')));   // a 360° spot's name shows only when pointed at, and nothing is caught half faded
  await pg.goto(`http://localhost:${server.address().port}/`);
  await pg.waitForFunction(() => window.kivaDebug && !document.getElementById('photobtn').hidden && !document.getElementById('tourbtn').hidden, null, {timeout: 120000, polling: 500});
  await pg.waitForTimeout(10000); await pg.evaluate(() => { document.getElementById('note').classList.add('gone'); window.hold(); });
  const settle = async (ms = 700) => { await pg.evaluate(() => window.frames(2)); await pg.waitForTimeout(ms); await pg.evaluate(() => window.frames(3)); };
  const press = s => pg.evaluate(s => document.querySelector(s).click(), s);
  fs.mkdirSync(OUT, {recursive: true});
  for (const [name, s] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    await press(`#phases [data-p="${s.phase}"]`);
    await pg.evaluate(h => { const t = document.getElementById('timeslider'); t.value = h; t.dispatchEvent(new Event('input')); }, s.hour);
    await settle(2500);   // the models of a phase download when it is first shown
    const aim = c => pg.evaluate(([p, t]) => { const k = window.kivaDebug; k.camera.position.set(...p); k.orbit.target.set(...t); k.orbit.update(); }, c);
    await pg.evaluate(d => { const c = window.kivaDebug.camera; if (d) c.setViewOffset(innerWidth, innerHeight, -d[0], d[1], innerWidth, innerHeight); else c.clearViewOffset(); }, s.shift);
    if (s.cam) await aim(s.cam);
    if (s.tour) {
      await pg.evaluate(p => window.kivaTour.start(p), s.tour[0]); await pg.waitForTimeout(800); await settle();
      const {TOURS} = await import(path.join(ROOT, 'tour/stops.js')).catch(() => import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(ROOT, 'tour/stops.js'), 'utf8'))));
      const title = TOURS[s.tour[0]].stops.find(d => d.key === s.tour[1]).title;
      for (let i = 0; i < 30 && await pg.textContent('#tourtext h2') !== title; i++) { await press('#tournext'); await pg.waitForTimeout(500); await pg.evaluate(() => window.frames(3)); }
      await settle(1200);
    }
    const sharp = async k => { for (let i = 0; i < 120 && await pg.evaluate(() => document.getElementById('pano').dataset.sharp) !== k; i++) { await pg.waitForTimeout(500); await pg.evaluate(() => window.frames(2)); } await settle(900); };
    if (s.pano) {
      await pg.evaluate(k => window.kivaSpots.enter(k), s.pano[0]);
      await sharp(s.phase);
      await pg.evaluate(a => { window.kivaSpots.look.yaw += a; dispatchEvent(new Event('resize')); }, s.pano[1]); await settle(900);
    }
    for (const b of s.go || []) { await press(b); await settle(s.wait || 500); }
    if (s.cam) await aim(s.cam);
    if (s.select) await pg.evaluate(kind => {
      // Tap the middle of the object, as a person would
      const k = window.kivaDebug, o = k.objects.find(o => o.userData.kind === kind), v = o.position.clone(); v.y += .3; v.project(k.camera);
      const at = {clientX: (v.x + 1) / 2 * innerWidth, clientY: (1 - v.y) / 2 * innerHeight, bubbles: true, pointerId: 1, isPrimary: true, button: 0}, c = k.renderer.domElement;
      c.dispatchEvent(new PointerEvent('pointerdown', at)); c.dispatchEvent(new PointerEvent('pointerup', at)); c.dispatchEvent(new MouseEvent('click', at));
    }, s.select);
    if (s.stick) await pg.addStyleTag({content: '#stick{display:block!important}'}).then(h => { s.style = h; });   // this window has a mouse, so it is not shown by itself
    if (s.bare) await pg.addStyleTag({content: 'body>:not(#view,#pano){visibility:hidden!important}body>:not(#view,#pano) *{visibility:hidden!important}'}).then(h => { s.style = h; });
    await settle(900);
    const [x, y, width, height] = s.clip, png = path.join(require('os').tmpdir(), `guide-${name}.png`);
    await pg.screenshot({path: png, clip: {x, y, width, height}, timeout: 120000});
    if (s.half) {
      await press(`#phases [data-p="${s.half}"]`); await sharp(s.half);
      const left = png.replace('.png', '-left.png'); await pg.screenshot({path: left, clip: {x, y, width: width / 2, height}, timeout: 120000});
      execFileSync('python3', ['-c', 'import sys;from PIL import Image;a=Image.open(sys.argv[1]).convert("RGB");b=Image.open(sys.argv[2]).convert("RGB");a.paste(b,(0,0));a.paste((250,249,246),(b.width-3,0,b.width+3,a.height));a.save(sys.argv[1])', png, left]);
      fs.unlinkSync(left);
    }
    if (s.style) await s.style.evaluate(e => e.remove());
    const w = s.width || 860;
    execFileSync('python3', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");w=int(sys.argv[3]);i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save(sys.argv[2],quality=74,method=6)', png, path.join(OUT, name + '.webp'), String(w)]);
    fs.unlinkSync(png); console.log(name, Math.round(fs.statSync(path.join(OUT, name + '.webp')).size / 1024) + ' KB');
    if (s.pano) { await pg.evaluate(() => window.kivaSpots.leave()); await settle(1200); }
    if (s.tour) await pg.evaluate(() => window.kivaTour.finish());
    if (s.select) await pg.evaluate(() => { const c = window.kivaDebug.renderer.domElement, at = {clientX: 640, clientY: 5, bubbles: true, isPrimary: true}; c.dispatchEvent(new PointerEvent('pointerdown', at)); c.dispatchEvent(new PointerEvent('pointerup', at)); });
    for (const b of [...s.go || []].reverse()) if (!/summary|timebtn|photobtn/.test(b)) await press(b);
    await pg.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelectorAll(':popover-open').forEach(p => p.hidePopover()); });
  }
  await browser.close(); server.close();
});
