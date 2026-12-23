// Direction A, "The Big Board": the frame is always full. Sentences take the room they
// need; the numbers stretch to fill the rest.
import { page, C, rect, text, lines, blk, logo } from '../templates/page.mjs';
import { fit, wrap } from '../templates/text.mjs';
import { treemap } from '../templates/treemap.mjs';

const W = 1080, H = 1350, M = 60, STRIP = 150, IN = W - M * 2;
const strip = (base, right) => rect(0, H - STRIP, W, STRIP, C.paper) + logo(M, H - STRIP + 75, 104, base)
  + text('Fintech of Boston College', M + 132, H - STRIP + 66, { cut: 'serif600', size: 40 }) + text(right, M + 132, H - STRIP + 112, { cut: 'sans500', size: 33, fill: C.maroon });

function event(d, base) {
  const f = fit(d.title, { cut: 'serif400', w: IN, h: 560, max: 208, min: 84, lead: .95, track: -.022 });
  const p = d.line ? wrap(d.line, { cut: 'sans400', size: 36, w: IN, lead: 1.34 }) : null;
  let y = M, b = text(d.series, M, y + 25, { cut: 'sans600', size: 35, fill: C.lit }) + text(d.kind, W - M, y + 25, { cut: 'sans600', size: 35, fill: C.lit, anchor: 'end' });
  y += 25 + 50; b += lines(f, M, y, { fill: C.paper }); y += f.height;
  if (p) { y += 64; b += lines(p, M, y, { fill: C.paper }); y += p.height; }
  y = Math.round(y + 58);
  const bottom = H - STRIP, facts = 96;
  b = rect(0, 0, W, y, C.maroon) + b + rect(0, y, W, bottom - y, C.lit);
  b += blk(`${d.date.month.slice(0, 3)} ${d.date.day}`, M, y + 44, IN, bottom - y - 44 - 36 - facts, C.deep);
  b += text(`${d.date.weekday}, ${d.time.text}`, M, bottom - 50, { cut: 'sans600', size: 46, fill: C.ink }) + text(d.place?.text, W - M, bottom - 50, { cut: 'sans600', size: 46, fill: C.ink, anchor: 'end' });
  return b + strip(base, d.cta?.url);
}

function portfolio(d, base) {
  const top = M + 25, big = 200;
  let b = rect(0, 0, W, H, C.paper) + text(d.series, M, top, { cut: 'sans600', size: 35, fill: C.maroon }) + text(d.asOf.text, W - M, top, { cut: 'sans600', size: 35, fill: C.maroon, anchor: 'end' });
  b += blk(d.since.text, M, top + 46, IN, big, C.maroon);
  b += text(`The whole book in ETH, ${d.since.label}`, M, top + 46 + big + 64, { cut: 'serif400', size: 50, track: -.01 });
  const y0 = top + 46 + big + 104, h = H - STRIP - 74 - y0, g = 6;
  treemap(d.positions.map(p => p.weight.value), 0, y0, W, h).forEach((r, i) => {
    const p = d.positions[i], up = p.sinceEntry.value >= 0, x = r.x + (r.x > 0 ? g / 2 : 0), w = r.w - (r.x > 0 ? g / 2 : 0) - (r.x + r.w < W - 1 ? g / 2 : 0), y = r.y + g / 2, hh = r.h - g;
    b += rect(x, y, w, hh, p.benchmark ? C.stone : up ? C.lit : [C.maroon, C.deep][i % 2]);
    const pad = Math.min(24, w * .1), lab = 32, ink = p.benchmark ? C.ink : up ? C.deep : C.paper;
    if (w - pad * 2 > 62 && hh > 70) { b += blk(p.ticker, x + pad, y + pad, w - pad * 2, Math.max(24, hh - pad * 2 - lab - 6), ink); b += text(p.weight.text, x + pad, y + hh - pad, { cut: 'sans600', size: lab, fill: ink }); }
    else if (w - pad * 2 > 62 && hh > 30) b += blk(p.ticker, x + pad, y + hh * .2, w - pad * 2, hh * .6, ink, { force: true });
  });
  b += text(d.disclaimer, M, H - STRIP - 24, { cut: 'sans500', size: 32 });
  return b + strip(base, d.url);
}

export function render(d, { base } = {}) {
  const body = { event, portfolio }[d.type](d, base);
  return page({ w: W, h: H, base, body, title: d.title || d.series });
}
