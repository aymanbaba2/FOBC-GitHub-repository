// FOBC navigation: the Index.
// The header's plain link list is the no-JS fallback; with JS it becomes an "Index" button
// that opens a full-screen, four-column index (Learn · Invest · People · Join).
// Each column fills with maroon from its base on hover, like the bars at the end of Home's story.
(() => {
  const ARROW = '<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
  const INDEX = [
    { n: "I", title: "Learn", href: "events.html", label: "Workshops & speakers", detail: "Every meeting's slides, recordings, and transcripts",
      links: [["Upcoming events", "events.html"], ["Meeting materials", "events.html#materials"]] },
    { n: "II", title: "Invest", href: "portfolio.html", label: "DormDAO portfolio", detail: "Priced live. Voted by members.", live: true,
      links: [["Portfolio", "portfolio.html"], ["How we vote", "join.html#membership"]] },
    { n: "III", title: "People", href: "team.html", label: "Executive Board", detail: "Officers from Carroll and Morrissey",
      links: [["Team", "team.html"], ["Alumni", "team.html#alumni"]] },
    { n: "IV", title: "Join", href: "join.html", label: "Open to BC undergraduates", detail: "No background required.",
      links: [["Join the roster", "join.html"], ["Telegram", "chat.html"], ["contact@bcfintech.org", "mailto:contact@bcfintech.org"]] },
  ];
  const header = document.querySelector(".site-header");
  if (!header) return;
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });

  // Header controls.
  const live = document.createElement("a");
  live.className = "header-live";
  live.href = "portfolio.html";
  live.setAttribute("aria-label", "DormDAO portfolio net asset value");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "index-toggle";
  toggle.setAttribute("aria-haspopup", "dialog");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "site-index");
  toggle.innerHTML = '<span class="index-glyph" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>Index</span>';
  const join = document.createElement("a");
  join.className = "header-join";
  join.href = "join.html";
  join.textContent = "Join";
  header.append(live, toggle, join);

  // Overlay.
  const overlay = document.createElement("div");
  overlay.className = "site-index dark";
  overlay.id = "site-index";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Site index");
  const current = location.pathname.replace(/\/$/, "/index.html").split("/").pop();
  overlay.innerHTML = `
    <div class="site-index-head">
      <a class="brand" href="home/index.html" aria-label="Fintech of Boston College home"><img src="assets/brand/logo.svg" alt="" width="38" height="38"><span>FOBC</span></a>
      <button type="button" class="site-index-close"><span>Close</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <ul class="index-grid">${INDEX.map(c => `
      <li class="index-col">
        <span class="index-num">${c.n}.</span>
        <h2><a href="${c.href}">${c.title}</a></h2>
        <p class="index-detail"><span>${c.label}</span><strong${c.live ? ' data-index-live' : ""}>${c.detail}</strong></p>
        <ul class="index-links">${c.links.map(([t, h]) => `<li><a href="${h}"${h.split("#")[0] === current ? ' aria-current="page"' : ""}><span>${t}</span>${ARROW}</a></li>`).join("")}</ul>
      </li>`).join("")}
    </ul>
    <div class="site-index-foot"><a href="home/index.html">Home</a><span>Fintech of Boston College · Chestnut Hill, Massachusetts</span></div>`;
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
  window.addEventListener("fobc:book", ({ detail: book }) => {
    live.innerHTML = `NAV <strong>${usd.format(book.nav)}</strong> <span class="${book.ret >= 0 ? "is-up" : "is-down"}">${pct.format(book.ret)}</span>`;
    live.classList.add("has-data");
    document.querySelectorAll("[data-index-live]").forEach(el => {
      el.innerHTML = `<span class="figure">${usd.format(book.nav)}</span> NAV, ${pct.format(book.ret)} since ${new Date(book.opened + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
    });
  });

  // About: highlight the clause in view in the contents.
  const toc = [...document.querySelectorAll(".prospectus-toc a")];
  if (toc.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) toc.forEach(a => a.classList.toggle("is-current", a.hash === "#" + e.target.id));
    }), { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".clause").forEach(c => io.observe(c));
  }

  // Team: board counts follow the cards.
  const officers = document.querySelector('[data-count="officers"]');
  if (officers) {
    officers.textContent = document.querySelectorAll(".officer:not(.is-open)").length;
    document.querySelector('[data-count="open"]').textContent = document.querySelectorAll(".officer.is-open").length;
  }
})();
