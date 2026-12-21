// The Vision's soil-packed willow wall: smooth curves cut into 2 m pieces. Points are SITE metres (x east, z south). make-layout.cjs reads it.
// Harry, 21 Dec: no straight fabricated look, and at an entrance leave a gap with another piece set back to cover it,
// so people can walk round but sound has no straight way in.
//   yard      round the west side of the food yard, ending beside the gate path
//   garden    starts set back inside the yard's end, covering the gap there, then runs along the edge of the trees, round the fire,
//             and stops short of the paved path
//   nook      carries on east of the path, round the back of the three barrel saunas
const RUNS = {
  yard: [[-10.6, -12.2], [-13.6, -12.3], [-16.3, -10.6], [-17.7, -7.6], [-17.7, -4.2], [-17, -1.2], [-15.8, 1.4]],
  garden: [[-11.3, -1.8], [-12.5, 0], [-12.9, 2.2], [-11.6, 4.5], [-8.9, 5.5], [-6.3, 6.9], [-3.7, 6.7], [-1.6, 7.9], [0.2, 10.2], [1.9, 13], [3.27, 14.51], [4.66, 15.36]],
  // east of the paved path, behind the saunas. The 3.5 m gap between garden and nook is the paved path south to the field, which is also
  // the only way a trailer can reach the slab, so nothing stands across it. It faces away from the Portway.
  nook: [[8.57, 14.88], [10.39, 14.68], [12.3, 13.72], [13.73, 12.17], [14.14, 10.29]]
};
// The way in, between the two and round the garden wall's end, for the walking-room check. Joins the mapped gate path at both ends
const WAY_IN = [[-20.5, 2.3], [-17.5, 2.9], [-15.4, 3.2], [-14.3, 1.6], [-14.1, -1], [-12.8, -2.9], [-11, -3.3], [-9.6, -2.1], [-9, 0.4], [-8.1, 2.4], [-7, 3.6]];
const PIECE = 2, DEPTH = .5;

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
// [kind, x, z, r] rows for a layout
const pieces = (runs = RUNS) => Object.values(runs).flatMap(pts => {
  const s = steps(curve(pts), PIECE);
  return s.slice(1).map(([x1, z1], i) => { const [x0, z0] = s[i]; return ['earthcurve', +((x0 + x1) / 2).toFixed(2), +((z0 + z1) / 2).toFixed(2), +Math.atan2(z0 - z1, x1 - x0).toFixed(3)]; });
});
// Clear width (m) of the way in at its narrowest, wall to wall
function clearWidth(runs = RUNS, way = WAY_IN) {
  const walls = Object.values(runs).flatMap(p => curve(p));
  return Math.min(...curve(way).map(([x, z]) => 2 * (Math.min(...walls.map(w => Math.hypot(w[0] - x, w[1] - z))) - DEPTH / 2)));
}
module.exports = {RUNS, WAY_IN, curve, steps, pieces, clearWidth};
if (require.main === module) { const p = pieces(); console.log(p.length, 'pieces,', p.length * PIECE, 'm; way in at least', clearWidth().toFixed(1), 'm wide'); }
