// Draws the mural and saves it for paint.py:  node make-mural.mjs <out folder>   (needs playwright and the Carlito font)
import {createRequire} from 'node:module';
import {art, gable, W, H, GW, GH} from './art.mjs';
const {chromium} = createRequire(import.meta.url)('playwright'), out = process.argv[2] || '/tmp';
const b = await chromium.launch(), p = await b.newPage({viewport: {width: W, height: H}});
for (const [n, svg, w, h] of [['wall', art(), W, H], ['gable', gable(), GW, GH]]) {
  await p.setContent('<body style="margin:0;background:transparent">' + svg);
  await p.screenshot({path: `${out}/${n}.png`, clip: {x: 0, y: 0, width: w, height: h}, omitBackground: true});
}
await b.close();
