"""Paints the mural onto the photographed boards, so the grain, gaps and knots still show through.
  python3 paint.py <folder with wall.png and gable.png from make-mural.mjs>
Writes models/realism/mural-north.webp and mural-west.webp. Needs numpy and Pillow."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'realism')
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
rng = np.random.default_rng(4)


def shade(im, blur):
    """How much lighter or darker each spot is than the wall around it."""
    g = im.convert('L')
    a = np.asarray(g, 'float32') + 6
    b = np.asarray(g.filter(ImageFilter.GaussianBlur(blur)), 'float32') + 6
    return a / b


def noise(w, h, cell):
    n = Image.fromarray(rng.integers(0, 255, (h // cell + 2, w // cell + 2), 'uint8')).resize((w, h), Image.BICUBIC)
    return np.asarray(n, 'float32') / 255


def streaks(w, h):   # weather runs down the boards
    n = Image.fromarray(rng.integers(0, 255, (h // 60 + 2, w // 4), 'uint8')).resize((w, h), Image.BICUBIC)
    return np.asarray(n, 'float32') / 255


def paint(wall, art, sh, alpha):
    h, w = sh.shape
    grain = np.clip(sh, .35, 1.35)
    # paint sits thinner on the raised grain and misses the gaps between boards
    worn = np.clip((streaks(w, h) * .55 + noise(w, h, 80) * .45 - .62) * 1.6, 0, .16)
    a = alpha * np.clip(.96 - worn - np.clip(.62 - sh, 0, 1) * .8, 0, 1)
    col = art * (grain ** .8)[..., None] * (.94 + .1 * noise(w, h, 90))[..., None]
    return np.clip(wall * (1 - a[..., None]) + col * a[..., None], 0, 255).astype('uint8')


# North wall
W, H = 3072, 608
photo = Image.open(R + '/shed-north.webp').convert('RGB')
board = 357  # the boards end here in the 512 px photo, the wider planks start
clean = photo.crop((1085, 0, 1580, board))   # the one long stretch without graffiti
base = photo.copy()
x, flip = 44, False
while x < W:
    base.paste(clean.transpose(Image.FLIP_LEFT_RIGHT) if flip else clean, (x, 0)); x += clean.width; flip = not flip
tag = photo.crop((1590, board + 14, 1980, 512))  # clean planks laid over the tag on the right
m = Image.new('L', tag.size, 0); m.paste(255, (40, 0, tag.width - 40, tag.height))
base.paste(tag, (2130, board + 14), m.filter(ImageFilter.GaussianBlur(14)))
base = base.resize((W, H), Image.LANCZOS)
art = Image.open(src + '/wall.png').convert('RGB').resize((W, H), Image.LANCZOS)
alpha = np.ones((H, W), 'float32'); alpha[:, :42] = 0; alpha[:8] = 0   # downpipe and the shadow under the eaves stay
b = round(board * H / 512)
sh = shade(base, 40); sh[b - 3:b + 3] = np.minimum(sh[b - 3:b + 3], .45)
north = paint(np.asarray(base, 'float32'), np.asarray(art, 'float32'), sh, alpha)
Image.fromarray(north).save(R + '/mural-north.webp', quality=80, method=6)

# Avon gable
g = Image.open(R + '/shed-west.webp').convert('RGB')
# faint tags right of the sign: lay the clean boards from just above over them
up = g.crop((612, 110, 925, 272)).transpose(Image.FLIP_TOP_BOTTOM)
m = Image.new('L', up.size, 0); m.paste(255, (10, 8, up.width - 6, up.height)); g.paste(up, (612, 272), m.filter(ImageFilter.GaussianBlur(4)))
edge = 449
a = Image.open(src + '/gable.png').convert('RGBA'); ah = round(300 / 250 * 600 * .81 / 2.77)
a = a.resize((1024, ah), Image.LANCZOS)
full = Image.new('RGBA', g.size); full.paste(a, (0, edge - ah))
f = np.asarray(full, 'float32'); al = f[..., 3] / 255
for x0, y0, x1, y1 in [(0, 322, 206, 381), (198, 278, 372, 332), (430, 48, 608, 271), (928, 254, 1024, 364)]: al[y0:y1, x0:x1] = 0
west = paint(np.asarray(g, 'float32'), f[..., :3], shade(g, 26), al)
Image.fromarray(west).save(R + '/mural-west.webp', quality=82, method=6)
for n in ('north', 'west'): print(n, os.path.getsize(f'{R}/mural-{n}.webp') // 1024, 'KB')
