// تشغيل محلي بدون Netlify: npm run dev ثم افتح http://localhost:8766
// الرمز السري للتجربة: ADMIN_PIN=1234 (غيّره بمتغير البيئة)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { memStore } from "./memstore.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const PORT = +process.env.PORT || 8766;
process.env.ADMIN_PIN ??= "1234";
globalThis.__kashtaStore = memStore();
const { default: handler } = await import(path.join(root, "netlify/functions/api.mjs"));
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };

http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost:" + PORT);
  if (u.pathname.startsWith("/api/")) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await handler(new Request(u, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), { ip: req.socket.remoteAddress });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  const f = path.join(pub, u.pathname === "/" ? "index.html" : path.normalize(u.pathname));
  if (f.startsWith(pub) && fs.existsSync(f) && fs.statSync(f).isFile()) {
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
    res.end(fs.readFileSync(f));
  } else { res.writeHead(404); res.end(); }
}).listen(PORT, () => console.log("ملح اللمّة يشتغل على http://localhost:" + PORT));
