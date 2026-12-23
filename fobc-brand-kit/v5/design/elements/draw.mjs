// Everything that is not a post: the X header, the profile picture, highlight covers, a
// campus flyer, and the first and last slide of a deck. Same alphabet, same colors, same
// rule: the words fill whatever they are given. Each function returns a complete HTML page.
import { C, rect, text, lines, blk, logo, page, r2 } from '../templates/page.mjs';
import { fit, wrap, width, under } from '../templates/text.mjs';
import { frame, strip, head, facts, factsHeight, dayOf, placeOf, timeOf, joined } from '../templates/frame.mjs';
import { LOGO } from '../templates/logo.mjs';
import { speaker } from '../templates/event.mjs';
import { blockLine } from '../templates/block.mjs';
import { qrPath } from '../templates/qr.mjs';

const NAME = 'Fintech of Boston College', TITLE = { cut: 'serif400', lead: .95, track: -.022 };
export const SIZES = { header: { w: 1500, h: 500 }, page: { w: 1512, h: 256 }, profile: { w: 1584, h: 396 }, link: { w: 1200, h: 630 }, avatar: { w: 1080, h: 1080 }, cover: { w: 1080, h: 1920 }, flyer: { w: 1275, h: 1650 }, slide: { w: 1920, h: 1080 } };

// X header. The profile picture is the short name, so the header spells out the long one. X never shows
// all of it: the picture covers the lower left, phones trim the edges (60 or more) and lay the clock and
// the buttons over the top, and no two guides agree on the numbers. So every word stays in the part all
// of them leave alone, x 430 to 1110 and y 150 to 415 (render.mjs checks it), and the bands carry the rest.
export function header({ base } = {}) {
  const { w, h } = SIZES.header, x = 430, R = 1110;
  return page({ w, h, bg: C.lit, base, title: `${NAME}, X header`, body: rect(0, 0, w, 140, C.maroon) + blk('FINTECH', x, 172, R - x, 136, C.deep) + rect(0, 340, w, h - 340, C.paper)
    + text('of Boston College', x, 398, { cut: 'serif600', size: 54 }) + text('bcfintech.org', R, 398, { cut: 'sans600', size: 38, fill: C.maroon, anchor: 'end' }) });
}

// LinkedIn page cover. LinkedIn lays the page's logo over the lower left, and a phone may trim 130 from
// each side. So every word stands between 460 and 1380, past the logo and clear of the edges.
export function pageCover({ base } = {}) {
  const { w, h } = SIZES.page, x = 460, cut = 1040, tx = cut + 36;
  return page({ w, h, bg: C.lit, base, title: `${NAME}, LinkedIn page cover`, body: blk('FINTECH', x, 46, cut - 40 - x, h - 92, C.deep) + rect(cut, 0, w - cut, h, C.paper)
    + text('of Boston College', tx, 122, { cut: 'serif600', size: 42 }) + text('bcfintech.org', tx, 176, { cut: 'sans600', size: 36, fill: C.maroon }) });
}

// Background for an officer's own LinkedIn profile: the X header in LinkedIn's shape. The profile
// photo covers the lower left, a third of the width on a phone.
export function profileCover({ base } = {}) {
  const { w, h } = SIZES.profile, x = 620, R = 1470;
  return page({ w, h, bg: C.lit, base, title: `${NAME}, LinkedIn profile background`, body: rect(0, 0, w, 70, C.maroon) + blk('FINTECH', x, 100, R - x, 142, C.deep) + rect(0, 272, w, h - 272, C.paper)
    + text('of Boston College', x, 340, { cut: 'serif600', size: 58 }) + text('bcfintech.org', R, 340, { cut: 'sans600', size: 42, fill: C.maroon, anchor: 'end' }) });
}

// What people see when someone sends them the site's address. Messages shows it about 300 wide, and
// some chats crop it to the middle square, so there are only three things: the line Home opens with,
// the word, and the paper strip. The website keeps a copy: public/assets/brand/og.png.
export function linkPreview({ base } = {}) {
  const { w, h } = SIZES.link, M = 60, IN = w - M * 2, f = fit('The world’s markets, from Chestnut Hill.', { ...TITLE, w: IN, h: 170, max: 94, lines: 2 }), y = Math.round(56 + f.height + 42), end = h - 134, mid = end + 67;
  return page({ w, h, bg: C.maroon, base, title: `${NAME}, bcfintech.org`, body: lines(f, M, 56, { fill: C.paper }) + rect(0, y, w, end - y, C.lit) + blk('FINTECH', M, y + 38, IN, end - y - 76, C.deep) + rect(0, end, w, h - end, C.paper)
    + logo(M, mid, 92, base) + text(NAME, M + 122, mid + 16, { cut: 'serif600', size: 48 }) + text('bcfintech.org', w - M, mid + 15, { cut: 'sans600', size: 40, fill: C.maroon, anchor: 'end' }) });
}

// A disc cut from square cells, in rows.
const disc = (cx, cy, r, u, fill) => { let svg = ''; const n = Math.round(r / u); for (let j = -n; j < n; j++) { const half = Math.round(Math.sqrt(Math.max(0, n * n - (j + .5) ** 2))) * u; if (half) svg += `<rect x="${r2(cx - half)}" y="${r2(cy + j * u)}" width="${r2(half * 2)}" height="${r2(u)}" fill="${fill}" shape-rendering="crispEdges"/>`; } return svg; };

// Profile picture, for the circle Instagram and X cut out of it: the logo in gold on maroon. The
// old artwork needs paper behind it, so it stands on a paper disc instead.
export function avatar({ base, side = SIZES.avatar.w } = {}) {
  const c = side / 2, u = Math.round(side * .64 / 64) * 64;
  return page({ w: side, h: side, bg: LOGO === 'bc' ? C.lit : C.maroon, base, title: `${NAME}, profile picture`, body: LOGO === 'bc' ? disc(c, c, side * 4 / 9, side / 36, C.paper) + logo(c - side * .226, c, side * .515, base) : logo(c - u / 2, c, u, base, C.lit) });
}

// Highlight covers: a short word cut to a globe. The profile shows only the middle circle; whoever
// opens the picture as a story sees the paper strip under it too.
export const COVERS = { events: 'Next', book: 'Book', how: 'How', who: 'Who', join: 'Join' };
export function cover(word, { base } = {}) {
  const { w, h } = SIZES.cover, R = 420, bw = R * 2 * .86, n = 60, chord = Array.from({ length: n }, (_, i) => Math.sqrt(R * R - ((i + .5) / n * bw - bw / 2) ** 2)), hi = Math.max(...chord) * 2;
  const b = blockLine(word, chord, { w: bw, h: hi, middle: true });
  return page({ w, h, bg: C.lit, base, title: word, body: `<path data-block="${word}" transform="translate(${r2((w - bw) / 2)} ${r2((h - hi) / 2)})" d="${b.d}" fill="${C.deep}" shape-rendering="crispEdges"/>` + strip({ ...frame('story'), end: 1500 }, base, 'bcfintech.org') });
}

// US Letter, 150 units to the inch, with the white margin office printers need.
export function flyer(d, { base } = {}) {
  const { w, h } = SIZES.flyer, m = 45, M = 105, IN = w - M * 2, sign = h - m - 330, pad = 56, F = { M, IN, top: m + 56, label: 40, body: 40, fact: 52 }, who = { name: 112, tile: 240 };
  const place = placeOf(d.place), list = [joined(d.date?.weekday, timeOf(d.time)), place], fh = factsHeight(F, list, IN), hd = head(F, d.kind || d.series, d.open, C.lit), sp = d.speaker ? speaker(F, d.speaker, M, 0, IN, base, who) : null;
  const plan = line => { const p = line ? wrap(line, { cut: 'sans400', size: 43, w: IN, lead: 1.32 }) : null, low = sp ? sp.h + pad * 2 : 0; return { p, low, f: fit(d.title, { ...TITLE, w: IN, h: Math.min(700, sign - 236 - fh - pad * 2 - 40 - hd.y - 62 - pad - (p ? p.height + 80 : 0) - low), max: 250, min: 70 }) }; };
  let { p, low, f } = plan(d.line); if (p && f.size < 92) ({ p, low, f } = plan(null)); // a readable title beats the description
  let y = hd.y + 62, b = hd.svg + lines(f, M, y, { fill: C.paper }); y += f.height;
  if (p) { y += under(f, 52); b += lines(p, M, y, { fill: C.paper }); y += p.height; }
  y = Math.round(y + (p ? pad + 8 : under(f, pad))); let g = rect(m, m, w - m * 2, y - m, C.maroon);
  if (sp) { g += rect(m, y, w - m * 2, low, C.oxblood); b += speaker(F, d.speaker, M, y + pad, IN, base, who).svg; y += Math.round(low); }
  g += rect(m, y, w - m * 2, sign - y, C.lit); b += blk(dayOf(d.date), M, y + pad, IN, sign - y - pad * 2 - 40 - fh, C.deep) + facts(F, list, M, sign - pad - fh, IN, C.ink).svg;
  const url = d.cta?.url || 'bcfintech.org', q = 268, L = 160, tx = m + 200, mid = sign + 34 + q / 2, legal = d.disclaimer ? wrap(d.disclaimer, { cut: 'sans500', size: 36, w: w - m - q - 40 - tx, lead: 1.2 }) : null, up = legal ? 62 : 0; // the paper that signs it, with the code to scan
  return page({ w, h, bg: '#ffffff', base, title: d.title, body: g + b + logo(m, mid, L, base) + text(NAME, tx, mid - 34 - up, { cut: 'serif600', size: 55 }) + text(url, tx, mid + 28 - up, { cut: 'sans600', size: 44, fill: C.maroon })
    + text(d.cta?.text ? `Scan to ${d.cta.text}` : 'Scan for details', tx, mid + 88 - up, { cut: 'sans500', size: 38 }) + (legal ? lines(legal, tx, mid + 52) : '') + qrPath(`https://${url}`, w - m - q, sign + 34, q, C.deep) });
}

// First slide: the date stands beside the title for the whole talk's worth of latecomers. A
// speaker gets the same dark band as in a post; otherwise the description fills that space.
export function titleSlide(d, { base } = {}) {
  const { w, h } = SIZES.slide, spine = 620, x = spine + 80, R = w - 80, tw = R - x, sign = 170, end = h - sign, gap = 44, pad = 56, [a, ...rest] = dayOf(d.date).split(' '), b = rest.join(' '), half = (h - 80 * 2 - gap) * .42, sy = end + sign / 2 + (d.disclaimer ? -16 : 16);
  const F = { M: x, IN: tw, top: 74, label: 44, body: 44, fact: 50 }, hd = head(F, d.kind || d.series, joined(d.date?.weekday, timeOf(d.time)), C.lit), who = { name: 110, tile: 230 };
  const sp = d.speaker ? speaker(F, d.speaker, x, 0, tw, base, who) : null, low = sp ? Math.round(sp.h + pad * 2) : 0, p = !sp && d.line ? wrap(d.line, { cut: 'sans400', size: 44, w: tw, lead: 1.32 }) : null;
  const f = fit(d.title, { ...TITLE, w: tw, h: end - low - (p ? p.height + 70 : 0) - 70 - hd.y - 66, max: 300, min: 80 });
  return page({ w, h, bg: C.maroon, base, title: d.title, body: rect(0, 0, spine, h, C.lit) + (b ? blk(a, 80, 80, spine - 160, half, C.deep) + blk(b, 80, 80 + half + gap, spine - 160, h - 160 - half - gap, C.deep) : blk(a, 80, 80, spine - 160, h - 160, C.deep))
    + hd.svg + lines(f, x, hd.y + 66, { fill: C.paper }) + (sp ? rect(spine, end - low, w - spine, low, C.oxblood) + speaker(F, d.speaker, x, end - low + pad, tw, base, who).svg : p ? lines(p, x, end - 70 - p.height, { fill: C.paper }) : '')
    + rect(spine, end, w - spine, sign, C.paper) + logo(x, end + sign / 2, 96, base) + text(NAME, x + 126, sy, { cut: 'serif600', size: 50 }) + (d.disclaimer ? text(d.disclaimer, x + 126, sy + 56, { cut: 'sans500', size: 40 }) : '') + text(d.site || 'bcfintech.org', R, sy, { cut: 'sans600', size: 44, fill: C.maroon, anchor: 'end' }) });
}

// Last slide: what is next, and a code people can scan from the back row. Give it the next
// event, or the recruit post when nothing is scheduled.
export function closingSlide(d, { base } = {}) {
  const { w, h } = SIZES.slide, cut = 1060, M = 80, tw = cut - M - 70, pad = 60, url = d.cta?.url || 'bcfintech.org', q = 620, px = cut + (w - cut - q) / 2, dated = Boolean(d.date), F = { M, IN: tw, top: 74, label: 44, fact: dated ? 54 : 48 };
  const hd = head(F, dated ? 'Next up' : d.series, dated ? d.kind : null, C.lit), list = dated ? [joined(d.date.weekday, timeOf(d.time)), placeOf(d.place)] : (d.points ?? []).slice(0, 2), fh = factsHeight(F, list, tw, { stack: true });
  // The date keeps at least 230 of height: a flattened date would say it is over.
  const f = fit(d.title, { ...TITLE, w: tw, h: h - hd.y - 60 - pad - 24 - pad - 230 - 44 - fh - pad - 14, max: 180, min: 60 }), y = Math.round(hd.y + 60 + f.height + under(f, pad)), word = dated ? dayOf(d.date) : 'JOIN', say = d.cta?.text ?? '', at = 74 + q + 80, side = width(say, 'sans500', 44) + width(url, 'sans600', 44) + 40 <= q;
  const sign = text(say, px, at, { cut: 'sans500', size: 44 }) + text(url, side ? px + q : px, side || !say ? at : at + 58, { cut: 'sans600', size: 44, fill: C.maroon, anchor: side ? 'end' : 'start' });
  return page({ w, h, bg: C.paper, base, title: d.title, body: rect(0, 0, cut, y, C.maroon) + rect(0, y, cut, h - y, C.lit) + hd.svg + lines(f, M, hd.y + 60, { fill: C.paper }) + blk(word, M, y + pad, tw, h - pad - 14 - fh - 44 - y - pad, C.deep) + facts(F, list, M, h - pad - 14 - fh, tw, C.ink, { stack: true }).svg
    + qrPath(`https://${url}`, px, 74, q, C.deep) + sign
    + logo(px, 948, 112, base) + text(NAME, px + 148, d.disclaimer ? 914 : 962, { cut: 'serif600', size: 42 }) + (d.disclaimer ? lines(wrap(d.disclaimer, { cut: 'sans500', size: 40, w: q - 148, lead: 1.24 }), px + 148, 944) : '') });
}
