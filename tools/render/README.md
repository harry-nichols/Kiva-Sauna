# Photoreal stills

Renders the Pop-up (`phase1`), Growth (`growth`) and the Vision (`phase2`) from fixed viewpoints with Blender's Cycles. It needs no graphics card:
four processor cores take about 10 minutes for a 2400 px picture. Everything here is free.

The layout, shed, saunas, furniture and people come from the website's own scene. The trees, bramble, grass, leaves and
woodchip are built in `plants.py` and stand at their surveyed places. Sky and ground textures are CC0, from Poly Haven.
Nothing comes from Google's 3D map.

## Run it

Pick a work folder outside the repo, say `~/stills`, then:

1. `python -m venv v && v/bin/pip install bpy==5.2.6 pillow` (Python 3.13)
2. `python fetch.py ~/stills` downloads the sky and ground textures (about 120 MB)
3. `MODULES=<node_modules> node export.cjs ../.. ~/stills/exp/phase1 phase1`, and again for `growth` and `phase2`. Repeat after a layout change. The folder holds playwright, three and 3d-tiles-renderer
4. Optional: `v/bin/python board_photo.py <photo 9b606372> ~/stills/board.png` puts the real information board in the picture
5. `v/bin/python render.py --work ~/stills --phase phase1 --view veranda --width 800 --samples 12 --out test.png` for a quick look,
   then `--width 2400 --samples 40` for the finished one (72 looks the same and takes much longer)

6. `v/bin/python finish.py out.png out.jpg` adds a light camera finish

`--blend scene.blend` also saves the scene, to open in Blender. When the ground plan changes, delete `mask-*.png` in the work folder.

## The gallery's helper

`worker.py` makes the pictures Harry asks for on the site, and nobody else's. To run it on a Mac with an Apple chip:

1. In the Google Cloud console, project `kiva-sauna`: **IAM > Service accounts > Create**, with the one role **Cloud Datastore User**, then **Keys > Add key > JSON**. The helper needs nothing more. A key from the Firebase console works too, but it opens the whole project. Keep either on the Mac and out of this repo.
2. `curl -fsSLO https://raw.githubusercontent.com/harry-nichols/Sama-Sauna/main/tools/render/setup-mac.sh && KIVA_OWNER=<user ID> bash setup-mac.sh ~/Downloads/<key file>.json`, with Harry's **User UID** from **Authentication > Users** in the Firebase console. The key file is moved out of Downloads.

It then starts by itself at login and uses the live site's newest models and layouts. Its own scripts are a copy in `~/KivaRenders/helper`, which changes only when the script is fetched and run again, as plain `bash setup-mac.sh`. It wakes nothing: a sleeping Mac makes its pictures when it is opened again.
A finished picture waits in `~/KivaRenders/work/done` until it is in the gallery, so a lost connection costs nothing.
`~/KivaRenders/helper.log` says what it is doing, `~/KivaRenders/work/last.log` holds Blender's own words, and `bash setup-mac.sh stop` ends it.
On another computer, install `requirements.txt` and the npm packages named in the script, run `fetch.py`, then `worker.py --site <copy of the repo> --work <folder> --key <key file> --owner <user ID>`.

A request (`ask` in `gallery/gallery.js`, checked by `check()` in `worker.py`) is the camera in site metres, its field of view, the picture's shape, the hour and the
layout. `render.py --request` uses it in place of `views.json`, with the sun where `daylight.js` puts it. The sky photo is always the same afternoon one, dimmed and tinted.

## Change it

- `views.json`: camera spots, in the shed's own metres
- `render.py`: light (sun, sky, lamps), planting density and how the website's materials are adjusted
- `nodes.py`: ground, timber, fire, smoke and plant colours
- `ground.py`: heights and ground types, read from `terrain.json`, `models/realism/ground-*.png` and the woodchip outlines that `export.cjs` takes from the page

## Swapping in the real place

After the 3D scan: a scanned shed or ground mesh in site metres (x east, z south) can replace `load('shed')` or the `ground` mesh
in `render.py`. A wide photo can stand behind the site in place of the far trees (`far` in `render.py`).

What is suggested, not surveyed: the wooded hills beyond the survey, the thin stems between the surveyed trees, and the exact
shape of every plant. Plants within a few metres of the camera are left out so the view is clear.
