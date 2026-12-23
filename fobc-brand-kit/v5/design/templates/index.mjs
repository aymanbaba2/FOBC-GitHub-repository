// FOBC v5 templates. render(data, { format, page, base }) returns a complete HTML document.
import { page as shell } from './page.mjs';
import { FORMATS, frame } from './frame.mjs';
import { event, reminder, change } from './event.mjs';
import { portfolio, portfolioPages, asset, assetPages, movers } from './book.mjs';
import { recap, recapPages, explainer, explainerPages, people, recruit, recruitPages, notice } from './club.mjs';

const ALL = ['feed', 'story', 'x'], one = () => 1;
export { FORMATS };
export const TEMPLATES = {
  event: { label: 'Event', formats: ALL, pages: one, draw: event },
  reminder: { label: 'Reminder', formats: ALL, pages: one, draw: reminder },
  change: { label: 'Schedule change', formats: ALL, pages: one, draw: change },
  recap: { label: 'Recap', formats: ALL, pages: recapPages, draw: recap },
  portfolio: { label: 'The whole book', formats: ALL, pages: portfolioPages, draw: portfolio },
  asset: { label: 'One holding', formats: ALL, pages: assetPages, draw: asset },
  movers: { label: 'Week in the book', formats: ALL, pages: one, draw: movers },
  explainer: { label: 'How it works', formats: ALL, pages: explainerPages, draw: explainer },
  people: { label: 'Who runs this', formats: ALL, pages: one, draw: people },
  recruit: { label: 'Join', formats: ALL, pages: recruitPages, draw: recruit },
  notice: { label: 'Notice', formats: ALL, pages: one, draw: notice },
};

export function render(data, { format, page = 1, base } = {}) {
  const t = TEMPLATES[data?.type];
  if (!t) throw new Error(`Unknown post type "${data?.type}". Use one of: ${Object.keys(TEMPLATES).join(', ')}.`);
  const F = frame(format), count = t.pages(data, format);
  if (page < 1 || page > count) throw new Error(`${data.type} has ${count} ${format} page(s); page ${page} was asked for.`);
  return shell({ w: F.w, h: F.h, base, body: t.draw(data, F, base, page), title: data.title || data.name || data.series || t.label });
}
