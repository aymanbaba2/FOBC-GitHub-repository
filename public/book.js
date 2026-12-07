// FOBC live book.
// /api/book (api/book.js) reads the DormDAO sheet and CoinGecko server-side, merges lots
// per ticker, and caches for a minute; this file only fetches it and renders. The snapshot
// stamped into the page (#book-snapshot, refreshed by `node scripts/build-site.mjs
// --refresh-snapshot`) paints first and stands in if the API is unreachable.
// Publishes window.FOBCBook (a Promise) and dispatches "fobc:book" on window.
(() => {
  const SHOW_RANK_AT_OR_ABOVE = 5;
  const snapshot = JSON.parse(document.getElementById("book-snapshot")?.textContent || "null");

  // Pure, exposed for testing: FOBCBook.compute(book). Mirrors compute() in api/_lib/book-source.js.
  function compute(book) {
    const positions = book.positions.map(p => ({ ...p, value: p.tokens * p.price, roi: p.entry > 0 ? p.price / p.entry - 1 : null }));
    const nav = positions.reduce((sum, p) => sum + p.value, 0);
    positions.forEach(p => { p.weight = nav > 0 ? p.value / nav : 0; });
    positions.sort((a, b) => b.value - a.value);
    const ret = nav / book.invested - 1;
    const bench = book.ethEntry > 0 && book.ethNow ? book.ethNow / book.ethEntry - 1 : null;
    const outperformance = bench == null ? null : (1 + ret) / (1 + bench) - 1;
    const others = book.others || [];
    const rank = others.length ? 1 + others.filter(r => r > ret).length : null;
    return {
      positions, nav, ret, bench, outperformance, invested: book.invested, opened: book.opened,
      rank, schools: rank ? others.length + 1 : null,
      showRank: rank != null && rank <= SHOW_RANK_AT_OR_ABOVE,
      showOutperformance: outperformance != null && outperformance > 0,
      live: !!book.live, asOf: book.asOf,
    };
  }

  async function load() {
    const res = await fetch("/api/book", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(9000) });
    if (!res.ok) throw new Error(`book ${res.status}`);
    const book = await res.json();
    if (!Array.isArray(book.positions) || !(book.invested > 0)) throw new Error("book shape");
    return compute(book);
  }

  const promise = load().then(book => { window.dispatchEvent(new CustomEvent("fobc:book", { detail: book })); return book; });
  window.FOBCBook = Object.assign(promise, { compute, snapshot });

  // ---------- Rendering ----------
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
  const usdSigned = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "always" });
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
    set("[data-book=pnl]", usdSigned.format(book.nav - book.invested));
    // Return measured in ETH: how the book did against simply holding ETH. The mandate is to beat it.
    set("[data-book=eth-return]", book.outperformance == null ? "—" : pct.format(book.outperformance));
    const tint = (sel, n) => document.querySelectorAll(sel).forEach(el => { el.classList.remove("is-up", "is-down"); if (n != null) el.classList.add(sign(n)); });
    tint("[data-book=return]", book.ret);
    tint("[data-book=pnl]", book.nav - book.invested);
    tint("[data-book=eth-return]", book.outperformance);
    document.querySelectorAll("[data-book-badge=rank]").forEach(el => {
      el.hidden = !book.showRank;
      if (book.showRank) el.querySelector("strong").textContent = `#${book.rank} of ${book.schools}`;
    });
    document.querySelectorAll("[data-book-badge=bench]").forEach(el => {
      el.hidden = !book.showOutperformance;
      if (book.showOutperformance) el.querySelector("strong").textContent = pct.format(book.outperformance);
    });
    set("[data-book=asof]", book.live
      ? `Prices live from CoinGecko · ${new Date(book.asOf).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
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
  // Paint the stamped snapshot at once so every element is present on first load; the
  // live book replaces it when it arrives.
  if (snapshot) {
    render(compute({ ...snapshot, live: false }));
    set("[data-book=asof]", "Updating live prices…");
  }
  promise.then(render).catch(() => { if (snapshot) render(compute({ ...snapshot, live: false })); });
})();
