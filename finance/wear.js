// How the things in the Vision wear out. Each item in items.js is split into parts that wear at different speeds:
// [part, cost in pounds, years it lasts, repairs a year as a share of its cost]. A life of 0 means it never needs replacing.
// Any cost not named here (advice, contingency) doesn't wear. The lives allow for daily public use outdoors. The ones for the
// saunas, stoves, hot tub and willow start from published figures (see "What is assumed" in the panel); the rest, and all
// the repair shares, are guesses. tools/finance/check.mjs fails when an item in the Vision has no entry.
export const WEAR = [
  ['Sauna stoves', 'Three second-hand 10-seat barrel saunas, with new stoves', [['sauna stoves', 4500, 5, .1]]],
  ['Sauna barrels', 'Three second-hand 10-seat barrel saunas, with new stoves', [['sauna barrels', 19500, 8, .05]]],
  ['Hot tub and plunge tubs', 'Wood-fired hot tub for 5', [['hot tub', 4500, 10, .05]]],
  ['Hot tub and plunge tubs', 'Three metal plunge tubs with steps', [['plunge tubs', 2100, 8, .03]]],
  ['Willow wall', 'Double willow wall, 46 m, with soil', [['willow panels', 4750, 6, .02], ['posts', 450, 12, 0], ['soil', 2300, 0, .02]]],
  ['Toilets, water and power', 'Twin composting toilets', [['composting toilets', 9500, 15, .03]]],
  ['Toilets, water and power', 'Water, power and drainage', [['pipes and wiring', 11000, 25, .02]]],
  ['The Snug', 'The Snug, a 6 × 3.6 m warm cabin with stove', [['cabin', 9500, 25, .02], ['Snug stove', 1500, 12, .04]]],
  ['The Snug', 'Inside the Snug: built-in bench, two second-hand chairs, rug, table, lamps, blankets and prints', [['Snug furniture', 1050, 5, .02]]],
  ['Food stalls', 'Two food stalls with turf roofs and solar panels', [['stalls', 6000, 15, .03]]],
  ['Inside the shed', 'Boarded floor over the shed’s concrete, 66 m²', [['floor', 3500, 15, .02]]],
  ['Inside the shed', 'Built-in bench, long table, bench, tea bar with urn and two stools', [['benches and tea bar', 1600, 10, .03]]],
  ['Inside the shed', 'Lockers and bookcase', [['lockers', 800, 10, .03]]],
  ['Inside the shed', 'Eight pendant shades, floor lamp, lanterns, plants and prints', [['lamps and plants', 700, 7, .03]]],
  ['Inside the shed', 'Two wool rugs, two second-hand armchairs and a low table', [['rugs and armchairs', 450, 4, .02]]],
  ['Inside the shed', 'Robes, towels and blankets', [['robes and towels', 230, 2, 0]]],
  ['Inside the shed', 'Shoe bench, mirror and welcome board', [['shoe bench and mirror', 130, 6, .02]]],
  ['Outdoor furniture, showers and lights', 'Two curtained changing areas and three booths', [['changing areas', 900, 6, .05]]],
  ['Outdoor furniture, showers and lights', 'Two outdoor showers', [['showers', 740, 5, .08]]],
  ['Outdoor furniture, showers and lights', 'Three picnic tables', [['picnic tables', 780, 10, .03]]],
  ['Outdoor furniture, showers and lights', 'Two garden chairs, four log seats, a rug and a low table', [['garden chairs and logs', 280, 6, .03]]],
  ['Outdoor furniture, showers and lights', 'Fifteen hooded lamps with motion sensors, wired in', [['hooded lamps', 1200, 10, .04]]],
  ['Community hub and wildlife', 'Discovery wall, with a nest box camera and screen', [['discovery wall', 500, 10, .02], ['camera and screen', 250, 5, .05]]],
  ['Community hub and wildlife', 'Volunteers’ tool store and workbench from reclaimed timber', [['tool store', 600, 12, .03]]],
  ['Community hub and wildlife', 'Wildlife viewing screen and five nature trail posts', [['viewing screen and trail', 350, 12, .03]]],
  ['Community hub and wildlife', 'Blinds for the roof windows, to keep the night dark for bats', [['roof blinds', 250, 8, .02]]],
  ['Community hub and wildlife', 'Wildflower stall and its first plants', [['wildflower stall', 150, 8, .05]]],
  ['Community hub and wildlife', 'Slow worm bank, bug hotel, bat, bird and hedgehog homes', [['wildlife homes', 150, 8, .05]]],
  ['Community hub and wildlife', 'Reserve map and sightings board', [['reserve map', 60, 6, .05]]],
  ['Outdoor furniture, showers and lights', 'Fire bowl and log store', [['fire bowl', 505, 8, .02]]],
  ['Outdoor furniture, showers and lights', '30 m of festoon lights along the veranda', [['festoon lights', 340, 4, .05]]],
  ['Outdoor furniture, showers and lights', 'Signs, menu board and bin', [['signs', 450, 7, .02]]],
  ['Outdoor furniture, showers and lights', 'Bike rack for six', [['bike rack', 200, 20, .01]]],
  ['Outdoor furniture, showers and lights', 'Check-in desk', [['check-in desk', 100, 7, .02]]],
  ['Paths, planting and mural', 'Making the gate path step-free', [['gate path', 2000, 15, .03]]],
  ['Paths, planting and mural', 'Boardwalks, 20 m², with handrails on the climb from the car park', [['boardwalk', 1090, 12, .03]]],
  ['Paths, planting and mural', 'Woodchip, 85 m² laid 75 mm deep', [['woodchip', 200, 1, 0]]],
  ['Paths, planting and mural', 'Native shrubs, sedges and meadow seed', [['planting', 550, 0, .1]]],
  ['Paths, planting and mural', 'Paint for the 39 m² wildlife mural', [['mural', 700, 8, .02]]]
];
export const LASTING = ['Planning, ecology and design', 'Contingency, 10%'];   // set-up costs with nothing to wear out

// Straight-line depreciation: an even share of the replacement cost for each year a part lasts. Repairs average the share
// given above, but build up in a straight line as a part ages, from almost nothing when new to double the average at the end.
// Replacements fall in the last year of a part's life. All in today's prices.
const parts = WEAR.flatMap(([group, , list]) => list.map(([name, cost, life, repair]) => ({group, name, cost, life, repair: cost * repair, wear: life ? cost / life : 0})));
const total = (list, key) => list.reduce((t, p) => t + p[key], 0);
export function wearYear(year) {
  const due = parts.filter(p => p.life && year % p.life === 0).sort((a, b) => b.cost - a.cost);
  const repairs = parts.reduce((t, p) => t + p.repair * (p.life ? 2 * ((year - 1) % p.life + .5) / p.life : 1), 0);
  return {year, repairs, replace: total(due, 'cost'), due};
}
export function wear(years = 15) {
  const groups = [...new Set(parts.map(p => p.group))].map(name => {
    const list = parts.filter(p => p.group === name);
    return {name, wear: total(list, 'wear'), repairs: total(list, 'repair'), lives: list.filter(p => p.life)};
  }).sort((a, b) => b.wear + b.repairs - a.wear - a.repairs);
  return {parts, groups, wear: total(parts, 'wear'), repairs: total(parts, 'repair'), years: Array.from({length: years}, (_, n) => wearYear(n + 1))};
}
