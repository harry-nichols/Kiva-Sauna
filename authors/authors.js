// The authors page: who is behind the project and, briefly, why. Opened from the menu (#authorsbtn).
// It is also the first thing a visitor sees, once per browser, before the map can be seen. Closing it leads on to the user guide if that is still to be shown (guide/guide.js).
// Everything on it is here at the top. Take hidden data (place, camera) out of any new photo first: this site is public.
(() => {
  // w and h are the photo's real size, so the page doesn't jump as it loads. Raise ?v= if it changes
  const PHOTO = {src: 'authors/authors.jpg?v=1', w: 1200, h: 1328, alt: 'Harry and Emily smiling in waterproofs on a misty hillside path'};
  const NAMES = 'Harry and Emily';
  const WHAT = 'This is a 3D model of a sauna we’d like to open at an old shed on an Avon Wildlife Trust nature reserve in Bristol. It is a proposal, and nothing is agreed yet.';
  // Harry's own words: change them only when Harry asks
  const WHY = [
    'We want to do two things for Avon Wildlife Trust: raise money for their work, and bring more people out to the wild places they look after.',
    'SAMA means stillness, and for four weekends in April 2027, we’re bringing a small pop-up sauna to Bennett’s Patch beside the Portway. It’s a chance to breathe new life into an overlooked corner of Bristol and gather a community around it.'
  ];

  const $ = id => document.getElementById(id), KEY = 'sauna-site-authors-v1';
  const seen = key => { try { return !!localStorage.getItem(key); } catch (e) { return false; } };
  document.body.insertAdjacentHTML('beforeend', `<dialog id="authors" aria-labelledby="authorsT">
 <button id="authorsx" class="icon" aria-label="Close" autofocus><svg><use href="#i-x"/></svg></button>
 <div id="authorspic"></div>
 <div id="authorswords" tabindex="-1">
  <p id="authorswhat">${WHAT}</p>
  <h2 id="authorsT">Why we started this</h2>
  ${WHY.map(p => `<p>${p}</p>`).join('')}
  <p id="authorsnames">${NAMES}</p>
  <div id="authorsfoot"><button id="authorsgo"></button></div>
 </div>
</dialog>`);

  const dlg = $('authors');
  function open(first) {
    dlg.classList.toggle('first', first);
    // The photo is only downloaded when someone asks for the page
    if (!$('authorspic').firstChild) $('authorspic').append(Object.assign(new Image(PHOTO.w, PHOTO.h), {alt: PHOTO.alt, src: PHOTO.src}));
    dlg.showModal(); if (first) $('authorswords').focus(); dlg.scrollTop = 0;
  }
  $('authorsbtn').onclick = () => { $('menu').hidePopover(); open(false); };
  $('authorsx').onclick = $('authorsgo').onclick = () => dlg.close();
  dlg.addEventListener('close', () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} });
  dlg.addEventListener('click', e => { if (e.target === dlg && !dlg.classList.contains('first')) dlg.close(); });   // the dimmed area around it
  dlg.addEventListener('keydown', e => e.stopPropagation());   // keys here must not walk the camera about

  // Not for scripts that test the site or take its pictures, or when the address asks for the guide
  if (!seen(KEY) && !navigator.webdriver && !new URLSearchParams(location.search).has('guide')) {
    $('authorsgo').textContent = seen('sauna-site-guide-v1') ? 'Explore the site' : 'Next: how to use this site';
    open(true);
  }
})();
