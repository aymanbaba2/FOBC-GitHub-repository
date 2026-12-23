// The stories that fill Instagram's five highlights:  node v5/posts/2026-12-23-highlights/draw.mjs
//
//   --live         first fetch today's portfolio figures into book.json, for the Book stories
//   --only book    draw one highlight
//
// Each highlight answers one question, and its last story says where to go. Next, Book, How, Who, Join.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { launch, BASE } from '../../design/lib/browser.mjs';
import { check, LIMITS } from '../../design/lib/check.mjs';
import { C, rect, text, lines, blk, lying, photo, page } from '../../design/templates/page.mjs';
import { fit, wrap, cap, under } from '../../design/templates/text.mjs';
import { frame, head, strip } from '../../design/templates/frame.mjs';
import { render } from '../../design/templates/index.mjs';
import { portfolio } from '../../design/templates/book.mjs';
import { explainer } from '../../design/templates/club.mjs';

const here = path.dirname(new URL(import.meta.url).pathname), KIT = path.resolve(here, '../../..'), args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const F = frame('story'), { M, IN, end, pad, w: W } = F, TITLE = { cut: 'serif400', lead: .95, track: -.022 }, LEGAL = 'Educational portfolio. Not investment advice.';
const at = p => `bcfintech.org/${p}`, sign = (url, o) => strip(F, BASE, url, o), steps = list => list.map(([title, text], i) => ({ n: i + 1, title, text }));
const story = data => render(data, { format: 'story', base: BASE }), sheet = (title, body) => page({ w: W, h: F.h, base: BASE, title, body });

// ---- What the stories say ------------------------------------------------------------------
const KINDS = [['SPEAKERS', 'People who work in finance and technology.'], ['WORKSHOPS', 'Hands-on, like running an AI model on a Mac.'], ['PITCHES', 'Teams bring an idea to the Executive Board.']];
// Newest first. The names are from the Events page, with the two pitch nights cut short.
const PAST = [['OCT 26', 'Pitch Review'], ['OCT 19', 'Pitch Teams'], ['OCT 5', 'LLMs on Your Mac'], ['SEP 17', 'Blockchain as Financial Infrastructure'], ['SEP 14', 'Opening the semester with Coinbase']];
const TOPICS = [[1, 'DIGITAL ASSETS'], [1.35, 'AI', 'PAYMENTS'], [1, 'CAPITAL MARKETS']];
// From the Team page. Ask an officer before posting their portrait.
const TEAM = [
  { name: 'Ayman Baba', role: 'President', line: 'Leads FOBC and its Investment Committee. Studies finance at the Carroll School.', photo: 'ayman-baba' },
  { name: 'Nicholas Sarubbe', role: 'Co-President', line: 'Studies finance at the Carroll School. Incoming corporate banking analyst.', photo: 'nicholas-sarubbe' },
  { name: 'Daniel Connelly', role: 'Treasurer', line: 'Studies at the Carroll School. Runs club finances and keeps the books.', photo: 'daniel-connelly' },
  { name: 'Jack Brogan', role: 'Vice President', line: 'Studies human-centered engineering, with a finance minor. Quantitative research intern.', photo: 'jack-brogan' },
  { name: 'Jack Houck', role: 'Director of Research', line: 'Studies mathematics and computer science, and coordinates Investment Committee research.', photo: 'jack-houck' },
].map(o => ({ ...o, photo: `../../../public/assets/team/${o.photo}.webp` }));
const SEATS = [['Head of Education', 'Want to run workshops?'], ['Head of Marketing & Community', 'Good with words or people?']];
const MEMBER = { type: 'explainer', series: 'Join', title: 'How membership works', url: at('join'), disclaimer: LEGAL, steps: steps([
  ['Sign up', 'A short form on our website. It takes under a minute.'],
  ['Show up', 'Every event is open. No background required.'],
  ['Pitch', 'Any member can pitch for the educational portfolio.'],
  ['Vote', 'Apply each semester to the Investment Committee.']]) };

// ---- The stories that no template draws ------------------------------------------------------
// The sentence runs straight into its last word, and the word takes the room.
function soon() {
  const h = head(F, 'Next', 'Spring semester', C.lit), f = fit('New meeting times for spring are coming', { ...TITLE, w: IN, h: 420, max: 150 }), y = Math.round(h.y + 52 + f.height + under(f, pad + 10));
  return sheet('New meeting times for spring are coming soon', rect(0, 0, W, y, C.maroon) + rect(0, y, W, end - y, C.lit) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + blk('SOON', M, y + pad, IN, end - y - pad * 2, C.deep) + sign(at('chat'), { note: 'Join the chat to hear first' }));
}
function kinds() {
  const h = head(F, 'Next', 'Spring semester', C.maroon), f = fit('What returns in spring', { ...TITLE, w: IN, max: 150, lines: 2 }), y = Math.round(h.y + 52 + f.height + under(f, 58)), g = 6, H = (end - y - g * (KINDS.length - 1)) / KINDS.length;
  return sheet('What returns in spring', rect(0, 0, W, end, C.paper) + h.svg + lines(f, M, h.y + 52) + KINDS.map(([word, say], i) => { const Y = y + i * (H + g), t = wrap(say, { cut: 'sans500', size: 42, w: IN, lead: 1.24 }), ty = Y + H - 38 - t.height; return rect(0, Y, W, i === KINDS.length - 1 ? end - Y : H, C.lit) + blk(word, M, Y + 36, IN, ty - 30 - Y - 36, C.deep) + lines(t, M, ty); }).join('') + sign(at('events'), { legal: LEGAL }));
}
// What is over lies flat, and the longer ago it was, the flatter it lies.
function strata() {
  const h = head(F, 'Next', 'Fall 2026', C.lit), f = fit('Missed one? The slides are online.', { ...TITLE, w: IN, max: 124, lines: 2 }), y = Math.round(h.y + 52 + f.height + under(f, pad + 4)), size = 46, c = cap('serif500', size);
  const flat = PAST.map((_, i) => 92 - i * 13), gap = (end - y - pad * 2 - flat.reduce((a, v) => a + v, 0) - PAST.length * (c + 20)) / (PAST.length - 1); let Y = y + pad;
  return sheet('Meeting materials from fall 2026', rect(0, 0, W, y, C.maroon) + rect(0, y, W, end - y, C.lit) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + PAST.map(([day, title], i) => {
    const svg = blk(day, M, Y, IN, flat[i], C.deep, lying(day, IN, flat[i] / 5.6)) + text(title, M, Y + flat[i] + 20 + c, { cut: 'serif500', size, fill: C.ink }); Y += flat[i] + 20 + c + gap; return svg;
  }).join('') + sign(at('events'), { legal: LEGAL }));
}
// Stone is ETH, and what we started with.
function start() {
  const h = head(F, 'The book', 'Since October 2024', C.lit), f = fit('We run a live portfolio', { ...TITLE, w: IN, max: 150, lines: 2 }), p = wrap('Members research and pitch. The Investment Committee and Executive Board vote.', { cut: 'sans400', size: 44, w: IN, lead: 1.32 });
  const py = h.y + 52 + f.height + under(f, 44), y = Math.round(py + p.height + pad + 8), t = wrap('What we started with', { cut: 'sans600', size: F.fact, w: IN }), ty = end - pad - t.height;
  return sheet('We run a live portfolio. It started with 40 ETH.', rect(0, 0, W, y, C.maroon) + rect(0, y, W, end - y, C.stone) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + lines(p, M, py, { fill: C.paper }) + blk('40 ETH', M, y + pad, IN, ty - 40 - y - pad, C.ink) + lines(t, M, ty) + sign(at('portfolio'), { legal: LEGAL }));
}
// The three colors of every portfolio post, stacked in the order they mean.
function ruler() {
  const h = head(F, 'The book', 'How to read it', C.maroon), f = fit('Every return is measured in ETH', { ...TITLE, w: IN, max: 128, lines: 2 }), p = wrap('We started with ETH, and our mandate is to outperform it.', { cut: 'sans400', size: 44, w: IN, lead: 1.32 });
  const py = h.y + 52 + f.height + under(f, 58), y = Math.round(py + p.height + pad + 8), mid = 150, big = (end - y - mid - 12) / 2, col = 400, tx = M + 444, tw = W - M - tx;
  const floor = (word, say, Y, H, bg, ink, fg) => { const s = wrap(say, { cut: 'sans500', size: 42, w: tw, lead: 1.24 }), top = Math.min(pad, H * .22); return rect(0, Y, W, H, bg) + blk(word, M, Y + top, col, H - top * 2, ink) + lines(s, tx, Y + (H - s.height) / 2, { fill: fg }); };
  return sheet('How to read our returns', rect(0, 0, W, y, C.paper) + h.svg + lines(f, M, h.y + 52) + lines(p, M, py) + floor('UP', 'Gained on ETH since we bought it.', y, big, C.lit, C.deep, C.ink) + floor('ETH', 'ETH itself, always at zero.', y + big + 6, mid, C.stone, C.ink, C.ink) + floor('DOWN', 'Lost to ETH since we bought it.', y + big + mid + 12, big, C.maroon, C.paper, C.paper) + sign(at('portfolio'), { legal: LEGAL }));
}
const table = d => sheet('Every position, up or down', portfolio(d, F, BASE, 3));
// Each tap climbs one floor: the feed's pages, on a story's paper.
const CLIMB = { ...F, story: false, format: 'feed' }, mark = () => blk('FOBC', M, end + F.strip + 26, IN, 420, C.line, { o: 'data-deco=""' });
const climb = (d, n) => sheet(d.title, explainer(d, CLIMB, BASE, n) + mark());
// What the club is about: the topics fill their floors, and the two short words share one.
function topics() {
  const h = head(F, 'Who we are', null, C.lit), f = fit('Students who learn markets by working in them', { ...TITLE, w: IN, h: 400, max: 132 }), y = Math.round(h.y + 52 + f.height + under(f, pad + 8)), g = 6, all = end - y - g * (TOPICS.length - 1), sum = TOPICS.reduce((a, t) => a + t[0], 0), cut = 340; let Y = y;
  return sheet('Digital assets, AI, payments, capital markets', rect(0, 0, W, end, C.paper) + rect(0, 0, W, y, C.maroon) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + TOPICS.map(([share, a, b]) => { const H = all * share / sum, tile = (x0, x1, L, R, word) => rect(x0, Y, x1 - x0, H, C.lit) + blk(word, x0 + L, Y + 38, x1 - x0 - L - R, H - 76, C.deep), svg = b ? tile(0, cut, M, 36, a) + tile(cut + g, W, 36, M, b) : tile(0, W, M, M, a); Y += H + g; return svg; }).join('') + sign('bcfintech.org', { note: ['A student organization at Boston College', 'A student organization'] }));
}
// A dashed frame of cells: nobody sits there yet.
function empty(x, y, w, h, u = 10) {
  const n = Math.max(3, Math.round(w / u / 2)), m = Math.max(3, Math.round(h / u / 2)), sx = w / (n * 2 - 1), sy = h / (m * 2 - 1); let svg = '';
  for (let i = 0; i < n; i++) svg += rect(x + i * 2 * sx, y, sx, u, C.lit) + rect(x + i * 2 * sx, y + h - u, sx, u, C.lit);
  for (let j = 0; j < m; j++) svg += rect(x, y + j * 2 * sy, u, sy, C.lit) + rect(x + w - u, y + j * 2 * sy, u, sy, C.lit);
  return svg;
}
// Nine squares: the title takes two, the officers five, and the open seats two.
function board() {
  const top = 250, cw = W / 3, rh = (end - top) / 3, low = 116, g = 6, h = head(F, 'Who runs this', null, C.lit, { w: cw * 2 - M - 30 }), f = fit('Five officers, two open seats', { ...TITLE, w: cw * 2 - M - 30, h: top + rh - 40 - h.y - 44, max: 116 });
  const cell = i => ({ x: (i % 3) * cw, y: top + Math.floor(i / 3) * rh }), inset = i => i % 3 ? 26 : M;
  const face = (o, i) => { const { x, y } = cell(i), L = x + inset(i), a = i % 3 ? g : 0; return photo(o.photo, x + a, y + (i > 2 ? g : 0), cw - a, rh - low - (i > 2 ? g : 0), BASE) + rect(x + a, y + rh - low, cw - a, low, C.lit) + text(o.name, L, y + rh - low + 50, { cut: 'sans600', size: 33, fill: C.deep }) + text(o.role, L, y + rh - low + 90, { cut: 'sans500', size: 30, fill: C.ink }); };
  const seat = ([name], i) => { const { x, y } = cell(i), L = i % 3 === 2 ? x + 20 : x + 26, w = i % 3 === 2 ? cw - 20 - 44 : cw - 26 - 10, s = fit(name, { cut: 'serif400', w: w - 72, h: rh - 190, max: 42, min: 34, lead: 1.06, track: -.012 }); return empty(L, y + 26, w, rh - 52) + text('Open seat', L + 28, y + 26 + 34 + cap('sans600', 32), { cut: 'sans600', size: 32, fill: C.lit }) + lines(s, L + 28, y + rh - 26 - 34 - s.height, { fill: C.paper }); };
  return sheet('The Executive Board', rect(0, 0, W, end, C.maroon) + h.svg + lines(f, M, h.y + 44, { fill: C.paper }) + TEAM.map((o, i) => face(o, i + 2)).join('') + SEATS.map((s, i) => seat(s, i + 7)).join('') + sign(at('team'), { note: 'Meet the team' }));
}
function seats() {
  const h = head(F, 'Join', 'Executive Board', C.lit), f = fit('Two seats are open', { ...TITLE, w: IN, max: 150, lines: 2 }), y = Math.round(h.y + 52 + f.height + under(f, 60)), say = wrap('Join the roster, then tell us at a meeting.', { cut: 'sans600', size: 44, w: IN, lead: 1.24 }), low = Math.round(end - say.height - pad * 2), g = 32, sh = (low - pad - y - g) / 2;
  return sheet('Two board seats are open', rect(0, 0, W, end, C.maroon) + rect(0, low, W, end - low, C.lit) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + SEATS.map(([name, ask], i) => {
    const Y = y + i * (sh + g), s = fit(name, { cut: 'serif400', w: IN - 88, h: sh - 88 - 80, max: 92, min: 50, lead: 1.02, track: -.018 }), q = wrap(ask, { cut: 'sans500', size: 42, w: IN - 88 });
    return empty(M, Y, IN, sh, 12) + lines(q, M + 44, Y + 46, { fill: C.lit }) + lines(s, M + 44, Y + sh - 46 - s.height, { fill: C.paper });
  }).join('') + lines(say, M, low + pad, { fill: C.ink }) + sign(at('join'), { note: 'Join the roster' }));
}
function chat() {
  const h = head(F, 'Join', 'Telegram', C.maroon), f = fit('Not ready to join? Start with the chat.', { ...TITLE, w: IN, h: 420, max: 140 }), y = Math.round(h.y + 52 + f.height + under(f, pad + 10)), pts = ['Open to anyone, member or not', 'Meeting times are posted here first', 'Questions welcome'], step = 62, c = cap('sans500', F.body), py = end - pad - c - step * (pts.length - 1);
  return sheet('The chat is open to anyone', rect(0, 0, W, y, C.lit) + rect(0, y, W, end - y, C.maroon) + h.svg + lines(f, M, h.y + 52, { fill: C.deep }) + blk('CHAT', M, y + pad, IN, py - 46 - y - pad, C.lit) + pts.map((t, i) => rect(M, py + i * step + (c - 18) / 2, 18, 18, C.lit) + text(t, M + 44, py + i * step + c, { cut: 'sans500', size: F.body, fill: C.paper })).join('') + sign(at('chat'), { note: 'Open to anyone' }));
}

// ---- The set, in posting order -----------------------------------------------------------------
if (args.includes('--live')) {
  const lib = f => import(path.join(KIT, 'cmo/lib', f)), { readBook, withChanges, readLine } = await lib('facts.mjs'), { build } = await lib('build.mjs'), { library } = await lib('pack.mjs');
  const b = await withChanges(await readBook({ origin: 'https://www.bcfintech.org', repo: path.resolve(KIT, '..') })), own = b.positions.filter(p => p.ticker !== 'ETH' && p.roi != null).sort((x, y) => y.roi - x.roi), pick = [own[0], own.at(-1)], series = {};
  for (const p of pick) series[p.ticker] = await readLine(p.id);
  const made = (id, ref) => build({ series: id, ref }, { facts: { book: b, lines: series }, library: library() }).data;
  writeFileSync(path.join(here, 'book.json'), `${JSON.stringify({ book: made('the-book'), best: made('one-position', pick[0].ticker), worst: made('one-position', pick[1].ticker) }, null, 1)}\n`);
}
const B = existsSync(path.join(here, 'book.json')) ? JSON.parse(readFileSync(path.join(here, 'book.json'), 'utf8')) : null, pages = JSON.parse(readFileSync(path.join(KIT, 'cmo/library/explainers.json'), 'utf8'));
const lesson = id => { const x = pages.find(e => e.id === id); return { type: 'explainer', series: 'How it works', title: x.title, line: x.line, steps: steps(x.steps), url: x.url, disclaimer: LEGAL }; };
const SET = {
  next: [soon, kinds, strata],
  book: B ? [start, ruler, () => story(B.book), () => story(B.best), () => story(B.worst), () => table(B.book)] : [],
  how: [1, 2, 3, 4, 5].map(n => () => climb(lesson('pitch-to-position'), n)).concat(() => story(lesson('parts-of-a-pitch'))),
  who: [topics, board, ...TEAM.map(o => () => story({ type: 'people', series: 'Who runs this', ...o, url: at('team') }))],
  join: [() => story({ type: 'recruit', series: 'Join', title: 'No background required', points: ['Open to full-time BC undergraduates', 'Every event is open', 'The form takes under a minute'], cta: { text: 'Join the roster', url: at('join') } }), () => story(MEMBER), seats, chat],
};
const jobs = Object.entries(SET).filter(([name]) => !only || name === only).flatMap(([name, list]) => list.map((draw, i) => ({ file: `${name}-${i + 1}.png`, draw })));
const chrome = await launch(); let bad = 0;
await chrome.each(jobs, async ({ file, draw }) => {
  const { problems } = await chrome.shoot(draw(), { w: W, h: F.h, out: path.join(here, file), also: p => check(p, LIMITS.story) });
  if (problems.length) { bad++; console.error(`${file}\n  ${problems.join('\n  ')}`); }
});
await chrome.close(); console.log(`${jobs.length} stories, ${bad ? `${bad} with problems` : 'no problems found'}.`); process.exitCode = bad ? 1 : 0;
