// What every tool that opens the site in a test browser needs: a web server for it, and its outside libraries from a folder on disk.
//   const site = await serve(folder, answer); await stayHome(page, modules, site.url); await page.goto(site.url); ... site.close()
// The render helper's set-up (tools/render/setup-mac.sh) copies this file along with its own, so it needs nothing but Node.
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = {html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', glb: 'model/gltf-binary',
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg'};
const type = file => TYPES[path.extname(file).slice(1)] || 'application/octet-stream';

// The file at a place in a folder, or null when there is none, or when .. or a link leads out of the folder
function inside(folder, place) {
  try { const root = fs.realpathSync(folder), file = fs.realpathSync(path.join(root, place)); return file.startsWith(root + path.sep) && fs.statSync(file).isFile() ? file : null; } catch { return null; }
}

// Answers this computer only, not the network. answer(place) can give other text for a file. The site's settings (config.js) come out empty unless it does,
// so that a tool never signs in, saves anything online or loads Google's 3D map
async function serve(folder, answer = () => undefined) {
  const server = http.createServer(async (q, r) => {
    try {
      let place = decodeURIComponent(q.url.split('?')[0]); if (place.endsWith('/')) place += 'index.html';
      const file = inside(folder, place), body = await answer(place) ?? (place === '/config.js' ? '' : file && fs.readFileSync(file));
      r.writeHead(body === null ? 404 : 200, {'content-type': type(place)}); r.end(body);
    } catch (e) { r.writeHead(e instanceof URIError ? 400 : 500); r.end(); }
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return {url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close()};
}

// The file in node_modules that one of the page's outside addresses stands for (see the import map in index.html), or null
const LIBRARY = /^https:\/\/(?:cdn\.jsdelivr\.net\/npm\/((?:@[\w.-]+\/)?[\w.-]+)@[\w.-]+|www\.gstatic\.com\/(firebase)js\/[\w.-]+)\/([^?#]+)/;
function library(url, modules) { const m = url.match(LIBRARY); return m && inside(path.join(modules, m[1] || m[2]), m[3]); }
// The page can reach these addresses and its libraries, which come from node_modules, and nothing else outside
const stayHome = (page, modules, ...addresses) => page.route(new RegExp(`^(?!data:|blob:|${addresses.map(a => new URL(a).href.replaceAll('.', '\\.')).join('|')})`), rt => {
  const file = library(rt.request().url(), modules); return file ? rt.fulfill({path: file, contentType: type(file), headers: {'access-control-allow-origin': '*'}}) : rt.abort();
});

module.exports = {serve, stayHome, inside, library};
