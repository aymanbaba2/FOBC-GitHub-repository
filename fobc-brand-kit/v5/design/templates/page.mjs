// The page every post is drawn on: one SVG the exact size of the format, plus fonts.
import { CUTS } from './metrics.mjs';
import { block, blockLine, canSet, natural } from './block.mjs';
import { cap, fit } from './text.mjs';
import { LOGO, MARK, OLD } from './logo.mjs';

export const C = {
  maroon: '#8c2232', signal: '#c8394f', deep: '#5e1420', oxblood: '#3d0c15', rose: '#e7aeb5',
  gold: '#b29d6c', lit: '#e3c47a', paper: '#f6f2ea', ink: '#1a1416', night: '#120a0c', line: '#ddd4c6', stone: '#cdc2b0',
};
export const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r2 = v => Math.round(v * 100) / 100;

const local = new URL('../', import.meta.url).href;
const join = (base, rel) => /^(https?:|file:|data:|blob:|\/)/.test(rel) ? rel : (base.endsWith('/') ? base : base + '/') + rel;
export const asset = (base, rel) => join(base || local, rel);

const style = cut => { const c = CUTS[cut]; return `font-family:${c.family.replace(/"/g, "'")},${c.family.includes('Serif') ? 'Georgia,serif' : 'Arial,sans-serif'};font-weight:${c.weight}${c.opsz ? `;font-variation-settings:'opsz' ${c.opsz}` : ''}`; };

export const rect = (x, y, w, h, fill, o = '') => `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(Math.max(0, w))}" height="${r2(Math.max(0, h))}" fill="${fill}"${o ? ' ' + o : ''}/>`;

// One line of text on a baseline.
export function text(str, x, y, { cut = 'sans500', size = 34, fill = C.ink, anchor = 'start', track = 0, o = '' } = {}) {
  if (str == null || str === '') return '';
  return `<text x="${r2(x)}" y="${r2(y)}" font-size="${r2(size)}" fill="${fill}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${track ? ` letter-spacing="${r2(track * size)}"` : ''} style="${style(cut)}"${o ? ' ' + o : ''}>${esc(str)}</text>\n`;
}
// Fitted lines, hung from the top of the first capital.
export function lines(f, x, top, { fill = C.ink, anchor = 'start', o = '' } = {}) {
  return f.lines.map((l, i) => text(l, x, top + cap(f.cut, f.size) + i * f.lead, { cut: f.cut, size: f.size, fill, anchor, track: f.track, o })).join('');
}

const path = (d, x, y, fill, o = '') => `<path transform="translate(${r2(x)} ${r2(y)})" d="${d}" fill="${fill}" shape-rendering="crispEdges"${o ? ' ' + o : ''}/>\n`;

// FOBC Block, stretched to fill its box. Words the alphabet can't set (an accent, an
// ampersand), or would crush, fall back to the serif at the largest size that fits.
export const readable = (str, w, h) => canSet(str) && !(w / String(str).length < 34 && h > w / String(str).length * 3);
// A long phrase in a tall, narrow box stands on two rows instead of being squeezed thin.
function twoRows(str, w, h) {
  const t = String(str).trim(), words = t.split(/\s+/), each = w / t.length; if (words.length < 2 || t.length < 11 || (h <= each * 6.5 && readable(t, w, h))) return null;
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]), long = r => Math.max(r[0].length, r[1].length);
  const rows = cuts.reduce((a, r) => long(r) < long(a) ? r : a), gap = Math.min(28, h * .08), rh = (h - gap) / 2; return rows.every(r => readable(r, w, rh)) ? { rows, rh, gap } : null;
}
// A word lying flat: thin bars, and stems that leave every letter its opening.
export const lying = (str, w, bar) => ({ stem: Math.min(40, w / String(str).length * .3), bar, cuts: 2, corner: 1 });
export function blk(str, x, y, w, h, fill, opt = {}) {
  if (str == null || str === '') return '';
  const two = opt.force || opt.stem ? null : twoRows(str, w, h); if (two) return two.rows.map((r, i) => blk(r, x, y + i * (two.rh + two.gap), w, two.rh, fill, opt)).join('');
  if (opt.force ? !canSet(str) : !readable(str, w, h)) { const f = fit(str, { cut: 'serif500', w, h: h * .88, max: 400, min: 24, lead: 1, track: -.012 }); return lines(f, x, y + (h - f.height) / 2, { fill }); }
  return path(block(str, { w, h, ...opt }).d, x, y, fill, `data-block="${esc(str)}"${opt.o ? ' ' + opt.o : ''}`);
}
// FOBC Block at one height, as wide as the word needs (never wider than `max`).
export const wide = (str, h, max = Infinity, k) => Math.min(max, natural(str, h, k ? { k } : {}));
export function row(str, x, y, h, fill, { anchor = 'start', max, k, o } = {}) {
  const w = wide(str, h, max, k);
  return blk(str, anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y, w, h, fill, { o });
}
// FOBC Block whose height follows a series: the word is the chart, the line is its top edge.
export function blkLine(str, values, x, y, w, h, fill, stroke, thick = 12) {
  const b = canSet(str) ? blockLine(str, values, { w, h }) : null, n = values.length, max = Math.max(...values, 1e-12);
  const tops = b ? b.tops : values.map(v => h - Math.max(0, v) / max * h), col = w / n;
  let body = b ? path(b.d, x, y, fill, `data-block="${esc(str)}"`) : tops.map((t, i) => rect(x + i * col, y + t, col + .5, h - t, fill)).join('');
  // The line is drawn as solid pieces on the same edges as the letters, so no seam can show.
  let d = ''; const box = (x0, y0, x1, y1) => { d += `M${r2(x0)} ${r2(y0)}H${r2(x1)}V${r2(y1)}H${r2(x0)}Z`; };
  tops.forEach((t, i) => { box(i * col, t - thick, (i + 1) * col, t); if (i && t !== tops[i - 1]) box(i * col - thick / 2, Math.min(t, tops[i - 1]) - thick, i * col + thick / 2, Math.max(t, tops[i - 1])); });
  return body + path(d, x, y, stroke);
}
// The logo in a square box: x is its left edge, cy the middle of its height. logo.mjs decides which
// logo that is. Ours takes any color; the old artwork is always full color, on paper.
export function logo(x, cy, side, base, fill = C.maroon) {
  const y = cy - side / 2, old = LOGO === 'bc', at = `data-logo="${[x, y, old ? side * OLD.w / OLD.h : side, side].map(r2).join(' ')}"`, size = side / OLD.h;
  return old ? `<image ${at} href="${esc(asset(base, OLD.src))}" x="${r2(x - size * OLD.x)}" y="${r2(y - size * OLD.y)}" width="${r2(size)}" height="${r2(size)}"/>\n`
    : `<path ${at} transform="translate(${r2(x)} ${r2(y)}) scale(${side / MARK.side})" d="${MARK.d}" fill="${fill}"/>\n`;
}

// Photos are black and white, cropped to fill, so mixed classroom light never fights the palette.
export function photo(src, x, y, w, h, base, { focus = 'xMidYMin' } = {}) {
  const id = `p${Math.round(x)}-${Math.round(y)}`;
  return `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values=".33 .56 .11 0 0 .33 .56 .11 0 0 .33 .56 .11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="linear" slope="1.12" intercept="-.04"/><feFuncG type="linear" slope="1.1" intercept="-.045"/><feFuncB type="linear" slope="1.08" intercept="-.045"/></feComponentTransfer></filter>`
    + `<svg x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}">${rect(0, 0, w, h, C.line)}<image data-photo="" href="${esc(asset(base, src))}" width="${r2(w)}" height="${r2(h)}" preserveAspectRatio="${focus} slice" filter="url(#${id})"/></svg>\n`;
}

// The extra files load only when a name or title has letters from them.
const LATIN = 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const EXT = 'U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF';
const VIET = 'U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303-304,U+308-309,U+323,U+329,U+1EA0-1EF9,U+20AB';
export const faces = base => [['Source Serif 4', 'source-serif-4', '200 900'], ['Geist', 'geist', '100 900']].map(([family, file, weight]) => [['vietnamese', VIET], ['latin-ext', EXT], ['latin', LATIN]]
  .map(([part, range]) => `@font-face{font-family:'${family}';src:url("${asset(base, `fonts/${file}-${part}.woff2`)}") format("woff2");font-weight:${weight};font-display:block;unicode-range:${range}}`).join('\n')).join('\n');

export function page({ w, h, bg = C.paper, body, title = 'FOBC', base, css = '' }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
${faces(base)}
html,body{margin:0;background:${bg}}svg.post{display:block;width:${w}px;height:${h}px;font-kerning:normal;-webkit-font-smoothing:antialiased}${css}
</style></head><body><svg class="post" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
${rect(0, 0, w, h, bg)}
${body}</svg></body></html>
`;
}
