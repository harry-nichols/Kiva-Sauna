"""Plant sprites in full green leaf for the site model.
  python3 make-plants.py <folder with Poly Haven <asset>_d.jpg and <asset>_a.png at 1k>
trees.webp: 6 trees grown in code, then clothed in leaves (birch x2, sapling x2, ash, ivy-clad ash), 512 x 1024 cells.
plants.webp: 12 undergrowth sprites, 512 px cells: bramble tangles (leaves are the Poly Haven CC0 nettle_plant scan), green grass,
leafy scrub and seed heads, drawn here. Harry asked for winter browns first, then on 21 Dec 2026 for "the colours to all be greener"."""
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
    foliage(rgb, al, segs, spec, k, top)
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


def foliage(rgb, al, segs, spec, k, top):
    """Leaves in small clumps along the finer branches, drawn back to front: dark inside and underneath, light where the sky reaches."""
    H, W = al.shape; fine = [s for s in segs if s[4] >= 2 or (s[4] == 1 and rng.random() < .5)]
    clumps = []
    for i in rng.integers(len(fine), size=spec['leaves']):
        a, b = fine[i][:2]; clumps.append(a + (b - a) * rng.random() + rng.normal(0, .012, 3))
    clumps.sort(key=lambda v: v[2])
    zs = np.array([v[2] for v in clumps]); z0, z1 = np.percentile(zs, [4, 96]); base = np.array(spec['leaf'], float)
    for v in clumps:
        depth = np.clip((v[2] - z0) / (z1 - z0), 0, 1); up = np.clip(v[1] / top, 0, 1); left = np.clip(.5 - v[0] * 1.6, 0, 1)
        lit = (.36 + .4 * depth + .3 * up + .16 * left) * rng.uniform(.82, 1.18); warm = rng.normal(0, .07)
        for _ in range(11):
            x = W / 2 + (v[0] + rng.normal(0, spec['clump'])) * k; dy = rng.normal(0, spec['clump'] * .7); y = H - 4 - (v[1] + dy) * k
            g = lit * (1 + np.clip(dy / spec['clump'], -1.2, 1.2) * .2) * rng.uniform(.8, 1.2)
            e = ((x, y), (rng.uniform(9, 17) * spec['size'], rng.uniform(5, 10) * spec['size']), rng.uniform(0, 180))
            cv2.ellipse(rgb, e, np.clip(base * [1 + warm, 1, 1 - warm] * g, 0, 255).tolist(), -1); cv2.ellipse(al, e, 255, -1)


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


BIRCH = dict(leaf=(114, 136, 60), leaves=2600, clump=.011, size=.85, h=1, rad=.011, bark=(184, 175, 156), branch=(112, 94, 82), twig=(88, 70, 63), marks=1, wob=[.03, .1, .13, .15, .15], up=[.02, .06, -.03, -.14, -.22],
             kids=[44, 7, 5, 3], ang=[36, 36, 34, 30], len=[.3, .46, .5, .6], r=[.3, .45, .55, .7], **{'from': [.14, .2, .1, .1]})
SAPL = dict(leaf=(94, 122, 60), leaves=2400, clump=.012, size=.95, h=1, rad=.009, bark=(112, 100, 84), branch=(98, 86, 72), twig=(98, 84, 73), wob=[.05, .09, .12, .12, .12], up=[.03, .1, .07, .03, 0],
            kids=[20, 6, 4, 3], ang=[32, 34, 32, 30], len=[.34, .45, .5, .6], r=[.42, .5, .6, .7], **{'from': [.08, .15, .1, .1]})
ASH = dict(leaf=(92, 122, 54), leaves=3400, clump=.016, size=1., h=.7, rad=.017, bark=(104, 100, 88), branch=(92, 86, 75), twig=(86, 75, 67), wob=[.05, .1, .14, .16, .16], up=[.02, .1, .09, .06, .03],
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
N = 512 * 2


def curve(rgb, al, pts, w0, w1, c):   # a tapering stem or blade through the points, a little lighter along the top
    n = len(pts)
    for i in range(n - 1):
        w = max(1, int(round(w0 + (w1 - w0) * i / n))); p, q = [tuple(int(v * 16) for v in pts[j]) for j in (i, i + 1)]
        cv2.line(rgb, p, q, np.clip(c * (.85 + .3 * i / n), 0, 255).tolist(), w, cv2.LINE_8, 4); cv2.line(al, p, q, 255, w, cv2.LINE_8, 4)


def spray(rgb, al, x, y, size, tint):   # bramble leaves grow in threes, on a short stalk
    a = rng.uniform(0, 360)
    for k in (-1, 0, 1):
        t = np.radians(a + k * 75); paste(rgb, al, LEAF[rng.integers(len(LEAF))], x + np.sin(t) * size * .55, y - np.cos(t) * size * .55 * .7,
                                          size * (1.1 if k == 0 else .9), -(a + k * 75) + rng.normal(0, 14), tint * rng.uniform(.85, 1.15), rng.uniform(.5, .95))


def blade(rgb, al, x, h, lean, droop, w, c):
    t = np.linspace(0, 1, 9); dx = lean * h * t + np.sign(lean) * droop * h * t ** 2.6
    dx *= min(1, .47 * N * rng.uniform(.8, 1) / max(1, abs(x + dx[-1] - N / 2))) if abs(x + dx[-1] - N / 2) > .47 * N else 1; px = x + dx; py = N - h * (t - .55 * droop * t ** 3)
    curve(rgb, al, list(zip(px, py)), w, 1, c)


STRAW, DEAD, OLIVE = np.array([158., 156, 88]), np.array([84., 92, 48]), np.array([96., 128, 52])
def grass(n, h, spread, mix, w=6, sheet=None):   # mix: shares of pale, dark and fresh green
    rgb, al = sheet or (np.zeros((N, N, 3), 'uint8'), np.zeros((N, N), 'uint8'))
    for i in range(n):
        c = [STRAW, DEAD, OLIVE][rng.choice(3, p=mix)] * (.5 + .55 * i / n) * rng.uniform(.8, 1.2)
        off = rng.normal(0, spread); lean = off * 1.5 + rng.normal(0, .22)
        blade(rgb, al, N / 2 + off * N, h * N * rng.uniform(.35, 1), lean, rng.uniform(0, .75), w * rng.uniform(.6, 1.2), c)
    return rgb, al


def bramble(canes, leaf, live, height, dry=40):
    """A tangle of arching canes: each springs up, bends over and comes down again, with leaves in threes along it. leaf: chance
    of a spray at each step. live: share of green sprays. The outline is only the canes themselves, so it is ragged, never round."""
    rgb, al = np.zeros((N, N, 3), 'uint8'), np.zeros((N, N), 'uint8')
    hump = [rng.uniform(.5, 1) for _ in range(6)]
    rgb, al = grass(dry, height * .45, .3, (.15, .35, .5), 4, (rgb, al))
    for i in range(canes):
        f = i / canes; lit = .5 + .55 * f; d = rng.choice([-1, 1]); L = rng.uniform(.25, .7) * N; x0 = rng.uniform(.03, .97) * N
        if not .02 * N < x0 + d * L < .98 * N: d = -d
        if not .02 * N < x0 + d * L < .98 * N: L *= .4
        H = height * N * np.interp((x0 + d * L * .5) / N, np.linspace(0, 1, 6), hump) * rng.uniform(.45, 1) * (1.1 - .35 * f)
        pk, end, low = rng.uniform(.3, .55), rng.uniform(.05, .75), rng.uniform(0, .6) * (f > .25); t = np.linspace(0, 1, 18)
        y = np.where(t < pk, 1 - (1 - low) * (1 - t / pk) ** 2, 1 - (1 - end) * ((t - pk) / (1 - pk)) ** 2) * H
        x = x0 + d * L * t ** 1.15 + np.cumsum(rng.normal(0, 2.5, 18)); pts = list(zip(x, N - y))
        c = (np.array([98., 82, 60]) if rng.random() < .35 else np.array([92., 112, 58])) * lit * rng.uniform(.75, 1.15)
        curve(rgb, al, pts, rng.uniform(2.6, 4.6), 1.6, c)
        for k in range(3, 18):
            if rng.random() > leaf: continue
            px, py = pts[k]; px += rng.normal(0, 13); py += rng.normal(4, 11)
            if rng.random() < live: t3 = np.array([1.02, 1.12, .7]) * rng.uniform(.8, 1.2)
            else: t3 = np.array([1.25, 1.0, .6])
            spray(rgb, al, px, py, rng.uniform(26, 50), t3 * lit * (.75 + .4 * (N - py) / (height * N)) * 1.15)
    return rgb, al


def scrub(n, col, leaf, height=.95):   # fine upright twigs that keep dividing, in leaf
    rgb, al, tips = np.zeros((N, N, 3), 'uint8'), np.zeros((N, N), 'uint8'), []
    def tw(x, y, a, L, w, lv, c):
        m = 8; pts = [(x, y)]; kids = []
        for k in range(m):
            a += rng.normal(0, .09) - a * .03; x, y = x + np.sin(a) * L / m, y - np.cos(a) * L / m; pts.append((x, y))
            if lv < 3 and k > 0 and rng.random() < (.62, .6, .5)[lv]: kids.append((x, y, a + rng.choice([-1, 1]) * rng.uniform(.3, .7), L * (1 - k / m * .55) * rng.uniform(.35, .55), k))
        curve(rgb, al, pts, w, max(1.6, w * .5), c * (1 + .1 * lv)); tips.extend((p, lv) for p in pts[2 if lv else 3:])
        for (kx, ky, ka, kl, k) in kids: tw(kx, ky, ka, kl, max(1.8, w * .6), lv + 1, c * rng.uniform(.85, 1.12))
    for i in range(n): tw(N * (.5 + rng.normal(0, .07)), N, rng.normal(0, .38), N * height * rng.uniform(.5, .8), 5.5, 0, np.array(col, float) * (.6 + .5 * i / n) * rng.uniform(.85, 1.15))
    lump = cv2.resize(rng.uniform(.62, 1.25, (9, 9)).astype('float32'), (N, N), interpolation=cv2.INTER_CUBIC)   # light and dark boughs
    for f, share, each in ((.42, .7, 3), (.72, .5, 2), (1.08, .34, 2)):  # three coats of leaves, dark ones first and thinner towards the light
        for i in rng.permutation(len(tips))[:int(len(tips) * share)]:
            (x, y), lv = tips[i]
            for _ in range(each):
                a, b = x + rng.normal(0, 13), y + rng.normal(0, 11)
                if not (4 < b < N - 6 and 14 < a < N - 14): continue
                g = f * lump[int(b), int(a)] * (.72 + .42 * (N - b) / N) * rng.uniform(.8, 1.2); e = ((a, b), (rng.uniform(9, 19), rng.uniform(6, 11)), rng.uniform(0, 180))
                cv2.ellipse(rgb, e, np.clip(np.array(leaf, float) * g, 0, 255).tolist(), -1); cv2.ellipse(al, e, 255, -1)
    return rgb, al


def weeds(n, h):   # last summer's dock and willowherb: dead upright stems with dark seed heads, in dry grass
    sheet = grass(130, h * .5, .16, (.2, .3, .5), 5)
    rgb, al = sheet
    for i in range(n):
        x = N * (.5 + rng.normal(0, .16)); H = h * N * rng.uniform(.6, 1); a = rng.normal(0, .09); c = np.array([116., 78, 54]) * rng.uniform(.65, 1.1)
        t = np.linspace(0, 1, 10); X, Y = x + a * H * t + rng.normal(0, 2, 10), N - H * t; curve(rgb, al, list(zip(X, Y)), 5, 2, c)
        for _ in range(90):
            f = rng.uniform(.55, 1); k = 15 * (1.15 - f) * 2; q = (int(np.interp(f, t, X) + rng.normal(0, k)), int(N - H * f + rng.normal(0, 5)))
            cv2.circle(rgb, q, int(rng.integers(2, 5)), (c * rng.uniform(.6, 1.2)).tolist(), -1); cv2.circle(al, q, 3, 255, -1)
    return sheet


# Cells 8 to 11 are second versions of 0, 1, 7 and 4 so the same bush doesn't repeat (realism.js picks).
small = lambda p: finish(*p, (512, 512))
P = [small(p) for p in (bramble(100, .85, .95, .85), bramble(85, .82, .94, .6), grass(300, .5, .1, (.22, .28, .5)), grass(260, .36, .14, (.25, .25, .5)),
     grass(260, .85, .07, (.34, .26, .4)), scrub(15, (92, 76, 62), (92, 122, 52)), scrub(11, (84, 70, 60), (100, 126, 64)), bramble(70, .7, .92, .42),
     bramble(90, .82, .94, .78), bramble(95, .85, .95, .55), bramble(80, .65, .9, .5, 90), weeds(9, .92))]
sheet = np.concatenate([np.concatenate([c[..., [2, 1, 0, 3]] for c in P[r:r + 4]], 1) for r in (0, 4, 8)])
cv2.imwrite(OUT + '/plants.webp', sheet, [cv2.IMWRITE_WEBP_QUALITY, 80])
prev = np.full((*sheet.shape[:2], 3), (120, 130, 140), 'float32'); m = sheet[..., 3:] / 255.
if len(sys.argv) > 2: cv2.imwrite(sys.argv[2], prev * (1 - m) + sheet[..., :3] * m)   # preview on grey

# where the top of each sprite sits in its cell, so plants.js can scale them to surveyed heights
top = lambda c: float(1 - np.argmax((c[..., 3] > 90).sum(1) > 1) / c.shape[0])
topmost = lambda c: float(1 - np.argmax((c[..., 3] > 90).sum(1) > 14) / c.shape[0])   # ignores the odd stray cane
import json
json.dump({'trees': [round(top(c), 3) for c in cells], 'plants': [round(topmost(c), 3) for c in P]}, open(OUT + '/sprites.json', 'w'))
