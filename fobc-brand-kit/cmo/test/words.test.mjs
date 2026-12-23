import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, counts, firstLine, lacking } from '../lib/build.mjs';
import { broken, checkWords, numbersIn, xLength } from '../lib/check.mjs';
import { plainWords } from '../lib/fallback.mjs';
import { DISCLAIMER, asOf, day, eth, ethEach, ethStart, pct, price } from '../lib/format.mjs';
import { write } from '../lib/writer.mjs';
import { book, examples, fixture, library, meeting, officers, policy } from './world.mjs';

const line = Array.from({ length: 31 }, (_, i) => ({ t: '2026-12-01', v: 5 + i / 10 })); // in ETH; HYPE is at 6
const facts = { book: book(), officers, seats: ['Head of Education'], events: [meeting('next', '2027-02-01')], lines: { HYPE: line, GRASS: line } };
const context = { facts, library, photos: null, photoOf: () => null };
const material = { title: 'Pitch Review: Bring Your Team’s Idea', date: '2027-01-25', kind: 'DormDAO', about: 'How pitch teams brought their ideas: the five parts of a pitch, the questions to have answers for, and the practice-pitch format.', files: [{ label: 'View slides', url: '/a.pdf', format: 'PDF' }] };
const items = {
  event: { series: 'upcoming-event', event: meeting('a', '2027-01-25', { role: 'Speaker conversation · Alec Harris (BC ’04), CEO at havenX' }) }, reminder: { series: 'tonight', when: 'tonight', event: meeting('a', '2027-01-25') },
  change: { series: 'schedule-change', kind: 'moved', was: meeting('a', '2027-01-25'), event: meeting('a', '2027-01-26', { room: 'Fulton 115' }) }, recap: { series: 'what-we-covered', due: '2027-01-26', material },
  portfolio: { series: 'the-book' }, movers: { series: 'week-in-the-book' }, asset: { series: 'one-position', ref: 'HYPE' }, explainer: { series: 'how-it-works', ref: 'membership' },
  people: { series: 'who-runs-this', ref: 'Jack Houck' }, recruit: { series: 'join' }, notice: { series: 'from-the-club', ref: 'see-you-in-january' },
};
const make = (type, extra = {}) => { const item = { ...items[type], ...extra }; return { series: item.series, seriesName: item.series, formats: ['feed', 'x'], reason: 'A test.', ...build(item, context) }; };
const errors = (post, words) => broken(checkWords(post, words, policy)).map(p => `${p.where}: ${p.message}`);

test('figures and dates print the club’s way', () => {
  assert.deepEqual([pct(-0.195699), pct(3.408812), pct(0.0001), price(67.8), price(1512.32), price(0.307319), price(0.0000123)], ['−19.6%', '+340.9%', '0.0%', '$67.80', '$1,512.32', '$0.3073', '$0.0000123']);
  assert.deepEqual([eth(55.254001), eth(8), ethStart(40), ethStart(42.5), ethEach(0.0448318), ethEach(0.04), ethEach(0.00020321)], ['55.25 ETH', '8.00 ETH', '40 ETH', '42.5 ETH', '0.0448 ETH', '0.0400 ETH', '0.000203 ETH']);
  assert.deepEqual(day('2026-12-07'), fixture('reminder').date); assert.deepEqual({ ...asOf('2026-12-23T12:55:00-05:00'), iso: null }, { ...fixture('portfolio').asOf, iso: null });
});

test('each kind of post has the shape the templates were designed for', () => {
  for (const type of Object.keys(items)) {
    const keys = o => Object.keys(o).filter(k => k !== 'disclaimer').sort(), got = make(type).data, want = fixture(type); assert.deepEqual(keys(got), keys(want), type);
    for (const k of keys(want)) if (want[k] && got[k] && typeof want[k] === 'object' && !Array.isArray(want[k])) assert.deepEqual(Object.keys(got[k]).sort(), Object.keys(want[k]).sort(), `${type}.${k}`);
    if (want.positions) for (const ticker of ['HYPE', 'ETH']) assert.deepEqual(...[got, want].map(d => Object.keys(d.positions.find(p => p.ticker === ticker)).sort()), `${type} ${ticker}`);
  }
});

test('what is missing is left out, and what may not be shown is not there', () => {
  facts.book = book({ rank: null, schools: null, week: null }); const p = make('portfolio').data; facts.book = book();
  assert.equal(p.rank, null); assert.equal(p.week, null);
  assert.deepEqual(make('event').data.speaker, { name: 'Alec Harris', role: 'CEO at havenX', org: null, note: 'BC ’04', photo: null }); assert.equal(make('reminder').data.speaker, null);
  assert.equal(make('event', { event: meeting('a', '2027-01-25', { room: null }) }).data.place, null);
  assert.equal(make('change', { kind: 'canceled', event: meeting('a', '2027-01-25', { cancelled: 'The speaker is ill.' }) }).data.now, null);
  assert.deepEqual(counts(book()), { positions: 3, belowCost: 1, aboveCost: 1, aheadThisWeek: 1, behindThisWeek: 0 }, 'ETH is neither, and so is 0.0%');
  assert.deepEqual(make('movers').more.counts, { belowCost: 'one of our three positions is worth less ETH than we paid for it', aboveCost: 'one of our three positions is worth more ETH than we paid for it', aheadThisWeek: 'one of our three positions did better than ETH in the past 7 days', behindThisWeek: 'none of our three positions did worse than ETH in the past 7 days', neither: 'ETH itself is one of the positions. It is what the others are measured in, so it is always at 0.0% and counts as neither.' });
  assert.equal(firstLine(['Open to all. We’ll talk through the markets before finals. Bring a friend.']), 'We’ll talk through the markets before finals.');
});

test('a post about investing carries the disclaimer on its graphic, and one that isn’t does not', () => {
  assert.equal(make('event', { event: meeting('a', '2027-01-25', { title: 'Your Chance to Invest $100K+: Pitch Teams' }) }).data.disclaimer, DISCLAIMER);
  assert.equal(make('recruit').data.disclaimer, DISCLAIMER); assert.equal(make('event').data.disclaimer, undefined);
});

test('returns are in ETH and dollars are only values', () => {
  const { nav, start, since, positions } = make('portfolio').data; assert.deepEqual([start.text, start.usd.text, nav.text, nav.usd.text, since.text], ['12.44 ETH', '$140', '10.00 ETH', '$100', '−19.6%']);
  assert.deepEqual(positions.map(p => [p.ticker, p.cost.text, p.worth.text, p.sinceEntry.text, !!p.benchmark]), [['HYPE', '1.36 ETH', '6.00 ETH', '+340.0%', false], ['ETH', '2.50 ETH', '2.50 ETH', '0.0%', true], ['GRASS', '15.00 ETH', '1.50 ETH', '−90.0%', false]]);
  const old = facts.book; facts.book = book({ week: null, positions: old.positions.map(p => (p.ticker === 'GRASS' ? { ...p, costEth: null, roi: null } : p)) });
  assert.deepEqual([lacking(items.movers, facts.book), lacking({ ...items.asset, ref: 'GRASS' }, facts.book), lacking(items.asset, facts.book), lacking({ ...items.asset, ref: null }, facts.book), lacking(items.portfolio, facts.book)].map(x => x?.why.match(/past week|cost in ETH for GRASS|vote open/)?.[0] ?? null), ['past week', 'cost in ETH for GRASS', null, 'vote open', null], 'a return nobody has is not made up');
  const row = make('portfolio').data.positions.find(p => p.ticker === 'GRASS'); assert.deepEqual([row.cost, row.sinceEntry], [null, null]); facts.book = old;
});

test('a price at its peak is its own 30-day high', () => {
  const now = facts.book.positions[0].price / facts.book.ethNow, low = now / 2, lines = { HYPE: [{ t: '2027-01-01', v: low }, { t: '2027-01-02', v: now * .99 }, { t: '2027-01-03', v: now * .999 }] }, { data } = build({ series: 'one-position', ref: 'HYPE' }, { facts: { ...facts, lines }, library });
  assert.deepEqual([data.price.text, data.price.eth.text], ['$60.00', '6.00 ETH']); assert.equal(data.span.high.text, data.price.eth.text); assert.equal(data.span.low.value, low); assert.equal(data.line.at(-1).v, now); assert.equal(data.line.length, 3);
  const none = build({ series: 'one-position', ref: 'HYPE' }, { facts: { ...facts, lines: {} }, library }).data; assert.deepEqual([none.span, none.line], [null, null]);
});

test('the plain wording passes every check, for every kind of post', () => {
  for (const type of Object.keys(items)) { const post = make(type); assert.deepEqual(errors(post, plainWords(post)), [], type); }
  for (const extra of [{ kind: 'canceled', event: meeting('a', '2027-01-25', { cancelled: 'The speaker is ill.' }) }, { kind: 'new room', event: meeting('a', '2027-01-25', { room: 'Fulton 115' }) }, { kind: 'new time', event: meeting('a', '2027-01-25', { time: { start: '6:00 PM', end: '7:00 PM', text: '6:00–7:00 PM ET' } }) }]) { const post = make('change', extra); assert.deepEqual(errors(post, plainWords(post)), [], extra.kind); }
  for (const e of library.explainers) { const post = make('explainer', { ref: e.id }); assert.deepEqual(errors(post, plainWords(post)), [], e.id); }
  const loss = make('asset', { ref: 'GRASS' }); assert.deepEqual(errors(loss, plainWords(loss)), []);
});

test('the CMO’s own examples pass', () => {
  // What those posts knew beyond the graphic: the pages that use a person's pronoun.
  const more = { 'event-speaker': { eventsPage: { about: 'Stay after to meet him.' } }, people: { bioOnTheTeamPage: 'He serves on the executive board.' } }, eight = { positions: 8, belowCost: 5, aboveCost: 2, aheadThisWeek: 1, behindThisWeek: 6 };
  for (const e of examples) { const data = fixture(e.fixture), money = ['portfolio', 'asset', 'movers'].includes(data.type); assert.deepEqual(errors({ data, more: more[e.fixture] ?? (data.type === 'recap' ? { slides: '' } : {}), counts: money ? eight : null, investing: e.instagram.caption.includes(DISCLAIMER) }, { caption: e.instagram.caption, alt: e.instagram.alt, x: e.x.text }), [], e.fixture); }
});

test('each way a post can go wrong is caught', () => {
  const base = make('portfolio'), good = plainWords(base), swap = (from, to, where = 'caption') => { assert.ok(good[where].includes(from), from); return errors(base, { ...good, [where]: good[where].replace(from, to) }).join(' | '); };
  const cases = [
    [swap('−19.6%', '−19.7%'), /not in the facts/], [swap('−19.6%', '19.6%'), /sign included/], [swap('−19.6%', '-19.6%'), /hyphen/], [swap('−19.6% in ETH', '−19.6%'), /say that the return is “in ETH”/], [swap('−19.6% in ETH', '−19.6% in dollars'), /only what something is worth/],
    [swap(', or $100', ''), /together or not at all/], [swap('It is now', 'A dollar loss, and it is now'), /only what something is worth/], [swap('One of our three positions is worth less', 'Two of our three positions are worth less'), /does not match the portfolio/], [swap('and one is worth more', 'and two are worth more'), /not one of the counts/], [swap(DISCLAIMER, 'Not investment advice.'), /last line/], [swap('Our mandate', 'We should buy more. Our mandate'), /view on the asset/],
    [swap('Our mandate', 'It fell 41.8% because demand dried up. Our mandate'), /reason for a return/], [swap('Our mandate', 'Stanford did worse. Our mandate'), /another school/], [swap('Our mandate', 'Big news! Our mandate'), /exclamation/],
    [swap('Our mandate', 'A long climb — our mandate'), /em dashes/], [swap('Our mandate', '🚀 Our mandate'), /emoji/i], [swap('Our mandate', '$HYPE leads. Our mandate'), /dollar sign/], [swap('Our mandate', 'Ask @fintech. Our mandate'), /handles/],
    [swap('Our mandate', 'See [link]. Our mandate'), /placeholder/], [swap('bcfintech.org/portfolio', 'example.com/portfolio'), /not one of the club/], [swap(' (link in bio)', ''), /link in bio/], [swap(DISCLAIMER, `#Fintech\n${DISCLAIMER}`), /no hashtags/],
    [swap('Since October 2024, our educational portfolio has returned −19.6% in ETH.', 'Past 7 days: +11.6% in ETH.'), /first line/], [swap(' Past 30 days: −4.3% in ETH.', ''), /together/], [swap('Past 30 days: −4.3% in ETH.', 'Past 30 days: −4.3%.'), /same sentence as −4\.3%/], [swap('Our mandate', 'We beat the market. Our mandate'), /words to avoid/],
    [swap('As of ', `${'very '.repeat(40)}`, 'x'), /X allows 280/], [errors(base, { ...good, alt: '' }).join(), /alt: It is empty/],
  ];
  cases.push([swap('Our mandate', 'See lmstudio.ai/download. Our mandate'), /not one of the club/]);
  for (const [i, [found, expected]] of cases.entries()) assert.match(found, expected, `case ${i + 1}`);
  const talk = make('event'), words = plainWords(talk);
  const she = { ...words, caption: words.caption.replace('RSVP', 'She’ll take questions. RSVP') }; assert.match(errors(talk, she).join(), /“She” is a guess/); assert.deepEqual(errors({ ...talk, more: { ...talk.more, about: 'She has run payments since 2019.' } }, she), [], 'fine when our own page says so');
  const recap = make('recap'), told = { ...plainWords(recap) }; told.caption = told.caption.replace('Slides', 'Install it from lmstudio.ai/download.\n\nSlides'); assert.match(errors(recap, told).join(), /not one of the club/); assert.deepEqual(errors({ ...recap, more: { ...recap.more, slides: 'Get it at https://lmstudio.ai/download now' } }, told), [], 'a recap may repeat a link from its slides');
  assert.match(errors(talk, { ...words, caption: words.caption.replace('Devlin 026', 'Devlin 008') }).join(), /The room is missing/); assert.match(errors(talk, { ...words, caption: words.caption.replaceAll('January 25', 'January 26') }).join(), /date is missing|not in the facts/);
  assert.match(errors(talk, { ...words, caption: words.caption.replace('#Fintech', '') }).join(), /Add #Fintech/); assert.match(errors(talk, { ...words, line: `${'A long line '.repeat(20)}.` }).join(), /too long/);
});

test('counts in words are checked, whichever way and whichever period they are about', () => {
  const { more } = make('movers'), c = { positions: 8, belowCost: 5, aboveCost: 2, aheadThisWeek: 1, behindThisWeek: 6 }, says = (type, text) => checkWords({ data: make(type).data, more, counts: c, investing: true }, { caption: text, x: '', alt: '' }, policy).filter(p => /portfolio \(|not one of/.test(p.message)).length;
  for (const right of ['Five of our eight positions are worth less ETH than we paid for them, and two are worth more.', 'Two of our eight positions have beaten ETH since we bought them.', 'One of our eight positions did better than ETH in the past 7 days, and six did worse.', 'Over the week, six of our eight positions did worse than ETH.']) assert.equal(says('portfolio', right), 0, right);
  for (const wrong of ['Two of our eight positions are worth less ETH than we paid for them.', 'Six of our eight positions have fallen behind ETH since we bought them.', 'Two of our eight positions did better than ETH in the past 7 days.', 'Five of our seven positions are worth less.', 'One did better than ETH, and four did worse.']) assert.ok(says('portfolio', wrong) > 0, wrong);
  assert.equal(says('movers', 'One of our eight positions did better than ETH, and six did worse.'), 0); assert.equal(says('movers', 'Two of our eight positions did better than ETH.'), 1); assert.equal(says('movers', 'Two of our eight positions are worth more ETH than we paid for them.'), 0);
});

test('X counts links as 23 and the minus as 2', () => {
  assert.equal(xLength('See bcfintech.org/portfolio'), 27); assert.equal(xLength('−19.6%'), 7); assert.equal(xLength('5:30–6:30 PM, “quoted” isn’t'), 28); assert.equal(xLength('https://www.bcfintech.org/events.'), 24);
  assert.deepEqual(numbersIn('1. From $83,562 to +340.9%, 5:30–6:30 PM, P2P, #1 of 17. See bcfintech.org/a1'), ['$83,562', '+340.9%', '5', '30', '6', '30', '1', '17.'.slice(0, 2)]);
});

test('Claude’s text is used when it passes, repaired once when it doesn’t, and replaced piece by piece if it still fails', async () => {
  const post = make('event'), good = { ...plainWords(post), line: 'What the markets did this month, and what we did about it.', takeaways: null, why: 'Because.', doubts: [] }, options = { policy, examples, recent: [], note: null, date: '2027-01-19', system: '', claude: {} };
  const talk = (...answers) => { const asked = []; const f = async prompt => { asked.push(prompt); const a = answers.shift(); if (a instanceof Error) throw a; return { words: a, cost: 0.1 }; }; f.asked = asked; return f; };
  let t = talk(good), out = await write(post, { ...options, talk: t }); assert.deepEqual([out.by, out.replaced.length, t.asked.length, out.line], ['claude', 0, 1, good.line]);
  assert.match(t.asked[0], /<facts>/); assert.doesNotMatch(t.asked[0], /"value"|"iso"/, 'raw values are not shown to the model');
  t = talk({ ...good, x: `${good.x}!` }, good); out = await write(post, { ...options, talk: t }); assert.equal(out.replaced.length, 0); assert.match(t.asked[1], /No exclamation points/);
  t = talk({ ...good, x: 'Come!' }, { ...good, x: 'Come!' }); out = await write(post, { ...options, talk: t }); assert.equal(out.x, plainWords(post).x); assert.equal(out.caption, good.caption); assert.deepEqual(out.replaced.map(r => r.where), ['x']);
  t = talk(new Error('Claude Code is not signed in.')); out = await write(post, { ...options, talk: t }); assert.equal(out.by, 'plain'); assert.match(out.trouble, /not signed in/); assert.deepEqual(errors(post, out), []);
});
