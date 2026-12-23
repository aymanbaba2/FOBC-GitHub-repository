// Turns facts into the exact data the graphics print (the shapes in v5/CONTRACT.md), and into
// `more`: extra facts the writer may use that are not on the graphic.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { BENCHMARK } from './calendar.mjs';
import { Cap, DISCLAIMER, asOf, day, eth, ethEach, ethStart, figure, listOf, monthYear, pct, price, share, usd, word } from './format.mjs';

const at = page => `bcfintech.org/${page}`;
const HALLS = ['Campion', 'Carney', 'Cushing', 'Devlin', 'Fulton', 'Gasson', 'Higgins', 'Lyons', 'Maloney', 'McGuinn', 'Stokes'];
const place = room => { if (!room) return null; const hall = HALLS.find(h => room.startsWith(`${h} `)); return { room, building: hall ? `${hall} Hall` : null, text: room }; };
const investing = e => /not investment advice/i.test(e.note ?? '') || /\b(portfolio|invest|pitch)/i.test(`${e.title} ${e.role ?? ''}`);
const row = p => ({ ticker: p.ticker, name: p.name, ...(p.ticker === BENCHMARK ? { benchmark: true } : {}), weight: figure(p.weight, share), price: figure(p.price, price), cost: figure(p.costEth, eth), worth: figure(p.valueEth, eth), week: figure(p.week, pct), month: figure(p.month, pct), sinceEntry: figure(p.roi, pct), opened: monthYear(p.opened) });
const whole = b => ({ since: figure(b.ret, pct, { label: b.opened ? `since ${monthYear(b.opened)}` : 'since we began' }), week: figure(b.week, pct), count: b.positions.length });

// How many positions did better and worse than ETH, since we bought them and this week, counted
// here so nobody has to. One that prints as 0.0% is neither, and ETH itself always is.
export function counts(b) {
  const n = test => b.positions.filter(test).length, up = v => v >= 0.0005, down = v => v <= -0.0005, c = { positions: b.positions.length, belowCost: n(p => down(p.roi)), aboveCost: n(p => up(p.roi)) };
  if (b.positions.every(p => p.week != null)) Object.assign(c, { aheadThisWeek: n(p => up(p.week)), behindThisWeek: n(p => down(p.week)) });
  return c;
}
const SAY = { belowCost: ['is worth less ETH than we paid for it', 'are worth less ETH than we paid for them'], aboveCost: ['is worth more ETH than we paid for it', 'are worth more ETH than we paid for them'], aheadThisWeek: ['did better than ETH in the past 7 days'], behindThisWeek: ['did worse than ETH in the past 7 days'] };
const say = b => {
  const c = counts(b), lines = Object.entries(SAY).filter(([k]) => c[k] != null).map(([k, [one, many = one]]) => [k, `${c[k] ? word(c[k]) : 'none'} of our ${word(c.positions)} positions ${c[k] === 1 ? one : many}`]);
  return { ...Object.fromEntries(lines), ...(b.positions.some(p => p.ticker === BENCHMARK) ? { neither: 'ETH itself is one of the positions. It is what the others are measured in, so it is always at 0.0% and counts as neither.' } : {}) };
};

// ---- Meetings ----------------------------------------------------------------------------
// "Speaker conversation · Kevin Johnson, VP of Sales at Coinbase" on the Events page.
function roleOf(e) {
  const [first, ...rest] = (e.role ?? '').split(' · '), kind = Cap(first.replace(/^FOBC /i, '').replace(/ conversation$/i, '')) || null;
  if (!/speaker|fireside|talk/i.test(first) || !rest[0]?.includes(',')) return { kind, speaker: null };
  const [, name, note, role] = rest[0].match(/^([^,(]+?)\s*(?:\(([^)]+)\))?,\s*(.+)$/) ?? [];
  return { kind, speaker: name ? { name, role, org: null, note: note ?? null, photo: null } : null };
}
// The first sentence that is about the meeting itself, short enough for a graphic.
export function firstLine(about, max = 130) {
  const sentences = about.join(' ').match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map(s => s.trim()) ?? [], fits = sentences.filter(s => s.length <= max && !/^(open to|rsvp|join us|doors)/i.test(s));
  return fits[0] ?? null;
}
const openTo = about => about.join(' ').match(/\bOpen to ([^.]+)\./)?.[0].slice(0, -1) ?? 'Open to every BC student';
const meeting = e => ({ kind: roleOf(e).kind, title: e.title, accent: null, date: day(e.date), time: e.time, place: e.online && !e.room ? { room: null, building: null, text: 'Online' } : place(e.room), line: firstLine(e.about), speaker: roleOf(e).speaker, open: openTo(e.about), cta: { text: 'RSVP', url: at('events') } });
const page = e => ({ eventsPage: { line: e.role, about: e.about.join(' '), note: e.note || null, registration: e.rsvp } });

const event = ({ item }) => ({ data: { type: 'event', series: 'Upcoming event', ...meeting(item.event) }, more: page(item.event), investing: investing(item.event) });
const reminder = ({ item }) => ({ data: { type: 'reminder', series: Cap(item.when), when: item.when, ...meeting(item.event) }, more: page(item.event), investing: investing(item.event) });
const slot = e => ({ date: day(e.date), time: e.time, place: place(e.room) });
const change = ({ item }) => {
  const off = item.kind === 'canceled', e = item.event ?? item.was;
  return { data: { type: 'change', series: 'Schedule change', kind: item.kind, title: item.was.title ?? e.title, was: { ...slot(item.was), ...(item.kind === 'moved' ? { place: item.was.room === e.room ? null : place(item.was.room) } : {}) }, now: off ? null : slot(e), line: off && typeof e.cancelled === 'string' ? e.cancelled : null, cta: { text: off ? 'Events' : 'RSVP', url: at('events') } }, more: page(e), investing: investing(item.was) || investing(e) };
};
const recap = ({ item, facts, photos }) => {
  const m = item.material, list = (m.about ?? '').replace(/^[^:]*:\s*/, '').replace(/\.$/, '').split(/,\s*(?:and\s+)?|\s+and\s+(?=how|what|the\s)/).map(s => Cap(s.trim())).filter(s => s && s.length <= 70), file = photos && ['jpg', 'jpeg', 'png', 'webp'].map(x => path.join(photos, `${m.date}.${x}`)).find(existsSync);
  const next = (facts.events ?? []).find(e => e.date >= item.due && !e.cancelled && e.room && e.time);
  const deck = m.files.find(f => /slides/i.test(f.label));
  return { data: { type: 'recap', series: 'What we covered', kind: m.kind && !/dormdao/i.test(m.kind) ? m.kind : 'Meeting', title: m.title, date: day(m.date), takeaways: list.slice(0, 3), photo: file ?? null, materials: deck ? { text: 'Slides', url: at('events') } : null, next: next ? { title: next.title, date: day(next.date), text: `${day(next.date).short}, ${next.time.start}, ${next.room}` } : null },
    more: { summaryOnTheEventsPage: m.about, slides: item.slides ?? null }, investing: investing({ title: m.title, role: `${m.kind} ${m.about}` }) };
};

// ---- The portfolio -----------------------------------------------------------------------
const portfolio = ({ facts: { book: b } }) => ({
  data: { type: 'portfolio', series: 'The book', asOf: asOf(b.asOf), nav: figure(b.navEth, eth, { usd: figure(b.nav, usd) }), start: figure(b.investedEth, ethStart, { usd: figure(b.invested, usd), label: monthYear(b.opened) }),
    since: whole(b).since, week: figure(b.week, pct, { label: 'past 7 days' }), month: figure(b.month, pct, { label: 'past 30 days' }),
    rank: b.rank ? { value: b.rank, of: b.schools, text: `#${b.rank} of ${b.schools}`, show: true, label: 'DormDAO schools, by return in ETH' } : null,
    count: b.positions.length, positions: b.positions.map(row), url: at('portfolio'), disclaimer: DISCLAIMER },
  more: { counts: say(b), largest: `${b.positions[0].ticker}, at ${share(b.positions[0].weight)} of the portfolio` }, counts: counts(b), investing: true });
const movers = ({ facts: { book: b } }) => ({
  data: { type: 'movers', series: 'Week in the book', asOf: asOf(b.asOf), period: { text: '7 days', label: 'past 7 days' }, book: { week: figure(b.week, pct), since: whole(b).since }, positions: b.positions.filter(p => p.week != null).sort((x, y) => y.week - x.week).map(row), url: at('portfolio'), disclaimer: DISCLAIMER },
  more: { counts: say(b) }, counts: counts(b), investing: true });
const asset = ({ item, facts: { book: b, lines }, library }) => {
  const p = b.positions.find(x => x.ticker === item.ref), now = p.price / b.ethNow, read = lines?.[item.ref] ?? null;
  // The line's last point is "now", read a moment after the price: make it the price we print, or a
  // price at its peak would stand above its own 30-day high.
  const line = read?.length ? [...read.slice(0, -1), { ...read.at(-1), v: now }] : null, all = line?.map(x => x.v);
  return { data: { type: 'asset', series: 'One position', asOf: asOf(b.asOf), ticker: p.ticker, name: p.name, weight: figure(p.weight, share), price: figure(p.price, price, { eth: figure(now, ethEach) }), cost: figure(p.costEth, eth), worth: figure(p.valueEth, eth), week: figure(p.week, pct), month: figure(p.month, pct), sinceEntry: figure(p.roi, pct, { label: 'since our entry' }), opened: monthYear(p.opened),
    what: library.holdings[p.ticker]?.what ?? null, span: all ? { days: 30, low: figure(Math.min(...all), ethEach), high: figure(Math.max(...all), ethEach) } : null, line, book: whole(b), url: at('portfolio'), disclaimer: DISCLAIMER },
    more: { rankByWeight: `${ordinal(b.positions.indexOf(p) + 1)} largest of ${word(b.positions.length)} positions` }, counts: counts(b), investing: true };
};
// Why today's figures can't carry this post, or null. A return is never estimated.
export const lacking = (item, b) => {
  if (item.series === 'week-in-the-book' && b.week == null) return { why: 'CoinGecko did not give the past week for every holding, so there is no return to report.', clears: 'Check again in a few minutes.' };
  if (item.series === 'one-position' && !item.ref) return { why: 'Every holding has a vote open.', clears: 'Untick one under Settings once its result is public.' };
  if (item.series === 'one-position' && b.positions.find(p => p.ticker === item.ref).roi == null) return { why: `The club’s sheet gives no cost in ETH for ${item.ref}, so there is no return to report.`, clears: 'Fill in “Cost Basis (ETH)” on the DormDAO sheet, then check again.' };
  return null;
};
const ordinal = n => ['', 'the', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'][n] ?? `${n}th`;

// ---- The club ----------------------------------------------------------------------------
const explainer = ({ item, library }) => {
  const x = library.explainers.find(e => e.id === item.ref);
  return { data: { type: 'explainer', series: 'How it works', title: x.title, line: x.line, steps: x.steps.map(([title, text], i) => ({ n: i + 1, title, text })), url: x.url, disclaimer: x.investing ? DISCLAIMER : null }, more: {}, investing: x.investing };
};
const people = ({ item, facts, photoOf }) => {
  const o = facts.officers.find(x => x.name === item.ref), first = o.bio.match(/^\S+ ([^.]+\.)/)?.[1];
  return { data: { type: 'people', series: 'Who runs this', name: o.name, role: o.role, line: first ? Cap(first) : null, photo: photoOf(o.photo), url: at('team') }, more: { bioOnTheTeamPage: o.bio }, investing: false };
};
const recruit = ({ item, facts }) => ({
  data: { type: 'recruit', series: 'Join', title: 'Learn markets by working in them', line: 'Workshops, speakers, research, and a member-voted educational portfolio.', points: ['Open to full-time BC undergraduates', 'No background required', 'Every event is open'], seats: facts.seats ?? [], cta: { text: 'Join the roster', url: at('join') }, disclaimer: DISCLAIMER },
  more: { deadline: item.deadline ? `${item.deadline.name}: ${day(item.deadline.date).long}` : null, openSeats: listOf(facts.seats ?? []) || null }, investing: true });
const notice = ({ item, library }) => { const n = item.notice ?? library.notices[item.ref]; return { data: { type: 'notice', series: 'From the club', title: n.title, line: n.line ?? null, cta: n.cta ?? null }, more: {}, investing: /portfolio|invest/i.test(`${n.title} ${n.line}`) }; };

const MAKE = { 'upcoming-event': event, tonight: reminder, 'schedule-change': change, 'what-we-covered': recap, 'the-book': portfolio, 'one-position': asset, 'week-in-the-book': movers, 'how-it-works': explainer, 'who-runs-this': people, join: recruit, 'from-the-club': notice };
export const build = (item, context) => {
  const made = MAKE[item.series]({ item, ...context });
  if (made.investing && !made.data.disclaimer) made.data.disclaimer = DISCLAIMER; // a Story shows no caption, so the graphic has to say it
  return { counts: null, ...made };
};
