# Half-size copies of the biggest pictures, for phones and slower computers (LIGHT and WEAK in models/realism/detail.js).
# Run again after changing any of them:  python3 tools/realism/make-small.py
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parents[2] / 'models/realism'
for name, quality in [('ground-col', 82), ('ground-nrm', 88), ('trees', 85), ('plants', 85), ('thicket', 85), ('young', 85)]:
    im = Image.open(HERE / f'{name}.webp')
    # premultiplied while resizing, so no pale edges creep in round the leaves
    small = im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.LANCZOS).convert('RGBA') if im.mode == 'RGBA' else im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    small.save(HERE / f'{name}-s.webp', quality=quality, method=6)
    print(name, (HERE / f'{name}.webp').stat().st_size // 1024, '->', (HERE / f'{name}-s.webp').stat().st_size // 1024, 'KB')
