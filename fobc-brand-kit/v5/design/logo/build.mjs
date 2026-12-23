// Draws every file in this folder from two sources, so they cannot drift apart: the letters in
// ../templates/logo.mjs and the outlined name in name.mjs.
//
//   node logo/build.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, DESIGN } from '../lib/browser.mjs';
import { C } from '../templates/page.mjs';
import { MARK, TINY } from '../templates/logo.mjs';
import { CAP, FIRST, SECOND } from './name.mjs';

const out = path.join(DESIGN, 'logo'), NAME = 'Fintech of Boston College', put = (file, text) => { mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); writeFileSync(path.join(out, file), text); };
// Grow an outline k times and move it. Only M is absolute; everything after it is relative.
const place = (d, k, dx, dy) => d.replace(/([Mhvclz])([^Mhvclz]*)/g, (_, c, args) => { const n = (args.match(/-?\d+/g) ?? []).map(v => v * k); if (c === 'M') { n[0] += dx; n[1] += dy; } return c + n.join(' ').replace(/ -/g, '-'); });
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><title>${NAME}</title>${body}</svg>\n`, shape = (d, fill) => `<path fill="${fill}" d="${d}"/>`;

// The lockups are drawn at the name's own scale, so every coordinate stays a whole number.
const side = 1600, gap = 400, up = FIRST.up - CAP, name = place(FIRST.d, 1, side + gap, up + CAP) + place(SECOND.d, 1, side + gap, up + side);
const horizontal = (mark, word) => [side + gap + SECOND.w, up + side + SECOND.down, shape(place(MARK.d, side / 64, 0, up), mark) + shape(name, word)];
const S = 3200, first = S + 700 + CAP, second = first + 1080, under = place(FIRST.d, 1, 0, first) + place(SECOND.d, 1, 0, second);
const stacked = (mark, word) => [SECOND.w, second + SECOND.down, shape(place(MARK.d, S / 64, 0, 0), mark) + shape(under, word)];
const symbol = mark => [64, 64, shape(MARK.d, mark)];

const COLORS = { 'on-light': [C.maroon, C.ink], 'on-dark': [C.lit, C.paper], 'on-gold': [C.deep, C.deep], black: ['#000000', '#000000'], white: ['#ffffff', '#ffffff'] }, SHAPES = { symbol, horizontal, stacked }, files = {};
for (const [s, draw] of Object.entries(SHAPES)) for (const [c, [mark, word]] of Object.entries(COLORS)) { const f = files[`${s}-${c}`] = draw(mark, word); put(`svg/fobc-${s}-${c}.svg`, svg(...f)); }

// The browser tab: 16 squares with the corners off, on its own ground because tabs can be light or dark.
const tile = `<path fill="${C.maroon}" d="M1 0h14v1h1v14h-1v1h-14v-1h-1v-14h1z"/>` + shape(place(TINY.d, 1, 1, 1), C.lit);
put('favicon.svg', svg(16, 16, tile));

const chrome = await launch();
async function png(file, w, h, body, view, ground = 'transparent') {
  const p = await chrome.open(`<!doctype html><title>${NAME}</title><style>html,body{margin:0;background:${ground}}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}">${body}</svg>`, { w, h });
  writeFileSync(path.join(out, file), await p.screenshot({ omitBackground: ground === 'transparent', clip: { x: 0, y: 0, width: w, height: h } })); await p.close();
}
mkdirSync(path.join(out, 'png'), { recursive: true });
for (const c of ['on-light', 'on-dark']) {
  await png(`png/fobc-symbol-${c}.png`, 1024, 1024, files[`symbol-${c}`][2], '0 0 64 64');
  const [w, h, body] = files[`horizontal-${c}`], W = 2560; await png(`png/fobc-horizontal-${c}.png`, W, Math.ceil(W * h / w), body, `0 0 ${w} ${h}`);
}
await png('favicon-32.png', 32, 32, tile, '0 0 16 16');
await png('apple-touch-icon.png', 180, 180, `<path fill="${C.maroon}" d="M0 0h180v180h-180z"/>` + shape(place(MARK.d, 2, 26, 26), C.lit), '0 0 180 180', C.maroon);
// Profile pictures: the letters take up two thirds, so the circle that every app cuts never touches them.
// The board's Telegram group is the same picture with its colors reversed, so nobody writes in the wrong chat.
const PICTURES = [['instagram.png', 1080, 11], ['x.png', 800, 8], ['telegram-members.png', 2048, 21], ['telegram-eboard.png', 2048, 21, C.lit, C.deep]];
for (const [file, px, k, ground = C.maroon, mark = C.lit] of PICTURES) { const o = (px - 64 * k) / 2; await png(file, px, px, `<path fill="${ground}" d="M0 0h${px}v${px}h-${px}z"/>` + shape(place(MARK.d, k, o, o), mark), `0 0 ${px} ${px}`, ground); }
await chrome.close();
console.log('logo/ drawn.');
