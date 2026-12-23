// ---------- Events roll over by themselves ----------
// Pages are stamped with every upcoming event and its end time (site/site.json → upcoming), so a
// finished one drops out without a new deploy. "Tonight" and "tomorrow" are Boston days, worked
// out when the page is read. events.js uses the same two helpers.
window.FOBCEvents = (() => {
  const day = t => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(t);
  return {
    over: ends => Date.parse(ends) <= Date.now(),
    rsvp(starts, label) {
      const on = starts.slice(0, 10);
      if (on === day(Date.now())) return Number(starts.slice(11, 13)) >= 17 ? "RSVP for tonight" : "RSVP for today";
      return on === day(Date.now() + 864e5) ? "RSVP for tomorrow" : label;
    },
  };
})();

// ---------- Navigation: the Index ----------
// The header's plain link list is the no-JS fallback; with JS the stamped "Index" button opens a
// full-screen, four-column index (Learn · Invest · People · Join). Each column fills with maroon
// from its base on hover, like the bars at the end of Home's story.
(() => {
  const ARROW = '<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
  // The columns are stamped into every page from site/site.json (scripts/build-site.mjs),
  // so the overlay and Home's "Where to next." always agree.
  let nav = {};
  try { nav = JSON.parse(document.getElementById("site-nav")?.textContent || "{}"); } catch { /* keep the plain header links */ }
  const header = document.querySelector(".site-header");
  const toggle = header?.querySelector(".index-toggle");
  if (!toggle || !nav.columns?.length) return;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  // The Learn column carries the first event that hasn't finished.
  const next = nav.events?.find(e => !FOBCEvents.over(e.ends));
  const INDEX = nav.columns.map(c => (c.next && next
    ? { ...c, label: next.label, detail: next.title, links: [[next.starts ? FOBCEvents.rsvp(next.starts, next.cta) : next.cta, next.href], ...c.links] } : c));
  // Clean URLs: /events, /events.html and /events/ all mean the Events page.
  const current = "/" + location.pathname.replace(/\.html$/, "").replace(/^\/|\/$/g, "").replace(/^index$/, "");
  const detail = c => `<p class="index-detail"><span>${esc(c.label)}</span><strong${c.live ? " data-index-live" : ""}>${esc(c.detail)}</strong></p>
        <ul class="index-links">${c.links.map(([t, h]) => `<li><a href="${h}"${h === current ? ' aria-current="page"' : ""}><span>${esc(t)}</span>${ARROW}</a></li>`).join("")}</ul>`;

  // Home's own copy of the column was stamped when the site was built: bring it up to date.
  const learn = document.querySelector(".home-index [data-next]");
  if (learn && nav.events?.length) {
    learn.querySelectorAll(".index-detail, .index-links").forEach(el => el.remove());
    learn.insertAdjacentHTML("beforeend", detail(INDEX.find(c => c.next)));
  }

  const overlay = document.createElement("div");
  overlay.className = "site-index dark";
  overlay.id = "site-index";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Site index");
  overlay.innerHTML = `
    <div class="site-index-head">
      ${header.querySelector(".brand").outerHTML}
      <button type="button" class="site-index-close"><span>Close</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <ul class="index-grid">${INDEX.map(c => `
      <li class="index-col">
        <span class="index-num">${c.n}.</span>
        <h2><a href="${c.href}">${esc(c.title)}</a></h2>
        ${detail(c)}
      </li>`).join("")}
    </ul>
    <div class="site-index-foot"><a href="/">Home</a><span>Fintech of Boston College · Chestnut Hill, Massachusetts</span></div>`;
  document.body.append(overlay);
  document.documentElement.classList.add("index-ready");

  let lastFocus = null;
  let background = [];
  const focusables = () => [...overlay.querySelectorAll("a, button")];
  function open() {
    lastFocus = document.activeElement;
    background = [...document.body.children].filter(el => el !== overlay).map(el => [el, el.inert]);
    background.forEach(([el]) => { el.inert = true; });
    overlay.classList.add("is-open");
    document.documentElement.classList.add("index-open");
    toggle.setAttribute("aria-expanded", "true");
    overlay.querySelector(".site-index-close").focus();
  }
  function close() {
    if (!overlay.classList.contains("is-open")) return;
    overlay.classList.remove("is-open");
    document.documentElement.classList.remove("index-open");
    toggle.setAttribute("aria-expanded", "false");
    background.forEach(([el, inert]) => { el.inert = inert; });
    background = [];
    (lastFocus || toggle).focus();
  }
  toggle.addEventListener("click", open);
  overlay.querySelector(".site-index-close").addEventListener("click", close);
  window.addEventListener("pageshow", event => { if (event.persisted) close(); });
  overlay.addEventListener("click", e => { if (e.target.closest("a")) close(); });
  overlay.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") {
      const f = focusables(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Live NAV wherever the book is loaded (Home and Portfolio); elsewhere the static detail stands.
  const live = header.querySelector(".header-live");
  window.addEventListener("fobc:book", ({ detail: book }) => {
    const { eth, pct } = window.FOBCBook.fmt;
    if (!(book.navEth > 0) || book.ret == null) return;
    if (live) {
      live.innerHTML = `NAV <strong>${eth(book.navEth)} ETH</strong> <span class="${book.ret >= 0 ? "is-up" : "is-down"}">${pct(book.ret)}</span><span class="visually-hidden">, DormDAO portfolio, measured in ETH</span>`;
      live.classList.add("has-data");
    }
    document.querySelectorAll("[data-index-live]").forEach(el => {
      el.innerHTML = `<span class="figure">${eth(book.navEth)} ETH</span>, ${book.ret >= 0 ? "up" : "down"} ${pct(Math.abs(book.ret)).replace("+", "")} since ${new Date(book.opened + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
    });
  });

  // Team: board counts follow the cards.
  const officers = document.querySelector('[data-count="officers"]');
  if (officers) {
    officers.textContent = document.querySelectorAll(".officer:not(.is-open)").length;
    document.querySelector('[data-count="open"]').textContent = document.querySelectorAll(".officer.is-open").length;
  }
})();

// Footer: the brand's block letters built from pixels, halftoned by an ordered dither that thickens
// toward the bottom edge they stand on. The word builds upward once in view; blocks near the
// pointer turn gold. Without JS or canvas, the drawing it is made from stands in.
(() => {
  const mark = document.querySelector(".footer-mark");
  const canvas = mark && mark.querySelector("canvas");
  if (!canvas || !canvas.getContext || !window.Path2D) return;
  const ctx = canvas.getContext("2d");
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const hash = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svg = mark.querySelector(".footer-word"), box = svg.viewBox.baseVal, word = new Path2D(svg.querySelector("path").getAttribute("d"));
  let cells = [], W = 0, H = 0, unit = 8, colors = {}, start = still ? -Infinity : null, pointer = null, raf = 0;

  function layout() {
    const css = getComputedStyle(document.documentElement);
    const v = name => css.getPropertyValue(name).trim();
    colors = { block: v("--maroon"), gold: v("--lit"), dot: v("--line-strong") };
    W = mark.clientWidth;
    unit = Math.max(3, Math.round(W / 150));
    const cols = Math.ceil(W / unit), rows = Math.round(0.271 * W / unit); // the room styles.css keeps for it
    if (!(rows > 0)) return; // not laid out yet: the ResizeObserver tries again
    H = rows * unit;
    // Rasterize the word at one pixel per cell, then read coverage straight from the alpha channel.
    const off = document.createElement("canvas");
    off.width = cols; off.height = rows;
    const o = off.getContext("2d");
    o.setTransform(cols * 0.9 / box.width, 0, 0, rows * 0.86 / box.height, cols * 0.05, rows * 0.14);
    o.fill(word);
    const alpha = o.getImageData(0, 0, cols, rows).data;
    cells = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const t = j / Math.max(1, rows - 1), b = BAYER[(j % 4) * 4 + (i % 4)], r = hash(i, j);
      const inWord = alpha[(j * cols + i) * 4 + 3] > 127;
      const kind = inWord ? (b < 0.38 + 0.62 * t ** 1.2 ? (r > 0.985 ? 2 : 1) : 0) : (b < 0.45 * t ** 2.2 ? 3 : 0);
      if (kind) cells.push({ x: i * unit, y: j * unit, kind, delay: (1 - t) * 650 + r * 320 });
    }
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mark.classList.add("is-drawn");
  }

  function draw(now) {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
    if (start === null) return;
    let building = false;
    const s = unit * 0.86;
    for (const c of cells) {
      const p = Math.min(1, Math.max(0, (now - start - c.delay) / 240));
      if (p < 1) building = true;
      if (!p) continue;
      if (c.kind === 3) { ctx.fillStyle = colors.dot; ctx.fillRect(c.x + unit * 0.35, c.y + unit * 0.35, unit * 0.3 * p, unit * 0.3 * p); continue; }
      const near = pointer && Math.hypot(pointer.x - c.x, pointer.y - c.y) < unit * 7;
      ctx.fillStyle = near || c.kind === 2 ? colors.gold : colors.block;
      ctx.fillRect(c.x, c.y + s * (1 - p), s, s * p);
    }
    if (building) request();
  }
  const request = () => { if (!raf) raf = requestAnimationFrame(draw); };

  layout();
  request();
  if (start === null && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { start = performance.now(); request(); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(mark);
  } else if (start === null) start = -Infinity;
  let lastW = W;
  if ("ResizeObserver" in window) new ResizeObserver(() => { if (mark.clientWidth !== lastW) { lastW = mark.clientWidth; layout(); request(); } }).observe(mark);
  mark.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; request(); });
  mark.addEventListener("pointerleave", () => { pointer = null; request(); });
})();

// Home: if the scroll story's script never arrived, let its chapters read as plain pages.
addEventListener("load", () => { if (!window.FOBCStory) document.getElementById("story-css")?.remove(); });
