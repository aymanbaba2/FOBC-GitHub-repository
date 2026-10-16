// Preview public/ the way Vercel serves it: clean URLs (/events → events.html), / → index.html,
// 404.html for anything missing. No dependencies.
//
//   node scripts/serve.mjs [port]      default 4173
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const port = Number(process.argv[2] || process.env.PORT) || 4173;
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml", ".ics": "text/calendar" };

createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  let file = path.join(pub, p);
  if (!file.startsWith(pub)) { res.writeHead(403); return res.end(); }
  if (!existsSync(file) && existsSync(file + ".html")) file += ".html";
  let status = 200;
  if (!existsSync(file) || statSync(file).isDirectory()) { file = path.join(pub, "404.html"); status = 404; }
  res.writeHead(status, { "content-type": types[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`http://localhost:${port}/`));
