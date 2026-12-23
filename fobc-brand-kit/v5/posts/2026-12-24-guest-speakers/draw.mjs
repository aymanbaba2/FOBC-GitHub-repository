// The semester's guest speakers in one picture:  node v5/posts/2026-12-24-guest-speakers/draw.mjs
// Instagram and LinkedIn take the same upright picture; X takes the wide one, and the story goes into
// Instagram's Who highlight. To add a speaker or start a new semester, edit the list. The first three
// get the large bands, the rest share a slim one.
import path from 'node:path';
import { launch, BASE } from '../../design/lib/browser.mjs';
import { check, LIMITS } from '../../design/lib/check.mjs';
import { C, rect, text, lines, blk, page } from '../../design/templates/page.mjs';
import { fit, wrap, cap, width } from '../../design/templates/text.mjs';
import { frame, head, strip } from '../../design/templates/frame.mjs';

const SEMESTER = 'Fall 2026', TITLE = 'Who we learned from this fall', NOTE = 'New meeting times for spring are coming soon';
// `lead` runs straight into the company's name, so a former job can only be read as a former job.
const GUESTS = [
  { name: 'Kevin Johnson', lead: 'VP of Institutional Sales and Trading at', word: 'COINBASE' },
  { name: 'Vishal Karir, CFA', now: 'Founder, Harmoney Capital', lead: 'Former portfolio manager at', word: 'BLACKROCK' },
  { name: 'Helen Liu', lead: 'Former Co-CEO of', word: 'BYBIT' },
  { name: 'Alec Harris', note: 'BC ’04', lead: 'CEO of', word: 'HAVENX' },
];
const BANDS = [{ bg: C.lit, ink: C.ink, word: C.deep }, { bg: C.maroon, ink: C.paper, word: C.lit }, { bg: C.night, ink: C.paper, word: C.lit }], SLIM = { bg: C.oxblood, ink: C.paper, word: C.lit };
const NAME = 'serif600', ROLE = 'sans500', LEAD = 'sans600';

// Who it is, over the words that lead into the company: name, present job, then "Former … at".
function who(g, x, y, w, ink, size, small) {
  let at = y, svg = text(g.name, x, at + cap(NAME, size), { cut: NAME, size, fill: ink }); at += cap(NAME, size) + small * .72;
  for (const [t, cut] of [[g.now, ROLE], [g.lead, LEAD]]) if (t) { const f = wrap(t, { cut, size: small, w, lead: 1.2 }); svg += lines(f, x, at, { fill: ink }); at += f.height + small * .5; }
  return { svg, h: at - small * .5 - y };
}
const nameSize = (w, max) => Math.min(...GUESTS.slice(0, 3).map(g => fit(g.name, { cut: NAME, w, max, lines: 1 }).size));

function feed(F, base) {
  const { M, IN, top, end } = F, h = head(F, 'Guest speakers', SEMESTER, C.maroon), f = fit(TITLE, { cut: 'serif400', w: IN, max: 130, lines: 1, track: -.022 }), y0 = Math.round(h.y + 46 + f.height + 46);
  const slim = 148, each = (end - y0 - slim) / 3, col = 454, wx = M + col + 30, ww = F.w - M - wx, size = nameSize(col, 58);
  let svg = rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, h.y + 46);
  GUESTS.slice(0, 3).forEach((g, i) => { const b = BANDS[i], y = y0 + i * each, p = who(g, M, 0, col, b.ink, size, 35); svg += rect(0, y, F.w, each + 1, b.bg) + who(g, M, y + (each - p.h) / 2, col, b.ink, size, 35).svg + blk(g.word, wx, y + 42, ww, each - 84, b.word); });
  const g = GUESTS[3], y = end - slim, p = who(g, M, 0, col, SLIM.ink, 48, 35), nw = width(g.name, NAME, 48);
  svg += rect(0, y, F.w, slim, SLIM.bg) + who(g, M, y + (slim - p.h) / 2, col, SLIM.ink, 48, 35).svg + text(g.note, M + nw + 20, y + (slim - p.h) / 2 + cap(NAME, 48), { cut: LEAD, size: 35, fill: SLIM.word }) + blk(g.word, wx, y + 34, ww, slim - 68, SLIM.word);
  return svg + strip(F, base, 'bcfintech.org', { note: NOTE });
}
function wide(F, base) {
  const { M, IN, end } = F, h = head(F, 'Guest speakers', SEMESTER, C.maroon), f = fit(TITLE, { cut: 'serif400', w: IN, max: 100, lines: 1, track: -.022 }), y0 = Math.round(h.y + 36 + f.height + 38);
  const slim = 100, foot = end - slim, cw = F.w / 3, pad = 33, small = 36, wh = 126, wy = foot - 36 - wh;
  let svg = rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, h.y + 36);
  const inner = i => { const x = i ? i * cw + pad : M; return { x, w: (i === 2 ? F.w - M : (i + 1) * cw - pad) - x }; }, size = Math.min(...[0, 1, 2].map(i => fit(GUESTS[i].name, { cut: NAME, w: inner(i).w, max: 60, lines: 1 }).size));
  // Names share the top line. The words that lead into the company stand right on top of it.
  GUESTS.slice(0, 3).forEach((g, i) => {
    const b = BANDS[i], { x, w } = inner(i), lead = wrap(g.lead, { cut: LEAD, size: small, w, lead: 1.2 }), now = g.now ? wrap(g.now, { cut: ROLE, size: small, w, lead: 1.2 }) : null, ly = wy - 28 - lead.height;
    svg += rect(i * cw, y0, cw + 1, foot - y0, b.bg) + text(g.name, x, y0 + 38 + cap(NAME, size), { cut: NAME, size, fill: b.ink }) + (now ? lines(now, x, ly - 20 - now.height, { fill: b.ink }) : '') + lines(lead, x, ly, { fill: b.ink }) + blk(g.word, x, wy, w, wh, b.word);
  });
  const g = GUESTS[3], at = foot + slim / 2 + cap(NAME, 48) / 2, nw = width(g.name, NAME, 48), lx = inner(1).x, lw = width(g.lead, LEAD, small);
  svg += rect(0, foot, F.w, slim, SLIM.bg) + text(g.name, M, at, { cut: NAME, size: 48, fill: SLIM.ink }) + text(g.note, M + nw + 22, at, { cut: LEAD, size: small, fill: SLIM.word }) + text(g.lead, lx, at, { cut: LEAD, size: small, fill: SLIM.ink }) + blk(g.word, lx + lw + 26, foot + 25, 340, slim - 50, SLIM.word);
  return svg + strip(F, base, 'bcfintech.org', { note: NOTE });
}

const out = path.dirname(new URL(import.meta.url).pathname), chrome = await launch(); let bad = 0;
for (const [format, draw, file] of [['feed', feed, 'instagram-linkedin.png'], ['story', feed, 'story.png'], ['x', wide, 'x.png']]) {
  const F = frame(format), { problems } = await chrome.shoot(page({ w: F.w, h: F.h, base: BASE, title: TITLE, body: draw(F, BASE) }), { w: F.w, h: F.h, out: path.join(out, file), also: p => check(p, LIMITS[format]) });
  console.log(file, problems.length ? '\n  ' + problems.join('\n  ') : 'no problems found'); bad += problems.length;
}
await chrome.close(); process.exitCode = bad ? 1 : 0;
