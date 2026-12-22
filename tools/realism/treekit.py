"""Grows a tree in code and draws it in leaf: shared by make-plants.py and make-young-trees.py."""
import cv2
import numpy as np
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


def tree(spec, stems=1, ivy=False, size=(512, 1024)):
    W, H = size[0] * SS, size[1] * SS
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
    return finish(rgb, al, size)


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
