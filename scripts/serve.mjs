// Preview public/ the way Vercel serves it: clean URLs (/events → events.html), / → index.html,
// 404.html for anything missing, and the redirects and security headers in vercel.json, so a
// blocked script or image shows up here and not first in production. Nothing is cached.
// No dependencies.
//
//   node scripts/serve.mjs [port]      default 4173
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const port = Number(process.argv[2] || process.env.PORT) || 4173;
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml", ".ics": "text/calendar", ".pdf": "application/pdf" };

const vercel = JSON.parse(readFileSync(path.join(pub, "..", "vercel.json"), "utf8"));
const rules = vercel.headers.map(h => [new RegExp(`^${h.source}$`), h.headers.map(({ key, value }) => [key.toLowerCase(), value])]);
const headersFor = p => Object.fromEntries(rules.filter(([re]) => re.test(p)).flatMap(([, list]) => list));

// api/*.js run here too, so local previews get live portfolio data like production.
const require = createRequire(import.meta.url);
const api = name => { try { return require(path.join(pub, "..", "api", `${name}.js`)); } catch { return null; } };

createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const fn = p.startsWith("/api/") && /^[\w-]+$/.test(p.slice(5)) && api(p.slice(5));
  if (fn) return fn(req, res);
  const headers = headersFor(p), moved = vercel.redirects.find(r => r.source === p);
  if (moved) { res.writeHead(308, { location: moved.destination }); return res.end(); }
  if (p.endsWith("/")) p += "index.html";
  let file = path.join(pub, p);
  if (!file.startsWith(pub)) { res.writeHead(403); return res.end(); }
  if (!existsSync(file) && existsSync(file + ".html")) file += ".html";
  let status = 200;
  if (!existsSync(file) || statSync(file).isDirectory()) { file = path.join(pub, "404.html"); status = 404; }
  res.writeHead(status, { "content-type": types[path.extname(file)] || "application/octet-stream", ...headers, "cache-control": "no-store" });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`http://localhost:${port}/`));
