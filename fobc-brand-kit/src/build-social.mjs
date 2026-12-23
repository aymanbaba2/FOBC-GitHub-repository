// Regenerate the six plain social templates (event/club × feed/story/X), for Figma, Canva and the like.
// From the fobc-brand-kit folder: npm run build:social
// Paper ground, serif headlines with a maroon second line, mono labels, and the
// website's pixel Earth turned toward Boston (shared with the slides via ./motif.mjs).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { palette, globe, indexBars, LOGO } from './motif.mjs';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'social');
const P = palette.colors;
const SERIF = "'Source Serif 4', Georgia, serif";
const SANS = "Geist, 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Geist Mono', 'Courier New', monospace";

const t = (x, y, size, fill, body, o = '') => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" ${o}>${body}</text>`;
const serif = (x, y, size, fill, body, o = '') => t(x, y, size, fill, body, `font-family="${SERIF}" font-weight="400" letter-spacing="${(-size * .02).toFixed(1)}" ${o}`);
const sans = (x, y, size, fill, body, o = '') => t(x, y, size, fill, body, `font-family="${SANS}" font-weight="400" ${o}`);
const mono = (x, y, size, fill, body, o = '') => t(x, y, size, fill, body.toUpperCase(), `font-family="${MONO}" letter-spacing="${(size * .14).toFixed(1)}" ${o}`);
const rect = (x, y, w, h, fill, o = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${o}/>`;
const rule = (x, y, w, color, px = 2) => rect(x, y, w, px, color);

function earth(x, y, d, cols = 40) {
  const u = d / cols;
  let land = '', sea = '', boston = '';
  for (const c of globe(cols)) {
    const cx = x + c.i * u, cy = y + c.j * u;
    if (c.boston) boston = rect(cx - u * .1, cy - u * .1, u * 1.06, u * 1.06, P.gold);
    else if (c.land) land += rect(cx, cy, u * .86, u * .86, P.maroon, `fill-opacity="${(1 - c.rho ** 4 * .45).toFixed(2)}"`);
    else sea += rect(cx + u * .32, cy + u * .32, u * .22, u * .22, P.lineStrong);
  }
  return `<g aria-hidden="true">${sea}${land}${boston}</g>`;
}

// The logo with the club's name, inlined as outlines so each SVG stays a single editable file.
// `size` is the height of the symbol.
function lockup(x, y, size) {
  const { w, h, up } = LOGO.box;
  return LOGO.svg.trim().replace('<svg xmlns="http://www.w3.org/2000/svg"', `<svg x="${x}" y="${(y - up * size).toFixed(1)}" width="${(w * size).toFixed(1)}" height="${(h * size).toFixed(1)}"`);
}

// Masthead crumb as on the site's inner pages: Index glyph, Roman category, 2px ink rule.
function crumb(x, y, w, n, label, size) {
  const gh = size * 1.1, bw = size * .28;
  const glyph = indexBars(n).map(b => rect(x + b.k * (bw + 4), y - gh * b.h, bw, gh * b.h, b.on ? P.maroon : P.lineStrong)).join('');
  return glyph + mono(x + bw * 4 + 30, y - 2, size, P.maroon, label) + rule(x, y + size * .9, w, P.ink);
}

const formats = {
  feed: { w: 1080, h: 1350, pad: 88, label: 'Instagram portrait feed' },
  story: { w: 1080, h: 1920, pad: 120, label: 'Instagram Story' },
  x: { w: 1600, h: 900, pad: 100, label: 'X post' },
};

// Bracketed placeholders for the blank templates; src/build-event.mjs passes a real event instead.
export const PLACEHOLDER = { title1: '[Event title]', title2: '[Second line.]', day: '[DD]', when: '[Weekday, Month]', time: '[Time ET]',
  place: '[Building + room]', host: '[Speaker name], <tspan fill="' + P.inkMuted + '">[approved role]</tspan>', cta: '[RSVP destination]' };
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function svg(kind, fmt, e = PLACEHOLDER) {
  const filled = e !== PLACEHOLDER, t = k => filled ? esc(e[k]) : e[k];
  const { w, h, pad, label } = formats[fmt];
  const wide = fmt === 'x', story = fmt === 'story';
  const title = `FOBC ${kind === 'event' ? 'event announcement' : 'club introduction'}, ${label}`;
  const top = story ? 250 : pad;            // Story keeps the top 250px free of essentials.
  const inner = w - pad * 2;
  let body = rect(0, 0, w, h, P.paper);

  // The Earth bleeds off the lower-right corner (the right edge on X), below the copy.
  const d = wide ? 720 : story ? 860 : 660;
  const gx = wide ? w - d * .6 : w - d * .74, gy = wide ? 90 : h - d * (story ? .8 : .7);
  body += earth(gx, gy, d, wide ? 44 : 46);
  body += wide ? mono(w - 40, h - 40, 15, P.inkFaint, 'Fig. 1 · Earth, facing Boston', 'text-anchor="end"')
    : mono(pad, h - (story ? 250 : 44) + 32, 16, P.inkFaint, 'Fig. 1 · Earth, facing Boston');

  body += lockup(pad, top, wide ? 58 : 66);
  const textW = wide ? 700 : inner;
  const cy = top + (wide ? 150 : story ? 260 : 200);
  const big = wide ? 72 : story ? 94 : 96;

  if (kind === 'event') {
    body += crumb(pad, cy, textW, 1, 'I · Learn · Upcoming event', wide ? 18 : 21);
    body += serif(pad, cy + 40 + big, big, P.ink, t('title1'));
    body += serif(pad, cy + 40 + big * 2.05, big, P.maroon, t('title2'));
    // Date block, as on Events: a large serif numeral beside mono details on hairlines.
    const dy = cy + 40 + big * 2.05 + (wide ? 70 : 110), num = wide ? 120 : 180;
    body += serif(pad, dy + num * .78, num, P.ink, t('day'), 'font-weight="300"');
    const dx = pad + num * 1.75, dw = (wide ? textW : inner * .62) - num * 1.75 + (wide ? 0 : 40);
    [[t('when'), P.ink], [t('time'), P.ink], [t('place'), P.inkMuted]].forEach(([v, c], k) => {
      body += rule(dx, dy + 6 + k * (num * .3), dw, P.line, 1.5) + mono(dx, dy + 6 + k * (num * .3) + num * .2, wide ? 18 : 21, c, v);
    });
    body += sans(pad, dy + num + (wide ? 30 : 60), wide ? 24 : 30, P.ink, t('host'));
  } else {
    body += crumb(pad, cy, textW, 4, 'Boston College · Student organization', wide ? 18 : 21);
    body += serif(pad, cy + 40 + big, big, P.ink, 'The world’s markets,');
    body += serif(pad, cy + 40 + big * 2.05, big, P.maroon, 'from Chestnut Hill.');
    const ly = cy + 40 + big * 2.05 + (wide ? 80 : 110);
    ['I · Learn', 'II · Invest', 'III · People', 'IV · Join'].forEach((v, k) => {
      const col = wide ? 190 : (inner * .7) / 2, x = pad + (wide ? k * col : (k % 2) * col), y = ly + (wide ? 0 : Math.floor(k / 2) * 64);
      body += rule(x, y, col - 24, k === 3 ? P.maroon : P.ink, 2) + mono(x, y + 38, wide ? 17 : 21, k === 3 ? P.maroon : P.ink, v);
    });
    body += sans(pad, ly + (wide ? 100 : 190), wide ? 24 : 30, P.inkMuted, 'Workshops, speakers, and a student-run portfolio.');
  }

  // Call to action: a maroon button with a 2px radius, as on the site.
  // On Story the button follows the copy, so the Earth can fill the lower half.
  const bw = wide ? 420 : 470, by = story ? 1170 : h - pad - 72;
  body += rect(pad, by, bw, 72, P.maroon, 'rx="2"');
  body += mono(pad + 30, by + 46, wide ? 19 : 21, '#ffffff', kind === 'event' ? t('cta') : 'bcfintech.org', 'font-weight="600"');
  body += `<path d="M${pad + bw - 58} ${by + 36}h28m-10-10 10 10-10 10" stroke="#ffffff" stroke-width="2.5" fill="none"/>`;
  if (!wide) body += rule(pad, h - (story ? 250 : 44), inner, P.line, 1.5);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">
<title>${title}</title>
<desc>${filled ? `FOBC event graphic: ${esc(e.title1)} ${esc(e.title2)}` : 'Editable FOBC template generated by build-social.mjs. Replace every bracketed placeholder before publishing.'}</desc>
${body}
</svg>
`;
}

export const FORMATS = Object.keys(formats);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const kind of ['event', 'club']) for (const fmt of FORMATS) {
    const file = path.join(out, `${kind}-${fmt}.svg`);
    writeFileSync(file, svg(kind, fmt));
    console.log(file);
  }
}
