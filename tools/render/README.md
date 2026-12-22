# Photoreal stills

Renders the Pop-up (`phase1`) and the Vision (`phase2`) from fixed viewpoints with Blender's Cycles. It needs no graphics card:
four processor cores take about 10 minutes for a 2400 px picture. Everything here is free.

The layout, shed, saunas, furniture and people come from the website's own scene. The trees, bramble, grass, leaves and
woodchip are built in `plants.py` and stand at their surveyed places. Sky and ground textures are CC0, from Poly Haven.
Nothing comes from Google's 3D map.

## Run it

Pick a work folder outside the repo, say `~/stills`, then:

1. `python -m venv v && v/bin/pip install bpy==5.2.6 pillow` (Python 3.13)
2. `python fetch.py ~/stills` downloads the sky and ground textures (about 120 MB)
3. `MODULES=<node_modules> node export.cjs ../.. ~/stills/exp/phase1 phase1`, and again for `phase2`. Repeat after a layout change
4. Optional: `v/bin/python board_photo.py <photo 9b606372> ~/stills/board.png` puts the real information board in the picture
5. `v/bin/python render.py --work ~/stills --phase phase1 --view veranda --width 800 --samples 12 --out test.png` for a quick look,
   then `--width 2400 --samples 40` for the finished one (72 looks the same and takes much longer)

6. `v/bin/python finish.py out.png out.jpg` adds a light camera finish

`--blend scene.blend` also saves the scene, to open in Blender. When the ground plan changes, delete `mask-*.png` in the work folder.

## Change it

- `views.json`: camera spots, in the shed's own metres
- `render.py`: light (sun, sky, lamps), planting density and how the website's materials are adjusted
- `nodes.py`: ground, timber, fire, smoke and plant colours
- `ground.py`: heights and ground types, read from `terrain.json`, `models/realism/ground-*.png` and the woodchip outlines in `index.html`

## Swapping in the real place

After the 3D scan: a scanned shed or ground mesh in site metres (x east, z south) can replace `load('shed')` or the `ground` mesh
in `render.py`. A wide photo can stand behind the site in place of the far trees (`far` in `render.py`).

What is suggested, not surveyed: the wooded hills beyond the survey, the thin stems between the surveyed trees, and the exact
shape of every plant. Plants within a few metres of the camera are left out so the view is clear.
