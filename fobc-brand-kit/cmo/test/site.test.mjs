import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { pageProblem, parseEvents, parseMaterials, parsePortfolioPage, parseTeam, plain, readBook, readLine, readSite, shownOn, tidy, withChanges } from '../lib/facts.mjs';
import { KIT, book } from './world.mjs';

const builder = path.resolve(KIT, '../scripts/lib/events.mjs'), site = { origin: 'https://www.bcfintech.org', email: 'a@b.c', ogImage: '/og.png', meetings: { timezone: 'America/New_York', pending: { title: 'New times soon.', text: 'Speakers return.' } } };
test('reads the event cards the website’s own builder makes', { skip: !existsSync(builder) && 'the website is not next to the kit' }, async () => {
  const { prepareAll, upcomingHtml, eventLd } = await import(pathToFileURL(builder).href);
  const upcoming = [
    { id: 'privacy', title: 'Privacy & You: “Keys”', date: '2027-02-04', start: '17:30', end: '18:30', room: 'Fulton 115', role: 'Speaker conversation · Alec Harris (BC ’04), CEO at havenX', description: ['What others can learn about you.', 'Open to every student.'], visual: { src: '/assets/events/alec.webp', alt: 'Alec Harris', width: 480, height: 600, portrait: true } },
    { id: 'brunch', title: 'Brunch', date: '2027-02-07', start: '11:30', end: '13:00', room: 'Room to be announced', role: 'Social', description: 'Food.', rsvp: 'https://luma.com/x?a=1&b=2' },
    { id: 'off', title: 'Called Off', date: '2027-02-09', start: '17:30', end: '18:30', room: 'Devlin 026', role: 'FOBC general meeting', description: 'Markets.', cancelled: 'The building is closed.', note: 'Educational portfolio. Not investment advice.' },
  ], events = prepareAll({ ...site, upcoming });
  const html = `<script type="application/ld+json">${JSON.stringify({ '@graph': events.map(e => eventLd(e, site)) })}</script>${upcomingHtml(events, site)}`, [a, b, c] = parseEvents(html);
  assert.deepEqual([a.id, a.title, a.date, a.room, a.time, a.startsAt, a.hides, a.cancelled, a.photo], ['privacy', 'Privacy & You: “Keys”', '2027-02-04', 'Fulton 115', { start: '5:30 PM', end: '6:30 PM', text: '5:30–6:30 PM ET' }, '2027-02-04T17:30:00-05:00', true, null, '/assets/events/alec.webp']);
  assert.deepEqual(a.about, ['What others can learn about you.', 'Open to every student.']);
  assert.deepEqual([b.time, b.room, b.rsvp], [{ start: '11:30 AM', end: '1:00 PM', text: '11:30 AM–1:00 PM ET' }, null, 'https://luma.com/x?a=1&b=2']);
  assert.deepEqual([c.cancelled, /Not investment advice/.test(c.note)], ['The building is closed.', false]);
  assert.deepEqual(parseEvents(upcomingHtml([], site)), [], 'between semesters the page has a notice and no meetings');
});

test('reads meeting materials, officers, open seats, and the date printed on the Portfolio page', () => {
  const [m] = parseMaterials('<li class="material-entry" id="x"><article class="material-details"><h3>LLMs on Your Mac</h3><p class="material-date"><time datetime="2026-10-05">October 5, 2026</time>&nbsp;· Getting Started with AI&nbsp;· Completed</p><p>How models work.</p><ul><li><a class="material-resource" href="https://docs.google.com/presentation/d/abc/view?a=1&amp;b=2" target="_blank"><span class="link-label">View slides</span><span class="material-format">Slides</span></a></li></ul></article></li>');
  assert.deepEqual([m.title, m.date, m.kind, m.about, m.files], ['LLMs on Your Mac', '2026-10-05', 'Getting Started with AI', 'How models work.', [{ url: 'https://docs.google.com/presentation/d/abc/view?a=1&b=2', label: 'View slides', format: 'Slides' }]]);
  const t = parseTeam('<article class="officer is-chair"><img decoding="async" src="assets/team/a.webp" srcset="b.webp 1w"><h2>Jack Houck</h2><p class="role">Director of Research</p><p class="bio">Jack studies math.</p></article><article class="officer is-open"><p class="role">Head of Marketing &amp; Community</p><h2>To be announced</h2></article>');
  assert.deepEqual(t, { officers: [{ name: 'Jack Houck', role: 'Director of Research', bio: 'Jack studies math.', photo: 'assets/team/a.webp' }], seats: ['Head of Marketing & Community'] });
  assert.deepEqual(parsePortfolioPage('<dd><small data-book="return">+12.5%</small></dd><span data-book="asof">Prices as of October 15, 2026</span>'), { date: '2026-10-15', ret: '+12.5%', inEth: false });
  assert.deepEqual(parsePortfolioPage('<b data-book="nav">55.54</b><b data-book="nav-usd">$84,135</b><b class="up" data-book="return">+38.9%</b><span data-book="asof">Prices as of December 23, 2026</span>'), { date: '2026-12-23', ret: '+38.9%', inEth: true });
  assert.equal(plain('It&rsquo;s <b>5&#8211;6</b> &amp; more .'), 'It’s 5–6 & more.');
});

test('a portfolio post waits until the live page agrees with it', () => {
  const date = '2027-01-14', check = (b, page) => pageProblem({ book: book(b), page, date });
  assert.equal(check({ by: 'site', asOf: '2027-01-14T13:00:00Z' }), null); assert.equal(check({ by: 'site', asOf: '2027-01-13T13:00:00Z' }), null); assert.match(check({ by: 'site', asOf: '2027-01-10T13:00:00Z' }), /still shows prices from January 10/);
  assert.equal(check({ by: 'here' }, { date, ret: '−19.1%', inEth: true }), null); assert.match(check({ by: 'here' }, { date: '2026-12-23', ret: '−38.9%', inEth: true }), /shows −38\.9% from December 23/); assert.match(check({ by: 'here' }, { date, ret: '+0.4%', inEth: true }), /shows/);
  assert.match(check({ by: 'here' }, { date, ret: '−19.1%', inEth: false }), /in dollars \(−19\.1%, from January 14, 2027\)/, 'today’s date and the same sign are not enough'); assert.match(check({ by: 'here' }, null), /could not be read/);
});

// CoinGecko and the club's website, answered from here.
const answering = async (answers, body) => { const real = globalThis.fetch, asked = []; globalThis.fetch = async url => { asked.push(String(url)); const hit = Object.entries(answers).find(([part]) => String(url).includes(part)); if (!hit) throw new Error('not in this test'); return Response.json(hit[1]); }; try { return await body(asked); } finally { globalThis.fetch = real; } };
test('the last 7 and 30 days are in ETH, though CoinGecko answers in dollars', async () => {
  const row = (id, week, month) => ({ id, price_change_percentage_7d_in_currency: week, price_change_percentage_30d_in_currency: month }), rows = [row('hyperliquid', 9.5, 3), row('ethereum', 15.3, -14), row('grass', 12.2, null)], tidied = v => (v == null ? null : +v.toFixed(4)), read = b => b.positions.map(p => [p.ticker, tidied(p.week), tidied(p.month)]);
  await answering({ '/coins/markets': rows }, async () => { const b = await withChanges(book()); assert.deepEqual(read(b), [['HYPE', -0.0503, 0.1977], ['ETH', 0, 0], ['GRASS', -0.0269, null]]); assert.equal(tidied(b.week), tidied(10 / (6 / (1.095 / 1.153) + 2.5 + 1.5 / (1.122 / 1.153)) - 1)); assert.equal(b.month, null, 'one holding without a month leaves the book without one'); });
  await answering({ '/coins/markets': rows.filter(r => r.id !== 'ethereum') }, async asked => { const b = await withChanges(book({ positions: book().positions.filter(p => p.ticker !== 'ETH') })); assert.match(asked[0], /ids=ethereum,/, 'asked for even when we hold none'); assert.deepEqual(read(b), [['HYPE', null, null], ['GRASS', null, null]], 'never passed off as dollars'); });
  await answering({ 'vs_currency=eth': { prices: [[Date.UTC(2027, 0, 1), 0.044]] } }, async () => assert.deepEqual(await readLine('hyperliquid'), [{ t: '2027-01-01', v: 0.044 }]));
});

const source = path.resolve(KIT, '../api/_lib/book-source.js');
test('the website’s figures are used as they are, and an older release’s dollars are not', { skip: !existsSync(source) && 'the website is not next to the kit' }, async () => {
  const { compute } = createRequire(import.meta.url)(source), where = { origin: 'https://www.bcfintech.org', repo: path.resolve(KIT, '..') };
  const raw = { asOf: '2027-01-14T13:00:00Z', positionsAsOf: '2027-01-14T13:00:00Z', live: true, sheetLive: true, invested: 100000, investedEth: 40, opened: '2024-10-01', ethNow: 1500, ethChange24h: 0.01, standing: { rank: 2, schools: 17 }, positions: [{ ticker: 'ETH', name: 'Ethereum', id: 'ethereum', tokens: 10, costEth: 10, entry: 2600, price: 1500 }, { ticker: 'HYPE', name: 'Hyperliquid', id: 'hyperliquid', tokens: 1000, costEth: 10, entry: 15, price: 60 }] };
  const b = await answering({ '/api/book': { ...compute(raw), others: ['Some other school'] } }, () => readBook(where)); assert.deepEqual([b.by, b.navEth, b.ret, b.rank, b.positions[0].ticker, b.positions[0].roi, b.others], ['site', 50, 0.25, 2, 'HYPE', 3, undefined]);
  const { investedEth, ...before } = raw; await answering({ '/api/book': before }, () => assert.rejects(readBook(where), /could not be read/));
});

test('the Portfolio page is as current as its live prices, or as the date printed on it', async () => {
  const real = globalThis.fetch, html = '<b data-book="nav-usd">$83,440</b><span data-book="asof">Prices as of December 23, 2026</span>', read = async prices => { globalThis.fetch = async url => (String(url).endsWith('/api/book') ? prices() : new Response(html)); try { return (await readSite('https://x.test')).page; } finally { globalThis.fetch = real; } };
  const answers = more => () => Response.json({ ...book(), asOf: '2027-03-04T17:00:00Z', ...more });
  assert.deepEqual([shownOn(await read(answers())), shownOn(await read(answers({ live: false }))), shownOn(await read(() => new Response('', { status: 503 }))), shownOn(null)], ['2027-03-04', '2026-12-23', '2026-12-23', null]);
});

test('slides: letter-spaced headings go, sentences and short words stay', () => {
  assert.equal(tidy('Slide 1: FOBC\nF I N T E C H O F B O S T O N C O L L E G E\nBring your idea.\nI I .\n5 : 3 0 – 5 : 4 0 Find your team Sit with your pitch team.\n0 2 / 1 0E D U C A T I O N A L . N O T A D V I C E .\nIt is up to us if we do it or not.\n$100 in, $97 out'), 'Slide 1: FOBC\n\nBring your idea.\n\nFind your team Sit with your pitch team.\n\nIt is up to us if we do it or not.\n$100 in, $97 out');
  assert.equal(tidy('   \n '), null);
});
