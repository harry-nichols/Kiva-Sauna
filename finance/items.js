// What it costs to set each phase up, item by item. The quantities follow the layouts in index.html (DEFAULTS and CHIP);
// tools/finance/check.mjs fails when an object is added to or taken out of a layout without a look at this list.
// Each row: name, cost in pounds, how we get it, whether the cost starts from a listed price (false means a guess),
// and, in the Vision, whether the Pop-up already has one. Volunteers do the building, so "Made" is materials only.
const BUY = 'Bought', USED = 'Bought second hand', MAKE = 'Made by volunteers', HIRE = 'Hired', FIT = 'Qualified trades', PRO = 'Specialist advice';

export const POPUP_ITEMS = [
  ['Two outdoor showers with gas water heaters, and hoses', 840, MAKE, true],
  ['Seven garden chairs, a rug and a low table', 570, BUY, true],
  ['Inside lounge: pallet sofa, two second-hand armchairs, floor cushions, beanbags and a low table', 540, BUY, true],
  ['Kilim rug, floor lamp, lanterns, bunting and two plants', 475, BUY, false],
  ['Six robes, towels and blankets, with a rail', 330, BUY, true],
  ['Tea table with a 10-litre urn, water dispenser and mugs', 250, BUY, true],
  ['Crate shelves, shoe bench and mirror', 160, MAKE, false],
  ['39 m of festoon lights, veranda and inside', 540, BUY, true],
  ['Fire bowl and log store', 505, BUY, true],
  ['Woodchip, 230 m² laid 75 mm deep', 450, BUY, false],
  ['Two curtained changing areas', 400, MAKE, false],
  ['Ground mats for the trailers’ way in', 300, HIRE, false],
  ['Bike rack for six', 200, BUY, true],
  ['Check-in desk', 100, MAKE, false],
  ['Two signs and a welcome board', 140, MAKE, false],
  ['Insurance', 400, BUY, false],
  ['Launch marketing', 300, BUY, false],
  ['First aid and fire safety kit', 150, BUY, false]
];

export const SAUNAS = [['Three second-hand 10-seat barrel saunas, with new stoves', 24000, USED, false]];
export const VISION_ITEMS = [
  ['The Snug, a 6 × 3.6 m warm cabin with stove', 11000, MAKE, false],
  ['Inside the Snug: built-in bench, two second-hand chairs, rug, table, lamps, blankets and prints', 1050, BUY, false],
  ['Water, power and drainage', 11000, FIT, false],
  ['Twin composting toilets', 9500, BUY, true],
  ['Double willow wall, 48 m, with soil', 7800, MAKE, true],
  ['Planning, ecology and design', 7500, PRO, false],
  ['Two food stalls with turf roofs and solar panels', 6000, MAKE, true],
  ['Wood-fired hot tub for 5', 4500, BUY, true],
  ['Three metal plunge tubs with steps', 2100, BUY, true],
  ['Making the gate path step-free', 2000, FIT, false],
  ['Two curtained changing areas and three booths', 900, MAKE, false, 400],
  ['Boardwalk, 20 m²', 850, MAKE, false],
  ['Boarded floor over the shed’s concrete, 66 m²', 3500, MAKE, true],
  ['Built-in bench, long table, bench, tea bar with urn and two stools', 1600, MAKE, false, 150],
  ['Lockers and bookcase', 800, MAKE, false],
  ['Eight pendant shades, floor lamp, lanterns, plants and prints', 700, BUY, false, 170],
  ['Six garden chairs, a rug and a low table', 500, BUY, true, 500],
  ['Two wool rugs, two second-hand armchairs and a low table', 450, BUY, false, 300],
  ['Robes, towels and blankets', 230, BUY, true, 230],
  ['Shoe bench, mirror and welcome board', 130, MAKE, false, 130],
  ['Three picnic tables', 780, BUY, true],
  ['Two outdoor showers', 740, MAKE, true, 740],
  ['Paint for the 39 m² wildlife mural', 700, MAKE, false],
  ['Native shrubs, sedges and meadow seed', 550, BUY, true],
  ['30 m of festoon lights along the veranda', 340, BUY, true, 340],
  ['Fire bowl and log store', 505, BUY, true, 505],
  ['Signs, menu board and bin', 450, MAKE, false, 100],
  ['Bike rack for six', 200, BUY, true, 200],
  ['Woodchip, 85 m² laid 75 mm deep', 200, BUY, false],
  ['Check-in desk', 100, MAKE, false, 100]
];
export const sum = list => list.reduce((t, [, v]) => t + v, 0);
for (const list of [POPUP_ITEMS, VISION_ITEMS]) {
  list.push(['Contingency, 10%', Math.round(sum(list) * .1 / 50) * 50, '', false]);
  list.sort((a, b) => (a[2] ? 0 : 1) - (b[2] ? 0 : 1) || b[1] - a[1]);
}
export const REUSED = VISION_ITEMS.reduce((t, [, , , , again = 0]) => t + again, 0);

// Placed in the layouts or standing on the site, but not a set-up cost
export const FREE = {
  phase1: ['The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site. They are assumed to work: a hired toilet would add about £100 a week.',
    'The two saunas and the two plunge tubs come with the hire. Guests bring their own cars and bikes.'],
  phase2: ['The shed, veranda, concrete floor, kitchen, toilet, paved path and parking are already on site. The 42 wild bushes are scrub left to grow, so they cost nothing.',
    'Guests bring their own cars and bikes.']
};
