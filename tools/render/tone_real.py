"""Turns a --real render into a picture the way a camera does: bright sky held back, shade opened up, a trace of grain.
   python tone_real.py in.exr out.jpg [exposure]     where in.exr was made in strips, name it without the -part1"""
import glob
import os
import sys

import bpy
import numpy as np
from PIL import Image, ImageFilter

src, out = map(os.path.abspath, sys.argv[1:3]); ev = float(sys.argv[3]) if len(sys.argv) > 3 else 0.
def load(p):
    im = bpy.data.images.load(p); w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, -1)
parts = [src] if os.path.exists(src) else sorted(glob.glob(src[:-4] + '-part*.exr')); a = load(parts[0]); fade = np.linspace(0, 1, 128, dtype=np.float32)[None, :, None]
for p in parts[1:]: b = load(p); a = np.concatenate([a[:, :-128], a[:, -128:] * (1 - fade) + b[:, :128] * fade, b[:, 128:]], 1)     # strips from render.py --part
h, w = a.shape[:2]
lum = np.log2(np.maximum(a[..., :3] @ np.array([.2126, .7152, .0722], np.float32), 1e-4))
# brightness of each area, kept sharp at strong edges (a guided filter, worked out small)
q = max(1, w // 1024); small = np.asarray(Image.fromarray(lum).resize((w // q, h // q), Image.BOX)); r = small.shape[1] // 40
wrap = lambda x: np.pad(np.pad(x, ((0, 0), (r, r)), 'wrap' if w == 2 * h else 'edge'), ((r, r), (0, 0)), 'edge')
def box(x):
    c = np.pad(np.cumsum(np.cumsum(wrap(x).astype(np.float64), 0), 1), ((1, 0), (1, 0))); k = 2 * r + 1; return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k ** 2
mean = box(small); var = box(small ** 2) - mean ** 2; k = var / (var + .35); big = lambda x: np.asarray(Image.fromarray(x.astype(np.float32)).resize((w, h), Image.BICUBIC)); base = big(box(k)) * lum + big(box(mean * (1 - k)))
mid = -1.6; gain = np.where(base < mid, (mid - base) * .42, (mid - base) * .20); a[..., :3] *= (2. ** (np.clip(gain, -1., 2.1) + ev))[..., None]
new = bpy.data.images.new('toned', w, h, float_buffer=True); buf = np.ones((h, w, 4), np.float32); buf[..., :3] = a[..., :3]; new.pixels.foreach_set(buf.ravel())
s = bpy.context.scene; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; new.save_render(out + '.tmp.png', scene=s)
i = Image.open(out + '.tmp.png').convert('RGB'); os.remove(out + '.tmp.png'); i = i.filter(ImageFilter.UnsharpMask(1.1, 45, 2)); g = np.random.default_rng(1).normal(0, 2.1, (h, w, 1)); i = Image.fromarray(np.clip(np.asarray(i) + g, 0, 255).astype(np.uint8)); i.save(out, **({} if out.endswith('.png') else {'quality': 94, 'subsampling': 0})); print(out, i.size)
