"""The render helper: takes requests from the site's gallery one at a time, renders them in Blender and puts the pictures back.
   python worker.py --site <copy of the repo> --work <folder> --key <key file> --owner <user ID>   keeps looking for work
   python worker.py ... --once                                                      does what is waiting, then stops
Runs on any computer with what README.md lists. It only makes outgoing connections. The key opens the whole database: keep it off GitHub.
Only the owner's requests are made (--owner), and check() lets through numbers and known words only.
Run it from a folder of its own, as setup-mac.sh does, not from the copy of the site that it keeps up to date."""
import argparse
import datetime
import glob
import io
import json
import math
import os
import re
import shutil
import signal
import subprocess
import sys
import time

from google.api_core.exceptions import BadRequest, GoogleAPIError, NotFound
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PART, KEEP, A_DAY = 900_000, 24, 60   # bytes in one document (Firestore's limit is 1 MiB); pictures kept for each person; pictures made in a day for everyone together
BROKEN = 'The picture could not be made. Try again from Photo view.'
utc = lambda: datetime.datetime.now(datetime.timezone.utc)
say = lambda *a: print(time.strftime('%d %b %H:%M:%S'), *a, flush=True)


class Refused(Exception):
    """A request that can't be rendered. The words are shown to the person who asked."""


def check(text):
    """The request with everything in it checked, or Refused."""
    def num(v, lo, hi):
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or not lo <= v <= hi: raise ValueError(v)
        return float(v)
    try:
        a = json.loads(text); phase, cam, ratio = a['phase'], a['camera'], a['ratio']
        if phase not in ('current', 'phase1', 'growth', 'phase2') or len(a['layout']) > 900 or len(ratio) != 2: raise ValueError(phase)
        ratio = [int(num(v, 1, 21)) for v in ratio]
        if not .4 <= ratio[0] / ratio[1] <= 2.5: raise ValueError(ratio)
        point = lambda p: [num(p[0], -1000, 1000), num(p[1], -60, 1000), num(p[2], -1000, 1000)]   # the page lets people zoom out to 420 m
        layout = []
        for i, o in enumerate(a['layout']):
            if not re.fullmatch(r'[A-Za-z0-9_]{1,40}', o['kind']): raise ValueError(o['kind'])
            layout.append({'id': i + 1, 'kind': o['kind'], 'x': num(o['x'], -1000, 1000), 'z': num(o['z'], -1000, 1000), 'r': num(o['r'], -100, 100), 's': [num(v, .01, 50) for v in (o.get('s') or [1, 1, 1])][:3]})
        out = {'phase': phase, 'hours': num(a['hours'], 5, 22), 'ratio': ratio, 'camera': {'from': point(cam['from']), 'to': point(cam['to']), 'fov': num(cam['fov'], 5, 120)}, 'inside': a.get('inside') is True, 'cutaway': a.get('cutaway') is True, 'layout': layout}
        if math.dist(out['camera']['from'], out['camera']['to']) < .1: raise ValueError('camera')
        return out
    except Exception as e:   # whatever is wrong with it, it is the request's fault
        raise Refused('This view could not be read. Try again from Photo view.') from e


class Helper:
    def __init__(self, args, db):
        self.args, self.db, self.seen = args, db, 0.
        self.log, self.done = os.path.join(args.work, 'last.log'), os.path.join(args.work, 'done'); os.makedirs(self.done, exist_ok=True)

    def alive(self):
        """Tells the gallery every few minutes that this computer is on. Nothing waits for it."""
        if time.time() - self.seen < 240: return
        self.seen = time.time()
        try: self.db.document('site/helper').set({'seen': firestore.SERVER_TIMESTAMP})
        except GoogleAPIError: pass

    def run(self, minutes, *cmd, **env):
        """Runs one step with its words in a log file. If it takes far too long, or this helper is stopped, the step ends with everything it started."""
        with open(self.log, 'a') as f: p = subprocess.Popen(cmd, stdout=f, stderr=subprocess.STDOUT, start_new_session=True, env={**os.environ, **env})
        if sys.platform == 'darwin': subprocess.Popen(['caffeinate', '-i', '-w', str(p.pid)])   # a Mac stays awake until the step is done
        end = time.monotonic() + minutes * 60
        try:
            while p.poll() is None:
                if time.monotonic() > end: raise subprocess.TimeoutExpired(cmd[:2], minutes * 60)
                self.alive()
                try: p.wait(5)
                except subprocess.TimeoutExpired: pass
        finally:
            if p.poll() is None: os.killpg(p.pid, signal.SIGKILL); p.wait()
        if p.returncode: raise subprocess.CalledProcessError(p.returncode, cmd[:2])

    def update_site(self):
        """Follows the live site, so its newest models and layouts are used. Without a connection the copy we have is good enough.
        Nothing in that copy runs on this computer itself, only inside the browser that export.cjs opens."""
        git = ['git', '-C', self.args.site, '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=30']
        try: self.run(10, *git, 'fetch', '-q', '--depth', '1', 'origin', 'main'); self.run(5, *git, 'reset', '-q', '--hard', 'FETCH_HEAD')
        except subprocess.SubprocessError: say('Could not update the site copy; using the one here')

    def picture(self, ask):
        """The finished JPEG for a checked request."""
        a, work = self.args, os.path.join(self.args.work, 'job'); shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
        os.symlink(os.path.join(a.work, 'ph'), work + '/ph'); json.dump(ask, open(work + '/ask.json', 'w'))
        self.run(10, a.node, HERE + '/export.cjs', a.site, f"{work}/exp/{ask['phase']}", ask['phase'], work + '/ask.json', MODULES=a.modules)
        self.run(60, sys.executable, HERE + '/render.py', '--work', work, '--request', work + '/ask.json', '--width', str(a.width), '--samples', str(a.samples), '--device', a.device, '--out', work + '/out.png', SITE_REPO=a.site)
        self.run(5, sys.executable, HERE + '/finish.py', work + '/out.png', work + '/out.jpg')
        return work + '/out.jpg'

    def made_today(self, more=0):
        """How many pictures this helper has started today, kept on its own disk so that nobody else can lower it."""
        f, today = os.path.join(self.args.work, 'made-today.json'), utc().date().isoformat()
        try: had = json.load(open(f))
        except (OSError, ValueError): had = {}
        n = (had['count'] if had.get('day') == today else 0) + more
        if more: json.dump({'day': today, 'count': n}, open(f, 'w'))
        return n

    def one(self, doc):
        """Makes one request's picture and leaves it for deliver()."""
        ref, r = doc.reference, doc.to_dict(); t = time.time(); tries = r.get('tries', 0) + 1
        try:
            if r.get('uid') != self.args.owner: raise Refused('Only the owner of this site can ask for pictures.')
            if len(list(self.db.collection('renders').where(filter=FieldFilter('uid', '==', r['uid'])).select(['status']).stream())) > KEEP: raise Refused(f'Your gallery is full ({KEEP} pictures). Delete some, then try again.')
            if self.made_today() >= A_DAY: raise Refused('A lot of pictures were asked for today. Try again tomorrow.')
            ask = check(r['ask'])
            ref.update({'status': 'working', 'started': firestore.SERVER_TIMESTAMP, 'tries': tries}); say(doc.id, r['phase'], 'started'); self.made_today(1)
            open(self.log, 'w').close()
            if self.args.follow: self.update_site()
            os.replace(self.picture(ask), os.path.join(self.done, doc.id + '.jpg')); say(doc.id, 'made in', round(time.time() - t), 's')
        except NotFound:
            say(doc.id, 'was deleted')
        except Refused as e:
            fail(ref, str(e))
        except (subprocess.SubprocessError, OSError) as e:
            say(doc.id, 'did not work:', e, '- see', self.log)
            if tries >= 2: fail(ref, 'The picture could not be made. Try a slightly different view.')
            else: change(ref, status='waiting')
        except GoogleAPIError:   # the connection, not the request: main() waits and looks again
            raise
        except Exception as e:   # one request must never stop the ones behind it
            say(doc.id, 'did not work:', repr(e)[:300]); fail(ref, BROKEN)

    def deliver(self):
        """Puts finished pictures in the gallery. Each stays on this computer until that has worked, so a lost connection or a restart costs nothing."""
        for f in glob.glob(os.path.join(glob.escape(self.done), '*.jpg')):
            id, jpg = os.path.basename(f)[:-4], open(f, 'rb').read(); ref = self.db.document('renders/' + id); parts = [jpg[i:i + PART] for i in range(0, len(jpg), PART)]
            try:
                batch = self.db.batch()   # all or nothing: update fails if the person has deleted the request, and then no parts are left behind
                for i, p in enumerate(parts): batch.set(ref.collection('parts').document(str(i)), {'data': p})
                batch.update(ref, {'status': 'done', 'done': firestore.SERVER_TIMESTAMP, 'parts': len(parts), 'thumb': thumb(jpg), 'ask': firestore.DELETE_FIELD, 'before': firestore.DELETE_FIELD})
                batch.commit(); say(id, 'is in the gallery,', len(jpg) // 1000, 'KB')
            except NotFound: say(id, 'was deleted')
            except (BadRequest, OSError) as e: say(id, 'could not be put in the gallery:', e); fail(ref, BROKEN)   # trying again wouldn't help
            os.remove(f)


def thumb(jpg):
    i = Image.open(io.BytesIO(jpg)); i.thumbnail((640, 640)); b = io.BytesIO(); i.save(b, 'JPEG', quality=80); return b.getvalue()


def change(ref, **fields):
    """The person may delete a request at any time, and then nothing is put back."""
    try: ref.update(fields)
    except NotFound: pass


def fail(ref, why): say(ref.id, 'failed:', why); change(ref, status='failed', why=why)


def main():
    ap = argparse.ArgumentParser(); add = ap.add_argument
    add('--site', required=True, help='a copy of the repo'); add('--work', required=True); add('--owner', required=True, help='the Firebase user ID of the one person whose requests are made')
    add('--key', help='service account key; leave out where the computer has its own Google identity'); add('--project')
    add('--node', default='node'); add('--modules', default=os.environ.get('MODULES', 'node_modules')); add('--width', type=int, default=2048); add('--samples', type=int, default=40)
    add('--device', default='auto', choices=('auto', 'cpu')); add('--every', type=float, default=20, help='seconds between looks'); add('--once', action='store_true'); add('--follow', action='store_true', help='bring --site up to date before each picture')
    args = ap.parse_args(); args.site, args.work, args.modules = (os.path.abspath(os.path.expanduser(p)) for p in (args.site, args.work, args.modules))
    signal.signal(signal.SIGTERM, lambda *_: sys.exit())   # so that run() can end its step first
    db = firestore.Client.from_service_account_json(os.path.expanduser(args.key)) if args.key else firestore.Client(project=args.project)
    helper = Helper(args, db); waiting = lambda s: sorted(db.collection('renders').where(filter=FieldFilter('status', '==', s)).stream(), key=lambda d: d.get('made'))
    fresh = True
    while True:
        try:
            helper.deliver()
            if fresh:   # anything half made when this last stopped, or lost its connection, goes back in the queue
                for d in waiting('working'): change(d.reference, status='waiting')
                fresh = False
            helper.alive(); queue = waiting('waiting')
            if queue: helper.one(queue[0]); continue
            if args.once: return
        except GoogleAPIError as e:
            say('Cannot reach the database:', getattr(e, 'message', e)); fresh = True
            if args.once: raise
        time.sleep(args.every)


if __name__ == '__main__':
    main()
