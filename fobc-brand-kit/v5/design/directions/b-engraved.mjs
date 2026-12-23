// Direction B, "Engraved": every post is a note, engraved from its own numbers. The rosette
// is drawn from the data (a date's day and month, a book's weights), in the line language of
// banknotes and share certificates.
import { page, C, rect, text, logo, esc, asset, r2 } from '../templates/page.mjs';
import { fit } from '../templates/text.mjs';

const W = 1080, H = 1350, T = Math.PI * 2;
const bodoni = (str, x, y, size, fill, { anchor = 'middle', weight = 500, track = 0 } = {}) => `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${r2(track * size)}" style="font-family:'Bodoni Moda',Georgia,serif;font-weight:${weight};font-variation-settings:'opsz' ${Math.min(96, Math.max(11, size * .8))}">${esc(str)}</text>`;

// One closed engraved line: radius as a function of angle.
const ring = (cx, cy, f, color, sw, n = 900) => { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * T - T / 4, r = f(i / n * T); d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="none" stroke="${color}" stroke-width="${sw}"/>`; };
const braid = (cx, cy, R, A, n, K, color, sw, wob = 0) => Array.from({ length: K }, (_, k) => ring(cx, cy, t => R + A * Math.sin(n * t + k / K * T) + wob * Math.sin(n * 3 * t - k / K * T), color, sw)).join('');

function foot(base, right) {
  return rect(W / 2 - 58, H - 160, 116, 116, C.paper) + logo(W / 2 - 42, H - 102, 84, base) + text('Fintech of Boston College', W / 2 - 84, H - 90, { cut: 'sans500', size: 32, fill: C.paper, anchor: 'end' }) + text(right, W / 2 + 84, H - 90, { cut: 'sans500', size: 32, fill: C.paper });
}

function event(d, base) {
  const cx = W / 2, cy = 456, day = +d.date.day, mon = +d.date.iso.slice(5, 7);
  let b = braid(cx, cy, 404, 46, mon * 3, 10, C.gold, 2.6) + braid(cx, cy, 292, 78, mon, 18, C.lit, 2.6, 12) + braid(cx, cy, 186, 36, Math.max(5, day * 4), 12, C.rose, 2.6);
  b += `<circle cx="${cx}" cy="${cy}" r="166" fill="${C.oxblood}" stroke="${C.lit}" stroke-width="5"/>`;
  b += bodoni(d.date.day, cx, cy + 88, 268, C.paper, { weight: 700 });
  b += text(`${d.date.weekday}`, 60, 85, { cut: 'sans600', size: 38, fill: C.lit }) + text(d.date.month, W - 60, 85, { cut: 'sans600', size: 38, fill: C.lit, anchor: 'end' });
  const f = fit(d.title, { cut: 'serif400', w: 860, h: 158, max: 100, min: 44, lead: 1.02, track: 0 });
  const top = 934; f.lines.forEach((l, i) => { b += bodoni(l, cx, top + f.size * .72 + i * f.lead, f.size, C.paper); });
  b += text(`${d.time.text}  ·  ${d.place?.text || ''}`, cx, top + f.height + 74, { cut: 'sans500', size: 40, fill: C.lit, anchor: 'middle' });
  return b  + foot(base, d.cta?.url);
}

function portfolio(d, base) {
  const cx = W / 2, cy = 520; let a = 0, b = '';
  const total = d.positions.reduce((s, p) => s + p.weight.value, 0), spans = d.positions.map(p => { const from = a; a += p.weight.value / total; return [from, a, p]; });
  // Each holding is one arc of the ring; its depth is its share, its braid count its place in the book.
  spans.forEach(([from, to, p], i) => {
    const up = p.sinceEntry.value >= 0, K = 16, share = p.weight.value / total;
    for (let k = 0; k < K; k++) { let s = ''; const n = Math.max(24, Math.round(700 * share)); for (let j = 0; j <= n; j++) { const u = j / n, t = (from + .003 + u * (to - from - .006)) * T, env = Math.sin(Math.PI * u) ** .6, r = 270 + env * 108 * Math.sin((2 + Math.round(share * 22)) * Math.PI * u + k / K * T); s += `${j ? 'L' : 'M'}${(cx + r * Math.cos(t - T / 4)).toFixed(1)} ${(cy + r * Math.sin(t - T / 4)).toFixed(1)}`; } b += `<path d="${s}" fill="none" stroke="${p.benchmark ? C.stone : up ? C.lit : C.rose}" stroke-width="2.4"/>`; }
    const m = (from + to) / 2 * T - T / 4, R = share < .056 && i % 2 ? 436 : 402, ax = Math.cos(m); b += text(p.ticker, cx + R * ax, cy + R * Math.sin(m) + 12 + 14 * Math.sin(m), { cut: 'sans600', size: 33, fill: up ? C.lit : C.paper, anchor: ax > .3 ? 'start' : ax < -.3 ? 'end' : 'middle' });
  });
  b += `<circle cx="${cx}" cy="${cy}" r="166" fill="${C.oxblood}" stroke="${C.lit}" stroke-width="5"/>` + bodoni(d.since.text, cx, cy + 4, 86, C.paper, { weight: 700, track: -.02 }) + text('in ETH', cx, cy + 60, { cut: 'sans600', size: 38, fill: C.lit, anchor: 'middle' }) + text(d.since.label, cx, cy + 102, { cut: 'sans500', size: 26, fill: C.lit, anchor: 'middle' });
  b += text(d.series, 60, 85, { cut: 'sans600', size: 38, fill: C.lit }) + text(d.asOf.short, W - 60, 85, { cut: 'sans600', size: 38, fill: C.lit, anchor: 'end' });
  const y0 = 1006, col = 3; d.positions.slice(0, 12).forEach((p, i) => { const x = 60 + (i % col) * 330, y = y0 + Math.floor(i / col) * 46; b += text(p.ticker, x, y, { cut: 'sans600', size: 31, fill: C.paper }) + text(p.weight.text, x + 270, y, { cut: 'sans500', size: 31, fill: C.lit, anchor: 'end' }); });
  return b + text(d.disclaimer, cx, H - 196, { cut: 'sans500', size: 31, fill: C.paper, anchor: 'middle' }) + foot(base, 'bcfintech.org');
}

export function render(d, { base } = {}) {
  const css = `@font-face{font-family:'Bodoni Moda';src:url("${asset(base, 'directions/fonts/bodoni-moda-latin.woff2')}") format("woff2");font-weight:400 900}`;
  return page({ w: W, h: H, bg: C.oxblood, base, css, body: { event, portfolio }[d.type](d, base), title: d.title || d.series });
}
