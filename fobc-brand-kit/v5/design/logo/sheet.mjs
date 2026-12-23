// The page to decide from, and the page of early sketches:
//
//   node logo/sheet.mjs   ->   logo/sheet.png, logo/ideas/ideas.png
//
// Both are 1200 px wide, saved at twice that, so the small sizes are true when the picture is shown
// 1200 px wide. The posts, covers and profile picture on them come from the real templates.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { launch, BASE, DESIGN } from '../lib/browser.mjs';
import { C, faces } from '../templates/page.mjs';
import { render } from '../templates/index.mjs';
import { MARK, TINY } from '../templates/logo.mjs';
import { COVERS, cover } from '../elements/draw.mjs';

const at = (...p) => path.join(DESIGN, 'logo', ...p), file = f => readFileSync(at(f), 'utf8'), inner = html => /<svg[^>]*>([\s\S]*)<\/svg>/.exec(html)[1], data = n => JSON.parse(readFileSync(path.join(DESIGN, '..', 'fixtures', `${n}.json`), 'utf8'));
const svg = (w, h, view, body, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}"${more}>${body}</svg>`, shape = (d, fill, o = '') => `<path fill="${fill}" d="${d}"${o}/>`;
const mark = (d, px, fill) => svg(px, px, '0 0 64 64', shape(d, fill)), pathOf = f => /d="([^"]+)"/.exec(file(f))[1];
const post = (name, w, [vx, vy, vw, vh] = [0, 0, 1080, 1350]) => svg(w, +(w * vh / vw).toFixed(2), `${vx} ${vy} ${vw} ${vh}`, inner(render(data(name), { format: 'feed', base: BASE })));

// The finalists. Each has its own redrawn cut for the 16 px tab, as the chosen one does.
const OLD = px => `<img src="${BASE}assets/fobc-original.svg" width="${px}" height="${px}" alt="">`;
const three = [
  { name: '1. One square', tag: 'Chosen', d: MARK.d, tiny: TINY.d, say: 'All four letters hold at 32 px. We know of no other logo with this outline, and it is built the way the posts are built.' },
  { name: '2. Two rows', d: pathOf('ideas/finalist-2-two-rows.svg'), tiny: 'M0 0h6v2h-3v1h2v2h-2v3h-3zM8 0h5v1h1v6h-1v1h-5v-1h-1v-6h1zM9 2v4h3v-4zM0 9h5v1h1v1h-1v1h1v1h-1v1h-5zM2 10v1h2v-1zM8 9h6v1h-5v3h5v1h-6v-1h-1v-3h1zM2 12v1h2v-1z', say: 'The quickest to read. But its lower half is a block BC standing alone, and those letters belong to the university.' },
  { name: '3. Round F', d: pathOf('ideas/finalist-3-round-f.svg'), tiny: 'M4 0h6v1h2v1h1v1h1v1h-9v2h9v3h-9v5h-1v-1h-2v-1h-1v-2h-1v-6h1v-2h1v-1h2z', say: 'The sharpest at 16 px, and round like the website’s globe. But it looks like a coin, and several crypto brands have a round F.' },
  { name: 'The old logo', say: 'For comparison. At 32 px the eagle and the word FINTECH are lost.' },
];
const disc = (t, px) => { const m = Math.round(px * .64 / 2) * 2, o = (px - m) / 2; return t.d ? svg(px, px, `0 0 ${px} ${px}`, `<circle cx="${px / 2}" cy="${px / 2}" r="${px / 2}" fill="${C.maroon}"/><g transform="translate(${o} ${o}) scale(${m / 64})">${shape(t.d, C.lit)}</g>`) : `<span class="old" style="width:${px}px;height:${px}px">${OLD(Math.round(px * .72))}</span>`; };
const tab = t => t.tiny ? svg(16, 16, '0 0 16 16', shape('M1 0h14v1h1v14h-1v1h-14v-1h-1v-14h1z', C.maroon) + shape(t.tiny, C.lit, ' transform="translate(1 1)"')) : OLD(16);
const sizes = t => `<div class="sizes">${disc(t, 110)}${disc(t, 32)}${tab(t)}</div>`;

// The logo on the squared paper it was drawn on: 16 squares, with 3 around it.
const u = 24, n = 22, lines = Array.from({ length: n + 1 }, (_, i) => `M${i * u} 0v${n * u}M0 ${i * u}h${n * u}`).join('');
const paper = svg(n * u, n * u, `0 0 ${n * u} ${n * u}`, shape(`M0 0h${n * u}v${n * u}h-${n * u}z`, C.maroon) + `<path d="${lines}" stroke="#a24353" stroke-width="1" fill="none" opacity=".55"/><g transform="translate(${3 * u} ${3 * u}) scale(${u / 4})">${shape(MARK.d, C.lit)}</g>`);
const lockup = (f, w) => { const s = file(`svg/${f}.svg`), [, , W, H] = /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number); return svg(w, +(w * H / W).toFixed(2), `0 0 ${W} ${H}`, inner(s).replace(/<title>.*?<\/title>/, '')); };

const NAME = 'Fintech of Boston College', words = Object.values(COVERS), nine = ['event', 'portfolio', 'people', 'movers', 'recap', 'asset', 'change', 'explainer', 'recruit'];
const phone = `<div class="phone"><div class="who">${disc(three[0], 110)}<div><b>${NAME}</b><p>A student organization for digital assets, AI, payments, and capital markets.</p><b>bcfintech.org</b></div></div>
  <div class="covers">${words.map(w => `<figure>${svg(60, 60, '0 420 1080 1080', inner(cover(w, { base: BASE })))}<figcaption>${w}</figcaption></figure>`).join('')}</div>
  <div class="grid">${nine.map(name => post(name, 129, [34, 0, 1012, 1350])).join('')}</div></div>`;
const site = `<div class="site"><span class="brand">${mark(MARK.d, 38, C.maroon)}<span>${NAME}</span></span><span class="index"><i></i>Index</span><span class="join">Join</span></div>`;
const tabs = ['light', 'dark'].map(k => `<div class="tabs ${k}"><span>${tab(three[0])}<em>${NAME}</em></span></div>`).join('');
const feed = ['light', 'dark'].map(k => `<div class="feed ${k}">${disc(three[0], 32)}<b>${NAME}</b></div>`).join('');
const grounds = [[C.paper, C.maroon], ['#ffffff', '#000000'], [C.lit, C.deep], [C.maroon, C.lit], [C.night, C.lit], ['#000000', '#ffffff']].map(([bg, ink]) => `<span style="background:${bg}">${mark(MARK.d, 64, ink)}</span>`).join('');

const CSS = `${faces(BASE)}
*{box-sizing:border-box}body{margin:0;width:1200px;background:${C.paper};color:${C.ink};font:400 16px/1.45 Geist,sans-serif;-webkit-font-smoothing:antialiased}svg,img{display:block}p,figure,h1,h2,h3{margin:0}p{text-wrap:pretty}
h1,h2{font-family:'Source Serif 4',serif;font-weight:400;letter-spacing:-.022em;line-height:1.02}h1{font-size:57px;white-space:nowrap}h2{font-size:42px}h3{font-size:17px;font-weight:600;line-height:1.3}section{padding:50px 56px}
.top{display:grid;grid-template-columns:528px 1fr;padding:0}.top>div{padding:50px 56px 52px;display:flex;flex-direction:column}.top p{font-size:18.5px;line-height:1.5;margin-top:20px}.top p+p{margin-top:12px}.top svg:last-child{margin-top:auto}
.three{background:${C.line}}.three h2+p{margin-top:10px}.cols{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:28px}.sizes{height:142px;display:flex;align-items:center;justify-content:center;gap:22px;background:#fff}.sizes+.sizes{background:#000}.cols h3{margin-top:16px;display:flex;justify-content:space-between;align-items:center}.cols h3 span{background:${C.maroon};color:#fff;font-size:13px;padding:2px 8px}.cols p{font-size:15.5px;margin-top:5px}
.old{border-radius:50%;background:${C.paper};display:grid;place-items:center}
.use{display:grid;grid-template-columns:390px 1fr;gap:26px 48px}.use h2{grid-column:1/-1}.stack>h3{margin:22px 0 8px}.stack>h3:first-child{margin-top:0}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.phone{width:390px;height:806px;background:#fff;border-radius:38px;overflow:hidden;box-shadow:0 0 0 1px ${C.stone};padding-top:30px}.who{display:flex;gap:18px;align-items:center;padding:0 20px}.who>:first-child{flex:none}.who b{font-weight:600;font-size:15px}.who p{font-size:14px;line-height:1.4}.covers{display:flex;justify-content:space-between;padding:20px 20px 16px}.covers svg{border-radius:50%}.covers figcaption{text-align:center;font-size:12px;margin-top:4px}.grid{display:grid;grid-template-columns:repeat(3,129px);gap:1.5px}
.site{display:flex;align-items:center;gap:14px;height:68px;padding:0 24px;border:1px solid ${C.line};font-size:14px}.brand{display:flex;align-items:center;gap:13px;margin-right:auto;font:600 20px/1 'Source Serif 4',serif}.index,.join{display:inline-flex;align-items:center;gap:10px;height:40px;padding:0 15px;border-radius:2px;border:1px solid #c4b8a6;font-weight:500}.index i{width:5px;height:5px;background:${C.ink};box-shadow:8px 0 ${C.ink},0 8px ${C.ink},8px 8px ${C.maroon};margin:-8px 8px 0 0}.join{background:${C.maroon};border-color:${C.maroon};color:#fff;font-weight:600}
.tabs{height:44px;padding:8px 10px 0;background:#dfe1e5}.tabs span{display:flex;align-items:center;gap:9px;height:36px;width:220px;padding:0 12px;border-radius:9px 9px 0 0;background:#fff}.tabs em{font:400 12.5px/1 Geist,sans-serif}.tabs.dark{background:#202124}.tabs.dark span{background:#3c4043;color:#fff}
.feed{display:flex;align-items:center;gap:10px;height:56px;padding:0 14px;background:#fff;font-size:14px}.feed b{font-weight:600}.feed.dark{background:#000;color:#fff}
.lock{display:grid;grid-template-columns:1fr 1fr;gap:12px}.lock div{height:150px;display:grid;place-items:center}.grounds{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}.grounds span{height:98px;display:grid;place-items:center}.grounds span:first-child{box-shadow:inset 0 0 0 1px ${C.stone}}`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>FOBC logo</title><style>${CSS}</style><body>
<section class="top">${paper}<div><h1>Four letters, one square</h1><p>A tall F, with O, B and C stacked beside it. They are the posts’ own letters, doing what every name in the portfolio map does: stretching to fill their share. Nothing in it comes from Boston College’s logos.</p><p>It is drawn on 16 by 16 squares, so anyone can copy it from squared paper. The club adopted it on December 23, 2026. Nobody has done a trademark search yet.</p>${lockup('fobc-horizontal-on-light', 520)}</div></section>
<section class="three"><h2>The three finalists, at real size</h2><p>On a profile (110 px), in a feed (32 px) and in a browser tab (16 px), on white and on black.</p><div class="cols">${three.map(t => `<div>${sizes(t)}${sizes(t)}<h3>${t.name}${t.tag ? `<span>${t.tag}</span>` : ''}</h3><p>${t.say}</p></div>`).join('')}</div></section>
<section class="use"><h2>The logo in use</h2>${phone}<div class="stack"><h3>Website header</h3>${site}<h3>Browser tab, and a name in a feed</h3><div class="two">${tabs}</div><div class="two" style="margin-top:12px">${feed}</div><h3>The strip that signs every post, at phone size</h3><div class="two">${post('event', 319, [0, 930, 1080, 420])}${post('asset-down', 319, [0, 930, 1080, 420])}</div><h3>With the name, on maroon and night</h3><div class="lock"><div style="background:${C.maroon}">${lockup('fobc-horizontal-on-dark', 256)}</div><div style="background:${C.night}">${lockup('fobc-stacked-on-dark', 132)}</div></div><h3>One color on every ground, and plain black and white</h3><div class="grounds">${grounds}</div></div></section></body></html>`;

// The early sketches, one color, judged at 32 px before anything else.
const VERDICT = { '01-four-square': 'Clear, but four equal tiles could be anyone’s.', '02-two-rows': 'Tall over flat. Became finalist\u00a02.', '03-one-square': 'Became the logo.', '04-pinwheel': 'The uneven squares look like a mistake.', '05-globe': 'The website’s globe. Its thin strokes vanish at 32 px.', '06-skyline': 'Looks like a price chart, and is thin at 32 px.', '07-one-row': 'The word from our stories. Breaks up at 32 px.', '08-plain-f': 'Strong, but any company with an F could use it.', '09-five-bars': 'Too close to the FTX logo.', '10-f-in-o': 'An app icon. Says nothing about us.', '11-round-f': 'Became finalist 3.', '12-tall-o-flat-o': 'Reads as an 8.', '13-open-seat': 'At 32 px the dashes turn to dust.', '14-f-inside-b': 'Nobody would see the B.' };
const fit = (s, px) => { const [, , w, h] = /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number), k = px / Math.max(w, h); return svg(+(w * k).toFixed(2), +(h * k).toFixed(2), `0 0 ${w} ${h}`, inner(s)); };
const sketches = readdirSync(at('ideas')).filter(f => /^\d\d-.*\.svg$/.test(f)).sort().map(f => { const k = f.slice(0, -4), s = file(`ideas/${f}`), [no, ...rest] = k.split('-'); return `<div><div class="pic">${fit(s, 116)}${fit(s, 32)}</div><h3>${+no}. ${rest.join(' ').replace(/^./, c => c.toUpperCase()).replace(/\b(f|o|b)\b/g, c => c.toUpperCase())}</h3><p>${VERDICT[k]}</p></div>`; });
const ideas = `<!doctype html><html lang="en"><meta charset="utf-8"><title>FOBC logo, early sketches</title><style>${CSS}.five{display:grid;grid-template-columns:repeat(5,1fr);gap:30px 20px;margin-top:28px}.pic{height:168px;background:#fff;display:flex;align-items:center;justify-content:center;gap:16px}.pic svg{fill:${C.ink}}.five h3{margin-top:12px}.five p{font-size:15px;margin-top:2px}</style><body><section><h2>Fourteen quick sketches</h2><p style="margin-top:10px">One color, judged at 32 px first. The small one in each box is 32 px.</p><div class="five">${sketches.join('')}</div></section></body></html>`;

const chrome = await launch(); let bad = 0;
for (const [page, out] of [[html, at('sheet.png')], [ideas, at('ideas', 'ideas.png')]]) {
  const p = await chrome.open(page, { w: 1200, h: 800, scale: 2 }), h = await p.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)), wide = await p.evaluate(() => document.documentElement.scrollWidth);
  if (wide > 1200) p.problems.push(`wider than the sheet: ${wide}`);
  await p.setViewportSize({ width: 1200, height: h }); await p.screenshot({ path: out }); if (p.problems.length) { bad++; console.error(path.basename(out), p.problems.join('\n  ')); } await p.close();
}
await chrome.close(); process.exitCode = bad ? 1 : 0;
console.log(bad ? 'Drawn, with problems.' : 'logo/sheet.png and logo/ideas/ideas.png drawn, no problems found.');
