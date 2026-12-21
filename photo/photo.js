// Photo view: saves a clean picture of the current view and copies a prompt that asks an image AI (Google's Gemini app)
// to turn it into a realistic photo. Nothing is sent anywhere from here: the viewer adds both to Gemini themselves.
//
// Google's terms do not allow its 3D map to be stored or read by a machine, so the picture must never contain it. `hide`
// lists the map and everything made from it, along with the overlays, and our own scenery (`show`) stands in behind the model.
const $ = id => document.getElementById(id);

const LONG = 2048;   // the picture's longer side, in pixels
const RATIOS = [[21, 9], [16, 9], [3, 2], [4, 3], [5, 4], [1, 1], [4, 5], [3, 4], [2, 3], [9, 16]];   // shapes image AIs usually offer
export const nearestRatio = aspect => RATIOS.reduce((a, b) => Math.abs(Math.log(b[0] / b[1] / aspect)) < Math.abs(Math.log(a[0] / a[1] / aspect)) ? b : a);

/* ---- The prompt ---- */
// How to name each kind of object: [one, several]. A plain string is something you would not count.
// Kinds that are missing use their name in the Add library.
const WORDS = {
  sauna_blue: ['blue sauna converted from a horsebox trailer', 'blue saunas converted from horsebox trailers'],
  sauna_black: ['black sauna converted from a horsebox trailer', 'black saunas converted from horsebox trailers'],
  trailer: ['sauna converted from a horsebox trailer', 'saunas converted from horsebox trailers'],
  barrel: ['wooden barrel sauna', 'wooden barrel saunas'],
  plunge: ['oval galvanised metal plunge tub', 'oval galvanised metal plunge tubs'],
  plunge_round: ['round galvanised metal plunge tub', 'round galvanised metal plunge tubs'],
  hottub: ['square hot tub', 'square hot tubs'],
  shower: ['outdoor shower', 'outdoor showers'],
  firepit: ['fire pit', 'fire pits'], woodstore: ['log store', 'log stores'],
  chair: ['wooden Adirondack chair', 'wooden Adirondack chairs'], bench: ['wooden bench', 'wooden benches'],
  table: ['picnic table', 'picnic tables'], lowtable: ['low table', 'low tables'], beanbag: ['bean bag', 'bean bags'], parasol: ['parasol', 'parasols'],
  person: ['person', 'people'], car: ['parked car', 'parked cars'], van: ['parked van', 'parked vans'],
  coffee_truck: ['coffee truck', 'coffee trucks'], taco_trailer: ['taco trailer', 'taco trailers'],
  bikerack: ['bike rack', 'bike racks'], bike: ['bicycle', 'bicycles'], bin: ['bin', 'bins'],
  checkin_desk: ['check-in desk', 'check-in desks'], changing_area: ['curtained changing area', 'curtained changing areas'],
  sign: ['sign', 'signs'], signpost: ['sign', 'signs'], menu_board: ['menu board', 'menu boards'], infoboard: ['information board', 'information boards'],
  planter: ['planter', 'planters'], tree: ['young birch tree', 'young birch trees'], rug: ['woven rug', 'woven rugs'],
  barrel_sauna: ['wooden barrel sauna', 'wooden barrel saunas'], hottub_wood: ['wood-fired hot tub', 'wood-fired hot tubs'], snug: ['small timber cabin', 'small timber cabins'],
  log_bench: ['log bench', 'log benches'], log_seat: ['group of log seats', 'groups of log seats'], habitat_pile: ['log pile for wildlife', 'log piles for wildlife'],
  changing3: ['row of three changing booths', 'rows of three changing booths'], compost_loo: ['timber composting toilet block', 'timber composting toilet blocks'],
  eco_stall_coffee: ['timber coffee stall', 'timber coffee stalls'], eco_stall_taco: ['timber taco stall', 'timber taco stalls'],
  earthcurve: 'a curved, planted wall of woven willow', wild_meadow: 'patches of tall winter meadow grass', wild_sedge: 'clumps of sedge and fern',
  wild_dogwood: 'dogwood shrubs with red winter stems', wild_hazel: 'coppiced hazel',
  festoon: 'strings of warm festoon bulbs', festoon_bay: 'strings of warm festoon bulbs', lights: 'strings of warm festoon bulbs',
  deck: 'timber decking', boardwalk: 'a timber boardwalk', marker: null,
  earthwall: 'a planted wall of woven willow', willowchip: 'a woven willow wall', willowwall: 'a woven willow wall', hurdle: 'woven willow hurdles',
  hedgerow: 'a native hedge', bund: 'a planted earth bank', strawwall: 'a straw bale wall', logwall: 'a stacked log wall',
  gabion: 'a stone gabion wall', reclaimed: 'a wall of reclaimed boards', fence2: 'a timber fence', fence3: 'a timber fence', trickle: 'a water trough with a spout',
};

export function thingsIn(kinds, nameOf = k => k) {
  const n = new Map();
  kinds.forEach(k => { if (k.startsWith('person')) k = 'person'; const w = k in WORDS ? WORDS[k] : [nameOf(k), nameOf(k)]; if (!w) return;
    const key = Array.isArray(w) ? w[1] : w; const e = n.get(key) ?? {w, c: 0}; e.c++; n.set(key, e); });
  return [...n.values()].map(({w, c}) => Array.isArray(w) ? `${c} ${w[c > 1 ? 1 : 0]}` : w);
}

const LIGHT = [   // up to this hour: what the light is like. The sky follows a spring equinox day (models/realism/daylight.js).
  [5.9, 'Before dawn, with a dark blue sky. Any lamps and bulbs that are lit in the picture glow warmly'],
  [7, 'Sunrise, with low, warm light and long soft shadows'],
  [11.5, 'Bright morning sun with a few clouds'],
  [13, 'Clear midday sun with a few clouds'],
  [16.75, 'Bright afternoon sun with a few clouds'],
  [17.6, 'Golden hour, with low, warm sun and long shadows'],
  [18.6, 'Sunset, with an orange glow near the horizon. Any lamps and bulbs that are lit in the picture glow warmly'],
  [19.2, 'Dusk, with a deep blue sky. Any lamps and bulbs that are lit in the picture glow warmly'],
  [24, 'Night, lit mostly by the lamps and bulbs that are lit in the picture, with natural darkness elsewhere'],
];
const PLACE = {
  current: 'an old yard and shed on a nature reserve as it is today, before any project starts. There is no sauna here yet, so do not add one',
  phase1: 'a small pop-up sauna that has been set up for a few weekends in an old yard on a nature reserve',
  phase2: 'a small, permanent community sauna and food yard in an old yard on a nature reserve',
};

// view: {height above the ground in metres, down: degrees below level}
export function writePrompt({phase, hours, ratio, view, things, shed, inside, cutaway}) {
  const shot = view.down > 75 ? 'a drone photo looking straight down' : view.height > 6 ? `a drone photo from about ${Math.round(view.height)} metres up`
    : inside ? 'an interior photo taken at eye level' : view.height > 2.6 ? 'a photo from a slightly raised viewpoint' : 'a photo taken at eye level';
  const keep = things.length ? `The picture shows ${things.join(', ')}. Keep exactly these numbers. ` : '';
  return [
    `Turn the attached 3D model picture into a realistic photograph. It should look like ${shot} with a good full-frame camera, not like a computer render.`,
    `The place is ${PLACE[phase] ?? PLACE.phase1}. It is in Bristol, England, beside woodland and scrub.`,
    `Keep the layout exactly as it is: the same camera position, angle, lens and framing, and the same position, size, shape, colour and number of every object, building, path and person. Do not add, remove, move, merge or resize anything. ${keep}If something is unclear, keep it plain and do not invent details.`,
    ...(shed ? ['The long, low building is an old timber shed with a corrugated metal roof and an open timber canopy along one side. Keep its proportions, posts and openings, and keep any graffiti or painted mural exactly where it is, with the same design.'] : []),
    ...(cutaway ? ['The shed roof and front wall have been lifted off on purpose to show the inside. Keep them off.'] : []),
    'Change only the realism: natural materials such as weathered timber, galvanised steel, worn concrete, woodchip, mud and leaf litter, believable plants, natural skin and clothing, soft contact shadows and slight lens softness.',
    ...(view.height > 6 ? ['Any plain, flat-coloured land around the edges is unfinished background. Show it as natural scrub and bare woodland, with no buildings or roads added.'] : []),
    `Season: late winter. Trees and shrubs are bare, and the brambles and grass are more brown than green. Do not add summer leaves or flowers.`,
    `Light: ${LIGHT.find(([h]) => hours < h)[1]}. Keep the direction of the light and shadows as in the picture.`,
    `Do not add any text, logos, watermarks or borders, and leave existing signs as they are. Output one image in ${ratio[0]}:${ratio[1]}, the same shape as the attached picture.`,
  ].join('\n\n');
}

/* ---- The picture ---- */
export function initPhoto({THREE, scene, camera, renderer, objects, LIB, day, focus, shed, heightAt, getPhase, isCutaway, insideShed, hide, show, frame}) {
  // Runs f with the map and overlays gone and our own scenery in, then puts everything back
  function clean(f) {
    const was = new Map(), set = (o, v) => { if (o && !was.has(o)) { was.set(o, o.visible); o.visible = v; } };
    hide().forEach(o => set(o, false)); show().forEach(o => set(o, true));
    objects.forEach(o => { if (o.userData.kind === 'marker') set(o, false); });
    try { return f(); } finally { was.forEach((v, o) => { o.visible = v; }); }
  }
  // The same viewpoint in the picture's shape. Widens rather than crops, so all that is on screen is in the picture.
  function shotCamera(ratio) {
    const c = camera.clone(), a = ratio[0] / ratio[1];
    if (a < camera.aspect) c.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect / a));
    c.aspect = a; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c;
  }

  // Which objects can be seen, so the prompt counts what is in the picture and not what is behind the shed:
  // draws a small copy with every object in its own flat colour and counts the pixels of each.
  function visibleIn(cam) {
    const w = cam.aspect >= 1 ? 640 : Math.round(640 * cam.aspect), h = Math.round(w / cam.aspect), rt = new THREE.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4);
    const things = [shed, ...objects].slice(0, 65000), swapped = [], made = [];
    things.forEach((o, i) => {
      const id = i + 1, colour = new THREE.Color((id & 255) / 255, (id >> 8) / 255, 165 / 255), mats = new Map();
      const flat = m => { if (!mats.has(m)) {
        const f = new THREE.MeshBasicMaterial({color: colour, fog: false, toneMapped: false, side: m.side});
        if (m.alphaTest && m.map) { f.map = m.map; f.alphaTest = m.alphaTest; f.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor=vec4(diffuse,1.);'); }; f.customProgramCacheKey = () => 'kiva-photo-id'; }
        mats.set(m, f); made.push(f); } return mats.get(m); };
      o.traverse(m => { if (!m.isMesh || !m.material) return; swapped.push([m, m.material]); m.material = Array.isArray(m.material) ? m.material.map(flat) : flat(m.material); });
    });
    const was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, seen = new Uint32Array(things.length + 1);
    try {
      renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
    } finally {
      renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = shadows;
      swapped.forEach(([m, mat]) => { m.material = mat; }); made.forEach(m => m.dispose()); rt.dispose();
    }
    for (let i = 0; i < px.length; i += 4) if (px[i + 2] === 165) { const id = px[i] + px[i + 1] * 256; if (id <= things.length) seen[id]++; }
    return {shed: seen[1] > 150, objects: objects.filter((o, i) => seen[i + 2] > 14)};
  }

  function take() {
    const ratio = nearestRatio(camera.aspect), cam = shotCamera(ratio), wide = ratio[0] >= ratio[1];
    const w = wide ? LONG : Math.round(LONG * ratio[0] / ratio[1]), h = wide ? Math.round(LONG * ratio[1] / ratio[0]) : LONG;
    const size = renderer.getSize(new THREE.Vector2()), dpr = renderer.getPixelRatio(), canvas = renderer.domElement;
    let blob, seen;
    clean(() => {
      seen = visibleIn(cam);
      try {
        renderer.setPixelRatio(1); renderer.setSize(w, h, false); day.frame(focus(), frame()); renderer.render(scene, cam);
        // toBlob copies the canvas before it returns, so the page can go back to its own size straight away
        blob = new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('No picture')), 'image/jpeg', .93));
      } finally { renderer.setPixelRatio(dpr); renderer.setSize(size.x, size.y, false); }
    });
    renderer.render(scene, camera);
    const p = cam.position, down = -THREE.MathUtils.radToDeg(Math.asin(cam.getWorldDirection(new THREE.Vector3()).y));
    const prompt = writePrompt({phase: getPhase(), hours: day.hours, ratio, view: {height: p.y - heightAt(p.x, p.z), down}, shed: seen.shed, inside: insideShed(), cutaway: seen.shed && isCutaway(),
      things: thingsIn(seen.objects.map(o => o.userData.kind), k => LIB[k]?.n.toLowerCase() ?? 'other object')});
    return {blob, prompt};
  }

  /* ---- The button and what comes after it ---- */
  document.body.insertAdjacentHTML('beforeend', `<dialog id="photo" aria-labelledby="phototitle">
 <h2 id="phototitle">Photo view</h2>
 <img id="photoimg" alt="The clean picture of your current view">
 <p id="photosay" role="status"></p>
 <ol><li>Open Gemini and add the picture you just saved.</li><li>Paste the prompt and send it.</li></ol>
 <p class="photonote">AI pictures are artist's impressions. They can move or invent details, so say so whenever you share one.</p>
 <details><summary>See or change the prompt</summary><textarea id="phototext" spellcheck="false" aria-label="Prompt"></textarea></details>
 <div class="dlgrow"><button id="photoclose" class="ghost">Close</button><button id="photosave">Save picture</button><button id="photocopy">Copy prompt</button><a id="photogo" href="https://gemini.google.com/app" target="_blank" rel="noopener">Open Gemini</a></div>
</dialog>`);
  const dlg = $('photo'), say = t => { $('photosay').textContent = t; }; let url = '', name = '';
  const save = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
  const copy = async () => { try { await navigator.clipboard.writeText($('phototext').value); return true; } catch (e) { dlg.querySelector('details').open = true; return false; } };
  const BY_HAND = 'The prompt could not be copied. Select it below and copy it.';
  const btn = $('photobtn'); let busy = false;
  btn.onclick = async () => {
    if (busy) return; busy = true;
    try {
      const {blob, prompt} = take();
      $('phototext').value = prompt; dlg.querySelector('details').open = false;
      const copied = copy(), b = await blob;   // the copy starts first, while the browser still counts it as part of the tap
      if (url) URL.revokeObjectURL(url);
      const d = new Date(), two = n => String(n).padStart(2, '0');
      url = URL.createObjectURL(b); name = `kiva-${{current: 'today', phase1: 'pop-up', phase2: 'vision'}[getPhase()]}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`;
      $('photoimg').src = url; save();
      const ok = await copied; say(ok ? 'The picture is in your downloads and the prompt is copied.' : 'The picture is in your downloads. ' + BY_HAND);
      if (!dlg.open) dlg.showModal();
    } catch (e) { console.warn('Photo view did not work', e); btn.querySelector('span').textContent = 'Try again'; setTimeout(() => { btn.querySelector('span').textContent = 'Photo view'; }, 4000); }
    busy = false;
  };
  $('photosave').onclick = () => { save(); say('The picture is saved again in your downloads.'); };
  $('photocopy').onclick = async () => say(await copy() ? 'The prompt is copied.' : BY_HAND);
  $('photoclose').onclick = () => dlg.close();
  btn.hidden = false;
}
