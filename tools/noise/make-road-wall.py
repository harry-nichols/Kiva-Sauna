"""Builds noise/road-wall.js: the Vision's willow wall along the whole Portway edge of the reserve, as points with LiDAR heights.

  python3 tools/noise/make-road-wall.py <land_use.geojson> <folder of LiDAR .tif> noise/road-wall.js

land_use.geojson: OpenStreetMap's outline of Bennett's Patch & White's Paddock, WGS84 (Overture Maps, theme base, type land_use, is the same shape).
LiDAR: as for make-route.py. Needs numpy, rasterio, pyproj and shapely.

Harry, 22 Dec 2026: "whole road edge as a willow wall". The line runs just inside the reserve's mapped edge and wanders a little, so it doesn't look ruled.
  - Beside the car park it keeps between the boulders and the track, and south of the gate it follows the chain-link fence.
  - The vehicle gate stays an open gap, because trailers need the room to turn. Both ends curl in along the drive.
  - The footpath in from the Portway further south gets a gap with the next piece set back behind it, so sound has no straight way in.
"""
import json, sys, importlib
import numpy as np, shapely
from pyproj import Transformer
from shapely.geometry import shape, LineString, Point

sys.path.insert(0, __file__.rsplit('/', 1)[0]); mr = importlib.import_module('make-route')
OUT = sys.argv[3]
mr.DTM = mr.mosaic('_DTM_')
T = Transformer.from_crs(4326, 27700, always_xy=True)
local = lambda x, y: (np.asarray(T.transform(x, y)[0]) - mr.E0, mr.N0 - np.asarray(T.transform(x, y)[1]))
ground = lambda x, z: mr.at(mr.DTM, np.asarray(x, float), np.asarray(z, float)) - mr.BASE

reserve = next(shapely.transform(shape(f['geometry']), local, interleaved=False) for f in json.load(open(sys.argv[1]))['features'] if (f['properties'].get('n') or f['properties'].get('name') or '').startswith("Bennett's Patch"))
ring = list(reserve.exterior.coords)[:-1]
near = lambda x, z: min(range(len(ring)), key=lambda i: np.hypot(ring[i][0] - x, ring[i][1] - z))
a, b = near(-74, -152), near(354, 476)
ways = [ring[a:b + 1] if a < b else ring[a:] + ring[:b + 1], (ring[b:a + 1] if b < a else ring[b:] + ring[:a + 1])[::-1]]
edge = min(ways, key=lambda w: LineString(w).distance(Point(-66, 3)))      # the road side, not the railway side
line = LineString(edge)
line = next(q for q in (line.parallel_offset(1, s) for s in ('left', 'right')) if reserve.contains(q.interpolate(.3, normalized=True)))
if line.coords[0][1] > line.coords[-1][1]: line = LineString(list(line.coords)[::-1])

STEP = 2
def at(s, inward):
    p, q, r = line.interpolate(s), line.interpolate(max(0, s - 4)), line.interpolate(min(line.length, s + 4))
    dx, dz = r.x - q.x, r.y - q.y; d = np.hypot(dx, dz); return p.x + inward * dz / d, p.y - inward * dx / d      # east of a line running south
here = lambda x, z: line.project(Point(x, z))
wander = lambda s: .45 * np.sin(s / 7.3) + .35 * np.sin(s / 17.1 + 1)
GATE = [here(-63.6, z) for z in (4.2, 10.6)]                       # the gate stands at z 7.3, 5 m wide
stones = here(-69, -16), here(-66, 2.5)                            # boulders just outside the line
fence = here(-62, 10), here(-58.5, 29)                             # chain-link fence, 3 to 5 m outside the line
def inward(s):
    ramp = lambda lo, hi, w: np.clip(min(s - lo, hi - s) / w + 1, 0, 1)
    w = wander(s); k, f = ramp(*stones, 8), ramp(*fence, 8) * (s > sum(GATE) / 2)
    w = w * (1 - .7 * max(k, f)) + .5 * k - 2.7 * f
    return w
def run(s0, s1, off=lambda s: 0):
    n = max(1, round((s1 - s0) / STEP)); return [at(s, inward(s) + off(s)) for s in np.linspace(s0, s1, n + 1)]
FOOT, SET, LAP = here(97, 280), 2.7, 5                             # the footpath; how far back the next piece stands (2.1 m clear); how far it overlaps
north = run(0, GATE[0]); south = run(GATE[1], FOOT - 1)
curl = lambda p, t: [(p[0] + 1.3, p[1] + t * .25), (p[0] + 2.9, p[1] + t * -.05)]
north += curl(north[-1], 1); south = curl(south[0], -1)[::-1] + south
back = run(FOOT - 1 - LAP, line.length - 3, lambda s: SET * np.clip((FOOT + 14 - s) / 12, 0, 1))
runs = [[[round(float(x), 2), round(float(z), 2), round(float(ground([x], [z])[0]), 2)] for x, z in r] for r in (north, south, back)]
length = sum(np.hypot(*(np.array(q[:2]) - p[:2])) for r in runs for p, q in zip(r, r[1:]))

# For the noise sum: as few straight lengths as keep the line within 1 m and its height within 0.5 m
def simple(r):
    P = np.array(r); d = P[-1] - P[0]; L = np.hypot(d[0], d[1]); t = ((P[:, :2] - P[0, :2]) @ d[:2]) / L ** 2
    off = np.maximum(np.hypot(*(P[:, :2] - P[0, :2] - t[:, None] * d[:2]).T) / 1., np.abs(P[:, 2] - P[0, 2] - t * d[2]) / .5)
    i = int(off.argmax())
    return [r[0], r[-1]] if off[i] <= 1 or len(r) < 3 else simple(r[:i + 1])[:-1] + simple(r[i:])
short = [simple(r) for r in runs]
dump = lambda v: json.dumps(v, separators=(',', ':'))
open(OUT, 'w').write(f"""// The Vision's willow wall along the Portway, made by tools/noise/make-road-wall.py. Each run is a line of [x east, z south, ground height] in site metres.
// Line: just inside the reserve's edge on OpenStreetMap (© OpenStreetMap contributors, ODbL), not the deeds. Heights: Environment Agency LiDAR 2022, Open Government Licence v3.0.
export const HIGH = 2, LONG = {round(length)};
export const RUNS = {dump(runs)};
// The same line in {sum(len(r) - 1 for r in short)} straight lengths, for the noise sum
export const SIMPLE = {dump(short)};
""")
print(f'{length:.0f} m in {len(runs)} runs, {sum(len(r) - 1 for r in short)} straight lengths for the noise sum; gate gap {np.hypot(*(np.array(runs[0][-3][:2]) - runs[1][2][:2])):.1f} m')
w = min(np.hypot(p[0] - q[0], p[1] - q[1]) for p in runs[1][-3:] for q in runs[2][:5]) - .5
print(f'way through at the footpath {w:.1f} m; outside the reserve: {sum(not reserve.contains(Point(p[:2])) for r in runs for p in r)} of {sum(map(len, runs))} points')
