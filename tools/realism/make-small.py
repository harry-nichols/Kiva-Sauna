# Half-size copies of the biggest pictures, for phones and slower computers (LIGHT and WEAK in models/realism/detail.js).
# Run again after changing any of them:  python3 tools/realism/make-small.py
# The qualities are the ones the originals were saved at: anything higher only keeps the marks of the first saving
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parents[2] / 'models/realism'
for name, quality in [('ground-col', 72), ('ground-nrm', 80), ('trees', 80), ('plants', 80), ('thicket', 70), ('young', 80)]:
    im = Image.open(HERE / f'{name}.webp')
    # premultiplied while resizing, so no pale edges creep in round the leaves
    small = im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.LANCZOS).convert('RGBA') if im.mode == 'RGBA' else im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    small.save(HERE / f'{name}-s.webp', quality=quality, alpha_quality=70, method=6)
    print(name, (HERE / f'{name}.webp').stat().st_size // 1024, '->', (HERE / f'{name}-s.webp').stat().st_size // 1024, 'KB')
