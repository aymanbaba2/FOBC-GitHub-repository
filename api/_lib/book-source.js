// The portfolio's two sources, read server-side: the DormDAO sheet (composition) and
// CoinGecko (prices). Shared by api/book.js (live, cached at the edge) and
// scripts/build-site.mjs --refresh-snapshot (the fallback baked into the pages).
// The book was started with ETH and its mandate is to outperform ETH, so every percentage here
// is measured in ETH. Dollars are only ever a price or a value.
// CommonJS so the Vercel function and the Node scripts can both load it.
"use strict";
// The composition as of the last --refresh-snapshot. The sheet is slow or down now and then;
// positions change a few times a semester, so saved positions at live prices beat an error.
const saved = require("./book-snapshot.json");

const SHEET = "1wA8KoPlhZ1YYv6auM5yYlzjYCBRnG9en9i_qLsrlVZs";
const BC_TAB = "1881531246";
const LEADERBOARD_TAB = "1652810239";

// Curated: ticker → CoinGecko id and display name. A ticker missing here is shown by its
// ticker alone and priced from the sheet, and listed in the response's `unknown` so an
// officer adds it. Never resolved from a symbol search: symbols collide (SOLO has four).
const TICKERS = {
  ETH: ["ethereum", "Ethereum"],
  GRASS: ["grass", "Grass"],
  SOL: ["solana", "Solana"],
  TAO: ["bittensor", "Bittensor"],
  ENA: ["ethena", "Ethena"],
  HYPE: ["hyperliquid", "Hyperliquid"],
  SN62: ["ridges-ai", "Ridges AI"],
  DRV: ["derive", "Derive"],
  SOLO: ["solomon", "Solomon"], // confirmed by the club, Oct 2026
};

async function gviz(gid, range, timeoutMs) {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:json&headers=0&gid=${gid}&range=${range}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`sheet ${res.status}`);
  const text = await res.text();
  const m = text.match(/setResponse\(([\s\S]*)\);?\s*$/);
  const json = m && JSON.parse(m[1]);
  if (!json || json.status !== "ok") throw new Error("sheet error");
  return json.table.rows.map(r => r.c.map(c => (c && c.v != null ? c.v : null)));
}

const serialDate = n => new Date(Date.UTC(1899, 11, 30) + n * 864e5).toISOString().slice(0, 10);
const isoDate = s => { const m = String(s || "").match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/); return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null; };

// Layout of the BOSTON COLLEGE tab: labels in column B, values in column E; positions start
// two rows under "Liquid Positions": ticker B, price C, tokens D, opened H, cost in ETH L, entry R.
function parseComposition(rows) {
  const find = label => rows.findIndex(r => String(r[1] || "").trim() === label);
  const invested = Number(rows[find("Invested Capital (USD)")]?.[4]);
  const investedEth = Number(rows[find("Invested Capital (ETH)")]?.[4]);
  const openedSerial = Number(rows[find("Sub DAO Opening")]?.[4]);
  const start = find("Liquid Positions") + 2;
  const lots = [];
  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    const ticker = String(r[1] || "").trim().toUpperCase();
    if (!ticker || /positions/i.test(ticker)) break;
    // ETH costs itself, and the sheet leaves its cost blank. Any other blank stays unknown.
    const tokens = Number(r[3]), costEth = ticker === "ETH" ? tokens : Number(r[11]) || null;
    lots.push({ ticker, tokens, sheetPrice: Number(r[2]), costEth, entry: Number(r[17]), opened: isoDate(r[7]) });
  }
  if (!lots.length || !(invested > 0) || !(investedEth > 0)) throw new Error("unexpected sheet layout");
  // One row per ticker: tokens and cost add up, entry is token-weighted, opened is the first lot.
  const byTicker = new Map();
  for (const l of lots) {
    const p = byTicker.get(l.ticker);
    if (!p) { byTicker.set(l.ticker, { ...l, lots: 1 }); continue; }
    const tokens = p.tokens + l.tokens;
    p.entry = tokens > 0 ? (p.entry * p.tokens + l.entry * l.tokens) / tokens : p.entry;
    p.tokens = tokens;
    p.costEth = p.costEth && l.costEth ? p.costEth + l.costEth : null;
    p.sheetPrice = l.sheetPrice || p.sheetPrice;
    p.opened = [p.opened, l.opened].filter(Boolean).sort()[0] || null;
    p.lots += 1;
  }
  const positions = [...byTicker.values()].map(p => {
    const [id, name] = TICKERS[p.ticker] || [null, p.ticker];
    return { ticker: p.ticker, name, id, tokens: p.tokens, costEth: p.costEth, entry: p.entry, opened: p.opened, lots: p.lots, sheetPrice: p.sheetPrice };
  });
  return { invested, investedEth, opened: openedSerial ? serialDate(openedSerial) : null, positions };
}

// BC's place among the DormDAO schools by return in ETH since each one started: column F, which
// is what DormDAO ranks by. Counted here because the sheet's own Rank column fails for everyone
// as soon as one school's return does. Only our place, the number of schools and the number
// without a return are kept: nothing about any other school.
function parseLeaderboard(rows) {
  const head = rows.findIndex(r => /Leaderboard \(Since Inception\)/.test(String(r[1] || "")));
  const table = [];
  for (let i = head + 2; head >= 0 && rows[i]?.[1]; i++) table.push(rows[i]);
  const known = table.filter(r => typeof r[5] === "number"), ours = known.find(r => /boston college/i.test(r[1]))?.[5];
  if (ours == null) return null;
  return { rank: 1 + known.filter(r => r[5] > ours).length, schools: table.length, missing: table.length - known.length };
}
// A school without a return could belong above us or below us. The last full ranking then stands
// for as long as it is still possible; when it isn't, there is no rank.
function settleRank(seen, known) {
  if (!seen?.missing) return seen && { rank: seen.rank, schools: seen.schools };
  return known && known.rank >= seen.rank && known.rank <= seen.rank + seen.missing ? { rank: known.rank, schools: seen.schools } : null;
}

let lastQuotes = null; // this server instance's last good prices
const QUOTES_TTL = 10 * 60e3;

// Live prices, and when they were read. CoinGecko now and then turns down a request from a shared
// server address, so a failed one is tried again; after that the last good prices stand for ten
// minutes, with their own time. null when there are none.
async function prices(ids, timeoutMs = 5000) {
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=usd&include_24hr_change=true`;
  for (const pause of [0, 800]) {
    if (pause) await new Promise(done => setTimeout(done, pause));
    try {
      const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`coingecko ${res.status}`);
      return (lastQuotes = { quotes: await res.json(), at: new Date().toISOString() });
    } catch { /* once more, then the last good ones */ }
  }
  return lastQuotes && Date.now() - Date.parse(lastQuotes.at) < QUOTES_TTL ? lastQuotes : null;
}

let lastRead = null; // this server instance's last good read of the sheet
const SHEET_TTL = 10 * 60e3; // positions change a few times a semester; prices are read every time

// Composition and standings. Google can take 10 to 20 seconds to open a sheet nobody has read
// lately (measured December 2026), so this waits `patience` ms and then answers from the last
// good read, this instance's or the one saved in the repository, with sheetLive: false.
async function readSheet({ patience, fallback }) {
  if (fallback && lastRead && Date.now() - Date.parse(lastRead.readAt) < SHEET_TTL) return { ...lastRead, sheetLive: true };
  const limit = Math.max(patience + 8000, 20000); // a read that finishes after we stop waiting still serves the next request
  const read = Promise.all([
    gviz(BC_TAB, "A1:R40", limit).then(parseComposition),
    gviz(LEADERBOARD_TAB, "A1:H60", limit).then(parseLeaderboard).catch(() => null),
  ]).then(([composition, standing]) => (lastRead = { ...composition, standing: standing ? settleRank(standing, lastRead?.standing || saved.standing) : lastRead?.standing || null, readAt: new Date().toISOString() }));
  read.catch(() => {});
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`the sheet did not answer within ${patience / 1000} s`)), patience); });
  try {
    return { ...(await Promise.race([read, late])), sheetLive: true };
  } catch (error) {
    if (!fallback) throw error;
    return { ...(lastRead || { ...saved, standing: null }), sheetLive: false };
  } finally { clearTimeout(timer); }
}

// Everything read, unprocessed. Prices and positions are asked for at the same time, and prices are
// what a visitor is waiting for: a sheet that is slow to open gets four seconds. Without CoinGecko
// the sheet's own prices stand in, with live: false. Throws only when fallback is false and the
// sheet can't be read.
async function loadBook({ patience = 4000, fallback = true } = {}) {
  const [sheet, answer] = await Promise.all([readSheet({ patience, fallback }), prices(Object.values(TICKERS).map(([id]) => id))]);
  const quotes = answer?.quotes ?? null;
  const positions = sheet.positions.map(p => {
    const q = p.id && quotes ? quotes[p.id] : null;
    const live = typeof q?.usd === "number";
    return { ...p, price: live ? q.usd : p.sheetPrice, change24h: typeof q?.usd_24h_change === "number" ? q.usd_24h_change / 100 : null, live };
  });
  const eth = positions.find(p => p.ticker === "ETH"), quote = quotes?.ethereum;
  return {
    asOf: answer?.at ?? sheet.readAt,
    positionsAsOf: sheet.readAt,
    live: !!quotes,
    sheetLive: sheet.sheetLive,
    invested: sheet.invested,
    investedEth: sheet.investedEth,
    opened: sheet.opened,
    ethNow: typeof quote?.usd === "number" ? quote.usd : eth ? eth.sheetPrice : null,
    ethChange24h: typeof quote?.usd_24h_change === "number" ? quote.usd_24h_change / 100 : null,
    positions,
    standing: sheet.standing,
    unknown: positions.filter(p => !p.id).map(p => p.ticker),
  };
}

// Pure: the figures everything prints, from what loadBook read. This is what /api/book returns
// and what is stamped into the pages. ret, roi and change24h are in ETH: what something is worth
// in ETH against what it cost, or was worth, in ETH. ETH itself is therefore always at zero.
// A figure that can't be worked out is null, never estimated from dollars.
const SHOW_RANK_AT_OR_ABOVE = 5;
function compute(book) {
  const { ethNow, investedEth } = book;
  const inEth = usd => (ethNow > 0 ? usd / ethNow : null);
  const gain = (now, before) => (now != null && before > 0 ? now / before - 1 : null);
  const nav = book.positions.reduce((sum, p) => sum + p.tokens * p.price, 0), navEth = inEth(nav);
  const positions = book.positions.map(p => {
    const value = p.tokens * p.price, eth = p.ticker === "ETH", valueEth = eth ? p.tokens : inEth(value);
    const change = p.change24h == null ? null : eth ? 0 : book.ethChange24h == null ? null : (1 + p.change24h) / (1 + book.ethChange24h) - 1;
    return {
      ticker: p.ticker, name: p.name, id: p.id, opened: p.opened, tokens: p.tokens, entry: p.entry, price: p.price, change24h: change,
      value, valueEth, costEth: p.costEth ?? null, weight: nav > 0 ? value / nav : 0, roi: gain(valueEth, p.costEth),
    };
  }).sort((a, b) => b.value - a.value);
  const shown = book.standing && book.standing.rank <= SHOW_RANK_AT_OR_ABOVE;
  return {
    asOf: book.asOf, positionsAsOf: book.positionsAsOf, live: book.live, sheetLive: book.sheetLive,
    opened: book.opened, invested: book.invested, investedEth, nav, navEth, ethNow, ret: gain(navEth, investedEth),
    rank: shown ? book.standing.rank : null, schools: shown ? book.standing.schools : null,
    positions, unknown: book.unknown || [],
  };
}

module.exports = { TICKERS, loadBook, compute, parseComposition, parseLeaderboard, settleRank };
