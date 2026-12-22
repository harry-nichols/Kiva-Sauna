// How the things in the Vision wear out. Each item in items.js, by its key, is split into parts that wear at different speeds:
// [part, cost in pounds, years it lasts, repairs a year as a share of its cost]. A life of 0 means it never needs replacing.
// Any cost not named here (advice, contingency) doesn't wear. The lives allow for public use outdoors, 36 sessions a week: what guests or fire wear out was shortened when the week grew from 20 (22 Dec 2026). The ones for the
// saunas, stoves, hot tub and willow start from published figures (see "What is assumed" in the panel); the rest, and all
// the repair shares, are guesses. tools/finance/check.mjs fails when an item in the Vision has no entry.
export const WEAR = [
  ['Sauna stoves', 'saunas', [['sauna stoves', 4500, 3, .15]]],
  ['Sauna barrels', 'saunas', [['sauna barrels', 19500, 6, .07]]],
  ['Hot tub and plunge tubs', 'hottub', [['hot tub', 4500, 8, .06]]],
  ['Hot tub and plunge tubs', 'plunge', [['plunge tubs', 2100, 6, .04]]],
  ['Willow wall', 'willow', [['weaver’s day for new panels', 250, 6, 0], ['wall liner and fixings', 420, 12, .02], ['soil tests', 1330, 0, 0]]],
  ['Toilets, water and power', 'toilets', [['composting toilets', 9500, 12, .04]]],
  ['Toilets, water and power', 'water', [['pipes and wiring', 12300, 25, .02]]],
  ['Safety', 'firstaid', [['alarms, extinguishers and defibrillator', 1800, 8, .05]]],
  ['Safety', 'training', [['training certificates', 900, 3, 0]]],
  ['The Snug', 'snug', [['cabin', 9500, 25, .02], ['Snug stove', 1500, 12, .04]]],
  ['The Snug', 'snugin', [['Snug furniture', 1050, 5, .02]]],
  ['Coffee and taco stand', 'stalls', [['coffee and taco stand', 4200, 15, .03]]],
  ['Solar panels', 'solar', [['solar panels and wiring', 8300, 25, .01], ['inverter', 1200, 12, 0]]],
  ['Inside the shed', 'floor', [['floor', 3500, 12, .03]]],
  ['Inside the shed', 'benches', [['benches and tea bar', 1600, 8, .04]]],
  ['Inside the shed', 'lockers', [['lockers', 800, 10, .03]]],
  ['Inside the shed', 'decor', [['lamps and plants', 700, 7, .03]]],
  ['Inside the shed', 'softs', [['rugs and armchairs', 450, 3, .02]]],
  ['Inside the shed', 'robes', [['robes and towels', 230, 1, 0]]],
  ['Inside the shed', 'welcome', [['shoe bench and mirror', 130, 6, .02]]],
  ['Outdoor furniture, showers and lights', 'changing', [['changing areas', 900, 5, .06]]],
  ['Outdoor furniture, showers and lights', 'shower_hot', [['hot shower', 480, 4, .1]]],
  ['Outdoor furniture, showers and lights', 'shower_cold', [['cold shower', 260, 4, .1]]],
  ['Outdoor furniture, showers and lights', 'showers', [['bucket shower', 60, 2, .1]]],
  ['Outdoor furniture, showers and lights', 'picnic', [['picnic tables', 780, 8, .03]]],
  ['Outdoor furniture, showers and lights', 'chairs', [['garden chairs and logs', 280, 6, .03]]],
  ['Outdoor furniture, showers and lights', 'lamps', [['hooded lamps', 1200, 8, .04]]],
  ['Community hub and wildlife', 'discovery', [['discovery wall', 500, 10, .02], ['camera and screen', 250, 5, .05]]],
  ['Community hub and wildlife', 'toolstore', [['tool store', 600, 12, .03]]],
  ['Community hub and wildlife', 'viewing', [['nature trail', 100, 12, .03]]],
  ['Community hub and wildlife', 'blinds', [['roof blinds', 250, 8, .02]]],
  ['Community hub and wildlife', 'plantstall', [['wildflower stall', 150, 8, .05]]],
  ['Community hub and wildlife', 'wildlife', [['wildlife homes', 150, 8, .05]]],
  ['Community hub and wildlife', 'map', [['reserve map', 60, 6, .05]]],
  ['Outdoor furniture, showers and lights', 'fire', [['fire bowl', 505, 6, .02]]],
  ['Outdoor furniture, showers and lights', 'festoon', [['festoon lights', 340, 4, .05]]],
  ['Outdoor furniture, showers and lights', 'signs', [['signs', 410, 7, .02]]],
  ['Outdoor furniture, showers and lights', 'bikes', [['bike rack', 200, 20, .01]]],
  ['Outdoor furniture, showers and lights', 'desk', [['check-in desk', 100, 7, .02]]],
  ['Paths, planting and mural', 'gatepath', [['gate path', 2000, 15, .03]]],
  ['Paths, planting and mural', 'boardwalk', [['boardwalk', 240, 12, .03]]],
  ['Paths, planting and mural', 'woodchip', [['woodchip', 400, 1, 0]]],
  ['Paths, planting and mural', 'planting', [['planting', 550, 0, .1]]],
  ['Paths, planting and mural', 'mural', [['mural', 700, 8, .02]]]
];
// Growth: home-made and second-hand things, on a site open 240 days a year. Shorter lives, except the stove, which burns for fewer weeks a year than the Vision's
export const GROWTH_WEAR = [
  ['Sauna', 'saunas', [['sauna stove', 1500, 4, .15], ['horse box sauna', 6500, 6, .07]]],
  ['Visiting saunas’ standing', 'visitors', [['wheel boards and chocks', 60, 5, .05]]],
  ['Tea table', 'stalls', [['tea table, urn and parasol', 100, 3, .05]]],
  ['Washing, changing and cold water', 'plunge', [['plunge tubs', 240, 4, .04]]],
  ['Washing, changing and cold water', 'showers', [['bucket shower', 60, 2, .1]]],
  ['Washing, changing and cold water', 'shower_cold', [['cold shower', 120, 3, .1]]],
  ['Washing, changing and cold water', 'changing', [['canvas changing areas', 130, 1, .1]]],
  ['Willow wall', 'willow', [['weaver’s day for new panels', 250, 6, 0], ['wall liner and fixings', 120, 12, .02], ['soil tests', 580, 0, 0]]],
  ['Community and wildlife', 'discovery', [['discovery wall', 150, 6, .05]]],
  ['Community and wildlife', 'toolstore', [['tool store', 250, 8, .05]]],
  ['Community and wildlife', 'viewing', [['nature trail', 30, 8, .05]]],
  ['Community and wildlife', 'plantstall', [['wildflower stall', 50, 5, .05]]],
  ['Community and wildlife', 'map', [['reserve map', 40, 5, .05]]],
  ['Community and wildlife', 'wildlife', [['wildlife homes', 25, 5, .05]]],
  ['Community and wildlife', 'bughotel', [['bug hotel', 15, 5, .05]]],
  ['Furniture, lights and signs', 'softs', [['sofa, armchairs and rug', 80, 2, .02]]],
  ['Furniture, lights and signs', 'picnic', [['picnic tables', 60, 5, .05]]],
  ['Furniture, lights and signs', 'benches', [['benches', 30, 5, .05]]],
  ['Furniture, lights and signs', 'lockers', [['crate shelves', 20, 5, .02]]],
  ['Furniture, lights and signs', 'welcome', [['boot bench', 30, 6, .02]]],
  ['Furniture, lights and signs', 'desk', [['check-in desk', 20, 4, .02]]],
  ['Furniture, lights and signs', 'logs', [['log seats', 30, 6, 0]]],
  ['Furniture, lights and signs', 'fire', [['fire bowl', 40, 2, .02]]],
  ['Furniture, lights and signs', 'lamps', [['hooded lamps', 200, 5, .05]]],
  ['Furniture, lights and signs', 'festoon', [['string lights', 60, 3, .05]]],
  ['Furniture, lights and signs', 'signs', [['signs', 60, 5, .02]]],
  ['Furniture, lights and signs', 'bikes', [['bike rack', 20, 4, .05]]],
  ['Paths, planting and mural', 'woodchip', [['woodchip', 175, 1, 0]]],
  ['Paths, planting and mural', 'planting', [['planting', 80, 0, .1]]],
  ['Paths, planting and mural', 'mural', [['mural', 350, 8, .02]]],
  ['Safety', 'firstaid', [['safety kit', 290, 5, .05]]],
  ['Safety', 'training', [['first aid certificates', 320, 3, 0]]]
];
export const LASTING = ['advice', 'permission', 'contingency'];   // set-up costs with nothing to wear out

// Straight-line depreciation: an even share of the replacement cost for each year a part lasts. Repairs average the share
// given above, but build up in a straight line as a part ages, from almost nothing when new to double the average at the end.
// Replacements fall in the last year of a part's life. All in today's prices.
// `share(id)` says how much of each item is there: 0 when it is switched off in the Features list. `more` holds the cost of things added by hand.
const split = (share, more, list = WEAR) => [...list, ...(more ? [['Added by you', 'added', [['things you added', more, 10, .03]]]] : [])].flatMap(([group, id, list]) => list.map(([name, cost, life, repair]) => {
  const c = cost * (id === 'added' ? 1 : share(id)); return {group, name, cost: c, life, repair: c * repair, wear: life ? c / life : 0}; })).filter(p => p.cost > 0);
const total = (list, key) => list.reduce((t, p) => t + p[key], 0), all = () => 1;
export function wearYear(year, parts = split(all, 0)) {
  const due = parts.filter(p => p.life && year % p.life === 0).sort((a, b) => b.cost - a.cost);
  const repairs = parts.reduce((t, p) => t + p.repair * (p.life ? 2 * ((year - 1) % p.life + .5) / p.life : 1), 0);
  return {year, repairs, replace: total(due, 'cost'), due};
}
export function wear(share = all, more = 0, years = 15, list = WEAR) {
  const parts = split(share, more, list), groups = [...new Set(parts.map(p => p.group))].map(name => {
    const list = parts.filter(p => p.group === name);
    return {name, wear: total(list, 'wear'), repairs: total(list, 'repair'), lives: list.filter(p => p.life)};
  }).sort((a, b) => b.wear + b.repairs - a.wear - a.repairs);
  return {parts, groups, wear: total(parts, 'wear'), repairs: total(parts, 'repair'), years: Array.from({length: years}, (_, n) => wearYear(n + 1, parts))};
}
