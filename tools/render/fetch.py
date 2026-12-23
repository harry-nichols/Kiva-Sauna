"""Downloads the free (CC0) Poly Haven sky and ground textures the stills use.  python fetch.py <work>"""
import json,subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
def curl(u,o=None):
    if o:
        if os.path.exists(o) and os.path.getsize(o)>0: return
        os.makedirs(os.path.dirname(o),exist_ok=True); subprocess.run(['curl','-sf','--retry','3','-o',o,u],check=True)
    else: return subprocess.run(['curl','-sf',u],capture_output=True,check=True).stdout
def get(a):
    n,res=a.split(':');f=json.loads(curl(f'https://api.polyhaven.com/files/{n}'));R=os.path.join(sys.argv[1],'ph','')
    if 'hdri' in f: curl(f['hdri'][res]['exr' if 'exr' in f['hdri'][res] else 'hdr']['url'],f'{R}{n}.exr')
    else:
        for k,s in (('Diffuse','col'),('nor_gl','nor'),('Rough','rgh'),('Displacement','dsp')):
            if k in f and res in f[k]: curl(f[k][res]['jpg']['url'],f'{R}{n}/{s}.jpg')
    return n
WANT = ['wasteland_clouds_puresky:4k'] + [n + ':2k' for n in ('asphalt_02', 'concrete_floor_worn_001', 'forest_leaves_02', 'concrete_moss', 'leaves_forest_ground', 'wood_chips', 'winter_leaves')]
MODELS = 'tree_small_02 island_tree_01 island_tree_02 searsia_lucida nettle_plant weed_plant_02 fern_02 grass_medium_02 dandelion_01 celandine_01 bark_debris_01 dry_branches_medium_01'.split()
def model(n):
    g = json.loads(curl(f'https://api.polyhaven.com/files/{n}'))['blend']['1k']['blend']; d = os.path.join(sys.argv[1], 'models', n, '')
    curl(g['url'], d + n + '.blend'); [curl(x['url'], d + k) for k, x in g['include'].items()]; return n
if '--real' in sys.argv: WANT += ['kloofendal_48d_partly_cloudy_puresky:8k', 'roof_planks:2k']          # the scanned look, about 600 MB more
with ThreadPoolExecutor(8) as p:
    for name in p.map(model, MODELS if '--real' in sys.argv else []):
        print('ok', name)
    for name in p.map(get, WANT):
        print('ok', name)
