// Dates and figures, printed one way everywhere. Every number a reader sees is formatted here,
// never by the model. A day is a plain "YYYY-MM-DD" string, so this Mac's own time zone never matters.
export const TZ = 'America/New_York';
export const DISCLAIMER = 'Educational portfolio. Not investment advice.';

const nf = options => { const f = new Intl.NumberFormat('en-US', options); return n => f.format(n).replace(/-/g, '−'); };
const money = digits => nf({ style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits });
const percent = sign => nf({ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1, ...(sign ? { signDisplay: 'exceptZero' } : {}) });
const usd2 = money(2), usd4 = money(4), tiny = nf({ style: 'currency', currency: 'USD', maximumSignificantDigits: 3 });
export const usd = money(0);
export const pct = percent(true);
export const share = percent(false);
export const price = n => (n >= 1 ? usd2 : n >= 0.01 ? usd4 : tiny)(n);
const eth2 = nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 }), ethWhole = nf({ maximumFractionDigits: 2 }), eth3 = nf({ minimumSignificantDigits: 3, maximumSignificantDigits: 3 });
export const eth = n => `${eth2(n)} ETH`; // what a position or the whole book is worth
export const ethStart = n => `${ethWhole(n)} ETH`; // what it began with: "40 ETH"
export const ethEach = n => `${eth3(n)} ETH`; // the price of one token
// value is for drawing, text is for printing. A figure we don't have is null, and is left out.
export const figure = (value, text, more) => typeof value === 'number' && Number.isFinite(value)
  ? { value: Number(value.toPrecision(8)), text: text(value), ...more } : null;

const clock = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
const dayIn = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
const utc = (date, options) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
export const today = (now = new Date()) => dayIn.format(now);
export const timeOf = (now = new Date()) => clock.format(now).replace(/\u202f/g, ' ');
export const minutesOf = (now = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).formatToParts(now).map(x => [x.type, x.value])); return +p.hour * 60 + +p.minute; };
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const daysFrom = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
export const weekday = date => new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 is Sunday
export const monday = date => addDays(date, -((weekday(date) + 6) % 7));
export const longDate = date => utc(date, { month: 'long', day: 'numeric', year: 'numeric' });
export const monthYear = date => (date ? utc(date, { month: 'long', year: 'numeric' }) : null);
export const day = iso => ({
  iso, weekday: utc(iso, { weekday: 'long' }), month: utc(iso, { month: 'long' }), day: String(+iso.slice(8)), year: iso.slice(0, 4),
  short: utc(iso, { weekday: 'short', month: 'short', day: 'numeric' }), long: utc(iso, { weekday: 'long', month: 'long', day: 'numeric' }),
});
export const asOf = when => { const t = new Date(when), d = today(t); return { iso: t.toISOString(), text: longDate(d), short: utc(d, { month: 'short', day: 'numeric', year: 'numeric' }), time: `${timeOf(t)} ET` }; };
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const word = n => WORDS[n] ?? String(n);
export const numberOf = w => { const i = WORDS.indexOf(String(w).toLowerCase().replace(/^none$/, 'zero')); return i >= 0 ? i : /^\d+$/.test(w) ? +w : null; };
export const Cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const listOf = items => items.length < 2 ? items.join('') : items.length === 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
