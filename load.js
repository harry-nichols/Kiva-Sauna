// Fetching the site's own files. A single lost answer (a busy server, a phone losing its signal for a moment) used to leave that part of
// the site missing until the page was reloaded, so everything is asked for up to three times.
import * as THREE from 'three';

// Runs `ask`, which gives a promise, and runs it again after 2 and then 6 seconds if it fails. A file that isn't there isn't asked for again
export async function again(ask) {
  for (const pause of [2000, 6000]) {
    try { return await ask(); }
    catch (e) {
      const status = e?.response?.status; if (status >= 400 && status < 500 && status !== 408 && status !== 429) throw e;
      await new Promise(ok => setTimeout(ok, pause));
    }
  }
  return ask();
}
export const getJson = url => again(async () => {
  const r = await fetch(url); if (!r.ok) throw Object.assign(new Error(`${r.url} answered ${r.status}`), {response: r});
  return r.json();
});
// For something that is fetched the first time it is wanted: the same promise from then on, unless it failed, and then it is asked for again
export const once = ask => { let p = null; return () => p ??= ask().catch(e => { p = null; throw e; }); };
export const getImage = url => again(() => new THREE.ImageLoader().loadAsync(url));
// Gives a texture straight away. Its picture follows, and `ready` is then called with the texture
export function getTexture(url, ready) {
  const t = new THREE.Texture();
  getImage(url).then(image => { t.image = image; t.needsUpdate = true; ready?.(t); }).catch(e => console.warn('Could not load', url, e));
  return t;
}
