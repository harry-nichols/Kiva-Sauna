"""Heights and ground masks for the stills, from the site's own data: terrain.json, ground-a/b.png (LiDAR) and the
woodchip outlines in index.html. Site metres: x = east, z = south."""
import json
import os
import re

import numpy as np
from PIL import Image

REPO = os.environ.get('SITE_REPO') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))   # SITE_REPO: try another branch's planting
RES = .05   # metres per mask pixel


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Site:
    def __init__(self, phase):
        self.t = t = json.load(open(f'{REPO}/terrain.json')); self.html = html = open(f'{REPO}/index.html').read()
        self.h = np.array(t['h'], np.float32).reshape(t['nz'], t['nx']) - t['base']
        self.x0, self.z0 = t['ox'] - t['w'] / 2, t['oz'] - t['d'] / 2
        num = lambda name, key: float(re.search(rf'const {name}=\{{[^}}]*?\b{key}:(-?[\d.]+)', html).group(1))
        S = {k: num('SHED', k) for k in ('L', 'W', 'x', 'z', 'turn')}; V = {k: num('VERANDA', k) for k in ('west', 'depth')}
        self.c, self.s = np.cos(np.radians(S['turn'])), np.sin(np.radians(S['turn'])); self.shed = S
        west, front = -S['L'] / 2 - V['west'] - .6, S['W'] / 2 + V['depth'] + .45
        self.veranda = [self.local(*p) for p in ((west, S['W'] / 2 - .6), (S['L'] / 2 + .4, S['W'] / 2 - .6), (S['L'] / 2 + .4, front), (west, front))]
        self.house = [self.local(*p) for p in ((-S['L'] / 2 - .1, -S['W'] / 2 - .1), (S['L'] / 2 + .1, -S['W'] / 2 - .1), (S['L'] / 2 + .1, S['W'] / 2), (-S['L'] / 2 - .1, S['W'] / 2))]
        chips = json.loads(re.search(r'const CHIP=(\{.*?\});', html).group(1)).get(phase) or []
        self.chips = [chips] if chips and isinstance(chips[0][0], (int, float)) else chips
        self.road = json.loads(re.search(r'const PORTWAY=(\[\[.*?\]\]);', html).group(1))
        self.phase = phase

    def local(self, x, z):
        """Shed-local metres to site metres."""
        return self.shed['x'] + x * self.c + z * self.s, self.shed['z'] - x * self.s + z * self.c

    def height(self, x, z):
        x, z = np.asarray(x, float), np.asarray(z, float); t = self.t
        fx = np.clip((x - self.x0) / t['w'] * (t['nx'] - 1), 0, t['nx'] - 1.001); fz = np.clip((z - self.z0) / t['d'] * (t['nz'] - 1), 0, t['nz'] - 1.001)
        i, j = fx.astype(int), fz.astype(int); u, v = fx - i, fz - j; H = self.h
        near = (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v
        # beyond the survey: gentle wooded slopes, as the website draws them (suggested, not surveyed)
        k = smooth(110, 260, np.hypot(x, z)); hill = np.where(x > 0, 40 * smooth(110, 480, x), 38 * smooth(230, 520, -x))
        return near * (1 - k) + (hill - 3 + 3 * np.sin(x * .013) * np.cos(z * .011)) * k

    def masks(self, cache):
        """Three RGB images over the terrain rectangle: (hard, moss, litter), (woodchip, veranda slab, wet), (cracks, trodden, shade)."""
        names = [f'{cache}/mask-{self.phase}-{k}.png' for k in range(3)]
        w, h = int(self.t['w'] / RES), int(self.t['d'] / RES); rng = np.random.default_rng(5)
        if not all(map(os.path.exists, names)):
            up = lambda a, m=Image.BICUBIC: np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), m))
            noise = lambda cell: up(rng.random((max(2, int(self.t['d'] / cell)), max(2, int(self.t['w'] / cell)))))
            fbm = lambda c: noise(c) * .5 + noise(c / 2.1) * .27 + noise(c / 4.3) * .15 + noise(c / 9) * .08
            A, B = (np.asarray(Image.open(f'{REPO}/models/realism/ground-{k}.png').convert('RGB'), np.float32) / 255 for k in 'ab')
            a, b = [up(A[..., k]) for k in range(3)], [up(B[..., k]) for k in range(3)]
            n1, n2, n3 = fbm(2.9), fbm(.6), fbm(.17)
            hard = smooth(.36, .62, a[0] + (n2 - .5) * .7 + (n3 - .5) * .3)
            moss = np.maximum(smooth(.93, .5, a[0]) * smooth(.1, .35, a[0]), b[0] * smooth(.56, .72, n1 + .12 * n3) * .95) * smooth(.3, .62, n2 + .1) * hard
            litter = smooth(.22, .7, a[1] + .1 + (n1 - .5) * .8 + (n2 - .5) * .5) * (1 - hard)
            trail = (1 - hard) * smooth(.12, .42, a[2] + (n2 - .5) * .2); litter *= 1 - trail * .9
            wet = hard * smooth(.68, .84, a[2] * .55 + n1 * .75 + b[0] * .06)
            chip, slab = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
            chip = smooth(-.22, .22, self.inside_by(self.chips, w, h) + (n2 - .5) * .5 + (n3 - .5) * .35) if self.chips else chip
            slab = smooth(-.12, .10, self.inside_by([self.veranda], w, h) + (n2 - .5) * .22 + (n3 - .5) * .12)
            crack = self.cracks(rng, w, h) * hard * (1 - chip)
            wet = wet * (1 - chip) * (1 - .55 * slab); hard, moss, litter = hard * (1 - chip), moss * (1 - chip) * (1 - slab), litter * (1 - chip) * (1 - slab)
            for n, rgb in zip(names, ((hard, moss, litter), (chip, slab, wet), (crack, trail, b[1]))):
                Image.fromarray((np.stack(rgb, -1).clip(0, 1) * 255).astype(np.uint8)).save(n)
        self.m = [np.asarray(Image.open(n)) for n in names]
        return names

    def inside_by(self, polys, w, h):
        """Distance inside the nearest outline in metres (negative outside), worked out on a coarse grid."""
        q = 4; xs = self.x0 + (np.arange(w // q) + .5) * RES * q; zs = self.z0 + (np.arange(h // q) + .5) * RES * q; X, Z = np.meshgrid(xs, zs)
        best = np.full(X.shape, -9.)
        for p in polys:
            best = np.maximum(best, signed(X, Z, p))
        return np.asarray(Image.fromarray(best.astype(np.float32)).resize((w, h), Image.BILINEAR))

    def cracks(self, rng, w, h):
        from PIL import ImageDraw
        im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
        for _ in range(520):
            x, z = rng.uniform(0, w), rng.uniform(0, h); a = rng.uniform(0, 6.28); pts = [(x, z)]
            for _ in range(rng.integers(20, 90)):
                a += rng.normal(0, .35); x += np.cos(a) * 3; z += np.sin(a) * 3; pts.append((x, z))
            d.line(pts, fill=int(rng.integers(110, 255)), width=1)
        return np.asarray(im, np.float32) / 255

    def at(self, k, c, x, z):
        i = ((np.asarray(x) - self.x0) / RES).astype(int); j = ((np.asarray(z) - self.z0) / RES).astype(int); m = self.m[k]
        ok = (i >= 0) & (j >= 0) & (i < m.shape[1]) & (j < m.shape[0])
        return np.where(ok, m[j.clip(0, m.shape[0] - 1), i.clip(0, m.shape[1] - 1), c] / 255., 0)


def signed(X, Z, p):
    d = np.full(X.shape, 1e9); ins = np.zeros(X.shape, bool)
    for (ax, az), (bx, bz) in zip(p, p[1:] + p[:1]):
        ex, ez = bx - ax, bz - az; t = np.clip(((X - ax) * ex + (Z - az) * ez) / (ex * ex + ez * ez + 1e-9), 0, 1)
        d = np.minimum(d, np.hypot(X - ax - t * ex, Z - az - t * ez))
        if az != bz:
            ins ^= ((az > Z) != (bz > Z)) & (X < ex * (Z - az) / (bz - az) + ax)
    return np.where(ins, d, -d)
