// Where the site is: a large flat map of Bristol and around with the site marked, and its names, postcode and coordinates. Opened from the menu (#wherebtn).
// The map is OpenFreeMap (free, no key), drawn by MapLibre; neither is downloaded until the window is opened. Both credits on the map must stay.
// If the map can't load, the details beside it still show.
(() => {
  const $ = id => document.getElementById(id);
  // The shed is SITE_LL in index.html; the way in is gate_portway in models/site/layout.json. Both checked against the British National Grid.
  const SHED = [-2.647514, 51.475169], GATE = [-2.648478, 51.475097], GRID = 'ST 55125 75333';
  // The postcode is the one Avon Wildlife Trust gives for the reserve (avonwildlifetrust.org.uk/node/378). Its houses are about 270 m north-east of the shed.
  const POSTCODE = 'BS9 1RQ';
  const PLACES = [
    ['Sea Mills station', [-2.6500, 51.4799]],
    ['Clifton Suspension Bridge', [-2.6279, 51.4549]],
    ['Bristol Temple Meads station', [-2.5806, 51.4491]]
  ];
  const AROUND = [[-2.80, 51.385], [-2.43, 51.555]];   // Portishead and Avonmouth to Keynsham and Yate
  const LIB = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.', STYLES = 'https://tiles.openfreemap.org/styles/';
  const HASH = {js: 'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF', css: 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK'};

  const say = ([lng, lat]) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  const km = ([a, b], [c, d]) => {
    const r = Math.PI / 180, h = Math.sin((d - b) * r / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin((c - a) * r / 2) ** 2;
    return (12742 * Math.asin(Math.sqrt(h))).toFixed(1);
  };
  const copy = (text, what) => `<button class="wherecopy" data-copy="${text}" aria-label="Copy ${what}">Copy</button>`;

  document.body.insertAdjacentHTML('beforeend', `<dialog id="where" aria-labelledby="whereT">
 <div id="wheremap"><p id="wheremsg" role="status">Loading the map…</p></div>
 <div id="wherezoom" class="glass" role="group" aria-label="How much to show"><button data-w="around" class="on" aria-pressed="true">Bristol</button><button data-w="near" aria-pressed="false">Close up</button></div>
 <button id="wherex" class="icon" aria-label="Close" autofocus><svg><use href="#i-x"/></svg></button>
 <div id="whereinfo">
  <h2 id="whereT">Where the site is</h2>
  <p>The old timber shed at Bennett’s Patch and White’s Paddock, an Avon Wildlife Trust nature reserve beside the Portway and the River Avon.</p>
  <dl>
   <div><dt>Address</dt><dd>Bennett’s Patch and White’s Paddock, Portway (A4), Bristol</dd></div>
   <div><dt>Postcode</dt><dd>${POSTCODE}<small>Covers homes about 270 m from the shed, so use the coordinates to find the gate</small></dd>${copy(POSTCODE, 'the postcode')}</div>
   <div><dt>Shed</dt><dd>${say(SHED)}</dd>${copy(say(SHED), 'the shed’s coordinates')}</div>
   <div><dt>Gate on the Portway</dt><dd>${say(GATE)}</dd>${copy(say(GATE), 'the gate’s coordinates')}</div>
   <div><dt>OS grid reference</dt><dd>${GRID}</dd>${copy(GRID, 'the grid reference')}</div>
  </dl>
  <h3>In a straight line from the shed</h3>
  <ul>${PLACES.map(([n, at]) => `<li>${n}<b>${km(SHED, at)} km</b></li>`).join('')}</ul>
  <a id="wherego" href="https://www.google.com/maps/dir/?api=1&destination=${GATE[1]},${GATE[0]}" target="_blank" rel="noopener">Directions to the gate</a>
 </div>
</dialog>`);

  const dlg = $('where'), box = $('wheremap'), msg = $('wheremsg'), views = [...document.querySelectorAll('#wherezoom button')];
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  let map = null, opened = 0, lib = null;

  function load() {
    return lib ??= new Promise((ok, no) => {
      const css = Object.assign(document.createElement('link'), {rel: 'stylesheet', href: LIB + 'css', integrity: HASH.css, crossOrigin: 'anonymous'});
      const js = Object.assign(document.createElement('script'), {src: LIB + 'js', integrity: HASH.js, crossOrigin: 'anonymous', onload: ok, onerror: no});
      css.onerror = no; document.head.append(css, js);
    }).catch(e => { lib = null; throw e; });
  }

  function mark(at, words, cls, anchor = 'left') {
    const el = document.createElement('div'); el.className = 'wheremark ' + cls;
    el.append(document.createElement('i'), Object.assign(document.createElement('span'), {textContent: words}));
    // The dot, not the words, sits on the spot
    return new maplibregl.Marker({element: el, anchor, offset: [anchor === 'left' ? -7 : 7, 0]}).setLngLat(at).addTo(map);
  }

  function view(w, jump) {
    views.forEach(b => { b.classList.toggle('on', b.dataset.w === w); b.setAttribute('aria-pressed', b.dataset.w === w); });
    if (!map) return;
    const quick = jump || still();
    if (w === 'near') map[quick ? 'jumpTo' : 'flyTo']({center: SHED, zoom: 15.6});
    else map.fitBounds(AROUND, {padding: 10, animate: !quick});
  }

  const failed = () => { msg.textContent = 'The map didn’t load. Check your connection, then close this and open it again.'; msg.hidden = false; };

  async function open() {
    const turn = ++opened;
    dlg.showModal(); $('whereinfo').scrollTop = 0; msg.textContent = 'Loading the map…'; msg.hidden = false; view('around');
    try {
      await load();
      if (turn !== opened || !dlg.open) return;
      const dark = getComputedStyle(dlg).colorScheme === 'dark' || document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches;
      map = new maplibregl.Map({container: box, style: STYLES + (dark ? 'dark' : 'positron'), bounds: AROUND, fitBoundsOptions: {padding: 10},
        minZoom: 7, maxZoom: 18, dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: {compact: false}});
      map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
      map.addControl(new maplibregl.NavigationControl({showCompass: false}), 'bottom-right');
      map.addControl(new maplibregl.ScaleControl({maxWidth: 110}), 'bottom-left');
      const near = () => box.classList.toggle('near', map.getZoom() > 14);
      map.on('zoom', near); near();
      map.once('load', () => { msg.hidden = true; });
      map.on('error', e => { if (map && !map.isStyleLoaded() && msg.hidden === false) failed(); console.warn('Where map', e.error); });
      PLACES.forEach(([n, at]) => mark(at, n.replace(/ station$/, ''), 'place'));
      mark(GATE, 'Gate on the Portway', 'gate', 'right');
      mark(SHED, 'Sama sauna site', 'site');
    } catch (e) { console.warn('Where map', e); if (turn === opened) failed(); }
  }

  $('wherebtn').onclick = () => { $('menu').hidePopover(); open(); };
  $('wherex').onclick = () => dlg.close();
  views.forEach(b => { b.onclick = () => view(b.dataset.w); });
  dlg.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch (err) { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 1600);
  });
  dlg.addEventListener('keydown', e => e.stopPropagation());   // keys here must not walk the camera about
  dlg.addEventListener('close', () => { opened++; map?.remove(); map = null; });   // hands the graphics card back to the 3D scene
})();
