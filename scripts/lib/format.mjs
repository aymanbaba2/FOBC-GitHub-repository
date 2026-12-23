// Figures as the site prints them. public/book.js carries the same rules for the browser;
// scripts/test/format.test.mjs checks that the two agree.
const nf = options => { const f = new Intl.NumberFormat("en-US", options); return n => f.format(n).replace(/-/g, "−"); };
const dollars = digits => ({ style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });
const usd2 = nf(dollars(2)), usd4 = nf(dollars(4));
const units2 = nf({ maximumFractionDigits: 2 }), units4 = nf({ maximumFractionDigits: 4 });

export const usd = nf(dollars(0));
export const pct = nf({ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });
export const price = n => (n < 1 ? usd4 : usd2)(n);
export const units = n => (n < 100 ? units4 : units2)(n);
export const eth = nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 }); // an amount of ETH; the page adds the unit
