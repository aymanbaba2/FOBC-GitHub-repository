// The morning's work: read the facts, decide, write, check, draw, and leave everything ready.
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as facts from './facts.mjs';
import { build, lacking } from './build.mjs';
import { BOOK, changes, decide, nextExplainer, nextOfficer, nextTicker, ownPost, seriesOf, upcoming } from './calendar.mjs';
import { broken, checkWords } from './check.mjs';
import { day, daysFrom, longDate, slug, today } from './format.mjs';
import { studio } from './render.mjs';
import { HOME, readJson, writeJson } from './store.mjs';
import { ask, rules, write } from './writer.mjs';

export const library = () => ({
  holdings: readJson(path.join(HOME, 'library/holdings.json'), {}), notices: readJson(path.join(HOME, 'library/notices.json'), {}),
  explainers: readJson(path.join(HOME, 'library/explainers.json'), []),
});
export const strategy = config => ({ policy: readJson(path.join(config.strategy, 'policy.json'), null), examples: readJson(path.join(config.strategy, 'examples.json'), []), plan: readJson(path.join(HOME, 'plan.json'), null) });

// Every fact the calendar needs. The portfolio is slower, so it is read only when a post needs it.
export async function gather(config, store, { date, sources = facts } = {}) {
  const site = await sources.readSite(config.site), lib = library(), plan = strategy(config);
  const known = readJson(store.at('holdings.json'), Object.keys(lib.holdings).filter(k => k !== '_'));
  return { ...plan, date, site, library: lib, log: store.log(), settings: store.settings(), events: site.events, materials: site.materials, officers: site.officers, explainers: lib.explainers, holdings: known };
}

// Reasons a finished post should not go out yet. Each one says how it clears.
export function holds(post, world, { book, page } = {}) {
  const out = [], { item, data } = post, now = Date.now(), url = JSON.stringify(data);
  if (BOOK.has(post.series)) {
    const problem = facts.pageProblem({ book, page, date: world.date });
    if (problem) out.push({ why: problem, clears: 'Check again in a few minutes. If it still says this, the website has to be published first.' });
    if (book?.unknown?.length) out.push({ why: `The portfolio holds ${book.unknown.join(', ')}, which the website can’t name or price live yet.`, clears: 'Add the ticker to api/_lib/book-source.js in the website.' });
    if (data.type === 'asset' && !data.what) out.push({ why: `library/holdings.json has no sentence on what ${item.ref} is, so the graphic leaves it out.`, clears: 'Add one, then write it again.', level: 'look' });
  }
  else if (/bcfintech\.org\/portfolio/.test(url) && facts.shownOn(world.site?.page) && (!world.site.page.inEth || daysFrom(facts.shownOn(world.site.page), world.date) > 45)) out.push({ why: `This links to the Portfolio page, which shows figures from ${longDate(facts.shownOn(world.site.page))}${world.site.page.inEth ? '' : ', measured in dollars'}.`, clears: 'Publish the website first if you can.', level: 'look' });
  if (/bcfintech\.org\/events/.test(url)) {
    const stale = (world.events ?? []).find(e => !e.hides && !e.cancelled && Date.parse(e.endsAt ?? `${e.date}T23:59:00-05:00`) < now);
    if (stale && world.date >= stale.date) out.push({ why: `The live Events page still takes RSVPs for “${stale.title}”, which was on ${day(stale.date).long}.`, clears: 'Publish the current website, then check again.' });
    if (!world.events) out.push({ why: 'The live Events page could not be read this morning.', clears: 'Check again when you are online.' });
  }
  if (['event', 'reminder'].includes(data.type)) {
    const e = item.event;
    if (!e.time) out.push({ why: 'The Events page gives no time for this meeting.', clears: 'Add it to site.json and publish.' });
    if (!e.room && !e.online) out.push({ why: 'The room is not confirmed on the Events page.', clears: 'Add it to site.json and publish.' });
  }
  return [...out, ...settingHolds(post, world.settings)];
}
// The two that depend on what is ticked under Settings.
export const settingHolds = ({ ref, data }, { openVotes = [], agreed = [] }) => [
  ...(data.type === 'asset' && openVotes.includes(ref) ? [{ why: `A vote on ${ref} is open.`, clears: 'Untick it under Settings once the result is public.', setting: true }] : []),
  ...(data.type === 'people' && !agreed.includes(data.name) ? [{ why: `${data.name} hasn’t agreed to be introduced yet.`, clears: 'Ask, then tick the name under Settings.', setting: true }] : []),
];

// Posts a new morning leaves alone: the ones you decided on, asked for, or changed by hand.
export const yours = (store, date) => { const log = store.log(); return (store.pack(date)?.posts ?? []).filter(p => p.asked || p.words?.edited || log.some(l => l.id === p.id)); };
const idOf = (date, item) => `${date}-${item.series}${item.ref ? `-${slug(item.ref)}` : ''}`;

// Without the Events page it could miss a meeting that is today or has just moved, so by default
// it stops there and the clock tries again. `insist: false` goes on without it.
export async function prepare(config, store, { date = today(), items = null, note = null, insist = !items, say = () => {}, sources = facts, talk = ask, art = studio } = {}) {
  const started = Date.now(), problems = [];
  say('Reading the website');
  const world = await gather(config, store, { date, sources }); problems.push(...world.site.problems);
  if (!world.policy || !world.plan) throw new Error('The plan is missing: v5/strategy/policy.json or cmo/plan.json.');
  if (insist && !world.events) throw new Error(`${world.site.problems[0] ?? 'The Events page could not be read.'} Is this Mac online?`);
  const answer = items ? { posts: items(world), notes: [], wait: [], quiet: null } : decide(date, world);
  const leave = () => { if (!items) { const mine = yours(store, date); answer.posts = answer.posts.filter(p => !mine.some(m => m.id === idOf(date, p))); } };
  leave();
  const context = { facts: { events: world.events, officers: world.officers, seats: world.seats ?? world.site.seats }, library: world.library, photos: path.join(HOME, 'photos') };

  let book = null, bookProblem = null;
  if (answer.posts.some(p => BOOK.has(p.series))) {
    say('Reading the portfolio and its prices');
    try {
      book = await sources.withChanges(await sources.readBook({ origin: config.site, repo: config.repo })); context.facts.book = book;
      if (!book.sheetLive) problems.push('The club’s sheet did not answer, so today’s figures use the last positions it gave.');
      writeJson(store.at('holdings.json'), book.positions.map(p => p.ticker).sort());
      for (const p of answer.posts.filter(p => p.series === 'one-position')) {
        const held = ownPost(book.positions.map(x => x.ticker)); if (!held.includes(p.ref)) Object.assign(p, nextTicker({ ...world, holdings: held }, p.ref));
        const id = book.positions.find(x => x.ticker === p.ref)?.id; context.facts.lines ??= {};
        if (id) context.facts.lines[p.ref] = await sources.readLine(id);
      }
      leave();
    } catch (e) { bookProblem = e.message; }
  }
  for (const p of answer.posts.filter(p => p.series === 'what-we-covered')) { say('Reading the meeting’s slides'); p.slides = await sources.readSlides(p.material, config.site); }

  const draw = await art(config.design, { logo: store.settings().logo || undefined }), system = config.claude ? rules({ strategy: config.strategy, guides: config.guides, policy: world.policy }) : null, posts = [];
  context.photoOf = src => { if (!src) return null; const local = path.join(config.repo, 'public', src.replace(/^\//, '')); return existsSync(local) ? draw.link(local) : null; };
  try {
    for (const item of answer.posts) {
      const series = seriesOf(item.series, world.policy), post = { id: idOf(date, item), date, series: item.series, seriesName: series.name, formats: item.formats ?? series.formats, ref: item.ref ?? null, reason: item.reason, item: { ...item, slides: undefined, material: undefined } };
      const lack = !BOOK.has(item.series) ? null : book ? lacking(item, book) : { why: bookProblem ?? 'The portfolio could not be read.', clears: 'Check again in a few minutes.' };
      if (lack) { posts.push({ ...post, status: 'blocked', holds: [lack], images: [], checks: [], words: null }); continue; }
      Object.assign(post, build(item, context));
      if (post.data.photo && path.isAbsolute(post.data.photo)) post.data.photo = draw.link(post.data.photo);
      say(`Writing ${series.name}`);
      const recent = store.dates().slice(-90).flatMap(d => store.pack(d)?.posts ?? []).filter(p => p.series === post.series && p.id !== post.id && p.words?.caption && store.log().some(l => l.id === p.id && l.status === 'posted')).slice(-3).map(p => p.words.caption);
      const words = await write(post, { policy: world.policy, examples: world.examples, recent, note, date, system, claude: config.claude, talk });
      posts.push(await finish(post, words, { store, draw, say, policy: world.policy, world, book }));
    }
  } finally { await draw.close(); }
  const pack = { date, madeAt: new Date().toISOString(), seconds: Math.round((Date.now() - started) / 1000), quiet: answer.quiet, notes: answer.notes, wait: (answer.wait ?? []).map(w => ({ series: w.series, name: seriesOf(w.series, world.policy).name, ref: w.ref, why: w.why })), problems, needs: needs(world, book), posts: items ? posts : [...yours(store, date), ...posts] };
  return { pack, world, made: posts };
}

// Puts the words on the graphic, draws it, and falls back to the safe line if the new one doesn't fit.
async function finish(post, words, { store, draw, say, policy, world, book }) {
  const dir = store.at('packs', post.date, post.id), original = { line: post.data.line, takeaways: post.data.takeaways };
  if (words.line != null) post.data.line = words.line;
  if (words.takeaways) post.data.takeaways = words.takeaways;
  say(`Drawing ${post.seriesName}`);
  rmSync(dir, { recursive: true, force: true });
  let images = await draw.draw(post.data, post.formats, dir);
  if (images.some(i => i.problems.length) && (post.data.line !== original.line || post.data.takeaways !== original.takeaways)) {
    Object.assign(post.data, original); if (words.line != null) words.line = original.line; if (words.takeaways) words.takeaways = original.takeaways;
    images = await draw.draw(post.data, post.formats, dir);
  }
  const { item, ...rest } = post, clean = { ...rest, item: { ...item, event: item.event && snapshot(item.event), was: item.was && snapshot(item.was) } };
  const made = { ...clean, words, images, drawnAt: Date.now(), checks: checkWords(post, words, policy), holds: holds({ ...post, item }, world, { book, page: world.site.page }) };
  return { ...made, status: made.holds.some(h => h.level !== 'look') || broken(made.checks).length || images.some(i => i.problems.length) ? 'held' : 'ready' };
}
export const snapshot = e => ({ id: e.id, title: e.title, date: e.date, time: e.time, room: e.room, online: e.online, cancelled: e.cancelled ?? null, role: e.role, about: e.about, note: e.note, startsAt: e.startsAt, endsAt: e.endsAt, rsvp: e.rsvp });

// What only the club can supply, listed on the page until it is settled.
export function needs(world, book) {
  const out = [], { settings, date, site } = world, n = upcoming(world.events, date).length;
  if (world.events && !n) out.push({ id: 'dates', text: 'No meeting is on the Events page. Dates, rooms and titles there are what the meeting posts are made from.' });
  if (facts.shownOn(site.page) && (!site.page.inEth || daysFrom(facts.shownOn(site.page), date) > 14)) out.push({ id: 'site', text: `The live Portfolio page shows figures from ${day(facts.shownOn(site.page)).long}${site.page.inEth ? '' : ', and gives its return in dollars'}. Portfolio posts wait until its live prices answer or the website is published again.` });
  if (!(settings.agreed ?? []).length) out.push({ id: 'agreed', text: 'No officer has agreed to be introduced. Ask, then tick their names under Settings.' });
  if (!(settings.deadlines ?? []).length) out.push({ id: 'deadline', text: 'There is no Investment Committee deadline under Settings, so no post can mention one.' });
  if (book) for (const p of book.positions) if (!world.library.holdings[p.ticker]?.what) out.push({ id: `what-${p.ticker}`, text: `library/holdings.json has no sentence on what ${p.ticker} is.` });
  if (date > '2027-08-01') out.push({ id: 'plan', text: 'The plan ends on August 31, 2027 and needs a new version.' });
  return out;
}

// One post on request, whatever the calendar says. The same checks and holds still apply.
export const wanted = (series, { ref = null, title, line, event: id, kind } = {}) => world => {
  const date = world.date, reason = 'You asked for this one.', base = { series, due: date, reason };
  const soon = upcoming(world.events, date), pick = id ? (world.events ?? []).find(e => e.id === id) : soon[0];
  const missing = text => { throw new Error(text); };
  if (series === 'upcoming-event') return [{ ...base, event: pick ?? missing('No meeting is on the Events page.'), ref: pick.id }];
  if (series === 'tonight') { const e = pick ?? missing('No meeting is on the Events page.'); return [{ ...base, event: e, ref: e.id, when: e.date === date ? 'tonight' : daysFrom(date, e.date) === 1 ? 'tomorrow' : missing(`The next meeting is on ${day(e.date).long}, so “Tonight” would be wrong.`) }]; }
  if (series === 'schedule-change') {
    const found = changes(world, date), hit = found.find(c => !id || (c.ref ?? c.was?.id) === id); if (!hit) missing('No announced meeting has changed. Update the Events page first; this reads the new details from there.');
    return [hit.gone ? { ...base, kind: 'canceled', was: hit.was, ref: hit.was.id } : { ...hit, ...base }];
  }
  if (series === 'what-we-covered') { const m = (world.materials ?? []).filter(m => m.date <= date).find(m => !ref || m.date === ref) ?? missing('No meeting has materials on the Events page.'); return [{ ...base, material: m, ref: m.date }]; }
  if (series === 'one-position') return [{ ...base, ref: ref?.toUpperCase() ?? nextTicker(world).ref ?? missing('Every holding has a vote open.') }];
  if (series === 'how-it-works') return [{ ...base, ref: ref ? (world.explainers.find(e => e.id === ref)?.id ?? missing(`library/explainers.json has no “${ref}”.`)) : nextExplainer(world) }];
  if (series === 'who-runs-this') { const names = (world.officers ?? []).map(o => o.name); return [{ ...base, ref: ref ? (names.find(n => slug(n) === slug(ref)) ?? missing(`${ref} is not on the Team page.`)) : nextOfficer(world, date) ?? names[0] ?? missing('The Team page could not be read.') }]; }
  if (series === 'from-the-club') { if (title) return [{ ...base, ref: slug(title), notice: { title, line: line || null, cta: null } }]; const key = ref ?? 'see-you-in-january'; if (!world.library.notices[key]) missing('Give the news a title.'); return [{ ...base, ref: key }]; }
  if (!seriesOf(series, world.policy)) missing(`There is no series called “${series}”. Use one of: ${world.policy.series.map(s => s.id).join(', ')}.`);
  return [{ ...base, ref: null }];
};

// ---- The folder you post from ------------------------------------------------------------
const LABEL = { feed: 'Instagram', story: 'Story', x: 'X' };
const folderOf = post => `${post.date} ${post.seriesName}${post.ref && ['one-position', 'who-runs-this'].includes(post.series) ? ` ${post.ref}` : ''}`.replace(/[/:]/g, '-');
// Only files this program writes are ever removed. Anything you put in a folder yourself stays.
const clear = dir => { for (const f of readdirSync(dir)) if (/^(Instagram|Story|X)( \d+)?\.png$|^(Instagram caption|Alt text|X post|Wait|Chat message)\.txt$/.test(f)) rmSync(path.join(dir, f)); };
export function withdraw(config, post) { const dir = path.join(config.output, folderOf(post)); if (existsSync(dir)) { clear(dir); if (!readdirSync(dir).filter(f => f !== '.DS_Store').length) rmSync(dir, { recursive: true }); } }
export function exportPost(config, store, post, where = '') {
  const name = folderOf(post), dir = path.join(config.output, where, name);
  for (const other of ['', 'Posted', 'Not used']) { const old = path.join(config.output, other, name); if (old !== dir && existsSync(old)) { mkdirSync(path.dirname(dir), { recursive: true }); if (!existsSync(dir)) renameSync(old, dir); } }
  mkdirSync(dir, { recursive: true }); clear(dir);
  for (const i of post.images) if (i.file) copyFileSync(store.at('packs', post.date, post.id, i.file), path.join(dir, `${LABEL[i.format]}${post.images.filter(x => x.format === i.format).length > 1 ? ` ${i.page}` : ''}.png`));
  if (post.words) {
    writeFileSync(path.join(dir, post.formats.includes('feed') ? 'Instagram caption.txt' : 'Chat message.txt'), `${post.words.caption}\n`);
    writeFileSync(path.join(dir, 'Alt text.txt'), `${post.words.alt}\n`); if (post.formats.includes('x')) writeFileSync(path.join(dir, 'X post.txt'), `${post.words.x}\n`);
  }
  const stop = [...post.holds.filter(h => h.level !== 'look').map(h => `${h.why}\n${h.clears}`), ...broken(post.checks ?? []).map(c => c.message), ...post.images.flatMap(i => i.problems.map(p => `${LABEL[i.format]} graphic: ${p}`))];
  if (stop.length) writeFileSync(path.join(dir, 'Wait.txt'), `Don’t post this yet.\n\n${stop.join('\n\n')}\n`);
  return dir;
}
