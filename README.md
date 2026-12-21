# Kiva x Avon Wildlife Trust: sauna site model

A lightweight 3D site planner for the pop-up sauna at the old Avon Wildlife Trust shed, Bennett's Patch, Bristol.

- Open `index.html` (served by GitHub Pages) on a phone or laptop.
- **Current / Phase 1: Pop-up / Phase 2: Vision** switch between three layouts.
- **Add** places objects; tap one to move, rotate or scale it. Layouts save in the browser; **Copy layout** exports all phases as text.
- **3D map** shows Google Photorealistic 3D Tiles (via Cesium ion asset 2275207), cut to the site boundary. Paste your own Cesium ion token; it is kept only in your browser. The tiles are shown live and are never stored in this repo.

Data: terrain and trees from Environment Agency LiDAR Composite DTM/DSM 1 m (Open Government Licence). The shed shell is sized from the LiDAR.

Hard surfaces (Portway, hardstanding, yard track) are traced from the EA LiDAR hillshade.

## Pop-up models

The Add library loads real-size GLB models of the pop-up elements from `models/popup/` (about 500 KB in all,
meshopt-compressed for phones): horsebox sauna trailer, oval and round galvanised plunge tubs with steps, decking,
boardwalk, bench, Adirondack chair, low table, bean bag, jute rug, festoon lights (10 m run and 3 m canopy bay),
entrance sign, post sign, interpretation board, changing booths (single and row of 3), wood store, car and van.
Sizes and sources are in `models/CREDITS.md`; each model's footprint, facing and origin are in
`models/popup/manifest.js`. To change a model, edit `tools/popup-models/models.mjs`, then run
`npm install && npm run build` in that folder.

## Interface

The interface lives in `ui.css` (styles) and `ui.js` (library panel, search, menu). The 3D scene script in `index.html` finds its buttons by id, so keep the ids when changing the markup.
