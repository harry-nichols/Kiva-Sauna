// Everything you can do: a window with a picture and a few words for each feature, and what has been added lately. It opens from the menu (#everybtn)
// and from the last page of the user guide (guide.js), which only says what the site is for.
//
// To add a feature: a line in LIST, and a picture from tools/guide/pictures.cjs. When something new goes live, put it at the top of NEW and
// drop the oldest. Raise the ?v= for this file in index.html, and PICS when pictures change.
// The realistic pictures (Gallery) are left out on purpose: only Harry's account can ask for them.
(() => {
  const $ = id => document.getElementById(id), PICS = 7;

  // [picture, title, words, where to find it as [icon, name of the button]]. `alt` text is the title, as the words beside each picture describe it
  const LIST = [
    ['start', 'Getting around', [
      ['look', 'Move around the site', 'Drag to turn, and scroll or pinch to zoom. On a phone, slide the joystick to move over the site. <b>Walk</b> puts you at eye level: double-tap the ground to go there. <b>Top</b> looks straight down.', ['orbit', 'Orbit, Walk and Top']],
      ['phases', 'Step through the four phases', 'See the site as it is today, the four-weekend Pop-up, the Growth stage the community builds, and the long-term Vision.', ['layers', 'Phase 0 to Phase 3, at the top']],
      ['tour', 'Take a guided tour', 'Sit back while the camera glides from the car park to the saunas and explains each stop. Tap the picture to pause and look around.', ['tour', 'Tour']],
      ['spot', 'Look round a realistic picture', 'Press the gold ring on the ground by the barrel saunas and drag to look all the way round. The phase buttons then show the same spot today, and in each phase.', ['eye', 'The gold ring on the ground']],
      ['time', 'Change the time of day', 'Slide from early morning to night. The sun follows its real path, and the lights and fire come on at dusk.', ['sun', 'The clock']],
      ['sound', 'Hear the site', 'Listen to the road, birds, fire and people from wherever you are. Zoom in to get closer to them.', ['sound', 'Sound']]
    ]],
    ['plans', 'Plans and money', [
      ['plan', 'See how it gets built', 'What has to be done before each phase can open: a numbered list of projects for volunteers, Scouts and community groups, with hours, materials, costs and dates.', ['plan', 'Transformation plan']],
      ['finance', 'See what it could raise', 'What each phase could make for Avon Wildlife Trust, and what it costs to run. Move the sliders to try other numbers. All figures are estimates.', ['money', 'Finances']]
    ]],
    ['layers', 'Look closer', [
      ['inside', 'Look inside the buildings', 'Lift the roof and front wall to see the changing areas, seating and tea bar.', ['layers', 'Layers, then Look inside']],
      ['labels', 'Find out what things are', 'Zoom in, then point at a white dot, or tap it on a phone, to see its name. <b>Every label at once</b> is handy for presenting.', ['layers', 'Layers, then Labels']],
      ['noise', 'Check the road noise', 'A colour map of how loud the Portway is across the site, and what different walls and banks would change.', ['layers', 'Layers, then Road noise']],
      ['wildlife', 'Protect the wildlife', 'Where the ground matters most to wildlife, and where building should stop.', ['layers', 'Layers, then Wildlife']]
    ]],
    ['change', 'Try your own ideas', [
      ['add', 'Add something', 'Pick from saunas, seating, lighting, plants and more, all at real size.', ['plus', 'Add']],
      ['move', 'Move, turn or copy it', 'Tap any object to select it, then drag the arrows. Your changes stay on this device, so you can’t break the site for anyone else.', ['move', 'Tap an object']],
      ['features', 'Switch things on and off', 'Everything each phase adds, in one list. Switch something off and it leaves the site, and the costs change to match.', ['list', 'Features']],
      ['photo', 'Take a clean picture', 'Saves what you see without the buttons, with a ready-made prompt that asks Google’s Gemini to turn it into a realistic photo.', ['photo', 'Photo view']]
    ]]
  ];
  // [picture, title, words, date]
  const NEW = [
    ['stick', 'A joystick on phones', 'Slide it with your thumb to move over the site, or to walk in Walk view. One finger on the picture turns, and two zoom.', '24 December'],
    ['spot', 'Realistic 360° pictures', 'Stand by the barrel saunas, look all the way round, and compare the site today with each phase.', '23 December'],
    ['plan', 'Transformation plan', 'The work from today to the Vision, as a simple list of projects in order.', '22 December'],
    ['growth', 'Phase 2, Growth', 'A new stage between the Pop-up and the Vision, built over the summer with donated and second-hand things.', '22 December'],
    ['popup', 'A simpler Pop-up', 'Back to basics: a bucket shower with a pull cord, a stack of logs, string lights, and saunas that face the path.', '22 December'],
    ['features', 'Features list', 'Switch any part of a phase on or off and see what it does to the costs.', '22 December']
  ];
  const ALSO = 'Also new: guided tours of the Pop-up, Growth and the Vision, existing trees and shrubs shown where they really stand, with a warning if you place something on them (colour the ground from Layers), a page on who is behind this and why (in the menu, top left), a map of Bristol that shows where the site is (also in the menu), the Sound button, the Wildlife map, a simpler Finances panel with a cashflow chart, and tidier buttons on phones and computers.';

  // Lazy, so nothing downloads on visits where the guide stays shut
  const pic = name => `<img src="guide/pics/${name}.webp?v=${PICS}" alt="" width="860" height="538" loading="lazy" decoding="async">`;
  const card = ([p, title, words, [icon, where]]) => `<li>${pic(p)}<h4>${title}</h4><p>${words}</p><p class="everywhere"><svg aria-hidden="true"><use href="#i-${icon}"/></svg>${where}</p></li>`;
  document.body.insertAdjacentHTML('beforeend', `<dialog id="every" aria-labelledby="everyT">
 <div class="everyhead"><h2 id="everyT">Everything you can do</h2>
  <nav aria-label="Parts of the list">${[...LIST.map(g => [g[0], g[1]]), ['new', 'Recently added']].map(([k, n]) => `<button data-to="${k}">${n}</button>`).join('')}</nav>
  <button id="everyx" class="ghost icon" aria-label="Close"><svg><use href="#i-x"/></svg></button></div>
 <div id="everybody" tabindex="-1">
  ${LIST.map(([k, n, cards]) => `<section id="every-${k}"><h3>${n}</h3><ul>${cards.map(card).join('')}</ul></section>`).join('')}
  <section id="every-new"><h3>Recently added</h3><ul>${NEW.map(([p, t, w, d]) => `<li>${pic(p)}<h4>${t}</h4><p>${w}</p><p class="everywhere"><time>${d}</time></p></li>`).join('')}</ul><p>${ALSO}</p></section>
 </div>
</dialog>`);

  const dlg = $('every'), body = $('everybody'), tabs = [...dlg.querySelectorAll('[data-to]')], parts = tabs.map(b => $('every-' + b.dataset.to));
  $('everybtn').onclick = () => { $('menu').hidePopover(); dlg.showModal(); body.scrollTop = 0; mark(); body.focus({preventScroll: true}); };
  // Light up the part being read
  let going = 0;
  function mark() {
    if (performance.now() < going) return;
    const end = body.scrollTop + body.clientHeight >= body.scrollHeight - 4, top = body.getBoundingClientRect().top + 90;
    const now = end ? parts.length - 1 : parts.findLastIndex(s => s.getBoundingClientRect().top <= top);
    light(tabs[now]);
  }
  function light(tab) {
    tabs.forEach(b => { b.classList.toggle('on', b === tab); if (b === tab) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const row = tab?.parentElement; if (row) row.scrollTo({left: tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2});
  }
  body.addEventListener('scroll', mark, {passive: true});
  tabs.forEach((b, i) => { b.onclick = () => {
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches; going = performance.now() + (still ? 100 : 700); light(b);
    parts[i].scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'start'});
  }; });

  $('everyx').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   // the dimmed area around it
  dlg.addEventListener('keydown', e => e.stopPropagation());   // keys here must not walk the camera about
})();
