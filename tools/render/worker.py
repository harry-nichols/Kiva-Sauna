"""The render helper: takes requests from the site's gallery one at a time, renders them in Blender and puts the pictures back.
   python worker.py --work ~/KivaRenders/work --key ~/KivaRenders/key.json --owner <user ID>   keeps looking for work
   python worker.py ... --once                                                      does what is waiting, then stops
Runs on any computer with what README.md lists. It only makes outgoing connections. The key opens the whole Firebase project: keep it off GitHub.
Only the owner's requests are made (--owner), and check() lets through numbers and known words only."""
import argparse
import datetime
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time

from google.api_core.exceptions import GoogleAPICallError, NotFound
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
PART, KEEP, A_DAY = 900_000, 24, 60   # bytes in one document (Firestore's limit is 1 MiB); pictures kept for each person; pictures made in a day for everyone together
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
        point = lambda p: [num(p[0], -400, 400), num(p[1], -60, 400), num(p[2], -400, 400)]
        layout = []
        for i, o in enumerate(a['layout']):
            if not re.fullmatch(r'[A-Za-z0-9_]{1,40}', o['kind']): raise ValueError(o['kind'])
            layout.append({'id': i + 1, 'kind': o['kind'], 'x': num(o['x'], -400, 400), 'z': num(o['z'], -400, 400), 'r': num(o['r'], -100, 100), 's': [num(v, .01, 50) for v in (o.get('s') or [1, 1, 1])][:3]})
        out = {'phase': phase, 'hours': num(a['hours'], 5, 22), 'ratio': ratio, 'camera': {'from': point(cam['from']), 'to': point(cam['to']), 'fov': num(cam['fov'], 5, 120)}, 'inside': a.get('inside') is True, 'cutaway': a.get('cutaway') is True, 'layout': layout}
        if math.dist(out['camera']['from'], out['camera']['to']) < .1: raise ValueError('camera')
        return out
    except Exception as e:   # whatever is wrong with it, it is the request's fault
        raise Refused('This view could not be read. Try again from Photo view.') from e


def run(cmd, log, minutes, **env):
    """Runs one step with its words in a log file. Stops it if it takes far too long."""
    if sys.platform == 'darwin': cmd = ['caffeinate', '-i'] + cmd   # a Mac stays awake until the step is done
    with open(log, 'a') as f:
        subprocess.run(cmd, stdout=f, stderr=subprocess.STDOUT, timeout=minutes * 60, check=True, env={**os.environ, **env})


def picture(ask, work, args):
    """The finished JPEG for a checked request."""
    shutil.rmtree(work, ignore_errors=True); os.makedirs(work); log = os.path.join(args.work, 'last.log'); open(log, 'w').close()
    os.symlink(os.path.join(args.work, 'ph'), work + '/ph'); json.dump(ask, open(work + '/ask.json', 'w'))
    run([args.node, HERE + '/export.cjs', REPO, f"{work}/exp/{ask['phase']}", ask['phase'], work + '/ask.json'], log, 10, MODULES=args.modules, NODE_PATH=os.pathsep.join(filter(None, (args.modules, os.environ.get('NODE_PATH')))))
    run([sys.executable, HERE + '/render.py', '--work', work, '--request', work + '/ask.json', '--width', str(args.width), '--samples', str(args.samples), '--device', args.device, '--out', work + '/out.png'], log, 60)
    run([sys.executable, HERE + '/finish.py', work + '/out.png', work + '/out.jpg'], log, 5)
    return open(work + '/out.jpg', 'rb').read()


def thumb(jpg):
    i = Image.open(io.BytesIO(jpg)); i.thumbnail((640, 640)); b = io.BytesIO(); i.save(b, 'JPEG', quality=80); return b.getvalue()


def made_today(args, more=0):
    """How many pictures this helper has started today, kept on its own disk so that nobody else can lower it."""
    f, today = os.path.join(args.work, 'made-today.json'), utc().date().isoformat()
    try: had = json.load(open(f))
    except (OSError, ValueError): had = {}
    n = (had['count'] if had.get('day') == today else 0) + more
    if more: json.dump({'day': today, 'count': n}, open(f, 'w'))
    return n


def update_site(args):
    """Follow the live site, so its newest models and layouts are used. They only run inside the browser that export.cjs opens.
    The scripts that run on this computer itself (tools/render) stay as they are until someone runs setup-mac.sh again, so a change
    merged to the site can't reach the key by itself. Without a connection the copy we have is good enough."""
    git = ['git', '-C', REPO]
    if args.follow and (subprocess.run(git + ['fetch', '-q', '--depth', '1', 'origin', 'main']).returncode
                        or subprocess.run(git + ['checkout', '-q', 'FETCH_HEAD', '--', '.', ':(exclude)tools/render']).returncode): say('Could not update the site copy; using the one here')


def one(db, doc, args):
    """Makes one request's picture. The person may delete it at any time, and then nothing is put back."""
    ref, r = doc.reference, doc.to_dict(); t = time.time()
    try:
        if r.get('uid') != args.owner: raise Refused('Only the owner of this site can ask for pictures.')
        if len(list(db.collection('renders').where(filter=FieldFilter('uid', '==', r['uid'])).select(['status']).stream())) > KEEP: raise Refused(f'Your gallery is full ({KEEP} pictures). Delete some, then try again.')
        if made_today(args) >= A_DAY: raise Refused('A lot of pictures were asked for today. Try again tomorrow.')
        ask = check(r['ask']); tries = r.get('tries', 0) + 1
        ref.update({'status': 'working', 'started': firestore.SERVER_TIMESTAMP, 'tries': tries}); say(doc.id, r['phase'], 'started'); made_today(args, 1)
        update_site(args); jpg = picture(ask, os.path.join(args.work, 'job'), args); parts = [jpg[i:i + PART] for i in range(0, len(jpg), PART)]
        batch = db.batch()   # all or nothing: update fails if the request is gone, and then no parts are left behind
        for i, p in enumerate(parts): batch.set(ref.collection('parts').document(str(i)), {'data': p})
        batch.update(ref, {'status': 'done', 'done': firestore.SERVER_TIMESTAMP, 'parts': len(parts), 'thumb': thumb(jpg), 'seconds': round(time.time() - t), 'ask': firestore.DELETE_FIELD, 'before': firestore.DELETE_FIELD})
        batch.commit(); say(doc.id, 'done in', round(time.time() - t), 's,', len(jpg) // 1000, 'KB')
    except NotFound:
        say(doc.id, 'was deleted')
    except Refused as e:
        fail(ref, str(e))
    except (subprocess.SubprocessError, OSError) as e:
        say(doc.id, 'did not work:', e, '- see', os.path.join(args.work, 'last.log'))
        if r.get('tries', 0) + 1 >= 2: fail(ref, 'The picture could not be made. Try a slightly different view.')
        else: retry(ref)
    except GoogleAPICallError:   # the connection, not the request: main() waits and looks again
        raise
    except Exception as e:   # one request must never stop the ones behind it
        say(doc.id, 'did not work:', repr(e)[:300]); fail(ref, 'The picture could not be made. Try again from Photo view.')


def fail(ref, why):
    try: ref.update({'status': 'failed', 'why': why}); say(ref.id, 'failed:', why)
    except NotFound: pass


def retry(ref):
    try: ref.update({'status': 'waiting'})
    except NotFound: pass


def main():
    ap = argparse.ArgumentParser(); add = ap.add_argument
    add('--work', required=True); add('--key', help='service account key; leave out where the computer has its own Google identity'); add('--project'); add('--owner', required=True, help='the Firebase user ID of the one person whose requests are made')
    add('--node', default='node'); add('--modules', default=os.environ.get('MODULES', 'node_modules')); add('--width', type=int, default=2048); add('--samples', type=int, default=40)
    add('--device', default='auto', choices=('auto', 'cpu')); add('--every', type=float, default=20, help='seconds between looks'); add('--once', action='store_true'); add('--follow', action='store_true', help='bring the models and layouts in this copy up to date before each picture')
    args = ap.parse_args(); args.work, args.modules = os.path.abspath(os.path.expanduser(args.work)), os.path.abspath(os.path.expanduser(args.modules)); os.makedirs(args.work, exist_ok=True)
    db = firestore.Client.from_service_account_json(os.path.expanduser(args.key)) if args.key else firestore.Client(project=args.project)
    waiting = lambda s: sorted(db.collection('renders').where(filter=FieldFilter('status', '==', s)).stream(), key=lambda d: d.get('made'))
    first, beat = True, 0.
    while True:
        try:
            if first:   # anything half made when this last stopped goes back in the queue
                for d in waiting('working'): retry(d.reference)
                first = False
            if time.time() - beat > 240: db.document('site/helper').set({'seen': firestore.SERVER_TIMESTAMP}); beat = time.time()
            queue = waiting('waiting')
            if queue: one(db, queue[0], args); beat = 0.; continue
            if args.once: return
        except GoogleAPICallError as e:
            say('Cannot reach the database:', e.message)
            if args.once: raise
        time.sleep(args.every)


if __name__ == '__main__':
    main()
