// What has been added to the site in each phase, which of it is switched on, and how much of it is there.
// The Features panel (panel.js), the 3D scene (index.html), the Finances and the transformation plan all read this one list,
// so they always agree. Nothing here touches the page, so tools/finance/check.mjs can test it.
//
// Ids are the keys in finance/items.js. Things that stand in a layout without a cost of their own have the ids in FREE_STANDING.
//   isOn(phase, id)     is it switched on, and does the layout still have any of it?
//   share(phase, id)    0 when off, 1 as designed, a fraction when some was deleted, more than 1 when more was added
//   set(phase, id, on)  switch it. 'kiva-features' is sent to the window after every change, also when objects are added or deleted
import {group, POPUP_ITEMS, GROWTH_ITEMS, GROWTH_SAUNAS, VISION_ITEMS, SAUNAS} from '../finance/items.js?v=33';

// Which objects belong to each item: {id: {kind: how many the design has}}. Where the kinds in one item cost very different
// amounts it is [how many, pounds each], used only to share the item's cost between them. A kind that belongs to two items goes to
// the first until that has all of its own. tools/finance/check.mjs fails when this no longer matches the layouts in index.html.
export const PLACED = {
  phase1: {
    sauna_blue: {sauna_blue: 1}, sauna_black: {sauna_black: 1}, plunge: {plunge: 2}, showers: {bucket_shower: 1}, fire: {firepit: 1, log_stack: 1},
    logs: {reserve_log: 5}, benches: {bench: 2}, chairs: {chair: 2}, lowtable: {lowtable: 1}, tea: {tea_table: 1}, desk: {basic_desk: 1}, changing: {changing_canvas: 2},
    festoon: {festoon_post: 6, festoon_rail: 5}, canvas: {wall_canvas: 4}, signs: {sign: 1}, signpost: {signpost: 1}, map: {reserve_board: 1}, bikes: {bikerack: 1},
    bughotel: {bug_hotel: 1}, woven: {willow_arch: 1, woven_screen: 1, peg_rail: 1}, wildlife: {dead_hedge: 2, hedgehog_home: 1, bird_box: 1}
  },
  growth: {
    saunas: {sauna_blue: 1}, plunge: {plunge: 2}, showers: {bucket_shower: 1}, shower_cold: {shower: 1}, fire: {firepit: 1, log_stack: 1}, visitors: {sauna_blue: [1, 10], sauna_black: [1, 5]}, stalls: {tea_table: [1, 70], parasol: [1, 30]}, picnic: {table: 2}, changing: {changing_canvas: 2}, toolstore: {volunteer_base: 1},
    logs: {reserve_log: 5}, benches: {bench: 2}, softs: {pallet_sofa: [1, 50], armchair: [2, 20], chair: [2, 10], rug_berber: [1, 20], lowtable: [2, 10]}, lockers: {crate_shelf: 1}, welcome: {shoe_bench: 1, welcome_board: 1}, desk: {checkin_desk: 1},
    lamps: {hooded_light: 7}, festoon: {festoon_post: 6, festoon_rail: 5}, signs: {sign: [1, 20], menu_board: [1, 50], bin: [1, 50]}, bikes: {bikerack: 1}, map: {reserve_board: 1},
    willow: {earthcurve: 6}, discovery: {discovery_wall: 1}, viewing: {trail_post: 5}, plantstall: {plant_stall: 1}, bughotel: {bug_hotel: 1},
    wildlife: {dead_hedge: 2, hedgehog_home: 1, bird_box: 1}, planting: {planter: [2, 10], wild_meadow: 16, wild_sedge: 4, wild_bush: [1, 0]}
  },
  phase2: {
    saunas: {barrel_sauna: 3}, hottub: {hottub_wood: 1}, plunge: {plunge: 3}, showers: {bucket_shower: 1}, shower_cold: {shower: 1}, shower_hot: {shower_hot: 1}, fire: {firepit: [1, 430], woodstore: [1, 75]},
    snug: {snug: 1}, stalls: {eco_stall_taco: 1}, toilets: {compost_loo: 1}, changing: {changing_area: [2, 150], changing3: [1, 600]}, toolstore: {volunteer_base: 1}, picnic: {table: 3},
    benches: {banquette: [1, 500], long_table: [1, 400], bench: [1, 100], tea_bar: [1, 500], stool: [2, 50]}, chairs: {chair: [2, 70], reserve_log: [4, 10], rug: [1, 60], lowtable: [1, 40]},
    softs: {rug_kilim: 1, rug_berber: 1, armchair: 2, lowtable: 1}, lockers: {lockers: [1, 500], bookcase: [1, 300]}, decor: {pendant_lamp: [8, 50], floor_lamp: [1, 60], lantern_set: [1, 60], plant_pot: [1, 40], hanging_plant: [3, 20], wall_art: [1, 80]},
    welcome: {shoe_bench: 1, mirror_stand: 1, welcome_board: 1}, desk: {checkin_desk: 1},
    boardwalk: {boardwalk: 2}, lamps: {hooded_light: 15}, festoon: {festoon_bay: 10}, signs: {sign: [1, 100], wall_sign: [1, 60], signpost: [1, 100], menu_board: [1, 75], bin: [1, 75]}, bikes: {bikerack: 1}, map: {reserve_board: 1},
    willow: {earthcurve: 32}, discovery: {discovery_wall: 1}, viewing: {trail_post: 5}, plantstall: {plant_stall: 1},
    wildlife: {slowworm_bank: 1, bug_hotel: 1, bat_box: 1, bird_box: 1, hedgehog_home: 1}, planting: {wild_meadow: 13, wild_hazel: 6, wild_dogwood: 7, wild_sedge: 10, wild_bush: [47, 0]}
  }
};
// A layout someone saved earlier can hold the kind a thing used to be: it still counts as the same item
const SAME = {shower: 'bucket_shower', woodstore: 'log_stack', checkin_desk: 'basic_desk'};
const knows = (phase, kind) => Object.values(PLACED[phase] || {}).some(has => Object.hasOwn(has, kind)), as = (phase, kind) => !knows(phase, kind) && knows(phase, SAME[kind]) ? SAME[kind] : kind;
export const asNow = as;   // for bringing layout updates into a saved layout
// People, cars and visitors' bikes, however many there are
const LOOSE = [['people', /^person/], ['cars', /^(car|van)$/], ['guestbikes', /^bike$/]];
// Items the scene draws without an object: the woodchip on the ground, the mural, the shed's new floor and the solar panels on its roof
export const DRAWN = {phase1: ['woodchip'], growth: ['woodchip', 'mural'], phase2: ['woodchip', 'mural', 'floor', 'solar']};

// The categories in the panel, in order, and a short name for each item
export const GROUPS = [
  ['Saunas and bathing', {sauna_blue: 'Blue sauna, seats 10', sauna_black: 'Black sauna, seats 5', saunas: 'Barrel sauna', visitors: 'Visiting horse box saunas', plunge: 'Plunge tubs', hottub: 'Wood-fired hot tub', showers: 'Bucket shower', shower_cold: 'Cold shower', shower_hot: 'Hot shower', fire: 'Fire bowl and logs'}],
  ['Buildings and food', {snug: 'The Snug, a warm cabin', snugin: 'Inside the Snug', stalls: 'Coffee and taco stand', picnic: 'Picnic tables', toilets: 'Composting toilets', changing: 'Changing areas', toolstore: 'Volunteers’ tool store'}],
  ['Seating and inside the shed', {logs: 'Log seats', benches: 'Benches', chairs: 'Garden chairs', lowtable: 'Low table', tea: 'Tea urn and mugs', desk: 'Check-in desk', floor: 'Boarded shed floor', lockers: 'Lockers and bookcase', decor: 'Shades, lamps and prints', softs: 'Rugs and armchairs', robes: 'Robes and towels', welcome: 'Shoe bench and mirror'}],
  ['Paths, lights and signs', {boardwalk: 'Boardwalk to the toilet door', woodchip: 'Woodchip', gatepath: 'Step-free gate path', mats: 'Ground mats for trailers', lamps: 'Hooded lamps', festoon: 'Festoon lights', signs: 'Signs', signpost: 'Sign by the tubs', map: 'Reserve map and sightings', bikes: 'Bike rack'}],
  ['Nature and community', {willow: 'Willow noise wall', planting: 'Wild planting', wildlife: 'Wildlife homes', bughotel: 'Bug hotel', woven: 'Woven arch and screen', viewing: 'Nature trail', discovery: 'Discovery wall', plantstall: 'Wildflower stall', mural: 'Wildlife mural', canvas: 'Canvas over the graffiti', blinds: 'Roof blinds for bats'}],
  ['Safety, services and advice', {insurance: 'Insurance', firstaid: 'First aid and fire kit', training: 'First aid and fire training', permission: 'Council fees', water: 'Water, power and drainage', solar: 'Solar panels on the shed roof', advice: 'Ecology surveys and drawings', posters: 'Posters and flyers'}],
  ['People and vehicles', {people: 'People', cars: 'Cars', guestbikes: 'Visitors’ bikes'}]
];
const NAMES = {phase1: {desk: 'Basic check-in desk', festoon: 'String lights on the veranda', benches: 'Two scrap timber benches', map: 'Reserve map and sightings'}, growth: {saunas: 'Our blue sauna, seats 10', visitors: 'Visiting blue and black saunas', stalls: 'Tea table', festoon: 'String lights on the veranda', benches: 'Two scrap timber benches', softs: 'Sofa, armchairs and rug', lockers: 'Crate shelves', welcome: 'Boot bench and welcome board', planting: 'First wildflowers', advice: 'Newt DNA test', signs: 'Sign, menu board and bin'}, phase2: {benches: 'Long table, benches and tea bar', chairs: 'Fireside chairs and log seats', signs: 'Signs, menu board and bin', woodchip: 'Woodchip paths, log edges'}};

// To add a phase: its costs in COSTS (rows like VISION_ITEMS, saunas included), its objects in PLACED, and DRAWN if it has woodchip, a mural or a new
// floor. The rest of this file, the panel and the scene go through whatever phases are here.
const buys = rows => Object.fromEntries(rows.filter(i => i[5] !== 'contingency').map(i => [i[5], {name: i[0], cost: i[1], from: group(i), extra: false}]));
const COSTS = {
  phase1: Object.fromEntries(POPUP_ITEMS.map(i => [i[4], {name: i[0], cost: i[1], from: group(i), extra: !!i[7], must: i[5]}])),
  growth: buys([...GROWTH_SAUNAS, ...GROWTH_ITEMS]),
  phase2: buys([...SAUNAS, ...VISION_ITEMS])
};
const PHASES = Object.keys(PLACED), many = v => Array.isArray(v) ? v[0] : v, worth = v => Array.isArray(v) ? v[1] : 1;

// The switches moved away from where they start, {phase: {id: true or false}}, and what each layout holds, from the scene
const none = () => Object.fromEntries(PHASES.map(p => [p, {}]));
let moved = none(), layout = null, counts = {}, kindName = k => k.replace(/_/g, ' '), told = '', restore = tell;

// The barrels have a switch each, because each one changes how many guests there is room for
const inBarrels = phase => PLACED[phase]?.saunas?.barrel_sauna;
const barrel = id => /^barrel(\d+)$/.exec(id)?.[1] - 1;

// Which item each object belongs to, given all the kinds in a layout in order. Kinds the design doesn't have are 'add:<kind>'
export function owners(phase, kinds) {
  const seen = {};
  return kinds.map(k => {
    const kind = as(phase, k);
    const loose = LOOSE.find(l => l[1].test(kind)); if (loose) return loose[0];
    const n = seen[kind] = (seen[kind] || 0) + 1;
    if (kind === 'barrel_sauna' && inBarrels(phase)) return 'barrel' + n;
    let left = n, last = null;
    for (const [id, has] of Object.entries(PLACED[phase] || {})) if (Object.hasOwn(has, kind)) { last = id; if (left <= many(has[kind])) return id; left -= many(has[kind]); }
    return last || 'add:' + kind;
  });
}
function count(phase) {
  if (!layout) return null;
  if (!counts[phase]) { const kinds = layout(phase).map(k => as(phase, k)), n = counts[phase] = {}; owners(phase, kinds).forEach((id, i) => { (n[id] ||= {})[kinds[i]] = (n[id][kinds[i]] || 0) + 1; }); }
  return counts[phase];
}
const NEEDS = {snugin: 'snug'};   // no furniture inside a cabin that isn't there
const extra = (phase, id) => !!COSTS[phase]?.[id]?.extra;
// Off means switched off by hand. An optional extra also starts off, unless a saved layout already has it
const flipped = (phase, id) => moved[phase]?.[id], starts = (phase, id) => !extra(phase, id) || !!count(phase)?.[id];
const wanted = (phase, id) => flipped(phase, id) ?? starts(phase, id);

export function isOn(phase, id) {
  if (!PLACED[phase]) return true;   // no switches: whatever someone places in the site as it is today is there
  if (id === 'saunas' && inBarrels(phase)) return share(phase, id) > 0;
  if (!wanted(phase, id) || NEEDS[id] && !isOn(phase, NEEDS[id])) return false;
  const n = count(phase); // an item whose objects have all been deleted is off too
  return !n || !(PLACED[phase][id] || barrel(id) >= 0 || id.startsWith('add:') || LOOSE.some(l => l[0] === id)) || !!n[id] || (extra(phase, id) && flipped(phase, id) === true);
}
export function share(phase, id) {
  if (id === 'saunas' && inBarrels(phase)) return barrels(phase).filter(b => isOn(phase, b)).length / inBarrels(phase);
  if (!PLACED[phase] || !isOn(phase, id)) return 0;
  const has = PLACED[phase][id], n = count(phase)?.[id]; if (!has || !n) return 1;
  const sum = f => Object.entries(has).reduce((t, [k, v]) => t + f(k, v) * worth(v), 0), all = sum((k, v) => many(v));
  return all ? sum(k => n[k] || 0) / all : 1;
}
const barrels = phase => { const n = count(phase); return n ? Object.keys(n).filter(k => barrel(k) >= 0) : Array.from({length: inBarrels(phase)}, (_, i) => 'barrel' + (i + 1)); };

// Objects someone has added that the phase's design doesn't have. The price is what one costs in another phase, or null when nothing has a price for it
export function added(phase) {
  const n = count(phase); if (!n) return [];
  return Object.keys(n).filter(id => id.startsWith('add:')).map(id => {
    const kind = id.slice(4); let each = null;
    for (const there of PHASES) if (each === null) for (const [item, has] of Object.entries(PLACED[there])) if (Object.hasOwn(has, kind) && COSTS[there][item]) { each = COSTS[there][item].cost * worth(has[kind]) / Object.values(has).reduce((t, v) => t + many(v) * worth(v), 0); break; }
    return {id, kind, name: kindName(kind), count: n[id][kind], cost: each === null ? null : Math.round(each * n[id][kind]), on: isOn(phase, id)};
  });
}

// Everything the panel lists for a phase: [{group, items: [{id, name, detail, cost, count, on, extra}]}]
export function list(phase) {
  if (!PLACED[phase]) return [];
  const n = count(phase) || {}, total = id => Object.values(n[id] || {}).reduce((t, v) => t + v, 0), listed = new Set();
  const one = (id, name) => { const c = COSTS[phase][id]; listed.add(id);
    return {id, name: NAMES[phase]?.[id] || name || c?.name, detail: c?.name, from: c?.from, cost: c ? c.cost * (share(phase, id) || 1) : null, count: total(id), on: isOn(phase, id), extra: extra(phase, id), must: !!c?.must}; };
  const groups = GROUPS.map(([group, names]) => ({group, items: Object.entries(names).flatMap(([id, name]) => {
    if (id === 'saunas' && inBarrels(phase)) { listed.add(id); const c = COSTS[phase].saunas; return barrels(phase).map((b, i) => ({id: b, name: `${name} ${i + 1}, seats 10`, cost: c.cost / inBarrels(phase), from: c.from, count: 1, on: isOn(phase, b)})); }
    return COSTS[phase][id] || PLACED[phase][id] || n[id] ? [one(id, name)] : [];
  })}));
  const rest = Object.keys(COSTS[phase]).filter(id => !listed.has(id)).map(id => one(id)); if (rest.length) groups.push({group: 'Other', items: rest});
  const mine = added(phase); if (mine.length) groups.push({group: 'Added by you', items: mine.map(a => ({...a, own: true}))});
  return groups.filter(g => g.items.length);
}

// ---- changing and saving ----
function tell() { if (typeof window !== 'undefined') window.dispatchEvent(new Event('kiva-features')); }
export function set(phase, id, on) {
  if (!moved[phase]) return;
  if (id === 'saunas' && inBarrels(phase)) { barrels(phase).forEach(b => flip(phase, b, on)); return tell(); }
  if (on && NEEDS[id]) set(phase, NEEDS[id], true);
  // Everything it had was deleted by hand: put back what the design has
  if (on && count(phase) && !isOn(phase, id) && wanted(phase, id)) return restore(phase, id);
  flip(phase, id, on);
  if (on && count(phase) && !isOn(phase, id)) return restore(phase, id);
  tell();
}
function flip(phase, id, on) { delete moved[phase][id]; if (wanted(phase, id) !== !!on) moved[phase][id] = !!on; }
// Is any switch in the panel away from where it starts? An older save can hold switches that are no longer there, or that change nothing
export const changed = phase => list(phase).some(g => g.items.some(({id}) => wanted(phase, id) !== starts(phase, id)));
export function reset(phase, ids = Object.keys(moved[phase] || {})) { ids.forEach(id => { delete moved[phase][id]; }); tell(); }
// Only the switches that were moved are saved, in alphabetical order, so the same choices always save as the same text
export const get = () => { const d = {}; for (const p of PHASES) { const e = Object.entries(moved[p]).sort((a, b) => a[0] < b[0] ? -1 : 1); if (e.length) d[p] = Object.fromEntries(e); } return d; };
export function load(d) {
  const was = JSON.stringify(get()); moved = none();
  for (const p of PHASES) for (const [id, on] of Object.entries(d?.[p] || {})) if (typeof on === 'boolean') moved[p][id] = on;
  if (JSON.stringify(get()) !== was) tell();
}
// The scene says where to find each phase's objects (a list of kinds, switched off or not), what a kind is called and how to put back an item that was deleted …
export function connect(c) { layout = c.layout; kindName = c.name; restore = c.restore; told = ''; recount(); }
// … and calls this after any change to them
export function recount() { counts = {}; const now = JSON.stringify(PHASES.map(count)); if (now !== told) { told = now; tell(); } }

export const priced = (phase, id) => COSTS[phase]?.[id];
if (typeof window !== 'undefined') window.kivaFeatures = {isOn, share, set, list, added, reset, changed, get};
