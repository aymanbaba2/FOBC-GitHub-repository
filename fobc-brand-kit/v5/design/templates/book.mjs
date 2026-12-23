// The portfolio, drawn with its own words. A ticker's size, width, or height is the data. Every
// percentage is a return in ETH, because the book was started with ETH and has to beat it: gold has
// gained on ETH and maroon has lost to it, always with the sign printed.
import { C, rect, text, lines, blk, blkLine, row, wide, r2 } from './page.mjs';
import { fit, wrap, cap, width, under } from './text.mjs';
import { head, strip, joined } from './frame.mjs';
import { treemap } from './treemap.mjs';

// Up is 1, down is -1. ETH itself, and a figure that is missing or prints as 0.0%, is neither.
const way = f => !f || !/[1-9]/.test(f.text) ? 0 : Math.sign(f.value), TONES = [{ bg: C.maroon, ink: C.paper }, { bg: C.stone, ink: C.ink }, { bg: C.lit, ink: C.deep }], tone = f => TONES[way(f) + 1], toneOf = p => p.benchmark ? TONES[1] : p.sinceEntry ? tone(p.sinceEntry) : { bg: C.paper, ink: C.ink, open: true };
// Nothing to say yet, so nothing is filled in: an empty frame, like an open seat in a Join post.
const frameOf = (x, y, w, h, t) => `<path d="M${r2(x)} ${r2(y)}h${r2(w)}v${r2(h)}h${r2(-w)}zM${r2(x + t)} ${r2(y + t)}v${r2(h - t * 2)}h${r2(w - t * 2)}v${r2(t * 2 - h)}z" fill="${C.stone}"/>`;
// A number on its own ground: black or red ink on paper, like a ledger; gold or signal red on night.
const onPaper = f => way(f) < 0 ? C.maroon : C.ink, onNight = f => [C.signal, C.paper, C.lit][way(f) + 1];
const capFirst = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// A return never stands without its unit: IN ETH is cut from the same letters and stacked beside
// the number, the way the logo stacks O, B and C beside its F.
function gain(f, x, y, w, h, ink) {
  const uw = Math.min(h * .94, w * .24), g = uw * .16, half = (h - g) / 2, stem = uw * .115, same = { stem, bar: Math.min(half * .21, stem * 1.1), cuts: 3 };
  return blk(f.text, x, y, w - uw - g * 1.4, h, ink) + blk('IN', x + w - uw, y, uw, half, ink, { ...same, gap: .9 }) + blk('ETH', x + w - uw, y + h - half, uw, half, ink, same);
}
// What went in and what it is now: two bars from the same zero, each as long as its amount.
function became(list, x, y, w, h, { size = 34 } = {}) {
  const most = Math.max(...list.map(r => r.f.value), 1e-9), c = cap('sans600', size), each = (h - 30 * (list.length - 1)) / list.length, bh = each - c - 18;
  return list.map((r, i) => {
    const Y = y + i * (each + 30), by = Y + c + 18, len = Math.max(8, w * r.f.value / most), px = Math.min(26, len * .05), fits = len - px * 2 >= r.f.text.length * 34, small = Math.min(bh * .62, 84);
    return text(r.label, x, Y + c, { cut: 'sans600', size }) + rect(x, by, len, bh, r.bg) + (fits ? blk(r.f.text, x + px, by + bh * .16, len - px * 2, bh * .68, r.ink, { force: true }) : row(r.f.text, x + len + 24, by + (bh - small) / 2, small, C.ink, { max: w - len - 24, k: .6 }));
  }).join('');
}

// Size is share, color is direction. Words stay clear of the page edge, which the profile
// grid crops; narrow blocks stand their ticker on end.
// A block too small for its name would be a riddle, so a tiny holding is drawn larger than its share: at
// least 1.6% of the map, 2.4% if names are cramped, and up to 4.6% if one would not fit at all.
const LEAST = [.016, .024, .034, .046], SHAPES = [1.7, 1.3, 2.3, 1, 3, .7, 4.5, .45, 7];
function board(d, F, x, y, w, h, { small = 32 } = {}) {
  const g = 6, vals = d.positions.map(p => p.weight.value), sum = vals.reduce((a, v) => a + v, 0), most = Math.max(...vals), c = cap('sans600', small);
  const draw = (least, shape) => { let bad = 0; const svg = treemap(vals.map(v => Math.max(v, least * sum)), x, y, w, h, shape).map((r, i) => {
    const p = d.positions[i], s = toneOf(p), atL = r.x < x + 1, atR = r.x + r.w > x + w - 1;
    const L = atL ? 0 : g / 2, R = atR ? 0 : g / 2, T = r.y > y + 1 ? g / 2 : 0, B = r.y + r.h < y + h - 1 ? g / 2 : 0, X = r.x + L, Y = r.y + T, w1 = r.w - L - R, h1 = r.h - T - B;
    const px = Math.min(26, w1 * .1), py = F.wideFmt && T === 0 ? Math.max(32, Math.min(34, h1 * .13)) : Math.min(26, h1 * .13), edge = Math.min(F.M, Math.max(48, w1 * .2)), pl = atL && x < 1 ? edge : px, pr = atR && x + w > F.w - 1 ? edge : px, iw = w1 - pl - pr, room = h1 - py * 2;
    const all = `${p.weight.text} of the book`, share = p.weight.value === most && width(all, 'sans600', small) <= iw ? all : p.weight.text, wt = width(share, 'sans600', small), label = wt <= iw + 8 && room >= c + 40, bh = label ? room - c - Math.min(20, h1 * .09) : room;
    const flat = iw >= p.ticker.length * 8 && bh >= 18, tall = iw >= 18 && room >= p.ticker.length * 8; let word = '';
    if (tall && (!flat || (iw / p.ticker.length < 15 && room > iw * 1.7))) word = `<g transform="translate(${X + pl} ${Y + h1 - py}) rotate(-90)">${blk(p.ticker, 0, 0, room, Math.min(iw, 54), s.ink, { force: true })}</g>`;
    else if (flat) word = blk(p.ticker, X + pl, Y + py, iw, bh, s.ink, { force: true }) + (label ? text(share, X + pl + Math.min(0, (iw - wt) / 2), Y + h1 - py, { cut: 'sans600', size: small, fill: s.ink }) : '');
    const up = word.startsWith('<g'), each = (up ? room : iw) / p.ticker.length, high = up ? iw : bh; bad += !word ? 100 : each < 14 || high < 22 ? 1 : each > high * 4 ? .3 : 0; // no name at all, a cramped one, a flattened one
    return rect(X, Y, w1, h1, s.bg) + (s.open ? frameOf(X, Y, w1, h1, 6) : '') + word;
  }).join(''); return { svg, bad }; };
  // The first arrangement in which every name has room; failing that, the best of them.
  let best = null; for (const least of LEAST) for (const shape of SHAPES) if (!best || best.bad >= (least > .024 ? 100 : .1)) { const t = draw(least, shape); if (!best || t.bad < best.bad) best = t; }
  return best.svg;
}
// What the blocks mean, in one line (or two).
function key(d, F, x, y, w, size, fill) {
  const c = cap('sans500', size), q = Math.round(c * 1.1), items = [[C.lit, 'Up since our entry, in ETH'], [C.maroon, 'Down']], level = d.positions.some(p => !p.benchmark && p.sinceEntry && !way(p.sinceEntry));
  if (d.positions.some(p => p.benchmark)) items.push([C.stone, level ? 'ETH, or level with it' : 'ETH itself']); else if (level) items.push([C.stone, 'Level with ETH']);
  if (d.positions.some(p => !p.benchmark && !p.sinceEntry)) items.push([null, 'No figure yet']);
  let svg = '', at = x, line = 0;
  for (const [color, t] of items) {
    const wd = q + 14 + width(t, 'sans500', size); if (at > x && at + wd > x + w) { at = x; line++; }
    const Y = y + line * size * 1.4, sy = Y + c - q + (q - c) / 2; svg += color ? rect(at, sy, q, q, color) : frameOf(at, sy, q, q, 4);
    svg += text(t, at + q + 14, Y + c, { cut: 'sans500', size, fill }); at += wd + 36;
  }
  return { svg, h: c + line * size * 1.4 };
}
// A board of facts: every cell is a label and a number that fills what is left.
function cells(list, x, y, w, h, { cols = 2, size = 34, g = 6 } = {}) {
  if (list.filter(c => !c.full).length <= 2 && h > 620) cols = 1; // two lonely cells become two wide ones
  const rows = []; let cur = [];
  for (const c of list) { if (c.full) { if (cur.length) rows.push(cur); rows.push([c]); cur = []; } else { cur.push(c); if (cur.length === cols) { rows.push(cur); cur = []; } } }
  if (cur.length) rows.push(cur);
  const share = rows.map(r => r[0].share ?? 1), sum = share.reduce((a, v) => a + v, 0); let svg = '', Y = y;
  rows.forEach((r, k) => {
    const H = (h - g * (rows.length - 1)) * share[k] / sum, wd = (w - g * (r.length - 1)) / r.length;
    r.forEach((c, i) => {
      const X = x + i * (wd + g), L = c.left ?? (X <= 1 ? 60 : 34), R = X + wd >= x + w - 1 ? c.right ?? 60 : 34, tw = wd - L - R, f = wrap(c.label, { cut: 'sans600', size, w: tw, lead: 1.2 }), py = Math.min(36, H * .16);
      svg += rect(X, Y, wd, H, c.bg) + (c.label ? lines(f, X + L, Y + py, { fill: c.ink }) : '');
      const by = Y + py + (c.label ? f.height + Math.min(28, H * .1) : 0), bh = Y + H - py - by, natural = wide(c.value, bh, tw, .92);
      svg += c.tail ? blk(c.value, X + L, by, wide(c.value, bh, tw * .5, .8), bh, c.ink) + lines(fit(c.tail, { cut: 'serif400', w: tw - wide(c.value, bh, tw * .5, .8) - 36, h: bh, max: 74, min: 34, lead: 1.02, track: -.012 }), X + L + wide(c.value, bh, tw * .5, .8) + 36, by, { fill: c.ink })
        : blk(c.value, X + L, by, c.fill === false ? natural : r.length > 1 ? tw : Math.min(tw, wide(c.value, bh) * 2.2), bh, c.ink); // a figure alone in a wide row is never flattened
    });
    Y += H + g;
  });
  return svg;
}

// ---------------------------------------------------------------- the whole book
export const portfolioPages = (d, format) => format === 'feed' ? 3 : 1;
// The book can be up in ETH and down in dollars, so its two dollar values go together or not at all.
const dollars = d => d.start?.usd?.text && d.nav?.usd?.text ? { was: d.start.usd.text, now: d.nav.usd.text, when: d.start.label ? `in ${d.start.label}` : 'at the start' } : null;
export function portfolio(d, F, base, page) {
  const { M, IN, top, end, pad } = F, date = d.asOf?.text, usd = dollars(d), sig = more => strip(F, base, d.url, { legal: d.disclaimer, more });
  const say = d.start?.text && d.nav?.text ? `${d.start.text}${d.start.label ? ` in ${d.start.label}` : ' at the start'}, ${d.nav.text} now` : `The whole book, ${d.since.label}`;
  if (F.wideFmt) {
    const cut = 716, w = cut - M - 60, h = head(F, d.series, null, C.maroon, { w }); // the date moves to the strip, so the number keeps its size
    const f = wrap(say, { cut: 'serif400', size: 48, w, lead: 1.1, track: -.012 }), k = key(d, F, M, 0, w, F.small, C.ink), ky = end - pad + 6 - k.h, num = h.y + 38, small = s => Math.min(s - 2, F.small + 2);
    const plan = parts => {
      const rows = parts.filter(Boolean).map(r => ({ text: r.text, label: `${r.label}, in ETH` })).concat(usd ? [{ text: usd.was, label: usd.when }, { text: usd.now, label: 'now' }] : []), tabs = s => Math.max(0, ...rows.map(r => width(r.text, 'sans700', s))) + 28;
      const at = size => { const step = size * 1.26, c = cap('sans700', size), ry = ky - 34 - (rows.length ? c + step * (rows.length - 1) : 0), ly = ry - 36 - f.height; return { rows, size, step, c, ry, ly, tab: tabs(size), nh: Math.min(230, ly - 38 - num) }; };
      const sizes = [44, 42, 40, 38].slice(rows.length > 3 ? 2 : 0).filter(s => rows.every(r => tabs(s) + width(r.label, 'sans500', small(s)) <= w)).concat(36).map(at); return sizes.find(p => p.nh >= 130) ?? sizes.at(-1);
    };
    // The return stays the loudest thing here: when room is short the 30-day figure gives way, then the 7-day one.
    const plans = [[d.week, d.month], [d.week], []].map(plan), { rows, size, step, c, ry, ly, tab, nh } = plans.find(p => p.nh >= 130) ?? plans[2];
    return rect(0, 0, F.w, end, C.paper) + h.svg + gain(d.since, M, num, w, nh, onPaper(d.since)) + lines(f, M, num + nh + 38)
      + rows.map((r, i) => text(r.text, M, ry + c + i * step, { cut: 'sans700', size, fill: C.ink }) + text(r.label, M + tab, ry + c + i * step, { cut: 'sans500', size: small(size) })).join('') + key(d, F, M, ky, w, F.small, C.ink).svg
      + board(d, F, cut, 0, F.w - cut, end, { small: 36 }) + strip(F, base, d.url, { legal: d.disclaimer, note: date && `As of ${date}` });
  }
  const h = head(F, d.series, date, C.maroon);
  if (page === 2) return summary(d, F, h) + sig(true);
  if (page === 3) return holdings(d, F, h) + sig();
  const nh = F.story ? 250 : 200, f = fit(say, { cut: 'serif400', w: IN, max: 56, min: 40, lead: 1.05, track: -.012, lines: 2 }), ly = h.y + 44 + nh + 40;
  const u = F.story && usd ? fit(`In dollars: ${usd.was} ${usd.when}, ${usd.now} now`, { cut: 'sans500', w: IN, max: 38, min: 30, lead: 1.24, lines: 2 }) : null, uy = ly + f.height + under(f, 30), ky = u ? uy + u.height + 40 : ly + f.height + 40;
  const extra = F.story ? [d.week, d.month].filter(Boolean).map(r => ({ label: `${capFirst(r.label)}, in ETH`, value: r.text, ...cell(tone(r)) })) : [], k = key(d, F, M, ky, IN, F.small, C.ink), by = Math.round(ky + k.h + 40), eh = extra.length ? 190 : 0;
  return rect(0, 0, F.w, end, C.paper) + h.svg + gain(d.since, M, h.y + 44, IN, nh, onPaper(d.since)) + lines(f, M, ly) + (u ? lines(u, M, uy) : '') + k.svg + board(d, F, 0, by, F.w, end - by - eh)
    + (eh ? cells(extra, 0, end - eh + 6, F.w, eh - 6, { size: 32, cols: extra.length }) : '') + sig(F.format === 'feed');
}
const cell = t => ({ bg: t.bg, ink: t.ink });
function summary(d, F, h) {
  const { M, IN } = F, list = [], r = d.rank?.show !== false ? d.rank : null, pair = d.start?.text && d.nav?.text, y = Math.round(h.y + 46);
  if (r?.text) { const [n, ...rest] = r.text.split(' '); list.push({ full: true, share: 1.1, value: n, tail: `${rest.join(' ')} ${r.label}`, bg: C.night, ink: C.lit }); }
  const pct = (pair ? [d.month, d.week] : [d.since, d.month, d.week]).filter(x => x?.text), usd = dollars(d);
  pct.forEach((x, i) => list.push({ label: `${capFirst(x.label)}, in ETH`, value: x.text, ...cell(tone(x)), full: pct.length % 2 === 1 && i === pct.length - 1 }));
  if (!pair && d.nav?.text) list.push({ full: true, share: .72, label: 'Value of the book', value: d.nav.text, bg: C.line, ink: C.ink, fill: false });
  if (usd) for (const [label, value] of [[`In dollars, ${d.start.label ?? 'at the start'}`, usd.was], ['In dollars now', usd.now]]) list.push({ share: .8, label, value, bg: C.line, ink: C.ink });
  // The fewer facts there are, the taller the two bars stand: they stay the loudest thing on the page.
  const n = list.filter(c => c.full).length + Math.ceil(list.filter(c => !c.full).length / 2), ph = pair ? [990, 760, 560][n] ?? 430 : 0, at = pair ? y + ph + 46 : y - 6;
  return rect(0, 0, F.w, F.end, C.paper) + h.svg + (pair ? became([{ label: capFirst(d.start.label || 'At the start'), f: d.start, bg: C.stone, ink: C.ink }, { label: d.asOf?.text ?? 'Now', f: d.nav, ...cell(tone(d.since)) }], M, y, IN, ph, { size: 36 }) : '') + (n ? cells(list, 0, at, F.w, F.end - at) : '');
}
function holdings(d, F, h) {
  const { M, end } = F, n = d.positions.length, small = 32, cw = 290, hy = h.y + 46, a = 566, b = 752, y0 = Math.round(hy + cap('sans600', small) + 24), rh = (end - y0) / n;
  const two = rh > 92, th = Math.min(74, two ? rh * .42 : 42), blockH = th + (two ? 14 + cap('sans500', 32) : 0), max = 300, side = a - 130;
  let svg = rect(0, 0, F.w, end, C.paper) + h.svg + text('Returns in ETH', M, hy + cap('sans600', small), { cut: 'sans600', size: small }) + [['Share', a], ['7 days', b], ['Since entry', F.w - M]].map(([t, x]) => text(t, x, hy + cap('sans600', small), { cut: 'sans600', size: small, anchor: 'end' })).join('');
  d.positions.forEach((p, i) => {
    const y = y0 + i * rh, s = toneOf(p), ty = y + (rh - blockH) / 2, num = (v, x) => v ? text(v.text, x, y + rh / 2 + cap('sans500', 40) / 2, { cut: 'sans500', size: 40, anchor: 'end' }) : '', nx = M + wide(p.ticker, th, max) + 20;
    svg += (i ? rect(0, y - 1, F.w, 2, C.line) : '') + row(p.ticker, M, ty, th, C.ink, { max }) + (two ? text(p.name, M, ty + blockH, { cut: 'sans500', size: 32 }) : nx + width(p.name, 'sans500', 32) < side ? text(p.name, nx, ty + th, { cut: 'sans500', size: 32 }) : '') + num(p.weight, a) + num(p.week, b)
      + (p.sinceEntry ? rect(F.w - cw, y + (i ? 3 : 0), cw, rh - (i ? 6 : 3), s.bg) + row(p.sinceEntry.text, F.w - M, y + (rh - Math.min(th, 60)) / 2, Math.min(th, 60), s.ink, { anchor: 'end', max: cw - M - 22, k: .6 }) : '');
  });
  return svg;
}

// ---------------------------------------------------------------- one holding
export const assetPages = (d, format) => format === 'feed' ? 2 : 1;
export function asset(d, F, base, page) {
  const { M, IN, R, top, end, pad } = F, up = way(d.sinceEntry) >= 0, s = tone(d.sinceEntry), plain = up ? C.ink : C.paper, line = up ? C.maroon : C.lit, vals = (d.line ?? []).map(p => p.v);
  const label = joined(d.name, d.sinceEntry.label), pair = d.cost?.text && d.worth?.text ? `${d.cost.text} became ${d.worth.text}` : null, span = d.span ? `Letters follow ${d.span.days} days of price: ${d.span.low.text} low, ${d.span.high.text} high` : null;
  // One holding is never shown without the whole book beside it.
  const bandH = F.wideFmt ? 108 : 124, band = () => { const y = end - bandH, th = 60, w = wide(d.book.since.text, th, 330), t = `The whole book in ETH, ${d.book.since.label}`, o = { cut: 'sans600', w: F.w - M * 2 - w - 36 }, one = fit(t, { ...o, max: F.wideFmt ? 44 : 42, min: 32, lines: 1 }), f = one.size >= 32 && one.lines.length === 1 ? one : fit(t, { ...o, max: 38, min: 32, lead: 1.24, lines: 2 }); // beside a long figure the words take two lines
    return rect(0, y, F.w, bandH, C.night) + row(d.book.since.text, M, y + (bandH - th) / 2, th, onNight(d.book.since), { max: 330 }) + lines(f, M + w + 36, y + (bandH - f.height) / 2, { fill: C.paper }); };
  const sig = more => band() + strip(F, base, d.url, { legal: d.disclaimer, more }), floor = end - bandH - pad;
  const chart = (x, y, w, h) => vals.length ? blkLine(d.ticker, vals, x, y, w, h, s.ink, line, F.wideFmt ? 12 : 14) : blk(d.ticker, x, y, w, h, s.ink);
  if (F.wideFmt) {
    const cw = 620, h = head(F, d.series, d.asOf?.text, plain, { w: IN }), f = wrap(label, { cut: 'serif400', size: 50, w: cw, lead: 1.08, track: -.012 }), y0 = h.y + 46, ph = pair ? 34 + cap('sans600', 42) : 0, nh = Math.min(216, floor - y0 - f.height - 40 - ph);
    const c = span ? wrap(span, { cut: 'sans500', size: F.small, w: IN - cw - 60, lead: 1.24 }) : null, x = M + cw + 60;
    return rect(0, 0, F.w, end, s.bg) + h.svg + gain(d.sinceEntry, M, y0, cw, nh, s.ink) + lines(f, M, y0 + nh + 40, { fill: plain }) + (pair ? text(pair, M, y0 + nh + 40 + f.height + ph, { cut: 'sans600', size: Math.min(42, Math.floor(42 * cw / width(pair, 'sans600', 42))), fill: plain }) : '') + chart(x, y0 + 6, R - x, floor - y0 - 6 - (c ? c.height + 34 : 0)) + (c ? lines(c, x, floor - c.height, { fill: plain }) : '') + sig();
  }
  const h = head(F, d.series, d.asOf?.text, plain);
  if (page === 2) {
    const f = fit(d.what || d.name, { cut: 'serif400', w: IN, h: pair ? 214 : 330, max: 92, min: pair ? 44 : 52, lead: 1.02, track: -.018 }), y = Math.round(h.y + 50 + f.height + under(f, pad + 6)), ph = pair ? 262 : 0, at = pair ? y + 40 + ph + 40 : y + 6;
    const list = [d.price && { label: 'Price', value: d.price.text, bg: C.night, ink: C.lit }, d.weight && { label: 'Share of the book', value: d.weight.text, bg: C.line, ink: C.ink },
      ...[[d.week, 'Past 7 days, in ETH'], [d.month, 'Past 30 days, in ETH']].map(([v, t]) => v && { label: t, value: v.text, ...cell(tone(v)) }), d.opened && !pair && { full: true, share: .8, label: 'Position opened', value: d.opened, bg: C.paper, ink: C.ink, fill: false }].filter(Boolean);
    return rect(0, 0, F.w, end, C.paper) + rect(0, 0, F.w, y, s.bg) + h.svg + lines(f, M, h.y + 50, { fill: plain }) + (pair ? became([{ label: `What it cost${d.opened ? `, opened ${d.opened}` : ''}`, f: d.cost, bg: C.stone, ink: C.ink }, { label: 'What it is worth now', f: d.worth, ...cell(s) }], M, y + 40, IN, ph) : '') + cells(list, 0, at, F.w, end - bandH - 6 - at) + sig();
  }
  const nh = F.story ? 230 : 190, two = F.story && pair, f = fit(label, { cut: 'serif400', w: IN, max: 56, min: 40, lead: 1.06, track: -.012, lines: 2 }), ly = h.y + 44 + nh + 40, py = ly + f.height + under(f, 28) + cap('sans600', 44), cy = two ? py + 50 : ly + f.height + under(f, 50), c = span ? wrap(span, { cut: 'sans500', size: F.small + 1, w: IN, lead: 1.26 }) : null;
  return rect(0, 0, F.w, end, s.bg) + h.svg + gain(d.sinceEntry, M, h.y + 44, IN, nh, s.ink) + lines(f, M, ly, { fill: plain }) + (two ? text(pair, M, py, { cut: 'sans600', size: 44, fill: plain }) : '') + chart(M, cy, IN, floor + 8 - cy - (c ? c.height + 34 : 0)) + (c ? lines(c, M, floor + 8 - c.height, { fill: plain }) : '') + sig(F.format === 'feed');
}

// ---------------------------------------------------------------- every holding, one week
export function movers(d, F, base) {
  const { M, IN, R, top, end, pad } = F, ps = d.positions.filter(p => p.week), big = d.book.week ?? d.book.since, label = `The whole book, ${d.book.week ? d.period.label : big.label}`, long = d.book.week && d.book.since ? `${d.book.since.text} in ETH ${d.book.since.label}` : null;
  const rows = (x, y, w, h) => {
    const n = ps.length, g = Math.min(12, h / n * .1), rh = Math.min(150, (h - g * (n - 1)) / n), vs = F.wideFmt ? 44 : rh > 92 ? 46 : 40, two = rh >= 92, inside = p => p.ticker.length * 20, side = 22, small = Math.min(rh * .66, Math.max(32, rh * .42));
    const min = Math.min(0, ...ps.map(p => p.week.value)), names = ps.map(p => p.benchmark ? `${p.name}, the line` : p.name), label = ps.map((p, i) => Math.max(width(p.week.text, 'sans700', vs), two ? width(names[i], 'sans500', F.small) : 0)), tw = ps.map(p => wide(p.ticker, small));
    // One scale for every row, as large as the longest bar with its label allows.
    let out = ps.map(() => false), k = 0;
    for (let pass = 0; pass < 6; pass++) {
      k = Math.min(...ps.map((p, i) => (w - side - label[i] - (out[i] ? tw[i] + 24 : 0)) / Math.max(1e-6, Math.max(0, p.week.value) - min)));
      const now = ps.map(p => Math.abs(p.week.value) * k * .8 < inside(p)); if (now.every((v, i) => v === out[i])) break; out = now;
    }
    // ETH is what the others are measured from, so it is the line they start at, not a bar.
    const zero = x - min * k, a = cap('sans700', vs), b2 = cap('sans500', F.small), tot = a + (two ? 16 + b2 : 0);
    return rect(zero - 4, y, 8, n * rh + (n - 1) * g, C.stone) + ps.map((p, i) => {
      const v = p.week.value, Y = y + i * (rh + g), len = p.benchmark ? 0 : Math.max(8, Math.abs(v) * k), X = v >= 0 ? zero : zero - len, s = tone(p.week), px = Math.min(18, len * .1), py = rh * .15, at = (v >= 0 ? zero + len : zero) + side, mid = Y + rh / 2, nx = out[i] ? at + tw[i] + 24 : at;
      return (len ? rect(X, Y, len, rh, s.bg) : '') + (out[i] ? row(p.ticker, at, mid - small / 2, small, p.benchmark ? C.stone : C.paper) : blk(p.ticker, X + px, Y + py, len - px * 2, rh - py * 2, s.ink, { force: true }))
        + text(p.week.text, nx, mid - tot / 2 + a, { cut: 'sans700', size: vs, fill: C.paper }) + (two ? text(names[i], nx, mid + tot / 2, { cut: 'sans500', size: F.small, fill: C.paper }) : '');
    }).join('');
  };
  if (F.wideFmt) {
    const cw = 540, h = head(F, d.series, null, C.lit, { w: cw }), f = wrap(label, { cut: 'serif400', size: 54, w: cw, lead: 1.06, track: -.012 }), y0 = h.y + 44, l = long ? wrap(long, { cut: 'sans500', size: F.body, w: cw, lead: 1.24 }) : null, nh = 220;
    return rect(0, 0, F.w, end, C.night) + h.svg + gain(big, M, y0, cw, nh, onNight(big)) + lines(f, M, y0 + nh + 42, { fill: C.paper }) + (l ? lines(l, M, end - pad - l.height, { fill: C.paper }) : '') + rows(M + cw + 60, top, IN - cw - 60, end - pad - top) + strip(F, base, d.url, { legal: d.disclaimer, note: d.asOf?.text && `As of ${d.asOf.text}` });
  }
  const h = head(F, d.series, d.asOf?.text, C.lit), nh = F.story ? 230 : 180, f = fit(label, { cut: 'serif400', w: IN, max: 58, min: 40, lead: 1.05, track: -.012, lines: 2 }), ly = h.y + 44 + nh + 40;
  let y = ly + f.height, b = lines(f, M, ly, { fill: C.paper }); if (long) { y += under(f, 26) + cap('sans500', F.body); b += text(long, M, y, { cut: 'sans500', size: F.body, fill: C.paper }); }
  return rect(0, 0, F.w, end, C.night) + h.svg + gain(big, M, h.y + 44, IN, nh, onNight(big)) + b + rows(M, y + 48, IN, end - pad - y - 48) + strip(F, base, d.url, { legal: d.disclaimer });
}
