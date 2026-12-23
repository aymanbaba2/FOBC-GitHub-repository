import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { announceOn, changes, comingUp, decide, nextTicker } from '../lib/calendar.mjs';
import { addDays, weekday } from '../lib/format.mjs';
import { HOLDINGS, KIT, meeting, plan, policy, posted, world } from './world.mjs';

const on = (date, w = world()) => decide(date, w), names = d => d.posts.map(p => `${p.series}${p.ref ? ` ${p.ref}` : ''}`);
// Live through the plan, publishing everything on the day it is due.
function live(from, to, w) {
  const log = [...w.log], days = {};
  for (let d = from; d <= to; d = addDays(d, 1)) { const r = decide(d, { ...w, log }); if (r.posts.length) days[d] = names(r); for (const p of r.posts) log.push(posted(p.series, d, p.ref, { channels: p.formats, event: p.event && { ...p.event } })); }
  return { days, log };
}

const BOOKED = [posted('the-book', '2026-12-31')]; // December's report went out

test('the first weeks match the CMO’s table', () => {
  const { days } = live('2026-12-24', '2027-01-18', world());
  assert.deepEqual(days, { '2026-12-31': ['the-book'], '2027-01-06': ['how-it-works pitch-to-position'], '2027-01-14': ['one-position DRV'] });
  for (const [date, what] of [['2026-12-24', /made by hand: this fall’s speakers/], ['2026-12-28', /made by hand: winter break/]]) { const r = on(date); assert.match(r.notes[0].text, what); assert.match(r.quiet, /Nothing else is due/); }
  for (const p of plan.byHand) assert.ok(existsSync(path.resolve(KIT, '..', p.where, 'captions.md')), `${p.where} has captions`);
  assert.match(on('2027-01-13').notes[0].text, /nobody on the board has agreed/);
  assert.deepEqual(names(on('2027-01-13', world({ settings: { agreed: ['Jack Houck'] } }))), ['who-runs-this Jack Houck']);
});

test('every fixed date of the plan goes out on that date', () => {
  const { days } = live(plan.from, plan.to, world({ settings: { agreed: ['Jack Houck', 'Ayman Baba', 'Nicholas Sarubbe', 'Daniel Connelly', 'Jack Brogan'] } }));
  for (const p of plan.dates) assert.ok(days[p.on]?.some(n => n.startsWith(p.series) && (p.series !== 'one-position' || n.endsWith(p.ref))), `${p.on} ${p.series} ${p.ref ?? ''}: ${days[p.on]}`);
  assert.ok(plan.dates.filter(p => ['the-book', 'one-position', 'week-in-the-book'].includes(p.series)).every(p => weekday(p.on) === 4), 'portfolio posts are on Thursdays');
  assert.deepEqual(Object.keys(days).filter(d => (d >= '2027-03-25' && d <= '2027-03-29') || (d >= '2027-05-07' && d <= '2027-05-18')), [], 'Easter and finals are quiet');
  assert.ok(Object.keys(days).every(d => ![0, 6].includes(weekday(d))), 'nothing on a weekend');
});

test('no week goes over the plan’s limits', () => {
  const meetings = ['2027-01-25', '2027-02-01', '2027-02-08', '2027-02-18', '2027-03-01', '2027-03-15', '2027-04-05', '2027-04-12'].map((d, i) => meeting(`m${i}`, d));
  const { log } = live('2027-01-11', '2027-05-20', world({ events: meetings, materials: meetings.map(m => ({ title: m.title, date: m.date, files: [] })), settings: { agreed: ['Jack Houck', 'Jack Brogan'] } })), weeks = {};
  for (const l of log) if (!['tonight', 'schedule-change', 'the-book'].includes(l.series)) for (const c of l.channels) { const p = policy.phases.find(p => l.date >= p.from && l.date <= p.to), k = `${addDays(l.date, -((weekday(l.date) + 6) % 7))} ${c}`, w = (weeks[k] ??= { n: 0, max: 0 }); w.n++; w.max = Math.max(w.max, p.perWeek[c]); }
  for (const [k, { n, max }] of Object.entries(weeks)) assert.ok(n <= max, `${k}: ${n} of ${max}`);
  const perDay = {}; for (const l of log) if (l.channels.includes('feed')) perDay[l.date] = (perDay[l.date] ?? 0) + 1;
  assert.ok(Object.values(perDay).every(n => n === 1), 'one feed post a day at most');
});

test('a meeting is announced on the last Tuesday at least five days before, or as soon as it is confirmed', () => {
  assert.equal(announceOn('2027-01-25'), '2027-01-19'); assert.equal(announceOn('2027-02-04'), '2027-01-26'); assert.equal(announceOn('2027-01-24'), '2027-01-19');
  const w = world({ events: [meeting('first', '2027-01-25')], log: BOOKED });
  assert.deepEqual(names(on('2027-01-19', w)), ['upcoming-event first']);
  assert.deepEqual(names(on('2027-01-23', w)), ['upcoming-event first'], 'confirmed late, two days left');
  assert.deepEqual(names(on('2027-01-24', w)), [], 'the day before is too late for a feed post');
  assert.deepEqual(names(on('2027-01-25', w)), ['tonight first']);
  assert.deepEqual(names(on('2027-01-26', { ...w, materials: [{ title: 'Meeting first', date: '2027-01-25', files: [] }] })), ['what-we-covered 2027-01-25']);
});

test('a recap goes out once, on a weekday, and after a Friday meeting on Monday', () => {
  const after = (date, log = []) => names(on(date, world({ log: [...BOOKED, posted('the-book', '2027-02-04'), ...log], materials: [{ title: 'Thursday', date: '2027-02-18', files: [] }, { title: 'Friday', date: '2027-02-12', files: [] }] })));
  assert.deepEqual(after('2027-02-15'), ['what-we-covered 2027-02-12']); assert.deepEqual(after('2027-02-19'), ['what-we-covered 2027-02-18']);
  assert.deepEqual(after('2027-02-20'), []); assert.deepEqual(after('2027-02-22', [posted('what-we-covered', '2027-02-19', '2027-02-18')]), []);
});

test('a meeting on a Thursday does not push out the portfolio, and a morning meeting is announced the day before', () => {
  const w = world({ events: [meeting('talk', '2027-02-04')], log: [posted('upcoming-event', '2027-01-26', 'talk', { event: meeting('talk', '2027-02-04') })] });
  assert.deepEqual(names(on('2027-02-04', w)), ['tonight talk', 'the-book']);
  const early = world({ events: [meeting('coffee', '2027-02-09', { time: { start: '9:00 AM', end: '10:00 AM', text: '9:00–10:00 AM ET' } })], log: [posted('upcoming-event', '2027-02-02', 'coffee')] });
  assert.equal(on('2027-02-08', early).posts[0].when, 'tomorrow'); assert.ok(!names(on('2027-02-09', early)).includes('tonight coffee'));
});

test('a moved, renamed-room or canceled meeting comes before everything, even in finals', () => {
  const was = meeting('talk', '2027-05-10'), log = [posted('upcoming-event', '2027-05-04', 'talk', { event: was })];
  const at = events => on('2027-05-08', world({ log, events })).posts.map(p => [p.series, p.kind]);
  assert.deepEqual(at([meeting('talk', '2027-05-11')]), [['schedule-change', 'moved']]);
  assert.deepEqual(at([meeting('talk', '2027-05-10', { room: 'Fulton 115' })]), [['schedule-change', 'new room']]);
  assert.deepEqual(at([meeting('talk', '2027-05-10', { time: { start: '6:00 PM', end: '7:00 PM', text: '6:00–7:00 PM ET' } })]), [['schedule-change', 'new time']]);
  assert.deepEqual(at([meeting('talk', '2027-05-10', { cancelled: 'The speaker is ill.' })]), [['schedule-change', 'canceled']]);
  assert.deepEqual(at([was]), []);
  assert.match(on('2027-05-08', world({ log, events: [] })).notes[0].text, /no longer on the Events page/);
  assert.deepEqual(changes({ log, events: null }, '2027-05-08'), [], 'an unreadable website is not a cancellation');
  const told = [...log, { ...posted('schedule-change', '2027-05-08', 'talk', { event: meeting('talk', '2027-05-11') }), at: '2027-05-08T18:00:00Z' }];
  assert.deepEqual(on('2027-05-09', world({ log: told, events: [meeting('talk', '2027-05-11')] })).posts, [], 'said once');
});

test('a post that lost its day moves to a weekday within three days; The book never drops; a skip is respected', () => {
  const w = world({ log: BOOKED });
  assert.deepEqual(names(on('2027-01-15', w)), ['one-position DRV']);
  assert.deepEqual(names(on('2027-01-16', w)), [], 'not on a Saturday');
  assert.deepEqual(names(on('2027-01-18', w)), [], 'four days later it is dropped');
  assert.deepEqual(names(on('2027-01-08', w)), ['how-it-works pitch-to-position'], 'Wednesday’s post can wait until Friday');
  assert.deepEqual(names(on('2027-02-12', world({ log: [] }))), ['the-book'], 'February’s book, eight days late, outranks yesterday’s GRASS');
  const skipped = world({ log: [...BOOKED, { ...posted('one-position', '2027-01-14', 'DRV'), status: 'skipped', channels: [] }] });
  assert.deepEqual(names(on('2027-01-15', skipped)), []);
  assert.equal(nextTicker(skipped).ref, 'DRV', 'a skipped holding keeps its turn');
});

test('holdings take turns alphabetically, and one with a vote open is passed over quietly', () => {
  const log = []; const order = HOLDINGS.slice(1).map(() => { const { ref } = nextTicker({ log, holdings: HOLDINGS }); log.push(posted('one-position', '2027-01-14', ref)); return ref; });
  assert.deepEqual(order, ['DRV', 'ENA', 'GRASS', 'HYPE', 'SOL', 'SOLO', 'TAO'], 'not ETH, which is what the others are measured in');
  assert.deepEqual(nextTicker({ log: [], holdings: HOLDINGS, settings: { openVotes: ['DRV'] } }, 'DRV'), { ref: 'ENA', skipped: ['DRV'] });
  assert.equal(nextTicker({ log: [], holdings: ['AAVE', ...HOLDINGS] }, 'ENA').ref, 'ENA', 'without a log, the plan’s date decides');
  assert.equal(nextTicker({ log: [], holdings: ['SOL'], settings: { openVotes: ['SOL'] } }).ref, null); assert.equal(nextTicker({ log: [], holdings: HOLDINGS }, 'ETH').ref, 'DRV');
});

test('Wednesdays: Join first, then whichever introduction ran longer ago, with a gap between repeats', () => {
  const agreed = { agreed: ['Jack Houck', 'Jack Brogan'] };
  assert.deepEqual(names(on('2027-01-20')), ['join']);
  assert.deepEqual(names(on('2027-02-10', world({ settings: { ...agreed, deadlines: [{ name: 'The committee application', date: '2027-02-15' }] } }))), ['join']);
  assert.deepEqual(names(on('2027-02-10', world({ settings: agreed, log: [posted('how-it-works', '2027-01-06', 'pitch-to-position')] }))), ['who-runs-this Jack Brogan']);
  assert.deepEqual(names(on('2027-02-10', world({ settings: agreed, log: [posted('how-it-works', '2027-01-06', 'pitch-to-position'), posted('who-runs-this', '2027-01-13', 'Jack Brogan')] }))), ['how-it-works token-is-not-a-share']);
  assert.deepEqual(names(on('2027-02-24')), ['the-book'], 'midterms have no Wednesday post; this is February’s missed book');
});

test('holding everything, the week before classes, and days outside the plan', () => {
  assert.match(on('2026-12-31', world({ settings: { hold: 'Snow day' } })).quiet, /on hold: Snow day/);
  assert.deepEqual(on('2027-01-12', world({ events: [meeting('first', '2027-02-08')], log: [posted('how-it-works', '2027-01-06')] })).posts.map(p => [p.ref, p.formats]), [['dates-are-up', ['story']]]);
  assert.match(on('2026-12-23').quiet, /plan covers/); assert.match(on('2027-09-01').quiet, /plan covers/); assert.match(on('2026-12-29').quiet, /Nothing is due/);
});

test('coming up lists each post once, in order', () => {
  const list = comingUp('2026-12-24', 60, world({ events: [meeting('first', '2027-01-25')] })).map(c => `${c.date} ${c.series}`);
  assert.deepEqual(list, [...new Set(list)]); assert.deepEqual([...list].sort(), list);
  assert.ok(list.includes('2027-01-19 upcoming-event') && list.includes('2027-01-25 tonight') && list.includes('2027-01-20 join'));
});
