"""Place the existing-site scenery and write models/site/layout.json.

Local metres, x east, z south, origin at the shed centre (the viewer's frame).
Inputs: trees.json (EA LiDAR canopy points: x, z, height above ground, ground level),
the hard surfaces and site boundary traced from the LiDAR (copied from index.html),
and positions read off Harry's site photos (December 2026).

Usage: python3 make-layout.py   (deterministic; edit the FEATURES section and rerun)

Note: layout.json has since been edited by hand (boulders, lamps and mural moved to the surveyed surfaces), and the
Portway gate and fence now come from place-gate.py. Rerunning this script loses those edits; run place-gate.py after it.
"""
import json, math, random, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'models', 'site', 'layout.json')
rnd = random.Random(2026)

# ---- site geometry (same numbers as index.html) ----
SURFACES = {
    'Portway': [[-99, -125], [-77, -125], [-72, -60], [-66, 0], [-56, 50], [-40, 100], [-58, 100], [-74, 50], [-85, 0], [-92, -60]],
    'strip': [[-67, -112], [-62, -116], [-53, -115], [-49, -108], [-48, -32], [-67, -30]],
    'pad': [[-72, -32], [-12, -32], [-8, -14], [-30, -14], [-40, 14], [-70, 14]],
    'track': [[-45, 8], [-18, 10], [-10, 16], [-14, 22], [-44, 16]],
}
BOUNDARY = [[-105, -125], [-100, 40], [-16.8, 63.2], [42.9, 44.7], [26.4, -12.1], [-24.4, -125]]
SHED_ROT = math.radians(20)  # the shed group is turned 20 degrees anticlockwise (seen from above)


def shed_to_world(a, b):
    """Shed frame (a along the shed, b towards the canopy side) to site x, z."""
    c, s = math.cos(SHED_ROT), math.sin(SHED_ROT)
    return a * c + b * s, -a * s + b * c


def inside(p, poly):
    x, z = p; n = len(poly); ins = False
    for i in range(n):
        x1, z1 = poly[i]; x2, z2 = poly[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1:
            ins = not ins
    return ins


def seg_dist(p, a, b):
    ax, az = a; bx, bz = b; px, pz = p
    dx, dz = bx - ax, bz - az
    t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz or 1)))
    return math.hypot(px - ax - t * dx, pz - az - t * dz)


def dist_to_poly(p, poly):
    if inside(p, poly):
        return 0.0
    return min(seg_dist(p, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))


def yard_dist(x, z):
    """Distance outside the 26 x 20 m yard and shed around the shed (in the shed frame)."""
    c, s = math.cos(SHED_ROT), math.sin(SHED_ROT)
    a = x * c - z * s; b = x * s + z * c
    da = max(0, abs(a) - 13); db = max(0, abs(b - 3) - 10)
    return math.hypot(da, db)


def hard_dist(x, z):
    return min(min(dist_to_poly((x, z), p) for p in SURFACES.values()), yard_dist(x, z))


items = []


# LiDAR terrain extent (terrain.json): nothing is placed off the edge of the ground
TERRAIN = (-109.9 + 1, 88.1 - 1, -111.4 + 1, 106.6 - 1)


def put(model, x, z, r=0.0, s=1.0, fill=False):
    if not (TERRAIN[0] <= x <= TERRAIN[1] and TERRAIN[2] <= z <= TERRAIN[3]):
        return
    it = [model, round(x, 2), round(z, 2), round(r % (2 * math.pi), 3), round(s, 3) if isinstance(s, (int, float)) else [round(v, 3) for v in s]]
    if fill:
        it.append(1)  # infill: phones draw every other one
    items.append(it)


# ---- 1. Trees from the EA LiDAR canopy points ----
trees = json.load(open(os.path.join(ROOT, 'trees.json')))
lidar_pts = []
for x, z, h, _y in trees:
    if hard_dist(x, z) < 0.5:
        continue  # canopy overhanging tarmac: the stem stands just off it, handled by infill
    lidar_pts.append((x, z, h))
    r = rnd.uniform(0, 2 * math.pi)
    if h < 4.5:
        put(rnd.choice(['scrub_a', 'scrub_b']), x, z, r, h / 4.2)
    elif h < 8:
        put('birch_a' if rnd.random() < .7 else rnd.choice(['scrub_a', 'scrub_b']), x, z, r, h / 9 if True else 1)
    elif h < 12.5:
        m = 'ivy_trunk' if rnd.random() < .12 else rnd.choice(['birch_a', 'birch_b'])
        put(m, x, z, r, h / {'birch_a': 9, 'birch_b': 12, 'ivy_trunk': 7.5}[m])
    else:
        m = 'ivy_trunk' if rnd.random() < .1 else rnd.choice(['birch_b', 'birch_c'])
        put(m, x, z, r, min(2.0, h / {'birch_b': 12, 'birch_c': 15.5, 'ivy_trunk': 7.5}[m]))

# ---- 2. Woodland and scrub infill (photos: dense young birch, sallow, bramble and ivy on every unsurfaced patch) ----
# Poisson-disc points in the site boundary, kept off the tarmac, the yard and the LiDAR trees.
def near_lidar(x, z, d):
    return any(math.hypot(x - a, z - b) < d for a, b, _ in lidar_pts)


pts = []
for _ in range(20000):
    x = rnd.uniform(-105, 43); z = rnd.uniform(-125, 64)
    if not inside((x, z), BOUNDARY):
        continue
    hd = hard_dist(x, z)
    if hd < 1.2:
        continue
    if any(math.hypot(x - a, z - b) < 5.5 for a, b in pts):
        continue
    pts.append((x, z))
for x, z in pts:
    hd = hard_dist(x, z)
    r = rnd.uniform(0, 2 * math.pi); u = rnd.random()
    if hd < 4:  # tarmac edges: bramble, nettle and low shrubs creeping onto the hardstanding
        if u < .55: put(rnd.choice(['bramble_a', 'bramble_b']), x, z, r, rnd.uniform(1.0, 1.6), fill=True)
        elif u < .75: put('shrub_02', x, z, r, rnd.uniform(.7, 1.0), fill=True)
        else: put('shrub_02', x, z, r, rnd.uniform(.45, .7), fill=True)
    elif near_lidar(x, z, 4):
        if u < .7: put(rnd.choice(['bramble_a', 'bramble_b']), x, z, r, rnd.uniform(1.2, 2.0), fill=True)
        else: put('dead_tree_trunk', x, z, r, rnd.uniform(1.0, 1.6), fill=True)
    else:  # open scrubland between the LiDAR trees: young birch and sallow under the 3 m LiDAR threshold, bramble mounds
        if u < .35: put('birch_a', x, z, r, rnd.uniform(.45, .8), fill=True)
        elif u < .55: put(rnd.choice(['scrub_a', 'scrub_b']), x, z, r, rnd.uniform(.6, 1.0), fill=True)
        elif u < .9: put(rnd.choice(['bramble_a', 'bramble_b']), x, z, r, rnd.uniform(1.2, 2.2), fill=True)
        else: put('shrub_02', x, z, r, rnd.uniform(.8, 1.2), fill=True)

# ---- 3. Features read off the photos ----
# Portway fence and gate: weldmesh fence along the east verge of the Portway, a double gate at the north end of the
# parking strip where it widens into the turning circle, with boulders along the inside of the fence.
GATE = (-68.6, -107.0)
put('gate_mesh', GATE[0], GATE[1], math.pi / 2 + math.radians(4))
for bx, bz in [(-67.2, -103.6), (-67.0, -102.4), (-67.0, -101.2)]:
    put('bollard', bx, bz)
put('ring_marking', -58.5, -107.5)
# fence: follow the Portway east edge, 2.5 m bays, 1.5 m in from the kerb
edge = [[-77, -125], [-72, -60], [-66, 0]]
for (x1, z1), (x2, z2) in zip(edge, edge[1:]):
    L = math.hypot(x2 - x1, z2 - z1); n = int(L // 2.5)
    yaw = math.atan2(-(z2 - z1), x2 - x1)  # three.js yaw that turns local +x onto the segment
    for k in range(n):
        t = (k + .5) / n; x = x1 + (x2 - x1) * t + 1.5; z = z1 + (z2 - z1) * t
        if abs(z - GATE[1]) < 3.0:
            continue  # the gate sits in this gap
        if z > -32 and z < 14 and x > -73:
            pass
        put('fence_mesh', x, z, yaw)
# boulders: a row inside the fence either side of the gate and along the strip's west edge as traced from the LiDAR
# intensity (photos: 4-6 dark boulders by the gate)
for k, z in enumerate([-115, -112, -110.2, -103.5, -100, -96, -88, -79, -70, -61, -52, -43, -35]):
    x = -68.9 + (z + 104) * 0.062 + rnd.uniform(-.3, .3)
    put('boulder_01' if k % 3 else 'rock_07', x, z, rnd.uniform(0, 6.28), rnd.uniform(.7, 1.0) if k % 3 else rnd.uniform(5, 7))
# boulders where the pad meets the Portway, to stop vehicles
for z in [-26, -18, -10, -2, 6, 12]:
    put('boulder_01', -64.6 + (z + 30) * 0.085, z, rnd.uniform(0, 6.28), rnd.uniform(.7, .95))
# Portway lighting columns on the verge, about 35 m apart, arm over the road (west)
for z in [-120, -85, -50, -15, 20, 55, 90]:
    xe = -77 + (z + 125) * (5 / 65) if z < -60 else (-72 + (z + 60) * 0.1 if z < 0 else -66 + z * 0.2)
    put('lamp_column', xe + 0.6, z, math.pi)
# the two shorter lamp posts on the hardstanding (photos), drawn with the same column at about 6.5 m
put('lamp_column', -48.9, -35.4, math.pi / 2, 0.65)  # end of the mural, at the corner of the T
put('lamp_column', -30, -23, -math.pi / 2, 0.65)
# painted mural hoarding along the east side of the parking strip (photo looking north up the strip)
for k in range(4):
    put('mural_wall', -48.9 - (3 - k) * .3, -62 + k * 7.25, math.pi / 2)
# shed: timber stacks along the north (graffiti) wall, info board by the young trees
for a, b, rr in [(-2.5, -3.6, 0), (3.2, -3.5, .04), (-6.0, -3.4, -.03)]:
    x, z = shed_to_world(a, b); put('timber_pile', x, z, SHED_ROT + rr)
put('info_board', -1.3, 11.2, 3.48)   # both feet read off Harry's photo of December 2026: on the grass at the front of the young trees
x, z = shed_to_world(-15.5, -1.0); put('bramble_b', x, z, 1.0, 1.4)
x, z = shed_to_world(10.0, -6.5); put('shrub_02', x, z, 2.2, 1.0)

# ---- write ----
counts = {}
for it in items:
    counts[it[0]] = counts.get(it[0], 0) + 1
doc = {
    'about': 'Existing site scenery (December 2026). Rows are [model, x, z, yaw radians, scale, 1 if infill]; x east, z south, '
             'metres from the shed centre. Made by tools/site-dressing/make-layout.py.',
    'items': items,
}
with open(OUT, 'w') as f:
    f.write('{"about":' + json.dumps(doc['about']) + ',\n"items":[\n' + ',\n'.join(json.dumps(i, separators=(',', ':')) for i in items) + '\n]}\n')
print(len(items), 'items', dict(sorted(counts.items())))
