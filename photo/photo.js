// Photo view: takes a clean picture of the current view and writes a prompt that asks an image AI (Google's Gemini app)
// to turn it into a realistic photo. A website can't fill in Gemini's box, so on a computer both go on the clipboard for one
// paste, and on a phone both go to the share sheet. Nothing leaves this page until the viewer pastes or shares it.
//
// Google's terms do not allow its 3D map to be stored or read by a machine, so the picture must never contain it. `hide`
// lists the map and everything made from it, along with the overlays, and our own scenery (`show`) stands in behind the model.
import {isSauna} from '../models/popup/saunas.js?v=1';

const $ = id => document.getElementById(id);

const LONG = 2048;   // the picture's longer side, in pixels
const RATIOS = [[21, 9], [16, 9], [3, 2], [4, 3], [5, 4], [1, 1], [4, 5], [3, 4], [2, 3], [9, 16]];   // shapes image AIs usually offer
export const nearestRatio = aspect => RATIOS.reduce((a, b) => Math.abs(Math.log(b[0] / b[1] / aspect)) < Math.abs(Math.log(a[0] / a[1] / aspect)) ? b : a);

/* ---- The prompt ---- */
// How to name each kind of object, as it looks and not what it is for: [one, several]. A plain string is something you would not count, and null is left out.
// Kinds that are missing use their name in the Add list, up to its first comma, with an s for several.
const WORDS = {
  sauna_blue: ['blue sauna converted from a horsebox trailer', 'blue saunas converted from horsebox trailers'],
  sauna_black: ['black sauna converted from a horsebox trailer', 'black saunas converted from horsebox trailers'],
  trailer: ['sauna converted from a horsebox trailer', 'saunas converted from horsebox trailers'],
  barrel: ['wooden barrel sauna', 'wooden barrel saunas'],
  plunge: ['oval galvanised metal plunge tub', 'oval galvanised metal plunge tubs'],
  plunge_round: ['round galvanised metal plunge tub', 'round galvanised metal plunge tubs'],
  hottub: ['square hot tub', 'square hot tubs'],
  shower: ['timber-screened cold outdoor shower', 'timber-screened cold outdoor showers'], shower_hot: ['timber-screened hot outdoor shower with a small wall heater', 'timber-screened hot outdoor showers'], bucket_shower: ['wooden bucket shower with a pull cord, hung between two timber posts', 'wooden bucket showers with pull cords, hung between timber posts'],
  woodstore: ['log store', 'log stores'], log_stack: ['plain stack of cut logs', 'plain stacks of cut logs'],
  chair: ['wooden Adirondack chair', 'wooden Adirondack chairs'], bench: ['wooden bench', 'wooden benches'],
  person: ['person', 'people'], car: ['parked car', 'parked cars'], van: ['parked van', 'parked vans'],
  bin: ['bin', 'bins'],
  basic_desk: ['plain desk made from scrap timber', 'plain desks made from scrap timber'], changing_canvas: ['changing area screened with canvas sheets', 'changing areas screened with canvas sheets'], changing_area: ['curtained changing area', 'curtained changing areas'],
  sign: ['sign', 'signs'], signpost: ['sign', 'signs'], wall_sign: ['cream sign with a green leaf logo and an arrow, on the woven willow wall', 'cream signs with a green leaf logo and an arrow'], infoboard: ['information board', 'information boards'],
  tree: ['young birch tree', 'young birch trees'], rug: null, rug_kilim: null, rug_berber: null,   // asking for rugs by number made Gemini lay an extra one outside
  barrel_sauna: ['wooden barrel sauna', 'wooden barrel saunas'], hottub_wood: ['wood-fired hot tub', 'wood-fired hot tubs'], snug: ['small timber cabin', 'small timber cabins'],
  log_bench: ['log bench', 'log benches'], log_seat: ['group of log seats', 'groups of log seats'], habitat_pile: ['log pile for wildlife', 'log piles for wildlife'],
  changing3: ['row of three changing booths', 'rows of three changing booths'], compost_loo: ['timber composting toilet block', 'timber composting toilet blocks'],
  eco_stall_taco: ['timber coffee and taco stand', 'timber coffee and taco stands'],
  earthcurve: 'a curved, planted wall of woven willow', wild_meadow: 'patches of tall meadow grass', wild_sedge: 'clumps of sedge and fern',
  wild_dogwood: 'dogwood shrubs with red stems', wild_hazel: 'coppiced hazel', wild_bush: 'wild bushes',
  reserve_log: ['cut log to sit on', 'cut logs to sit on'], pallet_sofa: ['sofa made from pallets, with cushions', 'sofas made from pallets, with cushions'], armchair: ['easy chair with a sheepskin', 'easy chairs with sheepskins'],
  banquette: ['long cushioned bench against the wall', 'long cushioned benches against the wall'], shoe_bench: ['boot bench', 'boot benches'], cafe_set: ['café table with three chairs', 'café tables with three chairs each'], floor_cushion: ['pile of floor cushions', 'piles of floor cushions'],
  tea_table: ['trestle table with a tea urn and mugs', 'trestle tables with tea urns and mugs'], crate_shelf: ['set of shelves made from apple crates', 'sets of shelves made from apple crates'], lockers: ['oak unit of cubby holes with baskets and robes', 'oak units of cubby holes with baskets and robes'],
  lantern_set: ['group of three lanterns', 'groups of three lanterns'], wall_art: ['row of three framed botanical prints', 'rows of three framed botanical prints'], plant_pot: ['large house plant in a basket', 'large house plants in baskets'], blanket_basket: ['basket of blankets', 'baskets of blankets'],
  hooded_light: ['slim post with a small hooded lamp', 'slim posts with small hooded lamps'], welcome_board: ['folding chalkboard', 'folding chalkboards'], reserve_board: ['roofed notice board with a painted map', 'roofed notice boards with painted maps'], bunting: 'strings of bunting',
  volunteer_base: ['open-fronted timber tool store', 'open-fronted timber tool stores'], plant_stall: ['stepped stall of potted wildflowers', 'stepped stalls of potted wildflowers'], discovery_wall: ['timber display panel about wildlife', 'timber display panels about wildlife'],
  willow_arch: ['arch woven from willow', 'arches woven from willow'], woven_screen: ['screen woven from willow', 'screens woven from willow'], peg_rail: ['rail of forked branches for coats', 'rails of forked branches for coats'], dead_hedge: ['low barrier of cut branches stacked between stakes', 'low barriers of cut branches stacked between stakes'],
  bug_hotel: ['timber frame filled with logs, bricks and twigs for insects', 'timber frames filled with logs, bricks and twigs for insects'], slowworm_bank: ['low grassy mound of logs and rubble', 'low grassy mounds of logs and rubble'], hedgehog_home: ['low timber box covered with leaves and twigs', 'low timber boxes covered with leaves and twigs'],
  bird_box: ['bird box on a pole', 'bird boxes on poles'], bat_box: ['pair of bat boxes on a tall pole', 'pairs of bat boxes on tall poles'], trail_post: ['short oak post', 'short oak posts'],
  festoon: 'strings of warm festoon bulbs', festoon_bay: 'strings of warm festoon bulbs', wall_canvas: 'plain, undyed cotton canvas hung in four sheets that hide the back wall of the shed, with no writing on them', festoon_post: 'strings of tiny warm bulbs wound round the timber posts and front rail of the veranda like Christmas lights', festoon_rail: 'strings of tiny warm bulbs wound round the timber posts and front rail of the veranda like Christmas lights', lights: 'strings of warm festoon bulbs',
  deck: 'timber decking', boardwalk: 'a timber boardwalk', marker: null,
  earthwall: 'a planted wall of woven willow', willowchip: 'a woven willow wall', willowwall: 'a woven willow wall', hurdle: 'woven willow hurdles',
  hedgerow: 'a native hedge', bund: 'a planted earth bank', strawwall: 'a straw bale wall', logwall: 'a stacked log wall',
  gabion: 'a stone gabion wall', reclaimed: 'a wall of reclaimed boards', fence2: 'a timber fence', fence3: 'a timber fence', trickle: 'a water trough with a spout',
};

export function thingsIn(kinds, nameOf = k => k) {
  const n = new Map();
  kinds.forEach(k => { if (k.startsWith('person')) k = 'person'; const name = nameOf(k).split(',')[0], w = k in WORDS ? WORDS[k] : [name, name + 's']; if (!w) return;
    const key = Array.isArray(w) ? w[1] : w; const e = n.get(key) ?? {w, c: 0}; e.c++; n.set(key, e); });
  return [...n.values()].map(({w, c}) => Array.isArray(w) ? `${c} ${w[c > 1 ? 1 : 0]}` : w);
}

const LAMPS = 'Lamps and bulbs that are lit in the picture glow warmly and light what is near them';
const LIGHT = [   // up to this hour: what the light is like. The sky follows a spring equinox day (models/realism/daylight.js).
  [5.9, `before dawn, dark blue and dim. ${LAMPS}`],
  [7, 'sunrise, with low, warm sun raking across the ground, long shadows and a little ground mist'],
  [11.5, 'a fresh, bright morning. Low sun from one side, crisp shadows, cool blue shade and a slight haze between the trees'],
  [13, 'a clear midday. Hard sun, crisp shadows and cool blue shade'],
  [16.75, 'a bright afternoon. Low sun from one side, warm on what it hits, with long crisp shadows, deep cool shade under the roofs and a slight haze between the trees'],
  [17.6, 'golden hour, with very low, warm sun, long shadows, glowing edges and slight haze'],
  [18.6, `sunset, with an orange glow near the horizon and cool, dim ground. ${LAMPS}`],
  [19.2, `dusk, with a deep blue sky and little light left. ${LAMPS}`],
  [24, `night. ${LAMPS}, and the rest falls away into natural darkness with some camera noise`],
];
const PLACE = {
  current: 'a yard and timber shed on a nature reserve as it is today, before any project starts. There is no sauna here yet, so do not add one',
  phase1: 'a small pop-up sauna that has been set up for a few weekends in an old yard on a nature reserve',
  growth: 'a small community sauna run by one paid member of staff and built by volunteers, with saunas converted from horsebox trailers, and home-made and second-hand things, in an old yard on a nature reserve',
  phase2: 'a small, permanent community sauna and food yard in an old yard on a nature reserve',
};

// view: {height above the ground in metres, down: degrees below level, lens: full-frame focal length in mm}; kinds: what can be seen.
// The first result from Gemini (21 Dec 2026) kept the layout well but looked rendered: flat light, everything equally sharp, stiff people and
// uniform surfaces. So the prompt treats the picture as a guide to layout only, and asks for the things a real camera and a real place add.
export function writePrompt({phase, hours, ratio, view, kinds = [], things, shed, inside, cutaway}) {
  const drone = view.down > 75 || view.height > 6, has = re => kinds.some(k => re.test(k)), stoves = kinds.some(isSauna) || has(/^(hottub_wood|snug)$/);
  const shot = view.down > 75 ? 'taken by a drone looking straight down' : drone ? `taken by a drone about ${Math.round(view.height)} metres up`
    : inside ? 'taken indoors at eye level' : view.height > 2.6 ? 'taken from a slightly raised spot' : 'taken at eye level';
  return [
    `Create a real photograph, ${shot}. It shows ${PLACE[phase] ?? PLACE.phase1}. The site is in Bristol, England, beside woodland and scrub.`,
    'The first attached picture is only a rough 3D mock-up. Use it as a guide to layout and nothing else. Rebuild every surface, plant, object and person from scratch as they look in real life, so that no trace of a computer render is left. Do not just retouch it.',
    'If a second picture is attached, it is a real photo of this site. Copy its real materials, weathering, ground, plants and natural colours. Do not copy its layout, viewpoint, weather or people. If there is no second picture, ignore this paragraph.',
    `LAYOUT, keep exactly: the camera position, angle and framing, and the position, size, shape, main colour and number of all buildings, objects, paths and people. ${things.length ? `Easy to see in the mock-up: ${things.join(', ')}. ` : ''}Do not add, repeat, remove, move or resize anything. If something is small or unclear, leave it plain and in shadow.`,
    ...(shed ? ['The long, low building is a timber shed with a corrugated roof (any dark panels on it are solar panels) and an open timber veranda along one side. Keep its proportions, posts, doors and openings. Graffiti or a mural belongs only on outside walls that show it in the mock-up. Do not paint or hang anything new, inside or out.'] : []),
    ...(cutaway ? ['The shed roof and front wall have been lifted off on purpose to show the inside. Keep them off.'] : []),
    `CAMERA: an unedited documentary photo from a ${drone ? 'DJI Mavic 3 drone' : 'Canon EOS R6, handheld'}, ${view.lens} mm lens${drone ? '' : ', f/4'}. ${drone ? 'Slight haze softens the distance.' : 'Focus is on the middle of the scene; the nearest foreground and the far trees are slightly soft.'} Natural contrast, some bright highlights and some shadows close to black, fine grain, muted true colours. No HDR look, no glow, no even studio light, no over-sharpening.`,
    `LIGHT: ${LIGHT.find(([h]) => hours < h)[1]}. Shadows fall in the same direction as in the mock-up.`,
    'SURFACES: nothing is brand new, spotless or evenly coloured. Silvered and split timber with knots, stains and green algae; rust streaks and dents in metal; cracked, damp, patchy concrete; trodden, muddy, uneven ground with scattered leaves and small puddles. No texture repeats.',
    ...(has(/^person/) ? ['PEOPLE: ordinary people caught off guard, not models and not posing. Same places, seats and roughly the same clothes as in the mock-up, but relaxed and natural: leaning, talking, looking at each other, slouched, mid-step. Real faces, creased clothes, different ages and builds. Nobody looks at the camera.'] : []),
    ...(stoves || has(/firepit/) ? [`AIR: ${[stoves && 'thin wood smoke drifting from the stove pipes', has(/firepit/) && 'a small real fire with a little smoke in the fire pit'].filter(Boolean).join(', and ')}.`] : []),
    'SEASON: the green growing season. Trees, shrubs and bramble in full, dense leaf and long green grass, all tangled and irregular, in many different natural greens. Not neon, not a lawn, not a garden.',
    ...(drone ? ['Any plain, flat-coloured land around the edges is unfinished background. Show it as natural scrub and leafy woodland, with no buildings or roads added.'] : []),
    `No added text, logos, watermarks or borders. One image, ${ratio[0]}:${ratio[1]}, the same shape as the mock-up.`,
  ].join('\n\n');
}

/* ---- The picture ---- */
export function initPhoto({THREE, scene, camera, renderer, objects, LIB, day, focus, shed, heightAt, getPhase, isCutaway, insideShed, getLayout, hide, show, frame}) {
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
    // Only what is easy to see: naming a thing that is barely in view makes the AI put another one somewhere clearer
    for (let i = 0; i < px.length; i += 4) if (px[i + 2] === 165) { const id = px[i] + px[i + 1] * 256; if (id <= things.length) seen[id]++; }
    return {shed: seen[1] > 150, objects: objects.filter((o, i) => seen[i + 2] > 60)};
  }

  function take(wantPng) {
    const ratio = nearestRatio(camera.aspect), cam = shotCamera(ratio), wide = ratio[0] >= ratio[1];
    const w = wide ? LONG : Math.round(LONG * ratio[0] / ratio[1]), h = wide ? Math.round(LONG * ratio[1] / ratio[0]) : LONG;
    const size = renderer.getSize(new THREE.Vector2()), dpr = renderer.getPixelRatio(), canvas = renderer.domElement;
    let jpg, png, seen;
    clean(() => {
      seen = visibleIn(cam);
      try {
        renderer.setPixelRatio(1); renderer.setSize(w, h, false); day.frame(focus(), frame()); renderer.render(scene, cam);
        // toBlob copies the canvas before it returns, so the page can go back to its own size straight away
        const file = (type, q) => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('No picture')), type, q));
        jpg = file('image/jpeg', .93); if (wantPng) png = file('image/png');   // clipboards only take PNG
      } finally { renderer.setPixelRatio(dpr); renderer.setSize(size.x, size.y, false); }
    });
    renderer.render(scene, camera);
    const p = cam.position, down = -THREE.MathUtils.radToDeg(Math.asin(cam.getWorldDirection(new THREE.Vector3()).y));
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), lens = Math.round((wide ? 18 / (half * cam.aspect) : 18 / half));
    const kinds = seen.objects.map(o => o.userData.kind), prompt = writePrompt({kinds, phase: getPhase(), hours: day.hours, ratio, view: {height: p.y - heightAt(p.x, p.z), down, lens}, shed: seen.shed, inside: insideShed(), cutaway: seen.shed && isCutaway(),
      things: thingsIn(kinds, k => LIB[k]?.n.toLowerCase() ?? 'other object')});
    // The same view as numbers, for a render in Blender (gallery/gallery.js, tools/render/worker.py)
    const at = p.clone().addScaledVector(cam.getWorldDirection(new THREE.Vector3()), Math.max(1, p.distanceTo(focus()))), r3 = v => v.toArray().map(n => +n.toFixed(3));
    const ask = {v: 1, phase: getPhase(), hours: +day.hours.toFixed(2), ratio, camera: {from: r3(p), to: r3(at), fov: +cam.fov.toFixed(2)}, inside: insideShed(), cutaway: isCutaway(), layout: getLayout()};
    return {jpg, png, prompt, ask};
  }

  /* ---- The button and what comes after it ---- */
  document.body.insertAdjacentHTML('beforeend', `<dialog id="photo" aria-labelledby="phototitle">
 <div class="photohead"><h2 id="phototitle">Photo view</h2><button id="photoclose" class="ghost icon" aria-label="Close"><svg><use href="#i-x"/></svg></button></div>
 <img id="photoimg" alt="The clean picture of your current view">
 <p id="photosay" role="status"></p>
 <ol id="photosteps"></ol>
 <p class="photonote">AI pictures are artist's impressions. They can move or invent details, so say so whenever you share one.</p>
 <details><summary>See or change the prompt</summary><textarea id="phototext" spellcheck="false" aria-label="Prompt"></textarea></details>
 <div class="dlgrow"><button id="photosave">Save picture</button><button id="photocopyimg">Copy picture</button><button id="photocopy">Copy prompt</button><button id="photogo">Open Gemini</button></div>
</dialog>`);
  const GEMINI = 'https://gemini.google.com/app', PASTE = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Cmd + V' : 'Ctrl + V';
  const dlg = $('photo'), say = t => { $('photosay').textContent = t; }, steps = list => { $('photosteps').replaceChildren(...list.map(t => { const li = document.createElement('li'); li.textContent = t; return li; })); };
  const canCopyPicture = !!(navigator.clipboard?.write && window.ClipboardItem);
  // Phones hand the picture to the Gemini app through the share sheet
  const canShare = (() => { try { return matchMedia('(pointer: coarse)').matches && navigator.canShare({files: [new File(['x'], 'x.jpg', {type: 'image/jpeg'})], text: 'x'}); } catch (e) { return false; } })();
  let url = '', name = '', jpg = null, png = null, edited = false;
  const save = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
  // Some in-app browsers have no clipboard at all, so the asking itself can fail
  const tried = async ask => { try { await ask(); return true; } catch (e) { console.info('Could not copy', e); return false; } };
  const copyPrompt = () => tried(() => navigator.clipboard.writeText($('phototext').value));
  const copyPicture = withPrompt => tried(() => navigator.clipboard.write([new ClipboardItem({'image/png': png, ...(withPrompt ? {'text/plain': new Blob([$('phototext').value], {type: 'text/plain'})} : {})})]));
  const EXTRA = 'Best results: also add one real photo of the site, after this picture. Then send.';
  const BY_HAND = 'The prompt could not be copied. Select it below and copy it.', showPrompt = () => { dlg.querySelector('details').open = true; };
  // Without a picture on the clipboard or a share sheet: the picture as a file, the prompt to paste
  async function byFile(copied) {
    save(); const ok = await copied; if (!ok) showPrompt();
    say(ok ? 'The picture is in your downloads and the prompt is copied.' : 'The picture is in your downloads. ' + BY_HAND);
    steps(['Open Gemini and add the picture you just saved.', 'Paste the prompt.', EXTRA]);
  }
  const btn = $('photobtn'); let busy = false;
  btn.onclick = async () => {
    if (busy) return; busy = true;
    try {
      const shot = take(canCopyPicture && !canShare); png = shot.png;
      $('phototext').value = shot.prompt; edited = false; dlg.querySelector('details').open = false;
      // The copy starts first, while the browser still counts it as part of the tap
      const copied = png ? copyPicture(true) : copyPrompt(); jpg = await shot.jpg;
      if (url) URL.revokeObjectURL(url);
      const d = new Date(), two = n => String(n).padStart(2, '0');
      url = URL.createObjectURL(jpg); name = `SAMA-${{current: 'today', phase1: 'pop-up', growth: 'growth', phase2: 'vision'}[getPhase()]}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`;
      $('photoimg').src = url; $('photogo').textContent = canShare ? 'Send to Gemini' : 'Open Gemini'; $('photocopyimg').hidden = !png;
      if (canShare) {
        say(await copied ? 'Your picture is ready and the prompt is copied.' : 'Your picture is ready.');
        steps(['Press Send to Gemini and choose Gemini.', 'If the prompt is not in the box, hold your finger on it and paste.', EXTRA]);
      } else if (png && await copied) {
        say('The picture and prompt are both copied.');
        steps([`Press Open Gemini, click in its box and press ${PASTE}.`, 'If only one arrives, come back, copy the other with a button below and paste again.', EXTRA]);
      } else await byFile(png ? copyPrompt() : copied);
      dlg.dispatchEvent(new CustomEvent('kiva-shot', {detail: {ask: shot.ask, jpg}}));
      if (!dlg.open) dlg.showModal();
    } catch (e) { console.warn('Photo view did not work', e); btn.querySelector('span').textContent = 'Try again'; setTimeout(() => { btn.querySelector('span').textContent = 'Photo view'; }, 4000); }
    busy = false;
  };
  // Any change to the prompt goes along too, so copy again just before leaving
  $('phototext').oninput = () => { edited = true; };
  $('photogo').onclick = async () => {
    if (canShare) {
      await copyPrompt();
      try { await navigator.share({files: [new File([jpg], name, {type: 'image/jpeg'})], text: $('phototext').value}); }
      catch (e) { if (e.name !== 'AbortError') { console.info('Could not share', e); await byFile(copyPrompt()); } }
      return;
    }
    if (edited) { await (png ? copyPicture(true) : copyPrompt()); edited = false; }
    window.open(GEMINI, '_blank', 'noopener');
  };
  $('photosave').onclick = () => { save(); say('The picture is in your downloads.'); };
  $('photocopyimg').onclick = async () => say(await copyPicture(false) ? 'The picture is copied.' : 'The picture could not be copied. Press Save picture instead.');
  $('photocopy').onclick = async () => { const ok = await copyPrompt(); if (!ok) showPrompt(); say(ok ? 'The prompt is copied.' : BY_HAND); };
  $('photoclose').onclick = () => dlg.close();
  btn.hidden = false;
}
