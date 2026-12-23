// Motifs shared by the slide and social builders, so both draw the same
// pixel Earth as the website's scroll story. Geometry only: callers paint the cells.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const palette = JSON.parse(readFileSync(path.join(here, '..', 'brand', 'palette.json'), 'utf8'));
// The club's logo (v5/design/logo): the symbol alone, or with the full name beside it. The files have no
// margin, and in the second one the name reaches a little above and below the symbol, so `box` gives the
// file's size and where the symbol sits in it, with the symbol as 1.
const logo = file => path.join(here, '..', 'v5', 'design', 'logo', file);
export const LOGO = {
  symbol: { light: logo('png/fobc-symbol-on-light.png'), dark: logo('png/fobc-symbol-on-dark.png') },
  full: { light: logo('png/fobc-horizontal-on-light.png'), dark: logo('png/fobc-horizontal-on-dark.png') },
  svg: readFileSync(logo('svg/fobc-horizontal-on-light.svg'), 'utf8').replace(/<title>.*?<\/title>/, ''),
};
const [, , wide, high] = LOGO.svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), side = 1600, top = Number(LOGO.svg.match(/ d="M0 (\d+)/)[1]);
LOGO.box = { w: wide / side, h: high / side, up: top / side };
export const BOSTON = { lat: 42.3601, lon: -71.0589 };
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
export const roman = n => ROMAN[n - 1] ?? String(n);

// The website's land mask (a copy of bcfintech.org public/assets/data/earth.json): land flags on a Fibonacci sphere.
const earth = JSON.parse(readFileSync(path.join(here, 'data', 'earth.json'), 'utf8')).desktop;
const bytes = Buffer.from(earth.land, 'base64');
const golden = Math.PI * (3 - Math.sqrt(5));
const points = Array.from({ length: earth.n }, (_, i) => {
  const y = 1 - (i + 0.5) / earth.n * 2, theta = golden * i;
  const lat = Math.asin(y), lon = Math.atan2(Math.sin(theta), Math.cos(theta));
  return [Math.cos(lat) * Math.sin(lon), y, Math.cos(lat) * Math.cos(lon), (bytes[i >> 3] >> (i & 7)) & 1];
});
const toVec = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
const rad = d => d * Math.PI / 180;

function isLand(lat, lon) {
  const [x, y, z] = toVec(lat, lon);
  let best = -2, land = 0;
  for (const p of points) {
    const d = p[0] * x + p[1] * y + p[2] * z;
    if (d > best) { best = d; land = p[3]; }
  }
  return land;
}

// Orthographic pixel globe on a `cols` × `cols` grid. Returns cells with grid
// coordinates (i, j from top-left), `land`, `boston`, and `rho` (0 center, 1 limb).
export function globe(cols, { lat = 30, lon = -58 } = {}) {
  const φ0 = rad(lat), λ0 = rad(lon), cells = [];
  const b = toVec(rad(BOSTON.lat), rad(BOSTON.lon) - λ0);
  // Boston's projected grid cell.
  const by = Math.cos(φ0) * b[1] - Math.sin(φ0) * b[2];
  const bi = Math.floor((b[0] + 1) / 2 * cols), bj = Math.floor((1 - by) / 2 * cols);
  for (let j = 0; j < cols; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) / cols * 2 - 1, y = 1 - (j + 0.5) / cols * 2, rho = Math.hypot(x, y);
    if (rho > 1) continue;
    const c = Math.asin(rho);
    const la = rho ? Math.asin(Math.cos(c) * Math.sin(φ0) + y * Math.sin(c) * Math.cos(φ0) / rho) : φ0;
    const lo = λ0 + Math.atan2(x * Math.sin(c), rho * Math.cos(c) * Math.cos(φ0) - y * Math.sin(c) * Math.sin(φ0));
    const boston = i === bi && j === bj;
    cells.push({ i, j, rho, boston, land: boston || isLand(la, lo) === 1 });
  }
  return cells;
}

// The Index glyph: four bars, the current one risen. Heights are fractions of the glyph.
export const indexBars = current => [0.45, 0.6, 0.75, 0.9].map((h, k) => ({ k, h: k + 1 === current ? 1 : h * 0.62, on: k + 1 === current }));
// Join's rising steps: four bars climbing, the last in maroon.
export const steps = n => Array.from({ length: n }, (_, k) => ({ k, h: (k + 1) / n, on: k === n - 1 }));
