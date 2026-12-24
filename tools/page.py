"""The shed, the site's edge and the Portway from place.js, for the scripts that make the ground, the plants and the maps.
Metres east (x) and south (z) of the shed centre in the survey. From a script in a folder beside this file:
  sys.path.append(os.path.join(HERE, '..')); from page import SHED, inside"""
import json, math, os, re

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
E0, N0 = 355125.4, 175333.1            # where x and z are 0, British National Grid
_place = open(os.path.join(ROOT, 'place.js'), encoding='utf8').read()
_sizes = lambda name: {k: float(v) for k, v in re.findall(r'(\w+): (-?[\d.]+)', re.search(rf'const {name} = \{{(.*?)\}}', _place)[1])}
_line = lambda name: json.loads(re.search(rf'const {name} = (\[\[.*?\]\]);', _place, re.S)[1])
SHED, ROAD, BOUNDARY, PORTWAY = _sizes('SHED'), _sizes('ROAD'), _line('BOUNDARY'), _line('PORTWAY')
_c, _s = math.cos(math.radians(SHED['turn'])), math.sin(math.radians(SHED['turn']))


def world(x, z):
    """Metres along and across the shed (x to its east end, z towards the canopy) to metres on the site. Numbers or arrays."""
    return SHED['x'] + x * _c + z * _s, SHED['z'] - x * _s + z * _c


def local(x, z):
    """The other way round."""
    x, z = x - SHED['x'], z - SHED['z']
    return x * _c - z * _s, x * _s + z * _c


def inside(line, x, z):
    c = False
    for (ax, az), (bx, bz) in zip(line, line[-1:] + line[:-1]):
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
