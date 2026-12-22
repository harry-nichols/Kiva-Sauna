// Interface behaviour only: the library panel, its search, the menu and the hint.
// The 3D scene, phases, saving and the map are handled by the script in index.html.
(() => {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const narrow = () => matchMedia('(max-width:720px)').matches;
  const lib = $('lib'), q = $('libq');

  // Library: a panel on wide screens, a bottom sheet on phones
  // Categories: the scene script adds one flat run of buttons; group them into collapsible sections
  const CATS = [
    ['Sauna & bathing', ['trailer', 'barrel', 'barrel_sauna', 'plunge', 'plunge_round', 'hottub', 'hottub_wood', 'bucket_shower', 'shower', 'shower_hot', 'steps', 'firepit'], /sauna|plunge|tub|shower|bath|fire/i],
    ['Decking & paths', ['deck', 'boardwalk', 'rug'], /deck|boardwalk|path|rug|mat/i],
    ['Seating', ['bench', 'log_bench', 'log_seat', 'chair', 'table', 'lowtable', 'beanbag', 'reserve_log'], /bench|chair|table|seat|bean|stool|lounger/i],
    ['Indoors & cosy', ['pallet_sofa', 'armchair', 'floor_cushion', 'floor_lamp', 'lantern_set', 'tea_table', 'robe_rail', 'crate_shelf', 'plant_pot', 'welcome_board', 'rug_kilim', 'rug_berber', 'bunting', 'shoe_bench', 'blanket_basket', 'mirror_stand', 'banquette', 'long_table', 'stool', 'tea_bar', 'bookcase', 'pendant_lamp', 'hanging_plant', 'lockers', 'wall_art', 'checkin_desk', 'changing_canvas', 'changing_area'], /cushion|sofa|lamp|lantern|cosy/i],
    ['Lighting & signs', ['lights', 'festoon', 'festoon_bay', 'festoon_post', 'festoon_rail', 'sign', 'wall_sign', 'signpost', 'infoboard', 'hooded_light', 'reserve_board', 'discovery_wall', 'trail_post'], /light|festoon|lamp|sign|board/i],
    ['Structures', ['changing', 'changing3', 'woodstore', 'log_stack', 'wall_canvas', 'snug', 'eco_stall_coffee', 'eco_stall_taco', 'compost_loo', 'willow_arch', 'woven_screen', 'peg_rail', 'viewing_screen', 'volunteer_base', 'plant_stall'], /hut|booth|store|shed|shelter|fence|screen|gate/i],
    ['Noise screens', ['fence2', 'fence3', 'reclaimed', 'logwall', 'earthwall', 'earthcurve', 'willowchip', 'willowwall', 'gabion', 'strawwall', 'bund', 'hurdle', 'hedgerow', 'trickle'], /noise|gabion/i],
    ['Vehicles', ['car', 'van'], /car|van|bike|bus|truck/i],
    ['Nature', ['planter', 'tree', 'wild_meadow', 'wild_sedge', 'wild_dogwood', 'wild_bush', 'wild_hazel', 'habitat_pile', 'bug_hotel', 'dead_hedge', 'hedgehog_home', 'bird_box', 'bat_box', 'slowworm_bank'], /tree|plant|shrub|hedge|grass|log/i],
    ['Scale & zones', ['person', 'marker'], /person|marker|zone/i]
  ];
  const sections = new Map();
  const sectionFor = b => {
    const k = b.dataset.k, name = b.firstChild ? b.firstChild.textContent : '';
    const cat = (CATS.find(c => c[1].includes(k)) || CATS.find(c => c[2].test(name)) || ['Other'])[0];
    if (!sections.has(cat)) {
      const d = document.createElement('details'), s = document.createElement('summary');
      const label = document.createElement('span'), n = document.createElement('i');
      label.textContent = cat; s.append(label, n); d.append(s); d.className = 'cat'; d.dataset.cat = cat;
      sections.set(cat, d);
    }
    return sections.get(cat);
  };
  const group = () => {
    const loose = [...lib.children].filter(el => el.matches('button[data-k]'));
    if (!loose.length) return;
    loose.forEach(b => sectionFor(b).append(b));
    const order = [...CATS.map(c => c[0]), 'Other'], end = lib.querySelector(':scope > label');
    order.forEach(c => { const d = sections.get(c); if (d) lib.insertBefore(d, end); });
    filter();
  };
  new MutationObserver(group).observe(lib, { childList: true });

  const filter = () => {
    const t = q.value.trim().toLowerCase();
    let shown = 0;
    lib.querySelectorAll('button[data-k]').forEach(b => {
      const hit = !t || b.textContent.toLowerCase().includes(t);
      b.style.display = hit ? '' : 'none';
      b.dataset.hit = hit ? '1' : '';
      if (hit) shown++;
    });
    sections.forEach(d => {
      const n = d.querySelectorAll('button[data-hit="1"]').length;
      d.querySelector('summary i').textContent = n;
      d.style.display = n ? '' : 'none';
      // Searching opens the sections that match; clearing the search folds them away again
      if (t) { if (!('was' in d.dataset)) d.dataset.was = d.open ? '1' : ''; d.open = true; }
      else if ('was' in d.dataset) { d.open = d.dataset.was === '1'; delete d.dataset.was; }
    });
    $('libnone').hidden = shown > 0;
  };
  group();
  const setLib = open => {
    body.classList.toggle('lib-open', open);
    $('libtoggle').setAttribute('aria-expanded', open);
    lib.inert = !open;
    if (open && !narrow()) q.focus();
    if (!open && q.value) { q.value = ''; filter(); }
    if (!open) sections.forEach(d => { d.open = false; });
  };
  setLib(false);
  $('libtoggle').addEventListener('click', () => setLib(!body.classList.contains('lib-open')));
  $('libclose').addEventListener('click', () => setLib(false));
  $('scrim').addEventListener('click', () => setLib(false));
  q.addEventListener('input', filter);
  // On a phone, get out of the way once something has been added
  lib.addEventListener('click', e => { if (e.target.closest('button[data-k]') && narrow()) setLib(false); });
  lib.addEventListener('change', e => { if (e.target.id === 'glb' && narrow()) setLib(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('lib-open')) setLib(false); });
  // Swipe the sheet down to close it
  let y0 = null;
  const head = lib.querySelector('.libhead');
  head.addEventListener('pointerdown', e => { if (narrow() && !e.target.closest('input,button')) y0 = e.clientY; });
  head.addEventListener('pointermove', e => { if (y0 !== null && e.clientY - y0 > 50) { y0 = null; setLib(false); } });
  addEventListener('pointerup', () => { y0 = null; });

  // Menu
  const menu = $('menu');
  menu.addEventListener('click', e => { if (e.target.closest('button') && menu.hidePopover) menu.hidePopover(); });

  // Tell screen readers which toggles are on (the scene script only switches the "on" class)
  const toggles = document.querySelectorAll('.seg button, #layers button');
  const sync = b => b.setAttribute('aria-pressed', b.classList.contains('on'));
  toggles.forEach(b => { sync(b); new MutationObserver(() => sync(b)).observe(b, { attributes: true, attributeFilter: ['class'] }); });

  // The hint fades once the scene has been touched, or after a few seconds
  const hide = () => $('note').classList.add('gone');
  setTimeout(hide, 14000);
  $('view').addEventListener('pointerdown', hide, { once: true });

  // Layers: the switches stay open so several can be tried, but step aside for the two that open a panel of their own
  const layers = $('layers'), shows = ['inside', 'noisebtn', 'wildbtn'].map($);
  layers.addEventListener('click', e => { const b = e.target.closest('#noisebtn, #wildbtn'); if (b && e.isTrusted) layers.hidePopover(); });
  const busy = () => $('layersbtn').classList.toggle('busy', shows.some(b => b.classList.contains('on')));
  shows.forEach(b => new MutationObserver(busy).observe(b, { attributes: true, attributeFilter: ['class'] }));
  // Layers and Time open over their own buttons
  [['layers', 'layersbtn'], ['time', 'timebtn']].forEach(([p, b]) => $(p).addEventListener('beforetoggle', () => { const r = $(b).getBoundingClientRect(); $(p).style.setProperty('--at', r.left + r.width / 2 + 'px'); }));

  // Phones: Tour, Photo view and the rest of that group go at the top of the menu, and Reset view under the phases
  const phone = matchMedia('(max-width:720px)'), quick = $('quick');
  const arrange = () => {
    if (phone.matches) { menu.prepend(quick); $('plans').append($('resetview')); }
    else { $('build').before(quick); $('dock').append($('resetview')); }
    quick.classList.toggle('glass', !phone.matches); $('resetview').classList.toggle('glass', phone.matches);
  };
  phone.addEventListener('change', arrange); arrange();

  // Where the panels of the left column start: just below its last button
  const measure = () => { if (!phone.matches) document.documentElement.style.setProperty('--buildtop', $('build').getBoundingClientRect().bottom + 10 + 'px'); };
  new ResizeObserver(measure).observe($('build')); addEventListener('resize', measure); measure();

  // Reset view: wakes once the camera has left the starting view, and goes back in one tap
  const reset = $('resetview'); let home = null;
  setInterval(() => {
    const k = window.kivaDebug; if (!k) return;
    home ||= { p: k.camera.position.clone(), t: k.orbit.target.clone() };
    reset.disabled = k.camera.position.distanceTo(home.p) < 3 && k.orbit.target.distanceTo(home.t) < 2;
  }, 250);
  reset.addEventListener('click', () => { $('orbit').click(); reset.disabled = true; });
})();
