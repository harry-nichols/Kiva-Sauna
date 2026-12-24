"""Plants a belt of trees and scrub just inside the site boundary, wherever there is woodland right behind it,
so the cut edge of the 3D map is screened at walking height. The woodland comes from the EA LiDAR canopy, not from the map.
  python3 make-edge-belt.py     (after make-planting.py and place-gate.py)
Run it again when BOUNDARY in index.html changes. The page itself clears plants from under whatever a layout puts there.
It only replaces these lists in planting.json:
belt [x, z, height, sprite], beltUnder [x, z, height, sprite], thicket [x, z, height, cell, turn]."""
import importlib, json
import numpy as np
from PIL import Image
m = importlib.import_module('make-ground-masks')
from page import BOUNDARY, ROOT, inside
rng = np.random.default_rng(8)
chm = m.surveyed()[1]
hard = np.asarray(Image.open(m.OUT + '/ground-a.png'))[..., 0] / 255.      # includes the gate apron
B = [np.array(p, float) for p in BOUNDARY]
sign = 1 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(B, B[1:] + B[:1])) > 0 else -1

# what stands on the site today: [x, z, turn, half length]
props = [(i[1], i[2], i[3], 3.7 if i[0] == 'mural_wall' else .5) for i in json.load(open(ROOT + '/models/site/layout.json'))['items']
         if i[0] in ('mural_wall', 'info_board', 'floodlight_post', 'timber_pile', 'boulder_01', 'rock_07')]
old = json.load(open(m.OUT + '/planting.json'))


def cell(g, x, z):
    i, j = int((z - m.Z0) / m.S), int((x - m.X0) / m.S)
    return float(g[i, j]) if 0 <= i < g.shape[0] and 0 <= j < g.shape[1] else 0.


def off(x, z, cx, cz, r, hl):
    dx, dz = x - cx, z - cz; a, b = dx * np.cos(r) - dz * np.sin(r), dx * np.sin(r) + dz * np.cos(r)
    return np.hypot(max(0, abs(a) - hl), max(0, abs(b) - .15))


def free(x, z, gap):
    if not inside(BOUNDARY, x, z) or cell(hard, x, z) > .4 or before_hoarding(x, z): return False
    if m.off_line(m.TRACK, x, z) < 2.4 + gap or m.off_line(m.PATH, x, z) < 1.2 + gap: return False     # the ways through to the field stay open
    return all(off(x, z, *p) > min(gap, .3) for p in props)


def before_hoarding(x, z):
    """On the strip's side of the painted panels, where nothing should hide them."""
    return any(abs(z - c[1]) < 5 and x < c[0] + .15 and x > c[0] - 6 for c in props if c[3] == 3.7)


belt, under, thicket = [], [], []
r2 = lambda *v: [round(float(q), 2) for q in v]
for a, b in zip(B, B[1:] + B[:1]):
    L = np.hypot(*(b - a)); t = (b - a) / L; n = np.array([-t[1], t[0]]) * sign       # n points into the site
    turn = float(np.arctan2(-t[1], t[0]))

    def wood(s):   # canopy height just outside, or 0 where it is open
        q = [cell(chm, *(a + t * (s + u) - n * d)) for d in (1, 2.5, 4, 5.5, 7) for u in (-2.5, 0, 2.5)]
        return max(q) if max(q) > 2.5 and np.mean(q) > .6 else 0.

    for row, (lo, hi, step) in enumerate(((.35, .8, 2.6), (1.4, 2.3, 3.4))):           # dense cards, two rows deep
        s = rng.uniform(.3, 1.6)
        while s < L:
            h = wood(s); d = rng.uniform(lo, hi); p = a + t * s + n * d
            H = np.clip(h * rng.uniform(.8, 1.05), 4.5, 12) * (1 if row == 0 else .6)
            if h and all(free(*(p + t * u * min(H * .36, 2.4)), .5) for u in (-1, 0, 1)):
                thicket.append(r2(*p, H) + [int(rng.integers(3)), round(turn + rng.uniform(-.2, .2), 2)])
            s += step * rng.uniform(.8, 1.2)
    s = rng.uniform(0, 1)
    while s < L:                                                                       # single trees among them
        h = wood(s); p = a + t * s + n * rng.uniform(.5, 3.4)
        if h and free(*p, 1.5) and all(np.hypot(p[0] - q[0], p[1] - q[1]) > 1.1 for q in old['trees'] + belt):
            H = np.clip(h * rng.uniform(.9, 1.25), 5, 16)
            k = rng.choice([4, 5, 0, 1], p=[.38, .3, .16, .16]) if H > 7 else rng.choice([2, 3, 5], p=[.38, .4, .22])
            belt.append(r2(*p, H) + [int(k)])
        s += rng.uniform(1.1, 2.3)
    for _ in range(int(L * 2.6)):                                                      # bramble and scrub along the front
        s = rng.uniform(0, L); p = a + t * s + n * rng.uniform(.4, 4.2)
        if wood(s) and free(*p, .4): under.append(r2(*p, rng.uniform(.7, 2.1)) + [int(rng.choice([0, 1, 5, 6, 7], p=[.22, .26, .22, .2, .1]))])
old.update(belt=belt, beltUnder=under, thicket=thicket)
json.dump(old, open(m.OUT + '/planting.json', 'w'), separators=(',', ':'))
print(len(belt), 'trees', len(under), 'undergrowth', len(thicket), 'thicket cards')
