// FOBC live book.
// Composition (tokens, entry prices, invested capital) comes from the DormDAO sheet,
// which updates slowly. Prices, values, ROI, NAV, and the ETH benchmark are recomputed
// live from CoinGecko. A snapshot in Home (#book-snapshot) is the fallback for both.
// Publishes window.FOBCBook (a Promise) and dispatches "fobc:book" on window.
(() => {
  const SHEET = "1wA8KoPlhZ1YYv6auM5yYlzjYCBRnG9en9i_qLsrlVZs";
  const BC_TAB = "1881531246";
  const LEADERBOARD_TAB = "1652810239";
  const COINGECKO = { ETH: "ethereum", GRASS: "grass", SOL: "solana", TAO: "bittensor", ENA: "ethena", HYPE: "hyperliquid", SN62: "ridges-ai" };
  const NAMES = { ETH: "Ethereum", GRASS: "Grass", SOL: "Solana", TAO: "Bittensor", ENA: "Ethena", HYPE: "Hyperliquid", SN62: "Ridges AI" };
  const SHOW_RANK_AT_OR_ABOVE = 5;

  const snapshot = JSON.parse(document.getElementById("book-snapshot")?.textContent || "null");

  // Google Visualization JSONP: works cross-origin without relying on CORS headers.
  let jsonpId = 0;
  function gviz(gid, range, timeout = 6000) {
    return new Promise((resolve, reject) => {
      const name = `__fobcSheet${++jsonpId}`;
      const script = document.createElement("script");
      const timer = setTimeout(() => done(new Error("sheet timeout")), timeout);
      function done(error, value) {
        clearTimeout(timer); window[name] = () => {}; script.remove(); // a late reply must not throw
        error ? reject(error) : resolve(value);
      }
      window[name] = response => response?.status === "ok" ? done(null, response.table.rows.map(r => r.c.map(c => c?.v ?? null))) : done(new Error("sheet error"));
      script.onerror = () => done(new Error("sheet unreachable"));
      script.src = `https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:json;responseHandler:${name}&headers=0&gid=${gid}&range=${range}`;
      document.head.append(script);
    });
  }

  function parseComposition(rows) {
    const find = label => rows.findIndex(r => String(r[1] || "").trim() === label);
    const invested = Number(rows[find("Invested Capital (USD)")]?.[4]);
    const openedSerial = Number(rows[find("Sub DAO Opening")]?.[4]);
    const start = find("Liquid Positions") + 2;
    const positions = [];
    for (let i = start; i < rows.length; i++) {
      const r = rows[i];
      const ticker = String(r[1] || "").trim();
      if (!ticker || /positions/i.test(ticker)) break;
      positions.push({ ticker, tokens: Number(r[3]), sheetPrice: Number(r[2]), entry: Number(r[17]), opened: r[7] });
    }
    if (!positions.length || !(invested > 0)) throw new Error("unexpected sheet layout");
    const opened = openedSerial ? new Date(Date.UTC(1899, 11, 30) + openedSerial * 864e5).toISOString().slice(0, 10) : snapshot?.opened;
    return { invested, opened, positions };
  }

  function parseLeaderboard(rows) {
    const start = rows.findIndex(r => /Leaderboard \(Since Inception\)/.test(String(r[1] || ""))) + 2;
    const others = [];
    for (let i = start; i < rows.length && rows[i][1]; i++) {
      if (/boston college/i.test(rows[i][1])) continue;
      const ret = Number(rows[i][4]);
      if (Number.isFinite(ret) && rows[i][4] !== null) others.push(ret);
    }
    return others;
  }

  // The sheet can add positions at any time. Known tickers use the map above; new ones are
  // resolved once through CoinGecko search (exact symbol, highest market-cap rank) and cached.
  async function resolveIds(tickers) {
    const unknown = tickers.filter(t => !COINGECKO[t]);
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem("fobc:cg-ids") || "{}"); } catch { /* storage unavailable */ }
    await Promise.all(unknown.map(async t => {
      if (cache[t]) { COINGECKO[t] = cache[t].id; NAMES[t] = cache[t].name; return; }
      try {
        const res = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(t)}`, { signal: AbortSignal.timeout(5000) });
        const coin = (await res.json()).coins?.filter(c => c.symbol?.toUpperCase() === t.toUpperCase())
          .sort((a, b) => (a.market_cap_rank ?? 1e9) - (b.market_cap_rank ?? 1e9))[0];
        if (coin) { COINGECKO[t] = coin.id; NAMES[t] = coin.name; cache[t] = { id: coin.id, name: coin.name }; }
      } catch { /* falls back to the sheet's price */ }
    }));
    try { localStorage.setItem("fobc:cg-ids", JSON.stringify(cache)); } catch { /* storage unavailable */ }
  }

  async function prices(tickers) {
    await resolveIds(tickers);
    const ids = [...new Set(["ETH", ...tickers].map(t => COINGECKO[t]).filter(Boolean))].join(",");
    const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("price fetch failed");
    return res.json();
  }

  // Pure computation, exposed for testing: FOBCBook.compute(composition, priceMap, otherReturns).
  function compute(comp, live, others, ethEntry) {
    const positions = comp.positions.map(p => {
      const quote = live?.[COINGECKO[p.ticker]];
      const price = typeof quote?.usd === "number" ? quote.usd : p.sheetPrice;
      return { ...p, name: NAMES[p.ticker] || p.ticker, price, live: typeof quote?.usd === "number",
        change24h: typeof quote?.usd_24h_change === "number" ? quote.usd_24h_change / 100 : null,
        value: p.tokens * price, roi: p.entry > 0 ? price / p.entry - 1 : null };
    });
    const nav = positions.reduce((sum, p) => sum + p.value, 0);
    positions.forEach(p => { p.weight = p.value / nav; });
    positions.sort((a, b) => b.value - a.value);
    const ret = nav / comp.invested - 1;
    const eth = positions.find(p => p.ticker === "ETH");
    const ethNow = live?.ethereum?.usd ?? eth?.price;
    const bench = ethEntry > 0 && ethNow ? ethNow / ethEntry - 1 : null;
    const outperformance = bench == null ? null : (1 + ret) / (1 + bench) - 1;
    let rank = null, schools = null;
    if (others?.length) {
      rank = 1 + others.filter(r => r > ret).length;
      schools = others.length + 1;
    }
    return {
      positions, nav, ret, bench, outperformance, invested: comp.invested, opened: comp.opened,
      rank, schools,
      showRank: rank != null && rank <= SHOW_RANK_AT_OR_ABOVE,
      showOutperformance: outperformance != null && outperformance > 0,
    };
  }

  async function load() {
    const [compR, boardR] = await Promise.allSettled([
      gviz(BC_TAB, "A1:R40").then(parseComposition),
      gviz(LEADERBOARD_TAB, "A1:H60").then(parseLeaderboard),
    ]);
    const comp = compR.status === "fulfilled" ? compR.value : snapshot;
    const others = boardR.status === "fulfilled" ? boardR.value : snapshot?.others;
    let live = null;
    try { live = await prices(comp.positions.map(p => p.ticker)); } catch { /* snapshot prices stand */ }
    const ethEntry = comp.positions.find(p => p.ticker === "ETH")?.entry || snapshot?.ethEntry;
    const book = compute(comp, live, others, ethEntry);
    book.live = !!live;
    book.sheetLive = compR.status === "fulfilled";
    book.asOf = book.live ? new Date() : snapshot?.asOf;
    return book;
  }

  const promise = load().then(book => { window.dispatchEvent(new CustomEvent("fobc:book", { detail: book })); return book; });
  window.FOBCBook = Object.assign(promise, { compute, snapshot });

  // ---------- Rendering into Home ----------
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
  const pct = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });
  const units = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
  const price = p => p < 1 ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4 }).format(p) : usd2.format(p);
  const month = iso => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const set = (sel, text) => document.querySelectorAll(sel).forEach(el => { el.textContent = text; });
  const sign = n => n >= 0 ? "is-up" : "is-down";

  function render(book) {
    set("[data-book=nav]", usd.format(book.nav));
    set("[data-book=return]", pct.format(book.ret));
    set("[data-book=since]", month(book.opened));
    set("[data-book=count]", String(book.positions.length));
    document.querySelectorAll("[data-book=return]").forEach(el => el.classList.add(sign(book.ret)));
    document.querySelectorAll("[data-book-badge=rank]").forEach(el => {
      el.hidden = !book.showRank;
      if (book.showRank) el.querySelector("strong").textContent = `#${book.rank} of ${book.schools}`;
    });
    document.querySelectorAll("[data-book-badge=bench]").forEach(el => {
      el.hidden = !book.showOutperformance;
      if (book.showOutperformance) el.querySelector("strong").textContent = pct.format(book.outperformance);
    });
    set("[data-book=asof]", book.live
      ? `Prices live from CoinGecko · ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
      : `Prices as of ${new Date(book.asOf).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} (live prices unavailable)`);

    const alloc = document.querySelector("#book-allocation");
    if (alloc) alloc.innerHTML = book.positions.map((p, i) => `<span style="flex-grow:${(p.weight * 1000).toFixed(0)}" class="alloc-${i % 3}"><b>${p.ticker}</b><i>${(p.weight * 100).toFixed(1)}%</i></span>`).join("");

    const body = document.querySelector("#book-body");
    if (body) body.innerHTML = book.positions.map(p => `<tr>
      <th scope="row"><span class="ticker">${p.ticker}</span><span class="asset-name">${p.name}</span><span class="weight-bar" aria-hidden="true"><i style="width:${(p.weight * 100).toFixed(1)}%"></i></span></th>
      <td class="num">${units.format(p.tokens)}</td>
      <td class="num">${price(p.price)}${p.change24h == null ? "" : `<span class="chg ${sign(p.change24h)}">${pct.format(p.change24h)}</span>`}</td>
      <td class="num">${price(p.entry)}</td>
      <td class="num ${p.roi == null ? "" : sign(p.roi)}">${p.roi == null ? "—" : pct.format(p.roi)}</td>
      <td class="num">${usd.format(p.value)}<span class="asset-name">${(p.weight * 100).toFixed(1)}%</span></td>
    </tr>`).join("");
    set("#book-total", usd.format(book.nav));

    const list = document.querySelector("#mobile-book-list");
    if (list) list.innerHTML = book.positions.map(p => `<li>
      <div class="mobile-asset-heading"><span><strong>${p.ticker}</strong><span>${p.name}</span></span><strong>${usd.format(p.value)}</strong></div>
      <dl><div><dt>Price</dt><dd>${price(p.price)}</dd></div><div><dt>ROI</dt><dd class="${p.roi == null ? "" : sign(p.roi)}">${p.roi == null ? "—" : pct.format(p.roi)}</dd></div></dl>
    </li>`).join("");
    document.querySelector("#book-content")?.classList.add("has-mobile-rows");
    set("#mobile-book-total", usd.format(book.nav));

    const tape = document.querySelector("#tape-track");
    if (tape) {
      const items = book.positions.map(p => `<li><span class="t-sym">${p.ticker}</span><span class="t-px">${price(p.price)}</span>${p.change24h == null ? "" : `<span class="t-chg ${sign(p.change24h)}">${pct.format(p.change24h)}</span>`}<span class="t-name">ROI ${p.roi == null ? "—" : pct.format(p.roi)}</span></li>`).join("");
      tape.innerHTML = items + items.replace(/<li>/g, '<li aria-hidden="true">');
      tape.closest(".tape")?.classList.toggle("tape-moving", !matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
  }
  // Paint the saved snapshot immediately so every element is present on first load;
  // live sheet and CoinGecko values replace it when they arrive.
  if (snapshot) {
    const first = compute(snapshot, null, snapshot.others, snapshot.ethEntry);
    first.asOf = snapshot.asOf;
    render(first);
    set("[data-book=asof]", "Updating live prices…");
  }
  promise.then(render).catch(() => { if (snapshot) { const b = compute(snapshot, null, snapshot.others, snapshot.ethEntry); b.asOf = snapshot.asOf; render(b); } });
})();
