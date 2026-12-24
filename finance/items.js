// What it costs to set each phase up, item by item. The quantities follow the layouts in index.html (DEFAULTS and CHIP);
// tools/finance/check.mjs fails when an object is added to or taken out of a layout without a look at this list.
// Each row: name, cost in pounds, how we get it, whether the cost starts from a listed price (false means a guess), a short key, and last what the phase
// before has already paid for: {its key there: pounds}. The Pop-up has nothing before it, so there the last place holds MUST for what it can't open without,
// or EXTRA for what is left out of the layout and the total until it is switched on.
// The same kind of thing has the same key in every phase, and the Features list and plan/packages.js use these keys too.
// Every price is what we would pay: for what is free or donated that is only collecting and finishing it, and for what we build it is materials.
import {few, cap, round} from './words.js?v=1';

const BUY = 'Bought', USED = 'Free or second hand', FREEBIE = 'Free from tree surgeons, paying towards delivery', MAKE = 'Made by volunteers', FIT = 'Qualified trades', PRO = 'Specialist advice', FEE = 'Paid to the council', GIVEN = 'Given by the Trust’s reserves', COMMUNITY = 'Built by schools and volunteers', PLANTS = 'Donated plants and free tree packs', LENT = 'Lent by a local farm or builder', SECOND = 'Bought second hand';
// How we assume each thing is come by, from that third column. The Finances, the Features list and the transformation plan all use these three groups
export const GROUP_NAMES = {free: 'Free or donated', make: 'Built by us', buy: 'Bought'};
const group = how => [USED, FREEBIE, GIVEN, PLANTS, LENT].includes(how) ? 'free' : [MAKE, COMMUNITY].includes(how) ? 'make' : 'buy';
const MUST = 'must', EXTRA = 'extra';

// The Pop-up is costed as cheaply as it can sensibly be done (Harry, 22 Dec 2026): furniture free or second hand, no extra comforts,
// everything built by volunteers and canvas for the changing areas. What keeps people safe is not cut.
// Harry asked for an even more basic Pop-up (22 Dec 2026), so the extras are out unless they are switched on. Where each would stand is in EXTRAS in index.html.
const POPUP = [
  ['Public and employers’ liability insurance, a year’s cover', 800, BUY, false, 'insurance', MUST],
  ['Council fee, if the four weekends need planning permission', 732, FEE, true, 'permission'],
  ['First aid course for the paid person, and online fire training', 190, BUY, true, 'training', MUST],
  ['First aid and fire safety kit, with carbon monoxide alarms', 190, BUY, false, 'firstaid', MUST],
  ['Ground mats for the trailers’ way in', 40, LENT, false, 'mats', MUST],
  ['Two canvas changing areas on batten frames, with hooks and benches', 130, MAKE, true, 'changing', MUST],
  ['One cold bucket shower with a pull cord, on scrap timber posts over a bed of stones, filled by hose', 60, MAKE, false, 'showers', MUST],
  ['Plain cotton canvas over the graffiti, four sheets with eyelets, cord and battens', 85, MAKE, true, 'canvas'],
  ['String lights, 50 m, 500 small warm bulbs on a timer, wound round the veranda’s posts and rail', 60, BUY, false, 'festoon'],
  ['Woodchip, 280 m² laid 75 mm deep, about seven loads, with a few logs by the steps', 175, FREEBIE, false, 'woodchip'],
  ['Posters and flyers', 50, BUY, false, 'posters'],
  ['Five log seats, each from a different nature reserve, collected by van', 30, GIVEN, false, 'logs'],
  ['Second-hand fire bowl, and a tarpaulin for the log stack', 40, USED, false, 'fire'],
  ['Two benches from scrap timber', 30, MAKE, false, 'benches'],
  ['Reserve map and sightings board from reclaimed boards', 40, COMMUNITY, false, 'map'],
  ['Bug hotel with painted tiles', 15, COMMUNITY, false, 'bughotel'],
  ['One painted sign', 20, MAKE, false, 'signs'],
  ['Bike rack for six from pallets', 20, MAKE, false, 'bikes'],
  ['Plain check-in desk from scrap timber', 20, MAKE, false, 'desk'],
  ['Two garden chairs', 20, USED, false, 'chairs', EXTRA],
  ['Tea urn, mugs and water jugs for a borrowed table', 50, USED, false, 'tea', EXTRA],
  ['Low table from scrap timber', 10, MAKE, false, 'lowtable', EXTRA],
  ['Second painted sign, by the tubs', 20, MAKE, false, 'signpost', EXTRA],
  ['Woven arch, screen and branch peg rail from coppiced wood', 40, COMMUNITY, false, 'woven', EXTRA],
  ['Two dead hedges, hedgehog home and bird box', 25, COMMUNITY, false, 'wildlife', EXTRA]
];

export const barrels = n => cap(few(n, 'second-hand 10-seat barrel sauna, with a new stove', 'second-hand 10-seat barrel saunas, with new stoves'));
const VISION = [
  [barrels(3), 24000, SECOND, false, 'saunas'],
  ['The Snug, a 6 × 3.6 m warm cabin with stove', 11000, MAKE, false, 'snug'],
  ['Inside the Snug: built-in bench, two second-hand chairs, rug, table, lamps, blankets and prints', 1050, BUY, false, 'snugin'],
  ['Water, power and drainage, with about 22 m of pipe to and from the showers', 12300, FIT, false, 'water'],
  ['Twin composting toilets', 9500, BUY, true, 'toilets'],
  ['Double willow wall, 64 m. Willow, posts and soil come from the site, so this pays for soil tests, liner, fixings and a weaver’s day', 2000, MAKE, true, 'willow', {willow: 700}],
  ['Ecology surveys and report, drawings, and a newt licence if one is needed', 5330, PRO, true, 'advice', {advice: 450}],
  ['Council fees: planning, sign-off of conditions and building control', 1810, FEE, true, 'permission'],
  ['Fire alarms, extinguishers, emergency lights and a defibrillator', 1800, BUY, false, 'firstaid', {firstaid: 250}],
  ['First aid, fire and site safety training for six people', 900, BUY, false, 'training'],
  ['Ten solar panels on the shed’s sunny roof slope, 4.4 kW, with a check of the roof first', 9500, FIT, true, 'solar'],
  ['One coffee and taco stand with two hatches and a turf roof', 4200, MAKE, true, 'stalls'],
  ['Wood-fired hot tub for 5', 4500, BUY, true, 'hottub'],
  ['Three metal plunge tubs with steps', 2100, BUY, true, 'plunge', {plunge: 240}],
  ['Making the gate path step-free', 2000, FIT, false, 'gatepath'],
  ['Two curtained changing areas and three booths', 900, MAKE, false, 'changing'],
  ['Boardwalk to the toilet door, 6 m²', 240, MAKE, false, 'boardwalk'],
  ['Boarded floor over the shed’s concrete, 66 m²', 3500, MAKE, true, 'floor'],
  ['Built-in bench, long table, bench, tea bar with urn and two stools', 1600, MAKE, false, 'benches'],
  ['Lockers and bookcase', 800, MAKE, false, 'lockers'],
  ['Eight pendant shades, floor lamp, lanterns, plants and prints', 700, BUY, false, 'decor'],
  ['Two garden chairs, four log seats, a rug and a low table', 60, USED, true, 'chairs', {logs: 30}],
  ['Fifteen hooded lamps with motion sensors, wired in', 1200, FIT, false, 'lamps', {lamps: 200}],
  ['Discovery wall, with a nest box camera and screen', 750, MAKE, false, 'discovery', {discovery: 100}],
  ['Volunteers’ tool store and workbench from reclaimed timber', 600, COMMUNITY, false, 'toolstore', {toolstore: 150}],
  ['Five nature trail posts', 100, COMMUNITY, false, 'viewing', {viewing: 30}],
  ['Blinds for the roof windows, to keep the night dark for bats', 250, BUY, false, 'blinds'],
  ['Wildflower stall and its first plants', 150, COMMUNITY, false, 'plantstall', {plantstall: 50}],
  ['Slow worm bank, bug hotel, bat, bird and hedgehog homes', 150, COMMUNITY, false, 'wildlife', {wildlife: 15, bughotel: 15}],
  ['Reserve map and sightings board', 60, COMMUNITY, false, 'map', {map: 40}],
  ['Two wool rugs, two second-hand armchairs and a low table', 100, USED, false, 'softs', {softs: 50}],
  ['Robes, towels and blankets', 230, BUY, true, 'robes'],
  ['Shoe bench, mirror and welcome board', 130, MAKE, false, 'welcome', {welcome: 30}],
  ['Three picnic tables', 792, BUY, true, 'picnic'],
  ['Hot outdoor shower with a screen and its own water heater', 480, MAKE, true, 'shower_hot'],
  ['Cold outdoor shower with a screen', 260, MAKE, true, 'shower_cold'],
  ['Cold bucket shower with a pull cord', 60, MAKE, false, 'showers'],
  ['Paint for the 39 m² wildlife mural', 700, MAKE, false, 'mural', {mural: 350}],
  ['Native shrubs, sedges and meadow seed', 150, PLANTS, true, 'planting', {planting: 80}],
  ['30 m of festoon lights along the veranda', 340, BUY, true, 'festoon'],
  ['Fire bowl and log store', 505, BUY, true, 'fire', {fire: 40}],
  ['Signs, menu board and bin', 410, MAKE, false, 'signs', {signs: 40}],
  ['Bike rack for six', 200, BUY, true, 'bikes'],
  ['Woodchip, 265 m² laid 75 mm deep, about seven loads, with fallen logs along the paths', 175, FREEBIE, false, 'woodchip'],
  ['Check-in desk', 100, MAKE, false, 'desk', {desk: 20}]
];

// ---- Growth: what a summer of volunteer days adds by October 2027 ----
// Harry, 22 Dec 2026: "low investment... projects that the community can build on rather than an upscale commercial site", with everything temporary.
// So there is one horse box sauna that volunteers convert, and room is added at weekends by two more that their owners bring. The rest is given, lent, or made from
// scrap, pallets and rods cut on the reserves. Whatever needs real money waits for the Vision: cabin stalls, full surveys, a camera, trades.
// A ready-made sauna would break that: refurbished 6-seaters were listed at about £12,600 in December 2026, new 8-seaters at £31,000.
//
// What Growth leaves for the Vision: things the Vision replaces with something else save nothing. The horse box is one of those, because the Vision has three
// barrels. It could be sold or lent on, which isn't counted. Of the willow wall (Harry, 22 Dec: "It will be materials gathered from the site, including the soil")
// it keeps £80 of liner, £40 of fixings and £580 of soil tests. The weaver comes again.
const GROWTH = [
  ['One 10-seat horse box sauna, converted by volunteers from a second-hand trailer, with a new stove', 8000, MAKE, false, 'saunas'],
  ['Newt DNA test of the nearest pond, by a licensed surveyor', 450, PRO, true, 'advice'],
  ['First aid training for two volunteer leaders', 320, BUY, true, 'training'],
  ['Carbon monoxide alarm, extinguishers and first aid kit', 290, BUY, false, 'firstaid', {firstaid: 190}],
  ['Mural paint: donated and leftover colours, with a bought primer and sealer', 350, MAKE, false, 'mural'],
  ['Volunteers’ tool store and workbench from pallets and second-hand roof sheets', 250, COMMUNITY, false, 'toolstore'],
  ['Two second-hand metal plunge tubs, with home-made steps', 240, SECOND, false, 'plunge'],
  ['Seven warm hooded lamps with motion sensors', 200, BUY, false, 'lamps'],
  ['First 12 m of the Vision’s double willow wall. Willow, posts and soil come from the site, so this pays for soil tests, liner, fixings and a weaver’s day', 950, COMMUNITY, false, 'willow'],
  ['Discovery wall from old boards, with printed panels', 150, COMMUNITY, false, 'discovery'],
  ['Two canvas changing areas on batten frames', 130, MAKE, true, 'changing', {changing: 130}],
  ['Woodchip, 290 m² laid 75 mm deep, about seven loads, with fallen logs along the yard path', 175, FREEBIE, false, 'woodchip'],
  ['Cold shower with a screen from old boards, fed by hose, over a bed of stones', 120, MAKE, false, 'shower_cold'],
  ['Cold bucket shower with a pull cord', 60, MAKE, false, 'showers', {showers: 60}],
  ['Tea table with an urn and mugs, under a second-hand parasol', 100, USED, false, 'stalls', {tea: 50}],
  ['Five nature trail posts, from old boards', 30, COMMUNITY, false, 'viewing'],
  ['Pallet sofa with cushions, two armchairs, two garden chairs, a rug and two low tables', 80, USED, false, 'softs', {chairs: 20, lowtable: 10}],
  ['Wildflowers and sedges grown in pots, seed, and two planters', 80, COMMUNITY, false, 'planting'],
  ['Standing for the two visiting saunas: wheel boards, chocks and signs, with lent ground mats', 60, MAKE, false, 'visitors'],
  ['String lights wound round the veranda’s posts and rail', 60, BUY, false, 'festoon', {festoon: 60}],
  ['Two picnic tables from scaffold boards', 60, MAKE, false, 'picnic'],
  ['Painted sign, menu board and bin', 60, MAKE, false, 'signs', {signs: 20}],
  ['Wildflower stall from pallets, and its first plants', 50, COMMUNITY, false, 'plantstall'],
  ['Reserve map and sightings board from reclaimed boards', 40, COMMUNITY, false, 'map', {map: 40}],
  ['Second-hand fire bowl, and a tarpaulin for the log stack', 40, SECOND, false, 'fire', {fire: 40}],
  ['Boot bench and welcome board', 30, MAKE, false, 'welcome'],
  ['Five log seats, each from a different nature reserve', 30, GIVEN, false, 'logs', {logs: 30}],
  ['Two benches from scrap timber', 30, MAKE, false, 'benches', {benches: 30}],
  ['Two dead hedges, hedgehog home and bird box', 25, COMMUNITY, false, 'wildlife', {wildlife: 25}],
  ['Shelves made from old crates, for books and games', 20, MAKE, false, 'lockers'],
  ['Check-in desk from scrap timber', 20, MAKE, false, 'desk', {desk: 20}],
  ['Bike rack for six from pallets', 20, MAKE, false, 'bikes', {bikes: 20}],
  ['Bug hotel with painted tiles', 15, COMMUNITY, false, 'bughotel', {bughotel: 15}]
];

const item = ([name, cost, how, listed, key, last]) => ({name, cost, how, listed, key, from: group(how), must: last === MUST, extra: last === EXTRA, paid: typeof last === 'object' ? last : {}});
export const ITEMS = {phase1: POPUP.map(item), growth: GROWTH.map(item), phase2: VISION.map(item)};
export const find = (phase, key) => ITEMS[phase].find(i => i.key === key);

// How much of an item there is comes from the Features list as share(phase, key): 0 when switched off, 1 as designed (features/features.js).
// Without it, everything is there but the Pop-up's extras
export const standard = (phase, key) => +!find(phase, key)?.extra;
export const sum = items => items.reduce((t, i) => t + i.cost, 0);
// A phase's set-up with what is there, each part of an item to the nearest £5, and a tenth of it all, saunas too, kept back for surprises.
// more: items for things added by hand
export function setup(phase, share = standard, more = []) {
  const items = [...ITEMS[phase].map(i => { const n = share(phase, i.key); return n === 1 ? i : {...i, cost: Math.round(i.cost * n / 5) * 5}; }), ...more].filter(i => i.cost > 0);
  return items.length ? [...items, {name: 'Kept back for surprises, 10%', cost: round(sum(items) * .1), how: '', key: 'contingency', from: 'buy', paid: {}}] : items;
}
// Is this thing there in the phase before?
const BEFORE = {growth: 'phase1', phase2: 'growth'};
export const wasThere = (phase, key, share = standard) => !!BEFORE[phase] && !!find(BEFORE[phase], key) && share(BEFORE[phase], key) > 0;
// What the phase before has already paid for: of one item from setup(), and of all of them
export const already = (phase, item, share) => Math.min(item.cost, Object.entries(item.paid).reduce((t, [key, v]) => t + (wasThere(phase, key, share) ? v : 0), 0));
export const carried = (phase, share) => setup(phase, share).reduce((t, i) => t + already(phase, i, share), 0);

// Placed in the layouts or standing on the site, but not a set-up cost
export const FREE = {
  phase1: ['The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site. They are assumed to work: a hired toilet would add about £100 a week.',
    'The two saunas and the two plunge tubs come with the hire. Guests bring their own cars and bikes.'],
  growth: ['The visiting horse box saunas belong to the people who bring them, so we don’t buy or hire them.', 'The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site and are assumed to work. New water and power wait for the Vision, so the showers are cold and filled by hose.',
    'The sofa, armchairs and rug are assumed to be mostly given. Guests bring their own cars and bikes.'],
  phase2: ['The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site. The wild bushes are scrub left to grow, so they cost nothing.',
    'Guests bring their own cars and bikes.']
};
