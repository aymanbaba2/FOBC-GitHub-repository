// Draws a post with the v5 templates and saves one PNG per page. The kit's own checker looks at
// every picture: missing fonts, cut-off or tiny text, faint colors and overlaps come back as problems.
// `logo` is 'fobc', the club's own, or 'bc', the old artwork, in case the club goes back to it.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export async function studio(design, { logo = 'fobc' } = {}) {
  const from = file => import(pathToFileURL(path.join(design, file)).href);
  const [{ launch, BASE }, { check, LIMITS }, { FORMATS, TEMPLATES, render }, { useLogo }] = await Promise.all([from('lib/browser.mjs'), from('lib/check.mjs'), from('templates/index.mjs'), from('templates/logo.mjs')]);
  let chrome = null;
  return {
    // Files on this Mac are named relative to the design folder, the way the templates expect them.
    link: file => path.relative(design, file).split(path.sep).join('/'),
    async draw(data, formats, dir) {
      chrome ??= await launch();
      const type = TEMPLATES[data.type], jobs = formats.filter(f => type.formats.includes(f)).flatMap(format => Array.from({ length: type.pages(data, format) }, (_, i, n = type.pages(data, format)) => ({ format, page: i + 1, file: n > 1 ? `${format}-${i + 1}.png` : `${format}.png` })));
      return chrome.each(jobs, async ({ format, page, file }) => {
        try { useLogo(logo); return { format, page, file, ...FORMATS[format], problems: (await chrome.shoot(render(data, { format, page, base: BASE }), { ...FORMATS[format], out: path.join(dir, file), also: p => check(p, LIMITS[format]) })).problems }; }
        catch (e) { return { format, page, file: null, problems: [`It could not be drawn: ${e.message.split('\n')[0]}`] }; }
      }, 2);
    },
    async close() { await chrome?.close(); chrome = null; },
  };
}
