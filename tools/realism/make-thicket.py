"""Layers the winter tree and undergrowth sprites into three cards of dense woodland edge, seen side on.
  python3 make-thicket.py     (after make-plants.py)
Writes models/realism/thicket.webp (three square cells) and the "thicket" heights in sprites.json."""
import json, os
import numpy as np
from PIL import Image, ImageEnhance
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'realism')
N, CELLS = 640, 3
trees = Image.open(OUT + '/trees.webp').convert('RGBA'); plants = Image.open(OUT + '/plants.webp').convert('RGBA')
tw, pw, ph = trees.width // 6, plants.width // 4, plants.height // 3
tree = lambda k: trees.crop((k * tw, 0, (k + 1) * tw, trees.height))
plant = lambda k: plants.crop((k % 4 * pw, k // 4 * ph, (k % 4 + 1) * pw, (k // 4 + 1) * ph))
rng = np.random.default_rng(11)


def put(cell, im, x, h, light, aspect):
    """Stands a sprite on the ground at x (0 to 1), h of the cell high, darker the deeper it is in the wood."""
    im = im.crop(im.getbbox()); H = int(h * N); W = max(8, int(H * im.width / im.height * aspect))
    im = im.resize((W, H), Image.LANCZOS)
    if rng.random() < .5: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    rgb = ImageEnhance.Brightness(im.convert('RGB')).enhance(light); rgb.putalpha(im.getchannel('A'))
    layer = Image.new('RGBA', cell.size); left = int(np.clip(x * N - W / 2, 4, max(4, N - W - 4)))
    layer.paste(rgb, (left, N - H)); cell.alpha_composite(layer)


sheet, tops = Image.new('RGBA', (N * CELLS, N)), []
for c in range(CELLS):
    cell = Image.new('RGBA', (N, N))
    for depth in range(4):                                  # back to front
        light = .66 + .11 * depth
        for x in (np.arange(6) + rng.uniform(.1, .9, 6)) / 6:
            edge = 1 - .45 * abs(2 * x - 1) ** 2            # lower towards the ends, so neighbouring cards blend
            k = rng.choice([2, 3, 4, 5, 0], p=[.3, .32, .14, .16, .08])
            put(cell, tree(k), x, edge * rng.uniform(.62, .97) * (1 - .13 * depth), light, 1.05)
        for x in (np.arange(5) + rng.uniform(.1, .9, 5)) / 5:
            put(cell, plant(rng.choice([5, 6, 1, 9, 0])), x, rng.uniform(.16, .32), light, 1.2)
    a = np.asarray(cell)[..., 3] > 90
    tops.append(round(1 - float(np.argmax(a.sum(1) > 6)) / N, 3))
    sheet.paste(cell, (c * N, 0))
sheet.save(OUT + '/thicket.webp', quality=70, alpha_quality=70, method=6)
j = json.load(open(OUT + '/sprites.json')); j['thicket'] = tops
json.dump(j, open(OUT + '/sprites.json', 'w'))
print(tops, os.path.getsize(OUT + '/thicket.webp') // 1024, 'KB')
