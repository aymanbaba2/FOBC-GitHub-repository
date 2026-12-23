// The rules a program can check, run on every caption, X post, alt text and graphic line, and
// again each time someone edits one. "fix" stops the text from being used as is; "look" is for a person.
// Sources: v5/strategy/PLAYBOOK.md sections 4 and 5, policy.json, guides/compliance.md.
import { DISCLAIMER, numberOf } from './format.mjs';

const LINK = /\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:org|com|edu|net|io|ai|fi|xyz|app|dev|gov|ma|info|link|page)\b(?:\/[\w\-./?=&%#]*[\w\-/=])?/gi;
const NUMBER = /(?<![\p{L}\d.,])[+−-]?\$?\d[\d,]*(?:\.\d+)?%?/gu;
const PORTFOLIO = new Set(['portfolio', 'asset', 'movers']);
const MEETING = new Set(['event', 'reminder']);
// Which way a sentence says a position went against ETH.
const UP = /\b(above|more|better|ahead|beat|beaten|gained|rose|higher|up|outperformed|outpaced)\b/i, DOWN = /\b(below|less|fewer|worse|behind|lost|fell|lower|down|lagged|trailed|underperformed)\b/i;
const COUNTED = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (?:positions|holdings|others?|are|were|did|have|beat|gained|lost|rose|fell)\b/gi;
const period = text => { const week = /\b(week|7 days|seven days)\b/i.test(text), cost = /\b(paid|cost|entry|since|bought)\b/i.test(text); return week === cost ? null : week ? 'week' : 'cost'; };
const PRONOUNS = [/\b(he|him|his|himself)\b/i, /\b(she|her|hers|herself)\b/i]; // fine only if the club’s own page says so
const PAGES = ['bcfintech.org', 'bcfintech.org/events', 'bcfintech.org/portfolio', 'bcfintech.org/team', 'bcfintech.org/join', 'bcfintech.org/chat'];

// X counts a link as 23, and a few signs, the minus among them, as 2.
export function xLength(text) {
  const rest = text.normalize('NFC').replace(LINK, ''), links = (text.match(LINK) ?? []).length;
  return links * 23 + [...rest].reduce((n, ch) => { const c = ch.codePointAt(0); return n + (c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2); }, 0);
}
const clean = text => text.replace(LINK, ' ').replace(/^\s*\d+[.)]\s/gm, ' '); // links and list numbers are not figures
export const numbersIn = text => (clean(text).match(NUMBER) ?? []).map(n => n.replace(/,$/, ''));
const SILENT = new Set(['iso', 't', 'photo', 'type']); // for the program, not for print
const strings = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (SILENT.has(k) ? [] : strings(x))) : [];
const sentences = text => text.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// post = { data, more, counts, investing, series }; words = { caption, alt, x, line, takeaways }
export function checkWords(post, words, policy) {
  const { data: d, more = {}, counts, investing } = post, out = [], type = d.type, money = PORTFOLIO.has(type);
  const say = (where, message, level = 'fix') => { if (!out.some(p => p.where === where && p.message === message)) out.push({ where, message, level }); };
  const facts = [...strings(d), ...strings(more)], known = new Set(facts.flatMap(numbersIn));
  if (money) for (const n of ['7', '30', ...Object.values(counts ?? {}).map(String)]) known.add(n);
  for (const step of d.steps ?? []) known.add(String(step.n)); // "in 4 steps. 1, Pitch: ..."
  const title = d.title ?? '', links = new Set([...PAGES, ...(more.eventsPage?.registration ? [more.eventsPage.registration] : []), ...(more.slides?.match(LINK) ?? [])]); // a recap may repeat a link from its slides
  const parts = { caption: words.caption, x: words.x, alt: words.alt, graphic: [words.line, ...(words.takeaways ?? [])].filter(Boolean).join('\n') };

  for (const [where, text] of Object.entries(parts)) {
    if (!text?.trim()) { if (where !== 'graphic') say(where, 'It is empty.'); continue; }
    const body = title ? text.replaceAll(title, ' ') : text;
    // Figures: copied exactly, sign and all.
    for (const n of numbersIn(text)) {
      if (known.has(n)) continue;
      const close = [...known].find(k => k.replace(/^[+−]/, '') === n.replace(/^[+−-]/, ''));
      say(where, close ? `“${n}” should be written “${close}”, sign included.` : `“${n}” is not in the facts for this post.`);
    }
    // Counts: “five of our eight positions are worth less ETH than we paid for them, and two are worth more”.
    if (counts) {
      for (const m of text.matchAll(/\b(\w+) of (?:our |the )?(\w+)( positions| holdings)?([^.;:\n]*)/gi)) {
        const n = numberOf(m[1]), of = numberOf(m[2]), told = m[0].slice(0, m[0].length - m[4].length); if (n == null || of == null || (d.rank && n === d.rank.value && of === d.rank.of)) continue;
        const [near] = m[4].split(/,| and | while /), about = UP.test(near) || DOWN.test(near) ? near : m[4], up = UP.test(about), down = DOWN.test(about);
        const over = period(near) ?? period(sentences(text).find(s => s.includes(told)) ?? '') ?? (type === 'movers' ? 'week' : 'cost'), key = up === down ? null : over === 'week' ? (up ? 'aheadThisWeek' : 'behindThisWeek') : up ? 'aboveCost' : 'belowCost';
        if (of !== counts.positions || (key && counts[key] != null && n !== counts[key])) say(where, `“${told}” does not match the portfolio (${counts.positions} positions${key && counts[key] != null ? `, ${counts[key]} here` : ''}).`);
      }
      for (const m of text.matchAll(COUNTED)) if (!Object.values(counts).includes(numberOf(m[1]))) say(where, `“${m[0]}” is not one of the counts in the facts.`);
    }
    // Voice.
    for (const phrase of policy.avoid) if (new RegExp(`(?<![\\p{L}\\d])${escape(phrase)}(?![\\p{L}\\d])`, 'iu').test(body)) say(where, `“${phrase}” is on the club’s list of words to avoid.`);
    for (const family of PRONOUNS) { const used = body.match(family); if (used && !facts.some(f => family.test(f))) say(where, `“${used[0]}” is a guess about a person. Use the name, or “they”.`); }
    if (/!/.test(body)) say(where, 'No exclamation points.');
    if (/—/.test(body)) say(where, 'No em dashes.');
    if (/\p{Extended_Pictographic}/u.test(body)) say(where, 'No emoji.');
    if (/\$[A-Za-z]{2,}/.test(body)) say(where, 'No dollar sign before a ticker. On X it opens a price chart.');
    if (/(?<![\w.])@\w/.test(body)) say(where, 'No @ handles.');
    if (/\[[^\]]*\]|\{\{|\bTB[AD]\b|\bXX+\b/.test(body)) say(where, 'There is a placeholder in it.');
    if (/(?<![\w])-\d/.test(body)) say(where, 'Write a minus as “−”, not a hyphen.');
    for (const url of text.match(LINK) ?? []) if (![...links].some(l => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') === l.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))) say(where, `${url} is not one of the club’s links.`);
    // Money: ours, whole, and nothing anyone could trade on tomorrow.
    if (money) {
      if (/\bdollar (return|gain|loss)|%[^.;\n]{0,30}\bin (US )?dollars\b|\bin (US )?dollars\b[^.;\n]{0,30}%/i.test(text)) say(where, 'Every return is measured in ETH. Dollars are only what something is worth.');
      const tip = text.replaceAll(DISCLAIMER, ' ').match(/\b(buy|sell|buying|selling|should|will (?:rise|fall|recover|rebound|climb|drop|grow)|likely|expects?|expected|poised|cheap|expensive|bargain|opportunity|momentum|rally|rallied|outlook|forecast|upside|downside|promising|strong|weak)\b/i);
      if (tip) say(where, `“${tip[0]}” reads as a view on the asset. Report what our position did.`);
      for (const s of sentences(text)) if (/\d%/.test(s.replace(/\b0\.0%/g, '')) && /\b(because|due to|driven by|thanks to|after news|on news|as investors|as traders)\b/i.test(s)) say(where, 'It gives a reason for a return. The data has none.');
    }
    if (money && /\b(universit|berkeley|stanford|harvard|yale|princeton|cornell|columbia|michigan|ucla|usc|nyu|penn|duke|georgetown|northwestern|purdue|dartmouth)/i.test(text)) say(where, 'It names another school. Only Boston College’s results may be published.');
  }

  const { caption = '', x = '', alt = '' } = words, first = caption.split('\n')[0], last = t => t.trim().split('\n').at(-1).trim();
  const tags = caption.match(/(?<![\w&])#[A-Za-z]\w*/g) ?? [], allowed = !investing && policy.hashtags.byType[type]?.length ? policy.hashtags.byType[type] : [];
  if (investing) for (const [where, t] of [['caption', caption], ['x', x]]) if (last(t) !== DISCLAIMER) say(where, `The last line has to be “${DISCLAIMER}”`);
  if (!allowed.length && tags.length) say('caption', 'This kind of post carries no hashtags.');
  if (allowed.length) { for (const tag of allowed) if (!tags.includes(tag)) say('caption', `Add ${tag} at the end.`); if (tags.length > allowed.length + 1) say('caption', 'At most one hashtag for the topic.'); }
  if (/(?<![\w&])#[A-Za-z]/.test(x)) say('x', 'No hashtags on X.');
  if (caption.length > 2200) say('caption', 'Instagram allows 2,200 characters.'); else if (caption.length > 1000) say('caption', 'It is long. Most people stop after a few lines.', 'look');
  if (first.length > 125) say('caption', `Instagram shows about 125 characters before “more”; the first line has ${first.length}.`, 'look');
  if (/bcfintech\.org\/\w+/.test(caption) && !/link in bio/i.test(caption)) say('caption', 'Caption links can’t be tapped. Add “(link in bio)”.');
  if (xLength(x) > 280) say('x', `X allows 280 characters. This counts as ${xLength(x)}.`);
  if (x && !(x.match(LINK) ?? []).length) say('x', 'It has no link.');
  if (alt.length > 1000) say('alt', 'Alt text can be at most 1,000 characters.');
  if (/^(an? )?(image|picture|photo) of/i.test(alt)) say('alt', 'Say what it shows; screen readers already say it is an image.', 'look');

  // What a reader has to be able to act on or trust, by kind of post.
  const need = (where, text, list) => { for (const [value, name] of list) if (value && !text.includes(value)) say(where, `${name} is missing: ${value}`); };
  if (MEETING.has(type)) {
    const when = [[d.title, 'The title'], [d.time?.text, 'The time'], [d.place?.text, 'The room']];
    need('caption', caption, [...when, [type === 'event' ? `${d.date.month} ${d.date.day}` : null, 'The date'], [d.speaker?.name, 'The speaker']]);
    need('x', x, [...when, [type === 'event' ? `${d.date.month} ${d.date.day}` : null, 'The date']]); need('alt', alt, [...when, [`${d.date.month} ${d.date.day}`, 'The date'], [d.speaker?.name, 'The speaker']]);
  }
  if (type === 'change') for (const [where, t] of [['caption', caption], ['x', x], ['alt', alt]]) need(where, t, [[d.title, 'The title'], [d.now ? `${d.now.date.month} ${d.now.date.day}` : null, 'The new date'], [d.now?.time?.text, 'The time'], [d.now?.place?.text, 'The room'], [d.now ? null : 'cancel', 'The word “canceled”']]);
  if (type === 'recap') need('caption', caption, [[`${d.date.month} ${d.date.day}`, 'The date']]);
  if (type === 'people') for (const [where, t] of [['caption', caption], ['x', x], ['alt', alt]]) need(where, t, [[d.name, 'The name'], [d.role, 'The role']]);
  if (money) {
    for (const [where, t] of [['caption', caption], ['x', x], ['alt', alt]]) need(where, t, [[d.asOf.text, 'The date of the prices']]);
    for (const [where, t] of [['caption', first], ['x', x.split('\n')[0]], ['alt', alt]]) if (!/\bin ETH\b/.test(t)) say(where, `${where === 'alt' ? 'Say' : 'In the first line, say'} that the return is “in ETH”. Without it, people read a gain in dollars.`);
    // The same for every other mention: the book can be up in ETH while it is down in dollars.
    const returns = [d.since, d.sinceEntry, d.week, d.month, d.book?.since, d.book?.week].filter(Boolean);
    for (const [where, t] of [['caption', caption], ['x', x], ['alt', alt]]) for (const s of sentences(t)) { const bare = /\bETH\b/.test(s) ? null : returns.find(f => s.includes(f.text)); if (bare) say(where, `Say “in ETH” in the same sentence as ${bare.text}. Without it, people read a gain in dollars.`); }
    // What the book is worth in dollars says nothing about how it has done without what it began with.
    if (type === 'portfolio' && d.nav.usd && d.start?.usd) for (const [where, t] of [['caption', caption], ['x', x], ['alt', alt]]) if (t.includes(d.nav.usd.text) !== t.includes(d.start.usd.text)) say(where, `The two dollar values go together or not at all: ${d.start.usd.text} at the start, ${d.nav.usd.text} now.`);
    for (const [where, t] of [['caption', first], ['x', x.split('\n')[0]]]) {
      need(where, t, type === 'portfolio' ? [[d.since.text, 'In the first line, the return since we began']] : type === 'asset' ? [[d.sinceEntry?.text, 'In the first line, the position’s return'], [d.book.since.text, 'In the first line, the whole portfolio’s return'], [d.ticker, 'In the first line, the ticker']] : [[d.book.week?.text, 'In the first line, the week'], [d.book.since.text, 'In the first line, the return since we began']]);
      if (/\b(but|only|despite|although|however)\b/i.test(t)) say(where, 'Nothing softens the return in the first line: no “but”, “only” or “despite”.');
    }
    if (type === 'portfolio' && d.week && caption.includes(d.week.text) !== caption.includes(d.month?.text ?? d.week.text)) say('caption', 'The past 7 and 30 days go together or not at all.');
  }
  if (words.line && words.line.length > 150) say('graphic', 'The line on the graphic is too long (150 characters at most).');
  if (words.line && !/[.?]$/.test(words.line.trim())) say('graphic', 'The line on the graphic should be a full sentence, with a period.', 'look');
  if (words.takeaways?.some(t => t.length > 80)) say('graphic', 'Each takeaway has to fit on two lines (80 characters at most).');
  return out;
}
export const broken = problems => problems.filter(p => p.level === 'fix');
