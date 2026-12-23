// FOBC live book.
// /api/book (api/book.js) reads the DormDAO sheet and CoinGecko server-side and works out every
// figure; this file fetches it and prints it. The snapshot stamped into the page (#book-snapshot,
// refreshed by `node scripts/build-site.mjs --refresh-snapshot`) is the same shape: it paints
// first and stands in, with its date, if the API can't be reached.
// Every percentage is measured in ETH, the book's benchmark. Dollars are only a price or a value.
// Publishes window.FOBCBook (a Promise with .fmt, .kind, .snapshot and .current) and dispatches
// "fobc:book" on window every time fresher figures arrive.
(() => {
  const snapshot = JSON.parse(document.getElementById("book-snapshot")?.textContent || "null");

  // ---------- Figures ----------
  // The same rules as scripts/lib/format.mjs (a test compares them): one decimal on every
  // percentage, four on prices under a dollar, and a true minus sign.
  const nf = options => { const f = new Intl.NumberFormat("en-US", options); return n => f.format(n).replace(/-/g, "−"); };
  const dollars = digits => ({ style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });
  const usd2 = nf(dollars(2)), usd4 = nf(dollars(4));
  const units2 = nf({ maximumFractionDigits: 2 }), units4 = nf({ maximumFractionDigits: 4 });
  const fmt = {
    usd: nf(dollars(0)),
    pct: nf({ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" }),
    price: n => (n < 1 ? usd4 : usd2)(n),
    units: n => (n < 100 ? units4 : units2)(n),
    eth: nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 }), // an amount of ETH; the page adds the unit
    share: w => `${(w * 100).toFixed(1)}%`,
  };

  // ---------- Loading ----------
  const age = book => Date.now() - Date.parse(book.asOf);
  async function load() {
    const res = await fetch("/api/book", { headers: { accept: "application/json" }, signal: AbortSignal.timeout?.(25000) });
    if (!res.ok) throw new Error(`book ${res.status}`);
    const book = await res.json();
    // An answer without its ETH figures (an old copy, say) is turned down: its percentages would
    // be dollar ones, and the dated snapshot is better than that.
    if (!Array.isArray(book.positions) || !(book.nav > 0) || !(book.investedEth > 0)) throw new Error("book shape");
    return book;
  }
  let current = null;
  function use(book) {
    if (current && Date.parse(book.asOf) <= Date.parse(current.asOf)) return current;
    current = api.current = book;
    render(book);
    window.dispatchEvent(new CustomEvent("fobc:book", { detail: book }));
    return book;
  }
  // ---------- Keeping up ----------
  // The edge has new prices every minute, so an open page asks once a minute for as long as it is
  // in view. After a quiet spell the edge answers with its last copy, which can be hours old, while
  // it fetches the next: that one is shown, dated, and asked about again within seconds.
  const MINUTE = 60e3, SOON = [5e3, 10e3, 20e3];
  let tries = 0, timer = 0;
  function refresh() {
    clearTimeout(timer);
    return load().then(use).finally(() => {
      const late = !current || age(current) > 3 * MINUTE;
      if (!late) tries = 0;
      timer = setTimeout(() => { timer = 0; if (!document.hidden) refresh().catch(() => {}); }, late && tries < SOON.length ? SOON[tries++] : MINUTE);
    });
  }

  // ---------- Printing ----------
  const set = (sel, text) => document.querySelectorAll(sel).forEach(el => { el.textContent = text; });
  const sign = n => (n == null || fmt.pct(n) === "0.0%" ? "" : n > 0 ? "is-up" : "is-down"); // ETH, always 0.0%, is neither
  const kind = p => (p.ticker === "ETH" || p.roi == null ? "is-eth" : p.roi < 0 ? "is-loss" : "is-gain"); // the posts' colors: gold gained on ETH, maroon lost to it, stone is ETH
  const month = iso => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const gain = n => (n == null ? "—" : fmt.pct(n)), eth = n => (n == null ? "—" : fmt.eth(n));
  const chg = (p, cls) => (p.change24h == null ? "" : `<span class="${cls} ${sign(p.change24h)}">${fmt.pct(p.change24h)}</span>`);
  const date = (t, options) => new Date(t).toLocaleDateString("en-US", options);

  function asOf(book) {
    if (book.live && age(book) < 15 * 60e3) return `Prices live from CoinGecko · updated ${new Date(book.asOf).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    return `Prices as of ${date(book.asOf, { month: "long", day: "numeric", year: "numeric" })}`;
  }
  function render(book) {
    set("[data-book=start]", fmt.units(book.investedEth));
    set("[data-book=start-usd]", fmt.usd(book.invested));
    set("[data-book=nav]", eth(book.navEth));
    set("[data-book=nav-usd]", fmt.usd(book.nav));
    set("[data-book=return]", gain(book.ret));
    document.querySelectorAll("[data-book=return]").forEach(el => { el.classList.remove("is-up", "is-down"); if (sign(book.ret)) el.classList.add(sign(book.ret)); });
    set("[data-book=since]", month(book.opened));
    set("[data-book=count]", String(book.positions.length));
    // Our place comes from the sheet. When the sheet didn't answer, the last one printed stands.
    if (book.rank != null || book.sheetLive) document.querySelectorAll("[data-book-badge=rank]").forEach(el => {
      el.hidden = book.rank == null;
      if (book.rank != null) el.querySelector("strong").textContent = `#${book.rank} of ${book.schools}`;
    });
    set("[data-book=asof]", asOf(book));
    // Home: "priced live", or "priced December 23" when the figures aren't.
    set("[data-book=when]", age(book) < 864e5 ? "live" : date(book.asOf, { month: "long", day: "numeric" }));

    const alloc = document.querySelector("#book-allocation");
    if (alloc) alloc.innerHTML = book.positions.map(p => `<span style="flex-grow:${(p.weight * 1000).toFixed(1)}" class="${kind(p)}" title="${p.name}: ${fmt.share(p.weight)}"><b>${p.ticker}</b><i>${fmt.share(p.weight)}</i></span>`).join("");
    alloc?.setAttribute("aria-label", `Allocation by position: ${book.positions.map(p => `${p.ticker} ${fmt.share(p.weight)}`).join(", ")}`);

    const body = document.querySelector("#book-body");
    if (body) body.innerHTML = book.positions.map(p => `<tr>
      <th scope="row"><span class="ticker">${p.ticker}</span><span class="asset-name">${p.name}</span><span class="weight-bar" aria-hidden="true"><i style="width:${fmt.share(p.weight)}"></i></span></th>
      <td class="num">${fmt.units(p.tokens)}</td>
      <td class="num">${fmt.price(p.price)}${chg(p, "chg")}</td>
      <td class="num">${eth(p.costEth)}<span class="asset-name">at ${fmt.price(p.entry)}</span></td>
      <td class="num">${eth(p.valueEth)}<span class="asset-name">${fmt.usd(p.value)} · ${fmt.share(p.weight)}</span></td>
      <td class="num ${sign(p.roi)}">${gain(p.roi)}</td>
    </tr>`).join("");

    const list = document.querySelector("#mobile-book-list");
    if (list) list.innerHTML = book.positions.map(p => `<li>
      <div class="mobile-asset-heading"><span><strong>${p.ticker}</strong><span>${p.name} · ${fmt.share(p.weight)}</span></span><span><strong class="${sign(p.roi)}">${gain(p.roi)}</strong><span>in ETH</span></span></div>
      <dl><div><dt>Price</dt><dd>${fmt.price(p.price)}</dd></div><div><dt>Cost</dt><dd>${eth(p.costEth)} ETH</dd></div><div><dt>Value</dt><dd>${eth(p.valueEth)} ETH</dd></div></dl>
    </li>`).join("");
    document.querySelector("#book-content")?.classList.add("has-mobile-rows");

    const tape = document.querySelector("#tape-track");
    if (tape) {
      const items = book.positions.map(p => `<li><span class="t-sym">${p.ticker}</span><span class="t-px">${fmt.price(p.price)}</span>${chg(p, "t-chg")}<span class="t-name">ROI ${gain(p.roi)} in ETH</span></li>`).join("");
      tape.innerHTML = items + items.replace(/<li>/g, '<li aria-hidden="true">');
    }
  }

  // The tape loops for as long as the page is open, so it can be stopped: by hovering, or for good.
  const tape = document.querySelector(".tape");
  if (tape && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    tape.classList.add("tape-moving");
    const pause = document.createElement("button");
    pause.type = "button";
    pause.className = "tape-pause";
    const label = paused => { pause.setAttribute("aria-label", paused ? "Play the price tape" : "Pause the price tape"); tape.classList.toggle("tape-paused", paused); };
    label(false);
    pause.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="i-pause" d="M8 5v14M16 5v14"/><path class="i-play" d="M8 5l11 7-11 7z"/></svg>';
    pause.addEventListener("click", () => label(!tape.classList.contains("tape-paused")));
    tape.append(pause);
  }

  if (snapshot) render(snapshot);
  const api = refresh();
  window.FOBCBook = Object.assign(api, { fmt, kind, snapshot });
  api.catch(() => { /* the dated snapshot stands */ });
  // Back to a tab left open for more than a minute: the prices are brought up to date at once.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !timer) { tries = 0; refresh().catch(() => {}); }
  });
})();
