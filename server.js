import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { Client } from "pg";
import worker from "./worker.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, "public");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

async function health() {
  const connectionString = process.env.SUPABASE_DATABASE_URL;
  if (!connectionString) {
    return new Response(JSON.stringify({ ok: false, error: "Database connection is not configured" }), {
      status: 503, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    await client.query("SELECT 1");
    return new Response(JSON.stringify({ ok: true, site: "TK777", database: "supabase" }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Database health check failed" }), {
      status: 503, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  } finally {
    try { await client.end(); } catch {}
  }
}

async function serveAsset(request) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url).pathname); }
  catch { return new Response("Bad Request", { status: 400 }); }
  if (pathname === "/") pathname = "/index.html";
  const target = path.resolve(PUBLIC_DIR, "." + pathname);
  if (target !== PUBLIC_DIR && !target.startsWith(PUBLIC_DIR + path.sep)) {
    return new Response("Not Found", { status: 404 });
  }
  try {
    const body = await readFile(target);
    const headers = new Headers({
      "content-type": MIME[path.extname(target).toLowerCase()] || "application/octet-stream",
      "cache-control": pathname.endsWith(".html") ? "no-cache" : "public, max-age=60"
    });
    return new Response(request.method === "HEAD" ? null : body, { headers });
  } catch {
    return new Response("Not Found", { status: 404 });
  }
}

const server = http.createServer(async (incoming, outgoing) => {
  try {
    const origin = `http://${incoming.headers.host || "localhost"}`;
    const url = new URL(incoming.url || "/", origin);
    if (url.pathname === "/health") {
      const response = await health();
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(await response.text());
      return;
    }

    const headers = new Headers();
    for (let i = 0; i < incoming.rawHeaders.length; i += 2) {
      headers.append(incoming.rawHeaders[i], incoming.rawHeaders[i + 1]);
    }
    const hasBody = !["GET", "HEAD"].includes(incoming.method || "GET");
    const request = new Request(url, {
      method: incoming.method,
      headers,
      ...(hasBody ? { body: Readable.toWeb(incoming), duplex: "half" } : {})
    });

    const env = {
      DATABASE_MODE: "supabase",
      SITE_NAME: process.env.SITE_NAME || "TK777",
      SUPABASE_DATABASE_URL: process.env.SUPABASE_DATABASE_URL,
      HYPERDRIVE: { connectionString: process.env.SUPABASE_DATABASE_URL },
      ADMIN_EMAIL: process.env.ADMIN_EMAIL,
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
      ASSETS: { fetch: serveAsset }
    };

    const response = url.pathname.startsWith("/api/")
      ? await worker.fetch(request, env, {})
      : await serveAsset(request);

    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body) {
      outgoing.end();
      return;
    }
    Readable.fromWeb(response.body).pipe(outgoing);
  } catch (error) {
    console.error("TK777 backup host request failed:", error?.message || "unknown error");
    if (!outgoing.headersSent) outgoing.writeHead(500, { "content-type": "application/json; charset=utf-8" });
    outgoing.end(JSON.stringify({ error: "সার্ভারে সাময়িক সমস্যা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।" }));
  }
});

const port = Number(process.env.PORT || 10000);
server.listen(port, "0.0.0.0", () => {
  console.log(`TK777 backup host listening on 0.0.0.0:${port}`);
});
