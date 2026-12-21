"""Pack Poly Haven (CC0) scans into the small shared textures in models/popup/tex.
Usage: python3 make-tex.py <folder holding the 1k jpgs from dl.polyhaven.org> ../../models/popup/tex
Colour maps are evened out and brightened, so the material colour and per-board tint in the models set the shade."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
load = lambda n, s: Image.open(f'{src}/{n}.jpg').convert('RGB').resize((s, s), Image.LANCZOS)
def lin(a): return (a / 255.) ** 2.2
def colour(name, asset, size, mean, sat=1., contrast=1., flatten=0.):
    im = load(asset + '_diff', size); a = lin(np.asarray(im, np.float32))
    if flatten:   # take out broad light and dark patches so the tile doesn't repeat visibly
        t = Image.new('RGB', (size * 3, size * 3)); [t.paste(im, (x * size, y * size)) for x in range(3) for y in range(3)]
        b = lin(np.asarray(t.filter(ImageFilter.GaussianBlur(size / 7)).crop((size, size, 2 * size, 2 * size)), np.float32)); a *= (b.mean((0, 1)) / b) ** flatten
    g = a.mean(2, keepdims=True); a = g + (a - g) * sat; a *= mean / a.mean(); a = mean * (np.maximum(a, 0) / mean) ** contrast
    Image.fromarray((np.clip(a, 0, 1) ** (1 / 2.2) * 255).astype('uint8')).save(f'{out}/{name}.webp', quality=78, method=6)
def write_normal(name, h, strength):   # h: tileable height map
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255).round().astype('uint8')).save(f'{out}/{name}.webp', quality=80, method=6)
def grain(name, asset, size, strength):   # these scans are nearly flat, so open the grain up from the colour
    write_normal(name, np.asarray(load(asset + '_diff', size).convert('L'), np.float32) / 255, strength)
def dents(name, asset, size, strength):   # sheet metal: broad soft dents, orange peel and the scan's own scratches
    rng = np.random.default_rng(4); f = np.hypot(np.fft.fftfreq(size)[:, None], np.fft.fftfreq(size)[None]) * size
    band = lambda lo, hi: (lambda v: v / v.std())(np.fft.ifft2(np.fft.fft2(rng.normal(size=(size, size))) * ((f >= lo) & (f <= hi))).real)
    g = np.asarray(load(asset + '_diff', size).convert('L'), np.float32) / 255
    write_normal(name, band(2, 7) * .16 + band(60, 110) * .006 + g * .25, strength)
colour('oak-col', 'oak_wood_planks', 1024, .5, .72, 1.5, .5); grain('oak-nrm', 'oak_wood_planks', 768, 2.2)
colour('metal-col', 'green_metal_rust', 512, .72, .12, 1., .6); dents('metal-nrm', 'green_metal_rust', 512, 1.6)
