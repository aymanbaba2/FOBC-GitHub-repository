import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { after, test } from 'node:test';
import { agent } from '../lib/agent.mjs';
import { desk, listener } from '../lib/server.mjs';
import { store as openStore } from '../lib/store.mjs';
import { KIT, book, meeting, officers } from './world.mjs';

const root = mkdtempSync(path.join(os.tmpdir(), 'cmo-test-')); after(() => rmSync(root, { recursive: true, force: true }));
let n = 0;
// The whole program with the outside world replaced: no network, no browser, no Claude.
function office({ time = '2027-02-04T09:00:00-05:00', events = [], materials = [], read = {}, talk = async () => { throw new Error('Claude is off in this test'); }, morning = '08:00' } = {}) {
  const base = path.join(root, String(++n)), clock = { now: new Date(time) }, ran = [], drawn = [];
  const config = { site: 'https://www.bcfintech.org', repo: path.resolve(KIT, '..'), design: path.join(KIT, 'v5/design'), strategy: path.join(KIT, 'v5/strategy'), guides: path.join(KIT, 'guides'), output: path.join(base, 'out'), state: path.join(base, 'state'), port: 4180, morning, notify: true, claude: { command: 'claude', model: 'test', effort: 'low' } };
  const facts = { site: { events, materials, officers, seats: [], page: { date: clock.now.toISOString().slice(0, 10), ret: '−19.6%', inEth: true }, problems: [] }, book: book({ asOf: clock.now.toISOString() }) };
  const sources = { readSite: async () => facts.site, readBook: async () => { if (facts.book instanceof Error) throw facts.book; return facts.book; }, withChanges: async b => b, readLine: async () => [{ t: '2027-01-27', v: 1 }, { t: '2027-01-28', v: 2 }], readSlides: async () => 'Slide 1: Welcome', ...read };
  const art = async (design, look) => ({ link: f => f, close: async () => {}, draw: async (data, formats, dir) => { drawn.push([look?.logo, path.basename(dir)]); mkdirSync(dir, { recursive: true }); return formats.map(format => { writeFileSync(path.join(dir, `${format}.png`), 'png'); return { format, page: 1, file: `${format}.png`, w: 1, h: 1, problems: [] }; }); } });
  const store = openStore(config.state), d = desk(config, store, { sources, art, talk, now: () => clock.now, run: (...a) => { ran.push(a); return { on: () => {} }; } });
  const idle = async () => { while (d.busy()) await new Promise(r => setTimeout(r, 2)); };
  return { ...d, config, store, clock, facts, ran, drawn, idle, folders: () => readdirSync(config.output, { recursive: true }).map(String).sort() };
}
const run = async (o, name, body) => { const r = await o.actions[name](body ?? {}); await o.idle(); return r; };

test('the morning runs once, at its hour, and leaves a folder to post from', async () => {
  const o = office({ time: '2027-02-04T07:59:00-05:00' }); o.tick(); assert.equal(o.busy(), null, 'not before eight');
  o.clock.now = new Date('2027-02-04T10:30:00-05:00'); o.tick(); assert.ok(o.busy(), 'a Mac that woke late catches up'); await o.idle();
  const { pack } = await o.state(); assert.deepEqual(pack.posts.map(p => [p.series, p.status]), [['the-book', 'ready']], 'the plan has The book on February 4');
  assert.deepEqual(o.folders(), ['2027-02-04 The book', '2027-02-04 The book/Alt text.txt', '2027-02-04 The book/Instagram caption.txt', '2027-02-04 The book/Instagram.png', '2027-02-04 The book/X post.txt', '2027-02-04 The book/X.png']);
  assert.equal(o.ran.length, 1, 'one notification'); o.tick(); assert.equal(o.busy(), null, 'and not again today');
  o.clock.now = new Date('2027-02-05T08:00:00-05:00'); o.tick(); assert.ok(o.busy()); await o.idle();
});

test('what you mark decides what comes next', async () => {
  const o = office(); await run(o, 'prepare'); const [first] = (await o.state()).pack.posts;
  await run(o, 'mark', { id: first.id, status: 'posted', channels: ['feed'], reader: ' Jack ' });
  assert.deepEqual({ ...o.store.log()[0], at: 0 }, { at: 0, id: first.id, date: '2027-02-04', series: 'the-book', ref: null, status: 'posted', channels: ['feed'], reader: 'Jack' });
  assert.ok(existsSync(path.join(o.config.output, 'Posted/2027-02-04 The book/X.png'))); assert.ok(!existsSync(path.join(o.config.output, '2027-02-04 The book')));
  o.clock.now = new Date('2027-02-11T09:00:00-05:00'); o.facts.site.page = { date: '2027-02-11', ret: '−19.6%', inEth: true }; await run(o, 'prepare'); const next = (await o.state()).pack.posts; assert.deepEqual(next.map(p => p.series), ['one-position']); const folder = `2027-02-11 One position ${next[0].ref}`;
  await run(o, 'mark', { id: next[0].id, status: 'skipped' }); assert.ok(existsSync(path.join(o.config.output, 'Not used', folder)));
  await run(o, 'unmark', { id: next[0].id }); assert.ok(existsSync(path.join(o.config.output, folder))); assert.equal(o.store.log().length, 1);
  o.clock.now = new Date('2027-02-13T09:00:00-05:00'); assert.deepEqual((await o.state()).waiting.map(w => w.id), [next[0].id], 'an earlier post you never marked is asked about');
});

test('editing checks the text again, and a broken rule stops the post', async () => {
  const o = office(); await run(o, 'prepare'); const { id, words } = (await o.state()).pack.posts[0];
  let p = await run(o, 'save', { id, field: 'caption', value: words.caption.replace('−19.6%', '−9.6%') }); assert.equal(p.status, 'held'); assert.match(p.checks[0].message, /−9\.6%/); assert.match(readFileSync(path.join(o.config.output, '2027-02-04 The book/Wait.txt'), 'utf8'), /Don’t post this yet/);
  p = await run(o, 'save', { id, field: 'caption', value: words.caption }); assert.equal(p.status, 'ready'); assert.ok(!existsSync(path.join(o.config.output, '2027-02-04 The book/Wait.txt')));
  await assert.rejects(run(o, 'save', { id, field: 'data', value: 'x' }), /can’t be edited/); await assert.rejects(run(o, 'save', { id: '2020-01-01-x', field: 'x', value: '' }), /no longer here/); await assert.rejects(run(o, 'save', { id: '../../etc', field: 'x', value: '' }), /no longer here/);
});

test('posts carry the club’s logo, and are drawn again if someone goes back to the old artwork', async () => {
  const o = office(); await run(o, 'prepare'); await run(o, 'make', { series: 'from-the-club', title: 'Find us at the fair', line: 'On the Dustbowl.' });
  const [book, fair] = (await o.state()).pack.posts; assert.deepEqual(o.drawn, [['fobc', book.id], ['fobc', fair.id]]); assert.equal((await o.state()).settings.logo, 'fobc', 'and the page shows it as chosen');
  await run(o, 'mark', { id: fair.id, status: 'posted' }); o.drawn.length = 0; await run(o, 'settings', { logo: 'bc' });
  const after = (await o.state()).pack.posts; assert.deepEqual(o.drawn, [['bc', book.id]], 'what went out stays as it went out'); assert.ok(after[0].drawnAt >= book.drawnAt); assert.equal(after[1].drawnAt, fair.drawnAt);
  await run(o, 'settings', { logo: 'bc' }); await run(o, 'settings', { hold: '' }); assert.equal(o.drawn.length, 1, 'nothing changed, so nothing is drawn');
  o.drawn.length = 0; await run(o, 'save', { id: book.id, field: 'line', value: 'Every position, up or down.' }); await run(o, 'make', { series: 'join' }); assert.deepEqual(o.drawn.map(d => d[0]), ['bc', 'bc'], 'later posts carry it too');
  await assert.rejects(run(o, 'settings', { logo: 'eagle' }), /one of the two logos/); assert.equal(o.store.settings().logo, 'bc');
});

test('both logos come out of the templates themselves', async () => {
  const from = f => import(new URL(`../../v5/design/${f}`, import.meta.url)), [{ render }, { useLogo, MARK }] = await Promise.all([from('templates/index.mjs'), from('templates/logo.mjs')]);
  const post = JSON.parse(readFileSync(path.join(KIT, 'v5/fixtures/event.json'), 'utf8')), svg = logo => { useLogo(logo); return render(post, { format: 'feed', page: 1, base: '' }); };
  assert.ok(svg('bc').includes('fobc-original.svg') && !svg('bc').includes(MARK.d)); assert.ok(svg('fobc').includes(MARK.d) && !svg('fobc').includes('fobc-original.svg'));
});

test('holds appear and clear with the facts', async () => {
  const o = office(); o.facts.book = { ...o.facts.book, by: 'here', failed: '503' }; o.facts.site.page = { date: '2026-10-15', ret: '+12.5%' }; await run(o, 'prepare');
  let [p] = (await o.state()).pack.posts; assert.equal(p.status, 'held'); assert.match(p.holds[0].why, /still gives its return in dollars \(\+12\.5%, from October 15, 2026\)/); assert.match((await o.state()).pack.needs.find(n => n.id === 'site').text, /October 15, and gives its return in dollars/);
  o.facts.site.page = { date: '2027-02-04', ret: '−19.6%', inEth: true }; await run(o, 'recheck', { id: p.id }); [p] = (await o.state()).pack.posts; assert.deepEqual([p.status, p.holds], ['ready', []]);
  await run(o, 'make', { series: 'who-runs-this', ref: 'Jack Houck' }); let who = (await o.state()).pack.posts.at(-1); assert.match(who.holds[0].why, /hasn’t agreed/); await run(o, 'settings', { agreed: ['Jack Houck'] }); who = (await o.state()).pack.posts.at(-1); assert.equal(who.status, 'ready');
  o.facts.site.page = { date: '2026-10-15', ret: '+12.5%' }; await run(o, 'make', { series: 'how-it-works', ref: 'pitch-to-position' }); const how = (await o.state()).pack.posts.at(-1); assert.deepEqual([how.status, how.holds[0].level], ['ready', 'look'], 'a page that is badly out of date is worth a note on a post without figures'); assert.match(how.holds[0].why, /October 15, 2026, measured in dollars/); o.facts.site.page = { date: '2027-02-04', ret: '−19.6%', inEth: true };
  await run(o, 'make', { series: 'one-position', ref: 'HYPE' }); await run(o, 'settings', { openVotes: ['HYPE'] }); assert.match((await o.state()).pack.posts.at(-1).holds[0].why, /vote on HYPE/);
});

test('while the live prices answer, an old date printed on the Portfolio page holds nothing up', async () => {
  const o = office(), printed = { date: '2026-12-23', ret: '+37.7%', inEth: true }, site = async () => (await o.state()).pack.needs.find(n => n.id === 'site');
  o.facts.site.page = { ...printed, live: '2027-02-04' }; await run(o, 'prepare'); assert.equal((await o.state()).pack.posts[0].status, 'ready'); assert.equal(await site(), undefined);
  await run(o, 'make', { series: 'how-it-works', ref: 'pitch-to-position' }); assert.deepEqual((await o.state()).pack.posts.at(-1).holds, []);
  const down = office(); down.facts.site.page = { ...printed, live: null }; down.facts.book = { ...down.facts.book, by: 'here', failed: '503' }; await run(down, 'prepare'); const { pack } = await down.state(); assert.equal(pack.posts[0].status, 'held', 'when they don’t, visitors see December’s figures'); assert.match(pack.needs.find(n => n.id === 'site').text, /December 23/);
});

test('an unreadable portfolio is a post that waits, not a made-up one, and it recovers', async () => {
  const o = office({ time: '2027-01-28T09:00:00-05:00' }), good = o.facts.book; o.facts.book = new Error('The portfolio could not be read: no answer.'); await run(o, 'prepare');
  let posts = (await o.state()).pack.posts; assert.deepEqual([posts.length, posts[0].ref, posts[0].status, posts[0].words, posts[0].images], [1, 'ENA', 'blocked', null, []]); assert.deepEqual(o.folders(), ['2027-01-28 One position ENA', '2027-01-28 One position ENA/Wait.txt']);
  o.facts.book = good; await run(o, 'recheck', { id: posts[0].id }); posts = (await o.state()).pack.posts; assert.deepEqual([posts.length, posts[0].ref, posts[0].status], [1, 'GRASS', 'ready'], 'ENA was sold meanwhile: the next holding takes its place, not a second post'); assert.ok(o.folders().every(f => f.startsWith('2027-01-28 One position GRASS')));
});

test('a meeting day, a changed meeting, and posts on request', async () => {
  const o = office({ time: '2027-01-25T09:00:00-05:00', events: [meeting('kickoff', '2027-01-25')] }); await run(o, 'prepare'); const [p] = (await o.state()).pack.posts; assert.deepEqual([p.series, p.formats], ['tonight', ['story', 'x']]); assert.ok(o.folders().some(f => f.endsWith('Chat message.txt')));
  await run(o, 'mark', { id: p.id, status: 'posted' }); o.facts.site.events = [meeting('kickoff', '2027-01-26', { room: 'Fulton 115' })]; await run(o, 'prepare'); const posts = (await o.state()).pack.posts; assert.deepEqual(posts.map(x => x.series).slice(0, 2), ['tonight', 'schedule-change']); assert.match(posts[1].words.x, /has moved to Tuesday, January 26, 5:30–6:30 PM ET, Fulton 115/);
  await run(o, 'make', { series: 'from-the-club', title: 'Find us at the fair', line: 'Table 40, 11 AM to 3 PM.' }); const fair = (await o.state()).pack.posts.at(-1); assert.match(fair.words.caption, /Find us at the fair\.\n\nTable 40/);
  await run(o, 'rewrite', { id: fair.id, note: 'Shorter' }); assert.match((await o.state()).pack.posts.at(-1).words.caption, /Table 40/, 'a rewrite keeps the news it was given');
  await run(o, 'make', { series: 'one-position', ref: 'DOGE' }); assert.match(JSON.stringify((await o.state()).pack.posts.at(-1).ref), /DRV|GRASS|HYPE/, 'a ticker we don’t hold becomes the next one we do'); await run(o, 'make', { series: 'one-position', ref: 'ETH' }); assert.match(JSON.stringify((await o.state()).pack.posts.at(-1).ref), /GRASS|HYPE/, 'and so does ETH'); assert.ok(!(await o.state()).options.tickers.includes('ETH'));
  await run(o, 'make', { series: 'what-we-covered' }); assert.match((await o.state()).trouble.message, /No meeting has materials/);
});

test('a rewrite passes your note on, and only one job runs at a time', async () => {
  const seen = [], o = office({ talk: async prompt => { seen.push(prompt); throw new Error('off'); } }); await run(o, 'prepare'); const [p] = (await o.state()).pack.posts;
  o.actions.rewrite({ id: p.id, note: 'Lead with the date' }); assert.throws(() => o.actions.prepare(), /Still working/); await o.idle(); assert.match(seen.at(-1), /asks: Lead with the date/);
});

test('a second try at the morning leaves your own work alone', async () => {
  const o = office(); await run(o, 'prepare'); await run(o, 'make', { series: 'from-the-club', title: 'Find us at the fair', line: 'Table 40.' });
  let posts = (await o.state()).pack.posts; const [book, fair] = posts, mine = book.words.caption.replace('Today', 'This morning').replace('Our', 'The club’s');
  await run(o, 'prepare'); posts = (await o.state()).pack.posts; assert.deepEqual(posts.map(p => p.id).sort(), [book.id, fair.id].sort()); assert.notEqual(posts.find(p => p.id === book.id).drawnAt, undefined);
  await run(o, 'save', { id: book.id, field: 'caption', value: `${mine} ` }); const { drawnAt } = (await o.state()).pack.posts.find(p => p.id === book.id); await new Promise(r => setTimeout(r, 3)); await run(o, 'prepare');
  posts = (await o.state()).pack.posts; const kept = posts.find(p => p.id === book.id); assert.equal(posts.length, 2); assert.equal(kept.words.caption, `${mine} `); assert.equal(kept.drawnAt, drawnAt, 'its pictures were not drawn over either');
  await run(o, 'mark', { id: book.id, status: 'posted' }); await run(o, 'prepare'); assert.equal((await o.state()).pack.posts.filter(p => p.id === book.id).length, 1); await assert.rejects(run(o, 'rewrite', { id: book.id }), /Undo your choice/);
  await run(o, 'rewrite', { id: fair.id }); assert.deepEqual((await o.state()).pack.posts.map(p => p.id), posts.map(p => p.id), 'a new version keeps its place');
});

test('no network in the morning: it says so, saves nothing, and tries again', async () => {
  let online = false; const o = office({ read: { readSite: async () => (online ? o.facts.site : { events: null, materials: null, officers: null, seats: null, page: null, problems: ['The Events page could not be read: www.bcfintech.org did not answer (ENOTFOUND).'] }) } });
  o.tick(); await o.idle(); let s = await o.state(); assert.equal(s.pack, null); assert.match(s.trouble.message, /Is this Mac online/); o.tick(); assert.equal(o.busy(), null, 'not every half minute');
  const later = Date.now, wait = ms => { const t = later() + ms; Date.now = () => t; }; try { online = true; wait(6 * 60e3); o.tick(); assert.ok(o.busy()); await o.idle(); } finally { Date.now = later; } s = await o.state(); assert.equal(s.pack.posts.length, 1); assert.equal(s.trouble, null);
  // A website that stays down does not leave you without a morning.
  const down = office({ read: { readSite: async () => ({ events: null, materials: null, officers: null, seats: null, page: null, problems: ['The Events page could not be read.'] }) } });
  for (let i = 0; i < 6; i++) { await run(down, 'prepare'); assert.equal((await down.state()).pack, null); } await run(down, 'prepare'); s = await down.state(); assert.equal(s.pack.posts[0].series, 'the-book'); assert.equal(s.pack.posts[0].status, 'ready'); assert.match(s.pack.problems[0], /Events page/);
});

test('you can edit one post while another is being written', async () => {
  let release; const gate = new Promise(r => { release = r; }); let hold = false; const o = office({ talk: async () => { if (hold) await gate; throw new Error('off'); } }); await run(o, 'prepare'); await run(o, 'make', { series: 'how-it-works', ref: 'membership' });
  const [book, how] = (await o.state()).pack.posts; hold = true; o.actions.rewrite({ id: how.id }); while (o.busy()?.step !== 'Writing How it works') await new Promise(r => setTimeout(r, 2));
  await o.actions.save({ id: book.id, field: 'alt', value: `${book.words.alt} ` }); await assert.rejects(o.actions.save({ id: how.id, field: 'alt', value: 'x' }), /Wait until How it works is finished/); assert.throws(() => o.actions.mark({ id: how.id, status: 'posted' }), /Wait until/);
  release(); await o.idle(); const after = (await o.state()).pack.posts; assert.equal(after[0].words.alt, `${book.words.alt} `, 'the edit was not lost when the other post was saved'); assert.equal(after.length, 2);
});

test('macOS accepts the login file, whatever the folder is called', { skip: process.platform !== 'darwin' }, () => {
  const file = path.join(root, 'agent.plist'); writeFileSync(file, agent({ label: 'org.bcfintech.cmo', node: '/opt/node & co/bin/node', script: '/Users/a <b>/cmo.mjs', home: '/Users/a', log: '/tmp/x.log' }));
  assert.match(execFileSync('plutil', ['-lint', file], { encoding: 'utf8' }), /OK/); const read = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', file], { encoding: 'utf8' })); assert.deepEqual(read.ProgramArguments, ['/opt/node & co/bin/node', '/Users/a <b>/cmo.mjs', 'serve']); assert.match(read.EnvironmentVariables.PATH, /^\/opt\/node & co\/bin:\/Users\/a\/\.local\/bin:/);
});

// ---- The local server, without opening a port
const call = (o, { method = 'GET', url = '/', host = '127.0.0.1:4180', headers = {}, body = '' }) => new Promise(done => {
  const req = Object.assign(Readable.from(body ? [Buffer.from(body)] : []), { method, url, headers: { host, ...headers } }), chunks = [];
  const res = new (class extends (class {}) {})(); Object.assign(res, { writeHead(code, h) { res.code = code; res.head = h; return res; }, end(b) { if (b) chunks.push(Buffer.from(b)); done({ code: res.code, head: res.head, body: Buffer.concat(chunks).toString() }); }, write(b) { chunks.push(Buffer.from(b)); return true; }, on() { return res; }, once() { return res; }, emit() { return true; }, removeListener() { return res; } });
  listener(o.config, o.store, o)(req, res);
});
const JSONS = { origin: 'http://127.0.0.1:4180', 'content-type': 'application/json' };
test('the page answers itself and nobody else', async () => {
  const o = office(); const page = await call(o, {}); assert.equal(page.code, 200); assert.match(page.body, /Morning posts/); assert.match(page.head['Content-Security-Policy'], /default-src 'none'/);
  assert.equal((await call(o, { host: 'evil.example' })).code, 403); assert.equal((await call(o, { host: '127.0.0.1:9999' })).code, 403);
  for (const url of ['/config.json', '/../config.json', '/image/2027-02-04/../../settings.json', '/image/2027-02-04/x/..%2f..%2flog.json', '/fonts/../styles.css', '/api/nope', '/lib/server.mjs']) assert.equal((await call(o, { url })).code, 404, url);
  assert.equal((await call(o, { method: 'POST', url: '/api/settings', headers: { ...JSONS, origin: 'http://evil.example' }, body: '{}' })).code, 403); assert.equal((await call(o, { method: 'POST', url: '/api/settings', headers: { origin: JSONS.origin, 'content-type': 'text/plain' }, body: '{}' })).code, 403);
  assert.equal((await call(o, { method: 'POST', url: '/api/constructor', headers: JSONS, body: '{}' })).code, 404); assert.equal((await call(o, { method: 'POST', url: '/api/settings', headers: JSONS, body: `{"hold":"${'x'.repeat(70000)}"}` })).code, 413); assert.equal((await call(o, { method: 'POST', url: '/api/settings', headers: JSONS, body: '{' })).code, 400);
  assert.equal((await call(o, { method: 'POST', url: '/api/settings', headers: JSONS, body: '{"hold":"Snow"}' })).code, 200); assert.equal(o.store.settings().hold, 'Snow');
  const state = JSON.parse((await call(o, { url: '/api/state' })).body); assert.equal(state.today.long, 'Thursday, February 4'); assert.ok(!JSON.stringify(state).includes('claude auth'));
});
