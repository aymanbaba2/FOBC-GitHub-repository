// GET /api/book: the DormDAO portfolio with live prices, read server-side so visitors' browsers
// never call the Sheet or CoinGecko themselves. Vercel's edge keeps each answer for a minute and
// then serves it for up to a day while it fetches the next one, so nobody waits for a slow
// Sheet; public/book.js asks again when the copy it was given is old. Plain Node req/res so
// scripts/serve.mjs can run the same handler locally.
"use strict";
const { loadBook, compute } = require("./_lib/book-source.js");

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "GET" && req.method !== "HEAD") { res.statusCode = 405; return res.end(JSON.stringify({ error: "GET only" })); }
  try {
    const book = compute(await loadBook());
    // An answer built from saved positions or the Sheet's own prices is replaced sooner.
    const whole = book.live && book.sheetLive;
    res.setHeader("Cache-Control", `public, s-maxage=${whole ? 60 : 15}, stale-while-revalidate=86400, max-age=0`);
    res.statusCode = 200;
    res.end(JSON.stringify(book));
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    res.statusCode = 503;
    res.end(JSON.stringify({ error: String(error && error.message || error) }));
  }
};
