// Draws the elements:  node elements/render.mjs
//   node elements/render.mjs --flyer path/to/event.json --out folder    a flyer for another event
//   node elements/render.mjs --slides path/to/event.json next.json --out folder
//   node elements/render.mjs --only linkedin    just the ones whose name starts that way
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { launch, BASE, DESIGN } from '../lib/browser.mjs';
import { check } from '../lib/check.mjs';
import { LOGO } from '../templates/logo.mjs';
import { SIZES, COVERS, header, pageCover, profileCover, linkPreview, avatar, cover, flyer, titleSlide, closingSlide } from './draw.mjs';

const args = process.argv.slice(2), take = (name, n = 1) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, n + 1).slice(1); };
const load = file => JSON.parse(readFileSync(path.resolve(file), 'utf8')), fixture = name => load(path.join(DESIGN, '..', 'fixtures', `${name}.json`)), o = { base: BASE };
const out = path.resolve(take('--out')?.[0] ?? path.join(DESIGN, 'elements')), oneFlyer = take('--flyer'), oneDeck = take('--slides', 2);
const edge = (s, m, min, more) => ({ x0: m, x1: s.w - m, y0: m, y1: s.h - m, min, ...more });
const FLYER = edge(SIZES.flyer, 38, 34, { paper: 'rgb(255, 255, 255)' }), SLIDE = edge(SIZES.slide, 34, 40);

const jobs = [], only = take('--only')?.[0];
const add = (file, size, html, limit, scale = 1, pdf) => { if (!only || file.startsWith(only)) jobs.push({ file, size, html, limit, scale, pdf }); };
if (oneFlyer) add('flyer', SIZES.flyer, flyer(load(oneFlyer[0]), o), FLYER, 2, true);
if (oneDeck) { add('slide-title', SIZES.slide, titleSlide(load(oneDeck[0]), o), SLIDE); add('slide-closing', SIZES.slide, closingSlide(load(oneDeck[1]), o), SLIDE); }
if (!oneFlyer && !oneDeck) {
  add('x-header', SIZES.header, header(o), { x0: 430, x1: 1110, y0: 150, y1: 415, min: 38, logo: false }); // what X shows on every screen
  add('linkedin-page-cover', SIZES.page, pageCover(o), { x0: 455, x1: 1380, y0: 38, y1: 218, min: 36, logo: false }, 2);
  add('linkedin-profile-background', SIZES.profile, profileCover(o), { x0: 600, x1: 1500, y0: 44, y1: 356, min: 42, logo: false }, 2);
  add('link-preview', SIZES.link, linkPreview(o), { x0: 46, x1: 1154, y0: 46, y1: 612, min: 38 });
  if (LOGO === 'bc') add('profile-picture', SIZES.avatar, avatar(o), null); // the current logo's pictures are in logo/
  for (const [name, word] of Object.entries(COVERS)) add(`highlight-${name}`, SIZES.cover, cover(word, o), null);
  add('flyer', SIZES.flyer, flyer(fixture('event'), o), FLYER, 2, true);
  add('slide-title', SIZES.slide, titleSlide(fixture('event'), o), SLIDE);
  add('slide-closing', SIZES.slide, closingSlide(fixture('reminder'), o), SLIDE);
}
const chrome = await launch(); let bad = 0;
await chrome.each(jobs, async ({ file, size, html, limit, scale, pdf }) => {
  const { problems } = await chrome.shoot(html, { ...size, scale, out: path.join(out, `${file}.png`), also: limit ? p => check(p, limit) : null });
  if (pdf) { const p = await chrome.open(html, size); writeFileSync(path.join(out, `${file}.pdf`), await p.pdf({ width: '8.5in', height: '11in', printBackground: true, scale: 96 * 8.5 / size.w, pageRanges: '1' })); await p.close(); }
  if (problems.length) { bad++; console.error(`${file}\n  ${problems.join('\n  ')}`); }
});
await chrome.close();
console.log(`${jobs.length} elements in ${path.relative(process.cwd(), out) || '.'}, ${bad ? `${bad} with problems` : 'no problems found'}.`);
process.exitCode = bad ? 1 : 0;
