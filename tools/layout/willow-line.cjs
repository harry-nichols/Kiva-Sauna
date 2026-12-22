// The west edge of the yard, where it meets the trees, as a smooth curve, and the two helpers make-layout.cjs draws curves with. Points are SITE metres
// (x east, z south). Growth's woven panels stand along it and the Vision's bushes grow along it. Harry, 21 Dec: no straight fabricated look.
// The Vision's soil-packed wall stood here until 22 Dec 2026. It is by the road now: tools/noise/make-road-wall.py
const YARD_EDGE = [[-10.6, -12.2], [-13.6, -12.3], [-16.3, -10.6], [-17.7, -7.6], [-17.7, -4.2], [-17, -1.2], [-15.8, 1.4]];

// Catmull-Rom through the points, sampled finely
function curve(pts) {
  const out = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 40; k++) {
    const t = k / 40, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  return [...out, pts[pts.length - 1]];
}
// Even steps along a curve; the length is rounded to whole pieces
function steps(line, size) {
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.max(1, Math.round(at[at.length - 1] / size)); let j = 0;
  return Array.from({length: n + 1}, (_, k) => {
    const s = Math.min(k * size, at[at.length - 1]); while (j < at.length - 2 && at[j + 1] < s) j++;
    const t = (s - at[j]) / (at[j + 1] - at[j]); return [0, 1].map(q => line[j][q] + (line[j + 1][q] - line[j][q]) * t);
  });
}
module.exports = {YARD_EDGE, curve, steps};
