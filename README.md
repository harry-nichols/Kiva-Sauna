# SAMA x Avon Wildlife Trust: sauna site model

A lightweight 3D site planner for the pop-up sauna at the old Avon Wildlife Trust shed, Bennett's Patch, Bristol.

- Open `index.html` (served by GitHub Pages) on a phone or laptop.
- **Phase 0 Current state / Phase 1 Pop-up / Phase 2 Growth / Phase 3 Vision** switch between four layouts. Every visit opens on the Pop-up. Growth is low investment on purpose: one horse box sauna that volunteers convert, two more that visit at weekends, and things that are given, lent or built by volunteers. In the code they are `current`, `phase1`, `growth` and `phase2`: the Vision keeps its older key because saved layouts use it.
- **Add** places objects; tap one to move, rotate or scale it. Layouts save in the browser, or for everyone when Harry is signed in (`tools/cloud/README.md`); **Copy layout** exports all phases as text, with their labels and Features switches. `layouts.js` keeps what people changed apart from the site's own design, so a new design never undoes it.
- Round the site stand Google's Photorealistic 3D Tiles (Cesium ion asset 2275207, with the token in `config.js`), cut away inside the boundary, where everything is our own model. They are shown live and never stored in this repo, and their credit must stay in view.
- **In the code**, `index.html` is the page with its buttons, `scene.js` the 3D scene, `place.js` the place as it was measured (shed, boundary, road) and `design.js` the site's own layouts, which `tools/layout/make-layout.cjs` writes. Each panel and layer has a file or folder of its own. Nothing is built: the files here are the ones that run.

Data: terrain and trees from Environment Agency LiDAR Composite DTM/DSM 1 m (Open Government Licence). The shed shell is sized from the LiDAR.

The Portway, parking strip, yard slab and path are traced from the 2021 and 2024 EA LiDAR return intensity, which shows
tarmac, slab, grass and leaf litter much as a near-infrared photo would. There is no open EA aerial photo of this site.

## Photoreal look

`models/realism/realism.js` sets up tone mapping and soft shadows; builds the ground
material (tarmac, slab, moss, grass, leaf litter, puddles) from the LiDAR masks; puts Harry's flattened photos of the
real walls on the shed; and plants trees and scrub in full green leaf at their surveyed positions and heights. Phones (coarse pointers) get
half-size ground textures, cheaper shading and half the undergrowth, and any device that runs slowly drops its render
resolution a step. About 3.8 MB in all, 2.4 MB on phones. To rebuild the assets, see the note at the top of each script in `tools/realism/`,
in this order: `make-ground-masks.py`, `make-ground-textures.py`, `make-shed-walls.py`,
`make-plants.py`, `make-thicket.py`, `make-planting.py`, `../site-dressing/place-gate.py`, `make-toilet-end.py`, `../site-dressing/make-gate-path.py`, `make-edge-belt.py`, `make-young-trees.py`, `make-small.py`.
What the laser survey says about the ground is kept in `survey.png` beside them, so the point clouds (`read-lidar.py`) are only needed for a new survey and for `make-young-trees.py`.
`make-edge-belt.py` plants the belt of trees and scrub that hides the cut edge of the 3D map; run it again when the boundary changes.

### Existing trees and shrubs

`make-young-trees.py` plants the two stands of young trees south-west of the shed and writes `models/realism/claim.png`, a map of the ground that existing
trees and shrubs stand on. Where they are and how tall comes from the 2021 and 2024 EA LiDAR, plus three summers of growth. The front edge by the veranda, the
birches along it and the info board come from Harry's photo of December 2026. Single stems inside the stands are an even filling, not a count, and low scrub
is the least certain: much of it stood in September 2021 and was gone in April 2024.

`claim/claim.js` reads that map. It says in the selection panel when an object stands on 1 square metre or more of existing growth, and colours the ground
while something is dragged, or with **Existing trees and shrubs** in Layers. Planting that the design adds is never in it. `kivaClaim.list()` in the browser
console lists every clash in the phase being shown.

## Paths and the trailer route

Three ways are drawn on the ground, all traced from the EA LiDAR: the 1.5 m path from the veranda to the gate (`tools/site-dressing/make-gate-path.py`),
and the paved path and the wide grass track to the field (`PATH` and `TRACK` in `tools/realism/make-ground-masks.py`). Planting keeps off all three.

The hired trailer saunas would be towed in by the gate, the grass track, a loop in the field, then back up the paved path. That way in isn't drawn on
the model. Its line is `tools/route/route.json`, and `tools/route/check.py` drives a car and trailer along it and measures the gaps, slopes and turns
against the LiDAR. Vehicle sizes are typical, and a survey can't show how soft the ground is.

## The Vision's wildlife mural

In Growth and the Vision, a painted mural covers the graffiti on the shed's north side, with a strip of meadow along the Avon gable.
`showMural()` in `models/realism/realism.js` swaps it in, and its two images (about 290 KB) load the first time the Vision is shown.
The artwork is `tools/mural/art.mjs`. To change it, edit that, then run `node tools/mural/make-mural.mjs /tmp` and
`python3 tools/mural/paint.py /tmp`, and raise the `?v=` numbers on `realism.js`. It is a proposal that Avon Wildlife Trust has not agreed to.

## User guide

The first time someone opens the site, a guide opens before the map can be seen: three pages to click through (or swipe, or use the arrow keys) that say what the site is for.
Closing it is remembered in the browser. The authors page comes before it (see The authors). After that it is behind the question mark at the top right, or **User guide** in the menu on phones, and
adding `?guide` to the address opens it for anyone. It stays shut for automated browsers, so it doesn't get in the way of tests. The words are in `PAGES` at the top of `guide/guide.js`.
Keep it to three pages: the detail belongs in the list below, and the tours show people each spot.

**Everything you can do**, in the menu and on the guide's last page, is the full list: every feature with a picture, and a "Recently added" part (`guide/everything.js`).
It is separate from **Features**, which switches parts of the site on and off. The words are in `LIST` and `NEW` at the top. When something new goes live, add it to the top of `NEW`.

The pictures for both are taken from the site by `tools/guide/pictures.cjs`; run it again when a feature looks different. It never loads Google's 3D map, which must not be stored.

## Guided tours

**Tour** plays a guided tour of the Pop-up (about 4 minutes), Growth (6) or the Vision (7), from the car park in. The camera glides to each stop and
hovers while a label and a description fade in. Touching the picture pauses it to look around; the bar has back, pause, next and end, and so do the
arrow keys, Space and Escape. With reduced motion switched on it fades between still views instead.

The stops, their words and their camera moves are in `tour/stops.js`, with notes at the top on adding one. A stop is tied to a kind of object, so it follows
that object when a layout changes and is skipped when there isn't one. After moving things about, watch the tour once: the glides between stops
don't steer round new obstacles by themselves. `tour/tour.js` does the flying. Raise the `?v=` numbers when either changes.

## 360° photo spots

A ring painted on the ground (`spots/`) opens a realistic 360° picture from that spot. It is part of the scene, faint behind whatever stands in front of it, and says "360° view" only when pointed at, or from close by on a phone. While it is showing, the phase buttons switch between the phases' pictures without turning the view. "Back to 3D model", Escape, or any button that works on the model (Orbit, Layers, Add and so on) leads back.

- The pictures are Blender renders of the site's own design, so they never show a viewer's changes. The bar under the picture says so when there are some. Render them again after a layout change.
- Nothing is downloaded until a ring is pressed. The model stops drawing while a picture covers it.
- `python tools/spots/pack.py <spot> <folder of PNGs>` makes the web versions from `current.png`, `phase1.png`, `growth.png` and `phase2.png` (twice as wide as high, north in the middle, all from the same place). Then raise `PICS` in `spots/spots.js`.
- `phases` in `SPOTS` lists the phases whose picture may be seen. The ring shows only in those, and the other phase buttons lead back to the model. A picture goes in only once Harry has approved it.
- Another spot is one more line in `SPOTS`, with its own pictures.

## Joystick on phones

Where touch is the main way of pointing (phones and tablets), a joystick at the bottom left moves the view over the site, or walks in Walk view. A small push is slow, a full push is fast. Fingers on the picture then only turn (one finger) and zoom (two). Computers keep the mouse and keys and show no joystick.

`stick/stick.js` reads the thumb and stands the joystick clear of the dock and whatever is in `#bars`. `keyMove` in `scene.js` moves the camera with it, the same way as the arrow keys. It must stay outside `#view`: it keeps its own touches to itself, or the camera would take that finger for one on the picture.

## Time of day

The clock button in the bottom bar opens a slider from 05:00 to 22:00, with a play button that runs through the day. The
chosen time is kept in the browser. `models/realism/daylight.js` works out the sun's real position over the site for the
spring equinox (sunrise about 06:15, sunset about 18:20), and draws the sky, clouds, stars and haze to match. Around
sunset the festoon bulbs, sauna windows, fire pit and the car park's lamp come on. Bulbs close together share one real
light, and only the nearest 8 (4 on phones) light their surroundings, so night costs little more than day. To give a new
model lights, add it to `KIND` in that file; a GLB material named `glow` lights up by itself.

## Moving smoke and water

`effects/effects.js` draws the smoke from the flues, steam off the hot tub, the fire pit's flames and the ripples on the water. It all moves on the
graphics card from one clock, in one extra draw call. It fades out beyond 75 m and follows the detail level: half the puffs at 1, only fire and water at
2, still at 3. While it is in view it asks for up to 24 redraws a second, and stops after two minutes untouched. The switch is in Layers, and it starts
off for anyone whose device asks for less motion. The saunas' flue tops are in `models/popup/saunas.js` and the rest in `FX` at the top of the file; change them if a model's flue moves.

## Sound

The Sound button plays what the site would sound like from wherever the camera is: the Portway, birds (owls after dark), people, the fire, the saunas
and ambient music. Zooming in moves you closer, so the road and the site trade places. `sound/sound.js` works out each sound's level in dB at the camera.
The road uses the noise layer's map and walls, so the Road noise slider can be heard as it moves. The other levels are typical figures (`DB` at the top
of the file), not measurements. The seven loops are 5 minutes each, about 13.5 MB in all, and nothing downloads until the button is pressed.
`tools/sound/make-loops.py` builds them, `tools/sound/check.cjs` tests them, and sources and licences are in `sound/CREDITS.md`.

## Staying up to date

`fresh.js` reloads the page when the site has a newer version, both as it opens and when someone returns to a tab they left for more than a minute. Without it a browser may show a page up to 10 minutes old. It leaves anything in progress alone.

## What comes from other addresses

three.js, the 3D map's loader and Firebase come from jsDelivr and Google. Their addresses, versions and hashes are in the import map in `index.html`, and browsers refuse a file that doesn't match its hash.
After changing a version, run `node tools/check/outside.mjs`: it prints the new list. The policy at the top of `index.html` names every address the page may use, and the browser blocks the rest, so a new one has to go in there too. The fonts are in `fonts/`.

## Speed and slower devices
`models/realism/detail.js` decides how much is drawn, and when:

- **Only when needed.** The page redraws when the view or the scene changes, and about once a second at rest. Anything that animates must call `wake()` on each frame it moves, or `wake(ms)` to keep drawing for a while.
- **Shadows** are redrawn only when something that casts one, or the sun, changes. Moving effects should not cast shadows.
- **Copies** of the same part (cars, lamps, wall panels) are drawn together, and the shed's fixed parts are joined by material. The real objects are untouched, so picking and moving work as before. Mark a shed part `userData.solo` if it is switched on and off by itself.
- **Detail** runs from 0 (full) to 3 (lightest): picture sharpness, shadow size, how fine the 3D map is, and blur behind the panels. It drops a level when a device can't hold about 24 frames a second, and rises again if that passes. `onDetail(fn)` tells other code.
- **Small devices** (4 GB of memory or less, or 4 processor cores or fewer) start at level 2 with half-size plant pictures and the lighter people. Phones always get the smaller ground pictures. Run `tools/realism/make-small.py` after changing the ground, tree, plant or thicket pictures.

Add `?detail=0` to `?detail=3` to the address to try a level.

## Pop-up models

The Add library loads real-size GLB models from `models/popup/`: about 100 of them and 12 MB in all, meshopt-compressed for phones. Each is
fetched the first time one is placed, so a phase downloads only what stands in it.
Sizes and sources are in `models/CREDITS.md`, and the page reads each model's name and size from `models/popup/manifest.js`. What a model is based on (`spec`), which way it faces
and where its origin is (`facing`) are in its script in `tools/popup-models/` (`models.mjs` starts them all). To change a model, edit its script, then run
`npm run models` in `tools/`, or `npm run models -- barrel,sign` for some of them. `npm run people` makes the people and `npm run textures` the signs and prints.

What the layers need to know about a sauna (its door, flue, length when parked, and how much noise it blocks) is one line in `models/popup/saunas.js`, so add one for a new
sauna model. Every copy of a kind shares its shapes and pictures. `make(n)` gives the nth copy, and a kind that should vary says how many `versions` it has.

The Vision's entrance path (woodchip between logs, from the car park steps round the willow wall) is `ENTRY` in `tools/layout/make-layout.cjs`, which writes
its outline to `CHIP` and its logs to `LOGS` in `design.js`. The paths and patches added to every phase on 22 Dec 2026 are under "More woodchip across the site"
in the same script, which also prints each phase's square metres of woodchip and metres of logs for `finance/items.js` and `plan/packages.js`. The sign beside it is `wall_sign`; `tools/popup-models/make-signs.cjs` draws it and every other sign with the SAMA name from `logo.svg`.

## Transformation plan

The Transformation plan button (`plan/`) shows how the site gets from today to the Pop-up, to Growth and to the Vision: numbered projects in working order, with hours, materials, cost, who can do them and when.

- `packages.js` holds the projects, steps and key dates. `bar` is the start and end in months from January 2027. A `job` is tied to a row in `finance/items.js` by its key and takes its cost from there; a `task` is work with no cost row. `stage` (first, then, last) and `bar` set the order, and the check fails if a project is out of place. Only work that gets the site ready belongs here, not running it.
- `sums.js` adds it up from the same set-up list as Finances, and follows the switches in Features. `plan.js` is the panel.
- `permissions.js` holds what the law needs, what is only sensible and what can be skipped in each phase, each with its source, and the grants to try for. The plan panel shows the first, and Finances shows the grants. No grant is counted in the sums. Check fees and dates against the linked pages before relying on them.
- Every set-up row needs exactly one job in each phase that has it. The volunteers' person-days are written out in `permissions.js`, and the check says when they change. After changing either list, run `node tools/plan/check.mjs`.
- Hours are hands-on estimates, not quotes. What they were checked against is under “What is assumed” in the panel.

The Pop-up's string lights are wound along the path in `models/popup/string-lights.js`, which both the model and its glow after dark use.

## Inside the shed

**Look inside** (a switch in Layers) lifts the roof and front wall. The Pop-up and the Vision are furnished differently, from 25 indoor models built by
`tools/popup-models/interior.mjs` (textures: `mktex-interior.py`). They are in the Add list under "Indoors & cosy".

- **Pop-up**: the basics only, free or second hand and built by volunteers. Two canvas changing areas on batten frames, a plain desk to check in at and two
  plain benches. A low table and a trestle tea table in front of the kitchen can be switched on in Features. The cosier pieces are still in the Add list.
- **Vision**: settled and rustic. A boarded floor, a built-in banquette with a long oak table, a bookcase with two easy chairs, a tea bar with
  stools, cubbies and a robe bay, woven pendant lamps in place of the batten lights, hanging plants and botanical prints.

In the Vision the Snug cabin is furnished too: its doors stand open, its windows are clear, and Look inside lifts its roof (materials named `*.roof`, made by `asRoof` in `tools/popup-models/eco.mjs`, which also stamps the indoor pieces into the cabin). It has a wood stove on a slate hearth, which needs the Trust's and an insurer's agreement.

In the shed every flame is an LED candle or a lamp: nothing there burns. Positions are in `tools/layout/make-layout.cjs`, measured in from the walls
(`N`, `S`, `Wd`, `Ea`, `J`), so after the shed is measured, change `SHED`, `DOORWAY` and `TOILET` in `place.js` and run the script again.
Lamps named `glow_in` stay half lit by day; their real light at night comes from `KIND` in `models/realism/daylight.js`.

## Existing site scenery

Every phase shows the site as it is today. Trees and undergrowth come from `models/realism/` (above); `models/site/` (about 400 KB) adds the boulders, the Portway gate and its fence, the
car park's lamp post, the painted hoarding, timber stacks, the info board, the green shipping container and the steps to the car park.
Where they stand is in `layout.json` there. Move things by editing it, apart from the gate, its fence and the boulders beside it, which `tools/site-dressing/place-gate.py` places.
Sources are in `models/CREDITS.md`. `npm run scenery` in `tools/` rebuilds the models, and `npm run polyhaven` the boulders.

## Interface

The interface lives in `ui.css` (styles), `ui.js` (menus, and what moves on phones), `panels.js` (the panels beside the map) and `add.js` (the Add list). `scene.js` finds its buttons by id, so keep the ids when changing the markup.
A button whose script loads later starts out `disabled` and is switched on by that script.

Buttons are grouped by what they are for, and a new one goes in the group it belongs to (each needs only an icon and a `span`, no position of its own):

- `#menu`, behind the menu button: where the site is, the authors, everything you can do, signing in, saving, loading, adding labels, credits.
- `#plans`, beneath the phases: money and plans for the phase being shown (Finances). Give the button class `glass`.
- `#quick`, top right: showing the site off (Tour, Photo view, Gallery), and the user guide. On phones `ui.js` moves this group into the menu.
- `#build`, the left column: changing the layout (Add). On phones it stacks up from the bottom right corner. Its panels start at `--buildtop`.
- `#dock`, the bar at the bottom: moving about, Layers, time, sound, Reset. Anything drawn over the site is a switch in `#layers`.

Panels are made by `sidePanel()` in `panels.js`: Road noise, Wildlife, Finances and the plan on the right, Add and Features on the left. It opens one at a time on
each side, moves the focus in and out, and sets the class `<id>-open`, from which `ui.css` keeps everything else clear. A panel's own sheet only holds what is inside it.
A panel about one phase asks `mapPhase()` which one the map shows, and follows it on `kiva-change`, which is sent whenever the phase or a layout changes.

Questions, and the bar of a selected object or label, go in `#bars`, above the dock, where they stack. `tell()` says something there for a few seconds. What Escape closes is said with `onEscape()`, and which keys
move the camera with `forPicture()`, both in `panels.js`.

A phone is a screen up to 720 px wide, or up to 500 px high when it is on its side. Upright, the panels are sheets along the bottom. A panel and the bar of a selected
object share one place there, so opening one puts the other away. The same words are in `panels.js`, `ui.js` and the style sheets: change them together.

## The authors

**The authors**, in the menu, opens a short page on what this is, who is behind the project and why. It also opens by itself the first
time someone visits, once per browser, and closing it leads on to the user guide. It is all in `authors/`: the photo, names and words are the
constants at the top of `authors.js`. Raise its `?v=` in `index.html` after a change.

## Where the site is

**Where the site is**, in the menu, opens a large flat map of Bristol and around with the site marked, beside its names, postcode, coordinates and
distances. It is all in `where/`. The map is OpenFreeMap (free, no key, data © OpenStreetMap contributors), drawn by MapLibre, and nothing is downloaded
until it is opened. Its credits must stay on the map. The postcode is the one Avon Wildlife Trust gives for the reserve; the shed's and gate's
coordinates come from the model, so change them there and in `where.js` together.

## Road noise

**Road noise** (a switch in Layers) lays a heatmap of the Portway's noise over the ground and compares today with the
screens in the layout. Everything is in `noise/`:

- `defra-laeq16h.json`: starting levels, from Defra's strategic noise mapping, Round 4 (2022), road noise LAeq,16h,
  all roads, 10 m grid at 4 m height. Contains Defra data, Open Government Licence v3.0. It is modelled, not measured,
  and leaves out the railway.
- `portway.json`: the whole Portway, Hotwells to Avonmouth, as short lengths with their real position and height, and what soft
  ground and hills take off each one on the way to the site. Made by `tools/noise/make-route.py` from OpenStreetMap
  (© OpenStreetMap contributors, ODbL) and Environment Agency LiDAR (Open Government Licence v3.0).
- `model.js`: the reduction from screens, using the barrier curve from Calculation of Road Traffic Noise (1988), summed
  along the whole road. Treat it as good to about 3 dB. `node tools/noise/check.mjs` tests it, including against Defra's map.
  `node tools/noise/line.mjs` prints the drops and length of the Vision's wall, or of another phase's (`growth`) or a line you pass it.
- The Vision's willow wall is drawn as curves in `tools/layout/willow-wall.cjs`, which `tools/layout/make-layout.cjs` cuts into
  2 m pieces. Run it on its own for the length and the clear width of the way in.
- `road.js`: fetches the two files above once, for this panel and for the site sound.
- `screens.js`: the noise screens in the Add library. Any library item with a `screen` property counts as one.
- `noise.js`, `noise.css`: the heatmap, the panel and its small map of where the road sound comes from. The slider's options are in `STOPS`, in order of what the model says
  they take off at the veranda seating (`#noise` carries the unrounded figure in `data-db`), with rough cost, planning and
  wildlife notes. Everything on the slider is a preview until it is kept. If the layout has its own
  solid wall, the one being tried stands in for it, so the two are never both counted. It follows the same line where that is 40 m or longer. Trickling water only covers noise, so it has no
  `screen` and never changes the figures.

## Wildlife

**Wildlife** (a switch in Layers) shows two maps of the ground: how much each spot matters to wildlife, and where building should stop. It has
numbered key areas (the view moves aside until the open one's pin shows), checks whether the layout on screen stands on stop ground, and lists what the project could do for the reserve.
It rests on published surveys and sightings, but it is not an ecologist's survey. Everything is in `wildlife/`:

- `map.json`: scores and stop zones on a 2 m grid, and the outlines of the key areas, made by `tools/wildlife/make-map.py`. Its header
  says what each score rests on and lists the sources: Natural England's Priority Habitats Inventory and Environment Agency LiDAR
  (Open Government Licence v3.0), and one pond from OpenStreetMap (© OpenStreetMap contributors, ODbL).
- `wildlife.js`, `wildlife.css`: the maps, pins and panel. The words are in `AREAS` and `HELP`; `ev` says whether an area has records.
  Many of the sightings are CC BY-NC, so they are described and linked, never copied in here. A solid outline follows a published map; a
  dashed one is ours. With the 3D map on, the sheet outside the boundary is laid over the map's own surface.

The site is public. Never add badger setts, bat roosts, nests or the places of rare species.

## Finances

**Finances** (beneath the phases) opens a panel beside the map with the money raised for Avon Wildlife Trust and the Friends
of Old Sneed Park Nature Reserve, and whether the rest of the ticket covers the costs. The pop-up is a run of 1 to 6
weekends with sliders, open Saturday and Sunday with both saunas hired; Growth and the Vision are each a year on fixed assumptions (`GROWTH` and `VISION` in `model.js`, one set of sums in `normalYear()`).
Every hour of running and organising is paid, on the real Living Wage, in every phase: `staff()` in `model.js` works out the hours from the
sessions, `CREW` and `organising`, and the panel shows them by the hour. Anyone who joins a session unpaid is extra, so it never lowers the cost. Volunteers build and look after the site. Every part of the panel collapses (`PARTS` in `finance.js`). Everything is in `finance/`:

- `model.js`: the sums. `START` holds the pop-up's starting sliders and `VISION` the year's assumptions. `RATE` is the real Living Wage, `wage()` adds what an employer pays on top, and `staff()` adds up the hours; update them each April.
- `popupProfit()` and `yearProfit()` in `model.js` give the same profit and loss for every phase: sales without VAT, direct costs, contribution, overheads, operating profit, the charities’ ticket shares, what is left. Set-up is separate and counts only through its wear, except that the Pop-up breaks even once its run has paid for all of it. Put a new cost on the same line in every phase; the rule is written above `statement()`. The contribution doesn’t change with the number of weekends.
- `popupCash()` and `yearCash()` in `model.js` are the cashflow chart: the Pop-up by week from January 2027, the others by year. When things are paid for is an assumption, written above each one.
- `items.js`: what each phase costs to set up, item by item, following the layouts, and what the phase before has already paid for. The check fails when a layout changes, so the costs get looked at too. `setup()` gives the list with only what is switched on in Features, and a tenth of it all kept back for surprises. Finances, Features and the plan all use it, so they agree.
- Set-up costs are in three groups: free or donated, built by us, bought. They come from how each item is come by, its third column. Prices are what we would pay, so for donated things that is only collecting and finishing them.
- In Growth and the Vision the profit pays back the set-up first, then all goes to the Trust: `payback`, `trustAfter` and `year()` in `normalYear()`.
- `wear.js`: how long each thing in Growth and the Vision lasts and what its repairs cost, which gives the yearly wear and tear and the bill year by year. A new item there needs an entry here too.
- `words.js`: how every panel writes money: to the nearest £5, and from £1,000 up to the nearest £50. Use its `gbp()` for any price.
- `finance.js`, `finance.css`: the button and panel, with the sources in "What is assumed".

`node tools/finance/check.mjs` tests the sums and prints the results. The site is public, so don't put private quotes in here.

## Photo view

**Photo view** (at the top right, beside Tour) takes a clean 2048-pixel picture of the current view and writes a prompt that asks Google's Gemini app to
turn it into a realistic photo. On a computer both go on the clipboard for one paste; on a phone both go to the share sheet, with the prompt
copied as well. Where neither works, the picture is downloaded. A website can't fill in Gemini's box itself, and this needs no key, server or cost.
Everything is in `photo/`:

- `photo.js`: the picture, the prompt and the dialog. The prompt fits the phase, time of day, viewpoint, lens and shape, and counts only the
  objects that are easy to see. It also works with a second, real photo of the site as a reference for materials. `WORDS` holds how each kind of object is described; a kind that is missing uses its name in the Add library.
- `photo.css`: the button and dialog.

Google's terms do not allow its 3D map to be stored or read by a machine, so the map must never be in the picture. The `hide` list in the
`initPhoto` call in `scene.js` takes out the map, the curtain shaped from it, and the overlays. Add any new overlay, or anything made from the map, to it.
`node tools/photo/check.cjs <output folder> [desk|phone]` tests this with a pink stand-in for the map.
AI results are artist's impressions and should be labelled as such.

## Render gallery

In the Photo view box, **Make a realistic picture** sends the camera, layout and time of day to Blender, and the picture appears under
**Gallery** when it is made. Only Harry's own login (`login.js`) has any of this: up to 20 a day, 24 kept. Everyone else, signed in or not, gets Photo view with the Gemini steps only. The site hides it, the rules refuse it and the helper turns it down.

- `gallery/`: the button, the gallery and sending a request. A request is one document in Firestore, `renders/{id}`; the finished JPEG goes in `parts` under it, because Firebase's file storage needs a paid plan.
- `tools/cloud/firestore.rules`: who may do what, and the daily limit. Harry has to publish these by hand when they change.
- `tools/render/worker.py`: the helper. It runs on a computer of Harry's, looks for requests, renders and puts the pictures back. While it is off, requests wait. GitHub's own machines may not be used for this: their terms rule out running them as part of an app.
- `tools/render/setup-mac.sh`: sets the helper up on a Mac. Steps are in `tools/render/README.md`.
- Test: `tools/render/test.cjs`, from the button to the finished picture.

## Labels

Floating labels (`labels.js`) point at features of the site with a thin line and a dot. The built-in ones are the `features` list in `scene.js`: a label with `kinds` follows that kind of object and shows only in phases that have one, the rest are fixed to a spot. Add a line there to label something new. Each shows as a faint dot whose label fades in when the mouse is near, or when it is tapped on a phone. **Every label at once** in Layers keeps them all up for presenting. Inside the shed, only labels in the room or in view through the doorway show, and labels keep clear of the buttons. With all labels up, labels without room stay as dots.

The **Features** list (`features/`) shows everything added in a phase, by category, with switches. It is built from the layouts and `finance/items.js`; `PLACED` and `GROUPS` in `features/features.js` say which objects belong to which item. Things switched off leave the map and the Finances, but stay in the saved layout. `node tools/finance/check.mjs` fails when the list and the layouts disagree.

Visitors can add their own with **Add a label** in the menu, and tap any label to rename, move, raise, lower or delete it. Their changes are kept in the browser and included in Copy layout. The toilet door on the shed's east gable is set by `TOILET_DOOR` in `place.js`.

## Tools and checks

`tools/` holds the scripts that make the models, pictures, sounds and layouts, and the tests. The site itself needs none of them. Each says at the top what it does and how to run it.
They take their packages from `tools/`: `npm ci` there for the Node scripts, `pip install -r tools/requirements.txt` for the Python ones. The versions are fixed, so a rebuild gives the same files.
The scripts that open the site in a browser need [Playwright](https://playwright.dev) and its Chromium as well.
The Python scripts read the shed, the boundary and the road from `place.js` through `tools/page.py`.

- `node tools/check/run.mjs` runs the quick checks in a few seconds: the sums in Finances and the plan, the noise model, what is kept of saved layouts, clashes in the design, the `?v=` numbers, the hashes of outside files, and lint. GitHub runs it on every pull request.
- `node tools/layout/make-layout.cjs` makes `design.js`, the layouts of the Pop-up, Growth and the Vision, from the design in it, and lists what clashes. Clashes that somebody has looked at and accepted are in `accepted.json`; add new ones with `--accept`.
- `npm run test-saving` in `tools/` tests signing in and saving on Firebase's own emulator, never on the live project.
