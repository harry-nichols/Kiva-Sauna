// The mural's artwork as one SVG, 250 px to the metre (14 m x 2.77 m). Left is the toilet end, as seen from the food yard.
// Original drawing. Boards run from y 0 to 484; the wider planks under them run to 692.
let s = 11; const R = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * s / 2147483647; };
export const W = 3500, H = 692;
const BOARD = 484;
const at = (x, y, k, inner, flip, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -k : k} ${k})">${inner}</g>`;
const p = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
const line = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const dot = (x, y, r, f, ry = r, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${f}" transform="rotate(${rot} ${x} ${y})"/>`;

/* ---- Animals. Each stands with its feet on y = 0 ---- */
const strokes = (list, c, w) => list.map(d => line(d, c, w)).join('');
const badger = () => // faces right, about 420 x 190
  p('M58-52 40-2 84-2 104-50Z M150-46 142-2 186-2 196-50Z M262-52 262-2 306-2 306-56Z', '#1d2023')
  + p('M20-62C2-70-14-60-24-48-10-46 4-40 24-34Z', '#c9c5b8')
  + p('M18-50C14-120 74-168 160-170 236-172 300-150 330-110 340-70 316-34 286-30 200-18 90-20 44-28 26-32 20-40 18-50Z', '#7f8583')
  + p('M44-28C90-20 200-18 286-30 306-34 320-50 328-70 250-40 110-40 24-62 26-42 32-32 44-28Z', '#2a2e31')
  + strokes(['M70-128 58-106', 'M104-146 90-120', 'M140-154 128-126', 'M178-156 168-128', 'M216-152 208-124', 'M92-108 80-84', 'M130-110 120-84', 'M168-112 160-86', 'M206-108 200-82', 'M246-140 242-112', 'M240-98 236-74'], '#b9bdb6', 5)
  + p('M286-128C300-150 334-152 360-132 392-110 424-78 432-62 436-50 424-44 410-46 370-44 320-44 296-62 280-80 278-108 286-128Z', '#f3eee0')
  + p('M298-126C326-132 352-116 376-94 392-80 408-70 418-62 408-58 392-62 376-70 346-82 322-92 302-104 294-112 294-120 298-126Z', '#1d2023')
  + dot(431, -56, 11, '#1d2023', 9) + dot(364, -90, 8, '#f3eee0') + dot(366, -90, 4.5, '#1d2023')
  + p('M288-126C280-150 300-160 314-142 316-130 302-122 288-126Z', '#1d2023') + dot(300, -140, 6, '#f3eee0');
const fox = () => // faces left, trotting, about 520 x 240
  p('M196-84 210-40 196-4 176 0 214 0 238-42 236-90Z M350-90 384-46 380-6 362 0 398 0 412-52 400-104Z', '#7a3117')
  + p('M388-150C440-176 486-150 520-112 556-74 598-72 634-92 616-44 560-22 508-44 460-64 440-104 388-108Z', '#cf5f24')
  + p('M560-52C582-50 612-66 634-92 622-52 590-30 552-30 552-38 554-46 560-52Z', '#f6ecd8')
  + strokes(['M432-140C468-138 494-110 520-84', 'M428-122C456-114 480-88 506-66'], '#f0a05a', 6)
  + p('M136-150C180-176 300-176 392-160 424-140 424-104 404-84 360-66 230-66 180-74 150-90 130-120 136-150Z', '#cf5f24')
  + p('M154-104C170-74 210-72 300-70 260-90 200-92 164-124Z', '#f6ecd8')
  + strokes(['M222-154C250-158 280-156 306-150', 'M250-136C280-140 312-136 340-128', 'M320-148C346-146 366-138 380-128'], '#f0a05a', 6)
  + p('M150-104 156-52 120-26 122-10 142-14 188-50 196-90Z', '#cf5f24') + p('M156-54 120-26 122-10 142-14 176-42Z', '#33201a')
  + p('M352-86 372-40 340-10 344 2 366-2 402-38 404-96Z', '#cf5f24') + p('M369-44 340-10 344 2 366-2 394-30Z', '#33201a')
  + p('M196-152C176-120 150-96 126-108 100-108 60-112 18-124 14-134 22-138 34-140 60-150 74-174 96-184L92-226 124-196 150-232 158-190C180-182 194-168 196-152Z', '#cf5f24')
  + p('M18-124C60-112 100-108 126-108 150-98 172-116 184-134 160-132 142-140 122-134 90-128 60-140 34-140 22-138 14-134 18-124Z', '#f6ecd8')
  + p('M98-204 100-190 116-194Z M146-216 134-194 151-190Z', '#33201a') + dot(20, -132, 9, '#33201a', 8) + p('M84-158C94-168 108-166 112-156 102-152 92-152 84-158Z', '#33201a') + dot(98, -160, 2.6, '#f6ecd8');
const deer = () => // roe buck, faces left, head up, about 330 x 390
  p('M128-150 138-76 130-4 148-4 160-78 166-150Z M262-150 284-84 274-4 292-4 306-84 296-160Z', '#6f3f22')
  + p('M94-262C130-250 220-252 272-238 312-226 320-180 304-148 284-126 240-140 190-136 150-126 112-130 98-166 88-200 84-236 94-262Z', '#a9622f')
  + p('M96-168 104-80 96 0 116 0 126-80 140-140Z M272-160 272-96 254-66 262 0 280 0 282-62 304-100 308-164Z', '#a9622f')
  + p('M286-226C312-222 322-196 312-172 298-180 288-204 286-226Z', '#f6ecd8')
  + p('M84-222C76-270 74-300 66-324L104-340C116-306 140-272 164-250 140-220 110-200 84-222Z', '#a9622f')
  + p('M84-222C78-262 76-292 72-312 90-296 96-256 104-212Z', '#e2b27a')
  + p('M112-352C96-368 66-362 50-346 36-332 20-322 10-312 8-300 20-294 34-296 60-292 92-300 108-322Z', '#a9622f')
  + p('M10-312C8-300 20-294 34-296 40-304 34-314 24-320Z', '#f6ecd8') + dot(13, -311, 7, '#241812')
  + p('M104-350C116-378 144-386 156-376 152-352 130-334 108-336Z', '#a9622f') + p('M114-350C122-366 138-374 148-370 142-354 128-344 114-342Z', '#e2b27a')
  + dot(64, -336, 7, '#241812', 6) + dot(62, -338, 2, '#f6ecd8')
  + line('M86-360C78-384 84-406 78-428M81-398 62-414M82-388 98-408', '#4b3322', 9) + line('M102-360C102-384 114-402 112-424M106-392 128-406', '#4b3322', 9)
  + strokes(['M150-234C180-240 214-238 244-230', 'M134-214C160-220 186-220 210-216', 'M226-212 262-202', 'M264-184 270-160', 'M120-286C130-270 140-258 152-248'], '#d08a4c', 6);
const hog = () => { // hedgehog, faces right, about 190 x 110
  let q = ''; for (let k = 0; k < 4; k++) for (let i = 0; i <= 16; i++) { const a = Math.PI * (.98 - i / 16 * .8), r = 58 + k * 11, x = 80 + Math.cos(a) * r * 1.05, y = -26 - Math.sin(a) * r * .92; q += line(`M${(80 + Math.cos(a) * (r - 20)).toFixed(1)} ${(-26 - Math.sin(a) * (r - 20) * .9).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`, k % 2 ? '#d9bd8b' : '#5b4028', 4.5); }
  return dot(60, -4, 13, '#2e2118', 7) + dot(118, -4, 13, '#2e2118', 7) + p('M0-22C0-74 40-100 86-98 130-94 150-60 150-30 140-6 20-2 0-22Z', '#3b2a1d') + q
    + p('M128-66C152-66 176-42 194-28 196-18 180-12 160-10 134-6 116-16 118-40Z', '#d3ab78') + dot(193, -25, 7, '#1c1512') + dot(156, -40, 5, '#1c1512') + dot(128, -56, 10, '#a87d4f', 12); };
const slowworm = () => line('M0-14C60-60 100 14 160-16S250-64 300-30 380 0 420-34', '#8a5a2c', 26) + line('M0-14C60-60 100 14 160-16S250-64 300-30 380 0 420-34', '#d9a55c', 11)
  + dot(424, -38, 22, '#8a5a2c', 14, -28) + dot(430, -44, 3.6, '#1c1512') + line('M-2-12-34 0', '#8a5a2c', 14);
const bat = c => p('M0-14C6-26 10-30 12-38L18-26C22-28 26-26 30-14 60-44 96-50 128-34 112-26 106-14 104 4 90-6 78-4 68 10 58-2 46 0 36 14 28 8 22 10 15 26 8 10 2 8-6 14-16 0-28-2-38 10-48-4-60-6-74 4-76-14-82-26-98-34-66-50-30-44 0-14Z', c);
const falcon = () => // peregrine gliding, seen from below and the side, faces left; about 620 wide
  p('M-60-6C-30-60 40-120 130-150 210-176 280-176 330-160 270-150 214-116 168-66 140-30 90 0 40 10Z', '#3f4d5c')
  + p('M-30 6C-70-50-150-104-230-116-280-122-320-112-344-96-290-92-236-64-190-24-150 8-80 28-30 26Z', '#56677a')
  + strokes(['M80-104 150-60', 'M130-128 190-84', 'M180-146 228-112', 'M232-156 266-134', 'M-190-92-150-20', 'M-236-98-206-42', 'M-276-102-256-66', 'M-140-70-110 4'], '#a9bac4', 6)
  + p('M-104 30C-120 10-104-14-78-14-20-16 60-10 120 24 160 44 200 58 236 62 200 76 150 72 110 62 40 66-40 64-104 30Z', '#f3ead6')
  + p('M150 40C180 54 214 60 250 56L240 84C200 84 160 74 132 58Z', '#56677a')
  + [[-40, 14], [-14, 24], [14, 16], [40, 30], [66, 22], [90, 38], [-20, 42], [10, 44], [38, 48]].map(([x, y]) => line(`M${x} ${y}h11`, '#3f4d5c', 5)).join('')
  + p('M-104 30C-128 22-132-2-112-14-96-22-76-16-70-8-78 0-80 12-84 24-92 20-96 24-104 30Z', '#2c3743') + p('M-126 6-142 16-122 20Z', '#eab33a') + dot(-106, 0, 4.5, '#eab33a') + dot(-106, 0, 2.4, '#111');
const marbled = () => // marbled white butterfly, wings open, about 110 wide
  [1, -1].map(k => `<g transform="scale(${k} 1)">` + p('M2-4C16-40 44-52 60-44 62-22 42-2 4 4Z', '#f7f1de') + p('M2 4C28 0 48 10 46 28 32 42 10 30 2 10Z', '#f7f1de') + p('M60-44C62-30 54-16 44-8L46-24 34-26 44-46C50-48 56-47 60-44Z M18-14 30-20 28-6Z M46 28C40 36 28 36 20 30L30 22 38 26 40 12C45 16 47 22 46 28Z M12 10 22 10 16 20Z', '#22211f') + '</g>').join('') + dot(0, 2, 4, '#22211f', 18) + line('M0-16-8-32M0-16 8-32', '#22211f', 2.5);

/* ---- Plants, growing up from y = 0 ---- */
const G = ['#2f5a35', '#4a7a3a', '#6f9a3f', '#254a33', '#8fae4c'];
const daisy = (h, r, b) => line(`M0 0C${b} ${-h * .4} ${b} ${-h * .7} 0 ${-h}`, G[1], 7) + p(`M${b * .6} ${-h * .3}q30-26 50-22-10 26-50 22Z`, G[2])
  + Array.from({length: 13}, (_, i) => `<g transform="translate(0 ${-h}) rotate(${i * 27.7})">${dot(0, -r * .68, r * .2, '#fbf5e4', r * .4)}</g>`).join('') + dot(0, -h, r * .34, '#e9ab2e') + dot(-r * .07, -h - r * .07, r * .17, '#f6cf62');
const knap = (h, r, c) => line(`M0 0C${r * .3} ${-h * .5}-6 ${-h * .8} 0 ${-h + r * .5}`, G[1], 7) + p(`M4 ${-h * .35}q-34-30-60-20 18 26 60 20Z`, G[0])
  + Array.from({length: 11}, (_, i) => `<g transform="translate(0 ${-h + r * .3}) rotate(${-75 + i * 15})">${dot(0, -r * .7, r * .11, c, r * .46)}</g>`).join('') + dot(0, -h + r * .45, r * .34, '#3a3520', r * .4);
const teasel = h => line(`M0 0V${-h}M0 ${-h * .45}C24 ${-h * .5} 40 ${-h * .6} 42 ${-h * .78}`, '#7a6a35', 7) + dot(0, -h - 26, 19, '#8c5a7c', 38) + dot(42, -h * .78 - 16, 13, '#8c5a7c', 24)
  + strokes([-46, -34, -22, -10, 2].map(y => `M-15 ${-h + y}Q0 ${-h + y + 9} 15 ${-h + y}`), '#d3a6bd', 3.5) + line(`M-14 ${-h + 8}Q-32 ${-h - 20}-24 ${-h - 52}M14 ${-h + 8}Q32 ${-h - 20} 24 ${-h - 52}`, '#7a6a35', 4);
const parsley = (h, w) => line(`M0 0V${-h * .62}`, G[2], 6) + [-1, -.6, -.2, .2, .6, 1].map(k => { const x = k * w, y = -h + Math.abs(k) * h * .13; return line(`M0 ${-h * .62}Q${x * .4} ${-h * .8} ${x} ${y}`, G[2], 4) + [[-11, 2], [0, -7], [11, 2], [-5, 8], [6, 9], [0, 1]].map(([a, b]) => dot(x + a, y + b, 6.5, '#f7f3e2')).join(''); }).join('');
const poppy = (h, r) => line(`M0 0C-14 ${-h * .4} 12 ${-h * .7} 0 ${-h}`, G[1], 6) + p(`M0 ${-h + r * .5}C${-r * 1.5} ${-h + r * .5} ${-r * 1.2} ${-h - r}-4 ${-h - r * .7} ${r * 1.2} ${-h - r * 1.1} ${r * 1.5} ${-h + r * .5} 0 ${-h + r * .5}Z`, '#d2452b') + p(`M0 ${-h + r * .5}C${-r * .6} ${-h + r * .4} ${-r * .6} ${-h - r * .3} 0 ${-h - r * .3} ${r * .6} ${-h - r * .3} ${r * .6} ${-h + r * .4} 0 ${-h + r * .5}Z`, '#a92f20') + dot(0, -h + r * .2, r * .2, '#231a17');
const fern = (h, lean, c) => { let o = line(`M0 0Q${lean * .2} ${-h * .7} ${lean} ${-h}`, c, 5); for (let i = 1; i < 12; i++) { const t = i / 12, x = 2 * (1 - t) * t * lean * .2 + t * t * lean, y = -(2 * (1 - t) * t * h * .7 + t * t * h), l = h * .3 * (1 - t) + 8; for (const k of [-1, 1]) o += dot(x + k * l * .5, y - l * .14, l * .52, c, l * .15, -k * 18); } return o; };
const grass = (x0, x1, y, h, n, cs) => { let o = ''; for (let i = 0; i < n; i++) { const x = R(x0, x1), k = h * R(.5, 1), b = R(-.35, .35) * k; o += `<path d="M${(x - 5).toFixed(0)} ${y}Q${(x + b * .2).toFixed(0)} ${(y - k * .6).toFixed(0)} ${(x + b).toFixed(0)} ${(y - k).toFixed(0)}Q${(x + b * .2 + 7).toFixed(0)} ${(y - k * .5).toFixed(0)} ${(x + 6).toFixed(0)} ${y}Z" fill="${cs[R(0, cs.length) | 0]}"/>`; } return o; };
const tree = (x, y, k, c, c2) => at(x, y, k, line('M0 0V-60M0-30-18-52M0-38 18-60', '#4b3a2a', 9) + dot(0, -92, 44, c, 50) + dot(-28, -72, 28, c, 28) + dot(30, -74, 28, c, 28) + strokes(['M-20-108Q-8-120 8-118', 'M-34-80Q-24-92-10-92', 'M10-86Q24-92 34-82', 'M-6-66Q6-72 16-66'], c2, 6));

/* ---- The Avon gable (5.5 m): only a strip of meadow along the bottom of the boards, clear of the sign, bat boxes and notice ---- */
export const GW = 1375, GH = 300;
export function gable() {
  s = 23;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${GW}" height="${GH}" viewBox="0 0 ${GW} ${GH}"><defs><filter id="hand" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#hand)">`;
  o += p('M-20 236C120 190 300 214 470 176 640 130 800 128 960 168 1120 200 1260 186 1400 200V320H-20Z', '#7d9e4c') + p('M-20 262C200 222 420 250 640 222 900 196 1100 250 1400 232V320H-20Z', '#3f6d35');
  o += grass(-10, GW + 10, 310, 90, 190, G);
  const plant = (x, inner) => at(x, 306, 1, inner, 0, R(-6, 6));
  for (const [x, h, r] of [[60, 120, 34], [455, 170, 40], [700, 205, 44], [905, 150, 38], [1180, 140, 38], [1320, 120, 34]]) o += plant(x, daisy(h, r, R(-20, 20)));
  for (const [x, h, r] of [[150, 110, 36], [390, 130, 38], [560, 150, 42], [1040, 180, 44], [1240, 130, 38]]) o += plant(x, knap(h, r, '#a3428a'));
  for (const [x, h, r] of [[240, 90, 26], [630, 110, 28], [970, 100, 28], [1110, 95, 26]]) o += plant(x, poppy(h, r));
  o += plant(830, parsley(225, 62)) + plant(320, parsley(120, 46)) + plant(500, teasel(120)) + at(1140, 74, .8, marbled(), 0, 16);
  return o + '</g></svg>';
}

/* ---- Whole wall ---- */
export function art() {
  s = 11;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
  <linearGradient id="sky"><stop offset="0" stop-color="#16304a"/><stop offset=".2" stop-color="#24506a"/><stop offset=".265" stop-color="#8a9a9a"/><stop offset=".325" stop-color="#eac9a0"/><stop offset=".55" stop-color="#f6e4bf"/><stop offset=".78" stop-color="#f7d58d"/><stop offset="1" stop-color="#f3c878"/></linearGradient>
  <linearGradient id="far"><stop offset="0" stop-color="#1f4350"/><stop offset=".3" stop-color="#567a78"/><stop offset=".6" stop-color="#a9bd92"/><stop offset="1" stop-color="#b8bf7c"/></linearGradient>
  <linearGradient id="mid"><stop offset="0" stop-color="#18362f"/><stop offset=".3" stop-color="#3a6246"/><stop offset="1" stop-color="#7d9e4c"/></linearGradient>
  <linearGradient id="near"><stop offset="0" stop-color="#122a24"/><stop offset=".3" stop-color="#274b30"/><stop offset="1" stop-color="#3f6d35"/></linearGradient>
  <filter id="hand" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#hand)">
  <rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" fill="url(#sky)"/>`;
  // night: moon, stars. Day: sun with painted rays
  o += p('M262 50C160 46 134 196 236 212 280 218 318 192 330 164 262 186 206 122 262 50Z', '#f4ecd2');
  for (let i = 0; i < 46; i++) { const x = R(60, 960), y = R(16, 270); if (Math.hypot(x - 250, y - 128) > 105) o += dot(x, y, R(2, 5), '#f4ecd2'); }
  for (let i = 0; i < 22; i++) o += `<path d="M0-150 9-225-9-225Z" fill="#ec9b3c" transform="translate(3110 176) rotate(${i * 16.36})"/>`;
  o += dot(3110, 176, 132, '#ec9b3c') + dot(3110, 176, 104, '#f3b552');
  // the Avon Gorge, then hills, then the meadow
  o += p('M-20 340C140 300 260 250 420 262 560 270 660 330 800 330 960 326 1040 262 1200 270 1340 280 1420 350 1580 352 1760 352 1860 300 2040 306 2220 312 2300 350 2460 336 2640 318 2760 268 2960 282 3160 296 3300 270 3520 258V520H-20Z', 'url(#far)');
  for (let x = 1090; x < 1330; x += 34) o += line(`M${x} ${290 + Math.abs(x - 1200) * .12}l${R(-10, 10)} ${R(24, 50)}`, '#cfcfae', 7);
  for (let x = 2790; x < 3300; x += 42) o += line(`M${x} ${304 + R(-4, 8)}l${R(-12, 12)} ${R(20, 44)}`, '#dcd59e', 7);
  // the tidal Avon winding through
  o += p('M1700 484C1660 440 1760 420 1850 404 1930 390 1900 374 1850 362L1900 360C1980 372 2000 392 1950 410 1880 432 1850 450 1920 484Z', '#7fb0b4') + strokes(['M1742 452 1800 440', 'M1800 424 1880 406', 'M1790 470 1850 462'], '#d6e8df', 5);
  o += p('M-20 400C180 370 380 400 620 392 860 384 1040 408 1260 404 1460 400 1600 420 1720 440V500H-20Z M1880 460C2040 410 2200 390 2440 396 2700 400 2860 370 3080 380 3260 388 3400 370 3520 364V500H1880Z', 'url(#mid)');
  for (const [x, y, k] of [[90, 398, 1.15], [780, 396, .8], [850, 398, 1.05], [1030, 404, .7]]) o += tree(x, y, k, '#1d4238', '#3f6f5a');
  for (const [x, y, k] of [[2080, 412, .75], [2150, 408, 1], [2420, 402, .8], [3440, 372, 1.25]]) o += tree(x, y, k, '#5e8a3e', '#a7c25c');
  // lettering: the Trust's name in plain capitals, not its logo
  const t = (y, size, sp, txt, c) => `<text x="1745" y="${y}" text-anchor="middle" font-family="Carlito" font-weight="700" font-size="${size}" letter-spacing="${sp}" fill="${c}">${txt}</text>`;
  o += t(160, 128, 7, 'AVON WILDLIFE TRUST', '#1f4434') + t(228, 58, 4, 'Bennett’s Patch &amp; White’s Paddock', '#a8472a');
  // sky life
  for (const [x, y, k, r] of [[470, 86, .9, -8], [640, 170, .62, 10], [800, 74, .72, -14], [430, 214, .5, 12], [950, 206, .46, -6]]) o += at(x, y, k * 1.15, bat(x < 700 ? '#0a1722' : '#132530'), 0, r);
  o += at(3080, 178, .8, falcon(), 0, -6);
  // ground and animals, with grass drawn over their feet
  o += p(`M-20 452C300 432 700 446 1100 440 1500 450 1650 470 1900 470 2300 440 2900 444 3520 432V${BOARD + 6}H-20Z`, 'url(#near)');
  o += at(330, 456, 1.14, badger()) + at(880, 458, 1, hog()) + at(1130, 460, .9, fox()) + at(1950, 456, .9, slowworm()) + at(2480, 466, 1.02, deer());
  const dark = ['#17352b', '#1f4634', '#2f5d42', '#3f7350'], lit = G;
  o += grass(-10, 1050, 490, 52, 200, dark) + grass(1000, 1720, 490, 50, 150, ['#2a5236', '#3d6e3c', '#5d8a42']) + grass(1720, 1960, 490, 74, 50, lit) + grass(1940, 2340, 490, 38, 80, lit) + grass(2330, 3510, 490, 74, 250, lit);
  const plant = (x, inner, r = R(-7, 7)) => at(x, 490, 1, inner, 0, r);
  // night flowers are few and pale; the meadow gets thicker and brighter towards the sun
  for (const [x, h, l] of [[70, 190, -60], [130, 150, 60], [215, 120, -50], [40, 130, 30]]) o += plant(x, fern(h, l, '#3f7a5a'));
  for (const [x, h] of [[180, 150], [290, 118]]) o += plant(x, parsley(h, 50));
  for (const [x, h, r] of [[1690, 120, 34], [1870, 150, 38], [2340, 165, 42], [2440, 120, 34], [2900, 190, 46], [3010, 140, 38], [3330, 200, 48], [3430, 150, 40]]) o += plant(x, daisy(h, r, R(-20, 20)));
  for (const [x, h, r] of [[1640, 150, 44], [1830, 110, 38], [2290, 185, 42], [2395, 185, 48], [2855, 140, 42], [3090, 165, 48], [3260, 140, 44], [3480, 190, 46]]) o += plant(x, knap(h, r, x % 20 ? '#a3428a' : '#8e3f9e'));
  for (const [x, h, r] of [[1780, 90, 24], [2405, 95, 27], [2950, 105, 30], [3150, 120, 32], [3380, 100, 28]]) o += plant(x, poppy(h, r));
  for (const [x, h] of [[2215, 165], [3045, 200], [3210, 215]]) o += plant(x, teasel(h));
  for (const [x, h] of [[1590, 120], [2830, 215], [3300, 160]]) o += plant(x, parsley(h, 58));
  for (const [x, y, k, r] of [[2330, 262, 1, 18], [2130, 290, .72, -20], [2890, 218, .86, 24], [3400, 190, 1.1, -16]]) o += at(x, y, k, marbled(), 0, r);
  // planks: a wildlife pond, dark at the night end
  o += `<rect x="-20" y="${BOARD}" width="${W + 40}" height="230" fill="url(#pond)"/><defs><linearGradient id="pond"><stop offset="0" stop-color="#10273a"/><stop offset=".35" stop-color="#1f5560"/><stop offset="1" stop-color="#3d8583"/></linearGradient></defs>`;
  for (let i = 0; i < 95; i++) { const x = R(0, W), y = R(BOARD + 22, H - 12), l = R(30, 110); o += line(`M${x} ${y}q${l / 4}-9 ${l / 2} 0t${l / 2} 0`, x < 1100 ? '#3f7083' : '#8cc0b4', 5); }
  for (const x of [240, 700, 1290, 1420, 2010, 2130, 2620, 3120, 3230]) { const y = R(560, 640), k = R(.8, 1.2); o += at(x, y, k, p('M0 0 62-14C54 22-54 26-62 0-56-26 40-30 60-18Z', x < 1100 ? '#2f6650' : '#6fa04a') + (x % 4 ? '' : Array.from({length: 7}, (_, i) => `<g transform="translate(-6-10) rotate(${-75 + i * 25})">${dot(0, -20, 7, '#fbf0e6', 20)}</g>`).join('') + dot(-6, -14, 8, '#eab33a'))); }
  return o + '</g></svg>';
}
