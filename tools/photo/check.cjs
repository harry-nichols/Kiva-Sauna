// Presses Photo view in a real browser and checks the saved picture and the prompt.
// node tools/photo/check.cjs <folder with node_modules/three> <output folder> [desk|phone] [how many views]
// A bright pink stand-in takes the place of Google's 3D map, which must never reach the picture.
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), NM = path.join(process.argv[2], 'node_modules'), OUT = process.argv[3], phone = process.argv[4] === 'phone';
const TYPE = {js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', glb: 'model/gltf-binary', wasm: 'application/wasm'};
const type = f => TYPE[f.split('.').pop()] || 'application/octet-stream';
// name, phase, hour, camera, target; heights are above the ground
const SHOTS = phone ? [['walk', 'phase1', 14, [-9, 1.7, 14], [2, 1, 4]], ['above', 'phase2', 18, [-30, 26, 32], [0, 0, 2]]]
  : [['yard', 'phase1', 14, [-8, 1.7, 15], [3, 1.2, 5]], ['above', 'phase1', 10, [-34, 28, 36], [0, 0, 2]], ['vision', 'phase2', 18, [-20, 7, 22], [2, 0, 3]], ['today', 'current', 14, [-18, 6, 20], [0, 1, 0]], ['north', 'phase2', 14, [-12, 1.7, -14], [0, 1.3, 0]], ['night', 'phase1', 21, [-8, 1.7, 15], [3, 1.2, 5]], ['plan', 'phase1', 13, [0, 60, .01], [0, 0, 0]]];
if (process.argv[5]) SHOTS.splice(+process.argv[5]);   // fourth argument: only the first few views
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, {'content-type': type(f)}); s.end(d); }); }).listen(0);
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const c = await b.newContext({...(phone ? {viewport: {width: 360, height: 660}, hasTouch: true, isMobile: true, deviceScaleFactor: 3} : {viewport: {width: 1440, height: 860}}), permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true});
  const p = await c.newPage(); p.on('pageerror', e => check(false, 'page error: ' + e.message)); p.on('console', m => { if (/Photo view/.test(m.text())) check(false, m.text()); });
  await p.route(u => !u.href.startsWith('http://localhost'), r => { const m = r.request().url().match(/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/([^?]*)/), f = m && path.join(NM, m[1], m[2]); return f && fs.existsSync(f) ? r.fulfill({path: f, contentType: type(f)}) : r.abort(); });
  await p.route('**/config.js*', r => r.fulfill({body: 'window.KIVA_ION_TOKEN="";', contentType: 'text/javascript'}));
  // The page draws only when asked to, which keeps a computer without a graphics card quick
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => window.kivaDebug && !document.getElementById('photobtn').hidden, null, {timeout: 60000});
  await p.evaluate(() => kivaDebug.renderer.setAnimationLoop(null));
  await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(3000);
  await p.evaluate(async () => {
    const T = await import('three'), k = kivaDebug, pink = new T.Mesh(new T.SphereGeometry(70, 16, 12), new T.MeshBasicMaterial({color: 0xff00ff, side: T.DoubleSide, toneMapped: false, fog: false}));
    k.mapRoot.add(pink); k.mapRoot.visible = true; document.getElementById('noisebtn').click();
  });
  await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('noisebtn').click()); await p.evaluate(() => { const m = kivaDebug.scene.getObjectByName('Road noise'); if (m) m.visible = true; });
  await p.screenshot({path: `${OUT}/${phone ? 'phone' : 'desk'}-page.png`});
  for (const [name, phase, hour, cam, to] of SHOTS) {
    await p.evaluate(([phase, hour, cam, to]) => { const k = kivaDebug, x = document.querySelector(`#phases button[data-p="${phase}"]`); if (!x.classList.contains('on')) x.click();
      const g = (a) => [a[0], a[1] + k.heightAt(a[0], a[2]), a[2]]; k.camera.position.set(...g(cam)); k.orbit.target.set(...g(to)); k.camera.lookAt(k.orbit.target); k.camera.updateMatrixWorld(); k.day.set(hour); for (let i = 0; i < 25; i++) k.day.frame(k.orbit.target, k.objects); }, [phase, hour, cam, to]);
    await p.waitForTimeout(700);
    const t = Date.now(), before = await p.evaluate(() => [kivaDebug.renderer.domElement.width, kivaDebug.mapRoot.visible]);
    const [d] = await Promise.all([p.waitForEvent('download', {timeout: 90000}), p.click('#photobtn')]);
    const ms = Date.now() - t; await d.saveAs(`${OUT}/${phone ? 'phone' : 'desk'}-${name}.jpg`); await p.waitForSelector('#photo[open]');
    const r = await p.evaluate(async before => { const i = document.getElementById('photoimg'); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      const a = g.getImageData(0, 0, c.width, c.height).data; let pink = 0; for (let k = 0; k < a.length; k += 4) if (a[k] > 180 && a[k + 1] < 60 && a[k + 2] > 180) pink++;
      return {w: c.width, h: c.height, pink, text: await navigator.clipboard.readText(), same: kivaDebug.renderer.domElement.width === before[0] && kivaDebug.mapRoot.visible === before[1]}; }, before);
    console.log(`\n== ${name}: ${r.w} x ${r.h}, ${ms} ms, ${d.suggestedFilename()}\n${r.text}\n`);
    check(r.pink === 0, 'no map in the picture'); check(r.same, 'page back as it was'); check(/^Turn the attached/.test(r.text), 'prompt copied');
    if (name === SHOTS[0][0]) await p.screenshot({path: `${OUT}/${phone ? 'phone' : 'desk'}-dialog.png`});
    await p.click('#photoclose');
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} failed` : 'All passed'); process.exit(bad ? 1 : 0);
})();
