// The stops of the two guided tours, in the order they are visited. tour.js flies them.
//
// To add a stop, add a line. A stop whose objects aren't in the layout is skipped, so it is safe to list things that may come and go.
//   label   the pill on the thing itself. title and text: what fades in below. The stop lasts long enough to read them.
//   at      what the label points to: {kinds: ['firepit'], up: 1} follows those objects wherever they are moved (one: true for only the first,
//           one: 2 for the third); {x, z, up} is a spot in site metres; {shed: [x, y, z]} is metres from the middle of the shed (x towards
//           the toilet end, y above the floor, z towards the veranda).
//   look    what the camera faces, if not the same spot (lookUp raises or lowers it, lookTo turns the view during the hover)
//   cam     the hover. {deg, dist, up, sweep} orbits: deg is the compass bearing the camera looks from (0 north, 90 east), dist and up
//           are metres, sweep is degrees travelled; distTo and upTo pull out or rise. {from, to} drifts between two spots instead,
//           which suits indoors. fov widens the view.
//   via     spots the glide passes on the way there, to go round walls and through doors: [x, metres above the ground, z] or {shed: […]}
//   gaze    'target' keeps the stop in view all the way instead of looking where the camera is going
const S = (x, y, z) => ({shed: [x, y, z]});

// The way in, up over the bank beside the steps, then round to the veranda and in by the open doors
const OVER = [[-25.5, 7.5, -16.5]];
const FRONT = [[-12.5, 2.6, 1.5], S(-6.6, 1.9, 8), S(-4.7, 1.55, 6.2)];
// In the Vision the willow wall wraps round that corner, so the way in is along under the veranda
const UNDER = [[-9.6, 2.2, .8], S(-8.4, 2, 5.3), S(-6.4, 1.95, 5.3), S(-4.3, 1.7, 3.5)];

export const TOURS = {
  phase1: {name: 'Pop-up', blurb: 'From the car park to the fire, as a guest would find it.', stops: [
    {key: 'parking', label: 'Parking', title: 'Arrive', at: {x: -42.7, z: -33, up: 1.7}, cam: {deg: 136, dist: 15, up: 3.4, sweep: 24},
      text: 'Guests drive in by the Portway gate and park on the old tarmac. From here the site is a short walk, tucked behind the trees.'},
    {key: 'stairs', label: 'Steps to the yard', title: 'Up the steps', at: {x: -18.6, z: -15.5, up: 1.2}, look: {x: -18.4, z: -18, up: 1}, cam: {deg: 292, dist: 10.5, up: 3.4, sweep: 18}, via: [[-31, 5, -24]],
      text: 'Steps with a green handrail climb from the car park, past the green shipping container, to the yard at the top.'},
    {key: 'shed', label: 'The timber shed', title: 'Behind the trees', at: S(0, 3.6, 0), cam: {deg: 286, dist: 24, distTo: 20, up: 8, upTo: 6.5, sweep: 20}, via: OVER,
      text: 'Avon Wildlife Trust’s timber shed sits in a quiet yard at Bennett’s Patch. The pop-up leaves the building as it is, with plain canvas hung over the graffiti, and everything can be taken away again.'},
    {key: 'bikes', label: 'Bike rack', title: 'Or come by bike', at: {kinds: ['bikerack'], up: .9}, cam: {deg: 262, dist: 6.5, up: 2, sweep: 34}, gaze: 'target',
      text: 'There is a rack beside the shed. The woodchip path from the Portway gate comes out here too, for anyone on foot.'},
    {key: 'checkin', label: 'Check-in', title: 'Check in', at: {kinds: ['basic_desk', 'checkin_desk', 'person_host'], up: 1.15}, look: S(-2.9, 1.05, -1.5), cam: {from: S(-.5, 1.7, 1.6), to: S(-1, 1.6, 1), fov: 60}, via: FRONT,
      text: 'Walk straight in through the big metal doors. A host just inside finds your booking and shows you round.'},
    {key: 'changing', label: 'Changing areas', title: 'Get changed', at: {kinds: ['changing_area', 'changing_canvas'], up: 1.9}, look: S(-6, 1.1, .1), cam: {from: S(-1.5, 1.6, 1.2), to: S(-2.2, 1.55, 1.6), fov: 64},
      text: 'Two screened changing areas on the left as you come in, inside and out of the wind. Swimwear on, then out to the heat.'},
    {key: 'tea', label: 'Tea and water', title: 'Tea on the go', at: {kinds: ['tea_table', 'tea_bar'], up: 1.3}, look: S(2.9, .95, -.1), cam: {from: S(-1, 1.65, .4), to: S(.1, 1.55, .1), fov: 64},
      text: 'Hot tea and drinking water are out all session. Come in and sit down whenever you want a break from the heat.'},
    {key: 'veranda', label: 'Veranda', title: 'Under the veranda', at: S(-3.6, .9, 5.1), look: S(-2.6, 1, 4.6), cam: {from: S(-.5, 2, 7.2), to: S(-1.2, 1.9, 7.5)}, via: [S(-2.4, 1.55, 1.2), S(-1.7, 1.6, 4)],
      text: 'A dry place to rest whatever the weather. The old concrete floor stays bare, and small warm bulbs wind round the timber posts and rail like Christmas lights.'},
    {key: 'shower', label: 'Bucket shower', title: 'Pull the cord', at: {kinds: ['bucket_shower'], up: 2.7}, lookUp: -1.3, cam: {from: S(1.3, 2.5, 13), to: S(.7, 2.4, 13.6), fov: 60}, via: [S(1.4, 2.4, 7.6), S(1.4, 2.5, 10.6)], gaze: 'target',
      text: 'A wooden bucket on two posts, on the bank beyond the fire where the water drains away. Pull the cord and it tips cold water over you, then fills up again.'},
    {key: 'black', label: 'Black sauna · seats 5', title: 'The small sauna', at: {kinds: ['sauna_black'], up: 2.7}, lookUp: -1.4, cam: {from: S(-.6, 2.3, 7.4), to: S(-1.1, 2.4, 8), fov: 60}, via: [S(3.6, 2.6, 6.6)], gaze: 'target',
      text: 'A hired, wood-fired sauna on wheels, with its door to the paved path and the fire. It seats five, so it suits a group of friends.'},
    {key: 'blue', label: 'Blue sauna · seats 10', title: 'The big sauna', at: {kinds: ['sauna_blue'], up: 2.7}, lookUp: -1.4, cam: {from: S(-1.3, 2.5, 11), to: S(-1.2, 2.5, 12), fov: 60}, gaze: 'target',
      text: 'Its bigger partner seats ten, and the firewood comes with the hire. Together they hold 15 guests a session.'},
    {key: 'plunge', label: 'Cold plunge', title: 'Then the cold', at: {kinds: ['plunge', 'plunge_round'], one: true, up: .8}, look: S(3.2, .6, 4.7), cam: {from: S(3.2, 2.1, 6.7), to: S(2.3, 1.9, 6.5), fov: 64}, gaze: 'target',
      text: 'Two metal tubs of cold water under the veranda. Step out of the heat, take a breath, and get in.'},
    {key: 'fire', label: 'Fire pit', title: 'Warm up again', at: {kinds: ['firepit'], up: .5}, cam: {deg: 160, dist: 5.2, up: 2.4, sweep: 50}, gaze: 'target',
      text: 'Log seats round an open fire, between the saunas and the shed. This is where people stay and talk.'},
    {key: 'end', label: 'SAMA pop-up', title: 'That’s the pop-up', at: S(1, 3.8, 1), cam: {deg: 205, dist: 27, distTo: 38, up: 14, upTo: 24, sweep: 55}, gaze: 'target',
      text: 'A small, light set-up that raises money for the Trust and brings new people to one of its reserves.'}
  ]},
  phase2: {name: 'Vision', blurb: 'The bigger idea: a wild, warm place for 30 guests.', stops: [
    {key: 'parking', label: 'Parking', title: 'Arrive', at: {x: -41, z: -31, up: 1.7}, cam: {deg: 148, dist: 14.5, up: 6.2, sweep: 20},
      text: 'One group is leaving as the next arrives. There is room for 30 cars on the old tarmac, so nothing new needs paving.'},
    {key: 'loo', label: 'Composting toilets', title: 'No drains needed', at: {kinds: ['compost_loo'], up: 2.9}, lookUp: -1.6, cam: {deg: 318, dist: 8, up: 2.6, sweep: 18}, gaze: 'target',
      text: 'A pair of composting toilets at the edge of the car park, well away from the newt pond. There is no sewer to dig and almost no water used.'},
    {key: 'stairs', label: 'Steps to the yard', title: 'Up the steps', at: {x: -18.6, z: -15.5, up: 1.2}, look: {x: -18.4, z: -18, up: 1}, cam: {deg: 292, dist: 10.5, up: 3.4, sweep: 18}, via: [[-32.5, 5, -21.5]],
      text: 'Steps with a green handrail climb from the car park, past the green shipping container, to the yard at the top.'},
    {key: 'mural', label: 'Wildlife mural', title: 'The wildlife wall', at: {...S(-1, 2.5, -2.85), on: 'mural'}, look: S(.4, 1.4, -2.8), cam: {from: S(-7.4, 2.3, -5.6), to: S(-4.8, 2.2, -6.2)}, via: [[-23.5, 7, -15.5], [-17, 6, -9.5]],
      text: 'Painted over today’s graffiti: badgers, bats, deer and slow worms, running from night at one end to day at the other. It is an idea for the Trust to shape.'},
    {key: 'food', label: 'Coffee and tacos', title: 'Eat outside', at: {kinds: ['eco_stall_taco'], up: 2.9}, lookUp: -1.6, cam: {from: S(-9, 2.5, -5.2), to: S(-6.4, 2.3, -4.2)}, gaze: 'target',
      text: 'One timber stand with a turf roof does both: coffee from one hatch, tacos from the other. The picnic tables are right in front. You don’t need a sauna booking to stop for a coffee.'},
    {key: 'plants', label: 'Wildflower stall', title: 'Take some wild home', at: {kinds: ['plant_stall'], up: 2.2}, look: S(.6, 1.1, -11), cam: {from: S(-2, 2.2, -5.6), to: S(-1.3, 2, -7), fov: 62}, gaze: 'target',
      text: 'Pots of native wildflowers for sale, grown by volunteers. Their tool store and workbench stand next to it, at the quiet end of the yard.'},
    {key: 'snug', label: 'The Snug', title: 'The Snug', at: {kinds: ['snug'], up: 3.2}, lookUp: -1.7, cam: {deg: 105, dist: 7.6, distTo: 5.4, up: .5, sweep: 24}, gaze: 'target',
      text: 'A small warm cabin with a wood stove, blankets and a built-in bench, for the days when the weather wins.'},
    {key: 'willow', label: 'Willow wall', title: 'Quieter, and wilder', at: {kinds: ['earthcurve'], one: 7, up: 2.1}, lookUp: -.8, cam: {from: {x: -11.2, z: -3, up: 2}, to: {x: -12, z: -2.6, up: 1.9}}, gaze: 'target',
      text: 'Two rows of woven willow packed with soil, all gathered on the site, 64 metres in all, round to the meadow side. It takes the edge off the Portway’s traffic noise and gives wildlife somewhere to live.'},
    {key: 'wild', label: 'Bug hotel and slow worm bank', title: 'Built by the neighbours', at: {kinds: ['bug_hotel'], up: 1.9}, look: S(-11.6, .7, -.4), cam: {from: S(-9.5, 2, 2.7), to: S(-9.9, 1.8, 2.2), fov: 62}, gaze: 'target',
      text: 'A bug hotel with tiles painted by a class, a sunny bank for slow worms, and a map of the reserve with today’s sightings. School and volunteer days would build all of it.'},
    {key: 'checkin', label: 'Check-in', title: 'Check in', at: {kinds: ['checkin_desk'], up: 1.15}, look: S(-2.9, 1.05, -1.5), cam: {from: S(-.5, 1.7, 1.6), to: S(-1, 1.6, 1), fov: 60}, via: UNDER,
      text: 'The shed’s doors stand open and a host meets you at the desk. The concrete is now a warm boarded floor.'},
    {key: 'changing', label: 'Changing areas', title: 'Get changed', at: {kinds: ['changing_area', 'changing_canvas'], up: 1.9}, look: S(-6, 1.1, .1), cam: {from: S(-1.5, 1.6, 1.2), to: S(-2.2, 1.55, 1.6), fov: 64},
      text: 'Curtained changing areas inside, with more booths out by the Snug. Lockers, robes and towels are across the room.'},
    {key: 'table', label: 'Long table', title: 'A room to stay in', at: {kinds: ['long_table'], up: .95}, look: S(2.8, .9, -1), cam: {from: S(-1, 1.7, .6), to: S(.2, 1.6, .5), fov: 64},
      text: 'A long table with a built-in bench, armchairs and a shelf of books and games. Somewhere to share food, hold a talk or meet the neighbours.'},
    {key: 'tea', label: 'Tea bar', title: 'Tea bar', at: {kinds: ['tea_bar', 'tea_table'], up: 1.35}, look: S(3.4, 1, 1.4), cam: {from: S(.3, 1.6, -.2), to: S(.9, 1.55, 0), fov: 62}, gaze: 'target',
      text: 'Pull up a stool. Tea and water are on hand all day, under woven lamps and hanging plants.'},
    {key: 'veranda', label: 'Veranda', title: 'Under the veranda', at: S(-3.6, .9, 5.1), look: S(-2.6, 1, 4.6), cam: {from: S(-.5, 2, 7.2), to: S(-1.2, 1.9, 7.5)}, via: [S(-1.2, 1.55, .8), S(-1.7, 1.6, 4)],
      text: 'The dry side of the shed: rugs, low tables and lights overhead, looking out over the garden.'},
    {key: 'discovery', label: 'Discovery wall', title: 'Meet the wild neighbours', at: {kinds: ['discovery_wall'], up: 2.2}, look: S(4.5, 1.45, 2.9), cam: {from: S(3.7, 1.8, 6.0), to: S(4.3, 1.7, 5.5), fov: 60}, gaze: 'target',
      text: 'Other nature reserves to visit, what is in season and how to join in. A small screen shows the camera in the nest box.'},
    {key: 'barrels', label: 'Barrel saunas · seat 10 each', title: 'Three barrel saunas', at: {kinds: ['barrel_sauna'], one: true, up: 2.8}, look: {kinds: ['barrel_sauna'], up: 1.2}, cam: {from: S(-1.6, 4.6, 24.5), to: S(-1.4, 3.8, 22.8), fov: 64}, gaze: 'target', via: [S(2.2, 2.2, 7.4), S(1, 2.8, 11), S(.4, 3.6, 18)],
      text: 'Three wood-fired barrels side by side, with their doors to the path. Each seats ten, so 30 people can be in the heat at once.'},
    {key: 'hottub', label: 'Wood-fired hot tub · 5', title: 'A slower soak', at: {kinds: ['hottub_wood'], up: 1.2}, cam: {from: S(.8, 2.4, 9), to: S(2, 2.2, 8.6)}, gaze: 'target',
      text: 'A wooden tub for five, heated by its own fire, a few steps from the cold plunges.'},
    {key: 'reserve', label: 'Towards Old Sneed Park', title: 'The view to the reserve', at: {x: 110, z: 2, up: 8}, look: {x: 70, z: 2, up: 8}, cam: {from: S(1.4, 5.6, 14), to: S(2.8, 7, 11.5)},
      text: 'Meadow, sedges, dogwood and hazel grow right up to the saunas, and the trees open towards the wooded slopes of the next reserve.'},
    {key: 'plunge', label: 'Cold plunge', title: 'Then the cold', at: {kinds: ['plunge', 'plunge_round'], up: .8}, cam: {from: S(2.3, 1.9, 8.2), to: S(.8, 1.8, 7.6)}, gaze: 'target',
      text: 'Three metal tubs under the veranda. Out of the heat, take a breath, and in you go.'},
    {key: 'showers', label: 'Showers', title: 'Bucket, cold or hot', at: {kinds: ['bucket_shower'], up: 2.9}, lookUp: -1.6, cam: {from: S(1.6, 2.6, 13), to: S(1.2, 2.4, 13.6), fov: 66}, gaze: 'target',
      text: 'Three ways to rinse off, straight across the path from the saunas: pull the cord on the pop-up’s bucket, stand under the cold shower, or take the hot one.'},
    {key: 'fire', label: 'Fire pit', title: 'Warm up again', at: {kinds: ['firepit'], up: .5}, cam: {from: S(1.5, 2.5, 11.4), to: S(-.2, 2.3, 12.5)}, gaze: 'target',
      text: 'Everyone ends up here: log seats from other reserves round an open fire, in the middle of it all.'},
    {key: 'end', label: 'SAMA at Bennett’s Patch', title: 'That’s the Vision', at: S(1, 3.8, 1), cam: {deg: 205, dist: 30, distTo: 44, up: 15, upTo: 28, sweep: 55}, gaze: 'target',
      text: 'A community place to get warm, eat and look around, that earns money for the Trust and leaves the site wilder than it found it.'}
  ]}
};

// Growth stands between the two, so stops it shares are borrowed from them, with the words that differ written over
const from = (phase, key, change = {}) => ({...TOURS[phase].stops.find(s => s.key === key), ...change});
TOURS.growth = {name: 'Growth', blurb: 'What a summer of volunteer days could build by October 2027.', stops: [
  from('phase1', 'parking', {text: 'The same old tarmac and the same short walk. What has changed since the pop-up is at the top of the steps.'}),
  {key: 'steps', label: 'Steps to the yard', title: 'Up to the yard', at: {x: -20.4, z: -16.6, up: 1}, look: {x: -18.4, z: -15.5, up: 1}, cam: {deg: 292, dist: 10.5, up: 3.4, sweep: 18}, via: [[-31, 5, -24]],
    text: 'The steps from the car park are the ones that are there today.'},
  from('phase2', 'mural', {title: 'The first big change', text: 'Volunteers have painted a wildlife mural over the graffiti: badgers, bats, deer and slow worms. The design is an idea for the Trust to shape.'}),
  from('phase2', 'food', {label: 'Tea table', title: 'Stop for a tea', at: {kinds: ['tea_table'], up: 1.6}, text: 'A trestle table, an urn and a second-hand parasol, with two home-made picnic tables. You don’t need a sauna booking to stop here.'}),
  {key: 'willow', label: 'Willow wall', title: 'The start of the willow wall', at: {kinds: ['earthcurve'], one: 3, up: 2.1}, lookUp: -.7, cam: {from: {x: -11.2, z: -5.4, up: 2}, to: {x: -11.8, z: -4, up: 1.9}}, gaze: 'target',
    text: 'The first 12 metres of the Vision’s wall, standing where it will stay. Volunteers wove both sides from willow and hazel cut on the site, then packed the site’s own soil between them. It takes a little off the road noise at the picnic tables, and more as the wall grows.'},
  from('phase2', 'plants', {text: 'A wildflower stall and the volunteers’ tool store, both built from pallets and old boards over the summer.'}),
  from('phase1', 'bikes'),
  from('phase1', 'checkin', {text: 'Walk in through the big metal doors, as at the pop-up. A paid host is there for every session.'}),
  from('phase1', 'changing'),
  {key: 'corner', label: 'Books and armchairs', title: 'Things people gave', at: {kinds: ['crate_shelf'], up: 1.5}, look: S(-.3, .8, -1.6), cam: {from: S(-2.2, 1.65, 1.5), to: S(-1.4, 1.6, 1.2), fov: 62}, gaze: 'target',
    text: 'Armchairs, a rug and shelves made from old crates. The concrete floor and the old lights stay as they are for now.'},
  from('phase1', 'veranda', {text: 'A sofa made from pallets, two garden chairs and the pop-up’s string of lights. It is dry out here whatever the weather.'}),
  from('phase2', 'discovery', {text: 'Other nature reserves to visit, what is in season and how to join in, on a wall that volunteers built.'}),
  from('phase1', 'plunge', {text: 'Two second-hand metal tubs of cold water, now here to stay.'}),
  from('phase2', 'showers', {title: 'Bucket or shower', text: 'The pop-up’s bucket now has a screened cold shower beside it, made from old boards. They stand on the grass bank across the path from the saunas, over a bed of stones.'}),
  {key: 'ownsauna', label: 'Our blue sauna · seats 10', title: 'A sauna of our own', at: {kinds: ['sauna_blue'], up: 2.7}, lookUp: -1.4, cam: {from: S(-1.3, 2.5, 7.8), to: S(-1.2, 2.5, 8.8), fov: 60}, via: [S(2.4, 2.4, 7)], gaze: 'target',
    text: 'Over the summer, volunteers turned a second-hand horse box into this wood-fired sauna for ten. It is the biggest thing the site has paid for, and it is still on wheels.'},
  {key: 'visitors', label: 'Visiting saunas · seat 15', title: 'Weekend visitors', at: {kinds: ['sauna_black'], up: 2.7}, lookUp: -1.4, look: {kinds: ['sauna_black'], up: 1.2}, cam: {from: S(-1.4, 3.6, 23.6), to: S(-1.2, 3.2, 22.2), fov: 62}, gaze: 'target', via: [S(.6, 2.8, 11), S(.2, 3.4, 18)],
    text: 'At weekends, two more come and share their takings: this black one for five, and a second blue one for ten next to ours. They more than double the places without buying anything.'},
  from('phase1', 'fire', {cam: {from: S(1.0, 2.3, 6.9), to: S(-.6, 2.4, 6.4), fov: 62}, text: 'The same log seats round the same fire. It is still where people stay and talk.'}),
  from('phase1', 'end', {label: 'SAMA in October 2027', title: 'That’s Growth', text: 'Mostly borrowed, given or made by hand, all of it movable, and open most of the year. From here the Vision takes two or three more years.'})
]};
