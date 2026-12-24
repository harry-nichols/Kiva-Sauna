// The joystick on phones and tablets: slide it to move over the site, or to walk in Walk view. Fingers on the picture then only turn and zoom.
//   stick.on      true where there is a joystick: touch is the main way of pointing
//   stick.x, .y   how far it is pushed, -1 to 1: right and forward are positive. Eased, so moves start and stop gently
//   stick.frame(dt)   call once a frame before reading x and y
const DEAD = .1;      // ignored around the middle, so a resting thumb doesn't drift
const CURVE = 1.6;    // small pushes are slow and exact, a full push is fast
const EASE = .09;     // seconds
const MARGIN = 10;

export function createStick() {
  const touch = matchMedia('(hover: none) and (pointer: coarse)');
  const el = document.createElement('div'), knob = document.createElement('i');
  el.id = 'stick'; el.className = 'glass'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Joystick: slide to move around');
  el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M45 12l5-5 5 5M45 88l5 5 5-5M12 45l-5 5 5 5M88 45l5 5-5 5"/></svg>';
  el.append(knob); document.body.append(el);
  const stick = {get on() { return touch.matches; }, x: 0, y: 0, frame}, want = {x: 0, y: 0};
  let finger = null, middle = null, reach = 1;

  function push(e) {
    let x = (e.clientX - middle.x) / reach, y = (e.clientY - middle.y) / reach; const far = Math.hypot(x, y);
    if (far > 1) { x /= far; y /= far; }
    knob.style.transform = `translate(${x * reach}px,${y * reach}px)`;
    const d = Math.min(1, far), k = d > DEAD ? ((d - DEAD) / (1 - DEAD)) ** CURVE / d : 0;
    want.x = x * k; want.y = -y * k;
  }
  function let_go() { finger = null; want.x = want.y = 0; knob.style.transform = ''; el.classList.remove('held'); }
  el.addEventListener('pointerdown', e => {
    e.stopPropagation(); if (finger !== null) return;
    const r = el.getBoundingClientRect(); middle = {x: r.left + r.width / 2, y: r.top + r.height / 2}; reach = (r.width - knob.offsetWidth) / 2;
    finger = e.pointerId; el.setPointerCapture(finger); el.classList.add('held'); document.getElementById('note').classList.add('gone'); push(e);
  });
  // The camera controls listen on the whole document while a finger is on the picture, and would take this finger for that one
  el.addEventListener('pointermove', e => { e.stopPropagation(); if (e.pointerId === finger) push(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { e.stopPropagation(); if (e.pointerId === finger) let_go(); });
  el.addEventListener('contextmenu', e => e.preventDefault());   // a long press
  addEventListener('blur', let_go);

  function frame(dt) {
    if (finger !== null && !el.checkVisibility({visibilityProperty: true})) let_go();   // a panel or a tour has covered it
    const k = 1 - Math.exp(-dt / EASE);
    for (const a of ['x', 'y']) { stick[a] += (want[a] - stick[a]) * k; if (!want[a] && Math.abs(stick[a]) < .004) stick[a] = 0; }
  }

  // It stands above whatever is along the bottom edge under it: the dock, or a bar such as the one of a selected object. It holds still while in use
  const bars = document.getElementById('bars'), under = [document.getElementById('dock'), ...bars.children];
  function place() {
    if (finger !== null || !touch.matches) return;
    const right = el.offsetLeft + el.offsetWidth; let top = innerHeight;
    for (const n of under) { const r = n.getBoundingClientRect(); if (r.width && r.left < right) top = Math.min(top, n.offsetTop + (n.parentNode === bars ? bars.offsetTop : 0)); }   // offsetTop: bars are still growing into place
    el.style.bottom = top < innerHeight ? innerHeight - top + MARGIN + 'px' : '';
  }
  const sizes = new ResizeObserver(place); under.forEach(n => sizes.observe(n));
  addEventListener('resize', place); touch.addEventListener('change', () => { let_go(); place(); }); place();
  return stick;
}
