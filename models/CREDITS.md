# Model credits

## Pop-up elements (`models/popup/`)

All pop-up models are original work for this project, built in code from real-world dimensions by
`tools/popup-models/models.mjs` (three.js geometry, packed with glTF-Transform and meshoptimizer), except the people
(see below). No other third-party model files are used. The pictures in `tools/popup-models/tex/` are drawn by scripts beside it: the signs with
the SAMA name by `make-signs.cjs` (Inter and Instrument Serif, SIL Open Font Licence), the others by `mktex.py`, `mktex-interior.py` and
`mktex-community.py` (DejaVu fonts, free licence). Their wording is a placeholder.

Sizes come from these typical supplier specs; swap in the exact kit when it is chosen:

| Model | Size used | Based on |
|---|---|---|
| Sauna horsebox trailer | 4.30 m overall x 2.13 m, roof about 2.55 m | Ifor Williams HB506 double horsebox, twin axle, 165R13C tyres |
| Wildwood Blue Sauna (10 seats) | ESTIMATE: body 3.7 x 1.7 m, about 2.2 m over the mudguards, 2.5 m high; 4.95 m with drawbar, 6.3 m with the ramp down | Wildwood Sauna's photos (look only; no photos or logo copied) and typical round-topped double horsebox sizes. Edit `SIZE` in `tools/popup-models/sauna-blue.mjs` |
| Wildwood Black Sauna (5 seats) | ESTIMATE: body 3.0 x 1.6 m, about 2.1 m over the mudguards, 2.5 m high; 4.25 m with drawbar, 5.45 m with the ramp down | as above. Edit `SIZE` in `tools/popup-models/sauna-black.mjs` |
| Plunge tub, oval | 1.83 x 0.61 x 0.61 m (640 L) | Tarter WT226 2 x 2 x 6 ft galvanised stock tank |
| Plunge tub, round | 1.83 m across, 0.61 m deep (1,475 L) | CountyLine 6 x 2 ft round galvanised stock tank |
| Decking platform | 3 x 3 m, 0.15 m high | 144 x 28 mm boards on 47 x 100 mm joists at 400 mm |
| Boardwalk | 2.4 x 1.2 m, 0.12 m high | same boards on three runners |
| Adirondack chair | 0.76 x 0.94 x 0.95 m | classic Adirondack proportions |
| Car, four shapes in turn | 4.28 x 1.79 x 1.45 m; 3.6 x 1.65 x 1.5 m; 4.69 x 1.83 x 1.46 m; 4.45 x 1.85 x 1.65 m | VW Golf Mk8; typical city car, estate and SUV |
| Van | 4.97 x 1.99 x 1.97 m | Ford Transit Custom L1H1 |
| Festoon | 10 m run, G45 bulbs at 0.5 m | standard festoon string |
| Jute rug | 2.3 x 1.6 m | standard 160 x 230 cm rug |
| Barrel sauna, small | 3 m long, 2.05 m across | typical 3 m barrel sauna; none chosen yet |
| Barrel sauna, 10 seats | 5.0 m long, 2.4 m across | typical large barrel sauna with a porch; none chosen yet |
| Hot tub, shower, fire pit, picnic table, planter | 2.2 x 2.2 m; 1 x 1 m; 1.05 m across; 1.8 x 1.5 m; 1.2 x 0.5 m | typical garden products; none chosen yet |
| Basic desk | 1.5 x 0.66 m, 0.78 m high | typical desk |
| Check-in desk | 1.6 x 0.7 m, counter 1.04 m high | typical reception counter |
| Coffee truck | 4.9 x 2.0 x 2.6 m, about 1 m more on the hatch side | typical small step-van. The name Heron & Bean is invented |
| Taco trailer | 4.4 m with drawbar x 2.1 m x 2.5 m, about 1 m more on the hatch side | typical street-food trailer. The name Taco Otter is invented |
| Parasol, café set, menu board, bin | 3 m; 2 m; 0.6 x 0.6 m; 0.6 x 0.6 m | typical outdoor café kit |
| Bike rack | 3 Sheffield stands, 0.75 m high x 1.0 m, at 1.0 m centres (6 bikes) | UK standard Sheffield stand, 48 mm galvanised tube |
| Bicycle | 1.75 m long, 1.0 m high | typical 700c hybrid |

**People** (`person_*.glb`, built by `tools/popup-models/people.mjs`): twelve invented adults, not based on real people.
The body, face, trousers, shoes and hair start from the [MakeHuman](https://static.makehumancommunity.org/) character data, released as
CC0, taken from the npm package `ara3d-data` 1.4.0; some hair is by Elvaerwyn from the MakeHuman community packs, also CC0.
No credit is required; it is given with thanks. Coats, robes, hats, scarves, mugs and poses are original work.

The photoreal models share a few small textures in `models/popup/tex/`: a generated cloth weave, and wood and metal made by
`tools/popup-models/make-tex.py` from two Poly Haven scans, both CC0:
[Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) and [Green Metal Rust](https://polyhaven.com/a/green_metal_rust).

## Existing site (`models/site/`)

What stands on the site today (December 2026), drawn in every phase. Its trees and undergrowth are under "Photoreal look" below.

| Model | Source | Licence |
|---|---|---|
| `boulder_01` | [Boulder 01](https://polyhaven.com/a/boulder_01), Poly Haven | CC0 |
| `rock_07` | [Rock 07](https://polyhaven.com/a/rock_07), Poly Haven (scaled up to boulder size) | CC0 |
| `gate_portway`, `chainlink_fence`, `floodlight_post`, `info_board`, `timber_pile`, `mural_wall` | Generated for this project by `tools/site-dressing/make-props.mjs` | Original work |
| `container` | Generated for this project by `tools/site-dressing/make-container.mjs`, with the graffiti from Harry's own photo of 22 Dec 2026 | Original work |
| `stairs` | Generated for this project by `tools/site-dressing/make-stairs.mjs`, from Harry's photos and Environment Agency LiDAR | Original work |
| `realism/mural-north.webp`, `realism/mural-west.webp` (the Vision's wildlife mural) | Drawn for this project by `tools/mural`, over Harry's photos of the shed | Original work; a proposal, not agreed with Avon Wildlife Trust |

Poly Haven models are CC0, so no credit is required; it is given here with thanks. They were cut down for phones
(1k glTF, simplified with meshoptimizer, 512 px WebP textures, meshopt compression) by `tools/site-dressing/polyhaven.mjs`.

Where things are placed (`models/site/layout.json`):

- **Portway gate** (`tools/site-dressing/place-gate.py`): the parking entrance, modelled from Harry's photos: a green
  weldmesh double gate on dark timber posts, four galvanised drop bollards, the curved steel track in the tarmac, the
  black side gate in the chain-link fence and the row of boulders beside it. It sits on the Portway's east verge west of
  the shed (about x -67, z 7). The parking strip and north pad are about 3 m below the road behind a bank (EA LiDAR),
  and the gate is level with the road in the photos, which only fits there. The photo down the old track from the shed
  yard also sees the lorry parked outside the gate.
- **Other props:** the lamp post at the end of the painted hoarding along the parking strip; timber stacks along the shed's
  north wall; the info board by the veranda. Positions are estimates to within a few metres.

No Google imagery was used for any position.

## Photoreal look (`models/realism/`)

| File | Source | Licence |
|---|---|---|
| `ground-a.png`, `ground-b.png`, `planting.json` | Environment Agency LiDAR point clouds, tile ST57ne, 2021 and 2024. Contains Environment Agency information © Environment Agency and database right | Open Government Licence v3.0 |
| `thicket.webp` | Layered by `tools/realism/make-thicket.py` from `trees.webp` and `plants.webp`, so the same sources | As those files |
| `ground-col.webp`, `ground-nrm.webp` | Poly Haven: asphalt_04, asphalt_02, leafy_grass, concrete_moss, forest_leaves_03, gravel_floor (regraded to the site photos) | CC0 |
| `plants.webp` | Drawn in code by `tools/realism/make-plants.py`; bramble leaves from Poly Haven nettle_plant | CC0 |
| `trees.webp` | Grown in code by `tools/realism/make-plants.py` | Original work |
| `young.webp`, `claim.png` | Young trees grown in code by `tools/realism/make-young-trees.py`; the map of ground that is already taken comes from the LiDAR above and Harry's photo of December 2026 | Original work; the map as `ground-a.png` |
| `ground-col-s.webp` and the others ending in `-s` | Half-size copies made by `tools/realism/make-small.py` | As the picture they are made from |
| `shed-north.webp`, `shed-west.webp` | Harry's own site photos, December 2026, flattened by `tools/realism/make-shed-walls.py` | Harry's own |

The woodland outside the boundary, shown when the 3D map is off, is only suggested and is not surveyed.

## Indoor models (tools/popup-models/interior.mjs)

Pallet sofa, easy chair, floor cushions, floor lamp, lanterns, tea table, robe rail, crate shelves, pot plants, welcome chalkboard, kilim and
wool rugs, bunting, boot bench, blanket basket, mirror, banquette, long table, stool, tea bar, bookcase, pendant lamp, hanging plant, cubbies
and botanical prints. All modelled for this project at typical sizes (EUR pallet 1.2 x 0.8 x 0.144 m); no product is chosen. The rug
patterns, chalkboard wording and prints are drawn by `mktex-interior.py`: no outside images. Sizes are in `models/popup/manifest.js`.
