// The place as it was measured, for the page and for the tools (tools/page.py reads it for the Python scripts).
// Metres east (x) and south (z) of the spot at SITE_LL, which is the middle of the shed as first surveyed.
export const SITE_LL = {lat: 51.4751686, lon: -2.6475136, h: 62};   // the height is ellipsoidal, and is corrected once the 3D map is in

// The shed, fitted to the Environment Agency LiDAR points of 2021 and 2024, which sit about 0.7 m apart, so this is the middle of the two (tools/realism/fit-shed.py):
// x, z = its middle, turn = degrees anticlockwise from east-west, eave and rise = height of the walls and of the ridge above them
export const SHED = {L: 14, W: 5.5, eave: 2.77, rise: .73, x: 1.31, z: -1.98, turn: 15.8};
// The veranda along the south side: how far it runs past the shed's west end, how far out from the wall, and its row of posts
export const VERANDA = {west: 2.3, depth: 3.2, posts: 6};
// The open doorway on the veranda side: middle (metres east of the shed's centre), clear width and height. Move or resize it here
export const DOORWAY = {x: -3.5, w: 6.9, h: 2.05};
// The toilet room at the east end: depth along the shed, and where it starts across the shed (it runs from there to the veranda side). Both are guesses
export const TOILET = {depth: 1.6, from: .3};
// It is entered from outside. end = 1 for the east gable or -1 for the west; along = metres from the middle of the gable towards the veranda (south) side
export const TOILET_DOOR = {end: 1, along: SHED.W / 2 - .85};

// The edge of the site, redrawn tight to Harry's pink line (21 Dec 2026): about 2 m round the parking strip and its T arm,
// a few metres round the shed yard, and down to z = 28 south of it. Everything outside it is the Google map, or woodland that wasn't surveyed
export const BOUNDARY = [[-70, -106.5], [-51.5, -106.5], [-50, -80], [-48, -50], [-47.5, -38.5], [-31, -38.5], [-19, -24], [-7, -18.5], [4, -14], [13, -10], [22, -5], [27, 6],
  [27, 20], [22, 26], [-21, 28], [-61, 27], [-62.5, 16], [-62.7, 12.3], [-68.4, 12.3], [-71.9, -16.5], [-64.3, -16.5], [-65.5, -32], [-68, -70]];

// The Portway (A4): its centre line, traced from the 2021 and 2024 LiDAR intensity, and the widths of a dual carriageway with a raised central reservation,
// each side a red bus lane by the kerb and a traffic lane
export const PORTWAY = [[-91.5, -150], [-89.6, -125], [-86.6, -65], [-81.6, -20], [-73.4, 27], [-62.4, 64.6], [-47.4, 104.6], [-38, 126]];
export const ROAD = {median: 1.8, bus: 3.2, lane: 3.5, kerb: .25};
