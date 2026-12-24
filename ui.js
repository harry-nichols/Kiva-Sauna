// The buttons and menus that are there before the 3D scene: the menu, the hint, Layers and Time, where buttons stand on a phone, and Reset view.
// The panels are in panels.js. The scene, phases, saving and the map are handled by the script in index.html.
(() => {
  const $ = id => document.getElementById(id);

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
  const layers = $('layers'), shows = ['inside', 'noisebtn', 'wildbtn', 'growbtn'].map($);
  layers.addEventListener('click', e => { const b = e.target.closest('#noisebtn, #wildbtn'); if (b && e.isTrusted) layers.hidePopover(); });
  const busy = () => $('layersbtn').classList.toggle('busy', shows.some(b => b.classList.contains('on')));
  shows.forEach(b => new MutationObserver(busy).observe(b, { attributes: true, attributeFilter: ['class'] }));
  // Layers and Time open over their own buttons
  [['layers', 'layersbtn'], ['time', 'timebtn']].forEach(([p, b]) => $(p).addEventListener('beforetoggle', () => { const r = $(b).getBoundingClientRect(); $(p).style.setProperty('--at', r.left + r.width / 2 + 'px'); }));

  // Phones: Tour, Photo view and the rest of that group go at the top of the menu, and Reset view under the phases
  const phone = matchMedia('(max-width:720px), (max-height:500px)'), quick = $('quick');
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
