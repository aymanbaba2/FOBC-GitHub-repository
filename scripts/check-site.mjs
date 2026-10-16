// Static checks for public/, run in CI and before publishing. No browser, no dependencies.
//   node scripts/check-site.mjs
// Fails on: a local link or asset that doesn't resolve, a page without exactly one h1,
// an <img> without alt, a leftover placeholder ([bracket] or REPLACE_), or a ?v= tag
// that doesn't match the file it points at, or a page missing its link-preview tags.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const pages = readdirSync(pub).filter(f => f.endsWith(".html"));
const problems = [];
const hashOf = f => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 10);

// Resolve a local URL the way Vercel will: clean URLs, trailing-slash index, assets by path.
function resolves(url, fromFile) {
  const clean = url.replace(/[?#].*$/, "");
  if (!clean) return true;
  let file = clean.startsWith("/") ? path.join(pub, clean) : path.join(path.dirname(fromFile), clean);
  if (clean.endsWith("/")) file = path.join(file, "index.html");
  if (existsSync(file) && statSync(file).isFile()) return file;
  if (existsSync(file + ".html")) return file + ".html";
  return null;
}

for (const name of pages) {
  const file = path.join(pub, name);
  const html = readFileSync(file, "utf8");
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) problems.push(`${name}: ${h1} h1 elements`);
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(tag)) problems.push(`${name}: img without alt: ${tag.slice(0, 80)}`);
  for (const [, ph] of html.matchAll(/(REPLACE_[A-Z_]+|\[[A-Z#]{1,3}\])/g)) problems.push(`${name}: placeholder ${ph}`);
  for (const [, attr, url] of html.matchAll(/\s(href|src|data-src)="([^"]*)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(url)) continue;
    const target = resolves(url, file);
    if (!target) { problems.push(`${name}: ${attr} not found: ${url}`); continue; }
    const v = url.match(/\?v=([0-9a-f]{10})\b/);
    if (v && hashOf(target) !== v[1]) problems.push(`${name}: stale ?v= on ${url} (run node scripts/build-site.mjs)`);
    if (/\.(css|js)(\?|$)/.test(url) && !v && !url.includes("/vendor/")) problems.push(`${name}: ${url} has no content hash`);
  }
  for (const tag of ["og:title", "og:description", "og:image", "twitter:card", "twitter:image"]) {
    const m = html.match(new RegExp(`<meta (?:property|name)="${tag}" content="([^"]*)"`));
    if (!m) problems.push(`${name}: no ${tag} (link previews)`);
    else if (tag.endsWith("image") && !m[1].startsWith("https://")) problems.push(`${name}: ${tag} must be an absolute https URL`);
  }
  if (/href="[^"]*\.html(#|")/.test(html) && name !== "404.html") problems.push(`${name}: link to a .html path; use the clean URL`);
}

if (problems.length) { console.error(problems.join("\n")); console.error(`\n${problems.length} problem(s).`); process.exit(1); }
console.log(`${pages.length} pages checked: links, assets, h1, alt text, placeholders, cache tags, link previews.`);
