"""Builds the site's 5-minute sound loops (sound/*.mp3) from real recordings and two music tracks.

Run: python3 tools/sound/make-loops.py CLIPS_DIR [loop ...]     needs ffmpeg and numpy
CLIPS_DIR/raw holds the freesound clips as <id>.flac and CLIPS_DIR/mus the two Cylinders tracks (sources: sound/CREDITS.md).
Every loop is LEN seconds, faded at both ends so the join is a lull, and brought to the same average loudness (REF), because
sound.js then plays each one at its real level in dB. Fire and sauna are 12 dB lower to leave room for cracks and splashes.
"""
import subprocess, sys
from pathlib import Path
import numpy as np

SR, LEN, REF = 44100, 300, -23.0
SRC, OUT = Path(sys.argv[1]), Path(__file__).parents[2] / 'sound'


def load(name, af='anull', ch=1):
    f = SRC / (f'mus/{name}' if isinstance(name, str) else f'raw/{name}.flac')
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', af, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).reshape(-1, ch).copy()


def level(a):
    """Average level in dB of the parts with something in them (quiet gaps between calls don't count)."""
    n = SR // 5
    e = (a[:len(a) // n * n] ** 2).mean(1).reshape(-1, n).mean(1)
    return 10 * np.log10(e[e > e.max() * 1e-3].mean())


def fade(a, s):
    n = min(int(s * SR), len(a) // 2)
    r = np.sin(np.linspace(0, np.pi / 2, n, dtype=np.float32))[:, None]
    a[:n] *= r
    a[-n:] *= r[::-1]
    return a


def speed(a, k):
    """Play a repeat slightly slower or faster, so it does not sound like the same recording again."""
    x = np.arange(0, len(a) - 1, k)
    return np.stack([np.interp(x, np.arange(len(a)), c) for c in a.T], 1).astype(np.float32)


class Loop:
    def __init__(self, ch=1):
        self.a = np.zeros((SR * LEN, ch), np.float32)

    def put(self, clip, at, db=0, cut=(0, None), k=1, f=2):
        """Add part of a clip at a time in seconds, at a level relative to the loop's loudest layer."""
        c = clip[int(cut[0] * SR):cut[1] and int(cut[1] * SR)]
        c = fade(speed(c, k) if k != 1 else c.copy(), f)
        i = int(at * SR)
        c = c[:len(self.a) - i]
        self.a[i:i + len(c)] += c * 10 ** ((db - level(c)) / 20)

    def bed(self, clip, db=0, start=0, lap=4, k=(1, .95, 1.04)):
        """Repeat a clip end to end with overlaps to fill the loop."""
        t, n = -start, 0
        while t < LEN:
            s = k[n % len(k)]
            d = len(clip) / SR / s
            self.put(clip, max(t, 0), db, (max(-t, 0) * s, None), s, lap)
            t += d - lap
            n += 1

    def save(self, name, rate, ends=1.5, ref=REF):
        a = fade(self.a, ends)
        a *= 10 ** ((ref - level(a)) / 20)
        ch = a.shape[1]
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-af', 'alimiter=limit=0.8:level=0',
                        '-c:a', 'libmp3lame', *rate, '-map_metadata', '-1', OUT / f'{name}.mp3'], input=a.tobytes(), check=True)
        print(name, (OUT / f'{name}.mp3').stat().st_size // 1024, 'KB, peak', round(float(np.abs(a).max()), 2))


def road():
    m, low = Loop(), 'highpass=f=45'
    m.bed(load(149744, low), 0)                      # cars passing close
    m.bed(load(475745, low), -5, 20)                 # a UK main road
    m.bed(load(383730, low + ',atrim=1:33'), -5, 9)  # steady highway further off
    m.save('road', ['-b:a', '56k', '-ar', '32000'])


def birds():
    m, hp = Loop(), 'highpass=f=1100,highpass=f=1100,afftdn=nr=10'
    m.bed(load(563152, 'highpass=f=250'), -26, k=(1, .97))                 # late winter wood, wind in the trees
    robin, wood, black, lane, reserve = (load(i, hp) for i in (418425, 563153, 523960, 179505, 191830))
    bull = load(181358, 'highpass=f=2200,highpass=f=2200,afftdn=nr=24:nf=-50')
    m.put(robin, 6, 0)
    m.put(reserve, 34, -8)
    m.put(wood, 70, -3, (40, 128))
    m.put(black, 84, -9, (0, 44))
    m.put(bull, 134, -9, (0, 56))
    m.put(reserve, 158, -7, k=.97)
    m.put(lane, 186, -4)
    m.put(black, 216, -7, (50, 104))
    m.put(robin, 252, -3, k=.97)
    m.save('birds', ['-q:a', '6'])


def night():
    m, hp = Loop(), 'highpass=f=280,afftdn=nr=14'
    m.bed(load(563152, 'highpass=f=120,lowpass=f=2500'), -20, k=(.9, .95))
    hoot, far, dusk = load(454842, hp), load(558214, hp), load(549275, hp)
    m.put(dusk, 4, -10, f=3)
    for t, c, db, k in ((62, hoot, 0, 1), (88, far, -9, 1), (121, hoot, -7, .96), (150, far, -5, 1.03), (183, hoot, -2, 1.02), (222, far, -11, .97), (252, hoot, -8, .98), (277, far, -6, 1)):
        m.put(c, t, db, k=k, f=.6)
    m.save('night', ['-q:a', '7'])


def people():
    m, eq = Loop(), 'highpass=f=140'
    m.bed(load(452471, eq), 0)
    m.bed(load(145238, eq), -4, 11, k=(1, .96, 1.03, .98))
    m.bed(load(375983, eq), -9, 50)                  # a British cafe, kept low so no conversation can be followed
    laugh = load(337795, eq + ',lowpass=f=5000')
    for t, k in ((71, 1), (207, .95)):
        m.put(laugh, t, -4, k=k, f=.8)
    m.save('people', ['-b:a', '48k', '-ar', '32000'])


def fire():
    m, crackle = Loop(), 'highpass=f=600,highpass=f=600,afftdn=nr=12'
    m.bed(load(462916, crackle), 0)
    m.bed(load(548142, crackle), -4, 13)
    m.save('fire', ['-q:a', '8', '-ar', '32000'], ref=REF - 12)


def sauna():
    """Water on the stones, and people getting in and out of the tubs."""
    m = Loop()
    a, b, c, splash, swim = (load(i, 'highpass=f=90') for i in (21066, 361383, 250250, 436792, 438852))
    m.put(a, 8, -2, f=.5)
    m.put(b, 92, -1, (12, 50), f=1)
    m.put(c, 148, -4, f=.2)
    m.put(a, 186, -4, k=.96, f=.5)
    m.put(b, 246, -2, (55, 95), f=1)
    for t, db in ((46, -6), (137, -8), (226, -7)):
        m.put(splash, t, db, f=.05)
        m.put(swim, t + 1.2, db - 7, (2, 30), f=1.5)
    m.save('sauna', ['-q:a', '8', '-ar', '32000'], ref=REF - 12)


def music():
    m = Loop(2)
    m.put(load('Five_Cylinders_24.mp3', ch=2), 1, 0, f=.3)
    m.put(load('Six_Cylinders_25.mp3', ch=2), 180, 0, f=.3)
    m.save('music', ['-b:a', '96k'], .5)


LOOPS = dict(road=road, birds=birds, night=night, people=people, fire=fire, sauna=sauna, music=music)
for n in sys.argv[2:] or LOOPS:
    LOOPS[n]()
