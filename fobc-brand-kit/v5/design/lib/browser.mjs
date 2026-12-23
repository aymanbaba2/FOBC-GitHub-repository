// Turns a template's HTML into a PNG and refuses to save a broken one.
// No server and no open port: the bcfintech.org folder is served to the page on a
// made-up address (http://fobc.local), and every request that leaves it is blocked.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DESIGN = path.resolve(here, '..');
export const SITE = path.resolve(DESIGN, '..', '..', '..');       // the bcfintech.org folder
export const ORIGIN = 'http://fobc.local';
export const BASE = `${ORIGIN}/${path.relative(SITE, DESIGN).split(path.sep).join('/')}/`;

const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

// The newest Playwright Chromium installed on this computer, by build number.
export function findChromium() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || (process.platform === 'darwin'
    ? path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright') : path.join(os.homedir(), '.cache', 'ms-playwright'));
  const inside = [
    'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell',
    'chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-mac/headless_shell', 'chrome-linux/headless_shell',
    'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
    'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-linux64/chrome'];
  const builds = (existsSync(cache) ? readdirSync(cache) : [])
    .map(name => ({ name, m: /^chromium(_headless_shell)?-(\d+)$/.exec(name) })).filter(b => b.m)
    .sort((a, b) => b.m[2] - a.m[2] || (b.m[1] ? 1 : 0) - (a.m[1] ? 1 : 0));
  for (const b of builds) for (const rel of inside) {
    const file = path.join(cache, b.name, rel);
    if (existsSync(file)) return file;
  }
  throw new Error(`No Chromium in ${cache}. Run: npx playwright install chromium-headless-shell`);
}

export async function launch() {
  const { chromium } = createRequire(import.meta.url)('playwright-core');
  const browser = await chromium.launch({ executablePath: findChromium() });
  const pages = new Map(); let n = 0;
  const contexts = new Map(), files = new Map();
  const contextFor = scale => { if (!contexts.has(scale)) contexts.set(scale, browser.newContext({ deviceScaleFactor: scale })); return contexts.get(scale); };
  const read = file => { if (!files.has(file)) files.set(file, readFileSync(file)); return files.get(file); };
  // Every page answers its own requests from disk, so several can be drawn at the same time.
  const serve = blocked => route => {
    const url = route.request().url();
    if (!url.startsWith(ORIGIN + '/')) { if (/^(data|blob|about):/.test(url)) return route.continue(); blocked.push(url); return route.abort(); }
    const rel = decodeURIComponent(new URL(url).pathname).slice(1);
    if (pages.has(rel)) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: pages.get(rel) });
    const file = path.join(SITE, rel);
    if (!file.startsWith(SITE + path.sep) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ contentType: TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', body: read(file) });
  };

  // Load HTML, wait for fonts and images, and return the page with a list of problems.
  async function open(html, { w, h, scale = 1 }) {
    const context = await contextFor(scale), blocked = [];
    const rel = `${path.relative(SITE, DESIGN).split(path.sep).join('/')}/__page-${++n}.html`;
    pages.set(rel, html);
    const page = await context.newPage();
    await page.route('**/*', serve(blocked));
    const problems = [];
    page.on('pageerror', e => problems.push(`script error: ${e.message}`));
    page.on('response', r => { if (r.status() >= 400) problems.push(`missing file: ${r.url().replace(ORIGIN, '')}`); });
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${ORIGIN}/${rel}`, { waitUntil: 'load' });
    problems.push(...await page.evaluate(async () => {
      const out = [];
      await document.fonts.ready;
      for (const f of document.fonts) if (f.status === 'error') out.push(`font failed: ${f.family}`);
      const used = new Set();
      for (const el of document.querySelectorAll('body, body *')) {
        if (![...el.childNodes].some(c => c.nodeType === 3 && c.data.trim())) continue;
        const s = getComputedStyle(el); used.add(`${s.fontWeight}|${s.fontFamily.split(',')[0].trim()}`);
      }
      for (const u of used) { const [wt, fam] = u.split('|'); const faces = [...document.fonts].filter(f => f.family.replace(/["']/g, '') === fam.replace(/["']/g, '') && f.status === 'loaded'); if (!faces.length) out.push(`text set in a font that is not loaded: ${fam} ${wt}`); }
      await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
      for (const i of document.images) if (!i.naturalWidth) out.push(`image missing: ${i.getAttribute('src')}`);
      return out;
    }));
    for (const u of blocked) problems.push(`blocked a network request: ${u}`);
    page.problems = problems; pages.delete(rel);
    return page;
  }

  async function shoot(html, { w, h, scale = 1, out, type = 'png', quality, also }) {
    const page = await open(html, { w, h, scale });
    if (also) page.problems.push(...await also(page));
    const shot = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h }, type, ...(quality ? { quality } : {}) });
    if (type === 'png') { const pw = shot.readUInt32BE(16), ph = shot.readUInt32BE(20); if (pw !== w * scale || ph !== h * scale) page.problems.push(`wrong size: ${pw}×${ph}`); }
    if (out) { mkdirSync(path.dirname(out), { recursive: true }); writeFileSync(out, shot); }
    const { problems } = page; await page.close();
    return { shot, problems };
  }
  // Run jobs a few at a time: fast, without loading the whole computer.
  async function each(jobs, run, atOnce = Math.min(6, Math.max(2, Math.floor(os.cpus().length / 2)))) {
    const out = Array(jobs.length); let next = 0;
    await Promise.all(Array.from({ length: Math.min(atOnce, jobs.length) }, async () => { while (next < jobs.length) { const i = next++; out[i] = await run(jobs[i], i); } }));
    return out;
  }
  return { browser, open, shoot, each, close: () => browser.close() };
}
