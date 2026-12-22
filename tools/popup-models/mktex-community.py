# Textures for the community-built models (community.mjs): the reserve map, the sightings board, painted tiles, log names and trail posts.
# Run from this folder: python3 mktex-community.py   (needs Pillow). Everything is drawn here; no outside images.
# The map is a sketch, not to scale. It leaves the ponds off on purpose: protected newts live there and nobody should be sent to them. The Trust has not agreed to any of this, so its logo is not used.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math
D = '/usr/share/fonts/truetype/dejavu/'; B = D + 'DejaVuSerif-Bold.ttf'; R = D + 'DejaVuSerif.ttf'
F = lambda p, s: ImageFont.truetype(p, s)
CREAM, INK, GREEN, LEAF, SKY, RUST, OCHRE, BLUE = (240, 232, 212), (44, 48, 44), (74, 106, 66), (126, 152, 88), (150, 186, 196), (176, 88, 54), (212, 160, 70), (70, 120, 148)

def grain(im, seed, k=9):
    random.seed(seed); px = im.load(); w, h = im.size
    for y in range(h):
        row = random.randint(-k, k)
        for x in range(w):
            n = row // 2 + random.randint(-3, 3); px[x, y] = tuple(max(0, min(255, c + n)) for c in px[x, y])
    return im
def mid(d, x, y, t, f, fill): d.text((x - d.textlength(t, font=f) / 2, y), t, font=f, fill=fill)
def tree(d, x, y, r, c=GREEN): d.rectangle([x - 2, y, x + 2, y + r * 1.4], fill=(96, 72, 50)); d.ellipse([x - r, y - r, x + r, y + r], fill=c)
def leaf(d, x, y, s, c): d.ellipse([x - s, y - s * .45, x + s, y + s * .45], fill=c); d.line([(x - s, y), (x + s, y)], fill=CREAM, width=max(1, int(s * .08)))
def bat(d, x, y, s, c): d.polygon([(x - s, y - s * .25), (x - s * .55, y + s * .22), (x - s * .3, y + s * .05), (x, y + s * .4), (x + s * .3, y + s * .05), (x + s * .55, y + s * .22), (x + s, y - s * .25), (x + s * .3, y - s * .22), (x + s * .12, y - s * .42), (x, y - s * .28), (x - s * .12, y - s * .42), (x - s * .3, y - s * .22)], fill=c)
def bee(d, x, y, s, c=OCHRE):
    d.ellipse([x - s * .2, y - s * .75, x + s * .45, y - s * .1], fill=(226, 230, 226)); d.ellipse([x - s, y - s * .5, x + s * .8, y + s * .5], fill=c)
    for k in (-.45, 0, .42): d.line([(x + s * k, y - s * .46), (x + s * k, y + s * .46)], fill=INK, width=max(2, int(s * .18)))
def bird(d, x, y, s, c): d.ellipse([x - s * .8, y - s * .5, x + s * .6, y + s * .5], fill=c); d.ellipse([x + s * .25, y - s * .8, x + s * .95, y - s * .1], fill=c); d.polygon([(x + s * .9, y - s * .5), (x + s * 1.3, y - s * .4), (x + s * .9, y - s * .3)], fill=OCHRE); d.polygon([(x - s * .7, y), (x - s * 1.5, y - s * .3), (x - s * 1.4, y + s * .15)], fill=c); d.ellipse([x + s * .58, y - s * .6, x + s * .7, y - s * .48], fill=INK)
def hog(d, x, y, s):
    for a in range(170, 371, 12): d.line([(x, y), (x + math.cos(math.radians(a)) * s * 1.05, y + math.sin(math.radians(a)) * s * .85)], fill=(92, 70, 52), width=max(2, int(s * .12)))
    d.pieslice([x - s * .9, y - s * .7, x + s * .9, y + s * .7], 180, 360, fill=(110, 84, 60)); d.polygon([(x + s * .6, y - s * .3), (x + s * 1.4, y + s * .02), (x + s * .5, y + s * .06)], fill=(196, 160, 120)); d.ellipse([x + s * 1.3, y - s * .06, x + s * 1.44, y + s * .08], fill=INK)
def whale(d, x, y, s, c): d.pieslice([x - s, y - s * .6, x + s, y + s * .75], 180, 360, fill=c); d.polygon([(x + s * .8, y), (x + s * 1.5, y - s * .7), (x + s * 1.25, y - s * .1), (x + s * 1.75, y - s * .35), (x + s, y + s * .05)], fill=c)
def flower(d, x, y, s, c):
    for a in range(0, 360, 60): d.ellipse([x + math.cos(math.radians(a)) * s * .6 - s * .4, y + math.sin(math.radians(a)) * s * .6 - s * .4, x + math.cos(math.radians(a)) * s * .6 + s * .4, y + math.sin(math.radians(a)) * s * .6 + s * .4], fill=c)
    d.ellipse([x - s * .3, y - s * .3, x + s * .3, y + s * .3], fill=OCHRE)
def worm(d, x, y, s, c):
    p = [(x - s + 2 * s * i / 24, y + math.sin(i / 24 * 9) * s * .28) for i in range(25)]; d.line(p, fill=c, width=int(s * .2), joint='curve'); d.ellipse([p[-1][0] - s * .13, p[-1][1] - s * .13, p[-1][0] + s * .17, p[-1][1] + s * .13], fill=c)

# The painted reserve map, 1.1 x 0.95 m
W, H = 770, 665
im = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(im); random.seed(8)
d.polygon([(0, 110), (W, 96), (W, H), (0, H)], fill=(176, 192, 128))
d.polygon([(0, 110), (70, 104), (52, 300), (80, 480), (46, H), (0, H)], fill=SKY); d.line([(112, 100), (96, 300), (122, 480), (92, H)], fill=(150, 146, 138), width=20)
d.line([(700, 96), (716, 320), (740, H)], fill=(120, 108, 96), width=7)
for i in range(0, 30): d.line([(690 + i * 1.4, 100 + i * 19), (714 + i * 1.4, 100 + i * 19)], fill=(90, 80, 72), width=3)
d.line([(120, 250), (250, 236), (360, 300), (400, 420), (520, 500), (470, 600), (330, 590), (290, 470), (360, 300)], fill=(232, 214, 170), width=13, joint='curve')
for x, y, r in [(210, 160, 20), (252, 150, 24), (300, 166, 18), (640, 180, 24), (662, 230, 20), (650, 290, 22), (672, 350, 18), (200, 350, 20), (228, 390, 24), (190, 430, 18), (660, 440, 22), (640, 560, 24), (672, 610, 20), (180, 560, 22), (214, 600, 18)]: tree(d, x, y, r, random.choice([GREEN, (92, 126, 74), (110, 138, 70)]))
random.seed(3)
for _ in range(42): flower(d, random.randint(420, 610), random.randint(565, 640), random.randint(4, 7), random.choice([RUST, (214, 120, 150), (238, 238, 226), (130, 96, 160)]))
whale(d, 330, 520, 34, BLUE); whale(d, 392, 560, 26, (52, 92, 120))
d.rounded_rectangle([480, 330, 516, 392], 12, fill=(150, 104, 66)); d.ellipse([486, 338, 510, 366], fill=(206, 164, 120))
d.polygon([(330, 262), (366, 236), (402, 262)], fill=RUST); d.rectangle([336, 262, 396, 292], fill=(130, 92, 62))
f = F(B, 19)
for x, y, t in [(365, 200, 'YOU ARE HERE'), (360, 610, 'Whales'), (512, 642, 'Meadow'), (498, 398, 'Wartime women'), (212, 262, 'Portway gate')]:
    w = d.textlength(t, font=f); d.rounded_rectangle([x - w / 2 - 7, y - 3, x + w / 2 + 7, y + 23], 6, fill=CREAM); mid(d, x, y - 2, t, f, RUST if t.startswith('YOU') else INK)
d.rectangle([0, 0, W, 96], fill=GREEN); mid(d, W / 2, 12, 'EXPLORE THE RESERVE', F(B, 43), CREAM); mid(d, W / 2, 65, "Bennett's Patch and White's Paddock  ·  a sketch, not to scale", F(R, 18), (222, 226, 200))
grain(im, 1, 5).filter(ImageFilter.GaussianBlur(.4)).save('tex/reserve_map.jpg', quality=80)

# The sightings side, 0.75 x 0.95 m, chalk on slate
W, H = 525, 665; CH = (226, 228, 218)
im = Image.new('RGB', (W, H), (46, 52, 50)); d = ImageDraw.Draw(im)
mid(d, W / 2, 22, 'SEEN TODAY', F(B, 45), CH); d.line([(50, 88), (W - 50, 92)], fill=OCHRE, width=3)
f = F(R, 27)
for i, (fn, t, a) in enumerate([(lambda x, y: bird(d, x, y, 19, (188, 92, 70)), 'Bullfinch', 'II'), (lambda x, y: bee(d, x, y, 18), 'Bumblebee', 'IIII'), (lambda x, y: worm(d, x, y, 25, (176, 140, 90)), 'Slow worm', 'I'), (lambda x, y: hog(d, x, y + 8, 20), 'Hedgehog', 'I'), (lambda x, y: bat(d, x, y, 28, (166, 160, 176)), 'Bat, at dusk', 'III')]):
    y = 132 + i * 62; fn(72, y); d.text((126, y - 19), t, font=f, fill=CH); d.text((410, y - 19), a, font=f, fill=OCHRE)
d.rounded_rectangle([34, 452, W - 34, 632], 14, outline=OCHRE, width=3)
for i, (t, p, s) in enumerate([('WALK WITH US', B, 34), ('between sessions, free', R, 25), ('Volunteer one Sunday a month', R, 25), ('Sign up at check-in', B, 26)]): mid(d, W / 2, [462, 505, 538, 574][i], t, F(p, s), CH)
im.filter(ImageFilter.GaussianBlur(.6)).save('tex/sightings.jpg', quality=80)

# Bug hotel tiles: eight children's paintings in a row, 1.2 x 0.15 m
S = 96; im = Image.new('RGB', (S * 8, S), CREAM); d = ImageDraw.Draw(im)
for i, (bg, fn) in enumerate([(SKY, lambda x: bee(d, x, 50, 27)), (CREAM, lambda x: flower(d, x, 48, 24, RUST)), (LEAF, lambda x: hog(d, x - 6, 62, 26)), (OCHRE, lambda x: bat(d, x, 46, 38, INK)), (CREAM, lambda x: worm(d, x, 48, 33, GREEN)), (RUST, lambda x: bird(d, x, 52, 24, CREAM)), (SKY, lambda x: whale(d, x - 10, 62, 25, BLUE)), (GREEN, lambda x: flower(d, x, 48, 24, CREAM))]):
    d.rectangle([i * S, 0, i * S + S, S], fill=bg); fn(i * S + S / 2); d.rectangle([i * S, 0, i * S + S - 1, S - 1], outline=(210, 200, 180), width=4)
im.save('tex/tiles.jpg', quality=80)

# Log seats: a reserve's name burned into the sawn top. Avon Wildlife Trust reserves; the Trust chooses the real ones
NAMES = ["Folly Farm", "Goblin Combe", "Browne's Folly", "Willsbridge", "Brandon Hill"]
S = 256
for i, n in enumerate(NAMES):
    t = Image.new('RGB', (S, S), (204, 172, 124)); d = ImageDraw.Draw(t); random.seed(20 + i); cx, cy = 128 + random.randint(-9, 9), 128 + random.randint(-9, 9)
    for r in range(128, 4, -7): c = random.randint(-14, 6); d.ellipse([cx - r, cy - r * .97, cx + r, cy + r * .97], outline=(178 + c, 140 + c, 92 + c), width=2)
    for a in (random.random() * 6.28, random.random() * 6.28): d.line([(cx, cy), (cx + math.cos(a) * 118, cy + math.sin(a) * 118)], fill=(150, 112, 72), width=2)
    parts = n.split(' ') if len(n) > 11 or ' ' in n else [n]; size = min(40, int(210 / max(len(p) for p in parts) * 1.5))
    for j, p in enumerate(parts): mid(d, 128, 128 - len(parts) * size * .6 + j * size * 1.2, p, F(B, size), (66, 40, 24))
    t.save(f'tex/log_name_{i + 1}.jpg', quality=82)

# Trail posts: five pictures cut into the wood, 0.13 x 0.2 m each, with a number
S = 128; im = Image.new('RGB', (S * 5, 200), (150, 116, 82)); d = ImageDraw.Draw(im); C = (64, 42, 28)
for i, fn in enumerate([lambda x: bird(d, x - 4, 76, 25, C), lambda x: bat(d, x, 74, 48, C), lambda x: hog(d, x - 8, 92, 34), lambda x: worm(d, x, 76, 44, C), lambda x: flower(d, x, 76, 32, C)]): fn(i * S + 64); mid(d, i * S + 64, 134, str(i + 1), F(B, 46), C)
grain(im, 4).save('tex/trail_posts.jpg', quality=82)

# Discovery wall, 2.4 x 1.3 m (Vision): the Trust's reserves, what is in season, and how to join in
W, H = 1200, 650
im = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(im)
d.rectangle([0, 0, W, 92], fill=GREEN); d.text((30, 16), 'WILD PLACES NEAR YOU', font=F(B, 48), fill=CREAM)
d.polygon([(40, 130), (300, 112), (520, 150), (560, 330), (500, 560), (250, 610), (70, 520), (28, 320)], fill=(188, 202, 142)); d.line([(30, 300), (150, 292), (250, 330), (360, 300), (556, 350)], fill=BLUE, width=13, joint='curve')
random.seed(6)
for _ in range(26): tree(d, random.randint(90, 500), random.randint(170, 540), random.randint(6, 11), random.choice([GREEN, LEAF]))
f = F(B, 20)   # spread out to read, not surveyed positions
for x, y, t in [(206, 268, "Bennett's Patch"), (362, 238, 'Brandon Hill'), (470, 200, 'Willsbridge'), (110, 190, "Prior's Wood"), (148, 420, 'Goblin Combe'), (330, 486, 'Folly Farm'), (456, 420, "Browne's Folly")]:
    here = t.startswith('Benn'); d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=RUST if here else INK); w = d.textlength(t, font=f); d.rounded_rectangle([x - w / 2 - 5, y + 11, x + w / 2 + 5, y + 36], 5, fill=CREAM); mid(d, x, y + 11, t, f, RUST if here else INK)
mid(d, 290, 616, 'A sketch, not to scale', F(R, 18), INK)
d.text((610, 116), 'In season', font=F(B, 32), fill=RUST)
for i, (t, s) in enumerate([('Spring', 'Slow worms basking'), ('Summer', 'Meadow flowers, bats'), ('Autumn', 'Seeds, berries, fungi'), ('Winter', 'Birds in bare trees')]): d.text((610, 164 + i * 46), t, font=F(B, 24), fill=INK); d.text((716, 164 + i * 46), s, font=F(R, 22), fill=INK)
d.rounded_rectangle([600, 372, 1170, 612], 16, fill=OCHRE); d.text((626, 388), 'Join in', font=F(B, 32), fill=INK)
for i, t in enumerate(['Volunteer here, one Sunday a month', 'Bring your class to build something', 'Come to a bat walk at dusk', 'Become a member']): d.text((626, 440 + i * 40), '•  ' + t, font=F(R, 25), fill=INK)
im.filter(ImageFilter.GaussianBlur(.4)).save('tex/discovery.jpg', quality=82)
# The nest box camera's picture: a blue tit on her nest
im = Image.new('RGB', (320, 200), (58, 44, 34)); d = ImageDraw.Draw(im); random.seed(2)
for _ in range(500): x, y, a = random.gauss(160, 90), random.gauss(150, 26), random.random() * 3.1; d.line([(x, y), (x + math.cos(a) * 26, y + math.sin(a) * 9)], fill=random.choice([(120, 100, 60), (96, 104, 58), (150, 128, 84)]), width=2)
bird(d, 150, 116, 46, (216, 196, 84)); d.pieslice([164, 76, 196, 104], 180, 360, fill=BLUE); d.ellipse([88, 100, 160, 134], fill=BLUE); d.rectangle([0, 0, 320, 22], fill=(20, 22, 22)); d.text((8, 2), 'NEST BOX  ·  LIVE', font=F(B, 14), fill=CREAM)
im.save('tex/nestcam.jpg', quality=82)
# Plant stall board, 1.5 x 0.24 m
im = Image.new('RGB', (900, 144), GREEN); d = ImageDraw.Draw(im); mid(d, 450, 22, 'WILDFLOWERS', F(B, 58), CREAM); mid(d, 450, 96, 'grown for bees and butterflies', F(R, 28), CREAM); flower(d, 90, 72, 30, RUST); flower(d, 810, 72, 30, (214, 120, 150)); im.save('tex/sign_plants.jpg', quality=82)
