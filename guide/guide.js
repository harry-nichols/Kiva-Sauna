// The user guide: three pages to click through that say what this site is for. It opens by itself the first time someone visits (once per browser), before the
// map can be seen but after the authors page (authors/authors.js). After that it is behind the User guide button (#guidebtn). ?guide in the address opens it for anyone.
// Keep it short: each feature has its place in the full list (everything.js), and the tours take people to every spot.
// The pictures come from tools/guide/pictures.cjs. Raise PICS when they change, and the ?v= for this file in index.html.
(() => {
  const $ = id => document.getElementById(id), KEY = 'sauna-site-guide-v1', PICS = 7;

  // [picture, what it shows, title, paragraphs]
  const PAGES = [
    ['hero', 'The Vision seen from above: a timber shed with a veranda, barrel saunas and a fire pit among trees', 'Welcome to SAMA', [
      'This is a 3D model of how an Avon Wildlife Trust timber shed in Bristol could become a community sauna. It’s a proposal, and nothing is agreed yet.',
      'The buttons at the top step through four phases: the site <b>today</b>, a four-weekend <b>Pop-up</b>, the <b>Growth</b> stage the community builds, and the long-term <b>Vision</b>.'
    ]],
    ['spot', 'One realistic picture in two halves: the empty bank today, and the barrel saunas planned there in the Vision', 'Have a look around', [
      'Drag to turn and zoom in to get closer, or press <b>Tour</b> and be shown round.',
      'Press the <b>gold ring</b> on the ground by the barrel saunas for a realistic 360° picture. Then switch phases to see the same spot now and in the future.'
    ]],
    ['finance', 'The Finances panel open beside the model', 'See how it could work', [
      '<b>Transformation plan</b> shows the work to be done and who could help. <b>Finances</b> shows what it could raise for the Trust. All figures are estimates.',
      'You can also add, move and remove things to try your own ideas. Your changes stay on this device.'
    ]]
  ];

  document.body.insertAdjacentHTML('beforeend', `<dialog id="guide" aria-label="User guide">
 <button id="guidex" class="icon" aria-label="Close the guide"><svg><use href="#i-x"/></svg></button>
 <div id="guidepages">${PAGES.map(([p, alt, title, words]) => `<section data-pic="${p}"><img src="guide/pics/${p}.webp?v=${PICS}" alt="${alt}" width="1200" height="750" loading="lazy" decoding="async">
  <div><h2 tabindex="-1">${title}</h2>${words.map(w => `<p>${w}</p>`).join('')}</div></section>`).join('')}</div>
 <div id="guidefoot"><button id="guideback" class="ghost">Back</button><button id="guideall" class="ghost">Everything you can do</button>
  <p id="guidedots" role="img">${PAGES.map(() => '<i></i>').join('')}</p>
  <button id="guidetour"><svg><use href="#i-tour"/></svg>Take a tour</button><button id="guidego"></button></div>
</dialog>`);

  const dlg = $('guide'), pages = [...dlg.querySelectorAll('section')], dots = [...$('guidedots').children], tour = $('tourbtn'), LAST = pages.length - 1;
  const seen = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  let at = 0;
  function show(n, focus) {
    at = Math.max(0, Math.min(LAST, n));
    pages.forEach((p, i) => { p.classList.toggle('on', i === at); p.inert = i !== at; });
    dots.forEach((d, i) => d.classList.toggle('on', i === at)); $('guidedots').ariaLabel = `Page ${at + 1} of ${LAST + 1}`;
    $('guideback').hidden = !at; $('guideall').hidden = at < LAST;
    $('guidetour').hidden = at < LAST || tour.hidden;   // the tour loads after the scene does
    $('guidefoot').classList.toggle('last', at === LAST); $('guidego').textContent = at < LAST ? 'Next' : 'Explore the site';
    $('guidepages').scrollTop = 0;
    if (focus) pages[at].querySelector('h2').focus({preventScroll: true});   // so a screen reader reads the new page
  }
  function open(first) { dlg.classList.toggle('first', !!first); dlg.showModal(); show(0, true); }

  $('guidebtn').onclick = () => open();
  $('guidex').onclick = () => dlg.close();
  $('guideback').onclick = () => show(at - 1, true);
  $('guidego').onclick = () => { if (at < LAST) show(at + 1, true); else dlg.close(); };
  $('guidetour').onclick = () => { dlg.close(); $('tourpick').showPopover(); };
  $('guideall').onclick = () => { dlg.close(); $('everybtn').click(); };
  new MutationObserver(() => show(at)).observe(tour, {attributes: true, attributeFilter: ['hidden']});
  dlg.addEventListener('close', () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} });
  dlg.addEventListener('keydown', e => {
    e.stopPropagation();   // keys here must not walk the camera about
    if (e.key === 'ArrowRight') show(at + 1, true); else if (e.key === 'ArrowLeft') show(at - 1, true);
  });
  // A sideways swipe turns the page
  let from = null;
  dlg.addEventListener('touchstart', e => { from = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true});
  dlg.addEventListener('touchend', e => {
    if (!from) return;
    const x = e.changedTouches[0].clientX - from[0], y = e.changedTouches[0].clientY - from[1]; from = null;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) show(at - Math.sign(x), true);
  }, {passive: true});

  // Scripts that test the site or take its pictures would find the guide in their way, so it only opens for them when asked
  if (new URLSearchParams(location.search).has('guide') || !seen() && !navigator.webdriver) {
    const before = $('authors');   // the authors page comes first, when it is showing
    if (before?.open) before.addEventListener('close', () => open(true), {once: true}); else open(!seen());
  }
})();
