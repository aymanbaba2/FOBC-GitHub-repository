// Stamp the shared shell into every page of public/.
//
//   node scripts/build-site.mjs                     rewrite the shell blocks in place
//   node scripts/build-site.mjs --check             exit 1 if any page differs from what would be written
//   node scripts/build-site.mjs --refresh-snapshot  also refetch the portfolio (api/_lib/book-source.js)
//                                                   and rewrite #book-snapshot, the static table rows,
//                                                   the tape, and the figures on Home and Portfolio
//
// Sources: site/site.json (names, links, the Index columns, the next event) and
// site/shell/{head,header,footer}.html. Each page declares itself in one comment,
//   <!-- @page title="Events and materials" description="…" path="/events" scripts="events.js" -->
// and carries marker pairs that this script fills:
//   <!-- @shell:head --> … <!-- /@shell:head -->       (inside <head>)
//   <!-- @shell:header --> … <!-- /@shell:header -->   (skip link + site header)
//   <!-- @shell:footer --> … <!-- /@shell:footer -->
//   <!-- @shell:index --> … <!-- /@shell:index -->     (Home only: the four Index columns)
//   <!-- @shell:meetings --> … <!-- /@shell:meetings -->  (optional: site.json → meetings.line)
// Local CSS/JS references get a content hash (?v=…), so they can be cached as immutable.
// Everything outside the markers is left exactly as written. No dependencies.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const check = process.argv.includes("--check");
const refresh = process.argv.includes("--refresh-snapshot");
const site = JSON.parse(readFileSync(path.join(root, "site/site.json"), "utf8"));
const shell = Object.fromEntries(["head", "header", "footer"].map(n => [n, readFileSync(path.join(root, "site/shell", `${n}.html`), "utf8")]));

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ARROW = '<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';

// ---------- assets: content-hashed query strings ----------
const hashes = new Map();
function asset(file) {
  if (!hashes.has(file)) {
    const buf = readFileSync(path.join(pub, file));
    hashes.set(file, createHash("sha256").update(buf).digest("hex").slice(0, 10));
  }
  return `${file}?v=${hashes.get(file)}`;
}

// ---------- the next event, formatted once ----------
const time12 = t => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const next = site.next && {
  ...site.next,
  when: new Date(site.next.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
  time: time12(site.next.start),
};

// Index columns as the pages and site.js both render them.
const columns = site.index.map(c => {
  const col = { n: c.n, title: c.title, href: c.href, label: c.label, detail: c.detail, live: !!c.live, links: c.links };
  if (c.next && next) {
    col.label = `Next · ${next.when} · ${next.time} · ${next.room}`;
    col.detail = next.title;
    col.links = [[next.cta, next.href], ...c.links];
  }
  return col;
});
const indexHtml = `<ul class="index-grid">${columns.map(c => `
        <li class="index-col">
          <span class="index-num">${c.n}.</span>
          <h2><a href="${c.href}">${esc(c.title)}</a></h2>
          <p class="index-detail"><span>${esc(c.label)}</span><strong${c.live ? " data-index-live" : ""}>${esc(c.detail)}</strong></p>
          <ul class="index-links">${c.links.map(([t, h]) => `<li><a href="${h}"><span>${esc(t)}</span>${ARROW}</a></li>`).join("")}</ul>
        </li>`).join("")}
      </ul>`;
// ---------- structured data: the club on every page, the next meeting on Home and Events ----------
// Offset of a wall-clock time in an IANA zone, e.g. "-04:00" for an October evening in Boston.
function offsetIn(tz, date, time) {
  const guess = new Date(`${date}T${time}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(guess).map(x => [x.type, x.value]));
  const mins = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - guess) / 60000);
  const a = Math.abs(mins);
  return `${mins < 0 ? "-" : "+"}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}
const organization = {
  "@type": "Organization", "@id": `${site.origin}/#org`, name: site.name, alternateName: site.short, url: site.origin + "/",
  logo: `${site.origin}/assets/brand/logo.svg`, email: site.email, sameAs: [site.x, site.telegram],
};
const place = { "@type": "Place", name: /TBA/i.test(site.next?.room || "") ? "Boston College" : `${site.next?.room || site.meetings.room}, Boston College`, address: { "@type": "PostalAddress", streetAddress: "140 Commonwealth Avenue", addressLocality: "Chestnut Hill", addressRegion: "MA", postalCode: "02467", addressCountry: "US" } };
const eventLd = site.next && {
  "@type": "Event", name: site.next.title, url: site.origin + site.next.href.replace(/#.*/, ""),
  startDate: `${site.next.date}T${site.next.start}:00${offsetIn(site.meetings.timezone, site.next.date, site.next.start)}`,
  endDate: `${site.next.date}T${site.next.end}:00${offsetIn(site.meetings.timezone, site.next.date, site.next.end)}`,
  eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  isAccessibleForFree: true, location: place, organizer: { "@id": `${site.origin}/#org` }, image: site.origin + site.ogImage,
};
const ldFor = withEvent => JSON.stringify({ "@context": "https://schema.org", "@graph": withEvent && eventLd ? [organization, eventLd] : [organization] }).replace(/</g, "\\u003c");

const navJson = JSON.stringify({ columns, telegram: site.telegram }).replace(/</g, "\\u003c");

// ---------- tiny template: {{var}} escaped, {{{var}}} raw, {{asset f}}, {{#if v}}…{{/if}} ----------
function render(tpl, vars) {
  return tpl
    .replace(/\{\{#if (\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, k, body) => (vars[k] ? body : ""))
    .replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => vars[k] ?? "")
    .replace(/\{\{asset ([\w./-]+)\}\}/g, (_, f) => asset(f))
    .replace(/\{\{(\w+)\}\}/g, (_, k) => esc(vars[k] ?? ""));
}

// ---------- pages ----------
function pageAttrs(html) {
  const m = html.match(/<!-- @page ([^]*?)-->/);
  if (!m) return null;
  const attrs = {};
  for (const [, k, v] of m[1].matchAll(/(\w+)="([^"]*)"/g)) attrs[k] = v;
  return attrs;
}

function scriptsFor(attrs) {
  const list = (attrs.scripts || "").split(",").map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const entry of list) {
    const [file, kind] = entry.split(":");
    // No modulepreload for three.js: at high priority its 671 KB competed with the fonts and hero.
    // story.js requests it as soon as it is parsed, and Home's static intro covers the wait.
    if (kind === "module") out.push(`  <script src="${asset(file)}" type="module"></script>`);
    else out.push(`  <script src="${asset(file)}" defer></script>`);
  }
  return out.join("\n");
}

// Blocks only some pages carry: Home's Index columns, and the standing meeting line (Join).
const OPTIONAL = new Set(["index", "meetings"]);
function stamp(file, html) {
  const attrs = pageAttrs(html);
  if (!attrs) return null;
  const home = attrs.path === "/";
  const vars = {
    siteName: site.name, short: site.short, tagline: site.tagline, x: site.x, telegram: site.telegram, email: site.email,
    twitter: site.twitter, themeColor: site.themeColor, ogImage: `${site.origin}/${asset(site.ogImage.slice(1))}`, ogImageAlt: site.ogImageAlt,
    year: String(new Date().getFullYear()), home, meetingLine: site.meetings.line,
    title: home ? attrs.title : `${attrs.title} | ${site.name}`,
    ogTitle: attrs.title,
    description: attrs.description || site.description,
    robots: attrs.robots || "",
    canonical: attrs.canonical === "no" ? "" : site.origin + attrs.path,
    base: attrs.base || "",
    navJson,
    jsonLd: ldFor(attrs.path === "/" || attrs.path === "/events"),
    scripts: scriptsFor(attrs),
    navLinks: site.nav.map(([t, h]) => `<li><a href="${h}"${h === attrs.path ? ' aria-current="page"' : ""}>${esc(t)}</a></li>`).join(""),
  };
  // The user-facing year is the only thing that would change on its own; pin it so --check stays stable across a new year's first run.
  const block = (name, body) => {
    const re = new RegExp(`<!-- @shell:${name} -->[\\s\\S]*?<!-- /@shell:${name} -->`);
    if (!re.test(html)) { if (!OPTIONAL.has(name)) console.warn(`${file}: no @shell:${name} markers`); return; }
    html = html.replace(re, () => `<!-- @shell:${name} -->\n${body}\n<!-- /@shell:${name} -->`);
  };
  block("head", render(shell.head, vars).replace(/\n$/, ""));
  block("header", render(shell.header, vars));
  block("footer", render(shell.footer, vars));
  block("index", "      " + indexHtml);
  block("meetings", `<p class="label page-meet">Weekly meetings · ${esc(site.meetings.line)}</p>`);
  return { html, attrs };
}

// ---------- the portfolio snapshot: the no-JS and offline fallback baked into the pages ----------
// Rewrites #book-snapshot, the static table rows, the price tape, the figures, and the
// rank/benchmark badges so the page's first paint matches the live book (no layout shift).
async function snapshotHtml() {
  const { loadBook, compute } = createRequire(import.meta.url)(path.join(root, "api/_lib/book-source.js"));
  const live = await loadBook();
  const snap = { ...live, live: false, positions: live.positions.map(p => ({ ...p, live: false, change24h: null })) };
  const book = compute(snap);
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
  const usdSigned = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "always" });
  const pct = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });
  const units = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
  const price = p => p < 1 ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4 }).format(p) : usd2.format(p);
  const sign = n => n >= 0 ? "is-up" : "is-down";
  const asOf = new Date(snap.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const rows = book.positions.map(p => `<tr><th scope="row"><span class="ticker">${p.ticker}</span><span class="asset-name">${esc(p.name)}</span></th><td class="num">${units.format(p.tokens)}</td><td class="num">${price(p.price)}</td><td class="num">${price(p.entry)}</td><td class="num ${p.roi == null ? "" : sign(p.roi)}">${p.roi == null ? "—" : pct.format(p.roi)}</td><td class="num">${usd.format(p.value)}</td></tr>`).join("\n");
  const tape = book.positions.map(p => `<li><span class="t-sym">${p.ticker}</span><span class="t-name">${esc(p.name)}</span></li>`).join("");
  const badge = (html, name, show, text) => html
    .replace(new RegExp(`data-book-badge="${name}"( hidden)?`), `data-book-badge="${name}"${show ? "" : " hidden"}`)
    .replace(new RegExp(`(data-book-badge="${name}"[^>]*>(?:<dt>[^<]*</dt><dd>)?<strong>)[^<]*(</strong>)`), (_, open, close) => open + (show ? text : "") + close);
  // Function replacements: values like "$116,830" would otherwise be read as "$1" patterns.
  const text = (html, sel, value) => html.replace(new RegExp(`(<\\w+[^>]*${sel}[^>]*>)[^<]*`, "g"), (_, open) => open + value);
  return html => {
    html = html.replace(/<script type="application\/json" id="book-snapshot">[\s\S]*?<\/script>/, () => `<script type="application/json" id="book-snapshot">${JSON.stringify(snap).replace(/</g, "\\u003c")}</script>`);
    html = html.replace(/(<tbody id="book-body">)[\s\S]*?(<\/tbody>)/, () => `<tbody id="book-body">\n${rows}\n            </tbody>`);
    html = html.replace(/(<ul class="tape-track" id="tape-track">)[\s\S]*?(<\/ul>)/, () => `<ul class="tape-track" id="tape-track">${tape}</ul>`);
    html = text(html, 'data-book="nav"', usd.format(book.nav));
    html = text(html, 'data-book="return"', pct.format(book.ret));
    html = text(html, 'data-book="pnl"', usdSigned.format(book.nav - snap.invested));
    html = text(html, 'data-book="eth-return"', book.outperformance == null ? "—" : pct.format(book.outperformance));
    html = text(html, 'data-book="count"', String(book.positions.length));
    html = text(html, 'data-book="since"', new Date(snap.opened + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" }));
    html = text(html, 'data-book="asof"', `Prices as of ${asOf}`);
    html = text(html, 'id="book-total"', usd.format(book.nav));
    html = text(html, 'id="mobile-book-total"', usd.format(book.nav));
    html = badge(html, "rank", book.showRank, `#${book.rank} of ${book.schools}`);
    html = badge(html, "bench", book.showOutperformance, pct.format(book.outperformance));
    return html;
  };
}
const applySnapshot = refresh ? await snapshotHtml() : null;

const pages = readdirSync(pub).filter(f => f.endsWith(".html"));
const changed = [];
const sitemap = [];
for (const file of pages) {
  const before = readFileSync(path.join(pub, file), "utf8");
  const result = stamp(file, before);
  if (!result) { console.warn(`${file}: no @page comment, left alone`); continue; }
  let { html, attrs } = result;
  if (applySnapshot && html.includes('id="book-snapshot"')) html = applySnapshot(html);
  if (attrs.path && !/noindex/.test(attrs.robots || "") && attrs.canonical !== "no") sitemap.push(site.origin + attrs.path);
  if (html !== before) { changed.push(file); if (!check) writeFileSync(path.join(pub, file), html); }
}

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.sort((a, b) => a.length - b.length || a.localeCompare(b)).map(u => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>
`;
const sitemapPath = path.join(pub, "sitemap.xml");
if (readFileSync(sitemapPath, "utf8") !== sitemapXml) { changed.push("sitemap.xml"); if (!check) writeFileSync(sitemapPath, sitemapXml); }

if (check) {
  if (changed.length) { console.error(`Out of date: ${changed.join(", ")}. Run: node scripts/build-site.mjs`); process.exit(1); }
  console.log(`${pages.length} pages up to date.`);
} else {
  console.log(changed.length ? `Stamped: ${changed.join(", ")}` : `${pages.length} pages already up to date.`);
}
