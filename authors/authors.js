// The authors page: who is behind the project and, briefly, why. Opened from the menu (#authorsbtn).
// Everything on it is here at the top. Take hidden data (place, camera) out of any new photo first: this site is public.
(() => {
  // w and h are the photo's real size, so the page doesn't jump as it loads. Raise ?v= if it changes
  const PHOTO = {src: 'authors/authors.jpg?v=1', w: 1200, h: 1328, alt: 'Harry and Emily smiling in waterproofs on a misty hillside path'};
  const NAMES = 'Harry and Emily';
  const WHY = [
    'We want to do two things for Avon Wildlife Trust: raise money for its work, and get more people out to the wild places it looks after.',
    'Our idea is a small pop-up sauna at Bennett’s Patch, beside the Portway, for four weekends in April 2027. If it goes well, local people can help build what comes next.'
  ];

  const $ = id => document.getElementById(id);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="authors" aria-labelledby="authorsT">
 <button id="authorsx" class="icon" aria-label="Close" autofocus><svg><use href="#i-x"/></svg></button>
 <div id="authorspic"></div>
 <div id="authorswords">
  <h2 id="authorsT">Why we started this</h2>
  ${WHY.map(p => `<p>${p}</p>`).join('')}
  <p id="authorsnames">${NAMES}</p>
 </div>
</dialog>`);

  const dlg = $('authors');
  $('authorsbtn').onclick = () => {
    $('menu').hidePopover();
    // The photo is only downloaded when someone asks for the page
    if (!$('authorspic').firstChild) $('authorspic').append(Object.assign(new Image(PHOTO.w, PHOTO.h), {alt: PHOTO.alt, src: PHOTO.src}));
    dlg.showModal(); dlg.scrollTop = 0;
  };
  $('authorsx').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   // the dimmed area around it
  dlg.addEventListener('keydown', e => e.stopPropagation());   // keys here must not walk the camera about
})();
