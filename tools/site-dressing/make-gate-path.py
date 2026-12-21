"""The grass path from the veranda, through the gap in the bushes, to the Portway gate, as it is today.
  python3 make-gate-path.py     (after make-ground-masks.py, make-planting.py and place-gate.py)
Drops the undergrowth on the path from planting.json, adds the bushes that frame it as the list "gap" [x, z, height, cell],
and in ground-a.png clears its leaf litter and marks it in the blue channel (standing water on hard surfaces, trodden grass
everywhere else). Running it twice changes nothing.

Where it comes from: Harry's photos show a strip of short grass that leaves the veranda's outer corner, follows the foot of the
trees beside the slab, and runs through the gap to the road. The line
is the open, grassy ground between the bushes in the 2021 and 2024 Environment Agency LiDAR points: bright
ground returns, with nothing over 0.6 m above them. The last stretch, from the tarmac to the gate, is the way in and has no
line of its own.
It also marks the wide grass track from the gate to the field, TRACK in tools/realism/make-ground-masks.py."""
import importlib.util
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = ROOT + '/models/realism'
# [x east, z south] in site metres, from the veranda's outer west corner to the edge of the tarmac
PATH = [(-6.4, 5.4), (-10, 4.5), (-14, 4.0), (-17.5, 2.6), (-20.5, 2.3), (-24.3, 3.7), (-29.5, 5.6), (-33, 8.2), (-39, 12.2), (-46, 13.3), (-50.2, 11.8)]
WIDTH = 1.5                                                      # from Harry, 21 Dec 2026. The LiDAR shows 2 to 3 m between bushes
# The bushes either side that make the gap: [x, z, height], two rows deep, where the LiDAR has scrub or trees standing over
# 1.6 m within 1.2 m of the spot. Heights are the LiDAR's, held to 5 m because the tall trees are planted already,
# and lower beside the path where a full-size bush would cover it.
SCRUB = [(-20.7, -0.9, 2.3), (-22.3, 0.0, 2.8), (-24.0, 1.0, 2.6), (-25.5, 1.7, 2.1), (-31.2, 3.7, 3.6), (-33.0, 4.9, 2.8), (-34.5, 5.9, 1.8),
         (-36.0, 6.9, 2.8), (-37.6, 8.0, 4.2), (-39.1, 9.1, 2.8), (-40.1, 9.6, 1.7), (-41.6, 9.9, 3.0), (-43.4, 10.2, 2.0), (-45.3, 10.5, 2.1),
         (-47.6, 9.9, 1.6), (-21.7, -2.7, 2.6), (-23.4, -1.8, 2.4), (-25.0, -0.8, 3.1), (-26.3, -0.2, 2.6), (-27.9, 0.3, 2.4), (-29.7, 0.8, 5.0),
         (-32.3, 1.9, 5.0), (-34.2, 3.2, 5.0), (-35.7, 4.2, 5.0), (-37.1, 5.2, 5.0), (-38.7, 6.2, 5.0), (-40.3, 7.3, 5.0), (-40.8, 7.6, 5.0),
         (-41.9, 7.8, 5.0), (-43.8, 8.1, 3.9), (-45.6, 8.4, 3.2), (-45.4, 8.4, 3.1), (-46.9, 7.9, 3.0), (-21.8, 4.8, 2.2), (-23.7, 5.8, 2.8),
         (-25.5, 6.7, 2.6), (-27.3, 7.4, 2.3), (-40.7, 15.2, 2.3), (-20.8, 6.6, 3.1), (-22.8, 7.7, 3.4), (-24.8, 8.6, 3.6), (-26.6, 9.4, 2.9),
         (-27.4, 9.9, 2.8), (-28.5, 10.8, 2.6), (-37.8, 16.7, 2.2), (-40.4, 17.3, 4.1), (-6.8, 7.2, 4.0), (-8.7, 6.7, 4.2), (-10.4, 6.3, 3.0),
         (-12.2, 6.1, 4.1), (-14.3, 5.8, 3.8), (-16.3, 5.1, 3.7), (-17.9, 4.5, 4.2), (-7.4, 9.2, 4.5), (-9.2, 8.8, 5.0), (-10.8, 8.4, 4.6),
         (-12.5, 8.2, 5.0), (-14.8, 7.8, 4.3), (-17.1, 7.0, 4.7), (-18.4, 6.5, 5.0)]


def spaced(step=.1):
    p = np.array(PATH); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    t = np.arange(0, s[-1] + step, step)
    q = np.stack([np.interp(t, s, p[:, k]) for k in range(2)], 1)
    k = np.ones(21) / 21                                         # rounds the corners over 2 m
    q[10:-10] = np.stack([np.convolve(q[:, c], k, 'valid') for c in range(2)], 1)
    return q


line = spaced()


def on_path(x, z, reach):
    d = np.hypot(line[:, 0] - x, line[:, 1] - z)
    return bool(d.min() < WIDTH / 2 + reach)


p = json.load(open(OUT + '/planting.json')); n = len(p['under'])
p['under'] = [r for r in p['under'] if not on_path(r[0], r[1], .15 + .6 * r[2])]   # a bramble is wider than it is tall
rng = np.random.default_rng(3); p['gap'] = []
for x, z, h in SCRUB:
    room = np.hypot(line[:, 0] - x, line[:, 1] - z).min() - WIDTH / 2
    if room < .4: continue
    p['gap'].append([x, z, round(float(min(h, 2 * room + .2)), 1), int(rng.integers(3))])   # as wide as they are tall, so kept off the path
json.dump(p, open(OUT + '/planting.json', 'w'), separators=(',', ':'))

sp = importlib.util.spec_from_file_location('m', ROOT + '/tools/realism/make-ground-masks.py'); masks = importlib.util.module_from_spec(sp); sp.loader.exec_module(masks)
t = json.load(open(ROOT + '/terrain.json')); x0, z0 = t['ox'] - t['w'] / 2, t['oz'] - t['d'] / 2
im = Image.open(OUT + '/ground-a.png'); K = 8


def strip(widen, soft):
    m = Image.new('L', (im.width * K, im.height * K)); d = ImageDraw.Draw(m)
    for x, z in line:
        cx, cz, r = (x - x0) * 2 * K, (z - z0) * 2 * K, WIDTH * widen * K
        d.ellipse((cx - r, cz - r, cx + r, cz + r), fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(soft * K)).resize(im.size, Image.BOX), float) / 255


a = np.asarray(im).astype(float)
edge, middle = strip(1.1, .6), strip(.4, .5)                    # the whole strip, and the worn line down its middle
a[..., 0] = np.minimum(a[..., 0], 255 * (1 - edge))             # grass, not slab, between the yard and the trees
a[..., 1] = np.minimum(a[..., 1], 255 * (1 - edge))
off_hard = np.clip(1 - a[..., 0] / 255 * 2.5, 0, 1)              # the blue channel means puddles on hard surfaces: fade out before them
mark = 255 * (edge * .5 + middle * .5) * off_hard
a[..., 2] = np.maximum(a[..., 2], mark)
# the grass track: short grass about 4 m wide, with two faint wheel lines 1.8 m apart
gx, gz = np.meshgrid(x0 + (np.arange(im.width) + .5) / 2, z0 + (np.arange(im.height) + .5) / 2); far = masks.off_line(masks.TRACK, gx, gz)
grass = np.clip((2.4 - far) / .6, 0, 1); off_hard = np.clip(1 - a[..., 0] / 255 * 2.5, 0, 1)
a[..., 1] = np.minimum(a[..., 1], 255 * (1 - grass))
a[..., 2] = np.maximum(a[..., 2], 255 * (.42 * grass + .2 * np.exp(-((far - .9) / .35) ** 2)) * off_hard)
Image.fromarray(np.round(a).astype('uint8')).save(OUT + '/ground-a.png', optimize=True)
print(n - len(p['under']), 'plants dropped,', round(len(line) * .1), 'm of path')
