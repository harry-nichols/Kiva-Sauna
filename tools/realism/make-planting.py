"""Places the vegetation from the 2021 and 2024 Environment Agency LiDAR canopy (Open Government Licence).
  python3 make-planting.py     (after make-ground-masks.py, which leaves the canopy grid in /tmp/ground-debug.npz)
Writes models/realism/planting.json: trees [x, z, height, sprite], undergrowth [x, z, height, sprite]."""
import json, os
import numpy as np
from scipy.ndimage import maximum_filter, gaussian_filter as blur
from PIL import Image
import importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('m', HERE + '/make-ground-masks.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
rng = np.random.default_rng(5)
D = np.load('/tmp/ground-debug.npz'); chm, hard, rail, refl = D['chm'], D['hard'], D['rail'], D['refl']
road = np.loadtxt(HERE + '/portway.csv', delimiter=',')
X, Z = np.meshgrid(m.X0 + (np.arange(m.W) + .5) * m.S, m.Z0 + (np.arange(m.H) + .5) * m.S)
onroad = abs(X - np.interp(Z, road[:, 1], road[:, 0])) < 10
c, s = np.cos(np.radians(20)), np.sin(np.radians(20))
sx, sz = X * c - Z * s, X * s + Z * c
shed = (abs(sx) < 8.5) & (sz > -4.5) & (sz < 7)
ways = np.minimum(m.off_line(m.TRACK, X, Z) - 2.4, m.off_line(m.PATH, X, Z) - 1.3)     # below 0 on the grass track and the paved path
clear = (hard > .3) | (rail > .3) | onroad | shed | (ways < 0)
idx = lambda x, z: (int(np.clip((z - m.Z0) / m.S, 0, m.H - 1)), int(np.clip((x - m.X0) / m.S, 0, m.W - 1)))
sm = blur(chm, .9)
trees = []
for r, lo, hi in ((9, 8, 99), (5, 4.2, 8), (3, 2.2, 4.2)):     # crown radius grows with height
    pk = (sm == maximum_filter(sm, 2 * r + 1)) & (chm > lo) & (chm <= hi) & ~((hard > .5) | (rail > .5) | onroad | shed)
    trees += [(X[i, j], Z[i, j], chm[i, j]) for i, j in zip(*np.nonzero(pk))]
out = []
for x, z, h in trees:
    x += rng.uniform(-.25, .25); z += rng.uniform(-.25, .25)
    u = rng.random()
    big = h > 9.5
    k = (5 if u < .22 else 4) if big else (rng.choice([0, 1]) if (h > 4 and u < .55) else rng.choice([2, 3]))
    out.append([round(float(x), 1), round(float(z), 1), round(float(h), 1), int(k)])
# close the canopy: young growth wherever the survey has cover over 2 m and no stem near it, up to 4 m so it fills in under the tall crowns
inside = m.inside_site()
for gx in np.arange(m.X0 + 1, m.X0 + m.T['w'] - 1, 2.1):
    for gz in np.arange(m.Z0 + 1, m.Z0 + m.T['d'] - 1, 2.1):
        x, z = gx + rng.uniform(-.8, .8), gz + rng.uniform(-.8, .8); i, j = idx(x, z)
        if not inside(x, z) or clear[i, j] or ways[i, j] < .9 or sm[i, j] < 2 or min(np.hypot(x - q[0], z - q[1]) for q in out) < 1.7: continue
        out.append([round(float(x), 1), round(float(z), 1), round(float(min(sm[i, j], rng.uniform(3, 4.6))), 1), int(rng.choice([2, 3]))])
# big crowns hold several stems at the edge of the wood: add understorey saplings
for x, z, h, k in list(out):
    if h > 9.5:
        for _ in range(3):
            a, d = rng.uniform(0, 6.28), rng.uniform(1.5, 4.5); q = (x + np.cos(a) * d, z + np.sin(a) * d)
            if not clear[idx(*q)]: out.append([round(float(q[0]), 1), round(float(q[1]), 1), round(float(rng.uniform(2.5, 5.5)), 1), int(rng.choice([2, 3]))])
under = []
litter = np.asarray(Image.open(m.OUT + '/ground-a.png'))[..., 1] / 255.
for gx in np.arange(m.X0 + 1, m.X0 + m.T['w'] - 1, 1.6):
    for gz in np.arange(m.Z0 + 1, m.Z0 + m.T['d'] - 1, 1.6):
        x, z = gx + rng.uniform(-.8, .8), gz + rng.uniform(-.8, .8); i, j = idx(x, z)
        if clear[i, j] or hard[max(0, i - 2):i + 3, max(0, j - 2):j + 3].max() > .35: continue
        h, l = chm[i, j], litter[i, j]
        near = np.hypot(x, z) < 75
        if .5 < h < 3 and rng.random() < .8: k = rng.choice([0, 1, 1, 7, 5, 6], p=[.25, .25, .15, .12, .13, .1]); H = np.clip(h, .6, 2.2)
        elif l > .45 and rng.random() < (.55 if near else .3): k = rng.choice([1, 7, 5, 6], p=[.3, .4, .15, .15]); H = rng.uniform(.5, 1.3)
        elif l > .15 and rng.random() < .12: k = rng.choice([4, 7, 6]); H = rng.uniform(.5, 1.)
        else: continue
        under.append([round(float(x), 1), round(float(z), 1), round(float(H), 2), int(k)])
json.dump({'trees': out, 'under': under}, open(m.OUT + '/planting.json', 'w'), separators=(',', ':'))
print(len(out), 'trees', len(under), 'undergrowth')
