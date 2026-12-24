// Road noise estimate for the site: how much a screen takes off the Portway's noise at any spot.
// No drawing here, so it can run in Node as well (tools/noise).
//
// Starting level: Defra's 2022 road noise map (defra-laeq16h.json), which already includes the road, the ground and the shed.
// Change from screens: the whole Portway, from Hotwells to Avonmouth, is split into short lengths (portway.json). Each one is
// weakened by distance, air, soft ground and any land in the way. For each one, the extra distance sound travels over a screen
// gives the reduction, using the barrier curve from the UK method "Calculation of Road Traffic Noise" (CRTN, 1988).
// The lengths are then added up, so noise coming round the ends of a screen from further along the road is counted.
// Coordinates: x = east, z = south, y = up, metres from the shed centre.

export const EAR = 1.2;          // seated ear height
const SOURCE = 0.5;              // height of the traffic noise source above the road
const GROUND_LOSS = 1.5;         // dB of ground absorption lost once sound goes over a screen instead of along the ground

// CRTN barrier curve: dB reduction for a path difference d (m). shadow = the screen hides the road from the listener.
export function crtn(d, shadow) {
  if (shadow) {
    if (d < 0.001) return 5;
    const x = Math.log10(Math.min(d, 3));
    const c = [-15.4, -8.26, -2.787, -0.831, -0.198, 0.1539, 0.12248, 0.02175];
    return -c.reduceRight((s, k) => s * x + k, 0);
  }
  if (d < 0.0001) return 5;
  const x = Math.log10(d);
  if (x > 0) return 0;
  const c = [0, 0.109, -0.815, 0.479, 0.3284, 0.04385];
  return Math.max(0, Math.min(5, -c.reduceRight((s, k) => s * x + k, 0)));
}

const AIR = .004;                // dB lost to the air per metre

// The road as noise sources, from portway.json (made by tools/noise/make-route.py): position, metres of two-way road (len), and
// the ground and land losses on a grid of listeners
export function roadSources(j) {
  const read = t => Uint8Array.from(t, c => c.charCodeAt(0) - 35);
  const list = j.sources.map(([x, z, y, len], i) => ({x, z, y: y + SOURCE, len, ground: read(j.ground[i]), land: read(j.land[i])}));
  list.grid = j;
  return list;
}
// Adds what reaches a listener from each length of road, today and with the screens: calls add(i, today, after) in relative energy.
// "existing" is what stands there today.
export function arrivals(r, sources, screens, existing, add) {
  const g = sources.grid, fx = Math.max(0, Math.min(g.nx - 1.001, (r.x - g.x0) / g.step)), fz = Math.max(0, Math.min(g.nz - 1.001, (r.z - g.z0) / g.step));
  const c = Math.floor(fx), u = fx - c, v = fz - Math.floor(fz), k = Math.floor(fz) * g.nx + c, n = k + g.nx;
  const at = a => ((a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[n] * (1 - u) + a[n + 1] * u) * v) / 2;
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i], d2 = (r.x - s.x) ** 2 + (r.z - s.z) ** 2 + (r.y - s.y) ** 2;
    let now = at(s.land), then = 0;
    for (const b of existing) now = Math.max(now, screenLoss(s, r, b));
    for (const b of screens) then = Math.max(then, screenLoss(s, r, b));
    // Only the gain over what already shields this path counts
    let gain = Math.max(0, then - now);
    gain = Math.max(0, gain - GROUND_LOSS * Math.min(1, gain / 8));
    const w = s.len / d2 * 10 ** (-(AIR * Math.sqrt(d2) + Math.max(at(s.ground), now)) / 10);
    add(i, w, gain ? w * 10 ** (-gain / 10) : w);
  }
}

// Reduction (dB) one screen gives between a source s and a listener r. A screen is a line on plan with a top height and
// tl, the most it can block because sound also leaks through the material and its gaps.
function screenLoss(s, r, b) {
  const dx = r.x - s.x, dz = r.z - s.z, ex = b.x2 - b.x1, ez = b.z2 - b.z1, det = ex * dz - ez * dx;
  if (Math.abs(det) < 1e-9) return 0;
  const t = (ex * (b.z1 - s.z) - ez * (b.x1 - s.x)) / det;
  const u = (dx * (b.z1 - s.z) - dz * (b.x1 - s.x)) / det;
  if (t <= 0 || t >= 1 || u < 0 || u > 1) return 0;
  const D = Math.hypot(dx, dz), a = D * t, c = D - a, sight = s.y + (r.y - s.y) * t;
  const over = Math.hypot(a, b.top - s.y) + Math.hypot(c, b.top - r.y) - Math.hypot(D, r.y - s.y);
  const A = crtn(over, b.top > sight);
  return A <= 0 ? 0 : -10 * Math.log10(10 ** (-A / 10) + 10 ** (-b.tl / 10));
}

// Change in level (dB, zero or negative) at a listener once the screens are added
export function change(r, sources, screens, existing = []) {
  if (!screens.length) return 0;
  let before = 0, after = 0;
  arrivals(r, sources, screens, existing, (i, a, b) => { before += a; after += b; });
  return 10 * Math.log10(after / before);
}

// Today's level from the Defra grid, blended between its 10 m cells
export function levelToday(g, x, z) {
  const fx = Math.max(0, Math.min(g.nx - 1.001, (x - g.x0) / g.step)), fz = Math.max(0, Math.min(g.nz - 1.001, (z - g.z0) / g.step));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, D = (a, b) => g.db[b * g.nx + a];
  return (D(i, j) * (1 - u) + D(i + 1, j) * u) * (1 - v) + (D(i, j + 1) * (1 - u) + D(i + 1, j + 1) * u) * v;
}

// A screen line from an object: length L along its own x axis, turned by r (radians, as in the 3D scene)
export function screenLine({x, z, r = 0, L, h, tl, y = 0}) {
  const c = Math.cos(r) * L / 2, s = Math.sin(r) * L / 2;
  return {x1: x - c, z1: z + s, x2: x + c, z2: z - s, top: y + h, tl};
}

// The shed as {x, z, L, W} and how far it is turned, in radians. Where the veranda seating is on the site, 3.6 m along and 5.1 m out from the shed's middle
export const seating = ({x, z}, turn) => { const c = Math.cos(turn), s = Math.sin(turn); return {x: x - 3.6 * c + 5.1 * s, z: z + 3.6 * s + 5.1 * c}; };
// The shed as a screen: a line down the middle each way
export const shedWalls = ({x, z, L, W}, turn) => [[turn, L], [turn + Math.PI / 2, W]].map(([r, L]) => screenLine({x, z, r, L, h: 3.3, tl: 22}));
// Willow hurdles bought for both sides of a wall this many metres long, to the nearest £100: £92.39 for one of 1.8 m
export const hurdlePrice = metres => Math.round(metres * 2 / 1.8 * 92.39 / 100) * 100;
