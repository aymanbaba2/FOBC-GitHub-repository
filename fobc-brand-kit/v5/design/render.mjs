// Renders every fixture in every format and checks each picture.
//
//   node render.mjs                         all fixtures -> renders/<fixture>-<format>[-page].png
//   node render.mjs event portfolio         only these fixtures
//   node render.mjs --format feed           only one format
//   node render.mjs --in stress --out DIR   other JSON files, another folder
//
// It stops with an error if a font, the logo or a photo did not load, if a picture is the
// wrong size, or if text is cut off, too small, too faint, or on top of something else.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { launch, BASE, DESIGN } from './lib/browser.mjs';
import { check, LIMITS } from './lib/check.mjs';
import { FORMATS, TEMPLATES, render } from './templates/index.mjs';

const args = process.argv.slice(2), take = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const from = path.resolve(DESIGN, take('--in') ?? '../fixtures'), to = path.resolve(DESIGN, take('--out') ?? 'renders'), only = take('--format');
const names = readdirSync(from).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => !args.length || args.includes(n)).sort();
if (!names.length) { console.error(`Nothing to render in ${from}`); process.exit(1); }

const jobs = []; let bad = 0;
for (const name of names) {
  const data = JSON.parse(readFileSync(path.join(from, `${name}.json`), 'utf8')), type = TEMPLATES[data.type];
  if (!type) { console.error(`${name}: unknown type "${data.type}"`); bad++; continue; }
  for (const format of type.formats.filter(f => !only || f === only)) {
    const pages = type.pages(data, format);
    for (let page = 1; page <= pages; page++) jobs.push({ data, format, page, file: `${name}-${format}${pages > 1 ? `-${page}` : ''}.png` });
  }
}
const chrome = await launch();
const results = await chrome.each(jobs, async ({ data, format, page, file }) => {
  try { return (await chrome.shoot(render(data, { format, page, base: BASE }), { ...FORMATS[format], out: path.join(to, file), also: p => check(p, LIMITS[format]) })).problems; }
  catch (e) { return [`could not be drawn: ${e.message.split('\n')[0]}`]; }
});
await chrome.close();
results.forEach((problems, i) => { if (problems.length) { bad++; console.error(`${jobs[i].file}\n  ${problems.join('\n  ')}`); } });
console.log(`${jobs.length} pictures in ${path.relative(process.cwd(), to) || '.'}, ${bad ? `${bad} with problems` : 'no problems found'}.`);
process.exitCode = bad ? 1 : 0;
