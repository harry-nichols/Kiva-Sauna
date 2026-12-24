"""Downloads the free (CC0) Poly Haven sky and ground textures the stills use.  python fetch.py <work>"""
import json,subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
def curl(u,o=None):
    if o:
        if os.path.exists(o) and os.path.getsize(o)>0: return
        os.makedirs(os.path.dirname(o),exist_ok=True); subprocess.run(['curl','-sf','--retry','3','-o',o+'.part',u],check=True); os.replace(o+'.part',o)   # a download that stops halfway is fetched again next time
    else: return subprocess.run(['curl','-sf',u],capture_output=True,check=True).stdout
def get(a):
    n,res=a.split(':');f=json.loads(curl(f'https://api.polyhaven.com/files/{n}'));R=os.path.join(sys.argv[1],'ph','')
    if 'hdri' in f: curl(f['hdri'][res]['exr' if 'exr' in f['hdri'][res] else 'hdr']['url'],f'{R}{n}.exr')
    else:
        for k,s in (('Diffuse','col'),('nor_gl','nor'),('Rough','rgh'),('Displacement','dsp')):
            if k in f and res in f[k]: curl(f[k][res]['jpg']['url'],f'{R}{n}/{s}.jpg')
    return n
WANT = ['wasteland_clouds_puresky:4k'] + [n + ':2k' for n in ('asphalt_02', 'concrete_floor_worn_001', 'forest_leaves_02', 'concrete_moss', 'leaves_forest_ground', 'wood_chips', 'winter_leaves')]
with ThreadPoolExecutor(8) as p:
    for name in p.map(get, WANT):
        print('ok', name)
