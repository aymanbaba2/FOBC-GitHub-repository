// Everything a post may say, read fresh from what the club already publishes: its website, its
// portfolio, and CoinGecko's public prices. Read-only: nothing is ever sent anywhere.
import { createRequire } from 'node:module';
import path from 'node:path';
import { today, daysFrom, longDate } from './format.mjs';

const sleep = ms => new Promise(done => setTimeout(done, ms));
export async function get(url, { as = 'text', wait = 20000, tries = 2, pause = 2000 } = {}) {
  let problem;
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(pause);
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', accept: '*/*' }, signal: AbortSignal.timeout(wait) });
      if (res.ok) return await res[as]();
      problem = new Error(`${new URL(url).host} answered with error ${res.status}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) { problem = new Error(`${new URL(url).host} did not answer (${e.cause?.code ?? e.message})`); }
  }
  throw problem;
}

// ---- The website -------------------------------------------------------------------------
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', middot: '·', hellip: '…' };
export const plain = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITY[e] ?? all).replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
const inside = (html, open) => plain(html.match(new RegExp(`${open}[^>]*>([\\s\\S]*?)</`))?.[1] ?? '') || null;
const paragraphs = html => [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => plain(m[1])).filter(Boolean);

export function parseEvents(html) {
  const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(m => { try { const d = JSON.parse(m[1]); return d['@graph'] ?? [d]; } catch { return []; } }).filter(x => x['@type'] === 'Event');
  return [...html.matchAll(/<li class="program-entry"([^>]*)>([\s\S]*?)<\/article>/g)].map(([, attrs, card]) => {
    const date = card.match(/datetime="(\d{4}-\d{2}-\d{2})/)?.[1], title = inside(card, '<h3');
    const ld = data.find(e => plain(e.name) === title && e.startDate?.startsWith(date)) ?? {};
    const where = (plain(card.match(/class="program-location"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '')).split(' · ').filter(Boolean);
    const time = where.find(s => /\d.*[AP]M/.test(s)) ?? null, how = where.find(s => /^(in person|virtual|online|hybrid)/i.test(s)) ?? 'In person';
    const room = where.find(s => s !== time && s !== how) ?? null;
    const [, a, half, b, end] = time?.match(/(\d+:\d\d)\s*([AP]M)?\s*[–-]\s*(\d+:\d\d)\s*([AP]M)/) ?? [];
    const cancelled = card.match(/class="event-cancellation"[^>]*>([\s\S]*?)<\/p>/)?.[1];
    return {
      id: (attrs.match(/id="(?:event-)?([^"]+)"/)?.[1] ?? '').replace(/-\d{4}-\d{2}-\d{2}$/, ''), title, date,
      startsAt: ld.startDate ?? null, endsAt: ld.endDate ?? attrs.match(/data-ends="([^"]+)"/)?.[1] ?? null,
      time: time && a ? { start: `${a} ${half ?? end}`, end: `${b} ${end}`, text: time } : null,
      room: room && !/announced|pending|\btb[ad]\b/i.test(room) ? room : null, online: /virtual|online/i.test(how), hybrid: /hybrid/i.test(how),
      role: plain(card.match(/class="program-role"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '') || null, about: paragraphs(card),
      note: [...card.matchAll(/class="event-note"[^>]*>([\s\S]*?)<\/p>/g)].map(m => plain(m[1])).join(' '),
      cancelled: cancelled != null ? plain(cancelled).replace(/^Cancell?ed\.?\s*/i, '') || true : /Cancelled$/.test(ld.eventStatus ?? '') || null,
      rsvp: card.match(/<a class="btn btn-primary" href="(https:[^"]+)"/)?.[1]?.replace(/&amp;/g, '&') ?? null,
      photo: card.match(/class="program-visual is-portrait"><img src="([^"]+)"/)?.[1] ?? null,
      hides: /data-ends=/.test(attrs), // this release of the site takes a finished event down by itself
    };
  }).filter(e => e.title && e.date);
}

export function parseMaterials(html) {
  return [...html.matchAll(/<li class="material-entry"([^>]*)>([\s\S]*?)<\/article>/g)].map(([, attrs, entry]) => ({
    title: inside(entry, '<h3'), date: entry.match(/datetime="(\d{4}-\d{2}-\d{2})/)?.[1],
    kind: plain(entry.match(/class="material-date"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '').split(' · ').slice(1).filter(s => !/^completed$/i.test(s))[0] ?? null,
    about: paragraphs(entry).join(' ') || null,
    files: [...entry.matchAll(/<a class="material-resource" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => ({ url: m[1].replace(/&amp;/g, '&'), label: plain(m[2].match(/link-label">([\s\S]*?)<\/span/)?.[1] ?? ''), format: plain(m[2].match(/material-format">([\s\S]*?)<\/span/)?.[1] ?? '') })),
  })).filter(m => m.title && m.date);
}

export function parseTeam(html) {
  const officers = [], seats = [];
  for (const [, cls, card] of html.matchAll(/<article class="officer([^"]*)"[^>]*>([\s\S]*?)<\/article>/g)) {
    const role = plain(card.match(/class="role"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
    if (/is-open/.test(cls)) seats.push(role);
    else officers.push({ name: inside(card, '<h2'), role, bio: plain(card.match(/class="bio"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''), photo: card.match(/<img[^>]*?\ssrc="([^"]+)"/)?.[1] ?? null });
  }
  return { officers, seats };
}

// What a visitor without live prices sees: the date and return printed in the page itself. Only the
// release that measures in ETH prints the book's value a second time, in dollars. When the site's
// price service answers, visitors see those figures instead, however old the printed ones are.
export const shownOn = page => page?.live ?? page?.date ?? null;
export function parsePortfolioPage(html) {
  const printed = hook => html.match(new RegExp(`data-book="${hook}"[^>]*>([^<]*)<`))?.[1]?.trim() || null, date = printed('asof')?.match(/([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1];
  return { date: date ? new Date(`${date} 12:00 UTC`).toISOString().slice(0, 10) : null, ret: printed('return'), inEth: printed('nav-usd') != null };
}

export async function readSite(origin) {
  const [events, team, portfolio, prices] = await Promise.allSettled([...['events', 'team', 'portfolio'].map(page => get(`${origin}/${page}`)), get(`${origin}/api/book`, { as: 'json', tries: 1 })]);
  const ok = r => (r.status === 'fulfilled' ? r.value : null), problems = [], now = book(ok(prices)), live = now?.live ? today(new Date(now.asOf)) : null;
  for (const [r, name] of [[events, 'Events'], [team, 'Team'], [portfolio, 'Portfolio']]) if (!ok(r)) problems.push(`The ${name} page could not be read: ${r.reason.message}.`);
  return {
    events: ok(events) ? parseEvents(ok(events)) : null, materials: ok(events) ? parseMaterials(ok(events)) : null,
    ...(ok(team) ? parseTeam(ok(team)) : { officers: null, seats: null }), page: ok(portfolio) ? { ...parsePortfolioPage(ok(portfolio)), live } : null, problems,
  };
}

// The words on a meeting's published slides, for a recap. Public files only.
export async function readSlides(material, origin) {
  const deck = material.files.find(f => /slides/i.test(f.label)) ?? material.files[0];
  if (!deck) return null;
  const google = deck.url.match(/docs\.google\.com\/presentation\/d\/([\w-]+)/)?.[1];
  try {
    if (google) return tidy(await get(`https://docs.google.com/presentation/d/${google}/export/txt`));
    if (!/\.pdf($|\?)/i.test(deck.url)) return null;
    const { getDocumentProxy, extractText } = await import('unpdf');
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(await get(new URL(deck.url, origin).href, { as: 'arrayBuffer' }))));
    return tidy(text.map((page, i) => `Slide ${i + 1}: ${page}`).join('\n'));
  } catch { return null; }
}
// Letter-spaced headings come out of a PDF as "F I N T E C H  O F": they repeat on every slide and
// say nothing, so runs of single characters are dropped.
const unspaced = line => {
  const words = line.trim().split(' '), out = [];
  for (let i = 0; i < words.length;) { let j = i; while (j < words.length && words[j].length <= 2) j++; const run = words.slice(i, j), single = run.filter(w => w.length === 1).length; if (run.length >= 5 && single >= run.length * .7) i = j; else { out.push(...words.slice(i, j + 1)); i = j + 1; } }
  return out.length > 1 && out.every(w => w.length === 1) ? '' : out.join(' ');
};
export const tidy = text => text.replace(/[^\S\n]+/g, ' ').split('\n').map(unspaced).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 24000) || null;

// ---- The portfolio -----------------------------------------------------------------------
// The book began with ETH and its mandate is to outperform ETH, so every return is measured in ETH,
// here as on the website. Dollars are only ever a price or a value.
// Keeps only what the club may publish. Other schools' figures are never read into a post. An answer
// without the book's value in ETH is from the website's older release, which measured in dollars.
function book(b) {
  if (!Array.isArray(b?.positions) || !(b.navEth > 0) || !Number.isFinite(b.ret)) return null;
  const { asOf, positionsAsOf, live, sheetLive, opened, invested, investedEth, nav, navEth, ethNow, ret, rank = null, schools = null, unknown = [] } = b;
  return { asOf, positionsAsOf, live, sheetLive: sheetLive !== false, opened, invested, investedEth, nav, navEth, ethNow, ret, rank, schools, unknown,
    positions: b.positions.map(({ ticker, name, id, opened: from, price, value, valueEth, costEth, weight, roi }) => ({ ticker, name, id, opened: from, price, value, valueEth, costEth, weight, roi })) };
}

// The figures the website shows right now, and the same figures worked out here when its own
// service is down: the club's sheet and CoinGecko, through the website's own code.
export async function readBook({ origin, repo }) {
  let shown = null, failed = null;
  try { shown = book(await get(`${origin}/api/book`, { as: 'json', wait: 25000, tries: 2 })); if (!shown) failed = 'the website does not send figures in ETH yet'; } catch (e) { failed = e.message; }
  if (shown?.live) return { ...shown, by: 'site', failed: null };
  let last;
  for (let i = 0; i < 2; i++) try {
    const own = createRequire(import.meta.url)(path.resolve(repo, 'api/_lib/book-source.js')), here = book(own.compute(await own.loadBook({ patience: 45000, fallback: false })));
    if (here) return { ...here, by: 'here', failed };
  } catch (e) { last = e; }
  throw new Error(`The portfolio could not be read: ${last?.message ?? failed ?? 'no answer'}.`);
}

const GECKO = 'https://api.coingecko.com/api/v3', patient = { as: 'json', tries: 3, pause: 22000 };
// Each holding's last 7 and 30 days in ETH, and the whole book's: today's holdings at today's prices
// against the same holdings at the prices of 7 or 30 days ago. CoinGecko gives these changes in
// dollars even when it is asked for ETH, so each one is divided by ETH's own.
export async function withChanges(b) {
  const ids = [...new Set(['ethereum', ...b.positions.map(p => p.id).filter(Boolean)])];
  const rows = new Map((await get(`${GECKO}/coins/markets?vs_currency=usd&ids=${ids.join(',')}&price_change_percentage=7d,30d`, patient)).map(r => [r.id, r]));
  const dollars = (id, span) => { const v = rows.get(id)?.[`price_change_percentage_${span}_in_currency`]; return typeof v === 'number' ? v / 100 : null; };
  const change = (id, span) => { const own = dollars(id, span), eth = dollars('ethereum', span); return own == null || eth == null ? null : (1 + own) / (1 + eth) - 1; };
  const positions = b.positions.map(p => ({ ...p, week: change(p.id, '7d'), month: change(p.id, '30d') }));
  const whole = key => positions.every(p => p[key] != null) ? b.navEth / positions.reduce((sum, p) => sum + p.valueEth / (1 + p[key]), 0) - 1 : null;
  return { ...b, positions, week: whole('week'), month: whole('month') };
}
// One token's price in ETH, a point a day for 30 days.
export async function readLine(id) {
  const { prices } = await get(`${GECKO}/coins/${id}/market_chart?vs_currency=eth&days=30&interval=daily`, patient);
  return prices.map(([t, v]) => ({ t: new Date(t).toISOString().slice(0, 10), v }));
}

// Can a portfolio post point at the live page today? It has to measure in ETH, with prices from today
// or yesterday and a return on the same side of zero as the one we are about to print.
export function pageProblem({ book: b, page, date }) {
  const signs = r => (Math.abs(r) < 0.0005 ? 0 : Math.sign(r));
  if (b.by === 'site') return daysFrom(today(new Date(b.asOf)), date) > 1 ? `The live Portfolio page still shows prices from ${longDate(today(new Date(b.asOf)))}.` : null;
  if (!page?.date) return 'The live Portfolio page could not be read, so nobody can check these figures against it.';
  if (!page.inEth) return `The live Portfolio page still gives its return in dollars (${page.ret ?? 'no figure'}, from ${longDate(page.date)}). These figures are in ETH, so a reader who follows the link would see different numbers.`;
  const old = daysFrom(page.date, date) > 1, ret = page.ret ? Number(page.ret.replace('−', '-').replace(/[%+,]/g, '')) / 100 : null;
  if (old || (ret != null && signs(ret) !== signs(b.ret))) return `The live Portfolio page shows ${page.ret ?? 'a return'} from ${longDate(page.date)}, not today’s figures. A reader who follows the link would see different numbers.`;
  return null;
}
