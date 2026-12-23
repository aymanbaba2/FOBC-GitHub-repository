// Dates: event, reminder, change. Tall letters are coming up; a flattened date is over.
import { C, rect, text, lines, blk, lying, photo } from './page.mjs';
import { fit, wrap, cap, width, under, tie } from './text.mjs';
import { head, facts, factsHeight, strip, mention, dayOf, placeOf, timeOf, joined } from './frame.mjs';

const TITLE = { cut: 'serif400', lead: .95, track: -.022 };
const para = (F, t, w) => t ? wrap(t, { cut: 'sans400', size: F.body, w, lead: 1.32 }) : null;
// Who may come. A long one (“Open to every BC student; come watch and ask questions”) can stop at its semicolon.
const openTo = d => d.open ? [d.open, d.open.split(';')[0]] : null;

// Who is speaking: the name on the board, then who they are. A photo goes to its left.
export function speaker(F, s, x, y, w, base, { name = 104, tile = 0 } = {}) {
  const px = s.photo ? tile : 0, tx = x + (px ? px + 36 : 0), tw = w - (px ? px + 36 : 0), cut = 'sans400', size = F.body;
  let svg = blk(s.name, tx, y, tw, name, C.lit), at = y + name + 30;
  const about = [s.role, s.org].filter(Boolean), end = s.note && about.length && width(about[0], cut, size) + width(s.note, 'sans600', size) + 40 <= tw;
  about.forEach((t, i) => { const f = wrap(t, { cut, size, w: tw, lead: 1.24 }); if (i) at += 18; svg += lines(f, tx, at, { fill: C.paper }); if (!i && end) svg += text(s.note, tx + tw, at + cap(cut, size), { cut: 'sans600', size, fill: C.lit, anchor: 'end' }); at += f.height; });
  if (s.note && !end) { const f = wrap(s.note, { cut: 'sans600', size, w: tw, lead: 1.24 }); at += about.length ? 18 : 0; svg += lines(f, tx, at, { fill: C.lit }); at += f.height; }
  const h = Math.max(px, at - y); if (px) svg += photo(s.photo, x, y, px, h, base);
  return { svg, h };
}

export function event(d, F, base) {
  return draw(d, F, base) ?? draw({ ...d, line: null }, F, base, true);
}
// Returns nothing when the title would have to shrink below a readable size.
function draw(d, F, base, last) {
  const { M, IN, top, end, pad } = F, place = placeOf(d.place), time = timeOf(d.time), when = joined(d.date?.weekday, time);
  if (F.wideFmt) {
    const cut = 960, tw = cut - M - 60, dx = cut + 52, dw = F.w - M + 12 - dx, h = head(F, d.series, d.kind, C.lit, { w: tw });
    // With a speaker there is no room for the description as well; the caption carries it.
    const sp = d.speaker ? speaker(F, d.speaker, M, 0, tw, base, { tile: 200, name: 92 }) : null, p = sp ? null : para(F, d.line, tw), low = sp ? sp.h + pad * 2 : 0;
    const f = fit(d.title, { ...TITLE, w: tw, h: end - low - (p ? p.height + 50 : 0) - pad - 14 - h.y - 52, max: 190, min: 56 });
    if (!last && d.line && f.size < 72) return null;
    const list = [d.date?.weekday, time, place], fh = factsHeight(F, list, dw, { stack: true }), fy = end - pad - fh;
    return rect(0, 0, cut, end, C.maroon) + rect(cut, 0, F.w - cut, end, C.lit) + h.svg + lines(f, M, h.y + 52, { fill: C.paper })
      + (sp ? rect(0, end - low, cut, low, C.oxblood) + speaker(F, d.speaker, M, end - low + pad, tw, base, { tile: 200, name: 92 }).svg : p ? lines(p, M, end - pad - p.height, { fill: C.paper }) : '')
      + blk(dayOf(d.date), dx, top, dw, fy - 44 - top, C.deep) + facts(F, list, dx, fy, dw, C.ink, { stack: true }).svg + strip(F, base, d.cta?.url, mention(d, openTo(d)));
  }
  const h = head(F, d.series, d.kind, C.lit), fh = factsHeight(F, [when, place], IN), p = para(F, d.line, IN), tile = { tile: 230 };
  const sp = d.speaker ? speaker(F, d.speaker, M, 0, IN, base, tile) : null;
  const fixed = (p ? p.height + 76 : 0) + (sp ? sp.h + pad * 2 : 0), least = (F.story ? (sp ? 270 : 330) : 250) + fh + pad * 2 + 36;
  const f = fit(d.title, { ...TITLE, w: IN, h: Math.min(620, end - least - h.y - 52 - pad - 10 - fixed), max: F.story ? 216 : 204, min: 60 });
  if (!last && d.line && f.size < 76) return null;
  let y = h.y + 52, b = h.svg + lines(f, M, y, { fill: C.paper }), g = ''; y += f.height;
  if (p) { y += under(f, 46); b += lines(p, M, y, { fill: C.paper }); y += p.height; }
  y = Math.round(y + (p ? pad + 10 : under(f, pad + 4))); g += rect(0, 0, F.w, y, C.maroon);
  if (sp) { g += rect(0, y, F.w, sp.h + pad * 2, C.oxblood); b += speaker(F, d.speaker, M, y + pad, IN, base, tile).svg; y += Math.round(sp.h + pad * 2); }
  g += rect(0, y, F.w, end - y, C.lit);
  b += blk(dayOf(d.date), M, y + pad, IN, end - y - pad * 2 - 36 - fh, C.deep) + facts(F, [when, place], M, end - pad - fh, IN, C.ink).svg;
  return g + b + strip(F, base, d.cta?.url, mention(d, openTo(d)));
}

export function reminder(d, F, base) {
  const { M, IN, top, end, pad } = F, word = d.when || d.series, place = placeOf(d.place), start = d.time?.start || timeOf(d.time);
  const same = String(d.series ?? '').toLowerCase() === String(word ?? '').toLowerCase(), left = same ? d.kind : d.series, big = [start, place].filter(Boolean);
  if (F.wideFmt) {
    const cut = 960, tw = cut - M - 60, dx = cut + 52, dw = F.w - M + 12 - dx, h = head(F, left, d.date?.short, C.lit, { w: tw }), p = para(F, d.line, tw);
    const f = fit(d.title, { ...TITLE, w: tw, h: 200, max: 100, min: 56 }), ty = end - pad - (p ? p.height + under(f, 40) : f.lines.length ? under(f, 0) : 0) - f.height, bh = (end - top - pad + 8 - (big.length - 1) * 44) / Math.max(1, big.length);
    return rect(0, 0, cut, end, C.night) + rect(cut, 0, F.w - cut, end, C.lit) + h.svg + blk(word, M, h.y + 44, tw, ty - 52 - h.y - 44, C.lit)
      + lines(f, M, ty, { fill: C.paper }) + (p ? lines(p, M, end - pad - p.height, { fill: C.paper }) : '')
      + big.map((t, i) => blk(t, dx, top + i * (bh + 44), dw, bh, C.deep)).join('') + strip(F, base, d.cta?.url, mention(d, openTo(d)));
  }
  const h = head(F, left, d.date?.short, C.lit), p = para(F, d.line, IN), f = fit(d.title, { ...TITLE, w: IN, h: F.story ? 270 : 230, max: F.story ? 116 : 104, min: 60 });
  const row = F.story ? 168 : 138, low = big.length ? big.length * row + (big.length - 1) * 32 + pad * 2 : 0, lowY = end - low;
  const ty = lowY - pad - 4 - (p ? p.height + under(f, 40) : under(f, 0)) - f.height;
  return rect(0, 0, F.w, end, C.night) + rect(0, lowY, F.w, low, C.lit) + h.svg + blk(word, M, h.y + 46, IN, ty - 60 - h.y - 46, C.lit)
    + lines(f, M, ty, { fill: C.paper }) + (p ? lines(p, M, lowY - pad - 4 - p.height, { fill: C.paper }) : '')
    + big.map((t, i) => blk(t, M, lowY + pad + i * (row + 32), IN, row, C.deep)).join('') + strip(F, base, d.cta?.url, mention(d, openTo(d)));
}

// What changed, and into what: the big new thing, and the old one it flattened.
function swap(d) {
  const { was, now } = d, cancel = /cancel/i.test(d.kind ?? ''), before = joined(was?.date?.long, timeOf(was?.time));
  if (!now || cancel) return { off: true, tall: cancel ? d.kind : 'canceled', flat: dayOf(was?.date), rest: [], old: before };
  const place = placeOf(now.place);
  if (now.date?.iso !== was?.date?.iso) return { tall: dayOf(now.date), flat: dayOf(was?.date), rest: [joined(now.date?.weekday, timeOf(now.time)), place], old: before };
  if (timeOf(now.time) !== timeOf(was?.time)) return { tall: now.time?.start || timeOf(now.time) || dayOf(now.date), flat: was?.time?.start || timeOf(was?.time), rest: [now.date?.long, place], old: before };
  return { tall: place || dayOf(now.date), flat: placeOf(was?.place), rest: [joined(now.date?.long, timeOf(now.time))], old: placeOf(was?.place) };
}
export function change(d, F, base) {
  const { M, IN, top, end, pad } = F, s = swap(d), ground = s.off ? C.night : C.lit, ink = s.off ? C.lit : C.deep, plain = s.off ? C.paper : C.ink;
  const kind = d.kind ? d.kind[0].toUpperCase() + d.kind.slice(1) : null;
  const panel = (x, y, w, bottom, stack) => { // the new one stands on the old one
    const o = { stack }, fh = factsHeight(F, s.rest, w, o), was = s.old ? wrap(tie(`Was ${s.old}`), { cut: 'sans500', size: F.small + 4, w, lead: 1.24 }) : null, wh = was ? was.height + 32 : 0;
    const flat = s.flat ? 46 : 0, flatY = bottom - wh - flat, tallY = y + (fh ? fh + 40 : 0);
    return facts(F, s.rest, x, y, w, plain, o).svg + blk(s.tall, x, tallY, w, flatY - (flat ? 12 : 0) - tallY, ink) + (flat ? blk(s.flat, x, flatY, w, flat, ink, lying(s.flat, w, 9)) : '') + (was ? lines(was, x, bottom - was.height, { fill: plain }) : '');
  };
  if (F.wideFmt) {
    const cut = 860, tw = cut - M - 60, h = head(F, d.series, kind, C.lit, { w: tw }), p = para(F, d.line, tw);
    const f = fit(d.title, { ...TITLE, w: tw, h: end - pad - 14 - h.y - 52 - (p ? p.height + 50 : 0), max: 150, min: 60 });
    return rect(0, 0, cut, end, C.maroon) + rect(cut, 0, F.w - cut, end, ground) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + (p ? lines(p, M, end - pad - p.height, { fill: C.paper }) : '')
      + panel(cut + 52, top, F.w - M + 12 - cut - 52, end - pad, true) + strip(F, base, d.cta?.url, mention(d, openTo(d)));
  }
  const h = head(F, d.series, kind, C.lit), p = para(F, d.line, IN), f = fit(d.title, { ...TITLE, w: IN, h: F.story ? 440 : 380, max: 150, min: 70 });
  let y = h.y + 50, b = h.svg + lines(f, M, y, { fill: C.paper }); y += f.height;
  if (p) { y += under(f, 40); b += lines(p, M, y, { fill: C.paper }); y += p.height; }
  y = Math.round(y + (p ? pad + 6 : under(f, pad + 6)));
  return rect(0, 0, F.w, y, C.maroon) + rect(0, y, F.w, end - y, ground) + b + panel(M, y + pad, IN, end - pad, false) + strip(F, base, d.cta?.url, mention(d, openTo(d)));
}
