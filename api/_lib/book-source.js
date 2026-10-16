// The portfolio's two sources, read server-side: the DormDAO sheet (composition) and
// CoinGecko (prices). Shared by api/book.js (live, cached at the edge) and
// scripts/build-site.mjs --refresh-snapshot (the fallback baked into the pages).
// CommonJS so the Vercel function and the Node scripts can both load it.
"use strict";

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
  SOLO: ["solomon", "Solomon"], // sheet price matches CoinGecko's "solomon" (Oct 2026); Treasurer to confirm
};

async function gviz(gid, range, timeoutMs = 6000) {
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
// two rows under "Liquid Positions": ticker B, price C, tokens D, opened H, entry R.
function parseComposition(rows) {
  const find = label => rows.findIndex(r => String(r[1] || "").trim() === label);
  const invested = Number(rows[find("Invested Capital (USD)")]?.[4]);
  const openedSerial = Number(rows[find("Sub DAO Opening")]?.[4]);
  const start = find("Liquid Positions") + 2;
  const lots = [];
  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    const ticker = String(r[1] || "").trim().toUpperCase();
    if (!ticker || /positions/i.test(ticker)) break;
    lots.push({ ticker, tokens: Number(r[3]), sheetPrice: Number(r[2]), entry: Number(r[17]), opened: isoDate(r[7]) });
  }
  if (!lots.length || !(invested > 0)) throw new Error("unexpected sheet layout");
  // One row per ticker: tokens add up, entry is token-weighted, opened is the first lot.
  const byTicker = new Map();
  for (const l of lots) {
    const p = byTicker.get(l.ticker);
    if (!p) { byTicker.set(l.ticker, { ...l, lots: 1 }); continue; }
    const tokens = p.tokens + l.tokens;
    p.entry = tokens > 0 ? (p.entry * p.tokens + l.entry * l.tokens) / tokens : p.entry;
    p.tokens = tokens;
    p.sheetPrice = l.sheetPrice || p.sheetPrice;
    p.opened = [p.opened, l.opened].filter(Boolean).sort()[0] || null;
    p.lots += 1;
  }
  const positions = [...byTicker.values()].map(p => {
    const [id, name] = TICKERS[p.ticker] || [null, p.ticker];
    return { ticker: p.ticker, name, id, tokens: p.tokens, entry: p.entry, opened: p.opened, lots: p.lots, sheetPrice: p.sheetPrice };
  });
  return { invested, opened: openedSerial ? serialDate(openedSerial) : null, positions };
}

// Other schools' since-inception USD returns (never their names).
function parseLeaderboard(rows) {
  const start = rows.findIndex(r => /Leaderboard \(Since Inception\)/.test(String(r[1] || ""))) + 2;
  const others = [];
  for (let i = start; i < rows.length && rows[i][1]; i++) {
    if (/boston college/i.test(rows[i][1])) continue;
    const ret = Number(rows[i][4]);
    if (rows[i][4] !== null && Number.isFinite(ret)) others.push(ret);
  }
  return others;
}

async function prices(ids, timeoutMs = 8000) {
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=usd&include_24hr_change=true`;
  const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`coingecko ${res.status}`);
  return res.json();
}

// The book as the pages consume it. Throws only if the sheet is unreadable; a CoinGecko
// failure falls back to the sheet's own prices with live: false.
async function loadBook() {
  const [compR, boardR] = await Promise.allSettled([gviz(BC_TAB, "A1:R40").then(parseComposition), gviz(LEADERBOARD_TAB, "A1:H60").then(parseLeaderboard)]);
  if (compR.status === "rejected") throw compR.reason;
  const comp = compR.value;
  const ids = [...new Set(["ethereum", ...comp.positions.map(p => p.id).filter(Boolean)])];
  let quotes = null;
  try { quotes = await prices(ids); } catch { quotes = null; }
  const positions = comp.positions.map(p => {
    const q = p.id && quotes ? quotes[p.id] : null;
    const live = typeof q?.usd === "number";
    return { ...p, price: live ? q.usd : p.sheetPrice, change24h: typeof q?.usd_24h_change === "number" ? q.usd_24h_change / 100 : null, live };
  });
  const eth = positions.find(p => p.ticker === "ETH");
  return {
    asOf: new Date().toISOString(),
    live: !!quotes,
    sheetLive: true,
    invested: comp.invested,
    opened: comp.opened,
    ethEntry: eth ? eth.entry : null,
    ethNow: typeof quotes?.ethereum?.usd === "number" ? quotes.ethereum.usd : eth ? eth.sheetPrice : null,
    positions,
    others: boardR.status === "fulfilled" ? boardR.value : null,
    unknown: positions.filter(p => !p.id).map(p => p.ticker),
  };
}

// Pure: the figures the pages show. Mirrors compute() in public/book.js.
function compute(book, showRankAtOrAbove = 5) {
  const positions = book.positions.map(p => ({ ...p, value: p.tokens * p.price, roi: p.entry > 0 ? p.price / p.entry - 1 : null }));
  const nav = positions.reduce((s, p) => s + p.value, 0);
  positions.forEach(p => { p.weight = nav > 0 ? p.value / nav : 0; });
  positions.sort((a, b) => b.value - a.value);
  const ret = nav / book.invested - 1;
  const bench = book.ethEntry > 0 && book.ethNow ? book.ethNow / book.ethEntry - 1 : null;
  const outperformance = bench == null ? null : (1 + ret) / (1 + bench) - 1;
  const others = book.others || [];
  const rank = others.length ? 1 + others.filter(r => r > ret).length : null;
  return { positions, nav, ret, bench, outperformance, rank, schools: rank ? others.length + 1 : null, showRank: rank != null && rank <= showRankAtOrAbove, showOutperformance: outperformance != null && outperformance > 0 };
}

module.exports = { TICKERS, loadBook, compute, parseComposition, parseLeaderboard };
