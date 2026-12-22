"""Straightens the real information board out of Harry's photo 9b606372 so the stills show it, not a stand-in.
   python board_photo.py <photo> <work>/board.png      The photo and the result stay out of the public repo."""
import sys

import numpy as np
from PIL import Image

QUAD = [(131.2, 1285.5), (354.5, 1265.8), (480.0, 1365.0), (266.2, 1397.0)]   # corners in the photo: top left, top right, bottom right, bottom left
W, H = 1000, 740
A, b = [], []
for (x, y), (u, v) in zip([(0, 0), (W, 0), (W, H), (0, H)], QUAD):
    A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
Image.open(sys.argv[1]).convert('RGB').transform((W, H), Image.PERSPECTIVE, np.linalg.solve(np.array(A), np.array(b)), Image.BICUBIC).save(sys.argv[2])
