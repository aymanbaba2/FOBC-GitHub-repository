// Stamp the shared shell into every page of public/.
//
//   node scripts/build-site.mjs           rewrite the shell blocks in place
//   node scripts/build-site.mjs --check   exit 1 if any page differs from what would be written
//
// Sources: site/site.json (names, links, the Index columns, the next event) and
// site/shell/{head,header,footer}.html. Each page declares itself in one comment,
//   <!-- @page title="Events and materials" description="…" path="/events" scripts="events.js" -->
// and carries marker pairs that this script fills:
//   <!-- @shell:head --> … <!-- /@shell:head -->       (inside <head>)
//   <!-- @shell:header --> … <!-- /@shell:header -->   (skip link + site header)
//   <!-- @shell:footer --> … <!-- /@shell:footer -->
//   <!-- @shell:index --> … <!-- /@shell:index -->     (Home only: the four Index columns)
// Local CSS/JS references get a content hash (?v=…), so they can be cached as immutable.
// Everything outside the markers is left exactly as written. No dependencies.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const check = process.argv.includes("--check");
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
    if (kind === "module") {
      out.push(`  <script src="${asset(file)}" type="module"></script>`);
      if (file === "story.js") out.push(`  <link rel="modulepreload" href="assets/vendor/three-0.169.0/three.module.min.js">`);
    } else out.push(`  <script src="${asset(file)}" defer></script>`);
  }
  return out.join("\n");
}

function stamp(file, html) {
  const attrs = pageAttrs(html);
  if (!attrs) return null;
  const home = attrs.path === "/";
  const vars = {
    siteName: site.name, short: site.short, tagline: site.tagline, x: site.x, telegram: site.telegram, email: site.email,
    twitter: site.twitter, themeColor: site.themeColor, ogImage: site.origin + site.ogImage, ogImageAlt: site.ogImageAlt,
    year: String(new Date().getFullYear()), home,
    title: home ? attrs.title : `${attrs.title} | ${site.name}`,
    ogTitle: attrs.title,
    description: attrs.description || site.description,
    robots: attrs.robots || "",
    canonical: attrs.canonical === "no" ? "" : site.origin + attrs.path,
    base: attrs.base || "",
    navJson,
    scripts: scriptsFor(attrs),
    navLinks: site.nav.map(([t, h]) => `<li><a href="${h}"${h === attrs.path ? ' aria-current="page"' : ""}>${esc(t)}</a></li>`).join(""),
  };
  // The user-facing year is the only thing that would change on its own; pin it so --check stays stable across a new year's first run.
  const block = (name, body) => {
    const re = new RegExp(`<!-- @shell:${name} -->[\\s\\S]*?<!-- /@shell:${name} -->`);
    if (!re.test(html)) { if (name !== "index") console.warn(`${file}: no @shell:${name} markers`); return; }
    html = html.replace(re, () => `<!-- @shell:${name} -->\n${body}\n<!-- /@shell:${name} -->`);
  };
  block("head", render(shell.head, vars).replace(/\n$/, ""));
  block("header", render(shell.header, vars));
  block("footer", render(shell.footer, vars));
  block("index", "      " + indexHtml);
  return { html, attrs };
}

const pages = readdirSync(pub).filter(f => f.endsWith(".html"));
const changed = [];
const sitemap = [];
for (const file of pages) {
  const before = readFileSync(path.join(pub, file), "utf8");
  const result = stamp(file, before);
  if (!result) { console.warn(`${file}: no @page comment, left alone`); continue; }
  const { html, attrs } = result;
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
