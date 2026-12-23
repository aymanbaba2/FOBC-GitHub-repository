// Direction C, "Marked up": the club's letter after a student has been through it. The two
// school colors are study tools: a gold highlighter and a maroon pen.
import { page, C, rect, text, lines, logo, r2 } from '../templates/page.mjs';
import { fit, wrap, width, cap } from '../templates/text.mjs';

const W = 1080, H = 1350, M = 64, IN = W - M * 2, HI = '#ffd45c', PAGE = '#fffdf8';
const noise = (s) => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// A highlighter stroke: slightly uneven edges, a slanted tip at each end, darker where it stops.
function highlight(x, y, w, h, seed = 1) {
  const n = Math.max(6, Math.round(w / 46)), top = [], bot = [];
  for (let i = 0; i <= n; i++) { const px = x + w * i / n; top.push([px, y + (noise(seed + i) - .5) * 7 + i / n * 3]); bot.push([px, y + h + (noise(seed + 40 + i) - .5) * 7 + i / n * 3]); }
  const pts = [[x - 16, y + h * .3], ...top, [x + w + 18, y + h * .2], [x + w + 8, y + h * .92], ...bot.reverse(), [x - 6, y + h * .96]];
  const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
  return `<path d="${d}" fill="${HI}" style="mix-blend-mode:multiply"/>` + `<rect x="${r2(x + w - 10)}" y="${r2(y + 5)}" width="20" height="${r2(h - 8)}" fill="#f0b93a" opacity=".45" style="mix-blend-mode:multiply"/>`;
}
// A pen stroke through points, with the pressure of a real hand (fixed, never random).
function pen(points, base = 9, seed = 3, color = C.maroon) {
  const P = []; for (let i = 0; i < points.length - 1; i++) { const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]]; for (let t = 0; t < 1; t += .06) { const f = k => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t); P.push([f(0), f(1)]); } }
  const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / P.length, s = base * (.62 + .38 * Math.sin(u * 7 + seed)) * Math.min(1, u * 14 + .35) * Math.min(1, (1 - u) * 10 + .2) / 2; L.push([p[0] - dy / l * s, p[1] + dx / l * s]); R.unshift([p[0] + dy / l * s, p[1] - dx / l * s]); });
  return `<path d="M${[...L, ...R].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z" fill="${color}"/>`;
}
const circle = (cx, cy, rx, ry, base, seed = 2) => { const pts = []; for (let i = -1; i <= 15; i++) { const a = -2.1 + i / 13 * Math.PI * 2, k = 1 + .05 * Math.sin(i * 1.7 + seed) + (i > 12 ? .1 : 0); pts.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]); } return pen(pts, base, seed); };
const foot = (base, right) => rect(M, H - 154, IN, 3, C.ink) + logo(M, H - 84, 92, base) + text('Fintech of Boston College', M + 122, H - 72, { cut: 'serif600', size: 38 }) + text(right, W - M, H - 72, { cut: 'sans600', size: 32, fill: C.maroon, anchor: 'end' });

function event(d, base) {
  const f = fit(d.title, { cut: 'serif600', w: IN, h: 470, max: 196, min: 78, lead: .98, track: -.03 }); let y = 72, b = '';
  const last = f.lines.length - 1, lw = width(f.lines[last], f.cut, f.size, f.track), ty = y + last * f.lead;
  b += highlight(M, ty - f.size * .06, Math.min(lw, IN), cap(f.cut, f.size) + f.size * .16, 5) + lines(f, M, y); y += f.height + 84;
  // The month as a printed calendar, computed from the event's own date.
  const [Y, Mo, D] = d.date.iso.split('-').map(Number), z = (yy, mm, dd) => { const a = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4], q = mm < 3 ? yy - 1 : yy; return (q + Math.floor(q / 4) - Math.floor(q / 100) + Math.floor(q / 400) + a[mm - 1] + dd) % 7; };
  const days = [31, Y % 4 === 0 && (Y % 100 || Y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][Mo - 1], first = z(Y, Mo, 1), rows = Math.ceil((first + days) / 7), col = IN / 7;
  b += text(d.date.month, M, y + 44, { cut: 'serif600', size: 62, track: -.02 }) + text(`${d.date.weekday}, ${d.time.text}`, W - M, y + 14, { cut: 'sans600', size: 36, anchor: 'end' }) + text(d.place?.text, W - M, y + 60, { cut: 'sans600', size: 36, anchor: 'end' }); y += 84;
  const rh = (H - 190 - y) / rows;
  for (let n = 1; n <= days; n++) { const k = first + n - 1, cx = M + (k % 7) * col + col / 2, cy = y + Math.floor(k / 7) * rh + rh / 2, on = n === D; b += text(String(n), cx, cy + 20, { cut: on ? 'serif600' : 'serif400', size: on ? 76 : 54, fill: on ? C.ink : '#a99f9c', anchor: 'middle' }); if (on) b += circle(cx + 2, cy - 2, 78, Math.min(66, rh * .62), 13, 2); }
  return b + foot(base, d.cta?.url);
}
function portfolio(d, base) {
  let b = text(d.series, M, 96, { cut: 'sans600', size: 35 }) + text(d.asOf.text, W - M, 96, { cut: 'sans600', size: 35, anchor: 'end' });
  const f = fit(d.since.text, { cut: 'serif600', w: 540, h: 170, max: 200, min: 110, track: -.035 }), fw = width(f.lines[0], f.cut, f.size, f.track); b += lines(f, M + 40, 176) + circle(M + 40 + fw / 2, 176 + f.height / 2, fw / 2 + 74, f.height / 2 + 66, 14, 1);
  b += lines(wrap(`in ETH, ${d.since.label}`, { cut: 'serif400', size: 46, w: 230, lead: 1.12 }), M + fw + 158, 176 + f.height / 2 - 40);
  const n = d.positions.length, y0 = 176 + f.height + 100, rh = (H - 214 - y0) / n, max = Math.max(...d.positions.map(p => p.weight.value)), sz = Math.min(62, rh * .74);
  d.positions.forEach((p, i) => { const y = y0 + i * rh; b += highlight(M, y + rh * .5 - sz * .5, Math.max(16, (IN - 170) * p.weight.value / max), sz * .94, i * 7 + 2) + text(p.name, M + 8, y + rh * .5 + sz * .33, { cut: 'serif600', size: sz, track: -.02 }) + text(p.weight.text, W - M, y + rh * .5 + sz * .33, { cut: 'serif400', size: sz, anchor: 'end' }); });
  return b + text(d.disclaimer, M, H - 176, { cut: 'sans500', size: 31 }) + foot(base, 'bcfintech.org/portfolio');
}
export function render(d, { base } = {}) { return page({ w: W, h: H, bg: PAGE, base, body: { event, portfolio }[d.type](d, base), title: d.title || d.series }); }
