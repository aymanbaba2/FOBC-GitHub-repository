// Stamp the shared shell into every page of public/.
//
//   node scripts/build-site.mjs                     rewrite the shell blocks in place
//   node scripts/build-site.mjs --check             exit 1 if any page differs from what would be written
//   node scripts/build-site.mjs --refresh-snapshot  also refetch the portfolio (api/_lib/book-source.js)
//                                                   and rewrite #book-snapshot, the static table rows,
//                                                   the tape, and the figures on Home and Portfolio
//
// Sources: site/site.json (names, links, the Index columns, the upcoming events) and
// site/shell/{head,header,footer}.html. Each page declares itself in one comment,
//   <!-- @page title="Events and materials" description="…" path="/events" scripts="events.js" -->
// and carries marker pairs that this script fills:
//   <!-- @shell:head --> … <!-- /@shell:head -->       (inside <head>)
//   <!-- @shell:header --> … <!-- /@shell:header -->   (skip link + site header)
//   <!-- @shell:footer --> … <!-- /@shell:footer -->
//   <!-- @shell:index --> … <!-- /@shell:index -->     (Home only: the four Index columns)
//   <!-- @shell:meetings --> … <!-- /@shell:meetings -->  (Join only: site.json → meetings.line)
//   <!-- @shell:upcoming --> … <!-- /@shell:upcoming -->  (Events only: site.json → upcoming)
// Local CSS/JS references get a content hash (?v=…), so they can be cached as immutable.
// Everything outside the markers is left exactly as written. No dependencies.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARROW, esc, eventLd, navEvent, prepareAll, upcomingHtml } from "./lib/events.mjs";
import * as fmt from "./lib/format.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const check = process.argv.includes("--check");
const refresh = process.argv.includes("--refresh-snapshot");
const site = JSON.parse(readFileSync(path.join(root, "site/site.json"), "utf8"));
const shell = Object.fromEntries(["head", "header", "footer"].map(n => [n, readFileSync(path.join(root, "site/shell", `${n}.html`), "utf8")]));

// Short parts of a "Mondays · 5:30 PM · Devlin 026" line stay whole: it breaks only at the dots.
const line = s => s.split(" · ").map(part => (part.length < 15 ? part.replace(/ /g, "\u00a0") : part)).join("\u00a0· ");

// ---------- assets: content-hashed query strings ----------
const hashes = new Map();
function asset(file) {
  if (!hashes.has(file)) {
    const buf = readFileSync(path.join(pub, file));
    hashes.set(file, createHash("sha256").update(buf).digest("hex").slice(0, 10));
  }
  return `${file}?v=${hashes.get(file)}`;
}

// The logo's outline, drawn in place in the header and the footer so CSS can color it for the ground
// it stands on. It is the kit's fobc-symbol-on-light.svg (fobc-brand-kit/v5/design/logo).
const markPath = readFileSync(path.join(pub, "assets/brand/logo.svg"), "utf8").match(/ d="([^"]+)"/)[1];

// ---------- upcoming events, and the Index columns ----------
const events = prepareAll(site);
const nav = events.filter(e => !e.cancelled).map(navEvent).map(e => ({ ...e, label: line(e.label) }));
// The Learn column shows the first event. The rest ride along in #site-nav, so site.js can
// move on to the next one, or back to the column's own text, when an event is over.
const columns = site.index.map(({ next, ...c }) => (next && nav[0]
  ? { ...c, label: nav[0].label, detail: nav[0].title, links: [[nav[0].cta, nav[0].href], ...c.links] } : c));
const indexHtml = `<ul class="index-grid">${columns.map((c, i) => `
        <li class="index-col"${site.index[i].next ? " data-next" : ""}>
          <span class="index-num">${c.n}.</span>
          <h2><a href="${c.href}">${esc(c.title)}</a></h2>
          <p class="index-detail"><span>${esc(c.label)}</span><strong${c.live ? " data-index-live" : ""}>${esc(c.detail)}</strong></p>
          <ul class="index-links">${c.links.map(([t, h]) => `<li><a href="${h}"><span>${esc(t)}</span>${ARROW}</a></li>`).join("")}</ul>
        </li>`).join("")}
      </ul>`;

// ---------- structured data: the club on every page, its upcoming events on Home and Events ----------
const organization = {
  "@type": "Organization", "@id": `${site.origin}/#org`, name: site.name, alternateName: site.short, url: site.origin + "/",
  logo: `${site.origin}/assets/brand/logo.svg`, email: site.email, sameAs: [site.x, site.telegram],
};
const ldFor = withEvents => JSON.stringify({ "@context": "https://schema.org", "@graph": withEvents ? [organization, ...events.map(e => eventLd(e, site))] : [organization] }).replace(/</g, "\\u003c");

const navJson = JSON.stringify({ columns: site.index, events: nav }).replace(/</g, "\\u003c");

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
    if (kind === "module") out.push(`  <script src="${asset(file)}" type="module"></script>`);
    else out.push(`  <script src="${asset(file)}" defer></script>`);
  }
  return out.join("\n");
}

// Blocks only some pages carry: Home's Index columns, Join's standing meeting line, Events' list.
const OPTIONAL = new Set(["index", "meetings", "upcoming"]);
function stamp(file, html) {
  const attrs = pageAttrs(html);
  if (!attrs) return null;
  const home = attrs.path === "/";
  // The footer's year is the one thing that would change on its own. --check accepts the year
  // the page already has, so the checks don't start failing every January 1; the next real run
  // brings it up to date.
  const year = (check && html.match(/© (\d{4})/)?.[1]) || String(new Date().getFullYear());
  const vars = {
    siteName: site.name, short: site.short, tagline: site.tagline, x: site.x, telegram: site.telegram, email: site.email,
    twitter: site.twitter, themeColor: site.themeColor, ogImage: `${site.origin}/${asset(site.ogImage.slice(1))}`, ogImageAlt: site.ogImageAlt,
    year, home, meetingLine: line(site.meetings.line),
    title: home ? attrs.title : `${attrs.title} | ${site.name}`,
    ogTitle: attrs.title,
    description: attrs.description || site.description,
    robots: attrs.robots || "",
    canonical: attrs.canonical === "no" ? "" : site.origin + attrs.path,
    base: attrs.base || "",
    navJson, markPath,
    jsonLd: ldFor(attrs.path === "/" || attrs.path === "/events"),
    scripts: scriptsFor(attrs),
    navLinks: site.nav.map(([t, h]) => `<li><a href="${h}"${h === attrs.path ? ' aria-current="page"' : ""}>${esc(t)}</a></li>`).join(""),
  };
  const block = (name, body) => {
    const re = new RegExp(`<!-- @shell:${name} -->[\\s\\S]*?<!-- /@shell:${name} -->`);
    if (!re.test(html)) { if (!OPTIONAL.has(name)) console.warn(`${file}: no @shell:${name} markers`); return; }
    html = html.replace(re, () => `<!-- @shell:${name} -->\n${body}\n<!-- /@shell:${name} -->`);
  };
  block("head", render(shell.head, vars).replace(/\n$/, ""));
  block("header", render(shell.header, vars));
  block("footer", render(shell.footer, vars));
  block("index", "      " + indexHtml);
  block("meetings", `<p class="label page-meet">${esc(line(site.meetings.line))}</p>`);
  block("upcoming", upcomingHtml(events, site));
  return { html, attrs };
}

// ---------- the portfolio snapshot: the no-JS and offline fallback baked into the pages ----------
// Rewrites #book-snapshot, the static table rows, the price tape, the figures, and the
// rank/benchmark badges so the page's first paint matches the live book (no layout shift),
// and saves the positions for api/book.js to fall back on when the sheet doesn't answer.
async function snapshotHtml() {
  const { loadBook, compute } = createRequire(import.meta.url)(path.join(root, "api/_lib/book-source.js"));
  const read = await loadBook({ patience: 40000, fallback: false });
  if (!read.live) throw new Error("CoinGecko did not answer; the snapshot was not refreshed. Try again in a minute.");
  const saved = { readAt: read.positionsAsOf, invested: read.invested, investedEth: read.investedEth, opened: read.opened, standing: read.standing, positions: read.positions.map(({ price, change24h, live, ...p }) => ({ ...p, sheetPrice: price })) };
  writeFileSync(path.join(root, "api/_lib/book-snapshot.json"), JSON.stringify(saved, null, 2) + "\n");
  const book = compute({ ...read, live: false, positions: read.positions.map(p => ({ ...p, change24h: null })) });
  const gain = n => (n == null ? "—" : fmt.pct(n)), eth = n => (n == null ? "—" : fmt.eth(n));
  const sign = n => (n == null || fmt.pct(n) === "0.0%" ? "" : n > 0 ? "is-up" : "is-down");
  const asOf = new Date(book.asOf).toLocaleDateString("en-US", { timeZone: site.meetings.timezone, month: "long", day: "numeric", year: "numeric" });
  const share = p => `${(p.weight * 100).toFixed(1)}%`;
  const rows = book.positions.map(p => `<tr><th scope="row"><span class="ticker">${p.ticker}</span><span class="asset-name">${esc(p.name)}</span><span class="weight-bar" aria-hidden="true"><i style="width:${share(p)}"></i></span></th><td class="num">${fmt.units(p.tokens)}</td><td class="num">${fmt.price(p.price)}</td><td class="num">${eth(p.costEth)}<span class="asset-name">at ${fmt.price(p.entry)}</span></td><td class="num">${eth(p.valueEth)}<span class="asset-name">${fmt.usd(p.value)} · ${share(p)}</span></td><td class="num ${sign(p.roi)}">${gain(p.roi)}</td></tr>`).join("\n");
  const kind = p => (p.ticker === "ETH" || p.roi == null ? "is-eth" : p.roi < 0 ? "is-loss" : "is-gain"); // as in public/book.js
  const allocation = book.positions.map(p => `<span style="flex-grow:${(p.weight * 1000).toFixed(1)}" class="${kind(p)}" title="${esc(p.name)}: ${share(p)}"><b>${p.ticker}</b><i>${share(p)}</i></span>`).join("");
  const tape = book.positions.map(p => `<li><span class="t-sym">${p.ticker}</span><span class="t-px">${fmt.price(p.price)}</span><span class="t-name">ROI ${gain(p.roi)} in ETH</span></li>`).join("");
  const badge = (html, name, show, text) => html
    .replace(new RegExp(`data-book-badge="${name}"( hidden)?`), `data-book-badge="${name}"${show ? "" : " hidden"}`)
    .replace(new RegExp(`(data-book-badge="${name}"[^>]*>(?:<dt>[^<]*</dt><dd>)?<strong>)[^<]*(</strong>)`), (_, open, close) => open + (show ? text : "") + close);
  // Function replacements: values like "$116,830" would otherwise be read as "$1" patterns.
  const text = (html, sel, value) => html.replace(new RegExp(`(<\\w+[^>]*${sel}[^>]*>)[^<]*`, "g"), (_, open) => open + value);
  // A figure and its color: green up, red down.
  const tinted = (html, key, value, n) => text(html, `data-book="${key}"`, value)
    .replace(new RegExp(`(<\\w+)(?: class="is-(?:up|down)")?( data-book="${key}")`, "g"), (_, open, rest) => `${open}${sign(n) ? ` class="${sign(n)}"` : ""}${rest}`);
  return html => {
    html = html.replace(/<script type="application\/json" id="book-snapshot">[\s\S]*?<\/script>/, () => `<script type="application/json" id="book-snapshot">${JSON.stringify(book).replace(/</g, "\\u003c")}</script>`);
    html = html.replace(/(<tbody id="book-body">)[\s\S]*?(<\/tbody>)/, () => `<tbody id="book-body">\n${rows}\n            </tbody>`);
    html = html.replace(/(<div class="allocation" id="book-allocation"[^>]*>)[\s\S]*?(<\/div>)/, (_, open, close) => open + allocation + close);
    html = html.replace(/(<ul class="tape-track" id="tape-track">)[\s\S]*?(<\/ul>)/, () => `<ul class="tape-track" id="tape-track">${tape}</ul>`);
    html = text(html, 'data-book="start"', fmt.units(book.investedEth));
    html = text(html, 'data-book="start-usd"', fmt.usd(book.invested));
    html = text(html, 'data-book="nav"', eth(book.navEth));
    html = text(html, 'data-book="nav-usd"', fmt.usd(book.nav));
    html = tinted(html, "return", gain(book.ret), book.ret);
    html = text(html, 'data-book="count"', String(book.positions.length));
    html = text(html, 'data-book="since"', new Date(book.opened + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" }));
    html = text(html, 'data-book="asof"', `Prices as of ${asOf}`);
    html = text(html, 'data-book="when"', asOf.replace(/, \d{4}$/, ""));
    html = badge(html, "rank", book.rank != null, `#${book.rank} of ${book.schools}`);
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
