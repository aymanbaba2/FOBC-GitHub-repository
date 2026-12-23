// The portfolio figures, and what /api/book is allowed to say.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
const require = createRequire(import.meta.url);
const { compute, parseComposition, parseLeaderboard, settleRank } = require("../../api/_lib/book-source.js");
const saved = require("../../api/_lib/book-snapshot.json");
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

// Started with 10 ETH at $2,000. ETH has halved since, so 16 ETH is a loss in dollars and a gain in ETH.
const read = {
  asOf: "2026-12-23T18:00:00Z", positionsAsOf: "2026-12-23T18:00:00Z", live: true, sheetLive: true,
  invested: 20000, investedEth: 10, opened: "2024-10-01", ethNow: 1000, ethChange24h: 0.05,
  positions: [
    { ticker: "ETH", name: "Ethereum", id: "ethereum", tokens: 2, costEth: 2, entry: 2000, opened: "2024-10-01", lots: 1, sheetPrice: 990, price: 1000, change24h: 0.05, live: true },
    { ticker: "HYPE", name: "Hyperliquid", id: "hyperliquid", tokens: 200, costEth: 4, entry: 40, opened: "2025-03-06", lots: 1, sheetPrice: 69, price: 70, change24h: 0.026, live: true },
  ],
  standing: { rank: 2, schools: 17 }, unknown: [],
};

test("every return is measured in ETH: worth in ETH against cost in ETH", () => {
  const b = compute(read), [hype, eth] = b.positions;
  assert.deepEqual([b.nav, b.navEth, b.investedEth], [16000, 16, 10]);
  near(b.ret, 0.6); // −20% in dollars: that number is nowhere in the answer
  assert.ok(!Object.values(b).some(v => typeof v === "number" && Math.abs(v + 0.2) < 1e-9));
  assert.deepEqual([hype.ticker, hype.valueEth, hype.weight], ["HYPE", 14, 0.875]);
  near(hype.roi, 2.5);
  near(hype.change24h, 1.026 / 1.05 - 1);
  assert.deepEqual([eth.valueEth, eth.roi, eth.change24h], [2, 0, 0]);
});
test("a losing book shows its loss, and what can't be known is left empty", () => {
  near(compute({ ...read, ethNow: 4000, positions: read.positions.map(p => (p.ticker === "ETH" ? { ...p, price: 4000 } : p)) }).ret, -0.45);
  const [hype] = compute({ ...read, positions: read.positions.map(p => ({ ...p, costEth: p.ticker === "ETH" ? 2 : null })) }).positions;
  assert.deepEqual([hype.costEth, hype.roi], [null, null]);
  const dark = compute({ ...read, ethNow: null, ethChange24h: null });
  assert.deepEqual([dark.navEth, dark.ret, dark.positions.find(p => p.ticker === "HYPE").change24h], [null, null, null]);
});
test("a rank below fifth is left out entirely, and no leaderboard means no rank", () => {
  assert.deepEqual([compute(read).rank, compute(read).schools], [2, 17]);
  assert.deepEqual([compute({ ...read, standing: { rank: 5, schools: 17 } }).rank, compute({ ...read, standing: { rank: 6, schools: 17 } }).rank, compute({ ...read, standing: { rank: 6, schools: 17 } }).schools], [5, null, null]);
  assert.equal(compute({ ...read, standing: null }).rank, null);
});

const school = (name, usd, eth) => [null, name, "#ERROR!", null, usd, eth];
const board = (...rows) => [[null, "Member School Leaderboard (2025-2026)"], school("Boston College", 0.9, 0.9), [null, null], [null, "Member School Leaderboard (Since Inception)"], [null, "Sub DAO"], ...rows, [null, null], school("Below the table", 9, 9)];
test("our place is by return in ETH, not in dollars, and nothing about another school is kept", () => {
  const seen = parseLeaderboard(board(school("One", -0.4, 0.6), school("Boston College", -0.2, 0.4), school("Two", -0.5, 0.39)));
  assert.deepEqual(seen, { rank: 2, schools: 3, missing: 0 });
  assert.equal(parseLeaderboard([[null, "Something else"]]), null);
  assert.equal(parseLeaderboard(board(school("One", -0.4, 0.6), school("Boston College", null, "#ERROR!"))), null);
});
test("a school without a return never flatters us", () => {
  const seen = parseLeaderboard(board(school("One", null, null), school("Boston College", -0.6, -0.1), school("Two", -0.7, -0.3)));
  assert.deepEqual(seen, { rank: 1, schools: 3, missing: 1 });
  assert.deepEqual(settleRank(seen, { rank: 2, schools: 3 }), { rank: 2, schools: 3 }, "the last full ranking stands");
  assert.equal(settleRank(seen, null), null, "no full ranking to go by");
  assert.equal(settleRank({ rank: 3, schools: 17, missing: 1 }, { rank: 2, schools: 17 }), null, "somebody has passed us since");
  assert.deepEqual(settleRank({ rank: 4, schools: 17, missing: 0 }, { rank: 2, schools: 17 }), { rank: 4, schools: 17 });
  assert.equal(settleRank(null, { rank: 2, schools: 17 }), null);
});

const row = (ticker, price, tokens, opened, cost, entry) => { const r = Array(18).fill(null); r[1] = ticker; r[2] = price; r[3] = tokens; r[7] = opened; r[11] = cost; r[17] = entry; return r; };
const label = (name, value) => [null, name, null, null, value];
const sheet = (...rows) => [label("Invested Capital (ETH)", 40), label("Invested Capital (USD)", 1000), label("Sub DAO Opening", 45566), label("Liquid Positions"), label("Position"), ...rows, row(null)];
test("several purchases of one ticker become one position: cost adds up, entry is weighted", () => {
  const c = parseComposition(sheet(row("ENA", 0.2, 100, "2025/2/10", 6, 0.4), row("ENA", 0.2, 300, "2025/1/5", 2, 0.2), row("ETH", 1000, 7, "2024/10/01", null, 2000), row("SOL", 60, 5, "2024/10/30", null, 175)));
  assert.deepEqual([c.investedEth, c.positions.map(p => [p.ticker, p.tokens, p.costEth, p.opened])], [40, [["ENA", 400, 8, "2025-01-05"], ["ETH", 7, 7, "2024-10-01"], ["SOL", 5, null, "2024-10-30"]]]);
  near(c.positions[0].entry, 0.25);
  assert.throws(() => parseComposition([label("Something else")]), /unexpected sheet layout/);
  assert.throws(() => parseComposition(sheet(row("ENA", 0.2, 100, "2025/2/10", 6, 0.4)).slice(1)), /unexpected sheet layout/, "a book without its ETH can't be measured");
});
test("the saved positions the API falls back on are complete", () => {
  assert.ok(saved.positions.length > 0 && saved.invested > 0 && saved.investedEth > 0 && !Number.isNaN(Date.parse(saved.readAt)));
  for (const p of saved.positions) assert.ok(p.ticker && p.tokens > 0 && p.costEth > 0 && p.entry > 0 && p.sheetPrice > 0, p.ticker);
  assert.ok(saved.standing === null || (saved.standing.rank >= 1 && Object.keys(saved.standing).length === 2));
});

test("the page turns down an answer that has no ETH figures, whose percentages would be dollar ones", async () => {
  const load = readFileSync(new URL("../../public/book.js", import.meta.url), "utf8").match(/async function load\(\) \{[\s\S]*?\n  \}/)[0];
  const given = answer => vm.runInNewContext(`(${load})`, { AbortSignal, fetch: async () => ({ ok: true, json: async () => answer }) })();
  const { investedEth, navEth, ...dollars } = compute(read);
  assert.equal((await given({ ...dollars, investedEth, navEth })).navEth, 16);
  await assert.rejects(given({ ...dollars, ret: -0.2 }), /book shape/);
});

// ---- the two sources, with the network played by the test

const quote = (usd, change = 1) => ({ usd, usd_24h_change: change });
// loadBook in a copy of the module of its own: it remembers its last good reads between calls.
async function withNetwork({ sheet: answer, coingecko }, run) {
  const file = require.resolve("../../api/_lib/book-source.js"), real = globalThis.fetch, calls = { sheet: 0, coingecko: 0 };
  delete require.cache[file];
  const fresh = require(file);
  globalThis.fetch = async url => {
    const which = String(url).includes("coingecko") ? "coingecko" : "sheet";
    return (which === "sheet" ? answer : coingecko)(++calls[which], url);
  };
  try { return await run(fresh, calls); } finally { globalThis.fetch = real; delete require.cache[file]; require(file); }
}
const never = () => new Promise(() => {}), down = async () => { throw new Error("offline"); };
const priced = n => ({ ok: true, json: async () => Object.fromEntries(saved.positions.map(p => [p.id, quote(p.ticker === "ETH" ? 2000 : n)])) });

test("a sheet that doesn't answer in time still gets live prices, on the saved positions", async () => {
  await withNetwork({ sheet: never, coingecko: async () => priced(3) }, async ({ loadBook, compute }) => {
    const book = compute(await loadBook({ patience: 30 }));
    assert.deepEqual([book.live, book.sheetLive, book.rank], [true, false, null]);
    assert.equal(book.positionsAsOf, saved.readAt);
    assert.ok(Date.now() - Date.parse(book.asOf) < 5000, "the time shown is the prices' own");
    assert.deepEqual(book.positions.map(p => p.ticker).sort(), saved.positions.map(p => p.ticker).sort());
    for (const p of book.positions) assert.equal(p.price, p.ticker === "ETH" ? 2000 : 3);
  });
});
test("a request CoinGecko turns down is made again, and then the last good prices stand", async () => {
  await withNetwork({ sheet: down, coingecko: async n => (n === 1 ? { ok: false, status: 429 } : n === 2 ? priced(3) : { ok: false, status: 429 }) }, async ({ loadBook }, calls) => {
    const first = await loadBook({ patience: 30 });
    assert.deepEqual([first.live, calls.coingecko], [true, 2]);
    const second = await loadBook({ patience: 30 });
    assert.deepEqual([second.live, second.asOf, second.ethNow, calls.coingecko], [true, first.asOf, 2000, 4], "with the time they were read at");
  });
});
test("prices older than ten minutes are not called live", async () => {
  await withNetwork({ sheet: down, coingecko: async n => (n === 1 ? priced(3) : { ok: false, status: 429 }) }, async ({ loadBook }) => {
    const now = Date.now;
    await loadBook({ patience: 30 });
    try { Date.now = () => now() + 11 * 60e3; const late = await loadBook({ patience: 30 }); assert.deepEqual([late.live, late.asOf], [false, saved.readAt]); } finally { Date.now = now; }
  });
});

// ---- the page, with its clock and its network played by the test

function openPage(answers) {
  const timers = [], shown = [], listeners = {}, state = { hidden: false, asked: 0 };
  const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, append() {}, querySelector: () => el() });
  const document = {
    get hidden() { return state.hidden; }, getElementById: () => null, querySelector: () => null,
    querySelectorAll: sel => (sel === "[data-book=nav]" ? [{ set textContent(t) { shown.push(t); } }] : []),
    addEventListener: (name, fn) => { listeners[name] = fn; }, createElement: el,
  };
  const context = {
    document, window: { dispatchEvent() {} }, CustomEvent: class {}, AbortSignal, Date, Intl, matchMedia: () => ({ matches: false }),
    fetch: async () => { const book = answers[Math.min(state.asked++, answers.length - 1)]; if (!book) throw new Error("offline"); return { ok: true, json: async () => book }; },
    setTimeout: (fn, ms) => timers.push({ fn, ms }), clearTimeout() {},
  };
  vm.runInNewContext(readFileSync(new URL("../../public/book.js", import.meta.url), "utf8"), context);
  const settle = () => new Promise(done => setImmediate(() => setImmediate(done)));
  return { timers, shown, state, settle, async tick() { timers.at(-1).fn(); await settle(); }, async show() { listeners.visibilitychange(); await settle(); } };
}
const ago = (ms, navEth) => { const b = compute(read); return { ...b, navEth, asOf: new Date(Date.now() - ms).toISOString() }; };

test("an open page asks for new prices every minute, and stops while it is out of view", async () => {
  const page = openPage([ago(30e3, 16), ago(1e3, 17), ago(0, 18)]);
  await page.settle();
  assert.deepEqual([page.state.asked, page.shown, page.timers.at(-1).ms], [1, ["16.00"], 60e3]);
  await page.tick();
  assert.deepEqual([page.state.asked, page.shown.at(-1)], [2, "17.00"]);
  page.state.hidden = true;
  await page.tick();
  assert.equal(page.state.asked, 2, "nobody is looking");
  page.state.hidden = false;
  await page.show();
  assert.deepEqual([page.state.asked, page.shown.at(-1)], [3, "18.00"], "back at the tab: at once");
});
test("an old copy, or no answer, is asked about again within seconds, then once a minute", async () => {
  const stale = openPage([ago(3600e3, 16), ago(1e3, 17)]);
  await stale.settle();
  assert.deepEqual([stale.shown, stale.timers.at(-1).ms], [["16.00"], 5e3]);
  await stale.tick();
  assert.deepEqual([stale.shown.at(-1), stale.timers.at(-1).ms], ["17.00", 60e3]);
  const dark = openPage([null]);
  await dark.settle();
  for (let i = 0; i < 3; i++) await dark.tick();
  assert.deepEqual(dark.timers.map(t => t.ms), [5e3, 10e3, 20e3, 60e3]);
});
