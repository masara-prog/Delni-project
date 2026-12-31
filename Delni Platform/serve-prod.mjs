// Runs the built website (npm run build:local first) on PORT (default 8080).
// The built site is much lighter than `vite dev`: about 1 MB of code per page instead of 16 MB, so pages open in a
// few seconds instead of half a minute. The built server only knows the files that existed when it was built, so the
// pictures uploaded later (public/uploads, written by Laravel) are served here straight from the disk, and every
// other request goes to the built server on PORT - 1.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0"; // every device on the Wi-Fi: the staff's phone opens the discount pass link
const INNER = PORT - 1;
const UPLOADS = path.join(here, "public", "uploads");
const TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
  ".svg": "image/svg+xml", ".avif": "image/avif", ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf",
};

process.env.PORT = String(INNER);
process.env.HOST = "127.0.0.1";
await import("./.output/server/index.mjs");

http
  .createServer((req, res) => {
    const url = new URL(req.url || "/", "http://x");
    if ((req.method === "GET" || req.method === "HEAD") && url.pathname.startsWith("/uploads/")) {
      let rel;
      try { rel = decodeURIComponent(url.pathname.slice("/uploads/".length)); } catch { rel = ""; }
      const file = path.join(UPLOADS, rel);
      if (rel && file.startsWith(UPLOADS + path.sep)) {
        fs.stat(file, (err, st) => {
          if (err || !st.isFile()) { res.writeHead(404); res.end(); return; }
          res.writeHead(200, {
            "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
            "Content-Length": st.size,
            "Cache-Control": "public, max-age=86400",
          });
          if (req.method === "HEAD") res.end(); else fs.createReadStream(file).pipe(res);
        });
        return;
      }
      res.writeHead(404); res.end(); return;
    }
    // The discount pass check, passed to Laravel so a phone needs this port only
    const toApi = req.method === "GET" && url.pathname.startsWith("/api/discount-pass/");
    const up = http.request(
      { host: "127.0.0.1", port: toApi ? Number(process.env.API_PORT || 8000) : INNER, path: req.url, method: req.method, headers: req.headers },
      (r) => { res.writeHead(r.statusCode || 502, r.headers); r.pipe(res); },
    );
    up.on("error", () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(up);
  })
  .listen(PORT, HOST, () => console.log(`Delni website (built) on http://${HOST}:${PORT}`));
