// The club itself: recap, explainer, people, recruit, notice.
import { C, rect, text, lines, blk, lying, photo, row, wide, readable } from './page.mjs';
import { fit, wrap, cap, under } from './text.mjs';
import { head, strip, mention, dayOf, joined, placeOf } from './frame.mjs';

const TITLE = { cut: 'serif400', lead: .95, track: -.022 };
const para = (F, t, w, size = F.body) => t ? wrap(t, { cut: 'sans400', size, w, lead: 1.32 }) : null;

// A numbered list whose numerals are cut from blocks. It takes the room it is given.
function list(items, x, y, w, h, { max = 60, min = 34, num = C.maroon, ink = C.ink, rule = C.line } = {}) {
  let size = max, set, gap, nw; const n = items.length;
  for (; size >= min; size -= 2) { nw = size * 1.5; set = items.map(t => wrap(t, { cut: 'text400', size, w: w - nw, lead: 1.14 })); gap = size * .62; if (set.reduce((a, f) => a + f.height, 0) + gap * 2 * (n - 1) <= h) break; }
  const used = set.reduce((a, f) => a + f.height, 0), step = n > 1 ? Math.min(size * 1.05, (h - used) / (2 * (n - 1))) : 0; let at = y, svg = '';
  set.forEach((f, i) => { const c = cap('text400', size); if (i) { svg += rect(x, at, w, 2, rule); at += step; } svg += row(String(i + 1), x, at, c, num, { k: .9 }) + lines(f, x + nw, at, { fill: ink }); at += f.height + step; });
  return { svg, h: at - step - y };
}

// What comes next, in the ways it can be said: the given words first, the bare date last.
const nextUp = n => (!n ? [] : typeof n === 'string' ? [n] : [n.text, joined(n.date?.short, n.title, placeOf(n.place)), n.date?.short]).filter(Boolean).map(t => `Next: ${t}`);

// ---------------------------------------------------------------- recap
// The date is over, so it lies flat at the foot of the post.
export const recapPages = (d, format) => format === 'feed' && d.photo && d.takeaways?.length ? 2 : 1;
export function recap(d, F, base, page) {
  const { M, IN, top, end, pad } = F, items = d.takeaways ?? [], day = dayOf(d.date);
  const sig = more => strip(F, base, [d.materials?.text, d.materials?.url].filter(Boolean).join(': ') || 'bcfintech.org/events', { ...mention(d, nextUp(d.next)), more });
  const thin = 62, floor = Math.round(end - thin - 84), flat = (x, w) => day ? rect(x ? x : 0, floor, w, end - floor, C.lit) + blk(day, x + M, floor + 42, w - M * 2 + (x ? 12 : 0), thin, C.deep, lying(day, w - M * 2 + (x ? 12 : 0), 11)) : '', foot = day ? floor : end;
  if (F.wideFmt) {
    const cut = 880, tw = cut - M - 60, rx = cut + 56, rw = F.w - M - rx, h = head(F, d.series, d.kind, C.lit, { w: tw }), f = fit(d.title, { ...TITLE, w: tw, h: foot - 56 - h.y - 52, max: 170, min: 60 });
    const left = rect(0, 0, cut, end, C.maroon) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + (day ? rect(0, floor, cut, end - floor, C.lit) + blk(day, M, floor + 42, tw, thin, C.deep, lying(day, tw, 11)) : '');
    if (!d.photo && !items.length) { // nothing to list: the title takes the whole width
      const F2 = fit(d.title, { ...TITLE, w: IN, h: foot - 60 - h.y - 52, max: 210, min: 60 }), h2 = head(F, d.series, d.kind, C.lit);
      return rect(0, 0, F.w, end, C.maroon) + h2.svg + lines(F2, M, h2.y + 52, { fill: C.paper }) + flat(0, F.w) + sig();
    }
    if (d.photo) { // the photo takes the right half; the takeaways are in the caption and on the feed post
      return left + photo(d.photo, cut, 0, F.w - cut, end, base, { focus: 'xMidYMid' }) + sig();
    }
    const l = list(items, rx, 0, rw, end - top * 2 - 40, { max: 58, min: 36 }); return rect(cut, 0, F.w - cut, end, C.paper) + left + list(items, rx, (end - l.h) / 2, rw, l.h + 1, { max: 58, min: 36 }).svg + sig();
  }
  const h = head(F, d.series, d.kind, C.maroon);
  if (d.photo && page === 1) {
    const f = fit(d.title, { ...TITLE, w: IN, h: 300, max: 128, min: 62 }), small = { max: 46, min: 34 }, l = F.story && items.length ? list(items, M, 0, IN, 300, small) : null;
    const ty = Math.round(foot - pad - (l ? l.h + 60 : 0) - under(f, 0) - f.height), words = lines(f, M, ty) + (l ? list(items, M, foot - pad - l.h, IN, l.h + 1, small).svg : '') + flat(0, F.w) + sig(F.format === 'feed' && items.length > 0);
    if (F.story) { // the photo runs off the top, under Instagram's own buttons; every word is below it
      const hy = Math.round(ty - 46 - (h.y - top)); return rect(0, 0, F.w, end, C.paper) + photo(d.photo, 0, 0, F.w, hy - pad, base, { focus: 'xMidYMid' }) + head(F, d.series, d.kind, C.maroon, { y: hy }).svg + words;
    }
    const py = Math.round(h.y + 42); return rect(0, 0, F.w, end, C.paper) + h.svg + photo(d.photo, 0, py, F.w, ty - pad - 6 - py, base, { focus: 'xMidYMid' }) + words;
  }
  const second = d.photo && page === 2, f = fit(d.title, { ...TITLE, w: IN, h: second ? 200 : !items.length ? foot - pad * 2 - h.y - 52 : F.story ? 430 : 390, max: second ? 92 : items.length ? 150 : 232, min: 60 }), ty = h.y + 52, ly = ty + f.height + under(f, 92), room = foot - pad - 10 - ly;
  const l = items.length ? list(items, M, ly, IN, room, { max: 60 }) : null;
  return rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, ty) + (l ? list(items, M, foot - pad - 10 - l.h, IN, l.h + 1, { max: 60 }).svg : '') + flat(0, F.w) + sig();
}

// ---------------------------------------------------------------- explainer
// The staircase: each step is a floor, and the floors get higher from page to page, so
// swiping climbs. When every step is named in a word or two, the names are set in blocks as
// tall as their floor; otherwise the names stay in serif and the numbers are the blocks.
const rise = (k, n, lo, hi) => Math.round(lo + (hi - lo) * (n > 1 ? k / (n - 1) : 1));
// How tall the names may stand in blocks: 0 when one of them is too long to read that way on a
// phone (under 29 a letter), three times a letter's width when they are tight, and no limit otherwise.
const loudness = (steps, w) => { const each = Math.min(...steps.map((s, i) => s.title.length <= 14 && readable(s.title, 1e4, 1) ? w(i) / s.title.length : 0)); return each < 29 ? 0 : each < 34 ? each * 3 : Infinity; };
export const explainerPages = (d, format) => format === 'feed' ? 1 + d.steps.length : 1;
// The names of all steps at one size: the largest that every one of them can take.
function named(steps, w, o) {
  const at = max => steps.map((s, i) => fit(s.title, { cut: 'serif500', lead: 1, ...o, w: w(i), max })); return at(Math.min(...at(o.max).map(f => f.size)));
}
// One picture with every step. When it gets tight the names go back to serif first, and then
// the sentences go; the feed post and the caption carry the detail.
function stairsWide(d, F, say, loud = Infinity) {
  const { M, end } = F, steps = d.steps, n = steps.length, cw = F.w / n, x0 = i => Math.round(i * cw), gut = n > 4 ? 24 : 36, size = 36, word = 74, h = head(F, d.series, null, C.maroon);
  const box = i => { const x = i ? x0(i) + 3 : 0, w = x0(i + 1) - x - (i < n - 1 ? 3 : 0), L = i ? x + gut : M; return { x, w, L, tw: i === n - 1 ? F.w - Math.max(M, gut) - L : x + w - gut - L }; };
  const set = steps.map((s, i) => say ? wrap(s.text, { cut: 'sans500', size, w: box(i).tw, lead: 1.24 }) : null), name = (loud = Math.min(loud, loudness(steps, i => box(i).tw))) ? null : named(steps, i => box(i).tw, say ? { h: 150, max: 58, min: 36 } : { h: 150, max: 84, min: 36 }), nh = name ? Math.max(...name.map(f => f.height)) : 0;
  const least = Math.max(...steps.map((s, i) => 80 + (name ? (say ? name[i].height : nh + 36 + 70) : word) + (set[i] ? 30 + set[i].height : 0))), lo = say ? least : Math.max(least, 200), hi = Math.min(end - 70, lo + (say || name ? 260 : 330)), free = end - rise(Math.max(1, n - 3), n, lo, hi) - h.y - 48 - 58;
  const f = fit(d.title, { ...TITLE, w: n > 3 ? Math.round(cw * (n - 2)) - M - 20 : F.w - M * 2 - cw, h: Math.max(90, free), max: say ? 120 : 150, min: 46 });
  if (say && (f.size < 58 || f.height > free + 1 || n > 4)) return loud && n < 5 ? stairsWide(d, F, true, 0) : stairsWide(d, F, false);
  const room = steps.map((s, i) => rise(i, n, lo, hi) - 80 - (set[i] ? 30 + set[i].height : 0)), low = Math.min(loud, ...room);
  return rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, h.y + 48) + steps.map((s, i) => {
    const b = box(i), H = rise(i, n, lo, hi), y = end - H, t = set[i], under1 = y + 40 + nh + 36;
    return rect(b.x, y, b.w, H, C.lit) + (name ? lines(name[i], b.L, y + 40, { fill: C.deep }) + (say ? '' : blk(String(s.n), b.L, under1, b.tw, end - 40 - under1, C.deep)) : blk(s.title, b.L, y + 40, b.tw, loud < Infinity ? low : room[i], C.deep)) + (t ? lines(t, b.L, end - 40 - t.height) : '');
  }).join('');
}
function stairsTall(d, F, say) { // rows instead of columns
  const { M, IN, end } = F, steps = d.steps, n = steps.length, g = 6, tx = M + 444, tw = F.w - M - tx, h = head(F, d.series, null, C.maroon), col = say ? 400 : IN, loud = loudness(steps, () => col), num = loud ? 0 : say ? 84 : 170, nx = M + (num ? num + (say ? 30 : 50) : 0), wx = M + col - nx;
  const f = fit(d.title, { ...TITLE, w: IN, h: n > 4 ? 320 : 360, max: 132, min: 60 }), y0 = Math.round(h.y + 52 + f.height + under(f, 56)), all = end - y0 - g * (n - 1);
  const name = loud ? null : named(steps, () => wx, { h: all / n - 40, max: say ? 60 : 88, min: 34, lead: 1.02 }), tall = set => Math.max(...steps.map((s, i) => 52 + Math.max(set?.[i].height ?? 0, name?.[i].height ?? 50)));
  let set = null; for (let size = 40; say && size >= 34 && !set; size -= 2) { const t = steps.map(s => wrap(s.text, { cut: 'sans500', size, w: tw, lead: 1.24 })); if (tall(t) * n <= all) set = t; }
  if (say && !set) return stairsTall(d, F, false);
  const need = tall(set), spare = Math.max(0, all - need * n), sum = steps.reduce((a, _, i) => a + .55 + i, 0), H = steps.map((_, i) => need + spare * (.55 + i) / sum), low = Math.min(loud, H[0] - 56); let y = y0;
  return rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, h.y + 52) + steps.map((s, i) => {
    const Y = y, mid = Y + H[i] / 2, bh = loud < Infinity ? low : H[i] - 56; y += H[i] + g;
    return rect(0, Y, F.w, i === n - 1 ? end - Y : H[i], C.lit) + (num ? blk(String(s.n), M, Y + 26, num, H[i] - 52, C.deep) + lines(name[i], nx, mid - name[i].height / 2, { fill: C.deep }) : blk(s.title, M, mid - bh / 2, wx, bh, C.deep)) + (set ? lines(set[i], tx, mid - set[i].height / 2) : '');
  }).join('');
}
export function explainer(d, F, base, page) {
  const { M, IN, top, end, pad } = F, steps = d.steps, n = steps.length, sig = more => strip(F, base, d.url, { ...mention(d), more });
  if (F.wideFmt) return stairsWide(d, F, true) + sig();
  if (F.story) return stairsTall(d, F, true) + sig();
  const lo = 250, hi = 690;
  if (page === 1) {
    const h = head(F, d.series, null, C.maroon), f = fit(d.title, { ...TITLE, w: IN, h: 400, max: 150, min: 70 }), ty = h.y + 52, b0 = Math.round(ty + f.height + under(f, 58)), all = end - b0, cw = F.w / n;
    const H = i => Math.round(Math.max(170, all * (.3 + .7 * (n > 1 ? i / (n - 1) : 1)))), free = k => Math.min(IN, cw * k - M - (k < n ? 40 : 0));
    // The sentence runs as wide as it can and still stay above the steps under it.
    let p = null; for (let k = n; k >= 1 && !p; k--) { const q = para(F, d.line, free(k)); if (q && all - H(k - 1) - 40 >= q.height) p = q; }
    return rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, ty) + (p ? lines(p, M, b0) : '') + steps.map((s, i) => {
      const x = Math.round(i * cw) + (i ? 3 : 0), w = Math.round((i + 1) * cw) - x - (i < n - 1 ? 3 : 0), y = end - H(i), L = i ? 30 : M, R = i === n - 1 ? M : 30, t = String(s.n), bh = H(i) - 68;
      return rect(x, y, w, H(i), C.lit) + blk(t, x + L, y + 34, Math.min(w - L - R, wide(t, bh, Infinity, t === '1' ? 1.5 : 1.35)), bh, C.deep);
    }).join('') + sig(true);
  }
  const k = page - 2, s = steps[k], H = rise(k, n, lo, hi), y = end - H, h = head(F, d.series, `${s.n} of ${n}`, C.maroon), big = loudness(steps, () => IN), nw = 210, t = big ? null : fit(s.title, { cut: 'serif400', w: IN - nw - 56, h: H - pad * 2, max: 150, min: 56, lead: .96, track: -.02 });
  const f = fit(s.text, { cut: 'serif400', w: IN, h: y - pad - 20 - h.y - 54, max: 150, min: 50, lead: .98, track: -.02 });
  return rect(0, 0, F.w, end, C.paper) + h.svg + lines(f, M, h.y + 54) + rect(0, y, F.w, H, C.lit) + (big ? blk(s.title, M, y + pad, IN, H - pad * 2, C.deep) : blk(String(s.n), M, y + pad, nw, H - pad * 2, C.deep) + lines(t, M + nw + 56, y + pad, { fill: C.deep })) + sig(page < n + 1);
}

// ---------------------------------------------------------------- people
export function people(d, F, base) {
  const { M, IN, end, pad } = F, sig = () => strip(F, base, d.url, mention(d)), names = String(d.name).split(' ');
  if (F.wideFmt) {
    const pw = d.photo ? end : 0, w = F.w - pw - M - 60 - (pw ? 0 : 4), h = head(F, d.series, null, C.deep), p = para(F, d.line, w), r = fit(d.role, { cut: 'serif400', w, h: 130, max: 64, min: 44, lead: 1.02, track: -.015 });
    const py = end - pad - (p ? p.height : 0), ry = py - (p ? 40 : 0) - r.height, y = h.y + 46, room = ry - 48 - y, two = names.length > 1, first = names.slice(0, -1).join(' '), last = names.at(-1), one = room < 250;
    return rect(0, 0, F.w, end, C.lit) + (pw ? photo(d.photo, F.w - pw, 0, pw, end, base) : '') + h.svg + (two && !one ? blk(first, M, y, w, (room - 28) / 2, C.deep) + blk(last, M, y + (room + 28) / 2, w, (room - 28) / 2, C.deep) : blk(d.name, M, y, w, room, C.deep)) + lines(r, M, ry) + (p ? lines(p, M, py) : '') + sig();
  }
  // The portrait runs off the corner and the narrow column beside it says who this is; a
  // role too long for the column goes under the name.
  const col = 300, p = para(F, d.line, IN), side = d.photo && fit(d.role, { cut: 'serif500', w: col - M - 26, max: 46, min: 24, lead: 1.06, track: -.012, lines: 3 }), beside = side && side.size >= 36, under2 = d.photo && !beside ? fit(d.role, { cut: 'serif500', w: IN, h: 110, max: 50, min: 38, lead: 1.06, track: -.012 }) : null;
  const y1 = end - pad - (p ? p.height : 0), y2 = y1 - (under2 ? under2.height + (p ? 40 : 0) : 0), nh = d.name.length > 16 ? 150 : 176, ny = y2 - (p || under2 ? 42 : 0) - nh;
  if (!d.photo) {
    const h = head(F, d.series, d.role, C.deep), y = h.y + 50, two = names.length > 1, room = (p ? y1 - 48 : end - pad) - y, a = (room - 34) / 2;
    return rect(0, 0, F.w, end, C.lit) + h.svg + (two ? blk(names.slice(0, -1).join(' '), M, y, IN, a, C.deep) + blk(names.at(-1), M, y + a + 34, IN, a, C.deep) : blk(d.name, M, y, IN, room, C.deep)) + (p ? lines(p, M, y1) : '') + sig();
  }
  const y0 = F.story ? 250 : 0, ph = Math.round(ny - 40 - y0), pw = F.w - col, h = head(F, d.series, null, C.deep, { w: col - M - 20 });
  return rect(0, 0, F.w, end, C.lit) + photo(d.photo, col, y0, pw, ph, base) + h.svg + (beside ? lines(side, M, y0 + ph - side.height, { fill: C.deep }) : '') + blk(d.name, M, ny, IN, nh, C.deep) + (under2 ? lines(under2, M, y2, { fill: C.deep }) : '') + (p ? lines(p, M, y1) : '') + sig();
}

// ---------------------------------------------------------------- recruit
// An open seat is a block nobody has filled yet: an outline made of cells.
function seat(x, y, w, h, name, { ink = C.lit, size = 46, tag = 32 } = {}) {
  const u = 10, n = Math.max(3, Math.round(w / u / 2)), m = Math.max(3, Math.round(h / u / 2)), sx = w / (n * 2 - 1), sy = h / (m * 2 - 1), pad = h < 170 ? 28 : 34, slim = h < 150; let svg = '';
  for (let i = 0; i < n; i++) svg += rect(x + i * 2 * sx, y, sx, u, ink) + rect(x + i * 2 * sx, y + h - u, sx, u, ink);
  for (let j = 0; j < m; j++) svg += rect(x, y + j * 2 * sy, u, sy, ink) + rect(x + w - u, y + j * 2 * sy, u, sy, ink);
  const f = fit(name, { cut: 'serif400', w: w - pad * 2, h: slim ? h - 34 : h - pad * 2 - cap('sans600', tag) - 26, max: size, min: 34, lead: 1.04, track: -.012 });
  return svg + (slim ? '' : text('Open seat', x + pad, y + pad + cap('sans600', tag), { cut: 'sans600', size: tag, fill: ink })) + lines(f, x + pad, slim ? y + (h - f.height) / 2 : y + h - pad - f.height, { fill: C.paper });
}
// Seats in rows of two. Low boxes share one label above them.
function seats(names, x, y, w, h, tag = 32) {
  const cols = names.length > 1 && w > 700 ? 2 : 1, rowsN = Math.ceil(names.length / cols), g = 24, c = cap('sans600', tag), slim = (h - g * (rowsN - 1)) / rowsN < 150, up = slim ? c + 26 : 0, sh = (h - up - g * (rowsN - 1)) / rowsN;
  return (slim ? text(names.length > 1 ? 'Open seats' : 'Open seat', x, y + c, { cut: 'sans600', size: tag, fill: C.lit }) : '')
    + names.map((s, i) => { const r = Math.floor(i / cols), alone = cols === 2 && i === names.length - 1 && i % 2 === 0, sw = alone ? w : (w - g * (cols - 1)) / cols; return seat(x + (i % cols) * (sw + g), y + up + r * (sh + g), sw, slim ? Math.min(sh, 149) : sh, s, { size: slim ? 42 : rowsN > 2 ? 44 : 56, tag }); }).join('');
}
export const recruitPages = (d, format) => format === 'feed' && (d.seats?.length || d.points?.length) ? 2 : 1;
export function recruit(d, F, base, page) {
  const { M, IN, top, end, pad } = F, word = 'JOIN', pts = d.points ?? [], open = d.seats ?? [], sig = more => strip(F, base, d.cta?.url, { ...mention(d, d.cta?.text), more });
  const dots = (x, y, w, fill, size) => { let at = y, svg = ''; const c = cap('sans500', size); pts.forEach((t, i) => { const f = wrap(t, { cut: 'sans500', size, w: w - 44, lead: 1.24 }); if (i) at += size * .62; svg += rect(x, at + (c - 18) / 2, 18, 18, fill) + lines(f, x + 44, at, { fill }); at += f.height; }); return { svg, h: at - y }; };
  if (F.wideFmt) {
    const cut = 960, tw = cut - M - 60, dx = cut + 52, dw = F.w - M + 12 - dx, h = head(F, d.series, null, C.lit), p = open.length ? null : para(F, d.line, tw), rowsN = Math.ceil(open.length / 2), sh = !open.length ? 0 : rowsN === 1 ? 190 : 52 + rowsN * 98 + (rowsN - 1) * 24, q = dots(dx, 0, dw, C.ink, 38);
    const f = fit(d.title, { ...TITLE, w: tw, h: end - pad - (sh ? sh + 60 : p ? p.height + 54 : 0) - h.y - 50, max: 160, min: 44 });
    return rect(0, 0, cut, end, C.maroon) + rect(cut, 0, F.w - cut, end, C.lit) + h.svg + lines(f, M, h.y + 50, { fill: C.paper }) + (sh ? seats(open, M, end - pad - sh, tw, sh, F.small) : p ? lines(p, M, end - pad - p.height, { fill: C.paper }) : '')
      + blk(word, dx, top, dw, end - pad - (pts.length ? q.h + 46 : 0) - top, C.deep) + dots(dx, end - pad - q.h, dw, C.ink, 38).svg + sig();
  }
  if (page === 2) {
    const h = head(F, d.series, null, C.lit); let y = h.y + 56, b = h.svg;
    pts.forEach((t, i) => { const f = fit(t, { cut: 'serif400', w: IN - 62, max: 66, min: 48, lead: 1.04, track: -.012, lines: 2 }); if (i) { y += 34; b += rect(M, y, IN, 2, '#a9505c'); y += 36; } b += rect(M, y + (cap('serif400', f.size) - 26) / 2, 26, 26, C.lit) + lines(f, M + 62, y, { fill: C.paper }); y += f.height + under(f, 0) * .5; });
    if (pts.length) y += 64;
    return rect(0, 0, F.w, end, C.maroon) + b + (open.length ? seats(open, M, y, IN, end - pad - y) : '') + sig();
  }
  // Page 1 (and the whole story): the word takes what is left. If too little is left, the
  // sentence goes, then the points.
  const h = head(F, d.series, null, C.lit), low = F.story, rowsN = Math.ceil(open.length / 2), sh = !low || !open.length ? 0 : rowsN === 1 ? 190 : 50 + rowsN * 100 + (rowsN - 1) * 24;
  for (const [say, tell] of [[true, true], [false, true], [false, false]]) {
    const p = say ? para(F, d.line, IN) : null, q = low && tell && pts.length ? dots(M, 0, IN, C.ink, F.body) : { h: 0 }, f = fit(d.title, { ...TITLE, w: IN, h: low ? (sh > 200 ? 260 : 330) : 460, max: low ? 150 : 176, min: 60 });
    let y = h.y + 52, b = h.svg + lines(f, M, y, { fill: C.paper }); y += f.height;
    if (p) { y += under(f, 46); b += lines(p, M, y, { fill: C.paper }); y += p.height; }
    if (sh) { y += p ? 48 : under(f, 50); b += seats(open, M, y, IN, sh); y += sh; }
    y = Math.round(y + (p || sh ? pad + 8 : under(f, pad + 8))); const wy = y + pad, wh = end - pad - wy - (q.h ? q.h + 44 : 0);
    if (wh < 150 && (say || tell)) continue;
    return rect(0, 0, F.w, y, C.maroon) + rect(0, y, F.w, end - y, C.lit) + b + blk(word, M, wy, IN, wh, C.deep) + (q.h ? dots(M, end - pad - q.h, IN, C.ink, F.body).svg : '') + sig(F.format === 'feed' && recruitPages(d, 'feed') > 1);
  }
}

// ---------------------------------------------------------------- notice
export function notice(d, F, base) {
  const { M, IN, top, end, pad } = F, sig = () => strip(F, base, d.cta?.url || 'bcfintech.org', { ...mention(d), word: false });
  if (F.wideFmt) {
    const cut = 960, tw = cut - M - 60, dx = cut + 52, dw = F.w - M + 12 - dx, h = head(F, d.series, null, C.lit), p = para(F, d.line, tw, 44), f = fit(d.title, { ...TITLE, w: tw, h: end - pad - (p ? p.height + 56 : 0) - h.y - 52, max: 196, min: 60 });
    return rect(0, 0, cut, end, C.maroon) + rect(cut, 0, F.w - cut, end, C.lit) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + (p ? lines(p, M, end - pad - p.height, { fill: C.paper }) : '') + blk('FOBC', dx, top, dw, end - pad - top, C.deep) + sig();
  }
  const h = head(F, d.series, null, C.lit), f = fit(d.title, { ...TITLE, w: IN, h: 560, max: 232, min: 74 }), p = para(F, d.line, IN, F.body + 8); let y = h.y + 54, b = h.svg + lines(f, M, y, { fill: C.paper }); y += f.height;
  if (p) { y += under(f, 54); b += lines(p, M, y, { fill: C.paper }); y += p.height; }
  y = Math.round(y + (p ? pad + 14 : under(f, pad + 6))); return rect(0, 0, F.w, y, C.maroon) + rect(0, y, F.w, end - y, C.lit) + b + blk('FOBC', M, y + pad, IN, end - y - pad * 2, C.deep) + sig();
}
