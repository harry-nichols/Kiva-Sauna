// Presses Sound in a real browser and prints the level of each sound (dB at the camera) and what comes out of the speakers, from several places.
// Run: node tools/sound/check.cjs [phone]     needs Playwright, and three and 3d-tiles-renderer in MODULES (default /tmp/ui/node_modules)
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), nm = process.env.MODULES || '/tmp/ui/node_modules', phone = process.argv[2] === 'phone', out = process.env.OUT || '/tmp';
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg'};
const server = http.createServer((q, s) => fs.readFile(path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])), (e, d) => {
  s.writeHead(e ? 404 : 200, {'content-type': types[path.extname(q.url.split('?')[0])] || 'text/html', 'content-length': e ? 0 : d.length}); s.end(e ? '' : d);
})).listen(0);
// [name, phase, camera, looking at, hour, extra step]
const SPOTS = [
  ['Start view', 'phase1', [-45, 40, 55], [0, 0, 5]], ['Zoomed right out', 'phase1', [-200, 180, 220], [0, 0, 5]], ['Half zoomed in', 'phase1', [-14, 12, 22], [2, 0, 6]],
  ['Fire circle', 'phase1', [4, 2.2, 10], [2, 1, 7]], ['By the saunas', 'phase1', [7, 2.2, 3], [9, 1, 6]], ['Inside the shed', 'phase1', [1.3, 2, -2], [4, 1.8, -1]],
  ['Fire, roofs lifted', 'phase1', [4, 2.2, 10], [2, 1, 7], 14, 'inside'], ['Portway kerb', 'phase1', [-68, 4, 0], [-80, 2, 0]], ['Fire, today', 'current', [4, 2.2, 10], [2, 1, 7]],
  ['Fire at night', 'phase1', [4, 2.2, 10], [2, 1, 7], 21], ['Fire, Vision', 'phase2', [4, 2.2, 10], [2, 1, 7]]
];
(async () => {
  const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  const c = await b.newContext(phone ? {viewport: {width: 360, height: 780}, hasTouch: true, isMobile: true, deviceScaleFactor: 2} : {viewport: {width: 1280, height: 800}});
  const p = await c.newPage(), errors = [], asked = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('request', r => r.url().includes('.mp3') && asked.push(r.url()));
  await p.route('https://cdn.jsdelivr.net/npm/**', r => { const f = path.join(nm, r.request().url().replace('https://cdn.jsdelivr.net/npm/', '').replace(/^(three|3d-tiles-renderer)@[\d.]+/, '$1')); fs.existsSync(f) ? r.fulfill({path: f, contentType: 'text/javascript'}) : r.abort(); });
  // Listen in on the final output
  await p.addInitScript(() => { const make = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { const n = make.call(this); this.tap = this.createAnalyser(); this.tap.fftSize = 32768; n.connect(this.tap); window.ear = this.tap; return n; }; });
  await p.goto(`http://localhost:${server.address().port}`);
  await p.waitForSelector('#soundbtn:not([hidden])', {timeout: 60000}); await p.waitForTimeout(3000);
  await p.evaluate(() => kivaDebug.renderer.setAnimationLoop(null)); // the drawing loop is slow here and not needed
  console.log('sound files asked for before the button is pressed:', asked.length);
  await p.click('#soundbtn'); await p.waitForFunction(() => soundbtn.dataset.mix);
  const loud = (n = 32768) => p.evaluate(n => { let a = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(a); a = a.slice(-n); return {rms: +(10 * Math.log10(a.reduce((t, v) => t + v * v, 0) / a.length + 1e-9)).toFixed(1), peak: +Math.max(...a.map(Math.abs)).toFixed(2)}; }, n);
  for (const [name, phase, cam, look, hour = 14, press] of SPOTS) {
    await p.evaluate(([phase, cam, look, hour, press]) => {
      document.querySelector(`[data-p=${phase}]`).click(); if (press) document.getElementById(press).click();
      const k = kivaDebug; k.day.set(hour); k.camera.position.set(cam[0], cam[1] + k.heightAt(cam[0], cam[2]), cam[2]); k.camera.lookAt(...look);
    }, [phase, cam, look, hour, press]);
    await p.waitForTimeout(2500);
    console.log(name.padEnd(20), await p.evaluate(() => soundbtn.dataset.mix), JSON.stringify(await loud()));
    if (press) await p.evaluate(id => document.getElementById(id).click(), press);
  }
  // The Road noise slider's walls can be heard
  await p.evaluate(() => { document.querySelector('[data-p=phase1]').click(); kivaDebug.camera.position.y = kivaDebug.heightAt(4, 10) + 1.2; noisebtn.click(); }); await p.waitForTimeout(2500);
  const road = () => p.evaluate(() => JSON.parse(soundbtn.dataset.mix).road), before = await road();
  await p.evaluate(() => { nstop.value = 13; nstop.dispatchEvent(new Event('input')); }); await p.waitForTimeout(1500);
  console.log('road at the fire, seated:', before, 'dB, with the slider on a 3 m fence:', await road(), 'dB'); await p.evaluate(() => noisebtn.click());
  await p.evaluate(() => kivaDebug.renderer.render(kivaDebug.scene, kivaDebug.camera));
  await p.screenshot({path: `${out}/sound-${phone ? 'phone' : 'desk'}.png`});
  await p.click('#morebtn'); await p.waitForTimeout(500); await p.screenshot({path: `${out}/sound-${phone ? 'phone' : 'desk'}-menu.png`}); await p.keyboard.press('Escape');
  await p.click('#soundbtn'); await p.waitForTimeout(1200);
  console.log('after switching off:', JSON.stringify(await loud(1024)), 'errors:', errors.length ? errors : 'none');
  await b.close(); process.exit(errors.length ? 1 : 0);
})();
