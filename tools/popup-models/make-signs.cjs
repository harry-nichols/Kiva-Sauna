// Draws every sign that carries the SAMA name or look, from the site's own logo.svg, colours and fonts, into tex/.
// Usage: npm install && node make-signs.cjs   (needs Playwright), then rebuild the models that use them:
// node models.mjs ../../models/popup sign,wall_sign,signpost,checkin_desk,welcome_board
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const svg = fs.readFileSync(path.join(__dirname, '../../logo.svg'), 'utf8');
const leaf = svg.match(/ d="([^"]+)"/)[1], dot = svg.match(/<circle cx="([\d.]+)" cy="([\d.]+)"/);
const GREEN = '#4a5134', AMBER = '#a7743a', CREAM = '#e7e5da', DEEP = '#343a26', GOLD = '#d9a763';
const font = (name, pack, file, w) => `@font-face{font-family:'${name}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'node_modules/@fontsource', pack, 'files', file)).toString('base64')})}`;
const fonts = font('Instrument Serif', 'instrument-serif', 'instrument-serif-latin-400-normal.woff2', 400) + font('Inter', 'inter', 'inter-latin-500-normal.woff2', 500);
// The logo h pixels high with its top left at x, y. Its lines are a little heavier than on screen, so they read from a distance
const logo = (x, y, h, ink = GREEN, spot = AMBER) => `<g transform="translate(${x} ${y}) scale(${h / 552}) translate(-20 -24)"><path d="${leaf}" fill="${ink}" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/><circle cx="${dot[1]}" cy="${dot[2]}" r="25" fill="${spot}"/></g>`;
const serif = (x, y, size, t, ink = GREEN, at = 'middle') => `<text x="${x}" y="${y}" font-family="Instrument Serif" font-size="${size}" fill="${ink}" text-anchor="${at}">${t}</text>`;
const sans = (x, y, size, t, ink = GREEN, at = 'middle') => `<text x="${x}" y="${y}" font-family="Inter" font-weight="500" font-size="${size}" fill="${ink}" text-anchor="${at}">${t}</text>`;
const SIGNS = {   // [width, height, background, drawing]
  // On the willow wall, facing the car park steps
  sign_wall: [720, 960, CREAM, logo(255, 60, 480) + serif(360, 735, 200, 'SAMA') + sans(415, 878, 76, 'Entrance') + `<path d="M205 852H75M75 852l46-42M75 852l46 42" fill="none" stroke="${AMBER}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`],
  // The board on two posts. It stands in more than one phase, so it doesn't say which
  sign_entrance: [1080, 720, CREAM, logo(110, 100, 520) + serif(690, 320, 250, 'SAMA') + sans(690, 440, 60, 'Sauna and cold plunge') + `<path d="M560 497H820" stroke="${AMBER}" stroke-width="5"/>` + sans(690, 565, 42, 'Bennett’s Patch') + sans(690, 624, 42, 'with Avon Wildlife Trust')],
  sign_plunge: [600, 240, CREAM, logo(50, 30, 180) + serif(352, 148, 90, 'Cold plunge')],
  checkin: [900, 240, GREEN, logo(70, 26, 188, CREAM, GOLD) + serif(510, 130, 120, 'Check in', CREAM) + sans(510, 194, 38, 'Welcome to SAMA', CREAM)],
  board_welcome: [660, 972, DEEP, logo(292, 44, 175, CREAM, GOLD) + serif(330, 340, 110, 'Welcome', CREAM) + `<path d="M200 380H460" stroke="${GOLD}" stroke-width="4"/>`
    + ['Check in at the desk', 'Change on your left', 'Robes and towels inside'].map((t, i) => sans(330, 460 + i * 64, 40, t, CREAM)).join('') + ['Tea and water,', 'help yourself'].map((t, i) => sans(330, 684 + i * 58, 40, t, GOLD)).join('') + sans(330, 840, 40, 'Shoes off, phones away', CREAM) + serif(330, 918, 58, 'breathe', GOLD)]
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, [w, h, bg, art]] of Object.entries(SIGNS)) {
    await p.setViewportSize({width: w, height: h});
    await p.setContent(`<style>${fonts}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${art}</svg>`);
    await p.evaluate(() => document.fonts.ready); await p.screenshot({path: path.join(__dirname, `tex/${name}.jpg`), type: 'jpeg', quality: 84});
  }
  await b.close();
})();
