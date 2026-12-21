"""Overcast sky from Poly Haven's CC0 "overcast_soil_puresky" 4k HDRI: python3 make-sky.py <file.hdr>
The cloud is within normal photo range, so one small image serves as both the backdrop and the light source."""
import os, sys
import cv2
import numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'realism', 'sky.webp')
i = cv2.resize(cv2.imread(sys.argv[1], -1), (3072, 1536), interpolation=cv2.INTER_AREA)
i = i / np.median(i[:768]) * .72
i = i / (1 + i * .22)          # gentle shoulder for the bright gaps
g = i.mean(2, keepdims=True); i = g + (i - g) * .7
i *= np.array([1.05, 1.0, .965])   # slightly cool, as in the photos (BGR)
v = np.linspace(0, 1, 1536)[:, None, None]
haze = np.array([.64, .635, .625])
k = np.clip(1 - (.5 - v) / .09, 0, 1) ** 1.5 * (v <= .5)
i = i * (1 - k * .75) + haze * k * .75
land = np.array([.055, .085, .075])  # light bounced off wet winter ground
b = np.clip((v - .5) / .03, 0, 1)
i = np.where(v > .5, haze * (1 - b) + land * b, i)
cv2.imwrite(OUT, (np.clip(i, 0, 1) ** (1 / 2.2) * 255).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 80])
