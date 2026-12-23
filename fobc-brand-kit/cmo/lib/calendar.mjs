// What to post on a given day. No model and no network here: the CMO's plan (PLAYBOOK.md,
// section 2) as rules a test can check. Same facts in, same answer out.
//
//   world = { policy, plan, log, events, materials, holdings, explainers, officers, settings }
//   log   = what was really published: { at, date, series, ref, status: "posted" | "skipped", channels, event }
import { addDays, day, daysFrom, monday, weekday, longDate } from './format.mjs';

export const BOOK = new Set(['the-book', 'one-position', 'week-in-the-book']);
// Every return is measured in ETH, so ETH's own is always 0.0%. It gets no One position post.
export const BENCHMARK = 'ETH', ownPost = holdings => (holdings ?? []).filter(t => t !== BENCHMARK);
const ONCE = new Set(['upcoming-event', 'tonight', 'what-we-covered', 'schedule-change']); // one per meeting, not one per date
const SMALL = new Set(['schedule-change', 'tonight']); // go out beside the day's main post
const TUE = 2, WED = 3, weekend = date => [0, 6].includes(weekday(date));
export const phaseOn = (date, policy) => policy.phases.find(p => date >= p.from && date <= p.to) ?? null;
export const seriesOf = (id, policy) => policy.series.find(s => s.id === id);
const term = date => `${date.slice(0, 4)}-${date.slice(5) < '08-01' ? 'spring' : 'fall'}`;
const settled = l => l.status === 'posted' || l.status === 'skipped';
const before = (world, date) => ({ ...world, log: world.log.filter(l => l.date < date) });
const lastOf = (log, series, test = () => true) => log.filter(l => l.series === series && l.status === 'posted' && test(l)).map(l => l.date).sort().at(-1) ?? null;
// Announce on the last Tuesday that is at least five days before the meeting.
export const announceOn = date => { const d = addDays(date, -5); return addDays(d, -((weekday(d) - TUE + 7) % 7)); };
export const upcoming = (events, date) => (events ?? []).filter(e => e.date >= date && !e.cancelled).sort((a, b) => (a.date + (a.startsAt ?? '')).localeCompare(b.date + (b.startsAt ?? '')));

// The next holding, alphabetically, among those with the fewest turns. A vote that is open or
// planned skips a holding, and the reason stays private: it would give the vote away.
export function nextTicker({ log, holdings, settings = {} }, planned) {
  const open = new Set(settings.openVotes ?? []), all = ownPost(holdings).sort();
  const mine = log.filter(l => l.series === 'one-position' && l.status === 'posted'), turns = t => mine.filter(l => l.ref === t).length;
  if (!all.length) return { ref: planned ?? null, skipped: [] };
  const order = [...all].sort((a, b) => turns(a) - turns(b) || a.localeCompare(b));
  const line = !mine.length && all.includes(planned) ? [...all.slice(all.indexOf(planned)), ...all.slice(0, all.indexOf(planned))] : order;
  const skipped = []; for (const t of line) { if (!open.has(t)) return { ref: t, skipped }; skipped.push(t); }
  return { ref: null, skipped };
}
export function nextOfficer({ log, officers, settings = {} }, date) {
  const agreed = new Set(settings.agreed ?? []), had = new Set(log.filter(l => l.series === 'who-runs-this' && l.status === 'posted' && term(l.date) === term(date)).map(l => l.ref));
  return (officers ?? []).map(o => o.name).find(n => agreed.has(n) && !had.has(n)) ?? null;
}
export function nextExplainer({ log, explainers }) {
  const when = id => lastOf(log, 'how-it-works', l => l.ref === id) ?? '';
  return [...(explainers ?? [])].sort((a, b) => when(a.id).localeCompare(when(b.id)))[0]?.id ?? null;
}

// Everything that belongs to one day, most important first, before asking what else is going on.
function dueOn(date, world) {
  const { policy, plan, log, events, materials, settings = {} } = world, phase = phaseOn(date, policy), out = [];
  const add = (series, ref, reason, more) => out.push({ series, ref, reason, due: date, ...more });
  const rested = (series, days = seriesOf(series, policy).minGapDays) => { const last = lastOf(log, series); return !last || daysFrom(last, date) >= days; };
  // A confirmed meeting nobody has announced.
  for (const e of upcoming(events, date)) {
    const target = announceOn(e.date), left = daysFrom(date, e.date);
    if (log.some(l => l.series === 'upcoming-event' && l.ref === e.id && settled(l))) continue;
    if (date === target || (date > target && left >= 2)) add('upcoming-event', e.id, date === target ? `“${e.title}” is on ${day(e.date).long}, and this is the last Tuesday at least five days before it.` : `“${e.title}” is ${left} days away and hasn’t been announced.`, { event: e });
  }
  // A meeting that ended one or two days ago, once its slides are up.
  // (After a Friday meeting, that is Monday.)
  for (const m of materials ?? []) if (!weekend(date) && (daysFrom(m.date, date) === 1 || daysFrom(m.date, date) === 2 || (daysFrom(m.date, date) === 3 && weekday(m.date) === 5))) add('what-we-covered', m.date, `“${m.title}” was on ${day(m.date).long}, and its materials are on the Events page.`, { material: m });
  // The dates the CMO fixed: portfolio Thursdays, and the few set posts of a quiet stretch.
  for (const p of plan.dates.filter(p => p.on === date)) {
    if (p.series === 'one-position') { const n = nextTicker(world, p.ref); add(p.series, n.ref, 'It is a One position Thursday. Every holding gets a turn, in alphabetical order.', { skipped: n.skipped }); }
    else if (p.series === 'who-runs-this') add(p.series, nextOfficer(world, date), 'The plan introduces an officer today.');
    else if (p.series === 'the-book') add(p.series, null, 'The whole portfolio is reported once a month, on a date fixed in advance, up or down.');
    else if (p.series === 'week-in-the-book') add(p.series, null, 'It is a Thursday between two larger portfolio reports.');
    else add(p.series, p.ref ?? null, p.series === 'how-it-works' ? 'The plan explains one thing about the club today.' : 'The plan has this for today.');
  }
  // New dates, said once, in the week before classes.
  if (phase?.id === 'pre-semester' && !weekend(date) && upcoming(events, date).length && !log.some(l => l.ref === 'dates-are-up' && settled(l) && term(l.date) === term(date))) add('from-the-club', 'dates-are-up', 'The semester’s first dates are on the Events page.', { formats: ['story'] });
  // Wednesdays in class weeks, when nothing above is due.
  if (weekday(date) === WED && phase && plan.wednesdays.includes(phase.id) && !out.length) {
    const deadline = (settings.deadlines ?? []).find(d => { const n = daysFrom(date, d.date); return n >= 0 && n <= 7; });
    if ((plan.firstWednesdays.includes(date) || deadline) && rested('join')) add('join', null, deadline ? `${deadline.name} closes on ${day(deadline.date).long}.` : 'Students are choosing clubs this week.', { deadline });
    else {
      const options = [['how-it-works', nextExplainer(world)], ['who-runs-this', nextOfficer(world, date)]].filter(([series, ref]) => ref && rested(series));
      const pick = options.sort((a, b) => (lastOf(log, a[0]) ?? '').localeCompare(lastOf(log, b[0]) ?? ''))[0];
      if (pick) add(pick[0], pick[1], 'It is a Wednesday with nothing else due.');
    }
  }
  return out;
}

// A meeting we announced that has since moved, changed rooms, or been called off.
export function changes({ log, events }, date) {
  const last = new Map(), out = []; // the newest thing we told people about each meeting
  for (const l of log) if (l.status === 'posted' && l.event && (!last.has(l.event.id) || l.at >= last.get(l.event.id).at)) last.set(l.event.id, l);
  if (events) for (const [id, { event: was }] of last) {
    if (was.date < date || was.cancelled) continue;
    const now = events.find(e => e.id === id);
    if (!now) { out.push({ gone: true, was }); continue; }
    const kind = now.cancelled ? 'canceled' : now.date !== was.date ? 'moved' : now.time?.text !== was.time?.text ? 'new time' : now.room !== was.room ? 'new room' : null;
    if (kind) out.push({ series: 'schedule-change', ref: id, kind, was, event: now, due: date, reason: `We announced “${was.title}” for ${day(was.date).long}${was.room ? ` in ${was.room}` : ''}, and the Events page now says something else.` });
  }
  return out;
}

export function decide(date, world) {
  const { policy, plan, log, events, settings = {} } = world, phase = phaseOn(date, policy), posts = [], notes = [], wait = [];
  const formatsOf = item => item.formats ?? seriesOf(item.series, policy).formats;
  const done = item => log.some(l => l.series === item.series && settled(l) && (item.series === 'what-we-covered' ? l.ref === item.ref : l.date >= item.due && l.date <= date && (!ONCE.has(item.series) || l.ref === item.ref)));
  const answer = quiet => ({ date, phase, posts, notes, wait, quiet: posts.length ? null : quiet });

  // 1. Nothing outranks telling people that a meeting changed.
  for (const c of changes(world, date)) {
    if (c.gone) notes.push({ gone: c.was, text: `“${c.was.title}” (${day(c.was.date).long}) was announced but is no longer on the Events page. If it was canceled, say so in public today.` });
    else posts.push({ ...c, formats: formatsOf(c) });
  }
  // 2. The reminder, on the day. A morning meeting gets it the day before.
  for (const e of upcoming(events, date)) {
    const early = /AM$/.test(e.time?.start ?? ''), item = { series: 'tonight', ref: e.id, due: date, event: e, when: early ? 'tomorrow' : 'tonight', reason: early ? 'The meeting is tomorrow morning.' : 'The meeting is today.' };
    if (date === (early ? addDays(e.date, -1) : e.date) && !done(item) && !settings.hold) posts.push({ ...item, formats: formatsOf(item) });
  }
  if (settings.hold) return answer(`Everything is on hold: ${settings.hold}`);
  if (!phase) return answer(`The plan covers ${longDate(plan.from)} to ${longDate(plan.to)}. Nothing is planned outside it.`);
  // A post made by hand for one occasion. The program didn't draw it, so it only says where it is.
  const byHand = (plan.byHand ?? []).find(p => p.on === date);
  if (byHand) notes.push({ byHand: true, text: `Today’s post was made by hand: ${byHand.what}. Its pictures and text are in ${byHand.where}.` });
  // 3. Finals and Easter are quiet.
  if (!phase.perWeek.feed && !phase.perWeek.story && !phase.perWeek.x) return answer(`${phase.name}: nothing goes out.`);

  // 4 to 8. One main post a day. One that lost its day moves to the next free weekday within three
  // days and then drops. The book never drops: a missing month looks like hiding.
  const past = [1, 2, 3].map(n => addDays(date, -n)).filter(d => d >= plan.from && !weekend(d));
  const book = plan.dates.filter(p => p.series === 'the-book' && p.on < date && !past.includes(p.on)).at(-1);
  const rank = (a, b) => seriesOf(a.series, policy).priority - seriesOf(b.series, policy).priority;
  const today = dueOn(date, before(world, date)).filter(i => !done(i)).sort(rank);
  const missed = weekend(date) ? [] : [...past.flatMap(d => dueOn(d, before(world, d)).filter(i => i.series !== 'upcoming-event')), ...(book ? dueOn(book.on, before(world, book.on)).filter(i => i.series === 'the-book') : [])]
    .filter(i => !done(i) && !today.some(t => t.series === i.series)).sort(rank).map(i => ({ ...i, late: true }));
  const sent = channel => log.filter(l => l.status === 'posted' && monday(l.date) === monday(date) && !SMALL.has(l.series) && (l.channels ?? []).includes(channel)).length;
  const seen = new Set(); let main = log.some(l => l.status === 'posted' && l.date === date && !SMALL.has(l.series));
  for (const item of [...today, ...missed]) {
    const all = formatsOf(item), key = ONCE.has(item.series) ? `${item.series} ${item.ref}` : item.series;
    if (seen.has(key)) continue; seen.add(key);
    if (!item.ref && item.series === 'who-runs-this') { notes.push({ text: 'An introduction to an officer was planned, but nobody on the board has agreed to one yet.' }); continue; }
    if (!item.ref && item.series === 'one-position') { notes.push({ text: 'A One position post was planned, but every holding has a vote open.' }); continue; }
    const formats = item.series === 'the-book' ? all : all.filter(ch => sent(ch) < Math.min(phase.perWeek[ch], policy.caps[ch].perWeek));
    if (!formats.length || (all.includes('feed') && !formats.includes('feed'))) { wait.push({ ...item, why: 'This week already has as many posts as the plan allows.' }); continue; }
    if (main) { wait.push({ ...item, why: 'Only one main post goes out in a day.' }); continue; }
    main = true; posts.push({ ...item, formats });
    if (item.late) notes.push({ text: `${seriesOf(item.series, policy).name} was due ${day(item.due).long} and hasn’t gone out.` });
  }
  return answer(byHand ? 'Nothing else is due today.' : 'Nothing is due today.');
}

// The days ahead, as far as anyone can know them now: it assumes each post goes out when it is due.
export function comingUp(from, days, world) {
  const out = [], log = [...world.log];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i), phase = phaseOn(date, world.policy), ahead = { ...world, log };
    for (const p of (world.plan.byHand ?? []).filter(p => p.on === date)) out.push({ date, series: 'from-the-club', ref: p.what, byHand: true });
    if (!phase || (!phase.perWeek.feed && !phase.perWeek.x)) continue;
    const tonight = upcoming(world.events, date).filter(e => e.date === date).map(e => ({ series: 'tonight', ref: e.id, event: e }));
    const main = dueOn(date, ahead).filter(item => item.ref || !['who-runs-this', 'one-position'].includes(item.series)).sort((a, b) => seriesOf(a.series, world.policy).priority - seriesOf(b.series, world.policy).priority)[0];
    for (const item of [...tonight, ...(main ? [main] : [])]) { out.push({ date, ...item }); log.push({ at: date, date, series: item.series, ref: item.ref, status: 'posted', channels: [], event: item.event }); }
  }
  return out;
}
