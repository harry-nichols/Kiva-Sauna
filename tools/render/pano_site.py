"""Packs the 360 pictures for the tour360 page: full size, small and thumbnail WebP files, and stops.json with the words.
   python pano_site.py <folder of finished PNGs and spots.json> <folder for the page>"""
import json
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..'); src, out = sys.argv[1:3]
spots = json.load(open(f'{HERE}/pano.json'))['spots']; seen = json.load(open(f'{src}/spots.json'))
words = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import {pathToFileURL} from 'url';const m=await import(pathToFileURL(process.argv[1]));console.log(JSON.stringify(m.TOURS.phase2.stops))", os.path.abspath(f'{REPO}/tour/stops.js')], capture_output=True, check=True, text=True).stdout)
for d in ('pano', 'small', 'thumb'): os.makedirs(f'{out}/{d}', exist_ok=True)


def crop(im, eye, to, w=400, h=250, fov=62):
    """An ordinary picture cut out of the round one, facing `to`."""
    a = np.asarray(im); H, W = a.shape[:2]; dx, dy, dz = (t - e for t, e in zip(to, eye)); yaw, pitch = np.arctan2(dx, -dz), np.arctan2(dy, np.hypot(dx, dz)); f = h / 2 / np.tan(np.radians(fov) / 2)
    x, y = np.meshgrid(np.arange(w) - w / 2 + .5, h / 2 - np.arange(h) - .5); y, z = y * np.cos(pitch) + f * np.sin(pitch), f * np.cos(pitch) - y * np.sin(pitch)
    u = ((np.arctan2(x, z) + yaw) / (2 * np.pi) + .5) % 1; v = .5 - np.arctan2(y, np.hypot(x, z)) / np.pi
    return Image.fromarray(a[(v * H).astype(int).clip(0, H - 1), (u * W).astype(int) % W])


stops = []
for s in words:
    k = s['key']; file = f'{src}/{k}.png'
    if not os.path.exists(file): print('no picture yet:', k); continue
    p = f'{out}/pano/{k}.webp'
    if not os.path.exists(p) or os.path.getmtime(p) < os.path.getmtime(file):
        im = Image.open(file).convert('RGB'); im.save(p, quality=84, method=4); half = im.resize((1536, 768), Image.LANCZOS); half.save(f'{out}/small/{k}.webp', quality=74)
        crop(im.resize((3072, 1536), Image.LANCZOS), seen[k]['eye'], seen[k]['to']).save(f'{out}/thumb/{k}.webp', quality=80)
    w = {n: spots[k].get(n, s.get(n)) for n in ('label', 'title', 'text')}
    stops.append({'key': k, **w, 'short': spots[k].get('short', w['label']), **seen[k], 'bytes': os.path.getsize(p)})
keys = {s['key'] for s in stops}
for s in stops: s['sees'] = [k for k in s['sees'] if k in keys]
json.dump(stops, open(f'{out}/stops.json', 'w'), ensure_ascii=False, indent=1)
for f in ('index.html', 'tour.css', 'tour.js'): shutil.copy(f'{REPO}/tour360/{f}', out)
print(len(stops), 'stops,', round(sum(s['bytes'] for s in stops) / 1e6, 1), 'MB')
