// Road noise estimate for the site: how much a screen takes off the Portway's noise at any spot.
// No drawing here, so it can run in Node as well (see tools/noise/check.mjs).
//
// Starting level: Defra's 2022 road noise map (defra-laeq16h.json), which already includes the road, the ground and the shed.
// Change from screens: the road is split into short lengths. For each one, the extra distance sound travels over a screen
// gives the reduction, using the barrier curve from the UK method "Calculation of Road Traffic Noise" (CRTN, 1988).
// The lengths are then added up, so noise coming round the ends of a short screen is counted.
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

// The road as noise sources: two lines, one for each carriageway, carried on past the ends of the model
export function roadSources(line, heightAt) {
  const pts = line.map(p => [...p]);
  const extend = (a, b, m) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) / l * m, a[1] + (a[1] - b[1]) / l * m]; };
  const n = pts.length, first = pts[0], last = pts[n - 1];
  const all = [extend(first, pts[1], 250), ...pts, extend(last, pts[n - 2], 250)];
  const out = [], y0 = heightAt(...first), y1 = heightAt(...last);
  for (let i = 0; i < all.length - 1; i++) {
    const [ax, az] = all[i], [bx, bz] = all[i + 1], L = Math.hypot(bx - ax, bz - az), outer = i === 0 || i === all.length - 2;
    const k = Math.max(1, Math.round(L / (outer ? 12 : 5))), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let j = 0; j < k; j++) {
      const t = (j + .5) / k, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const y = (i === 0 ? y0 : i === all.length - 2 ? y1 : heightAt(x, z)) + SOURCE;
      for (const o of [-4.6, 4.6]) out.push({x: x + nx * o, z: z + nz * o, y, len: L / k});
    }
  }
  return out;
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

// Change in level (dB, zero or negative) at a listener once the screens are added. "existing" is what stands there today.
export function change(r, sources, screens, existing = []) {
  if (!screens.length) return 0;
  let before = 0, after = 0;
  for (const s of sources) {
    const e = s.len / ((r.x - s.x) ** 2 + (r.z - s.z) ** 2 + (r.y - s.y) ** 2);
    let now = 0, then = 0;
    for (const b of existing) now = Math.max(now, screenLoss(s, r, b));
    for (const b of screens) then = Math.max(then, screenLoss(s, r, b));
    // Only the gain over what already shields this path counts
    let gain = Math.max(0, then - now);
    gain = Math.max(0, gain - GROUND_LOSS * Math.min(1, gain / 8));
    const w = e * 10 ** (-now / 10);
    before += w; after += w * 10 ** (-gain / 10);
  }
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
