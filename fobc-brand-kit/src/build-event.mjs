// Fill the event templates for one event and export PNGs ready to post.
// Usage: npm run build:event -- <a folder for the event>
// The folder holds event.json: { title1, title2, day, when, time, place, host, cta }.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { svg, FORMATS } from './build-social.mjs';
import { renderPngs } from './render.mjs';

const dir = path.resolve(process.argv[2] || '.');
const e = JSON.parse(readFileSync(path.join(dir, 'event.json'), 'utf8'));
const files = FORMATS.map(fmt => {
  const file = path.join(dir, `event-${fmt}.svg`);
  writeFileSync(file, svg('event', fmt, e));
  return file;
});
await renderPngs(files);
files.forEach(f => console.log(f.replace(/\.svg$/, '.png')));
