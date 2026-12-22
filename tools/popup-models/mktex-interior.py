# Textures for the interior models (interior.mjs): two rugs, a welcome chalkboard, a tea sign and three botanical prints.
# Run from this folder: python3 mktex-interior.py   (needs Pillow). Everything is drawn here; no outside images.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math
B = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'; R = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'

def weave(im, seed, k=10):
    """Fine woven noise so a rug doesn't look printed."""
    random.seed(seed); px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            n = random.randint(-k, k) + (4 if (x // 2 + y // 2) % 2 else -4)
            r, g, b = px[x, y]; px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))
    return im

def centred(d, y, t, f, fill, w):
    d.text(((w - d.textlength(t, font=f)) / 2, y), t, font=f, fill=fill)

# Kilim, 3.0 x 2.0 m: bands of terracotta, cream, ochre and deep blue with stepped diamonds
W, H = 768, 512
RUST, CREAM, OCHRE, INK, SAGE, PLUM = (168, 78, 48), (226, 212, 184), (196, 142, 62), (40, 54, 78), (122, 134, 100), (104, 50, 54)
im = Image.new('RGB', (W, H), RUST); d = ImageDraw.Draw(im)
bands = [(0, 44, INK), (44, 60, CREAM), (60, 150, RUST), (150, 166, OCHRE), (166, 346, CREAM), (346, 362, OCHRE), (362, 452, RUST), (452, 468, CREAM), (468, 512, INK)]
for a, b, c in bands: d.rectangle([0, a, W, b], fill=c)
def diamond(cx, cy, rx, ry, cols):
    for i, c in enumerate(cols):
        k = 1 - i / len(cols); d.polygon([(cx - rx * k, cy), (cx, cy - ry * k), (cx + rx * k, cy), (cx, cy + ry * k)], fill=c)
for i in range(6): diamond(64 + i * 128, 256, 62, 84, [INK, RUST, OCHRE, CREAM, PLUM])
for i in range(7): diamond(i * 128, 256, 26, 40, [SAGE, CREAM, RUST])
for y0 in (105, 407):
    for i in range(13): diamond(32 + i * 64 - 32, y0, 28, 34, [CREAM, INK, OCHRE])
for y0 in (22, 490):
    for x in range(0, W, 32): d.polygon([(x, y0 + 12), (x + 16, y0 - 12), (x + 32, y0 + 12)], fill=OCHRE)
for y0 in (52, 158, 354, 460):
    for x in range(0, W, 16): d.rectangle([x, y0 - 3, x + 7, y0 + 3], fill=INK if y0 in (158, 354) else RUST)
weave(im, 3).filter(ImageFilter.GaussianBlur(.5)).save('tex/rug_kilim.jpg', quality=64)

# Berber-style wool rug, 2.4 x 1.7 m: undyed cream with a loose dark lattice
W, H = 640, 448
im = Image.new('RGB', (W, H), (224, 214, 194)); d = ImageDraw.Draw(im); random.seed(5)
for i in range(-4, 9):
    for s in (1, -1):
        x0 = i * 107 + random.randint(-5, 5); pts = [(x0 + s * y * .62 + random.randint(-3, 3) + (0 if s > 0 else 448 * .62), y) for y in range(0, H + 1, 32)]
        d.line(pts, fill=(58, 48, 42), width=5)
for x in range(0, W, 107):
    for y in range(40, H, 173): d.polygon([(x + 53, y - 9), (x + 62, y), (x + 53, y + 9), (x + 44, y)], fill=(150, 84, 52))
d.rectangle([0, 0, W - 1, H - 1], outline=(58, 48, 42), width=10)
weave(im, 9, 14).filter(ImageFilter.GaussianBlur(.8)).save('tex/rug_berber.jpg', quality=64)

# Welcome chalkboard, 0.55 x 0.85 m
W, H = 330, 510
im = Image.new('RGB', (W, H), (34, 38, 36)); d = ImageDraw.Draw(im); random.seed(2)
for _ in range(500): x, y = random.randint(0, W), random.randint(0, H); d.line([(x, y), (x + random.randint(8, 50), y + random.randint(-2, 2))], fill=(46, 50, 48), width=random.randint(1, 3))
chalk = (236, 232, 220); warm = (232, 190, 120)
centred(d, 26, 'Welcome', ImageFont.truetype(B, 50), chalk, W)
centred(d, 88, 'to Kiva', ImageFont.truetype(R, 30), warm, W)
d.line([(60, 140), (270, 140)], fill=chalk, width=2)
for i, (t, c) in enumerate([('Check in at the desk', chalk), ('Change on your left', chalk), ('Robes & towels inside', chalk), ('', chalk), ('Tea and water', warm), ('help yourself', warm), ('', chalk), ('Shoes off · phones away', chalk), ('breathe', warm)]):
    centred(d, 162 + i * 36, t, ImageFont.truetype(R, 22), c, W)
im.filter(ImageFilter.GaussianBlur(.4)).save('tex/board_welcome.jpg', quality=82)

# Small tea sign, 0.4 x 0.14 m
im = Image.new('RGB', (400, 140), (38, 42, 40)); d = ImageDraw.Draw(im)
centred(d, 18, 'TEA  ·  WATER', ImageFont.truetype(B, 40), chalk, 400); centred(d, 82, 'help yourself', ImageFont.truetype(R, 30), warm, 400)
im.save('tex/sign_tea.jpg', quality=82)

# Three botanical prints on one sheet (each 0.3 x 0.42 m): fern, oak sprig, reed
W, H = 3 * 220, 308
im = Image.new('RGB', (W, H), (238, 232, 216)); d = ImageDraw.Draw(im); random.seed(8)
def leaf(x, y, a, l, w, c):
    ca, sa = math.cos(a), math.sin(a); pts = []
    for t in range(0, 11): u = t / 10; pts.append((x + ca * l * u - sa * w * math.sin(u * math.pi), y + sa * l * u + ca * w * math.sin(u * math.pi)))
    for t in range(10, -1, -1): u = t / 10; pts.append((x + ca * l * u + sa * w * math.sin(u * math.pi), y + sa * l * u - ca * w * math.sin(u * math.pi)))
    d.polygon(pts, fill=c)
G1, G2, G3, BR = (70, 98, 62), (96, 120, 70), (58, 80, 66), (96, 76, 52)
# fern
x0 = 110
for i in range(22):
    u = i / 21; y = 280 - u * 240; x = x0 + 14 * math.sin(u * 2.2); l = 62 * (1 - u) ** .7 + 6
    for s in (1, -1): leaf(x, y, -math.pi / 2 + s * (1.15 - .25 * u), l, 5.5, G1 if i % 2 else G2)
d.line([(x0, 284), (x0 + 14 * math.sin(2.2), 36)], fill=BR, width=3)
# oak sprig
x0 = 330; d.line([(x0 - 30, 280), (x0, 170), (x0 + 22, 60)], fill=BR, width=4)
for (x, y, a) in [(x0 - 20, 240, -2.6), (x0 - 8, 200, -.3), (x0, 170, -2.4), (x0 + 6, 140, -.5), (x0 + 12, 110, -2.2), (x0 + 18, 80, -.8), (x0 + 22, 60, -1.5)]:
    for k in range(4): leaf(x + math.cos(a) * k * 14, y + math.sin(a) * k * 14, a + (.9 if k % 2 else -.9), 17, 8, G3)
    leaf(x, y, a, 66, 13, G2)
for (x, y) in [(x0 - 26, 262), (x0 + 16, 96)]: d.ellipse([x - 7, y - 9, x + 7, y + 9], fill=(150, 110, 60)); d.pieslice([x - 8, y - 12, x + 8, y + 2], 180, 360, fill=BR)
# reeds
x0 = 550
for i in range(7):
    x = x0 - 54 + i * 18 + random.randint(-4, 4); top = random.randint(40, 110); lean = random.randint(-14, 14)
    d.line([(x, 286), (x + lean, top)], fill=G3, width=3)
    if i % 2 == 0: d.rounded_rectangle([x + lean - 5, top - 4, x + lean + 5, top + 44], radius=5, fill=(92, 64, 44))
    else: leaf(x, 286, -math.pi / 2 + lean / 200 + .12, 286 - top - 20, 5, G2)
for k in range(3): d.rectangle([k * 220 + 10, 10, k * 220 + 209, 297], outline=(206, 198, 178), width=2)
im.filter(ImageFilter.GaussianBlur(.5)).save('tex/prints_botanical.jpg', quality=80)
print('ok')
