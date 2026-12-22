"""The two stands of young planted trees south-west of the shed, and the map of ground that existing trees and shrubs stand on.
  python3 make-young-trees.py <pc2024.npy> <pc2021.npy>     (made by read-lidar.py; run last, after make-edge-belt.py)

Where the stands are comes from the 2021 and 2024 Environment Agency LiDAR (Open Government Licence). Their front edge by the veranda, how close
together they stand and the few pale birches along that edge come from Harry's photo of December 2026 (PHOTO below). A laser survey this coarse,
3 to 5 points a square metre, cannot pick out every stem, so inside the stands the single trees are an even, plausible filling, not a count.

Writes models/realism/young.webp (4 slim trees, 320 x 1024 cells: birch x2, broadleaf x2), the lists "young" [x, z, height, cell] and
"youngUnder" [x, z, height, sprite] in planting.json (the older, thinner filling in "trees" is taken out there), and claim.png: what already grows on each 0.5 m of ground (CLAIM below)."""
import importlib.util, json, os, sys
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_dilation, binary_erosion, binary_opening, gaussian_filter as blur, grey_closing, label, maximum_filter
from treekit import tree
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('m', HERE + '/make-ground-masks.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
rng = np.random.default_rng(26)
CLAIM = {'free': 0, 'shrubs': 1, 'trees': 2, 'big trees': 3}      # stored as these numbers x 80
# Rough boxes round the two planted stands [x0, z0, x1, z1]; the survey draws their real edge
STANDS = [(-31, 3.5, 4, 25.5), (-46, 18.5, -13.5, 45)]
GROWN = 1.4        # metres put on since April 2024: the stands grew 1 m between September 2021 and April 2024 (two summers), and have had three since
# Pale birch trunks in the photo, placed where their direction from the camera meets the edge of the stand, and one tree in the thick of it
PHOTO = dict(camera=(5.84, 6.38), turn=3.369, focal=780, trunks=[(84, 1), (212, 0), (244, 1), (358, 2), (530, 3), (628, 1), (689, 0), (780, 2)],
             board=(-1.3, 11.2),
             bramble=[(-1.1, 10.3), (-1.5, 9.2), (-2.9, 8.8), (-4.0, 7.7), (-5.1, 6.5), (-9, 7), (-6, 12.2), (-3.7, 12.2)])     # the bramble bank along the slab, site metres


def surface(p):
    """Highest return in each 0.5 m cell, and the share of returns that are low growth (0.35 to 2.5 m)."""
    p = p[p[:, 4] != 7]; h = p[:, 2] - m.T['base'] - m.height(p[:, 0], p[:, 1])
    i, j = ((p[:, 1] - m.Z0) / m.S).astype(int), ((p[:, 0] - m.X0) / m.S).astype(int)
    k = (i >= 0) & (i < m.H) & (j >= 0) & (j < m.W) & (h < 40); top = np.zeros((m.H, m.W)); np.maximum.at(top, (i[k], j[k]), h[k])
    return top, m.grid(p[(h > .35) & (h < 2.5)]), m.grid(p[h < .35])


new, old = (surface(np.load(f)) for f in sys.argv[1:3])
top = grey_closing(np.maximum(new[0], old[0] * .95), 3); now = grey_closing(new[0], 3)      # fills the cells no return fell in, without growing the edges
hard = np.asarray(Image.open(m.OUT + '/ground-a.png'))[..., 0] / 255.; rail = np.asarray(Image.open(m.OUT + '/ground-b.png'))[..., 2] / 255.
X, Z = np.meshgrid(m.X0 + (np.arange(m.W) + .5) * m.S, m.Z0 + (np.arange(m.H) + .5) * m.S)
c, s = np.cos(np.radians(m.SHED['turn'])), np.sin(np.radians(m.SHED['turn'])); dx, dz = X - m.SHED['x'], Z - m.SHED['z']
shed = (abs(dx * c - dz * s) < 10) & (dx * s + dz * c > -3.6) & (dx * s + dz * c < 6.6)
ways = np.minimum(m.off_line(m.TRACK, X, Z) - 2.2, m.off_line(m.PATH, X, Z) - .9)
built = (hard > .5) | (rail > .4) | shed | (ways < 0)

stand = np.zeros(top.shape, bool)
for x0, z0, x1, z1 in STANDS: stand |= (X > x0) & (X < x1) & (Z > z0) & (Z < z1)
stand &= binary_closing(now > 2.5, iterations=2) & ~built
stand = binary_opening(stand); lab, n = label(stand); size = np.bincount(lab.ravel()); stand = (size[lab] > 60) & stand      # over 15 sq m
root = binary_erosion(stand)                                               # crowns overhang the edge, stems stand back from it
idx = lambda x, z: (int(np.clip((z - m.Z0) / m.S, 0, m.H - 1)), int(np.clip((x - m.X0) / m.S, 0, m.W - 1)))
near = blur(maximum_filter(new[0], 5), .8)

young = []
gap = lambda x, z: min((np.hypot(x - q[0], z - q[1]) for q in young), default=9)
def put(x, z, k, h=None):
    h = h or min(near[idx(x, z)] + GROWN, 10) * rng.uniform(.86, 1.06); young.append([round(float(x), 2), round(float(z), 2), round(float(max(h, 4.2)), 1), int(k)])
(cx, cz), t, f = PHOTO['camera'], PHOTO['turn'], PHOTO['focal']
for u, k in PHOTO['trunks']:
    a = t + np.arctan((u - 1000) / f); d = 3.
    while d < 25 and not root[idx(cx + np.cos(a) * d, cz + np.sin(a) * d)]: d += .1
    d += .7; x, z = cx + np.cos(a) * d, cz + np.sin(a) * d; put(x, z, k, min(near[idx(x, z)] + GROWN + (1.6 if k < 2 else 0), 10)); print('from the photo:', young[-1], 'at', round(d, 1), 'm')
sm = blur(new[0], .7); peak = (sm == maximum_filter(sm, 3)) & root & (new[0] > 3)                      # crowns the survey does pick out
kind = lambda: rng.choice(4, p=[.17, .16, .34, .33])
for i, j in sorted(zip(*np.nonzero(peak)), key=lambda q: -sm[q]):
    x, z = X[i, j] + rng.uniform(-.2, .2), Z[i, j] + rng.uniform(-.2, .2)
    if gap(x, z) > 1.4: put(x, z, kind())
cells = np.argwhere(root)
for i, j in rng.permutation(cells):                                                                       # and the ones between them
    x, z = X[i, j] + rng.uniform(-.25, .25), Z[i, j] + rng.uniform(-.25, .25)
    if gap(x, z) > 1.35: put(x, z, kind())
path = m.OUT + '/planting.json'; plan = json.load(open(path)); before = len(plan['trees'])
plan['trees'] = [q for q in plan['trees'] if not (stand[idx(q[0], q[1])] and q[2] < 11)]
bank = np.vectorize(lambda x, z: cv2.pointPolygonTest(np.float32(PHOTO['bramble']), (float(x), float(z)), False) >= 0)(X, Z) & ~built
front = [[round(float(X[i, j] + rng.uniform(-.25, .25)), 2), round(float(Z[i, j] + rng.uniform(-.25, .25)), 2), round(float(rng.uniform(.8, 1.25)), 2), int(rng.choice([0, 1, 8, 9]))]
         for i, j in np.argwhere(bank) if (i + j) % 2 == 0]
edge = binary_dilation(stand | bank, iterations=3); bx, bz = PHOTO['board']                               # the photo shows low bramble in front and little under the trees
plan['under'] = [[x, z, min(h, 1. if bank[idx(x, z)] else .85), k] if edge[idx(x, z)] else [x, z, h, k] for x, z, h, k in plan['under'] if np.hypot(x - bx, z - bz) > 1.4]
plan['young'] = young; plan['youngUnder'] = front; json.dump(plan, open(path, 'w'), separators=(',', ':'))
print(round(stand.sum() * m.S ** 2), 'sq m of young trees,', len(young), 'drawn;', before - len(plan['trees']), 'old ones taken out')

low = (blur(new[1] + old[1], .8) > .35 * blur(new[1] + old[1] + new[2] + old[2], .8)) & (top > .45)
shrubs = binary_opening(binary_closing(((top > .5) & (top <= 2.6)) & low, iterations=1))
claim = np.zeros(top.shape, 'uint8'); claim[shrubs] = 1; claim[(top > 2.6) & (blur(top, 1) > 2.2)] = 2; claim[blur(top, 1.5) > 10] = 3; thick = np.zeros(top.shape, bool)                                                                         # Harry: everything past the toilet end is bramble
for x, z, *_ in plan['bank'] + plan['bankDeep']: thick |= np.hypot(X - x, Z - z) < .6
claim[(bank | binary_closing(thick, iterations=2)) & (claim == 0)] = 1; claim[stand] = 2; claim[built | (np.hypot(X - bx, Z - bz) < .8)] = 0
lab, n = label(claim > 0); claim[(np.bincount(lab.ravel()) < 6)[lab]] = 0                                    # single stray returns
Image.fromarray(claim * 80).save(m.OUT + '/claim.png', optimize=True)
inside = np.vectorize(m.inside_site())(X, Z)
print({k: round(((claim == v) & inside).sum() * m.S ** 2) for k, v in CLAIM.items()}, 'sq m inside the boundary')

BIRCH = dict(leaf=(118, 142, 62), leaves=1500, clump=.0085, size=.72, h=1, rad=.0075, bark=(196, 188, 168), branch=(112, 94, 82), twig=(88, 70, 63), marks=1, wob=[.018, .1, .13, .15, .15], up=[.02, .1, -.02, -.12, -.2],
             kids=[34, 6, 4, 3], ang=[30, 34, 34, 30], len=[.17, .46, .5, .6], r=[.3, .45, .55, .7], **{'from': [.36, .2, .1, .1]})
POLE = dict(leaf=(96, 124, 58), leaves=1500, clump=.0095, size=.8, h=1, rad=.0065, bark=(118, 110, 90), branch=(100, 90, 74), twig=(96, 84, 72), wob=[.028, .08, .12, .12, .12], up=[.03, .14, .09, .03, 0],
            kids=[24, 5, 4, 3], ang=[26, 32, 32, 30], len=[.2, .45, .5, .6], r=[.42, .5, .6, .7], **{'from': [.3, .15, .1, .1]})
trees = [tree(BIRCH, size=(320, 1024)), tree(BIRCH, size=(320, 1024)), tree(POLE, size=(320, 1024)), tree(POLE, 3, size=(320, 1024))]
cv2.imwrite(m.OUT + '/young.webp', np.concatenate([q[..., [2, 1, 0, 3]] for q in trees], 1), [cv2.IMWRITE_WEBP_QUALITY, 80])
tops = json.load(open(m.OUT + '/sprites.json')); tops['young'] = [round(float(1 - np.argmax((q[..., 3] > 90).sum(1) > 1) / q.shape[0]), 3) for q in trees]
json.dump(tops, open(m.OUT + '/sprites.json', 'w'))
