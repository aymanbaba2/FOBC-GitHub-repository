// The whole kit on one sheet:  node overview.mjs  ->  overview.png
// Everything on it is drawn by the real templates from the real fixtures, so it cannot go stale.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { launch, BASE, DESIGN } from './lib/browser.mjs';
import { C, rect, text, lines, blk, logo, page, r2 } from './templates/page.mjs';
import { wrap } from './templates/text.mjs';
import { FORMATS, render } from './templates/index.mjs';
import { LOGO } from './templates/logo.mjs';
import { SIZES, COVERS, header, avatar, cover, flyer, titleSlide, closingSlide } from './elements/draw.mjs';

const W = 3840, H = 2400, M = 60, GAP = 36, LABEL = 54, data = name => JSON.parse(readFileSync(path.join(DESIGN, '..', 'fixtures', `${name}.json`), 'utf8')), o = { base: BASE };
// A finished picture, or part of one, at any size.
const show = (html, x, y, w, h, [vx, vy, vw, vh]) => `<svg x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" viewBox="${vx} ${vy} ${vw} ${vh}">${/<svg[^>]*>([\s\S]*)<\/svg>/.exec(html)[1]}</svg>`;
const post = (name, format, n, x, y, w, view) => { const s = FORMATS[format], v = view ?? [0, 0, s.w, s.h]; return show(render(data(name), { format, page: n, ...o }), x, y, w, w * v[3] / v[2], v); };
let clips = 0;
const round = (html, cx, cy, r, view) => { const id = `round${++clips}`; return `<clipPath id="${id}"><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r}"/></clipPath><g clip-path="url(#${id})">${show(html, cx - r, cy - r, r * 2, r * 2, view)}</g>`; };
const label = (t, x, y) => text(t, x, y + 32, { cut: 'sans500', size: 32, fill: C.ink });
let b = '', y = M;

// Left: the profile. Highlight covers in circles, then nine posts cropped the way Instagram crops them.
const tile = (H - M * 2 - LABEL * 2 - 240 - GAP - 16) / 3, tw = tile * 1012 / 1350, left = tw * 3 + 16, words = Object.values(COVERS);
b += label('Highlight covers', M, y); y += LABEL;
words.forEach((word, i) => { b += round(cover(word, o), M + 120 + i * (left - 240) / (words.length - 1), y + 120, 120, [0, 420, 1080, 1080]); }); y += 240 + GAP;
b += label('Nine posts on the profile', M, y); y += LABEL;
['event', 'portfolio', 'people', 'movers', 'recap', 'asset', 'change', 'explainer', 'recruit'].forEach((name, i) => { b += post(name, 'feed', 1, M + i % 3 * (tw + 8), y + Math.floor(i / 3) * (tile + 8), tw, [34, 0, 1012, 1350]); });

// Right: a story and the flyer.
const side = (H - M * 2 - LABEL * 2 - GAP) / (1920 / 1080 + 1650 / 1275), rx = W - M - side;
b += label('Story', rx, M) + post('reminder', 'story', 1, rx, M + LABEL, side) + label('Campus flyer', rx, H - M - side * 1650 / 1275 - LABEL) + show(flyer(data('event'), o), rx, H - M - side * 1650 / 1275, side, side * 1650 / 1275, [0, 0, SIZES.flyer.w, SIZES.flyer.h]);

// Middle: the banner, the idea, how to read a post, a carousel, the wide pictures, color and type.
const mx = M + left + M, mw = rx - M - mx, hh = mw / 3, k = mw / 1500, r = 166; y = M;
b += show(header(o), mx, y, mw, hh, [0, 0, 1500, 500]) + `<circle cx="${r2(mx + 226 * k)}" cy="${r2(y + hh)}" r="${r + 10}" fill="${C.line}"/>` + round(avatar(o), mx + 226 * k, y + hh, r, [0, 0, 1080, 1080]); y += hh;
const say = wrap('Sentences take the room they need. Dates, figures, tickers and names stretch to fill the rest, so every post is exactly full.', { cut: 'sans400', size: 38, w: mw - 440 * k, lead: 1.36 });
b += text('The words are the chart.', mx + 440 * k, y + 132, { cut: 'serif400', size: 112, track: -.022 }) + lines(say, mx + 440 * k, y + 178); y += 178 + say.height + 50;

const cw = (mw - 24 * 3) / 4, ch = Math.round(cw * 661 / 1080), part = (name, ground, from, to) => (x, y) => { const h = cw * (to - from) / 1080, gap = (ch - h) / 2, lid = gap > 1 ? gap + 1.5 : 0; return rect(x, y, cw, ch, ground) + post(name, 'feed', 1, x, y + gap, cw, [0, from, 1080, to - from]) + rect(x, y, cw, lid, ground) + rect(x, y + ch - lid, cw, lid, ground); };
const rules = [['Dates', 'Tall is coming, flat is over', (x, y) => rect(x, y, cw, ch, C.lit) + blk('DEC 3', x + 22, y + 22, cw - 44, ch - 44 - 46, C.deep) + blk('OCT 26', x + 22, y + ch - 22 - 28, cw - 44, 28, C.deep)],
  ['The book', 'Area is share of the book', part('portfolio', C.paper, 509, 1170)], ['The week', 'Width is 7 days against ETH', part('movers', C.night, 492, 1148)], ['One position', 'Height is the price in ETH', part('asset', C.lit, 436, 922)]];
rules.forEach(([name, rule, draw], i) => { const x = mx + i * (cw + 24); b += draw(x, y) + text(name, x, y + ch + 44, { cut: 'sans600', size: 30 }) + text(rule, x, y + ch + 82, { cut: 'sans400', size: 26 }); }); y += ch + 82 + GAP + 8;

const steps = 5, sw = (mw - 8 * (steps - 1)) / steps;
b += label('A carousel: the floor rises as you swipe', mx, y); y += LABEL;
for (let i = 0; i < steps; i++) b += post('explainer', 'feed', i + 1, mx + i * (sw + 8), y, sw); y += sw * 1.25 + GAP;

const vw = (mw - 24 * 2) / 3, vh = vw * 9 / 16, full = [0, 0, SIZES.slide.w, SIZES.slide.h];
b += label('X post', mx, y) + label('First slide', mx + vw + 24, y) + label('Last slide', mx + (vw + 24) * 2, y); y += LABEL;
b += post('asset-down', 'x', 1, mx, y, vw) + show(titleSlide(data('event'), o), mx + vw + 24, y, vw, vh, full) + show(closingSlide(data('reminder'), o), mx + (vw + 24) * 2, y, vw, vh, full); y += vh + GAP;

const rest = H - M - y, cx = mx + mw * .62, wide = mw * .62 * .19, thin = (mw * .62 - wide * 3) / 3; let x = mx;
for (const [name, hex, ink, w, word, sign] of [['Gold', C.lit, C.ink, wide, 'Up'], ['Maroon', C.maroon, C.paper, wide, 'Down'], ['Stone', C.stone, C.ink, wide, 'ETH'], ['Deep', C.deep, C.paper, thin], ['Paper', C.paper, C.ink, thin, null, C.maroon], ['Night', C.night, C.paper, thin, null, C.lit]]) {
  b += rect(x, y, w, rest, hex) + (word ? blk(word, x + 20, y + 20, w - 40, rest - 40 - 92, word === 'Up' ? C.deep : ink, { force: true }) : '') + (sign && (LOGO !== 'bc' || name === 'Paper') ? logo(x + 20, y + 20 + 45, 90, BASE, sign) : '') + text(name, x + 20, y + rest - 52, { cut: 'sans600', size: 28, fill: ink }) + text(hex, x + 20, y + rest - 20, { cut: 'sans400', size: 24, fill: ink }); x += w; }
const tx = cx + 40, fw = mx + mw - tx; b += blk('FOBC Block', tx, y, fw, rest - 168, C.deep) + text('Source Serif 4', tx, y + rest - 82, { cut: 'serif400', size: 66, track: -.01 }) + text('Geist', tx, y + rest - 4, { cut: 'sans600', size: 56 });

const chrome = await launch(), { problems } = await chrome.shoot(page({ w: W, h: H, bg: C.line, base: BASE, title: 'FOBC brand kit, version 5', body: b }), { w: W, h: H, out: path.join(DESIGN, 'overview.png') });
await chrome.close();
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; } else console.log('overview.png drawn, no problems found.');
