"""Makes the web versions of a 360 photo spot's pictures: python tools/spots/pack.py <spot> <folder of PNGs named by phase>
   Each <phase>.png (current, phase1, growth, phase2) becomes spots/<spot>/<phase>.webp and a small one that shows while it loads.
   Afterwards raise PICS in spots/spots.js, so that browsers fetch the new ones."""
import os
import sys

from PIL import Image

spot, src = sys.argv[1:3]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'spots', spot); os.makedirs(out, exist_ok=True)
for k in ('current', 'phase1', 'growth', 'phase2'):
    if not os.path.exists(f'{src}/{k}.png'): print('no picture yet:', k); continue
    im = Image.open(f'{src}/{k}.png').convert('RGB'); assert im.width == 2 * im.height, f'{k} is not twice as wide as it is high'
    if im.width > 6144: im = im.resize((6144, 3072), Image.LANCZOS)
    im.save(f'{out}/{k}.webp', quality=84, method=4); im.resize((1536, 768), Image.LANCZOS).save(f'{out}/{k}-small.webp', quality=74)
    print(k, round(os.path.getsize(f'{out}/{k}.webp') / 1e6, 1), 'MB')
