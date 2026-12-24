// Tap or drag? One answer for the scene, the labels and the 360° spots.
// A tap is the first finger on the picture, or the left mouse button, let go within 6 px of where it went down. A press that takes hold of
// the move handle is never a tap. Only the first finger can take hold of it: a second one (a pinch), or the phone taking the touch away,
// lets it go. Fingers are counted on the picture itself, so one that rests on a button or a panel makes no difference.
const fingers = new Set(); let down = null;   // the fingers on the picture now, and the press that may still become a tap
export const isTap = e => !!down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 6;

// `handle` is three.js's TransformControls. Call this once it and the camera control are listening to the picture inside `view`
export function watchPresses(view, handle) {
  const on = (type, f, first) => view.addEventListener(type, f, first), letGo = () => { if (handle.dragging) handle.pointerUp(null); };
  // On the way down to the picture, before the handle hears of the press …
  on('pointerdown', e => {
    if (e.isPrimary) fingers.clear();   // the only finger on the screen, so any still counted here were lifted somewhere else
    fingers.add(e.pointerId); if (fingers.size > 1) letGo();
    handle.enabled = fingers.size === 1 && !document.body.classList.contains('lab-placing');
  }, true);
  // … and on the way back up, when it has answered
  on('pointerdown', e => { down = fingers.size === 1 && e.button === 0 && !handle.dragging ? {id: e.pointerId, x: e.clientX, y: e.clientY} : null; handle.enabled = true; });
  for (const type of ['pointerup', 'pointercancel']) { on(type, e => fingers.delete(e.pointerId), true); on(type, () => { down = null; }); }
  on('pointercancel', letGo);
}

// Is this part of the model showing, and everything it belongs to? A ray through the picture finds hidden parts too, such as the lifted roof
export const shows = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
