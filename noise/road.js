// Today's road noise (Defra's map) and the Portway as sources of sound: fetched once, for the noise panel (noise.js) and the site sound (sound/sound.js)
import {getJson, once} from '../load.js?v=2';
import {roadSources} from './model.js?v=55';

export const road = once(async () => {
  const [levels, route] = await Promise.all(['defra-laeq16h.json', 'portway.json?v=1'].map(f => getJson(new URL(f, import.meta.url))));
  return {levels, route, sources: roadSources(route)};
});
