"""The ground outside the toilet door at the shed's east gable, as Harry described it on 21 Dec 2026: a clear strip about
1.8 m wide, then brambles. They close in on the north-east corner, as in the photo of the north wall. The LiDAR (2021 and
2024) still shows open slab here, so the brambles are newer growth and their depth beyond the first metre is a guess.
  python3 make-toilet-end.py     (after make-ground-masks.py and make-planting.py)
Adds the list "bank" [x, z, height, sprite] to planting.json and overgrows the slab under it in ground-a.png."""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = ROOT + '/models/realism'
rng = np.random.default_rng(21)
C, S = np.cos(np.pi / 9), np.sin(np.pi / 9)
world = lambda x, z: (x * C + z * S, -x * S + z * C)            # shed-local metres to site metres
GABLE, CLEAR = 6.5, 1.8
EDGE = GABLE + CLEAR
bank = [(EDGE, -1.8), (EDGE, 5.6), (EDGE + 1.6, 6.1), (EDGE + 3.2, 5.2), (EDGE + 3.4, -4.6), (GABLE + .3, -4.6), (GABLE + .4, -1.9)]


def inside(x, z):
    c = False
    for a, b in zip(bank, bank[-1:] + bank[:-1]):
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


rows = []
for gx in np.arange(GABLE, EDGE + 3.6, .72):
    for gz in np.arange(-4.6, 6.2, .72):
        x, z = gx + rng.uniform(-.3, .3), gz + rng.uniform(-.3, .3)
        if not inside(x, z): continue
        back = min(1, max(0, x - EDGE) / 2.2)                    # low arching shoots in front, taller behind
        # a bramble spreads wider than it is tall, so the front ones stand back by half their width
        h = rng.uniform(.45, .7) + back * rng.uniform(.3, .75); front = h * 1.1
        if x < EDGE + front and z > -2.2: x = EDGE + front * rng.uniform(.85, 1.2)
        k = rng.choice([0, 1, 7, 5, 6], p=[.38, .42, .08, .06, .06])
        rows.append([round(float(v), 2) for v in (*world(x, z), h)] + [int(k)])
p = json.load(open(OUT + '/planting.json')); p['bank'] = rows
json.dump(p, open(OUT + '/planting.json', 'w'), separators=(',', ':'))

# running this twice changes nothing: the mask is only pulled down to, or up to, a fixed value
t = json.load(open(ROOT + '/terrain.json')); x0, z0 = t['ox'] - t['w'] / 2, t['oz'] - t['d'] / 2
im = Image.open(OUT + '/ground-a.png'); K = 4
m = Image.new('L', (im.width * K, im.height * K))
ImageDraw.Draw(m).polygon([((x - x0) * 2 * K, (z - z0) * 2 * K) for x, z in (world(x + (.35 if x == EDGE else 0), z) for x, z in bank)], fill=255)
w = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2 * K)).resize(im.size, Image.BOX), float)
a = np.asarray(im).astype(float)
a[..., 0] = np.minimum(a[..., 0], 255 - w * .9); a[..., 1] = np.maximum(a[..., 1], w * .75)
Image.fromarray(np.round(a).astype('uint8')).save(OUT + '/ground-a.png', optimize=True)
print(len(rows), 'brambles')
