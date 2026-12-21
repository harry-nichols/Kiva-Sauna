// Interface behaviour only: the library panel, its search, the menu and the hint.
// The 3D scene, phases, saving and the map are handled by the script in index.html.
(() => {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const narrow = () => matchMedia('(max-width:720px)').matches;
  const lib = $('lib'), q = $('libq');

  // Library: a panel on wide screens, a bottom sheet on phones
  const filter = () => {
    const t = q.value.trim().toLowerCase();
    let shown = 0;
    lib.querySelectorAll('button[data-k]').forEach(b => {
      const hit = !t || b.textContent.toLowerCase().includes(t);
      b.hidden = !hit;
      b.style.display = hit ? '' : 'none';
      if (hit) shown++;
    });
    $('libnone').hidden = shown > 0;
  };
  const setLib = open => {
    body.classList.toggle('lib-open', open);
    $('libtoggle').setAttribute('aria-expanded', open);
    lib.inert = !open;
    if (open && !narrow()) q.focus();
    if (!open && q.value) { q.value = ''; filter(); }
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
  $('mapset').addEventListener('click', () => {
    let v = ''; try { v = localStorage.getItem('sauna.cesiumToken') || ''; } catch (e) {}
    $('tok').value = v; $('mapmsg').textContent = ''; $('mapdlg').showModal();
  });

  // Tell screen readers which toggles are on (the scene script only switches the "on" class)
  const toggles = document.querySelectorAll('.seg button, #mapbtn, #inside');
  const sync = b => b.setAttribute('aria-pressed', b.classList.contains('on'));
  toggles.forEach(b => { sync(b); new MutationObserver(() => sync(b)).observe(b, { attributes: true, attributeFilter: ['class'] }); });

  // The hint fades once the scene has been touched, or after a few seconds
  const hide = () => $('note').classList.add('gone');
  setTimeout(hide, 14000);
  $('view').addEventListener('pointerdown', hide, { once: true });
})();
