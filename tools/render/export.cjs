// Saves the site's own scene as GLB files for Blender: objects, shed, props and road, plus where everything stands and what the ground is like.
//   MODULES=<node_modules> node export.cjs <repo> <work>/exp/<phase> <phase>     phase1 = Pop-up, growth = Growth, phase2 = Vision
// A fourth argument names a request file (see README.md): its phase, layout and lifted roof are used instead of the site's own.
// MODULES holds playwright, three and 3d-tiles-renderer. Nothing from Google's 3D map is loaded: serve.cjs leaves the map token out and other hosts are refused.
const fs = require('fs'), path = require('path'), {serve, stayHome, inside} = require('../serve.cjs');
const [repo, out, phase, asked] = process.argv.slice(2), modules = path.resolve(process.env.MODULES || 'node_modules');
const {chromium} = require(path.join(modules, 'playwright')), ask = asked && JSON.parse(fs.readFileSync(asked, 'utf8'));

(async () => {
  fs.mkdirSync(out, {recursive: true});
  const site = await serve(repo, place => place.endsWith('_lite.glb') ? fs.readFileSync(inside(repo, place.replace('_lite', ''))) : undefined);   // the full-detail people
  const browser = await chromium.launch({chromiumSandbox: process.platform === 'darwin', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 720}}); page.on('pageerror', e => console.log('ERR', e.message));
    await stayHome(page, modules, site.url);
    let open = 0, last = 0; const heard = n => () => { open += n; last = Date.now(); };
    page.on('request', heard(1)); page.on('requestfinished', heard(-1)); page.on('requestfailed', heard(-1));
    await page.goto(site.url); await page.waitForFunction(() => window.kivaDebug);
    await page.evaluate(([phase, ask]) => {
      if (ask) kivaLayout.load({phase: ask.phase, objects: ask.layout}); else document.querySelector(`#phases button[data-p="${phase}"]`).click();
      if (ask?.cutaway) document.getElementById('inside').click();
    }, [phase, ask]);
    // Until every model is in and the site's scenery has stopped growing
    for (let had = 0, end = Date.now() + 120e3; ;) {
      const now = await page.evaluate(() => kivaDebug.scene.getObjectByName('Existing site scenery')?.children.length || 0);
      if (now > 5 && now === had && open <= 0 && Date.now() - last > 1500) break;
      if (Date.now() > end) { console.log('Still loading after two minutes: carrying on with what is there'); break; }
      had = now; await page.waitForTimeout(1500);
    }
    await page.evaluate(async () => {
      kivaDebug.renderer.setAnimationLoop(null);
      const THREE = await import('three'), {GLTFExporter} = await import('three/addons/exporters/GLTFExporter.js'), {scene, objects} = kivaDebug, writer = new GLTFExporter();
      scene.updateMatrixWorld(true);
      const plain = g => { const no = []; g.traverse(o => { if (o.isLight || o.isPoints || o.isLine || o.isSprite) no.push(o); }); no.forEach(o => o.removeFromParent()); return g; };
      const parts = {
        objects() { const g = new THREE.Group(); objects.forEach((o, i) => { const c = o.clone(true); c.name = o.userData.kind + '__' + i; g.add(c); }); return plain(g); },
        shed() {
          const g = scene.getObjectByName('Shed').clone(true);
          g.traverse(o => { if (o.material && !Array.isArray(o.material) && !o.name) o.name = 'p'; }); return plain(g);
        },
        props() {
          const g = new THREE.Group(), at = new THREE.Matrix4();
          scene.getObjectByName('Existing site scenery').traverse(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, at); const m = new THREE.Mesh(o.geometry, o.material); m.name = o.name + '__' + i; m.applyMatrix4(at); g.add(m); } });
          return g;
        },
        road: () => scene.getObjectByName('Portway')?.clone(true)
      };
      const hand = data => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = ''; a.click(); };
      window.handGLB = async name => { const g = parts[name](); if (g) hand(await writer.parseAsync(g, {binary: true, onlyVisible: true, maxTextureSize: 4096})); return !!g; };
      window.handLayout = () => hand(JSON.stringify(objects.map(o => [o.userData.kind, ...o.position.toArray(), o.rotation.y])));
      window.handSite = phase => hand(JSON.stringify(kivaLayout.ground(phase)));
    });
    // The page hands each file over as a download, and the names on disk are chosen here
    const keep = async (name, make) => {
      const file = page.waitForEvent('download', {timeout: 300e3}); file.catch(() => {}); if (await make() === false) return;
      await (await file).saveAs(path.join(out, name)); console.log(name, (fs.statSync(path.join(out, name)).size / 1e6).toFixed(1) + ' MB');
    };
    for (const name of ['objects', 'shed', 'props', 'road']) await keep(name + '.glb', () => page.evaluate(n => handGLB(n), name));
    await keep('layout.json', () => page.evaluate(() => handLayout())); await keep('site.json', () => page.evaluate(p => handSite(p), ask ? ask.phase : phase));
  } finally { await browser.close(); site.close(); }
})().catch(e => { console.error(e); process.exit(1); });
