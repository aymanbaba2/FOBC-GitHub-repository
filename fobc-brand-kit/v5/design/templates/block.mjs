// FOBC Block: the kit's own alphabet for numbers, dates, tickers, and one-word signals.
//
// It is elastic. Give it a box and it fills the box exactly: strokes keep their
// thickness, only the space inside the letters stretches. Every edge is cut from square
// cells, the same square the website is built from.
//
// block('DEC 3', { w: 960, h: 420 }) -> { d, w, h, cell, missing }   (d is an SVG path)

const FIXED = new Set(['I', '.', ',', ':', '!', '’', "'", '|']);
const FLEX = { M: 1.36, W: 1.36, '%': 1.36, '1': .74, '+': .86, '−': .74, '-': .6, '–': .8, ' ': .34, '/': .7, '#': 1.16, J: .92, L: .92, F: .94, E: .94, '×': .8 };

class Cells {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Uint8Array(w * h); }
  rect(x0, y0, x1, y1, v = 1) {
    x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(this.w, Math.round(x1)); y1 = Math.min(this.h, Math.round(y1));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.c[y * this.w + x] = v;
    return this;
  }
  put(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = v; }
  stamp(g, x0, y0) { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.c[y * g.w + x]) this.put(x0 + x, y0 + y, 1); return this; }
  // A stepped corner: every cell closer than n steps to (x, y), going dx, dy.
  step(x, y, dx, dy, n, v) { for (let j = 0; j < n; j++) for (let i = 0; i + j < n; i++) this.put(dx > 0 ? x + i : x - 1 - i, dy > 0 ? y + j : y - 1 - j, v); return this; }
  // A notch cut into a vertical edge at height y.
  notch(x, y, dx, n) { for (let i = 0; i < n; i++) for (let j = -(n - i); j < n - i; j++) this.put(dx > 0 ? x + i : x - 1 - i, y + j, 0); return this; }
  poly(pts, v = 1) {
    for (let y = 0; y < this.h; y++) {
      const cy = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= cy) !== (by <= cy)) xs.push(ax + (cy - ay) / (by - ay) * (bx - ax)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - .5)); x < Math.min(this.w, xs[i + 1] - .5 + 1e-6); x++) this.c[y * this.w + x] = v;
    }
    return this;
  }
}

// Each glyph: (cells, w, h, s = stem, b = bar, n = corner step). Coordinates are cells.
const mid = (h, b, k = .48) => Math.round((h - b) * k);
const slant = (s, b, w, h, k) => Math.min(w * .42, Math.max(s * k, b * 1.15 * w / h)); // a diagonal's width, never a hairline
const G = {
  O(g, w, h, s, b, n) { g.rect(0, 0, w, h).rect(s, b, w - s, h - b, 0); corners(g, 0, 0, w, h, n); inner(g, s, b, w - s, h - b, n - 1); },
  A(g, w, h, s, b, n) { const m = mid(h, b, .6); g.rect(0, 0, w, h).rect(s, b, w - s, m, 0).rect(s, m + b, w - s, h, 0); corners(g, 0, 0, w, h, n, 'tl tr'); inner(g, s, b, w - s, m, n - 1, 'tl tr'); },
  B(g, w, h, s, b, n) { const m = mid(h, b); g.rect(0, 0, w, h).rect(s, b, w - s, m, 0).rect(s, m + b, w - s, h - b, 0).notch(w, m + Math.round(b / 2), -1, n); corners(g, 0, 0, w, h, n, 'tr br'); inner(g, s, b, w - s, m, n - 1, 'tr br'); inner(g, s, m + b, w - s, h - b, n - 1, 'tr br'); },
  C(g, w, h, s, b, n) { const t = term(h, b), k = hook(t, b, n); g.rect(0, 0, w, h).rect(s, b, w - s, h - b, 0).rect(w - s, t, w, h - t, 0); corners(g, 0, 0, w, h, n); inner(g, s, b, w - s, h - b, n - 1, k ? 'tl tr bl br' : 'tl bl'); },
  D(g, w, h, s, b, n) { g.rect(0, 0, w, h).rect(s, b, w - s, h - b, 0); corners(g, 0, 0, w, h, n + 1, 'tr br'); inner(g, s, b, w - s, h - b, n, 'tr br'); },
  E(g, w, h, s, b) { const m = mid(h, b); g.rect(0, 0, s, h).rect(0, 0, w, b).rect(0, m, w * .86, m + b).rect(0, h - b, w, h); },
  F(g, w, h, s, b) { const m = mid(h, b); g.rect(0, 0, s, h).rect(0, 0, w, b).rect(0, m, w * .86, m + b); },
  G(g, w, h, s, b, n) { const t = term(h, b), m = mid(h, b, .54), k = hook(t, b, n); g.rect(0, 0, w, h).rect(s, b, w - s, h - b, 0).rect(w - s, t, w, m, 0).rect(w * .52, m, w, m + b); corners(g, 0, 0, w, h, n); inner(g, s, b, w - s, h - b, n - 1, k ? 'tl tr bl br' : 'tl bl br'); },
  H(g, w, h, s, b) { const m = mid(h, b); g.rect(0, 0, s, h).rect(w - s, 0, w, h).rect(0, m, w, m + b); },
  I(g, w, h) { g.rect(0, 0, w, h); },
  J(g, w, h, s, b, n) { g.rect(w - s, 0, w, h).rect(0, h - b, w, h).rect(0, h - term(h, b), s, h); corners(g, 0, 0, w, h, n, 'bl br'); inner(g, s, 0, w - s, h - b, n - 1, hook(term(h, b), b, n) ? 'bl br' : 'br'); },
  K(g, w, h, s, b) { const m = h * .5, k = s * .95; g.rect(0, 0, s, h).poly([[w - k, 0], [w, 0], [s + k * .7, m + b * .2], [s, m + b * .7], [s, m - b * .7]]).poly([[s, m - b * .75], [s + k * .75, m - b * .75], [w, h], [w - k * 1.05, h], [s, m + b * .4]]); },
  L(g, w, h, s, b) { g.rect(0, 0, s, h).rect(0, h - b, w, h); },
  M(g, w, h, s, b, n) { const c = Math.round((w - s) / 2); g.rect(0, 0, w, b).rect(0, 0, s, h).rect(w - s, 0, w, h).rect(c, 0, c + s, h * .7); corners(g, 0, 0, w, h, n, 'tr'); inner(g, s, b, c, h, n - 1, 'tr'); inner(g, c + s, b, w - s, h, n - 1, 'tl tr'); },
  N(g, w, h, s, b) { g.rect(0, 0, s, h).rect(w - s, 0, w, h).poly([[0, 0], [slant(s, b, w, h, 1.12), 0], [w, h], [w - slant(s, b, w, h, 1.12), h]]); },
  P(g, w, h, s, b, n) { const m = mid(h, b, .54); g.rect(0, 0, w, m + b).rect(0, 0, s, h).rect(s, b, w - s, m, 0); corners(g, 0, 0, w, m + b, n, 'tr br'); inner(g, s, b, w - s, m, n - 1, 'tr br'); },
  Q(g, w, h, s, b, n) { G.O(g, w, h, s, b, n); g.rect(w - s, h - b, w, h).rect(w - s * 1.55, h - b * 2, w - s * .5, h - b * .5); },
  R(g, w, h, s, b, n) { const m = mid(h, b, .52); g.rect(0, 0, w, h).rect(s, b, w - s, m, 0).rect(s, m + b, w - s, h, 0).notch(w, m + Math.round(b / 2), -1, n); corners(g, 0, 0, w, h, n, 'tr'); inner(g, s, b, w - s, m, n - 1, 'tr br'); inner(g, s, m + b, w - s, h, n - 1, 'tr'); },
  S(g, w, h, s, b, n) { sFlow(g, w, h, s, b, n, true, true); },
  T(g, w, h, s, b) { const c = Math.round((w - s) / 2); g.rect(0, 0, w, b).rect(c, 0, c + s, h); },
  U(g, w, h, s, b, n) { g.rect(0, 0, s, h).rect(w - s, 0, w, h).rect(0, h - b, w, h); corners(g, 0, 0, w, h, n, 'bl br'); inner(g, s, 0, w - s, h - b, n - 1, 'bl br'); },
  V(g, w, h, s) { const o = w / 2 - s * .56, k = Math.min(h, w * 1.05), y = h - k, a = Math.max(1, w / 2 - s); g.poly([[0, 0], [w, 0], [w, y], [w - o, h], [o, h], [0, y]]).poly([[s, 0], [w - s, 0], [w - s, y], [w / 2, y + k * a / o], [s, y]], 0); },
  W(g, w, h, s, b, n) { const c = Math.round((w - s) / 2); g.rect(0, h - b, w, h).rect(0, 0, s, h).rect(w - s, 0, w, h).rect(c, h * .3, c + s, h); corners(g, 0, 0, w, h, n, 'bl br'); inner(g, s, 0, c, h - b, n - 1, 'bl br'); inner(g, c + s, 0, w - s, h - b, n - 1, 'bl br'); },
  X(g, w, h, s, b) { const k = slant(s, b, w, h, 1.12); g.poly([[0, 0], [k, 0], [w, h], [w - k, h]]).poly([[w - k, 0], [w, 0], [k, h], [0, h]]); },
  Y(g, w, h, s, b, n) { const m = mid(h, b, .56), c = Math.round((w - s) / 2); g.rect(0, 0, s, m + b).rect(w - s, 0, w, m + b).rect(0, m, w, m + b).rect(c, m, c + s, h); corners(g, 0, 0, w, m + b, n, 'bl br'); inner(g, s, 0, w - s, m, n - 1, 'bl br'); },
  Z(g, w, h, s, b) { const k = slant(s, b, w, h, 1.15); g.rect(0, 0, w, b).rect(0, h - b, w, h).poly([[w - k, b - .01], [w, b - .01], [k, h - b + .01], [0, h - b + .01]]); },
  0(g, w, h, s, b, n) { G.O(g, w, h, s, b, n); },
  1(g, w, h, s, b, n) { const c = Math.round((w - s) * .58); g.rect(c, 0, c + s, h).rect(0, h - b, w, h).rect(0, n, c, n + b); g.step(c, n, -1, 1, 0, 0); for (let i = 0; i < n; i++) g.rect(c - (n - i), i, c, n); },
  2(g, w, h, s, b, n) { sFlow(g, w, h, s, b, n, false, true); },
  3(g, w, h, s, b, n) { const m = mid(h, b), t = term(h, b); g.rect(0, 0, w, h).rect(s, b, w - s, m, 0).rect(s, m + b, w - s, h - b, 0).rect(0, t, s, h - t, 0).rect(0, b, w * .3, h - b, 0).rect(0, 0, s, t).rect(0, h - t, s, h).notch(w, m + Math.round(b / 2), -1, n); corners(g, 0, 0, w, h, n); const k = hook(t, b, n); inner(g, s, b, w - s, m, n - 1, k ? 'tl tr br' : 'tr br'); inner(g, s, m + b, w - s, h - b, n - 1, k ? 'tr br bl' : 'tr br'); },
  4(g, w, h, s, b, n) { const m = mid(h, b, .66), r = Math.round(w - s * 1.42); g.rect(0, 0, s, m + b).rect(0, m, w, m + b).rect(r, 0, r + s, h); },
  5(g, w, h, s, b, n) { sFlow(g, w, h, s, b, n, true, false); },
  6(g, w, h, s, b, n) { const m = mid(h, b, .46), t = term(h, b); g.rect(0, 0, w, h).rect(s, b, w, m, 0).rect(w - s, 0, w, t).rect(s, m + b, w - s, h - b, 0); corners(g, 0, 0, w, h, n); g.step(w, m, -1, 1, n, 0); inner(g, s, b, w - s, m, n - 1, hook(t, b, n) ? 'tl tr' : 'tl'); inner(g, s, m + b, w - s, h - b, n - 1); },
  7(g, w, h, s, b) { const k = slant(s, b, w * .64, h, 1.12); g.rect(0, 0, w, b).rect(0, 0, s * .9, term(h, b) * .92).poly([[w - k, b - .01], [w, b - .01], [w * .36 + k, h], [w * .36, h]]); },
  8(g, w, h, s, b, n) { const m = mid(h, b), y = m + Math.round(b / 2); g.rect(0, 0, w, h).rect(s, b, w - s, m, 0).rect(s, m + b, w - s, h - b, 0).notch(w, y, -1, n).notch(0, y, 1, n); corners(g, 0, 0, w, h, n); inner(g, s, b, w - s, m, n - 1); inner(g, s, m + b, w - s, h - b, n - 1); },
  9(g, w, h, s, b, n) { const m = mid(h, b, .54), t = term(h, b); g.rect(0, 0, w, h).rect(s, b, w - s, m, 0).rect(0, m + b, w - s, h - b, 0).rect(0, h - t, s, h); corners(g, 0, 0, w, h, n); g.step(0, m + b, 1, -1, n, 0); inner(g, s, b, w - s, m, n - 1); inner(g, s, m + b, w - s, h - b, n - 1, hook(t, b, n) ? 'br bl' : 'br'); },
  '$'(g, w, h, s, b, n) { const p = Math.max(1, Math.round(b * .62)), c = Math.round((w - s) / 2); const q = new Cells(w, h - p * 2); sFlow(q, w, h - p * 2, s, b, n, true, true); for (let y = 0; y < q.h; y++) for (let x = 0; x < w; x++) if (q.c[y * w + x]) g.put(x, y + p, 1); g.rect(c, 0, c + s, p + 1).rect(c, h - p - 1, c + s, h); },
  '%'(g, w, h, s, b, n) { const rw = Math.round(w * .42), rh = Math.round(h * .44), t = Math.max(1, Math.round(Math.min(s * .8, rw * .33))), v = Math.max(1, Math.round(Math.min(b * .8, rh * .31))), k = Math.max(1, n - 1), z = Math.max(t, s * .62); for (const [x, y] of [[0, 0], [w - rw, h - rh]]) { g.rect(x, y, x + rw, y + rh).rect(x + t, y + v, x + rw - t, y + rh - v, 0); corners(g, x, y, x + rw, y + rh, k); } g.poly([[w * .86 - z / 2, 0], [w * .86 + z / 2, 0], [w * .14 + z / 2, h], [w * .14 - z / 2, h]]); },
  '#'(g, w, h, s, b) { const t = Math.round(s * .8), v = Math.round(b * .8); g.rect(w * .2, 0, w * .2 + t, h).rect(w * .8 - t, 0, w * .8, h).rect(0, h * .26, w, h * .26 + v).rect(0, h * .74 - v, w, h * .74); },
  '+'(g, w, h, s, b) { const m = mid(h, b, .5), a = Math.round(Math.min(h * .32, w * .5 + b)); const c = Math.round((w - s) / 2), y = m + b / 2; g.rect(0, m, w, m + b).rect(c, y - a, c + s, y + a); },
  '−'(g, w, h, s, b) { const m = mid(h, b, .5); g.rect(0, m, w, m + b); },
  '-'(g, w, h, s, b) { G['−'](g, w, h, s, b); }, '–'(g, w, h, s, b) { G['−'](g, w, h, s, b); },
  '×'(g, w, h, s, b) { const a = Math.min(w, h * .5), y = (h - a) / 2, k = s; g.poly([[0, y], [k, y], [w, y + a], [w - k, y + a]]).poly([[w - k, y], [w, y], [k, y + a], [0, y + a]]); },
  '.'(g, w, h, s, b) { g.rect(0, h - b, w, h); },
  ','(g, w, h, s, b) { const y = h - Math.round(b * 1.55); g.rect(0, y, w, y + b).rect(w * .45, y + b, w, h); },
  ':'(g, w, h, s, b) { const y = Math.max(Math.round(h * .24), Math.round(h / 2 - b * 1.9)); g.rect(0, y, w, y + b).rect(0, h - y - b, w, h - y); },
  '!'(g, w, h, s, b) { g.rect(0, 0, w, h - b * 1.8).rect(0, h - b, w, h); },
  '?'(g, w, h, s, b, n) { const m = mid(h, b, .5), c = Math.round((w - s) / 2); g.rect(0, 0, w, b).rect(0, 0, s, term(h, b)).rect(w - s, 0, w, m + b).rect(c, m, w, m + b).rect(c, m, c + s, h - b * 1.7).rect(c, h - b, c + s, h); corners(g, 0, 0, w, m + b, n, 'tl tr br'); inner(g, s, b, w - s, m, n - 1, hook(term(h, b), b, n) ? 'tl tr br' : 'tr br'); },
  '’'(g, w, h, s, b) { g.rect(0, 0, w, b * 1.5); }, "'"(g, w, h, s, b) { g.rect(0, 0, w, b * 1.5); },
  '/'(g, w, h, s) { g.poly([[w - s, 0], [w, 0], [s, h], [0, h]]); },
  ' '() {},
};
// How far a terminal hangs down: never so far that the letter closes up.
const term = (h, b) => Math.round(Math.max(b, Math.min(h * .3, (h - b) * .46 - b * 1.05)));
const hook = (t, b, n) => t >= b + Math.max(2, n);
function corners(g, x0, y0, x1, y1, n, which = 'tl tr bl br') { if (n < 1) return; if (which.includes('tl')) g.step(x0, y0, 1, 1, n, 0); if (which.includes('tr')) g.step(x1, y0, -1, 1, n, 0); if (which.includes('bl')) g.step(x0, y1, 1, -1, n, 0); if (which.includes('br')) g.step(x1, y1, -1, -1, n, 0); }
function inner(g, x0, y0, x1, y1, n, which = 'tl tr bl br') { if (n < 1 || x1 - x0 < n * 2 + 1 || y1 - y0 < n + 1) return; if (which.includes('tl')) g.step(x0, y0, 1, 1, n, 1); if (which.includes('tr')) g.step(x1, y0, -1, 1, n, 1); if (which.includes('bl')) g.step(x0, y1, 1, -1, n, 1); if (which.includes('br')) g.step(x1, y1, -1, -1, n, 1); }
// S, 2 and 5 are one shape: S keeps both, 2 mirrors it, 5 squares the top.
function sFlow(g, w, h, s, b, n, sWay, round) {
  const m = mid(h, b), t = term(h, b), L = [0, s], R = [w - s, w], up = sWay ? L : R, lo = sWay ? R : L;
  g.rect(0, 0, w, b).rect(0, m, w, m + b).rect(0, h - b, w, h).rect(up[0], 0, up[1], m + b).rect(lo[0], m, lo[1], h);
  const two = !sWay, five = sWay && !round, k = hook(t, b, n);
  if (!five) g.rect(two ? 0 : w - s, 0, two ? s : w, t);
  if (!two) g.rect(0, h - t, s, h);
  if (five) { corners(g, 0, 0, w, h, n, 'bl br'); g.step(w, m, -1, 1, n, 0); inner(g, s, m + b, w - s, h - b, n - 1, k ? 'tr br bl' : 'tr br'); }
  else if (two) { corners(g, 0, 0, w, h, n, 'tl tr'); g.step(w, m + b, -1, -1, n, 0); g.step(0, m, 1, 1, n, 0); inner(g, s, b, w - s, m, n - 1, k ? 'tl tr br' : 'tr br'); inner(g, s, m + b, w - s, h - b, n - 1, 'tl'); }
  else { corners(g, 0, 0, w, h, n); g.step(0, m + b, 1, -1, n, 0); g.step(w, m, -1, 1, n, 0); inner(g, s, b, w - s, m, n - 1, k ? 'tl tr bl' : 'tl bl'); inner(g, s, m + b, w - s, h - b, n - 1, k ? 'tr br bl' : 'tr br'); }
}

// Accented capitals are the plain letter, a little shorter, with its mark in the space above.
const MARK = {
  '\u0301': (g, c, s, a, y) => g.rect(c - s * .7, y + a / 2, c + s * .2, y + a).rect(c - s * .1, y, c + s * .9, y + a / 2),
  '\u0300': (g, c, s, a, y) => g.rect(c - s * .2, y + a / 2, c + s * .7, y + a).rect(c - s * .9, y, c + s * .1, y + a / 2),
  '\u0302': (g, c, s, a, y) => g.rect(c - s * .5, y, c + s * .5, y + a / 2).rect(c - s, y + a / 2, c - s * .2, y + a).rect(c + s * .2, y + a / 2, c + s, y + a),
  '\u030c': (g, c, s, a, y) => g.rect(c - s * .5, y + a / 2, c + s * .5, y + a).rect(c - s, y, c - s * .2, y + a / 2).rect(c + s * .2, y, c + s, y + a / 2),
  '\u0303': (g, c, s, a, y) => g.rect(c - s * 1.1, y + a * .3, c - s * .3, y + a).rect(c - s * .5, y, c + s * .5, y + a * .6).rect(c + s * .3, y + a * .3, c + s * 1.1, y + a),
  '\u0308': (g, c, s, a, y) => g.rect(c - s * 1.05, y, c - s * .25, y + a).rect(c + s * .25, y, c + s * 1.05, y + a),
  '\u030a': (g, c, s, a, y) => g.rect(c - s * .55, y, c + s * .55, y + a),
  '\u0327': (g, c, s, a, y) => g.rect(c - s * .4, y - a, c + s * .4, y + a),
};
const parts = ch => { if (G[ch]) return [ch]; const d = ch.normalize('NFD'); return d.length === 2 && G[d[0]] && MARK[d[1]] ? [d[0], d[1]] : null; };
const flexOf = ch => FLEX[parts(ch)?.[0]] ?? 1, isFixed = ch => FIXED.has(parts(ch)?.[0]);
function draw(g, ch, w, h, s, b, n) {
  const [base, mark] = parts(ch) ?? [' '];
  if (!mark) return G[base](g, w, h, s, b, n);
  const a = Math.max(2, Math.round(b * .95)), gap = Math.max(1, Math.round(b * .4)), H = h - a - gap, low = mark === '\u0327';
  if (H < b * 3 + 2) return G[base](g, w, h, s, b, n);
  const q = new Cells(w, H); G[base](q, w, H, s, b, n); g.stamp(q, 0, low ? 0 : a + gap); MARK[mark](g, w / 2, s, a, low ? h - a : 0);
}

const norm = text => String(text).toUpperCase().replace(/'/g, '’');
export const canSet = text => String(text ?? '').trim() !== '' && [...norm(text)].every(parts);
const r2 = v => Math.round(v * 100) / 100;

// Work out strokes and letter widths, in cells, for a line of text in a w × h box.
function measure(chars, { w, h, weight, gap, cuts, stem, bar, columns }) {
  const flex = chars.reduce((a, ch) => a + (isFixed(ch) ? 0 : flexOf(ch)), 0), fixed = chars.filter(isFixed).length;
  // Stem from the letter width, bar from the height, neither more than about twice the other.
  let s = stem ?? w / (flex / weight + fixed + gap * (chars.length - 1) + 1e-9);
  const b = bar ?? Math.min(h * .2, s * 1.12);
  s = stem ?? Math.min(s, b * 1.9);
  let u = Math.min(s, b) / cuts, W = Math.max(1, Math.round(w / u));
  if (columns) { W = Math.max(1, Math.round(W / columns)) * columns; u = w / W; }
  const S = Math.max(1, Math.round(s / u)), B = Math.max(1, Math.round(b / u)), sp = Math.max(1, Math.round(S * gap));
  const room = W - fixed * S - sp * (chars.length - 1);
  let used = 0, acc = 0; // share the cells out so the last letter ends exactly on the edge
  const cw = chars.map(ch => { if (isFixed(ch)) return S; acc += flexOf(ch) / (flex || 1) * room; const c = Math.max(1, Math.round(acc) - used); used += c; return c; });
  return { u, W, S, B, sp, cw };
}

// Merge a grid of cells into the fewest upright rectangles and return them as a path.
function trace(g, px, py) {
  const open = new Map(); let d = '';
  for (let y = 0; y <= g.h; y++) {
    const runs = new Set();
    if (y < g.h) for (let x = 0; x < g.w;) { if (!g.c[y * g.w + x]) { x++; continue; } let e = x; while (e < g.w && g.c[y * g.w + e]) e++; runs.add(x * 8192 + e); x = e; }
    for (const [key, y0] of open) if (!runs.has(key)) { const a = Math.floor(key / 8192), e = key % 8192; d += `M${px(a)} ${py(y0)}H${px(e)}V${py(y)}H${px(a)}Z`; open.delete(key); }
    for (const key of runs) if (!open.has(key)) open.set(key, y);
  }
  return d;
}

// How wide a line of text wants to be at height h, when letters are k times as wide as tall.
export function natural(text, h, { k = .7, weight = .31, gap = .34 } = {}) {
  const chars = [...norm(text)], flex = chars.reduce((a, ch) => a + (isFixed(ch) ? 0 : flexOf(ch)), 0), fixed = chars.filter(isFixed).length;
  return h * k * (flex + weight * (fixed + gap * (chars.length - 1)));
}

// Fill a w × h box with one line of text. `weight` is stem ÷ letter width.
export function block(text, { w, h, weight = .31, gap = .34, cuts = 4, corner = 2, stem, bar } = {}) {
  const chars = [...norm(text)], missing = chars.filter(ch => !parts(ch));
  const { u, W, S, B, sp, cw } = measure(chars, { w, h, weight, gap, cuts, stem, bar });
  const H = Math.max(1, Math.round(h / u)), all = new Cells(W, H); let x0 = 0;
  chars.forEach((ch, k) => { const g = new Cells(cw[k], H); draw(g, ch, cw[k], H, S, B, corner); all.stamp(g, x0, 0); x0 += cw[k] + sp; });
  return { d: trace(all, i => r2(i * w / W), i => r2(i * h / H)), w, h, cell: u, missing };
}

// The same line of text, but its height follows a series of values from left to right,
// one column per value, measured from zero: the word becomes the chart. Returns the path
// and the top edge of every column, so labels and the line on top can sit exactly.
// With `middle`, columns grow from the middle line instead of the floor.
export function blockLine(text, values, { w, h, weight = .31, gap = .34, cuts = 4, corner = 2, middle = false } = {}) {
  const chars = [...norm(text)], n = values.length, max = Math.max(...values, 1e-12);
  const { u, W, S, B, sp, cw } = measure(chars, { w, h, weight, gap, cuts, columns: n });
  const H = Math.max(5, Math.round(h / u)), all = new Cells(W, H), per = W / n;
  const cells = v => { const t = Math.max(1, Math.round(Math.max(0, v) / max * H)); return middle && (H - t) % 2 ? t - 1 || 1 : t; };
  const tall = values.map(cells), drop = t => middle ? (H - t) >> 1 : H - t, cache = new Map(); let x0 = 0;
  chars.forEach((ch, k) => {
    for (let x = 0; x < cw[k]; x++) {
      const t = tall[Math.min(n - 1, Math.floor((x0 + x) / per))], key = `${k}:${t}`;
      if (!cache.has(key)) { const g = new Cells(cw[k], t); draw(g, ch, cw[k], t, S, Math.min(B, Math.max(1, Math.floor(t / 5))), corner); cache.set(key, g); }
      const g = cache.get(key); for (let y = 0; y < t; y++) if (g.c[y * cw[k] + x]) all.put(x0 + x, drop(t) + y, 1);
    }
    x0 += cw[k] + sp;
  });
  return { d: trace(all, i => r2(i * w / W), i => r2(i * h / H)), w, h, cell: u, col: w / n, tops: tall.map(t => drop(t) * h / H) };
}
