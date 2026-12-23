"""Materials for the stills."""
import bpy


class N:
    """Small helper for building shader nodes."""
    def __init__(self, mat):
        mat.use_nodes = True; self.t = mat.node_tree; self.t.nodes.clear(); self.out = self.t.nodes.new('ShaderNodeOutputMaterial')

    def new(self, kind, **inputs):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in inputs.items():
            self.set(n, k, v)
        return n

    def set(self, n, key, v):
        s = n.inputs[int(key[1:])] if key[0] == 'i' and key[1:].isdigit() else n.inputs[key.replace('_', ' ')]
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, s)
        elif isinstance(v, bpy.types.Node):
            self.t.links.new(v.outputs[0], s)
        else:
            s.default_value = (*v, 1) if isinstance(v, (tuple, list)) and len(v) == 3 and s.type == 'RGBA' else v

    def math(self, op, a, b=0., c=None, clamp=False):
        n = self.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b, c)):
            if v is not None:
                self.set(n, f'i{i}', v)
        return n.outputs[0]

    def mix(self, f, a, b, mode='MIX'):
        n = self.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; n.clamp_result = False
        self.set(n, 'i0', f); self.set(n, 'i6', a); self.set(n, 'i7', b); return n.outputs[2]

    def fmix(self, f, a, b):
        n = self.t.nodes.new('ShaderNodeMix'); n.data_type = 'FLOAT'; self.set(n, 'i0', f); self.set(n, 'i2', a); self.set(n, 'i3', b); return n.outputs[0]

    def ramp(self, f, *stops):
        n = self.t.nodes.new('ShaderNodeValToRGB'); self.set(n, 'i0', f); e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(.5)
        for el, (p, c) in zip(e, stops):
            el.position = p; el.color = (*c, 1) if isinstance(c, (tuple, list)) else (c, c, c, 1)
        return n.outputs[0]

    def noise(self, vec, scale, detail=3., rough=.55):
        return self.new('TexNoise', Vector=vec, Scale=scale, Detail=detail, Roughness=rough).outputs[0]

    def image(self, path, vec, data=False, interp='Linear'):
        n = self.t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True); n.interpolation = interp; n.extension = 'CLIP' if data and 'mask-' in path else 'REPEAT'
        if data:
            n.image.colorspace_settings.name = 'Non-Color'
        self.set(n, 'Vector', vec); return n.outputs[0]

    def uv(self, name):
        n = self.t.nodes.new('ShaderNodeUVMap'); n.uv_map = name; return n.outputs[0]

    def attr(self, name):
        n = self.t.nodes.new('ShaderNodeAttribute'); n.attribute_name = name; return n.outputs[2]

    def split(self, col):
        return self.new('SeparateColor', Color=col).outputs

    def hsv(self, col, h=.5, s=1., v=1.):
        return self.new('HueSaturation', Color=col, Hue=h, Saturation=s, Value=v).outputs[0]

    def surface(self, shader):
        self.t.links.new(shader.outputs[0], self.out.inputs[0])


def ground(masks, tex, real=False):
    m = bpy.data.materials.new('ground'); n = N(m); M, S = n.uv('metres'), n.uv('site')
    hard, moss, litter = n.split(n.image(masks[0], S, True))[:3]; chip, slab, wet = n.split(n.image(masks[1], S, True))[:3]; crack, trail, _ = n.split(n.image(masks[2], S, True))[:3]
    big, mid = n.noise(M, .35), n.noise(M, 2.1); fine = n.noise(M, 38., 4.)

    def layer(name, scale, turn=0.):
        v = n.new('Mapping', Vector=M, Scale=(1 / scale,) * 3, Rotation=(0, 0, turn)); return [n.image(f'{tex}/{name}/{f}.jpg', v.outputs[0], f != 'col') for f in ('col', 'nor', 'rgh')]
    yard, conc, grass, mossy, leaves, chips, soil = layer('asphalt_02', 3.4, .3), layer('concrete_floor_worn_001', 2.6), layer('forest_leaves_02', 2.4, .5), layer('concrete_moss', 1.7), layer('leaves_forest_ground', 1.9, .9), layer('wood_chips', 1.25, .2), layer('winter_leaves', 2.2)
    # colours, matched by eye to Harry's December photos
    yc = n.mix(1., n.hsv(yard[0], s=.8, v=.62), n.ramp(big, (.3, (.72, .69, .64)), (.7, (1.12, 1.08, 1.0))), 'MULTIPLY')
    vor = n.new('TexVoronoi', Vector=M, Scale=6.5, Randomness=1.); edge = n.math('ADD', vor.outputs[0], n.math('MULTIPLY', n.math('SUBTRACT', fine, .5), .12)); pick = n.split(vor.outputs[1])[0]
    spot = n.math('MULTIPLY', n.math('LESS_THAN', edge, n.math('MULTIPLY', pick, .24)), n.math('GREATER_THAN', n.math('ADD', pick, n.math('MULTIPLY', mid, .5)), .82))
    yc = n.mix(n.math('MULTIPLY', spot, .62), yc, (.36, .36, .31))
    cc = n.mix(1., n.hsv(conc[0], s=.6, v=1.15), n.ramp(n.noise(M, 1.3, 6., .65), (.3, (.70, .64, .56)), (.52, (1.0, .95, .87)), (.72, (1.3, 1.24, 1.13))), 'MULTIPLY')
    gc = n.mix(n.ramp(mid, (.35, 0.), (.7, 1.)), n.hsv(soil[0], v=.7), n.mix(1., n.hsv(grass[0], s=.8, v=.55), (.72, .86, .5), 'MULTIPLY'))
    lc = n.mix(n.ramp(mid, (.35, 0.), (.65, .8)), n.mix(1., n.hsv(mossy[0], s=.8, v=.42), (.75, .95, .8), 'MULTIPLY'), n.hsv(leaves[0], s=.6, v=.22))   # dark green ground cover over old leaves
    mc = n.hsv(mossy[0], s=.85, v=.62); ch = n.hsv(chips[0], s=.80, v=2.7)
    col = n.mix(litter, gc, lc); col = n.mix(trail, col, n.mix(.5, col, mc)); col = n.mix(hard, col, yc); col = n.mix(slab, col, cc)
    col = n.mix(n.math('MULTIPLY', crack, .85), col, (.018, .018, .014)); col = n.mix(moss, col, mc); col = n.mix(chip, col, ch)
    nor = n.mix(litter, grass[1], leaves[1]); nor = n.mix(hard, nor, yard[1]); nor = n.mix(slab, nor, conc[1]); nor = n.mix(moss, nor, mossy[1]); nor = n.mix(chip, nor, chips[1]); nor = n.mix(n.math('MULTIPLY', wet, .96), nor, (.5, .5, 1.))
    # damp ground after rain: darker and smoother in the hollows, with a few real puddles
    pud = n.ramp(wet, (.70, 0.), (.86, 1.)); damp = n.math('MULTIPLY', n.math('MAXIMUM', wet, n.ramp(big, (.45, 0.), (.7, .55))), n.math('MAXIMUM', hard, slab))
    col = n.mix(damp, col, n.mix(1., col, (.5, .49, .47), 'MULTIPLY')); rough = n.fmix(damp, .93, .60); rough = n.fmix(pud, rough, .03)
    nm = n.new('NormalMap', Color=nor, Strength=1.0); nm.uv_map = 'metres'
    if real:                                                 # past the survey the land is under trees and grass, not bare earth
        x, y, _ = n.new('SeparateXYZ', Vector=M).outputs; col = n.mix(n.ramp(n.math('DIVIDE', n.math('SQRT', n.math('ADD', n.math('MULTIPLY', x, x), n.math('MULTIPLY', y, y))), 400.), (.17, 0.), (.32, 1.)), col, n.mix(n.noise(M, .05, 5.), (.022, .042, .012), (.060, .085, .026)))
    n.surface(n.new('BsdfPrincipled', Base_Color=col, Roughness=rough, Normal=nm, Specular_IOR_Level=.45)); return m


def bark(name, dark, light, scale, marks=False):
    m = bpy.data.materials.new(name); n = N(m); o = n.new('TexCoord').outputs[3]
    if marks:   # birch: papery white with dark dashes round the stem, black and rough near the ground
        v = n.new('Mapping', Vector=o, Scale=(3., 3., 26.)); f = n.noise(v.outputs[0], 1.6, 3.); z = n.new('SeparateXYZ', Vector=o).outputs[2]
        c = n.mix(n.ramp(f, (.36, 1.), (.44, 0.)), light, dark); c = n.mix(n.ramp(z, (.0, .85), (.12, 0.)), c, dark)
        c = n.mix(n.ramp(n.noise(o, .9), (.45, 0.), (.7, .5)), c, (.20, .22, .13))
    else:
        c = n.mix(n.ramp(n.noise(n.new('Mapping', Vector=o, Scale=(6., 6., 1.)).outputs[0], scale, 5.), (.35, 0.), (.68, 1.)), dark, light)
    n.surface(n.new('BsdfPrincipled', Base_Color=c, Roughness=.9, Specular_IOR_Level=.25)); return m


def foliage(name, stops, through=.35, rough=.55, vary=.35):
    m = bpy.data.materials.new(name); n = N(m); r = n.new('ObjectInfo').outputs[5]; t = n.attr('tint')
    f = n.math('ADD', n.math('MULTIPLY', t, 1 - vary), n.math('MULTIPLY', r, vary)); c = n.ramp(f, *stops)
    a = n.new('BsdfPrincipled', Base_Color=c, Roughness=rough, Specular_IOR_Level=.3)
    if through:
        a = n.new('MixShader', i0=through, i1=a, i2=n.new('BsdfTranslucent', Color=n.hsv(c, v=1.25)))
    n.surface(a); return m


def scattered(name, stops, rough=.75, through=0., trodden=False):
    """Colour picked per copy: woodchip and fallen leaves."""
    m = bpy.data.materials.new(name); n = N(m); c = n.ramp(n.new('ObjectInfo').outputs[5], *stops); c = n.mix(1., c, n.ramp(n.noise(n.new('TexCoord').outputs[3], 90., 3.), (.3, .72), (.7, 1.12)), 'MULTIPLY')
    if trodden:                                              # patches gone grey, damp or muddy underfoot
        w = n.new('NewGeometry').outputs['Position']; c = n.mix(n.ramp(n.noise(w, .55, 6., .62), (.40, .15), (.66, .85)), c, n.mix(1., n.hsv(c, s=.45), (.80, .78, .74), 'MULTIPLY')); c = n.mix(n.ramp(n.noise(w, 1.3, 7., .68), (.52, 0.), (.70, .8)), c, n.mix(1., c, (.40, .36, .32), 'MULTIPLY'))
    a = n.new('BsdfPrincipled', Base_Color=c, Roughness=rough, Specular_IOR_Level=.3)
    if through:
        a = n.new('MixShader', i0=through, i1=a, i2=n.new('BsdfTranslucent', Color=c))
    n.surface(a); return m


def timber(name, axis, dark=(.040, .031, .024), light=(.150, .122, .094)):
    """Old sawn timber: grain runs along `axis` of the object."""
    m = bpy.data.materials.new(name); n = N(m); o = n.new('TexCoord').outputs[3]; r = n.new('ObjectInfo').outputs[5]
    sc = [70., 70., 70.]; sc[axis] = 2.2; v = n.new('Mapping', Vector=o, Scale=sc, Location=(0, 0, 0)); n.set(v, 'Location', n.new('CombineXYZ', X=n.math('MULTIPLY', r, 40), Y=n.math('MULTIPLY', r, 17), Z=n.math('MULTIPLY', r, 29)))
    g = n.noise(v.outputs[0], 1., 6., .62); s2 = [6., 6., 6.]; s2[axis] = .5; b = n.noise(n.new('Mapping', Vector=o, Scale=s2).outputs[0], 1., 3.)
    c = n.mix(n.ramp(g, (.32, 0.), (.68, 1.)), dark, light); c = n.mix(1., c, n.ramp(b, (.3, (.62, .60, .58)), (.7, (1.22, 1.17, 1.1))), 'MULTIPLY'); c = n.mix(n.ramp(n.noise(o, 1.4), (.55, 0.), (.75, .3)), c, (.10, .115, .06))
    bump = n.new('Bump', Strength=.55, Distance=.004, Height=g); n.surface(n.new('BsdfPrincipled', Base_Color=c, Roughness=.82, Normal=bump, Specular_IOR_Level=.3)); return m


def flame(name, strength):
    """A small volume that glows like a wood fire. Object space: radius 1, height 0 to 1."""
    m = bpy.data.materials.new(name); n = N(m); o = n.new('TexCoord').outputs[3]; x, y, z = n.new('SeparateXYZ', Vector=o).outputs
    v = n.new('Mapping', Vector=o, Scale=(1.9, 1.9, 1.5)).outputs[0]; nx = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(v, 1.7, 2.), .5), n.math('MULTIPLY', z, 1.5)); ny = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(n.new('Mapping', Vector=v, Location=(7, 3, 1)).outputs[0], 1.7, 2.), .5), n.math('MULTIPLY', z, 1.5))
    r = n.math('SQRT', n.math('ADD', n.math('POWER', n.math('ADD', x, nx), 2.), n.math('POWER', n.math('ADD', y, ny), 2.)))
    lick = n.noise(n.new('Mapping', Vector=o, Scale=(3.6, 3.6, 1.1)).outputs[0], 1.5, 3.)
    body = n.math('SUBTRACT', n.math('SUBTRACT', n.math('ADD', .30, n.math('MULTIPLY', lick, 1.05)), n.math('MULTIPLY', r, .95)), n.math('MULTIPLY', z, .78)); d = n.ramp(body, (.0, 0.), (.10, .28), (.34, 1.))
    e = n.new('Emission', Color=n.ramp(body, (.0, (1., .10, .01)), (.14, (1., .26, .035)), (.38, (1., .55, .16))), Strength=n.math('MULTIPLY', d, strength)); n.t.links.new(e.outputs[0], n.out.inputs[1]); return m


def smoke(name, density):
    """Thin drifting wood smoke. Object space: radius 1, height 0 to 1."""
    m = bpy.data.materials.new(name); n = N(m); o = n.new('TexCoord').outputs[3]; x, y, z = n.new('SeparateXYZ', Vector=o).outputs
    drift = n.math('MULTIPLY', n.math('POWER', z, 1.4), .55); wob = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(n.new('Mapping', Vector=o, Scale=(.5, .5, 3.2)).outputs[0], 1.4, 2.), .5), n.math('MULTIPLY', z, 1.1))
    r = n.math('SQRT', n.math('ADD', n.math('POWER', n.math('ADD', n.math('SUBTRACT', x, drift), wob), 2.), n.math('POWER', n.math('ADD', y, wob), 2.)))
    w = n.math('ADD', .07, n.math('MULTIPLY', z, .42)); shape = n.math('SUBTRACT', 1., n.math('DIVIDE', r, w)); puff = n.ramp(n.noise(n.new('Mapping', Vector=o, Scale=(2.4, 2.4, 5.)).outputs[0], 1.7, 5., .6), (.40, 0.), (.68, 1.))
    d = n.math('MULTIPLY', n.math('MULTIPLY', n.math('MAXIMUM', shape, 0.), puff), n.math('POWER', n.math('SUBTRACT', 1., z, clamp=True), 1.3)); d = n.math('DIVIDE', d, n.math('ADD', z, .12))
    s = n.new('VolumeScatter', Color=(.92, .93, .95), Density=n.math('MULTIPLY', d, density), Anisotropy=.35); n.t.links.new(s.outputs[0], n.out.inputs[1]); return m


def water(name):
    m = bpy.data.materials.new(name); n = N(m); o = n.new('TexCoord').outputs[3]
    n.surface(n.new('BsdfPrincipled', Base_Color=(.018, .045, .048), Roughness=.03, IOR=1.33, Normal=n.new('Bump', Strength=.22, Distance=.02, Height=n.noise(o, 7., 2.)))); return m


def rooflight(name):
    m = bpy.data.materials.new(name); n = N(m)
    n.surface(n.new('MixShader', i0=.55, i1=n.new('BsdfTranslucent', Color=(.82, .87, .85)), i2=n.new('BsdfTransparent', Color=(.8, .85, .84)))); return m
