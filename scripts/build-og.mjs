// Build the link-preview image (public/assets/brand/og.png, 1200 × 630): the Home hero as a
// poster. Headline and lockup on paper, beside the site's pixel Earth (same land data as the
// scroll story) turned toward Boston, with Chestnut Hill marked in gold.
//
//   npm i --no-save playwright-core     (uses a cached Playwright Chromium or the installed Chrome)
//   node scripts/build-og.mjs
import { readFileSync, writeFileSync, mkdtempSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const W = 1200, H = 630;
const C = { paper: '#f6f2ea', ink: '#1a1416', muted: '#5e5457', faint: '#8a7f81', line: '#ddd4c6', lineStrong: '#c4b8a6', maroon: '#8c2232', gold: '#b29d6c', goldInk: '#7a6232' };

// Land flags on a Fibonacci sphere, exactly as story.js reads them.
const earth = JSON.parse(readFileSync(path.join(root, 'assets/data/earth.json'), 'utf8')).desktop;
const bytes = Buffer.from(earth.land, 'base64');
const golden = Math.PI * (3 - Math.sqrt(5));
const pts = Array.from({ length: earth.n }, (_, i) => {
  const y = 1 - (i + 0.5) / earth.n * 2, t = golden * i, lat = Math.asin(y), lon = Math.atan2(Math.sin(t), Math.cos(t));
  return [Math.cos(lat) * Math.sin(lon), y, Math.cos(lat) * Math.cos(lon), (bytes[i >> 3] >> (i & 7)) & 1];
});
const vec = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
const land = (lat, lon) => { const [x, y, z] = vec(lat, lon); let b = -2, l = 0; for (const p of pts) { const d = p[0] * x + p[1] * y + p[2] * z; if (d > b) { b = d; l = p[3]; } } return l; };
const rad = d => d * Math.PI / 180;

// Orthographic globe centered on (lat0, lon0); returns cells and Chestnut Hill's grid position.
function globe(cols, lat0, lon0) {
  const φ0 = rad(lat0), λ0 = rad(lon0), cells = [];
  const b = vec(rad(42.3355), rad(-71.1685) - λ0);
  const by = Math.cos(φ0) * b[1] - Math.sin(φ0) * b[2];
  const home = { i: Math.floor((b[0] + 1) / 2 * cols), j: Math.floor((1 - by) / 2 * cols) };
  for (let j = 0; j < cols; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) / cols * 2 - 1, y = 1 - (j + 0.5) / cols * 2, rho = Math.hypot(x, y);
    if (rho > 1) continue;
    const c = Math.asin(rho);
    const la = rho ? Math.asin(Math.cos(c) * Math.sin(φ0) + y * Math.sin(c) * Math.cos(φ0) / rho) : φ0;
    const lo = λ0 + Math.atan2(x * Math.sin(c), rho * Math.cos(c) * Math.cos(φ0) - y * Math.sin(c) * Math.sin(φ0));
    cells.push({ i, j, rho, land: land(la, lo) === 1, home: i === home.i && j === home.j });
  }
  return { cells, home };
}

const D = 620, cols = 62, u = D / cols, gx = 668, gy = 34;
const { cells, home } = globe(cols, 30, -60);
let sea = '', terra = '';
for (const c of cells) {
  const x = gx + c.i * u, y = gy + c.j * u;
  if (c.home) continue;
  if (c.land) terra += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(u * .86).toFixed(1)}" height="${(u * .86).toFixed(1)}" fill="${C.maroon}" fill-opacity="${(1 - c.rho ** 4 * .5).toFixed(2)}"/>`;
  else sea += `<rect x="${(x + u * .34).toFixed(1)}" y="${(y + u * .34).toFixed(1)}" width="${(u * .2).toFixed(1)}" height="${(u * .2).toFixed(1)}" fill="${C.lineStrong}"/>`;
}
const hx = gx + home.i * u, hy = gy + home.j * u;
// Chestnut Hill: a gold block with a short leader to a paper label over the Atlantic,
// like the story's map labels.
const lx = hx + u * 3.2, ly = hy - u * 1.4;
const marker = `<rect x="${(hx - u * .35).toFixed(1)}" y="${(hy - u * .35).toFixed(1)}" width="${(u * 1.6).toFixed(1)}" height="${(u * 1.6).toFixed(1)}" fill="${C.gold}"/>`
  + `<line x1="${(hx + u * 1.25).toFixed(1)}" y1="${(hy + u * .45).toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(ly + 15).toFixed(1)}" stroke="${C.ink}" stroke-width="1"/>`
  + `<rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="152" height="30" fill="${C.paper}" stroke="${C.ink}" stroke-width="1"/>`
  + `<text x="${(lx + 12).toFixed(1)}" y="${(ly + 20).toFixed(1)}" font-family="Geist Mono" font-size="12.5" letter-spacing="1.6" fill="${C.ink}">CHESTNUT HILL</text>`;

const logo = readFileSync(path.join(root, 'assets/brand/logo.svg'), 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const font = f => pathToFileURL(path.join(root, 'assets/fonts', f)).href;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: "Geist"; src: url(${font('geist-latin.woff2')}); font-weight: 100 900; }
@font-face { font-family: "Geist Mono"; src: url(${font('geist-mono-latin.woff2')}); font-weight: 100 900; }
@font-face { font-family: "Source Serif 4"; src: url(${font('source-serif-4-latin.woff2')}); font-weight: 200 900; }
html, body { margin: 0; background: ${C.paper}; }
</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${C.paper}"/>
  <g>${sea}${terra}${marker}</g>
  <svg x="72" y="62" width="52" height="52" viewBox="0 0 384 384">${logo}</svg>
  <text x="140" y="92" font-family="Source Serif 4" font-weight="600" font-size="26" letter-spacing=".5" fill="${C.ink}">FOBC</text>
  <text x="140" y="111" font-family="Geist Mono" font-size="11.5" letter-spacing="1.8" fill="${C.muted}">FINTECH OF BOSTON COLLEGE</text>
  <text x="72" y="236" font-family="Geist Mono" font-size="13" letter-spacing="2" fill="${C.maroon}">I · EARTH</text>
  <rect x="72" y="252" width="440" height="2" fill="${C.ink}"/>
  <text font-family="Source Serif 4" font-size="66" letter-spacing="-1.5" fill="${C.ink}">
    <tspan x="68" y="334">The world’s markets,</tspan>
    <tspan x="68" y="406" fill="${C.maroon}">from Chestnut Hill.</tspan>
  </text>
  <text x="72" y="470" font-family="Geist" font-size="20" fill="${C.muted}">Workshops, speakers, and a student-run portfolio.</text>
  <rect x="72" y="540" width="200" height="1.5" fill="${C.gold}"/>
  <text x="72" y="572" font-family="Geist Mono" font-size="14" letter-spacing="2" fill="${C.ink}">BCFINTECH.ORG</text>
</svg>`;

const tmp = mkdtempSync(path.join(os.tmpdir(), 'fobc-og-'));
const page = path.join(tmp, 'og.html');
writeFileSync(page, html);

const req = createRequire(path.join(process.cwd(), 'noop.js'));
const { chromium } = await import(pathToFileURL(req.resolve('playwright-core')).href).then(m => m.default ?? m);
// Bundled Chromium, then any cached Playwright build, then installed Chrome or Edge.
async function launch() {
  try { return await chromium.launch(); } catch {}
  const cache = path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  for (const dir of existsSync(cache) ? readdirSync(cache).filter(d => /^chromium-\d+/.test(d)).sort().reverse() : []) {
    for (const rel of ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome']) {
      const executablePath = path.join(cache, dir, rel);
      if (existsSync(executablePath)) try { return await chromium.launch({ executablePath }); } catch {}
    }
  }
  for (const channel of ['chrome', 'msedge']) try { return await chromium.launch({ channel }); } catch {}
  throw new Error('No Chromium found. Run: npx playwright install chromium');
}
const browser = await launch();
const tab = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await tab.goto(pathToFileURL(page).href);
await tab.evaluate(() => document.fonts.ready);
const out = path.join(root, 'assets/brand/og.png');
await tab.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } });
await browser.close();
console.log(out);
