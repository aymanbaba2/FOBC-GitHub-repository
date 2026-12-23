// Render an SVG to PNG at its own size with the brand fonts (brand/fonts), using Playwright.
// Needs `playwright-core` (a dev dependency) and a Chromium: a cached Playwright build or Chrome.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const fonts = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'brand', 'fonts');
// The fonts travel inside the page: Chromium refuses file:// fonts here and silently draws in Georgia instead.
const face = (family, file, weight) => `@font-face { font-family: "${family}"; src: url(data:font/woff2;base64,${readFileSync(path.join(fonts, file)).toString('base64')}) format("woff2"); font-weight: ${weight}; }`;

async function launch(chromium) {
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

export async function renderPngs(svgFiles) {
  const { chromium } = await import('playwright-core');
  const browser = await launch(chromium);
  const css = [face('Geist', 'geist-latin.woff2', '100 900'), face('Geist Mono', 'geist-mono-latin.woff2', '100 900'), face('Source Serif 4', 'source-serif-4-latin.woff2', '200 900')].join('\n');
  for (const file of svgFiles) {
    const svg = readFileSync(file, 'utf8');
    const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/);
    const page = await browser.newPage({ viewport: { width: +w, height: +h } });
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css} html,body{margin:0}</style>${svg}`);
    const missing = await page.evaluate(async () => { await Promise.all([...document.fonts].map(f => f.load().catch(() => {}))); await document.fonts.ready; return [...document.fonts].filter(f => f.status !== 'loaded').map(f => f.family); });
    if (missing.length) throw new Error(`These fonts did not load: ${missing.join(', ')}`);
    await page.screenshot({ path: file.replace(/\.svg$/, '.png'), clip: { x: 0, y: 0, width: +w, height: +h } });
    await page.close();
  }
  await browser.close();
}
