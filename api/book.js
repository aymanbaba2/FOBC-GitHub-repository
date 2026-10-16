// GET /api/book: the DormDAO portfolio with live prices, read server-side and cached at
// Vercel's edge for a minute (stale copies served for up to ten while it refreshes), so
// visitors' browsers never call the Sheet or CoinGecko themselves. Plain Node req/res so
// scripts/serve.mjs can run the same handler locally.
"use strict";
const { loadBook } = require("./_lib/book-source.js");

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "GET" && req.method !== "HEAD") { res.statusCode = 405; return res.end(JSON.stringify({ error: "GET only" })); }
  try {
    const book = await loadBook();
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600, max-age=0");
    res.statusCode = 200;
    res.end(JSON.stringify(book));
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    res.statusCode = 503;
    res.end(JSON.stringify({ error: String(error && error.message || error) }));
  }
};
