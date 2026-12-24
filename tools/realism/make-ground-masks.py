"""Ground masks for the site model, from Environment Agency LiDAR point clouds (Open Government Licence).

Laser return intensity separates tarmac, slab, grass and leaf litter much as a near-infrared photo would, and the
point heights give the tree canopy. Hard-surface outlines are traced from the 2021 and 2024 intensity.

  python3 make-ground-masks.py [<pc2024.npy> <pc2021.npy>]     (made by read-lidar.py)

The point clouds are only needed for a new survey: what these scripts use of them is kept in survey.png beside this file
(R how bright the ground is, G canopy height in eighths of a metre).

Writes models/realism/ground-a.png (R hard surface, G leaf litter, B standing water) and
ground-b.png (R yard slab rather than tarmac, G baked ambient occlusion, B railway ballast), 0.5 m per pixel,
covering the same rectangle as terrain.json. make-toilet-end.py and make-gate-path.py then add to ground-a.png.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur, maximum_filter

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(HERE, '..'))
from page import ROOT, local, world

OUT, SURVEY = os.path.join(ROOT, 'models', 'realism'), os.path.join(HERE, 'survey.png')
T = json.load(open(os.path.join(ROOT, 'terrain.json')))
S = .5
W, H = int(T['w'] / S), int(T['d'] / S)
X0, Z0 = T['ox'] - T['w'] / 2, T['oz'] - T['d'] / 2
X, Z = np.meshgrid(X0 + (np.arange(W) + .5) * S, Z0 + (np.arange(H) + .5) * S)      # the middle of each pixel
HGT = np.array(T['h'], float).reshape(T['nz'], T['nx']) - T['base']

# Outlines in local metres (x east, z south of the shed centre)
TARMAC = [(-67.9, -104), (-53.5, -104.5), (-52, -80), (-50, -50), (-49.9, -36), (-33, -36.5), (-28, -31.5), (-21, -20.5), (-28, -19.8), (-49, -20),
          (-54.5, -12), (-56, -4), (-51.5, 6), (-51, 18), (-57.5, 23), (-60, 16), (-61.5, -4), (-63.5, -32), (-66, -70)]
# Tarmac apron inside the Portway gate (gate at -67.0, 7.3; photos show tarmac with the curved steel gate track)
APRON = [(-67.5, 4), (-57, 2.5), (-56.5, 11.5), (-67.5, 10.8)]
YARD = [(-18, -11.5), (-7, -14.5), (4, -8.5), (12, -2), (16.5, 3), (16, 9.5), (6, 9), (-3, 6.8), (-10, 6), (-19, 2.5), (-20.5, -4)]
# The narrow paved path from the slab to the field: the dark dip in the intensity, traced every few metres
PATH = [(4.7, 8.6), (6.5, 14.3), (8.3, 20), (10.1, 25.7), (11.8, 31.5), (13.7, 37.1), (15.5, 42.9), (17.2, 48.6), (19, 54.4), (20.8, 60.1), (22.7, 65.8),
        (24.6, 71.5), (27.7, 76.7), (31.2, 81.6), (34.7, 86.5), (38, 91.5), (41.2, 96.5), (44.6, 101.5), (52, 108)]
# The mown grass track from the tarmac by the gate round into the field: bright grass with nothing over 0.45 m standing on it, 5 m wide or more
TRACK = [(-52, 13), (-46, 14.3), (-38, 14), (-30, 14.5), (-22, 18), (-16, 24), (-10, 31), (-4, 39), (2, 47), (8, 54)]
RAIL = [(-32, -114), (-14, -81.4), (2, -57.4), (20, -25.4), (34, .6), (56, 28.6), (82, 78.6), (92, 95)]
# The yard slabs west of the shed, read off Harry's photos 1000087747 and 1000087751 (shed-local metres, by eye): grass in the joints
# between slabs [line, width], moss against the walls, and the puddles that lie between the joints and under the veranda.
at = lambda pts: [world(*p) for p in pts]
GRASS = [([(-7.2, 1.6), (-10.5, 1.9), (-15.5, 1.7)], .4), ([(-8.6, -2.4), (-12.6, -1.9)], 1.0), ([(-12.6, -1.9), (-13.4, -7.5)], .35), ([(-9.6, 5.9), (-13.5, 5.2)], .8)]
MOSS = [[(-9.6, -3.4), (-7, -4.9), (-1, -4.6), (0, -2.8), (-7, -2.8), (-7, .8), (-8.3, .6)]]
PUDDLES = [[(-14.5, 2.6), (-11, 2.4), (-6.5, 3), (-1, 3.2), (-1.5, 4.6), (-8, 5), (-13, 4.6)], [(-12, -.9), (-8.6, -.8), (-8.4, .7), (-12, 1)], [(-4.6, -5.6), (-2.4, -5.8), (-2.6, -4.8), (-4.4, -4.6)]]
# Low joints across the parking strip that hold water (dark lines in the intensity, puddles in the photos)
JOINTS = [((-66.5, -73.4), (-51, -74), 1.2), ((-63.5, -34.6), (-47, -34.6), 3)]


def pixel(x, z):
    """Row and column of a spot, or of the nearest one on the map."""
    return int(np.clip((z - Z0) / S, 0, H - 1)), int(np.clip((x - X0) / S, 0, W - 1))


def off_line(line, x, z):
    """Distance from a point, or a grid of points, to a line."""
    best = np.full(np.shape(x), 1e9)
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        u, v = bx - ax, bz - az; t = np.clip(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1)
        best = np.minimum(best, np.hypot(x - ax - u * t, z - az - v * t))
    return best


def by_shed(x, z):
    """On the shed or its veranda, or within a step of them."""
    x, z = local(x, z); return (abs(x) < 10) & (z > -3.6) & (z < 6.6)


def height(x, z):
    fx = np.clip((x - X0) / T['w'] * (T['nx'] - 1), 0, T['nx'] - 1.001)
    fz = np.clip((z - Z0) / T['d'] * (T['nz'] - 1), 0, T['nz'] - 1.001)
    i, j = fx.astype(int), fz.astype(int)
    u, v = fx - i, fz - j
    return (HGT[j, i] * (1 - u) + HGT[j, i + 1] * u) * (1 - v) + (HGT[j + 1, i] * (1 - u) + HGT[j + 1, i + 1] * u) * v


def draw(fn, ss=4):
    im = Image.new('L', (W * ss, H * ss))
    fn(ImageDraw.Draw(im), lambda pts: [((x - X0) / S * ss, (z - Z0) / S * ss) for x, z in pts], ss / S)
    return np.asarray(im.resize((W, H), Image.BOX), float) / 255


def grid(p, values=None):
    a = np.zeros((H, W))
    i, j = ((p[:, 1] - Z0) / S).astype(int), ((p[:, 0] - X0) / S).astype(int)
    m = (i >= 0) & (i < H) & (j >= 0) & (j < W)
    np.add.at(a, (i[m], j[m]), 1 if values is None else values[m])
    return a


def canopy(p):
    p = p[p[:, 4] != 7]
    h = p[:, 2] - T['base'] - height(p[:, 0], p[:, 1])
    i, j = ((p[:, 1] - Z0) / S).astype(int), ((p[:, 0] - X0) / S).astype(int)
    m = (i >= 0) & (i < H) & (j >= 0) & (j < W) & (h < 40)
    c = np.zeros((H, W))
    np.maximum.at(c, (i[m], j[m]), h[m])
    return maximum_filter(c, 3)


def save(path, *c):
    Image.fromarray(np.clip(np.stack(c, -1), 0, 255).astype('uint8')).save(path, optimize=True)


def survey(p24, p21):
    """Keeps what these scripts use of the point clouds."""
    a, b = np.load(p24), np.load(p21)
    refl = np.zeros((H, W))
    for p in (a, b):
        g = p[np.isin(p[:, 4], (2, 3))]
        r = blur(grid(g, g[:, 3]), 1) / np.maximum(blur(grid(g), 1), 1e-3)
        lo, hi = np.percentile(r[r > 0], [2, 98])
        refl += np.clip((r - lo) / (hi - lo), 0, 1) / 2
    save(SURVEY, refl * 255 + .5, np.maximum(canopy(a), canopy(b) * .9) * 8 + .5, np.zeros((H, W)))


def surveyed():
    """How bright the ground is, 0 to 1, and how high the canopy, in metres."""
    a = np.asarray(Image.open(SURVEY), float)
    return a[..., 0] / 255, a[..., 1] / 8


def surfaces():
    """Hard ground, the part of it that is slab rather than tarmac, and the railway's ballast, 0 to 1."""
    tarmac = draw(lambda d, f, k: [d.polygon(f(TARMAC), fill=255), d.polygon(f(APRON), fill=255)])
    yard = draw(lambda d, f, k: d.polygon(f(YARD), fill=255))
    path = draw(lambda d, f, k: d.line(f(PATH), fill=255, width=int(1.6 * k), joint='curve'))
    rail = draw(lambda d, f, k: d.line(f(RAIL), fill=255, width=int(6 * k), joint='curve'))
    grass = draw(lambda d, f, k: [d.line(f(at(p)), fill=255, width=int(w * k), joint='curve') for p, w in GRASS])
    moss = draw(lambda d, f, k: [d.polygon(f(at(p)), fill=255) for p in MOSS])
    hard = blur(np.maximum.reduce([tarmac, yard, path]), .9)
    return hard * (1 - .95 * np.clip(blur(grass, .45) * 1.35, 0, 1)) * (1 - .5 * blur(moss, .8)), np.maximum(yard, path), rail


def main(*clouds):
    if clouds: survey(*clouds)
    (refl, chm), (hard, slab, rail) = surveyed(), surfaces()
    litter = blur(np.clip((chm - 1.2) / 2.5, 0, 1), 2) * .75 + np.clip(.55 - blur(refl, 1.5), 0, .55) * .8
    y = height(X, Z)
    hollow = np.clip((blur(y, 10) - blur(y, 1.5)) / .12, 0, 1)
    wetline = draw(lambda d, f, k: [d.line(f([p, q]), fill=255, width=int(w * k)) for p, q, w in JOINTS])
    puddle = draw(lambda d, f, k: [d.polygon(f(at(p)), fill=255) for p in PUDDLES])
    pool = np.maximum.reduce([hollow * .5, blur(wetline, 1), np.clip(blur(puddle, .7) * 1.5, 0, 1)]) * hard
    shed = draw(lambda d, f, k: d.polygon(f(at([(-7.2, -3), (7.2, -3), (7.2, 6), (-9.4, 6), (-9.4, 2.7), (-7.2, 2.7)])), fill=255))
    ao = (1 - .42 * blur(np.clip(chm / 5, 0, 1), 3)) * (1 - .55 * blur(shed, 2.2))
    save(os.path.join(OUT, 'ground-a.png'), hard * 255, litter * 255, pool * 255)
    save(os.path.join(OUT, 'ground-b.png'), blur(slab, .9) * 255, ao * 255, blur(rail, 1) * 255)


if __name__ == '__main__':
    main(*sys.argv[1:])
