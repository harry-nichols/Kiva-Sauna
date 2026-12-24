"""Cuts the site out of Environment Agency LiDAR point clouds (tile ST57ne, Open Government Licence).
Download and unzip, for example:
  https://environment.data.gov.uk/tiles/collections/survey/lidar_point_cloud/2024/NaN/ST5575   (and .../2021/NaN/ST5575)
then: python3 read-lidar.py <folder of .laz> <out.npy>
Columns: x east, z south (metres from the shed centre), height AOD, intensity, class, return number, number of returns."""
import glob, os, sys
import laspy
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from page import E0, N0
parts = []
for f in glob.glob(sys.argv[1] + '/*.laz'):
    with laspy.open(f) as r:
        for c in r.chunk_iterator(4_000_000):
            x, z = np.asarray(c.x) - E0, N0 - np.asarray(c.y)
            m = (abs(x) < 125) & (abs(z) < 135)
            if m.any():
                parts.append(np.stack([np.asarray(a, 'float32')[m] for a in (x, z, c.z, c.intensity, c.classification, c.return_number, c.number_of_returns)], 1))
p = np.concatenate(parts)
np.save(sys.argv[2], p)
print(p.shape)
