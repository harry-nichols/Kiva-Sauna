// The saunas that can be placed, and what the page's layers need to know about each. A new sauna model needs a line here, and nowhere else.
//   park    metres it takes when saunas are parked nose to tail as a noise shield, with its drawbar, lowered ramp or steps
//   door    how far along the model its door is: metres to the spot outside it, for the noise there
//   flue    the top of its stove pipe [x, y, z], where the smoke starts
//   screen  what it takes off the road's noise (noise/screens.js). They have gaps underneath, so they block less than a wall
// All in the model's own metres, so check them when a model is changed. No drawing here: tools/noise/line.mjs reads it too.
export const SAUNAS = {
  sauna_blue: {park: 6.4, door: -2.5, flue: [.86, 3.3, .05], screen: {L: 3.7, h: 2.5, tl: 8}},
  sauna_black: {park: 5.6, door: -2.5, flue: [.12, 2.95, -.42], screen: {L: 3, h: 2.5, tl: 8}},
  barrel_sauna: {park: 5.6, door: -2.5, flue: [1.7, 3.6, -.42], screen: {L: 5, h: 2.6, tl: 8}},
  trailer: {park: 3.6, door: -2.5, flue: [-1.25, 3.4, -.45], screen: {L: 3.2, h: 2.8, tl: 8}},
  barrel: {park: 3.6, door: 2, flue: [-.95, 2.97, .35], screen: {L: 3, h: 2.2, tl: 10}}
};
export const isSauna = kind => Object.hasOwn(SAUNAS, kind);
