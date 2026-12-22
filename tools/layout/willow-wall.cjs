// The Vision's soil-packed willow wall: smooth curves cut into 2 m pieces. Points are SITE metres (x east, z south). make-layout.cjs reads it.
// Harry, 21 Dec: no straight fabricated look, and at an entrance leave a gap with another piece set back to cover it,
// so people can walk round but sound has no straight way in.
//   yard      round the west side of the food yard, ending beside the gate path
//   garden    starts set back inside the yard's end, covering the gap there, then runs along the edge of the trees, round the fire,
//             behind the showers, across the paved path that comes up from the meadow, and stops in the open grass beyond it
//   meadow    starts set back inside the garden wall's end, covering the gap there, and closes off round the third sauna to the bramble.
//             Harry, 22 Dec: "extend the double willow wall around the meadow side to block more of the road noise, make an entrance like you have
//             done for the path from the portway gate". Both new lengths stand on ground with no trees or shrubs (models/realism/claim.png).
//             Nothing on wheels fits round the entrance, so the saunas and hot tub have to come in before it is built
const RUNS = {
  yard: [[-10.6, -12.2], [-13.6, -12.3], [-16.3, -10.6], [-17.7, -7.6], [-17.7, -4.2], [-17, -1.2], [-15.8, 1.4]],
  garden: [[-11.3, -1.8], [-12.5, 0], [-12.9, 2.2], [-11.6, 4.5], [-8.9, 5.5], [-6.3, 6.9], [-3.7, 6.7], [-1.6, 7.9], [0.25, 11.0], [0.86, 13.32], [1.8, 15.3], [3.2, 16.65], [5, 17.45], [6.7, 18.6], [8.1, 20.4], [10.2, 21.7], [12.6, 21.8]],
  meadow: [[10.5, 18.45], [12.2, 18.6], [14.2, 17.9], [16.1, 16.1]]
};
// The wall before it was carried on round the meadow side: make-layout.cjs set the planting out along this line, and keeps it so the plants don't reshuffle
const PLANTED = {yard: RUNS.yard, garden: [...RUNS.garden.slice(0, 10), [1.9, 15.52], [2.45, 16.5]]};
// The way in, between the two and round the garden wall's end, for the walking-room check. Joins the mapped gate path at both ends
const WAY_IN = [[-20.5, 2.3], [-17.5, 2.9], [-15.4, 3.2], [-14.3, 1.6], [-14.1, -1], [-12.8, -2.9], [-11, -3.3], [-9.6, -2.1], [-9, 0.4], [-8.1, 2.4], [-7, 3.6]];
// The way in from the meadow: off the paved path, round the end of the garden wall and between the two, back on to the paved path by the third sauna
const MEADOW_WAY = [[10, 25.2], [11.6, 24.1], [13.8, 23.3], [14.6, 21.9], [13.9, 20.6], [12, 20.25], [10.3, 19.95], [9.1, 19.1], [8.35, 17.8], [7.8, 16.5]];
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
// Clear width (m) of a way in at its narrowest, wall to wall
function clearWidth(runs = RUNS, way = WAY_IN) {
  const walls = Object.values(runs).flatMap(p => curve(p));
  return Math.min(...curve(way).map(([x, z]) => 2 * (Math.min(...walls.map(w => Math.hypot(w[0] - x, w[1] - z))) - DEPTH / 2)));
}
module.exports = {RUNS, PLANTED, WAY_IN, MEADOW_WAY, curve, steps, pieces, clearWidth};
if (require.main === module) { const p = pieces(); console.log(p.length, 'pieces,', p.length * PIECE, 'm; way in from the gate at least', clearWidth().toFixed(1), 'm wide, from the meadow', clearWidth(RUNS, MEADOW_WAY).toFixed(1), 'm'); }
