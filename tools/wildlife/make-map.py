"""Builds wildlife/map.json: how much each spot around the site matters to wildlife, and the outlines of the key areas.

  python3 tools/wildlife/make-map.py <habitats.json> <osm.json> wildlife/map.json

habitats.json: Natural England's Priority Habitats Inventory round the site, as GeoJSON in British National Grid (EPSG:27700). WFS at
  https://environment.data.gov.uk/spatialdata/priority-habitat-inventory-england/wfs, bbox 354825,175033,355425,175633. Open
  Government Licence v3.0, (c) Natural England, contains Ordnance Survey data (c) Crown copyright and database right.
osm.json: a GeoJSON FeatureCollection in WGS84 with the one pond near the site (natural=water, water=pond; OpenStreetMap way 793491653).
  (c) OpenStreetMap contributors, ODbL.
The trees, scrub, grass and hard ground come from the site model's own files, made from Environment Agency LiDAR.

What the scores and the stop line rest on:
  - Newts: great crested newts are recorded at the pond (iNaturalist and iRecord, 2023; the Trust's mats, 2022) and about 230 m south
    (Natural England licence returns, 2017). GOV.UK's planning advice rates harm to land within 50 m of a pond as normally high, and
    50 to 250 m as high to medium. https://www.gov.uk/guidance/great-crested-newts-advice-for-making-planning-decisions
  - Slow worms: the Trust's 2018 to 2022 surveys name dense scrub and bramble (refuge, hibernation) and edges (basking) as what they need.
    https://www.avonwildlifetrust.org.uk/blog/neill-and-kay/slow-worm-surveys-our-volunteers-ground
  - Woodland, saltmarsh, reeds and mud: Natural England's priority habitats.
Where the cover and edges are is measured from LiDAR. How many points each one earns is our choice, in score() below. No published survey
covers the yard itself. Many of the records are CC BY-NC, so they are described and linked in the panel, never copied into this repo.
Never add badger setts, bat roosts, nests or rare species' places to the map, because this site is public.
Needs numpy, pillow, shapely and pyproj."""
import json, os, sys
import numpy as np, shapely
from PIL import Image, ImageFilter
from pyproj import Transformer
from shapely import geometry as g
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from page import E0, N0

X0, Z0, NX, NZ, STEP = -170, -110, 130, 109, 2     # the grid: metres east and south of the shed
RAIL = [(-31, -112), (-12, -76), (16, -30), (45, 21), (65, 52), (88, 82)]   # read off the LiDAR ground in ground-a.png

# Outlines of the key areas, in site metres. `mapped` ones follow a published map, `judged` ones were drawn from the LiDAR and photos.
AREAS = {
    'bramble': ('judged', [(8, -12), (14, -9), (21, -5), (26, 6), (26, 20), (22, 25), (18, 22), (15, 9), (11, -2)]),
    'scrub': ('judged', [(-55, -5), (-49, -16), (-38, -19), (-27, -14), (-22, -5), (-30, 5), (-24, 6), (-8, 5), (1, 11), (2, 22), (12, 40), (9, 43), (-1, 31), (-12, 24), (-22, 14), (-34, 10), (-50, 8)]),
    'young': ('judged', [(-58, 28), (-40, 22), (-24, 23), (-8, 45), (-15, 60), (-16, 80), (-12, 104), (-36, 105), (-46, 72), (-52, 50)], [(-48, -108), (-30, -108), (-16, -80), (7, -40), (5, -28), (-10, -22), (-21, -27), (-31, -42), (-47, -42)]),
    'meadow': ('judged', [(-14, 34), (-7, 40), (8, 53), (18, 58), (24, 74), (40, 98), (45, 105), (-10, 105), (-14, 80), (-7, 48)]),
    'rail': ('judged', [(24, -14), (31, -17), (35, -4), (39, 13), (54, 41), (76, 75), (82, 90), (62, 100), (46, 74), (34, 52), (27, 30), (30, 10)]),
}


def main(habitats, osm, out):
    xs, zs = X0 + STEP * np.arange(NX), Z0 + STEP * np.arange(NZ)
    gx, gz = np.meshgrid(xs, zs)
    pts = shapely.points(gx, gz)

    kinds = {}
    for f in json.load(open(habitats))['features']:
        s = shapely.transform(g.shape(f['geometry']), lambda a: np.column_stack([a[:, 0] - E0, N0 - a[:, 1]]))
        kinds.setdefault(f['properties']['mainhabs'], []).append(s)
    hab = {k: shapely.unary_union(v) for k, v in kinds.items()}
    marsh = shapely.unary_union([s for k, s in hab.items() if 'Coastal saltmarsh' in k or 'Reedbeds' in k])
    mud, wood = hab['Mudflats'], hab['Deciduous woodland']
    to = Transformer.from_crs(4326, 27700, always_xy=True)
    pond = g.shape(next(f for f in json.load(open(osm))['features'] if f['properties'].get('water') == 'pond')['geometry'])
    pond = shapely.transform(pond, lambda a: np.column_stack([np.array(to.transform(a[:, 0], a[:, 1])[0]) - E0, N0 - np.array(to.transform(a[:, 0], a[:, 1])[1])]))
    road = shapely.unary_union([g.LineString(np.reshape(l, (-1, 2))) for l in json.load(open('noise/portway.json'))['lines']]).buffer(6).buffer(6).buffer(-6)

    # ground-a.png covers the terrain: red is hard ground, green is ground under trees and shrubs
    t = json.load(open('terrain.json')); img = Image.open('models/realism/ground-a.png').convert('RGB').filter(ImageFilter.GaussianBlur(2))
    a = np.asarray(img, 'f4') / 255
    c, r = (gx - t['ox'] + t['w'] / 2) / t['w'] * a.shape[1], (gz - t['oz'] + t['d'] / 2) / t['d'] * a.shape[0]
    known = (c >= 0) & (c < a.shape[1]) & (r >= 0) & (r < a.shape[0])
    px = a[np.clip(r, 0, a.shape[0] - 1).astype(int), np.clip(c, 0, a.shape[1] - 1).astype(int)]
    hard, leaf = px[..., 0], np.clip(px[..., 1] * 1.2, 0, 1)
    p = json.load(open('models/realism/planting.json'))
    low = np.array([q[:2] for k in ('under', 'bank', 'bankDeep') for q in p[k]])
    dense = np.zeros(gx.shape)                     # low scrub plants from the LiDAR, within about 4 m
    for x, z in low:
        i, j = int(round((x - X0) / STEP)), int(round((z - Z0) / STEP))
        for dj in range(-2, 3):
            for di in range(-2, 3):
                if 0 <= j + dj < NZ and 0 <= i + di < NX: dense[j + dj, i + di] += 1 / (1 + di * di + dj * dj)
    dense = np.clip(dense / np.percentile(dense[known], 95), 0, 1)
    bramble = shapely.distance(g.Polygon(AREAS['bramble'][1]), pts) < 1
    s, zone = score(pts, known, hard, leaf, dense, bramble, marsh, mud, wood, pond, road)

    ring = lambda s, tol=1: [[round(x, 1), round(z, 1)] for x, z in s.simplify(tol).exterior.coords[:-1]]
    view = g.box(X0, Z0, X0 + STEP * (NX - 1), Z0 + STEP * (NZ - 1))
    biggest = lambda s: max(getattr(s, 'geoms', [s]), key=lambda q: q.area)
    areas = {k: {'from': f, 'rings': [[list(q) for q in v] for v in vs]} for k, (f, *vs) in AREAS.items()}
    areas['pond'] = {'from': 'mapped', 'rings': [ring(pond.buffer(1), .3)]}
    areas['wood'] = {'from': 'mapped', 'rings': [ring(biggest(wood.intersection(view)))]}
    areas['river'] = {'from': 'mapped', 'rings': [ring(biggest(shapely.unary_union([marsh, mud]).buffer(1).buffer(-1).intersection(view)))]}
    json.dump({'src': 'Natural England Priority Habitats Inventory and Environment Agency LiDAR (Open Government Licence v3.0); pond (c) OpenStreetMap contributors (ODbL). How the scores are set: see tools/wildlife/make-map.py',
               'note': 'x = east, z = south, metres from the shed centre. One character per point, rows run north to south: code 35 + score / 2 (0 to 100), space = not known. zones: s = stop, a = ask first, b = already hard ground.',
               'x0': X0, 'z0': Z0, 'step': STEP, 'nx': NX, 'nz': NZ,
               'rows': [''.join(' ' if np.isnan(v) else chr(35 + round(v / 2)) for v in row) for row in s], 'zones': [''.join(r) for r in zone], 'areas': areas},
              open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
    print({k: round(float(np.nanmean(s[shapely.contains_properly(shapely.unary_union([g.Polygon(q) for q in v['rings']]), pts)]))) for k, v in areas.items()})


def score(pts, known, hard, leaf, dense, bramble, marsh, mud, wood, pond, road):
    """0 to 100, and a zone: s = stop, a = ask an ecologist first, b = already hard ground, space = not known, road or railway."""
    d = shapely.distance(pond, pts); gz, gx = np.gradient(leaf); edge = np.clip(np.hypot(gx, gz) * 40, 0, 12)
    cover = (leaf > .55) | bramble
    s = np.where(known, np.select([d < 50, d < 250], [90, 55], 40), np.nan)         # GOV.UK's newt distances
    s = np.where(known, np.maximum(s, 55 + 15 * leaf + 8 * dense + edge), s)        # slow worm cover and basking edges
    s = np.where(known & bramble, np.maximum(s, 85), s); s = np.where(known & (d < 1), 100, s)
    inwood, inmud, inmarsh = (shapely.contains_properly(q, pts) for q in (wood, mud, marsh))
    s = np.where(inwood, np.fmax(s, 85), s); s = np.where(inmud, 72, s); s = np.where(inmarsh, 86, s)
    onrail = shapely.distance(g.LineString(RAIL), pts) < 4; onroad = shapely.distance(road, pts) < 1
    h = np.clip(hard * 1.6 - .3, 0, 1); s = np.where(known, s * (1 - h) + 6 * h, s)
    s = np.where(onrail, 25, s); s = np.where(onroad, 4, s)
    yard = Image.fromarray((hard > .5).astype('u1') * 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))   # leaves out narrow paths
    habitat = inwood | inmud | inmarsh
    zone = np.select([onrail | onroad, habitat, ~known, np.asarray(yard) > 0, cover | (d < 50)], [' ', 's', ' ', 'b', 's'], 'a')
    return s, zone


if __name__ == '__main__':
    main(*sys.argv[1:])
