"""Can a car or van tow a trailer sauna from the Portway gate to the slab? Checks route/route.json against the EA LiDAR.
  python3 check.py <2024.npy> [<2021.npy> ...]      (point clouds cut out by tools/realism/read-lidar.py)
Drives a tow vehicle's front along the line, lets the trailer cut the corners as it would, and measures the room left to anything
standing 0.45 to 3.5 m above the ground, the slope along and across, and the bumps a low trailer could ground on.
Sizes are typical, not the hire firm's: ask them for theirs. Soft ground can't be read from a survey."""
import json, os, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__))
WHEELBASE, OVERHANG, DRAWBAR, WIDTH = 3., 1.1, 4., 2.3      # tow vehicle's wheelbase and rear axle to hitch; trailer's hitch to axle and width
line = np.array(json.load(open(HERE + '/../../route/route.json'))['line'], float)
s = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]; t = np.arange(0, s[-1], .1)
front = np.stack([np.interp(t, s, line[:, k]) for k in (0, 1)], 1)
h = front[8] - front[0]; h /= np.hypot(*h); rear = front[0] - h * WHEELBASE; axle = rear - h * (OVERHANG + DRAWBAR)
R, A, D = [], [], []
for p in front:                                                       # each axle is pulled straight towards what tows it
    d = p - rear; d /= np.hypot(*d); rear = p - d * WHEELBASE; hitch = rear - d * OVERHANG
    e = hitch - axle; e /= np.hypot(*e); axle = hitch - e * DRAWBAR; R.append(rear); A.append(axle); D.append(e)
R, A, D = map(np.array, (R, A, D))
bend = np.degrees(np.arccos(np.clip((D * np.gradient(front, axis=0) / np.hypot(*np.gradient(front, axis=0).T)[:, None]).sum(1), -1, 1)))
off = cKDTree(front).query(A)[0]
print(f'{s[-1]:.0f} m long; the trailer cuts the corners by up to {off[60:].max():.1f} m, so it sweeps {WIDTH + off[60:].max():.1f} m')
for f in sys.argv[1:]:
    p = np.load(f); p = p[(abs(p[:, 0]) < 110) & (abs(p[:, 1]) < 130) & ~np.isin(p[:, 4], (7, 18))]; g = p[p[:, 4] == 2]
    S = .5; n = np.zeros((560, 480)); a = n.copy(); i, j = ((g[:, 1] + 140) / S).astype(int), ((g[:, 0] + 120) / S).astype(int)
    np.add.at(n, (i, j), 1); np.add.at(a, (i, j), g[:, 2])
    ground = gaussian_filter(a, 1.2) / (gaussian_filter(n, 1.2) + 1e-9)
    at = lambda q: map_coordinates(ground, [(q[:, 1] + 140) / S - .5, (q[:, 0] + 120) / S - .5], order=1)
    up = p[:, 2] - at(p); tree = p[(up > .45) & (up < 3.5), :2]
    room = []
    for q, d in zip(A, D):                                            # clear width across the trailer's own line, at its axle
        r = tree[(abs(tree - q) < 9).all(1)] - q; along, side = r @ d, r @ np.array([-d[1], d[0]]); near = abs(along) < .8
        l, rt = side[near & (side < 0)], side[near & (side >= 0)]; room.append((-l.max() if len(l) else 9, rt.min() if len(rt) else 9))
    room = np.array(room)[70:]; tot = room.sum(1); z = at(front); k = 15; slope = (z[k:] - z[:-k]) / (k * .1)
    n2 = np.stack([-D[:, 1], D[:, 0]], 1); cross = (at(A + n2) - at(A - n2)) / 2
    print(os.path.basename(f)); q = A[70:]
    for i in np.argsort(tot)[:1]: print(f'  narrowest gap {tot[i]:.1f} m at {q[i].round(1)}')
    side = room.min(1) - WIDTH / 2
    for lo in range(0, len(side), 200):
        i = lo + side[lo:lo + 200].argmin(); print(f'  {lo / 10 + 7:.0f} m on: gap {tot[lo:lo + 200].min():.1f} m; least room beside the trailer {side[i]:.1f} m at {q[i].round(1)}')
    print(f'  steepest along {abs(slope).max():.0%} at {front[abs(slope).argmax()].round(1)} over 1.5 m; 20 m on {abs(slope[200:]).max():.0%}; sideways 20 m on {np.percentile(abs(cross[200:]), 95):.0%}, at worst {abs(cross[200:]).max():.0%} at {A[200:][abs(cross[200:]).argmax()].round(1)}')
