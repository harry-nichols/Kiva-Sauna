// The picture on the entrance sign that hangs on the willow wall (wall_sign in community.mjs): the site's logo, its name and an arrow to the way in.
// Usage: node make-wall-sign.cjs [logo.svg]   (needs Playwright). The logo is the site's own logo.svg, with slightly heavier lines so it reads from the steps.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const svg = fs.readFileSync(process.argv[2] || path.join(__dirname, '../../logo.svg'), 'utf8');
const leaf = svg.match(/ d="([^"]+)"/)[1], dot = svg.match(/<circle cx="([\d.]+)" cy="([\d.]+)"/);
const GREEN = '#4a5134', AMBER = '#a7743a', CREAM = '#e7e5da';
const html = `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960"><rect width="720" height="960" fill="${CREAM}"/>
<g transform="translate(248 52) scale(.86) translate(-10 -24)"><path d="${leaf}" fill="${GREEN}" stroke="${GREEN}" stroke-width="9" stroke-linejoin="round"/><circle cx="${dot[1]}" cy="${dot[2]}" r="25" fill="${AMBER}"/></g>
<g fill="${GREEN}" font-family="Liberation Sans" text-anchor="middle"><text x="372" y="690" font-size="118" letter-spacing="24">SAMA</text><text x="425" y="858" font-size="92" font-weight="700">Entrance</text></g>
<path d="M200 826H62M62 826l50-46M62 826l50 46" fill="none" stroke="${AMBER}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></svg></body>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport: {width: 720, height: 960}});
  await p.setContent(html); await p.screenshot({path: path.join(__dirname, 'tex/sign_wall.jpg'), type: 'jpeg', quality: 86}); await b.close();
})();
