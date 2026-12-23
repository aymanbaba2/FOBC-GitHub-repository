// Sizes and breaks text with measured character widths (metrics.mjs), so a post never
// needs a script in the page. Pure functions: the same words always break the same way.
import { CUTS } from './metrics.mjs';

const CAP = { serif: .67, text: .67, sans: .71 };
const LOOSE = new Set('a an the of to in for and or with at by on from is as your our its what why how vs. vs p since past before after until into can'.split(' '));

// Keep a month with its day and a time with its zone when a line of facts wraps.
export const tie = s => s == null ? s : String(s).replace(/([A-Za-z]) (\d)/g, '$1\u00a0$2').replace(/ (AM|PM|ET)\b/g, '\u00a0$1');
// Letters with a tail, and letters tall enough to be touched by one.
const TAIL = /[gjpqyQ,;çşșţțąęįųğģķļņŗýÿŷạẹịọụỵ]/, TALL = /[A-Zbdfhijklt0-9’‘“”"'?!$%&()\u00c0-\u024f\u1e00-\u1eff]/;
// Space under a title before the next thing: enough to clear a g or a y.
export const under = (f, gap) => gap + (TAIL.test(f.lines.at(-1) ?? '') ? f.size * .245 : 0);

export const cap = (cut, size) => CAP[cut.replace(/\d+/, '')] * size;

// Width in pixels. Characters outside the measured set count as a wide letter.
export function width(text, cut, size, track = 0) {
  const w = CUTS[cut].w; let sum = 0, n = 0;
  for (const ch of String(text)) { sum += w[ch] ?? 720; n++; }
  return sum * size / 1000 + track * size * n;
}

const split = text => String(text ?? '').trim().split(/[ \t\n]+/).filter(Boolean);
// The width of words i to j on one line, for a size of 1. Widths grow in step with the size.
function measure(words, cut, track) {
  const w = words.map(x => width(x, cut, 1, track)), gap = width(' ', cut, 1, track), sum = [0]; w.forEach((x, i) => sum.push(sum[i] + x + gap));
  return (i, j) => sum[j] - sum[i] - gap;
}
// Break words into exactly `count` lines, as even as possible. `phrase` is what it costs to
// break inside a phrase: between two words that are neither small words nor split by a stop.
// Returns { lines, rag, breaks } or null.
function balance(words, count, full, phrase = 0) {
  const n = words.length, best = Array.from({ length: count + 1 }, () => Array(n + 1).fill(Infinity)), from = best.map(r => r.map(() => 0)), small = words.map(x => LOOSE.has(x.toLowerCase()));
  // What it costs to end one line at word i - 1 and start the next at word i.
  const ends = i => { const x = words[i - 1]; return /[:.;?!]$/.test(x) ? -.12 : x.endsWith(',') ? -.06 : small[i - 1] ? .1 + phrase / 2 : small[i] || /^[&+]$/.test(words[i]) ? 0 : phrase; };
  const lone = (i, j) => (small.slice(i, j).every(Boolean) && n > j - i ? .55 : 0)      // no line of small words only
    + (j === n && j - i === 1 && n > 3 && words[i].length < 5 ? .4 : 0);                // no short word alone at the end
  best[0][0] = 0;
  for (let k = 1; k <= count; k++) for (let j = k; j <= n; j++) for (let i = k - 1; i < j; i++) {
    if (best[k - 1][i] === Infinity) continue;
    const slack = 1 - full(i, j); if (slack < -1e-6) continue;
    const cost = best[k - 1][i] + slack * slack + (j < n ? ends(j) : 0) + lone(i, j);
    if (cost < best[k][j]) { best[k][j] = cost; from[k][j] = i; }
  }
  if (best[count][n] === Infinity) return null;
  const lines = []; let rag = 0; for (let k = count, j = n; k > 0; k--) { const i = from[k][j]; lines.unshift(words.slice(i, j).join(' ')); rag += (1 - full(i, j)) ** 2; j = i; }
  return { lines, rag, breaks: best[count][n] - rag };
}

// Would a tail in one line touch a tall letter in the next? Then the lines open up to 1.
// A tail just beside an apostrophe reads as a comma, so those lines open a little more.
function touches(a, b, cut, track, near = 30, tall = TALL) {
  const w = CUTS[cut].w, spots = (t, re) => { let x = 0; const out = []; for (const ch of t) { const n = (w[ch] ?? 720) + track * 1000; if (re.test(ch)) out.push([x, x + n]); x += n; } return out; };
  const low = spots(a, TAIL), high = spots(b, tall); return low.some(p => high.some(q => p[0] < q[1] + near && q[0] < p[1] + near));
}
const leading = (lines, cut, lead, track) => lead >= 1.06 ? lead : lines.some((l, i) => i && touches(lines[i - 1], l, cut, track, 180, /[’‘“”"']/)) ? 1.06 : lead < 1 && lines.some((l, i) => i && touches(lines[i - 1], l, cut, track)) ? 1 : lead;

// The best size and line breaks for a box: as large as possible, unless a slightly smaller
// size breaks much better. Returns { size, lines, lead, height, cut, track }; `height` runs
// from the top of the first capital to the last baseline.
export function fit(text, { cut, w, h = Infinity, max, min = 30, lead = 1, track = 0, lines: limit = 9 }) {
  const words = split(text);
  if (!words.length) return { size: max, lines: [], lead: 0, height: 0, cut, track };
  const height = (size, k, L) => cap(cut, size) + (k - 1) * size * L, unit = measure(words, cut, track);
  let pick = null;
  for (let floor = min; !pick; floor *= .8) {
    for (let k = 1; k <= Math.min(limit, words.length); k++) {
      for (let size = max, top = 0; size >= Math.max(floor, top * .74); size--) {
        if (height(size, k, lead) > h) continue;
        const b = balance(words, k, (i, j) => unit(i, j) * size / w, .14);
        if (!b) continue;
        const L = leading(b.lines, cut, lead, track);
        if (L !== lead && height(size, k, L) > h) continue;
        top ||= size;
        const score = size * (1 - .3 * b.rag / k - .55 * b.breaks);
        if (!pick || score > pick.score) pick = { score, size, lines: b.lines, lead: size * L, height: height(size, k, L), cut, track };
      }
    }
    if (floor < 8) return pick ?? { size: floor, lines: [words.join(' ')], lead: floor * lead, height: cap(cut, floor), cut, track };
  }
  delete pick.score;
  return pick;
}

// Balanced lines at a fixed size.
export function wrap(text, { cut, size, w, lead = 1.32, track = 0 }) {
  const words = split(text), unit = measure(words, cut, track), full = (i, j) => unit(i, j) * size / w;
  let k = words.length ? 1 : 0; for (let i = 0, j = 1; j <= words.length; j++) if (j - i > 1 && full(i, j) > 1) { k++; i = j - 1; }
  const b = k ? balance(words, k, full) : null;
  return { size, lines: b ? b.lines : words.length ? [words.join(' ')] : [], lead: size * lead, height: k ? cap(cut, size) + (k - 1) * size * lead : 0, cut, track };
}
