"""Photoreal still of the site with Blender's Cycles.
   python render.py --work <folder with exp/ and ph/> --phase phase1 --view saunas --width 960 --samples 48 --out still.png
   python render.py --work <folder> --request request.json --out still.png     (a visitor's own view and layout, see README.md)
   add --real for the closest-to-a-photo look (real.py): scanned plants and timber, rebuilt barrels and willow walls, no people. Run fetch.py with --real first
   python render.py --work <folder> --phase phase2 --tour pano.json --width 6144 --samples 16 --out <folder>     (a 360 picture from every spot in pano.json)
See README.md in this folder for the whole run."""
import argparse
import json
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector

import nodes as MAT
import plants as P
from ground import REPO, Site, signed, smooth

ap = argparse.ArgumentParser()
for a, d in (('work', '.'), ('phase', 'phase1'), ('view', 'saunas'), ('out', 'still.png'), ('blend', ''), ('request', ''), ('tour', ''), ('only', ''), ('device', 'cpu')):
    ap.add_argument('--' + a, default=d)
ap.add_argument('--real', action='store_true'); ap.add_argument('--crop', default=''); ap.add_argument('--part', default='')   # --crop: a test of part of a 360 picture, as bearing,tilt,angle in degrees
ap.add_argument('--width', type=int, default=960); ap.add_argument('--samples', type=int, default=48); ap.add_argument('--exposure', type=float, default=.95)
args = ap.parse_args(); REAL = __import__('real') if args.real else None
ASK = json.load(open(args.request)) if args.request else None
if ASK: args.phase = ASK['phase']
W = os.path.abspath(args.work); TEX = W + '/ph'; EXP = f'{W}/exp/{args.phase}'
T0 = time.time(); say = lambda *a: print(f'>> {time.time() - T0:5.0f}s', *a, flush=True)
rng = np.random.default_rng(42)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; root = scene.collection
site = Site(args.phase); masks = site.masks(W); say('masks')
B = lambda x, z, y: Vector((x, -z, y))                      # site metres to Blender (z up)
TOUR = json.load(open(args.tour)) if args.tour else None; EYES = None
if TOUR:                                                     # 360 pictures: one scene for every spot, planted all the way round each of them
    FLOOR = .276; SPOTS = {}
    for name, v in TOUR['spots'].items():
        if REAL and args.only and name not in args.only.split(','): continue   # planted closely round the spots that are wanted
        (x, z), (lx, lz) = [p[::2] if v.get('site') else site.local(p[0], p[2]) for p in (v['camera'], v['target'])]
        y, ly = [(FLOOR if v.get('floor') else float(site.height(a, b))) + p[1] for a, b, p in ((x, z, v['camera']), (lx, lz, v['target']))]; SPOTS[name] = dict(v, eye=(float(x), y, float(z)), to=(float(lx), ly, float(lz)))
    EYES = np.array([v['eye'] for v in SPOTS.values()]); (cx, cy, cz), (tx, ty, tz) = EYES[0], SPOTS[next(iter(SPOTS))]['to']; rw, rh, up = 2, 1, 1.7; view = {'lens': 18, 'clear': 1.8}
elif ASK:                                                    # the website's camera is already in site metres
    (cx, cy, cz), (tx, ty, tz) = ASK['camera']['from'], ASK['camera']['to']; rw, rh = ASK['ratio']
    up = cy - float(site.height(cx, cz)); half = math.tan(math.radians(ASK['camera']['fov']) / 2) * max(1., rw / rh)   # fov is top to bottom; Blender's lens is for the longer side
    view = {'lens': 18 / half, 'clear': 0. if up > 3 else 2.5}
else:
    view = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'views.json')))[args.view]
    cx, cz = site.local(view['camera'][0], view['camera'][2]); tx, tz = site.local(view['target'][0], view['target'][2]); rw, rh, up = 16, 9, view['camera'][1]
    cy, ty = float(site.height(cx, cz)) + view['camera'][1], float(site.height(tx, tz)) + view['target'][1]
HIGH = up > 3                                                # looking down from above: what is in view is no longer simply what is ahead
layout = json.load(open(EXP + '/layout.json'))               # [kind, x, y, z, turn]


def add(name, data, coll=root):
    o = bpy.data.objects.new(name, data); coll.objects.link(o); return o


# ---- Camera
cam = add('camera', bpy.data.cameras.new('camera')); scene.camera = cam; cam.location = B(cx, cz, cy)
cam.rotation_euler = (B(tx, tz, ty) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = view['lens']; cam.data.dof.use_dof = not HIGH; cam.data.dof.focus_distance = view.get('focus', (B(tx, tz, ty) - cam.location).length); cam.data.dof.aperture_fstop = 5.6
look = np.array([tx - cx, tz - cz]); look = look / max(np.linalg.norm(look), 1e-9); bpy.context.view_layer.update()
if np.linalg.norm(look) < .5: look = np.array([0., -1.])      # straight down, north at the top
EYE = np.array(cam.matrix_world.to_3x3()); SIDE = 18 / view['lens']; WIDE, TALL = (SIDE, SIDE * rh / rw) if rw >= rh else (SIDE * rw / rh, SIDE)   # half the picture at one metre


def away(x, z):
    """Distance on the ground to the nearest camera."""
    if EYES is None: return np.hypot(x - cx, z - cz)
    return np.min([np.hypot(x - a, z - b) for a, _, b in EYES], 0)


def ahead(x, z, y=None):
    """Distance in front of the camera, and how far across and up, for points on the ground."""
    d = np.stack([x - cx, -(z - cz), (site.height(x, z) if y is None else y) - cy], -1) @ EYE
    return -d[..., 2], d[..., 0], d[..., 1]


def seen(x, z, margin=1.5, behind=0.):
    """Keep only what is in or close to the picture: small things out of view cost memory and add nothing."""
    if EYES is not None: return np.ones(len(x), bool)
    if HIGH:
        f, s, u = ahead(x, z); m = margin + 3; return (f > -m) & (np.abs(s) < f * WIDE * 1.05 + m) & (np.abs(u) < f * TALL * 1.05 + m)
    dx, dz = x - cx, z - cz; f = dx * look[0] + dz * look[1]; s = np.abs(dx * -look[1] + dz * look[0])
    return (f > behind) & (s < f * WIDE * 1.08 + margin)


# ---- Ground
def axis(lo, hi, a, b, fine):
    far = lambda s, e: s + (e - s) * np.linspace(0, 1, 60)[1:] ** 2.2
    return np.concatenate([far(a, lo)[::-1], np.arange(a, b, fine), far(b, hi)])


X, Z = np.meshgrid(axis(-520, 520, -34, 24, .14), axis(-520, 520, -30, 26, .14)); H = site.height(X, Z)
bump = lambda s, a: a * (np.sin(X * s + 1.3 * np.sin(Z * s * .7)) * np.cos(Z * s * 1.1 + np.sin(X * s * .6)))
soft = 1 - np.clip(site.at(0, 0, X, Z) + site.at(1, 1, X, Z), 0, 1); chipm = site.at(1, 0, X, Z)
if REAL: soft = soft * (1 - chipm)                           # or the humps hide the woodchip in patches
H = H + soft * (bump(1.1, .025) + bump(3.7, .012)) + chipm * (.03 + bump(5.1, .006)) + site.at(1, 1, X, Z) * .02
ny, nx = X.shape; i = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel()
g = P.make_mesh('ground', np.stack([X, -Z, H], -1).reshape(-1, 3), np.stack([i, i + nx, i + nx + 1, i + 1], 1), [MAT.ground(masks, TEX, args.real)])
vi = np.empty(len(g.loops), np.int32); g.loops.foreach_get('vertex_index', vi); fx, fz = X.ravel()[vi], Z.ravel()[vi]
for nm, uv in (('metres', np.stack([fx, -fz], 1)), ('site', np.stack([(fx - site.x0) / site.t['w'], 1 - (fz - site.z0) / site.t['d']], 1))):
    g.uv_layers.new(name=nm).data.foreach_set('uv', uv.astype(np.float32).ravel())
add('ground', g)


def ground_y(x, z):
    return site.height(x, z) + site.at(1, 0, x, z) * .032 + site.at(1, 1, x, z) * .02


# ---- Models from the website
def load(name):
    before = set(bpy.data.objects); mb = set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=f'{EXP}/{name}.glb'); return [o for o in bpy.data.objects if o not in before], [m for m in bpy.data.materials if m not in mb]


def bsdf(m):
    return next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None


def tone(m, sat=1., val=1., tint=None):
    """Adjust whatever feeds the base colour."""
    b = bsdf(m); s = b.inputs['Base Color']; t = m.node_tree; h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val
    if s.is_linked:
        t.links.new(s.links[0].from_socket, h.inputs['Color'])
    else:
        h.inputs['Color'].default_value = s.default_value
    t.links.new(h.outputs[0], s)


def set_emission(m, colour, strength):
    b = bsdf(m)
    for k in ('Emission Color', 'Emission Strength'):
        for l in list(b.inputs[k].links):
            m.node_tree.links.remove(l)
    b.inputs['Emission Color'].default_value = (*colour, 1); b.inputs['Emission Strength'].default_value = strength


def kind_of(o):
    while o.parent and '__' not in o.name:
        o = o.parent
    return o.name.split('__')[0]


objs, mats = load('objects'); say('objects', len(objs))
if REAL:                                                     # people are what gives a picture away: leave them out
    for top in [o for o in objs if '__' in o.name and kind_of(o).startswith('person')]:
        for o in [top, *top.children_recursive]: objs.remove(o); bpy.data.objects.remove(o)
extra_parts = []
wet = MAT.water('water in the tubs'); warm = REAL.tub_water('water in the hot tub') if REAL else wet; coals = REAL.embers('coals') if REAL else None
varnished = {m.name for o in objs if o.type == 'MESH' and kind_of(o).startswith('sauna_') for m in o.data.materials}   # the hired saunas keep their stained timber; wet = MAT.water('water in the tubs')
for m in mats:
    n = m.name.split('.')[0]; b = bsdf(m); size = next((tuple(x.image.size) for x in m.node_tree.nodes if x.type == 'TEX_IMAGE' and x.image), None)
    if b and size == (256, 128): tone(m, .55, .5)              # earth along the top of the willow wall
    if b and size == (512, 640) and not REAL:                  # woven rods: relief from their own picture
        tone(m, .8, .9); t = m.node_tree; bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .02
        t.links.new(next(x for x in t.nodes if x.type == 'TEX_IMAGE').outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    if not b:
        continue
    if m.name in varnished and n.startswith('skin_') and n != 'skin_paint': continue
    if n == 'glow': set_emission(m, (1., .40, .09), 11.)
    elif REAL and n == 'glow_in' and '.shade' in m.name: set_emission(m, (1., .74, .48), 3.)
    elif n.startswith('glow_in'): set_emission(m, (1., .70, .42) if REAL else (1., .52, .20), 6.)
    elif n == 'ember': set_emission(m, (1., .20, .03), 9.)
    elif n in ('lightW', 'lightR'): set_emission(m, (1, 1, 1), 0.)
    elif n in ('skin_furn', 'skin_timber', 'skin_oak'): tone(m, .72, .62); b.inputs['Roughness'].default_value = .72
    elif n == 'skin_paint': tone(m, .9, .62)
    elif n in ('skin_lining',): tone(m, .85, .8)
    elif n in ('person',): b.inputs['Roughness'].default_value = .62; b.inputs['Subsurface Weight'].default_value = .06; b.inputs['Subsurface Radius'].default_value = (.012, .005, .003)
    elif n == 'skin_jute' or n == 'skin_jute2': tone(m, .8, .6)


for m in {m for o in objs if o.type == 'MESH' and kind_of(o) == 'sauna_black' for m in o.data.materials if m.name.startswith('skin_paint')}:
    tone(m, .8, .42); bsdf(m).inputs['Metallic'].default_value = 0.; bsdf(m).inputs['Specular IOR Level'].default_value = .3   # stays black in low sun
if REAL: extra_parts = REAL.retimber(objs, kind_of, TEX, rng); REAL.soften(objs, kind_of); say('timber')
if REAL:                                                     # the stove's window, which a camera would show as flames and not as white
    for o in objs:
        if o.type == 'MESH' and kind_of(o) == 'hottub_wood' and o.data.materials and o.data.materials[0].name.split('.')[0] in ('larch', 'steel', 'water in the hot tub'): REAL.rounder(o)
    blaze = REAL.glow('stove window glow', (1., .22, .03), 1.3)
    bark, burnt, cinders, steel = REAL.rind('log bark'), REAL.rind('burning logs', (.008, .007, .006), (.050, .040, .032)), REAL.ash('ash bed'), REAL.metal('fire bowl', (.10, .068, .052), .62, 1.)
    for o in objs:
        if o.type != 'MESH' or kind_of(o) not in ('reserve_log', 'firepit', 'snug'): continue
        n = o.data.materials[0].name.split('.')[0]; new = (burnt if kind_of(o) == 'firepit' else bark) if n == 'skin_bark' else {'ash': cinders, 'rust': steel}.get(n)
        if new: o.data.materials[0] = new
    for o in objs:
        if o.type != 'MESH' or kind_of(o) != 'snug' or o.data.materials[0].name != 'glow_in': continue
        o.data.materials.append(blaze); M4 = REAL.top(o).matrix_world.inverted() @ o.matrix_world
        for p in o.data.polygons: p.material_index = int((M4 @ p.center - Vector((2.3, .738, .65))).length < .2)     # where eco.mjs puts it
# The website draws wild planting and the willow wall's climbers as flat pictures: real plants replace them further down
for o in list(objs):
    if o.type == 'MESH' and (kind_of(o).startswith('wild_') or not bsdf(o.data.materials[0]) or kind_of(o) == 'earthcurve' and len(o.data.polygons) <= 2):
        objs.remove(o); bpy.data.objects.remove(o)
EMPTY = [(*site.local(hx, hz), .8) for hx, hz in (TOUR.get('empty', []) if TOUR else view.get('empty', {}).get(args.phase, []))]
if TOUR: EMPTY += [(x, z, 1.7) for x, _, z in EYES]
for hx, hz, near in EMPTY:                                    # places left empty because the person would fill the foreground
    near2 = lambda o: (o.matrix_world.translation.x - hx) ** 2 + (o.matrix_world.translation.y + hz) ** 2 < near ** 2
    for top in [o for o in objs if '__' in o.name and kind_of(o).startswith('person') and near2(o)]:   # the whole person, not only the parts that are close
        for o in [top, *top.children_recursive]: objs.remove(o); bpy.data.objects.remove(o)
if REAL:                                                     # the walls' painted weave and posts make way for real ones
    for o in [o for o in objs if o.type == 'MESH' and kind_of(o) == 'earthcurve' and not o.name.startswith('Wall end') and not any(x.type == 'TEX_IMAGE' and x.image and tuple(x.image.size) == (256, 128) for x in o.data.materials[0].node_tree.nodes)]: objs.remove(o); bpy.data.objects.remove(o)
roofs = []                                                    # points on the planted roofs
bank = []                                                     # and on the slow worm bank, whose blades are drawn flat on the website
for o in [o for o in objs if o.type == 'MESH' and kind_of(o) == 'slowworm_bank']:
    n = o.data.materials[0].name.split('.')[0]
    if n == 'moss': v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); M4 = np.array(o.matrix_world); v = v.reshape(-1, 3) @ M4[:3, :3].T + M4[:3, 3]; bank.append(v[rng.integers(0, len(v), 420)] + rng.normal(0, .06, (420, 3)) * (1, 1, 0)); o.data.materials[0] = o.data.materials[0].copy(); tone(o.data.materials[0], .6, .35)
    elif n == 'green': objs.remove(o); bpy.data.objects.remove(o)
for o in objs:
    if o.type == 'MESH' and o.data.materials[0].name.startswith('sedum'):
        v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); M4 = np.array(o.matrix_world); v = v.reshape(-1, 3) @ M4[:3, :3].T + M4[:3, 3]; roofs.append(v[rng.integers(0, len(v), 90)])
for o in objs:
    if o.type == 'MESH':
        for s in o.material_slots:
            if s.material and s.material.name.split('.')[0] == 'water': s.material = warm if kind_of(o) == 'hottub_wood' else wet
            if REAL and s.material and s.material.name.split('.')[0] == 'ember': s.material = coals

parts, mats = load('shed'); part_names = [o.name for o in parts]; say('shed', len(parts)); old = [MAT.timber(f'veranda timber {a}', i) for i, a in enumerate('xyz')]; inside = [MAT.timber(f'frame timber {a}', i, (.10, .060, .030), (.36, .235, .125)) for i, a in enumerate('xyz')]
clear = MAT.rooflight('rooflight')
if REAL: shed_wood = [REAL.timber('veranda boards', TEX, .85, .60, .42, sun=(.19, .155, .115)), REAL.timber('frame boards', TEX, .56, 1.0, .26, .6)]
for o in parts:
    if o.type == 'MESH' and o.name.startswith('Shed floor') and TOUR: tone(o.data.materials[0], .62, .8)   # the eye gets used to lamplight, a picture doesn't
roof_side = {}
for o in parts:
    if o.type != 'MESH' or not o.data.materials or not o.data.materials[0]:
        continue
    m = o.data.materials[0]; b = bsdf(m); img = next((x.image for x in m.node_tree.nodes if x.type == 'TEX_IMAGE'), None); c = b.inputs['Base Color'].default_value if b else None
    lo = np.array(o.bound_box); size = lo.max(0) - lo.min(0); long = int(np.argmax(size))
    if not b:                                                     # the unlit panes drawn under each rooflight on the website
        bpy.data.objects.remove(o); continue
    if img and tuple(img.size) == (256, 256): new = old[long]     # the veranda's posts, rails and joists
    elif not img and not b.inputs['Metallic'].default_value and c[0] > 1.4 * c[2] and c[1] > .12 and c[0] < .6: new = inside[long]
    elif not img and abs(c[0] - .58) < .02 and size.min() < .01 and o.matrix_world.translation.z > 3: new = clear
    else: new = None
    if new:
        o.data = o.data.copy(); o.data.materials.clear(); o.data.materials.append(new)
        if REAL and new is not clear: o.data.materials[0] = shed_wood[new in inside]; REAL.grain(o.data, rng)
        if new is not clear and size.min() > .03:
            v = o.modifiers.new('worn edges', 'BEVEL'); v.width = .006; v.segments = 2
for m in mats:
    img = next((x.image for x in m.node_tree.nodes if x.type == 'TEX_IMAGE'), None) if m.node_tree else None
    if img and img.size[0] in (3072,) or img and tuple(img.size) == (1024, 600):   # Harry's wall photos: give the boards some relief
        t = m.node_tree; b = bsdf(m); bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .012
        t.links.new(next(x for x in t.nodes if x.type == 'TEX_IMAGE').outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
if REAL and args.phase == 'current': REAL.shut_doors([bpy.data.objects[q] for q in part_names if q in bpy.data.objects], TEX, rng)
props, _ = load('props'); load('road'); say('props and road')
if os.path.exists(EXP + '/edges.glb'): load('edges')          # logs along the woodchip
if os.path.exists(W + '/board.png'):                          # the real information board, straightened from Harry's photo
    o = next(o for o in props if o.type == 'MESH' and 'info_board' in o.name); M3 = o.matrix_world.to_3x3().inverted().transposed(); ca = o.data.color_attributes[0]
    pick = lambda p: ca.data[p.loop_start if ca.domain == 'CORNER' else p.vertices[0]].color[0]
    face = [p for p in o.data.polygons if pick(p) > .7 and (M3 @ p.normal).normalized().z > .4]; big = max(p.area for p in face); face = [p for p in face if p.area > big * .5]; n = (M3 @ face[0].normal).normalized(); v = {tuple(round(c, 4) for c in o.matrix_world @ o.data.vertices[i].co) for p in face for i in p.vertices}
    right = Vector((-n.x, -n.y, 0)).cross(Vector((0, 0, 1))).normalized(); up = n.cross(right); v = [Vector(c) for c in v]; mid = sum(v, Vector()) / len(v); hw = max(abs((c - mid).dot(right)) for c in v) * 1.03; hh = max(abs((c - mid).dot(up)) for c in v) * 1.04; mid = mid + n * .025
    m = bpy.data.materials.new('information board'); nn = MAT.N(m); nn.surface(nn.new('BsdfPrincipled', Base_Color=nn.hsv(nn.image(W + '/board.png', nn.uv('UVMap')), v=1.15), Roughness=.35)); me = P.make_mesh('information board', np.array([mid - right * hw - up * hh, mid + right * hw - up * hh, mid + right * hw + up * hh, mid - right * hw + up * hh]), np.array([[0, 1, 2, 3]]), [m], smooth=False)
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); add('information board', me)

# ---- Where nothing may grow: the shed, veranda, woodchip and round each object
boxes = []; bpy.context.view_layer.update()
for o in objs:
    if o.type == 'MESH':
        if kind_of(o).startswith('festoon_') or kind_of(o) == 'wall_canvas' or kind_of(o).startswith('person') or REAL and kind_of(o) in ('barrel_sauna', 'earthcurve', 'hooded_light'): continue
        c = np.array([o.matrix_world @ Vector(v) for v in o.bound_box]); boxes.append((c[:, 0].min(), c[:, 0].max(), -c[:, 1].max(), -c[:, 1].min()))


turned = lambda x, z, turn, w, d: [(x + math.cos(turn) * a + math.sin(turn) * b, z - math.sin(turn) * a + math.cos(turn) * b) for a, b in ((-w, -d), (w, -d), (w, d), (-w, d))]
tight = [turned(x, z, turn, *((2.45, .8) if kind == 'barrel_sauna' else (1.05, .27))) for kind, x, y, z, turn in layout if kind in ('barrel_sauna', 'earthcurve')] if REAL else []   # their true footprints, turned as they stand
if REAL:                                                     # and the steps up to each barrel
    for o in objs:
        if o.type == 'MESH' and o.name.startswith('Steps') and kind_of(o) == 'barrel_sauna':
            root = REAL.top(o); lo = min((root.matrix_world.inverted() @ o.matrix_world @ Vector(v)).x for v in o.bound_box); mid = root.matrix_world @ Vector(((lo - 2.4) / 2, 0, 0)); tight.append(turned(mid.x, -mid.y, root.matrix_world.to_euler().z, (-2.4 - lo) / 2, .62))


def bare(x, z, r=0.):
    """True where a plant of radius r has to go."""
    out = (signed(x, z, site.house) > -r) | (signed(x, z, site.veranda) > -r)
    for p in site.chips: out |= signed(x, z, p) > -r * .8
    for q in tight: out |= signed(x, z, q) > -r
    for a, b, c, d in boxes: out |= (x > a - r) & (x < b + r) & (z > c - r) & (z < d + r)
    return out


def fixed(x, z, k=0):
    """A random number from 0 to 1 that depends only on the place, so a tree is the same tree in every phase."""
    return np.modf(np.abs(np.sin(np.round(np.asarray(x, float), 2) * 12.9898 + np.round(np.asarray(z, float), 2) * 78.233 + k * 37.719) * 43758.5453))[0]


# ---- Copies of small meshes on points, through one geometry-nodes modifier
hidden = bpy.data.collections.new('library')


def scatter(name, meshes, x, y, z, turn, scale, idx=None, tilt=0.):
    if not len(x): return
    coll = bpy.data.collections.new(name); hidden.children.link(coll)
    for k, me in enumerate(meshes): add(f'{name}-{k:02d}', me, coll)
    if REAL: turn = fixed(x, z, 1) * 6.283 if name != 'willow wall' else turn; idx = (fixed(x, z, 2) * len(meshes)).astype(int) if idx is None else idx
    idx = rng.integers(0, len(meshes), len(x)) if idx is None else idx; scale = np.asarray(scale, float); scale = np.repeat(scale[:, None], 3, 1) if scale.ndim == 1 else scale
    me = bpy.data.meshes.new(name + ' points'); me.vertices.add(len(x)); me.vertices.foreach_set('co', np.stack([x, -np.asarray(z), y], 1).astype(np.float32).ravel())
    rot = np.stack([rng.normal(0, tilt, len(x)) if tilt else np.zeros(len(x)), rng.normal(0, tilt, len(x)) if tilt else np.zeros(len(x)), turn], 1)
    me.attributes.new('rot', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', rot.astype(np.float32).ravel()); me.attributes.new('scl', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', scale.astype(np.float32).ravel())
    me.attributes.new('pick', 'INT', 'POINT').data.foreach_set('value', np.asarray(idx, np.int32)); o = add(name, me)
    t = bpy.data.node_groups.new(name, 'GeometryNodeTree'); t.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); t.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    new = lambda k: t.nodes.new(k); gi, go, mp, ip, ci = new('NodeGroupInput'), new('NodeGroupOutput'), new('GeometryNodeMeshToPoints'), new('GeometryNodeInstanceOnPoints'), new('GeometryNodeCollectionInfo')
    ci.inputs['Collection'].default_value = coll; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True; ip.inputs['Pick Instance'].default_value = True

    def field(attr, kind):
        a = new('GeometryNodeInputNamedAttribute'); a.data_type = kind; a.inputs['Name'].default_value = attr; return a.outputs['Attribute']
    e = new('FunctionNodeEulerToRotation'); L = t.links.new; L(field('rot', 'FLOAT_VECTOR'), e.inputs[0]); L(gi.outputs[0], mp.inputs['Mesh']); L(mp.outputs[0], ip.inputs['Points']); L(ci.outputs[0], ip.inputs['Instance'])
    L(field('pick', 'INT'), ip.inputs['Instance Index']); L(e.outputs[0], ip.inputs['Rotation']); L(field('scl', 'FLOAT_VECTOR'), ip.inputs['Scale']); L(ip.outputs[0], go.inputs[0]); o.modifiers.new(name, 'NODES').node_group = t


# ---- Trees and undergrowth at their surveyed places
plan = json.load(open(os.path.join(REPO, 'models/realism/planting.json')))
white = MAT.bark('birch bark', (.045, .038, .032), (.50, .47, .41), 1.5, True); twig = MAT.bark('birch twigs', (.050, .026, .020), (.115, .066, .050), 2.); grey = MAT.bark('grey bark', (.055, .048, .036), (.19, .17, .135), 2.5); limbs = MAT.bark('grey twigs', (.060, .046, .034), (.15, .118, .088), 2.)
ivy = MAT.foliage('ivy', ((.0, (.010, .024, .007)), (.6, (.024, .055, .013)), (1., (.060, .095, .025))), .18, .35)
brleaf = MAT.foliage('bramble leaves', ((.0, (.022, .054, .013)), (.45, (.048, .098, .022)), (.88, (.090, .145, .034)), (.96, (.14, .13, .045)), (1., (.17, .085, .04))), .35, .45)
cane = MAT.foliage('bramble canes', ((.0, (.07, .028, .025)), (1., (.15, .10, .06))), 0.); blade = MAT.foliage('grass', ((.0, (.040, .088, .014)), (.6, (.095, .145, .027)), (.88, (.17, .19, .055)), (1., (.36, .30, .14))), .4, .5, .45)
straw = MAT.foliage('dry grass', ((.0, (.055, .095, .018)), (.55, (.12, .16, .038)), (.85, (.24, .23, .085)), (1., (.42, .34, .16))), .4, .55, .3)
green = lambda name, lo, mid, hi: MAT.foliage(name, ((.0, lo), (.55, mid), (1., hi)), .42, .42)
birchleaf = green('birch leaves', (.050, .090, .018), (.092, .145, .030), (.17, .22, .050)); youngleaf = green('sapling leaves', (.038, .078, .016), (.072, .125, .027), (.13, .185, .042)); ashleaf = green('ash and oak leaves', (.026, .060, .013), (.056, .105, .024), (.11, .165, .038)); scrubleaf = green('scrub leaves', (.030, .064, .014), (.062, .112, .026), (.12, .17, .045))
LEAF, LSIZE, TWIG = (3, .050, 2.2) if REAL else (1, .075, 1.)              # true leaf size close up
birches = [P.birch(f'birch{k}', np.random.default_rng(10 + k), [white, twig, birchleaf], leaves=LEAF * 24000, size=LSIZE, twigs=TWIG, stems=1 if k < 3 else 2) for k in range(5)]
poles = [P.birch(f'pole{k}', np.random.default_rng(20 + k), [white if k % 2 else grey, twig, birchleaf], first=.42, full=.42, leaves=LEAF * 9000, size=LSIZE, twigs=TWIG) for k in range(6)]
multi = [P.birch(f'multi{k}', np.random.default_rng(30 + k), [grey, limbs, youngleaf], first=.12, full=.5, stems=4, leaves=LEAF * 26000, size=LSIZE, twigs=TWIG) for k in range(3)]
oaks = [P.broadleaf(f'oak{k}', np.random.default_rng(40 + k), [grey, limbs, ashleaf], h=10., leaves=34000) for k in range(4)]; ivied = [P.broadleaf(f'ivied{k}', np.random.default_rng(50 + k), [grey, limbs, ivy, ashleaf], h=10., ivy=12000, leaves=24000) for k in range(3)]
if REAL:
    summer = (.535, .95, 1.05, .38); oaks = sum((REAL.scans(W, a, [a + '_LOD1'], 10., t) for a, t in (('tree_small_02', (.50, .85, 1.25, .38)), ('island_tree_01', summer), ('tree_small_02', None), ('island_tree_02', summer))), []); ivied = oaks[1:]
trees = birches + poles + multi + oaks + ivied; group = {0: (0, 5), 1: (0, 5), 2: (11, 14), 3: (11, 14), 4: (14, 18), 5: (18, 21), 9: (5, 11)}
rows = [(x, z, h, k) for x, z, h, k, *_ in plan['trees']]
reserve = [(8, -14), (30, -9), (30, 29), (9, 29), (6, 10)] if args.phase == 'phase2' else None   # RESERVE_VIEW in index.html: the Vision thins the birch here to show the Old Sneed Park hillside
if reserve: rows = [r for r in rows if signed(np.array(r[0]), np.array(r[1]), reserve) < 0 or int(abs(r[0] * 7.3 + r[1] * 3.1)) % 12 == 0]
keep_rng = rng
for x, z, h, k in [r for r in rows if not reserve or signed(np.array(r[0]), np.array(r[1]), reserve) < 0]:   # the thin stems LiDAR can't pick out between the crowns
    if REAL: rng = np.random.default_rng([int(abs(x) * 1000), int(abs(z) * 1000)])
    for _ in range(4):
        rows.append((x + rng.normal(0, 2.2), z + rng.normal(0, 2.2), h * rng.uniform(.55, .95), rng.choice([9, 9, 9, 2, 0])))
rows += [(x, z, h, {0: 0, 1: 9}.get(k, 9)) for x, z, h, k in plan.get('young', [])]   # the two planted stands, already as close together as they grow
rng = np.random.default_rng(7) if REAL else keep_rng
road = np.array(site.road); far = []
while len(far) < 9000:                                          # wooded slopes past the survey: suggested, not surveyed
    a, r = rng.uniform(0, 2 * math.pi), 60 + rng.random() ** 1.5 * 420; x, z = math.cos(a) * r, math.sin(a) * r
    if site.x0 + 4 < x < site.x0 + site.t['w'] - 4 and site.z0 + 4 < z < site.z0 + site.t['d'] - 4 or -215 < x < -100: continue
    far.append((x, z, rng.uniform(7, 14), rng.choice([0, 2, 2, 4, 4, 4, 5])))
R = np.array(rows + far, float); R = R[~((np.arange(len(R)) >= len(plan['trees'])) & (site.at(0, 0, R[:, 0], R[:, 1]) > .3))]
keep = ~bare(R[:, 0], R[:, 1], .9) & ((away(R[:, 0], R[:, 1]) > (3. if TOUR else 5. if up < 3 else 6.)) | (R[:, 2] < up - 2)); f = (R[:, 0] - cx) * look[0] + (R[:, 1] - cz) * look[1]; R = R[keep & (bool(TOUR) | (f > -45 - 2 * up) | (np.hypot(R[:, 0] - cx, R[:, 1] - cz) < 45))]
idx = np.array([rng.integers(*group[int(k)]) for k in R[:, 3]]) if not REAL else np.array([a + int(q * (b - a)) for (a, b), q in zip((group[int(k)] for k in R[:, 3]), fixed(R[:, 0], R[:, 1], 3))]); s = R[:, 2] / 10.
scatter('trees', trees, R[:, 0], site.height(R[:, 0], R[:, 1]), R[:, 1], rng.uniform(0, 6.28, len(R)), np.stack([s ** .8, s ** .8, s], 1), idx, .03); say('trees', len(R))

mounds = [P.bramble(f'bramble{k}', np.random.default_rng(60 + k), [cane, brleaf], canes=60, leaves=24) for k in range(5)]; bushes = [P.scrub(f'scrub{k}', np.random.default_rng(70 + k), [twig if k % 2 else limbs, scrubleaf], leaves=6500) for k in range(4)]
if REAL: bushes = REAL.scans(W, 'searsia_lucida', ['searsia_lucida_c_LOD1', 'searsia_lucida_d_LOD1', 'searsia_lucida_a_LOD1', 'searsia_lucida_b_LOD1'], 2., (.535, 1.1, 1.05, .38))
tufts = [P.tuft(f'tuft{k}', np.random.default_rng(80 + k), [blade], h=.25, blades=150) for k in range(5)]; tall = [P.tuft(f'tall{k}', np.random.default_rng(90 + k), [straw], h=.9, blades=200, spread=.2, flop=.8, width=.004) for k in range(3)]
if REAL: rng = np.random.default_rng(8)
U = np.array([(r[0], r[1], r[2], r[3]) for key in ('under', 'bank', 'bankDeep', 'youngUnder') for r in plan[key]], float); extra = U[(U[:, 1] > 8) | (U[:, 0] > 8)]; extra = np.concatenate([extra + np.c_[rng.normal(0, .9, (len(extra), 2)), np.zeros((len(extra), 2))] for _ in range(2)]); U = np.concatenate([U, extra])
reach = np.where(np.isin(U[:, 3], (0, 1, 7, 8, 9, 10)), np.maximum(U[:, 2], .55) * .95, .5)   # how far each mound spreads
U = U[~bare(U[:, 0], U[:, 1], reach) & (away(U[:, 0], U[:, 1]) > view.get('clear', 4.5) + reach) & seen(U[:, 0], U[:, 1], 14, -8)]; gy = site.height(U[:, 0], U[:, 1]); kind = U[:, 3].astype(int)
for name, lib, kinds, size in (('brambles', mounds, (0, 1, 7, 8, 9, 10), 1.), ('scrub', bushes, (5, 6), 2.), ('long grass', tall, (2, 4, 11, 3), .9)):
    q = np.isin(kind, kinds); s = U[q, 2] / size; scatter(name, lib, U[q, 0], gy[q] - .03, U[q, 1], rng.uniform(0, 6.28, q.sum()), np.stack([np.maximum(s, .55)] * 2 + [s], 1)); say(name, q.sum())

# The Vision's wild planting, the grass along the willow wall and the planted roofs
sedge = [P.tuft(f'sedge{k}', np.random.default_rng(140 + k), [MAT.foliage('sedge', ((.0, (.018, .045, .010)), (1., (.075, .125, .030))), .35, .4)], h=.6, blades=170, spread=.12, flop=.95, width=.005) for k in range(2)]
red = MAT.foliage('dogwood stems', ((.0, (.17, .022, .014)), (1., (.33, .065, .028))), 0., .5); dogwood = [P.scrub(f'dogwood{k}', np.random.default_rng(150 + k), [red, scrubleaf], h=1.8, stems=16, leaves=3500) for k in range(2)]
wild = {'wild_meadow': (tall, 7, 1.1, (.55, 1.05)), 'wild_sedge': (sedge, 8, .9, (.6, 1.1)), 'wild_dogwood': (dogwood, 3, .55, (.75, 1.1)), 'wild_hazel': (bushes, 4, .6, (1.3, 1.9)), 'wild_bush': (bushes, 3, .7, (.45, .85))}
for name, (lib, count, spread, (a, b)) in wild.items():
    at = np.array([(x, z) for kind, x, y, z, turn in layout if kind == name for _ in range(count)])
    if len(at): at = at + rng.normal(0, spread * .5, at.shape); at = at[away(at[:, 0], at[:, 1]) > view.get('clear', 4.5) * (1. if TOUR else .6)]; scatter(name, lib, at[:, 0], site.height(at[:, 0], at[:, 1]) - .02, at[:, 1], rng.uniform(0, 6.28, len(at)), rng.uniform(a, b, len(at)))
TOP = 90 if REAL else 34
top = np.array([(x + math.cos(turn) * u + math.sin(turn) * w, y + 1.98, z - math.sin(turn) * u + math.cos(turn) * w) for kind, x, y, z, turn in layout if kind == 'earthcurve' for u, w in zip(rng.uniform(-1.05, 1.05, TOP), rng.normal(0, .12, TOP))])
if REAL and len(top):
    posts = MAT.bark('willow posts', (.050, .036, .024), (.20, .15, .10), 3.); soil = MAT.bark('packed soil', (.022, .014, .009), (.060, .040, .026), 9.); walls = [REAL.willow_panel(f'willow{k}', np.random.default_rng(200 + k), [REAL.willow(TEX), posts, soil, ivy]) for k in range(6)]
    ends = {}                                                # lengths with a timber end: their rods stop at its boards
    for o in objs:
        if o.type == 'MESH' and o.name.startswith('Wall end'): root = REAL.top(o); ends.setdefault(int(root.name.split('__')[1].split('.')[0]), set()).add(1 if (root.matrix_world.inverted() @ o.matrix_world.translation).x > 0 else -1)
    which = [k for k, l in enumerate(layout) if l[0] == 'earthcurve']; q = np.array([layout[k][1:] for k in which]); idx = (fixed(q[:, 0], q[:, 2], 2) * len(walls)).astype(int)
    for k, i in enumerate(which):
        if i in ends: idx[k] = len(walls); walls.append(REAL.willow_panel(f'willow end {i}', np.random.default_rng(300 + i), [w for w in walls[0].materials], shut=ends[i]))
    scatter('willow wall', walls, q[:, 0], q[:, 1], q[:, 2], q[:, 3], np.ones(len(q)), idx)
if len(top): scatter('wall top', tufts, top[:, 0], top[:, 1], top[:, 2], rng.uniform(0, 6.28, len(top)), rng.uniform(.5, 1.2, len(top)), None, .2)
if roofs: v = np.concatenate(roofs); scatter('roof plants', tufts, v[:, 0], v[:, 2] - .01, -v[:, 1], rng.uniform(0, 6.28, len(v)), rng.uniform(.25, .7, len(v)), None, .3)


if bank: v = np.concatenate(bank); scatter('bank plants', tufts, v[:, 0], v[:, 2] - .03, -v[:, 1], rng.uniform(0, 6.28, len(v)), rng.uniform(.5, 1.1, len(v)), None, .3)


def points(n, reach):
    """Random points in front of the camera, denser close by."""
    if TOUR:                                                  # as dense as in a single picture, but all round every spot
        c = .25; a = np.arange(EYES[:, 0].min() - reach, EYES[:, 0].max() + reach, c); b = np.arange(EYES[:, 2].min() - reach, EYES[:, 2].max() + reach, c); x, z = [q.ravel() for q in np.meshgrid(a, b)]; r = away(x, z)
        k = r < reach; x, z, r = x[k], z[k], r[k]; per = n * 1.613 / reach ** 1.613 / 1.58 * np.maximum(r, .5) ** -.387 * smooth(reach, reach * .7, r) * c * c
        k = np.repeat(np.arange(len(x)), rng.poisson(per)); x, z = x[k] + rng.random(len(k)) * c, z[k] + rng.random(len(k)) * c; return x, z, away(x, z)
    if HIGH:                                                  # evenly over the picture, then dropped on to the ground
        a, b = rng.uniform(-1.04, 1.04, n) * WIDE, rng.uniform(-1.04, 1.04, n) * TALL; d = np.stack([a, b, -np.ones(n)], -1) @ EYE.T; d = d[d[:, 2] < -.02]; t = up / -d[:, 2]
        for _ in range(3): t = np.maximum((cy - site.height(cx + d[:, 0] * t, cz - d[:, 1] * t)) / -d[:, 2], .5)   # settles on sloping ground
        k = t < max(reach, up * 4); d, t = d[k], t[k]; return cx + d[:, 0] * t, cz - d[:, 1] * t, t
    r = reach * rng.random(n) ** .62 + .25; a = rng.uniform(-1, 1, n) * math.atan(WIDE * 1.12) + math.atan2(look[1], look[0]); return cx + np.cos(a) * r, cz + np.sin(a) * r, r


x, z, r = points(90000, 42); hard, litter, trail = site.at(0, 0, x, z), site.at(0, 2, x, z), site.at(2, 1, x, z); edge = (hard > .08) & (hard < .8)
q = (rng.random(len(x)) < np.where(edge, .9, np.where(hard > .5, .006, np.where(litter > .5, .45, .6)))) & ~bare(x, z, .1); x, z, hd = x[q], z[q], hard[q]
scatter('grass', tufts, x, site.height(x, z), z, rng.uniform(0, 6.28, len(x)), rng.uniform(.45, 1.25, len(x)) * np.where(hd > .5, .55, 1), None, .12); say('grass', len(x))
if REAL:                                                     # scanned grass and the weeds that come up with it
    near = lambda n, reach, test: (lambda x, z, r: (lambda k: (x[k], z[k]))((rng.random(len(x)) < test(x, z)) & ~bare(x, z, .04)))(*points(n, reach))
    clump = lambda x, z, size, bias=.5: smooth(bias - .12, bias + .12, .5 + .5 * np.sin(x * 2.1 / size + 3 * np.sin(z * 1.3 / size)) * np.cos(z * 1.7 / size + 2 * np.sin(x * .9 / size)))
    open_ground = lambda x, z: np.where(site.at(0, 0, x, z) > .5, .12, 1.)
    kinds = (('scanned grass', 'grass_medium_02', [f'grass_medium_02_{c}' for c in 'abcde'], 26000, 26, (.7, 1.25), (.50, 1.0, 1.25, .35), lambda x, z: open_ground(x, z)), ('nettles', 'nettle_plant', ['nettle_plant_tall_a_LOD1', 'nettle_plant_tall_b_LOD1'], 9000, 24, (1.6, 3.6), (.5, 1., 1.2, .35), lambda x, z: open_ground(x, z) * clump(x, z, 1.6, .72)),
             ('dandelions', 'dandelion_01', [f'dandelion_01_{c}_LOD0' for c in 'abcde'], 5000, 14, (.8, 1.35), (.5, 1., 1.1, .25), lambda x, z: open_ground(x, z) * (.25 + .5 * clump(x, z, 1.1))), ('celandine', 'celandine_01', [f'celandine_01_geonodes_{c}_LOD1' for c in 'abc'], 6000, 14, (.7, 1.2), (.5, 1., 1., .3), lambda x, z: open_ground(x, z) * clump(x, z, .9, .7)),
             ('low weeds', 'weed_plant_02', [f'weed_plant_02_{c}_LOD1' for c in 'abcde'], 9000, 14, (.7, 1.5), (.48, 1., 1.15, .3), lambda x, z: np.minimum(open_ground(x, z), .55) * clump(x, z, .8)), ('ferns', 'fern_02', ['fern_02_a', 'fern_02_b', 'fern_02_c', 'fern_02_d'], 1500, 26, (.6, 1.1), (.48, .95, 1.25, .35), lambda x, z: open_ground(x, z) * clump(x, z, 2.4, .8)))
    for name, asset, names, n, reach, (a, b), tune, test in kinds: x, z = near(n, reach, test); scatter(name, REAL.scans(W, asset, names, None, tune), x, site.height(x, z), z, rng.uniform(0, 6.28, len(x)), rng.uniform(a, b, len(x)), None, .10); say(name, len(x))
    twigs = REAL.scans(W, 'bark_debris_01', [f'bark_debris_01_{c}_LOD3' for c in 'abcd']) + REAL.scans(W, 'dry_branches_medium_01', [f'dry_branches_medium_01_{c}' for c in 'abc']); x, z, r = points(700, 16); q = ~(signed(x, z, site.house) > -.05) & ~(signed(x, z, site.veranda) > -.05); x, z = x[q], z[q]
    scatter('twigs', twigs, x, ground_y(x, z) + .004, z, rng.uniform(0, 6.28, len(x)), rng.uniform(.12, .42, len(x)), None, .06)
dead = MAT.scattered('fallen leaves', ((.0, (.050, .026, .014)), (.35, (.135, .070, .032)), (.65, (.23, .135, .062)), (.85, (.30, .20, .10)), (1., (.36, .22, .045))), .9, .15); leaves = [P.fallen_leaf(f'leaf{k}', np.random.default_rng(100 + k), [dead], .075) for k in range(6)]
x, z, r = points(120000, 24); litter, chip = site.at(0, 2, x, z), site.at(1, 0, x, z); q = (rng.random(len(x)) < np.where(litter > .4, .10, np.where(chip > .5, .022 if REAL else .006, .012))) & ~(signed(x, z, site.house) > -.05); x, z = x[q], z[q]
scatter('fallen leaves', leaves, x, ground_y(x, z) + .004, z, rng.uniform(0, 6.28, len(x)), rng.uniform(.5, 1.25, len(x)), None, .22); say('leaves', len(x))
cm = MAT.scattered('woodchip', ((.0, (.085, .050, .027)), (.3, (.20, .125, .068)), (.6, (.33, .225, .130)), (.85, (.46, .335, .205)), (1., (.60, .47, .31))), .85, trodden=args.real); chips = [P.chip(f'chip{k}', np.random.default_rng(120 + k), [cm]) for k in range(14)]
x, z, r = points(900000 if site.chips else 0, 19) if site.chips else (np.empty(0),) * 3; q = rng.random(len(x)) < smooth(.25, .75, site.at(1, 0, x, z)) + .0; x, z = x[q], z[q]
scatter('woodchip', chips, x, ground_y(x, z) + rng.uniform(.0, .014, len(x)), z, rng.uniform(0, 6.28, len(x)), rng.uniform(.8, 1.7, len(x)), None, .38); say('woodchip', len(x))

# ---- Light: a real afternoon sky (Poly Haven, CC0), a low sun in the south-west, the fire and the lamps
SUN = dict(az=238., el=27., colour=(1., .76, .51), energy=6.5, sky=.75, tint=(1., 1., 1.), exposure=args.exposure, lamps=1.)
if ASK:                                                      # the sun of the time chosen on the website: same path as sunAt in models/realism/daylight.js
    ha = math.radians((ASK['hours'] - (12 + 2.65 / 15 + .125)) * 15); lat = math.radians(51.475); e, n, u = -math.sin(ha), -math.sin(lat) * math.cos(ha), math.cos(lat) * math.cos(ha)
    el = math.degrees(math.asin(u)); mix = lambda *keys: [float(np.interp(el, [k[0] for k in keys], [k[1][i] for k in keys])) for i in range(len(keys[0][1]))]
    r_, g_, b_, energy, sky, tr, tg, tb, ex = mix((-9, (1., .5, .3, 0, .03, .32, .48, 1., 2.2)), (-4, (1., .45, .2, 0, .12, .5, .55, 1., 1.7)), (0, (1., .42, .16, 1.2, .34, 1., .70, .66, 1.05)), (6, (1., .55, .26, 3.8, .52, 1., .88, .76, .55)), (15, (1., .69, .42, 5.6, .66, 1., .97, .93, .05)), (27, (1., .78, .55, 6.5, .75, 1., 1., 1., 0.)), (39, (1., .90, .78, 6.8, .80, .96, .98, 1., -.05)))
    SUN = dict(az=math.degrees(math.atan2(e, n)), el=max(el, 1.5), colour=(r_, g_, b_), energy=energy, sky=sky, tint=(tr, tg, tb), exposure=args.exposure + ex + (.9 if ASK.get('inside') else 0.), lamps=1.)
if REAL: SUN['exposure'] -= .10
w = bpy.data.worlds.new('sky'); scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); az, el = math.radians(SUN['az']), math.radians(SUN['el']); sun_dir = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
co, mp, env, bg, wo = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexEnvironment', 'Background', 'OutputWorld')); env.image = bpy.data.images.load(TEX + '/wasteland_clouds_puresky.exr')
mp.inputs['Rotation'].default_value[2] = -(.59875 - .5) * 2 * math.pi - math.atan2(sun_dir.y, sun_dir.x); bg.inputs['Strength'].default_value = SUN['sky']
tn = t.nodes.new('ShaderNodeMix'); tn.data_type = 'RGBA'; tn.blend_type = 'MULTIPLY'; tn.inputs[0].default_value = 1.; tn.inputs[7].default_value = (*SUN['tint'], 1.)
for a, b in ((co.outputs[0], mp.inputs[0]), (mp.outputs[0], env.inputs[0]), (env.outputs[0], tn.inputs[6]), (tn.outputs[2], bg.inputs[0]), (bg.outputs[0], wo.inputs[0])): t.links.new(a, b)
sun = add('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = SUN['energy']; sun.data.angle = math.radians(1.2); sun.data.color = SUN['colour']; sun.rotation_euler = sun_dir.to_track_quat('Z', 'Y').to_euler()
if REAL: bpy.data.objects.remove(sun); sun_dir = REAL.sky(scene, TEX, 216.)


def light(x, z, y, watts, colour, size=.12):
    l = add('lamp', bpy.data.lights.new('lamp', 'POINT')); l.data.energy = watts; l.data.color = colour; l.data.shadow_soft_size = size; l.location = B(x, z, y)


def volume(name, x, z, y, r, h, mat):
    me = bpy.data.meshes.new(name); import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2.); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation((0, 0, 1)) ); me.transform(Matrix.Diagonal((1, 1, .5, 1))); me.materials.append(mat)
    o = add(name, me); o.location = B(x, z, y); o.scale = (r, r, h); o.rotation_euler[2] = rng.uniform(0, 6.28) if 'fire' in name else math.radians(35); return o


for kind, x, y, z, turn in layout:
    if kind == 'firepit':
        volume('fire', x, z, y + .36, .30, .72, MAT.flame('fire', 11. if REAL else 75.)); light(x, z, y + .62, 20 if REAL else 70, (1., .42, .12), .16)
for a in () if REAL and args.phase == 'current' else (-5.2, -2.6, .2, 3.): lx, lz = site.local(a, -.3); light(lx, lz, 2.75, 38, (1., .80, .60) if TOUR else (1., .62, .32), .25)     # lamps inside the shed
for kind, x, y, z, turn in layout:                              # lamplight inside the saunas
    if kind == 'barrel_sauna': light(x, z, y + 1.9, *((7, (1., .66, .38)) if REAL else (14, (1., .52, .22))), .08)
    if kind == 'snug' or kind.startswith('eco_stall'): light(x, z, y + 2.1, 26, (1., .78, .56) if REAL else (1., .60, .30), .12)
    if kind == 'floor_lamp': light(x, z, y + 1.35, 12, (1., .76, .52) if REAL else (1., .60, .30), .14)
    if kind == 'pendant_lamp': light(x, z, y + 1.85, 14, (1., .76, .52) if REAL else (1., .60, .30), .12)
    if kind == 'lantern_set': light(x, z, y + .45, 4, (1., .55, .24), .06)
    if kind in ('festoon_post', 'festoon_rail'): light(x, z, y + (1.3 if kind == 'festoon_post' else 2.), 3, (1., .60, .28), .2)
    elif kind.startswith('festoon'): light(x, z, y + 2.05, 9, (1., .60, .28), .2)
    if kind == 'hottub_wood': volume('steam', x, z, y + .8, 1.5, 1.7, MAT.smoke('steam', .9))
    if kind.startswith('sauna_'):
        for d in (-.9, .5): light(x + math.cos(turn) * d, z - math.sin(turn) * d, y + 2.15, 16, (1., .52, .22), .08)
flue = MAT.smoke('wood smoke', .4 if REAL else 1.9)
if TOUR:                                                      # from inside the Snug, daylight shows between its boards: a thin sheet in the middle of each wall stops it (sizes from tools/popup-models/eco.mjs)
    paper = bpy.data.materials.new('behind the boards'); MAT.N(paper).surface(MAT.N(paper).new('BsdfPrincipled', Base_Color=(.05, .034, .022), Roughness=1.))
    for kind, x, y, z, turn in layout:
        if kind != 'snug': continue
        at = lambda u, v, h: B(x + u * math.cos(turn) + v * math.sin(turn), z - u * math.sin(turn) + v * math.cos(turn), y + h)
        for n, (side, a, b, lo, hi) in enumerate((('b', -3, 3, .1, 2.42), ('l', -1.8, 1.8, .1, 0), ('r', -1.8, -.9, .1, 0), ('r', .9, 1.8, .1, 0), ('r', -.9, .9, .1, 1.), ('r', -.9, .9, 2.1, 2.5),
                                                  ('f', -3, -2.6, .1, 2.95), ('f', -1., -.55, .1, 2.95), ('f', .55, 1., .1, 2.95), ('f', 2.6, 3, .1, 2.95), ('f', -2.6, -1., .1, .9), ('f', 1., 2.6, .1, .9), ('f', -2.6, 2.6, 2.25, 2.95))):
            p = {'b': lambda t: (t, -1.8), 'f': lambda t: (t, 1.8), 'l': lambda t: (-3, t), 'r': lambda t: (3, t)}[side]
            add(f'sheet {n}', P.make_mesh(f'sheet {n}', np.array([at(*p(a), lo), at(*p(b), lo), at(*p(b), hi or 2.70 + .144 * b), at(*p(a), hi or 2.70 + .144 * a)]), np.array([[0, 1, 2, 3]]), [paper], smooth=False))
for kind, x, y, z, turn in layout:
    if kind.startswith('sauna_') or kind in ('barrel_sauna', 'hottub_wood', 'snug'):
        o = next((q for q in objs if q.name.startswith(kind + '__') and (q.matrix_world.translation - B(x, z, y)).length < .2), None); pts = [m.matrix_world @ v.co for m in ([o] + list(o.children_recursive)) if m.type == 'MESH' for v in m.data.vertices] if o else []
        if pts:
            top = max(p.z for p in pts); cap = [p for p in pts if p.z > top - .06]; p = sum(cap, Vector()) / len(cap); v = volume('smoke', p.x, -p.y, top - .04, 1.1, 3.4, flue)
            say(kind, 'flue at', [round(c, 2) for c in p])

# ---- Render
def graphics(want):
    """Uses the computer's graphics chip where there is one (a Mac's own, or a card), otherwise the processor."""
    if want == 'cpu': return 'CPU'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('METAL', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try: prefs.compute_device_type = kind; prefs.refresh_devices()
        except TypeError: continue                              # not a kind this build knows
        found = [d for d in prefs.devices if d.type == kind]
        if found:
            for d in prefs.devices: d.use = d.type == kind
            say('rendering on', found[0].name); return 'GPU'
    return 'CPU'


s = scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = graphics(args.device); c.samples = args.samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02 if args.samples >= 60 else .04; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 16; c.volume_bounces = 1; c.sample_clamp_indirect = 6.; c.caustics_reflective = c.caustics_refractive = False; c.use_light_tree = True
# --width is the longer side
s.render.resolution_x, s.render.resolution_y = (args.width, round(args.width * rh / rw)) if rw >= rh else (round(args.width * rw / rh), args.width); s.render.use_persistent_data = False; s.render.threads_mode = 'AUTO'
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Base Contrast' if REAL else 'AgX - Medium High Contrast'; s.view_settings.exposure = SUN['exposure']
s.view_layers[0].use_pass_z = True; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if args.out.endswith('.exr') else 'PNG'; s.render.filepath = os.path.abspath(args.out)
if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.blend)); say('saved', args.blend)
if not TOUR:
    say('rendering'); bpy.ops.render.render(write_still=True); say('done'); sys.exit()

# ---- The 360 pictures: north in the middle, so a page can turn compass bearings straight into places in the picture
cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; cam.data.dof.use_dof = False; cam.data.clip_end = 2000; s.render.use_persistent_data = True
os.makedirs(args.out, exist_ok=True); s.render.image_settings.color_mode = 'RGB'; ext = '.exr' if REAL else '.png'
if REAL: s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'     # tone_real.py turns it into a picture
cam.rotation_euler = (math.pi / 2, 0, 0)
if args.crop:                                                # an ordinary view from the spot, for tests and for sending
    a, b, c = map(float, args.crop.split(';')[0].split(',')); cam.data.type = 'PERSP'; cam.data.lens_unit = 'FOV'; cam.data.angle = math.radians(c); cam.rotation_euler = (math.radians(90 + b), 0, math.radians(-a)); s.render.resolution_x, s.render.resolution_y = args.width, round(args.width * 9 / 14)
deps = bpy.context.evaluated_depsgraph_get(); out = {}                       # where each spot is, what it opens on, and which other spots can be seen from it
for name, v in SPOTS.items():
    here = B(v['eye'][0], v['eye'][2], v['eye'][1]); sees = []
    for other, o in SPOTS.items():
        ray = B(o['eye'][0], o['eye'][2], o['eye'][1] - .5) - here
        if other != name and not scene.ray_cast(deps, here, ray.normalized(), distance=ray.length - .3)[0]: sees.append(other)
    out[name] = {'eye': [round(q, 2) for q in v['eye']], 'to': [round(q, 2) for q in v['to']], 'sees': sees}
json.dump(out, open(os.path.join(args.out, 'spots.json'), 'w')); say('sight lines')
if REAL:                                                     # a full-size picture has to fit, with its noise removal, in about 14 GB
    del deps; s.view_layers[0].use_pass_z = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 6; c.texture_limit_render = '2048'
    for i in [i for i in bpy.data.images if not i.users or 'wasteland' in i.name]: bpy.data.images.remove(i)
    if args.part:                                            # --part 1/2 then 2/2: upright strips that overlap by 128 pixels, for a computer short of memory. tone_real.py joins them
        k, n = map(int, args.part.split('/')); s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x = max(0, (k - 1) / n - 64 / args.width); s.render.border_max_x = min(1, k / n + 64 / args.width); s.render.border_min_y, s.render.border_max_y = 0, 1
    s.render.use_persistent_data = len(args.only.split(',')) > 1 or ';' in args.crop
for name in args.only.split(',') if args.only else SPOTS:
    v = SPOTS[name]; file = os.path.join(os.path.abspath(args.out), name + (f'-part{args.part[0]}' if args.part else '') + ext)
    if os.path.exists(file): continue
    cam.location = B(v['eye'][0], v['eye'][2], v['eye'][1]); s.view_settings.exposure = SUN['exposure'] + v.get('exposure', 0.)
    for i, q in enumerate(args.crop.split(';')[1:]): a, b, c = map(float, q.split(',')); cam.data.angle = math.radians(c); cam.rotation_euler = (math.radians(90 + b), 0, math.radians(-a)); s.render.filepath = f'{file[:-4]}-{i + 2}{ext}'; bpy.ops.render.render(write_still=True)
    if ';' in args.crop: a, b, c = map(float, args.crop.split(';')[0].split(',')); cam.data.angle = math.radians(c); cam.rotation_euler = (math.radians(90 + b), 0, math.radians(-a))
    s.render.filepath = file + '.part' + ext; bpy.ops.render.render(write_still=True); os.replace(file + '.part' + ext, file); say(name, 'done')
