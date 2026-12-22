// The string lights wound round the veranda: where the cable runs and where each bulb sits, in metres from the piece's origin.
// The model (tools/popup-models/community.mjs) and the glow after dark (models/realism/daylight.js) both use it, so they always agree.
// A turn follows a rectangle just clear of the timber: `a` and `b` are half its sides.
const around = (t, a, b) => { const s = ((t % 1) + 1) % 1 * 4 * (a + b); return s < 2 * a ? [-a + s, b] : s < 2 * a + 2 * b ? [a, b - (s - 2 * a)] : s < 4 * a + 2 * b ? [a - (s - 2 * a - 2 * b), -b] : [-a, -b + (s - 4 * a - 2 * b)]; };
// A paired post, 0.24 x 0.2 m, from knee height to the rail
export const POST = {turns: 4, at: t => { const [x, z] = around(t * 4, .135, .115); return [x, .3 + 1.7 * t, z]; }};
// One bay of the lower front rail, 3.22 m long, 0.15 x 0.07 m, 2.12 m up
export const RAIL = {turns: 6, at: t => { const [z, y] = around(t * 6, .05, .09); return [-1.61 + 3.22 * t, 2.12 + y, z]; }};
// Points a set distance apart along the cable
export function spaced(run, step) {
  const N = 1200, out = []; let gone = step / 2, last = run.at(0);
  for (let i = 1; i <= N; i++) { const p = run.at(i / N); gone += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); if (gone >= step) { out.push(p); gone -= step; } last = p; }
  return out;
}
export const length = run => { let d = 0, last = run.at(0); for (let i = 1; i <= 1200; i++) { const p = run.at(i / 1200); d += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); last = p; } return d; };
