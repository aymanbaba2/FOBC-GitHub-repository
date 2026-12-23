// Draws the three directions as the same two posts:  node directions/render.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { launch, BASE, DESIGN } from '../lib/browser.mjs';

const chrome = await launch(), jobs = [];
for (const name of ['a-big-board', 'b-engraved', 'c-marked-up']) for (const post of ['event', 'portfolio']) jobs.push({ name, post });
await chrome.each(jobs, async ({ name, post }) => {
  const { render } = await import(`./${name}.mjs`), data = JSON.parse(readFileSync(path.join(DESIGN, '../fixtures', `${post}.json`), 'utf8'));
  const { problems } = await chrome.shoot(render(data, { base: BASE }), { w: 1080, h: 1350, out: path.join(DESIGN, 'directions', `${name}-${post}.png`) });
  if (problems.length) { console.error(name, post, problems); process.exitCode = 1; }
});
await chrome.close();
