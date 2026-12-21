"""Winter plant sprites for the site model.
  python3 make-plants.py <folder with Poly Haven <asset>_d.jpg and <asset>_a.png at 1k>
trees.webp: 6 bare winter trees grown in code (birch x2, sapling x2, ash, ivy-clad ash), 512 x 1024 cells.
plants.webp: 8 undergrowth sprites, 512 px cells; leaves and grass blades are Poly Haven CC0 scans (nettle_plant,
shrub_03, weed_plant_02, grass_medium_02), arranged here to look like the bramble, moss-edge grass and scrub in the photos."""
import os, sys
import cv2
import numpy as np
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'realism')
rng = np.random.default_rng(11)
SS = 3


def grow(p, d, length, rad, level, spec, out, t=0):
    n = max(3, int(5 - level)) if level else 14
    pts = [p]
    for k in range(n):
        d = d + rng.normal(0, spec['wob'][level], 3) + np.array([0, spec['up'][level], 0])
        d /= np.linalg.norm(d)
        q = p + d * length / n
        f0, f1 = k / n, (k + 1) / n
        out.append((p, q, rad * (1 - .85 * f0), rad * (1 - .85 * f1), level))
        p = q
        pts.append((p, d.copy(), f1))
    if level + 1 >= len(spec['kids']) + 1 or level >= len(spec['kids']):
        return
    for _ in range(spec['kids'][level]):
        f = rng.uniform(spec['from'][level], 1)
        q, dd, f1 = pts[1 + min(n - 1, int(f * n))]
        side = rng.normal(size=3); side -= side @ dd * dd; side /= np.linalg.norm(side)
        a = np.radians(rng.normal(spec['ang'][level], 9))
        nd = dd * np.cos(a) + side * np.sin(a)
        grow(q, nd, length * spec['len'][level] * (1.15 - .75 * f) * rng.uniform(.75, 1.2), rad * spec['r'][level] * (1.1 - .6 * f), level + 1, spec, out)


def tree(spec, stems=1, ivy=False):
    W, H = 512 * SS, 1024 * SS
    segs = []
    for s in range(stems):
        base = np.array([rng.normal(0, .035) * (stems > 1), 0, rng.normal(0, .03) * (stems > 1)])
        d = np.array([rng.normal(0, .1 if stems > 1 else .02), 1, rng.normal(0, .08)])
        grow(base, d / np.linalg.norm(d), spec['h'] * (rng.uniform(.65, 1) if stems > 1 else 1), spec['rad'] * (1 if stems == 1 else .55), 0, spec, segs)
    top = max(max(a[1], b[1]) for a, b, *_ in segs)
    wid = max(max(abs(a[0]), abs(b[0])) for a, b, *_ in segs)
    k = min(H * .985 / top, W * .49 / wid)
    img = np.zeros((H, W, 3), 'float32'); al = np.zeros((H, W), 'uint8')
    rgb = np.zeros((H, W, 3), 'uint8')
    segs.sort(key=lambda s: s[0][2] + s[1][2])
    P = lambda v: (int((W / 2 + v[0] * k) * 16), int((H - 4 - v[1] * k) * 16))
    for a, b, r0, r1, lv in segs:
        c = np.array(spec['bark'] if lv == 0 else spec['branch'] if lv == 1 else spec['twig'], float)
        c = c * (.72 + .55 * np.clip((a[2] + .25) * 1.6, 0, 1)) * rng.uniform(.85, 1.15)
        w = max(1.1, (r0 + r1) * k)
        cv2.line(rgb, P(a), P(b), c.tolist(), int(round(w)), cv2.LINE_8, 4)
        cv2.line(al, P(a), P(b), 255, int(round(w)), cv2.LINE_8, 4)
        if lv == 0 and w > 6 * SS / 3:   # shade the trunk round, light from the upper left
            o = int(w * .28 * 16)
            pa, pb = P(a), P(b)
            cv2.line(rgb, (pa[0] + o, pa[1]), (pb[0] + o, pb[1]), (c * .55).tolist(), max(1, int(w * .4)), cv2.LINE_8, 4)
            cv2.line(rgb, (pa[0] - o, pa[1]), (pb[0] - o, pb[1]), np.minimum(c * 1.15, 255).tolist(), max(1, int(w * .2)), cv2.LINE_8, 4)
            if spec.get('marks'):
                for _ in range(5):
                    f = rng.random(); m = [int(pa[i] + (pb[i] - pa[i]) * f) for i in (0, 1)]; ln = int(w * rng.uniform(.1, .45) * 16)
                    cv2.line(rgb, (m[0] - ln, m[1]), (m[0] + ln, m[1]), (48, 42, 38), max(1, SS - 1), cv2.LINE_8, 4)
    if ivy:
        leaf = [s for s in segs if s[4] <= 1 and s[0][1] < top * .8]
        for _ in range(9000):
            a, b, r0, r1, lv = leaf[rng.integers(len(leaf))]
            if lv == 1 and rng.random() < .55: continue
            f = rng.random(); v = a + (b - a) * f
            sp = (.016 if lv == 0 else .012) * (1.2 - v[1] / top * .7)
            x, y = (W / 2 + (v[0] + rng.normal(0, sp)) * k), (H - 4 - (v[1] + rng.normal(0, sp)) * k)
            g = rng.uniform(.45, 1.25); c = (52 * g, 66 * g, 34 * g)
            e = ((x, y), (rng.uniform(5, 13), rng.uniform(4, 9)), rng.uniform(0, 180))
            cv2.ellipse(rgb, e, c, -1); cv2.ellipse(al, e, 255, -1)
    return finish(rgb, al, (512, 1024))


def finish(rgb, al, size):
    a = cv2.resize(al, size, interpolation=cv2.INTER_AREA).astype('float32') / 255
    c = cv2.resize((rgb * (al[..., None] > 0)).astype('float32'), size, interpolation=cv2.INTER_AREA) / np.maximum(a, 1e-3)[..., None]
    # spread colour outwards so mipmaps don't darken the edges
    acc, wt = c * a[..., None], a.copy()
    for s in (3, 9, 31):
        wb = cv2.GaussianBlur(a, (0, 0), s) + 1e-5; cb = cv2.GaussianBlur(c * a[..., None], (0, 0), s) / wb[..., None]
        m = np.clip(1 - wt * 8, 0, 1)[..., None]; acc = acc + cb * m * .999; wt = np.maximum(wt, np.clip(wb * 20, 0, 1) * m[..., 0] * .2)
        if s == 3: fill = cb.copy(); have = np.clip(wb * 30, 0, 1)
        else: fill = fill * have[..., None] + cb * (1 - have[..., None]); have = np.clip(have + wb * 30, 0, 1)
    c = np.where(a[..., None] > .04, c, fill)
    return np.dstack([np.clip(c, 0, 255), np.clip(a * 1.25, 0, 1) * 255]).astype('uint8')


BIRCH = dict(h=1, rad=.011, bark=(184, 175, 156), branch=(112, 94, 82), twig=(88, 70, 63), marks=1, wob=[.03, .1, .13, .15, .15], up=[.02, .06, -.03, -.14, -.22],
             kids=[44, 7, 5, 3], ang=[36, 36, 34, 30], len=[.3, .46, .5, .6], r=[.3, .45, .55, .7], **{'from': [.14, .2, .1, .1]})
SAPL = dict(h=1, rad=.009, bark=(112, 100, 84), branch=(98, 86, 72), twig=(98, 84, 73), wob=[.05, .09, .12, .12, .12], up=[.03, .1, .07, .03, 0],
            kids=[20, 6, 4, 3], ang=[32, 34, 32, 30], len=[.34, .45, .5, .6], r=[.42, .5, .6, .7], **{'from': [.08, .15, .1, .1]})
ASH = dict(h=.7, rad=.017, bark=(104, 100, 88), branch=(92, 86, 75), twig=(86, 75, 67), wob=[.05, .1, .14, .16, .16], up=[.02, .1, .09, .06, .03],
           kids=[24, 9, 7, 7], ang=[40, 40, 38, 34], len=[.62, .52, .5, .62], r=[.46, .42, .42, .5], **{'from': [.16, .2, .12, .1]})
cells = [tree(BIRCH), tree(BIRCH), tree(SAPL, 3), tree(SAPL, 6), tree(ASH), tree(ASH, 1, True)]
cv2.imwrite(OUT + '/trees.webp', np.concatenate([c[..., [2, 1, 0, 3]] for c in cells], 1), [cv2.IMWRITE_WEBP_QUALITY, 80])


# ---- undergrowth ----
def cut(asset, boxes):
    d = cv2.imread(f'{SRC}/{asset}_d.jpg')[..., ::-1]; a = cv2.imread(f'{SRC}/{asset}_a.png', 0)
    d = cv2.resize(d, (1024, 1024)); a = cv2.resize(a, (1024, 1024)); r = []
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 128).astype('uint8'))
    for x, y in boxes:
        i = lab[y, x]
        if not i: print('no part at', asset, x, y); continue
        X, Y, w, h = st[i][:4]; r.append(np.dstack([d[Y:Y + h, X:X + w], (lab[Y:Y + h, X:X + w] == i) * 255]).astype('uint8'))
    return r


def paste(rgb, al, s, x, y, size, rot, tint, sq=1.):
    h, w = s.shape[:2]; k = size / max(h, w); R = int(size) + 2
    M = cv2.getRotationMatrix2D((w / 2, h / 2), rot, k); M[:, 2] += [R - w / 2, R - h / 2]; M[1] *= sq; M[1, 2] += R * (1 - sq)
    o = cv2.warpAffine(s, M, (2 * R, 2 * R), flags=cv2.INTER_AREA)
    x0, y0 = int(x) - R, int(y) - R; H, W = al.shape
    a, b, c, e = max(0, -x0), max(0, -y0), min(2 * R, W - x0), min(2 * R, H - y0)
    if c <= a or e <= b: return
    o = o[b:e, a:c]; m = o[..., 3] > 110
    rgb[y0 + b:y0 + e, x0 + a:x0 + c][m] = np.clip(o[..., :3][m] * tint, 0, 255); al[y0 + b:y0 + e, x0 + a:x0 + c][m] = 255


def parts(asset, lo, hi):
    a = cv2.resize(cv2.imread(f'{SRC}/{asset}_a.png', 0), (1024, 1024)); d = cv2.resize(cv2.imread(f'{SRC}/{asset}_d.jpg')[..., ::-1], (1024, 1024))
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 128).astype('uint8')); r = []
    for i in range(1, n):
        X, Y, w, h, ar = st[i]
        if lo < ar < hi and ar / (w * h) > .3 and .4 < w / h < 2.5 and X > 2 and Y > 2 and X + w < 1022 and Y + h < 1022:
            r.append(np.dstack([d[Y:Y + h, X:X + w], (lab[Y:Y + h, X:X + w] == i) * 255]).astype('uint8'))
    return r
LEAF = parts('nettle_plant', 1500, 30000)
for l in LEAF:   # bramble leaves are duller and bluer than the nettle scan
    g = l[..., :3].astype(float).mean(2, keepdims=True); l[..., :3] = np.clip((g + (l[..., :3] - g) * .75) * [.95, 1.05, 1.15] * 1.1, 0, 255)
def blades():
    a = cv2.imread(f'{SRC}/grass_medium_02_a.png', 0); d = cv2.imread(f'{SRC}/grass_medium_02_d.jpg')[..., ::-1]
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 128).astype('uint8'))
    return [np.dstack([d[y:y + h, x:x + w], (lab[y:y + h, x:x + w] == i) * 255]).astype('uint8') for i, (x, y, w, h, ar) in enumerate(st) if i and h > 300 and ar < 60000]
BLADE = blades()
for l in BLADE:
    g = l[..., :3].astype(float).mean(2, keepdims=True); l[..., :3] = np.clip(g + (l[..., :3] - g) * .5, 0, 255)
print('leaves', len(LEAF), 'blades', len(BLADE))
N = 512 * 2


def bramble(n, green, height):
    rgb, al = np.zeros((N, N, 3), 'uint8'), np.zeros((N, N), 'uint8')
    top = lambda x: height * np.sqrt(np.clip(1 - ((x - N / 2) / (N * .5)) ** 2, 0, 1))
    def stems(m, dark):
        for _ in range(m):
            x = rng.uniform(.08, .92) * N; y = N; dx = rng.normal(0, 5); dy = -rng.uniform(14, 24); c = np.array([96, 62, 56]) * rng.uniform(.6, 1.2) * dark
            for _ in range(rng.integers(20, 44)):
                q = (x + dx, y + dy); cv2.line(rgb, (int(x), int(y)), (int(q[0]), int(q[1])), c.tolist(), 3); cv2.line(al, (int(x), int(y)), (int(q[0]), int(q[1])), 255, 3)
                x, y = q; dy += .75; dx *= 1.03
                if y > N: break
    stems(40, .6)
    for i in range(n):
        f = i / n; x = np.clip(rng.normal(.5, .24), .04, .96) * N; h = top(x) * N; y = N - rng.uniform(0, 1) ** .7 * h * (1 - .15 * f)
        lit = (.35 + .65 * f) * (.6 + .55 * (N - y) / (height * N)) * rng.uniform(.75, 1.2)
        t = np.array([.95, .88, .7]) if rng.random() < green else np.array([1.2, .84, .78])   # live leaves, or dead ones gone red-brown
        if rng.random() < .012: t = np.array([2.1, 1.7, .5])
        paste(rgb, al, LEAF[rng.integers(len(LEAF))], x, y, rng.uniform(26, 58), rng.uniform(0, 360), t * lit, rng.uniform(.5, 1))
    stems(9, 1.1)
    return finish(rgb, al, (512, 512))


def grass(n, tint, hmax, spread=.13):
    rgb, al = np.zeros((N, N, 3), 'uint8'), np.zeros((N, N), 'uint8')
    for i in range(n):
        s = BLADE[rng.integers(len(BLADE))]; h = hmax * N * rng.uniform(.4, 1); lean = rng.normal(0, 24)
        x = N / 2 + rng.normal(0, spread) * N; lit = .5 + .7 * i / n
        ang = np.radians(lean); cx, cy = x - np.sin(ang) * h / 2, N - np.cos(ang) * h / 2
        w = max(3, h * s.shape[1] / s.shape[0] * .45); t = cv2.resize(s, (max(4, int(w)), int(h)), interpolation=cv2.INTER_AREA)
        paste(rgb, al, t, cx, cy, h, lean, np.array(tint) * lit * rng.uniform(.8, 1.2))
    return finish(rgb, al, (512, 512))


def scrub(n, col):
    rgb, al = np.zeros((N, N, 3), 'uint8'), np.zeros((N, N), 'uint8')
    def tw(x, y, a, L, w, lv):
        c = np.array(col) * rng.uniform(.55, 1.15)
        for _ in range(7):
            a += rng.normal(0, .1); q = (x + np.sin(a) * L / 7, y - np.cos(a) * L / 7)
            for im, cc in ((rgb, c.tolist()), (al, 255)): cv2.line(im, (int(x), int(y)), (int(q[0]), int(q[1])), cc, max(2, int(w)))
            x, y = q
            if lv < 2 and rng.random() < .75: tw(x, y, a + rng.choice([-1, 1]) * rng.uniform(.35, .75), L * .45, w * .6, lv + 1)
    for _ in range(n): tw(N * (.5 + rng.normal(0, .06)), N, rng.normal(0, .42), N * rng.uniform(.5, .95), 6, 0)
    return finish(rgb, al, (512, 512))


# December mix from the site photos: bramble about half dead leaf, dead straw with a little green left in it, bare brown stems
P = [bramble(1300, .7, .86), bramble(900, .45, .7), grass(170, (.96, .84, .6), .5), grass(120, (1.02, .88, .68), .36, .16),
     grass(150, (1.0, .84, .64), .85, .1), scrub(30, (100, 80, 68)), scrub(22, (94, 80, 68)), bramble(300, .2, .42)]
sheet = np.concatenate([np.concatenate([c[..., [2, 1, 0, 3]] for c in P[r:r + 4]], 1) for r in (0, 4)])
cv2.imwrite(OUT + '/plants.webp', sheet, [cv2.IMWRITE_WEBP_QUALITY, 82])

# where the top of each sprite sits in its cell, so plants.js can scale them to surveyed heights
top = lambda c: float(1 - np.argmax((c[..., 3] > 90).sum(1) > 1) / c.shape[0])
import json
json.dump({'trees': [round(top(c), 3) for c in cells], 'plants': [round(top(c), 3) for c in P]}, open(OUT + '/sprites.json', 'w'))
