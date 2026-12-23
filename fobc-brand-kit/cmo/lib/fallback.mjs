// Plain wording made from the facts alone, in the shape of the CMO's own examples. It is what you
// get when Claude can't be reached or its text breaks a rule, so there is always something to post.
import { Cap, DISCLAIMER, listOf, word } from './format.mjs';
import { xLength } from './check.mjs';

const join = (...blocks) => blocks.filter(Boolean).join('\n\n');
const fits = (...versions) => versions.find(v => xLength(v) <= 280) ?? versions.at(-1);
const IG = url => `${url} (link in bio)`;
const slotOf = d => [d.time?.text, d.place?.text].filter(Boolean);
const said = more => (more.eventsPage?.about ?? '').replace(/\s*Open to [^.]+\./, '').trim();
const lower = s => s.replace(/^The (?=token)/, 'the ');

// "Five of our eight positions are worth less ETH than we paid for them, and two are worth more."
const also = (n, one, many = one) => (n ? `, and ${word(n)} ${n === 1 ? one : many}` : '');
const versusCost = (more, c) => `${Cap(more.counts.belowCost)}${also(c.aboveCost, 'is worth more', 'are worth more')}.`;
const LESSONS = [
  d => d.weight?.value >= 0.25 && `${d.ticker} is ${d.weight.text} of the portfolio, so this one position moves the whole result, up or down. That is what concentration means.`,
  d => d.weight && `${d.ticker} is ${d.weight.text} of the portfolio today. A weight is not fixed: it shrinks when a position does worse than the rest of the portfolio, and grows when it does better.`,
];
const WORDS = {
  event(d, more, investing) {
    const who = d.speaker ? `, with ${d.speaker.name}` : '', about = said(more) || d.line, bio = d.speaker ? `${d.speaker.name}${d.speaker.note ? ` (${d.speaker.note})` : ''}: ${[d.speaker.role, d.speaker.org].filter(Boolean).join('; ')}.` : null;
    const head = `${d.title}${who}: ${d.date.long}, ${slotOf(d).join(', ')}.`, link = `RSVP: ${d.cta.url}`, end = investing ? DISCLAIMER : null;
    return {
      caption: join(`${d.title}${who} · ${d.date.long}`, about, bio, `${slotOf(d).join(' · ')}\n${d.open}.\nRSVP: ${IG(d.cta.url)}`, end ?? '#BostonCollege #Fintech'),
      alt: `FOBC event graphic. “${d.title}”${who}. ${d.date.long}, ${slotOf(d).join(', in ')}. ${d.open}. RSVP at ${d.cta.url}.`,
      x: fits(join(head, `${d.line ?? ''} ${d.open}.`.trim(), link, end), join(head, `${d.open}.`, link, end), join(head, link, end)),
    };
  },
  reminder(d, more, investing) {
    const word = Cap(d.when), end = investing ? DISCLAIMER : null, link = `RSVP: ${d.cta.url}`, head = `${word}: ${d.title}, ${slotOf(d).join(', ')}.`;
    return {
      caption: join(`${word}, ${[d.time.start, d.place?.text].filter(Boolean).join(', ')}: ${d.title}`, `${d.line ?? ''} ${d.open}, even if it’s your first meeting.`.trim(), `${d.date.long} · ${slotOf(d).join(' · ')}\nRSVP: ${IG(d.cta.url)}`, end),
      alt: `FOBC graphic. ${word}: “${d.title}”, ${d.date.long}, ${slotOf(d).join(', in ')}. ${d.open}.`,
      x: fits(join(head, `${d.line ?? ''} ${d.open}, even if it’s your first meeting.`.trim(), link, end), join(head, link, end)),
    };
  },
  change(d, more, investing) {
    const end = investing ? DISCLAIMER : null, was = [d.was.date.long, d.was.place?.text].filter(Boolean).join(', ');
    if (!d.now) return {
      caption: join(`Update: “${d.title}” on ${d.was.date.long} is canceled.`, d.line, `The next dates go up on the Events page first: ${IG(d.cta.url)}`, end),
      alt: `FOBC schedule change. “${d.title}”, planned for ${d.was.date.long}, is canceled.`,
      x: join(`Update: “${d.title}” on ${d.was.date.long} is canceled.`, `New dates go up here first: ${d.cta.url}`, end) };
    const slot = slotOf(d.now), what = d.kind === 'moved' ? `has moved to ${d.now.date.long}` : `on ${d.now.date.long} has a ${d.kind}`;
    const old = d.kind === 'moved' ? `It was ${d.was.date.long}.` : d.kind === 'new time' ? `It was ${d.was.time.text}.` : `It was ${d.was.place?.text ?? 'to be announced'}.`;
    return {
      caption: join(`Update: “${d.title}” ${what}.`, `${d.kind === 'moved' ? 'New time and place' : 'Time and place'}: ${slot.join(' · ')}\n${old}`, `RSVP: ${IG(d.cta.url)}`, end),
      alt: `FOBC schedule change. “${d.title}” ${what}, ${slot.join(', in ')}. ${old} RSVP at ${d.cta.url}.`,
      x: join(`Update: “${d.title}” ${what}, ${slot.join(', ')}. ${old}`, `RSVP: ${d.cta.url}`, end),
      was };
  },
  recap(d, more, investing) {
    const points = d.takeaways.map(t => t.replace(/\.$/, '')), end = investing ? DISCLAIMER : null, where = `Slides: ${d.materials?.url}`;
    return {
      caption: join(`What we covered on ${d.date.long}: ${d.title}`, points.length ? points.map(p => `· ${p}`).join('\n') : more.summaryOnTheEventsPage, d.materials ? `Slides: ${d.materials.url}, under Materials (link in bio)` : null, d.next ? `Next: ${d.next.title}, ${d.next.text}.` : null, end ?? '#BostonCollege #Fintech'),
      alt: `FOBC recap graphic. “${d.title}”, ${d.date.long}. What we covered: ${listOf(points.map(p => p[0].toLowerCase() + p.slice(1)))}.${d.materials ? ` Slides at ${d.materials.url}.` : ''}`,
      x: fits(join(`${d.title}, ${d.date.long}. What we covered: ${listOf(points.map(p => p[0].toLowerCase() + p.slice(1)))}.`, where, end), join(`What we covered on ${d.date.long}: ${d.title}.`, where, end)),
    };
  },
  portfolio(d, more, investing, counts) {
    const first = `${Cap(d.since.label)}, our educational portfolio has returned ${d.since.text} in ETH.`, path = `It began with ${d.start.text}, worth ${d.start.usd.text} then. It is now worth ${d.nav.text}, or ${d.nav.usd.text}.`;
    const spans = d.week && d.month ? `Past 7 days: ${d.week.text} in ETH. Past 30 days: ${d.month.text} in ETH. ` : '';
    return {
      caption: join(first, `Our mandate is to outperform ETH (Ethereum), so we measure the portfolio in ETH. ${path}`, `${versusCost(more, counts)}${d.rank ? ` We rank ${d.rank.text} DormDAO schools by return in ETH.` : ''}`,
        `${spans}The largest position is ${more.largest}.`, `As of ${d.asOf.text}. Every position, priced live: ${IG(d.url)}`, DISCLAIMER),
      alt: `Chart of FOBC’s educational portfolio as of ${d.asOf.text}. Return in ETH ${d.since.label}: ${d.since.text}, from ${d.start.text} (${d.start.usd.text}) to ${d.nav.text} (${d.nav.usd.text}). ${Cap(word(d.count))} positions by weight: ${d.positions.map(p => `${p.ticker} ${p.weight.text}`).join(', ')}.`,
      x: join(first, path, `As of ${d.asOf.text}: ${d.url}`, DISCLAIMER),
    };
  },
  asset(d) {
    const first = `${d.name} (${d.ticker}): ${d.sinceEntry.text} in ETH ${d.sinceEntry.label}. Our whole portfolio: ${d.book.since.text} in ETH ${d.book.since.label}.`, lesson = LESSONS.map(f => f(d)).find(Boolean), paid = `We paid ${d.cost.text} for this position. It is now worth ${d.worth.text}.`;
    return {
      caption: join(first, `${paid} ${lesson}`, `${d.what ? `${d.ticker} is ${lower(d.what)} ` : ''}${d.opened ? `We opened the position in ${d.opened}.` : ''}`.trim(), `As of ${d.asOf.text}. All ${d.book.count} positions, priced live: ${IG(d.url)}`, DISCLAIMER),
      alt: `${d.span ? `Chart of ${d.ticker}’s price in ETH over the 30 days to ${d.asOf.text}: between ${d.span.low.text} and ${d.span.high.text}, latest ${d.price.eth.text}.` : `${d.name} (${d.ticker}) as of ${d.asOf.text}.`} FOBC’s position is ${d.weight.text} of its portfolio. Its return in ETH ${d.sinceEntry.label}: ${d.sinceEntry.text}. The whole portfolio: ${d.book.since.text} in ETH ${d.book.since.label}.`,
      x: fits(join(first, `${paid} That is ${d.weight.text} of the portfolio.`, `As of ${d.asOf.text}: ${d.url}`, DISCLAIMER), join(first, paid, `As of ${d.asOf.text}: ${d.url}`, DISCLAIMER), join(first, `As of ${d.asOf.text}: ${d.url}`, DISCLAIMER)),
    };
  },
  movers(d, more, investing, counts) {
    const first = `Our educational portfolio in ETH: ${d.book.week.text} over the past 7 days, ${d.book.since.text} ${d.book.since.label}.`, top = d.positions[0], low = d.positions.at(-1);
    const range = `${Cap(more.counts.aheadThisWeek)}${also(counts.behindThisWeek, 'did worse')}. The range: ${top.week.text} (${top.ticker}) to ${low.week.text} (${low.ticker}).`;
    return {
      caption: join(first, range, `Since we bought them: ${versusCost(more, counts).replace(/^./, c => c.toLowerCase())}`, `As of ${d.asOf.text}. Every position, priced live: ${IG(d.url)}`, DISCLAIMER),
      alt: `Chart of FOBC’s ${word(d.positions.length)} positions, returns in ETH over the 7 days to ${d.asOf.text}: ${d.positions.map(p => `${p.ticker} ${p.week.text}`).join(', ')}. Whole portfolio, in ETH: ${d.book.week.text} for the week, ${d.book.since.text} ${d.book.since.label}.`,
      x: join(first.replace('educational portfolio', 'portfolio'), `${Cap(word(counts.aheadThisWeek))} of ${word(counts.positions)} positions did better than ETH${also(counts.behindThisWeek, 'did worse')}: from ${top.week.text} (${top.ticker}) to ${low.week.text} (${low.ticker}).`, `As of ${d.asOf.text}: ${d.url}`, DISCLAIMER),
    };
  },
  explainer(d) {
    const steps = d.steps.map(s => `${s.n}. ${s.title}: ${s.text[0].toLowerCase() + s.text.slice(1)}`.replace(/: (rOI|eTH|fOBC|dormDAO)/, (_, w) => `: ${w[0].toUpperCase()}${w.slice(1)}`)), end = d.disclaimer;
    return {
      caption: join(d.title, d.line, d.steps.map(s => `${s.n}. ${s.title}. ${s.text}`).join('\n'), `More: ${IG(d.url)}`, end),
      alt: `${d.title}, in ${d.steps.length} parts. ${d.steps.map(s => `${s.n}, ${s.title}: ${s.text}`).join(' ')}`,
      x: fits(join(`${d.title}:`, steps.join('\n'), d.url, end), join(`${d.title}: ${listOf(d.steps.map(s => s.title.toLowerCase()))}.`, d.line, d.url, end)),
    };
  },
  people(d) {
    return {
      caption: join(`Meet ${d.name}, ${d.role} at Fintech of Boston College.`, d.line, `Meet the rest of the board: ${IG(d.url)}`, '#BostonCollege #Fintech'),
      alt: `Portrait of ${d.name}, ${d.role} at Fintech of Boston College.`,
      x: join(`Meet ${d.name}, FOBC’s ${d.role}. ${d.line ?? ''}`.trim(), `Meet the rest of the board: ${d.url}`),
    };
  },
  recruit(d, more) {
    const seats = d.seats.length ? `Open board seats: ${listOf(d.seats)}.` : null;
    return {
      caption: join(`${d.title}.`, `Fintech of Boston College offers workshops, speakers, research, and a member-voted educational portfolio. It is open to full-time BC undergraduates, with no background required. Every event is open, so you can come before you join.`, seats, more.deadline ? `${more.deadline}.` : null, `Join the roster: ${IG(d.cta.url)}`, DISCLAIMER),
      alt: `FOBC graphic. “${d.title}.” ${d.line} ${d.points.join('. ')}.${seats ? ` ${seats}` : ''} Join the roster at ${d.cta.url}.`,
      x: join(`${d.title}: workshops, speakers, research, and a member-voted educational portfolio. Open to full-time BC undergraduates, no background required.`, `Join the roster: ${d.cta.url}`, DISCLAIMER),
    };
  },
  notice(d, more, investing) {
    const link = d.cta?.url, end = investing ? DISCLAIMER : null, dot = /[.?]$/.test(d.title) ? d.title : `${d.title}.`;
    return { caption: join(dot, d.line, link ? `${d.cta.text}: ${IG(link)}` : null, end), alt: `FOBC graphic. “${dot}” ${d.line ?? ''}${link ? ` ${link}.` : ''}`.trim(), x: join(dot, d.line, link ?? 'bcfintech.org', end) };
  },
};
export function plainWords(post) {
  const { caption, alt, x } = WORDS[post.data.type](post.data, post.more ?? {}, post.investing, post.counts);
  return { caption, alt, x, line: typeof post.data.line === 'string' ? post.data.line : null, takeaways: post.data.takeaways ?? null };
}
