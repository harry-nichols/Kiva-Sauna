"""The brambles at the shed's east end, from what Harry said on 21 Dec 2026: outside the toilet door there is a clear strip of
1.5 to 2 m, then brambles, and everything past the line of the oval plunge tubs is bramble too. They close in on the
north-east corner, as in the photo of the north wall. The LiDAR (2021 and 2024) still shows some of this open: newer growth.
  python3 make-toilet-end.py     (after make-ground-masks.py and make-planting.py)
Adds the lists "bank" (along the edge) and "bankDeep" (behind it) [x, z, height, sprite] to planting.json, and overgrows the
ground under them in ground-a.png. LINE is where the usable ground stops; tools/layout keeps the layouts inside it."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from page import BOUNDARY, ROOT, SHED, inside, local, world
OUT = ROOT + '/models/realism'
rng = np.random.default_rng(21)
HL = SHED['L'] / 2
# round the toilet end it follows the gable; from the canopy outwards it is the plunge-tub line in site metres
LINE = [(HL + .3, -4.8), (HL + .4, -1.9), (HL + 1.8, -1.8), (HL + 1.8, 3.3), local(11.74, 2.43), local(21.21, 28.46)]
bramble = LINE + [(36, 34), (36, -4.8)]


def depth(x, z):
    """Distance in from LINE."""
    p, best = np.array([x, z]), 99.
    for a, b in zip(LINE, LINE[1:]):
        a, b = np.array(a), np.array(b); t = np.clip(np.dot(p - a, b - a) / np.dot(b - a, b - a), 0, 1)
        best = min(best, float(np.hypot(*(p - a - t * (b - a)))))
    return best


bank, deep = [], []
for near, step in ((True, .72), (False, 1.05)):
    for gx in np.arange(HL + .1, 36, step):
        for gz in np.arange(-4.8, 34, step):
            x, z = gx + rng.uniform(-.42, .42) * step, gz + rng.uniform(-.42, .42) * step
            if not inside(bramble, x, z) or not inside(BOUNDARY, *world(x, z)): continue
            d = depth(x, z)
            if (d < 3) != near: continue
            back = min(1, d / 2.5)                               # low arching shoots in front, taller behind
            h = rng.uniform(.45, .7) + back * rng.uniform(.35, 1.05)
            if d < h * .8: continue                              # a bramble spreads wider than it is tall: keep it off the usable ground
            k = rng.choice([0, 1, 7, 5, 6], p=[.4, .44, .03, .07, .06])
            (bank if near else deep).append([round(float(v), 2) for v in (*world(x, z), h)] + [int(k)])
p = json.load(open(OUT + '/planting.json')); p.update(bank=bank, bankDeep=deep)
json.dump(p, open(OUT + '/planting.json', 'w'), separators=(',', ':'))

# running this twice changes nothing: the mask is only pulled down to, or up to, a fixed value
t = json.load(open(ROOT + '/terrain.json')); x0, z0 = t['ox'] - t['w'] / 2, t['oz'] - t['d'] / 2
im = Image.open(OUT + '/ground-a.png'); K = 4
m = Image.new('L', (im.width * K, im.height * K))
ImageDraw.Draw(m).polygon([((x - x0) * 2 * K, (z - z0) * 2 * K) for x, z in (world(x + .35, z) for x, z in bramble)], fill=255)
w = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2 * K)).resize(im.size, Image.BOX), float)
a = np.asarray(im).astype(float)
a[..., 0] = np.minimum(a[..., 0], 255 - w * .95); a[..., 1] = np.maximum(a[..., 1], w * .75)
Image.fromarray(np.round(a).astype('uint8')).save(OUT + '/ground-a.png', optimize=True)
print(len(bank), 'brambles along the edge,', len(deep), 'behind')
