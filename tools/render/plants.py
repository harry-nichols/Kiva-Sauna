"""Winter plants for the Blender stills, built from scratch so nothing needs a licence: bare birches, broadleaves
and pole stands, bramble, scrub, grass tufts, fallen leaves and woodchip. Each function returns a mesh datablock."""
import math
import bpy
import numpy as np


def norm(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


def make_mesh(name, verts, faces, mats, mat_index=None, tint=None, smooth=True):
    """faces: (n, 3) or (n, 4) array, or a list of them. tint: one value per vertex, read by the materials."""
    me = bpy.data.meshes.new(name)
    blocks = [f for f in (faces if isinstance(faces, list) else [faces]) if len(f)]
    loops = np.concatenate([f.ravel() for f in blocks]).astype(np.int32)
    sizes = np.concatenate([np.full(len(f), f.shape[1], np.int32) for f in blocks])
    me.vertices.add(len(verts)); me.vertices.foreach_set('co', np.asarray(verts, np.float32).ravel())
    me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops)
    me.polygons.add(len(sizes)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(sizes)[:-1]]).astype(np.int32))
    for m in mats:
        me.materials.append(m)
    if mat_index is not None:
        me.polygons.foreach_set('material_index', np.asarray(mat_index, np.int32))
    me.polygons.foreach_set('use_smooth', np.full(len(sizes), smooth))
    if tint is not None:
        me.attributes.new('tint', 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(tint, np.float32))
    me.update(calc_edges=True)
    return me


class Tubes:
    """Collects branches as tapering tubes."""
    def __init__(self):
        self.v, self.f, self.m, self.t, self.n = [], [], [], [], 0

    def add(self, pts, radii, sides, mat=0, tint=0.):
        pts = np.asarray(pts); radii = np.asarray(radii)
        d = norm(np.gradient(pts, axis=0))
        ref = np.array([1., 0, 0]) if abs(d[0][2]) > .7 else np.array([0, 0, 1.])
        a = norm(np.cross(d, ref)); b = np.cross(d, a)
        th = np.arange(sides) * 2 * math.pi / sides
        ring = pts[:, None] + (a[:, None] * np.cos(th)[None, :, None] + b[:, None] * np.sin(th)[None, :, None]) * radii[:, None, None]
        k = len(pts); i = np.arange(k - 1)[:, None] * sides + np.arange(sides)[None]; j = np.arange(k - 1)[:, None] * sides + (np.arange(sides)[None] + 1) % sides
        self.f.append((np.stack([i, j, j + sides, i + sides], -1).reshape(-1, 4)) + self.n)
        self.v.append(ring.reshape(-1, 3)); self.m.append(np.full((k - 1) * sides, mat)); self.t.append(np.full(k * sides, tint)); self.n += k * sides


def wander(rng, start, direction, length, steps, bend, gravity=0.):
    d = norm(np.asarray(direction, float)); p = np.asarray(start, float); out = [p]
    for _ in range(steps):
        d = norm(d + rng.normal(0, bend, 3) + np.array([0, 0, gravity])); p = p + d * length / steps; out.append(p)
    return np.array(out)


def side_dir(rng, axis, angle):
    axis = norm(axis); r = norm(np.cross(axis, norm(rng.normal(size=3))))
    return axis * math.cos(angle) + r * math.sin(angle)


def along(line, t):
    x = t * (len(line) - 1); i = min(int(x), len(line) - 2)
    return line[i] + (line[i + 1] - line[i]) * (x - i), line[i + 1] - line[i]


def in_leaf(name, rng, mats, T, leaves, size, twig=1, fine=False):
    """Turns the collected branches into a mesh, with leaves scattered along the twigs (the last material)."""
    v, f, m, t = np.concatenate(T.v), [np.concatenate(T.f)], np.concatenate(T.m), np.concatenate(T.t)
    if leaves:
        if fine: q = f[0][(m >= twig) & (t[f[0][:, 0]] > .5)]; q = q[rng.integers(0, len(q), leaves)]; u = rng.random((leaves, 1)); c = v[q[:, 0]] * (1 - u) + v[q[:, 3]] * u + rng.normal(0, size * .45, (leaves, 3))   # spaced along the hanging twigs only
        else: ends = np.unique(f[0][m >= twig]); c = v[rng.choice(ends, leaves)] + rng.normal(0, size * .8, (leaves, 3))
        c = c[c[:, 2] > .12 * v[:, 2].max()] if twig else c
        lv, lf, lt = leaf_cards(rng, c, rng.normal(0, .5, c.shape) + [0, 0, .8], rng.uniform(.7, 1.3, len(c)) * size, .74)
        m = np.concatenate([m, np.full(len(lf), len(mats) - 1)]); f.append(lf + len(v)); v = np.concatenate([v, lv]); t = np.concatenate([t, lt])
    return make_mesh(name, v, f, mats, m, t)


def birch(name, rng, mats, h=10., first=.22, full=1., stems=1, leaves=0, size=.075, twigs=1.):
    """Silver birch in winter: rising limbs that end in fine, hanging twigs."""
    T = Tubes()
    for s in range(stems):
        lean = rng.normal(0, .05 if stems == 1 else .16, 2); H = h * (1 if s == 0 else rng.uniform(.6, .95)); r0 = .0095 * H
        trunk = wander(rng, [rng.normal(0, .12) * (stems > 1), rng.normal(0, .12) * (stems > 1), -.15], [lean[0], lean[1], 1], H, 14, .035, .03)
        T.add(trunk, np.linspace(1, .12, 15) ** .9 * r0, 8)
        for k in range(int(34 * full)):
            t = first + (1 - first) * ((k + rng.random()) / (34 * full)) ** .9
            p, ax = along(trunk, min(t, .985)); L = H * (.30 * (1 - t) ** .75 + .035) * rng.uniform(.65, 1.2) * (.6 + .4 * full)
            limb = wander(rng, p, side_dir(rng, ax, rng.uniform(.6, 1.0)), L, 6, .10, .06 if t < .9 else .1)
            rl = r0 * (1 - t * .8) * .34; T.add(limb, np.linspace(1, .25, 7) * rl, 5, 1)
            for q in range(int(3 + L * 4)):
                u = rng.uniform(.2, 1); p2, a2 = along(limb, u); l2 = L * rng.uniform(.18, .42) * (1.15 - u * .5)
                sub = wander(rng, p2, side_dir(rng, a2, rng.uniform(.4, .9)), l2, 4, .14, -.02)
                T.add(sub, np.linspace(1, .4, 5) * max(.0028, rl * .32), 3, 1)
                for w in range(int((3 + l2 * 7) * twigs)):
                    p3, a3 = along(sub, rng.uniform(.15, 1)); T.add(wander(rng, p3, side_dir(rng, a3, rng.uniform(.3, .9)), rng.uniform(.22, .6), 4, .1, -.33), [.0024, .0021, .0018, .0015, .0011], 3, 1, 1.)
    return in_leaf(name, rng, mats, T, leaves, size, fine=twigs > 1)


def broadleaf(name, rng, mats, h=9., leaves=0, size=.11, ivy=0, depth=8, trunk=.20, spread=.55):
    """Bare oak, ash or sycamore shape: limbs that keep forking. ivy = number of leaves climbing the trunk."""
    T = Tubes(); thick = []

    def fork(p, d, L, r, level):
        n = 5 if level < 3 else 3
        line = wander(rng, p, d, L, n, .09 + .02 * level, .035 if level < 4 else .0)
        T.add(line, np.linspace(1, .72, n + 1) * r, 8 if level < 1 else 5 if level < 3 else 3, 0 if level < 3 else 1)
        if level < 4:
            thick.append((line, r))
        if level >= depth:
            return
        end = line[-1] - line[-2]
        for k in range(2 if rng.random() < .55 else 3):
            fork(line[-1], side_dir(rng, end, rng.uniform(.25, spread) if k else rng.uniform(.08, .32)), L * rng.uniform(.66, .86), max(r * (.60 if k else .72), .0016), level + 1)
        for k in range(1 if level < 1 else 2):   # side shoots fill the crown in
            if level >= 1:
                q, a = along(line, rng.uniform(.3, .95)); fork(q, side_dir(rng, a, rng.uniform(.6, 1.1)), L * rng.uniform(.4, .62), max(r * .38, .0016), max(level + 2, depth - 3))
    fork(np.array([0, 0, -.2]), [rng.normal(0, .05), rng.normal(0, .05), 1], h * trunk, h * .0125, 0)
    v = np.concatenate(T.v); s = h / v[:, 2].max(); f = [np.concatenate(T.f)]; mi = [np.concatenate(T.m)]; t = [np.concatenate(T.t)]; v = [v * s]
    if ivy:
        c = np.empty((ivy, 3)); nrm = np.empty((ivy, 3)); w = np.array([r * np.linalg.norm(l[-1] - l[0]) for l, r in thick]); pick = rng.choice(len(thick), ivy, p=w / w.sum())
        for i, k in enumerate(pick):
            l, r = thick[k]; p, a = along(l, rng.random()); o = side_dir(rng, a, math.pi / 2); c[i] = (p + o * (r + abs(rng.normal(0, .16)))) * s; nrm[i] = o + [0, 0, .4]
        lv, lf, lt = leaf_cards(rng, c, nrm, rng.uniform(.05, .09, ivy), .9); lv = lv
        f.append(lf + len(v[0])); v.append(lv); mi.append(np.full(len(lf), 2)); t.append(lt)
    if leaves:
        c = v[0][rng.choice(np.unique(f[0][mi[0] == 1]), leaves)] + rng.normal(0, size * .9, (leaves, 3)); lv, lf, lt = leaf_cards(rng, c, rng.normal(0, .5, c.shape) + [0, 0, .8], rng.uniform(.7, 1.3, leaves) * size, .8)
        f.append(lf + sum(map(len, v))); v.append(lv); mi.append(np.full(len(lf), len(mats) - 1)); t.append(lt)
    return make_mesh(name, np.concatenate(v), f, mats, np.concatenate(mi), np.concatenate(t))


def leaf_cards(rng, centre, normal, size, wide=.62):
    """Small leaves, folded along the midrib: 6 vertices, 2 quads each. Returns verts, faces, tint."""
    n = norm(np.asarray(normal, float) + rng.normal(0, .45, (len(centre), 3))); a = norm(np.cross(n, rng.normal(size=(len(centre), 3)))); b = np.cross(n, a)
    s = np.asarray(size)[:, None]; fold = n * s * .16
    P = [centre, centre + a * s * .45 + b * s * wide * .5 + fold, centre + a * s, centre + a * s * .45 - b * s * wide * .5 + fold]
    mid = centre + a * s * .5
    v = np.stack([P[0], P[1], P[2], P[3], mid, centre + a * s * .8 + b * s * wide * .32 + fold], 1).reshape(-1, 3)
    i = np.arange(len(centre))[:, None] * 6
    f = np.concatenate([i + [0, 4, 2, 1], i + [0, 3, 2, 4]])
    return v, f, np.repeat(rng.random(len(centre)), 6)


def bramble(name, rng, mats, w=1.5, h=1., canes=46, leaves=26, dead=.0):
    """A bramble mound: arching canes carrying leaves in threes. tint picks green, bronze or yellow in the material."""
    T = Tubes(); C, N, S = [], [], []
    for _ in range(canes):
        a = rng.uniform(0, 2 * math.pi); r = w * .5 * math.sqrt(rng.random()); p0 = np.array([math.cos(a) * r, math.sin(a) * r, 0]); d = np.array([math.cos(a + rng.normal(0, .8)), math.sin(a + rng.normal(0, .8)), 0])
        L = w * rng.uniform(.5, 1.1); H = h * rng.uniform(.45, 1.05) * (1 - .5 * (r / w)); u = np.linspace(0, 1, 9)[:, None]
        line = p0 + d * L * u + np.array([0, 0, 1.]) * H * 4 * u * (1 - u * .82) * .62 + rng.normal(0, .015, (9, 3))
        T.add(line, np.linspace(.0045, .002, 9), 3, 0, rng.random())
        for t in rng.uniform(.12, 1, leaves):
            p, ax = along(line, t); o = norm(rng.normal(size=3) + [0, 0, .9]); q = p + o * rng.uniform(.02, .07)
            for _ in range(3):
                C.append(q + rng.normal(0, .018, 3)); N.append(o + [0, 0, 1.1]); S.append(rng.uniform(.04, .075))
    lv, lf, lt = leaf_cards(rng, np.array(C), np.array(N), np.array(S), .72); v0 = np.concatenate(T.v)
    return make_mesh(name, np.concatenate([v0, lv]), [np.concatenate(T.f), lf + len(v0)], mats, np.concatenate([np.concatenate(T.m), np.ones(len(lf), int)]), np.concatenate([np.concatenate(T.t), lt]))


def scrub(name, rng, mats, h=2., stems=9, leaves=0, size=.06):
    """Bare hazel, dogwood or blackthorn: many thin stems from one base."""
    T = Tubes()
    for _ in range(stems):
        a = rng.uniform(0, 2 * math.pi); lean = rng.uniform(.1, .45); H = h * rng.uniform(.6, 1.05)
        st = wander(rng, [math.cos(a) * .12, math.sin(a) * .12, -.05], [math.cos(a) * lean, math.sin(a) * lean, 1], H, 7, .09, .02); T.add(st, np.linspace(1, .3, 8) * .0065 * H, 4, 0)
        for _ in range(int(7 + H * 2)):
            t = rng.uniform(.25, 1); p, ax = along(st, t); l = H * rng.uniform(.12, .32); tw = wander(rng, p, side_dir(rng, ax, rng.uniform(.4, .95)), l, 4, .13, .03); T.add(tw, np.linspace(1, .4, 5) * .0036, 3, 0)
            for _ in range(5):
                q, b = along(tw, rng.uniform(.2, 1)); T.add(wander(rng, q, side_dir(rng, b, rng.uniform(.4, 1.)), l * rng.uniform(.2, .5), 3, .15), [.002, .0018, .0015, .0011], 3, 0)
    return in_leaf(name, rng, mats, T, leaves, size, 0)


def tuft(name, rng, mats, h=.25, blades=170, spread=.10, flop=.7, width=.0035):
    """A grass tuft. tint: 0 = fresh green, 1 = dry straw (mixed in the material)."""
    n = blades; a = rng.uniform(0, 2 * math.pi, n); r = spread * np.sqrt(rng.random(n)); b = a + rng.normal(0, .9, n)
    base = np.stack([np.cos(a) * r, np.sin(a) * r, np.full(n, -.01)], 1); L = h * rng.uniform(.45, 1.15, n); lean = rng.uniform(.1, 1, n) * flop
    d = np.stack([np.cos(b), np.sin(b), np.zeros(n)], 1); side = np.stack([-np.sin(b), np.cos(b), np.zeros(n)], 1); V = []
    for u, w in ((0, 1), (.35, .95), (.7, .7), (1, .06)):
        c = base + d * (L * lean * u ** 1.8)[:, None] + np.array([0, 0, 1.]) * (L * (u - .42 * lean * u ** 2.4))[:, None]
        V += [c - side * width * w, c + side * width * w]
    v = np.stack(V, 1).reshape(-1, 3); i = np.arange(n)[:, None] * 8
    return make_mesh(name, v, np.concatenate([i + np.array([0, 1, 3, 2]) + 2 * k for k in range(3)]), mats, None, np.repeat(rng.random(n), 8))


def fallen_leaf(name, rng, mats, size=.07):
    """One curled dead leaf, 5 x 4 vertices."""
    u, w = np.meshgrid(np.linspace(0, 1, 6), np.linspace(-1, 1, 5), indexing='ij'); half = np.sin(np.pi * u ** .8) * .34 * (1 + .12 * np.sin(u * 19 + rng.random() * 6)) + .008
    c1, c2, tw = rng.uniform(.1, .5), rng.uniform(-.2, .45), rng.normal(0, .25)
    v = np.stack([(u - .5), w * half, .02 + c1 * (w * half) ** 2 * 1.6 + c2 * (u - .5) ** 2 * .8 + tw * w * half * (u - .5)], -1).reshape(-1, 3) * size
    i = (np.arange(5)[:, None] * 5 + np.arange(4)[None]).ravel()
    return make_mesh(name, v, np.stack([i, i + 5, i + 6, i + 1], 1), mats)


def chip(name, rng, mats):
    """One wood chip: a thin splintered sliver."""
    L, W, H = rng.uniform(.018, .05), rng.uniform(.007, .017), rng.uniform(.002, .005)
    x = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * [L / 2, W / 2]; x = x + rng.normal(0, .16, (4, 2)) * [L * .35, W * .6]
    v = np.concatenate([np.c_[x, np.full(4, -H / 2)], np.c_[x * rng.uniform(.75, 1, (4, 1)), H / 2 + rng.normal(0, .0012, 4)]])
    return make_mesh(name, v, np.array([[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]), mats, smooth=False)
