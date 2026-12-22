// Lines round the edge of the site, as smooth curves, and the two helpers make-layout.cjs draws curves with. Points are SITE metres (x east, z south).
// Harry, 21 Dec: no straight fabricated look. The Vision's soil-packed wall stood on the first two until 22 Dec 2026. It is by the road now
// (tools/noise/make-road-wall.py), and the bushes that grew at its foot stay, for shelter.
//   YARD_EDGE  the west side of the yard. Growth's woven panels stand along it
//   TREE_EDGE  the edge of the trees, round the fire
//   OLD_WAY    the way in between the two, which the planting was set out round. Changing any of these moves plants all over the Vision
const YARD_EDGE = [[-10.6, -12.2], [-13.6, -12.3], [-16.3, -10.6], [-17.7, -7.6], [-17.7, -4.2], [-17, -1.2], [-15.8, 1.4]];
const TREE_EDGE = [[-11.3, -1.8], [-12.5, 0], [-12.9, 2.2], [-11.6, 4.5], [-8.9, 5.5], [-6.3, 6.9], [-3.7, 6.7], [-1.6, 7.9], [0.25, 11.0], [0.86, 13.32], [1.9, 15.52], [2.45, 16.5]];
const OLD_WAY = [[-20.5, 2.3], [-17.5, 2.9], [-15.4, 3.2], [-14.3, 1.6], [-14.1, -1], [-12.8, -2.9], [-11, -3.3], [-9.6, -2.1], [-9, 0.4], [-8.1, 2.4], [-7, 3.6]];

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
module.exports = {YARD_EDGE, TREE_EDGE, OLD_WAY, curve, steps};
