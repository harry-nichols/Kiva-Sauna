"""Ground masks for the site model, from Environment Agency LiDAR point clouds (Open Government Licence).

Laser return intensity separates tarmac, slab, grass and leaf litter much as a near-infrared photo would, and the
point heights give the tree canopy. Hard-surface outlines are traced from the 2021 and 2024 intensity.

  python3 make-ground-masks.py <pc2024.npy> <pc2021.npy>     (made by read-lidar.py)

Writes models/realism/ground-a.png (R hard surface, G leaf litter, B standing water) and
ground-b.png (R yard slab rather than tarmac, G baked ambient occlusion, B railway ballast), 0.5 m per pixel,
covering the same rectangle as terrain.json.
"""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur, maximum_filter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'models', 'realism')
T = json.load(open(os.path.join(ROOT, 'terrain.json')))
S = .5
W, H = int(T['w'] / S), int(T['d'] / S)
X0, Z0 = T['ox'] - T['w'] / 2, T['oz'] - T['d'] / 2
HGT = np.array(T['h'], float).reshape(T['nz'], T['nx']) - T['base']

# Outlines in local metres (x east, z south of the shed centre)
TARMAC = [(-67.9, -104), (-53.5, -104.5), (-52, -80), (-50, -50), (-49.9, -36), (-33, -36.5), (-28, -31.5), (-21, -20.5), (-28, -19.8), (-49, -20),
          (-54.5, -12), (-56, -4), (-51.5, 6), (-51, 18), (-57.5, 23), (-60, 16), (-61.5, -4), (-63.5, -32), (-66, -70)]
# Tarmac apron inside the Portway gate (gate at -67.0, 7.3; photos show tarmac with the curved steel gate track)
APRON = [(-67.5, 4), (-57, 2.5), (-56.5, 11.5), (-67.5, 10.8)]
YARD = [(-18, -11.5), (-7, -14.5), (4, -8.5), (12, -2), (16.5, 3), (16, 9.5), (6, 9), (-3, 6.8), (-10, 6), (-19, 2.5), (-20.5, -4)]
PATH = [(4.5, 9), (11, 24.6), (18, 48.6), (24, 66.6), (34, 84.6), (46, 100.6), (56, 108)]
RAIL = [(-32, -114), (-14, -81.4), (2, -57.4), (20, -25.4), (34, .6), (56, 28.6), (82, 78.6), (92, 95)]
# Low joints across the parking strip that hold water (dark lines in the intensity, puddles in the photos)
SHED = {k: float(v) for k, v in re.findall(r'(\w+):(-?[\d.]+)', re.search(r'const SHED=\{(.*?)\}', open(os.path.join(ROOT, 'index.html'), encoding='utf8').read())[1])}
_c, _s = np.cos(np.radians(SHED['turn'])), np.sin(np.radians(SHED['turn']))
at = lambda pts: [(SHED['x'] + x * _c + z * _s, SHED['z'] - x * _s + z * _c) for x, z in pts]     # shed-local metres to site metres
# The yard slabs west of the shed, read off Harry's photos 1000087747 and 1000087751 (shed-local metres, by eye): grass in the joints
# between slabs [line, width], moss against the walls, and the puddles that lie between the joints and under the veranda.
GRASS = [([(-7.2, 1.6), (-10.5, 1.9), (-15.5, 1.7)], .4), ([(-8.6, -2.4), (-12.6, -1.9)], 1.0), ([(-12.6, -1.9), (-13.4, -7.5)], .35), ([(-9.6, 5.9), (-13.5, 5.2)], .8)]
MOSS = [[(-9.6, -3.4), (-7, -4.9), (-1, -4.6), (0, -2.8), (-7, -2.8), (-7, .8), (-8.3, .6)]]
PUDDLES = [[(-14.5, 2.6), (-11, 2.4), (-6.5, 3), (-1, 3.2), (-1.5, 4.6), (-8, 5), (-13, 4.6)], [(-12, -.9), (-8.6, -.8), (-8.4, .7), (-12, 1)], [(-4.6, -5.6), (-2.4, -5.8), (-2.6, -4.8), (-4.4, -4.6)]]
JOINTS = [((-66.5, -73.4), (-51, -74), 1.2), ((-63.5, -34.6), (-47, -34.6), 3)]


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


def main(p24, p21):
    a, b = np.load(p24), np.load(p21)
    refl = np.zeros((H, W))
    for p in (a, b):
        g = p[np.isin(p[:, 4], (2, 3))]
        r = blur(grid(g, g[:, 3]), 1) / np.maximum(blur(grid(g), 1), 1e-3)
        lo, hi = np.percentile(r[r > 0], [2, 98])
        refl += np.clip((r - lo) / (hi - lo), 0, 1) / 2
    chm = np.maximum(canopy(a), canopy(b) * .9)
    tarmac = draw(lambda d, f, k: [d.polygon(f(TARMAC), fill=255), d.polygon(f(APRON), fill=255)])
    yard = draw(lambda d, f, k: d.polygon(f(YARD), fill=255))
    path = draw(lambda d, f, k: d.line(f(PATH), fill=255, width=int(1.2 * k), joint='curve'))
    rail = draw(lambda d, f, k: d.line(f(RAIL), fill=255, width=int(6 * k), joint='curve'))
    wetline = draw(lambda d, f, k: [d.line(f([p, q]), fill=255, width=int(w * k)) for p, q, w in JOINTS])
    hard = blur(np.maximum.reduce([tarmac, yard, path]), .9)
    grass = draw(lambda d, f, k: [d.line(f(at(p)), fill=255, width=int(w * k), joint='curve') for p, w in GRASS])
    moss = draw(lambda d, f, k: [d.polygon(f(at(p)), fill=255) for p in MOSS])
    hard = hard * (1 - .95 * np.clip(blur(grass, .45) * 1.35, 0, 1)) * (1 - .5 * blur(moss, .8))
    litter = blur(np.clip((chm - 1.2) / 2.5, 0, 1), 2) * .75 + np.clip(.55 - blur(refl, 1.5), 0, .55) * .8
    X, Z = np.meshgrid(X0 + (np.arange(W) + .5) * S, Z0 + (np.arange(H) + .5) * S)
    y = height(X, Z)
    hollow = np.clip((blur(y, 10) - blur(y, 1.5)) / .12, 0, 1)
    puddle = draw(lambda d, f, k: [d.polygon(f(at(p)), fill=255) for p in PUDDLES])
    pool = np.maximum.reduce([hollow * .5, blur(wetline, 1), np.clip(blur(puddle, .7) * 1.5, 0, 1)]) * hard
    shed = draw(lambda d, f, k: d.polygon(f(at([(-7.2, -3), (7.2, -3), (7.2, 6), (-9.4, 6), (-9.4, 2.7), (-7.2, 2.7)])), fill=255))
    ao = (1 - .42 * blur(np.clip(chm / 5, 0, 1), 3)) * (1 - .55 * blur(shed, 2.2))
    save = lambda n, *c: Image.fromarray((np.clip(np.stack(c, -1), 0, 1) * 255).astype('uint8')).save(os.path.join(OUT, n), optimize=True)
    os.makedirs(OUT, exist_ok=True)
    save('ground-a.png', hard, litter, pool)
    save('ground-b.png', blur(np.maximum(yard, path), .9), ao, blur(rail, 1))
    np.savez('/tmp/ground-debug.npz', refl=refl, chm=chm, hard=hard, rail=rail)


if __name__ == '__main__':
    main(*sys.argv[1:3])
