// What every post shares: the grid, the header line, the paper strip, and a few rows of facts.
import { C, rect, text, lines, blk, logo } from './page.mjs';
import { fit, wrap, width, cap, tie } from './text.mjs';

export const FORMATS = { feed: { w: 1080, h: 1350 }, story: { w: 1080, h: 1920 }, x: { w: 1600, h: 900 } };

// The short side of every format is 36 square tiles. `top` and `end` hold the content;
// the paper strip starts at `end`. In a story both stay clear of the 250 px Instagram covers.
const SPEC = {
  feed: { tile: 30, M: 60, top: 60, end: 1170, strip: 180, label: 35, body: 38, fact: 46, small: 32, pad: 44 },
  story: { tile: 30, M: 60, top: 270, end: 1480, strip: 180, label: 36, body: 40, fact: 48, small: 32, pad: 48 },
  x: { tile: 25, M: 64, top: 56, end: 750, strip: 150, label: 38, body: 40, fact: 46, small: 36, pad: 48 },
};
export function frame(format) {
  const s = SPEC[format], { w, h } = FORMATS[format];
  if (!s) throw new Error(`Unknown format "${format}". Use feed, story, or x.`);
  return { format, w, h, ...s, IN: w - s.M * 2, R: w - s.M, story: format === 'story', wideFmt: format === 'x' };
}

// The small line at the top: the series on the left, one fact on the right. Whatever does
// not fit beside the series moves under it.
export function head(F, left, right, fill, { x = F.M, w = F.IN, y = F.top, size = F.label, fill2 = fill } = {}) {
  const cut = 'sans600', c = cap(cut, size), gap = 48;
  const l = left ? wrap(left, { cut, size, w, lead: 1.2 }) : { lines: [], height: 0, lead: 0 };
  const side = right && l.lines.length <= 1 && width(left ?? '', cut, size) + width(right, cut, size) + gap <= w;
  let svg = l.lines.length ? lines(l, x, y, { fill }) : '', bottom = y + l.height;
  if (right) {
    if (side) svg += text(right, x + w, y + c, { cut, size, fill: fill2, anchor: 'end' });
    else { const r = wrap(right, { cut, size, w, lead: 1.2 }); if (l.lines.length) bottom += size * .55; svg += lines(r, x, bottom, { fill: fill2 }); bottom += r.height; }
    if (side) bottom = Math.max(bottom, y + c);
  }
  return { svg, y: bottom };
}

// Facts at one size: two on a line when they fit, otherwise one under the other.
export function facts(F, list, x, y, w, fill, { size = F.fact, cut = 'sans600', stack = false, lead = 1.24 } = {}) {
  const all = list.filter(Boolean).map(tie), c = cap(cut, size); let svg = '', at = y;
  if (!stack && all.length === 2 && width(all[0], cut, size) + width(all[1], cut, size) + 40 <= w) return { svg: text(all[0], x, y + c, { cut, size, fill }) + text(all[1], x + w, y + c, { cut, size, fill, anchor: 'end' }), h: c, y: y + c };
  all.forEach((t, i) => { const f = wrap(t, { cut, size, w, lead: 1.16 }); if (i) at += size * lead - c; svg += lines(f, x, at, { fill }); at += f.height; });
  return { svg, h: at - y, y: at };
}
export const factsHeight = (F, list, w, o) => facts(F, list, 0, 0, w, '', o).h;

// The paper strip that signs every post: the logo, the name, the address, and one note. A
// post that mentions the portfolio also needs the disclaimer: that takes the note's line, and the
// note moves up beside the address. `note` can be a list, best first. A note that does not fit is
// left out rather than shrunk; the caption has it too.
export function strip(F, base, url, { note, legal, more, word = true } = {}) {
  const { M, end: y, w, h, strip: s } = F, name = 'Fintech of Boston College', cut = 'sans500', notes = [note].flat().filter(Boolean);
  const pick = (room, max, min) => { for (const t of notes) for (let size = max; size >= min; size--) if (width(t, cut, size) <= room) return { t, size }; return null; };
  if (F.wideFmt) {
    const x = M + 130, free = w - M - x - Math.max(width(name, 'serif600', 45), width(url, 'sans600', 38)) - 60, end = { cut, size: 36, anchor: 'end' };
    const side = [...(legal ? [legal] : notes)].map(t => wrap(t, { cut, size: 36, w: 560, lead: 1.24 })).find(f => f.lines.length <= 2), first = legal && pick(free, 36, 36);
    return rect(0, y, w, h - y, C.paper) + logo(M, y + s / 2, 96, base)
      + text(name, x, y + 68, { cut: 'serif600', size: 45 }) + text(url, x, y + 116, { cut: 'sans600', size: 38, fill: C.maroon })
      + (first ? text(first.t, w - M, y + 68, end) + text(legal, w - M, y + 116, end) : side ? lines(side, w - M, side.lines.length > 1 ? y + 42 : y + 116 - cap(cut, 36), { anchor: 'end' }) : '');
  }
  const x = M + 148, room = w - M - x - (more ? 116 : 0), last = legal ? { t: legal, size: Math.max(30, Math.min(33, Math.floor(33 * (w - M - x) / width(legal, cut, 33)))) } : pick(room, 33, 30), side = legal && pick(room - width(url, 'sans600', 34) - 36, 33, 30), up = last ? 0 : 20;
  return rect(0, y, w, h - y, C.paper) + logo(M, y + s / 2, 112, base)
    + text(name, x, y + 60 + up, { cut: 'serif600', size: 41 }) + text(url, x, y + 106 + up, { cut: 'sans600', size: 34, fill: C.maroon })
    + (side ? text(side.t, x + width(url, 'sans600', 34) + 36, y + 106, { cut, size: side.size }) : '') + (last ? text(last.t, x, y + 150, { cut, size: last.size }) : '')
    // Below the strip a story has 250 px that Instagram may cover: only the wordmark runs off there.
    + (F.story && word ? blk('FOBC', M, y + s + 26, w - M * 2, 420, C.line, { o: 'data-deco=""' }) : '') + (more ? arrow(w - M, y + s / 2, 11) : '');
}
// The strip's words on a post that is about something else but may mention the portfolio.
export const mention = (d, note) => ({ legal: d.disclaimer, note: d.asOf?.text ? `As of ${d.asOf.text}` : note });
// "There is another page": an arrow built from the same square cells.
const arrow = (right, cy, u) => rect(right - u * 8, cy - u / 2, u * 7, u, C.maroon) + [0, 1, 2, 3].map(i => rect(right - (i + 1) * u, cy - u / 2 - i * u, u, u, C.maroon) + (i ? rect(right - (i + 1) * u, cy - u / 2 + i * u, u, u, C.maroon) : '')).join('');

// "Dec 3" out of "Thu, Dec 3": the short date as given, without its weekday.
export const dayOf = date => (date?.short || '').split(',').pop().trim() || `${date?.month ?? ''} ${date?.day ?? ''}`.trim();
export const placeOf = place => typeof place === 'string' ? place : place?.text || place?.room || null;
export const timeOf = time => typeof time === 'string' ? time : time?.text || null;
export const joined = (...parts) => parts.filter(Boolean).join(', ');
