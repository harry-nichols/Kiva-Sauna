"""Builds noise/portway.json: the whole Portway as traffic noise sources, and what the land takes off each one on the way to the site.

  python3 tools/noise/make-route.py <roads.geojson> <folder of LiDAR .tif> noise/portway.json

roads.geojson: OpenStreetMap ways named Portway with highway=trunk, one LineString per way, WGS84 (Overpass, or Overture Maps'
  transportation segments, which are the same lines). OpenStreetMap contributors, ODbL.
LiDAR: Environment Agency composite DTM and last return DSM, 2 m, tiles ST57ne, ST57nw and ST57se (Open Government Licence), from
  https://environment.data.gov.uk/tiles/collections/survey/lidar_composite_dtm/2022/2/ST5575 and so on. File names keep _DTM_ or _DSM_.
Needs numpy, rasterio and pyproj. Takes a few seconds.

For each source and each point of a 12 m grid over the site it stores two losses in half dB, one character each (code 35 + value):
  ground   soft ground between road and ear (ISO 9613-2, equation 10)
  land     hills, banks and cuttings in the way (CRTN barrier curve over the LiDAR ground)
Ear height is 1.2 m. model.js blends the grid and adds distance, air, the shed and the screens."""
import glob, json, os, sys
import numpy as np, rasterio
from pyproj import Transformer
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from page import E0, N0

BASE, EAR, SOURCE = 12.33, 1.2, .5     # BASE: datum of terrain.json
GX, GZ = -104 + 12 * np.arange(14), -108 + 12 * np.arange(16)
W, S, E, N = 352000, 172500, 357500, 178500


def mosaic(tag):
    a = np.full(((N - S) // 2, (E - W) // 2), np.nan, 'f4')
    for f in glob.glob(f'{sys.argv[2]}/**/*{tag}*.tif', recursive=True):
        with rasterio.open(f) as d:
            v = d.read(1); v[v < -100] = np.nan
            r, c = round((N - d.bounds.top) / 2), round((d.bounds.left - W) / 2)
            r0, r1, c0, c1 = max(0, r), min(a.shape[0], r + v.shape[0]), max(0, c), min(a.shape[1], c + v.shape[1])
            if r1 > r0 and c1 > c0:
                a[r0:r1, c0:c1] = v[r0 - r:r1 - r, c0 - c:c1 - c]
    return np.nan_to_num(a, nan=5.)    # river and the uncovered corner across the Avon


def at(a, x, z):
    c, r = (np.asarray(x) + E0 - W) / 2 - .5, (N - N0 + np.asarray(z)) / 2 - .5
    i, j = c.astype(int), r.astype(int); u, v = c - i, r - j
    return (a[j, i] * (1 - u) + a[j, i + 1] * u) * (1 - v) + (a[j + 1, i] * (1 - u) + a[j + 1, i + 1] * u) * v


def crtn_shadow(d):
    x = np.log10(np.clip(d, 1e-3, 3))
    return -sum(k * x ** i for i, k in enumerate([-15.4, -8.26, -2.787, -.831, -.198, .1539, .12248, .02175]))


def losses(s, x, z, ear=EAR, n=120):
    """Ground and land loss in dB. s: rows of x, z, y (road surface). Returns two arrays, sources by listeners."""
    dx, dz = x[None] - s[:, 0, None], z[None] - s[:, 1, None]; d = np.maximum(np.hypot(dx, dz), 1)
    y0, y1 = s[:, 2, None] + SOURCE, at(DTM, x, z)[None] + ear
    mean, land = np.zeros_like(d), np.zeros_like(d)
    for t in (np.arange(n) + .5) / n:
        g = at(DTM, s[:, 0, None] + dx * t, s[:, 1, None] + dz * t); sight = y0 + (y1 - y0) * t; a = d * t
        mean += (sight - g) / n
        over = np.hypot(a, g - y0) + np.hypot(d - a, g - y1) - np.hypot(d, y1 - y0)
        land = np.maximum(land, np.where((g > sight) & (a > 8) & (d - a > 4), crtn_shadow(over), 0))   # not the kerb or the ear's own footing
    return np.clip(4.8 - 2 * np.maximum(mean, 0) / d * (17 + 300 / d), 0, 4.8), land


def sources(ways):
    out = []
    for i, p in enumerate(ways):
        L = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; s = 0
        fine = np.arange(0, L[-1] + 5, 5); fx, fz = np.interp(fine, L, p[:, 0]), np.interp(fine, L, p[:, 1])
        fy = np.maximum(at(DTM, fx, fz), at(DSM, fx, fz))                                    # the DTM drops through bridge decks
        fy = np.array([np.median(fy[max(0, k - 6):k + 7]) for k in range(len(fy))])          # and signs and branches poke up
        while s < L[-1] - .01:
            near = np.hypot(np.interp(s, L, p[:, 0]), np.interp(s, L, p[:, 1]))
            step = min(np.clip(near / 12, 5, 60), L[-1] - s); m = s + step / 2; s += step
            out.append([np.interp(m, L, p[:, 0]), np.interp(m, L, p[:, 1]), np.interp(m, fine, fy), step, i])
    P = np.array(out)
    # OpenStreetMap draws dual carriageways as two lines, each with half the traffic
    fine = [(i, np.c_[np.interp(np.linspace(0, 1, 400), np.linspace(0, 1, len(p)), p[:, 0]), np.interp(np.linspace(0, 1, 400), np.linspace(0, 1, len(p)), p[:, 1])]) for i, p in enumerate(ways)]
    for q in P:
        beside = min(np.hypot(f[:, 0] - q[0], f[:, 1] - q[1]).min() for i, f in fine if i != q[4])
        q[3] *= .5 if beside < 30 else 1
    return P[:, :4]


def main():
    global DTM, DSM
    DTM, DSM = mosaic('_DTM_'), mosaic('_DSM_')
    T = Transformer.from_crs(4326, 27700, always_xy=True)
    ways = []
    for f in json.load(open(sys.argv[1]))['features']:
        e, n = T.transform(*np.array(f['geometry']['coordinates'])[:, :2].T); ways.append(np.c_[e - E0, N0 - n])
    P = sources(ways); X, Z = np.meshgrid(GX.astype(float), GZ.astype(float))
    g, land = losses(P, X.ravel(), Z.ravel())
    pack = lambda a: [''.join(chr(35 + v) for v in row) for row in np.clip(np.rint(a * 2), 0, 50).astype(int)]
    lines = [[[round(float(v)) for v in q] for q in w[np.unique(np.r_[np.arange(0, len(w), 3), len(w) - 1])]] for w in ways]
    out = {'src': 'Route: OpenStreetMap contributors, ODbL. Heights: Environment Agency LiDAR 2022, Open Government Licence v3.0',
           'note': 'Made by tools/noise/make-route.py. x east, z south, metres from the shed centre. sources: x, z, road height, metres of two-way road',
           'x0': int(GX[0]), 'z0': int(GZ[0]), 'step': 12, 'nx': len(GX), 'nz': len(GZ),
           'sources': [[round(float(a), 1), round(float(b), 1), round(float(c) - BASE, 1), round(float(d), 1)] for a, b, c, d in P],
           'ground': pack(g), 'land': pack(land), 'lines': lines}
    json.dump(out, open(sys.argv[3], 'w'), separators=(',', ':'), ensure_ascii=True)
    print(len(P), 'sources,', round(P[:, 3].sum()), 'm of road')


if __name__ == '__main__':
    main()
