"""Packs six Poly Haven (CC0) ground materials into two atlases, graded to match the site photos, then greener at Harry's request (21 Dec 2026).
  python3 make-ground-textures.py <folder with <asset>_diff/_nor/_disp.jpg at 1k>
ground-col.webp: 1024 px layers stacked vertically. ground-nrm.webp: 512 px layers, normal x and y in R and G, height in B."""
import os, sys
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'realism')
# asset, target mean colour (sRGB), contrast, saturation
LAYERS = [('asphalt_04', (72, 75, 80), 1.3, .5), ('asphalt_02', (78, 75, 71), 1.15, .6), ('leafy_grass', (80, 94, 46), 1.3, .8),
          ('concrete_moss', (84, 98, 42), 1.35, .85), ('forest_leaves_03', (62, 70, 40), 1.3, .55), ('gravel_floor', (112, 104, 98), 1.5, .5)]
col, nrm = [], []
for a, mean, con, sat in LAYERS:
    d = np.asarray(Image.open(f'{SRC}/{a}_diff.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype('float32')
    d -= d.mean((0, 1))
    g = d.mean(2, keepdims=True)
    col.append(np.clip((g + (d - g) * sat) * con + np.array(mean, 'float32'), 0, 255).astype('uint8'))
    n = np.asarray(Image.open(f'{SRC}/{a}_nor.jpg').convert('RGB').resize((512, 512), Image.LANCZOS))
    h = np.asarray(Image.open(f'{SRC}/{a}_disp.jpg').convert('L').resize((512, 512), Image.LANCZOS)).astype('float32')
    lo, hi = np.percentile(h, [1, 99])
    nrm.append(np.dstack([n[..., :2], (np.clip((h - lo) / max(hi - lo, 1), 0, 1) * 255).astype('uint8')]))
Image.fromarray(np.concatenate(col)).save(f'{OUT}/ground-col.webp', quality=72, method=6)
Image.fromarray(np.concatenate(nrm)).save(f'{OUT}/ground-nrm.webp', quality=80, method=6)
