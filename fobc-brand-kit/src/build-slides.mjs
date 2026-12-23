// Build both slide templates into slides/: the master (every layout once, with
// placeholder guidance) and the four-slide event promotion deck.
// From the fobc-brand-kit folder: npm install && npm run build:slides
// Both files are overwritten. Never edit them in place; copy one first (see guides/slides.md).
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createDeck } from './slide-theme.mjs';

const slides = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'slides');

const deck = createDeck({ title: '[Deck title]', series: '[Series · Workshop / Speaker / Pitch]', date: '[Month Day, Year]' });

deck.cover({ title: '[Deck title]', accent: '[Short accent line.]', kicker: '[Series · Session type]', meta: '[Month Day, Year] · [Presenter name]',
  note: 'Cover. Keep the title under ~24 characters per line; the accent line is set in maroon, never italic.' });
deck.agenda({ items: ['[First section]', '[Second section]', '[Third section]', '[Q&A and next steps]'] });
deck.section({ number: 1, title: '[Section title]', accent: '[Optional accent.]', note: 'Section. The Roman numeral and the risen Index bar follow the section number.' });
deck.content({ kicker: '[Kicker]', title: '[One-line claim this slide proves]', body: ['[Point one, one line if possible]', '[Point two]', '[Point three]'],
  aside: '[Optional margin note: a definition, a source, or the question to ask.]', note: 'Content. Lead with the claim. Three points maximum.' });
deck.twoColumn({ kicker: '[Kicker]', title: '[Compare two things]', left: { label: '[What exists]', body: '[Two or three sentences.]' },
  right: { label: '[What changes]', body: '[Two or three sentences.]' }, takeaway: '[The one sentence to remember.]' });
deck.stats({ kicker: '[Kicker]', title: '[What the numbers say]', items: [{ value: '[00%]', label: '[What this measures]' }, { value: '[$0.0B]', label: '[What this measures]' }, { value: '[00×]', label: '[What this measures]' }],
  source: '[Cite every number]' });
deck.table({ kicker: '[Kicker]', title: '[Table title]', head: ['Asset', 'Units', 'Price', '24h'],
  rows: [['[Name]', '[0.00]', '[$0.00]', '+0.0%'], ['[Name]', '[0.00]', '[$0.00]', '−0.0%'], ['[Name]', '[0.00]', '[$0.00]', '+0.0%']], source: '[Data source and date]',
  note: 'Table. Values starting with + or − are colored green or red automatically.' });
deck.allocation({ title: '[The portfolio, as of Month Day]', rows: [
  { ticker: '[TKR]', name: '[Asset name]', weight: 34, value: '$0,000', roi: '+0.0%' },
  { ticker: '[TKR]', name: '[Asset name]', weight: 22, value: '$0,000', roi: '+0.0%' },
  { ticker: '[TKR]', name: '[Asset name]', weight: 16, value: '$0,000', roi: '−0.0%' },
  { ticker: '[TKR]', name: '[Asset name]', weight: 12, value: '$0,000', roi: '+0.0%' },
  { ticker: '[TKR]', name: '[Asset name]', weight: 9, value: '$0,000', roi: '−0.0%' },
  { ticker: '[TKR]', name: '[Asset name]', weight: 7, value: '$0,000', roi: '+0.0%' },
], total: '$00,000', source: 'DormDAO sheet and CoinGecko, [date]. Educational; not investment advice.',
  note: 'Allocation. Copy the rows from bcfintech.org/portfolio on the day; weights sort the rows and size the bars. Returns are in ETH; dollars are only values.' });
deck.statement({ text: '[A single sentence worth', accent: 'pausing on.]', attribution: '[Optional attribution]' });
deck.speaker({ name: '[Speaker name]', role: '[Approved role]', org: '[Organization]', topic: '[The question we will explore.]', bio: '[Two-sentence approved bio.]' });
deck.quote({ quote: '[A short, approved quote from the speaker or source.]', name: '[Name]', role: '[Role, Organization]' });
deck.closing({ cta: 'bcfintech.org/events', secondary: 'contact@bcfintech.org · x.com/Fintech_BC', qr: path.join(slides, 'assets', 'events-qr.png') });

console.log(await deck.save(path.join(slides, 'FOBC-Master-Template.pptx')));

const promo = createDeck({ title: '[Campaign or event title]', series: 'Fintech of Boston College', date: '[Date · Time · Location]' });

promo.cover({ title: '[Campaign or event title]', accent: '[One-sentence reason to care.]', kicker: 'Upcoming event', meta: '[Weekday, Month Day · Time ET · Location]',
  note: 'Replace every bracket. Confirm every field with the event owner before sharing.' });
promo.table({ kicker: 'Make the next step clear', title: '[Event title]', head: ['Detail', 'Value'],
  rows: [['When', '[Weekday, Month Day · Time + timezone]'], ['Where', '[Building + room or virtual access]'], ['Format', '[Speaker conversation / workshop / pitch]'], ['Register', '[Verified link or profile instruction]']] });
promo.speaker({ name: '[Speaker name]', role: '[Approved role]', org: '[Organization]', topic: '[One concrete topic or question.]', bio: '[Short approved bio or session description.]' });
promo.closing({ title: 'Start with a meeting.', accent: 'Bring your questions.', cta: '[Verified RSVP destination]', secondary: 'Fintech of Boston College · bcfintech.org' });

console.log(await promo.save(path.join(slides, 'FOBC-Event-Promo-Template.pptx')));
