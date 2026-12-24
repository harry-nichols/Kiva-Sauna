"""Place the Portway gate, its chain-link fence and the boulders beside it in models/site/layout.json.

Only replaces what it placed before: everything else in that file is put there by hand. Running it twice changes nothing.

Where the gate is, and why (local metres, x east, z south, origin at the shed centre):
- The parking strip and the north part of the pad sit about 3 m below the Portway behind a bank (EA LiDAR DTM
  10.6-11 m against 13.8-14 m). The photos show the tarmac inside the gate level with the road, which is only true
  where the pad rises to road level: its west edge south of z = -4 (13.3-13.6 m).
- The photo from the shed yard looks straight down the old track to the yard and sees the blue tipper lorry that is
  parked just outside the gate in the gate photos. The track's line meets the road verge at about z = 9.
- So the gate is on the Portway's east verge at z = 9, west of the shed, and vehicles come in from the Portway there.

Usage: python3 place-gate.py
"""
import json, math, os, sys

sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from page import BOUNDARY, PORTWAY, ROAD, ROOT, inside

LAYOUT = os.path.join(ROOT, 'models', 'site', 'layout.json')

# from the middle of the Portway over half its median, the bus lane, the traffic lane, the kerb and 1.5 m of verge, plus 0.3 to the fence line
FENCE_OFFSET = ROAD['median'] / 2 + ROAD['bus'] + ROAD['lane'] + ROAD['kerb'] + 1.5 + 0.3
GATE_Z = 9.0
NORTH_END, SOUTH_END = -108.0, 33.0   # as far as the fence goes along the Portway


def centre_at(z):
    for (x1, z1), (x2, z2) in zip(PORTWAY, PORTWAY[1:]):
        if z1 <= z <= z2:
            t = (z - z1) / (z2 - z1)
            return x1 + (x2 - x1) * t, (x2 - x1, z2 - z1)
    raise ValueError(z)


def verge(z, extra=0.0):
    """Point on the fence line at z, and the unit vector pointing north along the road."""
    x, (dx, dz) = centre_at(z)
    L = math.hypot(dx, dz); ux, uz = dx / L, dz / L          # southwards along the road
    ex, ez = -uz, ux                                         # east of the road (normal)
    if ex < 0:
        ex, ez = -ex, -ez
    return (x + ex * (FENCE_OFFSET + extra), z + ez * (FENCE_OFFSET + extra)), (-ux, -uz)


def yaw_for(vx, vz):
    """three.js yaw that turns a model's local +x onto the direction (vx, vz)."""
    return math.atan2(-vz, vx)


# Five boulders from before the gate was moved south to z = 9. They stay until Harry has looked at the photos and said whether they are there
EARLIER = {(-68.04, -4.85), (-68.22, -7.29), (-68.83, -9.35), (-69.02, -11.89), (-69.75, -14.65)}
d = json.load(open(LAYOUT))
# its own boulders are the ones stretched upwards, with three scales instead of one
items = [i for i in d['items'] if i[0] not in ('gate_portway', 'chainlink_fence') and not (i[0] == 'boulder_01' and type(i[4]) is list and (i[1], i[2]) not in EARLIER)]
new = []

# the gate: local +x points north along the verge (your right as you look out), local +z into the site
(gx, gz), north = verge(GATE_Z)
gate_yaw = yaw_for(*north)
new.append(['gate_portway', round(gx, 2), round(gz, 2), round(gate_yaw % (2 * math.pi), 3), 1.0])
# the gate model runs from 2.64 m south of its centre (left post) to 6.9 m north (side gate post)
def along(z0, z1):
    """Chain-link bays on the fence line between two z values, where the page shows them: it draws nothing past the boundary."""
    n = max(1, round(abs(z1 - z0) / 2.5))
    for k in range(n):
        z = z0 + (z1 - z0) * (k + .5) / n
        (x, zz), nv = verge(z)
        (xa, za), _ = verge(z0 + (z1 - z0) * k / n); (xb, zb), _ = verge(z0 + (z1 - z0) * (k + 1) / n)
        L = math.hypot(xb - xa, zb - za)
        if any(inside(BOUNDARY, *p) for p in ((xa, za), (x, zz), (xb, zb))): new.append(['chainlink_fence', round(x, 2), round(zz, 2), round(yaw_for(*nv) % (2 * math.pi), 3), [round(L / 2.5, 3), 1, 1]])

gate_south = GATE_Z + 2.64 * abs(north[1])
gate_north = GATE_Z - 6.9 * abs(north[1])
along(gate_north, NORTH_END)
along(gate_south, SOUTH_END)
# boulders: a row of large dark limestone boulders inside the fence, from in front of the side gate northwards (photos)
for k, (dz, s) in enumerate([(-5.0, .9), (-7.1, .8), (-9.3, .95), (-11.6, .78), (-13.8, .88), (-16.2, .82), (-18.8, .9)]):
    (x, z), _ = verge(GATE_Z + dz, extra=1.1 + 0.25 * (k % 2))
    # about 1.5 m across and 1.1 m showing above the ground once bedded in, like the photos
    new.append(['boulder_01', round(x, 2), round(z, 2), round((k * 2.39) % 6.28, 3), [round(1.15 * s, 3), round(1.75 * s, 3), round(1.15 * s, 3)]])

d['items'] = items + new
with open(LAYOUT, 'w') as f:
    f.write('{"about":' + json.dumps(d['about']) + ',\n"items":[\n' + ',\n'.join(json.dumps(i, separators=(',', ':')) for i in d['items']) + '\n]}\n')
# keep the gateway and the boulders clear: drop undergrowth from models/realism/planting.json on the tarmac apron
# inside the gate and right round each boulder
PLANTING = os.path.join(ROOT, 'models', 'realism', 'planting.json')
pl = json.load(open(PLANTING)); c, s = math.cos(gate_yaw), math.sin(gate_yaw); dropped = 0
for key in pl:
    keep = []
    for it in pl[key]:
        dx, dz = it[0] - gx, it[1] - gz
        lx, lz = dx * c - dz * s, dx * s + dz * c   # into the gate's own frame
        near_boulder = any(n[0] == 'boulder_01' and math.hypot(it[0] - n[1], it[1] - n[2]) < 1.9 for n in new)
        if (-3.2 < lx < 3.3 and -0.5 < lz < 5.5) or near_boulder:
            dropped += 1
        else:
            keep.append(it)
    pl[key] = keep
with open(PLANTING, 'w') as f:
    json.dump(pl, f, separators=(',', ':'))
print('cleared', dropped, 'plants from the gateway')
print('gate at', round(gx, 2), round(gz, 2), 'yaw', round(math.degrees(gate_yaw), 1), 'deg;', len(new), 'items placed')
