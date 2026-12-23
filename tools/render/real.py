"""The closest-to-a-photo look (render.py --real): scanned plants and timber (Poly Haven, CC0), barrels and willow walls
with real depth, glass doors with a hot room behind them, and a sky and sun from the same photograph."""
import glob
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

import nodes as MAT
import plants as P

SKY = 'kloofendal_48d_partly_cloudy_puresky'
TIMBER = ('skin_furn', 'skin_timber', 'skin_oak', 'skin_stain')
PLANKS = [(104, 245), (272, 412), (444, 584), (613, 754), (788, 929), (956, 1099), (1129, 1270), (1299, 1441), (1474, 1615), (1643, 1784), (1814, 1955)]   # the boards in roof_planks, in its 2048 pixels


# ---- Timber: every board in a model gets its own piece of a photographed board
def islands(co, ends):
    """Which separate board each vertex belongs to, joining corners that were split for their normals."""
    _, same = np.unique(np.round(co, 4), axis=0, return_inverse=True); same = same.ravel(); a, b = same[ends[:, 0]], same[ends[:, 1]]; n = same.max() + 1
    return connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)), False)[1][same]


def grain(me, rng):
    """Adds a 'grain' UV map running along each board, and per-board values the timber material reads."""
    if me.uv_layers.get('grain'): return
    nv, nl = len(me.vertices), len(me.loops); co = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed)
    fn, fa, ft = np.empty(len(me.polygons) * 3, np.float32), np.empty(len(me.polygons), np.float32), np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get('normal', fn); me.polygons.foreach_get('area', fa); me.polygons.foreach_get('loop_total', ft); fn = fn.reshape(-1, 3).astype(float)
    lab = islands(co, ed.reshape(-1, 2)); face = np.repeat(np.arange(len(ft)), ft); fl = lab[vi[np.concatenate([[0], np.cumsum(ft)[:-1]])]]
    uv = np.zeros((nl, 2)); pick = np.zeros(nv); cut = np.zeros(nl); lf = fl[face]
    order, forder, lorder = np.argsort(lab, kind='stable'), np.argsort(fl, kind='stable'), np.argsort(lf, kind='stable'); k = np.arange(lab.max() + 2)
    v0, f0, l0 = np.searchsorted(lab[order], k), np.searchsorted(fl[forder], k), np.searchsorted(lf[lorder], k)
    for i in range(lab.max() + 1):
        v, f, l = order[v0[i]:v0[i + 1]], forder[f0[i]:f0[i + 1]], lorder[l0[i]:l0[i + 1]]
        if not len(l): continue
        c = co[v].mean(0); q = co[v] - c; L = np.linalg.eigh(q.T @ q)[1][:, 2]
        w = fa[f] * (np.abs(fn[f] @ L) < .5); T = fn[f][np.argmax(w)] if w.any() else np.array([0., 0, 1]); T = T - L * (T @ L); T /= np.linalg.norm(T) + 1e-9; S = np.cross(L, T)
        p = co[vi[l]] - c; n = fn[face[l]]; s, t = p @ S, p @ T; side = np.abs(n @ S) > .75; end = np.abs(n @ L) > .8
        wide = max(np.ptp(q @ S), np.ptp(q @ T), .02); a, b = PLANKS[rng.integers(len(PLANKS))]; pad = 8; room = (b - a - 2 * pad) / 2048; use = room * min(1, wide / .105)
        x = np.where(side, t, s) / wide; uv[l, 0] = (a + b) / 4096 + x * use + rng.uniform(-.5, .5) * (room - use); uv[l, 1] = np.where(end, t, p @ L) / 1.5 + rng.random() * 9
        pick[v] = rng.random(); cut[l] = end; co[v] += rng.normal(0, .0009, 3)     # nothing hand-built is dead flush, and boards that share a face exactly would render black
    me.vertices.foreach_set('co', co.astype(np.float32).ravel())
    me.uv_layers.new(name='grain').data.foreach_set('uv', uv.astype(np.float32).ravel())
    me.attributes.new('board', 'FLOAT', 'POINT').data.foreach_set('value', pick.astype(np.float32)); me.attributes.new('cut', 'FLOAT', 'CORNER').data.foreach_set('value', cut.astype(np.float32))


def timber(name, tex, sat, val, grey, wear=1., sun=(.30, .275, .235)):
    """Photographed boards. grey: how far they have silvered (0 to 1), most where rain and sun reach."""
    m = bpy.data.materials.new(name); n = MAT.N(m); uv = n.uv('grain'); o = n.new('NewGeometry').outputs['Position']; up = n.new('SeparateXYZ', Vector=n.new('NewGeometry').outputs['True Normal']).outputs[2]; b = n.attr('board')
    d = f'{tex}/roof_planks/'; c = n.image(d + 'col.jpg', uv); lum = n.hsv(c, s=0.)
    c = n.hsv(c, h=n.fmix(b, .518, .540), s=n.fmix(b, sat * .8, sat * 1.15), v=n.fmix(n.math('FRACT', n.math('MULTIPLY', b, 7.3)), val * .74, val * 1.22))
    old = n.hsv(n.mix(1., n.mix(1., lum, (4.6, 4.6, 4.6), 'MULTIPLY'), sun, 'MULTIPLY'), v=n.fmix(n.math('FRACT', n.math('MULTIPLY', b, 13.7)), .62, 1.18)); patch = n.noise(o, 1.7, 5., .62); streak = n.noise(n.new('Mapping', Vector=uv, Scale=(34, 1.2, 1)).outputs[0], 2., 4.)
    f = n.math('MULTIPLY', n.math('ADD', n.math('ADD', n.math('MULTIPLY', patch, .9), n.math('MULTIPLY', streak, .7)), n.math('MULTIPLY', up, .28)), grey * 1.15, clamp=True); c = n.mix(f, c, old)
    c = n.mix(n.math('MULTIPLY', n.ramp(n.noise(o, 5.5, 6., .7), (.52, 0.), (.76, 1.)), .5 * wear), c, n.mix(1., c, (.42, .39, .35), 'MULTIPLY'))              # damp and dirt
    c = n.mix(n.math('MULTIPLY', n.ramp(n.noise(o, .9, 5., .65), (.56, 0.), (.74, 1.)), .30 * wear * grey), c, (.075, .095, .035))                            # a bloom of algae
    c = n.mix(n.math('MULTIPLY', n.attr('cut'), .55), c, n.mix(1., c, (.42, .36, .30), 'MULTIPLY'))                                                           # end grain drinks water and goes dark
    nm = n.new('NormalMap', Color=n.image(d + 'nor.jpg', uv, True), Strength=1.1); nm.uv_map = 'grain'
    bp = n.new('Bump', Strength=.35, Distance=.002, Height=n.noise(n.new('Mapping', Vector=uv, Scale=(210, 9, 1)).outputs[0], 1., 5., .7), Normal=nm)
    r = n.fmix(n.split(n.image(d + 'rgh.jpg', uv, True))[0], .50, .88); n.surface(n.new('BsdfPrincipled', Base_Color=c, Roughness=n.fmix(f, r, .88), Normal=bp, Specular_IOR_Level=.35)); return m


def metal(name, colour, rough, rust=.0):
    m = bpy.data.materials.new(name); n = MAT.N(m); o = n.new('TexCoord').outputs[3]; a = n.noise(o, 9., 6., .7); c = n.mix(n.ramp(a, (.3, 0.), (.75, 1.)), colour, tuple(q * .62 for q in colour)); k = n.ramp(n.noise(o, 5., 6., .75), (.60, 0.), (.72, 1.)); k = n.math('MULTIPLY', k, rust)
    n.surface(n.new('BsdfPrincipled', Base_Color=n.mix(k, c, (.13, .055, .022)), Metallic=n.math('SUBTRACT', 1., n.math('MULTIPLY', k, .9)), Roughness=n.fmix(k, n.fmix(a, rough * .75, rough * 1.35), .9))); return m


def glass(name):
    m = bpy.data.materials.new(name); n = MAT.N(m); o = n.new('TexCoord').outputs[3]; bp = n.new('Bump', Strength=.05, Distance=.01, Height=n.noise(o, 2.3, 1.)); f = n.new('Fresnel', IOR=1.52, Normal=bp); mist = n.math('MULTIPLY', n.ramp(n.noise(o, 3., 5., .7), (.5, 0.), (.8, 1.)), .10)
    see = n.new('MixShader', i0=mist, i1=n.new('BsdfTransparent', Color=(.50, .48, .44)), i2=n.new('BsdfDiffuse', Color=(.5, .5, .48)))
    n.surface(n.new('MixShader', i0=n.math('ADD', n.math('MULTIPLY', f, 2.6), .13, clamp=True), i1=see, i2=n.new('BsdfGlossy', Color=(1, 1, 1), Roughness=.015, Normal=bp))); return m


def glow(name, colour, strength):
    m = bpy.data.materials.new(name); n = MAT.N(m); n.surface(n.new('Emission', Color=colour, Strength=strength)); return m


# ---- Boxes and boards gathered into one mesh
class Kit:
    def __init__(self): self.v, self.f, self.n = [], [], 0

    def prism(self, outline, depth, frame):
        """A flat outline (n, 2) given a thickness, then moved by a 4 x 4 frame."""
        k = len(outline); p = np.c_[outline, np.zeros(k)]; v = np.concatenate([p, p + [0, 0, depth]]); v = v @ np.array(frame)[:3, :3].T + np.array(frame)[:3, 3]; self.v.append(v); a = self.n
        self.f += [[a + i for i in range(k)][::-1], [a + k + i for i in range(k)]] + [[a + i, a + (i + 1) % k, a + k + (i + 1) % k, a + k + i] for i in range(k)]; self.n += 2 * k

    def box(self, lo, hi):
        (a, b, c), (d, e, f) = lo, hi; self.prism(np.array([[a, b], [d, b], [d, e], [a, e]]), f - c, Matrix.Translation((0, 0, c)))

    def mesh(self, name, mat, bevel=0.):
        me = bpy.data.meshes.new(name); me.from_pydata(np.concatenate(self.v).tolist(), [], self.f)
        if bevel:
            import bmesh
            b = bmesh.new(); b.from_mesh(me); bmesh.ops.bevel(b, geom=b.edges[:], offset=bevel, segments=1, affect='EDGES'); b.to_mesh(me); b.free()
        me.materials.append(mat); me.update(); return me


def barrel_parts(rng, larch, pale, dark, black, ember):
    """The front and back walls, cut to the curve, and the hot room seen through the door. Door at -x, z up, ground at 0."""
    r, cy, front, back = 1.2 - .021, 1.4, -1.75, 2.40; wall, room, iron, hot = Kit(), Kit(), Kit(), Kit(); w = .0895
    arc = lambda a, b, s: [(y, cy + s * math.sqrt(max(r * r - y * y, 0))) for y in np.linspace(a, b, 5)]
    for y in np.arange(-r + .004, r - .02, w):
        a, b = y + .0014, min(y + w - .0014, r - .002)
        for x in (front, back):
            hole = (abs((a + b) / 2) < .36 and x == front); M = Matrix(((0, 0, 1, x - .018 + rng.normal(0, .0009)), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
            if hole:
                wall.prism(np.array([(b, cy + .75), *arc(b, a, 1), (a, cy + .75)]), .036, M); wall.prism(np.array([*arc(a, b, -1), (b, cy - .83), (a, cy - .83)]), .036, M)
            elif x == back and abs((a + b) / 2) < .78:
                top = lambda q: cy + .05 + .72 * math.sqrt(max(.8 ** 2 - q * q, 0)) / .8
                wall.prism(np.array([(b, top(b)), *arc(b, a, 1), (a, top(a))]), .036, M); wall.prism(np.array([*arc(a, b, -1), (b, cy + .05), (a, cy + .05)]), .036, M)
            else: wall.prism(np.array([*arc(a, b, -1), *arc(b, a, 1)]), .036, M)
    for s in (-1, 1):                                          # two tiers of slatted benches along the sides
        for z, y0, y1 in ((cy - .34, .52, 1.02), (cy - .72, .34, .60)):
            for y in np.arange(y0, y1 - .05, .088): room.box((front + .15, min(s * y, s * (y + .076)), z), (back - .35, max(s * y, s * (y + .076)), z + .027))
        for x in np.arange(front + .3, back - .3, .9): room.box((x, min(s * .56, s * .60), cy - .98), (x + .045, max(s * .56, s * .60), cy - .34))
        room.box((front + .2, min(s * .99, s * 1.012), cy + .12), (back - .4, max(s * .99, s * 1.012), cy + .22))                                                       # back rest
    for y in np.arange(-.60, .56, .092): room.box((front + .05, y, cy - 1.0), (back - .06, y + .08, cy - .978))
    iron.box((.95, -.24, cy - .97), (1.45, .24, cy - .30)); iron.box((1.12, -.07, cy - .3), (1.26, .07, cy + 1.14)); hot.box((.943, -.13, cy - .78), (.949, .13, cy - .55))                    # stove, flue and its window
    for x in (-2.15, -.7, .75, 2.2):                           # the bands' tensioning bolts
        for a in (.62, -2.4):
            c, s = math.cos(a), math.sin(a); R = Matrix(((1, 0, 0, x), (0, c, -s, 0), (0, s, c, cy), (0, 0, 0, 1)))
            for k in (-.05, .05): iron.prism(np.array([[-.02, k - .008], [.02, k - .008], [.02, k + .008], [-.02, k + .008]]), .040, R @ Matrix.Translation((0, 0, 1.226)))
            iron.prism(np.array([[-.005, -.085], [.005, -.085], [.005, .085], [-.005, .085]]), .010, R @ Matrix.Translation((0, 0, 1.25)))
    a, b, c, d = wall.mesh('barrel walls', larch, .0022), room.mesh('hot room', pale, .003), iron.mesh('stove and bolts', black), hot.mesh('stove window', ember)
    for me in (a, b): grain(me, rng)
    return [a, b, c, d]


def drop(o, keep):
    """Removes the faces of a mesh whose vertices are not all kept."""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v, k in zip(b.verts, keep) if not k], context='VERTS'); b.to_mesh(o.data); b.free()


def retimber(objs, kind_of, tex, rng):
    """Barrels rebuilt where they need it, and photographed timber on everything made of boards."""
    larch, aged = timber('larch', tex, .80, 1.36, .46, 1.2), timber('weathered larch', tex, .72, 1.05, .74, 1.5); inner = timber('hot room timber', tex, .50, 1.85, .05, .3); cabin = timber('cabin boards', tex, .60, 1.28, .20, .7); dark = timber('dark timber', tex, .62, .72, .35); oiled = timber('oiled cladding', tex, .88, 1.02, .22, .9)
    steel, black, pane, ember = metal('galvanised band', (.46, .47, .48), .42, .25), metal('black iron', (.035, .034, .033), .55, .3), glass('door glass'), glow('stove fire', (1., .22, .03), 1.1); library, gone = None, []; done = {}
    for o in objs:
        if o.type != 'MESH' or not o.data.materials or not o.data.materials[0]: continue
        k = kind_of(o); n = o.data.materials[0].name.split('.')[0]; barrel = k == 'barrel_sauna'
        if barrel and n == 'glow': gone.append(o); continue
        if barrel and n == 'steel': o.data.materials[0] = steel
        if barrel and n in ('pane',): o.data.materials[0] = pane
        if n in ('black', 'iron') and (barrel or k in ('bucket_shower', 'hooded_light', 'shower', 'shower_hot')): o.data.materials[0] = black
        hired = k in ('sauna_blue', 'sauna_black')
        if hired and n == 'pane': o.data.materials[0] = pane
        if not n.startswith(TIMBER + (('skin_lining',) if hired else ())) or k == 'person': continue
        me = o.data
        if me.name not in done:
            done[me.name] = True
            if barrel and n == 'skin_furn':
                co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed); lab = islands(co, ed.reshape(-1, 2)); q = lab.max() + 1
                lo, hi = np.full((q, 3), 9.), np.full((q, 3), -9.); np.minimum.at(lo, lab, co); np.maximum.at(hi, lab, co); mid, size = (lo + hi) / 2, hi - lo; end = (size[:, 0] < .05) & ((np.abs(mid[:, 0] + 1.75) < .012) | (np.abs(mid[:, 0] - 2.4) < .012)) & (size.max(1) > .05) & (size[:, 0] < size.max(1) * .6)
                stave = size[:, 0] > 4.5; c = mid[lab]; ang = np.arctan2(c[:, 2] - 1.4, c[:, 1]); t = np.stack([0 * ang, -np.sin(ang), np.cos(ang)], 1); rad = np.stack([0 * ang, np.cos(ang), np.sin(ang)], 1); d = co - c; s = stave[lab]   # a hair between the staves, and none quite level or the same length
                co[s] = (co - t * (d * t).sum(1, keepdims=True) * .030 + rad * rng.normal(0, .0016, q)[lab, None] + np.sign(d[:, :1]) * [[1, 0, 0]] * rng.normal(0, .0022, q)[lab, None])[s]; me.vertices.foreach_set('co', co.ravel()); drop(o, ~end[lab])
            grain(me, rng)
        me.materials[0] = larch if barrel and n == 'skin_furn' else dark if n == 'skin_stain' else inner if n == 'skin_lining' else cabin if k == 'snug' else oiled if hired and not o.name.startswith(('Posts', 'Steps')) else aged if hired or k.startswith(('shower', 'bucket', 'boardwalk', 'compost', 'reserve', 'trail', 'bug', 'woodstore', 'sign', 'bikerack', 'plant_stall', 'earthcurve')) else larch
    library = barrel_parts(rng, larch, inner, dark, black, ember); new = []
    for root in {o2 for o in objs if kind_of(o) == 'barrel_sauna' for o2 in [top(o)]}:
        for me in library: a = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(a); a.matrix_world = root.matrix_world.copy(); new.append(a)
    for o in gone: objs.remove(o); bpy.data.objects.remove(o)
    return new


SOFT = ('skin_canvas.', 'skin_cloth')
HARD = ('enamel', 'clay', 'jar', 'brass')


def soften(objs, kind_of):
    """Cushions and throws get round edges and creases, cups and pots lose their corners, rugs get a pile. The website draws them with few faces."""
    import bmesh
    crease = bpy.data.textures.new('creases', 'CLOUDS'); crease.noise_scale = .11; crease.noise_depth = 3; seen = {}
    for o in objs:
        if o.type != 'MESH' or not o.data.materials or not o.data.materials[0]: continue
        m = o.data.materials[0]; n = m.name; soft = n.startswith(SOFT) and kind_of(o) in ('snug', 'armchair', 'banquette', 'pallet_sofa'); hard = n.split('.')[0] in HARD
        if n.startswith('face.rug') and n not in seen: seen[n] = pile(m)
        if not (soft or hard) or len(o.data.polygons) < 24: continue
        if o.data.name not in seen:
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0004)
            flat = [f for f in b.faces if all(len(e.link_faces) < 2 for e in f.edges)]                # loose strips, such as fringes, stay as they are
            if len(flat) > len(b.faces) * .5: b.free(); seen[o.data.name] = False; continue
            lay = b.edges.layers.float.get('crease_edge') or b.edges.layers.float.new('crease_edge')
            for e in b.edges:
                if hard and len(e.link_faces) == 2 and e.calc_face_angle(0.) > .9: e[lay] = .9
            for f in b.faces: f.smooth = True
            b.to_mesh(o.data); b.free(); seen[o.data.name] = True
        if not seen[o.data.name]: continue
        s = o.modifiers.new('rounded', 'SUBSURF'); s.levels = s.render_levels = 2 if hard else 3
        if soft: d = o.modifiers.new('creases', 'DISPLACE'); d.texture = crease; d.strength = .014; d.mid_level = .5; d.texture_coords = 'GLOBAL'
    return seen


def rounder(o):
    """The hot tub's rim and hoops as true circles, not many-sided ones."""
    import bmesh
    me = o.data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed); lab = islands(co, ed.reshape(-1, 2)); ring = {i for i in range(lab.max() + 1) if min(np.ptp(co[lab == i][:, 0]), np.ptp(co[lab == i][:, 1])) > 1.2}
    for i in sorted(ring):
        mid = (co[lab == i].min(0) + co[lab == i].max(0)) / 2; b = bmesh.new(); b.from_mesh(me); r = lambda v: math.hypot(v.co.x - mid[0], v.co.y - mid[1])
        mine = {tuple(np.round(c, 4)) for c in co[lab == i]}; own = {v for v in b.verts if tuple(np.round(np.array(v.co), 4)) in mine}; old = set(b.verts)
        es = [e for e in b.edges if e.verts[0] in own and e.verts[1] in own and abs(r(e.verts[0]) - r(e.verts[1])) < .004 and abs(e.verts[0].co.z - e.verts[1].co.z) < .004 and e.calc_length() > .02]
        if es:
            turn = lambda v: math.atan2(v.co.y - mid[1], v.co.x - mid[0]); e = es[0]; step = 2 * math.asin(min(e.calc_length() / 2 / r(e.verts[0]), 1)); start = turn(e.verts[0]); bmesh.ops.subdivide_edges(b, edges=es, cuts=5, use_grid_fill=True)
            for v in [v for v in b.verts if v not in old]: k = math.cos((turn(v) - start) % step - step / 2) / math.cos(step / 2); v.co.x = mid[0] + (v.co.x - mid[0]) * k; v.co.y = mid[1] + (v.co.y - mid[1]) * k      # from the straight side out to the circle
        b.to_mesh(me); b.free()


def pile(m):
    """Woven wool: tufts in relief, a little uneven in tone."""
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); t = m.node_tree; new = lambda k, **v: (lambda x: [setattr(x, a, c) for a, c in v.items()] and x or x)(t.nodes.new(k)); g = new('ShaderNodeNewGeometry')
    fine, slow = new('ShaderNodeTexNoise'), new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 160.; fine.inputs['Detail'].default_value = 3.; slow.inputs['Scale'].default_value = 5.; slow.inputs['Detail'].default_value = 5.
    for x in (fine, slow): t.links.new(g.outputs['Position'], x.inputs['Vector'])
    bp = new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .006; t.links.new(fine.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    a = new('ShaderNodeMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = .9; a.inputs[2].default_value = .5; t.links.new(slow.outputs[0], a.inputs[0]); a2 = new('ShaderNodeMath', operation='MULTIPLY_ADD'); a2.inputs[1].default_value = .8; a2.inputs[2].default_value = -.4; t.links.new(fine.outputs[0], a2.inputs[0])
    c = new('ShaderNodeMath', operation='ADD'); t.links.new(a.outputs[0], c.inputs[0]); t.links.new(a2.outputs[0], c.inputs[1]); h = new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .9; t.links.new(c.outputs[0], h.inputs['Value']); s = b.inputs['Base Color']
    if s.is_linked: t.links.new(s.links[0].from_socket, h.inputs['Color'])
    else: h.inputs['Color'].default_value = s.default_value
    t.links.new(h.outputs[0], s); b.inputs['Roughness'].default_value = 1.; b.inputs['Specular IOR Level'].default_value = .1; return True


def embers(name):
    """Charred logs, glowing in the cracks."""
    m = bpy.data.materials.new(name); n = MAT.N(m); o = n.new('NewGeometry').outputs['Position']; f = n.ramp(n.noise(o, 26., 5., .65), (.50, 0.), (.66, 1.)); p = n.new('BsdfPrincipled', Base_Color=n.mix(n.noise(o, 60., 3.), (.012, .010, .009), (.10, .09, .08)), Roughness=.95, Normal=n.new('Bump', Strength=.9, Distance=.01, Height=n.noise(o, 40., 4.)))
    p.inputs['Emission Color'].default_value = (1., .16, .02, 1); n.t.links.new(n.math('MULTIPLY', f, 9.), p.inputs['Emission Strength']); n.surface(p); return m


def rind(name, dark=(.035, .024, .017), light=(.17, .125, .085)):
    """Rough bark on a cut log: deep upright cracks, with a little green."""
    m = bpy.data.materials.new(name); n = MAT.N(m); o = n.new('NewGeometry').outputs['Position']; wob = n.new('MixRGB', i0=.05, i1=o, i2=n.new('TexNoise', Vector=o, Scale=9.).outputs[1]); v = n.new('Mapping', Vector=wob.outputs[0], Scale=(1., 1., .22)).outputs[0]
    cell = n.new('TexVoronoi', Vector=v, Scale=42.); cell.feature = 'DISTANCE_TO_EDGE'; h = n.ramp(cell.outputs[0], (.0, 0.), (.22, 1.)); f = n.noise(o, 70., 4.); c = n.mix(n.math('MULTIPLY', h, n.fmix(f, .5, 1.1)), dark, light); c = n.mix(n.ramp(n.noise(o, 4., 4.), (.58, 0.), (.76, .45)), c, (.10, .12, .055))
    n.surface(n.new('BsdfPrincipled', Base_Color=c, Roughness=.95, Specular_IOR_Level=.2, Normal=n.new('Bump', Strength=1., Distance=.012, Height=n.math('ADD', h, n.math('MULTIPLY', f, .35))))); return m


def ash(name):
    m = bpy.data.materials.new(name); n = MAT.N(m); o = n.new('NewGeometry').outputs['Position']; f = n.noise(o, 38., 6., .7)
    n.surface(n.new('BsdfPrincipled', Base_Color=n.mix(n.ramp(f, (.35, 0.), (.68, 1.)), (.022, .020, .018), (.27, .25, .23)), Roughness=1., Normal=n.new('Bump', Strength=1., Distance=.02, Height=f))); return m


def tub_water(name):
    """Hot water in a timber tub: clear, a little green, moving."""
    m = bpy.data.materials.new(name); n = MAT.N(m); o = n.new('NewGeometry').outputs['Position']; h = n.math('ADD', n.noise(o, 5., 2.), n.math('MULTIPLY', n.noise(o, 17., 2.), .35)); s = n.noise(o, 1.4, 3.)
    n.surface(n.new('BsdfPrincipled', Base_Color=n.mix(s, (.010, .014, .010), (.020, .025, .016)), Roughness=.02, IOR=1.33, Normal=n.new('Bump', Strength=.30, Distance=.03, Height=h))); return m


def top(o):
    while o.parent and '__' not in o.name: o = o.parent
    return o


def shut_doors(parts, tex, rng):
    """The shed as it stands today, with its four steel leaves shut and padlocked to the middle post (Harry's photo 9b606372). The website shows them folded back."""
    root = next(o for o in parts if o.name.startswith('Shed floor')).parent; x0, x1, y, z, h = -6.95, -.05, -2.77, .33, 2.02; back = root.matrix_world.inverted()
    for o in [o for o in parts if o.type == 'MESH' and len(o.data.polygons)]:
        co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); M = np.array(back @ o.matrix_world); p = co @ M[:3, :3].T + M[:3, 3]; ed = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', ed); lab = islands(co, ed.reshape(-1, 2)); q = lab.max() + 1
        lo, hi = np.full((q, 3), 99.), np.full((q, 3), -99.); np.minimum.at(lo, lab, p); np.maximum.at(hi, lab, p); d = np.sort(hi - lo, 1); mid = (lo + hi) / 2
        fold = (mid[:, 1] < y) & (mid[:, 1] > y - 1.9) & (d[:, 2] > 1.6) & (d[:, 2] < 2.06) & (d[:, 0] < .07) & ((d[:, 1] < .07) | (d[:, 1] > 1.6)) & (lo[:, 2] > .2)
        if fold.any(): drop(o, ~fold[lab])
    m = bpy.data.materials.new('painted steel doors'); n = MAT.N(m); o = n.new('TexCoord').outputs[3]; run = n.noise(n.new('Mapping', Vector=o, Scale=(9, 9, .7)).outputs[0], 1.6, 5., .65); c = n.mix(n.ramp(n.noise(o, .8, 5., .6), (.3, 0.), (.7, 1.)), (.165, .200, .215), (.235, .270, .280)); c = n.mix(n.math('MULTIPLY', n.ramp(run, (.5, 0.), (.75, 1.)), .5), c, (.12, .13, .125))
    low = n.math('MULTIPLY', n.ramp(n.new('SeparateXYZ', Vector=o).outputs[2], (.33, 1.), (.62, 0.)), n.ramp(n.noise(o, 7., 5., .7), (.35, 0.), (.65, 1.))); c = n.mix(n.math('MULTIPLY', low, .8), c, (.075, .065, .045))
    n.surface(n.new('BsdfPrincipled', Base_Color=c, Metallic=.25, Roughness=n.fmix(run, .38, .62), Normal=n.new('Bump', Strength=.12, Distance=.02, Height=n.noise(o, 1.6, 2.)))); leaf, lock, post = Kit(), Kit(), Kit(); w = (x1 - x0 - .16) / 4
    for k in range(4):
        a = x0 + k * w + (.16 if k > 1 else 0) + .006; b = a + w - .012; leaf.box((a, y - .012, z), (b, y + .012, z + h))
        for u in (a, b - .05): leaf.box((u, y - .034, z), (u + .05, y - .0125, z + h))
        for v in (z, z + h - .05): leaf.box((a + .051, y - .034, v), (b - .051, y - .0125, v + .05))
        inner = b if k < 2 else a
        for v in (z + .02, z + .55): lock.box((inner - .012, y - .062, v), (inner + .012, y - .036, v + (.42 if v < .5 else .1)))
        if k in (1, 2): e = b - .16 if k == 1 else a + .01; lock.box((e, y - .06, z + 1.02), (e + .15, y - .035, z + 1.13)); lock.box((e + .05, y - .085, z + .95), (e + .095, y - .06, z + 1.03))
    mid = x0 + 2 * w; post.box((mid + .01, y - .05, z - .02), (mid + .15, y + .10, z + h + .04)); wood = post.mesh('door post', timber('door post', tex, .8, .5, .2), .004); grain(wood, rng)
    for me in (leaf.mesh('shut doors', m, .002), lock.mesh('hasps and bolts', metal('door iron', (.05, .05, .05), .6, .6), .002), wood): a = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(a); a.matrix_world = root.matrix_world.copy()


# ---- Willow walls: every rod is really there, woven in and out of the posts
def willow(tex):
    m = bpy.data.materials.new('willow rods'); n = MAT.N(m); t = n.attr('tint'); o = n.new('TexCoord').outputs[3]; w = n.new('NewGeometry').outputs['Position']
    c = n.ramp(t, (.0, (.060, .036, .022)), (.25, (.115, .066, .034)), (.5, (.165, .112, .058)), (.7, (.120, .105, .055)), (.86, (.205, .165, .115)), (1., (.080, .058, .048))); c = n.mix(1., c, n.ramp(n.noise(n.new('Mapping', Vector=o, Scale=(3, 40, 40)).outputs[0], 1.5, 4., .7), (.3, (.55, .55, .55)), (.72, (1.4, 1.36, 1.3))), 'MULTIPLY')
    c = n.mix(n.math('MULTIPLY', n.ramp(n.noise(w, 1.1, 5., .6), (.48, 0.), (.72, 1.)), .55), c, n.mix(1., c, (1.55, 1.6, 1.65), 'MULTIPLY')); c = n.mix(n.math('MULTIPLY', n.ramp(n.noise(w, 2.3, 5., .7), (.58, 0.), (.75, 1.)), .45), c, (.060, .080, .026))
    n.surface(n.new('BsdfPrincipled', Base_Color=c, Roughness=.68, Specular_IOR_Level=.4, Normal=n.new('Bump', Strength=.4, Distance=.002, Height=n.noise(o, 120., 4.)))); return m


def willow_panel(name, rng, mats, W=2.16, H=1.93, shut=()):
    """Two woven faces 0.5 m apart with soil between. mats: rods, posts, soil, ivy. shut: the ends (-1, 1) closed with boards."""
    T = P.Tubes(); half = W / 2
    for side in (-1, 1):
        gaps = np.linspace(-half - .18, half + .18, 8); pitch = gaps[1] - gaps[0]
        for g in gaps:
            if any(g * e > half - .05 for e in shut): continue
            T.add(P.wander(rng, [g, side * .235, -.55], [rng.normal(0, .02), rng.normal(0, .015), 1], .55 + H + rng.uniform(.02, .24), 7, .008), np.linspace(1, .86, 8) * rng.uniform(.021, .029), 9, 1, rng.random())
        z, row = -.05, 0
        while z < H:
            r = rng.uniform(.0052, .0125); x = np.linspace(-half - .06, half + .06, 40); swing = (.029 + r) * np.sin((x - gaps[0]) / pitch * math.pi + math.pi * (row % 2) + math.pi / 2)
            sag = .016 * np.sin(x * rng.uniform(1, 3) + rng.uniform(0, 6)) + rng.normal(0, .0035, 40); y = side * .235 + swing + rng.normal(0, .0028, 40); fat = np.linspace(1.15, .72, 40)[::rng.choice([-1, 1])] * r
            a, b = (0, 40) if rng.random() < .72 else sorted((int(rng.integers(0, 14)), int(rng.integers(26, 41))))          # some rods start or stop part way, and their ends stick out
            pts = np.stack([x, y, z + sag], 1)[a:b]
            girth = fat[a:b]
            for e in shut: keep = pts[:, 0] * e < half - .02; pts, girth = pts[keep], girth[keep]
            if b < 40: pts[-1, 1] += side * rng.uniform(.01, .07); pts[-1, 2] += rng.normal(0, .02)
            T.add(pts, girth, 6, 0, rng.random()); z += r * rng.uniform(1.25, 1.85); row += 1
    v, f, m, t = np.concatenate(T.v), [np.concatenate(T.f)], np.concatenate(T.m), np.concatenate(T.t)
    n = len(v); box = np.array([[a, b, c] for c in (-.5, H - .03) for a, b in ((-half, -.2), (half, -.2), (half, .2), (-half, .2))]); v = np.concatenate([v, box]); f.append(np.array([[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) + n); m = np.concatenate([m, np.full(5, 2)]); t = np.concatenate([t, np.zeros(8)])
    if rng.random() < .55:                                     # ivy finding its way up
        C, N, S = [], [], []
        for _ in range(rng.integers(5, 12)):
            side = rng.choice([-1, 1]); q = np.array([rng.uniform(-.7, .7), rng.uniform(0, .5)]); d = np.array([rng.normal(0, .5), 1.])
            for _ in range(rng.integers(25, 75)):
                d = d + rng.normal(0, .35, 2) + [0, .05]; q = q + d / np.linalg.norm(d) * .028
                if abs(q[0]) > half or q[1] > H + .1: break
                for _ in range(2): C.append([q[0] + rng.normal(0, .035), side * (.285 + rng.uniform(0, .045)), q[1] + rng.normal(0, .035)]); N.append([0, side * 1.6, .7]); S.append(rng.uniform(.035, .075))
        lv, lf, lt = P.leaf_cards(rng, np.array(C), np.array(N), np.array(S), .95); f.append(lf + len(v)); m = np.concatenate([m, np.full(len(lf), 3)]); v = np.concatenate([v, lv]); t = np.concatenate([t, lt])
    return P.make_mesh(name, v, f, mats, m, t)


# ---- Scanned plants
def leafy(m, h=.5, s=1., v=1., through=.35):
    """Lets light through a scanned plant's leaves, and shifts its colour towards an English summer."""
    if m.get('sama'): return
    m['sama'] = 1; t = m.node_tree; b = next((x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if not b or not b.inputs['Base Color'].is_linked: return
    src = b.inputs['Base Color'].links[0].from_socket; hs = t.nodes.new('ShaderNodeHueSaturation'); r = t.nodes.new('ShaderNodeObjectInfo'); mr = t.nodes.new('ShaderNodeMapRange'); L = t.links.new; L(r.outputs['Random'], mr.inputs[0]); mr.inputs[3].default_value = v * .78; mr.inputs[4].default_value = v * 1.22
    hs.inputs['Hue'].default_value = h; hs.inputs['Saturation'].default_value = s; L(mr.outputs[0], hs.inputs['Value']); L(src, hs.inputs['Color']); L(hs.outputs[0], b.inputs['Base Color'])
    if not through: return
    out = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL' and x.is_active_output); tr = t.nodes.new('ShaderNodeBsdfTranslucent'); mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = through; L(hs.outputs[0], tr.inputs[0]); L(b.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2]); last = mx
    if b.inputs['Alpha'].is_linked: al = b.inputs['Alpha'].links[0].from_socket; t.links.remove(b.inputs['Alpha'].links[0]); cl = t.nodes.new('ShaderNodeBsdfTransparent'); last = t.nodes.new('ShaderNodeMixShader'); L(al, last.inputs[0]); L(cl.outputs[0], last.inputs[1]); L(mx.outputs[0], last.inputs[2])
    L(last.outputs[0], out.inputs['Surface'])


def scans(work, asset, names, height=None, tune=None):
    """Meshes from a Poly Haven model, standing on the ground, scaled to a height in metres when one is given. The rest of the file is left behind."""
    with bpy.data.libraries.load(glob.glob(f'{work}/models/{asset}/*.blend')[0]) as (have, want): want.objects = [n for n in names if n in have.objects]
    out = []
    for o in want.objects:
        me = o.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); h = np.percentile(v[:, 2], 99.9)
        if height: me.transform(Matrix.Scale(height / h, 4))
        for m in me.materials:
            if m and tune: leafy(m, *(tune if 'trunk' not in m.name and not m.name.endswith(('tree_01', 'tree_02', 'lucida')) else (.5, .85, 1., 0.)))
        me.name = o.name; out.append(me)
    return out


def sky(scene, tex, az):
    """The photographed sky, with its own sun taken out and put back as a lamp of the same strength, so its shadows are clean."""
    w = bpy.data.worlds.new('sky'); scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); new = lambda k: t.nodes.new('ShaderNode' + k); co, mp, env, lo, bg, wo = new('TexCoord'), new('Mapping'), new('TexEnvironment'), new('VectorMath'), new('Background'), new('OutputWorld')
    env.image = bpy.data.images.load(f'{tex}/{SKY}.exr'); lo.operation = 'MINIMUM'; lo.inputs[1].default_value = (30, 30, 30); el, u = math.radians(47.99), .59521
    a = math.radians(az); d = Vector((math.sin(a) * math.cos(el), math.cos(a) * math.cos(el), math.sin(el))); mp.inputs['Rotation'].default_value[2] = -(u - .5) * 2 * math.pi - math.atan2(d.y, d.x)
    for a, b in ((co.outputs[0], mp.inputs[0]), (mp.outputs[0], env.inputs[0]), (env.outputs[0], lo.inputs[0]), (lo.outputs[0], bg.inputs[0]), (bg.outputs[0], wo.inputs[0])): t.links.new(a, b)
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); scene.collection.objects.link(s); s.data.energy = 4.45; s.data.color = (1., .955, .86); s.data.angle = math.radians(.53); s.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return d
