// Presses Sound in a real browser and checks what comes out of the speakers from several places. It prints the level of each sound (dB at the camera) too.
//   node tools/sound/check.cjs [phone]     after npm ci in tools/; needs Playwright. OUT=<folder> also takes pictures of the page
const {chromium} = require('playwright'), path = require('path'), {serve, stayHome} = require('../serve.cjs');
const root = path.join(__dirname, '../..'), nm = process.env.MODULES || path.join(__dirname, '../node_modules'), phone = process.argv[2] === 'phone', out = process.env.OUT;
let bad = 0; const check = (ok, what, got = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, got); };
// [name, phase, camera, looking at, hour, extra step]
const SPOTS = [
  ['Start view', 'phase1', [-45, 40, 55], [0, 0, 5]], ['Zoomed right out', 'phase1', [-200, 180, 220], [0, 0, 5]], ['Half zoomed in', 'phase1', [-14, 12, 22], [2, 0, 6]],
  ['Fire circle', 'phase1', [4, 2.2, 10], [2, 1, 7]], ['By the saunas', 'phase1', [7, 2.2, 3], [9, 1, 6]], ['Inside the shed', 'phase1', [1.3, 2, -2], [4, 1.8, -1]],
  ['Fire, roofs lifted', 'phase1', [4, 2.2, 10], [2, 1, 7], 14, 'inside'], ['Portway kerb', 'phase1', [-68, 4, 0], [-80, 2, 0]], ['Fire, today', 'current', [4, 2.2, 10], [2, 1, 7]],
  ['Fire at night', 'phase1', [4, 2.2, 10], [2, 1, 7], 21], ['Fire, Growth', 'growth', [4, 2.2, 10], [2, 1, 7]], ['Fire, Vision', 'phase2', [4, 2.2, 10], [2, 1, 7]]
];
(async () => {
  const site = await serve(root), b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  const c = await b.newContext(phone ? {viewport: {width: 360, height: 780}, hasTouch: true, isMobile: true, deviceScaleFactor: 2} : {viewport: {width: 1280, height: 800}});
  const p = await c.newPage(), errors = [], asked = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('request', r => r.url().includes('.mp3') && asked.push(r.url()));
  await stayHome(p, nm, site.url);
  // Listen in on the final output
  await p.addInitScript(() => { const make = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { const n = make.call(this); this.tap = this.createAnalyser(); this.tap.fftSize = 32768; n.connect(this.tap); window.ear = this.tap; return n; }; });
  await p.goto(site.url);
  await p.waitForSelector('#soundbtn:not([hidden])', {timeout: 60000}); await p.waitForTimeout(3000);
  await p.evaluate(() => kivaDebug.renderer.setAnimationLoop(null)); // the drawing loop is slow here and not needed
  check(!asked.length, 'no sound is fetched before the button is pressed', asked.length ? asked : '');
  await p.click('#soundbtn'); await p.waitForFunction(() => soundbtn.dataset.mix);
  const loud = (n = 32768) => p.evaluate(n => { let a = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(a); a = a.slice(-n); return {rms: +(10 * Math.log10(a.reduce((t, v) => t + v * v, 0) / a.length + 1e-9)).toFixed(1), peak: +Math.max(...a.map(Math.abs)).toFixed(2)}; }, n);
  const at = {};
  for (const [name, phase, cam, look, hour = 14, press] of SPOTS) {
    await p.evaluate(([phase, cam, look, hour, press]) => {
      document.querySelector(`[data-p=${phase}]`).click(); if (press) document.getElementById(press).click();
      const k = kivaDebug; k.day.set(hour); k.camera.position.set(cam[0], cam[1] + k.heightAt(cam[0], cam[2]), cam[2]); k.camera.lookAt(...look);
    }, [phase, cam, look, hour, press]);
    await p.waitForTimeout(2500);
    const mix = at[name] = await p.evaluate(() => JSON.parse(soundbtn.dataset.mix)), {rms, peak} = await loud();
    check(rms > -60 && peak < 1, name.padEnd(18), `${rms} dB out, highest peak ${peak}; ` + Object.entries(mix).map(([n, db]) => `${n} ${db}`).join(', '));
    if (press) await p.evaluate(id => document.getElementById(id).click(), press);
  }
  const fire = at['Fire circle'];
  check(at['Portway kerb'].road > fire.road + 5, 'the road is louder at its kerb than at the fire');
  check(at['Inside the shed'].road < fire.road, 'and quieter inside the shed');
  check(fire.fire > at['By the saunas'].fire && at['By the saunas'].fire > at['Start view'].fire, 'the fire is louder from nearer by');
  check(at['Fire at night'].night > at['Fire at night'].birds && fire.birds > fire.night, 'birds by day, owls after dark');
  check(['sauna', 'music'].every(n => at['Fire, today'][n] < 0 && fire[n] > 0), 'no saunas or music on the site as it is today');
  // The Road noise slider's walls can be heard
  await p.evaluate(() => { document.querySelector('[data-p=phase1]').click(); kivaDebug.camera.position.y = kivaDebug.heightAt(4, 10) + 1.2; noisebtn.click(); }); await p.waitForTimeout(2500);
  const road = () => p.evaluate(() => JSON.parse(soundbtn.dataset.mix).road), open = await road();
  await p.evaluate(() => { nstop.value = 13; nstop.dispatchEvent(new Event('input')); }); await p.waitForTimeout(1500);
  const fenced = await road(); check(fenced < open, 'a 3 m fence on the Road noise slider makes the road quieter for someone seated at the fire', `${open} dB, then ${fenced} dB`); await p.evaluate(() => noisebtn.click());
  if (out) { await p.evaluate(() => kivaDebug.renderer.render(kivaDebug.scene, kivaDebug.camera)); await p.screenshot({path: `${out}/sound-${phone ? 'phone' : 'desk'}.png`}); }
  await p.click('#soundbtn'); await p.waitForTimeout(1200);
  const {rms} = await loud(1024); check(rms < -55 && await p.evaluate(() => ear.context.state) === 'suspended', 'fades out and stops when it is switched off', `${rms} dB at the end`);
  check(!errors.length, 'no errors on the page', errors.length ? errors : '');
  await b.close(); process.exit(bad ? 1 : 0);
})();
