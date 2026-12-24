// What opens beside the picture: Road noise, Wildlife, Finances and the Transformation plan on the right, Add and Features on the left. One at a time on
// each side, and one altogether where two would leave no room for the picture. On a phone held upright they are sheets along the bottom: their places
// and widths are in ui.css (.side). An open panel has the focus, so that the arrow keys scroll it, and closing it gives the focus back to its button.
//
// This is also where the page says what counts as a phone, who asked for less movement, which keys are for the camera, and what Escape closes, and where a
// script leaves a message.

// A narrow screen, or a low one, which is a phone on its side. The style sheets and ui.js have the same words
export const phone = matchMedia('(max-width:720px), (max-height:500px)');
export const calm = matchMedia('(prefers-reduced-motion:reduce)');
const roomForTwo = matchMedia('(min-width:1100px) and (min-height:501px)');
const open = [];   // the open panels, newest last

// Makes a panel with its heading. body has the class <id>-open while it shows. beside and under: what else its heading holds. back: what gets the focus
// when it closes. shift: the middle of the view moves to the middle of what it leaves free. change(on): called once it has opened or closed
export function sidePanel({id, title, beside = '', under = '', html, btn, back = btn, left = false, shift = false, change}) {
  const el = document.createElement('section');
  el.id = id; el.className = 'side glass' + (left ? ' left' : ''); el.hidden = true; el.tabIndex = -1; el.setAttribute('aria-label', title);
  el.innerHTML = `<header><div><h2>${title}</h2>${beside}<button class="icon shut" aria-label="Close ${title}"><svg><use href="#i-x"/></svg></button></div>${under}</header>${html}`;
  document.body.append(el);
  function toggle(on = el.hidden) {
    if (on !== el.hidden) return;
    if (on) for (const p of [...open]) if (p.left === left || !roomForTwo.matches) p.toggle(false);
    if (on && phone.matches) bars.forEach(close => close());
    const had = el.contains(document.activeElement);
    if (on) open.push(panel); else open.splice(open.indexOf(panel), 1);
    el.hidden = !on; document.body.classList.toggle(id + '-open', on); btn.classList.toggle('on', on); btn.setAttribute('aria-expanded', on);
    if (on) el.focus({preventScroll: true}); else if (had) back.focus({preventScroll: true});
    change?.(on); centre();
  }
  const panel = {el, left, shift, toggle};
  btn.setAttribute('aria-controls', id); btn.setAttribute('aria-expanded', false); btn.disabled = false;
  btn.addEventListener('click', () => toggle()); el.querySelector('.shut').addEventListener('click', () => toggle(false));
  return panel;
}

// A window made narrower keeps only the newest
roomForTwo.addEventListener('change', () => { while (!roomForTwo.matches && open.length > 1) open[0].toggle(false); });

// The middle of the view goes to the middle of what such a panel leaves free: beside it, or above it where it is a sheet
export function centre() {
  const camera = window.kivaDebug?.camera, el = open.find(p => p.shift)?.el; if (!camera) return;
  if (!el) { if (camera.view?.enabled) camera.clearViewOffset(); return; }
  const w = innerWidth, h = innerHeight, r = el.getBoundingClientRect(); if (!r.width) return;
  if (r.width > w * .8) camera.setViewOffset(w, h, 0, Math.round((h - r.top) / 2 - 50), w, h); else camera.setViewOffset(w, h, Math.round((w - r.left) / 2), 0, w, h);
}
addEventListener('resize', centre);

// The phase that the map shows, and a way to go to another. Everything that belongs to a phase follows 'kiva-change', which the page sends after each change
export const mapPhase = () => document.querySelector('#phases button.on')?.dataset.p;
export const showPhase = phase => { if (mapPhase() !== phase) document.querySelector(`#phases [data-p=${phase}]`)?.click(); };

const above = 'dialog[open]' + (CSS.supports('selector(:popover-open)') ? ', :popover-open' : '');   // a window or menu, which has the keys to itself
// Is this key for what is in the picture? Not one typed in a window, a menu or a box, and an arrow key in a panel scrolls it
export const forPicture = e => !e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('dialog[open]') && !e.target.closest?.('[popover], input, textarea, select' + (/^Arrow/.test(e.key) ? ', .side' : ''));

// One press of Escape closes one thing: an open window or menu, which the browser does itself, then the panel that has the focus, then the first of these
// with something to close (each says whether it had, and the one added last is asked first), and then the panel opened last.
// bar: it has a bar along the bottom, which on a phone is where a panel goes, so opening a panel closes it as well
const closers = [], bars = [];
export const onEscape = (close, bar) => { closers.unshift(close); if (bar) bars.push(close); };
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || document.querySelector(above)) return;
  const own = open.find(p => p.el.contains(e.target));
  if (own) own.toggle(false); else if (!closers.some(close => close())) open.at(-1)?.toggle(false);
});

// Says something in the bars along the bottom for a few seconds, for a button that has no window or panel of its own to say it in
let saying = 0;
export function tell(text) {
  const el = document.getElementById('told'); el.textContent = text; el.hidden = false;
  clearTimeout(saying); saying = setTimeout(() => { el.hidden = true; }, 8000);
}

// Where buttons, panels and bars stand over the picture now, looked up a few times a second, so that labels and pins can keep clear of them
let boxes = [], looked = -1e9;
export function covered(now) {
  if (now - looked > 250) {
    looked = now;
    boxes = [...document.querySelectorAll('.brand, #phases, #plans > button, header > #quick, #build > button, #dock, .side, #bars > *, #note, #attr, #stick')]
      .filter(n => !n.checkVisibility || n.checkVisibility({opacityProperty: true, visibilityProperty: true})).map(n => n.getBoundingClientRect()).filter(b => b.width && b.height);
  }
  return boxes;
}
