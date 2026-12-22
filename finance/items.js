// What it costs to set each phase up, item by item. The quantities follow the layouts in index.html (DEFAULTS and CHIP);
// tools/finance/check.mjs fails when an object is added to or taken out of a layout without a look at this list.
// Each row: name, cost in pounds, how we get it, whether the cost starts from a listed price (false means a guess),
// and, in the Vision, what the Pop-up's kit would save, at what the Pop-up paid ({Pop-up key: pounds}, or 0). Volunteers do the building, so "Made" is materials only.
// Every row has a short key. The same kind of thing has the same key in both phases, and the Features list and plan/packages.js use these keys too.
const BUY = 'Bought', USED = 'Free or second hand', FREEBIE = 'Free from tree surgeons, paying towards delivery', MAKE = 'Made by volunteers', FIT = 'Qualified trades', PRO = 'Specialist advice', FEE = 'Paid to the council', GIVEN = 'Given by the Trust’s reserves', COMMUNITY = 'Built by schools and volunteers', PLANTS = 'Donated plants and free tree packs', LENT = 'Lent by a local farm or builder', SECOND = 'Bought second hand';
// How we assume each thing is come by, from that third column. The Finances, the Features list and the transformation plan all use these three groups.
// Every price is what we would pay: for what is free or donated that is only collecting and finishing it, and for what we build it is materials.
export const GROUP_NAMES = {free: 'Free or donated', make: 'Built by us', buy: 'Bought'};
export const group = row => [USED, FREEBIE, GIVEN, PLANTS, LENT].includes(row[2]) ? 'free' : [MAKE, COMMUNITY].includes(row[2]) ? 'make' : 'buy';

// The Pop-up is costed as cheaply as it can sensibly be done (Harry, 22 Dec 2026): furniture free or second hand, no extra comforts,
// everything built by volunteers and canvas for the changing areas. What keeps people safe is not cut.
// After the usual four columns: its short key, whether we can't open without it, a column no longer used, and whether it is an optional extra.
// Harry asked for an even more basic Pop-up (22 Dec 2026), so the extras are out of the layout and the total unless they are switched on.
// Where each extra would stand is in EXTRAS in index.html.
export const POPUP_ITEMS = [
  ['Public and employers’ liability insurance, a year’s cover', 800, BUY, false, 'insurance', true, 'fund'],
  ['Council fee, if the four weekends need planning permission', 732, FEE, true, 'permission', false, 'fund'],
  ['First aid course for the paid person, and online fire training', 190, BUY, true, 'training', true, 'fund'],
  ['First aid and fire safety kit, with carbon monoxide alarms', 190, BUY, false, 'firstaid', true, 'fund'],
  ['Ground mats for the trailers’ way in', 40, LENT, false, 'mats', true, 'give'],
  ['Two canvas changing areas on batten frames, with hooks and benches', 130, MAKE, true, 'changing', true, 'fund'],
  ['One cold bucket shower with a pull cord, on scrap timber posts over a bed of stones, filled by hose', 60, MAKE, false, 'showers', true, 'give'],
  ['Plain cotton canvas over the graffiti, four sheets with eyelets, cord and battens', 85, MAKE, true, 'canvas', false, 'give'],
  ['String lights, 50 m, 500 small warm bulbs on a timer, wound round the veranda’s posts and rail', 60, BUY, false, 'festoon', false, 'give'],
  ['Woodchip, 280 m² laid 75 mm deep, about seven loads, with a few logs by the steps', 175, FREEBIE, false, 'woodchip', false, 'give'],
  ['Posters and flyers', 50, BUY, false, 'posters', false, 'give'],
  ['Five log seats, each from a different nature reserve, collected by van', 30, GIVEN, false, 'logs', false, 'give'],
  ['Second-hand fire bowl, and a tarpaulin for the log stack', 40, USED, false, 'fire', false, 'give'],
  ['Two benches from scrap timber', 30, MAKE, false, 'benches', false, 'give'],
  ['Reserve map and sightings board from reclaimed boards', 40, COMMUNITY, false, 'map', false, 'give'],
  ['Bug hotel with painted tiles', 15, COMMUNITY, false, 'bughotel', false, 'give'],
  ['One painted sign', 20, MAKE, false, 'signs', false, 'give'],
  ['Bike rack for six from pallets', 20, MAKE, false, 'bikes', false, 'give'],
  ['Plain check-in desk from scrap timber', 20, MAKE, false, 'desk', false, 'give'],
  ['Two garden chairs', 20, USED, false, 'chairs', false, 'give', true],
  ['Tea urn, mugs and water jugs for a borrowed table', 50, USED, false, 'tea', false, 'give', true],
  ['Low table from scrap timber', 10, MAKE, false, 'lowtable', false, 'give', true],
  ['Second painted sign, by the tubs', 20, MAKE, false, 'signpost', false, 'give', true],
  ['Woven arch, screen and branch peg rail from coppiced wood', 40, COMMUNITY, false, 'woven', false, 'give', true],
  ['Two dead hedges, hedgehog home and bird box', 25, COMMUNITY, false, 'wildlife', false, 'give', true]
];
export const POPUP_BASIC = POPUP_ITEMS.filter(i => !i[7]);   // without the optional extras
export const SPARE = .1;   // kept back for surprises, on whatever the Pop-up pays for

export const SAUNAS = [['Three second-hand 10-seat barrel saunas, with new stoves', 24000, SECOND, false, 0, 'saunas']];
export const VISION_ITEMS = [
  ['The Snug, a 6 × 3.6 m warm cabin with stove', 11000, MAKE, false, 0, 'snug'],
  ['Inside the Snug: built-in bench, two second-hand chairs, rug, table, lamps, blankets and prints', 1050, BUY, false, 0, 'snugin'],
  ['Water, power and drainage, with about 22 m of pipe to and from the showers', 12300, FIT, false, 0, 'water'],
  ['Twin composting toilets', 9500, BUY, true, 0, 'toilets'],
  ['Double willow wall, 64 m. Willow, posts and soil come from the site, so this pays for soil tests, liner, fixings and a weaver’s day', 2000, MAKE, true, 0, 'willow'],
  ['Ecology surveys and report, drawings, and a newt licence if one is needed', 5350, PRO, true, 0, 'advice'],
  ['Council fees: planning, sign-off of conditions and building control', 1800, FEE, true, 0, 'permission'],
  ['Fire alarms, extinguishers, emergency lights and a defibrillator', 1800, BUY, false, 0, 'firstaid'],
  ['First aid, fire and site safety training for six people', 900, BUY, false, 0, 'training'],
  ['Ten solar panels on the shed’s sunny roof slope, 4.4 kW, with a check of the roof first', 9500, FIT, true, 0, 'solar'],
  ['One coffee and taco stand with two hatches and a turf roof', 4200, MAKE, true, 0, 'stalls'],
  ['Wood-fired hot tub for 5', 4500, BUY, true, 0, 'hottub'],
  ['Three metal plunge tubs with steps', 2100, BUY, true, 0, 'plunge'],
  ['Making the gate path step-free', 2000, FIT, false, 0, 'gatepath'],
  ['Two curtained changing areas and three booths', 900, MAKE, false, 0, 'changing'],
  ['Boardwalk to the toilet door, 6 m²', 240, MAKE, false, {}, 'boardwalk'],
  ['Boarded floor over the shed’s concrete, 66 m²', 3500, MAKE, true, 0, 'floor'],
  ['Built-in bench, long table, bench, tea bar with urn and two stools', 1600, MAKE, false, {tea: 50}, 'benches'],
  ['Lockers and bookcase', 800, MAKE, false, 0, 'lockers'],
  ['Eight pendant shades, floor lamp, lanterns, plants and prints', 700, BUY, false, 0, 'decor'],
  ['Two garden chairs, four log seats, a rug and a low table', 60, USED, true, {logs: 25, chairs: 20}, 'chairs'],
  ['Fifteen hooded lamps with motion sensors, wired in', 1200, FIT, false, 0, 'lamps'],
  ['Discovery wall, with a nest box camera and screen', 750, MAKE, false, 0, 'discovery'],
  ['Volunteers’ tool store and workbench from reclaimed timber', 600, COMMUNITY, false, 0, 'toolstore'],
  ['Five nature trail posts', 100, COMMUNITY, false, 0, 'viewing'],
  ['Blinds for the roof windows, to keep the night dark for bats', 250, BUY, false, 0, 'blinds'],
  ['Wildflower stall and its first plants', 150, COMMUNITY, false, 0, 'plantstall'],
  ['Slow worm bank, bug hotel, bat, bird and hedgehog homes', 150, COMMUNITY, false, {bughotel: 15, wildlife: 10}, 'wildlife'],
  ['Reserve map and sightings board', 60, COMMUNITY, false, {map: 40}, 'map'],
  ['Two wool rugs, two second-hand armchairs and a low table', 100, USED, false, 0, 'softs'],
  ['Robes, towels and blankets', 230, BUY, true, 0, 'robes'],
  ['Shoe bench, mirror and welcome board', 130, MAKE, false, 0, 'welcome'],
  ['Three picnic tables', 780, BUY, true, 0, 'picnic'],
  ['Hot outdoor shower with a screen and its own water heater', 480, MAKE, true, 0, 'shower_hot'],
  ['Cold outdoor shower with a screen', 260, MAKE, true, 0, 'shower_cold'],
  ['Cold bucket shower with a pull cord', 60, MAKE, false, {showers: 60}, 'showers'],
  ['Paint for the 39 m² wildlife mural', 700, MAKE, false, 0, 'mural'],
  ['Native shrubs, sedges and meadow seed', 150, PLANTS, true, 0, 'planting'],
  ['30 m of festoon lights along the veranda', 340, BUY, true, 0, 'festoon'],
  ['Fire bowl and log store', 505, BUY, true, {fire: 40}, 'fire'],
  ['Signs, menu board and bin', 410, MAKE, false, {signs: 20, signpost: 20}, 'signs'],
  ['Bike rack for six', 200, BUY, true, 0, 'bikes'],
  ['Woodchip, 265 m² laid 75 mm deep, about seven loads, with fallen logs along the paths', 175, FREEBIE, false, 0, 'woodchip'],
  ['Check-in desk', 100, MAKE, false, {desk: 20}, 'desk']
];

// ---- Growth: what a summer of volunteer days adds by October 2027 ----
// Harry, 22 Dec 2026: "low investment... projects that the community can build on rather than an upscale commercial site", with everything temporary.
// So there is one horse box sauna that volunteers convert, and room is added at weekends by two more that their owners bring. The rest is given, lent, or made from
// scrap, pallets and rods cut on the reserves. Whatever needs real money waits for the Vision: cabin stalls, full surveys, a camera, trades.
// Rows as in VISION_ITEMS, with the same keys. The fifth entry is what is already there from the Pop-up, at what the Pop-up paid.
// A ready-made one would break that: refurbished 6-seaters were listed at about £12,600 in December 2026, new 8-seaters at £31,000.
export const GROWTH_SAUNAS = [['One 10-seat horse box sauna, converted by volunteers from a second-hand trailer, with a new stove', 8000, MAKE, false, 0, 'saunas']];
export const GROWTH_ITEMS = [
  ['Newt DNA test of the nearest pond, by a licensed surveyor', 450, PRO, true, 0, 'advice'],
  ['First aid training for two volunteer leaders', 320, BUY, true, 0, 'training'],
  ['Carbon monoxide alarm, extinguishers and first aid kit', 290, BUY, false, {firstaid: 190}, 'firstaid'],
  ['Mural paint: donated and leftover colours, with a bought primer and sealer', 350, MAKE, false, 0, 'mural'],
  ['Volunteers’ tool store and workbench from pallets and second-hand roof sheets', 250, COMMUNITY, false, 0, 'toolstore'],
  ['Two second-hand metal plunge tubs, with home-made steps', 240, SECOND, false, 0, 'plunge'],
  ['Seven warm hooded lamps with motion sensors', 200, BUY, false, 0, 'lamps'],
  ['First 12 m of the Vision’s double willow wall. Willow, posts and soil come from the site, so this pays for soil tests, liner, fixings and a weaver’s day', 950, COMMUNITY, false, 0, 'willow'],
  ['Discovery wall from old boards, with printed panels', 150, COMMUNITY, false, 0, 'discovery'],
  ['Two canvas changing areas on batten frames', 130, MAKE, true, {changing: 130}, 'changing'],
  ['Woodchip, 290 m² laid 75 mm deep, about seven loads, with fallen logs along the yard path', 175, FREEBIE, false, 0, 'woodchip'],
  ['Cold shower with a screen from old boards, fed by hose, over a bed of stones', 120, MAKE, false, 0, 'shower_cold'],
  ['Cold bucket shower with a pull cord', 60, MAKE, false, {showers: 60}, 'showers'],
  ['Tea table with an urn and mugs, under a second-hand parasol', 100, USED, false, {tea: 50}, 'stalls'],
  ['Five nature trail posts, from old boards', 30, COMMUNITY, false, 0, 'viewing'],
  ['Pallet sofa with cushions, two armchairs, two garden chairs, a rug and two low tables', 80, USED, false, {chairs: 20, lowtable: 10}, 'softs'],
  ['Wildflowers and sedges grown in pots, seed, and two planters', 80, COMMUNITY, false, 0, 'planting'],
  ['Standing for the two visiting saunas: wheel boards, chocks and signs, with lent ground mats', 60, MAKE, false, 0, 'visitors'],
  ['String lights wound round the veranda’s posts and rail', 60, BUY, false, {festoon: 60}, 'festoon'],
  ['Two picnic tables from scaffold boards', 60, MAKE, false, 0, 'picnic'],
  ['Painted sign, menu board and bin', 60, MAKE, false, {signs: 20}, 'signs'],
  ['Wildflower stall from pallets, and its first plants', 50, COMMUNITY, false, 0, 'plantstall'],
  ['Reserve map and sightings board from reclaimed boards', 40, COMMUNITY, false, {map: 40}, 'map'],
  ['Second-hand fire bowl, and a tarpaulin for the log stack', 40, SECOND, false, {fire: 40}, 'fire'],
  ['Boot bench and welcome board', 30, MAKE, false, 0, 'welcome'],
  ['Five log seats, each from a different nature reserve', 30, GIVEN, false, {logs: 30}, 'logs'],
  ['Two benches from scrap timber', 30, MAKE, false, {benches: 30}, 'benches'],
  ['Two dead hedges, hedgehog home and bird box', 25, COMMUNITY, false, {wildlife: 25}, 'wildlife'],
  ['Shelves made from old crates, for books and games', 20, MAKE, false, 0, 'lockers'],
  ['Check-in desk from scrap timber', 20, MAKE, false, {desk: 20}, 'desk'],
  ['Bike rack for six from pallets', 20, MAKE, false, {bikes: 20}, 'bikes'],
  ['Bug hotel with painted tiles', 15, COMMUNITY, false, {bughotel: 15}, 'bughotel']
];
// What each thing in Growth saves the Vision, in pounds, by its key in GROWTH_ITEMS. Things the Vision replaces with something else save nothing.
// The willow wall: Harry, 22 Dec: "It will be materials gathered from the site, including the soil". Growth keeps £80 of liner, £40 of fixings and £580 of soil tests for the Vision. The weaver comes again.
// The horse box sauna is one of those: the Vision has three barrels. It could be sold or lent on, which isn't counted.
export const GROWTH_KEPT = {advice: 450, firstaid: 250, willow: 700, discovery: 100, mural: 350, toolstore: 150, plunge: 240, viewing: 30, lamps: 200, plantstall: 50,
  softs: 50, planting: 80, signs: 40, welcome: 30, map: 40, fire: 40, logs: 30, wildlife: 15, bughotel: 15, desk: 20};
export const kept = has => Object.entries(GROWTH_KEPT).reduce((t, [key, v]) => t + (has(key) ? v : 0), 0);

export const sum = list => list.reduce((t, [, v]) => t + v, 0);
for (const items of [VISION_ITEMS, GROWTH_ITEMS]) {
  items.push(['Contingency, 10%', Math.round(sum(items) * .1 / 50) * 50, '', false, 0, 'contingency']);
  items.sort((a, b) => (a[2] ? 0 : 1) - (b[2] ? 0 : 1) || b[1] - a[1]);
}
// What the Pop-up's kit saves a later phase, counting only what the Pop-up has
export const reused = (has, items = VISION_ITEMS) => items.reduce((t, i) => t + Object.entries(i[4] || {}).reduce((u, [key, v]) => u + (has(key) ? v : 0), 0), 0);
export const REUSED = reused(key => POPUP_BASIC.some(i => i[4] === key));

// Placed in the layouts or standing on the site, but not a set-up cost
export const FREE = {
  phase1: ['The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site. They are assumed to work: a hired toilet would add about £100 a week.',
    'The two saunas and the two plunge tubs come with the hire. Guests bring their own cars and bikes.'],
  growth: ['The visiting horse box saunas belong to the people who bring them, so we don’t buy or hire them.', 'The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site and are assumed to work. New water and power wait for the Vision, so the showers are cold and filled by hose.',
    'The sofa, armchairs and rug are assumed to be mostly given. Guests bring their own cars and bikes.'],
  phase2: ['The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site. The 44 wild bushes are scrub left to grow, so they cost nothing.',
    'Guests bring their own cars and bikes.']
};
