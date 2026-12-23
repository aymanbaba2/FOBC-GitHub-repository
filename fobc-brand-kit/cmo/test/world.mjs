// Shared pieces for the tests: the real plan, an empty log, and meetings made up for the purpose.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), json = p => JSON.parse(readFileSync(path.resolve(here, p), 'utf8'));
export const KIT = path.resolve(here, '../..');
export const policy = json('../../v5/strategy/policy.json'), plan = json('../plan.json'), examples = json('../../v5/strategy/examples.json');
export const library = { holdings: json('../library/holdings.json'), notices: json('../library/notices.json'), explainers: json('../library/explainers.json') };
export const fixture = name => json(`../../v5/fixtures/${name}.json`);
export const HOLDINGS = ['HYPE', 'ETH', 'DRV', 'ENA', 'TAO', 'SOLO', 'SOL', 'GRASS'];
export const officers = ['Ayman Baba', 'Nicholas Sarubbe', 'Daniel Connelly', 'Jack Brogan', 'Jack Houck'].map(name => ({ name, role: 'Officer', bio: `${name.split(' ')[0]} studies finance.`, photo: null }));
export const world = (more = {}) => ({ policy, plan, log: [], events: [], materials: [], holdings: HOLDINGS, explainers: library.explainers, officers, settings: {}, ...more });
export const meeting = (id, date, more = {}) => ({ id, title: `Meeting ${id}`, date, startsAt: `${date}T17:30:00-05:00`, endsAt: `${date}T18:30:00-05:00`, time: { start: '5:30 PM', end: '6:30 PM', text: '5:30–6:30 PM ET' }, room: 'Devlin 026', online: false, role: 'FOBC general meeting · Markets', about: ['A made-up meeting for a test. Open to every BC student.'], note: '', cancelled: null, rsvp: null, hides: true, ...more });
export const posted = (series, date, ref = null, more = {}) => ({ id: `${date}-${series}`, at: `${date}T17:00:00Z`, date, series, ref, status: 'posted', channels: policy.series.find(s => s.id === series).formats, ...more });
// A made-up book: three positions worth 10 ETH at $10 each, bought with 12.44 ETH ($140).
export const book = (more = {}) => {
  const row = (ticker, name, value, roi, week, month) => ({ ticker, name, id: name.toLowerCase(), opened: '2025-03-10', price: value, value, valueEth: value / 10, costEth: value / 10 / (1 + roi), weight: value / 100, roi, week, month });
  return { asOf: new Date().toISOString(), live: true, sheetLive: true, by: 'site', failed: null, opened: '2024-10-01', invested: 140, investedEth: 12.4378, nav: 100, navEth: 10, ethNow: 10, ret: -0.196, rank: 2, schools: 17, unknown: [], week: 0.116, month: -0.043,
    positions: [row('HYPE', 'Hyperliquid', 60, 3.4, 0.09, 0.02), row('ETH', 'Ethereum', 25, 0, 0, 0), row('GRASS', 'Grass', 15, -0.9, 0.0001, -0.24)], ...more };
};
