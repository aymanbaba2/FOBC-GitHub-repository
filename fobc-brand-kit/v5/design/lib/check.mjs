// Looks at a finished page the way a careful person would: is anything cut off, too small,
// too faint, sitting on something else, or hanging over the edge of its color?
import { CUTS } from '../templates/metrics.mjs';

const KNOWN = { 'Source Serif 4': Object.keys(CUTS.serif400.w).join(''), Geist: Object.keys(CUTS.sans400.w).join('') };
export const LIMITS = {
  feed: { x0: 40, x1: 1040, y0: 30, y1: 1335, min: 30 },      // the profile grid keeps x 34 to 1046
  story: { x0: 40, x1: 1040, y0: 250, y1: 1670, min: 30 },    // Instagram covers the rest
  x: { x0: 40, x1: 1560, y0: 30, y1: 885, min: 34 },
};
export const check = (page, limit) => page.evaluate(({ L, KNOWN }) => {
  const out = [], svg = document.querySelector('svg.post'); if (!svg) return ['no post on the page'];
  const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const things = [], grounds = [], pen = document.createElement('canvas').getContext('2d');
  for (const el of svg.querySelectorAll('rect, image, text, path[data-block], path[data-logo]')) {
    if (el.closest('[data-deco]')) continue;
    const r = el.getBoundingClientRect(), fill = getComputedStyle(el).fill, order = things.length + grounds.length;
    if (el.tagName === 'rect') { grounds.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, fill, order }); continue; }
    if (el.hasAttribute('data-logo')) { const [x, y, w, h] = el.getAttribute('data-logo').split(' ').map(Number); things.push({ kind: 'logo', name: 'logo', x0: x, y0: y, x1: x + w, y1: y + h, fill: el.tagName === 'path' ? fill : null, size: h, order }); continue; }
    if (el.tagName === 'image') { grounds.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, fill: null, order }); continue; }
    if (el.tagName === 'text') {
      const size = parseFloat(el.getAttribute('font-size')), y = parseFloat(el.getAttribute('y')), t = el.textContent, css = getComputedStyle(el); pen.font = `${css.fontWeight} ${size}px ${css.fontFamily}`; const ink = pen.measureText(t), gap = parseFloat(css.letterSpacing) || 0;
      // Every letter's own box, so a tail over a gap in the line below is not called a collision.
      const letters = []; [...t].forEach((ch, i) => { const m = pen.measureText(ch), x = r.left + pen.measureText([...t].slice(0, i).join('')).width + gap * i; if (ch.trim()) letters.push({ x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent }); });
      things.push({ kind: 'text', name: t, x0: r.left, x1: r.right, y0: y - ink.actualBoundingBoxAscent, y1: y + ink.actualBoundingBoxDescent, fill, size, order, letters, font: css.fontFamily.split(',')[0].replace(/["']/g, '').trim() });
    } else things.push({ kind: 'block', name: el.getAttribute('data-block'), x0: r.left, x1: r.right, y0: r.top, y1: r.bottom, fill, size: r.height, order });
  }
  const q = s => `“${s.length > 34 ? s.slice(0, 33) + '…' : s}”`;
  for (const t of things) {
    if (t.font) { const lost = [...t.name].filter(ch => !(KNOWN[t.font] ?? '').includes(ch)); if (lost.length) out.push(`${q(t.name)} has letters the fonts cannot draw: ${[...new Set(lost)].join(' ')}`); }
    if (t.x0 < L.x0 - .5 || t.x1 > L.x1 + .5 || t.y0 < L.y0 - .5 || t.y1 > L.y1 + .5) out.push(`${q(t.name)} leaves the safe area (x ${Math.round(t.x0)} to ${Math.round(t.x1)}, y ${Math.round(t.y0)} to ${Math.round(t.y1)})`);
    if (t.kind === 'text' && t.size < L.min) out.push(`${q(t.name)} is ${t.size}px, under the ${L.min}px minimum`);
    const under = (x, y) => { let g = null; for (const r of grounds) if (r.order < t.order && x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) g = r; return g; };
    const e = 2, pts = [[t.x0 + e, t.y0 + e], [t.x1 - e, t.y0 + e], [t.x0 + e, t.y1 - e], [t.x1 - e, t.y1 - e]].map(p => under(...p)), mid = under((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2);
    if (pts.some(p => p?.fill !== mid?.fill)) out.push(`${q(t.name)} hangs over the edge of its color`);
    if (t.kind !== 'logo') { if (!mid?.fill) out.push(`${q(t.name)} sits on a photo`); else { const k = ratio(t.fill, mid.fill), need = t.size >= 48 ? 3 : 4.5; if (k < need) out.push(`${q(t.name)} has contrast ${k.toFixed(1)}, needs ${need}`); } }
    else if (!t.fill && mid?.fill !== (L.paper ?? 'rgb(246, 242, 234)')) out.push('the old logo is not on paper');
    else if (t.fill && (!mid?.fill || ratio(t.fill, mid.fill) < 4.5)) out.push('the logo is too faint, or on a photo');
  }
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const a = things[i], b = things[j], w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w <= 2 || h <= 2) continue;
    const hit = (a.letters ?? [a]).some(p => (b.letters ?? [b]).some(r => Math.min(p.x1, r.x1) - Math.max(p.x0, r.x0) > 1 && Math.min(p.y1, r.y1) - Math.max(p.y0, r.y0) > 1));
    if (hit) out.push(`${q(a.name)} and ${q(b.name)} touch (${Math.round(w)}×${Math.round(h)}px)`);
  }
  if (L.logo !== false && !things.some(t => t.kind === 'logo')) out.push('no logo');
  return out;
}, { L: limit, KNOWN });
